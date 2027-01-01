import Phaser from 'phaser';
import { customerArt, THEME, art, setArt, watersLoaded } from '../art/manifest';
import { Audio } from '../audio/audio';
import { CUSTOMERS } from '../data/customers';
import { LETTERS } from '../data/letters';
import type { UpgradeId } from '../data/upgrades';
import { isDebug, makeConfig } from '../game/config';
import { isNight } from '../game/daytime';
import { FishingSession } from '../game/fishing';
import { Game, type Sale } from '../game/game';
import { mulberry32, type Rng } from '../game/rng';
import { SaveSlot } from '../game/save';
import { createDefaultState } from '../game/state';
import type { App, TabId, View } from '../ui/app';
import { Button, DPR, H, TAB_H, TAB_Y, W, blocker, fit, fmt, onTap, panel, text, title } from '../ui/kit';
import { Modals } from '../ui/modals';
import { AquariumView } from '../views/AquariumView';
import { FishView } from '../views/FishView';
import { HarbourView } from '../views/HarbourView';
import { LogbookView } from '../views/LogbookView';
import { ShopView } from '../views/ShopView';
import { showAway, showLetter, showSettings, showStale, showStory } from '../views/cards';

declare const __BUILD_ID__: string;

const TABS: ReadonlyArray<{ id: TabId; label: string; icon: string }> = [
  { id: 'fish', label: 'Fish', icon: 'ui.ic_fish' }, { id: 'shop', label: 'Shop', icon: 'ui.ic_shop' }, { id: 'harbour', label: 'Harbour', icon: 'ui.ic_upgrades' },
  { id: 'aquarium', label: 'Aquarium', icon: 'ui.ic_aquarium' }, { id: 'logbook', label: 'Logbook', icon: 'ui.ic_logbook' },
];
const UPGRADE_IDS: UpgradeId[] = ['boat', 'rod', 'bait', 'cooler', 'counter', 'sign'];
/** Away longer than this gets a "Welcome back" card instead of a toast. */
const AWAY_CARD_SEC = 60;
/** Below the page titles, sub-tabs and the travel button. */
const TOAST_Y = 120;
/** On the scrolling pages: over the end of the list. */
const TOAST_LOW_Y = TAB_Y - 54;

export class GameScene extends Phaser.Scene {
  private core!: Game;
  private modals!: Modals;
  private readonly audio = new Audio();
  private views!: { fish: FishView; shop: ShopView; harbour: HarbourView; aquarium: AquariumView; logbook: LogbookView };
  private tab: TabId = 'fish';
  private tabParts = new Map<TabId, { bg: Phaser.GameObjects.Graphics; dot: Phaser.GameObjects.Arc }>();
  private coinText!: Phaser.GameObjects.Text;
  private coolerText!: Phaser.GameObjects.Text;
  private coinShown = 0;
  private toastBox!: Phaser.GameObjects.Container;
  private toastText!: Phaser.GameObjects.Text;
  private toastIcon!: Phaser.GameObjects.Image;
  private toasts: Array<[string, string]> = [];
  private toastLeft = 0;
  private shopPaused = false;
  private lastPop = '';
  private dirty = false;
  private wasNight = false;
  private slot!: SaveSlot;
  /** Out of date (another tab played on) or starting over: never save again. */
  private frozen = false;
  private canSave = true;

  constructor() { super('Game'); }

  create(): void {
    this.cameras.main.setZoom(DPR).centerOn(W / 2, H / 2).setBackgroundColor(THEME.hex.paperDeep);
    const params = new URLSearchParams(location.search), debug = isDebug(location.search), config = makeConfig(debug);
    let storage: Storage | null = null;
    try { storage = window.localStorage; } catch { /* blocked: play without saving */ }
    this.slot = new SaveSlot(storage);
    const seed = debug && params.has('seed') ? Number(params.get('seed')) : NaN;
    const rng: Rng = Number.isFinite(seed) ? mulberry32(seed) : Math.random;

    this.core = new Game(config, this.slot.load(), () => new Date(), rng);
    const session = new FishingSession(rng, config, () => this.core.rollFish(), () => ({ bite: this.core.biteFactor, zone: this.core.zoneFactor, chest: this.core.chestChance }));
    this.modals = new Modals(this);
    this.wasNight = isNight(this.core.state.clock);

    const app: App = this.app();
    this.views = { fish: new FishView(app, session), shop: new ShopView(app), harbour: new HarbourView(app), aquarium: new AquariumView(app), logbook: new LogbookView(app) };
    this.buildHeader();
    this.buildTabs();
    this.buildToast();
    onTap.fn = () => this.audio.play('tap');
    this.input.on('pointerdown', () => this.audio.unlock());
    this.input.on('pointerup', () => this.audio.unlock());

    this.core.onChange(() => { this.save(); this.dirty = true; });
    this.applySettings();
    this.coinShown = this.core.state.coins;
    this.showTab('fish');
    this.welcome();
    this.watchVisibility();
    if (debug) this.exposeDebug();
  }

