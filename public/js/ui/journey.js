// 旅途页：队伍卡片时间线 + 队伍 / 背包管理
import { SPECIES } from '../data/species.js';
import { MOVES, moveDesc } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { TYPES } from '../data/types.js';
import { REGIONS } from '../data/regions.js';
import { advance, choose, createBattle, battleDone, swapMember, depositMember, moveToFront, useItemOutside, evoTargets, PARTY_MAX } from '../core/game.js';
import { autoMoves } from '../core/monster.js';
import { saveRun, saveSettings, clearRun, recordEnding } from '../core/store.js';
import { reportResult } from '../core/api.js';
import { runBattleUI } from './battle-ui.js';
import { cardHtml, typeBadges, bondHearts } from './cards.js';
import { spriteImg } from './sprite.js';
import { $, esc, rich, modal, confirmBox, toast } from './dom.js';
import { app, go, register, addTimer } from './app.js';

register('journey', (root, opts = {}) => {
  const run = app.run;
  if (!run) return go('title');
  const R = REGIONS[run.region];
  let lastN = 0;
  let pendingN = null;
  let autoTimer = null;

  root.innerHTML = `<div class="journey" style="--rc:${R.color}">
    <header class="jbar">
      <button class="icon-btn light" data-act="menu" aria-label="菜单">☰</button>
      <div class="jinfo"><b>${esc(run.player)}</b><span class="jsub"></span></div>
      <div class="badge-case"></div>
      <div class="money"></div>
    </header>
    <main class="timeline" id="timeline"></main>
    <footer class="jfoot">
      <button class="fbtn" data-act="party"><span>👥</span>队伍</button>
      <button class="fbtn" data-act="bag"><span>🎒</span>背包</button>
      <button class="btn red big main-btn" data-act="next">继续 ▶</button>
      <button class="fbtn ${app.settings.autoAdvance ? 'on' : ''}" data-act="auto"><span>⏩</span>自动</button>
    </footer>
  </div>`;

  const tl = $('#timeline', root);
  const mainBtn = root.querySelector('[data-act="next"]');

  function header() {
    root.querySelector('.jsub').textContent = `${R.name} · ${run.badges >= 8 ? '最终章' : `第${run.badges + 1}章`}`;
    root.querySelector('.badge-case').innerHTML = R.gyms.map((g, i) => `<i class="bdg ${i < run.badges ? 'got' : ''}" title="${esc(g.badge)}" style="--tc:${TYPES[g.type].color}"></i>`).join('');
    root.querySelector('.money').textContent = `💰${run.money}`;
  }

  function footer() {
    const p = run.pending;
    mainBtn.disabled = false;
    mainBtn.classList.remove('pulse');
    if (run.ending) {
      mainBtn.textContent = '查看结局 🏁';
      mainBtn.classList.add('pulse');
    } else if (p && p.type === 'choice') {
      mainBtn.textContent = '请做出选择 ↑';
      mainBtn.disabled = true;
    } else if (p && p.type === 'battle') {
      mainBtn.textContent = '⚔️ 开始战斗';
      mainBtn.classList.add('pulse');
    } else {
      mainBtn.textContent = '继续 ▶';
    }
  }

  function render(full = false) {
    if (full) {
      tl.innerHTML = run.log.map((c, i) => cardHtml(c, { live: i === run.log.length - 1, pending: run.pending })).join('');
    } else {
      // 更新之前的最后一张卡和之前待选择的卡（选项状态会变），再追加新卡
      for (const n of new Set([lastN, pendingN])) {
        if (n == null) continue;
        const node = tl.querySelector(`[data-n="${n}"]`);
        const card = run.log.find((c) => c.n === n);
        if (node && card) node.outerHTML = cardHtml(card, { live: card === run.log[run.log.length - 1], pending: run.pending });
      }
      const fresh = run.log.filter((c) => c.n > lastN);
      for (const c of fresh) {
        tl.insertAdjacentHTML('beforeend', cardHtml(c, { live: c === run.log[run.log.length - 1], pending: run.pending }));
        const node = tl.lastElementChild;
        node.classList.add('enter');
      }
    }
    lastN = run.log.length ? run.log[run.log.length - 1].n : 0;
    pendingN = run.pending ? run.pending.card : null;
    header();
    footer();
    requestAnimationFrame(() => {
      const last = tl.lastElementChild;
      if (last) last.scrollIntoView({ behavior: full ? 'auto' : 'smooth', block: 'end' });
    });
  }

  function persist() {
    saveRun(run);
    if (run.ending && !run.recorded) {
      const res = recordEnding(run);
      app.meta = res.meta;
      run._newEndings = res.newEndings;
      run._newLegacy = res.newLegacy;
      saveRun(run);
    }
    reportNpc();
  }

  function reportNpc() {
    let dirty = false;
    for (const m of run.npcMet) {
      if (m.reported || m.seed || m.past || m.won === null) continue;
      m.reported = true;
      dirty = true;
      reportResult(m.id, m.won);
    }
    if (dirty) saveRun(run);
  }

  function step() {
    if (run.ending) return go('ending');
    const p = run.pending;
    if (p && p.type === 'battle') return startBattle();
    if (p) return;
    advance(run);
    persist();
    render();
  }

  function startBattle() {
    stopAuto();
    const b = createBattle(run);
    if (!b) return;
    const hint = !!run.mods.hint || run.attrs.wisdom >= 9;
    runBattleUI(b, {
      hint,
      onEnd(bb) {
        battleDone(run, bb);
        persist();
        render();
        if (app.settings.autoAdvance) startAuto();
      },
    });
  }

  // ───── 自动推进 ─────
  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      if (document.querySelector('.battle-mask, .modal-mask')) return;
      if (run.ending || run.pending) {
        if (run.pending && run.pending.type === 'battle') return;
        return;
      }
      step();
    }, 1100);
    addTimer(autoTimer);
  }
  function stopAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-choice],[data-battle],[data-act]');
    if (!t) return;
    if (t.dataset.choice) {
      if (choose(run, t.dataset.choice)) {
        persist();
        render();
      }
      return;
    }
    if (t.dataset.battle) return startBattle();
    const act = t.dataset.act;
    if (act === 'next') step();
    else if (act === 'party') partyModal(run, () => render());
    else if (act === 'bag') bagModal(run, () => render());
    else if (act === 'auto') {
      app.settings.autoAdvance = !app.settings.autoAdvance;
      saveSettings(app.settings);
      t.classList.toggle('on', app.settings.autoAdvance);
      if (app.settings.autoAdvance) {
        toast('自动推进已开启：遇到选择和战斗时会停下');
        startAuto();
      } else stopAuto();
    } else if (act === 'menu') menuModal(run);
  });

  render(true);
  if (opts.fresh && !run.log.length) step();
  if (app.settings.autoAdvance) startAuto();
});

