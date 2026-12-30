import Phaser from 'phaser';
import { THEME } from './art/manifest';
import { registerServiceWorker } from './pwa/register';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { DPR, H, W } from './ui/kit';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W * DPR,
  height: H * DPR,
  backgroundColor: THEME.hex.paperDeep,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { activePointers: 3 },
  loader: { imageLoadType: 'HTMLImageElement' },
  scene: [BootScene, GameScene],
});
registerServiceWorker();
