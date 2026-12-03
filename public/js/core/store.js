// 本地存档（浏览器 localStorage）
import { SPECIES } from '../data/species.js';
import { legacyCandidates, partyForExport } from './game.js';

const K_RUN = 'tls.run.v1';
const K_META = 'tls.meta.v1';
const K_SET = 'tls.settings.v1';

function read(k, fallback) {
  try {
    const s = localStorage.getItem(k);
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
}
function write(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    console.warn('存档失败', e);
  }
}

export function loadRun() {
  const r = read(K_RUN, null);
  return r && r.v === 1 ? r : null;
}
export function saveRun(run) {
  write(K_RUN, run);
}
export function clearRun() {
  localStorage.removeItem(K_RUN);
}

const META_DEFAULT = {
  runs: 0,
  champions: 0,
  endings: {},
  dexSeen: [],
  dexCaught: [],
  legacy: [],
  pastSelves: [],
  myChampions: [],
  lastName: '',
  achievements: {},
};

export function loadMeta() {
  const m = { ...META_DEFAULT, ...read(K_META, {}) };
  if (!m.achievements || typeof m.achievements !== 'object') m.achievements = {};
  return m;
}

/** 把新解锁的成就写进跨周目记录，返回真正第一次解锁的那些 */
export function recordAchievements(ids) {
  if (!ids || !ids.length) return { meta: loadMeta(), fresh: [] };
  const meta = loadMeta();
  const fresh = [];
  for (const id of ids) {
    if (meta.achievements[id]) continue;
    meta.achievements[id] = Date.now();
    fresh.push(id);
  }
  if (fresh.length) saveMeta(meta);
  return { meta, fresh };
}
export function saveMeta(meta) {
  write(K_META, meta);
}

const SET_DEFAULT = { speed: 1, auto: false, autoAdvance: false };
export function loadSettings() {
  return { ...SET_DEFAULT, ...read(K_SET, {}) };
}
export function saveSettings(s) {
  write(K_SET, s);
}

/** 一局结束时更新跨周目进度。返回 { newEndings, newLegacy } */
export function recordEnding(run) {
  const meta = loadMeta();
  if (run.recorded) return { newEndings: [], newLegacy: [], meta };
  run.recorded = true;
  meta.runs++;
  const ids = [run.ending.id, ...(run.ending.extra || [])];
  const newEndings = ids.filter((id) => !meta.endings[id]);
  for (const id of ids) meta.endings[id] = (meta.endings[id] || 0) + 1;
  for (const sp of run.dexSeen) if (!meta.dexSeen.includes(sp)) meta.dexSeen.push(sp);
  for (const sp of run.dexCaught) if (!meta.dexCaught.includes(sp)) meta.dexCaught.push(sp);
  let newLegacy = [];
  if (run.ending.champion) {
    meta.champions++;
    newLegacy = legacyCandidates(run.party).filter((sp) => !meta.legacy.includes(sp));
    meta.legacy.push(...newLegacy);
    meta.pastSelves.unshift({
      id: run.id,
      name: run.player,
      region: run.region,
      motto: `第${meta.champions}次成为冠军的我`,
      team: partyForExport(run),
      at: Date.now(),
    });
    meta.pastSelves = meta.pastSelves.slice(0, 12);
  }
  meta.lastName = run.player;
  saveMeta(meta);
  return { newEndings, newLegacy: newLegacy.filter((sp) => SPECIES[sp]), meta };
}
