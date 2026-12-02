// 插画：灵球、属性符号、徽章、地区风景、对战场景、道具图——全部用 SVG 画
import { TYPES } from '../data/types.js';

const INK = '#1D2342';

// ───────────── 灵球 ─────────────
const BALL_TOP = { ball: '#EF3E2E', greatball: '#2F7FE0', ultraball: '#1D2342', masterball: '#7B45D6', empty: '#C9CFDD' };
export function ballArt(kind = 'ball', cls = '') {
  const top = BALL_TOP[kind] || BALL_TOP.ball;
  const marks = kind === 'ultraball' ? '<path d="M17 12.5h7M40 12.5h7" stroke="#FFD21F" stroke-width="4" stroke-linecap="round"/>' : kind === 'masterball' ? '<circle cx="21" cy="17" r="3.2" fill="#FF8AD8"/><circle cx="43" cy="17" r="3.2" fill="#FF8AD8"/>' : '';
  return `<svg class="art-ball ${cls}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="M6 32a26 26 0 0 1 52 0z" fill="${top}"/>${marks}
    <path d="M6 32a26 26 0 0 0 52 0z" fill="#FFFDF7"/>
    <path d="M10 37a22 22 0 0 0 44 0" fill="none" stroke="#E4E0D6" stroke-width="3"/>
    <rect x="5" y="28.5" width="54" height="7" fill="#FFD21F"/>
    <circle cx="32" cy="32" r="26" fill="none" stroke="${INK}" stroke-width="4"/>
    <path d="M6 28.5h20M38 28.5h20M6 35.5h20M38 35.5h20" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="9.5" fill="#FFFDF7" stroke="${INK}" stroke-width="4"/>
    <path d="M32 25.6l1.9 3.9 4.3.6-3.1 3 .7 4.3-3.8-2-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="${top === BALL_TOP.ultraball ? '#FFD21F' : top}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M15 19a19 19 0 0 1 10-8" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".75"/>
  </svg>`;
}

