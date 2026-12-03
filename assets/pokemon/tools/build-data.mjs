// 把 PokeAPI 的 CSV 数据整理成本地可直接用的 JSON / JS
// 数据来源：https://github.com/PokeAPI/pokeapi （data/v2/csv）
// 用法：node assets/pokemon/tools/build-data.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const CSV = join(HERE, 'csv');
const DATA = join(ROOT, 'data');

const read = (f) => readFile(join(CSV, f), 'utf8');
const num = (v) => (v === '' || v === undefined ? null : Number(v));

// ── 极简 CSV 解析（支持双引号包裹和 "" 转义）──
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else quoted = false;
      } else cell += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  const head = rows.shift();
  if (!head) return [];
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const LANG_ZH = 12; // PokeAPI 的 zh-Hans

const TYPES = { 1: 'normal', 2: 'fighting', 3: 'flying', 4: 'poison', 5: 'ground', 6: 'rock', 7: 'bug', 8: 'ghost', 9: 'steel', 10: 'fire', 11: 'water', 12: 'grass', 13: 'electric', 14: 'psychic', 15: 'ice', 16: 'dragon', 17: 'dark', 18: 'fairy' };
const STATS = { 1: 'hp', 2: 'atk', 3: 'def', 4: 'spa', 5: 'spd', 6: 'spe' };
const AILMENTS = { paralysis: 'par', sleep: 'slp', freeze: 'frz', burn: 'brn', poison: 'psn' };
const HABITATS = { 1: 'cave', 2: 'forest', 3: 'grass', 4: 'mountain', 5: 'rare', 6: 'rough-terrain', 7: 'sea', 8: 'city', 9: 'waters-edge' };
const HABITAT_GAME = { cave: ['cave'], forest: ['forest'], grass: ['grass'], mountain: ['mountain'], 'rough-terrain': ['mountain'], sea: ['sea'], 'waters-edge': ['water'], city: ['city'], rare: [] };
const TYPE_COLOR = {
  normal: '#9fa19f', fire: '#e62829', water: '#2980ef', grass: '#3fa129', electric: '#e8b000', ice: '#3dcef3',
  fighting: '#ff8000', poison: '#9141cb', ground: '#915121', flying: '#81b9ef', psychic: '#ef4179', bug: '#91a119',
  rock: '#afa981', ghost: '#704170', dragon: '#5060e1', dark: '#624d4e', steel: '#60a1b8', fairy: '#ef70ef',
};

const clean = (s) => (s || '').replace(/[\n\f\r]/g, ' ').replace(/\s+/g, ' ').trim();

// ───────────────────────── 读源数据 ─────────────────────────
const [
  pokemonRows, speciesRows, speciesNameRows, statRows, typeRows, typeNameRows,
  moveRows, moveNameRows, moveMetaRows, moveStatRows, moveTextRows,
  ailmentRows, targetRows, catRows, itemRows, itemNameRows, itemCatRows, abilityRows, abilityNameRows, monAbilityRows,
] = await Promise.all([
  'pokemon.csv', 'pokemon_species.csv', 'pokemon_species_names.csv', 'pokemon_stats.csv', 'pokemon_types.csv', 'type_names.csv',
  'moves.csv', 'move_names.csv', 'move_meta.csv', 'move_meta_stat_changes.csv', 'move_flavor_text.csv',
  'move_meta_ailments.csv', 'move_targets.csv', 'move_meta_categories.csv', 'items.csv', 'item_names.csv', 'item_categories.csv', 'abilities.csv', 'ability_names.csv', 'pokemon_abilities.csv',
].map(async (f) => parseCsv(await read(f))));

const typeZh = new Map(); // 属性 key -> 中文
for (const r of typeNameRows) {
  if (Number(r.local_language_id) !== LANG_ZH) continue;
  const key = TYPES[Number(r.type_id)];
  if (key) typeZh.set(key, r.name);
}

