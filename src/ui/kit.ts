import Phaser from 'phaser';
import { THEME, art } from '../art/manifest';

/** All layout is in these logical pixels; the canvas is DPR times bigger so paint and text stay sharp. */
export const W = 390;
/** The game is as tall as the phone allows between these: a browser with its bars showing gets a shorter layout, not smaller buttons. */
const TALLEST = 844, SHORTEST = 690;
function screenHeight(): number {
  const box = document.getElementById('game');
  if (!box) return TALLEST;
  const s = getComputedStyle(box), w = box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h = box.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
  return w > 0 && h > w ? Math.round(Math.min(TALLEST, Math.max(SHORTEST, (W * h) / w))) : TALLEST;
}
export const H = screenHeight();
/** How much shorter than the full layout. */
export const CUT = TALLEST - H;
export const DPR = Math.min(3, Math.max(1, Math.ceil(window.devicePixelRatio || 1)));
export const TAB_H = 80;
export const TAB_Y = H - TAB_H;
export const HEADER_H = 60;

export const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');
/** Seconds as m:ss. */
export const mmss = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

type TextStyle = Phaser.Types.GameObjects.Text.TextStyle;
export function text(scene: Phaser.Scene, x: number, y: number, s: string, size = 16, color: string = THEME.ink, extra: TextStyle = {}): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, { fontFamily: THEME.body, fontSize: `${size}px`, fontStyle: '600', color, resolution: DPR, ...extra }).setOrigin(0.5);
}
export function title(scene: Phaser.Scene, x: number, y: number, s: string, size = 22, color: string = THEME.ink, extra: TextStyle = {}): Phaser.GameObjects.Text {
  return text(scene, x, y, s, size, color, { fontFamily: THEME.title, fontStyle: 'bold', ...extra });
}
export const wrap = (width: number, align = 'center'): TextStyle => ({ wordWrap: { width }, align, lineSpacing: 3 });

/** Shrinks a one-line text until it fits. */
export function fit(t: Phaser.GameObjects.Text, max: number): Phaser.GameObjects.Text {
  t.setScale(1);
  return t.setScale(Math.min(1, max / t.width));
}

/** Rounded paper card with a soft shadow. */
export function drawPanel(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, fill: number = THEME.hex.paper, r = 18, alpha = 1): void {
  const rr = Math.min(r, h / 2, w / 2);
  for (const [d, a] of [[7, 0.05], [4, 0.07], [2, 0.09]]) g.fillStyle(THEME.hex.ink, a * alpha).fillRoundedRect(x - d / 3, y + d / 2, w + d / 1.5, h + d / 2, rr);
  g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, rr);
}
export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, fill: number = THEME.hex.paper, r = 18, alpha = 1): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  drawPanel(g, x, y, w, h, fill, r, alpha);
  return g;
}

export function drawBar(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, k: number, fill: number = THEME.hex.greenDeep): void {
  g.fillStyle(THEME.hex.slot, 1).fillRoundedRect(x, y, w, h, h / 2);
  if (k > 0) g.fillStyle(fill, 1).fillRoundedRect(x, y, Math.max(h, w * Math.min(1, k)), h, h / 2);
}

/** An invisible sheet that stops taps from reaching what is under it. */
export function blocker(scene: Phaser.Scene, x: number, y: number, w: number, h: number): Phaser.GameObjects.Rectangle {
  return scene.add.rectangle(x, y, w, h, 0xffffff, 0).setOrigin(0, 0).setInteractive();
}

export type ButtonLook = 'primary' | 'plain' | 'quiet';
export interface ButtonOptions {
  look?: ButtonLook;
  size?: number;
  icon?: string;
  /** Act as soon as the finger lands (for timing). Otherwise on release, unless the finger moved away or scrolled. */
  instant?: boolean;
}

/** Called on every button press; the scene plays the tap sound here. */
export const onTap = { fn: () => {} };