// ───────────── 属性符号（白色，放在属性色底上） ─────────────
const GLYPH = {
  normal: '<circle cx="8" cy="8" r="4.4" fill="none" stroke="#fff" stroke-width="2.6"/>',
  fire: '<path d="M8 1.5c.7 2.3 4 3.7 4 7.5a4 4 0 0 1-8 0c0-2 1.2-3.2 2-3.9.2 1.5.9 2.4 1.9 2.8C7.3 6.2 7.2 3.8 8 1.5z"/>',
  water: '<path d="M8 1.6s4.7 4.9 4.7 8.3a4.7 4.7 0 0 1-9.4 0C3.3 6.5 8 1.6 8 1.6z"/>',
  grass: '<path d="M2.8 13.6C2.8 7 6.4 2.9 13.2 2.4 12.8 9.1 9.1 13.2 2.8 13.6z"/><path class="k" d="M3.8 12.6 10 6.4" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
  electric: '<path d="M9.4 1 3.4 9.2h4.1L6.4 15l6.2-8.6H8.4z"/>',
  ice: '<path d="M8 1.6v12.8M2.5 4.8l11 6.4M2.5 11.2l11-6.4M8 1.6 6.4 3.4M8 1.6l1.6 1.8M8 14.4l-1.6-1.8M8 14.4l1.6-1.8" stroke="#fff" stroke-width="1.7" stroke-linecap="round" fill="none"/>',
  fighting: '<path d="M2.8 7.2h10.4v3.4a4 4 0 0 1-4 4H6.8a4 4 0 0 1-4-4zM2.8 6.4V4.7a1.15 1.15 0 0 1 2.3 0v1.7zM5.4 6.4V3.7a1.15 1.15 0 0 1 2.3 0v2.7zM8.3 6.4V3.7a1.15 1.15 0 0 1 2.3 0v2.7zM10.9 6.4V4.7a1.15 1.15 0 0 1 2.3 0v1.7z"/>',
  poison: '<circle cx="6" cy="10.2" r="3.6"/><circle cx="11.2" cy="5.6" r="2.6"/><circle cx="12.2" cy="11.8" r="1.7"/>',
  ground: '<path d="M1.2 13.8 6 5.8l2.6 3.8L10.7 7l4.1 6.8z"/>',
  flying: '<path d="M1.3 9.4C3.8 4.6 9 3 14.7 3.4c-1.5 1.5-2.6 2.1-4.6 2.6 2 .2 3.1.6 3.6 1.6-1.5.5-2.6.6-4.1.6 1.2.6 1.9 1.3 2 2.3-3 1.3-6.6 1.3-10.3-1.1z"/>',
  psychic: '<path fill-rule="evenodd" d="M8 3.8C4.4 3.8 1.8 8 1.8 8s2.6 4.2 6.2 4.2 6.2-4.2 6.2-4.2S11.6 3.8 8 3.8zm0 2.1a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2z"/>',
  bug: '<path d="M7.4 4.4a4.3 5.2 0 0 0-3.8 5.1 4.3 5.2 0 0 0 3.8 5.1zM8.6 4.4a4.3 5.2 0 0 1 3.8 5.1 4.3 5.2 0 0 1-3.8 5.1z"/><path d="M6.4 3.8 5 1.6M9.6 3.8 11 1.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
  rock: '<path d="M4 4.2 9.6 2.2 14.2 5.9l-1 6.2-5.6 2.6-5.1-3.6z"/><path class="k" d="M6 6.5l3.2 1.2M9.2 7.7l1.6 3.4" stroke-width="1.2" stroke-linecap="round" fill="none"/>',
  ghost: '<path d="M2.8 14.2V7.6a5.2 5.2 0 0 1 10.4 0v6.6l-1.8-1.3-1.8 1.3L8 13l-1.6 1.2-1.8-1.3z"/><circle class="k" cx="6.2" cy="7.8" r="1.1"/><circle class="k" cx="9.8" cy="7.8" r="1.1"/>',
  dragon: '<path d="M2.6 14.4c1-5.2 3.7-9.4 8.9-12.6-1.5 2.7-1.9 4.5-1.7 6.3 1.7-1.7 3.3-2.3 4.8-2.3-1.9 1.7-2.7 3.5-2.8 5.6-1.8-1.6-5.3-.1-9.2 3z"/>',
  dark: '<path d="M12.9 10.6A5.7 5.7 0 1 1 7 2.4a4.8 4.8 0 0 0 5.9 8.2z"/>',
  steel: '<path d="M8 1.6 13.6 4.8v6.4L8 14.4 2.4 11.2V4.8z"/><circle class="k" cx="8" cy="8" r="2.4"/>',
  fairy: '<path d="M8 1.2c.6 3.5 2 5.1 5.7 6.8C10 9.7 8.6 11.3 8 14.8 7.4 11.3 6 9.7 2.3 8 6 6.3 7.4 4.7 8 1.2z"/>',
};
export function typeGlyph(t, cls = '') {
  return `<svg class="tg ${cls}" viewBox="0 0 16 16" aria-hidden="true">${GLYPH[t] || GLYPH.normal}</svg>`;
}
export function typeChip(t, { small = false } = {}) {
  return `<span class="type-chip ${small ? 'sm' : ''}" style="--tc:${TYPES[t].color}">${typeGlyph(t)}<b>${TYPES[t].name}</b></span>`;
}

