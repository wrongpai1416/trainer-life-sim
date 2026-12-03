// 招式修正：import 时直接改写 moves.js 导出的共享 MOVES 对象（moves.js 是生成文件，别手改）。
// core/monster.js 第一行就 import 这个文件，所以游戏代码用到招式之前补丁已经打好。
// 表是对照 assets/pokemon/data/moves.json（PokeAPI 的 category + 中文说明）整理的静态数据，运行时不读 public/ 以外的东西。
//
// 引擎（core/battle.js）认识的新字段：
//   fixed: 'lvl'       固定伤害 = 使用者等级（黑夜魔影、地球上投、精神波）
//   fixed: 'half'      对手当前体力减半，至少 1（愤怒门牙、自然之怒、大灾难）
//   fixed: 数字        固定伤害（龙之怒 40、音爆 20）
//   fixed: 'endeavor'  对手体力比自己多时，削到和自己一样（蛮干）
//   lowHp: true        自己体力越少威力越大，20～200（抓狂、绝处逢生）
//   highHp: true       威力 × 当前体力比例，至少 1（喷火、喷水、巨龙威能）
//   bondPow: true      威力 = 30 + 羁绊 × 0.72（报恩）
//   ohko: true         命中率 30，命中即倒下（一击必杀）
//   selfKO: true       出招后自己倒下（自爆类、临别礼物）
//   protect: true      本回合挡住对手的招式；上回合刚成功用过则 50% 失败
//   endure: true       本回合至少剩 1 点体力（和守住共用连续使用的判定）
//   rest: true         体力回满、治好异常，自己睡 2 回合
//   seed: true         寄生种子：每回合末吸对手 1/8 体力给己方在场的精灵；草属性无效
//   confuse: 数字      让对手混乱的几率（%），混乱 2～4 回合，每次行动 1/3 几率打自己（40 威力无属性物理）
//   focus: true        之后会心几率 ×4（整场有效）
//   haze: true         双方能力变化清零
//   cure: true         治好自己的异常状态
//   yawn: true         60% 让对手睡着
//   metronome: true    随机使出一个攻击招式（见 METRONOME_POOL）
//   transform: true    变身：复制对手的属性、能力、能力变化和招式，体力不变，每场一次
//   curse: true        非幽灵：攻击↑防御↑速度↓；幽灵：削掉自己一半体力，对手每回合末损失 1/4 体力
//   hpCost: 数字       先付出最大体力的这个百分比，不够付就失败（腹鼓、甩肉、魂舞烈音爆）
//   noop: true         在这个引擎里没法做出效果：不会被自动配招，也不能手动装备；万一用了会说「但是什么也没有发生！」
// 另外修正了导入数据里的两类错误：攻击招式里「提高/降低自己能力」的被写成了对手（who），以及少数招式缺失的能力变化。
import { MOVES } from './moves.js';

