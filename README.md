# Catch & Sell

A cozy phone game: catch fish from around the world and sell them in your own shop.

**▶ Play it: https://andrehiu.github.io/Catch-and-sell/**

## Add to home screen
- **iPhone:** open the link in **Safari** → Share → **Add to Home Screen**.
- **Android:** open the link in **Chrome** → ⋮ menu → **Install app** (or *Add to Home screen*).

After one online visit the game also works offline. When a new version is out, a "New version — tap to update" bar appears at the top.

## One-time GitHub setup
Repo **Settings → Pages → Source: GitHub Actions**. After that, every push to `main` (except docs-only changes) runs tests, builds, deploys to Pages and checks that the live page serves that commit. CI (`.github/workflows/ci.yml`) runs `npm run qa` on every push and PR.
To roll back: Actions → Deploy to GitHub Pages → Run workflow, with the last good commit.

- Design: [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md)
- Roadmap: [ROADMAP.md](ROADMAP.md)

## How to run
```bash
npm install
npm run dev        # dev server (open on a phone-sized window; add ?debug=1 for fast timers)
npm run build      # type-check + production build
npm test           # Vitest unit tests (game logic)
npm run e2e        # Playwright e2e at 390×844 (add -- --trace off unless debugging)
npm run qa         # all of the above plus the privacy and security checks
```
Debug mode: append `?debug=1` (optionally `&seed=123`) — sells every 0.5 s, bites within 0.3 s, and exposes `window.__debug` (force bite/catch) for tests. Never on by default.
Saves live in `localStorage` under `catchandsell.save.v1`.

Art: `npm run art` redraws `public/art/` and the app icons from the code in `art/`. PWA notes: `npm run build` stamps the git commit into `sw.js` (cache name) and `version.json` (which also carries the full commit for the live-page check). The service worker registers in production builds only (`?sw=0` opts out).
