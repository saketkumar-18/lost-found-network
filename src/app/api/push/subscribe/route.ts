import { NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody } from '@/lib/api-helpers';
import { assertUser } from '@/lib/auth';

const subscriptionSchema = z.object({
  endpoint: z.string().url().max(2048),
  keys: z.object({ p256dh: z.string().max(512), auth: z.string().max(512) }),
});

export const GET = withGuard(async () => {
  const enabled = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
  return NextResponse.json({ enabled, publicKey: process.env.VAPID_PUBLIC_KEY ?? null });
});

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const body = await parseJsonBody(req, (data) => {
      const r = subscriptionSchema.safeParse(data);
      return r.success ? { success: true as const, data: r.data } : { success: false as const, error: r.error.issues[0]?.message ?? 'Invalid subscription' };
    });
    await prisma.pushSubscription.upsert({
      where: { endpoint: body.endpoint },
      update: { p256dh: body.keys.p256dh, auth: body.keys.auth, userId: user.id },
      create: { userId: user.id, endpoint: body.endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth },
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  },
  { bucket: 'default' },
);