const ailmentKey = new Map(ailmentRows.map((r) => [Number(r.id), r.identifier]));
const targetKey = new Map(targetRows.map((r) => [Number(r.id), r.identifier]));
const catKey = new Map(catRows.map((r) => [Number(r.id), r.identifier]));
const itemCatKey = new Map(itemCatRows.map((r) => [Number(r.id), r.identifier]));

// ───────────────────────── 精灵 ─────────────────────────
const defaultForm = new Map(); // species_id -> pokemon_id（默认形态）
const formInfo = new Map(); // pokemon_id -> { height, weight }
for (const r of pokemonRows) {
  formInfo.set(Number(r.id), { height: Number(r.height) || 0, weight: Number(r.weight) || 0 });
  if (r.is_default === '1') defaultForm.set(Number(r.species_id), Number(r.id));
}

const monStats = new Map();
for (const r of statRows) {
  const pid = Number(r.pokemon_id);
  if (!monStats.has(pid)) monStats.set(pid, {});
  const k = STATS[Number(r.stat_id)];
  if (k) monStats.get(pid)[k] = Number(r.base_stat);
}
const monTypes = new Map();
for (const r of typeRows) {
  const pid = Number(r.pokemon_id);
  if (!monTypes.has(pid)) monTypes.set(pid, []);
  monTypes.get(pid).push({ slot: Number(r.slot), type: TYPES[Number(r.type_id)] });
}
for (const list of monTypes.values()) list.sort((a, b) => a.slot - b.slot);

const speciesZh = new Map();
for (const r of speciesNameRows) if (Number(r.local_language_id) === LANG_ZH) speciesZh.set(Number(r.pokemon_species_id), { name: r.name, genus: r.genus });

const monAbility = new Map();
for (const r of monAbilityRows) {
  const pid = Number(r.pokemon_id);
  if (!monAbility.has(pid)) monAbility.set(pid, []);
  monAbility.get(pid).push({ id: Number(r.ability_id), hidden: r.is_hidden === '1', slot: Number(r.slot) });
}
const abilityZh = new Map();
for (const r of abilityNameRows) if (Number(r.local_language_id) === LANG_ZH) abilityZh.set(Number(r.ability_id), r.name);

// 进化链：链条 id -> 按 evolves_from 求层级
const chainDepth = new Map(); // species_id -> 0/1/2...
const byId = new Map(speciesRows.map((r) => [Number(r.id), r]));
const depthOf = (id, seen = new Set()) => {
  if (chainDepth.has(id)) return chainDepth.get(id);
  const s = byId.get(id);
  if (!s || !s.evolves_from_species_id || seen.has(id)) return 0;
  seen.add(id);
  const d = depthOf(Number(s.evolves_from_species_id), seen) + 1;
  chainDepth.set(id, d);
  return d;
};
for (const r of speciesRows) depthOf(Number(r.id));

const children = new Map();
for (const r of speciesRows) {
  const from = num(r.evolves_from_species_id);
  if (!from) continue;
  if (!children.has(from)) children.set(from, []);
  children.get(from).push(Number(r.id));
}

