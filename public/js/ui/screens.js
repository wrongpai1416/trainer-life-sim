// 标题页、结局、结局图鉴、精灵图鉴、名人堂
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
import { partyRow, typeBadges, monBg, stamp } from './cards.js';
import { icon, hasIcon } from './icons.js';
import { ballArt, typeChip, typeGlyph } from './art.js';
import { esc, rich, plain, sheet, toast, confirmBox } from './dom.js';
import { app, go, register } from './app.js';
import { soundOn, setSound } from './sound.js';
import { playMusic, musicOn, setMusic } from './music.js';
import { ACHIEVEMENTS } from '../data/achievements.js';
import { flushAchievements } from './achieve-ui.js';

const REGION_SHORT = { kanto: '关东', johto: '城都', hoenn: '丰缘', sinnoh: '神奥', unova: '合众', kalos: '卡洛斯', alola: '阿罗拉', galar: '伽勒尔', paldea: '帕底亚' };
const GALLERY_WORDS = { player: '你', lead: '伙伴', region: '这片土地', home: '家乡', rival: '劲敌', prof: '博士' };
const STAT_LABELS = ['HP', '攻击', '防御', '特攻', '特防', '速度'];
const HAB = { grass: '草丛', forest: '森林', water: '水边', sea: '海边', cave: '洞穴', mountain: '山地', city: '城镇', snow: '雪地', volcano: '火山', ruins: '遗迹', night: '夜晚' };

function bar(title, { back = 'title', meta = '' } = {}) {
  return `<header class="topbar"><button class="icon-btn inv" data-back aria-label="返回">${icon('back')}</button><h2>${esc(title)}</h2>${meta ? `<span class="bar-meta">${meta}</span>` : ''}</header>`;
}

