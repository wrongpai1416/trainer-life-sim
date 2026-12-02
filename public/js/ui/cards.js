// 「队伍卡片」：一句话标题（名牌）+ 六格精灵栏 + 正文 + 选项
import { SPECIES } from '../data/species.js';
import { TYPES } from '../data/types.js';
import { spriteImg } from './sprite.js';
import { icon, hasIcon, KIND_ICON } from './icons.js';
import { typeChip } from './art.js';
import { esc, rich } from './dom.js';

/** 颜色和白色混合（amt 越大越白） */
export function tint(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(c + (255 - c) * amt);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** 精灵格子的底色：按属性对角拼色 */
export function monBg(sp) {
  const s = SPECIES[sp];
  if (!s) return 'var(--cloud)';
  const a = TYPES[s.types[0]].color;
  const b = TYPES[s.types[1] || s.types[0]].color;
  return `linear-gradient(135deg, ${tint(a, 0.55)} 0 50%, ${tint(b, s.types[1] ? 0.55 : 0.72)} 50% 100%)`;
}

export function typeBadges(sp) {
  return SPECIES[sp].types.map((t) => typeChip(t)).join('');
}

const STAMP = { add: ['s-new', '新'], evo: ['s-evo', '进化'], hatch: ['s-hatch', '孵化'], gone: ['s-gone', '离队'] };
export function stamp(kind, text, cls = '') {
  const [c, t] = STAMP[kind] || ['', text];
  return `<i class="stamp ${c} ${cls}" aria-hidden="true">${esc(text || t)}</i>`;
}

function slot(m, mark, { names }) {
  const name = m.e ? '精灵蛋' : SPECIES[m.sp].name;
  const bg = m.e ? 'linear-gradient(135deg,#fff7e0 0 50%,#f6ecd0 50%)' : monBg(m.sp);
  const cls = ['slot', mark === 'gone' ? 'gone' : '', m.s && !m.e ? 'shiny' : ''].join(' ');
  return `<div class="${cls}">
    <div class="slot-box" style="--bg:${bg}">${spriteImg(m.sp, { shiny: m.s, egg: m.e })}</div>
    ${m.s && !m.e ? `<span class="shine">${icon('sparkle')}</span>` : ''}
    ${mark ? stamp(mark) : ''}
    ${names ? `<span class="slot-name">${esc(name)}</span>` : ''}
  </div>`;
}

/** 六格队伍栏。party: [{u,sp,s,e}]，diff: {add, gone, evo, hatch} */
export function partyRow(party, diff = { add: [], gone: [], evo: [], hatch: [] }, { names = true } = {}) {
  const out = party.map((m) => {
    const mark = diff.add.includes(m.u) ? 'add' : diff.evo.includes(m.u) ? 'evo' : diff.hatch.includes(m.u) ? 'hatch' : '';
    return slot(m, mark, { names });
  });
  for (const g of (diff.gone || []).slice(0, 6 - out.length)) out.push(slot({ u: 'g', sp: g.sp, s: g.s, e: g.e }, 'gone', { names }));
  while (out.length < 6) out.push(`<div class="slot empty"><div class="slot-box">${icon('ball')}</div>${names ? '<span class="slot-name">&nbsp;</span>' : ''}</div>`);
  return `<div class="party">${out.join('')}</div>`;
}

/** 章节路牌 */
function routeSign(c) {
  const m = c.meta || {};
  return `<div class="route" data-n="${c.n}">
    <div class="route-board">
      <span class="route-no">${m.no || ''}</span>
      <div class="route-name">${esc(m.route || c.title)}</div>
      ${m.town ? `<div class="route-to">${esc(m.place || '')}${icon('arrow')}${esc(m.town)}</div>` : ''}
    </div>
    <i class="route-post l"></i><i class="route-post r"></i>
  </div>
  <p class="route-note">${rich(c.text)}</p>`;
}

/** 一张卡片 */
export function cardHtml(c, { pending = null } = {}) {
  if (c.kind === 'chapter') return `<section class="chapter" data-n="${c.n}">${routeSign(c)}</section>`;
  const ic = hasIcon(c.icon) ? c.icon : KIND_ICON[c.kind] || 'mapPin';
  const tone = c.tone && TYPES[c.tone] ? `--tone:${TYPES[c.tone].color};` : '';
  const live = pending && pending.card === c.n;
  const choices = c.choices
    ? `<div class="choices">${c.choices
        .map((ch) => {
          const chosen = c.chosen === ch.key;
          const can = live && pending.type === 'choice' && !ch.disabled;
          const cls = ['choice', ch.tag === '结局' ? 'is-ending' : '', ch.tag === '战斗' ? 'is-battle' : '', ch.tag === '暗面' ? 'is-dark' : '', chosen ? 'is-chosen' : '', c.chosen && !chosen ? 'is-faded' : ''].join(' ');
          return `<button class="${cls}" data-choice="${esc(ch.key)}" ${can ? '' : 'disabled'}>${ch.tag ? `<em class="ctag">${esc(ch.tag)}</em>` : ''}<span class="c-main">${rich(ch.label)}${ch.note ? `<small>${esc(ch.note)}</small>` : ''}</span></button>`;
        })
        .join('')}</div>`
    : '';
  const battleBtn = c.battle && live && pending.type === 'battle' ? `<button class="btn battle-go slant" data-battle="1"><span class="un">${icon('swords')}开始战斗</span></button>` : '';
  const hasParty = c.party && (c.party.length || (c.diff && c.diff.gone && c.diff.gone.length));
  return `<article class="card k-${esc(c.kind)}" data-n="${c.n}" style="${tone}">
    <header class="card-head"><span class="card-tab">${icon(ic)}</span><h3 class="card-title">${rich(c.title)}</h3>${c.tag ? `<span class="card-tag">${esc(c.tag)}</span>` : ''}</header>
    ${hasParty ? partyRow(c.party, c.diff) : ''}
    ${c.text ? `<p class="story">${rich(c.text)}</p>` : ''}
    ${choices}${battleBtn}
  </article>`;
}

export function hpColor(f) {
  return f > 0.5 ? 'g' : f > 0.2 ? 'y' : 'r';
}

export function bondHearts(b) {
  const n = b >= 90 ? 5 : b >= 70 ? 4 : b >= 50 ? 3 : b >= 30 ? 2 : b >= 10 ? 1 : 0;
  let h = '';
  for (let i = 0; i < 5; i++) h += `<span class="${i < n ? 'on' : 'off'}">${icon('heart')}</span>`;
  return `<span class="bond" title="羁绊 ${b}">${h}</span>`;
}
