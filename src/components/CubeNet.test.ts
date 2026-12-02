import { describe, expect, it } from 'vitest';
import { CORNER_PROBLEMS, EDGE_PROBLEMS } from '../data/stickers';
import { CORNER_NET, EDGE_NET, FACE_COLOR } from './CubeNet';

describe('展開図と stickers.ts', () => {
  for (const [name, net, problems] of [
    ['エッジ', EDGE_NET, EDGE_PROBLEMS],
    ['コーナー', CORNER_NET, CORNER_PROBLEMS],
  ] as const) {
    it(`${name}：各かなが、問われている色の面に載っている`, () => {
      const faceOf = new Map<string, string>();
      for (const [f, ks] of Object.entries(net)) for (const k of ks) faceOf.set(k, FACE_COLOR[f as keyof typeof FACE_COLOR]);
      for (const p of problems) expect([p.answer, faceOf.get(p.answer)]).toEqual([p.answer, p.target]);
    });
  }
});

describe('エッジのセットアップ表', () => {
  it('バッファ以外の全エッジにセットアップと交換がある', async () => {
    const { EDGE_SETUPS } = await import('../data/edgeMethod');
    expect(Object.keys(EDGE_SETUPS).sort()).toEqual(EDGE_PROBLEMS.map((p) => p.answer).sort());
  });
});

describe('コーナーのセットアップ表', () => {
  it('バッファ以外の全コーナーにセットアップがある', async () => {
    const { CORNER_SETUPS } = await import('../data/cornerMethod');
    expect(Object.keys(CORNER_SETUPS).sort()).toEqual(CORNER_PROBLEMS.map((p) => p.answer).sort());
  });
});
