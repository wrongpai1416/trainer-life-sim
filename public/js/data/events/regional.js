// 各地区特有的事件 —— 九个官方地区各自的标志性地点
// 说明：事件是游玩内容，不是图鉴/官方资料；涉及传说时一律用「传闻」「听说」的口吻，
// 不编造任何宝可梦的官方设定。
import { SPECIES } from '../species.js';
import { wildChoices, wildOn, randomItem } from './common.js';

export const REGIONAL_EVENTS = [
  // ═════ 关东 ═════
  {
    id: 'kanto_lavender_tower',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: 4,
    minCh: 2,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['cave'], types: ['ghost'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'torii',
        title: '紫苑镇的宝可梦塔',
        text: `塔里很安静，只有风穿过窗棂的声音。石碑前摆着新鲜的花。\n一只{w}蹲在供桌旁，安安静静地看着你。`,
        choices: [
          { key: 'bow', label: '在碑前放一束花' },
          ...wildChoices(ctx),
        ],
      };
    },
    on: {
      bow(ctx) {
        ctx.bondAll(3);
        ctx.attrUp('wisdom');
        return { icon: 'flower', title: '放下一束花', text: '你把路上摘的野花放在碑前，鞠了一躬。走出塔的时候，心里很平静。队伍里的伙伴也都安静了下来。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'kanto_cerulean_cave',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: 2,
    minCh: 5,
    run(ctx) {
      return {
        icon: 'wave',
        title: '华蓝洞窟的水声',
        text: '洞窟深处有一片看不见底的地下湖。当地人说，很久以前有人在湖的另一头见过一只从没被记录过的宝可梦。\n「当然，也可能是钓鱼佬喝多了。」',
        choices: [
          { key: 'dive', label: '绕湖走一圈' },
          { key: 'no', label: '太深了，回头' },
        ],
      };
    },
    on: {
      dive(ctx) {
        const sp = ctx.wild({ habitat: ['cave'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return {
          icon: 'wave',
          title: '湖对岸的{w}',
          text: `你沿着湖岸走了很久，鞋子全湿了。在一处石缝里，一只{w}正警惕地看着你。`,
          choices: wildChoices(ctx),
        };
      },
      no: () => ({ title: '原路返回', text: '你听着水声退了回去。有些地方，留着下次再来也好。' }),
    },
  },
  {
    id: 'kanto_celadon_arcade',
    type: 'travel',
    region: ['kanto'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run() {
      return {
        icon: 'ticket',
        title: '玉虹市的游戏厅',
        text: '游戏厅一楼摆着一排老虎机，二楼是兑换柜台。奖品柜最上层放着一颗大师球，玻璃擦得锃亮。',
        choices: [
          { key: 'play', label: '换一把代币（200金币）' },
          { key: 'watch', label: '看别人玩' },
        ],
      };
    },
    on: {
      play(ctx) {
        ctx.money(-200);
        if (ctx.chance(0.15 + ctx.attr('luck') * 0.02)) return { icon: 'sparkle', title: '中大奖了', text: `代币哗啦啦地掉出来。你用赢来的代币换了一堆东西——${ctx.give('ultraball', 2)}、${ctx.give('candy', 2)}。` };
        return { title: '运气不太好', text: '代币一枚一枚地少下去。老板隔着柜台冲你笑得很和善。' };
      },
      watch: () => ({ title: '看了一会儿', text: '你在旁边看了半小时，发现中奖的人只有老板自己。你礼貌地离开了。' }),
    },
  },

  // ═════ 城都 ═════
  {
    id: 'johto_bell_tower',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: 4,
    minCh: 2,
    run(ctx) {
      ctx.bondAll(4);
      return {
        icon: 'bell',
        title: '缘朱市的铃铛塔',
        text: '塔顶的风很大。守塔的老人说，很多年前，有一只宝可梦在这里听过钟声。\n他没有说是哪一只，只是笑了笑：「能遇见的话，是缘分。」',
        choices: [
          { key: 'ring', label: '敲一下钟' },
          { key: 'quiet', label: '安静地听一会儿风' },
        ],
      };
    },
    on: {
      ring(ctx) {
        ctx.attrUp('luck', 2);
        if (ctx.chance(0.12)) {
          const sp = ctx.wild({ habitat: ['cave', 'forest'], rarityMin: 4 });
          ctx.data.sp = sp;
          ctx.vars.w = ctx.nm(sp);
          return { icon: 'bell', title: '钟声之后', text: `钟声传出去很远。就在这时，塔檐上落下一只{w}，歪着头看你。`, choices: wildChoices(ctx) };
        }
        return { icon: 'bell', title: '钟声', text: '钟声在群山之间回荡了很久。你忽然觉得很踏实。' };
      },
      quiet: () => ({ icon: 'wind', title: '听风', text: '你靠着栏杆坐了很久，直到夕阳把整座城染成金色。守塔的老人给你端了杯热茶。' }),
    },
  },
  {
    id: 'johto_ilex_forest',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['forest'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'tree',
        title: '栎树林的深处',
        text: '树林深处立着一座小小的祠堂，供台上摆着几颗果子。\n有人说，林子最老的那棵树附近，时间会走得不太一样。一只{w}从树后探出头来。',
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'johto_ecruteak_dance',
    type: 'travel',
    region: ['johto'],
    group: 'region',
    weight: 2,
    minCh: 4,
    run() {
      return {
        icon: 'star',
        title: '缘朱舞场',
        text: '舞场的艺人正在排练一支古老的舞。她说这支舞是模仿宝可梦的动作编的，「跳得对不对，得看它们自己怎么跳」。',
        choices: [
          { key: 'watch', label: '看完一整场' },
          { key: 'pillar', label: '去后面的烧焦塔看看' },
        ],
      };
    },
    on: {
      watch: (ctx) => {
        ctx.attrUp('wisdom');
        ctx.bondAll(2);
        return { title: '看完了', text: '鼓点停下的时候，全场安静了一瞬，然后才响起掌声。你队伍里的伙伴也在轻轻晃着身子。' };
      },
      pillar: (ctx) => {
        const sp = ctx.wild({ habitat: ['cave'], types: ['ghost'] });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'torii', title: '烧焦塔', text: `残破的塔身里长满了野草。一只{w}从断墙后面飘了出来。`, choices: wildChoices(ctx) };
      },
    },
  },

  // ═════ 丰缘 ═════
  {
    id: 'hoenn_sky_pillar',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: 3,
    minCh: 5,
    run(ctx) {
      return {
        icon: 'mountain',
        title: '天空之柱',
        text: '传说这座塔太老了，连塔顶是不是还通着天都没人说得清。风从破洞里灌进来，吹得人站不稳。',
        choices: [
          { key: 'climb', label: '继续往上爬' },
          { key: 'rest', label: '在下面等风停' },
        ],
      };
    },
    on: {
      climb(ctx) {
        const sp = ctx.wild({ habitat: ['mountain'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'wind', title: '塔顶', text: `爬了很久，塔顶只有云。正当你要下去的时候，一只{w}从云里落到了塔檐上。`, choices: wildChoices(ctx) };
      },
      rest: (ctx) => {
        ctx.bondAll(3);
        return { title: '等风停', text: '你靠在塔基的阴影里吃了点东西，和伙伴们挤在一起躲风。等风小一点的时候，天边已经有了晚霞。' };
      },
    },
  },
  {
    id: 'hoenn_slateport_museum',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run(ctx) {
      return {
        icon: 'flask',
        title: '水静市美术馆',
        text: '美术馆在办一场关于海与宝可梦的展。最里面那幅画前围了很多人——画布上只有一片深蓝。',
        choices: [
          { key: 'look', label: '挤进去看' },
          { key: 'shop', label: '去纪念品店' },
        ],
      };
    },
    on: {
      look: (ctx) => {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '深蓝', text: '你站了很久才发现，那片蓝里其实有东西在动——只是画得太细了。旁边有人说：「那是画家在海上漂了三天才看见的。」' };
      },
      shop: (ctx) => ({ icon: 'gift', title: '纪念品', text: `你挑了一张明信片，又忍不住买了点别的：${ctx.give('potion')}。` }),
    },
  },
  {
    id: 'hoenn_mt_chimney',
    type: 'travel',
    region: ['hoenn'],
    group: 'region',
    weight: 2,
    minCh: 4,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['mountain'], types: ['fire', 'rock'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'flame',
        title: '烟突山的缆车',
        text: `缆车缓慢地往上爬，脚下的山坡满是红色的碎石。索道站的人说，山那头常年有烟。\n一下车，一只{w}正蹲在缆车旁的岩石上取暖。`,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },

  // ═════ 神奥 ═════
  {
    id: 'sinnoh_spear_pillar',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: 3,
    minCh: 5,
    run(ctx) {
      return {
        icon: 'mountain',
        title: '天冠山的枪之柱',
        text: '山口的雪像刀割一样。石柱立在平台正中，上面刻着古老的纹路。\n守山的人说，这里的一切传说都是从时间里传下来的——他也不知道哪句是真的。',
        choices: [
          { key: 'touch', label: '伸手摸一下石柱' },
          { key: 'descend', label: '风太大了，下山' },
        ],
      };
    },
    on: {
      touch(ctx) {
        const sp = ctx.wild({ habitat: ['mountain'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'portal', title: '石柱震了一下', text: `不是错觉，整根石柱轻轻震了一下。风向变了，一只{w}从石柱后面慢慢绕了出来。`, choices: wildChoices(ctx) };
      },
      descend: (ctx) => {
        ctx.bondAll(3);
        return { title: '下山', text: '你们互相搀着下了山。脚冻得没有知觉，但谁都没有抱怨。' };
      },
    },
  },
  {
    id: 'sinnoh_celestic_museum',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run() {
      return {
        icon: 'book',
        title: '神和镇的历史博物馆',
        text: '博物馆很小，玻璃柜里摆着几块旧石板。讲解员指着一块说：「上面的图案，有人说是宝可梦，也有人说是天气。」',
        choices: [
          { key: 'read', label: '逐块读完' },
          { key: 'graffiti', label: '看墙上的游客留言' },
        ],
      };
    },
    on: {
      read: (ctx) => {
        ctx.attrUp('wisdom', 2);
        return { icon: 'scroll', title: '石板上的纹路', text: '你看不太懂，但记住了讲解员的一句话：「一块石板证明不了什么，很多块拼起来，也还是有人在猜。」' };
      },
      graffiti: () => ({ icon: 'pen', title: '游客留言', text: '「来过。」「太冷了。」「我家的宝可梦比这石板好看。」还有一行小字：「请问厕所在哪。」' }),
    },
  },
  {
    id: 'sinnoh_veilstone_department',
    type: 'travel',
    region: ['sinnoh'],
    group: 'region',
    weight: 2,
    minCh: 3,
    run(ctx) {
      return {
        icon: 'bag',
        title: '帷幕市的百货大楼',
        text: '五层楼全是人。地下一层在搞试吃，一层卖球，五层是宝可梦用品专卖。',
        choices: [
          { key: 'sample', label: '去试吃' },
          { key: 'buy', label: '买点补给（400金币）' },
        ],
      };
    },
    on: {
      sample: (ctx) => {
        ctx.bondAll(2);
        return { icon: 'cup', title: '试吃', text: `试吃员很热情，你一不留神吃了三份。${ctx.give('berry', 2)}——「这个是伴手礼，拿着吧！」` };
      },
      buy: (ctx) => {
        ctx.money(-400);
        return { icon: 'bag', title: '补货', text: `你在五层挑了半天：${ctx.give('potion', 2)}、${ctx.give('superpotion')}、${ctx.give('fullheal')}。` };
      },
    },
  },

  // ═════ 合众 ═════
  {
    id: 'unova_castelia_bridge',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'train',
        title: '飞云市的 Skyarrow 桥',
        text: '桥上车流不断，桥下是整条街的霓虹。卖艺的年轻人在桥头弹吉他，脚边放着琴盒。',
        choices: [
          { key: 'tip', label: '放几个硬币' },
          { key: 'listen', label: '站着听完一首' },
        ],
      };
    },
    on: {
      tip: (ctx) => ({
        icon: 'coin',
        title: '谢谢',
        text: `年轻人冲你点了点头，换了一首更快的曲子。${ctx.give('candy')}——他把琴盒里的一颗糖塞给了你。`,
      }),
      listen: (ctx) => {
        ctx.attrUp('luck');
        return { icon: 'star', title: '一首歌', text: '曲子很简单，讲的是一个人带着宝可梦离开小城的故事。听完的时候夜已经深了。' };
      },
    },
  },
  {
    id: 'unova_dragonspiral_tower',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: 2,
    minCh: 5,
    run(ctx) {
      return {
        icon: 'torii',
        title: '龙螺旋之塔',
        text: '塔外的石柱上爬满了藤。当地人说，很久以前有两只宝可梦在这里分开，去了两个方向——剩下的故事，版本太多，谁也说不准。',
        choices: [
          { key: 'enter', label: '进塔看看' },
          { key: 'wait', label: '在外面等天亮' },
        ],
      };
    },
    on: {
      enter(ctx) {
        const sp = ctx.wild({ habitat: ['cave'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'moon', title: '塔内的回声', text: `塔里没有灯。你的脚步声在石壁之间来回撞。一只{w}的眼睛在黑暗里亮起来。`, choices: wildChoices(ctx) };
      },
      wait: (ctx) => {
        ctx.attrUp('wisdom');
        return { title: '天亮', text: '你在塔下的石阶上坐了一夜。天快亮的时候，塔顶的铜铃自己响了一声。' };
      },
    },
  },
  {
    id: 'unova_nimbasa_ferris',
    type: 'travel',
    region: ['unova'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['city'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'star',
        title: '雷文市的摩天轮',
        text: `排队排了很久。轿厢升到最高处的时候，整座城的灯都在脚下。\n同车厢的小朋友忽然指着窗外：「快看，有东西在跟着我们。」`,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },

  // ═════ 卡洛斯 ═════
  {
    id: 'kalos_prism_tower',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run() {
      return {
        icon: 'bell',
        title: '密阿雷市的棱镜塔',
        text: '电梯到顶的时候耳朵会嗡一下。观景台上风很大，整座密阿雷像一张摊开的网。',
        choices: [
          { key: 'view', label: '在观景台待一会儿' },
          { key: 'stairs', label: '走楼梯下去' },
        ],
      };
    },
    on: {
      view: (ctx) => {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '俯瞰', text: '你找了半天，才在密密麻麻的街区里认出自己明天要走的路线。原来这么小一段路，走起来却要一整天。' };
      },
      stairs: (ctx) => ({ icon: 'dumbbell', title: '腿软了', text: '你走了一千多级台阶，下来的时候腿在抖。不过沿途的每一层都有一扇不一样的窗。' }),
    },
  },
  {
    id: 'kalos_ambrette_aquarium',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['sea'], types: ['water'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'wave',
        title: '古香镇的水族馆',
        text: `水族馆的冷气很足。巨大的水槽前坐着一排小朋友，贴着玻璃往里看。\n一只{w}贴着玻璃游过来，跟你的影子对了一眼。`,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'kalos_shalour_cafe',
    type: 'travel',
    region: ['kalos'],
    group: 'region',
    weight: 2,
    minCh: 4,
    run() {
      return {
        icon: 'cup',
        title: '娑罗市的街角咖啡店',
        text: '店不大，墙上挂着手写的菜单。老板说这里的招牌饮品叫「mega 特调」，「喝了会变强」——他自己也承认是瞎编的。',
        choices: [
          { key: 'drink', label: '来一杯（150金币）' },
          { key: 'postcard', label: '写张明信片' },
        ],
      };
    },
    on: {
      drink: (ctx) => {
        ctx.money(-150);
        ctx.bondAll(2);
        return { title: 'mega 特调', text: '味道像很甜的树果汽水。老板看你表情，笑得很开心：「我就说嘛，味道不错就行。」' };
      },
      postcard: (ctx) => ({ icon: 'pen', title: '明信片', text: `你写了几行字，想寄给家里，最后还是没写地址。明信片留在了背包里。` }),
    },
  },

  // ═════ 阿罗拉 ═════
  {
    id: 'alola_photo_spot',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: 4,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'camera',
        title: '阿罗拉的拍照点',
        text: '路边站着举牌子的摄影师：「拍一张吗？岩石、海浪、宝可梦——随便你摆什么姿势。」',
        choices: [
          { key: 'solo', label: '自己拍一张' },
          { key: 'team', label: '和伙伴们合影' },
        ],
      };
    },
    on: {
      solo: (ctx) => {
        ctx.attrUp('luck');
        return { icon: 'camera', title: '咔嚓', text: '照片里的你被海风吹得眼睛都睁不开。摄影师说这是他今天拍得最好的一张。' };
      },
      team: (ctx) => {
        ctx.bondAll(3);
        return { icon: 'heart', title: '合影', text: '你们挤在一起，身后的海浪正好打上来。照片洗出来，每个人都在笑，连站着的那几只好胜的也笑了。' };
      },
    },
  },
  {
    id: 'alola_ten_carat_hill',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: 3,
    minCh: 3,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['mountain'], types: ['rock', 'ground'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'mountain',
        title: '十克拉山丘的试炼',
        text: `山上的风很硬。试炼的负责人说，阿罗拉不考道馆，「考的是你能不能自己找到路」。\n你刚在岔路口犹豫，一只{w}从石头后面走了出来。`,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },
  {
    id: 'alola_aether_paradise',
    type: 'travel',
    region: ['alola'],
    group: 'region',
    weight: 2,
    minCh: 5,
    run() {
      return {
        icon: 'star',
        title: '以太乐园的参观日',
        text: '乐园对外开放了一小部分区域。讲解员带着大家看保护设施，说「这里的宝可梦大多数只是需要一点时间」。',
        choices: [
          { key: 'listen', label: '跟着听完讲解' },
          { key: 'shop', label: '去义卖摊看看' },
        ],
      };
    },
    on: {
      listen: (ctx) => {
        ctx.attrUp('wisdom');
        return { title: '一点时间', text: '你看着玻璃后面一只正在晒太阳的宝可梦，忽然理解了这句话。' };
      },
      shop: (ctx) => ({ icon: 'gift', title: '义卖', text: `你买了一枚徽章和两包果干，钱会用来买护理用品。${ctx.give('berry', 3)}` }),
    },
  },

  // ═════ 伽勒尔 ═════
  {
    id: 'galar_wild_area',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: 4,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'storm',
        title: '旷野地带的极巨巢穴',
        text: '旷野上竖起几道光柱。旁边的人说，那是巢穴，「里面有大家伙，打不打得过看本事」。',
        choices: [
          { key: 'raid', label: '进去看看' },
          { key: 'watch', label: '在边上等' },
        ],
      };
    },
    on: {
      raid(ctx) {
        const sp = ctx.wild({ habitat: ['grass', 'cave'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'bolt', title: '巢穴里', text: `光柱底下，一只{w}在极巨化的能量里站着，比你高出一大截。`, choices: wildChoices(ctx) };
      },
      watch: (ctx) => {
        ctx.bondAll(2);
        return { title: '在边上看', text: '你坐在坡上，看着别的训练家轮流进去。出来的人脸上又累又兴奋。' };
      },
    },
  },
  {
    id: 'galar_wyndon_sponsor',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: 3,
    minCh: 4,
    run() {
      return {
        icon: 'mic',
        title: '宫门市的赞助商街',
        text: '冠军杯期间，整条街都是赞助商搭的棚子。一个经纪人拦住了你：「有兴趣接广告吗？露个脸就行。」',
        choices: [
          { key: 'yes', label: '签一份短期合约' },
          { key: 'no', label: '还是算了' },
        ],
      };
    },
    on: {
      yes(ctx) {
        ctx.money(300);
        ctx.attrUp('luck');
        return { icon: 'mic', title: '一次出镜', text: '你在一支三十秒的广告里举起精灵球，台词只有一句「就决定是你了」。广告播出之后，路上总有人认出你。' };
      },
      no: () => ({ title: '婉拒', text: '你婉拒了。经纪人耸耸肩，很快又拦住了下一个人。' }),
    },
  },
  {
    id: 'galar_glimwood_tangle',
    type: 'travel',
    region: ['galar'],
    group: 'region',
    weight: 2,
    minCh: 3,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['forest'], types: ['fairy', 'ghost', 'grass'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'mushroom',
        title: '迷光森林',
        text: `森林的发光蘑菇把路照成淡淡的蓝色。这里很容易迷路——你绕了三圈，才发现那只{w}一直在前面慢悠悠地带路。`,
        choices: wildChoices(ctx),
      };
    },
    on: wildOn,
  },

  // ═════ 帕底亚 ═════
  {
    id: 'paldea_area_zero',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: 2,
    minCh: 5,
    run(ctx) {
      return {
        icon: 'portal',
        title: '第零区边缘',
        text: '地缝里透出暖光，空气里有一股说不上来的味道。研究站的人再三叮嘱：「只能在边缘活动，别往深处走。」',
        choices: [
          { key: 'edge', label: '沿边缘走一圈' },
          { key: 'back', label: '退回营地' },
        ],
      };
    },
    on: {
      edge(ctx) {
        const sp = ctx.wild({ habitat: ['cave'], rarityMin: 4 });
        ctx.data.sp = sp;
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'sparkle', title: '地缝里', text: `脚下的石头突然亮了一下。一只{w}从岩壁的阴影里走出来，身上的纹路在发光。`, choices: wildChoices(ctx) };
      },
      back: (ctx) => {
        ctx.attrUp('wisdom');
        return { title: '返回营地', text: '你在营地喝了一碗热汤。研究员说：「能忍住不往里走的人不多。」' };
      },
    },
  },
  {
    id: 'paldea_mesagoza_library',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run() {
      return {
        icon: 'book',
        title: '桌台市的学院图书馆',
        text: '图书馆里很安静，只有翻书声。窗边的座位上摊着一本《帕底亚地区生态考察笔记》，书页里夹着好几张手绘地图。',
        choices: [
          { key: 'read', label: '借来读一读' },
          { key: 'maps', label: '照着地图描一份' },
        ],
      };
    },
    on: {
      read: (ctx) => {
        ctx.attrUp('wisdom', 2);
        return { icon: 'scroll', title: '读书', text: '笔记写得乱七八糟，但有一句话被划了重线：「别相信任何一张画得太漂亮的地图。」' };
      },
      maps: (ctx) => ({ icon: 'pen', title: '地图', text: '你描了一下午，墨迹蹭了一手。虽然丑，但你自己看得懂。' }),
    },
  },
  {
    id: 'paldea_great_crater',
    type: 'travel',
    region: ['paldea'],
    group: 'region',
    weight: 3,
    minCh: 4,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['mountain'] });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'mountain',
        title: '大锅湖',
        text: `湖面平得像镜子，风一吹，整片山影都在抖。湖边有人在画画，画了半天，画布上还是只有颜色。\n一只{w}从芦苇里钻了出来。`,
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
    weight: 2,
    minCh: 3,
    run() {
      return {
        icon: 'star',
        title: '天星队的涂鸦',
        text: '高架桥底下画着巨大的涂鸦，颜料还很新。旁边站着几个穿队服的年轻人，正在为「配色对不对」吵得不可开交。',
        choices: [
          { key: 'join', label: '夸一句配色' },
          { key: 'leave', label: '看两眼就走' },
        ],
      };
    },
    on: {
      join: (ctx) => {
        ctx.attrUp('luck');
        return { icon: 'star', title: '被认可了', text: '「你懂！」领头的那个用力拍你肩膀，硬塞给你一张贴纸。你贴在了精灵球上。' };
      },
      leave: () => ({ title: '路过', text: '你绕过他们继续走，身后传来颜料罐晃动的哐当声。' }),
    },
  },
];