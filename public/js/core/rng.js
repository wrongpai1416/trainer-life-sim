// 随机数工具（可设种子，方便复现问题）
let seed = (Date.now() ^ 0x9e3779b9) >>> 0;

export function setSeed(s) {
  seed = s >>> 0;
}

export function rand() {
  // mulberry32
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** [a, b] 之间的整数 */
export function ri(a, b) {
  return a + Math.floor(rand() * (b - a + 1));
}

export function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

export function chance(p) {
  return rand() < p;
}

/** 按权重抽取。items 为数组，weightFn 返回权重 */
export function weighted(items, weightFn) {
  let total = 0;
  const ws = items.map((it) => {
    const w = Math.max(0, weightFn(it) || 0);
    total += w;
    return w;
  });
  if (total <= 0) return null;
  let r = rand() * total;
  for (let i = 0; i < items.length; i++) {
    r -= ws[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function uid(prefix = 'm') {
  return prefix + Date.now().toString(36).slice(-4) + Math.floor(rand() * 1e8).toString(36);
}
