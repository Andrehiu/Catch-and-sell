/** Everything coins can buy. Tier 0 is what you start with; the arrays list the effect at each tier. */
export type UpgradeId = 'boat' | 'rod' | 'bait' | 'cooler' | 'counter' | 'sign';

export interface UpgradeTier {
  name: string;
  cost: number;
  value: number;
  /** One plain sentence: what the player gets at this tier. */
  effect: string;
}

export interface UpgradeDef {
  id: UpgradeId;
  title: string;
  tiers: readonly UpgradeTier[];
}

const t = (name: string, cost: number, value: number, effect: string): UpgradeTier => ({ name, cost, value, effect });

export const UPGRADES: readonly UpgradeDef[] = [
  {
    id: 'boat', title: 'Boat', tiers: [ // value = highest region index it reaches
      t('Rowboat', 0, 0, 'Reaches Coral Bay'),
      t('Skiff', 1500, 1, 'Opens the North Atlantic'),
      t('Riverboat', 9500, 2, 'Opens the Amazon River'),
      t('Icebreaker', 34000, 3, 'Opens the Frozen Fjord'),
      t('Cruiser', 90000, 4, 'Opens the Sakura Coast'),
      t('Submersible', 210000, 5, 'Opens the Midnight Trench'),
    ],
  },
  {
    id: 'rod', title: 'Rod', tiers: [ // value = luck; the wider green zone is in ROD_ZONE
      t('Bamboo rod', 0, 1, 'A good first rod'),
      t('Fiberglass rod', 350, 1.25, 'Rarer fish, a wider green zone'),
      t('Carbon rod', 5000, 1.55, 'Rarer fish, a wider green zone'),
      t('Master rod', 26000, 1.9, 'Rarer fish, a wider green zone'),
      t('Legend rod', 120000, 2.4, 'Better odds of rare fish, widest green zone'),
    ],
  },
  {
    id: 'bait', title: 'Bait', tiers: [ // value = bite wait factor
      t('Breadcrumbs', 0, 1, 'Fish bite in 2 to 6 seconds'),
      t('Worms', 120, 0.82, 'Bites come 18% sooner'),
      t('Shrimp', 3500, 0.66, 'Bites come 34% sooner'),
      t('Secret mix', 15000, 0.52, 'Bites come 48% sooner'),
      t("Grandma's recipe", 80000, 0.4, 'Bites come 60% sooner'),
    ],
  },
  {
    id: 'cooler', title: 'Cooler', tiers: [
      t('Small cooler', 0, 10, 'Holds 10 fish'),
      t('Big cooler', 300, 15, 'Holds 15 fish'),
      t('Ice chest', 5000, 20, 'Holds 20 fish'),
      t('Cold room', 18000, 30, 'Holds 30 fish'),
    ],
  },
  {
    id: 'counter', title: 'Counter', tiers: [ // value = seconds per sale
      t('Wooden counter', 0, 20, 'Sells a fish every 20 seconds'),
      t('Counter bell', 200, 15, 'Sells a fish every 15 seconds'),
      t('Second till', 4000, 11, 'Sells a fish every 11 seconds'),
      t('Helping hand', 16000, 8, 'Sells a fish every 8 seconds'),
      t('Express lane', 85000, 5, 'Sells a fish every 5 seconds'),
    ],
  },
  {
    id: 'sign', title: 'Shop sign', tiers: [ // value = price factor
      t('Chalkboard', 0, 1, 'Normal prices'),
      t('Painted sign', 600, 1.1, 'Every fish sells for 10% more'),
      t('Lantern sign', 6500, 1.2, 'Every fish sells for 20% more'),
      t('Carved whale', 32000, 1.35, 'Every fish sells for 35% more'),
      t('Harbour landmark', 130000, 1.5, 'Every fish sells for 50% more'),
    ],
  },
];

/** Green zone width factor per rod tier. */
export const ROD_ZONE = [1, 1.05, 1.1, 1.15, 1.2];

/** Each species kept in the aquarium raises every price by this much. */
export const AQUARIUM_BONUS = 0.01;

export function getUpgrade(id: UpgradeId): UpgradeDef {
  return UPGRADES.find((u) => u.id === id)!;
}
