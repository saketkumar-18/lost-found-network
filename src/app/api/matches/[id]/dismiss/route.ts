import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, ApiError } from '@/lib/auth';

export const POST = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const match = await prisma.match.findUnique({
      where: { id },
      include: { lostReport: true, foundReport: true },
    });
    if (!match) throw new ApiError(404, 'Match not found');
    const involved = match.lostReport.userId === user.id || match.foundReport.userId === user.id;
    if (!involved) throw new ApiError(403, 'Not allowed');
    await prisma.match.update({
      where: { id },
      data: { dismissedBy: { push: user.id } },
    });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'default' },
);
