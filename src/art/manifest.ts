/**
 * Art manifest: the only place that knows what things look like.
 * Everything visual is requested by id (`fish.arapaima`, `scene.coral_bay`, `ui.coin` …).
 * Fish, waters and boats are 3D toys from art/toy; the rest is baked from the SVG sources in art/ by `npm run art`.
 * To change style, replace the files, the sizes below and THEME; nothing else needs to know.
 */
import type Phaser from 'phaser';
import { CUSTOMERS } from '../data/customers';
import { FISH } from '../data/fish';
import type { RarityId } from '../data/rarities';
import { REGIONS } from '../data/regions';
import { TREASURES } from '../data/treasures';

const HEX = { dusk: 0x8f9bd8, rod: 0x8a5a38, rodLight: 0xd9a066,
  paper: 0xfaf3e6, paperDeep: 0xefe3cc, line: 0xd9c6a8, ink: 0x4a3b2e, accent: 0xb4583a, accentDeep: 0x94442b,
  off: 0xddd0ba, green: 0x8dba8a, greenDeep: 0x4f8a55, gold: 0xe2b75a, night: 0x1c2450, silhouette: 0x1f3c4c, moonlit: 0xb4d3e6, lucky: 0xff9fb8, glow: 0xffd978, rain: 0xd3d9e4, white: 0xffffff, slot: 0xe6d7bd,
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

interface ArtEntry { file: string; w: number; h: number; frame?: [number, number] }
const e = (file: string, w: number, h: number): ArtEntry => ({ file, w, h });
const UI: Record<string, [number, number]> = {
  angler_0: [260, 224], angler_1: [260, 224], angler_2: [260, 224], angler_3: [260, 224], angler_4: [260, 224], angler_5: [260, 224],
  bobber: [36, 48], coin: [48, 48], moon: [110, 110], sparkle: [32, 32], bubble: [24, 24], heart: [32, 32],
  boat_skiff: [200, 120], boat_riverboat: [200, 120], boat_icebreaker: [200, 120], boat_cruiser: [200, 120], boat_submersible: [200, 120],
  up_rod: [96, 96], up_bait: [96, 96], up_cooler: [96, 96], up_counter: [96, 96], up_sign: [96, 96], letter: [96, 96], trophy: [96, 96], gift_mei: [100, 100], gift_tomas: [100, 120], gift_pip: [100, 80], gift_ingrid: [70, 120], gift_oba: [110, 80], gift_cat: [130, 70], chest: [100, 100],
};
const ICONS = ['fish', 'shop', 'upgrades', 'aquarium', 'logbook', 'gear', 'map', 'sun', 'moon', 'lock', 'check'];

export const fishArt = (speciesId: string) => `fish.${speciesId}`;
export const fishSmallArt = (speciesId: string) => `fish_s.${speciesId}`;
/** Eight frames of it swimming, facing left. */
export const swimArt = (speciesId: string) => `swim.${speciesId}`;
export const SWIM_FRAMES = 8;
/** From the middle of a swimming picture to the mouth, as a part of its width. */
export const MOUTH = { x: 0.33, y: 0.02 };
/** The plants in front: frame 0 on the left, frame 1 on the right. */
export const frontArt = (region: string) => `front.${region}`;
export const sceneArt = (id: string) => `scene.${id}`;
export const thumbArt = (id: string) => `thumb.${id}`;
export const giftArt = (customer: string) => `ui.gift_${customer}`;
export const treasureArt = (id: string) => `ui.tr_${id}`;
export const customerArt = (id: string) => `ui.cust_${id}`;
/** Pictures of the boats you can buy, by tier (tier 0 is the rowboat you start with). */
export const boatArt = (tier: number) => ['ui.angler_0', 'ui.boat_skiff', 'ui.boat_riverboat', 'ui.boat_icebreaker', 'ui.boat_cruiser', 'ui.boat_submersible'][tier];

/** The player aboard that boat, for the fishing screen. */
export const anglerArt = (tier: number) => `ui.angler_${tier}`;

/** Multiplied over a picture to turn a fish golden. */
export const GOLD_TINT = 0xffd35c;

/** id → file and logical size (the size in game pixels at scale 1). */
export const ART: Record<string, ArtEntry> = {
  ...Object.fromEntries(FISH.flatMap((f) => [[fishArt(f.id), e(`fish_${f.id}`, 320, 180)], [fishSmallArt(f.id), e(`fish_${f.id}_s`, 320, 180)], [swimArt(f.id), { ...e(`swim_${f.id}`, 320, 180), frame: [288, 162] }]])),
  ...Object.fromEntries([...REGIONS.map((r) => r.id as string), 'shop', 'aquarium'].flatMap((id) => [[sceneArt(id), e(`scene_${id}`, 390, 844)], [thumbArt(id), e(`thumb_${id}`, 390, 844)]])),
  ...Object.fromEntries(REGIONS.map((r) => [frontArt(r.id), { ...e(`front_${r.id}`, 60, 240), frame: [120, 480] }])),
  ...Object.fromEntries(CUSTOMERS.map((c) => [customerArt(c.id), e(`cust_${c.id}`, 110, 170)])),
  ...Object.fromEntries(Object.entries(UI).map(([id, [w, h]]) => [`ui.${id}`, e(id, w, h)])),
  ...Object.fromEntries(TREASURES.map((t) => [treasureArt(t.id), e(`tr_${t.id}`, 100, 100)])),
  ...Object.fromEntries(ICONS.map((id) => [`ui.ic_${id}`, e(`ic_${id}`, 48, 48)])),
};

/** What every fishing scene shares: where the moon goes at night, the water's surface, and the picture of the boat with the rod hand in it. */
export const SCENE = { moon: [220, 142], surface: 315, boat: { x: 130, y: 228 }, hand: { x: 46, y: 39 }, front: 370 } as const;

/** The big pictures of one water: its scene, its plants and its swimming fish. Only the water you are in is kept in memory. */
const waterArt = (region: string): string[] => [sceneArt(region), frontArt(region), ...FISH.filter((f) => f.region === region).map((f) => swimArt(f.id))];
const hasWater = (textures: Phaser.Textures.TextureManager, region: string): boolean => waterArt(region).every((id) => textures.exists(id));
/** The waters in memory now. */
export const watersLoaded = (textures: Phaser.Textures.TextureManager): string[] => REGIONS.map((r) => r.id as string).filter((r) => textures.exists(sceneArt(r)));

let nextTry = 0;
/** True once this water's pictures are there. Until then it fetches them, so call it again. */
export function readyWater(scene: Phaser.Scene, region: string): boolean {
  if (hasWater(scene.textures, region)) { nextTry = 0; return true; }
  if (!scene.load.isLoading() && performance.now() > nextTry) {
    nextTry = performance.now() + 1500; // no hurry while the connection is down
    scene.load.maxRetries = 3;
    queue(scene.load, waterArt(region));
    scene.load.start();
  }
  return false;
}
/** Free the other waters' memory. Nothing on screen may still use them. */
export function dropOtherWaters(textures: Phaser.Textures.TextureManager, region: string): void {
  for (const { id: r } of REGIONS) if (r !== region) for (const id of waterArt(r)) if (textures.exists(id)) textures.remove(id);
}

/** Everything the game needs to start in this water. */
export function preloadArt(load: Phaser.Loader.LoaderPlugin, region: string): void { queue(load, missingArt(load.textureManager, region)); }

function queue(load: Phaser.Loader.LoaderPlugin, ids: string[]): void {
  for (const id of ids) {
    if (load.textureManager.exists(id)) continue;
    const url = `art/${ART[id].file}.webp`, f = ART[id].frame;
    if (f) load.spritesheet(id, url, { frameWidth: f[0], frameHeight: f[1] });
    else load.image(id, url);
  }
}
/** Pictures that are not loaded (yet, or because the connection dropped). */
export function missingArt(textures: Phaser.Textures.TextureManager, region: string): string[] {
  const later = new Set(REGIONS.filter((r) => r.id !== region).flatMap((r) => waterArt(r.id)));
  return Object.keys(ART).filter((id) => !later.has(id) && !textures.exists(id));
}

/** Add a picture at logical width `width` (default: its natural logical size), whatever its real pixel size. */
export function art(scene: Phaser.Scene, id: string, x: number, y: number, width?: number): Phaser.GameObjects.Image {
  const img = scene.add.image(x, y, id);
  return setArt(img, id, width);
}

export function setArt(img: Phaser.GameObjects.Image, id: string, width = ART[id].w): Phaser.GameObjects.Image {
  return img.setTexture(id, 0).setScale(width / img.width);
}
