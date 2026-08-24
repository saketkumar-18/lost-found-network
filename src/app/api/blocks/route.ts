import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { blockUserSchema } from '@/lib/validation';
import { assertUser, ApiError } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(blockUserSchema));
    if (body.blockedUserId === user.id) throw new ApiError(400, 'You cannot block yourself');
    const target = await prisma.user.findUnique({ where: { id: body.blockedUserId } });
    if (!target) throw new ApiError(404, 'User not found');

    await prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId: user.id, blockedId: body.blockedUserId } },
      update: {},
      create: { blockerId: user.id, blockedId: body.blockedUserId },
    });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);

export const GET = withGuard(async () => {
  const user = await assertUser();
  const blocked = await prisma.blockedUser.findMany({
    where: { blockerId: user.id },
    include: { blocked: { select: { id: true, displayName: true, email: true } } },
  });
  return NextResponse.json({
    blocked: blocked.map((b) => ({
      id: b.id,
      userId: b.blocked.id,
      displayName: b.blocked.displayName,
      email: b.blocked.email,
      createdAt: b.createdAt.toISOString(),
    })),
  });
});
