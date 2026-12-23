// ===================== natur-flaechen 1: the plants of free beds and meadows as real small models (GBGRUEN, pure) =====================
// Falko, 22.12.2026: „Es sollte möglichst alles sehr realistisch aussehen“, „schön organisch, natürlich“. The planner's bed plants were two crossed
// cards with one drawing each: from a walker's eyes flat. Here a plant is built: stems that lean away from the crown, leaves as bent ribbons, flower
// heads as shallow cones, spikes, umbels, grasses that arch – each plant from its own seed, darker at its foot, lighter at its tips, in the state its
// kind is in on that day of the year (coming up, in leaf, in bloom, seed heads, dry in winter, gone).
//   GBGRUEN.atlas()                  { n, px: Uint8Array RGBA } the leaves, petals, umbels … drawn here (512 × 512, nearly white: the colour is the
//                                    vertex's; row 0 is v = 0, a leaf's foot)
//   GBGRUEN.netz(liste, { tag, fein, schnitt })   liste [{ art, x, y, z, h, k }] → { pos, nor, uv, col, wind, idx } in the thing's frame (three: x, z up, −y)
//   GBGRUEN.stufe(art, tag, k)       { g, bl, sa, tr } how far grown, how much in bloom, in seed, how dry – or null (nothing above the ground)
//   GBGRUEN.ARTEN                    the kinds: h (m), b (spread, m), zeit (days of the year), bau (how it is built)
// Pure: no three, no page. Deterministic: the same plant always looks the same. Drawn by gbau/gb_gruen_3d.js with one material.
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { GBARTEN } from './gb_gruen_arten.js';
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
  // (da: painted already, beside the page – v26-fluss, gbau/gb_entwurf.js)
  function atlas(da) {
    if (ATLAS) return ATLAS;
    if (da) return (ATLAS = da);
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
    strich(32, 1, 0, 120, 1.5, 0.75);
    for (let i = 0; i < 15; i++)
      for (const s of [-1, 1]) {
        const y = 10 + i * 7.1,
          l = 25 * (1 - i / 16.5) * (0.7 + R() * 0.5),
          w = s * (1.05 - i * 0.045) + (R() - 0.5) * 0.2;
        strich(32, y, w, l, 0.9, 0.7);
        for (let j = 0; j < 4; j++) {
          const t = 0.35 + j * 0.2;
          form(
            32 + sin(w) * l * t,
            y + cos(w) * l * t,
            w * 0.5 + (R() - 0.5) * 0.9,
            6.2,
            2.3,
            ei,
            () => 0.78 + R() * 0.22
          );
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
  // (Q.flach: the thin stems of a meadow as a ribbon – a third of the triangles, a millimetre more of width)
  function stiel(G, Q, L, r0, r1, c) {
    let v0 = -1;
    const n = L.length - 1;
    if (Q.flach) {
      const g = Q.a0 + L[0][0] * 91 + L[0][1] * 57,
        dx = cos(g),
        dy = sin(g),
        [u0, vv] = uv(Z.voll, 0.5, 0.5);
      for (let i = 0; i <= n; i++) {
        const r = misch(r0, r1, i / n) * 1.5,
          p = L[i],
          cc = mal(c, dunkel(Q, p[0], p[1], p[2])),
          w = wiegen(Q, p[2]),
          a = G.v;
        for (const e of [-1, 1])
          ecke(G, p[0] + dx * r * e, p[1] + dy * r * e, p[2], -dy * 0.4, dx * 0.4, 0.82, u0, vv, cc, 1, w);
        if (v0 >= 0) G.i.push(v0, v0 + 1, a, a, v0 + 1, a + 1);
        v0 = a;
      }
      return;
    }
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
      ecke(G, p[0] + d[0] * r, p[1] + d[1] * r, max(Q.z - 0.012, p[2] + d[2] * r), ...nn, u, v, ca, 1, w);
    }
    for (let i = 0; i < seg; i++) G.i.push(z0, z0 + 1 + i, z0 + 1 + ((i + 1) % seg));
  }
  // a small dome or ball (the middle of a daisy, a bud, a seed pod): r wide, h high, facing n
  function knopf(G, Q, p, n, r, h, q, c, cu) {
    if (Q.flach) return kegel(G, Q, p, n, r, h, q, c, cu || mal(c, 0.7), { seg: 5 });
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
  // wi: 'weg' nothing over the winter · 'steht' its dry stems stand till the end of February · 'gruen' evergreen · 'holz' (v25-stimmig) a shrub: its bare
  // canes with their hips stand till the new leaves come } – days of the year for ~450 m
  function stufe(art, tag, k = 0) {
    const A = ARTEN[art];
    if (!A) return null;
    const T = A.zeit,
      R = zufall(k + 77),
      d = tag + (R() - 0.5) * 9,
      gruen = T.wi === 'gruen',
      holz = T.wi === 'holz';
    let g = glatt(T.auf[0], T.auf[1], d),
      tr = 0;
    if (gruen || holz) g = max(g, 0.86);
    if (d > T.ab[0]) tr = glatt(T.ab[0], T.ab[1], d);
    if (d < T.auf[0] + 4 && !gruen) {
      if (!holz && (T.wi !== 'steht' || d > 62)) return g > 0.03 ? { g, bl: 0, sa: 0, tr: 0, jung: 1 } : null;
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
    return { g, bl, sa: tr >= 1 && (holz || T.wi === 'steht') && T.sa ? 1 : sa, tr, jung: 1 - g };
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
        // (the middle stands on the petals: they rise towards it)
        const auf = A.hang ? A.hang * 0.55 : r * 0.1;
        kegel(G, Q, e, n, r, A.hang ?? r * 0.12, A.breit ? Z.korb12 : Z.korb, mal(c, 0.8), c, { seg: 7, a0: R() * 6 });
        knopf(
          G,
          Q,
          [e[0] + n[0] * auf, e[1] + n[1] * auf, e[2] + n[2] * auf],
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
              bl.seg || (A.flach ? 1 : 2),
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
      // a spray: more heads on short stalks of their own below the first (asters)
      for (let j = 1; j < (A.strauss || 1); j++) {
        const p = q.ort(0.74 + 0.2 * R()),
          a = q.az + j * 2.399963 + R(),
          l = Q.H * (0.1 + 0.1 * R()),
          e = [p[0] + cos(a) * l * 0.75, p[1] + sin(a) * l * 0.75, p[2] + l * 0.8],
          w = R() < s.bl ? 'bl' : s.sa > 0 && (R() < s.sa || tr > 0.6) ? 'sa' : s.bl > 0.04 ? 'knospe' : null;
        if (!w) continue;
        stiel(G, Q, [p, e], (A.dick || 0.004) * 0.5, 0.0012, welk(cg, tr));
        K(
          G,
          Q,
          {
            L: [p, e],
            az: a,
            h: l,
            ort: t => [misch(p[0], e[0], t), misch(p[1], e[1], t), misch(p[2], e[2], t)],
            auf: [0, 0, 1],
            s: q.s,
          },
          R,
          s,
          A,
          w
        );
      }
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
        A.flach ? 2 : l > 0.5 ? 4 : 3,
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
        c = mal(farbe(gr, gs, R()), 0.86 + 0.16 * (1 - u) + 0.12 * R());
      kegel(
        G,
        Q,
        [x, y, z],
        [nn[0] / l, nn[1] / l, nn[2] / l],
        b * (0.42 + 0.14 * R()),
        0.012 + h * 0.14,
        Z.polster,
        c,
        mal(c, 0.86),
        { seg: 6, a0: R() * 6, licht: 0.5 }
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
  // the foot of a meadow: low leaves lying close, dark between them – instead of the bright lawn under single blades
  function teppich(G, Q, R, s, A, d) {
    // (it is part of the lawn: in winter it goes dull and olive with the ground round it)
    const fahl = c => {
        const l = (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) * 0.86;
        return farbe(c, [l * Q.jahr.ton[0], l * Q.jahr.ton[1], l * Q.jahr.ton[2]], 0.85 * Q.jahr.k);
      },
      gr = fahl(eigen(lin(A.gruen), R, 0.12)),
      gs = fahl(eigen(lin(A.spitzen), R, 0.12)),
      n = 2;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.2832,
        r = Q.B * 0.4 * i,
        c = mal(gr, 0.86 + 0.3 * R()),
        t = [(R() - 0.5) * 0.24, (R() - 0.5) * 0.24, 1],
        l = hypot(...t);
      kegel(
        G,
        Q,
        [Q.x + cos(a) * r, Q.y + sin(a) * r, Q.z + 0.012 + 0.03 * i + 0.02 * R()],
        [t[0] / l, t[1] / l, 1 / l],
        Q.B * (1 - 0.3 * i),
        0.02 + 0.03 * R(),
        Z.polster,
        c,
        mal(c, 0.92),
        { seg: 6, a0: a, licht: 0.6 }
      );
    }
    const m = Math.round(5 * d * s.g);
    for (let i = 0; i < m; i++) {
      const az = R() * 6.2832,
        r = Q.B * 0.7 * R(),
        l = Q.H * (0.6 + 0.8 * R());
      band(
        G,
        Q,
        Q.x + cos(az) * r,
        Q.y + sin(az) * r,
        Q.z + 0.01,
        az,
        0.5 + 0.7 * R(),
        l,
        l * (0.26 + 0.3 * R()),
        2,
        1.0,
        Z[R() < 0.6 ? 'oval' : 'fieder'],
        mal(gr, 0.8),
        gs,
        { dreh: (R() - 0.5) * 0.6, ohneSchatten: true }
      );
    }
  }
  // a shrub of arching canes: sprigs all along them, bare at the foot, flowers in small clusters at their ends and on side shoots (a rose)
  function strauch(G, Q, R, s, A, d) {
    const z = A.zweige,
      tr = s.tr,
      gr = eigen(lin(A.gruen), R),
      gs = eigen(lin(A.spitzen || A.gruen), R),
      S = stengel(Q, R, A.triebe, A.fuss, Q.H * (0.55 + 0.45 * s.g), A.neig, { glieder: 3 }),
      je = Math.round((z.n / A.triebe) * d * s.g * (1 - 0.92 * tr)); // (v25-stimmig: a last dry leaf here and there on the bare canes)
    for (const q of S) {
      stiel(G, Q, q.L, A.dick, A.dick * 0.5, lin(A.stielc));
      for (let i = 0; i < je; i++) {
        const t = misch(z.von ?? 0.2, 1, pow((i + R()) / je, 0.85)),
          p = q.ort(t),
          l = z.l * (0.7 + 0.6 * R());
        band(
          G,
          Q,
          p[0],
          p[1],
          p[2],
          q.az + i * 2.399963 + (R() - 0.5) * 1.2,
          0.1 + 0.9 * R() - tr * 0.6,
          l,
          l * z.b,
          2,
          z.bogen ?? 0.6,
          Z[z.z || 'zweig'],
          welk(mal(gr, 0.92), tr),
          welk(gs, tr),
          { dreh: (R() - 0.5) * 1.3, flach: 0.35 }
        );
      }
    }
    const K = KOPF[A.kopf],
      m = Math.round(A.n * d);
    if (!K || s.g < 0.55) return;
    for (let i = 0; i < m; i++) {
      const w = R() < s.bl ? 'bl' : s.sa > 0 && R() < s.sa ? 'sa' : s.bl > 0.04 ? 'knospe' : null,
        q = S[i % S.length],
        p = q.ort(i < S.length ? 0.97 : misch(0.5, 0.96, sqrt(R()))),
        a = q.az + i * 2.1 + R(),
        l = (A.stl || 0.1) * (0.6 + 0.8 * R()),
        e = [p[0] + cos(a) * l * 0.7, p[1] + sin(a) * l * 0.7, p[2] + l * 0.85];
      if (!w) continue;
      stiel(G, Q, [p, e], A.dick * 0.45, 0.0018, mal(gs, 1));
      K(
        G,
        Q,
        {
          L: [p, e],
          az: a,
          h: l,
          ort: t => [misch(p[0], e[0], t), misch(p[1], e[1], t), misch(p[2], e[2], t)],
          auf: [0, 0, 1],
          s: q.s,
        },
        R,
        s,
        A,
        w
      );
    }
  }
  const BAU = { staude, busch, gras, rosette, polster, teppich, strauch, eigen: () => {} }; // (eigen: built by gb_staude_*.js alone)

  // the kinds and their year: gb_gruen_arten.js
  const ARTEN = GBARTEN;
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
  // schnitt: the days a meadow is cut – afterwards only its foot is left, what grows again stays lower
  function netz(liste, o = {}) {
    const G = o.G || neu(),
      tag = o.tag ?? 160,
      cut = o.schnitt ? o.schnitt.filter(c => c <= tag) : [],
      jahr = LAUBREIN.boden(tag),
      nach = cut.length ? tag - cut[cut.length - 1] : 999,
      // (v25-blick: cut at the end of September it goes short into the winter and grows again from the end of March – in January it stood as tall as in June)
      wuchs =
        o.schnitt && o.schnitt.length > 1 && tag < 150
          ? glatt(80, 142, tag)
          : nach > 200
            ? 1
            : cut.length > 1
              ? 0
              : glatt(6, 58, nach);
    for (const e of liste) {
      const A = ARTEN[e.art];
      if (!A) continue;
      const s = stufe(e.art, tag, e.k | 0);
      if (!s || s.g < 0.04) continue;
      if (wuchs < 1 && A.bau !== 'teppich') {
        if (wuchs < 0.12) continue;
        s.g *= 0.35 + 0.65 * wuchs;
      }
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
          flach: A.flach,
          dicht: A.dicht,
          jahr,
        };
      (A.baue || BAU[A.bau])(G, Q, R, s, A, clamp(o.fein ?? 1, 0.25, 1)); // natur-linien: a kind may bring its own builder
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
