'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { timeAgo, cn } from '@/lib/utils';
import { Bell, CheckCheck, Sparkles, MessageSquare, CheckCircle2 } from 'lucide-react';

interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

const ICONS: Record<string, React.ReactNode> = {
  MATCH_FOUND: <Sparkles size={18} className="text-amber-500" />,
  NEW_MESSAGE: <MessageSquare size={18} className="text-brand-600" />,
  RECOVERY_CONFIRMED: <CheckCircle2 size={18} className="text-emerald-600" />,
  REPORT_UPDATED: <Bell size={18} className="text-slate-500" />,
  SYSTEM: <Bell size={18} className="text-slate-500" />,
};

export default function NotificationsPage() {
  const toast = useToast();
  const [notifications, setNotifications] = useState<NotificationDto[] | null>(null);

  useEffect(() => {
    apiFetch<{ notifications: NotificationDto[] }>('/api/notifications')
      .then((d) => setNotifications(d.notifications))
      .catch(() => setNotifications([]));
  }, []);

  async function markAllRead() {
    try {
      await apiFetch('/api/notifications', { method: 'POST', body: JSON.stringify({}) });
      setNotifications((n) => n?.map((x) => ({ ...x, readAt: new Date().toISOString() })) ?? null);
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  const unread = notifications?.filter((n) => !n.readAt).length ?? 0;

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Notifications</h1>
          <p className="text-sm text-slate-500">Automatically deleted after 30 days.</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" onClick={() => void markAllRead()}>
            <CheckCheck size={16} /> Mark all as read
          </Button>
        )}
      </div>

      {!notifications ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-20 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <Card className="p-10 text-center text-slate-500">
          <Bell className="mx-auto mb-2 text-slate-300" size={32} />
          No notifications yet. You&apos;ll be alerted about potential matches and new messages.
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => {
            const content = (
              <div className={cn('flex items-start gap-3 rounded-xl border p-4', !n.readAt ? 'border-brand-200 bg-brand-50/40' : 'border-slate-200 bg-white')}>
                <span className="mt-0.5">{ICONS[n.type] ?? <Bell size={18} className="text-slate-500" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-sm text-slate-600">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}{!n.readAt ? ' · New' : ''}</p>
                </div>
              </div>
            );
            return n.link ? (
              <Link key={n.id} href={n.link} className="block hover:opacity-90">
                {content}
              </Link>
            ) : (
              <div key={n.id}>{content}</div>
            );
          })}
        </div>
      )}
    </div>
  );
}
