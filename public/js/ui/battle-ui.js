// 对战界面
import { MOVES, STATUS_NAMES, moveDesc } from '../data/moves.js';
import { ITEMS, BATTLE_ITEMS, BALLS } from '../data/items.js';
import { TYPES, effectiveness } from '../data/types.js';
import { spriteImg, preloadSprites } from './sprite.js';
import { icon } from './icons.js';
import { ballArt, sceneArt, itemArt, typeGlyph } from './art.js';
import { el, esc } from './dom.js';
import { hpColor } from './cards.js';
import { loadSettings, saveSettings } from '../core/store.js';
import { sfx, soundOn, setSound } from './sound.js';
import { playMusic, musicOn, setMusic } from './music.js';
import { moveNote } from '../data/move-fixes.js';

// 对战配乐：道馆、劲敌、反派、其他世界线的冠军用 gym；四天王、冠军、传说用 champion；其余用 battle
const MUSIC_FOR = { gym: 'gym', rival: 'gym', villain: 'gym', npc: 'gym', elite: 'champion', champion: 'champion', legend: 'champion' };

// 对战顶栏的喇叭是总开关：关的时候记住音乐和音效原来的状态，再开时恢复
let muteMemo = null;
const anyAudio = () => soundOn() || musicOn();
function toggleAllAudio() {
  if (anyAudio()) {
    muteMemo = { s: soundOn(), m: musicOn() };
    setSound(false);
    setMusic(false);
  } else {
    const back = muteMemo || { s: true, m: true };
    muteMemo = null;
    setMusic(back.m);
    setSound(back.s);
  }
}

/** 招式按钮上那一行：特殊规则的招式不显示假的威力数字 */
function powLabel(mv) {
  if (mv.cat === 'status') return '变化';
  if (mv.ohko) return '一击必杀';
  if (mv.fixed != null) return '固定伤害';
  if (mv.lowHp) return '残血更强';
  if (mv.highHp) return '满血更强';
  if (mv.bondPow) return '看羁绊';
  return `威力 ${mv.pow}`;
}
const moveTitle = (mv) => [moveDesc(mv), moveNote(mv)].filter(Boolean).join('；');

const TERRAINS = ['grass', 'forest', 'water', 'sea', 'cave', 'mountain', 'city', 'snow', 'volcano', 'ruins', 'night', 'gym', 'league'];
const KIND = { wild: '野生宝可梦', trainer: '训练家', gym: '道馆战', rival: '劲敌', villain: '反派', npc: '世界线', elite: '四天王', champion: '冠军战', legend: '传说' };
const RESULT = { win: ['胜利', 'win'], lose: ['战败', 'lose'], caught: ['收服成功', 'win'], run: ['逃走了', 'lose'] };

// 招式演出：轨迹来自 Showdown 官方动画源码（public/fx/fx-seq.json），
// 每招会播放多段特效；没有专属源码的招式退回「按属性选图 + 单段飞入」。
const MOVE_FX = await (async () => {
  try { return await (await fetch('fx/move-fx.json')).json(); } catch { return null; }
})();
const FX_SEQ = await (async () => {
  try { return await (await fetch('fx/fx-seq.json')).json(); } catch { return null; }
})();
const normMove = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const FX_SIZE = 118;

