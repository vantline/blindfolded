import { describe, expect, it } from 'vitest';
import { DAY, newState, type SrsState } from './scheduler';
import { buildSet } from './session';

const T0 = 1_700_000_000_000;
const ids = Array.from({ length: 20 }, (_, i) => `i${i}`);
const st = (id: string, p: Partial<SrsState>): [string, SrsState] => [id, { ...newState('edge', id, T0), ...p }];

describe('buildSet', () => {
  it('問題数どおりで、同じ問題を重ねない', () => {
    const set = buildSet(ids, new Map(), { now: T0, count: 10, newRemaining: 99, weakFirst: false });
    expect(set).toHaveLength(10);
    expect(new Set(set).size).toBe(10);
  });

  it('項目が問題数より少なければ全部出す', () => {
    const set = buildSet(ids.slice(0, 3), new Map(), { now: T0, count: 10, newRemaining: 99, weakFirst: false });
    expect([...set].sort()).toEqual(['i0', 'i1', 'i2']);
  });

  it('期限切れは必ず含める', () => {
    const states = new Map([st('i5', { due: T0 - 1 }), st('i6', { due: T0 + DAY })]);
    const set = buildSet(ids, states, { now: T0, count: 3, newRemaining: 99, weakFirst: false });
    expect(set).toContain('i5');
  });

  it('新規の上限を守り、残りは既出から埋める', () => {
    const states = new Map(ids.slice(0, 10).map((id) => st(id, { due: T0 + DAY })));
    const set = buildSet(ids, states, { now: T0, count: 6, newRemaining: 2, weakFirst: false });
    expect(set.filter((id) => !states.has(id))).toHaveLength(2);
  });

  it('苦手を多めにすると、苦手度の高いものが半分入る', () => {
    const states = new Map([
      st('i1', { due: T0 + DAY, lapses: 5 }),
      st('i2', { due: T0 + DAY, lapses: 4 }),
      st('i3', { due: T0 + DAY, lapses: 3 }),
    ]);
    const set = buildSet(ids, states, { now: T0, count: 6, newRemaining: 99, weakFirst: true });
    expect(set).toEqual(expect.arrayContaining(['i1', 'i2', 'i3']));
  });
});
