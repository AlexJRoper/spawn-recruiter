# Spawn: plan for 20 features and changes

Date: 2026-12-23. Base: `main` at `2e321ef` (includes accounts, Saved hub, Applications tracker, developer compare, Ctrl+K palette).

What Spawn does today: a Roblox hiring marketplace. Studios post jobs. They get a ranked shortlist of vetted developers. Developers keep a verified profile, portfolio, messages and offers. Accounts, email verification and two-step verification are real (Supabase) on the live site. Everything in the hiring workspace (jobs, shortlists, messages, offers, applications, saved items, checkout) still lives in the browser `localStorage` as demo data. The audit in `audit/report.md` lists 214 failing design and accessibility rules at the old base.

## Cloudflare backend is live

Decision: move the backend from Supabase to Cloudflare. The base is deployed and checked on 2026-12-23. See `worker/README.md`.

- Worker `spawn` at https://spawn.aroper.workers.dev (no custom domain).
- D1 `spawn-db` with signed-in accounts (Better Auth: email, password, email check, two-factor) and the Spawn tables (jobs, shortlists, messages, offers, files, reports and more).
- R2 `spawn-files` for pictures and files (PNG, JPEG, WebP, GIF, PDF, 10 MB cap).
- Durable Object `ChatRoom` for live chat rooms with saved history.
- Team access through Cloudflare account members with roles and scoped access.
- Accounts now use Better Auth on the Worker (sign-up, email check, sign-in, password reset, 2FA and backup codes), and Turnstile is live on sign-up, sign-in, password reset and resend.
- Still open: an email sender key (`RESEND_API_KEY`), and moving workspace data from `localStorage` to this Worker.

The goal: make the hiring loop real, keep the workspace fast, and close the trust and accessibility gaps. Each item is a candidate pull request. Small PRs fit `CONTRIBUTING.md`.

Priority key: **Now** = fixes a trust or core gap; **Next** = makes the loop stronger; **Later** = growth.

---

## Now: make the product real and honest

### 1. Move the workspace from `localStorage` to Cloudflare
- **Problem:** Accounts are real on the live site (Supabase), but jobs, applications, shortlists, messages, offers, saved items and orders are only in one browser. Two users cannot see the same job or message.
- **Done:** The Worker `spawn`, D1 `spawn-db`, R2 `spawn-files` and the `ChatRoom` Durable Object are live. The tables exist in `worker/migrations/0002_domain.sql`. Sign-in, files and chat are tested.
- **Change:** Add Worker API routes for the Spawn tables (jobs, applications, shortlists, invites, conversations, offers, hires, reviews, saved items, notifications, reports). Replace the Zustand seed store with calls to https://spawn.aroper.workers.dev. Keep a read-only demo mode with sample data.
- **Effort:** L. **Touches:** `worker/src/`, `src/lib/store.ts`, all workspace routes.

### 2. Use the signed-in user as the real identity
- **Problem:** Applications always post as "Riley Chen" (`dev-riley`). Jobs always post as "Northstar Games". The account page admits the workspace is not linked to the account.
- **Change:** Switch the sign-in screens from Supabase (`src/lib/supabase.ts`, `src/lib/auth.ts`) to Better Auth on the Worker. Map the Worker user (`accountType`: studio or developer) to a `studios` or `developers` row. Replace hard-coded IDs in `JobsClient`, `MessagesClient`, `DevelopersClient` and `store.ts`. Retire the Supabase client and `supabase/` folder after the move.
- **Effort:** L. **Touches:** `src/lib/auth.ts`, `src/components/auth/`, `src/lib/store.ts`, workspace clients.

### 3. Replace the role switcher with real permissions
- **Problem:** The Studio / Developer / Curator switcher only changes the UI. No permission check stops a developer from closing a job.
- **Change:** Check the session user and rows in every Worker route: a studio owns its jobs and shortlists; a developer owns its applications and offers; a curator has the `curator` role and sees assigned jobs; the `owner` role is server-checked. Keep the switcher only as an explicit "Preview as" demo control.
- **Effort:** M. **Touches:** `worker/src/`, `AppShell`, route guards.

### 4. One fit score with a visible explanation
- **Problem:** Two hash formulas give different match numbers for the same developer. The audit found 93% on the directory and 92 in shortlists. The number is not explained.
- **Change:** One scoring function (role match, skill overlap, availability, rating, completed projects). Show a "Why this match" list under each shortlist entry and the same score on the directory, profile and shortlist. Store the breakdown with the entry.
- **Effort:** S. **Touches:** `src/lib/store.ts`, `ShortlistsClient`, `DevelopersClient`, profile page.

