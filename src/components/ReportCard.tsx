import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatDate, timeAgo } from '@/lib/utils';

export interface ReportCardData {
  id: string;
  kind: 'LOST' | 'FOUND';
  title: string;
  category: { name: string };
  approxLat: number;
  approxLng: number;
  placeName: string;
  city: string;
  eventDate: string;
  reportedAt: string;
  status: string;
  images: Array<{ id: string; path: string }>;
  distanceKm?: number;
}

export default function ReportCard({ report }: { report: ReportCardData }) {
  const kind = report.kind === 'LOST' ? 'Lost' : 'Found';
  const variant = report.kind === 'LOST' ? 'lost' : 'found';

  return (
    <Link href={`/reports/${report.id}`} className="block transition-transform hover:-translate-y-0.5">
      <Card className="overflow-hidden">
        <div className="relative h-36 w-full bg-slate-100">
          {report.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={report.images[0].path}
              alt={report.title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-4xl">🔍</div>
          )}
          <div className="absolute left-2 top-2">
            <Badge variant={variant}>{kind}</Badge>
          </div>
        </div>
        <div className="p-4">
          <h3 className="mb-1 line-clamp-1 font-semibold">{report.title}</h3>
          <p className="text-sm text-slate-500">
            {report.placeName}, {report.city}
          </p>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <span>
              {kind} {formatDate(report.eventDate)}
            </span>
            <span>{report.distanceKm != null ? `${report.distanceKm} km · ` : ''}{timeAgo(report.reportedAt)}</span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
