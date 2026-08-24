import { NextResponse } from 'next/server';
import { getCurrentSession } from '@/lib/auth';
import prisma from '@/lib/db';

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ user: null });
  const [reportCount, unread, conversations] = await Promise.all([
    prisma.report.count({ where: { userId: session.id } }),
    prisma.notification.count({ where: { userId: session.id, readAt: null } }),
    prisma.conversation.count({
      where: {
        OR: [{ initiatorId: session.id }, { recipientId: session.id }],
        NOT: { deletedBy: { has: session.id } },
      },
    }),
  ]);
  return NextResponse.json({
    user: session,
    meta: { reportCount, unreadNotifications: unread, conversations },
  });
}
