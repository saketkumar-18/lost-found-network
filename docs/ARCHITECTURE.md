# Architecture

Lost & Found Network is a monorepo-style Next.js application using the App Router. This document
describes the system design, data flow and key engineering decisions.

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router), React 19, TypeScript (strict), Tailwind CSS v4 | Modern, maintainable, zero-cost |
| UI components | Hand-rolled shadcn-style primitives (Button, Card, Badge, Dialog...) | No runtime UI dependency; full control |
| Forms | React Hook Form + Zod validation | Typesafe, accessible |
| Backend | Next.js Route Handlers (`src/app/api/**`) | Simpler than a separate server for this MVP |
| Database | PostgreSQL via Prisma ORM | Open source; free-tier friendly (Neon/Supabase/Railway) |
| ORM | Prisma 6 | Type-safe queries, migrations, zero-config local dev |
| Maps | Leaflet + react-leaflet + OpenStreetMap tiles | Free, no API key required |
| Images | sharp (re-encode, resize, strip EXIF) | Free, battle-tested |
| Real-time | Client polling (4s) + optional Web Push via web-push | WebSocket infra not justified for MVP |
| Tests | Vitest (unit/integration), Playwright (e2e) | Open source |
| CI/CD | GitHub Actions | Free for public repos |

## Layout

```
src/
  app/              App Router pages + Route Handlers
    api/            Server API (auth, reports, matches, conversations, admin...)
  components/       UI + feature components
  lib/              Server-side logic, validators, engine
tests/
  unit/             Pure logic tests (matching, geo, validation)
  integration/      HTTP API tests against a live dev server + Postgres
  e2e/              Playwright browser tests
prisma/             Schema + seed
scripts/            Retention sweep, icon generation
docs/               Documentation
```

## Data model

Core entities (full schema in `prisma/schema.prisma`):

- `User` - email, display name, password hash, role (USER/ADMIN)
- `Session` - hashed token sessions (httpOnly cookie)
- `ItemCategory` - curated categories (extensible via seed)
- `Report` - lost/found listing with **approximate** coordinates, status, expiry
- `ReportImage` - processed, metadata-stripped photos
- `Match` - lost<->found pairing with confidence score
- `Conversation` / `Message` / `ConversationParticipant` - temporary chat
- `Notification` - in-app + optional push
- `BlockedUser`, `AbuseReport`, `ModerationAction` - safety
- `RateLimitEntry`, `OtpCode` - abuse/security support

## Key flows

### Report lifecycle
1. User creates a report. Coordinates are rounded to 2 decimals (~1 km) **before** persistence.
2. `findAndStoreMatches` compares against opposite-kind reports in the same category.
3. High-scoring pairs create a `Match` and notify both owners (status `POTENTIAL_MATCH`).
4. Owner marks `RECOVERED`/`CLOSED`; recovered reports drop out of public discovery.
5. `npm run sweep` (or admin maintenance) expires stale reports (`EXPIRED`).

### Contact flow
1. Poster of a report gets a "Contact poster" action.
2. Creating a conversation requires auth; recipient is the report owner.
3. Chat auto-expires after 14 days (env: `MESSAGE_RETENTION_DAYS`).
4. Blocking/abuse reports are enforced server-side on message send.

## Privacy architecture

- **Approximate locations** - `src/lib/geo.ts#approxCoordinates` rounds to a ~1 km grid.
- **Sensitive categories** (documents, wallets, jewellery) get extra location masking on found reports.
- **Data minimization** - no phone numbers, no exact GPS, no tracking/ads.
- **Retention** - messages 14 days, notifications 30 days, reports 60 days, sessions 72h.
- **Account deletion** - cascades sessions/conversations/messages/notifications/reports + photos.
- See `docs/PRIVACY.md` for details and honest limitations.

## Matching engine

`src/lib/matching.ts` computes a score in `[0,1]`:

- Category match (mandatory, base 0.2)
- Brand / model / colour equality
- Keyword overlap with synonym groups (mobile/phone/bag/purse/...)
- Haversine distance decay (reports >50 km apart are heavily discounted)
- Date proximity (found near lost date)

Threshold: `MATCH_THRESHOLD = 0.35`. Scores are stored on `Match`.

## Security

See `docs/SECURITY.md` for the full model. Highlights:

- Password hashing: bcrypt (cost 12)
- Session tokens: random, stored hashed, signed via HMAC cookie suffix
- CSRF: SameSite=Lax + Origin validation on mutating endpoints
- Rate limiting: DB-backed sliding window, per-IP-per-bucket, env-tunable
- Upload safety: magic-byte sniffing, size caps, sharp re-encode (EXIF stripped), random names
- Admin: server-side `assertAdmin()` on every admin API + role check on admin pages
- No secrets in the repo; everything is env-driven

## Trade-offs & known limitations

- Real-time chat uses polling instead of WebSockets (works everywhere incl. serverless, simpler ops).
- Browser push requires VAPID keys (free, self-generated); without them the app uses in-app
  notifications only.
- Rate limiter state is per-process (Postgres-backed, so single-instance deployments are safe).
- File storage is the local filesystem by default (fine on free-tier single nodes); swap via the
  storage layer for S3-compatible services if needed.
