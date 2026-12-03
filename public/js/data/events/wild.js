// 野生精灵遭遇
import { SPECIES } from '../species.js';
import { wildEvent, wildChoices, wildOn } from './common.js';

// 按地点的开场白：[标题, 正文]，{w} 是精灵名
const INTRO = {
  grass: [
    ['草丛里窜出一只{w}', '草丛沙沙作响，一只{w}探出了脑袋。'],
    ['遇见了一只{w}', '你差点踩到一只趴在草里的{w}，它吓得跳了起来。'],
    ['{w}拦住了去路', '一只{w}站在小路中间，好奇地盯着你看。'],
    ['草丛里有动静', '高高的草丛里有什么东西在动——是一只{w}！'],
    ['和{w}对上了眼', '你和一只{w}隔着草丛对视了足足十秒钟。'],
    ['被{w}盯上了', '走着走着，你发现有一只{w}一直跟在你身后。'],
  ],
  forest: [
    ['树上掉下来一只{w}', '「啪嗒」一声，一只{w}从树上掉了下来，正好落在你面前。'],
    ['森林深处的{w}', '阳光从树叶间漏下来，一只{w}正在光斑里打盹。'],
    ['{w}在树洞里', '你往树洞里看了一眼，里面有一双眼睛也在看着你——是{w}。'],
    ['林间小道上的{w}', '一只{w}从灌木丛里钻了出来，嘴里还叼着一颗树果。'],
    ['迷路的时候遇见了{w}', '森林里的路越走越窄。一只{w}突然挡在了前面。'],
  ],
  water: [
    ['水面冒出了{w}', '平静的水面突然冒起一串泡泡，一只{w}探出了头。'],
    ['岸边的{w}', '一只{w}正蹲在岸边的石头上晒太阳。'],
    ['{w}溅了你一身水', '「哗啦！」一只{w}从水里跳出来，溅了你一身水。'],
    ['小溪里的{w}', '你蹲下来洗了把脸，发现水里有一只{w}正盯着你。'],
  ],
  sea: [
    ['海浪送来了一只{w}', '一个浪头打过来，沙滩上多了一只晕头转向的{w}。'],
    ['礁石上的{w}', '礁石上有一只{w}，正对着大海发呆。'],
    ['{w}在沙滩上挖坑', '一只{w}在沙滩上挖了个大坑，自己却掉了进去。'],
    ['海面上的{w}', '船边有一只{w}一直跟着游，好像想跟你打招呼。'],
  ],
  cave: [
    ['黑暗中的{w}', '洞窟里伸手不见五指。突然，一双发亮的眼睛出现在你面前——是{w}！'],
    ['洞顶掉下来一只{w}', '有什么东西从洞顶掉到了你的头上。你摸了摸——是一只{w}。'],
    ['岩缝里的{w}', '一只{w}从岩缝里挤了出来，抖了抖身上的灰。'],
    ['洞窟深处的回声', '洞窟深处传来奇怪的叫声。循声走过去，是一只{w}。'],
  ],
  mountain: [
    ['山路上的{w}', '陡峭的山路上，一只{w}稳稳地站在悬崖边。'],
    ['落石之后出现了{w}', '一阵落石之后，烟尘里走出来一只{w}。'],
    ['山顶的{w}', '爬到半山腰歇脚的时候，一只{w}凑过来看你的便当。'],
    ['云雾里的{w}', '山上起了雾，一只{w}的影子在雾中若隐若现。'],
  ],
  city: [
    ['垃圾桶里钻出一只{w}', '路边的垃圾桶突然倒了，一只{w}从里面钻了出来。'],
    ['公园里的{w}', '公园的长椅上，一只{w}正在和老爷爷一起晒太阳。'],
    ['{w}在偷吃煎饼', '路边摊的老板大喊：「抓住它！」一只{w}叼着煎饼从你脚边跑过。'],
    ['小巷里的{w}', '昏暗的小巷里，一只{w}警惕地看着你。'],
    ['屋顶上的{w}', '你抬头一看，屋顶上有一只{w}正在俯视整条街。'],
  ],
  snow: [
    ['雪堆里的{w}', '你踢了一脚路边的雪堆，雪堆「嗷」地叫了一声——里面是一只{w}。'],
    ['雪地上的脚印', '雪地上有一串小小的脚印。顺着走过去，一只{w}正在堆雪人。'],
    ['暴风雪中的{w}', '风雪中，一只{w}挡在了前面，好像在为你指路。'],
    ['冰面上的{w}', '结冰的湖面上，一只{w}滑来滑去，玩得不亦乐乎。'],
  ],
  volcano: [
    ['火山灰里的{w}', '一阵火山灰飘过，一只{w}从热气中走了出来。'],
    ['温泉边的{w}', '一只{w}泡在冒着热气的温泉里，舒服得眯起了眼睛。'],
    ['岩浆旁的{w}', '一只{w}趴在岩浆边取暖，看见你以后懒洋洋地抬了抬头。'],
  ],
  ruins: [
    ['遗迹里的{w}', '古老的石柱后面，一只{w}正静静地看着你。'],
    ['壁画中走出来的{w}', '你正在看墙上的壁画，壁画里的{w}突然动了——不，是真的{w}！'],
    ['废墟中的{w}', '倒塌的神殿里，一只{w}守在一块石碑旁边。'],
  ],
  night: [
    ['夜幕下的{w}', '天黑了。一只{w}从黑暗中悄无声息地出现。'],
    ['月光下的{w}', '月光下，一只{w}正在仰望星空。'],
    ['半夜被{w}吵醒', '半夜，帐篷外传来窸窸窣窣的声音。你打开手电筒——是一只{w}。'],
  ],
};

