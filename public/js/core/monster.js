// 精灵相关的计算：进化链、能力值、自动配招
// 这个文件前端和 Worker 都会用到，不要在这里引用 window / document。
import '../data/move-fixes.js'; // 必须最先执行：给共享的 MOVES 打补丁（变威力招式、变化招式效果、noop 标记）
import { SPECIES, SPECIES_LIST } from '../data/species.js';
import { MOVES, LADDERS } from '../data/moves.js';
import { uid } from './rng.js';

export const MAX_TIER = 8;

export function getSp(id) {
  return SPECIES[id];
}

export function evoList(s) {
  if (!s || !s.evo) return [];
  return Array.isArray(s.evo) ? s.evo : [s.evo];
}

// 进化前形态索引
const PREV = {};
for (const s of SPECIES_LIST) {
  for (const e of evoList(s)) if (!PREV[e.to]) PREV[e.to] = s.id;
}

export function prevOf(id) {
  return PREV[id] || null;
}

/** 进化链最初形态（幼年体） */
export function baseOf(id) {
  let cur = id;
  while (PREV[cur]) cur = PREV[cur];
  return cur;
}

export function stageOf(id) {
  let n = 1;
  let cur = id;
  while (PREV[cur]) {
    cur = PREV[cur];
    n++;
  }
  return n;
}

/** 是否属于有进化的家族（单形态返回 false） */
export function hasFamily(id) {
  const base = baseOf(id);
  return evoList(SPECIES[base]).length > 0;
}

/** 能否作为「传承」带入下一世：非神兽、非单形态 */
export function canLegacy(id) {
  const s = SPECIES[id];
  return !!s && !s.legendary && hasFamily(id);
}

export function bst(id) {
  return SPECIES[id].stats.reduce((a, b) => a + b, 0);
}

function levelEvo(s) {
  return evoList(s).find((e) => typeof e.at === 'number');
}

/**
 * 按进度调整形态：进度够了就进化；allowDevolve 时进度不够会退回进化前（用于其他玩家的冠军队伍）。
 * shift：进化提前(-1)/推迟(+1)
 */
export function formForTier(id, tier, { allowDevolve = false, shift = 0 } = {}) {
  let cur = id;
  if (allowDevolve) {
    while (PREV[cur]) {
      const e = levelEvo(SPECIES[PREV[cur]]);
      if (e && e.to === cur && e.at + shift > tier) cur = PREV[cur];
      else break;
    }
  }
  for (let guard = 0; guard < 4; guard++) {
    const e = levelEvo(SPECIES[cur]);
    if (e && e.at + shift <= tier) cur = e.to;
    else break;
  }
  return cur;
}

/** 隐藏等级 → 能力值（不显示等级数字，只用来算强弱） */
export function calcStats(id, lvl) {
  const [hp, atk, def, spa, spd, spe] = SPECIES[id].stats;
  const f = (b) => Math.floor((2 * b * lvl) / 100) + 5;
  return {
    hp: Math.floor((2 * hp * lvl) / 100) + lvl + 10,
    atk: f(atk),
    def: f(def),
    spa: f(spa),
    spd: f(spd),
    spe: f(spe),
  };
}

const LEARN_CACHE = {};

/** 有特殊伤害规则的招式（固定伤害、看体力、看羁绊、一击必杀）按 70 威力看待；看自己体力的喷火类按满血威力 */
function movePower(m) {
  if (m.fixed != null || m.lowHp || m.bondPow || m.ohko) return 70;
  return m.pow || 0;
}

/** 攻击招式（noop 不算） */
function isAttack(m) {
  return !!m && m.cat !== 'status' && !m.noop;
}

/** 自动配招时不会挑的招式：没效果的、自爆类、一击必杀 */
function autoBanned(m) {
  return !!m && (m.noop || m.selfKO || m.ohko);
}

/** 威力越大，越晚才能用：≤50 → 0，≤60 → 1，≤75 → 2，≤85 → 3，≤95 → 4，≤105 → 5，≤120 → 6，更高 → 7 */
function powTier(p) {
  return p <= 50 ? 0 : p <= 60 ? 1 : p <= 75 ? 2 : p <= 85 ? 3 : p <= 95 ? 4 : p <= 105 ? 5 : p <= 120 ? 6 : 7;
}

function moveTier(m) {
  if (!m || m.noop) return 0;
  let t = m.cat === 'status' ? 0 : powTier(movePower(m));
  if (m.selfKO || m.ohko) t = Math.max(t, 5);
  return t;
}

/**
 * 招式表：[[招式id, 第几枚徽章后学会], ...]
 * 官方学招表里进化型一出生就会 120+ 威力的招式，这里按威力往后推：实际档位 = max(表里的档位, 威力档位)。
 * 保底：最早能学到攻击招式的那一档，至少留一个攻击招式（必要时把最弱的那个提前）。
 */
