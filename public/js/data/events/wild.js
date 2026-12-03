// 野外遭遇：草丛、水边、山洞里碰见的宝可梦，和图鉴上那些一本正经的怪设定
// 写「图鉴说」的地方都是官方图鉴里真有的条目（意译），不要自己编。
import { SPECIES, SPECIES_LIST } from '../species.js';
import { evoList } from '../../core/monster.js';
import { wildEvent, wildChoices, wildOn, throwBall, randomItem } from './common.js';

// ───────────── 小工具 ─────────────
const nameOf = (ctx) => `【${ctx.data.shiny ? '闪光' : ''}${SPECIES[ctx.data.sp].name}】`;
function setW(ctx) {
  ctx.vars.w = nameOf(ctx);
}
/** 固定某一只宝可梦出场（自己写 run 的事件用） */
function meet(ctx, sp) {
  ctx.data.sp = sp;
  ctx.data.shiny = ctx.shinyRoll();
  setW(ctx);
}
const boxed = (r) => (r && r.text ? '\n' + r.text : '');
const NO_BALL = { key: 'x', disabled: true, note: '背包里没有精灵球' };
const ballChoice = (ctx, key, label) => (ctx.bestBall() ? { key, label } : { ...NO_BALL, key, label });

// 地图上的「夜晚 / 遗迹 / 雪地 / 火山 / 沙漠」在宝可梦数据里没有对应的栖息地，
// 换成相近的栖息地，再按属性挑；挑不出来就只按栖息地。
const HAB_ALIAS = {
  night: { habitat: ['forest', 'cave', 'city'], types: ['dark', 'ghost', 'poison', 'flying', 'bug', 'psychic'] },
  ruins: { habitat: ['cave', 'mountain', 'city'], types: ['psychic', 'ghost', 'rock', 'ground'] },
  snow: { habitat: ['mountain', 'cave', 'sea', 'water'], types: ['ice'] },
  volcano: { habitat: ['mountain', 'cave'], types: ['fire', 'rock', 'ground'] },
  desert: { habitat: ['mountain', 'grass'], types: ['ground', 'rock'] },
};
function hasPool(ctx, habitat, types, rarityMax = 4) {
  const r = ctx.run.region;
  return SPECIES_LIST.some((s) => !s.legendary && s.rarity <= rarityMax && s.habitats.some((h) => habitat.includes(h)) && (s.regions === 'all' || s.regions.includes(r)) && s.types.some((t) => types.includes(t)));
}
function wildIn(ctx, h, opts = {}) {
  const a = HAB_ALIAS[h];
  if (!a) return ctx.wild({ ...opts, habitat: h });
  return ctx.wild({ ...opts, habitat: a.habitat, types: hasPool(ctx, a.habitat, a.types, opts.rarityMax) ? a.types : undefined });
}

// ───────────── 按地点的开场白：[标题, 正文]，{w} 是宝可梦名 ─────────────
const INTRO = {
  grass: [
    ['草丛里窜出一只{w}', '你刚踏进草丛，一只{w}就跳了出来。草丛就是这么用的。'],
    ['差点踩到一只{w}', '你一脚踩下去，脚底下「吱」了一声。一只{w}从你鞋边弹开，毛都竖起来了。'],
    ['{w}拦住了路', '一只{w}站在小路正中间。你往左，它往左。你往右，它往右。'],
    ['和{w}对上了眼', '你和一只{w}隔着草丛对视了十秒。谁先眨眼谁输。你输了。'],
    ['草丛一直在动', '草丛动了五分钟。一只{w}钻出来，嘴里叼着一根草，若无其事。'],
  ],
  forest: [
    ['树上掉下来一只{w}', '「啪嗒」，一只{w}从树上掉下来，落在你脚边。它爬起来拍掉身上的叶子，假装是自己跳下来的。'],
    ['树洞里有双眼睛', '你往树洞里看了一眼。树洞里也有一双眼睛在看你。是一只{w}。'],
    ['{w}叼着树果', '一只{w}从灌木里钻出来，嘴里叼着一颗树果。看见你，它把树果整个吞了下去，以防万一。'],
    ['{w}在树荫下躺着', '一只{w}在树荫下躺成一个「大」字，看见你也没打算起来。'],
  ],
  water: [
    ['水面冒泡了', '水面「咕嘟」冒了一串泡泡。一只{w}探出头来，吐了你一脸水。'],
    ['岸边的{w}', '一只{w}蹲在岸边的石头上晒太阳，晒得很认真，还翻了个面。'],
    ['{w}溅了你一身', '「哗啦！」一只{w}从水里跳出来又落回去，溅了你一身，然后探出头来看效果。'],
    ['洗脸的时候', '你蹲在溪边洗脸。水里有一只{w}，也在看你洗脸。'],
  ],
  sea: [
    ['浪冲上来一只{w}', '一个浪打过来，沙滩上多了一只晕头转向的{w}。下一个浪又把它冲回去一半。'],
    ['礁石上的{w}', '一只{w}坐在礁石上看海，看了很久。你也跟着看了一会儿，海上什么都没有。'],
    ['{w}掉进了自己挖的坑', '一只{w}在沙滩上挖坑，挖得太深，自己爬不出来了。'],
    ['船边跟着一只{w}', '渡船边上，一只{w}一直跟着船游。它游得比船快，游远了还会绕回来等。'],
  ],
  cave: [
    ['黑暗里有张脸', '洞里伸手不见五指。你打开手电，正对上一只{w}的脸。你们同时叫了一声。'],
    ['洞顶掉下来一只{w}', '有东西从洞顶掉到了你头上。你摸了摸，热的，会动。是一只{w}。'],
    ['岩缝里卡着一只{w}', '一只{w}往一条很窄的岩缝里钻，钻到一半卡住了。你帮它拔了出来，它转过身来看着你。'],
    ['洞里有回声', '你喊了一声「有人吗」，回声喊了三遍。第四遍是一只{w}喊的。'],
  ],
  mountain: [
    ['悬崖边的{w}', '一只{w}站在悬崖边上，站得很稳。你站得不太稳。'],
    ['落石里钻出来一只{w}', '山上滚下来一串石头。灰尘散开，一只{w}从石头堆里钻出来，甩了甩脑袋。'],
    ['{w}盯着你的便当', '你坐在半山腰吃便当，一只{w}在旁边坐下来看。你吃一口，它咽一口口水。'],
    ['雾里有个影子', '山上起了雾。雾里有个影子，你走它也走，你停它也停。雾散了，是一只{w}，离你只有一步。'],
  ],
  city: [
    ['垃圾桶里钻出一只{w}', '路边的垃圾桶倒了，一只{w}从里面钻出来，头上顶着半个饭盒。'],
    ['公园长椅上的{w}', '公园长椅上，一只{w}和一个老爷爷并排晒太阳。老爷爷说它每天下午三点准时来，比他还准时。'],
    ['{w}偷了煎饼', '煎饼摊老板大喊「抓住它！」。一只{w}叼着一张煎饼从你脚边冲过去，然后在你面前停下来，开始吃。'],
    ['屋顶上的{w}', '你抬头一看，屋顶上有一只{w}在俯视整条街，好像这条街是它家的。'],
    ['纸箱成精了', '小巷里有一只{w}在翻纸箱。看见你，它把纸箱扣在自己头上，假装自己是纸箱。'],
  ],
  snow: [
    ['雪堆叫了一声', '你踢了一脚路边的雪堆。雪堆「嗷」了一声，里面是一只{w}。'],
    ['雪地上的脚印', '雪地上有一串小脚印。你跟着走了五分钟，脚印绕了个圈，绕到了你身后。是一只{w}。'],
    ['冰面上的{w}', '结冰的湖面上，一只{w}在滑来滑去。摔了一跤，爬起来接着滑。'],
  ],
  volcano: [
    ['热气里走出来一只{w}', '一阵火山灰飘过去，一只{w}从热气里走出来，身上还冒着烟。'],
    ['温泉里的{w}', '一只{w}泡在温泉里，只露出半个脑袋。你也想泡，它往旁边挪了挪。'],
    ['岩浆边的{w}', '一只{w}趴在岩浆边上取暖。你陪它站了一分钟，鞋底开始发软。'],
  ],
  ruins: [
    ['石柱后面的{w}', '石柱后面，一只{w}探出半个身子看你。你走近一步，它缩回去，又探出来。'],
    ['壁画动了', '你在看墙上的壁画，壁画里的宝可梦眨了一下眼。不是壁画，是一只{w}贴在墙上。'],
    ['石碑旁的{w}', '倒塌的神殿里，一只{w}蹲在一块石碑旁边。碑上的字你一个也不认识，它好像认识。'],
  ],
  night: [
    ['草丛里亮起两个光点', '天黑以后，草丛里亮起两个小光点。光点眨了一下。是一只{w}。'],
    ['帐篷外有动静', '半夜，帐篷外窸窸窣窣。你打开手电，一只{w}正在翻你的背包，嘴里叼着你的袜子。'],
    ['月光下的{w}', '月光下，一只{w}坐在石头上看月亮。你也看了一眼，月亮挺圆的。'],
  ],
  desert: [
    ['沙子里冒出来一只{w}', '你一脚踩空，沙子下面有东西在动。一只{w}钻了出来，吐了一口沙。'],
    ['仙人掌的影子里', '一只{w}躲在仙人掌的影子里乘凉。影子很窄，它侧着身子站。'],
  ],
};