function playMoveFx(spot, arena, side, type, key, hit) {
  try {
    const other = side === 'p' ? 'f' : 'p';
    const box = arena.getBoundingClientRect();
    const center = (s) => {
      const r = spot[s].querySelector('.mon').getBoundingClientRect();
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
    };
    const C = { A: center(side), B: center(other) };
    const k = Math.max(0.55, Math.min(1.1, box.width / 620));
    const mk = (file, x, y, size) => {
      const img = document.createElement('img');
      img.className = 'move-fx';
      img.src = 'fx/showdown/' + (/\.\w+$/.test(file) ? file : file + '.png');
      img.alt = '';
      img.style.left = x + 'px';
      img.style.top = y + 'px';
      img.style.width = img.style.height = size + 'px';
      img.style.marginLeft = -size / 2 + 'px';
      img.style.marginTop = -size / 2 + 'px';
      return img;
    };
    const seq = FX_SEQ && FX_SEQ.moves[normMove(key)];
    if (seq && seq.steps.length) {
      if (seq.bg && seq.bg.color) {
        const bg = document.createElement('div');
        bg.className = 'fx-bg';
        bg.style.background = seq.bg.color;
        arena.appendChild(bg);
        setTimeout(() => bg.remove(), (seq.bg.time || 400) + 200);
      }
      let maxEnd = 0;
      for (const st of seq.steps) {
        const c = C[st.a] || C.B;
        const big = st.s1 > 1.4 || st.s0 > 1.4 ? 1.25 : 1;
        const img = mk(st.img, c.x, c.y, FX_SIZE * k * big);
        const from = { transform: `translate(${st.x0 * k}px, ${-st.y0 * k}px) scale(${st.s0})`, opacity: st.o0 };
        const to = { transform: `translate(${st.x1 * k}px, ${-st.y1 * k}px) scale(${st.s1})`, opacity: st.o1 };
        img.animate([from, to], { duration: st.t, delay: st.d, easing: 'linear', fill: 'both' });
        arena.appendChild(img);
        maxEnd = Math.max(maxEnd, st.d + st.t);
        setTimeout(() => img.remove(), st.d + st.t + 200);
      }
      if (hit) {
        arena.classList.add('fx-shake');
        setTimeout(() => arena.classList.remove('fx-shake'), Math.max(320, maxEnd + 120));
      }
      return;
    }
    // 兜底：按属性选图，从攻击方飞向对手
    const file = (MOVE_FX && (MOVE_FX.moves[normMove(key)] || MOVE_FX.typeFallback[type])) || 'impact.png';
    const size = FX_SIZE * 0.85;
    const img = mk(file, C.B.x, C.B.y, size);
    const dx = C.A.x - C.B.x;
    const dy = C.A.y - C.B.y;
    img.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(.5)`, opacity: 0 },
      { transform: 'translate(0,0) scale(1)', opacity: 1, offset: 0.72 },
      { transform: 'translate(0,0) scale(1.3)', opacity: 0 },
    ], { duration: 520, easing: 'ease-out', fill: 'both' });
    arena.appendChild(img);
    setTimeout(() => img.remove(), 700);
    if (hit) {
      arena.classList.add('fx-shake');
      setTimeout(() => arena.classList.remove('fx-shake'), 380);
    }
  } catch { /* 素材缺失时静默降级 */ }
}
const BURST = '<svg viewBox="0 0 100 100"><path d="M50 4l9 25 26-9-12 24 24 12-26 7 7 27-23-15-13 23-6-26-27 6 15-22L6 43l26-4-9-26 22 13z" fill="currentColor" stroke="#1D2342" stroke-width="4" stroke-linejoin="round"/></svg>';

// 顶栏已经有「劲敌」「四天王」这类标签，对手名字开头的同一个头衔就不再重复
function headName(label, name) {
  const sp = name.indexOf(' ');
  return sp > 0 && label.startsWith(name.slice(0, sp)) ? name.slice(sp + 1) : name;
}

export function runBattleUI(b, { hint = false, onEnd, playerName = '你' }) {
  const settings = loadSettings();
  const spec = b.spec;
  const terrain = TERRAINS.includes(spec.terrain) ? spec.terrain : 'grass';
  const wild = b.isWild();
  const kindLabel = KIND[spec.kind] || '对战';
  const root = el(`<div class="battle-mask"><div class="battle" role="dialog" aria-label="对战">
    <div class="b-top">
      <span class="b-title"><span class="k">${esc(kindLabel)}</span>${wild ? '' : esc(headName(kindLabel, spec.foe.name))}</span>
      <div class="b-tools">
        <button data-tool="sound" data-sfx="none" aria-label="声音" aria-pressed="${anyAudio()}">${icon(anyAudio() ? 'sound' : 'mute')}</button>
        <button data-tool="speed" aria-label="战斗速度">${icon('ff')}×${settings.speed}</button>
        <button data-tool="auto" class="${settings.auto ? 'on' : ''}" aria-pressed="${!!settings.auto}">自动</button>
        ${wild ? '' : `<button data-tool="skip">${icon('skip')}跳过</button>`}
      </div>
    </div>
    <div class="arena">
      ${sceneArt(terrain)}
      <div class="plate foe hidden"><div class="plate-row"><span class="nm"></span><span class="st"></span></div><div class="hp"><i>HP</i><div class="bar"><div class="fill"></div></div></div><div class="pips"></div></div>
      <div class="spot foe"><div class="pad"></div><div class="mon"></div><div class="burst">${BURST}</div><div class="ball-fx"></div></div>
      <div class="spot me"><div class="pad"></div><div class="mon"></div><div class="burst">${BURST}</div></div>
      <div class="plate me hidden"><div class="plate-row"><span class="nm"></span><span class="st"></span></div><div class="hp"><i>HP</i><div class="bar"><div class="fill"></div></div></div><div class="hpnum"></div><div class="pips"></div></div>
      <div class="vs"><div class="vs-band foe"><span>${esc(spec.foe.name)}</span></div><div class="vs-band me"><span>${esc(playerName)}</span></div><div class="vs-mark">VS</div></div>
      <div class="result"><span></span></div>
    </div>
    <div class="dialog" aria-live="polite"><p class="msg"></p><i class="next"></i></div>
    <div class="cmd"></div>
  </div></div>`);
  // 先把两边所有宝可梦的对战图要下来，开场动画（约 1.4 秒）结束时多半已经到了
  preloadSprites([...b.p.team, ...b.f.team].map((m) => m.sp), 'm');
  document.body.appendChild(root);
  requestAnimationFrame(() => root.classList.add('show'));
  playMusic(MUSIC_FOR[spec.kind] || 'battle');

  const q = (s) => root.querySelector(s);
  const arena = q('.arena');
  const msgEl = q('.msg');
  const cmd = q('.cmd');
  const spot = { p: q('.spot.me'), f: q('.spot.foe') };
  const plate = { p: q('.plate.me'), f: q('.plate.foe') };
  let skipWait = null;
  let ended = false;
  let skipping = false;
  let busy = false;
  let token = 0;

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
  arena.addEventListener('click', () => skipWait && skipWait());
  q('.dialog').addEventListener('click', () => skipWait && skipWait());

  // ── 工具栏 ──
  q('[data-tool="sound"]').addEventListener('click', (e) => {
    toggleAllAudio();
    e.currentTarget.innerHTML = icon(anyAudio() ? 'sound' : 'mute');
    e.currentTarget.setAttribute('aria-pressed', String(anyAudio()));
  });
  q('[data-tool="speed"]').addEventListener('click', (e) => {
    settings.speed = settings.speed >= 3 ? 1 : settings.speed + 1;
    e.currentTarget.innerHTML = `${icon('ff')}×${settings.speed}`;
    saveSettings(settings);
  });
  q('[data-tool="auto"]').addEventListener('click', (e) => {
    settings.auto = !settings.auto;
    e.currentTarget.classList.toggle('on', settings.auto);
    e.currentTarget.setAttribute('aria-pressed', String(settings.auto));
    saveSettings(settings);
    if (settings.auto && !busy && !b.over) next();
  });
  const skipBtn = q('[data-tool="skip"]');
  if (skipBtn)
    skipBtn.addEventListener('click', async () => {
      if (b.over || skipping || ended) return;
      skipping = true;
      token++;
      if (skipWait) skipWait();
      hideVs();
      cmd.innerHTML = '';
      const evs = b.simulate();
      skipping = false;
      renderSide('p');
      renderSide('f');
      setMsg('快进中……');
      await delay(350);
      for (const e of evs.filter((x) => x.t === 'msg').slice(-3)) {
        setMsg(e.text);
        await delay(520);
      }
      await finish(b.result);
    });

  // ── 渲染 ──
  function setMsg(t) {
    msgEl.textContent = t;
  }
  function pips(side) {
    const box = plate[side].querySelector('.pips');
    if (wild && side === 'f') return (box.innerHTML = '');
    box.innerHTML = (side === 'p' ? b.p.team : b.f.team).map((m) => `<i class="${m.hp > 0 ? '' : 'down'}"></i>`).join('');
  }
  function setHp(side, hp, max, animate = true) {
    const f = Math.max(0, hp / max);
    const fill = plate[side].querySelector('.fill');
    if (!animate) fill.style.transition = 'none';
    fill.style.width = `${f * 100}%`;
    fill.className = `fill ${hpColor(f)}`;
    if (!animate) requestAnimationFrame(() => (fill.style.transition = ''));
    if (side === 'p') plate.p.querySelector('.hpnum').textContent = `${Math.max(0, hp)} / ${max}`;
  }
  function setStatus(side, st) {
    const s = plate[side].querySelector('.st');
    s.className = `st ${st || ''}`;
    s.textContent = st ? STATUS_NAMES[st] : '';
  }
  function renderSide(side) {
    const m = side === 'p' ? b.pa : b.fa;
    const sp = spot[side];
    sp.querySelector('.mon').innerHTML = spriteImg(m.sp, { shiny: m.shiny, back: side === 'p', size: 'm', eager: true });
    sp.querySelector('.mon').classList.remove('sucked');
    sp.classList.remove('faint');
    sp.classList.add('sendin');
    setTimeout(() => sp.classList.remove('sendin'), 460);
    plate[side].classList.remove('hidden');
    plate[side].querySelector('.nm').innerHTML =
      (m.shiny ? '闪光' : '') + esc(m.name) +
      (m.gender === 'male' || m.gender === 'female' ? `<span class="g ${m.gender}">${icon(m.gender)}</span>` : '');
    setHp(side, m.hp, m.maxHp, false);
    setStatus(side, m.status);
    pips(side);
  }

  async function handle(e) {
    switch (e.t) {
      case 'msg':
        setMsg(e.text);
        await delay(420 + e.text.length * 22);
        break;
      case 'send':
        sfx('send');
        renderSide(e.side);
        await delay(380);
        break;
      case 'hp':
        setHp(e.side, e.hp, e.max);
        await delay(420);
        break;
      case 'anim': {
        const sp = spot[e.side];
        if (e.kind === 'attack') {
          if (e.type) {
            spot.p.style.setProperty('--fx', TYPES[e.type].color);
            spot.f.style.setProperty('--fx', TYPES[e.type].color);
          }
          sfx('attack');
          sp.classList.add('lunge');
          playMoveFx(spot, arena, e.side, e.type, e.key, true);
          await delay(240);
          sp.classList.remove('lunge');
        } else if (e.kind === 'hit') {
          sfx(e.eff > 1 ? 'hitSuper' : e.eff > 0 && e.eff < 1 ? 'hitWeak' : 'hit');
          sp.classList.add('hit');
          if (e.eff > 1) arena.classList.add('shake');
          await delay(330);
          sp.classList.remove('hit');
          arena.classList.remove('shake');
        } else if (e.kind === 'heal') {
          sfx('heal');
          sp.classList.add('heal');
          await delay(320);
          sp.classList.remove('heal');
        }
        break;
      }
      case 'stat': {
        const sp = spot[e.side];
        sfx(e.up ? 'statUp' : 'statDown');
        sp.classList.add(e.up ? 'buff' : 'debuff');
        await delay(300);
        sp.classList.remove('buff', 'debuff');
        break;
      }
      case 'status':
        if (e.status) sfx('status');
        setStatus(e.side, e.status);
        break;
      case 'faint':
        sfx('faint');
        spot[e.side].classList.add('faint');
        pips(e.side);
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
    const fx = spot.f.querySelector('.ball-fx');
    const mon = spot.f.querySelector('.mon');
    fx.innerHTML = ballArt(e.ball);
    fx.className = 'ball-fx throw';
    sfx('throw');
    await delay(440);
    mon.classList.add('sucked');
    fx.className = 'ball-fx';
    fx.style.opacity = '1';
    for (let i = 0; i < e.shakes; i++) {
      fx.classList.add('shake');
      sfx('shake');
      await delay(430);
      fx.classList.remove('shake');
      await delay(150);
    }
    if (e.ok) {
      sfx('caught');
      fx.classList.add('caught');
      await delay(620);
    } else {
      sfx('breakFree');
      mon.classList.remove('sucked');
      fx.className = 'ball-fx';
      fx.style.opacity = '';
      await delay(200);
    }
  }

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
    // 收服成功的音乐在精灵球扣上时已经放过了
    if (result !== 'caught') sfx(result === 'win' ? 'win' : result === 'run' ? 'run' : 'lose');
    const r = q('.result');
    r.querySelector('span').textContent = txt;
    r.className = `result show ${cls}`;
    cmd.innerHTML = `<button class="cbtn wide" data-close><span class="un">继续${icon('play')}</span></button>`;
    await new Promise((res) => {
      const t = setTimeout(res, 2400 / settings.speed);
      cmd.querySelector('[data-close]').addEventListener('click', () => {
        clearTimeout(t);
        res();
      });
    });
    root.classList.remove('show');
    setTimeout(() => root.remove(), 200);
    onEnd(b);
  }

  // ── 指令 ──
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
        else if (!settings.auto && !b.over) showMenu();
      }, 380 / settings.speed);
      return;
    }
    showMenu();
  }

  function showMenu() {
    setMsg(`${b.pa.name}要怎么做？`);
    cmd.innerHTML = `<div class="cmd-grid">
      <button class="cbtn fight" data-c="fight"><span class="un">${icon('swords')}战斗</span></button>
      <button class="cbtn bag" data-c="bag"><span class="un">${icon('bag')}背包</span></button>
      <button class="cbtn mon" data-c="party"><span class="un">${icon('ball')}宝可梦</span></button>
      <button class="cbtn run" data-c="run" ${spec.canRun ? '' : 'disabled'}><span class="un">${icon('dash')}逃跑</span></button>
    </div>`;
    cmd.querySelector('[data-c="fight"]').onclick = showMoves;
    cmd.querySelector('[data-c="bag"]').onclick = showBag;
    cmd.querySelector('[data-c="party"]').onclick = () => showParty(false);
    cmd.querySelector('[data-c="run"]').onclick = () => spec.canRun && play(b.act({ type: 'run' }));
  }

  function effTag(mv) {
    if (!hint || mv.cat === 'status') return '';
    const e = effectiveness(mv.type, b.fa.types);
    return e === 0 ? '<em class="eff e0">无效</em>' : e > 1 ? '<em class="eff e2">克制</em>' : e < 1 ? '<em class="eff e1">抵抗</em>' : '';
  }

  const backBtn = (label = '返回') => `<button class="back-btn" data-back>${icon('back')}${label}</button>`;

  function showMoves() {
    cmd.innerHTML = `<div class="moves">${b.pa.moves
      .map((mid, i) => {
        const mv = MOVES[mid];
        return `<button class="mbtn" style="--tc:${TYPES[mv.type].color}" data-i="${i}" title="${esc(moveTitle(mv))}"><span class="mt">${typeGlyph(mv.type)}</span><b>${esc(mv.name)}</b><small>${TYPES[mv.type].name}　${powLabel(mv)}</small>${effTag(mv)}</button>`;
      })
      .join('')}</div>${backBtn()}`;
    cmd.querySelectorAll('[data-i]').forEach((btn) => (btn.onclick = () => play(b.act({ type: 'move', idx: Number(btn.dataset.i) }))));
    cmd.querySelector('[data-back]').onclick = showMenu;
  }

  function showBag() {
    const items = [...BATTLE_ITEMS, ...(spec.canCatch ? BALLS : [])].filter((k) => b.bag[k] > 0);
    cmd.innerHTML = `<div class="blist">${
      items.length
        ? items.map((k) => `<button class="lbtn" data-it="${k}">${itemArt(k)}<span class="nm2">${esc(ITEMS[k].name)}<small>${esc(ITEMS[k].desc)}</small></span><span class="cnt">×${b.bag[k]}</span></button>`).join('')
        : '<p class="empty-tip">背包里没有能在战斗中用的道具。</p>'
    }</div>${backBtn()}`;
    cmd.querySelectorAll('[data-it]').forEach((btn) => {
      btn.onclick = () => {
        const k = btn.dataset.it;
        const it = ITEMS[k];
        if (it.ball) return play(b.act({ type: 'ball', id: k }));
        if (it.revive) return pickRevive(k);
        if (it.cure && !b.pa.status) return setMsg('现在用不着这个。');
        if (it.heal && b.pa.hp >= b.pa.maxHp) return setMsg(`${b.pa.name}的体力是满的。`);
        play(b.act({ type: 'item', id: k }));
      };
    });
    cmd.querySelector('[data-back]').onclick = showMenu;
  }

  function pickRevive(itemId) {
    setMsg('要让谁重新站起来？');
    const list = b.p.team.map((m, i) => ({ m, i })).filter(({ m }) => m.hp <= 0);
    cmd.innerHTML = `<div class="blist">${list.length ? list.map(({ m, i }) => `<button class="lbtn" data-t="${i}"><span class="pimg">${spriteImg(m.sp, { shiny: m.shiny })}</span><span class="nm2">${esc(m.name)}<small>已经倒下</small></span></button>`).join('') : '<p class="empty-tip">没有倒下的宝可梦。</p>'}</div>${backBtn()}`;
    cmd.querySelectorAll('[data-t]').forEach((btn) => (btn.onclick = () => play(b.act({ type: 'item', id: itemId, target: Number(btn.dataset.t) }))));
    cmd.querySelector('[data-back]').onclick = showBag;
  }

  function showParty(forced) {
    setMsg(forced ? '要派出哪一只？' : '要换谁上场？');
    cmd.innerHTML = `<div class="blist">${b.p.team
      .map((m, i) => {
        const f = m.hp / m.maxHp;
        const dis = m.hp <= 0 || i === b.p.active;
        return `<button class="lbtn" data-p="${i}" ${dis ? 'disabled' : ''}><span class="pimg">${spriteImg(m.sp, { shiny: m.shiny })}</span><span class="nm2">${esc(m.name)}<small>${i === b.p.active ? '正在场上' : m.hp <= 0 ? '已经倒下' : m.status ? STATUS_NAMES[m.status] : `${m.hp} / ${m.maxHp}`}</small></span><span class="mini-hp"><i class="${hpColor(f)}" style="width:${f * 100}%"></i></span></button>`;
      })
      .join('')}</div>${forced ? '' : backBtn()}`;
    cmd.querySelectorAll('[data-p]').forEach((btn) => {
      btn.onclick = () => {
        const i = Number(btn.dataset.p);
        play(forced ? b.forceSwitch(i) : b.act({ type: 'switch', idx: i }));
      };
    });
    cmd.querySelector('[data-back]')?.addEventListener('click', showMenu);
  }

  // ── 开场 ──
  const vs = q('.vs');
  function hideVs() {
    vs.classList.remove('show', 'out');
  }
  async function intro() {
    if (!wild) {
      vs.classList.add('show');
      sfx('vs');
      setMsg('');
      await delay(1150);
      vs.classList.add('out');
      await delay(240);
      hideVs();
    }
    play(b.start());
  }
  intro();
}
