import { isGiant } from '../game/fish';
import type Phaser from 'phaser';
import { RARITY_COLOR, RARITY_TINT, THEME, art, customerArt, fishSmallArt } from '../art/manifest';
import { CUSTOMERS, STORY_HEARTS } from '../data/customers';
import { FISH, speciesInRegion } from '../data/fish';
import { GOALS } from '../data/goals';
import { LETTERS } from '../data/letters';
import { getRarity } from '../data/rarities';
import { REGIONS } from '../data/regions';
import { getUpgrade } from '../data/upgrades';
import type { App, View } from '../ui/app';
import { Button, HEADER_H, ScrollArea, TAB_Y, W, blocker, drawBar, fit, fmt, panel, text, title, wrap } from '../ui/kit';
import { showFish, showLetter } from './cards';

const PAGES = ['Fish', 'Goals', 'Letters', 'Regulars'] as const;
type Page = (typeof PAGES)[number];
const TOP = 122;
const CELL = { w: 116, h: 112, gap: 6 };

export class LogbookView implements View {
  readonly root: Phaser.GameObjects.Container;
  private readonly scroll: ScrollArea;
  private readonly tabs: Phaser.GameObjects.Container;
  private page: Page = 'Fish';

  constructor(private readonly app: App) {
    const { scene } = app;
    const bg = scene.add.rectangle(0, 0, W, 844, THEME.hex.paperDeep).setOrigin(0, 0);
    this.scroll = new ScrollArea(scene, TOP, TAB_Y, () => this.root.visible && !app.modals.open);
    const strip = scene.add.rectangle(0, 0, W, TOP - 2, THEME.hex.paperDeep).setOrigin(0, 0);
    this.tabs = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [bg, this.scroll.content, strip, blocker(scene, 0, 0, W, TOP - 2), this.tabs]);
    this.refresh();
  }

  update(dt: number): void { this.scroll.update(dt); }

  open(page: Page): void {
    this.page = page;
    this.scroll.toTop();
    this.refresh();
  }

  refresh(): void {
    const { scene, core } = this.app;
    this.tabs.removeAll(true);
    PAGES.forEach((p, i) => {
      const x = 14 + 45 + i * 90.7;
      this.tabs.add(new Button(scene, x, HEADER_H + 32, 88, 46, p, () => this.open(p), { look: p === this.page ? 'primary' : 'plain', size: 15 }).root);
      if (p === 'Letters' && core.unreadLetters) this.tabs.add(scene.add.circle(x + 38, HEADER_H + 13, 6, THEME.hex.accent).setStrokeStyle(2, 0xffffff));
    });
    this.scroll.content.removeAll(true);
    this.scroll.setHeight({ Fish: () => this.fish(), Goals: () => this.goals(), Letters: () => this.letters(), Regulars: () => this.regulars() }[this.page]() + 14);
  }

  private put<T extends Phaser.GameObjects.GameObject>(o: T): T { this.scroll.content.add(o); return o; }

  private fish(): number {
    const { scene, core } = this.app, { dex } = core.state;
    let y = 16;
    this.put(text(scene, W / 2, y, `${Object.keys(dex).length} of ${FISH.length} fish found`, 14, THEME.soft));
    y += 18;
    for (const [ri, r] of REGIONS.entries()) {
      const open = core.regionOpen(r.id), list = speciesInRegion(r.id);
      this.put(title(scene, 18, y + 16, r.name, 19).setOrigin(0, 0.5));
      this.put(text(scene, 372, y + 17, open ? r.subtitle : `Needs the ${getUpgrade('boat').tiers[ri].name}`, 13, THEME.soft).setOrigin(1, 0.5));
      y += 34;
      list.forEach((sp, i) => {
        const x = 14 + (i % 3) * (CELL.w + CELL.gap + 1), cy = y + Math.floor(i / 3) * (CELL.h + CELL.gap), got = dex[sp.id];
        this.put(panel(scene, x, cy, CELL.w, CELL.h, got ? RARITY_TINT[sp.rarity] : THEME.hex.paper, 14));
        const pic = this.put(art(scene, fishSmallArt(sp.id), x + CELL.w / 2, cy + 36, 102));
        if (!got) pic.setTintFill(open ? 0xb8a78c : 0xd3c5ab);
        this.put(fit(title(scene, x + CELL.w / 2, cy + 76, got ? sp.name : '???', 14), CELL.w - 12));
        if (core.state.golds[sp.id]) this.put(art(scene, 'ui.sparkle', x + CELL.w - 16, cy + 16, 24)).setTint(0xe0a020);
        if (got && sp.rarity !== 'legendary' && isGiant({ speciesId: sp.id, sizeCm: got.bestSizeCm })) this.put(art(scene, 'ui.trophy', x + 17, cy + 17, 22));
        const when = sp.when && !r.dark ? (sp.when === 'night' ? ', night' : ', day') : '';
        this.put(fit(text(scene, x + CELL.w / 2, cy + 95, `${getRarity(sp.rarity).label}${got ? '' : when}`, 13, RARITY_COLOR[sp.rarity]), CELL.w - 10));
        this.tapZone(x, cy, CELL.w, CELL.h, () => showFish(this.app, sp.id));
      });
      y += 2 * (CELL.h + CELL.gap) + 8;
    }
    return y;
  }

  /** A tap that ignores drags, for things inside the scrolling page. */
  private tapZone(x: number, y: number, w: number, h: number, fn: () => void): void {
    this.put(new Button(this.app.scene, x + w / 2, y + h / 2, w, h, '', fn, { look: 'quiet' }).root).setAlpha(0.35);
  }

  private goals(): number {
    const { scene, core } = this.app;
    const order = [...GOALS].sort((a, b) => Number(core.state.goals.includes(a.id)) - Number(core.state.goals.includes(b.id)));
    order.forEach((g, i) => {
      const y = 6 + i * 70, done = core.state.goals.includes(g.id), v = core.goalValue(g);
      this.put(panel(scene, 14, y, 362, 62, THEME.hex.paper, 14, done ? 0.6 : 1));
      this.put(fit(title(scene, 30, y + 21, g.title, 16, done ? THEME.soft : THEME.ink).setOrigin(0, 0.5), 230));
      if (done) { this.put(text(scene, 30, y + 43, 'Done', 14, THEME.good).setOrigin(0, 0.5)); this.put(art(scene, 'ui.ic_check', 348, y + 31, 24)); return; }
      drawBar(this.put(scene.add.graphics()), 30, y + 39, 170, 8, v / g.target);
      this.put(text(scene, 210, y + 43, `${v}/${g.target}`, 13, THEME.soft).setOrigin(0, 0.5));
      this.put(art(scene, 'ui.coin', 290, y + 31, 20));
      this.put(text(scene, 304, y + 31, fmt(g.reward), 15).setOrigin(0, 0.5));
    });
    return order.length * 70;
  }

  private letters(): number {
    const { scene, core } = this.app, got = LETTERS.filter((l) => core.state.letters.includes(l.id));
    const newest = [...got].sort((a, b) => core.state.letters.indexOf(b.id) - core.state.letters.indexOf(a.id));
    newest.forEach((l, i) => {
      const y = 6 + i * 76, unread = !core.state.lettersRead.includes(l.id);
      this.put(panel(scene, 14, y, 362, 68, THEME.hex.paper, 14));
      this.put(art(scene, 'ui.letter', 50, y + 33, 50));
      this.put(fit(title(scene, 86, y + 25, l.title, 17).setOrigin(0, 0.5), 270));
      this.put(text(scene, 86, y + 47, unread ? 'Unopened' : 'From Grandma', 14, unread ? THEME.accent : THEME.soft).setOrigin(0, 0.5));
      this.tapZone(14, y, 362, 68, () => showLetter(this.app, l));
    });
    this.put(text(scene, W / 2, newest.length * 76 + 20, `${got.length} of ${LETTERS.length} letters`, 14, THEME.soft));
    return newest.length * 76 + 36;
  }

  private regulars(): number {
    const { scene, core } = this.app;
    let y = 6;
    for (const c of CUSTOMERS) {
      const hearts = core.state.friends[c.id] ?? 0, lines = c.story.filter((_, i) => hearts >= STORY_HEARTS[i]), next = STORY_HEARTS.find((h) => h > hearts);
      const body = text(scene, 96, y + 62, [...lines, next ? `${next - hearts} more heart${next - hearts > 1 ? 's' : ''} to hear more.` : ''].filter(Boolean).join('\n\n'), 14, THEME.soft, wrap(264, 'left')).setOrigin(0, 0);
      const h = Math.max(112, 62 + body.height + 14);
      this.put(panel(scene, 14, y, 362, h, THEME.hex.paper, 16));
      this.put(art(scene, customerArt(c.id), 52, y + 56, 58));
      this.put(title(scene, 96, y + 22, c.name, 18).setOrigin(0, 0.5));
      this.put(text(scene, 96, y + 44, c.role, 13, THEME.soft).setOrigin(0, 0.5));
      this.put(art(scene, 'ui.heart', 326, y + 22, 18));
      this.put(text(scene, 342, y + 22, String(hearts), 16).setOrigin(0, 0.5));
      this.put(body);
      y += h + 10;
    }
    return y;
  }
}