// ───────── 1. 变威力 / 固定伤害的攻击招式：官方物理特殊分类 + 一个固定威力 ─────────
// 有特殊规则的招式 pow 记为 70，只用于排序、解锁进度和界面显示，实际伤害按规则算。
const DAMAGE = {
  // 看体重 / 速度 / 道具 / 次数的招式 → 取一个中间值
  low_kick: { cat: 'phys', pow: 60 },
  grass_knot: { cat: 'spec', pow: 60 },
  heavy_slam: { cat: 'phys', pow: 80 },
  heat_crash: { cat: 'phys', pow: 80 },
  gyro_ball: { cat: 'phys', pow: 70 },
  electro_ball: { cat: 'spec', pow: 70 },
  magnitude: { cat: 'phys', pow: 70 },
  present: { cat: 'phys', pow: 50 },
  natural_gift: { cat: 'phys', pow: 70 },
  fling: { cat: 'phys', pow: 60 },
  trump_card: { cat: 'spec', pow: 60 },
  punishment: { cat: 'phys', pow: 60 },
  beat_up: { cat: 'phys', pow: 50 },
  spit_up: { cat: 'spec', pow: 70 },
  crush_grip: { cat: 'phys', pow: 90 },
  wring_out: { cat: 'spec', pow: 90 },
  hard_press: { cat: 'phys', pow: 75 },
  frustration: { cat: 'phys', pow: 60 },
  // 反击类：保留原来的后手（双倍奉还、镜面反射 -5）
  counter: { cat: 'phys', pow: 70 },
  mirror_coat: { cat: 'spec', pow: 70 },
  metal_burst: { cat: 'phys', pow: 70 },
  comeuppance: { cat: 'phys', pow: 70 },
  bide: { cat: 'phys', pow: 70, pri: 0 },
  // 特殊规则
  return: { cat: 'phys', pow: 70, bondPow: true },
  pika_papow: { cat: 'spec', pow: 70, bondPow: true },
  veevee_volley: { cat: 'phys', pow: 70, bondPow: true },
  night_shade: { cat: 'spec', pow: 70, fixed: 'lvl' },
  seismic_toss: { cat: 'phys', pow: 70, fixed: 'lvl' },
  psywave: { cat: 'spec', pow: 70, fixed: 'lvl' },
  super_fang: { cat: 'phys', pow: 70, fixed: 'half' },
  natures_madness: { cat: 'spec', pow: 70, fixed: 'half' },
  ruination: { cat: 'spec', pow: 70, fixed: 'half' },
  dragon_rage: { cat: 'spec', pow: 70, fixed: 40 },
  sonic_boom: { cat: 'spec', pow: 70, fixed: 20 },
  endeavor: { cat: 'phys', pow: 70, fixed: 'endeavor' },
  flail: { cat: 'phys', pow: 70, lowHp: true },
  reversal: { cat: 'phys', pow: 70, lowHp: true },
  eruption: { highHp: true },
  water_spout: { highHp: true },
  dragon_energy: { highHp: true },
  guillotine: { cat: 'phys', pow: 70, acc: 30, ohko: true },
  horn_drill: { cat: 'phys', pow: 70, acc: 30, ohko: true },
  fissure: { cat: 'phys', pow: 70, acc: 30, ohko: true },
  sheer_cold: { cat: 'spec', pow: 70, acc: 30, ohko: true },
  self_destruct: { selfKO: true },
  explosion: { selfKO: true },
  misty_explosion: { selfKO: true },
  // 搏命、抢先一步：这个引擎模拟不了
  final_gambit: { noop: true },
  me_first: { noop: true },
  guardian_of_alola: { noop: true },
};

// ───────── 2. 能近似出效果的变化招式 ─────────
const PROTECT = ['protect', 'detect', 'kings_shield', 'spiky_shield', 'baneful_bunker', 'obstruct', 'silk_trap', 'burning_bulwark'];
const EFFECTS = {
  endure: { endure: true },
  rest: { rest: true },
  leech_seed: { seed: true },
  confuse_ray: { confuse: 100 },
  supersonic: { confuse: 100 },
  sweet_kiss: { confuse: 100 },
  teeter_dance: { confuse: 100 },
  swagger: { confuse: 100 }, // 原数据已有对手攻击↑2
  flatter: { confuse: 100 }, // 原数据已有对手特攻↑1
  focus_energy: { focus: true },
  laser_focus: { focus: true },
  reflect: { stat: { def: 1 }, who: 'self' },
  light_screen: { stat: { spd: 1 }, who: 'self' },
  aurora_veil: { stat: { def: 1, spd: 1 }, who: 'self' },
  tailwind: { stat: { spe: 2 }, who: 'self' },
  wish: { heal: 50 },
  aqua_ring: { heal: 25 },
  ingrain: { heal: 25 },
  pain_split: { heal: 30 },
  curse: { curse: true },
  belly_drum: { hpCost: 50, stat: { atk: 6 }, who: 'self' },
  fillet_away: { hpCost: 50 }, // 原数据已有攻击、特攻、速度↑2
  clangorous_soul: { hpCost: 33 }, // 原数据已有全能力↑1
  haze: { haze: true },
  refresh: { cure: true },
  aromatherapy: { cure: true },
  heal_bell: { cure: true },
  take_heart: { cure: true, stat: { spa: 1, spd: 1 }, who: 'self' },
  lunar_blessing: { heal: 25, cure: true },
  shelter: { stat: { def: 2 }, who: 'self' },
  victory_dance: { stat: { atk: 1, def: 1, spe: 1 }, who: 'self' },
  rototiller: { who: 'self' }, // 原来写成了提高对手的能力
  flower_shield: { who: 'self' },
  yawn: { yawn: true },
  metronome: { metronome: true },
  transform: { transform: true },
  memento: { selfKO: true }, // 原数据已有对手攻击、特攻↓2
  splash: { noop: true },
  // 只对同伴有效 / 在单打里只会帮对手的
  aromatic_mist: { noop: true },
  decorate: { noop: true },
};

