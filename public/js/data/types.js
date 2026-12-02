// 属性表：名字、颜色、克制关系
// 想改属性颜色就改 color；克制关系一般不用动。

export const TYPES = {
  normal:   { name: '一般', color: '#9fa19f' },
  fire:     { name: '火',   color: '#e62829' },
  water:    { name: '水',   color: '#2980ef' },
  grass:    { name: '草',   color: '#3fa129' },
  electric: { name: '电',   color: '#e8b000' },
  ice:      { name: '冰',   color: '#3dcef3' },
  fighting: { name: '格斗', color: '#ff8000' },
  poison:   { name: '毒',   color: '#9141cb' },
  ground:   { name: '地面', color: '#915121' },
  flying:   { name: '飞行', color: '#81b9ef' },
  psychic:  { name: '超能', color: '#ef4179' },
  bug:      { name: '虫',   color: '#91a119' },
  rock:     { name: '岩石', color: '#afa981' },
  ghost:    { name: '幽灵', color: '#704170' },
  dragon:   { name: '龙',   color: '#5060e1' },
  dark:     { name: '恶',   color: '#624d4e' },
  steel:    { name: '钢',   color: '#60a1b8' },
  fairy:    { name: '妖精', color: '#ef70ef' },
};

// 攻击方属性 → { 2: 效果绝佳, 0.5: 效果不好, 0: 没有效果 }
const CHART = {
  normal:   { half: ['rock', 'steel'], zero: ['ghost'] },
  fire:     { double: ['grass', 'ice', 'bug', 'steel'], half: ['fire', 'water', 'rock', 'dragon'] },
  water:    { double: ['fire', 'ground', 'rock'], half: ['water', 'grass', 'dragon'] },
  electric: { double: ['water', 'flying'], half: ['electric', 'grass', 'dragon'], zero: ['ground'] },
  grass:    { double: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'] },
  ice:      { double: ['grass', 'ground', 'flying', 'dragon'], half: ['fire', 'water', 'ice', 'steel'] },
  fighting: { double: ['normal', 'ice', 'rock', 'dark', 'steel'], half: ['poison', 'flying', 'psychic', 'bug', 'fairy'], zero: ['ghost'] },
  poison:   { double: ['grass', 'fairy'], half: ['poison', 'ground', 'rock', 'ghost'], zero: ['steel'] },
  ground:   { double: ['fire', 'electric', 'poison', 'rock', 'steel'], half: ['grass', 'bug'], zero: ['flying'] },
  flying:   { double: ['grass', 'fighting', 'bug'], half: ['electric', 'rock', 'steel'] },
  psychic:  { double: ['fighting', 'poison'], half: ['psychic', 'steel'], zero: ['dark'] },
  bug:      { double: ['grass', 'psychic', 'dark'], half: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'] },
  rock:     { double: ['fire', 'ice', 'flying', 'bug'], half: ['fighting', 'ground', 'steel'] },
  ghost:    { double: ['psychic', 'ghost'], half: ['dark'], zero: ['normal'] },
  dragon:   { double: ['dragon'], half: ['steel'], zero: ['fairy'] },
  dark:     { double: ['psychic', 'ghost'], half: ['fighting', 'dark', 'fairy'] },
  steel:    { double: ['ice', 'rock', 'fairy'], half: ['fire', 'water', 'electric', 'steel'] },
  fairy:    { double: ['fighting', 'dragon', 'dark'], half: ['fire', 'poison', 'steel'] },
};

/** 单个属性对单个属性的倍率 */
export function typeMul(atk, def) {
  const c = CHART[atk];
  if (!c) return 1;
  if (c.zero && c.zero.includes(def)) return 0;
  if (c.double && c.double.includes(def)) return 2;
  if (c.half && c.half.includes(def)) return 0.5;
  return 1;
}

/** 招式属性对一只精灵（可能双属性）的总倍率 */
export function effectiveness(moveType, defTypes) {
  let m = 1;
  for (const t of defTypes) m *= typeMul(moveType, t);
  return m;
}

export function typeName(t) {
  return TYPES[t] ? TYPES[t].name : t;
}
