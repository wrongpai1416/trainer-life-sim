// 把 assets/pokemon/sprites 里的 1025 张全国图鉴立绘铺进 public/sprites，
// 文件名 = 游戏内编号（1~999 三位补零，1000+ 四位）。
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'G:/trainer-life-sim/assets/pokemon/sprites';
const DST = 'G:/trainer-life-sim/public/sprites';
const pad = n => (n < 1000 ? String(n).padStart(3, '0') : String(n));

mkdirSync(DST, { recursive: true });
const files = readdirSync(SRC).filter(f => /^\d{4}\.png$/.test(f));
let copied = 0, skipped = 0, bytes = 0;
for (const f of files) {
  const dex = parseInt(f.slice(0, 4), 10);
  const target = join(DST, pad(dex) + '.png');
  if (existsSync(target)) { skipped++; continue; }
  copyFileSync(join(SRC, f), target);
  copied++;
  bytes += (await import('node:fs')).statSync(target).size;
}
console.log(`source ${files.length} | copied ${copied} | skipped ${skipped} | ${(bytes / 1048576).toFixed(1)}MB`);