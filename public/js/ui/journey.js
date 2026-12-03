// 旅途页：顶栏（名牌 / 徽章盒 / 金币）+ 队伍卡片时间线 + 底栏
import { SPECIES } from '../data/species.js';
import { MOVES, moveDesc } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { TYPES } from '../data/types.js';
import { REGIONS } from '../data/regions.js';
import { advance, choose, createBattle, battleDone, swapMember, depositMember, moveToFront, useItemOutside, evoTargets, PARTY_MAX } from '../core/game.js';
import { autoMoves, validateMoves, evoList } from '../core/monster.js';
import { saveRun, saveSettings, clearRun, recordEnding } from '../core/store.js';
import { reportResult } from '../core/api.js';
import { runBattleUI } from './battle-ui.js';
import { cardHtml, typeBadges, bondHearts, monBg } from './cards.js';
import { spriteImg } from './sprite.js';
import { icon } from './icons.js';
import { badgeArt, itemArt, typeGlyph, typeChip } from './art.js';
import { $, esc, sheet, confirmBox, toast } from './dom.js';
import { app, go, register, addTimer } from './app.js';
import { sfx, soundOn, setSound } from './sound.js';
import { flushAchievements, unlockNow } from './achieve-ui.js';
import { playMusic, musicOn, setMusic } from './music.js';
import { moveSheet } from './moves-ui.js';

/** 新卡片落下时的声音：拍卡声 + 印章声（和 style.css 里 slap / thump 动画的落点对齐） */
function cardSfx(cards) {
  const real = cards.filter((c) => c.kind !== 'chapter');
  real.slice(0, 3).forEach((c, i) => sfx('card', 0.06 + i * 0.09));
  const n = (k) => real.reduce((s, c) => s + ((c.diff && c.diff[k]) || []).length, 0);
  if (n('evo') || n('hatch')) sfx('evolve', 0.42);
  else if (n('gone')) sfx('gone', 0.42);
  else if (n('add')) sfx('stamp', 0.42);
  if (real.some((c) => c.kind === 'badge')) sfx('badge', 0.2);
  else if (real.some((c) => c.kind === 'legend')) sfx('rare', 0.2);
}

