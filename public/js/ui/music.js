// 背景音乐：和音效一样，全部用浏览器的 Web Audio 现场合成，没有音频文件
// ─────────────────────────────────────────────
// 这是和 sound.js（音效）分开的一套系统，用自己的 AudioContext。音乐声音压在音效下面。
//
// ■ 想换成自己的音乐文件（不用改代码）
//   把文件放进 public/music/，命名成对应曲目名，比如 battle.mp3、title.mp3。
//   支持 mp3 / ogg / m4a。放了就自动用文件（循环播放），没放就用下面合成的曲子。
//   详见 public/music/README.md。
//
// ■ 想改合成曲子的速度 / 音量 / 旋律
//   往下找 TRACKS。每首曲子是一张「乐谱」：
//     bpm   速度（每分钟多少拍，数字越大越快）
//     bars  一共几小节（循环长度）
//     parts 几条声部：lead 主旋律、bass 低音、arp 琶音、pad 铺底
//       每条声部 vol 是音量（0~1），bars 是每小节的音符。
//       一小节写 16 个格子（16 分音符），用空格隔开：
//         音名  例如 C5、G4、A#5、F#5（字母+可选升降号#/b+八度数字，越大越高）
//         -     延长上一个音（把音拖长）
//         .     休止（这一格不出声）
//       小节不够长会自动循环用，所以鼓之类重复的只写一两小节就行。
//     drums 鼓点：K 底鼓、S 军鼓、H 踩镲、h 轻踩镲，一格里可以叠写比如 KH。
//   改速度只动 bpm，改响度只动 vol，不用懂代码。
// ─────────────────────────────────────────────

const K = 'tls.music.v1'; // 开关存在浏览器里（和音效的 tls.sound.v1 分开）
const MUSIC_VOLUME = 0.22; // 音乐总音量：比音效小，让音乐垫在底下
const CROSSFADE = 0.6; // 切歌时的交叉淡入淡出秒数
const LOOKAHEAD = 0.15; // 提前排多少秒的音符
const TICK_MS = 25; // 调度器多久醒一次（毫秒）

// ───────────── 乐谱数据 ─────────────
// 每首曲子都是原创的，没有抄任何游戏的旋律。

// 鼓点（一两小节循环）
const DR = {
  title: ['K . h . S . h . K . h . S . h .'], // 轻快四拍
  journey: ['K . h . h . h . S . h . h . h .'], // 散步感，很轻
  battle: ['K . H K . H S . K . H K H S . H'], // 快速推进
  gym: ['K K H . S . H K K . H . S . H H'], // 加重、双底鼓
  champion: ['K . H K S . H K K . H K S . H H'], // 更满
};

