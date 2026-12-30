import type Phaser from 'phaser';
import { GOLD_TINT, THEME, art, fishSmallArt, sceneArt, treasureArt } from '../art/manifest';
import { FISH, getSpecies } from '../data/fish';
import type { App, View } from '../ui/app';
import { Button, CUT, W, fit, panel, text, title, wrap } from '../ui/kit';
import { TREASURES } from '../data/treasures';
import { showFish } from './cards';

interface Swimmer { id: string; img: Phaser.GameObjects.Image; x: number; y: number; vx: number; phase: number; w: number }

/** The fish you kept, swimming. Each kind raises shop prices by 1%. */
export class AquariumView implements View {
  readonly root: Phaser.GameObjects.Container;
  private readonly tank: Phaser.GameObjects.Container;
  private readonly head: Phaser.GameObjects.Text;
  private readonly sub: Phaser.GameObjects.Text;
  private readonly empty: Phaser.GameObjects.Container;
  private swimmers: Swimmer[] = [];
  private readonly decor: Phaser.GameObjects.Container;
  private bubbles: Phaser.GameObjects.Image[] = [];
  private key = '';
  private time = 0;

  constructor(private readonly app: App) {
    const { scene } = app;
    this.tank = scene.add.container(0, 0);
    this.decor = scene.add.container(0, 0);
    this.bubbles = Array.from({ length: 10 }, (_, i) => art(scene, 'ui.bubble', (i * 83) % 380, 200 + ((i * 131) % (500 - CUT)), 7 + (i % 4) * 3).setAlpha(0.7));
    this.head = title(scene, W / 2, 86, '', 20);
    this.sub = text(scene, W / 2, 108, '', 14, THEME.soft);
    this.empty = scene.add.container(0, 300 - CUT / 2, [
      panel(scene, 40, 0, 310, 168), title(scene, W / 2, 34, 'The tank is waiting', 20),
      text(scene, W / 2, 74, 'When you catch a fish, choose "Keep in tank" and it moves in here.', 15, THEME.soft, wrap(262)),
      new Button(scene, W / 2, 130, 180, 48, 'Go fishing', () => app.go('fish')).root,
    ]);
    this.root = scene.add.container(0, 0, [art(scene, sceneArt('aquarium'), 0, -CUT).setOrigin(0, 0), this.decor, ...this.bubbles, this.tank, panel(scene, 60, 66, 270, 56, THEME.hex.paper, 16, 0.92), this.head, this.sub, this.empty]);
    this.refresh();
  }

  refresh(): void {
    const { scene, core } = this.app, kept = Object.keys(core.state.aquarium), n = kept.length;
    this.head.setText(`Aquarium ${n}/${FISH.length}`);
    fit(this.sub.setText(n ? `Visitors pay ${Math.round(core.aquariumBonus * 100)}% more at the shop` : 'Every kind you keep adds 1% to prices'), 256);
    this.empty.setVisible(n === 0);
    if (this.decor.length !== core.state.treasures.length) {
      this.decor.removeAll(true);
      for (const t of TREASURES) if (core.state.treasures.includes(t.id)) this.decor.add(art(scene, treasureArt(t.id), t.x, t.y - CUT, t.size).setOrigin(0.5, 1));
    }
    const gold = core.state.goldTank, key = `${kept.join()}|${gold.join()}`;
    if (key === this.key) return;
    this.key = key;
    this.tank.removeAll(true);
    this.swimmers = kept.map((id, i) => {
      const sp = getSpecies(id)!, w = Math.min(150, 34 + Math.sqrt(sp.avgSizeCm) * 6.2) * (n > 18 ? 0.8 : 1);
      const x = 40 + ((i * 0.755) % 1) * 310, y = 165 + ((i * 0.57) % 1) * (450 - CUT), img = art(scene, fishSmallArt(id), x, y, w).setTint(gold.includes(id) ? GOLD_TINT : 0xffffff);
      const pad = Math.max(0, 48 - w * 0.55) / img.scale;
      img.setInteractive({ hitArea: { x: 0, y: -pad / 2, w: img.width, h: img.height + pad }, hitAreaCallback: (a: { y: number; h: number }, _x: number, py: number) => py >= a.y && py <= a.y + a.h && _x >= 0 && _x <= img.width });
      img.on('pointerup', () => { if (!this.app.modals.open) showFish(this.app, id); });
      return { id, img, x, y, vx: (i % 2 ? 1 : -1) * (10 + ((i * 7) % 14)), phase: i * 1.3, w };
    });
    [...this.swimmers].sort((a, b) => b.w - a.w).forEach((s) => this.tank.add(s.img)); // small fish in front
  }

  update(dt: number): void {
    const calm = this.app.calm();
    this.time += calm ? dt * 0.3 : dt;
    for (const s of this.swimmers) {
      s.x += s.vx * dt * (calm ? 0.3 : 1) * (0.8 + 0.4 * Math.sin(this.time * 0.7 + s.phase));
      const edge = s.w * 0.4;
      if (s.x < edge) s.vx = Math.abs(s.vx);
      if (s.x > W - edge) s.vx = -Math.abs(s.vx);
      s.img.setFlipX(s.vx > 0).setPosition(s.x, s.y + Math.sin(this.time * 0.8 + s.phase) * 9).setAngle(Math.sin(this.time * 1.6 + s.phase) * 2);
    }
    this.bubbles.forEach((b, i) => { b.y -= dt * (calm ? 6 : 18 + (i % 4) * 7); b.x += Math.sin(this.time * 2 + i) * 0.15; if (b.y < 130) b.y = 690 - CUT; });
  }
}
