// Cloudflare Worker：静态页面由 assets 直接提供，这里只处理 /api/*
//
// GET  /api/champions?mode=random&n=16   随机冠军队伍（给其他玩家当 NPC）
// GET  /api/champions?mode=recent&n=30   最近的冠军（名人堂）
// GET  /api/champions?ids=1,2,3          查询指定编号（我的派出）
// POST /api/champions                    派出冠军队伍
// POST /api/champions/:id/result         上报一场对战结果
// DELETE /api/champions/:id              管理员隐藏某条记录（需要 ADMIN_TOKEN）
// GET  /api/health                       健康检查
import { SPECIES } from '../public/js/data/species.js';
import { REGIONS } from '../public/js/data/regions.js';
import { CHAMPION_VARIANTS } from '../public/js/data/endings.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS champions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    motto TEXT NOT NULL DEFAULT '',
    region TEXT NOT NULL,
    ending TEXT NOT NULL DEFAULT '',
    team TEXT NOT NULL,
    ip_hash TEXT NOT NULL DEFAULT '',
    run_id TEXT NOT NULL DEFAULT '',
    challenges INTEGER NOT NULL DEFAULT 0,
    defenses INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  'CREATE INDEX IF NOT EXISTS idx_champ_ip ON champions(ip_hash, created_at)',
  'CREATE INDEX IF NOT EXISTS idx_champ_run ON champions(run_id)',
];

// 最基础的屏蔽词。想加更多：在 Cloudflare 后台给 Worker 加一个变量 BLOCKED_WORDS，用英文逗号分隔。
const BASE_BLOCK = ['微信', 'vx', 'qq群', '加群', '代练', '外挂', '博彩', '赌博', '色情', '约炮', '傻逼', '煞笔', '操你', '尼玛', '妈的', 'fuck', 'shit'];
const SUBMIT_COOLDOWN_MS = 2 * 60 * 1000;
const MAX_BODY = 8 * 1024;

let schemaReady = null;
function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.batch(SCHEMA.map((s) => db.prepare(s))).catch((e) => {
      schemaReady = null;
      throw e;
    });
  }
  return schemaReady;
}

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
  'access-control-allow-headers': 'content-type, authorization',
};

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS, ...extra },
  });
}

function cleanText(s, max) {
  if (typeof s !== 'string') return '';
  const t = s
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(t).slice(0, max).join('');
}

function badText(s, env) {
  if (!s) return false;
  const low = s.toLowerCase().replace(/\s/g, '');
  if (/https?:|www\.|\.(com|cn|net|top|xyz|cc)\b/.test(low)) return true;
  if (/\d{5,}/.test(low)) return true;
  const extra = (env.BLOCKED_WORDS || '').split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
  return [...BASE_BLOCK, ...extra].some((w) => low.includes(w));
}

