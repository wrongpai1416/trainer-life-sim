# 素材库（不在 public 里，不会随部署上传）

这里放「整包替换」用的素材：全国图鉴 1025 只精灵图与基础数据、920 个招式、2223 个道具、真实招式特效素材、一套纯 CSS 打击特效。

```
assets/pokemon/
├─ sprites/           1025 张精灵图（0001.png … 1025.png，Home 512px PNG，共约 120MB）
├─ items/             道具图标（32 个）
├─ full-dex.html      全图鉴浏览页：1025 只全部可看，双击打开，带搜索
├─ data/
│  ├─ species.json    全国图鉴基础数据（中文名、属性、种族值、进化、图鉴分类……）
│  ├─ species.game.js 已转成项目 species.js 的格式，可直接覆盖
│  ├─ moves.json      920 个招式（中文名 + 说明 + 数值 + 效果）
│  ├─ moves.game.js   已转成项目 moves.js 的格式，可直接覆盖
│  ├─ items.json      2223 个道具
│  ├─ types.json      18 属性中文名 + 配色
│  ├─ dex-map.json    自研编号 → 全国图鉴编号 的映射（现在是 001→0001 一一对应）
│  ├─ dex-map.md      上面那份映射的表格版
│  ├─ move-anims.json 608 个招式的官方动画定义（坐标/缩放/时长 + 用到的特效图）
│  ├─ move-anims.md   动画定义的可读版 + 特效图热度排行
│  └─ fx-manifest.json 151 个特效素材的下载清单与分类
├─ fx/
│  ├─ showdown/       151 个真实招式特效素材（火球、闪电、能量球、月牙、岩石……）
│  ├─ moves-demo.html 18 个经典招式的打击演示（点击播放）
│  ├─ type-fx.css     18 属性纯 CSS 打击特效（无图片，可换色）
│  ├─ type-fx.js      playFx() 播放器
│  ├─ type-fx.json    纯 CSS 特效清单
│  └─ demo.html       纯 CSS 特效预览页
├─ preview/           效果截图（battle / battle-fx / full-dex / moves-demo / sprites-grid）
└─ tools/             抓取与转换脚本
```

## 一、换精灵图（已按编号一一对应铺好）

映射规则就是**编号对编号**：项目第 001 号 → 全国图鉴 0001 号。所以

| 项目编号 | 游戏里的名字 | 换成 | 图鉴图 |
| --- | --- | --- | --- |
| 001 | 妙蛙种子 | 妙蛙种子 | `sprites/0001.png` |
| 006 | 喷火龙 | 喷火龙 | `sprites/0006.png` |
| 025 | 皮卡丘 | 皮卡丘 | `sprites/0025.png` |
| 150 | 超梦 | 超梦 | `sprites/0150.png` |

游戏数据已经是官方 1025 只，所以 `public/sprites/001.png … 1025.png` 全部铺好了（约 120MB，本地玩没问题，部署会变慢）。

想重新铺（或换成别的映射）：

```bash
node assets/pokemon/tools/suggest-map.mjs --identity   # 重新生成一一对应的映射
node assets/pokemon/tools/apply-sprites.mjs            # 按映射复制到 public/sprites
```

`--identity` 去掉就切回「按属性 + 种族值找最像的一只」，映射表在 `data/dex-map.md`，可以手改 `data/dex-map.json` 里的 `pick.dex`。

## 二、全量 1025 只已经接进游戏

- 精灵表：`public/js/data/species.js` 是 1025 只（编号 1~999 三位、1000+ 四位）。
- 图片：`public/sprites/` 已铺满 1025 张。
- 招式：`public/js/data/moves.js` 920 个官方招式，`LADDERS`（自动学招）按属性从官方招式中重建。
- 道具：`public/js/data/items.js` 已换官方名（精灵球 / 超级球 / 高级球 / 大师球 / 活力碎片……），事件里的旧叫法也一起换了。
- 地区：`public/js/data/regions.js` 换成五个官方地区（关东 / 城都 / 丰缘 / 卡洛斯 / 阿罗拉），道馆、四天王、冠军、反派、传说全部是官方配置。
- 地图页签的地区配色在 `public/js/ui/art.js`，`kalos` 暂时复用丰缘的风景图，可以后补。

