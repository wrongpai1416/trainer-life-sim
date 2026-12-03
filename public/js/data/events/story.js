// 主线剧情：序章、选御三家、劲敌、反派、道馆、冠军之路、联盟
import { SPECIES, SPECIES_LIST } from '../species.js';
import { TYPES } from '../types.js';
import { ITEMS } from '../items.js';
import { stageOf, hasFamily, baseOf, formForTier, bst } from '../../core/monster.js';
import { championEndings } from '../../core/game.js';
import { randomItem, shopChoices, shopOn } from './common.js';

const T = (t) => TYPES[t].name;

// ───────────── 劲敌台词（三种性格） ─────────────
const RIVAL = {
  hot: {
    r1: { intro: '等一下！{player}！我们来比一场！先拿到精灵的不算赢，打赢的才算！', win: '可、可恶！下次我绝对会赢！', lose: '哈哈哈！看到了吧！我果然是天才！' },
    r2: { intro: '哟！{player}！我刚才可是一路打过来的，状态正好！', win: '啊啊啊！又输了！我要去特训！', lose: '嘿嘿，这次是我赢了！' },
    r3: { intro: '我听说你在对付{villain}？……那我也不能落后！先跟我打一场！', win: '你……真的变强了啊。', lose: '我也不是只会喊口号的！' },
    final: { intro: '{player}。从出发那天起，我就一直在追你的背影。今天——我要超过你！', win: '……哈哈，果然还是追不上啊。去吧！冠军之座在等你！替我拿下它！', lose: '我……我赢了？！我赢了！！……喂，别哭啊，下次再来！' },
  },
  proud: {
    r1: { intro: '哼，你选了那只？那我就选这只。属性克制，懂吗？', win: '……只是运气好而已。', lose: '这就是实力的差距。' },
    r2: { intro: '又是你。正好，让你看看我们之间的差距有多大。', win: '……我会记住这次的。', lose: '你就这点本事？' },
    r3: { intro: '你最近的名声倒是不小。可惜，名声不等于实力。', win: '……哼。算你厉害。', lose: '这才是正常的结果。' },
    final: { intro: '……走到这里的，果然是你。来吧，这是最后一次了。我不会再输给你。', win: '……我输了。不是运气，是你比我强。……去吧，别让我失望。', lose: '……我终于赢了你一次。但不知道为什么，一点也不开心。' },
  },
  gentle: {
    r1: { intro: '{player}！我们一起出发吧！……不过在那之前，先打一场练练手？', win: '好厉害！你的{lead}好帅！', lose: '啊……对不起，我是不是太认真了？' },
    r2: { intro: '{player}！好巧啊！我刚收服了新伙伴，想给你看看！', win: '你又变强了呢！我也要加油！', lose: '欸？我赢了？……你没事吧？' },
    r3: { intro: '我听说{villain}的事了……你一定要小心啊。不过，对战还是要认真打的！', win: '嗯！看到你这么强，我就放心了。', lose: '你是不是太累了？要好好休息啊。' },
    final: { intro: '我们约好的，要在冠军之路见面。{player}，谢谢你一直走在我前面——今天，让我站在你身边吧！', win: '果然是你呀。去吧，我在这里等你凯旋！', lose: '我们……都很努力了。下次一起再来吧。' },
  },
};

function rivalLine(ctx, beat, k) {
  return ctx.f(RIVAL[ctx.run.rival.mood][beat][k]);
}

function rivalTeam(ctx, size, lvlOffset) {
  const list = ctx.run.rival.team.slice(0, size);
  const team = ctx.team(list.slice(1).concat(list[0]), { lvlOffset, spread: 1 });
  return team;
}

function initRival(ctx, playerIdx) {
  const R = ctx.R;
  const rival = ctx.run.rival;
  rival.starter = R.starters[(playerIdx + 1) % 3];
  const pool = SPECIES_LIST.filter(
    (s) => !s.legendary && Number(s.id) > 36 && stageOf(s.id) === 1 && hasFamily(s.id) && s.rarity <= 3 && s.habitats.length && (s.regions === 'all' || s.regions.includes(ctx.run.region)),
  );
  const picks = ['037'];
  const types = new Set(['normal', 'flying', ...SPECIES[rival.starter].types]);
  for (const s of ctx.shuffle(pool)) {
    if (picks.length >= 5) break;
    if (picks.includes(s.id) || s.types.some((t) => types.has(t))) continue;
    picks.push(s.id);
    s.types.forEach((t) => types.add(t));
  }
  rival.team = [rival.starter, ...picks];
}

function rivalBeat(ctx, beat, size, lvlOffset, ai) {
  const rv = ctx.run.rival;
  ctx.battle(
    {
      kind: 'rival',
      prize: 600 * (ctx.tier + 1),
      countLoss: beat !== 'r1',
      foe: { name: `劲敌 ${rv.name}`, team: rivalTeam(ctx, size, lvlOffset), ai, intro: rivalLine(ctx, beat, 'intro'), winLine: rivalLine(ctx, beat, 'win'), loseLine: rivalLine(ctx, beat, 'lose'), items: beat === 'final' ? { superpotion: 2 } : {} },
    },
    { win: 'win', lose: 'lose' },
  );
}

// ───────────── 反派 ─────────────
function villainTeam(ctx, n, offset) {
  const pool = ctx.R.villain.pool;
  const list = [];
  for (let i = 0; i < n; i++) list.push(ctx.pick(pool));
  return ctx.team(list, { lvlOffset: offset });
}

function returnStolen(ctx) {
  const mon = ctx.flag('stolenMon');
  if (!mon) return '';
  ctx.set('stolenMon', null);
  if (ctx.run.party.length < 6) ctx.run.party.push(mon);
  else ctx.run.box.push(mon);
  ctx.bond(mon, 15);
  return `\n被抢走的${ctx.mn(mon)}也被救了出来！它一头扎进你怀里，哭得稀里哗啦。`;
}

