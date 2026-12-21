# Spawn

Spawn is a marketplace and workspace for Roblox studios and developers. Studios post a job and get a ranked shortlist of vetted creators within 48 hours. Developers keep a verified profile, portfolio, messages and offer cards in one place.

Built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Zustand (persisted to `localStorage`) and `lucide-react`. Type is set in Inter, with JetBrains Mono for IDs, prices, counts and code. All data is seeded demo data stored in the browser; nothing is sent to a server.

## Run

```bash
npm run dev
```

Open http://localhost:3000. Production: `npm run build` then `npm run start`.

Use the role switcher in the workspace top bar to preview Studio, Developer and Curator views. "Reset demo data" in the sidebar restores the seed.

## Routes

- `/` landing page, `/pricing`, `/privacy`, `/terms`
- `/developers`, `/developers/[username]`
- `/jobs`, `/jobs/new`, `/shortlists`, `/messages`

## Design tokens

`src/app/globals.css` documents the palette, contrast targets, type scale (12px floor; 16px controls on phones), 44px touch targets, z-index scale and reduced-motion rules.

## Accessibility notes

Dialogs and drawers trap focus, close on Escape, lock scroll and restore focus to the trigger. Every interactive control is at least 44x44px and shows a visible focus ring. Right-to-left layouts are out of scope for this demo (the UI is English-only).
