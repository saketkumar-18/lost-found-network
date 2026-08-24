import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser } from '@/lib/auth';
import { markAllRead } from '@/lib/notifications';

export const GET = withGuard(
  async () => {
    const user = await assertUser();
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return NextResponse.json({
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        body: n.body,
        link: n.link,
        readAt: n.readAt?.toISOString() ?? null,
        createdAt: n.createdAt.toISOString(),
      })),
    });
  },
  { bucket: 'default' },
);

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const data = (await req.json().catch(() => ({ readAll: true }))) as { readAll?: boolean; id?: string };
    if (data.id) {
      await prisma.notification.updateMany({
        where: { id: data.id, userId: user.id },
        data: { readAt: new Date() },
      });
    } else {
      await markAllRead(user.id);
    }
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);
