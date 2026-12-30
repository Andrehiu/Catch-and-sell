# Roadmap

## Current state (2026-12-30)
- **Live:** v0.1.1 (commit 4675e2f), awaiting the owner's playtest.
- **Rules:** dev-sop v2.8 lite (`CLAUDE.md`). `main` can be ahead of the live commit by docs-only changes, so check the page with `npm run live -- https://andrehiu.github.io/Catch-and-sell/ 4675e2f`.
- **Not merged:** both branch from before the dev-sop rules and merged cleanly on 2026-12-30; rerun `npm run qa` after merging.
  - `v0.1.2-reel-feel`: calmer reel, catch card, sale toast. Gameplay, so it needs the owner's "ship".
  - `share-qr`: QR card image (its README link fix is already on `main`).
- **Next:** get v0.1.2 to the owner to play (it is not deployed; `npm run dev` on that branch runs it); they say "ship" or lists changes; then v0.2.
- **With the next game release:** refresh `scripts/` with dev-sop's `setup.mjs . lite --upgrade`. Held back from the v2.8 upgrade because it changes only messages here and would have redeployed the game.
- **Lacked in dev-sop** (report there):
  - v2.7: `build.mjs --stamp` overwrote this game's `version.json`; a build id from `GITHUB_SHA` breaks rollback.
  - v2.8: `--upgrade` updates scripts only, so rule changes are merged by hand; it still says to add `--stamp` and `check` where the project already covers both; "fresh eyes" covers features only, so a gameplay or balance change like the calmer reel gets none.

## v0.1 — pixel prototype (done — awaiting playtest)
Goal: the core loop is playable on a phone and feels good.
- [x] Project setup: Phaser 3 + TypeScript + Vite, Vitest, Playwright.
- [x] Fishing screen: cast → bite → hook → reel mini-game.
- [x] 8 fish across 3 regions (Coral Bay, North Atlantic, Amazon River) with rarities and sizes; simple region picker.
- [x] Cooler (capacity 10).
- [x] Shop tab with automatic selling and a small sale animation.
- [x] Fishdex tab (basic list with silhouettes for uncaught fish).
- [x] Upgrades tab present but shows "Coming soon".
- [x] Save/load on the phone (localStorage).
- [x] Debug mode for fast testing.

## v0.1.1 — installable on home screen (done)
- [x] Web app manifest (standalone, portrait) + pixel-fish icons (script in `scripts/`).
- [x] iOS meta tags and safe-area padding so the tabs clear the home bar.
- [x] Service worker: offline after one visit, cache named by git commit, "tap to update" bar.
- [x] GitHub Actions: Pages deploy on `main`, CI on push/PR.
- [x] E2E under the `/catch-and-sell/` sub-path (manifest, icons, SW control, offline reload).

## v0.1.2 — reel feel + catch card (done — awaiting real-phone check)
- [x] Catch card ("You caught…": art, name, rarity, size, value, NEW badges, cooler n/10) stays until "Keep fishing"; 0.6 s input lock, fresh press only.
- [x] "It swam off / got away" message auto-dismisses after 1.5 s (no instant re-cast).
- [x] Calmer reel: needle inertia + speed caps, gentler wobble, slower meter drain, 0.8 s "Get ready…" grace; all numbers in `REEL` (`src/game/fishing.ts`) and per-rarity in `src/data/rarities.ts`.
- [x] Hold anywhere in the lower screen; sliding the thumb never releases.
- [x] Sale toast + coin counter animation when a sale happens off the Shop tab.
- [x] Tests: needle timing, grace, seeded human bot per rarity, never-hold; e2e for card, calm reel, toast.

## v0.2 — upgrades
- Rod tiers and boat tiers; boats unlock regions.
- More fish (aim for 20), including the first Legendary.
- Shop upgrades (bigger display, faster customers).

## v0.3 — cozy polish
- Day/night cycle, ambient sound and music.
- Customers with personality; small requests ("Anyone got a salmon?") for bonus coins.
- Catch-reveal screen with rarity fanfare.

## v0.4 — art switch
- Replace pixel art with the painted storybook style (D) through the art manifest.
- Test on real phones; performance pass.

## Later
- Wrap for app stores with Capacitor (Google Play US$25 one-time; Apple US$99/year).
- Diving / snorkel mode to spot fish underwater.
