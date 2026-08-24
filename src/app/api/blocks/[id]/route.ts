import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, ApiError } from '@/lib/auth';

export const DELETE = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const entry = await prisma.blockedUser.findFirst({ where: { id, blockerId: user.id } });
    if (!entry) throw new ApiError(404, 'Block entry not found');
    await prisma.blockedUser.delete({ where: { id: entry.id } });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);
