// 队伍里的事：交换、送走、离家出走、培育屋、蛋、吵架、偷吃、拆家、家里来电
import { SPECIES, SPECIES_LIST } from '../species.js';
import { stageOf, hasFamily, baseOf, formForTier } from '../../core/monster.js';

// 按 uid 找宝可梦。选项摆出来以后，玩家可能把它换进了电脑，所以队伍和电脑都找
const findMon = (ctx, uid) => ctx.run.party.find((m) => m.uid === uid) || ctx.run.box.find((m) => m.uid === uid) || null;
// 找不到的时候用的卡片
const missing = () => ({ title: '人呢？', text: '你一回头，它已经不在队伍里了。这事只好算了。' });
// 能被换走、送走的队员：不是初始宝可梦、不是神兽、不是前世的伙伴
const movable = (ctx, m) => m.uid !== ctx.run.starterUid && !SPECIES[m.sp].legendary && m.origin !== 'legacy';
// addMon 返回的「队伍满了，送去博士那里」提示
const boxed = (r) => (r && r.text ? '\n' + r.text : '');
// 上一章以前在野外抓到的，老家才会来找
const fromWild = (ctx, m) => m.origin === 'wild' && m.metCh < ctx.tier && movable(ctx, m);
// 喜欢当前这个地方的
const likesHere = (ctx, m) => SPECIES[m.sp].habitats.some((h) => ctx.seg.habitats.includes(h));
// 官方设定里靠交换进化的四只
const TRADE_EVO = ['064', '067', '075', '093'];
// 偷吃嫌疑最大的：卡比兽、小卡比兽、贪心栗鼠、藏饱栗鼠
const GLUTTONS = ['143', '446', '819', '820'];

/** 换走 mine，换来 theirs，新来的站在 mine 原来的位置 */
function tradeAway(ctx, mine, theirs) {
  const idx = ctx.run.party.indexOf(mine);
  ctx.removeMon(mine, '交换');
  const r = ctx.addMon(theirs, { origin: 'trade', bond: 30 });
  const p = ctx.run.party;
  const j = p.indexOf(r.mon);
  if (j >= 0 && idx >= 0) {
    p.splice(j, 1);
    p.splice(idx, 0, r.mon);
  }
  return r;
}

/** 找一对「老队员 + 最近一两章刚来的新队员」 */
function jealousPair(ctx) {
  const fresh = ctx.alive.filter((m) => m.metCh >= ctx.tier - 1 && m.uid !== ctx.run.starterUid && m.origin !== 'legacy');
  if (!fresh.length) return null;
  const neo = fresh.reduce((a, b) => (b.metCh >= a.metCh ? b : a));
  const old =
    ctx.alive.find((m) => m.uid === ctx.run.starterUid) ||
    ctx.alive.filter((m) => m !== neo && m.metCh < neo.metCh).sort((a, b) => (b.bond || 0) - (a.bond || 0))[0];
  return old && old !== neo ? [old, neo] : null;
}

/** 培育屋的选项。ask：要不要显示「问蛋从哪来」 */
function daycareChoices(ctx, ask) {
  const few = ctx.alive.length < 3;
  return [
    { key: 'leave', label: '把{m}寄放在这里', disabled: few, note: few ? '队伍里就这几只了' : '' },
    ask ? { key: 'ask', label: '问：「蛋是从哪儿来的？」' } : null,
    { key: 'no', label: '大家要一起走' },
  ].filter(Boolean);
}

