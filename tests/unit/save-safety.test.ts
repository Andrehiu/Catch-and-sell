import { describe, expect, it } from 'vitest';
import { COPY_KEY, SAVE_KEY, SaveSlot, UNREADABLE_KEY, loadState, parseSave, saveState, type StorageLike } from '../../src/game/save';
import { createDefaultState } from '../../src/game/state';

const memory = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => { data.set(k, v); } };
};
const rich = () => ({ ...createDefaultState(), coins: 900, aquarium: { mangrove_jack: 50 }, goals: ['catch1'], lastSeen: 5 });

describe('saves survive accidents', () => {
  it('a tab that is out of date cannot overwrite the newer game', () => {
    const store = memory();
    const a = new SaveSlot(store), b = new SaveSlot(store);
    a.load(); b.load();
    expect(a.save(rich())).toBe('saved');
    expect(b.stale).toBe(true);
    expect(b.save(createDefaultState())).toBe('stale');
    expect(loadState(store).coins).toBe(900);
    expect(a.save({ ...rich(), coins: 901 })).toBe('saved');
  });

  it('a cut-off or newer save is kept aside, and the last good copy is used', () => {
    for (const bad of ['{"version":1,"coins":9', '{"version":2,"coins":99999}']) {
      const store = memory();
      saveState(store, rich());
      store.setItem(SAVE_KEY, bad);
      expect(loadState(store).coins).toBe(900);
      expect(store.getItem(UNREADABLE_KEY)).toBe(bad);
    }
  });

  it('rolling back to an older version and forward again loses nothing', () => {
    const store = memory();
    saveState(store, rich());
    // v0.1.1 rewrites the save with only the fields it knows
    store.setItem(SAVE_KEY, JSON.stringify({ version: 1, coins: 950, cooler: [], dex: { giant_trevally: { count: 2, bestSizeCm: 88 } }, region: 'coral_bay', today: { date: '2026-01-01', coins: 0 }, upgrades: {}, settings: {} }));
    expect(loadState(store)).toMatchObject({ coins: 950, aquarium: { mangrove_jack: 50 }, goals: ['catch1'], dex: { giant_trevally: { count: 2, bestSizeCm: 88 } } });
  });

  it('rolling back to v1.0 and forward again keeps golden fish and treasures', () => {
    const store = memory(), s = { ...rich(), golds: { mangrove_jack: 2 }, treasures: ['anchor'], luck: 2 };
    saveState(store, s);
    // v1.0 rewrites the save, and its copy, without the fields it doesn't know
    const { golds: _g, treasures: _t, luck: _l, special: _s, ...old } = { ...s, coins: 1000 };
    store.setItem(SAVE_KEY, JSON.stringify(old));
    store.setItem(COPY_KEY, JSON.stringify(old));
    expect(loadState(store)).toMatchObject({ coins: 1000, golds: { mangrove_jack: 2 }, treasures: ['anchor'], luck: 2 });
  });

  it('starting over is not undone by the extras copy', () => {
    const store = memory();
    saveState(store, { ...rich(), treasures: ['anchor'] });
    saveState(store, createDefaultState());
    expect(loadState(store).treasures).toEqual([]);
  });

  it('starting over on v1.0 is not undone by the extras copy either', () => {
    const store = memory(), s = rich();
    saveState(store, { ...s, stats: { ...s.stats, caught: 40 }, treasures: ['anchor'] });
    const { golds: _g, goldTank: _k, treasures: _t, luck: _l, special: _s, ...fresh } = createDefaultState();
    store.setItem(SAVE_KEY, JSON.stringify(fresh));
    expect(loadState(store).treasures).toEqual([]);
  });

  it('nonsense in the v1.1 fields is dropped', () => {
    const s = parseSave(JSON.stringify({ ...rich(), golds: { nessie: 3, mangrove_jack: -1 }, treasures: ['anchor', 'anchor', 'moon'], luck: 99, special: { date: 4 } }));
    expect(s).toMatchObject({ golds: {}, treasures: ['anchor'], luck: 3, special: null });
  });

  it('says so when the browser refuses to save', () => {
    const store: StorageLike = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(new SaveSlot(store).save(rich())).toBe('failed');
    expect(new SaveSlot(null).save(rich())).toBe('failed');
  });
});
