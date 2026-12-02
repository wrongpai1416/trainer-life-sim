// 各地区特有的事件
import { SPECIES } from '../species.js';
import { wildChoices, wildOn, randomItem } from './common.js';

export const REGIONAL_EVENTS = [
  // ═════ 青岚 ═════
  {
    id: 'ql_milk',
    type: 'travel',
    region: ['qinglan'],
    group: 'region',
    weight: 4,
    maxCh: 4,
    run(ctx) {
      ctx.bondAll(4);
      return { icon: 'cup', title: '风车牧场的现挤牛奶', text: `风车牧场的姐姐请你喝了一大杯牛奶。{lead}喝得胡子上全是奶泡。\n她还送了你${ctx.give('berry', 2)}：「牧场牛的奶，补身体！」` };
    },
  },
  {
    id: 'ql_arcade',
    type: 'travel',
    region: ['qinglan'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run() {
      return {
        icon: 'ticket',
        title: '霓虹市的游戏厅',
        text: '霓虹市的游戏厅灯火通明。最里面有一台夹娃娃机，奖品是一个超级灵球。',
        choices: [
          { key: 'claw', label: '夹一次（300金币）' },
          { key: 'no', label: '夹娃娃机都是骗人的' },
        ],
      };
    },
    on: {
      claw(ctx) {
        ctx.money(-300);
        if (ctx.chance(0.2 + ctx.attr('luck') * 0.02)) return { icon: 'sparkle', title: '夹到了！', text: `爪子稳稳地夹住了奖品，掉进了出口。你得到了${ctx.give('ultraball')}！` };
        return { title: '又滑下去了', text: '爪子碰到奖品的瞬间松开了。旁边的店员在偷笑。' };
      },
      no: () => ({ title: '你忍住了', text: '你在旁边看别人夹了二十次，一次都没成功。你很欣慰。' }),
    },
  },
  {
    id: 'ql_observatory',
    type: 'travel',
    region: ['qinglan'],
    group: 'region',
    weight: 3,
    minCh: 4,
    run(ctx) {
      ctx.attrUp('wisdom');
      ctx.attrUp('luck');
      return { icon: 'stars', title: '星辰天文台的夜晚', text: '天文台的研究员让你用大望远镜看了一眼星空。「你看那颗星，它的光走了一万年才到这里。」\n你突然觉得自己的烦恼都很小。' };
    },
  },
  {
    id: 'ql_subway',
    type: 'travel',
    region: ['qinglan'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['city', 'cave'] });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return { icon: 'train', title: '地铁里的{w}', text: '末班地铁上空荡荡的。一只{w}坐在你对面的座位上，好像也在等着到站。', choices: wildChoices(ctx) };
    },
    on: wildOn,
  },

  // ═════ 金穗 ═════
  {
    id: 'js_omikuji',
    type: 'travel',
    region: ['jinsui'],
    group: 'region',
    weight: 4,
    run(ctx) {
      const r = ctx.rand() + (ctx.attr('luck') - 5) * 0.04;
      if (r > 0.75) {
        ctx.attrUp('luck', 2);
        return { icon: 'torii', title: '抽到了大吉！', text: `神社的签纸上写着两个大字：大吉。\n「所求皆如愿，所行化坦途。」巫女小姐还送了你${ctx.give('candy')}。` };
      }
      if (r > 0.3) {
        ctx.attrUp('luck');
        return { icon: 'torii', title: '抽到了中吉', text: '「前路虽有风雨，伙伴自会相随。」\n你把签纸叠好，放进了口袋。' };
      }
      return { icon: 'torii', title: '抽到了凶……', text: '签纸上写着一个「凶」字。巫女小姐赶紧把它系在了树上：「这样厄运就会留在这里啦！」' };
    },
  },
  {
    id: 'js_bell',
    type: 'travel',
    region: ['jinsui'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run() {
      return {
        icon: 'bell',
        title: '山顶的千年古钟',
        text: '古寺的钟楼上挂着一口巨大的铜钟。传说在月圆之夜敲响它，会有奇怪的东西出现。今天正好是满月。',
        choices: [
          { key: 'ring', label: '敲一下试试' },
          { key: 'pray', label: '双手合十，许个愿' },
        ],
      };
    },
    on: {
      ring(ctx) {
        const sp = ctx.chance(0.5) ? '101' : ctx.wild({ habitat: ['ruins', 'night'] });
        ctx.data.sp = sp;
        ctx.data.shiny = ctx.shinyRoll();
        ctx.vars.w = ctx.nm(sp);
        return { icon: 'bell', title: '钟声唤来了{w}', text: '「咚——」钟声在山谷里回荡了很久。钟声停下的时候，你的身后多了一只{w}。', choices: wildChoices(ctx) };
      },
      pray(ctx) {
        ctx.attrUp('luck');
        ctx.bondAll(2);
        return { title: '你在古钟前许了愿', text: '一阵风吹过，古钟发出了一声很轻很轻的嗡鸣，像是回应。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'js_tea',
    type: 'travel',
    region: ['jinsui'],
    group: 'region',
    weight: 3,
    run(ctx) {
      ctx.attrUp('wisdom');
      ctx.attrUp('charm');
      return { icon: 'bowl', title: '茶馆里的老先生', text: '你在古镇的茶馆歇脚。邻桌的老先生给你倒了一杯茶：「对战就像泡茶，水太急了会苦，太慢了会淡。」\n你似懂非懂地点了点头。' };
    },
  },
  {
    id: 'js_lantern',
    type: 'travel',
    region: ['jinsui'],
    group: 'region',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const fox = ctx.alive.find((m) => SPECIES[m.sp].types.includes('fire'));
      if (fox) ctx.bond(fox, 10);
      return { icon: 'lantern', title: '放河灯的夜晚', text: `镇上的人在河边放河灯，一盏盏灯顺着水流漂向远方。你也放了一盏，上面写着伙伴们的名字。${fox ? `\n${ctx.mn(fox)}盯着河灯看了很久，眼睛亮亮的。` : ''}` };
    },
  },

  // ═════ 珊瑚 ═════
  {
    id: 'sh_dive',
    type: 'travel',
    region: ['shanhu'],
    group: 'region',
    weight: 4,
    minCh: 1,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['sea'], rarityMin: ctx.chance(0.4) ? 2 : 1 });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return { icon: 'drop', title: '潜水时遇到了{w}', text: '你戴上潜水镜跳进了海里。珊瑚礁五颜六色，鱼群从身边游过。一只{w}游过来，好奇地盯着你的潜水镜。', choices: wildChoices(ctx) };
    },
    on: wildOn,
  },
  {
    id: 'sh_onsen_egg',
    type: 'travel',
    region: ['shanhu'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run(ctx) {
      ctx.bondAll(4);
      return { icon: 'steam', title: '熔岩镇的温泉蛋', text: '火山脚下的温泉里，煮着一篮篮温泉蛋。你和精灵们一人一个，烫得在手里来回倒腾。\n「再来一篮！」' };
    },
  },
  {
    id: 'sh_surf',
    type: 'travel',
    region: ['shanhu'],
    group: 'region',
    weight: 3,
    run(ctx) {
      const w = ctx.alive.find((m) => SPECIES[m.sp].types.includes('water'));
      return {
        icon: 'wave',
        title: '海滩冲浪大赛',
        text: '海滩上正在举办冲浪大赛，奖品是一大箱椰子和一个超级灵球。',
        choices: [
          w ? { key: 'surf', label: `和${ctx.mn(w)}一起参赛` } : { key: 'surf', label: '自己抱着板子冲', note: '' },
          { key: 'watch', label: '躺在沙滩上看' },
        ],
      };
    },
    on: {
      surf(ctx) {
        const w = ctx.alive.find((m) => SPECIES[m.sp].types.includes('water'));
        if ((w && ctx.chance(0.6)) || ctx.chance(0.2 + ctx.attr('courage') * 0.03)) {
          if (w) ctx.bond(w, 10);
          return { icon: 'trophy', title: '冲浪大赛冠军！', text: `你踩着浪头冲上了岸，全场欢呼。你得到了${ctx.give('ultraball')}和一大箱椰子。` };
        }
        return { icon: 'wave', title: '被浪拍下来了', text: '第一个浪就把你拍进了海里。你喝了好几口海水，爬上岸的时候头上还顶着一只海星。' };
      },
      watch(ctx) {
        ctx.bondAll(3);
        return { title: '在沙滩上晒了一下午', text: '阳光、海浪、椰子汁。{lead}在沙滩上挖了一个大坑，把自己埋了进去。' };
      },
    },
  },
  {
    id: 'sh_lighthouse',
    type: 'travel',
    region: ['shanhu'],
    group: 'region',
    weight: 2.5,
    minCh: 3,
    run(ctx) {
      ctx.attrUp('charm');
      return { icon: 'lighthouse', title: '灯塔看守人的故事', text: `白发苍苍的灯塔看守人给你讲了一个故事：很多年前，一场风暴中，有人看见${ctx.R.legend.title}从海底升起，又沉了下去。\n「它还在那里。」他望着大海说，「它在等一个人。」` };
    },
  },

  // ═════ 霜原 ═════
  {
    id: 'sy_aurora',
    type: 'travel',
    region: ['shuangyuan'],
    group: 'region',
    weight: 3,
    minCh: 2,
    run(ctx) {
      ctx.attrUp('luck', 2);
      ctx.bondAll(3);
      return { icon: 'stars', title: '看到了极光', text: '夜空中突然亮起了绿色的光带，像一条巨大的丝绸在天上飘。你和精灵们看呆了，谁都没有说话。\n运气+2。' };
    },
  },
  {
    id: 'sy_cabin',
    type: 'travel',
    region: ['shuangyuan'],
    group: 'region',
    weight: 3,
    run(ctx) {
      ctx.bondAll(4);
      return { icon: 'home', title: '暴风雪中的小木屋', text: `暴风雪来了。你敲开一间小木屋的门，老猎人让你进去烤火，还端出一锅{food}。\n「这么冷的天还在外面跑，年轻人真有精神。」他塞给你${ctx.give(randomItem(ctx))}。` };
    },
  },
  {
    id: 'sy_icefish',
    type: 'travel',
    region: ['shuangyuan'],
    group: 'region',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const sp = ctx.wild({ habitat: ['snow', 'water'] });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return { icon: 'rod', title: '冰钓钓上来一只{w}', text: '你在冰面上凿了个洞，学着当地人冰钓。等了半个小时，钓上来的是一只冻得直哆嗦的{w}。', choices: wildChoices(ctx) };
    },
    on: wildOn,
  },
  {
    id: 'sy_clock',
    type: 'travel',
    region: ['shuangyuan'],
    group: 'region',
    weight: 2.5,
    minCh: 3,
    run(ctx) {
      ctx.attrUp('wisdom');
      return { icon: 'clock', title: '百年钟楼的秘密', text: `钟楼的看守人告诉你，这座钟一百年来从没慢过一秒。「但是，」他压低声音，「每当${ctx.R.legend.title}的传说要应验的时候，它就会停下来。」\n你抬头看了看，指针在走。暂时还在走。` };
    },
  },
];