// ───────────── 徽章 ─────────────
const SHAPE = {
  hex: 'M12 1.6 21.2 7v10L12 22.4 2.8 17V7z',
  oct: 'M8 1.8h8l6.2 6.2v8L16 22.2H8L1.8 16V8z',
  shield: 'M12 1.6l9.2 3.6V12c0 5-4 8.7-9.2 10.3C6.8 20.7 2.8 17 2.8 12V5.2z',
  diamond: 'M12 1.2 22.8 12 12 22.8 1.2 12z',
  drop: 'M12 1.4s8.8 8 8.8 12.8a8.8 8.8 0 0 1-17.6 0C3.2 9.4 12 1.4 12 1.4z',
  leaf: 'M2.8 21.2C2.8 9.4 9 2.8 21.2 2.8c0 12.2-6.4 18.4-18.4 18.4z',
  burst: 'M12 1.2l2.7 4.2 4.9-.9-.9 4.9 4.2 2.7-4.2 2.7.9 4.9-4.9-.9-2.7 4.2-2.7-4.2-4.9.9.9-4.9L1.2 12l4.2-2.7-.9-4.9 4.9.9z',
  round: 'M12 1.6a10.4 10.4 0 1 1 0 20.8 10.4 10.4 0 0 1 0-20.8z',
};
const TYPE_SHAPE = { rock: 'hex', water: 'drop', electric: 'shield', grass: 'leaf', poison: 'round', psychic: 'diamond', fire: 'burst', ground: 'oct', flying: 'diamond', bug: 'round', normal: 'round', ghost: 'shield', fighting: 'oct', steel: 'hex', ice: 'burst', dragon: 'shield', dark: 'diamond', fairy: 'burst' };
export function badgeArt(type, got = true, cls = '') {
  const d = SHAPE[TYPE_SHAPE[type] || 'round'];
  const c = TYPES[type].color;
  if (!got) return `<svg class="art-badge empty ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.45)" stroke-width="1.6" stroke-dasharray="2.4 2.2"/></svg>`;
  return `<svg class="art-badge ${cls}" viewBox="0 0 24 24" aria-hidden="true" style="--tc:${c}">
    <path d="${d}" fill="${c}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="${d}" fill="url(#badgeShine)" opacity=".55"/>
    <g transform="translate(6.4 6.4) scale(.7)" fill="#fff">${GLYPH[type] || ''}</g>
  </svg>`;
}
/** 页面里放一次的公共渐变定义 */
export const SVG_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="badgeShine" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
</defs></svg>`;

// ───────────── 地区风景（海报用） ─────────────
export function regionArt(id) {
  const A = {
    qinglan: `
      <rect width="320" height="120" fill="#CDEFE0"/>
      <circle cx="250" cy="34" r="18" fill="#FFE98A"/>
      <path d="M0 78c40-22 80-26 120-12s76 10 110-6 64-16 90-4v64H0z" fill="#9AD8B4"/>
      <g fill="#6E8CB0" opacity=".55"><rect x="230" y="46" width="12" height="40"/><rect x="246" y="36" width="14" height="50"/><rect x="264" y="52" width="10" height="34"/><rect x="278" y="42" width="16" height="44"/></g>
      <path d="M0 96c50-18 110-20 170-6s110 10 150-4v34H0z" fill="#2FA36B" stroke="${INK}" stroke-width="2"/>
      <g transform="translate(78 44)"><path d="M0 46 4 6h6l4 40z" fill="#fff" stroke="${INK}" stroke-width="2"/><g transform="translate(7 8)" stroke="${INK}" stroke-width="2" fill="#FFD21F"><path d="M0 0l-2-24 6 1z"/><path d="M0 0l24-2-1 6z"/><path d="M0 0l2 24-6-1z"/><path d="M0 0l-24 2 1-6z"/></g><circle cx="7" cy="8" r="3" fill="${INK}"/></g>
      <path d="M150 120c10-14 26-22 44-24" fill="none" stroke="#F5F0D8" stroke-width="7" stroke-linecap="round"/>`,
    jinsui: `
      <rect width="320" height="120" fill="#FFE3A3"/>
      <circle cx="96" cy="56" r="30" fill="#FFB347"/>
      <g fill="#E0A20E"><path d="M0 84h320v36H0z"/></g>
      <g fill="none" stroke="#C88A06" stroke-width="2" opacity=".8"><path d="M0 92c60-6 120-6 180 0s100 6 140 0"/><path d="M0 102c60-6 120-6 180 0s100 6 140 0"/><path d="M0 112c60-6 120-6 180 0s100 6 140 0"/></g>
      <g transform="translate(206 22)" stroke="${INK}" stroke-width="2" stroke-linejoin="round">
        <path d="M14 62V44h24v18z" fill="#D2483A"/><path d="M4 46h44l-8-8H12z" fill="#3B2E2A"/>
        <path d="M17 38V26h18v12z" fill="#D2483A"/><path d="M8 28h36l-7-8H15z" fill="#3B2E2A"/>
        <path d="M20 20v-8h12v8z" fill="#D2483A"/><path d="M12 13h28l-6-7H18z" fill="#3B2E2A"/><path d="M26 6V0" stroke-width="2.5"/>
      </g>
      <g fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"><path d="M40 24l5 3 5-3"/><path d="M58 16l4 2.5 4-2.5"/></g>`,
    shanhu: `
      <rect width="320" height="120" fill="#BDEEFF"/>
      <circle cx="60" cy="28" r="16" fill="#FFE98A"/>
      <path d="M170 70 206 22h18l38 48z" fill="#8C4A3A" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M206 22c4 4 12 4 18 0l-5 9h-8z" fill="#FF7A45"/>
      <g fill="#fff" opacity=".85"><circle cx="214" cy="10" r="7"/><circle cx="226" cy="6" r="5"/></g>
      <path d="M0 74h320v46H0z" fill="#26A9D8"/>
      <g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"><path d="M10 86c10-5 20-5 30 0M70 96c10-5 20-5 30 0M150 88c10-5 20-5 30 0M240 100c10-5 20-5 30 0"/></g>
      <path d="M0 108c40-10 80-10 120 0v12H0z" fill="#FFE2A8" stroke="${INK}" stroke-width="2"/>
      <g transform="translate(40 40)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M14 70c-2-22 0-40 6-56" fill="none" stroke="#7A4A2A" stroke-width="5"/><path d="M20 14C10 6 0 8-6 16c10-2 18 0 26-2zM20 14c4-10 14-14 24-10-8 2-16 6-24 10zM20 14c10-2 20 4 22 14-6-6-14-10-22-14zM20 14C14 22 6 26-2 26c6-6 14-10 22-12z" fill="#3BB273"/></g>`,
    shuangyuan: `
      <rect width="320" height="120" fill="#24407E"/>
      <path d="M-10 40C40 10 90 50 140 24s90 10 140-8 60 10 60 10" fill="none" stroke="#5CF2C1" stroke-width="10" opacity=".45" stroke-linecap="round"/>
      <path d="M-10 54C50 28 100 60 160 36s100 4 170-10" fill="none" stroke="#7FD4FF" stroke-width="6" opacity=".4" stroke-linecap="round"/>
      <g fill="#fff"><circle cx="30" cy="16" r="1.4"/><circle cx="120" cy="10" r="1.2"/><circle cx="210" cy="18" r="1.4"/><circle cx="290" cy="12" r="1.2"/></g>
      <path d="M0 96 60 40l30 26 40-40 60 54 40-30 90 46v24H0z" fill="#E8F3FF" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M60 40l10 20-16-4zM130 26l14 26-20-8z" fill="#A9C9EE"/>
      <g transform="translate(232 34)" stroke="${INK}" stroke-width="2" stroke-linejoin="round"><path d="M6 62V18h20v44z" fill="#C9D6EA"/><path d="M2 20 16 4l14 16z" fill="#3E8EDE"/><circle cx="16" cy="30" r="6" fill="#fff"/><path d="M16 26v4l3 2" fill="none"/></g>
      <g fill="#2E6B5A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"><path d="M20 112l12-26 12 26z"/><path d="M40 114l9-20 9 20z"/><path d="M286 114l10-22 10 22z"/></g>
      <path d="M0 112h320v8H0z" fill="#fff"/>`,
  };
  return `<svg class="art-region" viewBox="0 0 320 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${A[id] || A.qinglan}</svg>`;
}

