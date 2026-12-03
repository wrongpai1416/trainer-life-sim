# 训练家重开模拟器

宝可梦同人 × 人生重开模拟器。选择出生地区、十连抽天赋、分配属性，从领取第一只宝可梦开始，一路挑战道馆、对抗反派、收服传说，直到冠军联盟。每一世都会写成一串「队伍卡片」：**一句话标题 + 六格队伍栏 + 正文**，宝可梦的加入、进化、离队都会在队伍栏上体现出来。

- 九个官方地区（关都到帕底亚），各有 8 座道馆、四天王、冠军、反派组织和传说宝可梦
- 1025 只宝可梦、920 个招式、18 种属性克制
- 194 个事件（野生遭遇、道具、路边训练家、城镇、日常、羁绊、特训、交换 / 送养 / 离队、人生岔路、地区都市传说、圈内老梗……），文案风格见 [docs/文案风格.md](docs/文案风格.md)
- 50 个天赋，47 个结局（冠军、各种「中途换了人生」、失败结局、隐藏结局），80 个成就
- 掌机风格的对战画面，对手有简单 AI（会选克制招式、残血喝药、劣势换人）；支持自动战斗、三档速度、一键跳过
- **不显示等级**：强弱由进度、种族值、羁绊决定；招式随徽章数解锁，可以在队伍里「配招」自己挑 4 个，不挑就自动配
- **进化发生在路上**：徽章够了以后，宝可梦会在之后的几步里一只一只地发光，可以「按住B键」取消，分支进化（比如伊布）自己选
- **其他世界线的冠军**：通关后可以派出自己的队伍，它会出现在别的玩家的旅途里向他们挑战，名人堂能看到战绩
- **前世的伙伴**：通关队伍里有进化形态的宝可梦（单形态和神兽除外），下一世可以带着它的幼年形态出发
- 宝可梦图片实际加载的是自动生成的小尺寸 WebP（平均 8 KB，对战用的 16 KB，原图要 130 KB），网不好时会自动重试，加载不出来就显示「点一下重试」，不会再用假的占位图顶替
- 手机和电脑都能玩：电脑上标题页铺满窗口，旅途页左边是队伍栏、右边是卡片，对战是横版
- 界面里的图标、徽章、灵球、地区插画、战斗场景都是用代码画的（SVG + CSS），不用 emoji，在什么手机上看都一样；字体也随项目一起部署，不依赖谷歌字体
- 音效和背景音乐都是代码现场合成的，没有音频文件：音乐分标题、旅途、对战、道馆、冠军、结局六首；想用自己的音乐，把文件放进 `public/music/`（见里面的 README）。标题页右上角、旅途菜单能分别开关音乐和音效，对战顶栏的喇叭一键全关
- 免费游戏，没有打赏，部署在 Cloudflare 免费版上不花钱（见下面「费用」）

## 目录

```
public/                 游戏本体（纯 HTML/CSS/JS，不需要打包）
  index.html
  css/style.css         样式（开头的 :root 里是全部配色）
  fonts/                自带字体：得意黑（标题、按钮）、霞鹜文楷（剧情正文）
  img/                  网站图标
  sprites/              宝可梦图片放这里（PNG 原图；s/、m/ 是 npm run sprites 生成的小图，看里面的 README.md）
  _headers              浏览器缓存规则（图片、字体缓存一年，不用每次都回服务器确认）
  music/                背景音乐文件放这里（可以空着，看里面的 README.md）
  js/
    config.js           ★ 标题、副标题、页脚——最常改的文件
    data/               ★ 所有游戏内容
      species.js        宝可梦（生成出来的数据；species-fixes.js 补出没地点）
      achievements.js   成就
      moves.js          招式
      regions.js        地区、道馆、四天王、冠军、反派
      talents.js        天赋
      endings.js        结局
      trainers.js       路边训练家和台词
      items.js          道具
      events/           事件文本（story 主线 / wild 野生 / travel 旅途 / party 队伍变化 / paths 人生岔路 / regional 地区特色 / memes 玩梗）
    core/               游戏逻辑（一般不用动）
    ui/                 界面
      icons.js          所有小图标（SVG）
      art.js            灵球、属性标志、徽章、地区插画、战斗场景、道具图
      sound.js          所有音效（代码合成，没有音频文件）
      music.js          背景音乐（代码合成；public/music/ 里有文件就用文件）
      moves-ui.js       配招面板
      achieve-ui.js     成就提示
docs/                   写事件指南、前端设计说明
src/worker.js           Cloudflare Worker：保存和分发玩家派出的冠军队伍
wrangler.jsonc          Cloudflare 部署配置
scripts/                检查数据、跑遍所有事件分支（smoke-events.mjs）、生成图片清单的小工具
```