register('journey', (root, opts = {}) => {
  const run = app.run;
  if (!run) return go('title');
  const R = REGIONS[run.region];
  let lastN = 0;
  let pendingN = null;
  let autoTimer = null;

  root.innerHTML = `<div class="journey" style="--rc:${R.color}">
    <header class="hud">
      <button class="hud-ava" data-act="menu" aria-label="菜单">${icon('menu')}</button>
      <div class="hud-who"><b>${esc(run.player)}</b><span><span>${esc(R.name)}</span><span class="chap"></span></span></div>
      <div class="case" aria-label="徽章盒"></div>
      <div class="purse">${icon('coin')}<span class="m"></span></div>
    </header>
    <main class="timeline" id="timeline" aria-live="polite"></main>
    <aside class="side">
      <section class="side-party" aria-label="队伍"></section>
      <nav class="dock">
        <button class="dock-btn" data-act="party">${icon('ball')}队伍</button>
        <button class="dock-btn" data-act="bag">${icon('bag')}背包</button>
        <button class="go" data-act="next"><span class="un"></span></button>
        <button class="dock-btn ${app.settings.autoAdvance ? 'on' : ''}" data-act="auto" aria-pressed="${!!app.settings.autoAdvance}">${icon('ff')}自动</button>
      </nav>
    </aside>
  </div>`;

  const tl = $('#timeline', root);
  const goBtn = root.querySelector('[data-act="next"]');

  function header() {
    root.querySelector('.chap').textContent = run.badges >= 8 ? '最终章' : `第${run.badges + 1}章`;
    root.querySelector('.case').innerHTML = R.gyms.map((g, i) => `<span title="${esc(g.badge)}">${badgeArt(g.type, i < run.badges)}</span>`).join('');
    root.querySelector('.purse .m').textContent = run.money;
  }

  // 电脑上左边的队伍栏（手机上不显示，见 style.css 的「电脑 / 宽屏」）。队伍没变就不重画
  let sideKey = '';
  function side() {
    const box = root.querySelector('.side-party');
    if (!box) return;
    const key = run.party.map((m) => `${m.uid}:${m.sp}:${m.shiny ? 1 : 0}:${m.isEgg ? m.egg : ''}:${Math.floor((m.bond || 0) / 10)}`).join('|') + `#${run.box.length}`;
    if (key === sideKey) return;
    sideKey = key;
    const cells = run.party.map((m) => {
      if (m.isEgg) {
        return `<button class="side-mon" data-act="side-party" style="--bg:linear-gradient(135deg,#fff7e0 0 50%,#f6ecd0 50%)"><span class="side-orb">${spriteImg(m.sp, { egg: true })}</span><span class="side-info"><b>蛋</b><small>再走 ${Math.max(1, m.egg)} 段路孵化</small></span></button>`;
      }
      const s = SPECIES[m.sp];
      return `<button class="side-mon" data-act="side-party" style="--bg:${monBg(m.sp)}"><span class="side-orb">${spriteImg(m.sp, { shiny: m.shiny })}</span><span class="side-info"><b>${m.shiny ? '闪光' : ''}${esc(s.name)}${genderTag(m)}</b><span class="side-types">${s.types.map((t) => typeChip(t, { small: true })).join('')}</span>${bondHearts(m.bond || 0)}</span></button>`;
    });
    for (let i = run.party.length; i < PARTY_MAX; i++) cells.push(`<div class="side-mon empty">${icon('ball')}</div>`);
    box.innerHTML = `<h3 class="side-h">${icon('ball')}队伍<small>${run.party.length} / ${PARTY_MAX}</small></h3>
      <div class="side-mons">${cells.join('')}</div>
      ${run.box.length ? `<p class="side-note">${icon('home')}寄放在${esc(R.prof)}那里 ${run.box.length} 只</p>` : ''}`;
  }

  function footer() {
    const p = run.pending;
    const un = goBtn.querySelector('.un');
    goBtn.disabled = false;
    goBtn.className = 'go';
    if (run.ending) {
      goBtn.classList.add('end');
      un.innerHTML = `${icon('trophy')}查看结局`;
    } else if (p && p.type === 'choice') {
      goBtn.disabled = true;
      un.textContent = '先做出选择';
    } else if (p && p.type === 'battle') {
      goBtn.classList.add('battle');
      un.innerHTML = `${icon('swords')}开始战斗`;
    } else {
      un.innerHTML = `继续${icon('play')}`;
    }
  }

  function render(full = false) {
    if (full) {
      tl.innerHTML = run.log.map((c) => cardHtml(c, { pending: run.pending })).join('');
    } else {
      for (const n of new Set([lastN, pendingN])) {
        if (n == null) continue;
        const node = tl.querySelector(`[data-n="${n}"]`);
        const card = run.log.find((c) => c.n === n);
        if (node && card) node.outerHTML = cardHtml(card, { pending: run.pending });
      }
      const fresh = run.log.filter((c) => c.n > lastN);
      fresh.forEach((c, i) => {
        tl.insertAdjacentHTML('beforeend', cardHtml(c, { pending: run.pending }));
        const node = tl.lastElementChild;
        if (node.classList.contains('card')) {
          node.classList.add('enter');
          node.style.animationDelay = `${i * 90}ms`;
        }
      });
      if (fresh.length) cardSfx(fresh);
    }
    lastN = run.log.length ? run.log[run.log.length - 1].n : 0;
    pendingN = run.pending ? run.pending.card : null;
    header();
    side();
    footer();
    flushAchievements(run);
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
    if (run.ending) {
      sfx(run.ending.champion ? 'fanfare' : 'chime');
      return go('ending');
    }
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
    runBattleUI(b, {
      hint: !!run.mods.hint || run.attrs.wisdom >= 9,
      playerName: run.player,
      onEnd(bb) {
        battleDone(run, bb);
        persist();
        playMusic(run.ending ? 'ending' : 'journey');
        render();
        if (app.settings.autoAdvance) startAuto();
      },
    });
  }

  function startAuto() {
    stopAuto();
    autoTimer = setInterval(() => {
      if (document.querySelector('.battle-mask, .sheet-mask')) return;
      if (run.ending || run.pending) return;
      step();
    }, 1100);
    addTimer(autoTimer);
  }
  function stopAuto() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = null;
  }

  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-choice],[data-battle],[data-act]');
    if (!t || t.disabled) return;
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
    else if (act === 'party' || act === 'side-party') partySheet(run, () => render());
    else if (act === 'bag') bagSheet(run, () => render());
    else if (act === 'menu') menuSheet(run);
    else if (act === 'auto') {
      app.settings.autoAdvance = !app.settings.autoAdvance;
      saveSettings(app.settings);
      t.classList.toggle('on', app.settings.autoAdvance);
      t.setAttribute('aria-pressed', String(app.settings.autoAdvance));
      if (app.settings.autoAdvance) {
        toast('自动推进已开启，遇到选择和战斗会停下', 'ff');
        startAuto();
      } else stopAuto();
    }
  });

  playMusic(run.ending ? 'ending' : 'journey');
  render(true);
  if (opts.fresh && !run.log.length) step();
  if (app.settings.autoAdvance) startAuto();
});

