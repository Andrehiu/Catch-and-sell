import type Phaser from 'phaser';
import { THEME, art, boatArt } from '../art/manifest';
import { REGIONS } from '../data/regions';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import type { App, View } from '../ui/app';
import { Button, HEADER_H, ScrollArea, TAB_Y, W, blocker, fit, fmt, panel, text, title, wrap } from '../ui/kit';
import { showNewWaters } from './cards';

const TOP = 112;
const CARD_H = 122;
/** The next tier's button appears under the same thumb: a double tap buys one. */
const BUY_LOCK_MS = 700;

/** Everything coins can buy. */
export class HarbourView implements View {
  readonly root: Phaser.GameObjects.Container;
  private boughtAt = -BUY_LOCK_MS;
  private readonly scroll: ScrollArea;
  /** Purchase buttons by upgrade, in screen position (for end-to-end tests). */
  readonly buttons = new Map<UpgradeId, Button>();

  constructor(private readonly app: App) {
    const { scene } = app;
    const bg = scene.add.rectangle(0, 0, W, 844, THEME.hex.paperDeep).setOrigin(0, 0);
    this.scroll = new ScrollArea(scene, TOP, TAB_Y, () => this.root.visible && !app.modals.open);
    const strip = scene.add.rectangle(0, 0, W, TOP - 4, THEME.hex.paperDeep).setOrigin(0, 0);
    this.root = scene.add.container(0, 0, [bg, this.scroll.content, strip, blocker(scene, 0, 0, W, TOP - 4), title(scene, W / 2, HEADER_H + 24, 'Harbour', 24)]);
    this.refresh();
  }

  update(dt: number): void { this.scroll.update(dt); }

  refresh(): void {
    const { scene, core } = this.app, box = this.scroll.content;
    box.removeAll(true);
    this.buttons.clear();
    UPGRADES.forEach((u, i) => {
      const tier = core.tier(u.id), now = u.tiers[tier], next = core.nextTier(u.id), y = i * (CARD_H + 10) + 4;
      const boat = u.id === 'boat';
      box.add(panel(scene, 14, y, 362, CARD_H, THEME.hex.paper, 18));
      const pic = boat ? boatArt(Math.max(1, next ? tier + 1 : tier)) : `ui.up_${u.id}`;
      box.add(art(scene, pic, 66, y + 48, boat ? 88 : 66));
      const dots = scene.add.graphics();
      for (let k = 1; k < u.tiers.length; k++) dots.fillStyle(k <= tier ? THEME.hex.accent : THEME.hex.line, 1).fillCircle(66 + (k - u.tiers.length / 2) * 13, y + 102, 4);
      box.add(dots);
      box.add(text(scene, 122, y + 20, next ? `${u.title}: you have ${now.name.toLowerCase().replace("grandma", 'Grandma')}` : u.title, 13, THEME.soft).setOrigin(0, 0.5));
      box.add(fit(title(scene, 122, y + 42, next ? next.name : now.name, 20).setOrigin(0, 0.5), 240));
      box.add(text(scene, 122, y + 56, next ? next.effect : now.effect, 14, THEME.soft, wrap(next ? 130 : 236, 'left')).setOrigin(0, 0));
      if (!next) { box.add(art(scene, 'ui.ic_check', 344, y + 40, 26)); return; }
      const b = new Button(scene, 314, y + 88, 108, 48, fmt(next.cost), () => this.buy(u.id), { size: 17, icon: 'ui.coin' }).setEnabled(core.canBuy(u.id));
      this.buttons.set(u.id, b);
      box.add(b.root);
    });
    this.scroll.setHeight(UPGRADES.length * (CARD_H + 10) + 14);
  }

  private buy(id: UpgradeId): void {
    const { core, audio, toast } = this.app;
    if (performance.now() - this.boughtAt < BUY_LOCK_MS || !core.buy(id)) return;
    this.boughtAt = performance.now();
    audio.play('buy');
    const now = UPGRADES.find((u) => u.id === id)!.tiers[core.tier(id)];
    if (id === 'boat') showNewWaters(this.app, REGIONS[core.tier('boat')].id);
    else toast(`${now.name}: ${now.effect.charAt(0).toLowerCase()}${now.effect.slice(1)}`, `ui.up_${id}`);
  }

  buttonAt(id: UpgradeId): { x: number; y: number; enabled: boolean } | null {
    const b = this.buttons.get(id);
    return b ? { x: b.root.x, y: b.root.y + this.scroll.content.y, enabled: b.isEnabled } : null;
  }
}
