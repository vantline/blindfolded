import { letterPairs } from './data/letterpairs';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from './data/stickers';
import type { Mode } from './srs/scheduler';

export interface ModeDef {
  id: Mode;
  /** ホームのボタンと統計のタブに出す短い名前 */
  name: string;
  /** 練習画面のタイトル */
  title: string;
  /** 開始前に出すやり方（1文） */
  howTo: string;
  /** 1セットの問題数 */
  count: number;
  /** 出題対象の itemId 一覧 */
  itemIds: string[];
}

export const MODES: Record<Mode, ModeDef> = {
  edge: {
    id: 'edge',
    name: 'エッジ',
    title: 'エッジ',
    howTo: '矢印の面の文字を、かなで答える',
    count: 10,
    itemIds: EDGE_PROBLEMS.map((p) => p.answer),
  },
  corner: {
    id: 'corner',
    name: 'コーナー',
    title: 'コーナー',
    howTo: '矢印の面の文字を、かなで答える',
    count: 10,
    itemIds: CORNER_PROBLEMS.map((p) => p.answer),
  },
  lp: {
    id: 'lp',
    name: 'レターペア',
    title: 'レターペア',
    howTo: '2文字からイメージを思い浮かべて、めくって確かめる',
    count: 10,
    itemIds: letterPairs.map((c) => c.id),
  },
};

export const MODE_LIST: ModeDef[] = [MODES.edge, MODES.corner, MODES.lp];

export const isMode = (s: string | undefined): s is Mode => s === 'edge' || s === 'corner' || s === 'lp';
