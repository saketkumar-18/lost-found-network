'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { useMe } from '@/lib/me-context';
import { Ban, Flag, Loader2, Send, Timer } from 'lucide-react';

interface MessageDto {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
}

interface ConversationDto {
  id: string;
  report: { id: string; title: string; kind: string; status: string };
  otherUser: { id: string; displayName: string };
  expiresAt: string;
}

export default function ChatPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const { user } = useMe();
  const [conv, setConv] = useState<ConversationDto | null>(null);
  const [messages, setMessages] = useState<MessageDto[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blockBusy, setBlockBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const d = await apiFetch<{ conversation: ConversationDto; messages: MessageDto[] }>(
        `/api/conversations/${id}`,
      );
      setConv(d.conversation);
      setMessages(d.messages);
      if (d.messages.length > 0) lastIdRef.current = d.messages[d.messages.length - 1].id;
    } catch (err) {
      setError((err as Error).message);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const t = setInterval(async () => {
      try {
        const since = lastIdRef.current;
        const query = since ? `?since=${new Date().toISOString()}` : '';
        const d = await apiFetch<{ messages: MessageDto[] }>(
          `/api/conversations/${id}/messages${query}`,
        );
        if (d.messages.length > 0) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            const fresh = d.messages.filter((m) => !seen.has(m.id));
            if (fresh.length > 0) lastIdRef.current = fresh[fresh.length - 1].id;
            return [...prev, ...fresh].slice(-200);
          });
        }
      } catch {
        // ignore polling errors
      }
    }, 4000);
    return () => clearInterval(t);
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  async function send() {
    if (!draft.trim() || sending) return;
    setSending(true);
    try {
      const d = await apiFetch<{ message: MessageDto }>(`/api/conversations/${id}/messages`, {
        method: 'POST',
        body: JSON.stringify({ body: draft.trim() }),
      });
      setDraft('');
      setMessages((prev) => [...prev, d.message]);
      lastIdRef.current = d.message.id;
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setSending(false);
    }
  }

  async function blockUser() {
    if (!conv) return;
    setBlockBusy(true);
    try {
      await apiFetch('/api/blocks', {
        method: 'POST',
        body: JSON.stringify({ blockedUserId: conv.otherUser.id }),
      });
      toast('User blocked. They can no longer message you.', 'success');
      router.push('/messages');
    } catch (err) {
      toast((err as Error).message, 'error');
      setBlockBusy(false);
    }
  }

  async function reportUser() {
    if (!conv) return;
    try {
      await apiFetch('/api/abuse', {
        method: 'POST',
        body: JSON.stringify({
          reason: 'HARASSMENT',
          details: `Reported from conversation ${conv.id}`,
          targetUserId: conv.otherUser.id,
          reportId: conv.report.id,
        }),
      });
      toast('User reported to moderation. Thank you.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  async function deleteConversation() {
    try {
      await apiFetch(`/api/conversations/${id}`, { method: 'DELETE' });
      toast('Conversation deleted.', 'success');
      router.push('/messages');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  if (error) {
    return (
      <div className="container-page py-12 text-center">
        <h1 className="text-xl font-bold">Unable to open conversation</h1>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <Button className="mt-4" onClick={() => router.push('/messages')}>
          Back to messages
        </Button>
      </div>
    );
  }

  if (!conv || !user) {
    return (
      <div className="container-page py-12 text-center text-slate-500">
        <Loader2 className="mx-auto animate-spin" size={24} />
      </div>
    );
  }

  return (
    <div className="container-page py-6">
      <div className="mx-auto flex max-w-3xl flex-col rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-4">
          <div>
            <Link href={`/reports/${conv.report.id}`} className="font-semibold hover:underline">
              {conv.report.title}
            </Link>
            <p className="text-xs text-slate-500">
              Chat with {conv.otherUser.displayName} · auto-deletes{' '}
              {new Date(conv.expiresAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => void reportUser()}>
              <Flag size={14} /> Report
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void blockUser()} disabled={blockBusy}>
              <Ban size={14} /> Block
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void deleteConversation()}>
              Delete
            </Button>
          </div>
        </div>

        <div className="flex h-[55vh] flex-col gap-2 overflow-y-auto p-4">
          <p className="mx-auto max-w-md rounded-lg bg-brand-50 p-2 text-center text-xs text-brand-900">
            <Timer size={12} className="mr-1 inline" />
            This is a temporary chat. Messages are deleted automatically after 14 days. Never share
            passwords, OTPs, bank or ID details here.
          </p>
          {messages.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-400">
              No messages yet. Say hello and verify ownership privately.
            </p>
          )}
          {messages.map((m) => (
            <div
              key={m.id}
              className={`max-w-[80%] ${m.senderId === user.id ? 'self-end' : 'self-start'}`}
            >
              <div
                className={`rounded-2xl px-4 py-2 text-sm ${
                  m.senderId === user.id
                    ? 'rounded-br-sm bg-brand-600 text-white'
                    : 'rounded-bl-sm bg-slate-100 text-slate-900'
                }`}
              >
                {m.body}
              </div>
              <p className="mt-0.5 px-1 text-[10px] text-slate-400">
                {new Date(m.createdAt).toLocaleString()}
              </p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="flex items-end gap-2 border-t border-slate-100 p-3">
          <Textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            placeholder="Type a message... ask a verification question"
            className="min-h-11 resize-none"
            aria-label="Message"
          />
          <Button onClick={() => void send()} disabled={sending || !draft.trim()}>
            {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </Button>
        </div>
      </div>
    </div>
  );
}
