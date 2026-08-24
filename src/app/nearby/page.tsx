'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Skeleton, EmptyState } from '@/components/ui/skeleton';
import ReportCard, { type ReportCardData } from '@/components/ReportCard';
import { apiFetch, toQuery } from '@/lib/client';
import { Crosshair, Map } from 'lucide-react';
import Link from 'next/link';

const RADII = [2, 5, 10, 25, 50];

interface Category {
  id: string;
  slug: string;
  name: string;
}

interface ReportsResponse {
  reports: ReportCardData[];
  total: number;
  page: number;
  totalPages: number;
}

function NearbyInner() {
  const params = useSearchParams();
  const [kind, setKind] = useState<'ALL' | 'LOST' | 'FOUND'>(
    (params.get('kind') as 'ALL' | 'LOST' | 'FOUND') ?? 'ALL',
  );
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [radiusKm, setRadiusKm] = useState(Number(params.get('radiusKm') ?? 10));
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loc, setLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/api/categories')
      .then((d) => setCategories(d.categories))
      .catch(() => undefined);
  }, []);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const query = toQuery({
        kind,
        category: category || undefined,
        lat: loc?.lat,
        lng: loc?.lng,
        radiusKm: loc ? radiusKm : undefined,
        sort: loc ? 'distance' : 'recent',
        page,
        limit: 12,
      });
      const res = await apiFetch<ReportsResponse>(`/api/reports${query}`);
      setData(res);
    } catch {
      setData({ reports: [], total: 0, page: 1, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [kind, category, radiusKm, loc, page]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  function locate() {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setLocError('Location permission denied. Showing all recent reports instead.'),
      { enableHighAccuracy: false, maximumAge: 600000 },
    );
  }

  const summary = useMemo(() => {
    if (!loc) return 'Showing latest reports across all areas.';
    return `Showing reports within ${radiusKm} km of your approximate location.`;
  }, [loc, radiusKm]);

  return (
    <div className="container-page py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Nearby reports</h1>
        <Link href="/map" className="inline-flex items-center gap-1.5 text-sm font-medium">
          <Map size={16} /> Map view
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <Button variant={loc ? 'default' : 'outline'} onClick={locate}>
          <Crosshair size={16} />
          {loc ? 'Location set (approx)' : 'Use my location'}
        </Button>
        {loc && (
          <>
            <label className="flex items-center gap-2 text-sm">
              Radius
              <Select
                value={String(radiusKm)}
                onChange={(e) => {
                  setRadiusKm(Number(e.target.value));
                  setPage(1);
                }}
                className="h-9 w-28"
              >
                {RADII.map((r) => (
                  <option key={r} value={r}>
                    {r} km
                  </option>
                ))}
              </Select>
            </label>
          </>
        )}
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
          {(['ALL', 'LOST', 'FOUND'] as const).map((k) => (
            <button
              key={k}
              onClick={() => {
                setKind(k);
                setPage(1);
              }}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                kind === k ? 'bg-white shadow' : 'text-slate-600'
              }`}
            >
              {k === 'ALL' ? 'All' : k === 'LOST' ? 'Lost' : 'Found'}
            </button>
          ))}
        </div>
        <Select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="h-9 w-44"
          aria-label="Filter by category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>

      <p className="mb-4 text-sm text-slate-500">
        {summary}{' '}
        {data && (
          <span className="font-medium text-slate-700">
            {data.total} report{data.total === 1 ? '' : 's'} found.
          </span>
        )}
      </p>
      {locError && <p className="mb-4 rounded-md bg-amber-50 p-2 text-sm text-amber-800">{locError}</p>}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : data && data.reports.length === 0 ? (
        <EmptyState
          title="No reports found"
          description="Try widening the radius, changing the category, or browse all recent reports."
          action={
            <Button variant="outline" onClick={() => { setLoc(null); setKind('ALL'); setCategory(''); }}>
              Show all reports
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data?.reports.map((r) => (
              <ReportCard key={r.id} report={r} />
            ))}
          </div>
          {data && data.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="text-sm text-slate-500">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function NearbyPage() {
  return (
    <Suspense>
      <NearbyInner />
    </Suspense>
  );
}
