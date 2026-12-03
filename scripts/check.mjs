// 数据检查：改完精灵 / 招式 / 地区 / 事件之后运行 `npm run check`
// 会检查拼写错误的编号、缺失的招式，并自动模拟几十局游戏看看有没有报错。
import { SPECIES, SPECIES_LIST } from '../public/js/data/species.js';
import { MOVES, LADDERS } from '../public/js/data/moves.js';
import { TYPES } from '../public/js/data/types.js';
import { ITEMS } from '../public/js/data/items.js';
import { REGIONS } from '../public/js/data/regions.js';
import { TALENTS } from '../public/js/data/talents.js';
import { ENDINGS } from '../public/js/data/endings.js';
import { ALL_EVENTS } from '../public/js/data/events/index.js';
import { SEED_CHAMPIONS } from '../public/js/data/seed-champions.js';
import { learnset, evoList } from '../public/js/core/monster.js';
import { newRun, advance, choose, createBattle, battleDone } from '../public/js/core/game.js';
import { setSeed } from '../public/js/core/rng.js';
import { ACHIEVEMENTS, ACH_MAP } from '../public/js/data/achievements.js';
import { hasIcon } from '../public/js/ui/icons.js';
import fs from 'node:fs';

const problems = [];
const bad = (msg) => problems.push(msg);