  private app(): App {
    return { scene: this, core: this.core, modals: this.modals, audio: this.audio, toast: (m, i) => this.toast(m, i), go: (t) => this.showTab(t), calm: () => this.calm(), saving: () => this.canSave };
  }
  private save(): void {
    if (this.frozen) return;
    const r = this.slot.save(this.core.state);
    if (r === 'stale') { this.frozen = true; showStale(this.app()); }
    if (r === 'failed' && this.canSave) this.toast('This browser is not saving your game', 'ui.ic_gear');
    this.canSave = r !== 'failed';
  }

  private toast(msg: string, icon = 'ui.ic_check'): void { this.toasts.push([msg, icon]); }
  private calm(): boolean {
    return (this.core.state.settings.calm as boolean | undefined) ?? window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private applySettings(): void {
    const s = this.core.state.settings;
    this.audio.soundOn = s.sound !== false;
    this.audio.musicOn = s.music !== false;
  }

  /** First letter for a new player; what the shop sold for a returning one. */
  private welcome(): void {
    const away = this.core.catchUp();
    if (away.sold > 0) showAway(this.app(), away.sold, away.coins);
    if (!this.core.state.lettersRead.includes('start')) showLetter(this.app(), LETTERS[0]);
  }

  private watchVisibility(): void {
    const leave = () => { this.core.state.lastSeen = Date.now(); this.save(); this.audio.pause(true); };
    const onChange = () => {
      if (document.hidden) { leave(); return; }
      this.audio.pause(false);
      if (this.slot.stale) this.save();
      if (this.frozen) return;
      const away = this.core.catchUp();
      if (!away.sold) return;
      if (away.seconds >= AWAY_CARD_SEC) showAway(this.app(), away.sold, away.coins);
      else this.toast(`Sold ${away.sold} fish for ${fmt(away.coins)}`, 'ui.coin');
    };
    document.addEventListener('visibilitychange', onChange);
    window.addEventListener('pagehide', leave);
  }

  private reset(): void {
    const settings = this.core.state.settings;
    this.slot.save({ ...createDefaultState(), settings });
    this.frozen = true; // or the save on leaving would bring the old game back
    location.reload();
  }

  private buildHeader(): void {
    const box = this.add.container(0, 0).setDepth(20);
    box.add(panel(this, 14, 10, 150, 42, THEME.hex.paper, 15, 0.96));
    box.add(art(this, 'ui.coin', 36, 31, 28));
    this.coinText = title(this, 56, 31, '0', 20).setOrigin(0, 0.5);
    box.add(this.coinText);
    box.add(panel(this, 172, 10, 146, 42, THEME.hex.paper, 15, 0.96));
    this.coolerText = text(this, 245, 31, '', 15);
    box.add(this.coolerText);
    box.add(new Button(this, 350, 31, 52, 44, '', () => { if (!this.modals.open) showSettings(this.app(), () => this.reset(), __BUILD_ID__); }, { look: 'plain', icon: 'ui.ic_gear' }).root);
  }

  private buildTabs(): void {
    const box = this.add.container(0, 0).setDepth(20);
    box.add(blocker(this, 0, TAB_Y, W, TAB_H));
    box.add(this.add.graphics().fillStyle(THEME.hex.ink, 0.08).fillRect(0, TAB_Y - 3, W, 3).fillStyle(THEME.hex.paper, 1).fillRect(0, TAB_Y, W, TAB_H));
    const w = W / TABS.length;
    TABS.forEach((t, i) => {
      const x = w * i + w / 2, bg = this.add.graphics(), dot = this.add.circle(x + 18, TAB_Y + 14, 5.5, THEME.hex.accent).setStrokeStyle(2, 0xffffff).setVisible(false);
      bg.fillStyle(THEME.hex.slot, 1).fillRoundedRect(x - w / 2 + 4, TAB_Y + 7, w - 8, TAB_H - 16, 16);
      const hit = blocker(this, x - w / 2, TAB_Y, w, TAB_H).on('pointerdown', () => { if (this.tab !== t.id) this.audio.play('tap'); this.showTab(t.id); });
      box.add([bg, art(this, t.icon, x, TAB_Y + 29, 28), fit(text(this, x, TAB_Y + 55, t.label, 13), w - 10), dot, hit]);
      this.tabParts.set(t.id, { bg, dot });
    });
  }

  private buildToast(): void {
    this.toastIcon = art(this, 'ui.coin', 28, 22, 28);
    this.toastText = text(this, 50, 22, '', 15).setOrigin(0, 0.5);
    this.toastBox = this.add.container(20, 60, [panel(this, 0, 0, 350, 44, 0xfffdf7, 15), this.toastIcon, this.toastText]).setDepth(60).setVisible(false);
  }

  private showTab(id: TabId): void {
    if (id !== this.tab) (this.views[this.tab] as View).onLeave?.();
    this.tab = id;
    this.toastBox.setY(this.toastY);
    for (const t of TABS) {
      this.views[t.id].root.setVisible(t.id === id);
      this.tabParts.get(t.id)!.bg.setVisible(t.id === id);
    }
    this.refresh();
  }

  private refresh(): void {
    this.dirty = false;
    this.applySettings();
    const { core } = this, n = core.coolerCount;
    this.coolerText.setText(`Cooler ${n}/${core.coolerCapacity}`).setColor(core.coolerFull ? THEME.accent : THEME.ink);
    this.tabParts.get('harbour')!.dot.setVisible(UPGRADE_IDS.some((id) => core.canBuy(id)));
    this.tabParts.get('shop')!.dot.setVisible(!!core.wishFish);
    this.tabParts.get('logbook')!.dot.setVisible(core.unreadLetters > 0);
    this.views[this.tab].refresh();
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.25); // a pause in the background is handled by catchUp()
    this.audio.night = this.core.night;
    this.audio.update();
    this.views.fish.update(dt);
    if (this.tab !== 'fish') (this.views[this.tab] as View).update?.(dt);
    this.core.tick(dt);
    if (!this.shopPaused) for (const sale of this.core.tickShop(dt)) this.onSale(sale);
    this.announce();
    // these screens rebuild their buttons: not while a finger is on one
    const rebuilds = this.tab === 'harbour' || this.tab === 'logbook';
    if (this.dirty && !(rebuilds && this.input.manager.pointers.some((p) => p.isDown))) this.refresh();
    this.easeCoins(dt);
    this.runToasts(dt);
  }

