import { GOALS } from '../../src/data/goals';
import { describe, expect, it } from 'vitest';
import { FISH, getSpecies, speciesInRegion } from '../../src/data/fish';
import { REGIONS } from '../../src/data/regions';
import { RARITIES, RARITY_ORDER, type RarityId } from '../../src/data/rarities';
import { makeConfig } from '../../src/game/config';
import { priceFor, rollSize } from '../../src/game/fish';
import { FIGHT, FishingSession, REEL } from '../../src/game/fishing';
import { Game } from '../../src/game/game';
import { luckyWeight, poolFor, resolveRarity, rollRarity, rollSpecies } from '../../src/game/rarity';
import { mulberry32 } from '../../src/game/rng';
import { BACKUP_KEY, SAVE_KEY, loadState, parseSave, saveState, serializeState } from '../../src/game/save';
import { createDefaultState } from '../../src/game/state';

const cfg = makeConfig(false);
const NOON = new Date(2026, 5, 1, 12, 0, 0);

describe('rarity rolls', () => {
  it('10k rolls match the base weights within ±2 percentage points', () => {
    const rng = mulberry32(12345);
    const all = new Set<RarityId>(RARITY_ORDER);
    const n = 10_000;
    const counts: Record<string, number> = {};
    for (let i = 0; i < n; i++) {
      const r = rollRarity(rng, all);
      counts[r] = (counts[r] ?? 0) + 1;
    }
    for (const r of RARITIES) {
      const pct = ((counts[r.id] ?? 0) / n) * 100;
      expect(Math.abs(pct - (r.id === 'legendary' ? 0 : r.weight))).toBeLessThanOrEqual(2); // legends have their own roll
    }
  });

  it('weights sum to 100', () => {
    expect(RARITIES.reduce((s, r) => s + r.weight, 0)).toBe(100);
  });

  it('rolls down to the next lower rarity that bites', () => {
    const some = new Set<RarityId>(['common', 'epic']);
    expect(resolveRarity('uncommon', some)).toBe('common');
    expect(resolveRarity('rare', some)).toBe('common');
    expect(resolveRarity('epic', some)).toBe('epic');
    expect(resolveRarity('legendary', some)).toBe('epic');
  });

  it('every region always has a common fish biting, day and night', () => {
    for (const r of REGIONS) for (const night of [false, true]) expect(poolFor(r.id, night).some((f) => f.rarity === 'common'), `${r.id} ${night}`).toBe(true);
  });

  it('rolls only give fish of that region that bite at that time', () => {
    const rng = mulberry32(7);
    for (const r of REGIONS) for (const night of [false, true]) for (let i = 0; i < 300; i++) {
      const sp = rollSpecies(rng, r.id, { night });
      expect(sp.region).toBe(r.id);
      expect(sp.rarity).not.toBe('legendary');
      if (sp.when && !r.dark) expect(sp.when).toBe(night ? 'night' : 'day');
    }
  });

  it('a luckier rod never lowers the chance of a better fish', () => {
    expect(luckyWeight('rare', 10, 2)).toBe(20);
    expect(luckyWeight('uncommon', 25, 2)).toBe(37.5);
    expect(luckyWeight('common', 60, 2)).toBe(60);
  });

  it('a legend never bites at the wrong time, even at 100%', () => {
    const rng = mulberry32(3);
    expect(rollSpecies(rng, 'coral_bay', { night: true, legendChance: 1 }).id).toBe('old_lantern');
    expect(rollSpecies(rng, 'coral_bay', { night: false, legendChance: 1 }).id).not.toBe('old_lantern');
  });
});

