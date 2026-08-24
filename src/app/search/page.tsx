'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Skeleton, EmptyState } from '@/components/ui/skeleton';
import ReportCard, { type ReportCardData } from '@/components/ReportCard';
import { apiFetch, toQuery } from '@/lib/client';
import { Search } from 'lucide-react';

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

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [kind, setKind] = useState(params.get('kind') ?? 'ALL');
  const [category, setCategory] = useState(params.get('category') ?? '');
  const [city, setCity] = useState(params.get('city') ?? '');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>('/api/categories')
      .then((d) => setCategories(d.categories))
      .catch(() => undefined);
  }, []);

  const runSearch = (args: { q: string; kind: string; category: string; city: string; dateFrom: string; dateTo: string; page: number }) => {
    const query = toQuery({
      q: args.q || undefined,
      kind: args.kind !== 'ALL' ? args.kind : undefined,
      category: args.category || undefined,
      city: args.city || undefined,
      dateFrom: args.dateFrom || undefined,
      dateTo: args.dateTo || undefined,
      page: args.page,
      limit: 12,
    });
    apiFetch<ReportsResponse>(`/api/reports${query}`)
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => runSearch({ q, kind, category, city, dateFrom, dateTo, page }), 350);
    return () => clearTimeout(t);
  }, [q, kind, category, city, dateFrom, dateTo, page]);

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const query = toQuery({ q: q || undefined, kind: kind !== 'ALL' ? kind : undefined, category: category || undefined, city: city || undefined });
    router.replace(`/search${query}`);
    setPage(1);
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-6 text-2xl font-bold">Search lost &amp; found reports</h1>

      <form onSubmit={submitSearch} className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder='Search items: "black wallet", "iPhone", "blue backpack", "keys"...'
            className="pl-10"
            aria-label="Search query"
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select value={kind} onChange={(e) => { setKind(e.target.value); setPage(1); }} aria-label="Status filter">
            <option value="ALL">Lost + Found</option>
            <option value="LOST">Lost only</option>
            <option value="FOUND">Found only</option>
          </Select>
          <Select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Category filter">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </Select>
          <Input
            value={city}
            onChange={(e) => { setCity(e.target.value); setPage(1); }}
            placeholder="City"
            aria-label="City filter"
          />
          <Input type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} aria-label="Date from" />
          <Input type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} aria-label="Date to" />
        </div>
        <Button type="submit" size="sm" variant="secondary">
          Apply filters
        </Button>
      </form>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : data && data.reports.length === 0 ? (
        <EmptyState
          title="No matching reports"
          description="Try different keywords or remove filters. Reports expire after 60 days."
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">{data?.total ?? 0} result(s)</p>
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
              <Button variant="outline" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchInner />
    </Suspense>
  );
}
