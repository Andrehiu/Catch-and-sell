import { getSpecies } from '../data/fish';
import type { RarityId } from '../data/rarities';
import type { CaughtFish } from './fish';
import { randRange, type Rng } from './rng';

/** A fish you can see under the water and cast at. */
export interface Shadow {
  id: number;
  lane: number;
  fish: CaughtFish;
  /** 0..1 along its lane. */
  x: number;
  dir: 1 | -1;
  speed: number;
  /** Seconds until it swims off. */
  left: number;
  age: number;
  /** The Rare or Epic one that three perfect catches bring. */
  lucky: boolean;
}

export const LANES = 3;
/** How long a shadow stays: the better the fish, the quicker you must choose. */
const STAY: Record<RarityId, [number, number]> = { common: [14, 24], uncommon: [11, 18], rare: [8, 13], epic: [7, 10], legendary: [14, 18] };

/** The three shadows swimming by the boat. */
export class School {
  shadows: Shadow[] = [];
  private wait = Array.from({ length: LANES }, () => 0);
  private key = '';
  private nextId = 1;

  constructor(private readonly rng: Rng, private readonly roll: () => { fish: CaughtFish; lucky: boolean }) {}

  /** `key` names the water and the time of day: when it changes, other fish swim here. Fish only leave while the player can choose. */
  tick(dt: number, key: string, hurry = 1, choosing = true): void {
    if (key !== this.key) {
      this.key = key;
      this.shadows = [];
      this.wait = this.wait.map((_, i) => i * 0.4);
    }
    for (const s of this.shadows) {
      s.age += dt;
      if (choosing) s.left -= dt;
      s.x += s.dir * s.speed * dt;
      if (s.x > 1) { s.x = 1; s.dir = -1; }
      if (s.x < 0) { s.x = 0; s.dir = 1; }
    }
    for (const s of this.shadows) if (s.left <= 0) this.remove(s);
    for (let lane = 0; lane < LANES; lane++) {
      if (this.shadows.some((s) => s.lane === lane)) continue;
      this.wait[lane] -= dt * hurry;
      if (this.wait[lane] <= 0) this.spawn(lane);
    }
  }

  private spawn(lane: number): void {
    const { fish, lucky } = this.roll(), [a, b] = STAY[getSpecies(fish.speciesId)!.rarity];
    this.shadows.push({ id: this.nextId++, lane, fish, x: this.rng(), dir: this.rng() < 0.5 ? 1 : -1, speed: randRange(this.rng, 0.05, 0.14), left: randRange(this.rng, a, b), age: 0, lucky });
  }

  remove(s: Shadow): void {
    this.shadows = this.shadows.filter((x) => x !== s);
    this.wait[s.lane] = randRange(this.rng, 1, 3);
  }
}