### 5. Make the shortlist promise work end to end
- **Problem:** The site promises a ranked shortlist within 48 hours. Nothing tracks that promise: no delivery state changes, no alert, no curator hand-off.
- **Change:** Add statuses (requested → curating → delivered) with timestamps. Notify the studio when it is ready. Show "due in Xh" and a curator note per entry. Add a "Shortlist ready" message and toast.
- **Effort:** M. **Touches:** `ShortlistsClient`, `MessagesClient`, notifications.

### 6. Notification center
- **Problem:** Updates are one-shot toasts. A missed application status change or invite disappears.
- **Change:** Add a notifications table and a bell menu in the workspace top bar: new invite, application status change, shortlist ready, new message, offer response. Unread count has a screen-reader label. Optional: email digest.
- **Effort:** M. **Touches:** `AppShell`, `SiteHeader`, new route/panel.

### 7. Fix the offer rules and add a real hire flow
- **Problem:** The sender of an offer can accept or decline it (audit finding 29). Accepting an offer does not change the job or mark a hire.
- **Change:** Only the recipient sees Accept/Decline, enforced in RLS. On accept, create a hire record, close the job (with confirm and undo), notify both sides, and let both sides leave a review. Keep the `hired` list in the store as the source.
- **Effort:** M. **Touches:** `MessagesClient`, `Offers`, store.

### 8. Real messaging with real files
- **Problem:** Messages are local and simulated. Any file type or size is accepted. Attachments claim invented sizes and dimensions.
- **Done:** Live rooms use the `ChatRoom` Durable Object (WebSocket, last 200 messages kept). Uploads go to R2 `spawn-files` with a 10 MB cap and PNG/JPEG/WebP/GIF/PDF check. Tested.
- **Change:** Add Worker routes for direct messages and offers in D1. Connect `MessagesClient` to the room socket and file endpoints. Add read receipts and an honest typing indicator. Remove fake gradient covers and fake dimensions.
- **Effort:** M. **Touches:** `worker/src/`, `MessagesClient`.

### 9. Developer profile editing and real portfolios
- **Problem:** Developers cannot edit their profile. Portfolio items and Roblox stats come from seed data. Visitors are told to verify stats that are not checked.
- **Change:** Add "Edit profile": name, role, bio, skills, rates, availability, links. Save to `developers` in D1. Let users add portfolio items (`portfolio_items`) with an R2 cover image and a Roblox game link. Add a verification flow that checks the Roblox account and game stats through the Roblox public API, then stores `roblox_verified_at`. Show "Verified on <date>" and hide the badge until checked.
- **Effort:** L. **Touches:** profile route, new `/account/profile`, `worker/src/`, Roblox API helper.

### 10. Fix the audit's remaining blockers before launch
- **Problem:** The old audit (still open on `main` for most items) found: low-contrast tertiary text, dialogs that do not trap or restore focus, controls under 44px, no reduced-motion rule, no skip link, one shared page title on every route, form errors not linked to fields, reset and close actions with no confirm or undo.
- **Change:** Work the audit's 7 batches in `audit/report.md`: (1) tokens and fonts, (2) dialog focus and scroll lock, (3) forms and errors, (4) ARIA semantics, (5) confirm/undo safety, (6) touch targets and motion, (7) one Button/Input/Card set. Add per-route `metadata` on server wrappers and a skip link in `layout.tsx`.
- **Why it matters:** It fixes trust and accessibility, and it keeps the site compliant with its own `README` claims.
- **Effort:** L (split into one PR per batch). **Touches:** `globals.css`, `ui.tsx`, every page.

---

## Next: make the hiring loop stronger

### 11. Complete the application tracker
- **Problem:** The new Applications page has four statuses, but there is no service-level flow: no withdraw, no timeline, no notifications on change, no studio-side reason.
- **Change:** Add timeline events (submitted, viewed, in review, shortlisted, declined), a withdraw action with confirm, a note field per status change for the studio, and notifications to the developer. Let studios sort and filter applicants by fit score. Make applicant counts equal what is shown.
- **Effort:** M. **Touches:** `ApplicationsClient`, `JobsClient`, `schema.sql`.

### 12. Public studio pages
- **Problem:** Job cards name a studio, but there is no studio page. Studios in the seed have no profile.
- **Change:** Add `/studios/[handle]`: description, members, open jobs, past hires, reviews from developers, response time, plan badge. Link studio names on jobs, shortlists and messages to this page.
- **Effort:** S. **Touches:** new route, `Studio` type, job cards.

### 13. Reviews that come from real hires
- **Problem:** Reviews on profiles are seeded only. Nobody can leave one.
- **Change:** Allow a studio to leave a review after a hire is marked complete, and a developer to leave one for a studio. Limit one review per hire, check the hire relation in RLS, show "Review from a completed hire" with the date. Remove or label seeded reviews as sample data.
- **Effort:** M. **Touches:** profile page, studio page, `schema.sql`.

