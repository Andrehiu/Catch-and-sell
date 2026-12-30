export type RegionId = 'coral_bay' | 'north_atlantic' | 'amazon_river' | 'frozen_fjord' | 'sakura_coast' | 'midnight_trench';

export interface RegionDef {
  id: RegionId;
  name: string;
  subtitle: string;
  /** Sell prices here are the rarity's base price times this. */
  priceMult: number;
  /** Always night (deep water): day and night make no difference to its fish. */
  dark?: boolean;
}

/** In the order boats reach them: boat tier n opens REGIONS[0..n]. */
export const REGIONS: readonly RegionDef[] = [
  { id: 'coral_bay', name: 'Coral Bay', subtitle: 'Southeast Asia', priceMult: 1 },
  { id: 'north_atlantic', name: 'North Atlantic', subtitle: 'Atlantic Ocean', priceMult: 1.8 },
  { id: 'amazon_river', name: 'Amazon River', subtitle: 'South America', priceMult: 3 },
  { id: 'frozen_fjord', name: 'Frozen Fjord', subtitle: 'Arctic Ocean', priceMult: 5 },
  { id: 'sakura_coast', name: 'Sakura Coast', subtitle: 'Japan', priceMult: 8 },
  { id: 'midnight_trench', name: 'Midnight Trench', subtitle: 'Deep Pacific', priceMult: 12, dark: true },
];

export const DEFAULT_REGION: RegionId = 'coral_bay';

export function isRegionId(v: unknown): v is RegionId {
  return REGIONS.some((r) => r.id === v);
}

export function getRegion(id: RegionId): RegionDef {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}
