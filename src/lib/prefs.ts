/** 小さな設定を localStorage に置く。使えない環境でも既定値で動かす */
export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`bld:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writePref<T>(key: string, value: T) {
  try {
    localStorage.setItem(`bld:${key}`, JSON.stringify(value));
  } catch {
    /* 保存できなくても動作は続ける */
  }
}
