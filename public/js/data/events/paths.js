// 人生的岔路：每个都可能通向一个不同的结局
import { SPECIES } from '../species.js';

export const PATH_EVENTS = [
  {
    id: 'path_ranch',
    type: 'travel',
    group: 'path',
    weight: 3,
    minCh: 1,
    maxCh: 6,
    run() {
      return {
        icon: 'cup',
        title: '牧场爷爷扭到了腰',
        text: '路边牧场的老爷爷扶着腰坐在门口，一群小精灵围着他转。\n「哎哟……年纪大了不中用了。小家伙，能不能搭把手？」',
        choices: [
          { key: 'stay', label: '留下来经营牧场（结束旅程）', tag: '结局' },
          { key: 'help', label: '帮几天忙再走' },
          { key: 'go', label: '帮他叫了救护车，继续赶路' },
        ],
      };
    },
    on: {
      stay(ctx) {
        ctx.end('breeder');
        return { icon: 'wheat', title: '你留在了牧场', text: '你挽起袖子，接过了老爷爷手里的草叉。小精灵们围着你叫成一团。' };
      },
      help(ctx) {
        ctx.bondAll(5);
        ctx.attrUp('charm');
        return { icon: 'cup', title: '在牧场帮了三天忙', text: `你喂了三天精灵、挤了三天牛奶。临走时老爷爷塞给你${ctx.give('berry', 3)}和一大罐牛奶：「随时回来！这里永远有你的位置。」` };
      },
      go: () => ({ title: '你帮老爷爷叫了救护车', text: '救护车开走以后，牧场的小精灵们一直趴在栅栏上看着你离开。' }),
    },
  },
  {
    id: 'path_lab',
    type: 'travel',
    group: 'path',
    weight: (ctx) => 1.5 + Math.max(0, ctx.attr('wisdom') - 5) * 0.8 + (ctx.flag('labkid') ? 2 : 0),
    minCh: 3,
    maxCh: 7,
    run(ctx) {
      return {
        icon: 'flask',
        title: '{prof}的邀请',
        text: `${ctx.R.prof}在视频电话里两眼放光：「你的图鉴记录太漂亮了！${ctx.run.dexCaught.length}种精灵的数据，比我的助手一年收集的还多！要不要回来帮我做研究？」`,
        choices: [
          { key: 'yes', label: '回研究所当助手（结束旅程）', tag: '结局' },
          { key: 'once', label: '先帮博士做一次野外调查' },
          { key: 'no', label: '「等我当上冠军再说！」' },
        ],
      };
    },
    on: {
      yes(ctx) {
        ctx.end('researcher');
        return { icon: 'flask', title: '你回到了研究所', text: '博士亲手给你披上了白大褂：「欢迎加入！明天早上七点，第一次野外调查。」' };
      },
      once(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'pen', title: '完成了野外调查', text: `你花了一天时间记录附近精灵的习性。博士非常满意，寄来了${ctx.give('candy')}作为报酬。` };
      },
      no: () => ({ title: '你婉拒了博士', text: '「哈哈，有志气！那我等你的好消息！」' }),
    },
  },
  {
    id: 'path_ranger',
    type: 'travel',
    group: 'path',
    weight: 2.5,
    minCh: 2,
    maxCh: 7,
    when: (ctx) => ctx.seg.habitats.some((h) => ['forest', 'mountain', 'snow', 'grass'].includes(h)),
    run(ctx) {
      const sp = ctx.wild({ rarityMax: 2 });
      ctx.data.sp = sp;
      return {
        icon: 'tree',
        title: '森林里有小精灵迷路了',
        text: `一只小${ctx.nm(sp)}在林子里哭个不停。你花了一下午，终于帮它找到了家。\n一个穿着巡护员制服的大叔一直在旁边看着：「小家伙，有没有兴趣加入我们巡护队？这片森林，需要你这样的人。」`,
        choices: [
          { key: 'join', label: '加入巡护队（结束旅程）', tag: '结局' },
          { key: 'no', label: '「我还有想去的地方。」' },
        ],
      };
    },
    on: {
      join(ctx) {
        ctx.end('ranger');
        return { icon: 'tree', title: '你成为了巡护员', text: '大叔把一枚绿色的徽章别在了你胸前。它不是道馆徽章，但你觉得它一样重要。' };
      },
      no(ctx) {
        ctx.attrUp('charm');
        return { title: '你谢绝了邀请', text: `大叔点点头：「也好。年轻就该到处看看。」他送了你${ctx.give('fullheal', 2)}。` };
      },
    },
  },
  {
    id: 'path_chef',
    type: 'travel',
    group: 'path',
    weight: (ctx) => (ctx.tflag('foodie') ? 6 : 2),
    minCh: 2,
    maxCh: 6,
    run() {
      return {
        icon: 'pan',
        title: '精灵料理大赛开始报名了',
        text: '广场上搭起了一个大舞台：「精灵料理大赛！冠军可以获得本镇老字号餐馆的经营权！」',
        choices: [
          { key: 'join', label: '报名参赛！' },
          { key: 'watch', label: '在台下蹭吃的' },
        ],
      };
    },
    on: {
      join(ctx) {
        const score = ctx.attr('wisdom') + ctx.attr('charm') + (ctx.tflag('foodie') ? 5 : 0) + ctx.ri(0, 6);
        if (score >= 15) {
          return {
            icon: 'trophy',
            title: '料理大赛冠军！',
            text: '你做的{food}让评委们吃得热泪盈眶。老字号餐馆的老板握着你的手：「这家店，就交给你了！」',
            choices: [
              { key: 'open', label: '接手餐馆（结束旅程）', tag: '结局' },
              { key: 'sell', label: '把经营权换成奖金' },
            ],
          };
        }
        ctx.bondAll(3);
        return { icon: 'pan', title: '料理大赛第三名', text: '评委说你的料理「很有家的味道」，但「摆盘太随意」。你和精灵们把剩下的菜全吃光了。' };
      },
      open(ctx) {
        ctx.end('chef');
        return { icon: 'pan', title: '你成了餐馆老板', text: '挂上新招牌的那天，{lead}站在门口当起了招财猫。' };
      },
      sell(ctx) {
        const m = ctx.money(8000);
        return { icon: 'coin', title: `获得了 ${m} 金币的奖金`, text: '老板有点遗憾，但还是爽快地付了钱：「什么时候想开店了，随时回来。」' };
      },
      watch(ctx) {
        ctx.bondAll(3);
        return { title: '在台下吃了个饱', text: '参赛选手的作品最后都分给了观众。{lead}一口气吃了七份。' };
      },
    },
  },
  {
    id: 'path_idol',
    type: 'travel',
    group: 'path',
    weight: (ctx) => Math.max(0.5, ctx.attr('charm') - 4),
    minCh: 2,
    maxCh: 6,
    run() {
      return {
        icon: 'mic',
        title: '星探找上了你',
        text: '一个戴墨镜的人递来一张名片：「我是星光娱乐的经纪人。你和你的精灵很有明星相！要不要来我们公司出道？」',
        choices: [
          { key: 'sign', label: '签约出道（结束旅程）', tag: '结局' },
          { key: 'once', label: '只参加一次演出' },
          { key: 'no', label: '「我是要当冠军的！」' },
        ],
      };
    },
    on: {
      sign(ctx) {
        ctx.end('idol');
        return { icon: 'star', title: '你签下了合约', text: '第二天，你和{lead}的照片就登上了娱乐版头条。' };
      },
      once(ctx) {
        ctx.attrUp('charm');
        const m = ctx.money(2500);
        return { icon: 'mic', title: '一夜爆红', text: `你和精灵们在台上表演了三分钟。台下的欢呼声差点掀翻屋顶。你拿到了 ${m} 金币的演出费。` };
      },
      no: () => ({ title: '你拒绝了星探', text: '经纪人把名片塞进你口袋：「想通了随时打给我。」' }),
    },
  },
  {
    id: 'path_fishing',
    type: 'travel',
    group: 'path',
    weight: (ctx) => (ctx.tflag('fisher') ? 8 : 2),
    minCh: 2,
    maxCh: 7,
    when: (ctx) => ctx.has('rod'),
    run() {
      return {
        icon: 'rod',
        title: '钓鱼大赛',
        text: '湖边挤满了钓鱼佬。「年度钓鱼大赛！钓到最大精灵的人获胜！」',
        choices: [
          { key: 'join', label: '参赛！' },
          { key: 'no', label: '只是路过' },
        ],
      };
    },
    on: {
      join(ctx) {
        const win = ctx.tflag('fisher') ? ctx.chance(0.75) : ctx.chance(0.15 + ctx.attr('luck') * 0.03);
        if (win) {
          return {
            icon: 'trophy',
            title: '钓鱼大赛冠军！',
            text: '你钓上来一只比你还大的精灵，全场的钓鱼佬都站起来鼓掌。组委会的人说：「职业钓鱼联赛，你有没有兴趣？」',
            choices: [
              { key: 'pro', label: '成为职业钓手（结束旅程）', tag: '结局' },
              { key: 'trophy', label: '拿着奖杯继续旅行' },
            ],
          };
        }
        return { title: '空军了', text: '比赛结束的哨声响起时，你的浮漂一动没动。旁边的大爷拍拍你：「年轻人，钓鱼是修心。」' };
      },
      pro(ctx) {
        ctx.end('fisher');
        return { icon: 'rod', title: '你成为了职业钓手', text: '你把奖杯放在了背包最上面。从今天起，你的战场是每一片水域。' };
      },
      trophy(ctx) {
        return { icon: 'trophy', title: '奖杯和奖品', text: `奖杯有点重，但你还是带上了。奖品是${ctx.give('ultraball', 3)}。` };
      },
      no: () => ({ title: '你从钓鱼大赛旁边走过', text: '身后传来一声欢呼，有人钓上了大家伙。' }),
    },
  },
  {
    id: 'path_home',
    type: 'travel',
    group: 'path',
    weight: (ctx) => 1.5 + ctx.run.losses * 1.5,
    minCh: 2,
    maxCh: 7,
    run(ctx) {
      return {
        icon: 'home',
        title: '突然很想家',
        text: `晚上躺在精灵驿站的床上，你突然很想念${ctx.R.home}，想念妈妈做的饭。${ctx.run.losses >= 2 ? '这一路上输了好几次，你开始怀疑自己能不能走到最后。' : ''}`,
        choices: [
          { key: 'home', label: '买一张回家的车票（结束旅程）', tag: '结局' },
          { key: 'call', label: '给妈妈打个电话' },
          { key: 'go', label: '擦擦眼泪，明天继续走' },
        ],
      };
    },
    on: {
      home(ctx) {
        ctx.end('home');
        return { icon: 'train', title: '你坐上了回家的火车', text: '窗外的风景一点点倒退。{lead}趴在你腿上，睡得很香。' };
      },
      call(ctx) {
        ctx.bondAll(3);
        return { icon: 'phone', title: '和妈妈打了电话', text: '妈妈什么都没问，只是说：「家里一切都好。你想回来就回来，想走就继续走。」\n你突然觉得没那么想家了。' };
      },
      go(ctx) {
        ctx.attrUp('courage', 2);
        return { icon: 'dumbbell', title: '你决定继续走下去', text: '第二天早上，你比平时起得更早。勇气+2。' };
      },
    },
  },
  {
    id: 'path_rich',
    type: 'travel',
    group: 'path',
    weight: 4,
    minCh: 3,
    when: (ctx) => ctx.run.money >= 20000,
    run(ctx) {
      return {
        icon: 'chartup',
        title: '有人找你谈生意',
        text: `一个西装革履的人找上门来：「我听说你很有钱。我们公司正在开发新型精灵球，你愿意投资吗？」\n你的存款：${ctx.run.money} 金币。`,
        choices: [
          { key: 'all', label: '全部投进去！' },
          { key: 'no', label: '天上不会掉馅饼' },
        ],
      };
    },
    on: {
      all(ctx) {
        if (ctx.chance(0.4 + ctx.attr('luck') * 0.03 + (ctx.attr('wisdom') >= 8 ? 0.15 : 0))) {
          const m = ctx.run.money * 4;
          ctx.run.money += m;
          return {
            icon: 'coin',
            title: '投资大成功！',
            text: `新型精灵球卖爆了。你的存款变成了 ${ctx.run.money} 金币！西装男毕恭毕敬地说：「董事长，公司需要您。」`,
            choices: [
              { key: 'ceo', label: '去当董事长（结束旅程）', tag: '结局' },
              { key: 'keep', label: '拿着钱继续旅行' },
            ],
          };
        }
        ctx.run.money = 0;
        return { icon: 'chartdown', title: '血本无归', text: '一个星期后，那家公司的办公室人去楼空。你的钱也跟着没了。\n……{lead}默默把它藏起来的一颗树果推到了你面前。' };
      },
      ceo(ctx) {
        ctx.end('rich');
        return { icon: 'chartup', title: '你成为了董事长', text: '你换上了西装。{lead}也戴上了一个小领结。' };
      },
      keep: () => ({ icon: 'coin', title: '有钱也要继续旅行', text: '钱再多，也买不来冠军的头衔。你把钱存进了银行，继续上路。' }),
      no(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你拒绝了投资', text: '后来你在新闻里看到，那是个骗局。' };
      },
    },
  },
  {
    id: 'path_travel',
    type: 'travel',
    group: 'path',
    weight: 1.8,
    minCh: 4,
    maxCh: 7,
    run() {
      return {
        icon: 'boat',
        title: '一张开往远方的船票',
        text: '港口的老水手塞给你一张泛黄的船票：「我年轻时没用上的。目的地是一片谁都没去过的大陆。船明天早上开。」',
        choices: [
          { key: 'board', label: '登船，去更远的地方（结束旅程）', tag: '结局' },
          { key: 'give', label: '把船票送给码头上的流浪画家' },
          { key: 'keep', label: '收好船票，等以后' },
        ],
      };
    },
    on: {
      board(ctx) {
        ctx.end('traveler');
        return { icon: 'boat', title: '你登上了船', text: '汽笛长鸣。你站在甲板上，看着这片土地越来越远。' };
      },
      give(ctx) {
        ctx.attrUp('charm');
        ctx.attrUp('luck');
        return { title: '画家哭着收下了船票', text: '他说他等这个机会等了二十年。临走前，他给你和{lead}画了一张画。' };
      },
      keep: () => ({ title: '你把船票夹进了图鉴', text: '也许有一天，你会用上它的。' }),
    },
  },
  {
    id: 'path_wish',
    type: 'travel',
    group: 'path',
    weight: (ctx) => Math.max(0, ctx.attr('luck') - 6) * 0.9,
    minCh: 4,
    max: 1,
    run(ctx) {
      ctx.data.sp = '123';
      return {
        icon: 'comet',
        title: '流星雨之夜',
        text: `那天夜里下起了流星雨。一颗流星没有消失，而是慢慢落在了你面前的草地上——是传说中千年才苏醒一次的${ctx.nm('123')}！\n它揉了揉眼睛：「你……有什么愿望吗？」`,
        choices: [
          { key: 'wish', label: '许下一个愿望（结束旅程）', tag: '结局' },
          { key: 'fight', label: '「我的愿望是——和你一起冒险！」', tag: '战斗' },
          { key: 'sleep', label: '「没有。你再睡会儿吧。」' },
        ],
      };
    },
    on: {
      wish(ctx) {
        ctx.end('wish');
        return { icon: 'comet', title: '你许下了愿望', text: `${ctx.nm('123')}笑了。星光把整片草地都照亮了。` };
      },
      fight(ctx) {
        ctx.battle(
          { kind: 'legend', tier: 8, canRun: false, canCatch: true, countLoss: false, foe: { name: SPECIES['385'].name, team: [{ sp: '385', lvl: ctx.lvl + 2 }], ai: 'basic' } },
          { win: 'gone', lose: 'gone', caught: 'caught' },
        );
        return { icon: 'star', title: `${SPECIES['385'].name}眨了眨眼`, text: '「嘻嘻，那你得先抓到我才行！」' };
      },
      caught(ctx) {
        return { icon: 'star', title: `收服了${SPECIES['385'].name}！`, text: `星之精灵在精灵球里打了个哈欠，看起来一点也不介意。${ctx.caught && ctx.caught.text ? '\n' + ctx.caught.text : ''}` };
      },
      gone: () => ({ icon: 'comet', title: '星之精灵回到了天上', text: '「玩得很开心！下一个千年见！」它化作一道光，消失在星空里。' }),
      sleep(ctx) {
        ctx.attrUp('luck', 2);
        return { icon: 'zzz', title: '星之精灵又睡着了', text: '它打了个哈欠，蜷在你的帽子里睡着了。天亮的时候，帽子里只剩下一颗闪闪发亮的星砂。\n运气+2。' };
      },
    },
  },
];
