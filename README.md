# 训练家重开模拟器

原创精灵 × 人生重开模拟器。选择出生地区、十连抽天赋、分配属性，从领取第一只精灵开始，一路挑战道馆、对抗反派、收服传说，直到冠军联盟。每一世都会写成一串「队伍卡片」：**一句话标题 + 六格精灵栏 + 正文**，精灵的加入、进化、离队都会在精灵栏上体现出来。

- 4 个原创地区（青岚 / 金穗 / 珊瑚 / 霜原），各有 8 座道馆、四天王、冠军、反派组织和传说精灵
- 123 只原创精灵、186 个招式、18 种属性克制
- 140 个事件（野生遭遇、道具、路边训练家、城镇、日常、羁绊、特训、交换 / 送养 / 离队、人生岔路、玩梗……）
- 50 个天赋，24 个结局（冠军、各种「中途换了人生」、失败结局、隐藏结局）
- 掌机风格的对战画面，对手有简单 AI（会选克制招式、残血喝药、劣势换人）；支持自动战斗、三档速度、一键跳过
- **不显示等级**：强弱由进度、种族值、羁绊决定；招式随徽章数自动解锁
- **其他世界线的冠军**：通关后可以派出自己的队伍，它会出现在别的玩家的旅途里向他们挑战，名人堂能看到战绩
- **前世的伙伴**：通关队伍里有进化形态的精灵（单形态和神兽除外），下一世可以带着它的幼年形态出发
- 没有图片的精灵会自动画占位小怪物，换图只要把 PNG 放进文件夹
- 界面里的图标、徽章、灵球、地区插画、战斗场景都是用代码画的（SVG + CSS），不用 emoji，在什么手机上看都一样；字体也随项目一起部署，不依赖谷歌字体
- 音效也是代码现场合成的（按钮、拍卡、盖章、抽天赋、对战里的出招 / 打中 / 克制 / 倒下 / 收服 / 胜负），没有音频文件；标题页右上角、旅途菜单、对战顶栏都能关掉
- 免费游戏，没有打赏，部署在 Cloudflare 免费版上不花钱（见下面「费用」）

## 目录

```
public/                 游戏本体（纯 HTML/CSS/JS，不需要打包）
  index.html
  css/style.css         样式（开头的 :root 里是全部配色）
  fonts/                自带字体：得意黑（标题、按钮）、霞鹜文楷（剧情正文）
  img/                  网站图标
  sprites/              精灵图片放这里（看里面的 README.md）
  js/
    config.js           ★ 标题、副标题、页脚——最常改的文件
    data/               ★ 所有游戏内容
      species.js        精灵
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
docs/                   写事件指南、前端设计说明
src/worker.js           Cloudflare Worker：保存和分发玩家派出的冠军队伍
wrangler.jsonc          Cloudflare 部署配置
scripts/                检查数据、生成精灵清单的小工具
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
| 换精灵图片 | 把 `编号.png` 放进 `public/sprites/`，详见 [public/sprites/README.md](public/sprites/README.md) |
| 改精灵名字、描述、种族值 | `public/js/data/species.js` |
| 改道具的名字、价格、效果 | `public/js/data/items.js` |
| 改道具图标 | `public/js/ui/art.js` 里的 `itemArt`（代码画的，目前不能直接放图片替换） |
| 改招式打中时的特效 | 形状在 `public/js/ui/battle-ui.js` 的 `BURST`，动画在 `public/css/style.css` 的 `burst`、`hit`，颜色跟着招式属性走 |
| 改音效 | `public/js/ui/sound.js` 里的 `SOUNDS`，每个声音几行，文件开头写了每个参数是什么意思 |
| 改道馆馆主、台词、队伍 | `public/js/data/regions.js` |
| 加新事件 / 新文本 | `public/js/data/events/`，写法见 [docs/写事件指南.md](docs/写事件指南.md) |
| 调整难度 | `public/js/data/events/story.js` 里的 `GYM_ACE`（道馆等级）、四天王和冠军的等级 |
| 改配色 | `public/css/style.css` 开头的 `:root`（`--ink` 墨蓝描边、`--volt` 电光黄按钮、`--red` 印章红、`--cloud` 背景） |
| 改界面风格 | 先看 [docs/前端设计提示词.md](docs/前端设计提示词.md)，里面写了这套界面的设计规则，也可以直接交给 AI 照着改 |

改完数据后运行一下检查，它会找出写错的编号，并自动模拟 40 局游戏看有没有报错：

```bash
npm run check
```

新增精灵后，运行 `npm run sprites` 可以重新生成图片清单。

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

- **隐藏等级** = 5 + 6 × 徽章数 + 本章进度（最多 4）+ 特训次数（最多算 6）。全队共用，新收服的精灵直接跟上队伍强度。
- **羁绊**会给自己的精灵 6%～16% 的能力加成；羁绊 80 以上有几率在被一击打倒时硬撑下来。
- **进化**按徽章数触发（每只精灵在 `species.js` 的 `evo.at` 里写），小绒狸用进化石。
- **招式**按属性从 `moves.js` 的 `LADDERS` 自动配：0 / 2 / 4 / 6 枚徽章解锁更强的招式，第 6 枚徽章后学会专属招式。
- **失败**：道馆输了可以特训后重来（每输一次馆主会更手下留情）；联盟里输了就是结局。累计输 6 次进入「折翼」结局。
- **其他世界线的冠军**会按你当前的进度退化成对应形态，所以早期遇到也打得过。

## 版权说明

所有精灵、地区、人物、招式名都是原创的。属性克制、回合制对战属于通用的游戏机制。宣传时建议不要使用任何商业作品的名字或图片，换图时也请使用原创素材。

两个字体都是 SIL Open Font License 1.1，可以免费商用，授权文件在 `public/fonts/` 里，请保留。字体按字符切成了小文件，玩家只会下载页面上实际出现的字。
