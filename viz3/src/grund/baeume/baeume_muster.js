// ===================== planer: invented aerial photos with a known truth (MUSTER, pure) =====================
// To try and to test the finder (baeume_finde.js) and the page „Das habe ich gefunden“ (funde.js) without any service and without anybody's garden: a plot seen from above at
// 20 cm, made of heights (house, crowns as domes with clumps of leaves, hedges as boxes) lit by a sun, with cast shadows, lawn, beds, paving, noise and a slight blur.
//   MUSTER.garten(nr, o) → { bild: { data: { width, height, data }, x0, y0, mProPx, stand, quelle, infrarot: { width, height, data } }, paket, wahrheit, sonne }
//      nr 1: always the same well-ordered garden · 2, 3 …: drawn from the seed (size, sun, colours, number of trees, hedges, a dry or a lush lawn, trees that touch)
//      o: { kahl: true } the broadleaved trees have no leaves (a flight in March), { rauschen } grey levels of noise, { boden: true } what no map knows is there as well (garden 1):
//         a paved drive beside the house and a shed with a flat roof
//   wahrheit: [{ typ: 'baum' | 'strauch' | 'hecke', x, y, krone, hoehe, art | linie, breite, hoehe }] all there is in the picture, inside and outside the border
// x0, y0: the north-west corner of the first pixel in metres of the property, first row north – as karte.bild() gives it. Nothing here is a real place; only the
// coordinates (for the sun) lie in a public park.
export const MUSTER = (() => {
  const Q = 0.2, // metres per pixel
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    r2 = v => Math.round(v * 100) / 100;
  function zufall(s) {
    let a = (s * 2654435761) >>> 0 || 1;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // smooth noise −1 … 1 with a grain of 1 / f metres
  function rauschen(R) {
    const N = Float32Array.from({ length: 4096 }, () => R() * 2 - 1),
      g = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        a = g(x - i),
        b = g(y - j),
        q = (m, n) => N[(m & 63) * 64 + (n & 63)];
      return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b;
    };
  }
  const kasten = (x, y, w, d) => [
    [r2(x - w / 2), r2(y - d / 2)],
    [r2(x + w / 2), r2(y - d / 2)],
    [r2(x + w / 2), r2(y + d / 2)],
    [r2(x - w / 2), r2(y + d / 2)],
  ];

  // ---------------- what stands there ----------------
  // (one line per kind of leaf: colour, how the dome bulges, clumps: height of the bumps in parts of the crown)
  const LAUB = {
    apfel: { f: [92, 118, 62], b: 0.55, k: 0.1, n: 205 },
    kirsche: { f: [74, 104, 56], b: 0.6, k: 0.09, n: 200 },
    birke: { f: [104, 126, 74], b: 0.8, k: 0.11, n: 200 },
    ahorn: { f: [82, 116, 52], b: 0.6, k: 0.1, n: 215 },
    linde: { f: [96, 128, 58], b: 0.7, k: 0.1, n: 215 },
    blut: { f: [92, 62, 60], b: 0.6, k: 0.1, n: 195 }, // red leaves: only the infrared sees green in them
    fichte: { f: [50, 74, 52], b: 1.7, k: 0.07, n: 135, nadel: true },
    kiefer: { f: [72, 90, 66], b: 0.9, k: 0.13, n: 140, nadel: true },
    strauch: { f: [84, 108, 60], b: 0.6, k: 0.1, n: 195 },
    hecke: { f: [70, 98, 50], b: 0, k: 0.08, n: 190 },
    thuja: { f: [58, 84, 54], b: 0, k: 0.07, n: 150, nadel: true },
  };
  const fest = () => ({
    grenze: [
      [-13, -20.5],
      [12.4, -20.8],
      [12.1, 20],
      [-12.8, 20.4],
    ],
    haus: [-2, 12, 10.5, 8.6],
    nachbarn: [
      [25, 13, 10, 9],
      [-28, 12.5, 10.5, 9],
    ],
    weg: [
      [6.2, 20],
      [6.2, 5.5],
      [7.4, -5],
    ],
    terrasse: [-2, 5.7, 7, 3.4],
    beete: [[9.6, -4.5, 3, 7]],
    baeume: [
      [-7.6, -7.4, 5.8, 6.4, 'apfel'],
      [-1.4, -14.6, 4.6, 5.4, 'kirsche'],
      [7.2, -13.4, 7.6, 9.5, 'ahorn'],
      [-22, 1.5, 4.4, 6, 'apfel'],
      [-9.2, -15.4, 5.2, 11, 'fichte'],
      [-10, 2.2, 2.9, 4.2, 'kirsche'],
      [21.5, -6, 8.4, 12, 'linde'],
      [-21.5, -11, 6.2, 8, 'birke'],
      [23.5, 25, 5.2, 7, 'ahorn'],
      [10, 2.6, 3.4, 4.4, 'apfel'],
    ],
    straeucher: [
      [3.6, 2.6, 1.7, 1.4],
      [-6.8, 2.6, 1.5, 1.2],
      [17, 3, 2, 1.8],
      [10.6, -7.6, 1.6, 1.3],
    ],
    hecken: [
      { linie: [[-12.4, -19.6], [-12.3, -3]], breite: 1.3, hoehe: 1.9, art: 'hecke' },
      { linie: [[-6, -20.1], [3, -20.2]], breite: 1.1, hoehe: 1.7, art: 'thuja' },
      { linie: [[17, -20], [17, -2]], breite: 1.4, hoehe: 2.1, art: 'hecke' },
    ], // prettier-ignore
    sonne: { az: 168, hoehe: 50 },
    rasen: [112, 134, 82],
    monat: 6,
  });
  function gezogen(nr) {
    const R = zufall(nr * 7919),
      z = (a, b) => a + (b - a) * R(),
      w = z(20, 34),
      d = z(30, 48),
      s = z(-0.03, 0.03),
      grenze = [
        [-w / 2, -d / 2 + s * w],
        [w / 2, -d / 2 - s * w],
        [w / 2 - s * d, d / 2],
        [-w / 2 - s * d, d / 2 + s * w],
      ].map(p => p.map(r2)),
      hx = z(-w / 2 + 7, w / 2 - 7),
      hy = d / 2 - z(7, 10),
      hw = z(9, 11.5),
      hd = z(7.5, 9.5),
      zu = [], // [x, y, radius] taken places
      frei = (x, y, r, eng) => zu.every(q => Math.hypot(q[0] - x, q[1] - y) > (q[2] + r) * eng);
    for (let i = -1; i < 2; i++) zu.push([hx + (i * hw) / 3, hy, hd * 0.62]);
    const nachbarn = [
        [w / 2 + z(9, 14), hy + z(-2, 2), 10, 9],
        [-w / 2 - z(9, 14), hy + z(-2, 2), 10.5, 9],
      ],
      arten = ['apfel', 'apfel', 'kirsche', 'birke', 'ahorn', 'linde', 'fichte', 'kiefer', 'blut'],
      baeume = [],
      straeucher = [],
      hecken = [];
    for (const q of nachbarn) zu.push([q[0], q[1], 6.6]);
    const eng = R() < 0.35 ? 0.8 : 1.04, // sometimes the crowns run into one another
      n = Math.round(z(5, 17));
    for (let i = 0, mal = 0; i < n && mal < 900; mal++) {
      const art = arten[Math.floor(R() * arten.length)],
        g = LAUB[art],
        k = r2(g.nadel ? z(2.4, 6) : z(2.4, R() < 0.3 ? 11 : 6.5)),
        x = z(-w / 2 - 10, w / 2 + 10),
        y = z(-d / 2 - 6, d / 2 + 4);
      if (!frei(x, y, k / 2, eng)) continue;
      zu.push([x, y, k / 2]);
      baeume.push([r2(x), r2(y), k, r2(g.nadel ? k * z(1.6, 2.4) + 1 : k * z(0.9, 1.4) + 1.4), art]);
      i++;
    }
    for (let i = 0, mal = 0; i < Math.round(z(1, 7)) && mal < 300; mal++) {
      const k = r2(z(1.2, 2.3)),
        x = z(-w / 2 + 1, w / 2 - 1),
        y = z(-d / 2 + 1, d / 2 - 1);
      if (!frei(x, y, k / 2, 1.3)) continue;
      zu.push([x, y, k / 2]);
      straeucher.push([r2(x), r2(y), k, r2(k * z(0.7, 1))]);
      i++;
    }
    const seiten = [0, 1, 3].filter(() => R() < 0.62);
    for (const i of seiten) {
      const a = grenze[i],
        b = grenze[(i + 1) % 4],
        t0 = z(0, 0.12),
        t1 = z(0.55, 1),
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        breite = r2(z(0.8, 1.8)),
        ein = breite / 2 + 0.15,
        nx = (-(b[1] - a[1]) / l) * ein,
        ny = ((b[0] - a[0]) / l) * ein,
        p = t => [r2(a[0] + (b[0] - a[0]) * t + nx), r2(a[1] + (b[1] - a[1]) * t + ny)];
      hecken.push({
        linie: [p(t0), p(t1)],
        breite,
        hoehe: r2(z(1.3, 2.4)),
        art: R() < 0.4 ? 'thuja' : 'hecke',
      });
    }
    const trocken = R(),
      gx = clamp(hx + hw / 2 + 1.4, -w / 2 + 1, w / 2 - 1);
    return {
      grenze,
      haus: [r2(hx), r2(hy), r2(hw), r2(hd)],
      nachbarn: nachbarn.map(q => q.map(r2)),
      weg: [
        [r2(gx), r2(d / 2)],
        [r2(gx), r2(z(-d / 4, d / 5))],
      ],
      terrasse: [r2(hx), r2(hy - hd / 2 - 1.7), 6.4, 3.2],
      beete: R() < 0.6 ? [[r2(z(-w / 4, w / 4)), r2(z(-d / 3, 0)), r2(z(2, 5)), r2(z(1.2, 4))]] : [],
      baeume,
      straeucher,
      hecken,
      sonne: { az: r2(z(125, 225)), hoehe: r2(z(34, 60)) },
      rasen: [104 + 46 * trocken, 128 + 16 * trocken, 74 + 24 * trocken],
      monat: 5 + Math.floor(R() * 4),
    };
  }

  const EINFAHRT = [-10.2, 15.8, 3.6, 15.6],
    SCHUPPEN = [0.6, -6.4, 4.4, 3.2];
  // ---------------- the picture ----------------
  function garten(nr = 1, o = {}) {
    const S = nr === 1 ? fest() : gezogen(nr),
      R = zufall(nr * 104729 + 17),
      nz = rauschen(R),
      xs = S.grenze.map(p => p[0]),
      ys = S.grenze.map(p => p[1]),
      x0 = Math.floor(Math.min(...xs) - 16),
      y0 = Math.ceil(Math.max(...ys) + 12),
      W = Math.round((Math.max(...xs) + 16 - x0) / Q),
      H = Math.round((y0 - Math.min(...ys) + 12) / Q),
      n = W * H,
      hoch = new Float32Array(n), // height above the ground
      was = new Uint8Array(n), // 0 ground, 1 leaves, 2 roof, 3 bare branches
      F = new Float32Array(n * 3),
      ir = new Float32Array(n),
      px = x => (x - x0) / Q - 0.5,
      py = y => (y0 - y) / Q - 0.5;
    // the ground: lawn, the street, ways, beds
    const strasse = Math.max(...ys) + 3;
    for (let j = 0, i = 0; j < H; j++)
      for (let k = 0; k < W; k++, i++) {
        const x = x0 + (k + 0.5) * Q,
          y = y0 - (j + 0.5) * Q,
          g = 1 + 0.07 * nz(x * 0.23, y * 0.23) + 0.05 * nz(x * 1.1 + 9, y * 1.1) + 0.05 * (R() - 0.5),
          gelb = 10 * nz(x * 0.16 + 31, y * 0.16);
        let c = [S.rasen[0] * g + gelb, S.rasen[1] * g + 0.3 * gelb, S.rasen[2] * g],
          nir = 178 * g;
        if (y > strasse) {
          const v = 128 + 5 * nz(x * 0.7, y * 0.7) + 8 * R();
          c = [v, v, v - 2];
          nir = v * 0.8;
        }
        F.set(c, i * 3);
        ir[i] = nir;
      }
    const flaeche = (P, farbe, nir, f) => {
      const [a, b] = [P[0], P[2]];
      for (let j = Math.max(0, Math.ceil(py(b[1]))); j <= Math.min(H - 1, py(a[1])); j++)
        for (let k = Math.max(0, Math.ceil(px(a[0]))); k <= Math.min(W - 1, px(b[0])); k++) {
          const v = 1 + f * nz(k * 0.31, j * 0.31) + 0.1 * (R() - 0.5),
            i = j * W + k;
          F.set(farbe.map(c => c * v), i * 3); // prettier-ignore
          ir[i] = nir * v;
        }
    };
    for (const b of S.beete) flaeche(kasten(...b), [112, 94, 76], 105, 0.12);
    flaeche(kasten(...S.terrasse), [168, 160, 146], 130, 0.04);
    for (let i = 1; i < S.weg.length; i++) {
      const [a, b] = [S.weg[i - 1], S.weg[i]],
        N = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
      for (let k = 0; k <= N; k++)
        flaeche(kasten(a[0] + ((b[0] - a[0]) * k) / N, a[1] + ((b[1] - a[1]) * k) / N, 1.2, 0.7), [174, 168, 156], 130, 0.05); // prettier-ignore
    }
    if (o.boden) {
      flaeche(kasten(...EINFAHRT), [150, 146, 140], 118, 0.05);
      flaeche(kasten(...SCHUPPEN), [158, 92, 70], 84, 0.05);
      const [a, , b] = kasten(...SCHUPPEN);
      for (let j = Math.ceil(py(b[1])); j <= py(a[1]); j++) for (let k = Math.ceil(px(a[0])); k <= px(b[0]); k++) ((hoch[j * W + k] = 2.6), (was[j * W + k] = 2)); // prettier-ignore
    }
    // houses: a roof with two sides, the ridge along the longer one
    for (const [x, y, w, d] of [S.haus, ...S.nachbarn]) {
      const T = R() < 0.55 ? [158, 88, 66] : [104, 104, 110],
        P = kasten(x, y, w + 1, d + 1);
      for (let j = Math.max(0, Math.ceil(py(P[2][1]))); j <= Math.min(H - 1, py(P[0][1])); j++)
        for (let k = Math.max(0, Math.ceil(px(P[0][0]))); k <= Math.min(W - 1, px(P[2][0])); k++) {
          const i = j * W + k,
            v = 1 + 0.05 * nz(k * 0.4, j * 0.4) + 0.09 * (R() - 0.5),
            q = Math.abs(y0 - (j + 0.5) * Q - y) / (d / 2 + 0.5);
          hoch[i] = 4.4 + 4 * (1 - q);
          was[i] = 2;
          F.set(T.map(c => c * v), i * 3); // prettier-ignore
          ir[i] = T[0] * 0.85 * v;
        }
    }
    // leaves: a dome with clumps, its rim uneven
    const blatt = (i, h, g, v) => {
      if (h <= hoch[i]) return;
      hoch[i] = h;
      const kahl = o.kahl && !g.nadel;
      if (kahl) {
        // bare: a net of twigs, the ground shows between them
        if (R() < 0.62) {
          hoch[i] = h * 0.4;
          return;
        }
        was[i] = 3;
        F.set([118 * v, 106 * v, 94 * v], i * 3);
        ir[i] = 112 * v;
        return;
      }
      was[i] = 1;
      F.set(g.f.map(c => c * v * 1.18), i * 3); // prettier-ignore
      ir[i] = g.n * v;
    };
    const krone = (x, y, k, h, art, saat) => {
      const g = LAUB[art],
        r = k / 2;
      for (let j = Math.max(0, Math.floor(py(y + r * 1.25))); j <= Math.min(H - 1, py(y - r * 1.25)); j++)
        for (let m = Math.max(0, Math.floor(px(x - r * 1.25))); m <= Math.min(W - 1, px(x + r * 1.25)); m++) {
          const u = x0 + (m + 0.5) * Q - x,
            v = y0 - (j + 0.5) * Q - y,
            d = Math.hypot(u, v),
            w = Math.atan2(v, u),
            rand =
              r *
              (1 + 0.13 * nz(Math.cos(w) * 1.6 + saat, Math.sin(w) * 1.6 + saat) + 0.05 * nz(u * 2.1 + saat, v * 2.1)),
            t = d / rand;
          if (t >= 1) continue;
          const klump = nz(u * 1.15 + saat * 3, v * 1.15) * 0.65 + nz(u * 2.6 + saat, v * 2.6 + 7) * 0.35,
            dom = g.b > 1.2 ? 1 - t : Math.sqrt(1 - t * t),
            hh = h * (1 - Math.min(0.75, g.b * 0.55)) + h * Math.min(0.75, g.b * 0.55) * dom + g.k * k * klump;
          blatt(j * W + m, Math.max(0.4, hh), g, 1 + 0.12 * klump + 0.16 * (R() - 0.5));
        }
    };
    S.baeume.forEach(([x, y, k, h, art], i) => krone(x, y, k, h, art, i * 5.3 + nr));
    S.straeucher.forEach(([x, y, k, h], i) => krone(x, y, k, h, 'strauch', i * 3.7 + 50 + nr));
    for (const q of S.hecken) {
      const [a, b] = q.linie,
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / l,
        uy = (b[1] - a[1]) / l,
        g = LAUB[q.art],
        rr = q.breite / 2 + 0.4;
      for (
        let j = Math.max(0, Math.floor(py(Math.max(a[1], b[1]) + rr)));
        j <= Math.min(H - 1, py(Math.min(a[1], b[1]) - rr));
        j++
      )
        // prettier-ignore
        for (let m = Math.max(0, Math.floor(px(Math.min(a[0], b[0]) - rr))); m <= Math.min(W - 1, px(Math.max(a[0], b[0]) + rr)); m++) { // prettier-ignore
          const x = x0 + (m + 0.5) * Q - a[0],
            y = y0 - (j + 0.5) * Q - a[1],
            s = x * ux + y * uy,
            t = Math.abs(x * uy - y * ux),
            rand = (q.breite / 2) * (1 + 0.16 * nz(s * 1.3 + nr, t < 0.01 ? 0 : 3));
          if (s < 0 || s > l || t > rand) continue;
          const klump = nz(x * 2.2, y * 2.2);
          blatt(j * W + m, q.hoehe + 0.16 * klump, g, 1 + 0.12 * klump + 0.18 * (R() - 0.5));
        }
    }
    // the sun: which pixels lie in the shadow of something, and how the slopes face it
    const az = (S.sonne.az * Math.PI) / 180,
      tan = Math.tan((S.sonne.hoehe * Math.PI) / 180),
      sx = Math.sin(az), // towards the sun, east and north
      sy = Math.cos(az),
      max = hoch.reduce((a, b) => Math.max(a, b), 0),
      licht = new Float32Array(n);
    for (let j = 0, i = 0; j < H; j++)
      for (let k = 0; k < W; k++, i++) {
        const h = hoch[i];
        let frei = 1;
        for (let s = 1.5; s * Q * tan < max - h; s += s < 12 ? 1 : 2) {
          const u = Math.round(k + sx * s),
            v = Math.round(j - sy * s);
          if (u < 0 || v < 0 || u >= W || v >= H) break;
          const q = hoch[v * W + u] - h - s * Q * tan;
          if (q > 0) {
            frei = was[v * W + u] === 3 ? 0.55 : Math.min(frei, clamp(1 - q * 4, 0, 1));
            if (!frei) break;
          }
        }
        let l = 1;
        if (was[i]) {
          const e = (hoch[i + (k < W - 1 ? 1 : 0)] - hoch[i - (k > 0 ? 1 : 0)]) / (2 * Q),
            f = (hoch[i - (j > 0 ? W : 0)] - hoch[i + (j < H - 1 ? W : 0)]) / (2 * Q),
            c = Math.cos(Math.atan(tan)),
            m = Math.hypot(1, e, f);
          l = clamp((Math.sin(Math.atan(tan)) - c * (e * sx + f * sy)) / m / Math.sin(Math.atan(tan)), 0.15, 1.5);
          if (was[i] === 1) l = 0.35 + 0.65 * l;
        }
        licht[i] = 0.3 + 0.7 * l * frei;
      }
    // the camera: a slight blur, noise, the blue of the sky in the shadows
    const bild = new Uint8ClampedArray(n * 4),
      cir = new Uint8ClampedArray(n * 4),
      K = o.rauschen === undefined ? 4 : o.rauschen;
    for (let j = 0, i = 0; j < H; j++)
      for (let k = 0; k < W; k++, i++) {
        let r = 0,
          g = 0,
          b = 0,
          m = 0,
          s = 0;
        for (let v = -1; v < 2; v++)
          for (let u = -1; u < 2; u++) {
            const p = clamp(j + v, 0, H - 1) * W + clamp(k + u, 0, W - 1),
              w = (u ? 0.5 : 1) * (v ? 0.5 : 1),
              l = licht[p] * w;
            r += F[p * 3] * l;
            g += F[p * 3 + 1] * l;
            b += F[p * 3 + 2] * (l + 0.06 * w * (1 - licht[p]));
            m += ir[p] * l;
            s += w;
          }
        const q = () => (R() - R()) * K,
          a = i * 4;
        bild[a] = r / s + q();
        bild[a + 1] = g / s + q();
        bild[a + 2] = b / s + q();
        cir[a] = m / s + q();
        cir[a + 1] = r / s + q();
        cir[a + 2] = g / s + q();
        bild[a + 3] = cir[a + 3] = 255;
      }
    // ---------------- what is true, and the packet that goes with it ----------------
    const wahrheit = [
      ...S.baeume.map(([x, y, k, h, art]) => ({ typ: 'baum', x, y, krone: k, hoehe: h, art })),
      ...S.straeucher.map(([x, y, k, h]) => ({ typ: 'strauch', x, y, krone: k, hoehe: h })),
      ...S.hecken.map(q => ({ typ: 'hecke', linie: q.linie, breite: q.breite, hoehe: q.hoehe })),
      ...(o.boden ? [{ typ: 'flaeche', art: 'hof', umriss: kasten(...EINFAHRT) }, { typ: 'haus', funktion: 'schuppen', grundriss: kasten(...SCHUPPEN) }] : []), // prettier-ignore
    ];
    const paket = {
      v: 1,
      id: 'muster' + nr,
      name: 'Mustergarten ' + nr,
      ort: { lat: 52.4042, lon: 13.0385, land: 'DE', bundesland: 'BB', hoehe: 35, zeitzone: 'Europe/Berlin' },
      grenze: S.grenze,
      bestand: [
        { id: 'haus1', typ: 'haus', grundriss: kasten(...S.haus), traufe: 4.4, first: 8.4, az: 90, dach: 'sattel', funktion: 'wohnhaus', quelle: 'lod2', sicher: 0.95 },
        { id: 'weg1', typ: 'weg', linie: S.weg, breite: 1.2, belag: 'platten', quelle: 'osm', sicher: 0.7 },
      ], // prettier-ignore
      umgebung: {
        radius: 40,
        haeuser: S.nachbarn.map(q => ({ grundriss: kasten(...q), traufe: 4.4, first: 8.4, dach: 'sattel', az: 90 })),
      },
      quellen: [{ was: 'Grundstück, Häuser, Bäume, Luftbild', von: 'erfunden für Tests', lizenz: 'frei', stand: '2026-12-27', link: '' }], // prettier-ignore
    };
    const stand = `2024-${String(o.kahl ? 3 : S.monat).padStart(2, '0')}-18`;
    return {
      bild: {
        data: { width: W, height: H, data: bild },
        x0,
        y0,
        mProPx: Q,
        stand,
        quelle: 'erfunden',
        infrarot: { width: W, height: H, data: cir },
      },
      paket,
      wahrheit,
      sonne: S.sonne,
    };
  }
  return { garten };
})();
