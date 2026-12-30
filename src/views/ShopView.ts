import type Phaser from 'phaser';
import { RARITY_COLOR, THEME, art, customerArt, fishArt, fishSmallArt, sceneArt, setArt } from '../art/manifest';
import { CUSTOMERS } from '../data/customers';
import { getSpecies } from '../data/fish';
import { MAX_REQUESTS, type Sale } from '../game/game';
import type { App, View } from '../ui/app';
import { Button, W, drawBar, fit, fmt, panel, text, title, wrap } from '../ui/kit';

const GROUND = 408;
const COUNTER = 288;
const STAND_X = 322;
const ROW = { y: 454, h: 58 };
const SLOT = { x: 30, y: 690, size: 38, gap: 4, max: 8 };

const plural = (n: number, name: string) => (n > 1 ? `${n} ${name}` : name);

export class ShopView implements View {
  readonly root: Phaser.GameObjects.Container;
  private readonly customer: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Graphics;
  private readonly speech: Phaser.GameObjects.Text;
  private readonly today: Phaser.GameObjects.Text;
  private readonly rows: Array<{ box: Phaser.GameObjects.Container; face: Phaser.GameObjects.Image; fish: Phaser.GameObjects.Image; line: Phaser.GameObjects.Text; pay: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; empty: Phaser.GameObjects.Text }> = [];
  private readonly coolerTitle: Phaser.GameObjects.Text;
  private readonly slots: Phaser.GameObjects.Image[] = [];
  private readonly more: Phaser.GameObjects.Text;
  private readonly progress: Phaser.GameObjects.Graphics;
  private readonly fx: Phaser.GameObjects.Container;
  private who = 0;
  /** Sale animations playing (for end-to-end tests). */
  inFlight = 0;

