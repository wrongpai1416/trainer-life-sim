// 「队伍卡片」：一句话标题 + 六格精灵栏 + 正文
import { SPECIES } from '../data/species.js';
import { TYPES } from '../data/types.js';
import { spriteImg } from './sprite.js';
import { esc, rich } from './dom.js';

export function typeBadge(t) {
  return `<span class="type" style="--tc:${TYPES[t].color}">${TYPES[t].name}</span>`;
}

export function typeBadges(sp) {
  return SPECIES[sp].types.map(typeBadge).join('');
}

/** 六格队伍栏。party: 卡片快照 [{u,sp,s,e}]，diff: {add, gone, evo, hatch} */
export function partyRow(party, diff = { add: [], gone: [], evo: [], hatch: [] }, { names = true } = {}) {
  const slots = [];
  for (const m of party) {
    const st = diff.add.includes(m.u) ? 'is-new' : diff.evo.includes(m.u) ? 'is-evo' : diff.hatch.includes(m.u) ? 'is-hatch' : '';
    const badge = st === 'is-new' ? 'NEW' : st === 'is-evo' ? '进化' : st === 'is-hatch' ? '孵化' : '';
    const name = m.e ? '精灵蛋' : SPECIES[m.sp].name;
    slots.push(`<div class="slot ${st} ${m.s ? 'is-shiny' : ''}">${spriteImg(m.sp, { shiny: m.s, egg: m.e })}${badge ? `<i class="slot-badge">${badge}</i>` : ''}${names ? `<span class="slot-name">${esc(name)}</span>` : ''}</div>`);
  }
  const room = 6 - slots.length;
  const gone = (diff.gone || []).slice(0, room);
  for (const g of gone) {
    slots.push(`<div class="slot is-gone">${spriteImg(g.sp, { shiny: g.s, egg: g.e })}<i class="slot-badge">离队</i>${names ? `<span class="slot-name">${esc(g.e ? '精灵蛋' : SPECIES[g.sp].name)}</span>` : ''}</div>`);
  }
  while (slots.length < 6) slots.push('<div class="slot empty"><span class="ball-mark"></span></div>');
  return `<div class="party-row">${slots.join('')}</div>`;
}

const KIND_CLASS = {
  chapter: 'k-chapter', gym: 'k-gym', badge: 'k-badge', rival: 'k-rival', villain: 'k-villain', legend: 'k-legend',
  league: 'k-league', ending: 'k-ending', npc: 'k-npc', evolve: 'k-evolve', life: 'k-life', starter: 'k-starter',
  legacy: 'k-legacy', manage: 'k-manage', trainer: 'k-trainer',
};

/** 一张卡片。live: 是否是最新一张（会显示选项按钮） */
export function cardHtml(c, { live = false, pending = null } = {}) {
  if (c.kind === 'chapter') {
    return `<div class="card k-chapter" data-n="${c.n}"><div class="chapter-line"><span>${esc(c.title)}</span></div><p class="chapter-text">${rich(c.text)}</p></div>`;
  }
  const choices = c.choices
    ? `<div class="choices">${c.choices
        .map((ch) => {
          const chosen = c.chosen === ch.key;
          const canClick = pending && pending.type === 'choice' && pending.card === c.n && !ch.disabled;
          const cls = ['choice', ch.tag === '结局' ? 'is-ending' : '', ch.tag === '战斗' ? 'is-battle' : '', ch.tag === '暗面' ? 'is-dark' : '', chosen ? 'is-chosen' : '', c.chosen && !chosen ? 'is-faded' : '', ch.disabled ? 'is-disabled' : ''].join(' ');
          return `<button class="${cls}" data-choice="${esc(ch.key)}" ${canClick ? '' : 'disabled'}>${ch.tag ? `<em class="ctag">${esc(ch.tag)}</em>` : ''}<span>${rich(ch.label)}</span>${ch.note ? `<small>${esc(ch.note)}</small>` : ''}</button>`;
        })
        .join('')}</div>`
    : '';
  const battleBtn = c.battle && pending && pending.type === 'battle' && pending.card === c.n ? `<button class="btn red big battle-go" data-battle="1">⚔️ 开始战斗</button>` : '';
  return `<article class="card ${KIND_CLASS[c.kind] || ''}" data-n="${c.n}">
    <header class="card-head">${c.icon ? `<span class="card-icon">${c.icon}</span>` : ''}<h3 class="card-title">${rich(c.title)}</h3>${c.tag ? `<span class="card-tag">${esc(c.tag)}</span>` : ''}</header>
    ${c.party && (c.party.length || (c.diff && c.diff.gone && c.diff.gone.length)) ? partyRow(c.party, c.diff) : ''}
    ${c.text ? `<p class="card-text">${rich(c.text)}</p>` : ''}
    ${choices}${battleBtn}
  </article>`;
}

export function hpColor(f) {
  return f > 0.5 ? 'g' : f > 0.2 ? 'y' : 'r';
}

export function bondHearts(b) {
  const n = b >= 90 ? 5 : b >= 70 ? 4 : b >= 50 ? 3 : b >= 30 ? 2 : b >= 10 ? 1 : 0;
  return `<span class="hearts" title="羁绊 ${b}">${'♥'.repeat(n)}<s>${'♥'.repeat(5 - n)}</s></span>`;
}
