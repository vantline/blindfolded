import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import Header from '../components/Header';
import Piece from '../components/Piece';
import CubeNet from '../components/CubeNet';
import { Modal, Segmented, Tabs } from '../components/ui';
import { KANA_GOJUON } from '../data/kana';
import { EDGE_SETUPS, EDGE_SWAPS, PARITY } from '../data/edgeMethod';
import { CORNER_SETUPS, CORNER_SWAP } from '../data/cornerMethod';
import { letterPairs, type LetterPair } from '../data/letterpairs';
import { CORNER_PROBLEMS, EDGE_PROBLEMS, type StickerProblem } from '../data/stickers';
import { db, toggleStar } from '../db/db';
import { layoutPiece, type PieceLayout } from '../lib/pieceLayout';
import { imageUrl } from '../lib/util';
import { readPref, writePref } from '../lib/prefs';
import { srsKey } from '../srs/scheduler';

type Tab = 'scheme' | 'lp';
type Kind = 'edge' | 'corner';

const GROUPS = ['すべて', ...new Set(letterPairs.map((c) => c.group))];
const BUFFER: Record<Kind, string> = {
  edge: 'バッファは 白・赤（さ・ら）',
  corner: 'バッファは 白・青・オレンジ（あ・か・ま）',
};

/** エッジの交換手順とパリティ解消手順の表 */
function EdgeAlgTables() {
  return (
    <>
      <section className="alg-section">
        <h3>エッジ交換手順</h3>
        <table className="alg-table">
          <thead>
            <tr>
              <th>交換</th>
              <th>手順</th>
              <th>回転記号</th>
            </tr>
          </thead>
          <tbody>
            {Object.values(EDGE_SWAPS).map((a) => (
              <tr key={a.short}>
                <td className="nowrap">{a.swap}</td>
                <td>
                  {a.name}({a.short})
                </td>
                <td className="moves">{a.moves}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="alg-section">
        <h3>パリティ解消手順</h3>
        <table className="alg-table">
          <thead>
            <tr>
              <th>手順</th>
              <th>回転記号</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                {PARITY.name}({PARITY.short})
              </td>
              <td className="moves">{PARITY.moves}</td>
            </tr>
          </tbody>
        </table>
      </section>
    </>
  );
}

/** コーナーの交換手順の表 */
function CornerAlgTable() {
  return (
    <section className="alg-section">
      <h3>コーナー交換手順</h3>
      <table className="alg-table">
        <thead>
          <tr>
            <th>交換</th>
            <th>手順</th>
            <th>回転記号</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="nowrap">{CORNER_SWAP.swap}</td>
            <td>
              {CORNER_SWAP.name}({CORNER_SWAP.short})
            </td>
            <td className="moves">{CORNER_SWAP.moves}</td>
          </tr>
        </tbody>
      </table>
      <p className="note alg-note">※{CORNER_SWAP.note}</p>
    </section>
  );
}

/** カードの説明。エッジはセットアップと交換、コーナーはセットアップだけ */
function CardDesc({ kind, p }: { kind: Kind; p: StickerProblem }) {
  if (kind === 'corner') {
    const setup = CORNER_SETUPS[p.answer];
    return <span className="colors">{setup === undefined ? '' : setup || '-'}</span>;
  }
  const m = EDGE_SETUPS[p.answer];
  if (!m) return null;
  return (
    <span className="colors">
      {m.setup || '-'}
      <br />
      {m.swap}
    </span>
  );
}

/** 一覧では、問われている面が上に来る向きで描く */
function topLayout(p: StickerProblem): PieceLayout {
  for (const r of [0, 0.34, 0.67]) {
    for (const s of [0, 0.6]) {
      const vals = [r, s];
      let i = 0;
      const l = layoutPiece(p.colors, p.target, () => vals[i++ % 2]);
      if (l.target === 'top') return l;
    }
  }
  return layoutPiece(p.colors, p.target);
}

function SchemeTab() {
  const [kind, setKind] = useState<Kind>(() => readPref('manual:kind', 'edge'));
  const [open, setOpen] = useState<StickerProblem | null>(null);
  const all = kind === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS;
  // 一覧は五十音順（あいうえ かきくけ …）
  const problems = useMemo(
    () => [...all].sort((a, b) => KANA_GOJUON.indexOf(a.answer) - KANA_GOJUON.indexOf(b.answer)),
    [all],
  );
  // 問題に出てこないかな＝バッファ
  const buffer = useMemo(() => new Set(KANA_GOJUON.filter((k) => !all.some((p) => p.answer === k))), [all]);

  return (
    <>
      <Segmented
        label="パーツの種類"
        value={kind}
        options={[
          { value: 'edge', label: 'エッジ' },
          { value: 'corner', label: 'コーナー' },
        ]}
        onChange={(v) => {
          setKind(v);
          writePref('manual:kind', v);
        }}
      />
      <CubeNet kind={kind} buffer={buffer} />
      <p className="note">点線のマスはバッファ</p>
      {kind === 'edge' ? <EdgeAlgTables /> : <CornerAlgTable />}
      <div className="manual-grid">
        {problems.map((p) => (
          <button key={p.answer} className="manual-card" onClick={() => setOpen(p)}>
            <Piece layout={topLayout(p)} />
            <span className="kana-big">{p.answer}</span>
            <CardDesc kind={kind} p={p} />
          </button>
        ))}
      </div>
      <p className="note">
        上の面（矢印の面）の文字。{BUFFER[kind]}。
        <br />
        {kind === 'edge' && (
          <>
            かなの下の1行目はセットアップ、2行目は交換手順（略称）。
            <br />
          </>
        )}
        {kind === 'corner' && (
          <>
            かなの下はセットアップ。
            <br />
          </>
        )}
        配色は 上:白 下:黄 前:緑 後:青 右:赤 左:オレンジ。タップすると詳しく見られる
      </p>

      {open && (
        <Modal title={`「${open.answer}」の面`} onClose={() => setOpen(null)}>
          <div className="modal-body">
            <Piece layout={topLayout(open)} />
            {kind === 'edge' && EDGE_SETUPS[open.answer] ? (
              <dl className="setup-detail">
                <dt>セットアップ</dt>
                <dd>{EDGE_SETUPS[open.answer].setup || '-'}</dd>
                <dt>交換</dt>
                <dd>
                  {EDGE_SWAPS[EDGE_SETUPS[open.answer].swap].name}
                  <br />
                  <span className="moves">{EDGE_SWAPS[EDGE_SETUPS[open.answer].swap].moves}</span>
                </dd>
              </dl>
            ) : kind === 'corner' && open.answer in CORNER_SETUPS ? (
              <dl className="setup-detail">
                <dt>セットアップ</dt>
                <dd>{CORNER_SETUPS[open.answer] || '-'}</dd>
                <dt>交換</dt>
                <dd>
                  {CORNER_SWAP.name}
                  <br />
                  <span className="moves">{CORNER_SWAP.moves}</span>
                </dd>
              </dl>
            ) : (
              <p className="lp-word">
                {open.colors.join('・')} の {open.target} → {open.answer}
              </p>
            )}
            <p className="note">
              同じパーツの他の面：
              {(kind === 'edge' ? EDGE_PROBLEMS : CORNER_PROBLEMS)
                .filter((q) => q !== open && q.colors.every((c) => open.colors.includes(c)))
                .map((q) => `${q.target}→${q.answer}`)
                .join('、') || 'なし'}
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}

function LetterPairTab() {
  const [group, setGroup] = useState(() => readPref('manual:group', 'あ行'));
  const [open, setOpen] = useState<LetterPair | null>(null);
  const stars = useLiveQuery(() => db.stars.where('mode').equals('lp').primaryKeys(), [], [] as string[]);
  const starSet = useMemo(() => new Set(stars), [stars]);
  const list = letterPairs.filter((c) => group === 'すべて' || c.group === group);

  return (
    <>
      <div className="filter-row">
        <select
          value={group}
          aria-label="表示する行"
          onChange={(e) => {
            setGroup(e.target.value);
            writePref('manual:group', e.target.value);
          }}
        >
          {GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </div>
      <div className="lp-list">
        {list.map((c) => (
          <button key={c.id} className="lp-cell" onClick={() => setOpen(c)}>
            <b>{c.pair}</b>
            <span>
              {starSet.has(srsKey('lp', c.id)) ? '★ ' : ''}
              {c.word}
            </span>
          </button>
        ))}
      </div>
      <p className="note">{list.length}ペア。タップすると画像が見られる</p>

      {open && (
        <Modal title={open.pair} onClose={() => setOpen(null)}>
          <div className="modal-body">
            <img src={imageUrl(open.image)} alt={open.word} style={{ maxWidth: '100%', maxHeight: 260 }} />
            <p className="lp-word">{open.word}</p>
            <button className="btn" onClick={() => void toggleStar('lp', open.id)}>
              {starSet.has(srsKey('lp', open.id)) ? '★を外す' : '★をつける'}
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

export default function Manual() {
  const [tab, setTab] = useState<Tab>(() => readPref('manual:tab', 'scheme'));

  return (
    <div className="screen">
      <Header title="マニュアル" />
      <Tabs
        value={tab}
        options={[
          { value: 'scheme', label: '文字の割り当て' },
          { value: 'lp', label: 'レターペア' },
        ]}
        onChange={(v) => {
          setTab(v);
          writePref('manual:tab', v);
        }}
      />
      {tab === 'scheme' ? <SchemeTab /> : <LetterPairTab />}
    </div>
  );
}
