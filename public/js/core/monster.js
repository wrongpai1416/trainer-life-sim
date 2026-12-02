// 精灵相关的计算：进化链、能力值、自动配招
// 这个文件前端和 Worker 都会用到，不要在这里引用 window / document。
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

/** 招式表：[[招式id, 第几枚徽章后学会], ...] */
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
  const out = Object.entries(best).sort((a, b) => a[1] - b[1]);
  LEARN_CACHE[id] = out;
  return out;
}

/** 当前进度下所有能用的招式 */
export function knownMoves(id, tier) {
  return learnset(id).filter(([, t]) => t <= tier).map(([m]) => m);
}

function moveScore(s, m) {
  if (m.cat === 'status') return 0;
  const pref = s.stats[1] >= s.stats[3] ? 'phys' : 'spec';
  const stab = s.types.includes(m.type) ? 1.5 : 1;
  const acc = m.acc === 0 ? 1.05 : m.acc / 100;
  const catMul = m.cat === pref ? 1 : 0.75;
  const recoil = m.recoil ? 0.9 : 1;
  const selfDrop = m.who === 'self' && m.stat && Object.values(m.stat).some((v) => v < 0) ? 0.92 : 1;
  return m.pow * stab * acc * catMul * recoil * selfDrop * (m.crit ? 1.06 : 1);
}

/** 自动挑选 4 个招式：本系最强 → 打击面 → 一个变化招式 → 补满 */
export function autoMoves(id, tier) {
  const s = SPECIES[id];
  const pool = knownMoves(id, tier).map((mid) => ({ mid, m: MOVES[mid], sc: moveScore(s, MOVES[mid]) }));
  const picks = [];
  const has = (mid) => picks.includes(mid);
  const dmg = pool.filter((x) => x.m.cat !== 'status').sort((a, b) => b.sc - a.sc);
  for (const t of s.types) {
    const best = dmg.find((x) => x.m.type === t && !has(x.mid));
    if (best) picks.push(best.mid);
  }
  const coveredTypes = () => picks.map((mid) => MOVES[mid].type);
  const cov = dmg.find((x) => !has(x.mid) && !coveredTypes().includes(x.m.type) && x.sc >= 50);
  if (cov && picks.length < 4) picks.push(cov.mid);
  const status = pool.filter((x) => x.m.cat === 'status');
  if (status.length && picks.length < 4 && tier >= 1) picks.push(status[status.length - 1].mid);
  for (const x of dmg) {
    if (picks.length >= 4) break;
    if (!has(x.mid)) picks.push(x.mid);
  }
  for (const x of status) {
    if (picks.length >= 4) break;
    if (!has(x.mid)) picks.push(x.mid);
  }
  return picks.slice(0, 4);
}

/** 创建一只精灵（队伍里保存的数据） */
export function makeMon(sp, opts = {}) {
  return {
    uid: uid('m'),
    sp,
    shiny: !!opts.shiny,
    bond: opts.bond ?? 20,
    origin: opts.origin || 'wild',
    met: opts.met || '',
    metCh: opts.metCh ?? 0,
    egg: opts.egg || 0,
  };
}

export function monName(mon) {
  if (mon.isEgg) return '精灵蛋';
  return SPECIES[mon.sp].name;
}