const TRACKS = {
  // 标题：轻快、冒险感、大调，约 120 BPM
  title: {
    bpm: 120,
    bars: 8,
    parts: {
      lead: {
        wave: 'pulse25',
        vol: 0.22,
        // 和弦走向：C G Am F C G F C
        bars: [
          'G5 - - - E5 - G5 - C6 - - - A5 - G5 -',
          'D5 - - - G5 - B5 - D6 - - - B5 - G5 -',
          'C6 - - - A5 - C6 - E6 - - - C6 - A5 -',
          'A5 - F5 - A5 - C6 - A5 - - - F5 - - -',
          'G5 - - - E5 - C5 - E5 - G5 - C6 - - -',
          'B5 - - - G5 - D5 - G5 - B5 - D6 - - -',
          'A5 - - - C6 - A5 - F5 - A5 - C6 - - -',
          'C6 - - - G5 - E5 - D5 - - - C5 - - -',
        ],
      },
      arp: {
        wave: 'pulse12',
        vol: 0.1,
        bars: [
          'C5 E5 G5 C6 . . . . C5 E5 G5 C6 . . . .',
          'D5 G5 B5 D6 . . . . D5 G5 B5 D6 . . . .',
          'A4 C5 E5 A5 . . . . A4 C5 E5 A5 . . . .',
          'F4 A4 C5 F5 . . . . F4 A4 C5 F5 . . . .',
          'C5 E5 G5 C6 . . . . C5 E5 G5 C6 . . . .',
          'D5 G5 B5 D6 . . . . D5 G5 B5 D6 . . . .',
          'F4 A4 C5 F5 . . . . F4 A4 C5 F5 . . . .',
          'C5 E5 G5 C6 . . . . C5 E5 G5 C6 . . . .',
        ],
      },
      bass: {
        wave: 'triangle',
        vol: 0.3,
        bars: [
          'C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 -',
          'G2 - D3 - G2 - D3 - G2 - D3 - G2 - D3 -',
          'A2 - E3 - A2 - E3 - A2 - E3 - A2 - E3 -',
          'F2 - C3 - F2 - C3 - F2 - C3 - F2 - C3 -',
          'C3 - G3 - C3 - G3 - C3 - G3 - C3 - G3 -',
          'G2 - D3 - G2 - D3 - G2 - D3 - G2 - D3 -',
          'F2 - C3 - F2 - C3 - F2 - C3 - F2 - C3 -',
          'C3 - G3 - C3 - G3 - C3 - E3 - G3 - C3 -',
        ],
      },
    },
    drums: { vol: 1, kick: 0.5, snare: 0.26, hat: 0.12, bars: DR.title },
  },

  // 旅途：轻松的走路节奏、大调，约 100 BPM，鼓很轻
  journey: {
    bpm: 100,
    bars: 8,
    parts: {
      lead: {
        wave: 'pulse25',
        vol: 0.2,
        // G D Em C G D Em C
        bars: [
          'D5 - - - G5 - - - B5 - A5 - G5 - - -',
          'A5 - - - F#5 - - - D5 - E5 - F#5 - - -',
          'G5 - - - E5 - - - B5 - - - G5 - E5 -',
          'E5 - - - G5 - - - C6 - B5 - G5 - - -',
          'D5 - - - G5 - B5 - D6 - - - B5 - G5 -',
          'A5 - - - D5 - F#5 - A5 - - - F#5 - D5 -',
          'G5 - - - B5 - E5 - G5 - - - E5 - B4 -',
          'C6 - B5 - A5 - G5 - E5 - D5 - G5 - - -',
        ],
      },
      bass: {
        wave: 'triangle',
        vol: 0.28,
        bars: [
          'G2 - - - D3 - - - G2 - - - B2 - - -',
          'D3 - - - A2 - - - D3 - - - F#3 - - -',
          'E2 - - - B2 - - - E2 - - - G2 - - -',
          'C3 - - - G2 - - - C3 - - - E3 - - -',
          'G2 - - - D3 - - - G2 - - - B2 - - -',
          'D3 - - - A2 - - - D3 - - - F#3 - - -',
          'E2 - - - B2 - - - E2 - - - G2 - - -',
          'C3 - - - G2 - - - D3 - - - D3 - - -',
        ],
      },
    },
    drums: { vol: 0.8, kick: 0.4, snare: 0.18, hat: 0.1, bars: DR.journey },
  },

  // 对战：快、推进、小调味、低音忙碌，约 150 BPM
  battle: {
    bpm: 150,
    bars: 8,
    parts: {
      lead: {
        wave: 'pulse25',
        vol: 0.22,
        // Am F C G Am F C G
        bars: [
          'A5 - E5 - A5 - C6 - B5 - A5 - E5 - G5 -',
          'F5 - C5 - F5 - A5 - G5 - F5 - C5 - E5 -',
          'E5 - C5 - E5 - G5 - C6 - B5 - G5 - E5 -',
          'D5 - G5 - B5 - D6 - B5 - G5 - D5 - F5 -',
          'A5 - E5 - A5 - C6 - E6 - D6 - C6 - B5 -',
          'F5 - A5 - C6 - A5 - F5 - C6 - A5 - F5 -',
          'E5 - G5 - C6 - E6 - G6 - E6 - C6 - G5 -',
          'G5 - B5 - D6 - G6 - F6 - D6 - B5 - G5 -',
        ],
      },
      bass: {
        wave: 'triangle',
        vol: 0.3,
        bars: [
          'A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3',
          'F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3',
          'C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4',
          'G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 G2 G3',
          'A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3 A2 A3',
          'F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3 F2 F3',
          'C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4 C3 C4',
          'G2 G3 G2 G3 G2 G3 G2 G3 G2 G3 D3 D3 G2 G3 G2 G3',
        ],
      },
    },
    drums: { vol: 1, kick: 0.5, snare: 0.3, hat: 0.11, bars: DR.battle },
  },

  // 道馆：激烈、重鼓，约 160 BPM
  gym: {
    bpm: 160,
    bars: 8,
    parts: {
      lead: {
        wave: 'pulse25',
        vol: 0.22,
        // Em C G D Em C G D
        bars: [
          'E5 - B5 - E6 - B5 - G5 - E5 - B5 - G5 -',
          'C5 - G5 - C6 - G5 - E5 - C5 - G5 - E5 -',
          'D5 - G5 - B5 - D6 - B5 - G5 - D5 - B4 -',
          'D5 - A5 - D6 - A5 - F#5 - D5 - A5 - F#5 -',
          'E5 - G5 - B5 - E6 - D6 - B5 - G5 - E5 -',
          'E5 - G5 - C6 - E6 - C6 - G5 - E5 - C5 -',
          'D5 - G5 - D6 - G6 - D6 - B5 - G5 - D5 -',
          'F#5 - A5 - D6 - F#6 - D6 - A5 - F#5 - D5 -',
        ],
      },
      arp: {
        wave: 'pulse12',
        vol: 0.09,
        bars: [
          'E4 B4 E5 B5 E4 B4 E5 B5 E4 B4 E5 B5 E4 B4 E5 B5',
          'C4 G4 C5 G5 C4 G4 C5 G5 C4 G4 C5 G5 C4 G4 C5 G5',
          'G3 D4 G4 D5 G3 D4 G4 D5 G3 D4 G4 D5 G3 D4 G4 D5',
          'D4 A4 D5 A5 D4 A4 D5 A5 D4 A4 D5 A5 D4 A4 D5 A5',
          'E4 B4 E5 B5 E4 B4 E5 B5 E4 B4 E5 B5 E4 B4 E5 B5',
          'C4 G4 C5 G5 C4 G4 C5 G5 C4 G4 C5 G5 C4 G4 C5 G5',
          'G3 D4 G4 D5 G3 D4 G4 D5 G3 D4 G4 D5 G3 D4 G4 D5',
          'D4 A4 D5 A5 D4 A4 D5 A5 D4 A4 D5 A5 D4 A4 D5 A5',
        ],
      },
      bass: {
        wave: 'triangle',
        vol: 0.3,
        bars: [
          'E2 E2 E2 B2 E2 E2 E2 B2 E2 E2 E2 B2 E2 B2 E2 B2',
          'C3 C3 C3 G2 C3 C3 C3 G2 C3 C3 C3 G2 C3 G2 C3 G2',
          'G2 G2 G2 D3 G2 G2 G2 D3 G2 G2 G2 D3 G2 D3 G2 D3',
          'D3 D3 D3 A2 D3 D3 D3 A2 D3 D3 D3 A2 D3 A2 D3 A2',
          'E2 E2 E2 B2 E2 E2 E2 B2 E2 E2 E2 B2 E2 B2 E2 B2',
          'C3 C3 C3 G2 C3 C3 C3 G2 C3 C3 C3 G2 C3 G2 C3 G2',
          'G2 G2 G2 D3 G2 G2 G2 D3 G2 G2 G2 D3 G2 D3 G2 D3',
          'D3 D3 D3 A2 D3 D3 A2 A2 D3 D3 D3 A2 D3 A2 D3 A2',
        ],
      },
    },
    drums: { vol: 1, kick: 0.55, snare: 0.32, hat: 0.1, bars: DR.gym },
  },

  // 冠军联盟：史诗、层次更多，约 165 BPM
  champion: {
    bpm: 165,
    bars: 8,
    parts: {
      lead: {
        wave: 'pulse25',
        vol: 0.22,
        // Dm Bb F C Dm Bb F C
        bars: [
          'D5 - A5 - D6 - F6 - E6 - D6 - A5 - F5 -',
          'A#5 - F5 - A#5 - D6 - F6 - D6 - A#5 - F5 -',
          'A5 - F5 - C6 - F6 - A6 - F6 - C6 - A5 -',
          'G5 - E5 - C6 - G6 - E6 - C6 - G5 - E5 -',
          'D6 - A5 - F6 - D6 - A5 - F5 - D5 - A4 -',
          'F6 - D6 - A#5 - F5 - D6 - A#5 - F5 - D5 -',
          'A5 - C6 - F6 - A6 - G6 - F6 - C6 - A5 -',
          'G5 - C6 - E6 - G6 - F6 - E6 - D6 - A5 -',
        ],
      },
      arp: {
        wave: 'pulse12',
        vol: 0.1,
        bars: [
          'D5 F5 A5 D6 D5 F5 A5 D6 D5 F5 A5 D6 D5 F5 A5 D6',
          'A#4 D5 F5 A#5 A#4 D5 F5 A#5 A#4 D5 F5 A#5 A#4 D5 F5 A#5',
          'F4 A4 C5 F5 F4 A4 C5 F5 F4 A4 C5 F5 F4 A4 C5 F5',
          'C5 E5 G5 C6 C5 E5 G5 C6 C5 E5 G5 C6 C5 E5 G5 C6',
          'D5 F5 A5 D6 D5 F5 A5 D6 D5 F5 A5 D6 D5 F5 A5 D6',
          'A#4 D5 F5 A#5 A#4 D5 F5 A#5 A#4 D5 F5 A#5 A#4 D5 F5 A#5',
          'F4 A4 C5 F5 F4 A4 C5 F5 F4 A4 C5 F5 F4 A4 C5 F5',
          'C5 E5 G5 C6 C5 E5 G5 C6 C5 E5 G5 C6 C5 E5 G5 C6',
        ],
      },
      bass: {
        wave: 'triangle',
        vol: 0.3,
        bars: [
          'D3 D3 A2 D3 D3 D3 A2 D3 D3 D3 A2 D3 D3 A2 D3 D3',
          'A#2 A#2 F3 A#2 A#2 A#2 F3 A#2 A#2 A#2 F3 A#2 A#2 F3 A#2 A#2',
          'F2 F2 C3 F2 F2 F2 C3 F2 F2 F2 C3 F2 F2 C3 F2 F2',
          'C3 C3 G2 C3 C3 C3 G2 C3 C3 C3 G2 C3 C3 G2 C3 C3',
          'D3 D3 A2 D3 D3 D3 A2 D3 D3 D3 A2 D3 D3 A2 D3 D3',
          'A#2 A#2 F3 A#2 A#2 A#2 F3 A#2 A#2 A#2 F3 A#2 A#2 F3 A#2 A#2',
          'F2 F2 C3 F2 F2 F2 C3 F2 F2 F2 C3 F2 F2 C3 F2 F2',
          'C3 C3 G2 C3 C3 C3 G2 C3 C3 G2 C3 G2 A2 A2 G2 G2',
        ],
      },
    },
    drums: { vol: 1, kick: 0.55, snare: 0.32, hat: 0.11, bars: DR.champion },
  },

  // 结局：温柔、无鼓、暖暖的三角波 + 正弦铺底，约 84 BPM
  ending: {
    bpm: 84,
    bars: 8,
    parts: {
      lead: {
        wave: 'triangle',
        vol: 0.26,
        // C Am F G F C G C
        bars: [
          'E5 - - - G5 - - - C6 - - - G5 - - -',
          'A5 - - - E5 - - - C5 - - - E5 - - -',
          'F5 - - - A5 - - - C6 - - - A5 - - -',
          'G5 - - - B5 - - - D6 - - - B5 - - -',
          'A5 - - - F5 - - - A5 - - - C6 - - -',
          'G5 - - - E5 - - - C5 - - - G4 - - -',
          'D5 - - - G5 - - - B5 - - - D6 - - -',
          'C6 - - - G5 - - - E5 - - - C5 - - -',
        ],
      },
      arp: {
        wave: 'sine',
        vol: 0.16,
        bars: [
          'G4 - - - - - - - E5 - - - - - - -',
          'E4 - - - - - - - C5 - - - - - - -',
          'A4 - - - - - - - C5 - - - - - - -',
          'B4 - - - - - - - D5 - - - - - - -',
          'A4 - - - - - - - C5 - - - - - - -',
          'G4 - - - - - - - E5 - - - - - - -',
          'B4 - - - - - - - D5 - - - - - - -',
          'G4 - - - - - - - C5 - - - - - - -',
        ],
      },
      bass: {
        wave: 'sine',
        vol: 0.3,
        bars: [
          'C3 - - - - - - - - - - - - - - -',
          'A2 - - - - - - - - - - - - - - -',
          'F2 - - - - - - - - - - - - - - -',
          'G2 - - - - - - - - - - - - - - -',
          'F2 - - - - - - - - - - - - - - -',
          'C3 - - - - - - - - - - - - - - -',
          'G2 - - - - - - - - - - - - - - -',
          'C3 - - - - - - - - - - - - - - -',
        ],
      },
    },
    drums: null,
  },
};

