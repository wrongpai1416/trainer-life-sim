// 游戏流程核心：一次「人生」（run）的状态、事件调度、卡片记录、结局
// 不碰界面。界面层调用 newRun / advance / choose / createBattle / battleDone。
import { SPECIES, SPECIES_LIST } from '../data/species.js';
import '../data/species-fixes.js';
import { ITEMS } from '../data/items.js';
import { MOVES } from '../data/moves.js';
import { TALENTS, GRADE_NAMES } from '../data/talents.js';
import { REGIONS } from '../data/regions.js';
import { ENDINGS, CHAMPION_VARIANTS } from '../data/endings.js';
import { ACHIEVEMENTS, ACH_MAP } from '../data/achievements.js';
import { EVENT_MAP, TRAVEL_EVENTS } from '../data/events/index.js';
import { rand, ri, pick, chance, weighted, shuffle, uid } from './rng.js';
import { makeMon, formForTier, stageOf, prevOf, evoList, baseOf, hasFamily, autoMoves, usableMoves, validateMoves, monName } from './monster.js';
import { Battle, makeBM } from './battle.js';

export const MAX_LOSSES = 6;
export const PARTY_MAX = 6;
const START_MONEY = 3000;

// 每章固定剧情
const BEATS = {
  1: ['prof_call'],
  2: ['villain_1'],
  3: ['rival_2'],
  4: ['villain_2'],
  5: ['rival_3'],
  6: ['villain_3'],
};

// ───────────────── 天赋汇总 ─────────────────
export function computeMods(talentIds) {
  const mods = { attrs: {}, items: {}, typeBoost: {}, dmgType: {}, dmgCat: {}, flags: [], money: 1, shiny: 1, catch: 0, extra: 0, bond: 1, train: 0, startTrain: 0, evoShift: 0, legend: 1 };
  for (const id of talentIds) {
    const t = TALENTS.find((x) => x.id === id);
    if (!t) continue;
    for (const [k, v] of Object.entries(t.attrs || {})) mods.attrs[k] = (mods.attrs[k] || 0) + v;
    for (const [k, v] of Object.entries(t.items || {})) mods.items[k] = (mods.items[k] || 0) + v;
    for (const [k, v] of Object.entries(t.typeBoost || {})) mods.typeBoost[k] = (mods.typeBoost[k] || 1) * v;
    for (const [k, v] of Object.entries(t.dmgType || {})) mods.dmgType[k] = (mods.dmgType[k] || 1) * v;
    for (const [k, v] of Object.entries(t.dmgCat || {})) mods.dmgCat[k] = (mods.dmgCat[k] || 1) * v;
    if (t.flag) mods.flags.push(t.flag);
    if (t.money) mods.money *= t.money;
    if (t.shiny) mods.shiny *= t.shiny;
    if (t.catch) mods.catch += t.catch;
    if (t.extra) mods.extra += t.extra;
    if (t.bond) mods.bond *= t.bond;
    if (t.train) mods.train += t.train;
    if (t.startTrain) mods.startTrain += t.startTrain;
    if (t.evoShift) mods.evoShift += t.evoShift;
    if (t.legend) mods.legend *= t.legend;
    for (const k of ['egg', 'startRare', 'noLossOnce', 'keepMoney', 'hint', 'finalBoost', 'legacyExtra']) if (t[k]) mods[k] = t[k];
  }
  return mods;
}

/** 隐藏等级：随徽章和本章经历上升 */
export function teamLevel(run) {
  return Math.min(100, 5 + 6 * run.badges + (run.chExp || 0) + Math.min(run.train || 0, 6));
}

// ───────────────── 新的人生 ─────────────────
/**
 * setup: { name, region, talents: [id], attrs: {courage,wisdom,charm,luck}, legacy: [spId], npcPool: [champion], pastSelves: [champion] }
 */
export function newRun(setup) {
  const R = REGIONS[setup.region];
  const mods = computeMods(setup.talents);
  const attrs = { ...setup.attrs };
  for (const [k, v] of Object.entries(mods.attrs)) attrs[k] = Math.max(0, (attrs[k] || 0) + v);
  const bag = { ball: 5, potion: 2 };
  for (const [k, v] of Object.entries(mods.items)) bag[k] = (bag[k] || 0) + v;
  const npcChapters = shuffle([2, 3, 4]).slice(0, 1).concat(shuffle([5, 6, 7]).slice(0, 1));
  const run = {
    v: 1,
    id: uid('r'),
    startedAt: Date.now(),
    player: setup.name || '小智',
    gender: setup.gender || 'male',
    region: setup.region,
    talents: setup.talents.slice(),
    attrs,
    mods,
    money: Math.round(START_MONEY * mods.money),
    bag,
    party: [],
    box: [],
    gone: [],
    badges: 0,
    chExp: 0,
    train: mods.startTrain || 0,
    losses: 0,
    lossFree: !!mods.noLossOnce,
    flags: {},
    seen: {},
    recent: [],
    rival: { name: pick(R.rivalNames), mood: setup.talents.includes('childhood') ? 'gentle' : pick(['hot', 'proud', 'gentle']), starter: null, team: [], wins: 0, losses: 0 },
    starterUid: null,
    legacy: (setup.legacy || []).slice(),
    npcPool: setup.npcPool || [],
    pastSelves: setup.pastSelves || [],
    npcChapters,
    npcMet: [],
    plan: [],
    log: [],
    cardSeq: 0,
    pending: null,
    ending: null,
    stats: { caught: 0, wins: 0, battles: 0, shinies: 0, evolved: 0, events: 0, npcWins: 0, evoCancel: 0, hatched: 0, crits: 0, superEff: 0, endured: 0, transforms: 0, ohko: 0, moveUse: {} },
    ach: [],
    achNew: [],
    dexSeen: [],
    dexCaught: [],
  };
  run.plan = ['pro_birth', 'pro_child', 'pro_depart', 'pro_starter', 'rival_1', '#chapter', 'travel', 'travel', 'travel', ...(mods.extra ? ['travel'] : []), 'gym'];
  return run;
}

