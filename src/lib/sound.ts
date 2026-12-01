/** 正誤の効果音（WebAudio で短い音を鳴らすだけ。使えない環境では何もしない） */
let ctx: AudioContext | null = null;

/** ユーザー操作（スタート）の中で呼んで、音を鳴らせる状態にする */
export function unlockSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freqs: number[], dur: number, type: OscillatorType) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  freqs.forEach((f, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = type;
    osc.frequency.value = f;
    const start = t0 + i * dur;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.15, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(start);
    osc.stop(start + dur);
  });
}

export function playJudge(correct: boolean) {
  if (correct) {
    tone([880, 1320], 0.09, 'sine');
  } else {
    tone([220], 0.25, 'square');
    try {
      navigator.vibrate?.(120);
    } catch {
      /* 振動できない端末 */
    }
  }
}
