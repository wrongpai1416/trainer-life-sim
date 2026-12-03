import { readdirSync, statSync, readFileSync } from 'node:fs';
const base = 'G:/trainer-life-sim/assets/pokemon/';
const count = (dir) => {
  const files = readdirSync(base + dir);
  let bytes = 0;
  let bad = 0;
  for (const f of files) {
    bytes += statSync(base + dir + '/' + f).size;
    const b = readFileSync(base + dir + '/' + f).subarray(0, 8);
    if (!(b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)) bad++;
  }
  return { n: files.length, mb: (bytes / 1048576).toFixed(1), bad };
};
const sp = count('sprites');
const it = count('items');
console.log('sprites', sp.n, 'items', it.n, 'totalMB', (Number(sp.mb) + Number(it.mb)).toFixed(1));
console.log('badPNG sprites=' + sp.bad, 'items=' + it.bad);
console.log('fx:', readdirSync(base + 'fx').join(', '));
const one = statSync(base + 'sprites/0025.png');
console.log('0025.png', one.size, 'bytes');