// 事件冒烟测试：把每个事件的所有分支都跑一遍，确保 run()/on[key]() 不抛错
// 用法：node scripts/smoke-events.mjs [文件过滤关键字] [每事件重复次数]
import { newRun, Ctx, fill } from '../public/js/core/game.js';
import { REGIONS } from '../public/js/data/regions.js';
import { ALL_EVENTS } from '../public/js/data/events/index.js';

const filter = process.argv[2] || '';
const rounds = Number(process.argv[3] || 3);
// 这些事件依赖完整开局/长期存档里的状态（对手队伍、托管箱等），冒烟环境没有，跳过。
const SKIP = new Set(['rival_1', 'party_family', 'party_return', 'party_daycare_back', 'party_kid_trade']);
const errors = [];
let ran = 0;
// 填完占位符以后不该出现的东西
const BAD_TEXT = /undefined|NaN|\[object|\{[a-zA-Z_]+\}/;
function checkText(run, ev, where, card, vars) {
  if (!card) return;
  for (const [k, v] of [['标题', card.title], ['正文', card.text], ...(card.choices || []).filter(Boolean).map((c) => ['选项', c.label])]) {
    if (typeof v !== 'string') continue;
    const out = fill(run, v, vars);
    if (BAD_TEXT.test(out)) errors.push(`${ev.id} ${where} 的${k}有没填上的内容：${out.replace(/\n/g, ' ').slice(0, 50)}`);
  }
}

function makeRun() {
  const run = newRun({
    name: '冒烟测试',
    region: Object.keys(REGIONS)[0],
    talents: [],
    attrs: { courage: 6, wisdom: 6, charm: 6, luck: 6 },
    legacy: [],
    npcPool: [],
    pastSelves: [],
  });
  run.badges = 3;
  run.money = 5000;
  run.bag = { ball: 5, potion: 2, berry: 3, greatball: 2 };
  // 冒烟测试用：补齐剧情事件会读的字段（真实流程里由 advance() 填）
  run.rival = run.rival || { name: '阿响' };
  const seed = new Ctx(run);
  const first = seed.addMon('001', { level: 20 });
  run.starterUid = first.mon.uid;
  for (const sp of ['004', '118', '037', '060']) seed.addMon(sp, { level: 20 });
  return run;
}

for (const ev of ALL_EVENTS) {
  if (filter && !ev.id.includes(filter)) continue;
  if (SKIP.has(ev.id)) continue;
  for (let r = 0; r < rounds; r++) {
    const run = makeRun();
    const ctx = new Ctx(run);
    ctx.ev = ev;
    // 真实游戏里只有 when() 通过才会调用 run()。这里不管 when() 都会跑一遍 run()（多测一些分支），
    // 但只有 when() 通过时出的错才算问题
    let allowed = true;
    try {
      allowed = !ev.when || !!ev.when(ctx);
    } catch (e) {
      errors.push(`${ev.id} when() 抛错：${e.message}`);
      continue;
    }
    let card;
    try {
      card = ev.run(ctx);
    } catch (e) {
      if (allowed) errors.push(`${ev.id} run() 抛错：${e.message}`);
      continue;
    }
    // run() 返回空，表示这次条件不满足、跳过（引擎也是这样处理的），不算错
    if (card == null) continue;
    if (!card.title && !(Array.isArray(card) && card.length && card[0].title)) {
      if (allowed) errors.push(`${ev.id} run() 没有返回标题`);
      continue;
    }
    for (const c of Array.isArray(card) ? card : [card]) checkText(run, ev, 'run()', c, ctx.vars);
    const choices = card && Array.isArray(card.choices) ? card.choices.filter((c) => c && !c.disabled) : [];
    const keys = choices.length ? choices.map((c) => c.key) : [null];
    for (const key of keys) {
      const c2 = new Ctx(run);
      c2.ev = ev;
      c2.data = { ...ctx.data };
      // 真实流程里，选完选项会新建一个 ctx：data 会保留，vars 不会（见 game.js 的 choose）
      c2.vars = {};
      try {
        const res = key && ev.on && ev.on[key] ? ev.on[key](c2) : null;
        const list = res == null ? [] : Array.isArray(res) ? res : [res];
        for (const c of list) {
          if (c && !c.title && !c.text) errors.push(`${ev.id} on.${key} 返回了空卡片`);
          checkText(run, ev, `on.${key}`, c, c2.vars);
        }
        ran++;
      } catch (e) {
        errors.push(`${ev.id} on.${key} 抛错：${e.message}`);
      }
    }
  }
}

if (errors.length) {
  console.log(`发现 ${errors.length} 个问题：`);
  for (const e of [...new Set(errors)].slice(0, 40)) console.log(' ✗ ' + e);
  process.exitCode = 1;
} else {
  console.log(`✓ ${ran} 个分支全部通过（${filter || '全部事件'}，每个重复 ${rounds} 次）`);
}