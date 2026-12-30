import { CUSTOMERS } from '../data/customers';
import { FISH, getSpecies } from '../data/fish';
import type { Metric } from '../data/goals';
import type { GameState } from './state';

export function metricValue(s: GameState, metric: Metric): number {
  switch (metric) {
    case 'species': return Object.keys(s.dex).filter((id) => getSpecies(id)?.rarity !== 'legendary').length;
    case 'legends': return FISH.filter((f) => f.rarity === 'legendary' && s.dex[f.id]).length;
    case 'kept': return Object.keys(s.aquarium).length;
    case 'golden': return Object.keys(s.golds).length;
    case 'treasures': return s.treasures.length;
    case 'regions': return (s.upgrades.boat ?? 0) + 1;
    case 'friends': return CUSTOMERS.filter((c) => (s.friends[c.id] ?? 0) > 0).length;
    default: return s.stats[metric];
  }
}
