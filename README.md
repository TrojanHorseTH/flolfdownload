# flolf.download

Minimal email interface with a Cloudflare Pages Functions + D1 backend foundation.

## Cloudflare Pages setup

1. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git**.
2. Select `TrojanHorseTH/flolfdownload`. Test the `cloudflare-foundation` branch first; switch to `main` after merging.
3. Use no build command and set the build output directory to `/` (repository root).
4. Create a D1 database named `flolf-download`.
5. Replace the placeholder database ID in `wrangler.toml` with the D1 database ID.
6. Apply the migration with `npx wrangler d1 migrations apply flolf-download --remote`.
7. Bind the D1 database to the Pages project using binding name **DB**.
8. Add `flolf.download` as a custom domain in the Pages project and follow Cloudflare's DNS instructions.

## API routes

- `GET /api/health`
- `POST /api/auth/register` — email, displayName, password (12–128 characters).
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/messages?folder=Inbox`
- `POST /api/messages` — stores a message record for the signed-in user.

## Important: real email delivery

This backend foundation does not yet send messages to external mailboxes or ingest incoming mail. That requires a verified sending domain and mail provider credentials, plus inbound routing/webhook configuration and frontend integration. Provider secrets must be stored as Cloudflare secrets, never in browser JavaScript. Before public production use, add email verification, password reset, abuse/rate limiting, and signed provider webhook validation.

Passwords are derived with PBKDF2-SHA-256 and per-user random salts. Session tokens are random, stored as SHA-256 hashes, and delivered in Secure, HttpOnly, SameSite=Lax cookies. Apply the D1 migration before calling authenticated endpoints.
