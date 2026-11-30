import { COLOR_HEX, type CubeColor } from '../data/stickers';

/** ピースの色を並べ、問われているステッカーを強調表示する */
export default function Piece({ colors, target }: { colors: CubeColor[]; target: CubeColor }) {
  return (
    <div className="piece" aria-label={`${colors.join('・')} の ${target}`}>
      {colors.map((c) => (
        <div key={c} className={`sticker ${c === target ? 'is-target' : ''}`} style={{ background: COLOR_HEX[c] }}>
          {c === target && <span className="target-mark">▼</span>}
        </div>
      ))}
    </div>
  );
}
