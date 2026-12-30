import { CUSTOMERS, STORY_HEARTS } from '../data/customers';
import { getSpecies, legendOf, speciesInRegion } from '../data/fish';
import { GOALS, type GoalDef } from '../data/goals';
import { LETTERS, type LetterDef } from '../data/letters';
import { REGIONS, getRegion, type RegionId } from '../data/regions';
import { TREASURES, type TreasureDef } from '../data/treasures';
import { AQUARIUM_BONUS, ROD_ZONE, getUpgrade, type UpgradeId, type UpgradeTier } from '../data/upgrades';
import type { GameConfig } from './config';
import { isNight, isRaining } from './daytime';
import { GOLDEN_CHANCE, priceFor, rollCatch, rollSize, type CaughtFish } from './fish';
import { metricValue } from './goals';
import { bitesNow, poolFor, type RollOptions } from './rarity';
import { grants, makeWish, type Wish } from './wish';
import { School, type Shadow } from './school';
import { pickOne, type Rng } from './rng';
import { createDefaultState, localDateKey, type FishRequest, type GameState } from './state';

export interface Sale {
  fish: CaughtFish;
  price: number;
  /** Set when this sale finished a customer's request. */
  finished?: { customer: string; bonus: number };
}

export interface CatchResult {
  added: boolean;
  newSpecies: boolean;
  newBest: boolean;
  /** Went straight to the aquarium. */
  kept: boolean;
}

export type GameEvent =
  | { type: 'goal'; goal: GoalDef }
  | { type: 'letter'; letter: LetterDef }
  | { type: 'request'; request: FishRequest }
  | { type: 'wish'; wish: Wish }
  | { type: 'story'; customer: string };

export const MAX_REQUESTS = 3;
/** You choose among three shadows, so each one is a little less likely to be rare than a blind cast was. */
const SHADOW_LUCK = 0.5;
export const PERFECTS_FOR_LUCK = 3;
const CHEST_CHANCE = 0.1;
/** Golden fish start after this many catches, so the first boat is earned and not a lucky find. */
const GOLDEN_FROM = 25;
const RAIN_BITE = 0.65;
export const SPECIAL_FACTOR = 2;
export const REQUEST_EVERY_SEC = 45;
/** Play time between one wish and the next. */
export const WISH_EVERY_SEC = 90;
/** Sales while away stop counting after this long (the cooler empties well before that). */
const MAX_AWAY_SEC = 24 * 3600;

/** Core game rules. No Phaser, no rendering. */
export class Game {
  state: GameState;
  private shopTimer = 0;
  private listeners: Array<() => void> = [];
  private events: GameEvent[] = [];
  /** The fish on the open catch card: the shop doesn't sell it while the player decides. */
  private held: CaughtFish | null = null;
  readonly school: School;
  /** The shadow the line was cast at. */
  private target: CaughtFish | null = null;

  constructor(
    private readonly config: GameConfig,
    state?: GameState,
    private readonly clock: () => Date = () => new Date(),
    private readonly rng: Rng = Math.random,
  ) {
    this.state = state ?? createDefaultState(clock());
    this.school = new School(rng, () => this.rollShadow());
    if (!this.regionOpen(this.state.region)) this.state.region = REGIONS[0].id;
    this.checkProgress();
  }

  onChange(fn: () => void): void {
    this.listeners.push(fn);
  }

  private emit(): void {
    this.checkProgress();
    this.state.lastSeen = this.clock().getTime();
    for (const fn of this.listeners) fn();
  }

  /** Things to tell the player about, oldest first. Clears the list. */
  takeEvents(): GameEvent[] {
    return this.events.splice(0);
  }

  // ---- upgrades ----
  tier(id: UpgradeId): number {
    return Math.min(this.state.upgrades[id] ?? 0, getUpgrade(id).tiers.length - 1);
  }

  value(id: UpgradeId): number {
    return getUpgrade(id).tiers[this.tier(id)].value;
  }

  nextTier(id: UpgradeId): UpgradeTier | null {
    return getUpgrade(id).tiers[this.tier(id) + 1] ?? null;
  }

  canBuy(id: UpgradeId): boolean {
    const next = this.nextTier(id);
    return !!next && this.state.coins >= next.cost;
  }

  buy(id: UpgradeId): boolean {
    const next = this.nextTier(id);
    if (!next || this.state.coins < next.cost) return false;
    this.state.coins -= next.cost;
    this.state.upgrades[id] = this.tier(id) + 1;
    this.emit();
    return true;
  }