function startChapter(run) {
  const c = run.badges;
  run.chExp = 0;
  if (c >= 8) {
    run.plan = ['#chapter', 'vr_enter', 'travel', 'travel', 'rival_final', 'league_gate', 'e4_0', 'e4_1', 'e4_2', 'e4_3', 'champ'];
    return;
  }
  const beats = [...(BEATS[c] || [])];
  if (run.npcChapters.includes(c)) beats.push('npc_champ');
  const travels = Math.max(2, 3 + (run.mods.extra || 0) + (chance(0.35) ? 1 : 0) - Math.floor(beats.length / 2));
  run.plan = ['#chapter', ...shuffle([...Array(travels).fill('travel'), ...beats]), 'gym'];
}

// ───────────────── 推进 ─────────────────
export function advance(run) {
  if (run.pending || run.ending) return false;
  if (hatchEggs(run)) return true;
  if (maybeEvolve(run)) return true;
  let token = run.plan.shift();
  if (token === undefined) {
    startChapter(run);
    token = run.plan.shift();
  }
  if (token === '#chapter') {
    chapterCard(run);
    return true;
  }
  const ctx = new Ctx(run);
  const ev = token === 'travel' ? pickTravel(run, ctx) : EVENT_MAP[token];
  if (!ev) {
    console.warn('缺少事件：', token);
    return advance(run);
  }
  execEvent(run, ctx, ev, token === 'travel');
  return true;
}

// ───────────────── 进化 ─────────────────
// 徽章数够了的宝可梦算「准备好了」，之后在旅途中一只一只地发光（卡片在 data/events/evolution.js）。
// 等待的步数越多越容易触发：第 1 步 15%，第 2 步 45%，第 3 步一定会；刚打赢的那只有 55% 当场进化。
export function readyToEvolve(run) {
  const shift = run.mods.evoShift || 0;
  return run.party.filter(
    (m) => !m.isEgg && !m.noEvo && (m.evoPause || 0) <= run.stats.events && SPECIES[m.sp] && formForTier(m.sp, run.badges, { shift }) !== m.sp,
  );
}

function maybeEvolve(run) {
  const ev = EVENT_MAP.evo_moment;
  const ready = ev ? readyToEvolve(run) : [];
  const hint = run.evoHint;
  run.evoHint = null;
  if (!ready.length) return false;
  for (const m of ready) m.evoWait = (m.evoWait || 0) + 1;
  let mon = null;
  let why = 'walk';
  const fought = hint && ready.find((m) => m.uid === hint.uid);
  if (fought && fought.evoWait >= 1 && chance(0.55)) {
    mon = fought;
    why = 'battle';
  } else {
    const due = ready.filter((m) => m.evoWait >= 3);
    if (due.length) mon = due[0];
    else {
      const maybe = ready.filter((m) => chance(m.evoWait >= 2 ? 0.45 : 0.15));
      if (maybe.length) mon = pick(maybe);
    }
  }
  if (!mon) return false;
  mon.evoWait = 0;
  const ctx = new Ctx(run);
  ctx.data = { uid: mon.uid, why };
  execEvent(run, ctx, ev, false);
  return true;
}

function pickTravel(run, ctx) {
  const pool = TRAVEL_EVENTS.filter((ev) => {
    const n = run.seen[ev.id] || 0;
    if (!ev.repeat && n > 0) return false;
    if (ev.max && n >= ev.max) return false;
    if (ev.minCh != null && run.badges < ev.minCh) return false;
    if (ev.maxCh != null && run.badges > ev.maxCh) return false;
    if (ev.region && !ev.region.includes(run.region)) return false;
    if (ev.when && !ev.when(ctx)) return false;
    return true;
  });
  const ev = weighted(pool, (e) => {
    let w = typeof e.weight === 'function' ? e.weight(ctx) : e.weight ?? 10;
    if (run.recent.includes(e.id)) w *= 0.15;
    if (e.group && run.recent.some((id) => EVENT_MAP[id]?.group === e.group)) w *= 0.5;
    return w;
  });
  return ev || EVENT_MAP.walk_plain;
}

