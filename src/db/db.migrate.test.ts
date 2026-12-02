import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';

describe('db v2 の移行', () => {
  it('エッジ／コーナーの記録を新しいかなへ移し、レターペアはそのまま', async () => {
    // 旧バージョン（v1）のDBを作っておく
    const v1 = new Dexie('bld-trainer');
    v1.version(1).stores({
      logs: '++id, mode, day, [mode+day], at',
      srs: 'key, mode, due',
      stars: 'key, mode',
      bests: 'mode',
      settings: 'key',
    });
    await v1.table('logs').bulkAdd([
      { mode: 'edge', itemId: 'い', answer: 'す', correct: false },
      { mode: 'corner', itemId: 'た', answer: 'た', correct: true },
      { mode: 'lp', itemId: 'lp_001', answer: '2', correct: true },
    ]);
    await v1.table('srs').bulkAdd([
      { key: 'edge:い', mode: 'edge', itemId: 'い', lapses: 3 },
      { key: 'edge:す', mode: 'edge', itemId: 'す', lapses: 1 },
      { key: 'corner:れ', mode: 'corner', itemId: 'れ', lapses: 2 },
      { key: 'lp:lp_001', mode: 'lp', itemId: 'lp_001', lapses: 0 },
    ]);
    v1.close();

    const { db } = await import('./db');
    const logs = await db.logs.toArray();
    expect(logs.map((l) => [l.mode, l.itemId, l.answer])).toEqual([
      ['edge', 'す', 'し'],
      ['corner', 'い', 'い'],
      ['lp', 'lp_001', '2'],
    ]);
    const srs = new Map((await db.srs.toArray()).map((s) => [s.key, s.lapses]));
    // い→す と す→し が入れ替わっても取り違えない
    expect(srs).toEqual(
      new Map([
        ['edge:す', 3],
        ['edge:し', 1],
        ['corner:ら', 2],
        ['lp:lp_001', 0],
      ]),
    );
  });
});
