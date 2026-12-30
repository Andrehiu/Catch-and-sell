import { FISH, getSpecies, speciesInRegion } from '../../src/data/fish';
import { REGIONS } from '../../src/data/regions';
import { UPGRADES } from '../../src/data/upgrades';
import { makeConfig } from '../../src/game/config';
import { isNight } from '../../src/game/daytime';
import { FishingSession } from '../../src/game/fishing';
import type { CaughtFish } from '../../src/game/fish';
import { grants } from '../../src/game/wish';
import { Game } from '../../src/game/game';
import { mulberry32 } from '../../src/game/rng';
import { createDefaultState } from '../../src/game/state';

/** Plays the real rules at a steady, human-ish pace (0.25 s late on the reel, a pause between casts) and logs when things happen. */
/** `impatient`: taps Cast the moment it can, never looks at the water. */
export function playThrough(seed: number, maxHours: number, impatient = false) {
  const rng = mulberry32(seed);
  const cfg = makeConfig(false);
  let t = 0;
  const g = new Game(cfg, createDefaultState(new Date(0)), () => new Date(t * 1000), rng);
  const s = new FishingSession(rng, cfg, () => g.rollFish(), () => ({ bite: g.biteFactor, zone: g.zoneFactor, chest: g.chestChance }));
  const log: Record<string, number> = {};
  const mark = (k: string) => { log[k] ??= Math.round(t / 6) / 10; };
  const DT = 1 / 40, LAG = 10;
  let full = 0, casts = 0, caught = 0, chests = 0, blind = 0;
  const step = (hold = false) => { t += DT; g.tick(DT); g.tickSchool(DT, s.canCast); g.tickShop(DT); return s.update(DT, hold); };
  const pause = (sec: number) => { for (let i = 0; i < sec / DT; i++) step(); };
  const buy = () => {
    // boats first when close, otherwise the cheapest thing on sale that isn't dearer than the next boat
    for (;;) {
      const offers = UPGRADES.map((u) => ({ id: u.id, next: g.nextTier(u.id) })).filter((o) => o.next).sort((a, b) => a.next!.cost - b.next!.cost);
      if (!offers.length) { mark('all upgrades'); return; }
      if (!g.buy(offers[0].id)) return;
      mark(`${offers[0].id} ${g.tier(offers[0].id)}`);
      pause(3);
    }
  };
  while (t < maxHours * 3600) {
    // where to fish: the newest water; go back for legends and missing fish that bite now
    const night = isNight(g.state.clock);
    const target = REGIONS.filter((r) => g.regionOpen(r.id)).reverse().find((r) => {
      const missing = speciesInRegion(r.id).filter((f) => !g.state.dex[f.id]);
      return missing.some((f) => (f.rarity !== 'legendary' || g.rumourHeard(r.id)) && (!f.when || r.dark || (f.when === 'night') === night));
    });
    g.setRegion((target ?? REGIONS[g.tier('boat')]).id);
    // a player who follows requests here, and passes on the ones for other waters
    g.state.requests.forEach((r, i) => { if (getSpecies(r.speciesId)!.region !== g.state.region) g.skipRequest(i); });
    const { wish } = g.state;
    if (wish && !g.wishFish && !speciesInRegion(g.state.region).some((f) => f.rarity !== 'legendary' && grants(wish, { speciesId: f.id, sizeCm: f.avgSizeCm, perfect: true }))) g.passWish();
    if (!g.canCast()) { full += DT; step(); continue; }
    // look, then cast at the most interesting shadow
    if (!impatient) for (let i = 0; i < 1.2 / DT; i++) step();
    const worth = (f: CaughtFish) => (g.price(f) + (g.state.wish && !g.wishFish && grants(g.state.wish, f) ? g.state.wish.bonus : 0)) * (g.state.dex[f.speciesId] ? 1 : 5);
    const swim = [...g.school.shadows];
    if (!swim.length) blind++;
    g.aim((impatient ? swim : swim.sort((a, b) => worth(b.fish) - worth(a.fish)))[0] ?? null);
    s.cast(); casts++;
    while (s.phase === 'waiting') step();
    pause(0.4);
    s.hook();
    const seen: boolean[] = [];
    while (s.phase === 'reeling') { seen.push(s.needle < s.zoneCenter); step(seen.length > LAG ? seen[seen.length - 1 - LAG] : false); }
    if (s.outcome === 'caught' && s.fish) {
      caught++;
      const sp = getSpecies(s.fish.speciesId)!;
      g.addCatch(s.fish, true);
      if (sp.rarity === 'legendary') mark(`legend ${sp.id}`);
      if (!(sp.id in g.state.aquarium) && g.tier('boat') > 0) g.keep(s.fish);
      g.release();
      if (s.chest) { chests++; if (chests % 2) { g.openChest(); if (g.state.treasures.length === 8) mark('all treasures'); } } // grabs every other one
    }
    if (g.wishFish) { pause(3); g.grantWish(); }
    pause(impatient ? 0.6 : 2);
    buy();
    if (g.state.letters.includes('end')) { mark('ending'); if (Object.keys(g.state.dex).length === FISH.length) { mark('all fish'); break; } }
  }
  return { log, blind, casts, caught, fullMin: Math.round(full / 60), coins: g.state.coins, stats: g.state.stats, goals: g.state.goals.length, game: g };
}
