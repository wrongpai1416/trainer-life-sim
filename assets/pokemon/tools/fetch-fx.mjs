// 下载 Pokémon Showdown 的招式特效素材（官方客户端用的那套 png）
// 来源：https://play.pokemonshowdown.com/fx/ （目录列表公开）
// 用法：node assets/pokemon/tools/fetch-fx.mjs
// 产物：assets/pokemon/fx/showdown/*.png + data/fx-manifest.json
import { mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const outDir = join(root, 'fx/showdown');
mkdirSync(outDir, { recursive: true });

const BASE = 'https://play.pokemonshowdown.com/fx/';
const MIRROR = 'https://gcore.jsdelivr.net/gh/smogon/pokemon-showdown-client@master/play.pokemonshowdown.com/fx/';

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47];
const JPG_MAGIC = [0xff, 0xd8, 0xff];

function isPng(buf) {
  const isPngMagic = buf.length > 90 && PNG_MAGIC.every((b, i) => buf[i] === b);
  const isJpgMagic = buf.length > 200 && JPG_MAGIC.every((b, i) => buf[i] === b);
  return isPngMagic || isJpgMagic;
}

async function grab(url, tries = 5) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (local asset mirror)' } });
      if (r.status === 200) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (isPng(buf)) return buf;
      }
    } catch {}
    await new Promise((res) => setTimeout(res, 400 * (i + 1)));
  }
  return null;
}

const html = await (await fetch(BASE)).text();
const names = [...new Set([...html.matchAll(/href="([^"]+\.(?:png|gif|jpg|webp))"/gi)].map((m) => decodeURIComponent(m[1].replace(/^\.\//, ''))))].sort();

const manifest = [];
let ok = 0;
let fail = 0;

async function worker(queue) {
  while (queue.length) {
    const name = queue.shift();
    const dest = join(outDir, name);
    if (existsSync(dest) && statSync(dest).size > 90) {
      manifest.push({ name, bytes: statSync(dest).size, url: BASE + name, cached: true });
      ok++;
      continue;
    }
    let buf = await grab(BASE + encodeURIComponent(name));
    if (!buf) buf = await grab(MIRROR + encodeURIComponent(name));
    if (buf) {
      writeFileSync(dest, buf);
      manifest.push({ name, bytes: buf.length, url: BASE + name });
      ok++;
    } else {
      manifest.push({ name, bytes: 0, url: BASE + name, failed: true });
      fail++;
    }
    if ((ok + fail) % 25 === 0) console.log(`${ok + fail}/${names.length}  ok=${ok} fail=${fail}`);
  }
}

const queue = [...names];
await Promise.all(Array.from({ length: 6 }, () => worker(queue)));

const cat = (n) => (/^(bg|client-|mafia-|hangman)/.test(n) ? 'ui' : /^weather-/.test(n) ? 'weather' : n === 'pokeball.png' ? 'item' : 'effect');
manifest.sort((a, b) => a.name.localeCompare(b.name));
writeFileSync(join(root, 'data/fx-manifest.json'), JSON.stringify({
  $comment: '来自 Pokémon Showdown 客户端的招式特效素材清单',
  source: BASE,
  count: manifest.length,
  failed: manifest.filter((m) => m.failed).map((m) => m.name),
  files: manifest.map((m) => ({ ...m, category: cat(m.name) })),
}, null, 2));

console.log(`完成：${ok} 个，失败 ${fail} 个，目录 ${outDir}`);
if (fail) console.log('失败清单见 data/fx-manifest.json 的 failed 字段');