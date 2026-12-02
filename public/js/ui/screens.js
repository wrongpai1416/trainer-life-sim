// 标题页、结局页、结局图鉴、精灵图鉴、名人堂、支持作者
import { CONFIG } from '../config.js';
import { SPECIES, SPECIES_LIST } from '../data/species.js';
import { ENDINGS } from '../data/endings.js';
import { GRADE_NAMES, TALENTS } from '../data/talents.js';
import { REGIONS } from '../data/regions.js';
import { MOVES } from '../data/moves.js';
import { TYPES } from '../data/types.js';
import { ITEMS } from '../data/items.js';
import { learnset, evoList, baseOf, prevOf } from '../core/monster.js';
import { partyForExport } from '../core/game.js';
import { saveMeta, clearRun, saveRun, recordEnding } from '../core/store.js';
import { submitChampion, fetchRecent, fetchByIds } from '../core/api.js';
import { spriteImg, hasCustomSprite } from './sprite.js';
import { partyRow, typeBadges, typeBadge } from './cards.js';
import { esc, rich, plain, modal, toast, confirmBox } from './dom.js';
import { app, go, register } from './app.js';

const REGION_SHORT = { qinglan: '青岚', jinsui: '金穗', shanhu: '珊瑚', shuangyuan: '霜原' };
const GALLERY_WORDS = { player: '你', lead: '伙伴', region: '这片土地', home: '家乡', rival: '劲敌', prof: '博士' };
const STAT_LABELS = ['HP', '攻击', '防御', '特攻', '特防', '速度'];

// ───────────── 标题 ─────────────
register('title', (root) => {
  const meta = app.meta;
  const run = app.run;
  const unlocked = Object.keys(meta.endings).filter((k) => ENDINGS[k]).length;
  const total = Object.keys(ENDINGS).length;
  const cont = run && !run.ending ? `<button class="btn white big" data-go="continue">继续旅程<small>${esc(run.player)} · ${REGIONS[run.region].short} · ${run.badges}枚徽章</small></button>` : '';
  const ended = run && run.ending ? `<button class="btn white big" data-go="ending">查看上一世的结局</button>` : '';
  root.innerHTML = `<div class="title-screen">
    <div class="title-top">
      <div class="logo-ball"><i></i></div>
      <h1 class="logo">${esc(CONFIG.title)}</h1>
      <p class="subtitle">${esc(CONFIG.subtitle)}</p>
    </div>
    <div class="title-menu">
      <button class="btn red big" data-go="new">开始新的人生</button>
      ${cont}${ended}
      <div class="menu-grid">
        <button class="tile" data-go="endings"><span>📜</span>结局图鉴<b>${unlocked}/${total}</b></button>
        <button class="tile" data-go="dex"><span>📕</span>精灵图鉴<b>${meta.dexCaught.length}/${SPECIES_LIST.length}</b></button>
        <button class="tile" data-go="hall"><span>🏛️</span>名人堂<b>${meta.champions ? `冠军×${meta.champions}` : '冲！'}</b></button>
        <button class="tile" data-go="donate"><span>🧋</span>支持作者<b>谢谢你</b></button>
      </div>
    </div>
    <p class="title-stats">已经轮回 <b>${meta.runs}</b> 次 · 成为冠军 <b>${meta.champions}</b> 次</p>
    <footer class="foot">${esc(CONFIG.footer)}</footer>
  </div>`;
  root.querySelectorAll('[data-go]').forEach((b) =>
    (b.onclick = async () => {
      const k = b.dataset.go;
      if (k === 'new') {
        if (run && !run.ending && !(await confirmBox('你还有一段没走完的旅程。开始新的人生会覆盖它，确定吗？', '重新开始', '算了'))) return;
        go('setup');
      } else if (k === 'continue') go('journey');
      else go(k, { back: 'title' });
    }),
  );
});

// ───────────── 结局 ─────────────
function shareText(run) {
  const R = REGIONS[run.region];
  const E = ENDINGS[run.ending.id];
  const keep = new Set(['life', 'starter', 'badge', 'legend', 'evolve', 'ending', 'legacy', 'npc']);
  const lines = run.log.filter((c) => keep.has(c.kind) || (c.diff && (c.diff.add.length || c.diff.gone.length)) || (c.kind === 'rival' && c.tag === '宿命之战')).map((c) => '· ' + plain(c.title));
  const team = run.party.filter((m) => !m.isEgg).map((m) => (m.shiny ? '✨' : '') + SPECIES[m.sp].name).join('、');
  return `【${CONFIG.title}】${run.player}的一生\n出生：${R.name}　天赋：${run.talents.map((t) => TALENTS.find((x) => x.id === t)?.name).join('、')}\n结局：${E.name}（${GRADE_NAMES[E.grade]}）\n\n${lines.slice(0, 40).join('\n')}\n\n最终队伍：${team || '无'}\n${location.origin}${location.pathname}`;
}