export function learnset(id) {
  if (LEARN_CACHE[id]) return LEARN_CACHE[id];
  const s = SPECIES[id];
  const list = [];
  if (s.learn) {
    list.push(...s.learn);
  } else {
    const pref = s.stats[1] >= s.stats[3] ? 'phys' : 'spec';
    const other = pref === 'phys' ? 'spec' : 'phys';
    const mixed = Math.abs(s.stats[1] - s.stats[3]) <= 10;
    const strong = bst(id) >= 450 || evoList(s).length === 0;
    const [t1, t2] = s.types;
    for (const [m, t] of LADDERS[t1][pref]) if (t < 6 || strong) list.push([m, t]);
    if (mixed) for (const [m, t] of LADDERS[t1][other]) if (t >= 2 && t <= 4) list.push([m, t + 1]);
    if (t2) for (const [m, t] of LADDERS[t2][pref]) if (t >= 2 && (t < 6 || strong)) list.push([m, t + 1]);
    if (t1 !== 'normal' && t2 !== 'normal') list.push([pref === 'phys' ? 'bump' : 'shout', 0]);
    const st = LADDERS[t1].status[0] || (t2 && LADDERS[t2].status[0]);
    if (st) list.push([st, 1]);
    for (const ct of s.cover || []) {
      const lad = LADDERS[ct][pref];
      list.push([lad[1][0], 3]);
      list.push([lad[2][0], 5]);
    }
    if (s.sig) list.push([s.sig, 6]);
    if (s.extra) list.push(...s.extra);
  }
  const best = {};
  for (const [m, t] of list) {
    if (!MOVES[m]) continue;
    if (best[m] === undefined || t < best[m]) best[m] = t;
  }
  const eff = {};
  for (const [m, t] of Object.entries(best)) eff[m] = Math.max(t, moveTier(MOVES[m]));
  const attacks = Object.keys(best).filter((m) => isAttack(MOVES[m]) && !autoBanned(MOVES[m]));
  if (attacks.length) {
    const first = Math.min(...attacks.map((m) => best[m]));
    if (!attacks.some((m) => eff[m] <= first)) {
      const weakest = attacks.slice().sort((a, b) => movePower(MOVES[a]) - movePower(MOVES[b]) || best[a] - best[b])[0];
      eff[weakest] = first;
    }
  }
  const out = Object.entries(eff).sort((a, b) => a[1] - b[1]);
  LEARN_CACHE[id] = out;
  return out;
}

/** 当前进度下学会的所有招式（含 noop，图鉴等处用） */
export function knownMoves(id, tier) {
  return learnset(id).filter(([, t]) => t <= tier).map(([m]) => m);
}

/**
 * 当前进度下真正能用的招式：去掉 noop。
 * 只会 noop 招式的（第一章的鲤鱼王只会跃起）就留着它们；什么都不会就用「挣扎」。
 */
export function usableMoves(id, tier) {
  const known = knownMoves(id, tier);
  const ok = known.filter((m) => !MOVES[m].noop);
  if (ok.length) return ok;
  return known.length ? known : ['struggle'];
}

/** 玩家自己配的招式里现在还能用的部分（去重、最多 4 个）；一个都不剩返回 null */
export function validateMoves(id, tier, list) {
  if (!Array.isArray(list) || !SPECIES[id]) return null;
  const ok = new Set(usableMoves(id, tier));
  const out = [];
  for (const m of list) if (ok.has(m) && !out.includes(m)) out.push(m);
  return out.length ? out.slice(0, 4) : null;
}

/** 自动配招打分用的威力估计：看情况才强的招式（满血时的抓狂、蛮干）打折，固定伤害按数值估 */
function scorePower(m) {
  if (typeof m.fixed === 'number') return m.fixed * 1.75; // 龙之怒 70、音爆 35
  if (m.fixed === 'endeavor') return 40;
  if (m.lowHp) return 50;
  return movePower(m);
}

function moveScore(s, m) {
  if (!isAttack(m)) return 0;
  const pref = s.stats[1] >= s.stats[3] ? 'phys' : 'spec';
  const flat = m.fixed != null || m.ohko; // 固定伤害不看攻防，也没有本系加成
  const stab = s.types.includes(m.type) ? (flat ? 1.2 : 1.5) : 1;
  const acc = m.acc === 0 ? 1.05 : m.acc / 100;
  const catMul = flat || m.cat === pref ? 1 : 0.75;
  const recoil = m.recoil ? 0.9 : 1;
  const selfDrop = m.who === 'self' && m.stat && Object.values(m.stat).some((v) => v < 0) ? 0.92 : 1;
  const late = m.pri < 0 ? 0.9 : 1;
  return scorePower(m) * stab * acc * catMul * recoil * selfDrop * late * (m.crit ? 1.06 : 1);
}

