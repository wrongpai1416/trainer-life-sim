// 中文宝可梦圈玩梗事件：同人摊、耳朵、闪光砖、杂牌球、抱枕、女仆装……
// 风格：会心一笑的双关，不写露骨内容。想再加就照这个格式往数组里塞。
import { SPECIES } from '../species.js';
import { wildChoices, wildOn } from './common.js';

export const MEME_EVENTS = [
  // ═════════════ 同人摊 ═════════════
  {
    id: 'meme_doujin_stall',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 6,
    run(ctx) {
      return {
        icon: 'book',
        title: '桌子底下有一摞不能翻的册子',
        text: '集市角落的摊主看见你，先左右看了看，然后从桌子底下抽出一摞册子：「兄弟，看这个吗？保证正版……大概。」\n封面上的精灵穿着裙子，姿势有点微妙。',
        choices: [
          { key: 'peek', label: '凑过去看两页' },
          { key: 'buy', label: '买一本（300 金币）', disabled: ctx.run.money < 300 },
          { key: 'pass', label: '咳一声，目不斜视地走开' },
        ],
      };
    },
    on: {
      peek(ctx) {
        ctx.count('memeSeen');
        ctx.attrUp('charm');
        return {
          icon: 'eye',
          title: '你看了三秒，然后默默合上',
          text: '第一页还算正常，第二页你的瞳孔就开始地震了。摊主在旁边小声补充：「这叫艺术。」\n你礼貌地点头，把册子放回原处。{lead}凑过来闻了闻，被你一把抱走。',
        };
      },
      buy(ctx) {
        ctx.money(-300);
        ctx.set('hasDoujin');
        ctx.attrUp('courage');
        return {
          icon: 'bag',
          title: '你把它压在了背包最底层',
          text: '你付了钱，摊主用旧报纸包了三层，还送了你一张贴纸。\n回去的路上你一直在想：这要是被{rival}看见，我就完了。',
        };
      },
      pass(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你什么都没看见', text: '你清了清嗓子，目不斜视地走了过去。摊主在后面喊：「同类啊——」\n{lead}回头看了他一眼，眼神很复杂。' };
      },
    },
  },

  // ═════════════ 耳朵是禁地 ═════════════
  {
    id: 'meme_ear_touch',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 7,
    run(ctx) {
      const sp = ctx.pick(['001', '002']);
      ctx.data.sp = sp;
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'heart',
        title: '{w}在树荫下睡觉，耳朵抖了一下',
        text: '路边一棵大树下，{w}四脚朝天睡得正香。那两只长耳朵随着呼吸一抖一抖，毛绒绒的，看起来手感极好。\n……据说耳朵是它的禁地。',
        choices: [
          { key: 'touch', label: '手不听使唤，去摸' },
          { key: 'feed', label: '先递一颗橙橙果', disabled: !ctx.has('berry') },
          { key: 'pass', label: '忍住，绕开走' },
        ],
      };
    },
    on: {
      touch(ctx) {
        const sp = ctx.data.sp;
        if (ctx.chance(0.25)) {
          const r = ctx.addMon(sp, { bond: 20 });
          return { icon: 'sparkle', title: '它居然让你摸了', text: `你的手指刚碰到耳根，{w}的眼睛就睁开了。它没有踢你，而是眯起眼睛，把脑袋往你手心里蹭了蹭。\n${r.text || `${ctx.nm(sp)}好像决定跟你走了。`}` };
        }
        ctx.attrUp('courage');
        ctx.money(-100);
        return {
          icon: 'bolt',
          title: '一记回旋踢，你飞出去了三米',
          text: '{w}的耳朵「啪」地一甩，你整个人腾空而起，在草地上滚了两圈。\n它站在原地看着你，耳朵愤怒地抖着，那表情分明在说：谁准你摸了。\n你从口袋里掉出来一些零钱，被风吹跑了。',
        };
      },
      feed(ctx) {
        ctx.take('berry');
        if (ctx.chance(0.45 + (ctx.attr('charm') - 5) * 0.05)) {
          const r = ctx.addMon(ctx.data.sp, { bond: 30 });
          return { icon: 'berry', title: '它允许你摸三秒', text: `{w}小心地叼走橙橙果，一边吃一边拿眼角瞄你。吃完之后，它把耳朵低下来，凑到你手边。\n你摸到了。柔软、温热，还有点痒。${r.boxed ? r.text : ''}` };
        }
        return { icon: 'berry', title: '吃完就跑', text: '{w}叼着果子一溜烟钻进草丛，只剩两只耳朵尖在晃。\n你站在原地看着自己的手，感觉被白嫖了。' };
      },
      pass(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你忍住了', text: '你站在原地做了三个深呼吸，然后绕了个大圈走开。\n身后传来{lead}一声意味深长的哼。' };
      },
    },
  },

  // ═════════════ 闪光砖头 ═════════════
  {
    id: 'meme_shiny_brick',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    run(ctx) {
      return {
        icon: 'rod',
        title: '水面上漂着一块会反光的砖',
        text: '你甩了一竿，钓上来的东西不是鱼，是一坨闪着星星的、银白色的……呆呆鱼。\n旁边的钓鱼佬看了一眼，啧了一声：「哦，闪光啊。当年我也钓到过，炖了。」',
        choices: [
          { key: 'keep', label: '它都闪成这样了，收下' },
          { key: 'release', label: '放回去，它也不容易' },
        ],
      };
    },
    on: {
      keep(ctx) {
        const r = ctx.addMon('118', { shiny: true, bond: 10 });
        return { icon: 'sparkle', title: '你多了一个闪光的朋友', text: `你把它抱起来，它在你怀里一动不动，像一块温热的砖。\n「闪光就是好看。」你对自己说。${r.text || ''}` };
      },
      release(ctx) {
        ctx.attrUp('charm');
        ctx.set('memeFishKarma');
        return { title: '你把它放回了水里', text: '它入水的瞬间，忽然转了个身，用尾巴拍起一朵水花，正好溅在你脸上。\n钓鱼佬哈哈大笑：「它在谢你呢，小子。」' };
      },
    },
  },

  // ═════════════ 杂牌精灵球 ═════════════
  {
    id: 'meme_brand_ball',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 6,
    run(ctx) {
      return {
        icon: 'bag',
        title: '小店在清仓卖精灵球',
        text: '「五球一包，五百块，正品！」老板把一包没有标签的精灵球拍在柜台上，包装上印着一只眼睛歪掉的精灵。\n你听见隔壁大爷小声嘀咕：这牌子的球，扔出去都不带开的。',
        choices: [
          { key: 'buy', label: '买一包（500 金币）', disabled: ctx.run.money < 500 },
          { key: 'test', label: '先试扔一个' },
          { key: 'leave', label: '惹不起，走' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-500);
        if (ctx.chance(0.3)) {
          ctx.give('ball', 2);
          return { icon: 'ball', title: '打开一看，只有两个能用', text: '回到住处你把球一个个捏了一遍，五个里三个是空的——有的里面甚至塞了一张写着「下次一定」的纸条。\n你决定以后只买正品。', };
        }
        ctx.give('ball', 5);
        return { icon: 'ball', title: '这批居然是真货', text: '你捏了捏，弹性不错，卡扣也清脆。老板冲你竖起大拇指：「看吧，我从不骗人！」\n你把它收进背包，心想这话听着怎么这么耳熟。' };
      },
      test(ctx) {
        if (ctx.chance(0.5)) {
          return { icon: 'ball', title: '球没开，砸在了你的头上', text: '你把球往空中一抛，它画出一道优美的弧线，然后直直落回来，敲在你脑门上。\n老板：「这是设计，测试你的反应。」' };
        }
        ctx.give('ball', 1);
        return { icon: 'ball', title: '居然开了', text: '球在半空中「咔」一声弹开，又「咔」一声合上，很有仪式感。\n老板顺手塞给你一个：「送你一个，交个朋友。」' };
      },
      leave: () => ({ title: '你退出了这家店', text: '老板在你身后叹气：「年轻人不懂性价比啊。」' }),
    },
  },

  // ═════════════ 论坛热帖（非权威来源，图鉴本身不改） ═════════════
  {
    id: 'meme_dex_horror',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 6,
    when: (ctx) => ctx.alive.length > 0,
    run(ctx) {
      return {
        icon: 'phone',
        title: '论坛热帖：「这精灵的图鉴条目会吃人？」',
        text: '你半夜刷训练家论坛，看到一个三年前的帖子被人顶了上来：「你们看过{lead}的图鉴条目吗？我那块老图鉴上写着『喜食训练家』。」\n楼下已经吵了八十多页：有人说自己那块写的不一样，有人说是盗版印刷错误，也有人贴了官方图鉴的照片，上面只有一句平平无奇的分类说明。',
        choices: [
          { key: 'reply', label: '回帖：这也信？' },
          { key: 'scan', label: '点开楼主晒的那本旧图鉴' },
          { key: 'ask', label: '截图问{prof}' },
        ],
      };
    },
    on: {
      reply(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你被楼主回复了', text: '你敲了一句「这也信？」，两分钟后楼主回你：「你去看第 87 楼，有人贴原版了。」\n你翻到第 87 楼，是一张官方图鉴的翻拍：条目是「{lead}——会把训练家的零食藏进腮帮里」。\n楼主补了一句：「……所以我那本大概是盗版的。」' };
      },
      scan(ctx) {
        ctx.attrUp('wisdom');
        return { title: '盗版图鉴', text: '你点开大图，发现那本所谓「旧图鉴」印刷发糊、属性栏印错了两种颜色，编号也对不上。\n评论区最高赞：「这是地摊十块钱三本那种吧。」\n{lead}趴在你膝盖上打了个哈欠，完全不关心自己上没上过热搜。' };
      },
      ask(ctx) {
        return { title: '{prof}的回答', text: '你把截图发过去，{prof}回得很快：「官方图鉴没有这一条。那种是早期盗版商的错译，把『爱把食物藏起来』翻成了『喜食训练家』。」\n过了一秒又补一句：「不过{lead}确实会偷吃你的零食。」' };
      },
    },
  },

  // ═════════════ 群聊被清朗 ═════════════
  {
    id: 'meme_group_chat',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'phone',
        title: '你被拉进了一个「训练家交流群」',
        text: '进群三十秒，就有人发了一张图。\n你还没来得及看清，屏幕上跳出一行字：「管理员已撤回一条消息」。紧接着是：「@全体成员 文明养精灵，禁止色色。」\n群里安静了三秒，然后开始刷「收到」「收到」「收到」。',
        choices: [
          { key: 'lurk', label: '潜水，不说话' },
          { key: 'ask', label: '冒泡问一句「图呢」' },
          { key: 'leave', label: '退群' },
        ],
      };
    },
    on: {
      lurk(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你安静地潜了一整天', text: '群里的内容从精灵配招聊到早餐吃什么，从「我家那只不听话」聊到「求推荐抱枕店」。\n你一条都没回，但学到了很多。' };
      },
      ask(ctx) {
        ctx.attrUp('courage');
        ctx.count('memeChatted');
        return { icon: 'bubble', title: '你被禁言了', text: '你：「图呢？」\n[系统] 你已被管理员禁言 24 小时。\n[系统] 理由：明知故问。\n{lead}在旁边看着你的手机屏幕，表情像是在看一个傻子。' };
      },
      leave(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你退出了群聊', text: '你点了退出，世界清静了。\n两分钟后，{rival}发来消息：「你怎么退群了？那个群可好玩了。」' };
      },
    },
  },

  // ═════════════ 最想一起旅行的精灵 ═════════════
  {
    id: 'meme_waifu_poll',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 2,
    when: (ctx) => ctx.alive.length >= 3,
    run(ctx) {
      const mon = ctx.member({ filter: (m) => !SPECIES[m.sp].legendary }) || ctx.lead();
      ctx.data.mon = mon.uid;
      ctx.vars.w = ctx.nm(mon.sp);
      return {
        icon: 'chartup',
        title: '网上的投票：最想一起旅行的精灵',
        text: '论坛在搞投票，{w}居然排进了前十。\n评论区吵成一团：「它明明是战斗用的！」「不，它是老婆用的！」\n你把手机屏幕调暗了一点。',
        choices: [
          { key: 'vote', label: '用小号给它刷票' },
          { key: 'honest', label: '在评论区说句实话' },
          { key: 'close', label: '把网页关掉' },
        ],
      };
    },
    on: {
      vote(ctx) {
        const mon = ctx.party.find((m) => m.uid === ctx.data.mon);
        ctx.bond(mon, 6);
        ctx.money(-100);
        return { icon: 'chartup', title: '它冲到了第八名', text: '你注册了三个小号，花了点钱买流量，{w}的排名一路往上冲。\n第二天你收到一封站内信：「尊敬的用户，我们检测到异常投票行为。」\n……你决定删号跑路。' };
      },
      honest(ctx) {
        const mon = ctx.party.find((m) => m.uid === ctx.data.mon);
        ctx.bond(mon, 8);
        ctx.attrUp('courage');
        return { title: '你的评论被顶到了最上面', text: '你写道：「它救过我的命，也踩过我的脸。它不是老婆，是搭档。」\n一晚上过去，这条评论获得了两千个赞。{w}趴在你腿上，不知道你在傻笑什么。' };
      },
      close(ctx) {
        const mon = ctx.party.find((m) => m.uid === ctx.data.mon);
        ctx.bond(mon, 3);
        return { title: '你关掉了网页', text: '你合上手机，{w}正叼着你的鞋带，被你发现后立刻装睡。\n你想，网上那些人根本不懂。' };
      },
    },
  },

  // ═════════════ 等身抱枕 ═════════════
  {
    id: 'meme_body_pillow',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'gift',
        title: '周边店里有一面抱枕墙',
        text: '一整面墙都是精灵等身抱枕，其中那几只长耳朵的、穿裙子的，被摸得有点发亮。\n店员端着一杯水走过来：「喜欢可以抱一下，别抱太久。」',
        choices: [
          { key: 'buy', label: '买一个（800 金币）', disabled: ctx.run.money < 800 },
          { key: 'hug', label: '就抱一下，不买' },
          { key: 'leave', label: '我只是路过' },
        ],
      };
    },
    on: {
      buy(ctx) {
        ctx.money(-800);
        ctx.set('hasPillow');
        ctx.attrUp('charm');
        return { icon: 'gift', title: '你抱着一个巨大的袋子回了住处', text: '拆开包装的瞬间，{lead}的表情凝固了。它绕着抱枕走了三圈，然后一屁股坐了上去，把那张脸压得变了形。\n……行吧，反正现在是它的床了。' };
      },
      hug(ctx) {
        if (ctx.chance(0.35)) {
          ctx.attrUp('courage');
          return { title: '店员看了你一眼，什么都没说', text: '你抱了三秒，手感确实不错。店员拿着水杯站在旁边，用那种「我见过很多你这样的」眼神看着你。\n你放下抱枕，装作在看旁边的钥匙扣。' };
        }
        return { title: '你抱了一下，然后放下了', text: '软是真的软，但抱在怀里总觉得哪里不对。\n可能是缺了心跳吧。你想。' };
      },
      leave: () => ({ title: '你只是路过', text: '走出店门的时候，你回头看了一眼。店员正在给一只抱枕掸灰，动作很温柔。' }),
    },
  },

  // ═════════════ cosplay 大会 ═════════════
  {
    id: 'meme_cosplay',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 2,
    when: (ctx) => ctx.alive.length > 0,
    run(ctx) {
      return {
        icon: 'mask',
        title: '镇上的 cosplay 大会',
        text: '镇广场上搭了个舞台，参赛者把自己打扮成各种各样的精灵。有人扮得很还原，有人扮得像事故现场。\n主持人看见你带着精灵，眼睛一亮：「这位训练家，要不要和你的精灵一起上台？」',
        choices: [
          { key: 'join', label: '带着{lead}上台' },
          { key: 'help', label: '在后台帮忙化妆' },
          { key: 'watch', label: '当观众' },
        ],
      };
    },
    on: {
      join(ctx) {
        const win = ctx.chance(0.4 + (ctx.attr('charm') - 5) * 0.06);
        if (win) {
          ctx.money(600);
          ctx.bondAll(5);
          return { icon: 'trophy', title: '你们拿了第一名', text: '你给{lead}披了块布，戴上你自己做的耳朵，一上台全场就笑了。\n评委说：「像，太像了，主要是气质像。」\n你抱着奖杯，怀疑这句话是不是在骂人。奖金 600 金币。' };
        }
        ctx.bondAll(2);
        return { icon: 'mask', title: '你们拿了参与奖', text: '上台的时候{lead}突然不配合，把道具扇子咬碎了。你在台上手足无措，台下笑成一片。\n主持人塞给你一包饼干：「参与奖，下次再来。」' };
      },
      help(ctx) {
        ctx.attrUp('charm');
        ctx.attrUp('wisdom');
        return { title: '你帮五个人化了妆', text: '你在后台给一个扮成毒伞菇的大叔补了腮红，给一个扮成雪绒狐的姑娘粘了耳朵。\n散场的时候，有人往你手里塞了一瓶汽水：「谢谢啊，今天全靠你。」' };
      },
      watch(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你在台下看完了全场', text: '最精彩的是一个扮成暴鲤龙的哥们，他在台上原地转圈，声称这就是「龙之舞」。\n评委沉思片刻，给了八分。' };
      },
    },
  },

  // ═════════════ 精灵咖啡厅 ═════════════
  {
    id: 'meme_maid_cafe',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 1,
    run(ctx) {
      return {
        icon: 'cup',
        title: '精灵主题咖啡厅',
        text: '门口挂着一块牌子：「本店精灵全程穿着围裙，请勿投喂。」\n推门进去，一只穿围裙的精灵端着托盘滑过你面前，尾巴差点扫翻你的帽子。',
        choices: [
          { key: 'order', label: '点一杯招牌拿铁（150 金币）', disabled: ctx.run.money < 150 },
          { key: 'tip', label: '再给点小费（300 金币）', disabled: ctx.run.money < 300 },
          { key: 'photo', label: '偷偷拍一张' },
        ],
      };
    },
    on: {
      order(ctx) {
        ctx.money(-150);
        ctx.bondAll(3);
        return { icon: 'cup', title: '拿铁上拉花是一只精灵', text: '端上来的拿铁上，拉花是一只歪歪扭扭的精灵，看起来像被车碾过。\n{lead}伸舌头舔了一下，被你按住。咖啡是苦的，但心情是甜的。' };
      },
      tip(ctx) {
        ctx.money(-300);
        ctx.bondAll(6);
        ctx.attrUp('charm');
        return { icon: 'coin', title: '围裙精灵给你鞠了一躬', text: '你把钱放进小费罐，那只精灵立刻转过身，双手合十朝你低头。\n临走的时候，它追到门口，往你手里塞了一块饼干。饼干是热的。' };
      },
      photo(ctx) {
        if (ctx.chance(0.4)) {
          return { title: '照片全是糊的', text: '你举起手机，那只精灵「唰」地一下出现在你面前，一只爪子按住了镜头。\n店员幽幽地说：「本店禁止拍照。」\n你翻了翻相册，只有一张模糊的围裙。' };
        }
        ctx.attrUp('courage');
        return { icon: 'camera', title: '你拍到了一张绝美的侧影', text: '阳光正好，围裙飘起来，那只精灵回头看了一眼镜头。\n你盯着这张照片看了很久，最后设置成了壁纸。\n……然后被{lead}用尾巴抽了一下。' };
      },
    },
  },

  // ═════════════ 战力党 ═════════════
  {
    id: 'meme_power_talk',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 5,
    run(ctx) {
      const a = ctx.pick(['暴鲤龙', '武道熊师', '烈空坐', '喵喵', '巨钳螳螂']);
      const b = ctx.pick(['土台龟', '吼鲸王', '铁武者', '妖火红狐', '暴雪王']);
      ctx.vars.a = a;
      ctx.vars.b = b;
      ctx.data.bet = 200;
      ctx.data.fav = a;
      ctx.vars.v = a;
      return {
        icon: 'chartup',
        title: '论坛在吵「{a}打不打得过{b}」',
        text: '一个帖子盖了三千楼，双方各有道理，最后开始互相问候家人。\n楼下有人开盘口：「押{a}赢，1 赔 2。」',
        choices: [
          { key: 'bet', label: '押 200 金币{v}赢', disabled: ctx.run.money < 200 },
          { key: 'post', label: '发一段长篇分析' },
          { key: 'popcorn', label: '看戏，顺便吃个瓜' },
        ],
      };
    },
    on: {
      bet(ctx) {
        ctx.money(-200);
        if (ctx.chance(0.42 + (ctx.attr('wisdom') - 5) * 0.04)) {
          ctx.money(400);
          return { icon: 'coin', title: '你押中了', text: '开盘的人脸都绿了，磨磨蹭蹭地把 400 金币转给你，还嘴硬：「上次是我算错了。」\n你收下钱，深藏功与名。' };
        }
        return { icon: 'chartdown', title: '你押输了', text: '那个帖子吵到第九千楼，最后也没吵出结论。庄家宣布「平局，通吃」。\n你抗议无效。' };
      },
      post(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你的分析帖被加精了', text: '你从属性克制、速度线、配招一路分析到天气，写得头头是道。\n第二天楼主回了一句：「有道理，但我不听。」\n……至少帖子被加精了。' };
      },
      popcorn(ctx) {
        ctx.attrUp('charm');
        return { title: '你吃瓜吃到自己头上', text: '你一边嗑瓜子一边看热闹，忽然有人在楼层里 @ 你：「这人不就是上次被野生的打败的那个吗？」\n你默默把瓜子收了起来。' };
      },
    },
  },

  // ═════════════ 23:59 的稀有刷新 ═════════════
  {
    id: 'meme_late_night',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 4,
    minCh: 3,
    run(ctx) {
      const sp = ctx.wild({ rarityMin: 4 });
      ctx.data.sp = sp;
      ctx.data.shiny = ctx.shinyRoll();
      ctx.vars.w = ctx.nm(sp);
      return {
        icon: 'moon',
        title: '23:59，草丛里有动静',
        text: '你本来已经搭好帐篷准备睡了，忽然想起论坛上那句话：稀有精灵只在深夜刷新。\n你披上外套重新走进夜色。\n月光下，{w}正站在小路中央。',
        choices: wildChoices(ctx),
      };
    },
    on: { ...wildOn },
  },

  // ═════════════ 中二少年 ═════════════
  {
    id: 'meme_chuuni',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    minCh: 2,
    run(ctx) {
      return {
        icon: 'mask',
        title: '一个中二少年拦住了你的路',
        text: '他披着一件黑色斗篷，头上别着一片叶子，伸出手臂挡在你面前。\n「站住。我的右眼里，封印着一只神兽。」\n他顿了顿，补充道：「真的。它昨天晚上还跟我要饼干。」',
        choices: [
          { key: 'fight', label: '那就打一场吧' },
          { key: 'listen', label: '听他讲完' },
          { key: 'slip', label: '绕过去' },
        ],
      };
    },
    on: {
      fight(ctx) {
        const team = ctx.team([ctx.pick(['037', '040', '042', '049', '051', '053', '056', '060']), ctx.pick(['118', '045', '047', '078'])], { lvlOffset: -2 });
        ctx.battle(
          {
            kind: 'trainer',
            prize: 240,
            foe: {
              name: '中二少年 黑龙',
              team,
              ai: 'basic',
              intro: '「让你见识一下，被黑暗选中的力量！」',
              winLine: '「呜……我的封印……被打破了……」',
              loseLine: '「哈哈哈哈！这就是黑暗的力量！」',
              items: {},
            },
          },
          { win: 'chuuni_win', lose: 'chuuni_lose' },
        );
        return { title: '「接招吧！」', text: '他甩斗篷的动作太大，一片叶子从头上掉了下来。他装作没看见。' };
      },
      listen(ctx) {
        ctx.attrUp('charm');
        return { title: '你听他讲了半小时', text: '从右眼讲到左手，从神兽讲到前世。你靠在树上，听得很认真，偶尔点头。\n最后他说：「谢谢你，好久没人听我讲完了。」\n他摘下头上的叶子送给你当纪念品。' };
      },
      slip(ctx) {
        return { title: '你从他胳膊底下钻了过去', text: '他还在酝酿下一句台词，你已经走出十米远。\n身后传来一声：「喂！不尊重对手啊！」' };
      },
      chuuni_win(ctx) {
        ctx.attrUp('courage');
        return { title: '他蹲在地上画圈圈', text: '「原来……我的力量还远远不够……」他把斗篷铺在草地上，坐在上面生闷气。\n临走时他抬起头：「等我修行回来，我们再打一场！」' };
      },
      chuuni_lose(ctx) {
        return { title: '你在他的台词里被打败了', text: '「哈——哈——哈！这就是黑暗的力量！」\n他笑得太过用力，叶子又掉了。你抱着精灵们去精灵驿站，一路上都在想：刚才到底发生了什么。' };
      },
    },
  },

  // ═════════════ 招式简介是编的 ═════════════
  {
    id: 'meme_move_desc',
    type: 'travel',
    repeat: true,
    max: 2,
    group: 'meme',
    weight: 5,
    when: (ctx) => ctx.alive.length > 0,
    run(ctx) {
      return {
        icon: 'scroll',
        title: '招式说明书写得像玄学',
        text: '你翻招式手册，看到一行小字：「本招式的命中率会根据使用者当天的心情有所浮动。」\n{lead}正在旁边练招，连着三次都打空了。',
        choices: [
          { key: 'practice', label: '陪它练到打中为止' },
          { key: 'swap', label: '给它换一个稳一点的招式' },
          { key: 'rest', label: '算了，先休息' },
        ],
      };
    },
    on: {
      practice(ctx) {
        ctx.train(1);
        ctx.bondAll(4);
        return { icon: 'dumbbell', title: '练到月亮升起来', text: '第二十七次，终于打中了。{lead}愣了一下，然后兴奋地绕着你转了五圈。\n你靠着树坐下，觉得这一晚上比打十场都值。' };
      },
      swap(ctx) {
        ctx.attrUp('wisdom');
        return { title: '你翻出一本旧招式书', text: '你在旧书堆里扒出一个命中率百分百的招式，虽然威力小得可怜。\n{lead}试了一次，稳稳打中，得意地甩了甩尾巴。\n……也行，稳定才是王道。' };
      },
      rest(ctx) {
        ctx.attrUp('charm');
        return { title: '你决定今天不练了', text: '你铺开毯子，{lead}立刻钻进来，把脑袋搁在你的腿上。\n招式的事明天再说吧。' };
      },
    },
  },

  // ═════════════ 妈妈的电话 ═════════════
  {
    id: 'meme_mom_call',
    type: 'travel',
    repeat: true,
    max: 1,
    group: 'meme',
    weight: 5,
    when: (ctx) => ctx.alive.length > 0,
    run(ctx) {
      return {
        icon: 'phone',
        title: '妈妈打来电话',
        text: '「喂？最近在外面怎么样啊？吃饭了吗？」\n「……你现在养了几只精灵了？别老捡路边那些没人要的回来。」\n你看了看身后浩浩荡荡的队伍，沉默了。',
        choices: [
          { key: 'honest', label: '如实报数' },
          { key: 'lie', label: '「就一只。」' },
          { key: 'lead', label: '把电话递给{lead}' },
        ],
      };
    },
    on: {
      honest(ctx) {
        const n = ctx.alive.length;
        ctx.bondAll(4);
        return { title: '妈妈骂了你二十分钟', text: `「${n} 只？你养得起吗你？你小时候连金鱼都养死过！」\n骂完之后，她叹了口气：「……缺钱就说。别一个人扛着。」\n挂了电话，你抱着精灵们坐了很久。` };
      },
      lie(ctx) {
        ctx.attrUp('courage');
        return { title: '你说谎了', text: '「就一只，很乖的。」\n话音刚落，身后的精灵们开始集体打闹，{lead}还叫了一声。\n电话那头沉默了三秒：「你那只，好热闹啊。」' };
      },
      lead(ctx) {
        ctx.bondAll(6);
        return { icon: 'heart', title: '{lead}对着电话叫了一声', text: '你把手机凑近{lead}，它歪了歪头，对着听筒发出一个又短又响的声音。\n电话那头笑了起来：「哎哟，这是跟我打招呼呢。」\n那天晚上妈妈说了很多话，语气一直是笑的。' };
      },
    },
  },
];