# AGENTS.md - Lost & Found Network

## Project Overview
Privacy-first, community-driven platform to report and discover lost & found items near you.
Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4, Prisma + PostgreSQL,
Leaflet/OpenStreetMap maps, Vitest + Playwright tests. Zero-cost, free-tier deployable.

## Key Commands
```bash
npm install                 # Install dependencies
npm run dev                 # Start dev server (Next.js, port 3000)
npm run build               # Prisma generate + production build
npm start                   # Serve production build
npm run lint                # ESLint (must pass)
npm run typecheck           # tsc --noEmit (must pass)
npm test                    # Unit tests (Vitest)
npm run test:integration    # API integration tests (needs Postgres + spawns dev server)
npm run test:e2e            # Playwright e2e (npx playwright install chromium first)
npm run db:push             # Sync Prisma schema to DB
npm run db:seed             # Seed categories/admin/demo data
npm run db:init             # db push + seed
npm run sweep               # Retention job (expire reports, purge chats/notifications)
npm run icons               # Generate PWA icons (sharp)
```

## Architecture Notes
- Single Next.js app: pages in `src/app/`, API Route Handlers in `src/app/api/**`, logic in `src/lib/`.
- DB: PostgreSQL via Prisma (`prisma/schema.prisma`). Local dev: `docker compose up -d db`.
- Matching engine: `src/lib/matching.ts` (category/brand/model/colour/keywords/distance/date scoring, threshold 0.35).
- Messaging: temporary chat (14-day retention), polling-based (no WebSockets).
- Real-time push optional via VAPID keys (`web-push`); in-app notifications always available.
- Build outputs: `.next/`. Uploads stored in `public/uploads/` (gitignored).

## Critical Config Files
- `prisma/schema.prisma` - database schema (source of truth)
- `src/lib/validation.ts` - Zod schemas for all public API input
- `src/lib/auth.ts` - session/auth helpers (`assertUser`, `assertAdmin`, `ApiError`)
- `src/lib/api-helpers.ts` - `withGuard` (rate limiting + error handling) for API routes
- `src/lib/geo.ts` - haversine + `approxCoordinates` (privacy: round to ~1 km)
- `next.config.ts` - security headers, manifest rewrite
- `vitest.config.ts` / `vitest.integration.config.ts` / `playwright.config.ts`

## Environment Variables (`.env`)
```
DATABASE_URL, AUTH_SECRET, SESSION_TTL_HOURS,
REPORT_RETENTION_DAYS, MESSAGE_RETENTION_DAYS, NOTIFICATION_RETENTION_DAYS,
RATE_LIMIT_* (per-bucket), RATE_LIMIT_WINDOW_SECONDS,
MAX_UPLOAD_BYTES, UPLOAD_DIR, NEXT_PUBLIC_APP_URL,
VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT,
ADMIN_EMAIL, ADMIN_PASSWORD (seed bootstrap)
```
See `docs/ENV.md`. `.env` is gitignored; never commit secrets.

## Privacy Invariants (do not regress)
- Coordinates are rounded to ~1 km (`approxCoordinates`) BEFORE storage; exact GPS is never stored.
- Sensitive categories (documents/wallets/jewellery) mask area detail publicly.
- Emails/phones are never shown on reports; all contact via temporary in-app chat.
- Chat auto-deletes (14 days), notifications 30 days, reports 60 days.
- Account deletion cascades sessions/conversations/messages/notifications/reports/photos.
- No third-party trackers, no ad profiles, no browsing history collection.

## Security Model (do not regress)
- Passwords: bcrypt (cost 12). Sessions: httpOnly SameSite=Lax cookie, HMAC-signed, 72h TTL.
- Admin: role enforced server-side via `assertAdmin()` on every admin API route and page; never rely on hiding UI.
- CSRF: SameSite=Lax + Origin check on mutating endpoints.
- Rate limiting: DB-backed sliding window per IP+bucket (`withGuard`); env-tunable.
- Uploads: magic-byte sniffing, size cap, sharp re-encode strips EXIF, random filenames.
- Input: Zod validation on every public API body (see `src/lib/validation.ts`).

## API Conventions
- New endpoints: use `withGuard(handler, { bucket, limit })` from `src/lib/api-helpers.ts`.
- Respond with NextResponse.json; throw `ApiError(status, message)` for expected errors.
- Rate-limit buckets are overridable via `RATE_LIMIT_<BUCKET>` env vars.
- See `docs/API.md` for the full reference.

## Testing
- Unit: pure logic only (`tests/unit`), no DB.
- Integration: `tests/integration` spawns a live dev server; needs `DATABASE_URL` + Postgres;
  setup clears rate-limit entries and lifts `RATE_LIMIT_*` so suites aren't throttled.
- E2E: `tests/e2e` with Playwright (own dev server on port 3210).
- Always run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` before finishing.
- CI (`.github/workflows/ci.yml`) runs all of the above with a Postgres service container.

## Common Gotchas
- Windows: Documents folder may be protected by "Controlled folder access", blocking shell
  writes to the workspace (see `docs/TROUBLESHOOTING.md`). The write/edit tools still work.
- Port 5432 may be taken by another local Postgres; set `POSTGRES_PORT` and match `DATABASE_URL`.
- Next.js 16 refuses to run a second `next dev` in the same project dir - kill leftover dev
  servers on 3110/3120-3300/3210 before test suites that spawn their own.
- `react-hooks/set-state-in-effect` is disabled in `eslint.config.mjs` (flags valid async fetch patterns).
- PWA service worker registers only in production builds.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
