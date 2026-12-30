import { getSpecies, type FightStyle } from '../data/fish';
import { getRarity, type RarityId } from '../data/rarities';
import type { GameConfig } from './config';
import type { CaughtFish } from './fish';
import { randRange, type Rng } from './rng';

export type FishingPhase = 'idle' | 'waiting' | 'bite' | 'reeling' | 'result';
export type FishingOutcome = 'caught' | 'lost' | 'missed';
export type FishingEvent = 'bite' | 'hooked' | 'caught' | 'lost' | 'missed';

/** All reel-feel numbers live here (rarity-specific ones: `reel` in src/data/rarities.ts). */
export const REEL = {
  accel: 4, // needle acceleration (track/s²) while holding
  fall: 3.5, // needle acceleration to the left while released
  maxUp: 0.5, // top speed to the right (track/s)
  maxDown: 0.37, // top speed to the left (track/s)
  wobbleAccel: 0.3, // wobble strength multiplier (× rarity wobble) as acceleration
  drainRatio: 0.75, // catch meter drains at this fraction of the fill rate
  startMeter: 0.4,
  surgeMin: 1.0, // seconds between random fish surges (min..max)
  surgeMax: 2.5,
  surgeKick: 0.2, // surge size: velocity kick = ±(rarity wobble × this) track/s
  widthJitter: 0.2, // each hooked fish has its green zone ±this fraction wider/narrower
  graceSec: 0.8, // after hooking: needle and meter frozen, holding ignored
  tireSec: 12, // after this long the fish tires: its green zone grows, so no fight drags on
  tireRate: 0.06, // zone growth per second once tired (fraction of its first width)
  chestSec: 0.8, // hold the marker on a treasure chest this long (in total) to grab it
  chestReach: 0.05, // how near the marker must be
  perfectSlipSec: 0.05, // total time outside the green that still counts as a perfect catch
};

/** What makes one fish feel different from another: factors on the numbers above. */
export const FIGHT: Record<FightStyle, { label: string; surge: number; drift: number; pull: number; land: number }> = {
  steady: { label: 'Swims steadily', surge: 1, drift: 1, pull: 1, land: 1 },
  darter: { label: 'Darts about', surge: 1.5, drift: 0.8, pull: 1, land: 0.85 },
  heavy: { label: 'Slow and heavy', surge: 0.7, drift: 0.7, pull: 0.85, land: 1.2 },
  glider: { label: 'Glides from side to side', surge: 0.6, drift: 1.6, pull: 1, land: 1 },
};

/**
 * The cast → wait → bite → reel state machine. Pure logic: the scene feeds it
 * time and the "holding" flag, and draws whatever it reports.
 */
export class FishingSession {
  phase: FishingPhase = 'idle';
  outcome: FishingOutcome | null = null;
  fish: CaughtFish | null = null;

  // reel state (0..1 along the track)
  needle = 0.5;
  velocity = 0;
  meter = 0;
  /** Rarity wobble strength; public so tests can switch it off. */
  wobble = 0;
  /** Seconds the needle has spent outside the green (after the grace period). */
  slipped = 0;
  /** A treasure chest beside the green zone: where it is, and how far it is grabbed (1 = yours, if the fish is landed). */
  chest: { at: number; got: number } | null = null;
  private fight = FIGHT.steady;
  private fillRate = 0.13;
  zoneCenter = 0.5;
  zoneWidth = 0.4;
  private firstZone = 0.4;

  private waitLeft = 0;
  private biteLeft = 0;
  private reelTime = 0;
  private surgeLeft = 0;
  private zoneDrift = 0;
  private phaseA = 0;
  private phaseB = 0;

  constructor(
    private readonly rng: Rng,
    private readonly config: GameConfig,
    private readonly rollFish: () => CaughtFish,
    /** Upgrades in force right now: bait (shorter wait) and rod (wider green zone). */
    private readonly gear: () => { bite: number; zone: number; chest?: number } = () => ({ bite: 1, zone: 1 }),
  ) {}

  /** Still on course for a perfect catch? */
  get perfect(): boolean {
    return this.slipped <= REEL.perfectSlipSec;
  }

  get canCast(): boolean {
    return this.phase === 'idle' || this.phase === 'result';
  }

  cast(): boolean {
    if (!this.canCast) return false;
    this.phase = 'waiting';
    this.outcome = null;
    this.fish = null;
    this.chest = null;
    this.waitLeft = randRange(this.rng, this.config.biteWaitMinSec, this.config.biteWaitMaxSec) * this.gear().bite;
    return true;
  }

