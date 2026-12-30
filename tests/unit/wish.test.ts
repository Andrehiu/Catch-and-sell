import { describe, expect, it } from 'vitest';
import { FISH, getSpecies } from '../../src/data/fish';
import { RIDDLES } from '../../src/data/wishes';
import { makeConfig } from '../../src/game/config';
import { isGiant } from '../../src/game/fish';
import { Game, WISH_EVERY_SEC } from '../../src/game/game';
import { mulberry32 } from '../../src/game/rng';
import { parseSave, serializeState } from '../../src/game/save';
import { createDefaultState } from '../../src/game/state';
import { grants, makeWish, parseWish, wishText, type Wish } from '../../src/game/wish';

const ordinary = FISH.filter((f) => f.rarity !== 'legendary');
const now = new Date(2026, 5, 1, 12);
const game = (over = {}) => new Game(makeConfig(false), { ...createDefaultState(now), ...over }, () => now, mulberry32(4));
const cod = (sizeCm = 80) => ({ speciesId: 'atlantic_cod', sizeCm }), scad = (sizeCm = 20) => ({ speciesId: 'yellowstripe_scad', sizeCm });
const codWish: Wish = { customer: 'mei', kind: 'riddle', value: 'atlantic_cod', bonus: 200 };

describe('wishes', () => {
  it('every ordinary fish has its own riddle, short enough for the screen', () => {
    expect(Object.keys(RIDDLES).sort()).toEqual(ordinary.map((f) => f.id).sort());
    expect(new Set(Object.values(RIDDLES)).size).toBe(ordinary.length);
    for (const r of Object.values(RIDDLES)) expect(r.length, r).toBeLessThanOrEqual(50);
  });

  it('a wish can always be granted by the fish it was made from', () => {
    const rng = mulberry32(7), kinds = new Set<string>();
    for (let i = 0; i < 3000; i++) {
      const sp = ordinary[i % ordinary.length], w = makeWish(rng, 'pip', sp);
      kinds.add(w.kind);
      expect(grants(w, { speciesId: sp.id, sizeCm: sp.avgSizeCm * 1.2, perfect: true }), JSON.stringify(w)).toBe(true);
      expect(wishText(w).length).toBeGreaterThan(5);
      expect(parseWish(JSON.parse(JSON.stringify(w)))).toEqual(w);
    }
    expect(kinds.size).toBe(7);
  });

  it('the shop sets the best fitting fish aside and sells the rest, also while away', () => {
    const g = game({ wish: codWish, cooler: [cod(70), scad(), cod(90)] });
    expect(g.wishFish).toEqual(cod(90));
    g.tickShop(3600);
    expect(g.state.cooler).toEqual([cod(90)]);
    expect(g.sellOldest()).toBeNull();
  });

  it('handing it over pays price and bonus, gives a heart, and the next wish comes later', () => {
    const g = game({ wish: codWish, cooler: [cod()] }), price = g.price(cod()), before = g.state.stats.earned;
    const sale = g.grantWish()!;
    expect(sale).toMatchObject({ price, finished: { customer: 'mei', bonus: 200 } });
    expect(g.state.friends.mei).toBe(1);
    expect(g.takeEvents()).toContainEqual({ type: 'story', customer: 'mei' });
    expect(g.state.stats.earned - before).toBeGreaterThanOrEqual(price + 200);
    expect(g.state).toMatchObject({ wish: null, wishes: 1, wishWait: WISH_EVERY_SEC, cooler: [] });
    expect(g.grantWish()).toBeNull();
  });

  it('the fish on the open catch card cannot be handed over yet', () => {
    const g = game({ wish: codWish }), fish = cod();
    g.addCatch(fish, true);
    expect(g.grantWish()).toBeNull();
    g.release();
    expect(g.grantWish()).not.toBeNull();
  });

  it('a better match on the catch card does not cost you the one set aside', () => {
    const g = game({ wish: { ...codWish, kind: 'water', value: 'coral_bay' }, cooler: [scad()] }), big = { speciesId: 'giant_trevally', sizeCm: 90 };
    g.addCatch(big, true);
    g.tickShop(3600);
    expect(g.keep(big)).toBe(true);
    expect(g.wishFish).toEqual(scad());
  });

  it('a fish handed over also counts for a request', () => {
    const g = game({ wish: codWish, cooler: [cod()], requests: [{ customer: 'pip', speciesId: 'atlantic_cod', need: 1, have: 0, bonus: 70 }] });
    expect(g.grantWish()!.finished!.bonus).toBe(270);
    expect(g.state).toMatchObject({ requests: [], friends: { mei: 1, pip: 1 } });
  });

  it('someone asks once the shop is known, one wish at a time', () => {
    const dex = Object.fromEntries(['yellowstripe_scad', 'indian_mackerel', 'mangrove_jack'].map((id) => [id, { count: 1, bestSizeCm: 20 }]));
    const g = game({ dex }), stats = { ...createDefaultState().stats, sold: 8 };
    g.tick(500);
    expect(g.state.wish).toBeNull();
    g.state.stats = stats;
    g.tick(500);
    const w = g.state.wish!;
    expect(w).not.toBeNull();
    g.tick(500);
    expect(g.state.wish).toBe(w);
    g.passWish();
    expect(g.state.wish).toBeNull();
  });

  it('survives a reload; nonsense does not', () => {
    const g = game({ wish: codWish, wishes: 4 });
    expect(parseSave(serializeState(g.state))).toMatchObject({ wish: codWish, wishes: 4 });
    for (const bad of [{ ...codWish, customer: 'x' }, { ...codWish, kind: 'toString' }, { ...codWish, value: 'constructor' }, { ...codWish, bonus: null }, 7, { ...codWish, kind: 'longer', value: 'a' }, { ...codWish, kind: ['riddle'] }, { ...codWish, kind: 'longer', value: 599 }]) expect(parseWish(bad)).toBeNull();
    expect(parseSave(serializeState({ ...g.state, wishWait: 1e12 })).wishWait).toBeLessThanOrEqual(90);
  });
});

describe('trophy size', () => {
  it('counts kinds landed at 115% of the usual length', () => {
    const sp = getSpecies('atlantic_cod')!;
    expect(isGiant(cod(sp.avgSizeCm * 1.14))).toBe(false);
    expect(isGiant(cod(sp.avgSizeCm * 1.15))).toBe(true);
  });
});
