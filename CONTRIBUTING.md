# Contributing to Spawn

This repo is the Spawn website. The live site is at https://alexjroper.github.io/spawn-recruiter/.

The live site comes from the `main` branch. When a change lands on `main`, GitHub Actions builds the site and deploys it to GitHub Pages.

## Run it locally

Use Node.js 20 or newer.

```bash
npm install
npm run dev
```

`npm run dev` starts the site at http://localhost:3000.

Open the page in a browser to check your change.

Other commands in `package.json`:

```bash
npm run build
npm run start
npm run lint
```

- `npm run build` makes the production build. It also writes the static files to `out/`.
- `npm run start` serves the production build.
- `npm run lint` runs ESLint.

## Rules

1. Never push straight to `main`. Make a branch, open a pull request, and let one other person read it before it merges.
2. Run the type check, lint and the build before you open the pull request. The type check command is `npx tsc --noEmit`. If the build fails, the site will not deploy.
3. Pull before you start. Keep each pull request small: one change each.
4. Put images and files in `public/`. Load them through the `asset()` helper in `src/lib/base.ts`. If you do not, they break on the live page.
5. No keys, passwords, `.env` files or private client data in the repo.
6. Dark is the default theme. Do not change colours, layout or the logo without asking Zillion.
7. After a merge, wait for the deploy to finish. Then open the live site and check that your change works.
