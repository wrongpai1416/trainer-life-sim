// 生成招式特效演示页（真实 Showdown 特效图 + 简化的运动轨迹）
// 用法：node assets/pokemon/tools/make-moves-demo.mjs
// 产物：assets/pokemon/fx/moves-demo.html（双击或 file:// 打开即可）
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const manifest = JSON.parse(readFileSync(join(root, 'data/fx-manifest.json'), 'utf8'));
const have = new Set(manifest.files.filter((f) => !f.failed).map((f) => f.name));
const anims = JSON.parse(readFileSync(join(root, 'data/move-anims.json'), 'utf8')).moves;
const moves = JSON.parse(readFileSync(join(root, 'data/moves.json'), 'utf8'));
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const byKey = new Map(moves.map((m) => [norm(m.key || m.nameEn), m]));

const PRIORITY = [
  'flamethrower', 'thunderbolt', 'surf', 'icebeam', 'earthquake', 'psychic',
  'shadowball', 'energyball', 'moonblast', 'petalblizzard', 'rockslide', 'firepunch',
  'swordsdance', 'slash', 'hyperbeam', 'electroball', 'mistball', 'nightshade',
  'dragonpulse', 'flashcannon', 'bravebird', 'aquatail', 'ironhead', 'psychoshift',
];

