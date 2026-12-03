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
  // 每次换页都换一个新的 #app 容器，上一页挂在容器上的点击监听会跟着旧容器一起丢掉。
  // 以前只清空 innerHTML，旅途页的监听会越积越多：第二局点「继续」时上一局的监听也会响应，
  // 它发现那一局已经结束，就跳去结局页，结局页又因为当前这局没结束而弹回标题页。
  const old = document.getElementById('app');
  const root = old.cloneNode(false);
  old.replaceWith(root);
  root.className = `screen-${name}`;
  // 电脑上标题页、结局页要把整个窗口铺满深色背景（见 style.css 的「电脑 / 宽屏」）
  document.body.dataset.screen = name;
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