  get coolerCapacity(): number { return this.value('cooler'); }
  get sellIntervalSec(): number { return this.value('counter') * this.config.sellFactor; }
  get biteFactor(): number { return this.value('bait') * (this.raining ? RAIN_BITE : 1); }
  /** Chests turn up once the player knows how to reel. */
  get chestChance(): number { return this.state.stats.caught >= 5 ? CHEST_CHANCE : 0; }
  get zoneFactor(): number { return ROD_ZONE[this.tier('rod')]; }
  get aquariumBonus(): number { return Object.keys(this.state.aquarium).length * AQUARIUM_BONUS; }
  get priceFactor(): number { return this.value('sign') * (1 + this.aquariumBonus); }

  price(fish: CaughtFish): number {
    return priceFor(fish, this.priceFactor * (fish.speciesId === this.special ? SPECIAL_FACTOR : 1));
  }

  /** The fish that sells for double today; changes with the date. From the second water on. */
  get special(): string | null {
    const s = this.state;
    if (this.tier('boat') < 1) return null;
    const date = localDateKey(this.clock());
    if (s.special?.date !== date) {
      const pool = REGIONS.slice(0, this.tier('boat') + 1).slice(-2).flatMap((r) => speciesInRegion(r.id)).filter((f) => f.rarity === 'common' || f.rarity === 'uncommon');
      s.special = { date, speciesId: pool[[...date].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % pool.length].id };
    }
    return s.special.speciesId;
  }

  // ---- regions and time ----
  get raining(): boolean { return !getRegion(this.state.region).dark && isRaining(this.state.clock); }
  regionOpen(region: RegionId): boolean {
    return REGIONS.findIndex((r) => r.id === region) <= this.tier('boat');
  }

  setRegion(region: RegionId): boolean {
    if (this.state.region === region || !this.regionOpen(region)) return false;
    this.state.region = region;
    this.emit();
    return true;
  }

  get night(): boolean {
    return !!getRegion(this.state.region).dark || isNight(this.state.clock);
  }

  /** Every ordinary species of the region caught: its legend starts to bite. */
  rumourHeard(region: RegionId): boolean {
    return speciesInRegion(region).every((f) => f.rarity === 'legendary' || !!this.state.dex[f.id]);
  }

  /** 1%, plus 0.6% for every catch there that wasn't it. After the first one: a steady 2%. */
  legendChance(region: RegionId): number {
    const legend = legendOf(region);
    if (!this.rumourHeard(region) || !bitesNow(legend, this.night)) return 0;
    if (this.state.dex[legend.id]) return 0.02;
    return Math.min(1, 0.01 + 0.006 * (this.state.legendPity[region] ?? 0));
  }

  rollOptions(): RollOptions {
    return { luck: this.value('rod'), night: this.night, legendChance: this.legendChance(this.state.region) };
  }

  /** Cast at a shadow: that fish bites. Without one, whatever comes along. */
  aim(s: Shadow | null): void {
    this.target = s?.fish ?? null;
    if (!s) return;
    if (s.lucky) this.state.luck = 0; // spent on the cast, so a lucky shadow that swims off comes back
    this.school.remove(s);
  }

  /** Shadows swim on and new ones arrive; they only leave while the player can choose. */
  tickSchool(dt: number, choosing = true): void {
    this.school.tick(dt, `${this.state.region} ${this.night}`, this.raining ? 2 : 1, choosing);
  }

  private rollShadow(): { fish: CaughtFish; lucky: boolean } {
    const s = this.state, opts = this.rollOptions();
    if (s.luck >= PERFECTS_FOR_LUCK && !this.school.shadows.some((x) => x.lucky)) {
      const good = poolFor(s.region, this.night).filter((f) => f.rarity === 'rare' || f.rarity === 'epic');
      if (good.length) {
        const sp = good.length > 1 && this.rng() < 0.3 ? good[good.length - 1] : good[0];
        return { fish: { speciesId: sp.id, sizeCm: rollSize(this.rng, sp.avgSizeCm) }, lucky: true };
      }
    }
    const fish = rollCatch(this.rng, s.region, { ...opts, luck: (opts.luck ?? 1) * SHADOW_LUCK });
    if (getSpecies(fish.speciesId)!.rarity !== 'legendary' && s.stats.caught >= GOLDEN_FROM && this.rng() < GOLDEN_CHANCE) fish.golden = true;
    return { fish, lucky: false };
  }

