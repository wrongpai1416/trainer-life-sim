// 按 data/dex-map.json 把全国图鉴立绘复制成项目的精灵编号
// 用法：node assets/pokemon/tools/apply-sprites.mjs [--dry]
// 产物：public/sprites/001.png … 123.png（不会动 public/sprites/README.md 和 egg.png）
import { readFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..', '..');
const src = join(here, '..', 'sprites');
const out = join(root, 'public', 'sprites');
const dry = process.argv.includes('--dry');

const map = JSON.parse(readFileSync(join(here, '..', 'data', 'dex-map.json'), 'utf8')).map;
mkdirSync(out, { recursive: true });

let done = 0;
const missing = [];
for (const row of map) {
  const from = join(src, `${row.pick.dex}.png`);
  if (!existsSync(from)) { missing.push(row.localId); continue; }
  if (!dry) copyFileSync(from, join(out, `${row.localId}.png`));
  done++;
}
console.log(`${dry ? '[试运行] ' : ''}复制 ${done}/${map.length} 张 → public/sprites/`);
if (missing.length) console.log(`缺图 ${missing.length} 个编号：${missing.join(',')}`);
console.log('想换某只：改 data/dex-map.json 的 pick.dex 后重跑本脚本即可。');