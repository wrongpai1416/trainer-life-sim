// 人生的岔路：大多数都能让这一世换一种活法（结局文字在 endings.js）
import { SPECIES } from '../species.js';
import { REGION_LIST } from '../regions.js';

// 按 uid 找宝可梦（队伍和电脑都找）
const findMon = (ctx, uid) => ctx.run.party.find((m) => m.uid === uid) || ctx.run.box.find((m) => m.uid === uid) || null;

/** 把这只宝可梦挪到队伍最前面：结局文字里的 {lead} 就会是它 */
function toFront(ctx, m) {
  const p = ctx.run.party;
  const i = p.indexOf(m);
  if (i >= 0) {
    p.splice(i, 1);
  } else {
    const j = ctx.run.box.indexOf(m);
    if (j < 0) return;
    ctx.run.box.splice(j, 1);
    if (p.length >= 6) ctx.run.box.push(p.pop());
  }
  p.unshift(m);
}

/** 羁绊最高的那只（≥85），一样高的时候优先初始宝可梦 */
function oldBuddy(ctx) {
  const st = (m) => (m.uid === ctx.run.starterUid ? 1 : 0);
  return ctx.alive.filter((m) => (m.bond || 0) >= 85).sort((a, b) => (b.bond || 0) - (a.bond || 0) || st(b) - st(a))[0] || null;
}

// 渡轮单程票价，往返是两倍（对上 traveler 结局）
const TICKET = 1500;
// 巡护员会出现的地形
const WOODS = ['forest', 'mountain', 'snow', 'grass'];

