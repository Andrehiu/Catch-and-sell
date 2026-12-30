import Phaser from 'phaser';
import { ANGLER_HAND, anglerArt, RARITY_COLOR, RARITY_TINT, THEME, art, fishArt, fishSmallArt, moonSpot, sceneArt, setArt } from '../art/manifest';
import { getSpecies, speciesInRegion } from '../data/fish';
import { getRarity } from '../data/rarities';
import { getRegion } from '../data/regions';
import { darkness, isNight, untilChange } from '../game/daytime';
import { type FishingPhase, type FishingSession } from '../game/fishing';
import type { App, View } from '../ui/app';
import { Button, CUT, TAB_Y, W, drawBar, drawPanel, fit, fmt, mmss, panel, text, title, wrap } from '../ui/kit';
import { showTravel } from './cards';

const BOBBER = { x: 306, y: 468 - CUT };
const BOAT = { x: 118, y: 498 - CUT };
const PANEL = { x: 14, y: 600 - CUT, w: 362, h: 152 };
const TRACK = { x: 34, y: 650 - CUT, w: 322, h: 20 };
/** The painting moves up on a short screen, so the sea stays under the boat. */
const SKY = Math.round(CUT * 0.65);
const CARD_Y = Math.max(62, 128 - CUT);
const CARD = { x: 22, y: CARD_Y, w: 346, h: Math.min(416, PANEL.y - 12 - CARD_Y) };
/** Taken off the picture when the card is shorter. */
const TRIM = 416 - CARD.h;
/** While a fish is on, holding anywhere below this counts. */
const HOLD_Y = 160;
/** The catch card ignores input this many ms after it appears (real time: game time runs slow on a slow phone). */
const CARD_LOCK = 500;
const MSG_MS = 1400;

export class FishView implements View {
  readonly root: Phaser.GameObjects.Container;
  private readonly bg: Phaser.GameObjects.Image;
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly moon: Phaser.GameObjects.Image;
  private readonly sky: Phaser.GameObjects.Container;
  private readonly glints: Phaser.GameObjects.Image[] = [];
  private readonly boat: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Graphics;
  private readonly bobber: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly bang: Phaser.GameObjects.Text;
  private readonly place: Phaser.GameObjects.Text;
  private readonly timeIcon: Phaser.GameObjects.Image;
  private readonly timeText: Phaser.GameObjects.Text;
  private readonly travel: Button;
  private readonly status: Phaser.GameObjects.Text;
  private readonly sub: Phaser.GameObjects.Text;
  private readonly feel: Phaser.GameObjects.Text;
  private readonly reel: Phaser.GameObjects.Graphics;
  private readonly action: Button;
  private readonly keep: Button;
  private readonly again: Button;
  private readonly card: Phaser.GameObjects.Container;
  private readonly cardBg: Phaser.GameObjects.Graphics;
  private readonly cardFish: Phaser.GameObjects.Image;
  private readonly cardTexts: Record<'top' | 'name' | 'rarity' | 'info' | 'badge' | 'fact', Phaser.GameObjects.Text>;
  private readonly holds = new Set<Phaser.Input.Pointer>();
  private holding = false;
  private resultOpen = false;
  private resultAt = 0;
  private kept = false;
  private boatTier = 0;
  private castAge = 9;
  private nibble = 0;
  private prev: FishingPhase = 'idle';
  private time = 0;
  private region = '';

