# Lost & Found Network

A **privacy-first, zero-cost, open-source** community platform to report and discover lost & found
items in your area. Built with Next.js, PostgreSQL and Leaflet. Designed so it can be developed,
tested and run **for ₹0**.

**Live demo:** https://lost-found-network-ummz.onrender.com — full app (register, report lost/found items, browse the map, smart matching) on a free-tier deploy. DB data resets if the free Postgres expires (30-day free tier).

## Highlights

- Report lost & found items with **approximate** locations only (exact GPS is never stored)
- Discover nearby reports, full-text search with filters, and an OpenStreetMap map view
- **Smart matching engine** that compares lost vs found reports (category, brand, model, colour,
  keywords, proximity, dates) and flags **Potential Matches**
- **Privacy-first contact**: no emails/phones exposed, temporary in-app chat that auto-deletes
- Safety features: block, report abuse, rate limiting, spam protection, anti-fraud guidance
- Admin panel for moderation, user management and analytics (admin routes are server-protected)
- Installable **PWA** with offline shell + browser push (optional, local/free)
- Free/open-source stack: PostgreSQL, Next.js, Tailwind, shadcn-style components, Prisma

## Quick start (local, free)

Prerequisites: Node 20+, Docker (for PostgreSQL) **or** an existing PostgreSQL.

```bash
# 1. Install dependencies
npm install

# 2. Start PostgreSQL (Docker)
docker compose up -d db

# 3. Configure environment
cp .env.example .env     # edit AUTH_SECRET and passwords

# 4. Create schema + seed demo data (categories, admin, sample reports)
npm run db:push
npm run db:seed
npm run icons            # generate PWA icons

# 5. Run the app
npm run dev
# open http://localhost:3000
```

Default seeded admin (from `.env.example`): `admin@lostfound.local` / `ChangeMe_Admin123!`.
**Change it immediately** and regenerate `AUTH_SECRET` for anything real.

## Full Docker run

```bash
docker compose up --build   # Postgres + app on http://localhost:3000
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm run build` | Production build (Prisma generate + Next build) |
| `npm start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript strict check |
| `npm test` | Unit tests (vitest) |
| `npm run test:integration` | API integration tests (needs DB + dev server) |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run db:push` / `db:seed` / `db:generate` | Prisma helpers |
| `npm run sweep` | Retention job (expire reports, purge old chats/notifications) |
| `npm run icons` | Generate PWA icons |

## Documentation

See the [`docs/`](docs) directory:

- [Architecture](docs/ARCHITECTURE.md)
- [Environment variables](docs/ENV.md)
- [Database schema](docs/DATABASE.md)
- [API reference](docs/API.md)
- [Security](docs/SECURITY.md)
- [Privacy](docs/PRIVACY.md)
- [Deployment (free-tier)](docs/DEPLOYMENT.md)
- [Testing](docs/TESTING.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)

## License

MIT — see [LICENSE](LICENSE).