export const PATH_EVENTS = [
  // ═════════════ 牧场 → breeder ═════════════
  {
    id: 'path_ranch',
    type: 'travel',
    group: 'path',
    weight: 3,
    minCh: 1,
    maxCh: 6,
    run(ctx) {
      ctx.vars.cow = ctx.nm('241');
      return {
        icon: 'wheat',
        title: '牧场大爷闪了腰',
        text: '路边的牧场里，大爷扶着腰坐在门槛上，一群{cow}围着他转。\n「哎哟……小朋友，搭把手？桶在那边，草叉在那边，我在这边。」',
        choices: [
          { key: 'stay', label: '留下来管牧场（结束旅程）', tag: '结局' },
          { key: 'help', label: '帮三天忙再走' },
          { key: 'go', label: '帮他叫救护车' },
        ],
      };
    },
    on: {
      stay(ctx) {
        ctx.end('breeder');
        return { icon: 'wheat', title: '你接过了草叉', text: '大爷躺在摇椅上指挥了一下午。指挥完，他说腰不疼了，换上花衬衫，坐上了去海边的大巴。\n牧场的钥匙挂在了你的脖子上。' };
      },
      help(ctx) {
        ctx.bondAll(5);
        ctx.attrUp('charm');
        return { icon: 'cup', title: '在牧场干了三天', text: `你喂了三天草，铲了三天粪，挤了三天奶。第三天大爷能下地了，第一件事是尝你挤的奶，说太稀。\n临走，他给了你${ctx.give('berry', 3)}和一瓶哞哞鲜奶。鲜奶你没走出牧场就喝完了。` };
      },
      go(ctx) {
        ctx.vars.cow = ctx.nm('241');
        return { icon: 'phone', title: '救护车来了', text: '大爷被抬上车的时候还在喊：「桶！桶别忘了收！」\n你把桶收了。车开走以后，十几只{cow}一起转过头来看你。到挤奶的点了。' };
      },
    },
  },

  // ═════════════ 博士 → researcher ═════════════
  {
    id: 'path_lab',
    type: 'travel',
    group: 'path',
    weight: (ctx) => 1.5 + Math.max(0, ctx.attr('wisdom') - 5) * 0.8 + (ctx.flag('labkid') ? 2 : 0),
    minCh: 3,
    maxCh: 7,
    run(ctx) {
      const n = ctx.run.dexCaught.length;
      const a = Math.max(1, Math.floor(n / 3));
      // 图鉴太少的时候不报数，换一句
      const brag = n >= 4
        ? `{prof}在屏幕里两眼放光：「你的图鉴已经登记了 ${n} 种！我的助手干了一年，才 ${a} 种。」\n镜头外有人小声说：「……${a + 1} 种。」`
        : '{prof}在屏幕里两眼放光：「你的图鉴我看了，字写得比我的助手好。」\n镜头外有人小声说：「……我听见了。」';
      const ask = ctx.flag('labkid') ? '「回来帮我做研究吧。你小时候在这儿扫过一个月地，业务熟。」' : '「要不要回来帮我做研究？」';
      return {
        icon: 'flask',
        title: '{prof}打来视频电话',
        text: `${brag}\n${ask}`,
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
        return { icon: 'flask', title: '你回到了研究所', text: `博士寄来一件白大褂，袖子长出来一截。\n口袋里有张字条：「明早七点开会。扫帚${ctx.flag('labkid') ? '还在老地方' : '在门后面'}。」` };
      },
      once(ctx) {
        ctx.attrUp('wisdom');
        return { icon: 'pen', title: '做完了野外调查', text: `你在草丛里蹲了一天，记满了三页：{lead}吃了什么、几点睡、睡觉打不打呼。\n报酬是一颗${ctx.give('candy')}。三页里，博士只用了打呼那一页。` };
      },
      no: () => ({ title: '你谢绝了博士', text: '「好！有志气！」博士挂了电话。\n半分钟后，博士又打来：「刚才说助手的那句，别往外传。」' }),
    },
  },

  // ═════════════ 巡护员 → ranger ═════════════
  {
    id: 'path_ranger',
    type: 'travel',
    group: 'path',
    weight: 2.5,
    minCh: 2,
    maxCh: 7,
    when: (ctx) => ctx.seg.habitats.some((h) => WOODS.includes(h)),
    run(ctx) {
      const woods = ctx.seg.habitats.filter((h) => WOODS.includes(h));
      const sp = ctx.wild({ habitat: woods.length ? woods : undefined, rarityMax: 2 });
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'tree',
        title: '林子里有只{w}在哭',
        text: '一只小{w}迷了路，哭得满树的鸟都飞了。你花了一下午，帮它找到了窝。\n一个穿巡护员制服的大叔一直蹲在旁边看：「想不想来巡护队？我们不用精灵球，用这个。」他晃了晃手里一个要对着宝可梦画圈的仪器。',
        choices: [
          { key: 'join', label: '加入巡护队（结束旅程）', tag: '结局' },
          { key: 'try', label: '借那个仪器试试' },
          { key: 'no', label: '「我还有想去的地方。」' },
        ],
      };
    },
    on: {
      join(ctx) {
        ctx.end('ranger');
        return { icon: 'tree', title: '你成了巡护员', text: '大叔把一枚绿色的臂章别在你袖子上，又递给你一张地图：「先把这片林子走熟。」\n地图是倒着印的。大叔说，这是第一课。' };
      },
      try(ctx) {
        ctx.attrUp('wisdom');
        ctx.vars.w = ctx.nm(ctx.data.sp);
        return { icon: 'target', title: '画了十二个圈', text: '你对着一只路过的{w}画了十二个圈。它在第三圈的时候就走了。\n大叔说你有天分：「我第一次画了四十个。」' };
      },
      no(ctx) {
        ctx.attrUp('charm');
        return { title: '你谢绝了大叔', text: `大叔点点头：「也好，年轻就该到处看看。」\n他给了你${ctx.give('fullheal', 2)}：「林子里的蘑菇，别乱吃。」` };
      },
    },
  },

  // ═════════════ 料理大赛 → chef ═════════════
  {
    id: 'path_chef',
    type: 'travel',
    group: 'path',
    weight: (ctx) => (ctx.tflag('foodie') ? 6 : 2),
    minCh: 2,
    maxCh: 6,
    run(ctx) {
      ctx.vars.judge = ctx.nm('143');
      return {
        icon: 'pan',
        title: '宝可梦料理大赛',
        text: '广场上搭了个台子，横幅写着：「宝可梦料理大赛（做给宝可梦吃的）」。冠军能接手镇上一家开了三十年的老餐馆。\n评委席正中间坐着一只{judge}，面前的盘子已经舔干净了。比赛还没开始。',
        choices: [
          { key: 'join', label: '报名参赛' },
          { key: 'watch', label: '在台下蹭吃的' },
        ],
      };
    },
    on: {
      join(ctx) {
        const score = ctx.attr('wisdom') + ctx.attr('charm') + (ctx.tflag('foodie') ? 5 : 0) + ctx.ri(0, 6);
        ctx.vars.judge = ctx.nm('143');
        if (score >= 15) {
          return {
            icon: 'trophy',
            title: '料理大赛冠军！',
            text: '你炖了一锅树果咖喱。{judge}评委吃完，把锅也舔了，然后举起了满分牌。\n老餐馆的老板握着你的手不放：「这店，交给你了。」',
            choices: [
              { key: 'open', label: '接手餐馆（结束旅程）', tag: '结局' },
              { key: 'sell', label: '把经营权换成奖金' },
            ],
          };
        }
        return { icon: 'pan', title: '比赛作废了', text: `{judge}评委吃完了你的菜，又吃完了别人的菜，最后把评分表也吃了。\n比赛只好作废。每个选手领了一份安慰奖：${ctx.give('berry', 2)}。` };
      },
      open(ctx) {
        ctx.end('chef');
        return { icon: 'pan', title: '你成了餐馆老板', text: '新招牌挂上去那天，{lead}在门口站了一整天，见到路人就往店里拽。\n拽进来的第一个客人是来问路的。' };
      },
      sell(ctx) {
        const m = ctx.money(8000);
        return { icon: 'coin', title: `拿到了 ${m} 金币`, text: '老板叹了口气，还是把钱数给了你：「哪天想开店了，回来找我。」\n第二天，他把店面租给了隔壁卖烤肠的。' };
      },
      watch(ctx) {
        ctx.bondAll(3);
        return { icon: 'bowl', title: '在台下吃饱了', text: '比赛结束，剩下的菜分给观众。{lead}排了七次队。\n第七次的时候，打饭的阿姨认出了它，给它多盛了一勺。' };
      },
    },
  },

  // ═════════════ 星探 → idol ═════════════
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
        title: '星探找上门了',
        text: '一个戴墨镜的大叔拦住你，递来一张名片：「星光娱乐　金牌经纪人」。电话号码是手写的。\n「你和{lead}有明星相。出道吧，下个月就能上电视。」',
        choices: [
          { key: 'sign', label: '签约出道（结束旅程）', tag: '结局' },
          { key: 'once', label: '先演一场试试' },
          { key: 'no', label: '「我是要当冠军的！」' },
        ],
      };
    },
    on: {
      sign(ctx) {
        ctx.end('idol');
        return { icon: 'star', title: '你签了合同', text: '你在合同上签了名，{lead}在旁边按了个印。\n经纪人把合同收好，掏出一副小墨镜，给{lead}戴上了。' };
      },
      once(ctx) {
        ctx.attrUp('charm');
        const m = ctx.money(2500);
        return { icon: 'mic', title: '在商场门口演了三分钟', text: `你和{lead}在商场门口演了三分钟。你忘了词，{lead}没忘。\n演出费一共一万。经纪人给了你 ${m} 金币。` };
      },
      no: () => ({ title: '你拒绝了星探', text: '经纪人把名片塞进你的口袋：「想通了打给我。」\n后来你打过一次，接电话的是个卖保险的。' }),
    },
  },

  // ═════════════ 钓鱼大赛 → fisher ═════════════
  {
    id: 'path_fishing',
    type: 'travel',
    group: 'path',
    weight: (ctx) => (ctx.tflag('fisher') ? 8 : 2),
    minCh: 2,
    maxCh: 7,
    when: (ctx) => ctx.has('rod'),
    run(ctx) {
      ctx.vars.karp = ctx.nm('129');
      return {
        icon: 'rod',
        title: '钓鱼大赛',
        text: '湖边挤满了钓鱼佬，一个人占三个位子。横幅上写着：「年度钓鱼大赛：谁钓的宝可梦最大，谁赢」。\n旁边的大爷说他参加了三十一年，钓上来过四百三十只{karp}，没有一只算大的。',
        choices: [
          { key: 'join', label: '报名参赛' },
          { key: 'no', label: '路过' },
        ],
      };
    },
    on: {
      join(ctx) {
        const win = ctx.tflag('fisher') ? ctx.chance(0.75) : ctx.chance(0.15 + ctx.attr('luck') * 0.03);
        ctx.vars.karp = ctx.nm('129');
        if (win) {
          ctx.vars.big = ctx.nm('320');
          return {
            icon: 'trophy',
            title: '钓鱼大赛冠军！',
            text: '你的浮漂沉下去，再也没上来。全场的钓鱼佬一起帮你拉了二十分钟，拉上来一只{big}。湖水降了五厘米。\n组委会的人擦着汗过来：「职业联赛，有没有兴趣？」',
            choices: [
              { key: 'pro', label: '当职业钓手（结束旅程）', tag: '结局' },
              { key: 'trophy', label: '拿着奖杯继续走' },
            ],
          };
        }
        return { icon: 'rod', title: '空军了', text: '哨声响的时候，你的浮漂一下都没动过。\n大爷拍拍你：「空军是常事。」他的桶里有十四只{karp}。' };
      },
      pro(ctx) {
        ctx.end('fisher');
        return { icon: 'rod', title: '你成了职业钓手', text: '你把奖杯塞进背包，徽章盒挪到了侧袋。\n第二天早上四点，你已经蹲在湖边了。' };
      },
      trophy(ctx) {
        return { icon: 'trophy', title: '奖杯和奖品', text: `奖杯比你想的重，奖品是${ctx.give('ultraball', 3)}。\n大爷追上来问你用的什么饵。你说你也不知道。` };
      },
      no(ctx) {
        ctx.vars.karp = ctx.nm('129');
        return { title: '你从湖边走过去了', text: '走出去五十米，身后爆发出一阵欢呼。\n是那个大爷，他钓上来了第四百三十一只{karp}。' };
      },
    },
  },

  // ═════════════ 想家 → home ═════════════
  {
    id: 'path_home',
    type: 'travel',
    group: 'path',
    weight: (ctx) => 1.5 + ctx.run.losses * 1.5,
    minCh: 2,
    maxCh: 7,
    run(ctx) {
      const l = ctx.run.losses;
      return {
        icon: 'moon',
        title: '突然很想家',
        text: `半夜，你在宝可梦中心的床上翻了第三十次身。隔壁床的训练家在跟他妈妈打电话，声音压得很低，你全听见了。${l >= 2 ? `\n这一路输了 ${l} 次。前台的护士已经不用问你叫什么了。` : ''}`,
        choices: [
          { key: 'home', label: '买张回家的车票（结束旅程）', tag: '结局' },
          { key: 'call', label: '给妈妈打个电话' },
          { key: 'go', label: '把被子蒙过头顶' },
        ],
      };
    },
    on: {
      home(ctx) {
        ctx.end('home');
        return { icon: 'train', title: '你坐上了回家的车', text: '你买了最早的一班车。售票员看了{lead}半天：「这个算行李。」\n{lead}在行李架上睡了一路。' };
      },
      call(ctx) {
        ctx.attrUp('courage');
        return { icon: 'phone', title: '给妈妈打了电话', text: '妈妈接起来，一口气说了三句：「吃了没？钱够不够？别跟陌生人对视。」\n然后她说电视剧开始了，挂了。你听着忙音睡着了。' };
      },
      go(ctx) {
        ctx.attrUp('courage', 2);
        ctx.vars.sheep = ctx.nm('179');
        return { icon: 'zzz', title: '你数起了咩利羊', text: '你把被子蒙过头顶，数到第四百只{sheep}的时候，隔壁的电话还没打完。\n第二天早上，你比谁起得都早。勇气+2。' };
      },
    },
  },

  // ═════════════ 投资 → rich ═════════════
  {
    id: 'path_rich',
    type: 'travel',
    group: 'path',
    weight: 4,
    minCh: 3,
    when: (ctx) => ctx.run.money >= 20000,
    run(ctx) {
      // 成不成，见面的时候就定了。「老实人」天赋能看出来
      const real = ctx.chance(0.4 + ctx.attr('luck') * 0.03 + (ctx.attr('wisdom') >= 8 ? 0.15 : 0));
      ctx.data.real = real;
      ctx.vars.karp = ctx.nm('129');
      let eye = '';
      if (ctx.tflag('honest')) eye = real ? '\n你看了看他的鞋。鞋很旧，鞋带是接过的。这个人是真穷，也是真想把球做出来。' : '\n你认出了他。上个月，他在隔壁镇的路边卖过{karp}。';
      return {
        icon: 'chartup',
        title: '有人找你谈生意',
        text: `一个穿西装的人在宝可梦中心门口拦住你，打开公文包：「扔歪了会自己滚回来的精灵球，全世界第一款。就差一个投资人。」\n你的存款：{money} 金币。${eye}`,
        choices: [
          { key: 'all', label: '全部投进去' },
          { key: 'some', label: '只投 100 金币' },
          { key: 'no', label: '「天上不会掉精灵球。」' },
        ],
      };
    },
    on: {
      all(ctx) {
        if (ctx.data.real) {
          ctx.run.money *= 5;
          return {
            icon: 'coin',
            title: '投资大成功！',
            text: '三个月后，「回旋精灵球」卖疯了，满大街都是自己滚回来的球。你的存款变成了 {money} 金币。\n西装男换了一身更贵的西装：「董事长，公司需要您。」',
            choices: [
              { key: 'ceo', label: '去当董事长（结束旅程）', tag: '结局' },
              { key: 'keep', label: '拿着钱继续旅行' },
            ],
          };
        }
        ctx.run.money = 0;
        return { icon: 'chartdown', title: '血本无归', text: '一个星期后，那家公司门上贴了一张纸：「东家跑了」。你的存款是 0。\n{lead}从背包夹层里掏出一颗藏了很久的树果，推到了你面前。' };
      },
      some(ctx) {
        if (ctx.data.real) {
          const m = ctx.money(400);
          return { icon: 'coin', title: `赚了 ${m} 金币`, text: '三个月后，回旋精灵球卖疯了。你的 100 金币变成了 500。\n西装男每年过年都给你寄一张贺卡，抬头写着：「最小的股东」。' };
        }
        ctx.money(-100);
        return { icon: 'chartdown', title: '亏了 100 金币', text: '一个星期后，那家公司跑了。你收到一张股东证，上面的公司地址是一个公园。\n你去公园看了，那个地址上是一张长椅。' };
      },
      ceo(ctx) {
        ctx.end('rich');
        return { icon: 'chartup', title: '你成了董事长', text: '公司给你配了一张很大的办公桌。你坐上去，脚够不着地。\n{lead}坐在旁边，椅子和你的一样大。' };
      },
      keep: () => ({ icon: 'coin', title: '拿着钱继续旅行', text: '你把钱存进了银行。\n钱再多，徽章也买不着。你问过，馆主不收现金。' }),
      no(ctx) {
        if (ctx.data.real) return { title: '你拒绝了投资', text: '西装男转身去敲了{rival}的门。\n三个月后，回旋精灵球卖疯了。{rival}给你发来一张照片：一辆新买的自行车。' };
        ctx.attrUp('wisdom');
        return { title: '你拒绝了投资', text: '西装男转身去敲了{rival}的门。\n三个月后，新闻里说抓到了一个卖「回旋精灵球」的骗子。受害人名单上的第一个名字是{rival}。' };
      },
    },
  },

  // ═════════════ 船票 → traveler ═════════════
  {
    id: 'path_travel',
    type: 'travel',
    group: 'path',
    weight: 1.8,
    minCh: 4,
    maxCh: 7,
    run(ctx) {
      const dest = ctx.pick(REGION_LIST.filter((r) => r.id !== ctx.run.region)).name;
      ctx.data.dest = dest;
      ctx.vars.dest = dest;
      const poor = ctx.run.money < TICKET;
      return {
        icon: 'boat',
        title: '港口的售票窗口',
        text: `港口的告示牌上写着：开往{dest}的渡轮，明早六点出发。单程 ${TICKET} 金币，往返 ${TICKET * 2}。\n售票的大叔隔着玻璃说：「买往返的吧，回来不用排队。」`,
        choices: [
          { key: 'board', label: '买单程票（结束旅程）', tag: '结局', disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'kid', label: '问有没有儿童票' },
          { key: 'look', label: '在码头看一下午船' },
        ],
      };
    },
    on: {
      board(ctx) {
        ctx.money(-TICKET);
        ctx.end('traveler');
        return { icon: 'boat', title: '你买了单程票', text: '大叔把往返票的价目表往你这边推了推，你又推了回去。\n第二天早上六点，汽笛响了。' };
      },
      kid(ctx) {
        const poor = ctx.run.money < TICKET / 2;
        return {
          icon: 'ticket',
          title: '儿童票要大人陪同',
          text: `大叔看了看你：「家长呢？」\n你指了指{lead}。大叔盯着{lead}看了半天，在票上盖了个「监护人陪同」的章：「行，半价，${TICKET / 2}。」`,
          choices: [
            { key: 'half', label: '买半价单程票（结束旅程）', tag: '结局', disabled: poor, note: poor ? '钱不够' : '' },
            { key: 'look', label: '算了，看看船就走' },
          ],
        };
      },
      half(ctx) {
        ctx.money(-TICKET / 2);
        ctx.end('traveler');
        return { icon: 'boat', title: '你和监护人上了船', text: '大叔把票从窗口递出来，{lead}替你接了。\n第二天早上六点，汽笛响了。{lead}站在船头，监护得很认真。' };
      },
      look(ctx) {
        ctx.attrUp('luck');
        ctx.vars.gull = ctx.nm('278');
        return { icon: 'boat', title: '在码头看了一下午船', text: '一只{gull}从你头顶飞过，在你帽子上留下了一点东西。\n码头的大爷说，这是好兆头。运气+1。' };
      },
    },
  },

  // ═════════════ 流星雨 → wish ═════════════
  {
    id: 'path_wish',
    type: 'travel',
    group: 'path',
    weight: (ctx) => Math.max(0, ctx.attr('luck') - 6) * 0.9,
    minCh: 4,
    max: 1,
    run(ctx) {
      ctx.vars.j = ctx.nm('385');
      return {
        icon: 'comet',
        title: '流星雨之夜',
        text: '那天夜里下起了流星雨。有一颗没烧完，慢悠悠地落在你面前的草地上，是一只{j}。\n它揉揉眼睛，指了指头上挂着的三张纸条。传说它一千年只醒七天，写在纸条上的愿望都会实现。',
        choices: [
          { key: 'wish', label: '在纸条上写愿望（结束旅程）', tag: '结局' },
          { key: 'fight', label: '「跟我去冒险吧！」', tag: '战斗' },
          { key: 'sleep', label: '「你接着睡吧。」' },
        ],
      };
    },
    on: {
      wish(ctx) {
        ctx.end('wish');
        ctx.vars.j = ctx.nm('385');
        return { icon: 'comet', title: '你写下了愿望', text: '你背过身，在纸条上写了一行字。{lead}踮着脚想看，你用胳膊挡住了。\n{j}把纸条叠好，揣进怀里，飘回了天上。' };
      },
      fight(ctx) {
        ctx.battle(
          { kind: 'legend', tier: 8, canRun: false, canCatch: true, countLoss: false, foe: { name: SPECIES['385'].name, team: [{ sp: '385', lvl: ctx.lvl + 2 }], ai: 'basic' } },
          { win: 'gone', lose: 'gone', caught: 'caught' },
        );
        ctx.vars.j = ctx.nm('385');
        return { icon: 'star', title: '{j}眨了眨眼', text: '它飘到半空，转了个圈。看样子，它想先玩一会儿。' };
      },
      caught(ctx) {
        ctx.vars.j = ctx.nm('385');
        return { icon: 'star', title: '收服了{j}！', text: `{j}在精灵球里打了个哈欠。它还剩六天半，打算在球里睡完。${ctx.caught && ctx.caught.text ? '\n' + ctx.caught.text : ''}` };
      },
      gone(ctx) {
        ctx.vars.j = ctx.nm('385');
        return { icon: 'comet', title: '{j}回天上去了', text: '{j}玩够了，打了个哈欠，飘回了天上。\n草地上留下一个坑，形状是一颗星星。它下一次醒，是一千年以后。' };
      },
      sleep(ctx) {
        ctx.attrUp('luck', 2);
        return { icon: 'zzz', title: '它又睡着了', text: `它点点头，钻进你的帽子里睡着了。\n天亮的时候帽子里是空的，只剩一颗星星形状的${ctx.give('candy')}。` };
      },
    },
  },

  // ═════════════ 河边 → old_partners ═════════════
  {
    id: 'path_riverside',
    type: 'travel',
    group: 'path',
    weight: 2.5,
    minCh: 5,
    max: 1,
    when: (ctx) => !!oldBuddy(ctx),
    run(ctx) {
      const m = oldBuddy(ctx) || ctx.lead();
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      ctx.vars.dog = ctx.nm('059');
      return {
        icon: 'wave',
        title: '在河边坐了一下午',
        text: '{place}外面有条河。你和{m}在河边的一块石头上坐下，分了一个饭团。\n对岸有个老爷爷在钓鱼，旁边趴着一只很老的{dog}，嘴边的毛都白了。他们一下午没说话，鱼也一条没上。',
        choices: [
          { key: 'home', label: '和{m}回家，不再旅行', tag: '结局' },
          { key: 'sit', label: '再坐一会儿' },
          { key: 'skip', label: '跟{m}比打水漂' },
        ],
      };
    },
    on: {
      home(ctx) {
        const m = findMon(ctx, ctx.data.uid) || ctx.lead();
        toFront(ctx, m);
        ctx.vars.m = ctx.mn(m);
        ctx.end('old_partners');
        return { icon: 'home', title: '回家', text: '你把剩下的半个饭团给了{m}，站起来拍了拍裤子上的土。\n第二天，你买了回{home}的车票。徽章盒没扔，一直放在抽屉里。' };
      },
      sit(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 5);
        ctx.vars.m = ctx.mn(m || ctx.lead());
        ctx.vars.dog = ctx.nm('059');
        return { icon: 'wave', title: '又坐了一会儿', text: '天快黑的时候，老爷爷收起鱼竿往回走。他走得很慢，那只{dog}走两步就停下来等他。\n第二天一早，你和{m}接着上路。' };
      },
      skip(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 3);
        ctx.vars.m = ctx.mn(m || ctx.lead());
        return { icon: 'drop', title: '打水漂比赛', text: '你打出了三个水漂。{m}搬起一块比它自己还大的石头扔进河里，溅了你一身。\n对岸的老爷爷笑出了声。鱼全跑了。' };
      },
    },
  },

  // ═════════════ 旧书摊 → old_book / bond_life ═════════════
  {
    id: 'path_old_book',
    type: 'travel',
    group: 'path',
    weight: (ctx) => (ctx.run.region === 'sinnoh' ? 4 : 2),
    minCh: 2,
    max: 1,
    run() {
      return {
        icon: 'book',
        title: '旧书摊上的怪书',
        text: '路边的旧书摊上压着一本《神奥民间故事集》，书脊上贴着水脉市图书馆的标签。借书卡上最后一次借出，是四十年前。\n摊主头也不抬：「10 金币，随便翻。」',
        choices: [
          { key: 'read', label: '翻开看看' },
          { key: 'comic', label: '问有没有漫画' },
          { key: 'go', label: '不看了' },
        ],
      };
    },
    on: {
      read(ctx) {
        ctx.achieve('old_book');
        const lead = ctx.lead();
        ctx.data.lead = lead ? lead.uid : null;
        const close = !!lead && (lead.bond || 0) >= 70;
        return {
          icon: 'book',
          title: '书上写的什么啊',
          text: '你随手翻到一页：「很久以前，人和宝可梦曾经结婚，那时候这很平常。」\n你笑出了声，笑得摊主的板凳都在晃。{lead}凑过来看了一眼，一脸嫌弃地往后退了三步。\n摊主伸手把书合上：「那是民俗学，古时候的事。小朋友，看看别的？」',
          choices: [
            { key: 'buy', label: '买下这本（10 金币）' },
            { key: 'swap', label: '换一本《宝可梦饲养大全》' },
            { key: 'home', label: '收好书，和{lead}回家（结束旅程）', tag: '结局', hidden: !close },
          ],
        };
      },
      buy(ctx) {
        ctx.money(-10);
        ctx.attrUp('wisdom');
        return { icon: 'book', title: '买下了那本书', text: '你把书塞进背包最底下，压在三个精灵球下面。\n摊主收钱的时候小声说：「要是图书馆的人问起来，别说是在我这儿买的。」' };
      },
      swap(ctx) {
        ctx.money(-10);
        ctx.bondAll(3);
        return { icon: 'book', title: '换了一本正经的', text: '《宝可梦饲养大全》第一页写着：「每天陪它说说话。」第二页开始讲怎么铲屎。\n第一页你照着做了一个星期。第二页你撕下来，垫在了{lead}的窝里。' };
      },
      home(ctx) {
        const m = findMon(ctx, ctx.data.lead) || ctx.lead();
        toFront(ctx, m);
        ctx.money(-10);
        ctx.end('bond_life');
        return { icon: 'home', title: '你带着书回家了', text: '你付了 10 金币，把书塞进背包，坐上了回{home}的车。\n{lead}一路都坐在离背包最远的位子上。那本书在背包最底下，一放就是十八年。' };
      },
      comic(ctx) {
        ctx.money(-10);
        ctx.vars.rat = ctx.nm('019');
        return { icon: 'book', title: '买了一本漫画', text: '摊主从板凳底下摸出一本《小拉达大冒险》，第 3 卷到第 40 卷都缺。\n你买了第 1 卷。主角是一只「前百分之一」的{rat}，翻到最后一页，它还没走出第一条路。' };
      },
      go: () => ({ title: '你走开了', text: '你走出去两步，回头一看，{rival}蹲在书摊前面，捧着那本书笑得直拍大腿。\n摊主在旁边一直咳嗽。' }),
    },
  },
];
