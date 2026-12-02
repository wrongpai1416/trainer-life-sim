// 开局：名字 + 地区 → 天赋十连抽 → 分配属性 / 选择传承
import { REGION_LIST, REGIONS } from '../data/regions.js';
import { TALENTS, GRADE_NAMES, GRADE_WEIGHTS, ATTRS } from '../data/talents.js';
import { SPECIES } from '../data/species.js';
import { newRun } from '../core/game.js';
import { saveRun } from '../core/store.js';
import { buildNpcPool } from '../core/api.js';
import { spriteImg } from './sprite.js';
import { typeBadges } from './cards.js';
import { esc, toast } from './dom.js';
import { app, go, register } from './app.js';

const NAMES = ['阿杰', '小鱼', '团子', '阿星', '小满', '十一', '阿木', '林檎', '小葵', '夏天', '橘子', '一一', '小白', '阿乐', '青柠', '可可', '阿远', '南风', '小七', '豆包'];
const POINTS = 20;

function drawTalents(hasLegacy2) {
  const pool = TALENTS.filter((t) => !t.requires || (t.requires === 'legacy2' && hasLegacy2));
  const out = [];
  let guard = 0;
  while (out.length < 10 && guard++ < 500) {
    const r = Math.random() * GRADE_WEIGHTS.reduce((a, b) => a + b, 0);
    let acc = 0;
    let g = 0;
    for (; g < GRADE_WEIGHTS.length; g++) {
      acc += GRADE_WEIGHTS[g];
      if (r < acc) break;
    }
    const cand = pool.filter((t) => t.grade === g && !out.includes(t));
    if (!cand.length) continue;
    out.push(cand[Math.floor(Math.random() * cand.length)]);
  }
  return out;
}

