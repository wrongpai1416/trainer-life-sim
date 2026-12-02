// 界面小工具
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

/** 纯文本版（复制战报用） */
export function plain(s) {
  return String(s ?? '').replace(/【([^】]{1,24})】/g, '「$1」');
}

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

let toastTimer = null;
export function toast(msg, ms = 2200) {
  let t = $('#toast');
  if (!t) {
    t = el('<div id="toast" class="toast"></div>');
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/** 弹窗。返回 { root, close } */
export function modal(html, { onClose, wide = false } = {}) {
  const root = el(`<div class="modal-mask"><div class="modal ${wide ? 'wide' : ''}"><button class="modal-x" aria-label="关闭">×</button><div class="modal-body">${html}</div></div></div>`);
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('show'));
  const close = () => {
    root.classList.remove('show');
    setTimeout(() => root.remove(), 180);
    if (onClose) onClose();
  };
  root.addEventListener('click', (e) => {
    if (e.target === root || e.target.classList.contains('modal-x')) close();
  });
  return { root, close, body: root.querySelector('.modal-body') };
}

export function confirmBox(msg, okText = '确定', cancelText = '取消') {
  return new Promise((resolve) => {
    const m = modal(`<p class="confirm-msg">${rich(msg)}</p><div class="row-btns"><button class="btn ghost" data-v="0">${esc(cancelText)}</button><button class="btn red" data-v="1">${esc(okText)}</button></div>`, { onClose: () => resolve(false) });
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
