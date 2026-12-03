// 列出所有事件，生成 docs/事件清单.md
// 用法：node assets/pokemon/tools/list-events.mjs
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'public/js/data/events';
const FILES = ['story.js', 'wild.js', 'travel.js', 'party.js', 'paths.js', 'regional.js', 'memes.js', 'evolution.js', 'romance.js'];

function grab(block, key) {
  const m = block.match(new RegExp(`\\b${key}:\\s*(['"\`])((?:\\\\.|(?!\\1)[\\s\\S])*?)\\1`));
  return m ? m[2] : '';
}

function grabRaw(block, key) {
  const m = block.match(new RegExp(`\\b${key}:\\s*([^,\\n]+)`));
  return m ? m[1].trim() : '';
}

function firstIntro(block) {
  const m = block.match(/intro:\s*\[\s*\[\s*(['"`])([\s\S]*?)\1/);
  return m ? m[2] : '';
}

function parseFile(file) {
  const text = fs.readFileSync(path.join(DIR, file), 'utf8');
  // 以 id: 'xxx' 作为每个事件的分界
  const marks = [...text.matchAll(/\bid:\s*'([a-z0-9_]+)'/g)];
  const out = [];
  for (let i = 0; i < marks.length; i++) {
    const start = marks[i].index;
    const end = i + 1 < marks.length ? marks[i + 1].index : text.length;
    const block = text.slice(start, end);
    out.push({
      id: marks[i][1],
      type: grab(block, 'type') || 'travel',
      group: grab(block, 'group') || '',
      weight: grabRaw(block, 'weight'),
      repeat: /repeat:\s*true/.test(block),
      maxt: grab(block, 'max') || '',
      region: grab(block, 'region') || '',
      title: grab(block, 'title') || firstIntro(block) || '',
      file,
    });
  }
  return out;
}

const all = FILES.flatMap(parseFile).map((e) => ({
  ...e,
  weight: /=>|function/.test(e.weight) ? '按条件' : e.weight,
}));
const travel = all.filter((e) => e.type === 'travel');
const story = all.filter((e) => e.type !== 'travel');

const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ').replace(/\$\{[^}]*\}/g, '…');
const rows = (list) => list.map((e) => `| \`${e.id}\` | ${esc(e.title)} | ${e.type} | ${e.group || '—'} | ${e.weight || '—'} | ${e.file} |`).join('\n');

const md = `# 事件清单（自动生成，共 ${all.length} 个）

> 生成方式：\`node assets/pokemon/tools/list-events.mjs\`
> 事件文件：\`public/js/data/events/*.js\`，在 \`index.js\` 里注册。
> 标题是从源码里静态提取的，含 \`\${}\` 的模板部分显示为「…」；\`wild_basic\` 这类随机生成的标题抓不到，留空。

## 怎么替换一个事件

事件**不是单文件**，是 7 个 JS 文件里的对象数组，由 \`public/js/data/events/index.js\` 汇总。每个事件是独立的普通对象，替换方式有三种：

1. **改内容**：直接编辑对应文件里的对象（改文案、选项、奖励）。
2. **整条禁用**：删掉该对象，或给它加 \`when: () => false\`。
3. **新增**：新建一个文件（例如 \`festival.js\`），导出数组，在 \`index.js\` 里 \`import\` 并加进 \`ALL\`。

一个最小的事件长这样：

\`\`\`js
{
  id: 'party_something',      // 全局唯一，重复会警告
  type: 'travel',             // travel=路上随机；其它值不进随机池（剧情用）
  group: 'party',             // 同组事件最近提过会降权
  weight: 5,                  // 权重，数字或 (ctx) => 数字
  repeat: true,               // 是否允许重复出现
  when(ctx) { return true; }, // 可选：什么时候允许出现
  run(ctx) {
    return {
      icon: 'star',
      title: '标题',
      text: '正文，可用 {player} {lead} {money} 等占位符',
      choices: [
        { key: 'yes', label: '答应' },
        { key: 'no', label: '拒绝' },
      ],
    };
  },
  on: {
    yes(ctx) { ctx.money(100); return { title: '好的', text: '……' }; },
    no(ctx) { return { title: '算了', text: '……' }; },
  },
}
\`\`\`

## 汇总

| 文件 | 事件数 | 说明 |
|---|---|---|
${FILES.map((f) => {
  const n = all.filter((e) => e.file === f).length;
  return `| \`${f}\` | ${n} | ${f === 'story.js' ? '主线剧情' : f === 'travel.js' ? '路上随机事件' : f === 'wild.js' ? '野外/收服' : f === 'party.js' ? '队伍/伙伴' : f === 'paths.js' ? '支线与结局' : f === 'regional.js' ? '地区专属' : f === 'evolution.js' ? '进化' : f === 'romance.js' ? '情感线' : '玩梗'} |`;
}).join('\n')}

- 旅行随机事件（type: travel）：**${travel.length}** 个
- 剧情/其它：**${story.length}** 个

## 旅行随机事件（${travel.length}）

| id | 标题 | type | group | weight | 文件 |
|---|---|---|---|---|---|
${rows(travel)}

## 剧情与其它事件（${story.length}）

| id | 标题 | type | group | weight | 文件 |
|---|---|---|---|---|---|
${rows(story)}
`;

fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/事件清单.md', md);
fs.writeFileSync('docs/事件清单.json', JSON.stringify(all, null, 2));
console.log('事件总数', all.length, '| travel', travel.length, '| story', story.length);
console.log('生成 docs/事件清单.md 与 docs/事件清单.json');
