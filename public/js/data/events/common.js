// 事件共用的工具：野生遭遇、商店、路边训练家、随机道具
import { ITEMS } from '../items.js';
import { SPECIES, SPECIES_LIST } from '../species.js';
import { TRAINERS } from '../trainers.js';

export function catchHint(p) {
  return p >= 0.7 ? '十拿九稳' : p >= 0.45 ? '把握不小' : p >= 0.25 ? '碰碰运气' : '希望渺茫';
}

// ───────────── 野生遭遇 ─────────────
const JOIN_TITLES = ['收服了{w}！', '{w}成为了伙伴', '队伍里多了一只{w}', '新伙伴：{w}', '{w}，就决定是你了', '和{w}成为了朋友'];
const JOIN_TEXTS = [
  '精灵球晃了一下、两下、三下——「咔哒」。成功了！',
  '精灵球在草地上滚了两圈，终于安静了下来。你长出一口气。',
  '{w}在球里挣扎了一会儿，最后还是乖乖待住了。出来以后，它好奇地闻了闻{lead}。',
  '「咔哒」一声，精灵球停住了。{lead}高兴得原地转了三圈。',
  '球刚一合上就不动了，好像它早就在等你一样。',
];
const FAIL_TITLES = ['{w}挣脱了精灵球', '和{w}擦肩而过', '{w}溜走了', '差一点就收服{w}了', '{w}不想跟你走'];
const FAIL_TEXTS = [
  '精灵球晃了两下，「啪」地弹开了。{w}冲你做了个鬼脸，一溜烟跑没了影。',
  '{w}从球里蹦了出来，头也不回地逃进了{place}深处。',
  '精灵球刚碰到它就弹开了。看来它还没准备好跟你走。',
  '就差最后一下……精灵球裂开的瞬间，{w}已经跑远了。',
];
const LEAVE_TEXTS = [
  '你悄悄后退了几步。{w}看了你一眼，继续做自己的事去了。',
  '你向{w}挥了挥手，它歪了歪头，好像也在跟你告别。',
  '{lead}依依不舍地回头看了好几次。',
  '有些相遇只需要记住就好。你继续赶路了。',
];

export function wildChoices(ctx, extra = []) {
  const sp = ctx.data.sp;
  const ball = ctx.bestBall();
  const lead = ctx.lead();
  const list = [];
  if (ball) list.push({ key: 'w_throw', label: `直接扔出${ITEMS[ball].name}（${catchHint(ctx.catchP(sp, ball))}）` });
  else list.push({ key: 'w_throw', label: '直接扔球', disabled: true, note: '背包里没有精灵球了' });
  if (lead) list.push({ key: 'w_fight', label: `派${ctx.mn(lead)}上去削弱它`, tag: '战斗' });
  if (ctx.has('berry')) list.push({ key: 'w_feed', label: '拿出橙橙果喂它' });
  list.push(...extra);
  list.push({ key: 'w_leave', label: ctx.pick(['悄悄走开', '不打扰它了', '挥挥手告别']) });
  return list;
}

function setW(ctx) {
  const { sp, shiny } = ctx.data;
  ctx.vars.w = `【${shiny ? '闪光' : ''}${SPECIES[sp].name}】`;
}

function joinCard(ctx, r, extraText = '') {
  setW(ctx);
  return {
    icon: r.mon.shiny ? 'sparkle' : 'ball',
    title: ctx.pick(JOIN_TITLES),
    text: `${extraText || ctx.pick(JOIN_TEXTS)}${r.text ? '\n' + r.text : ''}`,
  };
}

