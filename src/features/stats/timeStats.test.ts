import { describe, expect, it } from 'vitest';
import type { AnswerLog } from '../../db/db';
import { formatTotal, periodSummaries, slowest, speedLevels, summarizePeriod, timeSeries } from './timeStats';

// 2026-12-02（水）12:00 ローカル
const NOW = new Date(2026, 11, 2, 12).getTime();
const DAY = 24 * 60 * 60 * 1000;
const log = (correct: boolean, ms: number, at = NOW, itemId = 'あ'): AnswerLog => ({
  mode: 'edge',
  itemId,
  correct,
  grade: correct ? 2 : 0,
  ms,
  at,
  day: '',
  source: 'drill',
});

describe('summarizePeriod', () => {
  it('タイムは正解のみ、回数は不正解も含む', () => {
    const s = summarizePeriod('x', [log(true, 1000), log(true, 3000), log(false, 9000)]);
    expect(s).toMatchObject({ n: 3, best: 1000, worst: 3000, avg: 2000, sd: 1000, total: 4000 });
    expect(s.rate).toBeCloseTo(2 / 3);
  });
  it('記録なしは null', () => {
    expect(summarizePeriod('x', [])).toMatchObject({ n: 0, rate: null, avg: null, total: null });
  });
});

describe('periodSummaries', () => {
  it('今日・直近7日・今月・全体で区切る', () => {
    const logs = [log(true, 1000), log(true, 1000, NOW - DAY), log(true, 1000, NOW - 10 * DAY)];
    expect(periodSummaries(logs, NOW).map((p) => p.n)).toEqual([1, 2, 2, 3]);
  });
});

describe('timeSeries', () => {
  it('日ごとに20区間、古い順', () => {
    const s = timeSeries([log(true, 1000), log(true, 3000), log(false, 5000), log(true, 2000, NOW - DAY)], 'day', NOW);
    expect(s).toHaveLength(20);
    expect(s[19]).toMatchObject({ label: '12/2', n: 2, avgMs: 2000 });
    expect(s[18]).toMatchObject({ label: '12/1', avgMs: 2000 });
    expect(s[0].label).toBe('11/13');
    expect(s[0].avgMs).toBeNull();
  });
  it('週は月曜はじまり', () => {
    const s = timeSeries([log(true, 1000, NOW - 3 * DAY)], 'week', NOW);
    expect(s[19].label).toBe('11/30');
    expect(s[18].label).toBe('11/23');
    expect(s[18].n).toBe(1);
  });
  it('月ごと', () => {
    const s = timeSeries([log(true, 1000, new Date(2026, 0, 15).getTime())], 'month', NOW);
    expect(s[19].title).toBe('2026年12月');
    expect(s[8]).toMatchObject({ label: '1月', n: 1 });
  });
});

describe('speedLevels / slowest', () => {
  const items = [
    { itemId: 'あ', n: 2, ok: 2, avgMs: 1000 },
    { itemId: 'い', n: 2, ok: 2, avgMs: 2000 },
    { itemId: 'う', n: 2, ok: 2, avgMs: 3000 },
    { itemId: 'え', n: 2, ok: 0, avgMs: 0 },
  ];
  it('平均±0.5σで3段階', () => {
    const m = speedLevels(items);
    expect([m.get('あ'), m.get('い'), m.get('う'), m.get('え')]).toEqual(['fast', 'mid', 'slow', undefined]);
  });
  it('遅い順、正解なしは除く', () => {
    expect(slowest(items).map((s) => s.itemId)).toEqual(['う', 'い', 'あ']);
  });
});

it('formatTotal', () => {
  expect(formatTotal(null)).toBe('-');
  expect(formatTotal((2 * 60 + 5) * 60000 + 30000)).toBe('2h 05m');
});
