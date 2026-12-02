// 招式表
// 字段：name 名字 / type 属性 / cat 分类(phys 物理, spec 特殊, status 变化) / pow 威力 / acc 命中(0=必中)
// 可选：pri 先制度 / st [异常状态, 几率%] / stat {能力: 变化} + who('self'|'foe') + chance(几率%)
//       heal 回复最大HP的% / drain 吸取伤害的% / recoil 反伤% / crit 容易会心
// 异常状态：brn 灼伤 / psn 中毒 / par 麻痹 / slp 睡眠 / frz 冰冻

export const MOVES = {
  // ───── 一般 ─────
  bump:        { name: '撞一撞',     type: 'normal', cat: 'phys', pow: 40, acc: 100 },
  quickdash:   { name: '抢先一步',   type: 'normal', cat: 'phys', pow: 40, acc: 100, pri: 1 },
  headknock:   { name: '铁头功',     type: 'normal', cat: 'phys', pow: 70, acc: 100 },
  pounce:      { name: '全力扑击',   type: 'normal', cat: 'phys', pow: 85, acc: 100, st: ['par', 30] },
  ramcrash:    { name: '舍身大冲撞', type: 'normal', cat: 'phys', pow: 120, acc: 100, recoil: 33 },
  shout:       { name: '大声吼叫',   type: 'normal', cat: 'spec', pow: 40, acc: 100 },
  echowave:    { name: '回声波',     type: 'normal', cat: 'spec', pow: 70, acc: 100 },
  roarblast:   { name: '震天吼',     type: 'normal', cat: 'spec', pow: 90, acc: 100 },
  ultrabeam:   { name: '终极光炮',   type: 'normal', cat: 'spec', pow: 120, acc: 90 },
  pout:        { name: '撒娇',       type: 'normal', cat: 'status', pow: 0, acc: 100, stat: { atk: -1 }, who: 'foe' },
  warmup:      { name: '热身运动',   type: 'normal', cat: 'status', pow: 0, acc: 0, stat: { atk: 1 }, who: 'self' },
  stiffen:     { name: '绷紧身体',   type: 'normal', cat: 'status', pow: 0, acc: 0, stat: { def: 1 }, who: 'self' },
  nap:         { name: '打个盹',     type: 'normal', cat: 'status', pow: 0, acc: 0, heal: 50 },
  luckycoin:   { name: '招财进宝',   type: 'normal', cat: 'spec', pow: 60, acc: 100, crit: true },

  // ───── 火 ─────
  emberpaw:    { name: '火苗爪',     type: 'fire', cat: 'phys', pow: 40, acc: 100, st: ['brn', 10] },
  flamefist:   { name: '烈焰拳',     type: 'fire', cat: 'phys', pow: 70, acc: 100, st: ['brn', 10] },
  blazecharge: { name: '燎原冲锋',   type: 'fire', cat: 'phys', pow: 90, acc: 100, st: ['brn', 10] },
  infernodive: { name: '炎龙俯冲',   type: 'fire', cat: 'phys', pow: 120, acc: 100, recoil: 33 },
  sparkle_f:   { name: '火星子',     type: 'fire', cat: 'spec', pow: 40, acc: 100, st: ['brn', 10] },
  flamewave:   { name: '炎浪',       type: 'fire', cat: 'spec', pow: 70, acc: 100, st: ['brn', 10] },
  fireburst:   { name: '爆炎',       type: 'fire', cat: 'spec', pow: 90, acc: 100, st: ['brn', 10] },
  sunfire:     { name: '烈日焚天',   type: 'fire', cat: 'spec', pow: 110, acc: 85, st: ['brn', 30] },
  scorch:      { name: '炙烤',       type: 'fire', cat: 'status', pow: 0, acc: 85, st: ['brn', 100] },

  // ───── 水 ─────
  splashhit:   { name: '水花拍',     type: 'water', cat: 'phys', pow: 40, acc: 100 },
  wavetail:    { name: '浪尾击',     type: 'water', cat: 'phys', pow: 75, acc: 100 },
  torrentram:  { name: '激流冲撞',   type: 'water', cat: 'phys', pow: 90, acc: 100 },
  tidalcrush:  { name: '怒涛冲击',   type: 'water', cat: 'phys', pow: 120, acc: 90 },
  bubbles:     { name: '泡泡弹',     type: 'water', cat: 'spec', pow: 40, acc: 100, stat: { spe: -1 }, who: 'foe', chance: 10 },
  watershot:   { name: '水弹',       type: 'water', cat: 'spec', pow: 70, acc: 100 },
  surge:       { name: '浪潮',       type: 'water', cat: 'spec', pow: 90, acc: 100 },
  hydrocannon: { name: '水龙炮',     type: 'water', cat: 'spec', pow: 110, acc: 80 },
  spa_soak:    { name: '水疗',       type: 'water', cat: 'status', pow: 0, acc: 0, heal: 50 },

  // ───── 草 ─────
  leafslap:    { name: '叶片拍',     type: 'grass', cat: 'phys', pow: 40, acc: 100 },
  leafknife:   { name: '飞叶刃',     type: 'grass', cat: 'phys', pow: 70, acc: 95, crit: true },
  greenblade:  { name: '青叶刀',     type: 'grass', cat: 'phys', pow: 90, acc: 100, crit: true },
  timberhammer:{ name: '千年木锤',   type: 'grass', cat: 'phys', pow: 120, acc: 100, recoil: 33 },
  seedshot:    { name: '种子弹',     type: 'grass', cat: 'spec', pow: 40, acc: 100 },
  sapdrain:    { name: '汲取',       type: 'grass', cat: 'spec', pow: 70, acc: 100, drain: 50 },
  sunbeam:     { name: '日轮光束',   type: 'grass', cat: 'spec', pow: 90, acc: 100 },
  leafstorm:   { name: '万叶风暴',   type: 'grass', cat: 'spec', pow: 120, acc: 90, stat: { spa: -1 }, who: 'self', chance: 100 },
  sleepdust:   { name: '催眠花粉',   type: 'grass', cat: 'status', pow: 0, acc: 75, st: ['slp', 100] },
  photosynth:  { name: '光合作用',   type: 'grass', cat: 'status', pow: 0, acc: 0, heal: 50 },

  // ───── 电 ─────
  zapfang:     { name: '电牙',       type: 'electric', cat: 'phys', pow: 45, acc: 100, st: ['par', 10] },
  sparkrush:   { name: '火花冲',     type: 'electric', cat: 'phys', pow: 70, acc: 100, st: ['par', 30] },
  voltcharge:  { name: '雷光突进',   type: 'electric', cat: 'phys', pow: 90, acc: 100, st: ['par', 10] },
  thunderslam: { name: '万雷坠击',   type: 'electric', cat: 'phys', pow: 120, acc: 100, recoil: 33 },
  jolt:        { name: '小电击',     type: 'electric', cat: 'spec', pow: 40, acc: 100, st: ['par', 10] },
  arc:         { name: '电弧',       type: 'electric', cat: 'spec', pow: 70, acc: 100, st: ['par', 10] },
  megavolt:    { name: '万钧雷',     type: 'electric', cat: 'spec', pow: 90, acc: 100, st: ['par', 10] },
  stormcall:   { name: '雷暴召唤',   type: 'electric', cat: 'spec', pow: 110, acc: 75, st: ['par', 30] },
  numbwave:    { name: '电磁麻痹',   type: 'electric', cat: 'status', pow: 0, acc: 90, st: ['par', 100] },

  // ───── 冰 ─────
  iceshard:    { name: '冰碴',       type: 'ice', cat: 'phys', pow: 40, acc: 100, pri: 1 },
  frostfang:   { name: '霜牙',       type: 'ice', cat: 'phys', pow: 70, acc: 95, st: ['frz', 10] },
  iciclefall:  { name: '冰锥坠',     type: 'ice', cat: 'phys', pow: 90, acc: 100 },
  glacier:     { name: '冰川崩',     type: 'ice', cat: 'phys', pow: 120, acc: 85 },
  chill:       { name: '寒气',       type: 'ice', cat: 'spec', pow: 40, acc: 100, st: ['frz', 10] },
  frostbeam:   { name: '冰霜光线',   type: 'ice', cat: 'spec', pow: 70, acc: 100, st: ['frz', 10] },
  iceburst:    { name: '冰晶爆',     type: 'ice', cat: 'spec', pow: 90, acc: 100, st: ['frz', 10] },
  snowstorm:   { name: '雪暴',       type: 'ice', cat: 'spec', pow: 110, acc: 75, st: ['frz', 20] },
  frostmist:   { name: '寒雾',       type: 'ice', cat: 'status', pow: 0, acc: 95, stat: { spe: -2 }, who: 'foe' },

  // ───── 格斗 ─────
  chop:        { name: '手刀',       type: 'fighting', cat: 'phys', pow: 50, acc: 100, crit: true },
  sweepkick:   { name: '扫堂腿',     type: 'fighting', cat: 'phys', pow: 70, acc: 100, stat: { spe: -1 }, who: 'foe', chance: 30 },
  ironfist:    { name: '铁拳',       type: 'fighting', cat: 'phys', pow: 90, acc: 100 },
  allout:      { name: '拼尽全力',   type: 'fighting', cat: 'phys', pow: 120, acc: 100, stat: { def: -1 }, who: 'self', chance: 100 },
  chipalm:     { name: '气掌',       type: 'fighting', cat: 'spec', pow: 45, acc: 100 },
  chiwave:     { name: '气功波',     type: 'fighting', cat: 'spec', pow: 75, acc: 0 },
  qicannon:    { name: '真气炮',     type: 'fighting', cat: 'spec', pow: 90, acc: 100 },
  qiburst:     { name: '真气爆发',   type: 'fighting', cat: 'spec', pow: 120, acc: 70 },
  bulkup:      { name: '练块头',     type: 'fighting', cat: 'status', pow: 0, acc: 0, stat: { atk: 1, def: 1 }, who: 'self' },

  // ───── 毒 ─────
  stinger:     { name: '毒针',       type: 'poison', cat: 'phys', pow: 40, acc: 100, st: ['psn', 30] },
  venomfang:   { name: '毒牙',       type: 'poison', cat: 'phys', pow: 70, acc: 100, st: ['psn', 30] },
  toxicslam:   { name: '剧毒冲击',   type: 'poison', cat: 'phys', pow: 90, acc: 100, st: ['psn', 30] },
  gunkcrash:   { name: '污浊重击',   type: 'poison', cat: 'phys', pow: 120, acc: 80, st: ['psn', 30] },
  smog:        { name: '毒烟',       type: 'poison', cat: 'spec', pow: 40, acc: 100, st: ['psn', 30] },
  sludge:      { name: '污泥弹',     type: 'poison', cat: 'spec', pow: 70, acc: 100, st: ['psn', 30] },
  venombomb:   { name: '毒液炸弹',   type: 'poison', cat: 'spec', pow: 90, acc: 100, st: ['psn', 30] },
  venomstorm:  { name: '毒雾风暴',   type: 'poison', cat: 'spec', pow: 110, acc: 80, st: ['psn', 40] },
  toxin:       { name: '剧毒',       type: 'poison', cat: 'status', pow: 0, acc: 90, st: ['psn', 100] },

  // ───── 地面 ─────
  dirtkick:    { name: '踢泥巴',     type: 'ground', cat: 'phys', pow: 45, acc: 100, stat: { spe: -1 }, who: 'foe', chance: 20 },
  stomp:       { name: '震地',       type: 'ground', cat: 'phys', pow: 70, acc: 100, stat: { spe: -1 }, who: 'foe', chance: 50 },
  quake:       { name: '地裂',       type: 'ground', cat: 'phys', pow: 95, acc: 100 },
  tectonic:    { name: '板块冲击',   type: 'ground', cat: 'phys', pow: 120, acc: 85 },
  mudshot:     { name: '泥浆弹',     type: 'ground', cat: 'spec', pow: 45, acc: 100, stat: { spe: -1 }, who: 'foe', chance: 50 },
  sandwave:    { name: '流沙波',     type: 'ground', cat: 'spec', pow: 70, acc: 100 },
  earthpulse:  { name: '地脉涌动',   type: 'ground', cat: 'spec', pow: 90, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 10 },
  burrowrest:  { name: '钻地休养',   type: 'ground', cat: 'status', pow: 0, acc: 0, heal: 50 },

  // ───── 飞行 ─────
  pecky:       { name: '啄一啄',     type: 'flying', cat: 'phys', pow: 40, acc: 100 },
  swallowcut:  { name: '燕斩',       type: 'flying', cat: 'phys', pow: 70, acc: 0 },
  galecut:     { name: '疾风斩',     type: 'flying', cat: 'phys', pow: 90, acc: 100, crit: true },
  skydive:     { name: '苍穹俯冲',   type: 'flying', cat: 'phys', pow: 120, acc: 100, recoil: 33 },
  breeze:      { name: '起风',       type: 'flying', cat: 'spec', pow: 40, acc: 100 },
  windblade:   { name: '风刃',       type: 'flying', cat: 'spec', pow: 75, acc: 95 },
  aircannon:   { name: '空气炮',     type: 'flying', cat: 'spec', pow: 90, acc: 100 },
  tempest:     { name: '狂风',       type: 'flying', cat: 'spec', pow: 110, acc: 75 },
  perch:       { name: '歇脚',       type: 'flying', cat: 'status', pow: 0, acc: 0, heal: 50 },

  // ───── 超能 ─────
  mindbutt:    { name: '意念头槌',   type: 'psychic', cat: 'phys', pow: 70, acc: 100 },
  psyblade:    { name: '精神刃',     type: 'psychic', cat: 'phys', pow: 90, acc: 100, crit: true },
  mindcrush:   { name: '意念粉碎',   type: 'psychic', cat: 'phys', pow: 120, acc: 90 },
  telekin:     { name: '小念力',     type: 'psychic', cat: 'spec', pow: 45, acc: 100 },
  dreambeam:   { name: '梦幻光线',   type: 'psychic', cat: 'spec', pow: 70, acc: 100 },
  psywave:     { name: '精神冲击',   type: 'psychic', cat: 'spec', pow: 90, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 10 },
  mindstorm:   { name: '心灵风暴',   type: 'psychic', cat: 'spec', pow: 110, acc: 85 },
  hypnosis:    { name: '催眠术',     type: 'psychic', cat: 'status', pow: 0, acc: 65, st: ['slp', 100] },
  focusmind:   { name: '专注',       type: 'psychic', cat: 'status', pow: 0, acc: 0, stat: { spa: 1, spd: 1 }, who: 'self' },

  // ───── 虫 ─────
  nibble:      { name: '啃咬',       type: 'bug', cat: 'phys', pow: 45, acc: 100 },
  mantis:      { name: '螳刀',       type: 'bug', cat: 'phys', pow: 70, acc: 100, crit: true },
  crosscut:    { name: '十字切',     type: 'bug', cat: 'phys', pow: 85, acc: 100 },
  hornrush:    { name: '独角冲锋',   type: 'bug', cat: 'phys', pow: 120, acc: 85 },
  wingdust:    { name: '鳞粉风',     type: 'bug', cat: 'spec', pow: 45, acc: 100 },
  glowbeam:    { name: '萤光束',     type: 'bug', cat: 'spec', pow: 70, acc: 100 },
  buzz:        { name: '嗡嗡声波',   type: 'bug', cat: 'spec', pow: 90, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 10 },
  silkstring:  { name: '吐丝',       type: 'bug', cat: 'status', pow: 0, acc: 95, stat: { spe: -2 }, who: 'foe' },
  wingdance:   { name: '振翅舞',     type: 'bug', cat: 'status', pow: 0, acc: 0, stat: { spa: 1, spe: 1 }, who: 'self' },

  // ───── 岩石 ─────
  pebble:      { name: '扔石子',     type: 'rock', cat: 'phys', pow: 50, acc: 90 },
  rockfall:    { name: '岩崩',       type: 'rock', cat: 'phys', pow: 75, acc: 90 },
  spikerock:   { name: '尖岩刺',     type: 'rock', cat: 'phys', pow: 100, acc: 80, crit: true },
  boulderdash: { name: '巨岩冲撞',   type: 'rock', cat: 'phys', pow: 130, acc: 80, recoil: 40 },
  sandblast:   { name: '飞沙走石',   type: 'rock', cat: 'spec', pow: 45, acc: 100 },
  ancientwave: { name: '远古之力',   type: 'rock', cat: 'spec', pow: 65, acc: 100, stat: { atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, who: 'self', chance: 10 },
  gembeam:     { name: '宝石光',     type: 'rock', cat: 'spec', pow: 90, acc: 100 },
  rockpolish:  { name: '岩石打磨',   type: 'rock', cat: 'status', pow: 0, acc: 0, stat: { spe: 2 }, who: 'self' },

  // ───── 幽灵 ─────
  spooklick:   { name: '舔一口',     type: 'ghost', cat: 'phys', pow: 40, acc: 100, st: ['par', 30] },
  ghostclaw:   { name: '鬼爪',       type: 'ghost', cat: 'phys', pow: 70, acc: 100, crit: true },
  phantom:     { name: '幽影突袭',   type: 'ghost', cat: 'phys', pow: 90, acc: 100 },
  hauntrush:   { name: '百鬼夜行',   type: 'ghost', cat: 'phys', pow: 120, acc: 90 },
  boo:         { name: '吓一跳',     type: 'ghost', cat: 'spec', pow: 40, acc: 100 },
  grudge:      { name: '怨咒',       type: 'ghost', cat: 'spec', pow: 70, acc: 100 },
  soulball:    { name: '灵魂球',     type: 'ghost', cat: 'spec', pow: 85, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 20 },
  netherfire:  { name: '幽冥火',     type: 'ghost', cat: 'spec', pow: 110, acc: 85, st: ['brn', 20] },
  wisp:        { name: '鬼火',       type: 'ghost', cat: 'status', pow: 0, acc: 85, st: ['brn', 100] },

  // ───── 龙 ─────
  dragonbite:  { name: '龙牙',       type: 'dragon', cat: 'phys', pow: 50, acc: 100 },
  wyrmclaw:    { name: '龙鳞爪',     type: 'dragon', cat: 'phys', pow: 80, acc: 100 },
  dragondive:  { name: '巨龙俯冲',   type: 'dragon', cat: 'phys', pow: 100, acc: 90 },
  dragonrage:  { name: '龙之怒',     type: 'dragon', cat: 'phys', pow: 120, acc: 100, recoil: 25 },
  dtwister:    { name: '龙旋风',     type: 'dragon', cat: 'spec', pow: 45, acc: 100 },
  dragonbreath:{ name: '龙之吐息',   type: 'dragon', cat: 'spec', pow: 65, acc: 100, st: ['par', 30] },
  dragonpulse: { name: '龙脉冲',     type: 'dragon', cat: 'spec', pow: 90, acc: 100 },
  dragonstar:  { name: '龙星陨落',   type: 'dragon', cat: 'spec', pow: 130, acc: 90, stat: { spa: -2 }, who: 'self', chance: 100 },
  wyrmdance:   { name: '龙鳞舞',     type: 'dragon', cat: 'status', pow: 0, acc: 0, stat: { atk: 1, spe: 1 }, who: 'self' },

  // ───── 恶 ─────
  chomp:       { name: '狠咬',       type: 'dark', cat: 'phys', pow: 55, acc: 100 },
  nightslash:  { name: '夜袭斩',     type: 'dark', cat: 'phys', pow: 70, acc: 100, crit: true },
  bonecrunch:  { name: '碎骨咬',     type: 'dark', cat: 'phys', pow: 85, acc: 100, stat: { def: -1 }, who: 'foe', chance: 20 },
  lastblow:    { name: '致命一击',   type: 'dark', cat: 'phys', pow: 110, acc: 90, crit: true },
  sneer:       { name: '冷笑',       type: 'dark', cat: 'spec', pow: 45, acc: 100 },
  lowgrowl:    { name: '低吼',       type: 'dark', cat: 'spec', pow: 60, acc: 95, stat: { spa: -1 }, who: 'foe', chance: 100 },
  darkpulse:   { name: '黑暗波动',   type: 'dark', cat: 'spec', pow: 85, acc: 100 },
  nightmare:   { name: '噩梦',       type: 'dark', cat: 'spec', pow: 110, acc: 85 },
  scheme:      { name: '坏主意',     type: 'dark', cat: 'status', pow: 0, acc: 0, stat: { spa: 2 }, who: 'self' },

  // ───── 钢 ─────
  ironclaw:    { name: '钢爪',       type: 'steel', cat: 'phys', pow: 50, acc: 95, stat: { atk: 1 }, who: 'self', chance: 10 },
  steelhead:   { name: '钢铁头锤',   type: 'steel', cat: 'phys', pow: 80, acc: 100 },
  cometfist:   { name: '流星拳',     type: 'steel', cat: 'phys', pow: 90, acc: 90, stat: { atk: 1 }, who: 'self', chance: 20 },
  ironslam:    { name: '钢铁重压',   type: 'steel', cat: 'phys', pow: 120, acc: 90 },
  mirrorflash: { name: '镜光弹',     type: 'steel', cat: 'spec', pow: 50, acc: 100 },
  steelbeam:   { name: '钢光炮',     type: 'steel', cat: 'spec', pow: 80, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 10 },
  gearcannon:  { name: '齿轮巨炮',   type: 'steel', cat: 'spec', pow: 120, acc: 85 },
  ironwall:    { name: '钢铁之壁',   type: 'steel', cat: 'status', pow: 0, acc: 0, stat: { def: 2 }, who: 'self' },

  // ───── 妖精 ─────
  starpunch:   { name: '星星拳',     type: 'fairy', cat: 'phys', pow: 50, acc: 100 },
  sparklekick: { name: '闪亮踢',     type: 'fairy', cat: 'phys', pow: 70, acc: 100 },
  romp:        { name: '打闹',       type: 'fairy', cat: 'phys', pow: 90, acc: 90, stat: { atk: -1 }, who: 'foe', chance: 10 },
  heavenly:    { name: '天光一击',   type: 'fairy', cat: 'phys', pow: 120, acc: 90 },
  twinkle:     { name: '小星星',     type: 'fairy', cat: 'spec', pow: 40, acc: 100 },
  healkiss:    { name: '治愈之吻',   type: 'fairy', cat: 'spec', pow: 55, acc: 100, drain: 75 },
  glimmer:     { name: '魔法光辉',   type: 'fairy', cat: 'spec', pow: 80, acc: 100 },
  moonbeam:    { name: '月华',       type: 'fairy', cat: 'spec', pow: 95, acc: 100, stat: { spa: -1 }, who: 'foe', chance: 30 },
  starlight:   { name: '星光大道',   type: 'fairy', cat: 'spec', pow: 110, acc: 90 },
  cute:        { name: '卖萌',       type: 'fairy', cat: 'status', pow: 0, acc: 100, stat: { atk: -2 }, who: 'foe' },
  moonrest:    { name: '月下休憩',   type: 'fairy', cat: 'status', pow: 0, acc: 0, heal: 50 },

  // ───── 专属招式 ─────
  bloomburst:  { name: '繁花绽放',   type: 'grass', cat: 'spec', pow: 95, acc: 100, drain: 25 },
  sunfang:     { name: '赤阳獠牙',   type: 'fire', cat: 'phys', pow: 95, acc: 100, st: ['brn', 20] },
  cascade:     { name: '灵瀑',       type: 'water', cat: 'spec', pow: 95, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 20 },
  bamboostrike:{ name: '竹影拳',     type: 'grass', cat: 'phys', pow: 95, acc: 100, crit: true },
  foxfire:     { name: '九尾狐火',   type: 'fire', cat: 'spec', pow: 95, acc: 100, st: ['brn', 30] },
  dragongate:  { name: '鲤跃龙门',   type: 'water', cat: 'phys', pow: 100, acc: 95, stat: { atk: 1 }, who: 'self', chance: 30 },
  florawind:   { name: '花之舞',     type: 'grass', cat: 'spec', pow: 95, acc: 100 },
  magmapincer: { name: '熔岩钳',     type: 'fire', cat: 'phys', pow: 95, acc: 100, crit: true },
  seasong:     { name: '深海之歌',   type: 'water', cat: 'spec', pow: 95, acc: 100, st: ['slp', 10] },
  frostantler: { name: '霜角冲撞',   type: 'ice', cat: 'phys', pow: 95, acc: 100, st: ['frz', 10] },
  forgeroar:   { name: '熔炉咆哮',   type: 'fire', cat: 'spec', pow: 95, acc: 100, stat: { spd: -1 }, who: 'foe', chance: 20 },
  auroralance: { name: '极光长枪',   type: 'ice', cat: 'phys', pow: 95, acc: 100, crit: true },
  skyfall:     { name: '天穹坠',     type: 'dragon', cat: 'phys', pow: 110, acc: 95 },
  stormwing:   { name: '风暴之翼',   type: 'electric', cat: 'spec', pow: 120, acc: 90, st: ['par', 20] },
  goldenblaze: { name: '金焰圣火',   type: 'fire', cat: 'spec', pow: 120, acc: 90, st: ['brn', 20] },
  abyssaltide: { name: '深渊潮汐',   type: 'water', cat: 'spec', pow: 120, acc: 90 },
  polarnight:  { name: '极夜吐息',   type: 'ice', cat: 'spec', pow: 120, acc: 90, st: ['frz', 20] },
  wishstar:    { name: '愿望之星',   type: 'psychic', cat: 'spec', pow: 100, acc: 100, drain: 50 },
  copycat:     { name: '有样学样',   type: 'normal', cat: 'spec', pow: 75, acc: 100 },
};

// 各属性的「招式阶梯」：[招式, 第几枚徽章后可学]
// 精灵没有手写招式时，会按自己的属性从这里自动配招。
export const LADDERS = {
  normal:   { phys: [['bump', 0], ['headknock', 2], ['pounce', 4], ['ramcrash', 6]], spec: [['shout', 0], ['echowave', 2], ['roarblast', 4], ['ultrabeam', 6]], status: ['warmup', 'pout'] },
  fire:     { phys: [['emberpaw', 0], ['flamefist', 2], ['blazecharge', 4], ['infernodive', 6]], spec: [['sparkle_f', 0], ['flamewave', 2], ['fireburst', 4], ['sunfire', 6]], status: ['scorch'] },
  water:    { phys: [['splashhit', 0], ['wavetail', 2], ['torrentram', 4], ['tidalcrush', 6]], spec: [['bubbles', 0], ['watershot', 2], ['surge', 4], ['hydrocannon', 6]], status: ['spa_soak'] },
  grass:    { phys: [['leafslap', 0], ['leafknife', 2], ['greenblade', 4], ['timberhammer', 6]], spec: [['seedshot', 0], ['sapdrain', 2], ['sunbeam', 4], ['leafstorm', 6]], status: ['sleepdust', 'photosynth'] },
  electric: { phys: [['zapfang', 0], ['sparkrush', 2], ['voltcharge', 4], ['thunderslam', 6]], spec: [['jolt', 0], ['arc', 2], ['megavolt', 4], ['stormcall', 6]], status: ['numbwave'] },
  ice:      { phys: [['iceshard', 0], ['frostfang', 2], ['iciclefall', 4], ['glacier', 6]], spec: [['chill', 0], ['frostbeam', 2], ['iceburst', 4], ['snowstorm', 6]], status: ['frostmist'] },
  fighting: { phys: [['chop', 0], ['sweepkick', 2], ['ironfist', 4], ['allout', 6]], spec: [['chipalm', 0], ['chiwave', 2], ['qicannon', 4], ['qiburst', 6]], status: ['bulkup'] },
  poison:   { phys: [['stinger', 0], ['venomfang', 2], ['toxicslam', 4], ['gunkcrash', 6]], spec: [['smog', 0], ['sludge', 2], ['venombomb', 4], ['venomstorm', 6]], status: ['toxin'] },
  ground:   { phys: [['dirtkick', 0], ['stomp', 2], ['quake', 4], ['tectonic', 6]], spec: [['mudshot', 0], ['sandwave', 2], ['earthpulse', 4], ['earthpulse', 6]], status: ['burrowrest'] },
  flying:   { phys: [['pecky', 0], ['swallowcut', 2], ['galecut', 4], ['skydive', 6]], spec: [['breeze', 0], ['windblade', 2], ['aircannon', 4], ['tempest', 6]], status: ['perch'] },
  psychic:  { phys: [['telekin', 0], ['mindbutt', 2], ['psyblade', 4], ['mindcrush', 6]], spec: [['telekin', 0], ['dreambeam', 2], ['psywave', 4], ['mindstorm', 6]], status: ['focusmind', 'hypnosis'] },
  bug:      { phys: [['nibble', 0], ['mantis', 2], ['crosscut', 4], ['hornrush', 6]], spec: [['wingdust', 0], ['glowbeam', 2], ['buzz', 4], ['buzz', 6]], status: ['silkstring', 'wingdance'] },
  rock:     { phys: [['pebble', 0], ['rockfall', 2], ['spikerock', 4], ['boulderdash', 6]], spec: [['sandblast', 0], ['ancientwave', 2], ['gembeam', 4], ['gembeam', 6]], status: ['rockpolish'] },
  ghost:    { phys: [['spooklick', 0], ['ghostclaw', 2], ['phantom', 4], ['hauntrush', 6]], spec: [['boo', 0], ['grudge', 2], ['soulball', 4], ['netherfire', 6]], status: ['wisp'] },
  dragon:   { phys: [['dragonbite', 0], ['wyrmclaw', 2], ['dragondive', 4], ['dragonrage', 6]], spec: [['dtwister', 0], ['dragonbreath', 2], ['dragonpulse', 4], ['dragonstar', 6]], status: ['wyrmdance'] },
  dark:     { phys: [['chomp', 0], ['nightslash', 2], ['bonecrunch', 4], ['lastblow', 6]], spec: [['sneer', 0], ['lowgrowl', 2], ['darkpulse', 4], ['nightmare', 6]], status: ['scheme'] },
  steel:    { phys: [['ironclaw', 0], ['steelhead', 2], ['cometfist', 4], ['ironslam', 6]], spec: [['mirrorflash', 0], ['mirrorflash', 2], ['steelbeam', 4], ['gearcannon', 6]], status: ['ironwall'] },
  fairy:    { phys: [['starpunch', 0], ['sparklekick', 2], ['romp', 4], ['heavenly', 6]], spec: [['twinkle', 0], ['healkiss', 2], ['glimmer', 3], ['moonbeam', 5], ['starlight', 7]], status: ['cute', 'moonrest'] },
};

export const STATUS_NAMES = { brn: '灼伤', psn: '中毒', par: '麻痹', slp: '睡眠', frz: '冰冻' };
export const STAT_NAMES = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };

