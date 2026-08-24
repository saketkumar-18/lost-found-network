import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { changePasswordSchema } from '@/lib/validation';
import { assertUser, hashPassword, verifyPassword, ApiError } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request) => {
    const user = await assertUser();
    const body = await parseJsonBody(req, zodValidate(changePasswordSchema));
    const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
    if (!dbUser) throw new ApiError(404, 'User not found');
    const valid = await verifyPassword(body.currentPassword, dbUser.passwordHash);
    if (!valid) throw new ApiError(401, 'Current password is incorrect');
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(body.newPassword) },
    });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    return NextResponse.json({ ok: true });
  },
  { bucket: 'auth', limit: 20 },
);
