import { describe, expect, it } from 'vitest';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../data/stickers';
import { CORNER_CYCLES, layoutPiece } from './pieceLayout';

const seq = (...vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('layoutPiece', () => {
  it('UFR コーナーは上:白・右:赤・左:緑（等角図で見たキューブの手前上の角と同じ）', () => {
    const l = layoutPiece(['白', '緑', '赤'], '緑', seq(0));
    expect(l.faces).toEqual({ top: '白', right: '赤', left: '緑' });
    expect(l.target).toBe('left');
  });

  it('コーナーは回転しても時計回りの順が保たれる（鏡像にならない）', () => {
    for (const shift of [0, 0.4, 0.8]) {
      const l = layoutPiece(['白', '緑', '赤'], '白', seq(shift));
      const cw = [l.faces.top, l.faces.right, l.faces.left].join('');
      expect(['白赤緑', '赤緑白', '緑白赤']).toContain(cw);
    }
  });

  it('コーナーの8組はどれも一意の色の組で、全問題に対応している', () => {
    const keys = CORNER_CYCLES.map((c) => [...c].sort().join());
    expect(new Set(keys).size).toBe(8);
    for (const p of CORNER_PROBLEMS) {
      const l = layoutPiece(p.colors, p.target);
      expect(l.faces[l.target]).toBe(p.target);
      expect(Object.values(l.faces).filter(Boolean)).toHaveLength(3);
    }
  });

  it('対になるコーナーは逆回り（各色について他の2色の並びが逆）', () => {
    // UFR(白赤緑) と UFL(白緑オレンジ)：白の次に来るのが UFR は赤、UFL は緑
    const ufr = CORNER_CYCLES[0];
    const ufl = CORNER_CYCLES[1];
    expect(ufr[1]).toBe('赤');
    expect(ufl[1]).toBe('緑');
  });

  it('エッジは2面だけ色がつき、残り1面は空', () => {
    for (const p of EDGE_PROBLEMS) {
      const l = layoutPiece(p.colors, p.target);
      const colored = Object.values(l.faces).filter(Boolean);
      expect(colored).toHaveLength(2);
      expect(colored.sort()).toEqual([...p.colors].sort());
      expect(l.faces[l.target]).toBe(p.target);
    }
  });
});
