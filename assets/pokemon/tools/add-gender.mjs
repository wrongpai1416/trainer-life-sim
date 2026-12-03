// 给 assets/pokemon/data/species.json 补上性别比例（genderRate）：
// -1 = 无性别；0 = 只有雄性；8 = 只有雌性；1/2/4/6 = 雌性占 1/8 ~ 6/8。
// 数据来自 PokeAPI 的 pokemon_species.csv。之后重新生成 species.js 时会带上这个字段。
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const csvPath = join(ROOT, 'tools/csv/pokemon_species.csv');
const jsonPath = join(ROOT, 'data/species.json');

const text = (await readFile(csvPath, 'utf8')).replace(/^\uFEFF/, '');
const lines = text.split('\n').filter(Boolean);
const head = lines.shift().split(',');
const iId = head.indexOf('id');
const iRate = head.indexOf('gender_rate');
if (iId < 0 || iRate < 0) throw new Error('pokemon_species.csv 里找不到 id / gender_rate 列');

const rates = new Map();
for (const line of lines) {
  const cells = line.split(',');
  const id = Number(cells[iId]);
  const raw = cells[iRate];
  rates.set(id, raw === '' ? -1 : Number(raw));
}

const species = JSON.parse(await readFile(jsonPath, 'utf8'));
let missing = 0;
for (const s of species) {
  const rate = rates.get(s.dex);
  if (rate === undefined) missing++;
  s.genderRate = rate ?? -1;
}
await writeFile(jsonPath, JSON.stringify(species), 'utf8');
const dist = {};
for (const s of species) dist[s.genderRate] = (dist[s.genderRate] || 0) + 1;
console.log(`已写入 ${species.length} 只，缺数据 ${missing} 只；性别比例分布：`, dist);