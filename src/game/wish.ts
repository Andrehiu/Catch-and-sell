import { CUSTOMERS } from '../data/customers';
import { getSpecies, type FightStyle, type FishSpecies } from '../data/fish';
import { getRegion, isRegionId } from '../data/regions';
import { FIGHT_WISH, RIDDLES } from '../data/wishes';
import type { CaughtFish } from './fish';
import { pickOne, type Rng } from './rng';

/** What a regular hopes for. `value` means: riddle = species id, water = region id, fight = style, longer = cm. */
export interface Wish {
  customer: string;
  kind: 'riddle' | 'longer' | 'day' | 'night' | 'fight' | 'perfect' | 'water';
  value: string | number;
  bonus: number;
}

const PAY: Record<Wish['kind'], number> = { riddle: 2.5, longer: 1.5, day: 1.5, night: 1.5, fight: 1.5, perfect: 1.5, water: 1.5 };

/** A wish that `sp` can grant, so it is always possible. */
export function makeWish(rng: Rng, customer: string, sp: FishSpecies): Wish {
  const region = getRegion(sp.region);
  const kinds: Array<Wish['kind']> = ['riddle', 'riddle', 'fight', 'perfect', 'water'];
  if (sp.avgSizeCm >= 25) kinds.push('longer'); // below that, nearly any fish would do
  if (sp.when && !region.dark) kinds.push(sp.when);
  const kind = pickOne(rng, kinds);
  const value = kind === 'riddle' ? sp.id : kind === 'longer' ? Math.max(5, Math.floor(sp.avgSizeCm / 5) * 5) : kind === 'fight' ? sp.fight : kind === 'water' ? sp.region : '';
  return { customer, kind, value, bonus: Math.max(40, Math.round((sp.basePrice * region.priceMult * PAY[kind]) / 5) * 5) };
}

export function grants(wish: Wish, fish: CaughtFish): boolean {
  const sp = getSpecies(fish.speciesId);
  if (!sp) return false;
  switch (wish.kind) {
    case 'riddle': return sp.id === wish.value;
    case 'longer': return fish.sizeCm > Number(wish.value);
    case 'day': case 'night': return sp.when === wish.kind && !getRegion(sp.region).dark;
    case 'fight': return sp.fight === wish.value;
    case 'perfect': return !!fish.perfect;
    case 'water': return sp.region === wish.value;
  }
}

/** Reads after "wishes for". */
export function wishText(wish: Wish): string {
  switch (wish.kind) {
    case 'riddle': return RIDDLES[wish.value];
    case 'longer': return `a fish longer than ${wish.value} cm`;
    case 'day': return 'a fish that bites only by day';
    case 'night': return 'a fish that bites only at night';
    case 'fight': return FIGHT_WISH[wish.value as FightStyle];
    case 'perfect': return 'a perfect catch, any fish will do';
    case 'water': return `anything from ${getRegion(String(wish.value) as FishSpecies['region']).name}`;
  }
}

/** A wish read back from a save, or null when it makes no sense. */
export function parseWish(v: unknown): Wish | null {
  if (typeof v !== 'object' || v === null) return null;
  const { customer, kind, value, bonus } = v as Wish;
  if (!CUSTOMERS.some((c) => c.id === customer) || typeof kind !== 'string' || !Object.hasOwn(PAY, kind) || !Number.isFinite(bonus) || bonus < 0) return null;
  const ok = kind === 'riddle' ? typeof value === 'string' && Object.hasOwn(RIDDLES, value)
    : kind === 'longer' ? typeof value === 'number' && value > 0 && value <= 500
    : kind === 'fight' ? typeof value === 'string' && Object.hasOwn(FIGHT_WISH, value)
    : kind === 'water' ? isRegionId(value) : true;
  return ok ? { customer, kind, value: value ?? '', bonus: Math.floor(bonus) } : null;
}
