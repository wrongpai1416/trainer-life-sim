// 用 CDP 驱动无头 Edge 走一遍开局，截图看精灵图实际效果（仅本地调试用）
import { writeFileSync } from 'node:fs';

const PORT = 9333;
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && t.url.includes('8799')) || list.find((t) => t.type === 'page');
if (!page) throw new Error('no page target');
const ws = new WebSocket(page.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (process.env.ERC) {
    if (msg.method === 'Runtime.exceptionThrown') console.log('[EXC]', msg.params.exceptionDetails?.exception?.description?.slice(0, 300));
    if (msg.method === 'Runtime.consoleAPICalled') console.log('[CONSOLE]', msg.params.args?.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
    if (msg.method === 'Log.entryAdded') console.log('[LOG]', msg.params.entry?.text?.slice(0, 200));
  }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => new Promise((resolve) => {
  const id = ++seq;
  pending.set(id, resolve);
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  return r.result?.result?.value;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send('Page.enable');
if (process.env.ERC) { await send('Runtime.enable'); await send('Log.enable'); }
if (process.env.HARD) {
  await send('Network.enable');
  await send('Network.setCacheDisabled', { cacheDisabled: true });
  await send('Page.reload', { ignoreCache: true });
  await sleep(2000);
}
await sleep(1500);

const CLICK = (text) => `(() => {
  const clean = (s) => s.replace(/\\s+/g, '');
  const visible = (x) => !!(x.offsetWidth || x.offsetHeight || x.getClientRects().length);
  const btns = [...document.querySelectorAll('button, .btn, [role=button]')].filter(visible);
  const b = btns.find(x => clean(x.textContent) === clean(${JSON.stringify(text)}))
    || btns.find(x => clean(x.textContent).includes(clean(${JSON.stringify(text)})));
  if (!b) return 'notfound:' + document.body.innerText.slice(0, 200);
  b.click(); return 'clicked:' + b.textContent.trim().slice(0, 20);
})()`;

const steps = process.argv.slice(2);
for (const t of steps) {
  if (t.startsWith('=')) {
    console.log(t.slice(1), '→', String(await evalJs(t.slice(1))).slice(0, 400));
  } else {
    console.log(t, '→', await evalJs(CLICK(t)));
  }
  await sleep(process.env.WAIT ? +process.env.WAIT : process.env.FAST ? 200 : 700);
}
const text = await evalJs('document.body.innerText.slice(0,600)');
console.log('--- 页面文本 ---\n' + text);
if (process.env.SHOT_DELAY) await sleep(+process.env.SHOT_DELAY);
const shot = await send('Page.captureScreenshot', { format: 'png' });
writeFileSync('G:/trainer-life-sim/.dsh-acl-recovery/game.png', Buffer.from(shot.result.data, 'base64'));
console.log('screenshot saved');
ws.close();