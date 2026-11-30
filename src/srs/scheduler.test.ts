import { describe, expect, it } from 'vitest';
import {
  DAY,
  MIN,
  gradeFromAnswer,
  newState,
  pickNext,
  review,
  speedThresholds,
  type SrsState,
} from './scheduler';

const T0 = 1_700_000_000_000;

describe('review', () => {
  it('不正解なら1分後に再出題し、lapses と ease が変化する', () => {
    const s = review(newState('edge', 'あ', T0), 0, T0);
    expect(s.due).toBe(T0 + MIN);
    expect(s.lapses).toBe(1);
    expect(s.reps).toBe(0);
    expect(s.ease).toBeCloseTo(2.3);
  });

  it('初回 Good は1日後、Easy は3日後、Hard は10分後', () => {
    expect(review(newState('edge', 'あ', T0), 2, T0).due).toBe(T0 + DAY);
    expect(review(newState('edge', 'あ', T0), 3, T0).due).toBe(T0 + 3 * DAY);
    expect(review(newState('edge', 'あ', T0), 1, T0).due).toBe(T0 + 10 * MIN);
  });

  it('2回目以降の Good は interval × ease', () => {
    let s = review(newState('lp', 'lp_001', T0), 2, T0);
    s = review(s, 2, T0 + DAY);
    expect(s.interval).toBe(2.5);
    expect(s.due).toBe(T0 + DAY + 2.5 * DAY);
  });

  it('Hard は ease を下げ、下限 1.3 を下回らない', () => {
    let s: SrsState = { ...newState('lp', 'x', T0), reps: 3, interval: 5, ease: 1.35 };
    s = review(s, 1, T0);
    expect(s.ease).toBe(1.3);
    expect(s.interval).toBe(6);
  });

  it('正解時のみ反応時間の移動平均を更新する', () => {
    let s = review(newState('edge', 'あ', T0), 2, T0, 1000);
    expect(s.avgMs).toBe(1000);
    s = review(s, 2, T0, 2000);
    expect(s.avgMs).toBe(1300);
    s = review(s, 0, T0, 9000);
    expect(s.avgMs).toBe(1300);
  });
});

describe('speed', () => {
  it('サンプルが少ないときは既定値', () => {
    expect(speedThresholds([1000])).toEqual({ fastMs: 1500, slowMs: 4000 });
  });
  it('中央値から閾値を作る', () => {
    const t = speedThresholds(Array.from({ length: 11 }, (_, i) => 1000 + i * 100));
    expect(t).toEqual({ fastMs: 1125, slowMs: 2250 });
  });
  it('評価への変換', () => {
    const t = { fastMs: 1000, slowMs: 3000 };
    expect(gradeFromAnswer(false, 500, t)).toBe(0);
    expect(gradeFromAnswer(true, 500, t)).toBe(3);
    expect(gradeFromAnswer(true, 2000, t)).toBe(2);
    expect(gradeFromAnswer(true, 3500, t)).toBe(1);
  });
});

describe('pickNext', () => {
  const ids = ['a', 'b', 'c'];
  const first = () => 0;

  it('期限切れを最優先する', () => {
    const states = new Map<string, SrsState>([
      ['a', { ...newState('edge', 'a', T0), due: T0 + DAY }],
      ['b', { ...newState('edge', 'b', T0), due: T0 - MIN }],
    ]);
    expect(pickNext(ids, states, { now: T0, newRemaining: 5, random: first })).toEqual({ id: 'b', reason: 'due' });
  });

  it('期限切れがなければ新規、上限0なら苦手順', () => {
    const states = new Map<string, SrsState>([
      ['a', { ...newState('edge', 'a', T0), due: T0 + DAY, lapses: 0 }],
      ['b', { ...newState('edge', 'b', T0), due: T0 + DAY, lapses: 3 }],
    ]);
    expect(pickNext(ids, states, { now: T0, newRemaining: 1, random: first })).toEqual({ id: 'c', reason: 'new' });
    expect(pickNext(ids, states, { now: T0, newRemaining: 0, random: first })).toEqual({ id: 'b', reason: 'weak' });
  });

  it('直前のアイテムは避ける', () => {
    const states = new Map<string, SrsState>([
      ['a', { ...newState('edge', 'a', T0), due: T0 - 2 * MIN }],
      ['b', { ...newState('edge', 'b', T0), due: T0 - MIN }],
    ]);
    expect(pickNext(ids, states, { now: T0, newRemaining: 0, lastId: 'a', random: first })?.id).toBe('b');
  });
});
