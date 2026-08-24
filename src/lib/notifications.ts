import prisma from './db';
import { NOTIFICATION_RETENTION_DAYS } from './constants';
import type { NotificationType } from '@/generated/prisma/client';

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
  matchId?: string | null;
}

export async function createNotification(input: CreateNotificationInput) {
  const expiresAt = new Date(Date.now() + NOTIFICATION_RETENTION_DAYS * 86400000);
  const note = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      link: input.link ?? null,
      matchId: input.matchId ?? null,
      expiresAt,
    },
  });

  await maybeSendPush(input.userId, input.title, input.body, input.link ?? null);
  return note;
}

async function maybeSendPush(userId: string, title: string, body: string, link: string | null) {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return;
  try {
    const webpush = await import('web-push');
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com',
      publicKey,
      privateKey,
    );
    const subs = await prisma.pushSubscription.findMany({ where: { userId } });
    const payload = JSON.stringify({ title, body, link });
    await Promise.allSettled(
      subs.map((s) =>
        webpush
          .sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload)
          .catch(async () => {
            await prisma.pushSubscription.deleteMany({ where: { endpoint: s.endpoint } });
          }),
      ),
    );
  } catch {
    // Push is best-effort; never break business flow because of it.
  }
}

export async function markAllRead(userId: string): Promise<number> {
  const res = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return res.count;
}