// ───────────── 对战场景 ─────────────
export function sceneArt(terrain) {
  const S = {
    grass: `<rect width="400" height="300" fill="url(#sky-day)"/><g fill="#fff" opacity=".9"><ellipse cx="80" cy="50" rx="34" ry="12"/><ellipse cx="300" cy="34" rx="26" ry="9"/></g><path d="M0 140c60-30 120-34 190-14s140 12 210-8v182H0z" fill="#A6DCA0"/><path d="M0 170c70-20 150-22 230-8s120 6 170-4v142H0z" fill="#7CC46D"/><g fill="#5FAE54"><path d="M40 210l6-16 6 16z"/><path d="M330 236l6-16 6 16z"/><path d="M120 262l6-16 6 16z"/></g>`,
    forest: `<rect width="400" height="300" fill="#CFE8D0"/><g fill="#7FB27A"><path d="M20 150 50 70l30 80z"/><path d="M90 150l26-70 26 70z"/><path d="M280 150l30-84 30 84z"/><path d="M340 150l24-64 24 64z"/></g><g fill="#4F8F4E"><path d="M-10 170 26 90l36 80z"/><path d="M300 170l40-96 40 96z"/><path d="M200 168l30-70 30 70z"/></g><path d="M0 160h400v140H0z" fill="#6FB35E"/><path d="M0 160h400" stroke="#4F8F4E" stroke-width="3"/>`,
    water: `<rect width="400" height="300" fill="#C4ECFF"/><path d="M0 140h400v160H0z" fill="#3DB3E6"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M30 170c14-6 28-6 42 0M150 190c14-6 28-6 42 0M290 168c14-6 28-6 42 0M220 240c14-6 28-6 42 0M60 250c14-6 28-6 42 0"/></g><path d="M0 140h400" stroke="#2A93C4" stroke-width="3"/>`,
    sea: `<rect width="400" height="300" fill="url(#sky-day)"/><circle cx="330" cy="50" r="20" fill="#FFE98A"/><path d="M0 130h400v170H0z" fill="#26A9D8"/><g fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="M20 160c14-6 28-6 42 0M140 176c14-6 28-6 42 0M280 156c14-6 28-6 42 0M200 226c14-6 28-6 42 0M50 246c14-6 28-6 42 0"/></g>`,
    cave: `<rect width="400" height="300" fill="#3B3346"/><g fill="#2A2433"><path d="M0 0h400v40l-20 30-20-30-30 50-30-50-24 36-26-36-40 60-30-60-30 44-24-44-30 34-30-34-22 30-24-30z"/></g><g fill="#7EE0FF" opacity=".85"><path d="M60 150l8-22 8 22z"/><path d="M330 130l6-18 6 18z"/></g><path d="M0 170c80-14 160-16 240-6s110 6 160 0v136H0z" fill="#5B4B45"/>`,
    mountain: `<rect width="400" height="300" fill="#D9ECFF"/><path d="M0 160 90 50l60 70 60-90 90 110 100-60v220H0z" fill="#A8B6CC"/><path d="M90 50l14 22-24-4zM210 30l20 30-30-10z" fill="#fff"/><path d="M0 180c90-16 180-18 270-6s100 6 130 0v126H0z" fill="#B59F7D"/>`,
    city: `<rect width="400" height="300" fill="#D7E2F2"/><g fill="#A9B7CC"><rect x="10" y="60" width="50" height="110"/><rect x="70" y="30" width="40" height="140"/><rect x="250" y="50" width="56" height="120"/><rect x="316" y="80" width="40" height="90"/></g><g fill="#fff" opacity=".7"><rect x="20" y="74" width="8" height="8"/><rect x="38" y="74" width="8" height="8"/><rect x="80" y="44" width="8" height="8"/><rect x="94" y="64" width="8" height="8"/><rect x="262" y="66" width="8" height="8"/><rect x="282" y="86" width="8" height="8"/></g><path d="M0 170h400v130H0z" fill="#A5ADB8"/><path d="M0 230h400" stroke="#fff" stroke-width="4" stroke-dasharray="26 18"/>`,
    snow: `<rect width="400" height="300" fill="#E7F4FF"/><path d="M0 150c70-40 130-40 200-10s140 20 200-6v166H0z" fill="#fff"/><path d="M0 190c90-20 180-20 270-6s100 6 130 0v116H0z" fill="#F4FAFF"/><g fill="#B8D6F2"><circle cx="40" cy="40" r="3"/><circle cx="140" cy="80" r="2.5"/><circle cx="260" cy="30" r="3"/><circle cx="350" cy="90" r="2.5"/><circle cx="200" cy="120" r="2"/></g>`,
    volcano: `<rect width="400" height="300" fill="url(#sky-dusk)"/><path d="M60 170 170 40h60l110 130z" fill="#6A2F28"/><path d="M170 40c10 10 50 10 60 0l-10 20h-40z" fill="#FF7A2F"/><path d="M0 170h400v130H0z" fill="#7D3B2F"/><g fill="none" stroke="#FF8A3D" stroke-width="3" stroke-linecap="round"><path d="M40 210l30 10 20-8M250 240l40 6 24-12"/></g>`,
    ruins: `<rect width="400" height="300" fill="#F3E6C8"/><g fill="#D9C79E" stroke="${INK}" stroke-width="2" opacity=".9"><rect x="40" y="70" width="26" height="100"/><rect x="100" y="100" width="26" height="70"/><rect x="300" y="60" width="26" height="110"/><path d="M290 60h46v-12h-46z"/></g><path d="M0 170h400v130H0z" fill="#D2B583"/>`,
    night: `<rect width="400" height="300" fill="url(#sky-night)"/><circle cx="320" cy="56" r="22" fill="#FFF3B0"/><circle cx="330" cy="50" r="20" fill="#24407E" opacity=".9"/><g fill="#fff"><circle cx="40" cy="40" r="1.6"/><circle cx="110" cy="80" r="1.3"/><circle cx="190" cy="30" r="1.6"/><circle cx="250" cy="100" r="1.2"/><circle cx="70" cy="120" r="1.2"/></g><path d="M0 170c80-14 160-16 240-6s110 6 160 0v136H0z" fill="#2E4A3C"/>`,
    gym: `<rect width="400" height="300" fill="#E9DFCF"/><g fill="#D1C3AC"><rect x="0" y="0" width="400" height="30"/></g><g><rect x="40" y="30" width="30" height="60" fill="#EF3E2E" stroke="${INK}" stroke-width="2"/><rect x="330" y="30" width="30" height="60" fill="#2F7FE0" stroke="${INK}" stroke-width="2"/></g><path d="M0 150h400v150H0z" fill="#C89A68"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".7"><ellipse cx="200" cy="225" rx="150" ry="48"/><path d="M200 150v150"/></g>`,
    league: `<rect width="400" height="300" fill="#2E2366"/><g fill="#F2B417" opacity=".9"><rect x="30" y="0" width="16" height="150"/><rect x="354" y="0" width="16" height="150"/></g><g fill="#3D2F85"><path d="M110 0h40l-20 110zM250 0h40l-20 110z"/></g><path d="M0 150h400v150H0z" fill="#6A4FC8"/><g fill="none" stroke="#F2B417" stroke-width="3" opacity=".8"><ellipse cx="200" cy="225" rx="150" ry="48"/><path d="M200 190l10 22h24l-19 14 7 23-22-14-22 14 7-23-19-14h24z"/></g>`,
  };
  return `<svg class="art-scene" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
    <linearGradient id="sky-day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD3FF"/><stop offset="1" stop-color="#E6F7FF"/></linearGradient>
    <linearGradient id="sky-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A6B"/><stop offset="1" stop-color="#FFD8A8"/></linearGradient>
    <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D2A5C"/><stop offset="1" stop-color="#3B5794"/></linearGradient>
  </defs>${S[terrain] || S.grass}</svg>`;
}