  constructor(private readonly app: App, readonly session: FishingSession) {
    const { scene, core } = app;
    this.bg = art(scene, sceneArt(core.state.region), 0, -SKY).setOrigin(0, 0);
    this.shade = scene.add.rectangle(0, 0, W, 844, THEME.hex.night, 1).setOrigin(0, 0).setAlpha(0);
    const stars = Array.from({ length: 26 }, (_, i) => scene.add.circle((i * 97) % 380 + 5, 74 + ((i * 53) % 190), 0.8 + (i % 3) * 0.5, 0xfff8e0, 0.5 + (i % 4) * 0.12));
    this.moon = art(scene, 'ui.moon', 300, 200, 125);
    this.sky = scene.add.container(0, 0, [...stars, this.moon]);
    for (let i = 0; i < 9; i++) this.glints.push(art(scene, 'ui.sparkle', 30 + ((i * 131) % 340), 350 - SKY + ((i * 67) % 230), 9 + (i % 3) * 3));
    this.line = scene.add.graphics();
    this.boat = art(scene, 'ui.angler', BOAT.x, BOAT.y, 200);
    this.bobber = art(scene, 'ui.bobber', BOBBER.x, BOBBER.y, 24);
    this.shadow = art(scene, fishSmallArt('mangrove_jack'), BOBBER.x, BOBBER.y + 50, 90);
    this.bang = title(scene, BOBBER.x, BOBBER.y - 50, '!', 46, THEME.paper, { stroke: THEME.accent, strokeThickness: 8 });

    const placePanel = panel(scene, 14, 66, 232, 50, THEME.hex.paper, 16, 0.92);
    this.place = title(scene, 28, 81, '', 16).setOrigin(0, 0.5);
    this.timeIcon = art(scene, 'ui.ic_sun', 36, 102, 16);
    this.timeText = text(scene, 48, 102, '', 13, THEME.soft).setOrigin(0, 0.5);
    this.travel = new Button(scene, 317, 91, 118, 50, 'Travel', () => showTravel(app), { look: 'plain', icon: 'ui.ic_map', size: 17 });

    const box = panel(scene, PANEL.x, PANEL.y, PANEL.w, PANEL.h, THEME.hex.paper, 22, 0.96);
    this.status = title(scene, 34, PANEL.y + 26, '', 20).setOrigin(0, 0.5);
    this.feel = text(scene, 356, PANEL.y + 27, '', 14).setOrigin(1, 0.5);
    this.sub = text(scene, 34, PANEL.y + 63, '', 14, THEME.soft, wrap(322, 'left')).setOrigin(0, 0.5);
    this.reel = scene.add.graphics();
    this.action = new Button(scene, W / 2, PANEL.y + 118, 326, 54, 'Cast', () => this.act(), { size: 22, instant: true });
    this.keep = new Button(scene, 112, PANEL.y + 118, 162, 54, 'Keep', () => this.keepFish(), { look: 'plain', size: 17 });
    this.again = new Button(scene, 279, PANEL.y + 118, 160, 54, 'Cast again', () => this.castAgain(), { size: 19 });

    // Catch card
    this.cardBg = scene.add.graphics();
    this.cardFish = art(scene, fishArt('mangrove_jack'), CARD.w / 2, 132 - TRIM / 2, 280);
    const t = (y: number, size: number, color: string = THEME.ink) => text(scene, CARD.w / 2, y > 28 ? y - TRIM : y, '', size, color, wrap(300));
    this.cardTexts = { top: t(28, 14, THEME.soft), name: title(scene, CARD.w / 2, 236 - TRIM, '', 26), rarity: t(266, 15), info: t(292, 17), badge: t(318, 15, THEME.good), fact: t(366, 15, THEME.soft) };
    this.card = scene.add.container(CARD.x, CARD.y, [this.cardBg, this.cardFish, ...Object.values(this.cardTexts)]).setVisible(false);

    // Hold anywhere to reel; sliding the thumb never lets go
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!this.root.visible || app.modals.open || p.worldY < HOLD_Y || p.worldY > TAB_Y) return;
      if (session.phase === 'bite') this.act();
      if (session.phase === 'reeling') this.holds.add(p);
    });

    this.root = scene.add.container(0, 0, [
      this.bg, this.shade, this.sky, ...this.glints, this.shadow, this.line, this.boat, this.bobber, this.bang,
      placePanel, this.place, this.timeIcon, this.timeText, this.travel.root, this.card,
      box, this.status, this.feel, this.sub, this.reel, this.action.root, this.keep.root, this.again.root,
    ]);
    this.render();
  }

  refresh(): void { this.render(); }

  private act(): void {
    const { session: s, app } = this;
    if (this.resultOpen) return;
    if (s.canCast && app.core.canCast()) this.cast();
    else if (s.phase === 'bite' && s.hook()) app.audio.play('splash');
  }

  private cast(): void {
    if (!this.session.cast()) return;
    this.castAge = 0;
    this.nibble = 0;
    this.app.audio.play('cast');
  }

  private castAgain(): void {
    if (this.resultAge < CARD_LOCK) return;
    this.dismiss();
    if (this.app.core.canCast()) this.cast();
  }

  private keepFish(): void {
    const f = this.session.fish;
    if (this.resultAge < CARD_LOCK || !f) return;
    const swap = !!this.app.core.state.aquarium[f.speciesId];
    if (this.app.core.keep(f)) {
      this.app.audio.play('splash');
      this.app.toast(swap ? 'The smaller one goes to the shop' : `${getSpecies(f.speciesId)!.name} moved into your aquarium`, fishSmallArt(f.speciesId));
    }
    this.dismiss();
  }

  update(dt: number): void {
    const { session: s, app } = this;
    this.time += dt;
    this.castAge += dt;
    for (const p of this.holds) if (!p.isDown) this.holds.delete(p);
    this.holding = this.holds.size > 0 && s.phase === 'reeling';
    const wasIn = this.inGreen;
    const ev = s.update(app.modals.open || !this.root.visible ? 0 : dt, this.holding);
    if (ev === 'bite') { app.audio.play('bite'); navigator.vibrate?.(60); }
    if (s.phase === 'reeling' && wasIn !== this.inGreen) app.audio.play('click');
    if (s.phase === 'waiting') {
      this.nibble -= dt;
      if (this.nibble < -1.6 && Math.random() < dt * 0.9) { this.nibble = 0.35; app.audio.play('nibble'); }
    }
    if (s.phase === 'result' && this.prev !== 'result') this.onResult();
    this.prev = s.phase;
    if (this.resultOpen) {
      if (s.outcome !== 'caught' && this.resultAge >= MSG_MS) this.dismiss();
    }
    if (this.root.visible) this.render();
  }

  private get inGreen(): boolean {
    const s = this.session;
    return Math.abs(s.needle - s.zoneCenter) <= s.zoneWidth / 2;
  }

  private onResult(): void {
    const { session: s, app } = this;
    this.resultOpen = true;
    this.resultAt = performance.now();
    if (s.outcome !== 'caught' || !s.fish) { app.audio.play('lost'); return; }
    const res = app.core.addCatch(s.fish, true); // saved before the card shows
    const sp = getSpecies(s.fish.speciesId)!, legend = sp.rarity === 'legendary';
    app.audio.play(legend ? 'legend' : s.fish.perfect ? 'perfect' : 'catch');
    if (legend) navigator.vibrate?.([80, 60, 160]);
    const c = this.cardTexts, canKeep = app.core.canKeep(s.fish);
    drawPanel(this.cardBg.clear(), 0, 0, CARD.w, CARD.h, THEME.hex.paper, 24);
    this.cardBg.fillStyle(RARITY_TINT[sp.rarity], 1).fillRoundedRect(12, 46, CARD.w - 24, 172 - TRIM, 16);
    setArt(this.cardFish, fishArt(sp.id), Math.round((290 * (172 - TRIM)) / 172));
    c.top.setText(legend ? 'One of the six!' : 'You caught a fish');
    this.kept = res.kept;
    fit(c.name.setText(sp.name), 310);
    c.rarity.setText(getRarity(sp.rarity).label).setColor(RARITY_COLOR[sp.rarity]);
    c.info.setText(res.kept ? `${s.fish.sizeCm} cm, now in your aquarium` : `${s.fish.sizeCm} cm, sells for ${fmt(app.core.price(s.fish))} coins`);
    c.badge.setText([res.newSpecies ? 'New species!' : res.newBest ? 'New biggest!' : '', s.fish.perfect ? 'Perfect catch: +25% price' : ''].filter(Boolean).join('   '));
    c.fact.setText(sp.fact);
    this.keep.setVisible(canKeep).setLabel(app.core.state.aquarium[sp.id] ? 'Swap in tank' : 'Keep in tank');
    if (!app.calm()) {
      this.card.setScale(0.9).setAlpha(0).setPosition(CARD.x + CARD.w * 0.05, CARD.y + 30);
      app.scene.tweens.add({ targets: this.card, scale: 1, alpha: 1, x: CARD.x, y: CARD.y, duration: 240, ease: 'Back.easeOut' });
      if (legend || res.newSpecies) this.burst(legend ? 26 : 10);
    }
    if (canKeep && !Object.keys(app.core.state.aquarium).length && app.core.state.stats.caught >= 3 && app.core.firstTime('keep')) app.toast('Keep one of each: every kind adds 1% to prices', 'ui.ic_aquarium');
  }

  private burst(n: number): void {
    const { scene } = this.app;
    for (let i = 0; i < n; i++) {
      const s = art(scene, 'ui.sparkle', W / 2, CARD.y + 132, 16 + Math.random() * 20), a = Math.random() * Math.PI * 2, d = 110 + Math.random() * 130;
      this.root.add(s);
      scene.tweens.add({ targets: s, x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, alpha: 0, angle: 180, duration: 900 + Math.random() * 700, ease: 'Cubic.easeOut', onComplete: () => s.destroy() });
    }
  }

  /** Close the catch card or message; the shop may now sell the fish. */
  dismiss(): void {
    if (!this.resultOpen) return;
    this.resultOpen = false;
    this.app.core.release();
    this.render();
  }

  private get resultAge(): number { return performance.now() - this.resultAt; }

  /** The line waits while you look at another screen; a caught fish goes to the shop. */
  onLeave(): void { this.holds.clear(); this.dismiss(); }

  private render(): void {
    const { session: s, app } = this, { core } = app, st = core.state, region = getRegion(st.region);
    if (st.region !== this.region) {
      this.region = st.region;
      setArt(this.bg, sceneArt(region.id));
      this.moon.setPosition(moonSpot(region.id)[0], moonSpot(region.id)[1] - SKY);
      fit(this.place.setText(region.name), 206);
    }
    const dark = region.dark ? 0 : darkness(st.clock);
    this.shade.setAlpha(dark * 0.5);
    this.sky.setAlpha(dark);
    const night = isNight(st.clock);
    setArt(this.timeIcon, core.night ? 'ui.ic_moon' : 'ui.ic_sun', 16);
    this.timeText.setText(region.dark ? 'Always night down here' : `${night ? 'Night' : 'Day'}, ${mmss(untilChange(st.clock))} left`);
    this.travel.setEnabled(s.canCast && !this.resultOpen);

    // water, boat, rod
    const calm = app.calm(), t = calm ? 0 : this.time;
    this.glints.forEach((g, i) => g.setAlpha(calm ? 0.35 : Math.max(0, Math.sin(this.time * 0.9 + i * 1.7)) * 0.75));
    const by = BOAT.y + Math.sin(t * 1.3) * 3;
    if (core.tier('boat') !== this.boatTier) setArt(this.boat, anglerArt(this.boatTier = core.tier('boat')), 200);
    this.boat.setPosition(BOAT.x, by).setAngle(Math.sin(t * 1.1) * 1.2);
    const out = s.phase === 'waiting' || s.phase === 'bite' || s.phase === 'reeling', reeling = s.phase === 'reeling';
    const k = 200 / 240, hx = BOAT.x + ANGLER_HAND.x * k, hy = by + ANGLER_HAND.y * k;
    const bend = reeling ? 24 + (this.holding ? 16 : 0) + Math.sin(t * 13) * 2 : s.phase === 'bite' ? 16 : 0;
    const tip = { x: hx + 62 + bend * 0.5, y: hy - 108 + bend * 1.3 };
    this.line.clear();
    new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(hx - 8, hy + 12), new Phaser.Math.Vector2(hx + 30, hy - 74), new Phaser.Math.Vector2(tip.x, tip.y)).draw(this.line.lineStyle(4, 0x6e4e34, 1), 18);

    this.bobber.setVisible(out);
    this.bang.setVisible(s.phase === 'bite');
    this.shadow.setVisible(reeling && !!s.fish);
    if (out) {
      const fly = calm ? 1 : Math.min(1, this.castAge / 0.35);
      let x = tip.x + (BOBBER.x - tip.x) * fly, y = tip.y + (BOBBER.y - tip.y) * fly - Math.sin(fly * Math.PI) * 60 + (fly === 1 ? Math.sin(t * 2.2) * 2 : 0);
      if (s.phase === 'waiting' && this.nibble > 0) y += Math.sin(this.nibble * 18) * 5;
      if (s.phase === 'bite') y += 12 + Math.sin(this.time * 34) * 4;
      if (reeling && s.fish) {
        x += Math.sin(t * 2.4) * 34;
        y += 10;
        const sp = getSpecies(s.fish.speciesId)!, size = 70 + Math.min(80, Math.sqrt(sp.avgSizeCm) * 6);
        setArt(this.shadow, fishSmallArt(sp.id), size).setPosition(x + 6, y + 46).setFlipX(Math.cos(t * 2.4) > 0).setTintFill(THEME.hex.silhouette).setAlpha(0.55);
      }
      this.bobber.setPosition(x, y);
      this.bang.setPosition(x, y - 48 + Math.sin(this.time * 16) * 3);
      new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(tip.x, tip.y), new Phaser.Math.Vector2((tip.x + x) / 2, (tip.y + y) / 2 + (reeling ? 0 : 34)), new Phaser.Math.Vector2(x, y - 12)).draw(this.line.lineStyle(1.4, 0xffffff, 0.9), 16);
      if (fly === 1) for (let i = 0; i < 2; i++) {
        const r = ((t * 0.5 + i * 0.5) % 1);
        this.line.lineStyle(1.6, 0xffffff, (1 - r) * 0.6).strokeEllipse(x, y + 10, 24 + r * 44, 7 + r * 12);
      }
    }

    this.renderPanel();
  }

  private renderPanel(): void {
    const { session: s, app } = this, { core } = app;
    const caught = this.resultOpen && s.outcome === 'caught', reeling = s.phase === 'reeling', full = !core.canCast(), learning = core.state.stats.caught < 3;
    let head = 'Ready to cast', sub = '', label = 'Cast', on = true;
    if (this.resultOpen && !caught) { head = s.outcome === 'lost' ? 'It swam off' : 'Too late, it got away'; sub = learning ? 'Hold moves the marker right. Letting go moves it left.' : 'No harm done. Cast again.'; on = false; }
    else if (caught) { head = 'Nice catch!'; sub = this.kept ? 'Safe in your aquarium.' : full ? 'The cooler is full now.' : `Off to the shop: cooler ${core.coolerCount}/${core.coolerCapacity}.`; }
    else if (s.phase === 'waiting') { head = 'Waiting for a bite'; sub = 'When the bobber dives, tap anywhere.'; label = 'Wait for it…'; on = false; }
    else if (s.phase === 'bite') { head = 'A bite!'; sub = 'Tap now!'; label = 'Hook it!'; }
    else if (reeling && learning) {
      const off = s.needle - s.zoneCenter;
      head = s.inGrace ? 'Keep the marker in the green' : this.inGreen ? 'In the green, good' : off > 0 ? 'Too far right' : 'Too far left';
      label = s.inGrace ? 'Get ready…' : off > s.zoneWidth * 0.2 ? 'Let go!' : off < -s.zoneWidth * 0.2 ? 'Hold!' : 'Hold to reel';
    }
    else if (reeling) { head = s.inGrace ? 'Get ready' : s.tired ? 'It is getting tired' : 'Stay in the green'; label = s.inGrace ? 'Get ready…' : 'Hold to reel'; }
    else if (full) { head = 'The cooler is full'; sub = 'The shop sells a fish every few seconds. A bigger cooler or a faster counter helps.'; label = 'Cooler full'; on = false; }
    else sub = this.idleHint();
    this.status.setText(head);
    fit(this.status, reeling ? 200 : 322);
    this.sub.setText(sub).setVisible(!reeling);
    const sp = reeling && s.fish ? getSpecies(s.fish.speciesId)! : null;
    this.feel.setVisible(!!sp);
    if (sp) this.feel.setText(`Feels ${getRarity(sp.rarity).label}`).setColor(RARITY_COLOR[sp.rarity]);
    this.action.setLabel(label).setEnabled(on).setVisible(!caught);
    this.card.setVisible(caught);
    this.again.setVisible(caught).setLabel(full ? 'OK' : 'Cast again');
    if (!caught) this.keep.setVisible(false);
    const two = caught && this.keep.root.visible;
    this.again.root.setX(two ? 279 : W / 2);

    this.reel.clear().setVisible(reeling);
    if (reeling) {
      const g = this.reel, { hex } = THEME;
      g.fillStyle(hex.slot, 1).fillRoundedRect(TRACK.x, TRACK.y, TRACK.w, TRACK.h, 10);
      const zw = s.zoneWidth * TRACK.w, zx = TRACK.x + (s.zoneCenter - s.zoneWidth / 2) * TRACK.w;
      g.fillStyle(this.inGreen ? hex.green : 0xb9cfae, 1).fillRoundedRect(zx, TRACK.y, zw, TRACK.h, Math.min(10, zw / 2));
      g.fillStyle(hex.ink, 1).fillRoundedRect(TRACK.x + s.needle * (TRACK.w - 6), TRACK.y - 5, 6, TRACK.h + 10, 3);
      drawBar(g, TRACK.x, TRACK.y + 28, TRACK.w, 8, s.meter, s.perfect ? hex.gold : hex.accent);
    }
  }

  private idleHint(): string {
    const { core } = this.app, st = core.state, region = getRegion(st.region);
    if (st.stats.caught === 0) return 'Tap Cast. When the bobber dives, tap, then hold to reel.';
    const want = st.requests.find((r) => getSpecies(r.speciesId)!.region === region.id);
    if (want) return `Someone at the shop is hoping for ${getSpecies(want.speciesId)!.name}.`;
    const all = speciesInRegion(region.id), left = all.filter((f) => f.rarity !== 'legendary' && !st.dex[f.id]);
    if (left.length) {
      const other = left.every((f) => f.when && !region.dark && (f.when === 'night') !== core.night);
      return `${all.filter((f) => st.dex[f.id]).length} of ${all.length} fish found here.${other ? ` The rest bite ${core.night ? 'by day' : 'at night'}.` : ''}`;
    }
    const legend = speciesInRegion(region.id).find((f) => f.rarity === 'legendary')!;
    if (!st.dex[legend.id]) return core.legendChance(region.id) > 0 ? 'Something legendary is near. Keep casting.' : `The legend here only shows itself ${legend.when === 'night' ? 'at night' : 'by day'}.`;
    return 'Every fish here is in your logbook.';
  }

  /** What the player sees now (for end-to-end tests). */
  get hint() {
    const s = this.session;
    return { status: this.status.text, sub: this.sub.text, label: this.action.label.text, castEnabled: this.action.isEnabled && s.canCast && !this.resultOpen, cardVisible: this.card.visible, cardName: this.cardTexts.name.text, canKeep: this.keep.root.visible, needle: s.needle, zone: s.zoneCenter, meter: s.meter, grace: s.inGrace };
  }

  forceCatch(): boolean {
    if (!this.session.forceCatch()) return false;
    this.prev = 'result';
    this.onResult();
    this.render();
    return true;
  }
}
