import { getSpecies } from '../data/fish';
import { CUSTOMERS } from '../data/customers';
import { getTreasure } from '../data/treasures';
import { DEFAULT_REGION, isRegionId, type RegionId } from '../data/regions';
import type { CaughtFish } from './fish';
import { parseWish } from './wish';
import { SAVE_VERSION, createDefaultState, type DexEntry, type FishRequest, type GameState, type Stats } from './state';

export const SAVE_KEY = 'catchandsell.save.v1';
/** Untouched copy of a save from before v1.0, written once, so the update can be undone. */
export const BACKUP_KEY = 'catchandsell.save.v1.before-1.0';
/** A second copy of every v1.0+ save. An older version doesn't know the newer fields and drops them; this copy brings them back after a rollback. */
export const COPY_KEY = 'catchandsell.save.v1.copy';
/** A save this version can't read (cut off, or from a newer version), kept instead of overwritten. */
export const UNREADABLE_KEY = 'catchandsell.save.v1.unreadable';
const COOLER_LIMIT = 100;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const count = (v: unknown): number => (isNum(v) && v > 0 ? Math.floor(v) : 0);
const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
/** A string → positive number map; anything else in it is dropped. */
const numbers = (v: unknown, whole = true): Record<string, number> =>
  isObj(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, number] => isNum(e[1]) && e[1] > 0).map(([k, n]) => [k, whole ? Math.floor(n) : n])) : {};

export function serializeState(state: GameState): string {
  return JSON.stringify(state);
}

/** Parse a save string. Any problem → a fresh default state (never throws). */
export function parseSave(raw: string | null, now: Date = new Date()): GameState {
  const fresh = createDefaultState(now);
  if (!raw) return fresh;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return fresh;
  }
  if (!isObj(data) || data.version !== SAVE_VERSION) return fresh;

  const cooler: CaughtFish[] = [];
  if (Array.isArray(data.cooler)) {
    for (const f of data.cooler) {
      if (isObj(f) && typeof f.speciesId === 'string' && getSpecies(f.speciesId) && isNum(f.sizeCm) && f.sizeCm > 0) {
        if (cooler.length < COOLER_LIMIT) cooler.push({ speciesId: f.speciesId, sizeCm: f.sizeCm, ...(f.perfect === true ? { perfect: true } : {}), ...(f.golden === true ? { golden: true } : {}) });
      }
    }
  }

  const dex: Record<string, DexEntry> = {};
  if (isObj(data.dex)) {
    for (const [id, e] of Object.entries(data.dex)) {
      if (getSpecies(id) && isObj(e) && isNum(e.count) && e.count > 0 && isNum(e.bestSizeCm)) {
        dex[id] = { count: Math.floor(e.count), bestSizeCm: e.bestSizeCm };
      }
    }
  }

  const today = isObj(data.today) && typeof data.today.date === 'string' && isNum(data.today.coins)
    ? { date: data.today.date, coins: Math.max(0, Math.floor(data.today.coins)) }
    : fresh.today;

  const requests: FishRequest[] = [];
  if (Array.isArray(data.requests)) {
    for (const r of data.requests) {
      if (isObj(r) && typeof r.speciesId === 'string' && getSpecies(r.speciesId) && CUSTOMERS.some((c) => c.id === r.customer)
        && isNum(r.need) && r.need > 0 && isNum(r.have) && isNum(r.bonus) && r.bonus >= 0 && requests.length < 3) {
        requests.push({ customer: r.customer as string, speciesId: r.speciesId, need: r.need, have: Math.max(0, r.have), bonus: r.bonus });
      }
    }
  }
  const stats: Stats = { ...fresh.stats };
  if (isObj(data.stats)) for (const k of Object.keys(stats) as Array<keyof Stats>) stats[k] = count(data.stats[k]);
  else for (const [id, e] of Object.entries(dex)) { // a save from before v1.0: rebuild what the logbook can tell
    stats.caught += e.count;
    if (['rare', 'epic', 'legendary'].includes(getSpecies(id)!.rarity)) stats.rareCaught += e.count;
  }

  return {
    ...data, // fields from a newer version survive a rollback to this one
    version: SAVE_VERSION,
    coins: isNum(data.coins) && data.coins >= 0 ? Math.floor(data.coins) : 0,
    cooler,
    dex,
    region: isRegionId(data.region) ? data.region : fresh.region,
    today,
    upgrades: numbers(data.upgrades),
    settings: isObj(data.settings) ? data.settings : {},
    aquarium: Object.fromEntries(Object.entries(numbers(data.aquarium, false)).filter(([id]) => getSpecies(id))),
    requests,
    requestWait: isNum(data.requestWait) ? data.requestWait : fresh.requestWait,
    friends: numbers(data.friends),
    stats,
    goals: strings(data.goals),
    letters: [...new Set(['start', ...strings(data.letters)])],
    lettersRead: strings(data.lettersRead),
    legendPity: numbers(data.legendPity),
    clock: isNum(data.clock) && data.clock >= 0 ? data.clock : 0,
    lastSeen: isNum(data.lastSeen) && data.lastSeen > 0 ? data.lastSeen : 0,
    tips: strings(data.tips),
    golds: Object.fromEntries(Object.entries(numbers(data.golds)).filter(([id]) => getSpecies(id))),
    goldTank: strings(data.goldTank).filter((id) => isObj(data.aquarium) && isNum(data.aquarium[id])),
    treasures: strings(data.treasures).filter((id) => getTreasure(id)),
    wish: parseWish(data.wish),
    wishWait: isNum(data.wishWait) ? Math.min(90, data.wishWait) : fresh.wishWait,
    wishes: count(data.wishes),
    luck: Math.min(3, count(data.luck)),
    special: isObj(data.special) && typeof data.special.date === 'string' && typeof data.special.speciesId === 'string' && getSpecies(data.special.speciesId) ? { date: data.special.date, speciesId: data.special.speciesId } : null,
  };
}

