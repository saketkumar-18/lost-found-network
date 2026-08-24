'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bell, Map, MessageSquare, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { useMe } from '@/lib/me-context';

function NavLink({ href, children, active }: { href: string; children: React.ReactNode; active: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
        active ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </Link>
  );
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unread, loading } = useMe();
  const [open, setOpen] = useState(false);

  const isActive = (p: string) => pathname === p || pathname.startsWith(`${p}/`);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    window.location.reload();
  }

  const links = (
    <>
      <NavLink href="/nearby" active={isActive('/nearby')}>
        <span className="inline-flex items-center gap-1.5">
          <Map size={16} /> Nearby
        </span>
      </NavLink>
      <NavLink href="/search" active={isActive('/search')}>
        <span className="inline-flex items-center gap-1.5">
          <Search size={16} /> Search
        </span>
      </NavLink>
      {user && (
        <NavLink href="/matches" active={isActive('/matches')}>
          Matches
        </NavLink>
      )}
      {user && (
        <NavLink href="/messages" active={isActive('/messages')}>
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare size={16} /> Messages
          </span>
        </NavLink>
      )}
      {user && (
        <NavLink href="/notifications" active={isActive('/notifications')}>
          <span className="relative inline-flex items-center gap-1.5">
            <Bell size={16} /> Alerts
            {unread > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </span>
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldCheck className="text-brand-600" size={24} />
          <span className="hidden sm:inline">Lost &amp; Found Network</span>
          <span className="sm:hidden">L&amp;F Network</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {links}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link href="/profile" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                {user.displayName}
              </Link>
              <Button variant="outline" size="sm" onClick={() => void logout()}>
                Sign out
              </Button>
              {user.role === 'ADMIN' && (
                <Link href="/admin" className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white">
                  Admin
                </Link>
              )}
            </>
          ) : (
            !loading && (
              <>
                {!isActive('/login') && (
                  <Button variant="outline" onClick={() => router.push('/login')}>
                    Sign in
                  </Button>
                )}
                {!isActive('/register') && (
                  <Button onClick={() => router.push('/register')}>Create account</Button>
                )}
              </>
            )
          )}
        </div>

        <button
          className="rounded-md p-2 md:hidden"
          aria-label="Toggle menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <nav className="border-t border-slate-200 bg-white p-3 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">{links}</div>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {user ? (
              <>
                <Link href="/profile" className="px-3 py-2 text-sm font-medium">
                  My profile ({user.displayName})
                </Link>
                {user.role === 'ADMIN' && (
                  <Link href="/admin" className="px-3 py-2 text-sm font-medium">
                    Admin panel
                  </Link>
                )}
                <Button variant="outline" onClick={() => void logout()}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                {!isActive('/login') && (
                  <Button variant="outline" onClick={() => router.push('/login')}>
                    Sign in
                  </Button>
                )}
                {!isActive('/register') && (
                  <Button onClick={() => router.push('/register')}>Create account</Button>
                )}
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
