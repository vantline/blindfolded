export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const fmtSec = (ms: number) => `${(ms / 1000).toFixed(2)}秒`;

export const imageUrl = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;

export const REASON_LABEL = { due: '復習', new: '新規', weak: '苦手' } as const;
