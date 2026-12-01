import { describe, expect, it } from 'vitest';
import type { AnswerLog } from '../../db/db';
import { analyze, heatColor } from './analyze';

const NOW = 1_700_000_000_000;
const log = (itemId: string, correct: boolean, ms: number, answer?: string, at = NOW): AnswerLog => ({
  mode: 'edge',
  itemId,
  correct,
  grade: correct ? 2 : 0,
  ms,
  at,
  day: at === NOW ? 'today' : 'old',
  source: 'drill',
  answer,
});

describe('analyze', () => {
  const logs = [
    log('あ', true, 800),
    log('あ', true, 1200),
    log('い', false, 3000, 'う'),
    log('い', false, 2500, 'う'),
    log('い', true, 4000),
    log('う', false, 900, 'え', NOW - 30 * 24 * 60 * 60 * 1000),
  ];
  const r = analyze(logs, NOW, 'today');

  it('期間ごとの回数・正答率・平均時間', () => {
    expect(r.periods[0]).toMatchObject({ label: '今日', n: 5, rate: 0.6 });
    expect(r.periods[2].n).toBe(6);
    expect(r.periods[0].avgMs).toBe(2000);
  });

  it('苦手トップは2回以上出た項目を正答率の低い順', () => {
    expect(r.weak.map((w) => w.itemId)).toEqual(['い', 'あ']);
  });

  it('まちがえやすい組み合わせを回数順に数える', () => {
    expect(r.confusions[0]).toEqual({ item: 'い', answer: 'う', n: 2 });
  });

  it('正解だけを時間で分ける', () => {
    expect(r.buckets.map((b) => b.n)).toEqual([1, 1, 0, 1, 0]);
  });

  it('ヒートマップの色', () => {
    expect(heatColor(undefined)).toBeUndefined();
    expect(heatColor({ itemId: 'x', n: 2, ok: 2, avgMs: 0 })).toBe('hsl(120 65% 80%)');
    expect(heatColor({ itemId: 'x', n: 2, ok: 0, avgMs: 0 })).toBe('hsl(0 65% 80%)');
  });
});
