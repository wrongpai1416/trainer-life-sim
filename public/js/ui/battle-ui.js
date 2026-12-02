// 对战界面（仿掌机对战画面）
import { MOVES, STATUS_NAMES, moveDesc } from '../data/moves.js';
import { ITEMS, BATTLE_ITEMS, BALLS } from '../data/items.js';
import { TYPES, effectiveness } from '../data/types.js';
import { spriteImg } from './sprite.js';
import { el, esc } from './dom.js';
import { hpColor } from './cards.js';
import { loadSettings, saveSettings } from '../core/store.js';

const TERRAINS = ['grass', 'forest', 'water', 'sea', 'cave', 'mountain', 'city', 'snow', 'volcano', 'ruins', 'night', 'gym', 'league'];
const KIND_TITLE = { wild: '野生精灵', trainer: '训练家对战', gym: '道馆战', rival: '劲敌对决', villain: '阻止反派', npc: '世界线交汇', elite: '四天王', champion: '冠军战', legend: '传说' };
const RESULT = { win: ['胜利！', 'win'], lose: ['战败……', 'lose'], caught: ['收服成功！', 'win'], run: ['逃跑成功', 'run'] };

export function runBattleUI(b, { hint = false, onEnd }) {
  const settings = loadSettings();
  const spec = b.spec;
  const terrain = TERRAINS.includes(spec.terrain) ? spec.terrain : 'grass';
  const canSkip = !b.isWild();
  const root = el(`<div class="battle-mask"><div class="battle t-${terrain}">
    <div class="b-top">
      <span class="b-title">${esc(KIND_TITLE[spec.kind] || '对战')}${b.isWild() ? '' : ` · ${esc(spec.foe.name)}`}</span>
      <div class="b-tools">
        <button data-tool="speed" title="战斗速度">×${settings.speed}</button>
        <button data-tool="auto" class="${settings.auto ? 'on' : ''}" title="自动选择招式">自动</button>
        ${canSkip ? '<button data-tool="skip" title="直接出结果">跳过</button>' : ''}
      </div>
    </div>
    <div class="arena">
      <div class="info foe-info hidden"><div class="info-row"><b class="nm"></b><span class="st"></span></div><div class="hpbar"><i>HP</i><div class="bar"><div class="fill"></div></div></div><div class="balls"></div></div>
      <div class="spot foe-spot"><div class="pad"></div><div class="mon"></div><div class="ball-fx"></div></div>
      <div class="spot me-spot"><div class="pad"></div><div class="mon"></div></div>
      <div class="info me-info hidden"><div class="info-row"><b class="nm"></b><span class="st"></span></div><div class="hpbar"><i>HP</i><div class="bar"><div class="fill"></div></div></div><div class="hpnum"></div><div class="balls"></div></div>
      <div class="result-banner"></div>
    </div>
    <div class="dialog"><p class="msg"></p><span class="next">▼</span></div>
    <div class="cmd"></div>
  </div></div>`);
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('show'));

  const q = (s) => root.querySelector(s);
  const msgEl = q('.msg');
  const cmd = q('.cmd');
  const sideEl = { p: q('.me-spot'), f: q('.foe-spot') };
  const infoEl = { p: q('.me-info'), f: q('.foe-info') };
  let skipWait = null;
  let ended = false;
  let skipping = false;

  const delay = (ms) =>
    new Promise((res) => {
      if (skipping) return res();
      const t = setTimeout(done, ms / settings.speed);
      function done() {
        clearTimeout(t);
        skipWait = null;
        res();
      }
      skipWait = done;
    });
  q('.arena').addEventListener('click', () => skipWait && skipWait());
  q('.dialog').addEventListener('click', () => skipWait && skipWait());

  // ───── 顶部工具 ─────
  root.querySelector('[data-tool="speed"]').addEventListener('click', (e) => {
    settings.speed = settings.speed >= 3 ? 1 : settings.speed + 1;
    e.target.textContent = `×${settings.speed}`;
    saveSettings(settings);
  });
  root.querySelector('[data-tool="auto"]').addEventListener('click', (e) => {
    settings.auto = !settings.auto;
    e.target.classList.toggle('on', settings.auto);
    saveSettings(settings);
    if (settings.auto && !busy && !b.over) next();
  });
  const skipBtn = root.querySelector('[data-tool="skip"]');
  if (skipBtn) {
    skipBtn.addEventListener('click', async () => {
      if (b.over || skipping) return;
      skipping = true;
      token++;
      if (skipWait) skipWait();
      cmd.innerHTML = '';
      const evs = b.simulate();
      skipping = false;
      renderSide('p');
      renderSide('f');
      const tail = evs.filter((e) => e.t === 'msg').slice(-3);
      setMsg('（快进中……）');
      await delay(350);
      for (const e of tail) {
        setMsg(e.text);
        await delay(500);
      }
      await finish(b.result);
    });
  }

  // ───── 渲染 ─────
  function setMsg(t) {
    msgEl.textContent = t;
  }

  function renderBalls(side) {
    const team = side === 'p' ? b.p.team : b.f.team;
    const box = infoEl[side].querySelector('.balls');
    if (b.isWild() && side === 'f') {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = team.map((m) => `<i class="${m.hp > 0 ? 'ok' : 'down'}"></i>`).join('');
  }

  function setHp(side, hp, max, animate = true) {
    const f = Math.max(0, hp / max);
    const fill = infoEl[side].querySelector('.fill');
    if (!animate) fill.style.transition = 'none';
    fill.style.width = `${f * 100}%`;
    fill.className = `fill ${hpColor(f)}`;
    if (!animate) requestAnimationFrame(() => (fill.style.transition = ''));
    if (side === 'p') infoEl.p.querySelector('.hpnum').textContent = `${Math.max(0, hp)} / ${max}`;
  }

  function setStatus(side, st) {
    const s = infoEl[side].querySelector('.st');
    s.className = `st ${st || ''}`;
    s.textContent = st ? STATUS_NAMES[st] : '';
  }

  function renderSide(side) {
    const m = side === 'p' ? b.pa : b.fa;
    const spot = sideEl[side];
    spot.querySelector('.mon').innerHTML = spriteImg(m.sp, { shiny: m.shiny, back: side === 'p' });
    infoEl[side].classList.remove('hidden');
    spot.classList.remove('faint');
    spot.classList.add('sendin');
    setTimeout(() => spot.classList.remove('sendin'), 450);
    infoEl[side].querySelector('.nm').textContent = (m.shiny ? '✨' : '') + m.name;
    setHp(side, m.hp, m.maxHp, false);
    setStatus(side, m.status);
    renderBalls(side);
  }

  async function handle(e) {
    switch (e.t) {
      case 'msg':
        setMsg(e.text);
        await delay(420 + e.text.length * 22);
        break;
      case 'send':
        renderSide(e.side);
        await delay(380);
        break;
      case 'hp':
        setHp(e.side, e.hp, e.max);
        await delay(420);
        break;
      case 'anim': {
        const spot = sideEl[e.side];
        const cls = e.kind === 'attack' ? 'lunge' : e.kind === 'hit' ? (e.eff > 1 ? 'hit big' : 'hit') : e.kind === 'heal' ? 'heal' : '';
        if (!cls) break;
        if (e.type) spot.style.setProperty('--fx', TYPES[e.type].color);
        cls.split(' ').forEach((c) => spot.classList.add(c));
        await delay(e.kind === 'attack' ? 260 : 300);
        cls.split(' ').forEach((c) => spot.classList.remove(c));
        break;
      }
      case 'stat': {
        const spot = sideEl[e.side];
        spot.classList.add(e.up ? 'buff' : 'debuff');
        await delay(300);
        spot.classList.remove('buff', 'debuff');
        break;
      }
      case 'status':
        setStatus(e.side, e.status);
        break;
      case 'faint':
        sideEl[e.side].classList.add('faint');
        renderBalls(e.side);
        await delay(520);
        break;
      case 'ball':
        await ballAnim(e);
        break;
      case 'end':
        await finish(e.result);
        break;
      default:
    }
  }

  async function ballAnim(e) {
    const fx = sideEl.f.querySelector('.ball-fx');
    const mon = sideEl.f.querySelector('.mon');
    fx.className = `ball-fx show b-${e.ball}`;
    await delay(300);
    mon.classList.add('sucked');
    for (let i = 0; i < e.shakes; i++) {
      fx.classList.add('shake');
      await delay(420);
      fx.classList.remove('shake');
      await delay(160);
    }
    if (e.ok) {
      fx.classList.add('caught');
      await delay(500);
    } else {
      mon.classList.remove('sucked');
      fx.className = 'ball-fx';
      await delay(200);
    }
  }

  let busy = false;
  let token = 0;
  async function play(evs) {
    const my = ++token;
    busy = true;
    cmd.innerHTML = '';
    for (const e of evs) {
      if (ended || my !== token) return;
      await handle(e);
    }
    if (my !== token) return;
    busy = false;
    if (!ended) next();
  }

  async function finish(result) {
    if (ended) return;
    ended = true;
    const [txt, cls] = RESULT[result] || RESULT.lose;
    const ban = q('.result-banner');
    ban.textContent = txt;
    ban.className = `result-banner show ${cls}`;
    cmd.innerHTML = '<button class="cbtn wide" data-close>继续</button>';
    await new Promise((res) => {
      const t = setTimeout(res, 2200 / settings.speed);
      cmd.querySelector('[data-close]').addEventListener('click', () => {
        clearTimeout(t);
        res();
      });
    });
    root.classList.remove('show');
    setTimeout(() => root.remove(), 200);
    onEnd(b);
  }

  // ───── 指令 ─────
  function next() {
    if (b.over || ended) return;
    if (b.needSwitch) {
      if (settings.auto) return play(b.forceSwitch(b.bestPlayerSwitch()));
      return showParty(true);
    }
    if (settings.auto) {
      setMsg(`${b.pa.name}要怎么做？`);
      setTimeout(() => {
        if (!busy && !b.over && settings.auto) play(b.act(b.autoAction()));
        else if (!settings.auto) showMenu();
      }, 380 / settings.speed);
      return;
    }
    showMenu();
  }

  function showMenu() {
    setMsg(`${b.pa.name}要怎么做？`);
    const canRun = spec.canRun;
    cmd.innerHTML = `<div class="cmd-grid">
      <button class="cbtn fight" data-c="fight">战斗</button>
      <button class="cbtn bag" data-c="bag">背包</button>
      <button class="cbtn mon" data-c="party">精灵</button>
      <button class="cbtn run" data-c="run" ${canRun ? '' : 'disabled'}>逃跑</button>
    </div>`;
    cmd.querySelector('[data-c="fight"]').onclick = showMoves;
    cmd.querySelector('[data-c="bag"]').onclick = showBag;
    cmd.querySelector('[data-c="party"]').onclick = () => showParty(false);
    cmd.querySelector('[data-c="run"]').onclick = () => canRun && play(b.act({ type: 'run' }));
  }

  function effWord(mv) {
    if (!hint || mv.cat === 'status') return '';
    const e = effectiveness(mv.type, b.fa.types);
    return e === 0 ? '<em class="eff e0">没效果</em>' : e > 1 ? '<em class="eff e2">效果绝佳</em>' : e < 1 ? '<em class="eff e1">效果不好</em>' : '';
  }

  function showMoves() {
    const me = b.pa;
    cmd.innerHTML = `<div class="move-grid">${me.moves
      .map((mid, i) => {
        const mv = MOVES[mid];
        return `<button class="mbtn" style="--tc:${TYPES[mv.type].color}" data-i="${i}" title="${esc(moveDesc(mv))}"><b>${esc(mv.name)}</b><small>${TYPES[mv.type].name} · ${mv.cat === 'status' ? '变化' : '威力' + mv.pow}</small>${effWord(mv)}</button>`;
      })
      .join('')}</div><button class="cbtn back" data-back>返回</button>`;
    cmd.querySelectorAll('[data-i]').forEach((btn) => (btn.onclick = () => play(b.act({ type: 'move', idx: Number(btn.dataset.i) }))));
    cmd.querySelector('[data-back]').onclick = showMenu;
  }

  function showBag() {
    const items = [...BATTLE_ITEMS, ...(spec.canCatch ? BALLS : [])].filter((k) => b.bag[k] > 0);
    cmd.innerHTML = `<div class="list">${
      items.length
        ? items.map((k) => `<button class="lbtn" data-it="${k}"><span>${ITEMS[k].icon} ${esc(ITEMS[k].name)}</span><b>×${b.bag[k]}</b></button>`).join('')
        : '<p class="empty-tip">背包里没有能在战斗中用的道具。</p>'
    }</div><button class="cbtn back" data-back>返回</button>`;
    cmd.querySelectorAll('[data-it]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.it;
        const it = ITEMS[k];
        if (it.ball) return play(b.act({ type: 'ball', id: k }));
        if (it.revive) return pickTarget(k, (m) => m.hp <= 0, '要让谁站起来？');
        if (it.cure && !b.pa.status) return setMsg('现在不需要用这个。');
        if (it.heal && b.pa.hp >= b.pa.maxHp) return setMsg(`${b.pa.name}的体力是满的。`);
        play(b.act({ type: 'item', id: k }));
      };
    });
    cmd.querySelector('[data-back]').onclick = showMenu;
  }

  function pickTarget(itemId, ok, tip) {
    setMsg(tip);
    const team = b.p.team;
    const list = team.map((m, i) => ({ m, i })).filter(({ m }) => ok(m));
    cmd.innerHTML = `<div class="list">${list.length ? list.map(({ m, i }) => `<button class="lbtn" data-t="${i}"><span>${esc(m.name)}</span><b>倒下了</b></button>`).join('') : '<p class="empty-tip">没有需要复活的精灵。</p>'}</div><button class="cbtn back" data-back>返回</button>`;
    cmd.querySelectorAll('[data-t]').forEach((btn) => (btn.onclick = () => play(b.act({ type: 'item', id: itemId, target: Number(btn.dataset.t) }))));
    cmd.querySelector('[data-back]').onclick = showBag;
  }

  function showParty(forced) {
    setMsg(forced ? '要派出哪一只精灵？' : '要换哪一只精灵上场？');
    cmd.innerHTML = `<div class="list">${b.p.team
      .map((m, i) => {
        const f = m.hp / m.maxHp;
        const dis = m.hp <= 0 || i === b.p.active;
        return `<button class="lbtn pbtn" data-p="${i}" ${dis ? 'disabled' : ''}><span class="pimg">${spriteImg(m.sp, { shiny: m.shiny })}</span><span class="pnm">${esc(m.name)}${i === b.p.active ? '<small>（场上）</small>' : ''}${m.status ? `<small class="st ${m.status}">${STATUS_NAMES[m.status]}</small>` : ''}</span><span class="mini-hp"><i class="${hpColor(f)}" style="width:${f * 100}%"></i></span></button>`;
      })
      .join('')}</div>${forced ? '' : '<button class="cbtn back" data-back>返回</button>'}`;
    cmd.querySelectorAll('[data-p]').forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.p);
        if (forced) play(b.forceSwitch(i));
        else play(b.act({ type: 'switch', idx: i }));
      };
    });
    const back = cmd.querySelector('[data-back]');
    if (back) back.onclick = showMenu;
  }

  play(b.start());
}