// ───────── 3. 攻击招式附带的能力变化其实作用于自己（导入时一律写成了对手） ─────────
const SELF_STAT = [
  'steel_wing', 'rapid_spin', 'metal_claw', 'ancient_power', 'superpower', 'meteor_mash', 'overheat', 'silver_wind',
  'psycho_boost', 'hammer_arm', 'close_combat', 'draco_meteor', 'leaf_storm', 'charge_beam', 'ominous_wind', 'flame_charge',
  'fiery_dance', 'v_create', 'diamond_storm', 'power_up_punch', 'dragon_ascent', 'hyperspace_fury', 'ice_hammer',
  'clanging_scales', 'fleur_cannon', 'clangorous_soulblaze', 'aura_wheel', 'tera_blast', 'spin_out', 'torch_song',
  'aqua_step', 'make_it_rain', 'trailblaze', 'armor_cannon', 'electro_shot',
];

// ───────── 4. 攻击招式的追加效果：混乱几率 / 寄生 ─────────
const SECONDARY = {
  confusion: { confuse: 10 },
  psybeam: { confuse: 10 },
  signal_beam: { confuse: 10 },
  dizzy_punch: { confuse: 20 },
  water_pulse: { confuse: 20 },
  rock_climb: { confuse: 20 },
  strange_steam: { confuse: 20 },
  hurricane: { confuse: 30 },
  axe_kick: { confuse: 30 },
  magical_torque: { confuse: 30 },
  dynamic_punch: { confuse: 100 },
  chatter: { confuse: 100 },
  sappy_seed: { seed: true },
};

// ───────── 打补丁 ─────────
const set = (id, patch) => {
  if (MOVES[id]) Object.assign(MOVES[id], patch);
};
for (const [id, p] of Object.entries(DAMAGE)) set(id, p);
for (const id of PROTECT) {
  set(id, { protect: true, pri: 4 });
  if (MOVES[id]) {
    delete MOVES[id].stat; // 线阱被导入成了「自己速度↓」
    delete MOVES[id].who;
  }
}
for (const [id, p] of Object.entries(EFFECTS)) set(id, p);
for (const id of SELF_STAT) if (MOVES[id] && MOVES[id].stat) MOVES[id].who = 'self';
for (const [id, p] of Object.entries(SECONDARY)) set(id, p);

// Z 招式（全力技）只在生成数据里占位，游戏里拿不到
for (const id of Object.keys(MOVES)) if (/__(physical|special)$/.test(id)) MOVES[id].noop = true;

