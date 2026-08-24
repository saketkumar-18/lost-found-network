'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton, EmptyState } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { apiFetch } from '@/lib/client';
import { Sparkles, X } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface MatchDto {
  id: string;
  score: number;
  lostReport: {
    id: string;
    title: string;
    kind: string;
    category: string;
    area: string | null;
    placeName: string;
    eventDate: string;
    status: string;
    isMine: boolean;
  };
  foundReport: {
    id: string;
    title: string;
    kind: string;
    category: string;
    area: string | null;
    placeName: string;
    eventDate: string;
    status: string;
    isMine: boolean;
  };
}

export default function MatchesPage() {
  const router = useRouter();
  const toast = useToast();
  const [matches, setMatches] = useState<MatchDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    apiFetch<{ matches: MatchDto[] }>('/api/matches')
      .then((d) => setMatches(d.matches))
      .catch((err: Error) => {
        if (err.message.includes('Authentication')) setUnauthorized(true);
      })
      .finally(() => setLoading(false));
  }, []);

  async function dismiss(id: string) {
    try {
      await apiFetch(`/api/matches/${id}/dismiss`, { method: 'POST' });
      setMatches((m) => m.filter((x) => x.id !== id));
      toast('Match dismissed.', 'success');
    } catch (err) {
      toast((err as Error).message, 'error');
    }
  }

  if (unauthorized) {
    return (
      <div className="container-page py-12">
        <EmptyState
          title="Sign in required"
          description="Sign in to see potential matches for your reports."
          action={
            <Button onClick={() => router.push('/login?redirect=/matches')}>Sign in</Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <h1 className="mb-2 text-2xl font-bold">Potential matches</h1>
      <p className="mb-6 text-sm text-slate-500">
        We compare keywords, category, location and dates. Matches are suggestions - privacy is
        protected and no one&apos;s contact details are revealed automatically.
      </p>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          title="No potential matches yet"
          description="When someone posts a report similar to yours, it will appear here."
          action={
            <Link href="/report-lost" className="text-sm font-medium">
              Report a lost item
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {matches.map((m) => (
            <Card key={m.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles size={16} className="text-amber-500" /> Potential match
                    <Badge variant="match">{m.score}%</Badge>
                  </CardTitle>
                </div>
                <button
                  aria-label="Dismiss match"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
                  onClick={() => void dismiss(m.id)}
                >
                  <X size={16} />
                </button>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <Link
                  href={`/reports/${m.lostReport.id}`}
                  className="rounded-lg border border-red-100 bg-red-50/50 p-4 hover:border-red-300"
                >
                  <Badge variant="lost">Lost</Badge>
                  <h3 className="mt-2 font-semibold">{m.lostReport.title}</h3>
                  <p className="text-xs text-slate-500">
                    {m.lostReport.placeName} · {formatDate(m.lostReport.eventDate)}
                  </p>
                  {m.lostReport.isMine && (
                    <p className="mt-1 text-xs font-medium text-brand-700">Your report</p>
                  )}
                </Link>
                <Link
                  href={`/reports/${m.foundReport.id}`}
                  className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-4 hover:border-emerald-300"
                >
                  <Badge variant="found">Found</Badge>
                  <h3 className="mt-2 font-semibold">{m.foundReport.title}</h3>
                  <p className="text-xs text-slate-500">
                    {m.foundReport.placeName} · {formatDate(m.foundReport.eventDate)}
                  </p>
                  {m.foundReport.isMine && (
                    <p className="mt-1 text-xs font-medium text-brand-700">Your report</p>
                  )}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