  /** The fish that was cast at. With no shadow in sight, one that nobody saw, at the same odds. */
  rollFish(): CaughtFish {
    const fish = this.target ?? this.rollShadow().fish;
    this.target = null;
    return fish;
  }

  // ---- cooler and logbook ----
  get coolerCount(): number {
    return this.state.cooler.length;
  }

  get coolerFull(): boolean {
    return this.state.cooler.length >= this.coolerCapacity;
  }

  canCast(): boolean {
    return !this.coolerFull;
  }

  /** Put a caught fish in the cooler and record it. With hold, it isn't sold until release() or keep(). */
  addCatch(fish: CaughtFish, hold = false): CatchResult {
    const sp = getSpecies(fish.speciesId);
    if (this.coolerFull || !sp) return { added: false, newSpecies: false, newBest: false, kept: false };
    const s = this.state;
    const pityBefore = this.legendChance(sp.region) > 0 && !s.dex[legendOf(sp.region).id];
    // The first of each legend goes straight to the aquarium: too rare to sell by accident.
    const kept = sp.rarity === 'legendary' && !s.aquarium[sp.id];
    if (kept) s.aquarium[sp.id] = fish.sizeCm;
    else {
      s.cooler.push(fish);
      if (hold) this.held = fish;
    }
    const prev = s.dex[fish.speciesId];
    s.dex[fish.speciesId] = { count: (prev?.count ?? 0) + 1, bestSizeCm: Math.max(prev?.bestSizeCm ?? 0, fish.sizeCm) };
    s.stats.caught++;
    if (fish.perfect) { s.stats.perfect++; s.luck = Math.min(PERFECTS_FOR_LUCK, s.luck + 1); }
    if (fish.golden) s.golds[fish.speciesId] = (s.golds[fish.speciesId] ?? 0) + 1;
    if (isNight(s.clock) || getRegion(sp.region).dark) s.stats.nightCaught++;
    if (sp.rarity === 'rare' || sp.rarity === 'epic' || sp.rarity === 'legendary') s.stats.rareCaught++;
    if (pityBefore && sp.rarity !== 'legendary') s.legendPity[sp.region] = (s.legendPity[sp.region] ?? 0) + 1;
    this.emit();
    return { added: true, newSpecies: !prev, newBest: !!prev && fish.sizeCm > prev.bestSizeCm, kept };
  }

  /** The player closed the catch card: the shop may sell the fish. */
  release(): void {
    this.held = null;
  }

  /** Can the fish on the card go to the aquarium? One of each species; a bigger one replaces a smaller one, and a golden one replaces an ordinary one. */
  canKeep(fish: CaughtFish): boolean {
    const s = this.state, id = fish.speciesId, goldKept = s.goldTank.includes(id);
    if (!s.cooler.includes(fish)) return false;
    return !!fish.golden === goldKept ? fish.sizeCm > (s.aquarium[id] ?? 0) : !!fish.golden;
  }

  keep(fish: CaughtFish): boolean {
    if (!this.canKeep(fish)) return false;
    const s = this.state;
    const id = fish.speciesId, before = s.aquarium[id], wasGold = s.goldTank.includes(id);
    s.cooler.splice(s.cooler.indexOf(fish), 1, ...(before ? [{ speciesId: id, sizeCm: before, ...(wasGold ? { golden: true } : {}) }] : [])); // the other one goes to the shop
    s.aquarium[id] = fish.sizeCm;
    if (fish.golden && !wasGold) s.goldTank.push(id);
    this.held = null;
    this.emit();
    return true;
  }

  /** Open a chest: a treasure not found before, or coins once all are found. */
  openChest(): { treasure?: TreasureDef; coins?: number } {
    const s = this.state, left = TREASURES.filter((t) => !s.treasures.includes(t.id));
    if (left.length) {
      const treasure = pickOne(this.rng, left);
      s.treasures.push(treasure.id);
      this.emit();
      return { treasure };
    }
    const coins = Math.round(300 * getRegion(s.region).priceMult);
    this.earn(coins);
    this.emit();
    return { coins };
  }

