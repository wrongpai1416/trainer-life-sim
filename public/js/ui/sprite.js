// 精灵图片
// ─────────────────────────────────────────────
// 优先加载 public/sprites/编号.png（比如 001.png）。
// 找不到图片时，会自动画一个占位小怪物（按属性配色）。
// 想换图：只要把 PNG 放进 sprites 文件夹，文件名用编号就行，代码不用改。
// 精灵蛋的图片文件名是 egg.png。
// ─────────────────────────────────────────────
import { SPECIES } from '../data/species.js';
import { TYPES } from '../data/types.js';
import { stageOf } from '../core/monster.js';

const missing = new Set();
const cache = {};

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const f = (c) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  r = f(r);
  g = f(g);
  b = f(b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

function feature(type, c, dark, slot) {
  // slot: 'top' 头顶装饰 / 'side' 身体两侧
  const T = {
    fire: `<path d="M48 14 C40 24 42 30 46 32 C40 28 36 22 40 14 C34 20 34 32 44 36 L52 36 C62 32 62 20 56 14 C58 22 54 28 50 30 C54 26 54 20 48 14Z" fill="#ffb020" stroke="#e05a00" stroke-width="1.5"/>`,
    water: `<path d="M48 12 C44 22 40 28 40 32 L56 32 C56 28 52 22 48 12Z" fill="${shade(c, 0.35)}" stroke="${dark}" stroke-width="1.5"/>`,
    grass: `<path d="M48 34 C44 24 36 20 30 22 C34 30 40 34 48 34Z" fill="#5cc243" stroke="#2d7a1e" stroke-width="1.5"/><path d="M48 34 C52 22 60 18 66 20 C62 28 56 34 48 34Z" fill="#7bd65f" stroke="#2d7a1e" stroke-width="1.5"/><path d="M48 36 L48 24" stroke="#2d7a1e" stroke-width="2"/>`,
    electric: `<path d="M34 34 L28 16 L38 26 L36 18 L44 32Z" fill="#ffe14a" stroke="#b08a00" stroke-width="1.5"/><path d="M62 34 L68 16 L58 26 L60 18 L52 32Z" fill="#ffe14a" stroke="#b08a00" stroke-width="1.5"/>`,
    ice: `<path d="M40 34 L36 16 L44 30Z M48 32 L48 10 L54 30Z M56 34 L62 18 L58 32Z" fill="#c8f4ff" stroke="#3aa6c8" stroke-width="1.5"/>`,
    fighting: `<rect x="26" y="34" width="44" height="6" rx="2" fill="#e8402a" stroke="#8a1a0c" stroke-width="1"/><path d="M70 36 L80 32 L78 40Z" fill="#e8402a"/>`,
    poison: '',
    ground: `<path d="M36 34 L32 22 L42 30Z M60 34 L64 22 L54 30Z" fill="#c9a06a" stroke="#6b4a1e" stroke-width="1.5"/>`,
    flying: `<path d="M26 56 C10 46 8 34 14 30 C18 40 24 44 30 46Z" fill="${shade(c, 0.4)}" stroke="${dark}" stroke-width="1.5"/><path d="M70 56 C86 46 88 34 82 30 C78 40 72 44 66 46Z" fill="${shade(c, 0.4)}" stroke="${dark}" stroke-width="1.5"/>`,
    psychic: `<circle cx="48" cy="38" r="4.5" fill="#ff5fa2" stroke="#9a1d55" stroke-width="1.5"/><circle cx="47" cy="37" r="1.5" fill="#fff"/>`,
    bug: `<path d="M42 34 C38 24 34 18 30 16 M54 34 C58 24 62 18 66 16" stroke="${dark}" stroke-width="2" fill="none"/><circle cx="30" cy="16" r="3" fill="${c}" stroke="${dark}"/><circle cx="66" cy="16" r="3" fill="${c}" stroke="${dark}"/>`,
    rock: `<path d="M34 36 L38 20 L46 32 L50 16 L56 32 L62 22 L64 36Z" fill="#b9b08a" stroke="#6e6648" stroke-width="1.5"/>`,
    ghost: `<path d="M48 30 C46 22 50 16 56 14 C52 20 54 26 52 32Z" fill="${shade(c, 0.3)}" stroke="${dark}" stroke-width="1.2" opacity="0.9"/>`,
    dragon: `<path d="M38 34 C34 24 30 18 24 16 C30 22 32 28 34 36Z M58 34 C62 24 66 18 72 16 C66 22 64 28 62 36Z" fill="#f0e2b6" stroke="#8a7a40" stroke-width="1.5"/>`,
    dark: `<path d="M30 40 L28 18 L42 32Z M66 40 L68 18 L54 32Z" fill="${shade(c, -0.2)}" stroke="#1c1414" stroke-width="1.5"/>`,
    steel: `<circle cx="48" cy="30" r="5" fill="#d7e3ea" stroke="#4a6a78" stroke-width="1.5"/><path d="M45 30 L51 30 M48 27 L48 33" stroke="#4a6a78" stroke-width="1.5"/>`,
    fairy: `<path d="M48 34 L38 26 L38 38Z M48 34 L58 26 L58 38Z" fill="#ff9be0" stroke="#b0408a" stroke-width="1.5"/><circle cx="48" cy="34" r="3" fill="#ffd1f0" stroke="#b0408a"/>`,
    normal: `<ellipse cx="32" cy="34" rx="7" ry="10" fill="${c}" stroke="${dark}" stroke-width="1.5" transform="rotate(-20 32 34)"/><ellipse cx="64" cy="34" rx="7" ry="10" fill="${c}" stroke="${dark}" stroke-width="1.5" transform="rotate(20 64 34)"/>`,
  };
  if (slot === 'side') {
    if (type === 'flying' || type === 'dragon' || type === 'bug') return T.flying.replaceAll(shade(c, 0.4), type === 'bug' ? 'rgba(220,240,255,.85)' : shade(c, 0.4));
    if (type === 'poison') return '';
    return '';
  }
  return T[type] || '';
}

function body(shapeIdx, c, belly, dark, ghost) {
  const bottom = ghost
    ? 'C70 74 66 82 62 76 C58 82 54 76 48 82 C42 76 38 82 34 76 C30 82 26 74 26 70'
    : 'C72 78 62 84 48 84 C34 84 24 78 24 68';
  const shapes = [
    `M48 32 C66 32 74 46 74 60 ${ghost ? bottom : 'C74 76 62 84 48 84 C34 84 22 76 22 60'} C22 46 30 32 48 32Z`,
    `M48 28 C62 28 68 42 68 56 ${ghost ? bottom : 'C68 74 60 84 48 84 C36 84 28 74 28 56'} C28 42 34 28 48 28Z`,
    `M48 38 C68 38 78 48 78 62 ${ghost ? bottom : 'C78 76 66 84 48 84 C30 84 18 76 18 62'} C18 48 28 38 48 38Z`,
    `M48 30 C60 30 64 40 66 50 C72 58 74 66 72 72 ${ghost ? '' : 'C68 82 58 84 48 84 C38 84 28 82 24 72'} C22 66 24 58 30 50 C32 40 36 30 48 30Z`,
    `M50 30 C66 32 72 46 72 60 ${ghost ? bottom : 'C72 76 60 84 46 84 C32 84 24 74 24 62'} C24 46 34 28 50 30Z`,
  ];
  const d = shapes[shapeIdx % shapes.length];
  return `<path d="${d}" fill="${c}" stroke="#1D2342" stroke-width="2.8" stroke-linejoin="round" ${ghost ? 'opacity="0.94"' : ''}/>
    <ellipse cx="48" cy="66" rx="14" ry="11" fill="${belly}" opacity="0.85"/>`;
}

function faceSvg(stage, type, hsh) {
  const big = stage === 1 ? 1.25 : stage === 2 ? 1.1 : 1;
  const ex = 9 + (hsh % 3);
  const y = 50;
  const r = 5.2 * big;
  const angry = ['dark', 'fighting', 'dragon'].includes(type);
  const brow = angry ? `<path d="M${48 - ex - 5} ${y - 8} L${48 - ex + 4} ${y - 5} M${48 + ex + 5} ${y - 8} L${48 + ex - 4} ${y - 5}" stroke="#222" stroke-width="2"/>` : '';
  const eye = (cx) => `<ellipse cx="${cx}" cy="${y}" rx="${r * 0.85}" ry="${r}" fill="#fff" stroke="#222" stroke-width="1.5"/><circle cx="${cx + 0.8}" cy="${y + 0.8}" r="${r * 0.55}" fill="#222"/><circle cx="${cx + 2}" cy="${y - 1.2}" r="${r * 0.22}" fill="#fff"/>`;
  const mouth = (hsh >> 3) % 3 === 0 ? `<path d="M44 ${y + 9} Q48 ${y + 13} 52 ${y + 9}" stroke="#222" stroke-width="1.8" fill="none"/>` : (hsh >> 3) % 3 === 1 ? `<path d="M45 ${y + 9} Q48 ${y + 12} 51 ${y + 9} Q48 ${y + 15} 45 ${y + 9}Z" fill="#c2364a" stroke="#222" stroke-width="1.2"/>` : `<path d="M46 ${y + 10} L48 ${y + 8} L50 ${y + 10}" stroke="#222" stroke-width="1.8" fill="none"/>`;
  const cheek = ['fairy', 'normal', 'electric', 'grass'].includes(type) ? `<ellipse cx="${48 - ex - 4}" cy="${y + 8}" rx="3.5" ry="2.2" fill="#ff8aa0" opacity=".7"/><ellipse cx="${48 + ex + 4}" cy="${y + 8}" rx="3.5" ry="2.2" fill="#ff8aa0" opacity=".7"/>` : '';
  return `${eye(48 - ex)}${eye(48 + ex)}${brow}${mouth}${cheek}`;
}

function spots(c, hsh) {
  const pts = [[36, 62], [60, 58], [54, 74], [40, 76]];
  return pts.slice(0, 2 + (hsh % 3)).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${shade(c, -0.25)}" opacity=".8"/>`).join('');
}

// 各部件在 96×96 画布上占的范围 [左, 上, 右, 下]。
// 画完以后按这些范围把画面裁到刚好装下这只精灵，让占位图填满格子。
const BODY_BOX = [[22, 32, 74, 84], [28, 28, 68, 84], [18, 38, 78, 84], [22, 30, 74, 84], [24, 28, 72, 84]];
const TOP_BOX = {
  fire: [34, 14, 62, 36], water: [40, 12, 56, 32], grass: [30, 18, 66, 36], electric: [28, 16, 68, 34],
  ice: [36, 10, 62, 34], fighting: [26, 32, 80, 40], ground: [32, 22, 64, 34], flying: [8, 30, 88, 56],
  psychic: [43, 33, 53, 43], bug: [27, 13, 69, 34], rock: [34, 16, 64, 36], ghost: [46, 14, 56, 32],
  dragon: [24, 16, 72, 36], dark: [28, 18, 68, 40], steel: [43, 25, 53, 35], fairy: [38, 26, 58, 38], normal: [24, 24, 72, 44],
};
const WING_BOX = [8, 30, 88, 56];
const FEET_BOX = [31, 80, 65, 88];
const SHADOW_BOX = [26, 84, 70, 92];
const AURA_BOX = [6, 12, 90, 96];

/** 把几个范围合起来，算出一个正方形的 viewBox（四周留 margin） */
function fitView(boxes, margin = 5) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const b of boxes) {
    if (!b) continue;
    x0 = Math.min(x0, b[0]);
    y0 = Math.min(y0, b[1]);
    x1 = Math.max(x1, b[2]);
    y1 = Math.max(y1, b[3]);
  }
  const side = Math.max(x1 - x0, y1 - y0) + margin * 2;
  const f = (v) => +v.toFixed(1);
  return `${f((x0 + x1 - side) / 2)} ${f((y0 + y1 - side) / 2)} ${f(side)} ${f(side)}`;
}
const lift = (b, dy) => b && [b[0], b[1] + dy, b[2], b[3] + dy];

