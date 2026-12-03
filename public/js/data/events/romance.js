// 人和宝可梦之间那点事：四段逐步升温的小剧情（含蓄向，不写露骨内容）
// 前提：开局选了性别，队里有异性、非神兽、亲密度够高的宝可梦。
// romance 标记：0/未设 = 还没开始；1 = 心里有点不一样；2 = 吃醋之后；3 = 决定回到日常。
import { SPECIES } from '../species.js';

const OPP = { male: 'female', female: 'male' };

// 队里跟玩家异性、有性别、不是神兽、亲密度最高的一只
function loverOf(ctx) {
  const want = OPP[ctx.run.gender];
  if (!want) return null;
  return (
    ctx.alive
      .filter((m) => !m.isEgg && m.gender === want && !SPECIES[m.sp].legendary && !SPECIES[m.sp].mythical)
      .sort((a, b) => (b.bond || 0) - (a.bond || 0))[0] || null
  );
}

const stage = (ctx) => ctx.flag('romance') || 0;

export const ROMANCE_EVENTS = [
  // ① 第一次：它看你的眼神有点不一样了（小概率）
  {
    id: 'romance_first',
    type: 'travel',
    group: 'romance',
    weight: 14,
    minCh: 1,
    max: 1,
    when: (ctx) => stage(ctx) === 0 && !!loverOf(ctx) && (loverOf(ctx).bond || 0) >= 22,
    run(ctx) {
      const m = loverOf(ctx);
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'heart',
        title: '它好像有点不对劲',
        text: `夜里在野外扎营。你翻了个身，发现${ctx.vars.m}没睡，正蹲在火堆边看你，被你发现以后迅速把脸转向了别处。\n火堆噼啪响了一声。它的耳朵尖红得比火还明显。`,
        choices: [
          { key: 'pat', label: '伸手拍拍它的头' },
          { key: 'pretend', label: '假装没看见，闭眼装睡' },
        ],
      };
    },
    on: {
      pat(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (!m) return { title: '它已经不在了', text: '你伸手过去，摸到的只有空气。' };
        ctx.bond(m, 10);
        ctx.set('romance', 1);
        return {
          icon: 'heart',
          title: '它把脑袋往你手心里蹭',
          text: `你拍了拍它的头。它僵了一下，然后把整个脑袋都塞进你手心，喉咙里发出咕噜咕噜的声音。\n从这天起，它看你的眼神好像和看别的宝可梦不太一样了。`,
        };
      },
      pretend(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        ctx.set('romance', 1);
        if (!m) return { title: '天亮了', text: '第二天早上，它照常跟着你出发，好像什么都没发生过。' };
        ctx.bond(m, 4);
        return {
          icon: 'moon',
          title: '第二天早上',
          text: `你闭着眼，听见它轻手轻脚地往你这边挪了挪，又挪回去了。\n第二天早上它装作什么都没发生，只是走在路上总比平时靠你近半步。`,
        };
      },
    },
  },

  // ② 吃醋
  {
    id: 'romance_jealous',
    type: 'travel',
    group: 'romance',
    weight: 14,
    minCh: 3,
    max: 1,
    when: (ctx) => stage(ctx) === 1 && ctx.alive.length >= 2,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      const other = ctx.alive.filter((x) => x.uid !== m.uid)[0];
      ctx.data.uid = m.uid;
      ctx.data.other = other ? other.uid : null;
      ctx.vars.m = ctx.mn(m);
      ctx.vars.o = other ? ctx.mn(other) : '那只宝可梦';
      return {
        icon: 'angry',
        title: '它今天不太高兴',
        text: `你在路边帮${ctx.vars.o}梳了梳毛，顺手多摸了两下。\n一抬头，${ctx.vars.m}坐在三步外的石头上，尾巴拍得啪啪响，看到你看它，立刻扭头去看云。`,
        choices: [
          { key: 'explain', label: '走过去解释：只是梳毛' },
          { key: 'tease', label: '故意凑过去逗它' },
        ],
      };
    },
    on: {
      explain(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        const other = ctx.data.other ? ctx.run.party.find((x) => x.uid === ctx.data.other) : null;
        const o = other ? ctx.mn(other) : '那只宝可梦';
        ctx.set('romance', 2);
        if (!m) return { title: '它没理你', text: '你解释了半天，它一个字都没听进去。' };
        ctx.bond(m, 8);
        return {
          icon: 'heart',
          title: '听懂了一半',
          text: `它听完，用尾巴在你腿上抽了一下，算是原谅你了。\n晚上扎营时，它把自己的垫子挪到了你和${o}中间。`,
        };
      },
      tease(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        ctx.set('romance', 2);
        if (!m) return { title: '逗过头了', text: '你回头一看，它已经先走了。' };
        ctx.bond(m, 5);
        return {
          icon: 'sparkle',
          title: '它把你的鞋藏起来了',
          text: `你凑过去捏它的脸，它耳朵一甩，把你的帽子叼走了。\n你们追了半个山坡才抢回来。帽子边上多了两个牙印，你决定不洗了。`,
        };
      },
    },
  },

  // ③ 山洞：留下还是回家
  {
    id: 'romance_cave',
    type: 'travel',
    group: 'romance',
    weight: 14,
    minCh: 5,
    max: 1,
    when: (ctx) => stage(ctx) === 2,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'mountain',
        title: '雨太大了，只能躲进山洞',
        text: `雨下得看不清路，你和${ctx.vars.m}躲进了一个山洞。火升起来以后，它没有像平时那样趴下，而是一直看着洞的深处。\n${ctx.vars.m}站起来，咬住你的袖子，往更黑的地方拽了拽。`,
        choices: [
          { key: 'follow', label: '跟着它走进更深处' },
          { key: 'back', label: '拉它回来：雨停了就回家' },
        ],
      };
    },
    on: {
      follow(ctx) {
        ctx.end('romance_cave');
        return {
          icon: 'mountain',
          title: '洞的深处有光',
          text: '它没有松口，一直往里走。洞的深处有一片小小的天地，暖得不像话。\n你忽然明白，它早就把这里收拾好了。',
        };
      },
      back(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 6);
        ctx.set('romance', 3);
        return {
          icon: 'home',
          title: '雨停了',
          text: `你把它拽回来，抱在怀里，说：等雨停了就回家。\n它在你怀里挣了两下，没挣开，就不动了。洞外的雨声一点点小下去。`,
        };
      },
    },
  },

  // ④ 成年以后（好结局）
  {
    id: 'romance_life',
    type: 'travel',
    group: 'romance',
    weight: 18,
    minCh: 8,
    max: 1,
    when: (ctx) => stage(ctx) === 3 && ctx.run.badges >= 8,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'heart',
        title: '领奖台下，它在等你',
        text: `联盟的颁奖礼结束，人群散去。${ctx.vars.m}蹲在台阶最下面，怀里抱着你的外套。\n它抬头看你，眼睛在闪光——不是招式的那种光。`,
        choices: [
          { key: 'home', label: '把它抱起来：我们回家' },
          { key: 'stay', label: '再在联盟门口站一会儿' },
        ],
      };
    },
    on: {
      home(ctx) {
        ctx.end('romance_life');
        return {
          icon: 'home',
          title: '回家',
          text: '你把它抱起来，它比当年重了不知道多少倍，你还是抱起来了。\n它把脸埋在你肩上，尾巴一甩一甩的。',
        };
      },
      stay(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 10);
        ctx.set('romance', 3);
        return {
          icon: 'stars',
          title: '夜里的联盟',
          text: '你们在联盟门口的台阶上坐了很久，看星星一颗一颗出来。\n它把脑袋靠在你肩上，睡着了。',
        };
      },
    },
  },

  // ⑤ 温泉（擦边向，点到为止）
  {
    id: 'cozy_onzen',
    type: 'travel',
    group: 'romance',
    weight: 9,
    minCh: 2,
    max: 1,
    when: (ctx) => stage(ctx) >= 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'steam',
        title: '山里有股温泉的味儿',
        text: `你们顺着雾找到一眼温泉，热气把石头熏得发亮。你脱了外套下水，${ctx.vars.m}在岸边犹豫了三秒，扑通一声也跳了进来。\n它湿漉漉地贴过来，毛全贴在身上，小了一圈，还在你胳膊边蹭来蹭去。`,
        choices: [
          { key: 'wash', label: '帮它搓搓背' },
          { key: 'dive', label: '按着它的脑袋一起沉下去' },
        ],
      };
    },
    on: {
      wash(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 8);
        return {
          icon: 'steam',
          title: '它把水温蹭得刚刚好',
          text: '你把它按在池边搓背，它舒服得眼睛都眯起来，尾巴在水里慢慢摆。\n水温刚好，雾气刚好，它的呼噜声也刚好。',
        };
      },
      dive(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 6);
        return {
          icon: 'wave',
          title: '一起沉下去',
          text: '你按着它沉进水里，它慌了一下，然后反过来用爪子扒住你的肩。\n你们在水底下对视。它的眼睛湿漉漉的，比水面上的光还亮。',
        };
      },
    },
  },

  // ⑥ 冷得睡不着的夜晚
  {
    id: 'cozy_cold',
    type: 'travel',
    group: 'romance',
    weight: 9,
    minCh: 1,
    max: 1,
    when: (ctx) => stage(ctx) >= 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'moon',
        title: '今晚冷得不讲道理',
        text: `半夜你被冻醒，发现${ctx.vars.m}也没睡，正对着你的睡袋发呆。\n看见你睁眼，它装作只是在看星星——可它明明冻得在发抖。`,
        choices: [
          { key: 'hug', label: '掀开睡袋：进来吧' },
          { key: 'feet', label: '让它睡在你脚边' },
        ],
      };
    },
    on: {
      hug(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 9);
        return {
          icon: 'heart',
          title: '毛茸茸的电热毯',
          text: '它先是愣了一下，然后飞快钻进睡袋，背对着你缩成一团。\n过了一会儿又悄悄转过来，把脑袋抵在你下巴底下。你一夜都没舍得翻身。',
        };
      },
      feet(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 6);
        return {
          icon: 'smile',
          title: '脚边有个暖炉',
          text: '它绕到脚边趴下，尾巴轻轻盖在你的脚踝上。\n你睡得很沉。第二天早上它先醒了，一直等你睁眼，才假装自己也刚醒。',
        };
      },
    },
  },

  // ⑦ 它受伤了
  {
    id: 'cozy_wound',
    type: 'travel',
    group: 'romance',
    weight: 8,
    minCh: 4,
    max: 1,
    when: (ctx) => stage(ctx) >= 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'potion',
        title: '它把腿藏起来了',
        text: `打完一场硬仗，你才发现${ctx.vars.m}一直把左前腿缩在身子底下。被你抓住脚踝的时候，它还想把腿抽回去。\n伤口不深，但周围已经肿了一圈。`,
        choices: [
          { key: 'bandage', label: '蹲下来给它包扎' },
          { key: 'carry', label: '把它抱起来走完今天' },
        ],
      };
    },
    on: {
      bandage(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 10);
        return {
          icon: 'cross',
          title: '它一直看着你的手',
          text: '你缠绷带的时候它没出声，只是盯着你的手指，看得很认真。\n包好以后它低头闻了闻，小心地舔了一下你的手背——像在道谢。',
        };
      },
      carry(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 12);
        return {
          icon: 'hand',
          title: '今天走慢一点',
          text: '你把它抱起来，它比看上去沉不少，但没有挣扎，只是把脑袋搁在你肩膀上。\n那天你们走得比平时慢，也比平时安静。',
        };
      },
    },
  },

  // ⑧ 暗面之一：今天，XX 不见了
  {
    id: 'dark_missing1',
    type: 'travel',
    group: 'romance',
    weight: 12,
    minCh: 5,
    max: 1,
    when: (ctx) => stage(ctx) === 2 && ctx.alive.filter((x) => !x.isEgg).length >= 3,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      const victim = ctx.alive
        .filter((x) => !x.isEgg && x.uid !== m.uid)
        .sort((a, b) => (a.bond || 0) - (b.bond || 0))[0];
      if (!victim) return null;
      ctx.data.uid = m.uid;
      ctx.removeMon(victim, 'mystery');
      ctx.vars.m = ctx.mn(m);
      ctx.vars.v = ctx.mn(victim);
      return {
        icon: 'eye',
        title: '今天，精灵球空了一个',
        text: `早上整理背包，你发现${ctx.vars.v}的精灵球轻得不对劲。草地上有一圈被压过的草痕，旁边散着几根别的宝可梦的毛。\n${ctx.vars.m}坐在火堆边舔爪子，舔得很仔细。你问它看见谁没有，它歪了歪头，眼睛干净得不像话。`,
        choices: [
          { key: 'search', label: '沿着痕迹找一天' },
          { key: 'ask', label: '蹲下来，看着它的眼睛问' },
        ],
      };
    },
    on: {
      search(ctx) {
        ctx.set('dark', 1);
        return {
          icon: 'compass',
          title: '找到的只有几根毛',
          text: '你沿着痕迹走到天黑，只找到几撮毛和一点被压塌的草。\n回到营地，它已经把你的饭热好了，还摆成很好看的样子。',
        };
      },
      ask(ctx) {
        ctx.set('dark', 1);
        return {
          icon: 'eye',
          title: '它的眼睛很干净',
          text: '它看着你，慢慢把脑袋抵到你手心里，喉咙里发出很轻的呼噜声。\n你忽然不知道该问什么了。',
        };
      },
    },
  },

  // ⑨ 暗面之二：又少了一只
  {
    id: 'dark_missing2',
    type: 'travel',
    group: 'romance',
    weight: 12,
    minCh: 6,
    max: 3,
    when: (ctx) => stage(ctx) === 2 && (ctx.flag('dark') || 0) >= 1 && ctx.alive.filter((x) => !x.isEgg).length >= 2,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      const victim = ctx.alive
        .filter((x) => !x.isEgg && x.uid !== m.uid)
        .sort((a, b) => (a.bond || 0) - (b.bond || 0))[0];
      if (!victim) return null;
      ctx.data.uid = m.uid;
      ctx.removeMon(victim, 'mystery');
      ctx.vars.m = ctx.mn(m);
      ctx.vars.v = ctx.mn(victim);
      ctx.set('dark', (ctx.flag('dark') || 0) + 1);
      return {
        icon: 'moon',
        title: '又一只不见了',
        text: `${ctx.vars.v}也找不到了。你数了三遍队伍，数字对不上。\n${ctx.vars.m}今晚靠得格外近，爪子搭在你腰上，睡得又沉又安稳。半夜你醒了一次，发现它正睁着眼睛看你。`,
        choices: [
          { key: 'sleepless', label: '装睡，把眼睛闭上' },
          { key: 'confront', label: '把它叫醒（其实它没睡）' },
        ],
      };
    },
    on: {
      sleepless(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 5);
        return {
          icon: 'zzz',
          title: '它看了你一整夜',
          text: '你闭着眼，感觉到它用鼻子碰了碰你的脸颊，然后轻轻把你的头发从额头上拨开。\n天亮时它已经生好火，像什么都没发生。',
        };
      },
      confront(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 8);
        return {
          icon: 'angry',
          title: '它没有否认，也没有承认',
          text: '你说：是你在让它们走，对不对。\n它看着你，眼睛在火光里亮了一下，然后把脸埋进你颈窝，很轻很轻地咕了一声。',
        };
      },
    },
  },

  // ⑩ 暗面之三：只剩我们两个
  {
    id: 'dark_onlyus',
    type: 'travel',
    group: 'romance',
    weight: 14,
    minCh: 7,
    max: 1,
    when: (ctx) => stage(ctx) === 2 && (ctx.flag('dark') || 0) >= 1 && ctx.alive.filter((x) => !x.isEgg).length <= 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'clock',
        title: '现在，只剩我们两个了',
        text: `你又一次数队伍：一个球，一只。\n${ctx.vars.m}把下巴搁在你肩上，慢慢收紧爪子，像是怕你也会在某天早上不见。它的呼吸很稳，你的心跳很乱。`,
        choices: [
          { key: 'stay', label: '算了。就这样吧' },
          { key: 'leave', label: '它不能这样。你得走' },
        ],
      };
    },
    on: {
      stay(ctx) {
        ctx.end('romance_only');
        return {
          icon: 'heartbreak',
          title: '以后就只有我们了',
          text: '你伸手把它抱紧。它在你怀里轻轻抖了一下，然后整个身体都软下来。\n从那天起，你们的旅途上再也没有多出第三道脚印。',
        };
      },
      leave(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 6);
        ctx.set('romance', 3);
        ctx.set('dark_letgo', 1);
        return {
          icon: 'wind',
          title: '它松开了爪子',
          text: '你把它从肩上抱下来，说：它不能这样。它不能替我决定谁该留下。\n它看了你很久，最后松开爪子，在你前面慢慢走。你们之间的距离第一次变得那么远。',
        };
      },
    },
  },

  // ⑪ 正常线：镜子里的黑眼圈
  {
    id: 'body_eyebags',
    type: 'travel',
    group: 'romance',
    weight: 10,
    minCh: 5,
    max: 1,
    when: (ctx) => stage(ctx) === 3 && !ctx.flag('weak'),
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'eye',
        title: '你最近照过镜子吗',
        text: `宝可梦中心洗手间的灯太亮。镜子里的你，黑眼圈重得像被人打了两拳。\n${ctx.vars.m}站在门口，爪子里捏着一条湿毛巾，不知道该不该递过来。`,
        choices: [
          { key: 'push', label: '今天也出发' },
          { key: 'rest', label: '今天在中心躺一天' },
        ],
      };
    },
    on: {
      push(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 6);
        ctx.set('weak', 1);
        return {
          icon: 'bolt',
          title: '你拍了拍自己的脸',
          text: '你把毛巾按在脸上，说没事，今天还要赶路。\n它跟在你后面，走了很久才小声叫了一下。你回头，它飞快地低下头。',
        };
      },
      rest(ctx) {
        return {
          icon: 'zzz',
          title: '你们在宝可梦中心睡了一天',
          text: '你窝在沙发里睡到天黑，醒来时它趴在旁边，尾巴搭在你手上。\n那天什么也没发生，你觉得身体轻了一点。',
        };
      },
    },
  },

  // ⑫ 正常线：爬不动了
  {
    id: 'body_climb',
    type: 'travel',
    group: 'romance',
    weight: 10,
    minCh: 6,
    max: 1,
    when: (ctx) => stage(ctx) === 3 && ctx.flag('weak') === 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'mountain',
        title: '这条路以前没这么长',
        text: `爬坡的时候你扶着膝盖喘了半天。明明前几年可以一口气冲上去的。\n${ctx.vars.m}把背包叼了过去，站在坡上回头看你，眼神里有些你不想看懂的东西。`,
        choices: [
          { key: 'carry', label: '让它扶着你走' },
          { key: 'self', label: '把背包抢回来，自己走' },
        ],
      };
    },
    on: {
      carry(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 8);
        ctx.set('weak', 2);
        return {
          icon: 'hand',
          title: '它撑着你走完了剩下的路',
          text: '它把身体贴过来，让你扶着它的背慢慢走。\n到了山顶，你们并排坐下。它把脑袋靠在你肩上，喘气声比你还重。',
        };
      },
      self(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 5);
        ctx.set('weak', 2);
        return {
          icon: 'swords',
          title: '你把它抢回来了',
          text: '你把背包带子从它嘴里抽出来，背好，自己往上走。它跟在后面，一路没出声。\n晚上扎营时你发现它把你的鞋带换成了一根更软的新绳子。',
        };
      },
    },
  },

  // ⑬ 正常线：它说，我们回家吧
  {
    id: 'body_last',
    type: 'travel',
    group: 'romance',
    weight: 12,
    minCh: 8,
    max: 1,
    when: (ctx) => stage(ctx) === 3 && (ctx.flag('weak') || 0) >= 2 && ctx.run.badges >= 7,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'ticket',
        title: '它把你的联盟门票叼走了',
        text: `第二天就是四天王挑战。${ctx.vars.m}叼着你的门票，站在门口，没有要还的意思。\n它看着你，看了很久，然后把门票放在地上，用爪子往回家的方向拨了拨。`,
        choices: [
          { key: 'home', label: '我们回家' },
          { key: 'one_more', label: '就最后一场' },
        ],
      };
    },
    on: {
      home(ctx) {
        ctx.end('romance_life');
        return {
          icon: 'home',
          title: '回家',
          text: '你把门票捡起来，撕了。它愣了一下，然后扑进你怀里，重得差点把你撞倒。\n那天你们没有回头。',
        };
      },
      one_more(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 10);
        ctx.set('weak', 3);
        return {
          icon: 'stadium',
          title: '就最后一场',
          text: '你说：就最后一场，打完就回去。它盯着你看了半天，把门票叼回你手里。\n那天的风很大，它一直没有松开你的衣角。',
        };
      },
    },
  },

  // ⑭ 暗面插曲：它半夜在数精灵球
  {
    id: 'dark_count',
    type: 'travel',
    group: 'romance',
    weight: 10,
    minCh: 5,
    max: 1,
    when: (ctx) => stage(ctx) === 2 && ctx.alive.filter((x) => !x.isEgg).length >= 3,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'ball',
        title: '半夜，它在数精灵球',
        text: `你被一点细碎的响声弄醒。${ctx.vars.m}蹲在背包边上，挨个把精灵球拨正，摆成一排，爪子点着一个一个数。\n数到你的球的时候，它停下来，用鼻子蹭了很久。`,
        choices: [
          { key: 'sleep', label: '闭着眼继续装睡' },
          { key: 'hold', label: '伸手把它拉过来' },
        ],
      };
    },
    on: {
      sleep(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 4);
        return {
          icon: 'eye',
          title: '它数到天亮',
          text: '你听着它一遍一遍地数，数到后面声音越来越轻。\n早上醒来，所有精灵球都朝着你的睡袋摆得整整齐齐。',
        };
      },
      hold(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 8);
        return {
          icon: 'heart',
          title: '它把爪子塞进你手心',
          text: '你伸手把它拉进睡袋，它僵了一下，然后把爪子塞进你手心，攥得很紧。\n那天夜里它没再数精灵球。',
        };
      },
    },
  },

  // ⑮ 正常线插曲：它给你买了副墨镜
  {
    id: 'body_shades',
    type: 'travel',
    group: 'romance',
    weight: 10,
    minCh: 6,
    max: 1,
    when: (ctx) => stage(ctx) === 3 && (ctx.flag('weak') || 0) >= 1,
    run(ctx) {
      const m = loverOf(ctx);
      if (!m) return null;
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'mask',
        title: '它从杂货铺叼回来一副墨镜',
        text: `一大早，${ctx.vars.m}把一副廉价墨镜拍在你桌上，镜腿上还挂着价签。它指了指你的眼睛，又指了指镜子。\n老板说：这猫连着来了三天，攒够了钱才买的。`,
        choices: [
          { key: 'wear', label: '戴上，出门' },
          { key: 'head', label: '给它戴上：你戴更好看' },
        ],
      };
    },
    on: {
      wear(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 8);
        return {
          icon: 'smile',
          title: '墨镜遮住了半个黑眼圈',
          text: '你把墨镜架在鼻梁上，黑眼圈遮住了一半，另一半露在外面。\n它绕着你走了两圈，很满意地叫了一声。',
        };
      },
      head(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        if (m) ctx.bond(m, 10);
        return {
          icon: 'sparkle',
          title: '它戴着墨镜的样子有点蠢',
          text: '墨镜对它来说太大了，一走路就往下滑，它只好一直仰着头。\n你笑了一路。它也装作不知道你在笑什么。',
        };
      },
    },
  },
];



