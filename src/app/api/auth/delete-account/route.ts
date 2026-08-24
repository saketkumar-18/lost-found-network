import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, destroySession } from '@/lib/auth';

/**
 * Account deletion per retention policy.
 * Deleting the user cascades to sessions, conversations, messages,
 * notifications and reports (including stored photos in the database).
 * No personal data remains after this operation.
 */
export const DELETE = withGuard(
  async () => {
    const user = await assertUser();
    await prisma.user.delete({ where: { id: user.id } });
    const res = NextResponse.json({ ok: true });
    await destroySession(res);
    return res;
  },
  { bucket: 'auth', limit: 5 },
);
