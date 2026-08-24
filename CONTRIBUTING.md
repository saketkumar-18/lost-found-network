# Contributing

Thanks for helping build Lost & Found Network! Please keep these guidelines in mind.

## Code of conduct

Be respectful and constructive. Harassment, spam and bad-faith contributions are not welcome.

## Getting started

1. Fork and clone the repo.
2. `npm install`
3. `docker compose up -d db` then `npm run db:init`
4. `cp .env.example .env` and set `AUTH_SECRET` (see `docs/ENV.md`)
5. `npm run dev` and open http://localhost:3000

## Branching & commits

- Create a branch per change: `git checkout -b feat/my-thing`.
- Use clear, conventional commit messages (e.g. `feat: add radius filter`,
  `fix: mask sensitive found locations`).
- Keep PRs focused and reviewable.

## Before submitting

```bash
npm run lint          # ESLint, must pass
npm run typecheck     # tsc --noEmit, must pass
npm test              # unit tests
npm run test:integration   # needs Postgres running
npm run build         # production build
```

If you changed browser-facing behavior, also run `npm run test:e2e`.

## Project conventions

- TypeScript strict; no `any` unless unavoidable and documented.
- Add Zod validation to every new public API input.
- New rate-limited endpoints should use `withGuard` with a `RATE_LIMIT_*` override.
- Keep privacy invariants intact (rounded coordinates, no contact info leaks, temporary chat).
- Avoid dead code and placeholder implementations - every visible feature must work.

## Documentation

Update `docs/` when you change architecture, API, env vars or deployment instructions.

## License

By contributing you agree your contributions are licensed under the MIT License (see `LICENSE`).
