# Catch & Sell: game design (v1.2)

## Pitch
A relaxed phone game. Grandma left you her fish shop, a rowboat and a logbook with six empty pages: the legendary fish she saw and never landed.
Fish six waters, let the shop sell the catch, buy better gear, and fill the book. Nothing is ever lost and no timer punishes you.

## Loop
1. **Fish:** pick a shadow and cast at it, tap on the bite, hold to reel.
2. **Decide:** send the catch to the shop, or keep the first good one of each kind in the aquarium.
3. **Shop:** sells the oldest fish in the cooler by itself, also while the game is closed. Customers leave requests for a bonus.
4. **Harbour:** coins buy six upgrade lines. Each boat opens the next water, and you fish from it.
5. **Legend:** find a water's five ordinary fish and Grandma's letter tells you when its legend bites. Land all six to end the story; the shop stays open.

Numbers live in the data files, not here: `src/data/` (fish, regions, upgrades, customers, letters, goals) and `src/game/config.ts`.

## Fishing
- **Shadows:** three swim by at a time, in the shape of the real fish. A kind you have caught shows its colours; until then it is a dark shape. Tap one and that fish bites; the Cast button takes any of them. Better fish leave sooner, but none leave while a line is out or the cooler is full. Each shadow has half the rod's luck, because you choose among three.
- **Golden fish:** a rare glowing shadow of any ordinary fish, worth 5×. The logbook marks the kinds you have, and one kept in the aquarium stays golden.
- **Chest:** sometimes stands on the track outside the green. Rest the marker on it for 0.8 s, then land the fish: one of 8 treasures for the aquarium, later coins. It costs the perfect catch.
- **Lucky shadow:** three perfect catches bring a pink Rare or Epic shadow. It keeps coming back until you cast at it.
- **Rain:** 90 s in every 7 minutes. Bites come sooner and shadows return faster.
- **Bite:** 1.5 s to tap, anywhere on the screen. Missing costs nothing.
- **Reel:** hold pushes the marker right, letting go lets it drift left. In the green the meter fills, outside it drains slowly. An empty meter means the fish swims off.
- **Fight styles:** steady, darter (quick zone), heavy (sluggish marker), glider (long slow sweeps). Shown in the logbook after the first catch.
- **Tiring:** after 12 s the green zone grows, so no fight lasts forever.
- **Interruptions:** the fight waits while a card or another screen is open.
- **Perfect catch:** the marker (almost) never leaves the green. +25% price.
- **Day and night:** 3 min day, 2 min night, play time only. Some fish bite only by day or only at night. The Midnight Trench is always dark.
- **Trophy size:** 115% of the usual length or more. The shadow is bigger too. The logbook marks each kind.

## Rarity
Common 60%, Uncommon 25%, Rare 10%, Epic 4% before the rod's luck. Legends are outside this table: they bite only once a water's other five are found, in the right part of the day, with a chance that rises on every catch until it is landed. The first of each goes straight to the aquarium, so it can't be sold by accident.
Rarity is always shown as text and colour. Price = base price × size × water × sign × aquarium bonus (+1% per kind kept).

## Waters
| Water | Boat | Price | Legend |
|---|---|---|---|
| Coral Bay, Southeast Asia | Rowboat (start) | ×1 | Old Lantern |
| North Atlantic | Skiff | ×1.8 | The Foghorn Cod |
| Amazon River | Riverboat | ×3 | The Sun Discus |
| Frozen Fjord, Arctic | Icebreaker | ×5 | The Aurora King |
| Sakura Coast, Japan | Cruiser | ×8 | The Blossom Koi |
| Midnight Trench, deep Pacific | Submersible | ×12 | The Star Swallower |

The 30 ordinary fish are real and so are their facts. The six legends are made up.

## People
One fish a day, picked by the date, sells for double (from the second boat on).
**Wishes:** once you have sold 8 fish, a regular comes with a wish every 90 s of play, one at a time: a riddle about one fish, a length, a time of day, a way of fighting, a water, or a perfect catch. It is always something you have already met, mostly from the water you are in. The shop sets the best fitting fish aside; you hand it over for its price, a bonus and a heart, and it also counts for a request. Clues: `src/data/wishes.ts`.
**Gifts:** at nine hearts a regular's present stands in the shop for good.

Six regulars, up to three requests at a time. A request fills as those fish sell. Each one filled gives a heart; hearts open their story at 1, 4 and 9.

## Pacing
A bot that never misses reaches the boats at about 5, 23, 59, 100 and 150 minutes and the ending at about 3 hours of play. People miss and look around, so expect more (guess: 4 to 5 hours). Checked by `tests/unit/progress.test.ts`.

## Saving
On the phone only (`localStorage`), after every change (`src/game/save.ts`). Safety nets: a second copy (survives a rollback to an older version), a one-time copy of a pre-1.0 save, a save this version can't read is set aside, and a tab that is out of date stops saving.

## Look and sound
Soft 3D toys in a calm mood for the fish, waters, boats and angler (made with Blender in `art/toy/`, shown as plain pictures). The fishing screen is a cutaway: the boat on top, the fish seen below the surface. Paper cards and serif titles. The shop, aquarium, people and small items are still watercolour (`npm run art`).
Sound and music are generated while playing (`src/audio/audio.ts`), so there are no sound files and nothing to license.

## Later
Store wrapping (Capacitor), Fraunces and Nunito fonts (a new package, needs the owner's yes), diving mode.
