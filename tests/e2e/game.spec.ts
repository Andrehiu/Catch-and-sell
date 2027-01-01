import { expect, test, type Page } from '@playwright/test';

const SHOT = 'docs/screenshots/v1.3';
const ACTION = { x: 195, y: 718 };
const AGAIN = { x: 279, y: 718 };
const KEEP = { x: 112, y: 718 };
const TABS = ['fish', 'shop', 'harbour', 'aquarium', 'logbook'];

const dbg = <T>(page: Page, fn: string, ...args: unknown[]) => page.evaluate(([f, a]) => (window as any).__debug[f as string](...(a as unknown[])), [fn, args] as const) as Promise<T>;
const state = (page: Page) => dbg<any>(page, 'state');
const hint = (page: Page) => dbg<any>(page, 'hint');
const goTab = (page: Page, name: string) => page.mouse.click(39 + 78 * TABS.indexOf(name), 802);
const ready = (page: Page) => page.waitForFunction(() => !!(window as any).__debug);
const closeAll = async (page: Page) => {
  await expect(async () => {
    if (await dbg(page, 'modal')) await dbg(page, 'closeModal');
    expect(await dbg(page, 'modal')).toBeNull();
  }).toPass();
  await page.waitForTimeout(400); // taps are ignored just after a card closes
};

async function hookOne(page: Page, castY = ACTION.y) {
  await page.mouse.click(ACTION.x, castY);
  await page.waitForFunction(() => ['waiting', 'bite'].includes((window as any).__debug.phase()));
  // debug mode bites within 0.3 s and the bite lasts 1.5 s, so tap until the hook takes
  await expect(async () => {
    if ((await dbg(page, 'phase')) === 'waiting') await dbg(page, 'forceBite');
    if ((await dbg(page, 'phase')) === 'bite') await page.mouse.click(195, 420);
    expect(await dbg(page, 'phase')).toBe('reeling');
  }).toPass({ timeout: 10_000 });
}
async function catchOne(page: Page) {
  await hookOne(page);
  await dbg(page, 'forceCatch');
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?debug=1&seed=5');
  await ready(page);
});

test('a new player gets the first letter, then can fish', async ({ page }) => {
  expect(await dbg(page, 'modal')).toBe('letter:start');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/letter.png` });
  await page.mouse.click(195, 632);
  await page.waitForFunction(() => (window as any).__debug.modal() === null);
  await page.reload();
  await ready(page);
  expect(await dbg(page, 'modal')).toBeNull(); // read once
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOT}/fish.png` });
  await hookOne(page);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SHOT}/reeling.png` });
});

test('a dropped picture offers another try instead of broken art', async ({ page }) => {
  let broken = true;
  await page.route('**/art/scene_coral_bay.webp', (r) => (broken ? r.abort() : r.continue()));
  await page.reload();
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => !!(window as any).__debug)).toBe(false); // the game waits
  broken = false;
  await page.mouse.click(195, 844 / 2 + 108);
  await ready(page);
});

test('every tab opens', async ({ page }) => {
  await closeAll(page);
  for (const name of TABS) {
    await goTab(page, name);
    expect(await dbg(page, 'tab')).toBe(name);
  }
});

test('holding reels in without the debug catch', async ({ page }) => {
  await closeAll(page);
  await hookOne(page);
  // play the fight like a person: hold while the needle is left of the green zone
  let down = false;
  for (let i = 0; i < 900 && (await dbg(page, 'phase')) === 'reeling'; i++) {
    const h = await hint(page), want = h.needle < h.zone;
    if (want !== down) { down = want; if (want) { await page.mouse.move(120, 500); await page.mouse.down(); } else await page.mouse.up(); }
    await page.waitForTimeout(15);
  }
  if (down) await page.mouse.up();
  expect(await dbg(page, 'phase')).toBe('result');
});

test('catch, sell, and keep it all after a reload', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await catchOne(page);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/catch.png` });
  expect((await state(page)).cooler.length).toBe(1);
  await page.mouse.click(AGAIN.x, AGAIN.y); // back to the water, to choose the next shadow
  await page.waitForFunction(() => !(window as any).__debug.hint().cardVisible && (window as any).__debug.hint().castEnabled);
  await goTab(page, 'shop');
  await dbg(page, 'pauseShop', false);
  await page.waitForFunction(() => (window as any).__debug.saleInFlight() > 0);
  await page.waitForFunction(() => { const s = (window as any).__debug.state(); return s.cooler.length === 0 && s.stats.sold === 1; });
  await closeAll(page);
  const saved = await state(page);
  expect(saved.coins).toBeGreaterThan(0);
  expect(saved.today.coins).toBeGreaterThan(0);
  await page.reload();
  await ready(page);
  const after = await state(page);
  expect(after.coins).toBe(saved.coins);
  expect(after.dex).toEqual(saved.dex);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('catchandsell.save.v1')!).version)).toBe(1);
});

