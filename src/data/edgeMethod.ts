/** エッジの解き方（バッファ い と交換する手順） */

export type EdgeSwap = 'T' | 'Ja' | 'Jb';

export interface Algorithm {
  name: string;
  short: string;
  moves: string;
}

/** 交換手順（バッファ い と、あ・う・え のどれかを入れ替える） */
export const EDGE_SWAPS: Record<EdgeSwap, Algorithm & { swap: string }> = {
  T: { swap: 'い⇔え', name: 'T-perm', short: 'T', moves: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  Ja: { swap: 'い⇔あ', name: 'J-perm:a', short: 'Ja', moves: "R U R' F' R U R' U' R' F R2 U' R' U'" },
  Jb: { swap: 'い⇔う', name: 'J-perm:b', short: 'Jb', moves: "Rw R'2 F R F' R U'2 Rw' U Rw U'2 Rw'" },
};

/** パリティ解消手順 */
export const PARITY: Algorithm = {
  name: 'R-perm',
  short: 'R',
  moves: "R U R' F' R U2 R' U2 R' F R U R U2 R' U'",
};

/** 各かなのセットアップと交換（セットアップ '' は不要） */
export const EDGE_SETUPS: Record<string, { setup: string; swap: EdgeSwap }> = {
  あ: { setup: '', swap: 'Ja' },
  う: { setup: '', swap: 'Jb' },
  え: { setup: '', swap: 'T' },
  か: { setup: "M'", swap: 'Ja' },
  き: { setup: 'Dw2 L', swap: 'T' },
  く: { setup: "M'", swap: 'Jb' },
  け: { setup: "L'", swap: 'T' },
  さ: { setup: "D' L2", swap: 'T' },
  し: { setup: 'D2 L2', swap: 'T' },
  す: { setup: 'D L2', swap: 'T' },
  せ: { setup: 'L2', swap: 'T' },
  た: { setup: 'M', swap: 'Jb' },
  ち: { setup: 'L', swap: 'T' },
  つ: { setup: 'M', swap: 'Ja' },
  て: { setup: "Dw2 L'", swap: 'T' },
  ま: { setup: "L Dw' L", swap: 'T' },
  み: { setup: "Dw' L", swap: 'T' },
  む: { setup: "D M'", swap: 'Jb' },
  め: { setup: "Dw L'", swap: 'T' },
  り: { setup: 'Dw L', swap: 'T' },
  る: { setup: "D' M'", swap: 'Jb' },
  れ: { setup: "Dw' L'", swap: 'T' },
};