/** 自动生成招式说明（界面用） */
export function moveDesc(m) {
  const parts = [];
  if (m.cat === 'status') parts.push('变化招式');
  else parts.push(`${m.cat === 'phys' ? '物理' : '特殊'} · 威力 ${m.pow}`);
  parts.push(m.acc === 0 ? '必中' : `命中 ${m.acc}`);
  if (m.pri) parts.push('先制');
  if (m.crit) parts.push('容易会心');
  if (m.st) parts.push(`${m.st[1] >= 100 ? '使对手' : m.st[1] + '%几率'}${STATUS_NAMES[m.st[0]]}`);
  if (m.stat) {
    const who = m.who === 'self' ? '自己' : '对手';
    const s = Object.entries(m.stat).map(([k, v]) => `${STAT_NAMES[k]}${v > 0 ? '↑' : '↓'}${Math.abs(v) > 1 ? '×' + Math.abs(v) : ''}`).join(' ');
    parts.push(`${m.chance && m.chance < 100 ? m.chance + '%几率' : ''}${who}${s}`);
  }
  if (m.heal) parts.push(`回复 ${m.heal}% HP`);
  if (m.drain) parts.push(`吸取伤害的 ${m.drain}%`);
  if (m.recoil) parts.push(`受到 ${m.recoil}% 反伤`);
  return parts.join('，');
}
