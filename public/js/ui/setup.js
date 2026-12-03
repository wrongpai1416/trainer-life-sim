// 开局：名字 + 出生地区 → 天赋十连抽 → 分配属性 / 选择前世伙伴
import { REGION_LIST } from '../data/regions.js';
import { TALENTS, GRADE_NAMES, GRADE_WEIGHTS, ATTRS } from '../data/talents.js';
import { SPECIES } from '../data/species.js';
import { newRun } from '../core/game.js';
import { saveRun } from '../core/store.js';
import { buildNpcPool } from '../core/api.js';
import { spriteImg } from './sprite.js';
import { stamp } from './cards.js';
import { icon } from './icons.js';
import { ballArt, regionArt } from './art.js';
import { esc, toast } from './dom.js';
import { app, go, register } from './app.js';
import { sfx } from './sound.js';
import { playMusic } from './music.js';

const NAMES = ['阿杰', '小鱼', '团子', '阿星', '小满', '十一', '阿木', '林檎', '小葵', '夏天', '橘子', '一一', '小白', '阿乐', '青柠', '可可', '阿远', '南风', '小七', '豆包'];
const POINTS = 20;
const ATTR_KEYS = ['courage', 'wisdom', 'charm', 'luck'];

function drawTalents(hasLegacy2) {
  const pool = TALENTS.filter((t) => !t.requires || (t.requires === 'legacy2' && hasLegacy2));
  const out = [];
  let guard = 0;
  const total = GRADE_WEIGHTS.reduce((a, b) => a + b, 0);
  while (out.length < 10 && guard++ < 500) {
    let r = Math.random() * total;
    let g = 0;
    while (g < GRADE_WEIGHTS.length - 1 && r >= GRADE_WEIGHTS[g]) r -= GRADE_WEIGHTS[g++];
    const cand = pool.filter((t) => t.grade === g && !out.includes(t));
    if (cand.length) out.push(cand[Math.floor(Math.random() * cand.length)]);
  }
  return out;
}

/** 四项属性的菱形雷达图 */
function quadChart(a) {
  const c = 100;
  const R = 70;
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const pts = (k) => dirs.map(([x, y]) => `${c + x * R * k},${c + y * R * k}`).join(' ');
  const v = ATTR_KEYS.map((key, i) => {
    const k = Math.min(1, (a[key] || 0) / 10);
    const [x, y] = dirs[i];
    return `${c + x * R * k},${c + y * R * k}`;
  }).join(' ');
  const lab = [[c, 20, 'middle'], [182, c + 5, 'end'], [c, 192, 'middle'], [18, c + 5, 'start']];
  return `<svg class="radar" viewBox="0 0 200 200" aria-hidden="true">
    <g fill="none" stroke="#1D2342" stroke-opacity=".16" stroke-width="1.5"><polygon points="${pts(1)}"/><polygon points="${pts(0.75)}"/><polygon points="${pts(0.5)}"/><polygon points="${pts(0.25)}"/><path d="M${c} ${c - R}V${c + R}M${c - R} ${c}H${c + R}"/></g>
    <polygon points="${v}" fill="rgba(255,210,31,.75)" stroke="#1D2342" stroke-width="3" stroke-linejoin="round"/>
    <g font-family="Smiley Sans Oblique, sans-serif" font-size="15" fill="#1D2342">${ATTR_KEYS.map((k, i) => `<text x="${lab[i][0]}" y="${lab[i][1]}" text-anchor="${lab[i][2]}">${ATTRS[k].name} ${a[k]}</text>`).join('')}</g>
  </svg>`;
}

