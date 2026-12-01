import { weakness, type SrsState } from './scheduler';

export interface BuildSetOptions {
  now: number;
  /** 1セットの問題数 */
  count: number;
  /** 今日あと何問の新規を出してよいか */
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

/**
 * 1セット分の出題を作る（同じ問題はセット内で重ねない）。
 * 通常：期限切れ（古い順） → 新規 → しばらく出ていない順。
 * 苦手を多めに：セットの半分を苦手度の高い順で先に埋める。
 * 最後に並びをシャッフルして、同じ順番で出ないようにする。
 */
export function buildSet(itemIds: string[], states: Map<string, SrsState>, opts: BuildSetOptions): string[] {
  const rnd = opts.random ?? Math.random;
  const n = Math.min(opts.count, itemIds.length);
  const picked: string[] = [];
  const taken = new Set<string>();
  const take = (id: string) => {
    if (picked.length < n && !taken.has(id)) {
      picked.push(id);
      taken.add(id);
    }
  };

  const seen = itemIds.map((id) => states.get(id)).filter((s): s is SrsState => !!s);

  if (opts.weakFirst) {
    const weak = seen.filter((s) => s.lapses > 0 || s.ease < 2.5 || s.avgMs > 0).sort((a, b) => weakness(b) - weakness(a));
    weak.slice(0, Math.ceil(n / 2)).forEach((s) => take(s.itemId));
  }

  seen
    .filter((s) => s.due <= opts.now)
    .sort((a, b) => a.due - b.due)
    .forEach((s) => take(s.itemId));

  const fresh = shuffled(
    itemIds.filter((id) => !states.has(id)),
    rnd,
  );
  fresh.slice(0, Math.max(0, opts.newRemaining)).forEach(take);

  [...seen].sort((a, b) => a.lastSeen - b.lastSeen).forEach((s) => take(s.itemId));

  // 新規の上限に達していても、問題数が足りなければ新規で埋める
  fresh.forEach(take);

  return shuffled(picked, rnd);
}
