import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody } from '@/lib/api-helpers';
import { reportFilterSchema, lostReportSchema, foundReportSchema } from '@/lib/validation';
import { assertUser, getCurrentSession } from '@/lib/auth';
import { approxCoordinates } from '@/lib/geo';
import { findAndStoreMatches } from '@/lib/match-service';
import { reportToPublicDto, REPORT_SELECT } from '@/lib/report-dto';
import { SENSITIVE_CATEGORIES } from '@/lib/constants';

export const GET = withGuard(
  async (req: Request) => {
    const url = new URL(req.url);
    const query = Object.fromEntries(url.searchParams.entries());
    const f = reportFilterSchema.parse({
      q: query.q || undefined,
      kind: (query.kind as 'LOST' | 'FOUND' | 'ALL' | undefined) ?? 'ALL',
      category: query.category || undefined,
      city: query.city || undefined,
      area: query.area || undefined,
      lat: query.lat || undefined,
      lng: query.lng || undefined,
      radiusKm: query.radiusKm || undefined,
      dateFrom: query.dateFrom || undefined,
      dateTo: query.dateTo || undefined,
      sort: (query.sort as 'recent' | 'distance' | undefined) ?? 'recent',
      page: query.page ? Number(query.page) : 1,
      limit: query.limit ? Number(query.limit) : 12,
    });

    const where: Record<string, unknown> = {
      isHidden: false,
      status: { in: ['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED'] },
      expiresAt: { gt: new Date() },
    };
    if (f.kind && f.kind !== 'ALL') where.kind = f.kind;
    if (f.category) {
      where.category = { slug: f.category };
    }
    if (f.city) where.city = { contains: f.city, mode: 'insensitive' };
    if (f.area) where.area = { contains: f.area, mode: 'insensitive' };
    if (f.dateFrom || f.dateTo) {
      where.eventDate = {
        ...(f.dateFrom ? { gte: f.dateFrom } : {}),
        ...(f.dateTo ? { lte: f.dateTo } : {}),
      };
    }
    if (f.q) {
      where.OR = [
        { title: { contains: f.q, mode: 'insensitive' } },
        { description: { contains: f.q, mode: 'insensitive' } },
        { placeName: { contains: f.q, mode: 'insensitive' } },
        { brand: { contains: f.q, mode: 'insensitive' } },
        { color: { contains: f.q, mode: 'insensitive' } },
      ];
    }
    if (f.lat !== undefined && f.lng !== undefined && f.radiusKm) {
      const approx = approxCoordinates(f.lat, f.lng);
      const r = f.radiusKm;
      const latDelta = r / 111;
      const lngDelta = r / (111 * Math.cos((approx.lat * Math.PI) / 180));
      where.approxLat = { gte: approx.lat - latDelta, lte: approx.lat + latDelta };
      where.approxLng = { gte: approx.lng - lngDelta, lte: approx.lng + lngDelta };
    }

    const page = f.page ?? 1;
    const limit = f.limit ?? 12;
    const session = await getCurrentSession();
    const [total, reports] = await Promise.all([
      prisma.report.count({ where: where as never }),
      prisma.report.findMany({
        where: where as never,
        include: REPORT_SELECT,
        orderBy: { reportedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    let dtos = reports.map((r) => reportToPublicDto(r, session?.id ?? null));
    if (f.sort === 'distance' && f.lat !== undefined && f.lng !== undefined) {
      const origin = approxCoordinates(f.lat, f.lng);
      dtos = dtos
        .map((d) => ({
          d,
          dist: haversineKm(origin.lat, origin.lng, d.approxLat, d.approxLng),
        }))
        .sort((a, b) => a.dist - b.dist)
        .map((x) => ({ ...x.d, distanceKm: Math.round(x.dist * 10) / 10 }));
    }

    return NextResponse.json({
      reports: dtos,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  },
  { bucket: 'default' },
);

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const url = new URL(req.url);
    const kind = url.searchParams.get('kind') ?? 'LOST';
    const schema = kind === 'FOUND' ? foundReportSchema : lostReportSchema;
    const body = await parseJsonBody(req, (data) => {
      try {
        return { success: true as const, data: schema.parse(data) };
      } catch (err) {
        const issues = (err as { issues?: Array<{ message: string }> }).issues ?? [];
        return { success: false as const, error: issues[0]?.message ?? 'Validation failed' };
      }
    });

    // Rate limit report creation per user (implicit anti-spam + explicit cap)
    const recentCount = await prisma.report.count({
      where: { userId: user.id, reportedAt: { gte: new Date(Date.now() - 86400000) } },
    });
    if (recentCount >= 10) {
      return NextResponse.json(
        { error: 'Daily report limit reached (10 per day). Please try tomorrow.' },
        { status: 429 },
      );
    }

    const category = await prisma.itemCategory.findUnique({ where: { slug: body.categorySlug } });
    if (!category) {
      return NextResponse.json({ error: 'Unknown category' }, { status: 400 });
    }

    const approx = approxCoordinates(body.location.lat, body.location.lng);
    const report = await prisma.report.create({
      data: {
        kind: kind === 'FOUND' ? 'FOUND' : 'LOST',
        userId: user.id,
        categoryId: category.id,
        title: body.title,
        description: body.description,
        color: body.color || null,
        brand: body.brand || null,
        model: body.model || null,
        distinguishing: body.distinguishing || null,
        rewardInfo: 'rewardInfo' in body ? (body as { rewardInfo?: string }).rewardInfo ?? null : null,
        approxLat: approx.lat,
        approxLng: approx.lng,
        placeName: body.placeName,
        area: body.area || null,
        city: body.city,
        eventDate: body.eventDate,
        expiresAt: new Date(Date.now() + 60 * 86400000),
        sensitiveCategory: SENSITIVE_CATEGORIES.includes(category.slug),
      },
      include: REPORT_SELECT,
    });

    await findAndStoreMatches(report.id);
    return NextResponse.json({ report: reportToPublicDto(report, user.id) }, { status: 201 });
  },
  { bucket: 'report-create', limit: 20 },
);
