import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser } from '@/lib/auth';
import { REPORT_SELECT } from '@/lib/report-dto';

export const GET = withGuard(
  async () => {
    const user = await assertUser();
    const matches = await prisma.match.findMany({
      where: {
        NOT: { dismissedBy: { has: user.id } },
        OR: [
          { lostReport: { userId: user.id } },
          { foundReport: { userId: user.id } },
        ],
      },
      orderBy: { score: 'desc' },
      take: 50,
      include: {
        lostReport: { include: REPORT_SELECT },
        foundReport: { include: REPORT_SELECT },
      },
    });
    return NextResponse.json({
      matches: matches.map((m) => ({
        id: m.id,
        score: Math.round(m.score * 100),
        lostReport: {
          id: m.lostReport.id,
          title: m.lostReport.title,
          kind: m.lostReport.kind,
          category: m.lostReport.category.name,
          area: m.lostReport.area,
          placeName: m.lostReport.placeName,
          eventDate: m.lostReport.eventDate.toISOString(),
          status: m.lostReport.status,
          isMine: m.lostReport.userId === user.id,
        },
        foundReport: {
          id: m.foundReport.id,
          title: m.foundReport.title,
          kind: m.foundReport.kind,
          category: m.foundReport.category.name,
          area: m.foundReport.area,
          placeName: m.foundReport.placeName,
          eventDate: m.foundReport.eventDate.toISOString(),
          status: m.foundReport.status,
          isMine: m.foundReport.userId === user.id,
        },
      })),
    });
  },
  { bucket: 'default' },
);