test('a busy thumb cannot close the catch card unread', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await hookOne(page);
  await page.mouse.move(AGAIN.x, AGAIN.y);
  await page.mouse.down();
  await dbg(page, 'forceCatch');
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
  await page.waitForTimeout(700);
  await page.mouse.up(); // a hold that began while reeling
  await page.waitForTimeout(200);
  const h = await hint(page);
  expect(h.cardVisible).toBe(true);
  expect(h.cardName).not.toBe('');
});

test('a kept fish moves to the aquarium instead of the shop', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await catchOne(page);
  expect((await hint(page)).canKeep).toBe(true);
  await page.waitForTimeout(700);
  await page.mouse.click(KEEP.x, KEEP.y);
  await page.waitForFunction(() => Object.keys((window as any).__debug.state().aquarium).length === 1);
  expect((await state(page)).cooler).toEqual([]);
});

test('a full cooler stops casting until the shop sells', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await page.evaluate(() => (window as any).__debug.give({ cooler: Array.from({ length: 10 }, () => ({ speciesId: 'yellowstripe_scad', sizeCm: 16 })) }));
  await page.waitForFunction(() => (window as any).__debug.hint().label === 'Cooler full');
  expect((await hint(page)).castEnabled).toBe(false);
  await page.mouse.click(ACTION.x, ACTION.y);
  expect(await dbg(page, 'phase')).toBe('idle');
  await dbg(page, 'pauseShop', false);
  await page.waitForFunction(() => (window as any).__debug.hint().castEnabled);
  expect(await dbg(page, 'lastPop')).toMatch(/^\+\d+$/); // sold while looking at another screen
});