  private onSale(sale: Sale): void {
    this.audio.play('coin');
    if (this.tab === 'shop') this.views.shop.playSale(sale);
    if (sale.finished) this.toast(`Request filled: +${fmt(sale.finished.bonus)} bonus`, 'ui.heart');
    else if (this.tab !== 'shop') this.popCoins(sale.price);
  }

  /** "+42" next to the purse when the shop sells while you are elsewhere. */
  private popCoins(n: number): void {
    const t = title(this, 156, 31, `+${fmt(n)}`, 16, THEME.good).setOrigin(1, 0.5).setDepth(21);
    this.lastPop = t.text;
    this.tweens.add({ targets: t, alpha: { from: 1, to: 0 }, y: this.calm() ? 31 : 20, delay: 700, duration: 600, onComplete: () => t.destroy() });
  }

  /** Tell the player what just happened. Cards wait until no fish is on the line and no catch is open. */
  private announce(): void {
    const night = isNight(this.core.state.clock);
    if (night !== this.wasNight) {
      this.wasNight = night;
      if (this.core.firstTime(night ? 'night' : 'morning')) this.toast(night ? 'Night falls. Different fish are biting' : 'Morning! The day fish are back', night ? 'ui.ic_moon' : 'ui.ic_sun');
    }
    const s = this.views.fish.session, hint = this.views.fish.hint;
    if (this.tab === 'fish' && (!s.canCast || hint.cardVisible || hint.leaping)) return;
    for (const e of this.core.takeEvents()) {
      if (e.type === 'goal') { this.audio.play('goal'); this.toast(`${e.goal.title}: +${fmt(e.goal.reward)}`, 'ui.trophy'); }
      else if (e.type === 'letter') showLetter(this.app(), e.letter);
      else if (e.type === 'story') showStory(this.app(), e.customer);
      else if (e.type === 'wish') this.toast(`${CUSTOMERS.find((c) => c.id === e.wish.customer)!.name} has a wish. See the shop`, customerArt(e.wish.customer));
      else if (e.type === 'request' && this.core.firstTime('request')) this.toast('A customer has a request. See the shop', 'ui.ic_shop');
    }
  }

