# Environment Variables

Copy `.env.example` to `.env` and fill in values. All variables are optional unless marked
**required**. Server-only secrets are never exposed to the browser (only `NEXT_PUBLIC_*` are).

## Required

| Variable | Description | Default |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | (none - must be set) |
| `AUTH_SECRET` | HMAC secret for session cookie signing. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` | `dev-secret-change-me` |

## Auth / sessions

| Variable | Description | Default |
| --- | --- | --- |
| `SESSION_TTL_HOURS` | Session cookie lifetime | `72` |

## Retention / privacy

| Variable | Description | Default |
| --- | --- | --- |
| `REPORT_RETENTION_DAYS` | Days before a report auto-expires | `90` |
| `MESSAGE_RETENTION_DAYS` | Days before conversations/messages are deleted | `14` |
| `NOTIFICATION_RETENTION_DAYS` | Days before notifications are deleted | `30` |

## Rate limiting

Per-bucket limits (requests per IP per window). The window is `RATE_LIMIT_WINDOW_SECONDS`.

| Variable | Description | Default |
| --- | --- | --- |
| `RATE_LIMIT_DEFAULT` | Global default bucket | `120` |
| `RATE_LIMIT_WINDOW_SECONDS` | Window length | `900` |
| `RATE_LIMIT_AUTH` | Login/register | `15` |
| `RATE_LIMIT_MESSAGES` | Message sends / contact | `60` |
| `RATE_LIMIT_REPORT_CREATE` | Report creation | `20` |
| `RATE_LIMIT_UPLOAD` | Image uploads | `20` |
| `RATE_LIMIT_ABUSE` | Abuse reports | `20` |
| `RATE_LIMIT_ADMIN` | Admin endpoints | `120` |

## Uploads

Photos are validated, re-encoded (EXIF stripped) and stored **in the database**, so they work on
serverless/free hosts where the local filesystem is ephemeral.

| Variable | Description | Default |
| --- | --- | --- |
| `MAX_UPLOAD_BYTES` | Max photo size | `6291456` (6 MB) |

## Web Push (optional, fully free)

| Variable | Description |
| --- | --- |
| `VAPID_PUBLIC_KEY` | Public VAPID key (leave empty to disable push) |
| `VAPID_PRIVATE_KEY` | Private VAPID key |
| `VAPID_SUBJECT` | `mailto:` contact for push provider |

Generate keys: `npx web-push generate-vapid-keys`.

## App

| Variable | Description | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Canonical app URL (used in links/push) | `http://localhost:3000` |

## Admin bootstrap (seed only)

| Variable | Description | Default |
| --- | --- | --- |
| `ADMIN_EMAIL` | Initial admin email | `admin@lostfound.local` |
| `ADMIN_PASSWORD` | Initial admin password (change after first login!) | `ChangeMe_Admin123!` |

## Environments

- **Development**: `npm run dev` - reads `.env`, uses Docker Postgres.
- **Test**: integration/e2e tests run against a live dev server; the integration setup loads
  `.env` and lifts rate-limit buckets so suites aren't throttled (see `tests/integration/setup.ts`).
- **Production**: `npm run build && npm start` - secure cookies enabled automatically when
  `NODE_ENV=production`.
