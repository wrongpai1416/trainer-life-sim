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
// 注：id、grade、所有效果字段和 flag 的值都不能改；只有 name 和 desc 是文案。

export const TALENTS = [
  { id: 'rich', name: '富二代', grade: 1, desc: '初始金币×5，再塞3个超级球。零花钱比馆主的奖金还厚。', money: 5, items: { greatball: 3 } },
  { id: 'poor', name: '穷小子', grade: 0, desc: '初始金币减半，但你捡漏的眼睛毒。地上一枚金币都逃不过。', money: 0.5, flag: 'finder' },
  { id: 'chosen', name: '天选之人', grade: 3, desc: '运气+3，传说宝可梦老爱多瞄你两眼。出生那天据说挂了道彩虹。', attrs: { luck: 3 }, legend: 2.5 },
  { id: 'dragonblood', name: '龙之血脉', grade: 2, desc: '龙系遭遇率暴涨。奶奶一口咬定你曾祖母跟龙处过对象。', typeBoost: { dragon: 8 } },
  { id: 'bugfan', name: '爱虫成痴', grade: 0, desc: '虫系遭遇率提升，还更黏你。别人嫌它们恶心，你嫌不够多。', typeBoost: { bug: 3 }, flag: 'bugfan' },
  { id: 'fisher', name: '钓鱼佬', grade: 0, desc: '自带钓竿，一路都有鱼可钓，空军率低得离谱。愿者上钩，钩愿者。', flag: 'fisher', items: { rod: 1 } },
  { id: 'lost', name: '路痴', grade: 0, desc: '每章多经历一件事，因为你总迷路。导航见了你也投降。', extra: 1, flag: 'lost' },
  { id: 'shy', name: '社恐', grade: 0, desc: '魅力-2，但和宝可梦的羁绊涨得飞快。对人结巴，对宝可梦话痨。', attrs: { charm: -2 }, bond: 2 },
  { id: 'social', name: '社牛', grade: 1, desc: '魅力+2，路人见了你就想送东西。熟到陌生人请你吃饭。', attrs: { charm: 2 }, flag: 'social' },
  { id: 'shinybody', name: '闪光体质', grade: 2, desc: '闪光宝可梦出现率×8。走到哪儿都金光闪闪，亮瞎同行。', shiny: 8 },
  { id: 'nephew', name: '博士远亲', grade: 1, desc: '出发时博士偷偷塞你一颗蛋。沾亲带故的，低调点别声张。', egg: true },
  { id: 'stubborn', name: '不服输', grade: 1, desc: '第一次战败不计入失败。嘴硬：「那把不算，重开！」', noLossOnce: true },
  { id: 'glutton', name: '大胃王', grade: 0, desc: '一路为了吃总能吃出事来。胃是无底洞，钱包也跟着见底。', flag: 'foodie' },
  { id: 'scholar', name: '学霸', grade: 1, desc: '智慧+2，战斗里能看穿招式克制。这不叫作弊，叫知识。', attrs: { wisdom: 2 }, hint: true },
  { id: 'athlete', name: '体育生', grade: 0, desc: '勇气+2。四肢发达，头脑……也凑合。', attrs: { courage: 2 } },
  { id: 'lucky', name: '欧皇', grade: 2, desc: '运气+2，收服率大涨。精灵球像自带吸铁石。', attrs: { luck: 2 }, catch: 0.2 },
  { id: 'unlucky', name: '非酋', grade: 0, desc: '运气-2，但每次倒霉都练出一身反骨。越惨越硬。', attrs: { luck: -2 }, flag: 'unlucky' },
  { id: 'whisperer', name: '精灵语者', grade: 2, desc: '能听懂宝可梦的心声，野生的更愿主动入队。连它们的吐槽也听得一清二楚。', catch: 0.1, flag: 'whisperer' },
  { id: 'trainer', name: '训练狂魔', grade: 1, desc: '每过一座道馆，全队加练一次。休息？字典里没有。', train: 1 },
  { id: 'collector', name: '收藏家', grade: 0, desc: '稀有道具更爱往你身上撞。看见闪的就挪不动腿。', flag: 'finder' },
  { id: 'nightowl', name: '夜猫子', grade: 0, desc: '幽灵、恶系遭遇率提升。昼伏夜出，跟它们作息对上了。', typeBoost: { ghost: 3, dark: 3 }, flag: 'night' },
  { id: 'earlybird', name: '早起鸟儿', grade: 0, desc: '飞行系遭遇率提升。起太早，连鸟都被你吵醒。', typeBoost: { flying: 3 } },
  { id: 'hydrophobia', name: '旱鸭子', grade: 0, desc: '水系宝可梦总躲着你。它们好像闻得出你不会游泳。', typeBoost: { water: 0.25 } },
  { id: 'firechild', name: '火之子', grade: 1, desc: '火系招式伤害+15%。走哪儿都想点把火，消防很有意见。', dmgType: { fire: 1.15 } },
  { id: 'waterchild', name: '水之子', grade: 1, desc: '水系招式伤害+15%。天生带水，浇谁谁熄火。', dmgType: { water: 1.15 } },
  { id: 'grasschild', name: '草之子', grade: 1, desc: '草系招式伤害+15%。手指一点就发芽，种啥活啥。', dmgType: { grass: 1.15 } },
  { id: 'otaku', name: '二次元', grade: 0, desc: '妖精、超能系遭遇率提升。手办买到吃土，一个都不能少。', typeBoost: { fairy: 3, psychic: 3 } },
  { id: 'explorer', name: '冒险家', grade: 1, desc: '勇气+1，洞穴和遗迹的奇遇更多。哪儿黑往哪儿钻。', attrs: { courage: 1 }, flag: 'explorer' },
  { id: 'childhood', name: '青梅竹马', grade: 1, desc: '劲敌对你格外友善，也格外较劲。打赢了还得陪他练。', flag: 'childhood' },
  { id: 'justice', name: '正义使者', grade: 1, desc: '对抗反派组织时，全队伤害+20%。路见不平，拔球相助。', flag: 'justice' },
  { id: 'gambler', name: '赌徒', grade: 0, desc: '总能碰上「赌一把」的机会。十赌九输，第十把还加倍。', flag: 'gambler' },
  { id: 'airhead', name: '天然呆', grade: 0, desc: '智慧-2，但怪事专挑你碰。缺根筋，奇遇管够。', attrs: { wisdom: -2 }, flag: 'airhead' },
  { id: 'gymfamily', name: '道馆世家', grade: 2, desc: '出身道馆世家，每位馆主都手下留情。徽章从小当积木玩。', flag: 'gymfamily' },
  { id: 'reborn', name: '转世者', grade: 3, desc: '前世羁绊更深，能多带一只传承宝可梦。上辈子的债，这辈子一起还。', legacyExtra: 1, requires: 'legacy2' },
  { id: 'strong', name: '天生神力', grade: 1, desc: '物理招式伤害+10%。握手请轻点，怕你把人捏变形。', dmgCat: { phys: 1.1 } },
  { id: 'genius', name: '灵感爆发', grade: 1, desc: '特殊招式伤害+10%。脑洞一开，招式自己就通了。', dmgCat: { spec: 1.1 } },
  { id: 'ironhead', name: '铁头娃', grade: 0, desc: '勇气+3，智慧-1。脑子不够用，头来凑。', attrs: { courage: 3, wisdom: -1 } },
  { id: 'alien', name: '天外来客', grade: 3, desc: '出发时身边就跟着一只罕见宝可梦。跟流星一块儿来的，不讲道理。', startRare: true },
  { id: 'plain', name: '平平无奇', grade: 0, desc: '没有任何效果。……运气悄悄+1，先别告诉别人。', attrs: { luck: 1 } },
  { id: 'miser', name: '守财奴', grade: 0, desc: '战败一分钱都不掉。钱缝在鞋垫里，撂倒了也搜不着。', keepMoney: true },
  { id: 'protagonist', name: '主角光环', grade: 3, desc: '冠军战时全队伤害+25%。关键时刻总能支棱起来。', finalBoost: 1.25 },
  { id: 'gourmet', name: '美食家', grade: 0, desc: '开局就带着伤药和树果。饿不着自己，也饿不着队友。', items: { potion: 2, berry: 3 }, flag: 'foodie' },
  { id: 'early', name: '早熟', grade: 1, desc: '宝可梦提前一枚徽章进化。急着长大，按B键都拦不住。', evoShift: -1 },
  { id: 'late', name: '大器晚成', grade: 0, desc: '进化推迟一枚徽章，但开局先加练两次。笨鸟先飞，飞得还挺稳。', evoShift: 1, startTrain: 2 },
  { id: 'idol', name: '万人迷', grade: 2, desc: '魅力+3。走在路上回头率百分之两百。', attrs: { charm: 3 } },
  { id: 'bookworm', name: '书香门第', grade: 1, desc: '智慧+3。家里的书多到能垒成床。', attrs: { wisdom: 3 } },
  { id: 'clover', name: '四叶草', grade: 1, desc: '运气+2。四叶草随手一薅就是一大把。', attrs: { luck: 2 } },
  { id: 'honest', name: '老实人', grade: 0, desc: '一眼看穿骗子。老实不等于好骗，这点骗子想不到。', flag: 'honest' },
  { id: 'healer', name: '护理达人', grade: 1, desc: '开局带2瓶好伤药和1株复活草。全队的随身药箱。', items: { superpotion: 2, revive: 1 } },
  { id: 'cyclist', name: '百万车主', grade: 0, desc: '开局就有自行车，旅途更轻快。一百万的车，骑着是真香。', items: { bike: 1 }, flag: 'bike' },
];

export const GRADE_NAMES = ['普通', '稀有', '史诗', '传说'];
export const GRADE_WEIGHTS = [60, 28, 10, 3];

export const ATTRS = {
  courage: { name: '勇气', desc: '影响战斗伤害和冒险选择' },
  wisdom: { name: '智慧', desc: '影响收服率和解谜选择' },
  charm: { name: '魅力', desc: '影响路人和野生精灵的好感' },
  luck: { name: '运气', desc: '影响奇遇、闪光和会心一击' },
};
