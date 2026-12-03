// 各地区特有的事件：九个官方地区各一组，每组 5 个，用 region 限定地区。
// 都市传说的成就和结局也在这里：紫苑镇、卡车底下、M神、红色暴鲤龙、幻岛、
// 森之洋馆、人和宝可梦曾经结婚、老房子、围墙小镇、「不是你」、谜拟丘、咖喱、三明治。
// 写法见 docs/文案风格.md。占位符 {w} {s} 这类只在同一个函数里有效，跨函数要从 ctx.data 重新设。
import { SPECIES } from '../species.js';
import { ITEMS } from '../items.js';
import { wildChoices, wildOn, randomItem } from './common.js';

// 在对应章节（徽章数）附近更常见，其他时候用 lo
const near = (tiers, hi, lo = 3) => (ctx) => (tiers.includes(ctx.tier) ? hi : lo);

// 安排一只野生宝可梦：写进 ctx.data，设好 {w}；闪光时返回一句提示，拼在正文后面
function meet(ctx, sp, shiny = ctx.shinyRoll()) {
  ctx.data.sp = sp;
  ctx.data.shiny = !!shiny;
  ctx.vars.w = `【${shiny ? '闪光' : ''}${SPECIES[sp].name}】`;
  return shiny ? '\n它的颜色和图鉴上的不一样。是闪光的！' : '';
}

function findMon(ctx, uid) {
  return ctx.party.find((m) => m.uid === uid) || null;
}

function cost(ctx, n) {
  return ctx.run.money < n ? { disabled: true, note: '钱不够' } : {};
}

