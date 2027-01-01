import type Phaser from 'phaser';
import { RARITY_COLOR, RARITY_TINT, THEME, art, customerArt, fishArt, fishSmallArt, thumbArt, treasureArt } from '../art/manifest';
import { CUSTOMERS, STORY_HEARTS } from '../data/customers';
import { getSpecies, speciesInRegion } from '../data/fish';
import type { LetterDef } from '../data/letters';
import { getRarity } from '../data/rarities';
import { REGIONS, getRegion, type RegionId } from '../data/regions';
import type { TreasureDef } from '../data/treasures';
import { getUpgrade } from '../data/upgrades';
import { GIANT_FACTOR, isGiant } from '../game/fish';
import { FIGHT } from '../game/fishing';
import type { App } from '../ui/app';
import { Button, fit, fmt, text, title, wrap } from '../ui/kit';

const L = -171 + 24; // left edge of the text inside a card

/** A strip cut from a region's painting, with rounded corners drawn over it. */
function postcard(scene: Phaser.Scene, id: string, x: number, y: number, w: number, h: number, from = 158): Phaser.GameObjects.Image {
  const img = art(scene, thumbArt(id), x, y, w).setOrigin(0, 0), k = img.width / 390;
  img.setCrop(0, from * k, img.width, (h / w) * 390 * k);
  return img.setY(y - from * (w / 390));
}

export function showLetter(app: App, letter: LetterDef): void {
  app.modals.show(`letter:${letter.id}`, (c) => {
    app.audio.play('letter');
    c.add(art(c.scene, 'ui.letter', 0, 50, 64));
    c.add(fit(title(c.scene, 0, 104, letter.title, 23), 300));
    const body = c.add(text(c.scene, L, 132, letter.body, 17, THEME.ink, { ...wrap(294, 'left'), fontFamily: THEME.title, fontStyle: 'normal', lineSpacing: 5 }).setOrigin(0, 0));
    const y = 132 + body.height + 46;
    c.button(y, letter.id === 'start' ? 'Start fishing' : letter.id === 'end' ? 'Keep the shop open' : 'Put it in the logbook');
    return y + 42;
  }, () => app.core.readLetter(letter.id));
}

export function showStory(app: App, customer: string): void {
  const who = CUSTOMERS.find((x) => x.id === customer)!, hearts = app.core.state.friends[customer] ?? 0;
  const i = STORY_HEARTS.filter((h) => hearts >= h).length - 1;
  app.modals.show(`story:${customer}`, (c) => {
    c.add(art(c.scene, customerArt(customer), 0, 92, 92));
    c.add(title(c.scene, 0, 184, who.name, 23));
    c.add(art(c.scene, 'ui.heart', -16, 210, 18));
    c.add(text(c.scene, 4, 210, String(hearts), 15).setOrigin(0, 0.5));
    const body = c.add(text(c.scene, 0, 232, who.story[Math.max(0, i)], 17, THEME.ink, { ...wrap(290), lineSpacing: 5 }).setOrigin(0.5, 0));
    const y = 232 + body.height + 46;
    c.button(y, 'Lovely');
    return y + 42;
  });
}

