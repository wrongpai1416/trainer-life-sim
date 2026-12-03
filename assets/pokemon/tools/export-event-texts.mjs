// 导出事件纯文本 + 事件规则说明 → docs/事件纯文本与规则.md 与 docs/event-texts.json
// 用法：node assets/pokemon/tools/export-event-texts.mjs
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'public/js/data/events';
const FILES = ['story.js', 'wild.js', 'travel.js', 'party.js', 'paths.js', 'regional.js', 'memes.js'];
const LABEL = {
  story: '主线剧情',
  wild: '野外 / 收服',
  travel: '路上随机事件',
  party: '队伍 / 伙伴',
  paths: '支线',
  regional: '地区专属',
  memes: '玩梗',
};

const hasCJK = (s) => /[\u4e00-\u9fff]/.test(s);
const clean = (s) => s.replace(/\\n/g, '\n').replace(/\\'/g, "'").replace(/\\`/g, '`').replace(/\\\$/g, '$');

function grab(block, key) {
  const m = block.match(new RegExp(`\\b${key}:\\s*(['"\`])((?:\\\\.|(?!\\1)[\\s\\S])*?)\\1`));
  return m ? clean(m[2]) : '';
}

function splitBlocks(file) {
  const text = fs.readFileSync(path.join(DIR, file), 'utf8');
  const marks = [...text.matchAll(/\bid:\s*'([a-z0-9_]+)'/g)];
  return marks.map((m, i) => ({
    id: m[1],
    block: text.slice(m.index, i + 1 < marks.length ? marks[i + 1].index : text.length),
  }));
}

// 抽取事件块里的文案：优先识别 title/text/label/note 等键，其余含中文的字符串按出现顺序补上
function extractLines(block) {
  const found = [];
  const keyed = /\b(title|text|label|note|tag|desc)\s*:\s*(['"`])((?:\\.|(?!\2)[\s\S])*?)\2/g;
  for (const m of block.matchAll(keyed)) {
    const role = { title: '标题', text: '正文', label: '选项', note: '备注', tag: '标签', desc: '说明' }[m[1]];
    found.push({ at: m.index, role, text: clean(m[3]) });
  }
  // 模板字符串（常见于 [标题, 正文] 配对）
  for (const m of block.matchAll(/`((?:\\`|[^`])*)`/g)) {
    const s = clean(m[1]);
    if (!hasCJK(s) && !/\{(lead|player|rival|prof|w|a|b)\}/.test(s)) continue;
    found.push({ at: m.index, role: '文案', text: s });
  }
  // 普通字符串里含中文、且不是被键接住的
  for (const m of block.matchAll(/(['"])((?:\\.|(?!\1)[^\n])*?)\1/g)) {
    const s = clean(m[2]);
    if (!hasCJK(s) || s.length < 6) continue;
    found.push({ at: m.index, role: '文案', text: s });
  }
  found.sort((a, b) => a.at - b.at);
  // 按文本去重：同一段文字只保留一次，优先保留 标题/正文/选项 这类带角色的行
  const out = [];
  const index = new Map();
  for (const f of found) {
    const text = f.text.trim();
    if (!text) continue;
    const prev = index.get(text);
    if (prev === undefined) {
      index.set(text, out.length);
      out.push({ role: f.role, text });
    } else if (out[prev].role === '文案' && f.role !== '文案') {
      out[prev].role = f.role;
    }
  }
  return out;
}

const events = [];
// 野外通用开场白（wild.js 里的 INTRO 表，多个事件共用）
function parseWildIntro() {
  const text = fs.readFileSync(path.join(DIR, 'wild.js'), 'utf8');
  const start = text.indexOf('const INTRO = {');
  const end = text.indexOf('\n};', start);
  const block = text.slice(start, end);
  const out = [];
  const habRe = /\n  (\w+):\s*\[/g;
  const marks = [...block.matchAll(habRe)];
  for (let i = 0; i < marks.length; i++) {
    const from = marks[i].index;
    const to = i + 1 < marks.length ? marks[i + 1].index : block.length;
    const seg = block.slice(from, to);
    const pairs = [...seg.matchAll(/\[\s*'([^']*)'\s*,\s*'((?:\\.|[^'])*)'\s*\]/g)].map((m) => [m[1], m[2]]);
    out.push({ habitat: marks[i][1], pairs });
  }
  return out;
}
const WILD_INTRO = parseWildIntro();
for (const file of FILES) {
  for (const { id, block } of splitBlocks(file)) {
    const lines = extractLines(block);
    const titleLine = lines.find((l) => l.role === '标题') || lines.find((l) => hasCJK(l.text));
    const title = titleLine ? titleLine.text : '（动态生成）';
    if (!lines.length) lines.push({ role: '说明', text: '开场白按栖息地随机生成，见本文件末尾「野外遭遇通用开场白」。' });
    events.push({
      file,
      id,
      type: grab(block, 'type') || 'travel',
      group: grab(block, 'group'),
      weight: grab(block, 'weight').replace(/=>|function/, '按条件'),
      repeat: /repeat:\s*true/.test(block),
      minCh: grab(block, 'minCh'),
      maxCh: grab(block, 'maxCh'),
      region: grab(block, 'region'),
      title,
      lines,
    });
  }
}

const byFile = (f) => events.filter((e) => e.file === f);
const meta = (e) => {
  const bits = [`\`${e.id}\``];
  if (e.type !== 'travel') bits.push(`type: ${e.type}`);
  if (e.group) bits.push(`group: ${e.group}`);
  if (e.weight) bits.push(`weight: ${e.weight}`);
  if (e.minCh) bits.push(`minCh: ${e.minCh}`);
  if (e.maxCh) bits.push(`maxCh: ${e.maxCh}`);
  if (e.region) bits.push(`region: ${e.region.replace(/\s+/g, ' ')}`);
  if (e.repeat) bits.push('repeat');
  return bits.join(' · ');
};

const RULES = `# 事件纯文本与规则

> 本文分两部分：**第一部分是事件规则（写事件要看这个）**，**第二部分是全部事件的纯文本**（不含代码，只有文案）。
> 自动生成：\`node assets/pokemon/tools/export-event-texts.mjs\`，生成时间以文件修改时间为准。
> 机器可读版：\`docs/event-texts.json\`。

---

# 第一部分 · 事件规则

## 1. 文件位置与注册

事件是普通的 JS 对象数组，放在 \`public/js/data/events/\`：

| 文件 | 用途 |
|---|---|
| \`story.js\` | 主线剧情节点（\`type: 'beat'\`，由剧本队列调用，不进随机池） |
| \`travel.js\` | 路上随机事件（道具、训练家、城镇、生活） |
| \`wild.js\` | 野外遭遇与收服 |
| \`party.js\` | 队伍、伙伴、孵蛋、家庭 |
| \`paths.js\` | 支线（牧场、博士、钓鱼、流星雨） |
| \`regional.js\` | 九个地区各自的事件 |
| \`memes.js\` | 玩梗事件 |

新增文件后，必须在 \`public/js/data/events/index.js\` 里 \`import\` 并加入 \`ALL\` 数组；否则不会生效。id 重复会在控制台警告，后注册的覆盖先注册的。

## 2. 事件对象的字段

\`\`\`js
{
  id: 'kanto_lavender_tower', // 必填，全局唯一
  type: 'travel',             // 'travel' 才会进路上的随机池；'beat' 是剧情节点
  group: 'region',            // 可选。最近出现过同组事件时，权重 ×0.5
  weight: 4,                  // 可选，默认 10。数字或 (ctx) => 数字
  repeat: false,              // 可选，默认 false。为 true 时允许重复出现
  max: 3,                     // 可选。总共最多出现 max 次（按看到次数计数）
  minCh: 2,                   // 可选。至少拿到 2 枚徽章后才会出现
  maxCh: 4,                   // 可选。超过 4 枚徽章后不再出现
  region: ['kanto'],          // 可选。只在指定地区出现（地区 key 见下）
  when(ctx) { return true; }, // 可选。返回 false 则不出现
  run(ctx) {                  // 必填。返回一张卡片或卡片数组
    return {
      icon: 'bell',           // 图标 key，见 public/js/ui/icons.js
      title: '缘朱市的铃铛塔',
      text: '正文……',
      choices: [              // 可选。没有 choices 就是一张普通叙事卡
        { key: 'ring', label: '敲一下钟' },
        { key: 'no', label: '算了', disabled: true, note: '……' },
      ],
    };
  },
  on: {                       // 可选。与 choices 的 key 对应
    ring(ctx) { return { icon: 'bell', title: '钟声', text: '……' }; },
    no(ctx)   { return { title: '算了', text: '……' }; },
  },
}
\`\`\`

## 3. 引擎怎么挑事件（public/js/core/game.js 的 pickTravel）

1. 只从 \`TRAVEL_EVENTS\`（\`type === 'travel'\`）里挑。
2. 过滤：\`repeat: false\` 且已经出现过 → 排除；\`max\` 达到 → 排除；\`minCh/maxCh\` 按徽章数判断；\`region\` 不含当前地区 → 排除；\`when(ctx)\` 为 false → 排除。
3. 加权：\`weight\` 默认 10；如果在最近 4 个事件里出现过，权重 ×0.15；如果最近出现过同 \`group\` 的事件，权重 ×0.5。
4. 池子被过滤空时，退回 \`walk_plain\` 兜底事件。

## 4. 卡片能返回什么

\`run()\` / \`on()\` 返回一个对象（或数组，多个对象会依次成卡）：

| 字段 | 说明 |
|---|---|
| \`icon\` | 图标 key（\`public/js/ui/icons.js\` 里的名字），可选 |
| \`title\` / \`text\` | 标题与正文，支持占位符 |
| \`choices\` | 选项数组，每项 \`{ key, label, tag?, disabled?, note?, hidden? }\` |
| \`kind\` / \`tag\` / \`tone\` / \`meta\` | 可选，卡片的样式与附加信息 |
| \`mon\` / \`battle\` 等 | 由 ctx 辅助函数生成的特殊卡片（捕捉、对战、进化） |

注意：卡片的 \`vars\` 不是写在 spec 里的，而是读 \`ctx.vars\`；选择之后 \`ctx.vars\` 会清空，跨步骤请用 \`ctx.data\`。

## 5. 占位符（由 fill() 替换）

| 占位符 | 含义 |
|---|---|
| \`{player}\` | 玩家名字 |
| \`{rival}\` | 劲敌名字 |
| \`{prof}\` | 当前地区的博士 |
| \`{region}\` / \`{rshort}\` | 当前地区全名 / 简称 |
| \`{home}\` / \`{town}\` / \`{route}\` / \`{place}\` | 家乡 / 当前城镇 / 当前路线 / 当前地点 |
| \`{villain}\` / \`{grunt}\` / \`{boss}\` | 反派组织名 / 杂兵称呼 / 首领名 |
| \`{festival}\` | 当前地区的节日名 |
| \`{lead}\` | 队首宝可梦（带【】） |
| \`{money}\` | 当前金钱 |
| \`{food}\` / \`{landmark}\` | 当前地区的食物 / 地标（随机取一个） |

另外 \`ctx.vars\` 里设置的键（如 \`ctx.vars.w = ctx.nm(sp)\`）可以直接用 \`{w}\` 引用；未知占位符原样保留。

## 6. ctx 常用 API

- 随机：\`rand()\`、\`ri(a, b)\`、\`pick(arr)\`、\`chance(p)\`、\`shuffle(arr)\`、\`weighted(arr, fn)\`
- 属性 / 标签：\`attr(k)\`、\`attrUp(k, n)\`、\`talent(id)\`、\`tflag(f)\`、\`flag/set(k, v)\`、\`count(k)\`
- 物品：\`has(it)\`、\`give(it, n)\`、\`take(it, n)\`、\`money(n)\`、\`randomItem()\`
- 队伍：\`party\`、\`alive\`、\`lead\`、\`hasType(t)\`、\`bond(m, n)\`、\`bondAll(n)\`、\`nm(sp)\`、\`mn(mon)\`、\`sp(id)\`、\`addMon(id, opt)\`、\`removeMon(m)\`
- 野外 / 对战：\`wild({ habitat, types, rarityMin, rarityMax })\`、\`wildChoices()\`、\`wildOn\`（从 common.js 引入）、\`team()\`、\`battle()\`、\`wildBattle()\`、\`catchP()\`、\`bestBall()\`
- 文本：\`say(title, text)\`、\`pushCard(spec)\`
- 结局：\`end(id, extra)\`

## 7. 地区 key

\`kanto\` 关东 · \`johto\` 城都 · \`hoenn\` 丰缘 · \`sinnoh\` 神奥 · \`unova\` 合众 · \`kalos\` 卡洛斯 · \`alola\` 阿罗拉 · \`galar\` 伽勒尔 · \`paldea\` 帕底亚

## 8. 写作上的几条约定（本作）

- **图鉴是固定文本，不要编**：可以写「图鉴响了」「船票夹进图鉴」，但不要写「图鉴上说你抓到它会吃掉训练家」这种原创设定。
- 涉及博士、冠军、道馆馆主等权威身份时，要么绑定具体官方角色说符合其身份的话，要么把来源降级成「论坛帖子」「路人」「旧书」。
- 传说类内容用「当地人说」「传闻」的口吻，不把猜测写成事实。
- 玩梗可以，但不写露骨内容；双关点到为止。

---

# 第二部分 · 全部事件纯文本

> 提取自源码，\`\${...}\` 这类模板表达式原样保留；动态拼接的文案可能散落在「文案」行里。
> 共 ${events.length} 个静态事件；另有 \`e4_*\` 四个四天王事件由函数动态生成，不在此表。

`;

const body = FILES.map((file) => {
  const list = byFile(file);
  const head = `## ${LABEL[file.replace('.js', '')] || file}（\`${file}\`，${list.length} 个）\n`;
  const items = list
    .map((e) => {
      const lines = e.lines
        .map((l) => `  - ${l.role}：${l.text.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()}`)
        .join('\n');
      return `### ${e.title}\n\n${meta(e)}\n\n${lines || '  - （无文案）'}\n`;
    })
    .join('\n');
  const intro =
    file === 'wild.js'
      ? `\n### 野外遭遇通用开场白（INTRO）\n\n> 下面的开场白由 \`habitatIntro\` 按栖息地随机挑选，\`{w}\` 会替换成精灵名。\n\n` +
        WILD_INTRO.map((h) => `**${h.habitat}**\n` + h.pairs.map(([t, d]) => `  - 标题：${t}\n    - 正文：${d}`).join('\n')).join('\n\n') +
        '\n'
      : '';
  return head + '\n' + items + intro;
}).join('\n---\n\n');

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/事件纯文本与规则.md', RULES + body);
fs.writeFileSync('docs/event-texts.json', JSON.stringify(events, null, 2));

// 纯文本版（不含 Markdown 符号，方便复制粘贴）
const txtLines = [
  `事件纯文本（共 ${events.length} 个静态事件）`,
  '格式：每行「角色：内容」。{w}、{lead} 等是占位符；${...} 是代码模板表达式。',
  '',
];
for (const file of FILES) {
  txtLines.push('='.repeat(60), `${LABEL[file.replace('.js', '')] || file}（${file}，${byFile(file).length} 个）`, '='.repeat(60), '');
  for (const e of byFile(file)) {
    txtLines.push(`[${e.id}] ${e.title}`);
    const extra = [e.type, e.group && `group: ${e.group}`, e.weight && `weight: ${e.weight}`, e.region && `region: ${e.region.replace(/\s+/g, ' ')}`]
      .filter(Boolean)
      .join(' · ');
    txtLines.push(`  属性：${extra}`);
    for (const l of e.lines) txtLines.push(`  ${l.role}：${l.text.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()}`);
    txtLines.push('');
  }
}
txtLines.push('='.repeat(60), '野外遭遇通用开场白（按栖息地随机）', '='.repeat(60), '');
for (const h of WILD_INTRO) {
  txtLines.push(`[${h.habitat}]`);
  for (const [t, d] of h.pairs) txtLines.push(`  标题：${t}`, `  正文：${d}`);
  txtLines.push('');
}
fs.writeFileSync('docs/事件纯文本.txt', txtLines.join('\n'));
console.log(`事件 ${events.length} 个 → docs/事件纯文本与规则.md`);
for (const f of FILES) console.log(` ${f}: ${byFile(f).length}`);