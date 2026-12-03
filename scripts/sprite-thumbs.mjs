// 生成宝可梦图片的小尺寸 WebP + 图片清单。换了 / 加了 public/sprites/ 里的 PNG 以后运行：npm run sprites
// ─────────────────────────────────────────────
// 原图是 512×512 的 PNG，平均 130 KB 左右，网不好的时候很容易加载失败。
// 这个脚本从每张 PNG 生成两个小文件：
//   public/sprites/s/编号.webp   192×192，平均 9 KB 左右（队伍栏、图鉴格子、队伍页）
//   public/sprites/m/编号.webp   384×384，平均 20 KB 左右（对战、图鉴详情）
// 并写出 public/js/data/sprite-manifest.js：哪些编号有图、每张图的内容指纹（换图后浏览器会重新下载）。
// 只处理变化过的文件；加 --force 全部重新生成。原来的 PNG 保留不动。
// ─────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'public/sprites');
const OUT = { s: { dir: path.join(SRC, 's'), px: 192, q: 82 }, m: { dir: path.join(SRC, 'm'), px: 384, q: 80 } };
const MANIFEST = path.join(ROOT, 'public/js/data/sprite-manifest.js');
const force = process.argv.includes('--force');

for (const o of Object.values(OUT)) fs.mkdirSync(o.dir, { recursive: true });

// 旧清单里记着每张图的指纹，用来判断哪些图变了
let old = {};
try {
  const txt = fs.readFileSync(MANIFEST, 'utf8');
  const m = txt.match(/SPRITES = (\{[\s\S]*?\});/);
  if (m) old = JSON.parse(m[1]);
} catch {
  old = {};
}

const pngs = fs
  .readdirSync(SRC)
  .filter((f) => /^\d+\.png$/i.test(f))
  .sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

const out = {};
const todo = [];
for (const f of pngs) {
  const id = f.replace(/\.png$/i, '');
  const buf = fs.readFileSync(path.join(SRC, f));
  const hash = crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);
  out[id] = hash;
  const missingThumb = Object.values(OUT).some((o) => !fs.existsSync(path.join(o.dir, `${id}.webp`)));
  if (force || missingThumb || old[id] !== hash) todo.push({ id, buf });
}

let done = 0;
let bytes = { s: 0, m: 0 };
async function work(job) {
  for (const [k, o] of Object.entries(OUT)) {
    const webp = await sharp(job.buf)
      .resize(o.px, o.px, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: o.q, alphaQuality: 90, effort: 5 })
      .toBuffer();
    fs.writeFileSync(path.join(o.dir, `${job.id}.webp`), webp);
    bytes[k] += webp.length;
  }
  done++;
  if (done % 100 === 0) console.log(`  ${done} / ${todo.length}`);
}

// 8 张一起处理
for (let i = 0; i < todo.length; i += 8) await Promise.all(todo.slice(i, i + 8).map(work));

// 删掉原图已经不存在的小图
let removed = 0;
for (const o of Object.values(OUT)) {
  for (const f of fs.readdirSync(o.dir)) {
    const id = f.replace(/\.webp$/i, '');
    if (!out[id]) {
      fs.unlinkSync(path.join(o.dir, f));
      removed++;
    }
  }
}

const body = `// 自动生成，不要手改。生成方式：npm run sprites（scripts/sprite-thumbs.mjs）
// 有图片的宝可梦编号 → 图片内容指纹（换了图，指纹会变，浏览器就会重新下载）
export const SPRITES = ${JSON.stringify(out)};
`;
fs.writeFileSync(MANIFEST, body);

const kb = (n) => (n / 1024).toFixed(1);
console.log(
  `图片 ${pngs.length} 张，本次生成 ${todo.length} 张${todo.length ? `（平均 s ${kb(bytes.s / todo.length)} KB，m ${kb(bytes.m / todo.length)} KB）` : ''}，删除多余小图 ${removed} 个`,
);
console.log(`已写入 ${path.relative(ROOT, MANIFEST)}`);