// ───────────── 道馆 ─────────────
const GYM_FLAVOR = {
  rock: '道馆里堆满了巨石，得把石头推开才能找到馆主。',
  water: '道馆中央是一个巨大的泳池，只能踩着浮板过去。',
  electric: '道馆里的门都要找到开关才能打开，墙上噼啪闪着电光。',
  grass: '道馆像一座温室，到处都是盛开的花，空气里全是花香。',
  poison: '道馆里弥漫着淡紫色的雾，几乎看不清脚下的路。',
  psychic: '道馆里布满了传送阵，一不小心就会被送回门口。',
  fire: '道馆的地板烫得能煎蛋，墙上挂着一幅「心静自然凉」。',
  ground: '道馆的地面坑坑洼洼，一脚下去就会陷进沙里。',
  flying: '道馆建在高塔顶端，要踩着摇摇晃晃的木板爬上去。',
  bug: '道馆里挂满了树枝和藤蔓，地上还有小虫子爬来爬去。',
  normal: '道馆布置得像一个温馨的客厅，桌上还摆着点心。',
  ghost: '道馆里一片漆黑，只有几团鬼火在半空中飘来飘去。',
  fighting: '道馆里回荡着「喝！哈！」的吼声，门口的木桩已经被打烂了。',
  steel: '道馆里全是轰鸣的机器和传送带，要找对路线才能过去。',
  ice: '道馆的地面是光滑的冰，一走就打滑，你摔了三跤才到馆主面前。',
  dragon: '道馆中央立着一座巨大的龙形石像，它的眼睛好像在发光。',
  fairy: '道馆里飘着甜甜的香气，到处是粉色的蝴蝶结。',
  dark: '道馆里灯光昏暗，角落里好像一直有人在盯着你。',
};

// 每座道馆王牌精灵的隐藏等级（玩家此时大约是 6n+3）
const GYM_ACE = [8, 13, 20, 26, 33, 40, 46, 52];
// 道馆期望的种族值：比这个强的精灵等级会自动调低，弱的调高
const GYM_BST = [300, 320, 360, 400, 430, 460, 480, 500];

/** 按种族强弱微调等级，避免早期道馆出现太强的精灵 */
export function bstAdj(sp, target) {
  return Math.max(-4, Math.min(3, Math.round((target - bst(sp)) / 35)));
}

function gymSpec(ctx) {
  const n = ctx.tier + 1;
  const g = ctx.R.gyms[ctx.tier];
  const fam = ctx.tflag('gymfamily') ? 2 : 0;
  // 每输一次，馆主下一次会稍微手下留情（最多 3 级）
  const soft = Math.min(3, ctx.flag('gymLoss' + ctx.tier) || 0);
  const ace = GYM_ACE[n - 1] - fam - soft;
  const list = g.team;
  const team = list.map((sp, i) => {
    const f = formForTier(sp, n);
    const base = i === list.length - 1 ? ace : ace - 2 - ctx.ri(0, 1);
    return { sp: f, lvl: Math.max(3, base + bstAdj(f, GYM_BST[n - 1])) };
  });
  return {
    kind: 'gym',
    tier: n,
    terrain: 'gym',
    prize: 1000 * n,
    foe: { name: `馆主 ${g.name}`, team, ai: n >= 3 ? 'smart' : 'basic', items: n >= 4 ? { potion: Math.floor(n / 3) } : {}, intro: g.lines.intro, winLine: g.lines.win, loseLine: g.lines.lose },
  };
}

// ───────────── 联盟 ─────────────
function leagueRest(ctx) {
  for (const m of ctx.alive) {
    const hp = m.hpFrac ?? 1;
    m.hpFrac = hp <= 0 ? 0.3 : Math.min(1, hp + 0.5);
    m.status = null;
  }
}

function e4Event(i) {
  return {
    id: `e4_${i}`,
    type: 'beat',
    run(ctx) {
      const e = ctx.R.elite[i];
      const team = e.team.map((sp, k) => {
        const f = formForTier(sp, 8);
        return { sp: f, lvl: (k === e.team.length - 1 ? 57 + i : 55 + i - ctx.ri(0, 1)) + bstAdj(f, 530) };
      });
      ctx.battle(
        { kind: 'elite', tier: 8, terrain: 'league', carryHp: true, prize: 5000, foe: { name: `四天王 ${e.name}`, team, ai: 'smart', items: { superpotion: 1 }, intro: e.lines.intro, winLine: e.lines.win } },
        { win: 'win', lose: 'lose' },
      );
      return {
        kind: 'league',
        icon: 'pillar',
        tag: '联盟',
        title: `第${['一', '二', '三', '四'][i]}位四天王：${e.name}`,
        text: `四天王「${e.title}」，擅长${T(e.type)}属性。\n${['推开第一扇门，房间里冷冷清清，只有一个人在等你。', '第二扇门后，空气都变得凝重起来。', '第三扇门。你听见自己的心跳声越来越响。', '最后一位四天王。只要赢下这一场——'][i]}`,
      };
    },
    on: {
      win(ctx) {
        const e = ctx.R.elite[i];
        leagueRest(ctx);
        if (i === 3) {
          for (const m of ctx.alive) {
            m.hpFrac = 1;
            m.status = null;
          }
        }
        return {
          kind: 'league',
          icon: 'check',
          title: `击败了四天王${e.name}`,
          text: `${e.name}：「${e.lines.win}」\n${i < 3 ? '在休息区稍作调整，大家恢复了一些体力。下一扇门已经打开了。' : '通往冠军之间的楼梯前，联盟的护士小姐为精灵们做了最后一次治疗。「去吧，大家都在等着看呢。」'}`,
        };
      },
      lose(ctx) {
        ctx.end('elite_fail');
        return { kind: 'league', icon: 'heartbreak', title: `倒在了四天王${ctx.R.elite[i].name}面前`, text: '眼前一黑。等你醒来，已经躺在联盟的医务室里了。' };
      },
    },
  };
}

