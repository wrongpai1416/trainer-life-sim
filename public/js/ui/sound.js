// 音效：全部用浏览器的 Web Audio 现场合成，没有音频文件
// ─────────────────────────────────────────────
// 想改某个声音：改下面 SOUNDS 里对应的那一项。每一项是几段「音」叠在一起：
//   tone(起始频率, 结束频率, 时长秒, { wave, vol, at })
//       wave 波形：square 方波（掌机味）/ triangle 三角波（柔和）/ sine 正弦 / sawtooth 锯齿（刺耳）
//       vol 音量 0~1；at 延迟多少秒再响
//   noise(时长秒, { vol, at, type, f, f2, q })
//       噪声，做打击声、风声。type 是滤波：lowpass 闷 / highpass 脆 / bandpass 只留一段；f → f2 是滤波频率的变化
//   notes([[频率, 时长], ...], { wave, vol, at })
//       一串音符。常用频率见下面的 N（C5 = 523，G5 = 784，C6 = 1047）
// 开关：标题页右上角、旅途菜单、对战顶栏。设置存在浏览器里（tls.sound.v1）。
// ─────────────────────────────────────────────

const K = 'tls.sound.v1';
const VOLUME = 0.7;

let on = true;
try {
  on = localStorage.getItem(K) !== '0';
} catch {
  /* 隐私模式读不到存档，就默认开着 */
}

const N = { A4: 440, C5: 523, D5: 587, E5: 659, G5: 784, A5: 880, B5: 988, C6: 1047, D6: 1175, E6: 1319, G6: 1568, A6: 1760, C7: 2093, E7: 2637 };

