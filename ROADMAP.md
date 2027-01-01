# Roadmap

## Current state (2027-01-02)
- **Live:** v1.3.1, the 3D toy look, one water in memory at a time (commit a08201b).
- **Roll back to:** 2fd9342 (v1.3) or cbaaaa5 (v1.2, the painted look). The save did not change.
- **The owner's go-ahead (2026-12-30):** ship anything in this repo without asking. Tests, the checker, and the stops in `docs/security.md` still apply.
- **Known, small:** closing the app with a won chest still unopened saves the treasure but never shows its card. A fix needs a new save field, so do it with the next change to the save.
- **Next:** the owner's verdict on the toy look; if they like it, the shop, aquarium, regulars and small items in the same style.
- **Known, small:** a double tap on "Keep fishing" also casts (since v1.1).
- **After that:** the owner's playtest notes; then pacing and reel feel from what a person says, not the bot.
- **Private playtest build:** `npm run build && node scripts/one-file.mjs <out.html>` packs the game into one page. Its save is separate from the live game's.
- **Not tested:** a real phone (Safari sound, frame rate, notch; web sound usually stays silent when the ring switch is on mute), and the pacing with a person instead of a bot.
- **With the next release:** refresh `scripts/` with dev-sop's `setup.mjs . lite --upgrade` (messages only here).