// ───────────── 菜单 ─────────────
function menuSheet(run) {
  const m = sheet('菜单', `<div class="menu-list">
      <button class="btn" data-m="title">${icon('home')}回到标题（进度已自动保存）</button>
      <button class="btn" data-m="dex">${icon('book')}宝可梦图鉴</button>
      <button class="btn" data-m="music" data-sfx="none" aria-pressed="${musicOn()}"></button>
      <button class="btn" data-m="sound" data-sfx="none" aria-pressed="${soundOn()}"></button>
      <button class="btn danger" data-m="abandon">${icon('refresh')}放弃这一世，重新投胎</button>
    </div>
    <p class="fine">这一世的编号：${esc(run.id)}</p>`);
  const soundBtn = m.root.querySelector('[data-m="sound"]');
  const musicBtn = m.root.querySelector('[data-m="music"]');
  const paintSound = () => {
    soundBtn.innerHTML = `${icon(soundOn() ? 'sound' : 'mute')}音效：${soundOn() ? '开' : '关'}`;
    soundBtn.setAttribute('aria-pressed', String(soundOn()));
    musicBtn.innerHTML = `${icon(musicOn() ? 'music' : 'musicOff')}音乐：${musicOn() ? '开' : '关'}`;
    musicBtn.setAttribute('aria-pressed', String(musicOn()));
  };
  paintSound();
  m.root.querySelectorAll('[data-m]').forEach((b) =>
    (b.onclick = async () => {
      const k = b.dataset.m;
      if (k === 'sound') {
        setSound(!soundOn());
        return paintSound();
      }
      if (k === 'music') {
        setMusic(!musicOn());
        if (musicOn()) playMusic('journey');
        return paintSound();
      }
      m.close();
      if (k === 'title') go('title');
      else if (k === 'dex') go('dex', { back: 'journey' });
      else if (k === 'abandon' && (await confirmBox('放弃以后，这一世的进度会被清除。', '放弃', '再想想'))) {
        clearRun();
        app.run = null;
        unlockNow('abandon');
        go('setup');
      }
    }),
  );
}

// ───────────── 队伍 ─────────────
// 名字旁边的性别图标（无性别的宝可梦不显示）
const genderTag = (mon) =>
  mon && mon.gender && mon.gender !== 'none'
    ? `<span class="g ${mon.gender}" title="${mon.gender === 'female' ? '雌性' : '雄性'}">${icon(mon.gender === 'female' ? 'female' : 'male')}</span>`
    : '';

