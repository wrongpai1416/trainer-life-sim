// 宝可梦圈的梗：毛毛展、同人摊、火暴兽、曼德拉效应、名字之争、法务部、永远十岁、讨厌的感觉……
// 底线见 docs/文案风格.md：不写性内容；火暴兽只写网上那件事本身；不点真人和真公司的名字。
// 本文件用到的标记（run.flags），只在本文件里读：
//   memeDoujin 买过集市角落那本册子 / memeHead 买过伊布头套 / memeTyph 替火暴兽回过帖 / memeBanned 刷票被封号
//   有这几个标记时，「法务部的电话」更容易出现，电话里会提一句。
import { SPECIES } from '../species.js';
import { ITEMS } from '../items.js';
import { wildChoices, wildOn, throwBall, catchHint } from './common.js';

// ───────────── 小工具 ─────────────
// 固定名字的占位符：文字里写 {eevee}、{snorlax}……，每个 run / on 函数执行前自动设好
const NAMED = {
  eevee: '133', snorlax: '143', typh: '157', pika: '025', meow: '052', kad: '064', karp: '129', two: '150',
  clef: '036', gengar: '094', mew: '151', ditto: '132', gard: '282', psy: '054', dnite: '149', dog: '058',
  mag: '219', muk: '089',
};

/**
 * run() 里设的 ctx.vars 到 on 里会丢（选完选项会新建 ctx，只有 ctx.data 会保留）。
 * keep(ctx, { w: … }) 把值存进 ctx.data.v 并立刻设上；之后每个 on 函数执行前由 withVars 自动设回 ctx.vars。
 */
function keep(ctx, vars) {
  ctx.data.v = { ...(ctx.data.v || {}), ...vars };
  Object.assign(ctx.vars, vars);
}

function withVars(ev) {
  const wrap = (fn) => (ctx) => {
    for (const [k, id] of Object.entries(NAMED)) ctx.vars[k] = ctx.nm(id);
    Object.assign(ctx.vars, (ctx.data && ctx.data.v) || {});
    return fn(ctx);
  };
  const on = Object.fromEntries(Object.entries(ev.on || {}).map(([k, fn]) => [k, wrap(fn)]));
  return { ...ev, run: wrap(ev.run), on };
}

const boxed = (r) => (r && r.text ? '\n' + r.text : '');
const findMon = (ctx, uid) => ctx.run.party.find((m) => m.uid === uid) || ctx.run.box.find((m) => m.uid === uid) || null;
const cost = (ctx, n) => (ctx.run.money < n ? { disabled: true, note: '钱不够' } : {});
const wildName = (sp, shiny) => `【${shiny ? '闪光' : ''}${SPECIES[sp].name}】`;

/** 直接扔球的选项（要先设好 ctx.data.sp） */
function ballChoice(ctx, key) {
  const ball = ctx.bestBall();
  if (!ball) return { key, label: '扔精灵球', disabled: true, note: '包里一个球都没有了' };
  return { key, label: `扔${ITEMS[ball].name}（${catchHint(ctx.catchP(ctx.data.sp, ball))}）` };
}

const FIRE_MICE = ['155', '156', '157'];
const KADABRA_LINE = ['063', '064', '065'];