  // ---- shop ----
  /** Sell the oldest fish in the cooler (never the one on the catch card). */
  sellOldest(): Sale | null {
    const s = this.state;
    const aside = this.wishFish, i = s.cooler.findIndex((f) => f !== this.held && f !== aside);
    if (i < 0) return null;
    const [fish] = s.cooler.splice(i, 1);
    const price = this.price(fish);
    this.earn(price);
    s.stats.sold++;
    const sale: Sale = { fish, price };
    const req = this.fillRequest(fish);
    if (req) sale.finished = req;
    this.emit();
    return sale;
  }

  /** Count a sold fish towards a request; returns the request if that finished it. */
  private fillRequest(fish: CaughtFish): FishRequest | null {
    const s = this.state, req = s.requests.find((r) => r.speciesId === fish.speciesId);
    if (!req || ++req.have < req.need) return null;
    s.requests.splice(s.requests.indexOf(req), 1);
    this.earn(req.bonus);
    s.stats.requests++;
    this.addHeart(req.customer);
    return req;
  }

  private addHeart(customer: string): void {
    const { friends } = this.state, hearts = (friends[customer] = (friends[customer] ?? 0) + 1);
    if ((STORY_HEARTS as readonly number[]).includes(hearts)) this.events.push({ type: 'story', customer });
  }

  // ---- wishes ----
  /** The best fish in the cooler that grants the wish (not the one on the open catch card). The shop sets it aside until you hand it over. */
  get wishFish(): CaughtFish | null {
    const { wish, cooler } = this.state;
    if (!wish) return null;
    return cooler.filter((f) => f !== this.held && grants(wish, f)).sort((a, b) => this.price(b) - this.price(a))[0] ?? null;
  }

  /** Hand the fish over: its price, the bonus and a heart. */
  grantWish(): Sale | null {
    const s = this.state, fish = this.wishFish, wish = s.wish;
    if (!fish || !wish) return null;
    s.cooler.splice(s.cooler.indexOf(fish), 1);
    const price = this.price(fish);
    this.earn(price + wish.bonus);
    s.stats.sold++;
    s.wishes++;
    this.addHeart(wish.customer);
    const also = this.fillRequest(fish);
    this.endWish();
    return { fish, price, finished: { customer: wish.customer, bonus: wish.bonus + (also?.bonus ?? 0) } };
  }

  fitsWish(fish: CaughtFish): boolean { return !!this.state.wish && grants(this.state.wish, fish); }

  passWish(): void {
    if (this.state.wish) this.endWish();
  }

  private endWish(): void {
    this.state.wish = null;
    this.state.wishWait = WISH_EVERY_SEC;
    this.emit();
  }

  /** Someone wishes for something the player has already met, in a water they can reach. */
  addWish(): boolean {
    const s = this.state, open = REGIONS.filter((r) => this.regionOpen(r.id));
    const epic = this.rng() < 0.15; // now and then a hard one
    const met = open.flatMap((r) => speciesInRegion(r.id)).filter((f) => s.dex[f.id] && f.rarity !== 'legendary' && (epic || f.rarity !== 'epic'));
    if (s.wish || met.length < 3) return false;
    const near = met.filter((f) => f.region === s.region), sp = pickOne(this.rng, near.length && this.rng() < 0.8 ? near : met); // mostly from the water you are in
    s.wish = makeWish(this.rng, pickOne(this.rng, CUSTOMERS).id, sp);
    this.events.push({ type: 'wish', wish: s.wish });
    return true;
  }

  private earn(coins: number): void {
    const s = this.state;
    s.coins += coins;
    s.stats.earned += coins;
    const key = localDateKey(this.clock());
    if (s.today.date !== key) s.today = { date: key, coins: 0 };
    s.today.coins += coins;
  }

  private get sellable(): number {
    const { cooler } = this.state, aside = this.wishFish;
    return cooler.filter((f) => f !== this.held && f !== aside).length;
  }

  /** Advance the shop. One fish per interval while there is something to sell; no banked time. */
  tickShop(dtSec: number): Sale[] {
    const sales: Sale[] = [];
    if (this.sellable === 0) {
      this.shopTimer = 0;
      return sales;
    }
    this.shopTimer += dtSec;
    while (this.shopTimer >= this.sellIntervalSec && this.sellable > 0) {
      this.shopTimer -= this.sellIntervalSec;
      const sale = this.sellOldest();
      if (sale) sales.push(sale);
    }
    if (this.sellable === 0) this.shopTimer = 0;
    return sales;
  }

  /** 0..1 progress to the next sale. */
  get saleProgress(): number {
    return Math.min(1, this.shopTimer / this.sellIntervalSec);
  }