function execEvent(run, ctx, ev, isTravel) {
  ctx.ev = ev;
  run.seen[ev.id] = (run.seen[ev.id] || 0) + 1;
  run.recent = [ev.id, ...run.recent].slice(0, 4);
  run.stats.events++;
  if (isTravel) {
    run.chExp = Math.min(4, (run.chExp || 0) + 1);
    for (const m of run.party) if (m.isEgg && m.egg > 0) m.egg--;
  }
  settle(run, ctx, ev.run(ctx));
}

export function choose(run, key) {
  const p = run.pending;
  if (!p || p.type !== 'choice') return false;
  const card = run.log.find((c) => c.n === p.card);
  const choice = card && card.choices && card.choices.find((c) => c.key === key);
  if (!choice || choice.disabled) return false;
  card.chosen = key;
  run.pending = null;
  const ctx = new Ctx(run);
  ctx.ev = EVENT_MAP[p.ev];
  ctx.data = p.data || {};
  if (!ctx.ev) return true; // 旧存档里的事件已被删除：直接跳过
  const h = ctx.ev.on && ctx.ev.on[key];
  settle(run, ctx, h ? h(ctx) : null);
  return true;
}

function settle(run, ctx, res) {
  const cards = res == null ? [] : Array.isArray(res) ? res : [res];
  let last = null;
  for (const c of cards) if (c) last = pushCard(run, c, ctx);
  if (ctx._ending) {
    finalizeEnding(run, ctx._ending.id, ctx._ending.extra);
    return;
  }
  if (last && last.choices) {
    run.pending = { type: 'choice', ev: ctx.ev.id, data: ctx.data, card: last.n };
  } else if (ctx._battle) {
    run.pending = { type: 'battle', ev: ctx.ev.id, data: ctx.data, card: last ? last.n : null, ...ctx._battle };
    if (last) last.battle = { kind: ctx._battle.spec.kind, foe: ctx._battle.spec.foe.name };
  }
  if (!run.pending && run.losses >= MAX_LOSSES) finalizeEnding(run, 'defeat');
}

// ───────────────── 战斗 ─────────────────
export function createBattle(run) {
  const p = run.pending;
  if (!p || p.type !== 'battle') return null;
  const spec = p.spec;
  const lvl = teamLevel(run);
  const team = run.party
    .filter((m) => !m.isEgg)
    .map((m) =>
      makeBM(m.sp, lvl, run.badges, {
        ref: m.uid,
        shiny: m.shiny,
        bond: m.bond,
        hpFrac: spec.carryHp ? m.hpFrac ?? 1 : 1,
        status: spec.carryHp ? m.status : null,
        mul: 1.06 + 0.1 * Math.min(100, m.bond || 0) / 100,
        moves: (m.moves && validateMoves(m.sp, run.badges, m.moves)) || undefined,
      }),
    );
  let boost = 1;
  if (spec.kind === 'villain' && run.mods.flags.includes('justice')) boost *= 1.2;
  if (spec.kind === 'champion' && run.mods.finalBoost) boost *= run.mods.finalBoost;
  return new Battle(spec, { team, bag: run.bag, mods: run.mods, attrs: run.attrs, boost, playerName: run.player });
}

export function battleDone(run, b) {
  const p = run.pending;
  if (!p || p.type !== 'battle') return false;
  run.pending = null;
  const result = b.result || 'lose';
  run.stats.battles++;
  for (const bm of b.p.team) {
    const m = run.party.find((x) => x.uid === bm.ref);
    if (!m) continue;
    if (p.spec.carryHp) {
      m.hpFrac = bm.hp / bm.maxHp;
      m.status = bm.status;
    } else {
      delete m.hpFrac;
      delete m.status;
    }
  }
  for (const fm of b.f.team) markSeen(run, fm.sp);
  addBattleUsage(run, b.usage);
  const ctx = new Ctx(run);
  ctx.ev = EVENT_MAP[p.ev] || { id: p.ev, on: {} };
  ctx.data = p.data || {};
  ctx.result = result;
  ctx.battle_ = b;
  if (result === 'win') {
    run.stats.wins++;
    if (b.pa && b.pa.ref) run.evoHint = { uid: b.pa.ref };
    run.chExp = Math.min(4, (run.chExp || 0) + 1);
    if (p.spec.prize) run.money += p.spec.prize;
    ctx.bondAll(2);
  } else if (result === 'caught') {
    ctx.caught = ctx.addMon(b.caught.sp, { shiny: b.caught.shiny, origin: 'wild' });
  } else if (result === 'lose' && p.spec.countLoss !== false) {
    if (run.lossFree) {
      run.lossFree = false;
      run.flags.usedFreeLoss = true;
      ctx.freeLoss = true;
    } else {
      run.losses++;
    }
    if (!run.mods.keepMoney) {
      ctx.lostMoney = Math.floor(run.money / 4);
      run.money -= ctx.lostMoney;
    }
    if (run.mods.flags.includes('unlucky')) ctx.attrUp('courage', 1);
  }
  const key = result === 'win' ? p.win : result === 'caught' ? p.caught || p.win : result === 'run' ? p.run || p.lose : p.lose;
  const h = ctx.ev.on && ctx.ev.on[key];
  settle(run, ctx, h ? h(ctx) : null);
  return true;
}