test('buying a boat opens new waters and sails there', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { coins: 50_000 });
  await goTab(page, 'harbour');
  await page.waitForFunction(() => (window as any).__debug.upgradeButton('boat')?.enabled);
  const b = await dbg<{ x: number; y: number }>(page, 'upgradeButton', 'boat');
  await page.mouse.click(b.x, b.y);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'new-waters');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/new-waters.png` });
  await page.mouse.click(195, (844 - 456) / 2 + 364);
  await page.waitForFunction(() => (window as any).__debug.state().region === 'north_atlantic');
  expect(await dbg(page, 'tab')).toBe('fish');
});

test('each water loads when you sail there, and only that one stays in memory', async ({ page }) => {
  const errors: string[] = [], sea = ['coral_bay', 'north_atlantic', 'amazon_river', 'frozen_fjord', 'sakura_coast', 'midnight_trench'];
  page.on('pageerror', (e) => errors.push(e.message));
  await closeAll(page);
  await dbg(page, 'give', { upgrades: { boat: 5 } });
  expect(await dbg(page, 'waters')).toEqual(['coral_bay']);
  for (const region of [...sea.slice(1), sea[0]]) {
    await dbg(page, 'give', { region });
    await page.waitForFunction((r) => { const w = (window as any).__debug.waters(); return w.length === 1 && w[0] === r; }, region);
  }
  // quick changes end at the last one asked for
  for (const region of ['sakura_coast', 'amazon_river', 'frozen_fjord']) await dbg(page, 'give', { region });
  await page.waitForFunction(() => String((window as any).__debug.waters()) === 'frozen_fjord');
  await page.reload();
  await ready(page);
  expect(await dbg(page, 'waters')).toEqual(['frozen_fjord']); // the saved game starts there
  expect(errors).toEqual([]);
});

test('a water that fails to load comes when the connection is back', async ({ page }) => {
  await closeAll(page);
  let broken = true;
  await page.route('**/art/scene_north_atlantic.webp', (r) => (broken ? r.abort() : r.continue()));
  await dbg(page, 'give', { upgrades: { boat: 1 }, region: 'north_atlantic' });
  await page.waitForTimeout(1500);
  expect(await dbg(page, 'waters')).toEqual(['coral_bay']); // still a whole picture, not a broken one
  broken = false;
  await page.waitForFunction(() => String((window as any).__debug.waters()) === 'north_atlantic');
});

test('the shop sells while you are away', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await dbg(page, 'give', { cooler: [{ speciesId: 'yellowstripe_scad', sizeCm: 16 }, { speciesId: 'yellowstripe_scad', sizeCm: 17 }] });
  // an hour ago, by the save's own clock; written after the page's own save on leaving
  await page.addInitScript(() => {
    const k = 'catchandsell.save.v1', raw = localStorage.getItem(k);
    if (raw && !sessionStorage.getItem('aged')) { const s = JSON.parse(raw); s.lastSeen -= 3_600_000; localStorage.setItem(k, JSON.stringify(s)); sessionStorage.setItem('aged', '1'); }
  });
  await page.reload();
  await ready(page);
  expect(await dbg(page, 'modal')).toBe('away');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOT}/welcome-back.png` });
  expect((await state(page)).cooler).toEqual([]);
  expect((await state(page)).coins).toBeGreaterThan(0);
});

