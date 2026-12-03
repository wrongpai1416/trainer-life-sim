// 进化：不再「拿到徽章全队一起进化」，而是在旅途中一只一只地发生
// ─────────────────────────────────────────────
// 什么时候会进化：徽章数够了的宝可梦算「准备好了」（每只在 species.js 的 evo.at 里写）。
// 之后每走一步都有几率触发这张卡（刚打赢一场对战时几率更高），等得越久越容易触发，
// 最多等 3 步就一定会发光。触发逻辑在 core/game.js 的 maybeEvolve()。
// 玩家可以「按住B键」取消，取消后过几步会再问；取消两次以后可以选「以后都别进化了」，
// 之后在队伍页可以重新打开。分支进化（伊布这类）会让玩家选变成哪个。
// ─────────────────────────────────────────────
import { SPECIES } from '../species.js';
import { evoList, formForTier, usableMoves } from '../../core/monster.js';
import { MOVES } from '../moves.js';

const GLOW = [
  '半夜你被一道白光照醒。光是从{m}身上发出来的，越来越亮。',
  '{m}吃完午饭，打了个嗝，然后开始发光。',
  '过桥的时候，{m}突然停下，全身越来越亮。路边有人掏出了手机。',
  '{m}盯着水坑里自己的倒影看了很久，然后开始发光。',
  '你正在系鞋带，{m}在旁边「啪」地亮了起来，亮得你看不见鞋带。',
  '{m}在宝可梦中心的沙发上睡午觉，睡着睡着，沙发被照亮了。护士小姐默默拉上了窗帘。',
  '一阵风吹过来，{m}打了个喷嚏。喷嚏打完，它开始发光了。',
  '{m}一直在练一个动作，练到第一百遍的时候，它的身体亮了。',
];
const GLOW_BATTLE = [
  '战斗刚结束，{m}还没喘匀气，身体就开始发白光。',
  '对手的宝可梦被收回球里的那一刻，{m}全身亮了起来。',
  '{m}站在场地中间没有动。光从它脚下往上爬，越来越亮。',
];
const GLOW_TYPE = {
  fire: '{m}身上的火突然变成了白色，烤得你往后退了两步。',
  water: '{m}身上的水珠一颗一颗亮了起来，像挂满了小灯泡。',
  grass: '{m}头上的叶子哗啦啦地长，长到一半，整只都亮了。',
  electric: '{m}身上噼啪作响，你的头发全竖了起来。然后它开始发光。',
  ghost: '{m}变得透明，又变得很亮。你分不清它是在进化还是在搬家。',
  bug: '{m}吐丝把自己裹了一圈，裹完以后，茧开始发光。',
};
const DONE = [
  '光散了，站在那里的是一只{to}。\n路边有人鼓掌，有人小声说：「还是之前可爱。」',
  '光散了。{to}低头看了看自己的新身体，又抬头看你，好像在问「怎么样」。',
  '光一下子收了回去。原地是一只{to}，体重明显变了，你的背包带断了一根。',
  '光散了，是{to}。它试着用以前的方式钻进你怀里，没钻进去。',
  '光灭了，{to}站在那里。它打了个嗝，和进化前的嗝一模一样。',
];
const CANCEL = [
  '你按住了B键。光「噗」地灭了。\n{m}愣了两秒，接着往前走。拿手机的人把手机收了回去。',
  '你按住了B键。光闪了两下，灭了。{m}回头看了你一眼，看不出是松了口气还是有点失望。',
  '你按住了B键，按得指头发白。光灭了，{m}还是原来的样子。它蹭了蹭你的腿。',
];

function readyTarget(ctx, mon) {
  const shift = ctx.run.mods.evoShift || 0;
  const target = formForTier(mon.sp, ctx.run.badges, { shift });
  return target !== mon.sp;
}

/** 这一次可以进化成哪些（只往下走一级）。有分支时最多给 3 个 */
function nextForms(ctx, mon) {
  const list = evoList(SPECIES[mon.sp]).filter((e) => SPECIES[e.to]);
  if (list.length <= 3) return list.map((e) => e.to);
  return ctx.shuffle(list.map((e) => e.to)).slice(0, 3);
}

function find(ctx) {
  const uid = ctx.data.uid;
  return ctx.alive.find((m) => m.uid === uid) || null;
}

function newMovesText(ctx, from, to) {
  const t = ctx.run.badges;
  const before = new Set(usableMoves(from, t));
  const fresh = usableMoves(to, t).filter((m) => !before.has(m) && MOVES[m]);
  if (!fresh.length) return '';
  return `\n它学会了${fresh.slice(0, 2).map((m) => `「${MOVES[m].name}」`).join('、')}。`;
}

