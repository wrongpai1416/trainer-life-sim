// 给项目里 123 只自研精灵各推荐一只全国图鉴精灵，用于「按编号替换」
// 输出：data/dex-map.json + data/dex-map.md（建议组合，随时可以手改）
// 用法：node assets/pokemon/tools/suggest-map.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { SPECIES_LIST } from '../../../public/js/data/species.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const natList = JSON.parse(readFileSync(join(root, 'data/species.json'), 'utf8'));

const bst = (s) => s.bst ?? s.stats.reduce((a, b) => a + b, 0);

// ── 模式一：按编号一一对应（001 → 0001 妙蛙种子）──
if (process.argv.includes('--identity')) {
  const byNum = new Map(natList.map((s) => [Number(s.id), s]));
  const out = SPECIES_LIST.map((local) => {
    const n = Number(local.id);
    const cand = byNum.get(n) || natList[n - 1];
    return {
      localId: local.id,
      local: { id: local.id, name: local.name, types: local.types, bst: bst(local), rarity: local.rarity || 1 },
      pick: { dex: String(cand.id).padStart(4, '0'), name: cand.name, types: cand.types, bst: bst(cand) },
      score: 10,
      alternatives: [],
    };
  });
  writeFileSync(join(root, 'data/dex-map.json'), JSON.stringify({ $comment: '按编号一一对应：自研 001 → 全国图鉴 0001（妙蛙种子），手改 pick.dex 即可换图', mode: 'identity', generatedAt: new Date().toISOString(), map: out }, null, 2));
  const head = ['# 编号替换表（按编号一一对应）', '', '| 自研编号 | 自研精灵 | 属性 | 替换为 | 图鉴号 |', '| --- | --- | --- | --- | --- |'];
  writeFileSync(join(root, 'data/dex-map.md'), head.concat(out.map((r) => `| ${r.localId} | ${r.local.name} | ${r.local.types.join('/')} | ${r.pick.name} | ${r.pick.dex} |`)).join('\n') + '\n');
  console.log(`已按编号一一对应生成 ${out.length} 条：data/dex-map.json / data/dex-map.md`);
  console.log(`例：001 ${out[0].local.name} → ${out[0].pick.dex} ${out[0].pick.name}；003 → ${out[2].pick.dex} ${out[2].pick.name}`);
  process.exit(0);
}

function score(local, cand) {
  const lt = local.types || [];
  const ct = cand.types || [];
  let s = 0;
  for (const t of lt) s += ct.includes(t) ? 2 : -0.6;
  for (const t of ct) if (!lt.includes(t)) s -= 0.35;
  s -= Math.abs(bst(local) - bst(cand)) / 480 * 1.4;
  const localLegend = !!local.legendary || local.rarity === 5;
  const candLegend = !!cand.legendary || !!cand.mythical;
  s += localLegend === candLegend ? 0.8 : -1.4;
  if (!localLegend && candLegend) s -= 0.6;
  return s;
}

const pairs = [];
for (const local of SPECIES_LIST) {
  const ranked = natList
    .map((cand) => ({ cand, s: score(local, cand) }))
    .sort((a, b) => b.s - a.s || Number(a.cand.id) - Number(b.cand.id));
  pairs.push({ local, ranked });
}

// 按「把握度」从高到低贪心分配，保证全国图鉴号不重复
pairs.sort((a, b) => (b.ranked[0].s - b.ranked[1].s) - (a.ranked[0].s - a.ranked[1].s));
const used = new Set();
const result = new Map();
for (const { local, ranked } of pairs) {
  const pick = ranked.find((r) => !used.has(String(r.cand.id)));
  used.add(String(pick.cand.id));
  result.set(local.id, {
    local: { id: local.id, name: local.name, types: local.types, bst: bst(local), rarity: local.rarity || 1 },
    pick: { dex: String(pick.cand.id).padStart(4, '0'), name: pick.cand.name, types: pick.cand.types, bst: bst(pick.cand) },
    score: Number(pick.s.toFixed(2)),
    alternatives: ranked.slice(1, 4).map((r) => ({ dex: String(r.cand.id).padStart(4, '0'), name: r.cand.name, score: Number(r.s.toFixed(2)) })),
  });
}

const out = [...result.entries()]
  .sort((a, b) => Number(a[0]) - Number(b[0]))
  .map(([id, v]) => ({ localId: id, ...v }));

writeFileSync(join(root, 'data/dex-map.json'), JSON.stringify({ $comment: '自研编号 → 全国图鉴编号建议（可手改），替换精灵图时用 pick.dex 命名文件即可', generatedAt: new Date().toISOString(), map: out }, null, 2));

const md = [
  '# 编号替换建议表',
  '',
  '| 自研编号 | 自研精灵 | 属性 | 建议替换为 | 图鉴号 | 匹配度 |',
  '| --- | --- | --- | --- | --- | --- |',
  ...out.map((r) => `| ${r.localId} | ${r.local.name} | ${r.local.types.join('/')} | ${r.pick.name} | ${r.pick.dex} | ${r.score} |`),
];
writeFileSync(join(root, 'data/dex-map.md'), md.join('\n') + '\n');

console.log(`已生成 ${out.length} 条建议：data/dex-map.json / data/dex-map.md`);
const weak = out.filter((r) => r.score < 0.5);
if (weak.length) console.log(`其中 ${weak.length} 条匹配度偏低（<0.5），建议手工确认：${weak.slice(0, 12).map((r) => r.local.name + '→' + r.pick.name).join('、')}${weak.length > 12 ? ' …' : ''}`);