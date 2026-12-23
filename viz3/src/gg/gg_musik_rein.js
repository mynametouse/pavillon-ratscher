// ===================== natur-verweilen: quiet music for the garden – composed and played by reckoning (GGMUSIKREIN, pure) =====================
// Falko, 23.12.2026: „vielleicht sogar Musik, die man ein- und ausschalten kann“. No recordings, no known tunes: every piece is made here from a number –
// a key, a handful of chords, a short motif that comes back a little changed, a beginning and an end – and every tone is worked out from a small model of
// what makes it: a nylon string (Karplus–Strong: a wave running round a string that loses its brightness first), the strings of a softly played piano (partials
// a little out of tune, two decays, the felt), a bowed-soft pad (few slow sines), a glass-like high tone. After a piece it is still for a while, then
// another one comes in a neighbouring key; none comes back.
//   GGMUSIKREIN.STIMMUNGEN            [{ id, name, zeile }]
//   GGMUSIKREIN.stueck(id, seed)      { id, seed, bpm, dauer, tonart, L: [{ t, i: instrument, m: midi note, v: 0 … 1, d: seconds it sounds, p: pan }] }
//   GGMUSIKREIN.ton(i, m, v, d)       Float32Array (mono, SR; a pad: [left, right] at SRF) – one tone; kept by its key
//   GGMUSIKREIN.raum(id, sr)          [left, right]: the box of the instrument and the room round it as one impulse answer (dry sound included)
//   GGMUSIKREIN.MISCH                 how much of each instrument goes dry past that room and through it
//   GGMUSIKREIN.rechne(id, seed, o)   { l, r, sr } a whole piece mixed – for the tests and for listening (the page plays the same tones with the same gains)
export const GGMUSIKREIN = (() => {
  const SR = 32000,
    SRF = 16000,
    { sin, cos, PI, exp, pow, min, max, abs, floor, round, sqrt, ceil, atan2, log } = Math,
    TAU = 2 * PI,
    clamp = (v, a, b) => max(a, min(b, v)),
    hz = m => 440 * pow(2, (m - 69) / 12);
  function zufall(seed) {
    let a = (Math.imul((seed | 0) ^ 0x3c6ef372, 0x9e3779b1) ^ 0x7f4a7c15) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const STIMMUNGEN = [
    { id: 'gitarre', name: 'Gitarre im Garten', zeile: 'gezupft, hell, am Nachmittag' },
    { id: 'klavier', name: 'Leises Klavier', zeile: 'langsam, durch ein offenes Fenster' },
    { id: 'abend', name: 'Abendruhe', zeile: 'weite Klänge, wenig Töne' },
  ];
  // ================================================ the tones ================================================
  // ---------------- a plucked nylon string ----------------
  // o: d length (s), v how hard (0 … 1), ort where it is plucked (share of its length), weich: a rounder finger
  function saite(f, o) {
    const n = ceil(o.d * SR),
      out = new Float32Array(n),
      v = o.v,
      R = zufall(round(f * 7) + round(v * 9) * 131),
      // the low strings ring longer; what lies at 2.5 kHz is gone after little more than a second
      lang = clamp(6.2 * pow(110 / f, 0.42), 1.5, 7),
      kurz = clamp((o.weich ? 1.0 : 1.7) * pow(196 / f, 0.15) * (0.75 + 0.5 * v), 0.4, 2.4);
    // two ways a string moves: across the top (loud, soon gone) and along it (quiet, long), a hair apart in pitch
    for (const [cent, tl, amp] of [
      [0.55, 0.52, 0.72],
      [-0.6, 1.15, 0.36],
    ]) {
      const fp = f * pow(2, cent / 1200),
        w0 = (TAU * fp) / SR,
        // the filter in the loop: how much of 2.5 kHz one round takes away
        h = pow(10, -3 / (fp * kurz)),
        h2 = h * h,
        c = cos((TAU * 2500) / SR),
        q = 1 - h2 * c,
        a = clamp((q - sqrt(max(0, q * q - (1 - h2) * (1 - h2)))) / (1 - h2), 0, 0.92),
        weg = atan2(a * sin(w0), 1 - a * cos(w0)) / w0,
        P = SR / fp - weg,
        N = floor(P - 0.35),
        fr = P - N,
        ca = (1 - fr) / (1 + fr),
        // what the filter takes from the fundamental itself is given back, so that it rings as long as it should
        gf = (1 - a) / sqrt(1 - 2 * a * cos(w0) + a * a),
        g = min(0.99995, pow(10, -3 / (fp * lang * tl)) / gf),
        L = new Float32Array(N),
        ort = o.ort ?? 0.22;
      // the shape the finger lets go of: a corner at `ort`, rounded by the finger – as a sum of partials, each in its own small disorder
      const grenze = (o.weich ? 1000 : 2300) * (0.5 + 1.4 * v),
        K = min(72, floor((SR * 0.42) / fp));
      for (let k = 1; k <= K; k++) {
        const s = (sin(k * PI * ort) / k) * (1 / (1 + pow((k * fp) / grenze, 1.8))) * (0.92 + 0.16 * R()),
          ph = (R() - 0.5) * 0.35;
        const d = (TAU * k) / N;
        // (rotating pointer: no sine per sample)
        let x = sin(ph),
          y = cos(ph);
        const cd = cos(d),
          sd = sin(d);
        for (let i = 0; i < N; i++) {
          L[i] += s * x;
          const nx = x * cd + y * sd;
          y = y * cd - x * sd;
          x = nx;
        }
      }
      // the finger's own noise
      let r1 = 0;
      for (let i = 0; i < N; i++) {
        r1 += (R() * 2 - 1 - r1) * 0.22;
        L[i] += r1 * 0.05 * (0.4 + v);
      }
      let p = 0,
        y1 = 0,
        ax = 0,
        ay = 0;
      for (let i = 0; i < n; i++) {
        const x = L[p];
        y1 = (1 - a) * x + a * y1;
        const y = ca * y1 + ax - ca * ay;
        ax = y1;
        ay = y;
        L[p] = y * g;
        if (++p >= N) p = 0;
        out[i] += x * amp;
      }
    }
    // (a deep tone carries more than a high one of the same height)
    return huelle(out, 0.0022, min(0.5, o.d * 0.25), 0.3 * pow(v, 0.8) * clamp(pow(f / 196, 0.3), 0.6, 1.5));
  }
  // soft in, soft out, the loudest place at `spitze`
  function huelle(x, an, aus, spitze) {
    const n = x.length,
      a = max(1, floor(an * SR)),
      b = floor(aus * SR);
    let m = 1e-9;
    for (let i = 0; i < n; i++) m = max(m, abs(x[i]));
    const g = spitze / m;
    for (let i = 0; i < n; i++) {
      let k = g;
      if (i < a) k *= 0.5 - 0.5 * cos((PI * i) / a);
      if (i > n - b) k *= 0.5 - 0.5 * cos((PI * (n - 1 - i)) / b);
      x[i] *= k;
    }
    return x;
  }
  // ---------------- a piano, played softly through felt ----------------
  // (a generator: it stops after every partial, so that the page can work it out in slices – werk; ganz runs it through)
  function* klavier(f, o) {
    const n = ceil(o.d * SR),
      out = new Float32Array(n),
      v = o.v,
      R = zufall(round(f * 13) + round(v * 9) * 17),
      B = 0.00022 * pow(f / 262, 0.9), // stiff strings: the upper partials lie a little too high
      K = min(18, floor((SR * 0.4) / f)),
      grenze = (760 + 2100 * v) * pow(f / 262, 0.35),
      lang = clamp(7.5 * pow(262 / f, 0.6), 1.6, 11);
    for (let k = 1; k <= K; k++) {
      const fk = f * k * sqrt(1 + B * k * k);
      if (fk > SR * 0.42) break;
      // struck at a ninth of its length, by felt
      const a0 = (abs(sin((k * PI) / 8.7)) / pow(k, 0.85)) * (1 / (1 + pow(fk / grenze, 2.4)));
      if (a0 < 2e-4) continue;
      const T = lang / (1 + 0.32 * (k - 1));
      // two strings a hair apart: they start together (gone soon) and drift apart (the long, breathing end)
      for (const [cent, am, tk] of [
        [0.35 + R() * 0.25, 0.62, 0.34],
        [-0.3 - R() * 0.25, 0.38, 1],
      ]) {
        const w = (TAU * fk * pow(2, cent / 1200)) / SR,
          de = exp(-6.9 / (T * tk * SR)),
          c = cos(w) * de,
          s = sin(w) * de,
          ph = R() * 0.6;
        let x = sin(ph) * a0 * am,
          y = cos(ph) * a0 * am;
        for (let i = 0; i < n; i++) {
          out[i] += x;
          const nx = x * c + y * s;
          y = y * c - x * s;
          x = nx;
        }
        yield;
      }
    }
    // the felt meeting the strings and the key its bed
    let l1 = 0,
      l2 = 0;
    const m = min(n, floor(SR * 0.12));
    for (let i = 0; i < m; i++) {
      l1 += (R() * 2 - 1 - l1) * 0.06;
      l2 += (l1 - l2) * 0.06;
      out[i] += l2 * 0.9 * exp(-i / (SR * 0.022)) * (0.5 + v);
    }
    return huelle(out, 0.0035 + 0.007 * (1 - v), min(0.9, o.d * 0.3), 0.27 * pow(v, 0.85));
  }
  // ---------------- a high soft tone, glass or a bell far away ----------------
  function glas(f, o) {
    const n = ceil(o.d * SR),
      out = new Float32Array(n);
    for (const [k, a, T] of [
      [1, 1, 3.4],
      [1.0026, 0.45, 3.0],
      [2.756, 0.1, 0.9],
      [5.4, 0.03, 0.35],
    ]) {
      if (f * k > SR * 0.4) continue;
      const w = (TAU * f * k) / SR,
        de = exp(-6.9 / (T * SR)),
        c = cos(w) * de,
        s = sin(w) * de;
      let x = 0,
        y = a;
      for (let i = 0; i < n; i++) {
        out[i] += x;
        const nx = x * c + y * s;
        y = y * c - x * s;
        x = nx;
      }
    }
    return huelle(out, 0.012, min(0.8, o.d * 0.3), 0.16 * o.v);
  }
  // ---------------- the pad: a chord that comes and goes like breath; stereo, at a low rate (nothing in it above 2 kHz) ----------------
  function* flaeche(noten, o) {
    const n = ceil(o.d * SRF),
      l = new Float32Array(n),
      r = new Float32Array(n),
      R = zufall(round(noten.reduce((s, m) => s * 3 + m, 7)));
    for (const m of noten) {
      const f = hz(m);
      for (const [k, a] of [
        [1, 1],
        [2, 0.3 * min(1, 330 / f)],
        [3, 0.1 * min(1, 260 / f)],
      ])
        for (const [cent, pl] of [
          [-3.2, 0.75],
          [2.7, 0.25],
        ]) {
          const fk = f * k * pow(2, (cent + (R() - 0.5) * 1.2) / 1200),
            w = (TAU * fk) / SRF,
            c = cos(w),
            s = sin(w),
            ph = R() * TAU,
            wm = (TAU * (0.07 + R() * 0.12)) / SRF,
            pm = R() * TAU,
            am = (a * pow(max(1, f / 150), -0.35)) / noten.length;
          let x = sin(ph),
            y = cos(ph),
            q = 1 + 0.28 * sin(pm);
          // (its slow breath in straight pieces of 128 samples)
          for (let b = 0; b < n; b += 128) {
            const bis = min(n, b + 128),
              q1 = 1 + 0.28 * sin(wm * (b + 128) + pm),
              dq = (q1 - q) / 128;
            for (let i = b; i < bis; i++) {
              const e = am * q * x;
              q += dq;
              l[i] += e * pl;
              r[i] += e * (1 - pl);
              const nx = x * c + y * s;
              y = y * c - x * s;
              x = nx;
            }
            q = q1;
          }
          yield;
        }
    }
    // in over the first third, out over the last 40 %
    const a = floor(n * 0.33),
      b = floor(n * 0.42),
      g = 0.2 * o.v;
    for (let i = 0; i < n; i++) {
      let k = g;
      if (i < a) k *= pow(sin((PI / 2) * (i / a)), 2);
      if (i > n - b) k *= pow(sin((PI / 2) * ((n - 1 - i) / b)), 2);
      l[i] *= k;
      r[i] *= k;
    }
    return [l, r];
  }
  const MEMO = new Map();
  // strengths in six steps, so that a tone comes back from what is kept
  const stufeV = v => clamp(round(v * 7), 1, 7) / 7;
  const ganz = g => {
    let r = g.next();
    while (!r.done) r = g.next();
    return r.value;
  };
  // a tone in slices: call next() until it is done – then its value is the tone
  function* werk(i, m, v, d) {
    const o = { d, v: stufeV(v) };
    if (i === 'klavier') return yield* klavier(hz(m), o);
    if (i === 'flaeche') return yield* flaeche(m, o);
    return ton(i, m, v, d, true);
  }
  // frisch: not kept here (the page keeps its own buffers)
  function ton(i, m, v, d, frisch) {
    const q = stufeV(v),
      k = i + '|' + (Array.isArray(m) ? m.join(',') : m) + '|' + q + '|' + d;
    if (MEMO.has(k)) return MEMO.get(k);
    const x =
      i === 'saite'
        ? saite(hz(m), { d, v: q })
        : i === 'bass'
          ? saite(hz(m), { d, v: q, ort: 0.3, weich: true })
          : i === 'klavier'
            ? ganz(klavier(hz(m), { d, v: q }))
            : i === 'glas'
              ? glas(hz(m), { d, v: q })
              : i === 'flaeche'
                ? ganz(flaeche(m, { d, v: q }))
                : null;
    if (x && i !== 'flaeche' && !frisch) {
      MEMO.set(k, x);
      if (MEMO.size > 90) MEMO.delete(MEMO.keys().next().value);
    }
    return x;
  }
  // ================================================ the room ================================================
  // The box of a guitar (the air in it at 102 Hz, its top at 204 Hz, the smaller modes above), the board of a piano – and round it a wooden room with an
  // open door: a few early echoes, then a short soft end that loses its brightness first
  const RAUM = {
    gitarre: {
      kasten: [
        [102, 0.5, 0.075],
        [204, 0.62, 0.05],
        [248, 0.26, 0.04],
        [385, 0.3, 0.03],
        [530, 0.2, 0.022],
        [760, 0.14, 0.016],
        [1090, 0.08, 0.012],
      ],
      T: 1.25,
      nass: 0.17,
      frueh: 0.2,
    },
    klavier: {
      kasten: [
        [72, 0.2, 0.08],
        [118, 0.26, 0.07],
        [185, 0.2, 0.05],
        [310, 0.15, 0.035],
        [520, 0.08, 0.025],
      ],
      T: 1.9,
      nass: 0.24,
      frueh: 0.16,
    },
    abend: {
      kasten: [
        [102, 0.36, 0.075],
        [204, 0.42, 0.05],
        [385, 0.18, 0.03],
      ],
      T: 2.6,
      nass: 0.32,
      frueh: 0.12,
    },
  };
  function raum(id, sr = SR) {
    const o = RAUM[id],
      n = ceil((o.T * 0.95 + 0.1) * sr),
      out = [];
    for (let c = 0; c < 2; c++) {
      const x = new Float32Array(n),
        R = zufall(91 + c * 57);
      x[0] = 1;
      for (const [f, a, d] of o.kasten) {
        // (scaled to the rate: the same strength of a mode at every sample rate)
        const w = (TAU * f * (1 + (c - 0.5) * 0.004)) / sr,
          m = min(n, floor(d * 7 * sr)),
          k = (a * f * 2.6) / sr;
        for (let i = 1; i < m; i++) x[i] += k * exp(-i / (d * sr)) * sin(w * i);
      }
      for (const [ms, a] of [
        [9.3, 0.5],
        [14.1, -0.42],
        [21.7, 0.36],
        [29.9, -0.3],
        [38.3, 0.24],
        [47.1, 0.18],
      ])
        x[floor(((ms * (1 + (c ? 0.07 : -0.05) + (R() - 0.5) * 0.05)) / 1000) * sr)] += a * o.frueh;
      // three bands of noise with ends of their own
      const vor = floor(0.012 * sr);
      let l1 = 0,
        l2 = 0,
        e = 0;
      const k1 = 1 - exp((-TAU * 420) / sr),
        k2 = 1 - exp((-TAU * 2600) / sr),
        tail = new Float32Array(n);
      for (let i = vor; i < n; i++) {
        const w = R() * 2 - 1,
          t = (i - vor) / sr;
        l1 += (w - l1) * k1;
        l2 += (w - l2) * k2;
        const y =
          l1 * 1.9 * exp((-6.9 * t) / (o.T * 1.12)) +
          (l2 - l1) * 0.8 * exp((-6.9 * t) / (o.T * 0.86)) +
          (w - l2) * 0.1 * exp((-6.9 * t) / (o.T * 0.42));
        tail[i] = y * (1 - exp(-t / 0.018));
        e += tail[i] * tail[i];
      }
      const g = o.nass / sqrt(e);
      // the last 60 ms fade: the answer ends in silence
      const b = floor(0.06 * sr);
      for (let i = vor; i < n; i++) x[i] += tail[i] * g * (i > n - b ? (n - 1 - i) / b : 1);
      out.push(x);
    }
    return out;
  }
  // [dry past the room, through the room (which holds the dry sound itself)], the instrument's own level
  const MISCH = {
    saite: { trocken: 0, nass: 1, g: 0.86 },
    bass: { trocken: 0, nass: 1, g: 0.66 },
    klavier: { trocken: 0, nass: 1, g: 0.95 },
    glas: { trocken: 0.35, nass: 0.6, g: 0.55 },
    flaeche: { trocken: 1, nass: 0.12, g: 0.62 },
  };
  // the whole at this level: about −25 LUFS – music one can talk over
  const PEGEL = { gitarre: 0.64, klavier: 1.3, abend: 1.55 };
  // ================================================ the pieces ================================================
  const LEITER = {
    dur: [0, 2, 4, 5, 7, 9, 11],
    moll: [0, 2, 3, 5, 7, 8, 10],
    dorisch: [0, 2, 3, 5, 7, 9, 10],
    lydisch: [0, 2, 4, 6, 7, 9, 11],
  };
  // colours of a chord in steps of the scale over its root
  const FARBE = {
    rein: [0, 2, 4],
    add9: [0, 2, 4, 8],
    sept: [0, 2, 4, 6],
    neun: [0, 2, 4, 6, 8],
    sus2: [0, 1, 4],
    sus4: [0, 3, 4],
    leer: [0, 4, 7],
  };
  // phrases of four chords: [degree, colour, degree in the bass]
  const PHRASEN = {
    gitarre: {
      A: [
        [
          [0, 'add9'],
          [5, 'sept'],
          [3, 'add9'],
          [4, 'sus4'],
        ],
        [
          [0, 'rein'],
          [2, 'sept'],
          [3, 'add9'],
          [0, 'rein', 2],
        ],
        [
          [0, 'add9'],
          [3, 'rein', 0],
          [5, 'sept'],
          [3, 'add9'],
        ],
        [
          [3, 'add9'],
          [0, 'rein', 2],
          [1, 'sept'],
          [4, 'sus4'],
        ],
        [
          [5, 'sept'],
          [3, 'add9'],
          [0, 'add9'],
          [4, 'rein', 6],
        ],
        [
          [0, 'sus2'],
          [4, 'rein', 6],
          [5, 'sept'],
          [2, 'sept'],
        ],
      ],
      B: [
        [
          [5, 'sept'],
          [2, 'sept'],
          [3, 'add9'],
          [0, 'rein', 2],
        ],
        [
          [1, 'sept'],
          [4, 'sus4'],
          [2, 'sept'],
          [5, 'sept'],
        ],
        [
          [3, 'add9'],
          [4, 'rein'],
          [5, 'sept'],
          [0, 'add9', 2],
        ],
        [
          [1, 'sept'],
          [2, 'sept'],
          [3, 'add9'],
          [4, 'sus4'],
        ],
      ],
      E: [
        [
          [3, 'add9'],
          [4, 'sus4'],
          [0, 'add9'],
          [0, 'add9'],
        ],
        [
          [1, 'sept'],
          [3, 'add9'],
          [0, 'add9'],
          [0, 'sus2'],
        ],
      ],
    },
    klavier: {
      A: [
        [
          [0, 'neun'],
          [3, 'neun'],
          [5, 'neun'],
          [4, 'sus4'],
        ],
        [
          [3, 'neun'],
          [0, 'sept', 2],
          [1, 'neun'],
          [4, 'sus4'],
        ],
        [
          [5, 'neun'],
          [3, 'sept'],
          [0, 'add9'],
          [2, 'sept'],
        ],
        [
          [0, 'add9'],
          [2, 'sept'],
          [3, 'neun'],
          [3, 'add9', 4],
        ],
      ],
      B: [
        [
          [1, 'neun'],
          [4, 'sus4'],
          [5, 'neun'],
          [3, 'sept'],
        ],
        [
          [3, 'neun'],
          [2, 'sept'],
          [1, 'neun'],
          [0, 'add9', 2],
        ],
        [
          [5, 'neun'],
          [4, 'rein', 6],
          [3, 'neun'],
          [1, 'neun'],
        ],
      ],
      E: [
        [
          [3, 'neun'],
          [4, 'sus4'],
          [0, 'neun'],
          [0, 'add9'],
        ],
        [
          [1, 'neun'],
          [3, 'sept', 4],
          [0, 'add9'],
          [0, 'add9'],
        ],
      ],
    },
    abend: {
      A: [
        [
          [0, 'neun'],
          [3, 'add9'],
          [0, 'add9'],
          [6, 'add9'],
        ],
        [
          [0, 'add9'],
          [5, 'sept'],
          [3, 'add9'],
          [0, 'neun'],
        ],
        [
          [0, 'add9'],
          [2, 'sept'],
          [6, 'add9'],
          [3, 'add9'],
        ],
      ],
      B: [
        [
          [5, 'sept'],
          [6, 'add9'],
          [0, 'neun'],
          [3, 'add9'],
        ],
        [
          [3, 'add9'],
          [4, 'sept'],
          [2, 'sept'],
          [6, 'add9'],
        ],
      ],
      E: [
        [
          [3, 'add9'],
          [6, 'add9'],
          [0, 'add9'],
          [0, 'leer'],
        ],
      ],
    },
  };
  // the motif's rhythms over two bars, in beats: [when, how long]
  const RHYTHMEN = {
    gitarre: [
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 2],
        [5, 1],
        [6, 2],
      ],
      [
        [1, 1],
        [2, 1],
        [3, 1.5],
        [4.5, 0.5],
        [5, 3],
      ],
      [
        [0, 2],
        [2.5, 0.5],
        [3, 1],
        [4, 3],
      ],
      [
        [0.5, 0.5],
        [1, 1],
        [2, 2],
        [4, 1],
        [5.5, 0.5],
        [6, 2],
      ],
      [
        [0, 1],
        [1, 1],
        [2, 1.5],
        [3.5, 2.5],
      ],
    ],
    klavier: [
      [
        [0, 3],
        [3, 1],
        [4, 4],
      ],
      [
        [1, 1],
        [2, 2],
        [5, 1],
        [6, 2],
      ],
      [
        [0, 2],
        [2, 2],
        [4, 1.5],
        [5.5, 2.5],
      ],
      [
        [2, 1],
        [3, 1],
        [4, 4],
      ],
      [
        [0, 1.5],
        [1.5, 0.5],
        [2, 3],
        [6, 2],
      ],
    ],
    abend: [
      [
        [0, 4],
        [5, 3],
      ],
      [
        [2, 3],
        [6, 2],
      ],
      [
        [1, 3],
        [4, 4],
      ],
    ],
  };
  const TONARTEN = {
    gitarre: [
      [43, 'dur'],
      [38, 'dur'],
      [40, 'dur'],
      [45, 'dur'],
      [48, 'dur'],
      [45, 'lydisch'],
    ],
    klavier: [
      [41, 'dur'],
      [46, 'dur'],
      [39, 'dur'],
      [38, 'dur'],
      [43, 'lydisch'],
      [48, 'dur'],
    ],
    abend: [
      [38, 'dorisch'],
      [45, 'moll'],
      [40, 'moll'],
      [43, 'dorisch'],
      [36, 'dorisch'],
    ],
  };
  const TEMPO = { gitarre: [66, 78], klavier: [52, 61], abend: [44, 50] };

  // openings everybody knows, as steps in semitones: a voice that walks through a scale by chance finds one of them now and then – then the
  // piece is composed anew (only our own tunes are played here)
  const BEKANNT = {
    'Für Elise': [-1, 1, -1, 1, -5, 3, -2, -3],
    'Freude, schöner Götterfunken': [0, 1, 2, 0, -2, -1, -2],
    'Alle meine Entchen': [2, 2, 1, 2, 0],
    'Bruder Jakob': [2, 2, -4, 0, 2, 2, -4],
    'Hänschen klein': [-3, 0, 1, -3, 0],
    'Stille Nacht': [2, -2, -3, 3, 2, -2, -3],
    'Morgen kommt der Weihnachtsmann': [0, 7, 0, 2, 0, -2],
    'Zum Geburtstag viel Glück': [0, 2, -2, 5, -1],
    Greensleeves: [3, 2, 2, 1, -1, -2, -3],
    'Der Mond ist aufgegangen': [2, -2, 5, -1, -2, -2],
    'Guten Abend, gut’ Nacht': [0, 3, -3, 0, 3],
    'Kanon in D': [-2, -2, -1, -2, -2, 2, 2],
    'Spanische Romanze': [0, 0, 0, -2, -2, 0, -1, -2],
    'Gymnopédie Nr. 1': [3, -2, -1, -5, -2, 2, 1, -5],
  };
  // the voice one hears on top
  const oben = L => L.filter(e => !Array.isArray(e.m) && e.i !== 'bass' && e.m >= 66 && e.v > 0.4).map(e => e.m);
  function klingtWie(M) {
    const D = M.slice(1).map((m, i) => m - M[i]);
    for (const [name, F] of Object.entries(BEKANNT))
      for (let i = 0; i + F.length <= D.length; i++) if (F.every((v, k) => D[i + k] === v)) return name;
    return null;
  }
  function stueck(id, seed = 1) {
    let S = setzen(id, seed, seed * 7919);
    for (let n = 1; n < 12 && klingtWie(oben(S.L)); n++) S = setzen(id, seed, seed * 7919 + n * 104729);
    return S;
  }
  function setzen(id, seed, wurf) {
    const R = zufall(wurf + id.length * 101),
      wahl = L => L[floor(R() * L.length) % L.length],
      [grund, modus] = TONARTEN[id][((seed % TONARTEN[id].length) + TONARTEN[id].length) % TONARTEN[id].length],
      S = LEITER[modus],
      bpm = TEMPO[id][0] + R() * (TEMPO[id][1] - TEMPO[id][0]),
      // degree (any whole number) → semitones over the key's note
      st = g => S[((g % 7) + 7) % 7] + 12 * floor(g / 7),
      L = [];
    // ---- the form: beginning, A, A', B, A'', end ----
    const Ph = PHRASEN[id],
      a1 = wahl(Ph.A),
      a2 = wahl(Ph.A.filter(p => p !== a1)),
      b1 = wahl(Ph.B),
      b2 = wahl(Ph.B.filter(p => p !== b1).concat(Ph.A.filter(p => p !== a1 && p !== a2))),
      e1 = wahl(Ph.E),
      FORM =
        id === 'abend'
          ? [
              ['a', a1, 0],
              ['a', a2, 0.55],
              ['b', b1, 0.8],
              ['a', a1, 0.65],
              ['e', e1, 0.35],
            ]
          : [
              ['v', a1.slice(0, 2), 0],
              ['a', a1, 0.8],
              ['a', a2, 1],
              ['b', b1, 0.75],
              ['a', a1, 1],
              ['v', b2.slice(0, 2), 0],
              ['b', b2, 0.9],
              ['b', b1, 0.6],
              ['a', a1, 1],
              ['e', e1, 0.8],
            ];
    // ---- the time: a little to and fro, slower at the end of each phrase, much slower at the very end ----
    const takte = FORM.reduce((s, f) => s + f[1].length, 0) * (id === 'abend' ? 2 : 1),
      schlag = 60 / bpm,
      Z = [0]; // the seconds at which each beat falls
    for (let b = 0; b < takte * 4 + 8; b++) {
      const takt = b / 4,
        imSatz = (takt % 4) / 4,
        ende = max(0, 1 - (takte - takt) / 2.2);
      Z.push(
        Z[b] + schlag * (1 + 0.022 * sin(imSatz * TAU) + (imSatz > 0.8 ? (imSatz - 0.8) * 0.3 : 0) + ende * ende * 0.34)
      );
    }
    const sek = b => {
      const i = clamp(floor(b), 0, Z.length - 2);
      return Z[i] + (Z[i + 1] - Z[i]) * (b - i);
    };
    const setz = (b, i, m, v, d, p = 0, dt = 0) =>
      L.push({ t: max(0, sek(b) + dt + (R() - 0.5) * 0.014), i, m, v: clamp(v * (0.93 + R() * 0.14), 0.08, 1), d, p });
    // ---- the motifs: a rhythm and steps of the scale from note to note ----
    const motiv = () => {
      const r = wahl(RHYTHMEN[id]);
      let hoch = R() < 0.5 ? 1 : -1;
      return r.map(([b, l], i) => {
        const s = i === 0 ? 0 : (R() < 0.72 ? 1 : 2) * hoch;
        if (R() < 0.45) hoch = -hoch;
        return { b, l, s };
      });
    };
    const mA = motiv(),
      mB = motiv();
    const MEL = { gitarre: [64, 80], klavier: [67, 84], abend: [69, 86] }[id];
    let letzt = floor((MEL[0] + MEL[1]) / 2) - 1, // (a whole note: from between two one would never find into the scale)
      stimmen = id === 'klavier' ? [55, 59, 64] : [55, 59, 62],
      bassAlt = grund;
    const pcs = (g, f) => FARBE[f].map(s => (((st(g + s) + grund) % 12) + 12) % 12),
      // the note of a chord nearest to m, within lo … hi
      naechster = (pc, m, lo, hi) => {
        let best = null;
        for (let n = lo; n <= hi; n++)
          if (pc.includes(n % 12) && (best === null || abs(n - m) < abs(best - m))) best = n;
        // (none between lo and hi: a little further out – never a note that does not belong)
        return best ?? naechster(pc, m, lo - 6, hi + 6);
      },
      imTon = m => S.includes((((m - grund) % 12) + 12) % 12);
    let takt = 0;
    const vier = id === 'abend' ? 8 : 4; // beats a chord lasts
    FORM.forEach(([teil, ph, melK], fi) => {
      // how loud this part is: a slow arch over the piece
      const bogen = 0.82 + 0.2 * sin((PI * (fi + 0.5)) / FORM.length);
      const muster = floor(R() * 4);
      ph.forEach(([g, f, bg], ci) => {
        const b0 = takt * vier,
          pc = pcs(g, f),
          schluss = teil === 'e' && ci >= ph.length - 1;
        // ---- the bass: the root (or the note asked for), near the one before ----
        let bm = grund + st(bg ?? g);
        const [lo, hi] = { gitarre: [40, 52], klavier: [34, 48], abend: [36, 50] }[id];
        while (bm < lo) bm += 12;
        while (bm > hi) bm -= 12;
        if (bm + 12 <= hi && abs(bm + 12 - bassAlt) < abs(bm - bassAlt)) bm += 12;
        bassAlt = bm;
        // ---- the voices between: each moves to the nearest note of the new chord ----
        const nimm = [],
          frei = pc.slice();
        for (const s of stimmen) {
          const m = naechster(frei.length ? frei : pc, s, id === 'klavier' ? 52 : 54, id === 'klavier' ? 67 : 66);
          nimm.push(m);
          const i = frei.indexOf(m % 12);
          if (i >= 0) frei.splice(i, 1);
        }
        nimm.sort((a, b) => a - b);
        // two on the same note: one a chord note higher
        for (let i = 1; i < nimm.length; i++)
          if (nimm[i] <= nimm[i - 1]) nimm[i] = naechster(pc, nimm[i - 1] + 3, nimm[i - 1] + 1, 71);
        stimmen = nimm.slice();
        // ---- the melody over it ----
        const mel = [];
        const zwei = id === 'abend' ? [0] : [ci % 2];
        const mo = teil === 'b' ? mB : mA;
        if (teil !== 'v' && melK > 0 && !schluss)
          for (const h of zwei)
            for (const [i, n] of mo.entries()) {
              const halb = id === 'abend' ? 8 : 4;
              if (n.b < h * halb || n.b >= (h + 1) * halb) continue;
              const b = n.b - h * halb;
              // now and then a note is left out – a breath
              if (R() > 0.55 + 0.45 * melK || (i > 0 && R() < 0.1)) continue;
              let z = letzt;
              // step by step through the scale
              for (let q = 0; q < abs(n.s); q++) {
                z += n.s > 0 ? 1 : -1;
                for (let k = 0; k < 12 && !imTon(z); k++) z += n.s > 0 ? 1 : -1;
              }
              // what falls on a strong beat or lasts belongs to the chord
              if (b % 2 === 0 || n.l >= 2) z = naechster(pc, z, MEL[0], MEL[1]);
              // the line hangs loosely on a middle that rises and falls with the piece
              const mitte = (MEL[0] + MEL[1]) / 2 + 3 * sin((PI * (fi + ci / 4)) / FORM.length);
              if (z > mitte + 7) z = naechster(pc, z - 5, MEL[0], MEL[1]);
              if (z < mitte - 8) z = naechster(pc, z + 5, MEL[0], MEL[1]);
              letzt = z;
              mel.push({ b, l: n.l, m: z });
            }
        const amMel = (b, m) => mel.some(q => abs(q.b - b) < 0.3 && abs(q.m - m) < 3);
        // ---- how each mood plays it ----
        if (id === 'gitarre') {
          const [t1, t2, t3] = nimm,
            fuenf = naechster(imTon(bm + 7) ? [(bm + 7) % 12, pc[1]] : [pc[1]], bm + 5, bm + 3, 54),
            M = [
              [
                [0, 'B'],
                [0.5, t2],
                [1, t3],
                [1.5, t2],
                [2, 'b'],
                [2.5, t2],
                [3, t3],
                [3.5, t1],
              ],
              [
                [0, 'B'],
                [0.5, t1],
                [1, t2],
                [1.5, t3],
                [2, 'b'],
                [2.5, t3],
                [3, t2],
                [3.5, t1],
              ],
              [
                [0, 'B'],
                [1, t2],
                [1.5, t3],
                [2, 'b'],
                [2.5, t1],
                [3, t2],
              ],
              [
                [0, 'B'],
                [0.5, t2],
                [1, t1],
                [1.5, t3],
                [2, t2],
                [2.5, 'b'],
                [3, t3],
                [3.5, t2],
              ],
            ][(muster + (ci === 3 ? 1 : 0)) % 4];
          if (schluss) {
            // the last chord: all strings, slowly from the lowest to the highest
            [bm, fuenf, t1, t2, t3, naechster(pc, 71, 67, 76)].forEach((m, i) =>
              setz(b0, i ? 'saite' : 'bass', m, 0.62 - i * 0.035, i ? 5 : 6, (i - 2.5) * 0.06, i * 0.085)
            );
          } else
            for (const [b, w] of M) {
              if (w === 'B') setz(b0 + b, 'bass', bm, 0.66 * bogen, 4.5, -0.12);
              else if (w === 'b') setz(b0 + b, 'bass', fuenf, 0.5 * bogen, 3.6, -0.1);
              else if (!amMel(b, w))
                setz(b0 + b, 'saite', w, (0.36 + (b % 1 ? 0 : 0.07)) * bogen, 3, 0.04 + (w - 60) * 0.012);
            }
          for (const q of mel)
            setz(b0 + q.b, 'saite', q.m, (0.66 + (q.b % 2 ? 0 : 0.08)) * bogen, q.l >= 2 ? 4 : 3, 0.12);
        } else if (id === 'klavier') {
          const zehn = naechster([pc[1]], bm + 15, bm + 9, bm + 20),
            fuenf = naechster([pc[2]], bm + 7, bm + 4, bm + 12);
          if (schluss) {
            [bm, fuenf, ...nimm, naechster(pc, 76, 72, 84)].forEach((m, i) =>
              setz(b0, 'klavier', m, 0.5 - i * 0.03, 7, (m - 60) * 0.01, i * 0.11)
            );
          } else {
            setz(b0, 'klavier', bm, 0.52 * bogen, 6, -0.2);
            setz(b0 + 1, 'klavier', fuenf, 0.36 * bogen, 5, -0.14);
            setz(b0 + 2, 'klavier', zehn, 0.4 * bogen, 5, -0.08);
            if (muster % 2 || ci % 2) setz(b0 + 3, 'klavier', nimm[1], 0.32 * bogen, 4, -0.03);
            if (muster > 1 && !mel.length)
              nimm.forEach((m, i) => setz(b0 + 1.5, 'klavier', m + (m < 60 ? 12 : 0), 0.26 * bogen, 4, 0.05, i * 0.03));
          }
          for (const q of mel) {
            setz(b0 + q.b, 'klavier', q.m, (0.6 + (q.l >= 2 ? 0.06 : 0)) * bogen, q.l >= 2 ? 6 : 4, 0.14);
            // now and then the sixth or third under it
            if (q.l >= 2 && R() < 0.38) {
              const u = naechster(pc, q.m - 7, q.m - 9, q.m - 3);
              if (u !== q.m) setz(b0 + q.b, 'klavier', u, 0.34 * bogen, 4, 0.08, 0.02);
            }
          }
          if (ci === 0) setz(b0, 'flaeche', [bm + 12, nimm[0], nimm[2]], 0.42, 4 * vier * schlag * 1.12, 0);
        } else {
          // the evening: the chord as a pad, longer than it lasts – the next one comes through it
          const lang = vier * sek(1) * 1.55;
          setz(
            b0,
            'flaeche',
            [bm + (bm < 41 ? 12 : 0), ...nimm],
            0.72 * bogen,
            round(lang * 2) / 2,
            0,
            fi || ci ? -vier * schlag * 0.18 : 0
          );
          setz(b0, 'bass', bm, (schluss ? 0.42 : 0.5) * bogen, 6, -0.08, 0.3);
          if (!schluss) {
            const w = [
              [2, nimm[1]],
              [3, nimm[2]],
              [4, nimm[0] + 12],
              [6, nimm[2]],
            ];
            for (const [b, m] of w)
              if (R() < 0.62 && !amMel(b, m)) setz(b0 + b, 'saite', m, 0.3 * bogen, 4.5, (m - 62) * 0.03);
          }
          for (const q of mel) setz(b0 + q.b, R() < 0.6 ? 'glas' : 'saite', q.m, 0.52 * bogen, 5, (R() - 0.5) * 0.5);
        }
        takt++;
      });
    });
    L.sort((a, b) => a.t - b.t);
    const dauer = L.reduce((s, e) => max(s, e.t + (e.i === 'flaeche' ? e.d : min(e.d, 5))), 0);
    return { id, seed, bpm: round(bpm * 10) / 10, tonart: [grund, modus], dauer, L };
  }
  // how long it is still between two pieces (s)
  const pause = (id, seed) => (id === 'abend' ? 5 : 7) + zufall(seed * 31 + 3)() * 8;
  // ================================================ the whole, mixed ================================================
  function fft(re, im, um) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        [re[i], re[j]] = [re[j], re[i]];
        [im[i], im[j]] = [im[j], im[i]];
      }
    }
    for (let l = 2; l <= n; l <<= 1) {
      const a = ((um ? 1 : -1) * TAU) / l,
        cr = cos(a),
        ci = sin(a),
        h = l >> 1;
      for (let i = 0; i < n; i += l) {
        let wr = 1,
          wi = 0;
        for (let k = 0; k < h; k++) {
          const p = i + k,
            q = p + h,
            xr = re[q] * wr - im[q] * wi,
            xi = re[q] * wi + im[q] * wr;
          re[q] = re[p] - xr;
          im[q] = im[p] - xi;
          re[p] += xr;
          im[p] += xi;
          const t = wr * cr - wi * ci;
          wi = wr * ci + wi * cr;
          wr = t;
        }
      }
    }
    if (um)
      for (let i = 0; i < n; i++) {
        re[i] /= n;
        im[i] /= n;
      }
  }
  function falte(x, h) {
    const B = 1 << ceil(log(h.length * 2) / log(2)),
      s = B - h.length + 1,
      hr = new Float64Array(B),
      hi = new Float64Array(B),
      out = new Float32Array(x.length + h.length);
    hr.set(h);
    fft(hr, hi, false);
    for (let o = 0; o < x.length; o += s) {
      const re = new Float64Array(B),
        im = new Float64Array(B);
      re.set(x.subarray(o, min(x.length, o + s)));
      fft(re, im, false);
      for (let i = 0; i < B; i++) {
        const a = re[i] * hr[i] - im[i] * hi[i];
        im[i] = re[i] * hi[i] + im[i] * hr[i];
        re[i] = a;
      }
      fft(re, im, true);
      for (let i = 0; i < B && o + i < out.length; i++) out[o + i] += re[i];
    }
    return out;
  }
  const seiten = p => [cos(((p + 1) * PI) / 4), sin(((p + 1) * PI) / 4)].map(v => v * Math.SQRT2 * 0.94);
  // o.bis: only the first seconds
  function rechne(id, seed, o = {}) {
    const S = stueck(id, seed),
      T = min(o.bis ?? 1e9, S.dauer + 2.5),
      n = ceil(T * SR),
      tr = [new Float32Array(n), new Float32Array(n)],
      na = [new Float32Array(n), new Float32Array(n)];
    for (const e of S.L) {
      if (e.t >= T) continue;
      const M = MISCH[e.i],
        x = ton(e.i, e.m, e.v, e.d),
        i0 = floor(e.t * SR),
        g = PEGEL[id] * M.g;
      if (e.i === 'flaeche') {
        // (the page's sound engine draws a straight line between the samples of the low rate as well)
        const k = SRF / SR;
        for (let c = 0; c < 2; c++)
          for (let i = 0; i < x[c].length / k - 2 && i0 + i < n; i++) {
            const u = i * k,
              j = floor(u),
              y = (x[c][j] + (x[c][j + 1] - x[c][j]) * (u - j)) * g;
            tr[c][i0 + i] += y * M.trocken;
            na[c][i0 + i] += y * M.nass;
          }
        continue;
      }
      const s = seiten(e.p);
      for (let c = 0; c < 2; c++)
        for (let i = 0; i < x.length && i0 + i < n; i++) {
          const y = x[i] * g * s[c];
          tr[c][i0 + i] += y * M.trocken;
          na[c][i0 + i] += y * M.nass;
        }
    }
    const H = raum(id, SR),
      out = [0, 1].map(c => {
        const y = falte(na[c], H[c]).subarray(0, n);
        for (let i = 0; i < n; i++) y[i] += tr[c][i];
        return y;
      });
    return { l: out[0], r: out[1], sr: SR, stueck: S };
  }
  return {
    SR,
    SRF,
    STIMMUNGEN,
    MISCH,
    PEGEL,
    RAUM,
    hz,
    stueck,
    oben,
    klingtWie,
    BEKANNT,
    pause,
    ton,
    werk,
    raum,
    seiten,
    rechne,
    zufall,
    FARBE,
    LEITER,
  };
})();
if (typeof window !== 'undefined') window.GGMUSIKREIN = GGMUSIKREIN;