  /** Tap on the bite (the optional rarity overrides the difficulty, for tests) → fish is rolled and the reel mini-game starts. */
  hook(rarityOverride?: RarityId): boolean {
    if (this.phase !== 'bite') return false;
    this.fish = this.rollFish();
    const sp = getSpecies(this.fish.speciesId);
    const diff = getRarity(rarityOverride ?? (sp ? sp.rarity : 'common')).reel;
    this.fight = FIGHT[(!rarityOverride && sp?.fight) || 'steady'];
    this.zoneWidth = this.gear().zone * diff.zoneWidth * (1 + (this.rng() * 2 - 1) * REEL.widthJitter);
    this.firstZone = this.zoneWidth;
    this.wobble = diff.wobble;
    this.fillRate = (1 - REEL.startMeter) / (diff.landSec * this.fight.land);
    this.velocity = 0;
    this.zoneDrift = diff.zoneDrift * this.fight.drift;
    this.slipped = 0;
    this.phaseA = this.rng() * Math.PI * 2;
    this.phaseB = this.rng() * Math.PI * 2;
    this.reelTime = 0;
    this.surgeLeft = randRange(this.rng, REEL.surgeMin, REEL.surgeMax);
    this.needle = 0.5;
    this.meter = REEL.startMeter;
    this.zoneCenter = 0.5;
    const chance = this.gear().chest ?? 0, half = this.zoneWidth / 2; // the roll is skipped at 0, so seeded tests stay the same
    this.chest = chance > 0 && this.rng() < chance ? { at: 0.5 + (this.rng() < 0.5 ? -1 : 1) * Math.min(0.4, half + 0.13), got: 0 } : null;
    this.phase = 'reeling';
    return true;
  }

  /** The fish has tired: the green zone is growing. */
  get tired(): boolean {
    return this.phase === 'reeling' && this.reelTime > REEL.tireSec;
  }

  /** True during the first moments of reeling (needle frozen, holding ignored). */
  get inGrace(): boolean {
    return this.phase === 'reeling' && this.reelTime < REEL.graceSec;
  }

  update(dt: number, holding: boolean): FishingEvent | null {
    switch (this.phase) {
      case 'waiting':
        this.waitLeft -= dt;
        if (this.waitLeft <= 0) return this.startBite();
        return null;
      case 'bite':
        this.biteLeft -= dt;
        if (this.biteLeft <= 0) {
          this.finish('missed');
          return 'missed';
        }
        return null;
      case 'reeling':
        return this.reel(dt, holding);
      default:
        return null;
    }
  }

  private startBite(): FishingEvent {
    this.phase = 'bite';
    this.biteLeft = this.config.biteWindowSec;
    return 'bite';
  }

  private reel(dt: number, holding: boolean): FishingEvent | null {
    const wasGrace = this.reelTime < REEL.graceSec;
    this.reelTime += dt;
    const t = this.reelTime;
    if (t > REEL.tireSec) this.zoneWidth = Math.min(0.9, this.firstZone * (1 + (t - REEL.tireSec) * REEL.tireRate));
    const half = this.zoneWidth / 2;
    this.zoneCenter = Math.min(1 - half, Math.max(half, 0.5 + this.zoneDrift * (Math.sin(t * 1.1 + this.phaseA) + 0.6 * Math.sin(t * 2.3 + this.phaseB)) / 1.6));
    if (wasGrace) return null; // grace: nothing moves except the zone, holding is ignored

    const disturbance = this.wobble * REEL.wobbleAccel * (Math.sin(t * 2.1 + this.phaseA) + Math.sin(t * 3.7 + this.phaseB)) * 0.5;
    this.surgeLeft -= dt;
    if (this.surgeLeft <= 0) {
      this.surgeLeft = randRange(this.rng, REEL.surgeMin, REEL.surgeMax);
      this.velocity += (this.rng() * 2 - 1) * this.wobble * REEL.surgeKick * this.fight.surge;
    }
    this.velocity += ((holding ? REEL.accel : -REEL.fall) * this.fight.pull + disturbance) * dt;
    this.velocity = Math.min(REEL.maxUp, Math.max(-REEL.maxDown, this.velocity));
    this.needle += this.velocity * dt;
    if (this.needle >= 1 || this.needle <= 0) {
      this.needle = Math.min(1, Math.max(0, this.needle));
      this.velocity = 0;
    }

    const inZone = Math.abs(this.needle - this.zoneCenter) <= half;
    if (!inZone) this.slipped += dt;
    if (this.chest && Math.abs(this.needle - this.chest.at) <= REEL.chestReach) this.chest.got = Math.min(1, this.chest.got + dt / REEL.chestSec);
    this.meter += (inZone ? this.fillRate : -this.fillRate * REEL.drainRatio) * dt;

    if (this.meter >= 1) {
      this.meter = 1;
      if (this.fish && this.perfect) this.fish.perfect = true;
      this.finish('caught');
      return 'caught';
    }
    if (this.meter <= 0) {
      this.meter = 0;
      this.finish('lost');
      return 'lost';
    }
    return null;
  }

  private finish(outcome: FishingOutcome): void {
    this.phase = 'result';
    this.outcome = outcome;
  }

  // ---- debug helpers (used only when ?debug=1) ----
  forceBite(): boolean {
    if (this.phase !== 'waiting') return false;
    this.startBite();
    return true;
  }

  forceCatch(): boolean {
    if (this.phase !== 'reeling') return false;
    this.meter = 1;
    this.finish('caught');
    return true;
  }
}
