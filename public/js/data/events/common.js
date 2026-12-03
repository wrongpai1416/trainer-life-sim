// 事件共用的工具：野外遭遇、扔球、商店、路边训练家、随机道具
// story.js / travel.js / wild.js / regional.js / memes.js 都在用，导出的名字和参数不要改。
import { ITEMS } from '../items.js';
import { SPECIES, SPECIES_LIST } from '../species.js';
import { TRAINERS } from '../trainers.js';

/** 扔球成功率的提示，显示在选项的括号里 */
export function catchHint(p) {
  return p >= 0.7 ? '稳了' : p >= 0.45 ? '有戏' : p >= 0.25 ? '看运气' : '够呛';
}

// ───────────── 野外遭遇 ─────────────
const JOIN_TITLES = ['收服了{w}！', '{w}进球了', '{w}入队了', '新队员：{w}', '{w}，就决定是你了'];
const JOIN_TEXTS = [
  '球晃了一下、两下、三下，「咔哒」。你等了五秒才去捡，怕它是装的。',
  '「咔哒」。图鉴自动填好了一页，连身高体重都有。你不知道它是什么时候量的。',
  '球合上的那一刻，你下意识摆了个姿势。周围没有人，你还是摆完了。',
  '球在地上滚了半圈，停了。到现在也没人能解释，它是怎么装进这么小的球里的。',
  '晃一下，晃两下，晃三下。你跟着憋了三口气。',
];
const FAIL_TITLES = ['{w}从球里蹦出来了', '{w}跑了', '就差一点', '{w}不吃这一套'];
const FAIL_TEXTS = [
  '球晃了三下，最后一下停住了，然后开了。这是精灵球最狠的一种失败。',
  '球砸中了它的脑袋，弹回来砸中了你的脑袋。{w}趁乱跑了。',
  '{w}从球里出来，拍了拍身上的灰，走了。球滚进了草丛，你没找到。',
  '球扔偏了，落在它脚边。{w}低头看了看，绕开走了。',
];
const LEAVE_TITLES = ['不打扰{w}了', '放过了{w}', '和{w}各走各的'];
const LEAVE_TEXTS = [
  '你往后退了三步。{w}也往后退了三步。你们就这样分开了。',
  '你假装在看风景。{w}也假装在看风景。',
  '你没扔球。图鉴替你记下了它的样子，算是见过了。',
  '你绕路走了。{w}好像没意识到自己刚刚被放过了。',
];
const FIGHT_TEXTS = [
  '先打到它只剩一口气，再扔球。攻略上都是这么写的。',
  '「上吧！」你喊得很大声。不喊的话，好像不算开始。',
  '{lead}冲了上去，你在后面翻精灵球。',
];

export function wildChoices(ctx, extra = []) {
  const sp = ctx.data.sp;
  const ball = ctx.bestBall();
  const lead = ctx.lead();
  const list = [];
  if (ball) list.push({ key: 'w_throw', label: `扔${ITEMS[ball].name}（${catchHint(ctx.catchP(sp, ball))}）` });
  else list.push({ key: 'w_throw', label: '扔精灵球', disabled: true, note: '包里一个球都没有了' });
  if (lead) list.push({ key: 'w_fight', label: `让${ctx.mn(lead)}先打虚它`, tag: '战斗' });
  if (ctx.has('berry')) list.push({ key: 'w_feed', label: '喂它一颗橙橙果' });
  list.push(...extra);
  list.push({ key: 'w_leave', label: ctx.pick(['不打扰它', '假装没看见', '绕路走']) });
  return list;
}

function setW(ctx) {
  const { sp, shiny } = ctx.data;
  ctx.vars.w = SPECIES[sp] ? `【${shiny ? '闪光' : ''}${SPECIES[sp].name}】` : '它';
}

/** 一球入魂：这次遭遇里扔出的第一个球就收服了稀有度 ≥ 3 的宝可梦 */
function checkOneBall(ctx, sp, thrown) {
  const s = SPECIES[sp];
  if (thrown === 1 && s && s.rarity >= 3) {
    ctx.achieve('one_ball');
    return true;
  }
  return false;
}

/**
 * 不进战斗、直接扔一个球（用背包里最好的球）。会记下这次遭遇扔了几个球，并判定「一球入魂」。
 * opts.mult：成功率倍数（偷袭、闭眼扔之类）；opts.sure：不判定，必定收服；opts.bond：入队羁绊
 * 返回 { ok, r（addMon 的结果）, ball（扔掉的球）, one（是否一球入魂）, noBall }
 */
