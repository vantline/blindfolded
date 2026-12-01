import { describe, expect, it } from 'vitest';
import { MIN, newState, type SrsState } from './scheduler';
import { buildSet, itemWeights } from './session';

const T0 = 1_700_000_000_000;
const ids = Array.from({ length: 20 }, (_, i) => `i${i}`);
const st = (id: string, p: Partial<SrsState>): [string, SrsState] => [id, { ...newState('edge', id, T0), ...p }];
/** 再現できる乱数 */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('buildSet', () => {
  it('問題数どおりで、同じ問題を重ねない', () => {
    const set = buildSet(ids, new Map(), { count: 10, newRemaining: Infinity, weakFirst: false });
    expect(set).toHaveLength(10);
    expect(new Set(set).size).toBe(10);
  });

  it('項目が問題数より少なければ全部出す', () => {
    const set = buildSet(ids.slice(0, 3), new Map(), { count: 10, newRemaining: Infinity, weakFirst: false });
    expect([...set].sort()).toEqual(['i0', 'i1', 'i2']);
  });

  it('新規の上限を守り、残りは既出から埋める', () => {
    const states = new Map(ids.slice(0, 10).map((id) => st(id, {})));
    const set = buildSet(ids, states, { count: 6, newRemaining: 2, weakFirst: false });
    expect(set.filter((id) => !states.has(id)).length).toBeLessThanOrEqual(2);
  });

  it('既出が足りなければ、新規の上限を超えても埋める', () => {
    const states = new Map([st('i0', {})]);
    const set = buildSet(ids, states, { count: 5, newRemaining: 0, weakFirst: false });
    expect(set).toHaveLength(5);
  });

  it('続けて解くと、直前のセットに出たものは出にくい', () => {
    const rnd = seeded(1);
    const states = new Map<string, SrsState>();
    let overlap = 0;
    let prev: string[] = [];
    for (let k = 0; k < 200; k++) {
      const set = buildSet(ids, states, { count: 10, newRemaining: Infinity, weakFirst: false, random: rnd });
      overlap += set.filter((id) => prev.includes(id)).length;
      set.forEach((id, i) => states.set(id, { ...newState('edge', id, T0), lastSeen: T0 + k * MIN + i }));
      prev = set;
    }
    // 完全ランダムなら平均5問かぶる。重みつきなら大きく減る
    expect(overlap / 200).toBeLessThan(3);
  });
});

describe('itemWeights', () => {
  it('しばらく出ていないものほど重い', () => {
    const states = new Map([st('a', { lastSeen: T0 }), st('b', { lastSeen: T0 + MIN })]);
    const w = itemWeights(['a', 'b', 'c'], states, { weakFirst: false });
    expect(w.get('c')!).toBeGreaterThan(w.get('a')!);
    expect(w.get('a')!).toBeGreaterThan(w.get('b')!);
  });

  it('苦手を多めにしたときだけ、苦手なものが重くなる', () => {
    const states = new Map([
      st('a', { lastSeen: T0, lapses: 4, ease: 1.7 }),
      st('b', { lastSeen: T0 }),
      st('c', { lastSeen: T0 }),
    ]);
    const plain = itemWeights(['a', 'b', 'c'], states, { weakFirst: false, random: () => 0 });
    const weak = itemWeights(['a', 'b', 'c'], states, { weakFirst: true, random: () => 0 });
    expect(weak.get('a')! / plain.get('a')!).toBeGreaterThan(5);
    expect(weak.get('b')).toBe(plain.get('b'));
  });
});
