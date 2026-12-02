/**
 * 2026-12 の割り当て変更（旧かな → 新かな）。
 * 記録は itemId = かな で持っているので、DB の移行（db.ts の version 2）で使う。
 * ここに無いかな（エッジの あ・た など）は変わらない。
 */
export const KANA_REMAP_2026_12: Record<'edge' | 'corner', Record<string, string>> = {
  edge: {
    い: 'す', う: 'さ', え: 'う', か: 'え', き: 'ち', く: 'せ', け: 'け', さ: 'い',
    し: 'て', す: 'し', せ: 'き', た: 'た', ち: 'つ', つ: 'く', て: 'か', ま: 'ま',
    み: 'め', む: 'む', め: 'み', り: 'り', る: 'る', れ: 'れ',
  },
  corner: {
    い: 'せ', う: 'さ', え: 'え', き: 'つ', く: 'け', け: 'か', さ: 'た', し: 'て',
    す: 'く', せ: 'き', た: 'い', ち: 'す', つ: 'し', て: 'う', み: 'め', む: 'む',
    め: 'み', ら: 'り', り: 'る', る: 'れ', れ: 'ら',
  },
};

export function remapKana(mode: string, kana: string | undefined): string | undefined {
  if (kana === undefined || (mode !== 'edge' && mode !== 'corner')) return kana;
  return KANA_REMAP_2026_12[mode][kana] ?? kana;
}
