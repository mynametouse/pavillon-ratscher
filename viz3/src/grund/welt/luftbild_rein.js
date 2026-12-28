// ===================== planer: the aerial photo in the 3D garden – which piece of the ground, and what is drawn over it (LUFTREIN, pure) =====================
//   LUFTREIN.kasten(grenze) → { x0, x1, y0, y1, mProPx }   a square with the border and room round it, whole metres
//   LUFTREIN.umland(grenze) → the same, larger: the land round the property (welt/luftboden.js)
//   LUFTREIN.licht(pixels) → how much brighter or darker the photo is to be        .wende(pixels, w, h) → the picture with its first row in the south
//   LUFTREIN.dunst(pixels) → 0 … 1, how much haze was taken out of them (in place): most photos have blue shadows, as if water lay there
//   LUFTREIN.winter(pixels) → 0 … 1, how much of a winter photo it is        .sommer(pixels, that, from, to)   what grows is made green (in place), stone and roofs stay
//   LUFTREIN.schatten(pixels, LUFTREIN.mittel(pixels), from, to)   its shade made lighter (in place): the garden throws its own
//   LUFTREIN.stein(pixels, w, h, i, j) → is that place bare stone
//   LUFTREIN.deckt(picture of wende, mask, w, h)   the mask's red (rows from the north) as the picture's fourth channel, nothing where the photo has no picture
//   LUFTREIN.linien(paket, kasten) → { haus: [{ id, foot }], nb: [outline … next door], weg: [line …], bach: [line …] }   ways and water by both their edges
import { GBFORM } from '../../gbau/gb_form.js';
export const LUFTREIN = (() => {
  const RAND = 25, // so much is seen round the border (m)
    MIND = 100, // … and the piece is never smaller
    PX = 2000; // no service has to draw more than this a side
  function kasten(P) {
    const [a, b, c, d] = GBFORM.kasten(P),
      s = Math.ceil(Math.max(MIND, Math.max(b - a, d - c) + 2 * RAND)),
      x0 = Math.floor((a + b - s) / 2),
      y0 = Math.floor((c + d - s) / 2);
    return { x0, x1: x0 + s + 1, y0, y1: y0 + s + 1, mProPx: Math.max(0.1, (s + 1) / PX) };
  }
  // the land round it: the near ground (240 m) at least, 60 m beyond the border
  function umland(P) {
    const [a, b, c, d] = GBFORM.kasten(P),
      s = Math.ceil(Math.max(240, Math.max(b - a, d - c) + 120)),
      x0 = Math.floor((a + b - s) / 2),
      y0 = Math.floor((c + d - s) / 2);
    return { x0, x1: x0 + s, y0, y1: y0 + s, mProPx: s / Math.min(1600, Math.round(s / 0.15)) };
  }
  // The states develop their photos very differently. Halfway to one light: the photo of Thuringia, median 0.117 of what white throws back; a dark one stays the darker one
  const linear = v => (v / 255) ** 2.2;
  function licht(d) {
    const n = d.length / 4,
      s = Math.max(1, Math.floor(n / 5000)),
      L = [];
    for (let i = 0; i < n; i += s)
      L.push(0.3 * linear(d[i * 4]) + 0.59 * linear(d[i * 4 + 1]) + 0.11 * linear(d[i * 4 + 2]));
    L.sort((a, b) => a - b);
    return Math.min(1.4, Math.max(0.55, Math.sqrt(0.117 / Math.max(1e-4, L[L.length >> 1]))));
  }
  // Air between the ground and the plane throws back blue light, the same for every pixel: nobody sees it on a light roof, but it turns shade into water. What the darkest
  // twenty-fifth of the picture has too much of is that air; it is taken off all of it (dark object subtraction), and the shade gets back a little of its light.
  const REST = [0.52, 0.68, 0.34]; // (what is left of the darkest: the green of grass in the shade)
  function dunst(d) {
    const n = d.length / 4,
      s = Math.max(1, Math.floor(n / 20000)),
      hell = i => 0.3 * linear(d[i]) + 0.59 * linear(d[i + 1]) + 0.11 * linear(d[i + 2]),
      P = [];
    for (let i = 0; i < n; i += s) P.push([hell(i * 4), i * 4]);
    if (P.length < 50) return 0;
    P.sort((a, b) => a[0] - b[0]);
    const D = P.slice(0, Math.ceil(P.length / 25)),
      [r, g, b] = [0, 1, 2].map(c => D.reduce((q, [, i]) => q + linear(d[i + c]), 0) / D.length),
      k = Math.min(1, Math.max(0, (b / Math.max(1e-5, g) - 0.85) / 0.35));
    if (!k) return 0;
    const dunkel = 0.3 * r + 0.59 * g + 0.11 * b,
      weg = [r, g, b].map((v, c) => k * Math.max(0, v - REST[c] * dunkel)),
      mitte = P[P.length >> 1][0],
      nun = P.map(([, i]) => [0, 1, 2].reduce((q, c) => q + [0.3, 0.59, 0.11][c] * Math.max(0, linear(d[i + c]) - weg[c]), 0)).sort((a, b) => a - b)[P.length >> 1], // prettier-ignore
      mehr = Math.min(1.6, mitte / Math.max(1e-4, nun)),
      T = weg.map(w => Uint8ClampedArray.from({ length: 256 }, (_, v) => { const y = Math.max(0, linear(v) - w) * mehr; return 255 * (y * (1 + 0.8 * k * Math.exp(-y / 0.04))) ** (1 / 2.2); })); // prettier-ignore
    // (pure white or black: there the state's photo ends, see deckt)
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i] + d[i + 1] + d[i + 2];
      if (v === 0 || v === 765) continue;
      for (let c = 0; c < 3; c++) d[i + c] = T[c][d[i + c]];
      if (d[i] + d[i + 1] + d[i + 2] === 0) d[i + 1] = 1;
    }
    return k;
  }
  // Half of the states fly in March, when no leaf hides the ground: their lawns are straw and their woods brown, while everything that grows in 3D stands in leaf. And in June a meadow may be
  // dry. What grows is told from stone by its blue: plants, dry or not, and the soil under them throw back little of it, asphalt, slabs and grit about as much as of the rest; the lighter a
  // place, the more it takes; and tiles are redder than leaves on the ground. A winter shows in the whole of the photo: much straw, hardly any green. Then what grows becomes a summer's green;
  // else only just green, so that one can tell (welt/nahfoto_glsl.js).
  const LIN = Float32Array.from({ length: 256 }, (_, v) => linear(v)),
    AUS = Uint8Array.from({ length: 1025 }, (_, v) => Math.round(255 * (v / 1024) ** (2 / 2.2))), // (by the root of the light: even steps)
    stufe = (a, b, x) => ((x = Math.min(1, Math.max(0, (x - a) / (b - a)))), x * x * (3 - 2 * x));
  // how surely something grows there: its light, its red and its blue over its green
  function pflanze(l, rg, bg) {
    if (bg > 0.91 || l > 0.55 || rg > 2) return 0;
    const hell = stufe(0.12, 0.34, l),
      t = 0.86 - 0.14 * hell,
      z = 1.8 - 0.38 * hell;
    return (1 - stufe(t - 0.05, t + 0.05, bg)) * (1 - stufe(z, z + 0.2, rg)) * (1 - stufe(0.38, 0.55, l));
  }
  // 0 … 1, how much of a winter the photo is
  function winter(d) {
    const n = d.length / 4,
      s = Math.max(1, Math.floor(n / 20000));
    let stroh = 0,
      gruen = 0;
    for (let k = 0; k < n; k += s) {
      const r = LIN[d[k * 4]],
        g = LIN[d[k * 4 + 1]],
        b = LIN[d[k * 4 + 2]],
        l = 0.3 * r + 0.59 * g + 0.11 * b;
      if (l < 0.02) continue;
      if (r < 0.86 * g && b < 0.86 * g) gruen++;
      else if (r > 0.98 * g) stroh += pflanze(l, r / g, b / g);
    }
    return stroh + gruen > 0.02 * (n / s) ? stufe(0.55, 0.72, stroh / (stroh + gruen)) : 0;
  }
  // (in place, the pixels from von up to bis: the page does it in pieces)
  function sommer(d, w, von = 0, bis = d.length / 4) {
    const RG = 0.92 - 0.14 * w,
      BG = 0.72 - 0.24 * w,
      auf = (1 - 0.3 * w) / (0.3 * RG + 0.59 + 0.11 * BG);
    for (let i = von * 4; i < bis * 4; i += 4) {
      const r = LIN[d[i]],
        g = LIN[d[i + 1]];
      if (r < 0.86 * g || g < 0.004) continue;
      const b = LIN[d[i + 2]],
        l = 0.3 * r + 0.59 * g + 0.11 * b,
        k = pflanze(l, r / g, b / g) * stufe(0.86, 0.98, r / g);
      if (k < 0.02) continue;
      const y = l * auf;
      d[i] = AUS[(Math.sqrt(r + (RG * y - r) * k) * 1024) | 0];
      d[i + 1] = AUS[(Math.sqrt(g + (y - g) * k) * 1024) | 0];
      d[i + 2] = AUS[(Math.sqrt(b + (BG * y - b) * k) * 1024) | 0];
    }
  }
  // The shade in the photo is that of its own sun. The garden has a sun too: where its shade fell on the photo's, the ground was black. What is darker than the middle of the picture comes up
  // to it, the more the darker it is, and loses the blue of the sky that alone lights a shade: stone turns grey, what grows green. (in place, the pixels from von up to bis; mitte: mittel(d))
  const mittel = d => {
    const n = d.length / 4,
      s = Math.max(1, Math.floor(n / 20000)),
      L = [];
    for (let k = 0; k < n; k += s) L.push(0.3 * LIN[d[k * 4]] + 0.59 * LIN[d[k * 4 + 1]] + 0.11 * LIN[d[k * 4 + 2]]);
    return L.sort((a, b) => a - b)[L.length >> 1];
  };
  const waechst = (r, g, b, l) => (g - Math.max(r, b)) / l + 0.16 * (1 - stufe(0.03, 0.12, l)) >= 0.02,
    HOCH = Float32Array.from({ length: 1025 }, (_, v) => Math.min(4, (Math.max(v, 1) / 1024) ** -0.5));
  function schatten(d, mitte, von = 0, bis = d.length / 4) {
    for (let i = von * 4; i < bis * 4; i += 4) {
      const r = LIN[d[i]],
        g = LIN[d[i + 1]],
        b = LIN[d[i + 2]],
        l = 0.3 * r + 0.59 * g + 0.11 * b;
      if (l >= mitte || !(d[i] + d[i + 1] + d[i + 2])) continue;
      const f = HOCH[((l / mitte) * 1024) | 0],
        t = Math.min(1, f - 1),
        gruen = waechst(r, g, b, Math.max(1e-4, l));
      d[i] = AUS[(Math.sqrt(f * (r + Math.max(0, (gruen ? 0.7 : 0.94) * g - r) * t)) * 1024) | 0];
      d[i + 1] = AUS[(Math.sqrt(f * g) * 1024) | 0];
      d[i + 2] = AUS[(Math.sqrt(f * (b - Math.max(0, b - (gruen ? 0.8 : 1.15) * g) * t)) * 1024) | 0];
    }
  }
  // stone there, or something growing: the same question as in the shader (welt/nahfoto_glsl.js), for a square of the picture 2 × k + 1 pixels wide. What is dark counts as growing
  function stein(d, w, h, i, j, k = 1) {
    let r = 0,
      g = 0,
      b = 0;
    for (let v = Math.max(0, j - k); v <= Math.min(h - 1, j + k); v++)
      for (let u = Math.max(0, i - k); u <= Math.min(w - 1, i + k); u++) {
        const q = (v * w + u) * 4;
        r += LIN[d[q]];
        g += LIN[d[q + 1]];
        b += LIN[d[q + 2]];
      }
    const l = Math.max(1e-4, 0.3 * r + 0.59 * g + 0.11 * b);
    return (g - Math.max(r, b)) / l + 0.16 * (1 - stufe(0.03, 0.12, l / (2 * k + 1) ** 2)) < 0.02;
  }
  const wort = (d, n) => new Uint32Array(d.buffer, d.byteOffset, n);
  function wende(d, w, h) {
    const aus = new Uint8Array(w * h * 4),
      von = wort(d, w * h),
      nach = wort(aus, w * h);
    for (let j = 0; j < h; j++) nach.set(von.subarray(j * w, (j + 1) * w), (h - 1 - j) * w);
    return aus;
  }
  // (pure white or black: there the state's photo ends)
  function deckt(t, m, w, h) {
    const T = wort(t, w * h);
    for (let j = 0, z = 0; j < h; j++)
      for (let i = 0, a = (h - 1 - j) * w * 4; i < w; i++, z++, a += 4) {
        const c = T[z] & 0xffffff;
        T[z] = c === 0 || c === 0xffffff ? c : c | (m[a] << 24);
      }
  }
  function linien(p, K) {
    const U = p.umgebung || {},
      hier = L => L.some(q => q[0] > K.x0 && q[0] < K.x1 && q[1] > K.y0 && q[1] < K.y1),
      von = typ => p.bestand.filter(d => d.typ === typ),
      kanten = L =>
        L.flatMap(d => {
          if (d.umriss) return [[...d.umriss, d.umriss[0]]];
          const B = GBFORM.band(d.linie, d.breite || 2);
          return [B.l, B.r];
        }).filter(hier);
    return {
      haus: von('haus').map(d => ({ id: d.id, foot: d.grundriss })),
      nb: (U.haeuser || []).map(d => d.grundriss).filter(hier),
      weg: kanten([...von('weg'), ...(U.wege || [])]),
      bach: kanten([...von('wasser'), ...(U.wasser || [])]),
    };
  }
  return { kasten, umland, licht, dunst, winter, sommer, mittel, schatten, stein, wende, deckt, linien };
})();