register('ending', (root) => {
  const run = app.run;
  if (!run || !run.ending) return go('title');
  if (!run.recorded) {
    const res = recordEnding(run);
    app.meta = res.meta;
    run._newEndings = res.newEndings;
    run._newLegacy = res.newLegacy;
    saveRun(run);
  }
  const E = ENDINGS[run.ending.id];
  const extra = (run.ending.extra || []).filter((id) => ENDINGS[id]);
  const s = run.stats;
  const party = run.party.map((m) => ({ u: m.uid, sp: m.sp, s: m.shiny ? 1 : 0, e: m.isEgg ? 1 : 0 }));
  const newEnd = run._newEndings || [];
  const newLeg = run._newLegacy || [];
  const champion = run.ending.champion;
  root.innerHTML = `<div class="ending-screen">
    <div class="ending-card g${E.grade}">
      <div class="ending-icon">${E.icon}</div>
      <p class="ending-grade">${GRADE_NAMES[E.grade]}结局${newEnd.includes(run.ending.id) ? ' · <b>新解锁！</b>' : ''}</p>
      <h1>${esc(E.name)}</h1>
      <p class="ending-text">${rich(run.log[run.log.length - 1].text)}</p>
      ${extra.length ? `<p class="ending-extra">同时达成：${extra.map((id) => `<b>${esc(ENDINGS[id].name)}</b>`).join('、')}</p>` : ''}
    </div>
    <div class="panel">
      <h3>最终队伍</h3>
      ${partyRow(party)}
      <div class="stat-grid">
        <div><b>${run.badges}</b><span>徽章</span></div>
        <div><b>${s.caught}</b><span>收服</span></div>
        <div><b>${s.wins}</b><span>胜利</span></div>
        <div><b>${s.evolved}</b><span>进化</span></div>
        <div><b>${s.shinies}</b><span>闪光</span></div>
        <div><b>${run.losses}</b><span>败北</span></div>
      </div>
      ${newLeg.length ? `<p class="tip gold">♾️ 解锁了前世的伙伴：${newLeg.map((sp) => `<b>${esc(SPECIES[sp].name)}</b>`).join('、')}。下一世可以带着它出发！</p>` : ''}
    </div>
    ${champion ? `<div class="panel dispatch">
      <h3>派出你的冠军队伍</h3>
      <p class="muted">你的队伍会作为「来自其他世界线的冠军」，出现在其他玩家的旅途中向他们发起挑战。</p>
      ${run.dispatched ? `<p class="tip gold">已派出！编号 #${esc(run.dispatched)}。可以在名人堂查看它的战绩。</p>` : `
      <label class="field-label">训练家名</label><input class="input" id="dn" maxlength="8" value="${esc(run.player)}">
      <label class="field-label">冠军宣言 <small>（会展示给其他玩家）</small></label><input class="input" id="dm" maxlength="24" placeholder="比如：只用虫系也能当冠军！">
      <button class="btn red big" data-dispatch>派出队伍！</button>`}
    </div>` : ''}
    <div class="ending-btns">
      <button class="btn white" data-share>📋 复制我的一生</button>
      <button class="btn white" data-timeline>回顾旅途</button>
      <button class="btn red big" data-again>再活一次</button>
      <button class="btn ghost" data-title>回到标题</button>
    </div>
  </div>`;
  root.querySelector('[data-share]').onclick = async () => {
    const t = shareText(run);
    try {
      await navigator.clipboard.writeText(t);
      toast('已复制，去分享给朋友吧！');
    } catch {
      modal(`<h3 class="m-title">复制下面的文字</h3><textarea class="input share-box" rows="12">${esc(t)}</textarea>`);
    }
  };
  root.querySelector('[data-timeline]').onclick = () => go('journey');
  root.querySelector('[data-again]').onclick = () => {
    clearRun();
    app.run = null;
    go('setup');
  };
  root.querySelector('[data-title]').onclick = () => go('title');
  const d = root.querySelector('[data-dispatch]');
  if (d)
    d.onclick = async () => {
      const name = root.querySelector('#dn').value.trim() || run.player;
      const motto = root.querySelector('#dm').value.trim();
      d.disabled = true;
      d.textContent = '派出中……';
      try {
        const res = await submitChampion({ name, motto, region: run.region, ending: run.ending.id, team: partyForExport(run), runId: run.id });
        run.dispatched = res.id;
        saveRun(run);
        app.meta.myChampions.unshift({ id: res.id, name, at: Date.now() });
        app.meta.myChampions = app.meta.myChampions.slice(0, 30);
        saveMeta(app.meta);
        toast('派出成功！');
        go('ending');
      } catch (e) {
        d.disabled = false;
        d.textContent = '派出队伍！';
        toast(`派出失败：${e.message || '网络错误'}`);
      }
    };
});

