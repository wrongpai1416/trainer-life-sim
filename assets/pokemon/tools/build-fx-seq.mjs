// 把 Showdown 招式动画源码解析成「多段特效」配置，供 battle-ui 复刻官方演出
// 输入：data/move-anims.json（每招的原始 TS 代码）
// 输出：public/fx/fx-seq.json
// 规则：scene.showEffect('图', {起点参数}, {终点参数}, 缓动, 收尾) → 一段动画
// 坐标是相对 attacker/defender 的像素偏移；y 轴向上为正，运行时再翻成屏幕方向。
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const anims = JSON.parse(fs.readFileSync(path.join(root, 'data/move-anims.json'), 'utf8'));
const out = { note: '由 assets/pokemon/tools/build-fx-seq.mjs 从 Showdown 官方动画源码解析', moves: {} };

const exprOf = (s) => String(s || '').trim();
const numOf = (s, d = 0) => {
  const v = Number(exprOf(s).replace(/px$/, ''));
  return Number.isFinite(v) ? v : d;
};
const anchorOf = (expr) => (/attacker/.test(expr) ? 'A' : /defender/.test(expr) ? 'D' : 'A');
const offsetOf = (expr, axis) => {
  // attacker.x + 30 / defender.y - 5 / 250 → 相对锚点的偏移
  const m = expr.match(/(attacker|defender)\.(x|y|z)\s*([+-]\s*\d+)?/);
  if (m) {
    const num = m[3] ? Number(m[3].replace(/\s/g, '')) : 0;
    return axis === 'y' ? num : num;
  }
  const n = Number(expr);
  if (Number.isFinite(n)) return n - 320; // 绝对坐标按画面中心粗略折算
  return 0;
};
const propsOf = (block) => {
  const o = {};
  for (const m of block.matchAll(/([a-zA-Z]+)\s*:\s*([^,\n}]+)/g)) o[m[1]] = m[2].trim();
  return o;
};

const RE_EFFECT = /showEffect\(\s*'([^']+)'\s*,\s*(\{[^{}]*\})\s*,\s*(\{[^{}]*\})/g;
const RE_BG = /backgroundEffect\(\s*'([^']+)'\s*,\s*(\d+)/g;

let parsed = 0;
let stepsTotal = 0;
for (const [key, m] of Object.entries(anims.moves)) {
  const code = m.code || '';
  const steps = [];
  for (const hit of code.matchAll(RE_EFFECT)) {
    const [, img, sB, eB] = hit;
    const s = propsOf(sB);
    const e = propsOf(eB);
    const sx = offsetOf(exprOf(s.x), 'x');
    const sy = offsetOf(exprOf(s.y), 'y');
    const ex = offsetOf(exprOf(e.x), 'x');
    const ey = offsetOf(exprOf(e.y), 'y');
    const anchor = anchorOf(s.x || e.x || '');
    const s0 = numOf(s.scale, 1);
    const s1 = numOf(e.scale, 1);
    const o0 = numOf(s.opacity, 1);
    const o1 = numOf(e.opacity, 1);
    const delay = numOf(s.time, 0);
    const t = numOf(e.time, 400) || 400;
    if (!img) continue;
    steps.push({
      img,
      a: anchor,
      x0: sx, y0: sy, x1: ex, y1: ey,
      s0, s1, o0, o1,
      t: Math.max(120, Math.min(1200, t)),
      d: Math.max(0, Math.min(1800, delay)),
      ease: 'linear',
      end: 'explode',
    });
    if (steps.length >= 14) break;
  }
  const bg = [...code.matchAll(RE_BG)].map((x) => ({ color: x[1], time: Number(x[2]) || 400 }));
  if (!steps.length) continue;
  parsed++;
  stepsTotal += steps.length;
  out.moves[key] = { bg: bg[0] || null, steps };
}

// 属性兜底（没有专属动画的招式用）
out.typeFallback = {
  normal: 'impact.png', fire: 'fireball.png', water: 'waterwisp.png', electric: 'lightning.png',
  grass: 'leaf1.png', ice: 'iceball.png', fighting: 'fist.png', poison: 'poisonwisp.png',
  ground: 'rock1.png', flying: 'feather.png', psychic: 'mistball.png', bug: 'web.png',
  rock: 'rock2.png', ghost: 'shadowball.png', dragon: 'shadowball.png', dark: 'blackwisp.png',
  steel: 'gear.png', fairy: 'moon.png',
};

fs.mkdirSync(path.join(root, '../../public/fx'), { recursive: true });
const dst = path.join(root, '../../public/fx/fx-seq.json');
fs.writeFileSync(dst, JSON.stringify(out));
console.log(`moves parsed=${parsed} steps=${stepsTotal} bytes=${fs.statSync(dst).size}`);
for (const k of ['flamethrower', 'thunderbolt', 'surf', 'earthquake', 'shadowball', 'watergun']) {
  const v = out.moves[k];
  console.log(k, v ? `steps=${v.steps.length} imgs=${[...new Set(v.steps.map((s) => s.img))].join(',')}` : 'none');
}