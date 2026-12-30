import { describe, expect, it } from 'vitest';
import { CUSTOMERS } from '../../src/data/customers';
import { FISH, legendOf, speciesInRegion } from '../../src/data/fish';
import { GOALS } from '../../src/data/goals';
import { LETTERS } from '../../src/data/letters';
import { REGIONS } from '../../src/data/regions';
import { ROD_ZONE, UPGRADES } from '../../src/data/upgrades';
import { makeConfig } from '../../src/game/config';
import { DAY_SEC, NIGHT_SEC, darkness, isNight, untilChange } from '../../src/game/daytime';
import { Game } from '../../src/game/game';
import { mulberry32 } from '../../src/game/rng';
import { createDefaultState } from '../../src/game/state';
import { playThrough } from '../support/player';

const cfg = makeConfig(false);
let now = new Date(2026, 5, 1, 12);
const game = (over = {}) => new Game(cfg, { ...createDefaultState(now), ...over }, () => now, mulberry32(4));
const fish = (speciesId: string, sizeCm = 20) => ({ speciesId, sizeCm });
const meet = (g: Game, id: string) => { g.addCatch(fish(id)); while (g.coolerCount) g.sellOldest(); };

describe('upgrades', () => {
  it('cost rises and nothing gets worse with a higher tier', () => {
    for (const u of UPGRADES) for (let i = 1; i < u.tiers.length; i++) {
      expect(u.tiers[i].cost, u.id).toBeGreaterThan(u.tiers[i - 1].cost);
      const better = u.id === 'bait' || u.id === 'counter' ? u.tiers[i].value < u.tiers[i - 1].value : u.tiers[i].value > u.tiers[i - 1].value;
      expect(better, `${u.id} ${i}`).toBe(true);
    }
    expect(ROD_ZONE).toHaveLength(UPGRADES.find((u) => u.id === 'rod')!.tiers.length);
    expect(UPGRADES.find((u) => u.id === 'boat')!.tiers).toHaveLength(REGIONS.length);
  });

  it('buying takes the coins once and stops at the top', () => {
    const g = game({ coins: 1600, goals: GOALS.map((x) => x.id) });
    expect(g.setRegion('north_atlantic')).toBe(false);
    expect(g.buy('boat')).toBe(true);
    expect(g.state.coins).toBe(100);
    expect(g.buy('boat')).toBe(false);
    expect(g.state.coins).toBe(100);
    expect(g.setRegion('north_atlantic')).toBe(true);
    g.state.coins = 1e9;
    while (g.buy('cooler'));
    expect(g.coolerCapacity).toBe(30);
    expect(g.nextTier('cooler')).toBeNull();
  });
});

describe('day and night', () => {
  it('3 minutes of day, then 2 of night', () => {
    expect(isNight(0)).toBe(false);
    expect(isNight(DAY_SEC - 1)).toBe(false);
    expect(isNight(DAY_SEC)).toBe(true);
    expect(isNight(DAY_SEC + NIGHT_SEC)).toBe(false);
    expect(untilChange(DAY_SEC - 10)).toBe(10);
    expect(darkness(0)).toBe(0);
    expect(darkness(DAY_SEC + 60)).toBe(1);
  });
});

describe('aquarium', () => {
  it('keeps one per species, takes it from the cooler, and raises prices', () => {
    const g = game();
    const f = fish('mangrove_jack', 50);
    g.addCatch(f, true);
    expect(g.keep(f)).toBe(true);
    expect(g.coolerCount).toBe(0);
    expect(g.state.aquarium).toEqual({ mangrove_jack: 50 });
    expect(g.priceFactor).toBeCloseTo(1.01);
    const small = fish('mangrove_jack', 45), big = fish('mangrove_jack', 58);
    g.addCatch(small);
    expect(g.canKeep(small)).toBe(false);
    g.addCatch(big);
    expect(g.keep(big)).toBe(true);
    expect(g.state.aquarium.mangrove_jack).toBe(58);
    expect(g.state.cooler.map((f) => f.sizeCm)).toEqual([45, 50]); // the old one is sold, not lost
    g.addCatch(fish('old_lantern', 120), true);
    expect(g.state.aquarium.old_lantern).toBe(120); // a first legend is never sold
    expect(g.coolerCount).toBe(2);
    expect(g.keep(big)).toBe(false); // no longer in the cooler
  });
});

