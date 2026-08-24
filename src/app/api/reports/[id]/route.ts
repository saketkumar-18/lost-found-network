import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { reportToPublicDto, REPORT_SELECT } from '@/lib/report-dto';

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const session = await getCurrentSession();
  const report = await prisma.report.findUnique({
    where: { id },
    include: { ...REPORT_SELECT, user: true },
  });
  if (!report || report.isHidden) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }
  if (report.status === 'EXPIRED' || report.status === 'CLOSED') {
    if (!session || (session.id !== report.userId && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }
  }

  const dto = reportToPublicDto(report, session?.id ?? null);
  const isOwner = session?.id === report.userId;
  return NextResponse.json({
    report: {
      ...dto,
      owner: { displayName: report.user.displayName },
      posterId: session && isOwner ? report.userId : undefined,
    },
  });
}
