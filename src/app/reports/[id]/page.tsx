import { notFound } from 'next/navigation';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import ReportActions from '@/components/ReportActions';
import prisma from '@/lib/db';
import { getCurrentSession } from '@/lib/auth';
import { reportToPublicDto, REPORT_SELECT } from '@/lib/report-dto';
import { MapPin, CalendarDays, Tag, Palette, Award } from 'lucide-react';
import type { Metadata } from 'next';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const report = await prisma.report.findUnique({ where: { id }, include: { category: true } }).catch(() => null);
  if (!report) return { title: 'Report not found' };
  return { title: `${report.kind === 'LOST' ? 'Lost' : 'Found'}: ${report.title}` };
}

export default async function ReportDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await getCurrentSession();

  const report = await prisma.report.findUnique({
    where: { id },
    include: { ...REPORT_SELECT, user: true },
  });
  if (!report || report.isHidden) notFound();

  const viewerId = session?.id ?? null;
  const dto = reportToPublicDto(report, viewerId);
  const isOwner = viewerId === report.userId;
  const isExpiredOrClosed = report.status === 'EXPIRED' || report.status === 'CLOSED';
  if (isExpiredOrClosed && !isOwner && session?.role !== 'ADMIN') notFound();

  const statusColors: Record<string, 'default' | 'match' | 'outline' | 'recovered'> = {
    ACTIVE: 'default',
    POTENTIAL_MATCH: 'match',
    CONTACTED: 'outline',
    RECOVERED: 'recovered',
    CLOSED: 'outline',
    EXPIRED: 'outline',
  };

  return (
    <div className="container-page py-8">
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <div className="relative">
              {dto.images[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={dto.images[0].path}
                  alt={dto.title}
                  className="h-72 w-full rounded-t-xl object-cover"
                />
              ) : (
                <div className="flex h-40 items-center justify-center rounded-t-xl bg-slate-100 text-6xl">
                  🔍
                </div>
              )}
            </div>
            {dto.images.length > 1 && (
              <div className="flex gap-2 p-3">
                {dto.images.slice(1).map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={img.id} src={img.path} alt="" className="h-20 w-24 rounded-md object-cover" />
                ))}
              </div>
            )}
            <CardHeader>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge variant={dto.kind === 'LOST' ? 'lost' : 'found'}>
                  {dto.kind === 'LOST' ? 'Lost' : 'Found'}
                </Badge>
                <Badge variant={statusColors[report.status] ?? 'outline'}>
                  {report.status.replace(/_/g, ' ')}
                </Badge>
              </div>
              <CardTitle className="text-2xl">{dto.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-slate-700">{report.description}</p>
              {report.distinguishing && !dto.sensitiveLocation && (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                  <strong>Distinguishing:</strong> {report.distinguishing}
                </p>
              )}
              {dto.sensitiveLocation && dto.kind === 'FOUND' && !isOwner && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  Exact location hidden for privacy. Contact the poster to arrange a safe return.
                  To prevent fraud, be ready to answer verification questions.
                </p>
              )}
              <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                <span className="inline-flex items-center gap-2">
                  <Tag size={16} className="text-brand-600" /> {dto.category.name}
                </span>
                {report.color && (
                  <span className="inline-flex items-center gap-2">
                    <Palette size={16} className="text-brand-600" /> Colour: {report.color}
                  </span>
                )}
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={16} className="text-brand-600" />{' '}
                  {dto.kind === 'LOST' ? 'Lost' : 'Found'} on {formatDate(report.eventDate)}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin size={16} className="text-brand-600" /> {dto.placeName}, {dto.city}
                </span>
                {report.rewardInfo && (
                  <span className="inline-flex items-center gap-2">
                    <Award size={16} className="text-brand-600" /> {report.rewardInfo}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Take action</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportActions
                reportId={report.id}
                isMine={isOwner}
                kind={dto.kind}
                status={report.status}
                ownerName={report.user.displayName}
                ownerId={isOwner ? undefined : report.userId}
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6 text-xs leading-relaxed text-slate-500">
              <h3 className="mb-1 font-semibold text-slate-700">Safety reminder</h3>
              Do not share passwords, financial information or sensitive personal details. Meet in a
              safe public place when returning an item. Report suspicious listings to our
              moderation team.
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
