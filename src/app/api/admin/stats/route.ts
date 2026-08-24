import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertAdmin } from '@/lib/auth';

export const GET = withGuard(
  async () => {
    await assertAdmin();
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 86400000);

    const [users, reports, activeReports, lost, found, recovered, matches, openAbuse, conversations, activeSessions] =
      await Promise.all([
        prisma.user.count(),
        prisma.report.count(),
        prisma.report.count({ where: { status: { in: ['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED'] }, isHidden: false } }),
        prisma.report.count({ where: { kind: 'LOST' } }),
        prisma.report.count({ where: { kind: 'FOUND' } }),
        prisma.report.count({ where: { status: 'RECOVERED' } }),
        prisma.match.count(),
        prisma.abuseReport.count({ where: { status: 'OPEN' } }),
        prisma.conversation.count(),
        prisma.session.count({ where: { expiresAt: { gt: now }, createdAt: { gte: dayAgo } } }),
      ]);

    const recentReports = await prisma.report.findMany({
      orderBy: { reportedAt: 'desc' },
      take: 8,
      include: { category: true, user: { select: { displayName: true, email: true } } },
    });

    return NextResponse.json({
      stats: { users, reports, activeReports, lost, found, recovered, matches, openAbuse, conversations, activeSessions },
      recentReports: recentReports.map((r) => ({
        id: r.id,
        kind: r.kind,
        title: r.title,
        status: r.status,
        isHidden: r.isHidden,
        category: r.category.name,
        city: r.city,
        postedBy: r.user.email,
        reportedAt: r.reportedAt.toISOString(),
      })),
    });
  },
  { bucket: 'admin' },
);
