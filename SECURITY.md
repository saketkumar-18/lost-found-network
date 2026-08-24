# Security Policy

## Reporting a vulnerability

We take security seriously. If you discover a security issue, please **do not open a public
issue** with exploit details. Instead, report privately by opening a GitHub issue with the
`security` label and minimal repro steps, or contact the maintainers directly through the
repository's contact channel.

Please include:
- Affected version / commit
- Steps to reproduce
- Impact description
- Suggested fix (if any)

## What we consider in scope

- Authentication & session handling
- Authorization bypasses (including admin)
- Data leakage (location privacy, contact data, personal data)
- Injection (SQL, XSS, command)
- File upload vulnerabilities
- CSRF / clickjacking
- Rate-limit bypass enabling abuse

## Security best practices for contributors

- Never commit secrets; use `.env` (gitignored) and `.env.example` for shape only.
- Server-only secrets must never reach the browser (prefix client vars with `NEXT_PUBLIC_`).
- Use the existing validation, rate limiting, and authorization helpers
  (`src/lib/validation.ts`, `src/lib/rate-limit.ts`, `src/lib/auth.ts`).
- Preserve privacy invariants: coordinates are rounded before storage; sensitive categories are
  masked publicly; chat is temporary.
- See `docs/SECURITY.md` for the full model and known limitations.