export const MUSIC_TRACKS = Object.keys(TRACKS);

// ───────────── 乐谱 → 事件（编译一次，缓存） ─────────────
const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function noteToFreq(name) {
  const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(name);
  if (!m) return 0;
  let midi = (parseInt(m[3], 10) + 1) * 12 + SEMI[m[1].toUpperCase()];
  if (m[2] === '#') midi += 1;
  else if (m[2] === 'b') midi -= 1;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function tokenizeBar(str) {
  const t = String(str).trim().split(/\s+/).filter(Boolean);
  while (t.length < 16) t.push('.');
  if (t.length > 16) t.length = 16;
  return t;
}

/** 把一条声部展开成 bars*16 个格子（不够就循环用），再抽出音符事件 */
function compilePart(partBars, bars, wave, vol) {
  const toks = [];
  for (let b = 0; b < bars; b++) toks.push(...tokenizeBar(partBars[b % partBars.length]));
  const events = [];
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    if (tk === '.' || tk === '-') continue;
    const freq = noteToFreq(tk);
    if (!freq) continue;
    let dur = 1;
    while (i + dur < toks.length && toks[i + dur] === '-') dur++;
    events.push({ step: i, kind: 'tone', wave, freq, durSteps: dur, vol });
  }
  return events;
}

function compileDrums(drumBars, bars, mix) {
  const toks = [];
  for (let b = 0; b < bars; b++) toks.push(...tokenizeBar(drumBars[b % drumBars.length]));
  const events = [];
  const map = { K: ['kick', mix.kick], S: ['snare', mix.snare], H: ['hat', mix.hat], h: ['hatSoft', mix.hat * 0.5] };
  for (let i = 0; i < toks.length; i++) {
    const tk = toks[i];
    if (tk === '.' || tk === '-') continue;
    for (const ch of tk) {
      const hit = map[ch];
      if (hit) events.push({ step: i, kind: 'drum', drum: hit[0], vol: hit[1] });
    }
  }
  return events;
}