register('setup', (root) => {
  playMusic('title');
  const meta = app.meta;
  const st = {
    step: 1,
    name: meta.lastName || NAMES[Math.floor(Math.random() * NAMES.length)],
    gender: 'male',
    region: REGION_LIST[0].id,
    talents: null,
    picked: [],
    redraws: 1,
    fresh: false,
    attrs: { courage: 5, wisdom: 5, charm: 5, luck: 5 },
    legacy: [],
  };

  function shell(title, body, cta) {
    root.innerHTML = `<header class="topbar"><button class="icon-btn inv" data-back aria-label="返回">${icon('back')}</button><h2>${title}</h2><span class="steps" aria-label="第${st.step}步，共3步">${[1, 2, 3].map((i) => `<i class="${i <= st.step ? 'on' : ''}"></i>`).join('')}</span></header>
      <section class="setup-body step-${st.step}">${body}</section>
      <footer class="foot-cta">${cta}</footer>`;
    root.querySelector('[data-back]').onclick = () => {
      if (st.step === 1) go('title');
      else {
        st.step--;
        render();
      }
    };
  }

  function render() {
    if (st.step === 1) step1();
    else if (st.step === 2) step2();
    else step3();
  }

  // ── 第一步：名字、性别和地区 ──
  // 地区地图存在 public/maps/<地区>.png（帕底亚是 jpg）
  const MAP_EXT = { paldea: 'jpg' };
  const mapSrc = (id) => `maps/${id}.${MAP_EXT[id] || 'png'}`;

  function step1() {
    const r = REGION_LIST.find((x) => x.id === st.region) || REGION_LIST[0];
    const idx = REGION_LIST.indexOf(r);
    const shift = (d) => {
      st.region = REGION_LIST[(idx + d + REGION_LIST.length) % REGION_LIST.length].id;
      sfx('tap');
      render();
    };
    shell(
      '新的人生',
      `<div class="setup-col"><label class="field" for="nm">训练家的名字<small>最多 8 个字</small></label>
      <div class="name-row"><input class="input" id="nm" maxlength="8" value="${esc(st.name)}" autocomplete="off"><button class="icon-btn" data-dice aria-label="换一个名字">${icon('refresh')}</button></div>
      <p class="field">性别<small>有些剧情会看这个</small></p>
      <div class="gender-row">
        <button class="gender-pick ${st.gender === 'male' ? 'on' : ''}" data-g="male" aria-pressed="${st.gender === 'male'}">${icon('male')}<span>男</span></button>
        <button class="gender-pick ${st.gender === 'female' ? 'on' : ''}" data-g="female" aria-pressed="${st.gender === 'female'}">${icon('female')}<span>女</span></button>
      </div></div>
      <div class="setup-col"><p class="field">出生在哪个地区<small>左右切换</small></p>
      <div class="map-carousel">
        <button class="icon-btn map-nav" data-prev aria-label="上一个地区">${icon('back')}</button>
        <div class="map-stage" style="--rc:${r.color}">
          <img class="map-img" src="${mapSrc(r.id)}" alt="${esc(r.name)}的地图">
          <span class="map-badge">${esc(r.name)}</span>
        </div>
        <button class="icon-btn map-nav" data-next aria-label="下一个地区">${icon('arrow')}</button>
      </div>
      <div class="region-info story" style="--rc:${r.color}">
        <div class="region-title"><b>${esc(r.name)}</b><span class="poster-home">${esc(r.home)}</span></div>
        <p class="poster-desc">${esc(r.desc)}</p>
        <div class="poster-mons">${r.starters.map((sp) => `<span>${spriteImg(sp)}</span>`).join('')}</div>
        <div class="map-dots">${REGION_LIST.map((x) => `<i class="${x.id === r.id ? 'on' : ''}"></i>`).join('')}</div>
      </div></div>`,
      `<button class="btn primary slant" data-next><span class="un">下一步：抽天赋${icon('arrow')}</span></button>`,
    );
    const nm = root.querySelector('#nm');
    nm.oninput = () => (st.name = nm.value.trim());
    root.querySelector('[data-dice]').onclick = () => {
      st.name = NAMES[Math.floor(Math.random() * NAMES.length)];
      nm.value = st.name;
    };
    root.querySelectorAll('[data-g]').forEach((b) =>
      (b.onclick = () => {
        st.gender = b.dataset.g;
        sfx('stamp');
        render();
      }),
    );
    root.querySelector('[data-prev]').onclick = () => shift(-1);
    root.querySelector('.map-carousel [data-next]').onclick = () => shift(1);
    root.querySelector('.foot-cta [data-next]').onclick = () => {
      st.name = (nm.value || '').trim().slice(0, 8) || NAMES[0];
      st.step = 2;
      render();
    };
  }

  // ── 第二步：天赋 ──
  function step2() {
    const hasL2 = meta.legacy.length >= 2;
    const body = !st.talents
      ? `<div class="gacha">${ballArt('masterball')}<p class="story">每一世的天赋都不一样。从十个里挑三个带走。</p><button class="btn primary slant" data-draw data-sfx="none"><span class="un">${icon('sparkle')}天赋十连抽</span></button></div>`
      : `<div class="pick-count"><span>挑三个带走</span><span><b>${st.picked.length}</b> / 3</span></div>
        <div class="talents">${st.talents
          .map((t, i) => {
            const on = st.picked.includes(t.id);
            return `<button class="talent g${t.grade} ${st.fresh ? 'flip' : ''} ${on ? 'on' : ''}" data-t="${t.id}" data-sfx="none" style="animation-delay:${i * 70}ms" aria-pressed="${on}"><span class="grade">${GRADE_NAMES[t.grade]}</span><b>${esc(t.name)}</b><span>${esc(t.desc)}</span>${on ? stamp('', '带走', 's-new') : ''}</button>`;
          })
          .join('')}</div>
        ${st.redraws > 0 ? `<p style="margin:16px 0 0"><button class="btn small" data-redraw data-sfx="none">${icon('refresh')}不满意，重抽一次</button></p>` : ''}`;
    shell('天赋', body, `<button class="btn primary slant" data-next ${st.talents && st.picked.length === 3 ? '' : 'disabled'}><span class="un">下一步：分配属性${icon('arrow')}</span></button>`);
    const draw = () => {
      st.talents = drawTalents(hasL2);
      st.picked = [];
      st.fresh = true;
      render();
      st.fresh = false;
      // 十张卡依次翻开（和 .talent.flip 的 70ms 间隔对齐），抽到最高档的再响一声
      sfx('draw');
      st.talents.forEach((t, i) => sfx('flip', 0.08 + i * 0.07));
      const top = st.talents.findIndex((t) => t.grade === 3);
      if (top >= 0) sfx('rare', 0.25 + top * 0.07);
    };
    root.querySelector('[data-draw]')?.addEventListener('click', draw);
    root.querySelector('[data-redraw]')?.addEventListener('click', () => {
      st.redraws--;
      draw();
    });
    root.querySelectorAll('[data-t]').forEach((b) =>
      (b.onclick = () => {
        const id = b.dataset.t;
        if (st.picked.includes(id)) {
          st.picked = st.picked.filter((x) => x !== id);
          sfx('back');
        } else if (st.picked.length < 3) {
          st.picked.push(id);
          sfx('stamp');
        } else {
          sfx('back');
          return toast('最多带走三个天赋', 'lock');
        }
        render();
      }),
    );
    root.querySelector('[data-next]').onclick = () => {
      if (st.picked.length !== 3) return;
      st.step = 3;
      render();
    };
  }

  // ── 第三步：属性 + 前世伙伴 ──
  function step3() {
    const used = Object.values(st.attrs).reduce((a, b) => a + b, 0);
    const left = POINTS - used;
    const maxLegacy = st.picked.includes('reborn') ? 2 : 1;
    const legacyHtml = meta.legacy.length
      ? `<p class="field">前世的伙伴<small>可选，最多 ${maxLegacy} 只，会以幼年形态陪你出发</small></p>
        <div class="legacy-row">${meta.legacy
          .filter((sp) => SPECIES[sp])
          .map((sp) => `<button class="legacy ${st.legacy.includes(sp) ? 'on' : ''}" data-l="${sp}" data-sfx="none" aria-pressed="${st.legacy.includes(sp)}">${spriteImg(sp)}<span>${esc(SPECIES[sp].name)}</span>${st.legacy.includes(sp) ? stamp('', '同行', 's-new') : ''}</button>`)
          .join('')}</div>`
      : `<p class="field">前世的伙伴</p><p class="empty-note">当上冠军以后，队伍里有进化形态的宝可梦会记住你。下一世可以带着它的幼年形态出发。</p>`;
    shell(
      '属性',
      `<div class="setup-col"><div class="attr-wrap">
        ${quadChart(st.attrs)}
        <div class="points">还能分配<b class="${left ? 'left' : ''}">${left}</b>点</div>
        ${ATTR_KEYS.map(
          (k) => `<div class="attr"><div><b>${ATTRS[k].name}</b><small>${ATTRS[k].desc}</small></div>
          <div class="stepper"><button class="icon-btn" data-a="${k}" data-d="-1" aria-label="减少${ATTRS[k].name}">${icon('minus')}</button><output>${st.attrs[k]}</output><button class="icon-btn" data-a="${k}" data-d="1" aria-label="增加${ATTRS[k].name}">${icon('plus')}</button></div></div>`,
        ).join('')}
        <p><button class="btn small" data-rand>${icon('refresh')}随机分配</button></p>
      </div></div>
      <div class="setup-col">${legacyHtml}</div>`,
      `<button class="btn primary slant" data-go ${left === 0 ? '' : 'disabled'}><span class="un">${left === 0 ? `${icon('play')}开始新的人生` : `还有 ${left} 点没分配`}</span></button>`,
    );
    root.querySelectorAll('[data-a]').forEach((b) =>
      (b.onclick = () => {
        const k = b.dataset.a;
        const d = Number(b.dataset.d);
        const v = st.attrs[k] + d;
        if (v < 0 || v > 10 || (d > 0 && left <= 0)) return;
        st.attrs[k] = v;
        render();
      }),
    );
    root.querySelector('[data-rand]').onclick = () => {
      const a = { courage: 0, wisdom: 0, charm: 0, luck: 0 };
      let n = POINTS;
      while (n > 0) {
        const k = ATTR_KEYS[Math.floor(Math.random() * 4)];
        if (a[k] < 10) {
          a[k]++;
          n--;
        }
      }
      st.attrs = a;
      render();
    };
    root.querySelectorAll('[data-l]').forEach((b) =>
      (b.onclick = () => {
        const sp = b.dataset.l;
        const had = st.legacy.includes(sp);
        if (had) st.legacy = st.legacy.filter((x) => x !== sp);
        else if (st.legacy.length < maxLegacy) st.legacy.push(sp);
        else st.legacy = [...st.legacy.slice(1), sp];
        sfx(had ? 'back' : 'stamp');
        render();
      }),
    );
    root.querySelector('[data-go]').onclick = async (e) => {
      const btn = e.currentTarget;
      if (left !== 0) return;
      btn.disabled = true;
      btn.querySelector('.un').textContent = '正在投胎……';
      const npcPool = await buildNpcPool();
      const run = newRun({ name: st.name, gender: st.gender, region: st.region, talents: st.picked, attrs: st.attrs, legacy: st.legacy, npcPool, pastSelves: meta.pastSelves || [] });
      app.run = run;
      saveRun(run);
      go('journey', { fresh: true });
    };
  }

  render();
});
