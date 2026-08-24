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
    const [total, users] = await Promise.all([
      prisma.user.count(),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          displayName: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { reports: true } },
        },
      }),
    ]);
    return NextResponse.json({
      total,
      page,
      users: users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString(), reportCount: u._count.reports })),
    });
  },
  { bucket: 'admin' },
);
