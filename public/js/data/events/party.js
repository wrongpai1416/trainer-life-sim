// 队伍变化事件：交换、送养、离队、寄养、捡蛋……
import { SPECIES, SPECIES_LIST } from '../species.js';
import { stageOf, hasFamily, baseOf, formForTier } from '../../core/monster.js';

const byUid = (ctx, uid) => ctx.run.party.find((m) => m.uid === uid);

export const PARTY_EVENTS = [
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
      ctx.vars.a = ctx.mn(mine);
      ctx.vars.b = ctx.nm(theirs);
      return {
        icon: 'swap',
        title: '有人想用{b}换你的{a}',
        text: ctx.pick([
          '一个戴帽子的训练家盯着你的{a}看了半天：「我一直想要一只{a}！用我的{b}跟你换，怎么样？」',
          '精灵驿站里，一个外地来的女孩小声问你：「我的{b}想去旅行，你的{a}想不想留在这里？我们换一下好不好？」',
        ]),
        choices: [
          { key: 'yes', label: '交换！' },
          { key: 'no', label: '{a}是我重要的伙伴' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const mine = byUid(ctx, ctx.data.mine);
        if (!mine) return { title: '交换取消了', text: '对方等不及先走了。' };
        const idx = ctx.run.party.indexOf(mine);
        ctx.removeMon(mine, '交换');
        const r = ctx.addMon(ctx.data.theirs, { origin: 'trade', bond: 30 });
        const p = ctx.run.party;
        const j = p.indexOf(r.mon);
        if (j >= 0 && idx >= 0) {
          p.splice(j, 1);
          p.splice(idx, 0, r.mon);
        }
        ctx.vars.a = ctx.nm(mine.sp);
        ctx.vars.b = ctx.nm(ctx.data.theirs);
        return { icon: 'swap', title: '{a}换成了{b}', text: `交换完成。{a}被新主人抱在怀里，回头看了你一眼。\n{b}有点紧张地站在你面前。以后请多指教了。${r.text ? '\n' + r.text : ''}` };
      },
      no(ctx) {
        const mine = byUid(ctx, ctx.data.mine);
        ctx.bond(mine, 10);
        ctx.vars.a = ctx.mn(mine);
        return { title: '你拒绝了交换', text: '{a}好像听懂了，蹭着你的腿不肯离开。' };
      },
    },
  },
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
        title: '病床上的小女孩喜欢{m}',
        text: '镇上的医院里，一个住院很久的小女孩一看到{m}就笑了。护士说，她已经很久没有笑过了。\n小女孩的妈妈犹豫着开口：「能不能……让它陪陪她？」',
        choices: [
          { key: 'give', label: '把{m}留给她' },
          { key: 'visit', label: '每天带{m}来看她' },
          { key: 'no', label: '对不起……' },
        ],
      };
    },
    on: {
      give(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '送给了小女孩');
        ctx.attrUp('charm', 2);
        ctx.attrUp('luck');
        ctx.set('kindHeart');
        ctx.vars.m = ctx.nm(m.sp);
        return { icon: 'heart', title: '{m}留在了小女孩身边', text: `你把{m}的精灵球放在了小女孩的手心里。{m}跳上病床，蜷在她身边。\n走出医院的时候，小女孩的妈妈追出来，塞给你${ctx.give('ultraball', 2)}。你没有回头，怕自己会哭。` };
      },
      visit(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.bond(m, 10);
        ctx.attrUp('charm');
        ctx.vars.m = ctx.mn(m);
        return { icon: 'smile', title: '陪小女孩玩了三天', text: '你在镇上多住了三天，每天都带{m}去医院。第三天，小女孩已经能下床走路了。' };
      },
      no(ctx) {
        ctx.vars.m = ctx.mn(byUid(ctx, ctx.data.uid));
        return { title: '你带着{m}离开了', text: '小女孩冲你们挥了挥手。{m}在门口站了很久。' };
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
    when: (ctx) => ctx.alive.some((m) => m.origin === 'wild' && m.metCh < ctx.tier),
    run(ctx) {
      const list = ctx.alive.filter((m) => m.origin === 'wild' && m.metCh < ctx.tier && m.uid !== ctx.run.starterUid);
      const m = ctx.pick(list);
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'home',
        title: '{m}的族群在呼唤它',
        text: '一群和{m}同族的野生精灵出现在路边，冲着它叫个不停。{m}看看它们，又看看你。',
        choices: [
          { key: 'go', label: '「去吧，回到它们身边。」' },
          { key: 'stay', label: '轻轻抱住{m}' },
        ],
      };
    },
    on: {
      go(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '回到了族群');
        ctx.attrUp('charm');
        ctx.attrUp('luck');
        ctx.vars.m = ctx.nm(m.sp);
        return { icon: 'hand', title: '{m}回到了族群', text: '{m}走了几步，又跑回来用头顶了顶你的手。然后它转过身，跟着族群消失在了远方。' };
      },
      stay(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.bond(m, 20);
        ctx.vars.m = ctx.mn(m);
        return { icon: 'heart', title: '{m}选择了留下', text: '{m}在你怀里待了一会儿，冲族群叫了一声。族群慢慢走远了。从那以后，{m}再也没有离开过你半步。' };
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
      ctx.data.mate = m.sp;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'heart',
        title: '{m}好像恋爱了',
        text: '这两天{m}总是心不在焉的。你跟着它走了一段，发现它在和一只野生的同族互相蹭脑袋。',
        choices: [
          { key: 'both', label: '把它的另一半也带上', disabled: ctx.run.party.length >= 6 && ctx.run.box.length > 30 },
          { key: 'stay', label: '让{m}留下来' },
          { key: 'away', label: '「我们该走了。」' },
        ],
      };
    },
    on: {
      both(ctx) {
        const r = ctx.addMon(ctx.data.mate, { bond: 40 });
        ctx.vars.m = ctx.nm(ctx.data.mate);
        return { icon: 'heart', title: '队伍里多了一对小情侣', text: `野生的{m}开心地钻进了精灵球。从此你的队伍里有了两只{m}，走路都是挨着的。${r.text ? '\n' + r.text : ''}` };
      },
      stay(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '找到了另一半');
        ctx.attrUp('charm');
        ctx.vars.m = ctx.nm(m.sp);
        return { icon: 'flower', title: '{m}找到了属于它的地方', text: '你把{m}的精灵球打开，放在了那片草地上。两只{m}并排站着，目送你离开。' };
      },
      away(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.bond(m, -10);
        ctx.vars.m = ctx.mn(m);
        return { title: '{m}跟着你走了', text: '{m}一步三回头。接下来好几天，它都不太愿意跟你说话。' };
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
    when: (ctx) => ctx.alive.some((m) => m.bond < 25 && m.uid !== ctx.run.starterUid && !SPECIES[m.sp].legendary && m.origin !== 'legacy') && ctx.alive.length >= 3,
    run(ctx) {
      const m = ctx.pick(ctx.alive.filter((x) => x.bond < 25 && x.uid !== ctx.run.starterUid && !SPECIES[x.sp].legendary && x.origin !== 'legacy'));
      ctx.removeMon(m, '离家出走');
      ctx.run.gone.pop();
      ctx.set('runaway', m);
      ctx.vars.m = ctx.nm(m.sp);
      return { icon: 'wind', title: '{m}离家出走了', text: '早上醒来，{m}的精灵球空空的。地上留着一串小小的脚印，通向你们来时的路。\n你是不是太久没有好好陪它了？' };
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
      if (ctx.run.party.length < 6) ctx.run.party.push(m);
      else ctx.run.box.push(m);
      ctx.vars.m = ctx.mn(m);
      return { icon: 'heart', title: '{m}回来了', text: '你在精灵驿站门口看到了一个熟悉的身影。{m}浑身脏兮兮的，嘴里叼着一朵花，放在了你的脚边。\n「……欢迎回来。」' };
    },
  },
  {
    id: 'party_daycare',
    type: 'travel',
    group: 'party',
    weight: 3,
    minCh: 1,
    maxCh: 6,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true }) && ctx.alive.length >= 3,
    run(ctx) {
      const m = ctx.member({ exclude: true });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'home',
        title: '路边的精灵寄养屋',
        text: '寄养屋的老爷爷正在院子里晒太阳：「要不要把精灵寄放在我这里？我会好好照顾它的。下次你路过的时候，它说不定会给你个惊喜。」',
        choices: [
          { key: 'leave', label: '把{m}寄放在这里' },
          { key: 'no', label: '大家都要一起走' },
        ],
      };
    },
    on: {
      leave(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '寄养');
        ctx.run.gone.pop();
        ctx.set('daycare', m);
        ctx.set('daycareCh', ctx.tier + 1);
        ctx.vars.m = ctx.nm(m.sp);
        return { icon: 'home', title: '{m}留在了寄养屋', text: '老爷爷摸了摸{m}的头：「放心去吧。」{m}在院子里打了个滚，好像还挺喜欢这里。' };
      },
      no: () => ({ title: '你谢绝了老爷爷', text: '「哈哈，感情真好啊。」老爷爷笑着摆了摆手。' }),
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
      if (ctx.run.party.length < 6) ctx.run.party.push(m);
      else ctx.run.box.push(m);
      ctx.vars.m = ctx.mn(m);
      let extra = '';
      if (hasFamily(m.sp) && ctx.chance(0.6)) {
        const r = ctx.addMon(baseOf(m.sp), { origin: 'egg', egg: 3, bond: 50 });
        extra = `\n老爷爷还神秘兮兮地递给你一颗蛋：「这个……是它在这里交到朋友以后的事了。」${r.text ? '\n' + r.text : ''}`;
      }
      ctx.train(1);
      return { icon: 'home', title: '寄养屋的老爷爷托人把{m}送回来了', text: `{m}胖了一圈，精神也好多了。看来在寄养屋过得很开心。全队听说以后，训练的劲头都更足了。${extra}` };
    },
  },
  {
    id: 'party_egg_gift',
    type: 'travel',
    group: 'party',
    weight: 2.5,
    max: 1,
    run(ctx) {
      const pool = SPECIES_LIST.filter((s) => !s.legendary && stageOf(s.id) === 1 && hasFamily(s.id) && s.rarity >= 2 && s.habitats.length);
      const sp = ctx.pick(pool).id;
      ctx.data.sp = sp;
      return {
        icon: 'egg',
        title: '有人想送你一颗蛋',
        text: '一位饲育家阿姨抱着一颗蛋：「我家精灵生得太多了，实在养不过来。你愿意带走一颗吗？」',
        choices: [
          { key: 'yes', label: '我会好好照顾它的' },
          { key: 'no', label: '我照顾不过来' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const r = ctx.addMon(ctx.data.sp, { origin: 'egg', egg: 3, bond: 50 });
        return { icon: 'egg', title: '得到了一颗精灵蛋', text: `蛋壳上有淡淡的花纹，摸起来暖暖的。阿姨说：「多跟它说说话，它能听见的。」${r.text ? '\n' + r.text : ''}` };
      },
      no: () => ({ title: '你婉拒了', text: '阿姨笑着说：「没关系，总会有人要的。」' }),
    },
  },
  {
    id: 'party_stay_place',
    type: 'travel',
    group: 'party',
    weight: 2,
    minCh: 3,
    max: 1,
    when: (ctx) => !!ctx.member({ exclude: true, filter: (m) => SPECIES[m.sp].habitats.some((h) => ctx.seg.habitats.includes(h)) }),
    run(ctx) {
      const m = ctx.member({ exclude: true, filter: (x) => SPECIES[x.sp].habitats.some((h) => ctx.seg.habitats.includes(h)) });
      ctx.data.uid = m.uid;
      ctx.vars.m = ctx.mn(m);
      return {
        icon: 'mountain',
        title: '{m}不想走了',
        text: `${ctx.seg.place}的风景太美了。{m}在这里跑来跑去，玩得比任何时候都开心。要出发的时候，它站在原地，一动不动。`,
        choices: [
          { key: 'let', label: '让它留在这里吧' },
          { key: 'call', label: '叫它的名字' },
        ],
      };
    },
    on: {
      let(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '留在了喜欢的地方');
        ctx.attrUp('charm');
        ctx.vars.m = ctx.nm(m.sp);
        return { icon: 'mountain', title: '{m}留在了它喜欢的地方', text: '你冲它挥了挥手。它也冲你叫了一声，然后转身跑进了风景里。' };
      },
      call(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.bond(m, 8);
        ctx.vars.m = ctx.mn(m);
        return { title: '{m}跑回来了', text: '你喊了一声，{m}耳朵一动，飞快地跑回你身边。看来比起风景，它更喜欢你。' };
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
    when: (ctx) => ctx.alive.some((m) => SPECIES[m.sp].rarity === 1 && m.uid !== ctx.run.starterUid),
    run(ctx) {
      const m = ctx.pick(ctx.alive.filter((x) => SPECIES[x.sp].rarity === 1 && x.uid !== ctx.run.starterUid));
      const pool = SPECIES_LIST.filter((s) => !s.legendary && s.rarity === 3 && s.habitats.length);
      const theirs = formForTier(ctx.pick(pool).id, ctx.tier - 1);
      ctx.data.uid = m.uid;
      ctx.data.theirs = theirs;
      ctx.vars.a = ctx.mn(m);
      ctx.vars.b = ctx.nm(theirs);
      return {
        icon: 'cap',
        title: '小孩想用{b}换{a}',
        text: '一个小男孩眼巴巴地看着你的{a}：「我好喜欢{a}！我用我的{b}跟你换好不好？」\n他身后的大人拼命摇头，但小男孩已经把精灵球递过来了。',
        choices: [
          { key: 'yes', label: '换吧' },
          { key: 'gift', label: '换什么换，{a}直接送你', note: '' },
          { key: 'no', label: '摸摸他的头，拒绝' },
        ],
      };
    },
    on: {
      yes(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '交换');
        const r = ctx.addMon(ctx.data.theirs, { origin: 'trade', bond: 30 });
        ctx.vars.a = ctx.nm(m.sp);
        ctx.vars.b = ctx.nm(ctx.data.theirs);
        return { icon: 'swap', title: '{a}换来了{b}', text: `小男孩抱着{a}又蹦又跳。他身后的大人捂住了脸。${r.text ? '\n' + r.text : ''}` };
      },
      gift(ctx) {
        const m = byUid(ctx, ctx.data.uid);
        ctx.removeMon(m, '送给了小男孩');
        ctx.attrUp('charm', 2);
        ctx.vars.a = ctx.nm(m.sp);
        return { icon: 'heart', title: '把{a}送给了小男孩', text: `小男孩愣住了，然后「哇」地哭了出来。他身后的大人对你深深地鞠了一躬，硬塞给你${ctx.give('nugget')}。` };
      },
      no: () => ({ title: '你拒绝了小男孩', text: '小男孩撅着嘴走了。你听见他身后的大人松了一口气。' }),
    },
  },
];