export function partySheet(run, onChange) {
  let swapFrom = null;
  const m = sheet('队伍');
  const inBattle = run.pending && run.pending.type === 'battle';

  function monCard(mon, i) {
    if (mon.isEgg) {
      return `<div class="mon-card"><div class="mon-img" style="--bg:linear-gradient(135deg,#fff7e0 0 50%,#f6ecd0 50%)">${spriteImg(mon.sp, { egg: true })}</div>
        <div><div class="mon-head"><b>蛋</b></div><p class="mon-desc story">再走 ${Math.max(1, mon.egg)} 段路就会孵化。时不时能感觉到它在动。</p></div></div>`;
    }
    const s = SPECIES[mon.sp];
    const custom = mon.moves && validateMoves(mon.sp, run.badges, mon.moves);
    const moves = custom || autoMoves(mon.sp, run.badges);
    const canEvo = evoList(s).length > 0;
    return `<div class="mon-card ${swapFrom !== null ? 'pick' : ''}">
      <div class="mon-img" style="--bg:${monBg(mon.sp)}">${spriteImg(mon.sp, { shiny: mon.shiny })}</div>
      <div>
        <div class="mon-head"><b>${mon.shiny ? '闪光' : ''}${esc(s.name)}</b>${genderTag(mon)}<span class="no">No.${mon.sp}</span>${i === 0 ? '<em class="tagm lead">首发</em>' : ''}${mon.uid === run.starterUid ? '<em class="tagm">初始伙伴</em>' : ''}${mon.origin === 'legacy' ? '<em class="tagm legacy">前世</em>' : ''}${mon.noEvo && canEvo ? '<em class="tagm">不进化</em>' : ''}</div>
        <div class="mon-types">${typeBadges(mon.sp)}${bondHearts(mon.bond || 0)}</div>
        <div class="moves-row">${moves.map((mid) => `<span class="mv" style="--tc:${TYPES[MOVES[mid].type].color}" title="${esc(moveDesc(MOVES[mid]))}"><span class="dot">${typeGlyph(MOVES[mid].type)}</span>${esc(MOVES[mid].name)}</span>`).join('')}</div>
        <p class="mon-desc story">${esc(s.desc)}</p>
        ${
          swapFrom !== null
            ? `<button class="btn primary small" data-swapto="${i}">${icon('swap')}换下它</button>`
            : `<div class="mon-btns"><button class="btn small primary" data-moves="${i}">${icon('swords')}配招${custom ? '（自选）' : ''}</button>${i > 0 ? `<button class="btn small" data-front="${i}">设为首发</button>` : ''}${mon.noEvo && canEvo ? `<button class="btn small" data-evoon="${i}">允许进化</button>` : ''}${!inBattle && run.party.filter((x) => !x.isEgg).length > 1 ? `<button class="btn small" data-dep="${i}">去博士那里休息</button>` : ''}</div>`
        }
      </div>
    </div>`;
  }

  function render() {
    const box = run.box;
    m.setTitle('队伍', `${run.party.length} / ${PARTY_MAX}`);
    m.body.innerHTML = `${swapFrom !== null ? `<p class="tip gold">换上 <b class="hl">${esc(SPECIES[box[swapFrom].sp].name)}</b>：选一只要换下的队员。 <button class="btn small" data-cancel>取消</button></p>` : ''}
      <div class="mons">${run.party.map(monCard).join('')}</div>
      <h3 class="sec">${icon('home')}寄放在${esc(REGIONS[run.region].prof)}那里<small class="muted" style="font-size:14px">${box.length} 只</small></h3>
      ${
        box.length
          ? `<div class="box-grid">${box
              .map(
                (mon, j) => `<div class="box-cell ${swapFrom === j ? 'on' : ''}">${spriteImg(mon.sp, { shiny: mon.shiny, egg: mon.isEgg })}<span>${esc(mon.isEgg ? '蛋' : SPECIES[mon.sp].name)}${mon.isEgg ? '' : genderTag(mon)}</span>${inBattle ? '' : `<button class="btn small" data-pick="${j}">${run.party.length < PARTY_MAX ? '加入队伍' : '换进队伍'}</button>`}</div>`,
              )
              .join('')}</div>`
          : '<p class="empty-note">还没有寄放的宝可梦。队伍满 6 只以后，新收服的宝可梦会自动送到这里。</p>'
      }`;
    const on = (sel, fn) => m.body.querySelectorAll(sel).forEach((b) => (b.onclick = () => fn(b)));
    on('[data-moves]', (b) => {
      const mon = run.party[Number(b.dataset.moves)];
      if (!mon || mon.isEgg) return;
      moveSheet(run, mon, () => {
        saveRun(run);
        render();
        onChange();
      });
    });
    on('[data-evoon]', (b) => {
      const mon = run.party[Number(b.dataset.evoon)];
      if (!mon) return;
      delete mon.noEvo;
      mon.evoCancels = 0;
      saveRun(run);
      toast('好的，下次发光时不会再拦着它了', 'sparkle');
      render();
    });
    on('[data-front]', (b) => {
      moveToFront(run, Number(b.dataset.front));
      saveRun(run);
      render();
      onChange();
    });
    on('[data-dep]', (b) => {
      if (depositMember(run, Number(b.dataset.dep))) {
        saveRun(run);
        render();
        onChange();
      } else toast('队伍里至少要留一只宝可梦', 'lock');
    });
    on('[data-pick]', (b) => {
      const j = Number(b.dataset.pick);
      if (run.party.length < PARTY_MAX) {
        swapMember(run, run.party.length, j);
        saveRun(run);
        onChange();
      } else swapFrom = j;
      render();
    });
    on('[data-swapto]', (b) => {
      if (!swapMember(run, Number(b.dataset.swapto), swapFrom)) toast('队伍里至少要留一只能战斗的宝可梦', 'lock');
      swapFrom = null;
      saveRun(run);
      render();
      onChange();
    });
    on('[data-cancel]', () => {
      swapFrom = null;
      render();
    });
  }
  render();
}

