// 成就表
// ─────────────────────────────────────────────
// 两种成就：
//   1. 有 test 的：游戏自动检查（run = 这一世的存档，meta = 跨周目记录）
//   2. 没有 test 的：在事件里调用 ctx.achieve('id') 解锁
// hidden: true 的成就没解锁前显示「？？？」和 hint。
// grade：0 普通 / 1 稀有 / 2 史诗 / 3 传说。写法见 docs/文案风格.md。
// ─────────────────────────────────────────────

const alive = (run) => run.party.filter((m) => !m.isEgg);
const used = (run, ...ids) => ids.some((id) => (run.stats.moveUse || {})[id] > 0);
const caughtKinds = (meta) => (meta.dexCaught || []).length;
const endingKinds = (meta) => Object.keys(meta.endings || {}).length;

export const ACHIEVEMENTS = [
  // ── 旅途 ──
  { id: 'first_catch', name: '就决定是你了', desc: '队伍里第一次来了新成员', icon: 'ball', grade: 0, test: (run) => run.stats.caught >= 1 },
  { id: 'catch_10', name: '抓到停不下来', desc: '一局里收服 10 只宝可梦', icon: 'ball', grade: 1, test: (run) => run.stats.caught >= 10 },
  { id: 'catch_25', name: '电脑快满了', desc: '一局里收服 25 只宝可梦', icon: 'ball', grade: 2, test: (run) => run.stats.caught >= 25 },
  { id: 'full_party', name: '满员', desc: '队伍里凑齐 6 只宝可梦', icon: 'user', grade: 0, test: (run) => alive(run).length >= 6 },
  { id: 'first_evo', name: '咦？它的样子……', desc: '第一次看到宝可梦进化', icon: 'sparkle', grade: 0, test: (run) => run.stats.evolved >= 1 },
  { id: 'evo_8', name: '进化狂', desc: '一局里进化 8 次', icon: 'sparkle', grade: 1, test: (run) => run.stats.evolved >= 8 },
  { id: 'press_b', name: '按住B键', desc: '取消一次进化', icon: 'hand', grade: 0, test: (run) => (run.stats.evoCancel || 0) >= 1 },
  { id: 'press_b_3', name: '坚决不进化', desc: '一局里取消 3 次进化', icon: 'shield', grade: 1, test: (run) => (run.stats.evoCancel || 0) >= 3 },
  { id: 'shiny', name: '闪闪发光', desc: '得到一只闪光宝可梦', icon: 'sparkle', grade: 2, test: (run) => run.stats.shinies >= 1 },
  { id: 'hatch', name: '是蛋！', desc: '孵出一只宝可梦', icon: 'egg', grade: 0, test: (run) => (run.stats.hatched || 0) >= 1 },
  { id: 'bond_100', name: '心意相通', desc: '一只宝可梦的羁绊到达满值', icon: 'heart', grade: 1, test: (run) => alive(run).some((m) => (m.bond || 0) >= 100) },
  { id: 'legacy', name: '上辈子见过', desc: '带着前世的伙伴出发', icon: 'infinity', grade: 1, test: (run) => run.legacy.length >= 1 },
  { id: 'legend_party', name: '传说入队', desc: '队伍里有一只传说或幻之宝可梦', icon: 'star', grade: 2, test: (run, meta, SP) => alive(run).some((m) => SP[m.sp] && SP[m.sp].legendary) },
  { id: 'money_50k', name: '小富即安', desc: '金币超过 50000', icon: 'coin', grade: 1, test: (run) => run.money >= 50000 },
  { id: 'broke', name: '身无分文', desc: '金币花到一分不剩', icon: 'coin', grade: 0, test: (run) => run.money === 0 && run.stats.events > 3 },

  // ── 徽章和对战 ──
  { id: 'badge_1', name: '第一枚徽章', desc: '赢下第一座道馆', icon: 'badge', grade: 0, test: (run) => run.badges >= 1 },
  { id: 'badge_8', name: '徽章盒满了', desc: '集齐八枚徽章', icon: 'badge', grade: 1, test: (run) => run.badges >= 8 },
  { id: 'solo_4', name: '一只就够了', desc: '只带一只宝可梦拿到 4 枚徽章', icon: 'hand', grade: 2, test: (run) => run.badges >= 4 && alive(run).length === 1 },
  { id: 'lose_1', name: '眼前一黑', desc: '第一次战败', icon: 'heartbreak', grade: 0, test: (run) => run.losses >= 1 },
  { id: 'lose_5', name: '宝可梦中心常客', desc: '一局里战败 5 次', icon: 'cross', grade: 1, test: (run) => run.losses >= 5 },
  { id: 'gym_retry', name: '卷土重来', desc: '输给馆主以后再去挑战', icon: 'refresh', grade: 0, test: (run) => !!run.flags.gymRetry },
  { id: 'rival_loss', name: '输给劲敌', desc: '在对战中输给劲敌', icon: 'bolt', grade: 0, test: (run) => (run.rival.losses || 0) >= 1 },
  { id: 'rival_sweep', name: '劲敌克星', desc: '一局里四次打败劲敌，一次没输', icon: 'bolt', grade: 2, test: (run) => (run.rival.wins || 0) >= 4 && !(run.rival.losses || 0) },
  { id: 'npc_win', name: '平行世界的冠军', desc: '打败来自其他世界线的冠军', icon: 'portal', grade: 1, test: (run) => run.stats.npcWins >= 1 },
  { id: 'crit_10', name: '会心一击', desc: '一局里打出 10 次会心一击', icon: 'target', grade: 1, test: (run) => (run.stats.crits || 0) >= 10 },
  { id: 'super_50', name: '效果绝佳', desc: '一局里打出 50 次效果绝佳', icon: 'bolt', grade: 1, test: (run) => (run.stats.superEff || 0) >= 50 },
  { id: 'endure', name: '为了不让你伤心', desc: '宝可梦被一击打倒前硬撑了下来', icon: 'heart', grade: 1, test: (run) => (run.stats.endured || 0) >= 1 },
  { id: 'splash', name: '但是什么也没有发生', desc: '在对战中使用「跃起」', icon: 'drop', grade: 0, hidden: true, hint: '有一只宝可梦只会一招', test: (run) => used(run, 'splash') },
  { id: 'boom', name: '玉石俱碎', desc: '使用自爆类的招式', icon: 'flame', grade: 0, hidden: true, hint: '同归于尽', test: (run) => used(run, 'self_destruct', 'explosion', 'misty_explosion') },
  { id: 'metronome', name: '挥指', desc: '使用「挥指」', icon: 'hand', grade: 0, hidden: true, hint: '把命运交给手指', test: (run) => used(run, 'metronome') },
  { id: 'transform', name: '变身！', desc: '让百变怪在对战中变身', icon: 'swirl', grade: 1, hidden: true, hint: '它可以变成任何东西', test: (run) => (run.stats.transforms || 0) >= 1 },
  { id: 'ohko', name: '一击必杀', desc: '一击必杀的招式命中', icon: 'target', grade: 1, hidden: true, hint: '三成的命中率', test: (run) => (run.stats.ohko || 0) >= 1 },

  // ── 跨周目 ──
  { id: 'champ_1', name: '名人堂', desc: '第一次成为冠军', icon: 'trophy', grade: 1, test: (run, meta) => meta.champions >= 1 },
  { id: 'champ_5', name: '冠军专业户', desc: '成为冠军 5 次', icon: 'crown', grade: 2, test: (run, meta) => meta.champions >= 5 },
  { id: 'runs_10', name: '第十世', desc: '轮回 10 次', icon: 'infinity', grade: 1, test: (run, meta) => meta.runs >= 10 },
  { id: 'runs_50', name: '重开大师', desc: '轮回 50 次', icon: 'infinity', grade: 2, test: (run, meta) => meta.runs >= 50 },
  { id: 'endings_10', name: '人生经验', desc: '解锁 10 个结局', icon: 'scroll', grade: 1, test: (run, meta) => endingKinds(meta) >= 10 },
  { id: 'endings_25', name: '见过世面', desc: '解锁 25 个结局', icon: 'scroll', grade: 2, test: (run, meta) => endingKinds(meta) >= 25 },
  { id: 'endings_all', name: '全都见过了', desc: '解锁全部结局', icon: 'crown', grade: 3, test: (run, meta, SP, ENDINGS) => Object.keys(ENDINGS).every((k) => (meta.endings || {})[k]) },
  { id: 'dex_100', name: '图鉴一百', desc: '累计收服 100 种宝可梦', icon: 'book', grade: 1, test: (run, meta) => caughtKinds(meta) >= 100 },
  { id: 'dex_300', name: '图鉴三百', desc: '累计收服 300 种宝可梦', icon: 'book', grade: 2, test: (run, meta) => caughtKinds(meta) >= 300 },
  { id: 'abandon', name: '重新投胎', desc: '放弃一局，从头再来', icon: 'refresh', grade: 0 },

  // ── 路上的事（travel.js / wild.js / common.js / trainers.js） ──
  { id: 'karp_victim', name: '被推销了', desc: '从推销员手里买下一只鲤鱼王', icon: 'coin', grade: 0 },
  { id: 'snorlax_climb', name: '卡比兽登山队', desc: '从卡比兽身上爬过去', icon: 'zzz', grade: 0, hidden: true, hint: '路被挡住了' },
  { id: 'lottery', name: '中奖了', desc: '在抽奖里抽中头奖', icon: 'ticket', grade: 2, hidden: true, hint: '宝可梦中心的抽奖机' },
  { id: 'nurse_twins', name: '她们都长一样', desc: '发现每个城镇的护士长得都一样', icon: 'cross', grade: 0, hidden: true, hint: '多去几次宝可梦中心' },
  { id: 'pc_box', name: '电脑里住着谁', desc: '问电脑里的宝可梦到底存在哪儿', icon: 'list', grade: 0, hidden: true, hint: '宝可梦中心的电脑' },
  { id: 'dark_cooking', name: '黑暗料理', desc: '做出一道连宝可梦都不吃的菜', icon: 'pan', grade: 0, hidden: true, hint: '自己下厨' },
  { id: 'bike_price', name: '一百万', desc: '问了自行车的价格', icon: 'bike', grade: 0 },
  { id: 'streamer', name: '第一条视频', desc: '把旅途拍成视频发到网上', icon: 'camera', grade: 0 },
  { id: 'joey', name: '前百分之一的小拉达', desc: '遇到那个对小拉达特别自豪的短裤小子', icon: 'cap', grade: 0, hidden: true, hint: '路边的短裤小子' },
  { id: 'hiker', name: '我是山男！', desc: '遇到一个自报家门的山男', icon: 'mountain', grade: 0, hidden: true, hint: '山路上' },
  { id: 'one_ball', name: '一球入魂', desc: '第一个球就收服了稀有的宝可梦', icon: 'ball', grade: 1 },
  { id: 'daycare', name: '培育屋之谜', desc: '问培育屋的人，蛋到底是从哪儿来的', icon: 'egg', grade: 0, hidden: true, hint: '培育屋' },

  // ── 都市传说（regional.js） ──
  { id: 'lavender', name: '紫苑镇的耳鸣', desc: '在紫苑镇听了太久的音乐', icon: 'bell', grade: 1, hidden: true, hint: '关都，紫色的小镇' },
  { id: 'mew_truck', name: '卡车底下', desc: '去枯叶市码头的卡车底下看了看', icon: 'map', grade: 1, hidden: true, hint: '关都，码头' },
  { id: 'missingno', name: '花屏', desc: '在红莲岛的海岸线上见到了不该见到的东西', icon: 'swirl', grade: 3, hidden: true, hint: '关都，海岸线' },
  { id: 'red_gyarados', name: '红色的暴鲤龙', desc: '在愤怒之湖见到红色的暴鲤龙', icon: 'wave', grade: 2, hidden: true, hint: '城都，一片湖' },
  { id: 'mirage', name: '幻岛', desc: '看见了据说存在、但没人见过的岛', icon: 'boat', grade: 3, hidden: true, hint: '丰缘，海上' },
  { id: 'chateau_tv', name: '森之洋馆的电视', desc: '在森之洋馆看了那台电视', icon: 'eye', grade: 1, hidden: true, hint: '神奥，森林里的洋馆' },
  { id: 'old_book', name: '人与宝可梦曾经结婚', desc: '读到了那篇神奥民间故事', icon: 'book', grade: 1, hidden: true, hint: '一本旧书' },
  { id: 'strange_house', name: '没人住的老房子', desc: '在合众那栋空房子里见到了那个女孩', icon: 'lantern', grade: 1, hidden: true, hint: '合众，山脚下的空房子' },
  { id: 'lacunosa', name: '围墙里的小镇', desc: '在那个四面围墙的小镇里，晚上出了门', icon: 'moon', grade: 1, hidden: true, hint: '合众，有围墙的小镇' },
  { id: 'not_you', name: '不是你', desc: '在密阿雷市的大楼里遇见那个女孩', icon: 'eye', grade: 1, hidden: true, hint: '卡洛斯，一栋办公楼' },
  { id: 'mimikyu', name: '布下面', desc: '掀开了谜拟丘的布', icon: 'eye', grade: 1, hidden: true, hint: '阿罗拉，一块布' },
  { id: 'curry', name: '咖喱大师', desc: '做出了让全队感动的咖喱', icon: 'pan', grade: 1, hidden: true, hint: '伽勒尔，露营' },
  { id: 'sandwich', name: '三明治塔倒了', desc: '在帕底亚做三明治时把料堆塌了', icon: 'bowl', grade: 0, hidden: true, hint: '帕底亚，野餐' },

  // ── 圈子里的梗（memes.js） ──
  { id: 'furry', name: '毛茸茸控', desc: '去了一次毛毛展', icon: 'smile', grade: 0, hidden: true, hint: '毛茸茸' },
  { id: 'doujin', name: '不能翻开的册子', desc: '在集市角落看了那摞册子', icon: 'book', grade: 0, hidden: true, hint: '集市的角落' },
  { id: 'typhlosion', name: '那是翻译问题', desc: '替火暴兽说了一句公道话', icon: 'flame', grade: 1, hidden: true, hint: '论坛上吵翻了' },
  { id: 'mandela', name: '尾巴尖', desc: '为皮卡丘的尾巴尖是什么颜色吵了一架', icon: 'bolt', grade: 0, hidden: true, hint: '你记得的颜色' },
  { id: 'naming', name: '神奇宝贝还是口袋妖怪', desc: '卷入一场关于名字的争论', icon: 'bubble', grade: 0, hidden: true, hint: '老玩家' },
  { id: 'legal', name: '法务部的问候', desc: '接到了一个奇怪的电话', icon: 'phone', grade: 1, hidden: true, hint: '电话' },
  { id: 'forever_ten', name: '生日一直没过', desc: '发现自己好像一直是十岁', icon: 'clock', grade: 2, hidden: true, hint: '你今年几岁？' },
  { id: 'blast_off', name: '讨厌的感觉', desc: '看着三个人被打飞到天边', icon: 'star', grade: 0, hidden: true, hint: '天边的星星' },
  { id: 'kadabra', name: '消失的卡牌', desc: '听说了勇基拉的卡牌为什么不见了', icon: 'ticket', grade: 0, hidden: true, hint: '卡牌' },
  { id: 'gengar', name: '影子', desc: '听说了耿鬼和皮可西的关系', icon: 'moon', grade: 0, hidden: true, hint: '影子' },
  { id: 'ditto', name: '失败的复制品', desc: '听说了百变怪和梦幻的关系', icon: 'swirl', grade: 0, hidden: true, hint: '一样重' },

  // ── 主线（story.js） ──
  { id: 'villain_join', name: '入职邪恶组织', desc: '穿上了反派的制服', icon: 'mask', grade: 1, hidden: true, hint: '换一边站' },
  { id: 'legend_watch', name: '目送', desc: '让传说中的宝可梦离开', icon: 'feather', grade: 1 },
];

export const ACH_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