const species = [];
for (const r of speciesRows) {
  const id = Number(r.id);
  if (id > 1025) continue;
  const pid = defaultForm.get(id);
  const st = (pid && monStats.get(pid)) || {};
  const types = (pid && monTypes.get(pid))?.map((t) => t.type) || [];
  const zh = speciesZh.get(id) || {};
  const hab = HABITATS[num(r.habitat_id)] || null;
  const depth = chainDepth.get(id) || 0;
  const kids = children.get(id) || [];
  const evo = kids.length
    ? kids.length === 1
      ? { to: String(kids[0]).padStart(4, '0'), at: depth === 0 ? 2 : 5 }
      : kids.map((k) => ({ to: String(k).padStart(4, '0'), at: depth === 0 ? 2 : 5 }))
    : undefined;
  const statsArr = [st.hp, st.atk, st.def, st.spa, st.spd, st.spe].map((v) => v || 0);
  const bst = statsArr.reduce((a, b) => a + b, 0);
  const abilities = (monAbility.get(pid) || []).filter((a) => !a.hidden).map((a) => abilityZh.get(a.id) || String(a.id));
  species.push({
    id: String(id).padStart(4, '0'),
    dex: id,
    name: zh.name || r.identifier,
    nameEn: r.identifier,
    types,
    typesZh: types.map((t) => typeZh.get(t) || t),
    stats: statsArr,
    bst,
    abilities,
    height: (pid && formInfo.get(pid)?.height) / 10 || 0,
    weight: (pid && formInfo.get(pid)?.weight) / 10 || 0,
    genus: zh.genus || '',
    generation: Number(r.generation_id),
    legendary: r.is_legendary === '1',
    mythical: r.is_mythical === '1',
    baby: r.is_baby === '1',
    evolvesFrom: r.evolves_from_species_id ? String(Number(r.evolves_from_species_id)).padStart(4, '0') : null,
    evolutionChain: Number(r.evolution_chain_id),
    habitat: hab,
    gameHabitat: HABITAT_GAME[hab] || [],
    captureRate: Number(r.capture_rate) || 0,
    // -1 无性别；0 只有雄性；8 只有雌性；其余为雌性占 1/8~7/8
    genderRate: r.gender_rate === '' ? -1 : Number(r.gender_rate),
    evo,
    // 游戏里直接用的稀有度：5 传说/幻兽，4 准神，3 稀有，1~2 普通
    rarity: r.is_legendary === '1' || r.is_mythical === '1' ? 5 : bst >= 580 ? 4 : Number(r.capture_rate) <= 45 ? 3 : Number(r.capture_rate) <= 120 ? 2 : 1,
  });
}

// ───────────────────────── 招式 ─────────────────────────
const moveZh = new Map();
for (const r of moveNameRows) if (Number(r.local_language_id) === LANG_ZH) moveZh.set(Number(r.move_id), r.name);

const moveText = new Map(); // move_id -> 最新版本的中文说明
const textVersion = new Map();
for (const r of moveTextRows) {
  if (Number(r.language_id) !== LANG_ZH) continue;
  const id = Number(r.move_id);
  const v = Number(r.version_group_id);
  if (!textVersion.has(id) || v > textVersion.get(id)) {
    textVersion.set(id, v);
    moveText.set(id, clean(r.flavor_text));
  }
}

const meta = new Map(moveMetaRows.map((r) => [Number(r.move_id), r]));
const metaStats = new Map();
for (const r of moveStatRows) {
  const id = Number(r.move_id);
  if (!metaStats.has(id)) metaStats.set(id, []);
  metaStats.get(id).push({ stat: Number(r.stat_id), change: Number(r.change) });
}

const CAT = { 1: 'status', 2: 'phys', 3: 'spec' };
const moves = [];
for (const r of moveRows) {
  const id = Number(r.id);
  const typeId = Number(r.type_id);
  if (id > 10000 || !TYPES[typeId]) continue; // 跳过暗影招式等特殊条目
  const m = meta.get(id) || {};
  const cat = CAT[Number(r.damage_class_id)] || 'status';
  const ailment = ailmentKey.get(Number(m.meta_ailment_id)) || 'none';
  const power = num(r.power) || 0;
  const acc = num(r.accuracy);
  const target = targetKey.get(Number(r.target_id)) || '';
  const statChanges = (metaStats.get(id) || [])
    .filter((s) => STATS[s.stat])
    .map((s) => ({ stat: STATS[s.stat], change: s.change, chance: Number(m.stat_chance) || 100 }));
  const st = AILMENTS[ailment] ? [AILMENTS[ailment], Number(m.ailment_chance) || 100] : undefined;

  const game = {
    name: moveZh.get(id) || r.identifier,
    type: TYPES[typeId],
    cat: power > 0 ? cat : 'status',
    pow: power,
    acc: acc === null ? 0 : acc,
    pp: Number(r.pp) || 5,
    pri: Number(r.priority) || 0,
  };
  if (st) game.st = st;
  if (statChanges.length) {
    game.stat = Object.fromEntries(statChanges.map((s) => [s.stat, s.change]));
    game.who = target === 'user' || target === 'user-and-allies' ? 'self' : 'foe';
    if (statChanges[0].chance < 100) game.chance = statChanges[0].chance;
  }
  if (Number(m.drain) > 0) game.drain = Number(m.drain);
  if (Number(m.healing) > 0) game.heal = Number(m.healing);
  if (Number(m.crit_rate) > 0) game.crit = true;

  moves.push({
    id,
    key: r.identifier,
    ...game,
    nameEn: r.identifier,
    typeZh: typeZh.get(TYPES[typeId]),
    target,
    ailment: ailment === 'none' ? null : ailment,
    flinch: Number(m.flinch_chance) || 0,
    category: catKey.get(Number(m.meta_category_id)) || '',
    desc: moveText.get(id) || '',
  });
}

