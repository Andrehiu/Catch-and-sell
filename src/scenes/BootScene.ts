import Phaser from 'phaser';
import { THEME, missingArt, preloadArt } from '../art/manifest';
import { savedRegion } from '../game/save';
import { Button, DPR, H, W } from '../ui/kit';

/** Loads the pictures behind a small progress bar. */
export class BootScene extends Phaser.Scene {
  /** The water to start in; the others load when you sail there. */
  private region = savedRegion(() => window.localStorage);

  constructor() { super('Boot'); }

  preload(): void {
    this.cameras.main.setZoom(DPR).centerOn(W / 2, H / 2).setBackgroundColor(THEME.hex.paperDeep);
    this.add.text(W / 2, H / 2 - 40, 'Catch & Sell', { fontFamily: THEME.title, fontStyle: 'bold', fontSize: '38px', color: THEME.ink, resolution: DPR }).setOrigin(0.5);
    const g = this.add.graphics();
    const draw = (k: number) => {
      g.clear().fillStyle(THEME.hex.line, 1).fillRoundedRect(W / 2 - 80, H / 2 + 6, 160, 8, 4);
      if (k > 0.05) g.fillStyle(THEME.hex.accent, 1).fillRoundedRect(W / 2 - 80, H / 2 + 6, 160 * k, 8, 4);
    };
    draw(0);
    this.load.on('progress', draw);
    this.load.maxRetries = 3;
    preloadArt(this.load, this.region);
  }

  create(): void {
    if (missingArt(this.textures, this.region).length === 0) { this.scene.start('Game'); return; }
    this.add.text(W / 2, H / 2 + 50, 'Some pictures did not load.', { fontFamily: THEME.body, fontSize: '16px', color: THEME.soft, resolution: DPR }).setOrigin(0.5);
    new Button(this, W / 2, H / 2 + 108, 200, 54, 'Try again', () => this.scene.restart());
  }
}
