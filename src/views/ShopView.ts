import type Phaser from 'phaser';
import { RARITY_COLOR, THEME, art, customerArt, fishArt, fishSmallArt, giftArt, sceneArt, setArt } from '../art/manifest';
import { CUSTOMERS, STORY_HEARTS } from '../data/customers';
import { getSpecies } from '../data/fish';
import { MAX_REQUESTS, type Sale } from '../game/game';
import { wishText } from '../game/wish';
import type { App, View } from '../ui/app';
import { Button, CUT, W, drawBar, fit, fmt, panel, text, title, wrap } from '../ui/kit';

const GROUND = 408 - CUT;
const COUNTER = 288 - CUT;
const STAND_X = 322;
const POP_Y = Math.max(120, 170 - CUT);
/** No room above the customer's head on a short screen: the bubble goes beside it, and today's total into the requests title. */
const SHORT = CUT > 60;
const ROW = { y: 454 - CUT, h: 58 };
const SLOT = { x: 30, y: 690 - CUT, size: 38, gap: 4, max: 8 };

const plural = (n: number, name: string) => (n > 1 ? `${n} ${name}` : name);

export class ShopView implements View {
  readonly root: Phaser.GameObjects.Container;
  private readonly customer: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Graphics;
  private readonly speech: Phaser.GameObjects.Text;
  private readonly today: Phaser.GameObjects.Text;
  private readonly rows: Array<{ box: Phaser.GameObjects.Container; face: Phaser.GameObjects.Image; fish: Phaser.GameObjects.Image; line: Phaser.GameObjects.Text; pay: Phaser.GameObjects.Text; bar: Phaser.GameObjects.Graphics; empty: Phaser.GameObjects.Text }> = [];
  private readonly boardSub: Phaser.GameObjects.Text;
  private readonly coolerTitle: Phaser.GameObjects.Text;
  private readonly slots: Phaser.GameObjects.Image[] = [];
  private readonly more: Phaser.GameObjects.Text;
  private readonly progress: Phaser.GameObjects.Graphics;
  private readonly fx: Phaser.GameObjects.Container;
  /** Marks the fish set aside for the wish. */
  private readonly heart: Phaser.GameObjects.Image;
  private readonly gifts: Phaser.GameObjects.Image[];
  private readonly todayBox: Phaser.GameObjects.Graphics;
  private readonly wishBox: Phaser.GameObjects.Container;
  private readonly wishFace: Phaser.GameObjects.Image;
  private readonly wishLine: Phaser.GameObjects.Text;
  private readonly wishPay: Phaser.GameObjects.Text;
  private readonly give: Button;
  private readonly pass: Button;
  private who = 0;
  private thanksUntil = 0;
  /** Sale animations playing (for end-to-end tests). */
  inFlight = 0;

