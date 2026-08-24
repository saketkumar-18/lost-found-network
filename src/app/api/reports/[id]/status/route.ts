import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { reportStatusSchema } from '@/lib/validation';
import { assertUser, ApiError } from '@/lib/auth';
import { createNotification } from '@/lib/notifications';

export const POST = withGuard(
  async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
    const { id } = await ctx.params;
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(reportStatusSchema));

    const report = await prisma.report.findUnique({ where: { id } });
    if (!report || report.userId !== user.id) throw new ApiError(404, 'Report not found');

    const updated = await prisma.report.update({
      where: { id },
      data: {
        status: body.status,
        updatedStatusAt: new Date(),
        ...(body.status === 'RECOVERED' ? { recoveredAt: new Date() } : {}),
      },
    });

    if (body.status === 'RECOVERED') {
      const linked = await prisma.match.findFirst({
        where: { OR: [{ lostReportId: id }, { foundReportId: id }] },
        include: { lostReport: true, foundReport: true },
      });
      if (linked) {
        const counterpart = linked.lostReportId === id ? linked.foundReport : linked.lostReport;
        await createNotification({
          userId: counterpart.userId,
          type: 'RECOVERY_CONFIRMED',
          title: 'Item recovered',
          body: `A report matching "${report.title}" was marked recovered. Thanks for helping!`,
          link: `/reports/${counterpart.id}`,
        });
      }
    }

    return NextResponse.json({ report: { id: updated.id, status: updated.status } });
  },
  { bucket: 'default' },
);
