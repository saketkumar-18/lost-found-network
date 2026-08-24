# Security

This project is designed with production-grade security in mind while remaining fully usable with
free-tier infrastructure. This document describes the model and known limitations.

## Authentication

- Passwords hashed with **bcrypt** (cost 12).
- Session tokens are 32 random bytes, stored hashed, with an HMAC-signed cookie suffix
  (`token.signature`). The cookie is `httpOnly`, `SameSite=Lax`, `Secure` in production, and
  expires after 72h.
- Sessions are invalidated on password change and on account deletion.
- Admin role is stored on the user and enforced **server-side** (`assertAdmin`) on every admin
  API route and the admin page. Hiding UI is never the security boundary.

## CSRF

- `SameSite=Lax` cookies block cross-site state-changing requests from forms.
- Mutating API routes additionally verify the request `Origin`/`Referer` matches the app origin.

## Input validation

- All public bodies validated with Zod schemas (`src/lib/validation.ts`).
- Text length caps on every field (title 120, description 2000, message 2000, etc.).
- Dates are range-checked (no future dates).

## XSS

- React escapes output by default; no `dangerouslySetInnerHTML` is used anywhere.
- Search/descriptions are rendered as plain text.
- Headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`,
  HSTS (in prod), `Permissions-Policy` (geolocation allowed on self only).

## SQL injection

- Prisma parameterizes all queries. No string-concatenated SQL is used.

## File uploads

- Magic-byte sniffing (not just Content-Type) for JPEG/PNG/WebP.
- 6 MB size cap; 3 images per report.
- Re-encoded with `sharp` -> **EXIF/GPS metadata stripped**.
- Random filenames; stored outside the app bundle path; served with `nosniff`.

## Rate limiting & abuse

- DB-backed sliding-window limiter per IP + bucket, tunable via env
  (`RATE_LIMIT_*` in `docs/ENV.md`).
- Report creation capped per-user per-day (10).
- Abuse reports, blocking, and spam moderation flows are first-class.

## Secrets

- `.env` is gitignored; `.env.example` documents the shape only.
- No API keys, database passwords or auth secrets are committed.
- Browser bundle only ever receives `NEXT_PUBLIC_*` values.

## Authorization matrix

| Action | Anonymous | User | Owner | Admin |
| --- | --- | --- | --- | --- |
| Browse/search/map | yes | yes | yes | yes |
| Create report | no | yes | - | yes |
| Update status | no | yes | only owner | yes |
| Chat | no | participants only | participants only | - |
| Delete account | no | yes (self) | - | - |
| Admin panel/API | no | no | no | yes |

## Known limitations (honest)

- The rate limiter is single-instance (Postgres-backed). A multi-region scale-out would need a
  shared limiter (e.g. Redis) - out of scope for a free-tier MVP, documented.
- Email OTP delivery (for password reset) requires SMTP. Without SMTP the code is logged to the
  server console in non-production mode; in production, configure SMTP or a free transactional
  email provider. (Password reset is currently not surfaced in the UI; the API plumbing exists.)
- Security headers are set per-route in `next.config.ts`; a strict CSP is intentionally not
  applied because Next.js inlines bootstrap scripts (a CSP with proper nonces is a documented
  follow-up).