const compiledCache = new Map();

export function compileTrack(track) {
  if (compiledCache.has(track)) return compiledCache.get(track);
  const def = TRACKS[track];
  if (!def) return null;
  const bars = def.bars;
  const totalSteps = bars * 16;
  const stepDur = 60 / def.bpm / 4;
  const byStep = Array.from({ length: totalSteps }, () => []);
  for (const name of Object.keys(def.parts)) {
    const p = def.parts[name];
    for (const ev of compilePart(p.bars, bars, p.wave, p.vol)) byStep[ev.step].push(ev);
  }
  if (def.drums) {
    for (const ev of compileDrums(def.drums.bars, bars, def.drums)) byStep[ev.step].push(ev);
  }
  const comp = { track, bpm: def.bpm, bars, totalSteps, stepDur, loopLen: totalSteps * stepDur, byStep };
  compiledCache.set(track, comp);
  return comp;
}

/** 曲目信息（给测试和界面用，不发声） */
export function trackInfo(track) {
  const c = compileTrack(track);
  if (!c) return null;
  return { track, bpm: c.bpm, bars: c.bars, loopSec: +c.loopLen.toFixed(3) };
}

// ───────────── 合成基元 ─────────────
const pulseWaves = new WeakMap(); // ctx -> { duty -> PeriodicWave }
function pulseWave(ctx, duty) {
  let byDuty = pulseWaves.get(ctx);
  if (!byDuty) {
    byDuty = {};
    pulseWaves.set(ctx, byDuty);
  }
  if (byDuty[duty]) return byDuty[duty];
  const n = 20;
  const real = new Float32Array(n + 1);
  const imag = new Float32Array(n + 1);
  for (let k = 1; k <= n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(Math.PI * k * duty);
  const w = ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  byDuty[duty] = w;
  return w;
}

const noiseBufs = new WeakMap();
function noiseBuffer(ctx) {
  let b = noiseBufs.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBufs.set(ctx, b);
  }
  return b;
}