/** 把一场对战里玩家这边的统计（battle.js 的 b.usage）累加进这一世的 stats，给成就用 */
function addBattleUsage(run, u) {
  if (!u) return;
  const s = run.stats;
  s.moveUse = s.moveUse || {};
  for (const [mid, n] of Object.entries(u.moves || {})) s.moveUse[mid] = (s.moveUse[mid] || 0) + n;
  for (const k of ['crits', 'superEff', 'endured', 'transforms', 'ohko']) s[k] = (s[k] || 0) + (u[k] || 0);
}

// ───────────────── 成就 ─────────────────
/** 解锁一个成就（只记在这一世；界面会读 run.achNew 弹提示并写进跨周目记录） */
export function unlockAchievement(run, id) {
  if (!ACH_MAP[id]) {
    console.warn('未知成就：', id);
    return false;
  }
  run.ach = run.ach || [];
  run.achNew = run.achNew || [];
  if (run.ach.includes(id)) return false;
  run.ach.push(id);
  run.achNew.push(id);
  return true;
}

/** 检查所有带 test 的成就。meta 是跨周目记录；got 是已经解锁过的（跨周目），用来跳过 */
export function checkAchievements(run, meta, got = {}) {
  const out = [];
  for (const a of ACHIEVEMENTS) {
    if (!a.test || got[a.id] || (run && run.ach && run.ach.includes(a.id))) continue;
    let ok = false;
    try {
      ok = !!a.test(run || EMPTY_RUN, meta || {}, SPECIES, ENDINGS);
    } catch {
      ok = false;
    }
    if (!ok) continue;
    if (run) unlockAchievement(run, a.id);
    out.push(a.id);
  }
  return out;
}
const EMPTY_RUN = { party: [], legacy: [], flags: {}, rival: {}, stats: { moveUse: {} }, badges: 0, losses: 0, money: -1 };

// ───────────────── 卡片 ─────────────────
function snapshot(run) {
  return run.party.map((m) => ({ u: m.uid, sp: m.sp, s: m.shiny ? 1 : 0, e: m.isEgg ? 1 : 0 }));
}

function lastParty(run) {
  for (let i = run.log.length - 1; i >= 0; i--) if (run.log[i].party) return run.log[i].party;
  return [];
}

function diffParty(prev, cur) {
  const pu = new Map(prev.map((x) => [x.u, x]));
  const cu = new Map(cur.map((x) => [x.u, x]));
  const d = { add: [], gone: [], evo: [], hatch: [] };
  for (const x of cur) {
    const o = pu.get(x.u);
    if (!o) d.add.push(x.u);
    else if (o.e && !x.e) d.hatch.push(x.u);
    else if (o.sp !== x.sp) d.evo.push(x.u);
  }
  for (const x of prev) if (!cu.has(x.u)) d.gone.push(x);
  return d;
}

function pushCard(run, spec, ctx) {
  const vars = ctx ? ctx.vars : {};
  const party = snapshot(run);
  const card = {
    n: ++run.cardSeq,
    ch: run.badges,
    kind: spec.kind || (spec.choices ? 'choice' : 'story'),
    icon: spec.icon || '',
    tag: spec.tag || '',
    title: fill(run, spec.title || '', vars),
    text: fill(run, spec.text || '', vars),
    party,
    diff: diffParty(lastParty(run), party),
  };
  if (spec.tone) card.tone = spec.tone;
  if (spec.meta) card.meta = spec.meta;
  if (spec.choices) {
    card.choices = spec.choices
      .filter((c) => c && !c.hidden)
      .map((c) => ({ key: c.key, label: fill(run, c.label, vars), tag: c.tag || '', disabled: !!c.disabled, note: c.note || '' }));
    if (!card.choices.length) delete card.choices;
  }
  run.log.push(card);
  return card;
}

function chapterCard(run) {
  const R = REGIONS[run.region];
  const c = run.badges;
  const seg = R.map[c];
  const title = c >= 8 ? '最终章：冠军之路' : `第${c + 1}章：${seg.route}`;
  const text =
    c >= 8
      ? `八枚徽章在徽章盒里闪闪发亮。穿过冠军之路，就是${R.short}联盟。`
      : c === 0
        ? `从${R.home}出发，穿过${seg.place}，第一站是${seg.town}。`
        : `下一站：${seg.town}。路上要经过${seg.place}。`;
  pushCard(run, { kind: 'chapter', title, text, meta: { no: c >= 8 ? '终' : c + 1, route: seg.route, place: seg.place, town: seg.town } });
}