export const SOUNDS = {
  // ── 界面 ──
  tap: ({ tone }) => tone(1500, 1500, 0.03, { vol: 0.09 }),
  select: ({ notes }) => notes([[N.C6, 0.045], [N.G6, 0.07]], { vol: 0.08 }),
  back: ({ notes }) => notes([[N.G5, 0.04], [N.C5, 0.06]], { vol: 0.07 }),

  // ── 旅途 ──
  // 低音（100Hz 上下）在手机喇叭上几乎听不见，所以「咚」的声音都叠了一层高一点的方波
  card: ({ tone, noise }) => {
    noise(0.07, { type: 'bandpass', f: 1800, q: 0.9, vol: 0.2 });
    tone(170, 70, 0.1, { wave: 'triangle', vol: 0.28 });
    tone(340, 150, 0.06, { vol: 0.05 });
  },
  stamp: ({ tone, noise }) => {
    tone(130, 45, 0.16, { wave: 'triangle', vol: 0.5 });
    tone(280, 110, 0.1, { vol: 0.1 });
    noise(0.06, { type: 'lowpass', f: 1400, vol: 0.32 });
    noise(0.025, { type: 'highpass', f: 3200, vol: 0.1 });
  },
  evolve: (S) => {
    SOUNDS.stamp(S);
    S.notes([[N.G6, 0.05], [N.C7, 0.05], [N.E7, 0.1]], { wave: 'triangle', vol: 0.12, at: 0.06 });
  },
  gone: (S) => {
    SOUNDS.stamp(S);
    S.tone(660, 392, 0.3, { wave: 'triangle', vol: 0.14, at: 0.05 });
  },
  badge: ({ notes }) => {
    notes([[N.C5, 0.08], [N.E5, 0.08], [N.G5, 0.08], [N.C6, 0.26]], { vol: 0.09 });
    notes([[N.G5, 0.08], [N.C6, 0.08], [N.E6, 0.08], [N.G6, 0.26]], { wave: 'triangle', vol: 0.08 });
  },
  rare: ({ notes, noise }) => {
    notes([[N.E6, 0.06], [N.A6, 0.06], [N.E7, 0.16]], { wave: 'triangle', vol: 0.13 });
    noise(0.3, { type: 'highpass', f: 6000, vol: 0.04, at: 0.1 });
  },
  draw: ({ tone, noise }) => {
    noise(0.28, { type: 'bandpass', f: 400, f2: 3200, q: 1.2, vol: 0.18 });
    tone(300, 1200, 0.26, { wave: 'triangle', vol: 0.07 });
  },
  flip: ({ tone, noise }) => {
    noise(0.035, { type: 'bandpass', f: 2600, q: 1, vol: 0.16 });
    tone(1100, 1500, 0.03, { wave: 'triangle', vol: 0.07 });
  },
  fanfare: ({ notes }) => {
    notes([[N.C5, 0.1], [N.E5, 0.1], [N.G5, 0.1], [N.C6, 0.1], [N.G5, 0.1], [N.C6, 0.42]], { vol: 0.09 });
    notes([[131, 0.4], [196, 0.6]], { wave: 'triangle', vol: 0.22 });
  },
  chime: ({ notes }) => notes([[N.G5, 0.14], [N.E5, 0.14], [N.G5, 0.36]], { wave: 'triangle', vol: 0.14 }),

  // ── 对战 ──
  vs: ({ tone, noise }) => {
    noise(0.36, { type: 'bandpass', f: 300, f2: 3600, q: 1.3, vol: 0.24 });
    noise(0.14, { type: 'lowpass', f: 700, vol: 0.4, at: 0.14 });
    tone(110, 110, 0.36, { wave: 'sawtooth', vol: 0.1, at: 0.14 });
    tone(165, 165, 0.36, { vol: 0.07, at: 0.14 });
  },
  send: ({ tone, noise }) => {
    tone(260, 780, 0.09, { vol: 0.09 });
    noise(0.06, { type: 'highpass', f: 2500, vol: 0.1 });
  },
  attack: ({ noise }) => noise(0.14, { type: 'bandpass', f: 700, f2: 2600, q: 1.4, vol: 0.28 }),
  hit: ({ tone, noise }) => {
    noise(0.12, { type: 'lowpass', f: 2200, f2: 400, vol: 0.45 });
    tone(170, 55, 0.11, { vol: 0.16 });
  },
  hitSuper: ({ tone, noise }) => {
    noise(0.2, { type: 'lowpass', f: 3200, f2: 300, vol: 0.55 });
    tone(140, 40, 0.2, { vol: 0.22 });
    noise(0.07, { type: 'highpass', f: 3500, vol: 0.14, at: 0.03 });
  },
  hitWeak: ({ tone, noise }) => {
    noise(0.08, { type: 'lowpass', f: 1300, vol: 0.24 });
    tone(320, 220, 0.07, { wave: 'triangle', vol: 0.14 });
  },
  faint: ({ tone }) => {
    tone(700, 90, 0.55, { vol: 0.1 });
    tone(350, 45, 0.55, { wave: 'triangle', vol: 0.18 });
  },
  heal: ({ notes }) => notes([[N.G5, 0.06], [N.B5, 0.06], [N.D6, 0.06], [N.G6, 0.14]], { wave: 'triangle', vol: 0.15 }),
  statUp: ({ tone }) => {
    tone(400, 1200, 0.16, { vol: 0.07 });
    tone(600, 1800, 0.16, { vol: 0.06, at: 0.1 });
  },
  statDown: ({ tone }) => {
    tone(1200, 400, 0.16, { vol: 0.07 });
    tone(900, 300, 0.16, { vol: 0.06, at: 0.1 });
  },
  status: ({ tone }) => {
    tone(220, 180, 0.26, { wave: 'sawtooth', vol: 0.07 });
    tone(233, 190, 0.26, { wave: 'sawtooth', vol: 0.06 });
  },
  throw: ({ tone, noise }) => {
    noise(0.3, { type: 'bandpass', f: 500, f2: 2200, q: 1.5, vol: 0.2 });
    tone(300, 900, 0.25, { wave: 'triangle', vol: 0.06 });
  },
  shake: ({ tone, noise }) => {
    tone(900, 700, 0.04, { vol: 0.08 });
    noise(0.04, { type: 'highpass', f: 2000, vol: 0.12 });
  },
  caught: ({ tone, notes }) => {
    tone(1300, 1300, 0.03, { vol: 0.08 });
    notes([[N.G5, 0.07], [N.B5, 0.07], [N.D6, 0.07], [N.G6, 0.22]], { vol: 0.09, at: 0.06 });
  },
  breakFree: ({ tone, noise }) => {
    noise(0.12, { type: 'bandpass', f: 1200, vol: 0.3 });
    tone(500, 200, 0.12, { vol: 0.1 });
  },
  win: ({ notes }) => {
    notes([[N.C5, 0.09], [N.E5, 0.09], [N.G5, 0.09], [N.C6, 0.28]], { vol: 0.09 });
    notes([[131, 0.27], [196, 0.3]], { wave: 'triangle', vol: 0.2 });
  },
  lose: ({ notes }) => notes([[N.E5, 0.18], [N.D5, 0.18], [N.C5, 0.18], [N.A4, 0.42]], { wave: 'triangle', vol: 0.16 }),
  run: ({ noise, notes }) => {
    noise(0.24, { type: 'bandpass', f: 2400, f2: 500, q: 1.2, vol: 0.18 });
    notes([[N.A5, 0.05], [N.E5, 0.05], [N.A4, 0.08]], { vol: 0.06 });
  },
};

