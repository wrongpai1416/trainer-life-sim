// 结局表
// grade：0 普通 / 1 稀有 / 2 史诗 / 3 传说
// text 里可以用 {player} {lead} {region} {rival} {prof} 等占位符

export const ENDINGS = {
  // ── 冠军系 ──
  champion: { name: '新的冠军', grade: 2, icon: 'trophy',
    text: '名人堂的大门在{player}身后缓缓关上。从这一天起，{region}的人们提起冠军，说的就是{player}和{lead}。' },
  champ_legend: { name: '传说的见证者', grade: 3, icon: 'star',
    text: '带着传说中的精灵登上冠军之座——{player}的名字，从此和古老的传说写在了同一页史书上。' },
  champ_solo: { name: '唯一的伙伴', grade: 3, icon: 'hand',
    text: '从出发的那天起，{player}的身边就只有{lead}。一人一精灵，走完了整条冠军之路。' },
  champ_mono: { name: '纯粹之道', grade: 3, icon: 'target',
    text: '整支队伍只用同一种属性打穿了联盟。有人说这是偏执，{player}说这是信仰。' },
  champ_shiny: { name: '闪耀之星', grade: 3, icon: 'sparkle',
    text: '冠军颁奖典礼上，闪光精灵的光芒让所有闪光灯都黯然失色。' },
  champ_flawless: { name: '无败传说', grade: 3, icon: 'crown',
    text: '一场都没有输过。{player}的旅途，干净利落得像一道闪电。' },
  champ_legacy: { name: '轮回之约', grade: 3, icon: 'infinity',
    text: '前世的伙伴，今生又一次陪{player}走到了这里。有些约定，跨越了轮回也不会忘记。' },

  // ── 联盟失利 ──
  elite_fail: { name: '止步四天王', grade: 1, icon: 'moon',
    text: '冠军之座近在眼前，却终究没能触到。{player}站在联盟门口望了很久，转身对{lead}说：「下次。」' },
  champ_fail: { name: '一步之遥', grade: 1, icon: 'medal',
    text: '击败了四天王，却在最后一战倒下。冠军握着{player}的手说：「我等你回来。」' },
  defeat: { name: '折翼', grade: 0, icon: 'leaf',
    text: '一次又一次的失败之后，{player}决定停下脚步。旅途没有走完，但{lead}依然每天陪在身边。' },

  // ── 其他人生 ──
  breeder: { name: '牧场的四季', grade: 1, icon: 'wheat',
    text: '{player}留在了牧场。春天接生，夏天放牧，秋天收草，冬天围着火炉给小精灵们讲故事。' },
  researcher: { name: '博士的助手', grade: 1, icon: 'flask',
    text: '{player}放下了徽章盒，拿起了笔记本。多年以后，图鉴上有好几页的记录，署名都是{player}。' },
  villain: { name: '暗面之路', grade: 2, icon: 'mask',
    text: '{player}选择了另一条路。很多年后，{region}的人们提起那个神秘的干部，都会压低声音。' },
  redeemed: { name: '迷途知返', grade: 2, icon: 'feather',
    text: '{player}曾经走错了路，但在最关键的时刻转过了身。这比任何一枚徽章都更难得。' },
  ranger: { name: '森林守护者', grade: 1, icon: 'tree',
    text: '{player}成为了一名巡护员。在{region}最深的森林里，总有一个人和{lead}守着迷路的精灵回家。' },
  chef: { name: '精灵料理人', grade: 1, icon: 'pan',
    text: '{player}的小餐馆开张了。招牌菜是{lead}最爱吃的那道，排队的人能从街头排到街尾。' },
  idol: { name: '舞台之星', grade: 1, icon: 'mic',
    text: '聚光灯亮起，{player}和{lead}站在舞台中央。台下的欢呼声，比任何一场对战都要响亮。' },
  gymleader: { name: '新任馆主', grade: 2, icon: 'stadium',
    text: '老馆主把道馆的钥匙交给了{player}。从今以后，轮到{player}去考验那些怀揣梦想的新人了。' },
  hermit: { name: '与神同行', grade: 3, icon: 'mountain',
    text: '{player}跟随传说中的精灵走进了深山。有人说在云海之上见过一个训练家的身影，但再也没人找到过那里。' },
  fisher: { name: '钓鱼大师', grade: 1, icon: 'rod',
    text: '{player}放弃了徽章，抱回了钓鱼大赛的奖杯。从此{region}的每一片水域，都流传着{player}的传说。' },
  home: { name: '回家', grade: 0, icon: 'home',
    text: '{player}回到了{home}。妈妈做了一大桌菜，{lead}趴在窗台上晒太阳。旅途很好，家也很好。' },
  rich: { name: '商业大亨', grade: 1, icon: 'coin',
    text: '{player}把旅途中赚到的钱投进了精灵用品生意。现在，{region}一半的精灵球上都印着{player}公司的标志。' },
  wish: { name: '愿望成真', grade: 3, icon: 'comet',
    text: '流星划过的夜晚，{player}向星之精灵许下了一个愿望。至于那个愿望是什么——{player}从来没有告诉过任何人。' },
  traveler: { name: '远方', grade: 1, icon: 'boat',
    text: '{player}登上了开往远方的船。{region}的冒险就到这里，而更大的世界，才刚刚开始。' },
};

// 冠军结局优先级（满足多个时全部解锁，第一个作为主结局展示）
export const CHAMPION_VARIANTS = ['champ_solo', 'champ_flawless', 'champ_mono', 'champ_legend', 'champ_legacy', 'champ_shiny'];
