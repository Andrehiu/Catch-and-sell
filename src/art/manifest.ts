/**
 * Art manifest: the only place that knows what things look like.
 * Everything visual is requested by id (`fish.arapaima`, `scene.coral_bay`, `ui.coin` …).
 * Style D (painted storybook): the pictures are baked from the SVG sources in art/ by `npm run art`.
 * To change style, replace the files, the sizes below and THEME; nothing else needs to know.
 */
import type Phaser from 'phaser';
import { CUSTOMERS } from '../data/customers';
import { FISH } from '../data/fish';
import type { RarityId } from '../data/rarities';
import { REGIONS } from '../data/regions';
import { TREASURES } from '../data/treasures';

const HEX = {
  paper: 0xfaf3e6, paperDeep: 0xefe3cc, line: 0xd9c6a8, ink: 0x4a3b2e, accent: 0xb4583a, accentDeep: 0x94442b,
  off: 0xddd0ba, green: 0x8dba8a, greenDeep: 0x4f8a55, gold: 0xe2b75a, night: 0x1c2450, silhouette: 0x274652, moonlit: 0xb4d3e6, lucky: 0xff9fb8, glow: 0xffd978, rain: 0xd3d9e4, white: 0xffffff, slot: 0xe6d7bd,
} as const;

export const THEME = {
  /** Fonts that phones already have, so nothing is downloaded. */
  title: '"Iowan Old Style", "Palatino Nova", Palatino, Georgia, "Noto Serif", serif',
  body: 'ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  ink: '#4A3B2E',
  soft: '#735F4C',
  paper: '#FFF8EE',
  accent: '#A34A2E',
  good: '#3C7343',
  hex: HEX,
} as const;

/** Dark enough to read on paper (4.5:1 or better). Rarity is always written out too, never colour alone. */
export const RARITY_COLOR: Record<RarityId, string> = {
  common: '#5F6B70', uncommon: '#3C7343', rare: '#2B6595', epic: '#6A3F8F', legendary: '#8A5A0B',
};
/** Paler tints for card backgrounds. */
export const RARITY_TINT: Record<RarityId, number> = {
  common: 0xece7dc, uncommon: 0xdfead6, rare: 0xd8e6ef, epic: 0xe6dcf0, legendary: 0xf8e6b4,
};

interface ArtEntry { file: string; w: number; h: number }
const e = (file: string, w: number, h: number): ArtEntry => ({ file, w, h });
const UI: Record<string, [number, number]> = {
  angler: [240, 190], angler_1: [240, 190], angler_2: [240, 190], angler_3: [240, 190], angler_4: [240, 190], angler_5: [240, 190],
  bobber: [36, 48], coin: [48, 48], moon: [110, 110], sparkle: [32, 32], bubble: [24, 24], heart: [32, 32],
  boat_skiff: [200, 120], boat_riverboat: [200, 120], boat_icebreaker: [200, 120], boat_cruiser: [200, 120], boat_submersible: [200, 120],
  up_rod: [96, 96], up_bait: [96, 96], up_cooler: [96, 96], up_counter: [96, 96], up_sign: [96, 96], letter: [96, 96], trophy: [96, 96], gift_mei: [100, 100], gift_tomas: [100, 120], gift_pip: [100, 80], gift_ingrid: [70, 120], gift_oba: [110, 80], gift_cat: [130, 70], chest: [100, 100],
};
const ICONS = ['fish', 'shop', 'upgrades', 'aquarium', 'logbook', 'gear', 'map', 'sun', 'moon', 'lock', 'check'];

export const fishArt = (speciesId: string) => `fish.${speciesId}`;
export const fishSmallArt = (speciesId: string) => `fish_s.${speciesId}`;
export const sceneArt = (id: string) => `scene.${id}`;
export const thumbArt = (id: string) => `thumb.${id}`;
export const giftArt = (customer: string) => `ui.gift_${customer}`;
export const treasureArt = (id: string) => `ui.tr_${id}`;
export const customerArt = (id: string) => `ui.cust_${id}`;
/** Pictures of the boats you can buy, by tier (tier 0 is the rowboat you start with). */
export const boatArt = (tier: number) => ['ui.angler', 'ui.boat_skiff', 'ui.boat_riverboat', 'ui.boat_icebreaker', 'ui.boat_cruiser', 'ui.boat_submersible'][tier];

/** The player aboard that boat, for the fishing screen. */
export const anglerArt = (tier: number) => (tier ? `ui.angler_${tier}` : 'ui.angler');

/** Multiplied over a picture to turn a fish golden. */
export const GOLD_TINT = 0xffd35c;

/** id → file and logical size (the size in game pixels at scale 1). */
export const ART: Record<string, ArtEntry> = {
  ...Object.fromEntries(FISH.flatMap((f) => [[fishArt(f.id), e(`fish_${f.id}`, 320, 180)], [fishSmallArt(f.id), e(`fish_${f.id}_s`, 320, 180)]])),
  ...Object.fromEntries([...REGIONS.map((r) => r.id as string), 'shop', 'aquarium'].flatMap((id) => [[sceneArt(id), e(`scene_${id}`, 390, 844)], [thumbArt(id), e(`thumb_${id}`, 390, 844)]])),
  ...Object.fromEntries(CUSTOMERS.map((c) => [customerArt(c.id), e(`cust_${c.id}`, 110, 170)])),
  ...Object.fromEntries(Object.entries(UI).map(([id, [w, h]]) => [`ui.${id}`, e(id, w, h)])),
  ...Object.fromEntries(TREASURES.map((t) => [treasureArt(t.id), e(`tr_${t.id}`, 100, 100)])),
  ...Object.fromEntries(ICONS.map((id) => [`ui.ic_${id}`, e(`ic_${id}`, 48, 48)])),
};

/** Where each scene's painted sun is; the moon covers it at night. */
const SUN: Record<string, readonly [number, number]> = { coral_bay: [292, 236], north_atlantic: [96, 226], amazon_river: [200, 214], sakura_coast: [86, 214] };
export const moonSpot = (region: string): readonly [number, number] => SUN[region] ?? [300, 200];
/** Where the rod hand is on every angler picture, from its centre, at scale 1. */
export const ANGLER_HAND = { x: 74, y: -25 };

export function preloadArt(load: Phaser.Loader.LoaderPlugin): void {
  for (const id of missingArt(load.textureManager)) load.image(id, `art/${ART[id].file}.webp`);
}
/** Pictures that are not loaded (yet, or because the connection dropped). */
export const missingArt = (textures: Phaser.Textures.TextureManager): string[] => Object.keys(ART).filter((id) => !textures.exists(id));

/** Add a picture at logical width `width` (default: its natural logical size), whatever its real pixel size. */
export function art(scene: Phaser.Scene, id: string, x: number, y: number, width?: number): Phaser.GameObjects.Image {
  const img = scene.add.image(x, y, id);
  return setArt(img, id, width);
}

export function setArt(img: Phaser.GameObjects.Image, id: string, width = ART[id].w): Phaser.GameObjects.Image {
  return img.setTexture(id).setScale(width / img.width);
}