### 14. Saved searches and job alerts
- **Problem:** Filters now live in the URL, but a developer must come back and re-filter by hand to see new jobs.
- **Change:** Let users save the current jobs search (query, role, budget, contract) and send an email when a new job matches. Also send email alerts for new DMs, invites, offers and application changes.
- **Effort:** M. **Touches:** `JobsClient`, notification service, email templates.

### 15. Search that covers all real data
- **Problem:** Ctrl+K searches the local demo store. It does not search your own profile, account settings or help content, and ranking is simple substring.
- **Change:** Extend the command palette to real data with an action group (post a job, add to shortlist, create an offer, switch theme, copy link, open security settings), recent items, and keyboard hints. Add a visible search button in the header for mouse users.
- **Effort:** S. **Touches:** `CommandPalette`, `SiteHeader`.

### 16. Server-render the marketing pages and set page titles
- **Problem:** The landing page, pricing, privacy and terms are client components. Every route shares one title, and the provider held the page behind a loading dot on first paint.
- **Change:** Make `/`, `/pricing`, `/privacy`, `/terms` server components where possible. Export `metadata` per route. Keep the store hydration inside small client leaves. Check that the first HTML has real content and the LCP element.
- **Effort:** S. **Touches:** `src/app/page.tsx`, `layout.tsx`, `Providers.tsx`, route `page.tsx` wrappers.

### 17. Trust fixes across the copy and data
- **Problem:** Audit findings: player-visit totals do not add up, applicant counts do not match lists, no settings page even though pricing copy says "Cancel any time from your studio settings", demo data is labelled inconsistently, and one feature uses three names (job / role / posting).
- **Change:** Compute stats from seed data or reword the explanation. Label sample data on every page. Add `/account/billing` (or reword the copy until billing is real). Pick one term, "job", for the core object. Fix the mixed casing list from the audit.
- **Effort:** S. **Touches:** `seed.ts`, `ShortlistsClient`, `PricingClient`, copy files.

### 18. Real payments for Studio Pro and shortlists
- **Problem:** Checkout is a demo. No money moves. There is no way to test plan limits.
- **Change:** Move checkout to Stripe Checkout (subscription for Studio Pro, one-time payment for a shortlist). Add webhook to store plan on the studio. Enforce plan limits: free studios can open one job at a time; Studio Pro gets unlimited jobs and priority shortlists. Add a billing page with invoices and cancel.
- **Effort:** L. **Touches:** `CheckoutModal`, `PricingClient`, server functions, new tables.

### 19. Moderation, reporting and admin tools
- **Problem:** There is an admin role and a Curator view, but no way to report a user, hide a job, remove content or review a profile claim.
- **Change:** Add "Report" on jobs, profiles and messages (reason + note), a report queue for curators and the owner, hide/restore actions with an audit log, and an admin page that lists pending verifications, reported content and open shortlist requests.
- **Effort:** L. **Touches:** new `/admin` route, `schema.sql`, report buttons.

### 20. Checks before every deploy
- **Problem:** The only CI step is `npm run build`. Lint and type check are manual (the audit noted `tsc` fails on `tools/` files). There are no tests. Deploy runs straight from `main`.
- **Change:** Add `npx tsc --noEmit`, `npm run lint` and a small test set to the deploy workflow: unit tests for fit score, offer rules and store reducers, and Playwright smoke tests for `/`, `/jobs`, `/developers`, `/account/sign-in` at 375 and 1440 px. Add an error boundary, fix the 404 path for bad profiles (it returns 200 to crawlers), and add a preview deploy for pull requests.
- **Effort:** M. **Touches:** `.github/workflows/deploy.yml`, `tools/pw`, new test files.

---

## Order of work

1. Items 10, 16 and 17 first: the cost of waiting is trust lost on every visit. They are small and do not depend on the backend.
2. Items 1, 2 and 3 together: one backend PR, then identity, then permissions.
3. Items 4, 5, 7, 9, 11 in parallel branches once data is on the server.
4. Items 6, 8, 12, 13, 14, 15, 19 next.
5. Item 18 when the studio flow is stable.
6. Item 20 alongside step 1 and kept in every PR after that.

## What "best" means here (measures to track)

- Time from job posted to delivered shortlist (target: under 48 hours, shown in the app).
- Share of shortlists that get an invite and an accepted offer.
- Share of accounts that complete a profile with one verified portfolio item.
- Accessibility: audit score from 759/1000 up to at least 950, zero critical or high findings.
- First paint: real content in the first HTML response on every marketing page.
