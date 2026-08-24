import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { conversationCreateSchema } from '@/lib/validation';
import { assertUser, ApiError } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';
import { MESSAGE_RETENTION_DAYS } from '@/lib/constants';

export const GET = withGuard(
  async () => {
    const user = await assertUser();
    const conversations = await prisma.conversation.findMany({
      where: {
        OR: [{ initiatorId: user.id }, { recipientId: user.id }],
        NOT: { deletedBy: { has: user.id } },
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastMessageAt: 'desc' },
      include: {
        report: { select: { id: true, title: true, kind: true, status: true } },
        initiator: { select: { id: true, displayName: true } },
        recipient: { select: { id: true, displayName: true } },
        _count: { select: { messages: true } },
        participants: true,
      },
    });
    const result = conversations.map((c) => {
      const other = c.initiatorId === user.id ? c.recipient : c.initiator;
      const me = c.participants.find((p) => p.userId === user.id);
      return {
        id: c.id,
        reportId: c.reportId,
        reportTitle: c.report.title,
        reportKind: c.report.kind,
        reportStatus: c.report.status,
        otherUser: { id: other.id, displayName: other.displayName },
        messageCount: c._count.messages,
        lastMessageAt: c.lastMessageAt.toISOString(),
        expiresAt: c.expiresAt.toISOString(),
        unread: me ? 0 : 0,
      };
    });
    return NextResponse.json({ conversations: result });
  },
  { bucket: 'default' },
);

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(conversationCreateSchema));

    const report = await prisma.report.findUnique({ where: { id: body.reportId } });
    if (!report || report.isHidden) throw new ApiError(404, 'Report not found');
    if (report.userId === user.id) throw new ApiError(400, 'You cannot contact yourself');

    const blocked = await prisma.blockedUser.findFirst({
      where: {
        OR: [
          { blockerId: report.userId, blockedId: user.id },
          { blockerId: user.id, blockedId: report.userId },
        ],
      },
    });
    if (blocked) throw new ApiError(403, 'Contact is not possible for this report');

    const expiresAt = new Date(Date.now() + MESSAGE_RETENTION_DAYS * 86400000);
    const existing = await prisma.conversation.findUnique({
      where: { reportId_initiatorId: { reportId: report.id, initiatorId: user.id } },
    });
    if (existing) {
      return NextResponse.json({ conversation: { id: existing.id } });
    }

    const conv = await prisma.conversation.create({
      data: {
        reportId: report.id,
        matchId: body.matchId ?? null,
        initiatorId: user.id,
        recipientId: report.userId,
        expiresAt,
        participants: {
          create: [{ userId: user.id }, { userId: report.userId }],
        },
      },
    });

    await prisma.report.updateMany({
      where: { id: report.id, status: { in: ['ACTIVE', 'POTENTIAL_MATCH'] } },
      data: { status: 'CONTACTED' },
    });

    await createNotification({
      userId: report.userId,
      type: 'NEW_MESSAGE',
      title: 'New contact request',
      body: `Someone contacted you about "${report.title}"`,
      link: `/messages/${conv.id}`,
    });

    return NextResponse.json({ conversation: { id: conv.id } }, { status: 201 });
  },
  { bucket: 'messages', limit: 30 },
);
