// 旅途中的随机事件：道具、训练家、城镇、日常、羁绊、特训
import { SPECIES } from '../species.js';
import { ITEMS } from '../items.js';
import { TYPES } from '../types.js';
import { TRAINERS } from '../trainers.js';
import { randomItem, shopChoices, shopOn, pickTrainer, setupTrainerBattle, wildChoices, wildOn } from './common.js';

const T = (t) => TYPES[t].name;

export const TRAVEL = [
  // ═════════════ 道具 ═════════════
  {
    id: 'item_ground',
    type: 'travel',
    repeat: true,
    group: 'item',
    weight: (ctx) => (ctx.tflag('finder') ? 12 : 7),
    run(ctx) {
      const it = randomItem(ctx);
      const got = ctx.give(it);
      const [title, text] = ctx.pick([
        [`路边捡到了${ITEMS[it].name}`, `路边的草丛里有个亮晶晶的东西。你扒开一看，是${got}！`],
        [`${ITEMS[it].name}从天而降`, `一只飞过的鸟精灵掉下了什么东西，正好砸在你头上——是${got}。`],
        [`{lead}找到了${ITEMS[it].name}`, `{lead}突然在一块石头旁边刨了起来，刨出了${got}。它得意地看着你。`],
        [`被遗忘的${ITEMS[it].name}`, `长椅底下有一个被人遗忘的背包，里面只剩下${got}。`],
        [`树洞里藏着${ITEMS[it].name}`, `你把手伸进树洞摸了摸，摸出了${got}。不知道是谁藏在这里的。`],
      ]);
      return { icon: ITEMS[it].icon, title, text };
    },
  },
  {
    id: 'item_tree',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'item',
    weight: 5,
    when: (ctx) => ctx.seg.habitats.some((h) => h === 'forest' || h === 'grass'),
    run() {
      return {
        icon: 'tree',
        title: '一棵结满果子的大树',
        text: '路边有一棵很大的树，树上好像结了不少东西。',
        choices: [
          { key: 'shake', label: '用力摇一摇' },
          { key: 'climb', label: '爬上去看看' },
          { key: 'pass', label: '算了，赶路要紧' },
        ],
      };
    },
    on: {
      shake(ctx) {
        if (ctx.chance(0.45)) {
          const sp = ctx.wild({ habitat: ['forest'] });
          ctx.data.sp = sp;
          ctx.data.shiny = ctx.shinyRoll();
          ctx.vars.w = ctx.nm(sp);
          return { title: '树上掉下来一只{w}！', text: '你一摇，掉下来的不是果子，是一只气呼呼的{w}！', choices: wildChoices(ctx) };
        }
        const n = ctx.ri(2, 3);
        return { icon: 'berry', title: '掉下来一堆橙橙果', text: `「扑通扑通」，掉了一地果子。你捡到了${ctx.give('berry', n)}。` };
      },
      climb(ctx) {
        if (ctx.attr('courage') >= 5 || ctx.chance(0.5)) {
          return { icon: 'gift', title: '树顶上有个鸟窝', text: `树顶的鸟窝里塞满了鸟精灵收集的宝贝。你挑了一个：${ctx.give(randomItem(ctx))}。` };
        }
        ctx.attrUp('courage');
        return { title: '你从树上摔了下来', text: '爬到一半，你脚下一滑摔了个屁股墩。{lead}在旁边笑得打滚。' };
      },
      pass: () => ({ title: '你没理会那棵树', text: '树上好像有什么东西在看着你离开。' }),
      ...wildOn,
    },
  },
  {
    id: 'item_hidden',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'item',
    weight: (ctx) => Math.max(1, ctx.attr('wisdom') - 3),
    run(ctx) {
      const it = randomItem(ctx);
      if (ctx.attr('wisdom') >= 6 || ctx.chance(0.4)) {
        return { icon: 'eye', title: '图鉴的探测器响了', text: `图鉴「嘀嘀嘀」地响个不停。你顺着信号找到了一块松动的地砖，下面藏着${ctx.give(it)}。` };
      }
      return { icon: 'eye', title: '探测器好像坏了', text: '图鉴的探测器一直在响，但你翻遍了附近也什么都没找到。' };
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
      const it = randomItem(ctx);
      const [who, line] = ctx.pick([
        ['路过的阿姨', '「小朋友一个人出门在外，拿着吧。」'],
        ['摆摊的大叔', '「你的精灵真精神！这个送你！」'],
        ['一个戴眼镜的研究员', '「帮我个忙，用一下这个，回头告诉我效果。」'],
        ['一位老奶奶', '「我孙子也在外面旅行呢……你们都要好好的。」'],
        ['一个小女孩', '「这个给{lead}！」'],
      ]);
      return { icon: 'gift', title: `${who}送了你东西`, text: `${who}拦住了你。${line}\n你得到了${ctx.give(it)}。` };
    },
  },
  {
    id: 'item_vending',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'item',
    weight: 4,
    when: (ctx) => ctx.seg.habitats.includes('city') || ctx.tier >= 2,
    run(ctx) {
      return {
        icon: 'cup',
        title: '路边的自动贩卖机',
        text: '一台自动贩卖机孤零零地立在路边，上面写着「精灵专用饮料 200 金币」。',
        choices: [
          { key: 'buy', label: '买一瓶（200金币）', disabled: ctx.run.money < 200 },
          { key: 'kick', label: '踢它一脚试试' },
          { key: 'pass', label: '不渴，走了' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-200);
        ctx.bondAll(3);
        if (ctx.chance(0.15 + ctx.attr('luck') * 0.02)) {
          return { icon: 'ticket', title: '中奖了！再来一瓶！', text: '贩卖机「叮叮叮」地响了起来，一口气掉出了三瓶饮料。大家喝得很开心。' };
        }
        return { title: '和精灵们分了一瓶饮料', text: '冰冰凉凉的饮料，一人一口。{lead}喝完打了个响亮的嗝。' };
      },
      kick(ctx) {
        if (ctx.chance(0.2 + ctx.attr('luck') * 0.02)) {
          return { icon: 'cup', title: '踢出了一瓶饮料', text: `「哐当」一声，掉出来一瓶饮料，还有${ctx.give('berry')}。你环顾四周，确定没人看见。` };
        }
        ctx.attrUp('courage');
        return { title: '脚好疼', text: '贩卖机纹丝不动。你抱着脚在原地跳了半天，{lead}别过脸去假装不认识你。' };
      },
      pass: () => ({ title: '你从贩卖机前走过', text: '贩卖机的灯闪了闪，好像有点失落。' }),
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
        title: '捡到了一个钱包',
        text: `路边掉着一个鼓鼓的钱包，里面有 ${ctx.data.amt} 金币和一张训练家卡。`,
        choices: [
          { key: 'return', label: '照着卡上的地址送回去' },
          { key: 'keep', label: '……就当是捡到的' },
        ],
      };
    },
    on: {
      return(ctx) {
        ctx.attrUp('charm');
        const gift = ctx.give(ctx.tier >= 3 ? 'ultraball' : 'greatball', 2);
        return { icon: 'smile', title: '把钱包还给了失主', text: `失主是个粗心的大哥哥，感动得差点哭出来，非要塞给你${gift}。` };
      },
      keep(ctx) {
        ctx.money(ctx.data.amt);
        ctx.attrUp('charm', -1);
        return { title: `多了 ${ctx.data.amt} 金币`, text: '你把钱包揣进了兜里。{lead}一路上都没怎么理你。' };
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
      return {
        icon: 'mask',
        title: '神秘商人的「神奇糖果」',
        text: `一个裹着斗篷的人凑过来：「小朋友，要不要神奇糖果？吃了马上变强！只要 3000 金币！」${sees ? '\n你注意到他的糖纸上印着「水果硬糖」四个小字。' : ''}`,
        choices: [
          { key: 'buy', label: '买一颗（3000金币）', disabled: ctx.run.money < 3000 },
          { key: 'expose', label: '揭穿他', hidden: !sees },
          { key: 'no', label: '不了谢谢' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-3000);
        if (ctx.chance(0.3)) return { icon: 'candy', title: '居然是真的！', text: `你半信半疑地拆开包装——真的是${ctx.give('candy')}！商人早就不见了。` };
        return { icon: 'smile', title: '是普通的水果硬糖', text: '你剥开糖纸，舔了一口。……草莓味的。商人早就跑没影了。' };
      },
      expose(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '你揭穿了骗子', text: `你大声念出了糖纸上的字。周围的人哄笑起来，骗子狼狈地逃走了，慌乱中掉下了${ctx.give('nugget')}。` };
      },
      no: () => ({ title: '你拒绝了神秘商人', text: '「不识货！」他嘟囔着走开了。' }),
    },
  },
  {
    id: 'item_lottery',
    type: 'travel',
    group: 'item',
    weight: 3,
    repeat: true,
    max: 2,
    run(ctx) {
      return {
        icon: 'ticket',
        title: '街边的抽奖摊',
        text: '「来来来！抽一次 500 金币！一等奖是传说中的大师球！」',
        choices: [
          { key: 'draw', label: '抽一次（500金币）', disabled: ctx.run.money < 500 },
          { key: 'no', label: '肯定有猫腻，不抽' },
        ],
      };
    },
    on: {
      draw(ctx) {
        ctx.money(-500);
        const r = ctx.rand() * 100 - (ctx.attr('luck') - 5) * 2;
        if (r < 1.2) return { icon: 'ball', title: '一等奖！！！', text: `摊主的脸都绿了。你拿到了${ctx.give('masterball')}！周围的人都在鼓掌。` };
        if (r < 8) return { icon: 'ball', title: '二等奖！', text: `你抽到了${ctx.give('nugget')}！` };
        if (r < 25) return { icon: 'ball', title: '三等奖', text: `你抽到了${ctx.give('ultraball')}。` };
        if (r < 55) return { icon: 'ticket', title: '安慰奖', text: `你抽到了${ctx.give('potion')}。` };
        return { icon: 'ticket', title: '谢谢惠顾', text: '纸条上写着「谢谢惠顾」四个大字。摊主笑得很开心。' };
      },
      no: () => ({ title: '你没有抽奖', text: '后面那个人抽了十次，什么都没中。你松了口气。' }),
    },
  },
  {
    id: 'item_gamble',
    type: 'travel',
    group: 'item',
    weight: (ctx) => (ctx.tflag('gambler') ? 10 : 1),
    repeat: true,
    max: 3,
    when: (ctx) => ctx.run.money >= 500,
    run(ctx) {
      ctx.data.bet = Math.min(ctx.run.money, 1000 + ctx.tier * 500);
      return {
        icon: 'coin',
        title: '赌一把？',
        text: `一个叼着牙签的大叔晃了晃手里的硬币：「猜正反，猜对了翻倍，猜错了归我。押 ${ctx.data.bet} 金币，敢不敢？」`,
        choices: [
          { key: 'head', label: '押正面' },
          { key: 'tail', label: '押反面' },
          { key: 'no', label: '不赌' },
        ],
      };
    },
    on: {
      head: (ctx) => coin(ctx),
      tail: (ctx) => coin(ctx),
      no: () => ({ title: '你没有赌', text: '大叔耸了耸肩，把硬币抛向下一个路人。' }),
    },
  },
  {
    id: 'item_fossil',
    type: 'travel',
    group: 'item',
    weight: (ctx) => (ctx.tflag('explorer') ? 6 : 2.5),
    when: (ctx) => !ctx.has('fossil') && !ctx.flag('fossilDone') && ctx.seg.habitats.some((h) => ['cave', 'ruins', 'mountain', 'sea'].includes(h)),
    run(ctx) {
      ctx.give('fossil');
      return { icon: 'shell', title: '挖到了一块化石', text: '你被一块石头绊了一下。低头一看，石头上印着一个贝壳一样的花纹——是化石！\n听说有些城市的博物馆能让化石复活。' };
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
      const forced = ctx.chance(0.7);
      if (forced) {
        const name = setupTrainerBattle(ctx, tr, { name: nm });
        return {
          kind: 'trainer',
          icon: 'eye',
          title: ctx.pick([`和${name}对上了眼`, `${name}拦住了你`, `被${name}发现了`]),
          text: ctx.pick(['视线对上的那一刻，对战就开始了。', '「站住！训练家的眼神交汇了，就必须对战！」', '你想假装没看见，但对方已经冲过来了。']),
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
        ],
      };
    },
    on: {
      accept(ctx) {
        const tr = TRAINERS.find((t) => t.cls === ctx.data.tcls) || pickTrainer(ctx);
        setupTrainerBattle(ctx, tr, { name: ctx.data.tnm });
        return { kind: 'trainer', title: '对战开始！', text: '{lead}跳到了你面前。' };
      },
      decline(ctx) {
        return { kind: 'trainer', title: '你婉拒了对战', text: `${ctx.data.tcls} ${ctx.data.tnm}有点失望：「好吧……下次一定哦！」` };
      },
      win(ctx) {
        const p = ctx.battle_ ? ctx.battle_.spec.prize : 0;
        return { kind: 'trainer', icon: 'coin', title: `打败了${ctx.data.tname}`, text: `「${ctx.battle_?.spec.foe.winLine || '输了……'}」\n你获得了 ${p} 金币。` };
      },
      lose(ctx) {
        return { kind: 'trainer', icon: 'sparkle', title: `输给了${ctx.data.tname}`, text: `「${ctx.battle_?.spec.foe.loseLine || '哈哈！'}」\n你带着精灵们去了精灵驿站。${ctx.lostMoney ? `付给对方 ${ctx.lostMoney} 金币。` : ''}` };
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
      const sp = ctx.wild({ rarityMax: 1 });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        kind: 'trainer',
        icon: 'cap',
        title: '一个小朋友想和你对战',
        text: '一个比你还小的孩子抱着一只{w}跑过来：「大哥哥/大姐姐！我第一次对战，可以跟我打一场吗？」',
        choices: [
          { key: 'soft', label: '陪他玩玩，悄悄放水' },
          { key: 'real', label: '认真对待每一个对手', tag: '战斗' },
        ],
      };
    },
    on: {
      soft(ctx) {
        ctx.attrUp('charm');
        return { icon: 'smile', title: '小朋友赢了第一场对战', text: '{lead}演技一流，倒下的时候还翻了个白眼。小朋友高兴得跳了起来：「我赢了！我以后也要成为冠军！」' };
      },
      real(ctx) {
        ctx.battle({ kind: 'trainer', prize: 100, countLoss: false, foe: { name: '小朋友', team: [{ sp: ctx.data.sp, lvl: Math.max(3, ctx.lvl - 6) }], ai: 'random', intro: '我会加油的！', winLine: '呜……我还会再来的！', loseLine: '我、我赢了？！' } });
        return { kind: 'trainer', title: '认真的对战', text: '你认真地鞠了一躬：「请多指教。」' };
      },
      win(ctx) {
        ctx.attrUp('courage');
        return { title: '小朋友哭着跑了', text: '……然后又跑回来，认真地对你说：「谢谢你认真跟我打！我会变强的！」' };
      },
      lose: () => ({ title: '居然输给了小朋友', text: '你看着自己的精灵们，又看了看那个手舞足蹈的小孩，陷入了沉思。' }),
    },
  },
  {
    id: 'trainer_elite',
    type: 'travel',
    group: 'trainer',
    weight: 5,
    minCh: 4,
    repeat: true,
    max: 2,
    run(ctx) {
      ctx.data.types = ctx.shuffle(['dragon', 'steel', 'psychic', 'dark', 'fire', 'water', 'ghost', 'fighting']).slice(0, 3);
      return {
        kind: 'trainer',
        icon: 'medal',
        title: `精英训练家拦住了你`,
        text: '「能走到这里，你应该有两下子。让我看看你的实力吧。」\n对方的精灵看起来训练有素。',
        choices: [
          { key: 'go', label: '接受挑战', tag: '战斗' },
          { key: 'no', label: '今天状态不好，下次吧' },
        ],
      };
    },
    on: {
      go(ctx) {
        const base = TRAINERS.find((t) => t.cls === '精英训练家');
        setupTrainerBattle(ctx, { ...base, types: ctx.data.types }, { size: 3, lvlOffset: 1 });
        return { kind: 'trainer', title: '和精英训练家对战', text: '对方打了个响指，精灵就站到了场地中央。' };
      },
      no(ctx) {
        return { kind: 'trainer', title: '你婉拒了挑战', text: '精英训练家点点头：「明智的选择。」' };
      },
      win(ctx) {
        ctx.train(1);
        const g = ctx.give('candy');
        return { kind: 'trainer', icon: 'medal', title: '战胜了精英训练家', text: `「……你会成为冠军的。我有预感。」\n对方送给你${g}。和强者的战斗让全队都成长了。` };
      },
      lose: () => ({ kind: 'trainer', title: '输给了精英训练家', text: '「你还差得远。」对方转身离开了。你暗暗记住了他的背影。' }),
    },
  },

  // ═════════════ 城镇 ═════════════
  {
    id: 'town_center',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'town',
    weight: 6,
    run(ctx) {
      const g = ctx.R.gyms[Math.min(7, ctx.tier)];
      const rumor = ctx.tier < 8
        ? ctx.pick([
          `听说前面${g.town}的馆主${g.name}擅长${T(g.type)}属性，最好提前准备克制它的精灵。`,
          `一个训练家抱怨：「${g.name}的精灵太强了，我已经输了五次了！」看来是${T(g.type)}属性的。`,
          `驿站的护士小姐说：「去${g.town}的话，记得多带点伤药哦。」`,
        ])
        : '听说冠军之路的尽头，就是联盟。';
      ctx.bondAll(2);
      return {
        icon: 'cross',
        title: '在精灵驿站休息了一晚',
        text: `护士小姐把精灵们照顾得很好。大厅里的训练家们在聊天：\n${rumor}`,
      };
    },
  },
  {
    id: 'town_shop',
    type: 'travel',
    repeat: true,
    max: 3,
    group: 'town',
    weight: 7,
    run(ctx) {
      return { icon: 'bag', title: ctx.pick(['路过一家精灵商店', '镇上的友好商店', '商店在打折']), text: `「欢迎光临！」\n你的钱包里有 ${ctx.run.money} 金币。`, choices: shopChoices(ctx) };
    },
    on: shopOn,
  },
  {
    id: 'town_festival',
    type: 'travel',
    group: 'town',
    weight: 4,
    run(ctx) {
      return {
        icon: 'lantern',
        title: '赶上了{festival}',
        text: '镇上正在举办{festival}，街上全是小吃摊和游戏摊，到处都是笑声。',
        choices: [
          { key: 'eat', label: '吃遍整条街' },
          { key: 'game', label: '去玩捞鱼游戏' },
          { key: 'dance', label: '和精灵们一起跳舞' },
        ],
      };
    },
    on: {
      eat(ctx) {
        ctx.money(-300);
        ctx.bondAll(4);
        return { icon: 'bowl', title: '吃到撑', text: '你和精灵们从街头吃到街尾。{food}、烤串、棉花糖……{lead}的肚子圆得像个球。' };
      },
      game(ctx) {
        if (ctx.chance(0.4 + ctx.attr('luck') * 0.03)) return { icon: 'rod', title: '捞鱼高手', text: `你一口气捞了八条！摊主咬着牙送了你${ctx.give(randomItem(ctx))}。` };
        return { title: '纸网破了', text: '纸网一碰水就破了。摊主笑眯眯地递给你第二张：「再来一次？只要一百块哦。」' };
      },
      dance(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(3);
        return { icon: 'mic', title: '跳了一整晚的舞', text: '你拉着精灵们跳进了跳舞的人群。{lead}跳得比谁都起劲，引来一片掌声。' };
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
          text: '博物馆的研究员看到你的化石，眼睛都亮了：「这是远古精灵的化石！我们的新机器可以让它复活！」',
          choices: [
            { key: 'revive', label: '让它复活！' },
            { key: 'donate', label: '捐给博物馆' },
          ],
        };
      }
      ctx.attrUp('wisdom');
      return { icon: 'pillar', title: '参观了博物馆', text: `博物馆里陈列着关于${ctx.R.legend.title}的古老壁画。你看了很久，觉得自己好像懂了点什么。` };
    },
    on: {
      revive(ctx) {
        ctx.take('fossil');
        ctx.set('fossilDone');
        const r = ctx.addMon('087', { origin: 'fossil', bond: 40 });
        return { icon: 'shell', title: '远古精灵复活了！', text: `机器轰鸣了整整一个小时。舱门打开，一只${ctx.nm('087')}迷迷糊糊地爬了出来，好奇地打量着这个世界。${r.text ? '\n' + r.text : ''}` };
      },
      donate(ctx) {
        ctx.take('fossil');
        ctx.set('fossilDone');
        ctx.attrUp('wisdom');
        return { icon: 'pillar', title: '你把化石捐给了博物馆', text: `馆长亲自给你颁发了感谢状，还送了你${ctx.give('ultraball', 2)}。化石旁边的展牌上写着你的名字。` };
      },
    },
  },
  {
    id: 'town_photo',
    type: 'travel',
    group: 'town',
    weight: 3,
    run(ctx) {
      ctx.attrUp('charm');
      ctx.bondAll(2);
      return {
        icon: 'camera',
        title: ctx.pick(['在照相馆拍了一张合影', '和伙伴们拍了全家福']),
        text: `摄影师喊「茄子——」的时候，${ctx.alive.length > 1 ? '大家挤成一团，' : ''}{lead}正好打了个喷嚏。\n这张照片后来一直放在你的背包最里层。`,
      };
    },
  },
  {
    id: 'town_bike',
    type: 'travel',
    group: 'town',
    weight: 3,
    when: (ctx) => !ctx.has('bike'),
    run(ctx) {
      return {
        icon: 'bike',
        title: '自行车店',
        text: '橱窗里摆着一辆崭新的自行车，标价 8000 金币。老板说：「参加我们的抽奖，也有机会免费拿走哦！」',
        choices: [
          { key: 'buy', label: '买下来（8000金币）', disabled: ctx.run.money < 8000 },
          { key: 'draw', label: '抽奖试试' },
          { key: 'no', label: '走路也挺好' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-8000);
        ctx.give('bike');
        return { icon: 'bike', title: '买了一辆自行车！', text: '你骑上自行车，风从耳边呼啸而过。{lead}蹲在车筐里，耳朵被吹得往后飞。' };
      },
      draw(ctx) {
        if (ctx.chance(0.15 + ctx.attr('luck') * 0.02)) {
          ctx.give('bike');
          return { icon: 'sparkle', title: '抽中了自行车！', text: '老板的笑容僵在了脸上。你推着新自行车走出了店门。' };
        }
        return { title: '没抽中', text: '老板递给你一张贴纸作为安慰奖。贴纸上画着一辆自行车。' };
      },
      no: () => ({ title: '你离开了自行车店', text: '走路也挺好，能看到更多风景。' }),
    },
  },
  {
    id: 'town_library',
    type: 'travel',
    group: 'town',
    weight: 3,
    run(ctx) {
      ctx.attrUp('wisdom');
      return {
        icon: 'book',
        title: '在图书馆待了一下午',
        text: ctx.pick([
          `你在图书馆找到一本《${ctx.R.name}传说考》，里面提到了${ctx.R.legend.place}和${ctx.R.legend.title}。`,
          '你读完了一本《属性相克一百问》。原来冰系招式打龙那么疼！',
          '你在图书馆睡着了，口水差点滴到书上。不过梦里好像学到了点什么。',
        ]),
      };
    },
  },
  {
    id: 'town_food',
    type: 'travel',
    group: 'town',
    repeat: true,
    max: 2,
    weight: (ctx) => (ctx.tflag('foodie') ? 9 : 3),
    run(ctx) {
      ctx.money(-200);
      ctx.bondAll(3);
      return {
        icon: 'bowl',
        title: ctx.pick(['吃到了当地特产', '路边小店的招牌菜', '排了一小时队的网红店']),
        text: ctx.pick([
          '你点了一份{food}。第一口下去，你差点感动得哭出来。{lead}吃得满脸都是。',
          '小店的老板娘看你们饿得可怜，多给了一大份{food}。',
          '{food}好吃到你连吃了三份。结账的时候你的表情和{lead}一样僵硬。',
        ]),
      };
    },
  },
  {
    id: 'town_tv',
    type: 'travel',
    group: 'town',
    weight: 2,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'camera',
        title: '电视台在街头采访',
        text: '一个扛着摄像机的记者把话筒塞到你面前：「请问作为新人训练家，你的梦想是什么？」',
        choices: [
          { key: 'champ', label: '「我要成为冠军！」' },
          { key: 'friends', label: '「和伙伴们一起，看遍这个世界。」' },
          { key: 'run', label: '捂着脸逃走' },
        ],
      };
    },
    on: {
      champ(ctx) {
        ctx.attrUp('courage');
        return { title: '上了晚间新闻', text: '当天晚上，你在精灵驿站的电视上看到了自己。妈妈打来电话：「你喊得太大声了，邻居都听到了。」' };
      },
      friends(ctx) {
        ctx.attrUp('charm');
        ctx.bondAll(3);
        return { title: '你的回答被做成了宣传片', text: '记者感动得放下了话筒。{lead}在镜头前骄傲地挺起了胸。' };
      },
      run: () => ({ title: '你逃走了', text: '后来那段视频在网上火了，标题是「新人训练家社恐现场」。' }),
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
      if (ctx.chance(0.5)) {
        return { icon: 'compass', title: '迷路了，发现了秘密基地', text: `你在${ctx.seg.place}绕了三圈，误打误撞走进了一个隐秘的山洞。洞里有人留下了${ctx.give(randomItem(ctx))}和一张字条：「祝你好运。」` };
      }
      const sp = ctx.wild();
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return { icon: 'compass', title: '迷路了，遇到了{w}', text: '「这里刚才是不是来过？」你第四次经过同一棵树的时候，一只{w}从树后探出了头。', choices: wildChoices(ctx) };
    },
    on: wildOn,
  },
  {
    id: 'life_rain',
    type: 'travel',
    group: 'life',
    weight: 4,
    run(ctx) {
      ctx.bondAll(4);
      const water = ctx.alive.find((m) => SPECIES[m.sp].types.includes('water'));
      const fire = ctx.alive.find((m) => SPECIES[m.sp].types.includes('fire'));
      let extra = '';
      if (water) extra += `只有${ctx.mn(water)}高兴地冲进雨里打滚。`;
      if (fire) extra += `${ctx.mn(fire)}缩在你怀里，尾巴上的火苗一跳一跳的，你的衣服很快就干了。`;
      return { icon: 'rain', title: '突然下起了大雨', text: `你和精灵们躲在一棵大树下，听雨声噼里啪啦。${extra}\n雨停的时候，天上挂着一道彩虹。` };
    },
  },
  {
    id: 'life_mom',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'life',
    weight: 4,
    run(ctx) {
      return {
        icon: 'phone',
        title: '妈妈打来了电话',
        text: '「{player}，吃饭了没？衣服带够了吗？钱够不够花？」',
        choices: [
          { key: 'talk', label: '聊了一个小时' },
          { key: 'money', label: '「妈，其实我有点缺钱……」' },
          { key: 'busy', label: '「在忙！先挂了！」' },
        ],
      };
    },
    on: {
      talk(ctx) {
        ctx.bondAll(2);
        return { icon: 'home', title: '和妈妈聊了很久', text: `你说了一路上的事，妈妈在电话那头笑个不停。挂电话前她说：「家里的饭随时给你留着。」` };
      },
      money(ctx) {
        const m = ctx.money(1000 + ctx.tier * 500);
        return { icon: 'coin', title: `妈妈转来了 ${m} 金币`, text: '「省着点花！」\n过了一会儿，又转来一条语音：「……不够再跟妈妈说。」' };
      },
      busy: () => ({ title: '你挂了电话', text: '挂掉电话之后，你看着屏幕发了一会儿呆。' }),
    },
  },
  {
    id: 'life_hat',
    type: 'travel',
    group: 'life',
    weight: 3,
    run(ctx) {
      const flyer = ctx.alive.find((m) => SPECIES[m.sp].types.includes('flying'));
      if (flyer) {
        ctx.bond(flyer, 8);
        return { icon: 'cap', title: `${SPECIES[flyer.sp].name}帮你追回了帽子`, text: `一阵大风把你的帽子吹上了天。${ctx.mn(flyer)}「嗖」地飞了出去，叼着帽子回来了，还顺便叼回了${ctx.give(randomItem(ctx))}。` };
      }
      ctx.attrUp('courage');
      return { icon: 'cap', title: '帽子被风吹走了', text: '你追着帽子跑了两公里，最后在一只野生精灵的窝里找到了它。帽子上多了几根羽毛，还挺好看的。' };
    },
  },
  {
    id: 'life_mushroom',
    type: 'travel',
    group: 'life',
    weight: (ctx) => (ctx.tflag('foodie') ? 6 : 2),
    run() {
      return {
        icon: 'mushroom',
        title: '路边长着一丛漂亮的蘑菇',
        text: '红色的伞盖上有白色的斑点，看起来非常……好吃？',
        choices: [
          { key: 'eat', label: '尝一口' },
          { key: 'no', label: '越漂亮的蘑菇越危险' },
        ],
      };
    },
    on: {
      eat(ctx) {
        if (ctx.chance(0.3)) return { icon: 'smile', title: '意外地好吃', text: '居然是可以吃的蘑菇！你和精灵们美美地吃了一顿。' };
        ctx.attrUp('wisdom', -1);
        ctx.attrUp('courage', 1);
        return { icon: 'swirl', title: '你看见了小人在跳舞', text: '吃完以后，你看见一群小人围着你跳舞，还看见{lead}在说人话。你在原地躺了一下午。\n……智慧-1，勇气+1。' };
      },
      no(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你忍住了', text: '后来村口卖草药的老婆婆听你描述完，摇了摇头：「那种我见过，吃了会看见小人跳舞的。」\n还好没吃。' };
      },
    },
  },
  {
    id: 'life_campfire',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: 5,
    run(ctx) {
      ctx.bondAll(6);
      const m = ctx.member() || ctx.lead();
      return {
        icon: 'flame',
        title: ctx.pick(['篝火边的夜晚', '在野外露营', '星空下的营火']),
        text: ctx.pick([
          `你们在${ctx.seg.place}扎了营。篝火噼啪作响，${ctx.mn(m)}靠在你身边睡着了。你看着火光，想起了出发那天的事。`,
          `你烤了几颗橙橙果，分给大家。${ctx.mn(m)}烫得直吐舌头，还是吃了个精光。`,
          '夜里有点冷，精灵们一只接一只地挤进了你的睡袋。最后你被挤到了睡袋外面。',
        ]),
      };
    },
  },
  {
    id: 'life_stars',
    type: 'travel',
    group: 'life',
    weight: 3,
    run(ctx) {
      ctx.attrUp('luck');
      return { icon: 'stars', title: '躺在草地上看星星', text: '这里的夜空干净得能看见银河。一颗流星划过的时候，你偷偷许了个愿。\n运气+1。' };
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
      if (sees) {
        ctx.attrUp('wisdom');
        return { icon: 'eye', title: '你识破了碰瓷的', text: '一个人在你面前「哎哟」一声倒在地上：「你的精灵撞到我了！赔钱！」\n你淡定地指了指路边的摄像头。他爬起来就跑，比你的精灵还快。' };
      }
      const m = ctx.money(-Math.min(ctx.run.money, 500 + ctx.tier * 200));
      return { icon: 'angry', title: `被碰瓷了，赔了 ${m} 金币`, text: '一个人在你面前「哎哟」一声倒在地上：「你的精灵撞到我了！」\n你稀里糊涂地赔了钱。走出老远，{lead}才委屈地叫了一声——它根本没碰到那个人。' };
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
        title: '提着大包小包的老奶奶',
        text: '一位老奶奶提着两大袋东西，走几步就要歇一歇。',
        choices: [
          { key: 'help', label: '帮她提回家' },
          { key: 'no', label: '还要赶路' },
        ],
      };
    },
    on: {
      help(ctx) {
        ctx.attrUp('charm');
        const g = ctx.give(ctx.tier >= 3 ? 'superpotion' : 'potion', 2);
        return { icon: 'smile', title: '老奶奶请你吃了饭', text: `老奶奶家在山坡上，你提着东西爬了半个小时。她做了一桌子菜，临走还塞给你${g}：「我年轻的时候也是训练家呢。」` };
      },
      no: () => ({ title: '你从老奶奶身边走过', text: '走了一段路，你回头看了一眼。一个路过的小孩正在帮她提袋子。' }),
    },
  },
  {
    id: 'life_sick',
    type: 'travel',
    group: 'bond',
    weight: 3,
    when: (ctx) => ctx.alive.length >= 1,
    run(ctx) {
      const m = ctx.member() || ctx.lead();
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'cross',
        title: '{m}生病了',
        text: '早上起来，{m}一直蔫蔫的，鼻子烫烫的，饭也不吃。',
        choices: [
          { key: 'stay', label: '守着它一整夜' },
          { key: 'buy', label: '去镇上买药（800金币）', disabled: ctx.run.money < 800 },
        ],
      };
    },
    on: {
      stay(ctx) {
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        ctx.bond(m, 15);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'heart', title: '{m}好起来了', text: '你一整夜没合眼，一会儿换冷毛巾，一会儿喂水。天亮的时候，{m}舔了舔你的手。它的眼神不一样了。' };
      },
      buy(ctx) {
        ctx.money(-800);
        const m = ctx.run.party.find((x) => x.uid === ctx.data.uid);
        ctx.bond(m, 6);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'potion', title: '{m}吃了药，很快就好了', text: '药很苦，{m}皱着脸吞了下去。第二天就又活蹦乱跳了。' };
      },
    },
  },
  {
    id: 'life_diary',
    type: 'travel',
    group: 'life',
    weight: 2,
    minCh: 3,
    run(ctx) {
      const s = ctx.run.stats;
      return {
        icon: 'pen',
        title: '写了一篇旅行日记',
        text: `「今天是出发后的第${30 + ctx.tier * 17 + ctx.ri(0, 9)}天。我们已经拿到了${ctx.tier}枚徽章，赢了${s.wins}场对战，认识了${s.caught}个新伙伴。\n${ctx.pick(['{lead}今天又偷吃了我的饭团。', '有时候会想家，但看到大家就不想了。', '我好像比出发的时候勇敢了一点点。', '明天也要加油。'])}」`,
      };
    },
  },
  {
    id: 'life_influencer',
    type: 'travel',
    group: 'life',
    weight: 2,
    minCh: 1,
    run(ctx) {
      ctx.data.uid = ctx.lead()?.uid;
      return {
        icon: 'camera',
        title: '网红想拍你的精灵',
        text: '一个举着自拍杆的人尖叫着跑过来：「天哪！你的{lead}好可爱！可以给我的直播间打个招呼吗？」',
        choices: [
          { key: 'yes', label: '让{lead}营业一下' },
          { key: 'no', label: '我们不拍照' },
        ],
      };
    },
    on: {
      yes(ctx) {
        ctx.attrUp('charm');
        const m = ctx.money(800);
        return { icon: 'star', title: '{lead}火了', text: `{lead}对着镜头歪了歪头，直播间瞬间刷屏。网红硬塞给你 ${m} 金币的「出场费」。` };
      },
      no: () => ({ title: '你拒绝了拍照', text: '网红失望地走了。{lead}看起来有点遗憾。' }),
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
      const leg = ctx.run.party.find((m) => m.origin === 'legacy');
      if (leg) {
        ctx.bond(leg, 15);
        return { icon: 'bubble', title: '梦见了另一个世界的自己', text: `梦里，你站在冠军之座上，身边是长大了的${ctx.mn(leg)}。醒来的时候，它正趴在你胸口，睡得很香。` };
      }
      return { icon: 'bubble', title: '一个很长的梦', text: '你梦见自己曾经走过这条路，在某个地方成为了冠军。醒来以后，那种感觉一直没有消失。' };
    },
  },
  {
    id: 'life_bridge',
    type: 'travel',
    group: 'life',
    weight: 3,
    run(ctx) {
      const water = ctx.alive.find((m) => SPECIES[m.sp].types.includes('water'));
      const fly = ctx.alive.find((m) => SPECIES[m.sp].types.includes('flying') && SPECIES[m.sp].stats.reduce((a, b) => a + b) >= 400);
      return {
        icon: 'compass',
        title: '前面的桥断了',
        text: '暴雨冲垮了木桥，河水哗哗地流。绕路要多走一整天。',
        choices: [
          water ? { key: 'swim', label: `让${ctx.mn(water)}驮你游过去` } : null,
          fly ? { key: 'fly', label: `让${ctx.mn(fly)}带你飞过去` } : null,
          { key: 'around', label: '老老实实绕路' },
          { key: 'jump', label: '助跑，跳过去！' },
        ],
      };
    },
    on: {
      swim(ctx) {
        ctx.bondAll(3);
        return { icon: 'wave', title: '游过了河', text: '你趴在精灵背上，河水打湿了衣服。上岸以后，大家一起晒了一下午太阳。' };
      },
      fly(ctx) {
        ctx.bondAll(3);
        return { icon: 'feather', title: '飞过了河', text: '风从耳边呼啸而过。你第一次从天上看到了这片土地的样子。' };
      },
      around(ctx) {
        const sp = ctx.wild();
        ctx.data.sp = sp;
        ctx.data.shiny = ctx.shinyRoll();
        ctx.vars.w = ctx.nm(sp);
        return { title: '绕路时遇到了{w}', text: '绕路虽然远，但风景很好。走到一半，一只{w}从路边跳了出来。', choices: wildChoices(ctx) };
      },
      jump(ctx) {
        if (ctx.attr('courage') >= 7 && ctx.chance(0.7)) {
          ctx.attrUp('courage');
          return { icon: 'wind', title: '你跳过去了！', text: '你在空中划出一道漂亮的弧线，稳稳落地。精灵们目瞪口呆。' };
        }
        return { icon: 'drop', title: '你掉进了河里', text: '「扑通！」你被冲到下游，爬上岸的时候背包里全是水。精灵们一路追着你跑，吓坏了。' };
      },
      ...wildOn,
    },
  },
  {
    id: 'life_airhead',
    type: 'travel',
    group: 'life',
    repeat: true,
    max: 3,
    weight: (ctx) => (ctx.tflag('airhead') ? 9 : 0.5),
    run(ctx) {
      const [title, text] = ctx.pick([
        ['对着石头扔了精灵球', '你看到一块长得很像精灵的石头，激动地扔出了精灵球。石头没有反应。你又扔了一个。'],
        ['走反了方向', `你走了一整天，发现自己回到了昨天出发的地方。{lead}看着你，欲言又止。`],
        ['把伤药当饮料喝了', '你口渴，拿起一瓶东西就喝了。……原来是伤药。你感觉自己的伤口愈合了（虽然本来就没有伤口）。'],
        ['和稻草人聊了半天', '你向一个人问路，聊了半天才发现那是个稻草人。稻草人好像对你眨了眨眼。'],
        ['把地图拿反了', '你一直觉得这张地图画错了，直到一个小孩帮你把它转了过来。'],
      ]);
      if (title.includes('精灵球')) ctx.take('ball', 2);
      if (title.includes('伤药')) ctx.take('potion');
      return { icon: 'swirl', title, text };
    },
  },
  {
    id: 'life_unlucky',
    type: 'travel',
    group: 'life',
    repeat: true,
    max: 3,
    weight: (ctx) => (ctx.tflag('unlucky') ? 8 : 1),
    run(ctx) {
      ctx.attrUp('courage');
      const [title, text] = ctx.pick([
        ['被鸟精灵拉了一头', '你抬头看了一眼天空。这是你今天犯的最大的错误。'],
        ['踩进了泥坑', '刚买的新鞋，一脚踩进了泥坑。拔出来的时候，鞋留在了坑里。'],
        ['钱包被精灵叼走了', '一只野生精灵叼走了你的钱包，在你面前把它埋进了土里。你挖了一个小时才找回来。'],
        ['被雷劈了', '晴天，一道雷劈在你脚边。你的头发竖了一整天。'],
      ]);
      return { icon: 'storm', title, text: text + '\n倒霉的事经历多了，人也变得坚强了。勇气+1。' };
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
      return { icon: 'pen', title: '有人认出了你', text: `「你、你是那个拿到${ctx.tier}枚徽章的{player}吗？可以给我签个名吗？」\n你在一个小朋友的帽子上签了名。{lead}也按了个爪印。` };
    },
  },
  {
    id: 'life_cook',
    type: 'travel',
    group: 'bond',
    weight: (ctx) => (ctx.tflag('foodie') ? 6 : 3),
    run(ctx) {
      ctx.bondAll(5);
      const good = ctx.chance(0.5 + ctx.attr('wisdom') * 0.03);
      return good
        ? { icon: 'bowl', title: '给大家做了一锅咖喱', text: '你在野外支起锅，煮了一大锅咖喱。精灵们围成一圈，吃得连锅都舔干净了。' }
        : { icon: 'bowl', title: '咖喱煮糊了', text: '你煮的咖喱冒着黑烟。精灵们闻了闻，默默地吃完了。……它们真的很爱你。' };
    },
  },
  {
    id: 'walk_plain',
    type: 'travel',
    repeat: true,
    group: 'life',
    weight: 1,
    run(ctx) {
      return {
        icon: 'compass',
        title: ctx.pick(['平静的一天', '赶了一天路', '风和日丽']),
        text: ctx.pick([
          '今天什么特别的事都没有发生。你们走了很远的路，看了很好的风景。',
          '{lead}一路上都在追蝴蝶。你在后面慢慢地走，觉得这样也挺好。',
          `${ctx.seg.place}的风景很好。你们停下来休息了好几次。`,
        ]),
      };
    },
  },

  // ═════════════ 羁绊 ═════════════
  {
    id: 'bond_groom',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'bond',
    weight: 4,
    run(ctx) {
      const m = ctx.member() || ctx.lead();
      ctx.bond(m, ctx.flag('groomer') ? 14 : 8);
      return {
        icon: 'heart',
        title: `给${SPECIES[m.sp].name}梳毛`,
        text: ctx.pick([
          `你给${ctx.mn(m)}梳了半个小时的毛（或者擦了半个小时的壳）。它舒服得发出了呼噜声。`,
          `${ctx.mn(m)}主动把梳子叼到了你面前。看来它很喜欢这个时间。`,
        ]),
      };
    },
  },
  {
    id: 'bond_save',
    type: 'travel',
    group: 'bond',
    weight: 3,
    minCh: 1,
    run(ctx) {
      const m = ctx.member() || ctx.lead();
      ctx.bond(m, 12);
      ctx.attrUp('courage');
      return {
        icon: 'shield',
        title: `${SPECIES[m.sp].name}保护了你`,
        text: ctx.pick([
          `山上突然滚下一块大石头。千钧一发之际，${ctx.mn(m)}扑过来把你撞开了。它摔破了膝盖，却还在冲你摇尾巴。`,
          `一群野生精灵围了上来。${ctx.mn(m)}挡在你前面，发出了你从没听过的吼声。它们被吓跑了。`,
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
    weight: (ctx) => 2 + (ctx.alive.some((m) => m.bond >= 60) ? 4 : 0),
    run(ctx) {
      const m = ctx.alive.slice().sort((a, b) => b.bond - a.bond)[0];
      const it = randomItem(ctx);
      return {
        icon: 'gift',
        title: `${SPECIES[m.sp].name}送了你礼物`,
        text: `早上醒来，你的枕边放着${ctx.give(it)}。${ctx.mn(m)}假装在看别处，尾巴却摇个不停。`,
      };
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
      ctx.bond(s, 15);
      return {
        icon: 'heart',
        title: `和${SPECIES[s.sp].name}的回忆`,
        text: `晚上，${ctx.mn(s)}翻出了一样东西——是你们在研究所第一次见面时的那颗精灵球。\n你突然想起，那时候它才那么小。`,
      };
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
      return {
        icon: 'angry',
        title: '{a}和{b}吃醋了',
        text: '你刚摸了摸{a}的头，{b}就气鼓鼓地扭过了身子。现在两只精灵谁也不理谁。',
        choices: [
          { key: 'both', label: '一手一个，同时摸' },
          { key: 'snack', label: '拿出零食分给它们' },
        ],
      };
    },
    on: {
      both(ctx) {
        ctx.bondAll(3);
        return { title: '和好了', text: '两只精灵被你同时摸着，渐渐地都眯起了眼睛，最后靠在一起睡着了。' };
      },
      snack(ctx) {
        ctx.bondAll(4);
        ctx.money(-100);
        return { title: '零食解决一切', text: '你掏出零食，两只精灵立刻忘了刚才的事。' };
      },
    },
  },

  // ═════════════ 特训 ═════════════
  {
    id: 'train_waterfall',
    type: 'travel',
    group: 'train',
    weight: 4,
    run() {
      return {
        icon: 'drop',
        title: '一道巨大的瀑布',
        text: '瀑布从几十米高的地方砸下来，水声震耳欲聋。听说站在瀑布下修行，能让精灵变强。',
        choices: [
          { key: 'train', label: '带大家去瀑布下特训' },
          { key: 'look', label: '远远看看就好' },
        ],
      };
    },
    on: {
      train(ctx) {
        ctx.train(1);
        ctx.attrUp('courage');
        return { icon: 'dumbbell', title: '瀑布特训', text: '你们在瀑布下站了一整天。第二天全身酸痛，但大家的眼神都变了。\n全队变强了！' };
      },
      look(ctx) {
        ctx.attrUp('luck');
        return { title: '瀑布边的彩虹', text: '阳光照在水雾上，瀑布前挂着一道彩虹。你拍了张照片。' };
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
      return {
        icon: 'dumbbell',
        title: '隐居的老师傅',
        text: `山脚下的小屋里住着一位老师傅。他看了看你的精灵：「底子不错，就是火候不够。交 ${cost} 金币，老夫指点你三天。」`,
        choices: [
          { key: 'pay', label: `拜师（${cost}金币）`, disabled: ctx.run.money < cost },
          { key: 'beg', label: '「师傅，我没钱……」' },
          { key: 'no', label: '谢谢，不用了' },
        ],
      };
    },
    on: {
      pay(ctx) {
        ctx.money(-ctx.data.cost);
        ctx.train(1);
        return { icon: 'dumbbell', title: '跟着老师傅修行了三天', text: '三天里你每天天不亮就起来挑水、劈柴、陪精灵对练。下山的时候，大家都脱胎换骨了。' };
      },
      beg(ctx) {
        if (ctx.attr('charm') >= 7 || ctx.chance(0.3)) {
          ctx.train(1);
          return { icon: 'smile', title: '老师傅心软了', text: '「……罢了罢了，看你顺眼。」老师傅免费指点了你三天。' };
        }
        return { title: '老师傅关上了门', text: '「没钱就去挣！」门「砰」地关上了。' };
      },
      no: () => ({ title: '你谢绝了老师傅', text: '老师傅哼了一声：「年轻人，总有一天你会回来的。」' }),
    },
  },
  {
    id: 'train_rest',
    type: 'travel',
    group: 'train',
    weight: 3,
    run() {
      return {
        icon: 'zzz',
        title: '大家看起来有点累',
        text: '连续赶了好几天路，精灵们走路都开始打晃了。',
        choices: [
          { key: 'rest', label: '休息一天' },
          { key: 'push', label: '咬咬牙，继续特训' },
        ],
      };
    },
    on: {
      rest(ctx) {
        ctx.bondAll(6);
        return { icon: 'sun', title: '休息了一整天', text: '你们在草地上躺了一天，什么都没干。这是旅途中最舒服的一天。' };
      },
      push(ctx) {
        ctx.train(1);
        ctx.bondAll(-4);
        return { icon: 'dumbbell', title: '咬牙坚持特训', text: '大家都累得够呛，但确实变强了。只是晚上吃饭的时候，没有谁理你。' };
      },
    },
  },
  {
    id: 'train_candy',
    type: 'travel',
    group: 'train',
    weight: 1.5,
    max: 1,
    run(ctx) {
      return { icon: 'candy', title: '捡到了神奇糖果', text: `一颗包装精美的糖果躺在路边，糖纸上印着「神奇」两个字。你得到了${ctx.give('candy')}！\n（可以在背包里使用）` };
    },
  },
];

function coin(ctx) {
  const bet = ctx.data.bet;
  const p = 0.45 + (ctx.attr('luck') - 5) * 0.02;
  if (ctx.chance(p)) {
    ctx.money(bet);
    return { icon: 'coin', title: `赢了 ${bet} 金币！`, text: '硬币落在手背上——你猜对了！大叔咂了咂嘴，把钱数给了你。' };
  }
  ctx.money(-bet);
  return { icon: 'coin', title: `输了 ${bet} 金币`, text: '硬币落地。大叔笑眯眯地把钱揣进兜里：「再来一把？」' };
}
