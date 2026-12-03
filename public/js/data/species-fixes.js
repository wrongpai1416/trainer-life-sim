// 宝可梦数据修正（加载时直接改 SPECIES，不改生成出来的 species.js）
// ─────────────────────────────────────────────
// 生成工具只给第 1～3 世代（关都、城都、丰缘）的宝可梦填了野外出没地点，
// 第 4 世代以后的 600 多只全是空的，结果神奥、合众、卡洛斯、阿罗拉、伽勒尔、帕底亚
// 野外只会刷出同样的几只。这里按属性补上出没地点；已有的地点保留，
// 再按属性补上夜晚、火山、遗迹、雪地、沙漠这几种数据里没有的地形。
// 传说 / 幻之宝可梦不在野外出现，不补。
// ─────────────────────────────────────────────
import { SPECIES_LIST } from './species.js';

const BY_TYPE = {
  normal: ['grass', 'city'],
  fire: ['volcano', 'mountain'],
  water: ['water', 'sea'],
  grass: ['grass', 'forest'],
  electric: ['city', 'grass'],
  ice: ['snow', 'sea'],
  fighting: ['mountain', 'city'],
  poison: ['forest', 'cave'],
  ground: ['desert', 'cave'],
  flying: ['grass', 'mountain'],
  psychic: ['ruins', 'city'],
  bug: ['forest', 'grass'],
  rock: ['cave', 'mountain'],
  ghost: ['night', 'ruins'],
  dragon: ['mountain', 'cave'],
  dark: ['night', 'city'],
  steel: ['cave', 'city'],
  fairy: ['forest', 'grass'],
};
// 老数据里没有的地形：有这个属性的宝可梦也会在这里出现
const EXTRA = { volcano: ['fire'], night: ['ghost', 'dark'], ruins: ['psychic', 'ghost', 'rock'], snow: ['ice'], desert: ['ground', 'rock'] };

let filled = 0;
for (const s of SPECIES_LIST) {
  if (s.legendary || !Array.isArray(s.habitats)) continue;
  const [t1, t2] = s.types;
  const set = new Set(s.habitats);
  if (!set.size) {
    for (const h of BY_TYPE[t1] || []) set.add(h);
    if (t2 && BY_TYPE[t2]) set.add(BY_TYPE[t2][0]);
    filled++;
  }
  for (const [h, types] of Object.entries(EXTRA)) if (s.types.some((t) => types.includes(t))) set.add(h);
  s.habitats = [...set];
}

export const SPECIES_FIXED = filled;
