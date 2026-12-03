// 把 assets/pokemon/data 下的全国图鉴数据，生成游戏直接使用的三个数据文件：
//   public/js/data/species.js   编号 001~1025（1~999 用 3 位，保持和现有事件/队伍引用一致）
//   public/js/data/moves.js     920 个官方招式 + 按属性/威力重建的 LADDERS
//   public/js/data/items.js     18 个常用道具（官方名称与文案，key 保持不变）
// 用法：node assets/pokemon/tools/gen-game-data.mjs
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const PUB = join(ROOT, '../../public/js/data');

const species = JSON.parse(await readFile(join(ROOT, 'data/species.json'), 'utf8'));
const moves = JSON.parse(await readFile(join(ROOT, 'data/moves.json'), 'utf8'));
const learnsets = JSON.parse(await readFile(join(ROOT, 'data/learnsets.json'), 'utf8'));

const pad = (n) => (n < 1000 ? String(n).padStart(3, '0') : String(n));
const GEN_REGION = { 1: 'kanto', 2: 'johto', 3: 'hoenn', 4: 'sinnoh', 5: 'unova', 6: 'kalos', 7: 'alola', 8: 'galar', 9: 'paldea' };
const q = (s) => `'${String(s ?? '').replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const validKeys = new Set(moves.map((m) => m.key.replaceAll('-', '_')));

// ───────────── species.js ─────────────
const speciesLines = species.map((s) => {
  const id = pad(s.dex);
  const evo = s.evo ? JSON.stringify(s.evo).replaceAll(/"(to)":"(\d+)"/g, (m, k, v) => `"${k}":"${pad(Number(v))}"`) : 'null';
  const regions = GEN_REGION[s.generation] ? `['${GEN_REGION[s.generation]}']` : "'all'";
  const bits = [
    `id: ${q(id)}`,
    `name: ${q(s.name)}`,
    `types: ${JSON.stringify(s.types)}`,
    `stats: ${JSON.stringify(s.stats)}`,
    `evo: ${evo}`,
    `habitats: ${JSON.stringify(s.gameHabitat || [])}`,
    `regions: ${regions}`,
    `rarity: ${s.rarity}`,
    `genderRate: ${s.genderRate ?? -1}`,
  ];
  if (s.legendary || s.mythical) bits.push('legendary: true');
  bits.push(`desc: ${q(s.genus || '')}`);
  const learn = (learnsets[String(s.dex)] || []).filter(([k]) => validKeys.has(k));
  if (learn.length) bits.push(`learn: ${JSON.stringify(learn)}`);
  return `  { ${bits.join(', ')} },`;
});
await writeFile(
  join(PUB, 'species.js'),
  `// 全国图鉴 1025 只，由 assets/pokemon/tools/gen-game-data.mjs 生成
// id：1~999 用 3 位、1000 以后用 4 位；regions 按世代归属（关东/城都/丰缘/神奥/合众/卡洛斯/阿罗拉/伽勒尔/帕底亚）
// learn 为官方升级学招表（PokeAPI 全版本合并，等级折算成第几枚徽章），不再按属性瞎配。
// evo.at 用「第几枚徽章后进化」的近似值（2 = 二次进化点，5 = 最终进化点），需要精修可手改。
export const SPECIES_LIST = [
${speciesLines.join('\n')}
];