export function placeholderSvg(sp) {
  const s = SPECIES[sp];
  if (!s) return eggSvg();
  const h = hash(sp);
  const t1 = s.types[0];
  const t2 = s.types[1];
  const c = TYPES[t1].color;
  const belly = t2 ? shade(TYPES[t2].color, 0.45) : shade(c, 0.55);
  const dark = shade(c, -0.45);
  const stage = s.legendary ? 3 : stageOf(sp);
  const final = !s.evo;
  const ghost = t1 === 'ghost' || t2 === 'ghost';
  const dy = ghost ? -4 : 0;
  const aura = s.legendary ? `<circle cx="48" cy="54" r="40" fill="none" stroke="${shade(c, 0.3)}" stroke-width="3" stroke-dasharray="4 6" opacity=".8"/>` : '';
  const sideF = feature(t2 === 'flying' || t2 === 'bug' ? t2 : t1 === 'flying' || t1 === 'bug' ? t1 : t1 === 'dragon' && final ? 'dragon' : '', c, dark, 'side');
  const topKey = [t1, t2 || 'normal'].find((t) => feature(t, c, dark, 'top'));
  const topF = topKey ? feature(topKey, c, dark, 'top') : '';
  const sp2 = t1 === 'poison' || t2 === 'poison' ? spots(c, h) : '';
  const feet = ghost ? '' : `<ellipse cx="38" cy="84" rx="7" ry="4" fill="${dark}" stroke="#1D2342" stroke-width="2"/><ellipse cx="58" cy="84" rx="7" ry="4" fill="${dark}" stroke="#1D2342" stroke-width="2"/>`;
  const view = fitView([
    lift(BODY_BOX[h % 5], dy),
    ghost ? null : FEET_BOX,
    lift(topKey && TOP_BOX[topKey], dy),
    lift(sideF && WING_BOX, dy),
    SHADOW_BOX,
    s.legendary ? AURA_BOX : null,
  ]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}">${aura}<ellipse cx="48" cy="88" rx="22" ry="4" fill="#000" opacity=".12"/><g${ghost ? ' transform="translate(0 -4)"' : ''}>${sideF}${feet}${body(h % 5, c, belly, dark, ghost)}${sp2}${topF}${faceSvg(stage, t1, h)}</g></svg>`;
  return svg;
}

function eggSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 13 84 84"><ellipse cx="48" cy="88" rx="18" ry="4" fill="#000" opacity=".12"/><path d="M48 18 C64 18 72 44 72 60 C72 76 62 86 48 86 C34 86 24 76 24 60 C24 44 32 18 48 18Z" fill="#fff8e7" stroke="#b8a77a" stroke-width="2.2"/><circle cx="40" cy="48" r="5" fill="#9bd27a"/><circle cx="58" cy="62" r="7" fill="#9bd27a"/><circle cx="44" cy="72" r="4" fill="#9bd27a"/><circle cx="56" cy="38" r="3.5" fill="#9bd27a"/></svg>`;
}

export function placeholderUrl(sp) {
  if (cache[sp]) return cache[sp];
  const svg = sp === 'egg' ? eggSvg() : placeholderSvg(sp);
  cache[sp] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return cache[sp];
}

export function spriteSrc(sp) {
  return missing.has(sp) ? placeholderUrl(sp) : `sprites/${sp}.png`;
}

/** 生成 <img>。opts: { shiny, back, cls, egg } */
export function spriteImg(sp, opts = {}) {
  const id = opts.egg ? 'egg' : sp;
  const name = opts.egg ? '蛋' : SPECIES[sp] ? SPECIES[sp].name : '';
  const cls = ['sprite', opts.cls || '', opts.shiny && !opts.egg ? 'shiny' : '', opts.back ? 'back' : ''].join(' ');
  // loading="lazy"：屏幕外的图（比如图鉴下面几百只）滚动到附近才下载
  return `<img class="${cls}" data-sp="${id}" src="${spriteSrc(id)}" alt="${name}" title="${name}" loading="lazy" decoding="async" draggable="false">`;
}

/** 有没有自定义图片（图鉴里用来提示「占位图」） */
export function hasCustomSprite(sp) {
  return !missing.has(sp);
}

// 图片加载失败时先重试一次，还失败才换成占位图。
// 为什么要重试：弱网、切后台、滚动时懒加载被中断、或者浏览器缓存了一次 404，
// 都可能让图片「假失败」；直接标成 missing 的话，这张图本次会话里就永远是占位图了。
if (typeof document !== 'undefined') {
  document.addEventListener(
    'error',
    (e) => {
      const t = e.target;
      if (!(t && t.tagName === 'IMG' && t.dataset && t.dataset.sp && !t.dataset.ph)) return;
      const sp = t.dataset.sp;
      if (!t.dataset.retry) {
        t.dataset.retry = '1';
        setTimeout(() => {
          if (!t.isConnected) return;
          t.src = `sprites/${sp}.png?retry=${Date.now()}`;
        }, 700);
        return;
      }
      missing.add(sp);
      t.dataset.ph = '1';
      t.classList.add('placeholder');
      t.src = placeholderUrl(sp);
    },
    true,
  );
}