export function showFish(app: App, id: string): void {
  const sp = getSpecies(id)!, got = app.core.state.dex[id], region = getRegion(sp.region);
  const when = sp.when && !region.dark ? (sp.when === 'night' ? 'Bites only at night' : 'Bites only by day') : 'Bites at any time';
  app.modals.show(`fish:${id}`, (c) => {
    c.add(c.scene.add.graphics().fillStyle(RARITY_TINT[sp.rarity], 1).fillRoundedRect(L, 24, 294, 170, 16));
    const pic = c.add(art(c.scene, got ? fishArt(id) : fishSmallArt(id), 0, 109, 270));
    if (!got) pic.setTintFill(0xb8a78c);
    c.add(fit(title(c.scene, 0, 218, got ? sp.name : '???', 25), 296));
    c.add(text(c.scene, 0, 246, `${getRarity(sp.rarity).label}, ${region.name}`, 15, RARITY_COLOR[sp.rarity]));
    const kept = app.core.state.aquarium[id];
    const unknown = sp.rarity === 'legendary' ? (app.core.rumourHeard(sp.region) ? 'It is out there. Keep casting.' : 'Meet the five other fish here first.') : app.core.regionOpen(sp.region) ? 'Not caught yet.' : `You need the ${getUpgrade('boat').tiers[REGIONS.indexOf(region)].name} to get there.`;
    const lines = got ? [sp.fact, '', `Caught ${got.count}, biggest ${got.bestSizeCm} cm`, sp.rarity === 'legendary' ? '' : isGiant({ speciesId: id, sizeCm: got.bestSizeCm }) ? 'That one is trophy size!' : `Trophy size: ${Math.ceil(sp.avgSizeCm * GIANT_FACTOR * 10) / 10} cm`, `${when}. ${FIGHT[sp.fight].label}.`, app.core.state.golds[id] ? `Golden ones: ${app.core.state.golds[id]}` : '', kept ? `In your tank: ${app.core.state.goldTank.includes(id) ? 'golden, ' : ''}${kept} cm` : ''].filter((l, i) => l || i === 1) : [unknown, '', `${when}.`];
    const body = c.add(text(c.scene, 0, 268, lines.join('\n').trim(), 16, THEME.soft, wrap(290)).setOrigin(0.5, 0));
    const y = 268 + body.height + 42;
    c.button(y, 'Close', undefined, 'plain');
    return y + 40;
  });
}

function sail(app: App, id: RegionId): void {
  app.core.setRegion(id);
  app.audio.play('splash');
  app.go('fish');
}

export function showTravel(app: App): void {
  app.modals.show('travel', (c) => {
    c.add(title(c.scene, 0, 34, 'Where to?', 24));
    REGIONS.forEach((r, i) => {
      const y = 62 + i * 76, open = app.core.regionOpen(r.id), here = app.core.state.region === r.id;
      const list = speciesInRegion(r.id), found = list.filter((f) => app.core.state.dex[f.id]).length;
      const pic = c.add(postcard(c.scene, r.id, L, y, 294, 68, 158));
      c.add(c.scene.add.graphics().lineStyle(8, THEME.hex.paper, 1).strokeRoundedRect(L - 4, y - 4, 302, 76, 16)); // rounds the corners
      if (!open) pic.setTint(0x8f8f8f).setAlpha(0.55);
      c.add(c.scene.add.graphics().fillStyle(THEME.hex.paper, here ? 0.97 : 0.88).fillRoundedRect(L + 6, y + 8, 196, 52, 12));
      c.add(fit(title(c.scene, L + 18, y + 25, r.name, 18).setOrigin(0, 0.5), 170));
      c.add(fit(text(c.scene, L + 18, y + 46, open ? `${found}/${list.length} fish${here ? ', you are here' : ''}` : `Needs the ${getUpgrade('boat').tiers[i].name}`, 13, THEME.soft).setOrigin(0, 0.5), 176));
      if (!open) c.add(art(c.scene, 'ui.ic_lock', 120, y + 34, 28));
      else if (!here) c.add(new Button(c.scene, 104, y + 34, 74, 46, 'Sail', () => { c.close(); sail(app, r.id); }, { size: 16 }).root);
    });
    const y = 62 + REGIONS.length * 76 + 34;
    c.button(y, 'Stay here', undefined, 'plain');
    return y + 40;
  });
}

export function showNewWaters(app: App, id: RegionId): void {
  const r = getRegion(id), boat = getUpgrade('boat').tiers[REGIONS.indexOf(r)].name;
  app.modals.show('new-waters', (c) => {
    c.add(postcard(c.scene, id, L, 24, 294, 180, 128));
    c.add(c.scene.add.graphics().lineStyle(8, THEME.hex.paper, 1).strokeRoundedRect(L - 4, 20, 302, 188, 18));
    c.add(text(c.scene, 0, 226, `The ${boat.toLowerCase()} is yours`, 15, THEME.soft));
    c.add(fit(title(c.scene, 0, 254, r.name, 28), 294));
    c.add(text(c.scene, 0, 300, `Six new fish to find. They sell for about ${r.priceMult / REGIONS[REGIONS.indexOf(r) - 1].priceMult >= 1.75 ? 'twice' : 'half as much again'} what the last ones did.`, 16, THEME.soft, wrap(284)));
    c.button(364, 'Sail there now', () => { c.close(); sail(app, id); });
    c.button(420, 'Later', undefined, 'quiet');
    return 456;
  });
}

