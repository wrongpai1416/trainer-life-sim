// 界面小工具
import { icon } from './icons.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/** 剧情文本：转义 → 【名字】高亮 → 换行 */
export function rich(s) {
  return esc(s)
    .replace(/【([^】]{1,24})】/g, '<b class="hl">$1</b>')
    .replace(/\n/g, '<br>');
}

/** 纯文本版（复制分享用） */
export function plain(s) {
  return String(s ?? '').replace(/【([^】]{1,24})】/g, '「$1」');
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

let toastTimer = null;
export function toast(msg, ico = 'check', ms = 2200) {
  let t = $('#toast');
  if (!t) {
    t = el('<div id="toast" class="toast" role="status" aria-live="polite"></div>');
    document.body.appendChild(t);
  }
  t.innerHTML = `${icon(ico)}<span>${esc(msg)}</span>`;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/** 底部弹出面板。返回 { root, body, close } */
export function sheet(title, html = '', { onClose, sub = '' } = {}) {
  const root = el(`<div class="sheet-mask" role="dialog" aria-modal="true">
    <div class="sheet">
      <div class="sheet-head"><h3>${esc(title)}${sub ? `<small>${esc(sub)}</small>` : ''}</h3><button class="icon-btn inv" data-x aria-label="关闭">${icon('close')}</button></div>
      <div class="sheet-body">${html}</div>
    </div>
  </div>`);
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('show'));
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    root.classList.remove('show');
    setTimeout(() => root.remove(), 200);
    if (onClose) onClose();
  };
  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.closest('[data-x]')) close();
  });
  const head = root.querySelector('.sheet-head h3');
  return {
    root,
    body: root.querySelector('.sheet-body'),
    close,
    setTitle(t, s = '') {
      head.innerHTML = `${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}`;
    },
  };
}

export function confirmBox(msg, okText = '确定', cancelText = '取消') {
  return new Promise((resolve) => {
    const m = sheet('确认一下', `<p class="confirm-msg story">${rich(msg)}</p><div class="row-btns"><button class="btn" data-v="0">${esc(cancelText)}</button><button class="btn primary" data-v="1">${esc(okText)}</button></div>`, { onClose: () => resolve(false) });
    m.root.querySelectorAll('[data-v]').forEach((b) =>
      b.addEventListener('click', () => {
        const v = b.dataset.v === '1';
        m.root.remove();
        resolve(v);
      }),
    );
  });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
