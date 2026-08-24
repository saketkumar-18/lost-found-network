import prisma from './db';
import { computeMatchScore, MATCH_THRESHOLD, type MatchableReport } from './matching';
import { createNotification } from './notifications';

type ReportWithCategory = {
  id: string;
  kind: 'LOST' | 'FOUND';
  userId: string;
  title: string;
  description: string;
  color: string | null;
  brand: string | null;
  model: string | null;
  distinguishing: string | null;
  approxLat: number;
  approxLng: number;
  city: string;
  eventDate: Date;
  category: { slug: string };
};

function toMatchable(r: ReportWithCategory): MatchableReport {
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    description: r.description,
    color: r.color,
    brand: r.brand,
    model: r.model,
    distinguishing: r.distinguishing,
    categorySlug: r.category.slug,
    approxLat: r.approxLat,
    approxLng: r.approxLng,
    city: r.city,
    eventDate: r.eventDate,
  };
}

/**
 * For a report, compare it with opposite-kind reports in the same category
 * and store the top matches as "Potential Match" records. Notifies the other
 * poster without ever revealing private data.
 */
export async function findAndStoreMatches(reportId: string) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: { category: true },
  });
  if (!report || report.isHidden) return [];

  const candidates = await prisma.report.findMany({
    where: {
      kind: report.kind === 'LOST' ? 'FOUND' : 'LOST',
      status: { in: ['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED'] },
      isHidden: false,
      categoryId: report.categoryId,
    },
    include: { category: true },
    orderBy: { reportedAt: 'desc' },
    take: 200,
  });

  const source = toMatchable(report);
  const scored = candidates
    .map((c) => {
      const cand = toMatchable(c);
      const result =
        source.kind === 'LOST' ? computeMatchScore(source, cand) : computeMatchScore(cand, source);
      return { candidate: c, result };
    })
    .filter((x) => x.result.score >= MATCH_THRESHOLD)
    .sort((a, b) => b.result.score - a.result.score)
    .slice(0, 5);

  const created = [];
  for (const { candidate, result } of scored) {
    const lost = source.kind === 'LOST' ? report : candidate;
    const found = source.kind === 'LOST' ? candidate : report;
    const otherUserId = source.kind === 'LOST' ? candidate.userId : report.userId;
    try {
      const match = await prisma.match.create({
        data: {
          lostReportId: lost.id,
          foundReportId: found.id,
          score: result.score,
          source: 'AUTO',
        },
      });
      await prisma.report.updateMany({
        where: { id: { in: [lost.id, found.id] }, status: 'ACTIVE' },
        data: { status: 'POTENTIAL_MATCH' },
      });
      await createNotification({
        userId: otherUserId,
        type: 'MATCH_FOUND',
        title: 'Potential match found',
        body: `A ${candidate.kind === 'FOUND' ? 'found' : 'lost'} report similar to yours was posted: "${candidate.title}"`,
        link: `/matches`,
        matchId: match.id,
      });
      created.push(match);
    } catch {
      // duplicate (lostReportId, foundReportId) pair already exists
    }
  }
  return created;
}
