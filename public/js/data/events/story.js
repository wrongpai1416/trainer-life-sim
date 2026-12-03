// 主线剧情：序章、选御三家、劲敌、反派、道馆、冠军之路、联盟
import { SPECIES, SPECIES_LIST } from '../species.js';
import { TYPES } from '../types.js';
import { ITEMS } from '../items.js';
import { stageOf, hasFamily, baseOf, formForTier, bst } from '../../core/monster.js';
import { championEndings } from '../../core/game.js';
import { randomItem, shopChoices, shopOn } from './common.js';

const T = (t) => TYPES[t].name;

// 馆主 / 四天王 / 冠军的正式台词在 regions.js（另一个写手在补）。
// 这里只准备「没填上时」的随机兜底，都是不指名道姓的通用狠话。
const FALLBACK = {
  gymIntro: ['想要徽章？先过了我这关再说。', '让我看看你有几斤几两。', '站稳点，别一回合就躺下。', '来吧，我可不爱等人。'],
  gymWin: ['……有点东西。徽章拿去。', '我输得心服口服。', '这枚徽章，归你了。', '没看走眼，好小子。'],
  gymLose: ['回去再练练吧。', '就这？再来一次。', '徽章哪有那么好拿。', '下回记得先热身。'],
  eliteIntro: ['四天王的门，不是谁都推得开的。', '让我看看你配不配往上走。', '到了我这儿，运气帮不了你。', '能站到这儿，已经不容易了。'],
  eliteWin: ['上去吧，别回头。', '……后生可畏。', '我认输。去会会下一个。', '你比我想的难缠。'],
  eliteLose: ['门在那边，慢走。', '冠军之路，不是散步的地方。', '下次带够伤药再来。', '还差一点。差的那一点，最难。'],
  champIntro: ['能走到这里的人，一只手数得过来。', '最后一关了，别让我失望。', '让我看看冠军之路的尽头，站着的是谁。', '来吧，把本事都拿出来。'],
  champWin: ['新的冠军，诞生了。', '……守了这么久的位子，今天交出去了。', '赢得漂亮。名人堂等你很久了。', '我输了，心甘情愿。'],
  champLose: ['冠军之座，还轮不到你。', '再练十年吧。', '这就是差距。', '下次，别倒得这么快。'],
};
// 有正式台词就用正式的，没有就随机抽一句兜底，绝不露出 undefined
const line = (ctx, v, pool) => v || ctx.pick(FALLBACK[pool]);