  constructor(private readonly app: App) {
    const { scene } = app;
    const bg = art(scene, sceneArt('shop'), 0, 0).setOrigin(0, 0);
    this.customer = art(scene, customerArt(CUSTOMERS[0].id), STAND_X, GROUND, 96).setOrigin(0.5, 1);
    this.bubble = scene.add.graphics();
    this.speech = text(scene, STAND_X - 8, 232, '', 13, THEME.ink, wrap(104));
    const todayBox = panel(scene, 60, 76, 270, 40, THEME.hex.paper, 14, 0.92);
    this.today = text(scene, W / 2, 96, '', 15);

    const board = panel(scene, 14, 418, 362, 218);
    const boardTitle = title(scene, 30, 438, 'Requests', 18).setOrigin(0, 0.5);
    const boardSub = text(scene, 360, 439, 'Filled as those fish sell', 13, THEME.soft).setOrigin(1, 0.5);
    for (let i = 0; i < MAX_REQUESTS; i++) this.rows.push(this.makeRow(i));

    const coolerBox = panel(scene, 14, 646, 362, 108);
    this.coolerTitle = title(scene, 30, 667, '', 17).setOrigin(0, 0.5);
    this.progress = scene.add.graphics();
    const grid = scene.add.graphics();
    for (let i = 0; i < SLOT.max; i++) {
      const x = SLOT.x + i * (SLOT.size + SLOT.gap);
      grid.fillStyle(THEME.hex.slot, 1).fillRoundedRect(x, SLOT.y, SLOT.size, SLOT.size, 9);
      this.slots.push(art(scene, fishSmallArt('capelin'), x + SLOT.size / 2, SLOT.y + SLOT.size / 2, 38));
    }
    this.more = text(scene, 30, 741, '', 13, THEME.soft).setOrigin(0, 0.5);
    this.fx = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [
      bg, this.customer, this.bubble, this.speech, todayBox, this.today, board, boardTitle, boardSub, ...this.rows.map((r) => r.box),
      coolerBox, this.coolerTitle, this.progress, grid, ...this.slots, this.more, this.fx,
    ]);
    this.refresh();
  }

  private makeRow(i: number) {
    const { scene, core } = this.app;
    const bg = scene.add.graphics().fillStyle(THEME.hex.paperDeep, 0.75).fillRoundedRect(0, 0, 342, ROW.h - 4, 12);
    const face = art(scene, customerArt('mei'), 24, 27, 32);
    const fish = art(scene, fishSmallArt('capelin'), 70, 27, 54);
    const line = text(scene, 102, 18, '', 14).setOrigin(0, 0.5), pay = text(scene, 102, 38, '', 13, THEME.good).setOrigin(0, 0.5);
    const bar = scene.add.graphics();
    const skip = new Button(scene, 317, 27, 48, 46, 'Pass', () => { core.skipRequest(i); }, { look: 'quiet', size: 14 });
    const empty = text(scene, 171, 27, '', 13, THEME.soft);
    const box = scene.add.container(24, ROW.y + i * ROW.h, [bg, face, fish, line, pay, bar, skip.root, empty]);
    box.setData('filled', [face, fish, line, pay, bar, skip.root]);
    return { box, face, fish, line, pay, bar, empty };
  }

  refresh(): void {
    const { core } = this.app, s = core.state;
    this.today.setText(`Earned today: ${fmt(core.todayCoins())} coins`);
    this.rows.forEach((r, i) => {
      const q = s.requests[i];
      (r.box.getData('filled') as Phaser.GameObjects.Image[]).forEach((o) => o.setVisible(!!q));
      r.empty.setVisible(!q).setText(i !== s.requests.length ? '' : s.stats.sold < 3 ? 'Sell a few fish and word gets around' : 'Someone will stop by soon');
      if (!q) return;
      setArt(r.face, customerArt(q.customer), 32);
      setArt(r.fish, fishSmallArt(q.speciesId), 54);
      const who = CUSTOMERS.find((c) => c.id === q.customer)!;
      fit(r.line.setText(`${who.name}: ${plural(q.need, getSpecies(q.speciesId)!.name)}`), 190);
      r.pay.setText(`+${fmt(q.bonus)} coins   ${q.have}/${q.need}`);
      drawBar(r.bar.clear(), 214, 35, 70, 6, q.have / q.need);
    });
    const n = s.cooler.length;
    this.coolerTitle.setText(`Cooler ${n}/${core.coolerCapacity}`);
    this.slots.forEach((img, i) => { const f = s.cooler[i]; img.setVisible(!!f); if (f) setArt(img, fishSmallArt(f.speciesId), 38); });
    const every = core.sellIntervalSec;
    this.more.setText(n === 0 ? 'Empty. Go and catch something!' : `${n > SLOT.max ? `+${n - SLOT.max} more. ` : ''}Oldest first, one every ${every < 1 ? every.toFixed(1) : +every.toFixed(1)} s`);
    this.say(n ? this.line() : 'No fish today?');
  }

  private line(): string {
    const c = CUSTOMERS[this.who], q = this.app.core.state.requests.find((r) => r.customer === c.id);
    return q ? c.ask.replace('{fish}', plural(q.need - q.have, getSpecies(q.speciesId)!.name)) : ['Fresh today?', 'Ooh, that one!', 'Smells like the sea.', 'My favourite shop.', 'Just looking. Maybe.', 'Mrrp.'][this.who];
  }

  private say(s: string): void {
    this.speech.setText(s);
    const w = Math.max(70, this.speech.width + 20), h = this.speech.height + 14;
    this.speech.setPosition(Math.min(W - 10 - w / 2, STAND_X), 246 - h / 2);
    this.bubble.clear().fillStyle(0xfffdf7, 0.97).fillRoundedRect(this.speech.x - w / 2, 246 - h, w, h, 12).fillTriangle(STAND_X - 8, 245, STAND_X + 8, 245, STAND_X, 256);
  }

  update(): void {
    const { core } = this.app;
    this.progress.clear();
    if (core.coolerCount) drawBar(this.progress, 180, 663, 180, 8, core.saleProgress, THEME.hex.gold);
  }

  /** The fish slides over the counter, the customer hops, coins pop, the next customer steps up. */
  playSale(sale: Sale): void {
    const { scene } = this.app, sp = getSpecies(sale.fish.speciesId)!;
    if (sale.finished) {
      this.who = CUSTOMERS.findIndex((c) => c.id === sale.finished!.customer);
      setArt(this.customer, customerArt(CUSTOMERS[this.who].id), 96);
      this.say('Just what I wanted!');
    }
    const fish = art(scene, fishArt(sp.id), 110, COUNTER, 104);
    this.fx.add(fish);
    this.inFlight++;
    scene.tweens.add({ targets: fish, x: STAND_X - 34, y: COUNTER + 26, scale: fish.scale * 0.7, duration: 520, ease: 'Sine.easeInOut', onComplete: () => {
      fish.destroy();
      scene.tweens.add({ targets: this.customer, y: GROUND - 10, duration: 110, yoyo: true });
      const coin = art(scene, 'ui.coin', STAND_X - 40, 170, 26), amount = title(scene, STAND_X - 22, 170, `+${fmt(sale.price + (sale.finished?.bonus ?? 0))}`, 22, RARITY_COLOR[sp.rarity], { stroke: '#FFF8EE', strokeThickness: 5 }).setOrigin(0, 0.5);
      this.fx.add([coin, amount]);
      scene.tweens.add({ targets: [coin, amount], y: 134, alpha: { from: 1, to: 0 }, duration: 1000, ease: 'Quad.easeIn', onComplete: () => {
        coin.destroy();
        amount.destroy();
        this.inFlight--;
        this.nextCustomer();
      } });
    } });
  }

  private nextCustomer(): void {
    const { scene } = this.app;
    this.who = (this.who + 1) % CUSTOMERS.length;
    setArt(this.customer, customerArt(CUSTOMERS[this.who].id), 96).setPosition(W + 50, GROUND);
    this.bubble.clear();
    this.speech.setText('');
    scene.tweens.add({ targets: this.customer, x: STAND_X, duration: 420, ease: 'Cubic.easeOut', onComplete: () => this.say(this.app.core.coolerCount ? this.line() : 'No fish today?') });
  }
}
