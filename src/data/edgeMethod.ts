/** エッジの解き方（バッファ さ と交換する手順） */

export type EdgeSwap = 'T' | 'Ja' | 'Jb';

export interface Algorithm {
  name: string;
  short: string;
  moves: string;
}

/** 交換手順（バッファ さ と、あ・か・え のどれかを入れ替える） */
export const EDGE_SWAPS: Record<EdgeSwap, Algorithm & { swap: string }> = {
  T: { swap: 'さ⇔か', name: 'T-perm', short: 'T', moves: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  Ja: { swap: 'さ⇔あ', name: 'J-perm:a', short: 'Ja', moves: "R U R' F' R U R' U' R' F R2 U' R' U'" },
  Jb: { swap: 'さ⇔え', name: 'J-perm:b', short: 'Jb', moves: "Rw R'2 F R F' R U'2 Rw' U Rw U'2 Rw'" },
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
  い: { setup: 'D L2', swap: 'T' },
  う: { setup: "D' L2", swap: 'T' },
  え: { setup: '', swap: 'Jb' },
  か: { setup: '', swap: 'T' },
  き: { setup: 'L', swap: 'T' },
  く: { setup: 'L2', swap: 'T' },
  け: { setup: "L'", swap: 'T' },
  し: { setup: "Dw2 L'", swap: 'T' },
  す: { setup: 'D2 L2', swap: 'T' },
  せ: { setup: 'Dw2 L', swap: 'T' },
  た: { setup: 'M', swap: 'Jb' },
  ち: { setup: 'M', swap: 'Ja' },
  つ: { setup: "M'", swap: 'Jb' },
  て: { setup: "M'", swap: 'Ja' },
  ま: { setup: "L Dw' L", swap: 'T' },
  み: { setup: "Dw L'", swap: 'T' },
  む: { setup: "D M'", swap: 'Jb' },
  め: { setup: "Dw' L", swap: 'T' },
  り: { setup: 'Dw L', swap: 'T' },
  る: { setup: "D' M'", swap: 'Jb' },
  れ: { setup: "Dw' L'", swap: 'T' },
};
