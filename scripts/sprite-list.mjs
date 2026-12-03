// 生成 public/sprites/README.md（宝可梦图片清单）。换图、加图后运行：npm run sprites（会先运行 sprite-thumbs.mjs 生成小图）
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

const md = `# 宝可梦图片

把图片放进这个文件夹，然后运行一次 \`npm run sprites\`，**不需要改任何代码**。

## 规则

1. 文件名 = 编号 + \`.png\`，比如皮卡丘是 \`025.png\`（编号见下表）。
2. 建议用**透明背景**的正方形 PNG，尺寸 256×256 或 512×512 都可以。
3. 宝可梦要**面朝左下方**（对战时对面的用原图，自己这边的会自动水平翻转）。
4. 闪光宝可梦会自动在原图上变色，不需要单独准备。
5. **放好以后运行 \`npm run sprites\`**。它会在 \`s/\` 和 \`m/\` 两个文件夹里生成小尺寸的 WebP（游戏实际加载的是这些小图，每张不到 20 KB，网差也能加载出来），并更新图片清单 \`public/js/data/sprite-manifest.js\`。只换了 PNG、没运行这一步的话，游戏里看到的还是旧图。
6. 然后把 PNG、\`s/\`、\`m/\` 和清单一起推送到仓库，Cloudflare 会自动重新部署。
7. 没有图片的宝可梦会显示一个淡淡的精灵球。

> 在游戏的「宝可梦图鉴」里勾选「显示全部」，点开任意一只可以看到它对应的文件名，以及有没有图片。

## 清单（共 ${SPECIES_LIST.length} 只，已有图片 ${have.size} 张）

| 文件名 | 名字 | 属性 | 形态 | 有图 | 图鉴描述（画图参考） |
| --- | --- | --- | --- | --- | --- |
${rows.join('\n')}
`;

fs.writeFileSync(new URL('README.md', dir), md);
console.log(`已生成 public/sprites/README.md（${SPECIES_LIST.length} 只宝可梦，已有 ${have.size} 张图）`);
