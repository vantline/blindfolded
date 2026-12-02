import type { Algorithm } from './edgeMethod';

/** コーナーの交換手順（バッファ あ と れ を入れ替える。1種類だけ） */
export const CORNER_SWAP: Algorithm & { swap: string; note: string } = {
  swap: 'あ⇔れ',
  name: 'Y-perm',
  short: 'Y',
  moves: "R U' R' U' R U R' F' R U R' U' R' F R",
  note: '厳密にはY-permの開始「F」、終了「F’」を削った手順',
};

/** 各かなのセットアップ（'' は不要） */
export const CORNER_SETUPS: Record<string, string> = {
  い: "R D'",
  う: 'F',
  え: "F R'",
  か: "F' D",
  き: 'F2 D',
  く: 'D R',
  け: 'D',
  さ: "F'",
  し: "D' F'",
  す: "D2 F'",
  せ: "D F'",
  た: "R' F",
  つ: "D' R",
  て: "D'",
  み: 'F2',
  む: 'D2 R',
  め: 'D2',
  ら: "R'",
  り: 'R2',
  る: 'R',
  れ: '',
};