export function throwBall(ctx, { mult = 1, sure = false, bond } = {}) {
  const ball = ctx.bestBall();
  if (!ball) return { ok: false, noBall: true };
  ctx.take(ball);
  ctx.data.balls = (ctx.data.balls || 0) + 1;
  const p = Math.min(0.95, ctx.catchP(ctx.data.sp, ball) * mult);
  if (!sure && !ctx.chance(p)) return { ok: false, ball };
  const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, ...(bond != null ? { bond } : {}) });
  const one = checkOneBall(ctx, ctx.data.sp, ctx.data.balls);
  return { ok: true, r, ball, one };
}

function joinCard(ctx, r, extraText = '', one = false) {
  // {w} 用真正进球的那只（别的文件开的战斗不一定设了 ctx.data.sp）
  if (r && r.mon && SPECIES[r.mon.sp]) ctx.vars.w = `【${r.mon.shiny ? '闪光' : ''}${SPECIES[r.mon.sp].name}】`;
  else setW(ctx);
  return {
    icon: r.mon.shiny ? 'sparkle' : 'ball',
    title: one ? '一个球就收服了{w}' : ctx.pick(JOIN_TITLES),
    text: `${extraText || ctx.pick(JOIN_TEXTS)}${r.text ? '\n' + r.text : ''}`,
  };
}

export const wildOn = {
  w_throw(ctx) {
    setW(ctx);
    const res = throwBall(ctx);
    if (res.noBall) return { title: '没有精灵球了', text: '你把背包翻了个底朝天，一个球都没有。{w}看你翻了半天，走了。' };
    if (res.ok) return joinCard(ctx, res.r, '', res.one);
    return { title: ctx.pick(FAIL_TITLES), text: ctx.pick(FAIL_TEXTS) };
  },
  w_fight(ctx) {
    setW(ctx);
    ctx.wildBattle(ctx.data.sp, { shiny: ctx.data.shiny, lvlOffset: ctx.data.lvlOffset ?? -2 });
    return { title: ctx.pick(['和{w}打起来了', '打虚它再说']), text: ctx.pick(FIGHT_TEXTS) };
  },
  w_feed(ctx) {
    setW(ctx);
    ctx.take('berry');
    const p = 0.3 + (ctx.attr('charm') - 5) * 0.05 + (ctx.tflag('whisperer') ? 0.25 : 0);
    if (ctx.chance(p)) {
      const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 35 });
      return joinCard(ctx, r, '{w}小心翼翼地叼走了橙橙果，吃完没走，在你脚边坐下了。你一个球都没扔，它自己跟上来了。');
    }
    return { title: '{w}吃完就走了', text: ctx.pick(['{w}一口吞下橙橙果，打了个嗝，头也不回地走了。', '{w}叼着橙橙果跑到远处，一边吃一边盯着你，防止你要回去。吃完就没影了。']) };
  },
  w_leave(ctx) {
    setW(ctx);
    return { title: ctx.pick(LEAVE_TITLES), text: ctx.pick(LEAVE_TEXTS) };
  },
  wild_win(ctx) {
    setW(ctx);
    return { title: ctx.pick(['{w}被打跑了', '下手重了']), text: ctx.pick(['{w}晕了过去，醒来以后头也不回地跑了。要打虚，不是打晕。', '{w}倒下了。等你翻出精灵球，它已经爬起来跑没影了。']) };
  },
  wild_lose(ctx) {
    setW(ctx);
    return { title: '被野生的{w}打趴了', text: `你抱着队伍一路跑回宝可梦中心。护士小姐问：「训练家打的？」你说是野生的。她没再问。${ctx.lostMoney ? `\n路上掉了 ${ctx.lostMoney} 金币。` : ''}` };
  },
  wild_run(ctx) {
    setW(ctx);
    return { title: '从{w}面前跑了', text: ctx.pick(['你抱起{lead}就跑，跑出去两百米才发现它根本没追。', '逃跑成功。{w}站在原地，好像还没反应过来自己赢了。']) };
  },
  wild_caught(ctx) {
    setW(ctx);
    // 这次遭遇一共扔了几个球 = 战斗前直接扔的 + 战斗里扔的（battle.js 的 ballsThrown）
    const bt = ctx.battle_ && Number.isFinite(ctx.battle_.ballsThrown) ? ctx.battle_.ballsThrown : 0;
    const n = (ctx.data.balls || 0) + bt;
    const sp = ctx.caught && ctx.caught.mon ? ctx.caught.mon.sp : ctx.data.sp;
    const one = bt > 0 && checkOneBall(ctx, sp, n);
    const text = n === 1
      ? '打到只剩一丝血，一个球拿下。和攻略写的一模一样。'
      : n >= 4
        ? `扔到第 ${n} 个球，{w}终于不动了。你的背包轻了一截。`
        : ctx.pick(['{w}在球里晃了很久。最后一下停住的时候，你和{lead}同时松了口气。', '{w}在球里挣扎了两轮。第二轮它好像累了。']);
    return joinCard(ctx, ctx.caught, text, one);
  },
};

