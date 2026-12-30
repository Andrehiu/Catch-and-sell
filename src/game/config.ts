export interface GameConfig {
  debug: boolean;
  /** Multiplies the counter's seconds per sale (debug: much faster). */
  sellFactor: number;
  biteWaitMinSec: number;
  biteWaitMaxSec: number;
  biteWindowSec: number;
}

export function isDebug(search: string): boolean {
  return new URLSearchParams(search).get('debug') === '1';
}

export function makeConfig(debug: boolean): GameConfig {
  if (debug) {
    // Short timers so e2e tests run fast. Longer bite window avoids flaky misses.
    return { debug, sellFactor: 1 / 24, biteWaitMinSec: 0.05, biteWaitMaxSec: 0.3, biteWindowSec: 5 };
  }
  return { debug, sellFactor: 1, biteWaitMinSec: 2, biteWaitMaxSec: 6, biteWindowSec: 1.5 };
}