export const STORY_EVENTS = [
  // ═════════════ 序章 ═════════════
  {
    id: 'pro_birth',
    type: 'beat',
    run(ctx) {
      const lines = [];
      const t = (id) => ctx.talent(id);
      lines.push(ctx.pick([
        '那是一个下着小雨的春天早晨。',
        '那天的晚霞红得像火一样。',
        '那天正好是{festival}，全镇都在放烟花。',
        '那是一个普普通通的星期二。',
        '那天夜里，镇上所有的精灵都安静得出奇。',
      ]));
      if (t('rich')) lines.push('家里的保姆比镇上的精灵还多，你的摇篮是金子做的。');
      else if (t('poor')) lines.push('家里的墙上贴满了旧报纸，但妈妈的怀抱很暖和。');
      else lines.push(ctx.pick(['爸爸在产房外急得来回踱步，把走廊都踩出了印子。', '妈妈说你出生的时候一声没哭，只是瞪着眼睛到处看。', '爷爷抱着你说：「这孩子，将来一定能走得很远。」']));
      if (t('gymfamily')) lines.push('你家祖上三代都是道馆馆主，墙上挂满了徽章。');
      if (t('dragonblood')) lines.push('奶奶说，你的曾祖母曾经和一条龙签订过契约。');
      if (t('alien')) lines.push('那天夜里，有人看见一颗流星落在了后山。');
      if (t('chosen')) lines.push('据说你出生的那一刻，天边出现了一道彩虹。');
      if (ctx.run.legacy.length) lines.push('护士说，你出生的时候，窗外一直有一只精灵在往里张望。');
      return { kind: 'life', icon: 'sprout', title: '你出生在{home}', text: lines.join('') };
    },
  },
  {
    id: 'pro_child',
    type: 'beat',
    run(ctx) {
      const w = () => ctx.nm(ctx.wild({ habitat: ['grass', 'forest', 'city', 'water'], rarityMax: 2 }));
      const pool = [
        () => { ctx.attrUp('courage'); return ['被精灵追着跑了三条街', `你被一只${w()}追着跑了整整三条街。从那以后，你跑得比谁都快。`]; },
        () => { ctx.attrUp('luck'); ctx.set('glowstone'); return ['捡到了一颗会发光的石头', '你在后山捡到一颗会发光的石头，被妈妈当成宝贝收了起来。']; },
        () => { ctx.attrUp('courage'); ctx.set('dream'); return ['第一次看到冠军赛', '电视上在直播冠军赛。你激动得一夜没睡，第二天在作文里写下了「我要成为冠军」。']; },
        () => { ctx.attrUp('wisdom'); ctx.set('labkid'); return ['偷偷溜进研究所', '你偷偷溜进{prof}的研究所，被发现后罚扫了一个月的地。博士却说：「这孩子挺有意思。」']; },
        () => { ctx.attrUp('courage'); return ['和邻居家的小孩打了一架', '你和邻居家的{rival}为了最后一根冰棍打了一架。最后谁也没吃到，冰棍化了。']; },
        () => { ctx.attrUp('charm'); ctx.set('savedmon', ctx.wild({ habitat: ['water', 'grass', 'forest'], rarityMax: 2 })); return ['在河边救了一只精灵', `你在河边救下一只受伤的${ctx.nm(ctx.flag('savedmon'))}。它伤好以后，每年都会回来看你。`]; },
        () => { ctx.attrUp('wisdom', 2); return ['迷上了精灵图鉴', '你迷上了看图鉴，能背出一百多种精灵的名字和习性。']; },
        () => ['被抢走了冰淇淋', `一只${w()}抢走了你的冰淇淋。你哭了整整一下午，至今仍对它耿耿于怀。`],
        () => { ctx.set('sawlegend'); ctx.run.mods.legend *= 1.5; return ['雷雨夜里的巨大影子', '一个雷雨夜，你看见天空中有一道巨大的影子一闪而过。大人们都说你看错了。']; },
        () => { ctx.attrUp('wisdom'); return ['精灵知识竞赛第一名', '你参加了镇上的精灵知识竞赛，拿了第一名。奖品是一本厚厚的笔记本。']; },
        () => { ctx.attrUp('charm'); ctx.set('groomer'); return ['学会了给精灵梳毛', '你帮奶奶照顾她的精灵，学会了怎么给精灵梳毛。附近的精灵都喜欢往你身上蹭。']; },
        () => { ctx.attrUp('luck'); return ['抽中了一等奖', '你在镇上的抽奖活动中抽中了一等奖——一整年的免费冰淇淋。']; },
        () => { ctx.attrUp('courage'); return ['掉进了池塘', `你掉进了池塘，被一只${w()}拖了上来。从那以后，你再也不怕水了。`]; },
        () => { ctx.attrUp('wisdom'); return ['拆了家里的电饭煲', '你把家里的电饭煲拆了，说要研究它的原理。装回去以后多了三颗螺丝。']; },
        () => { ctx.attrUp('courage'); return ['摔倒了也要跑完', '学校运动会上你摔了一跤，膝盖流着血，还是一瘸一拐地跑完了全程。']; },
        () => { ctx.attrUp('courage'); return ['第一次看道馆战', '爸爸带你去看了一场道馆战。你记住了馆主说的一句话：「永远不要放弃。」']; },
        () => { ctx.set('oldmapkid'); return ['床底下的旧地图', '你在床底下发现了爷爷留下的旧地图，上面画着一个奇怪的标记。']; },
        () => { ctx.attrUp('luck'); return ['每天早起看日出', '你每天早上都去镇子东边看日出。镇上的老人说，早起的孩子运气都不会差。']; },
        () => { ctx.run.mods.typeBoost.flying = (ctx.run.mods.typeBoost.flying || 1) * 1.6; return ['学会了吹口哨', '你学会了吹口哨，附近的鸟精灵听到声音都会飞过来。']; },
        () => { ctx.attrUp('charm'); return ['当上了班长', '你当上了班长。虽然主要工作是擦黑板，但你干得很认真。']; },
      ];
      const picks = ctx.shuffle(pool).slice(0, 2);
      const [t1, x1] = picks[0]();
      const [t2, x2] = picks[1]();
      ctx.say({ kind: 'life', icon: 'cap', title: `五岁那年，${t1}`, text: x1 });
      return { kind: 'life', icon: 'bag', title: `八岁那年，${t2}`, text: x2 };
    },
  },
  {
    id: 'pro_depart',
    type: 'beat',
    run(ctx) {
      const gifts = [];
      gifts.push(ctx.give('potion', 2));
      let extra = '';
      if (ctx.flag('glowstone')) {
        const st = ctx.pick(['firestone', 'waterstone', 'thunderstone']);
        gifts.push(ctx.give(st));
        extra += '妈妈从抽屉里拿出你小时候捡的那颗发光的石头：「带上吧，说不定用得上。」';
      }
      if (ctx.flag('oldmapkid')) {
        gifts.push(ctx.give('oldmap'));
        extra += '你把爷爷的旧地图也塞进了背包。';
      }
      if (ctx.talent('rich')) extra += '爸爸塞给你一张金卡：「钱不够就刷。」';
      return {
        kind: 'life',
        icon: 'gift',
        title: '十岁生日，出发的日子',
        text: `今天是你的十岁生日，也是可以成为训练家的日子。妈妈一大早就帮你收拾好了背包，塞进了${gifts.join('、')}。${extra}\n「去吧，{player}。累了就回家。」`,
      };
    },
  },
  {
    id: 'pro_starter',
    type: 'beat',
    run(ctx) {
      const st = ctx.R.starters;
      const labels = st.map((id) => {
        const s = SPECIES[id];
        return `${s.name}（${s.types.map(T).join('/')}）`;
      });
      return {
        kind: 'choice',
        icon: 'ball',
        title: '{prof}的桌上放着三颗精灵球',
        text: `${ctx.flag('labkid') ? '「哟，是当年那个扫地的小鬼啊！」' : ''}{prof}推了推眼镜：「欢迎！这三只精灵里，你可以选一只作为你的第一个伙伴。」\n${st.map((id) => `【${SPECIES[id].name}】${SPECIES[id].desc}`).join('\n')}`,
        choices: labels.map((l, i) => ({ key: `s${i}`, label: `选择${l}` })),
      };
    },
    on: Object.fromEntries([0, 1, 2].map((i) => [`s${i}`, (ctx) => pickStarter(ctx, i)])),
  },
  {
    id: 'rival_1',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'r1', 1, 0, 'basic');
      const sp = ctx.run.rival.starter;
      return {
        kind: 'rival',
        icon: 'bolt',
        tag: '劲敌',
        title: '劲敌{rival}登场',
        text: `${ctx.talent('childhood') ? '从小一起长大的' : '邻居家的'}{rival}冲进研究所，一把抓起了另一颗精灵球——是${ctx.nm(sp)}！\n「${rivalLine(ctx, 'r1', 'intro')}」`,
      };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        return { kind: 'rival', title: '第一场对战，赢了！', text: `{rival}：「${rivalLine(ctx, 'r1', 'win')}」\n{prof}笑着说：「不错不错。去吧，外面的世界很大。」` };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '第一场对战，输了……', text: `{rival}：「${rivalLine(ctx, 'r1', 'lose')}」\n{prof}拍拍你的肩膀：「第一场而已，别在意。精灵和人一样，是会成长的。」` };
      },
    },
  },
  {
    id: 'prof_call',
    type: 'beat',
    run(ctx) {
      const g = ctx.tier >= 1 ? ctx.give('greatball', 2) : ctx.give('ball', 5);
      return {
        kind: 'story',
        icon: 'phone',
        title: '{prof}打来了电话',
        text: `「{player}，旅途还顺利吗？我给你寄了点东西。」\n你收到了${g}。\n「对了，最近有人说看到了传说中的${ctx.R.legend.title}……不知道是不是真的。你路上留意一下。」`,
      };
    },
  },

  // ═════════════ 劲敌 ═════════════
  {
    id: 'rival_2',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'r2', 3, -1, 'basic');
      return { kind: 'rival', icon: 'bolt', tag: '劲敌', title: '在{place}遇到了{rival}', text: `「${rivalLine(ctx, 'r2', 'intro')}」` };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        return { kind: 'rival', title: '又赢了{rival}', text: `「${rivalLine(ctx, 'r2', 'win')}」\n{rival}塞给你一瓶好伤药就跑了。` + (ctx.give('superpotion'), '') };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '输给了{rival}', text: `「${rivalLine(ctx, 'r2', 'lose')}」${ctx.lostMoney ? `\n你掉了 ${ctx.lostMoney} 金币。` : ''}` };
      },
    },
  },
  {
    id: 'rival_3',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'r3', 4, -1, 'basic');
      return { kind: 'rival', icon: 'bolt', tag: '劲敌', title: '{rival}在路口等你', text: `{rival}的队伍明显变强了。\n「${rivalLine(ctx, 'r3', 'intro')}」` };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        return { kind: 'rival', title: '{rival}心服口服', text: `「${rivalLine(ctx, 'r3', 'win')}」` };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '{rival}赢了这一局', text: `「${rivalLine(ctx, 'r3', 'lose')}」` };
      },
    },
  },
  {
    id: 'rival_final',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'final', 6, 0, 'smart');
      const rec = ctx.run.rival;
      return {
        kind: 'rival',
        icon: 'bolt',
        tag: '宿命之战',
        title: '冠军之路的尽头，{rival}在等你',
        text: `你们之间的战绩是 ${rec.losses} 胜 ${rec.wins} 负。\n「${rivalLine(ctx, 'final', 'intro')}」`,
      };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        ctx.bondAll(5);
        return { kind: 'rival', icon: 'hand', title: '和{rival}的最后一战', text: `「${rivalLine(ctx, 'final', 'win')}」` };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '{rival}赢了，但路还没走完', text: `「${rivalLine(ctx, 'final', 'lose')}」\n{rival}把一瓶好伤药塞进你手里：「去联盟吧，别让我白赢。」` + (ctx.give('superpotion'), '') };
      },
    },
  },

  // ═════════════ 反派 ═════════════
  {
    id: 'villain_1',
    type: 'beat',
    run(ctx) {
      const V = ctx.R.villain;
      const canJoin = ctx.attr('courage') <= 5 || ctx.attr('charm') >= 8 || ctx.tflag('airhead');
      return {
        kind: 'villain',
        icon: 'mask',
        tag: V.name,
        title: '穿黑衣服的人在抢精灵',
        text: `{place}的小路上，两个${V.grunt}正围着一个哭泣的小孩，想抢走他怀里的精灵。\n「小鬼，乖乖交出来！我们${V.name}看上的东西，还没有得不到的！」`,
        choices: [
          { key: 'fight', label: '冲上去阻止他们', tag: '战斗' },
          { key: 'police', label: '悄悄去叫警察', note: ctx.attr('wisdom') >= 6 ? '' : '' },
          { key: 'ignore', label: '假装没看见' },
          canJoin ? { key: 'join', label: `问问${V.name}还招不招人`, tag: '暗面' } : null,
        ],
      };
    },
    on: {
      fight(ctx) {
        ctx.battle({ kind: 'villain', prize: 800, foe: { name: ctx.R.villain.grunt, team: villainTeam(ctx, 2, -1), ai: 'basic', intro: '哪来的小鬼？找打！', winLine: '可恶……你给我记住！', loseLine: '哈哈，不自量力！' } }, { win: 'win', lose: 'lose' });
        return { kind: 'villain', title: '挡在了小孩前面', text: '「放开他！」你和{lead}挡在了小孩前面。' };
      },
      win(ctx) {
        ctx.set('villainFoe');
        ctx.attrUp('courage');
        return { kind: 'villain', icon: 'star', title: `赶跑了${ctx.R.villain.name}`, text: `${ctx.R.villain.grunt}灰溜溜地逃走了。小孩抽抽搭搭地向你道谢，还把口袋里的${ctx.give(randomItem(ctx))}送给了你。\n逃跑的时候，他们好像说了一句「${ctx.R.villain.facility}」……` };
      },
      lose(ctx) {
        const victim = ctx.member({ exclude: true });
        let t = '';
        if (victim) {
          ctx.removeMon(victim, '被抢走');
          ctx.run.gone.pop();
          ctx.set('stolenMon', victim);
          t = `更糟糕的是——他们顺手抢走了你的${ctx.mn(victim)}！`;
        } else {
          const m = ctx.money(-Math.min(ctx.run.money, 1000));
          t = `他们还抢走了你 ${m} 金币。`;
        }
        return { kind: 'villain', icon: 'heartbreak', title: `被${ctx.R.villain.name}打败了`, text: `你被打倒在地，${ctx.R.villain.grunt}抢走了小孩的精灵扬长而去。${t}\n「${ctx.R.villain.name}……我记住你们了。」` };
      },
      police(ctx) {
        if (ctx.attr('wisdom') >= 6 || ctx.chance(0.5)) {
          ctx.set('villainFoe');
          return { kind: 'villain', title: '警察及时赶到了', text: `你悄悄跑去报了警。警察赶到时，${ctx.R.villain.grunt}吓得四散逃走。小孩的妈妈非要塞给你${ctx.give('potion', 2)}。` };
        }
        return { kind: 'villain', title: '警察来晚了一步', text: `等你带着警察回来，${ctx.R.villain.grunt}已经带着精灵跑了。小孩哭着说他们往${ctx.R.villain.facility}的方向去了。` };
      },
      ignore(ctx) {
        ctx.attrUp('courage', -1);
        return { kind: 'villain', title: '你低着头走了过去', text: '背后传来小孩的哭声。{lead}一直回头看，你却加快了脚步。\n那天晚上，你很久都没有睡着。' };
      },
      join(ctx) {
        ctx.set('villainPath');
        return {
          kind: 'villain',
          icon: 'mask',
          tag: '暗面',
          title: `加入了${ctx.R.villain.name}`,
          text: `${ctx.R.villain.grunt}愣了一下，随即大笑起来：「有意思！小鬼，明天去${ctx.R.villain.facility}附近报到。」\n他们放走了那个小孩——今天，算是给你的见面礼。你领到了一套黑色的制服。`,
        };
      },
    },
  },
  {
    id: 'villain_2',
    type: 'beat',
    run(ctx) {
      const V = ctx.R.villain;
      if (ctx.flag('villainPath')) {
        return {
          kind: 'villain', icon: 'mask', tag: V.name,
          title: `${V.admins[0]}交给你一个任务`,
          text: `干部${V.admins[0]}把一张图纸拍在桌上：「今晚行动，目标${V.facility}。你负责引开守卫。」\n你看着图纸，手心全是汗。`,
          choices: [
            { key: 'mission', label: '执行任务', tag: '暗面' },
            { key: 'mole', label: '偷偷向警察通风报信' },
            { key: 'quit', label: '摊牌：我不干了！', tag: '战斗' },
          ],
        };
      }
      return {
        kind: 'villain', icon: 'mask', tag: V.name,
        title: `${V.name}占领了${V.facility}`,
        text: `${V.facility}外面围满了人。听说${V.name}闯了进去，把所有研究员都关了起来。${ctx.flag('stolenMon') ? `\n你攥紧了拳头——被抢走的${ctx.mn(ctx.flag('stolenMon'))}，说不定就在里面。` : ''}`,
        choices: [
          { key: 'raid', label: '从后门溜进去', tag: '战斗' },
          { key: 'wait', label: '在外面等警察' },
        ],
      };
    },
    on: {
      raid(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 2500, foe: { name: `${V.name}干部 ${V.admins[0]}`, team: villainTeam(ctx, 3, 0), ai: 'smart', items: { potion: 1 }, intro: '又是你这个碍事的小鬼！', winLine: `哼……今天就到这里。真正的计划，你们根本想象不到。`, loseLine: '这就是和我们作对的下场！' } }, { win: 'raid_win', lose: 'raid_lose' });
        return { kind: 'villain', title: `潜入${ctx.R.villain.facility}`, text: `你沿着通风管道爬了进去，正好撞上了干部${ctx.R.villain.admins[0]}。` };
      },
      raid_win(ctx) {
        ctx.set('villainFoe');
        ctx.attrUp('courage');
        const back = returnStolen(ctx);
        return { kind: 'villain', icon: 'star', title: `把${ctx.R.villain.name}赶出了${ctx.R.villain.facility}`, text: `研究员们被救了出来，所长激动地握着你的手，送给你${ctx.give('candy')}和${ctx.give('ultraball')}。${back}\n临走前，你听到干部的对讲机里传出一句：「……${ctx.R.legend.place}的准备已经完成了。」` };
      },
      raid_lose(ctx) {
        return { kind: 'villain', title: '被干部打了出来', text: `你被${ctx.R.villain.admins[0]}打败，扔出了大门。警察赶到时，他们已经带着资料撤走了。` };
      },
      wait(ctx) {
        return { kind: 'villain', title: '警察包围了大楼', text: `等了一下午，警察终于冲了进去——但里面只剩下翻得乱七八糟的资料柜。${ctx.R.villain.name}拿走了关于${ctx.R.legend.title}的研究资料。` };
      },
      mission(ctx) {
        ctx.set('villainDeep');
        ctx.money(3000);
        return { kind: 'villain', icon: 'mask', title: '任务完成了', text: `守卫被你引开，${ctx.R.villain.name}顺利拿到了关于${ctx.R.legend.title}的资料。干部丢给你一个装着 3000 金币的信封：「干得不错，新人。」\n{lead}看着你，眼神有点陌生。` };
      },
      mole(ctx) {
        ctx.set('villainMole');
        ctx.attrUp('wisdom');
        return { kind: 'villain', icon: 'eye', title: '你成了卧底', text: `你在厕所里偷偷给警察发了短信。行动失败了，${ctx.R.villain.name}到处找内鬼——还好，没人怀疑到你头上。` };
      },
      quit(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 1500, foe: { name: `${V.name}干部 ${V.admins[0]}`, team: villainTeam(ctx, 3, 0), ai: 'smart', intro: '想走？没那么容易！', winLine: '……随你吧。叛徒是不会有好下场的。', loseLine: '乖乖回去干活吧！' } }, { win: 'quit_win', lose: 'quit_lose' });
        return { kind: 'villain', title: '你把制服扔在了地上', text: `「我不干了。」\n干部${V.admins[0]}的脸沉了下来。` };
      },
      quit_win(ctx) {
        ctx.set('villainPath', false);
        ctx.set('villainFoe');
        return { kind: 'villain', icon: 'feather', title: `脱离了${ctx.R.villain.name}`, text: '你头也不回地走出了基地。外面的阳光有点刺眼，{lead}却高兴地蹦了起来。' };
      },
      quit_lose(ctx) {
        return { kind: 'villain', title: '没能离开', text: '你被打倒了。干部冷冷地说：「这次就当没听见。下次再说这种话，后果自负。」' };
      },
    },
  },
  {
    id: 'villain_3',
    type: 'beat',
    run(ctx) {
      const V = ctx.R.villain;
      const L = ctx.R.legend;
      if (ctx.flag('villainPath')) {
        return {
          kind: 'villain', icon: 'storm', tag: '决战',
          title: `${L.place}：首领${V.boss}的计划`,
          text: `${L.omen}。\n首领${V.boss}站在祭坛中央：「${V.goal}——今天，就是这个梦想实现的日子。」\n他回头看了你一眼：「守好入口。不许任何人进来。」`,
          choices: [
            { key: 'help', label: '守在入口（结束旅程）', tag: '结局' },
            { key: 'betray', label: '转身冲向首领', tag: '战斗' },
          ],
        };
      }
      return {
        kind: 'villain', icon: 'storm', tag: '决战',
        title: `${L.place}上空乌云密布`,
        text: `${L.omen}。\n你赶到${L.place}时，${V.name}首领${V.boss}正在祭坛前念着什么。\n「${V.goal}……没有人能阻止我。」`,
        choices: [{ key: 'stop', label: `阻止${V.boss}`, tag: '战斗' }],
      };
    },
    on: {
      stop(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 6000, foe: { name: `${V.bossTitle} ${V.boss}`, team: ctx.team(V.bossTeam, { lvlOffset: 1 }), ai: 'smart', items: { superpotion: 1 }, intro: '又是你。……也好，就让你亲眼见证新世界的诞生。', winLine: '怎么可能……我的计划……', loseLine: '看吧，这就是力量的差距。' } }, { win: 'boss_win', lose: 'boss_lose' });
        return { kind: 'villain', title: `与${ctx.R.villain.boss}决战`, text: '「到此为止了！」你和{lead}挡在了祭坛前。' };
      },
      betray(ctx) {
        ctx.set('betrayed');
        return EVENT_STORY_ON.stop(ctx);
      },
      help(ctx) {
        ctx.end('villain');
        return { kind: 'villain', icon: 'mask', title: '你守住了入口', text: `身后传来震天的轰鸣。${ctx.R.legend.title}的咆哮回荡在整个${ctx.R.name}上空。\n你没有回头。` };
      },
      boss_win(ctx) {
        ctx.set('bossBeaten');
        const back = returnStolen(ctx);
        const L = ctx.R.legend;
        const sp = L.id;
        ctx.data.legend = sp;
        const canFollow = ctx.attr('charm') >= 7 || ctx.tflag('whisperer') || ctx.attr('luck') >= 9;
        if (ctx.flag('betrayed')) ctx.set('redeemed');
        return {
          kind: 'legend', icon: 'star', tag: '传说',
          title: `${SPECIES[sp].name}苏醒了`,
          text: `${ctx.R.villain.boss}倒下的瞬间，祭坛裂开了。一道光冲上天空——是传说中的${L.title}，${ctx.nm(sp)}！\n它低头看着你，眼神里没有愤怒，只有好奇。${back}`,
          choices: [
            { key: 'l_fight', label: '和它对战，试着收服', tag: '战斗' },
            ctx.has('masterball') ? { key: 'l_master', label: '扔出大师球' } : null,
            { key: 'l_watch', label: '目送它离开' },
            canFollow ? { key: 'l_follow', label: '跟随它离开（结束旅程）', tag: '结局' } : null,
          ],
        };
      },
      boss_lose(ctx) {
        const L = ctx.R.legend;
        ctx.set('legendLost');
        return { kind: 'legend', icon: 'storm', title: `${ctx.R.legend.title}挣脱了束缚`, text: `你倒下了。${ctx.R.villain.boss}狂笑着启动了装置——但${ctx.nm(L.id)}的力量远超他的想象。它挣断锁链，冲破云层消失了。\n${ctx.R.villain.name}的计划失败了，你也失去了见到它的机会。` };
      },
      l_fight(ctx) {
        const sp = ctx.data.legend;
        ctx.battle(
          { kind: 'legend', tier: 8, canRun: false, canCatch: true, countLoss: false, foe: { name: SPECIES[sp].name, team: [{ sp, lvl: ctx.lvl + 3 }], ai: 'basic' } },
          { win: 'l_win', lose: 'l_lose', caught: 'l_caught' },
        );
        return { kind: 'legend', title: `${SPECIES[sp].name}接受了你的挑战`, text: '它发出一声长鸣，整片天空都在震动。' };
      },
      l_master(ctx) {
        ctx.take('masterball');
        const r = ctx.addMon(ctx.data.legend, { origin: 'legend', bond: 30 });
        ctx.set('legendCaught');
        return { kind: 'legend', icon: 'ball', title: `收服了${SPECIES[ctx.data.legend].name}！`, text: `大师球划出一道紫色的弧线。没有挣扎，没有摇晃——传说，就这样成为了你的伙伴。${r.text ? '\n' + r.text : ''}` };
      },
      l_caught(ctx) {
        ctx.set('legendCaught');
        return { kind: 'legend', icon: 'star', title: `收服了${SPECIES[ctx.data.legend].name}！`, text: `精灵球剧烈地晃动着……一下、两下、三下。\n「咔哒。」\n你跪坐在地上，半天说不出话来。${ctx.caught && ctx.caught.text ? '\n' + ctx.caught.text : ''}` };
      },
      l_win(ctx) {
        ctx.set('legendGone');
        return { kind: 'legend', title: `${SPECIES[ctx.data.legend].name}化作光芒离开了`, text: '它似乎认可了你的力量，在空中盘旋了三圈，然后消失在云层里。' };
      },
      l_lose(ctx) {
        ctx.set('legendGone');
        return { kind: 'legend', title: `${SPECIES[ctx.data.legend].name}飞走了`, text: '你的精灵们都倒下了。它看了你最后一眼，转身飞向了远方。' };
      },
      l_watch(ctx) {
        ctx.set('legendGone');
        ctx.bondAll(5);
        ctx.attrUp('luck');
        return { kind: 'legend', title: `目送${SPECIES[ctx.data.legend].name}离开`, text: '有些存在，不属于任何人。它在你头顶盘旋了一圈，留下一根闪着光的羽毛，然后消失了。\n你觉得运气好像变好了。' };
      },
      l_follow(ctx) {
        ctx.end('hermit');
        return { kind: 'legend', icon: 'mountain', title: `跟着${SPECIES[ctx.data.legend].name}走进了云海`, text: '它在你面前低下了头。你回头看了一眼来时的路，然后爬上了它的背。' };
      },
    },
  },

  // ═════════════ 其他世界线的冠军 ═════════════
  {
    id: 'npc_champ',
    type: 'beat',
    run(ctx) {
      const run = ctx.run;
      const met = run.npcMet.map((x) => x.key);
      let c = null;
      let past = false;
      if (run.pastSelves.length && ctx.chance(0.3)) {
        c = ctx.pick(run.pastSelves.filter((x) => !met.includes('p' + x.id)));
        past = !!c;
      }
      if (!c) c = ctx.pick(run.npcPool.filter((x) => !met.includes('n' + x.id)) || []);
      if (!c || !c.team || !c.team.length) {
        return { kind: 'story', icon: 'eye', title: '有人在远处看着你', text: '一个披着冠军披风的身影站在山坡上，远远地看了你一会儿，转身消失了。' };
      }
      ctx.data.champ = { id: c.id, name: c.name, motto: c.motto, region: c.region, team: c.team, seed: !!c.seed, past };
      const team = c.team.slice(0, 6).map((m, i, arr) => ({
        sp: formForTier(m.sp, ctx.tier + 1, { allowDevolve: true }),
        lvl: ctx.lvl + (i === arr.length - 1 ? 1 : -1) - ctx.ri(0, 1),
        shiny: !!m.shiny,
      }));
      ctx.data.team = team;
      const regionName = { kanto: '关东', johto: '城都', hoenn: '丰缘', sinnoh: '神奥', unova: '合众', kalos: '卡洛斯', alola: '阿罗拉', galar: '伽勒尔', paldea: '帕底亚' }[c.region] || '某个';
      return {
        kind: 'npc',
        icon: past ? 'infinity' : 'portal',
        tag: past ? '前世' : '其他世界线',
        title: past ? '你遇见了前世的自己' : `来自其他世界线的冠军「${c.name}」`,
        text: past
          ? `一个和你长得一模一样的训练家站在路中间，身后跟着的精灵们你好像都认识。\n「我叫${c.name}。在那条世界线上，我成了${regionName}的冠军。」\n他的宣言：「${c.motto || '……'}」`
          : `一个披着冠军披风的训练家拦住了你。\n「我叫${c.name}。在我的世界里，我已经是${regionName}的冠军了。」\n冠军宣言：「${c.motto || '……'}」`,
        choices: [
          { key: 'fight', label: '接受挑战', tag: '战斗' },
          { key: 'decline', label: '还不是时候' },
        ],
      };
    },
    on: {
      fight(ctx) {
        const c = ctx.data.champ;
        ctx.battle({ kind: 'npc', countLoss: false, prize: 3000, foe: { name: `冠军 ${c.name}`, team: ctx.data.team, ai: 'smart', items: { potion: 1 }, intro: c.motto || '来吧。', winLine: '……原来在这条世界线上，冠军会是你。', loseLine: '我的世界线，可没那么容易被超越。' } }, { win: 'win', lose: 'lose' });
        return { kind: 'npc', title: `和冠军${c.name}对战`, text: '空气中好像有什么东西在扭曲。两条世界线，在这一刻交汇了。' };
      },
      win(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: true, seed: c.seed, past: c.past });
        ctx.run.stats.npcWins++;
        const gift = ctx.give(ctx.chance(0.5) ? 'candy' : 'ultraball');
        ctx.attrUp('courage');
        return { kind: 'npc', icon: 'medal', title: `战胜了其他世界线的冠军${c.name}`, text: `${c.name}笑着摘下帽子：「不错。我在我的世界等你。」\n他留下了${gift}，身影慢慢变得透明，消失了。` };
      },
      lose(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: false, seed: c.seed, past: c.past });
        return { kind: 'npc', title: `输给了冠军${c.name}`, text: `「你还差一点。不过，我能感觉到——你会走到我这一步的。」\n${c.name}消失了。你握紧了拳头。` };
      },
      decline(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: null, seed: c.seed, past: c.past });
        return { kind: 'npc', title: '你婉拒了挑战', text: `${c.name}点点头：「也好。等你成为冠军，我们再见。」` };
      },
    },
  },

  // ═════════════ 道馆 ═════════════
  {
    id: 'gym',
    type: 'beat',
    run(ctx) {
      const g = ctx.R.gyms[ctx.tier];
      ctx.battle(gymSpec(ctx), { win: 'win', lose: 'lose' });
      const retry = ctx.flag('gymRetry' + ctx.tier);
      return {
        kind: 'gym',
        icon: 'stadium',
        tone: g.type,
        tag: `第${ctx.tier + 1}座道馆`,
        title: retry ? `再次挑战${g.name}` : `抵达${g.town}，挑战${g.name}`,
        text: retry
          ? `「哦？你又来了。这次准备好了吗？」\n${g.title}${g.name}已经在场地中央等着你了。`
          : `${GYM_FLAVOR[g.type]}\n${g.title}${g.name}擅长${T(g.type)}属性。${ctx.tflag('gymfamily') ? `\n「你是那家的孩子吧？我和你爸爸是老朋友了。」` : ''}`,
      };
    },
    on: {
      win(ctx) {
        const g = ctx.R.gyms[ctx.tier];
        const old = ctx.tier;
        ctx.run.badges++;
        ctx.bondAll(4);
        ctx.say({ kind: 'badge', icon: 'medal', tone: g.type, tag: `徽章 ${ctx.run.badges}/8`, title: `获得了${g.badge}！`, text: `${g.name}：「${g.lines.win}」\n你获得了 ${1000 * ctx.run.badges} 金币的奖金。` });
        ctx.growUp(old);
        const n = ctx.run.badges;
        if (n >= 5 && n <= 7 && !ctx.flag('gymOffer') && (ctx.attr('courage') >= 8 || ctx.tflag('gymfamily')) && ctx.chance(0.2)) {
          ctx.set('gymOffer');
          return {
            kind: 'choice',
            icon: 'stadium',
            title: `${g.name}想把道馆交给你`,
            text: `比赛结束后，${g.name}叫住了你：「我年纪大了……不，我是认真的。你愿不愿意留下来，接手这座道馆？」`,
            choices: [
              { key: 'inherit', label: '接手道馆（结束旅程）', tag: '结局' },
              { key: 'decline_gym', label: '我还想继续走下去' },
            ],
          };
        }
        return null;
      },
      lose(ctx) {
        const g = ctx.R.gyms[ctx.tier];
        ctx.train(1);
        ctx.set('gymRetry' + ctx.tier);
        ctx.count('gymLoss' + ctx.tier);
        ctx.run.plan.unshift('gym');
        return {
          kind: 'gym',
          icon: 'angry',
          title: `输给了${g.name}`,
          text: `「${g.lines.lose}」\n你在精灵驿站醒来，${ctx.lostMoney ? `钱包少了 ${ctx.lostMoney} 金币。` : ''}你带着大家在${g.town}郊外特训了三天三夜——全队变强了一点。`,
        };
      },
      inherit(ctx) {
        ctx.end('gymleader');
        return { kind: 'gym', icon: 'key', title: '你接过了道馆的钥匙', text: '老馆主拍了拍你的肩膀，转身离开了。道馆的牌匾上，多了一个新的名字。' };
      },
      decline_gym(ctx) {
        return { kind: 'gym', title: '你婉拒了邀请', text: `${ctx.R.gyms[ctx.tier - 1].name}哈哈大笑：「好！我就喜欢有野心的年轻人。等你当上冠军，再回来看我。」` };
      },
    },
  },

  // ═════════════ 冠军之路 & 联盟 ═════════════
  {
    id: 'vr_enter',
    type: 'beat',
    run(ctx) {
      return {
        kind: 'story',
        icon: 'mountain',
        title: '踏上冠军之路',
        text: `守门人检查了你的八枚徽章，点了点头：「进去吧。能走出这条路的，才有资格站在联盟门口。」\n洞窟里回荡着精灵的低吼。${ctx.lead() ? '{lead}紧紧贴着你的腿。' : ''}`,
      };
    },
  },
  {
    id: 'league_gate',
    type: 'beat',
    run(ctx) {
      return {
        kind: 'league',
        icon: 'pillar',
        tag: '联盟',
        title: '{rshort}联盟',
        text: '巨大的大门上刻着历代冠军的名字。四天王和冠军就在里面。\n「一旦进去，就要连续战斗，中途只能稍作休息。准备好了吗？」',
        choices: [
          { key: 'enter', label: '推开大门' },
          { key: 'shop', label: '先去联盟商店补给' },
        ],
      };
    },
    on: {
      enter(ctx) {
        for (const m of ctx.alive) {
          m.hpFrac = 1;
          m.status = null;
        }
        return { kind: 'league', title: '大门在身后关上了', text: '没有退路了。' };
      },
      shop(ctx) {
        return { kind: 'choice', icon: 'bag', title: '联盟商店', text: '「祝你武运昌隆。」店员把货架上的东西擦得锃亮。', choices: shopChoices(ctx, 5).map((c) => (c.key === 'shop_leave' ? { ...c, label: '买好了，去推门' } : c)) };
      },
      ...Object.fromEntries(Object.entries(shopOn).map(([k, fn]) => [k, (ctx) => {
        const r = fn(ctx);
        for (const m of ctx.alive) {
          m.hpFrac = 1;
          m.status = null;
        }
        return [r, { kind: 'league', title: '推开了联盟的大门', text: '大门在身后缓缓关上。没有退路了。' }];
      }])),
    },
  },
  e4Event(0),
  e4Event(1),
  e4Event(2),
  e4Event(3),
  {
    id: 'champ',
    type: 'beat',
    run(ctx) {
      const c = ctx.R.champion;
      const team = c.team.map((sp, k) => {
        const f = formForTier(sp, 8);
        return { sp: f, lvl: (k === c.team.length - 1 ? 60 : 57 + ctx.ri(0, 1)) + bstAdj(f, 540) };
      });
      ctx.battle(
        { kind: 'champion', tier: 8, terrain: 'league', carryHp: true, foe: { name: `${c.title} ${c.name}`, team, ai: 'smart', items: { superpotion: 2 }, intro: c.lines.intro, winLine: c.lines.win, loseLine: c.lines.lose } },
        { win: 'win', lose: 'lose' },
      );
      return { kind: 'league', icon: 'crown', tag: '冠军战', title: `冠军${c.name}`, text: `长长的走廊尽头，${c.title}${c.name}背对着你站在窗前。\n「${c.lines.intro}」` };
    },
    on: {
      win(ctx) {
        const ends = championEndings(ctx.run);
        if (ctx.flag('redeemed')) ends.push('redeemed');
        ctx.end(ends[0], ends.slice(1));
        return { kind: 'league', icon: 'trophy', title: '你成为了冠军！', text: `${ctx.R.champion.name}：「${ctx.R.champion.lines.win}」\n名人堂的机器亮了起来，记录下了你和伙伴们的名字。` };
      },
      lose(ctx) {
        ctx.end('champ_fail');
        return { kind: 'league', icon: 'heartbreak', title: `败给了冠军${ctx.R.champion.name}`, text: `「${ctx.R.champion.lines.lose}」` };
      },
    },
  },
];