  /** Sell what the shop would have sold since the last save (app closed or in the background). */
  catchUp(): { sold: number; coins: number; seconds: number } {
    const last = this.state.lastSeen;
    const seconds = last > 0 ? Math.min(MAX_AWAY_SEC, Math.max(0, (this.clock().getTime() - last) / 1000)) : 0;
    this.state.lastSeen = this.clock().getTime();
    const before = this.state.stats.earned;
    const sold = seconds > 0 ? this.tickShop(seconds).length : 0;
    return { sold, coins: this.state.stats.earned - before, seconds };
  }

  /** Coins earned today (resets if the date rolled over). */
  todayCoins(): number {
    return this.state.today.date === localDateKey(this.clock()) ? this.state.today.coins : 0;
  }

  // ---- requests ----
  /** Advance play time: day and night, and new requests. */
  tick(dtSec: number): void {
    const s = this.state;
    s.clock += dtSec;
    if (!s.wish && s.stats.sold >= 8 && (s.wishWait -= dtSec) <= 0) {
      s.wishWait = WISH_EVERY_SEC;
      if (this.addWish()) this.emit();
    }
    if (s.requests.length >= MAX_REQUESTS || s.stats.sold < 3) return;
    s.requestWait -= dtSec;
    if (s.requestWait <= 0) {
      s.requestWait = REQUEST_EVERY_SEC;
      if (this.addRequest()) this.emit();
    }
  }

  /** Ask for a fish the player has already met, so every request is known to be possible. */
  addRequest(): boolean {
    const s = this.state;
    const pool = REGIONS.filter((r) => this.regionOpen(r.id)).slice(-2).flatMap((r) => speciesInRegion(r.id))
      .filter((f) => f.rarity !== 'legendary' && s.dex[f.id] && !s.requests.some((r) => r.speciesId === f.id));
    const people = CUSTOMERS.filter((c) => !s.requests.some((r) => r.customer === c.id));
    if (!pool.length || !people.length) return false;
    const sp = pickOne(this.rng, pool);
    const need = sp.rarity === 'common' ? 2 + Math.floor(this.rng() * 2) : sp.rarity === 'uncommon' ? 1 + Math.floor(this.rng() * 2) : 1;
    const base = sp.basePrice * getRegion(sp.region).priceMult;
    const request: FishRequest = { customer: pickOne(this.rng, people).id, speciesId: sp.id, need, have: 0, bonus: Math.max(15, Math.round((base * need * 1.5) / 5) * 5) };
    s.requests.push(request);
    this.events.push({ type: 'request', request });
    return true;
  }

  skipRequest(index: number): boolean {
    if (!this.state.requests[index]) return false;
    this.state.requests.splice(index, 1);
    this.emit();
    return true;
  }

  // ---- goals and letters ----
  goalValue(goal: GoalDef): number {
    return Math.min(goal.target, metricValue(this.state, goal.metric));
  }

  readLetter(id: string): void {
    if (this.state.lettersRead.includes(id)) return;
    this.state.lettersRead.push(id);
    this.emit();
  }

  get unreadLetters(): number {
    return this.state.letters.filter((id) => !this.state.lettersRead.includes(id)).length;
  }

  /** Marks a one-time tip as shown; true the first time. */
  firstTime(tip: string): boolean {
    if (this.state.tips.includes(tip)) return false;
    this.state.tips.push(tip);
    this.emit();
    return true;
  }

  setSetting(key: string, value: unknown): void {
    this.state.settings[key] = value;
    this.emit();
  }

  private letterDue(l: LetterDef): boolean {
    if (l.on.type === 'region') return this.regionOpen(l.on.region);
    if (l.on.type === 'rumour') return this.rumourHeard(l.on.region);
    if (l.on.type === 'end') return metricValue(this.state, 'legends') === REGIONS.length;
    return true;
  }

  private checkProgress(): void {
    const s = this.state;
    for (const goal of GOALS) {
      if (s.goals.includes(goal.id) || metricValue(s, goal.metric) < goal.target) continue;
      s.goals.push(goal.id);
      this.earn(goal.reward);
      this.events.push({ type: 'goal', goal });
    }
    for (const letter of LETTERS) {
      if (s.letters.includes(letter.id) || !this.letterDue(letter)) continue;
      s.letters.push(letter.id);
      this.events.push({ type: 'letter', letter });
    }
  }
}
