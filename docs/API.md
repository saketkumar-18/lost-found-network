# API Reference

Base URL: `/api` (same origin, JSON). Mutating endpoints require a session cookie
(`lf_session`) set by `/api/auth/login` or `/api/auth/register`.

## Auth

### POST /api/auth/register
Body: `{ email, displayName, password }`. Creates a user + session. `201`.

### POST /api/auth/login
Body: `{ email, password }`. Returns session cookie. `200`.

### POST /api/auth/logout
Destroys the current session. `200`.

### GET /api/auth/me
Returns `{ user, meta: { reportCount, unreadNotifications, conversations } }` or `{ user: null }`.

### POST /api/auth/change-password
Body: `{ currentPassword, newPassword }`. Invalidates other sessions.

### DELETE /api/auth/delete-account
Deletes the account, sessions, conversations, messages, notifications, reports and stored photos.

## Discovery (public)

### GET /api/categories
Returns `{ categories }`.

### GET /api/reports
Query params: `q, kind (LOST|FOUND|ALL), category (slug), city, area, lat, lng, radiusKm,
dateFrom, dateTo, sort (recent|distance), page, limit`.

Returns `{ reports, total, page, totalPages }`. Reports are DTO-masked (no owner email/phone;
sensitive locations further masked). Recovered/closed/expired/hidden reports are excluded unless
viewed by their owner (or an admin).

### GET /api/reports/:id
Public detail view. Returns `{ report }`.

### GET /api/reports?kind=... (map data)
The map page reuses `/api/reports` with a large `limit`.

## Reports (authenticated)

### POST /api/reports?kind=LOST|FOUND
Body: `{ categorySlug, title, description, color?, brand?, model?, distinguishing?, location:
{ lat, lng }, placeName, area?, city, eventDate, rewardInfo? }`.

Coordinates are rounded server-side to ~1 km before storage. Triggers auto-matching. `201`.

### POST /api/reports/:id/status
Body: `{ status: ACTIVE|POTENTIAL_MATCH|CONTACTED|RECOVERED|CLOSED|EXPIRED }`. Owner only.
`RECOVERED` notifies the counterpart report owner.

### POST /api/reports/:id/images
Multipart `FormData` with `image` file. Max 3 per report. Validates type/size, strips EXIF,
compresses. Owner only. `201`.

### DELETE /api/reports/:id/images/:imageId
Owner only.

## Matches

### GET /api/matches
Matches for the current user's reports (not dismissed), highest score first.

### POST /api/matches/:id/dismiss
Owner of either report dismisses a match (it is hidden for them).

## Messaging

### GET /api/conversations
Active conversations involving the user.

### POST /api/conversations
Body: `{ reportId, matchId? }`. Creates (or reuses) a conversation with the report owner.
Prevents self-contact and blocked pairs. Sets the report status to `CONTACTED`. `201`.

### GET /api/conversations/:id
Conversation + latest 200 messages. Participants only.

### DELETE /api/conversations/:id
Soft-deletes for the caller; hard-deletes once both sides delete.

### GET /api/conversations/:id/messages?since=ISO
Newer messages only (polling-friendly).

### POST /api/conversations/:id/messages
Body: `{ body }` (max 2000 chars). Blocks are enforced. `201`.

## Notifications

### GET /api/notifications
Current user's notifications (max 50, newest first).

### POST /api/notifications
Body: `{}` (mark all read) or `{ id }` (mark one read).

### GET /api/push/subscribe
Returns `{ enabled, publicKey }` (VAPID status).

### POST /api/push/subscribe
Body: `{ endpoint, keys: { p256dh, auth } }`. Saves a Web Push subscription.

## Safety

### GET /api/blocks, POST /api/blocks (`{ blockedUserId }`), DELETE /api/blocks/:id

### POST /api/abuse
Body: `{ targetUserId?, reportId?, reason, details }`.

## Admin (requires ADMIN role; returns 403 otherwise)

### GET /api/admin/stats
Dashboard stats + recent reports.

### GET /api/admin/reports, POST /api/admin/reports/:id (`{ isHidden?, status? }`), DELETE /api/admin/reports/:id

### GET /api/admin/users, POST /api/admin/users/:id (`{ action: SUSPEND|ACTIVATE|DELETE }`)

### GET /api/admin/abuse, POST /api/admin/abuse (`{ id, decision: DISMISSED|ACTION_TAKEN, action?, note? }`)

## Health

### GET /api/health
`{ status: 'ok', time, version }`.