// villain_3 的 betray 需要复用 stop
const EVENT_STORY_ON = STORY_EVENTS.find((e) => e.id === 'villain_3').on;

function pickStarter(ctx, i) {
  const R = ctx.R;
  const sp = R.starters[i];
  const r = ctx.addMon(sp, { origin: 'starter', bond: 40, met: R.home });
  ctx.run.starterUid = r.mon.uid;
  initRival(ctx, i);
  const s = SPECIES[sp];
  ctx.say({
    kind: 'starter',
    icon: 'sparkle',
    title: `你选择了${s.name}！`,
    text: `${ctx.nm(sp)}从精灵球里蹦了出来，${ctx.pick(['歪着头打量你', '一头撞进了你怀里', '围着你转了好几圈', '有点害羞地躲到了桌子后面'])}。\n{prof}：「很好的选择！它是${s.types.map(T).join('/')}属性的，好好相处吧。」\n你还得到了精灵图鉴和 5 个精灵球。`,
  });
  // 传承
  for (const lsp of ctx.run.legacy) {
    ctx.addMon(lsp, { origin: 'legacy', bond: 60, met: R.home });
    ctx.say({
      kind: 'legacy',
      icon: 'infinity',
      tag: '传承',
      title: `一只${SPECIES[lsp].name}跟在你身后`,
      text: `离开研究所时，一只${ctx.nm(lsp)}从草丛里钻出来，蹭了蹭你的腿。\n它看你的眼神，像是认识了你很久很久。`,
    });
  }
  if (ctx.run.mods.egg) {
    const pool = SPECIES_LIST.filter((x) => !x.legendary && stageOf(x.id) === 1 && hasFamily(x.id) && x.rarity >= 2 && x.rarity <= 3 && x.habitats.length);
    const esp = ctx.pick(pool).id;
    ctx.addMon(esp, { origin: 'egg', egg: 4, bond: 50 });
    ctx.say({ kind: 'story', icon: 'egg', title: '博士偷偷塞给你一颗蛋', text: '「别告诉别人哦，这是我托人从外地带回来的。」\n蛋摸起来暖暖的，好像在轻轻动。' });
  }
  if (ctx.run.mods.startRare) {
    const rsp = ctx.pick(['075', '075', '087', '092', '115']);
    ctx.addMon(rsp, { origin: 'alien', bond: 45 });
    ctx.say({ kind: 'story', icon: 'comet', title: `后山的流星：${SPECIES[rsp].name}`, text: `出门的时候，一只${ctx.nm(rsp)}从后山跑了下来，熟门熟路地钻进了你的背包。\n镇上的人都说，它就是那天夜里跟着流星一起来的。` });
  }
  if (ctx.flag('savedmon')) {
    const ssp = ctx.flag('savedmon');
    ctx.addMon(ssp, { origin: 'gift', bond: 55 });
    ctx.say({ kind: 'story', icon: 'heart', title: `小时候救的${SPECIES[ssp].name}来送行了`, text: `镇口，那只你小时候救下的${ctx.nm(ssp)}已经等在那里了。它不肯走，非要跟着你。` });
  }
  return null;
}