describe('size and price', () => {
  it('size is within ±20% of average', () => {
    const rng = mulberry32(1);
    for (const sp of FISH) {
      for (let i = 0; i < 200; i++) {
        const s = rollSize(rng, sp.avgSizeCm);
        expect(s).toBeGreaterThanOrEqual(sp.avgSizeCm * 0.8 - 0.05);
        expect(s).toBeLessThanOrEqual(sp.avgSizeCm * 1.2 + 0.05);
      }
    }
  });

  it('price = base × size factor, rounded', () => {
    expect(priceFor({ speciesId: 'mangrove_jack', sizeCm: 50 })).toBe(40);
    expect(priceFor({ speciesId: 'mangrove_jack', sizeCm: 40 })).toBe(32);
    expect(priceFor({ speciesId: 'mangrove_jack', sizeCm: 60 })).toBe(48);
    expect(priceFor({ speciesId: 'arapaima', sizeCm: 200 })).toBe(1425); // 475 × 3 for the Amazon
    expect(priceFor({ speciesId: 'mangrove_jack', sizeCm: 50, perfect: true }, 1.1)).toBe(55);
  });

  it('prices at ±20% size stay inside the rarity price range', () => {
    for (const sp of FISH) {
      const r = RARITIES.find((x) => x.id === sp.rarity)!;
      const lo = sp.basePrice * 0.8;
      const hi = sp.basePrice * 1.2;
      expect(lo).toBeGreaterThanOrEqual(r.priceMin);
      expect(hi).toBeLessThanOrEqual(r.priceMax);
    }
  });

  it('has 6 fish in each of 6 regions, one of them legendary', () => {
    expect(FISH).toHaveLength(36);
    expect(new Set(FISH.map((f) => f.id)).size).toBe(36);
    for (const r of REGIONS) expect(speciesInRegion(r.id).map((f) => f.rarity).sort()).toEqual(['common', 'common', 'epic', 'legendary', 'rare', 'uncommon']);
  });
});

describe('cooler and auto-sell', () => {
  const fish = (id: string, sizeCm: number) => ({ speciesId: id, sizeCm });

  const fresh = () => new Game(cfg, { ...createDefaultState(NOON), goals: GOALS.map((g) => g.id) }, () => NOON, mulberry32(1)); // goals off, so coins are only sales

  it('cooler holds 10; the 11th is refused and Cast is disabled', () => {
    const g = fresh();
    for (let i = 0; i < 10; i++) expect(g.addCatch(fish('yellowstripe_scad', 20)).added).toBe(true);
    expect(g.canCast()).toBe(false);
    expect(g.addCatch(fish('yellowstripe_scad', 20)).added).toBe(false);
    expect(g.coolerCount).toBe(10);
  });

  it('sells the oldest fish first, every 20 s, and totals coins', () => {
    const g = fresh();
    g.addCatch(fish('mangrove_jack', 50)); // 40
    g.addCatch(fish('yellowstripe_scad', 20)); // 10
    g.addCatch(fish('arapaima', 200)); // 1425
    expect(g.tickShop(19.9)).toHaveLength(0);
    expect(g.tickShop(0.2).map((s) => s.fish.speciesId)).toEqual(['mangrove_jack']);
    expect(g.state.coins).toBe(40);
    expect(g.tickShop(40).map((s) => s.fish.speciesId)).toEqual(['yellowstripe_scad', 'arapaima']);
    expect(g.state.coins).toBe(1475);
    expect(g.todayCoins()).toBe(1475);
    expect(g.coolerCount).toBe(0);
  });

  it('timer does not bank time while the cooler is empty', () => {
    const g = fresh();
    g.tickShop(100);
    g.addCatch(fish('yellowstripe_scad', 20));
    expect(g.tickShop(1)).toHaveLength(0);
  });

  it('never sells the fish on the open catch card', () => {
    const g = fresh();
    const f = fish('yellowstripe_scad', 20);
    g.addCatch(f, true);
    expect(g.tickShop(100)).toHaveLength(0);
    g.release();
    expect(g.tickShop(20)).toHaveLength(1);
  });

  it("today's total resets on a new day", () => {
    let now = NOON;
    const g = new Game(cfg, { ...createDefaultState(now), goals: GOALS.map((x) => x.id) }, () => now);
    g.addCatch(fish('yellowstripe_scad', 20));
    g.sellOldest();
    expect(g.todayCoins()).toBe(10);
    now = new Date(2026, 5, 2, 9, 0, 0);
    expect(g.todayCoins()).toBe(0);
    g.addCatch(fish('yellowstripe_scad', 20));
    g.sellOldest();
    expect(g.todayCoins()).toBe(10);
    expect(g.state.coins).toBe(20);
  });

  it('Fishdex tracks count, best size, and new species', () => {
    const g = new Game(cfg, createDefaultState(NOON), () => NOON);
    expect(g.addCatch(fish('arapaima', 180)).newSpecies).toBe(true);
    const r = g.addCatch(fish('arapaima', 210));
    expect(r.newSpecies).toBe(false);
    expect(r.newBest).toBe(true);
    expect(g.state.dex.arapaima).toEqual({ count: 2, bestSizeCm: 210 });
  });
});

