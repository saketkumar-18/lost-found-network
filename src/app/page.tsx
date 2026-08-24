import Link from 'next/link';
import {
  ArrowRight,
  Bell,
  HandHeart,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import prisma from '@/lib/db';
import ReportCard, { type ReportCardData } from '@/components/ReportCard';

export const dynamic = 'force-dynamic';

async function getRecentAndLocations() {
  const reports = await prisma.report.findMany({
    where: {
      isHidden: false,
      status: { in: ['ACTIVE', 'POTENTIAL_MATCH', 'CONTACTED'] },
      expiresAt: { gt: new Date() },
    },
    orderBy: { reportedAt: 'desc' },
    take: 4,
    include: { category: true, images: true },
  });
  const cities = await prisma.report.groupBy({
    by: ['city'],
    where: { isHidden: false },
    _count: { _all: true },
    orderBy: { _count: { city: 'desc' } },
    take: 6,
  });
  return { reports, cities };
}

export default async function HomePage() {
  let reports: Array<{
    id: string;
    kind: 'LOST' | 'FOUND';
    title: string;
    category: { name: string };
    approxLat: number;
    approxLng: number;
    placeName: string;
    city: string;
    eventDate: Date;
    reportedAt: Date;
    status: string;
    images: Array<{ id: string; path: string }>;
  }> = [];
  let cities: Array<{ city: string; _count: { _all: number } }> = [];
  try {
    ({ reports, cities } = await getRecentAndLocations());
  } catch {
    // DB not migrated yet - show landing without data
  }
  const reportData: ReportCardData[] = reports.map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    category: { name: r.category.name },
    approxLat: r.approxLat,
    approxLng: r.approxLng,
    placeName: r.placeName,
    city: r.city,
    eventDate: r.eventDate.toISOString(),
    reportedAt: r.reportedAt.toISOString(),
    status: r.status,
    images: r.images,
  }));

  return (
    <div>
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="container-page py-14 text-center sm:py-20">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-medium text-brand-800">
            <Sparkles size={14} /> Privacy-first · Community-driven · 100% free
          </p>
          <h1 className="mx-auto max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Lost something? It might be <span className="text-brand-600">close by</span>.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-slate-600">
            Report lost and found items, discover nearby reports, and reconnect with your things
            through a safe, temporary messaging system.
          </p>

          <form action="/search" className="mx-auto mt-8 flex max-w-xl gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                name="q"
                type="search"
                placeholder='Try "black wallet", "iPhone", "blue backpack"...'
                className="h-12 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm shadow-sm focus:outline-2 focus:outline-brand-500"
                aria-label="Search lost and found reports"
              />
            </div>
            <Button size="lg" type="submit">
              Search
            </Button>
          </form>

          <div className="mx-auto mt-6 flex max-w-lg flex-wrap items-center justify-center gap-3">
            <Link href="/report-lost" className={buttonVariants({ size: 'lg' })}>
              Report Lost Item <ArrowRight size={16} />
            </Link>
            <Link href="/report-found" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
              Report Found Item <HandHeart size={16} />
            </Link>
            <Link href="/nearby" className={buttonVariants({ variant: 'ghost', size: 'lg' })}>
              Browse Nearby <MapPin size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-10">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="text-2xl font-bold">Recent reports</h2>
          <Link href="/nearby" className="text-sm font-medium">
            View all →
          </Link>
        </div>
        {reportData.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">
              No reports yet. Be the first to{' '}
              <Link href="/report-lost" className="font-medium">
                report a lost item
              </Link>{' '}
              or{' '}
              <Link href="/report-found" className="font-medium">
                a found item
              </Link>
              .
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {reportData.map((r) => (
              <ReportCard key={r.id} report={r} />
            ))}
          </div>
        )}
      </section>

      {cities.length > 0 && (
        <section className="container-page pb-10">
          <h2 className="mb-4 text-2xl font-bold">Popular locations</h2>
          <div className="flex flex-wrap gap-2">
            {cities.map((c) => (
              <Link
                key={c.city}
                href={`/search?city=${encodeURIComponent(c.city)}`}
                className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm hover:border-brand-400 hover:bg-brand-50"
              >
                <MapPin size={14} className="mr-1.5 inline text-brand-600" />
                {c.city} ({c._count._all})
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="bg-white py-12">
        <div className="container-page">
          <h2 className="mb-8 text-center text-2xl font-bold">How it works</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <Search size={22} />,
                title: '1. Report',
                text: 'Describe what you lost or found with an approximate area only.',
              },
              {
                icon: <Sparkles size={22} />,
                title: '2. Auto-matching',
                text: 'Our engine compares lost & found reports by keywords, category, place and date.',
              },
              {
                icon: <Bell size={22} />,
                title: '3. Get notified',
                text: 'You get a notification when a potential match appears. No personal data is revealed.',
              },
              {
                icon: <MessageSquare size={22} />,
                title: '4. Connect safely',
                text: 'Chat through temporary in-app messages that auto-delete. Verify ownership privately.',
              },
            ].map((s) => (
              <Card key={s.title}>
                <CardContent className="pt-6">
                  <div className="mb-3 inline-flex rounded-lg bg-brand-50 p-3 text-brand-700">
                    {s.icon}
                  </div>
                  <h3 className="mb-1 font-semibold">{s.title}</h3>
                  <p className="text-sm text-slate-500">{s.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-12">
        <Card className="border-brand-200 bg-brand-50/50">
          <CardContent className="flex flex-col items-start gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-white p-3 text-brand-700 shadow-sm">
                <ShieldCheck size={26} />
              </div>
              <div>
                <h2 className="text-lg font-bold">Your privacy is built in</h2>
                <p className="max-w-xl text-sm text-slate-600">
                  Approximate locations only - exact GPS is never stored. No emails or phone
                  numbers shown publicly. Chats auto-delete after 14 days.
                  Read our <Link href="/privacy" className="font-medium underline">privacy policy</Link>.
                </p>
              </div>
            </div>
            <Link href="/safety" className={buttonVariants({ variant: 'outline' })}>
              Visit Safety Center
            </Link>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
