import { weakness, type SrsState } from './scheduler';

export interface BuildSetOptions {
  /** 1セットの問題数 */
  count: number;
  /** 今日あと何問の新規を出してよいか（レターペア用。上限なしは Infinity） */
  newRemaining: number;
  /** 苦手を多めに出す */
  weakFirst: boolean;
  random?: () => number;
}

function shuffled<T>(arr: T[], rnd: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** 最後に出てからの順位でつける重み（最近出たものほど小さい） */
const MIN_RECENCY = 0.02;
/** 苦手度が中央値を1上回るごとに、重みを何倍ぶん足すか */
const WEAK_BOOST = 2;

/**
 * 各問題の出やすさ（重み）を返す。
 * - しばらく出ていないものほど重い（一度も出ていないものが最も重い）
 * - 「苦手を多めに」のときだけ、苦手度が全体の中央値より高いものをさらに重くする
 */
export function itemWeights(
  itemIds: string[],
  states: Map<string, SrsState>,
  opts: { weakFirst: boolean; random?: () => number },
): Map<string, number> {
  const rnd = opts.random ?? Math.random;
  const n = itemIds.length;
  // 同じ lastSeen（未出題どうしなど）はランダムな順にする
  const byAge = shuffled(itemIds, rnd).sort(
    (a, b) => (states.get(a)?.lastSeen ?? -Infinity) - (states.get(b)?.lastSeen ?? -Infinity),
  );

  const seen = itemIds.map((id) => states.get(id)).filter((s): s is SrsState => !!s);
  const base = median(seen.map(weakness));

  const weights = new Map<string, number>();
  byAge.forEach((id, rank) => {
    let w = Math.max(MIN_RECENCY, ((n - rank) / n) ** 2);
    const s = states.get(id);
    if (opts.weakFirst && s) w *= 1 + Math.max(0, weakness(s) - base) * WEAK_BOOST;
    weights.set(id, w);
  });
  return weights;
}

/**
 * 1セット分の出題を作る（重みつきランダム。同じ問題はセット内で重ねない）。
 * 一度出たものは出にくく、長く出ていないものは出やすくして、偏りや連続を防ぐ。
 */
export function buildSet(itemIds: string[], states: Map<string, SrsState>, opts: BuildSetOptions): string[] {
  const rnd = opts.random ?? Math.random;
  const n = Math.min(opts.count, itemIds.length);

  // 新規の上限を超える未出題は外す。ただし問題数に足りないときは戻す
  const fresh = shuffled(
    itemIds.filter((id) => !states.has(id)),
    rnd,
  );
  const allowedFresh = fresh.slice(0, Math.max(0, opts.newRemaining));
  let pool = [...itemIds.filter((id) => states.has(id)), ...allowedFresh];
  if (pool.length < n) pool = [...pool, ...fresh.slice(allowedFresh.length, allowedFresh.length + n - pool.length)];

  const weights = itemWeights(pool, states, { weakFirst: opts.weakFirst, random: rnd });

  // 重みつきの非復元抽出（Efraimidis–Spirakis）：u^(1/w) の大きい順に取る
  return pool
    .map((id) => ({ id, key: Math.pow(Math.max(rnd(), 1e-12), 1 / weights.get(id)!) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, n)
    .map((x) => x.id);
}
