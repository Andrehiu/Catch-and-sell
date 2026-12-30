import { describe, expect, it } from 'vitest';
import { getSpecies } from '../../src/data/fish';
import { TREASURES } from '../../src/data/treasures';
import { makeConfig } from '../../src/game/config';
import { isRaining } from '../../src/game/daytime';
import { GOLDEN_FACTOR, priceFor } from '../../src/game/fish';
import { FishingSession, REEL } from '../../src/game/fishing';
import { Game, PERFECTS_FOR_LUCK, SPECIAL_FACTOR } from '../../src/game/game';
import { mulberry32 } from '../../src/game/rng';
import { LANES } from '../../src/game/school';
import { createDefaultState } from '../../src/game/state';

const cfg = makeConfig(false);
let now = new Date(2026, 5, 1, 12);
const game = (over = {}, seed = 4) => new Game(cfg, { ...createDefaultState(now), ...over }, () => now, mulberry32(seed));
const swim = (g: Game, sec: number) => { for (let i = 0; i < sec * 20; i++) g.tickSchool(0.05); };

describe('shadows', () => {
  it('fill the lanes, stay in the water, and new ones follow', () => {
    const g = game(), ids = new Set<number>();
    for (let i = 0; i < 120; i++) {
      swim(g, 1);
      const s = g.school.shadows;
      expect(s.length).toBeLessThanOrEqual(LANES);
      expect(new Set(s.map((x) => x.lane)).size).toBe(s.length);
      for (const x of s) { expect(x.x).toBeGreaterThanOrEqual(0); expect(x.x).toBeLessThanOrEqual(1); ids.add(x.id); }
    }
    expect(ids.size).toBeGreaterThan(10);
  });

  it('the fish you cast at is the fish you hook, once', () => {
    const g = game();
    swim(g, 3);
    const s = g.school.shadows[1];
    g.aim(s);
    expect(g.school.shadows).not.toContain(s);
    expect(g.rollFish()).toBe(s.fish);
    expect(g.rollFish()).not.toBe(s.fish);
  });

  it('other fish swim by after travelling and at nightfall', () => {
    const g = game({ upgrades: { boat: 1 } });
    swim(g, 3);
    g.setRegion('north_atlantic');
    swim(g, 3);
    expect(g.school.shadows.length).toBeGreaterThan(0);
    for (const s of g.school.shadows) expect(getSpecies(s.fish.speciesId)!.region).toBe('north_atlantic');
  });

  it('three perfect catches bring one Rare or Epic shadow', () => {
    for (let seed = 1; seed < 12; seed++) {
      const g = game({}, seed);
      for (let i = 0; i < PERFECTS_FOR_LUCK; i++) { g.addCatch({ speciesId: 'yellowstripe_scad', sizeCm: 20, perfect: true }); g.sellOldest(); }
      expect(g.state.luck).toBe(PERFECTS_FOR_LUCK);
      g.tickSchool(0.05);
      expect(['rare', 'epic']).toContain(getSpecies(g.school.shadows[0].fish.speciesId)!.rarity);
      const lucky = g.school.shadows[0];
      expect(lucky.lucky).toBe(true);
      swim(g, 3);
      expect(g.school.shadows.filter((s) => s.lucky)).toHaveLength(1); // one at a time
      swim(g, 60); // it swims off uncaught: the luck is not lost
      expect(g.state.luck).toBe(PERFECTS_FOR_LUCK);
      g.aim(g.school.shadows.find((s) => s.lucky) ?? lucky);
      expect(g.state.luck).toBe(0);
    }
  });

  it('new shadows arrive while a line is out, and none leave', () => {
    const g = game();
    swim(g, 3);
    for (let i = 0; i < 10; i++) {
      g.aim(g.school.shadows[0]);
      for (let k = 0; k < 100; k++) g.tickSchool(0.05, false);
      expect(g.school.shadows).toHaveLength(LANES);
    }
    const ids = g.school.shadows.map((s) => s.id);
    for (let k = 0; k < 2000; k++) g.tickSchool(0.05, false);
    expect(g.school.shadows.map((s) => s.id)).toEqual(ids);
  });

  it('a golden fish stays golden in the aquarium, and beats a bigger ordinary one', () => {
    const g = game(), big = { speciesId: 'yellowstripe_scad', sizeCm: 24 }, gold = { speciesId: 'yellowstripe_scad', sizeCm: 18, golden: true };
    g.addCatch(big, true); g.keep(big);
    g.addCatch(gold, true);
    expect(g.keep(gold)).toBe(true);
    expect(g.state.goldTank).toEqual(['yellowstripe_scad']);
    expect(g.state.cooler).toEqual([big]);
    const bigger = { speciesId: 'yellowstripe_scad', sizeCm: 25 }, better = { ...gold, sizeCm: 22 };
    g.addCatch(bigger, true);
    expect(g.canKeep(bigger)).toBe(false);
    g.addCatch(better, true); g.keep(better);
    expect(g.state.cooler).toContainEqual(gold);
  });
});