// 剩下的变化招式只要没有任何效果字段，就标成 noop（天气、场地、挑衅、吼叫、替身……）
export const EFFECT_FIELDS = ['st', 'stat', 'heal', 'protect', 'endure', 'rest', 'seed', 'confuse', 'focus', 'haze', 'cure', 'yawn', 'metronome', 'transform', 'curse', 'selfKO', 'hpCost'];
for (const m of Object.values(MOVES)) {
  if (m.cat === 'status' && !m.noop && !EFFECT_FIELDS.some((k) => m[k] != null && m[k] !== false)) m.noop = true;
  if (m.noop) {
    // noop 的攻击招式（搏命、Z 招式）当成变化招式处理，免得被算进伤害
    m.cat = 'status';
    m.pow = 0;
  }
}

// 「挥指」能抽到的招式：攻击招式里去掉 noop / 一击必杀 / 自爆、挣扎、Z 招式、极巨招式
const NOT_CALLABLE = new Set([
  'struggle', 'catastropika', 'sinister_arrow_raid', 'malicious_moonsault', 'oceanic_operetta', 'soul_stealing_7_star_strike',
  'stoked_sparksurfer', 'pulverizing_pancake', 'genesis_supernova', '10_000_000_volt_thunderbolt', 'light_that_burns_the_sky',
  'searing_sunraze_smash', 'menacing_moonraze_maelstrom', 'lets_snuggle_forever', 'splintered_stormshards', 'clangorous_soulblaze',
]);
export const METRONOME_POOL = Object.keys(MOVES).filter((id) => {
  const m = MOVES[id];
  return m.cat !== 'status' && !m.noop && !m.ohko && !m.selfKO && !NOT_CALLABLE.has(id) && !/^max_|^g_max_/.test(id);
});

/** 有特殊伤害规则的攻击招式（pow 只是名义值） */
export function hasDamageRule(m) {
  return !!m && (m.fixed != null || m.lowHp || m.highHp || m.bondPow || m.ohko);
}

/** 新字段的一句话说明（界面用）；没有特殊规则时返回空字符串 */
export function moveNote(m) {
  if (!m) return '';
  if (m.noop) return '在这里用不出效果';
  const out = [];
  if (m.fixed === 'lvl') out.push('无视攻防，伤害随自己成长提高');
  else if (m.fixed === 'half') out.push('让对手剩下的体力减半');
  else if (m.fixed === 'endeavor') out.push('把对手的体力削到和自己一样');
  else if (typeof m.fixed === 'number') out.push(`固定造成 ${m.fixed} 点伤害`);
  if (m.lowHp) out.push('自己体力越少威力越大（20～200）');
  if (m.highHp) out.push('自己体力越多威力越大');
  if (m.bondPow) out.push('羁绊越深威力越大（30～102）');
  if (m.ohko) out.push('命中就一击打倒对手');
  if (m.protect) out.push('这回合挡住对手的招式，连用容易失败');
  if (m.endure) out.push('这回合至少留下 1 点体力');
  if (m.rest) out.push('睡 2 回合，体力回满并治好异常');
  if (m.seed) out.push(m.cat === 'status' ? '每回合吸取对手 1/8 体力，对草属性无效' : '命中后种下寄生种子');
  if (m.confuse) out.push(m.confuse >= 100 ? '让对手混乱' : `${m.confuse}%几率让对手混乱`);
  if (m.focus) out.push('之后更容易击中要害');
  if (m.haze) out.push('清除双方的能力变化');
  if (m.cure) out.push('治好自己的异常状态');
  if (m.yawn) out.push('六成几率让对手睡着');
  if (m.metronome) out.push('随机使出一个攻击招式');
  if (m.transform) out.push('变成对手的样子，复制属性、能力和招式');
  if (m.curse) out.push('幽灵属性：削掉自己一半体力诅咒对手；其他：攻击防御↑速度↓');
  if (m.hpCost) out.push(`先消耗 ${m.hpCost}% 体力`);
  if (m.selfKO) out.push('用完以后自己会倒下');
  return out.join('，');
}