export const PARTY_EVENTS = [
  // ═════════════ 交换 ═════════════
  {
    id: 'party_trade',
    type: 'travel',
    group: 'party',
    weight: 4,
    repeat: true,
    max: 2,
    minCh: 1,
    when: (ctx) => !!ctx.member({ exclude: true }),
    run(ctx) {
      const mine = ctx.member({ exclude: true });
      const pool = SPECIES_LIST.filter((s) => !s.legendary && s.rarity >= 2 && s.rarity <= 3 && s.habitats.length && s.id !== mine.sp);
      const theirs = formForTier(ctx.pick(pool).id, ctx.tier - 1);
      ctx.data.mine = mine.uid;
      ctx.data.theirs = theirs;
      ctx.data.nick = ctx.chance(0.5);
      ctx.vars.a = ctx.mn(mine);
      ctx.vars.b = ctx.nm(theirs);
      return {
        icon: 'swap',
        title: '有人想用{b}换{a}',
        text: ctx.data.nick
          ? '一个戴鸭舌帽的大哥盯着你的{a}看了半天：「我找它找了三个月。拿{b}跟你换，行不行？」\n他又补了一句：「对了，{b}有名字，叫阿强。前主人起的，改不了。」'
          : '宝可梦中心二楼的交换柜台前，一个初中生举着纸牌：「收{a}，出{b}」。\n他手里攥着一根通信线缆，线头都磨秃了：「站了一上午，你是第一个停下来的。」',
        choices: [
          { key: 'yes', label: '换！' },
          { key: 'self', label: '让{a}自己决定' },
          { key: 'no', label: '「{a}不换。」' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const mine = findMon(ctx, ctx.data.mine);
        if (!mine) return missing();
        const r = tradeAway(ctx, mine, ctx.data.theirs);
        ctx.vars.a = ctx.mn(mine);
        ctx.vars.b = ctx.nm(ctx.data.theirs);
        let text = '你们交换了精灵球。{a}被对方抱起来的时候，回头看了你一眼。\n';
        if (TRADE_EVO.includes(mine.sp)) text = '交换完成的一瞬间，{a}在对方手里发起了光。光散了，它已经进化了。\n对方愣了两秒，说了声「谢谢」，跑得比谁都快。';
        else if (ctx.data.nick) text += '{b}从球里出来。你给它起了个新名字，它不理你。叫「阿强」，它答应了。';
        else text += '{b}从球里出来，把你的鞋闻了一遍，又把你的背包闻了一遍。';
        return { icon: 'swap', title: '{a}换成了{b}', text: text + boxed(r) };
      },
      self(ctx) {
        const mine = findMon(ctx, ctx.data.mine);
        if (!mine) return missing();
        ctx.vars.a = ctx.mn(mine);
        ctx.vars.b = ctx.nm(ctx.data.theirs);
        // 羁绊越低，越可能自己走过去
        if (ctx.chance(Math.max(0.15, 0.6 - (mine.bond || 0) / 150))) {
          const r = tradeAway(ctx, mine, ctx.data.theirs);
          return { icon: 'swap', title: '{a}自己走过去了', text: '{a}看了看你，又看了看{b}，然后走到了对面。\n对方把{b}的精灵球塞进你手里：「它自己选的，不赖我。」' + boxed(r) };
        }
        ctx.bond(mine, 12);
        return { icon: 'heart', title: '{a}躲到了你身后', text: '{a}一头钻进了你的背包，屁股露在外面。\n对方叹了口气，把{b}收了回去。' };
      },
      no(ctx) {
        const mine = findMon(ctx, ctx.data.mine);
        ctx.bond(mine, 8);
        ctx.vars.a = ctx.mn(mine);
        ctx.vars.duck = ctx.nm('054');
        return { title: '你没换', text: '你把{a}的精灵球揣回了口袋。\n对方没走，又在原地站了一个小时，问遍了每一个路过的人，还问了一只路过的{duck}。' };
      },
    },
  },
  {
    id: 'party_kid_trade',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 2,
    max: 1,
    when: (ctx) => ctx.alive.some((m) => SPECIES[m.sp].rarity === 1 && movable(ctx, m)),
    run(ctx) {
      const m = ctx.pick(ctx.alive.filter((x) => SPECIES[x.sp].rarity === 1 && movable(ctx, x)));
      const pool = SPECIES_LIST.filter((s) => !s.legendary && s.rarity === 3 && s.habitats.length);
      const theirs = formForTier(ctx.pick(pool).id, ctx.tier - 1);
      ctx.data.uid = m.uid;
      ctx.data.theirs = theirs;
      ctx.vars.a = ctx.mn(m);
      ctx.vars.b = ctx.nm(theirs);
      return {
        icon: 'cap',
        title: '小孩想用{b}换{a}',
        text: '一个小男孩盯着你的{a}，口水快滴到鞋上了：「我拿{b}跟你换！」\n他身后的爸爸拼命冲你摇头，摇得眼镜都歪了。',
        choices: [
          { key: 'yes', label: '换！' },
          { key: 'gift', label: '不用换，{a}送你' },
          { key: 'no', label: '摸摸他的头，拒绝' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        const r = tradeAway(ctx, m, ctx.data.theirs);
        ctx.vars.a = ctx.mn(m);
        ctx.vars.b = ctx.nm(ctx.data.theirs);
        return { icon: 'swap', title: '{a}换来了{b}', text: '小男孩抱着{a}转了三圈。\n他爸爸蹲在路边打电话：「……对，换了。……对，就是你抽奖抽到的那只。」' + boxed(r) };
      },
      gift(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '送给了路上的小孩');
        ctx.attrUp('charm', 2);
        ctx.vars.a = ctx.mn(m);
        return { icon: 'heart', title: '{a}送给了小男孩', text: `小男孩愣了两秒，「哇」的一声哭了。\n他爸爸冲你鞠了三个躬，把${ctx.give('nugget')}按进你手里：「拿着。你不知道你帮了我多大的忙。」` };
      },
      no: (ctx) => ({ title: '你摸了摸他的头', text: `小男孩撅着嘴走了。他爸爸跟在后面，回头冲你竖了个大拇指，又扔过来${ctx.give('potion')}。` }),
    },
  },

  // ═════════════ 离队 ═════════════
  {
    id: 'party_child',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    minCh: 2,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true }) && ctx.alive.length >= 3,
    run(ctx) {
      const m = ctx.member({ exclude: true });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'cross',
        title: '病床上的小女孩想要{m}',
        text: '镇医院三楼，一个腿上打着石膏的小女孩看见{m}，笑出了声。护士说她在这儿躺了两个月，天花板上的裂缝都数熟了。\n她妈妈搓着手开口：「她想要一只{m}。能不能……卖给我们？」',
        choices: [
          { key: 'give', label: '把{m}留给她' },
          { key: 'visit', label: '每天带{m}来看她' },
          { key: 'no', label: '「它不卖。」' },
        ],
      };
    },
    on: {
      give(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '留在了医院');
        ctx.attrUp('charm', 2);
        ctx.attrUp('luck');
        ctx.vars.m = ctx.mn(m);
        return { icon: 'heart', title: '{m}留在了病房', text: `你把精灵球放在她手心里，教她怎么按开关。她按了十几下，{m}出来进去了十几趟。\n她妈妈追到电梯口，往你怀里塞了${ctx.give('ultraball', 2)}。电梯门关上之前，你听见病房里还在按。` };
      },
      visit(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 10);
        ctx.attrUp('charm');
        ctx.vars.m = ctx.mn(m);
        return { icon: 'smile', title: '在镇上多住了三天', text: '每天下午三点，{m}准时出现在病房，把探病的水果吃掉一半。\n第三天，小女孩拄着拐杖走到了走廊尽头。护士说，这是她两个月来走得最远的一次。' };
      },
      no(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.vars.m = ctx.mn(m);
        return { title: '你带着{m}走了', text: `小女孩没哭。她从床头的果篮里挑了最大的一颗，放在{m}面前：「下次再来。」\n你得到了${ctx.give('berry')}。{m}没得到。` };
      },
    },
  },
  {
    id: 'party_family',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    minCh: 2,
    max: 1,
    when: (ctx) => ctx.alive.some((m) => fromWild(ctx, m)),
    run(ctx) {
      const m = ctx.pick(ctx.alive.filter((x) => fromWild(ctx, x)));
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      ctx.vars.w = ctx.nm(m.sp);
      return {
        icon: 'home',
        title: '{m}的老家来人了',
        text: '路边站出来七只野生的{w}，排成一排，齐刷刷地看着你队伍里那只。\n你的{m}看看它们，又看看你。',
        choices: [
          { key: 'go', label: '「去吧。」' },
          { key: 'stay', label: '把{m}抱起来' },
          { key: 'feed', label: '请它们吃顿饭' },
        ],
      };
    },
    on: {
      go(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '回了老家');
        ctx.attrUp('charm');
        ctx.attrUp('luck');
        ctx.vars.m = ctx.mn(m);
        return { icon: 'hand', title: '{m}回老家了', text: '{m}走出去几步，又折回来，在你脚边站了一会儿。\n然后它跟着另外七只钻进了路边的草丛。草丛晃了一分多钟才停。' };
      },
      stay(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 20);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'heart', title: '{m}留下了', text: '你把{m}抱了起来。七只里最大的那只盯了你很久，哼了一声，带着大家走了。\n那天晚上，{m}睡在了你的枕头边上。它平时睡脚边。' };
      },
      feed(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.bond(m, 10);
        ctx.vars.w = ctx.nm(m.sp);
        const n = ctx.run.bag.berry || 0;
        if (n > 0) {
          ctx.take('berry', n);
          return { icon: 'berry', title: '请老乡吃了顿饭', text: `八只{w}围成一圈，吃光了你的 ${n} 颗橙橙果。\n吃完，七只排着队走了。你的那只送到路口，自己跑了回来。` };
        }
        ctx.money(-300);
        return { icon: 'coin', title: '请老乡吃了顿饭', text: '你的背包里一颗树果都没有，只好去友好商店买了八个饭团，花了 300 金币。\n吃完，七只排着队走了。你的那只送到路口，自己跑了回来。' };
      },
    },
  },
  {
    id: 'party_love',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    minCh: 1,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true }),
    run(ctx) {
      const m = ctx.member({ exclude: true });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      ctx.vars.w = ctx.nm(m.sp);
      return {
        icon: 'smile',
        title: '{m}交了个朋友',
        text: `这几天一到傍晚，{m}就往同一片空地跑。你跟过去一看，它在和一只野生的{w}追着玩。\n${m.shiny ? '两只停下来并排站着。好在你那只的颜色不一样。' : '两只停下来并排站着的时候，你认不出哪只是你的。'}`,
        choices: [
          { key: 'both', label: '两只都带走' },
          { key: 'stay', label: '让{m}留下' },
          { key: 'pick', label: '认出自己那只' },
        ],
      };
    },
    on: {
      both(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        const r = ctx.addMon(m.sp, { bond: 40 });
        ctx.vars.w = ctx.nm(m.sp);
        return { icon: 'ball', title: '队伍里有了两只{w}', text: '野生的那只自己钻进了一颗空精灵球。\n从这天起，你每天至少拿错一次精灵球。' + boxed(r) };
      },
      stay(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '留下来陪朋友');
        ctx.attrUp('charm');
        ctx.vars.w = ctx.nm(m.sp);
        return { icon: 'flower', title: '{w}留在了空地', text: `你把它的精灵球挂在空地边的树杈上，万一哪天它想回来。\n走之前你又看了一眼，两只{w}还在追着玩。${m.shiny ? '闪光的那只跑在前面。' : '你还是分不出哪只是你的。'}` };
      },
      pick(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.vars.m = ctx.mn(m);
        ctx.vars.w = ctx.nm(m.sp);
        if (m.shiny) {
          ctx.bond(m, 10);
          return { icon: 'sparkle', title: '一眼就认出来了', text: '你的那只是闪光的。\n你也不知道自己刚才在犹豫什么。' };
        }
        if (ctx.chance(0.35 + (ctx.attr('wisdom') - 5) * 0.08)) {
          ctx.bond(m, 10);
          return { icon: 'heart', title: '没认错', text: '你蹲下来看了半天，挑了脸上沾着你午饭酱汁的那只。\n没认错。' };
        }
        ctx.removeMon(m, '被认错了');
        const r = ctx.addMon(m.sp, { bond: 20 });
        return { icon: 'swirl', title: '好像认错了', text: '你带走了一只{w}。走出三公里，它开始翻你的背包找吃的，翻得很熟练，就是不知道东西放在哪层。\n你的那只留在了空地上。它们俩大概也没分清。' + boxed(r) };
      },
    },
  },
  {
    id: 'party_runaway',
    type: 'travel',
    group: 'party',
    weight: 3,
    minCh: 2,
    max: 1,
    when: (ctx) => ctx.alive.length >= 3 && ctx.alive.some((m) => (m.bond || 0) < 25 && movable(ctx, m)),
    run(ctx) {
      const m = ctx.pick(ctx.alive.filter((x) => (x.bond || 0) < 25 && movable(ctx, x)));
      ctx.removeMon(m, '离家出走');
      ctx.run.gone.pop(); // 它还会回来，不记进离队名单
      ctx.set('runaway', m);
      ctx.vars.m = ctx.mn(m);
      return { icon: 'wind', title: '{m}离家出走了', text: '早上起来，{m}的精灵球开着，里面是空的。你的背包也开着，少了一袋吐司。\n宝可梦中心的护士说，天没亮就看见它出门了，走之前还冲她点了点头。' };
    },
  },
  {
    id: 'party_return',
    type: 'travel',
    group: 'party',
    weight: 8,
    when: (ctx) => !!ctx.flag('runaway'),
    run(ctx) {
      const m = ctx.flag('runaway');
      ctx.set('runaway', null);
      m.bond = 70;
      const full = ctx.run.party.length >= 6;
      if (full) ctx.run.box.push(m);
      else ctx.run.party.push(m);
      ctx.vars.m = ctx.mn(m);
      const fee = ctx.money(-300);
      return {
        icon: 'heart',
        title: '在面包店找到了{m}',
        text: `你在{town}的面包店门口找到了{m}。它胖了一圈，身上系着一条小围裙。\n老板说它在这儿白吃了一个星期，顺便帮忙看店。他递过来一张单子：「它吃的，你付一半。」一半是 ${fee} 金币。${full ? '\n队伍满了，{m}被送到了{prof}那里。' : ''}`,
      };
    },
  },

  // ═════════════ 培育屋 ═════════════
  {
    id: 'party_daycare',
    type: 'travel',
    group: 'party',
    weight: 3,
    minCh: 1,
    maxCh: 6,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true }),
    run(ctx) {
      const m = ctx.member({ exclude: true });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'home',
        title: '路边的培育屋',
        text: '培育屋门口坐着个大爷，在剥花生。院子里跑着十几只宝可梦，没有一只是他的。\n「寄养一只吧。下回路过来领，说不定有惊喜。」',
        choices: daycareChoices(ctx, true),
      };
    },
    on: {
      leave(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '寄养');
        ctx.run.gone.pop(); // 下一章会送回来
        ctx.set('daycare', m);
        ctx.set('daycareCh', ctx.tier + 1);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'home', title: '{m}留在了培育屋', text: '大爷接过精灵球，在登记本上写下它的名字，写错了一个字。\n「放心，错不了。」他把球往院子里一扔，接着剥花生。' };
      },
      ask(ctx) {
        ctx.achieve('daycare');
        ctx.set('daycareAsked');
        const m = findMon(ctx, ctx.data.uid);
        ctx.vars.m = ctx.mn(m);
        return {
          icon: 'egg',
          title: '大爷不剥花生了',
          text: '大爷剥花生的手停了。\n「小孩子别问。」\n过了一会儿，他又补了一句：「它们自己会有的。」然后起身去浇花。浇的是一盆仙人掌，浇了三遍。',
          choices: daycareChoices(ctx, false).filter((c) => m || c.key !== 'leave'),
        };
      },
      no: () => ({ title: '你谢过了大爷', text: '「行，感情好。」大爷又剥开一颗花生。\n你走出两百米，他已经站到了门口，盯着路。听说他每天都这么站着，站了四十年。' }),
    },
  },
  {
    id: 'party_daycare_back',
    type: 'travel',
    group: 'party',
    weight: 30,
    when: (ctx) => !!ctx.flag('daycare') && ctx.tier >= (ctx.flag('daycareCh') || 0),
    run(ctx) {
      const m = ctx.flag('daycare');
      ctx.set('daycare', null);
      m.bond = Math.min(100, (m.bond || 0) + 20);
      const full = ctx.run.party.length >= 6;
      if (full) ctx.run.box.push(m);
      else ctx.run.party.push(m);
      ctx.vars.m = ctx.mn(m);
      ctx.train(1);
      let text = full
        ? '培育屋把{m}送回来了。队伍是满的，它被直接送去了{prof}那里，到了先翻博士的冰箱。'
        : '培育屋托人把{m}送回来了。它胖了两圈，回来先翻你的背包。';
      text += '\n大爷还捎来一张训练计划，全队照着练了两天。';
      if (hasFamily(m.sp) && ctx.chance(0.6)) {
        const r = ctx.addMon(baseOf(m.sp), { origin: 'egg', egg: 3, bond: 50 });
        text += `\n还有一颗蛋，附着字条：「我们也不知道这蛋是哪来的。早上起来它就在那儿了。」${ctx.flag('daycareAsked') ? '背面写着：「别问。」' : ''}${boxed(r)}`;
      }
      return { icon: 'home', title: '{m}从培育屋回来了', text };
    },
  },

  // ═════════════ 蛋 ═════════════
  {
    id: 'party_egg_gift',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    max: 1,
    run(ctx) {
      const pool = SPECIES_LIST.filter((s) => !s.legendary && stageOf(s.id) === 1 && hasFamily(s.id) && s.rarity >= 2 && s.habitats.length);
      ctx.data.sp = ctx.pick(pool).id;
      return {
        icon: 'bike',
        title: '骑车绕圈的大哥',
        text: '一个大哥骑着自行车从你面前经过，这是第十二趟了。后座绑着一个纸箱，箱子里全是蛋。\n他停下来擦了擦汗：「我在孵一只完美的。这些不合格，你要不要拿一颗？」',
        choices: [
          { key: 'yes', label: '拿一颗' },
          { key: 'ask', label: '问：「哪里不合格？」' },
          { key: 'no', label: '「我照顾不过来。」' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const r = ctx.addMon(ctx.data.sp, { origin: 'egg', egg: 3, bond: 50 });
        return { icon: 'egg', title: '得到了一颗蛋', text: '你挑了最上面那颗，还是热的。\n大哥说：「放心，除了数值，它什么都好。」说完蹬上车，骑进了第十三趟。' + boxed(r) };
      },
      ask(ctx) {
        ctx.attrUp('wisdom');
        const r = ctx.addMon(ctx.data.sp, { origin: 'egg', egg: 3, bond: 50 });
        return { icon: 'egg', title: '听了二十分钟课', text: '他讲了二十分钟，说了四十一次「个体值」。你只听懂了一个词：「性格」。\n讲完，他往你怀里放了一颗蛋，算是听课的奖励。' + boxed(r) };
      },
      no: () => ({ title: '你没要', text: '「没事。」大哥蹬上车，「后面还有两百一十一个。」' }),
    },
  },

  // ═════════════ 不想走了 ═════════════
  {
    id: 'party_stay_place',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 3,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true, filter: (m) => likesHere(ctx, m) }),
    run(ctx) {
      const m = ctx.member({ exclude: true, filter: (x) => likesHere(ctx, x) });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'sun',
        title: '{m}不想走了',
        text: '{m}在{place}找到一块晒得到太阳的石头，在上面躺了一上午。\n该出发了。你叫了它两声，它翻了个身，背对着你。',
        choices: [
          { key: 'let', label: '让它留在这儿' },
          { key: 'snack', label: '拆一包薯片' },
          { key: 'lie', label: '陪它躺一下午' },
        ],
      };
    },
    on: {
      let(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        if (!m) return missing();
        ctx.removeMon(m, '留在了喜欢的地方');
        ctx.attrUp('charm');
        ctx.vars.m = ctx.mn(m);
        let side = '';
        if (ctx.has('berry', 2)) {
          ctx.take('berry', 2);
          side = '，旁边摆了两颗橙橙果';
        }
        return { icon: 'mountain', title: '{m}留在了{place}', text: `你把它的精灵球放在石头边上${side}。\n走到路口的时候，石头上还是一个背影。` };
      },
      snack(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 8);
        ctx.vars.m = ctx.mn(m);
        return { title: '{m}跟上来了', text: '包装袋响了第一声，{m}已经站在你脚边了。\n你们一起出发。那包薯片，你吃到了三片。' };
      },
      lie(ctx) {
        const m = findMon(ctx, ctx.data.uid);
        ctx.bond(m, 12);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'sun', title: '晒了一下午太阳', text: '你在石头的另一半躺下，醒来的时候太阳已经下山了。\n你的脸晒成了两个颜色，左边红，右边白。{m}倒是愿意走了。' };
      },
    },
  },

  // ═════════════ 队伍里的鸡毛蒜皮 ═════════════
  {
    id: 'party_quarrel',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    minCh: 1,
    max: 1,
    when: (ctx) => ctx.alive.length >= 2,
    run(ctx) {
      const [a, b] = ctx.shuffle(ctx.alive).slice(0, 2);
      ctx.data.a = a.uid;
      ctx.data.b = b.uid;
      ctx.vars.a = ctx.mn(a);
      ctx.vars.b = ctx.mn(b);
      return {
        icon: 'angry',
        title: '{a}和{b}吵起来了',
        text: '为了最后一块蛋糕，{a}和{b}已经对峙了十分钟。谁也没动，谁也没让。\n蛋糕在中间，奶油开始化了。',
        choices: [
          { key: 'split', label: '把蛋糕切成两半' },
          { key: 'eat', label: '自己吃掉蛋糕' },
          ctx.tflag('whisperer') ? { key: 'listen', label: '听听它们在吵什么' } : { key: 'duel', label: '比一场，赢的吃' },
        ],
      };
    },
    on: {
      split(ctx) {
        ctx.vars.a = ctx.mn(findMon(ctx, ctx.data.a));
        ctx.vars.b = ctx.mn(findMon(ctx, ctx.data.b));
        return { icon: 'angry', title: '又吵起来了', text: '你把蛋糕切成两半。两只各拿走一半，看了看对方那半，又对峙上了。\n这回吵的是谁那半大。' };
      },
      eat(ctx) {
        const a = findMon(ctx, ctx.data.a);
        const b = findMon(ctx, ctx.data.b);
        ctx.bond(a, -3);
        ctx.bond(b, -3);
        ctx.vars.a = ctx.mn(a);
        ctx.vars.b = ctx.mn(b);
        return { icon: 'bowl', title: '你吃掉了蛋糕', text: '你当着它们的面，把蛋糕吃了。\n{a}和{b}第一次站到了同一边。那天晚上，你的睡袋里多了一块石头。' };
      },
      duel(ctx) {
        const pair = ctx.shuffle([findMon(ctx, ctx.data.a), findMon(ctx, ctx.data.b)]);
        const [w, l] = pair;
        ctx.bond(w, 5);
        ctx.bond(l, -2);
        ctx.vars.w = ctx.mn(w);
        ctx.vars.l = ctx.mn(l);
        return { icon: 'swords', title: '{w}赢了', text: '比了三个回合，{w}赢了。它吃蛋糕的时候，一直盯着{l}吃。\n{l}转身去把你的牙刷舔了一遍。' };
      },
      listen(ctx) {
        const a = findMon(ctx, ctx.data.a);
        const b = findMon(ctx, ctx.data.b);
        ctx.bond(a, 3);
        ctx.bond(b, 3);
        return { icon: 'bubble', title: '你听懂了它们在吵什么', text: '它们在吵三天前的一个布丁，到底是谁先吃的。\n那个布丁是你的。你一直以为是{rival}偷的。' };
      },
    },
  },
  {
    id: 'party_snack',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    max: 1,
    when: (ctx) => ctx.alive.length >= 2,
    run(ctx) {
      const glutton = ctx.alive.find((m) => GLUTTONS.includes(m.sp));
      let c = glutton || ctx.pick(ctx.alive);
      // 嘴边粘着米粒的那只：有卡比兽在的时候一定是替罪的，没有的时候四成就是它
      let a = ctx.pick(ctx.alive.filter((m) => m !== c));
      if (!glutton && ctx.chance(0.4)) a = c;
      ctx.data.c = c.uid;
      ctx.data.a = a.uid;
      ctx.vars.c = ctx.mn(c);
      ctx.vars.a = ctx.mn(a);
      const poor = ctx.run.money < 300;
      return {
        icon: 'bowl',
        title: '便当被偷吃了',
        text: `你打开便当盒，里面只剩一根牙签。\n全队站成一排。{a}的嘴边粘着一粒米。${glutton ? '队伍里还站着{c}。' : ''}`,
        choices: [
          { key: 'blame', label: '「是{a}吧。」' },
          { key: 'mouth', label: '让大家张嘴' },
          { key: 'buy', label: '再买一份（300 金币）', disabled: poor, note: poor ? '钱不够' : '' },
        ],
      };
    },
    on: {
      blame(ctx) {
        const a = findMon(ctx, ctx.data.a);
        ctx.vars.a = ctx.mn(a);
        ctx.vars.c = ctx.mn(findMon(ctx, ctx.data.c));
        if (ctx.data.a === ctx.data.c) return { icon: 'bowl', title: '破案了', text: '{a}打了个嗝，是咖喱味的。\n证据确凿。它被罚明天没有零食。' };
        ctx.bond(a, -5);
        return { icon: 'angry', title: '冤枉了{a}', text: '{a}把那粒米舔掉，转过身去，一下午没理你。\n后来你才知道，便当是{c}吃的。{a}只分到了一粒。' };
      },
      mouth(ctx) {
        ctx.attrUp('wisdom');
        ctx.vars.c = ctx.mn(findMon(ctx, ctx.data.c));
        return { icon: 'eye', title: '让全队张嘴', text: '你让全队排队张嘴。{c}的嘴里还塞着半个饭团。\n{c}当着你的面咽了下去，又张开嘴给你看：没有了。' };
      },
      buy(ctx) {
        ctx.money(-300);
        ctx.vars.c = ctx.mn(findMon(ctx, ctx.data.c));
        return { icon: 'coin', title: '又买了一份', text: '你又买了一份，放在身边，低头系了个鞋带。\n抬起头来，盒子里只剩一根牙签。这回你看见了，是{c}。' };
      },
    },
  },
  {
    id: 'party_wreck',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 1,
    max: 1,
    run(ctx) {
      const m = ctx.pick(ctx.alive);
      const cost = 500 + 100 * ctx.tier;
      ctx.data.uid = m.uid;
      ctx.data.cost = cost;
      ctx.vars.m = ctx.mn(m);
      const poor = ctx.run.money < cost;
      return {
        icon: 'home',
        title: '房间被拆了',
        text: '你在宝可梦中心的客房睡了一觉。醒来的时候，窗帘少了一半，枕头里的棉花铺了一地，墙上多了一个洞。\n洞的形状很像{m}。',
        choices: [
          { key: 'pay', label: `赔钱（${cost} 金币）`, disabled: poor, note: poor ? '钱不够' : '' },
          { key: 'blame', label: '说是野生宝可梦干的' },
          { key: 'fix', label: '带全队一起修' },
        ],
      };
    },
    on: {
      pay(ctx) {
        ctx.money(-ctx.data.cost);
        ctx.vars.m = ctx.mn(findMon(ctx, ctx.data.uid));
        return { icon: 'coin', title: `赔了 ${ctx.data.cost} 金币`, text: '护士小姐收了钱，开了一张发票，抬头写的是{m}。\n她说这礼拜你是第三间，前两间是{rival}住的。' };
      },
      blame(ctx) {
        ctx.vars.m = ctx.mn(findMon(ctx, ctx.data.uid));
        if (ctx.chance(0.3 + (ctx.attr('charm') - 5) * 0.06)) {
          return { icon: 'smile', title: '护士小姐信了', text: '「最近的野生宝可梦是挺凶的。」护士小姐点点头，看了{m}一眼，没说话。\n她在你的住宿登记卡上画了一个小小的叉。' };
        }
        ctx.money(-ctx.data.cost);
        return { icon: 'eye', title: '严丝合缝', text: `护士小姐没说话，把{m}举起来，对着墙上的洞比了比。\n严丝合缝。你赔了 ${ctx.data.cost} 金币，还写了一份八百字的检讨。` };
      },
      fix(ctx) {
        ctx.bondAll(3);
        const half = ctx.money(-Math.floor(ctx.data.cost / 2));
        return { icon: 'dumbbell', title: '全队修了一下午', text: `你补墙，全队往枕头里塞棉花。修完以后，枕头胖了一倍，地上的棉花一点没少。\n护士小姐看了很久，收了你 ${half} 金币，是一半的钱。` };
      },
    },
  },
  {
    id: 'party_brawl',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    minCh: 1,
    max: 1,
    run(ctx) {
      const x = ctx.wild();
      ctx.data.x = x;
      ctx.vars.x = ctx.nm(x);
      return {
        icon: 'swords',
        title: '{lead}跟别人家的打起来了',
        text: '公园里，{lead}和一只别人家的{x}为了一个飞盘扭成了一团。\n{x}的主人是个烫卷发的阿姨，举着保温杯喊：「我们家{x}从来不咬人的！」',
        choices: [
          { key: 'pull', label: '冲进去拉架' },
          { key: 'fight', label: '「那就正式打一场。」', tag: '战斗' },
          { key: 'sorry', label: '道歉，把飞盘让了' },
        ],
      };
    },
    on: {
      pull(ctx) {
        ctx.attrUp('courage');
        ctx.vars.x = ctx.nm(ctx.data.x);
        return { icon: 'wind', title: '你被扔了出来', text: '你冲进去，三秒钟以后被扔了出来，头发里全是草。\n阿姨把你扶起来，给你倒了一杯保温杯里的枸杞茶。{x}和{lead}还在打。' };
      },
      fight(ctx) {
        const x = ctx.data.x;
        const name = SPECIES[x].name;
        ctx.vars.x = ctx.nm(x);
        ctx.battle(
          {
            kind: 'trainer',
            prize: 100 * (ctx.tier + 1),
            countLoss: false,
            foe: {
              name: '卷发阿姨',
              team: [{ sp: x, lvl: Math.max(3, ctx.lvl - 1) }],
              ai: 'basic',
              intro: `我们家${name}从来不咬人的！`,
              winLine: '……它平时真的不咬人。',
              loseLine: '你看，它就是爱玩。',
            },
          },
          { win: 'won', lose: 'lost' },
        );
        return { kind: 'trainer', title: '阿姨放下了保温杯', text: '「行啊，小朋友。」\n她把袖子撸到了胳膊肘。' };
      },
      won(ctx) {
        ctx.bond(ctx.lead(), 5);
        ctx.vars.x = ctx.nm(ctx.data.x);
        return { icon: 'trophy', title: '飞盘归你了', text: '阿姨把{x}收回球里，叹了口气：「平时真不咬人。」\n她把飞盘还给了你。飞盘上有两排牙印，都不是{lead}的。' };
      },
      lost(ctx) {
        ctx.vars.x = ctx.nm(ctx.data.x);
        return { icon: 'phone', title: '阿姨要给你看照片', text: '阿姨赢了，非要给你看她手机里的照片。一共三百多张，全是{x}。\n你看到第四十张的时候，天黑了。' };
      },
      sorry(ctx) {
        ctx.attrUp('charm');
        ctx.vars.x = ctx.nm(ctx.data.x);
        return { title: '你把飞盘让了', text: '{x}带着飞盘走了，{lead}在后面瞪了它一路。\n阿姨塞给你两颗奶糖，说你家孩子懂事。说的是你。' };
      },
    },
  },
  {
    id: 'party_jealous',
    type: 'travel',
    group: 'party',
    weight: 3,
    minCh: 1,
    max: 1,
    when: (ctx) => !!jealousPair(ctx),
    run(ctx) {
      const [old, neo] = jealousPair(ctx);
      ctx.data.o = old.uid;
      ctx.data.n = neo.uid;
      ctx.vars.o = ctx.mn(old);
      ctx.vars.n = ctx.mn(neo);
      return {
        icon: 'angry',
        title: '{o}在吃{n}的醋',
        text: '自从{n}入队，{o}每顿饭都要挤在你左手边吃。\n今天早上，{n}的精灵球不见了。你在{o}身子底下找到了它，已经焐热了。',
        choices: [
          { key: 'first', label: '以后先给{o}盛饭' },
          { key: 'both', label: '一边抱一只' },
          { key: 'talk', label: '跟{o}讲道理' },
        ],
      };
    },
    on: {
      first(ctx) {
        const o = findMon(ctx, ctx.data.o);
        const n = findMon(ctx, ctx.data.n);
        ctx.bond(o, 6);
        ctx.bond(n, -3);
        ctx.vars.o = ctx.mn(o);
        ctx.vars.n = ctx.mn(n);
        return { icon: 'bowl', title: '{o}先吃', text: '从这天起，开饭先给{o}盛。{o}不闹了。\n第二天，{n}的精灵球回到了原处，被擦得锃亮。' };
      },
      both(ctx) {
        const o = findMon(ctx, ctx.data.o);
        const n = findMon(ctx, ctx.data.n);
        ctx.bond(o, 4);
        ctx.bond(n, 4);
        ctx.vars.o = ctx.mn(o);
        ctx.vars.n = ctx.mn(n);
        return { icon: 'heart', title: '一边一只', text: '你左手抱{o}，右手抱{n}。两只隔着你的肚子较了一晚上劲。\n第二天早上，你的两条胳膊都抬不起来了。' };
      },
      talk(ctx) {
        ctx.vars.o = ctx.mn(findMon(ctx, ctx.data.o));
        ctx.vars.n = ctx.mn(findMon(ctx, ctx.data.n));
        return { icon: 'drop', title: '道理讲完了', text: '你蹲下来讲了十分钟道理：先来后到，大家都是一家人。\n{o}认真听完，把{n}的精灵球推进了水沟。你捞了半个小时。' };
      },
    },
  },

  // ═════════════ 家里来的 ═════════════
  {
    id: 'party_grandma',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 1,
    max: 1,
    run(ctx) {
      const lead = ctx.lead();
      // 奶奶管所有宝可梦都叫皮卡丘。真是皮卡丘的话，叫小黄狗
      ctx.data.gm = lead && lead.sp === '025' ? '小黄狗' : '皮卡丘';
      ctx.vars.gm = ctx.data.gm;
      return {
        icon: 'phone',
        title: '奶奶打来视频电话',
        text: '屏幕上是奶奶的鼻孔，持续了两分钟。然后画面一转，变成了天花板。\n天花板里传来奶奶的声音：「乖孙，让奶奶看看你的{gm}！」',
        choices: [
          { key: 'fix', label: '「奶奶，它叫{lead}。」' },
          { key: 'yes', label: '「对，它就是{gm}。」' },
          { key: 'hand', label: '把手机递给{lead}' },
        ],
      };
    },
    on: {
      fix(ctx) {
        ctx.vars.gm = ctx.data.gm;
        const m = ctx.money(200);
        return { icon: 'coin', title: '奶奶记住了', text: `「哦，{gm}。」奶奶点点头。你又纠正了三遍，她点了三遍头。\n挂了电话，她转来 ${m} 金币，备注：给{gm}买点好吃的。` };
      },
      yes(ctx) {
        ctx.vars.gm = ctx.data.gm;
        ctx.bond(ctx.lead(), -5);
        return { title: '奶奶信了', text: '「哎哟，{gm}长得真别致。」奶奶把脸凑近屏幕，又只剩鼻孔了。\n{lead}听完了全程。挂了电话，它走到镜子前面，看了自己很久。' };
      },
      hand(ctx) {
        ctx.bond(ctx.lead(), 5);
        return { icon: 'heart', title: '{lead}和奶奶聊上了', text: `{lead}对着屏幕叫了一声，奶奶也学着叫了一声。两边聊了二十分钟，你一句话没插上。\n三天后，奶奶给{lead}寄来了${ctx.give('berry', 3)}，没有你的份。` };
      },
    },
  },
  {
    id: 'party_parcel',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 2,
    max: 1,
    run(ctx) {
      const got = ctx.give('potion', 2);
      return {
        icon: 'gift',
        title: '妈妈寄来一个包裹',
        text: `宝可梦中心的护士递给你一个纸箱，上面用马克笔写着：「{player}收　易碎　别压」。\n里面有一件毛衣、${got}和一张纸条：「毛衣是给{lead}织的，尺寸是看电视猜的。」`,
        choices: [
          { key: 'wear', label: '给{lead}穿上毛衣' },
          { key: 'call', label: '打电话谢谢妈妈' },
          { key: 'sell', label: '把毛衣拿去二手店' },
        ],
      };
    },
    on: {
      wear(ctx) {
        ctx.bond(ctx.lead(), 5);
        return { icon: 'heart', title: '{lead}穿上了毛衣', text: '{lead}钻进毛衣，只露出一只眼睛。\n它就这样走了一整天，撞了两次电线杆，不肯脱。' };
      },
      call(ctx) {
        ctx.vars.doll = ctx.nm('143');
        return { icon: 'phone', title: '给妈妈打了电话', text: '「收到啦？毛衣合身吧？」\n「对了，你存在家里的压岁钱，我给你买了个{doll}玩偶，跟真的一样大。你的床放不下了，搬到阳台上了。」' };
      },
      sell(ctx) {
        const m = ctx.money(100);
        return { icon: 'coin', title: `毛衣卖了 ${m} 金币`, text: `二手店老板拎起毛衣看了半天：「这是给什么穿的？」你说不知道。\n他给了你 ${m} 金币。第二天你路过，毛衣挂在橱窗里，标价 1200。` };
      },
    },
  },
];
