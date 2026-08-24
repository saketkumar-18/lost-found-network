import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, ApiError } from '@/lib/auth';

async function getConversation(id: string) {
  return prisma.conversation.findUnique({
    where: { id },
    include: {
      report: { select: { id: true, title: true, kind: true, status: true } },
      initiator: { select: { id: true, displayName: true } },
      recipient: { select: { id: true, displayName: true } },
      participants: true,
    },
  });
}

export const GET = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const conv = await getConversation(id);
    if (!conv) throw new ApiError(404, 'Conversation not found');
    const isParticipant = conv.initiatorId === user.id || conv.recipientId === user.id;
    if (!isParticipant || conv.deletedBy.includes(user.id)) throw new ApiError(404, 'Conversation not found');
    if (conv.expiresAt < new Date()) throw new ApiError(404, 'Conversation expired');

    const other = conv.initiatorId === user.id ? conv.recipient : conv.initiator;
    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' },
      take: 200,
    });

    await prisma.conversationParticipant.updateMany({
      where: { conversationId: id, userId: user.id },
      data: { lastReadAt: new Date() },
    });

    return NextResponse.json({
      conversation: {
        id: conv.id,
        report: conv.report,
        otherUser: other,
        expiresAt: conv.expiresAt.toISOString(),
      },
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

export const DELETE = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const conv = await getConversation(id);
    if (!conv) throw new ApiError(404, 'Conversation not found');
    const isParticipant = conv.initiatorId === user.id || conv.recipientId === user.id;
    if (!isParticipant) throw new ApiError(404, 'Conversation not found');

    const alreadyDeletedByOther = conv.deletedBy.length > 0 && !conv.deletedBy.includes(user.id);
    if (alreadyDeletedByOther) {
      await prisma.conversation.delete({ where: { id } });
    } else {
      await prisma.conversation.update({
        where: { id },
        data: { deletedBy: { push: user.id } },
      });
    }
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);
