// ===================== natur-gaeste 4: how a garden party sounds (GGGATON) =====================
// Quiet voices that say nothing one could make out, soft laughter, glasses, the plate – all worked out here (no recordings): a voice is a buzz at the pitch of
// a man, a woman or a child through three wandering resonances, in syllables and pauses. A small radio on the table plays a piano roll that is free of
// rights (snd/music, as the piano in the bungalow has it), narrow and thin as such a thing sounds – only when it is switched on.
// Applause, car doors, a bicycle's bell, sizzling, falling blocks of wood, a pot that is hit; and music of our own: a small accordion band for the dance and the conga,
// a guitar at the fire to which they hum, a birthday tune on „la“ with three cheers – no recording, no known song.
//   GGGATON.rechne(art, k) → Float32Array (pure)      art: 'm' | 'f' | 'k' voices, 'lachen-m' …, 'klirren', the names in GERAEUSCH and MUSIK
//   GGGATON.spiele(art, x, y, laut)      at its place, through the game's effects volume      GGGATON.dauer(key, art | null, x, y, o) what goes on
//   GGGATON.bereit(art, k)   GGGATON.stimmen(children?)   worked out ahead, a few thousandths of a second a frame      GGGATON.radio(an, x, y)
//   GGGATON.takt() · GGGATON.weg()
import { BASE, cam } from '../core/head.js';
import { audio } from '../audio/audio.js';
export const GGGATON = (() => {
  const SR = 22050,
    S = { gespielt: 0, arten: {}, radio: false };
  const wuerfel = k => {
    let a = (Math.imul(k + 11, 2654435761) ^ 0x9e3779b9) >>> 0;
    return () => {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      return a / 4294967296;
    };
  };
  const HOEHE = { m: 112, f: 198, k: 285 },
    ROHR = { m: 1, f: 1.16, k: 1.38 };
  // the resonances of a, e, i, o, u and of the murmur between them
  const LAUTE = [
    [730, 1090, 2440],
    [530, 1840, 2480],
    [300, 2100, 2900],
    [570, 840, 2410],
    [330, 870, 2240],
    [480, 1350, 2400],
  ];
  function* stimme(g, k, lacht) {
    const R = wuerfel(k * 13 + HOEHE[g]),
      T = lacht ? 1.1 + R() * 0.7 : 1.8 + R() * 1.9,
      n = Math.round(T * SR),
      x = new Float32Array(n);
    // the syllables: [start, length, strength, sound, pitch]
    const L = [];
    let t = 0.03,
      h = lacht ? 1.5 : 1.12;
    while (t < T - 0.25) {
      const d = lacht ? 0.085 + R() * 0.03 : 0.1 + R() * 0.14;
      L.push([
        t,
        d,
        0.55 + R() * 0.45,
        LAUTE[lacht ? 0 : Math.floor(R() * LAUTE.length)],
        h * (1 + (R() - 0.5) * 0.12),
      ]);
      t += d + (lacht ? 0.085 + R() * 0.03 : R() < 0.16 ? 0.18 + R() * 0.25 : 0.015 + R() * 0.04);
      h = lacht ? h * 0.93 : Math.max(0.86, h * (0.965 + R() * 0.03)); // the voice falls towards the end of the sentence
      if (lacht) L[L.length - 1][2] *= 1 - (t / T) * 0.6;
    }
    let ph = 0;
    const z = [
      [0, 0],
      [0, 0],
      [0, 0],
    ];
    let f = LAUTE[5].slice();
    for (const [t0, d, a, laut, hh] of L) {
      const i0 = Math.round(t0 * SR),
        m = Math.round(d * SR);
      for (let i = 0; i < m && i0 + i < n; i++) {
        const u = i / m,
          env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.02)), 0.7),
          f0 = HOEHE[g] * hh * (1 + 0.012 * Math.sin((i0 + i) * 0.0016) + 0.05 * (0.5 - u));
        ph += f0 / SR;
        if (ph > 1) ph -= 1;
        // the buzz of the vocal cords and some breath
        const q = (ph < 0.42 ? Math.sin((ph / 0.42) * Math.PI) : -0.25) + (R() * 2 - 1) * (lacht ? 0.35 : 0.09);
        let y = 0;
        for (let j = 0; j < 3; j++) {
          f[j] += (laut[j] * ROHR[g] - f[j]) * 0.0016;
          const w = (2 * Math.PI * f[j]) / SR,
            r = 1 - (Math.PI * (60 + j * 45)) / SR,
            s = q * (1 - r) * 5 + 2 * r * Math.cos(w) * z[j][0] - r * r * z[j][1];
          z[j][1] = z[j][0];
          z[j][0] = s;
          y += s * [1, 0.55, 0.22][j];
        }
        x[i0 + i] += y * env * a * 0.2;
      }
      yield;
    }
    return x;
  }
  function klirren(k) {
    const R = wuerfel(k + 71),
      x = new Float32Array(Math.round(SR * 0.7)),
      nr = R() < 0.4 ? 2 : 1;
    for (let s = 0; s < nr; s++) {
      const t0 = Math.round(s * (0.09 + R() * 0.12) * SR),
        f = 2300 + R() * 1500;
      for (const [v, a, ab] of [
        [1, 1, 9],
        [1.52, 0.6, 13],
        [2.37, 0.45, 19],
        [3.1, 0.25, 30],
      ])
        for (let i = t0; i < x.length; i++) {
          const t = (i - t0) / SR;
          x[i] += Math.sin(2 * Math.PI * f * v * t) * a * Math.exp(-ab * t) * Math.min(1, t * 900) * 0.22;
        }
    }
    return x;
  }
  // ---------------------------------------------------------------- noises of a party ----------------------------------------------------------------
  const TAU = 2 * Math.PI;
  const leer = s => new Float32Array(Math.round(s * SR));
  // something struck: a few resonances that die away. F: [[Hz, strength, 1/s] …]
  function schlag(x, t0, F, v = 1, hart = 900) {
    const i0 = Math.round(t0 * SR);
    for (const [f, a, ab] of F) {
      const n = Math.min(x.length, i0 + Math.round((6 / ab) * SR));
      for (let i = i0; i < n; i++) {
        const t = (i - i0) / SR;
        x[i] += Math.sin(TAU * f * t) * a * v * Math.exp(-ab * t) * Math.min(1, t * hart);
      }
    }
  }
  // noise through a band: f Hz, q; the envelope h(t)
  function rausch(x, t0, d, f, q, h, R) {
    let l = 0,
      m = 0;
    const i0 = Math.round(t0 * SR),
      n = Math.min(x.length, i0 + Math.round(d * SR));
    for (let i = i0; i < n; i++) {
      const t = (i - i0) / SR,
        g = 2 * Math.sin((Math.PI * Math.min(SR / 7, typeof f === 'function' ? f(t) : f)) / SR);
      l += g * m;
      const hh = (R() * 2 - 1) * 0.6 - l - q * m;
      m += g * hh;
      x[i] += m * h(t);
    }
  }
  const GERAEUSCH = {
    // many hands: every pair with a sound and a pace of its own
    beifall(R, k) {
      const x = leer(3.6);
      for (let p = 0; p < 6 + (k % 3) * 2; p++) {
        const f = 900 + R() * 1500,
          tempo = 0.2 + R() * 0.07;
        for (let t = 0.05 + R() * 0.4; t < 3.4; t += tempo * (0.93 + R() * 0.14)) {
          const v = 0.55 * Math.min(1, t * 3, (3.5 - t) * 1.2) * (0.7 + R() * 0.3);
          rausch(x, t, 0.035, f, 0.55, u => v * Math.exp(-u * 150), R);
        }
      }
      return x;
    },
    tuer(R) {
      const x = leer(0.5);
      rausch(x, 0, 0.16, 260, 0.7, u => 1.5 * Math.exp(-u * 32), R);
      schlag(x, 0.004, [[74, 0.8, 24], [131, 0.4, 34]], 0.9); // prettier-ignore
      rausch(x, 0.035, 0.05, 1700, 0.5, u => 0.3 * Math.exp(-u * 90), R);
      return x;
    },
    klingel() {
      const x = leer(1.3);
      for (const t of [0, 0.17, 0.62, 0.79]) schlag(x, t, [[2140, 0.3, 7], [2162, 0.24, 6], [3480, 0.16, 10], [5230, 0.07, 16]], 0.8, 2500); // prettier-ignore
      return x;
    },
    zuenden(R) {
      const x = leer(1.5);
      rausch(x, 0, 0.35, 3400, 0.4, u => 0.7 * Math.exp(-u * 9), R);
      rausch(
        x,
        0.18,
        1.2,
        u => 260 + 340 * Math.min(1, u * 4),
        0.7,
        u => 1.1 * Math.min(1, u * 7) * Math.exp(-u * 3),
        R
      );
      return x;
    },
    zischen(R) {
      const x = leer(2.4);
      rausch(x, 0, 2.3, 5200, 0.5, u => 0.42 * Math.min(1, u * 14) * Math.exp(-u * 1.3) * (0.7 + 0.3 * Math.sin(u * 31)), R); // prettier-ignore
      for (let i = 0; i < 22; i++) rausch(x, R() * 2.1, 0.012, 3000 + R() * 2500, 0.3, u => 0.7 * Math.exp(-u * 260), R); // prettier-ignore
      return x;
    },
    klotz(R) {
      const x = leer(0.8);
      schlag(x, 0, [[640 + R() * 90, 0.7, 34], [1130, 0.4, 48], [1890, 0.2, 70]]); // prettier-ignore
      schlag(x, 0.24 + R() * 0.08, [
        [410, 0.35, 40],
        [830, 0.2, 60],
      ]);
      schlag(x, 0.33 + R() * 0.08, [[470, 0.2, 46]]);
      return x;
    },
    plumps(R) {
      const x = leer(0.4);
      rausch(x, 0, 0.12, 210, 0.8, u => 1.6 * Math.exp(-u * 34), R);
      schlag(x, 0.05, [[380, 0.12, 50]]);
      return x;
    },
    topf(R) {
      const x = leer(1.3);
      for (const t of [0, 0.22, 0.43, 0.6]) schlag(x, t + R() * 0.02, [[512, 0.5, 11], [1290, 0.4, 14], [2210, 0.28, 19], [3370, 0.16, 26]], 0.8, 1800); // prettier-ignore
      return x;
    },
    klopf(R) {
      const x = leer(0.75);
      for (const t of [0, 0.2, 0.42]) rausch(x, t + R() * 0.03, 0.06, 300, 0.7, u => 0.9 * Math.exp(-u * 60), R);
      return x;
    },
    konfetti(R) {
      const x = leer(0.5);
      rausch(x, 0, 0.1, 1400, 0.4, u => 2 * Math.exp(-u * 60), R);
      rausch(x, 0.03, 0.42, 5200, 0.4, u => 0.25 * Math.exp(-u * 9), R);
      return x;
    },
    puste(R) {
      const x = leer(1);
      rausch(
        x,
        0,
        0.9,
        u => 1500 - u * 600,
        0.5,
        u => 0.75 * Math.sin(Math.min(1, u / 0.85) * Math.PI) ** 0.6,
        R
      );
      return x;
    },
    blitz(R) {
      const x = leer(0.4);
      rausch(x, 0, 0.02, 4200, 0.4, u => 1.1 * Math.exp(-u * 260), R);
      schlag(x, 0.004, [[1750, 0.3, 90]]);
      rausch(x, 0.085, 0.03, 3300, 0.4, u => 0.8 * Math.exp(-u * 190), R);
      return x;
    },
    zettel(R) {
      const x = leer(0.7);
      for (let i = 0; i < 9; i++) rausch(x, i * 0.06 + R() * 0.03, 0.05, 3400 + R() * 2600, 0.4, u => 0.4 * Math.exp(-u * 60), R); // prettier-ignore
      return x;
    },
    schatz() {
      // a small run upwards on a glockenspiel
      const x = leer(2);
      [72, 76, 79, 84, 88, 84, 91].forEach(
        (m, i) =>
        schlag(x, i * 0.105, [[440 * 2 ** ((m - 69) / 12) * 2, 0.4, 4.5], [440 * 2 ** ((m - 69) / 12) * 5.4, 0.12, 13]], 0.6, 2500) // prettier-ignore
      );
      return x;
    },
    rascheln(R) {
      const x = leer(1.4);
      for (let i = 0; i < 26; i++)
        rausch(x, R() * 1.25, 0.05, 2600 + R() * 3400, 0.5, u => 0.34 * Math.exp(-u * 55), R);
      return x;
    },
    wespe() {
      const x = leer(2.8);
      let ph = 0;
      for (let i = 0; i < x.length; i++) {
        const t = i / SR;
        ph += (228 + 26 * Math.sin(t * 5.1) + 12 * Math.sin(t * 13.7)) / SR;
        const p = ph % 1;
        x[i] = (p * 2 - 1 + 0.5 * Math.sin(TAU * p * 3)) * 0.16 * Math.sin((Math.PI * t) / 2.8) * (0.6 + 0.4 * Math.sin(t * 3.7)); // prettier-ignore
      }
      return x;
    },
    schnarch(R) {
      const x = leer(3.2);
      for (let i = 0; i < x.length; i++) {
        const t = i / SR,
          a = t < 1.5 ? Math.sin((Math.PI * t) / 1.5) : t > 1.8 ? 0.3 * Math.sin((Math.PI * (t - 1.8)) / 1.4) : 0;
        x[i] = 0.5 * a * (R() * 2 - 1) * (t < 1.5 ? 0.25 + 0.75 * Math.max(0, Math.sin(TAU * 27 * t)) ** 3 : 0.5);
      }
      // (dull: through a slow follower)
      let l = 0;
      for (let i = 0; i < x.length; i++) x[i] = l += (x[i] - l) * 0.13;
      return x.map(v => v * 2.2);
    },
    abstellen(R) {
      const x = leer(0.3);
      schlag(x, 0, [
        [290, 0.4, 44],
        [820, 0.18, 60],
      ]);
      rausch(x, 0, 0.05, 700, 0.6, u => 0.5 * Math.exp(-u * 80), R);
      return x;
    },
    // an engine, one second that goes round
    motor(R) {
      const x = leer(1);
      for (let i = 0; i < x.length; i++) {
        const t = i / SR,
          z = (t * 52) % 1;
        x[i] = 0.4 * Math.exp(-z * 5) * Math.sin(TAU * 86 * t) + 0.24 * Math.sin(TAU * 52 * t) + 0.1 * Math.sin(TAU * 156 * t) + (R() * 2 - 1) * 0.05; // prettier-ignore
      }
      return x;
    },
    // embers and wood: soft cracks over a low breath, four seconds that go round
    knistern(R) {
      const x = leer(4);
      let l = 0;
      for (let i = 0; i < x.length; i++) {
        l += ((R() * 2 - 1) * 0.5 - l) * 0.02;
        x[i] = l * 0.7;
      }
      for (let i = 0; i < 46; i++) {
        const v = 0.25 + R() * R() * 1.3;
        rausch(x, R() * 3.9, 0.02, 1500 + R() * 3500, 0.35, u => v * Math.exp(-u * 340), R);
      }
      return x;
    },
  };
  // ---------------------------------------------------------------- singing, playing (tunes of our own) ----------------------------------------------------------------
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  // (all of these are worked out a piece at a time – they yield after every note or bar –, so that no picture is held up by a song)
  // a voice sings notes [[midi note, beats, vowel 0 … 4] …] on open vowels into x from i00 on, v loud; s: seconds a beat
  function* gesang(x, i00, laut, L, s, g, k) {
    const R = wuerfel(k * 29 + HOEHE[g]),
      z = [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      f = LAUTE[0].slice();
    let t0 = 0.02 + R() * 0.045,
      ph = R(),
      f0 = 0;
    for (const [m, b, v] of L) {
      const d = b * s,
        n = Math.round(d * SR),
        i0 = i00 + Math.round(t0 * SR);
      t0 += d;
      if (!m) continue;
      const ziel = hz(m + (R() - 0.5) * 0.16); // (nobody hits it quite)
      f0 = f0 || ziel;
      for (let i = 0; i < n && i0 + i < x.length; i++) {
        const t = i / SR;
        f0 += (ziel - f0) * 0.0011;
        ph += (f0 * (1 + 0.012 * Math.sin(TAU * 5.4 * t + k) * Math.min(1, t * 3))) / SR;
        if (ph > 1) ph -= 1;
        const q = (ph < 0.42 ? Math.sin((ph / 0.42) * Math.PI) : -0.25) + (R() * 2 - 1) * 0.07,
          env = Math.min(1, t * 22, Math.max(0, (d * 0.93 - t) * 14));
        let y = 0;
        for (let j = 0; j < 3; j++) {
          f[j] += (LAUTE[v || 0][j] * ROHR[g] - f[j]) * 0.0014;
          const w = (TAU * f[j]) / SR,
            r = 1 - (Math.PI * (70 + j * 45)) / SR,
            e = q * (1 - r) * 5 + 2 * r * Math.cos(w) * z[j][0] - r * r * z[j][1];
          z[j][1] = z[j][0];
          z[j][0] = e;
          y += e * [1, 0.55, 0.22][j];
        }
        x[i0 + i] += y * env * 0.2 * laut;
      }
      yield;
    }
  }
  // a plucked string (Karplus and Strong): a burst of noise runs round and loses its brightness
  function saite(x, t0, m, d, v, R) {
    const n = Math.round(SR / hz(m)),
      B = new Float32Array(n);
    let l = 0;
    for (let i = 0; i < n; i++) B[i] = l += (R() * 2 - 1 - l) * 0.55;
    const i0 = Math.round(t0 * SR),
      e = Math.min(x.length, i0 + Math.round(d * SR));
    for (let i = i0, j = 0; i < e; i++) {
      const a = B[j],
        b = B[(j + 1) % n];
      B[j] = (a + b) * 0.4985;
      x[i] += a * v * Math.min(1, (e - i) / 900);
      j = (j + 1) % n;
    }
  }
  // a small accordion: two reeds a little apart, one wave worked out once
  let ROHRE = null;
  function balg(x, t0, m, d, v) {
    if (!ROHRE) {
      ROHRE = new Float32Array(2048);
      for (let i = 0; i < 2048; i++) for (const [h, a] of [[1, 1], [2, 0.62], [3, 0.5], [4, 0.26], [5, 0.2], [6, 0.12], [8, 0.07]]) ROHRE[i] += Math.sin((TAU * h * i) / 2048) * a * 0.3; // prettier-ignore
    }
    const f = (hz(m) * 2048) / SR,
      i0 = Math.round(t0 * SR),
      n = Math.min(x.length - i0, Math.round(d * SR));
    let p = (m * 311) % 2048,
      q = (m * 97) % 2048;
    for (let i = 0; i < n; i++) {
      const env = Math.min(1, i / 260, (n - i) / 700);
      x[i0 + i] += (ROHRE[p | 0] + ROHRE[q | 0] * 0.8) * env * v;
      p = (p + f) % 2048;
      q = (q + f * 1.0055) % 2048;
    }
  }
  const bass = (x, t0, m, d, v) => {
    const i0 = Math.round(t0 * SR),
      n = Math.min(x.length - i0, Math.round(d * SR)),
      f = TAU * hz(m);
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      x[i0 + i] += (Math.sin(f * t) + 0.35 * Math.sin(2 * f * t)) * v * Math.exp(-t * 3.2) * Math.min(1, t * 200) * Math.min(1, (n - i) / 300); // prettier-ignore
    }
  };
  const besen = (x, t0, v, R) => rausch(x, t0, 0.07, 5200, 0.5, u => v * Math.exp(-u * 60), R);
  // melodies: [note, eighths] a bar after the other; chords by their lowest note and kind (0 major, 1 minor)
  const TANZ = {
    s: 0.254,
    bar: 8,
    A: [[43, 0], [40, 1], [36, 0], [38, 0], [43, 0], [40, 1], [45, 1], [43, 0], [48, 0], [43, 0], [38, 0], [43, 0], [48, 0], [43, 0], [38, 0], [43, 0]], // prettier-ignore
    L: [74, 2, 71, 1, 74, 1, 79, 2, 78, 1, 76, 1, 76, 3, 74, 1, 71, 4, 72, 2, 76, 1, 72, 1, 79, 2, 76, 2, 74, 3, 76, 1, 74, 2, 69, 2, 74, 2, 71, 1, 74, 1, 79, 2, 81, 1, 79, 1, 76, 3, 79, 1, 83, 4, 81, 2, 79, 1, 76, 1, 78, 2, 74, 2, 79, 6, 0, 2, 84, 2, 83, 1, 84, 1, 88, 2, 84, 2, 83, 3, 81, 1, 79, 4, 78, 2, 81, 1, 78, 1, 74, 2, 78, 2, 79, 3, 78, 1, 79, 2, 74, 2, 84, 2, 83, 1, 84, 1, 88, 2, 91, 2, 86, 3, 83, 1, 79, 4, 81, 2, 78, 2, 74, 2, 78, 2, 79, 6, 0, 2], // prettier-ignore
  };
  const POLO = {
    s: 0.272,
    bar: 4,
    A: [[48, 0], [48, 0], [43, 0], [43, 0], [43, 0], [43, 0], [48, 0], [48, 0], [41, 0], [41, 0], [48, 0], [48, 0], [43, 0], [43, 0], [48, 0], [48, 0]], // prettier-ignore
    L: [72, 1, 76, 1, 79, 1, 76, 1, 72, 1, 76, 1, 79, 2, 77, 1, 74, 1, 71, 1, 74, 1, 77, 2, 79, 2, 74, 1, 77, 1, 81, 1, 77, 1, 74, 1, 77, 1, 81, 2, 79, 1, 76, 1, 72, 1, 76, 1, 79, 4, 81, 1, 77, 1, 81, 1, 84, 1, 81, 2, 77, 2, 79, 1, 76, 1, 79, 1, 84, 1, 79, 2, 76, 2, 77, 1, 79, 1, 77, 1, 74, 1, 71, 1, 74, 1, 79, 2, 72, 2, 76, 2, 72, 4], // prettier-ignore
  };
  function* kapelle(Q, k) {
    const R = wuerfel(k + 5),
      x = leer(Q.A.length * Q.bar * Q.s);
    for (let i = 0; i < Q.A.length; i++) {
      const [g, moll] = Q.A[i],
        t0 = i * Q.bar * Q.s,
        T = [g + 12, g + 15 + (moll ? 0 : 1), g + 19];
      for (let b = 0; b < Q.bar; b += 4) {
        bass(x, t0 + b * Q.s, b ? g - 5 : g, Q.s * 2.6, 0.3);
        for (const c of [2, 3.4]) if (c === 2 || Q.bar === 8) for (const m of T) balg(x, t0 + (b + c) * Q.s, m, Q.s * (c === 2 ? 1 : 0.45), 0.055); // prettier-ignore
        for (let e = 0; e < 4; e++) besen(x, t0 + (b + e) * Q.s, e === 2 ? 0.34 : 0.13, R);
      }
      yield;
    }
    let t = 0;
    for (let i = 0; i < Q.L.length; i += 2) {
      const d = Q.L[i + 1] * Q.s;
      if (Q.L[i]) balg(x, t, Q.L[i], d * 0.93, 0.13);
      t += d;
      if (i % 12 === 10) yield;
    }
    return x;
  }
  // at the fire: four chords in broken strings, sixteen bars, and after the first half some of them hum along
  function* feuerlied(k) {
    const R = wuerfel(k + 17),
      s = 0.31,
      A = [[40, 55, 59, 64, 67], [36, 55, 60, 64, 67], [43, 55, 59, 62, 67], [38, 57, 62, 66, 69]], // prettier-ignore
      x = leer(16 * 8 * s + 1.5);
    for (let b = 0; b < 16; b++) {
      const C = A[b % 4],
        t0 = b * 8 * s;
      [0, 2, 3, 4, 1, 3, 4, 2].forEach((c, i) => saite(x, t0 + i * s + (R() - 0.5) * 0.012, C[c], i ? 1.7 : 2.6, (i ? 0.42 : 0.6) * (0.85 + R() * 0.25), R)); // prettier-ignore
      yield;
    }
    const M = [[71, 4, 3], [74, 2, 3], [71, 2, 3], [72, 6, 0], [67, 2, 3], [71, 4, 3], [69, 2, 3], [67, 2, 3], [66, 6, 0], [69, 2, 3], [71, 4, 3], [76, 2, 3], [74, 2, 3], [72, 6, 0], [71, 2, 3], [74, 4, 3], [71, 2, 3], [67, 2, 3], [69, 8, 0]]; // prettier-ignore
    for (const [g, o, v] of [
      ['f', 0, 0.3],
      ['m', -12, 0.42],
    ]) {
      const N = M.map(([m, e, l]) => [m + o, e, l]);
      yield* gesang(x, Math.round(8 * 8 * s * SR), v, N, s, g, k + 3);
    }
    return x;
  }
  // for the birthday: a small tune on „la“, all together, and three cheers
  function* hoch(k) {
    const s = 0.36,
      L = [[67, 1, 0], [67, 1, 0], [72, 2, 0], [76, 1, 1], [79, 2, 0], [76, 1, 1], [72, 3, 0], [67, 1, 0], [71, 1, 0], [74, 2, 0], [77, 1, 1], [79, 2, 0], [77, 1, 1], [74, 3, 0], [76, 1, 0], [77, 1, 1], [79, 2, 0], [76, 1, 1], [74, 2, 0], [71, 1, 0], [72, 3, 3], [0, 1, 0]], // prettier-ignore
      H = [[79, 1, 3], [0, 0.6, 0], [79, 1, 3], [0, 0.6, 0], [84, 2, 3]]; // prettier-ignore
    const x = leer(L.concat(H).reduce((a, n) => a + n[1], 0) * s + 0.5);
    for (const [g, o, v, e] of [
      ['f', 0, 0.5, 1],
      ['m', -12, 0.62, 2],
      ['m', -12, 0.5, 3],
      ['k', 0, 0.34, 4],
    ]) {
      const N = L.concat(H).map(([m, d, l]) => [m ? m + o : 0, d, l]);
      yield* gesang(x, 0, v, N, s, g, k + e);
    }
    return x;
  }
  const MUSIK = { tanz: k => kapelle(TANZ, k), polonaise: k => kapelle(POLO, k), gitarre: feuerlied, hoch };
  const fertig = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
  const murmeln = (art, k) => (art.startsWith('lachen-') ? stimme(art.slice(7), k, true) : stimme(art, k, false));
  const rechne = (art, k = 0) =>
    GERAEUSCH[art]
      ? GERAEUSCH[art](wuerfel(k * 7 + 101), k)
      : MUSIK[art]
        ? fertig(MUSIK[art](k))
        : art === 'klirren'
          ? klirren(k)
          : fertig(murmeln(art, k));
  // ---------------- playing ----------------
  const BUF = new Map();
  let RAD = null,
    ARBEIT = []; // tunes and voices on their way: { art, k, g }
  const roh = () => {
    try {
      return audio.raw();
    } catch (e) {
      return null;
    }
  };
  function puffer(ctx, art, k) {
    const n = art + k;
    let b = BUF.get(n);
    if (!b) {
      // (begun already: only what is left of it)
      const a = ARBEIT.find(q => q.art === art && q.k === k);
      if (a) ARBEIT.splice(ARBEIT.indexOf(a), 1);
      const x = a ? a.x || fertig(a.g) : rechne(art, k);
      b = ctx.createBuffer(1, x.length, SR);
      b.getChannelData(0).set(x);
      BUF.set(n, b);
    }
    return b;
  }
  // how loud and from which side a place is heard
  function ort(x, y, nah = 2.2) {
    const dx = x - cam.position.x,
      dy = y + cam.position.z,
      d = Math.hypot(dx, dy, cam.position.y - 1.4),
      e = cam.matrixWorld.elements;
    return {
      d,
      laut: Math.min(1, nah / Math.max(0.8, d)),
      pan: Math.max(-0.8, Math.min(0.8, ((dx * e[0] - dy * e[2]) / Math.max(1, d)) * 0.85)),
    };
  }
  // how loud each kind is, how many versions of it there are
  const LAUT = { klirren: 0.09, beifall: 0.3, tuer: 0.3, klingel: 0.1, zuenden: 0.25, zischen: 0.14, klotz: 0.26, plumps: 0.25, topf: 0.2, klopf: 0.2, konfetti: 0.3, puste: 0.22, blitz: 0.3, zettel: 0.18, schatz: 0.2, rascheln: 0.2, wespe: 0.2, schnarch: 0.3, abstellen: 0.2, hoch: 0.34, gitarre: 0.3, tanz: 0.32, polonaise: 0.32 }; // prettier-ignore
  const EINE = /^(hoch|gitarre|tanz|polonaise|klingel|schatz|wespe|motor|knistern)$/;
  function spiele(art, x, y, laut = 1) {
    S.gespielt++;
    S.arten[art] = (S.arten[art] || 0) + 1;
    const r = roh();
    if (!r || r.ctx.state !== 'running') return false;
    const o = ort(x, y);
    if (o.d > 48) return false;
    const { ctx, sfx } = r,
      s = ctx.createBufferSource(),
      g = ctx.createGain(),
      f = ctx.createBiquadFilter(),
      rede = LAUT[art] === undefined;
    s.buffer = puffer(ctx, art, EINE.test(art) ? 0 : Math.floor(Math.random() * 5));
    s.playbackRate.value = EINE.test(art) ? 1 : 0.94 + Math.random() * 0.13;
    f.type = 'lowpass';
    f.frequency.value = Math.max(700, (rede ? 3400 : 9000) - o.d * 110); // (farther off it gets duller)
    g.gain.value = laut * o.laut * (rede ? 0.2 : LAUT[art]);
    let z = g;
    if (ctx.createStereoPanner) {
      z = ctx.createStereoPanner();
      z.pan.value = o.pan;
      g.connect(z);
    }
    s.connect(f);
    f.connect(g);
    z.connect(sfx);
    s.start();
    return s;
  }
  // what goes on at one place: a band, an engine, the fire. key → { s, g, z, x, y, laut, nah }
  const DAUER = new Map();
  function dauer(key, art, x, y, o = {}) {
    const r = roh();
    if (!art) {
      const q = DAUER.get(key);
      if (q) {
        q.g.gain.setTargetAtTime(0, q.ctx.currentTime, 0.12);
        try {
          q.s.stop(q.ctx.currentTime + 0.6);
        } catch (e) {}
        DAUER.delete(key);
      }
      return;
    }
    if (!r || r.ctx.state !== 'running') return;
    let q = DAUER.get(key);
    if (q && q.art !== art) {
      dauer(key, null);
      q = null;
    }
    if (!q) {
      const { ctx } = r,
        s = ctx.createBufferSource(),
        g = ctx.createGain(),
        z = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      s.buffer = puffer(ctx, art, 0);
      s.loop = o.loop !== false;
      g.gain.value = 0;
      s.connect(g);
      if (z) g.connect(z);
      (z || g).connect(o.musik ? r.mus || r.sfx : r.sfx);
      s.start();
      q = { art, s, g, z, ctx };
      DAUER.set(key, q);
      S.arten[art] = (S.arten[art] || 0) + 1;
    }
    q.x = x;
    q.y = y;
    q.laut = o.laut ?? 0.3;
    q.nah = o.nah || 2.6;
    if (o.rate) q.s.playbackRate.value = o.rate;
  }
  // worked out before it is needed, a few thousandths of a second in every frame
  function bereit(art, k = 0) {
    if (!roh() || GERAEUSCH[art] || BUF.has(art + k) || ARBEIT.some(q => q.art === art && q.k === k)) return;
    const q = { art, k, g: MUSIK[art] ? MUSIK[art](k) : murmeln(art, k) };
    if (MUSIK[art]) ARBEIT.unshift(q);
    else ARBEIT.push(q);
  }
  // the voices of a party
  function stimmen(kinder) {
    for (let k = 0; k < 5; k++) for (const g of kinder ? 'mfk' : 'mf') (bereit(g, k), bereit('lachen-' + g, k));
  }
  function arbeite() {
    const a = ARBEIT[0],
      t0 = performance.now();
    while (performance.now() - t0 < 3) {
      const r = a.g.next();
      if (!r.done) continue;
      a.x = r.value;
      const q = roh();
      if (q) puffer(q.ctx, a.art, a.k);
      else ARBEIT.shift();
      return;
    }
  }
  function radio(an, x = 0, y = 0, stueck = 'mapleleaf') {
    S.radio = !!an;
    if (!an) {
      if (RAD) {
        try {
          RAD.el.pause();
          RAD.g.disconnect();
        } catch (e) {}
        RAD = null;
      }
      return;
    }
    const r = roh();
    if (!r || RAD) return;
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.src = BASE + 'snd/music/' + stueck + '.mp3';
    el.loop = true;
    const { ctx } = r,
      q = ctx.createMediaElementSource(el),
      hp = ctx.createBiquadFilter(),
      lp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    hp.type = 'highpass';
    hp.frequency.value = 380;
    lp.type = 'lowpass';
    lp.frequency.value = 3100;
    g.gain.value = 0;
    q.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(r.mus || r.sfx);
    RAD = { el, g, x, y, ctx };
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
  }
  function takt() {
    if (ARBEIT.length) arbeite();
    for (const q of DAUER.values()) {
      const o = ort(q.x, q.y, q.nah);
      q.g.gain.setTargetAtTime(o.d > 60 ? 0 : q.laut * o.laut, q.ctx.currentTime, 0.1);
      if (q.z) q.z.pan.setTargetAtTime(o.pan, q.ctx.currentTime, 0.1);
    }
    if (!RAD) return;
    const o = ort(RAD.x, RAD.y, 2.6);
    RAD.g.gain.setTargetAtTime(o.d > 45 ? 0 : 0.3 * o.laut, RAD.ctx.currentTime, 0.15);
  }
  function weg() {
    radio(false);
    for (const k of [...DAUER.keys()]) dauer(k, null);
    BUF.clear();
    ARBEIT = [];
  }
  return { S, SR, rechne, spiele, dauer, bereit, stimmen, radio, takt, weg, GERAEUSCH, MUSIK };
})();
