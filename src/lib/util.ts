export const fmtSec = (ms: number) => `${(ms / 1000).toFixed(1)}秒`;

export const imageUrl = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;
