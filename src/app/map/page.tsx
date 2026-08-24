'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { apiFetch } from '@/lib/client';
import type { ReportCardData } from '@/components/ReportCard';

const MapView = dynamic(() => import('@/components/MapView'), {
  ssr: false,
  loading: () => <Skeleton className="h-[60vh] rounded-xl" />,
});

interface ReportsResponse {
  reports: ReportCardData[];
}

export default function MapPage() {
  const [reports, setReports] = useState<ReportCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [kind, setKind] = useState('ALL');
  const [center] = useState<[number, number]>([31.1048, 77.1734]);
  const [myPos, setMyPos] = useState<[number, number] | null>(null);

  useEffect(() => {
    setLoading(true);
    apiFetch<ReportsResponse>(`/api/reports?kind=${kind}&limit=50`)
      .then((d) => setReports(d.reports))
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }, [kind]);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setMyPos([pos.coords.latitude, pos.coords.longitude]),
      () => undefined,
      { enableHighAccuracy: false, maximumAge: 600000 },
    );
  }, []);

  return (
    <div className="container-page py-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Map view</h1>
          <p className="text-sm text-slate-500">
            Markers show <strong>approximate</strong> areas (~1 km). Exact locations are never
            displayed. Tiles by OpenStreetMap.
          </p>
        </div>
        <Select value={kind} onChange={(e) => setKind(e.target.value)} className="h-10 w-40" aria-label="Filter map by type">
          <option value="ALL">All reports</option>
          <option value="LOST">Lost only</option>
          <option value="FOUND">Found only</option>
        </Select>
      </div>

      {loading ? (
        <Skeleton className="h-[65vh] rounded-xl" />
      ) : (
        <div className="h-[65vh] overflow-hidden rounded-xl border border-slate-200">
          <MapView reports={reports} center={center} myPos={myPos} />
        </div>
      )}

      <div className="mt-4 flex items-center gap-4 text-sm text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-red-600" /> Lost
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-emerald-600" /> Found
        </span>
        {myPos && (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-3.5 rounded-full border-2 border-brand-600 bg-brand-100" />{' '}
            Your area (~1 km)
          </span>
        )}
      </div>
    </div>
  );
}
