// 战斗引擎（纯逻辑，不碰界面）
// 用法：const b = new Battle(spec, playerSetup); b.start() → 事件数组；b.act(action) → 事件数组
// 事件：{t:'msg',text} {t:'hp',side,hp,max} {t:'send',side} {t:'faint',side} {t:'anim',side,kind,type}
//       {t:'status',side,status} {t:'ball',shakes,ok} {t:'stat',side} {t:'end',result}
import { SPECIES } from '../data/species.js';
import { MOVES, STATUS_NAMES, STAT_NAMES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { effectiveness } from '../data/types.js';
import { calcStats, autoMoves } from './monster.js';
import { rand, chance, ri } from './rng.js';

const STAGE = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));
const CATCH_BASE = { 1: 1.0, 2: 0.8, 3: 0.6, 4: 0.42, 5: 0.22 };

export function makeBM(sp, lvl, tier, extra = {}) {
  const s = SPECIES[sp];
  const st = calcStats(sp, lvl);
  const mul = extra.mul || 1;
  if (mul !== 1) for (const k of Object.keys(st)) st[k] = Math.round(st[k] * mul);
  return {
    ref: extra.ref || null,
    sp,
    name: s.name,
    types: s.types,
    lvl,
    maxHp: st.hp,
    hp: extra.hpFrac != null ? Math.max(0, Math.round(st.hp * extra.hpFrac)) : st.hp,
    atk: st.atk, def: st.def, spa: st.spa, spd: st.spd, spe: st.spe,
    stages: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    status: extra.status || null,
    sleep: extra.status === 'slp' ? ri(1, 2) : 0,
    moves: extra.moves || autoMoves(sp, tier),
    shiny: !!extra.shiny,
    bond: extra.bond || 0,
    endured: false,
    rarity: s.rarity,
    potionUsed: false,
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
  }

  get pa() { return this.p.team[this.p.active]; }
  get fa() { return this.f.team[this.f.active]; }
  side(s) { return s === 'p' ? this.p : this.f; }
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
      const pa = MOVES[this.side(a[0]).team[this.side(a[0]).active].moves[a[1].idx]]?.pri || 0;
      const pb = MOVES[this.side(b[0]).team[this.side(b[0]).active].moves[b[1].idx]]?.pri || 0;
      if (pa !== pb) return pb - pa;
      const sa = this.speed(this.side(a[0]).team[this.side(a[0]).active]);
      const sb = this.speed(this.side(b[0]).team[this.side(b[0]).active]);
      if (sa !== sb) return sb - sa;
      return rand() < 0.5 ? -1 : 1;
    });
    for (const [s, a] of movers) {
      const me = this.side(s).team[this.side(s).active];
      if (me.hp <= 0) continue;
      this.useMove(s, me.moves[a.idx], ev);
      if (this.checkFaints(ev)) return ev;
    }

    // 回合结束：灼伤 / 中毒
    for (const s of ['p', 'f']) {
      const m = this.side(s).team[this.side(s).active];
      if (m.hp <= 0) continue;
      if (m.status === 'brn' || m.status === 'psn') {
        const d = Math.max(1, Math.floor(m.maxHp / (m.status === 'brn' ? 16 : 10)));
        m.hp = Math.max(0, m.hp - d);
        ev.push({ t: 'msg', text: `${m.name}受到了${STATUS_NAMES[m.status]}的伤害！` });
        ev.push({ t: 'hp', side: s, hp: m.hp, max: m.maxHp });
      }
    }
    this.checkFaints(ev);
    return ev;
  }

  speed(m) {
    return m.spe * STAGE(m.stages.spe) * (m.status === 'par' ? 0.5 : 1);
  }

  stat(m, k) {
    return m[k] * STAGE(m.stages[k]);
  }

  doAction(s, a, ev) {
    const side = this.side(s);
    if (a.type === 'switch') {
      const old = side.team[side.active];
      old.stages = { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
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

  useMove(s, mid, ev) {
    const me = this.side(s).team[this.side(s).active];
    const os = s === 'p' ? 'f' : 'p';
    const foe = this.side(os).team[this.side(os).active];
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
    if (me.status === 'par' && chance(0.25)) {
      ev.push({ t: 'msg', text: `${me.name}身体麻痹，无法行动！` });
      return;
    }

    ev.push({ t: 'msg', text: `${me.name}使用了${mv.name}！` });
    ev.push({ t: 'anim', side: s, kind: 'attack', type: mv.type, key: mid });

    const targetSelf = mv.cat === 'status' && (mv.who === 'self' || mv.heal);
    if (!targetSelf && mv.acc > 0 && rand() * 100 >= mv.acc) {
      ev.push({ t: 'msg', text: '但是没有命中！' });
      return;
    }

    if (mv.cat === 'status') {
      this.applyStatusMove(s, me, foe, mv, ev);
      return;
    }

    const eff = effectiveness(mv.type, foe.types);
    if (eff === 0) {
      ev.push({ t: 'msg', text: `对${foe.name}似乎没有效果……` });
      return;
    }
    const critRate = (mv.crit ? 0.125 : 0.0625) + (s === 'p' ? 0.005 * ((this.attrs.luck || 5) - 5) : 0);
    const crit = rand() < critRate;
    let dmg = this.calcDamage(me, foe, mv, { crit, eff, side: s });

    // 羁绊：硬撑
    if (os === 'p' && dmg >= foe.hp && foe.hp === foe.maxHp && foe.bond >= 80 && !foe.endured && chance(0.2)) {
      dmg = foe.hp - 1;
      foe.endured = 'pending';
    }
    foe.hp = Math.max(0, foe.hp - dmg);
    ev.push({ t: 'anim', side: os, kind: 'hit', eff });
    ev.push({ t: 'hp', side: os, hp: foe.hp, max: foe.maxHp });
    if (crit) ev.push({ t: 'msg', text: '会心一击！' });
    if (eff > 1) ev.push({ t: 'msg', text: '效果绝佳！' });
    else if (eff < 1) ev.push({ t: 'msg', text: '效果不太好……' });
    if (foe.endured === 'pending') {
      foe.endured = true;
      ev.push({ t: 'msg', text: `为了不让训练家伤心，${foe.name}硬撑了下来！` });
    }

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
  }

  applyStatusMove(s, me, foe, mv, ev) {
    const os = s === 'p' ? 'f' : 'p';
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
    if (mv.st) this.inflict(os, foe, mv.st[0], ev, false);
    if (mv.stat) {
      if (mv.who === 'self') this.changeStats(s, me, mv.stat, ev);
      else this.changeStats(os, foe, mv.stat, ev);
    }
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

  changeStats(s, m, changes, ev) {
    for (const [k, v] of Object.entries(changes)) {
      const before = m.stages[k];
      m.stages[k] = Math.max(-6, Math.min(6, before + v));
      if (m.stages[k] === before) {
        ev.push({ t: 'msg', text: `${m.name}的${STAT_NAMES[k]}已经无法再${v > 0 ? '提高' : '降低'}了！` });
      } else {
        const word = v >= 2 ? '大幅提高了！' : v > 0 ? '提高了！' : v <= -2 ? '大幅降低了！' : '降低了！';
        ev.push({ t: 'stat', side: s, up: v > 0 });
        ev.push({ t: 'msg', text: `${m.name}的${STAT_NAMES[k]}${word}` });
      }
    }
  }

  calcDamage(att, def, mv, { crit, eff, side, avg = false }) {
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
    if (side === 'p') {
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
      ev.push({ t: 'faint', side: 'f' });
      ev.push({ t: 'msg', text: `${this.isWild() ? '野生的' : '对手的'}${fa.name}倒下了！` });
    }
    const pa = this.pa;
    if (pa.hp <= 0 && !pa._fainted) {
      pa._fainted = true;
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
  expected(att, def, mid) {
    const mv = MOVES[mid];
    if (!mv || mv.cat === 'status') return 0;
    const eff = effectiveness(mv.type, def.types);
    if (eff === 0) return 0;
    const side = this.p.team.includes(att) ? 'p' : 'f';
    const d = this.calcDamage(att, def, mv, { crit: false, eff, side, avg: true });
    return d * (mv.acc === 0 ? 1 : mv.acc / 100);
  }

  scoreMoves(me, foe, smart) {
    return me.moves.map((mid, idx) => {
      const mv = MOVES[mid];
      let sc;
      if (mv.cat !== 'status') {
        const e = this.expected(me, foe, mid);
        sc = Math.min(e, foe.hp * 1.05);
        if (e >= foe.hp) sc += foe.maxHp * 0.6 * (mv.acc === 0 ? 1 : mv.acc / 100) + (mv.pri ? 20 : 0);
        if (mv.recoil && me.hp < me.maxHp * 0.3) sc *= 0.7;
      } else {
        sc = 0;
        const hpF = me.hp / me.maxHp;
        if (mv.heal) sc = hpF < 0.45 ? me.maxHp * 0.5 : 0;
        if (mv.st) {
          const immune =
            (mv.st[0] === 'brn' && foe.types.includes('fire')) ||
            (mv.st[0] === 'par' && (foe.types.includes('electric') || foe.types.includes('ground'))) ||
            (mv.st[0] === 'psn' && (foe.types.includes('poison') || foe.types.includes('steel')));
          sc = foe.status || immune ? 0 : foe.maxHp * (mv.st[0] === 'slp' ? 0.38 : 0.28) * (mv.acc / 100);
        }
        if (mv.stat) {
          const vals = Object.values(mv.stat);
          const stage = mv.who === 'self' ? Math.max(...Object.keys(mv.stat).map((k) => me.stages[k])) : 0;
          sc = hpF > 0.6 && stage < 2 ? foe.maxHp * 0.22 * vals.length : 0;
          if (mv.who === 'foe') sc = foe.maxHp * 0.12;
        }
        if (!smart) sc *= 0.6;
      }
      return { idx, sc: sc * (0.85 + rand() * 0.3) };
    });
  }

  chooseMove(me, foe, level) {
    if (level === 'random') {
      const dm = me.moves.map((m, i) => i).filter((i) => MOVES[me.moves[i]].cat !== 'status' || chance(0.3));
      return { type: 'move', idx: dm.length ? dm[Math.floor(rand() * dm.length)] : 0 };
    }
    const scores = this.scoreMoves(me, foe, level === 'smart');
    if (level === 'basic' && chance(0.25)) {
      return { type: 'move', idx: scores[Math.floor(rand() * scores.length)].idx };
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

  /** 直接打完（跳过战斗用）。野生战斗时会在对手残血时扔球。 */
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
