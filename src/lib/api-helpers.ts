import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';

/**
 * Wraps an API handler with standard rate limiting + error handling.
 * Passes through Next.js route context (params promise) when present.
 * The per-bucket limit can be overridden via RATE_LIMIT_<BUCKET> env var
 * (e.g. RATE_LIMIT_AUTH) for testing/ops tuning.
 */
export function withGuard<Ctx = unknown>(
  handler: (req: Request, ctx: Ctx) => Promise<NextResponse>,
  opts: { bucket: string; limit?: number } = { bucket: 'default' },
) {
  const bucketLimit =
    Number(process.env[`RATE_LIMIT_${opts.bucket.toUpperCase()}`] ?? '') || opts.limit;
  return async (req: Request, ctx: Ctx): Promise<NextResponse> => {
    try {
      const limit = await rateLimit(opts.bucket, bucketLimit);
      if (!limit.ok) {
        return NextResponse.json(
          { error: 'Too many requests. Please try again later.' },
          { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
        );
      }
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof JsonParseError) {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
      if (err instanceof Error && 'issues' in err) {
        const issues = (err as unknown as { issues?: Array<{ message: string }> }).issues;
        return NextResponse.json(
          { error: issues?.[0]?.message ?? 'Validation failed' },
          { status: 400 },
        );
      }
      return errorResponse(err);
    }
  };
}

/** Generic JSON parse wrapper with 400 handling. */
export async function parseJsonBody<T>(
  req: Request,
  validate?: (data: unknown) => { success: true; data: T } | { success: false; error: string },
): Promise<T> {
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    throw new JsonParseError('Invalid JSON body');
  }
  if (validate) {
    const result = validate(data as never);
    if (!result.success) throw new JsonParseError(result.error);
    return result.data;
  }
  return data as T;
}

export class JsonParseError extends Error {}

export function zodValidate<T>(schema: { parse: (x: unknown) => T }) {
  return (data: unknown): { success: true; data: T } | { success: false; error: string } => {
    try {
      const parsed = schema.parse(data);
      return { success: true, data: parsed };
    } catch (err) {
      const issues = (err as { issues?: Array<{ message: string }> }).issues ?? [];
      const first = issues[0]?.message ?? 'Validation failed';
      return { success: false, error: first };
    }
  };
}
