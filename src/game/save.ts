import { getSpecies } from '../data/fish';
import { CUSTOMERS } from '../data/customers';
import { isRegionId } from '../data/regions';
import type { CaughtFish } from './fish';
import { SAVE_VERSION, createDefaultState, type DexEntry, type FishRequest, type GameState, type Stats } from './state';

export const SAVE_KEY = 'catchandsell.save.v1';
/** Untouched copy of a save from before v1.0, written once, so the update can be undone. */
export const BACKUP_KEY = 'catchandsell.save.v1.before-1.0';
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
        if (cooler.length < COOLER_LIMIT) cooler.push({ speciesId: f.speciesId, sizeCm: f.sizeCm, ...(f.perfect === true ? { perfect: true } : {}) });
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
  };
}

export function loadState(storage: StorageLike | null, now: Date = new Date()): GameState {
  try {
    const raw = storage ? storage.getItem(SAVE_KEY) : null;
    if (raw && !raw.includes('"lastSeen"')) backUp(storage!, raw);
    return parseSave(raw, now);
  } catch {
    return createDefaultState(now);
  }
}

function backUp(storage: StorageLike, raw: string): void {
  try {
    if (!storage.getItem(BACKUP_KEY)) storage.setItem(BACKUP_KEY, raw);
  } catch {
    /* storage full or blocked: the save itself is still read */
  }
}

export function saveState(storage: StorageLike | null, state: GameState): boolean {
  try {
    storage?.setItem(SAVE_KEY, serializeState(state));
    return !!storage;
  } catch {
    return false;
  }
}