// ───────────────── 蛋 ─────────────────
function hatchEggs(run) {
  const egg = run.party.find((m) => m.isEgg && m.egg <= 0);
  if (!egg) return false;
  delete egg.isEgg;
  run.stats.hatched = (run.stats.hatched || 0) + 1;
  const ctx = new Ctx(run);
  ctx.ev = { id: 'hatch' };
  markSeen(run, egg.sp);
  markCaught(run, egg.sp);
  pushCard(run, {
    kind: 'story',
    icon: 'egg',
    title: `蛋孵化了！是${SPECIES[egg.sp].name}！`,
    text: pick([
      `半夜里，蛋壳「咔嚓」一声裂开了。一只${ctx.nm(egg.sp)}探出脑袋，第一眼就看见了你。`,
      `蛋摇晃了几下，裂开了一道缝——${ctx.nm(egg.sp)}诞生了！它把你当成了妈妈。`,
      `一直暖暖的蛋突然变得滚烫。光芒散去后，${ctx.nm(egg.sp)}正眨着眼睛看着你。`,
    ]),
  });
  return true;
}

// ───────────────── 结局 ─────────────────
export function isChampionEnding(id) {
  return id === 'champion' || CHAMPION_VARIANTS.includes(id);
}

export function championEndings(run) {
  const alive = run.party.filter((m) => !m.isEgg);
  const out = [];
  const starter = alive.find((m) => m.uid === run.starterUid);
  if (alive.length === 1 && starter) out.push('champ_solo');
  if (run.losses === 0 && !run.flags.usedFreeLoss) out.push('champ_flawless');
  if (alive.length >= 3) {
    const common = SPECIES[alive[0].sp].types.filter((t) => alive.every((m) => SPECIES[m.sp].types.includes(t)));
    if (common.length) out.push('champ_mono');
  }
  if (alive.some((m) => SPECIES[m.sp].legendary)) out.push('champ_legend');
  if (alive.some((m) => m.origin === 'legacy')) out.push('champ_legacy');
  if (alive.some((m) => m.shiny)) out.push('champ_shiny');
  if (alive.some((m) => m.sp === '129')) out.push('champ_karp');
  if (alive.length >= 3 && alive.every((m) => stageOf(m.sp) === 1 && evoList(SPECIES[m.sp]).length > 0)) out.push('champ_unevolved');
  const ordered = CHAMPION_VARIANTS.filter((id) => out.includes(id));
  return ordered.length ? [ordered[0], 'champion', ...ordered.slice(1)] : ['champion'];
}

function finalizeEnding(run, id, extra = []) {
  const E = ENDINGS[id];
  run.ending = { id, extra: extra.filter((x) => x !== id), at: Date.now(), champion: isChampionEnding(id) };
  run.pending = null;
  pushCard(run, { kind: 'ending', icon: E.icon, tag: GRADE_NAMES[E.grade], title: `结局：${E.name}`, text: E.text });
}

// ───────────────── 文本 ─────────────────
export function fill(run, str, vars = {}) {
  if (!str) return '';
  const R = REGIONS[run.region];
  const seg = R.map[Math.min(8, run.badges)];
  const lead = run.party.find((m) => !m.isEgg);
  const base = {
    player: run.player,
    rival: run.rival.name,
    prof: R.prof,
    region: R.name,
    rshort: R.short,
    home: R.home,
    town: seg.town,
    route: seg.route,
    place: seg.place,
    villain: R.villain.name,
    grunt: R.villain.grunt,
    boss: R.villain.boss,
    festival: R.festival,
    lead: lead ? `【${SPECIES[lead.sp].name}】` : '你',
    money: run.money,
  };
  return str.replace(/\{(\w+)\}/g, (m, k) => {
    if (vars && vars[k] != null) return vars[k];
    if (base[k] != null) return base[k];
    if (k === 'food') return pick(R.food);
    if (k === 'landmark') return pick(R.landmark);
    return m;
  });
}

function markSeen(run, sp) {
  if (!run.dexSeen.includes(sp)) run.dexSeen.push(sp);
}
function markCaught(run, sp) {
  markSeen(run, sp);
  if (!run.dexCaught.includes(sp)) run.dexCaught.push(sp);
}

// ───────────────── 事件上下文（写事件时用的工具箱） ─────────────────
const RARITY_W = { 1: 10, 2: 5, 3: 1.6, 4: 0.45 };
const TEXT_CATCH = { 1: 0.62, 2: 0.45, 3: 0.28, 4: 0.17, 5: 0.04 };

export class Ctx {
  constructor(run) {
    this.run = run;
    this.R = REGIONS[run.region];
    this.data = {};
    this.vars = {};
    this._battle = null;
    this._ending = null;
  }
  // 随机
  rand() { return rand(); }
  ri(a, b) { return ri(a, b); }
  pick(a) { return pick(a); }
  chance(p) { return chance(p); }
  shuffle(a) { return shuffle(a); }
  weighted(a, f) { return weighted(a, f); }

