// ===================== natur-hirnholz 1: what wood looks like where it is cut (GBHIRNBILD, pure) =====================
// End grain painted from the rules by which a trunk grows, pixel by pixel – no photo, no canvas, so it runs in node too (tests, pictures to look at):
//   year rings of uneven width (wide in youth, narrow in dry years), light early wood and dark late wood; ring-porous kinds (oak, ash, robinia) with a row
//   of pores where the year begins, needle wood with a hard dark edge where it ends, beech and walnut nearly even; rays from the pith outwards, new ones
//   where the old ones part; heartwood and sapwood with a border that follows a ring only roughly; a pith beside the middle; drying checks – one long, V-shaped,
//   and many short ones along the rays; the marks of the chain saw; bark round it.
// Three views of the same trunk, in the measures of the real thing, so that every face of a piece fits the others:
//   'stirn'  a whole slice, bark to bark: the unit square is the box round the trunk (0.5, 0.5: its middle)
//   'fein'   16 × 16 cm of a big trunk between pith and bark, pores and rays visible: for blocks and boards seen from near
//   'lang'   160 × 40 cm of a sawn face above the pith: the rings cut lengthwise – parabolas, streaks of pores; repeats along u
//   'satz'   four whole slices of four trunks in one picture, for paths and places
//   GBHIRNBILD.ARTEN[id]                  the kinds of wood: colours, year rings, what they are good for outside
//   GBHIRNBILD.maler(blick, art, grau)    → (u, v) => [r, g, b] 0 … 1 (sRGB)     grau: silvered by rain and sun (true | false)
//   GBHIRNBILD.zeile(M, N, j, out)        row j of a picture of N × N into the bytes of out (RGBA)
export const GBHIRNBILD = (() => {
  const TAU = Math.PI * 2,
    clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
    glatt = (a, b, x) => {
      const t = clamp((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    mix = (a, b, t) => a + (b - a) * t;
  // always the same: numbers 0 … 1 from integers
  const h2 = (i, j) => {
    let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  // soft noise, about −1 … 1; px: it repeats after px steps along x
  function rausch(x, y, k = 0, px = 0) {
    const i = Math.floor(x),
      j = Math.floor(y),
      fx = x - i,
      fy = y - j,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy),
      m = a => (px ? ((a % px) + px) % px : a) + k * 1013,
      a = h2(m(i), j),
      b = h2(m(i + 1), j),
      c = h2(m(i), j + 1),
      d = h2(m(i + 1), j + 1);
    return 2 * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) - 1;
  }
  // ---------------- the kinds ----------------
  // kern, splint: colours of heartwood and sapwood (sRGB 0 … 255), jahr: a year ring in mm, sp: the sapwood's width in mm, spaet: how dark the late wood
  // is, poren: 0 none to see … 1 a row of big ones, strahl: how clearly the rays show, rau: of the bark
  // aussen: what it bears outside (years as a slice in the ground, honest rule of thumb), kg: air-dry per m³, klasse: natural durability after EN 350
  const ARTEN = {
    eiche: {
      name: 'Eiche',
      kern: [166, 130, 90],
      splint: [205, 172, 127],
      jahr: 2.3,
      sp: 24,
      spaet: 0.2,
      nadel: 0,
      poren: 1,
      strahl: 1,
      rinde: [74, 62, 52],
      jahre: '8 bis 12',
      kg: 690,
      klasse: '2',
    },
    laerche: {
      name: 'Lärche',
      kern: [180, 128, 88],
      splint: [217, 188, 146],
      jahr: 2.6,
      sp: 16,
      spaet: 0.46,
      nadel: 1,
      poren: 0,
      strahl: 0.12,
      rinde: [96, 68, 54],
      jahre: '5 bis 8',
      kg: 590,
      klasse: '3',
    },
    esche: {
      name: 'Esche',
      kern: [205, 175, 134],
      splint: [222, 199, 160],
      jahr: 3.1,
      sp: 60,
      spaet: 0.17,
      nadel: 0,
      poren: 0.85,
      strahl: 0.2,
      weich: 30,
      rinde: [112, 106, 94],
      jahre: '2 bis 4',
      kg: 680,
      klasse: '5',
    },
    nuss: {
      name: 'Nussbaum',
      kern: [110, 77, 54],
      splint: [192, 163, 126],
      jahr: 3.4,
      sp: 30,
      spaet: 0.24,
      nadel: 0,
      poren: 0.35,
      strahl: 0.15,
      rinde: [98, 92, 84],
      jahre: '4 bis 7',
      kg: 640,
      klasse: '3',
    },
    buche: {
      name: 'Buche',
      kern: [196, 156, 122],
      splint: [208, 174, 142],
      jahr: 2.1,
      sp: 80,
      spaet: 0.13,
      nadel: 0,
      poren: 0.08,
      strahl: 0.65,
      weich: 45,
      rinde: [128, 126, 118],
      jahre: '2 bis 4',
      kg: 720,
      klasse: '5',
    },
    robinie: {
      name: 'Robinie',
      kern: [158, 126, 76],
      splint: [212, 194, 150],
      jahr: 3.6,
      sp: 9,
      spaet: 0.22,
      nadel: 0,
      poren: 0.9,
      strahl: 0.3,
      rinde: [92, 78, 62],
      jahre: '15 bis 20',
      kg: 770,
      klasse: '1–2',
    },
  };
  const IDS = Object.keys(ARTEN);
  // the years of a trunk of R mm: where each ends [mm], from the pith outwards
  const JAHRE = new Map();
  function jahre(art, R, nr = 0) {
    const key = art + R + '/' + nr;
    if (JAHRE.has(key)) return JAHRE.get(key);
    const A = ARTEN[art],
      k = IDS.indexOf(art) * 97 + 5 + nr * 389,
      L = [0];
    for (let r = 0, i = 0; r < R * 1.3 && i < 900; i++) {
      const t = r / R,
        klima = 0.74 + 0.5 * h2(i, k) + (h2(i, k + 1) > 0.9 ? -0.32 : 0), // a dry summer
        w = A.jahr * (1.55 - 0.85 * glatt(0, 0.7, t)) * klima;
      r += Math.max(0.55, w);
      L.push(r);
    }
    // a table: which year a tenth of a millimetre lies in
    const T = new Uint16Array(Math.ceil(R * 1.3 * 10) + 2);
    for (let i = 0, j = 0; i < T.length; i++) {
      while (j + 2 < L.length && L[j + 1] < i / 10) j++;
      T[i] = j;
    }
    const J = { L, T, R };
    JAHRE.set(key, J);
    return J;
  }
  const grauTon = [139, 133, 123];
  // the wood at the radius r (mm) and the angle a, mm: how far along the ring in mm (for pores), px: millimetres a pixel covers
  // → brightness factor and share of heartwood
  function faser(A, J, r, a, px, k, laengs) {
    const i = J.T[clamp((r * 10) | 0, 0, J.T.length - 1)],
      r0 = J.L[i],
      w = J.L[i + 1] - r0 || 1,
      p = clamp((r - r0) / w, 0, 1),
      // where a year is narrower than two pixels its lines melt into one tone
      schaerfe = clamp(w / (px * 2.2), 0.25, 1);
    let f = 1,
      warm = 0;
    if (A.nadel) {
      const s = glatt(0.42, 0.92, p) * (1 - 0.6 * glatt(0.97, 1, p));
      f -= A.spaet * s * schaerfe;
      warm += 0.5 * s * schaerfe;
    } else {
      // leaf wood: a fine dark line where the year ends, the late wood denser
      f -= A.spaet * (0.55 * glatt(0.25, 1, p) + 0.6 * glatt(0.86, 0.98, p)) * schaerfe;
      f += 0.05 * (1 - p) * schaerfe;
    }
    f *= 0.95 + 0.1 * h2(i, k + 3); // every year its own tone
    // pores: a row of dots at the year's beginning (lengthwise: dashes)
    if (A.poren > 0.02) {
      const q = laengs ? a : a * r,
        band = p < 0.3 ? 1 : 0.16,
        g = Math.max(0.34, px * 0.9),
        u = Math.floor(q / (laengs ? 9 : g * 1.5)),
        v = Math.floor(r / g);
      if (h2(u + i * 71, v + k * 7) < 0.55 * band * Math.min(1, A.poren + 0.2))
        f *= 1 - 0.42 * A.poren * (laengs ? 0.75 : 1) * clamp(0.5 / g, 0.35, 1);
    }
    return [f, warm];
  }
  // the rays: lines from the pith, more of them farther out; → 0 … 1
  function strahlen(r, a, px, k) {
    let s = 0;
    for (const [n, ab] of [
      [64, 0],
      [128, 26],
      [256, 62],
      [512, 130],
    ]) {
      if (r < ab) break;
      const x = ((a / TAU + 1) % 1) * n,
        i = Math.floor(x),
        m = 0.5 + 0.7 * (h2(i, k + n) - 0.5),
        d = (Math.abs(x - i - m) / n) * TAU * r,
        st = 0.25 + 0.75 * h2(i, k + n + 1),
        b = Math.max(px * 0.55, 0.16 + 0.22 * st);
      // (a ray comes and goes along its way)
      if (d < b * 2)
        s = Math.max(s, st * (1 - glatt(b * 0.6, b * 2, d)) * (0.45 + 0.55 * h2(i, Math.floor(r / 14) + k)));
    }
    return s * clamp(0.32 / px, 0.35, 1);
  }
  // drying checks: [angle, from, to (0 … 1 of the radius), width at the outside in mm, seed]
  function risse(k, grau, R) {
    const L = [[h2(k, 1) * TAU, 0.02, 1.02, R * 0.028 * (grau ? 1.5 : 0.75), 1]],
      n = grau ? 34 : 9;
    for (let i = 0; i < n; i++) {
      const v = h2(k + i, 2) * 0.62,
        l = 0.12 + 0.34 * h2(k + i, 3);
      L.push([
        ((i + 0.8 * h2(k + i, 4)) / n) * TAU,
        v,
        Math.min(0.97, v + l),
        0.55 + 0.9 * h2(k + i, 5) * (grau ? 1.5 : 0.8),
        i + 2,
      ]);
    }
    return L;
  }
  function riss(L, r, a, R, px) {
    let t = 0;
    const q = r / R;
    for (const [w, v, b, br, k] of L) {
      if (q < v || q > b) continue;
      let d = a - w - 0.035 * rausch(q * 7, k, 9);
      d -= Math.round(d / TAU) * TAU;
      const mm = Math.abs(d) * r;
      if (mm > br * 2 + px * 2) continue;
      // the long one opens towards the bark, the others are widest in their middle
      const s = k === 1 ? br * (0.12 + 0.88 * q) : br * Math.sin(((q - v) / (b - v)) * Math.PI) * 0.5;
      t = Math.max(t, (1 - glatt(s * 0.7, s + px * 0.8, mm)) * clamp((s * 2) / px, 0, 1));
    }
    return t;
  }
  function maler(blick, art, grau = false, nr = 0) {
    if (blick === 'satz') {
      // four slices of four trunks in one picture, for grounds of hundreds: quarter q = (u > 0.5) + 2 (v > 0.5)
      const M = [0, 1, 2, 3].map(q => maler('stirn', art, grau, q + 1));
      return (u, v, px) => M[(u >= 0.5 ? 1 : 0) + (v >= 0.5 ? 2 : 0)]((u * 2) % 1, (v * 2) % 1, px);
    }
    const A = ARTEN[art] || ARTEN.eiche,
      k = (IDS.indexOf(art) + 1) * 31 + nr * 211;
    const aus = [0, 0, 0];
    // base colour, brightness, silver
    const farbe = (kern, f, warm, g, dunkel) => {
      for (let i = 0; i < 3; i++) {
        let c = mix(A.splint[i], A.kern[i], kern) * f;
        if (warm) c *= [1, 0.93, 0.85][i] ** warm;
        if (g) c = mix(c, grauTon[i] * (0.32 + 0.72 * f), g);
        aus[i] = clamp((c * (1 - dunkel)) / 255, 0, 1);
      }
      return aus;
    };
    if (blick === 'lang') {
      // a sawn face lengthwise: 1600 × 400 mm, the plane h mm above the pith; the trunk is never quite straight – that makes the parabolas
      const R = 230,
        J = jahre(art, R);
      return (u, v, px = 0.8) => {
        const U = u - Math.floor(u),
          x = U * 8, // (whole steps, so that it repeats)
          y =
            (v - 0.5) * 400 +
            16 * rausch(x * 0.5, 0.3, k, 4) +
            5 * rausch(x, 7.7, k, 8) +
            3 * rausch(x * 2, v * 6, k + 1, 16),
          h = 34 + 26 * rausch(x * 0.5, 11.3, k + 2, 4) + 9 * rausch(x, 3.1, k + 2, 8),
          r = Math.hypot(y, h) + 1.2 * rausch(x * 4, v * 30, k + 3, 32),
          [f0, warm] = faser(A, J, r, U * 1600, Math.max(px, 0.5), k, true),
          kern = 1 - glatt(R - A.sp - 40 - (A.weich || 0), R - A.sp - 30 + (A.weich || 0), r),
          // fibres: long fine streaks, and a broad shimmer
          st =
            0.055 * rausch(x * 7, v * 190, k + 4, 56) +
            0.045 * rausch(x * 3, v * 70, k + 5, 24) +
            0.03 * rausch(x, v * 9, k + 6, 8);
        let f = f0 + st,
          d = 0;
        // needle wood: a few small knots
        if (A.nadel || art === 'robinie')
          for (let i = 0; i < 3; i++) {
            const kx = h2(i, k + 40) * 1600,
              ky = 60 + h2(i, k + 41) * 280,
              rr = 7 + 8 * h2(i, k + 42),
              e = Math.hypot((U * 1600 - kx) / 1.5, v * 400 - ky) / rr;
            if (e < 1) f *= 0.62 + 0.14 * Math.sin(e * 16);
            else if (e < 1.9) f *= 1 - 0.22 * (1.9 - e);
          }
        if (grau) {
          // silvered: the soft early wood washed out, fine checks along the fibre
          const c = rausch(x * 1.5, v * 250, k + 7, 12);
          d = c > 0.6 ? 0.42 * glatt(0.6, 0.85, c) : 0;
          f = 1 + (f - 1) * 1.35;
        }
        return farbe(kern, f, warm, grau ? 0.8 + 0.12 * rausch(x, v * 5, k + 8, 8) : 0, d);
      };
    }
    if (blick === 'fein') {
      const R = 330,
        J = jahre(art, R);
      return (u, v, px = 0.31) => {
        const x = u * 160 - 70,
          y = v * 160 + 96,
          r = Math.hypot(x, y) * (1 + 0.012 * rausch(u * 2.3, v * 2.3, k)) + 1.6 * rausch(u * 9, v * 9, k + 1),
          a = Math.atan2(y, x) + 0.004 * rausch(u * 6, v * 6, k + 2),
          [f0, warm] = faser(A, J, r, a, px, k, false),
          s = A.strahl * strahlen(r, a, px, k),
          kern = 1 - 0.25 * glatt(0.2, 0.8, rausch(u * 1.7, v * 1.7, k + 3));
        let f = f0 * (1 + 0.035 * rausch(u * 60, v * 60, k + 4) + 0.04 * rausch(u * 3, v * 3, k + 5)),
          d = 0;
        f += 0.2 * s * (art === 'buche' ? -0.9 : 1);
        if (grau) {
          // checks along the rays, dirt in the pores
          const c = rausch(a * 210, r * 0.02, k + 6);
          d = c > 0.6 ? 0.55 * glatt(0.6, 0.85, c) : 0;
          f = 1 + (f - 1) * 1.3 - 0.06;
        }
        return farbe(kern, f, warm, grau ? 0.72 : 0, d);
      };
    }
    // a whole slice: 36 cm across bark to bark
    const R = 180,
      dick = R * (art === 'buche' ? 0.03 : art === 'eiche' || art === 'robinie' ? 0.085 : 0.065),
      Ri = R - dick,
      J = jahre(art, Ri, nr),
      C = risse(k, grau, Ri),
      mx = 0.07 * (h2(k, 21) - 0.5) * 2,
      my = 0.09 * (h2(k, 22) - 0.5) * 2;
    return (u, v, px = 0.7) => {
      const x = (u - 0.5) * 2 * R,
        y = (v - 0.5) * 2 * R,
        aussen = Math.hypot(x, y),
        wa = Math.atan2(y, x),
        // the pith lies beside the middle: the years are pushed over with it, the bark's edge stays round
        q = 1 - clamp(aussen / Ri, 0, 1),
        x1 = x - mx * R * q,
        y1 = y - my * R * q,
        a = Math.atan2(y1, x1),
        r =
          Math.hypot(x1, y1) *
            (1 +
              0.03 * Math.sin(a * 2 + k) * (1 - 0.6 * q) +
              0.018 * Math.sin(a * 3 + k * 1.7) +
              0.012 * rausch(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, k)) +
          0.5 * rausch(x * 0.12, y * 0.12, k + 1);
      const rand = Ri + 1.6 * rausch(Math.cos(wa) * 14, Math.sin(wa) * 14, k + 11);
      if (aussen > rand) {
        // bark: the pale bast inside, then layers of brown, broken outside
        const t = clamp((aussen - rand) / dick, 0, 1),
          g =
            0.78 +
            0.3 * rausch(x * 0.35, y * 0.35, k + 12) -
            0.18 * Math.sin(t * 13 + 3 * rausch(x * 0.1, y * 0.1, k + 13)),
          b = 1 - glatt(0.05, 0.22, t);
        for (let i = 0; i < 3; i++)
          aus[i] = clamp((mix(mix(A.rinde[i], 128 - i * 8, grau ? 0.3 : 0), A.splint[i] * 0.72, b) * g) / 255, 0, 1);
        return aus;
      }
      const [f0, warm] = faser(A, J, r, a, px, k, false),
        kern =
          1 -
          glatt(
            Ri - A.sp - 1.5 - (A.weich || 0),
            Ri - A.sp + 1.5 + (A.weich || 0),
            r + 2 * rausch(Math.cos(a) * 5, Math.sin(a) * 5, k + 14)
          ),
        s = A.strahl * strahlen(r, a, px, k),
        c = riss(C, r, a, Ri, px);
      // the chain saw's marks: slightly bent lines, not everywhere alike
      const sm =
          Math.sin((y + 0.0009 * x * x + 3 * rausch(x * 0.02, y * 0.02, k + 15)) * 0.86) *
          (0.4 + 0.6 * rausch(x * 0.015, y * 0.03, k + 16)),
        fl = rausch(x * 0.018, y * 0.018, k + 17);
      let f =
          f0 * (1 + 0.03 * sm + 0.05 * fl + 0.03 * rausch(x * 1.1, y * 1.1, k + 18)) +
          0.14 * s * (art === 'buche' ? -0.9 : 1),
        d = 0.86 * c;
      if (r < 2.4) f *= 0.6; // the pith
      if (grau) {
        f = 1 + (f - 1) * 1.35 - 0.04;
        d = Math.max(d, 0.16 * glatt(0.1, 0.7, fl));
      } else f -= 0.05 * glatt(0.75, 1, r / Ri); // (the outside dries first)
      return farbe(kern, f, warm, grau ? 0.74 + 0.1 * fl : 0, d);
    };
  }
  // millimetres one pixel covers, of a picture of N × N
  const PX = { stirn: 360, satz: 720, fein: 160, lang: 400 };
  function zeile(M, blick, N, j, out) {
    const px = PX[blick] / N;
    for (let i = 0; i < N; i++) {
      // (v upwards, as three.js turns a picture made of numbers: row 0 is v = 0)
      const c = M((i + 0.5) / N, (j + 0.5) / N, px),
        o = (j * N + i) * 4;
      out[o] = c[0] * 255 + 0.5;
      out[o + 1] = c[1] * 255 + 0.5;
      out[o + 2] = c[2] * 255 + 0.5;
      out[o + 3] = 255;
    }
  }
  return { ARTEN, IDS, maler, zeile, jahre, rausch, h2, BLICKE: Object.keys(PX) };
})();
if (typeof window !== 'undefined') window.GBHIRNBILD = GBHIRNBILD;
