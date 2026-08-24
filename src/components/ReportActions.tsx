'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { useMe } from '@/lib/me-context';
import { apiFetch } from '@/lib/client';
import { AlertTriangle, CheckCircle2, Flag, Loader2, MessageSquare, XCircle } from 'lucide-react';

export default function ReportActions({
  reportId,
  isMine,
  kind,
  status,
  ownerName,
  ownerId,
}: {
  reportId: string;
  isMine: boolean;
  kind: 'LOST' | 'FOUND';
  status: string;
  ownerName?: string;
  ownerId?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const { user } = useMe();
  const [contactBusy, setContactBusy] = useState(false);
  const [statusBusy, setStatusBusy] = useState(false);
  const [abuseOpen, setAbuseOpen] = useState(false);
  const [abuseReason, setAbuseReason] = useState('SPAM');
  const [abuseDetails, setAbuseDetails] = useState('');
  const [abuseBusy, setAbuseBusy] = useState(false);

  async function contactPoster() {
    if (!user) {
      toast('Sign in to contact the poster.', 'info');
      router.push(`/login?redirect=/reports/${reportId}`);
      return;
    }
    setContactBusy(true);
    try {
      const res = await apiFetch<{ conversation: { id: string } }>('/api/conversations', {
        method: 'POST',
        body: JSON.stringify({ reportId }),
      });
      router.push(`/messages/${res.conversation.id}`);
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setContactBusy(false);
    }
  }

  async function markRecovered() {
    setStatusBusy(true);
    try {
      await apiFetch(`/api/reports/${reportId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'RECOVERED' }),
      });
      toast(kind === 'LOST' ? 'Marked as recovered. Great news!' : 'Marked as recovered.', 'success');
      router.refresh();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setStatusBusy(false);
    }
  }

  async function closeReport() {
    setStatusBusy(true);
    try {
      await apiFetch(`/api/reports/${reportId}/status`, {
        method: 'POST',
        body: JSON.stringify({ status: 'CLOSED' }),
      });
      toast('Report closed.', 'success');
      router.refresh();
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setStatusBusy(false);
    }
  }

  async function submitAbuse() {
    if (!user) {
      toast('Sign in to report abuse.', 'info');
      return;
    }
    setAbuseBusy(true);
    try {
      await apiFetch('/api/abuse', {
        method: 'POST',
        body: JSON.stringify({
          reason: abuseReason,
          details: abuseDetails,
          reportId,
          targetUserId: ownerId,
        }),
      });
      toast('Report submitted. Our moderation team will review it.', 'success');
      setAbuseOpen(false);
      setAbuseDetails('');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setAbuseBusy(false);
    }
  }

  if (isMine) {
    return (
      <div className="space-y-3">
        {(status === 'ACTIVE' || status === 'POTENTIAL_MATCH' || status === 'CONTACTED') && (
          <>
            <Button className="w-full" onClick={() => void markRecovered()} disabled={statusBusy}>
              {statusBusy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
              Mark as FOUND / RECOVERED
            </Button>
            <Button variant="outline" className="w-full" onClick={() => void closeReport()} disabled={statusBusy}>
              <XCircle size={16} /> Close report
            </Button>
          </>
        )}
        <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          This is your report. You can update its status anytime. Recovered items are automatically
          removed from public discovery.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Button className="w-full" size="lg" onClick={() => void contactPoster()} disabled={contactBusy}>
        {contactBusy ? <Loader2 size={16} className="animate-spin" /> : <MessageSquare size={16} />}
        Contact poster
      </Button>
      <p className="rounded-lg bg-brand-50 p-3 text-xs text-brand-900">
        <AlertTriangle size={13} className="mr-1 inline" /> For safety, never share passwords, financial
        information or sensitive personal details. Meet in a safe public place when returning an item.
      </p>
      <Button variant="ghost" size="sm" className="w-full text-slate-500" onClick={() => setAbuseOpen(true)}>
        <Flag size={14} /> Report this listing
      </Button>
      <p className="text-center text-xs text-slate-400">{ownerName ? `Posted by ${ownerName}` : ''}</p>

      <Dialog open={abuseOpen} onClose={() => setAbuseOpen(false)} title="Report this listing">
        <div className="space-y-3">
          <div>
            <Label htmlFor="abuse-reason">Reason</Label>
            <Select id="abuse-reason" value={abuseReason} onChange={(e) => setAbuseReason(e.target.value)}>
              <option value="SPAM">Spam</option>
              <option value="FRAUD">Fraud / fake claim</option>
              <option value="HARASSMENT">Harassment</option>
              <option value="INAPPROPRIATE">Inappropriate content</option>
              <option value="PHISHING">Phishing</option>
              <option value="OTHER">Other</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="abuse-details">Details (min 10 chars)</Label>
            <Textarea
              id="abuse-details"
              value={abuseDetails}
              onChange={(e) => setAbuseDetails(e.target.value)}
              placeholder="Describe what is wrong with this listing..."
            />
          </div>
          <Button className="w-full" onClick={() => void submitAbuse()} disabled={abuseBusy}>
            {abuseBusy && <Loader2 size={16} className="animate-spin" />} Submit report
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