// ───────────────────────── 道具 ─────────────────────────
const itemZh = new Map();
for (const r of itemNameRows) if (Number(r.local_language_id) === LANG_ZH) itemZh.set(Number(r.item_id), r.name);
const items = itemRows.map((r) => ({
  id: Number(r.id),
  key: r.identifier,
  name: itemZh.get(Number(r.id)) || r.identifier,
  category: itemCatKey.get(Number(r.category_id)) || '',
  cost: Number(r.cost) || 0,
}));

// ───────────────────────── 写文件 ─────────────────────────
await mkdir(DATA, { recursive: true });
const writeJson = (name, obj) => writeFile(join(DATA, name), JSON.stringify(obj, null, 0));

await writeJson('species.json', species);
await writeJson('moves.json', moves);
await writeJson('items.json', items);
await writeJson('types.json', Object.fromEntries(Object.values(TYPES).map((key) => [key, { name: typeZh.get(key), color: TYPE_COLOR[key] }])));

// 游戏引擎格式：直接替换 public/js/data/moves.js / species.js 用
const movesGame = {};
for (const m of moves) movesGame[m.key.replaceAll('-', '_')] = { name: m.name, type: m.type, cat: m.cat, pow: m.pow, acc: m.acc, pp: m.pp, pri: m.pri, ...(m.st ? { st: m.st } : {}), ...(m.stat ? { stat: m.stat, who: m.who, ...(m.chance ? { chance: m.chance } : {}) } : {}), ...(m.heal ? { heal: m.heal } : {}), ...(m.drain ? { drain: m.drain } : {}), ...(m.crit ? { crit: true } : {}) };
await writeFile(join(DATA, 'moves.game.js'), `// 由 tools/build-data.mjs 生成：全国图鉴全部招式（${moves.length} 个），字段与 public/js/data/moves.js 一致\nexport const MOVES = ${JSON.stringify(movesGame, null, 0)};\n`);

const speciesGame = species
  .map((s) => `  { id: '${s.id}', name: '${s.name}', types: ${JSON.stringify(s.types)}, stats: ${JSON.stringify(s.stats)}, evo: ${s.evo ? JSON.stringify(s.evo) : 'null'}, habitats: ${JSON.stringify(s.gameHabitat)}, regions: 'all', rarity: ${s.rarity}, desc: '${(s.genus || '').replaceAll("'", '')}' },`)
  .join('\n');
await writeFile(join(DATA, 'species.game.js'), `// 由 tools/build-data.mjs 生成：全国图鉴 ${species.length} 只，字段与 public/js/data/species.js 一致（habitats / regions / desc 需要按你自己的设定改）\nexport const SPECIES_LIST = [\n${speciesGame}\n];\n`);

const noZh = species.filter((s) => !speciesZh.has(s.dex)).length;
const noText = moves.filter((m) => !m.desc).length;
console.log(`精灵 ${species.length} 只（缺中文名 ${noZh}）`);
console.log(`招式 ${moves.length} 个（缺中文说明 ${noText}）`);
console.log(`道具 ${items.length} 个；属性 ${Object.keys(TYPES).length} 种`);
const bstTop = [...species].sort((a, b) => b.bst - a.bst).slice(0, 3).map((s) => `${s.name}:${s.bst}`);
console.log(`最高种族值：${bstTop.join(' / ')}`);