/**
 * 生成一个野生遭遇事件
 * opts: { id, weight, when, minCh, maxCh, region, wild(ctx) → wild()的参数 或 species(ctx) → 宝可梦编号, intro: [[标题, 正文], ...] 或 (ctx) => [标题, 正文], extra(ctx) → 额外选项, on }
 */
export function wildEvent(opts) {
  return {
    type: 'travel',
    repeat: true,
    group: 'wild',
    weight: 10,
    ...opts,
    run(ctx) {
      const sp = opts.species ? opts.species(ctx) : ctx.wild(opts.wild ? opts.wild(ctx) : {});
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll() || (opts.shiny && opts.shiny(ctx));
      if (opts.lvlOffset != null) ctx.data.lvlOffset = opts.lvlOffset;
      setW(ctx);
      const [title, text] = typeof opts.intro === 'function' ? opts.intro(ctx) : ctx.pick(opts.intro);
      const shinyNote = ctx.data.shiny ? '\n等等，它的颜色和图鉴上不一样。是闪光的！' : '';
      return { title, text: text + shinyNote, choices: wildChoices(ctx, opts.extra ? opts.extra(ctx) : []) };
    },
    on: { ...wildOn, ...(opts.on || {}) },
  };
}

// ───────────── 随机道具 ─────────────
export function randomItem(ctx) {
  const t = ctx.tier;
  const finder = ctx.tflag('finder');
  const table = [
    ['potion', 10], ['berry', 10], ['ball', 9], ['fullheal', 4],
    ['greatball', t >= 2 ? 6 : 0], ['superpotion', t >= 3 ? 5 : 1], ['revive', t >= 2 ? 3 : 0],
    ['ultraball', t >= 4 ? 3 : 0], ['nugget', finder ? 3 : 1.2], ['candy', finder ? 2 : 0.8],
    ['firestone', 0.6], ['waterstone', 0.6], ['thunderstone', 0.6],
    ['masterball', 0.03 * Math.max(1, ctx.attr('luck') - 4)],
  ];
  return ctx.weighted(table, (x) => x[1])[0];
}

// ───────────── 商店 ─────────────
// quips：买完以后随机一句店里发生的事
const SHOP = [
  { key: 'buy_ball', label: '5个精灵球', price: 1000, items: { ball: 5 },
    quips: ['店员：「买十个送一个纪念球哦。」你买的是五个。店员没再说话。', '收银台上贴着一张告示：「本店精灵球不能装人。已经有人试过了。」'] },
  { key: 'buy_potion', label: '3瓶伤药', price: 900, items: { potion: 3 },
    quips: ['伤药是喷雾的。你在店里试喷了一下，被请了出去。', '瓶身上写着「请勿对人使用」。你想不出谁会对人用。'] },
  { key: 'buy_great', label: '3个超级球', price: 1800, items: { greatball: 3 }, minCh: 2,
    quips: ['店员：「抓不到的时候，换贵的就对了。」这句话她今天说了四十遍。', '你问超级球比精灵球好在哪。店员把两个球并排放好：「颜色。」'] },
  { key: 'buy_super', label: '2瓶好伤药', price: 1800, items: { superpotion: 2 }, minCh: 3,
    quips: ['好伤药和伤药长得一模一样。店员拿记号笔在瓶子上给你写了个「好」字。', '你问好伤药好在哪。店员说：「贵。」'] },
  { key: 'buy_revive', label: '1个活力碎片', price: 1500, items: { revive: 1 }, minCh: 2,
    quips: ['活力碎片看起来像一块水晶糖。店员提前提醒你：「不能吃。」', '店员用纸包了三层才递给你，叮嘱你别放在裤兜里。'] },
  { key: 'buy_ultra', label: '2个高级球', price: 2400, items: { ultraball: 2 }, minCh: 5,
    quips: ['店员双手把球递过来，像在递一份合同。', '你问能不能分期。店员说：「这里不是自行车店。」'] },
];

export function shopChoices(ctx, count = 4) {
  const avail = SHOP.filter((s) => !s.minCh || ctx.tier >= s.minCh);
  const list = avail.slice(-count).map((s) => ({
    key: s.key,
    label: `买${s.label}（${s.price} 金币）`,
    disabled: ctx.run.money < s.price,
    note: ctx.run.money < s.price ? '钱不够' : '',
  }));
  list.push({ key: 'shop_leave', label: '什么都不买' });
  return list;
}

