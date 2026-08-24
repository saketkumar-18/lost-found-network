import { NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { withGuard, parseJsonBody, zodValidate } from '@/lib/api-helpers';
import { registerSchema } from '@/lib/validation';
import { createSession, hashPassword } from '@/lib/auth';

export const POST = withGuard(
  async (req: Request) => {
    const body = await parseJsonBody(req, zodValidate(registerSchema));

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email: body.email,
        displayName: body.displayName,
        passwordHash: await hashPassword(body.password),
      },
    });

    const res = NextResponse.json(
      {
        user: { id: user.id, email: user.email, displayName: user.displayName, role: user.role },
      },
      { status: 201 },
    );
    await createSession(res, user.id);
    return res;
  },
  { bucket: 'auth', limit: 10 },
);
