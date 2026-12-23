// ===================== natur-klang 2: footsteps as numbers (KLANGSCHRITT, pure) =====================
// Falko, 22.12.2026 (ticked): „Schritte je Belag“. A step is not one sound: the heel comes down, the foot rolls, the ball pushes off – and what lies under it
// answers: gravel grinds, a plank over a hollow booms, a slab is hard, grass brushes, dry leaves crackle, cold snow squeaks, wet soil lets go with a smack.
// Every single step is computed anew (well under a millisecond), so none is ever heard twice.
//   KLANGSCHRITT.schritt(art, R, o)   → Float32Array at SR    o: { lauf 0 … 1 walking … running, nass 0 … 1, kg weight of the walker, stufe: on a stair }
//   KLANGSCHRITT.ARTEN                { art: { name, db: loudness aim } }
import { GGKLANG } from '../gg/gg_schau_klang.js';
export const KLANGSCHRITT = (() => {
  const SR = GGKLANG.SR,
    T = GGKLANG.TON,
    zw = (R, a, b) => a + (b - a) * R(),
    lw = (R, a, b) => a * Math.pow(b / a, R()),
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // grinding: a burst of noise whose strength jumps with every stone that slips – n grains of length d (s) over dur, where dichte(u) says, the odd
  // one much louder than the rest; through one filter (art, f, q) and, if asked, a second that takes the hiss above `hoch`
  function knirsch(
    out,
    R,
    t0,
    dur,
    { n, d = 0.004, dichte = () => 1, art = 'bp', f = 2000, q = 0.6, a = 0.5, hoch = 0, zahn = 3 }
  ) {
    const i0 = Math.round(t0 * SR),
      N = Math.min(out.length - i0, Math.ceil(dur * SR));
    if (N <= 0) return;
    const x = new Float32Array(N),
      k = Math.exp(-1 / (d * SR));
    let mx = 0;
    for (let i = 0; i <= 16; i++) mx = Math.max(mx, dichte(i / 16));
    for (let i = 0; i < n; i++) {
      let u = R();
      for (let v = 0; v < 10 && R() * mx > dichte(u); v++) u = R();
      const g = R();
      x[Math.min(N - 1, Math.floor(u * N))] += 0.12 + Math.pow(g, zahn);
    }
    let e = 0;
    for (let i = 0; i < N; i++) {
      e = e * k + x[i];
      x[i] = (R() * 2 - 1) * e;
    }
    T.filter(x, art, f, q);
    if (hoch) T.filter(x, 'lp', hoch, 0.7);
    for (let i = 0; i < N; i++) out[i0 + i] += x[i] * a;
  }
  // heel, roll, push – as a density over the step: two humps, the second later the slower one walks
  const rolle =
    (b, v = 0.8) =>
    u =>
      Math.exp(-Math.pow(u / 0.12, 2)) + v * Math.exp(-Math.pow((u - b) / 0.16, 2)) + 0.12 * (1 - u);
  const stoss = (R, x, t, kg, a, f = 92) => {
    // the body's weight on the ground
    T.mode(x, t, f * zw(R, 0.92, 1.08) * Math.pow(75 / kg, 0.25), a, 0.075, 0.004, -0.25);
    T.mode(x, t, 2.1 * f * zw(R, 0.94, 1.06), a * 0.35, 0.045, 0.003, -0.15);
  };
  const tropfen = (x, R, t, dur, n, a) => {
    for (let i = 0; i < n; i++)
      T.mode(x, t + Math.pow(R(), 1.4) * dur, lw(R, 900, 3600), a * (0.3 + 0.7 * R()), zw(R, 0.008, 0.03), 0.0015, 0.2);
  };
  const S = {
    kies(R, o, x) {
      const L = o.l;
      stoss(R, x, 0, o.kg, 0.34);
      knirsch(x, R, 0, L, { n: 150, d: 0.0045, dichte: rolle(o.b), f: zw(R, 1500, 2100), q: 0.42, a: 1 });
      knirsch(x, R, 0, L, { n: 80, d: 0.008, dichte: rolle(o.b), f: zw(R, 430, 640), q: 0.55, a: 1.15, hoch: 1500 }); // the bed of it, deeper
      knirsch(x, R, 0.002, L, { n: 210, d: 0.0016, dichte: rolle(o.b, 1), art: 'hp', f: 3600, q: 0.6, a: 0.5 });
      T.koerner(x, R, 0.004, L * 0.95, 42, { dichte: rolle(o.b), f: [1300, 5200], a: 0.24, d: [0.004, 0.012] });
      // one or two stones roll on
      for (let i = 0; i < 2; i++)
        if (R() < 0.6) T.koerner(x, R, L * zw(R, 0.6, 0.95), 0.06, 3, { f: [1800, 4200], a: 0.16, d: [0.005, 0.012] });
      if (o.nass > 0.4) tropfen(x, R, 0.02, L * 0.7, 5, 0.05);
    },
    splitt(R, o, x) {
      stoss(R, x, 0, o.kg, 0.3);
      knirsch(x, R, 0, o.l, { n: 260, d: 0.0022, dichte: rolle(o.b), f: zw(R, 2700, 3500), q: 0.45, a: 1 });
      knirsch(x, R, 0, o.l, { n: 230, d: 0.0011, dichte: rolle(o.b, 1), art: 'hp', f: 5200, q: 0.6, a: 0.42 });
    },
    // planks over a hollow: the board swings, the air under it answers
    steg(R, o, x) {
      const f = lw(R, 92, 128) * (o.stufe ? 1.3 : 1),
        z = o.l * o.b;
      for (const [t, v] of [
        [0, 1],
        [z, 0.55],
      ]) {
        const g = f * zw(R, 0.95, 1.06);
        T.mode(x, t, g, 0.9 * v, 0.24, 0.0022);
        T.mode(x, t, g * 1.94, 0.62 * v, 0.17, 0.0012);
        T.mode(x, t, g * 3.3, 0.6 * v, 0.09, 0.0008);
        T.mode(x, t, g * 5.1, 0.85 * v, 0.055, 0.0006);
        T.mode(x, t, g * 7.6, 0.4 * v, 0.045, 0.0005);
        T.koerper(x, R, t, g * 6, 3400, 12, 0.62 * v, 0.04, 0.014, 0.35, 0.0005);
        // the sole itself, dry on the wood
        T.rauschen(x, R, t, 0.03, { f: 1400, q: 0.4, a: 1.5 * v, env: u => Math.exp(-6 * u) });
        T.rauschen(x, R, t, 0.012, { art: 'hp', f: 2600, q: 0.6, a: 0.8 * v, env: u => Math.exp(-5 * u) });
      }
      // sand between sole and board
      knirsch(x, R, z * 0.4, z, { n: 16, d: 0.001, art: 'hp', f: 3200, q: 0.7, a: 0.07 });
      if (R() < 0.13) {
        // a screw lets a board creak
        const c = lw(R, 320, 620),
          t = zw(R, 0.03, 0.09);
        for (let i = 0; i < 9; i++)
          T.mode(
            x,
            t + i * zw(R, 0.011, 0.017),
            c * (1 + 0.02 * i),
            0.09 * Math.sin((Math.PI * (i + 1)) / 10),
            0.03,
            0.001
          );
      }
      if (o.nass > 0.4) T.rauschen(x, R, 0.004, 0.05, { f: 2600, q: 0.8, a: 0.12, env: u => Math.exp(-4 * u) });
    },
    // stone, concrete, tarmac: short and hard, a little grit
    platten(R, o, x) {
      const z = o.l * o.b;
      stoss(R, x, 0, o.kg, 0.4, 118);
      T.rauschen(x, R, 0, 0.009, { art: 'hp', f: 1500, q: 0.7, a: 0.7, env: u => Math.exp(-5 * u) });
      T.koerper(x, R, 0, 620, 3300, 9, 0.34, 0.028, 0.011, 0.35, 0.0004);
      T.rauschen(x, R, z, 0.04, {
        f: zw(R, 900, 1300),
        q: 0.6,
        a: 0.34,
        env: u => Math.min(1, u / 0.12) * Math.exp(-4 * u),
      });
      T.koerper(x, R, z, 520, 2100, 6, 0.13, 0.024, 0.01, 0.4, 0.001);
      knirsch(x, R, 0.006, o.l, { n: 26, d: 0.0011, dichte: rolle(o.b), art: 'hp', f: 3400, q: 0.7, a: 0.16 });
      if (o.nass > 0.35) {
        T.rauschen(x, R, 0.002, 0.07, {
          f: u => 3000 - 1200 * u,
          q: 0.7,
          a: 0.4 * o.nass,
          env: u => Math.exp(-4 * u),
          unr: [70, 0.6],
        });
        tropfen(x, R, 0.03, o.l, 7, 0.07 * o.nass);
      }
    },
    gras(R, o, x) {
      stoss(R, x, 0, o.kg, 0.24, 78);
      const H = rolle(o.b);
      T.rauschen(x, R, 0, o.l, { f: 420, q: 0.6, a: 0.4, env: H, unr: [40, 0.6], hoch: 1500 });
      T.rauschen(x, R, 0, o.l * 1.05, {
        f: u => 2100 + 900 * u,
        q: 0.45,
        a: 0.5,
        env: u => 0.85 * H(u) * Math.min(1, u / 0.05) * Math.min(1, (1 - u) * 5),
        unr: [46, 0.75],
        hoch: 6500,
      });
      knirsch(x, R, 0.004, o.l * 1.1, { n: 90, d: 0.0018, dichte: H, f: 3900, q: 0.5, a: 0.38, zahn: 4 });
      if (o.nass > 0.3) {
        T.rauschen(x, R, 0.01, o.l, { f: 1300, q: 0.6, a: 0.3 * o.nass, env: H, unr: [60, 0.7] });
        tropfen(x, R, 0.02, o.l, 6, 0.05 * o.nass);
      }
    },
    // knee-high: the legs brush through it
    wiese(R, o, x) {
      S.gras(R, o, x);
      T.rauschen(x, R, 0.02, Math.min(0.42, o.l * 1.6), {
        f: u => 2600 + 1500 * Math.sin(Math.PI * u),
        q: 0.5,
        a: 0.55,
        env: u => Math.sin(Math.PI * Math.pow(u, 0.7)),
        unr: [38, 0.7],
        hoch: 8000,
      });
    },
    laub(R, o, x) {
      stoss(R, x, 0, o.kg, 0.22, 80);
      const H = rolle(o.b, 1);
      knirsch(x, R, 0, o.l * 1.2, { n: 120, d: 0.0042, dichte: H, f: zw(R, 2300, 3100), q: 0.5, a: 1, zahn: 5 });
      knirsch(x, R, 0, o.l * 1.2, {
        n: 60,
        d: 0.007,
        dichte: H,
        f: zw(R, 480, 800),
        q: 0.5,
        a: 0.75,
        hoch: 1800,
        zahn: 5,
      });
      knirsch(x, R, 0, o.l * 1.25, { n: 170, d: 0.0014, dichte: H, art: 'hp', f: 4200, q: 0.6, a: 0.7, zahn: 5 });
      // the foot pushes them along
      T.rauschen(x, R, 0.03, o.l, {
        f: u => 1900 + 1300 * u,
        q: 0.5,
        a: 0.24,
        env: u => Math.sin(Math.PI * u),
        unr: [55, 0.85],
      });
      if (R() < 0.16) zweig(x, R, zw(R, 0.02, 0.12));
    },
    schnee(R, o, x) {
      stoss(R, x, 0, o.kg, 0.2, 74);
      // crystals break against each other: a dry creak that rises while the weight comes on
      // (its middle lies between 500 Hz and 1.4 kHz, viz3/extra/natur-klang/QUELLE.md)
      const f = lw(R, 640, 980),
        am = zw(R, 130, 210);
      for (const [t, v, k] of [
        [0, 1, 1],
        [o.l * o.b, 0.8, 1.16],
      ]) {
        const d = o.l * 0.62;
        T.rauschen(x, R, t, d, {
          f: u => f * k * (0.86 + 0.5 * u),
          q: 1.5,
          a: 1.2 * v,
          env: u =>
            Math.min(1, u / 0.12) *
            Math.pow(1 - u, 0.8) *
            (0.35 + 0.65 * Math.pow(Math.abs(Math.sin(Math.PI * am * u * d)), 2)),
          unr: [120, 0.7],
        });
        knirsch(x, R, t, d, { n: 90, d: 0.005, dichte: u => 1 - 0.7 * u, f: 560 * k, q: 0.6, a: 0.7, hoch: 1700 });
        knirsch(x, R, t, d, { n: 130, d: 0.002, dichte: u => 1 - 0.7 * u, f: 2300 * k, q: 0.5, a: 0.3, hoch: 8000 });
      }
    },
    // soaked soil: it gives way, and lets go again
    matsch(R, o, x) {
      stoss(R, x, 0, o.kg, 0.4, 70);
      T.rauschen(x, R, 0, 0.13, {
        f: u => 900 - 420 * u,
        q: 0.7,
        a: 0.7,
        env: u => Math.min(1, u / 0.1) * Math.exp(-3.4 * u),
        unr: [48, 0.8],
        hoch: 3200,
      });
      T.blasen(x, R, 0.01, 0.16, 12, { f: [240, 1300], a: 0.2, d: [0.018, 0.06] });
      const t = o.l * 0.8;
      // the smack
      T.mode(x, t, zw(R, 260, 340), 0.3, 0.075, 0.012, 1.1);
      T.mode(x, t + 0.012, zw(R, 520, 700), 0.2, 0.05, 0.008, 0.9);
      T.rauschen(x, R, t, 0.09, {
        f: u => 700 + 1900 * u,
        q: 1.1,
        a: 0.5,
        env: u => Math.pow(u, 0.6) * Math.pow(1 - u, 1.4) * 2.2,
        unr: [80, 0.7],
      });
      T.blasen(x, R, t + 0.03, 0.09, 6, { f: [420, 1900], a: 0.13, d: [0.012, 0.04] });
    },
    erde(R, o, x) {
      stoss(R, x, 0, o.kg, 0.5, 82);
      const H = rolle(o.b);
      T.rauschen(x, R, 0, o.l * 0.8, { f: 620, q: 0.5, a: 0.5, env: H, unr: [50, 0.6], hoch: 2600 });
      knirsch(x, R, 0.003, o.l, { n: 44, d: 0.0024, dichte: H, f: 1900, q: 0.5, a: 0.36 });
    },
    mulch(R, o, x) {
      stoss(R, x, 0, o.kg, 0.36, 74);
      const H = rolle(o.b);
      knirsch(x, R, 0, o.l * 1.05, {
        n: 70,
        d: 0.006,
        dichte: H,
        f: zw(R, 850, 1200),
        q: 0.6,
        a: 0.8,
        hoch: 3800,
        zahn: 4,
      });
      T.koerner(x, R, 0.004, o.l, 26, { dichte: H, f: [480, 1900], a: 0.16, d: [0.008, 0.022] });
      if (R() < 0.12) zweig(x, R, zw(R, 0.02, 0.1));
    },
    nadeln(R, o, x) {
      stoss(R, x, 0, o.kg, 0.4, 66);
      const H = rolle(o.b);
      T.rauschen(x, R, 0, o.l, { f: 1500, q: 0.5, a: 0.36, env: H, unr: [44, 0.7], hoch: 4200 });
      knirsch(x, R, 0.004, o.l, { n: 34, d: 0.0018, dichte: H, f: 2800, q: 0.6, a: 0.3, zahn: 5 });
      if (R() < 0.2) zweig(x, R, zw(R, 0.01, 0.12));
    },
    // frozen blades
    reif(R, o, x) {
      stoss(R, x, 0, o.kg, 0.34, 84);
      const H = rolle(o.b);
      knirsch(x, R, 0, o.l, { n: 190, d: 0.0017, dichte: H, f: 3300, q: 0.55, a: 0.9 });
      knirsch(x, R, 0, o.l, { n: 120, d: 0.0009, dichte: H, art: 'hp', f: 5600, q: 0.6, a: 0.4 });
    },
    wasser(R, o, x) {
      stoss(R, x, 0, o.kg, 0.2, 90);
      T.rauschen(x, R, 0, 0.3, {
        f: u => 1700 + 1500 * Math.sin(Math.PI * u),
        q: 0.5,
        a: 0.75,
        env: u => Math.min(1, u / 0.06) * Math.exp(-3.6 * u),
        unr: [42, 0.6],
      });
      T.blasen(x, R, 0.01, 0.34, 46, { f: [330, 2600], a: 0.2, d: [0.012, 0.055], dichte: u => Math.exp(-2.2 * u) });
      tropfen(x, R, 0.16, 0.24, 14, 0.12);
    },
    // boards on joists, indoors: dull, no hollow under them
    diele(R, o, x) {
      const z = o.l * o.b,
        f = lw(R, 135, 185);
      for (const [t, v] of [
        [0, 1],
        [z, 0.5],
      ]) {
        T.mode(x, t, f * zw(R, 0.96, 1.05), 0.8 * v, 0.1, 0.002);
        T.mode(x, t, f * 2.2, 0.4 * v, 0.06, 0.0012);
        T.koerper(x, R, t, 480, 2300, 8, 0.2 * v, 0.03, 0.012, 0.5, 0.0006);
        T.rauschen(x, R, t, 0.014, { f: 1300, q: 0.6, a: 0.34 * v, env: u => Math.exp(-6 * u) });
      }
      if (R() < 0.1) {
        const c = lw(R, 240, 460);
        for (let i = 0; i < 11; i++)
          T.mode(
            x,
            0.04 + i * zw(R, 0.012, 0.018),
            c * (1 - 0.012 * i),
            0.07 * Math.sin((Math.PI * (i + 1)) / 12),
            0.034,
            0.001
          );
      }
    },
  };
  // a twig breaks
  function zweig(x, R, t) {
    T.rauschen(x, R, t, 0.006, { art: 'hp', f: 1800, q: 0.7, a: 0.9, env: u => Math.exp(-5 * u) });
    for (const f of [1150, 1900, 3050]) T.mode(x, t, f * zw(R, 0.85, 1.2), 0.26, 0.02);
  }
  const ARTEN = {
    kies: { name: 'Kies', db: -21 },
    splitt: { name: 'Splitt', db: -22 },
    steg: { name: 'Holzsteg', db: -20 },
    platten: { name: 'Platten', db: -23 },
    gras: { name: 'Gras', db: -28 },
    wiese: { name: 'hohe Wiese', db: -26 },
    laub: { name: 'Laub', db: -22 },
    schnee: { name: 'Schnee', db: -22 },
    matsch: { name: 'nasse Erde', db: -23 },
    erde: { name: 'Erde', db: -28 },
    mulch: { name: 'Mulch', db: -27 },
    nadeln: { name: 'Waldboden', db: -28 },
    reif: { name: 'gefrorenes Gras', db: -24 },
    wasser: { name: 'Wasser', db: -21 },
    diele: { name: 'Dielen', db: -22 },
  };
  function schritt(art, R, o = {}) {
    const A = ARTEN[art];
    if (!A) return null;
    const lauf = clamp(o.lauf || 0, 0, 1),
      q = {
        lauf,
        nass: o.nass || 0,
        kg: o.kg || 80,
        stufe: !!o.stufe,
        l: (0.25 - 0.09 * lauf) * zw(R, 0.92, 1.1), // from the heel to the push
        b: zw(R, 0.5, 0.62) - 0.08 * lauf, // … of which the ball comes down here
      },
      lang = { wiese: 0.52, wasser: 0.5, matsch: 0.42, laub: 0.42, steg: 0.44 }[art] || 0.36,
      x = new Float32Array(Math.ceil(lang * SR));
    S[art](R, q, x);
    return T.fertig(x, A.db + zw(R, -1.6, 1.6), 0.0004, 0.03);
  }
  return { SR, ARTEN, schritt, knirsch };
})();
if (typeof window !== 'undefined') window.KLANGSCHRITT = KLANGSCHRITT;