  constructor(private readonly app: App) {
    const { scene, core } = app;
    const bg = art(scene, sceneArt('shop'), 0, -CUT).setOrigin(0, 0);
    this.customer = art(scene, customerArt(CUSTOMERS[0].id), STAND_X, GROUND, 96).setOrigin(0.5, 1);
    this.bubble = scene.add.graphics();
    this.speech = text(scene, STAND_X - 8, 232, '', 13, THEME.ink, wrap(104));
    const todayBox = this.todayBox = panel(scene, 60, 76, 270, 40, THEME.hex.paper, 14, 0.92);
    this.today = text(scene, W / 2, 96, '', 15);

    this.gifts = CUSTOMERS.map((c) => art(scene, giftArt(c.id), c.gift.x, c.gift.y - CUT, c.gift.size).setOrigin(0.5, 1));
    // A regular's wish, at the top of the screen while it lasts
    const h = SHORT ? 78 : 90, mid = h / 2;
    this.wishFace = art(scene, customerArt('mei'), 32, mid, 40);
    this.wishLine = text(scene, 62, SHORT ? 32 : 37, '', SHORT ? 13 : 14, THEME.ink, wrap(204, 'left')).setOrigin(0, 0.5);
    this.wishPay = text(scene, 62, h - 13, '', 13, THEME.good).setOrigin(0, 0.5);
    this.give = new Button(scene, 311, mid, 86, 50, 'Give', () => this.grant(), { size: 18 });
    this.pass = new Button(scene, 317, mid, 70, 48, 'Pass', () => core.passWish(), { look: 'quiet', size: 14 });
    this.wishBox = scene.add.container(14, SHORT ? 55 : 60, [panel(scene, 0, 0, 362, h, THEME.hex.paper, 16, 0.97), this.wishFace, this.wishLine, this.wishPay, this.give.root, this.pass.root]);

    const board = panel(scene, 14, 418 - CUT, 362, 218);
    const boardTitle = title(scene, 30, 438 - CUT, 'Requests', 18).setOrigin(0, 0.5);
    this.boardSub = text(scene, 360, 439 - CUT, 'Filled as those fish sell', 13, THEME.soft).setOrigin(1, 0.5);
    for (let i = 0; i < MAX_REQUESTS; i++) this.rows.push(this.makeRow(i));

    const coolerBox = panel(scene, 14, 646 - CUT, 362, 108);
    this.coolerTitle = title(scene, 30, 667 - CUT, '', 17).setOrigin(0, 0.5);
    this.progress = scene.add.graphics();
    const grid = scene.add.graphics();
    for (let i = 0; i < SLOT.max; i++) {
      const x = SLOT.x + i * (SLOT.size + SLOT.gap);
      grid.fillStyle(THEME.hex.slot, 1).fillRoundedRect(x, SLOT.y, SLOT.size, SLOT.size, 9);
      this.slots.push(art(scene, fishSmallArt('capelin'), x + SLOT.size / 2, SLOT.y + SLOT.size / 2, 38));
    }
    this.heart = art(scene, 'ui.heart', 0, SLOT.y + 5, 16);
    this.more = text(scene, 30, 741 - CUT, '', 13, THEME.soft).setOrigin(0, 0.5);
    this.fx = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [
      bg, ...this.gifts, this.customer, this.bubble, this.speech, todayBox, this.today, board, boardTitle, this.boardSub, ...this.rows.map((r) => r.box),
      coolerBox, this.coolerTitle, this.progress, grid, ...this.slots, this.heart, this.more, this.fx, this.wishBox,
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
    const { core } = this.app, s = core.state, { wish } = s, ready = core.wishFish, tight = SHORT || !!wish;
    this.gifts.forEach((g, i) => g.setVisible((s.friends[CUSTOMERS[i].id] ?? 0) >= STORY_HEARTS[2] && !(CUSTOMERS[i].id === 'cat' && this.who === i)));
    this.todayBox.setVisible(!tight);
    this.today.setVisible(!tight);
    this.wishBox.setVisible(!!wish);
    if (wish) {
      setArt(this.wishFace, customerArt(wish.customer), 40);
      this.wishLine.setText(`${CUSTOMERS.find((c) => c.id === wish.customer)!.name} wishes for ${wishText(wish)}`);
      fit(this.wishPay.setText(ready ? `${getSpecies(ready.speciesId)!.name} is set aside: +${fmt(wish.bonus)}` : `+${fmt(wish.bonus)} and a heart${wish.kind === 'riddle' ? '. Clue: the logbook' : ''}`), 204);
      this.give.setVisible(!!ready);
      this.pass.setVisible(!ready);
    }
    this.today.setText(`Earned today: ${fmt(core.todayCoins())} coins`);
    const star = core.special ? getSpecies(core.special)!.name : '';
    fit(this.boardSub.setText(star ? `${tight ? `Today ${fmt(core.todayCoins())}. ` : ''}Double${tight ? '' : ' today'}: ${star}` : tight ? `Earned today: ${fmt(core.todayCoins())}` : 'Filled as those fish sell'), 222);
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
    const aside = ready ? s.cooler.indexOf(ready) : -1;
    this.heart.setVisible(aside >= 0 && aside < SLOT.max).setX(SLOT.x + aside * (SLOT.size + SLOT.gap) + SLOT.size - 6);
    const every = core.sellIntervalSec;
    this.more.setText(n === 0 ? 'Empty. Go and catch something!' : n === 1 && ready ? 'Set aside for the wish. Hand it over above.' : `${n > SLOT.max ? `+${n - SLOT.max} more. ` : ''}Oldest first, one every ${every < 1 ? every.toFixed(1) : +every.toFixed(1)} s`);
    if (performance.now() > this.thanksUntil) this.say(n ? this.line() : 'No fish today?');
  }

  private grant(): void {
    const sale = this.app.core.grantWish();
    if (!sale) return;
    this.app.audio.play('goal');
    this.playSale(sale);
  }

  private line(): string {
    const c = CUSTOMERS[this.who], q = this.app.core.state.requests.find((r) => r.customer === c.id);
    return q ? c.ask.replace('{fish}', plural(q.need - q.have, getSpecies(q.speciesId)!.name)) : ['Fresh today?', 'Ooh, that one!', 'Smells like the sea.', 'My favourite shop.', 'Just looking. Maybe.', 'Mrrp.'][this.who];
  }

  private say(s: string): void {
    if (SHORT && this.app.core.state.wish) s = ''; // the wish is where the bubble would be
    this.speech.setText(s);
    if (!s) { this.bubble.clear(); return; }
    const w = Math.max(70, this.speech.width + 20), h = this.speech.height + 14;
    if (SHORT) {
      const x = 170, y = 108;
      this.speech.setPosition(x, y);
      this.bubble.clear().fillStyle(0xfffdf7, 0.97).fillRoundedRect(x - w / 2, y - h / 2, w, h, 12).fillTriangle(x + w / 2 - 1, y - 8, x + w / 2 - 1, y + 8, x + w / 2 + 12, y + 4);
      return;
    }
    this.speech.setPosition(Math.min(W - 10 - w / 2, STAND_X), 246 - h / 2);
    this.bubble.clear().fillStyle(0xfffdf7, 0.97).fillRoundedRect(this.speech.x - w / 2, 246 - h, w, h, 12).fillTriangle(STAND_X - 8, 245, STAND_X + 8, 245, STAND_X, 256);
  }

  update(): void {
    const { core } = this.app;
    this.progress.clear();
    if (core.coolerCount > (core.wishFish ? 1 : 0)) drawBar(this.progress, 180, 663 - CUT, 180, 8, core.saleProgress, THEME.hex.gold);
  }

  /** The fish slides over the counter, the customer hops, coins pop, the next customer steps up. */
  playSale(sale: Sale): void {
    const { scene } = this.app, sp = getSpecies(sale.fish.speciesId)!;
    if (sale.finished) {
      this.who = CUSTOMERS.findIndex((c) => c.id === sale.finished!.customer);
      setArt(this.customer, customerArt(CUSTOMERS[this.who].id), 96);
      this.say('Just what I wanted!');
      this.thanksUntil = performance.now() + 1500;
    }
    const fish = art(scene, fishArt(sp.id), 110, COUNTER, 104);
    this.fx.add(fish);
    this.inFlight++;
    scene.tweens.add({ targets: fish, x: STAND_X - 34, y: COUNTER + 26, scale: fish.scale * 0.7, duration: 520, ease: 'Sine.easeInOut', onComplete: () => {
      fish.destroy();
      scene.tweens.add({ targets: this.customer, y: GROUND - 10, duration: 110, yoyo: true });
      const coin = art(scene, 'ui.coin', STAND_X - 40, POP_Y, 26), amount = title(scene, STAND_X - 22, POP_Y, `+${fmt(sale.price + (sale.finished?.bonus ?? 0))}`, 22, RARITY_COLOR[sp.rarity], { stroke: '#FFF8EE', strokeThickness: 5 }).setOrigin(0, 0.5);
      this.fx.add([coin, amount]);
      scene.tweens.add({ targets: [coin, amount], y: POP_Y - 36, alpha: { from: 1, to: 0 }, duration: 1000, ease: 'Quad.easeIn', onComplete: () => {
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
