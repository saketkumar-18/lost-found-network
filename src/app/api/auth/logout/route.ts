import { NextResponse } from 'next/server';
import { destroySession, getCurrentSession } from '@/lib/auth';

export async function POST() {
  const res = NextResponse.json({ ok: true });
  await destroySession(res, await getCurrentSession());
  return res;
}
