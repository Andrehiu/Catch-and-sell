import type { Wish } from './wish';
import { DEFAULT_REGION, type RegionId } from '../data/regions';
import type { CaughtFish } from './fish';

export const SAVE_VERSION = 1;

export interface DexEntry {
  count: number;
  bestSizeCm: number;
}

export interface FishRequest {
  customer: string;
  speciesId: string;
  need: number;
  have: number;
  /** Bonus paid when the last fish is delivered, on top of the normal sales. */
  bonus: number;
}

export interface Stats {
  caught: number;
  sold: number;
  earned: number;
  perfect: number;
  requests: number;
  nightCaught: number;
  rareCaught: number;
}

/** The save. Fields from `aquarium` down were added in v1.0; older saves get defaults for them (see save.ts). */
export interface GameState {
  version: number;
  coins: number;
  cooler: CaughtFish[];
  dex: Record<string, DexEntry>;
  region: RegionId;
  /** Coins earned on the given local calendar day. */
  today: { date: string; coins: number };
  /** Upgrade id → owned tier (missing = 0). */
  upgrades: Record<string, number>;
  settings: Record<string, unknown>;
  /** Species kept in the aquarium → its size in cm. */
  aquarium: Record<string, number>;
  requests: FishRequest[];
  /** Seconds of play until the next request may arrive. */
  requestWait: number;
  /** Customer id → hearts. */
  friends: Record<string, number>;
  stats: Stats;
  goals: string[];
  /** Letters received, and the ones opened. */
  letters: string[];
  lettersRead: string[];
  /** Region → catches since its legend became possible (raises the chance until it is caught). */
  legendPity: Record<string, number>;
  /** Play time in seconds; drives day and night. */
  clock: number;
  /** Wall-clock ms of the last save, for sales while away. 0 = never. */
  lastSeen: number;
  /** One-time tips already shown. */
  tips: string[];
  /** Added in v1.1. Species id → golden ones caught. */
  golds: Record<string, number>;
  /** Added in v1.1. Species whose fish in the aquarium is a golden one. */
  goldTank: string[];
  /** Added in v1.1. Treasures found (src/data/treasures.ts). */
  treasures: string[];
  /** Added in v1.1. Perfect catches towards the next lucky shadow (0..3). */
  luck: number;
  /** Added in v1.2. What a regular hopes for right now, seconds of play until the next one asks, and wishes granted so far. */
  wish: Wish | null;
  wishWait: number;
  wishes: number;
  /** Added in v1.1. The fish that sells for double today. */
  special: { date: string; speciesId: string } | null;
}

export function localDateKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export const emptyStats = (): Stats => ({ caught: 0, sold: 0, earned: 0, perfect: 0, requests: 0, nightCaught: 0, rareCaught: 0 });

export function createDefaultState(now: Date = new Date()): GameState {
  return {
    version: SAVE_VERSION,
    coins: 0,
    cooler: [],
    dex: {},
    region: DEFAULT_REGION,
    today: { date: localDateKey(now), coins: 0 },
    upgrades: {},
    settings: {},
    aquarium: {},
    requests: [],
    requestWait: 40,
    friends: {},
    stats: emptyStats(),
    goals: [],
    letters: ['start'],
    lettersRead: [],
    legendPity: {},
    clock: 0,
    lastSeen: 0,
    tips: [],
    golds: {},
    goldTank: [],
    treasures: [],
    luck: 0,
    special: null,
    wish: null,
    wishWait: 60,
    wishes: 0,
  };
}
