import { COLOR_HEX, type CubeColor } from '../data/stickers';

type Face = 'U' | 'L' | 'F' | 'R' | 'B' | 'D';

export const FACE_COLOR: Record<Face, CubeColor> = { U: '白', L: 'オレンジ', F: '緑', R: '赤', B: '青', D: '黄' };
/** 展開図での各面の左上の位置（行, 列。1面＝3マス） */
const FACE_POS: Record<Face, [number, number]> = { U: [0, 3], L: [3, 0], F: [3, 3], R: [3, 6], B: [3, 9], D: [6, 3] };

/** エッジ：各面の 上・左・右・下 のかな */
export const EDGE_NET: Record<Face, [string, string, string, string]> = {
  U: ['あ', 'か', 'さ', 'え'],
  L: ['ま', 'み', 'め', 'む'],
  F: ['て', 'け', 'せ', 'つ'],
  R: ['ら', 'れ', 'り', 'る'],
  B: ['た', 'し', 'き', 'ち'],
  D: ['う', 'く', 'す', 'い'],
};
/** コーナー：各面の 左上・右上・左下・右下 のかな */
export const CORNER_NET: Record<Face, [string, string, string, string]> = {
  U: ['あ', 'た', 'え', 'て'],
  L: ['ま', 'め', 'み', 'む'],
  F: ['け', 'せ', 'く', 'す'],
  R: ['れ', 'ら', 'る', 'り'],
  B: ['さ', 'か', 'し', 'き'],
  D: ['う', 'つ', 'い', 'ち'],
};

/** 暗い面の色では文字を白にする */
const DARK: CubeColor[] = ['青', '緑', '赤'];

interface Cell {
  key: string;
  row: number;
  col: number;
  text: string;
  color?: CubeColor;
  center?: boolean;
  buffer?: boolean;
}

function cells(kind: 'edge' | 'corner', buffer: Set<string>): Cell[] {
  const out: Cell[] = [];
  (Object.keys(FACE_POS) as Face[]).forEach((f) => {
    const [r0, c0] = FACE_POS[f];
    const k = kind === 'edge' ? EDGE_NET[f] : CORNER_NET[f];
    // 面の中の 3×3 の位置 → かな（無いところは灰色）
    const at: Record<string, string> =
      kind === 'edge'
        ? { '0,1': k[0], '1,0': k[1], '1,2': k[2], '2,1': k[3] }
        : { '0,0': k[0], '0,2': k[1], '2,0': k[2], '2,2': k[3] };
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const center = r === 1 && c === 1;
        const kana = at[`${r},${c}`];
        out.push({
          key: `${f}${r}${c}`,
          row: r0 + r,
          col: c0 + c,
          text: center ? f : (kana ?? ''),
          color: center || kana ? FACE_COLOR[f] : undefined,
          center,
          buffer: !!kana && buffer.has(kana),
        });
      }
    }
  });
  return out;
}

/** 文字の割り当ての展開図（上:白 下:黄 前:緑 後:青 右:赤 左:オレンジ） */
export default function CubeNet({ kind, buffer }: { kind: 'edge' | 'corner'; buffer: Set<string> }) {
  return (
    <div className="cube-net" role="img" aria-label={`${kind === 'edge' ? 'エッジ' : 'コーナー'}の展開図`}>
      {cells(kind, buffer).map((c) => (
        <span
          key={c.key}
          className={`net-cell${c.color ? '' : ' blank'}${c.center ? ' center' : ''}${c.buffer ? ' buffer' : ''}`}
          style={{
            gridRow: c.row + 1,
            gridColumn: c.col + 1,
            background: c.color ? COLOR_HEX[c.color] : undefined,
            color: c.color && DARK.includes(c.color) ? '#fff' : undefined,
          }}
        >
          {c.text}
        </span>
      ))}
    </div>
  );
}
