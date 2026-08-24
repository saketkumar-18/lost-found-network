'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { Loader2, MapPin, MessageSquare, ShieldCheck, Trash2 } from 'lucide-react';
import ReportCard, { type ReportCardData } from '@/components/ReportCard';

interface MyReport extends ReportCardData {}

export default function ProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<{ id: string; email: string; displayName: string; role: string } | null>(null);
  const [reports, setReports] = useState<MyReport[]>([]);
  const [blocked, setBlocked] = useState<Array<{ id: string; userId: string; displayName: string; email: string }>>([]);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);

  useEffect(() => {
    apiFetch<{ user: { id: string; email: string; displayName: string; role: string } }>('/api/auth/me')
      .then((d) => {
        if (!d.user) {
          router.push('/login?redirect=/profile');
          return;
        }
        setMe(d.user);
        return apiFetch<{ reports: MyReport[] }>(
          `/api/reports?limit=50`,
        );
      })
      .then((d) => {
        if (d) setReports(d.reports.filter((r) => (r as { isMine?: boolean }).isMine));
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
    apiFetch<{ blocked: Array<{ id: string; userId: string; displayName: string; email: string }> }>('/api/blocks')
      .then((d) => setBlocked(d.blocked))
      .catch(() => undefined);
    apiFetch<{ enabled: boolean }>('/api/push/subscribe')
      .then((d) => setPushEnabled(d.enabled))
      .catch(() => undefined);
  }, [router]);

  async function changePassword() {
    setPwBusy(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: pwCurrent, newPassword: pwNew }),
      });
      toast('Password changed. You have been signed out of other devices.', 'success');
      setPwCurrent('');
      setPwNew('');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setPwBusy(false);
    }
  }

  async function deleteAccount() {
    setDeleteBusy(true);
    try {
      await apiFetch('/api/auth/delete-account', { method: 'DELETE' });
      toast('Account and personal data deleted.', 'success');
      router.push('/');
      window.location.reload();
    } catch (err) {
      toast((err as Error).message, 'error');
      setDeleteBusy(false);
    }
  }

  async function removeBlock(id: string) {
    try {
      await apiFetch(`/api/blocks/${id}`, { method: 'DELETE' });
      setBlocked((b) => b.filter((x) => x.id !== id));
      toast('User unblocked.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  async function enablePush() {
    try {
      const res = await fetch('/api/push/subscribe');
      const { enabled, publicKey } = await res.json();
      if (!enabled) {
        toast('Web push is not configured on this server (VAPID keys missing). Notifications are shown in-app.', 'info');
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast('Notification permission denied by browser.', 'error');
        return;
      }
      const reg = await navigator.serviceWorker.getRegistration('/sw.js');
      if (!reg) {
        toast('Service worker not ready yet. Try again after a refresh.', 'info');
        return;
      }
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: publicKey,
      });
      await apiFetch('/api/push/subscribe', { method: 'POST', body: JSON.stringify(sub.toJSON()) });
      toast('Browser notifications enabled.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  if (loading || !me) {
    return <div className="container-page py-12 text-center text-slate-400"><Loader2 className="mx-auto animate-spin" size={24} /></div>;
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">My profile</h1>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p className="font-semibold">{me.displayName}</p>
              <p className="text-slate-500">{me.email}</p>
              <Badge variant="outline">{me.role === 'ADMIN' ? 'Administrator' : 'Member'}</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Privacy settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <p className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5 shrink-0 text-brand-600" />
                We store only <strong>approximate</strong> locations (~1 km). Exact GPS is never kept.
              </p>
              <p className="flex items-start gap-2">
                <MessageSquare size={16} className="mt-0.5 shrink-0 text-brand-600" />
                Chats auto-delete after 14 days.
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand-600" />
                No third-party trackers. No ad profiles. Read the{' '}
                <Link href="/privacy" className="underline">privacy policy</Link>.
              </p>
              {pushEnabled && (
                <Button variant="outline" size="sm" onClick={() => void enablePush()}>
                  Enable browser notifications
                </Button>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Change password</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="pw-current">Current password</Label>
                <Input id="pw-current" type="password" value={pwCurrent} onChange={(e) => setPwCurrent(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="pw-new">New password</Label>
                <Input id="pw-new" type="password" value={pwNew} onChange={(e) => setPwNew(e.target.value)} />
              </div>
              <Button onClick={() => void changePassword()} disabled={pwBusy || !pwCurrent || !pwNew}>
                {pwBusy && <Loader2 size={16} className="animate-spin" />} Update password
              </Button>
            </CardContent>
          </Card>

          <Card className="border-red-200">
            <CardHeader>
              <CardTitle className="text-red-700">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>
                <Trash2 size={16} /> Delete My Account
              </Button>
              <p className="mt-2 text-xs text-slate-500">
                Permanently removes your account, sessions, messages and notifications.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="mb-3 text-lg font-semibold">My reports ({reports.length})</h2>
            {reports.length === 0 ? (
              <Card className="p-8 text-center text-sm text-slate-500">
                You have no reports yet.{' '}
                <Link href="/report-lost" className="font-medium underline">
                  Report a lost item
                </Link>{' '}
                or{' '}
                <Link href="/report-found" className="font-medium underline">
                  a found item
                </Link>
                .
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {reports.map((r) => (
                  <ReportCard key={r.id} report={r} />
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-lg font-semibold">Blocked users</h2>
            {blocked.length === 0 ? (
              <p className="text-sm text-slate-500">You have not blocked anyone.</p>
            ) : (
              <div className="space-y-2">
                {blocked.map((b) => (
                  <Card key={b.id} className="flex items-center justify-between p-4 text-sm">
                    <span>
                      {b.displayName} ({b.email})
                    </span>
                    <Button variant="outline" size="sm" onClick={() => void removeBlock(b.id)}>
                      Unblock
                    </Button>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete your account?"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => void deleteAccount()} disabled={deleteBusy}>
              {deleteBusy && <Loader2 size={16} className="animate-spin" />} Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This will permanently delete your account, all sessions, conversations and notifications.
          Your published reports will also be removed, including photos. This cannot be undone.
        </p>
      </Dialog>
    </div>
  );
}
