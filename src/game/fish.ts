import { getSpecies } from '../data/fish';
import { getRegion, type RegionId } from '../data/regions';
import { rollSpecies, type RollOptions } from './rarity';
import { randRange, type Rng } from './rng';

export interface CaughtFish {
  speciesId: string;
  sizeCm: number;
  /** Landed without letting the needle slip out of the green: sells for more. */
  perfect?: boolean;
  /** A rare golden one: worth GOLDEN_FACTOR times as much. */
  golden?: boolean;
}

export const SIZE_VARIATION = 0.2;
export const PERFECT_BONUS = 1.25;
export const GOLDEN_FACTOR = 5;
export const GOLDEN_CHANCE = 1 / 60;

export function rollSize(rng: Rng, avgCm: number): number {
  const factor = randRange(rng, 1 - SIZE_VARIATION, 1 + SIZE_VARIATION);
  return Math.round(avgCm * factor * 10) / 10;
}

export function rollCatch(rng: Rng, region: RegionId, opts: RollOptions = {}): CaughtFish {
  const species = rollSpecies(rng, region, opts);
  return { speciesId: species.id, sizeCm: rollSize(rng, species.avgSizeCm) };
}

export function sizeFactor(fish: CaughtFish): number {
  const sp = getSpecies(fish.speciesId);
  return sp ? fish.sizeCm / sp.avgSizeCm : 1;
}

/** Trophy size: about 1 catch in 8. */
export const GIANT_FACTOR = 1.15;
export const isGiant = (fish: CaughtFish): boolean => sizeFactor(fish) >= GIANT_FACTOR;

/** Sell price = base price × region × size × perfect × shop factor (sign, aquarium), rounded. */
export function priceFor(fish: CaughtFish, shopFactor = 1): number {
  const sp = getSpecies(fish.speciesId);
  if (!sp) return 0;
  return Math.round(sp.basePrice * getRegion(sp.region).priceMult * sizeFactor(fish) * (fish.perfect ? PERFECT_BONUS : 1) * (fish.golden ? GOLDEN_FACTOR : 1) * shopFactor);
}