const EVENTS = [
  // ═════════════ 毛毛展 → 成就 furry / 结局 furry_con ═════════════
  {
    id: 'meme_furry_con',
    type: 'travel',
    group: 'meme',
    weight: 4,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'smile',
        title: '毛毛展门口排了三百米',
        text: '镇上的会展中心挂出了横幅：「第 7 届毛毛展」。排队的人一半戴着{eevee}头套，今天 34 度。\n检票的大哥头套少了一只耳朵。他说没关系：「这是限定款。」',
        choices: [
          { key: 'enter', label: '买票进去（300 金币）', ...cost(ctx, 300) },
          { key: 'ask', label: '问大哥热不热' },
          { key: 'wait', label: '太热了，在门口等' },
        ],
      };
    },
    on: {
      enter(ctx) {
        ctx.money(-300);
        ctx.achieve('furry');
        return {
          icon: 'smile',
          title: '馆里有九百个伊布',
          text: '馆里有九百个{eevee}，八百九十九个是头套，空调开到 16 度也没用。剩下那一只是真的，正在找它的训练家。\n角落里有个头套摊，摊主在缝第 31 只耳朵。他抬头看了你一眼：「手稳吗？我缺个徒弟。」',
          choices: [
            { key: 'pet', label: '让大家摸{lead}（收费）' },
            { key: 'head', label: '买个伊布头套（600 金币）', ...cost(ctx, 600) },
            { key: 'stay', label: '拜师学做头套（结束旅程）', tag: '结局' },
          ],
        };
      },
      pet(ctx) {
        const lead = ctx.lead();
        const t = lead ? SPECIES[lead.sp].types[0] : 'normal';
        if (t === 'ghost') {
          return { title: '手穿过去了', text: '队伍排了两百人。第一个人伸手一摸，手从{lead}身上穿了过去。\n他看了看自己的手，走了。后面 199 个人也走了。' };
        }
        const feel = { water: '凉', ice: '凉', rock: '硬', steel: '硬', poison: '黏' }[t];
        if (feel) {
          const m = ctx.money(5);
          return { icon: 'coin', title: `「怎么是${feel}的？」`, text: `队伍排了两百人。第一个人摸了一下{lead}：「怎么是${feel}的？」\n后面走了 199 个。剩下那一个摸了十分钟，说他就喜欢${feel}的。你收了 ${m} 金币。` };
        }
        const m = ctx.money(1015);
        ctx.bond(lead, 3);
        return { icon: 'coin', title: '摸一下 5 金币', text: `队伍排了两百人，一人一下，一下 5 金币。{lead}从头到尾一动不动，像一个很贵的毛绒玩具。\n你收了 ${m} 金币。有 3 个人排了两遍。` };
      },
      head(ctx) {
        ctx.money(-600);
        ctx.set('memeHead');
        if (ctx.chance(0.35 + (ctx.attr('charm') - 5) * 0.04)) {
          const r = ctx.addMon('133', { bond: 30 });
          return { icon: 'heart', title: '一只伊布跟了你一路', text: `你戴着头套往回走，一只野生的{eevee}跟了你一路。\n到了住处，你摘下头套。它愣了三秒，还是跟着进了门。${boxed(r)}` };
        }
        return { icon: 'smile', title: '你戴着头套走回了住处', text: '一路上有三个小孩找你合影，还有一只鸟宝可梦啄了一下头套的耳朵。\n到了住处，{lead}不让你进门。' };
      },
      stay(ctx) {
        ctx.end('furry_con');
        return { icon: 'pen', title: '你成了头套摊的学徒', text: '摊主把针线盒推给你：「先学缝耳朵。耳朵缝歪了，就是另一只宝可梦了。」\n你缝的第一个头套，被一位顾客当成【雷伊布】买走了。' };
      },
      ask(ctx) {
        ctx.attrUp('courage');
        return { title: '检票机坏了', text: '大哥说不热。说话的时候，一道汗从头套里流出来，顺着下巴滴进了检票机。检票机冒了一股烟。\n后面排队的三百个人一起看向你。' };
      },
      wait: () => ({ title: '你在门口等了一下午', text: '每隔一刻钟，就有人出来摘下头套，往头上浇一瓶水，再戴回去。\n第六个出来的人摘下头套，是{prof}。他把头套戴了回去：「研究需要。」' }),
    },
  },

  // ═════════════ 集市角落的册子 → 成就 doujin / 结局 doujin_artist ═════════════
  {
    id: 'meme_doujin_stall',
    type: 'travel',
    group: 'meme',
    weight: 4,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'book',
        title: '桌子底下有一摞册子',
        text: '集市角落，一个戴口罩的摊主冲你招手。他看了看左边，又看了看右边，从桌子底下抽出一摞册子，封面朝下：「不能在这儿翻。」\n他把声音压得更低：「我自己画的。」',
        choices: [
          { key: 'peek', label: '当场翻开' },
          { key: 'buy', label: '买一本回去看（200 金币）', ...cost(ctx, 200) },
          { key: 'cop', label: '报警' },
        ],
      };
    },
    on: {
      peek(ctx) {
        ctx.achieve('doujin');
        return {
          icon: 'book',
          title: '你翻开了',
          text: '封面是一只{snorlax}，周围画满了粉色爱心和星星，书名烫金：《卡比兽今天也在睡》。里面 24 页，每页都是它在睡觉，换了 24 个地方。\n摊主捂住了脸：「封面是我初二画的。」',
          choices: [
            { key: 'artist', label: '我也要摆摊（结束旅程）', tag: '结局' },
            { key: 'buy2', label: '买一本（200 金币）', ...cost(ctx, 200) },
            { key: 'back', label: '帮他把封面扣回去' },
          ],
        };
      },
      artist(ctx) {
        ctx.end('doujin_artist');
        return { icon: 'pen', title: '你在他旁边支了张桌子', text: '你说你能画一百种。摊主把半张桌子让给了你。\n你当场画了第一种。摊主看了看：「这是石头。」你说这是卡比兽睡在山上。他想了想：「也算。」' };
      },
      buy2(ctx) {
        ctx.money(-200);
        ctx.set('memeDoujin');
        return { icon: 'bag', title: '他开张了', text: '摊主收钱的手在抖：「三年了，你是第一个。」\n他用旧报纸包了三层，外面又套了个黑色塑料袋。你问为什么包成这样。他说：「封面。」' };
      },
      back(ctx) {
        ctx.attrUp('charm');
        return { title: '你把封面扣回去了', text: '你把册子摞整齐，封面朝下，还找了块石头压上。\n摊主冲你点了点头。你走出十米，听见他对下一个人说：「不能在这儿翻。」' };
      },
      buy(ctx) {
        ctx.money(-200);
        ctx.set('memeDoujin');
        ctx.achieve('doujin');
        return { icon: 'bag', title: '你在帐篷里拆开了它', text: '你拆开三层报纸。封面上是一只{snorlax}，周围全是粉色爱心和星星，你下意识把它扣在了地上。\n翻过来，24 页，每页都是卡比兽在睡觉。最后一页写着：「第二册《卡比兽今天也没醒》，敬请期待。」' };
      },
      cop(ctx) {
        ctx.achieve('doujin');
        ctx.attrUp('courage');
        return { icon: 'phone', title: '警察来了', text: '警察翻开册子，你凑过去一起看：24 页，每页都是一只{snorlax}在睡觉。\n警察看完，掏钱买了一本，又问摊主有没有第二册。' };
      },
    },
  },

  // ═════════════ 火暴兽论坛风波 → 成就 typhlosion / 结局 typhlosion_pr ═════════════
  // 只写网上那件事本身：吵翻、删帖、大家的眼神、火暴兽委屈、「那是翻译问题」。不写也不暗示那个帖子的内容。
  {
    id: 'meme_typhlosion',
    type: 'travel',
    group: 'meme',
    weight: (ctx) => (ctx.alive.some((m) => FIRE_MICE.includes(m.sp)) ? 7 : 3),
    minCh: 2,
    run(ctx) {
      const mouse = ctx.alive.find((m) => FIRE_MICE.includes(m.sp));
      if (mouse) {
        ctx.data.mouse = mouse.uid;
        keep(ctx, { m: ctx.mn(mouse) });
      }
      return {
        icon: 'flame',
        title: '火暴兽的帖子被删了',
        text:
          '训练家论坛首页飘红：「关于{typh}的那个帖子，已删除」。帖子没了，回复还在涨，3000 条，一半在问写了什么，一半在说「别问」。\n火暴兽爱好者协会发了声明，正文只有一句：「那是翻译问题。」' +
          (mouse ? '\n你的{m}凑过来看了一眼屏幕，背上的火一点一点变小了。' : ''),
        choices: [
          { key: 'reply', label: '回帖：「那是翻译问题」' },
          { key: 'refresh', label: '刷新看看删了什么' },
          mouse ? { key: 'mouse', label: '摸摸你的{m}' } : { key: 'center', label: '去宝可梦中心坐坐' },
        ],
      };
    },
    on: {
      reply(ctx) {
        ctx.achieve('typhlosion');
        ctx.set('memeTyph');
        return {
          icon: 'flame',
          title: '协会转发了你',
          text: '你的回帖被协会官方号转发，2 万个赞。有人追问：「你怎么知道是翻译问题？」你回：「协会说的。」又是 2 万个赞。\n第二天，协会打来电话：「公关部缺人，你回得很稳。」',
          choices: [
            { key: 'pr', label: '去协会做公关（结束旅程）', tag: '结局' },
            { key: 'decline', label: '「我还要挑战联盟。」' },
          ],
        };
      },
      pr(ctx) {
        ctx.end('typhlosion_pr');
        return { icon: 'flame', title: '你领到了工牌', text: '你的工位旁边坐着一只{typh}，它的工作是在你回答问题的时候点头。\n上班第一天，你回答了 312 次同一个问题，答案都一样。它点了 312 次头。' };
      },
      decline(ctx) {
        return { icon: 'gift', title: '协会寄来一个包裹', text: `里面是${ctx.give('firestone')}和一张卡片：「火暴兽用不上，心意到了。」\n卡片背面按着一个爪印，边上有点焦。` };
      },
      refresh(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'phone', title: '刷新了 38 次', text: '页面一直是「该内容已删除」。刷到第 38 次，跳出来一行字：「别刷了。」\n你去搜，结果只有一条，是协会的那份声明。点赞最多的评论是：「我信了。」' };
      },
      mouse(ctx) {
        const m = findMon(ctx, ctx.data.mouse) || ctx.lead();
        ctx.achieve('typhlosion');
        ctx.bond(m, 10);
        return { icon: 'flame', title: '「跟你没关系。」', text: '{m}缩在背包旁边，背上的火只剩打火机那么大。\n你摸了摸它的头：「跟你没关系。」火「呼」地蹿起半米高，烧掉了你一截刘海。' };
      },
      center(ctx) {
        ctx.achieve('typhlosion');
        ctx.attrUp('courage');
        return { icon: 'flame', title: '长椅上的火暴兽', text: '宝可梦中心的长椅上坐着一只{typh}，左右各空出三个座位。它把背上的火关了，假装自己是长椅的一部分。\n你坐过去，跟周围的人说：「它就是一只火系宝可梦。」它看了你一眼，把火开回了小火。' };
      },
    },
  },

  // ═════════════ 曼德拉效应 → 成就 mandela / 结局 mandela ═════════════
  {
    id: 'meme_mandela',
    type: 'travel',
    group: 'meme',
    weight: 4,
    minCh: 1,
    run(ctx) {
      const pika = ctx.alive.find((m) => m.sp === '025');
      if (pika) ctx.data.pika = pika.uid;
      return {
        icon: 'bolt',
        title: '皮卡丘的尾巴尖是黑的吗',
        text:
          '路边烧烤摊上，两个训练家快打起来了。一个说{pika}的尾巴尖是黑的，另一个把图鉴怼到他脸上：尾巴尖是黄的。\n说黑的那个不服：「我小时候看到的就是黑的。」' +
          (pika ? '\n整个烧烤摊一起转过头，看你的{pika}。' : ''),
        choices: [
          { key: 'black', label: '「是黑的，我也记得」' },
          { key: 'yellow', label: '「是黄的，图鉴写着」' },
          pika ? { key: 'show', label: '把你的皮卡丘举起来' } : { key: 'find', label: '抓只皮卡丘来对质' },
        ],
      };
    },
    on: {
      black(ctx) {
        ctx.achieve('mandela');
        return {
          icon: 'bolt',
          title: '烧烤摊分成了两派',
          text: '你和他站一边，跟对面吵了三个小时。整条街站成了两派：黑派 7 个，黄派 52 个，还有 1 个人坚持是棕的。\n烧烤摊老板要收摊了，问你们还吵不吵。',
          choices: [
            { key: 'insist', label: '吵到底（结束旅程）', tag: '结局' },
            { key: 'drop', label: '「可能是我记错了」' },
          ],
        };
      },
      insist(ctx) {
        ctx.end('mandela');
        return { icon: 'portal', title: '你发了一个帖子', text: '标题是：「皮卡丘的尾巴尖是黑的，我拿训练家执照担保」。\n你按下发送。屏幕闪了一下。' };
      },
      drop(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你被拉黑了', text: '说黑的那个人当场把你拉黑了。\n晚上你翻开图鉴，{pika}的尾巴尖是黄的。你盯着看了很久，总觉得它刚才闪了一下。' };
      },
      yellow(ctx) {
        ctx.achieve('mandela');
        ctx.attrUp('wisdom');
        return { title: '「你也被改了。」', text: '说黑的那个人盯着你看了一会儿，压低声音：「你也被改了。」然后给你讲了半个小时平行世界。\n临走，他塞给你一张名片：「世界线研究会　会长」。名片背面印着一只尾巴尖是黑的皮卡丘。' };
      },
      find(ctx) {
        ctx.achieve('mandela');
        ctx.attrUp('courage');
        return { icon: 'bolt', title: '三个人的头发尖都黑了', text: '你们三个在后山找到一只野生的{pika}，同时扑上去看它的尾巴。\n它放了个十万伏特。现在三个人的头发尖都是黑的。' };
      },
      show(ctx) {
        ctx.achieve('mandela');
        ctx.bond(findMon(ctx, ctx.data.pika), 3);
        return { icon: 'bolt', title: '尾巴尖是黄的', text: '你把{pika}举过头顶，整个烧烤摊都围了上来。尾巴尖是黄的。\n说黑的那个人看了很久，转身走了。第二天论坛上多了一个帖子：「亲眼所见，有人把皮卡丘的尾巴尖染黄了。」' };
      },
    },
  },

  // ═════════════ 名字之争 → 成就 naming ═════════════
  {
    id: 'meme_naming',
    type: 'travel',
    group: 'meme',
    weight: 4,
    run() {
      return {
        icon: 'bubble',
        title: '大巴后排吵起来了',
        text: '开往{town}的大巴上，后排三个大人吵了一路。穿西装的说「神奇宝贝」，戴眼镜的说「口袋妖怪」，戴渔夫帽的大叔一拍椅背：「宠物小精灵！」\n司机从后视镜里看了一眼：「宝可梦。」没人理他。',
        choices: [
          { key: 'side', label: '小声说「神奇宝贝」' },
          { key: 'right', label: '「是宝可梦。」' },
          { key: 'age', label: '问他们几岁' },
        ],
      };
    },
    on: {
      side(ctx) {
        ctx.achieve('naming');
        return { icon: 'ball', title: '西装大叔握住了你的手', text: `穿西装的眼眶红了：「好孩子。」他从公文包里掏出${ctx.give('greatball')}给你，球上的字磨掉了一半，还能看出「神奇」两个字。\n剩下的路，另外两个人没再跟你说话。` };
      },
      right(ctx) {
        ctx.achieve('naming');
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '「我们那时候……」', text: '三个大人一起转过头。西装：「小孩子懂什么。」眼镜：「新叫法。」大叔：「我们那时候，皮卡丘还叫比卡超。」\n三个人忽然不吵了，开始互相问对方是哪年生的。' };
      },
      age(ctx) {
        ctx.achieve('naming');
        ctx.attrUp('charm');
        return { icon: 'bubble', title: '大叔也 31 岁', text: '西装说他 30，眼镜说他 31。大叔把渔夫帽往下压了压：「我也 31。」\n剩下的路，三个人轮流纠正司机。' };
      },
    },
  },

  // ═════════════ 法务部的电话 → 成就 legal ═════════════
  {
    id: 'meme_legal',
    type: 'travel',
    group: 'meme',
    weight: (ctx) => 1.5 + 1.5 * ['memeDoujin', 'memeHead', 'memeTyph', 'memeBanned'].filter((k) => ctx.flag(k)).length,
    minCh: 3,
    run() {
      return {
        icon: 'phone',
        title: '来电显示一串 0',
        text: '你的手机响了。来电显示：000-0000-0000，归属地「不便透露」。\n响到第七声，周围草丛里的野生宝可梦全安静了。',
        choices: [
          { key: 'answer', label: '接起来' },
          { key: 'lead', label: '让{lead}接' },
          { key: 'hang', label: '挂断' },
        ],
      };
    },
    on: {
      answer(ctx) {
        ctx.achieve('legal');
        ctx.attrUp('wisdom');
        const extras = [
          ctx.flag('memeDoujin') && '「另外，您背包里那本册子我们看过了。全年龄，没问题。」',
          ctx.flag('memeHead') && '「另外，那个伊布头套的耳朵缝得不错。我们不追究。」',
          ctx.flag('memeTyph') && '「另外，火暴兽那件事，请继续保持『翻译问题』的口径。」',
          ctx.flag('memeBanned') && '「另外，您那个论坛账号，不是我们封的。」',
        ].filter(Boolean);
        const tail = extras.length ? ctx.pick(extras) : '电话挂了。';
        return { icon: 'phone', title: '对方很客气', text: `「您好，这里是某个很大的游戏公司的法务部，耽误您一分钟。我们注意到，您刚才心里想了一句：这不就是个游戏吗。」\n「请不要再想了。」${tail}` };
      },
      lead(ctx) {
        ctx.achieve('legal');
        return { icon: 'phone', title: '{lead}接了电话', text: '你把手机凑到{lead}嘴边，它对着听筒叫了一声。\n对面沉默了两秒：「……好的，这个叫声是授权过的。打扰了。」' };
      },
      hang(ctx) {
        ctx.achieve('legal');
        ctx.attrUp('courage');
        return { icon: 'phone', title: '它又打来了', text: '你挂了，三秒后又响了。你又挂了。\n第三次，铃声是从背包里的图鉴传出来的。你把图鉴关了机，它自己开了机。' };
      },
    },
  },

  // ═════════════ 永远十岁 → 成就 forever_ten / 隐藏结局 forever_ten（很稀有） ═════════════
  {
    id: 'meme_forever_ten',
    type: 'travel',
    group: 'meme',
    weight: (ctx) => 0.6 * (ctx.run.player === '小智' ? 4 : 1) * (ctx.lead() && ctx.lead().sp === '025' ? 2 : 1),
    minCh: 4,
    run(ctx) {
      const pikaLead = ctx.lead() && ctx.lead().sp === '025';
      return {
        icon: 'clock',
        title: '你今年几岁来着',
        text:
          `宝可梦中心的登记表上有一栏「年龄」。你写了个「10」，笔停住了。\n出发那天是你的十岁生日。之后你拿了 ${ctx.tier} 枚徽章，走了 ${Math.max(20, ctx.run.stats.events)} 段路，一次生日都没过。` +
          (pikaLead ? '\n{lead}照例不肯进球，蹲在你肩膀上看你填表。' : ''),
        choices: [
          { key: 'diary', label: '翻翻日记本' },
          { key: 'date', label: '问护士今天几号' },
          { key: 'eleven', label: '划掉，改成 11' },
        ],
      };
    },
    on: {
      diary(ctx) {
        ctx.achieve('forever_ten');
        return {
          icon: 'clock',
          title: '日记全是同一个夏天',
          text: '你从第一篇翻到最后一篇，日期都是同一年的夏天。\n你想起{rival}出发那天也是十岁生日，打电话问他今年几岁。他说：「十岁啊，怎么了？」',
          choices: [
            { key: 'stay10', label: '那就一直十岁（结束旅程）', tag: '结局' },
            { key: 'cake', label: '买蛋糕过生日（200 金币）', ...cost(ctx, 200) },
          ],
        };
      },
      stay10(ctx) {
        ctx.end('forever_ten');
        return { icon: 'clock', title: '你把表交了', text: '年龄那一栏写着「10」。\n护士盖章的时候说：「你去年也是这么写的。」' };
      },
      cake(ctx) {
        ctx.money(-200);
        ctx.attrUp('luck');
        return { icon: 'gift', title: '蜡烛是 10', text: '你买了个蛋糕，跟店员说要数字蜡烛「11」。\n店员插好递过来，蜡烛是「10」。你说要的是 11。店员看了一眼：「这就是 11 啊。」' };
      },
      date(ctx) {
        ctx.achieve('forever_ten');
        return { icon: 'clock', title: '「夏天。」', text: '你问护士今天几号。她看了看墙上的日历：「夏天。」\n你问几月几号。她又看了一眼：「夏天。」那本日历只有一页。' };
      },
      eleven(ctx) {
        ctx.achieve('forever_ten');
        ctx.attrUp('courage');
        return { icon: 'pen', title: '护士帮你改回了 10', text: '你把「10」划掉，写了个「11」。\n护士接过表，拿笔把 11 划掉，在旁边写了个 10：「填错了，小朋友。」' };
      },
    },
  },

  // ═════════════ 总是被打飞的三人组 → 成就 blast_off / 结局 blast_off ═════════════
  {
    id: 'meme_blast_off',
    type: 'travel',
    group: 'meme',
    weight: 4,
    minCh: 1,
    run() {
      return {
        icon: 'star',
        title: '天上降下来一个喵喵气球',
        text: '一个{meow}脸的热气球落在你面前。两个穿白制服的人跳下来，摆好了姿势：「为了防止世界被破坏——」「为了守护世界的和平——」\n吊篮里还有一只{meow}，会说人话：「快点念，喵后面还有两场。」',
        choices: [
          { key: 'fight', label: '让{lead}上', tag: '战斗' },
          { key: 'listen', label: '听他们念完' },
          { key: 'join', label: '问他们缺不缺人（结束旅程）', tag: '结局' },
        ],
      };
    },
    on: {
      fight(ctx) {
        const team = ctx.team(['023', '109'], { lvlOffset: -2 });
        team.push({ sp: '052', lvl: Math.max(3, ctx.lvl - 4) });
        keep(ctx, { koff: ctx.nm(team[1].sp) });
        ctx.battle(
          {
            kind: 'villain',
            prize: 80 * (ctx.tier + 1),
            countLoss: false,
            foe: {
              name: '奇怪的三人组',
              team,
              ai: 'basic',
              intro: '把你的宝可梦交出来，喵！',
              winLine: '怎么又是这样——',
              loseLine: '赢了？我们赢了？',
              items: {},
            },
          },
          { win: 'won', lose: 'lost' },
        );
        return { kind: 'villain', title: '口号被打断了', text: '口号念到一半被打断，两个人很不高兴，一边扔精灵球，一边把剩下的半句念完了。' };
      },
      won(ctx) {
        ctx.achieve('blast_off');
        return { icon: 'star', title: '天边多了一颗星星', text: '最后一击打中了热气球。三个人越飞越高，变成了天边的一个亮点。\n风里传来一句：「讨厌的感觉——」' };
      },
      lost(ctx) {
        ctx.achieve('blast_off');
        return { icon: 'star', title: '他们赢了，然后飞走了', text: '他们赢了，高兴得在原地击掌，击掌的时候有人碰到了{koff}。\n「砰」。三个人还是飞向了天边：「为什么赢了也要飞——」' };
      },
      listen(ctx) {
        ctx.achieve('blast_off');
        ctx.attrUp('charm');
        const m = ctx.money(100);
        return { icon: 'star', title: '你听完了，还鼓了掌', text: `口号念了四分钟。你听完鼓了掌，两个人愣在原地：「第一次有人听完。」\n他们感动得忘了抢东西。临走，{meow}往你手里塞了 ${m} 金币：「喵的私房钱。」热气球刚升起来就挂上了电线，三个人飞向了天边：「讨厌的感觉——」` };
      },
      join(ctx) {
        ctx.achieve('blast_off');
        ctx.end('blast_off');
        return { icon: 'star', title: '「缺！」', text: '三个人对视了一眼：「缺！」\n{meow}递给你一件白制服和一张纸：「口号得加一句，你自己编。」当天下午，你们四个一起飞向了天边。四个人喊的「讨厌的感觉」，比三个人响。' };
      },
    },
  },

  // ═════════════ 勇基拉的卡牌 → 成就 kadabra ═════════════
  {
    id: 'meme_kadabra',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    run(ctx) {
      const psy = ctx.alive.find((m) => KADABRA_LINE.includes(m.sp));
      if (psy) {
        ctx.data.psy = psy.uid;
        keep(ctx, { m: ctx.mn(psy) });
      }
      return {
        icon: 'ticket',
        title: '卡包里开不出勇基拉',
        text: '卡牌店老板拆了二十年卡包。他说每一只宝可梦他都开出来过，只有{kad}没有。\n「不是运气问题。」他从抽屉里抽出一张旧报纸，「是有人不让印。」',
        choices: [
          { key: 'paper', label: '看那张旧报纸' },
          { key: 'pack', label: '买一包卡（300 金币）', ...cost(ctx, 300) },
          psy ? { key: 'psy', label: '让{m}看看柜台' } : { key: 'spoon', label: '掏出一把勺子' },
        ],
      };
    },
    on: {
      paper(ctx) {
        ctx.achieve('kadabra');
        ctx.attrUp('wisdom');
        return { icon: 'scroll', title: '报纸上的魔术师', text: '报纸上说，一位自称有超能力的魔术师认为{kad}画的是他：他会用意念弄弯勺子，勇基拉手里也拿着一把弯勺子。他告了。\n卡就停印了二十年。老板说，听说他最近不告了：「我再等等。」' };
      },
      pack(ctx) {
        ctx.money(-300);
        if (ctx.chance(0.06 + ctx.attr('luck') * 0.005)) {
          ctx.achieve('kadabra');
          const m = ctx.money(3000);
          return { icon: 'sparkle', title: '你开出了一张勇基拉', text: `老板拿放大镜看了十分钟：「新印的。那个说勇基拉画的是他的魔术师，真的不告了。」\n他用 ${m} 金币买走了这张卡，说要裱起来挂在门口。` };
        }
        return { icon: 'ticket', title: '开出了一张鲤鱼王', text: '还有一张能量卡和一张广告卡。\n老板瞄了一眼：「正常。我开出过三百七十张{karp}。」' };
      },
      psy(ctx) {
        ctx.money(-50);
        return { title: '柜台上的勺子全弯了', text: '{m}盯着柜台看了三秒，柜台上的勺子全弯了，包括老板搅咖啡的那把。\n老板看了看手里的弯勺子，把那张旧报纸收回了抽屉：「这个就不给你看了。」你赔了他 50 金币。' };
      },
      spoon: () => ({ title: '本店禁止勺子', text: '你从背包里掏出一把勺子。老板脸色变了：「收起来。」\n你抬头，墙上真的贴着一张告示：「禁止携带勺子入内」。下面还有一行小字：「叉子可以」。' }),
    },
  },

  // ═════════════ 耿鬼是皮可西的影子 → 成就 gengar ═════════════
  {
    id: 'meme_gengar',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 2,
    run(ctx) {
      ctx.data.sp = '036';
      ctx.data.shiny = false;
      return {
        icon: 'moon',
        title: '皮可西的影子在挥手',
        text: '满月，山坡上有一只{clef}对着月亮转圈。图鉴说，皮皮一族在满月的晚上会出来玩。\n它在转，它的影子没转。影子站在原地，咧开一张大嘴，冲你挥了挥手。',
        choices: [
          { key: 'wave', label: '冲影子挥挥手' },
          { key: 'step', label: '一脚踩住影子' },
          ballChoice(ctx, 'throw'),
        ],
      };
    },
    on: {
      wave(ctx) {
        ctx.achieve('gengar');
        return { icon: 'moon', title: '影子站了起来', text: '影子从地上立了起来，是一只{gengar}。它和{clef}并排站着，轮廓一模一样，一个粉的在跳舞，一个紫的在笑。\n草丛里的研究员小声说：「有一种说法，耿鬼是皮可西的影子，两个体重只差半公斤。」{gengar}冲他笑了一下。他跑了。' };
      },
      step(ctx) {
        ctx.attrUp('courage');
        return { title: '影子溜走了', text: '你一脚踩住影子。影子「嘶」了一声，从你脚底下溜走了，顺手把你的影子也带走了。\n你的影子半夜才回来，看起来很累。' };
      },
      throw(ctx) {
        const res = throwBall(ctx);
        if (res.noBall) return { title: '一个球都没有', text: '你摸遍了背包，一个球都没有。影子冲你摊了摊手。' };
        if (res.ok) return { icon: 'ball', title: '收服了{clef}', text: `球收走了{clef}。地上的影子愣了一下，也钻进了球里。\n从那以后，它的影子总比它慢半秒。${boxed(res.r)}` };
        return { title: '影子把球吃了', text: '球飞到一半，影子张开大嘴，把球吞了下去。{clef}没发现，接着转圈。' };
      },
    },
  },

  // ═════════════ 百变怪是失败的梦幻复制品 → 成就 ditto ═════════════
  {
    id: 'meme_ditto',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'swirl',
        title: '跳蚤市场有人卖梦幻',
        text: '跳蚤市场的地摊上，一块纸板写着「正宗梦幻 1500」。旁边趴着一只粉色的东西，有点像{mew}，眼睛是两个点。\n摊主拍了拍电子秤：「称过了，4 公斤，和图鉴上的梦幻一样重。」',
        choices: [
          { key: 'buy', label: '买下（1500 金币）', ...cost(ctx, 1500) },
          { key: 'poke', label: '让它变个别的看看' },
          { key: 'prof', label: '打电话问{prof}' },
        ],
      };
    },
    on: {
      ...wildOn,
      buy(ctx) {
        ctx.money(-1500);
        ctx.achieve('ditto');
        const r = ctx.addMon('132', { bond: 25 });
        return { icon: 'swirl', title: '你的梦幻打了个喷嚏', text: `回去的路上，它打了个喷嚏，塌成一摊粉色的泥。图鉴识别：{ditto}，4.0 公斤。梦幻也是 4.0 公斤，两个都会「变身」。论坛上一直有人说，百变怪是复制梦幻失败的产物。\n摊主的电话打不通了。${boxed(r)}` };
      },
      poke(ctx) {
        ctx.data.sp = '132';
        ctx.data.shiny = false;
        return {
          icon: 'swirl',
          title: '它变成了你',
          text: '那只「梦幻」看了你一眼，变成了你。两个你对视了一会儿，它的眼睛还是两个点。\n摊主卷起纸板就跑，把它扔在了原地。它变回了{ditto}。',
          choices: wildChoices(ctx),
        };
      },
      prof(ctx) {
        ctx.achieve('ditto');
        ctx.attrUp('wisdom');
        return { icon: 'phone', title: '{prof}说他买过', text: '{prof}在电话那头翻了半天资料：「梦幻 4 公斤，百变怪也是 4 公斤，两个都会变身。有一种说法，百变怪就是复制梦幻失败的产物。」\n「别买。」「为什么？」「我买过。」' };
      },
    },
  },

  // ═════════════ 人气投票（「沙奈朵是我老婆」）：只写论坛吵架、刷票、封号 ═════════════
  {
    id: 'meme_waifu_poll',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 2,
    when: (ctx) => ctx.alive.length > 0,
    run(ctx) {
      const mon = ctx.member({ filter: (m) => !SPECIES[m.sp].legendary }) || ctx.lead();
      ctx.data.mon = mon ? mon.uid : null;
      keep(ctx, { w: ctx.mn(mon) });
      return {
        icon: 'chartup',
        title: '人气投票又吵翻了',
        text: '训练家论坛的年度人气投票，第一名照例是{gard}。每一票后面都跟着一条留言：「我老婆。」「是我的。」「楼上已举报。」\n你在榜单里找到了{w}，第 213 名，3 票。',
        choices: [
          { key: 'vote', label: '给{w}投一票' },
          { key: 'brush', label: '注册小号刷票' },
          { key: 'fight', label: '去吵架区看看' },
        ],
      };
    },
    on: {
      vote(ctx) {
        ctx.bond(findMon(ctx, ctx.data.mon), 5);
        return { icon: 'chartup', title: '{w}有 4 票了', text: '第二天变成了 5 票。多出来的那一票，IP 地址在{home}。\n晚上妈妈打来电话，没提这件事，只问你吃了没有。' };
      },
      brush(ctx) {
        ctx.set('memeBanned');
        return { icon: 'chartdown', title: '你被封号了', text: '你注册了 3 个小号，刚投完，连同主号一起被封了。\n封号公告上，前面 47 个是「沙奈朵是我老婆1」到「沙奈朵是我老婆47」，第 48 个是你。' };
      },
      fight(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '帖子在 900 楼被锁了', text: '吵架区的置顶是一条图鉴原文：「沙奈朵为了保护训练家，会制造出小型的黑洞。」\n楼下：「所以它是我老婆。」「所以你会被吸进去。」帖子在 900 楼被锁了。' };
      },
    },
  },

  // ═════════════ 刷闪光刷了三年 ═════════════
  {
    id: 'meme_shiny_hunter',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'grass' || h === 'forest'),
    run(ctx) {
      return {
        icon: 'sparkle',
        title: '这片草丛他蹲了三年',
        text: '路边草丛里蹲着一个大哥，胡子很长，身边插着一块牌子：「第 8191 只」。\n他在等一只闪光的，概率是 8192 分之一。「下一只就是了。」这句话他说了三年。',
        choices: [
          { key: 'wait', label: '蹲下来陪他等' },
          { key: 'odds', label: '告诉他概率早改了' },
          { key: 'meal', label: '给他买份盒饭（100 金币）', ...cost(ctx, 100) },
        ],
      };
    },
    on: {
      ...wildOn,
      wait(ctx) {
        if (ctx.chance(0.2 + (ctx.attr('luck') - 5) * 0.03)) {
          const sp = ctx.wild({ habitat: ['grass', 'forest'] });
          ctx.data.sp = sp;
          ctx.data.shiny = true;
          ctx.vars.w = wildName(sp, true);
          return {
            icon: 'sparkle',
            title: '闪光的，在你这边',
            text: '你刚蹲下，面前的草就动了。钻出来一只{w}，颜色不对，闪着光。\n大哥看了看它，又看了看你，把牌子拔起来翻了个面。背面写着：「第 1 只」。',
            choices: wildChoices(ctx),
          };
        }
        return { title: '蹲到了天黑', text: '你陪他蹲到天黑，草丛里钻出来 41 只，颜色全对。他把牌子改成了「第 8232 只」。\n你提醒他已经超过 8192 了。他说：「概率不是这么算的。」' };
      },
      odds(ctx) {
        ctx.attrUp('wisdom');
        return { title: '他换了一片草丛', text: '大哥愣了很久：「改成多少了？」「4096 分之一。」\n他看了看牌子上的 8191，算了一会儿：「那我早该出两只了。」他拔起牌子，换了一片草丛。' };
      },
      meal(ctx) {
        ctx.money(-100);
        ctx.attrUp('luck');
        return { icon: 'bowl', title: '他吃饭也盯着草丛', text: '他接过盒饭，眼睛没离开草丛。\n吃到一半，他说了三年来第一句和闪光无关的话：「咸了。」' };
      },
    },
  },

  // ═════════════ 头痛的可达鸭在举牌 ═════════════
  {
    id: 'meme_psyduck',
    type: 'travel',
    group: 'meme',
    weight: 4,
    run(ctx) {
      ctx.data.sp = '054';
      ctx.data.shiny = false;
      return {
        icon: 'bubble',
        title: '路边的可达鸭在举牌',
        text: '一只{psy}抱着脑袋在路边站了一上午。图鉴说它一直头痛，痛到极点会放出念力，放完自己也不记得。\n现在它把双手举过头顶，每只手里夹着一块纸板，不知道谁塞的：「今天不上班」「别问，头疼」。',
        choices: [
          { key: 'sign', label: '塞一块自己写的牌子' },
          { key: 'rub', label: '帮它揉揉太阳穴' },
          ballChoice(ctx, 'throw'),
        ],
      };
    },
    on: {
      sign(ctx) {
        ctx.attrUp('courage');
        return { icon: 'bubble', title: '{rival}回了你一块牌子', text: '你在纸板上写了「{rival}是笨蛋」，塞进它手里，拍照发给了{rival}。\n一个小时后，{rival}发回来一张照片：同一只{psy}，牌子换成了「{player}才是笨蛋」。' };
      },
      rub(ctx) {
        if (ctx.chance(0.5 + (ctx.attr('charm') - 5) * 0.05)) {
          const r = ctx.addMon('054', { bond: 40 });
          return { icon: 'heart', title: '{psy}失业了', text: `你揉了十分钟，它的头不疼了，双手放了下来，两块纸板掉在地上。围观拍照的小孩嘘了一声，散了。\n它捡起一块纸板看了看，跟在了你后面。${boxed(r)}` };
        }
        ctx.attrUp('charm');
        return { title: '一松手又疼了', text: '你揉了十分钟，一松手，它又抱住了脑袋。你又揉了十分钟，一松手，又抱住了。\n你走的时候，已经揉了一个半小时。' };
      },
      throw(ctx) {
        const res = throwBall(ctx);
        if (res.noBall) return { title: '一个球都没有', text: '你摸遍了背包，一个球都没有。{psy}举着牌子看你翻了半天。' };
        if (res.ok) return { icon: 'ball', title: '收服了{psy}', text: `球飞过去的时候，它的头痛正好发作，念力把球定在了半空。\n定了五秒，它忘了自己在干什么。球「咔哒」一声把它装了进去，它在球里还举着双手。${boxed(res.r)}` };
        return { title: '球弹回来了', text: '球飞到一半，它的头痛发作了。念力把球原路弹了回来，正中你的脑门。\n它看着你，好像在想刚才发生了什么。它确实不记得了。' };
      },
    },
  },

  // ═════════════ 在现实里抓虚拟宝可梦的手机游戏 ═════════════
  {
    id: 'meme_pogo',
    type: 'travel',
    group: 'meme',
    weight: 4,
    minCh: 1,
    when: (ctx) => ctx.alive.length > 0,
    run() {
      return {
        icon: 'phone',
        title: '全镇的人都在低头抓宝',
        text: '镇上最近流行一款手机游戏：在现实世界里抓虚拟的宝可梦。广场上站满了低头扔球的人。\n一只真的{dnite}在喷泉边站了一上午，等人跟它合影，一个都没等到。',
        choices: [
          { key: 'app', label: '下载这个游戏' },
          { key: 'walk', label: '边走边玩' },
          { key: 'shout', label: '喊「那边有只真的」' },
        ],
      };
    },
    on: {
      ...wildOn,
      app(ctx) {
        return { icon: 'phone', title: '抓到了一只虚拟的{lead}', text: `你在游戏里扔了 20 个球，抓到了一只虚拟的{lead}。游戏送了你一张兑换券，你拿去商店换了${ctx.give('ball')}。\n真的{lead}一直坐在你脚边，看完了全程。` };
      },
      walk(ctx) {
        ctx.data.sp = '058';
        ctx.data.shiny = false;
        return {
          icon: 'dash',
          title: '被{dog}追了三条街',
          text: '你低头走了五公里，游戏提示你孵出了一颗虚拟的蛋。抬头一看，你站在别人家的院子里，院子里有一只{dog}。\n它追了你三条街，游戏里的步数又多了两公里。到了第三条街，它停下来喘气，冲你摇尾巴。',
          choices: wildChoices(ctx),
        };
      },
      shout(ctx) {
        ctx.attrUp('charm');
        return { title: '「那个不算。」', text: '大家抬头看了一眼{dnite}，又低下头：「那个不算，游戏里没有。」\n只有一个老奶奶走过去跟它合了影。她没装这个游戏，她以为大家都在看天气预报。' };
      },
    },
  },

  // ═════════════ 把图鉴当真的人 ═════════════
  {
    id: 'meme_dex_check',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 2,
    when: (ctx) => ctx.alive.length > 0,
    run() {
      return {
        icon: 'list',
        title: '图鉴核实小组在开会',
        text: '宝可梦中心的会议室门口贴着：「图鉴核实小组　第 112 次例会」。\n白板上写着三条：{snorlax}一天吃 400 公斤，已核实（请了一只，吃了一天）；{mag}体温 1 万度，待核实；{muk}走过的地方三年不长草，核实中（第 2 年）。',
        choices: [
          { key: 'mag', label: '报名核实熔岩蜗牛' },
          { key: 'lead', label: '请他们核实{lead}' },
          { key: 'muk', label: '去看臭臭泥那块地' },
        ],
      };
    },
    on: {
      mag(ctx) {
        const m = ctx.money(300);
        ctx.attrUp('courage');
        return { icon: 'flame', title: '温度计化了', text: `组长给了你一支温度计。你在山上找到一只{mag}，把温度计伸过去，温度计化了。\n组长在白板上写：「温度计不够用，已核实」。核实补贴 ${m} 金币。` };
      },
      lead(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'list', title: '{lead}比图鉴高 2 厘米', text: '组长拿卷尺量了{lead}，比图鉴上写的高了 2 厘米。\n全组沉默了一分钟。然后有人举手，提议召开第 113 次例会。' };
      },
      muk(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'sprout', title: '那块地一根草都没有', text: '组长带你去看实验田。一年前，一只{muk}从中间走过。\n地上一根草都没长，旁边立着一块牌子：「还剩 1 年，请勿踩踏」。你踮着脚绕了一圈，回去以后鞋底还是冒了一晚上泡。' };
      },
    },
  },

  // ═════════════ 100 级的鲤鱼王能不能打赢 1 级的超梦 ═════════════
  {
    id: 'meme_power_talk',
    type: 'travel',
    group: 'meme',
    weight: 4,
    when: (ctx) => ctx.alive.length > 0,
    run() {
      return {
        icon: 'swords',
        title: '滑梯上的世纪之争',
        text: '公园的滑梯上，两个小学生吵了一下午：「100 级的{karp}，能不能打赢 1 级的{two}？」\n抱着鲤鱼王的那个看见了你，眼睛一亮：「你来评评理！」',
        choices: [
          { key: 'no', label: '「打不赢。」', tag: '战斗' },
          { key: 'yes', label: '「打得赢。」' },
          { key: 'essay', label: '从种族值开始分析' },
        ],
      };
    },
    on: {
      no(ctx) {
        ctx.battle(
          {
            kind: 'trainer',
            prize: 60 * (ctx.tier + 1),
            countLoss: false,
            foe: {
              name: '小学生 豆豆',
              team: [{ sp: '129', lvl: Math.min(100, ctx.lvl + 4) }],
              ai: 'basic',
              intro: '鲤鱼王，上！让他看看什么叫 100 级！',
              winLine: '它今天没睡好。',
              loseLine: '看见没！100 级！',
              items: {},
            },
          },
          { win: 'kid_win', lose: 'kid_lose' },
        );
        return { kind: 'trainer', title: '「它 100 级！」', text: '「那你跟我的鲤鱼王打！它 100 级！」\n他说的 100 级是他自己数的：他每天喂它一次，喂了 100 天。' };
      },
      kid_win: () => ({ icon: 'pen', title: '本子上多了一行', text: '另一个小学生掏出本子，认真记下：「100 级的{karp}打不过{lead}。超梦待定。」\n抱鲤鱼王的那个说，他明天去找一只超梦来试试。' }),
      kid_lose: () => ({ icon: 'pen', title: '你输给了一只鲤鱼王', text: '另一个小学生掏出本子，在「证据」那一页写下了你的名字。\n你看了一眼，前面还有 3 个人。' }),
      yes(ctx) {
        ctx.attrUp('charm');
        return { icon: 'bubble', title: '又吵到了天黑', text: '另一个小学生掏出图鉴：「鲤鱼王 20 级就进化了，100 级的鲤鱼王根本不存在！」\n抱鲤鱼王的那个想了想：「按住 B 键。」两个人又吵到天黑，被各自的妈妈拎回了家。' };
      },
      essay(ctx) {
        ctx.attrUp('wisdom');
        return { title: '「那你几级？」', text: '你从种族值讲到招式，从招式讲到天气，讲了二十分钟。\n两个小学生听完，对视了一眼，一起问你：「那你几级？」' };
      },
    },
  },

  // ═════════════ 攻略本说稀有宝可梦凌晨三点刷新 ═════════════
  {
    id: 'meme_late_night',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 2,
    when: (ctx) => ctx.seg.habitats.some((h) => ['grass', 'forest', 'night', 'mountain'].includes(h)),
    run() {
      return {
        icon: 'moon',
        title: '凌晨三点，草丛里全是人',
        text: '攻略本上写着：稀有宝可梦只在凌晨三点刷新。你定了闹钟，三点整摸进了草丛。\n草丛里已经蹲了十几个穿睡衣的训练家，一人一个手电筒。有人往旁边挪了挪：「也是看攻略本来的？」',
        choices: [
          { key: 'squat', label: '蹲下一起等' },
          { key: 'last', label: '翻到攻略本最后一页' },
          { key: 'sleep', label: '回去睡觉' },
        ],
      };
    },
    on: {
      ...wildOn,
      squat(ctx) {
        const sp = ctx.wild({ rarityMin: 3 });
        ctx.data.sp = sp;
        ctx.data.shiny = ctx.shinyRoll();
        ctx.vars.w = wildName(sp, ctx.data.shiny);
        return {
          icon: 'moon',
          title: '真的刷新了',
          text: '四点十分，草丛一动，钻出来一只{w}。十几个人同时扔出了球，球在半空撞成一团，滚了一地。\n{w}吓了一跳，扭头往你这边跑了过来。',
          choices: wildChoices(ctx),
        };
      },
      last(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'book', title: '最后一页有一行小字', text: '「本书部分内容为编辑部猜测。」下面还有一行：「编辑部也在草丛里，穿蓝色睡衣。」\n你抬起头。一个穿蓝色睡衣的人冲你点了点头。' };
      },
      sleep(ctx) {
        ctx.attrUp('luck');
        return { icon: 'zzz', title: '你回去睡了', text: '第二天，攻略本出了修订版。封面是一张凌晨五点的照片：十几个穿睡衣的训练家在草丛里睡着了，几只野生宝可梦在翻他们的背包。\n照片下面印着：「实拍：稀有宝可梦刷新现场」。' };
      },
    },
  },

  // ═════════════ 由弹幕操控的训练家（和那块螺旋纹的化石） ═════════════
  {
    id: 'meme_danmaku',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'camera',
        title: '这个训练家由弹幕操控',
        text: '路口有个训练家举着手机直播：「我的每一步都由弹幕决定。」他在这个路口转了三天，还没走出去。\n弹幕在刷：「上」「上」「下」「打开背包」「问化石」。',
        choices: [
          { key: 'cmd', label: '发一条弹幕「右」' },
          ctx.has('fossil') ? { key: 'fossil', label: '掏出你的贝壳化石' } : { key: 'ask', label: '问他「化石」是什么' },
          { key: 'pass', label: '从他旁边走过去' },
        ],
      };
    },
    on: {
      cmd(ctx) {
        const m = ctx.money(100);
        return { icon: 'camera', title: '他往右撞上了电线杆', text: `你发了一条「右」。他往右走了一步，撞上了电线杆。\n弹幕刷了一屏「好」。直播间给你打赏了 ${m} 金币，备注：「再来」。` };
      },
      fossil(ctx) {
        ctx.give('ball', 3);
        return { icon: 'shell', title: '弹幕安静了一秒', text: '然后开始刷屏：「化石！」「是化石大人！」「问化石！」\n他对着你的【贝壳化石】鞠了三个躬，问它往哪走。化石没说话，弹幕说这就是答案：原地不动。他在化石前面摆了 3 个【精灵球】当供品，供品归你。' };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'shell', title: '「我们的精神领袖。」', text: '他掏出一块石头，上面画着一圈一圈的螺旋：「走不下去的时候，我们就问它。」\n你问它准不准。他说上次它让大家往左，他们往左走了三天，回到了这个路口：「准。这个路口很好。」' };
      },
      pass: () => ({ title: '他跟了你一条街', text: '你从他旁边走了过去，弹幕开始刷「跟上那个人」。\n他跟了你一条街，直到弹幕刷了一条「蹲下」。你回头的时候，他还蹲在那里。' }),
    },
  },

  // ═════════════ 命中率玄学 ═════════════
  {
    id: 'meme_move_desc',
    type: 'travel',
    group: 'meme',
    weight: 3.5,
    when: (ctx) => ctx.alive.length > 0,
    run() {
      return {
        icon: 'target',
        title: '95% 的招式打空了五次',
        text: '{lead}在河边练招，招式说明上写着命中率 95%。它连着打空了五次，第六次打中了你。\n钓鱼的大叔看了一眼：「小朋友，记住，凡是不到 100 的，都是五五开。」',
        choices: [
          { key: 'drill', label: '陪它练到打中为止' },
          { key: 'swap', label: '换个命中 100 的招式' },
          { key: 'ohko', label: '问大叔一击必杀呢' },
        ],
      };
    },
    on: {
      drill(ctx) {
        ctx.train(1);
        return { icon: 'dumbbell', title: '第 27 次打中了', text: '{lead}高兴得原地转了五圈，第 28 次又打空了。\n大叔点了点头：「对，就是这样。」' };
      },
      swap(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'book', title: '命中 100，威力 40', text: '你翻遍招式书，找到一个命中 100% 的招式，威力 40。\n{lead}用了一次，打中了。对面的木桩掉了一小块漆。' };
      },
      ohko(ctx) {
        ctx.attrUp('luck');
        return { title: '「三成，其实是零。」', text: '大叔说，一击必杀写的是三成，其实是零。\n他年轻时靠一击必杀赢过一场决赛，后来再也没中过。现在他每天坐在这里钓鱼，劝每一个路过的年轻人。' };
      },
    },
  },
];

export const MEME_EVENTS = EVENTS.map(withVars);
