import type Phaser from 'phaser';
import type { Audio } from '../audio/audio';
import type { Game } from '../game/game';
import type { Modals } from './modals';

export type TabId = 'fish' | 'shop' | 'harbour' | 'aquarium' | 'logbook';

/** What every screen gets. */
export interface App {
  scene: Phaser.Scene;
  core: Game;
  modals: Modals;
  audio: Audio;
  toast(msg: string, icon?: string): void;
  go(tab: TabId): void;
  /** The player asked for calm motion (setting, or the phone's reduced-motion setting). */
  calm(): boolean;
  /** False when the browser refuses to store the game. */
  saving(): boolean;
}

export interface View {
  readonly root: Phaser.GameObjects.Container;
  /** Called when the tab opens and after every change while it is open. */
  refresh(): void;
  update?(dt: number): void;
  onLeave?(): void;
}