function evolveTo(ctx, mon, to, lines = DONE) {
  const r = ctx.evolveNext(mon, to);
  if (!r) return { icon: 'sparkle', title: '光灭了', text: '光闪了两下，灭了。它还是原来的样子，好像只是打了个嗝。' };
  ctx.vars.to = ctx.nm(r.to);
  return {
    kind: 'evolve',
    icon: 'sparkle',
    tone: SPECIES[r.to].types[0],
    title: `${SPECIES[r.from].name}进化成了${SPECIES[r.to].name}！`,
    text: ctx.pick(lines) + newMovesText(ctx, r.from, r.to),
  };
}

export const EVOLUTION_EVENTS = [
  {
    id: 'evo_moment',
    type: 'beat',
    run(ctx) {
      // 正常由 game.js 的 maybeEvolve() 传入 uid；没有传的时候（测试脚本直接调用）就找一只准备好的
      let mon = find(ctx);
      if (!mon) {
        mon = ctx.alive.find((m) => readyTarget(ctx, m)) || null;
        if (mon) ctx.data.uid = mon.uid;
      }
      if (!mon || !readyTarget(ctx, mon)) return null;
      ctx.vars.m = ctx.mn(mon);
      const type = SPECIES[mon.sp].types[0];
      const flavor = ctx.data.why === 'battle' ? ctx.pick(GLOW_BATTLE) : GLOW_TYPE[type] && ctx.chance(0.5) ? GLOW_TYPE[type] : ctx.pick(GLOW);
      const forms = nextForms(ctx, mon);
      ctx.data.forms = forms;
      const cancels = mon.evoCancels || 0;
      const choices =
        forms.length > 1
          ? [...forms.map((to, i) => ({ key: `f${i}`, label: `变成${SPECIES[to].name}` })), { key: 'b', label: '按住B键' }]
          : [
              { key: 'go', label: '让它进化' },
              { key: 'b', label: '按住B键' },
              cancels >= 2 ? { key: 'never', label: '以后都别进化了' } : { key: 'find', label: '找一找B键在哪' },
            ];
      return {
        kind: 'evolve',
        icon: 'sparkle',
        tone: type,
        title: ctx.pick(['咦？{m}的样子……', '{m}在发光', '{m}好像要进化了']),
        text: forms.length > 1 ? `${flavor}\n光里的轮廓一直在变，好像还没决定要变成什么。` : flavor,
        choices,
      };
    },
    on: {
      go(ctx) {
        const mon = find(ctx);
        return mon ? evolveTo(ctx, mon, ctx.data.forms && ctx.data.forms[0]) : null;
      },
      f0(ctx) {
        const mon = find(ctx);
        return mon ? evolveTo(ctx, mon, ctx.data.forms[0]) : null;
      },
      f1(ctx) {
        const mon = find(ctx);
        return mon ? evolveTo(ctx, mon, ctx.data.forms[1]) : null;
      },
      f2(ctx) {
        const mon = find(ctx);
        return mon ? evolveTo(ctx, mon, ctx.data.forms[2]) : null;
      },
      find(ctx) {
        const mon = find(ctx);
        if (!mon) return null;
        return evolveTo(ctx, mon, ctx.data.forms && ctx.data.forms[0], [
          '你摸遍了全身也没摸到B键。等你抬起头，它已经是一只{to}了。\n围观的人散了。有个小孩在问他妈妈，B键是什么。',
        ]);
      },
      b(ctx) {
        const mon = find(ctx);
        if (!mon) return null;
        ctx.vars.m = ctx.mn(mon);
        ctx.run.stats.evoCancel = (ctx.run.stats.evoCancel || 0) + 1;
        mon.evoCancels = (mon.evoCancels || 0) + 1;
        mon.evoWait = 0;
        mon.evoPause = ctx.run.stats.events + 4;
        ctx.bond(mon, 3);
        return { icon: 'lock', title: '进化取消了', text: ctx.pick(CANCEL) };
      },
      never(ctx) {
        const mon = find(ctx);
        if (!mon) return null;
        ctx.vars.m = ctx.mn(mon);
        ctx.run.stats.evoCancel = (ctx.run.stats.evoCancel || 0) + 1;
        mon.noEvo = true;
        mon.evoWait = 0;
        ctx.bond(mon, 5);
        return {
          icon: 'lock',
          title: '那就一直这样吧',
          text: '你对{m}说：「不用变了，这样就挺好。」\n它好像听懂了，光再也没亮过。（想让它进化，可以在队伍里重新打开。）',
        };
      },
    },
  },
];
