import Phaser from 'phaser';
import { THEME } from '../art/manifest';
import { Button, H, W, drawPanel } from './kit';

/** A modal ignores taps this long after it appears, so a busy thumb can't close it unread. */
const LOCK_MS = 400;
const GUARD_MS = 350;
export const CARD_W = 342;

/** What a card is built from. Positions are relative to the card: x from -CARD_W/2 to +CARD_W/2, y from 0 down. */
export interface CardBuilder {
  scene: Phaser.Scene;
  add<T extends Phaser.GameObjects.GameObject>(o: T): T;
  button(y: number, label: string, action?: () => void, look?: 'primary' | 'plain' | 'quiet', x?: number, w?: number): Button;
  close(): void;
}
interface Spec { name: string; build: (c: CardBuilder) => number; onClose?: () => void }

/** One card at a time over the game; more wait their turn. */
export class Modals {
  private readonly root: Phaser.GameObjects.Container;
  private readonly queue: Spec[] = [];
  private current: { spec: Spec; box: Phaser.GameObjects.Container } | null = null;
  private closedAt = -GUARD_MS;
  private openedAt = 0; // real time: game time runs slow on a slow phone

  constructor(private readonly scene: Phaser.Scene) {
    const shade = scene.add.rectangle(0, 0, W, H, 0x2b2119, 0.5).setOrigin(0, 0).setInteractive();
    // after a card closes, a second tap must not hit what was under it
    // (the clock is read at the tap: a timer would run late on a busy phone and swallow real taps)
    scene.add.rectangle(0, 0, W, H, 0, 0).setOrigin(0, 0).setDepth(99).setInteractive(new Phaser.Geom.Rectangle(0, 0, W, H), () => this.guarding);
    this.root = scene.add.container(0, 0, [shade]).setDepth(100).setVisible(false);
  }

  /** A card closed a moment ago: a second tap must do nothing. */
  get guarding(): boolean { return performance.now() - this.closedAt < GUARD_MS; }
  get open(): string | null { return this.current?.spec.name ?? null; }

  /** build() adds the parts and returns the card's height. */
  show(name: string, build: Spec['build'], onClose?: () => void): void {
    this.queue.push({ name, build, onClose });
    if (!this.current) this.next();
  }

  private next(): void {
    const spec = this.queue.shift();
    if (!spec) { this.root.setVisible(false); return; }
    const box = this.scene.add.container(W / 2, 0);
    const bg = this.scene.add.graphics();
    box.add(bg);
    this.current = { spec, box };
    this.openedAt = performance.now();
    const close = () => this.close();
    const height = spec.build({
      scene: this.scene,
      add: (o) => { box.add(o); return o; },
      close,
      button: (y, label, action, look = 'primary', x = 0, w = CARD_W - 48) => {
        const b = new Button(this.scene, x, y, w, 50, label, () => { if (performance.now() - this.openedAt < LOCK_MS) return; if (action) action(); else this.close(); }, { look });
        box.add(b.root);
        return b;
      },
    });
    drawPanel(bg, -CARD_W / 2, 0, CARD_W, height, THEME.hex.paper, 24);
    const y = Math.round((H - height) / 2);
    this.root.add(box);
    this.root.setVisible(true);
    box.setY(y + 24).setAlpha(0);
    this.scene.tweens.add({ targets: box, y, alpha: 1, duration: 220, ease: 'Cubic.easeOut' });
  }

  close(): void {
    const c = this.current;
    if (!c) return;
    this.current = null;
    this.closedAt = performance.now();
    c.box.destroy();
    c.spec.onClose?.();
    if (!this.current) this.next();
  }
}