// ───────────── 图鉴当真：这些宝可梦出现时，有机会用它们自己的开场白 ─────────────
const DEX = {
  '019': [['{w}不会只有一只', '图鉴说，看见一只{w}，附近就还有四十只。你数到第十一只就放弃了，决定只管眼前这只。']],
  '025': [['{w}在冒火花', '一只{w}的脸颊噼里啪啦地冒火花。图鉴上写过，有人宣布要召集一大批皮卡丘建发电站。\n它看见你手里的精灵球，往后退了一步。']],
  '037': [['{w}在晒尾巴', '一只{w}趴在路边，六条尾巴摊开晒太阳。按图鉴的说法，它刚出生只有一条尾巴，被训练家疼爱才会分成六条。\n这只是野生的，不知道是谁疼的。'], ['{w}在打盹', '一只{w}缩成一团睡觉，尾巴盖在身上当被子。图鉴上写着：抱起来暖乎乎的。你蹲下来，它睁开了一只眼。']],
  '038': [['{w}在看你', '一只{w}站在高处，九条尾巴慢慢地摆。图鉴说，抓住它一条尾巴，会被诅咒一千年。\n你把手插进了口袋。']],
  '040': [['一团粉色的毛', '路边有一团粉色的毛，一摸，是一只{w}。图鉴原话是：摸到它的毛就停不下来。\n你摸了五分钟，它开始鼓气了。'], ['{w}在膨胀', '一只{w}吸了一大口气，越鼓越大。图鉴说它吸气能一直鼓下去，没有上限。\n你决定在它挡住太阳之前做点什么。']],
  '041': [['又是超音蝠', '洞里飞出来一只{w}。这是今天的第十四只，你已经不想数了。']],
  '052': [['{w}在找东西', '一只{w}低着头在路边转圈，鼻子都快贴到地上了。图鉴说它晚上会上街找别人掉的零钱。\n现在是白天。它在加班。']],
  '054': [['{w}抱着头', '一只{w}抱着脑袋站在水边，一动不动。图鉴里写着，它一直头疼，疼到极点会爆发出奇怪的力量，事后自己不记得。\n它现在看起来离极点不远了。']],
  '079': [['{w}在钓鱼', '一只{w}把尾巴泡在河里钓鱼。图鉴说它钓着钓着就会忘了自己在钓鱼，在河边发一整天呆。\n它的尾巴上挂着一条鱼，挂了很久了。'], ['{w}的尾巴被咬了', '一只{w}在河边坐着，尾巴上咬着一只别的宝可梦。据图鉴记载，它尾巴被咬了，一整天都不会发现。\n它确实没发现。']],
  '081': [['地上躺着一只{w}', '一只{w}掉在地上，一动不动。图鉴上说，它没电了就会掉下来，给它电池就能重新动。\n你翻遍背包，只找到一个遥控器。']],
  '096': [['{w}在闻你', '一只{w}凑过来，用鼻子在你身上闻来闻去。图鉴说它闻一闻就知道人在做什么梦。\n你今天还没睡，它有点失望。']],
  '129': [['{w}在跳', '一只{w}在浅水里一下一下地跳。图鉴对它的评价是：偶尔能跳很高，但从来不超过两米。\n你看了十分钟，最高的一次大概三十厘米。']],
  '163': [['{w}单脚站着', '树枝上有一只{w}，单脚站着。图鉴说它总是单脚站，换脚快到看不见。\n你盯了两分钟，没看见它换。但它确实换了。']],
  '179': [['一团{w}', '一只{w}的毛蓬成了平时的两倍大。图鉴里有一条：静电攒多了毛就会变大，这时候摸它会被电。\n你的手已经伸出去了。']],
  '203': [['{w}的尾巴在嚼东西', '一只{w}在吃草，它的尾巴也在嚼，嘴里什么都没有。图鉴说它的尾巴有自己的小脑子，闻到好闻的味道会自己咬上去。\n你早饭吃的是煎饼。']],
  '220': [['{w}拱出了温泉', '一只{w}用鼻子拱地找吃的，拱出了一个冒热气的坑。图鉴上真的写了：它有时候会拱出温泉。\n它自己也吓了一跳。']],
  '225': [['{w}拎着一袋吃的', '一只{w}用尾巴卷着一袋吃的，盯着你。图鉴说它被攻击的时候，会把吃的扔向对手。\n你在考虑要不要假装攻击一下。']],
  '235': [['背上全是脚印的{w}', '一只{w}背上印满了脚印。图鉴说它成年以后，会让同伴在它背上按脚印。\n这只背上大概有四十个。']],
  '300': [['{w}在原地转圈', '一只{w}在追自己的尾巴，追了二十圈，第二十一圈晕倒了。图鉴说它就是这样。']],
  '363': [['一群{w}在吃饭', '沙滩上一群{w}在吃饭，每吃一口就一起拍一次手。图鉴说它们吃饭时会一起拍手，所以吃饭很吵。\n有一只滚了过来，看你带没带吃的。']],
  '707': [['{w}在晃钥匙', '一只{w}举着一串钥匙哗啦哗啦地晃，这是它在吓唬你。图鉴说人们会把金库钥匙交给它，因为它喜欢的钥匙绝不松手。\n你摸了摸口袋，家门钥匙不见了。']],
  '831': [['{w}滚下了山坡', '一只{w}从山坡上滚下来，弹了两下，站起来接着吃草。图鉴说它的毛是很好的缓冲，从悬崖掉下去也能爬起来。']],
  '948': [['这不是玛瑙水母', '一只长得很像【玛瑙水母】的宝可梦从树根后面跑出来，跑得很快。图鉴特意写了：它长得像玛瑙水母，但完全是另一个物种。\n它叫{w}。图鉴写得很坚决。']],
};