// ───────────── 道具 ─────────────
export function itemArt(id, cls = '') {
  if (['ball', 'greatball', 'ultraball', 'masterball'].includes(id)) return ballArt(id, cls);
  const I = {
    potion: `<path d="M12 4h8M13 4v5l-5 6v11a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V15l-5-6V4" fill="#B57BEA" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M9 18h14v6H9z" fill="#fff" opacity=".85"/>`,
    superpotion: `<path d="M12 4h8M13 4v5l-5 6v11a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V15l-5-6V4" fill="#FFD21F" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M16 17v8M12 21h8" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
    berry: `<circle cx="16" cy="18" r="10" fill="#FF9A2E" stroke="${INK}" stroke-width="2.2"/><path d="M16 8c0-3 2-5 6-5-1 3.5-3 5-6 5z" fill="#3BB273" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="15" r="2" fill="#fff" opacity=".7"/>`,
    fullheal: `<rect x="5" y="11" width="22" height="11" rx="5.5" fill="#fff" stroke="${INK}" stroke-width="2.2"/><path d="M16 11h5.5a5.5 5.5 0 0 1 0 11H16z" fill="#EF3E2E" stroke="${INK}" stroke-width="2.2"/>`,
    revive: `<path d="M16 28V14" stroke="${INK}" stroke-width="2.2"/><path d="M16 15C16 9 12 5 5 5c0 6 4 10 11 10zM16 18c0-5 4-8 11-8 0 5-4 8-11 8z" fill="#FFC93C" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`,
    firestone: gem('#FF6B3D', 'fire'),
    waterstone: gem('#3FA0FF', 'water'),
    thunderstone: gem('#FFD21F', 'electric'),
    candy: `<circle cx="16" cy="16" r="7" fill="#56C2FF" stroke="${INK}" stroke-width="2.2"/><path d="M9.4 14 3 10v12l6.4-4zM22.6 14 29 10v12l-6.4-4z" fill="#FF8AD8" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M13 13l6 6" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    nugget: `<path d="M6 20c-2-5 2-10 7-11 3-4 9-3 11 1 4 1 5 6 2 9-1 4-6 6-10 5-4 2-9 0-10-4z" fill="#F2B417" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 13c2-1 4-1 5 0" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
    fossil: `<path d="M16 28c-6.5 0-11-4.5-11-11a11 11 0 0 1 22 0c0 6.5-4.5 11-11 11z" fill="#E8D3A8" stroke="${INK}" stroke-width="2.2"/><path d="M16 28V8M16 28 8.5 11M16 28l7.5-17" stroke="${INK}" stroke-width="1.8" fill="none"/>`,
    rod: `<path d="M5 28 25 5" stroke="#8A5A2E" stroke-width="3" stroke-linecap="round"/><path d="M25 5v15" stroke="${INK}" stroke-width="1.6"/><circle cx="25" cy="22" r="2.6" fill="#EF3E2E" stroke="${INK}" stroke-width="1.6"/>`,
    bike: `<circle cx="9" cy="21" r="5" fill="none" stroke="${INK}" stroke-width="2.4"/><circle cx="24" cy="21" r="5" fill="none" stroke="${INK}" stroke-width="2.4"/><path d="M9 21l5-9h7l3 9M14 12l3 9H9M19 8h4" fill="none" stroke="#EF3E2E" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`,
    oldmap: `<path d="M4 8l8-3 8 3 8-3v19l-8 3-8-3-8 3z" fill="#F2DEB0" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M17 13l4 4M21 13l-4 4" stroke="#EF3E2E" stroke-width="2.2" stroke-linecap="round"/><path d="M8 20c2-3 5-4 7-3" stroke="${INK}" stroke-width="1.4" stroke-dasharray="2 2" fill="none"/>`,
  };
  return `<svg class="art-item ${cls}" viewBox="0 0 32 32" aria-hidden="true">${I[id] || I.potion}</svg>`;
}
function gem(color, type) {
  return `<path d="M9 5h14l5 7-12 16L4 12z" fill="${color}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 12h24M9 5l3 7 4-7 4 7 3-7M12 12l4 16 4-16" fill="none" stroke="${INK}" stroke-width="1.2" opacity=".55"/>`;
}