  private easeCoins(dt: number): void {
    const target = this.core.state.coins;
    if (this.coinShown !== target) {
      const step = Math.max(1, Math.ceil(Math.abs(target - this.coinShown) * Math.min(1, dt * 8)));
      this.coinShown = target > this.coinShown ? Math.min(target, this.coinShown + step) : Math.max(target, this.coinShown - step);
    }
    const s = fmt(this.coinShown);
    if (this.coinText.text !== s) fit(this.coinText.setText(s), 100);
  }

  private get toastY(): number { return this.tab === 'harbour' || this.tab === 'logbook' ? TOAST_LOW_Y : this.tab === 'shop' && this.core.state.wish ? TOAST_Y + 36 : TOAST_Y; }

  private runToasts(dt: number): void {
    if (this.toastLeft > 0) {
      this.toastLeft -= dt;
      if (this.toastLeft <= 0) this.toastBox.setVisible(false);
      return;
    }
    if (this.modals.open) return;
    const next = this.toasts.shift();
    if (!next) return;
    fit(this.toastText.setText(next[0]), 288);
    setArt(this.toastIcon, next[1], next[1].startsWith('fish') ? 40 : 26);
    this.toastBox.setVisible(true).setAlpha(0).setY(this.toastY - 12);
    this.tweens.add({ targets: this.toastBox, alpha: 1, y: this.toastY, duration: 180, ease: 'Cubic.easeOut' });
    this.toastLeft = this.toasts.length > 2 ? 1.4 : 2.4;
  }

  /** Hooks for the end-to-end tests; only with ?debug=1. */
  private exposeDebug(): void {
    const { core, views, modals } = this;
    window.__debug = {
      state: () => JSON.parse(JSON.stringify(core.state)),
      give: (patch) => { Object.assign(core.state, patch); core.setSetting('debug', true); },
      phase: () => views.fish.session.phase,
      forceBite: () => views.fish.session.forceBite(),
      forceCatch: () => views.fish.forceCatch(),
      forceChest: () => { views.fish.session.chest = { at: 0.82, got: 0 }; },
      gild: () => { for (const s of this.core.school.shadows) s.fish.golden = true; },
      hint: () => views.fish.hint,
      waters: () => watersLoaded(this.textures),
      tab: () => this.tab,
      modal: () => modals.open,
      closeModal: () => modals.close(),
      toast: () => ({ visible: this.toastBox.visible, text: this.toastText.text }),
      lastPop: () => this.lastPop,
      saleInFlight: () => views.shop.inFlight,
      pauseShop: (p) => { this.shopPaused = p; },
      upgradeButton: (id) => views.harbour.buttonAt(id),
      logbook: (p) => views.logbook.open(p as 'Fish'),
    };
  }
}

declare global {
  interface Window {
    __debug?: {
      state(): unknown;
      give(patch: Record<string, unknown>): void;
      phase(): string;
      waters(): string[];
      forceBite(): boolean;
      forceCatch(): boolean;
      forceChest(): void;
      gild(): void;
      hint(): FishView['hint'];
      tab(): string;
      modal(): string | null;
      closeModal(): void;
      toast(): { visible: boolean; text: string };
      lastPop(): string;
      saleInFlight(): number;
      pauseShop(paused: boolean): void;
      upgradeButton(id: UpgradeId): { x: number; y: number; enabled: boolean } | null;
      logbook(page: string): void;
    };
  }
}
