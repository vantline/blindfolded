import type { Grade } from '../../srs/scheduler';
import type { SpeedThresholds } from '../../srs/scheduler';

/** 1問の結果 */
export interface QuestionOutcome {
  itemId: string;
  correct: boolean;
  ms: number;
  /** 結果画面に出す問題の表記 */
  label: string;
}

/** 判定の時点で保存する内容 */
export interface JudgeInfo {
  itemId: string;
  correct: boolean;
  grade: Grade;
  ms: number;
  answer: string;
  label: string;
}

export interface RunnerProps {
  itemId: string;
  thresholds: SpeedThresholds;
  /** 判定が決まった瞬間（ここで記録を保存する） */
  onJudged: (j: JudgeInfo) => void;
  /** 次の問題へ進む */
  onDone: () => void;
}

/** 正解後に自動で次へ進むまでの時間 */
export const AUTO_NEXT_MS = 900;