// 卡片文字里不该出现的东西：undefined / NaN / 没填上的 {占位符}
const BAD_TEXT = /undefined|NaN|\[object|\{[a-zA-Z_]+\}/;
const textHits = new Map();
function scanText(where, s) {
  if (typeof s !== 'string' || !BAD_TEXT.test(s)) return;
  const k = `${where}：${s.replace(/\n/g, ' ').slice(0, 60)}`;
  textHits.set(k, (textHits.get(k) || 0) + 1);
}

// 事件里引用的结局和成就 id 必须存在
const EV_DIR = new URL('../public/js/data/events/', import.meta.url);
for (const f of fs.readdirSync(EV_DIR).filter((x) => x.endsWith('.js'))) {
  const src = fs.readFileSync(new URL(f, EV_DIR), 'utf8');
  for (const m of src.matchAll(/ctx\.end\(\s*'([a-z_0-9]+)'/g)) if (!ENDINGS[m[1]]) bad(`events/${f}：结局 ${m[1]} 没有在 endings.js 里定义`);
  for (const m of src.matchAll(/ctx\.achieve\(\s*'([a-z_0-9]+)'/g)) if (!ACH_MAP[m[1]]) bad(`events/${f}：成就 ${m[1]} 没有在 achievements.js 里定义`);
}
const achIds = new Set();
for (const a of ACHIEVEMENTS) {
  if (achIds.has(a.id)) bad(`成就 id 重复：${a.id}`);
  achIds.add(a.id);
  if (!hasIcon(a.icon)) bad(`成就 ${a.id}：图标 ${a.icon} 不存在`);
}
for (const [id, e] of Object.entries(ENDINGS)) if (!hasIcon(e.icon)) bad(`结局 ${id}：图标 ${e.icon} 不存在`);
const sp = (id, where) => SPECIES[id] || bad(`${where}：精灵编号 ${id} 不存在`);

// 精灵
const ids = new Set();
for (const s of SPECIES_LIST) {
  if (ids.has(s.id)) bad(`精灵编号重复：${s.id}`);
  ids.add(s.id);
  if (!Array.isArray(s.stats) || s.stats.length !== 6) bad(`${s.id} ${s.name}：stats 必须是 6 个数字`);
  for (const t of s.types) if (!TYPES[t]) bad(`${s.id} ${s.name}：属性 ${t} 不存在`);
  for (const t of s.cover || []) if (!TYPES[t]) bad(`${s.id} ${s.name}：cover 里的属性 ${t} 不存在`);
  for (const e of evoList(s)) {
    sp(e.to, `${s.id} ${s.name} 的进化`);
    if (e.item && !ITEMS[e.item]) bad(`${s.id} ${s.name}：进化道具 ${e.item} 不存在`);
  }
  if (s.sig && !MOVES[s.sig]) bad(`${s.id} ${s.name}：专属招式 ${s.sig} 不存在`);
  if (!learnset(s.id).length) bad(`${s.id} ${s.name}：一个招式都学不会`);
}
// 招式
for (const [t, lad] of Object.entries(LADDERS)) {
  for (const k of ['phys', 'spec']) for (const [m] of lad[k]) if (!MOVES[m]) bad(`招式阶梯 ${t}.${k}：招式 ${m} 不存在`);
  for (const m of lad.status) if (!MOVES[m]) bad(`招式阶梯 ${t}.status：招式 ${m} 不存在`);
}
for (const [id, m] of Object.entries(MOVES)) if (!TYPES[m.type]) bad(`招式 ${id}：属性 ${m.type} 不存在`);
// 地区
for (const R of Object.values(REGIONS)) {
  const w = R.name;
  if (R.map.length !== 9) bad(`${w}：map 需要 9 段（8 座道馆 + 冠军之路）`);
  if (R.gyms.length !== 8) bad(`${w}：需要 8 座道馆`);
  if (R.elite.length !== 4) bad(`${w}：需要 4 位四天王`);
  R.starters.forEach((x) => sp(x, `${w} 御三家`));
  R.gyms.forEach((g, i) => {
    if (!TYPES[g.type]) bad(`${w} 第${i + 1}座道馆：属性 ${g.type} 不存在`);
    g.team.forEach((x) => sp(x, `${w} 道馆 ${g.name}`));
  });
  R.elite.forEach((e) => e.team.forEach((x) => sp(x, `${w} 四天王 ${e.name}`)));
  R.champion.team.forEach((x) => sp(x, `${w} 冠军`));
  R.villain.pool.forEach((x) => sp(x, `${w} 反派`));
  R.villain.bossTeam.forEach((x) => sp(x, `${w} 反派首领`));
  sp(R.legend.id, `${w} 传说`);
}
// 天赋 / 事件 / 冠军
const tIds = new Set();
for (const t of TALENTS) {
  if (tIds.has(t.id)) bad(`天赋 id 重复：${t.id}`);
  tIds.add(t.id);
  for (const k of Object.keys(t.items || {})) if (!ITEMS[k]) bad(`天赋 ${t.name}：道具 ${k} 不存在`);
}
const eIds = new Set();
for (const e of ALL_EVENTS) {
  if (!e.id) bad('有一个事件没有 id');
  if (eIds.has(e.id)) bad(`事件 id 重复：${e.id}`);
  eIds.add(e.id);
  if (typeof e.run !== 'function') bad(`事件 ${e.id}：缺少 run 函数`);
}
for (const c of SEED_CHAMPIONS) c.team.forEach((m) => sp(m.sp, `内置冠军 ${c.name}`));

// 自动模拟
const N = Number(process.argv[2] || 40);
let champs = 0;
const endings = {};
const regions = Object.keys(REGIONS);
for (let i = 0; i < N; i++) {
  setSeed(777 + i);
  const talents = TALENTS.filter((t) => !t.requires).sort(() => Math.random() - 0.5).slice(0, 3).map((t) => t.id);
  const run = newRun({ name: '检查', region: regions[i % regions.length], talents, attrs: { courage: 5, wisdom: 5, charm: 5, luck: 5 }, legacy: [], npcPool: SEED_CHAMPIONS, pastSelves: [] });
  try {
    let k = 0;
    let seen = 0;
    while (!run.ending && k++ < 4000) {
      for (; seen < run.log.length; seen++) {
        const c = run.log[seen];
        scanText('标题', c.title);
        scanText('正文', c.text);
        for (const ch of c.choices || []) scanText('选项', ch.label);
      }
      const p = run.pending;
      if (p && p.type === 'battle') {
        const f = p.spec.foe;
        scanText('对手名', f.name);
        scanText('对手台词', f.intro);
        scanText('对手台词', f.winLine);
        scanText('对手台词', f.loseLine);
      }
      if (p && p.type === 'choice') {
        const card = run.log.find((c) => c.n === p.card);
        const ok = card.choices.filter((c) => !c.disabled);
        const safe = ok.filter((c) => c.tag !== '结局');
        const list = Math.random() < 0.05 || !safe.length ? ok : safe;
        choose(run, list[Math.floor(Math.random() * list.length)].key);
      } else if (p && p.type === 'battle') {
        const b = createBattle(run);
        b.start();
        b.simulate();
        battleDone(run, b);
      } else advance(run);
    }
    if (!run.ending) bad(`模拟第 ${i + 1} 局没有走到结局（可能卡住了）`);
    else {
      endings[run.ending.id] = (endings[run.ending.id] || 0) + 1;
      if (run.ending.champion) champs++;
      if (!ENDINGS[run.ending.id]) bad(`结局 ${run.ending.id} 没有在 endings.js 里定义`);
    }
  } catch (e) {
    bad(`模拟第 ${i + 1} 局报错：${e.stack.split('\n').slice(0, 3).join(' ← ')}`);
  }
}

for (const [k, n] of [...textHits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)) bad(`卡片文字有问题（出现 ${n} 次）→ ${k}`);

console.log(`宝可梦 ${SPECIES_LIST.length} 只 · 招式 ${Object.keys(MOVES).length} 个 · 事件 ${ALL_EVENTS.length} 个 · 天赋 ${TALENTS.length} 个 · 结局 ${Object.keys(ENDINGS).length} 个 · 成就 ${ACHIEVEMENTS.length} 个`);
console.log(`模拟 ${N} 局：成为冠军 ${champs} 次`, endings);
if (problems.length) {
  console.log(`\n发现 ${problems.length} 个问题：`);
  for (const p of problems.slice(0, 50)) console.log(' ✗ ' + p);
  process.exit(1);
} else {
  console.log('\n✓ 没有发现问题');
}