想恢复成旧的原创 123 只，把 `assets/pokemon/backup/` 里的六个文件拷回 `public/js/data/` 即可。

## 三、招式特效

两套都在 `fx/`：

**1. 真实素材（151 个）**：`fx/showdown/`，来自 Pokémon Showdown 客户端的公开素材，就是官方对战模拟器用的那套 png。配套 `data/move-anims.json` 记录了 608 个招式的官方动画参数（每招用了哪几张图、坐标缩放时长），想 1:1 还原时照着改即可。`fx/moves-demo.html` 里有 18 个经典招式的打击演示，点招式名就播。

**2. 纯 CSS 特效（18 属性）**：`fx/type-fx.css`，不需要任何图片，属性换色即可：

```html
<div class="tfx" data-type="fire"><i></i><i></i><i></i></div>
```

接进战斗界面：命中时调用 `playFx(spot, 招式属性)`（`fx/type-fx.js`），会自动补结构、播完自动清理。效果预览：`fx/demo.html`。

**3. 已经在游戏里跑起来了**：真实素材那套已经接进战斗界面。

- 素材拷到 `public/fx/showdown/`（77 张打击类），索引 `public/fx/move-fx.json` 记录「招式 → 图」和「属性 → 兜底图」。
- `public/js/core/battle.js` 在攻击动画事件里带上招式的 `key` 与 `type`。
- `public/js/ui/battle-ui.js` 里的 `playMoveFx()` 会在攻击方和受击方之间插一张 `<img class="move-fx">` 飞过去，动画完自动移除；样式在 `public/css/style.css` 的 `.move-fx` / `@keyframes move-fx-fly`。
- 想换素材：改 `public/fx/move-fx.json` 的映射即可，不用动代码。

## 四、重新生成

素材来源是 PokeAPI 的公开 CSV + Home 立绘图（jsDelivr 镜像）和 Pokémon Showdown 的公开特效图。本机网络下 `raw.githubusercontent.com`、`cdn.jsdelivr.net`、`fastly.jsdelivr.net`、`cdn.statically.io` 不通，所以脚本走 `gcore.jsdelivr.net` 和 `gh-proxy.com` 镜像，带重试与续传。

```bash
node assets/pokemon/tools/fetch-sprites.mjs      # 下载/续传精灵图与道具图标（已存在会跳过）
node assets/pokemon/tools/build-data.mjs         # 用 tools/csv 重新生成 data/*.json 与 *.game.js
node assets/pokemon/tools/suggest-map.mjs --identity  # 重新算编号映射
node assets/pokemon/tools/apply-sprites.mjs      # 按映射复制到 public/sprites
node assets/pokemon/tools/apply-sprites-full.mjs # 直接把 1025 张按图鉴号铺满 public/sprites
node assets/pokemon/tools/fetch-fx.mjs           # 下载 Showdown 特效素材（151 个）
node assets/pokemon/tools/extract-move-anims.mjs # 抽取 608 个招式的动画定义
node assets/pokemon/tools/integrate-fx.mjs       # 把打击类素材拷进 public/fx、生成 move-fx.json
node assets/pokemon/tools/make-moves-demo.mjs    # 生成 fx/moves-demo.html
node assets/pokemon/tools/make-full-dex.mjs      # 生成 full-dex.html
```

下载中断后重跑同一条命令即可续传；失败清单会写进对应的 manifest。

## 五、版权提醒

精灵立绘、名称、招式文本的版权归任天堂 / Game Freak / The Pokémon Company，Showdown 特效素材版权同样归原权利人。这套素材默认只用于**本地开发和自娱**；公开部署或商用前请自行确认授权，或者只保留本项目原有的原创素材。