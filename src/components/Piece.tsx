import { COLOR_HEX } from '../data/stickers';
import type { Face, PieceLayout } from '../lib/pieceLayout';

type Pt = [number, number];

const S = 60; // 辺の長さ
const C = S * Math.cos(Math.PI / 6);

/** 等角投影したキューブの3面（中心が手前の角） */
const FACE_POLY: Record<Face, Pt[]> = {
  top: [
    [0, -S],
    [C, -S / 2],
    [0, 0],
    [-C, -S / 2],
  ],
  left: [
    [-C, -S / 2],
    [0, 0],
    [0, S],
    [-C, S / 2],
  ],
  right: [
    [0, 0],
    [C, -S / 2],
    [C, S / 2],
    [0, S],
  ],
};

/** 本体（プラスチック）の面ごとの濃さ。ステッカーは色の見え方を変えないよう陰影をつけない */
const BODY_FILL: Record<Face, string> = { top: '#2b2b2b', left: '#1c1c1c', right: '#121212' };

function shrink(poly: Pt[], k: number): Pt[] {
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
  const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  return poly.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
}

const pts = (poly: Pt[]) => poly.map((p) => p.join(',')).join(' ');

/** 面の外側から、その面の中心へ向かう矢印（三角形） */
function arrowTo(face: Face): Pt[] {
  const poly = FACE_POLY[face];
  const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
  const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
  const len = Math.hypot(cx, cy);
  const [dx, dy] = [cx / len, cy / len];
  // 等角図の外周は中心から各面方向にちょうど S の距離
  const tip: Pt = [dx * (S + 6), dy * (S + 6)];
  const base: Pt = [dx * (S + 24), dy * (S + 24)];
  const [nx, ny] = [-dy * 6, dx * 6];
  return [tip, [base[0] + nx, base[1] + ny], [base[0] - nx, base[1] - ny]];
}

const FACES: Face[] = ['top', 'left', 'right'];

/** エッジ／コーナーのパーツを立体で描き、問われている面を強調する */
export default function Piece({ layout }: { layout: PieceLayout }) {
  const label = FACES.map((f) => layout.faces[f])
    .filter(Boolean)
    .join('・');

  return (
    <svg className="piece3d" viewBox="-90 -90 180 180" role="img" aria-label={`${label} の ${layout.faces[layout.target]}`}>
      {FACES.map((f) => (
        <polygon
          key={`b-${f}`}
          points={pts(FACE_POLY[f])}
          fill={BODY_FILL[f]}
          stroke="#000"
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
      ))}
      {FACES.map((f) => {
        const color = layout.faces[f];
        if (!color) return null;
        const poly = shrink(FACE_POLY[f], 0.8);
        return (
          <polygon
            key={`s-${f}`}
            points={pts(poly)}
            fill={COLOR_HEX[color]}
            stroke={COLOR_HEX[color]}
            strokeWidth={5}
            strokeLinejoin="round"
          />
        );
      })}
      <polygon
        className="target-ring"
        points={pts(shrink(FACE_POLY[layout.target], 0.97))}
        fill="none"
        stroke="#fff"
        strokeWidth={4}
        strokeLinejoin="round"
      />
      <polygon className="target-arrow" points={pts(arrowTo(layout.target))} fill="#fff" />
    </svg>
  );
}
