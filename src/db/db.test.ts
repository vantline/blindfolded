import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { currentStreak, db, exportAll, importAll, loadStates, recordAnswer, toggleStar } from './db';

beforeEach(async () => {
  await Promise.all(db.tables.map((t) => t.clear()));
});

describe('db', () => {
  it('回答を記録すると SRS 状態とログが作られる', async () => {
    await recordAnswer({ mode: 'edge', itemId: 'あ', correct: false, grade: 0, ms: 3000 });
    await recordAnswer({ mode: 'edge', itemId: 'あ', correct: true, grade: 2, ms: 1200 });
    const states = await loadStates('edge');
    expect(states.get('あ')?.lapses).toBe(1);
    expect(states.get('あ')?.reps).toBe(1);
    expect(await db.logs.count()).toBe(2);
    expect(await currentStreak()).toBe(1);
  });

  it('★の切り替え', async () => {
    expect(await toggleStar('lp', 'lp_001')).toBe(true);
    expect(await toggleStar('lp', 'lp_001')).toBe(false);
  });

  it('エクスポートしたものをインポートで復元できる', async () => {
    await recordAnswer({ mode: 'lp', itemId: 'lp_001', correct: true, grade: 2, ms: 800 });
    await toggleStar('lp', 'lp_002');
    const dump = JSON.parse(JSON.stringify(await exportAll()));
    await Promise.all(db.tables.map((t) => t.clear()));
    await importAll(dump);
    expect(await db.logs.count()).toBe(1);
    expect(await db.stars.count()).toBe(1);
    expect((await loadStates('lp')).size).toBe(1);
  });
});
