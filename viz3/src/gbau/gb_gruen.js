// ===================== natur-flaechen 1: the plants of free beds and meadows as real small models (GBGRUEN, pure) =====================
// Falko, 22.12.2026: „Es sollte möglichst alles sehr realistisch aussehen“, „schön organisch, natürlich“. The planner's bed plants were two crossed
// cards with one drawing each: from a walker's eyes flat. Here a plant is built: stems that lean away from the crown, leaves as bent ribbons, flower
// heads as shallow cones, spikes, umbels, grasses that arch – each plant from its own seed, darker at its foot, lighter at its tips, in the state its
// kind is in on that day of the year (coming up, in leaf, in bloom, seed heads, dry in winter, gone).
//   GBGRUEN.atlas()                  { n, px: Uint8Array RGBA } the leaves, petals, umbels … drawn here (512 × 512, nearly white: the colour is the
//                                    vertex's; row 0 is v = 0, a leaf's foot)
//   GBGRUEN.netz(liste, { tag, fein })   liste [{ art, x, y, z, h, k }] → { pos, nor, uv, col, wind, idx } in the thing's frame (three: x, z up, −y)
//   GBGRUEN.stufe(art, tag, k)       { g, bl, sa, tr } how far grown, how much in bloom, in seed, how dry – or null (nothing above the ground)
//   GBGRUEN.ARTEN                    the kinds: h (m), b (spread, m), zeit (days of the year), bau (how it is built)
// Pure: no three, no page. Deterministic: the same plant always looks the same. Drawn by gbau/gb_gruen_3d.js with one material.
export const GBGRUEN = (() => {
  const { sin, cos, PI, min, max, sqrt, abs, floor, hypot, pow, atan2 } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    misch = (a, b, t) => a + (b - a) * t,
    glatt = (a, b, v) => {
      const t = clamp((v - a) / (b - a || 1e-9), 0, 1);
      return t * t * (3 - 2 * t);
    };
  // random numbers of a seed, one after the other
  function zufall(k) {
    let a = (Math.imul((k | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ 0x5bd1e995) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // '#rrggbb' → linear r, g, b
  const LIN = new Map();
  function lin(hex) {
    let c = LIN.get(hex);
    if (!c) {
      const n = parseInt(hex.slice(1), 16);
      c = [16, 8, 0].map(s => {
        const v = ((n >> s) & 255) / 255;
        return v <= 0.04045 ? v / 12.92 : pow((v + 0.055) / 1.055, 2.4);
      });
      LIN.set(hex, c);
    }
    return c;
  }
  const farbe = (a, b, t) => [misch(a[0], b[0], t), misch(a[1], b[1], t), misch(a[2], b[2], t)],
    mal = (c, f) => [c[0] * f, c[1] * f, c[2] * f];

  // ------------------------------------------------ the picture: leaves, petals, umbels … ------------------------------------------------
  const N = 512,
    Z = {
      blatt: [0, 0, 64, 128], // a lance-shaped leaf
      oval: [64, 0, 64, 128], // an oval leaf, its edge toothed
      herz: [128, 0, 64, 128], // a broad leaf with veins along it (plantain lily)
      halm: [192, 0, 32, 128], // a blade of grass
      halm2: [224, 0, 32, 128], // … a strap: broad to near its tip
      zweig: [256, 0, 64, 128], // a sprig with small leaves in pairs
      nadel: [320, 0, 64, 128], // a sprig with narrow leaves (lavender, rosemary)
      aehre: [384, 0, 64, 128], // a dense flower spike (sage, lavender)
      kerze: [448, 0, 64, 128], // a tall candle of larger flowers (delphinium, lupin, foxglove)
      rund: [0, 128, 128, 128], // a round lobed leaf (lady's mantle, cranesbill)
      fieder: [128, 128, 128, 128], // a feathery leaf (yarrow, carrot)
      korb: [256, 128, 128, 128], // many narrow ray petals (daisy, aster)
      korb12: [384, 128, 128, 128], // a dozen broad ray petals (coneflower)
      dolde: [0, 256, 128, 128], // a flat head of many small flowers (yarrow, stonecrop)
      kugel: [128, 256, 128, 128], // small stars on rays (ornamental onion)
      kraus: [256, 256, 128, 128], // a ruffled leaf (lettuce, chard, cabbage)
      polster: [384, 256, 128, 128], // a carpet of tiny leaves
      farn: [0, 384, 64, 128], // a fern's frond
      feder: [64, 384, 64, 128], // a feathery grass plume
      bbl: [128, 384, 64, 128], // one petal
      bl5: [192, 384, 64, 64], // a flower of five petals
      kopf: [192, 448, 64, 64], // the middle of a composite flower, a seed head
      voll: [256, 384, 32, 32], // plain
      rispe: [320, 384, 64, 128], // a grass's loose head
      klee: [384, 384, 64, 64], // a clover leaf
      korn: [384, 448, 64, 64], // an ear of narrow grains
      streu: [448, 384, 64, 128], // dry leaves, crumbs (what lies on a bed)
    };
  let ATLAS = null;
  function atlas() {
    if (ATLAS) return ATLAS;
    const A = new Float32Array(N * N * 4);
    for (let i = 0; i < N * N; i++) A[i * 4] = A[i * 4 + 1] = A[i * 4 + 2] = 0.82;
    let O = null; // the cell being drawn
    const R = zufall(4711);
    function tupf(px, py, l, a, w = 0) {
      if (px < O[0] + 1 || py < O[1] + 1 || px > O[0] + O[2] - 2 || py > O[1] + O[3] - 2 || a <= 0) return;
      const i = (py * N + px) * 4,
        a0 = A[i + 3],
        b = a + a0 * (1 - a),
        c = [l * (1 + w * 0.12), l, l * (1 - w * 0.2)];
      for (let j = 0; j < 3; j++) A[i + j] = (c[j] * a + A[i + j] * a0 * (1 - a)) / b;
      A[i + 3] = b;
    }
    // a leaf-like shape from (x, y) of the cell in direction w (0: up the cell), l long, b broad; prof(t): its half breadth 0 … 1;
    // hell(t, s): how light at t along and s = −1 … 1 across
    function form(x, y, w, l, b, prof, hell, warm = 0) {
      const X = O[0] + x,
        Y = O[1] + y,
        dx = sin(w),
        dy = cos(w),
        r = l + b,
        x0 = floor(min(X, X + dx * l) - b),
        x1 = floor(max(X, X + dx * l) + b) + 1,
        y0 = floor(min(Y, Y + dy * l) - b),
        y1 = floor(max(Y, Y + dy * l) + b) + 1;
      if (r <= 0) return;
      for (let py = max(O[1], y0); py <= min(O[1] + O[3] - 1, y1); py++)
        for (let px = max(O[0], x0); px <= min(O[0] + O[2] - 1, x1); px++) {
          const ux = px + 0.5 - X,
            uy = py + 0.5 - Y,
            t = (ux * dx + uy * dy) / l,
            q = ux * dy - uy * dx;
          if (t < -0.02 || t > 1.02) continue;
          const h = (b / 2) * prof(clamp(t, 0, 1)),
            a = clamp(h - abs(q) + 0.5, 0, 1) * clamp((1.0 - t) * l + 0.5, 0, 1) * clamp(t * l + 0.5, 0, 1);
          if (a > 0) tupf(px, py, hell(t, h > 0.01 ? clamp(q / h, -1, 1) : 0), a, warm);
        }
    }
    const scheibe = (x, y, r, hell, warm = 0) => {
      const X = O[0] + x,
        Y = O[1] + y;
      for (let py = floor(Y - r) - 1; py <= Y + r + 1; py++)
        for (let px = floor(X - r) - 1; px <= X + r + 1; px++) {
          const d = hypot(px + 0.5 - X, py + 0.5 - Y),
            a = clamp(r - d + 0.5, 0, 1);
          if (a > 0) tupf(px, py, hell(d / r, atan2(px + 0.5 - X, py + 0.5 - Y)), a, warm);
        }
    };
    const strich = (x, y, w, l, b, h) =>
      form(
        x,
        y,
        w,
        l,
        b,
        t => 1 - 0.4 * t,
        () => h
      );
    const lanz = t => pow(sin(PI * pow(t, 0.75)), 0.85),
      ei = t => pow(sin(PI * pow(t, 0.62)), 0.75),
      umg = t => pow(sin(PI * pow(t, 1.55)), 0.7) * (0.35 + 0.65 * glatt(0, 0.5, t));
    const rippe = (s, b = 0.09) => (abs(s) < b ? 0.12 : 0);

    O = Z.blatt;
    form(
      32,
      1,
      0,
      125,
      46,
      lanz,
      (t, s) => 0.7 + 0.18 * t + 0.07 * s + rippe(s) + 0.035 * sin((t * 26 - abs(s) * 5) * 1.6)
    );
    O = Z.oval;
    form(
      32,
      1,
      0,
      125,
      58,
      t => ei(t) * (1 + 0.05 * sin(t * 88)),
      (t, s) => 0.7 + 0.14 * t + 0.07 * s + rippe(s, 0.06) + 0.06 * pow(max(0, sin((t * 9 - abs(s) * 1.7) * PI)), 6)
    );
    O = Z.herz;
    form(
      32,
      1,
      0,
      125,
      62,
      t => pow(sin(PI * pow(t, 0.55)), 0.62),
      (t, s) => 0.66 + 0.14 * t + 0.05 * s + 0.1 * pow(abs(cos(s * 7.5 * (1 - 0.25 * t))), 3)
    );
    O = Z.halm;
    form(
      16,
      1,
      0,
      126,
      25,
      t => 1 - pow(t, 2.4),
      (t, s) => 0.66 + 0.26 * t + rippe(s, 0.14) - 0.06 * abs(sin(s * 9))
    );
    O = Z.halm2;
    form(
      16,
      1,
      0,
      126,
      28,
      t => min(1, 0.75 + t * 0.5) * (1 - pow(t, 7)),
      (t, s) => 0.7 + 0.2 * t + 0.08 * (1 - abs(s)) - 0.07 * abs(sin(s * 8))
    );
    O = Z.zweig;
    strich(32, 1, 0, 118, 3.4, 0.66);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        const y = 8 + i * 12.6,
          l = (27 - i * 1.7) * (0.85 + R() * 0.3),
          h = 0.66 + R() * 0.26;
        form(
          32,
          y,
          s * (1.05 - i * 0.06 + (R() - 0.5) * 0.3),
          l,
          l * 0.5,
          ei,
          (t, q) => h + 0.1 * t + 0.06 * q + rippe(q, 0.1)
        );
      }
    form(32, 112, 0, 14, 8, ei, () => 0.95);
    O = Z.nadel;
    strich(32, 1, 0, 116, 3, 0.62);
    for (let i = 0; i < 30; i++)
      for (const s of [-1, 1]) {
        const y = 3 + i * 3.8,
          l = 27 - i * 0.42 + R() * 5,
          h = 0.66 + R() * 0.3;
        form(32, y, s * (0.72 - i * 0.012 + (R() - 0.5) * 0.35), l, 4.2, lanz, t => h + 0.08 * t);
      }
    O = Z.aehre;
    strich(32, 1, 0, 40, 4, 0.55);
    for (let i = 0; i < 17; i++) {
      const y = 16 + i * 6.5,
        br = (19 - i * 0.75) * (i < 2 ? 0.6 + i * 0.2 : 1),
        n = 5;
      for (let j = 0; j < n; j++) {
        const q = (j - (n - 1) / 2) / ((n - 1) / 2),
          h = 0.62 + R() * 0.38;
        form(
          32 + q * br * 0.55,
          y + (1 - abs(q)) * 1.5 + R() * 2,
          q * 0.95 + (R() - 0.5) * 0.3,
          11.5 - i * 0.22,
          7.4 - i * 0.12,
          ei,
          t => h * (0.72 + 0.28 * t)
        );
      }
    }
    O = Z.kerze;
    strich(32, 1, 0, 120, 4, 0.55);
    for (let i = 0; i < 13; i++) {
      const y = 9 + i * 9,
        g = 1 - pow(i / 13, 1.8) * 0.72,
        n = i < 9 ? 3 : 2;
      for (let j = 0; j < n; j++) {
        const x = 32 + (n === 1 ? 0 : (j / (n - 1) - 0.5) * 2) * 17 * g + (R() - 0.5) * 3,
          yy = y + (i % 2 ? 2 : -1) + (R() - 0.5) * 3,
          r = 10.5 * g,
          h = 0.72 + R() * 0.26,
          a0 = R() * 6.3;
        for (let p = 0; p < 5; p++) form(x, yy, a0 + (p * 2 * PI) / 5, r, r * 0.92, umg, t => h * (0.62 + 0.42 * t));
        scheibe(x, yy, r * 0.2, () => 0.98, 0.5);
      }
    }
    O = Z.rund;
    for (let py = 0; py < 128; py++)
      for (let px = 0; px < 128; px++) {
        // seven lobes round the place where the stalk meets the blade (64, 46); notched at the foot
        const ux = px + 0.5 - 64,
          uy = py + 0.5 - 46,
          d = hypot(ux, uy),
          a = atan2(ux, uy),
          L = 7,
          f = (a / (2 * PI)) * L * 1.12,
          lap = abs(f - Math.round(f)) * 2,
          tief = 1 - 0.2 * pow(lap, 2.2) - 0.035 * abs(sin(a * 31)),
          fuss = 1 - 0.75 * glatt(2.45, 3.05, abs(a)),
          r = 60 * tief * fuss * (1 + 0.16 * cos(a)),
          c = clamp(r - d + 0.5, 0, 1);
        if (c <= 0) continue;
        const ad = lap < 0.09 + 1.2 / max(4, d) ? 0.13 : 0;
        tupf(O[0] + px, O[1] + py, 0.66 + 0.2 * (d / 62) + ad - 0.08 * glatt(0.6, 1, lap) + 0.04 * sin(a * 3 + 1), c);
      }
    O = Z.fieder;
    strich(64, 1, 0, 122, 3.4, 0.7);
    for (let i = 0; i < 11; i++)
      for (const s of [-1, 1]) {
        const y = 16 + i * 9.6,
          l = 54 * pow(sin(PI * pow((i + 1.1) / 12.4, 0.72)), 0.8),
          w = s * (1.02 - i * 0.04),
          h = 0.7 + R() * 0.25;
        form(
          64,
          y,
          w,
          l,
          3.4,
          t => 1 - 0.4 * t,
          () => h
        );
        for (let j = 1; j < 7; j++) {
          const t = j / 7,
            x = 64 + sin(w) * l * t,
            yy = y + cos(w) * l * t;
          for (const q of [-1, 1]) form(x, yy, w + q * 0.7, 8.5 * (1 - 0.5 * t) + 1.5, 3.6, lanz, () => h + 0.06);
        }
      }
    O = Z.korb;
    for (let i = 0; i < 24; i++) {
      const w = ((i + (R() - 0.5) * 0.3) / 24) * 2 * PI,
        h = 0.84 + R() * 0.14;
      form(
        64 + sin(w) * 9,
        64 + cos(w) * 9,
        w,
        43 + R() * 4,
        10.5,
        t => pow(sin(PI * pow(0.12 + 0.88 * t, 1.25)), 0.45),
        (t, s) => h * (0.86 + 0.14 * t) - 0.05 * abs(sin(s * 6))
      );
    }
    scheibe(64, 64, 15, r => 0.8 + 0.1 * r);
    O = Z.korb12;
    for (let i = 0; i < 13; i++) {
      const w = ((i + (R() - 0.5) * 0.25) / 13) * 2 * PI,
        h = 0.82 + R() * 0.16;
      form(
        64 + sin(w) * 8,
        64 + cos(w) * 8,
        w,
        45 + R() * 3,
        20,
        t => pow(sin(PI * pow(0.1 + 0.88 * t, 1.3)), 0.5),
        (t, s) => h * (0.78 + 0.22 * t) - 0.07 * pow(abs(sin(s * 7)), 4)
      );
    }
    scheibe(64, 64, 14, r => 0.7 + 0.1 * r);
    const sternchen = (x, y, r, h, n = 5, b = 0.8) => {
      const a0 = R() * 6.3;
      for (let p = 0; p < n; p++) form(x, y, a0 + (p * 2 * PI) / n, r, r * b, umg, t => h * (0.72 + 0.3 * t));
      scheibe(x, y, r * 0.22, () => h * 0.62);
    };
    O = Z.dolde;
    for (let i = 0; i < 150; i++) {
      const r = 53 * sqrt((i + 0.5) / 150),
        a = i * 2.399963 + R() * 0.3,
        t = r / 53;
      sternchen(64 + cos(a) * r, 64 + sin(a) * r, 5.6 + R() * 1.6, 0.72 + 0.26 * R() * (1 - 0.3 * t));
    }
    O = Z.kugel;
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399963,
        r = 47 * sin((PI / 2) * sqrt((i + 0.5) / 46));
      strich(64, 64, PI / 2 - a, r, 1.7, 0.5);
    }
    for (let i = 0; i < 78; i++) {
      const u = (i + 0.5) / 78,
        a = i * 2.399963 + 0.4,
        r = 47 * sin((PI / 2) * sqrt(u));
      sternchen(64 + cos(a) * r, 64 + sin(a) * r, 8.2, 0.6 + 0.36 * R(), 6, 0.42);
    }
    O = Z.kraus;
    for (let py = 0; py < 128; py++)
      for (let px = 0; px < 128; px++) {
        const ux = px + 0.5 - 64,
          uy = py + 0.5 - 2,
          t = uy / 124,
          w =
            61 *
            pow(sin(PI * clamp(0.1 + 0.83 * pow(max(0, t), 0.62), 0, 1)), 0.55) *
            (1 + 0.055 * sin(t * 47) + 0.03 * sin(t * 97 + 1)),
          c =
            clamp(w - abs(ux) + 0.5, 0, 1) *
            clamp((1 + 0.03 * sin(ux * 0.45) + 0.02 * sin(ux * 1.1) - t) * 60, 0, 1) *
            clamp(t * 124, 0, 1);
        if (c <= 0) continue;
        const s = ux / max(1, w),
          ri = max(0, 1 - abs(ux) / (6.5 * (1 - t) + 1.2)),
          ad = pow(max(0, sin((t * 7 - abs(s) * 2.6) * PI)), 8) * 0.12;
        tupf(
          O[0] + px,
          O[1] + py,
          0.62 + 0.18 * t + 0.1 * abs(s) + 0.24 * ri + ad + 0.05 * sin(ux * 0.55 + sin(uy * 0.2) * 2),
          c
        );
      }
    O = Z.polster;
    for (let i = 0; i < 620; i++) {
      const r = 58 * sqrt(R()),
        a = R() * 6.2832,
        h = 0.46 + 0.52 * (i / 620) * (0.8 + 0.2 * R());
      form(64 + cos(a) * r, 64 + sin(a) * r, R() * 6.3, 8 + R() * 4, 5, ei, t => h * (0.9 + 0.1 * t));
    }
    O = Z.farn;
    strich(32, 1, 0, 124, 3, 0.62);
    for (let i = 0; i < 21; i++)
      for (const s of [-1, 1]) {
        const y = 12 + i * 5.3,
          l = 31 * pow(sin(PI * pow((i + 1) / 22.5, 0.62)), 0.75),
          h = 0.68 + R() * 0.24;
        form(
          32,
          y,
          s * (1.28 - i * 0.02),
          l,
          6.2,
          t => (1 - pow(t, 1.8)) * (0.8 + 0.2 * abs(sin(t * 17))),
          (t, q) => h + 0.08 * t + rippe(q, 0.16)
        );
      }
    O = Z.feder;
    for (let i = 0; i < 260; i++) {
      const t = R(),
        y = 3 + t * 104,
        s = R() < 0.5 ? -1 : 1,
        b = pow(sin(PI * pow(0.08 + 0.9 * t, 0.8)), 0.8),
        h = 0.68 + R() * 0.32;
      form(
        32 + s * R() * 5 * b,
        y,
        s * (0.25 + R() * 0.55),
        10 + 17 * b * R(),
        2.3,
        x => 1 - 0.6 * x,
        () => h
      );
    }
    O = Z.bbl;
    form(
      32,
      1,
      0,
      125,
      61,
      t => pow(sin(PI * pow(0.04 + 0.94 * t, 1.45)), 0.55) * (1 + 0.02 * sin(t * 60)),
      (t, s) => 0.7 + 0.24 * glatt(0, 0.7, t) + 0.05 * s - 0.05 * pow(abs(sin(s * 8 + sin(t * 9) * 0.3)), 5)
    );
    O = Z.bl5;
    for (let p = 0; p < 5; p++) {
      const w = (p / 5) * 2 * PI + 0.3,
        h = 0.86 + R() * 0.1;
      form(32, 32, w, 27, 25, umg, (t, s) => h * (0.76 + 0.24 * t) - 0.09 * pow(abs(cos(s * 6)), 6) * (1 - t));
    }
    scheibe(32, 32, 4, () => 0.98, 0.6);
    O = Z.kopf;
    scheibe(32, 32, 30, () => 0.55);
    for (let i = 0; i < 170; i++) {
      const r = 29 * sqrt((i + 0.5) / 170),
        a = i * 2.399963;
      scheibe(32 + cos(a) * r, 32 + sin(a) * r, 2.1, d => 1 - 0.3 * d - 0.12 * (r / 29));
    }
    O = Z.voll;
    for (let py = 0; py < 32; py++)
      for (let px = 0; px < 32; px++) tupf(O[0] + px, O[1] + py, 0.92 + 0.06 * sin(px * 2.1), 1);
    O = Z.rispe;
    strich(32, 1, 0, 120, 2, 0.75);
    for (let i = 0; i < 12; i++)
      for (const s of [-1, 1]) {
        const y = 14 + i * 8.6,
          l = 26 * (1 - i / 13.5) * (0.8 + R() * 0.4),
          w = s * (0.95 - i * 0.03);
        strich(32, y, w, l, 1.4, 0.72);
        for (let j = 0; j < 5; j++) {
          const t = 0.3 + j * 0.17;
          form(32 + sin(w) * l * t, y + cos(w) * l * t, w + (R() - 0.5) * 1.4, 6.5, 3.2, ei, () => 0.8 + R() * 0.2);
        }
      }
    O = Z.klee;
    for (let p = 0; p < 3; p++)
      form(
        32,
        26,
        (p - 1) * 1.9,
        27,
        25,
        ei,
        (t, s) => 0.7 + 0.1 * t + (abs(t - 0.5 - abs(s) * 0.16) < 0.09 ? 0.16 : 0) + rippe(s, 0.05)
      );
    O = Z.korn;
    strich(32, 1, 0, 60, 2.4, 0.7);
    for (let i = 0; i < 9; i++)
      for (const s of [-1, 1]) {
        form(32, 6 + i * 5.6, s * 0.42, 13, 6, ei, t => 0.74 + 0.22 * t);
        strich(32 + s * 5, 15 + i * 5.2, s * 0.22, 13, 0.9, 0.9);
      }
    O = Z.streu;
    for (let i = 0; i < 26; i++) {
      const h = 0.5 + R() * 0.45;
      form(
        6 + R() * 52,
        6 + R() * 112,
        R() * 6.3,
        9 + R() * 12,
        5 + R() * 5,
        ei,
        (t, s) => h + 0.08 * s + rippe(s, 0.1)
      );
    }
    const px = new Uint8Array(N * N * 4);
    for (let i = 0; i < N * N * 4; i++) px[i] = Math.round(255 * clamp(A[i], 0, 1));
    return (ATLAS = { n: N, px });
  }

  // ------------------------------------------------ triangles ------------------------------------------------
  function neu() {
    return { p: [], n: [], u: [], c: [], w: [], i: [], v: 0 };
  }
  // one corner: place (x, y, z up), normal, place in the picture, colour (linear), cover (1: solid), how far the wind moves it (m per unit)
  function ecke(G, x, y, z, nx, ny, nz, u, v, c, a, w) {
    G.p.push(x, z, -y);
    G.n.push(nx, nz, -ny);
    G.u.push(u, v);
    G.c.push(c[0], c[1], c[2], a);
    G.w.push(w);
    return G.v++;
  }
  const uv = (q, s, t) => [(q[0] + 1.5 + s * (q[2] - 3)) / N, (q[1] + 1 + t * (q[3] - 2)) / N];
  // the light on a plant: its leaves together make a soft round thing – normals lean outwards and up instead of each leaf's own face
  // Q: the plant { x, y, z (its foot), H (its height), B (half its spread) }
  function schau(Q, x, y, z, fx, fy, fz, k) {
    const ox = (x - Q.x) / (Q.B || 0.2),
      oy = (y - Q.y) / (Q.B || 0.2),
      oz = 0.55 + 0.6 * clamp((z - Q.z) / (Q.H || 0.4), 0, 1.2),
      s = fx * ox + fy * oy + fz * oz < 0 ? -1 : 1,
      a = ox * 0.75 * (1 - k) + s * fx * k,
      b = oy * 0.75 * (1 - k) + s * fy * k,
      c = oz * (1 - k) + s * fz * k,
      l = hypot(a, b, c) || 1;
    return [a / l, b / l, c / l];
  }
  // how dark a place in a plant is: its foot sees little of the sky
  const dunkel = (Q, x, y, z) => {
    const t = clamp((z - Q.z) / (Q.H || 0.4), 0, 1),
      r = min(1, hypot(x - Q.x, y - Q.y) / (Q.B || 0.2));
    return misch(0.34 + 0.22 * r, 1, glatt(0, Q.dicht || 0.72, t));
  };
  const wiegen = (Q, z) => {
    const t = max(0, z - Q.z);
    return t * t * (Q.weich || 1) * 0.55 + t * 0.05;
  };
  // a ribbon that starts at (x, y, z) in the direction az, el (radians) and bends down by bogen on its length L; B: its breadth
  function band(G, Q, x, y, z, az, el, L, B, n, bogen, q, c0, c1, o = {}) {
    const dreh = o.dreh || 0,
      k = o.flach ?? 0.42,
      sa = sin(az),
      ca = cos(az),
      st = L / n;
    let px = x,
      py = y,
      pz = z,
      v0 = -1;
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        e = el - bogen * pow(t, 1.35),
        ce = cos(e),
        se = sin(e),
        fx = -ca * se,
        fy = -sa * se,
        fz = ce,
        sx = -sa * cos(dreh) + fx * sin(dreh),
        sy = ca * cos(dreh) + fy * sin(dreh),
        sz = fz * sin(dreh),
        nx = fx * cos(dreh) + sa * sin(dreh),
        ny = fy * cos(dreh) - ca * sin(dreh),
        nz = fz * cos(dreh),
        b = (B / 2) * (o.prof ? o.prof(t) : 1),
        nn = schau(Q, px, py, pz, nx, ny, nz, k),
        f = o.ohneSchatten ? 1 : dunkel(Q, px, py, pz),
        c = mal(farbe(c0, c1, t), f),
        w = wiegen(Q, pz);
      const [ua, va] = uv(q, 0, t),
        [ub] = uv(q, 1, t);
      const a = ecke(G, px + sx * b, py + sy * b, pz + sz * b, nn[0], nn[1], nn[2], ua, va, c, 1, w);
      ecke(G, px - sx * b, py - sy * b, pz - sz * b, nn[0], nn[1], nn[2], ub, va, c, 1, w);
      if (v0 >= 0) G.i.push(v0, v0 + 1, a, a, v0 + 1, a + 1);
      v0 = a;
      const em = el - bogen * pow(t + 0.5 / n, 1.35);
      px += ca * cos(em) * st;
      py += sa * cos(em) * st;
      pz = max(Q.z - 0.02, pz + sin(em) * st);
    }
    return [px, py, pz];
  }
  // a stem along points [[x, y, z] …], three-sided
  function stiel(G, Q, L, r0, r1, c) {
    let v0 = -1;
    const n = L.length - 1;
    for (let i = 0; i <= n; i++) {
      const r = misch(r0, r1, i / n),
        p = L[i],
        f = dunkel(Q, p[0], p[1], p[2]),
        cc = mal(c, f),
        w = wiegen(Q, p[2]),
        [u0, vv] = uv(Z.voll, 0.5, 0.5);
      const a = G.v;
      for (let j = 0; j < 3; j++) {
        const g = (j / 3) * 2 * PI + 0.4;
        ecke(G, p[0] + cos(g) * r, p[1] + sin(g) * r, p[2], cos(g) * 0.75, sin(g) * 0.75, 0.66, u0, vv, cc, 1, w);
      }
      if (v0 >= 0)
        for (let j = 0; j < 3; j++) {
          const k = (j + 1) % 3;
          G.i.push(v0 + j, v0 + k, a + j, a + j, v0 + k, a + k);
        }
      v0 = a;
    }
  }
  // two directions square to n
  function quer(n) {
    const a = abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0],
      u = [a[1] * n[2] - a[2] * n[1], a[2] * n[0] - a[0] * n[2], a[0] * n[1] - a[1] * n[0]],
      l = hypot(...u) || 1,
      U = [u[0] / l, u[1] / l, u[2] / l];
    return [U, [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]]];
  }
  // a flower head: a shallow cone round its middle, facing n; hoch > 0: its middle stands higher than its rim (petals hang), < 0: a bowl
  function kegel(G, Q, p, n, r, hoch, q, ci, ca, o = {}) {
    const seg = o.seg || 6,
      [U, V] = quer(n),
      w = wiegen(Q, p[2]),
      a0 = o.a0 || 0,
      up = o.licht ?? 0.45,
      N3 = (x, y, z) => {
        const l = hypot(x, y, z) || 1;
        return [x / l, y / l, z / l];
      },
      m = N3(n[0] * (1 - up), n[1] * (1 - up), n[2] * (1 - up) + up),
      [uu, vv] = uv(q, 0.5, 0.5),
      z0 = ecke(G, p[0] + n[0] * hoch, p[1] + n[1] * hoch, p[2] + n[2] * hoch, ...m, uu, vv, ci, 1, w);
    for (let i = 0; i < seg; i++) {
      const a = a0 + (i / seg) * 2 * PI,
        c = cos(a),
        s = sin(a),
        d = [U[0] * c + V[0] * s, U[1] * c + V[1] * s, U[2] * c + V[2] * s],
        nn = N3(
          m[0] + d[0] * 0.35 * Math.sign(hoch || 1),
          m[1] + d[1] * 0.35 * Math.sign(hoch || 1),
          m[2] + d[2] * 0.2
        ),
        [u, v] = uv(q, 0.5 + c * 0.5, 0.5 + s * 0.5);
      ecke(G, p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r, ...nn, u, v, ca, 1, w);
    }
    for (let i = 0; i < seg; i++) G.i.push(z0, z0 + 1 + i, z0 + 1 + ((i + 1) % seg));
  }
  // a small dome or ball (the middle of a daisy, a bud, a seed pod): r wide, h high, facing n
  function knopf(G, Q, p, n, r, h, q, c, cu) {
    const [U, V] = quer(n),
      w = wiegen(Q, p[2]),
      seg = 5,
      ring = (t, rr, hh, cc) => {
        const a = G.v;
        for (let i = 0; i < seg; i++) {
          const g = ((i + t * 0.5) / seg) * 2 * PI,
            d = [0, 1, 2].map(j => U[j] * cos(g) + V[j] * sin(g)),
            nn = [0, 1, 2].map(j => d[j] * 0.7 + n[j] * 0.7),
            [u, v] = uv(q, 0.5 + cos(g) * 0.48 * (rr / r), 0.5 + sin(g) * 0.48 * (rr / r));
          ecke(
            G,
            p[0] + d[0] * rr + n[0] * hh,
            p[1] + d[1] * rr + n[1] * hh,
            p[2] + d[2] * rr + n[2] * hh,
            ...nn,
            u,
            v,
            cc,
            1,
            w
          );
        }
        return a;
      },
      a = ring(0, r, 0, cu || mal(c, 0.72)),
      b = ring(1, r * 0.72, h * 0.72, c),
      [u, v] = uv(q, 0.5, 0.5),
      s = ecke(G, p[0] + n[0] * h, p[1] + n[1] * h, p[2] + n[2] * h, ...n, u, v, c, 1, w);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      G.i.push(a + i, a + j, b + i, b + i, a + j, b + j, b + i, b + j, s);
    }
  }
  // a picture standing on p along the direction d (unit): two crossed cards, l long, b broad (a flower spike, a plume)
  function kreuz(G, Q, p, d, l, b, q, c0, c1, o = {}) {
    const [U, V] = quer(d),
      n = o.n || 2,
      a0 = o.a0 || 0;
    for (let i = 0; i < n; i++) {
      const g = a0 + (i / n) * PI,
        s = [0, 1, 2].map(j => U[j] * cos(g) + V[j] * sin(g)),
        f = [0, 1, 2].map(j => -U[j] * sin(g) + V[j] * cos(g)),
        v0 = G.v;
      for (let t = 0; t < 2; t++) {
        const x = p[0] + d[0] * l * t,
          y = p[1] + d[1] * l * t,
          z = p[2] + d[2] * l * t,
          nn = schau(Q, x, y, z, f[0], f[1], f[2], 0.18),
          c = t ? c1 : c0,
          w = wiegen(Q, z);
        for (const e of [-1, 1]) {
          const [u, v] = uv(q, (e + 1) / 2, t),
            bb = b * (t ? (o.spitz ?? 1) : 1) * 0.5;
          ecke(G, x + s[0] * e * bb, y + s[1] * e * bb, z + s[2] * e * bb, ...nn, u, v, c, 1, w);
        }
      }
      G.i.push(v0, v0 + 1, v0 + 2, v0 + 2, v0 + 1, v0 + 3);
    }
  }

  // ------------------------------------------------ the year ------------------------------------------------
  // zeit: { auf: [first leaves, full height], bl: [[from, to, share] …] in bloom, sa: [from, to] seed heads, ab: [begins to die back, gone],
  // wi: 'weg' nothing over the winter · 'steht' its dry stems stand till the end of February · 'gruen' evergreen } – days of the year for ~450 m
  function stufe(art, tag, k = 0) {
    const A = ARTEN[art];
    if (!A) return null;
    const T = A.zeit,
      R = zufall(k + 77),
      d = tag + (R() - 0.5) * 9,
      gruen = T.wi === 'gruen';
    let g = glatt(T.auf[0], T.auf[1], d),
      tr = 0;
    if (gruen) g = max(g, 0.86);
    if (d > T.ab[0]) tr = glatt(T.ab[0], T.ab[1], d);
    if (d < T.auf[0] + 4 && !gruen) {
      if (T.wi !== 'steht' || d > 62) return g > 0.03 ? { g, bl: 0, sa: 0, tr: 0, jung: 1 } : null;
      g = 1;
      tr = 1;
    }
    if (tr >= 1 && T.wi === 'weg') return null;
    if (gruen) tr = 0;
    let bl = 0;
    for (const [a, b, s = 1] of T.bl || []) bl = max(bl, s * glatt(a - 5, a + 6, d) * (1 - glatt(b - 9, b + 5, d)));
    const sa = T.sa
      ? d >= T.sa[0] - 6
        ? glatt(T.sa[0] - 6, T.sa[0] + 10, d) * (1 - glatt(T.sa[1] - 6, T.sa[1] + 6, d))
        : tr >= 1 && T.sa[1] > 360
          ? 1
          : 0
      : 0;
    return { g, bl, sa: tr >= 1 && T.wi === 'steht' && T.sa ? 1 : sa, tr, jung: 1 - g };
  }

  // ------------------------------------------------ how a plant is built ------------------------------------------------
  const TROCKEN = lin('#8a6f4c'),
    STROH = lin('#c2a673');
  // each plant's own shade: a little lighter or darker, yellower or bluer
  const eigen = (c, R, w = 0.12) => {
    const f = 1 + (R() - 0.5) * 2 * w,
      g = (R() - 0.5) * w;
    return [c[0] * f * (1 + g), c[1] * f, c[2] * f * (1 - g)];
  };
  // green → dry
  const welk = (c, tr, zu = TROCKEN) => (tr > 0 ? farbe(c, zu, tr) : c);
  // stems out of the crown: [{ L: points, az, h, t(s): place on it }]
  function stengel(Q, R, n, r, h, neig, o = {}) {
    const S = [];
    for (let i = 0; i < n; i++) {
      const az = i * 2.399963 + R() * 0.9 + (Q.a0 || 0),
        s = sqrt((i + 0.4) / n),
        x = Q.x + cos(az) * r * s,
        y = Q.y + sin(az) * r * s,
        hh = h * (0.8 + 0.28 * R()) * (1 - 0.14 * s * s),
        ln = neig * (0.35 + 0.9 * s) * (0.75 + 0.5 * R()),
        ort = t => [
          x + cos(az) * ln * hh * pow(t, 1.45),
          y + sin(az) * ln * hh * pow(t, 1.45),
          Q.z + hh * t * (1 - 0.18 * ln * t),
        ],
        m = o.glieder || 3,
        L = [];
      for (let j = 0; j <= m; j++) L.push(ort(j / m));
      const e = ort(1),
        v = ort(0.86),
        dl = hypot(e[0] - v[0], e[1] - v[1], e[2] - v[2]) || 1;
      S.push({ L, az, h: hh, ort, s, auf: [(e[0] - v[0]) / dl, (e[1] - v[1]) / dl, (e[2] - v[2]) / dl] });
    }
    return S;
  }
  // a flower's face: turned outwards and to the light, a little each its own way
  const blick = (S, R, k = 0.55) => {
    const a = S.az + (R() - 0.5) * 1.6,
      x = cos(a) * k * (0.5 + R()),
      y = sin(a) * k * (0.5 + R()),
      l = hypot(x, y, 1);
    return [x / l, y / l, 1 / l];
  };

  // heads: (G, Q, S: the stem, R, s: the stage, A: the kind, w: 'bl' | 'sa' | 'knospe') – what stands at the end of a stem
  const KOPF = {
    korb(G, Q, S, R, s, A, w) {
      const e = S.L[S.L.length - 1],
        n = blick(S, R, A.schau ?? 0.5),
        r = A.kr * (0.88 + 0.26 * R()),
        ke = lin(A.kc || '#d9a520');
      if (w === 'bl') {
        const c = eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.08);
        kegel(G, Q, e, n, r, A.hang ?? r * 0.12, A.breit ? Z.korb12 : Z.korb, mal(c, 0.8), c, { seg: 7, a0: R() * 6 });
        knopf(
          G,
          Q,
          [e[0] + n[0] * (A.hang ?? 0) * 0.55, e[1] + n[1] * (A.hang ?? 0) * 0.55, e[2] + n[2] * (A.hang ?? 0) * 0.55],
          n,
          r * (A.km || 0.3),
          r * (A.kh || 0.16),
          Z.kopf,
          ke,
          mal(ke, 0.6)
        );
      } else if (w === 'sa')
        knopf(G, Q, e, n, r * (A.km || 0.3) * 1.05, r * (A.kh || 0.2) * 1.2, Z.kopf, lin(A.sc || '#3a2a1c'));
      else knopf(G, Q, e, n, r * 0.24, r * 0.26, Z.voll, mal(lin(A.gruen), 1.1));
    },
    aehre(G, Q, S, R, s, A, w) {
      const e = S.ort(1 - (A.kl / S.h) * 0.35),
        l = A.kl * (0.8 + 0.4 * R()),
        c =
          w === 'bl'
            ? eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.1)
            : w === 'sa'
              ? lin(A.sc || '#7a6250')
              : farbe(lin(A.gruen), lin(A.fb), 0.35);
      kreuz(
        G,
        Q,
        e,
        S.auf,
        w === 'knospe' ? l * 0.7 : l,
        A.kr * 2 * (w === 'bl' ? 1 : 0.72),
        A.gross ? Z.kerze : Z.aehre,
        mal(c, 0.72),
        w === 'bl' && A.spitze ? farbe(c, lin(A.spitze), 0.7) : c,
        { a0: R() * 3, n: A.karten || 2, spitz: A.gross ? 0.62 : 0.9 }
      );
    },
    dolde(G, Q, S, R, s, A, w) {
      const e = S.L[S.L.length - 1],
        r = A.kr * (0.75 + 0.45 * R()),
        c =
          w === 'bl'
            ? eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.08)
            : w === 'sa'
              ? lin(A.sc || '#5a3a26')
              : lin(A.kc || '#93a86a'),
        n = blick(S, R, 0.22);
      kegel(G, Q, [e[0], e[1], e[2] - r * 0.1], n, w === 'knospe' ? r * 0.75 : r, r * 0.3, Z.dolde, c, mal(c, 0.82), {
        seg: 7,
        a0: R() * 6,
        licht: 0.6,
      });
      if (A.neben)
        for (let i = 0; i < A.neben; i++) {
          const g = R() * 6.28,
            q = [e[0] + cos(g) * r * 1.35, e[1] + sin(g) * r * 1.35, e[2] - r * (0.4 + 0.5 * R())];
          kegel(G, Q, q, blick(S, R, 0.3), r * 0.62, r * 0.18, Z.dolde, c, mal(c, 0.82), { seg: 6, licht: 0.6 });
        }
    },
    kugel(G, Q, S, R, s, A, w) {
      const e = S.L[S.L.length - 1],
        r = A.kr * (0.85 + 0.3 * R()),
        c =
          w === 'bl'
            ? eigen(lin(A.fb), R, 0.08)
            : w === 'sa'
              ? lin(A.sc || '#a08f62')
              : farbe(lin(A.fb), lin('#7f9a55'), 0.6),
        rr = w === 'knospe' ? r * 0.5 : r;
      const m = [e[0], e[1], e[2] + rr * 0.8];
      for (let i = 0; i < 4; i++) {
        const a = i * 1.18 + R(),
          el = [0.15, 1.1, -0.5, 0.65][i],
          n = [cos(a) * cos(el), sin(a) * cos(el), sin(el)];
        kegel(G, Q, m, n, rr * 1.12, 0, Z.kugel, mal(c, 0.62), c, { seg: 6, licht: 0.35, a0: R() * 6 });
      }
    },
    schale(G, Q, S, R, s, A, w) {
      // a bowl of petals (poppy, peony, rose, day lily): rings of single petals
      const e = S.L[S.L.length - 1],
        n = blick(S, R, A.schau ?? 0.45),
        r = A.kr * (0.85 + 0.3 * R());
      if (w === 'knospe') return knopf(G, Q, e, n, r * 0.3, r * 0.5, Z.voll, mal(lin(A.gruen), 1.05));
      if (w === 'sa') return knopf(G, Q, e, n, r * 0.22, r * 0.42, Z.kopf, lin(A.sc || '#8a7a55'));
      const c = eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.08),
        [U, V] = quer(n),
        ringe = A.ringe || [[5, 1, 0.75]];
      ringe.forEach(([m, rr, el], j) => {
        for (let i = 0; i < m; i++) {
          const a = ((i + j * 0.5) / m) * 2 * PI + S.az + (R() - 0.5) * 0.25,
            d = [0, 1, 2].map(t => U[t] * cos(a) + V[t] * sin(a)),
            q = [0, 1, 2].map(t => -U[t] * sin(a) + V[t] * cos(a)),
            b = r * rr * (A.pb || 0.95),
            E = el * (0.9 + 0.2 * R()),
            p1 = [0, 1, 2].map(t => e[t] + (d[t] * cos(E) + n[t] * sin(E)) * r * rr * 0.55),
            E2 = E - (A.pbogen ?? 0.5),
            p2 = [0, 1, 2].map(t => p1[t] + (d[t] * cos(E2) + n[t] * sin(E2)) * r * rr * 0.55),
            v0 = G.v;
          [e, p1, p2].forEach((p, t) => {
            const nn = [0, 1, 2].map(g => n[g] * 0.6 + d[g] * 0.25 * (t - 0.5) + (g === 2 ? 0.45 : 0)),
              l = hypot(...nn),
              f = misch(0.55 + 0.1 * j, 1, t / 2),
              cc = t === 0 && A.fleck ? lin(A.fleck) : mal(c, f),
              bb = b * [0.5, 1, 0.92][t],
              w0 = wiegen(Q, p[2]);
            for (const g of [-1, 1]) {
              const [u, v] = uv(Z.bbl, (g + 1) / 2, [0.02, 0.55, 1][t]);
              ecke(
                G,
                p[0] + (q[0] * g * bb) / 2,
                p[1] + (q[1] * g * bb) / 2,
                p[2] + (q[2] * g * bb) / 2,
                nn[0] / l,
                nn[1] / l,
                nn[2] / l,
                u,
                v,
                cc,
                1,
                w0
              );
            }
          });
          G.i.push(v0, v0 + 1, v0 + 2, v0 + 2, v0 + 1, v0 + 3, v0 + 2, v0 + 3, v0 + 4, v0 + 4, v0 + 3, v0 + 5);
        }
      });
      if (A.kc) knopf(G, Q, e, n, r * (A.km || 0.2), r * (A.kh || 0.2), Z.kopf, lin(A.kc));
    },
    stern(G, Q, S, R, s, A, w) {
      const e = S.L[S.L.length - 1];
      if (w !== 'bl') return;
      const c = eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.08),
        n = blick(S, R, A.schau ?? 0.6),
        r = A.kr * (0.85 + 0.3 * R());
      kegel(G, Q, e, n, r, -r * 0.22, Z.bl5, mal(c, A.mitte ?? 0.8), c, { seg: 5, a0: R() * 6 });
    },
    rispe(G, Q, S, R, s, A, w) {
      // a dome or a pointed plume of many small flowers (phlox, astilbe)
      const l = A.kl * (0.8 + 0.4 * R()),
        c =
          w === 'bl'
            ? eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.08)
            : w === 'sa'
              ? lin(A.sc || '#7d6248')
              : mal(lin(A.gruen), 1.15),
        m = A.stufen || 3;
      for (let i = 0; i < m; i++) {
        const t = i / m,
          p = S.ort(1 - (l / S.h) * (1 - t) * 0.8),
          r = A.kr * (1 - t * (A.spitz ?? 0.5)) * (w === 'bl' ? 1 : 0.7);
        kegel(
          G,
          Q,
          [p[0], p[1], p[2] + 0.01],
          blick(S, R, 0.3),
          r,
          r * 0.55,
          A.fein ? Z.feder : Z.dolde,
          mal(c, 0.86 + 0.14 * t),
          mal(c, 0.7),
          { seg: 6, a0: R() * 6, licht: 0.55 }
        );
      }
    },
    feder(G, Q, S, R, s, A, w) {
      if (w === 'knospe') return;
      const c = w === 'sa' ? lin(A.sc || '#cdb68c') : lin(A.fb),
        e = S.L[S.L.length - 1];
      kreuz(
        G,
        Q,
        e,
        S.auf,
        A.kl * (0.8 + 0.4 * R()),
        A.kr * 2,
        A.rispig ? Z.rispe : A.aehrig ? Z.korn : Z.feder,
        mal(c, 0.85),
        c,
        { a0: R() * 3, n: A.karten || 2 }
      );
    },
  };

  // stems with leaves and a head each (most perennials)
  function staude(G, Q, R, s, A, d) {
    const n = max(2, Math.round(A.n * d)),
      h = Q.H,
      gr = eigen(lin(A.gruen), R),
      gs = eigen(lin(A.spitzen || A.gruen), R),
      tr = s.tr,
      cg = welk(gr, tr),
      cs = welk(gs, tr),
      S = stengel(Q, R, n, A.fuss * (0.5 + 0.5 * s.g), h * (0.35 + 0.65 * s.g), A.neig ?? 0.3, {
        glieder: A.glieder || 2,
      }),
      bl = A.blatt;
    // leaves at the ground
    if (A.grund && tr < 0.98) {
      const g = A.grund,
        m = Math.round(g.n * d);
      for (let i = 0; i < m; i++) {
        const az = i * 2.399963 + R(),
          r = Q.B * 0.5 * R(),
          l = g.l * (0.7 + 0.5 * R()) * (0.4 + 0.6 * s.g) * (1 - tr * 0.4),
          el = (g.el ?? 1.0) * (0.75 + 0.5 * R());
        blattMitStiel(G, Q, R, Q.x + cos(az) * r * 0.4, Q.y + sin(az) * r * 0.4, Q.z, az, el, l, g, cg, cs, d);
      }
    }
    S.forEach((q, i) => {
      if (A.kahl !== true)
        stiel(G, Q, q.L, A.dick || 0.004, (A.dick || 0.004) * 0.6, welk(farbe(gr, lin(A.stielc || A.gruen), 0.7), tr));
      if (bl && tr < 0.85) {
        const m = max(1, Math.round(bl.n * (0.7 + 0.3 * d)));
        for (let j = 0; j < m; j++) {
          const t = misch(bl.von ?? 0.08, bl.bis ?? 0.86, (j + R() * 0.6) / m),
            p = q.ort(t),
            f = 1 - (bl.klein ?? 0.45) * t,
            paar = bl.paar ? 2 : 1;
          for (let g = 0; g < paar; g++) {
            const az = q.az + j * (bl.paar ? 1.5708 : 2.399963) + g * PI + (R() - 0.5) * 0.5;
            band(
              G,
              Q,
              p[0],
              p[1],
              p[2],
              az,
              (bl.el ?? 0.55) + (R() - 0.5) * 0.5 - tr * 0.9,
              bl.l * f * (0.8 + 0.4 * R()) * (0.5 + 0.5 * s.g),
              bl.b * f,
              bl.seg || 2,
              (bl.bogen ?? 0.8) + tr * 0.6,
              Z[bl.z || 'blatt'],
              mal(cg, 0.92),
              cs,
              { dreh: (R() - 0.5) * 0.7 }
            );
          }
        }
      }
      // what stands at its end: in bloom, still a bud, or in seed
      const u = R(),
        K = KOPF[A.kopf];
      if (!K || s.g < 0.55) return;
      if (u < s.bl) K(G, Q, q, R, s, A, 'bl');
      else if (s.sa > 0 && (R() < s.sa || tr > 0.6)) K(G, Q, q, R, s, A, 'sa');
      else if (s.bl > 0.04 || (A.knospen && s.g > 0.8 && s.sa === 0 && tr < 0.3)) K(G, Q, q, R, s, A, 'knospe');
    });
  }
  // a leaf on its own stalk (cranesbill, lady's mantle, plantain lily, lettuce without a stalk)
  function blattMitStiel(G, Q, R, x, y, z, az, el, l, g, cg, cs, d) {
    let p = [x, y, z],
      e = el;
    if (g.stiel) {
      const ls = l * g.stiel,
        L = [p];
      for (let i = 1; i <= 2; i++) {
        const t = i / 2;
        L.push([
          x + cos(az) * cos(el) * ls * t * (0.8 + 0.3 * t),
          y + sin(az) * cos(el) * ls * t * (0.8 + 0.3 * t),
          z + sin(el) * ls * t,
        ]);
      }
      stiel(G, Q, L, g.sd || 0.0025, (g.sd || 0.0025) * 0.7, g.sc ? lin(g.sc) : cg);
      p = L[2];
      e = g.haengt ?? el * 0.35;
    }
    const lb = g.stiel ? l * (1 - g.stiel * 0.35) : l;
    band(
      G,
      Q,
      p[0],
      p[1],
      p[2],
      az + (R() - 0.5) * 0.4,
      e,
      lb,
      lb * g.b,
      g.seg || 2,
      g.bogen ?? 0.7,
      Z[g.z || 'blatt'],
      mal(cg, 0.95),
      cs,
      { dreh: (R() - 0.5) * (g.dreh ?? 0.6), flach: g.flach }
    );
  }
  // a rounded bush of sprigs (lavender, catmint, thyme, rosemary, a rose), its flowers over it
  function busch(G, Q, R, s, A, d) {
    const z = A.zweige,
      n = Math.round(z.n * d),
      gr = eigen(lin(A.gruen), R),
      gs = eigen(lin(A.spitzen || A.gruen), R),
      tr = s.tr,
      hh = Q.H * (0.45 + 0.55 * s.g) * (z.hoch ?? 1);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        az = i * 2.399963 + R() * 0.5,
        el = misch(1.45, z.tief ?? 0.12, pow(u, 0.8)) + (R() - 0.5) * 0.25,
        l = z.l * (0.75 + 0.45 * R()) * (0.5 + 0.5 * s.g),
        // where the sprig begins: inside the bush, so that its end lies on a flattened half ball
        r = Q.B * (0.72 + 0.3 * R()) * (el < 0.4 ? 0.92 : 1),
        ex = Q.x + cos(az) * cos(el) * r,
        ey = Q.y + sin(az) * cos(el) * r,
        ez = Q.z + 0.02 + sin(max(0, el)) * hh * (0.85 + 0.25 * R()),
        x = ex - cos(az) * cos(el) * l * 0.85,
        y = ey - sin(az) * cos(el) * l * 0.85,
        zz = max(Q.z, ez - sin(max(0.25, el)) * l * 0.85);
      band(
        G,
        Q,
        x,
        y,
        zz,
        az,
        max(0.2, el),
        l,
        l * z.b,
        z.seg || 2,
        z.bogen ?? 0.35,
        Z[z.z || 'zweig'],
        welk(mal(gr, 0.85), tr),
        welk(gs, tr),
        { dreh: (R() - 0.5) * 1.6, flach: 0.3 }
      );
    }
    if (!A.kopf || s.g < 0.55) return;
    const m = Math.round(A.n * d),
      K = KOPF[A.kopf];
    for (let i = 0; i < m; i++) {
      const u = R(),
        in_ = R() < s.bl,
        sa = !in_ && s.sa > 0 && R() < s.sa;
      if (!in_ && !sa) {
        R();
        continue;
      }
      const az = i * 2.399963 + R() * 0.8,
        el = misch(1.5, A.tief ?? 0.45, sqrt(u)),
        x = Q.x + cos(az) * cos(el) * Q.B * 0.82,
        y = Q.y + sin(az) * cos(el) * Q.B * 0.82,
        z0 = Q.z + sin(el) * hh * 0.82,
        lg = (A.stl || 0.12) * (0.75 + 0.5 * R()),
        dx = cos(az) * cos(el) * 0.75,
        dy = sin(az) * cos(el) * 0.75,
        q = hypot(dx, dy, 1),
        D = [dx / q, dy / q, 1 / q],
        ort = t => [x + D[0] * lg * t, y + D[1] * lg * t, z0 + D[2] * lg * t],
        S = { L: [ort(0), ort(0.5), ort(1)], az, h: lg, ort, auf: D, s: u };
      if (lg > 0.04) stiel(G, Q, [S.L[0], S.L[2]], A.dick || 0.0022, 0.0015, sa ? STROH : mal(gs, 1));
      K(G, Q, S, R, s, A, in_ ? 'bl' : 'sa');
    }
  }
  // a clump of grass: blades arching out of a tight foot, its heads on stems above it
  function gras(G, Q, R, s, A, d) {
    const n = Math.round(A.halme * d),
      gr = eigen(lin(A.gruen), R, 0.1),
      gs = eigen(lin(A.spitzen || A.gruen), R, 0.1),
      tr = s.tr;
    for (let i = 0; i < n; i++) {
      const az = i * 2.399963 + R() * 0.8,
        u = R(),
        r = A.fuss * sqrt(u),
        l = Q.H * (A.lang ?? 1) * (0.62 + 0.5 * R()) * (0.3 + 0.7 * s.g),
        el = misch(1.52, A.steil ?? 1.0, u) + (R() - 0.5) * 0.12,
        c = R() < 0.12 ? 0.55 : 0;
      band(
        G,
        Q,
        Q.x + cos(az) * r,
        Q.y + sin(az) * r,
        Q.z,
        az + (R() - 0.5) * 0.7,
        el,
        l,
        A.breit * (0.75 + 0.5 * R()),
        l > 0.5 ? 4 : 3,
        (A.bogen ?? 1.3) * (0.7 + 0.6 * R()),
        Z[A.riemen ? 'halm2' : 'halm'],
        welk(gr, max(tr, c * 0.6), STROH),
        welk(gs, max(tr, c), STROH),
        { dreh: (R() - 0.5) * 0.9, flach: 0.35 }
      );
    }
    if (!A.kopf || (s.bl <= 0 && s.sa <= 0)) return;
    const S = stengel(Q, R, Math.round(A.n * d), A.fuss * 0.7, Q.H * (A.ueber ?? 1.1), A.neig ?? 0.22, { glieder: 3 });
    for (const q of S) {
      const w = R() < s.sa || tr > 0.5 ? 'sa' : R() < s.bl ? 'bl' : null;
      if (!w) continue;
      stiel(G, Q, q.L, A.dick || 0.0025, 0.0015, w === 'sa' ? mal(STROH, 0.9) : farbe(gr, STROH, 0.35));
      KOPF[A.kopf](G, Q, q, R, s, A, w);
    }
  }
  // leaves out of one point, lying or standing round it (plantain lily, lettuce, cabbage, coral bells, fern)
  function rosette(G, Q, R, s, A, d) {
    const g = A.grund,
      n = max(4, Math.round(g.n * d)),
      gr = eigen(lin(A.gruen), R),
      gs = eigen(lin(A.spitzen || A.gruen), R),
      tr = s.tr;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, // from the middle outwards
        az = i * 2.399963 + (R() - 0.5) * 0.5,
        el = misch(g.innen ?? 1.35, g.aussen ?? 0.45, u) + (R() - 0.5) * 0.15,
        l = g.l * misch(g.mitte ?? 0.65, 1, u) * (0.85 + 0.3 * R()) * (0.35 + 0.65 * s.g),
        r = (g.r0 ?? 0.02) * u;
      blattMitStiel(
        G,
        Q,
        R,
        Q.x + cos(az) * r,
        Q.y + sin(az) * r,
        Q.z,
        az,
        el - tr * 0.6,
        l,
        g,
        welk(mal(gr, 0.95), tr),
        welk(gs, tr),
        d
      );
    }
    if (A.kopf && s.g > 0.6 && (s.bl > 0.02 || s.sa > 0.02)) {
      const S = stengel(Q, R, max(1, Math.round(A.n * d)), A.fuss || 0.05, Q.H * (A.ueber ?? 1), A.neig ?? 0.2, {
        glieder: 3,
      });
      for (const q of S) {
        const w = R() < s.bl ? 'bl' : R() < s.sa ? 'sa' : null;
        if (!w) continue;
        stiel(G, Q, q.L, A.dick || 0.003, 0.002, w === 'sa' ? TROCKEN : farbe(gr, lin(A.stielc || A.gruen), 0.8));
        KOPF[A.kopf](G, Q, q, R, s, A, w);
      }
    }
  }
  // a low cushion that hugs the ground and creeps over the edge: a dome of tiny leaves, flowers dotted over it
  function polster(G, Q, R, s, A, d) {
    const gr = eigen(lin(A.gruen), R),
      gs = eigen(lin(A.spitzen || A.gruen), R),
      n = Math.round((A.karten || 16) * d),
      h = Q.H,
      b = Q.B;
    for (let i = 0; i < n; i++) {
      const u = sqrt((i + 0.3) / n),
        az = i * 2.399963 + R() * 0.4,
        r = b * u * 0.86,
        x = Q.x + cos(az) * r,
        y = Q.y + sin(az) * r,
        z = Q.z + h * (1 - u * u) * 0.9 + 0.012,
        k = u * 0.9,
        nn = [cos(az) * k, sin(az) * k, 1 - 0.45 * u],
        l = hypot(...nn),
        c = mal(farbe(gr, gs, R()), 0.72 + 0.28 * (1 - u) + 0.1 * R());
      kegel(
        G,
        Q,
        [x, y, z],
        [nn[0] / l, nn[1] / l, nn[2] / l],
        b * (0.42 + 0.14 * R()),
        0.012 + h * 0.14,
        Z.polster,
        c,
        mal(c, 0.72),
        { seg: 6, a0: R() * 6, licht: 0.35 }
      );
      // sprigs sticking out of it
      if (A.zweig && i % 2 === 0)
        band(G, Q, x, y, z, az + R(), 0.9, h * 0.9 + 0.03, (h * 0.9 + 0.03) * 0.5, 1, 0.3, Z[A.zweig], gr, gs, {
          flach: 0.2,
        });
    }
    if (s.bl > 0.02 || s.sa > 0.3) {
      const m = Math.round(A.n * d * s.bl);
      for (let i = 0; i < m; i++) {
        const u = sqrt(R()),
          az = R() * 6.2832,
          x = Q.x + cos(az) * b * u * 0.95,
          y = Q.y + sin(az) * b * u * 0.95,
          z = Q.z + h * (1 - u * u) * 0.9 + 0.02 + (A.stl || 0.02) * (0.6 + 0.8 * R()),
          c = eigen(lin(A.farben ? A.farben[floor(R() * A.farben.length)] : A.fb), R, 0.1),
          t = [cos(az) * u * 0.6 + (R() - 0.5) * 0.5, sin(az) * u * 0.6 + (R() - 0.5) * 0.5, 1],
          l = hypot(...t),
          r = A.kr * (0.8 + 0.4 * R());
        kegel(G, Q, [x, y, z], [t[0] / l, t[1] / l, 1 / l], r, r * 0.15, A.buesch ? Z.dolde : Z.bl5, mal(c, 0.85), c, {
          seg: 5,
          a0: R() * 6,
          licht: 0.6,
        });
      }
    }
  }
  const BAU = { staude, busch, gras, rosette, polster };

  // ------------------------------------------------ the kinds ------------------------------------------------
  // h: height at its best (m), b: spread (m); weich: how the wind takes it; the colours of a photo taken in daylight, not of a paint box
  const ARTEN = {
    // ---- tall, behind or in the middle ----
    rittersporn: {
      h: 1.45,
      b: 0.6,
      bau: 'staude',
      n: 9,
      fuss: 0.13,
      neig: 0.07,
      dick: 0.0055,
      glieder: 3,
      gruen: '#4d6b32',
      spitzen: '#6c8a45',
      kopf: 'aehre',
      gross: true,
      kr: 0.036,
      kl: 0.46,
      karten: 3,
      farben: ['#4a62c2', '#5a53b4', '#7f9bdc', '#4a62c2'],
      sc: '#7c6a48',
      blatt: { z: 'rund', n: 6, l: 0.15, b: 0.15, von: 0.04, bis: 0.62, el: 0.5, klein: 0.5 },
      zeit: {
        auf: [95, 160],
        bl: [
          [160, 195],
          [240, 262, 0.35],
        ],
        sa: [200, 235],
        ab: [285, 315],
        wi: 'weg',
      },
    },
    eisenkraut: {
      h: 1.25,
      b: 0.45,
      bau: 'staude',
      n: 7,
      fuss: 0.06,
      neig: 0.3,
      glieder: 3,
      gruen: '#4f6a36',
      kopf: 'dolde',
      kr: 0.034,
      neben: 2,
      fb: '#7a52a8',
      kc: '#5b4a68',
      sc: '#5e4a3c',
      blatt: { z: 'blatt', n: 4, l: 0.11, b: 0.02, bis: 0.6, paar: true },
      zeit: { auf: [115, 190], bl: [[185, 290]], sa: [292, 366], ab: [300, 325], wi: 'steht' },
      weich: 1.5,
    },
    chinaschilf: {
      h: 1.7,
      b: 0.95,
      bau: 'gras',
      halme: 120,
      fuss: 0.13,
      breit: 0.016,
      steil: 0.98,
      bogen: 1.45,
      gruen: '#4a6a2c',
      spitzen: '#7d9a4a',
      kopf: 'feder',
      n: 11,
      kl: 0.3,
      kr: 0.05,
      ueber: 1.12,
      fb: '#a8685a',
      sc: '#d8c7a4',
      karten: 3,
      dick: 0.0035,
      zeit: { auf: [110, 200], bl: [[242, 280]], sa: [278, 366], ab: [285, 325], wi: 'steht' },
      weich: 1.2,
      dicht: 0.55,
    },
    reitgras: {
      h: 1.45,
      b: 0.6,
      bau: 'gras',
      halme: 95,
      fuss: 0.11,
      breit: 0.008,
      lang: 0.62,
      steil: 1.25,
      bogen: 0.75,
      gruen: '#53742f',
      spitzen: '#88a04f',
      kopf: 'feder',
      n: 26,
      kl: 0.26,
      kr: 0.02,
      ueber: 1.0,
      neig: 0.1,
      fb: '#a98b6a',
      sc: '#c9a968',
      zeit: { auf: [75, 140], bl: [[165, 195]], sa: [192, 366], ab: [290, 330], wi: 'steht' },
      dicht: 0.5,
    },
    phlox: {
      h: 0.95,
      b: 0.45,
      bau: 'staude',
      n: 11,
      fuss: 0.1,
      neig: 0.14,
      dick: 0.0045,
      gruen: '#456a31',
      spitzen: '#5f8a42',
      kopf: 'rispe',
      kl: 0.14,
      kr: 0.07,
      farben: ['#d977a8', '#f1ecec', '#c9528c', '#d977a8'],
      sc: '#7d6248',
      blatt: { z: 'blatt', n: 7, l: 0.12, b: 0.03, paar: true, bis: 0.84 },
      zeit: { auf: [92, 175], bl: [[188, 250]], sa: [255, 285], ab: [285, 315], wi: 'weg' },
    },
    sonnenhut_rot: {
      h: 0.9,
      b: 0.45,
      bau: 'staude',
      n: 9,
      fuss: 0.08,
      neig: 0.22,
      dick: 0.0045,
      gruen: '#45602e',
      spitzen: '#5c7a3c',
      kopf: 'korb',
      breit: true,
      kr: 0.055,
      hang: 0.03,
      fb: '#c25f92',
      kc: '#a5532a',
      km: 0.36,
      kh: 0.42,
      sc: '#2f221a',
      schau: 0.3,
      knospen: true,
      blatt: { z: 'blatt', n: 3, l: 0.15, b: 0.045, bis: 0.6, el: 0.4 },
      grund: { z: 'blatt', n: 12, l: 0.26, b: 0.24, el: 0.95, bogen: 1.0 },
      zeit: { auf: [100, 175], bl: [[190, 255]], sa: [250, 366], ab: [285, 320], wi: 'steht' },
    },
    rose: {
      h: 0.95,
      b: 0.75,
      bau: 'busch',
      gruen: '#355427',
      spitzen: '#5d7a3a',
      zweige: { z: 'zweig', n: 120, l: 0.17, b: 0.66, tief: -0.15, bogen: 0.7 },
      kopf: 'schale',
      n: 26,
      stl: 0.09,
      tief: 0.2,
      kr: 0.045,
      farben: ['#e2a0b2', '#d98299', '#ecc0c8'],
      ringe: [
        [5, 1, 0.35],
        [5, 0.78, 0.75],
        [4, 0.5, 1.15],
      ],
      pb: 0.98,
      pbogen: 0.35,
      kc: '#d8b24a',
      km: 0.14,
      kh: 0.12,
      sc: '#a5432a',
      schau: 0.7,
      zeit: {
        auf: [92, 145],
        bl: [
          [156, 200],
          [215, 290, 0.55],
        ],
        sa: [270, 366],
        ab: [300, 330],
        wi: 'weg',
      },
      weich: 0.5,
    },
    // ---- the middle ----
    salbei: {
      h: 0.5,
      b: 0.45,
      bau: 'staude',
      n: 26,
      fuss: 0.12,
      neig: 0.42,
      dick: 0.0026,
      gruen: '#566f40',
      spitzen: '#6f8a52',
      kopf: 'aehre',
      kr: 0.013,
      kl: 0.17,
      fb: '#5a3f9e',
      spitze: '#7a56b8',
      sc: '#6b5148',
      stielc: '#5a4668',
      blatt: { z: 'oval', n: 4, l: 0.075, b: 0.026, bis: 0.5, paar: true },
      grund: { z: 'oval', n: 12, l: 0.13, b: 0.36, el: 0.6, bogen: 0.8 },
      zeit: {
        auf: [88, 145],
        bl: [
          [143, 188],
          [238, 268, 0.6],
        ],
        sa: [190, 230],
        ab: [290, 320],
        wi: 'weg',
      },
    },
    katzenminze: {
      h: 0.42,
      b: 0.6,
      bau: 'busch',
      gruen: '#7d8f70',
      spitzen: '#94a583',
      zweige: { z: 'zweig', n: 84, l: 0.19, b: 0.42, tief: 0.12, bogen: 0.5, hoch: 0.72 },
      kopf: 'aehre',
      n: 46,
      stl: 0.1,
      tief: 0.15,
      kr: 0.015,
      kl: 0.13,
      fb: '#7f82c6',
      spitze: '#9b98d8',
      sc: '#8d8570',
      zeit: {
        auf: [85, 140],
        bl: [
          [140, 192],
          [232, 262, 0.55],
        ],
        sa: [194, 228],
        ab: [295, 325],
        wi: 'weg',
      },
    },
    margerite: {
      h: 0.7,
      b: 0.42,
      bau: 'staude',
      n: 17,
      fuss: 0.1,
      neig: 0.3,
      dick: 0.0028,
      gruen: '#456531',
      spitzen: '#5c7d40',
      kopf: 'korb',
      kr: 0.036,
      fb: '#f3f1e8',
      kc: '#e0ac22',
      km: 0.32,
      kh: 0.14,
      sc: '#6b5637',
      schau: 0.55,
      knospen: true,
      blatt: { z: 'blatt', n: 5, l: 0.075, b: 0.016, bis: 0.75 },
      grund: { z: 'oval', n: 12, l: 0.12, b: 0.3, el: 0.7 },
      zeit: {
        auf: [80, 150],
        bl: [
          [149, 196],
          [235, 255, 0.3],
        ],
        sa: [198, 225],
        ab: [295, 325],
        wi: 'weg',
      },
      weich: 1.3,
    },
    schafgarbe: {
      h: 0.65,
      b: 0.45,
      bau: 'staude',
      n: 13,
      fuss: 0.11,
      neig: 0.24,
      dick: 0.0032,
      gruen: '#6d8253',
      spitzen: '#8a9c69',
      kopf: 'dolde',
      kr: 0.05,
      farben: ['#dcb93a', '#e2c65a', '#dcb93a'],
      kc: '#a9ad72',
      sc: '#6e4f33',
      blatt: { z: 'fieder', n: 4, l: 0.13, b: 0.05, bis: 0.75 },
      grund: { z: 'fieder', n: 14, l: 0.19, b: 0.3, el: 0.85 },
      zeit: { auf: [85, 155], bl: [[165, 232]], sa: [234, 366], ab: [290, 320], wi: 'steht' },
    },
    sonnenhut_gelb: {
      h: 0.65,
      b: 0.42,
      bau: 'staude',
      n: 18,
      fuss: 0.11,
      neig: 0.26,
      dick: 0.0032,
      gruen: '#3f5c2b',
      spitzen: '#58783a',
      kopf: 'korb',
      breit: true,
      kr: 0.036,
      hang: 0.008,
      fb: '#e6ae1c',
      kc: '#2b1c14',
      km: 0.3,
      kh: 0.3,
      sc: '#1f1610',
      schau: 0.5,
      knospen: true,
      blatt: { z: 'blatt', n: 4, l: 0.1, b: 0.032, bis: 0.75 },
      grund: { z: 'oval', n: 14, l: 0.16, b: 0.4, el: 0.7 },
      zeit: { auf: [98, 180], bl: [[200, 276]], sa: [272, 366], ab: [285, 320], wi: 'steht' },
    },
    fetthenne: {
      h: 0.48,
      b: 0.45,
      bau: 'staude',
      n: 13,
      fuss: 0.1,
      neig: 0.2,
      dick: 0.006,
      gruen: '#86a07a',
      spitzen: '#a3b88f',
      kopf: 'dolde',
      kr: 0.062,
      fb: '#b8616f',
      kc: '#a5b98a',
      sc: '#6a2f22',
      knospen: true,
      blatt: { z: 'oval', n: 8, l: 0.062, b: 0.036, paar: true, el: 0.35, bogen: 0.2, klein: 0.1, bis: 0.9 },
      zeit: { auf: [80, 165], bl: [[234, 285]], sa: [284, 366], ab: [285, 318], wi: 'steht' },
      weich: 0.4,
    },
    aster: {
      h: 0.75,
      b: 0.5,
      bau: 'staude',
      n: 15,
      fuss: 0.1,
      neig: 0.3,
      dick: 0.003,
      gruen: '#4a6535',
      spitzen: '#637f45',
      kopf: 'korb',
      kr: 0.026,
      farben: ['#8a7cc4', '#a08ed2', '#8a7cc4'],
      kc: '#d8a62a',
      km: 0.28,
      kh: 0.14,
      sc: '#8d7a5e',
      schau: 0.5,
      knospen: true,
      strauss: 4,
      blatt: { z: 'blatt', n: 8, l: 0.06, b: 0.013, bis: 0.86 },
      zeit: { auf: [95, 200], bl: [[224, 292]], sa: [296, 366], ab: [298, 325], wi: 'steht' },
    },
    pfingstrose: {
      h: 0.8,
      b: 0.75,
      bau: 'staude',
      n: 9,
      fuss: 0.13,
      neig: 0.42,
      dick: 0.006,
      gruen: '#365a2c',
      spitzen: '#4f7538',
      kopf: 'schale',
      kr: 0.075,
      farben: ['#d56a93', '#e7a9bd', '#d56a93'],
      ringe: [
        [6, 1, 0.3],
        [6, 0.85, 0.7],
        [6, 0.6, 1.05],
        [4, 0.38, 1.3],
      ],
      pb: 0.9,
      pbogen: 0.3,
      sc: '#6b5a3a',
      schau: 0.75,
      knospen: true,
      blatt: { z: 'fieder', n: 7, l: 0.24, b: 0.2, von: 0.18, bis: 0.92, el: 0.35, klein: 0.2 },
      zeit: { auf: [85, 140], bl: [[142, 170]], sa: [172, 215], ab: [270, 300], wi: 'weg' },
      weich: 0.4,
    },
    tuerkenmohn: {
      h: 0.8,
      b: 0.55,
      bau: 'staude',
      n: 8,
      fuss: 0.09,
      neig: 0.3,
      dick: 0.0042,
      gruen: '#66805a',
      spitzen: '#829a6c',
      kopf: 'schale',
      kr: 0.07,
      farben: ['#d8432a', '#dc5a34', '#d8432a'],
      ringe: [
        [4, 1.05, 0.45],
        [3, 0.85, 0.85],
      ],
      pb: 1.25,
      pbogen: 0.35,
      fleck: '#24161c',
      kc: '#2a1a22',
      km: 0.24,
      kh: 0.22,
      sc: '#8f8060',
      schau: 0.5,
      knospen: true,
      grund: { z: 'fieder', n: 16, l: 0.32, b: 0.3, el: 0.85, bogen: 0.9 },
      zeit: { auf: [75, 140], bl: [[142, 172]], sa: [170, 205], ab: [200, 228], wi: 'weg' },
      weich: 1.2,
    },
    taglilie: {
      h: 0.75,
      b: 0.65,
      bau: 'gras',
      halme: 46,
      riemen: true,
      fuss: 0.08,
      breit: 0.024,
      lang: 0.78,
      steil: 0.92,
      bogen: 1.6,
      gruen: '#4f752f',
      spitzen: '#7d9d48',
      kopf: 'schale',
      n: 9,
      ueber: 1.0,
      neig: 0.25,
      dick: 0.0045,
      kr: 0.06,
      farben: ['#e08a2c', '#e3a83c', '#c9562c'],
      ringe: [
        [3, 1.05, 0.65],
        [3, 1, 0.75],
      ],
      pb: 0.42,
      pbogen: 0.75,
      schau: 1.1,
      sc: '#7e6a45',
      zeit: { auf: [82, 150], bl: [[176, 224]], sa: [226, 260], ab: [285, 315], wi: 'weg' },
    },
    lampenputzer: {
      h: 0.75,
      b: 0.7,
      bau: 'gras',
      halme: 105,
      fuss: 0.09,
      breit: 0.007,
      lang: 0.95,
      steil: 0.95,
      bogen: 1.7,
      gruen: '#5b7834',
      spitzen: '#8ea556',
      kopf: 'feder',
      n: 20,
      kl: 0.12,
      kr: 0.02,
      ueber: 0.98,
      neig: 0.55,
      fb: '#8d6f62',
      sc: '#c4ab84',
      zeit: { auf: [108, 190], bl: [[218, 270]], sa: [262, 366], ab: [285, 320], wi: 'steht' },
      dicht: 0.5,
    },
    federgras: {
      h: 0.5,
      b: 0.45,
      bau: 'gras',
      halme: 90,
      fuss: 0.05,
      breit: 0.0032,
      lang: 1,
      steil: 1.12,
      bogen: 1.35,
      gruen: '#7f9450',
      spitzen: '#bcb476',
      kopf: 'feder',
      n: 26,
      kl: 0.2,
      kr: 0.02,
      ueber: 1.0,
      neig: 0.5,
      fb: '#cdbb86',
      sc: '#d6c08e',
      zeit: { auf: [80, 140], bl: [[150, 200]], sa: [185, 366], ab: [270, 330], wi: 'steht' },
      weich: 2,
      dicht: 0.4,
    },
    zierlauch: {
      h: 0.95,
      b: 0.3,
      bau: 'rosette',
      gruen: '#7f9a72',
      spitzen: '#a3b183',
      grund: { z: 'halm2', n: 7, l: 0.34, b: 0.13, innen: 1.1, aussen: 0.5, bogen: 1.3, seg: 3 },
      kopf: 'kugel',
      n: 1,
      fuss: 0.01,
      ueber: 1,
      neig: 0.12,
      dick: 0.005,
      kr: 0.055,
      fb: '#8455a0',
      sc: '#b09c6a',
      stielc: '#7f9a5c',
      zeit: { auf: [65, 118], bl: [[134, 172]], sa: [172, 235], ab: [170, 236], wi: 'weg' },
      weich: 0.8,
    },
    // ---- the edge ----
    lavendel: {
      h: 0.45,
      b: 0.5,
      bau: 'busch',
      gruen: '#7c8a70',
      spitzen: '#98a58a',
      zweige: { z: 'nadel', n: 120, l: 0.17, b: 0.4, tief: 0.22, bogen: 0.12, hoch: 0.62 },
      kopf: 'aehre',
      n: 62,
      stl: 0.19,
      tief: 0.35,
      kr: 0.009,
      kl: 0.055,
      fb: '#6f5bb0',
      spitze: '#8a74c4',
      sc: '#8e8478',
      dick: 0.0016,
      zeit: { auf: [80, 150], bl: [[172, 218]], sa: [218, 240], ab: [400, 401], wi: 'gruen' },
      weich: 0.8,
    },
    storchschnabel: {
      h: 0.38,
      b: 0.6,
      bau: 'staude',
      n: 24,
      fuss: 0.13,
      neig: 0.75,
      dick: 0.0018,
      gruen: '#4b6d38',
      spitzen: '#64884a',
      kopf: 'stern',
      kr: 0.027,
      farben: ['#7570c4', '#8a7fd0', '#7570c4'],
      mitte: 1.25,
      schau: 0.6,
      grund: { z: 'rund', n: 44, l: 0.17, b: 0.72, el: 1.0, stiel: 0.8, haengt: 0.3, bogen: 0.45, flach: 0.3 },
      zeit: { auf: [85, 140], bl: [[150, 285, 0.75]], ab: [298, 325], wi: 'weg' },
    },
    frauenmantel: {
      h: 0.36,
      b: 0.55,
      bau: 'staude',
      n: 30,
      fuss: 0.12,
      neig: 0.7,
      dick: 0.0018,
      gruen: '#6f8c4c',
      spitzen: '#8ea862',
      kopf: 'dolde',
      kr: 0.03,
      neben: 2,
      fb: '#b9c052',
      kc: '#9db257',
      sc: '#8c7a4c',
      grund: { z: 'rund', n: 34, l: 0.17, b: 0.86, el: 0.85, stiel: 0.75, haengt: 0.35, bogen: 0.35, flach: 0.3 },
      zeit: { auf: [80, 135], bl: [[152, 200]], sa: [202, 235], ab: [298, 325], wi: 'weg' },
    },
    purpurgloeckchen: {
      h: 0.45,
      b: 0.42,
      bau: 'rosette',
      gruen: '#5a2c38',
      spitzen: '#83444a',
      grund: {
        z: 'rund',
        n: 30,
        l: 0.15,
        b: 0.9,
        innen: 1.2,
        aussen: 0.35,
        stiel: 0.75,
        haengt: 0.25,
        bogen: 0.35,
        r0: 0.03,
        flach: 0.3,
      },
      kopf: 'rispe',
      n: 7,
      fuss: 0.05,
      ueber: 1.05,
      neig: 0.25,
      kl: 0.12,
      kr: 0.018,
      spitz: 0.5,
      stufen: 4,
      fb: '#e8dcd2',
      sc: '#7a5a48',
      stielc: '#6b3a40',
      dick: 0.0018,
      zeit: { auf: [75, 130], bl: [[155, 205]], sa: [206, 230], ab: [400, 401], wi: 'gruen' },
    },
    blauschwingel: {
      h: 0.26,
      b: 0.3,
      bau: 'gras',
      halme: 80,
      fuss: 0.05,
      breit: 0.0035,
      lang: 0.85,
      steil: 0.8,
      bogen: 0.75,
      gruen: '#6d8a8c',
      spitzen: '#97b0ae',
      kopf: 'feder',
      n: 9,
      kl: 0.05,
      kr: 0.009,
      ueber: 1.25,
      neig: 0.3,
      fb: '#a9a27c',
      sc: '#c2b084',
      aehrig: true,
      zeit: { auf: [80, 130], bl: [[150, 178]], sa: [176, 235], ab: [400, 401], wi: 'gruen' },
      dicht: 0.5,
    },
    thymian: {
      h: 0.09,
      b: 0.42,
      bau: 'polster',
      karten: 18,
      n: 70,
      gruen: '#54683c',
      spitzen: '#718550',
      zweig: 'zweig',
      kr: 0.017,
      stl: 0.018,
      buesch: true,
      farben: ['#b57ab0', '#c793c0'],
      zeit: { auf: [75, 120], bl: [[160, 212]], ab: [400, 401], wi: 'gruen' },
      weich: 0.1,
    },
    steinkraut: {
      h: 0.16,
      b: 0.45,
      bau: 'polster',
      karten: 18,
      n: 80,
      gruen: '#7f8f68',
      spitzen: '#98a67c',
      zweig: 'zweig',
      kr: 0.022,
      stl: 0.03,
      buesch: true,
      fb: '#e2c22c',
      zeit: { auf: [70, 110], bl: [[108, 146]], ab: [400, 401], wi: 'gruen' },
      weich: 0.15,
    },
    wolfsmilch: {
      h: 0.38,
      b: 0.42,
      bau: 'staude',
      n: 20,
      fuss: 0.1,
      neig: 0.42,
      dick: 0.0032,
      gruen: '#5b7a3c',
      spitzen: '#86a04a',
      kopf: 'dolde',
      kr: 0.04,
      fb: '#cfc636',
      kc: '#a0b04c',
      sc: '#96834e',
      blatt: { z: 'blatt', n: 9, l: 0.05, b: 0.015, el: 0.3 },
      zeit: { auf: [78, 118], bl: [[112, 160]], sa: [162, 200], ab: [290, 318], wi: 'weg' },
    },
    // ---- a hay meadow: single stems among the grass ----
    w_mohn: {
      h: 0.58,
      b: 0.16,
      bau: 'staude',
      n: 3,
      fuss: 0.03,
      neig: 0.3,
      dick: 0.0017,
      gruen: '#5a7440',
      spitzen: '#71894f',
      kopf: 'schale',
      kr: 0.038,
      farben: ['#cf2f1c', '#d63f26', '#c22a1c'],
      ringe: [[4, 1, 0.5]],
      pb: 1.35,
      pbogen: 0.45,
      kc: '#22181c',
      km: 0.24,
      kh: 0.24,
      sc: '#9a8a5e',
      schau: 0.55,
      knospen: true,
      blatt: { z: 'fieder', n: 2, l: 0.12, b: 0.05, bis: 0.45 },
      zeit: { auf: [90, 145], bl: [[146, 205, 0.8]], sa: [190, 240], ab: [215, 250], wi: 'weg' },
      weich: 1.8,
    },
    w_kornblume: {
      h: 0.6,
      b: 0.16,
      bau: 'staude',
      n: 4,
      fuss: 0.03,
      neig: 0.28,
      dick: 0.0017,
      gruen: '#6a8068',
      spitzen: '#829678',
      kopf: 'korb',
      kr: 0.021,
      fb: '#3f5fc4',
      kc: '#4a3a8c',
      km: 0.36,
      kh: 0.3,
      sc: '#8d7c5a',
      schau: 0.45,
      knospen: true,
      blatt: { z: 'halm', n: 4, l: 0.11, b: 0.006, bis: 0.75, el: 0.9 },
      zeit: { auf: [90, 148], bl: [[148, 225, 0.85]], sa: [215, 260], ab: [235, 265], wi: 'weg' },
      weich: 1.7,
    },
    w_margerite: {
      h: 0.52,
      b: 0.16,
      bau: 'staude',
      n: 3,
      fuss: 0.03,
      neig: 0.22,
      dick: 0.0016,
      gruen: '#4c6a34',
      spitzen: '#64823f',
      kopf: 'korb',
      kr: 0.025,
      fb: '#f4f2ea',
      kc: '#dfa922',
      km: 0.33,
      kh: 0.13,
      sc: '#7a6540',
      schau: 0.45,
      knospen: true,
      blatt: { z: 'blatt', n: 3, l: 0.05, b: 0.011, bis: 0.6 },
      zeit: {
        auf: [85, 145],
        bl: [
          [145, 192, 0.9],
          [235, 258, 0.35],
        ],
        sa: [190, 235],
        ab: [240, 280],
        wi: 'weg',
      },
      weich: 1.7,
    },
    w_schafgarbe: {
      h: 0.5,
      b: 0.16,
      bau: 'staude',
      n: 3,
      fuss: 0.03,
      neig: 0.16,
      dick: 0.0021,
      gruen: '#566f3c',
      spitzen: '#6f864c',
      kopf: 'dolde',
      kr: 0.034,
      farben: ['#eee9dc', '#f1eee4', '#e6d3d2'],
      kc: '#a7ab84',
      sc: '#7c6243',
      blatt: { z: 'fieder', n: 4, l: 0.1, b: 0.026, bis: 0.75 },
      zeit: { auf: [88, 160], bl: [[158, 270, 0.85]], sa: [262, 366], ab: [290, 320], wi: 'steht' },
      weich: 1.3,
    },
    w_hahnenfuss: {
      h: 0.55,
      b: 0.18,
      bau: 'staude',
      n: 5,
      fuss: 0.03,
      neig: 0.36,
      dick: 0.0013,
      gruen: '#4e7032',
      spitzen: '#66873f',
      kopf: 'stern',
      kr: 0.0125,
      fb: '#ecc51e',
      mitte: 0.95,
      schau: 0.4,
      blatt: { z: 'fieder', n: 1, l: 0.07, b: 0.05, bis: 0.4 },
      zeit: { auf: [85, 135], bl: [[132, 182, 0.9]], ab: [225, 260], wi: 'weg' },
      weich: 1.9,
    },
    w_glockenblume: {
      h: 0.45,
      b: 0.14,
      bau: 'staude',
      n: 3,
      fuss: 0.025,
      neig: 0.25,
      dick: 0.0013,
      gruen: '#54713c',
      spitzen: '#6b8848',
      kopf: 'aehre',
      gross: true,
      kr: 0.02,
      kl: 0.12,
      fb: '#8177c8',
      sc: '#8d7f5c',
      blatt: { z: 'halm', n: 3, l: 0.06, b: 0.005, bis: 0.7 },
      zeit: { auf: [90, 150], bl: [[150, 205, 0.85]], sa: [205, 235], ab: [235, 265], wi: 'weg' },
      weich: 1.9,
    },
    w_rotklee: {
      h: 0.3,
      b: 0.2,
      bau: 'staude',
      n: 4,
      fuss: 0.05,
      neig: 0.45,
      dick: 0.0017,
      gruen: '#4a6f35',
      spitzen: '#608646',
      kopf: 'dolde',
      kr: 0.0165,
      fb: '#b7587f',
      kc: '#8fa56a',
      sc: '#7d5f48',
      blatt: { z: 'klee', n: 4, l: 0.045, b: 0.045, bis: 0.9, el: 0.3, seg: 1 },
      zeit: { auf: [82, 130], bl: [[138, 262, 0.8]], ab: [285, 315], wi: 'weg' },
      weich: 1,
    },
    w_moehre: {
      h: 0.7,
      b: 0.18,
      bau: 'staude',
      n: 3,
      fuss: 0.03,
      neig: 0.2,
      dick: 0.0021,
      gruen: '#54713a',
      spitzen: '#6d8a4a',
      kopf: 'dolde',
      kr: 0.042,
      fb: '#f0ede2',
      kc: '#9fae7c',
      sc: '#8a7350',
      blatt: { z: 'fieder', n: 3, l: 0.13, b: 0.07, bis: 0.6 },
      zeit: { auf: [100, 180], bl: [[178, 255, 0.85]], sa: [245, 366], ab: [280, 310], wi: 'steht' },
      weich: 1.4,
    },
    w_rispe: {
      h: 0.72,
      b: 0.26,
      bau: 'gras',
      halme: 16,
      fuss: 0.03,
      breit: 0.0042,
      lang: 0.55,
      steil: 1.2,
      bogen: 0.9,
      gruen: '#5b7d38',
      spitzen: '#86a052',
      kopf: 'feder',
      rispig: true,
      n: 5,
      kl: 0.13,
      kr: 0.032,
      ueber: 1.0,
      neig: 0.3,
      fb: '#9a8f72',
      sc: '#c4ae7c',
      zeit: { auf: [80, 140], bl: [[140, 185]], sa: [176, 366], ab: [205, 300], wi: 'steht' },
      weich: 1.9,
      dicht: 0.35,
    },
    w_knaul: {
      h: 0.85,
      b: 0.3,
      bau: 'gras',
      halme: 18,
      fuss: 0.035,
      breit: 0.0065,
      lang: 0.6,
      steil: 1.12,
      bogen: 1.1,
      gruen: '#56783a',
      spitzen: '#7d9850',
      kopf: 'feder',
      aehrig: true,
      n: 4,
      kl: 0.075,
      kr: 0.019,
      ueber: 1.0,
      neig: 0.25,
      fb: '#8f9468',
      sc: '#bfa777',
      zeit: { auf: [78, 138], bl: [[142, 185]], sa: [176, 366], ab: [205, 300], wi: 'steht' },
      weich: 1.7,
      dicht: 0.35,
    },
  };

  for (const A of Object.values(ARTEN)) if (!A.fb && A.farben) A.fb = A.farben[0];

  // ------------------------------------------------ a list of plants → triangles ------------------------------------------------
  const F = a => new Float32Array(a);
  function fertig(G) {
    return {
      pos: F(G.p),
      nor: F(G.n),
      uv: F(G.u),
      col: F(G.c),
      wind: F(G.w),
      idx: G.v > 65535 ? new Uint32Array(G.i) : new Uint16Array(G.i),
      n: G.i.length / 3,
    };
  }
  // liste: [{ art, x, y, z (its foot over the thing's level), h (a scale), k (its seed) }]; tag: the day of the year; fein: 0.3 … 1 how
  // many of a plant's leaves are built (a large area takes fewer)
  function netz(liste, o = {}) {
    const G = o.G || neu(),
      tag = o.tag ?? 160;
    for (const e of liste) {
      const A = ARTEN[e.art];
      if (!A) continue;
      const s = stufe(e.art, tag, e.k | 0);
      if (!s || s.g < 0.04) continue;
      const R = zufall((e.k | 0) * 31 + 5),
        h = A.h * (e.h || 1) * (0.88 + 0.24 * R()),
        Q = {
          x: e.x,
          y: e.y,
          z: e.z || 0,
          H: h,
          B: (A.b / 2) * (e.h || 1) * (0.9 + 0.2 * R()),
          a0: R() * 6.2832,
          weich: A.weich || 1,
          dicht: A.dicht,
        };
      BAU[A.bau](G, Q, R, s, A, clamp(o.fein ?? 1, 0.25, 1));
    }
    return o.G ? G : fertig(G);
  }
  return {
    atlas,
    netz,
    stufe,
    ARTEN,
    Z,
    N,
    neu,
    fertig,
    ecke,
    uv,
    lin,
    zufall,
    band,
    kegel,
    knopf,
    stiel,
    kreuz,
    misch,
    glatt,
    clamp,
    farbe,
    mal,
  };
})();
if (typeof window !== 'undefined') window.GBGRUEN = GBGRUEN;
