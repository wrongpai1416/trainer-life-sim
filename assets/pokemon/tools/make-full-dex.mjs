// 生成「全图鉴浏览页」：1025 只全部可看（直接双击打开，走本地文件）
// 用法：node assets/pokemon/tools/make-full-dex.mjs
// 产物：assets/pokemon/full-dex.html
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const list = JSON.parse(readFileSync(join(root, 'data/species.json'), 'utf8'));
const types = JSON.parse(readFileSync(join(root, 'data/types.json'), 'utf8'));
const color = (t) => (types[t] && types[t].color) || '#888';
const zhType = (t) => (types[t] && types[t].name) || t;

const cards = list.map((s) => {
  const dex = String(s.dex ?? Number(s.id)).padStart(4, '0');
  const badges = (s.types || []).map((t) => `<span class="ty" style="--c:${color(t)}">${zhType(t)}</span>`).join('');
  return `<a class="mon" data-k="${dex} ${s.name} ${s.nameEn}" href="#" rel="noreferrer">
    <span class="no">#${dex}</span>
    <img loading="lazy" src="sprites/${dex}.png" alt="${s.name}" />
    <span class="nm">${s.name}</span>
    <span class="tys">${badges}</span>
  </a>`;
}).join('\n');

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>全国图鉴 1025 只 · 本地素材浏览</title>
<style>
  :root { --bg:#0b0f16; --panel:#131a24; --line:#26303f; --ink:#e8eef7; --ink2:#94a4b9; }
  *{box-sizing:border-box}
  body{margin:0;background:radial-gradient(1200px 500px at 50% -20%,#18202e,var(--bg));color:var(--ink);font:14px/1.5 "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif;padding:26px 16px 60px}
  header{max-width:1200px;margin:0 auto 16px}
  h1{margin:0 0 4px;font-size:20px}
  .sub{color:var(--ink2);margin:0}
  .bar{max-width:1200px;margin:14px auto 18px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}
  input{flex:1 1 240px;max-width:340px;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:#0f1620;color:var(--ink);font:inherit}
  input:focus{outline:none;border-color:#3d5878}
  .count{color:var(--ink2);font-size:12px}
  .grid{max-width:1200px;margin:0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px}
  .mon{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:inherit;text-decoration:none;transition:.15s}
  .mon:hover{border-color:#3d5878;transform:translateY(-2px)}
  .mon .no{font-size:10px;color:var(--ink2);letter-spacing:.06em}
  .mon img{width:76px;height:76px;object-fit:contain;image-rendering:auto}
  .mon .nm{font-size:12px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
  .tys{display:flex;gap:3px;flex-wrap:wrap;justify-content:center}
  .ty{font-size:9px;padding:1px 5px;border-radius:999px;background:color-mix(in srgb,var(--c) 26%,transparent);border:1px solid color-mix(in srgb,var(--c) 55%,transparent);color:#e8f0ff}
  .hidden{display:none}
</style></head><body>
<header>
  <h1>全国图鉴 · 1025 只</h1>
  <p class="sub">全部已下载到 <code>assets/pokemon/sprites/</code>。这是本地浏览页，只读取文件，不需要服务器。</p>
</header>
<div class="bar">
  <input id="q" placeholder="搜索名字 / 编号（例如 0025 或 皮卡丘）" />
  <span class="count" id="cnt"></span>
</div>
<div class="grid" id="grid">
${cards}
</div>
<script>
const q = document.getElementById('q');
const grid = document.getElementById('grid');
const cnt = document.getElementById('cnt');
const all = [...grid.querySelectorAll('.mon')];
function refresh() {
  const v = q.value.trim().toLowerCase();
  let n = 0;
  for (const el of all) {
    const hit = !v || el.dataset.k.toLowerCase().includes(v);
    el.classList.toggle('hidden', !hit);
    if (hit) n++;
  }
  cnt.textContent = '显示 ' + n + ' / ' + all.length;
}
q.addEventListener('input', refresh);
refresh();
</script>
</body></html>`;

writeFileSync(join(root, 'full-dex.html'), html);
console.log(`已生成 full-dex.html：${list.length} 只`);