export const SPECIES = Object.fromEntries(SPECIES_LIST.map((s) => [s.id, s]));
`,
  'utf8',
);

// ───────────── moves.js ─────────────
const MOVES = {};
for (const m of moves) {
  const key = m.key.replaceAll('-', '_');
  const o = { name: m.name, type: m.type, cat: m.cat, pow: m.pow, acc: m.acc, pp: m.pp, pri: m.pri };
  if (m.st) o.st = m.st;
  if (m.stat) {
    o.stat = m.stat;
    o.who = m.who;
    if (m.chance) o.chance = m.chance;
  }
  if (m.heal) o.heal = m.heal;
  if (m.drain) o.drain = m.drain;
  if (m.crit) o.crit = true;
  MOVES[key] = o;
}

// 按属性重建自动学招阶梯：每个阶段挑一个威力最接近、命中稳定的本系招式
const STAGES = [[1, 50, 0], [51, 85, 2], [86, 120, 4], [121, 999, 6]];
const byType = {};
for (const m of moves) (byType[m.type] ||= []).push({ ...m, gameKey: m.key.replaceAll('-', '_') });

function chooseTier(list, lo, hi, used) {
  const ok = list.filter((m) => m.pow >= lo && m.pow <= hi && !used.has(m.gameKey));
  const pool = ok.length ? ok : list.filter((m) => !used.has(m.gameKey));
  if (!pool.length) return null;
  pool.sort((a, b) => (b.acc || 0) - (a.acc || 0) || Math.abs(a.pow - (lo + hi) / 2) - Math.abs(b.pow - (lo + hi) / 2));
  return pool[0];
}

const TYPE_ORDER = ['normal', 'fire', 'water', 'grass', 'electric', 'ice', 'fighting', 'poison', 'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy'];
const ladders = {};
for (const t of TYPE_ORDER) {
  const all = byType[t] || [];
  const used = new Set();
  const phys = [];
  const spec = [];
  for (const [lo, hi, stage] of STAGES) {
    const p = chooseTier(all.filter((m) => m.cat === 'phys'), lo, hi, used);
    if (p) {
      used.add(p.gameKey);
      phys.push([p.gameKey, stage]);
    }
    const s = chooseTier(all.filter((m) => m.cat === 'spec'), lo, hi, used);
    if (s) {
      used.add(s.gameKey);
      spec.push([s.gameKey, stage]);
    }
  }
  const status = all
    .filter((m) => m.cat === 'status' && (m.st || m.stat) && !used.has(m.gameKey))
    .slice(0, 3)
    .map((m) => m.gameKey);
  ladders[t] = { phys, spec, status };
}

await writeFile(
  join(PUB, 'moves.js'),
  `// 全国招式 ${Object.keys(MOVES).length} 个，由 assets/pokemon/tools/gen-game-data.mjs 生成
// key 为英文下划线名（如 flamethrower）；st/stat/heal/drain 等效果字段与引擎一致。
export const MOVES = ${JSON.stringify(MOVES, null, 0)};

// 自动学招阶梯：type -> { phys: [[招式, 第几枚徽章后]], spec, status }
export const LADDERS = ${JSON.stringify(ladders, null, 0)};

export const MOVE_KEYS = Object.keys(MOVES);

export const STATUS_NAMES = { brn: '灼伤', psn: '中毒', par: '麻痹', slp: '睡眠', frz: '冰冻' };
export const STAT_NAMES = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };

/** 自动生成招式说明（界面用） */
export function moveDesc(m) {
  const parts = [];
  if (m.cat === 'status') parts.push('变化招式');
  else parts.push(\`\${m.cat === 'phys' ? '物理' : '特殊'}招式，威力 \${m.pow}\`);
  parts.push(m.acc === 0 ? '必中' : \`命中 \${m.acc}\`);
  if (m.pri) parts.push('先制');
  if (m.crit) parts.push('容易会心');
  if (m.st) parts.push(\`\${m.st[1] >= 100 ? '使对手' : m.st[1] + '%几率'}\${STATUS_NAMES[m.st[0]]}\`);
  if (m.stat) {
    const who = m.who === 'self' ? '自己' : '对手';
    const s = Object.entries(m.stat).map(([k, v]) => \`\${STAT_NAMES[k]}\${v > 0 ? '↑' : '↓'}\${Math.abs(v) > 1 ? '×' + Math.abs(v) : ''}\`).join(' ');
    parts.push(\`\${m.chance && m.chance < 100 ? m.chance + '%几率' : ''}\${who}\${s}\`);
  }
  if (m.heal) parts.push(\`回复 \${m.heal}% HP\`);
  if (m.drain) parts.push(\`吸取伤害的 \${m.drain}%\`);
  if (m.recoil) parts.push(\`受到 \${m.recoil}% 反伤\`);
  return parts.join('，');
}
`,
  'utf8',
);

// ───────────── items.js ─────────────
const items = `// 道具表（官方名称与文案；key 保持游戏内引用不变）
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
`;
await writeFile(join(PUB, 'items.js'), items, 'utf8');

console.log(`species ${species.length} 只、moves ${Object.keys(MOVES).length} 个、ladders ${Object.keys(ladders).length} 属性、items 18 个已写入`);