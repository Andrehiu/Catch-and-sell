import { speciesInRegion, type FishSpecies } from '../data/fish';
import { RARITIES, RARITY_ORDER, type RarityId } from '../data/rarities';
import { getRegion, type RegionId } from '../data/regions';
import { pickOne, pickWeighted, type Rng } from './rng';

export interface RollOptions {
  /** Rod luck: multiplies the chance of Rare and Epic, and half as strongly Uncommon. */
  luck?: number;
  night?: boolean;
  /** Chance (0..1) that the region's legendary fish bites. 0 until its rumour letter arrives. */
  legendChance?: number;
}

export function bitesNow(sp: FishSpecies, night: boolean): boolean {
  return !sp.when || !!getRegion(sp.region).dark || (sp.when === 'night') === night;
}

/** Ordinary fish that can bite here now (legendary fish have their own roll). */
export function poolFor(region: RegionId, night = false): FishSpecies[] {
  return speciesInRegion(region).filter((f) => f.rarity !== 'legendary' && bitesNow(f, night));
}

/** If nothing of the rolled rarity bites now, use the next lower rarity that does (then upward). */
export function resolveRarity(rolled: RarityId, available: ReadonlySet<RarityId>): RarityId {
  const idx = RARITY_ORDER.indexOf(rolled);
  for (let i = idx; i >= 0; i--) if (available.has(RARITY_ORDER[i])) return RARITY_ORDER[i];
  for (let i = idx + 1; i < RARITY_ORDER.length; i++) if (available.has(RARITY_ORDER[i])) return RARITY_ORDER[i];
  throw new Error('No rarities available');
}

export function luckyWeight(id: RarityId, weight: number, luck: number): number {
  if (id === 'rare' || id === 'epic') return weight * luck;
  if (id === 'uncommon') return weight * (1 + (luck - 1) / 2);
  return id === 'legendary' ? 0 : weight;
}

export function rollRarity(rng: Rng, available: ReadonlySet<RarityId>, luck = 1): RarityId {
  return resolveRarity(pickWeighted(rng, RARITIES, (r) => luckyWeight(r.id, r.weight, luck)).id, available);
}

export function rollSpecies(rng: Rng, region: RegionId, { luck = 1, night = false, legendChance = 0 }: RollOptions = {}): FishSpecies {
  if (legendChance > 0 && rng() < legendChance) {
    const legend = speciesInRegion(region).find((f) => f.rarity === 'legendary');
    if (legend && bitesNow(legend, night)) return legend;
  }
  const pool = poolFor(region, night);
  const rarity = rollRarity(rng, new Set(pool.map((f) => f.rarity)), luck);
  return pickOne(rng, pool.filter((f) => f.rarity === rarity));
}
