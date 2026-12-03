// 内置的「其他世界线冠军」：服务器还没有玩家数据、或者离线时顶上。
// id / seed / region / team 保持不变（队伍编号要在 species.js 里存在）；只改名字和宣言。
export const SEED_CHAMPIONS = [
  { id: 's1', seed: true, name: '上班族老陈', region: 'kanto', motto: '打完卡顺路夺个冠，不耽误赶末班车。', team: [{ sp: '018' }, { sp: '020' }, { sp: '083' }, { sp: '006' }] },
  { id: 's2', seed: true, name: '熬夜的阿杰', region: 'johto', motto: '对手都睡了，就我还醒着，那不赢谁赢。', team: [{ sp: '149' }, { sp: '094' }, { sp: '208' }, { sp: '068' }, { sp: '169' }] },
  { id: 's3', seed: true, name: '摸鱼阿海', region: 'hoenn', motto: '这只盖欧卡，真是我钓上来的，不骗你。', team: [{ sp: '382' }, { sp: '027' }, { sp: '059' }, { sp: '105' }] },
  { id: 's4', seed: true, name: '怕冷的人', region: 'alola', motto: '队伍全是凉的，我自己揣着暖宝宝。', team: [{ sp: '471' }, { sp: '110' }, { sp: '074' }, { sp: '090' }, { sp: '036' }] },
  { id: 's5', seed: true, name: '虫子狂魔', region: 'johto', motto: '谁再说虫系弱，出来，单挑。', team: [{ sp: '123' }, { sp: '214' }, { sp: '127' }, { sp: '212' }] },
  { id: 's6', seed: true, name: '养龙户小林', region: 'kalos', motto: '三条龙，有一条是鲤鱼王熬出来的。', team: [{ sp: '149' }, { sp: '373' }, { sp: '130' }] },
  { id: 's7', seed: true, name: '伊布收集癖', region: 'kanto', motto: '还差几只就凑齐了，凑齐我就退役。', team: [{ sp: '134' }, { sp: '135' }, { sp: '136' }, { sp: '471' }] },
  { id: 's8', seed: true, name: '佛系老张', region: 'hoenn', motto: '赢也行，输也行，就是中午吃啥得想好。', team: [{ sp: '282' }, { sp: '065' }, { sp: '069' }, { sp: '030' }] },
  { id: 's9', seed: true, name: '乌鸦嘴', region: 'kalos', motto: '你今天肯定赢——信我，这话一出准输。', team: [{ sp: '089' }, { sp: '073' }, { sp: '048' }, { sp: '059' }, { sp: '003' }] },
  { id: 's10', seed: true, name: '石头老哥', region: 'hoenn', motto: '我的队伍，比我脑子还硬。', team: [{ sp: '142' }, { sp: '248' }, { sp: '024' }, { sp: '052' }] },
  { id: 's11', seed: true, name: '半夜敲门的', region: 'alola', motto: '回头看一眼，没事，别回头。', team: [{ sp: '094' }, { sp: '063' }, { sp: '779' }, { sp: '101' }] },
  { id: 's12', seed: true, name: 'Excel战神', region: 'kalos', motto: '胜率我算到小数点后三位：百分之3.7。', team: [{ sp: '474' }, { sp: '100' }, { sp: '698' }, { sp: '095' }, { sp: '009' }] },
];
