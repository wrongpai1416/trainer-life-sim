// 生成 public/sprites/README.md（精灵图片清单）。新增精灵后运行：npm run sprites
import fs from 'node:fs';
import { SPECIES_LIST } from '../public/js/data/species.js';
import { TYPES } from '../public/js/data/types.js';
import { stageOf } from '../public/js/core/monster.js';

const dir = new URL('../public/sprites/', import.meta.url);
const have = new Set(fs.readdirSync(dir).filter((f) => f.endsWith('.png')).map((f) => f.replace('.png', '')));

const rows = SPECIES_LIST.map((s) => {
  const stage = s.legendary ? '传说' : s.evo ? `第${stageOf(s.id)}形态` : stageOf(s.id) > 1 ? '最终形态' : '单形态';
  return `| ${s.id}.png | ${s.name} | ${s.types.map((t) => TYPES[t].name).join('/')} | ${stage} | ${have.has(s.id) ? '✅' : '—'} | ${s.desc} |`;
});

const md = `# 精灵图片

把图片放进这个文件夹就能替换占位图，**不需要改任何代码**。

## 规则

1. 文件名 = 精灵编号 + \`.png\`，比如芽芽兔是 \`001.png\`（编号见下表）。
2. 建议用**透明背景**的正方形 PNG，尺寸 256×256 或 512×512 都可以。
3. 画的时候让精灵**面朝左下方**（对战时对面的精灵用原图，自己的精灵会自动水平翻转）。
4. 精灵蛋的图片叫 \`egg.png\`。
5. 闪光精灵会自动在原图上变色，不需要单独画。
6. 放好以后推送到仓库，Cloudflare 会自动重新部署。没放图的精灵继续显示占位图。

> 在游戏的「精灵图鉴」里勾选「显示全部」，点开任意精灵可以看到它对应的文件名，以及目前是不是占位图。

## 清单（共 ${SPECIES_LIST.length} 只，已有图片 ${have.size} 张）

| 文件名 | 名字 | 属性 | 形态 | 有图 | 图鉴描述（画图参考） |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}
`;

fs.writeFileSync(new URL('README.md', dir), md);
console.log(`已生成 public/sprites/README.md（${SPECIES_LIST.length} 只精灵，已有 ${have.size} 张图）`);