/** 一个有包络的音符（渐入渐出，不会有咔哒声） */
function toneNode(ctx, dest, wave, freq, t, dur, vol) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  if (wave === 'triangle' || wave === 'sine' || wave === 'square' || wave === 'sawtooth') o.type = wave;
  else o.setPeriodicWave(pulseWave(ctx, wave === 'pulse12' ? 0.125 : 0.25));
  o.frequency.setValueAtTime(freq, t);
  const a = 0.006;
  const rel = Math.min(0.08, dur * 0.5);
  const play = Math.max(0.02, dur * 0.96);
  const p = g.gain;
  p.setValueAtTime(0.0001, t);
  p.exponentialRampToValueAtTime(vol, t + a);
  p.setValueAtTime(vol, t + Math.max(a, play - rel));
  p.exponentialRampToValueAtTime(0.0001, t + play);
  o.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + play + 0.02);
}

function drumNode(ctx, dest, drum, t, vol) {
  if (drum === 'kick') {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(165, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.16);
    return;
  }
  // snare / hat / hatSoft：都是噪声过滤波器
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const flt = ctx.createBiquadFilter();
  const g = ctx.createGain();
  let dur;
  if (drum === 'snare') {
    flt.type = 'bandpass';
    flt.frequency.value = 1800;
    flt.Q.value = 0.8;
    dur = 0.13;
  } else {
    flt.type = 'highpass';
    flt.frequency.value = 7000;
    flt.Q.value = 0.7;
    dur = drum === 'hatSoft' ? 0.025 : 0.035;
  }
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(dest);
  src.start(t, Math.random() * 0.3);
  src.stop(t + dur + 0.02);
}

