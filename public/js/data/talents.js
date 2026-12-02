// 天赋（开局十连抽选三个）
// grade：0 普通 / 1 稀有 / 2 史诗 / 3 传说
// 效果字段：
//   attrs     属性加减 { courage 勇气, wisdom 智慧, charm 魅力, luck 运气 }
//   money     初始金币倍率      items  初始道具
//   shiny     闪光率倍率        catch  捕获率加成（0.1 = +10%）
//   typeBoost 某属性遭遇率倍率  extra  每章多经历几件事
//   bond      羁绊增长倍率      train  每过一座道馆额外特训次数
//   startTrain 开局特训次数     evoShift 进化提前(-1)/推迟(+1)
//   dmgType   某属性伤害倍率    dmgCat  物理/特殊伤害倍率
//   legend    传说遭遇率倍率    egg / startRare / legacyExtra / noLossOnce / keepMoney / hint / finalBoost
//   flag      给剧情事件判断用的标记

export const TALENTS = [
  { id: 'rich', name: '富二代', grade: 1, desc: '初始金币×5，还带了3个高级灵球。', money: 5, items: { greatball: 3 } },
  { id: 'poor', name: '穷小子', grade: 0, desc: '初始金币减半，但捡东西的眼神特别好。', money: 0.5, flag: 'finder' },
  { id: 'chosen', name: '天选之人', grade: 3, desc: '运气+3，传说精灵更容易注意到你。', attrs: { luck: 3 }, legend: 2.5 },
  { id: 'dragonblood', name: '龙之血脉', grade: 2, desc: '龙系精灵遭遇率大幅提升。', typeBoost: { dragon: 8 } },
  { id: 'bugfan', name: '虫虫爱好者', grade: 0, desc: '虫系精灵遭遇率提升，而且更愿意跟你走。', typeBoost: { bug: 3 }, flag: 'bugfan' },
  { id: 'fisher', name: '钓鱼佬', grade: 0, desc: '旅途中经常有机会钓鱼，空军概率极低。', flag: 'fisher', items: { rod: 1 } },
  { id: 'lost', name: '路痴', grade: 0, desc: '经常迷路，每一章都会多经历一件事。', extra: 1, flag: 'lost' },
  { id: 'shy', name: '社恐', grade: 0, desc: '魅力-2，但精灵和你的羁绊增长翻倍。', attrs: { charm: -2 }, bond: 2 },
  { id: 'social', name: '社牛', grade: 1, desc: '魅力+2，路人特别喜欢送你东西。', attrs: { charm: 2 }, flag: 'social' },
  { id: 'shinybody', name: '闪光体质', grade: 2, desc: '闪光精灵出现率×8。', shiny: 8 },
  { id: 'nephew', name: '博士的远房侄子', grade: 1, desc: '出发时博士偷偷塞给你一颗精灵蛋。', egg: true },
  { id: 'stubborn', name: '不服输', grade: 1, desc: '第一次战败不计入失败次数。', noLossOnce: true },
  { id: 'glutton', name: '大胃王', grade: 0, desc: '经常因为吃东西触发事件。', flag: 'foodie' },
  { id: 'scholar', name: '学霸', grade: 1, desc: '智慧+2，战斗中能看出招式的克制效果。', attrs: { wisdom: 2 }, hint: true },
  { id: 'athlete', name: '体育生', grade: 0, desc: '勇气+2。', attrs: { courage: 2 } },
  { id: 'lucky', name: '欧皇', grade: 2, desc: '运气+2，收服成功率大幅提升。', attrs: { luck: 2 }, catch: 0.2 },
  { id: 'unlucky', name: '非酋', grade: 0, desc: '运气-2，但每次倒霉都会让你更坚强。', attrs: { luck: -2 }, flag: 'unlucky' },
  { id: 'whisperer', name: '精灵语者', grade: 2, desc: '能听懂精灵的心声，野生精灵更愿意主动加入。', catch: 0.1, flag: 'whisperer' },
  { id: 'trainer', name: '训练狂魔', grade: 1, desc: '每过一座道馆，全队额外特训一次。', train: 1 },
  { id: 'collector', name: '收藏家', grade: 0, desc: '更容易遇到稀有道具。', flag: 'finder' },
  { id: 'nightowl', name: '夜猫子', grade: 0, desc: '幽灵、恶系精灵遭遇率提升。', typeBoost: { ghost: 3, dark: 3 }, flag: 'night' },
  { id: 'earlybird', name: '早起的鸟儿', grade: 0, desc: '飞行系精灵遭遇率提升。', typeBoost: { flying: 3 } },
  { id: 'hydrophobia', name: '怕水', grade: 0, desc: '水系精灵好像不太愿意靠近你。', typeBoost: { water: 0.25 } },
  { id: 'firechild', name: '火之子', grade: 1, desc: '火系招式伤害提升15%。', dmgType: { fire: 1.15 } },
  { id: 'waterchild', name: '水之子', grade: 1, desc: '水系招式伤害提升15%。', dmgType: { water: 1.15 } },
  { id: 'grasschild', name: '草之子', grade: 1, desc: '草系招式伤害提升15%。', dmgType: { grass: 1.15 } },
  { id: 'otaku', name: '二次元', grade: 0, desc: '妖精、超能系精灵遭遇率提升。', typeBoost: { fairy: 3, psychic: 3 } },
  { id: 'explorer', name: '冒险家', grade: 1, desc: '勇气+1，洞穴和遗迹里的奇遇更多。', attrs: { courage: 1 }, flag: 'explorer' },
  { id: 'childhood', name: '劲敌的青梅竹马', grade: 1, desc: '劲敌对你格外友善……也格外较劲。', flag: 'childhood' },
  { id: 'justice', name: '正义感爆棚', grade: 1, desc: '对抗反派组织时，全队伤害提升20%。', flag: 'justice' },
  { id: 'gambler', name: '赌徒', grade: 0, desc: '经常遇到「赌一把」的机会。', flag: 'gambler' },
  { id: 'airhead', name: '天然呆', grade: 0, desc: '智慧-2，但会触发很多奇怪的事件。', attrs: { wisdom: -2 }, flag: 'airhead' },
  { id: 'gymfamily', name: '道馆世家', grade: 2, desc: '出身道馆世家，每位馆主都会对你手下留情。', flag: 'gymfamily' },
  { id: 'reborn', name: '转世者', grade: 3, desc: '前世的羁绊更深——可以多带一只传承精灵。', legacyExtra: 1, requires: 'legacy2' },
  { id: 'strong', name: '天生神力', grade: 1, desc: '物理招式伤害提升10%。', dmgCat: { phys: 1.1 } },
  { id: 'genius', name: '灵感爆发', grade: 1, desc: '特殊招式伤害提升10%。', dmgCat: { spec: 1.1 } },
  { id: 'ironhead', name: '铁头娃', grade: 0, desc: '勇气+3，智慧-1。', attrs: { courage: 3, wisdom: -1 } },
  { id: 'alien', name: '天外来客', grade: 3, desc: '出发时，身边就跟着一只罕见的精灵。', startRare: true },
  { id: 'plain', name: '平平无奇', grade: 0, desc: '没有任何效果。……真的吗？', attrs: { luck: 1 } },
  { id: 'miser', name: '守财奴', grade: 0, desc: '战败时一分钱都不会掉。', keepMoney: true },
  { id: 'protagonist', name: '主角光环', grade: 3, desc: '冠军战时，全队伤害提升25%。', finalBoost: 1.25 },
  { id: 'gourmet', name: '美食家', grade: 0, desc: '背包里总有吃的：初始获得伤药和树果。', items: { potion: 2, berry: 3 }, flag: 'foodie' },
  { id: 'early', name: '早熟', grade: 1, desc: '精灵们会提前一枚徽章进化。', evoShift: -1 },
  { id: 'late', name: '大器晚成', grade: 0, desc: '精灵进化推迟一枚徽章，但开局就特训了两次。', evoShift: 1, startTrain: 2 },
  { id: 'idol', name: '万人迷', grade: 2, desc: '魅力+3。', attrs: { charm: 3 } },
  { id: 'bookworm', name: '书香门第', grade: 1, desc: '智慧+3。', attrs: { wisdom: 3 } },
  { id: 'clover', name: '幸运四叶草', grade: 1, desc: '运气+2。', attrs: { luck: 2 } },
  { id: 'honest', name: '老实人', grade: 0, desc: '一眼就能看穿骗子。', flag: 'honest' },
  { id: 'healer', name: '护理达人', grade: 1, desc: '初始获得2个好伤药和1个复活草。', items: { superpotion: 2, revive: 1 } },
  { id: 'cyclist', name: '自行车爱好者', grade: 0, desc: '一开始就有自行车，旅途更轻快。', items: { bike: 1 }, flag: 'bike' },
];

export const GRADE_NAMES = ['普通', '稀有', '史诗', '传说'];
export const GRADE_WEIGHTS = [60, 28, 10, 3];

export const ATTRS = {
  courage: { name: '勇气', desc: '影响战斗伤害和冒险选择' },
  wisdom: { name: '智慧', desc: '影响收服率和解谜选择' },
  charm: { name: '魅力', desc: '影响路人和野生精灵的好感' },
  luck: { name: '运气', desc: '影响奇遇、闪光和会心一击' },
};
