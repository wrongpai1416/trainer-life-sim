// 下载全国图鉴 0001~1025 的精灵图（PokeAPI/sprites 的 Home 模型，512×512 透明 PNG）
// 用法：node assets/pokemon/tools/fetch-sprites.mjs [--all|--missing]
// 可重复运行：已经下载好的文件会自动跳过，中断后接着下。
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = join(ROOT, 'sprites');
const ITEM_OUT = join(ROOT, 'items');

const MAX_DEX = 1025;
const CONCURRENCY = 6;
const RETRIES = 5;

// 两个镜像轮流用：jsDelivr 的 gcore 节点在大陆一般能通，gh-proxy 作为兜底
const MIRRORS = [
  (id) => `https://gcore.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon/other/home/${id}.png`,
  (id) => `https://gh-proxy.com/https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home/${id}.png`,
];

// 顺便把精灵球/伤药这些道具图也抓了（游戏里的「灵球」可以直接换成这些）
const ITEMS = [
  'poke-ball', 'great-ball', 'ultra-ball', 'master-ball', 'premier-ball', 'repeat-ball', 'timer-ball', 'net-ball',
  'dive-ball', 'luxury-ball', 'heal-ball', 'quick-ball', 'dusk-ball', 'dream-ball', 'beast-ball',
  'potion', 'super-potion', 'hyper-potion', 'max-potion', 'full-restore', 'revive', 'max-revive',
  'antidote', 'paralyze-heal', 'burn-heal', 'ice-heal', 'awakening', 'full-heal', 'ether', 'max-ether', 'elixir', 'max-elixir',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function exists(p, min = 1024) {
  try {
    const s = await stat(p);
    return s.size > min;
  } catch {
    return false;
  }
}

const isPng = (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;

async function download(url, out, min = 1024) {
  const res = await fetch(url, { signal: AbortSignal.timeout(45000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  // 道具图标本来就是 200~300B 的小图，所以尺寸下限按下载类型给
  if (buf.length < min) throw new Error(`文件太小 ${buf.length}B`);
  if (!isPng(buf)) throw new Error(`不是 PNG（${buf.slice(0, 4).toString('hex')}）`);
  await writeFile(out, buf);
  return buf.length;
}

async function grab(urls, out, min = 1024) {
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    const url = urls[attempt % urls.length];
    try {
      return await download(url, out, min);
    } catch (e) {
      if (attempt === RETRIES - 1) throw e;
      await sleep(400 * (attempt + 1) + Math.random() * 400);
    }
  }
}

async function pool(list, worker) {
  let i = 0;
  const out = [];
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (i < list.length) {
        const idx = i++;
        out[idx] = await worker(list[idx]);
      }
    }),
  );
  return out;
}

async function main() {
  await mkdir(OUT, { recursive: true });
  await mkdir(ITEM_OUT, { recursive: true });

  const jobs = [];
  for (let id = 1; id <= MAX_DEX; id++) jobs.push({ kind: 'mon', id, file: join(OUT, String(id).padStart(4, '0') + '.png') });
  for (const name of ITEMS) jobs.push({ kind: 'item', name, file: join(ITEM_OUT, name + '.png') });

  const todo = [];
  for (const j of jobs) if (!(await exists(j.file, j.kind === 'item' ? 90 : 1024))) todo.push(j);
  console.log(`总数 ${jobs.length}，已存在 ${jobs.length - todo.length}，本次要下 ${todo.length}`);

  let done = 0;
  let bytes = 0;
  const failed = [];

  await pool(todo, async (j) => {
    const urls =
      j.kind === 'mon'
        ? MIRRORS.map((m) => m(j.id))
        : [
            `https://gcore.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/items/${j.name}.png`,
            `https://play.pokemonshowdown.com/sprites/itemicons/${j.name}.png`,
            `https://gh-proxy.com/https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${j.name}.png`,
          ];
    try {
      const n = await grab(urls, j.file, j.kind === 'item' ? 90 : 1024);
      bytes += n;
      done++;
      if (done % 25 === 0) console.log(`进度 ${done}/${todo.length}  ${(bytes / 1048576).toFixed(1)}MB`);
    } catch (e) {
      failed.push({ ...j, file: undefined, error: String(e.message || e) });
      console.log(`失败 ${j.kind} ${j.id || j.name}：${e.message || e}`);
    }
  });

  await writeFile(
    join(HERE, 'sprite-manifest.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), total: jobs.length, downloaded: done, failed }, null, 2),
  );
  console.log(`完成：新增 ${done}，失败 ${failed.length}`);
  if (failed.length) console.log('失败清单见 assets/pokemon/tools/sprite-manifest.json，重跑本脚本即可补下。');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});