async function ipHash(req, env) {
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown';
  const data = new TextEncoder().encode(`${env.IP_SALT || 'tls-salt'}:${ip}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf).slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('');
}

function rowOut(r) {
  let team = [];
  try {
    team = JSON.parse(r.team);
  } catch {
    team = [];
  }
  return { id: String(r.id), name: r.name, motto: r.motto, region: r.region, team, challenges: r.challenges, defenses: r.defenses, at: r.created_at };
}

const COLS = 'id, name, motto, region, team, challenges, defenses, created_at';

async function listChampions(req, env, url, ctx) {
  const db = env.DB;
  const ids = url.searchParams.get('ids');
  if (ids) {
    const list = ids.split(',').map((x) => parseInt(x, 10)).filter((x) => x > 0).slice(0, 30);
    if (!list.length) return json({ list: [] });
    const rs = await db.prepare(`SELECT ${COLS} FROM champions WHERE id IN (${list.map(() => '?').join(',')})`).bind(...list).all();
    return json({ list: rs.results.map(rowOut) });
  }
  const mode = url.searchParams.get('mode') || 'random';
  const n = Math.max(1, Math.min(30, parseInt(url.searchParams.get('n') || '16', 10) || 16));
  if (mode === 'recent') {
    const rs = await db.prepare(`SELECT ${COLS} FROM champions WHERE hidden = 0 ORDER BY id DESC LIMIT ?`).bind(n).all();
    return json({ list: rs.results.map(rowOut) });
  }

  // 随机：同一分钟内的请求共用一份结果，减少数据库读取
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(`${url.origin}/api/champions?mode=random&n=${n}&bucket=${Math.floor(Date.now() / 60000)}`);
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch {
      /* 有些环境不支持缓存 */
    }
  }
  const max = await db.prepare('SELECT MAX(id) AS m FROM champions').first('m');
  let list = [];
  if (max) {
    const pickIds = new Set();
    for (let i = 0; i < n * 3 && pickIds.size < Math.min(max, n * 2); i++) pickIds.add(1 + Math.floor(Math.random() * max));
    const arr = [...pickIds];
    const rs = await db.prepare(`SELECT ${COLS} FROM champions WHERE hidden = 0 AND id IN (${arr.map(() => '?').join(',')})`).bind(...arr).all();
    list = rs.results.map(rowOut).sort(() => Math.random() - 0.5).slice(0, n);
  }
  const res = json({ list }, 200, { 'cache-control': 'public, max-age=60' });
  if (cache) {
    try {
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
    } catch {
      /* 忽略 */
    }
  }
  return res;
}

async function readBody(req) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > MAX_BODY) throw new Error('too large');
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error('too large');
  return JSON.parse(text);
}

async function submitChampion(req, env) {
  const db = env.DB;
  let body;
  try {
    body = await readBody(req);
  } catch {
    return json({ error: '数据格式不对' }, 400);
  }
  const name = cleanText(body.name, 8);
  const motto = cleanText(body.motto, 24);
  const region = typeof body.region === 'string' && REGIONS[body.region] ? body.region : null;
  const ending = body.ending === 'champion' || CHAMPION_VARIANTS.includes(body.ending) ? body.ending : null;
  const runId = cleanText(body.runId, 40);
  if (!name) return json({ error: '请填写训练家名' }, 400);
  if (!region || !ending) return json({ error: '只有成为冠军的队伍才能派出' }, 400);
  if (badText(name, env) || badText(motto, env)) return json({ error: '名字或宣言里有不允许的内容' }, 400);
  if (!Array.isArray(body.team) || body.team.length < 1 || body.team.length > 6) return json({ error: '队伍数据不对' }, 400);
  const team = [];
  for (const m of body.team) {
    if (!m || typeof m.sp !== 'string' || !SPECIES[m.sp]) return json({ error: '队伍里有不存在的宝可梦' }, 400);
    team.push({ sp: m.sp, shiny: !!m.shiny });
  }
  if (team.filter((m) => SPECIES[m.sp].legendary).length > 2) return json({ error: '队伍数据不对' }, 400);

  const ip = await ipHash(req, env);
  const last = await db.prepare('SELECT created_at FROM champions WHERE ip_hash = ? ORDER BY created_at DESC LIMIT 1').bind(ip).first('created_at');
  if (last && Date.now() - last < SUBMIT_COOLDOWN_MS) return json({ error: '派出得太频繁了，休息一下再来吧' }, 429);
  if (runId) {
    const dup = await db.prepare('SELECT id FROM champions WHERE run_id = ? LIMIT 1').bind(runId).first('id');
    if (dup) return json({ id: String(dup) });
  }
  const r = await db
    .prepare('INSERT INTO champions (name, motto, region, ending, team, ip_hash, run_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(name, motto, region, ending, JSON.stringify(team), ip, runId, Date.now())
    .run();
  return json({ id: String(r.meta.last_row_id) }, 201);
}

async function reportResult(req, env, id) {
  let body;
  try {
    body = await readBody(req);
  } catch {
    return json({ error: '数据格式不对' }, 400);
  }
  const won = !!body.challengerWon;
  await env.DB.prepare('UPDATE champions SET challenges = challenges + 1, defenses = defenses + ? WHERE id = ? AND hidden = 0').bind(won ? 0 : 1, id).run();
  return json({ ok: true });
}

async function hideChampion(req, env, id) {
  const token = env.ADMIN_TOKEN;
  if (!token) return json({ error: 'not found' }, 404);
  if (req.headers.get('authorization') !== `Bearer ${token}`) return json({ error: 'unauthorized' }, 401);
  await env.DB.prepare('UPDATE champions SET hidden = 1 WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) {
      return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Not found', { status: 404 });
    }
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (url.pathname === '/api/health') return json({ ok: true, db: !!env.DB });
    if (!env.DB) return json({ error: '数据库还没有配置' }, 503);
    try {
      await ensureSchema(env.DB);
      if (url.pathname === '/api/champions') {
        if (req.method === 'GET') return await listChampions(req, env, url, ctx);
        if (req.method === 'POST') return await submitChampion(req, env);
      }
      const m = url.pathname.match(/^\/api\/champions\/(\d+)(\/result)?$/);
      if (m) {
        const id = parseInt(m[1], 10);
        if (m[2] && req.method === 'POST') return await reportResult(req, env, id);
        if (!m[2] && req.method === 'DELETE') return await hideChampion(req, env, id);
      }
      return json({ error: 'not found' }, 404);
    } catch (e) {
      console.error(e);
      return json({ error: '服务器出错了' }, 500);
    }
  },
};