/** 变化招式的大致价值（自动配招挑「最有用的一个」用），0 = 不值得带 */
function statusScore(s, m) {
  if (!m || m.noop || m.cat !== 'status' || m.selfKO) return 0;
  const pref = s.stats[1] >= s.stats[3] ? 'phys' : 'spec';
  const acc = m.acc === 0 ? 1 : m.acc / 100;
  let v = 0;
  if (m.transform) v += 100;
  if (m.heal) v += 30 + m.heal * 0.6;
  if (m.rest) v += 35;
  if (m.st) v += ({ slp: 55, par: 45, brn: 42, psn: 40, frz: 50 }[m.st[0]] || 30) * acc;
  if (m.yawn) v += 30;
  if (m.seed) v += 35 * acc;
  if (m.confuse) v += (m.stat ? 15 : 25) * acc;
  if (m.metronome) v += 30;
  if (m.curse) v += s.types.includes('ghost') ? 20 : 30;
  if (m.protect) v += 10;
  if (m.endure) v += 5;
  if (m.focus) v += 12;
  if (m.haze) v += 8;
  if (m.cure) v += 10;
  if (m.stat && !m.confuse) {
    for (const [k, raw] of Object.entries(m.stat)) {
      const x = Math.max(-2, Math.min(2, raw));
      if (m.who === 'self') {
        const w = k === (pref === 'phys' ? 'atk' : 'spa') ? 18 : k === 'atk' || k === 'spa' ? 4 : k === 'spe' ? 9 : 6;
        v += x * w;
      } else if (x < 0) v += -x * 6 * acc;
    }
  }
  if (m.hpCost) v *= 0.6;
  return Math.max(0, v);
}

/** 自动挑选最多 4 个招式：本系最强 → 一个打击面 → 最多一个有用的变化招式 → 用攻击招式补满 */
export function autoMoves(id, tier) {
  const s = SPECIES[id];
  const usable = usableMoves(id, tier);
  let ids = usable.filter((mid) => !autoBanned(MOVES[mid]));
  if (!ids.length) ids = usable; // 鲤鱼王那种：除此之外什么都不会
  const pool = ids.map((mid) => ({ mid, m: MOVES[mid], sc: moveScore(s, MOVES[mid]) }));
  const picks = [];
  const has = (mid) => picks.includes(mid);
  const dmg = pool.filter((x) => isAttack(x.m)).sort((a, b) => b.sc - a.sc);
  for (const t of s.types) {
    const best = dmg.find((x) => x.m.type === t && !has(x.mid));
    if (best) picks.push(best.mid);
  }
  const coveredTypes = () => picks.map((mid) => MOVES[mid].type);
  const cov = dmg.find((x) => !has(x.mid) && !coveredTypes().includes(x.m.type) && x.sc >= 50);
  if (cov && picks.length < 4) picks.push(cov.mid);
  const status = pool
    .filter((x) => x.m.cat === 'status')
    .map((x, i) => ({ ...x, st: statusScore(s, x.m) + i * 0.01 })) // 同分时选后学会的
    .filter((x) => x.st > 0)
    .sort((a, b) => b.st - a.st);
  if (status.length && picks.length < 4 && (tier >= 1 || picks.length < 2)) picks.push(status[0].mid);
  for (const x of dmg) {
    if (picks.length >= 4) break;
    if (!has(x.mid)) picks.push(x.mid);
  }
  if (!picks.length) picks.push(...ids.slice(0, 4)); // 一个攻击招式都没有、变化招式也没用（只会瞬间移动的凯西）
  return picks.slice(0, 4);
}

/** 按全国图鉴的性别比例决定一只宝可梦的性别：-1 无性别、0 只有雄性、8 只有雌性，其余按比例 */
export function rollGender(sp) {
  const rate = SPECIES[sp]?.genderRate;
  if (rate === undefined || rate < 0) return 'none';
  if (rate === 0) return 'male';
  if (rate >= 8) return 'female';
  return Math.random() < rate / 8 ? 'female' : 'male';
}

/** 创建一只精灵（队伍里保存的数据） */
export function makeMon(sp, opts = {}) {
  return {
    uid: uid('m'),
    sp,
    shiny: !!opts.shiny,
    gender: opts.gender || rollGender(sp),
    bond: opts.bond ?? 20,
    origin: opts.origin || 'wild',
    met: opts.met || '',
    metCh: opts.metCh ?? 0,
    egg: opts.egg || 0,
  };
}

/** 名字后面的性别符号（没有性别的宝可梦不加） */
export function genderMark(mon) {
  if (!mon || mon.gender === 'none' || !mon.gender) return '';
  return mon.gender === 'female' ? '♀' : '♂';
}

export function monName(mon) {
  if (mon.isEgg) return '精灵蛋';
  return SPECIES[mon.sp].name;
}
