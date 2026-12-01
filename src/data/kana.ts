/** かなボタンの並び（行 = 母音、列 = 子音） */
export const KANA_ROWS: string[][] = [
  ['あ', 'か', 'さ', 'た', 'ま', 'ら'],
  ['い', 'き', 'し', 'ち', 'み', 'り'],
  ['う', 'く', 'す', 'つ', 'む', 'る'],
  ['え', 'け', 'せ', 'て', 'め', 'れ'],
];

/** 行ごとのまとまり（あ行：あいうえ、か行：かきくけ …）。パッドとヒートマップで使う */
export const KANA_GROUPS: { label: string; kana: string[] }[] = KANA_ROWS[0].map((head, col) => ({
  label: `${head}行`,
  kana: KANA_ROWS.map((row) => row[col]),
}));

/** 五十音順（あいうえ かきくけ …） */
export const KANA_GOJUON: string[] = KANA_ROWS[0].flatMap((_, col) => KANA_ROWS.map((row) => row[col]));