// ───────────── 合成器 ─────────────
const noiseBufs = new WeakMap();
function noiseBuffer(c) {
  let b = noiseBufs.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noiseBufs.set(c, b);
  }
  return b;
}

/** 总音量 + 压缩器：几个声音叠在一起也不会爆音 */
export function makeBus(c) {
  const g = c.createGain();
  g.gain.value = VOLUME;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.knee.value = 8;
  comp.ratio.value = 6;
  comp.attack.value = 0.002;
  comp.release.value = 0.12;
  g.connect(comp);
  comp.connect(c.destination);
  return g;
}

/** 在 t0 时刻开始排声音，返回 { tone, noise, notes } */
export function makeSynth(c, dest, t0) {
  const env = (g, s, dur, vol, a, r) => {
    const p = g.gain;
    p.setValueAtTime(0.0001, s);
    p.linearRampToValueAtTime(vol, s + a);
    p.setValueAtTime(vol, s + Math.max(a, dur - r));
    p.exponentialRampToValueAtTime(0.0001, s + dur);
  };
  const tone = (f, f2, dur, { wave = 'square', vol = 0.15, at = 0, a = 0.004, r = Math.min(0.06, dur * 0.6) } = {}) => {
    const s = t0 + at;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(f, s);
    if (f2 && f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, s + dur);
    env(g, s, dur, vol, a, r);
    o.connect(g);
    g.connect(dest);
    o.start(s);
    o.stop(s + dur + 0.03);
  };
  const noise = (dur, { vol = 0.2, at = 0, type = 'lowpass', f = 1500, f2 = 0, q = 0.8, a = 0.002, r = dur * 0.7 } = {}) => {
    const s = t0 + at;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c);
    const flt = c.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f, s);
    if (f2) flt.frequency.exponentialRampToValueAtTime(f2, s + dur);
    const g = c.createGain();
    env(g, s, dur, vol, a, r);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest);
    src.start(s, Math.random() * 0.4);
    src.stop(s + dur + 0.03);
  };
  const notes = (list, { wave = 'square', vol = 0.12, at = 0, gap = 0.004 } = {}) => {
    let t = at;
    for (const [f, d] of list) {
      tone(f, f, d, { wave, vol, at: t, r: Math.min(0.05, d * 0.45) });
      t += d + gap;
    }
  };
  return { tone, noise, notes };
}

// ───────────── 播放 ─────────────
let ctx = null;
let bus = null;
function live() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC();
    bus = makeBus(ctx);
  } catch {
    ctx = null;
  }
  return ctx;
}

/** 播放一个音效。at：延迟多少秒（用来和动画对上） */
export function sfx(name, at = 0) {
  if (!on || !SOUNDS[name]) return;
  const c = live();
  if (!c) return;
  if (c.state !== 'running') {
    c.resume().catch(() => {});
    return;
  }
  try {
    SOUNDS[name](makeSynth(c, bus, c.currentTime + 0.005 + at));
  } catch {
    /* 个别浏览器不支持某个参数时，宁可不出声也不影响游戏 */
  }
}

export function soundOn() {
  return on;
}

export function setSound(v) {
  on = !!v;
  try {
    localStorage.setItem(K, on ? '1' : '0');
  } catch {
    /* 忽略 */
  }
  if (on) sfx('select');
}

// 浏览器要求玩家点过页面以后才能出声：每次点击都顺手唤醒一下（手机切后台回来也会被暂停）
function unlock() {
  const c = live();
  if (c && c.state !== 'running') c.resume().catch(() => {});
}

// 所有按钮的默认点击声。按钮上写 data-sfx="名字" 可以换成别的声音，写 data-sfx="none" 就不出声
function onClick(e) {
  const b = e.target && e.target.closest ? e.target.closest('button') : null;
  if (!b || b.disabled || b.dataset.sfx === 'none') return;
  const name = b.dataset.sfx || (b.matches('[data-choice], .mbtn, [data-swapto], [data-pick], [data-evo], [data-use], [data-dispatch]') ? 'select' : b.matches('[data-back], [data-x], [data-cancel], .back-btn') ? 'back' : 'tap');
  sfx(name);
}

if (typeof document !== 'undefined') {
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('click', onClick, true);
}
