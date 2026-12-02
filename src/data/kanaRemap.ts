type KanaTable = Record<'edge' | 'corner', Record<string, string>>;

/**
 * 2026-12 の割り当て変更（旧かな → 新かな）。DB の version 2 で記録をこの表で移した。
 * その後、旧かなに戻したので、version 3 で逆の表（KANA_REVERT_2026_12）で戻す。
 * ここに無いかな（エッジの あ など）は変わらない。
 */
export const KANA_REMAP_2026_12: KanaTable = {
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

const invert = (m: Record<string, string>) => Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]));

/** 新かな → 旧かな */
export const KANA_REVERT_2026_12: KanaTable = {
  edge: invert(KANA_REMAP_2026_12.edge),
  corner: invert(KANA_REMAP_2026_12.corner),
};

export function remapKana(mode: string, kana: string | undefined, table: KanaTable = KANA_REMAP_2026_12): string | undefined {
  if (kana === undefined || (mode !== 'edge' && mode !== 'corner')) return kana;
  return table[mode][kana] ?? kana;
}