// ───────────── 菜单 ─────────────
function menuModal(run) {
  const m = modal(`<h3 class="m-title">菜单</h3>
    <div class="menu-list">
      <button class="btn white" data-m="title">回到标题（进度会自动保存）</button>
      <button class="btn white" data-m="dex">精灵图鉴</button>
      <button class="btn white" data-m="donate">支持作者</button>
      <button class="btn ghost danger" data-m="abandon">放弃这一世，重新投胎</button>
    </div>
    <p class="muted small">种子编号：${esc(run.id)}</p>`);
  m.root.querySelectorAll('[data-m]').forEach((b) =>
    (b.onclick = async () => {
      const k = b.dataset.m;
      if (k === 'title') {
        m.close();
        go('title');
      } else if (k === 'dex') {
        m.close();
        go('dex', { back: 'journey' });
      } else if (k === 'donate') {
        m.close();
        go('donate', { back: 'journey' });
      } else if (k === 'abandon') {
        m.close();
        if (await confirmBox('确定要放弃这一世吗？这次的进度会被清除。', '放弃', '再想想')) {
          clearRun();
          app.run = null;
          go('setup');
        }
      }
    }),
  );
}

// ───────────── 队伍 ─────────────
export function partyModal(run, onChange) {
  let swapFrom = null; // 盒子里选中的精灵 index
  const m = modal('', { wide: true });
  const inBattle = run.pending && run.pending.type === 'battle';

  function monCard(mon, i) {
    const s = SPECIES[mon.sp];
    if (mon.isEgg) {
      return `<div class="pm-card egg"><div class="pm-img">${spriteImg(mon.sp, { egg: true })}</div><div class="pm-main"><b>精灵蛋</b><p class="muted">再走 ${Math.max(1, mon.egg)} 段路就要孵化了。时不时能感觉到它在动。</p></div></div>`;
    }
    const moves = autoMoves(mon.sp, run.badges);
    return `<div class="pm-card ${swapFrom !== null ? 'swap-target' : ''}">
      <div class="pm-img">${spriteImg(mon.sp, { shiny: mon.shiny })}</div>
      <div class="pm-main">
        <div class="pm-name"><b>${mon.shiny ? '✨' : ''}${esc(s.name)}</b><span class="no">#${mon.sp}</span>${i === 0 ? '<em class="lead-tag">首发</em>' : ''}${mon.uid === run.starterUid ? '<em class="lead-tag alt">初始</em>' : ''}${mon.origin === 'legacy' ? '<em class="lead-tag gold">前世</em>' : ''}</div>
        <div class="pm-types">${typeBadges(mon.sp)} ${bondHearts(mon.bond || 0)}</div>
        <div class="pm-moves">${moves.map((mid) => `<span class="mv" style="--tc:${TYPES[MOVES[mid].type].color}" title="${esc(moveDesc(MOVES[mid]))}">${esc(MOVES[mid].name)}</span>`).join('')}</div>
        <p class="pm-desc">${esc(s.desc)}</p>
        ${
          swapFrom !== null
            ? `<button class="btn red small" data-swapto="${i}">换下它</button>`
            : `<div class="pm-btns">${i > 0 ? `<button class="btn white small" data-front="${i}">设为首发</button>` : ''}${!inBattle && run.party.filter((x) => !x.isEgg).length > 1 ? `<button class="btn ghost small" data-dep="${i}">去博士那里休息</button>` : ''}</div>`
        }
      </div>
    </div>`;
  }

  function render() {
    const box = run.box;
    m.body.innerHTML = `<h3 class="m-title">队伍 <small>${run.party.length}/${PARTY_MAX}</small></h3>
      ${swapFrom !== null ? `<p class="tip">选择要换下的队员，换上 <b>${esc(SPECIES[box[swapFrom].sp].name)}</b>　<button class="btn ghost small" data-cancel>取消</button></p>` : ''}
      <div class="pm-list">${run.party.map(monCard).join('')}</div>
      <h3 class="m-title">寄放在${esc(REGIONS[run.region].prof)}那里 <small>${box.length}</small></h3>
      ${
        box.length
          ? `<div class="box-list">${box
              .map(
                (mon, j) => `<div class="box-item ${swapFrom === j ? 'on' : ''}">${spriteImg(mon.sp, { shiny: mon.shiny, egg: mon.isEgg })}<span>${esc(mon.isEgg ? '精灵蛋' : SPECIES[mon.sp].name)}</span>${inBattle ? '' : `<button class="btn white small" data-pick="${j}">${run.party.length < PARTY_MAX ? '加入队伍' : '换进队伍'}</button>`}</div>`,
              )
              .join('')}</div>`
          : '<p class="muted">还没有寄放的精灵。队伍满 6 只以后，新收服的精灵会自动送到这里。</p>'
      }`;
    m.body.querySelectorAll('[data-front]').forEach((b) => (b.onclick = () => { moveToFront(run, Number(b.dataset.front)); saveRun(run); render(); onChange(); }));
    m.body.querySelectorAll('[data-dep]').forEach((b) => (b.onclick = () => { if (depositMember(run, Number(b.dataset.dep))) { saveRun(run); render(); onChange(); } else toast('队伍里至少要留一只精灵'); }));
    m.body.querySelectorAll('[data-pick]').forEach((b) =>
      (b.onclick = () => {
        const j = Number(b.dataset.pick);
        if (run.party.length < PARTY_MAX) {
          swapMember(run, run.party.length, j);
          saveRun(run);
          onChange();
        } else swapFrom = j;
        render();
      }),
    );
    m.body.querySelectorAll('[data-swapto]').forEach((b) =>
      (b.onclick = () => {
        if (!swapMember(run, Number(b.dataset.swapto), swapFrom)) toast('队伍里至少要留一只能战斗的精灵');
        swapFrom = null;
        saveRun(run);
        render();
        onChange();
      }),
    );
    const c = m.body.querySelector('[data-cancel]');
    if (c) c.onclick = () => { swapFrom = null; render(); };
  }
  render();
}

