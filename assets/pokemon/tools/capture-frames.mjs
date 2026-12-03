// 连拍：点完招式后连续截图，用来抓招式特效的动画帧（本地调试用）
import { writeFileSync, mkdirSync } from 'node:fs';

const PORT = 9333;
const OUT = 'G:/trainer-life-sim/.dsh-acl-recovery/frames';
mkdirSync(OUT, { recursive: true });
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && t.url.includes('8799'));
if (!page) throw new Error('no page');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send('Page.enable');
await sleep(500);
// 打开出招菜单并选第一个招式
const opened = await evalJs(`(() => {
  const vis = (b) => b.offsetParent !== null;
  const fight = [...document.querySelectorAll('button')].filter(vis).find((b) => b.textContent.trim() === '战斗');
  if (!fight) return 'no-fight';
  fight.click();
  const mv = [...document.querySelectorAll('button')].filter(vis).find((b) => /威力/.test(b.textContent));
  if (!mv) return 'no-move';
  mv.click();
  return 'move:' + mv.textContent.replace(/\\s+/g, ' ').slice(0, 20);
})()`);
console.log('click →', opened);

const shots = +(process.env.FRAMES || 10);
for (let i = 0; i < shots; i++) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(`${OUT}/f${String(i).padStart(2, '0')}.png`, Buffer.from(shot.result.data, 'base64'));
  await sleep(+(process.env.GAP || 110));
}
console.log('frames saved', shots, '→', OUT);
ws.close();