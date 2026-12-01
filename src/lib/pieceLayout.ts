import type { CubeColor } from '../data/stickers';

/** 等角投影で見える3面 */
export type Face = 'top' | 'left' | 'right';

export interface PieceLayout {
  /** 面ごとの色。null はステッカーのない面（プラスチック部分） */
  faces: Record<Face, CubeColor | null>;
  target: Face;
}

/**
 * コーナーの3色を、外側から見て時計回りに並べたもの。
 * 配色は 上:白 下:黄 前:緑 後:青 右:赤 左:オレンジ。
 * 座標の符号の積が正のコーナーは (上下, 左右, 前後)、負のコーナーは (上下, 前後, 左右) の順になる。
 */
export const CORNER_CYCLES: CubeColor[][] = [
  ['白', '赤', '緑'], // UFR
  ['白', '緑', 'オレンジ'], // UFL
  ['白', '青', '赤'], // UBR
  ['白', 'オレンジ', '青'], // UBL
  ['黄', '緑', '赤'], // DFR
  ['黄', 'オレンジ', '緑'], // DFL
  ['黄', '赤', '青'], // DBR
  ['黄', '青', 'オレンジ'], // DBL
];

const sameSet = (a: CubeColor[], b: CubeColor[]) => a.length === b.length && a.every((c) => b.includes(c));

/** 画面上で時計回りに並ぶ面の順（上 → 右下 → 左下） */
const CLOCKWISE: Face[] = ['top', 'right', 'left'];

export function layoutPiece(
  colors: CubeColor[],
  target: CubeColor,
  random: () => number = Math.random,
): PieceLayout {
  const faces: Record<Face, CubeColor | null> = { top: null, left: null, right: null };

  if (colors.length === 3) {
    const cycle = CORNER_CYCLES.find((c) => sameSet(c, colors));
    if (!cycle) throw new Error(`存在しないコーナー: ${colors.join('・')}`);
    // 時計回りの順を保ったまま、どの色を上に来させるかだけをランダムにする
    const shift = Math.floor(random() * 3);
    CLOCKWISE.forEach((f, i) => (faces[f] = cycle[(i + shift) % 3]));
  } else {
    // エッジ：3面のうち2面を選び、色の割り当てもランダム
    const pairs: [Face, Face][] = [
      ['top', 'left'],
      ['top', 'right'],
      ['left', 'right'],
    ];
    const [f1, f2] = pairs[Math.floor(random() * pairs.length)];
    const swap = random() < 0.5;
    faces[f1] = swap ? colors[1] : colors[0];
    faces[f2] = swap ? colors[0] : colors[1];
  }

  const targetFace = (Object.keys(faces) as Face[]).find((f) => faces[f] === target)!;
  return { faces, target: targetFace };
}