export const shopOn = Object.fromEntries([
  ...SHOP.map((s) => [
    s.key,
    (ctx) => {
      ctx.money(-s.price);
      const got = Object.entries(s.items).map(([k, n]) => ctx.give(k, n)).join('、');
      return { icon: 'bag', title: `买了${s.label}`, text: `花了 ${s.price} 金币，买到了${got}。\n${ctx.pick(s.quips)}` };
    },
  ]),
  ['shop_leave', () => ({ title: '什么都没买', text: '你把货架上每样东西都拿起来看了看，又放了回去。店员全程没说话，一直在擦同一块玻璃。' })],
]);

// ───────────── 路边训练家 ─────────────
// 短裤小子有时会带着他的小拉达（成就「前百分之一的小拉达」）
const JOEY = {
  chance: 0.5,
  intro: ['我的小拉达不一样，它是前百分之一的小拉达。', '看清楚，这是前百分之一的小拉达。剩下那百分之九十九我都见过，不行。', '别人的小拉达都进化了。我的不用，它已经是前百分之一了。'],
  win: ['不可能……它可是前百分之一的小拉达……', '我回去重新算算，可能是前百分之二。', '你电话多少？它状态好了我第一个打给你。'],
  lose: ['我说什么来着？前百分之一！', '回去告诉你认识的所有人：前、百、分、之、一。'],
};
// 钓鱼佬有时一整队都是鲤鱼王
const KARP_FISHER = {
  chance: 0.2,
  intro: ['我只钓鲤鱼王。不是钓不到别的，是只钓鲤鱼王。', '我的队伍全是鲤鱼王。你笑什么？我钓了十年才凑齐。'],
  win: ['它们只会跃起，我知道。我只是不想承认。', '十年。我钓了十年，就钓上来这些。'],
  lose: ['看见没？鲤鱼王也能赢！……怎么赢的？', '这件事我能吹十年。'],
};

export function pickTrainer(ctx) {
  const habs = ctx.seg.habitats;
  const ok = TRAINERS.filter((t) => (!t.minCh || ctx.tier >= t.minCh) && t.habitats.some((h) => habs.includes(h)));
  // 短裤小子在哪儿都是最常见的那种训练家
  const tr = ctx.weighted(ok.length ? ok : TRAINERS.slice(0, 3), (t) => (t.cls === '短裤小子' ? 2 : 1));
  // 山男的每一句开场白都是「我是山男！」开头：遇到了，他就一定自报了家门
  if (tr.cls === '山男') ctx.achieve('hiker');
  return tr;
}

export function trainerTeamFor(ctx, tr, size) {
  const habs = ctx.seg.habitats;
  let pool = SPECIES_LIST.filter((s) => !s.legendary && s.rarity <= 3 && s.types.some((t) => tr.types.includes(t)) && Number(s.id) > 36);
  if (!pool.length) pool = SPECIES_LIST.filter((s) => s.habitats.some((h) => habs.includes(h)));
  const out = [];
  for (let i = 0; i < size; i++) out.push(ctx.pick(pool).id);
  return out;
}

export function setupTrainerBattle(ctx, tr, { name, size, lvlOffset = -1, routes = {}, prize } = {}) {
  const twins = tr.cls === '双胞胎';
  const sz = size || (twins ? 2 : Math.min(3, 1 + Math.floor(ctx.tier / 3) + (ctx.chance(0.4) ? 1 : 0)));
  let list = trainerTeamFor(ctx, tr, sz);
  // 双胞胎的宝可梦也是双胞胎：两只一样的，或者正电拍拍和负电拍拍
  if (twins && list.length >= 2) list = ctx.chance(0.3) ? ['311', '312'] : list.map(() => list[0]);
  const team = ctx.team(list, { lvlOffset, spread: 1 });
  const nm = name || ctx.pick(tr.names);
  let lines = tr;
  if (tr.cls === '短裤小子' && ctx.chance(JOEY.chance)) {
    // 王牌换成不进化的小拉达，比队里其他成员高一级
    const ace = team[team.length - 1];
    team[team.length - 1] = { sp: '019', lvl: ace.lvl + 1 };
    lines = JOEY;
    ctx.achieve('joey');
  } else if (tr.cls === '钓鱼佬' && ctx.chance(KARP_FISHER.chance)) {
    for (const m of team) m.sp = '129';
    lines = KARP_FISHER;
  }
  if (tr.cls === '山男') ctx.achieve('hiker');
  ctx.data.tname = `${tr.cls} ${nm}`;
  ctx.battle(
    {
      kind: 'trainer',
      prize: prize ?? Math.round(120 * (ctx.tier + 1) * (tr.prize || 1)),
      foe: { name: `${tr.cls} ${nm}`, team, ai: tr.ai || (ctx.tier >= 5 ? 'smart' : 'basic'), intro: ctx.pick(lines.intro), winLine: ctx.pick(lines.win), loseLine: ctx.pick(lines.lose), items: ctx.tier >= 5 ? { potion: 1 } : {} },
    },
    routes,
  );
  return ctx.data.tname;
}