function habitatIntro(ctx) {
  const h = ctx.data.hab;
  return ctx.pick(INTRO[h] || INTRO.grass);
}

export const WILD_EVENTS = [
  // 最常见的遭遇（按地点）
  wildEvent({
    id: 'wild_basic',
    weight: 34,
    species(ctx) {
      const h = ctx.pick(ctx.seg.habitats);
      ctx.data.hab = h;
      return ctx.wild({ habitat: h, rarityMax: 3 });
    },
    intro: habitatIntro,
  }),
  wildEvent({
    id: 'wild_basic2',
    weight: 18,
    species(ctx) {
      const h = ctx.pick(ctx.seg.habitats);
      ctx.data.hab = h;
      return ctx.wild({ habitat: h });
    },
    intro: habitatIntro,
  }),
  // 打瞌睡：多一个偷袭选项
  wildEvent({
    id: 'wild_sleepy',
    weight: 6,
    intro: [
      ['{w}在打瞌睡', '一只{w}缩成一团，睡得正香，还在打呼噜。'],
      ['一只睡着的{w}', '树荫下，一只{w}四脚朝天地睡着了，肚子一起一伏。'],
    ],
    extra(ctx) {
      const b = ctx.bestBall();
      return b ? [{ key: 'sneak', label: '趁它睡着，蹑手蹑脚地扔球' }] : [];
    },
    on: {
      sneak(ctx) {
        const b = ctx.bestBall();
        ctx.take(b);
        ctx.vars.w = ctx.nm(ctx.data.sp);
        if (ctx.chance(Math.min(0.95, ctx.catchP(ctx.data.sp, b) * 1.6))) {
          const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny });
          return { icon: 'sparkle', title: '{w}在睡梦中被收服了', text: `精灵球轻轻碰到它，它连眼睛都没睁开就被吸了进去。等它醒来，已经是你的伙伴了。${r.text ? '\n' + r.text : ''}` };
        }
        return { title: '{w}被吵醒了', text: '你一脚踩断了一根树枝。{w}一个激灵跳起来，瞪了你一眼就跑了。' };
      },
    },
  }),
  // 一直跟着你
  {
    id: 'wild_follower',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'wild',
    weight: (ctx) => 3 + Math.max(0, ctx.attr('charm') - 5) * 1.5 + (ctx.tflag('whisperer') ? 4 : 0),
    run(ctx) {
      const sp = ctx.wild({ rarityMax: 3 });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return {
        title: '{w}一直跟着你',
        text: ctx.pick([
          '你走它也走，你停它也停。回头一看，一只{w}正假装看风景。',
          '从早上开始就有一只{w}跟在后面。你分给它半个饭团，它吃完了还是不走。',
          '{w}远远地跟了你一路。{lead}好像已经和它成了朋友。',
        ]),
        choices: [
          { key: 'take', label: '「要一起走吗？」' },
          { key: 'shoo', label: '轻轻把它赶回去' },
        ],
      };
    },
    on: {
      take(ctx) {
        const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 45 });
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { icon: 'heart', title: '{w}加入了队伍', text: `它高兴地叫了一声，自己钻进了你递过去的精灵球。${r.text ? '\n' + r.text : ''}` };
      },
      shoo(ctx) {
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { title: '和{w}告别', text: '「回家去吧。」它在原地站了很久，直到你走远了才离开。' };
      },
    },
  },
  // 受伤的精灵
  {
    id: 'wild_injured',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'wild',
    weight: 4,
    run(ctx) {
      const sp = ctx.wild({ rarityMax: 3 });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      const heal = ['superpotion', 'potion', 'berry'].find((k) => ctx.has(k));
      ctx.data.heal = heal;
      return {
        icon: 'cross',
        title: '路边有一只受伤的{w}',
        text: ctx.pick(['一只{w}倒在路边，腿上有一道伤口，正发出微弱的叫声。', '{w}缩在石头后面瑟瑟发抖，身上的伤看起来是被别的精灵咬的。']),
        choices: [
          heal ? { key: 'heal', label: '用伤药给它治疗' } : { key: 'heal', label: '用伤药给它治疗', disabled: true, note: '背包里没有回复道具' },
          { key: 'carry', label: '抱着它去精灵驿站' },
          { key: 'leave', label: '狠下心走开' },
        ],
      };
    },
    on: {
      heal(ctx) {
        ctx.take(ctx.data.heal);
        ctx.attrUp('charm');
        ctx.vars.w = ctx.nm(ctx.data.sp);
        if (ctx.chance(0.7)) {
          const r = ctx.addMon(ctx.data.sp, { bond: 60 });
          return { icon: 'heart', title: '被救的{w}成了伙伴', text: `伤口包扎好以后，{w}舔了舔你的手。你起身要走，它一瘸一拐地跟了上来。${r.text ? '\n' + r.text : ''}` };
        }
        return { title: '{w}恢复了精神', text: '{w}很快就能站起来了。它冲你叫了两声，跑回了森林。你的心里暖暖的。' };
      },
      carry(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(3);
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { title: '把{w}送到了精灵驿站', text: '护士小姐接过{w}：「放心吧，交给我们。」\n你多走了两个小时的路，但{lead}一路上都在蹭你的手。' };
      },
      leave(ctx) {
        ctx.attrUp('charm', -1);
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { title: '你走开了', text: '{w}的叫声在身后越来越小。{lead}停下来回头看了好几次。' };
      },
    },
  },
  // 抢吃的
  wildEvent({
    id: 'wild_thief',
    weight: 4,
    max: 2,
    intro: [
      ['{w}抢走了你的午饭', '你刚打开饭盒，一只{w}就冲过来叼走了你的饭团！'],
      ['便当被{w}偷吃了', '休息的时候一转身，便当盒已经空了。罪魁祸首{w}正舔着嘴巴看着你。'],
    ],
  }),
  // 稀有精灵
  wildEvent({
    id: 'wild_rare',
    weight: (ctx) => 2 + Math.max(0, ctx.attr('luck') - 5) * 1.2,
    max: 2,
    minCh: 1,
    species: (ctx) => ctx.wild({ rarityMin: 3 }),
    intro: [
      ['发现了稀有的{w}！', '你揉了揉眼睛——没看错，那是一只很少见的{w}！'],
      ['传说中很少见的{w}', '路过的训练家压低声音说：「快看那边！是{w}！我找了它三年了！」'],
      ['{w}出现了！', '图鉴发出了「嘀嘀」的提示音——附近有稀有的精灵！一只{w}正站在不远处。'],
    ],
  }),
  // 夜晚
  wildEvent({
    id: 'wild_night',
    weight: (ctx) => (ctx.tflag('night') ? 10 : 4),
    species: (ctx) => ctx.wild({ habitat: ['night', 'cave', 'ruins'] }),
    intro: INTRO.night,
  }),
  // 钓鱼
  {
    id: 'wild_fishing',
    type: 'travel',
    repeat: true,
    group: 'wild',
    max: 3,
    when: (ctx) => ctx.has('rod') && ctx.seg.habitats.some((h) => h === 'water' || h === 'sea'),
    weight: (ctx) => (ctx.tflag('fisher') ? 14 : 6),
    run(ctx) {
      const fisher = ctx.tflag('fisher');
      if (!fisher && ctx.chance(0.25)) {
        return { icon: 'rod', title: '钓了一下午的鱼，空军了', text: ctx.pick(['浮漂一动不动。旁边的老爷爷钓上来三条，冲你笑了笑。', '你钓上来一只旧靴子、两个易拉罐，还有一团水草。']) };
      }
      const sp = ctx.chance(0.25) ? '118' : ctx.wild({ habitat: ['water', 'sea'], types: ['water'] });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = `【${ctx.data.shiny ? '闪光' : ''}${SPECIES[sp].name}】`;
      return {
        icon: 'rod',
        title: '钓上来一只{w}！',
        text: ctx.pick(['浮漂猛地一沉！你用力一拉——钓上来的是{w}！', '钓竿弯成了一张弓。拉上来一看，{w}正咬着鱼钩不放。', '「上钩了！」{w}被拉出了水面，在半空中扑腾着。']) + (sp === '118' ? '\n……它只会扑腾。' : ''),
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  // 母子
  {
    id: 'wild_family',
    type: 'travel',
    group: 'wild',
    weight: 3,
    run(ctx) {
      let sp = ctx.wild({ rarityMax: 3 });
      for (let i = 0; i < 4 && !SPECIES[sp].evo; i++) sp = ctx.wild({ rarityMax: 3 });
      const kid = sp;
      ctx.data.sp = kid;
      ctx.vars.w = ctx.nm(kid);
      return {
        title: '{w}和它的妈妈',
        text: '一只小小的{w}跟在妈妈身后，走两步就回头看你一眼。看起来它对你很好奇。',
        choices: [
          { key: 'ask', label: '蹲下来，向它伸出手' },
          { key: 'bye', label: '不要拆散它们' },
        ],
      };
    },
    on: {
      ask(ctx) {
        ctx.vars.w = ctx.nm(ctx.data.sp);
        if (ctx.attr('charm') >= 6 || ctx.chance(0.35)) {
          const r = ctx.addMon(ctx.data.sp, { bond: 50 });
          return { icon: 'heart', title: '{w}的妈妈把它托付给了你', text: `小{w}跑过来闻了闻你的手。它的妈妈看了你很久，最后轻轻把它往你这边推了推。${r.text ? '\n' + r.text : ''}` };
        }
        return { title: '{w}躲回了妈妈身后', text: '它的妈妈低吼了一声。你赶紧把手缩了回来。' };
      },
      bye(ctx) {
        ctx.attrUp('charm');
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { title: '目送{w}一家离开', text: '母子俩慢慢走远了。小{w}回头冲你叫了一声，像是在说再见。' };
      },
    },
  },
  // 两只野生精灵打架
  {
    id: 'wild_brawl',
    type: 'travel',
    group: 'wild',
    weight: 3,
    run(ctx) {
      const a = ctx.wild({ rarityMax: 3 });
      let b = ctx.wild({ rarityMax: 3 });
      if (a === b) b = ctx.wild();
      ctx.data.a = a;
      ctx.data.b = b;
      ctx.vars.a = ctx.nm(a);
      ctx.vars.b = ctx.nm(b);
      return {
        title: '{a}和{b}打起来了',
        text: '路中间，一只{a}和一只{b}扭打成一团，谁也不让谁。{a}明显快撑不住了。',
        choices: [
          { key: 'help', label: '帮{a}一把', tag: '战斗' },
          { key: 'stop', label: '拿出树果分给它们' },
          { key: 'watch', label: '在旁边看热闹' },
        ],
      };
    },
    on: {
      help(ctx) {
        ctx.data.sp = ctx.data.b;
        ctx.vars.b = ctx.nm(ctx.data.b);
        ctx.battle({ kind: 'wild', canRun: true, canCatch: true, countLoss: false, foe: { name: '野生精灵', team: [{ sp: ctx.data.b, lvl: ctx.lvl - 1 }], ai: 'random' } }, { win: 'helped', lose: 'wild_lose', run: 'wild_run', caught: 'wild_caught' });
        return { title: '你挡在了{b}面前', text: '「住手！」{lead}冲了上去。' };
      },
      helped(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        const r = ctx.addMon(ctx.data.a, { bond: 55 });
        return { icon: 'heart', title: '{a}想报答你', text: `{b}被赶跑了。浑身是伤的{a}一瘸一拐地走过来，把头靠在了你的腿上。它决定跟着你。${r.text ? '\n' + r.text : ''}` };
      },
      stop(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        ctx.vars.b = ctx.nm(ctx.data.b);
        if (ctx.has('berry')) {
          ctx.take('berry');
          ctx.attrUp('charm');
          return { title: '一颗树果化解了战争', text: '你把橙橙果掰成两半，一只一半。两只精灵愣了一下，开始埋头吃果子，好像忘了刚才在打架。' };
        }
        return { title: '你没有树果', text: '你翻遍背包也没找到树果。两只精灵打着打着，自己累了，各自回家了。' };
      },
      watch(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        ctx.vars.b = ctx.nm(ctx.data.b);
        return { title: '看了一场精彩的打架', text: '{a}和{b}打了一个小时，最后握手言和了。{lead}看得津津有味，还学了两招。' };
      },
      ...wildOn,
    },
  },
  // 捡到蛋
  {
    id: 'wild_egg',
    type: 'travel',
    group: 'wild',
    weight: 3,
    max: 1,
    run(ctx) {
      let sp = ctx.wild();
      for (let i = 0; i < 5 && !SPECIES[sp].evo; i++) sp = ctx.wild();
      ctx.data.sp = sp;
      return {
        icon: 'egg',
        title: '鸟窝里有一颗蛋',
        text: '路边的树下有一个被风吹落的鸟窝，里面躺着一颗完好的精灵蛋。附近好像没有它的爸爸妈妈。',
        choices: [
          { key: 'take', label: '带走它，好好照顾' },
          { key: 'back', label: '把鸟窝放回树上' },
        ],
      };
    },
    on: {
      take(ctx) {
        const r = ctx.addMon(ctx.data.sp, { origin: 'egg', egg: 3, bond: 50 });
        return { icon: 'egg', title: '队伍里多了一颗蛋', text: `你用围巾把蛋包好放进了背包。它偶尔会轻轻地动一下。${r.text ? '\n' + r.text : ''}` };
      },
      back(ctx) {
        ctx.attrUp('charm');
        ctx.attrUp('luck');
        return { title: '你把鸟窝放回了树上', text: '你爬上树，小心翼翼地把鸟窝放回了树杈。下来的时候，你觉得自己今天运气会很好。' };
      },
    },
  },
  // 龙
  wildEvent({
    id: 'wild_dragon',
    weight: (ctx) => (ctx.talent('dragonblood') ? 6 : 0.6 + Math.max(0, ctx.attr('luck') - 6) * 0.5),
    max: 1,
    minCh: 2,
    species: () => '075',
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'mountain' || h === 'cave') || ctx.talent('dragonblood'),
    intro: [
      ['山洞深处的小龙', '洞窟深处，一只{w}正趴在一堆亮晶晶的石头上，用尾巴擦自己的鳞片。'],
      ['传说中的幼龙', '岩壁上有一道龙形的影子。你绕过去一看——是一只真正的{w}！'],
    ],
  }),
  // 闪光传闻
  wildEvent({
    id: 'wild_shiny_rumor',
    weight: 1.5,
    max: 1,
    minCh: 1,
    shiny: (ctx) => ctx.chance(0.5),
    intro: [
      ['听说附近有颜色奇怪的精灵', '驿站里的人都在说，最近附近有一只颜色很奇怪的精灵。你出门没多久，就遇见了一只{w}。'],
    ],
  }),
  // 虫虫
  wildEvent({
    id: 'wild_bug',
    weight: (ctx) => (ctx.tflag('bugfan') ? 10 : 2),
    species: (ctx) => ctx.wild({ habitat: ['forest', 'grass'], types: ['bug'] }),
    intro: [
      ['树叶背面的{w}', '你翻开一片叶子，背面趴着一只{w}。它和你大眼瞪小眼。'],
      ['{w}落在了你的帽子上', '有什么东西落在了你的帽子上——一只{w}，看起来很喜欢这里。'],
    ],
  }),
  // 精灵语者
  wildEvent({
    id: 'wild_whisper',
    weight: (ctx) => (ctx.tflag('whisperer') ? 8 : 0),
    intro: [
      ['你听见了{w}的心声', '「……你能听见我说话吗？」一只{w}从路边探出头来，「我想看看外面的世界。」'],
      ['{w}在向你求助', '你听见一个小小的声音在喊「救命」。一只{w}被卡在了栅栏里。'],
    ],
    extra: () => [{ key: 'invite', label: '「跟我走吧。」' }],
    on: {
      invite(ctx) {
        const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 60 });
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { icon: 'heart', title: '{w}答应了', text: `「嗯！」它跳进了你的怀里。${r.text ? '\n' + r.text : ''}` };
      },
    },
  }),
  // 大量出现
  wildEvent({
    id: 'wild_swarm',
    weight: 3,
    max: 1,
    intro: [
      ['{w}大量出现！', '今天不知道怎么了，{place}到处都是{w}！一只格外大胆的{w}跑到了你面前。'],
      ['{w}的迁徙季', '成群的{w}正在迁徙，场面十分壮观。一只掉队的{w}停在了你的脚边。'],
    ],
  }),
];