function basicIntro(ctx) {
  const dex = DEX[ctx.data.sp];
  if (dex && ctx.chance(0.7)) return ctx.pick(dex);
  return ctx.pick(INTRO[ctx.data.hab] || INTRO.grass);
}
function habitatSpecies(opts) {
  return (ctx) => {
    const h = ctx.pick(ctx.seg.habitats);
    ctx.data.hab = h;
    return wildIn(ctx, h, opts);
  };
}

// 各地区的小龙（wild_dragon）和常见的虫（wild_bug 兜底）
const DRAGON = { kanto: '147', johto: '147', hoenn: '371', sinnoh: '443', unova: '610', kalos: '704', alola: '782', galar: '885', paldea: '996' };
const DRAGON_INTRO = {
  '147': ['水里有一条小龙', '湖里游过一条细长的蓝色影子。按图鉴的说法，{w}很长时间里都被当成传说，直到最近才在水底发现了一小群。\n你可能是那一小群以外，第一个看见它的人。'],
  '371': ['{w}在撞石头', '一只{w}正用脑袋撞一块大石头。图鉴说它一直梦想飞上天，飞不起来，就拿石头出气。\n石头已经碎成两半了。它看上了你旁边那块。'],
  '443': ['岩壁的洞里有牙', '岩壁上有个横着的小洞，洞口露出一排牙。图鉴说{w}就住在这种洞里，有东西靠近就扑出来。\n你离洞口还有三步。'],
  '610': ['树上全是牙印', '一排树上都是新鲜的牙印。图鉴说{w}用牙在树上划印子，标记地盘。\n最后一棵树后面，那只{w}还在划。'],
  '704': ['最弱的龙', '一只{w}在树荫底下慢慢爬，身上黏糊糊的。图鉴说它是最弱的龙属性宝可梦。\n它爬到你脚边，停下了。最弱，也是龙。'],
  '782': ['山里有敲锣声', '山里传来「铛、铛」的金属声。一只{w}在拍自己的鳞片。图鉴说它用拍鳞片来表达心情。\n你听了一会儿，没听出它现在是什么心情。'],
  '885': ['半空中飘着一只{w}', '一只{w}在半空中飘来飘去，像是迷路了。图鉴上说，【多龙巴鲁托】打架的时候，会把它当导弹发射出去。\n它可能就是被发射过来的。'],
  '996': ['晒太阳的{w}', '一只{w}趴在晒得发烫的石头上。图鉴说它用背鳍吸收热量，转成冰的能量，天越热存得越多。\n今天三十五度。它存了一肚子冰。'],
};
const BUG = { kanto: '010', johto: '165', hoenn: '265', sinnoh: '401', unova: '540', kalos: '664', alola: '736', galar: '824', paldea: '919' };

const SLEEPY = [
  ['{w}在打呼噜', '一只{w}缩成一团睡得正香，呼噜声大到别的宝可梦都绕着走。'],
  ['睡着的{w}', '树荫下，一只{w}四脚朝天地睡着了，肚子一起一伏，还在说梦话。'],
];

