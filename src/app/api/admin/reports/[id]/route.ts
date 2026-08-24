import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { assertAdmin } from '@/lib/auth';
import { adminPatchReportSchema } from '@/lib/validation';

export const POST = withGuard(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const admin = await assertAdmin();
    const { id } = await ctx.params;
    const body = await parseJsonBody(req, zodValidate(adminPatchReportSchema));

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) return NextResponse.json({ error: 'Report not found' }, { status: 404 });

    await prisma.report.update({
      where: { id },
      data: {
        ...(body.isHidden !== undefined ? { isHidden: body.isHidden } : {}),
        ...(body.status ? { status: body.status, updatedStatusAt: new Date() } : {}),
      },
    });

    await prisma.moderationAction.create({
      data: {
        adminId: admin.id,
        type: body.isHidden ? 'HIDE_REPORT' : 'NOTE',
        target: id,
        note: `Patched report: hidden=${body.isHidden ?? report.isHidden} status=${body.status ?? report.status}`,
      },
    });

    return NextResponse.json({ ok: true });
  },
  { bucket: 'admin' },
);

export const DELETE = withGuard(
  async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const admin = await assertAdmin();
    const { id } = await ctx.params;
    const report = await prisma.report.findUnique({ where: { id } });
    if (!report) return NextResponse.json({ error: 'Report not found' }, { status: 404 });

    await prisma.report.delete({ where: { id } });
    await prisma.moderationAction.create({
      data: { adminId: admin.id, type: 'DELETE_REPORT', target: id, note: `Deleted report "${report.title}"` },
    });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'admin' },
);
