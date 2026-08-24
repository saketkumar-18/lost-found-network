# Privacy

Privacy is a core engineering requirement, not a bolt-on. This page explains exactly what the
platform stores, what it never stores, and its technical limitations. We do not claim "100%
anonymity" - no real system can. Read the public-facing Privacy Policy at `/privacy` too.

## Data minimization

We collect only what is functionally necessary:

| Data | Purpose | Retention |
| --- | --- | --- |
| Email | Login identity, moderation contact | Until account deletion |
| Display name | Show on reports/chat | Until account deletion |
| Password hash | Authentication | Until account deletion |
| Approximate coordinates (~1 km) | Nearby discovery, matching | Report lifetime (60 days) |
| Report text/photos | Community listings | Report lifetime |
| Chat messages | Communication | 14 days |
| Notifications | Alerts | 30 days |
| IP + user-agent | Rate limiting, session security | Rolling window |
| Abuse reports | Moderation | As long as needed |

## What we never store

- Exact GPS coordinates or location history
- Phone numbers
- Contact lists, browsing history, advertising profiles
- Third-party analytics/tracker beacons
- We never sell or share personal data

## Location privacy

- `src/lib/geo.ts#approxCoordinates` rounds coordinates to 2 decimal places (~1 km grid) before
  any persistence. Public APIs and the map only ever receive the rounded values.
- Browser geolocation is optional and explained in the UI; the exact position is used only to
  place an approximate marker.
- For sensitive categories (documents, wallets, jewellery) found items hide their area-level
  place name from non-owners, so exact pick-up spots aren't exposed.

## Contact privacy

- Emails and phone numbers are **never** displayed on reports or in chat.
- All communication goes through temporary in-app conversations that auto-delete
  (`MESSAGE_RETENTION_DAYS`, default 14).
- Users can block, delete conversations, and report abuse at any time.

## Account deletion

"Delete My Account" (in the profile) cascades to sessions, conversations, messages,
notifications, reports and stored photos. The user record is removed.

## Auto-expiration

`npm run sweep` (or manual admin action) expires reports after 60 days and purges expired
messages, notifications and rate-limit entries.

## Technical limitations (honest disclosure)

- Moderators can, when investigating abuse, associate a report with its account email.
- IP addresses pass through infrastructure (hosting provider) and are used for rate limiting.
- If you enable browser push notifications, message titles/bodies transit the browser vendor's
  push service (end-to-end encryption is not implemented).
- Backups by your hosting provider may retain deleted data temporarily per provider policy.
- Browser-level fingerprinting (e.g. `navigator.userAgent`) is exposed to the server like any
  web app; we do not use it for tracking.