// ───────────── 结局图鉴 ─────────────
register('endings', (root, opts = {}) => {
  const got = app.meta.endings;
  const list = Object.entries(ENDINGS);
  root.innerHTML = `<div class="page">
    <header class="topbar"><button class="icon-btn" data-back>‹</button><h2>结局图鉴</h2><span class="step">${list.filter(([k]) => got[k]).length}/${list.length}</span></header>
    <div class="end-grid">${list
      .map(([id, e]) =>
        got[id]
          ? `<div class="end-tile g${e.grade}"><span class="et-icon">${e.icon}</span><b>${esc(e.name)}</b><em>${GRADE_NAMES[e.grade]} · 达成${got[id]}次</em><p>${esc(e.text.replace(/\{(\w+)\}/g, (m, k) => GALLERY_WORDS[k] || '你'))}</p></div>`
          : `<div class="end-tile locked g${e.grade}"><span class="et-icon">❔</span><b>？？？</b><em>${GRADE_NAMES[e.grade]}</em><p>尚未达成</p></div>`,
      )
      .join('')}</div>
  </div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
});

// ───────────── 精灵图鉴 ─────────────
register('dex', (root, opts = {}) => {
  const meta = app.meta;
  let all = false;
  function render() {
    root.innerHTML = `<div class="page">
      <header class="topbar"><button class="icon-btn" data-back>‹</button><h2>精灵图鉴</h2><span class="step">${meta.dexCaught.length}/${SPECIES_LIST.length}</span></header>
      <label class="dex-toggle"><input type="checkbox" ${all ? 'checked' : ''} data-all> 显示全部（剧透 / 检查素材用）</label>
      <div class="dex-grid">${SPECIES_LIST.map((s) => {
        const seen = all || meta.dexSeen.includes(s.id) || meta.dexCaught.includes(s.id);
        const caught = meta.dexCaught.includes(s.id);
        return `<button class="dex-tile ${seen ? '' : 'unknown'} ${caught ? 'caught' : ''}" data-sp="${s.id}" ${seen ? '' : 'disabled'}>
          <span class="no">#${s.id}</span>${caught ? '<i class="caught-mark"></i>' : ''}
          ${spriteImg(s.id)}
          <b>${seen ? esc(s.name) : '？？？'}</b>
          ${seen ? `<span class="dt-types">${s.types.map(typeBadge).join('')}</span>` : ''}
        </button>`;
      }).join('')}</div>
    </div>`;
    root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
    root.querySelector('[data-all]').onchange = (e) => {
      all = e.target.checked;
      render();
    };
    root.querySelectorAll('.dex-tile[data-sp]').forEach((b) => (b.onclick = () => dexDetail(b.dataset.sp)));
  }
  render();
});

function dexDetail(sp) {
  const s = SPECIES[sp];
  const chain = [];
  let cur = baseOf(sp);
  const walk = (id, depth) => {
    chain.push({ id, depth });
    for (const e of evoList(SPECIES[id])) walk(e.to, depth + 1);
  };
  walk(cur, 0);
  const evoText = (id) => {
    const p = prevOf(id);
    if (!p) return '';
    const e = evoList(SPECIES[p]).find((x) => x.to === id);
    return e.item ? `使用${ITEMS[e.item].name}` : `第${e.at}枚徽章后`;
  };
  const ls = learnset(sp);
  const maxStat = 140;
  modal(
    `<div class="dex-detail">
      <div class="dd-head">${spriteImg(sp, { cls: 'big' })}<div><span class="no">#${sp}</span><h3>${esc(s.name)}${s.legendary ? ' <em class="lead-tag gold">传说</em>' : ''}</h3><div>${typeBadges(sp)}</div>
      <p class="muted small">图片文件：sprites/${sp}.png ${hasCustomSprite(sp) ? '' : '（目前是占位图）'}</p></div></div>
      <p class="dd-desc">${esc(s.desc)}</p>
      <div class="stats">${s.stats.map((v, i) => `<div class="srow"><span>${STAT_LABELS[i]}</span><b>${v}</b><i style="width:${Math.min(100, (v / maxStat) * 100)}%"></i></div>`).join('')}</div>
      ${chain.length > 1 ? `<h4>进化</h4><div class="evo-chain">${chain.map((c) => `<div class="evo-node ${c.id === sp ? 'on' : ''}">${spriteImg(c.id)}<span>${esc(SPECIES[c.id].name)}</span><small>${esc(evoText(c.id))}</small></div>`).join('<span class="arrow">→</span>')}</div>` : ''}
      <h4>会学的招式</h4>
      <div class="learn">${ls.map(([m, t]) => `<span class="mv" style="--tc:${TYPES[MOVES[m].type].color}">${esc(MOVES[m].name)}<small>${t === 0 ? '初始' : `徽章${t}`}</small></span>`).join('')}</div>
      <p class="muted small">出没：${s.habitats.length ? s.habitats.map((h) => HAB[h] || h).join('、') : '野外不会出现'}${s.regions === 'all' ? ' · 各地区' : ' · ' + s.regions.map((r) => REGION_SHORT[r]).join('、')}</p>
    </div>`,
    { wide: true },
  );
}
const HAB = { grass: '草丛', forest: '森林', water: '水边', sea: '海边', cave: '洞穴', mountain: '山地', city: '城镇', snow: '雪地', volcano: '火山', ruins: '遗迹', night: '夜晚' };

// ───────────── 名人堂 ─────────────
function champCard(c, mine = false) {
  const team = (c.team || []).map((m, i) => ({ u: 'x' + i, sp: m.sp, s: m.shiny ? 1 : 0, e: 0 }));
  const rec = c.challenges != null ? `<span class="rec">被挑战 ${c.challenges} 次 · 守住 ${c.defenses} 次</span>` : '';
  return `<div class="champ-card ${mine ? 'mine' : ''}">
    <div class="cc-head"><b>${esc(c.name)}</b><span>${REGION_SHORT[c.region] || ''}冠军${c.id ? ` · #${esc(c.id)}` : ''}</span></div>
    ${c.motto ? `<p class="cc-motto">「${esc(c.motto)}」</p>` : ''}
    ${partyRow(team, undefined, { names: false })}
    ${rec}
  </div>`;
}

register('hall', async (root, opts = {}) => {
  root.innerHTML = `<div class="page">
    <header class="topbar"><button class="icon-btn" data-back>‹</button><h2>名人堂</h2><span class="step"></span></header>
    <h3 class="sec-title">我派出的队伍</h3><div class="champ-list" id="mine"><p class="muted">加载中……</p></div>
    <h3 class="sec-title">最近的冠军们</h3><div class="champ-list" id="recent"><p class="muted">加载中……</p></div>
  </div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
  const mineEl = root.querySelector('#mine');
  const recentEl = root.querySelector('#recent');
  const ids = (app.meta.myChampions || []).map((x) => x.id);
  if (!ids.length) mineEl.innerHTML = '<p class="muted">成为冠军后，可以把你的队伍派到其他玩家的世界里。</p>';
  else
    fetchByIds(ids)
      .then((list) => (mineEl.innerHTML = list.length ? list.map((c) => champCard(c, true)).join('') : '<p class="muted">暂时查不到数据。</p>'))
      .catch(() => (mineEl.innerHTML = '<p class="muted">网络好像不太好，稍后再试试。</p>'));
  fetchRecent()
    .then((list) => (recentEl.innerHTML = list.length ? list.map((c) => champCard(c)).join('') : '<p class="muted">还没有人派出队伍。成为第一个吧！</p>'))
    .catch(() => (recentEl.innerHTML = '<p class="muted">名人堂需要联网（部署到 Cloudflare 后可用）。</p>'));
});

// ───────────── 支持作者 ─────────────
register('donate', (root, opts = {}) => {
  const d = CONFIG.donate;
  root.innerHTML = `<div class="page">
    <header class="topbar"><button class="icon-btn" data-back>‹</button><h2>支持作者</h2><span class="step"></span></header>
    <div class="panel donate">
      <p>${esc(d.text)}</p>
      ${d.links.length ? `<div class="donate-links">${d.links.map((l) => `<a class="btn red" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join('')}</div>` : ''}
      ${d.qrcodes.length ? `<div class="qr-grid">${d.qrcodes.map((q) => `<figure><img src="${esc(q.img)}" alt="${esc(q.label)}"><figcaption>${esc(q.label)}</figcaption></figure>`).join('')}</div>` : ''}
      ${!d.links.length && !d.qrcodes.length ? '<p class="muted">（作者还没有设置收款方式：在 public/js/config.js 里填写即可。）</p>' : ''}
      <p class="muted small">分享给朋友，就是最大的支持。</p>
    </div>
  </div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
});

export { clearRun };