## 部署到 Cloudflare（网页操作，推荐）

需要：一个 GitHub 仓库（放这份代码）+ 一个 Cloudflare 账号。

1. 打开 Cloudflare 后台 → **Workers & Pages** → **Create** → 选择 **Import a repository**，授权 GitHub 并选中这个仓库。
2. 项目名填 `trainer-life-sim`（要和 `wrangler.jsonc` 里的 `name` 一样；想改名就两边一起改）。
3. 构建设置保持默认即可：部署命令是 `npx wrangler deploy`，根目录 `/`。点 **Deploy**。
4. 第一次部署时会自动创建数据库（D1，名字 `trainer-life-sim`），数据表在第一次访问时自动建好，**不需要手动建表**。
5. 部署完成后打开 `https://trainer-life-sim.<你的子域>.workers.dev`。访问 `/api/health`，看到 `{"ok":true,"db":true}` 就说明数据库也通了。
6. 以后每次往 `main` 分支推送代码（比如加了新图片），Cloudflare 都会自动重新部署。

**国内玩家访问**：`*.workers.dev` 在中国大陆经常打不开，建议绑定自己的域名：Worker 页面 → **Settings** → **Domains & Routes** → **Add** → **Custom domain**（域名需要先托管到 Cloudflare）。

> 如果第一次部署提示找不到数据库：在电脑上运行 `npx wrangler d1 create trainer-life-sim`，把输出里的 `database_id` 填进 `wrangler.jsonc` 的 `d1_databases` 里，再部署一次。

### 用命令行部署（可选）

```bash
npm install
npx wrangler login
npx wrangler deploy
```

### 在自己电脑上运行

```bash
npm install
npm run dev        # 打开 http://localhost:8787
```

## 常见修改

| 想做的事 | 改哪里 |
| --- | --- |
| 改游戏名、副标题、页脚 | `public/js/config.js` |
| 换宝可梦图片 | 把 `编号.png` 放进 `public/sprites/`，然后运行 `npm run sprites`（生成游戏实际加载的小图），详见 [public/sprites/README.md](public/sprites/README.md) |
| 改宝可梦名字、种族值、进化 | `public/js/data/species.js`（野外出没地点缺了的，`species-fixes.js` 会按属性补上） |
| 修正招式效果 | `public/js/data/move-fixes.js`（本作模拟不了的招式在这里标成「没效果」，不会被配上） |
| 改道具的名字、价格、效果 | `public/js/data/items.js` |
| 改道具图标 | `public/js/ui/art.js` 里的 `itemArt`（代码画的，目前不能直接放图片替换） |
| 改招式打中时的特效 | 形状在 `public/js/ui/battle-ui.js` 的 `BURST`，动画在 `public/css/style.css` 的 `burst`、`hit`，颜色跟着招式属性走 |
| 改音效 | `public/js/ui/sound.js` 里的 `SOUNDS`，每个声音几行，文件开头写了每个参数是什么意思 |
| 换背景音乐 | 把 `title.mp3`、`battle.mp3` 这样的文件放进 `public/music/`，详见 [public/music/README.md](public/music/README.md)；不放就用合成的 |
| 改结局、成就 | `public/js/data/endings.js`、`public/js/data/achievements.js`；在事件里用 `ctx.end('id')`、`ctx.achieve('id')` 触发 |
| 改道馆馆主、台词、队伍 | `public/js/data/regions.js` |
| 加新事件 / 新文本 | `public/js/data/events/`，写法见 [docs/写事件指南.md](docs/写事件指南.md)；**文字怎么写**先看 [docs/文案风格.md](docs/文案风格.md)，让 AI 帮忙写时把这份文件一起给它 |
| 调整难度 | `public/js/data/events/story.js` 里的 `GYM_ACE`（道馆等级）、四天王和冠军的等级 |
| 改配色 | `public/css/style.css` 开头的 `:root`（`--ink` 墨蓝描边、`--volt` 电光黄按钮、`--red` 印章红、`--cloud` 背景） |
| 改界面风格 | 先看 [docs/前端设计提示词.md](docs/前端设计提示词.md)，里面写了这套界面的设计规则，也可以直接交给 AI 照着改 |

