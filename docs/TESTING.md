# Testing

## Layers

| Layer | Tool | What it covers | Command |
| --- | --- | --- | --- |
| Unit | Vitest | Matching engine, geo math, validation schemas | `npm test` |
| Integration | Vitest (HTTP) | Auth, reports, matching, chat, blocks, admin, uploads against a live server + Postgres | `npm run test:integration` |
| E2E | Playwright | Full browser journeys | `npm run test:e2e` |

## Unit tests

Pure logic, no database required:

- `tests/unit/matching.test.ts` - scoring, thresholds, synonym matching, distance discounting
- `tests/unit/geo.test.ts` - haversine, coordinate rounding, bounding box, validity
- `tests/unit/validation.test.ts` - registration, report, message, filter, location schemas

```bash
npm test
```

## Integration tests

Requirements: a running PostgreSQL reachable via `DATABASE_URL` (see `.env.example`) and the
dev server (the setup spawns `next dev` on a free port automatically).

```bash
# 1. Start Postgres (Docker) and prepare schema + seed
docker compose up -d db
npm run db:init

# 2. Run the suite
npm run test:integration
```

The setup (`tests/integration/setup.ts`):
- loads `.env`
- clears rate-limit entries (so repeat runs aren't throttled)
- picks a free port, starts `next dev`, waits for `/api/health`
- tears the server down (on Windows via `taskkill /T`)

Covered flows: register/login/validation/duplicates, categories, create lost+found -> auto-match
-> contact -> message -> recover -> hidden from search, ownership enforcement, admin
authorization (401/403), and upload rejection of non-image files.

## E2E tests

```bash
npx playwright install chromium   # once
npm run test:e2e
```

Playwright boots its own `next dev` server (port 3210) and runs Chromium. Covered:
landing page, public pages, full report journey (create -> mark recovered -> verify hidden),
matching visible to owner, and admin redirect for regular users.

## CI

`.github/workflows/ci.yml` runs on push/PR: lint, typecheck, unit + integration tests (with a
Postgres service container), production build, and e2e (with Playwright).

## Rate limits during tests

The test server is started with lifted rate-limit buckets (`RATE_LIMIT_*`), so many
registrations from one IP don't throttle the suite. Production defaults remain conservative.