test('starting over takes two taps and keeps the settings', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { coins: 777, settings: { music: false } });
  const top = (844 - 424) / 2;
  await page.mouse.click(350, 31);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'settings');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/settings.png` });
  await page.mouse.click(195, top + 364);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'reset');
  expect((await state(page)).coins).toBe(777);
  await page.waitForTimeout(700);
  await page.mouse.click(195, (844 - 258) / 2 + 216);
  await page.waitForFunction(() => (window as any).__debug?.state().coins === 0);
  expect((await state(page)).settings.music).toBe(false);
});

test('a corrupt save falls back to a fresh game', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('catchandsell.save.v1', '{oops'));
  await page.reload();
  await ready(page);
  const s = await state(page);
  expect(s.coins).toBe(0);
  expect(s.cooler).toEqual([]);
});

test('a v0.1 save keeps its coins, fish and logbook', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('catchandsell.save.v1.copy')); // v0.1 never wrote one
  await page.addInitScript(() => localStorage.setItem('catchandsell.save.v1', JSON.stringify({
    version: 1, coins: 432, cooler: [], dex: { giant_trevally: { count: 2, bestSizeCm: 88 } }, region: 'coral_bay', today: { date: '2026-01-01', coins: 9 }, upgrades: {}, settings: {},
  })));
  await page.reload();
  await ready(page);
  const s = await state(page);
  expect(s.coins).toBeGreaterThanOrEqual(432); // plus goals already met
  expect(s.dex.giant_trevally).toEqual({ count: 2, bestSizeCm: 88 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('catchandsell.save.v1.before-1.0')!).coins)).toBe(432);
});

/** A save from the middle of the game. */
async function halfway(page: Page) {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await page.evaluate(async () => {
    const load = (p: string) => import(/* @vite-ignore */ p);
    const { FISH } = await load('/src/data/fish.ts'), { GOALS } = await load('/src/data/goals.ts'), { LETTERS } = await load('/src/data/letters.ts');
    const dex: any = {}, aquarium: any = {}, letters = LETTERS.slice(0, 5).map((l: any) => l.id);
    FISH.slice(0, 17).forEach((f: any, i: number) => { dex[f.id] = { count: 20 - i, bestSizeCm: f.avgSizeCm }; if (i < 14) aquarium[f.id] = f.avgSizeCm; });
    (window as any).__debug.give({
      coins: 8450, dex, aquarium, letters, lettersRead: letters.slice(0, 4), goals: GOALS.slice(0, 14).map((g: any) => g.id), upgrades: { boat: 2, rod: 1, bait: 1, cooler: 1, counter: 1 },
      friends: { mei: 4, tomas: 1 }, stats: { caught: 140, sold: 120, earned: 30000, perfect: 6, requests: 5, nightCaught: 30, rareCaught: 12 },
      requests: [{ customer: 'mei', speciesId: FISH[2].id, need: 3, have: 1, bonus: 240 }, { customer: 'cat', speciesId: FISH[8].id, need: 2, have: 0, bonus: 900 }],
      cooler: FISH.slice(0, 11).map((f: any) => ({ speciesId: f.id, sizeCm: f.avgSizeCm })),
    });
  });
  await page.waitForTimeout(300);
  await closeAll(page);
}

test('screens of a player halfway through', async ({ page }) => {
  await halfway(page);
  for (const name of ['shop', 'harbour', 'aquarium', 'logbook']) {
    await goTab(page, name);
    await page.waitForTimeout(400);
    await closeAll(page);
    await page.waitForFunction(() => !(window as any).__debug.toast().visible);
    await page.screenshot({ path: `${SHOT}/${name}.png` });
  }
});

test('the travel map and night of a player halfway through', async ({ page }) => {
  await halfway(page);
  await goTab(page, 'fish');
  await page.mouse.click(317, 91);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'travel');
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${SHOT}/travel.png` });
  await closeAll(page);
  await dbg(page, 'give', { clock: 215 });
  await page.waitForFunction(() => !(window as any).__debug.toast().visible);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOT}/night.png` });
});

test('a double tap buys one upgrade, and taps right after a card do nothing', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { coins: 50_000 });
  await goTab(page, 'harbour');
  await page.waitForFunction(() => (window as any).__debug.upgradeButton('rod')?.enabled);
  const rod = await dbg<{ x: number; y: number }>(page, 'upgradeButton', 'rod');
  await page.mouse.dblclick(rod.x, rod.y, { delay: 40 });
  await page.waitForTimeout(300);
  expect((await state(page)).upgrades.rod).toBe(1);

  await page.mouse.click(350, 31);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'settings');
  await page.waitForTimeout(600);
  const before = (await state(page)).upgrades;
  const bait = await dbg<{ x: number; y: number }>(page, 'upgradeButton', 'bait');
  await dbg(page, 'closeModal');
  await page.mouse.click(bait.x, bait.y);
  await page.waitForTimeout(200);
  expect((await state(page)).upgrades).toEqual(before);
});

test('the older of two tabs stops saving', async ({ page, context }) => {
  await closeAll(page);
  const other = await context.newPage();
  await other.goto('/?debug=1&seed=6');
  await ready(other);
  await dbg(other, 'give', { coins: 4321 });
  await dbg(page, 'give', { coins: 5 });
  await page.waitForFunction(() => (window as any).__debug.modal() === 'stale');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('catchandsell.save.v1')!).coins)).toBe(4321);
});

test('a fight waits while settings or another screen is open', async ({ page }) => {
  await closeAll(page);
  await hookOne(page);
  await page.mouse.click(350, 31);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'settings');
  const before = (await hint(page)).meter;
  await page.waitForTimeout(2500);
  expect((await hint(page)).meter).toBe(before);
  await closeAll(page);
  await goTab(page, 'shop');
  const m = (await hint(page)).meter;
  await page.waitForTimeout(1500);
  expect((await hint(page)).meter).toBe(m);
  expect(await dbg(page, 'phase')).toBe('reeling');
});

test.describe('phone browser with its bars showing', () => {
  test.use({ viewport: { width: 390, height: 690 } });
  test('the layout gets shorter, not smaller', async ({ page }) => {
    const box = (await page.locator('#game canvas').boundingBox())!;
    expect(Math.round(box.width)).toBe(390);
    expect(Math.round(box.height)).toBe(690);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SHOT}/short-letter.png` });
    await closeAll(page);
    await dbg(page, 'pauseShop', true);
    await hookOne(page, 564);
    await dbg(page, 'forceCatch');
    await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SHOT}/short-catch.png` });
    await page.mouse.click(279, 564);
    await page.waitForFunction(() => !(window as any).__debug.hint().cardVisible);
    await page.screenshot({ path: `${SHOT}/short-fish.png` });
    for (const name of ['shop', 'aquarium']) {
      await page.mouse.click(39 + 78 * TABS.indexOf(name), 648);
      expect(await dbg(page, 'tab')).toBe(name);
      await page.waitForTimeout(500);
      await closeAll(page);
      await page.screenshot({ path: `${SHOT}/short-${name}.png` });
    }
    await dbg(page, 'give', { wish: { customer: 'ingrid', kind: 'riddle', value: 'lanternfish', bonus: 390 }, friends: { oba: 9, tomas: 9, cat: 9 } });
    await goTab(page, 'shop');
    await page.mouse.click(39 + 78, 802 - 154);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${SHOT}/short-wish.png` });
  });
});