// ───────────── 标题 ─────────────
register('title', (root) => {
  const meta = app.meta;
  const run = app.run;
  const unlocked = Object.keys(meta.endings).filter((k) => ENDINGS[k]).length;
  const total = Object.keys(ENDINGS).length;
  const [l1, l2] = CONFIG.logo || ['', CONFIG.title];
  const cont = run && !run.ending
    ? `<button class="btn cont" data-go="continue">${esc(run.player)}的旅程还在继续<small>${REGIONS[run.region].short}地区，已有 ${run.badges} 枚徽章</small></button>`
    : run && run.ending
      ? `<button class="btn cont" data-go="ending">回看上一世<small>${esc(ENDINGS[run.ending.id].name)}</small></button>`
      : '';
  root.innerHTML = `<div class="title-screen">
    <div class="title-audio">
      <button class="sound-btn" data-music data-sfx="none" aria-label="音乐" aria-pressed="${musicOn()}">${icon(musicOn() ? 'music' : 'musicOff')}</button>
      <button class="sound-btn" data-sound data-sfx="none" aria-label="音效" aria-pressed="${soundOn()}">${icon(soundOn() ? 'sound' : 'mute')}</button>
    </div>
    <div class="title-ball">${ballArt('ball')}</div>
    <h1 class="logo">${l1 ? `<span class="l1">${esc(l1)}</span>` : ''}<span class="l2">${esc(l2)}</span></h1>
    <p class="subtitle">${esc(CONFIG.subtitle)}</p>
    <div class="title-menu">
      <button class="btn primary slant" data-go="new"><span class="un">${icon('play')}开始新的人生</span></button>
      ${cont}
      <div class="tiles">
        <button class="tile-btn" data-go="endings">${icon('scroll')}<span><b>结局图鉴</b><small>已解锁 ${unlocked} / ${total}</small></span></button>
        <button class="tile-btn" data-go="dex">${icon('book')}<span><b>宝可梦图鉴</b><small>收服过 ${meta.dexCaught.length} / ${SPECIES_LIST.length}</small></span></button>
        <button class="tile-btn" data-go="achievements">${icon('medal')}<span><b>成就</b><small>已解锁 ${ACHIEVEMENTS.filter((a) => (meta.achievements || {})[a.id]).length} / ${ACHIEVEMENTS.length}</small></span></button>
        <button class="tile-btn" data-go="hall">${icon('trophy')}<span><b>名人堂</b><small>${meta.champions ? `当过 ${meta.champions} 次冠军` : '其他玩家的冠军'}</small></span></button>
      </div>
    </div>
    <p class="title-stats">已经轮回 <b>${meta.runs}</b> 次，成为冠军 <b>${meta.champions}</b> 次</p>
    <footer class="foot">${esc(CONFIG.footer)}</footer>
  </div>`;
  const sb = root.querySelector('[data-sound]');
  sb.onclick = () => {
    setSound(!soundOn());
    sb.innerHTML = icon(soundOn() ? 'sound' : 'mute');
    sb.setAttribute('aria-pressed', String(soundOn()));
  };
  const mb = root.querySelector('[data-music]');
  mb.onclick = () => {
    setMusic(!musicOn());
    if (musicOn()) playMusic('title');
    mb.innerHTML = icon(musicOn() ? 'music' : 'musicOff');
    mb.setAttribute('aria-pressed', String(musicOn()));
  };
  playMusic('title');
  flushAchievements(null);
  root.querySelectorAll('[data-go]').forEach((b) =>
    (b.onclick = async () => {
      const k = b.dataset.go;
      if (k === 'new') {
        if (run && !run.ending && !(await confirmBox('还有一段没走完的旅程。重新开始会覆盖它，确定吗？', '重新开始', '先不了'))) return;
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
  const lines = run.log
    .filter((c) => c.kind !== 'chapter' && (keep.has(c.kind) || (c.diff && (c.diff.add.length || c.diff.gone.length)) || (c.kind === 'rival' && c.tag === '宿命之战')))
    .map((c) => '· ' + plain(c.title));
  const team = run.party.filter((m) => !m.isEgg).map((m) => (m.shiny ? '闪光' : '') + SPECIES[m.sp].name).join('、');
  const talents = run.talents.map((t) => TALENTS.find((x) => x.id === t)?.name).join('、');
  return `【${CONFIG.title}】${run.player}的一生\n出生在${R.name}，天赋是${talents}\n结局：${E.name}（${GRADE_NAMES[E.grade]}）\n\n${lines.slice(0, 40).join('\n')}\n\n最后的队伍：${team || '没有伙伴'}\n${location.origin}${location.pathname}`;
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
  playMusic('ending');
  flushAchievements(run);
  const E = ENDINGS[run.ending.id];
  const extra = (run.ending.extra || []).filter((id) => ENDINGS[id]);
  const s = run.stats;
  const party = run.party.map((m) => ({ u: m.uid, sp: m.sp, s: m.shiny ? 1 : 0, e: m.isEgg ? 1 : 0 }));
  const isNew = (run._newEndings || []).includes(run.ending.id);
  const newLeg = run._newLegacy || [];
  const champion = run.ending.champion;
  const slip = champion
    ? `<section class="slip">
        <h3>${icon('portal')}派出冠军队伍</h3>
        <p class="story">你的队伍会作为「来自其他世界线的冠军」，出现在别的玩家的旅途里向他们挑战。</p>
        ${run.dispatched
          ? `<div class="done">${stamp('', '已派出', 'big s-new')}<p class="story">编号 #${esc(run.dispatched)}。去名人堂可以看到它被挑战了多少次。</p></div>`
          : `<label class="field" for="dn">训练家名</label><input class="input small" id="dn" maxlength="8" value="${esc(run.player)}">
             <label class="field" for="dm">冠军宣言 <small>其他玩家会看到</small></label><input class="input small" id="dm" maxlength="24" placeholder="一句话，比如：只用虫系也能当冠军">
             <button class="btn primary slant" data-dispatch><span class="un">${icon('portal')}派出队伍</span></button>`}
      </section>`
    : '';
  root.innerHTML = `<div class="ending-screen">
    <article class="cert g${E.grade}">
      <div class="cert-top">
        <div class="emblem">${icon(hasIcon(E.icon) ? E.icon : 'trophy')}</div>
        <span class="grade-tag">${GRADE_NAMES[E.grade]}结局${isNew ? '　<b>首次达成</b>' : ''}</span>
        <h1>${esc(E.name)}</h1>
      </div>
      <p class="story">${rich(run.log[run.log.length - 1].text)}</p>
      ${extra.length ? `<div class="also">${extra.map((id) => `<span>同时达成：${esc(ENDINGS[id].name)}</span>`).join('')}</div>` : ''}
      ${partyRow(party)}
      <div class="fields">
        <div><b>${run.badges}</b><span>徽章</span></div>
        <div><b>${s.caught}</b><span>收服</span></div>
        <div><b>${s.wins}</b><span>胜场</span></div>
        <div><b>${s.evolved}</b><span>进化</span></div>
        <div><b>${s.shinies}</b><span>闪光</span></div>
        <div><b>${run.losses}</b><span>败北</span></div>
      </div>
      ${newLeg.length ? `<p class="legacy-note">下一世可以带着它们的幼年形态出发：${newLeg.map((sp) => `<b class="hl">${esc(SPECIES[sp].name)}</b>`).join('、')}</p>` : ''}
    </article>
    ${slip}
    <div class="end-actions">
      <button class="btn primary slant block" data-again><span class="un">${icon('refresh')}再活一次</span></button>
      <div class="row">
        <button class="btn" data-share>${icon('copy')}复制这一生</button>
        <button class="btn" data-timeline>${icon('list')}回顾旅途</button>
      </div>
      <button class="btn ghost block" data-title style="color:#fff;border-color:rgba(255,255,255,.4)">回到标题</button>
    </div>
  </div>`;
  root.querySelector('[data-share]').onclick = async () => {
    const t = shareText(run);
    try {
      await navigator.clipboard.writeText(t);
      toast('已复制，可以发给朋友了');
    } catch {
      sheet('复制下面的文字', `<textarea class="share-box">${esc(t)}</textarea>`);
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
      d.querySelector('.un').lastChild.textContent = '派出中';
      try {
        const res = await submitChampion({ name, motto, region: run.region, ending: run.ending.id, team: partyForExport(run), runId: run.id });
        run.dispatched = res.id;
        saveRun(run);
        app.meta.myChampions.unshift({ id: res.id, name, at: Date.now() });
        app.meta.myChampions = app.meta.myChampions.slice(0, 30);
        saveMeta(app.meta);
        toast('派出成功');
        go('ending');
      } catch (e) {
        d.disabled = false;
        d.querySelector('.un').lastChild.textContent = '派出队伍';
        toast(e.message && !/HTTP|fetch|Failed/i.test(e.message) ? e.message : '派出失败：现在连不上服务器，稍后再试', 'close');
      }
    };
});

// ───────────── 结局图鉴 ─────────────
register('endings', (root, opts = {}) => {
  playMusic(app.run && !app.run.ending && opts.back === 'journey' ? 'journey' : 'title');
  const got = app.meta.endings;
  const list = Object.entries(ENDINGS);
  root.innerHTML = `${bar('结局图鉴', { meta: `${list.filter(([k]) => got[k]).length} / ${list.length}` })}
  <div class="page"><div class="medals">${list
    .map(([id, e]) =>
      got[id]
        ? `<div class="medal g${e.grade}"><span class="emblem">${icon(hasIcon(e.icon) ? e.icon : 'trophy')}</span><b>${esc(e.name)}</b><em>${GRADE_NAMES[e.grade]}，达成 ${got[id]} 次</em><p class="story">${esc(e.text.replace(/\{(\w+)\}/g, (m, k) => GALLERY_WORDS[k] || '你'))}</p></div>`
        : `<div class="medal locked g${e.grade}"><span class="emblem">${icon('lock')}</span><b>未解锁</b><em>${GRADE_NAMES[e.grade]}结局</em><p class="story">换一种活法，也许就能遇见它。</p></div>`,
    )
    .join('')}</div></div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
});

// ───────────── 精灵图鉴 ─────────────
function hexChart(stats) {
  const cx = 90, cy = 90, R = 64;
  const ang = (i) => ((-90 + i * 60) * Math.PI) / 180;
  const pt = (i, r) => `${(cx + Math.cos(ang(i)) * r).toFixed(1)},${(cy + Math.sin(ang(i)) * r).toFixed(1)}`;
  const ring = (k) => Array.from({ length: 6 }, (_, i) => pt(i, R * k)).join(' ');
  const poly = stats.map((v, i) => pt(i, R * Math.min(1, v / 140))).join(' ');
  const labels = STAT_LABELS.map((l, i) => {
    const [x, y] = pt(i, R + 16).split(',');
    return `<text x="${x}" y="${Number(y) + 4}" text-anchor="middle">${l}</text>`;
  }).join('');
  return `<svg class="hexchart" viewBox="0 0 180 180" aria-hidden="true">
    <g fill="none" stroke="#1D2342" stroke-opacity=".18" stroke-width="1.5"><polygon points="${ring(1)}"/><polygon points="${ring(2 / 3)}"/><polygon points="${ring(1 / 3)}"/></g>
    <polygon points="${poly}" fill="rgba(239,62,46,.32)" stroke="#EF3E2E" stroke-width="3" stroke-linejoin="round"/>
    <g font-family="Smiley Sans Oblique, sans-serif" font-size="12" fill="#39405F">${labels}</g>
  </svg>`;
}

register('dex', (root, opts = {}) => {
  playMusic(app.run && !app.run.ending && opts.back === 'journey' ? 'journey' : 'title');
  const meta = app.meta;
  let all = false;
  function render() {
    root.innerHTML = `${bar('宝可梦图鉴', { meta: `收服 ${meta.dexCaught.length} / ${SPECIES_LIST.length}` })}
    <div class="page">
      <label class="dex-toggle"><input type="checkbox" ${all ? 'checked' : ''} data-all>显示全部（会剧透，换图时用来核对文件名）</label>
      <div class="dex">${SPECIES_LIST.map((s) => {
        const seen = all || meta.dexSeen.includes(s.id) || meta.dexCaught.includes(s.id);
        const caught = meta.dexCaught.includes(s.id);
        return `<button class="dex-cell ${seen ? '' : 'unknown'}" data-sp="${s.id}" ${seen ? '' : 'disabled'}>
          <span class="no">No.${s.id}</span>${caught ? `<span class="got">${ballArt('ball')}</span>` : ''}
          <span class="orb" style="--bg:${seen ? monBg(s.id) : 'var(--mist)'}">${spriteImg(s.id)}</span>
          <b>${seen ? esc(s.name) : '？？？'}</b>
          ${seen ? `<span class="types">${s.types.map((t) => typeChip(t, { small: true })).join('')}</span>` : ''}
        </button>`;
      }).join('')}</div>
    </div>`;
    root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
    root.querySelector('[data-all]').onchange = (e) => {
      all = e.target.checked;
      render();
    };
    root.querySelectorAll('.dex-cell[data-sp]').forEach((b) => (b.onclick = () => dexDetail(b.dataset.sp)));
  }
  render();
});

function dexDetail(sp) {
  const s = SPECIES[sp];
  const chain = [];
  const walk = (id) => {
    chain.push(id);
    for (const e of evoList(SPECIES[id])) walk(e.to);
  };
  walk(baseOf(sp));
  const evoText = (id) => {
    const p = prevOf(id);
    if (!p) return '最初形态';
    const e = evoList(SPECIES[p]).find((x) => x.to === id);
    return e.item ? `用${ITEMS[e.item].name}` : `第${e.at}枚徽章后`;
  };
  const ls = learnset(sp);
  sheet(
    `No.${sp} ${s.name}`,
    `<div class="dd-head">
      <span class="orb" style="--bg:${monBg(sp)}">${spriteImg(sp, { size: 'm', eager: true })}</span>
      <div><span class="no">No.${sp}${s.legendary ? '　传说宝可梦' : ''}</span><h3>${esc(s.name)}</h3><div>${typeBadges(sp)}</div>
      <p class="file-note">图片文件：sprites/${sp}.png${hasCustomSprite(sp) ? '' : '（还没有图片）'}</p></div>
    </div>
    <p class="story dd-desc">${esc(s.desc)}</p>
    <div class="dd-grid">${hexChart(s.stats)}<div class="statlist">${s.stats.map((v, i) => `<div><span>${STAT_LABELS[i]}</span><b>${v}</b><i style="width:${Math.min(100, (v / 140) * 100)}%"></i></div>`).join('')}</div></div>
    ${chain.length > 1 ? `<h4 class="dd-h">${icon('sparkle')}进化</h4><div class="evo-line">${chain.map((id, i) => `${i ? `<span class="evo-arrow">${icon('arrow')}</span>` : ''}<div class="evo-node ${id === sp ? 'on' : ''}">${spriteImg(id)}<span>${esc(SPECIES[id].name)}</span><small>${esc(evoText(id))}</small></div>`).join('')}</div>` : ''}
    <h4 class="dd-h">${icon('book')}会学的招式</h4>
    <div class="learn">${ls.map(([m, t]) => `<span class="mv" style="--tc:${TYPES[MOVES[m].type].color}"><span class="dot">${typeGlyph(MOVES[m].type)}</span>${esc(MOVES[m].name)}<small>${t === 0 ? '初始' : `徽章${t}`}</small></span>`).join('')}</div>
    <p class="file-note">出没地点：${s.habitats.length ? s.habitats.map((h) => HAB[h] || h).join('、') : '野外不会出现'}；${s.regions === 'all' ? '各个地区都有' : s.regions.map((r) => REGION_SHORT[r] + '地区').join('、')}</p>`,
  );
}

// ───────────── 名人堂 ─────────────
function champCard(c, mine = false) {
  const team = (c.team || []).map((m, i) => ({ u: 'x' + i, sp: m.sp, s: m.shiny ? 1 : 0, e: 0 }));
  return `<article class="champ ${mine ? 'mine' : ''}">
    <div class="champ-head"><b>${esc(c.name)}</b><span>${REGION_SHORT[c.region] || ''}冠军${c.id ? `　#${esc(c.id)}` : ''}</span></div>
    ${c.motto ? `<p class="story">「${esc(c.motto)}」</p>` : ''}
    ${partyRow(team, undefined, { names: false })}
    ${c.challenges != null ? `<div class="champ-rec"><span>被挑战 <b>${c.challenges}</b> 次</span><span>守住 <b>${c.defenses}</b> 次</span></div>` : ''}
  </article>`;
}

register('hall', (root, opts = {}) => {
  playMusic(app.run && !app.run.ending && opts.back === 'journey' ? 'journey' : 'title');
  root.innerHTML = `${bar('名人堂')}
  <div class="page">
    <h3 class="sec">${icon('portal')}我派出的队伍</h3><div class="champs" id="mine"><p class="empty-note">读取中……</p></div>
    <h3 class="sec">${icon('trophy')}最近的冠军</h3><div class="champs" id="recent"><p class="empty-note">读取中……</p></div>
  </div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
  const mineEl = root.querySelector('#mine');
  const recentEl = root.querySelector('#recent');
  const ids = (app.meta.myChampions || []).map((x) => x.id);
  if (!ids.length) mineEl.innerHTML = '<p class="empty-note">成为冠军以后，可以把队伍派到其他玩家的世界里去。</p>';
  else
    fetchByIds(ids)
      .then((list) => (mineEl.innerHTML = list.length ? list.map((c) => champCard(c, true)).join('') : '<p class="empty-note">暂时查不到这些队伍的数据。</p>'))
      .catch(() => (mineEl.innerHTML = '<p class="empty-note">连不上服务器，稍后再来看看。</p>'));
  fetchRecent()
    .then((list) => (recentEl.innerHTML = list.length ? list.map((c) => champCard(c)).join('') : '<p class="empty-note">还没有人派出队伍。当上冠军后，你可以做第一个。</p>'))
    .catch(() => (recentEl.innerHTML = '<p class="empty-note">名人堂需要联网，部署到 Cloudflare 以后就能看到。</p>'));
});

// ───────────── 成就 ─────────────
register('achievements', (root, opts = {}) => {
  playMusic('title');
  const got = app.meta.achievements || {};
  const n = ACHIEVEMENTS.filter((a) => got[a.id]).length;
  root.innerHTML = `${bar('成就', { meta: `${n} / ${ACHIEVEMENTS.length}` })}
  <div class="page"><div class="medals">${ACHIEVEMENTS.map((a) => {
    if (got[a.id]) return `<div class="medal g${a.grade || 0}"><span class="emblem">${icon(hasIcon(a.icon) ? a.icon : 'medal')}</span><b>${esc(a.name)}</b><em>${GRADE_NAMES[a.grade || 0]}</em><p class="story">${esc(a.desc)}</p></div>`;
    if (a.hidden) return `<div class="medal locked g${a.grade || 0}"><span class="emblem">${icon('lock')}</span><b>？？？</b><em>隐藏成就</em><p class="story">${esc(a.hint ? `提示：${a.hint}` : '还没有人告诉过你这件事。')}</p></div>`;
    return `<div class="medal locked g${a.grade || 0}"><span class="emblem">${icon('lock')}</span><b>${esc(a.name)}</b><em>${GRADE_NAMES[a.grade || 0]}</em><p class="story">${esc(a.desc)}</p></div>`;
  }).join('')}</div></div>`;
  root.querySelector('[data-back]').onclick = () => go(opts.back || 'title');
});

export { clearRun };
