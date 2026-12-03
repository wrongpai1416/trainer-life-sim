// 宝可梦图片
// ─────────────────────────────────────────────
// 原图放在 public/sprites/编号.png（比如 025.png）。换图、加图以后运行 npm run sprites，
// 会生成两个小尺寸的 WebP 和图片清单（data/sprite-manifest.js），游戏实际加载的是小图：
//   sprites/s/编号.webp   192×192，约 8 KB   队伍栏、图鉴格子、队伍页
//   sprites/m/编号.webp   384×384，约 16 KB  对战、图鉴详情
// 浏览器不支持 WebP 时（很老的手机），自动改用原图 PNG。
//
// 网不好的时候：
//   1. 加载中，格子里先显示一个淡淡的精灵球（0.25 秒后才出现，已经缓存的图不会闪）。
//   2. 加载失败会自动重试：1 秒、3 秒、8 秒、20 秒后各一次。
//   3. 还不行就显示「点一下重试」的精灵球；之后每 15 秒、网络恢复、切回这个页面时都会再试一次。
// 不会再用假的占位小怪物顶替，也不会因为一次失败就整局都不再加载这张图。
// ─────────────────────────────────────────────
import { SPECIES } from '../data/species.js';
import { SPRITES } from '../data/sprite-manifest.js';

const EGG_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 13 84 84"><ellipse cx="48" cy="88" rx="18" ry="4" fill="#000" opacity=".12"/><path d="M48 18 C64 18 72 44 72 60 C72 76 62 86 48 86 C34 86 24 76 24 60 C24 44 32 18 48 18Z" fill="#fff8e7" stroke="#b8a77a" stroke-width="2.2"/><circle cx="40" cy="48" r="5" fill="#9bd27a"/><circle cx="58" cy="62" r="7" fill="#9bd27a"/><circle cx="44" cy="72" r="4" fill="#9bd27a"/><circle cx="56" cy="38" r="3.5" fill="#9bd27a"/></svg>';
const EGG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(EGG_SVG);
// 1×1 透明图：失败以后换成它，免得浏览器显示破图标和文字
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const RETRY_MS = [1000, 3000, 8000, 20000];
const SLOW_RETRY_MS = 15000;

// ── 格式：默认用 WebP，检测到浏览器不支持就换回 PNG ──
let useWebp = true;
let formatKnown = false;
if (typeof Image !== 'undefined') {
  const probe = new Image();
  probe.onload = () => {
    formatKnown = true;
    if (!(probe.width > 0)) switchToPng();
  };
  probe.onerror = () => {
    formatKnown = true;
    switchToPng();
  };
  // 带透明通道的 1×1 有损 WebP（和生成的小图同一种编码）
  probe.src = 'data:image/webp;base64,UklGRkoAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAwAAAARBxAR/Q9ERP8DAABWUDggGAAAABQBAJ0BKgEAAQAAAP4AAA3AAP7mtQAAAA==';
} else {
  formatKnown = true;
}

function switchToPng() {
  if (!useWebp) return;
  useWebp = false;
  if (typeof document === 'undefined') return;
  for (const img of document.querySelectorAll('img.sprite[data-sp]')) {
    if (img.classList.contains('ok') || !SPRITES[img.dataset.sp]) continue;
    revive(img);
  }
}

/** 图片地址。size：'s' 小图 / 'm' 中图 */
export function spriteSrc(sp, size = 's') {
  const v = SPRITES[sp];
  if (!v) return BLANK;
  return useWebp ? `sprites/${size === 'm' ? 'm' : 's'}/${sp}.webp?v=${v}` : `sprites/${sp}.png?v=${v}`;
}

/** 有没有这只宝可梦的图片文件 */
export function hasCustomSprite(sp) {
  return !!SPRITES[sp];
}

/**
 * 生成 <img>。opts: { shiny, back, egg, cls, size: 's' | 'm', eager }
 * eager：马上加载（对战用）；默认是滚动到附近才加载
 */