test('tapping a shadow casts at that fish', async ({ page }) => {
  await closeAll(page);
  await page.waitForFunction(() => (window as any).__debug.hint().shadows.length === 3);
  const s = (await hint(page)).shadows[2];
  await page.mouse.click(s.x, s.y);
  await page.waitForFunction(() => ['waiting', 'bite'].includes((window as any).__debug.phase()));
  expect((await hint(page)).shadows).toHaveLength(2);
  await expect(async () => {
    if ((await dbg(page, 'phase')) === 'waiting') await dbg(page, 'forceBite');
    if ((await dbg(page, 'phase')) === 'bite') await page.mouse.click(195, 420);
    expect(await dbg(page, 'phase')).toBe('reeling');
  }).toPass({ timeout: 10_000 });
  await dbg(page, 'forceCatch');
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
  expect(Object.keys((await state(page)).dex)).toEqual([s.species]);
});

test('a fish you know swims in colour, a new one is a dark shape', async ({ page }) => {
  await closeAll(page);
  await page.waitForFunction(() => (window as any).__debug.hint().shadows.length === 3);
  expect((await hint(page)).shadows.map((s: any) => s.dark)).toEqual([true, true, true]);
  const all = Object.fromEntries((await hint(page)).shadows.map((s: any) => [s.species, { count: 1, best: 20 }]));
  await dbg(page, 'give', { dex: all });
  await page.waitForFunction(() => (window as any).__debug.hint().shadows.some((s: any) => !s.dark));
  const after = (await hint(page)).shadows;
  for (const s of after) expect(s.dark).toBe(!all[s.species]);
});

test('no letter covers a fish while it jumps', async ({ page }) => {
  await closeAll(page);
  await hookOne(page);
  await page.evaluate(() => { const d = (window as any).__debug; (window as any).seen = []; const look = () => { if (d.hint().leaping) (window as any).seen.push(d.modal()); requestAnimationFrame(look); }; look(); });
  await dbg(page, 'forceCatch');
  expect((await hint(page)).cardVisible).toBe(false);
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
  const seen = await page.evaluate(() => (window as any).seen);
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((m: unknown) => m === null)).toBe(true);
});

test('leaving while a fish jumps keeps its card for when you are back', async ({ page }) => {
  await closeAll(page);
  await hookOne(page);
  await dbg(page, 'forceCatch');
  expect((await hint(page)).leaping).toBe(true);
  await goTab(page, 'shop');
  await page.waitForTimeout(300);
  await closeAll(page);
  await goTab(page, 'fish');
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
  expect((await state(page)).stats.caught).toBe(1);
});

