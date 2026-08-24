import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { loginSchema } from '@/lib/validation';
import { createSession, verifyPassword } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request) => {
    const body = await parseJsonBody(req, zodValidate(loginSchema));

    const user = await prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !user.isActive || user.deletedAt) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    const valid = await verifyPassword(body.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
    });
    await createSession(res, user.id);
    return res;
  },
  { bucket: 'auth', limit: 15 },
);
