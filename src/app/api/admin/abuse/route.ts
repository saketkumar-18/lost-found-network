import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { assertAdmin } from '@/lib/auth';
import { adminAbuseDecisionSchema } from '@/lib/validation';

export const GET = withGuard(
  async (req: Request) => {
    await assertAdmin();
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
    const limit = 20;
    const [total, abuseReports] = await Promise.all([
      prisma.abuseReport.count(),
      prisma.abuseReport.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { reporter: { select: { displayName: true, email: true } } },
      }),
    ]);
    return NextResponse.json({
      total,
      page,
      abuseReports: abuseReports.map((a) => ({
        id: a.id,
        reason: a.reason,
        details: a.details,
        status: a.status,
        targetUserId: a.targetUserId,
        reportId: a.reportId,
        reporter: a.reporter,
        createdAt: a.createdAt.toISOString(),
      })),
    });
  },
  { bucket: 'admin' },
);

export const POST = withGuard(
  async (req: Request) => {
    const admin = await assertAdmin();
    const body = await parseJsonBody(req, zodValidate(adminAbuseDecisionSchema.extend({ id: z.string() })));
    const target = await prisma.abuseReport.findUnique({ where: { id: body.id } });
    if (!target) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.$transaction(async (tx) => {
      await tx.abuseReport.update({
        where: { id: body.id },
        data: { status: body.decision === 'ACTION_TAKEN' ? 'ACTION_TAKEN' : 'DISMISSED' },
      });
      if (body.decision === 'ACTION_TAKEN' && body.action) {
        if (body.action === 'DELETE_REPORT' && target.reportId) {
          await tx.report.deleteMany({ where: { id: target.reportId } });
        }
        if (body.action === 'HIDE_REPORT' && target.reportId) {
          await tx.report.updateMany({ where: { id: target.reportId }, data: { isHidden: true } });
        }
        if (body.action === 'SUSPEND_USER' && target.targetUserId) {
          await tx.user.updateMany({ where: { id: target.targetUserId }, data: { isActive: false } });
        }
        await tx.moderationAction.create({
          data: { adminId: admin.id, type: body.action, target: target.reportId ?? target.targetUserId ?? '-', note: body.note ?? null },
        });
      }
    });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'admin' },
);
