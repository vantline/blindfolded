import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const STORES = {
  logs: '++id, mode, day, [mode+day], at',
  srs: 'key, mode, due',
  stars: 'key, mode',
  bests: 'mode',
  settings: 'key',
};

async function openLatest() {
  vi.resetModules();
  const { db } = await import('./db');
  const logs = (await db.logs.toArray()).map((l) => [l.mode, l.itemId, l.answer]);
  const srs = new Map((await db.srs.toArray()).map((s) => [s.key, s.lapses]));
  db.close();
  return { logs, srs };
}

describe('db の移行', () => {
  beforeEach(async () => {
    await Dexie.delete('bld-trainer');
  });

  it('v2（新かな）の記録を v3 で旧かなへ戻し、レターペアはそのまま', async () => {
    const v2 = new Dexie('bld-trainer');
    v2.version(2).stores(STORES);
    await v2.table('logs').bulkAdd([
      { mode: 'edge', itemId: 'す', answer: 'し', correct: false },
      { mode: 'corner', itemId: 'い', answer: 'い', correct: true },
      { mode: 'lp', itemId: 'lp_001', answer: '2', correct: true },
    ]);
    await v2.table('srs').bulkAdd([
      { key: 'edge:す', mode: 'edge', itemId: 'す', lapses: 3 },
      { key: 'edge:し', mode: 'edge', itemId: 'し', lapses: 1 },
      { key: 'corner:ら', mode: 'corner', itemId: 'ら', lapses: 2 },
      { key: 'lp:lp_001', mode: 'lp', itemId: 'lp_001', lapses: 0 },
    ]);
    v2.close();

    const { logs, srs } = await openLatest();
    expect(logs).toEqual([
      ['edge', 'い', 'す'],
      ['corner', 'た', 'た'],
      ['lp', 'lp_001', '2'],
    ]);
    // す→い と し→す が入れ替わっても取り違えない
    expect(srs).toEqual(
      new Map([
        ['edge:い', 3],
        ['edge:す', 1],
        ['corner:れ', 2],
        ['lp:lp_001', 0],
      ]),
    );
  });

  it('v1（旧かな）の記録は v2→v3 を通っても元のまま', async () => {
    const v1 = new Dexie('bld-trainer');
    v1.version(1).stores(STORES);
    await v1.table('logs').bulkAdd([{ mode: 'edge', itemId: 'い', answer: 'す', correct: false }]);
    await v1.table('srs').bulkAdd([{ key: 'corner:れ', mode: 'corner', itemId: 'れ', lapses: 2 }]);
    v1.close();

    const { logs, srs } = await openLatest();
    expect(logs).toEqual([['edge', 'い', 'す']]);
    expect(srs).toEqual(new Map([['corner:れ', 2]]));
  });
});