  get tier() { return this.run.badges; }
  get lvl() { return teamLevel(this.run); }
  get seg() { return this.R.map[Math.min(8, this.run.badges)]; }
  attr(k) { return this.run.attrs[k] || 0; }
  talent(id) { return this.run.talents.includes(id); }
  tflag(f) { return this.run.mods.flags.includes(f); }
  flag(k) { return this.run.flags[k]; }
  set(k, v = true) { this.run.flags[k] = v; }
  count(k, n = 1) { this.run.flags[k] = (this.run.flags[k] || 0) + n; return this.run.flags[k]; }

  has(item, n = 1) { return (this.run.bag[item] || 0) >= n; }
  give(item, n = 1) {
    this.run.bag[item] = (this.run.bag[item] || 0) + n;
    return `【${ITEMS[item].name}】${n > 1 ? '×' + n : ''}`;
  }
  take(item, n = 1) {
    this.run.bag[item] = Math.max(0, (this.run.bag[item] || 0) - n);
  }
  money(n) {
    this.run.money = Math.max(0, this.run.money + n);
    return Math.abs(n);
  }
  attrUp(k, n = 1) {
    this.run.attrs[k] = Math.max(0, Math.min(20, (this.run.attrs[k] || 0) + n));
  }
  train(n = 1) { this.run.train = (this.run.train || 0) + n; }

  // 队伍
  get party() { return this.run.party; }
  get alive() { return this.run.party.filter((m) => !m.isEgg); }
  lead() { return this.alive[0] || null; }
  starter() { return this.run.party.find((m) => m.uid === this.run.starterUid) || null; }
  /** 随机挑一只队员。exclude：排除初始精灵和神兽 */
  member({ exclude = false, filter } = {}) {
    let list = this.alive;
    if (exclude) list = list.filter((m) => m.uid !== this.run.starterUid && !SPECIES[m.sp].legendary && m.origin !== 'legacy');
    if (filter) list = list.filter(filter);
    return list.length ? pick(list) : null;
  }
  hasType(t) { return this.alive.some((m) => SPECIES[m.sp].types.includes(t)); }
  bond(mon, n) {
    if (!mon) return;
    const mul = n > 0 ? this.run.mods.bond || 1 : 1;
    mon.bond = Math.max(0, Math.min(100, (mon.bond || 0) + Math.round(n * mul)));
  }
  bondAll(n) { for (const m of this.alive) this.bond(m, n); }

  nm(sp) { return `【${SPECIES[sp].name}】`; }
  mn(mon) { return mon ? `【${mon.shiny ? '闪光' : ''}${monName(mon)}】` : '你'; }
  sp(id) { return SPECIES[id]; }

  /** 加入队伍；满 6 只时送去博士那里 */
  addMon(sp, opts = {}) {
    const mon = makeMon(sp, { origin: 'wild', metCh: this.run.badges, met: this.seg.place, ...opts });
    if (mon.egg > 0) mon.isEgg = true;
    if (mon.shiny) this.run.stats.shinies++;
    if (!mon.isEgg) markCaught(this.run, sp);
    if (opts.origin !== 'starter') this.run.stats.caught++;
    if (this.run.party.length < PARTY_MAX) {
      this.run.party.push(mon);
      return { mon, boxed: false, text: '' };
    }
    this.run.box.push(mon);
    return { mon, boxed: true, text: `队伍已经满了，${this.mn(mon)}被传送到了${this.R.prof}那里。` };
  }
  removeMon(mon, why = '') {
    const i = this.run.party.indexOf(mon);
    if (i >= 0) this.run.party.splice(i, 1);
    else {
      const j = this.run.box.indexOf(mon);
      if (j >= 0) this.run.box.splice(j, 1);
    }
    this.run.gone.push({ sp: mon.sp, shiny: mon.shiny, why, ch: this.run.badges });
    return mon;
  }
  evolve(mon, to) {
    const from = mon.sp;
    mon.sp = to;
    this.run.stats.evolved++;
    markCaught(this.run, to);
    delete mon.evoWait;
    return from;
  }
  /** 这只宝可梦还有没有下一形态 */
  canEvolve(mon) {
    return !!mon && !mon.isEgg && evoList(SPECIES[mon.sp]).length > 0;
  }
  /** 立刻进化到下一形态（有分支时随机挑一个，也可以用 to 指定）。返回 { from, to }，不能进化时返回 null。卡片文字由事件自己写 */
  evolveNext(mon, to) {
    if (!this.canEvolve(mon)) return null;
    const list = evoList(SPECIES[mon.sp]);
    const target = to && list.some((e) => e.to === to) ? to : pick(list).to;
    if (!SPECIES[target]) return null;
    const from = this.evolve(mon, target);
    this.bond(mon, 5);
    return { from, to: target };
  }
  /** 解锁成就，id 见 data/achievements.js */
  achieve(id) {
    return unlockAchievement(this.run, id);
  }

