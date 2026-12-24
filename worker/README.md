# Spawn Cloudflare Worker

Backend and static site host for Spawn on Cloudflare. The Worker serves the Next.js build (`out/`) at the site root and handles the API under `/api/*`.

| Resource | Name | Notes |
|---|---|---|
| Worker | `spawn` | https://spawn.aroper.workers.dev (no custom domain) |
| D1 database | `spawn-db` | `7f553854-6d4c-4c97-a11f-b0a5dbdf0b3b`, region OC |
| R2 bucket | `spawn-files` | private, 10 MB upload cap |
| Durable Object | `ChatRoom` | one object per chat room |
| Auth | Better Auth 1.7 | email + password, email check, two-factor |

The Worker only talks to the origins in `APP_ORIGINS` (currently `https://spawn.aroper.workers.dev` and `http://localhost:3000`) and sends `Access-Control-Allow-Credentials: true`.

## Endpoints

- `GET /` - the Spawn website (static files from `out/`).
- `GET /api/health` - checks D1 and R2.
- `/api/auth/*` - Better Auth (sign up, sign in, verify email, reset password, two-factor).
- `GET /api/me` - the signed-in user and session.
- `POST /api/files` - upload a file (form field `file`). PNG, JPEG, WebP, GIF or PDF, up to 10 MB. Needs sign-in. Returns `{ key, name, type, size }`.
- `GET /api/files/<key>` - download a file. Needs sign-in.
- `GET /api/rooms/<roomId>/messages` - last 200 messages in a room. Needs sign-in.
- `WS /api/rooms/<roomId>/ws` - live chat. Needs the session cookie. Send `{"type":"message","body":"..."}`. The server sends `{"type":"history","messages":[...]}` on connect and `{"type":"message","message":{...}}` to everyone in the room.

## Run locally

```bash
cd worker
npm install
npm run db:migrate:local
npm run dev
```

`wrangler dev` reads `.dev.vars` (not committed). Copy `.dev.vars.example` and set your own values if it is missing.

## Deploy

```bash
cd worker
npx tsc --noEmit
npx wrangler d1 migrations apply spawn-db --remote
npx wrangler deploy
```

The deploy uploads the static site from `out/`, so run `npm run build` at the repo root first. The deploy uses the OAuth login stored by `wrangler login`. For GitHub Actions, make an API token with Workers Scripts Edit, D1 Edit and R2 Edit, store it as `CLOUDFLARE_API_TOKEN`, and add `CLOUDFLARE_ACCOUNT_ID=fc6154896114f26ed2c0f7ce1d76f330`.

## Secrets

| Name | Required | Purpose |
|---|---|---|
| `BETTER_AUTH_SECRET` | yes | Signs sessions and tokens. Already set. |
| `RESEND_API_KEY` | no | Sends verification and reset emails through Resend. |
| `EMAIL_FROM` | no | Sender address, e.g. `Spawn <noreply@yourdomain.com>`. |
| `TURNSTILE_SECRET_KEY` | yes (set) | Checks Turnstile tokens on sign-up, sign-in, password reset and resend verification. The public site key is in `src/lib/constants.ts`. |

```bash
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
```

**Email is not connected yet.** Until `RESEND_API_KEY` is set, verification and reset emails are not sent. The Worker writes the link to the Worker log (`npx wrangler tail`), so the owner can copy it by hand. Set a sender key before opening sign-up to real users.

## Database

- `migrations/0001_auth.sql` - Better Auth tables (`user`, `session`, `account`, `verification`, `twoFactor`). Generated with Better Auth CLI (`auth.cli.ts`) and extended with `accountType` (`studio` | `developer`) and `role` (`member` | `curator` | `owner`).
- `migrations/0002_domain.sql` - Spawn tables: studios, developers, portfolio_items, jobs, applications, shortlists, shortlist_entries, invites, conversations, conversation_members, messages, offers, hires, reviews, saved_items, notifications, reports.

All access rules are written in Worker code for now. Add checks in every query (`WHERE owner_id = ?`) before the site reads real user data.

## Team access

In the Cloudflare dashboard: **Manage Account → Members → Invite members**. Pick a scope (whole account, one domain, or the single `spawn` Worker) and a role.

- You: Super Administrator.
- A teammate who deploys code: Editor on the `spawn` Worker, or Workers Platform Admin if they manage bindings too.
- Read-only helper: Metadata Read-Only (logs and metrics, no code or data).
- CI: its own API token, not a person's login.

## What is not done yet

- The site uses Better Auth on this Worker for accounts (sign-up, sign-in, email check, password reset, 2FA and backup codes). Workspace data (jobs, shortlists, messages) still lives in `localStorage` (plan item 1).
- No email sender key set. Verification and reset links go to the Worker log (`npx wrangler tail`) until `RESEND_API_KEY` and `EMAIL_FROM` are set.
- No custom domain connected (by request).
- The `test-room` Durable Object holds one test message from the setup check. It is harmless; use another room id or clear it later.