// ───────────── 背包 ─────────────
export function bagModal(run, onChange) {
  const m = modal('', { wide: true });
  function render() {
    const keys = Object.keys(ITEMS).filter((k) => run.bag[k] > 0);
    m.body.innerHTML = `<h3 class="m-title">背包 <small>💰${run.money}</small></h3>
      ${keys.length ? `<div class="bag-list">${keys
        .map((k) => {
          const it = ITEMS[k];
          const usable = it.train || it.sell || it.evo;
          return `<div class="bag-item"><span class="bi-icon">${it.icon}</span><div class="bi-main"><b>${esc(it.name)} <small>×${run.bag[k]}</small></b><p>${esc(it.desc)}</p></div>${usable ? `<button class="btn white small" data-use="${k}">${it.sell ? '卖掉' : '使用'}</button>` : ''}</div>`;
        })
        .join('')}</div>` : '<p class="muted">背包空空的。</p>'}
      <div class="stone-pick"></div>`;
    m.body.querySelectorAll('[data-use]').forEach((b) =>
      (b.onclick = () => {
        const k = b.dataset.use;
        const it = ITEMS[k];
        if (it.evo) {
          const list = evoTargets(run, k);
          const box = m.body.querySelector('.stone-pick');
          if (!list.length) {
            box.innerHTML = `<p class="tip">队伍里没有能对【${esc(it.name)}】起反应的精灵。</p>`;
            return;
          }
          box.innerHTML = `<p class="tip">要对谁使用${esc(it.name)}？</p><div class="box-list">${list.map((mon) => `<div class="box-item">${spriteImg(mon.sp)}<span>${esc(SPECIES[mon.sp].name)}</span><button class="btn red small" data-evo="${mon.uid}">使用</button></div>`).join('')}</div>`;
          box.querySelectorAll('[data-evo]').forEach((x) =>
            (x.onclick = () => {
              const r = useItemOutside(run, k, x.dataset.evo);
              if (r.ok) {
                saveRun(run);
                toast('进化了！');
                m.close();
                onChange();
              }
            }),
          );
          return;
        }
        const r = useItemOutside(run, k);
        if (r.ok) {
          saveRun(run);
          render();
          onChange();
        }
      }),
    );
  }
  render();
}

export { rich };
