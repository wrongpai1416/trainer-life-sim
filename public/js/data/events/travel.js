// 旅途中的随机事件：道具、训练家、城镇、宝可梦中心、日常、宝可梦、特训
// 文案写法见 docs/文案风格.md。
// 本文件用到的标记（run.flags）：
//   groomer（story.js 设置）：小时候学过梳毛，梳毛时羁绊加得多
//   trCenter：进宝可梦中心的次数（治疗、抽奖机、电脑、宝可病毒、本文件里的战败都算），3 次以上会发现护士都长一样
//   trTid：训练家编号，抽奖机用
//   trKarp：从推销员手里买过鲤鱼王
//   trVlog：发过第一条视频，之后视频会火
//   fossilDone：化石已经复活或捐掉了
import { SPECIES } from '../species.js';
import { ITEMS } from '../items.js';
import { TYPES } from '../types.js';
import { TRAINERS } from '../trainers.js';
import { randomItem, shopChoices, shopOn, pickTrainer, setupTrainerBattle, wildChoices, wildOn } from './common.js';

const T = (t) => (TYPES[t] ? TYPES[t].name : t);
const CENTER = 'trCenter';

/** 队伍里第一只带某属性的宝可梦 */
const typed = (ctx, t) => ctx.alive.find((m) => SPECIES[m.sp].types.includes(t)) || null;
/** 按 uid 找回宝可梦（跨选项只能存 uid） */
const byUid = (ctx, uid) => (uid && (ctx.run.party.find((m) => m.uid === uid) || ctx.run.box.find((m) => m.uid === uid))) || null;
/** 队伍里的鲤鱼王 */
const karpOf = (ctx) => ctx.alive.find((m) => m.sp === '129') || null;
/** 馆主的称呼：「尼比道馆馆主小刚」「好奥乐市试炼的伊利马」 */
const leaderName = (g) => (g.title.endsWith('馆主') ? `${g.title}${g.name}` : `${g.title}的${g.name}`);

/** 进一次宝可梦中心：治好全队，记一次数 */
function visitCenter(ctx) {
  for (const m of ctx.alive) {
    delete m.hpFrac;
    delete m.status;
  }
  return ctx.count(CENTER);
}

/** 准备一次野生遭遇（配合 wildChoices / wildOn），顺便设好 {w} */
function meet(ctx, sp) {
  ctx.data.sp = sp;
  ctx.data.shiny = ctx.shinyRoll();
  return setW(ctx);
}
function setW(ctx) {
  ctx.vars.w = `【${ctx.data.shiny ? '闪光' : ''}${SPECIES[ctx.data.sp].name}】`;
  return ctx.vars.w;
}
const shinyNote = (ctx) => (ctx.data.shiny ? '\n它的颜色和图鉴上的不一样。是闪光的。' : '');

/** 训练家编号，五位数，一局里不变 */
function trainerId(ctx) {
  if (!ctx.flag('trTid')) ctx.set('trTid', String(ctx.ri(0, 65535)).padStart(5, '0'));
  return ctx.flag('trTid');
}
/** 造一个中奖号码：后 k 位和编号一样，紧挨着的那一位不一样 */
function winNumber(ctx, id, k) {
  return id
    .split('')
    .map((c, i) => (i >= 5 - k ? c : i === 4 - k ? String((Number(c) + ctx.ri(1, 9)) % 10) : String(ctx.ri(0, 9))))
    .join('');
}

const MEASURE = {
  ball: '个', greatball: '个', ultraball: '个', masterball: '个', berry: '个',
  potion: '瓶', superpotion: '瓶', fullheal: '瓶', revive: '片', candy: '颗', nugget: '颗',
  firestone: '块', waterstone: '块', thunderstone: '块', fossil: '块', rod: '根', bike: '辆', oldmap: '张',
};
/** 背包清单：「5 个精灵球、2 瓶伤药，还有 1 辆自行车」，重要物品放最后 */
function bagList(ctx) {
  const items = Object.entries(ctx.run.bag).filter(([k, n]) => n > 0 && ITEMS[k]);
  items.sort((a, b) => (ITEMS[a[0]].key ? 1 : 0) - (ITEMS[b[0]].key ? 1 : 0));
  const parts = items.slice(-5).map(([k, n]) => `${n} ${MEASURE[k] || '个'}${ITEMS[k].name}`);
  if (!parts.length) return '一个空饭盒';
  if (parts.length === 1) return parts[0];
  return `${parts.slice(0, -1).join('、')}，还有 ${parts[parts.length - 1]}`;
}

// 精英训练家用自己的台词，不依赖 trainers.js 里的同名职业
const ACE = {
  cls: '精英训练家',
  names: ['凯', '琳', '晨', '默', '夜'],
  types: ['dragon', 'steel', 'psychic', 'dark', 'fire', 'water'],
  ai: 'smart',
  prize: 2.5,
  intro: ['墨镜不是装饰。', '让我看看你那几枚徽章是不是买的。', '我在这里等一个像样的对手，等了一上午。'],
  win: ['……你会成为冠军的。我有预感。', '墨镜歪了，这局不算。……算了，算。'],
  lose: ['还差得远。', '回去再练练，徽章又不会跑。'],
};

/** 黑暗料理：解锁成就；这顿没人吃，全队羁绊 -2 */
function darkDish(ctx, how) {
  ctx.achieve('dark_cooking');
  ctx.bondAll(-2);
  return {
    icon: 'pan',
    title: '黑暗料理',
    text: `${how}\n锅里的东西变成了紫色，还在冒泡。宝可梦们一起往后退了三步。一只路过的${ctx.nm('088')}闻了闻，扭头走了。`,
  };
}

/** 抽奖机开奖。paw：让首发宝可梦按，头奖概率高一点点 */
function lotteryDraw(ctx, paw) {
  const id = trainerId(ctx);
  const top = Math.max(0.02, Math.min(0.045, 0.03 + (ctx.attr('luck') - 5) * 0.002 + (paw ? 0.005 : 0)));
  const r = ctx.rand();
  const k = r < top ? 5 : r < top + 0.06 ? 4 : r < top + 0.2 ? 3 : r < top + 0.42 ? 2 : r < top + 0.62 ? 1 : 0;
  const head = `${paw ? '{lead}拍了一下按钮。' : '你按下按钮。'}中奖号码：${winNumber(ctx, id, k)}，你的编号：${id}。`;
  if (k === 5) {
    ctx.achieve('lottery');
    return {
      icon: 'ticket',
      title: '头奖！',
      text: `${head}\n五位全对，抽奖机响了一分钟。护士拿来一张单子：头奖可以一次领 30000 金币，也可以每个月领 3000，领到 100 岁。`,
      choices: [
        { key: 'retire', label: '按月领，回家退休（结束旅程）', tag: '结局' },
        { key: 'cash', label: '一次领完，继续旅行' },
      ],
    };
  }
  if (k === 4) return { icon: 'ticket', title: '二等奖，差一位', text: `${head}\n后四位全对，只差第一位。二等奖：${ctx.give('nugget')}。\n护士安慰你：「上个月也有人差一位。他现在天天来。」` };
  if (k === 3) return { icon: 'ticket', title: '三等奖', text: `${head}\n后三位对上了。三等奖：${ctx.give(ctx.tier >= 4 ? 'ultraball' : 'greatball', 2)}。` };
  if (k === 2) return { icon: 'ticket', title: '四等奖', text: `${head}\n后两位对上了。四等奖：${ctx.give('potion', 2)}。护士说这是最常见的奖，她自己中过 40 次。` };
  if (k === 1) return { icon: 'ticket', title: '五等奖', text: `${head}\n最后一位对上了。五等奖：${ctx.give('berry')}。抽奖机吐出来的时候还是热的。` };
  return { icon: 'ticket', title: '一位都没对上', text: `${head}\n最后一位就不对。屏幕上跳出四个字：「明天再来」。字是一闪一闪的。` };
}