/** A rounded button centred on (x, y). Keep both sides ≥ 44. */
export class Button {
  readonly root: Phaser.GameObjects.Container;
  private readonly bg: Phaser.GameObjects.Graphics;
  readonly label: Phaser.GameObjects.Text;
  private readonly icon?: Phaser.GameObjects.Image;
  private enabled = true;
  private pressed = false;
  private startY = 0;
  private startX = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, readonly w: number, readonly h: number, label: string, action: () => void, private readonly opts: ButtonOptions = {}) {
    this.bg = scene.add.graphics();
    this.label = title(scene, 0, 0, label, opts.size ?? 18);
    const hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0).setInteractive({ useHandCursor: true });
    const parts: Phaser.GameObjects.GameObject[] = [this.bg, this.label];
    if (opts.icon) parts.push((this.icon = art(scene, opts.icon, 0, 0, Math.min(24, h * 0.55))));
    this.root = scene.add.container(x, y, [...parts, hit]);
    this.setLabel(label);
    const release = () => { this.pressed = false; this.draw(); };
    hit.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.enabled) return;
      this.pressed = true;
      this.startX = p.worldX;
      this.startY = p.worldY;
      this.draw();
      if (opts.instant) { onTap.fn(); action(); }
    });
    hit.on('pointerup', (p: Phaser.Input.Pointer) => {
      const was = this.pressed;
      release();
      if (!was || !this.enabled || opts.instant || Math.hypot(p.worldX - this.startX, p.worldY - this.startY) > 12) return;
      onTap.fn();
      action();
    });
    hit.on('pointerout', release);
    hit.on('pointerupoutside', release);
  }

  private draw(): void {
    const look = this.opts.look ?? 'primary', { hex } = THEME;
    this.bg.clear();
    const s = this.pressed ? 0.97 : 1, w = this.w * s, h = this.h * s, r = Math.min(16, h / 2);
    if (look === 'primary') drawPanel(this.bg, -w / 2, -h / 2, w, h, this.enabled ? (this.pressed ? hex.accentDeep : hex.accent) : hex.off, r);
    else if (look === 'plain') {
      drawPanel(this.bg, -w / 2, -h / 2, w, h, this.pressed ? hex.paperDeep : hex.paper, r);
      this.bg.lineStyle(1.5, hex.line, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, r);
    } else if (this.pressed) this.bg.fillStyle(hex.paperDeep, 1).fillRoundedRect(-w / 2, -h / 2, w, h, r);
    this.label.setColor(!this.enabled ? THEME.soft : look === 'primary' ? THEME.paper : THEME.ink);
  }

  setLabel(s: string): this {
    this.label.setText(s);
    const iconW = this.icon ? this.icon.displayWidth + (s ? 6 : 0) : 0;
    fit(this.label, this.w - 16 - iconW);
    const total = this.label.displayWidth + iconW;
    this.label.setX(total / 2 - this.label.displayWidth / 2);
    this.icon?.setX(-total / 2 + this.icon.displayWidth / 2);
    this.draw();
    return this;
  }

  setEnabled(v: boolean): this {
    if (this.enabled !== v) { this.enabled = v; if (!v) this.pressed = false; this.draw(); }
    return this;
  }
  get isEnabled(): boolean { return this.enabled; }
  setVisible(v: boolean): this { this.root.setVisible(v); return this; }
}

/** A column that scrolls by drag or wheel between top and bottom. Cover its edges with solid strips; it doesn't clip. */
export class ScrollArea {
  readonly content: Phaser.GameObjects.Container;
  private height = 0;
  private dragging: Phaser.Input.Pointer | null = null;
  private lastY = 0;
  private speed = 0;

  constructor(scene: Phaser.Scene, private readonly top: number, private readonly bottom: number, active: () => boolean) {
    this.content = scene.add.container(0, top);
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!active() || p.worldY < top || p.worldY > bottom) return;
      this.dragging = p;
      this.lastY = p.worldY;
      this.speed = 0;
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.dragging !== p || !p.isDown) return;
      const dy = p.worldY - this.lastY;
      this.lastY = p.worldY;
      this.speed = this.speed * 0.5 + dy * 0.5;
      this.moveTo(this.content.y + dy);
    });
    scene.input.on('wheel', (_p: unknown, _o: unknown, _dx: number, dy: number) => { if (active()) this.moveTo(this.content.y - dy); });
  }

  private moveTo(y: number): void {
    this.content.y = Math.max(Math.min(this.top, this.bottom - this.height), Math.min(this.top, y));
  }
  setHeight(h: number): void { this.height = h; this.moveTo(this.content.y); }
  toTop(): void { this.content.y = this.top; this.speed = 0; }
  update(dt: number): void {
    if (this.dragging && !this.dragging.isDown) this.dragging = null;
    if (this.dragging || Math.abs(this.speed) < 0.2) return;
    this.speed *= Math.exp(-dt * 4.5);
    this.moveTo(this.content.y + this.speed * dt * 60);
  }
}
