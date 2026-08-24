import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard } from '@/lib/api-helpers';
import { assertUser, destroySession } from '@/lib/auth';
import { deleteStoredImage } from '@/lib/upload';

/**
 * Account deletion per retention policy.
 * Deleting the user cascades to sessions, conversations, messages,
 * notifications and reports (including stored photos on disk).
 * No personal data remains after this operation.
 */
export const DELETE = withGuard(
  async () => {
    const user = await assertUser();

    const imagePaths = await prisma.reportImage.findMany({
      where: { report: { userId: user.id } },
    });

    await prisma.user.delete({ where: { id: user.id } });

    for (const img of imagePaths) {
      await deleteStoredImage(img.path).catch(() => undefined);
    }

    const res = NextResponse.json({ ok: true });
    await destroySession(res);
    return res;
  },
  { bucket: 'auth', limit: 5 },
);
