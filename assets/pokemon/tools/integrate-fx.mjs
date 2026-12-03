// 把 Showdown 招式特效素材接进游戏：
// 1) 复制精简后的图片到 public/fx/showdown/
// 2) 生成 public/fx/move-fx.json（招式 key → 图片，含按属性的兜底）
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const SRC = 'G:/trainer-life-sim/assets/pokemon/fx/showdown';
const DST = 'G:/trainer-life-sim/public/fx/showdown';
mkdirSync(DST, { recursive: true });

const skip = /^(bg-|client-|mafia-|hangman|closebuttonsheet|groupchat|versus|mail|mute|pointer|sound|switchleft|switchright|item$|topbar)/;
const files = readFileSync('G:/trainer-life-sim/assets/pokemon/data/fx-manifest.json', 'utf8');
const manifest = JSON.parse(files);
const names = (manifest.files || []).map((x) => (typeof x === 'string' ? x : x.name)).filter(Boolean);
const copied = [];
for (const name of names) {
  const base = name.replace(/\.(png|jpg)$/, '');
  if (skip.test(base)) continue;
  const src = `${SRC}/${name}`;
  if (!existsSync(src)) continue;
  copyFileSync(src, `${DST}/${name}`);
  copied.push(name);
}

const anims = JSON.parse(readFileSync('G:/trainer-life-sim/assets/pokemon/data/move-anims.json', 'utf8'));
const moves = Object.entries(anims.moves || {});
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const byMove = {};
for (const [id, m] of moves) {
  const img = (m.images || []).find((i) => copied.includes(i + '.png') || copied.includes(i + '.jpg'));
  if (!img) continue;
  const file = copied.find((f) => f.startsWith(img + '.'));
  if (file) byMove[norm(id)] = file;
}

const typeFallback = {
  normal: 'impact.png', fire: 'fireball.png', water: 'waterwisp.png', electric: 'lightning.png',
  grass: 'leaf1.png', ice: 'iceball.png', fighting: 'fist.png', poison: 'poisonwisp.png',
  ground: 'rock1.png', flying: 'feather.png', psychic: 'mistball.png', bug: 'web.png',
  rock: 'rock2.png', ghost: 'shadowball.png', dragon: 'shadowball.png', dark: 'blackwisp.png',
  steel: 'gear.png', fairy: 'moon.png',
};
const out = { notice: '招式 key 已去掉连字符/下划线；没收录的招式按 typeFallback 播放。', typeFallback, moves: byMove };
writeFileSync('G:/trainer-life-sim/public/fx/move-fx.json', JSON.stringify(out, null, 2));
console.log('copied', copied.length, 'images; move map', Object.keys(byMove).length, 'moves');