export function spriteImg(sp, opts = {}) {
  const name = opts.egg ? '蛋' : SPECIES[sp] ? SPECIES[sp].name : '';
  const size = opts.size === 'm' ? 'm' : 's';
  const has = !opts.egg && !!SPRITES[sp];
  const state = opts.egg ? 'ok' : has ? '' : 'none';
  const cls = ['sprite', state, opts.cls || '', opts.shiny && !opts.egg ? 'shiny' : '', opts.back ? 'back' : ''].filter(Boolean).join(' ');
  const src = opts.egg ? EGG : has ? spriteSrc(sp, size) : BLANK;
  const data = has ? ` data-sp="${sp}" data-z="${size}"` : '';
  return `<img class="${cls}"${data} src="${src}" alt="${name}" title="${name}" loading="${opts.eager ? 'eager' : 'lazy'}" decoding="async" draggable="false">`;
}

// ── 预加载：对战开始前先把两边的图要下来，开场动画结束时多半已经到了 ──
const preloading = new Map();
export function preloadSprites(ids, size = 'm') {
  if (typeof Image === 'undefined') return;
  for (const sp of new Set(ids)) {
    if (!SPRITES[sp]) continue;
    const src = spriteSrc(sp, size);
    if (preloading.has(src)) continue;
    const im = new Image();
    im.decoding = 'async';
    const done = () => preloading.delete(src);
    im.onload = done;
    im.onerror = done;
    preloading.set(src, im);
    im.src = src;
  }
}

// ── 失败和重试 ──
const failed = new Set();
let slowTimer = null;

function withRetry(src, n) {
  return `${src}${src.includes('?') ? '&' : '?'}r=${n}`;
}

function markFailed(img) {
  img.classList.add('fail');
  img.title = '图片没加载出来，点一下重试';
  img.dataset.failed = '1';
  img.src = BLANK;
  failed.add(img);
  if (!slowTimer) slowTimer = setInterval(retryFailed, SLOW_RETRY_MS);
}

/** 让一张图从头再试一次 */
function revive(img) {
  const sp = img.dataset.sp;
  if (!sp || !SPRITES[sp]) return;
  failed.delete(img);
  img.classList.remove('fail', 'ok');
  delete img.dataset.failed;
  img.dataset.try = '0';
  if (SPECIES[sp]) img.title = SPECIES[sp].name;
  img.src = withRetry(spriteSrc(sp, img.dataset.z), Date.now() % 100000);
}

function retryFailed() {
  for (const img of [...failed]) {
    if (!img.isConnected) failed.delete(img);
    else revive(img);
  }
  if (!failed.size && slowTimer) {
    clearInterval(slowTimer);
    slowTimer = null;
  }
}

if (typeof document !== 'undefined') {
  // 加载成功：去掉「加载中」的精灵球
  document.addEventListener(
    'load',
    (e) => {
      const t = e.target;
      // 没有 data-sp 的是蛋或者「还没有图片」，不用管；failed 的那张透明图加载完也不算
      if (!t || t.tagName !== 'IMG' || !t.dataset || !t.dataset.sp || t.dataset.failed) return;
      t.classList.add('ok');
    },
    true,
  );
  // 加载失败：按 RETRY_MS 依次重试，全部失败后显示「点一下重试」
  document.addEventListener(
    'error',
    (e) => {
      const t = e.target;
      if (!t || t.tagName !== 'IMG' || !t.dataset || !t.dataset.sp || t.dataset.failed) return;
      const sp = t.dataset.sp;
      if (!SPRITES[sp]) return;
      // WebP 检测还没出结果：等它出结果再说（不支持的话 switchToPng 会接手）
      if (!formatKnown && useWebp) {
        setTimeout(() => t.isConnected && !t.classList.contains('ok') && revive(t), 600);
        return;
      }
      const n = Number(t.dataset.try || 0);
      if (n >= RETRY_MS.length) return markFailed(t);
      t.dataset.try = String(n + 1);
      setTimeout(() => {
        if (!t.isConnected || t.classList.contains('ok')) return;
        t.src = withRetry(spriteSrc(sp, t.dataset.z), n + 1);
      }, RETRY_MS[n]);
    },
    true,
  );
  // 点一下失败的图：马上重试（顺便把其他失败的也重试一遍）
  document.addEventListener(
    'click',
    (e) => {
      const t = e.target;
      if (t && t.tagName === 'IMG' && t.classList.contains('fail')) retryFailed();
    },
    true,
  );
  window.addEventListener('online', retryFailed);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && failed.size) retryFailed();
  });
}