describe('golden fish, chests, rain and the special', () => {
  it('a golden fish is worth more and is remembered', () => {
    const g = game(), plain = { speciesId: 'yellowstripe_scad', sizeCm: 20 };
    expect(priceFor({ ...plain, golden: true }) / priceFor(plain)).toBeCloseTo(GOLDEN_FACTOR, 0);
    g.addCatch({ ...plain, golden: true });
    expect(g.state.golds).toEqual({ yellowstripe_scad: 1 });
    expect(g.state.goals).toContain('golden1');
  });

  it('golden fish turn up now and then, but not for a new player', () => {
    const count = (caught: number) => {
      const g = game({ stats: { ...createDefaultState().stats, caught } });
      let golden = 0;
      const seen = new Set<number>();
      for (let i = 0; i < 6000; i++) { swim(g, 1); for (const s of g.school.shadows) if (!seen.has(s.id)) { seen.add(s.id); if (s.fish.golden) golden++; } }
      return golden / seen.size;
    };
    expect(count(0)).toBe(0);
    expect(count(100)).toBeGreaterThan(1 / 120);
    expect(count(100)).toBeLessThan(1 / 35);
  });

  it('chests give every treasure once, then coins', () => {
    const g = game(), got = TREASURES.map(() => g.openChest().treasure!.id);
    expect(new Set(got).size).toBe(TREASURES.length);
    const before = g.state.coins, last = g.openChest();
    expect(last.treasure).toBeUndefined();
    expect(g.state.coins).toBe(before + last.coins!);
  });

  it('the marker grabs a chest by resting on it, and the chest stands outside the green', () => {
    let seen = 0;
    for (let seed = 1; seed < 30; seed++) {
      const s = new FishingSession(mulberry32(seed), cfg, () => ({ speciesId: 'yellowstripe_scad', sizeCm: 20 }), () => ({ bite: 1, zone: 1, chest: 1 }));
      s.cast();
      while (s.phase === 'waiting') s.update(0.05, false);
      s.hook();
      expect(s.chest!.at).toBeGreaterThan(0.05);
      expect(s.chest!.at).toBeLessThan(0.95);
      expect(Math.abs(s.chest!.at - 0.5)).toBeGreaterThan(s.zoneWidth / 2);
      for (let i = 0; i < 2000 && s.phase === 'reeling' && s.chest!.got < 1; i++) s.update(1 / 60, s.needle + s.velocity * 0.12 < s.chest!.at);
      if (s.chest!.got >= 1) seen++;
      expect(REEL.chestSec).toBeLessThan(2);
    }
    expect(seen).toBeGreaterThan(24); // it can be done
  });

  it('rain comes and goes, never in the trench', () => {
    let wet = 0;
    for (let t = 0; t < 4200; t++) if (isRaining(t)) wet++;
    expect(wet).toBe(900);
    expect(isRaining(0)).toBe(false);
    const rain = game({ clock: 310 }), dark = game({ clock: 310, upgrades: { boat: 5 }, region: 'midnight_trench' });
    expect(rain.raining).toBe(true);
    expect(rain.biteFactor).toBeLessThan(game().biteFactor);
    expect(dark.raining).toBe(false);
  });

  it('one fish a day sells for double, from the second water on', () => {
    expect(game().special).toBeNull();
    const g = game({ upgrades: { boat: 2 } }), id = g.special!, fish = { speciesId: id, sizeCm: getSpecies(id)!.avgSizeCm };
    expect(g.special).toBe(id);
    expect(g.price(fish) / priceFor(fish)).toBeCloseTo(SPECIAL_FACTOR, 1);
    const days = new Set([id]);
    for (let d = 2; d < 12; d++) { now = new Date(2026, 5, d, 12); days.add(g.special!); }
    now = new Date(2026, 5, 1, 12);
    expect(days.size).toBeGreaterThan(2);
  });
});
