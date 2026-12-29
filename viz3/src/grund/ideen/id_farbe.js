// ===================== planer: the colours of a picture (IDFARBE, pure) =====================
// What wood, cushions, stone and flowers of an idea look like, as few colours with a name – and which of them is which. Everything counts in OKLab, where a step looks as large
// in every colour (Björn Ottosson, public domain).
//   IDFARBE.lab(r, g, b)  IDFARBE.hex([L, a, b])  IDFARBE.vonHex('#rrggbb')
//   IDFARBE.palette(px, b, h, { maske, n })   px: the picture as RGBA bytes; maske: 0 … 1 per pixel (only those count) → [{ hex, lab, teil (share), art, name }], the largest first
//        art: 'laub' (green), 'himmel', 'holz', 'stein', 'weiss', 'schwarz', 'bunt' (a flower, a cushion)
//   IDFARBE.bluete(P)     the flower colours in it, as the plant list calls them: ['weiss', 'violett' …]
//   IDFARBE.holz(P, { weiss, dunkel })   → { hex, farbe } the timber in it and the colour of the catalogue that comes nearest (gb_katalog.js FARBEN: natur, honig, grau, schwarz, …), or null
//   IDFARBE.stoff(P)      the colour of the cloth in it: the one that is neither timber nor leaf nor stone, or null
//   IDFARBE.toene(P, { weiss, dunkel }) → { ts, ta, th } what one thing is dyed with: P is the palette of the place in the picture where it is; its cloth, the small cloths on it,
//                         its timber as '8899aa' or ''        weiss, dunkel: the picture as a whole says that wood is painted white, or dark
//   IDFARBE.name(lab)     „Salbeigrün“, „warmes Grau“ …
export const IDFARBE = (() => {
  const { cbrt, hypot, atan2, PI, min, max, round } = Math;
  const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
    gam = v => round(255 * max(0, min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
  function lab(r, g, b) {
    const R = LIN[r],
      G = LIN[g],
      B = LIN[b],
      l = cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B),
      m = cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B),
      s = cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
  }
  function rgb([L, A, B]) {
    const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3,
      m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3,
      s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
    return [
      gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      gam(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ];
  }
  const hex = L => '#' + rgb(L).map(v => v.toString(16).padStart(2, '0')).join(''), // prettier-ignore
    vonHex = h => {
      const n = parseInt(String(h).replace('#', ''), 16);
      return lab((n >> 16) & 255, (n >> 8) & 255, n & 255);
    };
  const ton = L => ((atan2(L[2], L[1]) * 180) / PI + 360) % 360,
    satt = L => hypot(L[1], L[2]),
    fern = (p, q) => hypot((p[0] - q[0]) * 0.8, (p[1] - q[1]) * 1.7, (p[2] - q[2]) * 1.7);
  // what a colour in a garden most likely is
  function art(L) {
    const h = ton(L),
      c = satt(L);
    if (L[0] < 0.24) return 'schwarz';
    if (L[0] > 0.91 && c < 0.035) return 'weiss';
    if (h > 98 && h < 172 && c > 0.028) return 'laub';
    if (h > 205 && h < 275 && L[0] > 0.68 && c > 0.02 && c < 0.13) return 'himmel';
    if (h > 28 && h < 98 && c > 0.032 && c < 0.135 && L[0] < 0.86) return 'holz';
    if (c < 0.04) return 'stein';
    return 'bunt';
  }
  function name(L) {
    const h = ton(L),
      c = satt(L),
      l = L[0],
      vor = l < 0.38 ? 'dunkles ' : l > 0.8 ? 'helles ' : '';
    if (l < 0.22) return 'Schwarz';
    if (c < 0.018) return l > 0.93 ? 'Weiß' : l > 0.75 ? 'Hellgrau' : l > 0.42 ? 'Grau' : 'Anthrazit';
    if (c < 0.045) {
      if (h > 30 && h < 115) return l > 0.88 ? 'Cremeweiß' : l > 0.7 ? 'Sand' : l > 0.45 ? 'warmes Grau' : 'dunkles Braun'; // prettier-ignore
      if (h >= 115 && h < 175) return l > 0.6 ? 'Salbeigrün' : 'Graugrün';
      return l > 0.6 ? 'kühles Grau' : 'Schiefer';
    }
    if (h < 20 || h >= 345) return l > 0.72 ? 'Rosa' : c > 0.14 ? 'Pink' : 'Altrosa';
    if (h < 38) return l > 0.76 ? 'Lachs' : l < 0.42 ? 'Weinrot' : 'Rot';
    if (h < 62) return c > 0.12 ? (l > 0.66 ? 'Orange' : 'Rostrot') : l > 0.66 ? 'Terrakotta' : 'Rotbraun'; // prettier-ignore
    if (h < 84) return c > 0.13 ? 'Honiggelb' : l > 0.72 ? 'helles Holz' : l > 0.46 ? 'Holzbraun' : 'dunkles Holz'; // prettier-ignore
    if (h < 104) return c > 0.1 ? (l > 0.8 ? 'Gelb' : 'Ocker') : 'Oliv';
    if (h < 172) return vor + (c > 0.12 ? 'Grün' : h < 122 ? 'Olivgrün' : 'Blattgrün');
    if (h < 215) return vor + 'Türkis';
    if (h < 282) return vor + 'Blau';
    if (h < 318) return l > 0.72 ? 'Flieder' : 'Violett';
    return l > 0.72 ? 'Zartrosa' : 'Purpur';
  }
  // ---- the colours of the picture: what lies close together counts as one (k-means from seeds on a grid, always the same for the same picture) ----
  function palette(px, b, h, { maske = null, n = 7 } = {}) {
    const schritt = max(1, Math.ceil(Math.sqrt((b * h) / 5200))),
      P = [],
      G = new Map();
    let summe = 0;
    for (let y = schritt >> 1; y < h; y += schritt)
      for (let x = schritt >> 1; x < b; x += schritt) {
        const i = y * b + x,
          w = (maske ? maske[i] : 1) * (px[i * 4 + 3] / 255);
        if (w < 0.25) continue;
        const L = lab(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]);
        P.push([L, w]);
        summe += w;
        // seeds: the fullest cells of a coarse grid; loud colours count more, or a few blossoms would drown in the green
        const k = [round(L[0] * 9), round(L[1] * 26), round(L[2] * 26)].join(),
          e = G.get(k) || { L: [0, 0, 0], w: 0, v: 0 },
          v = w * (1 + 9 * satt(L));
        for (let j = 0; j < 3; j++) e.L[j] += L[j] * w;
        e.w += w;
        e.v += v;
        G.set(k, e);
      }
    if (!P.length) return [];
    const K = [];
    for (const e of [...G.values()].sort((p, q) => q.v - p.v)) {
      const m = e.L.map(v => v / e.w);
      if (K.every(k => fern(k, m) > 0.12)) K.push(m);
      if (K.length >= n + 3) break;
    }
    let S = [];
    for (let t = 0; t < 9; t++) {
      S = K.map(() => [0, 0, 0, 0]);
      for (const [L, w] of P) {
        let bi = 0,
          bd = 9;
        for (let i = 0; i < K.length; i++) {
          const d = fern(K[i], L);
          if (d < bd) [bd, bi] = [d, i];
        }
        const s = S[bi];
        s[0] += L[0] * w;
        s[1] += L[1] * w;
        s[2] += L[2] * w;
        s[3] += w;
      }
      S.forEach((s, i) => s[3] > 0 && (K[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]));
    }
    const L = K.map((k, i) => ({ lab: k, teil: S[i][3] / summe })).filter(e => e.teil > 0.004);
    L.sort((p, q) => q.teil - p.teil);
    // (two that look alike are one)
    const aus = [];
    for (const e of L) {
      const f = aus.find(q => fern(q.lab, e.lab) < 0.075);
      if (f) {
        const w = f.teil + e.teil;
        f.lab = f.lab.map((v, j) => (v * f.teil + e.lab[j] * e.teil) / w);
        f.teil = w;
      } else aus.push(e);
    }
    return aus.slice(0, n).map(e => ({
      hex: hex(e.lab),
      lab: e.lab,
      teil: round(e.teil * 1000) / 1000,
      art: art(e.lab),
      name: name(e.lab),
    }));
  }
  // ---- as the plant list names the colours of blossoms (gplan/pflanzen.json bluete.farbe, grund/klima/arten_neu.js) ----
  const BLUETEN = { weiss: [0.95, 0, 0.012], gelb: [0.86, -0.01, 0.16], orange: [0.74, 0.09, 0.13], rot: [0.54, 0.18, 0.08], rosa: [0.76, 0.12, 0.0], violett: [0.52, 0.09, -0.13], blau: [0.55, -0.02, -0.14] }; // prettier-ignore
  function bluete(P) {
    const G = new Map();
    for (const e of P) {
      if (e.art !== 'bunt' && !(e.art === 'weiss' && e.teil < 0.3)) continue;
      let bn = '',
        bd = 0.2;
      for (const [n, q] of Object.entries(BLUETEN)) {
        const d = hypot((e.lab[0] - q[0]) * 0.45, e.lab[1] - q[1], e.lab[2] - q[2]);
        if (d < bd) [bd, bn] = [d, n];
      }
      if (bn) G.set(bn, (G.get(bn) || 0) + e.teil * (0.4 + satt(e.lab) * 6));
    }
    return [...G].sort((p, q) => q[1] - p[1]).map(e => e[0]);
  }
  // the catalogue's timber colours, as they look on the finished building
  const HOLZ = { natur: '#c9a77c', honig: '#b9793f', grau: '#8f8a80', schwarz: '#2f2c2a', rot: '#8b3a2e', ocker: '#c99a4b', gruen: '#5f7358', blau: '#5b7488', weiss: '#e9e5dc' }; // prettier-ignore
  const WEISS = '#eeebe3'; // white paint outdoors is never quite white
  const HLAB = Object.entries(HOLZ).map(([k, v]) => [k, vonHex(v)]);
  const naechste = (L, nur) => HLAB.filter(e => !nur || nur.includes(e[0])).sort((p, q) => fern(p[1], L) - fern(q[1], L))[0][0]; // prettier-ignore
  // Brown and red-brown are timber. What is nearly black outdoors is mostly the shade under a roof: it counts as paint only where the model speaks of dark wood and nothing brown is there,
  // white only where it speaks of white wood. null: nothing says how the timber looks, so it stays as the catalogue has it
  const braun = e => {
    const h = ton(e.lab),
      c = satt(e.lab);
    return e.teil > 0.03 && e.lab[0] > 0.3 && e.lab[0] < 0.86 && (e.art === 'holz' || (h > 14 && h < 66 && c > 0.045 && c < 0.165)); // prettier-ignore
  };
  function bretter(P, { weiss = false, dunkel = false } = {}) {
    if (weiss) return vonHex(WEISS);
    const wert = e => e.teil * (0.4 + 8 * satt(e.lab)),
      s = (dunkel && P.filter(e => e.lab[0] < 0.34 && e.teil > 0.07).sort((p, q) => q.teil - p.teil)[0]) || null,
      B = P.filter(e => braun(e) && !(s && e.teil < 0.15 * s.teil)).sort((p, q) => wert(q) - wert(p)),
      tief = dunkel && B.find(e => e.lab[0] < 0.6);
    if (tief) return tief.lab;
    if (B.length) return dunkel ? [B[0].lab[0] * 0.72, B[0].lab[1], B[0].lab[2]] : B[0].lab;
    return s && s.lab;
  }
  function holz(P, an = {}) {
    const L = bretter(P, an);
    if (!L) return null;
    const nur = an.weiss ? ['weiss'] : L[0] < 0.34 ? ['schwarz'] : ['natur', 'honig', 'grau', 'ocker'];
    return { hex: hex(L), farbe: naechste(L, nur) };
  }
  function stoff(P) {
    const e = P.filter(q => q.art === 'bunt' || q.art === 'weiss' || q.art === 'stein').sort(
      (p, q) => q.teil * (1 + 5 * satt(q.lab)) - p.teil * (1 + 5 * satt(p.lab))
    )[0];
    return e ? { hex: e.hex, name: e.name } : null;
  }
  function toene(P, { weiss = false, dunkel = false } = {}) {
    const Q = P.filter(e => e.art !== 'laub' && e.art !== 'himmel'),
      kurz = e => (e ? e.hex.slice(1) : ''),
      viel = f => Q.filter(f).sort((p, q) => q.teil - p.teil)[0] || null;
    const L = bretter(P, { weiss, dunkel }),
      th = L ? hex(L).slice(1) : '';
    // the cloth: a colour that is hardly met outdoors before a pale one; what lies in the shade of the picture is lifted a little
    const bunt = viel(e => e.art === 'bunt' && e.teil > 0.1),
      // (of the pale ones the light one: the other is what it stands on)
      hell = Q.filter(e => (e.art === 'weiss' || e.art === 'stein') && e.lab[0] > 0.5 && e.teil > 0.05).sort((p, q) => q.teil ** 0.4 * q.lab[0] ** 4 - p.teil ** 0.4 * p.lab[0] ** 4)[0], // prettier-ignore
      s = bunt || hell,
      a = Q.filter(e => e !== s && e.art === 'bunt' && e.teil > 0.012 && (!s || fern(e.lab, s.lab) > 0.1)).sort((p, q) => q.teil * satt(q.lab) - p.teil * satt(p.lab))[0]; // prettier-ignore
    const heben = e =>
      e && e.art !== 'bunt' && e.lab[0] < 0.78 ? hex([e.lab[0] * 0.55 + 0.38, e.lab[1], e.lab[2]]).slice(1) : kurz(e);
    return { ts: heben(s), ta: kurz(a), th };
  }
  return {
    lab,
    rgb,
    hex,
    vonHex,
    ton,
    satt,
    fern,
    art,
    name,
    palette,
    bluete,
    holz,
    stoff,
    toene,
    naechste,
    BLUETEN,
    HOLZ,
  };
})();
