# Deployment (free-tier friendly)

The app is designed to run on free-tier infrastructure. It needs a PostgreSQL database and a
Node.js host.

## Option A - Docker Compose (single node)

```bash
docker compose up --build
```

- `db` - PostgreSQL 16 on `${POSTGRES_PORT:-5432}`
- `app` - the Next.js app on port 3000
- Run `npm run db:init` (or the app's `db push` at startup handles schema) and
  `npm run sweep` via cron for retention.

## Option B - Node host + managed Postgres (e.g. Render/Railway/Fly, free tiers)

1. Push the repo to GitHub.
2. Create a PostgreSQL instance (Render free, Neon free, Supabase free, Railway trial, Fly free).
3. Set env vars (see `docs/ENV.md`): `DATABASE_URL`, `AUTH_SECRET`, `NEXT_PUBLIC_APP_URL`.
4. Build command: `npm install && npx prisma generate && npm run build`
5. Start command: `npm start`
6. One-time: run `npm run db:push && npm run db:seed` against the same `DATABASE_URL`
   (e.g. via a one-off shell job or a small admin "maintenance" endpoint).
7. Add a free cron (or use the host's scheduler) for `npm run sweep`.

Notes:
- Free-tier hosts typically have an ephemeral filesystem. Uploads stored on the local disk
  (`public/uploads`) will be lost on redeploy. For persistence, point `UPLOAD_DIR` at a mounted
  volume, or swap the storage layer for S3-compatible object storage (free tiers exist:
  Cloudflare R2, Backblaze B2).
- Browser push needs VAPID keys; without them the app silently uses in-app notifications only.

## Option C - Vercel + Neon (edge-friendly)

- Frontend deploy: Vercel (free hobby).
- Database: Neon (free Postgres). Set `DATABASE_URL` + `AUTH_SECRET`.
- Serverless notes: polling-based chat works; local disk uploads don't (use R2/S3 or
  `data:`-free external storage); `npm run sweep` becomes a scheduled function.

## Configuration checklist

- [ ] `AUTH_SECRET` is a long random string
- [ ] Admin password changed after first login
- [ ] `NEXT_PUBLIC_APP_URL` matches the public origin
- [ ] Retention sweep scheduled
- [ ] HTTPS enforced (HSTS is set by `next.config.ts`)
