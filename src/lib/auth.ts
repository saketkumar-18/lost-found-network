import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from './db';
import { SESSION_COOKIE, SESSION_TTL_HOURS } from './constants';
import type { Role } from '@/generated/prisma/client';

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

function computeHmac(token: string): string {
  const secret = process.env.AUTH_SECRET ?? 'dev-secret-change-me';
  return crypto.createHmac('sha256', secret).update(token).digest('base64url');
}

function parseSessionCookie(value: string): { token: string; sig: string } | null {
  const idx = value.lastIndexOf('.');
  if (idx <= 0) return null;
  return { token: value.slice(0, idx), sig: value.slice(idx + 1) };
}

export async function getCurrentSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const parsed = parseSessionCookie(value);
  if (!parsed) return null;
  if (computeHmac(parsed.token) !== parsed.sig) return null;

  const session = await prisma.session.findUnique({
    where: { token: parsed.token },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;
  if (!session.user.isActive || session.user.deletedAt) return null;

  return {
    id: session.user.id,
    email: session.user.email,
    displayName: session.user.displayName,
    role: session.user.role,
  };
}

export async function createSession(res: NextResponse, userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 3600 * 1000);
  const headerList = await headers();
  await prisma.session.create({
    data: {
      token,
      userId,
      expiresAt,
      userAgent: headerList.get('user-agent')?.slice(0, 250) ?? null,
      ipAddress: headerList.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    },
  });
  res.cookies.set(SESSION_COOKIE, `${token}.${computeHmac(token)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession(res: NextResponse, sessionUser?: SessionUser | null): Promise<void> {
  const cookieStore = await cookies();
  const value = cookieStore.get(SESSION_COOKIE)?.value;
  if (value) {
    const parsed = parseSessionCookie(value);
    if (parsed && computeHmac(parsed.token) === parsed.sig) {
      await prisma.session.deleteMany({ where: { token: parsed.token } });
    }
  }
  void sessionUser;
  res.cookies.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 0 });
}

export async function assertUser(): Promise<SessionUser> {
  const user = await getCurrentSession();
  if (!user) throw new ApiError(401, 'Authentication required');
  return user;
}

export async function assertAdmin(): Promise<SessionUser> {
  const user = await getCurrentSession();
  if (!user) throw new ApiError(401, 'Authentication required');
  if (user.role !== 'ADMIN') throw new ApiError(403, 'Admin access required');
  return user;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function errorResponse(err: unknown): NextResponse {
  if (err instanceof ApiError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error('[api]', err);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