test('a chest beside a golden fish goes to the aquarium', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { clock: 306 });
  await page.waitForFunction(() => (window as any).__debug.hint().shadows.length === 3);
  await dbg(page, 'gild');
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOT}/rain.png` });
  await hookOne(page);
  await dbg(page, 'forceChest');
  await page.waitForTimeout(1100);
  await page.screenshot({ path: `${SHOT}/chest.png` });
  await page.evaluate(() => { (window as any).__debug.hint().chest.got = 1; });
  await dbg(page, 'forceCatch');
  await page.waitForFunction(() => (window as any).__debug.hint().cardVisible);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/golden.png` });
  expect((await hint(page)).cardName).toMatch(/^Golden /);
  expect((await state(page)).treasures).toHaveLength(1);
  await page.mouse.click(AGAIN.x, AGAIN.y);
  await page.waitForFunction(() => (window as any).__debug.modal() === 'chest');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOT}/treasure.png` });
  await closeAll(page);
  await goTab(page, 'aquarium');
  await closeAll(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOT}/tank.png` });
});

test('shadows can be seen in the dark, and the lucky one stands out', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { upgrades: { boat: 5 }, region: 'midnight_trench', luck: 3, tips: ['aim'], stats: { ...(await state(page)).stats, caught: 40 } });
  await closeAll(page);
  await page.waitForFunction(() => (window as any).__debug.hint().shadows.filter((s: any) => s.lucky).length === 1 && (window as any).__debug.hint().shadows.length === 3);
  await closeAll(page);
  await page.waitForTimeout(900);
  expect((await hint(page)).sub).toContain('lucky shadow');
  await page.screenshot({ path: `${SHOT}/lucky.png` });
});

test('there are always shadows to choose from, catch after catch', async ({ page }) => {
  test.setTimeout(90_000);
  await closeAll(page);
  for (let i = 0; i < 5; i++) {
    await catchOne(page);
    await page.waitForTimeout(600);
    await page.mouse.click(AGAIN.x, AGAIN.y);
    await page.waitForFunction(() => !(window as any).__debug.hint().cardVisible);
    await closeAll(page);
    // within 3.5 s of game time; a slow test machine runs that slower than the clock on the wall
    const from = (await state(page)).clock;
    await page.waitForFunction((t) => { const d = (window as any).__debug; return d.hint().shadows.length >= 2 || d.state().clock > t + 3.5; }, from, { timeout: 30_000 });
    expect((await hint(page)).shadows.length).toBeGreaterThanOrEqual(2);
  }
});

test('a wish: the shop sets the fish aside, and you hand it over', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'pauseShop', true);
  await dbg(page, 'give', { wish: { customer: 'mei', kind: 'riddle', value: 'atlantic_cod', bonus: 215 }, stats: { ...(await state(page)).stats, caught: 40, sold: 30 }, tips: ['aim', 'request'], goals: ['catch1', 'sell10', 'wish1'],
    friends: { mei: 8, tomas: 9, pip: 9, ingrid: 9, oba: 9, cat: 9 }, cooler: [{ speciesId: 'yellowstripe_scad', sizeCm: 20 }] });
  await closeAll(page);
  await goTab(page, 'shop');
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOT}/wish.png` });
  await page.mouse.click(325, 98 + 200); // nothing there
  expect((await state(page)).wish).not.toBeNull();
  await dbg(page, 'give', { cooler: [{ speciesId: 'yellowstripe_scad', sizeCm: 20 }, { speciesId: 'atlantic_cod', sizeCm: 95 }] });
  await page.waitForFunction(() => !(window as any).__debug.toast().visible);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOT}/wish-ready.png` });
  await page.mouse.dblclick(325, 105, { delay: 30 });
  await page.waitForFunction(() => (window as any).__debug.modal() === 'story:mei');
  const s = await state(page);
  expect(s).toMatchObject({ wish: null, wishes: 1 });
  expect(s.cooler).toHaveLength(1);
  expect(s.friends.mei).toBe(9);
  await closeAll(page);
  await page.waitForFunction(() => !(window as any).__debug.toast().visible);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOT}/gifts.png` });
});

test('a wish can be passed on', async ({ page }) => {
  await closeAll(page);
  await dbg(page, 'give', { wish: { customer: 'pip', kind: 'water', value: 'coral_bay', bonus: 60 } });
  await goTab(page, 'shop');
  await page.waitForTimeout(300);
  await page.mouse.click(331, 105);
  await page.waitForFunction(() => (window as any).__debug.state().wish === null);
});