/** 排一个步进的所有声音（lead/bass/arp/pad/drums） */
function scheduleStepAt(ctx, dest, comp, globalStep, startTime) {
  const t = startTime + globalStep * comp.stepDur;
  let ls = globalStep % comp.totalSteps;
  if (ls < 0) ls += comp.totalSteps;
  const ops = comp.byStep[ls];
  for (let k = 0; k < ops.length; k++) {
    const op = ops[k];
    if (op.kind === 'tone') toneNode(ctx, dest, op.wave, op.freq, t, op.durSteps * comp.stepDur, op.vol);
    else drumNode(ctx, dest, op.drum, t, op.vol);
  }
}

/** 总音量 + 压缩器：几层声音叠在一起也不会爆音 */
function buildMaster(ctx) {
  const g = ctx.createGain();
  g.gain.value = MUSIC_VOLUME;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -6;
  comp.knee.value = 6;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.15;
  g.connect(comp);
  comp.connect(ctx.destination);
  return g;
}

// ───────────── 测试钩子：离线渲染同一套曲子 ─────────────
export function renderTrack(offlineCtx, track, seconds, startAt = 0) {
  const comp = compileTrack(track);
  if (!comp) return Promise.resolve(null);
  const master = buildMaster(offlineCtx);
  const voice = offlineCtx.createGain();
  voice.gain.value = 1;
  voice.connect(master);
  const n = Math.ceil(seconds / comp.stepDur) + 1;
  for (let i = 0; i < n; i++) scheduleStepAt(offlineCtx, voice, comp, i, startAt);
  return offlineCtx.startRendering();
}

