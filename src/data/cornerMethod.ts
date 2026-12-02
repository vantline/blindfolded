import type { Algorithm } from './edgeMethod';

/** コーナーの交換手順（バッファ あ と る を入れ替える。1種類だけ） */
export const CORNER_SWAP: Algorithm & { swap: string; note: string } = {
  swap: 'あ⇔る',
  name: 'Y-perm',
  short: 'Y',
  moves: "R U' R' U' R U R' F' R U R' U' R' F R",
  note: '厳密にはY-permの開始「F」、終了「F’」を削った手順',
};

/** 各かなのセットアップ（'' は不要） */
export const CORNER_SETUPS: Record<string, string> = {
  い: "D F'",
  う: "F'",
  え: "F R'",
  き: "D' R",
  く: 'D',
  け: "F' D",
  さ: "R' F",
  し: "D'",
  す: 'D R',
  せ: 'F2 D',
  た: "R D'",
  ち: "D2 F'",
  つ: "D' F'",
  て: 'F',
  み: 'D2',
  む: 'D2 R',
  め: 'F2',
  ら: 'R2',
  り: 'R',
  る: '',
  れ: "R'",
};