register('setup', (root) => {
  const meta = app.meta;
  const st = {
    step: 1,
    name: meta.lastName || NAMES[Math.floor(Math.random() * NAMES.length)],
    region: REGION_LIST[0].id,
    talents: null,
    picked: [],
    redraws: 1,
    fresh: false,
    attrs: { courage: 5, wisdom: 5, charm: 5, luck: 5 },
    legacy: [],
  };

  function render() {
    if (st.step === 1) step1();
    else if (st.step === 2) step2();
    else step3();
  }

  function shell(title, body, footer) {
    root.innerHTML = `<div class="setup">
      <header class="topbar"><button class="icon-btn" data-back>‹</button><h2>${title}</h2><span class="step">${st.step}/3</span></header>
      <section class="setup-body">${body}</section>
      <footer class="setup-foot">${footer}</footer>
    </div>`;
    root.querySelector('[data-back]').onclick = () => {
      if (st.step === 1) go('title');
      else {
        st.step--;
        render();
      }
    };
  }

  // ───── 第一步：名字和地区 ─────
  function step1() {
    shell(
      '新的人生',
      `<label class="field-label">你的名字</label>
      <div class="name-row"><input class="input" id="nm" maxlength="8" value="${esc(st.name)}" placeholder="最多8个字"><button class="icon-btn dice" data-dice title="随机名字">🎲</button></div>
      <label class="field-label">出生的地区</label>
      <div class="region-grid">${REGION_LIST.map(
        (r) => `<button class="region-card ${st.region === r.id ? 'on' : ''}" data-r="${r.id}" style="--rc:${r.color}">
          <div class="rc-head"><b>${esc(r.name)}</b><span>${esc(r.home)}出身</span></div>
          <div class="rc-starters">${r.starters.map((sp) => spriteImg(sp)).join('')}</div>
          <p>${esc(r.desc)}</p>
        </button>`,
      ).join('')}</div>`,
      '<button class="btn red big" data-next>下一步：抽取天赋</button>',
    );
    const nm = root.querySelector('#nm');
    nm.oninput = () => (st.name = nm.value.trim());
    root.querySelector('[data-dice]').onclick = () => {
      st.name = NAMES[Math.floor(Math.random() * NAMES.length)];
      nm.value = st.name;
    };
    root.querySelectorAll('[data-r]').forEach((b) =>
      (b.onclick = () => {
        st.region = b.dataset.r;
        root.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    root.querySelector('[data-next]').onclick = () => {
      st.name = (nm.value || '').trim().slice(0, 8) || NAMES[0];
      st.step = 2;
      render();
    };
  }

  // ───── 第二步：天赋 ─────
  function step2() {
    const hasL2 = meta.legacy.length >= 2;
    const body = !st.talents
      ? `<div class="gacha-intro"><div class="gacha-ball"></div><p>每一段人生都有不同的天赋。<br>从十个天赋里选三个带走吧。</p><button class="btn red big" data-draw>天赋十连抽</button></div>`
      : `<p class="tip">已选 <b>${st.picked.length}</b> / 3</p>
        <div class="talent-grid">${st.talents
          .map((t, i) => `<button class="talent g${t.grade} ${st.fresh ? 'anim' : ''} ${st.picked.includes(t.id) ? 'on' : ''}" data-t="${t.id}" style="animation-delay:${i * 60}ms"><b>${esc(t.name)}</b><em>${GRADE_NAMES[t.grade]}</em><span>${esc(t.desc)}</span></button>`)
          .join('')}</div>
        ${st.redraws > 0 ? '<button class="btn ghost small" data-redraw>不满意？再抽一次（仅一次）</button>' : ''}`;
    shell('天赋', body, `<button class="btn red big" data-next ${st.talents && st.picked.length === 3 ? '' : 'disabled'}>下一步：分配属性</button>`);
    const draw = root.querySelector('[data-draw]');
    if (draw)
      draw.onclick = () => {
        st.talents = drawTalents(hasL2);
        st.picked = [];
        st.fresh = true;
        render();
        st.fresh = false;
      };
    const redraw = root.querySelector('[data-redraw]');
    if (redraw)
      redraw.onclick = () => {
        st.redraws--;
        st.talents = drawTalents(hasL2);
        st.picked = [];
        st.fresh = true;
        render();
        st.fresh = false;
      };
    root.querySelectorAll('[data-t]').forEach((b) =>
      (b.onclick = () => {
        const id = b.dataset.t;
        if (st.picked.includes(id)) st.picked = st.picked.filter((x) => x !== id);
        else if (st.picked.length < 3) st.picked.push(id);
        else toast('只能选三个天赋');
        render();
      }),
    );
    root.querySelector('[data-next]').onclick = () => {
      if (st.picked.length !== 3) return;
      st.step = 3;
      render();
    };
  }

  // ───── 第三步：属性 + 传承 ─────
  function step3() {
    const used = Object.values(st.attrs).reduce((a, b) => a + b, 0);
    const left = POINTS - used;
    const maxLegacy = st.picked.includes('reborn') ? 2 : 1;
    const legacyHtml = meta.legacy.length
      ? `<label class="field-label">前世的伙伴 <small>（可选，最多 ${maxLegacy} 只，会以幼年形态陪你出发）</small></label>
        <div class="legacy-grid">${meta.legacy
          .filter((sp) => SPECIES[sp])
          .map((sp) => `<button class="legacy ${st.legacy.includes(sp) ? 'on' : ''}" data-l="${sp}">${spriteImg(sp)}<span>${esc(SPECIES[sp].name)}</span></button>`)
          .join('')}</div>`
      : '<p class="tip muted">成为冠军后，队伍里有进化形态的精灵会解锁为「前世的伙伴」，下一世可以带着它的幼年形态出发。</p>';
    shell(
      '属性',
      `<p class="tip">剩余点数：<b class="${left ? 'warn' : ''}">${left}</b> / ${POINTS}</p>
      <div class="attr-list">${Object.entries(ATTRS)
        .map(
          ([k, a]) => `<div class="attr-row"><div class="attr-name"><b>${a.name}</b><small>${a.desc}</small></div>
          <div class="attr-ctl"><button class="icon-btn" data-a="${k}" data-d="-1">−</button><span class="attr-v">${st.attrs[k]}</span><button class="icon-btn" data-a="${k}" data-d="1">+</button></div></div>`,
        )
        .join('')}</div>
      <button class="btn ghost small" data-rand>随机分配</button>
      ${legacyHtml}`,
      `<button class="btn red big" data-go ${left === 0 ? '' : 'disabled'}>开始新的人生！</button>`,
    );
    root.querySelectorAll('[data-a]').forEach((b) =>
      (b.onclick = () => {
        const k = b.dataset.a;
        const d = Number(b.dataset.d);
        const v = st.attrs[k] + d;
        if (v < 0 || v > 10) return;
        if (d > 0 && left <= 0) return;
        st.attrs[k] = v;
        render();
      }),
    );
    root.querySelector('[data-rand]').onclick = () => {
      const a = { courage: 0, wisdom: 0, charm: 0, luck: 0 };
      const ks = Object.keys(a);
      let n = POINTS;
      while (n > 0) {
        const k = ks[Math.floor(Math.random() * 4)];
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
        if (st.legacy.includes(sp)) st.legacy = st.legacy.filter((x) => x !== sp);
        else if (st.legacy.length < maxLegacy) st.legacy.push(sp);
        else st.legacy = [...st.legacy.slice(1), sp];
        render();
      }),
    );
    root.querySelector('[data-go]').onclick = async (e) => {
      e.target.disabled = true;
      e.target.textContent = '正在投胎……';
      const npcPool = await buildNpcPool();
      const run = newRun({ name: st.name, region: st.region, talents: st.picked, attrs: st.attrs, legacy: st.legacy, npcPool, pastSelves: meta.pastSelves || [] });
      app.run = run;
      saveRun(run);
      go('journey', { fresh: true });
    };
  }

  render();
});

export { REGIONS };
