import { Prisma } from '@/generated/prisma/client';

export const REPORT_SELECT = Prisma.validator<Prisma.ReportInclude>()({
  category: true,
  images: true,
});

export type ReportWithCategory = Prisma.ReportGetPayload<{
  include: typeof REPORT_SELECT;
}>;

export interface ReportDto {
  id: string;
  kind: 'LOST' | 'FOUND';
  status: string;
  title: string;
  description: string;
  color: string | null;
  brand: string | null;
  model: string | null;
  distinguishing: string | null;
  rewardInfo: string | null;
  category: { slug: string; name: string; icon: string | null };
  approxLat: number;
  approxLng: number;
  placeName: string;
  area: string | null;
  city: string;
  eventDate: string;
  reportedAt: string;
  isMine: boolean;
  images: Array<{ id: string; path: string }>;
  sensitiveLocation: boolean;
}

/**
 * Public-safe view of a report. Never includes owner identity exact contacts
 * or exact GPS. Sensitive categories get their placeName masked to area level.
 */
export function reportToPublicDto(r: ReportWithCategory, viewerUserId: string | null): ReportDto {
  const isMine = viewerUserId === r.userId;
  const maskSensitive = r.sensitiveCategory && r.kind === 'FOUND' && !isMine;
  return {
    id: r.id,
    kind: r.kind,
    status: r.status,
    title: r.title,
    description: r.description,
    color: r.color,
    brand: r.brand,
    model: r.model,
    distinguishing: r.distinguishing,
    rewardInfo: r.rewardInfo,
    category: { slug: r.category.slug, name: r.category.name, icon: r.category.icon },
    approxLat: r.approxLat,
    approxLng: r.approxLng,
    placeName: maskSensitive && r.area ? `Near ${r.area}` : r.placeName,
    area: r.area,
    city: r.city,
    eventDate: r.eventDate.toISOString(),
    reportedAt: r.reportedAt.toISOString(),
    isMine,
    images: r.images.map((i) => ({ id: i.id, path: i.path })),
    sensitiveLocation: r.sensitiveCategory,
  };
}