export const WILD_EVENTS = [
  // ═════════════ 最常见的遭遇（按地点） ═════════════
  wildEvent({ id: 'wild_basic', weight: 34, species: habitatSpecies({ rarityMax: 3 }), intro: basicIntro }),
  wildEvent({ id: 'wild_basic2', weight: 18, species: habitatSpecies({}), intro: basicIntro }),

  // ═════════════ 打瞌睡：可以偷偷扔球 ═════════════
  wildEvent({
    id: 'wild_sleepy',
    weight: 6,
    intro(ctx) {
      if (ctx.data.sp === '287') return ['{w}在树上睡觉', '一只{w}挂在树枝上睡觉。图鉴说它每天要躺二十个小时，一天只吃三片叶子。\n你算了算，现在叫醒它，它今天就只剩不到四个小时了。'];
      return ctx.pick(SLEEPY);
    },
    extra: (ctx) => (ctx.bestBall() ? [{ key: 'sneak', label: '蹑手蹑脚地扔球' }] : []),
    on: {
      sneak(ctx) {
        setW(ctx);
        const res = throwBall(ctx, { mult: 1.6 });
        if (res.noBall) return { title: '没球了', text: '你蹑手蹑脚地翻遍了背包，一个球都没有。{w}翻了个身，接着睡。' };
        if (res.ok) return { icon: 'ball', title: '{w}在睡梦中进了球', text: `球轻轻碰了它一下，它连眼睛都没睁就被吸了进去。在球里，它好像翻了个身。${boxed(res.r)}` };
        return { title: '{w}醒了', text: '你一脚踩断了一根树枝。{w}一个激灵跳起来，瞪了你一眼，打着哈欠走了。' };
      },
    },
  }),

  // ═════════════ 一直跟着你 ═════════════
  {
    id: 'wild_follower',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'wild',
    weight: (ctx) => 3 + Math.max(0, ctx.attr('charm') - 5) * 1.5 + (ctx.tflag('whisperer') ? 4 : 0),
    run(ctx) {
      meet(ctx, ctx.wild({ rarityMax: 3 }));
      if (ctx.data.sp === '333') {
        return {
          title: '头上落了一只{w}',
          text: '一只{w}落在了你头上，不走了。图鉴说它不怕人，会落在人头上，像一顶棉花帽子。\n路过的人都夸你帽子好看。',
          choices: [
            { key: 'take', label: '「那就一起走吧。」' },
            { key: 'shoo', label: '把它从头上拿下来' },
          ],
        };
      }
      return {
        title: '{w}一直跟着你',
        text: ctx.pick([
          '你走它也走，你停它也停。回头一看，一只{w}立刻抬头看天。',
          '从早上开始，就有一只{w}跟在你后面。你分给它半个饭团，它吃完了，还跟着。',
          '一只{w}跟了你一路。你进宝可梦中心，它在门外等。你上厕所，它也在门外等。',
        ]),
        choices: [
          { key: 'take', label: '「要不要一起走？」' },
          { key: 'shoo', label: '「回家去吧。」' },
        ],
      };
    },
    on: {
      take(ctx) {
        setW(ctx);
        const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 45 });
        if (ctx.data.sp === '333') return { icon: 'heart', title: '{w}入队了', text: `你没把它从头上拿下来，它就这么入了队。以后你戴不了别的帽子了。${boxed(r)}` };
        return { icon: 'heart', title: '{w}入队了', text: `它叫了一声，自己钻进了你手里的精灵球。你都没来得及扔。${boxed(r)}` };
      },
      shoo(ctx) {
        setW(ctx);
        if (ctx.data.sp === '333') return { title: '帽子飞走了', text: '你把{w}从头上拿下来，放到了树枝上。它在树枝上蹲了三秒，飞到了下一个路人的头上。' };
        return { title: '{w}换了个人跟', text: '它在原地站了一会儿，然后跟上了下一个路过的训练家。' };
      },
    },
  },

  // ═════════════ 受伤的宝可梦（六尾是装的） ═════════════
  {
    id: 'wild_injured',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'wild',
    weight: 4,
    run(ctx) {
      meet(ctx, ctx.wild({ rarityMax: 3 }));
      const heal = ['superpotion', 'potion', 'berry'].find((k) => ctx.has(k));
      ctx.data.heal = heal;
      return {
        icon: 'cross',
        title: '路边有一只受伤的{w}',
        text: ctx.pick(['一只{w}倒在路边，腿上有一道口子，叫得很小声。', '一只{w}缩在石头后面发抖，身上有被别的宝可梦咬过的牙印。']),
        choices: [
          heal ? { key: 'heal', label: '拿药给它治' } : { key: 'heal', label: '拿药给它治', disabled: true, note: '背包里没有回复道具' },
          { key: 'carry', label: '抱它去宝可梦中心' },
          { key: 'leave', label: '加快脚步走开' },
        ],
      };
    },
    on: {
      heal(ctx) {
        setW(ctx);
        ctx.take(ctx.data.heal);
        ctx.attrUp('charm');
        if (ctx.data.sp === '037' || ctx.data.sp === '038') {
          ctx.attrUp('courage');
          return { title: '{w}是装的', text: '药刚喷上去，{w}就跳起来跑了，跑得比你见过的任何宝可梦都快。\n图鉴说它遇到比自己强的对手，会装受伤，找机会逃跑。你被一只{w}认定为「比自己强」。' };
        }
        if (ctx.chance(0.7)) {
          const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 60 });
          return { icon: 'heart', title: '{w}跟你走了', text: `伤口包好以后，你起身要走。{w}一瘸一拐地跟了上来，跟了两百米，你停下来等它。${boxed(r)}` };
        }
        return { title: '{w}好了', text: '{w}站起来活动了一下腿，跑回了草丛。跑之前，它回头叫了两声。' };
      },
      carry(ctx) {
        setW(ctx);
        ctx.attrUp('charm');
        if (ctx.data.sp === '037' || ctx.data.sp === '038') {
          ctx.attrUp('courage');
          return { icon: 'cross', title: '护士小姐检查了五分钟', text: '你抱着{w}走了两个小时。护士小姐检查了五分钟：「它很健康。它就是不想跟你打。」\n图鉴说，它遇到比自己强的对手会装受伤。你算是被它认证过了。' };
        }
        ctx.bondAll(3);
        return { icon: 'cross', title: '把{w}送到了宝可梦中心', text: '你抱着{w}走了两个小时。护士小姐接过去：「交给我们吧。」\n她顺手把你的队伍也检查了一遍，没收钱。' };
      },
      leave(ctx) {
        setW(ctx);
        return { title: '你走开了', text: '你走出一百米，回头看了一眼。{w}已经站起来了，正走到另一个路人面前，重新倒下。' };
      },
    },
  },

  // ═════════════ 抢吃的 ═════════════
  wildEvent({
    id: 'wild_thief',
    weight: 4,
    max: 2,
    intro(ctx) {
      if (ctx.data.sp === '052' && ctx.run.money > 0) {
        const n = Math.min(ctx.run.money, ctx.ri(30, 120));
        ctx.money(-n);
        return ['{w}叼走了你的零钱', `你弯腰系鞋带的工夫，一只{w}从你兜里叼走了 ${n} 金币。图鉴说它喜欢圆的东西。\n金币是圆的。`];
      }
      if (ctx.has('berry')) {
        ctx.take('berry');
        return ['{w}抢了你的橙橙果', '你刚掏出一颗橙橙果，一只{w}冲过来叼走就跑。跑出去十米，它停下来，当着你的面吃完了。'];
      }
      return ['便当被{w}吃了', '你转身洗了个手，回来便当盒已经空了。一只{w}坐在旁边舔爪子，脸上还粘着一粒米。'];
    },
  }),

  // ═════════════ 稀有的宝可梦 ═════════════
  wildEvent({
    id: 'wild_rare',
    weight: (ctx) => 2 + Math.max(0, ctx.attr('luck') - 5) * 1.2,
    max: 2,
    minCh: 1,
    species: (ctx) => ctx.wild({ rarityMin: 3 }),
    intro: [
      ['是稀有的{w}！', '你揉了揉眼睛，又揉了一遍。没看错，是一只{w}。你拿球的手开始抖了。'],
      ['有人蹲了它三年', '旁边的训练家压低声音：「别动，是{w}。我在这儿蹲了三年。」\n他刚说完，你们俩同时伸手掏球。'],
      ['图鉴叫个不停', '图鉴突然「嘀嘀嘀」叫个不停。前面不远处，一只{w}正在喝水。它好像听见了。'],
    ],
  }),

  // ═════════════ 夜里 ═════════════
  wildEvent({
    id: 'wild_night',
    weight: (ctx) => (ctx.tflag('night') ? 10 : 4),
    species: (ctx) => wildIn(ctx, 'night'),
    intro: INTRO.night,
  }),

  // ═════════════ 钓鱼 ═════════════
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
        return {
          icon: 'rod',
          title: ctx.pick(['钓了一下午，空军', '钓上来一只旧靴子']),
          text: ctx.pick(['浮漂一下午没动过。旁边的老爷爷钓上来三条，一条都没分你。', '你钓上来一只旧靴子、两个易拉罐和一团水草。靴子是左脚的，你决定接着钓右脚。']),
        };
      }
      let sp = ctx.chance(0.25) ? '129' : ctx.wild({ habitat: ['water', 'sea'], types: ['water'] });
      if (ctx.run.region === 'hoenn' && ctx.chance(0.08)) sp = '349';
      if (!SPECIES[sp].types.includes('water')) sp = '129'; // 钓竿钓上来的总得是水里的
      meet(ctx, sp);
      const tail = sp === '129' ? '\n它在岸上跃起。但是什么也没有发生。' : sp === '349' ? '\n听说整条河只有几个地方能钓到它。你刚好站在其中一个上面。' : '';
      return {
        icon: 'rod',
        title: '钓上来一只{w}！',
        text: ctx.pick(['浮漂猛地一沉，你用力一拉，钓上来的是{w}！', '竿子弯成了一张弓。拉上来一看，是一只死死咬着钩的{w}。', '「上钩了！」{w}被拉出水面，在半空中甩了你一脸水。']) + tail,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },

  // ═════════════ 母子 ═════════════
  {
    id: 'wild_family',
    type: 'travel',
    group: 'wild',
    weight: 3,
    run(ctx) {
      let sp = ctx.wild({ rarityMax: 3 });
      for (let i = 0; i < 4 && !SPECIES[sp].evo; i++) sp = ctx.wild({ rarityMax: 3 });
      const evo = evoList(SPECIES[sp])[0];
      ctx.data.mom = evo && SPECIES[evo.to] ? evo.to : sp;
      meet(ctx, sp);
      ctx.vars.m = ctx.nm(ctx.data.mom);
      return {
        title: '{w}和它妈妈',
        text: '一只小{w}跟在一只{m}后面，走两步就回头看你一眼。',
        choices: [
          { key: 'ask', label: '蹲下来，伸出手' },
          { key: 'bye', label: '给它们让路' },
        ],
      };
    },
    on: {
      ask(ctx) {
        setW(ctx);
        ctx.vars.m = ctx.nm(ctx.data.mom);
        if (ctx.attr('charm') >= 6 || ctx.chance(0.35)) {
          const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 50 });
          return { icon: 'heart', title: '{m}把孩子推了过来', text: `小{w}跑过来闻了闻你的手。{m}看了你很久，又看了看你的队伍，最后用鼻子把它往你这边推了推，像在送孩子上学。${boxed(r)}` };
        }
        return { title: '{m}吼了一声', text: '你的手刚伸出去，{m}就吼了一声。你把手缩回来，假装在挠头。' };
      },
      bye(ctx) {
        setW(ctx);
        ctx.vars.m = ctx.nm(ctx.data.mom);
        ctx.attrUp('charm');
        return { title: '{w}一家走了', text: '你站到路边让开。{m}带着小{w}慢慢走远。走了一段，小{w}又跑回来闻了闻你的鞋，才去追妈妈。' };
      },
    },
  },

  // ═════════════ 两只野生宝可梦打架 ═════════════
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
        text: '路中间，一只{a}和一只{b}扭打成一团。{a}明显快撑不住了，{b}还在往上扑。',
        choices: [
          { key: 'help', label: '帮{a}一把', tag: '战斗' },
          { key: 'stop', label: '上去劝架' },
          { key: 'watch', label: '找个地方坐下看' },
        ],
      };
    },
    on: {
      help(ctx) {
        ctx.data.sp = ctx.data.b;
        ctx.data.shiny = false;
        ctx.vars.b = ctx.nm(ctx.data.b);
        ctx.battle({ kind: 'wild', canRun: true, canCatch: true, countLoss: false, foe: { name: '野生宝可梦', team: [{ sp: ctx.data.b, lvl: ctx.lvl - 1 }], ai: 'random' } }, { win: 'helped', lose: 'wild_lose', run: 'wild_run', caught: 'wild_caught' });
        return { title: '你挡在了{b}面前', text: '「住手！」你喊完才发现，{lead}已经冲上去了。' };
      },
      helped(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        ctx.vars.b = ctx.nm(ctx.data.b);
        const r = ctx.addMon(ctx.data.a, { bond: 55 });
        return { icon: 'heart', title: '{a}想跟你走', text: `{b}被赶跑了。浑身是土的{a}走过来，在你腿边坐下，不走了。${boxed(r)}` };
      },
      stop(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        ctx.vars.b = ctx.nm(ctx.data.b);
        if (ctx.has('berry')) {
          ctx.take('berry');
          ctx.attrUp('charm');
          return { title: '一颗橙橙果停了战', text: '你把橙橙果掰成两半，一只一半。两只宝可梦愣了一下，埋头吃完，互相看了一眼，各自走了。' };
        }
        return { title: '你递过去一张收据', text: '你翻遍背包，没有树果，只翻出一张宝可梦中心的收据。你把收据递了过去。\n{a}和{b}一起转过来瞪你，然后一起走了。' };
      },
      watch(ctx) {
        ctx.vars.a = ctx.nm(ctx.data.a);
        ctx.vars.b = ctx.nm(ctx.data.b);
        ctx.attrUp('wisdom');
        return { title: '看完了一场架', text: '{a}和{b}打了一个小时，最后握了握爪，各自回家了。\n你在本子上记了三页笔记。' };
      },
      ...wildOn,
    },
  },

  // ═════════════ 捡到蛋 ═════════════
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
        title: '树下有个鸟窝',
        text: '路边的树下掉着一个鸟窝，里面有一颗完好的蛋，还是温的。附近没看见它的爸妈。',
        choices: [
          { key: 'take', label: '揣进怀里带走' },
          { key: 'back', label: '爬上树放回去' },
        ],
      };
    },
    on: {
      take(ctx) {
        const r = ctx.addMon(ctx.data.sp, { origin: 'egg', egg: 3, bond: 50 });
        return { icon: 'egg', title: '队伍里多了一颗蛋', text: `你用围巾把蛋裹好，塞进背包最软的那一格。它偶尔会动一下。每动一下，你都停下来看。${boxed(r)}` };
      },
      back(ctx) {
        ctx.attrUp('charm');
        ctx.attrUp('luck');
        return { title: '你把鸟窝放回了树上', text: '你爬上树，把鸟窝塞回树杈。下来的时候踩空了，摔了个屁股墩。树上传来一声鸟叫。' };
      },
    },
  },

  // ═════════════ 小龙（各地区不一样） ═════════════
  wildEvent({
    id: 'wild_dragon',
    weight: (ctx) => (ctx.talent('dragonblood') ? 6 : 0.6 + Math.max(0, ctx.attr('luck') - 6) * 0.5),
    max: 1,
    minCh: 2,
    species: (ctx) => DRAGON[ctx.run.region] || '147',
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'mountain' || h === 'cave' || h === 'water') || ctx.talent('dragonblood'),
    intro: (ctx) => DRAGON_INTRO[ctx.data.sp] || DRAGON_INTRO['147'],
  }),

  // ═════════════ 闪光传闻 ═════════════
  wildEvent({
    id: 'wild_shiny_rumor',
    weight: 1.5,
    max: 1,
    minCh: 1,
    shiny: (ctx) => ctx.chance(0.5),
    intro: (ctx) => [
      '听说附近有只颜色不对的',
      '宝可梦中心里都在传，附近有一只颜色不对的宝可梦，有人拍到了，照片糊得看不清。\n你出门没走多远，就遇见了一只{w}。' + (ctx.data.shiny ? '' : '你拿它和图鉴对了三遍，颜色一模一样。'),
    ],
  }),

  // ═════════════ 虫 ═════════════
  wildEvent({
    id: 'wild_bug',
    weight: (ctx) => (ctx.tflag('bugfan') ? 10 : 2),
    species(ctx) {
      const sp = ctx.wild({ habitat: ['forest', 'grass'], types: ['bug'] });
      return SPECIES[sp].types.includes('bug') ? sp : BUG[ctx.run.region] || '010';
    },
    intro: [
      ['叶子背面的{w}', '你翻开一片叶子，背面趴着一只{w}，和你大眼瞪小眼。'],
      ['袖子里有东西', '你觉得袖子里痒痒的。抖了抖，抖出来一只{w}。'],
    ],
  }),

  // ═════════════ 能听懂宝可梦说话（天赋） ═════════════
  wildEvent({
    id: 'wild_whisper',
    weight: (ctx) => (ctx.tflag('whisperer') ? 8 : 0),
    intro: [
      ['你听见{w}在说话', '「喂，你能听见我说话吧？」路边一只{w}探出头来，「别人都听不见。我想出去看看。」'],
      ['{w}在喊救命', '你听见一个很小的声音在喊「救命」。一只{w}卡在栅栏缝里：「别光看，拉我一把。」'],
    ],
    extra: () => [{ key: 'invite', label: '「跟我走吧。」' }],
    on: {
      invite(ctx) {
        setW(ctx);
        const r = ctx.addMon(ctx.data.sp, { shiny: ctx.data.shiny, bond: 60 });
        return { icon: 'heart', title: '{w}答应了', text: `「早说嘛。」它跳进了你怀里。${boxed(r)}` };
      },
    },
  }),

  // ═════════════ 大量出现 ═════════════
  wildEvent({
    id: 'wild_swarm',
    weight: 3,
    max: 1,
    intro: [
      ['{w}大量出现！', '今天{place}不知道怎么了，到处都是{w}。一只特别大胆的{w}跑到你面前，挡住了路。'],
      ['{w}在迁徙', '一大群{w}正排着队过路，队伍看不到头。一只掉队的{w}停在你脚边，喘了口气。'],
    ],
  }),

  // ═════════════ 引梦貘人的摆锤（结局：引梦貘人的经纪人） ═════════════
  {
    id: 'wild_hypno',
    type: 'travel',
    group: 'wild',
    weight: 3,
    minCh: 1,
    run(ctx) {
      meet(ctx, '097');
      return {
        icon: 'swirl',
        title: '路边有只引梦貘人在擦摆锤',
        text: '一只{w}坐在路边的石头上，拿手帕擦它的摆锤，擦得很仔细。图鉴说，它找猎物的时候就会擦摆锤。\n它看见了你，把手帕收了起来，开始晃。',
        choices: [
          { key: 'stare', label: '盯着摆锤看', tag: '结局', note: '有几率被催眠，旅程就此结束' },
          ballChoice(ctx, 'blind', '闭上眼睛扔球'),
          { key: 'w_fight', label: `派${ctx.mn(ctx.lead())}上`, tag: '战斗' },
          { key: 'shut', label: '捂住眼睛走开' },
        ],
      };
    },
    on: {
      ...wildOn,
      stare(ctx) {
        setW(ctx);
        const p = Math.max(0.2, Math.min(0.6, 0.4 - (ctx.attr('wisdom') - 5) * 0.04));
        if (ctx.chance(p)) {
          ctx.end('hypno_agent');
          return { icon: 'swirl', title: '你数到二就睡着了', text: '图鉴说，看它的摆锤三秒就会睡着，刚睡醒的人也一样。你只撑了两秒。\n再睁开眼，你坐在一张折叠桌后面，面前有一部手机、一盏补光灯和一份签好的合同。乙方签名是你的字。{w}在镜头前晃摆锤，评论区一直在刷「睡了」。' };
        }
        const roll = ctx.ri(1, 3);
        if (roll === 1) {
          return { title: '你做了个好梦，忘了', text: '你站着打了一分钟盹，做了一个很好的梦，醒来就想不起来了。\n脚边有一只【催眠貘】在舔嘴。图鉴说，好梦想不起来，多半是被它吃了。' };
        }
        if (roll === 2) {
          const lead = ctx.lead();
          ctx.bond(lead, 5);
          if (lead && lead.sp === '129') return { title: '{lead}替你看了', text: '你及时闭上了眼睛，{lead}没有。\n但{lead}平时也只会跃起，所以没人看得出它被催眠了。' };
          return { title: '{lead}替你看了', text: '你及时闭上了眼睛，{lead}没有。接下来的半个小时，{lead}以为自己是一只【鲤鱼王】，在地上一下一下地跃起，跳了四百多下。\n醒过来以后，它一路都贴着你的腿走。' };
        }
        if (ctx.has('berry')) {
          ctx.take('berry', 99);
          return { title: '你站着睡了二十分钟', text: '醒来的时候，背包里的橙橙果全没了，多了一张手写的小票：「助眠服务，已结清。」' };
        }
        const n = Math.min(ctx.run.money, 300);
        if (!n) return { title: '你站着睡了二十分钟', text: '醒来的时候，口袋里多了一张手写的小票：「助眠服务，首次免费。」' };
        ctx.money(-n);
        return { title: '你站着睡了二十分钟', text: `醒来的时候，口袋里多了一张手写的小票：「助眠服务费 ${n} 金币，已从钱包扣除。」` };
      },
      blind(ctx) {
        setW(ctx);
        const res = throwBall(ctx, { mult: 0.7 });
        if (res.noBall) return { title: '一个球都没摸到', text: '你闭着眼睛把背包摸了一遍，一个球都没摸到。睁开眼，{w}已经走了。' };
        if (res.ok) return { icon: 'ball', title: '闭着眼收服了{w}', text: `你闭着眼睛把球扔了出去，听见「咔哒」一声。睁眼一看，{w}在球里，摆锤掉在了球外面。\n你把摆锤捡起来，和球放在了一起。${boxed(res.r)}` };
        ctx.give(res.ball);
        return { title: '球打中了一棵树', text: '你闭着眼睛扔出去，听见「咚」的一声。睁眼一看，球打中了一棵树。\n{w}已经走了。球被放回了你脚边，擦得很干净。' };
      },
      shut(ctx) {
        setW(ctx);
        return { title: '你捂着眼睛走了', text: '你捂着眼睛往前走，撞了三棵树。摆锤「嗖嗖」的声音一直跟到第三棵树才停。' };
      },
    },
  },

  // ═════════════ 路边的精灵球（霹雳电球 / 哎呀球菇） ═════════════
  {
    id: 'wild_fake_ball',
    type: 'travel',
    group: 'wild',
    weight: 3,
    run(ctx) {
      const foon = ['unova', 'kalos', 'galar', 'paldea'].includes(ctx.run.region);
      meet(ctx, foon ? '590' : '100');
      return {
        icon: 'ball',
        title: '路边有个精灵球',
        text: foon
          ? '草丛里躺着一个精灵球，半埋在土里。\n你隐约记得，图鉴上有一种宝可梦长得像精灵球，等人走近就喷毒孢子。为什么长成这样，图鉴说没人知道。'
          : '路边躺着一个精灵球，不知道是谁掉的。\n你隐约记得图鉴上写过：有一种宝可梦长得太像精灵球，很多人去捡，都被电过。',
        choices: [
          { key: 'grab', label: '捡起来' },
          { key: 'poke', label: '找根树枝戳一下' },
          ballChoice(ctx, 'test', '扔一个真球过去'),
        ],
      };
    },
    on: {
      ...wildOn,
      grab(ctx) {
        setW(ctx);
        ctx.attrUp('courage');
        if (ctx.data.sp === '590') return { title: '「精灵球」喷了你一脸', text: '你弯腰一捡，「精灵球」抖了抖，喷了你一脸孢子。你打了十七个喷嚏。\n打完喷嚏，{w}还蹲在原地，像在等你再捡一次。', choices: wildChoices(ctx) };
        return { title: '「精灵球」睁开了眼睛', text: '你的手刚碰到它，它睁开了眼睛。你的头发竖了一下午。\n{w}放完电，哈哈大笑了一阵。图鉴说它一兴奋就放电，放完就大笑。', choices: wildChoices(ctx) };
      },
      poke(ctx) {
        setW(ctx);
        ctx.attrUp('wisdom');
        if (ctx.data.sp === '590') return { title: '「精灵球」长了手', text: '树枝戳上去软软的。「精灵球」底下伸出两只小手，把树枝推开了。是一只{w}。', choices: wildChoices(ctx) };
        return { title: '树枝冒烟了', text: '你戳了一下，树枝冒了一股烟，前头焦了。「精灵球」上睁开一双眼睛，盯着你。是一只{w}。', choices: wildChoices(ctx) };
      },
      test(ctx) {
        setW(ctx);
        const res = throwBall(ctx, { mult: 1.2 });
        if (res.noBall) return { title: '没有真球', text: '你摸遍背包，一个真的精灵球都没有。{w}自己滚走了。' };
        if (res.ok) {
          if (ctx.data.sp === '590') return { icon: 'ball', title: '球装进了球里', text: `你的球碰到它，「咔哒」一声把它吸了进去。现在是一个长得像精灵球的宝可梦，待在一个精灵球里。${boxed(res.r)}` };
          return { icon: 'ball', title: '球装进了球里', text: `两个球撞在一起，你的那个先打开了，把{w}吸了进去。晃了三下，不动了。${boxed(res.r)}` };
        }
        return { title: '{w}滚走了', text: '你的球砸中了它，弹了回来。{w}看了看你的球，又低头看了看自己，好像第一次知道自己长这样。然后滚走了。' };
      },
    },
  },

  // ═════════════ 路中间的树（树才怪） ═════════════
  {
    id: 'wild_sudowoodo',
    type: 'travel',
    group: 'wild',
    weight: 3,
    run(ctx) {
      meet(ctx, '185');
      ctx.data.old = ctx.chance(0.5);
      return {
        icon: 'tree',
        title: '路中间长了一棵树',
        text: '一棵小树挡在路中间。没有风，它的树枝在抖。\n图鉴上有一句：没有风的时候树枝在抖，那就不是树。' + (ctx.data.old ? '\n树旁边坐着一个老爷爷，拿着量角器，在量它的手臂。' : ''),
        choices: [
          { key: 'water', label: '往树上浇水', tag: '战斗' },
          { key: 'knock', label: '敲一敲树干' },
          ctx.data.old ? { key: 'grandpa', label: '问老爷爷在干嘛' } : null,
        ].filter(Boolean),
      };
    },
    on: {
      ...wildOn,
      water(ctx) {
        setW(ctx);
        const card = wildOn.w_fight(ctx);
        const squirt = ctx.alive.find((m) => SPECIES[m.sp].types.includes('water'));
        return { ...card, title: '{w}跳起来了！', text: `${squirt ? `${ctx.mn(squirt)}朝树上喷了一口水。` : '你把水壶里的水全泼了上去。'}\n「树」跳了起来，甩着手臂朝你冲过来。图鉴说它最讨厌水。看得出来。` };
      },
      knock(ctx) {
        setW(ctx);
        ctx.attrUp('wisdom');
        return { title: '敲起来像石头', text: '叩叩。手感像石头，指节有点疼。图鉴说它装成树，身体其实更接近岩石。\n「树」把手臂又举高了一点，装得更认真了。', choices: wildChoices(ctx) };
      },
      grandpa(ctx) {
        setW(ctx);
        const g = ctx.give('berry');
        return { icon: 'book', title: '{w}的老粉丝', text: `老爷爷推了推眼镜：「这只的手臂四十五度，标准品。去年那只才四十三度。」\n他给你看了一本《树才怪月刊》，又塞给你${g}：「别抓它。」` };
      },
    },
  },

  // ═════════════ 半空中的锯齿纹（变隐龙） ═════════════
  {
    id: 'wild_kecleon',
    type: 'travel',
    group: 'wild',
    weight: 2.5,
    run(ctx) {
      meet(ctx, '352');
      return {
        icon: 'eye',
        title: '半空中飘着一道锯齿纹',
        text: '你面前一米的地方，飘着一道红色的锯齿形条纹，离地半米，下面什么都没有。\n图鉴说，变隐龙能把全身变成周围的颜色，只有肚子上的锯齿纹变不了。',
        choices: [
          { key: 'call', label: '「我看见你了。」' },
          { key: 'grab', label: '伸手抓那道条纹' },
          { key: 'ignore', label: '假装没看见' },
        ],
      };
    },
    on: {
      ...wildOn,
      call(ctx) {
        setW(ctx);
        return { title: '{w}现身了', text: '条纹顿了一下。一只{w}慢慢显出了颜色，绿得发深。图鉴说它颜色越深越健康。\n这只看起来状态很好，也很高兴有人发现了它。', choices: wildChoices(ctx) };
      },
      grab(ctx) {
        setW(ctx);
        return { title: '{w}吓了一跳', text: '你的手刚碰到条纹，{w}吓得变回了原来的颜色，舌头「啪」地弹出来，卷走了你的帽子。\n过了两秒，帽子被吐了回来。湿的。', choices: wildChoices(ctx) };
      },
      ignore(ctx) {
        setW(ctx);
        ctx.attrUp('charm', -1);
        return { title: '身后传来一声「哼」', text: '你从条纹旁边走过去，假装没看见。身后传来很小的一声「哼」。\n图鉴说，它太久没人注意，就会生闷气，再也不现身。你伤了一只宝可梦的心。' };
      },
    },
  },

  // ═════════════ 站岗的探探鼠 ═════════════
  {
    id: 'wild_patrat',
    type: 'travel',
    group: 'wild',
    weight: 2.5,
    run(ctx) {
      meet(ctx, '504');
      return {
        icon: 'eye',
        title: '有只探探鼠在站岗',
        text: '路边一只{w}站得笔直，盯着前方，一动不动。图鉴说它们极其谨慎，总有一只在放哨。\n图鉴还说，它发现不了从背后来的敌人。',
        choices: [
          ballChoice(ctx, 'behind', '绕到它背后扔球'),
          { key: 'front', label: '从正面走过去' },
          { key: 'relieve', label: '替它站一会儿岗' },
        ],
      };
    },
    on: {
      ...wildOn,
      behind(ctx) {
        setW(ctx);
        const res = throwBall(ctx, { mult: 1.8 });
        if (res.noBall) return { title: '没有球', text: '你绕到它背后，才发现背包里一个球都没有。你又绕了回去。它还盯着前方。' };
        if (res.ok) return { icon: 'ball', title: '从背后收服了{w}', text: `你绕了一大圈，走到它背后。它还盯着前方，球碰到它的时候，它都没回头。\n图鉴写的是真的。${boxed(res.r)}` };
        return { title: '{w}回头了', text: '你踩断了一根树枝。{w}一转身，你们对视了三秒。它腮帮子里存的吃的掉了一地，捡都没捡就跑了。' };
      },
      front(ctx) {
        setW(ctx);
        return { title: '草丛里冒出二十个脑袋', text: '你从正面走过去。{w}把尾巴竖了起来，草丛里冒出二十个脑袋，全都竖着尾巴看你。\n你站住了。二十个脑袋又缩了回去，只剩它一个。', choices: wildChoices(ctx) };
      },
      relieve(ctx) {
        setW(ctx);
        const g = ctx.give('berry');
        return { icon: 'berry', title: '你替{w}站了一班岗', text: `你站到它旁边，学它盯着前方。它看了你一会儿，放心地吃饭去了。图鉴说，没人放哨它们就不安心。\n半小时后它回来了，从腮帮子里吐给你${g}，还是温的。` };
      },
    },
  },

  // ═════════════ 两只朝北鼻 ═════════════
  {
    id: 'wild_nosepass',
    type: 'travel',
    group: 'wild',
    weight: 2.5,
    run(ctx) {
      meet(ctx, '299');
      return {
        icon: 'compass',
        title: '两只朝北鼻在吵架',
        text: '路边两只{w}在吵架，吵得很凶，但谁也没法转过脸去对着对方，只能并排站着，一起冲着北边吵。\n图鉴说，两只朝北鼻离得近了，鼻子会互相排斥，没法面对面。',
        choices: [
          { key: 'compass', label: '借它们的鼻子认方向' },
          { key: 'mediate', label: '上去劝架' },
          { key: 'close', label: '凑近看看' },
        ],
      };
    },
    on: {
      ...wildOn,
      compass(ctx) {
        setW(ctx);
        const g = ctx.give(randomItem(ctx));
        return { icon: 'compass', title: '你朝北走了一个小时', text: `图鉴说，旅行的人会看朝北鼻来认方向。你认准了北，走了一个小时，才想起来{town}在南边。\n回来的路上，你在草丛里捡到了${g}。` };
      },
      mediate(ctx) {
        setW(ctx);
        ctx.attrUp('courage');
        return { title: '你被两个鼻子推开了', text: '你想把其中一只的脑袋掰过来。掰到一半，两个鼻子一起发力，把你推出去两米。\n两只{w}看着你摔在地上，不吵了。其中一只没走。', choices: wildChoices(ctx) };
      },
      close(ctx) {
        setW(ctx);
        if (ctx.bestBall()) {
          if (ctx.chance(0.35)) {
            const res = throwBall(ctx, { sure: true });
            return { icon: 'ball', title: '球自己飞过去了', text: `你刚凑近，背包里的精灵球一个接一个飞出去，「啪啪啪」吸在了它鼻子上。其中一个的按钮被压了一下，「咔哒」。\n你收服了一只{w}，用的是它自己吸过去的球。${boxed(res.r)}` };
          }
          return { title: '精灵球吸在了它鼻子上', text: '你刚凑近，背包里的精灵球一个接一个飞出去，「啪啪啪」吸在了它鼻子上。图鉴说它遇到危险，会用磁力把铁的东西吸到身上。\n你花了十分钟才把球一个个掰下来。它全程看着北边。' };
        }
        if (ctx.has('bike')) return { icon: 'bike', title: '自行车飞出去了', text: '你刚凑近，背包里的自行车飞了出去，吸在了它脸上。\n你花了二十分钟，才把一百万的自行车从它脸上撬下来。车把歪了。' };
        return { title: '它对你没兴趣', text: '你凑近看了半天。你身上没有一样铁的东西，它连鼻子都没动一下。' };
      },
    },
  },
];