function readable(raw: string | null): raw is string {
  if (!raw) return false;
  try {
    const d: unknown = JSON.parse(raw);
    return isObj(d) && d.version === SAVE_VERSION;
  } catch {
    return false;
  }
}
const isV1 = (raw: string): boolean => raw.includes('"lastSeen"');

export function loadState(storage: StorageLike | null, now: Date = new Date()): GameState {
  try {
    const raw = storage?.getItem(SAVE_KEY) ?? null, copy = storage?.getItem(COPY_KEY) ?? null;
    if (!raw) return createDefaultState(now);
    if (!readable(raw)) {
      keepOnce(storage!, UNREADABLE_KEY, raw);
      return parseSave(copy, now);
    }
    if (isV1(raw)) return withExtras(parseSave(raw, now), raw, storage!);
    const old = parseSave(raw, now);
    if (!readable(copy)) {
      keepOnce(storage!, BACKUP_KEY, raw);
      return old;
    }
    // Back from an older version, which dropped what it didn't know: take the better of the two.
    const full = parseSave(copy, now), dex = { ...full.dex };
    for (const [id, e] of Object.entries(old.dex)) dex[id] = { count: Math.max(e.count, dex[id]?.count ?? 0), bestSizeCm: Math.max(e.bestSizeCm, dex[id]?.bestSizeCm ?? 0) };
    return { ...full, dex, coins: Math.max(full.coins, old.coins), cooler: old.cooler.length > full.cooler.length ? old.cooler : full.cooler };
  } catch {
    return createDefaultState(now);
  }
}

/** v1.0 drops the fields v1.1 added, so they also live under their own key and come back after a rollback. */
export const EXTRAS_KEY = 'catchandsell.save.v1.extras';
function withExtras(state: GameState, raw: string, storage: StorageLike): GameState {
  if (raw.includes('"golds"')) return state;
  const extras = storage.getItem(EXTRAS_KEY);
  if (!extras) return state;
  try {
    const { caught, ...more } = JSON.parse(extras) as Record<string, unknown>;
    if (state.stats.caught < count(caught)) return state; // started over in the older version
    return parseSave(JSON.stringify({ ...state, ...more }));
  } catch {
    return state;
  }
}

function keepOnce(storage: StorageLike, key: string, raw: string): void {
  try {
    if (!storage.getItem(key)) storage.setItem(key, raw);
  } catch {
    /* storage full or blocked: play on */
  }
}

/** Where the saved game is, without loading it: only to choose which pictures to fetch first. */
export function savedRegion(storage: () => StorageLike): RegionId {
  try {
    const r = (JSON.parse(storage().getItem(SAVE_KEY) ?? '{}') as { region?: unknown } | null)?.region;
    return isRegionId(r) ? r : DEFAULT_REGION;
  } catch { return DEFAULT_REGION; }
}

export function saveState(storage: StorageLike | null, state: GameState): boolean {
  try {
    const raw = serializeState(state);
    storage?.setItem(SAVE_KEY, raw);
    storage?.setItem(COPY_KEY, raw);
    storage?.setItem(EXTRAS_KEY, JSON.stringify({ caught: state.stats.caught, golds: state.golds, goldTank: state.goldTank, treasures: state.treasures, wishes: state.wishes, luck: state.luck }));
    return !!storage;
  } catch {
    return false;
  }
}

/** This page's hold on the save. If another tab has written since, saving stops, so the older tab can't undo the newer one. */
export class SaveSlot {
  private last: string | null = null;
  constructor(private readonly storage: StorageLike | null) {}

  load(now?: Date): GameState {
    const state = loadState(this.storage, now);
    this.last = this.read();
    return state;
  }
  get stale(): boolean { return this.read() !== this.last; }

  save(state: GameState): 'saved' | 'stale' | 'failed' {
    if (this.stale) return 'stale';
    const ok = saveState(this.storage, state);
    this.last = this.read();
    return ok ? 'saved' : 'failed';
  }
  private read(): string | null {
    try { return this.storage?.getItem(SAVE_KEY) ?? null; } catch { return null; }
  }
}
