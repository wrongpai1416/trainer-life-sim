// 从 PokeAPI CSV 生成每只精灵的官方升级学招表
// 输入：tools/csv/{pokemon,pokemon_species,pokemon_moves,moves,version_groups}.csv
// 输出：data/learnsets.json  { "7": [["water_gun",0],...] }（level → 徽章档 0..8）
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const csv = (n) => fs.readFileSync(path.join(root, 'tools/csv', `${n}.csv`), 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
const rows = (n) => {
  const [head, ...lines] = csv(n);
  const h = head.split(',');
  return lines.map((l) => {
    const v = l.split(',');
    const o = {};
    h.forEach((k, i) => (o[k] = v[i]));
    return o;
  });
};

const pokemon = rows('pokemon');            // id,species_id
const species = rows('pokemon_species');    // id,evolves_from_species_id
const movesById = new Map(rows('moves').map((m) => [m.id, m.identifier]));
const vgs = new Map(rows('version_groups').map((v) => [v.id, Number(v.id)]));
const pm = rows('pokemon_moves');           // pokemon_id,version_group_id,move_id,method_id,level

const speciesOfPokemon = new Map(pokemon.map((p) => [p.id, p.species_id]));
const formsBySpecies = new Map();
for (const p of pokemon) {
  if (!formsBySpecies.has(p.species_id)) formsBySpecies.set(p.species_id, []);
  formsBySpecies.get(p.species_id).push(p.id);
}

// 每只 pokemon 合并所有版本组的升级招式（取最低等级）：
// 单取最新作会只剩 SV 的十几个升级招式（TM 招式不在这里），太寒酸
const latestLearn = new Map(); // pokemon_id -> Map(moveId -> level)
for (const r of pm) {
  if (r.pokemon_move_method_id !== '1') continue; // 只取升级
  if (!latestLearn.has(r.pokemon_id)) latestLearn.set(r.pokemon_id, new Map());
  const best = latestLearn.get(r.pokemon_id);
  const lv = Number(r.level) || 0;
  const mid = r.move_id;
  if (!best.has(mid) || lv < best.get(mid)) best.set(mid, lv);
}

// 组装物种：形态合并 + 进化链祖先合并
const speciesLearn = new Map();
const chainOf = (id) => {
  const out = [];
  let cur = id;
  const seen = new Set();
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    out.push(cur);
    const s = species.find((x) => x.id === cur);
    cur = s && s.evolves_from_species_id ? s.evolves_from_species_id : null;
  }
  return out;
};

const tierOf = (lv) => Math.min(8, Math.max(0, Math.floor((lv - 1) / 12.5)));

for (const s of species) {
  const chain = chainOf(s.id);
  const merged = new Map(); // moveId -> level
  for (const sid of chain) {
    for (const pid of formsBySpecies.get(sid) || []) {
      for (const [mid, lv] of latestLearn.get(pid) || []) {
        if (!merged.has(mid) || lv < merged.get(mid)) merged.set(mid, lv);
      }
    }
  }
  if (!merged.size) continue;
  const list = [];
  for (const [mid, lv] of merged) {
    const ident = movesById.get(mid);
    if (!ident) continue;
    list.push([ident.replace(/-/g, '_'), tierOf(lv), lv]);
  }
  list.sort((a, b) => a[2] - b[2]);
  speciesLearn.set(s.id, list);
}

// 校验用的已知反例
const check = (dex, key) => {
  const l = speciesLearn.get(String(dex)) || [];
  return l.some((x) => x[0] === key);
};

const out = {};
for (const [sid, list] of speciesLearn) out[sid] = list.map(([k, t]) => [k, t]);
fs.writeFileSync(path.join(root, 'data/learnsets.json'), JSON.stringify(out));
const n = Object.values(out).reduce((a, b) => a + b.length, 0);
console.log(`species=${Object.keys(out).length} entries=${n} bytes=${fs.statSync(path.join(root, 'data/learnsets.json')).size}`);
console.log('squirtle(7) water_gun:', check(7, 'water_gun'), '| water_shuriken:', check(7, 'water_shuriken'));
console.log('froakie(656) water_shuriken:', check(656, 'water_shuriken'), '| water_gun:', check(656, 'water_gun'));
console.log('charmander(4) flamethrower:', check(4, 'flamethrower'), '| ember:', check(4, 'ember'));