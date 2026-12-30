/** A game day lasts 5 minutes of play: 3 of day, then 2 of night. */
export const DAY_SEC = 180;
export const NIGHT_SEC = 120;
const CYCLE = DAY_SEC + NIGHT_SEC;
const FADE = 12;

export function isNight(clock: number): boolean {
  return clock % CYCLE >= DAY_SEC;
}

/** 0 = full day, 1 = full night, with a soft change around dusk and dawn (for drawing only). */
export function darkness(clock: number): number {
  const t = clock % CYCLE;
  if (t < FADE && clock >= CYCLE) return 1 - t / FADE;
  if (t < DAY_SEC) return 0;
  return Math.min(1, (t - DAY_SEC) / FADE);
}

/** Seconds until day turns to night or back. */
export function untilChange(clock: number): number {
  const t = clock % CYCLE;
  return t < DAY_SEC ? DAY_SEC - t : CYCLE - t;
}
