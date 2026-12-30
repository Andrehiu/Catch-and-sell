import type { RarityId } from './rarities';
import type { RegionId } from './regions';

/** How a hooked fish behaves in the reel mini-game (numbers: FIGHT in src/game/fishing.ts). */
export type FightStyle = 'steady' | 'darter' | 'heavy' | 'glider';

export interface FishSpecies {
  id: string;
  name: string;
  region: RegionId;
  rarity: RarityId;
  /** Average length in cm; each catch is ±20%. */
  avgSizeCm: number;
  /** Price at average size before the region's priceMult. base × 0.8 .. base × 1.2 stays inside the rarity's price range. */
  basePrice: number;
  /** Bites only at this time of day; missing = any time. */
  when?: 'day' | 'night';
  fight: FightStyle;
  /** Logbook text. True for real fish; the six legendary fish are made up. */
  fact: string;
}

export const FISH: readonly FishSpecies[] = [
  { id: 'yellowstripe_scad', name: 'Yellowstripe Scad', region: 'coral_bay', rarity: 'common', avgSizeCm: 20, basePrice: 10, fight: 'steady', fact: 'Swims in big silver schools close to the shore.' },
  { id: 'indian_mackerel', name: 'Indian Mackerel', region: 'coral_bay', rarity: 'common', avgSizeCm: 25, basePrice: 13, when: 'day', fight: 'darter', fact: 'Feeds with its mouth wide open, straining plankton from the water.' },
  { id: 'mangrove_jack', name: 'Mangrove Jack', region: 'coral_bay', rarity: 'uncommon', avgSizeCm: 50, basePrice: 40, fight: 'heavy', fact: 'Young ones grow up among mangrove roots, then move out to the reef.' },
  { id: 'giant_trevally', name: 'Giant Trevally', region: 'coral_bay', rarity: 'rare', avgSizeCm: 90, basePrice: 150, fight: 'heavy', fact: 'Has been filmed leaping out of the water to catch seabirds.' },
  { id: 'sailfish', name: 'Sailfish', region: 'coral_bay', rarity: 'epic', avgSizeCm: 230, basePrice: 450, when: 'day', fight: 'darter', fact: 'One of the fastest fish in the sea. Its tall sail folds away when it sprints.' },
  { id: 'old_lantern', name: 'Old Lantern', region: 'coral_bay', rarity: 'legendary', avgSizeCm: 120, basePrice: 1500, when: 'night', fight: 'glider', fact: 'A golden fish that lights the bay on calm nights. Boats once steered home by it.' },
  { id: 'atlantic_mackerel', name: 'Atlantic Mackerel', region: 'north_atlantic', rarity: 'common', avgSizeCm: 35, basePrice: 12, fight: 'darter', fact: 'Has no swim bladder, so it must keep swimming or it sinks.' },
  { id: 'atlantic_herring', name: 'Atlantic Herring', region: 'north_atlantic', rarity: 'common', avgSizeCm: 28, basePrice: 14, when: 'night', fight: 'steady', fact: 'Its schools can hold millions of fish. They rise toward the surface at night.' },
  { id: 'atlantic_cod', name: 'Atlantic Cod', region: 'north_atlantic', rarity: 'uncommon', avgSizeCm: 80, basePrice: 48, fight: 'heavy', fact: 'The whisker on its chin helps it find food on the seabed.' },
  { id: 'atlantic_salmon', name: 'Atlantic Salmon', region: 'north_atlantic', rarity: 'rare', avgSizeCm: 75, basePrice: 130, fight: 'darter', fact: 'Hatches in a river, grows up at sea, then returns to its home river to spawn.' },
  { id: 'swordfish', name: 'Swordfish', region: 'north_atlantic', rarity: 'epic', avgSizeCm: 250, basePrice: 480, when: 'night', fight: 'heavy', fact: 'Warms its eyes and brain so it can hunt in cold, deep water.' },
  { id: 'foghorn_cod', name: 'The Foghorn Cod', region: 'north_atlantic', rarity: 'legendary', avgSizeCm: 180, basePrice: 1500, fight: 'heavy', fact: 'A bearded giant that hums in thick fog. The lighthouse keeper hums back.' },
  { id: 'red_bellied_piranha', name: 'Red-bellied Piranha', region: 'amazon_river', rarity: 'common', avgSizeCm: 25, basePrice: 13, fight: 'darter', fact: 'Shyer than its reputation. It gathers in groups mostly for safety.' },
  { id: 'armored_catfish', name: 'Armored Catfish', region: 'amazon_river', rarity: 'common', avgSizeCm: 30, basePrice: 15, when: 'night', fight: 'steady', fact: 'Wears rows of bony plates instead of scales.' },
  { id: 'peacock_bass', name: 'Peacock Bass', region: 'amazon_river', rarity: 'uncommon', avgSizeCm: 55, basePrice: 46, when: 'day', fight: 'darter', fact: 'Named for the spot on its tail that looks like an eye.' },
  { id: 'silver_arowana', name: 'Silver Arowana', region: 'amazon_river', rarity: 'rare', avgSizeCm: 85, basePrice: 140, fight: 'glider', fact: 'Leaps out of the water to snatch insects from branches.' },
  { id: 'arapaima', name: 'Arapaima', region: 'amazon_river', rarity: 'epic', avgSizeCm: 200, basePrice: 475, fight: 'heavy', fact: 'Breathes air. It has to come up for a gulp every few minutes.' },
  { id: 'sun_discus', name: 'The Sun Discus', region: 'amazon_river', rarity: 'legendary', avgSizeCm: 60, basePrice: 1550, when: 'day', fight: 'glider', fact: 'They say it rose from the river one morning and the sun copied its shape.' },
  { id: 'polar_cod', name: 'Polar Cod', region: 'frozen_fjord', rarity: 'common', avgSizeCm: 22, basePrice: 12, fight: 'steady', fact: 'Natural antifreeze in its blood keeps it from icing up.' },
  { id: 'capelin', name: 'Capelin', region: 'frozen_fjord', rarity: 'common', avgSizeCm: 16, basePrice: 14, when: 'day', fight: 'darter', fact: 'Rides the waves onto beaches to lay its eggs.' },
  { id: 'redfish', name: 'Redfish', region: 'frozen_fjord', rarity: 'uncommon', avgSizeCm: 40, basePrice: 47, fight: 'heavy', fact: 'Gives birth to live young instead of laying eggs.' },
  { id: 'arctic_char', name: 'Arctic Char', region: 'frozen_fjord', rarity: 'rare', avgSizeCm: 60, basePrice: 145, fight: 'darter', fact: 'Lives farther north than any other freshwater fish.' },
  { id: 'greenland_halibut', name: 'Greenland Halibut', region: 'frozen_fjord', rarity: 'epic', avgSizeCm: 90, basePrice: 460, when: 'night', fight: 'heavy', fact: 'A flatfish whose left eye stopped halfway, on the edge of its head.' },
  { id: 'aurora_king', name: 'The Aurora King', region: 'frozen_fjord', rarity: 'legendary', avgSizeCm: 140, basePrice: 1600, when: 'night', fight: 'glider', fact: 'When it turns under the ice, the sky above turns green and violet.' },
  { id: 'japanese_sardine', name: 'Japanese Sardine', region: 'sakura_coast', rarity: 'common', avgSizeCm: 20, basePrice: 12, fight: 'steady', fact: 'Schools swirl into a tight ball to confuse hunters.' },
  { id: 'horse_mackerel', name: 'Horse Mackerel', region: 'sakura_coast', rarity: 'common', avgSizeCm: 28, basePrice: 15, fight: 'darter', fact: 'Called aji in Japan, where it is an everyday favourite.' },
  { id: 'red_sea_bream', name: 'Red Sea Bream', region: 'sakura_coast', rarity: 'uncommon', avgSizeCm: 60, basePrice: 49, when: 'day', fight: 'steady', fact: 'Called tai in Japan, and served to celebrate happy occasions.' },
  { id: 'yellowtail', name: 'Yellowtail', region: 'sakura_coast', rarity: 'rare', avgSizeCm: 85, basePrice: 140, fight: 'heavy', fact: 'Its Japanese name changes as it grows. The biggest are called buri.' },
  { id: 'tiger_puffer', name: 'Tiger Puffer', region: 'sakura_coast', rarity: 'epic', avgSizeCm: 50, basePrice: 470, when: 'night', fight: 'glider', fact: 'Gulps water to puff itself up. In Japan only trained, licensed cooks prepare it.' },
  { id: 'blossom_koi', name: 'The Blossom Koi', region: 'sakura_coast', rarity: 'legendary', avgSizeCm: 100, basePrice: 1600, when: 'day', fight: 'glider', fact: 'Where it swims, petals fall, even in the middle of winter.' },
  { id: 'lanternfish', name: 'Lanternfish', region: 'midnight_trench', rarity: 'common', avgSizeCm: 10, basePrice: 13, fight: 'steady', fact: 'Rises hundreds of metres every night to feed, and sinks again by morning.' },
  { id: 'hatchetfish', name: 'Hatchetfish', region: 'midnight_trench', rarity: 'common', avgSizeCm: 8, basePrice: 15, fight: 'glider', fact: 'Lights on its belly hide its shadow from hunters below.' },
  { id: 'viperfish', name: 'Viperfish', region: 'midnight_trench', rarity: 'uncommon', avgSizeCm: 30, basePrice: 48, fight: 'darter', fact: 'Its fangs are too long to fit inside its mouth.' },
  { id: 'anglerfish', name: 'Anglerfish', region: 'midnight_trench', rarity: 'rare', avgSizeCm: 60, basePrice: 145, fight: 'heavy', fact: 'Only the females carry the glowing lure.' },
  { id: 'oarfish', name: 'Oarfish', region: 'midnight_trench', rarity: 'epic', avgSizeCm: 500, basePrice: 480, fight: 'glider', fact: 'The longest bony fish in the world. Old sailors called it a sea serpent.' },
  { id: 'star_swallower', name: 'The Star Swallower', region: 'midnight_trench', rarity: 'legendary', avgSizeCm: 300, basePrice: 1650, fight: 'heavy', fact: 'It ate one falling star too many, and now it carries a small night sky.' },
];

const BY_ID = new Map(FISH.map((f) => [f.id, f]));

export function getSpecies(id: string): FishSpecies | undefined {
  return BY_ID.get(id);
}

export function speciesInRegion(region: RegionId): FishSpecies[] {
  return FISH.filter((f) => f.region === region);
}

export function legendOf(region: RegionId): FishSpecies {
  return FISH.find((f) => f.region === region && f.rarity === 'legendary')!;
}
