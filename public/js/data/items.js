// 道具表
// battle: 战斗中能用 / heal: 回复% / cure: 治异常 / revive: 复活并回复% / ball: 捕获倍率
// evo: 进化石 / train: 全队特训 / sell: 卖出价格 / key: 重要物品（不消耗）

export const ITEMS = {
  potion:      { name: '伤药',     icon: 'potion', battle: true, heal: 50, price: 300, desc: '回复一只精灵一半的 HP。' },
  superpotion: { name: '好伤药',   icon: 'potion', battle: true, heal: 100, price: 900, desc: '回复一只精灵全部的 HP。' },
  berry:       { name: '橙橙果',   icon: 'berry', battle: true, heal: 30, price: 100, desc: '酸甜可口的树果，能回复少量 HP。' },
  fullheal:    { name: '万灵药',   icon: 'potion', battle: true, cure: true, price: 400, desc: '治好一只精灵的所有异常状态。' },
  revive:      { name: '复活草',   icon: 'leaf', battle: true, revive: 50, price: 1500, desc: '让一只倒下的精灵重新站起来。' },
  ball:        { name: '灵球',     icon: 'ball', ball: 1, price: 200, desc: '最普通的捕获球，路边小店都有卖。' },
  greatball:   { name: '高级灵球', icon: 'ball', ball: 1.5, price: 600, desc: '比普通灵球更容易收服精灵。' },
  ultraball:   { name: '超级灵球', icon: 'ball', ball: 2.2, price: 1200, desc: '性能非常优秀的捕获球。' },
  masterball:  { name: '大师灵球', icon: 'ball', ball: 255, price: 0, desc: '传说中必定能收服精灵的球。全世界没几个。' },
  firestone:   { name: '火之石',   icon: 'flame', evo: true, price: 2500, desc: '摸上去暖洋洋的石头，能让某些精灵进化。' },
  waterstone:  { name: '水之石',   icon: 'drop', evo: true, price: 2500, desc: '晶莹剔透的蓝色石头，能让某些精灵进化。' },
  thunderstone:{ name: '雷之石',   icon: 'bolt', evo: true, price: 2500, desc: '里面有电流窜动的石头，能让某些精灵进化。' },
  candy:       { name: '神奇糖果', icon: 'candy', train: 1, price: 0, desc: '吃了以后全队都会变强一点点。' },
  nugget:      { name: '金珠',     icon: 'ball', sell: 5000, price: 0, desc: '纯金打造的珠子，可以卖个好价钱。' },
  fossil:      { name: '贝壳化石', icon: 'shell', key: true, price: 0, desc: '远古精灵的化石。听说某些博物馆能让它复活。' },
  rod:         { name: '钓竿',     icon: 'rod', key: true, price: 0, desc: '有了它就能在水边钓鱼了。' },
  bike:        { name: '自行车',   icon: 'bike', key: true, price: 0, desc: '骑上它，旅途轻快多了。' },
  oldmap:      { name: '旧地图',   icon: 'map', key: true, price: 0, desc: '画着奇怪标记的地图，好像指向某处遗迹。' },
};

export const BATTLE_ITEMS = ['potion', 'superpotion', 'berry', 'fullheal', 'revive'];
export const BALLS = ['ball', 'greatball', 'ultraball', 'masterball'];