export const REGIONAL_EVENTS = [
  // ═════════════ 关东 ═════════════
  {
    id: 'kanto_viridian_oldman',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: near([0], 24, 8),
    maxCh: 2,
    run(ctx) {
      return {
        icon: 'zzz',
        title: '老爷爷躺在路中间',
        text: '常磐市北边的路口，一个老爷爷横躺在地上：「这是私人道路，谁也不许过！」\n他孙女跑过来道歉：「爷爷还没喝咖啡。喝了就好了。」',
        choices: [
          { key: 'coffee', label: '给他买杯咖啡（100 金币）', ...cost(ctx, 100) },
          { key: 'lie', label: '在他旁边躺下' },
          { key: 'detour', label: '绕路走' },
        ],
      };
    },
    on: {
      coffee(ctx) {
        ctx.money(-100);
        ctx.set('kantoOldMan');
        ctx.attrUp('wisdom');
        return {
          icon: 'ball',
          title: '老爷爷演示怎么抓宝可梦',
          text: '他喝完咖啡跳了起来：「看好了，我只演示一遍。」一球收服了路边的【独角虫】，又把它放了。\n演示的那几秒，你训练家卡上的名字变成了「老爷爷」。\n走之前他说：「红莲岛东边那片海，别在那儿来回游。」',
        };
      },
      lie(ctx) {
        ctx.set('kantoOldMan');
        ctx.attrUp('courage');
        return {
          icon: 'zzz',
          title: '路口躺了两个人',
          text: '现在路口躺着两个人。排队的人越来越多，有人支起了卖汽水的摊子。\n孙女端来两杯咖啡。爷爷喝完跳起来，拉着你演示了一遍怎么扔精灵球。那几秒里，你训练家卡上的名字变成了「老爷爷」。',
        };
      },
      detour: () => ({
        icon: 'map',
        title: '你绕到了西边的小路',
        text: '你绕到西边的小路，碰见了{rival}。\n{rival}说：「你也是被老头拦住的吧？」你们俩一起绕了一下午，最后绕回了常磐市。',
      }),
    },
  },
  {
    id: 'kanto_lavender_tower',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: near([3, 4], 12, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'bell',
        tone: 'ghost',
        title: '紫苑镇的那首曲子',
        text: '紫苑镇一天到晚放着同一首曲子，调子又高又细，从宝可梦塔那边飘过来。\n镇口的药店把止痛药和耳塞捆在一起卖，一套 200 金币。',
        choices: [
          { key: 'listen', label: '站着听完一整首' },
          { key: 'tower', label: '进塔里看看' },
          { key: 'plug', label: '买一套（200 金币）', ...cost(ctx, 200) },
        ],
      };
    },
    on: {
      listen(ctx) {
        ctx.achieve('lavender');
        ctx.attrUp('wisdom', -1);
        return {
          icon: 'swirl',
          title: '头开始疼了',
          text: '你等它放完。它没有放完，放到结尾又从头开始了。\n3 个小时以后，你的头开始疼。当天晚上你在梦里也听见了它，还升了一个调。',
        };
      },
      tower(ctx) {
        const note = meet(ctx, ctx.wild({ habitat: ['cave'], types: ['ghost'] }));
        return {
          icon: 'eye',
          tone: 'ghost',
          title: '塔里有一团影子',
          text: '塔里很暗，曲子在这里听得更清楚。楼梯口飘过一团影子，图鉴只显示两个字：「幽灵」。\n等它飘近了，图鉴才认出来，是一只{w}。' + note,
          choices: wildChoices(ctx),
        };
      },
      plug(ctx) {
        ctx.money(-200);
        ctx.bondAll(2);
        return {
          icon: 'bag',
          title: '买了一套耳塞',
          text: '你戴上耳塞，镇上清净了。店员又塞给你一套小号的：「给宝可梦的，它们耳朵比你灵。」\n走出紫苑镇，你发现自己一直在跟着脑子里的调子点头。',
        };
      },
      ...wildOn,
    },
  },
  {
    id: 'kanto_mew_truck',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: near([3], 14, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'map',
        title: '码头边上的卡车',
        text: '枯叶市码头，圣特安努号旁边停着一辆小卡车，停了很多年，没人知道是谁的。\n学校里一直有个说法：用怪力推开这辆卡车，底下藏着一只【梦幻】。',
        choices: [
          { key: 'look', label: '趴下看看车底' },
          { key: 'push', label: '叫{lead}来推' },
          { key: 'ask', label: '问码头工人' },
        ],
      };
    },
    on: {
      look(ctx) {
        ctx.achieve('mew_truck');
        return {
          icon: 'eye',
          title: '车底下有什么',
          text: '你趴在地上往车底看：一个瓶盖，半块饭团，一张褪色的纸条。\n纸条上写着：「这里没有梦幻。——上一个人」',
          choices: [
            { key: 'stay', label: '留下来推卡车（结束旅程）', tag: '结局' },
            { key: 'go', label: '拍拍土走人' },
          ],
        };
      },
      stay(ctx) {
        ctx.end('mew_truck');
        return { icon: 'hand', title: '再推一次就开了', text: '你把背包放下，双手按在车斗上：「再推一次就开了。」\n你说这句话的时候是 10 岁。' };
      },
      go: () => ({
        icon: 'map',
        title: '你拍了拍身上的土',
        text: '你拍拍土走了。走出 10 步，回头看了一眼卡车；又走 10 步，又回头看了一眼。\n走到码头出口，你一共回了 9 次头。',
      }),
      push(ctx) {
        ctx.train(1);
        return {
          icon: 'dumbbell',
          title: '卡车一动没动',
          text: '{lead}顶着车斗推了一下午，卡车一动没动，轮胎底下的灰都没扬起来。\n回去的路上，{lead}一下推开了宝可梦中心的两扇门。护士小姐说，那是自动门。',
        };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '那是我的车', text: '「那车是我的。」码头工人说，「我也想开走。可每次一来，底下都趴着一个小孩。」' };
      },
    },
  },
  {
    id: 'kanto_celadon_arcade',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: near([4], 12, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'ticket',
        title: '玉虹市游戏城',
        text: '玉虹市游戏城一楼全是老虎机，兑奖柜台最上层摆着一只【多边兽】，要 9999 个代币。\n老板说今天的机器特别松。他每天都这么说。',
        choices: [
          { key: 'play', label: '换一把代币（200 金币）', ...cost(ctx, 200) },
          { key: 'poster', label: '凑近看墙上的海报' },
          { key: 'watch', label: '看隔壁大叔玩' },
        ],
      };
    },
    on: {
      play(ctx) {
        ctx.money(-200);
        if (ctx.chance(0.12 + ctx.attr('luck') * 0.01)) {
          return {
            icon: 'sparkle',
            title: '三个 7 连成了一排',
            text: `机器吐出来一大堆代币。你没换多边兽，换了${ctx.give('ultraball', 2)}和${ctx.give('candy')}。\n老板的笑容第一次没那么自然。`,
          };
        }
        return {
          icon: 'coin',
          title: '代币没了',
          text: '200 金币换了 50 个代币，50 个代币变成了 0 个代币，前后 4 分钟。\n老板隔着柜台冲你点头：「明天的机器更松。」',
        };
      },
      poster(ctx) {
        const got = ctx.give(randomItem(ctx));
        return {
          icon: 'mask',
          title: '海报后面有个开关',
          text: `你凑近看海报，手撑了一下墙，墙「咔」地缩进去一截，露出一道往下的楼梯。\n一个{grunt}从楼梯底下冲上来，把海报按回原位，往你手里塞了${got}：「你什么都没看见。」`,
        };
      },
      watch(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'clock', title: '再有 5 分钟就中了', text: '隔壁的大叔在这台机器前坐了 3 天。他说再有 5 分钟就中了。\n你看了 5 分钟。他说再有 5 分钟就中了。' };
      },
    },
  },
  {
    // 很稀有：要先在常磐市看过老爷爷演示，队里有水系宝可梦，到了红莲岛以后才可能出现
    id: 'kanto_missingno',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: 6,
    minCh: 7,
    when: (ctx) => !!ctx.flag('kantoOldMan') && ctx.hasType('water'),
    run(ctx) {
      const mon = ctx.member({ filter: (m) => SPECIES[m.sp].types.includes('water') }) || ctx.lead();
      ctx.data.surf = mon ? mon.uid : null;
      ctx.vars.s = ctx.mn(mon);
      return {
        icon: 'wave',
        title: '红莲岛东边的海岸线',
        text: '红莲岛东边有一条笔直的海岸线，一半是水，一半是岸。\n你想起常磐市那个老爷爷的话：别在这儿来回游。',
        choices: [
          { key: 'surf', label: '骑着{s}来回游' },
          { key: 'shore', label: '听老爷爷的，上岸' },
        ],
      };
    },
    on: {
      surf(ctx) {
        ctx.vars.s = ctx.mn(findMon(ctx, ctx.data.surf));
        // 第六格道具变成 128 个（不满六格就用最后一格）
        const bag = ctx.run.bag;
        const keys = Object.keys(bag).filter((k) => bag[k] > 0 && ITEMS[k]);
        const key = keys.length ? keys[Math.min(5, keys.length - 1)] : 'ball';
        const old = bag[key] || 0;
        bag[key] = old < 128 ? 128 : old + 128;
        ctx.data.item = key;
        ctx.data.now = bag[key];
        ctx.vars.item = `【${ITEMS[key].name}】`;
        ctx.achieve('missingno');
        const slot = keys.length >= 6 ? '背包第六格的' : '背包里的';
        return {
          icon: 'swirl',
          title: '屏幕花了',
          text: `你骑着{s}沿着岸边游了 4 个来回。第 5 个来回，屏幕花了。\n草长到了海里，海长到了天上。一团歪歪扭扭的方块出现在你面前，图鉴上写着：No.000，名字是一串乱码。\n${slot}{item}，从 ${old} 个变成了 ${bag[key]} 个。`,
          choices: [
            { key: 'keep', label: '继续冲浪（结束旅程）', tag: '结局' },
            { key: 'flee', label: '赶紧上岸' },
          ],
        };
      },
      keep(ctx) {
        ctx.end('missingno');
        return { icon: 'swirl', title: '再游一个来回', text: '你调转方向，又游了一个来回，然后又一个。\n对岸的红莲岛变成了一排绿色的方块，你游得更起劲了。' };
      },
      flee(ctx) {
        ctx.vars.item = `【${ITEMS[ctx.data.item || 'ball'].name}】`;
        return {
          icon: 'wave',
          title: '世界慢慢对齐了',
          text: `你上了岸。草回到了地上，海回到了海里，背包里的 ${ctx.data.now || 128} 个{item}没有回去。\n宝可梦中心的护士查了你的训练家卡，名字那一栏是三个方块。第二天才好。`,
        };
      },
      shore(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'wave', title: '你上了岸', text: '你上了岸。走回宝可梦中心的路上，你回头看了一眼：海面上有一小块地方，颜色没对齐。' };
      },
    },
  },

  // ═════════════ 城都 ═════════════
  {
    id: 'johto_ruins_of_alph',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: near([2, 3], 12, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'scroll',
        title: '阿露福遗迹的滑板拼图',
        text: '遗迹地上有一块碎成四块的石板拼图，墙上刻满了像字母又不像字母的符号。\n一个研究员蹲在旁边记笔记：「拼好了会有事发生。拼坏了也会有事发生。」',
        choices: [
          { key: 'solve', label: '蹲下来拼' },
          { key: 'rub', label: '照着墙上的符号描一张' },
          { key: 'ask', label: '问研究员拼坏了会怎样' },
        ],
      };
    },
    on: {
      solve(ctx) {
        const note = meet(ctx, '201');
        return {
          icon: 'portal',
          title: '墙动了一下',
          text: '四块石板咔哒一声归位，整面墙的符号同时亮了一下，然后一个从墙里飘了出来。\n它长得就像墙上那个符号。图鉴管它叫{w}，分类写着「象征宝可梦」，别的什么都没写。' + note,
          choices: wildChoices(ctx),
        };
      },
      rub(ctx) {
        ctx.attrUp('wisdom');
        return {
          icon: 'pen',
          title: '你描了一整面墙',
          text: '你把符号一个个描下来，凑成一句话。研究员翻译：「它写的是『你』『后』『面』。」\n你回头，什么都没有。研究员补充：「哦，也可能是『面』『后』『你』，顺序我还没搞懂。」',
        };
      },
      ask(ctx) {
        ctx.attrUp('courage');
        return { icon: 'bubble', title: '研究员的回答', text: '「拼坏了？」研究员想了想，「上次拼坏的那个人，现在在帮我记笔记。」\n你看了看他手里的笔。他也看了看自己手里的笔。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'johto_slowpoke_well',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: near([2], 11, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'wave',
        tag: ctx.R.villain.name,
        title: '呆呆兽之井',
        text: `井底下传来「叮咚」一声回响。几个${ctx.R.villain.grunt}围着一只【呆呆兽】，想把它的尾巴薅下来卖钱。\n那只呆呆兽还没反应过来发生了什么——它从来不太反应得过来。`,
        choices: [
          { key: 'fight', label: '冲下去赶人', tag: '战斗' },
          { key: 'noise', label: '对着井口大喊一声' },
          { key: 'leave', label: '这井太深了' },
        ],
      };
    },
    on: {
      fight(ctx) {
        ctx.battle(
          {
            kind: 'villain',
            prize: 400,
            foe: {
              name: ctx.R.villain.grunt,
              team: ctx.team(['019', '020'], { lvlOffset: -1 }),
              ai: 'basic',
              intro: '「这尾巴一条能卖好几万！别多管闲事！」',
              winLine: '「可恶，尾巴我不要了！」',
              loseLine: '「哈，小鬼，回家喝奶去！」',
            },
          },
          { win: 'saved', lose: 'lost' },
        );
        return { icon: 'wave', title: '你跳下了井', text: '「住手！」你和{lead}跳了下去，水花溅了那几个人一脸。' };
      },
      saved(ctx) {
        const r = ctx.addMon('079', { bond: 30, met: '呆呆兽之井' });
        return {
          icon: 'heart',
          title: '呆呆兽的尾巴保住了',
          text: `那几个人抱头逃走了。被救的【呆呆兽】看着你，过了 10 秒，才慢慢「哦」了一声。\n它决定跟你走——又过了 10 秒，才迈开第一步。${r.boxed ? '\n' + r.text : ''}`,
        };
      },
      lost(ctx) {
        return { icon: 'heartbreak', title: '你被推进了水里', text: `你被推进井水里，灌了一肚子。等你爬上来，那几个${ctx.R.villain.grunt}已经跑了。\n那只呆呆兽还坐在原地，尾巴居然还在——他们薅了半天没薅动，放弃了。` };
      },
      noise(ctx) {
        if (ctx.chance(0.5)) {
          const r = ctx.addMon('079', { bond: 20, met: '呆呆兽之井' });
          return { icon: 'bell', title: '回声吓跑了他们', text: `你对着井口大喊，声音在井里绕了八圈，听着像有一百个人冲下来。\n那几个人连滚带爬地跑了。呆呆兽顺着回声慢悠悠爬了上来，蹭了蹭你的腿。${r.boxed ? '\n' + r.text : ''}` };
        }
        return { icon: 'bubble', title: '只有你自己的回声', text: '你喊了一嗓子，井里传回来你自己的声音，重复了八次。\n井底下那几个人抬头看了看，继续薅尾巴。呆呆兽也抬头看了看你，继续发呆。' };
      },
      leave: () => ({ icon: 'wave', title: '你没下井', text: '你在井口犹豫了半天。等你下定决心，井底下的人已经走了，连那只呆呆兽也不见了。\n井里只剩「叮咚」一声。' }),
    },
  },
  {
    id: 'johto_ilex_forest',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: near([3], 10, 4),
    minCh: 2,
    run(ctx) {
      const note = meet(ctx, '083');
      return {
        icon: 'tree',
        title: '栎树林里的大葱鸭',
        text: '林子深处，一只{w}抱着一根葱站在原地，被三个举着菜刀和砧板的大叔围住了。\n大叔们盯着的不是它，是那根葱。' + note,
        choices: [
          { key: 'buy', label: '掏钱买下那根葱（300 金币）', ...cost(ctx, 300) },
          ...wildChoices(ctx),
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.vars.w = ctx.nm(ctx.data.sp);
        ctx.money(-300);
        const r = ctx.addMon(ctx.data.sp, { bond: 40, met: '栎树林' });
        return {
          icon: 'leaf',
          title: '葱归你，鸭也归你',
          text: `你买下那根葱，转手还给了{w}。大叔们骂骂咧咧地走了。\n{w}把葱举过头顶朝你敬了个礼，然后跟上了你——它大概觉得，你是唯一一个要葱不要它的人。${r.boxed ? '\n' + r.text : ''}`,
        };
      },
      ...wildOn,
    },
  },
  {
    id: 'johto_bell_tower',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: near([4, 5], 11, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'bell',
        title: '缘朱市的铃铛塔',
        text: '守塔的老人拦在楼梯口：「上去可以，先数台阶。数对了我放你上去。」\n你问一共几级。他说：「我数了 40 年，每次都不一样。」',
        choices: [
          { key: 'climb', label: '一边数一边往上爬' },
          { key: 'ring', label: '直接冲到顶敲钟' },
          { key: 'tea', label: '陪老人喝杯茶' },
        ],
      };
    },
    on: {
      climb(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bell', title: '你数到了 228', text: '你数到 228。老人说：「错了，是 229。」\n你重数，数到 229。他说：「错了，是 228。」\n你放弃了，直接走了上去。他在后面喊：「对喽！」' };
      },
      ring(ctx) {
        if (ctx.chance(0.15 + ctx.attr('luck') * 0.01)) {
          const note = meet(ctx, ctx.wild({ habitat: ['forest'], types: ['flying', 'fire'], rarityMin: 2 }));
          return {
            icon: 'feather',
            title: '钟声招来了点什么',
            text: '钟声「咚」地荡出去，整座城的鸽子都飞了起来。\n其中有一只没走，落在塔檐上看你。是一只{w}，羽毛被夕阳照得五颜六色。' + note,
            choices: wildChoices(ctx),
          };
        }
        ctx.bondAll(3);
        return { icon: 'bell', title: '钟声传了很远', text: '钟声传得很远，远到楼下的老人都听见了。\n他冲上来：「谁让你敲的！这钟一年只敲一次！」你问今年敲过了吗。他愣了一下：「……现在敲过了。」' };
      },
      tea(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(2);
        return { icon: 'cup', title: '一杯凉掉的茶', text: '老人给你倒了杯茶，讲他年轻时怎么追着一只会发光的鸟跑遍全城，最后只追到一根掉下来的羽毛。\n「那羽毛呢？」你问。他摸遍全身：「……昨天拿去垫桌脚了。」' };
      },
      ...wildOn,
    },
  },
  {
    id: 'johto_lake_of_rage',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: near([4, 5], 10, 4),
    minCh: 4,
    run(ctx) {
      meet(ctx, '130', true);
      return {
        icon: 'wave',
        tone: 'water',
        title: '愤怒之湖翻红了',
        text: '整片湖水一下子被掀开，一只通体通红的【暴鲤龙】窜出水面，吼得岸边的树都在抖。\n旁边钓鱼的大叔头也不抬：「红的那只啊，天天来。它也不知道在气什么。」',
        choices: wildChoices(ctx),
      };
    },
    // 先铺 wildOn，再用自己的版本覆盖，这样每个分支都会先记下成就
    on: {
      ...wildOn,
      w_throw(ctx) {
        ctx.achieve('red_gyarados');
        return wildOn.w_throw(ctx);
      },
      w_fight(ctx) {
        ctx.achieve('red_gyarados');
        return wildOn.w_fight(ctx);
      },
      w_feed(ctx) {
        ctx.achieve('red_gyarados');
        return wildOn.w_feed(ctx);
      },
      w_leave(ctx) {
        ctx.achieve('red_gyarados');
        ctx.vars.w = ctx.nm('130');
        return { icon: 'wave', title: '你退回了岸上', text: '你默默退回岸上。那只红色的【暴鲤龙】又吼了一声，一头扎回湖里。\n钓鱼大叔递给你一根竿：「明天这个点再来，它准时。」' };
      },
    },
  },

  // ═════════════ 丰缘 ═════════════
  {
    id: 'hoenn_secret_base',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: near([2, 3], 11, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'home',
        title: '树洞里的秘密基地',
        text: '一棵大树的树洞里藏着一个秘密基地，墙上贴着「非请勿入」，角落摆着一只一动不动的【树才怪】当装饰。\n你盯着它看，它盯着墙看，谁都没眨眼。',
        choices: [
          { key: 'decorate', label: '留个自己的装饰' },
          { key: 'poke', label: '戳一下那个「装饰」' },
          { key: 'leave', label: '悄悄退出去' },
        ],
      };
    },
    on: {
      decorate(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(2);
        return { icon: 'gift', title: '你摆了一块石头', text: '你在角落摆了一块路上捡的石头，端详半天，觉得很有品味。\n第二天路过，石头旁边多了张纸条：「摆得不错。但这是我家。——房主」' };
      },
      poke(ctx) {
        const note = meet(ctx, '185');
        return {
          icon: 'leaf',
          title: '「装饰」动了',
          text: '你伸手一戳，那只「树才怪」猛地抖了一下，假装自己是棵树的计划彻底失败了。\n它气鼓鼓地从墙角蹦出来，是一只如假包换的{w}。' + note,
          choices: wildChoices(ctx),
        };
      },
      leave(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'home', title: '你退了出去', text: '你踮着脚退出树洞，回头看了一眼。那只「树才怪」的树枝，正慢慢转回来对着门口。\n它一直在看着你。你决定不声张。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'hoenn_contest',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: near([3], 10, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'star',
        title: '紫堇市的华丽大赛',
        text: '华丽大赛分「帅气」「美丽」「可爱」几个奖。后台最抢风头的是一只【美纳斯】，据说它的训练家当年带的是一条全场最丑的【丑丑鱼】。\n主持人问你：「上吗？评委就好这一口与众不同。」',
        choices: [
          { key: 'perform', label: '带{lead}登台' },
          { key: 'ugly', label: '问那条丑丑鱼的事' },
          { key: 'watch', label: '坐在台下看' },
        ],
      };
    },
    on: {
      perform(ctx) {
        ctx.bondAll(4);
        if (ctx.chance(0.4 + (ctx.attr('charm') - 5) * 0.06)) {
          ctx.money(500);
          return { icon: 'trophy', title: '拿了「与众不同」奖', text: '{lead}在台上转圈，转到一半被自己绊了一下，顺势躺平不动了。\n全场爆笑，评委起立鼓掌，当场增设了一个「与众不同奖」，奖金 500 金币。' };
        }
        return { icon: 'star', title: '评委给了个礼貌的分', text: '{lead}一上台就怯场，躲到了幕布后面，只露出一条尾巴。\n评委给了个礼貌的分数，还点评道：「这条尾巴，很有想法。」' };
      },
      ugly(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '美纳斯的来历', text: '那位训练家喝着茶说：「它当年丑得评委都不敢看。我天天夸它好看，夸了小半年。」\n「然后呢？」\n「然后它就真的好看了。你说气不气人。」' };
      },
      watch(ctx) {
        ctx.attrUp('charm');
        return { icon: 'star', title: '压轴是一只吼鲸王', text: '压轴出场的是一只【吼鲸王】，塞满了整个舞台，评委被顶到了墙角。\n它只做了一个动作：喷了一口水。全场给了满分。' };
      },
    },
  },
  {
    id: 'hoenn_mt_pyre',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: near([4], 10, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'torii',
        tone: 'ghost',
        title: '送神山的香火',
        text: '送神山上一排排立着小小的墓碑，是训练家给离开的伙伴立的。半山腰坐着一个老婆婆，面前摆着香。\n「上来啦。」她说，「这儿的东西，别乱拿。拿了会跟着你回家。」',
        choices: [
          { key: 'incense', label: '上一炷香' },
          { key: 'grab', label: '那颗石头好像在发光，捡起来' },
          { key: 'sit', label: '陪老婆婆坐一会儿' },
        ],
      };
    },
    on: {
      incense(ctx) {
        ctx.bondAll(3);
        return { icon: 'flower', title: '你上了一炷香', text: '你学着旁边人的样子上了一炷香，拜了拜。队伍里的伙伴也安静地排成一排。\n老婆婆点头：「它们知道这是什么地方。比有些人懂事。」' };
      },
      grab(ctx) {
        const note = meet(ctx, '353');
        return {
          icon: 'eye',
          tone: 'ghost',
          title: '石头后面探出一张脸',
          text: '你刚碰到那颗发光的石头，石头后面「噌」地探出一张布偶脸，是一只{w}。\n它不是来吓你的——它只是也想要那颗石头。你俩僵在原地。' + note,
          choices: wildChoices(ctx),
        };
      },
      sit(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'torii', title: '老婆婆讲了个故事', text: '老婆婆说，山顶常年有两块石头，一红一蓝，谁也不许动。「动了，海就翻，地就裂。」\n「真的假的？」\n「不知道。反正没人敢试。」' };
      },
      ...wildOn,
    },
  },
  {
    id: 'hoenn_mt_chimney',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: near([3, 4], 10, 4),
    minCh: 3,
    run(ctx) {
      const note = meet(ctx, ctx.wild({ habitat: ['mountain'], types: ['fire', 'rock'] }));
      return {
        icon: 'flame',
        title: '釜炎镇的热沙浴',
        text: '釜炎镇山脚下有个天然热沙浴，埋进去只露个脑袋，烫得人直哼哼。\n你旁边埋着一只{w}，也只露个脑袋，烫得跟你一个表情。' + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    // 幻岛：据说存在、谁都没见过。出现概率压到 1%～2%（权重低 + 只出现一次）
    id: 'hoenn_mirage_island',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: 5,
    minCh: 3,
    run(ctx) {
      ctx.achieve('mirage');
      return {
        icon: 'boat',
        title: '海平线上多了一座岛',
        text: '海平线上凭空多出一座小岛，绿油油的，地图上没有。\n甲板上所有人都在刷手机，只有你看见了它。你拍了拍旁边的大叔，等他抬头，岛已经不见了。',
        choices: [
          { key: 'row', label: '借条小船划过去' },
          { key: 'photo', label: '先拍张照再说' },
          { key: 'ignore', label: '揉揉眼睛，当没看见' },
        ],
      };
    },
    on: {
      row(ctx) {
        const note = meet(ctx, ctx.wild({ habitat: ['grass', 'forest'], rarityMin: 3 }));
        return {
          icon: 'boat',
          title: '岛上只有一只宝可梦',
          text: '你划了半小时，上了岛。岛上什么都没有，只有一棵树，树下蹲着一只{w}，像是等了很久。\n它看见你，惊讶的程度不亚于你看见这座岛。' + note,
          choices: wildChoices(ctx),
        };
      },
      photo(ctx) {
        ctx.attrUp('luck');
        return { icon: 'camera', title: '照片里什么都没有', text: '你飞快地拍了一张。回看相册，照片里只有海，和你自己震惊的半张脸。\n你把照片发到论坛，收获了一句置顶回复：「这不就是海吗。」' };
      },
      ignore(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'wave', title: '你当没看见', text: '你揉了揉眼睛，决定这事到此为止。\n下船的时候，检票的阿姨小声问你：「刚才……那座岛，你也看见了吧？」你俩对视三秒，谁都没敢接话。' };
      },
      ...wildOn,
    },
  },

  // ═════════════ 神奥 ═════════════
  {
    id: 'sinnoh_underground',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: near([2, 3], 11, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'compass',
        title: '地下通道里的敲敲乐',
        text: '地下通道的墙上埋着化石，用锤子和镐一点点敲出来。旁边一块黑色的楔石前围着一圈人，正对着它念念有词。\n带头的说：「凑满一百零八个怨念，就能请出里面那位。我们数到三十二了。」',
        choices: [
          { key: 'dig', label: '找块化石敲敲看' },
          { key: 'chant', label: '跟着念两句凑数' },
          { key: 'stone', label: '盯着那块楔石看' },
        ],
      };
    },
    on: {
      dig(ctx) {
        if (ctx.chance(0.5)) {
          return { icon: 'shell', title: '敲出一块化石', text: `你照着别人的样子敲了半天，墙上掉下来一块${ctx.give('fossil')}。\n旁边的人羡慕地看着你：「我敲了三年，只敲出过自己的手指。」` };
        }
        const got = ctx.give(randomItem(ctx));
        return { icon: 'bag', title: '敲出一块亮晶晶的东西', text: `镐头一歪，从土里刨出${got}。\n你正高兴，身后那圈念咒的人齐刷刷回头看你，吓得你差点把东西又埋回去。` };
      },
      chant(ctx) {
        const note = meet(ctx, '442');
        return {
          icon: 'swirl',
          tone: 'ghost',
          title: '楔石里挤出一张脸',
          text: '你跟着念了两句，带头的突然喊：「三十三了！」话音没落，楔石里「噗」地挤出一张由无数张小脸拼成的脸，是一只{w}。\n带头的热泪盈眶：「出来了！靠你那两句！」' + note,
          choices: wildChoices(ctx),
        };
      },
      stone(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '楔石眨了一下', text: '你盯着楔石看了很久。看着看着，上面某个纹路，像是朝你眨了一下。\n你揉揉眼。那圈人异口同声：「别揉，它就喜欢趁你揉眼的时候出来。」' };
      },
      ...wildOn,
    },
  },
  {
    id: 'sinnoh_old_chateau',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: near([3], 10, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'lantern',
        tone: 'ghost',
        title: '森之洋馆的那台电视',
        text: '林子深处一栋空洋馆，家具蒙着白布，只有二楼一个房间里，摆着一台老电视。\n电视没插电，屏幕却是雪花点。墙上挂着一幅画，画里的小女孩，你总觉得换了个姿势。',
        choices: [
          { key: 'tv', label: '走近看那台电视' },
          { key: 'painting', label: '盯着那幅画' },
          { key: 'leave', label: '这地方不对劲，走' },
        ],
      };
    },
    on: {
      tv(ctx) {
        ctx.achieve('chateau_tv');
        const note = meet(ctx, '479');
        return {
          icon: 'bolt',
          tone: 'ghost',
          title: '电视里蹦出个东西',
          text: '你刚凑到电视跟前，雪花点「啪」地炸开，一团橙色的东西从屏幕里蹦出来，钻进了旁边的洗衣机、又钻进电风扇、最后钻回电视。\n是一只{w}。它只是嫌你挡住了它看电视。' + note,
          choices: wildChoices(ctx),
        };
      },
      painting(ctx) {
        ctx.attrUp('wisdom', -1);
        return { icon: 'eye', tone: 'ghost', title: '画里的女孩笑了', text: '你盯着那幅画,数到第十秒，画里的女孩从没有表情，变成了在笑。\n你赶紧回头问同行的伙伴它笑没笑。等你再转回来，画里的女孩又没表情了。\n你决定不数第二次。' };
      },
      leave(ctx) {
        ctx.attrUp('courage');
        return { icon: 'lantern', title: '你退出了洋馆', text: '你一路小跑退出洋馆，带上了吱呀作响的大门。\n走出几步，你听见屋里那台没插电的电视，换台了。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'sinnoh_mt_coronet',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: near([4, 5], 10, 4),
    minCh: 4,
    run(ctx) {
      const note = meet(ctx, ctx.wild({ habitat: ['mountain', 'cave'], rarityMin: 2 }));
      return {
        icon: 'mountain',
        title: '天冠山的秘传招式关卡',
        text: `一个登山家堵在山道中间，身后六只宝可梦排成一排。\n「想过去？得会碎岩、攀瀑、割草、怪力……」他掰着手指数，「我这六只，一只只会一招，全是为了过这座山。」\n一只{w}趁他数手指的工夫，从石缝里钻了出来。` + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'sinnoh_canalave_library',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: near([3, 4], 11, 4),
    minCh: 2,
    run(ctx) {
      const st = ctx.starter();
      const bonded = st && (st.bond || 0) >= 70;
      ctx.data.bonded = bonded;
      return {
        icon: 'book',
        title: '水脉市图书馆的旧书',
        text: '图书馆最里面一排，有本封皮都掉了的旧书。管理员说那是神奥最老的民间故事集。\n你翻开落灰的一页，上面写着：很久很久以前，人和宝可梦是会结婚的，那时候大家都觉得很正常。',
        choices: [
          { key: 'read', label: '一字一句读下去' },
          { key: 'ask', label: '举手问管理员「结婚是什么」' },
          bonded ? { key: 'fold', label: '把这一页折个角，长大再读（结束旅程）', tag: '结局' } : null,
        ],
      };
    },
    on: {
      read(ctx) {
        ctx.achieve('old_book');
        ctx.attrUp('wisdom');
        return {
          icon: 'scroll',
          title: '你读完了那一页',
          text: '书里说，后来人和宝可梦分开住了，但谁也没把谁忘了。\n你合上书，想了想，觉得大人们的故事总是绕来绕去。你今年 10 岁，比起这个，你更关心的是晚饭吃什么。',
        };
      },
      ask(ctx) {
        ctx.achieve('old_book');
        return {
          icon: 'bubble',
          title: '管理员被问住了',
          text: '「结婚啊……」管理员推了推眼镜，「就是两个谁都离不开谁的，一起写个名字，盖个章。」\n你想了想，问：「盖章疼吗？」\n管理员张了张嘴，最后说：「……等你长大再来问我一次吧。」',
        };
      },
      fold(ctx) {
        ctx.end('bond_life');
        return {
          icon: 'book',
          title: '你把那一页折了个角',
          text: '你把那一页的角轻轻折起来，把书放回了原位。\n「等我长大。」你对{lead}说。{lead}没听懂，但用脑袋顶了顶你的手。',
        };
      },
    },
  },
  {
    id: 'sinnoh_veilstone_vending',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'bag',
        title: '帷幕市楼顶的一排贩卖机',
        text: '百货大楼顶楼摆着一排贩卖机，卖饮料、卖补给、卖谁也说不清是什么的东西。\n最角落那台没有标价，只有一个按钮，上面贴着手写的「随缘」。',
        choices: [
          { key: 'supply', label: '买点补给（400 金币）', ...cost(ctx, 400) },
          { key: 'fate', label: '按下「随缘」那台' },
          { key: 'kick', label: '踹一脚卡住的那台' },
        ],
      };
    },
    on: {
      supply(ctx) {
        ctx.money(-400);
        return { icon: 'bag', title: '补给到手', text: `你买齐了一趟要用的东西：${ctx.give('potion', 2)}、${ctx.give('superpotion')}、${ctx.give('fullheal')}。\n找零哗啦啦掉下来，是一堆一金币的硬币。` };
      },
      fate(ctx) {
        const got = ctx.give(randomItem(ctx));
        return { icon: 'gift', title: '随缘机掉出了……', text: `你按下按钮，机器嗡嗡响了半天，掉出来${got}。\n旁边早有人在排队等这台。排头的大叔说：「我上次按出来一个金珠，上上次按出来一张『谢谢惠顾』。」` };
      },
      kick(ctx) {
        if (ctx.chance(0.5)) {
          return { icon: 'coin', title: '掉出两瓶', text: `你照准卡住的那台踹了一脚，「哐当」掉下来两瓶饮料。${ctx.give('berry', 2)}\n保安从监控里看着你，没动。他大概也想踹。` };
        }
        ctx.money(-100);
        return { icon: 'bag', title: '脚趾头很疼', text: '机器纹丝不动，你的脚趾头先投降了。\n你一瘸一拐地走开，顺手往另一台投了 100 金币压惊，结果那台也卡住了。' };
      },
    },
  },

  // ═════════════ 合众 ═════════════
  {
    id: 'unova_castelia_cone',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: near([2, 3], 11, 4),
    minCh: 1,
    run(ctx) {
      const note = meet(ctx, '582');
      return {
        icon: 'cup',
        title: '飞云市的冰淇淋摊',
        text: '飞云市街角的冰淇淋摊排着长队，招牌是一支尖尖的奶油卷。\n你盯着柜台上那一排奶油卷，发现最左边那支，正用两只眼睛盯着你。摊主小声说：「那支别点，那是我同事。」' + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'unova_nimbasa_ferris',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: near([3], 10, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'star',
        title: '雷文市的摩天轮',
        text: `你刚坐进轿厢，一个绿头发的少年就挤了进来，一路和你聊到了最高处。\n「我叫${ctx.R.villain.boss}。」他看着脚下的城市，「我能听见宝可梦的声音。它们说……它们想被放走，获得自由。」`,
        choices: [
          { key: 'agree', label: '问{lead}想不想走' },
          { key: 'debate', label: '跟他辩两句' },
          { key: 'snack', label: '递给他一包爆米花' },
        ],
      };
    },
    on: {
      agree(ctx) {
        ctx.bondAll(5);
        return { icon: 'heart', title: '{lead}的回答', text: `你问{lead}想不想获得自由。{lead}想了想，往你怀里钻得更深了。\n绿头发少年看着，愣了很久：「……它好像，没想走。」他在小本子上划掉了一行字。` };
      },
      debate(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '你们辩到了地面', text: `你说宝可梦要是真想走，早自己开球了。${ctx.R.villain.boss}皱着眉反驳，你再反驳，一圈摩天轮转完还没辩完。\n排队的人开始敲玻璃：「下来没有！后面还排着队呢！」` };
      },
      snack(ctx) {
        ctx.attrUp('charm');
        return { icon: 'gift', title: '他接过了爆米花', text: `${ctx.R.villain.boss}盯着那包爆米花看了半天，才小声说了句谢谢，像是很久没人请他吃过东西。\n他一边吃一边嘟囔：「这个……宝可梦也能吃吗？」` };
      },
    },
  },
  {
    id: 'unova_strange_house',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: near([4, 5], 10, 4),
    minCh: 4,
    run(ctx) {
      return {
        icon: 'lantern',
        tone: 'ghost',
        title: '山脚下那栋没人住的房子',
        text: '山脚下立着一栋空房子，门没锁。你进去的时候，一张沙发正自己从墙这头慢慢挪到墙那头，给你让出一条去楼梯的路。\n二楼的房间里，站着一个小女孩。她说：「你也是来找人的吗？我在等一个人回来。」',
        choices: [
          { key: 'wait', label: '陪她等一会儿' },
          { key: 'furniture', label: '帮忙把家具搬回原位' },
          { key: 'leave', label: '这家具我惹不起，告辞' },
        ],
      };
    },
    on: {
      wait(ctx) {
        ctx.achieve('strange_house');
        ctx.data.waited = true;
        return {
          icon: 'feather',
          tone: 'ghost',
          title: '她留下了一根羽毛',
          text: '你陪她在窗边坐了很久。天黑下来，她轻轻叹了口气：「今天他又没回来。」\n她往你手里塞了一根淡淡发光的羽毛：「困了就闻闻它，不做噩梦。」说完，她和那根羽毛一起，慢慢淡得看不见了。',
          choices: [
            { key: 'stay', label: '答应留下来陪她等（结束旅程）', tag: '结局' },
            { key: 'go', label: '把羽毛收好，离开' },
          ],
        };
      },
      stay(ctx) {
        ctx.end('ghost_house');
        return { icon: 'lantern', title: '你答应了她', text: '「我陪你等。」你说。\n那天起，这栋房子的二楼，每晚都亮着一盏灯。' };
      },
      go(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'feather', title: '你带着羽毛走了', text: '你把羽毛收进背包，下了楼。那张沙发又默默挪回去，替你把门口让了出来。\n那天晚上，你睡得很沉，一个梦都没做。' };
      },
      furniture(ctx) {
        ctx.achieve('strange_house');
        return { icon: 'home', title: '你搬了，它又挪回去', text: '你把沙发搬回原位，刚一松手，它又自己滑了回去。来回三次，你认输了。\n楼上的小女孩看着你笑：「它不是故意的。它只是……也在等那个人，想把路留出来。」' };
      },
    },
  },
  {
    id: 'unova_lacunosa',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: near([3, 4], 10, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'moon',
        title: '四面围墙的小镇',
        text: '这座小镇四面砌着高墙，天一黑，家家户户就把门闩上。\n旅馆老板叮嘱你：「天黑别出门。老辈人说，很久以前有个东西跟着一块陨石掉下来，夜里会带着冷风来，把人和宝可梦一起叼走。」',
        choices: [
          { key: 'out', label: '不信邪，半夜出门溜达' },
          { key: 'stay', label: '乖乖待在屋里' },
          { key: 'ask', label: '追问老板那东西长什么样' },
        ],
      };
    },
    on: {
      out(ctx) {
        ctx.achieve('lacunosa');
        ctx.attrUp('courage');
        return {
          icon: 'moon',
          tone: 'ice',
          title: '半夜的冷风',
          text: '你半夜翻出门，街上空无一人，墙头的风一阵比一阵冷。\n拐角处确实有个黑影一闪——是旅馆老板，裹着被子蹲在那儿：「我就知道有年轻人不信。走走走，一起回去，外面是真冷。」',
        };
      },
      stay(ctx) {
        ctx.bondAll(2);
        return { icon: 'home', title: '你在屋里待了一夜', text: '你把门闩好，和伙伴们挤在一起听了一夜风声。什么都没发生。\n第二天你问老板上次有东西来是什么时候。他想了想：「没人见过。所以才不敢开门啊。」' };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '老板的描述', text: '「长什么样？」老板压低声音，「谁见过谁还能回来告诉你？」\n他顿了顿，又补一句：「不过我家猫每晚都冲着墙外叫。它大概见过。」' };
      },
    },
  },
  {
    id: 'unova_battle_subway',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'train',
        title: '对战地铁',
        text: '这趟地铁不卖票，上车的条件是一路打到终点站。两个穿制服的双胞胎站长说：「中途想下车？不行。规矩就是规矩。」',
        choices: [
          { key: 'ride', label: '上车，一路打过去', tag: '战斗' },
          { key: 'platform', label: '在站台上看看就好' },
        ],
      };
    },
    on: {
      ride(ctx) {
        ctx.battle(
          {
            kind: 'trainer',
            prize: Math.round(160 * (ctx.tier + 1)),
            foe: {
              name: '地铁乘客',
              team: ctx.team(['509', '531', '572'], { lvlOffset: -1, spread: 1 }),
              ai: ctx.tier >= 5 ? 'smart' : 'basic',
              intro: '「下一站之前，分个胜负吧。」',
              winLine: '「您到站了。欢迎再次乘坐。」',
              loseLine: '「很遗憾，您坐过站了。」',
            },
          },
          { win: 'arrived', lose: 'missed' },
        );
        return { icon: 'train', title: '车门关上了', text: '车门在你身后合拢，对面的乘客站了起来，顺手把扶手让给了{lead}。' };
      },
      arrived(ctx) {
        ctx.train(1);
        return { icon: 'train', title: '到终点站了', text: '一路打到终点，你和{lead}都累瘫在座位上。双胞胎站长在站台上鼓掌：「满分乘客！」\n你问能不能坐回去。他们异口同声：「可以，再打一趟。」' };
      },
      missed(ctx) {
        return { icon: 'heartbreak', title: '你坐过了站', text: '你没撑到终点。地铁慢悠悠停下，站长礼貌地请你下车。\n你站在一个完全陌生的站台上，广播说：下一班返程，三小时后。' };
      },
      platform(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'train', title: '你在站台看了一会儿', text: '你看着一车又一车的人打得昏天黑地，一个个被抬下来，又精神抖擞地排队上车。\n站台的广告牌上写着：「对战地铁，越坐越强。」底下有人用笔添了一句：「越坐越穷。」' };
      },
    },
  },

  // ═════════════ 卡洛斯 ═════════════
  {
    id: 'kalos_not_you',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: near([3, 4], 11, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'eye',
        tone: 'ghost',
        title: '密阿雷市的办公楼',
        text: '你为了找洗手间，走进密阿雷市一栋办公楼，坐电梯上了二楼。走廊尽头的屏幕是黑的。\n你走近，屏幕突然全黑，黑屏里映出你的背后——站着一个女孩。',
        choices: [
          { key: 'turn', label: '猛地回头' },
          { key: 'screen', label: '盯着黑屏里的她' },
          { key: 'run', label: '当场离开这层楼' },
        ],
      };
    },
    on: {
      turn(ctx) {
        ctx.achieve('not_you');
        ctx.attrUp('courage');
        return {
          icon: 'eye',
          tone: 'ghost',
          title: '「……不是你。」',
          text: '你猛地回头，走廊空空的。那个声音却清清楚楚地响在耳边：「……不是你。」\n语气里有点失望，好像她等的根本不是你。灯「啪」地全亮了，屏幕上跳出一行字：欢迎光临，请问找几楼？',
        };
      },
      screen(ctx) {
        ctx.achieve('not_you');
        ctx.attrUp('wisdom', -1);
        return {
          icon: 'swirl',
          tone: 'ghost',
          title: '她越凑越近',
          text: '你没回头，就盯着黑屏看。屏幕里的女孩越凑越近，最后贴到你耳边，轻轻说：「……不是你。」\n然后黑屏恢复成了广告：密阿雷甜品店，第二份半价。\n你最终也没找到洗手间。',
        };
      },
      run(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '你退回了电梯', text: '你头也不回地冲进电梯，猛按关门。门缝合上的最后一瞬，你好像听见走廊里有人很小声地说：「……也不是你。」\n一楼的保安问你脸色怎么这么白。你说，二楼没有洗手间。' };
      },
    },
  },
  {
    id: 'kalos_prism_tower',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: near([2, 3], 10, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'bell',
        title: '在密阿雷市迷路了',
        text: '密阿雷市的路全是从棱镜塔往外发散的，每条看起来都一样。你朝着塔走了半小时，塔还在原来那个方向，不远也不近。\n路边停着一辆计程车，司机摇下车窗：「上车吧，五分钟送到，起步价不贵。」',
        choices: [
          { key: 'taxi', label: '上车（200 金币）', ...cost(ctx, 200) },
          { key: 'walk', label: '不信这个邪，继续走' },
          { key: 'ask', label: '拦个本地人问路' },
        ],
      };
    },
    on: {
      taxi(ctx) {
        ctx.money(-200);
        return { icon: 'coin', title: '绕了一大圈', text: '车开了五分钟，停下。你抬头一看，塔就在车屁股后面，刚才你离它只有一条街。\n司机笑眯眯地打表：「您看，准时吧。」' };
      },
      walk(ctx) {
        ctx.attrUp('courage');
        if (ctx.chance(0.5)) {
          const got = ctx.give(randomItem(ctx));
          return { icon: 'bag', title: '迷着迷着捡了个东西', text: `你又走了一个小时，塔依然不远不近。倒是在一条没走过的小巷里，你踢到了${got}。\n塔你是没找着，但这趟不亏。` };
        }
        return { icon: 'compass', title: '你走回了原点', text: '你认准一个方向死命走，走了四十分钟，回到了那辆计程车旁边。\n司机还在：「想好了没？还是那个价。」' };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '本地人的指路', text: '「棱镜塔啊，」本地大姐指了指，「你朝着那个最高的、一直亮着的塔走就行了。」\n你说你就是找不着它。大姐顺着你手指的方向看过去，愣住了：「……诶？塔呢？」' };
      },
    },
  },
  {
    id: 'kalos_furfrou_trim',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 2,
    run(ctx) {
      const note = meet(ctx, '676');
      return {
        icon: 'sparkle',
        title: '卡洛斯最潮的美容店',
        text: '橱窗里站着一只刚修剪完造型的{w}，毛被剃成了一个夸张的形状，像顶着半座花园。\n店员招呼你：「要不要给你的伙伴也来一个？卡洛斯今年就流行这个。」' + note,
        choices: [
          { key: 'trim', label: '给{lead}也剪一个（300 金币）', ...cost(ctx, 300) },
          ...wildChoices(ctx),
        ],
      };
    },
    on: {
      trim(ctx) {
        ctx.vars.w = ctx.nm(ctx.data.sp);
        ctx.money(-300);
        ctx.bondAll(3);
        return {
          icon: 'sparkle',
          title: '{lead}顶着新造型出来了',
          text: '半小时后，{lead}顶着一个你叫不出名字的造型出来了，走路都不敢甩头，生怕弄乱。\n橱窗里那只{w}扭头看了{lead}一眼，鼻子里哼了一声——同行，而且是看不上的那种。',
        };
      },
      ...wildOn,
    },
  },
  {
    id: 'kalos_restaurant',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'cup',
        title: '一边吃饭一边对战的餐厅',
        text: '这家高级餐厅的规矩很怪：每上一道菜，就要和服务生对战一轮，赢了才给下一道。\n领班优雅地鞠躬：「本店的招牌，是『前菜到甜点，共五回合』。」',
        choices: [
          { key: 'dine', label: '入座，开吃开打', tag: '战斗' },
          { key: 'peek', label: '趴窗户看别人吃' },
        ],
      };
    },
    on: {
      dine(ctx) {
        ctx.battle(
          {
            kind: 'trainer',
            prize: Math.round(180 * (ctx.tier + 1)),
            foe: {
              name: '餐厅服务生',
              team: ctx.team(['676', '659', '677'], { lvlOffset: 0, spread: 1 }),
              ai: 'smart',
              intro: '「您的前菜。还有，您的对手。」',
              winLine: '「甜点为本店赠送。欢迎下次光临。」',
              loseLine: '「这道菜……今天就到这里吧。」',
            },
          },
          { win: 'full', lose: 'hungry' },
        );
        return { icon: 'cup', title: '餐巾铺好了', text: '服务生替你把餐巾铺在腿上，又替{lead}系了一条小的。然后，开战。' };
      },
      full(ctx) {
        ctx.bondAll(4);
        ctx.money(300);
        return { icon: 'trophy', title: '五道菜全吃完了', text: '五回合打完，五道菜也吃完了。{lead}扶着圆滚滚的肚子躺在椅子上。\n领班递上账单，发现你全赢了，于是账单变成了一张 300 金币的「冠军食客」奖券。' };
      },
      hungry(ctx) {
        return { icon: 'heartbreak', title: '你卡在了第二道菜', text: '你在第二道菜就输了，后面三道只能闻着味儿。\n领班很体贴地打包了一份面包：「垫垫肚子。回去练好了，随时欢迎回来吃全套。」' };
      },
      peek(ctx) {
        ctx.attrUp('charm');
        return { icon: 'eye', title: '你趴窗户看了半天', text: '你隔着玻璃看里面的人边打边吃，优雅又狼狈。\n一个吃客注意到你，举起叉子朝你比了个「加油」。你咽了口口水，退到了隔壁的面包房。' };
      },
    },
  },
  {
    id: 'kalos_shalour_cafe',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: near([4], 9, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'cup',
        title: '娑罗市的超级进化特调',
        text: '娑罗市有座据说和超级进化有关的古塔。塔脚下的咖啡店趁机卖一款「超级进化特调」，杯子上还挂着块塑料石头。\n老板拍胸脯：「喝了它，你和你的伙伴就能『心灵相通』！」',
        choices: [
          { key: 'drink', label: '来一杯（150 金币）', ...cost(ctx, 150) },
          { key: 'tower', label: '去爬那座古塔' },
          { key: 'doubt', label: '问他喝了到底能不能超进化' },
        ],
      };
    },
    on: {
      drink(ctx) {
        ctx.money(-150);
        ctx.bondAll(3);
        return { icon: 'cup', title: '味道很冲', text: '一杯下去，又酸又甜又带气泡，冲得你打了个嗝。\n{lead}凑过来舔了一口，也打了个嗝。你俩对着打了三个嗝——老板一拍手：「看！这就是心灵相通！」' };
      },
      tower(ctx) {
        ctx.attrUp('wisdom');
        ctx.bondAll(2);
        return { icon: 'mountain', title: '塔顶的老人', text: '你爬上古塔，塔顶坐着位老人。他说超级进化靠的是训练家和伙伴之间的牵绊，「不是靠喝的」。\n下塔的时候你路过咖啡店，老板正给下一个小孩递特调。你俩对视一眼，他默默比了个「嘘」。' };
      },
      doubt(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '老板的实话', text: '「能不能超进化？」老板想了想，压低声音：「不能。但好喝。」\n他又大声补了一句：「而且！心意是真的！」' };
      },
    },
  },

  // ═════════════ 阿罗拉 ═════════════
  {
    id: 'alola_mimikyu',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: near([3, 4], 11, 4),
    minCh: 2,
    run(ctx) {
      meet(ctx, '778');
      return {
        icon: 'eye',
        tone: 'ghost',
        title: '披着破布的「皮卡丘」',
        text: '墙角立着一只披着破布的东西，布上画着歪歪扭扭的皮卡丘脸，一只眼睛还画斜了。\n图鉴弹出警告：这是【谜拟丘】，图鉴说看了布下面的真身会生一场怪病。千万别掀。',
        choices: [
          { key: 'peek', label: '手不听使唤，掀开布角' },
          { key: 'compliment', label: '夸它画得像' },
          ...wildChoices(ctx),
        ],
      };
    },
    on: {
      peek(ctx) {
        ctx.achieve('mimikyu');
        ctx.vars.w = ctx.nm('778');
        ctx.attrUp('luck', -1);
        return {
          icon: 'swirl',
          tone: 'ghost',
          title: '你掀了，然后你感冒了',
          text: '你鼓起勇气掀开布角，往里看了半秒。\n布下面……你还没看清，{w}就惨叫一声把布死死按住，气得浑身发抖。\n当天晚上你发起了低烧，流鼻涕，打喷嚏。图鉴冷冷地显示：已记录。早说过了。',
          choices: wildChoices(ctx),
        };
      },
      compliment(ctx) {
        ctx.vars.w = ctx.nm('778');
        ctx.bond(ctx.lead(), 3);
        return {
          icon: 'heart',
          title: '它害羞地抖了抖布',
          text: '你认真地夸：「这皮卡丘画得真像。」{w}的破布开心地抖了抖，连那只画斜的眼睛都显得精神了。\n它决定对你友好一点——至少，不往你身上下诅咒了。',
          choices: wildChoices(ctx),
        };
      },
      ...wildOn,
    },
  },
  {
    id: 'alola_photo_spot',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: near([2, 3], 10, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'camera',
        title: '阿罗拉的打卡拍照点',
        text: '海边立着块牌子：「Z 招式姿势拍照点」。举牌的摄影师热情地示范了一个动作，胳膊拧成了麻花。\n「来一张吗？摆对了姿势，照片特别带感！」',
        choices: [
          { key: 'pose', label: '跟着比一个 Z 姿势' },
          { key: 'team', label: '和全队一起比' },
          { key: 'fail', label: '随便摆摆' },
        ],
      };
    },
    on: {
      pose(ctx) {
        ctx.attrUp('charm');
        return { icon: 'camera', title: '咔嚓', text: '你把胳膊和腿拧成了摄影师教的样子，坚持了三秒，差点闪了腰。\n照片洗出来，背景的海浪正好拍起，你的姿势意外地很帅。摄影师竖起大拇指。' };
      },
      team(ctx) {
        ctx.bondAll(4);
        return { icon: 'heart', title: '全队一起拧麻花', text: '你喊「一二三」，全队一起摆姿势。结果每只宝可梦理解的「Z」都不一样，有的转圈，有的躺平，有的直接扑进了海里。\n照片乱成一团，但摄影师说这是他今年拍到最开心的一张。' };
      },
      fail(ctx) {
        ctx.attrUp('luck');
        return { icon: 'camera', title: '你随便一站', text: '你懒得拧，随便往那儿一站。快门按下的瞬间，一只野生的宝可梦从背后蹦进了镜头，摆了个标准的 Z 姿势。\n摄影师激动坏了：「它比你懂！」' };
      },
    },
  },
  {
    id: 'alola_totem_sos',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: near([3], 10, 4),
    minCh: 3,
    run(ctx) {
      const note = meet(ctx, ctx.wild({ rarityMin: 2 }));
      return {
        icon: 'storm',
        title: '试炼的霸主宝可梦',
        text: `试炼场里，一只浑身发光、比同类大一圈的{w}挡住了去路。\n它仰头叫了一声，又从草丛里钻出来一只帮手。它又叫一声，又钻出来一只。它好像打算一直叫下去。` + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'alola_malasada',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: near([2], 9, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'cup',
        title: '马拉萨达小吃摊',
        text: '炸得金黄的马拉萨达堆成小山，甜的、辣的、酸的都有。老板问你要哪种。\n旁边一个本地小孩警告你：「别点辣的。上次有个大哥点了辣的，现在还在海里泡着。」',
        choices: [
          { key: 'sweet', label: '买个甜的（100 金币）', ...cost(ctx, 100) },
          { key: 'spicy', label: '偏要点辣的（100 金币）', ...cost(ctx, 100) },
          { key: 'share', label: '买一打分给大家（300 金币）', ...cost(ctx, 300) },
        ],
      };
    },
    on: {
      sweet(ctx) {
        ctx.money(-100);
        ctx.bondAll(2);
        return { icon: 'cup', title: '甜到心里', text: '甜马拉萨达一口下去，糖浆顺着手指往下淌。{lead}眼巴巴地盯着，你掰了一半给它。\n它吃完，又眼巴巴地盯着你的另一半。' };
      },
      spicy(ctx) {
        ctx.money(-100);
        ctx.attrUp('courage');
        return { icon: 'flame', title: '你也下海了', text: '辣味马拉萨达咬第一口还行，第三口开始，你理解了那个泡在海里的大哥。\n你冲向海边。老板在身后喊：「下一个！」本地小孩默默记下了第二个受害者。' };
      },
      share(ctx) {
        ctx.money(-300);
        ctx.bondAll(6);
        return { icon: 'heart', title: '全队吃撑了', text: '你买了一打，甜的辣的混着发。全队吃得鼓鼓囊囊，只有一只不小心拿到辣的，顶着通红的脸冲向了海边。\n你们在沙滩上躺了一下午，谁也不想动。' };
      },
    },
  },
  {
    id: 'alola_pyukumuku',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 2,
    run(ctx) {
      const note = meet(ctx, '771');
      return {
        icon: 'wave',
        title: '海滩清理工的兼职',
        text: '退潮后，沙滩上躺满了黑乎乎的【拳海参】，一动不动。度假村在招临时工，专门把它们一只只扔回海里，一只 10 金币。\n你刚弯腰，手边这只{w}自己把内脏吐出来指了指大海，意思是：往那边扔。' + note,
        choices: [
          { key: 'work', label: '干一下午，挣点零花' },
          { key: 'catch', label: '算了，收一只当纪念' },
          { key: 'leave', label: '这活儿我干不来' },
        ],
      };
    },
    on: {
      work(ctx) {
        ctx.money(240);
        ctx.attrUp('courage');
        return { icon: 'coin', title: '扔了一下午海参', text: '你一只接一只地往海里扔，手感黏糊糊的，内脏蹭了一胳膊。一下午挣了 240 金币。\n收工时你回头一看——涨潮了，它们又全被冲了回来，整整齐齐躺回原位。' };
      },
      catch(ctx) {
        return wildOn.w_throw(ctx);
      },
      leave(ctx) {
        ctx.attrUp('wisdom');
        ctx.vars.w = ctx.nm('771');
        return { icon: 'wave', title: '你走了', text: '你看了看自己干净的手，又看了看那只{w}黏糊糊的内脏，礼貌地拒绝了这份工作。\n{w}把内脏收了回去，看你的眼神像在说：没出息。' };
      },
      ...wildOn,
    },
  },

  // ═════════════ 伽勒尔 ═════════════
  {
    id: 'galar_curry',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: near([2, 3], 11, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'pan',
        title: '露营煮咖喱',
        text: '帐篷支起来，锅架在火上。伽勒尔人管这叫露营的灵魂——煮一锅咖喱。\n食谱分好几个级别，最低的「瓦斯弹级」糊成一团，最高的「喷火龙级」据说能让全队感动到哭。',
        choices: [
          { key: 'careful', label: '小火慢炖，一勺一勺来' },
          { key: 'dump', label: '把树果一股脑全倒进去' },
          { key: 'secret', label: '加一点「秘密食材」' },
        ],
      };
    },
    on: {
      careful(ctx) {
        const score = ctx.attr('wisdom') + ctx.attr('luck') + (ctx.tflag('foodie') ? 6 : 0);
        if (ctx.chance(0.25 + score * 0.03)) {
          ctx.achieve('curry');
          ctx.bondAll(8);
          return {
            icon: 'trophy',
            title: '喷火龙级！全员感动',
            text: '你扇着扇子控火，一勺一勺搅，最后郑重地投入爱心。咖喱金光一闪——「喷火龙级」！\n全队围成一圈，吃一口，哭一口。连平时最高冷的那只，都偷偷抹了下眼睛，然后假装是被辣的。',
          };
        }
        ctx.bondAll(4);
        return { icon: 'pan', title: '大王铜象级，相当不错', text: '火候拿捏得不错，咖喱炖得浓稠喷香，评上了「大王铜象级」。\n全队吃得干干净净，围着锅舔勺子。差一点点就感动了，就差一点点。' };
      },
      dump(ctx) {
        ctx.bondAll(2);
        return { icon: 'pan', title: '瓦斯弹级，意料之中', text: '你把所有树果一股脑倒进锅，大火猛攻。结果锅里咕嘟出一团黑乎乎、会冒泡的东西，评级「瓦斯弹级」。\n{lead}凑过去闻了闻，默默后退了三步。好在没人饿到要吃它。' };
      },
      secret(ctx) {
        if (ctx.chance(0.5)) {
          ctx.achieve('curry');
          ctx.bondAll(7);
          return { icon: 'trophy', title: '歪打正着，喷火龙级', text: '你神秘兮兮加的那把「秘密食材」（其实是路上捡的蘑菇），居然成了点睛之笔。咖喱直接冲上「喷火龙级」。\n全队吃得热泪盈眶。你决定永远不告诉它们那是什么蘑菇。' };
        }
        ctx.attrUp('courage');
        return { icon: 'steam', title: '秘密食材翻车了', text: '那把蘑菇下锅，咖喱变成了诡异的紫色，还在轻轻冒烟。\n你尝了一口，整个人精神了——接下来一整夜，你都非常、非常清醒。' };
      },
    },
  },
  {
    id: 'galar_wild_area',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: near([3, 4], 10, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'storm',
        title: '旷野地带的极巨巢穴',
        text: '旷野上一道红光从巢穴里冲天而起。你把手伸进洞口发了组队邀请，很快凑齐了三个队友。\n开打前你瞥了一眼——两个队友已经把宝可梦派出来，然后就不动了，头顶飘着「正在输入…」。',
        choices: [
          { key: 'raid', label: '不管了，自己先上', tag: '战斗' },
          { key: 'wait', label: '等队友回来' },
        ],
      };
    },
    on: {
      raid(ctx) {
        const note = meet(ctx, ctx.wild({ rarityMin: 3 }), ctx.shinyRoll());
        return {
          icon: 'bolt',
          title: '巢穴最里面',
          text: `你一个人冲进红光里，巢穴最深处站着一只极巨化的{w}，大得挡住了光。\n那两个挂机的队友全程没出手，最后却和你一起分到了奖励。你认了。` + note,
          choices: wildChoices(ctx),
        };
      },
      wait(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'clock', title: '你等了十分钟', text: '你站在洞口等队友「输入」完。等了十分钟，一个退了组，一个发来一句「马上」，然后也退了组。\n红光自己熄灭了。巢穴关门谢客。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'galar_wyndon_sponsor',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: near([5], 10, 4),
    minCh: 4,
    run(ctx) {
      ctx.vars.champ = ctx.R.champion.name;
      return {
        icon: 'mic',
        title: '宫门市街头迷路的冠军',
        text: `冠军杯期间，宫门市人山人海。一个披着红色斗篷的大个子拦住你：「打扰一下，请问竞技场怎么走？」\n你抬头一看，是本地的传奇冠军${ctx.R.champion.name}。竞技场就在他正后方，灯牌亮得晃眼。`,
        choices: [
          { key: 'guide', label: '带他过去' },
          { key: 'point', label: '默默指了指他身后' },
          { key: 'selfie', label: '先合个影' },
        ],
      };
    },
    on: {
      guide(ctx) {
        ctx.vars.champ = ctx.R.champion.name;
        ctx.money(500);
        ctx.attrUp('charm');
        return {
          icon: 'coin',
          title: '冠军非要塞给你钱',
          text: `你把${ctx.R.champion.name}一路领到竞技场门口。他长舒一口气：「每次都找不到……明明来过一百次了。」\n他执意塞给你 500 金币当谢礼，还签了个名——签在了你的手背上，因为他也没带纸。`,
        };
      },
      point(ctx) {
        ctx.vars.champ = ctx.R.champion.name;
        ctx.attrUp('wisdom');
        return { icon: 'bubble', title: '他转了个身', text: `你默默指了指他正后方。${ctx.R.champion.name}转过身，看着那个比天还大的灯牌，沉默了三秒：「……它刚才是不是躲起来了？」\n你没忍心戳穿他。` };
      },
      selfie(ctx) {
        ctx.vars.champ = ctx.R.champion.name;
        ctx.attrUp('charm');
        ctx.set('metChampion');
        return { icon: 'camera', title: '合影成功', text: `${ctx.R.champion.name}很乐意地蹲下来和你、还有{lead}挤在一个镜头里，比了个胜利手势。\n拍完他站起来，环顾四周，又问了一遍：「所以……竞技场在哪边？」` };
      },
    },
  },
  {
    id: 'galar_corviknight_taxi',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 2,
    run(ctx) {
      return {
        icon: 'feather',
        title: '钢铠鸦计程车',
        text: '一只巨大的【钢铠鸦】叼着一辆带篷的吊篮稳稳落在你面前，脖子上挂着「空中计程车」的工牌。\n它用翅膀敲了敲篮子，意思是：上不上，不上我可飞了。',
        choices: [
          { key: 'ride', label: '坐一程（200 金币）', ...cost(ctx, 200) },
          { key: 'hire', label: '问它愿不愿意加入队伍' },
          { key: 'walk', label: '恐高，还是走路' },
        ],
      };
    },
    on: {
      ride(ctx) {
        ctx.money(-200);
        ctx.bondAll(2);
        return { icon: 'feather', title: '一飞冲天', text: '吊篮腾空而起，整座伽勒尔在脚下摊开。【钢铠鸦】飞得又稳又快，还贴心地避开了气流。\n落地时它伸出一只爪子——不是要小费，是和你击了个掌。' };
      },
      hire(ctx) {
        ctx.attrUp('charm');
        return { icon: 'bubble', title: '它递来一张名片', text: '你问它想不想跟你去旅行。【钢铠鸦】歪头想了想，从工牌后面抽出一张名片塞给你：上面印着它的排班表。\n意思很清楚：有正经工作，谢谢，不跳槽。' };
      },
      walk(ctx) {
        ctx.attrUp('courage');
        return { icon: 'feather', title: '你谢绝了', text: '你摆摆手说还是自己走。【钢铠鸦】耸了耸翅膀，叼起吊篮飞走了。\n半小时后你走到山脚，抬头看见它又载着别人从头顶飞过，很快就到了你还要走两天的地方。' };
      },
    },
  },
  {
    id: 'galar_glimwood_tangle',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 3,
    run(ctx) {
      const note = meet(ctx, ctx.pick(['856', '859']));
      return {
        icon: 'mushroom',
        title: '迷光森林',
        text: '森林里的蘑菇一闪一闪，把路照成忽蓝忽紫。走着走着你发现，带路的光不是蘑菇，是一只{w}提着一盏会发光的尾巴（或者别的什么），在前面慢悠悠地飘。\n它回头看你跟没跟上。' + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },

  // ═════════════ 帕底亚 ═════════════
  {
    id: 'paldea_sandwich',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: near([2, 3], 11, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'bowl',
        title: '野餐做三明治',
        text: '支起野餐垫，摆上小篮子，帕底亚的仪式感就是亲手叠一个三明治。\n食材一样一样往上码：面包、火腿、番茄、奶酪、再来一片火腿……你有点收不住手。',
        choices: [
          { key: 'stack', label: '再加！加到夹不住为止' },
          { key: 'neat', label: '老老实实叠两层' },
          { key: 'herba', label: '挤一大坨神秘调味酱' },
        ],
      };
    },
    on: {
      stack(ctx) {
        ctx.achieve('sandwich');
        const note = meet(ctx, '915');
        return {
          icon: 'bowl',
          title: '塔塌了',
          text: '你把食材越堆越高，三明治长到了一只手扶不住。你抽手去拿相机的瞬间——哗啦。\n整座三明治塔倒了，火腿和番茄滚了一地。香味飘出去，草丛里立刻钻出一只{w}，眼睛发亮地盯着满地的料。' + note,
          choices: wildChoices(ctx),
        };
      },
      neat(ctx) {
        ctx.bondAll(4);
        return { icon: 'heart', title: '一个体面的三明治', text: '你克制住了，老老实实叠了两层，切成整齐的两半。\n你和{lead}一人一半，坐在草地上吃完。阳光正好，这顿饭体面又管饱。' };
      },
      herba(ctx) {
        if (ctx.chance(0.5)) {
          ctx.bondAll(5);
          return { icon: 'sparkle', title: '意外地美味', text: '你挤了一大坨不知名的神秘调味酱，闭眼咬了一口——居然出奇地好吃！\n全队抢着要，一个三明治三秒见底。你再想复刻，却怎么也想不起刚才挤的是哪一瓶。' };
        }
        ctx.attrUp('courage');
        return { icon: 'steam', title: '那坨酱不对劲', text: '那坨酱颜色可疑，味道更可疑。你咬了一口，舌头瞬间失去了知觉。\n{lead}舔了一小口，整张脸皱成了一团，看你的眼神充满了谴责。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'paldea_area_zero',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: near([5], 10, 4),
    minCh: 5,
    run(ctx) {
      const note = meet(ctx, ctx.wild({ habitat: ['cave', 'ruins'], rarityMin: 3 }), ctx.shinyRoll());
      return {
        icon: 'portal',
        title: '第零区的大坑',
        text: `研究站的人反复叮嘱：只能在边缘走，别往坑底下。坑里透着暖光，空气里有股说不清的味道。\n你刚探头，一只浑身纹路发光的{w}从岩壁阴影里走出来，好奇地打量你，像是从没见过人。` + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'paldea_academy_exam',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: near([2], 9, 4),
    minCh: 1,
    run(ctx) {
      return {
        icon: 'book',
        title: '桌台市学院的突击测验',
        text: '你路过学院教室，老师一把把你拉了进去：「正好，凑个人数！随堂测验，第一题——」\n「属性克制：水克火，火克草，草克……」他盯着你，粉笔悬在半空。',
        choices: [
          { key: 'answer', label: '抢答：草克水！' },
          { key: 'honest', label: '老实承认不知道' },
          { key: 'escape', label: '假装接了个电话溜出去' },
        ],
      };
    },
    on: {
      answer(ctx) {
        ctx.attrUp('wisdom', 2);
        return { icon: 'scroll', title: '全班给你鼓掌', text: '「草克水！」你脱口而出。老师愣了一下，带头鼓起掌来：「这位校外来的同学，满分！」\n全班回头看你。你被看得耳朵发烫，摸了摸鼻子坐下了，忘了自己其实只是路过。' };
      },
      honest(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(2);
        return { icon: 'bubble', title: '老师请你上台实战', text: '你老实说不太懂。老师眼睛一亮：「太好了！那我们用你的宝可梦现场教学！」\n{lead}被请上讲台，当了一节课的活教材。下课时它收到了全班同学的树果，撑得走不动路。' };
      },
      escape(ctx) {
        ctx.attrUp('luck');
        return { icon: 'phone', title: '你假装接电话溜了', text: '你举着手机「喂喂」了两声，侧身挪向门口。老师头也不抬：「下节课记得来，点名有你。」\n你一愣——他根本不知道你叫什么。你也不知道他怎么点。' };
      },
    },
  },
  {
    id: 'paldea_great_crater',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: near([4], 10, 4),
    minCh: 3,
    run(ctx) {
      const note = meet(ctx, '959');
      return {
        icon: 'mountain',
        title: '大锅湖边的锤子声',
        text: '湖边「哐、哐」地响。一只个头不大的{w}举着一把比自己还大的锤子，正满地追着一只【钢铠鸦】敲。\n它要的不是命，是钢铠鸦身上那块钢——据说攒够了能打一把更大的锤子。' + note,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'paldea_team_star',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: near([3], 9, 4),
    minCh: 3,
    run(ctx) {
      return {
        icon: 'star',
        tag: ctx.R.villain.name,
        title: '高架桥下的涂鸦',
        text: `高架桥底下一面巨大的涂鸦，颜料还没干。几个穿${ctx.R.villain.name}队服的年轻人正为「这个蓝该再亮一点还是暗一点」吵得面红耳赤。\n看见你，齐刷刷转过头：「你！你来评评理！」`,
        choices: [
          { key: 'bright', label: '必须更亮' },
          { key: 'dark', label: '暗一点有格调' },
          { key: 'spray', label: '抄起喷罐自己来一笔' },
        ],
      };
    },
    on: {
      bright(ctx) {
        ctx.attrUp('charm');
        return { icon: 'star', title: '亮色派赢了', text: '「听见没！人家也说亮！」亮色派一方欢呼着把你举了起来。\n输了的一方蹲在墙角补色，边补边嘟囔：「审美这种东西……是会变的……」' };
      },
      dark(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'star', title: '暗色派赢了', text: '「有品位！」暗色派一把搂住你的肩膀。\n亮色派不服，当场提议再画一面墙比个高下。你趁他们找墙的工夫，悄悄溜了。' };
      },
      spray(ctx) {
        ctx.attrUp('courage');
        ctx.bondAll(2);
        return { icon: 'pen', title: '你画了个精灵球', text: '你抄起喷罐，在墙角补了一个歪歪扭扭的精灵球。\n所有人围过来看，沉默了三秒，然后一致决定：这个最丑，但就留它了。他们还在旁边签上了你的名字。' };
      },
    },
  },
];
