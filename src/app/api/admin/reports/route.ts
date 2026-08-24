import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertAdmin } from '@/lib/auth';

export const GET = withGuard(
  async (req: Request) => {
    await assertAdmin();
    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get('page') ?? '1'));
    const limit = 20;
    const [total, reports] = await Promise.all([
      prisma.report.count(),
      prisma.report.findMany({
        orderBy: { reportedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: true,
          user: { select: { id: true, displayName: true, email: true } },
          images: true,
        },
      }),
    ]);
    return NextResponse.json({
      total,
      page,
      reports: reports.map((r) => ({
        id: r.id,
        kind: r.kind,
        title: r.title,
        status: r.status,
        isHidden: r.isHidden,
        city: r.city,
        category: r.category.name,
        owner: r.user,
        reportedAt: r.reportedAt.toISOString(),
        imageCount: r.images.length,
      })),
    });
  },
  { bucket: 'admin' },
);
