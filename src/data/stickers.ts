// legacy/bld-edge.html, legacy/bld-corner.html から移植
export type CubeColor = '白' | '黄' | '青' | '緑' | '赤' | 'オレンジ';

export const COLOR_HEX: Record<CubeColor, string> = {
  白: '#ffffff',
  黄: '#ffd500',
  青: '#0046ad',
  緑: '#009b48',
  赤: '#b71234',
  オレンジ: '#ff5800',
};

export interface StickerProblem {
  /** ピースを構成する色 */
  colors: CubeColor[];
  /** 問われているステッカーの色 */
  target: CubeColor;
  /** 答えのかな（モード内で一意なので itemId にも使う） */
  answer: string;
}

/** エッジ（バッファ: 白・赤 ＝ さ・ら） */
export const EDGE_PROBLEMS: StickerProblem[] = [
  { colors: ['白', '青'], target: '白', answer: 'あ' },
  { colors: ['白', '青'], target: '青', answer: 'た' },
  { colors: ['黄', '青'], target: '黄', answer: 'い' },
  { colors: ['黄', '青'], target: '青', answer: 'ち' },
  { colors: ['黄', '緑'], target: '黄', answer: 'う' },
  { colors: ['黄', '緑'], target: '緑', answer: 'つ' },
  { colors: ['白', '緑'], target: '白', answer: 'え' },
  { colors: ['白', '緑'], target: '緑', answer: 'て' },
  { colors: ['白', 'オレンジ'], target: '白', answer: 'か' },
  { colors: ['白', 'オレンジ'], target: 'オレンジ', answer: 'ま' },
  { colors: ['青', 'オレンジ'], target: '青', answer: 'き' },
  { colors: ['青', 'オレンジ'], target: 'オレンジ', answer: 'み' },
  { colors: ['黄', 'オレンジ'], target: '黄', answer: 'く' },
  { colors: ['黄', 'オレンジ'], target: 'オレンジ', answer: 'む' },
  { colors: ['緑', 'オレンジ'], target: '緑', answer: 'け' },
  { colors: ['緑', 'オレンジ'], target: 'オレンジ', answer: 'め' },
  { colors: ['青', '赤'], target: '青', answer: 'し' },
  { colors: ['青', '赤'], target: '赤', answer: 'り' },
  { colors: ['黄', '赤'], target: '黄', answer: 'す' },
  { colors: ['黄', '赤'], target: '赤', answer: 'る' },
  { colors: ['緑', '赤'], target: '緑', answer: 'せ' },
  { colors: ['緑', '赤'], target: '赤', answer: 'れ' },
];

/** コーナー（バッファ: 白・青・オレンジ ＝ あ・か・ま） */
export const CORNER_PROBLEMS: StickerProblem[] = [
  { colors: ['黄', '青', 'オレンジ'], target: '黄', answer: 'い' },
  { colors: ['黄', '青', 'オレンジ'], target: '青', answer: 'き' },
  { colors: ['黄', '青', 'オレンジ'], target: 'オレンジ', answer: 'み' },
  { colors: ['黄', '緑', 'オレンジ'], target: '黄', answer: 'う' },
  { colors: ['黄', '緑', 'オレンジ'], target: '緑', answer: 'く' },
  { colors: ['黄', '緑', 'オレンジ'], target: 'オレンジ', answer: 'む' },
  { colors: ['白', '緑', 'オレンジ'], target: '白', answer: 'え' },
  { colors: ['白', '緑', 'オレンジ'], target: '緑', answer: 'け' },
  { colors: ['白', '緑', 'オレンジ'], target: 'オレンジ', answer: 'め' },
  { colors: ['白', '青', '赤'], target: '白', answer: 'た' },
  { colors: ['白', '青', '赤'], target: '青', answer: 'さ' },
  { colors: ['白', '青', '赤'], target: '赤', answer: 'ら' },
  { colors: ['黄', '青', '赤'], target: '黄', answer: 'ち' },
  { colors: ['黄', '青', '赤'], target: '青', answer: 'し' },
  { colors: ['黄', '青', '赤'], target: '赤', answer: 'り' },
  { colors: ['黄', '緑', '赤'], target: '黄', answer: 'つ' },
  { colors: ['黄', '緑', '赤'], target: '緑', answer: 'す' },
  { colors: ['黄', '緑', '赤'], target: '赤', answer: 'る' },
  { colors: ['白', '緑', '赤'], target: '白', answer: 'て' },
  { colors: ['白', '緑', '赤'], target: '緑', answer: 'せ' },
  { colors: ['白', '緑', '赤'], target: '赤', answer: 'れ' },
];