  /** 从当前地点随机一只野生精灵 */
  wild({ habitat, types, rarityMax = 4, rarityMin = 1 } = {}) {
    const habs = habitat ? [].concat(habitat) : this.seg.habitats;
    const tier = this.tier;
    const region = this.run.region;
    let pool = SPECIES_LIST.filter(
      (s) =>
        !s.legendary &&
        s.habitats.some((h) => habs.includes(h)) &&
        (s.regions === 'all' || s.regions.includes(region)) &&
        s.rarity >= rarityMin &&
        s.rarity <= rarityMax &&
        (!types || s.types.some((t) => types.includes(t))),
    );
    pool = pool.filter((s) => {
      if (stageOf(s.id) === 1) return true;
      const prev = SPECIES[prevOf(s.id)];
      const e = evoList(prev).find((x) => x.to === s.id);
      return e && typeof e.at === 'number' ? e.at <= tier + 1 : tier >= 4;
    });
    if (!pool.length) pool = SPECIES_LIST.filter((s) => s.id === '037' || s.id === '040');
    const luck = this.attr('luck');
    const tb = this.run.mods.typeBoost;
    const s = weighted(pool, (x) => {
      let w = RARITY_W[x.rarity] || 0.3;
      if (x.rarity >= 3) w *= 1 + (luck - 5) * 0.12;
      let boost = 1;
      for (const t of x.types) if (tb[t] != null) boost *= tb[t];
      return w * boost;
    });
    let id = s.id;
    if (chance(0.5)) id = formForTier(id, tier - 1);
    markSeen(this.run, id);
    return id;
  }
  shinyRoll() {
    const p = (1 / 128) * this.run.mods.shiny * (1 + (this.attr('luck') - 5) * 0.08);
    return chance(p);
  }
  /** 不战斗直接扔球的成功率 */
  catchP(sp, ball = 'ball') {
    const s = SPECIES[sp];
    let p = TEXT_CATCH[s.rarity] * ITEMS[ball].ball;
    p *= 1 + 0.04 * (this.attr('wisdom') - 5) + 0.03 * (this.attr('luck') - 5);
    p += this.run.mods.catch || 0;
    if (this.tflag('bugfan') && s.types.includes('bug')) p *= 1.3;
    if (ITEMS[ball].ball >= 255) p = 1;
    return Math.max(0.03, Math.min(0.95, p));
  }
  bestBall() {
    return ['ultraball', 'greatball', 'ball'].find((b) => this.has(b)) || null;
  }

  /** 生成训练家队伍：species 列表会按进度进化 */
  team(list, { lvlOffset = 0, tier = this.tier, spread = 1, devolve = false } = {}) {
    const lvl = this.lvl;
    return list.map((sp, i) => ({
      sp: formForTier(sp, tier, { allowDevolve: devolve }),
      lvl: Math.max(3, lvl + lvlOffset - (i < list.length - 1 ? ri(0, spread) : 0)),
    }));
  }
  /** 安排一场战斗。routes: { win: 'on里的key', lose: 'key', run: 'key', caught: 'key' } */
  battle(spec, routes = {}) {
    const full = { tier: this.tier, terrain: this.seg.habitats[0], ...spec };
    full.foe = { ai: 'basic', ...spec.foe };
    for (const m of full.foe.team) markSeen(this.run, m.sp);
    this._battle = { spec: full, win: routes.win || 'win', lose: routes.lose || 'lose', run: routes.run, caught: routes.caught };
  }
  wildBattle(sp, { shiny = false, lvlOffset = -2, kind = 'wild' } = {}) {
    this.battle(
      { kind, canRun: kind === 'wild', canCatch: true, countLoss: false, foe: { name: '野生精灵', team: [{ sp, lvl: Math.max(3, this.lvl + lvlOffset), shiny }], ai: 'random' } },
      { win: 'wild_win', lose: 'wild_lose', run: 'wild_run', caught: 'wild_caught' },
    );
  }
  end(id, extra = []) {
    this._ending = { id, extra };
  }
  /** 立刻插入一张卡片（之后的变化不会影响这张卡上的队伍） */
  say(spec) {
    return pushCard(this.run, spec, this);
  }

  /** 拿到新徽章之后：学新招式、特训天赋。进化不在这里，见 maybeEvolve() */
  growUp(oldTier) {
    const run = this.run;
    const lines = [];
    for (const m of this.alive) {
      const before = new Set(usableMoves(m.sp, oldTier));
      const fresh = usableMoves(m.sp, run.badges).filter((mid) => !before.has(mid) && MOVES[mid] && MOVES[mid].cat !== 'status');
      if (fresh.length) lines.push(`【${SPECIES[m.sp].name}】学会了${fresh.slice(0, 3).map((x) => `「${MOVES_NAME(x)}」`).join('、')}`);
    }
    if (lines.length) this.say({ kind: 'story', icon: 'book', title: '队伍学会了新招式', text: `${lines.join('\n')}\n想换招式，打开队伍点「配招」。` });
    if (run.mods.train) {
      this.train(run.mods.train);
      this.say({ kind: 'story', icon: 'dumbbell', title: '训练狂魔的加练时间', text: '别人在庆祝，你带着全队跑了二十圈。全队变强了一点，你自己差点没跑回来。' });
    }
  }

