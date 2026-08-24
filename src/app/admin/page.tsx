'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { timeAgo, cn } from '@/lib/utils';
import { Activity, AlertTriangle, BarChart3, FileText, ShieldCheck, Users } from 'lucide-react';

type Tab = 'overview' | 'reports' | 'users' | 'abuse';

interface Stats {
  users: number;
  reports: number;
  activeReports: number;
  lost: number;
  found: number;
  recovered: number;
  matches: number;
  openAbuse: number;
  conversations: number;
  activeSessions: number;
}

interface RecentReport {
  id: string;
  kind: string;
  title: string;
  status: string;
  isHidden: boolean;
  category: string;
  city: string;
  postedBy: string;
  reportedAt: string;
}

interface AdminReportRow {
  id: string;
  kind: string;
  title: string;
  status: string;
  isHidden: boolean;
  city: string;
  category: string;
  owner: { id: string; displayName: string; email: string };
  reportedAt: string;
  imageCount: number;
}

interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  reportCount: number;
}

interface AbuseRow {
  id: string;
  reason: string;
  details: string;
  status: string;
  targetUserId: string | null;
  reportId: string | null;
  reporter: { displayName: string; email: string };
  createdAt: string;
}

export default function AdminPage() {
  const router = useRouter();
  const toast = useToast();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>('overview');

  useEffect(() => {
    apiFetch<{ user: { role: string } | null }>('/api/auth/me')
      .then((d) => {
        if (!d.user) {
          router.push('/login?redirect=/admin');
          setAuthorized(false);
        } else if (d.user.role !== 'ADMIN') {
          router.push('/');
          setAuthorized(false);
        } else {
          setAuthorized(true);
        }
      })
      .catch(() => {
        router.push('/login?redirect=/admin');
        setAuthorized(false);
      });
  }, [router]);

  if (authorized === null) {
    return (
      <div className="container-page py-12">
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex items-center gap-3">
        <span className="rounded-xl bg-slate-900 p-3 text-white">
          <ShieldCheck size={24} />
        </span>
        <div>
          <h1 className="text-2xl font-bold">Admin dashboard</h1>
          <p className="text-sm text-slate-500">Moderation, analytics and system health.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
        {(
          [
            ['overview', 'Overview', <Activity key="o" size={15} />],
            ['reports', 'Reports', <FileText key="r" size={15} />],
            ['users', 'Users', <Users key="u" size={15} />],
            ['abuse', 'Abuse reports', <AlertTriangle key="a" size={15} />],
          ] as Array<[Tab, string, React.ReactNode]>
        ).map(([key, label, icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium',
              tab === key ? 'bg-white shadow' : 'text-slate-600',
            )}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'reports' && <ReportsTab refresh={router.refresh} toast={toast} />}
      {tab === 'users' && <UsersTab toast={toast} />}
      {tab === 'abuse' && <AbuseTab toast={toast} />}
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 pt-6">
        <span className="rounded-lg bg-brand-50 p-2.5 text-brand-700">{icon}</span>
        <div>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-xs text-slate-500">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewTab() {
  const [data, setData] = useState<{ stats: Stats; recentReports: RecentReport[] } | null>(null);
  useEffect(() => {
    apiFetch<{ stats: Stats; recentReports: RecentReport[] }>('/api/admin/stats')
      .then(setData)
      .catch(() => setData(null));
  }, []);

  if (!data) return <Skeleton className="h-72 rounded-xl" />;

  const s = data.stats;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total users" value={s.users} icon={<Users size={18} />} />
        <StatCard label="Active reports" value={s.activeReports} icon={<FileText size={18} />} />
        <StatCard label="Lost reports" value={s.lost} icon={<FileText size={18} />} />
        <StatCard label="Found reports" value={s.found} icon={<FileText size={18} />} />
        <StatCard label="Recovered" value={s.recovered} icon={<BarChart3 size={18} />} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Matches made" value={s.matches} icon={<Activity size={18} />} />
        <StatCard label="Open abuse reports" value={s.openAbuse} icon={<AlertTriangle size={18} />} />
        <StatCard label="Conversations" value={s.conversations} icon={<Users size={18} />} />
        <StatCard label="Sessions (24h)" value={s.activeSessions} icon={<Activity size={18} />} />
        <StatCard label="All reports" value={s.reports} icon={<FileText size={18} />} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Latest reports</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                <th className="py-2">Type</th>
                <th className="py-2">Title</th>
                <th className="py-2">Status</th>
                <th className="py-2">City</th>
                <th className="py-2">Posted</th>
              </tr>
            </thead>
            <tbody>
              {data.recentReports.map((r) => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2">
                    <Badge variant={r.kind === 'LOST' ? 'lost' : 'found'}>{r.kind}</Badge>
                  </td>
                  <td className="py-2">{r.title}</td>
                  <td className="py-2">{r.status}{r.isHidden ? ' (hidden)' : ''}</td>
                  <td className="py-2">{r.city}</td>
                  <td className="py-2 text-slate-500">{timeAgo(r.reportedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

function ReportsTab({ toast }: { refresh: () => void; toast: (m: string, t?: 'success' | 'error') => void }) {
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const load = useCallback(() => {
    apiFetch<{ total: number; reports: AdminReportRow[] }>(`/api/admin/reports?page=${page}`)
      .then((d) => {
        setReports(d.reports);
        setTotal(d.total);
      })
      .catch(() => undefined);
  }, [page]);
  useEffect(load, [load]);

  async function toggle(id: string, isHidden: boolean) {
    try {
      await apiFetch(`/api/admin/reports/${id}`, { method: 'POST', body: JSON.stringify({ isHidden }) });
      toast(`Report ${isHidden ? 'hidden' : 'restored'}.`, 'success');
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }
  async function remove(id: string) {
    try {
      await apiFetch(`/api/admin/reports/${id}`, { method: 'DELETE' });
      toast('Report deleted.', 'success');
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  return (
    <Card>
      <CardContent className="overflow-x-auto pt-6">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th className="py-2">Type</th>
              <th className="py-2">Title</th>
              <th className="py-2">Status</th>
              <th className="py-2">Owner</th>
              <th className="py-2">Hidden</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id} className="border-b border-slate-100">
                <td className="py-2">
                  <Badge variant={r.kind === 'LOST' ? 'lost' : 'found'}>{r.kind}</Badge>
                </td>
                <td className="py-2">{r.title}</td>
                <td className="py-2">{r.status}</td>
                <td className="py-2 text-slate-500">{r.owner.email}</td>
                <td className="py-2">{r.isHidden ? 'Yes' : 'No'}</td>
                <td className="flex gap-1 py-2">
                  <Button size="sm" variant="outline" onClick={() => void toggle(r.id, !r.isHidden)}>
                    {r.isHidden ? 'Restore' : 'Hide'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void remove(r.id)}>
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
          <span>{total} total</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Prev
            </Button>
            <Button variant="outline" size="sm" disabled={reports.length < 20} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function UsersTab({ toast }: { toast: (m: string, t?: 'success' | 'error') => void }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    apiFetch<{ users: AdminUserRow[] }>(`/api/admin/users?page=${page}`)
      .then((d) => setUsers(d.users))
      .catch(() => undefined);
  }, [page]);
  useEffect(load, [load]);

  async function action(id: string, actionType: 'SUSPEND' | 'ACTIVATE' | 'DELETE') {
    try {
      await apiFetch(`/api/admin/users/${id}`, { method: 'POST', body: JSON.stringify({ action: actionType }) });
      toast('Done.', 'success');
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  return (
    <Card>
      <CardContent className="overflow-x-auto pt-6">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
              <th className="py-2">Name</th>
              <th className="py-2">Email</th>
              <th className="py-2">Role</th>
              <th className="py-2">Status</th>
              <th className="py-2">Reports</th>
              <th className="py-2">Joined</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-slate-100">
                <td className="py-2">{u.displayName}</td>
                <td className="py-2 text-slate-500">{u.email}</td>
                <td className="py-2">{u.role}</td>
                <td className="py-2">
                  <Badge variant={u.isActive ? 'found' : 'lost'}>{u.isActive ? 'Active' : 'Suspended'}</Badge>
                </td>
                <td className="py-2">{u.reportCount}</td>
                <td className="py-2 text-slate-500">{timeAgo(u.createdAt)}</td>
                <td className="flex gap-1 py-2">
                  {u.role !== 'ADMIN' && (
                    <>
                      {u.isActive ? (
                        <Button size="sm" variant="outline" onClick={() => void action(u.id, 'SUSPEND')}>
                          Suspend
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => void action(u.id, 'ACTIVATE')}>
                          Activate
                        </Button>
                      )}
                      <Button size="sm" variant="danger" onClick={() => void action(u.id, 'DELETE')}>
                        Delete
                      </Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 flex gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Prev
          </Button>
          <Button variant="outline" size="sm" disabled={users.length < 20} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function AbuseTab({ toast }: { toast: (m: string, t?: 'success' | 'error') => void }) {
  const [rows, setRows] = useState<AbuseRow[]>([]);
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    apiFetch<{ abuseReports: AbuseRow[] }>(`/api/admin/abuse?page=${page}`)
      .then((d) => setRows(d.abuseReports))
      .catch(() => undefined);
  }, [page]);
  useEffect(load, [load]);

  async function decide(id: string, decision: 'DISMISSED' | 'ACTION_TAKEN', action?: string) {
    try {
      await apiFetch('/api/admin/abuse', {
        method: 'POST',
        body: JSON.stringify({ id, decision, action }),
      });
      toast('Decision saved.', 'success');
      load();
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  return (
    <div className="space-y-3">
      {rows.length === 0 && (
        <Card className="p-8 text-center text-sm text-slate-500">No abuse reports.</Card>
      )}
      {rows.map((a) => (
        <Card key={a.id}>
          <CardContent className="pt-6">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="lost">{a.reason}</Badge>
              <Badge variant="outline">{a.status}</Badge>
              <span className="text-xs text-slate-400">
                Reported by {a.reporter.email} · {timeAgo(a.createdAt)}
              </span>
            </div>
            <p className="text-sm text-slate-700">{a.details}</p>
            {a.status === 'OPEN' && (
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => void decide(a.id, 'DISMISSED')}>
                  Dismiss
                </Button>
                {a.reportId && (
                  <Button size="sm" variant="outline" onClick={() => void decide(a.id, 'ACTION_TAKEN', 'HIDE_REPORT')}>
                    Hide listing
                  </Button>
                )}
                {a.targetUserId && (
                  <Button size="sm" variant="danger" onClick={() => void decide(a.id, 'ACTION_TAKEN', 'SUSPEND_USER')}>
                    Suspend user
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          Prev
        </Button>
        <Button variant="outline" size="sm" disabled={rows.length < 20} onClick={() => setPage((p) => p + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