// ───────────── 播放（实时） ─────────────
let on = true;
try {
  on = localStorage.getItem(K) !== '0';
} catch {
  /* 隐私模式读不到存档，就默认开着 */
}

let ctx = null;
let master = null;
let desiredTrack = null; // 想播的曲子
let lastRequested = null; // 最近一次请求的曲子（关掉再开时用）
let currentVoice = null;
const voices = [];

const NONE = Symbol('no-file');
const fileBuf = {}; // track -> AudioBuffer | NONE | undefined(未探测)
const fileProbe = {}; // track -> Promise

function ensureCtx() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC({ latencyHint: 'playback' });
    master = buildMaster(ctx);
  } catch {
    ctx = null;
  }
  return ctx;
}

function tick(v) {
  if (!ctx || ctx.state !== 'running') return;
  const horizon = ctx.currentTime + LOOKAHEAD;
  while (v.startTime + v.nextStep * v.comp.stepDur < horizon) {
    scheduleStepAt(ctx, v.gain, v.comp, v.nextStep, v.startTime);
    v.nextStep++;
  }
}

function startTimer(v) {
  if (v.timer) return;
  v.timer = setInterval(() => tick(v), TICK_MS);
  tick(v);
}

function makeSynthVoice(track) {
  const comp = compileTrack(track);
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(master);
  const v = { track, kind: 'synth', gain, comp, startTime: ctx.currentTime + 0.1, nextStep: 0, timer: null, retiring: false };
  startTimer(v);
  return v;
}

function makeFileVoice(track, buffer) {
  const gain = ctx.createGain();
  gain.gain.value = 0.0001;
  gain.connect(master);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(gain);
  src.start(ctx.currentTime + 0.02);
  return { track, kind: 'file', gain, src, timer: null, retiring: false };
}

function rampGain(param, to, sec) {
  const now = ctx.currentTime;
  const cur = Math.max(0.0001, param.value || 0.0001);
  param.cancelScheduledValues(now);
  param.setValueAtTime(cur, now);
  param.linearRampToValueAtTime(Math.max(0.0001, to), now + sec);
}

function retire(v, fade) {
  if (v.retiring) return;
  v.retiring = true;
  rampGain(v.gain.gain, 0.0001, fade);
  setTimeout(() => teardown(v), (fade + 0.1) * 1000);
}

function teardown(v) {
  const i = voices.indexOf(v);
  if (i >= 0) voices.splice(i, 1);
  if (v.timer) {
    clearInterval(v.timer);
    v.timer = null;
  }
  if (v.kind === 'file' && v.src) {
    try {
      v.src.stop();
    } catch {
      /* 已经停了 */
    }
  }
  try {
    v.gain.disconnect();
  } catch {
    /* 忽略 */
  }
  if (currentVoice === v) currentVoice = null;
}

function crossfadeTo(v, fade = CROSSFADE) {
  for (const o of voices) if (o !== v && !o.retiring) retire(o, fade);
  voices.push(v);
  rampGain(v.gain.gain, 1, fade);
  currentVoice = v;
}

function stopAllVoices(fade) {
  for (const v of [...voices]) retire(v, fade);
  currentVoice = null;
}

function ensurePlaying() {
  if (!on || !desiredTrack || !ctx || ctx.state !== 'running') return;
  const t = desiredTrack;
  if (currentVoice && currentVoice.track === t && !currentVoice.retiring) return; // 已经在放这首，什么都不做
  const buf = fileBuf[t];
  const v = buf && buf !== NONE ? makeFileVoice(t, buf) : makeSynthVoice(t);
  crossfadeTo(v);
  if (buf === undefined) {
    probeFile(t)
      .then((b) => {
        fileBuf[t] = b || NONE;
        if (b) maybeUpgradeToFile(t, b);
      })
      .catch(() => {
        fileBuf[t] = NONE;
      });
  }
}

function maybeUpgradeToFile(t, buf) {
  if (on && desiredTrack === t && ctx && ctx.state === 'running' && currentVoice && currentVoice.track === t && currentVoice.kind === 'synth') {
    crossfadeTo(makeFileVoice(t, buf));
  }
}