## v1.3: toys in the water
- **Goal:** the fishing screen looks much nicer: a soft 3D toy world, calm mood (the owner's pick, 2027-01-01; Blender approved as the tool that makes the pictures).
- **Why:** "Game is fun, improve the graphics of the fishing part."
- **Done looks like:** all six waters, six boats, the angler and 36 fish in one style; you see the fish under the boat, on the hook and jumping out; the frame rate stays within a tenth of v1.2; `npm run qa` green.
- **Out of scope:** rules, balance, the save, new packages, the shop, aquarium and regulars (still painted).
- **Risks:** the pictures are bigger (2.5 MB instead of 1.7 MB, once, then offline); dark fish must stay readable in every water.

Choices made for the owner (option not taken):
1. A kind you have caught swims in full colour; a new one stays a dark shape until you land it (all in colour, which spoils the surprise).
2. All six waters change at once (Coral Bay first, mixed with the old style).
3. Shop, aquarium and regulars wait for your verdict on this (redo everything first).
4. A caught fish jumps for 0.75 s before its card shows (card at once).
5. The app icon shows the new toy fish (keep the painted one).

## v1.2: at the counter
- **Goal:** the shop half gets choices too, and what you know about fish pays off.
- **Why:** after v1.1 fishing had choices, but the shop still ran itself.
- **Done looks like:** a regular comes with a wish (a riddle, a size, a time of day …); the fitting fish is set aside and you hand it over; nine hearts bring that regular's gift into the shop; big fish look big in the water and earn a trophy mark; a bot still finishes in 2 to 5 hours.
- **Out of scope:** new waters, new packages, online features, redecorating the shop by hand.
- **Risks:** the set-aside fish must never block the shop or get lost; hearts come faster, so the regulars' stories do too; the save gains three fields.

Choices made for the owner (option not taken):
1. A wish never runs out; "Pass" sends it away (a timer, which would punish a break).
2. The shop sets the best fitting fish aside by itself (you pick it out of the cooler).
3. Gifts are decoration only (a price bonus).
4. Trophy size is 115% of a fish's usual length, about 1 catch in 8 (a weight or a second prize).

## v1.1: look into the water
- **Goal:** every cast is a choice, and there is something to hunt after the story ends.
- **Why:** in v1.0 a cast was a blind wait, and the game was over after the sixth legend.
- **Done looks like:** three shadows you can cast at; golden fish, treasure chests, rain, a lucky shadow after three perfect catches, one fish a day at double price; a bot still finishes in 2 to 5 hours.
- **Out of scope:** new waters, new packages, online features.
- **Risks:** choosing makes the game easier (boats 2 to 5 cost about 25 to 45% more to match); the save gains five fields (kept through a rollback to v1.0).

Choices made for the owner (option not taken):
1. Shadows show the true fish shape, so knowing your fish pays off (hide them until the bite).
2. The Cast button picks any shadow; tapping one is better (make both equal).
3. Boat prices went up to keep the length; boats already owned stay owned (let the game get shorter).
4. After a catch the button leads back to the water, so you choose each time (cast again at once, which hid the shadows).
5. Treasures are decorations only (give them bonuses).
6. Golden fish start after 25 catches, about 1 shadow in 60 (from the start, which could buy the first boat by luck).

## v1.0: the full game
Brief (the owner gave free rein on design, 2026-12-30):
- **Goal:** a game with a start, a middle and an ending, playable without help.
- **Why:** to see how far one autonomous session gets.
- **Done looks like:** six waters, a story with an ending, everything coins can buy works, a v0.1 save carries over, `npm run qa` green, a playable private build.
- **Out of scope:** going live, accounts, app stores, new packages or hosts.
- **Risks:** saved data gains fields (kept additive, old save backed up once); pacing is only tested by a bot; no real phone here.

Choices made for the owner (option not taken):
1. Painted style D now (pixel art first, D in v0.4).
2. A story with an ending: Grandma's six legends (endless collecting).
3. Waters are locked behind boats, also for v0.1 saves, which had three open (leave those open).
4. The shop sells every 20 s, upgradable to 5 s (every 4 s from the start, which made coolers and counters pointless).
5. A rollback keeps v1.0 progress through a second copy of the save (accept the loss).
6. The shop keeps selling while the game is closed, up to what is in the cooler (only while open).
7. Legends are made up; the other 30 fish and their facts are real (real rare fish as legends).
8. A 5-minute day with fish that bite only by day or night (real clock, which locks out people who play at one time of day).
9. Fonts already on the phone (Fraunces and Nunito from the mockup, a new package).
10. Sound and music made by code (recorded files, with licences to track).

## Learned here, for dev-sop
Proposals only; dev-sop takes no new rules until 3 releases have shipped.
- **Green tests hid a broken screen:** 15 of 15 passed while every picture was missing. Only the screenshot step caught it. Keep that step, and test that all art loads.
- **Let a bot play the whole game:** it found a 48-minute fight, legends arriving after 5 minutes, and requests nobody could finish. No unit test would have.
- **The fresh-eyes and checker session paid for itself:** 20 findings, 7 of them lost progress or wrong purchases, none caught by 65 green tests. Left on purpose: leaving the screen or the app with the catch card open sends that fish to the shop (a first legend is always kept).
- **A bot can be too kind:** it paused before each cast, a person taps straight through. That hid a bug that emptied the water. The bot has an impatient mode since v1.2.
- **"Free rein" has no mode in lite:** which gates stay (going live, packages, hosts) had to be worked out. One line would settle it.
- **A test that fails once is a bug report:** CI passed on the branch and failed on `main` for the same commit. It was a real lost tap, not a flaky test.
- **Check CI on `main` after a release too:** the deploy went green while that run failed.
- **Count unpacked picture memory, not file size:** 2.4 MB of files was 161 MB in memory. Loading one water at a time made it 87 MB. Nothing in the release steps asks for this number.
- **See-through layers are the cost:** one grey sheet over the sea took a tenth of the frame rate; tinting the picture under it is free.
- **Time limits in tests count game time:** a 4 s wall-clock limit passed here and failed on `main`, where frames are slower. The game was fine.
- **Short timers need a real clock:** locks counted in game time ran several times too long on slow frames.
- **`workers: 1` cost 4 minutes per run:** two workers and no 60 s hangs brought it to 40 s.
- v2.7: `build.mjs --stamp` overwrote this game's `version.json`; a build id from `GITHUB_SHA` breaks rollback.
- v2.8: `--upgrade` updates scripts only, so rule changes are merged by hand; "fresh eyes" covers features only, so a balance change gets none.

## Done before
### v0.1: pixel prototype (done)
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

### v0.1.1: installable on home screen (done)
- [x] Web app manifest (standalone, portrait) + pixel-fish icons (script in `scripts/`).
- [x] iOS meta tags and safe-area padding so the tabs clear the home bar.
- [x] Service worker: offline after one visit, cache named by git commit, "tap to update" bar.
- [x] GitHub Actions: Pages deploy on `main`, CI on push/PR.
- [x] E2E under the `/catch-and-sell/` sub-path (manifest, icons, SW control, offline reload).

### v0.1.2: reel feel + catch card (done, ships with v1.0)
- [x] Catch card ("You caught…": art, name, rarity, size, value, NEW badges, cooler n/10) stays until "Keep fishing"; 0.6 s input lock, fresh press only.
- [x] "It swam off / got away" message auto-dismisses after 1.5 s (no instant re-cast).
- [x] Calmer reel: needle inertia + speed caps, gentler wobble, slower meter drain, 0.8 s "Get ready…" grace; all numbers in `REEL` (`src/game/fishing.ts`) and per-rarity in `src/data/rarities.ts`.
- [x] Hold anywhere in the lower screen; sliding the thumb never releases.
- [x] Sale toast + coin counter animation when a sale happens off the Shop tab.
- [x] Tests: needle timing, grace, seeded human bot per rarity, never-hold; e2e for card, calm reel, toast.

## Later
- Fraunces and Nunito fonts (new package, needs the owner's yes).
- Wrap for app stores with Capacitor (Google Play US$25 one-time; Apple US$99/year).
- Diving / snorkel mode to spot fish underwater.
