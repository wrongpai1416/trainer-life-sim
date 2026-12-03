// 招式特效播放器：给元素挂一次 .tfx-play，动画结束后自动摘掉
// 用法：import { playFx, mountFx } from './type-fx.js'
//   playFx(el, 'fire')        // el 是任何 position:relative 的容器
//   mountFx(el)               // 容器里没有 .tfx 时自动补一个（含 3 个 <i>）
const TYPES = new Set([
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison',
  'ground', 'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]);

export function mountFx(host) {
  if (!host) return null;
  let fx = host.querySelector(':scope > .tfx');
  if (!fx) {
    fx = document.createElement('div');
    fx.className = 'tfx';
    fx.innerHTML = '<i></i><i></i><i></i>';
    host.appendChild(fx);
  }
  return fx;
}

export function playFx(host, type) {
  const t = TYPES.has(type) ? type : 'normal';
  const fx = mountFx(host);
  if (!fx) return;
  fx.dataset.type = t;
  fx.classList.remove('tfx-play');
  void fx.offsetWidth; // 强制重排，保证能重复播放
  fx.classList.add('tfx-play');
  const dur = parseFloat(getComputedStyle(fx).getPropertyValue('--tfx-dur')) || 0.7;
  clearTimeout(fx._tfxTimer);
  fx._tfxTimer = setTimeout(() => fx.classList.remove('tfx-play'), dur * 1000 + 40);
}

export const FX_TYPES = [...TYPES];