export function showAway(app: App, sold: number, coins: number): void {
  app.modals.show('away', (c) => {
    c.add(art(c.scene, 'ui.up_counter', 0, 66, 84));
    c.add(title(c.scene, 0, 130, 'Welcome back', 25));
    c.add(text(c.scene, 0, 172, `The shop sold ${sold} fish while you were away.`, 16, THEME.soft, wrap(280)));
    c.add(art(c.scene, 'ui.coin', -46, 218, 30));
    c.add(title(c.scene, -24, 218, `+${fmt(coins)}`, 24).setOrigin(0, 0.5));
    c.button(278, 'Thanks!');
    return 320;
  });
}

export function showSettings(app: App, onReset: () => void, version: string): void {
  const toggles: Array<[string, string, string, boolean]> = [['sound', 'Sound effects', '', true], ['music', 'Music', '', true], ['calm', 'Calm motion', 'Less movement on screen', app.calm()]];
  app.modals.show('settings', (c) => {
    c.add(title(c.scene, 0, 36, 'Settings', 24));
    toggles.forEach(([key, name, note, def], i) => {
      const y = 88 + i * 60, on = () => (app.core.state.settings[key] as boolean | undefined) ?? def;
      c.add(title(c.scene, L, y - (note ? 9 : 0), name, 18).setOrigin(0, 0.5));
      if (note) c.add(text(c.scene, L, y + 13, note, 13, THEME.soft).setOrigin(0, 0.5));
      const b: Button = new Button(c.scene, 108, y, 78, 46, on() ? 'On' : 'Off', () => { app.core.setSetting(key, !on()); b.setLabel(on() ? 'On' : 'Off'); }, { look: 'plain', size: 17 });
      c.add(b.root);
    });
    c.add(text(c.scene, 0, 262, app.saving() ? 'Your game is saved on this phone only.' : 'This browser is not saving your game.', 14, app.saving() ? THEME.soft : THEME.accent));
    c.button(306, 'Done');
    c.button(364, 'Start over', () => { c.close(); confirmReset(app, onReset); }, 'quiet');
    c.add(text(c.scene, 0, 404, `Version ${version}`, 13, THEME.soft));
    return 424;
  });
}

function confirmReset(app: App, onReset: () => void): void {
  app.modals.show('reset', (c) => {
    c.add(title(c.scene, 0, 40, 'Start over?', 24));
    c.add(text(c.scene, 0, 92, 'This erases your coins, boats, fish and letters. It can\'t be undone.', 16, THEME.soft, wrap(284)));
    c.button(158, 'Keep my game');
    c.button(216, 'Erase everything', () => { c.close(); onReset(); }, 'plain');
    return 258;
  });
}

/** Another tab has saved since: this one is out of date and must not save again. */
export function showStale(app: App): void {
  app.modals.show('stale', (c) => {
    c.add(title(c.scene, 0, 40, 'Open somewhere else', 24));
    c.add(text(c.scene, 0, 92, 'You played on in another tab. Load that game here?', 16, THEME.soft, wrap(284)));
    c.button(158, 'Play here', () => location.reload());
    return 200;
  });
}

export function showChest(app: App, found: { treasure?: TreasureDef; coins?: number }): void {
  const t = found.treasure;
  app.modals.show('chest', (c) => {
    app.audio.play('goal');
    c.add(text(c.scene, 0, 30, t ? 'In the chest' : 'The chest is full of coins', 15, THEME.soft));
    c.add(art(c.scene, t ? treasureArt(t.id) : 'ui.chest', 0, 112, 120));
    c.add(fit(title(c.scene, 0, 200, t ? t.name : `+${fmt(found.coins ?? 0)}`, 25), 296));
    c.add(text(c.scene, 0, 244, t ? t.text : 'You already have every treasure.', 16, THEME.soft, wrap(284)));
    if (t) c.add(text(c.scene, 0, 286, `It is in your aquarium now. ${app.core.state.treasures.length} of 8.`, 14, THEME.good));
    c.button(334, 'Lovely');
    return 376;
  });
}
