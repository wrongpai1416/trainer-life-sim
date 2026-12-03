// 战斗引擎（纯逻辑，不碰界面）
// 用法：const b = new Battle(spec, playerSetup); b.start() → 事件数组；b.act(action) → 事件数组
// 事件：{t:'msg',text} {t:'hp',side,hp,max} {t:'send',side} {t:'faint',side} {t:'anim',side,kind,type}
//       {t:'status',side,status} {t:'ball',shakes,ok} {t:'stat',side} {t:'end',result}
// 招式的特殊字段（固定伤害、守住、寄生种子、混乱、变身……）的含义见 data/move-fixes.js 开头。
// b.usage：玩家这一方的统计 { moves: {招式id: 次数}, crits, superEff, endured, transforms, ohko }，game.js 战后累加。
import { SPECIES } from '../data/species.js';
import { MOVES, STATUS_NAMES, STAT_NAMES } from '../data/moves.js';
import { METRONOME_POOL } from '../data/move-fixes.js';
import { ITEMS } from '../data/items.js';
import { effectiveness } from '../data/types.js';
import { calcStats, autoMoves, rollGender } from './monster.js';
import { rand, chance, ri } from './rng.js';

const STAGE = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
const CATCH_BASE = { 1: 1.0, 2: 0.8, 3: 0.6, 4: 0.42, 5: 0.22 };
const STAT_KEYS = ['atk', 'def', 'spa', 'spd', 'spe'];
const ZERO = () => ({ atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
const CURSE_STAT = { atk: 1, def: 1, spe: -1 };
// 混乱时打到自己：40 威力、无属性的物理攻击
const CONFUSE_HIT = { name: '混乱', type: '???', cat: 'phys', pow: 40, acc: 0 };

/** 抓狂 / 绝处逢生：体力越少威力越大（官方分档） */
function flailPow(hp, max) {
  const p = Math.floor((48 * hp) / max);
  return p <= 1 ? 200 : p <= 4 ? 150 : p <= 9 ? 100 : p <= 16 ? 80 : p <= 32 ? 40 : 20;
}

export function makeBM(sp, lvl, tier, extra = {}) {
  const s = SPECIES[sp];
  const st = calcStats(sp, lvl);
  const mul = extra.mul || 1;
  if (mul !== 1) for (const k of Object.keys(st)) st[k] = Math.round(st[k] * mul);
  // 指定了招式就照用（只去掉不存在的、重复的）；要按进度检查玩家自己配的招式，请先用 monster.js 的 validateMoves()
  const given = Array.isArray(extra.moves) ? [...new Set(extra.moves.filter((m) => MOVES[m]))].slice(0, 4) : [];
  return {
    ref: extra.ref || null,
    sp,
    name: s.name,
    types: s.types,
    lvl,
    maxHp: st.hp,
    hp: extra.hpFrac != null ? Math.max(0, Math.round(st.hp * extra.hpFrac)) : st.hp,
    atk: st.atk, def: st.def, spa: st.spa, spd: st.spd, spe: st.spe,
    stages: ZERO(),
    status: extra.status || null,
    sleep: extra.status === 'slp' ? ri(1, 2) : 0,
    moves: given.length ? given : autoMoves(sp, tier),
    shiny: !!extra.shiny,
    gender: extra.gender || extra.ref?.gender || rollGender(sp),
    bond: extra.bond || 0,
    endured: false,
    rarity: s.rarity,
    potionUsed: false,
    // 场上的临时状态（换下场、倒下时清除）
    confused: 0, // 剩余的「混乱回合 + 1」，见 confuse()
    seeded: false,
    cursed: false,
    protecting: -1, // 守住生效的回合
    enduring: -1, // 挺住生效的回合
    protTurn: -9, // 上一次成功守住 / 挺住的回合
    // 整场有效
    focus: false,
    transformed: false,
  };
}

export class Battle {
  /**
   * spec: 战斗配置（见 game.js 的 battle()）
   * setup: { team: [BM], bag: {}, mods: {}, attrs: {}, boost: 1 }
   */
  constructor(spec, setup) {
    this.spec = spec;
    this.kind = spec.kind;
    this.bag = setup.bag; // 直接修改玩家背包
    this.mods = setup.mods || {};
    this.attrs = setup.attrs || {};
    this.boost = setup.boost || 1;
    this.p = { team: setup.team, active: 0, name: setup.playerName || '你' };
    this.f = {
      team: spec.foe.team.map((m) => makeBM(m.sp, m.lvl, spec.tier ?? 8, { shiny: m.shiny, moves: m.moves })),
      active: 0,
      name: spec.foe.name,
      items: { ...(spec.foe.items || {}) },
      ai: spec.foe.ai || 'basic',
      lastSwitch: -9,
    };
    this.p.active = Math.max(0, this.p.team.findIndex((m) => m.hp > 0));
    this.turn = 0;
    this.over = false;
    this.result = null;
    this.needSwitch = false;
    this.runTries = 0;
    this.caught = null;
    this.ballsThrown = 0;
    // 玩家这一方的统计（成就用）
    this.usage = { moves: {}, crits: 0, superEff: 0, endured: 0, transforms: 0, ohko: 0 };
  }

  get pa() { return this.p.team[this.p.active]; }
  get fa() { return this.f.team[this.f.active]; }
  side(s) { return s === 'p' ? this.p : this.f; }
  other(s) { return s === 'p' ? 'f' : 'p'; }
  active(s) { const d = this.side(s); return d.team[d.active]; }
  sideOf(m) { return this.p.team.includes(m) ? 'p' : 'f'; }
  isWild() { return this.kind === 'wild' || this.kind === 'legend'; }

  start() {
    const ev = [];
    const foe = this.spec.foe;
    if (this.isWild()) {
      ev.push({ t: 'send', side: 'f' });
      ev.push({ t: 'msg', text: `${this.kind === 'legend' ? '' : '野生的'}${this.fa.shiny ? '闪光' : ''}${this.fa.name}出现了！` });
    } else {
      ev.push({ t: 'msg', text: `${foe.name}向你发起了挑战！` });
      if (foe.intro) ev.push({ t: 'msg', text: `「${foe.intro}」` });
      ev.push({ t: 'send', side: 'f' });
      ev.push({ t: 'msg', text: `${foe.name}派出了${this.fa.name}！` });
    }
    ev.push({ t: 'send', side: 'p' });
    ev.push({ t: 'msg', text: `上吧！${this.pa.name}！` });
    return ev;
  }

  // ───────── 回合 ─────────
  act(action) {
    if (this.over) return [];
    const ev = [];
    this.turn++;
    const pAct = action;
    const fAct = this.foeAction();

    // 先处理换人 / 道具 / 逃跑 / 投球
    const pre = [];
    if (pAct.type !== 'move') pre.push(['p', pAct]);
    if (fAct.type !== 'move') pre.push(['f', fAct]);
    for (const [s, a] of pre) {
      this.doAction(s, a, ev);
      if (this.over) return ev;
    }

    // 招式按先制度和速度排序
    const movers = [];
    if (pAct.type === 'move') movers.push(['p', pAct]);
    if (fAct.type === 'move') movers.push(['f', fAct]);
    movers.sort((a, b) => {
      const pa = MOVES[this.active(a[0]).moves[a[1].idx]]?.pri || 0;
      const pb = MOVES[this.active(b[0]).moves[b[1].idx]]?.pri || 0;
      if (pa !== pb) return pb - pa;
      const sa = this.speed(this.active(a[0]));
      const sb = this.speed(this.active(b[0]));
      if (sa !== sb) return sb - sa;
      return rand() < 0.5 ? -1 : 1;
    });
    for (const [s, a] of movers) {
      const me = this.active(s);
      if (me.hp <= 0) continue;
      this.useMove(s, me.moves[a.idx], ev);
      if (this.checkFaints(ev)) return ev;
    }

    this.endOfTurn(ev);
    this.checkFaints(ev);
    return ev;
  }

  /** 回合结束：灼伤 / 中毒 → 寄生种子 → 诅咒 */
  endOfTurn(ev) {
    for (const s of ['p', 'f']) {
      const m = this.active(s);
      if (m.hp <= 0) continue;
      if (m.status === 'brn' || m.status === 'psn') {
        const d = Math.max(1, Math.floor(m.maxHp / (m.status === 'brn' ? 16 : 10)));
        m.hp = Math.max(0, m.hp - d);
        ev.push({ t: 'msg', text: `${m.name}受到了${STATUS_NAMES[m.status]}的伤害！` });
        ev.push({ t: 'hp', side: s, hp: m.hp, max: m.maxHp });
      }
      if (m.seeded && m.hp > 0) {
        const d = Math.min(m.hp, Math.max(1, Math.floor(m.maxHp / 8)));
        m.hp -= d;
        ev.push({ t: 'msg', text: `寄生种子吸取了${m.name}的体力！` });
        ev.push({ t: 'hp', side: s, hp: m.hp, max: m.maxHp });
        const os = this.other(s);
        const src = this.active(os);
        if (src.hp > 0 && src.hp < src.maxHp) {
          src.hp = Math.min(src.maxHp, src.hp + d);
          ev.push({ t: 'hp', side: os, hp: src.hp, max: src.maxHp });
        }
      }
      if (m.cursed && m.hp > 0) {
        m.hp = Math.max(0, m.hp - Math.max(1, Math.floor(m.maxHp / 4)));
        ev.push({ t: 'msg', text: `${m.name}正受到诅咒的折磨！` });
        ev.push({ t: 'hp', side: s, hp: m.hp, max: m.maxHp });
      }
    }
  }

  speed(m) {
    return m.spe * STAGE(m.stages.spe) * (m.status === 'par' ? 0.5 : 1);
  }

  stat(m, k) {
    return m[k] * STAGE(m.stages[k]);
  }

  /** 换下场 / 倒下时清掉只在场上有效的状态 */
  clearVolatile(m) {
    m.confused = 0;
    m.seeded = false;
    m.cursed = false;
    m.protecting = -1;
    m.enduring = -1;
    m.protTurn = -9;
  }

  doAction(s, a, ev) {
    const side = this.side(s);
    if (a.type === 'switch') {
      const old = side.team[side.active];
      old.stages = ZERO();
      this.clearVolatile(old);
      side.active = a.idx;
      if (s === 'p') {
        ev.push({ t: 'msg', text: `回来吧，${old.name}！` });
        ev.push({ t: 'send', side: 'p' });
        ev.push({ t: 'msg', text: `就决定是你了，${side.team[a.idx].name}！` });
      } else {
        side.lastSwitch = this.turn;
        ev.push({ t: 'msg', text: `${side.name}收回了${old.name}！` });
        ev.push({ t: 'send', side: 'f' });
        ev.push({ t: 'msg', text: `${side.name}派出了${side.team[a.idx].name}！` });
      }
    } else if (a.type === 'item') {
      this.useItem(s, a, ev);
    } else if (a.type === 'run') {
      this.runTries++;
      const ok = this.speed(this.pa) >= this.speed(this.fa) || chance(0.45 + 0.2 * this.runTries);
      if (ok) {
        ev.push({ t: 'msg', text: '成功逃走了！' });
        this.finish('run', ev);
      } else {
        ev.push({ t: 'msg', text: '没能逃掉！' });
      }
    } else if (a.type === 'ball') {
      this.throwBall(a.id, ev);
    }
  }

  useItem(s, a, ev) {
    const side = this.side(s);
    const it = ITEMS[a.id];
    const target = side.team[a.target ?? side.active];
    if (s === 'p') {
      if (!this.bag[a.id]) return;
      this.bag[a.id]--;
      ev.push({ t: 'msg', text: `你对${target.name}使用了${it.name}！` });
    } else {
      side.items[a.id]--;
      ev.push({ t: 'msg', text: `${side.name}使用了${it.name}！` });
    }
    if (it.revive) {
      target.hp = Math.max(1, Math.floor((target.maxHp * it.revive) / 100));
      target.status = null;
      target._fainted = false;
      ev.push({ t: 'msg', text: `${target.name}重新站了起来！` });
      if (side.team[side.active] === target) ev.push({ t: 'hp', side: s, hp: target.hp, max: target.maxHp });
      return;
    }
    if (it.heal) {
      const before = target.hp;
      target.hp = Math.min(target.maxHp, target.hp + Math.ceil((target.maxHp * it.heal) / 100));
      ev.push({ t: 'anim', side: s, kind: 'heal' });
      ev.push({ t: 'hp', side: s, hp: target.hp, max: target.maxHp });
      ev.push({ t: 'msg', text: `${target.name}回复了 ${target.hp - before} 点 HP！` });
    }
    if (it.cure && target.status) {
      target.status = null;
      ev.push({ t: 'status', side: s, status: null });
      ev.push({ t: 'msg', text: `${target.name}的异常状态治好了！` });
    }
  }

  catchRate(ballId) {
    const it = ITEMS[ballId];
    if (it.ball >= 255) return 1;
    const m = this.fa;
    const base = CATCH_BASE[m.rarity] || 0.5;
    const hpF = m.hp / m.maxHp;
    let p = base * (1 - 0.72 * hpF) * it.ball;
    if (m.status === 'slp' || m.status === 'frz') p *= 1.6;
    else if (m.status) p *= 1.3;
    p *= 1 + 0.03 * ((this.attrs.wisdom || 5) - 5) + 0.03 * ((this.attrs.luck || 5) - 5);
    p += this.mods.catch || 0;
    return Math.min(0.98, Math.max(0.03, p));
  }

  throwBall(ballId, ev) {
    if (!this.bag[ballId]) return;
    this.bag[ballId]--;
    this.ballsThrown++;
    const it = ITEMS[ballId];
    ev.push({ t: 'msg', text: `你扔出了${it.name}！` });
    const p = this.catchRate(ballId);
    // 摇晃次数：每次判定 p^(1/3)
    const each = Math.pow(p, 1 / 3);
    let shakes = 0;
    while (shakes < 3 && rand() < each) shakes++;
    const ok = shakes === 3;
    ev.push({ t: 'ball', shakes, ok, ball: ballId });
    if (ok) {
      ev.push({ t: 'msg', text: `好耶！收服了${this.fa.name}！` });
      this.caught = { sp: this.fa.sp, shiny: this.fa.shiny };
      this.finish('caught', ev);
    } else {
      ev.push({ t: 'msg', text: ['哎呀！它挣脱了！', '差一点点就成功了！', '可恶，就差一点！', '它从球里跳了出来！'][Math.min(shakes, 3)] });
    }
  }

  // ───────── 出招 ─────────
  /** 行动前的判定（睡眠 / 冰冻 / 混乱 / 麻痹）→ 宣告招式 → 执行 */
  useMove(s, mid, ev) {
    const me = this.active(s);
    const mv = MOVES[mid];
    if (!mv) return;

    // 异常状态判定
    if (me.status === 'slp') {
      if (me.sleep > 0) {
        me.sleep--;
        ev.push({ t: 'msg', text: `${me.name}正在呼呼大睡。` });
        return;
      }
      me.status = null;
      ev.push({ t: 'status', side: s, status: null });
      ev.push({ t: 'msg', text: `${me.name}醒过来了！` });
    }
    if (me.status === 'frz') {
      if (chance(0.25)) {
        me.status = null;
        ev.push({ t: 'status', side: s, status: null });
        ev.push({ t: 'msg', text: `${me.name}身上的冰融化了！` });
      } else {
        ev.push({ t: 'msg', text: `${me.name}被冻住了，动弹不得！` });
        return;
      }
    }
    if (me.confused > 0) {
      me.confused--;
      if (me.confused === 0) {
        ev.push({ t: 'msg', text: `${me.name}的混乱解除了！` });
      } else {
        ev.push({ t: 'msg', text: `${me.name}正处于混乱中！` });
        if (chance(1 / 3)) {
          this.confusionHit(s, me, ev);
          return;
        }
      }
    }
    if (me.status === 'par' && chance(0.25)) {
      ev.push({ t: 'msg', text: `${me.name}身体麻痹，无法行动！` });
      return;
    }

    ev.push({ t: 'msg', text: `${me.name}使用了${mv.name}！` });
    ev.push({ t: 'anim', side: s, kind: 'attack', type: mv.type, key: mid });
    if (s === 'p') this.usage.moves[mid] = (this.usage.moves[mid] || 0) + 1;

    if (mv.metronome) {
      const pick = METRONOME_POOL[Math.floor(rand() * METRONOME_POOL.length)];
      ev.push({ t: 'msg', text: `挥指！使出了${MOVES[pick].name}！` });
      ev.push({ t: 'anim', side: s, kind: 'attack', type: MOVES[pick].type, key: pick });
      this.runMove(s, pick, ev);
      return;
    }
    this.runMove(s, mid, ev);
  }

  /** 招式是否作用在对手身上（会被守住挡下、要判定命中） */
  targetsFoe(me, mv) {
    if (mv.cat !== 'status') return true;
    if (mv.curse) return me.types.includes('ghost');
    return !!(mv.st || mv.confuse || mv.seed || mv.yawn || (mv.stat && mv.who !== 'self'));
  }

  runMove(s, mid, ev) {
    const me = this.active(s);
    const foe = this.active(this.other(s));
    const mv = MOVES[mid];
    if (mv.noop) {
      ev.push({ t: 'msg', text: '但是什么也没有发生！' });
      return;
    }
    const atFoe = this.targetsFoe(me, mv);
    if (atFoe && foe.protecting === this.turn) {
      ev.push({ t: 'msg', text: `${foe.name}守住了攻击！` });
      if (mv.selfKO) this.selfFaint(s, me, ev);
      return;
    }
    const acc = mv.ohko ? 30 : mv.acc;
    if (atFoe && acc > 0 && rand() * 100 >= acc) {
      ev.push({ t: 'msg', text: '但是没有命中！' });
      if (mv.selfKO) this.selfFaint(s, me, ev);
      return;
    }
    if (mv.cat === 'status') this.applyStatusMove(s, me, foe, mv, ev);
    else this.attack(s, me, foe, mv, ev);
  }

  attack(s, me, foe, mv, ev) {
    const os = this.other(s);
    const eff = effectiveness(mv.type, foe.types);
    if (eff === 0) {
      ev.push({ t: 'msg', text: `对${foe.name}似乎没有效果……` });
      if (mv.selfKO) this.selfFaint(s, me, ev);
      return;
    }
    const flat = !!mv.ohko || mv.fixed != null; // 一击必杀 / 固定伤害：不看属性相性和攻防
    let crit = false;
    let dmg;
    if (mv.ohko) dmg = foe.hp;
    else if (mv.fixed != null) dmg = this.fixedDamage(me, foe, mv);
    else {
      crit = rand() < this.critRate(s, me, mv);
      dmg = this.calcDamage(me, foe, this.powered(me, mv), { crit, eff, side: s });
    }
    if (dmg <= 0) {
      ev.push({ t: 'msg', text: '但是失败了！' }); // 蛮干：对手的体力不比自己多
      return;
    }

    let held = null;
    if (dmg >= foe.hp && foe.enduring === this.turn) {
      dmg = foe.hp - 1;
      held = 'endure';
    } else if (os === 'p' && dmg >= foe.hp && foe.hp === foe.maxHp && foe.bond >= 80 && !foe.endured && chance(0.2)) {
      // 羁绊：硬撑
      dmg = foe.hp - 1;
      foe.endured = true;
      held = 'bond';
      this.usage.endured++;
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    ev.push({ t: 'anim', side: os, kind: 'hit', eff: flat ? 1 : eff });
    ev.push({ t: 'hp', side: os, hp: foe.hp, max: foe.maxHp });
    if (mv.ohko) {
      ev.push({ t: 'msg', text: '一击必杀！' });
      if (s === 'p') this.usage.ohko++;
    }
    if (crit) {
      ev.push({ t: 'msg', text: '会心一击！' });
      if (s === 'p') this.usage.crits++;
    }
    if (!flat && eff > 1) {
      ev.push({ t: 'msg', text: '效果绝佳！' });
      if (s === 'p') this.usage.superEff++;
    } else if (!flat && eff < 1) ev.push({ t: 'msg', text: '效果不太好……' });
    if (held === 'endure') ev.push({ t: 'msg', text: `${foe.name}挺住了攻击！` });
    if (held === 'bond') ev.push({ t: 'msg', text: `为了不让训练家伤心，${foe.name}硬撑了下来！` });

    if (mv.drain && me.hp > 0) {
      const h = Math.max(1, Math.floor((dmg * mv.drain) / 100));
      me.hp = Math.min(me.maxHp, me.hp + h);
      ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
      ev.push({ t: 'msg', text: `${foe.name}的体力被吸取了！` });
    }
    if (mv.recoil) {
      const r = Math.max(1, Math.floor((dmg * mv.recoil) / 100));
      me.hp = Math.max(0, me.hp - r);
      ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
      ev.push({ t: 'msg', text: `${me.name}受到了反作用力的伤害！` });
    }
    if (foe.hp > 0 && mv.st && chance(mv.st[1] / 100)) this.inflict(os, foe, mv.st[0], ev, true);
    if (mv.stat && (!mv.chance || chance(mv.chance / 100))) {
      const tgt = mv.who === 'self' ? me : foe;
      const ts = mv.who === 'self' ? s : os;
      if (tgt.hp > 0) this.changeStats(ts, tgt, mv.stat, ev);
    }
    if (foe.hp > 0 && mv.confuse && chance(mv.confuse / 100)) this.confuse(os, foe, ev, true);
    if (foe.hp > 0 && mv.seed) this.plantSeed(os, foe, ev, true);
    if (mv.selfKO) this.selfFaint(s, me, ev);
  }

  fixedDamage(me, foe, mv) {
    if (mv.fixed === 'lvl') return me.lvl;
    if (mv.fixed === 'half') return Math.max(1, Math.floor(foe.hp / 2));
    if (mv.fixed === 'endeavor') return Math.max(0, foe.hp - me.hp);
    return Number(mv.fixed) || 0;
  }

  /** 按当前状况算出实际威力（抓狂、喷火、报恩） */
  powered(me, mv) {
    if (mv.lowHp) return { ...mv, pow: flailPow(me.hp, me.maxHp) };
    if (mv.highHp) return { ...mv, pow: Math.max(1, Math.floor((mv.pow * me.hp) / me.maxHp)) };
    if (mv.bondPow) return { ...mv, pow: Math.round(30 + Math.min(100, me.bond || 0) * 0.72) };
    return mv;
  }

  critRate(s, me, mv) {
    let r = mv.crit ? 0.125 : 0.0625;
    if (me.focus) r *= 4;
    if (s === 'p') r += 0.005 * ((this.attrs.luck || 5) - 5);
    return r;
  }

  confusionHit(s, me, ev) {
    let d = this.calcDamage(me, me, CONFUSE_HIT, { crit: false, eff: 1, side: s, plain: true });
    if (d >= me.hp && me.enduring === this.turn) d = me.hp - 1;
    me.hp = Math.max(0, me.hp - d);
    ev.push({ t: 'msg', text: `${me.name}不知所以地攻击了自己！` });
    ev.push({ t: 'anim', side: s, kind: 'hit', eff: 1 });
    ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
  }

  /** 自爆类：出招以后自己倒下（没打中、被守住也一样） */
  selfFaint(s, me, ev) {
    if (me.hp <= 0) return;
    me.hp = 0;
    ev.push({ t: 'msg', text: `${me.name}耗尽了全部力量！` });
    ev.push({ t: 'hp', side: s, hp: 0, max: me.maxHp });
  }

  applyStatusMove(s, me, foe, mv, ev) {
    const os = this.other(s);
    const fail = () => ev.push({ t: 'msg', text: '但是失败了！' });

    // 守住 / 挺住：上回合刚成功用过，这回合一半几率失败
    if (mv.protect || mv.endure) {
      if (me.protTurn === this.turn - 1 && chance(0.5)) return fail();
      me.protTurn = this.turn;
      if (mv.protect) {
        me.protecting = this.turn;
        ev.push({ t: 'msg', text: `${me.name}摆出了防守的架势！` });
      } else {
        me.enduring = this.turn;
        ev.push({ t: 'msg', text: `${me.name}摆出了挺住的架势！` });
      }
      return;
    }
    if (mv.rest) {
      if (me.hp >= me.maxHp || me.status === 'slp') return fail();
      me.hp = me.maxHp;
      me.status = 'slp';
      me.sleep = 2;
      ev.push({ t: 'status', side: s, status: 'slp' });
      ev.push({ t: 'anim', side: s, kind: 'heal' });
      ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
      ev.push({ t: 'msg', text: `${me.name}睡着了，体力完全恢复了！` });
      return;
    }
    if (mv.transform) {
      if (me.transformed) return fail();
      me.transformed = true;
      me.types = foe.types.slice();
      for (const k of STAT_KEYS) me[k] = foe[k];
      me.stages = { ...foe.stages };
      const moves = [];
      for (const m of foe.moves) {
        const id = MOVES[m] && MOVES[m].transform ? 'struggle' : m; // 变身只能用一次，抄来的「变身」换成挣扎
        if (MOVES[id] && !moves.includes(id)) moves.push(id);
      }
      me.moves = moves.length ? moves.slice(0, 4) : ['struggle'];
      if (s === 'p') this.usage.transforms++;
      ev.push({ t: 'msg', text: `${me.name}变身成了${foe.name}！` });
      return;
    }
    if (mv.haze) {
      if (![me, foe].some((m) => STAT_KEYS.some((k) => m.stages[k]))) return fail();
      me.stages = ZERO();
      foe.stages = ZERO();
      ev.push({ t: 'msg', text: '双方的能力变化都消失了！' });
      return;
    }
    if (mv.focus) {
      if (me.focus) return fail();
      me.focus = true;
      ev.push({ t: 'msg', text: `${me.name}集中了精神，变得更容易击中要害！` });
      return;
    }
    if (mv.yawn) {
      if (foe.status) {
        ev.push({ t: 'msg', text: `对${foe.name}没有效果……` });
        return;
      }
      ev.push({ t: 'msg', text: `${me.name}打了个大大的哈欠……` });
      if (chance(0.6)) this.inflict(os, foe, 'slp', ev, false);
      else ev.push({ t: 'msg', text: `${foe.name}忍住了困意！` });
      return;
    }
    if (mv.seed) {
      this.plantSeed(os, foe, ev, false);
      return;
    }
    if (mv.curse) {
      if (!me.types.includes('ghost')) {
        this.changeStats(s, me, CURSE_STAT, ev);
        return;
      }
      if (foe.cursed) return fail();
      me.hp = Math.max(0, me.hp - Math.floor(me.maxHp / 2));
      foe.cursed = true;
      ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
      ev.push({ t: 'msg', text: `${me.name}削减了自己的体力，向${foe.name}施加了诅咒！` });
      return;
    }
    if (mv.hpCost) {
      const cost = Math.floor((me.maxHp * mv.hpCost) / 100);
      const maxed = mv.stat && Object.entries(mv.stat).every(([k, v]) => v <= 0 || me.stages[k] >= 6);
      if (me.hp <= cost || maxed) return fail();
      me.hp -= cost;
      ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
      ev.push({ t: 'msg', text: `${me.name}削减了自己的体力！` });
    }
    if (mv.heal) {
      if (me.hp >= me.maxHp) {
        ev.push({ t: 'msg', text: `${me.name}的体力已经是满的了！` });
      } else {
        me.hp = Math.min(me.maxHp, me.hp + Math.floor((me.maxHp * mv.heal) / 100));
        ev.push({ t: 'anim', side: s, kind: 'heal' });
        ev.push({ t: 'hp', side: s, hp: me.hp, max: me.maxHp });
        ev.push({ t: 'msg', text: `${me.name}回复了体力！` });
      }
    }
    if (mv.cure) {
      if (me.status) {
        me.status = null;
        me.sleep = 0;
        ev.push({ t: 'status', side: s, status: null });
        ev.push({ t: 'msg', text: `${me.name}的异常状态治好了！` });
      } else if (!mv.heal && !mv.stat) fail();
    }
    if (mv.st) {
      // 电磁波打不到地面属性
      if (mv.type === 'electric' && mv.st[0] === 'par' && foe.types.includes('ground')) ev.push({ t: 'msg', text: `对${foe.name}似乎没有效果……` });
      else this.inflict(os, foe, mv.st[0], ev, false);
    }
    if (mv.stat) {
      if (mv.who === 'self') this.changeStats(s, me, mv.stat, ev);
      else this.changeStats(os, foe, mv.stat, ev);
    }
    if (mv.confuse) this.confuse(os, foe, ev, false);
    if (mv.selfKO) this.selfFaint(s, me, ev);
  }

  inflict(s, m, st, ev, silentFail) {
    const immune =
      (st === 'brn' && m.types.includes('fire')) ||
      (st === 'par' && m.types.includes('electric')) ||
      (st === 'psn' && (m.types.includes('poison') || m.types.includes('steel'))) ||
      (st === 'frz' && m.types.includes('ice'));
    if (m.status || immune) {
      if (!silentFail) ev.push({ t: 'msg', text: `对${m.name}没有效果……` });
      return;
    }
    m.status = st;
    if (st === 'slp') m.sleep = ri(1, 3);
    ev.push({ t: 'status', side: s, status: st });
    const words = { brn: '被灼伤了！', psn: '中毒了！', par: '麻痹了！可能无法行动！', slp: '睡着了！', frz: '被冻住了！' };
    ev.push({ t: 'msg', text: `${m.name}${words[st]}` });
  }

  /** 混乱 2～4 回合：confused 记「还剩几次行动」，最后一次行动时解除 */
  confuse(s, m, ev, silentFail) {
    if (m.hp <= 0) return;
    if (m.confused > 0) {
      if (!silentFail) ev.push({ t: 'msg', text: `${m.name}已经混乱了！` });
      return;
    }
    m.confused = ri(2, 4) + 1;
    ev.push({ t: 'msg', text: `${m.name}混乱了！` });
  }

  plantSeed(s, m, ev, silentFail) {
    if (m.hp <= 0) return;
    if (m.types.includes('grass') || m.seeded) {
      if (!silentFail) ev.push({ t: 'msg', text: m.seeded ? `${m.name}身上已经有寄生种子了！` : `对${m.name}似乎没有效果……` });
      return;
    }
    m.seeded = true;
    ev.push({ t: 'msg', text: `${m.name}被种下了寄生种子！` });
  }

  changeStats(s, m, changes, ev) {
    for (const [k, v] of Object.entries(changes)) {
      const before = m.stages[k];
      m.stages[k] = Math.max(-6, Math.min(6, before + v));
      if (m.stages[k] === before) {
        ev.push({ t: 'msg', text: `${m.name}的${STAT_NAMES[k]}已经无法再${v > 0 ? '提高' : '降低'}了！` });
      } else {
        const word = v >= 6 && m.stages[k] === 6 ? '提高到了最大！' : v >= 2 ? '大幅提高了！' : v > 0 ? '提高了！' : v <= -2 ? '大幅降低了！' : '降低了！';
        ev.push({ t: 'stat', side: s, up: v > 0 });
        ev.push({ t: 'msg', text: `${m.name}的${STAT_NAMES[k]}${word}` });
      }
    }
  }

  /** plain：不算玩家天赋 / 对手加成（混乱打到自己时用） */
  calcDamage(att, def, mv, { crit, eff, side, avg = false, plain = false }) {
    const phys = mv.cat === 'phys';
    let A = this.stat(att, phys ? 'atk' : 'spa');
    let D = this.stat(def, phys ? 'def' : 'spd');
    if (crit) {
      A = Math.max(A, att[phys ? 'atk' : 'spa']);
      D = Math.min(D, def[phys ? 'def' : 'spd']);
    }
    const base = Math.floor(Math.floor((Math.floor((2 * att.lvl) / 5 + 2) * mv.pow * A) / D) / 50) + 2;
    let mod = eff;
    if (att.types.includes(mv.type)) mod *= 1.5;
    if (crit) mod *= 1.5;
    if (att.status === 'brn' && phys) mod *= 0.5;
    if (plain) {
      // 不加成
    } else if (side === 'p') {
      mod *= this.boost;
      const mt = this.mods.dmgType && this.mods.dmgType[mv.type];
      if (mt) mod *= mt;
      const mc = this.mods.dmgCat && this.mods.dmgCat[mv.cat];
      if (mc) mod *= mc;
      mod *= 1 + 0.01 * ((this.attrs.courage || 5) - 5);
    } else if (this.spec.foeBoost) {
      mod *= this.spec.foeBoost;
    }
    mod *= avg ? 0.925 : 0.85 + rand() * 0.15;
    return Math.max(1, Math.floor(base * mod));
  }

  /** 返回 true 表示战斗结束或需要玩家换人 */
  checkFaints(ev) {
    let stop = false;
    const fa = this.fa;
    if (fa.hp <= 0 && !fa._fainted) {
      fa._fainted = true;
      fa.stages = ZERO();
      this.clearVolatile(fa);
      ev.push({ t: 'faint', side: 'f' });
      ev.push({ t: 'msg', text: `${this.isWild() ? '野生的' : '对手的'}${fa.name}倒下了！` });
    }
    const pa = this.pa;
    if (pa.hp <= 0 && !pa._fainted) {
      pa._fainted = true;
      pa.stages = ZERO();
      this.clearVolatile(pa);
      ev.push({ t: 'faint', side: 'p' });
      ev.push({ t: 'msg', text: `${pa.name}倒下了！` });
    }
    if (fa.hp <= 0) {
      const next = this.f.team.findIndex((m) => m.hp > 0);
      if (next < 0 || this.isWild()) {
        if (this.p.team.some((m) => m.hp > 0)) {
          this.finish('win', ev);
        } else {
          this.finish('lose', ev);
        }
        return true;
      }
      const pick = this.bestFoeSwitch() ?? next;
      this.f.active = pick;
      ev.push({ t: 'send', side: 'f' });
      ev.push({ t: 'msg', text: `${this.f.name}派出了${this.fa.name}！` });
      stop = true;
    }
    if (pa.hp <= 0) {
      if (!this.p.team.some((m) => m.hp > 0)) {
        this.finish('lose', ev);
        return true;
      }
      this.needSwitch = true;
      stop = true;
    }
    return stop;
  }

  /** 玩家精灵倒下后选择下一只 */
  forceSwitch(idx) {
    const ev = [];
    if (!this.needSwitch || this.p.team[idx].hp <= 0) return ev;
    this.needSwitch = false;
    this.p.active = idx;
    ev.push({ t: 'send', side: 'p' });
    ev.push({ t: 'msg', text: `拜托了，${this.pa.name}！` });
    return ev;
  }

  finish(result, ev) {
    this.over = true;
    this.result = result;
    const foe = this.spec.foe;
    if (result === 'win' && !this.isWild() && foe.winLine) ev.push({ t: 'msg', text: `${foe.name}：「${foe.winLine}」` });
    if (result === 'lose' && !this.isWild() && foe.loseLine) ev.push({ t: 'msg', text: `${foe.name}：「${foe.loseLine}」` });
    if (result === 'lose') ev.push({ t: 'msg', text: '你的眼前一片漆黑……' });
    ev.push({ t: 'end', result });
  }

  // ───────── AI ─────────
  /** 期望伤害（已乘命中率）；变化招式为 0 */
  expected(att, def, mid) {
    const mv = MOVES[mid];
    if (!mv || mv.cat === 'status' || mv.noop) return 0;
    const eff = effectiveness(mv.type, def.types);
    if (eff === 0) return 0;
    if (mv.ohko) return def.hp * 0.3;
    const acc = mv.acc === 0 ? 1 : mv.acc / 100;
    if (mv.fixed != null) return Math.min(def.hp, this.fixedDamage(att, def, mv)) * acc;
    const side = this.sideOf(att);
    return this.calcDamage(att, def, this.powered(att, mv), { crit: false, eff, side, avg: true }) * acc;
  }

  /** 挥指的期望：当成一个 75 威力、没有本系加成的攻击 */
  metronomeExpected(att, def) {
    const mv = { type: '???', cat: att.atk >= att.spa ? 'phys' : 'spec', pow: 75 };
    return this.calcDamage(att, def, mv, { crit: false, eff: 1, side: this.sideOf(att), avg: true }) * 0.9;
  }

  /** 每回合末自己会掉的血（中毒、灼伤、寄生种子、诅咒） */
  residual(m) {
    let r = 0;
    if (m.status === 'psn') r += m.maxHp / 10;
    if (m.status === 'brn') r += m.maxHp / 16;
    if (m.seeded) r += m.maxHp / 8;
    if (m.cursed) r += m.maxHp / 4;
    return r;
  }

  scoreMoves(me, foe, smart) {
    const mySide = this.sideOf(me);
    const info = {
      hpF: me.hp / me.maxHp,
      foeF: foe.hp / foe.maxHp,
      mates: this.side(mySide).team.filter((m) => m !== me && m.hp > 0).length,
      // 守住 / 挺住刚用过（对手是在回合开始后打分，玩家是在回合开始前，所以多放宽一回合）
      guarded: me.protTurn >= this.turn - 1,
      threat: null,
    };
    return me.moves.map((mid, idx) => {
      const mv = MOVES[mid];
      let sc;
      if (!mv || mv.noop) sc = -5;
      else if (mv.metronome) sc = Math.min(this.metronomeExpected(me, foe), foe.hp * 1.05) * 0.85;
      else if (mv.cat !== 'status') {
        const e = this.expected(me, foe, mid);
        const acc = mv.ohko ? 0.3 : mv.acc === 0 ? 1 : mv.acc / 100;
        sc = Math.min(e, foe.hp * 1.05);
        if (e >= foe.hp) sc += foe.maxHp * 0.6 * acc + (mv.pri > 0 ? 20 : 0);
        if (mv.recoil && info.hpF < 0.3) sc *= 0.7;
        if (mv.selfKO) {
          if (mySide === 'p' && info.mates === 0) sc = -2; // 玩家最后一只自爆 = 直接输
          else if (info.hpF > 0.35) sc *= 0.15; // 体力还多就别自爆
        }
      } else {
        sc = this.statusValue(me, foe, mv, info);
        if (!smart && sc > 0) sc *= 0.6;
      }
      return { idx, sc: sc * (0.85 + rand() * 0.3) };
    });
  }

  /** 变化招式的打分（负数 = 别用） */
  statusValue(me, foe, mv, info) {
    const { hpF, foeF, mates } = info;
    const acc = mv.acc === 0 ? 1 : mv.acc / 100;
    if (mv.transform) return me.transformed ? -3 : foe.maxHp * 3; // 百变怪：先变身
    if (mv.protect) return info.guarded ? -1 : Math.max(0, this.residual(foe) - this.residual(me)) * 1.1;
    if (mv.endure) {
      if (info.guarded) return -1;
      const combo = me.moves.some((k) => MOVES[k] && (MOVES[k].lowHp || MOVES[k].fixed === 'endeavor'));
      if (info.threat == null) info.threat = Math.max(0, ...foe.moves.map((k) => this.expected(foe, me, k)));
      return combo && hpF > 0.3 && info.threat >= me.hp ? foe.maxHp * 0.35 : 0;
    }
    if (mv.rest) {
      if (me.hp >= me.maxHp || me.status === 'slp') return -1;
      if (hpF < 0.35) return (me.maxHp - me.hp) * 0.75;
      return me.status && hpF < 0.6 ? (me.maxHp - me.hp) * 0.4 : 0;
    }
    if (mv.seed) return foe.types.includes('grass') || foe.seeded ? -1 : foe.maxHp * 0.3 * foeF * acc;
    if (mv.yawn) return foe.status ? -1 : foe.maxHp * 0.25 * foeF;
    if (mv.focus) return me.focus ? -1 : hpF > 0.7 ? foe.maxHp * 0.12 : 0;
    if (mv.haze) {
      const pos = (m) => Object.values(m.stages).reduce((a, v) => a + Math.max(0, v), 0);
      const neg = (m) => Object.values(m.stages).reduce((a, v) => a + Math.max(0, -v), 0);
      const v = pos(foe) + neg(me) - pos(me) - neg(foe);
      return v > 0 ? foe.maxHp * 0.1 * v : -1;
    }
    if (mv.curse && me.types.includes('ghost')) return foe.cursed || hpF <= 0.55 ? -1 : foe.maxHp * 0.3 * foeF;
    if (mv.hpCost && hpF * 100 <= mv.hpCost + 25) return -1;
    if (mv.selfKO) return hpF < 0.25 && mates > 0 ? foe.maxHp * 0.3 : -1; // 临别礼物
    let sc = 0;
    if (mv.heal) sc += hpF < 0.45 ? (me.maxHp * Math.min(mv.heal, 100 - hpF * 100)) / 100 : 0;
    if (mv.cure) sc += me.status ? foe.maxHp * 0.25 : mv.heal || mv.stat ? 0 : -1;
    if (mv.st) {
      const st = mv.st[0];
      const immune =
        (st === 'brn' && foe.types.includes('fire')) ||
        (st === 'par' && (foe.types.includes('electric') || (mv.type === 'electric' && foe.types.includes('ground')))) ||
        (st === 'psn' && (foe.types.includes('poison') || foe.types.includes('steel'))) ||
        (st === 'frz' && foe.types.includes('ice'));
      sc += foe.status || immune ? 0 : foe.maxHp * (st === 'slp' ? 0.38 : 0.28) * acc;
    }
    const stat = mv.curse ? CURSE_STAT : mv.stat;
    if (stat) {
      if (mv.who === 'self' || mv.curse) {
        const room = Object.keys(stat).filter((k) => stat[k] > 0 && me.stages[k] < 2);
        sc += hpF > 0.6 ? foe.maxHp * 0.22 * room.length : 0;
      } else {
        const ch = Object.entries(stat);
        // 抬高对手能力的（虚张声势、吹捧）本身没好处；对手已经被降得很低了也不必再降
        if (!ch.some(([, v]) => v > 0) && !ch.every(([k]) => foe.stages[k] <= -2)) sc += foe.maxHp * 0.12;
      }
    }
    if (mv.confuse) sc += foe.confused > 0 ? -1 : foe.maxHp * (mv.stat ? 0.12 : 0.22) * acc;
    return sc;
  }

  chooseMove(me, foe, level) {
    if (level === 'random') {
      const ti = me.moves.findIndex((m) => MOVES[m] && MOVES[m].transform);
      if (ti >= 0 && !me.transformed) return { type: 'move', idx: ti };
      const ok = me.moves
        .map((m, i) => i)
        .filter((i) => {
          const mv = MOVES[me.moves[i]];
          return mv && !mv.noop && !(mv.transform && me.transformed) && !(mv.selfKO && me.hp > me.maxHp * 0.3);
        });
      const dm = ok.filter((i) => MOVES[me.moves[i]].cat !== 'status' || chance(0.3));
      const list = dm.length ? dm : ok.length ? ok : me.moves.map((m, i) => i);
      return { type: 'move', idx: list[Math.floor(rand() * list.length)] };
    }
    const scores = this.scoreMoves(me, foe, level === 'smart');
    if (level === 'basic' && chance(0.25)) {
      const ok = scores.filter((x) => x.sc > -0.5);
      const from = ok.length ? ok : scores;
      return { type: 'move', idx: from[Math.floor(rand() * from.length)].idx };
    }
    scores.sort((a, b) => b.sc - a.sc);
    return { type: 'move', idx: scores[0].idx };
  }

  bestFoeSwitch() {
    const pa = this.pa;
    let best = null;
    let bestSc = -1;
    this.f.team.forEach((m, i) => {
      if (m.hp <= 0) return;
      const off = Math.max(0, ...m.moves.map((mid) => this.expected(m, pa, mid)));
      const def = Math.max(0, ...pa.moves.map((mid) => this.expected(pa, m, mid)));
      const sc = off - def * 0.6 + rand() * 5;
      if (sc > bestSc) {
        bestSc = sc;
        best = i;
      }
    });
    return this.f.ai === 'random' ? null : best;
  }

  foeAction() {
    const f = this.f;
    const me = this.fa;
    const pa = this.pa;
    if (f.ai === 'smart' || f.ai === 'boss') {
      // 回血
      if (me.hp > 0 && me.hp < me.maxHp * 0.28 && !me.potionUsed) {
        const potion = ['superpotion', 'potion'].find((k) => f.items[k] > 0);
        if (potion && chance(0.75)) {
          me.potionUsed = true;
          return { type: 'item', id: potion };
        }
      }
      // 打不过就换人
      if (this.turn - f.lastSwitch > 2 && me.hp > me.maxHp * 0.4) {
        const myBest = Math.max(0, ...me.moves.map((mid) => this.expected(me, pa, mid)));
        const theirBest = Math.max(0, ...pa.moves.map((mid) => this.expected(pa, me, mid)));
        if (theirBest >= me.hp * 0.8 && myBest < pa.hp * 0.35) {
          const alt = this.bestFoeSwitch();
          if (alt != null && alt !== f.active && chance(0.6)) return { type: 'switch', idx: alt };
        }
      }
    }
    const level = this.kind === 'legend' ? 'basic' : this.isWild() ? 'random' : f.ai === 'boss' ? 'smart' : f.ai;
    return this.chooseMove(me, pa, level);
  }

  /** 自动战斗：替玩家选择行动 */
  autoAction() {
    if (this.needSwitch) {
      return { type: 'forceSwitch', idx: this.bestPlayerSwitch() };
    }
    return this.chooseMove(this.pa, this.fa, 'smart');
  }

  bestPlayerSwitch() {
    const fa = this.fa;
    let best = -1;
    let bestSc = -Infinity;
    this.p.team.forEach((m, i) => {
      if (m.hp <= 0) return;
      const off = Math.max(0, ...m.moves.map((mid) => this.expected(m, fa, mid)));
      const def = Math.max(0, ...fa.moves.map((mid) => this.expected(fa, m, mid)));
      const sc = off - def * 0.5 + m.hp * 0.1;
      if (sc > bestSc) {
        bestSc = sc;
        best = i;
      }
    });
    return best;
  }

  /** 直接打完（跳过战斗用）。招式统计照样记进 this.usage。 */
  simulate(maxTurns = 200) {
    const all = [];
    let guard = 0;
    while (!this.over && guard++ < maxTurns) {
      if (this.needSwitch) {
        all.push(...this.forceSwitch(this.bestPlayerSwitch()));
        continue;
      }
      all.push(...this.act(this.chooseMove(this.pa, this.fa, 'smart')));
    }
    if (!this.over) {
      this.over = true;
      this.result = 'lose';
    }
    return all;
  }
}
