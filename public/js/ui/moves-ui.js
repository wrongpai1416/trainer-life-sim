// 配招面板：「技能随进度解锁，你可以随意配招」
// moveSheet(run, mon, onChange)：列出这只精灵当前进度能用的招式，点一下装上 / 卸下（最多 4 个，至少 1 个）。
// 结果存在 mon.moves = [招式id]；「自动配招」会删掉 mon.moves。每次改动后调用 onChange()（存档、刷新由调用方负责）。
import { MOVES, moveDesc } from '../data/moves.js';
import { TYPES } from '../data/types.js';
import { SPECIES } from '../data/species.js';
import { moveNote } from '../data/move-fixes.js';
import { usableMoves, autoMoves, validateMoves, learnset } from '../core/monster.js';
import { sheet, esc, toast } from './dom.js';
import { icon } from './icons.js';
import { typeGlyph } from './art.js';

const MAX = 4;
const CAT = { phys: '物理', spec: '特殊', status: '变化' };

/** 第二行：属性 · 分类 · 威力 · 命中（变化招式不写威力） */
function metaText(m, mon) {
  const parts = [(TYPES[m.type] || TYPES.normal).name, CAT[m.cat] || '变化'];
  if (m.cat !== 'status') {
    if (m.ohko) parts.push('一击必杀');
    else if (typeof m.fixed === 'number') parts.push(`固定 ${m.fixed} 点`);
    else if (m.fixed != null) parts.push('固定伤害');
    else if (m.lowHp) parts.push('威力 20～200');
    else if (m.highHp) parts.push(`威力最高 ${m.pow}`);
    else if (m.bondPow) parts.push(`威力 ${Math.round(30 + Math.min(100, mon.bond || 0) * 0.72)}`);
    else parts.push(`威力 ${m.pow}`);
  }
  parts.push(m.ohko ? '命中 30' : m.acc === 0 ? '必中' : `命中 ${m.acc}`);
  return parts.join(' · ');
}

/** 第三行：新机制的说明 + moveDesc 里的追加效果（去掉和第二行重复的分类、威力、命中） */
function describe(m, mon) {
  if (m === MOVES.splash) return '扑腾扑腾……但是什么也没有发生！';
  let note = moveNote(m);
  if (m.curse) note = SPECIES[mon.sp].types.includes('ghost') ? '削掉自己一半体力，让对手每回合损失 1/4 体力' : '自己攻击、防御↑，速度↓';
  const extra = moveDesc(m)
    .split('，')
    .filter((x) => x && !/^(物理|特殊|变化)招式$|^威力 |^命中 |^必中$/.test(x));
  const parts = [note, ...extra].filter(Boolean);
  if (parts.length) return parts.join('，');
  return m.cat === 'status' ? '变化招式' : '直接攻击对手';
}

export function moveSheet(run, mon, onChange = () => {}) {
  const s = SPECIES[mon && mon.sp];
  if (!s || mon.isEgg) {
    const m = sheet('配招', '<p class="empty-note">还是一颗蛋，孵出来以后才能配招。</p>');
    return m;
  }
  const tier = run.badges || 0;
  const learnedAt = Object.fromEntries(learnset(mon.sp));
  const all = usableMoves(mon.sp, tier);
  const saved = validateMoves(mon.sp, tier, mon.moves); // 存档里过期的招式（进化后不会了、变成 noop 的）自动去掉
  let picked = saved || autoMoves(mon.sp, tier);
  let manual = !!saved;
  const m = sheet(`${s.name}的招式`);

  function save() {
    mon.moves = picked.slice();
    manual = true;
    onChange();
  }

  function row(id) {
    const mv = MOVES[id];
    const on = picked.includes(id);
    const fresh = tier > 0 && learnedAt[id] === tier;
    const t = TYPES[mv.type] || TYPES.normal;
    return `<button class="mvrow ${on ? 'on' : ''}" data-mv="${esc(id)}" aria-pressed="${on}" style="--tc:${t.color}">
      <span class="mt">${typeGlyph(mv.type)}</span>
      <span class="mvmain">
        <span class="mvname"><b>${esc(mv.name)}</b>${fresh ? '<em class="tagm new">新</em>' : ''}</span>
        <span class="mvmeta">${esc(metaText(mv, mon))}</span>
        <span class="mvdesc">${esc(describe(mv, mon))}</span>
      </span>
      <span class="mvchk">${on ? icon('check') : ''}</span>
    </button>`;
  }

  function render() {
    const rest = all
      .filter((id) => !picked.includes(id))
      .sort((a, b) => (learnedAt[b] ?? 0) - (learnedAt[a] ?? 0) || (MOVES[a].cat === 'status') - (MOVES[b].cat === 'status') || (MOVES[b].pow || 0) - (MOVES[a].pow || 0));
    m.setTitle(`${s.name}的招式`, `${picked.length} / ${MAX}`);
    const y = m.body.scrollTop;
    m.body.innerHTML = `<p class="tip">${manual ? '手动配招：之后学会的新招式要自己换上。' : '现在是自动配招，学会新招式会自动换上。'}点一下装上或卸下，最多带 ${MAX} 个。</p>
      <h4 class="mvsec">已装备</h4>
      <div class="mvlist">${picked.map(row).join('')}</div>
      <h4 class="mvsec">其他招式<small>${rest.length}</small></h4>
      ${rest.length ? `<div class="mvlist">${rest.map(row).join('')}</div>` : '<p class="empty-note">现在会的招式都装上了。拿到下一枚徽章会学会新招式。</p>'}
      <div class="row-btns mvbtns">
        <button class="btn" data-auto ${manual ? '' : 'disabled'}>${icon('refresh')}自动配招</button>
        <button class="btn primary" data-done>${icon('check')}完成</button>
      </div>`;
    m.body.scrollTop = y;
    m.body.querySelectorAll('[data-mv]').forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.mv;
        if (picked.includes(id)) {
          if (picked.length <= 1) return toast('至少要带一个招式', 'lock');
          picked = picked.filter((x) => x !== id);
        } else {
          if (picked.length >= MAX) return toast(`最多带 ${MAX} 个招式，先卸下一个`, 'lock');
          picked = [...picked, id];
        }
        save();
        render();
      };
    });
    m.body.querySelector('[data-auto]').onclick = () => {
      delete mon.moves;
      picked = autoMoves(mon.sp, tier);
      manual = false;
      onChange();
      render();
      toast('已恢复自动配招', 'refresh');
    };
    m.body.querySelector('[data-done]').onclick = () => m.close();
  }

  render();
  return m;
}
