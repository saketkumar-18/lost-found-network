import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { messageSchema } from '@/lib/validation';
import { assertUser, ApiError } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export const GET = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const conv = await prisma.conversation.findUnique({ where: { id } });
    if (!conv) throw new ApiError(404, 'Not found');
    const isParticipant = conv.initiatorId === user.id || conv.recipientId === user.id;
    if (!isParticipant || conv.deletedBy.includes(user.id) || conv.expiresAt < new Date())
      throw new ApiError(404, 'Not found');

    const since = new URL(_req.url).searchParams.get('since');
    const messages = await prisma.message.findMany({
      where: {
        conversationId: id,
        ...(since ? { createdAt: { gt: new Date(since) } } : {}),
      },
      orderBy: { createdAt: 'asc' },
      take: 100,
    });
    return NextResponse.json({
      messages: messages.map((m) => ({
        id: m.id,
        senderId: m.senderId,
        body: m.body,
        createdAt: m.createdAt.toISOString(),
      })),
    });
  },
  { bucket: 'default' },
);

export const POST = withGuard(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(messageSchema));

    const conv = await prisma.conversation.findUnique({
      where: { id },
      include: { report: true },
    });
    if (!conv) throw new ApiError(404, 'Conversation not found');
    const isParticipant = conv.initiatorId === user.id || conv.recipientId === user.id;
    if (!isParticipant || conv.deletedBy.includes(user.id))
      throw new ApiError(404, 'Conversation not found');
    if (conv.expiresAt < new Date())
      throw new ApiError(410, 'This conversation has expired and can no longer be used');

    const recipientId = conv.initiatorId === user.id ? conv.recipientId : conv.initiatorId;

    const blocker = await prisma.blockedUser.findFirst({
      where: { blockerId: recipientId, blockedId: user.id },
    });
    if (blocker) throw new ApiError(403, 'You cannot send messages to this user');

    const message = await prisma.message.create({
      data: { conversationId: id, senderId: user.id, body: body.body },
    });
    await prisma.conversation.update({
      where: { id },
      data: { lastMessageAt: new Date() },
    });

    const convWithReport = await prisma.conversation.findUnique({
      where: { id },
      include: { report: { select: { title: true } } },
    });
    await createNotification({
      userId: recipientId,
      type: 'NEW_MESSAGE',
      title: 'New message',
      body: `New message about "${convWithReport?.report.title ?? 'your report'}"`,
      link: `/messages/${id}`,
    });

    return NextResponse.json(
      {
        message: {
          id: message.id,
          senderId: message.senderId,
          body: message.body,
          createdAt: message.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  },
  { bucket: 'messages', limit: 60 },
);
