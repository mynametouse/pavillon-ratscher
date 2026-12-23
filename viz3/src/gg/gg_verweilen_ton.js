// ===================== natur-verweilen: the small sounds of resting, computed (GGVTON, pure) =====================
// The hammock's ropes creaking in their hooks when it turns, linen rustling when one lies down, a page taken, turned and laid down, a match. No
// recordings: each sound is worked out once as numbers (a few milliseconds) and then only played – at its place, through the game's effects volume.
//   GGVTON.SR                 32 000 samples a second
//   GGVTON.rechne(art, nr)    → Float32Array; art: 'knarz' | 'tuch' | 'blatt' | 'zuklapp' | 'streichholz' | 'stups'; nr: another one of its kind
//   GGVTON.VIELE              how many different ones of each kind are kept
export const GGVTON = (() => {
  const SR = 32000,
    { sin, cos, PI, exp, pow, min, max, abs, floor } = Math,
    TAU = 2 * PI;
  function zufall(seed) {
    let a = (Math.imul(seed + 11, 2654435761) ^ 0x51f15e) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const leer = s => new Float32Array(Math.ceil(s * SR));
  // a struck mode of something small, added at t0
  function mode(o, t0, f, a, d) {
    const i0 = floor(t0 * SR),
      n = min(o.length - i0, floor(d * 5 * SR)),
      c = 2 * cos((TAU * f) / SR) * exp(-1 / (d * SR)),
      r2 = exp(-2 / (d * SR));
    let y1 = 0,
      y2 = 0,
      x = a * sin((TAU * f) / SR);
    for (let i = 0; i < n; i++) {
      const y = x + c * y1 - r2 * y2;
      x = 0;
      o[i0 + i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  // noise through a band that may move: f(k), q, level g(k); k 0…1 over the length
  function rauschen(o, t0, len, f, q, g, R) {
    const i0 = floor(t0 * SR),
      n = min(o.length - i0, floor(len * SR));
    let lo = 0,
      ba = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n,
        w = 2 * sin((PI * min(f(k), SR * 0.16)) / SR),
        x = R() * 2 - 1,
        hi = x - lo - ba / q;
      ba += w * hi;
      lo += w * ba;
      o[i0 + i] += ba * g(k);
    }
  }
  function fertig(o, spitze) {
    let m = 1e-9,
      dc = 0;
    // no offset, no click at either end
    for (let i = 0; i < o.length; i++) {
      dc += (o[i] - dc) * 0.004;
      o[i] -= dc;
      m = max(m, abs(o[i]));
    }
    const a = floor(SR * 0.002),
      b = floor(SR * 0.012);
    for (let i = 0; i < o.length; i++) {
      let g = spitze / m;
      if (i < a) g *= i / a;
      if (i > o.length - b) g *= (o.length - 1 - i) / b;
      o[i] *= g;
    }
    return o;
  }
  const ART = {
    // rope on steel, wood that gives: it sticks and slips – a row of small knocks, quicker while the rope moves fastest, each making the arc ring
    knarz(R) {
      const len = 0.42 + R() * 0.4,
        o = leer(len + 0.2),
        f0 = 27 + R() * 16,
        f1 = f0 * (1.5 + R() * 0.7),
        holz = [230 + R() * 40, 415 + R() * 60, 690 + R() * 90, 1130 + R() * 160, 1780 + R() * 240];
      let t = 0.01;
      while (t < len) {
        const k = t / len,
          h = pow(sin(PI * k), 1.3),
          v = h * (0.55 + R() * 0.45);
        holz.forEach((f, i) =>
          mode(o, t, f * (1 + 0.05 * k), (v * [0.5, 1, 0.8, 0.4, 0.16][i]) / (1 + i * 0.2), 0.02 - i * 0.0028)
        );
        t += (1 / (f0 + (f1 - f0) * sin(PI * k))) * (0.82 + R() * 0.36);
      }
      return fertig(o, 0.5);
    },
    // cloth pulled tight and settling
    tuch(R) {
      const o = leer(1.15);
      for (let i = 0; i < 7; i++) {
        const t = i * 0.12 + R() * 0.07,
          l = 0.16 + R() * 0.2,
          f = 700 + R() * 1500,
          v = (1 - i / 9) * (0.4 + R() * 0.6);
        rauschen(
          o,
          t,
          l,
          k => f * (1.25 - 0.5 * k),
          0.8,
          k => v * pow(sin(PI * pow(k, 0.6)), 2),
          R
        );
      }
      rauschen(
        o,
        0.02,
        0.8,
        () => 260,
        0.7,
        k => 0.9 * sin(PI * k),
        R
      );
      return fertig(o, 0.4);
    },
    // a page: the finger slides under its corner, it swings over through the air, it lies down and settles
    blatt(R) {
      const o = leer(0.95),
        s = 0.9 + R() * 0.25;
      rauschen(
        o,
        0.0,
        0.13,
        k => 3600 + 1800 * k,
        1.1,
        k => 0.34 * pow(sin(PI * k), 1.5),
        R
      );
      rauschen(
        o,
        0.1,
        0.46 * s,
        k => 1500 + 3200 * sin(PI * min(1, k * 1.2)),
        0.75,
        k => 0.62 * pow(sin(PI * pow(k, 0.8)), 1.6) * (0.72 + 0.28 * sin(k * 41 + R())),
        R
      );
      // the paper's own small cracks while it bends
      for (let i = 0; i < 26; i++) {
        const t = 0.09 + R() * 0.5 * s;
        rauschen(
          o,
          t,
          0.004 + R() * 0.009,
          () => 2600 + R() * 4200,
          1.6,
          k => (0.25 + R() * 0.7) * (1 - k),
          R
        );
      }
      const e = 0.1 + 0.45 * s;
      rauschen(
        o,
        e,
        0.07,
        () => 520,
        0.8,
        k => 1.5 * exp(-k * 5) * min(1, k * 30),
        R
      );
      rauschen(
        o,
        e + 0.012,
        0.2,
        k => 3400 - 1900 * k,
        0.8,
        k => 0.4 * exp(-k * 4) * min(1, k * 12),
        R
      );
      return fertig(o, 0.42);
    },
    // the book closed: air, then two halves of paper and the boards
    zuklapp(R) {
      const o = leer(0.6);
      rauschen(
        o,
        0,
        0.2,
        k => 900 + 1500 * k,
        0.7,
        k => 0.35 * k * k,
        R
      );
      for (const [f, a, d] of [
        [92, 1, 0.045],
        [168, 0.7, 0.035],
        [310, 0.35, 0.022],
      ])
        mode(o, 0.2, f, a * 9, d);
      rauschen(
        o,
        0.198,
        0.11,
        () => 780,
        0.8,
        k => 1.4 * exp(-k * 6),
        R
      );
      return fertig(o, 0.5);
    },
    // a match: struck, it flares, it burns
    streichholz(R) {
      const o = leer(1.25);
      rauschen(
        o,
        0,
        0.17,
        k => 2600 + 2400 * k,
        0.9,
        k => 0.7 * pow(sin(PI * k), 0.8) * (0.6 + 0.4 * abs(sin(k * 60))),
        R
      );
      rauschen(
        o,
        0.14,
        0.75,
        k => 1500 - 700 * k,
        0.6,
        k => 0.8 * min(1, k * 14) * exp(-k * 3.2),
        R
      );
      for (let i = 0; i < 9; i++)
        rauschen(
          o,
          0.3 + R() * 0.8,
          0.006,
          () => 3000 + R() * 2500,
          1.5,
          k => 0.6 * (1 - k),
          R
        );
      return fertig(o, 0.34);
    },
    // a foot pushing off in the grass
    stups(R) {
      const o = leer(0.4);
      rauschen(
        o,
        0,
        0.16,
        () => 240,
        0.8,
        k => 1.2 * pow(sin(PI * k), 1.2),
        R
      );
      rauschen(
        o,
        0.02,
        0.26,
        k => 2300 + 900 * k,
        0.7,
        k => 0.35 * pow(sin(PI * k), 1.4) * (0.6 + 0.4 * R()),
        R
      );
      return fertig(o, 0.36);
    },
  };
  const VIELE = { knarz: 5, tuch: 2, blatt: 4, zuklapp: 1, streichholz: 2, stups: 2 };
  const MEMO = new Map();
  function rechne(art, nr = 0) {
    if (!ART[art]) return null;
    const n = ((nr % VIELE[art]) + VIELE[art]) % VIELE[art],
      k = art + n;
    if (!MEMO.has(k)) MEMO.set(k, ART[art](zufall(n * 97 + art.length * 13 + 5)));
    return MEMO.get(k);
  }
  return { SR, VIELE, ARTEN: Object.keys(ART), rechne };
})();
if (typeof window !== 'undefined') window.GGVTON = GGVTON;
