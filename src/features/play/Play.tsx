import { useCallback, useRef, useState } from 'react';
import Header from '../../components/Header';
import { Segmented } from '../../components/ui';
import { letterPairs } from '../../data/letterpairs';
import { db, loadSettings, loadStates, loadThresholds, newIntroducedToday, recordAnswer } from '../../db/db';
import { MODES } from '../../modes';
import { go } from '../../router';
import { playJudge, unlockSound } from '../../lib/sound';
import { readPref, writePref } from '../../lib/prefs';
import { buildSet } from '../../srs/session';
import { srsKey, type Mode, type SpeedThresholds } from '../../srs/scheduler';
import StickerRunner from './StickerRunner';
import LetterPairRunner from './LetterPairRunner';
import Result from './Result';
import type { JudgeInfo, QuestionOutcome } from './types';

type Phase = 'ready' | 'loading' | 'playing' | 'result';

const GROUPS = ['すべて', ...new Set(letterPairs.map((c) => c.group))];

interface Session {
  id: string;
  items: string[];
  thresholds: SpeedThresholds;
  showWord: boolean;
}

export default function Play({ mode }: { mode: Mode }) {
  const def = MODES[mode];
  const [phase, setPhase] = useState<Phase>('ready');
  const [weakFirst, setWeakFirst] = useState(() => readPref(`weakFirst:${mode}`, false));
  const [group, setGroup] = useState(() => readPref('lp:group', 'すべて'));
  const [starOnly, setStarOnly] = useState(() => readPref('lp:starOnly', false));
  const [session, setSession] = useState<Session | null>(null);
  const [index, setIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<QuestionOutcome[]>([]);
  const [empty, setEmpty] = useState('');
  const judged = useRef<Set<number>>(new Set());

  async function start() {
    unlockSound();
    setPhase('loading');
    setEmpty('');

    let pool = def.itemIds;
    if (mode === 'lp') {
      const stars = new Set(await db.stars.where('mode').equals('lp').primaryKeys());
      pool = letterPairs
        .filter((c) => (group === 'すべて' || c.group === group) && (!starOnly || stars.has(srsKey('lp', c.id))))
        .map((c) => c.id);
    }
    if (pool.length === 0) {
      setEmpty(starOnly ? '★のついたカードがないよ' : '出せる問題がないよ');
      setPhase('ready');
      return;
    }

    const [states, thresholds, settings] = await Promise.all([loadStates(mode), loadThresholds(mode), loadSettings()]);
    const newRemaining =
      mode === 'lp' && !starOnly ? settings.lpNewPerDay - (await newIntroducedToday('lp')) : Infinity;
    const items = buildSet(pool, states, { now: Date.now(), count: def.count, newRemaining, weakFirst });

    judged.current = new Set();
    setSession({ id: Date.now().toString(36), items, thresholds, showWord: settings.showWord });
    setIndex(0);
    setOutcomes([]);
    setPhase('playing');
  }

  const onJudged = useCallback(
    (j: JudgeInfo) => {
      if (!session || judged.current.has(index)) return;
      judged.current.add(index);
      playJudge(j.correct);
      setOutcomes((o) => [...o, { itemId: j.itemId, correct: j.correct, ms: j.ms, label: j.label }]);
      // 判定の時点で保存する（すぐ画面を離れても残るように）
      void recordAnswer({
        mode,
        itemId: j.itemId,
        correct: j.correct,
        grade: j.grade,
        ms: j.ms,
        answer: j.answer,
        sessionId: session.id,
      });
    },
    [mode, session, index],
  );

  const onDone = useCallback(() => {
    if (!session) return;
    if (index + 1 >= session.items.length) setPhase('result');
    else setIndex(index + 1);
  }, [session, index]);

  const right = phase === 'playing' && session ? `${index + 1} / ${session.items.length}` : '';

  return (
    <div className={`screen ${phase === 'playing' ? 'playing' : ''}`}>
      <Header title={def.title} right={right} />

      {(phase === 'ready' || phase === 'loading') && (
        <div className="ready">
          <p className="how-to">{def.howTo}</p>
          <p className="set-info">{def.count}問</p>
          {mode === 'lp' && (
            <div className="ready-options">
              <select
                value={group}
                aria-label="出題する行"
                onChange={(e) => {
                  setGroup(e.target.value);
                  writePref('lp:group', e.target.value);
                }}
              >
                {GROUPS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <Segmented
                label="出題するカード"
                value={starOnly ? 'star' : 'all'}
                options={[
                  { value: 'all', label: 'すべて' },
                  { value: 'star', label: '★のみ' },
                ]}
                onChange={(v) => {
                  setStarOnly(v === 'star');
                  writePref('lp:starOnly', v === 'star');
                }}
              />
            </div>
          )}
          <label className="toggle">
            <input
              type="checkbox"
              checked={weakFirst}
              onChange={(e) => {
                setWeakFirst(e.target.checked);
                writePref(`weakFirst:${mode}`, e.target.checked);
              }}
            />
            苦手を多めに出す
          </label>
          {empty && <p className="note">{empty}</p>}
          <button className="btn primary big" onClick={start} disabled={phase === 'loading'}>
            スタート
          </button>
        </div>
      )}

      {phase === 'playing' && session && (
        mode === 'lp' ? (
          <LetterPairRunner
            key={index}
            itemId={session.items[index]}
            thresholds={session.thresholds}
            showWord={session.showWord}
            onJudged={onJudged}
            onDone={onDone}
          />
        ) : (
          <StickerRunner
            key={index}
            mode={mode}
            itemId={session.items[index]}
            thresholds={session.thresholds}
            onJudged={onJudged}
            onDone={onDone}
          />
        )
      )}

      {phase === 'result' && <Result outcomes={outcomes} onRetry={start} onMenu={() => go('')} />}
    </div>
  );
}
