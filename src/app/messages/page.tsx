'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton, EmptyState } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { timeAgo } from '@/lib/utils';
import { MessageSquare, Trash2 } from 'lucide-react';

interface ConversationDto {
  id: string;
  reportId: string;
  reportTitle: string;
  reportKind: string;
  reportStatus: string;
  otherUser: { id: string; displayName: string };
  messageCount: number;
  lastMessageAt: string;
  expiresAt: string;
}

export default function MessagesPage() {
  const router = useRouter();
  const toast = useToast();
  const [conversations, setConversations] = useState<ConversationDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const load = () => {
    apiFetch<{ conversations: ConversationDto[] }>('/api/conversations')
      .then((d) => setConversations(d.conversations))
      .catch((err: Error) => {
        if (err.message.includes('Authentication')) setUnauthorized(true);
      })
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  async function remove(id: string) {
    try {
      await apiFetch(`/api/conversations/${id}`, { method: 'DELETE' });
      setConversations((c) => c.filter((x) => x.id !== id));
      toast('Conversation deleted.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  if (unauthorized) {
    return (
      <div className="container-page py-12">
        <EmptyState
          title="Sign in required"
          description="Sign in to see your messages."
          action={<Button onClick={() => router.push('/login?redirect=/messages')}>Sign in</Button>}
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Messages</h1>
        <p className="text-sm text-slate-500">
          Temporary, private conversations. Chats auto-delete after 14 days to protect everyone&apos;s
          privacy.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          description="When someone contacts you about a report, the conversation appears here."
        />
      ) : (
        <div className="space-y-3">
          {conversations.map((c) => (
            <Card key={c.id} className="flex items-center justify-between gap-3 p-4">
              <Link href={`/messages/${c.id}`} className="flex flex-1 items-center gap-3">
                <span className="rounded-lg bg-brand-50 p-2.5 text-brand-700">
                  <MessageSquare size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{c.reportTitle}</span>
                  <span className="block truncate text-sm text-slate-500">
                    {c.otherUser.displayName} · {c.messageCount} message(s) ·{' '}
                    {timeAgo(c.lastMessageAt)}
                  </span>
                </span>
                <Badge variant={c.reportKind === 'LOST' ? 'lost' : 'found'}>
                  {c.reportKind === 'LOST' ? 'Lost' : 'Found'}
                </Badge>
              </Link>
              <button
                aria-label="Delete conversation"
                onClick={() => void remove(c.id)}
                className="rounded-md p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 size={16} />
              </button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
