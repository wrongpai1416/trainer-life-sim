// 成就：检查、写进跨周目记录、弹出提示（排队，一个一个弹）
import { ACH_MAP } from '../data/achievements.js';
import { checkAchievements } from '../core/game.js';
import { recordAchievements, saveRun } from '../core/store.js';
import { icon } from './icons.js';
import { el, esc } from './dom.js';
import { sfx } from './sound.js';
import { app } from './app.js';

const queue = [];
let showing = false;

function showNext() {
  if (showing || !queue.length) return;
  showing = true;
  const a = ACH_MAP[queue.shift()];
  const node = el(`<div class="ach-toast" role="status" aria-live="polite">
    <span class="ach-ico">${icon(a.icon || 'medal')}</span>
    <span class="ach-txt"><small>成就解锁</small><b>${esc(a.name)}</b><em>${esc(a.desc)}</em></span>
  </div>`);
  document.body.appendChild(node);
  sfx('rare');
  requestAnimationFrame(() => node.classList.add('show'));
  setTimeout(() => {
    node.classList.remove('show');
    setTimeout(() => {
      node.remove();
      showing = false;
      showNext();
    }, 260);
  }, 2600);
}

function announce(ids) {
  for (const id of ids) if (ACH_MAP[id] && !queue.includes(id)) queue.push(id);
  showNext();
}

/**
 * 检查这一世（run 可以为空）和跨周目的成就，新解锁的写进记录并弹提示。
 * 在旅途每次刷新、结局页、标题页调用。
 */
export function flushAchievements(run) {
  const meta = app.meta;
  if (!meta) return;
  const got = meta.achievements || {};
  const ids = checkAchievements(run || null, meta, got);
  if (run) {
    for (const id of run.achNew || []) if (!ids.includes(id)) ids.push(id);
    run.achNew = [];
  }
  if (!ids.length) return;
  const res = recordAchievements(ids);
  app.meta = { ...meta, achievements: res.meta.achievements };
  if (run) saveRun(run);
  announce(res.fresh);
}

/** 不经过 run 直接解锁（比如「放弃这一世」） */
export function unlockNow(id) {
  if (!ACH_MAP[id]) return;
  const res = recordAchievements([id]);
  if (app.meta) app.meta = { ...app.meta, achievements: res.meta.achievements };
  announce(res.fresh);
}
