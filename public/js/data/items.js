// 道具表（官方名称与文案；key 保持游戏内引用不变）
// battle: 战斗中能用 / heal: 回复% / cure: 治异常 / revive: 复活并回复% / ball: 捕获倍率
// evo: 进化石 / train: 全队特训 / sell: 卖出价格 / key: 重要物品（不消耗）

export const ITEMS = {
  potion:       { name: '伤药',       icon: 'potion', battle: true, heal: 50,  price: 300,  desc: '喷雾式伤药。能回复一只宝可梦 50% 的 HP。' },
  superpotion:  { name: '好伤药',     icon: 'potion', battle: true, heal: 100, price: 900,  desc: '效果更好的喷雾式伤药。能回复一只宝可梦全部的 HP。' },
  berry:        { name: '橙橙果',     icon: 'berry',  battle: true, heal: 30,  price: 100,  desc: '酸中带甜的树果。携带的宝可梦会自己吃下，回复少量 HP。' },
  fullheal:     { name: '万灵药',     icon: 'potion', battle: true, cure: true, price: 400, desc: '喷雾式药品。能治好一只宝可梦的所有异常状态。' },
  revive:       { name: '活力碎片',   icon: 'leaf',   battle: true, revive: 50, price: 1500, desc: '让昏厥的宝可梦重新站起来，并回复一半 HP。' },
  ball:         { name: '精灵球',     icon: 'ball',   ball: 1,    price: 200,  desc: '最基本的捕获用球，在宝可梦中心或商店都能买到。' },
  greatball:    { name: '超级球',     icon: 'ball',   ball: 1.5,  price: 600,  desc: '比精灵球更容易捕捉宝可梦的球。' },
  ultraball:    { name: '高级球',     icon: 'ball',   ball: 2.2,  price: 1200, desc: '性能非常优秀的捕获用球，深受训练家信赖。' },
  masterball:   { name: '大师球',     icon: 'ball',   ball: 255,  price: 0,    desc: '必定能捕获任何宝可梦的球。世界上只有极少数。' },
  firestone:    { name: '火之石',     icon: 'flame',  evo: true,  price: 2500, desc: '摸上去暖融融的石头，能让某些宝可梦进化。' },
  waterstone:   { name: '水之石',     icon: 'drop',   evo: true,  price: 2500, desc: '像清水一样的蓝色石头，能让某些宝可梦进化。' },
  thunderstone: { name: '雷之石',     icon: 'bolt',   evo: true,  price: 2500, desc: '里面好像有电流在窜动的石头，能让某些宝可梦进化。' },
  candy:        { name: '神奇糖果',   icon: 'candy',  train: 1,   price: 0,    desc: '营养满分的糖果。队伍里的宝可梦都会变强一点点。' },
  nugget:       { name: '金珠',       icon: 'ball',   sell: 5000, price: 0,    desc: '纯金打造的珠子，可以卖个好价钱。' },
  fossil:       { name: '贝壳化石',   icon: 'shell',  key: true,  price: 0,    desc: '远古宝可梦的化石。听说某些博物馆能让它复活。' },
  rod:          { name: '钓竿',       icon: 'rod',    key: true,  price: 0,    desc: '有了它就能在水边钓鱼。' },
  bike:         { name: '自行车',     icon: 'bike',   key: true,  price: 0,    desc: '骑上它，旅途会轻快很多。' },
  oldmap:       { name: '旧地图',     icon: 'map',    key: true,  price: 0,    desc: '画着奇怪标记的地图，好像指向某处遗迹。' },
};

export const BATTLE_ITEMS = ['potion', 'superpotion', 'berry', 'fullheal', 'revive'];
export const BALLS = ['ball', 'greatball', 'ultraball', 'masterball'];