export const TRAVEL = [
  // ═════════════ 道具 ═════════════
  {
    id: 'item_ground',
    type: 'travel',
    repeat: true,
    group: 'item',
    weight: (ctx) => (ctx.tflag('finder') ? 12 : 7),
    run(ctx) {
      // 偶尔是一只装成道具的宝可梦
      if (ctx.chance(0.1)) {
        meet(ctx, ctx.pick(['100', '590']));
        return {
          icon: 'ball',
          title: '这个精灵球在看你',
          text: `路边躺着一个精灵球。你弯腰去捡，它睁开了眼睛。\n是一只{w}。它在这里装了一上午道具，终于等到了人。${shinyNote(ctx)}`,
          choices: wildChoices(ctx),
        };
      }
      const it = randomItem(ctx);
      const got = ctx.give(it);
      const [title, text] = ctx.pick([
        ['路中间放着一个精灵球', `打开一看，里面不是宝可梦，是${got}。\n这一带的人好像都习惯把东西装进精灵球，扔在路中间。`],
        [`${ITEMS[it].name}从天而降`, `一只鸟宝可梦从头顶飞过，掉下来${got}，正好砸在你头上。\n你抬头道谢。它又掉下来一样东西，这次不是道具。`],
        ['探测器响了', `背包里的道具探测器「嘀嘀嘀」响个不停。你挖了半米，挖出了${got}。\n探测器还在响。你又挖了半米，挖出了一个也拿着探测器的人。`],
        ['长椅底下有个背包', `长椅底下塞着一个背包，里面只剩${got}和一张纸条：「背包装不下了，这个送你。」`],
        [`{lead}刨出了${ITEMS[it].name}`, `{lead}在路边刨了十分钟，刨出了${got}。\n它接着刨，又刨出了一只正在午睡的${ctx.nm('050')}。地鼠把洞口填上了。`],
      ]);
      return { icon: ITEMS[it].icon, title, text };
    },
    on: wildOn,
  },
  {
    id: 'item_tree',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'item',
    weight: 4,
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'forest' || h === 'grass'),
    run() {
      return {
        icon: 'tree',
        title: '树干上有一圈坑',
        text: '路边有棵大树，树干上有一圈坑，高度正好是宝可梦脑袋的位置。\n树叶里有东西在动。',
        choices: [
          { key: 'butt', label: '让{lead}用头撞树' },
          { key: 'climb', label: '自己爬上去' },
          { key: 'pass', label: '绕开这棵树' },
        ],
      };
    },
    on: {
      butt(ctx) {
        if (ctx.chance(0.5)) {
          meet(ctx, ctx.wild({ habitat: ['forest'] }));
          return { title: '掉下来一只{w}', text: `「咚」的一声，树上掉下来一只{w}。它和{lead}一起晕了半天。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
        }
        return { icon: 'berry', title: '掉下来一地果子', text: `「咚」的一声，树上掉下来${ctx.give('berry', ctx.ri(2, 3))}。\n{lead}晃了两下，又撞了一次。这次掉下来的是树叶。` };
      },
      climb(ctx) {
        if (ctx.attr('courage') >= 5 || ctx.chance(0.5)) {
          return { icon: 'gift', title: '树顶有个鸟窝', text: `树顶的鸟窝里堆满了鸟宝可梦捡来的东西：瓶盖、纽扣、半块饼干。\n你挑走了最有用的一样：${ctx.give(randomItem(ctx))}。` };
        }
        ctx.attrUp('courage');
        return { title: '你从树上掉了下来', text: '爬到一半，你和树上的一只宝可梦对上了眼。它先叫的，你先松的手。\n勇气+1。' };
      },
      pass: () => ({ title: '你绕开了那棵树', text: '你走出去十米，身后「咚」的一声，有个小孩在让他的宝可梦撞树。\n第二声「咚」是那个小孩自己撞的。' }),
      ...wildOn,
    },
  },
  {
    id: 'item_gift',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'item',
    weight: (ctx) => (ctx.tflag('social') ? 10 : 3) + Math.max(0, ctx.attr('charm') - 6),
    run(ctx) {
      const got = ctx.give(randomItem(ctx));
      if (ctx.tflag('social') && ctx.chance(0.5)) {
        return { icon: 'gift', title: '你和路人聊了半小时', text: `你拦住一个路人，从天气聊到他家的宝可梦，又聊到他家宝可梦的表哥。\n半小时后，他把${got}塞给你：「求你了，让我走吧。」` };
      }
      const [who, line] = ctx.pick([
        ['路过的阿姨', `「你跟我儿子一样大。他在家打游戏，从来不出门。」\n她把${got}塞给你，叹了口气走了。`],
        ['戴眼镜的研究员', `「帮我试试这个。有副作用的话……算了，别告诉我。」\n他把${got}塞给你，走得很快。`],
        ['摆摊的大叔', `「生意太好了，送你一个！」他把${got}塞给你。\n他的摊子前面一个客人都没有。`],
        ['一个小女孩', `「这个给{lead}，不是给你的。」\n她把${got}放在{lead}面前，摸了它三下才走。`],
        ['刚输了对战的人', `「拿着。」对方把${got}塞给你，「我不想再看见它了。」`],
      ]);
      return { icon: 'gift', title: `${who}送了你东西`, text: line };
    },
  },
  {
    id: 'item_vending',
    type: 'travel',
    group: 'item',
    weight: 3,
    when: (ctx) => ctx.seg.habitats.includes('city') || ctx.tier >= 2,
    run(ctx) {
      const poor = ctx.run.money < 200;
      return {
        icon: 'cup',
        title: '门卫说他渴了',
        text: '关卡门口的门卫一直在说他渴。他没说不让过，但他站在门正中间。\n门边有台自动贩卖机，一瓶水 200 金币。',
        choices: [
          { key: 'buy', label: '买瓶水给他（200 金币）', disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'kick', label: '踢一脚贩卖机' },
          { key: 'squeeze', label: '从他旁边挤过去' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-200);
        return { icon: 'cup', title: '门卫喝上了水', text: `他一口气喝完，打了个嗝，往旁边让了一步：「早说嘛。」\n他还塞给你${ctx.give(randomItem(ctx))}，说是谢礼。` };
      },
      kick(ctx) {
        if (ctx.chance(0.2 + ctx.attr('luck') * 0.02)) {
          ctx.bondAll(2);
          return { icon: 'cup', title: '掉出来两瓶', text: '「哐当」一声，掉出来两瓶水。你递给门卫一瓶，另一瓶和宝可梦们分了。\n门卫一边喝一边说：「我什么都没看见。」' };
        }
        ctx.attrUp('courage');
        return { title: '脚好疼', text: '贩卖机纹丝不动，屏幕亮了：「请勿踢打，已拍照。」\n门卫看着你抱着脚跳，又说了一遍他渴。勇气+1。' };
      },
      squeeze(ctx) {
        ctx.attrUp('charm');
        return { title: '在门口跳了五分钟', text: '你往左，他也往左；你往右，他也往右。\n你们在门口跳了五分钟。最后他跳累了，坐下了，你过去了。魅力+1。' };
      },
    },
  },
  {
    id: 'item_wallet',
    type: 'travel',
    group: 'item',
    weight: 3,
    run(ctx) {
      ctx.data.amt = 500 + ctx.tier * 300;
      return {
        icon: 'coin',
        title: '捡到了{rival}的钱包',
        text: `路边掉着一个钱包，里面有 ${ctx.data.amt} 金币和一张训练家卡。\n卡上的照片是{rival}，比着剪刀手。`,
        choices: [
          { key: 'return', label: '给{rival}送回去' },
          { key: 'keep', label: '把钱留下' },
          { key: 'beard', label: '给照片画上胡子' },
        ],
      };
    },
    on: {
      return(ctx) {
        ctx.attrUp('charm');
        const gift = ctx.give(ctx.tier >= 3 ? 'ultraball' : 'greatball', 2);
        return { icon: 'smile', title: '{rival}拿回了钱包', text: `{rival}一把抢过钱包：「我没丢！我是放在那儿考验你的！」\n说完塞给你${gift}，转身就跑了。` };
      },
      keep(ctx) {
        const amt = ctx.data.amt || 500;
        ctx.money(amt);
        ctx.attrUp('charm', -1);
        return { icon: 'coin', title: `多了 ${amt} 金币`, text: '当天晚上，{rival}发了一条动态：「谁捡到我钱包了？里面是我妈给的生活费。」\n你点了个赞。' };
      },
      beard(ctx) {
        ctx.attrUp('courage');
        return { icon: 'pen', title: '{rival}的照片有了胡子', text: '你给照片画了两撇胡子，把钱包还了回去。\n{rival}盯着照片看了很久：「……这样还挺帅。」那张训练家卡一直没换。' };
      },
    },
  },
  {
    id: 'item_merchant',
    type: 'travel',
    group: 'item',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const sees = ctx.tflag('honest') || ctx.attr('wisdom') >= 8;
      const poor = ctx.run.money < 3000;
      return {
        icon: 'mask',
        title: '风衣里挂满了糖',
        text: `一个穿风衣的人拉开衣襟，里面挂满了糖：「神奇糖果，吃一颗升一级。3000 一颗。」${sees ? '\n你看清了糖纸背面的小字：「橘子味硬糖」。' : ''}`,
        choices: [
          { key: 'buy', label: '买一颗（3000 金币）', disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'expose', label: '念出糖纸上的字', hidden: !sees },
          { key: 'flavor', label: '问有没有草莓味' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-3000);
        if (ctx.chance(0.3)) return { icon: 'candy', title: '居然是真的', text: `你剥开糖纸，里面真的是${ctx.give('candy')}。\n你抬头找那个人，他已经跑了。看他跑的样子，他自己也没想到。` };
        return { icon: 'candy', title: '是橘子味的', text: '你剥开糖纸舔了一口，橘子味的。{lead}也尝了一口，没有升级。\n你抬头找那个人，他已经跑了。' };
      },
      expose(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '你念出了那行小字', text: `你大声念：「橘子味硬糖。」周围的人都笑了。\n那人裹紧风衣就跑，跑的时候掉了${ctx.give('nugget')}。` };
      },
      flavor: () => ({ icon: 'candy', title: '有草莓味的', text: '他愣了一下，从风衣内侧翻出一颗：「……有。」\n是草莓味的硬糖。他没收钱，把风衣扣好，走了。' }),
    },
  },
  {
    id: 'item_lottery',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'center',
    weight: 5,
    run(ctx) {
      visitCenter(ctx);
      ctx.vars.id = trainerId(ctx);
      return {
        icon: 'ticket',
        title: '宝可梦中心的抽奖机',
        text: '大厅角落有台抽奖机，每天免费抽一次：用训练家编号对中奖号码，从最后一位往前对。\n头奖那一栏只写了四个字：「够你退休」。你的编号是 {id}。',
        choices: [
          { key: 'draw', label: '抽一次' },
          { key: 'paw', label: '让{lead}来按' },
          { key: 'ask', label: '问护士有人中过吗' },
        ],
      };
    },
    on: {
      draw: (ctx) => lotteryDraw(ctx, false),
      paw: (ctx) => lotteryDraw(ctx, true),
      ask: () => ({
        icon: 'ticket',
        title: '中过一次',
        text: '护士想了想：「中过一次。」她指了指角落里一个老爷爷，「就是他。中完他就退休了，现在每天来这儿抽着玩。」\n老爷爷冲你晃了晃手里的号码条。',
        choices: [
          { key: 'draw', label: '抽一次' },
          { key: 'paw', label: '让{lead}来按' },
        ],
      }),
      retire(ctx) {
        ctx.end('lottery');
        return { icon: 'home', title: '你选了按月领', text: '护士帮你填好表，盖了章：「下个月 1 号到账。」\n你买了一张回{home}的车票。她在门口鞠躬：「欢迎再来！」你不会再来了。' };
      },
      cash(ctx) {
        ctx.money(30000);
        return { icon: 'coin', title: '一次领了 30000 金币', text: '护士数钱数了二十分钟。\n「很多人选这个，」她说，「然后过两年回来，接着抽。」' };
      },
    },
  },
  {
    id: 'item_gamble',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'item',
    weight: (ctx) => (ctx.tflag('gambler') ? 10 : 1),
    when: (ctx) => ctx.run.money >= 500,
    run() {
      return {
        icon: 'coin',
        title: '抓娃娃机',
        text: '路边有台抓娃娃机，玻璃里堆满了{lead}的玩偶，一次 100 金币。\n爪子看起来很松。',
        choices: [
          { key: 'once', label: '抓一次（100 金币）' },
          { key: 'until', label: '抓到为止' },
          { key: 'no', label: '走开' },
        ],
      };
    },
    on: {
      once(ctx) {
        ctx.money(-100);
        if (ctx.chance(0.12 + ctx.attr('luck') * 0.015)) {
          ctx.money(300);
          return { icon: 'gift', title: '抓上来了', text: '爪子晃了三下，居然没松。\n你还没捂热，旁边的小孩就出 300 金币把它买走了。' };
        }
        return { icon: 'coin', title: '爪子松了', text: '爪子抓住玩偶，升到最高处，松开了。\n玩偶掉回去的时候，脸正好朝着你。' };
      },
      until(ctx) {
        const n = Math.max(1, Math.min(Math.floor(ctx.run.money / 100), ctx.ri(8, 20)));
        ctx.money(-100 * n);
        return { icon: 'coin', title: `抓了 ${n} 次`, text: `你抓了 ${n} 次，花了 ${n * 100} 金币。\n第 ${n + 1} 次投币之前，老板打开玻璃门，直接塞给你一个：「求你了，后面排队的人要报警了。」` };
      },
      no: () => ({ title: '你走开了', text: '你转身走了。\n抓娃娃机在你身后亮起一行字：「差一点就抓到了哦」。你一次都没抓。' }),
    },
  },
  {
    id: 'item_fossil',
    type: 'travel',
    group: 'item',
    weight: (ctx) => (ctx.tflag('explorer') ? 6 : 2.5),
    when: (ctx) => !ctx.has('fossil') && !ctx.flag('fossilDone') && ctx.seg.habitats.some((h) => ['cave', 'ruins', 'mountain', 'sea'].includes(h)),
    run(ctx) {
      const got = ctx.give('fossil');
      return { icon: 'shell', title: '挖到了一块化石', text: `你被一块石头绊了一跤。石头上有一圈一圈的螺旋纹，是${got}。\n{lead}舔了一下，确认它不是饼干。\n听说有的博物馆能让化石复活。` };
    },
  },

  // ═════════════ 路边训练家 ═════════════
  {
    id: 'trainer_route',
    type: 'travel',
    repeat: true,
    group: 'trainer',
    weight: 16,
    run(ctx) {
      const tr = pickTrainer(ctx);
      const nm = ctx.pick(tr.names);
      if (ctx.chance(0.7)) {
        const name = setupTrainerBattle(ctx, tr, { name: nm });
        return {
          kind: 'trainer',
          icon: 'eye',
          title: ctx.pick([`和${name}对上了眼`, `${name}拦住了你`, `被${name}看见了`]),
          text: ctx.pick([
            '你们的视线对上了。按照规矩，对战开始了。\n没人知道这条规矩是谁定的。',
            '「站住！眼神对上了就得打！」\n你说你刚才在看对方身后的树。对方说树也算。',
            '你低着头走路，想混过去。对方往前走了三步，站到你正前方，等你抬头。',
            '路边有人在原地转圈，每三秒换一个方向。转到第四圈，对方转向了你。',
          ]),
        };
      }
      ctx.data.tcls = tr.cls;
      ctx.data.tnm = nm;
      return {
        kind: 'trainer',
        icon: 'cap',
        title: `${tr.cls} ${nm}想和你对战`,
        text: `「${ctx.pick(tr.intro)}」`,
        choices: [
          { key: 'accept', label: '接受挑战', tag: '战斗' },
          { key: 'decline', label: '「下次吧！」' },
          { key: 'ignore', label: '假装没看见' },
        ],
      };
    },
    on: {
      accept(ctx) {
        const tr = TRAINERS.find((t) => t.cls === ctx.data.tcls) || pickTrainer(ctx);
        setupTrainerBattle(ctx, tr, { name: ctx.data.tnm });
        return { kind: 'trainer', title: '对战开始！', text: '{lead}跳到了你面前。对方的宝可梦也跳到了对方面前。' };
      },
      ignore(ctx) {
        const tr = TRAINERS.find((t) => t.cls === ctx.data.tcls) || pickTrainer(ctx);
        setupTrainerBattle(ctx, tr, { name: ctx.data.tnm });
        return { kind: 'trainer', icon: 'eye', title: '对方绕到了你面前', text: '你转过头去看天。对方绕到你正前方，也抬头看天，然后低头看你：「你看见我了。」\n对战开始了。' };
      },
      decline(ctx) {
        return { kind: 'trainer', title: '你婉拒了对战', text: `${ctx.data.tcls || '训练家'} ${ctx.data.tnm || ''}点点头，退回路边原来的位置，接着原地转圈。` };
      },
      win(ctx) {
        const p = ctx.battle_ ? ctx.battle_.spec.prize : 0;
        const tail = ctx.pick(['对方数钱数得很慢。', '对方问能不能刷卡。', '对方把钱放在地上，跑了。', '']);
        return { kind: 'trainer', icon: 'coin', title: `打败了${ctx.data.tname}`, text: `「${ctx.battle_?.spec.foe.winLine || '输了……'}」\n你拿到了 ${p} 金币。${tail}` };
      },
      lose(ctx) {
        visitCenter(ctx);
        return { kind: 'trainer', icon: 'cross', title: `输给了${ctx.data.tname}`, text: `「${ctx.battle_?.spec.foe.loseLine || '哈哈！'}」\n你抱着宝可梦跑进了宝可梦中心。${ctx.lostMoney ? `钱包里少了 ${ctx.lostMoney} 金币。` : ''}` };
      },
    },
  },
  {
    id: 'trainer_kid',
    type: 'travel',
    group: 'trainer',
    weight: 3,
    maxCh: 5,
    run(ctx) {
      ctx.data.sp = ctx.wild({ rarityMax: 1 });
      ctx.vars.w = ctx.nm(ctx.data.sp);
      return {
        kind: 'trainer',
        icon: 'cap',
        title: '今天刚出门的小孩',
        text: '一个比你矮半个头的小孩抱着{w}冲过来：「我今天刚拿到它！我们打一场！」\n他的精灵球上还贴着价签。',
        choices: [
          { key: 'soft', label: '让{lead}演一下输' },
          { key: 'real', label: '认真打', tag: '战斗' },
          { key: 'teach', label: '先教他怎么扔球' },
        ],
      };
    },
    on: {
      soft(ctx) {
        ctx.attrUp('charm');
        return { icon: 'smile', title: '小孩赢了人生第一场', text: '{lead}挨了一下，原地转了两圈，慢慢倒下，倒下前还看了一眼观众。\n小孩跳起来：「我以后要当冠军！」他妈妈在远处录像。' };
      },
      real(ctx) {
        ctx.vars.w = ctx.nm(ctx.data.sp);
        ctx.battle({
          kind: 'trainer',
          prize: 100,
          countLoss: false,
          foe: { name: '今天刚出门的小孩', team: [{ sp: ctx.data.sp, lvl: Math.max(3, ctx.lvl - 6) }], ai: 'random', intro: '妈！你看！我在对战！', winLine: '呜……我回去问问我妈。', loseLine: '我赢了？我赢了！妈——！' },
        });
        return { kind: 'trainer', title: '认真的对战', text: '你鞠了一躬：「请多指教。」\n小孩也鞠了一躬，{w}跟着鞠了一躬。' };
      },
      teach(ctx) {
        ctx.attrUp('wisdom');
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { icon: 'ball', title: '他学得很快', text: '你示范了一遍怎么扔精灵球。他学得很快，第一个球就砸中了你的脑门。\n他捡起球：「再来一遍！」智慧+1。' };
      },
      win(ctx) {
        ctx.attrUp('courage');
        return { title: '小孩哭着跑了', text: '他哭着跑出去二十米，又跑回来：「明天还在这儿打吗？」\n勇气+1。' };
      },
      lose: () => ({ title: '输给了刚出门的小孩', text: '他妈妈过来把他领走，走之前对你说：「谢谢你陪他玩。」\n你没说话。' }),
    },
  },
  {
    id: 'trainer_elite',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'trainer',
    weight: 5,
    minCh: 4,
    run(ctx) {
      ctx.data.types = ctx.shuffle(['dragon', 'steel', 'psychic', 'dark', 'fire', 'water', 'ghost', 'fighting']).slice(0, 3);
      return {
        kind: 'trainer',
        icon: 'medal',
        title: '戴墨镜的精英训练家',
        text: '一个戴墨镜的训练家拦住你：「能走到这里，说明你有点东西。」\n对方的宝可梦在身后摆了个很帅的姿势，摆了很久。',
        choices: [
          { key: 'go', label: '接受挑战', tag: '战斗' },
          { key: 'no', label: '说自己只是路过' },
          { key: 'glasses', label: '夸对方的墨镜' },
        ],
      };
    },
    on: {
      go(ctx) {
        setupTrainerBattle(ctx, { ...ACE, types: ctx.data.types || ACE.types }, { size: 3, lvlOffset: 1 });
        return { kind: 'trainer', title: '和精英训练家对战', text: '对方打了个响指。宝可梦终于不摆姿势了，走到了场地中央。' };
      },
      no: () => ({ kind: 'trainer', title: '你只是路过', text: '「明智。」对方点点头，墨镜反了一下光。\n你走出去很远，回头看，那只宝可梦还在摆姿势。' }),
      glasses(ctx) {
        ctx.attrUp('charm');
        return { kind: 'trainer', icon: 'smile', title: '对方把墨镜送给了你', text: '对方愣了一下，摘下墨镜塞给你：「送你。」你戴上以后什么都看不清，是一副近视镜。\n对方眯着眼睛，摸着路边的栏杆走了。魅力+1。' };
      },
      win(ctx) {
        ctx.train(1);
        const g = ctx.give('candy');
        return { kind: 'trainer', icon: 'medal', title: '赢了精英训练家', text: `「……你会成为冠军的。」对方把墨镜戴回去，转身撞在了树上。\n对方送了你${g}。打完这一场，全队都变强了。` };
      },
      lose(ctx) {
        visitCenter(ctx);
        return { kind: 'trainer', title: '输给了精英训练家', text: `「还差得远。」对方走了，走得很帅。\n你在宝可梦中心醒来。${ctx.lostMoney ? `钱包里少了 ${ctx.lostMoney} 金币。` : ''}` };
      },
    },
  },

  // ═════════════ 城镇 ═════════════
  {
    id: 'town_shop',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'town',
    weight: 7,
    run(ctx) {
      const list = shopChoices(ctx, 3);
      const poor = ctx.run.money < 2000;
      list.splice(list.length - 1, 0, { key: 'shop_ten', label: '精灵球买十送一（2000 金币）', disabled: poor, note: poor ? '钱不够' : '' });
      return {
        icon: 'bag',
        title: ctx.pick(['友好商店', '路过一家友好商店', '商店门口在排队']),
        text: '「欢迎光临！」\n收银台上贴着：「精灵球买十送一」。你的钱包里有 {money} 金币。',
        choices: list,
      };
    },
    on: {
      ...shopOn,
      shop_ten(ctx) {
        ctx.money(-2000);
        const got = ctx.give('ball', 11);
        return { icon: 'ball', title: '买十送一', text: `店员数了 10 个，又多塞了 1 个：「送的。和别的一样用，就是更好看。」\n你拿到了${got}，看了半天，没看出哪个更好看。` };
      },
    },
  },
  {
    id: 'town_festival',
    type: 'travel',
    group: 'town',
    weight: 3,
    run(ctx) {
      const poor = ctx.run.money < 100;
      return {
        icon: 'lantern',
        title: '赶上了{festival}',
        text: '镇上正在办{festival}，整条街都是小吃摊和游戏摊。\n捞金鱼的摊子前面围了一圈人，水里有一条特别大的。',
        choices: [
          { key: 'eat', label: '从街头吃到街尾' },
          { key: 'scoop', label: '去捞那条大的（100 金币）', disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'dance', label: '拉着宝可梦去跳舞' },
        ],
      };
    },
    on: {
      eat(ctx) {
        ctx.money(-300);
        ctx.bondAll(4);
        ctx.vars.f = ctx.pick(ctx.R.food);
        return { icon: 'bowl', title: '吃到走不动', text: '{f}、烤串、棉花糖、又一份{f}。\n账单有 30 厘米长，其中 25 厘米是{lead}的。' };
      },
      scoop(ctx) {
        ctx.money(-100);
        if (ctx.chance(0.4 + ctx.attr('luck') * 0.03)) {
          const r = ctx.addMon('129', { bond: 25 });
          return { icon: 'wave', title: '捞上来一只鲤鱼王', text: `纸网一碰水就破了，那条大的自己跳进了你的碗里。是一只${ctx.nm('129')}。\n摊主摆摆手：「拿走吧，它把别的鱼都挤跑了。」${r.text ? '\n' + r.text : ''}` };
        }
        return { title: '纸网破了', text: '纸网一碰水就破了。那条大的跳了一下，溅了你一脸水。\n摊主递来第二张：「再来？还是 100。」' };
      },
      dance(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(3);
        return { icon: 'mic', title: '跳了一晚上', text: '你拉着宝可梦挤进跳舞的人群，{lead}跳得最卖力。\n第二天的报纸登了它的大照片，标题是「本届最佳舞者」。照片里没有你，只有你的一只手。' };
      },
    },
  },
  {
    id: 'town_museum',
    type: 'travel',
    group: 'town',
    weight: (ctx) => (ctx.has('fossil') ? 14 : 2),
    minCh: 2,
    run(ctx) {
      if (ctx.has('fossil')) {
        return {
          icon: 'pillar',
          title: '博物馆的化石复活机',
          text: '研究员看见你的化石，眼镜滑到了鼻尖：「贝壳化石！我们的新机器正缺一个试验品。」\n他说的是化石。应该是。',
          choices: [
            { key: 'revive', label: '让它复活' },
            { key: 'donate', label: '捐给博物馆' },
            { key: 'feed', label: '问复活以后谁来喂' },
          ],
        };
      }
      ctx.attrUp('wisdom');
      return { icon: 'pillar', title: '逛了一趟博物馆', text: `二楼的壁画画的是${ctx.R.legend.title}。讲解员讲了四十分钟，你只记住了一句：「禁止拍照。」\n智慧+1。` };
    },
    on: {
      revive(ctx) {
        ctx.take('fossil');
        ctx.set('fossilDone');
        const r = ctx.addMon('138', { origin: 'fossil', bond: 40 });
        return { icon: 'shell', title: '化石复活了', text: `机器响了一个小时。舱门打开，一只${ctx.nm('138')}爬了出来，四处看了看。\n研究员说，它上一次醒着的时候，这里还是海。${r.text ? '\n' + r.text : ''}` };
      },
      donate(ctx) {
        ctx.take('fossil');
        ctx.set('fossilDone');
        ctx.attrUp('wisdom');
        return { icon: 'pillar', title: '你把化石捐了', text: `馆长给你发了感谢状，又送了你${ctx.give('ultraball', 2)}。\n化石旁边的牌子上写着「捐赠者：{player}」，字比化石还大。` };
      },
      feed: () => ({
        icon: 'pillar',
        title: '研究员指了指你',
        text: '研究员指了指你：「复活机只管复活。」\n他把化石放进机器，手停在按钮上：「那么，按吗？」',
        choices: [
          { key: 'revive', label: '按' },
          { key: 'donate', label: '还是捐了吧' },
        ],
      }),
    },
  },
  {
    id: 'town_bike',
    type: 'travel',
    group: 'town',
    weight: 3,
    when: (ctx) => !ctx.has('bike'),
    run() {
      return {
        icon: 'bike',
        title: '自行车店',
        text: '橱窗里摆着一辆红色的自行车，擦得能照见人，车上没贴价钱。\n老板在柜台后面擦车铃，擦得很慢。',
        choices: [
          { key: 'price', label: '问多少钱' },
          { key: 'ride', label: '试骑一圈' },
          { key: 'no', label: '走路也挺好' },
        ],
      };
    },
    on: {
      price(ctx) {
        ctx.achieve('bike_price');
        return {
          icon: 'bike',
          title: '一百万',
          text: '「一百万。」\n你的钱包里有 {money} 金币。老板补了一句：「可以分期。每月 2000，分 500 期。」',
          choices: [
            { key: 'loan', label: '签分期（结束旅程）', tag: '结局' },
            { key: 'haggle', label: '问能不能便宜点' },
            { key: 'leave', label: '转身就走' },
          ],
        };
      },
      loan(ctx) {
        ctx.end('bike_debt');
        return { icon: 'pen', title: '你签了 500 期', text: '合同有 30 页。你签到第 12 页，老板已经把车推出来了。\n「慢慢签，」他说，「你有四十年。」' };
      },
      haggle: () => ({ icon: 'bike', title: '便宜了一块', text: '「行，99 万 9999。」\n老板说，这正好是一个钱包能装下的最多的钱。你没有这么多。他说没关系，他也没见过。' }),
      leave: () => ({ icon: 'bike', title: '你转身走了', text: '你走到门口，回头看了一眼。\n老板正在给橱窗里那辆车贴价签，上面写着「一百万零一」。' }),
      ride(ctx) {
        ctx.attrUp('courage');
        return { icon: 'bike', title: '试骑了一圈', text: '你骑出店门十米，老板追了十米。你骑回来，他也跑回来。\n他喘着气贴了张纸：「试骑押金：一百万」。勇气+1。' };
      },
      no: () => ({ icon: 'bike', title: '走路也挺好', text: '你走出店门，一个小孩骑着同款车从你身边过去了。\n他按了两下车铃。' }),
    },
  },
  {
    id: 'town_food',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'town',
    weight: (ctx) => (ctx.tflag('foodie') ? 9 : 3),
    run(ctx) {
      ctx.vars.f = ctx.pick(ctx.R.food);
      ctx.bondAll(3);
      if (ctx.tflag('foodie') && ctx.chance(0.5)) {
        ctx.money(500);
        return { icon: 'bowl', title: '大胃王挑战成功', text: '店门口贴着：「30 分钟吃完 5 份{f}，免单，再奖 500。」\n你用了 18 分钟。老板把你的照片贴上了墙，墙上只有你一张。' };
      }
      ctx.money(-200);
      const [title, text] = ctx.pick([
        ['吃到了当地特产', '你点了一份{f}。{lead}尝了一口，把整个盘子端走了。\n你又点了一份，吃之前先护住了盘子。'],
        ['老板娘多给了一份', '老板娘看你们饿得可怜，多给了一份{f}。\n结账的时候你发现，多给的那份也算钱了。'],
        ['排了一小时的网红店', '你排了一个小时队，吃到了传说中的{f}。\n味道和隔壁不用排队的那家一样，隔壁那家是同一个老板。'],
      ]);
      return { icon: 'bowl', title, text };
    },
  },

  // ═════════════ 宝可梦中心 ═════════════
  {
    id: 'town_center',
    type: 'travel',
    repeat: true,
    max: 5,
    group: 'center',
    weight: 9,
    run(ctx) {
      const n = visitCenter(ctx);
      ctx.bondAll(2);
      const g = ctx.R.gyms[Math.min(7, ctx.tier)];
      const rumor =
        ctx.tier < 8
          ? ctx.pick([
              `大厅里一个训练家在叹气：「${leaderName(g)}用${T(g.type)}属性，我输了五次了。」\n说完他又去排队治疗了。`,
              '护士叮嘱你：「去{town}的话，多带几瓶伤药。上一个没带的，现在在我们这儿打工。」',
              `布告栏上贴着一张纸：「${g.name}擅长${T(g.type)}属性。别问我是怎么知道的。」`,
              '二楼楼梯口拉着警戒线，牌子上写着「施工中」。\n护士说，二楼从她来上班那天起就在施工。',
            ])
          : '大厅的电视在放联盟的比赛。解说员刚说完冠军之路很难走，门口就爬进来一个从冠军之路下来的训练家。';
      const deja = n >= 2 && !ctx.flag('trTwins') ? '\n这位护士，你好像在哪儿见过。' : '';
      return {
        icon: 'cross',
        title: ctx.pick(['在宝可梦中心歇了一晚', '叮叮叮叮——叮叮', '宝可梦中心']),
        text: `护士把精灵球放进机器，机器响了一串「叮叮叮叮——叮叮」，全队都治好了。\n${rumor}${deja}`,
      };
    },
  },
  {
    id: 'travel_nurse_twins',
    type: 'travel',
    group: 'center',
    weight: 30,
    // 之前进过 2 次，这一次就是第 3 次
    when: (ctx) => (ctx.flag(CENTER) || 0) >= 2,
    run(ctx) {
      const n = visitCenter(ctx);
      ctx.set('trTwins');
      ctx.achieve('nurse_twins');
      const pal = ctx.run.region === 'unova' ? ctx.nm('531') : ctx.run.region === 'kalos' ? ctx.nm('040') : ctx.nm('113');
      return {
        icon: 'cross',
        title: '护士小姐都长一样',
        text: `第 ${n} 次走进宝可梦中心，你终于确定了：每个城镇的护士都长得一模一样。发型一样，声音一样，鞠躬的角度也一样。\n旁边的${pal}也一样。`,
        choices: [
          { key: 'ask', label: '问她是不是双胞胎' },
          { key: 'intern', label: '申请当实习生（结束旅程）', tag: '结局' },
          { key: 'pretend', label: '假装没发现' },
        ],
      };
    },
    on: {
      ask(ctx) {
        return { icon: 'cross', title: '是表姐妹', text: `「是表姐妹。」她从柜台底下抽出一张合影，上面有四十个她。「这是过年。」\n她顺手塞给你${ctx.give('potion', 2)}：「别到处说。」` };
      },
      intern(ctx) {
        ctx.end('nurse');
        return { icon: 'cross', title: '你递了实习申请', text: '护士长接过你的申请表。护士长也长这样。\n她递给你一份合同。第一条你看了三遍，然后签了字。' };
      },
      pretend: () => ({ icon: 'cross', title: '你什么都没发现', text: '你点点头，接过精灵球往外走。\n走到门口回头看了一眼，柜台后面站着两个她，冲你一起鞠躬。' }),
    },
  },
  {
    id: 'travel_pc_box',
    type: 'travel',
    group: 'center',
    weight: (ctx) => (ctx.run.box.length ? 6 : 4),
    run(ctx) {
      visitCenter(ctx);
      return {
        icon: 'list',
        title: '「某人的电脑」',
        text: '宝可梦中心角落有台电脑，开机画面写着「某人的电脑」。\n旁边一个大叔对着屏幕感叹：「科技真厉害，宝可梦都能存成数据了！」护士说他每天都来感叹一次。',
        choices: [
          { key: 'ask', label: '问宝可梦到底存在哪' },
          { key: 'items', label: '翻翻道具箱' },
          { key: 'rename', label: '把箱子改名叫「别看」' },
        ],
      };
    },
    on: {
      ask(ctx) {
        ctx.achieve('pc_box');
        return { icon: 'phone', title: '存在{prof}那里', text: '护士说存在{prof}那里。你打给{prof}，{prof}说存在电脑里。你再问护士，护士让你问{prof}。\n挂电话前，{prof}那边传来很响的打呼声。{prof}说：「不是我。」' };
      },
      items(ctx) {
        return { icon: 'potion', title: '道具箱里有瓶伤药', text: `道具箱里有${ctx.give('potion')}。存入时间是你出发的前一天，存入人是你。\n你不记得自己干过这件事。` };
      },
      rename: () => ({ icon: 'pen', title: '1 号箱改名叫「别看」', text: '你把 1 号箱的名字改成了「别看」。\n第二天再开电脑，箱子名字后面多了一行小字：「已看。——{prof}」' }),
    },
  },
  {
    id: 'life_sick',
    type: 'travel',
    group: 'center',
    weight: 3,
    when: (ctx) => ctx.alive.length >= 1,
    run(ctx) {
      visitCenter(ctx);
      const m = ctx.member() || ctx.lead();
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'cross',
        title: '{m}得了宝可病毒',
        text: '你带{m}去宝可梦中心做检查。护士看完报告，表情很严肃：「它感染了宝可病毒。」\n诊台上的{m}看起来比你精神。',
        choices: [
          { key: 'cry', label: '当场哭出来' },
          { key: 'me', label: '问会不会传染给你' },
          { key: 'more', label: '问能不能多染几只' },
        ],
      };
    },
    on: {
      cry(ctx) {
        ctx.bond(byUid(ctx, ctx.data.uid) || ctx.lead(), 10);
        ctx.train(1);
        return { icon: 'heart', title: '是好事', text: '护士等你哭完，递来一张纸巾：「这是好事。染上的宝可梦长得更快。」\n你又哭了一次。全队变强了一点。' };
      },
      me(ctx) {
        ctx.train(1);
        return { icon: 'cross', title: '不会传染给你', text: '「不会。」护士合上报告，「你长不快的。」\n全队变强了一点。' };
      },
      more(ctx) {
        ctx.train(1);
        ctx.bondAll(2);
        return { icon: 'cross', title: '全队都染上了', text: '「不用特意染，它自己会传。」\n第二天早上，全队都染上了，排着队打喷嚏。全队变强了一点。' };
      },
    },
  },

  // ═════════════ 日常 ═════════════
  {
    id: 'life_lost',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'life',
    weight: (ctx) => (ctx.tflag('lost') ? 10 : 2),
    run(ctx) {
      if (ctx.tflag('lost') && ctx.chance(0.35)) {
        visitCenter(ctx);
        return { icon: 'compass', title: '走回了宝可梦中心', text: '你照着地图走了一整天，推开一扇门，是昨天住过的那家宝可梦中心。\n护士接过精灵球：「欢迎回来。」她看起来一点也不意外。' };
      }
      if (ctx.chance(0.5)) {
        return { icon: 'home', title: '误闯别人的秘密基地', text: `你在{place}绕了三圈，钻进一个树洞。里面摆着桌子和垫子，墙上贴着海报。\n桌上留着${ctx.give(randomItem(ctx))}和一张字条：「拿了东西记得关门。」` };
      }
      meet(ctx, ctx.wild());
      return { icon: 'compass', title: '迷路时遇到了{w}', text: `「这棵树是不是见过？」你第四次经过同一棵树，树后面探出来一只{w}。\n它看起来也迷路了。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
    },
    on: wildOn,
  },
  {
    id: 'life_mom',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'life',
    weight: 3,
    run(ctx) {
      const poor = ctx.run.money < 500;
      return {
        icon: 'phone',
        title: '妈妈打来了电话',
        text: '「{player}，吃饭了没？衣服够不够？对了，你的零花钱妈帮你存着呢，要存多少就说。」',
        choices: [
          { key: 'money', label: '「妈，我缺钱。」' },
          { key: 'save', label: '让她帮我存一点', disabled: poor, note: poor ? '没什么好存的' : '' },
          { key: 'busy', label: '「在忙，先挂了！」' },
        ],
      };
    },
    on: {
      money(ctx) {
        const m = ctx.money(1000 + ctx.tier * 500);
        return { icon: 'coin', title: `妈妈转来了 ${m} 金币`, text: '「省着点花。」\n过了一会儿又来一条语音：「不够再说。」\n又过了一会儿：「不够也省着点。」' };
      },
      save(ctx) {
        const amt = Math.floor((ctx.run.money * 0.3) / 100) * 100;
        ctx.money(-amt);
        return { icon: 'home', title: `存了 ${amt} 金币`, text: `你转给妈妈 ${amt} 金币。第二天她发来一张照片：她用这笔钱给你买了一个和真的一样大的卡比兽玩偶，摆在你房间里。\n你的床在玩偶下面。` };
      },
      busy: () => ({ icon: 'phone', title: '你挂了电话', text: '五分钟后，{prof}打来电话：「你妈让我问你，吃饭了没？」' }),
    },
  },
  {
    id: 'life_campfire',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: 4,
    run(ctx) {
      ctx.bondAll(6);
      const fire = typed(ctx, 'fire');
      const opts = [
        ['篝火边的鬼故事', '你讲了一个鬼故事，讲得特别好。\n讲完以后大家都睡着了，只有你一个人睁着眼睛坐到天亮。'],
        ['睡袋里挤满了', '夜里有点冷，宝可梦一只接一只钻进你的睡袋。\n早上你在睡袋外面醒来，睡袋里很热闹。'],
        ['对着流星许了个愿', '你躺在草地上看星星，看见一颗流星，赶紧许了个愿。\n流星在天上拐了个弯，飞走了。是一只会飞的宝可梦。运气+1。'],
      ];
      if (fire) opts.push(['不用火柴', `你翻遍背包也没找到火柴。${ctx.mn(fire)}打了个喷嚏，营火着了。\n你的帐篷也着了。`]);
      const [title, text] = ctx.pick(opts);
      if (title === '对着流星许了个愿') ctx.attrUp('luck');
      return { icon: 'flame', title, text };
    },
  },
  {
    id: 'life_scam',
    type: 'travel',
    group: 'life',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const sees = ctx.tflag('honest') || ctx.attr('wisdom') >= 7;
      const intro = '一个大叔在你面前「哎哟」一声倒下：「你的宝可梦撞了我的呆呆兽！赔钱！」\n他的呆呆兽坐在旁边打哈欠。';
      if (sees) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '你识破了碰瓷', text: `${intro}\n你说：「图鉴上写着，呆呆兽挨了打，要过五秒才知道疼。我们等五秒。」\n五秒过去，呆呆兽又打了个哈欠。大叔扶起它就跑。` };
      }
      const m = ctx.money(-Math.min(ctx.run.money, 500 + ctx.tier * 200));
      return { icon: 'angry', title: `被碰瓷了，赔了 ${m} 金币`, text: `${intro}\n你稀里糊涂地赔了钱。第二天，你在另一个路口看见了同一个大叔、同一只呆呆兽，和一个正在掏钱的小孩。` };
    },
  },
  {
    id: 'life_granny',
    type: 'travel',
    group: 'life',
    weight: 3,
    run() {
      return {
        icon: 'hand',
        title: '老奶奶的袋子在动',
        text: '一位老奶奶提着两大袋东西，走三步歇一步。\n其中一个袋子在动。',
        choices: [
          { key: 'help', label: '帮她提回家' },
          { key: 'no', label: '还要赶路' },
        ],
      };
    },
    on: {
      help(ctx) {
        ctx.attrUp('charm');
        const g = ctx.R.gyms[Math.min(7, ctx.tier)];
        const got = ctx.give(ctx.tier >= 3 ? 'superpotion' : 'potion', 2);
        return { icon: 'smile', title: '老奶奶家在山顶', text: `她家在山顶，会动的那袋里是她的${ctx.nm('133')}，一路都在挠袋子。\n她塞给你${got}：「见到${g.name}，替我说一声，三个月没给奶奶打电话了。」` };
      },
      no: () => ({ title: '你从她身边走过', text: '走出去一段，你回头看见一个小孩帮她提起了袋子。\n会动的那个袋子挠了他一下。' }),
    },
  },
  {
    id: 'life_influencer',
    type: 'travel',
    group: 'life',
    weight: 4,
    minCh: 1,
    run(ctx) {
      const k = karpOf(ctx);
      ctx.data.karp = !!k;
      return {
        icon: 'camera',
        title: '把今天拍成了视频',
        text: k
          ? `你用手机拍了一整天，剪出来 3 分钟。其中 2 分半是${ctx.mn(k)}在跳，剩下半分钟它也在跳。`
          : '你用手机拍了一整天，剪出来 3 分钟：{lead}在吃东西，{lead}在睡觉，{lead}在吃东西。',
        choices: [
          { key: 'post', label: '原样发到网上' },
          { key: 'music', label: '配上很燃的音乐再发' },
          { key: 'delete', label: '删掉' },
        ],
      };
    },
    on: {
      post(ctx) {
        ctx.achieve('streamer');
        ctx.set('trVlog');
        return { icon: 'camera', title: '播放量 12', text: `播放量 12。7 次是你自己点的，3 次是你妈。\n剩下 2 次留了一条评论：「${ctx.data.karp ? '它什么时候进化？' : '它吃的什么牌子？'}」` };
      },
      music(ctx) {
        ctx.achieve('streamer');
        ctx.set('trVlog');
        ctx.attrUp('charm');
        return { icon: 'camera', title: '配乐比视频火', text: '你配了一首很燃的歌。播放量 300，评论区全在问这首歌叫什么。\n没有一个人提到{lead}。魅力+1。' };
      },
      delete: (ctx) => ({ title: '你删掉了视频', text: `你删掉了视频，又清空了回收站。\n三年后，有人靠拍${ctx.data.karp ? '鲤鱼王跳' : '宝可梦吃东西'}买了房。你想起了这件事。` }),
    },
  },
  {
    id: 'travel_viral',
    type: 'travel',
    group: 'vlog',
    weight: 30,
    when: (ctx) => !!ctx.flag('trVlog'),
    run(ctx) {
      const k = karpOf(ctx);
      if (k) {
        ctx.data.uid = k.uid;
        ctx.vars.k = ctx.mn(k);
        return {
          icon: 'camera',
          title: '视频火了',
          text: '你那条《带着一只鲤鱼王挑战联盟》上了热门，播放量 380 万。\n评论区只有一个问题：「它什么时候进化？」平台发来消息：「请保持更新。」',
          choices: [
            { key: 'quit', label: '专心当 UP 主（结束旅程）', tag: '结局' },
            { key: 'evolve', label: '直播{k}进化', hidden: !ctx.canEvolve(k) },
            { key: 'keep', label: '继续旅行，顺便更新' },
          ],
        };
      }
      return {
        icon: 'camera',
        title: '视频火了，主角不是你',
        text: '你上一条视频突然火了：{lead}吃东西那 3 秒被做成了表情包，转发了 120 万次。\n你本人出镜 0 秒。',
        choices: [
          { key: 'quit', label: '专心当 UP 主（结束旅程）', tag: '结局' },
          { key: 'ad', label: '接一条广告' },
          { key: 'keep', label: '继续旅行，顺便更新' },
        ],
      };
    },
    on: {
      quit(ctx) {
        ctx.end('streamer');
        const k = karpOf(ctx);
        if (k) {
          ctx.vars.k = ctx.mn(k);
          return { icon: 'camera', title: '你买了一盏补光灯', text: '你买了补光灯、三脚架和一个大鱼缸，把旅行改成了「每周更新」。\n{k}在鱼缸里跳了一下，弹幕刷了一屏「来了来了」。' };
        }
        return { icon: 'camera', title: '你买了一只鲤鱼王', text: '你找路边卖鲤鱼王的大叔买了一只，开了个新系列。\n粉丝说这个选题很新鲜。大叔说这个选题他见过十几个。' };
      },
      evolve(ctx) {
        const k = byUid(ctx, ctx.data.uid) || karpOf(ctx);
        const r = k && ctx.evolveNext(k);
        if (!r) return { icon: 'camera', title: '它跳了一下', text: '它跳了一下。\n弹幕刷满了一屏：「但是什么也没有发生」。' };
        return { icon: 'sparkle', title: '直播间进化了', text: `直播到第 40 分钟，它发出一道白光，变成了${ctx.nm(r.to)}。\n在线人数从 8 万掉到了 300。评论区：「退钱。」` };
      },
      keep(ctx) {
        const m = ctx.money(2000);
        ctx.attrUp('charm');
        return { icon: 'coin', title: `收到了 ${m} 金币`, text: '平台给你打了一笔创作激励。你每天赶路前拍十分钟，粉丝涨到了 2 万。\n其中一个是{rival}的小号，天天在评论区骂你。' };
      },
      ad(ctx) {
        const m = ctx.money(3500);
        return { icon: 'coin', title: `收到了 ${m} 金币`, text: '甲方是路边卖鲤鱼王的大叔。你念完口播，他付了 3000，又多塞了 500：「下次别提我名字。」' };
      },
    },
  },
  {
    id: 'life_dream',
    type: 'travel',
    group: 'life',
    weight: 4,
    when: (ctx) => ctx.run.legacy.length > 0 || ctx.run.pastSelves.length > 0,
    run(ctx) {
      ctx.attrUp('luck');
      const leg = ctx.alive.find((m) => m.origin === 'legacy');
      if (leg) {
        ctx.bond(leg, 15);
        ctx.vars.m = ctx.mn(leg);
        return { icon: 'bubble', title: '梦见了上辈子', text: '你梦见上辈子当了冠军，{m}站在你旁边，比现在胖一圈。\n醒来的时候，{m}正压在你胸口上。确实胖了一圈。运气+1。' };
      }
      return { icon: 'bubble', title: '这条路好像走过', text: '你梦见自己走过这条路，在前面那块石头上摔了一跤。\n第二天走到那里，你特意绕开了石头，一脚踩进了旁边的坑。运气+1。' };
    },
  },
  {
    id: 'life_bridge',
    type: 'travel',
    group: 'road',
    weight: 3,
    run(ctx) {
      const water = typed(ctx, 'water');
      const fly = ctx.alive.find((m) => SPECIES[m.sp].types.includes('flying') && SPECIES[m.sp].stats.reduce((a, b) => a + b, 0) >= 400) || null;
      const specials = [];
      if (water) specials.push({ key: 'swim', label: `让${ctx.mn(water)}驮你游过去`, uid: water.uid });
      if (fly) specials.push({ key: 'fly', label: `让${ctx.mn(fly)}带你飞过去`, uid: fly.uid });
      if (ctx.has('bike')) specials.push({ key: 'bike', label: '骑车冲过去' });
      const sp = specials.length ? ctx.pick(specials) : null;
      ctx.data.who = sp && sp.uid ? sp.uid : null;
      return {
        icon: 'compass',
        title: '桥断了',
        text: '前面的木桥被冲断了，河水哗哗地流。\n断口那头立着一块牌子：「桥已断，请绕行。」牌子是新的，桥是旧的。',
        choices: [sp && { key: sp.key, label: sp.label }, { key: 'around', label: '老老实实绕路' }, { key: 'jump', label: '助跑，跳过去' }].filter(Boolean),
      };
    },
    on: {
      swim(ctx) {
        const m = byUid(ctx, ctx.data.who) || ctx.lead();
        ctx.bond(m, 6);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'wave', title: '游过了河', text: '你趴在{m}背上过了河。上岸以后它甩了甩身上的水，你又湿了一遍。' };
      },
      fly(ctx) {
        const m = byUid(ctx, ctx.data.who) || ctx.lead();
        ctx.bond(m, 6);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'feather', title: '飞过了河', text: '{m}驮着你飞过了河。起飞很稳，降落不太稳，你在对岸的草地上滚了三圈。' };
      },
      bike(ctx) {
        ctx.attrUp('courage');
        return { icon: 'bike', title: '车过去了', text: '你骑车冲到断口，用力一蹬。车过去了，你没过去。\n你在河里漂了一段，被一个钓鱼佬钓了上来。他看起来很失望。勇气+1。' };
      },
      around(ctx) {
        meet(ctx, ctx.wild());
        return { title: '绕路时遇到了{w}', text: `绕路多走了半天。走到一半，路边跳出来一只{w}。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
      },
      jump(ctx) {
        if (ctx.attr('courage') >= 7 && ctx.chance(0.7)) {
          ctx.attrUp('courage');
          return { icon: 'wind', title: '你跳过去了', text: '你在空中划了一道弧线，落在了对岸。\n宝可梦们在精灵球里跟着你一起过来了，它们没得选。勇气+1。' };
        }
        const lost = ctx.has('potion');
        if (lost) ctx.take('potion');
        return { icon: 'drop', title: '你掉进了河里', text: `「扑通。」你被冲到下游，爬上岸的时候浑身是水。${lost ? '\n背包里少了一瓶伤药。下游一只宝可梦捡到了它，研究了半天不知道怎么用。' : ''}` };
      },
      ...wildOn,
    },
  },
  {
    id: 'life_airhead',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'life',
    weight: (ctx) => (ctx.tflag('airhead') ? 9 : 0.5),
    run(ctx) {
      const opts = [
        ['和稻草人问路', '你向一个人问路，聊了二十分钟，才发现他是稻草人。\n稻草人指的路是对的。', null],
        ['地图拿反了', '你一直觉得这张地图画错了，直到一个小孩帮你把它转了半圈。', null],
        ['在商店排错了队', '你在宝可梦中心排了半小时队，轮到你的时候，店员问你要买什么。\n你排的是商店的队。', null],
      ];
      if (ctx.has('ball', 2)) opts.push(['对着石头扔了精灵球', `你看见一块很像${ctx.nm('074')}的石头，扔了一个精灵球，没反应。你又扔了一个。\n路过的人告诉你，旁边那块才是。`, 'ball']);
      if (ctx.has('potion')) opts.push(['把伤药喝了', '你口渴，拿起一瓶就喝。是伤药。\n你现在是全队最健康的。', 'potion']);
      const [title, text, cost] = ctx.pick(opts);
      if (cost === 'ball') ctx.take('ball', 2);
      if (cost === 'potion') ctx.take('potion');
      return { icon: 'swirl', title, text };
    },
  },
  {
    id: 'life_unlucky',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'life',
    weight: (ctx) => (ctx.tflag('unlucky') ? 8 : 1),
    run(ctx) {
      ctx.attrUp('courage');
      const [title, text] = ctx.pick([
        ['被鸟宝可梦拉了一头', '你抬头看了一眼天空。这是你今天犯的最大的错误。'],
        ['鞋留在了泥坑里', `你一脚踩进泥坑，拔出来的时候，鞋留在了坑里。\n一只${ctx.nm('339')}把鞋拖走了。`],
        ['自动门不给你开', `宝可梦中心的自动门对你不开。你站了十分钟，后面飘来一只${ctx.nm('092')}，门开了。`],
        ['晴天被雷劈了', '晴天，一道雷劈在你脚边。你的头发竖了一整天，{lead}一直想往上爬。'],
      ]);
      return { icon: 'storm', title, text: `${text}\n勇气+1。` };
    },
  },
  {
    id: 'life_fan',
    type: 'travel',
    group: 'life',
    weight: 3,
    minCh: 4,
    run(ctx) {
      ctx.attrUp('charm');
      return { icon: 'pen', title: '有人认出了你', text: `一个小孩拦住你：「你是不是拿了 ${ctx.tier} 枚徽章的那个{player}？」\n你点头。他掏出笔，请{lead}在他帽子上按了个印，走了。全程没看你。` };
    },
  },
  {
    id: 'life_cook',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: (ctx) => (ctx.tflag('foodie') ? 6 : 3),
    run(ctx) {
      return {
        icon: 'pan',
        title: '今晚你做饭',
        text: '今天轮到你做饭。宝可梦们排成一排坐好，看着你和那口锅。\n背包里能吃的东西不多，能放进锅里的东西很多。',
        choices: [
          { key: 'recipe', label: '照着菜谱做' },
          { key: 'all', label: '把背包倒进锅里' },
          { key: 'taste', label: '凭自己的舌头调味', hidden: !ctx.tflag('foodie') },
        ],
      };
    },
    on: {
      recipe(ctx) {
        if (ctx.chance(0.55 + ctx.attr('wisdom') * 0.03)) {
          ctx.bondAll(5);
          return { icon: 'bowl', title: '一锅普通的炖菜', text: '你照着菜谱一步一步做，做出了一锅普通的炖菜。\n大家吃得很干净，{lead}把锅也舔了。' };
        }
        return darkDish(ctx, '你照着菜谱做的。菜谱上写「盐一小勺」，你看成了「盐一小桶」。');
      },
      all(ctx) {
        const parts = [];
        if (ctx.has('berry')) {
          ctx.take('berry');
          parts.push('橙橙果');
        }
        if (ctx.has('potion')) {
          ctx.take('potion');
          parts.push('一瓶伤药（喷了三下）');
        }
        parts.push('半块不知道哪天的饭团');
        return darkDish(ctx, `你没挑，把背包里的东西全倒进了锅里：${parts.join('、')}。`);
      },
      taste(ctx) {
        if (ctx.chance(0.5)) {
          ctx.bondAll(8);
          return { icon: 'bowl', title: '宝可梦们排队要第二碗', text: '你尝一口，加一把；再尝一口，再加一把。最后那锅东西你自己都叫不出名字。\n宝可梦们吃完排起了队，要第二碗。' };
        }
        return darkDish(ctx, '你尝一口，加一把；再尝一口，再加一把。你的舌头说可以了。');
      },
    },
  },
  {
    id: 'walk_plain',
    type: 'travel',
    repeat: true,
    group: 'life',
    weight: 1,
    run(ctx) {
      const [title, text] = ctx.pick([
        ['什么都没发生的一天', '今天什么都没发生。你们走了 20 公里，{lead}追了一下午蝴蝶，没追上。'],
        ['一个训练家都没遇到', '一路上一个训练家都没遇到。你有点不习惯，故意在草丛边上站了一会儿。'],
        ['拍了 40 张照片', '{place}的风景很好。你拍了 40 张照片，每一张都有{lead}的后脑勺。'],
        ['「别进草丛！」', '一个老爷爷冲过来喊：「别进草丛！很危险！」\n你说你有宝可梦。他想了想：「那也别进。」你们绕着草丛走了一天。'],
      ]);
      return { icon: 'compass', title, text };
    },
  },

  // ═════════════ 宝可梦 ═════════════
  {
    id: 'bond_groom',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: 4,
    run(ctx) {
      const m = ctx.member() || ctx.lead();
      const pro = ctx.flag('groomer');
      ctx.bond(m, pro ? 14 : 8);
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'heart',
        title: '给{m}梳毛',
        text: pro
          ? '你给{m}梳了半小时。手法是小时候帮奶奶照顾宝可梦时学的。\n梳到一半，{m}翻了个身，把肚子也交了出来。'
          : ctx.pick([
              '你给{m}梳毛。它的毛（或者鳞片，或者壳）不太配合。\n梳完，梳子比它更需要洗。',
              '{m}把梳子叼到你面前，放下，又往前推了推。\n你梳了二十分钟，它推了二十分钟。',
            ]),
      };
    },
  },
  {
    id: 'bond_gift',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: (ctx) => 2 + (ctx.alive.some((m) => m.bond >= 60) ? 2 : 0),
    run(ctx) {
      const m = ctx.alive.slice().sort((a, b) => (b.bond || 0) - (a.bond || 0))[0];
      ctx.vars.m = ctx.mn(m);
      return { icon: 'gift', title: '{m}送了你礼物', text: `早上醒来，枕头边放着${ctx.give(randomItem(ctx))}。{m}待在旁边，假装在看别处。\n前天放的是一块石头，昨天是你的袜子。今天进步了。` };
    },
  },
  {
    id: 'bond_starter',
    type: 'travel',
    group: 'bond',
    weight: 3,
    minCh: 3,
    when: (ctx) => !!ctx.starter(),
    run(ctx) {
      const s = ctx.starter();
      ctx.bond(s, 12);
      ctx.vars.s = ctx.mn(s);
      return { icon: 'phone', title: '{prof}打电话来问{s}', text: '{prof}打来电话，问{s}吃得好不好、睡得好不好、最近长没长个子，问了二十分钟。\n挂电话之前，{prof}想起来问你：「对了，你叫什么来着？」' };
    },
  },
  {
    id: 'bond_jealous',
    type: 'travel',
    group: 'bond',
    weight: 2,
    when: (ctx) => ctx.alive.length >= 3,
    run(ctx) {
      const [a, b] = ctx.shuffle(ctx.alive).slice(0, 2);
      ctx.data.a = a.uid;
      ctx.data.b = b.uid;
      ctx.vars.a = ctx.mn(a);
      ctx.vars.b = ctx.mn(b);
      const poor = ctx.run.money < 100;
      return {
        icon: 'angry',
        title: '{b}吃醋了',
        text: '你摸了摸{a}的头。{b}看见了，转过身去，用后背对着你。\n{a}往你手底下又凑了凑。',
        choices: [
          { key: 'both', label: '一手摸一个' },
          { key: 'snack', label: '掏零食收买（100 金币）', disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'fight', label: '让它们自己解决' },
        ],
      };
    },
    on: {
      both(ctx) {
        ctx.bondAll(3);
        ctx.vars.a = ctx.mn(byUid(ctx, ctx.data.a) || ctx.lead());
        ctx.vars.b = ctx.mn(byUid(ctx, ctx.data.b) || ctx.lead());
        return { title: '一手一个', text: '你左手摸{a}，右手摸{b}，摸了半小时。\n两只都睡着了，你的两只手都麻了。' };
      },
      snack(ctx) {
        ctx.money(-100);
        ctx.bondAll(4);
        return { title: '零食解决一切', text: '你掏出零食，两只立刻忘了刚才的事，凑在一起吃。\n吃完以后，它们一起转过身去，用后背对着你。意思是还要。' };
      },
      fight(ctx) {
        ctx.train(1);
        return { title: '它们打了一架', text: '你去打了桶水回来，两只都躺在地上喘气，谁也没赢。\n第三只在旁边当裁判。大家都变强了一点。' };
      },
    },
  },
  {
    id: 'travel_no_ball',
    type: 'travel',
    group: 'bond',
    weight: 2.5,
    run(ctx) {
      const m = ctx.member() || ctx.lead();
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'ball',
        title: '{m}不肯进精灵球',
        text: '你举起精灵球，{m}往旁边一闪。你再举，它再闪。\n你试了 20 次，红光一次都没打中它。',
        choices: [
          { key: 'let', label: '随它在外面走' },
          { key: 'sleep', label: '等它睡着再收' },
          { key: 'self', label: '对自己按一下示范' },
        ],
      };
    },
    on: {
      let(ctx) {
        const m = byUid(ctx, ctx.data.uid) || ctx.lead();
        ctx.bond(m, 10);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'heart', title: '{m}在外面走', text: '从那天起，{m}走在你旁边，精灵球待在背包里。\n下雨的时候，它会钻到你的伞底下，把你挤出去。' };
      },
      sleep(ctx) {
        const m = byUid(ctx, ctx.data.uid) || ctx.lead();
        ctx.bond(m, 5);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'zzz', title: '它在梦里躲开了', text: '你等到半夜，对准{m}按下按钮。\n它在梦里翻了个身，躲开了。翻回来的时候，脑袋枕在了你的手上。' };
      },
      self(ctx) {
        ctx.vars.m = ctx.mn(byUid(ctx, ctx.data.uid) || ctx.lead());
        return { icon: 'ball', title: '你示范了一下', text: '你把精灵球对准自己，按下按钮。红光打在你身上，什么也没发生。\n{m}看完，往后退了两步。' };
      },
    },
  },
  // ═════════════ 特训 ═════════════
  {
    id: 'train_waterfall',
    type: 'travel',
    group: 'train',
    weight: 3,
    run(ctx) {
      const water = typed(ctx, 'water');
      ctx.data.uid = water ? water.uid : null;
      return {
        icon: 'drop',
        title: '瀑布底下站着个人',
        text: '一道瀑布从三十米高的地方砸下来。瀑布底下站着一个空手道王，听说已经站了三年。',
        choices: [
          { key: 'train', label: '带大家站到瀑布底下' },
          { key: 'ask', label: '问他为什么站三年' },
          water && { key: 'climb', label: `让${ctx.mn(water)}游上瀑布` },
        ].filter(Boolean),
      };
    },
    on: {
      train(ctx) {
        ctx.train(1);
        ctx.attrUp('courage');
        return { icon: 'dumbbell', title: '在瀑布底下站了一天', text: '你们站了一整天。第二天全身酸疼，走路都是斜的。\n全队变强了。勇气+1。' };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'drop', title: '他忘了怎么出来', text: `「一开始是修行。」他想了想，「后来水太大，忘了怎么出来。」\n你把他拉了出来。他送给你${ctx.give(randomItem(ctx))}。` };
      },
      climb(ctx) {
        const m = byUid(ctx, ctx.data.uid) || ctx.lead();
        ctx.bond(m, 8);
        ctx.train(1);
        ctx.vars.m = ctx.mn(m);
        if (m && m.sp === '129') {
          return { icon: 'wave', title: '它跳了一下午', text: '{m}冲着瀑布跳了一下午，一次也没上去。\n空手道王在瀑布底下看完，自己走了出来：「我也该回家了。」全队变强了。' };
        }
        return { icon: 'wave', title: '它游上了瀑布顶', text: '{m}逆着瀑布冲了上去，在顶上冲你叫了一声。\n然后它下不来了。你绕山路走了一个小时去接它。全队变强了。' };
      },
    },
  },
  {
    id: 'train_master',
    type: 'travel',
    group: 'train',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const cost = 1500 + ctx.tier * 300;
      ctx.data.cost = cost;
      const poor = ctx.run.money < cost;
      return {
        icon: 'dumbbell',
        title: '山脚下的老师傅',
        text: `山脚下的小屋里住着一位老师傅。他看了看你的宝可梦：「底子不错，火候不够。交 ${cost} 金币，我教你三天。」\n门口挂着牌子：「概不退款」。`,
        choices: [
          { key: 'pay', label: `拜师（${cost} 金币）`, disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'beg', label: '「师傅，我没钱……」' },
          { key: 'who', label: '问他教过谁' },
        ],
      };
    },
    on: {
      pay(ctx) {
        ctx.money(-(ctx.data.cost || 1500));
        ctx.train(1);
        return { icon: 'dumbbell', title: '修行了三天', text: '三天里你每天四点起床，挑水、劈柴、陪宝可梦对练。\n第四天你问什么时候开始教。他说：「已经教完了。」全队变强了。' };
      },
      beg(ctx) {
        if (ctx.attr('charm') >= 7 || ctx.chance(0.3)) {
          ctx.train(1);
          return { icon: 'smile', title: '老师傅松口了', text: '「……罢了，看你顺眼。」他免费教了你三天。\n第四天他递给你一张单子，上面是这三天的饭钱。全队变强了。' };
        }
        return { title: '门关上了', text: '「没钱就去挣！」门「砰」地关上了。\n过了一会儿门又开了，他递出来一个饭团：「挣完再来。」' };
      },
      who: () => ({ title: '他教过冠军', text: '「你们这儿的冠军，小时候也在我这交过钱。」\n他想了想：「没教会。」' }),
    },
  },

  // ═════════════ 路上的人 ═════════════
  {
    id: 'travel_karp_seller',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'npc',
    weight: (ctx) => [3, 10, 4][ctx.run.seen.travel_karp_seller || 0] ?? 4,
    run(ctx) {
      const poor = ctx.run.money < 500;
      const buy = { key: 'buy', label: '买一只（500 金币）', disabled: poor, note: poor ? '钱不够' : '' };
      if ((ctx.run.seen.travel_karp_seller || 0) <= 1) {
        return {
          icon: 'coin',
          title: '鲤鱼王推销员',
          text: '路边一个戴草帽的大叔拦住你，掀开脚边的水桶：「鲤鱼王，500 一只。」\n桶里的鲤鱼王一起跳了一下。大叔说：「看见没，多有活力。」',
          choices: [buy, { key: 'what', label: '问它以后会变成什么' }, { key: 'go', label: '转身就走' }],
        };
      }
      const bought = ctx.flag('trKarp');
      return {
        icon: 'coin',
        title: '鲤鱼王推销员又来了',
        text: bought
          ? '还是那个大叔，还是那个水桶。「哟，是你！上次那只进化了没？」\n没等你回答，他又掀开了桶：「这批更有活力。」'
          : '还是那个大叔，还是那个水桶。「上次你没买，我一直记着。」\n他掀开桶：「这批更有活力。」',
        choices: [buy, { key: 'learn', label: '跟大叔学做生意（结束旅程）', tag: '结局' }, { key: 'count', label: '问他一共卖了多少只' }],
      };
    },
    on: {
      buy: (ctx) => buyKarp(ctx, 500),
      buy450: (ctx) => buyKarp(ctx, 450),
      what(ctx) {
        const poor = ctx.run.money < 450;
        return {
          icon: 'coin',
          title: '说了就不灵了',
          text: '大叔左右看了看，压低声音：「会变成很厉害的东西。具体是什么，说了就不灵了。」\n停了两秒，他又说：「450。」',
          choices: [
            { key: 'buy450', label: '买一只（450 金币）', disabled: poor, note: poor ? '钱不够' : '' },
            { key: 'go', label: '转身就走' },
          ],
        };
      },
      go: () => ({ icon: 'coin', title: '你转身走了', text: '你走出去十步，大叔在后面喊：「350！」又走了十步：「200！」\n你走远了，听见他对下一个小孩说：「500 一只。」' }),
      learn(ctx) {
        ctx.end('karp_dealer');
        return { icon: 'coin', title: '你拜了大叔为师', text: '大叔眼睛亮了。他教了你一下午：怎么挑路口，怎么压低声音，什么时候喊 350。\n第二天，路边多了一个水桶。' };
      },
      count: (ctx) => ({ icon: 'coin', title: '这个月第 312 只', text: `大叔掏出一个小本子：「这个月第 312 只。」\n他翻了翻，${ctx.flag('trKarp') ? '「回头客，你是第一个。」' : '「退货的，0 只。没人知道该怎么退。」'}` }),
    },
  },
  {
    id: 'travel_trainer_school',
    type: 'travel',
    group: 'npc',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const e = typed(ctx, 'electric');
      ctx.data.uid = e ? e.uid : null;
      return {
        icon: 'book',
        title: '训练家学校请你上课',
        text: '路过训练家学校，老师看见你的徽章盒，非要你给学生上一节课。\n第一排的小孩举手：「电系宝可梦能带去游泳池吗？」全班 30 个人一起看着你。',
        choices: [
          { key: 'chart', label: '先讲属性克制' },
          { key: 'pool', label: '讲那次游泳池的事' },
          { key: 'stay', label: '留下来当老师（结束旅程）', tag: '结局' },
        ],
      };
    },
    on: {
      chart(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'book', title: '讲了 40 分钟属性克制', text: '你在黑板上画了一张 18 行 18 列的表。画到第 6 行，前排的小孩睡着了；画到第 12 行，你自己也画错了。\n智慧+1。' };
      },
      pool(ctx) {
        ctx.attrUp('charm');
        const e = byUid(ctx, ctx.data.uid);
        if (e) {
          ctx.vars.m = ctx.mn(e);
          return { icon: 'bolt', title: '前三排站了起来', text: '你讲了那次游泳池的事。讲到一半，教室后面的{m}「啪」地冒了个火花。\n前三排的小孩一起站了起来。魅力+1。' };
        }
        return { icon: 'bolt', title: '全班坐远了一点', text: '你讲了那次游泳池的事，讲得很细。\n下课以后，全班的电系宝可梦都被家长接走了。魅力+1。' };
      },
      stay(ctx) {
        ctx.end('trainer_school');
        return { icon: 'book', title: '你领到了工牌', text: '校长当场给你发了工牌和一盒粉笔。\n你在教案第一页写下：「第二课：游泳池。」又在下面画了一道闪电。' };
      },
    },
  },
  {
    id: 'travel_hikers',
    type: 'travel',
    group: 'npc',
    weight: (ctx) => (ctx.seg.habitats.some((h) => h === 'mountain' || h === 'cave') ? 5 : 1.5),
    run(ctx) {
      ctx.achieve('hiker');
      return {
        icon: 'mountain',
        title: '山男登山团',
        text: '山路上走来一队人，十二个，穿一样的格子衬衫，背一样的大包。\n领头的停下来冲你喊：「我是山男！」后面的人一个接一个：「我是山男！」「我是山男！」喊完一轮用了两分钟。',
        choices: [
          { key: 'join', label: '加入他们（结束旅程）', tag: '结局' },
          { key: 'climb', label: '跟着爬一段' },
          { key: 'shout', label: '喊回去：「我是{player}！」' },
        ],
      };
    },
    on: {
      join(ctx) {
        ctx.end('hiker');
        return { icon: 'mountain', title: '你是第十三个山男', text: '领头的给你发了一件格子衬衫。衬衫有点大，他说穿两年就合适了。\n队伍出发前又喊了一轮。这一轮多了一句。' };
      },
      climb(ctx) {
        ctx.train(1);
        return { icon: 'mountain', title: '跟着爬了三个小时', text: '到了山顶，每人掏出一个饭团，吃完又喊了一轮「我是山男！」，然后下山了。\n你腿软了两天。全队变强了。' };
      },
      shout(ctx) {
        const got = ctx.give(ctx.tier >= 3 ? 'revive' : 'potion', ctx.tier >= 3 ? 1 : 2);
        return { icon: 'smile', title: '山男们愣住了', text: `你喊：「我是{player}！」\n十二个人愣了三秒。领头的点点头：「好。」他们送了你${got}，接着赶路，走出去很远还在喊。` };
      },
    },
  },
  {
    id: 'travel_police',
    type: 'travel',
    group: 'npc',
    weight: 2.5,
    maxCh: 5,
    run() {
      return {
        icon: 'shield',
        title: '有人报警了',
        text: '一个外地游客看见你一个人在野外搭帐篷，报了警。\n警察骑着摩托赶来，查了你的训练家卡：「哦，训练家啊，那没事了。」走之前她又回头：「你多大？」',
        choices: [
          { key: 'ten', label: '「10 岁。」' },
          { key: 'mom', label: '「我妈知道的。」' },
          { key: 'villain', label: '问她管不管{villain}' },
        ],
      };
    },
    on: {
      ten(ctx) {
        return { icon: 'shield', title: '正是出门的年纪', text: `「嗯，正是出门的年纪。」她点点头，留下${ctx.give('potion', 2)}，骑着摩托走了。\n报警的游客站在原地，半天没说话。` };
      },
      mom(ctx) {
        return { icon: 'phone', title: '她打给了你妈', text: `她当场打给你妈。你妈在电话里说：「哦，{player}啊，没事，让孩子走吧。」\n警察挂了电话，从摩托后座掏出${ctx.give('berry', 2)}塞给你。` };
      },
      villain(ctx) {
        ctx.attrUp('courage');
        return { icon: 'shield', title: '她记在了本子上', text: '她掏出本子记了一笔：「{villain}……好，我们会关注的。」\n你走的时候，她正在给一只闯红灯的小拉达开罚单。勇气+1。' };
      },
    },
  },
  {
    id: 'travel_bag_check',
    type: 'travel',
    group: 'npc',
    weight: (ctx) => (ctx.has('bike') ? 5 : 2),
    minCh: 1,
    run(ctx) {
      ctx.vars.list = bagList(ctx);
      return {
        icon: 'bag',
        title: '保安要检查背包',
        text: '进城的时候，门口的保安让你把背包打开。\n他一样一样往外掏：{list}。他看看这堆东西，又看看你的背包：「怎么放进去的？」',
        choices: [
          { key: 'just', label: '「就这么放进去的。」' },
          { key: 'mom', label: '「背包是我妈买的。」' },
          { key: 'try', label: '「你要不要试试？」' },
        ],
      };
    },
    on: {
      just: () => ({ icon: 'bag', title: '他塞不回去', text: '保安把东西一样一样往回塞，塞到一半塞不进去了。他把剩下的递给你，你一下就塞进去了。\n他让你走了，自己对着空背包比划了半天。' }),
      mom: () => ({ icon: 'phone', title: '他打给了你妈', text: '保安打电话问你妈在哪买的。你妈想了很久：「楼下超市，打折的时候。」\n保安记下了地址。' }),
      try(ctx) {
        return { icon: 'bag', title: '保安也试了试', text: `保安把自己的午饭、对讲机和一把折叠椅塞了进去，背包还是那么大。\n他沉默了很久，给你放了行，还送了你${ctx.give(randomItem(ctx))}。` };
      },
    },
  },
  {
    id: 'travel_name_rater',
    type: 'travel',
    group: 'npc',
    weight: 2.5,
    run() {
      return {
        icon: 'pen',
        title: '取名大师',
        text: '镇上住着一位取名大师，专门给宝可梦的名字打分。\n他扶了扶眼镜：「把你的{lead}叫过来，我看看。」',
        choices: [
          { key: 'rate', label: '请他评评{lead}的名字' },
          { key: 'me', label: '请他给你改个名' },
          { key: 'job', label: '问他靠什么吃饭' },
        ],
      };
    },
    on: {
      rate(ctx) {
        const m = ctx.lead();
        if (m) ctx.bond(m, 3);
        ctx.vars.nm = m ? SPECIES[m.sp].name : '它';
        return { icon: 'pen', title: '好名字', text: '他念了一遍「{nm}」，拍了一下桌子：「好名字！和它的种族名一字不差。简洁，好记，不会叫错。」\n他没收钱。' };
      },
      me: () => ({ icon: 'pen', title: '人名不归他管', text: '「人名不归我管。」他看了看你，「不过{player}这个名字不错。上一个来的小孩也叫这个。」' }),
      job(ctx) {
        const paid = ctx.money(-Math.min(100, ctx.run.money));
        return { icon: 'coin', title: '靠夸', text: paid ? `「靠夸。」他说，「来的人都想听好话。」\n他夸了你的帽子。你给了他 ${paid} 金币。` : '「靠夸。」他说，「来的人都想听好话。」\n他夸了你的帽子。你摸遍口袋，一分钱都没有。他又夸了一遍。' };
      },
    },
  },
  {
    id: 'travel_move_brothers',
    type: 'travel',
    group: 'npc',
    weight: 2.5,
    minCh: 1,
    run(ctx) {
      const money = ctx.run.money;
      return {
        icon: 'book',
        title: '忘招和想招的两兄弟',
        text: '街上挨着两家店。左边「招式遗忘」，哥哥开的；右边「招式回想」，弟弟开的。\n两家门口都贴着：「隔壁那家不靠谱」。',
        choices: [
          { key: 'forget', label: '去左边忘一招（500 金币）', disabled: money < 500, note: money < 500 ? '钱不够' : '' },
          { key: 'recall', label: '去右边想一招（500 金币）', disabled: money < 500, note: money < 500 ? '钱不够' : '' },
          money >= 1000 ? { key: 'both', label: '两家各去一次（1000 金币）' } : { key: 'leave', label: '摸摸口袋走了' },
        ],
      };
    },
    on: {
      forget(ctx) {
        ctx.money(-500);
        return { icon: 'book', title: '{lead}忘了一招', text: '哥哥让{lead}盯着一盏灯看了五分钟：「好了，忘了一招。」\n你问忘的是哪一招。他说：「我也忘了。」' };
      },
      recall(ctx) {
        ctx.money(-500);
        ctx.train(1);
        return { icon: 'book', title: '{lead}想起了一招', text: '弟弟给{lead}翻了一本相册，翻到第三页，{lead}的眼睛亮了。\n弟弟说它想起了小时候会的一招，叫「撞击」。全队变强了一点。' };
      },
      both(ctx) {
        ctx.money(-1000);
        return { icon: 'coin', title: '花了 1000 金币', text: '你在左边忘了一招，又在右边想了回来。花了 1000 金币，{lead}和进门之前一模一样。\n兄弟俩一起把你送到门口：「欢迎再来。」' };
      },
      leave: () => ({ title: '你摸了摸口袋', text: '你摸了摸口袋，走了。\n兄弟俩同时从门里探出头：「隔壁更贵。」' }),
    },
  },
  {
    id: 'travel_old_rod',
    type: 'travel',
    group: 'npc',
    weight: 3,
    when: (ctx) => !ctx.has('rod') && ctx.seg.habitats.some((h) => h === 'water' || h === 'sea'),
    run(ctx) {
      const got = ctx.give('rod');
      return {
        icon: 'rod',
        title: '钓鱼大叔送了你钓竿',
        text: `河边一个大叔把你叫住：「小朋友！钓鱼好！钓鱼最好了！」\n他塞给你一根缠着胶布的旧钓竿：「拿着，我还有二十根。」你得到了${got}。`,
        choices: [
          { key: 'try', label: '当场甩一竿' },
          { key: 'why', label: '问他为什么有二十根' },
        ],
      };
    },
    on: {
      try(ctx) {
        const r = ctx.addMon('129', { bond: 25 });
        return { icon: 'rod', title: '钓上来一只鲤鱼王', text: `浮漂一沉，你钓上来一只${ctx.nm('129')}。\n大叔拍拍你的肩：「这根竿子只钓得上鲤鱼王，别灰心。」你又甩了 6 竿，都是鲤鱼王，只留了第一只。${r.text ? '\n' + r.text : ''}` };
      },
      why: () => ({ icon: 'rod', title: '卖不出去', text: '「卖不出去。」大叔说。\n他身后的小店挂着「钓竿专卖」的招牌，店门关着，门上贴着「转让」。' }),
    },
  },
  {
    id: 'travel_fan_club',
    type: 'travel',
    group: 'npc',
    weight: 2.5,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'heart',
        title: '会长要讲他的烈焰马',
        text: `镇上有家宝可梦爱好者俱乐部。会长一把拉住你：「我给你讲讲我的${ctx.nm('078')}！」\n墙上挂满了烈焰马的照片，有几张是同一张。`,
        choices: [
          { key: 'listen', label: '听他讲完' },
          { key: 'busy', label: '说你赶时间' },
          { key: 'back', label: '反过来给他讲{lead}' },
        ],
      };
    },
    on: {
      listen(ctx) {
        if (!ctx.has('bike')) {
          ctx.give('bike');
          return { icon: 'bike', title: '换到了一辆自行车', text: '他讲了 2 个小时，讲到烈焰马第一次学会火花，自己先哭了。\n最后他塞给你一张自行车兑换券：「谢谢你听完！」你拿去自行车店换了一辆。老板收券的时候叹了口气。' };
        }
        return { icon: 'candy', title: '听完了 2 个小时', text: `他讲了 2 个小时，讲到烈焰马第一次学会火花，自己先哭了。\n最后他塞给你${ctx.give('candy')}：「谢谢你听完！」然后开始讲他的第二只。` };
      },
      busy: () => ({ icon: 'clock', title: '他讲了短的版本', text: '「那我讲短一点。」\n他讲了 1 小时 50 分钟。' }),
      back(ctx) {
        return { icon: 'smile', title: '会长睡着了', text: `你给他讲{lead}，讲了 10 分钟，会长睡着了。\n其他会员围过来和你握手，说你是第一个让会长闭嘴的人，凑钱送了你${ctx.give(randomItem(ctx))}。` };
      },
    },
  },
  {
    id: 'travel_parcel',
    type: 'travel',
    group: 'npc',
    weight: 4,
    maxCh: 1,
    run() {
      return {
        icon: 'gift',
        title: '帮{prof}带个包裹',
        text: '你刚走进商店，店员就把一个包裹塞给你：「{prof}订的，你顺路带回去吧。」\n你刚从{prof}那里出来。',
        choices: [
          { key: 'back', label: '走回去送' },
          { key: 'open', label: '拆开看看' },
          { key: 'mail', label: '让店员寄快递' },
        ],
      };
    },
    on: {
      back(ctx) {
        const got = ctx.give('ball', 5);
        return { icon: 'ball', title: '{prof}拆开了包裹', text: `你走回研究所。{prof}拆开包裹，里面是${got}。\n「哦，是我订的。」{prof}看了看你，「路上用吧。」你又走了一遍来时的路。` };
      },
      open(ctx) {
        ctx.attrUp('charm', -1);
        const got = ctx.give('ball', 5);
        return { icon: 'ball', title: '包裹里有张纸条', text: `包裹里是${got}，还有一张{prof}写的纸条：「不许拆。」\n你把球和纸条都装进了背包。` };
      },
      mail: () => ({ icon: 'clock', title: '快递员是你', text: '店员递给你一张快递单。寄件人：{prof}。收件人：{prof}。快递员那一栏写着你的名字。\n你没签，走了。那个包裹到现在还在店里，{prof}每周来问一次。' }),
    },
  },

  // ═════════════ 路被堵了 ═════════════
  {
    id: 'travel_snorlax',
    type: 'travel',
    group: 'road',
    weight: 4,
    minCh: 1,
    run() {
      return {
        icon: 'zzz',
        title: '卡比兽睡在路中间',
        text: '一只卡比兽睡在路中间，把整条路堵死了。它每打一次呼，路边的树叶就抖一下。\n路两头排起了长队，已经有人在队伍里卖矿泉水了。',
        choices: [
          { key: 'climb', label: '从它肚子上爬过去' },
          { key: 'wait', label: '等它自己醒（结束旅程）', tag: '结局' },
          { key: 'wake', label: '冲它耳朵大喊一声', tag: '战斗' },
        ],
      };
    },
    on: {
      ...wildOn,
      climb(ctx) {
        ctx.achieve('snorlax_climb');
        ctx.attrUp('courage');
        return { icon: 'zzz', title: '翻过了卡比兽', text: '你踩着它的肚子往上爬。爬到最高处，它吸了一口气，你被弹到了路对面。\n落地的地方是一个烧烤摊，老板问你几位。勇气+1。' };
      },
      wait(ctx) {
        ctx.end('snorlax_wait');
        return { icon: 'zzz', title: '你决定等', text: '你在队伍最前面坐下，把背包垫在屁股底下。\n后面的人看你坐下了，也一个接一个坐了下来。' };
      },
      wake(ctx) {
        ctx.data.sp = '143';
        ctx.data.shiny = ctx.shinyRoll();
        ctx.wildBattle('143', { shiny: ctx.data.shiny, lvlOffset: 0 });
        return { icon: 'zzz', title: '卡比兽醒了', text: '你深吸一口气，冲它耳朵喊了一声。它睁开一只眼睛，看了你三秒，坐了起来。\n它起床气很大。' };
      },
      wild_caught(ctx) {
        const r = ctx.caught;
        return { icon: 'ball', title: '收服了卡比兽', text: `精灵球「咔哒」一声合上了。460 公斤的卡比兽，装进了一个苹果大小的球里。\n你想了一路也没想通。${r && r.text ? '\n' + r.text : ''}` };
      },
      wild_win: () => ({ icon: 'zzz', title: '卡比兽翻了个身', text: '卡比兽倒下以后翻了个身，又睡着了。\n它翻到了路边，路通了。排队的人给你鼓掌。' }),
      wild_run: () => ({ icon: 'zzz', title: '你跑了', text: '你拔腿就跑。卡比兽看你跑远了，又躺下了。\n路还是堵着。' }),
      wild_lose(ctx) {
        visitCenter(ctx);
        return { icon: 'zzz', title: '被卡比兽推到了路边', text: '卡比兽把你们一个一个推到路边，躺回去接着睡了。\n你在宝可梦中心醒来，护士说今天已经是第六个了。' };
      },
    },
  },
  {
    id: 'travel_hm_block',
    type: 'travel',
    group: 'road',
    weight: 2.5,
    run(ctx) {
      const fire = typed(ctx, 'fire');
      ctx.data.fire = fire ? fire.uid : null;
      return {
        icon: 'tree',
        title: '一棵 30 厘米的小树',
        text: '路中间长着一棵小树，30 厘米高，还没你膝盖高。\n旁边立着一块牌子：「此树需使用居合斩」。',
        choices: hmChoices(ctx, true),
      };
    },
    on: {
      ...wildOn,
      step(ctx) {
        return {
          icon: 'tree',
          title: '跨不过去',
          text:
            ctx.tier < 2
              ? '你抬起腿，腿停在了半空。\n一个路人告诉你：「没有第 2 枚徽章，这种树是跨不过去的。」'
              : `你抬起腿，腿停在了半空。你明明有 ${ctx.tier} 枚徽章。\n一个路人告诉你：「那也没用，你的宝可梦不会居合斩。」`,
          choices: hmChoices(ctx, false),
        };
      },
      burn(ctx) {
        const f = byUid(ctx, ctx.data.fire);
        if (f) {
          ctx.money(-300);
          ctx.vars.m = ctx.mn(f);
          return { icon: 'flame', title: '罚了 300 金币', text: '{m}喷了一口火。树没事，旁边的草地着了。\n巡护员赶来灭了火，开了一张 300 金币的罚单：「说了要用居合斩。」' };
        }
        return { icon: 'tree', title: '树弹了回来', text: '{lead}一头撞上去，小树弯了下去，又弹了回来，打在{lead}脸上。\n{lead}坐在地上，盯着那棵树看了五分钟。' };
      },
      wait(ctx) {
        meet(ctx, '083');
        return { icon: 'feather', title: '来了一只{w}', text: `你等了一个小时，等来一只举着大葱的{w}。它用大葱一下就把树砍断了。\n砍完它没走，盯着你的背包看。第二天那棵树又长了出来。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
      },
    },
  },

  // ═════════════ 路边的宝可梦 ═════════════
  {
    id: 'travel_unown',
    type: 'travel',
    group: 'wildlife',
    weight: 3,
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'ruins' || h === 'cave'),
    run() {
      return {
        icon: 'eye',
        title: '墙上的字母在动',
        text: '遗迹的墙上趴着一群未知图腾，每一只都长成一个字母的样子。\n你看着看着，它们挪了挪位置，拼出了一个词。',
        choices: [
          { key: 'read', label: '念出来' },
          { key: 'ball', label: '掏出精灵球' },
          { key: 'photo', label: '拍下来发到网上' },
        ],
      };
    },
    on: {
      ...wildOn,
      read(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '拼的是 EXIT', text: '拼的是 EXIT。\n念完，它们又排成一个箭头，指向你进来的那扇门。智慧+1。' };
      },
      ball(ctx) {
        meet(ctx, '201');
        return { title: '掉下来一只{w}', text: `你一掏精灵球，墙上的字母全散了。只有一只没跑及时，「啪嗒」掉在你脚边。\n它是个问号。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
      },
      photo(ctx) {
        ctx.attrUp('charm');
        return { icon: 'camera', title: '评论区吵了三天', text: '评论区为这个词吵了三天。最高赞说，它们拼的是你的名字，只是少了一个字母。\n第二高赞说，少的那个字母就站在你身后。' };
      },
    },
  },
  {
    id: 'travel_psyduck',
    type: 'travel',
    group: 'wildlife',
    weight: 3,
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'water' || h === 'sea' || h === 'grass'),
    run(ctx) {
      meet(ctx, '054');
      const none = !ctx.has('potion');
      return {
        icon: 'swirl',
        title: '抱着头的{w}',
        text: `路边坐着一只{w}，两只手抱着脑袋，一动不动。\n路过的阿姨说，它从上个月就这样了。${shinyNote(ctx)}`,
        choices: [
          { key: 'potion', label: '给它喷点伤药', disabled: none, note: none ? '没有伤药了' : '' },
          { key: 'sit', label: '陪它一起抱着头' },
          { key: 'ball', label: '掏出精灵球' },
        ],
      };
    },
    on: {
      ...wildOn,
      potion(ctx) {
        ctx.take('potion');
        setW(ctx);
        const fly = '你喷了两下，它的头还是疼。它的眼睛闪了一下光，你背包里的东西全飘了起来，转了三圈，掉在你头上。';
        if (ctx.chance(0.5 + (ctx.attr('charm') - 5) * 0.03 + (ctx.tflag('whisperer') ? 0.2 : 0))) {
          const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 35 });
          return { icon: 'swirl', title: '{w}跟上了你', text: `${fly}\n它把手从头上放了下来，跟在了你后面。${r.text ? '\n' + r.text : ''}` };
        }
        return { icon: 'swirl', title: '东西全飘起来了', text: `${fly}\n它摇摇晃晃地走了。` };
      },
      sit(ctx) {
        ctx.attrUp('charm');
        return { icon: 'swirl', title: '你也开始头疼了', text: '你在它旁边坐下，也抱着头。坐了二十分钟，它好像好了一点。\n你开始头疼了。魅力+1。' };
      },
      ball(ctx) {
        setW(ctx);
        return { title: '{w}还在抱着头', text: '你掏出精灵球。{w}抬头看了你一眼，又抱住了头。', choices: wildChoices(ctx) };
      },
    },
  },
  {
    id: 'travel_jigglypuff',
    type: 'travel',
    group: 'wildlife',
    weight: 2.5,
    run(ctx) {
      return {
        icon: 'mic',
        title: '胖丁开演唱会',
        text: `一只${ctx.nm('039')}站在路边的石头上，举着一支记号笔当话筒：「胖——丁——胖——」\n路过的人和宝可梦，一个接一个睡倒在地上。`,
        choices: [
          { key: 'ears', label: '捂住耳朵听完' },
          { key: 'clap', label: '鼓掌' },
          { key: 'sing', label: '跟着一起唱' },
        ],
      };
    },
    on: {
      ears(ctx) {
        ctx.attrUp('charm');
        return { icon: 'mic', title: '你听完了一整首', text: '你捂着耳朵听完了一整首，全场只有你醒着。\n胖丁跳下石头，拔开记号笔，给你签了个名，签在你脸上。魅力+1。' };
      },
      clap(ctx) {
        ctx.bondAll(3);
        return { icon: 'zzz', title: '大家脸上都有胡子', text: '你鼓了掌，它又唱了一首。\n你醒来的时候，脸上被画了两撇胡子。{lead}脸上也有，全队脸上都有。大家互相看了一下午。' };
      },
      sing(ctx) {
        ctx.attrUp('courage');
        return { icon: 'angry', title: '胖丁气鼓了', text: '你一开口，胖丁就不唱了。它气得鼓成了一个球，跳着走了。\n地上睡着的人一个接一个醒过来，都在看你。勇气+1。' };
      },
    },
  },
  {
    id: 'travel_meowth_payday',
    type: 'travel',
    group: 'wildlife',
    weight: 2.5,
    when: (ctx) => ctx.run.money >= 300,
    run(ctx) {
      return {
        icon: 'coin',
        title: '喵喵在撒钱',
        text: `一只${ctx.nm('052')}站在路口，使出了「聚宝功」，金币哗啦啦撒了一地。\n路人都在弯腰捡。你也捡了一把。`,
        choices: [
          { key: 'count', label: '数数捡了多少' },
          { key: 'wallet', label: '摸摸自己的钱包' },
        ],
      };
    },
    on: {
      ...wildOn,
      count(ctx) {
        const lost = Math.min(ctx.run.money, 300 + ctx.tier * 100);
        const back = Math.floor(lost / 3);
        ctx.money(back - lost);
        return { icon: 'coin', title: `捡了 ${back} 金币`, text: `你捡了 ${back} 金币，揣进兜里。回头一摸钱包，少了 ${lost}。\n喵喵撒的是你的钱。它已经跑了。` };
      },
      wallet(ctx) {
        ctx.attrUp('wisdom');
        meet(ctx, '052');
        return { icon: 'eye', title: '摸到了一只爪子', text: `你一摸，摸到了一只爪子。\n{w}的爪子正伸在你的钱包里。你们对视了一秒。${shinyNote(ctx)}`, choices: wildChoices(ctx) };
      },
    },
  },
  {
    id: 'travel_spearow',
    type: 'travel',
    group: 'wildlife',
    weight: 2.5,
    maxCh: 5,
    run(ctx) {
      return {
        icon: 'feather',
        title: '被一群烈雀追',
        text: `你随手扔了个果核，砸中了树上的一只${ctx.nm('021')}。\n它叫了一声。树上飞起来五十只。`,
        choices: [
          { key: 'river', label: '跳进河里' },
          ctx.has('bike') ? { key: 'mybike', label: '骑上自行车跑' } : { key: 'bike', label: '骑走路边的自行车' },
          { key: 'stand', label: '让{lead}挡在前面' },
        ],
      };
    },
    on: {
      river(ctx) {
        const wet = ctx.has('potion');
        if (wet) ctx.take('potion');
        return { icon: 'drop', title: '躲进了河里', text: `你跳进河里憋了一口气。烈雀在水面上转了三圈，走了。\n你爬上岸，${wet ? '背包里的伤药泡开了一瓶。' : '鞋里能倒出一碗水。'}` };
      },
      bike(ctx) {
        const m = ctx.money(-Math.min(ctx.run.money, 1500));
        return { icon: 'bike', title: '车主找来了', text: `你骑上路边一辆自行车就跑，甩掉了烈雀，车也在半路散了架。\n三天后车主找上门：「赔我的车。」你赔了 ${m} 金币。她收了钱，说那是限量款，又跟着你走了三个城镇。` };
      },
      mybike(ctx) {
        ctx.attrUp('courage');
        return { icon: 'bike', title: '骑车甩掉了烈雀', text: '你骑上车就跑，烈雀追不上你。\n骑出十公里，你才发现方向反了。勇气+1。' };
      },
      stand(ctx) {
        const l = ctx.lead();
        if (l) ctx.bond(l, 12);
        ctx.attrUp('courage');
        return { icon: 'shield', title: '{lead}挡住了它们', text: '{lead}挡在你前面，冲天上吼了一声。五十只烈雀停在半空，互相看了看，散了。\n你抱着{lead}哭了一会儿。它不太明白你为什么哭。' };
      },
    },
  },
];

/** 小树挡路的选项。first：第一次（还能试着跨过去） */
function hmChoices(ctx, first) {
  const fire = byUid(ctx, ctx.data.fire);
  return [
    first && { key: 'step', label: '抬腿跨过去' },
    { key: 'burn', label: fire ? `让${ctx.mn(fire)}烧了它` : '让{lead}撞倒它' },
    { key: 'wait', label: '等会居合斩的宝可梦路过' },
  ].filter(Boolean);
}

/** 从推销员手里买鲤鱼王 */
function buyKarp(ctx, price) {
  if (ctx.run.money < price) return { icon: 'coin', title: '钱不够', text: '你掏了掏口袋。大叔看了一眼，把桶盖上了：「下次吧。」' };
  ctx.money(-price);
  ctx.set('trKarp');
  ctx.achieve('karp_victim');
  const r = ctx.addMon('129', { bond: 20 });
  return { icon: 'wave', title: '你买了一只鲤鱼王', text: `你得到了一只${ctx.nm('129')}。大叔数钱的时候，桶里剩下的鲤鱼王一起看着你。\n他把钱收好：「它以后会感谢你的。」${r.text ? '\n' + r.text : ''}` };
}
