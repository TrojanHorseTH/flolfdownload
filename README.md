# flolf.download

A static email-style interface with Cloudflare Pages Functions and a Cloudflare D1 database foundation.

## Deploy with Cloudflare Pages (Git integration)

Use **Workers & Pages → Create application → Pages → Connect to Git**. Do not create a Worker for this repository.

Select `TrojanHorseTH/flolfdownload` and use these settings:

| Setting | Value |
| --- | --- |
| Production branch | `cloudflare-foundation` while testing; change to `main` after merging |
| Framework preset | None |
| Build command | Leave empty |
| Build output directory | `.` |
| Root directory | `/` |

There is no build step. **Do not enter `npx wrangler deploy` as a deploy command** on a Workers Builds screen; this project is configured for Pages.

## D1 database setup

1. In Cloudflare, create a D1 database named `flolf-download`.
2. Copy its database ID into `database_id` in `wrangler.toml`, replacing `REPLACE_WITH_CLOUDFLARE_D1_DATABASE_ID`.
3. In the Pages project's **Settings → Functions → D1 database bindings**, add a binding named `DB` and select that database.
4. Apply the initial migration from a terminal with Wrangler installed:

   ```sh
   npm install
   npx wrangler d1 migrations apply flolf-download --remote
   ```

The database ID in `wrangler.toml` and the Pages `DB` binding must refer to the same D1 database.

## Local development

```sh
npm install
npm run dev
```

Useful scripts:

- `npm run dev` — run the site and Pages Functions locally.
- `npm run d1:apply:local` — apply D1 migrations to the local database.
- `npm run d1:apply:remote` — apply D1 migrations to the remote database.
- `npm run deploy` — manually deploy to an existing Pages project.

## API routes

- `GET /api/health`
- `POST /api/auth/register` — accepts `email`, `displayName`, and a 12–128 character `password`.
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/messages?folder=Inbox`
- `POST /api/messages` — stores a message record for the signed-in user.

## Important limitations before production

This is a backend foundation, **not yet a working public email service**. It does not currently send messages to external mailboxes or ingest incoming mail, and the existing browser interface has not yet been connected to the account/message APIs. Real delivery requires a verified sending domain, a mail provider, server-side provider credentials, and inbound routing/webhook configuration.

Before public production use, add email verification, password reset, abuse/rate limiting, signed provider webhook validation, and frontend/API integration. Never put provider secrets in browser JavaScript.

Passwords are derived with PBKDF2-SHA-256 and per-user random salts. Session tokens are random, stored as SHA-256 hashes, and delivered in Secure, HttpOnly, SameSite=Lax cookies. Apply the D1 migration before calling authenticated endpoints.
