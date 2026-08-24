import { headers } from 'next/headers';
import prisma from './db';
import { envInt } from './constants';

/**
 * DB-backed sliding-window rate limiter keyed by IP+bucket.
 * Works without Redis; safe for single-instance free-tier deployments.
 */
export async function rateLimit(bucket: string, limit?: number): Promise<{ ok: boolean; retryAfterSec: number }> {
  const max = limit ?? envInt('RATE_LIMIT_DEFAULT', 120);
  const windowSec = envInt('RATE_LIMIT_WINDOW_SECONDS', 900);  const headerList = await headers();
  const ip = headerList.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const key = `${bucket}:${ip}`;
  const now = new Date();
  const windowStart = new Date(Math.floor(now.getTime() / (windowSec * 1000)) * windowSec * 1000);

  const entry = await prisma.rateLimitEntry.findUnique({ where: { key } });
  if (!entry || entry.windowStart.getTime() !== windowStart.getTime()) {
    await prisma.rateLimitEntry.upsert({
      where: { key },
      update: { count: 1, windowStart },
      create: { key, count: 1, windowStart },
    });
    return { ok: true, retryAfterSec: 0 };
  }
  if (entry.count >= max) {
    const retryAfterSec = Math.max(1, Math.ceil((windowStart.getTime() + windowSec * 1000 - now.getTime()) / 1000));
    return { ok: false, retryAfterSec };
  }
  await prisma.rateLimitEntry.update({ where: { key }, data: { count: { increment: 1 } } });
  return { ok: true, retryAfterSec: 0 };
}

export async function cleanupExpiredEntries(): Promise<number> {
  const windowSec = envInt('RATE_LIMIT_WINDOW_SECONDS', 900);
  const cutoff = new Date(Date.now() - windowSec * 2 * 1000);
  const res = await prisma.rateLimitEntry.deleteMany({ where: { windowStart: { lt: cutoff } } });
  return res.count;
}