describe('requests', () => {
  const withRequest = () => {
    const g = game();
    for (let i = 0; i < 3; i++) meet(g, 'yellowstripe_scad');
    g.tick(60);
    return g;
  };
  it('asks only for fish already met, at most 3 at once and one per customer', () => {
    const g = withRequest();
    expect(g.state.requests.map((r) => r.speciesId)).toEqual(['yellowstripe_scad']);
    for (const f of speciesInRegion('coral_bay')) if (f.rarity !== 'legendary') meet(g, f.id);
    for (let i = 0; i < 20; i++) g.tick(60);
    expect(g.state.requests.length).toBe(3);
    expect(new Set(g.state.requests.map((r) => r.customer)).size).toBe(3);
  });
  it('selling the fish fills it, pays the bonus once and gives a heart', () => {
    const g = withRequest();
    const r = { ...g.state.requests[0] };
    g.takeEvents();
    const coins = g.state.coins;
    let finished;
    for (let i = 0; i < r.need; i++) { g.addCatch(fish(r.speciesId)); finished = g.sellOldest()!.finished; }
    expect(finished?.customer).toBe(r.customer);
    expect(g.state.requests).toHaveLength(0);
    expect(g.state.friends[r.customer]).toBe(1);
    const goalCoins = GOALS.find((x) => x.id === 'request1')!.reward;
    expect(g.state.coins - coins).toBe(r.need * 10 + r.bonus + goalCoins);
    expect(g.takeEvents().some((e) => e.type === 'story')).toBe(true);
  });
  it('every customer has a line with {fish}', () => {
    for (const c of CUSTOMERS) expect(c.ask).toContain('{fish}');
  });
});

describe('away', () => {
  it('sells what the counter could have sold, never more than the cooler', () => {
    now = new Date(2026, 5, 1, 12);
    const g = game();
    for (let i = 0; i < 5; i++) g.addCatch(fish('yellowstripe_scad'));
    now = new Date(now.getTime() + 50_000);
    expect(g.catchUp().sold).toBe(2);
    now = new Date(now.getTime() + 8 * 3600_000);
    expect(g.catchUp().sold).toBe(3);
    now = new Date(now.getTime() - 5 * 3600_000); // clock set back
    expect(g.catchUp()).toMatchObject({ sold: 0, seconds: 0 });
  });
});

describe('legends, letters and goals', () => {
  it('a legend bites only after the five other fish are met, and gets likelier', () => {
    const g = game({ clock: DAY_SEC + 5 });
    expect(g.legendChance('coral_bay')).toBe(0);
    for (const f of speciesInRegion('coral_bay')) if (f.rarity !== 'legendary') meet(g, f.id);
    expect(g.state.letters).toContain('rumour_coral_bay');
    const first = g.legendChance('coral_bay');
    expect(first).toBeGreaterThan(0);
    for (let i = 0; i < 5; i++) meet(g, 'mangrove_jack');
    expect(g.legendChance('coral_bay')).toBeGreaterThan(first);
    g.state.clock = 0;
    expect(g.legendChance('coral_bay')).toBe(0); // Old Lantern is a night fish
  });

  it('all six legends bring the last letter, once', () => {
    const g = game();
    for (const r of REGIONS) meet(g, legendOf(r.id).id);
    expect(g.state.letters.filter((l) => l === 'end')).toHaveLength(1);
    expect(g.state.goals).toContain('legend6');
    expect(LETTERS).toHaveLength(1 + 5 + 6 + 1);
  });

  it('goals pay once', () => {
    const g = game();
    meet(g, 'yellowstripe_scad');
    const n = g.state.goals.filter((x) => x === 'catch1').length;
    meet(g, 'yellowstripe_scad');
    expect(n).toBe(1);
    expect(g.state.goals.filter((x) => x === 'catch1')).toHaveLength(1);
  });
});

/** Collections for players who go on after the sixth legend. */
const AFTER_THE_STORY = ['golden12', 'golden36', 'giant15', 'giant30'];

describe('balance (a bot plays the whole game; it stands in for a person, who will be slower)', () => {
  it('can be finished, with no long dry spell between boats', () => {
    for (const seed of [1, 2, 3]) {
      const { log, stats, game } = playThrough(seed, 8);
      expect(log['boat 1'], 'first boat').toBeGreaterThan(3);
      expect(log['boat 1'], 'first boat').toBeLessThan(12);
      for (let i = 2; i <= 5; i++) expect(log[`boat ${i}`] - log[`boat ${i - 1}`], `boat ${i}`).toBeLessThan(110);
      expect(log.ending).toBeGreaterThan(120);
      expect(log.ending).toBeLessThan(300);
      expect(log['all fish']).toBeDefined();
      for (const goal of GOALS) if (!AFTER_THE_STORY.includes(goal.id)) expect(game.state.goals, goal.id).toContain(goal.id);
      expect(game.state.wishes, 'wishes').toBeGreaterThan(25);
      expect(stats.requests).toBeGreaterThan(30);
    }
    expect(FISH).toHaveLength(36);
  });

  it('a player who taps straight through always has shadows to cast at', () => {
    const { blind, casts, log } = playThrough(5, 1, true);
    expect(casts).toBeGreaterThan(150);
    expect(blind).toBeLessThan(4);
    expect(log['boat 2']).toBeDefined();
  }, 120_000);
});
