// 页面切换和全局状态
import { loadMeta, loadRun, loadSettings } from '../core/store.js';

export const app = {
  run: null,
  meta: null,
  settings: null,
  screens: {},
};

export function initState() {
  app.meta = loadMeta();
  app.run = loadRun();
  app.settings = loadSettings();
}

export function go(name, arg) {
  const fn = app.screens[name];
  if (!fn) return;
  stopTimers();
  const root = document.getElementById('app');
  root.innerHTML = '';
  root.className = `screen-${name}`;
  window.scrollTo(0, 0);
  fn(root, arg);
}

const timers = new Set();
export function addTimer(id) {
  timers.add(id);
}
export function stopTimers() {
  for (const t of timers) clearInterval(t);
  timers.clear();
}

export function register(name, fn) {
  app.screens[name] = fn;
}