  f(str, vars) { return fill(this.run, str, { ...this.vars, ...vars }); }
}

function MOVES_NAME(id) {
  return MOVES[id] ? MOVES[id].name : id;
}

// ───────────────── 队伍管理（界面调用） ─────────────────
export function swapMember(run, partyIdx, boxIdx) {
  if (run.pending && run.pending.type === 'battle') return false;
  const a = run.party[partyIdx];
  const b = run.box[boxIdx];
  if (!b) return false;
  const ctx = new Ctx(run);
  if (a) {
    run.party[partyIdx] = b;
    run.box[boxIdx] = a;
    if (!run.party.some((m) => !m.isEgg)) {
      run.party[partyIdx] = a;
      run.box[boxIdx] = b;
      return false;
    }
    pushCard(run, { kind: 'manage', icon: 'swap', title: `让${monName(a)}休息，换${monName(b)}上场`, text: `${ctx.mn(a)}被送到了${ctx.R.prof}那里，${ctx.mn(b)}回到了队伍。` }, ctx);
  } else {
    if (run.party.length >= PARTY_MAX) return false;
    run.box.splice(boxIdx, 1);
    run.party.push(b);
    pushCard(run, { kind: 'manage', icon: 'swap', title: `${monName(b)}归队了`, text: `${ctx.mn(b)}从${ctx.R.prof}那里回到了队伍。` }, ctx);
  }
  return true;
}

export function depositMember(run, partyIdx) {
  if (run.pending && run.pending.type === 'battle') return false;
  const a = run.party[partyIdx];
  if (!a || run.party.filter((m) => !m.isEgg && m !== a).length === 0) return false;
  run.party.splice(partyIdx, 1);
  run.box.push(a);
  const ctx = new Ctx(run);
  pushCard(run, { kind: 'manage', icon: 'swap', title: `${monName(a)}去博士那里休息了`, text: `${ctx.mn(a)}被暂时寄放在${ctx.R.prof}那里。` }, ctx);
  return true;
}

export function moveToFront(run, idx) {
  if (idx <= 0 || idx >= run.party.length) return false;
  const [m] = run.party.splice(idx, 1);
  run.party.unshift(m);
  return true;
}

/** 在背包里使用道具（进化石、神奇糖果、金珠） */
export function useItemOutside(run, itemId, monUid) {
  if (run.pending && run.pending.type === 'battle') return { ok: false };
  const it = ITEMS[itemId];
  if (!it || !(run.bag[itemId] > 0)) return { ok: false };
  const ctx = new Ctx(run);
  if (it.train) {
    run.bag[itemId]--;
    ctx.train(it.train);
    pushCard(run, { kind: 'story', icon: it.icon, title: '全队吃下了神奇糖果', text: '甜甜的味道在嘴里化开，大家的精神都好了起来。全队变强了一点！' }, ctx);
    return { ok: true };
  }
  if (it.sell) {
    run.bag[itemId]--;
    run.money += it.sell;
    pushCard(run, { kind: 'story', icon: 'coin', title: `卖掉了${it.name}`, text: `在路边的商店卖掉了【${it.name}】，换来了 ${it.sell} 金币。` }, ctx);
    return { ok: true };
  }
  if (it.evo) {
    const mon = run.party.find((m) => m.uid === monUid) || run.box.find((m) => m.uid === monUid);
    if (!mon || mon.isEgg) return { ok: false };
    const e = evoList(SPECIES[mon.sp]).find((x) => x.item === itemId);
    if (!e) return { ok: false, msg: '好像没有反应……' };
    run.bag[itemId]--;
    const from = ctx.evolve(mon, e.to);
    pushCard(run, { kind: 'evolve', icon: 'sparkle', title: `${SPECIES[from].name}进化成了${SPECIES[e.to].name}！`, text: `【${it.name}】发出了光芒，${SPECIES[from].name}的身体随之变化——它进化成了【${SPECIES[e.to].name}】！` }, ctx);
    return { ok: true };
  }
  return { ok: false };
}

/** 哪些精灵能用这个进化石 */
export function evoTargets(run, itemId) {
  return [...run.party, ...run.box].filter((m) => !m.isEgg && evoList(SPECIES[m.sp]).some((x) => x.item === itemId));
}

// ───────────────── 统计 / 工具 ─────────────────
export function partyForExport(run) {
  return run.party.filter((m) => !m.isEgg).map((m) => ({ sp: m.sp, shiny: !!m.shiny, moves: autoMoves(m.sp, 8) }));
}

export function legacyCandidates(party) {
  const out = [];
  for (const m of party) {
    if (m.isEgg) continue;
    const s = SPECIES[m.sp];
    if (s.legendary || !hasFamily(m.sp)) continue;
    const b = baseOf(m.sp);
    if (!out.includes(b)) out.push(b);
  }
  return out;
}

export { GRADE_NAMES };
