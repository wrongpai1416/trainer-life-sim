// 和 Worker 后端通信。后端不可用时，游戏会自动用内置数据，不影响游玩。
import { CONFIG } from '../config.js';
import { SEED_CHAMPIONS } from '../data/seed-champions.js';

const BASE = CONFIG.apiBase || '';
const K_POOL = 'tls.pool.v1';

async function req(path, opts = {}, timeoutMs = 6000) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  let res;
  try {
    res = await fetch(BASE + path, {
      ...opts,
      signal: ctrl ? ctrl.signal : undefined,
      headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

/** 其他玩家派出的冠军队伍（缓存 15 分钟） */
export async function fetchChampionPool() {
  try {
    const c = JSON.parse(localStorage.getItem(K_POOL) || 'null');
    if (c && Date.now() - c.t < 15 * 60 * 1000 && Array.isArray(c.list)) return c.list;
  } catch {
    /* 忽略 */
  }
  try {
    const data = await req('/api/champions?mode=random&n=16', {}, 3500);
    const list = Array.isArray(data.list) ? data.list : [];
    localStorage.setItem(K_POOL, JSON.stringify({ t: Date.now(), list }));
    return list;
  } catch {
    return [];
  }
}

/** 本局可能遇到的其他世界线冠军：优先真实玩家，不够就用内置的 */
export async function buildNpcPool() {
  const online = await fetchChampionPool();
  const seeds = SEED_CHAMPIONS.slice().sort(() => Math.random() - 0.5);
  return online.length >= 3 ? [...online, ...seeds.slice(0, 2)] : [...online, ...seeds];
}

export function submitChampion(payload) {
  return req('/api/champions', { method: 'POST', body: JSON.stringify(payload) });
}

export function reportResult(id, challengerWon) {
  return req(`/api/champions/${encodeURIComponent(id)}/result`, { method: 'POST', body: JSON.stringify({ challengerWon: !!challengerWon }) }).catch(() => null);
}

export function fetchRecent() {
  return req('/api/champions?mode=recent&n=30').then((d) => d.list || []);
}

export function fetchByIds(ids) {
  if (!ids.length) return Promise.resolve([]);
  return req(`/api/champions?ids=${ids.map(encodeURIComponent).join(',')}`).then((d) => d.list || []);
}