// ───────────── 背包 ─────────────
export function bagSheet(run, onChange) {
  const m = sheet('背包');
  function render(pickFor = null) {
    const keys = Object.keys(ITEMS).filter((k) => run.bag[k] > 0);
    m.setTitle('背包', `${run.money} 金币`);
    if (pickFor) {
      const it = ITEMS[pickFor];
      const list = evoTargets(run, pickFor);
      m.body.innerHTML = list.length
        ? `<p class="tip">要对谁使用<b class="hl">${esc(it.name)}</b>？</p><div class="box-grid">${list.map((mon) => `<div class="box-cell">${spriteImg(mon.sp)}<span>${esc(SPECIES[mon.sp].name)}</span><button class="btn primary small" data-evo="${mon.uid}">使用</button></div>`).join('')}</div><p style="margin-top:14px"><button class="btn small" data-back>${icon('back')}返回背包</button></p>`
        : `<p class="empty-note">队伍里没有对<b class="hl">${esc(it.name)}</b>有反应的宝可梦。</p><p style="margin-top:14px"><button class="btn small" data-back>${icon('back')}返回背包</button></p>`;
      m.body.querySelector('[data-back]').onclick = () => render();
      m.body.querySelectorAll('[data-evo]').forEach((x) =>
        (x.onclick = () => {
          if (useItemOutside(run, pickFor, x.dataset.evo).ok) {
            saveRun(run);
            toast('进化了', 'sparkle');
            m.close();
            onChange();
          }
        }),
      );
      return;
    }
    m.body.innerHTML = keys.length
      ? `<div class="bag-list">${keys
          .map((k) => {
            const it = ITEMS[k];
            const usable = it.train || it.sell || it.evo;
            return `<div class="bag-item">${itemArt(k)}<div><b>${esc(it.name)}<small>×${run.bag[k]}</small></b><p>${esc(it.desc)}</p></div>${usable ? `<button class="btn small ${it.evo || it.train ? 'primary' : ''}" data-use="${k}">${it.sell ? '卖掉' : '使用'}</button>` : ''}</div>`;
          })
          .join('')}</div>`
      : '<p class="empty-note">背包空空的。路上捡到的东西都会放在这里。</p>';
    m.body.querySelectorAll('[data-use]').forEach((b) =>
      (b.onclick = () => {
        const k = b.dataset.use;
        if (ITEMS[k].evo) return render(k);
        if (useItemOutside(run, k).ok) {
          saveRun(run);
          render();
          onChange();
        }
      }),
    );
  }
  render();
}
