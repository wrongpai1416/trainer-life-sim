// 结局表
// grade：0 普通 / 1 稀有 / 2 史诗 / 3 传说；hidden：结局图鉴里没解锁前不显示提示
// text 里可以用 {player} {lead} {region} {rival} {prof} {home} {town} {villain} 等占位符
// 写法见 docs/文案风格.md。在事件里用 ctx.end('id') 触发。

export const ENDINGS = {
  // ── 冠军系（自动判定，见 game.js 的 championEndings） ──
  champion: { name: '新的冠军', grade: 2, icon: 'trophy',
    text: '名人堂的机器把{lead}的名字打错了一个字，{player}没让人改。\n第二天，{region}所有报纸的头版都是同一张照片：一个小孩抱着一只累瘫了的宝可梦，两个都在哭。' },
  champ_legend: { name: '传说的见证者', grade: 3, icon: 'star',
    text: '拍冠军照的时候，{player}身后的传说宝可梦比名人堂还高，摄影师退了四十米才拍下全身。\n这张照片后来印进了教科书，旁边的注释写着：别学。' },
  champ_solo: { name: '唯一的伙伴', grade: 3, icon: 'hand',
    text: '从出发到登顶，队伍里一直只有{lead}一只。\n记者问{player}为什么不多带几只。{player}说：「它会吃醋。」{lead}在旁边用力点头。' },
  champ_mono: { name: '纯粹之道', grade: 3, icon: 'target',
    text: '全队同一个属性，一路打穿了联盟，被克制的时候也没换人。\n网上有人说这叫信仰，有人说这叫头铁。{player}都点了赞。' },
  champ_shiny: { name: '闪耀之星', grade: 3, icon: 'sparkle',
    text: '颁奖典礼上，闪光宝可梦一出场，台下的记者全忘了按快门。\n当晚有人发帖说那只肯定是改的，帖子被顶到了一千楼。' },
  champ_flawless: { name: '无败传说', grade: 3, icon: 'crown',
    text: '一场都没输过。\n宝可梦中心的护士说，她都快忘了{player}长什么样了。' },
  champ_legacy: { name: '轮回之约', grade: 3, icon: 'infinity',
    text: '上辈子的{lead}，这辈子又陪{player}走到了这里。\n在冠军之间，它一直盯着名人堂的屏幕看。屏幕上有一个名字，和{player}一模一样。' },
  champ_karp: { name: '鲤鱼王冠军', grade: 3, icon: 'wave',
    text: '冠军队伍里有一只【鲤鱼王】。不是暴鲤龙，是鲤鱼王。\n联盟查了三天录像，确认它全程只在场边跳。没人知道它对这次夺冠起了什么作用，包括{player}。' },
  champ_unevolved: { name: '按住B键的冠军', grade: 3, icon: 'shield',
    text: '{player}的队伍一只都没进化，全是小时候的样子。\n记者问秘诀，{player}说：「每次它们发光，我都按住B键。」第二天，{region}所有的小孩都在按B键。' },

  // ── 联盟失利 ──
  elite_fail: { name: '止步四天王', grade: 1, icon: 'moon',
    text: '四天王的门在身后关上了。{player}在联盟门口的台阶上坐了一下午，吃完了背包里所有的零食。\n回去的路上，{lead}一直走在前面，每走一段就停下来等。' },
  champ_fail: { name: '一步之遥', grade: 1, icon: 'medal',
    text: '冠军说了句「下次再来」，然后去吃午饭了。\n{player}在冠军之间多站了五分钟。保洁阿姨进来拖地：「你也是来挑战的？上一个也哭了。」' },
  defeat: { name: '折翼', grade: 0, icon: 'heartbreak',
    text: '第六次在宝可梦中心醒来，护士已经能叫出{player}的名字了。\n{player}买了一张回{home}的车票。车上，{lead}睡得直打呼。' },

  // ── 换一种活法（事件触发） ──
  breeder: { name: '牧场的四季', grade: 1, icon: 'wheat',
    text: '{player}留在了牧场。每天早上五点，十几只宝可梦准时用脸把{player}拱醒。\n牧场的招牌是{lead}画的，看不出画的是什么，来的人都说好。' },
  researcher: { name: '博士的助手', grade: 1, icon: 'flask',
    text: '{player}成了{prof}的助手，工作是喂宝可梦、扫地、在论文里当「助手 A」。\n二十年后{player}也成了博士，也开始给十岁的小孩发宝可梦。' },
  villain: { name: '暗面之路', grade: 2, icon: 'mask',
    text: '{player}在{villain}一路升职，第三年当上干部，有了自己的制服和登场音乐。\n然后每次登场，都会被一个十岁的小孩打败。{player}终于理解了那些反派。' },
  redeemed: { name: '迷途知返', grade: 2, icon: 'sun',
    text: '{player}把{villain}的制服叠好，放在了警察局门口。\n后来{player}在学校开了一门课，叫「怎么识破邪恶组织的招聘广告」，每学期都满员。' },
  ranger: { name: '森林守护者', grade: 1, icon: 'tree',
    text: '{player}成了巡护员，每天帮迷路的宝可梦找家，帮迷路的训练家找出口。\n后者比较难，因为他们不听劝。' },
  chef: { name: '宝可梦料理人', grade: 1, icon: 'pan',
    text: '{player}的小餐馆开张了，招牌菜是{lead}最爱吃的那道。\n美食家的评语：「味道一般，但端盘子的是{lead}，五星。」' },
  idol: { name: '舞台之星', grade: 1, icon: 'mic',
    text: '{player}和{lead}出道了。第一首单曲叫《就决定是你了》，在排行榜上待了九周。\n粉丝见面会上，八成的人是来摸{lead}的。' },
  gymleader: { name: '新任馆主', grade: 2, icon: 'stadium',
    text: '老馆主把钥匙交给{player}，顺便交过来一沓没缴的水电费单。\n从今以后，轮到{player}坐在道馆最里面，等着被一个又一个小孩打败了。' },
  hermit: { name: '与神同行', grade: 3, icon: 'mountain',
    text: '{player}跟着传说中的宝可梦进了深山，再也没下来。\n有登山客说，在云海上见过一个人在晾衣服，旁边一只很大的宝可梦帮忙撑着衣架。' },
  fisher: { name: '钓鱼大师', grade: 1, icon: 'rod',
    text: '{player}放弃了徽章，抱回了钓鱼大赛的奖杯。\n从此{region}的钓鱼佬之间流传着一句话：「看到那个人，就换个地方钓。」' },
  home: { name: '回家', grade: 0, icon: 'home',
    text: '{player}回到了{home}。妈妈说：「回来啦？饭在锅里。」好像{player}只是出门打了趟酱油。\n{lead}已经占了沙发最好的位置。' },
  rich: { name: '商业大亨', grade: 1, icon: 'coin',
    text: '{player}把旅途中赚的钱全投进了宝可梦用品生意。\n现在{region}一半的精灵球上印着{player}公司的标志，另一半是盗版。' },
  wish: { name: '愿望成真', grade: 3, icon: 'comet',
    text: '流星落下的那天晚上，{player}许了一个愿。\n愿望是什么，{player}没告诉任何人。只是从那以后，{lead}的饭碗每天都是满的。' },
  traveler: { name: '远方', grade: 1, icon: 'boat',
    text: '{player}登上了开往别的地区的船。买的是单程票，因为往返票贵一倍。\n{region}的地图到此为止，背包里还剩三个精灵球。' },
  rival_shop: { name: '和劲敌合伙开店', grade: 1, icon: 'home',
    text: '{player}和{rival}一起放弃了联盟挑战，在{town}开了一家宝可梦用品店。\n两个人每天吵架，吵谁的宝可梦更强。店里生意很好，顾客都是来看吵架的。' },
  trainer_school: { name: '训练家学校的老师', grade: 0, icon: 'book',
    text: '{player}回到训练家学校当了老师。第一课讲属性克制，第二课讲为什么不能把电系宝可梦带进游泳池。\n第二课的教案是根据亲身经历写的。' },
  nurse: { name: '宝可梦中心的新人', grade: 1, icon: 'cross',
    text: '{player}留在宝可梦中心当了实习生，终于弄明白了为什么每个城镇的护士都长得一样。\n{player}不会说出去的。这是入职合同的第一条。' },
  hiker: { name: '我是山男！', grade: 0, icon: 'mountain',
    text: '{player}加入了山男协会，从此见人就喊：「我是山男！」\n没人问过。{player}也不需要别人问。' },

  // ── 发财和破产 ──
  lottery: { name: '头奖', grade: 1, icon: 'ticket',
    text: '宝可梦中心的抽奖机吐出一张写着「头奖」的纸条。\n{player}十一岁就退休了，在{home}买了一栋带院子的房子。院子里全是{lead}挖的坑。' },
  karp_dealer: { name: '鲤鱼王推销员', grade: 0, icon: 'coin',
    text: '{player}发现，卖鲤鱼王比训练鲤鱼王赚得多。\n现在{player}每天站在路边拦小孩：「鲤鱼王要不要？只要 500。」生意很好，良心偶尔疼一下。' },
  bike_debt: { name: '一百万的自行车', grade: 0, icon: 'bike',
    text: '{player}分期买下了那辆一百万的自行车。\n接下来的四十年，{player}骑着它上班、买菜、去银行还款。还完最后一期的那天，车铃掉了。' },
  snorlax_wait: { name: '等卡比兽醒来', grade: 0, icon: 'zzz',
    text: '{player}决定等卡比兽自己醒。等的人越来越多，路边开起了小卖部、旅馆，后来还有了一所小学。\n卡比兽醒来那天，镇长来剪了彩。{player}已经忘了自己本来要去哪儿。' },

  // ── 圈子里的事 ──
  streamer: { name: '百万粉丝 UP 主', grade: 1, icon: 'camera',
    text: '{player}的视频《带着一只鲤鱼王挑战联盟（第 47 天）》上了热门。\n后来{player}再也没去过联盟，专心拍视频。最火的一期叫《第 300 天：它还是没有进化》。' },
  furry_con: { name: '毛毛展的常驻摊位', grade: 1, icon: 'smile',
    text: '{player}做的伊布头套在毛毛展上卖断了货，第二年开始接定制。\n{lead}是唯一的模特，工资是每天一颗树果。它觉得这份工作很体面。' },
  doujin_artist: { name: '同人摊主', grade: 1, icon: 'pen',
    text: '{player}在漫展上出了第一本同人志：《卡比兽的一百种睡姿》，全年龄向。\n卖出去三本，其中一本被{rival}买走了。{rival}说是买来垫桌脚的，后来每一场签售都来了。' },
  typhlosion_pr: { name: '火暴兽公关部', grade: 2, icon: 'flame',
    text: '{player}当上了火暴兽爱好者协会的公关负责人，工作是每天回答同一个问题。\n标准答案早就背熟了：「那是翻译问题。」年底，协会的火暴兽们给{player}送了一面锦旗。' },
  mandela: { name: '另一条世界线', grade: 2, icon: 'portal',
    text: '{player}坚持说皮卡丘的尾巴尖是黑的，在论坛上吵了三天三夜，被所有人嘲笑。\n第四天醒来，图鉴上皮卡丘的尾巴尖真的是黑的。论坛里的人都说「一直是黑的啊」，只有{player}记得昨天还不是。' },
  blast_off: { name: '讨厌的感觉', grade: 1, icon: 'star',
    text: '{player}加入了一个总是被打飞的三人组，成了第四个人。工作内容是每周抢一次宝可梦，然后飞到天边。\n每次飞走，四个人都会一起喊口号。{player}那句是后来加的，还背不太熟。' },
  forever_ten: { name: '永远十岁', grade: 3, icon: 'clock', hidden: true,
    text: '{player}的生日一直没有到。\n二十五年过去了，{player}还是十岁，还在旅行，还戴着同一顶帽子。认识的人都老了，只有{player}和{lead}一点没变。没有人觉得奇怪。' },
  hypno_agent: { name: '引梦貘人的经纪人', grade: 1, icon: 'swirl',
    text: '{player}被一只引梦貘人催眠了。醒过来的时候，已经在给它当经纪人。\n它的助眠直播每晚有两百万人看。{player}一般看到第三分钟就睡着了。' },

  // ── 都市传说 ──
  missingno: { name: 'M神', grade: 3, icon: 'swirl', hidden: true,
    text: '{player}在红莲岛东边的海岸线上来回冲浪，冲着冲着，整个世界花了屏。\n背包里的第六个道具变成了 128 个。{player}本人变成了一串乱码，住进了图鉴第 000 号。' },
  mew_truck: { name: '卡车底下', grade: 1, icon: 'map', hidden: true,
    text: '{player}相信卡车底下藏着梦幻，在枯叶市的码头推了二十年卡车。\n梦幻没找到，倒是练出了一身力气，后来开了搬家公司。那辆卡车还在原地。' },
  ghost_house: { name: '老房子的灯', grade: 2, icon: 'lantern', hidden: true,
    text: '{player}答应那个女孩，陪她等那个人回来。\n后来{player}成了那栋老房子的管理员，每天晚上给二楼留一盏灯。家具还是会自己挪地方，{player}已经习惯了每天早上把沙发搬回去。' },

  // ── 一辈子 ──
  old_partners: { name: '老伙计', grade: 2, icon: 'hand',
    text: '{player}八十岁那年，还是每天和{lead}去同一条河边坐着。\n邻居家的小孩问：「你最好的朋友是谁？」{player}还没开口，{lead}先举起了手。' },
  bond_life: { name: '人与宝可梦曾经结婚', grade: 3, icon: 'heart', hidden: true,
    text: '二十八岁那年，{player}在一本旧书里读到：很久以前，人和宝可梦曾经结婚，那时候这很平常。\n第二天，{player}带着{lead}去了镇公所。窗口的阿姨看了很久，最后盖了一个「宠物登记」的章，又在旁边手写了两个字：恭喜。' },
  // ── 情感线 ──
  romance_life: { name: '幸福生活', grade: 2, icon: 'heart',
    text: '{player}和{lead}搬进了海边的小屋。每天醒来，枕边都多一只毛茸茸的家伙。\n邻居问婚后生活怎么样，{player}说：白天遛弯，晚上……睡觉。说完脸红了，{lead}在旁边一脸得意。\n后来每年春天，小屋门口都会多出一窝蛋。镇上的人都说：可喜可贺，可口可乐。' },
  romance_cave: { name: '山洞里的余生', grade: 3, icon: 'mountain',
    text: '那天下过雨，山洞里只有两个人的呼吸声。{lead}没有松口，{player}就跟着走了进去。\n后来镇上的人再也没有见过{player}。偶尔有训练家说，在很深很深的洞里，看见过一点跳动的火光，还有一对并排坐着的影子。\n{player}再也没有回过镇上。' },
  romance_only: { name: '只剩我们两个', grade: 3, icon: 'heartbreak',
    text: '队伍里的精灵球一只一只空掉，{player}数了很多遍，最后只剩{lead}。\n{player}没有问，{lead}也没有说。之后的旅途上只有两串脚印，一大一小，永远并排。\n路上偶尔有人问起{player}以前的伙伴，{player}想了想，说：它们大概都回家了吧。' },
};

// 冠军结局优先级（满足多个时全部解锁，第一个作为主结局展示）
export const CHAMPION_VARIANTS = ['champ_karp', 'champ_unevolved', 'champ_solo', 'champ_flawless', 'champ_mono', 'champ_legend', 'champ_legacy', 'champ_shiny'];
