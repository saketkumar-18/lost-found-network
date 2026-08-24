# Database

PostgreSQL schema managed by Prisma. The source of truth is `prisma/schema.prisma`.

## Commands

```bash
npx prisma generate   # Generate type-safe client
npx prisma db push    # Sync schema to DB (dev / fast iteration)
npx prisma db seed    # Seed categories, admin, demo data
npx prisma studio     # GUI browser for the DB
```

For CI and production a migration folder can be added (`npx prisma migrate dev`), but `db push`
is intentionally used for zero-config local dev and simple free-tier deployments.

## Core tables

### users
`id, email (unique), displayName, passwordHash, role, isActive, createdAt, updatedAt, deletedAt`

### sessions
`id, token (unique, random 32 bytes), userId (FK cascade), userAgent, ipAddress, expiresAt`

### item_categories
`id, slug (unique), name, icon, sort, active` - seeded; extend via `prisma/seed.ts`.

### reports
The single table for both lost and found listings (`kind` discriminator).

- `approxLat / approxLng` - **always rounded to ~1 km** (privacy invariant, enforced in
  `src/lib/geo.ts` and the report API).
- `status` - `ACTIVE | POTENTIAL_MATCH | CONTACTED | RECOVERED | CLOSED | EXPIRED`
- `expiresAt` - auto-expiry enforced by `scripts/sweep.ts`
- `sensitiveCategory` - documents/wallets/jewellery; masks area-level detail publicly.

### matches
`lostReportId + foundReportId (unique pair), score, source, dismissedBy[]`

### conversations / messages / conversation_participants
Temporary chat. `expiresAt` defaults to 14 days. Deleting a conversation marks `deletedBy[]`;
when both sides delete, the row is removed.

### notifications
In-app notifications with optional `matchId` link; auto-deleted after 30 days.

### blocked_users, abuse_reports, moderation_actions
Safety/moderation records.

### rate_limit_entries, otp_codes
Rate limiter storage and (future) email OTP support.

## Indexes

Schema includes indexes on the hot query paths: report `(kind, status, isHidden)`, `city`,
`categoryId`, `(approxLat, approxLng)`, `expiresAt`, `eventDate`, `userId`; conversations
`expiresAt`; messages `(conversationId, createdAt)`; notifications `(userId, readAt)`.

## Retention

Managed by `npm run sweep` (see `scripts/sweep.ts`) and lazy expiry checks in queries.