function canPlay(ext) {
  try {
    const A = typeof Audio !== 'undefined' ? Audio : typeof window !== 'undefined' && window.Audio;
    if (!A) return ext === 'mp3';
    const probe = canPlay._p || (canPlay._p = new A());
    const mime = ext === 'mp3' ? 'audio/mpeg' : ext === 'ogg' ? 'audio/ogg' : 'audio/mp4';
    return probe.canPlayType(mime) !== '';
  } catch {
    return ext === 'mp3';
  }
}

/** 探测 public/music/<track>.<ext> 是否存在，有就解码成可循环的 buffer */
function probeFile(track) {
  if (fileProbe[track]) return fileProbe[track];
  fileProbe[track] = (async () => {
    if (typeof fetch !== 'function' || !ctx) return null;
    for (const ext of ['mp3', 'ogg', 'm4a']) {
      if (!canPlay(ext)) continue;
      const url = `music/${track}.${ext}`;
      try {
        const head = await fetch(url, { method: 'HEAD' });
        if (!head.ok) continue;
        const ctype = head.headers.get('content-type') || '';
        if (/text\/html/i.test(ctype)) continue; // 404 回退到 index.html 之类的情况
        const ab = await (await fetch(url)).arrayBuffer();
        const buf = await ctx.decodeAudioData(ab.slice(0));
        return buf;
      } catch {
        /* 这个格式不行，试下一个 */
      }
    }
    return null;
  })();
  return fileProbe[track];
}

function pauseAll() {
  for (const v of voices)
    if (v.timer) {
      clearInterval(v.timer);
      v.timer = null;
    }
  if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
}

function resumeAll() {
  if (!on) return; // 音乐关着就别唤醒 AudioContext，继续省电
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  for (const v of voices) if (v.kind === 'synth' && !v.timer && !v.retiring) startTimer(v);
  if (desiredTrack && !currentVoice) ensurePlaying();
}

// ───────────── 对外接口 ─────────────

/** 播放一首曲子；track：title / journey / battle / gym / champion / ending。
 *  和当前这首相同就什么都不做；不同则 0.6 秒交叉淡入。还没用户手势时先记住，第一次点屏幕再放。*/
export function playMusic(track) {
  if (!TRACKS[track]) return;
  desiredTrack = track;
  lastRequested = track;
  if (!on) return;
  if (!ctx) return; // 等第一次手势
  if (ctx.state !== 'running') {
    ctx.resume().then(() => ensurePlaying()).catch(() => {});
    return;
  }
  ensurePlaying();
}

/** 停止音乐（淡出 fadeSec 秒）。不改开关设置。*/
export function stopMusic(fadeSec = 0.5) {
  desiredTrack = null;
  if (!ctx) return;
  stopAllVoices(fadeSec);
}

/** 音乐开关当前是否打开 */
export function musicOn() {
  return on;
}

/** 打开 / 关闭音乐，存到浏览器。关 → 淡出并停住；开 → 继续放最近请求的那首。*/
export function setMusic(v) {
  on = !!v;
  try {
    localStorage.setItem(K, on ? '1' : '0');
  } catch {
    /* 忽略 */
  }
  if (on) {
    const t = desiredTrack || lastRequested;
    if (t) {
      desiredTrack = t;
      if (ctx) ctx.resume().then(() => ensurePlaying()).catch(() => {});
    }
  } else {
    stopAllVoices(0.4);
    setTimeout(() => {
      if (!on && ctx && ctx.state === 'running' && voices.length === 0) ctx.suspend().catch(() => {});
    }, 500);
  }
}

// 浏览器要求玩家点过页面以后才能出声：第一次手势创建 AudioContext 并开始放；之后每次手势也顺手唤醒
function onGesture() {
  const c = ensureCtx();
  if (!c) return;
  if (c.state !== 'running') c.resume().then(() => ensurePlaying()).catch(() => {});
  else ensurePlaying();
}

if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, onGesture, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseAll();
    else resumeAll();
  });
}

// 调试 / 测试用：看看内部状态
export function _musicState() {
  return { on, desiredTrack, lastRequested, ctxState: ctx ? ctx.state : 'none', voices: voices.map((v) => ({ track: v.track, kind: v.kind, retiring: v.retiring })) };
}
