'use client';

import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="container-page grid gap-8 py-10 text-sm sm:grid-cols-3">
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Lost &amp; Found Network</h3>
          <p className="text-slate-500">
            A privacy-first community platform to report and discover lost &amp; found items nearby.
            No exact locations, no exposed contacts, temporary messaging.
          </p>
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Quick links</h3>
          <ul className="space-y-1">
            <li>
              <Link href="/report-lost">Report a lost item</Link>
            </li>
            <li>
              <Link href="/report-found">Report a found item</Link>
            </li>
            <li>
              <Link href="/nearby">Browse nearby</Link>
            </li>
            <li>
              <Link href="/map">Map view</Link>
            </li>
            <li>
              <Link href="/safety">Safety center</Link>
            </li>
          </ul>
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Privacy &amp; policies</h3>
          <ul className="space-y-1">
            <li>
              <Link href="/privacy">Privacy policy</Link>
            </li>
            <li>
              <Link href="/privacy#retention">Data retention</Link>
            </li>
            <li>
              <Link href="/safety#anti-fraud">Anti-fraud guidance</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        Open-source · Free forever · Runs on PostgreSQL + Next.js
      </div>
    </footer>
  );
}