describe('save / load', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m };
  };

  it('round-trips', () => {
    const g = new Game(cfg, createDefaultState(NOON), () => NOON);
    g.addCatch({ speciesId: 'atlantic_salmon', sizeCm: 70 });
    g.addCatch({ speciesId: 'arapaima', sizeCm: 190 });
    g.sellOldest();
    g.state.upgrades.boat = 2;
    expect(g.setRegion('amazon_river')).toBe(true);
    const store = mem();
    expect(saveState(store, g.state)).toBe(true);
    expect(store.m.has(SAVE_KEY)).toBe(true);
    expect(SAVE_KEY).toBe('catchandsell.save.v1');
    const loaded = loadState(store, NOON);
    expect(loaded).toEqual(g.state);
    expect(JSON.parse(serializeState(loaded)).version).toBe(1);
  });

  it('falls back to a fresh state on missing or corrupt data', () => {
    const fresh = createDefaultState(NOON);
    expect(parseSave(null, NOON)).toEqual(fresh);
    expect(parseSave('{not json', NOON)).toEqual(fresh);
    expect(parseSave('42', NOON)).toEqual(fresh);
    expect(parseSave('[]', NOON)).toEqual(fresh);
    expect(parseSave(JSON.stringify({ version: 99, coins: 5 }), NOON)).toEqual(fresh);
  });

  it('repairs bad fields instead of crashing', () => {
    const s = parseSave(
      JSON.stringify({
        version: 1,
        coins: 'lots',
        cooler: [{ speciesId: 'nope', sizeCm: 3 }, { speciesId: 'arapaima', sizeCm: 190 }, 5],
        dex: { arapaima: { count: 2, bestSizeCm: 200 }, ghost: { count: 1, bestSizeCm: 1 } },
        region: 'moon',
      }),
      NOON,
    );
    expect(s.coins).toBe(0);
    expect(s.cooler).toEqual([{ speciesId: 'arapaima', sizeCm: 190 }]);
    expect(Object.keys(s.dex)).toEqual(['arapaima']);
    expect(s.region).toBe('coral_bay');
  });

  // Exactly what v0.1.1 wrote, from when all three regions were open.
  const OLD = '{"version":1,"coins":1240,"cooler":[{"speciesId":"arapaima","sizeCm":190.4},{"speciesId":"atlantic_cod","sizeCm":77}],"dex":{"arapaima":{"count":2,"bestSizeCm":211.3},"yellowstripe_scad":{"count":14,"bestSizeCm":23.9}},"region":"amazon_river","today":{"date":"2026-06-01","coins":310},"upgrades":{},"settings":{}}';

  it('a v0.1.1 save keeps its coins, cooler and logbook, and a backup is written once', () => {
    const store = mem();
    store.setItem(SAVE_KEY, OLD);
    const s = loadState(store, NOON);
    expect(s.coins).toBe(1240);
    expect(s.cooler).toHaveLength(2);
    expect(s.dex.arapaima).toEqual({ count: 2, bestSizeCm: 211.3 });
    expect(s.stats.caught).toBe(16);
    expect(store.getItem(BACKUP_KEY)).toBe(OLD);
    const g = new Game(cfg, s, () => NOON);
    expect(g.state.region).toBe('coral_bay'); // the Amazon needs a boat now
    expect(g.catchUp().sold).toBe(0); // no "while you were away" from an unknown time
    g.setSetting('sound', false);
    saveState(store, g.state);
    expect(loadState(store, NOON)).toEqual(g.state);
    expect(store.getItem(BACKUP_KEY)).toBe(OLD);
  });

  it('a hostile save cannot break the game', () => {
    const bad = { ...JSON.parse(OLD), upgrades: { boat: 99, rod: 'x', bait: -3 }, aquarium: { arapaima: 'big', ghost: 4 }, requests: [{ customer: 'nobody' }, 7], stats: { caught: -5 }, goals: 'all', letters: [1, 'start'], clock: -1, lastSeen: 'now' };
    const g = new Game(cfg, parseSave(JSON.stringify(bad), NOON), () => NOON);
    expect(g.tier('boat')).toBe(5);
    expect(g.tier('rod')).toBe(0);
    expect(g.tier('bait')).toBe(0);
    expect(g.state.aquarium).toEqual({});
    expect(g.state.requests).toEqual([]);
    expect(g.state.clock).toBe(0);
    expect(() => { g.addCatch({ speciesId: 'arapaima', sizeCm: 200 }); g.tickShop(500); g.tick(500); }).not.toThrow();
  });

  it('survives storage that throws', () => {
    const bad = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadState(bad, NOON)).toEqual(createDefaultState(NOON));
    expect(saveState(bad, createDefaultState(NOON))).toBe(false);
  });
});