改完数据后运行一下检查，它会找出写错的编号、不存在的结局和成就，自动模拟 40 局游戏看有没有报错，并检查卡片文字里有没有 `undefined`、没填上的 `{占位符}`：

```bash
npm run check
```

换图、加图以后运行 `npm run sprites`：它会生成游戏实际加载的小尺寸 WebP、更新图片清单（`public/js/data/sprite-manifest.js`）和 `public/sprites/README.md`。只处理变化过的图片，1025 张全部重做大约 15 秒。

## 管理玩家内容

玩家派出队伍时填写的名字和宣言会给其他玩家看到。服务器会拦截网址、5 位以上的数字（防 QQ 号 / 手机号广告）和一小组屏蔽词。

- **加屏蔽词**：Worker 页面 → **Settings** → **Variables and Secrets** → 添加变量 `BLOCKED_WORDS`，用英文逗号分隔。
- **删除某条记录**：先添加一个 Secret 叫 `ADMIN_TOKEN`（随便设一串长密码），然后：

  ```bash
  curl -X DELETE https://你的域名/api/champions/编号 -H "Authorization: Bearer 你的ADMIN_TOKEN"
  ```

  编号在名人堂里能看到（`#123` 这样）。被删除的记录不会再出现在任何玩家的游戏里。
- 同一个 IP 两分钟内只能派出一次。

## 费用：用免费版就是 0 元

- **只要不主动升级到付费版（Workers Paid），Cloudflare 不会扣钱**，用量超了也不会。
- 游戏页面、图片、字体这些静态文件的访问**免费且不限量**，不占下面的额度。
- 只有 `/api/*` 算 Worker 请求。每局游戏大约 1～4 次（开局拉取冠军列表、对战后上报、派出队伍），冠军列表在浏览器里缓存 15 分钟。
- 免费额度：Worker 每天 10 万次请求；D1 每天 500 万行读取、10 万行写入。按每局 4 次算，一天能撑大约 2.5 万局。
- 超出额度的那天，`/api/*` 会返回错误：派出队伍和名人堂暂停，到北京时间早上 8 点（UTC 0 点）自动恢复。游戏本身照常能玩，对战里会自动换成内置的冠军数据。
- 唯一可能花钱的是域名（见上面「国内玩家访问」），不买也能用，只是国内部分网络打不开 `workers.dev`。

## 玩法规则速览（改平衡时参考）

- **隐藏等级** = 5 + 6 × 徽章数 + 本章进度（最多 4）+ 特训次数（最多算 6）。全队共用，新收服的宝可梦直接跟上队伍强度。
- **羁绊**会给自己的宝可梦 6%～16% 的能力加成；羁绊 80 以上有几率在被一击打倒时硬撑下来。
- **进化**：徽章数够了（`species.js` 的 `evo.at`）就算准备好了，之后每走一步有几率发光（刚打赢的那只更容易），最多等 3 步。一次只进化一只。逻辑在 `core/game.js` 的 `maybeEvolve()`，卡片文字在 `data/events/evolution.js`。
- **招式**：按官方升级招式表学，但威力越大解锁越晚（威力 120 以上要 7 枚徽章），见 `core/monster.js` 的 `learnset()`。
- **失败**：道馆输了可以特训后重来（每输一次馆主会更手下留情）；联盟里输了就是结局。累计输 6 次进入「折翼」结局。
- **其他世界线的冠军**会按你当前的进度退化成对应形态，所以早期遇到也打得过。

## 版权说明

这是非官方的同人作品，免费、不收打赏。宝可梦相关的名称、形象和设定，版权归任天堂、Game Freak 与 The Pokémon Company 所有。收到权利方的下架要求时，请配合处理。

两个字体都是 SIL Open Font License 1.1，可以免费商用，授权文件在 `public/fonts/` 里，请保留。字体按字符切成了小文件，玩家只会下载页面上实际出现的字。
