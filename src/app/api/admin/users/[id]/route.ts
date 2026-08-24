import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody } from '@/lib/api-helpers';
import { assertAdmin } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const admin = await assertAdmin();
    const { id } = await ctx.params;
    const body = await parseJsonBody<{ action: 'SUSPEND' | 'ACTIVATE' | 'DELETE' }>(req);
    if (!['SUSPEND', 'ACTIVATE', 'DELETE'].includes(body.action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (target.id === admin.id) return NextResponse.json({ error: 'Cannot modify your own account' }, { status: 400 });

    if (body.action === 'SUSPEND') {
      await prisma.user.update({ where: { id }, data: { isActive: false } });
      await prisma.session.deleteMany({ where: { userId: id } });
    } else if (body.action === 'ACTIVATE') {
      await prisma.user.update({ where: { id }, data: { isActive: true } });
    } else {
      await prisma.user.delete({ where: { id } });
    }
    await prisma.moderationAction.create({
      data: {
        adminId: admin.id,
        type: body.action === 'DELETE' ? 'DELETE_USER' : body.action === 'SUSPEND' ? 'SUSPEND_USER' : 'NOTE',
        target: id,
        note: `Admin action ${body.action} on ${target.email}`,
      },
    });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'admin' },
);
