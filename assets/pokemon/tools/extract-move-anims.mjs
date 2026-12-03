// 从 Showdown 客户端源码里抽出每个招式的动画定义（原样代码 + 用到的特效图）
// 用法：node assets/pokemon/tools/extract-move-anims.mjs
// 产物：assets/pokemon/data/move-anims.json（含每招 code 与 images）、data/move-anims.md（统计）
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cacheDir = join(here, 'cache');
const cacheFile = join(cacheDir, 'battle-animations-moves.ts');
const URL_SRC = 'https://play.pokemonshowdown.com/src/battle-animations-moves.ts';

mkdirSync(cacheDir, { recursive: true });
if (!existsSync(cacheFile)) {
  const t = await (await fetch(URL_SRC)).text();
  writeFileSync(cacheFile, t);
  console.log('已缓存源码', t.length, '字节');
}
const src = readFileSync(cacheFile, 'utf8');

function extractBlocks(text) {
  const blocks = [];
  const re = /\n\t([a-z0-9_]+): \{/g;
  let m;
  while ((m = re.exec(text))) {
    const key = m[1];
    const start = m.index + m[0].length - 1;
    let depth = 0;
    let i = start;
    let str = null;
    let esc = false;
    for (; i < text.length; i++) {
      const c = text[i];
      if (str) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === str) str = null;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') { str = c; continue; }
      if (c === '/' && text[i + 1] === '/') { while (i < text.length && text[i] !== '\n') i++; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { i++; break; } }
    }
    blocks.push({ key, code: text.slice(start, i) });
    re.lastIndex = i;
  }
  return blocks;
}

const blocks = extractBlocks(src);
const usedImages = new Map();
const moves = {};
for (const b of blocks) {
  const images = [...new Set([...b.code.matchAll(/showEffect\('([a-z0-9\-]+)'/g)].map((x) => x[1]))];
  for (const img of images) usedImages.set(img, (usedImages.get(img) || 0) + 1);
  moves[b.key] = { images, code: b.code };
}

const out = {
  $comment: '从 Pokémon Showdown 客户端 battle-animations-moves.ts 抽出的招式动画定义（原样 JS 片段，供移植参考）',
  source: URL_SRC,
  extractedAt: new Date().toISOString(),
  count: Object.keys(moves).length,
  imageUsage: Object.fromEntries([...usedImages.entries()].sort((a, b) => b[1] - a[1])),
  moves,
};
writeFileSync(join(root, 'data/move-anims.json'), JSON.stringify(out));

const md = [
  '# Showdown 招式动画定义摘录',
  '',
  `共 ${out.count} 个招式带有独立动画定义，源码来自 Pokémon Showdown 客户端（${URL_SRC}）。`,
  '',
  '| 招式 id | 用到的特效图 |',
  '| --- | --- |',
  ...Object.entries(moves).map(([k, v]) => `| ${k} | ${v.images.join(', ') || '—'} |`),
  '',
  '## 特效图使用次数（Top 30）',
  '',
  '| 图 | 被引用次数 |',
  '| --- | --- |',
  ...[...usedImages.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `| ${k}.png | ${v} |`),
];
writeFileSync(join(root, 'data/move-anims.md'), md.join('\n') + '\n');
console.log(`抽出 ${out.count} 个招式动画，用到 ${usedImages.size} 张特效图 → data/move-anims.json / .md`);