describe('fishing session', () => {
  const setup = (seed: number, speciesId = 'yellowstripe_scad') => {
    const rng = mulberry32(seed);
    return new FishingSession(rng, cfg, () => ({ speciesId, sizeCm: 20 }));
  };

  it('cast → wait 2–6 s → bite → 1.5 s window', () => {
    const s = setup(3);
    expect(s.cast()).toBe(true);
    expect(s.update(1.9, false)).toBeNull();
    expect(s.phase).toBe('waiting');
    expect(s.update(4.2, false)).toBe('bite');
    expect(s.update(1.4, false)).toBeNull();
    expect(s.update(0.2, false)).toBe('missed');
    expect(s.outcome).toBe('missed');
    expect(s.canCast).toBe(true);
  });

  /** Hook a fish of the given rarity; `calm` switches the rarity wobble off. */
  const hooked = (seed: number, rarity: RarityId, calm = false) => {
    const s = setup(seed);
    s.cast();
    s.forceBite();
    s.hook(rarity);
    if (calm) s.wobble = 0;
    return s;
  };
  const DT = 1 / 120;

  it('needle: holding from rest crosses the bar in 1.8–2.2 s', () => {
    const s = hooked(1, 'common', true);
    s.update(REEL.graceSec + DT, false); // skip the grace period
    s.needle = 0;
    s.velocity = 0;
    let t = 0;
    while (s.needle < 1 && t < 10) {
      s.update(DT, true);
      t += DT;
      s.meter = 0.5; // keep the fish on the line
      s.phase = 'reeling';
    }
    expect(t).toBeGreaterThanOrEqual(1.8);
    expect(t).toBeLessThanOrEqual(2.2);
  });

  it('needle: releasing from the right edge falls to the left in 2.5–3 s', () => {
    const s = hooked(1, 'common', true);
    s.update(REEL.graceSec + DT, false);
    s.needle = 1;
    s.velocity = 0;
    let t = 0;
    while (s.needle > 0 && t < 10) {
      s.update(DT, false);
      t += DT;
      s.meter = 0.5;
      s.phase = 'reeling';
    }
    expect(t).toBeGreaterThanOrEqual(2.5);
    expect(t).toBeLessThanOrEqual(3);
  });

  it('grace: for 0.8 s the meter never drops and holding does nothing', () => {
    for (const holding of [true, false]) {
      const s = hooked(2, 'legendary');
      expect(s.inGrace).toBe(true);
      for (let t = 0; t < REEL.graceSec - 0.02; t += DT) {
        s.update(DT, holding);
        expect(s.meter).toBeGreaterThanOrEqual(REEL.startMeter);
        expect(s.needle).toBe(0.5);
      }
      expect(s.phase).toBe('reeling');
    }
    expect(REEL.startMeter).toBe(0.4);
  });

  /** A human-ish player: sees the world 0.25 s late, holds while the needle is left of the zone centre. */
  const humanRun = (rarity: RarityId, seed: number) => {
    const s = hooked(seed, rarity);
    const delay = Math.round(0.25 / DT);
    const seen: boolean[] = [];
    let t = 0;
    while (s.phase === 'reeling' && t < 600) {
      seen.push(s.needle < s.zoneCenter);
      const holding = seen.length > delay ? seen[seen.length - 1 - delay] : false;
      s.update(DT, holding);
      t += DT;
    }
    return { caught: s.outcome === 'caught', t };
  };
  const rate = (rarity: RarityId) => {
    let caught = 0;
    let time = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const r = humanRun(rarity, seed);
      if (r.caught) {
        caught++;
        time += r.t;
      }
    }
    return { rate: caught / 50, avgTime: caught ? time / caught : 0 };
  };

  it('human bot (0.25 s reaction): common ≥95%, rare ≥75%, legendary ≥30%', () => {
    const common = rate('common');
    const rare = rate('rare');
    const legendary = rate('legendary');
    expect(common.rate).toBeGreaterThanOrEqual(0.95);
    expect(common.avgTime).toBeGreaterThanOrEqual(4);
    expect(common.avgTime).toBeLessThanOrEqual(6);
    expect(rare.rate).toBeGreaterThanOrEqual(0.75);
    expect(legendary.rate).toBeGreaterThanOrEqual(0.3);
  });

  it('a player who never holds loses every fish, whatever the rarity', () => {
    for (const rarity of RARITY_ORDER) {
      for (let seed = 1; seed <= 10; seed++) {
        const s = hooked(seed, rarity);
        for (let i = 0; i < 120 * 120 && s.phase === 'reeling'; i++) s.update(DT, false);
        expect(s.outcome).toBe('lost');
      }
    }
  });

  it('no fight lasts longer than 45 s: the fish tires', () => {
    for (const sp of FISH) for (let seed = 1; seed <= 15; seed++) {
      const s = setup(seed, sp.id);
      s.cast(); s.forceBite(); s.hook();
      const seen: boolean[] = [];
      let t = 0;
      for (; s.phase === 'reeling' && t < 60; t += DT) {
        seen.push(s.needle < s.zoneCenter);
        s.update(DT, seen.length > 30 ? seen[seen.length - 31] : false);
      }
      expect(t, `${sp.id} ${seed}`).toBeLessThan(45);
    }
  });

  it('perfect: only when the needle stays in the green', () => {
    const run = (slip: boolean) => {
      const s = hooked(1, 'common', true);
      s.update(REEL.graceSec + DT, false);
      if (slip) { s.needle = 0; s.velocity = 0; }
      for (let i = 0; i < 120 * 40 && s.phase === 'reeling'; i++) s.update(DT, s.needle < s.zoneCenter);
      expect(s.outcome).toBe('caught');
      return !!s.fish!.perfect;
    };
    expect(run(false)).toBe(true);
    expect(run(true)).toBe(false);
  });

  it('gear: better bait shortens the wait, a better rod widens the green', () => {
    const mk = (bite: number, zone: number) => new FishingSession(mulberry32(5), cfg, () => ({ speciesId: 'mangrove_jack', sizeCm: 50 }), () => ({ bite, zone }));
    const wait = (s: FishingSession) => { s.cast(); let t = 0; while (s.phase === 'waiting') { s.update(DT, false); t += DT; } return t; };
    const a = mk(1, 1), b = mk(0.5, 1.2);
    expect(wait(b)).toBeCloseTo(wait(a) / 2, 1);
    a.hook(); b.hook();
    expect(b.zoneWidth).toBeCloseTo(a.zoneWidth * 1.2, 5);
    expect(Object.keys(FIGHT)).toContain(getSpecies('mangrove_jack')!.fight);
  });

  it('meter drains slower than it fills', () => {
    expect(REEL.drainRatio).toBeLessThan(1);
  });
});