// ───────────── 劲敌台词（三种性格） ─────────────
// win = 劲敌输了时说的话，lose = 劲敌赢了时说的话（对应 battle.js 的 winLine/loseLine）
const RIVAL = {
  hot: {
    r1: { intro: '{player}！站住！咱俩先打一场！谁先拿到宝可梦不算，打赢的才算！', win: '可、可恶……！下次！下次我一定赢！', lose: '哈哈哈！看见没！我天生就是干这个的料！' },
    r2: { intro: '哟，{player}！我可是一路打过来的，手感正热乎着呢！', win: '啊啊啊又输了！不行，我得去特训！', lose: '嘿嘿，这回该轮到我了吧！' },
    r3: { intro: '听说你在跟{villain}对着干？那我可不能被你比下去！先打一场！', win: '你……是真的变强了啊。', lose: '我可不是只会耍嘴皮子的！' },
    final: { intro: '{player}。从出发那天起，我就一直在追你的背影。今天——我要踩着它过去！', win: '……哈，到头来还是没追上。去吧！冠军的位子，你替我拿下！', lose: '我赢了……我赢了！！喂，你别哭啊，下次再来！' },
  },
  proud: {
    r1: { intro: '哼，你挑了那只？那我就用这只。属性克制，懂不懂。', win: '……只是运气罢了。', lose: '这，就是实力的差距。' },
    r2: { intro: '又是你。正好，让你看清楚我们之间差多远。', win: '……这一次，我记下了。', lose: '就这点能耐？' },
    r3: { intro: '你最近名声不小。可惜，名声换不来胜负。', win: '……哼。算你有本事。', lose: '这才是本该有的结果。' },
    final: { intro: '……能走到这儿的，果然是你。最后一次了，我不会再输。', win: '我输了。不是运气，是你更强。……上去吧，别让我看走眼。', lose: '我终于赢了你一回。可不知道为什么，一点都不痛快。' },
  },
  gentle: {
    r1: { intro: '{player}！我们一起出发吧！……不过在那之前，先打一场热热身？', win: '好厉害！你的{lead}好帅啊！', lose: '啊……对不起，我是不是下手太重了？' },
    r2: { intro: '{player}，好巧！我刚收了只新伙伴，想给你看看！', win: '你又变强了呢，那我也得加把劲！', lose: '欸，我赢了？你没事吧，要不要先歇会儿？' },
    r3: { intro: '{villain}的事我听说了……你千万要小心。不过，对战还是得认真打的！', win: '嗯，看你这么强，我就放心了。', lose: '你是不是太累了呀？可得好好休息。' },
    final: { intro: '我们约好的，冠军之路见。{player}，谢谢你一直走在我前面——今天，换我陪你走一段！', win: '果然是你呀。去吧，我在这里等你凯旋！', lose: '我们……都拼尽全力了。下次，再一起来一次吧！' },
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
  return `\n被抢走的${ctx.mn(mon)}也被救了出来，它一头扎进你怀里，蹭个没完。`;
}

// ───────────── 道馆 ─────────────
const GYM_FLAVOR = {
  rock: '道馆里堆着半人高的石头，得先搬开挡路的那几块，才找得到馆主。',
  water: '道馆中央一个大泳池，只能踩着浮板往里挪，脚底直打滑。',
  electric: '每道门都要先找到开关，墙上的电火花噼里啪啦。',
  grass: '道馆像个大温室，花开得人睁不开眼，还有蜜蜂在耳边嗡嗡。',
  poison: '一进门就一股怪味，紫色的雾贴着地面爬，看不清脚下。',
  psychic: '满地的传送阵，踩错一个就被弹回门口，你来回被送了三趟。',
  fire: '地板烫得能煎蛋，墙上挂着四个大字：心静自然凉。',
  ground: '地面坑坑洼洼，一脚下去陷到脚踝，鞋里灌满了沙。',
  flying: '道馆建在塔顶，木板楼梯晃晃悠悠，栏杆还缺了一截。',
  bug: '墙上地上全是藤蔓和树枝，脚边时不时爬过几只小虫。',
  normal: '道馆布置得像个客厅，茶几上摆着点心，馆主让你先坐。',
  ghost: '里头黑得伸手不见五指，只有几团鬼火飘来飘去。',
  fighting: '门口的木桩全被打烂了，里面「哈！哈！」的吼声一声接一声。',
  steel: '机器轰隆隆转个不停，传送带绕来绕去，得找对路才能过去。',
  ice: '地面是一整块滑冰，你摔了三跤才挪到馆主跟前。',
  dragon: '正中立着一座龙形石像，灯一打，它的眼睛像在发光。',
  fairy: '到处是粉色的蝴蝶结，空气甜得发腻，你连打了两个喷嚏。',
  dark: '灯光昏暗，你总觉得角落里有人盯着你，一回头又没人。',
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
    foe: { name: `馆主 ${g.name}`, team, ai: n >= 3 ? 'smart' : 'basic', items: n >= 4 ? { potion: Math.floor(n / 3) } : {}, intro: line(ctx, g.lines.intro, 'gymIntro'), winLine: line(ctx, g.lines.win, 'gymWin'), loseLine: line(ctx, g.lines.lose, 'gymLose') },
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
        { kind: 'elite', tier: 8, terrain: 'league', carryHp: true, prize: 5000, foe: { name: `四天王 ${e.name}`, team, ai: 'smart', items: { superpotion: 1 }, intro: line(ctx, e.lines.intro, 'eliteIntro'), winLine: line(ctx, e.lines.win, 'eliteWin'), loseLine: line(ctx, e.lines.lose, 'eliteLose') } },
        { win: 'win', lose: 'lose' },
      );
      return {
        kind: 'league',
        icon: 'pillar',
        tag: '联盟',
        title: `第${['一', '二', '三', '四'][i]}位四天王：${e.name}`,
        text: `四天王「${e.title}」，擅长${T(e.type)}属性。\n${['第一扇门推开，屋里空荡荡的，只有一个人在尽头等你。', '第二扇门后，灯光暗了一截，脚步声被吞得干干净净。', '第三扇门。你能听见自己的心跳，一下比一下响。', '最后一位了。赢下这场，前面就是冠军之间。'][i]}`,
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
          text: `${e.name}：「${line(ctx, e.lines.win, 'eliteWin')}」\n${i < 3 ? '休息区的长椅上，你给大家挨个喷了药，缓过一口气。下一扇门开了。' : '通往冠军之间的楼梯口，联盟的护士给宝可梦做了最后一次检查。「去吧，大家都等着看呢。」'}`,
        };
      },
      lose(ctx) {
        ctx.end('elite_fail');
        return { kind: 'league', icon: 'heartbreak', title: `倒在了四天王${ctx.R.elite[i].name}面前`, text: '眼前一黑。再睁眼，你已经躺在联盟的医务室里，天花板白得晃眼。' };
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
      const t = (id) => ctx.talent(id);
      const lines = [];
      lines.push(ctx.pick([
        '那天下着小雨。',
        '那天的晚霞红得像烧着了。',
        '那天正好是{festival}，全镇都在放烟花。',
        '那是个普普通通的星期二。',
        '那天夜里，镇上的宝可梦一只都没叫。',
        '那天停电了，你是借着一只皮卡丘的光出生的。',
        '那天镇上的钟全都慢了三分钟，至今没人知道为什么。',
        '那是个大雪天，产房外的走廊结了一层冰。',
        '那天清早，镇口的大岩蛇打了个喷嚏，惊动了半条街。',
        '那天没发生什么特别的事，除了你。',
        '那天镇长正好来剪彩，顺手蹭了碗你家的喜面。',
      ]));
      lines.push(ctx.pick([
        '接生的是一只吉利蛋，手法比医生还熟练。',
        '你一出生就没哭，盯着天花板研究了半天。',
        '护士说，你出生第一眼就想去够墙角的一只小拉达。',
        '你是那年全镇唯一的新生儿，镇长亲自来登记。',
        '你出生时攥着小拳头，掰开一看，里面什么也没有。',
        '隔壁的卡比兽睡过了头，没能赶来道喜。',
        '一只波波停在窗台上，看了你一整天。',
        '妈妈说你出生那天起，家里的闹钟就再没准过。',
        '爸爸激动得把你的名字写错了，户口本一直没改。',
        '镇上的宝可梦中心送来一整箱尿布当贺礼。',
        '给你接生的护士，和宝可梦中心那位长得一模一样。',
        '你出生时的体重，跟一只妙蛙种子差不多。',
        '门口莫名其妙排了一队大葱鸭，不知道在等什么。',
        '你的哭声太大，吵醒了后山冬眠的一只熊宝宝。',
        '那天来贺喜的人，一半是冲着你家的喜糖来的。',
      ]));
      if (t('rich')) lines.push('你家的保姆比镇上的训练家还多，摇篮据说是纯金打的。');
      else if (t('poor')) lines.push('你家墙上糊着旧报纸，但妈妈的怀里很暖。');
      if (t('gymfamily')) lines.push('你家三代都是馆主，客厅的徽章多到没地方挂全家福。');
      if (t('dragonblood')) lines.push('奶奶一口咬定，你的曾祖母跟一条龙拜过把子。');
      if (t('alien')) lines.push('那天夜里，后山落下一颗流星，谁也没去看。');
      if (t('chosen')) lines.push('据说你出生那一刻，天上架起一道彩虹，整整十秒才散。');
      if (ctx.run.legacy.length) lines.push('产房窗外，一只宝可梦扒着玻璃看了很久，护士赶都赶不走。');
      return { kind: 'life', icon: 'sprout', title: '你出生在{home}', text: lines.join('') };
    },
  },
  {
    id: 'pro_child',
    type: 'beat',
    run(ctx) {
      const w = () => ctx.nm(ctx.wild({ habitat: ['grass', 'forest', 'city', 'water'], rarityMax: 2 }));
      const pool = [
        () => { ctx.attrUp('courage'); return ['抢了宝可梦的地盘', `你占了一只${w()}的地盘，被它追着跑了三条街。从那以后，你跑得比谁都快。`]; },
        () => { ctx.attrUp('luck'); ctx.set('glowstone'); return ['捡到一块会发光的石头', '你在后山捡到一块会发光的石头，被妈妈当成宝贝，锁进了抽屉。']; },
        () => { ctx.attrUp('courage'); ctx.set('dream'); return ['看了人生第一场冠军赛', '电视里在放冠军赛。你激动得一宿没睡，第二天在作文本上写下「我要当冠军」，老师给了个及格。']; },
        () => { ctx.attrUp('wisdom'); ctx.set('labkid'); return ['溜进了研究所', '你溜进{prof}的研究所，被逮住，罚扫了一个月的地。{prof}却说：这孩子，有点意思。']; },
        () => { ctx.attrUp('courage'); return ['为冰棍打了一架', '你和邻居家的{rival}为最后一根冰棍打了一架。冰棍在地上化了，谁也没吃上。']; },
        () => { ctx.attrUp('charm'); ctx.set('savedmon', ctx.wild({ habitat: ['water', 'grass', 'forest'], rarityMax: 2 })); return ['在河边救了一只宝可梦', `你在河边救了一只湿透的${ctx.nm(ctx.flag('savedmon'))}。它伤好以后，每年都回来蹭你一次。`]; },
        () => { ctx.attrUp('wisdom', 2); return ['把图鉴背了个遍', '你迷上了看图鉴，能背出一百多种宝可梦的习性，就是记不住同学的名字。']; },
        () => ['被抢走了冰淇淋', `一只${w()}抢走了你的冰淇淋。这笔账你记了整整十年。`],
        () => { ctx.set('sawlegend'); ctx.run.mods.legend *= 1.5; return ['雷雨夜的巨大影子', '一个雷雨夜，你看见天上掠过一道巨大的影子。大人们都说你看花了眼。']; },
        () => { ctx.attrUp('wisdom'); return ['知识竞赛拿了第一', '你在镇里的宝可梦知识竞赛拿了第一，奖品是一本厚得能垫桌脚的笔记本。']; },
        () => { ctx.attrUp('charm'); ctx.set('groomer'); return ['学会了给宝可梦梳毛', '你帮奶奶照看她的宝可梦，学会了梳毛。打那以后，路过的宝可梦都爱往你身上蹭。']; },
        () => { ctx.attrUp('luck'); return ['抽中了一等奖', '你在镇上抽奖抽中一等奖——一整年的免费冰淇淋。那年你胖了八斤。']; },
        () => { ctx.attrUp('courage'); return ['掉进了池塘', `你掉进池塘，被一只${w()}拖上了岸。从那天起，你再也不怕水了。`]; },
        () => { ctx.attrUp('wisdom'); return ['拆了家里的电饭煲', '你把家里的电饭煲拆开研究，装回去以后多出三颗螺丝，饭还能煮，就是有点糊。']; },
        () => { ctx.attrUp('courage'); return ['摔了也要跑完', '运动会上你摔破了膝盖，还是一瘸一拐跑完了全程。最后一名，掌声最响。']; },
        () => { ctx.attrUp('courage'); return ['第一次看道馆战', '爸爸带你看了场道馆战。你记住了馆主下场前那句话：别怂。']; },
        () => { ctx.set('oldmapkid'); return ['床底下的旧地图', '你在床底翻出爷爷留下的旧地图，上面画着个看不懂的记号，还粘着一块口香糖。']; },
        () => { ctx.attrUp('luck'); return ['每天早起看日出', '你每天去镇子东头看日出。镇上的老人说，起得早的孩子，运气差不到哪儿去。']; },
        () => { ctx.run.mods.typeBoost.flying = (ctx.run.mods.typeBoost.flying || 1) * 1.6; return ['学会了吹口哨', '你学会了吹口哨，一吹，附近的鸟宝可梦全飞过来，邻居很有意见。']; },
        () => { ctx.attrUp('charm'); return ['当上了班长', '你当上了班长，主要工作是擦黑板和收作业。你干得一丝不苟。']; },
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
        extra += '她又翻出你小时候捡的那块会发光的石头：「带上，说不定派得上用场。」';
      }
      if (ctx.flag('oldmapkid')) {
        gifts.push(ctx.give('oldmap'));
        extra += '你顺手把爷爷那张旧地图也塞进了背包。';
      }
      if (ctx.talent('rich')) extra += '爸爸往你兜里塞了张金卡：「不够就刷，别饿着自己。」';
      return {
        kind: 'life',
        icon: 'gift',
        title: '十岁生日，出发的日子',
        text: `今天是你的十岁生日，也是能当训练家的日子。妈妈一早就把背包收拾好了，塞进了${gifts.join('、')}。${extra}\n「去吧，{player}。累了就回家，饭给你留着。」`,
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
        title: '{prof}的桌上摆着三颗精灵球',
        text: `${ctx.flag('labkid') ? '「哟，当年那个扫地的小鬼！」' : ''}{prof}推了推眼镜：「这三只，挑一只当你的第一个伙伴。挑好了可不能反悔。」\n${st.map((id) => `【${SPECIES[id].name}】${SPECIES[id].desc}`).join('\n')}`,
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
        text: `${ctx.talent('childhood') ? '从小一起长大的' : '隔壁家的'}{rival}撞开研究所的门，一把抄起最后一颗精灵球——是${ctx.nm(sp)}！\n「${rivalLine(ctx, 'r1', 'intro')}」`,
      };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        return { kind: 'rival', title: '第一场对战，赢了！', text: `{rival}：「${rivalLine(ctx, 'r1', 'win')}」\n{prof}笑了：「不错嘛。去吧，外面的世界大着呢。」` };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '第一场对战，输了……', text: `{rival}：「${rivalLine(ctx, 'r1', 'lose')}」\n{prof}拍拍你的肩膀：「第一场而已。宝可梦跟人一样，是会长大的。」` };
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
        text: `「{player}，路上还顺吗？给你寄了点东西。」\n你收到了${g}。\n「对了，最近有人说看见了${ctx.R.legend.title}……真的假的我也说不准，你路上留个心。」`,
      };
    },
  },

  // ═════════════ 劲敌 ═════════════
  {
    id: 'rival_2',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'r2', 3, -1, 'basic');
      return { kind: 'rival', icon: 'bolt', tag: '劲敌', title: '在{place}又碰上了{rival}', text: `「${rivalLine(ctx, 'r2', 'intro')}」` };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        const gift = ctx.give('superpotion');
        return { kind: 'rival', title: '又赢了{rival}', text: `「${rivalLine(ctx, 'r2', 'win')}」\n{rival}往你手里塞了${gift}，转身就跑。` };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return { kind: 'rival', title: '输给了{rival}', text: `「${rivalLine(ctx, 'r2', 'lose')}」${ctx.lostMoney ? `\n你慌乱中掉了 ${ctx.lostMoney} 金币。` : ''}` };
      },
    },
  },
  {
    id: 'rival_3',
    type: 'beat',
    run(ctx) {
      rivalBeat(ctx, 'r3', 4, -1, 'basic');
      return { kind: 'rival', icon: 'bolt', tag: '劲敌', title: '{rival}堵在了路口', text: `{rival}的队伍明显壮了一圈。\n「${rivalLine(ctx, 'r3', 'intro')}」` };
    },
    on: {
      win(ctx) {
        ctx.run.rival.losses++;
        return {
          kind: 'rival',
          title: '{rival}心服口服',
          text: `「${rivalLine(ctx, 'r3', 'win')}」\n打完这场，{rival}一屁股坐在路边台阶上，半天没起来：「说真的……有时候真想干脆别打了。」`,
          choices: [
            { key: 'goon', label: '约好联盟再见，继续赶路' },
            { key: 'shop', label: '和{rival}一起不干了，开家店（结束旅程）', tag: '结局' },
          ],
        };
      },
      lose(ctx) {
        ctx.run.rival.wins++;
        return {
          kind: 'rival',
          title: '{rival}赢了这一局',
          text: `「${rivalLine(ctx, 'r3', 'lose')}」\n{rival}伸手把你从地上拽起来：「别垂头丧气的。要不……咱俩都别卷了？」`,
          choices: [
            { key: 'goon', label: '擦擦脸，继续赶路' },
            { key: 'shop', label: '和{rival}一起不干了，开家店（结束旅程）', tag: '结局' },
          ],
        };
      },
      goon: () => ({ kind: 'rival', title: '你们各自上路', text: '{rival}冲你挥挥手，往相反的方向跑了。下次见面，大概就是冠军之路上了。' }),
      shop(ctx) {
        ctx.end('rival_shop');
        return { kind: 'rival', icon: 'home', title: '你们当场拍了板', text: '「不打了，累。」「我也是。」\n两个人一合计，在{town}盘了个小店面，招牌还没想好名字。' };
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
        text: `你们俩的战绩是 ${rec.losses} 胜 ${rec.wins} 负。\n「${rivalLine(ctx, 'final', 'intro')}」`,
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
        const gift = ctx.give('superpotion');
        return { kind: 'rival', title: '{rival}赢了，但路还没走完', text: `「${rivalLine(ctx, 'final', 'lose')}」\n{rival}把${gift}塞进你手里：「去联盟吧，别让我白赢这一场。」` };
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
        title: '穿黑衣服的人在抢宝可梦',
        text: `{place}的岔路上，两个${V.grunt}围着一个哭鼻子的小孩，要抢他怀里的宝可梦。\n「小鬼，乖乖交出来！我们${V.name}看上的东西，还没有拿不到的！」`,
        choices: [
          { key: 'fight', label: '冲上去拦住他们', tag: '战斗' },
          { key: 'police', label: '悄悄去叫警察' },
          { key: 'ignore', label: '假装没看见' },
          canJoin ? { key: 'join', label: `问问${V.name}还招不招人`, tag: '暗面' } : null,
        ],
      };
    },
    on: {
      fight(ctx) {
        ctx.battle({ kind: 'villain', prize: 800, foe: { name: ctx.R.villain.grunt, team: villainTeam(ctx, 2, -1), ai: 'basic', intro: '哪来的小鬼？找打！', winLine: '可恶……你给我记住！', loseLine: '哈哈，不自量力！' } }, { win: 'win', lose: 'lose' });
        return { kind: 'villain', title: '挡在了小孩前面', text: '「住手！」你和{lead}一步跨到小孩前头。' };
      },
      win(ctx) {
        ctx.set('villainFoe');
        ctx.attrUp('courage');
        return { kind: 'villain', icon: 'star', title: `赶跑了${ctx.R.villain.name}`, text: `${ctx.R.villain.grunt}撒腿就跑。小孩一边抽噎一边道谢，把兜里的${ctx.give(randomItem(ctx))}硬塞给了你。\n跑之前，他们好像嘀咕了一句「${ctx.R.villain.facility}」……` };
      },
      lose(ctx) {
        const victim = ctx.member({ exclude: true });
        let t = '';
        if (victim) {
          ctx.removeMon(victim, '被抢走');
          ctx.run.gone.pop();
          ctx.set('stolenMon', victim);
          t = `更糟的是——他们顺手把你的${ctx.mn(victim)}也抢走了！`;
        } else {
          const m = ctx.money(-Math.min(ctx.run.money, 1000));
          t = `他们还顺走了你 ${m} 金币。`;
        }
        return { kind: 'villain', icon: 'heartbreak', title: `被${ctx.R.villain.name}打趴了`, text: `你被撂倒在地，${ctx.R.villain.grunt}抢了小孩的宝可梦扬长而去。${t}\n「${ctx.R.villain.name}……这笔账我记下了。」` };
      },
      police(ctx) {
        if (ctx.attr('wisdom') >= 6 || ctx.chance(0.5)) {
          ctx.set('villainFoe');
          return { kind: 'villain', title: '警察及时赶到', text: `你悄悄报了警。警笛一响，${ctx.R.villain.grunt}四散奔逃。小孩的妈妈非要塞给你${ctx.give('potion', 2)}。` };
        }
        return { kind: 'villain', title: '警察来晚了一步', text: `等你带着警察回来，${ctx.R.villain.grunt}早带着宝可梦跑了。小孩哭着说，他们往${ctx.R.villain.facility}的方向去了。` };
      },
      ignore(ctx) {
        ctx.attrUp('courage', -1);
        return { kind: 'villain', title: '你低着头走了过去', text: '背后是小孩的哭声。{lead}一直回头看，你却加快了脚步。\n那天晚上，你翻来覆去很久没睡着。' };
      },
      join(ctx) {
        ctx.set('villainPath');
        ctx.achieve('villain_join');
        return {
          kind: 'villain',
          icon: 'mask',
          tag: '暗面',
          title: `加入了${ctx.R.villain.name}`,
          text: `${ctx.R.villain.grunt}愣了一下，随即哈哈大笑：「有意思！小鬼，明天去${ctx.R.villain.facility}附近报到。」\n他们放走了那个小孩——算是给你的见面礼。你换上了一身黑制服，袖子有点长。`,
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
          text: `干部${V.admins[0]}把一张图纸拍在桌上：「今晚行动，目标${V.facility}。你负责引开守卫，别搞砸了。」\n你盯着图纸，手心全是汗。`,
          choices: [
            { key: 'mission', label: '执行任务', tag: '暗面' },
            { key: 'mole', label: '偷偷给警察通风报信' },
            { key: 'quit', label: '摊牌：我不干了！', tag: '战斗' },
          ],
        };
      }
      return {
        kind: 'villain', icon: 'mask', tag: V.name,
        title: `${V.name}占了${V.facility}`,
        text: `${V.facility}外头围满了人。听说${V.name}闯了进去，把研究员全锁了起来。${ctx.flag('stolenMon') ? `\n你攥紧了拳头——被抢走的${ctx.mn(ctx.flag('stolenMon'))}，说不定就在里面。` : ''}`,
        choices: [
          { key: 'raid', label: '从后门溜进去', tag: '战斗' },
          { key: 'wait', label: '在外面等警察' },
        ],
      };
    },
    on: {
      raid(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 2500, foe: { name: `${V.name}干部 ${V.admins[0]}`, team: villainTeam(ctx, 3, 0), ai: 'smart', items: { potion: 1 }, intro: '又是你这个碍事的小鬼！', winLine: '哼……今天先到这儿。真正的计划，你们想都想不到。', loseLine: '这就是跟我们作对的下场！' } }, { win: 'raid_win', lose: 'raid_lose' });
        return { kind: 'villain', title: `潜入${ctx.R.villain.facility}`, text: `你顺着通风管爬进去，一出来正撞上干部${ctx.R.villain.admins[0]}。` };
      },
      raid_win(ctx) {
        ctx.set('villainFoe');
        ctx.attrUp('courage');
        const back = returnStolen(ctx);
        return { kind: 'villain', icon: 'star', title: `把${ctx.R.villain.name}赶出了${ctx.R.villain.facility}`, text: `研究员们被放了出来，所长一把握住你的手，塞给你${ctx.give('candy')}和${ctx.give('ultraball')}。${back}\n临走前，你听见干部的对讲机里冒出一句：「……${ctx.R.legend.place}那边，准备好了。」` };
      },
      raid_lose(ctx) {
        return { kind: 'villain', title: '被干部扔了出来', text: `你没打过${ctx.R.villain.admins[0]}，被拎着领子丢出了大门。等警察赶到，他们早带着资料撤了。` };
      },
      wait(ctx) {
        return { kind: 'villain', title: '警察包围了大楼', text: `等了一下午，警察总算冲了进去——里头只剩翻得乱七八糟的资料柜。${ctx.R.villain.name}拿走了关于${ctx.R.legend.title}的研究资料。` };
      },
      mission(ctx) {
        ctx.set('villainDeep');
        ctx.money(3000);
        return { kind: 'villain', icon: 'mask', title: '任务办妥了', text: `守卫被你引开，${ctx.R.villain.name}顺利拿到了关于${ctx.R.legend.title}的资料。干部丢给你一个鼓鼓的信封，里面是 3000 金币：「干得漂亮，新人。」\n{lead}没像往常那样蹭你，只是盯着你看。` };
      },
      mole(ctx) {
        ctx.set('villainMole');
        ctx.attrUp('wisdom');
        return { kind: 'villain', icon: 'eye', title: '你当上了卧底', text: `你躲在厕所里给警察发了条短信。行动黄了，${ctx.R.villain.name}到处抓内鬼——还好，没人往你身上想。` };
      },
      quit(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 1500, foe: { name: `${V.name}干部 ${V.admins[0]}`, team: villainTeam(ctx, 3, 0), ai: 'smart', intro: '想走？没那么容易！', winLine: '……随你便。叛徒可没好下场。', loseLine: '乖乖滚回去干活！' } }, { win: 'quit_win', lose: 'quit_lose' });
        return { kind: 'villain', title: '你把制服摔在了地上', text: `「我不干了。」\n干部${V.admins[0]}的脸一下沉了下来。` };
      },
      quit_win(ctx) {
        ctx.set('villainPath', false);
        ctx.set('villainFoe');
        return { kind: 'villain', icon: 'feather', title: `甩掉了${ctx.R.villain.name}`, text: '你头也不回地走出基地。外面的太阳有点刺眼，{lead}却在你脚边高兴地蹦来蹦去。' };
      },
      quit_lose(ctx) {
        return { kind: 'villain', title: '没能走成', text: '你被撂倒了。干部冷冷地说：「这回就当没听见。再说第二遍，后果自负。」' };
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
          text: `${L.omen}。\n首领${V.boss}站在祭坛正中：「${V.goal}——今天，就是梦想成真的日子。」\n他回头瞥了你一眼：「守好入口，一只苍蝇也别放进来。」`,
          choices: [
            { key: 'help', label: '守在入口（结束旅程）', tag: '结局' },
            { key: 'betray', label: '转身冲向首领', tag: '战斗' },
          ],
        };
      }
      return {
        kind: 'villain', icon: 'storm', tag: '决战',
        title: `${L.place}上空乌云压顶`,
        text: `${L.omen}。\n你赶到${L.place}时，${V.name}首领${V.boss}正在祭坛前念念有词。\n「${V.goal}……没人拦得住我。」`,
        choices: [{ key: 'stop', label: `阻止${V.boss}`, tag: '战斗' }],
      };
    },
    on: {
      stop(ctx) {
        const V = ctx.R.villain;
        ctx.battle({ kind: 'villain', prize: 6000, foe: { name: `${V.bossTitle} ${V.boss}`, team: ctx.team(V.bossTeam, { lvlOffset: 1 }), ai: 'smart', items: { superpotion: 1 }, intro: '又是你。……也罢，就让你亲眼看着新世界诞生。', winLine: '怎么可能……我的计划……', loseLine: '看吧，这就是力量的差距。' } }, { win: 'boss_win', lose: 'boss_lose' });
        return { kind: 'villain', title: `与${ctx.R.villain.boss}决战`, text: '「到此为止了！」你和{lead}挡在了祭坛前。' };
      },
      betray(ctx) {
        ctx.set('betrayed');
        return EVENT_STORY_ON.stop(ctx);
      },
      help(ctx) {
        ctx.end('villain');
        return { kind: 'villain', icon: 'mask', title: '你守住了入口', text: `身后是震天的轰鸣。${ctx.R.legend.title}的咆哮压过整个${ctx.R.name}的上空。\n你没有回头。` };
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
          text: `${ctx.R.villain.boss}倒下的瞬间，祭坛裂开一道缝，一道光直冲云霄——是传说中的${L.title}，${ctx.nm(sp)}！\n它低头看着你，眼里没有恨意，只有好奇。${back}`,
          choices: [
            { key: 'l_fight', label: '和它对战，试着收服', tag: '战斗' },
            ctx.has('masterball') ? { key: 'l_master', label: '扔出大师球' } : null,
            { key: 'l_watch', label: '目送它离开' },
            canFollow ? { key: 'l_follow', label: '跟它一起走（结束旅程）', tag: '结局' } : null,
          ],
        };
      },
      boss_lose(ctx) {
        const L = ctx.R.legend;
        ctx.set('legendLost');
        return { kind: 'legend', icon: 'storm', title: `${ctx.R.legend.title}挣脱了束缚`, text: `你倒下了。${ctx.R.villain.boss}狂笑着启动了装置——可${ctx.nm(L.id)}的力量远超他的算计。它挣断锁链，冲破云层，一眨眼就没了踪影。\n${ctx.R.villain.name}的计划泡了汤，你也错过了与它照面的机会。` };
      },
      l_fight(ctx) {
        const sp = ctx.data.legend;
        ctx.battle(
          { kind: 'legend', tier: 8, canRun: false, canCatch: true, countLoss: false, foe: { name: SPECIES[sp].name, team: [{ sp, lvl: ctx.lvl + 3 }], ai: 'basic' } },
          { win: 'l_win', lose: 'l_lose', caught: 'l_caught' },
        );
        return { kind: 'legend', title: `${SPECIES[sp].name}接受了挑战`, text: '它发出一声长鸣，整片天空都跟着震了震。' };
      },
      l_master(ctx) {
        ctx.take('masterball');
        const r = ctx.addMon(ctx.data.legend, { origin: 'legend', bond: 30 });
        ctx.set('legendCaught');
        return { kind: 'legend', icon: 'ball', title: `收服了${SPECIES[ctx.data.legend].name}！`, text: `大师球划出一道紫色的弧线。没有挣扎，没有晃动——传说，就这样成了你的伙伴。${r.text ? '\n' + r.text : ''}` };
      },
      l_caught(ctx) {
        ctx.set('legendCaught');
        return { kind: 'legend', icon: 'star', title: `收服了${SPECIES[ctx.data.legend].name}！`, text: `精灵球剧烈地晃着……一下、两下、三下。\n「咔哒。」\n你一屁股坐在地上，半天没说出话来。${ctx.caught && ctx.caught.text ? '\n' + ctx.caught.text : ''}` };
      },
      l_win(ctx) {
        ctx.set('legendGone');
        return { kind: 'legend', title: `${SPECIES[ctx.data.legend].name}化作光芒走了`, text: '它像是认可了你的本事，在空中盘旋三圈，钻进云层不见了。' };
      },
      l_lose(ctx) {
        ctx.set('legendGone');
        return { kind: 'legend', title: `${SPECIES[ctx.data.legend].name}飞走了`, text: '你的宝可梦全倒下了。它看了你最后一眼，转身冲向远方。' };
      },
      l_watch(ctx) {
        ctx.set('legendGone');
        ctx.achieve('legend_watch');
        ctx.bondAll(5);
        ctx.attrUp('luck');
        return { kind: 'legend', icon: 'feather', title: `目送${SPECIES[ctx.data.legend].name}离开`, text: '有些家伙，不属于任何人。它在你头顶绕了一圈，丢下一根还在发光的羽毛，消失了。\n你捡起羽毛，总觉得自己的运气变好了点。' };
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
        return { kind: 'story', icon: 'eye', title: '有人在远处看着你', text: '山坡上站着个披冠军披风的身影，远远看了你一会儿，转身走了，一句话也没留下。' };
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
          ? `路中间站着一个跟你长得一模一样的人，身后跟着的宝可梦你全都眼熟。\n「我叫${c.name}。在那条世界线上，我当上了${regionName}冠军。」\n他顿了顿：「${c.motto || '……'}」`
          : `一个披着冠军披风的训练家拦住了你。\n「我是${c.name}，在我的世界里，已经是${regionName}的冠军了。」\n「${c.motto || '……'}」`,
        choices: [
          { key: 'fight', label: '接受挑战', tag: '战斗' },
          { key: 'decline', label: '还不是时候' },
        ],
      };
    },
    on: {
      fight(ctx) {
        const c = ctx.data.champ;
        ctx.battle({ kind: 'npc', countLoss: false, prize: 3000, foe: { name: `冠军 ${c.name}`, team: ctx.data.team, ai: 'smart', items: { potion: 1 }, intro: c.motto || '来吧。', winLine: '……原来这条世界线的冠军，会是你。', loseLine: '想超过我的世界线，还早着呢。' } }, { win: 'win', lose: 'lose' });
        return { kind: 'npc', title: `和冠军${c.name}对战`, text: '你举起精灵球的瞬间，脚下的影子裂成了两道。两条世界线，在这里撞上了。' };
      },
      win(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: true, seed: c.seed, past: c.past });
        ctx.run.stats.npcWins++;
        const gift = ctx.give(ctx.chance(0.5) ? 'candy' : 'ultraball');
        ctx.attrUp('courage');
        return { kind: 'npc', icon: 'medal', title: `战胜了其他世界线的冠军${c.name}`, text: `${c.name}摘下帽子笑了笑：「不错。我在我的世界等你。」\n他留下${gift}，身影一点点变透明，没了。` };
      },
      lose(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: false, seed: c.seed, past: c.past });
        return { kind: 'npc', title: `输给了冠军${c.name}`, text: `「你还差一口气。不过我看得出来——你迟早走到我这一步。」\n${c.name}消失了，像从没出现过。` };
      },
      decline(ctx) {
        const c = ctx.data.champ;
        ctx.run.npcMet.push({ key: (c.past ? 'p' : 'n') + c.id, id: c.id, name: c.name, won: null, seed: c.seed, past: c.past });
        return { kind: 'npc', title: '你婉拒了挑战', text: `${c.name}点点头：「也行。等你当上冠军，我们再碰。」` };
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
        title: retry ? `再战${g.name}` : `抵达${ctx.seg.town}，挑战${g.name}`,
        text: retry
          ? `${g.title}${g.name}又站回了场地中央，这次换你先开口。`
          : `${GYM_FLAVOR[g.type]}\n${g.title}${g.name}擅长${T(g.type)}属性。${ctx.tflag('gymfamily') ? '\n馆主盯着你的脸看了两秒，像是认出了谁。' : ''}`,
      };
    },
    on: {
      win(ctx) {
        const g = ctx.R.gyms[ctx.tier];
        const old = ctx.tier;
        ctx.run.badges++;
        ctx.bondAll(4);
        ctx.say({ kind: 'badge', icon: 'medal', tone: g.type, tag: `徽章 ${ctx.run.badges}/8`, title: `拿到了${g.badge}！`, text: `${g.name}：「${line(ctx, g.lines.win, 'gymWin')}」\n顺带还有 ${1000 * ctx.run.badges} 金币奖金落袋。` });
        ctx.growUp(old);
        const n = ctx.run.badges;
        if (n >= 5 && n <= 7 && !ctx.flag('gymOffer') && (ctx.attr('courage') >= 8 || ctx.tflag('gymfamily')) && ctx.chance(0.2)) {
          ctx.set('gymOffer');
          return {
            kind: 'choice',
            icon: 'stadium',
            title: `${g.name}想把道馆交给你`,
            text: `赛后，${g.name}没急着送客，反而问你愿不愿意留下来，接手这座道馆。看样子不是开玩笑。`,
            choices: [
              { key: 'inherit', label: '接手道馆（结束旅程）', tag: '结局' },
              { key: 'decline_gym', label: '我还想往前走' },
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
          text: `「${line(ctx, g.lines.lose, 'gymLose')}」\n你在宝可梦中心睁开眼，${ctx.lostMoney ? `钱包轻了 ${ctx.lostMoney} 金币。` : ''}带着大家去${ctx.seg.town}郊外练了三天——全队都壮实了一点。`,
        };
      },
      inherit(ctx) {
        ctx.end('gymleader');
        return { kind: 'gym', icon: 'key', title: '你接过了道馆的钥匙', text: '老馆主拍拍你的肩膀，转身走了。道馆的牌匾上，换了个新名字。' };
      },
      decline_gym(ctx) {
        return { kind: 'gym', title: '你婉拒了邀请', text: `${ctx.R.gyms[ctx.tier - 1].name}哈哈大笑：「好！我就喜欢有野心的年轻人。等你当上冠军，回来看我。」` };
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
        text: `守门人数了数你的八枚徽章，点头让开：「能走出这条路的，才有资格站在联盟门口。」\n洞里有宝可梦在低吼，听不出是哪一种。${ctx.lead() ? '{lead}贴着你的腿，不肯走在前面。' : ''}`,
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
        text: '大门上刻满了历代冠军的名字，从上到下密密麻麻。四天王和冠军就在里面。\n「进去就不能回头了，中途只许稍微喘口气。准备好了？」',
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
        return { kind: 'league', title: '大门在身后合上了', text: '哐当一声。没有退路了。' };
      },
      shop(ctx) {
        return { kind: 'choice', icon: 'bag', title: '联盟商店', text: '「祝你武运昌隆。」店员把货架擦得锃亮，连灰都不敢落。', choices: shopChoices(ctx, 5).map((c) => (c.key === 'shop_leave' ? { ...c, label: '买好了，去推门' } : c)) };
      },
      ...Object.fromEntries(Object.entries(shopOn).map(([k, fn]) => [k, (ctx) => {
        const r = fn(ctx);
        for (const m of ctx.alive) {
          m.hpFrac = 1;
          m.status = null;
        }
        return [r, { kind: 'league', title: '推开了联盟的大门', text: '大门在身后缓缓合上。没有退路了。' }];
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
        { kind: 'champion', tier: 8, terrain: 'league', carryHp: true, foe: { name: `${c.title} ${c.name}`, team, ai: 'smart', items: { superpotion: 2 }, intro: line(ctx, c.lines.intro, 'champIntro'), winLine: line(ctx, c.lines.win, 'champWin'), loseLine: line(ctx, c.lines.lose, 'champLose') } },
        { win: 'win', lose: 'lose' },
      );
      return { kind: 'league', icon: 'crown', tag: '冠军战', title: `冠军${c.name}`, text: `走廊很长，尽头站着${c.title}${c.name}，背对着你望向窗外。\n「${line(ctx, c.lines.intro, 'champIntro')}」` };
    },
    on: {
      win(ctx) {
        const ends = championEndings(ctx.run);
        if (ctx.flag('redeemed')) ends.push('redeemed');
        ctx.end(ends[0], ends.slice(1));
        return { kind: 'league', icon: 'trophy', title: '你成为了冠军！', text: `${ctx.R.champion.name}：「${line(ctx, ctx.R.champion.lines.win, 'champWin')}」\n名人堂的机器亮了起来，把你和伙伴们的名字一行行刻了上去。` };
      },
      lose(ctx) {
        ctx.end('champ_fail');
        return { kind: 'league', icon: 'heartbreak', title: `败给了冠军${ctx.R.champion.name}`, text: `「${line(ctx, ctx.R.champion.lines.lose, 'champLose')}」` };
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
    text: `${ctx.nm(sp)}从精灵球里蹦出来，${ctx.pick(['歪着头把你上下打量了一遍', '一头拱进了你怀里', '绕着你转了三圈', '有点认生，躲到了桌子后面'])}。\n{prof}：「挑得好！它是${s.types.map(T).join('/')}属性的，好好相处。」\n你还拿到了宝可梦图鉴和 5 个精灵球。`,
  });
  // 传承
  for (const lsp of ctx.run.legacy) {
    ctx.addMon(lsp, { origin: 'legacy', bond: 60, met: R.home });
    ctx.say({
      kind: 'legacy',
      icon: 'infinity',
      tag: '传承',
      title: `一只${SPECIES[lsp].name}跟在你身后`,
      text: `离开研究所时，一只${ctx.nm(lsp)}从草丛里钻出来，蹭了蹭你的裤腿。\n它看你的眼神，像是认识了你很多年。`,
    });
  }
  if (ctx.run.mods.egg) {
    const pool = SPECIES_LIST.filter((x) => !x.legendary && stageOf(x.id) === 1 && hasFamily(x.id) && x.rarity >= 2 && x.rarity <= 3 && x.habitats.length);
    const esp = ctx.pick(pool).id;
    ctx.addMon(esp, { origin: 'egg', egg: 4, bond: 50 });
    ctx.say({ kind: 'story', icon: 'egg', title: '博士偷偷塞给你一颗蛋', text: '「别声张，这是我托人从外地弄来的。」\n蛋捧在手里暖暖的，好像还轻轻动了一下。' });
  }
  if (ctx.run.mods.startRare) {
    const rsp = ctx.pick(['075', '075', '087', '092', '115']);
    ctx.addMon(rsp, { origin: 'alien', bond: 45 });
    ctx.say({ kind: 'story', icon: 'comet', title: `后山的流星：${SPECIES[rsp].name}`, text: `出门的时候，一只${ctx.nm(rsp)}从后山颠颠地跑下来，熟门熟路钻进了你的背包。\n镇上的人都说，它是那年跟着流星一块儿来的。` });
  }
  if (ctx.flag('savedmon')) {
    const ssp = ctx.flag('savedmon');
    ctx.addMon(ssp, { origin: 'gift', bond: 55 });
    ctx.say({ kind: 'story', icon: 'heart', title: `小时候救的${SPECIES[ssp].name}来送行了`, text: `镇口，那只你小时候救过的${ctx.nm(ssp)}已经等在那儿了。它赖着不走，非要跟你一块儿。` });
  }
  return null;
}