export const wildOn = {
  w_throw(ctx) {
    setW(ctx);
    const ball = ctx.bestBall();
    if (!ball) return { title: '没有精灵球了', text: '你翻遍了背包，一个精灵球都没找到。{w}趁机跑掉了。' };
    ctx.take(ball);
    if (ctx.chance(ctx.catchP(ctx.data.sp, ball))) {
      const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny });
      return joinCard(ctx, r);
    }
    return { title: ctx.pick(FAIL_TITLES), text: ctx.pick(FAIL_TEXTS) };
  },
  w_fight(ctx) {
    setW(ctx);
    ctx.wildBattle(ctx.data.sp, { shiny: ctx.data.shiny, lvlOffset: ctx.data.lvlOffset ?? -2 });
    return { title: '和{w}对战！', text: ctx.pick(['先削弱它，再扔球！', '{lead}跃跃欲试地冲了上去。', '打到它没力气，就更容易收服了。']) };
  },
  w_feed(ctx) {
    setW(ctx);
    ctx.take('berry');
    const p = 0.3 + (ctx.attr('charm') - 5) * 0.05 + (ctx.tflag('whisperer') ? 0.25 : 0);
    if (ctx.chance(p)) {
      const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 35 });
      return joinCard(ctx, r, '{w}小心翼翼地叼走了橙橙果，吃完之后，它没有离开，而是跟在了你的脚边。');
    }
    return { title: '{w}吃完就跑了', text: ctx.pick(['{w}一口吞下橙橙果，满意地打了个嗝，然后头也不回地走了。', '{w}叼着橙橙果跑到远处，一边吃一边警惕地看着你。']) };
  },
  w_leave(ctx) {
    setW(ctx);
    return { title: ctx.pick(['和{w}道别', '没有收服{w}', '目送{w}离开']), text: ctx.pick(LEAVE_TEXTS) };
  },
  wild_win(ctx) {
    setW(ctx);
    return { title: '{w}被打跑了', text: ctx.pick(['下手有点重……{w}晕乎乎地逃走了。下次记得在它体力低的时候扔球。', '{w}倒下后很快爬起来跑掉了。{lead}倒是练了练手。']) };
  },
  wild_lose(ctx) {
    setW(ctx);
    return { title: '输给了野生的{w}', text: `被野生精灵打败了……你抱着精灵们跑回了最近的精灵驿站。${ctx.lostMoney ? `慌乱中掉了 ${ctx.lostMoney} 金币。` : ''}` };
  },
  wild_run(ctx) {
    setW(ctx);
    return { title: '从{w}面前逃走了', text: ctx.pick(['你抱起{lead}拔腿就跑。', '三十六计，走为上计。']) };
  },
  wild_caught(ctx) {
    setW(ctx);
    return joinCard(ctx, ctx.caught, '战斗之后的精灵球格外沉。你打开一看，{w}正冲你眨眼睛。');
  },
};

/**
 * 生成一个野生遭遇事件
 * opts: { id, weight, when, minCh, maxCh, region, wild(ctx) → wild()的参数 或 species(ctx) → 精灵id, intro: [[标题, 正文], ...] 或 (ctx) => [标题, 正文], extra(ctx) → 额外选项, on }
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
      const shinyNote = ctx.data.shiny ? '\n……等等，它的颜色好像和图鉴上的不太一样？是闪光精灵！' : '';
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
const SHOP = [
  { key: 'buy_ball', label: '5个精灵球', price: 1000, items: { ball: 5 } },
  { key: 'buy_potion', label: '3瓶伤药', price: 900, items: { potion: 3 } },
  { key: 'buy_great', label: '3个超级球', price: 1800, items: { greatball: 3 }, minCh: 2 },
  { key: 'buy_super', label: '2瓶好伤药', price: 1800, items: { superpotion: 2 }, minCh: 3 },
  { key: 'buy_revive', label: '1个复活草', price: 1500, items: { revive: 1 }, minCh: 2 },
  { key: 'buy_ultra', label: '2个高级球', price: 2400, items: { ultraball: 2 }, minCh: 5 },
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
      return { icon: 'bag', title: `买了${s.label}`, text: `花了 ${s.price} 金币，买到了${got}。${ctx.pick(['店员送了你一张会员卡。', '店员热情地说「欢迎下次光临！」', '{lead}好奇地闻了闻新买的东西。', ''])}` };
    },
  ]),
  ['shop_leave', () => ({ title: '逛了一圈什么都没买', text: '店员的眼神有点幽怨。' })],
]);

// ───────────── 路边训练家 ─────────────
export function pickTrainer(ctx) {
  const habs = ctx.seg.habitats;
  const ok = TRAINERS.filter((t) => (!t.minCh || ctx.tier >= t.minCh) && t.habitats.some((h) => habs.includes(h)));
  return ctx.pick(ok.length ? ok : TRAINERS.slice(0, 3));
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
  const sz = size || Math.min(3, 1 + Math.floor(ctx.tier / 3) + (ctx.chance(0.4) ? 1 : 0));
  const team = ctx.team(trainerTeamFor(ctx, tr, sz), { lvlOffset, spread: 1 });
  const nm = name || ctx.pick(tr.names);
  ctx.data.tname = `${tr.cls} ${nm}`;
  ctx.battle(
    {
      kind: 'trainer',
      prize: prize ?? Math.round(120 * (ctx.tier + 1) * (tr.prize || 1)),
      foe: { name: `${tr.cls} ${nm}`, team, ai: tr.ai || (ctx.tier >= 5 ? 'smart' : 'basic'), intro: ctx.pick(tr.intro), winLine: ctx.pick(tr.win), loseLine: ctx.pick(tr.lose), items: ctx.tier >= 5 ? { potion: 1 } : {} },
    },
    routes,
  );
  return ctx.data.tname;
}
