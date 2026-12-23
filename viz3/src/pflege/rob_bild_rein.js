// ===================== v25-roboter 2: the picture of the garden's helpers, dot by dot (ROBMAL, pure: imports the fields only) =====================
// 1024 × 1024, fields in ROBFORM.FELD: a hood with its seam and the dirt a mower throws at itself, dark plastic with dust, a wheel, the plate of a station
// with the ruts of the tyres, stonecrop, soil dry and wet, boards, aluminium. Painted with noise, no pictures loaded. Next to it a second one of half the
// size: roughness (green), metal (blue). It is painted in slices, so that no frame waits for it:
//   const M = ROBMAL.maler();   while (!M.schritt(3)) …      ms of work at a time → true when it is done       M.farbe, M.orm   the two pictures (RGBA bytes)
//   ROBMAL.MALEN[field](s, t, x, y)   → [r, g, b, roughness, metal] of a dot
//   ROBMAL.schrift     words the browser writes onto it afterwards (pflege/rob_bild.js): [[field, s, t, px, text, colour, weight] …]
import { ROBFORM } from './rob_form.js';
export const ROBMAL = (() => {
  const { N, FELD, FARBEN } = ROBFORM,
    { min, max, floor, abs, hypot, atan2, sin, cos, PI, pow } = Math;
  const h2 = (x, y, k) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k | 0, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const w = t => t * t * (3 - 2 * t),
    klemm = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    stufe = (a, b, x) => w(klemm((x - a) / (b - a))),
    mix = (a, b, t) => a + (b - a) * t,
    misch = (A, B, t) => [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)];
  // noise of one size, and of several laid over each other (0 … 1, its middle about a half)
  const korn = (x, y, k) => {
    const i = floor(x),
      j = floor(y),
      u = w(x - i),
      v = w(y - j);
    return mix(mix(h2(i, j, k), h2(i + 1, j, k), u), mix(h2(i, j + 1, k), h2(i + 1, j + 1, k), u), v);
  };
  const wolke = (x, y, k, n = 3) => {
    let s = 0,
      a = 0.5,
      f = 1,
      m = 0;
    for (let i = 0; i < n; i++) {
      s += a * korn(x * f, y * f, k + i);
      m += a;
      a *= 0.5;
      f *= 2.03;
    }
    return s / m;
  };
  // the nearest of scattered points: [distance, its number, how much farther the second is]
  const zellen = (x, y, k) => {
    const i0 = floor(x),
      j0 = floor(y);
    let a = 9,
      b = 9,
      id = 0;
    for (let i = i0 - 1; i <= i0 + 1; i++)
      for (let j = j0 - 1; j <= j0 + 1; j++) {
        const d = hypot(i + h2(i, j, k) - x, j + h2(i, j, k + 7) - y);
        if (d < a) [b, a, id] = [a, d, h2(i, j, k + 13)];
        else if (d < b) b = d;
      }
    return [a, id, b - a];
  };
  // ---------------- the fields: (s, t, x, y) → [r, g, b (0 … 255), roughness, metal]; s to the right, t up, x, y in px ----------------
  const DRECK = [121, 108, 82],
    MOOS = [92, 101, 56];
  const haube = (grund, rau, naht) => (s, t, x, y) => {
    const dx = s - 0.5,
      dy = t - 0.5,
      r = 2 * hypot(dx, dy),
      k = wolke(x * 0.05, y * 0.05, 3),
      f = korn(x * 0.45, y * 0.45, 5);
    let c = grund.map(v => v * (0.965 + 0.05 * k + 0.02 * f)),
      ro = rau + 0.06 * k;
    // the seam between the hood and what stands still, a coloured line under it
    const n = abs(r - 0.64);
    if (naht) {
      c = misch(c, naht, stufe(0.018, 0.012, abs(r - 0.69)));
      c = misch(c, [44, 47, 50], stufe(0.009, 0.004, n));
      c = misch(c, [255, 255, 252], 0.35 * stufe(0.016, 0.01, abs(r - 0.655)));
    }
    // wet clippings thrown up from below, dried on: dense at the rim, streaks upwards, single specks on top
    const st = korn(atan2(dy, dx) * 26, r * 5, 9),
      d = stufe(0.72, 1.02, r + 0.2 * (st - 0.5) + 0.14 * (k - 0.5));
    c = misch(c, k > 0.5 ? DRECK : MOOS, 0.62 * d);
    ro = mix(ro, 0.95, d);
    const [p, id] = zellen(x * 0.13, y * 0.13, 11),
      fl = 0.03 + 0.15 * id * id;
    if (id > 0.955 - 0.44 * stufe(0.45, 1, r)) {
      const m = stufe(fl + 0.08, fl, p + 0.12 * (f - 0.5));
      c = misch(c, (id * 37) % 1 > 0.45 ? [98, 112, 58] : [128, 114, 84], 0.8 * m);
      ro = mix(ro, 0.95, m);
    }
    // rain has run down over the dust
    const lauf = korn(atan2(dy, dx) * 40, 1.5, 21);
    if (r > 0.3 && lauf > 0.72) c = misch(c, [150, 146, 134], 0.16 * stufe(0.3, 0.6, r));
    return [...c, ro, 0];
  };
  const gehaeuse = (s, t, x, y) => {
    const k = wolke(x * 0.045, y * 0.045, 31),
      d = stufe(0.45, 0.05, t + 0.35 * (k - 0.5)),
      n = korn(x * 0.8, y * 0.8, 33);
    let c = [50, 54, 58].map(v => v * (0.92 + 0.12 * k + 0.08 * n));
    c = misch(c, DRECK, 0.62 * d);
    if (korn(x * 0.3, y * 0.3, 34) > 0.87) c = misch(c, MOOS, 0.5);
    return [...c, mix(0.6, 0.95, d), 0];
  };
  const platte = (s, t, x, y) => {
    const k = wolke(x * 0.04, y * 0.04, 41),
      rip = abs(((t * 15) % 1) - 0.5) * 2,
      spur = max(stufe(0.085, 0.05, abs(s - 0.17)), stufe(0.085, 0.05, abs(s - 0.83)));
    let c = [54, 57, 60].map(v => v * (0.86 + 0.2 * stufe(0.1, 0.3, rip)) * (0.94 + 0.12 * k));
    const d = klemm(
      0.16 +
        0.5 * (k - 0.35) +
        0.42 * spur * (0.6 + 0.4 * stufe(0.3, 0.6, abs(((t * 34 + abs(s - 0.5)) % 1) - 0.5) * 2))
    );
    c = misch(c, DRECK, d);
    if (korn(x * 0.33, y * 0.33, 44) > 0.88) c = misch(c, [104, 116, 62], 0.7);
    return [...c, mix(0.62, 0.96, d), 0];
  };
  // cushions of stonecrop: patches of one kind, rosettes in them
  const SEDUM = [
    [104, 130, 66],
    [132, 150, 80],
    [86, 112, 62],
    [150, 104, 70],
    [158, 162, 84],
    [118, 138, 96],
  ];
  const sedum = (s, t, x, y) => {
    const [, id, rand] = zellen(
        x * 0.032 + 0.7 * korn(x * 0.06, y * 0.06, 52),
        y * 0.032 + 0.7 * korn(x * 0.06, y * 0.06, 53),
        51
      ),
      [d2, id2] = zellen(x * 0.24, y * 0.24, 57),
      f = SEDUM[floor(id * 5.99)],
      hell = (0.72 + 0.5 * stufe(0.75, 0.1, d2)) * (0.85 + 0.3 * id2);
    let c = f.map(v => v * hell);
    c = misch([74, 62, 46], c, 0.25 + 0.75 * stufe(0.02, 0.2, rand));
    return [...c, 0.92, 0];
  };
  const nabe = (s, t, x, y) => {
    const dx = s - 0.5,
      dy = t - 0.5,
      r = 2 * hypot(dx, dy),
      a = atan2(dy, dx),
      k = wolke(x * 0.07, y * 0.07, 61),
      sp = abs((((a / (2 * PI)) * 5 + 5) % 1) - 0.5) * 2; // 1 on a spoke, 0 between two
    let c =
      r > 0.86
        ? [150, 153, 154]
        : r < 0.27
          ? [72, 76, 79]
          : mix(0, 1, stufe(0.52, 0.66, sp)) > 0.5
            ? [142, 146, 148]
            : [38, 41, 44];
    if (abs(r - 0.86) < 0.02 || abs(r - 0.27) < 0.02) c = [58, 61, 64];
    if (r < 0.27 && r > 0.1 && abs((((a / (2 * PI)) * 4 + 4) % 1) - 0.5) < 0.09 && abs(r - 0.18) < 0.035)
      c = [158, 160, 160];
    const d = stufe(0.3, 1.05, r * 0.8 + 0.6 * (k - 0.3));
    c = misch(c, DRECK, 0.7 * d);
    return [...c.map(v => v * (0.94 + 0.12 * k)), mix(0.5, 0.95, d), 0];
  };
  const zelle = (s, t) => {
    const a = (s * 4) % 1,
      b = (t * 4) % 1,
      rand = min(a, 1 - a, b, 1 - b),
      ecke = hypot(max(0, 0.13 - min(a, 1 - a)), max(0, 0.13 - min(b, 1 - b))) > 0.1;
    if (rand < 0.03 || ecke) return [196, 200, 204, 0.4, 0.1];
    if (abs(((a * 3) % 1) - 0.5) < 0.05) return [150, 156, 166, 0.35, 0.6];
    const f = abs(((b * 26) % 1) - 0.5) < 0.12 ? 1.25 : 1;
    return [20 * f, 30 * f, 58 * f, 0.16, 0.2];
  };
  const boden = nass => (s, t, x, y) => {
    // crumbs of garden soil: small clods with their shade, bits of straw and pale stones
    const [d1, id1] = zellen(x * 0.11, y * 0.11, 71),
      [d2, id2] = zellen(x * 0.3, y * 0.3, 77),
      k = wolke(x * 0.03, y * 0.03, 73),
      h = (0.62 + 0.42 * stufe(0.8, 0.1, d1)) * (0.8 + 0.35 * stufe(0.8, 0.05, d2)) * (0.86 + 0.28 * k);
    let c = (id1 > 0.82 ? [126, 104, 78] : [104, 80, 58]).map(v => v * h);
    if (id2 > 0.975) c = misch(c, [176, 168, 150], 0.75 * stufe(0.5, 0.25, d2));
    if (nass) c = [c[0] * 0.5, c[1] * 0.47, c[2] * 0.45];
    return [...c, nass ? 0.55 + 0.25 * d2 : 0.97, 0];
  };
  const holz = (s, t, x, y) => {
    // larch: the grain runs to the right, a knot now and then; the edges of the boards are made of triangles
    const kn = [
      [0.3, 0.27],
      [0.72, 0.66],
      [0.2, 0.86],
    ].reduce(
      (e, [a, b]) => {
        const d = hypot((t - a) * 1.1, (s - b) * 2.4);
        return d < e[0] ? [d, a, b] : e;
      },
      [9, 0, 0]
    );
    // fibres of three widths, pale and dark years only now and then in a flat bow
    const zieh = 0.05 * Math.exp(-pow(kn[0] / 0.09, 2)),
      u = t + zieh * Math.sign(t - kn[1] || 1) + 0.03 * sin(s * 4.2 + 1) + 0.02 * (wolke(s * 3, t * 2, 85) - 0.5),
      jahr = korn(u * 23, 3.5, 81) * 0.6 + korn(u * 61, 7.5, 82) * 0.4,
      f = 0.55 * korn(x * 0.035, y * 0.95, 83) + 0.45 * korn(x * 0.014, y * 0.42, 84),
      grau = wolke(x * 0.02, y * 0.03, 86);
    let c = misch([192, 162, 126], [156, 122, 90], stufe(0.3, 0.75, jahr)).map(v => v * (0.86 + 0.24 * f));
    c = misch(c, [150, 142, 130], 0.34 * stufe(0.45, 0.8, grau));
    c = misch(c, [92, 58, 36], stufe(0.042, 0.022, kn[0]));
    return [...c, 0.82, 0];
  };
  const alu = (s, t, x, y) => {
    const f = korn(x * 0.02, y * 1.1, 91),
      g = wolke(x * 0.04, y * 0.04, 92),
      v = 178 + 20 * f - 14 * g;
    return [v, v + 1, v + 2, 0.42 + 0.16 * g, 0.3];
  };
  const deckel = (s, t, x, y) => {
    // the lid of a valve box in the lawn: green plastic with raised dots, dirt in between
    const k = wolke(x * 0.05, y * 0.05, 101),
      a = abs(((s * 13) % 1) - 0.5),
      b = abs(((((t * 13) % 1) + 1) % 1) - 0.5),
      r = hypot(a, b),
      rand = min(s, 1 - s, t, 1 - t),
      noppe = rand > 0.07 ? stufe(0.3, 0.22, r) : 0;
    let c = misch([46, 84, 54], [70, 116, 74], noppe).map(v => v * (0.9 + 0.2 * k));
    c = misch(c, DRECK, klemm(0.5 * (k - 0.3) + (noppe ? 0 : 0.22)));
    if (rand < 0.07 && rand > 0.055) c = misch(c, [28, 50, 34], 0.7);
    return [...c, 0.72, 0];
  };
  const warn = (s, t) => {
    // a yellow triangle with a mark of exclamation on pale ground
    const u = abs(s - 0.5),
      in_ = (e, g) => t > 0.14 + e && u < (0.88 - g - t) * 0.56;
    if (in_(0.06, 0.12)) {
      const strich = t > 0.4 && t < 0.68 && u < 0.035 + 0.02 * (t - 0.4),
        punkt = hypot(s - 0.5, t - 0.3) < 0.045;
      return strich || punkt ? [22, 22, 22, 0.5, 0] : [240, 192, 32, 0.45, 0];
    }
    return in_(0, 0) ? [22, 22, 22, 0.5, 0] : [234, 233, 226, 0.5, 0];
  };
  const stop = (s, t) => {
    const r = 2 * hypot(s - 0.5, t - 0.5);
    return r > 0.8 && r < 0.9 ? [238, 236, 230, 0.4, 0] : [186, 34, 28, 0.36, 0];
  };
  const anzeige = (s, t) => {
    const rand = min(s * 2, (1 - s) * 2, t, 1 - t);
    if (rand < 0.12) return [24, 26, 28, 0.3, 0];
    // four bars of a battery on the left
    if (s > 0.12 && s < 0.34 && t > 0.32 && t < 0.68) {
      const q = ((s - 0.12) / 0.22) * 4;
      return q % 1 > 0.18 ? [34, 48, 30, 0.25, 0] : [148, 166, 128, 0.2, 0];
    }
    return [152, 170, 132, 0.2, 0];
  };
  // the display of the bed robot: how wet the soil is, as a bar
  const stand = (s, t) => {
    if (min(s * 1.8, (1 - s) * 1.8, t, 1 - t) < 0.05) return [18, 20, 22, 0.3, 0];
    if (s > 0.1 && s < 0.9 && t > 0.16 && t < 0.3)
      return s < 0.1 + 0.8 * 0.38 ? [122, 196, 236, 0.25, 0] : [44, 62, 74, 0.25, 0];
    return [24, 36, 44, 0.22, 0];
  };
  // the clock of the valve box
  const uhr = (s, t) => {
    if (min(s, 1 - s, t * 1.4, (1 - t) * 1.4) < 0.07) return [22, 24, 26, 0.3, 0];
    return t > 0.72 ? [58, 84, 62, 0.24, 0] : [156, 174, 136, 0.2, 0];
  };
  const typ = (s, t) =>
    min(s * 2.6, (1 - s) * 2.6, t, 1 - t) < 0.05 ? [70, 74, 78, 0.5, 0] : [206, 208, 206, 0.42, 0.1];
  // six fields side by side: the sign of every circle of the irrigation on its own colour
  const KREIS = [
    [86, 140, 70],
    [160, 98, 52],
    [58, 112, 62],
    [196, 122, 44],
    [62, 120, 168],
    [124, 96, 150],
  ];
  const kreise = (s, t) => {
    const i = min(5, floor(s * 6)),
      a = (s * 6) % 1,
      rand = min(a, 1 - a, t, 1 - t);
    if (rand < 0.06) return [236, 235, 228, 0.5, 0];
    return [...KREIS[i], 0.5, 0];
  };
  const netz = (s, t) => {
    // a knotless net: thin green threads on a light ground (its holes are cut by the alpha of the material)
    const a = abs(((s * 24 + t * 16) % 1) - 0.5),
      b = abs(((((s * 24 - t * 16) % 1) + 1) % 1) - 0.5);
    return max(a, b) > 0.42 ? [58, 92, 62, 0.8, 0] : [20, 28, 20, 0.9, 0];
  };
  const stoff = (s, t, x, y) => {
    const k = wolke(x * 0.03, y * 0.03, 121),
      g = ((x + (y & 1)) & 1 ? 0.95 : 1.03) * (0.94 + 0.12 * k);
    return [206 * g, 200 * g, 180 * g, 0.95, 0];
  };
  // an apple's skin unrolled: s round it, t from its calyx to its stalk; a sunny side with streaks, pale dots, russet round the stalk
  const apfel = (gelb, rot, wieviel) => (s, t, x, y) => {
    const sonne = 0.5 + 0.5 * cos((s - 0.35) * 2 * PI),
      st = korn(s * 46, t * 2.2, 131) * 0.6 + korn(s * 110, t * 5, 132) * 0.4,
      r = klemm((sonne - 1 + wieviel) * 1.8 + 0.7 * (st - 0.5) + 0.25);
    let c = misch(gelb, rot, r);
    if (zellen(x * 0.14, y * 0.14, 133)[0] < 0.09) c = misch(c, [232, 214, 168], 0.5);
    c = misch(c, [140, 112, 62], 0.75 * stufe(0.86, 0.97, t + 0.05 * (st - 0.5)));
    c = misch(c, [92, 74, 44], stufe(0.06, 0.02, t));
    return [...c, 0.34, 0];
  };
  // the plain colours, 16 px each
  const UNI = Object.values(FARBEN).map(([c, r, m]) => [(c >> 16) & 255, (c >> 8) & 255, c & 255, r, m]),
    farben = s => UNI[min(UNI.length - 1, floor(s * 64))];
  const MALEN = {
    haube: haube([203, 205, 197], 0.36, [74, 112, 70]),
    apfel: apfel([222, 176, 74], [176, 36, 30], 0.62),
    apfel2: apfel([176, 186, 84], [204, 96, 52], 0.3),
    platte,
    sedum,
    gehaeuse,
    nabe,
    deckel,
    zelle,
    erde: boden(false),
    nass: boden(true),
    warn,
    stop,
    anzeige,
    typ,
    stand,
    uhr,
    kreise,
    alu,
    holz,
    netz,
    stoff,
    farben,
  };
  function maler() {
    const farbe = new Uint8ClampedArray(N * N * 4).fill(255),
      n = N / 2,
      orm = new Uint8ClampedArray(n * n * 4).fill(255),
      L = Object.keys(MALEN),
      M = { farbe, orm, fertig: false, i: 0, y: 0 };
    M.schritt = ms => {
      const t0 = performance.now();
      while (M.i < L.length) {
        const [x0, y0, bw, bh] = FELD[L[M.i]],
          f = MALEN[L[M.i]];
        for (; M.y < bh; M.y++) {
          if (performance.now() - t0 > ms) return false;
          const y = y0 + M.y,
            t = 1 - (M.y + 0.5) / bh;
          for (let q = 0; q < bw; q++) {
            const x = x0 + q,
              c = f((q + 0.5) / bw, t, x, y),
              o = (y * N + x) * 4;
            farbe[o] = c[0];
            farbe[o + 1] = c[1];
            farbe[o + 2] = c[2];
            if (!(x & 1 || y & 1)) {
              const p = ((y / 2) * n + x / 2) * 4;
              orm[p + 1] = c[3] * 255;
              orm[p + 2] = c[4] * 255;
            }
          }
        }
        M.y = 0;
        M.i++;
      }
      return (M.fertig = true);
    };
    return M;
  }
  const schrift = [
    ['stop', 0.5, 0.5, 25, 'STOP', '#f2f0ea', 800],
    ['anzeige', 0.64, 0.5, 21, '45 mm', '#22301e', 700],
    ['stand', 0.5, 0.74, 21, 'Boden 38 %', '#d8ecf4', 700],
    ['stand', 0.5, 0.47, 14, 'jede Pflanze einzeln', '#9fc4d4', 500],
    ['uhr', 0.5, 0.82, 13, '05:40', '#e8f0e2', 700],
    ['uhr', 0.5, 0.52, 14, 'Kreis 2', '#22301e', 700],
    ['uhr', 0.5, 0.27, 12, '18 min', '#22301e', 500],
    ['typ', 0.5, 0.64, 13, '20 V  ·  24 cm', '#2b2f33', 600],
    ['typ', 0.5, 0.3, 11, 'IPX5  ·  58 dB', '#2b2f33', 500],
    ...['Rasen', 'Beet', 'Hecke', 'Beeren', 'Töpfe', 'Haus'].map((k, i) => [
      'kreise',
      (i + 0.5) / 6,
      0.3,
      12,
      k,
      '#f4f2ea',
      600,
    ]),
    ...[1, 2, 3, 4, 5, 6].map((k, i) => ['kreise', (i + 0.5) / 6, 0.68, 24, String(k), '#f4f2ea', 800]),
  ];
  return { maler, MALEN, schrift, KREIS, sin, cos };
})();