const cards = [];
for (const id of PRIORITY) {
  const anim = anims[id];
  const mv = byKey.get(norm(id));
  if (!anim || !mv) continue;
  const imgs = anim.images.filter((n) => have.has(n + '.png'));
  if (!imgs.length) continue;
  cards.push({ id, name: mv.name, en: mv.nameEn || id, type: mv.type, images: imgs });
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 素材总览：只列 effect 类
const effects = manifest.files.filter((f) => !f.failed && f.category === 'effect');
const gallery = effects.map((f) => `<figure class="asset"><img src="showdown/${esc(f.name)}" alt="${esc(f.name)}" loading="lazy"><figcaption>${esc(f.name)}</figcaption></figure>`).join('\n');

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>真实招式特效演示 · Showdown 素材</title>
<style>
  :root { --bg:#0b0f16; --panel:#141a24; --line:#26303f; --ink:#e8eef7; --ink2:#93a3b8; }
  * { box-sizing: border-box; }
  body { margin:0; background: radial-gradient(1200px 600px at 50% -10%, #17202e, var(--bg)); color:var(--ink); font:14px/1.6 "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif; padding:28px 18px 60px; }
  h1 { margin:0 0 4px; font-size:21px; }
  .sub { color:var(--ink2); margin:0 0 18px; }
  .wrap { max-width: 1040px; margin:0 auto; }
  .stage { position:relative; height:320px; border:1px solid var(--line); border-radius:18px; background: radial-gradient(60% 80% at 50% 100%, #1a2333, #0e131c 70%); overflow:hidden; margin-bottom:16px; }
  .ground { position:absolute; left:0; right:0; bottom:0; height:70px; background: linear-gradient(180deg, transparent, rgba(90,120,170,.18)); }
  .fighter { position:absolute; bottom:52px; width:150px; height:150px; filter: drop-shadow(0 10px 18px rgba(0,0,0,.55)); }
  .fighter img { width:100%; height:100%; object-fit:contain; image-rendering:auto; }
  .fighter.me { left:6%; }
  .fighter.foe { right:6%; transform: scaleX(-1); }
  .tag { position:absolute; bottom:22px; font-size:11px; color:var(--ink2); letter-spacing:.08em; }
  .tag.me { left:6%; }
  .tag.foe { right:6%; }
  .callout { position:absolute; top:14px; left:50%; transform:translateX(-50%); font-size:13px; color:#cfe0ff; opacity:.9; }
  .fx { position:absolute; pointer-events:none; transform-origin:50% 50%; will-change: transform, opacity; }
  .moves { display:grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap:10px; margin-bottom:24px; }
  button.mv { display:flex; align-items:center; gap:10px; text-align:left; padding:9px 11px; border-radius:12px; border:1px solid var(--line); background:var(--panel); color:var(--ink); font:inherit; cursor:pointer; }
  button.mv:hover { border-color:#3d4d66; background:#18202c; }
  button.mv img { width:26px; height:26px; object-fit:contain; }
  button.mv .nm { font-weight:700; }
  button.mv .en { font-size:11px; color:var(--ink2); letter-spacing:.04em; }
  button.mv .ty { margin-left:auto; font-size:10px; padding:2px 6px; border-radius:999px; border:1px solid var(--line); color:var(--ink2); }
  h2 { font-size:15px; margin:26px 0 10px; color:#cfe0ff; letter-spacing:.06em; }
  .assets { display:grid; grid-template-columns: repeat(auto-fill, minmax(92px,1fr)); gap:8px; }
  figure.asset { margin:0; border:1px solid var(--line); border-radius:10px; background:#101620; padding:8px; text-align:center; }
  figure.asset img { width:100%; height:62px; object-fit:contain; }
  figure.asset figcaption { font-size:10px; color:var(--ink2); margin-top:4px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  details { margin-top:18px; color:var(--ink2); }
  code { color:#a8c4ff; }
  .hint { color:var(--ink2); font-size:12px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>真实招式特效 · ${cards.length} 个招式</h1>
  <p class="sub">素材来自 Pokémon Showdown 客户端（官方对战模拟器用的那套 png），点招式名播放。演示用的是简化轨迹，原版逐帧路径在 <code>data/move-anims.json</code> 里。</p>

  <div class="stage" id="stage">
    <div class="callout" id="callout">点下面任意招式</div>
    <div class="ground"></div>
    <div class="fighter me"><img src="../sprites/0006.png" alt="me" /></div>
    <div class="fighter foe"><img src="../sprites/0009.png" alt="foe" /></div>
    <div class="tag me">我方</div>
    <div class="tag foe">对手</div>
  </div>

  <div class="moves" id="moves"></div>

  <h2>素材总览（${effects.length} 张，全部已下载）</h2>
  <div class="assets">${gallery}</div>

  <details>
    <summary>怎么接进游戏</summary>
    <p class="hint">每张特效图就是普通 png，按 <code>data/move-anims.json</code> 里记录的坐标/缩放/时长做关键帧即可。游戏里命中时用 WAAPI（element.animate）播放，不需要额外依赖。</p>
  </details>
</div>

<script>
const CARDS = ${JSON.stringify(cards)};
const stage = document.getElementById('stage');
const callout = document.getElementById('callout');
const movesEl = document.getElementById('moves');

const meRect = () => document.querySelector('.fighter.me').getBoundingClientRect();
const foeRect = () => document.querySelector('.fighter.foe').getBoundingClientRect();

function spawn(src, opts) {
  const img = document.createElement('img');
  img.src = 'showdown/' + src + '.png';
  img.className = 'fx';
  Object.assign(img.style, opts.css || {});
  stage.appendChild(img);
  return img;
}

function play(card) {
  callout.textContent = card.name + ' · ' + card.images.join(' + ');
  const a = meRect();
  const b = foeRect();
  const s = stage.getBoundingClientRect();
  const ax = a.left - s.left + a.width / 2;
  const ay = a.top - s.top + a.height / 2;
  const bx = b.left - s.left + b.width / 2;
  const by = b.top - s.top + b.height / 2;

  card.images.forEach((img, i) => {
    const el = spawn(img, { css: { width: '110px', height: '110px', left: '0px', top: '0px', opacity: '0' } });
    const jitter = (Math.random() - 0.5) * 30;
    const anim = el.animate([
      { transform: 'translate(' + (ax - 55) + 'px,' + (ay - 55) + 'px) scale(.35) rotate(0deg)', opacity: 0 },
      { transform: 'translate(' + (ax + (bx - ax) * 0.35 - 55 + jitter) + 'px,' + (ay + (by - ay) * 0.35 - 55 + 30) + 'px) scale(.8) rotate(90deg)', opacity: 1, offset: 0.35 },
      { transform: 'translate(' + (bx - 55) + 'px,' + (by - 55) + 'px) scale(1.15) rotate(180deg)', opacity: 1, offset: 0.72 },
      { transform: 'translate(' + (bx - 55) + 'px,' + (by - 55) + 'px) scale(1.45) rotate(240deg)', opacity: 0 },
    ], { duration: 620 + i * 90, delay: i * 80, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
    anim.onfinish = () => el.remove();
  });

  const foe = document.querySelector('.fighter.foe');
  foe.animate([
    { transform: 'scaleX(-1) translateX(0)' },
    { transform: 'scaleX(-1) translateX(-12%) rotate(-3deg)' },
    { transform: 'scaleX(-1) translateX(0)' },
  ], { duration: 380, delay: 480, easing: 'ease-out' });

  stage.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.25)' }, { filter: 'brightness(1)' }], { duration: 200, delay: 500 });
}

for (const card of CARDS) {
  const btn = document.createElement('button');
  btn.className = 'mv';
  btn.innerHTML = '<img src="showdown/' + card.images[0] + '.png" alt=""><span><span class="nm">' + card.name + '</span><br><span class="en">' + card.en + '</span></span><span class="ty">' + card.type + '</span>';
  btn.addEventListener('click', () => play(card));
  movesEl.appendChild(btn);
}
</script>
</body>
</html>`;

writeFileSync(join(root, 'fx/moves-demo.html'), html);
console.log(`已生成 fx/moves-demo.html：${cards.length} 个招式，${effects.length} 张特效图`);
if (!existsSync(join(root, 'fx/showdown'))) console.log('提示：先跑 fetch-fx.mjs 下载素材');