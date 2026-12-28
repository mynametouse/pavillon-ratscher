// ===================== planer: where the water stands when more rain falls than the ground and the drains take (STARKREGEN) =====================
// The federal mapping agency (BKG) has reckoned it with the states, metre by metre, for 14 of the 16: a rain of an hour over the real ground, how deep the water gets. The map comes as
// a picture in seven colours; here they become depths again, and the depths a sentence about the property. Pure but for the one question; the garden shows it: grund/welt/regen.js
//   STARKREGEN.hole({ ort, kasten: [w, s, o, n] metres around ort, mProPx, stufe: 'selten' | 'extrem' }, { pixel }) → K = { K: class of every pixel, b, h, x0, y1, m, stufe }
//       … or { fehlt: 'BY' | 'BW' | 'ausland' }: no such map there. Throws an Error with a German sentence when it does not come.        .stufen(ort) → the rains it knows there
//   classes: 0 under 10 cm · 1 to 30 · 2 to 50 · 3 to 1 m · 4 to 2 m · 5 to 4 m · 6 deeper        STARKREGEN.spanne(class) → '10 bis 30 cm'        .FARBEN[class]
//   STARKREGEN.tiefe(K, x, y) → class        .unter(K, ring) → the class that a good part of a thing's outline stands in
//   STARKREGEN.bilanz(K, ring, [houses]) → { m2, nass, anteil, tief }        .satz(bilanz)        .meter(K) → Float32Array: how deep in metres, smooth from class to class
// Its limits (docs/planer/karte.md): reckoned without drains and without anything seeping away, for the ground of today; a hint, no promise.
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
export const STARKREGEN = (() => {
  const URL_ = 'https://sgx.geodatenzentrum.de/wms_starkregen',
    DOKU = 'https://sgx.geodatenzentrum.de/web_public/gdz/',
    EBENE = { selten: 'tiefe_agw', extrem: 'tiefe_extrem' },
    // the legend of the service, the same in every state (GetLegendGraphic, 28 December 2026)
    FARBEN = ['#ffffff', '#ccecff', '#99ccff', '#6e99ff', '#3d66ff', '#0033cc', '#08306b'],
    RGB = FARBEN.map(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16))),
    MITTE = [0, 0.2, 0.4, 0.75, 1.5, 3, 4.5], // metres: the middle of each class
    OHNE = new Set(['BW', 'BY']), // planned for the end of 2027: asked by the name their layer will have, so that it is there the day it comes
    FLECK = 2; // m²: less is noise at a wall or a kerb
  const landVon = ort => ort.bundesland || LAND.bei(ort.lon, ort.lat, 0.05)[0] || '';
  const stufen = ort => (landVon(ort) === 'SL' ? ['selten'] : ['selten', 'extrem']);
  const spanne = k => ['', '10 bis 30 cm', '30 bis 50 cm', '50 cm bis 1 m', '1 bis 2 m', '2 bis 4 m', 'über 4 m'].map(t => t && T(t))[k] || ''; // prettier-ignore

  // ---------------- the map ----------------
  function adresse({ ort, kasten: [w, s, o, n], mProPx }, ebene) {
    const b = Math.round((o - w) / mProPx),
      h = Math.round((n - s) / mProPx),
      sw = GRUNDGEO.merc(...GRUNDGEO.grad(ort, w, n - h * mProPx)),
      no = GRUNDGEO.merc(...GRUNDGEO.grad(ort, w + b * mProPx, n)),
      q = {
        service: 'WMS',
        version: '1.3.0',
        request: 'GetMap',
        layers: ebene,
        styles: '',
        crs: 'EPSG:3857',
        bbox: [...sw, ...no].map(v => v.toFixed(2)).join(','),
        width: b,
        height: h,
        format: 'image/png',
        transparent: 'true',
      };
    return { url: `${URL_}?${new URLSearchParams(q)}`, b, h };
  }
  function lies(data, n) {
    const K = new Uint8Array(n);
    let fremd = 0,
      war = 0,
      k = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 4;
      if (data[j + 3] < 8) continue;
      const f = (data[j + 3] << 24) | (data[j] << 16) | (data[j + 1] << 8) | data[j + 2];
      if (f !== war) {
        let d = 1e9;
        war = f;
        for (let c = 1; c < 7; c++) {
          const e =
            Math.abs(RGB[c][0] - data[j]) + Math.abs(RGB[c][1] - data[j + 1]) + Math.abs(RGB[c][2] - data[j + 2]);
          if (e < d) [d, k] = [e, c];
        }
        if (d > 36 || data[j + 3] < 248) k = -1;
      }
      if (k < 0) fremd++;
      else K[i] = k;
    }
    return fremd > n * 0.002 ? null : K;
  }
  async function hole({ ort, kasten, mProPx = 0.5, stufe = 'selten' }, { pixel = LUFTBILD.pixel, ...wie } = {}) {
    const land = landVon(ort);
    if (!land) return { fehlt: 'ausland' };
    const ohne = OHNE.has(land),
      { url, b, h } = adresse({ ort, kasten, mProPx }, (ohne ? land.toLowerCase() + '_' : '') + EBENE[stufe]);
    let bild;
    try {
      bild = await pixel(url, b, h, wie);
    } catch (e) {
      if (ohne) return { fehlt: land };
      throw Object.assign(new Error(T('Die amtliche Starkregenkarte antwortet gerade nicht.')), { grund: String((e && e.message) || e) }); // prettier-ignore
    }
    const K = lies(bild.data, b * h);
    if (!K) throw new Error(T('Die amtliche Starkregenkarte sieht anders aus als sonst, ich kann sie nicht lesen.'));
    return { K, b, h, x0: kasten[0], y1: kasten[3], m: mProPx, stufe };
  }

  // ---------------- what stands where ----------------
  function tiefe(K, x, y) {
    const i = Math.floor((x - K.x0) / K.m),
      j = Math.floor((K.y1 - y) / K.m);
    return i < 0 || j < 0 || i >= K.b || j >= K.h ? 0 : K.K[j * K.b + i];
  }
  const drin = (R, x, y) => {
    let d = false;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++)
      if (R[i][1] > y !== R[j][1] > y && x < R[i][0] + ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]))
        d = !d;
    return d;
  };
  const rahmen = R => [0, 1].flatMap(k => [Math.min(...R.map(p => p[k])), Math.max(...R.map(p => p[k]))]);
  // the pools of the map that are large enough to be meant (worked out once for each map)
  function pfuetzen(K) {
    if (K.gross) return K.gross;
    const { K: C, b, h, m } = K,
      G = new Uint8Array(b * h),
      war = new Uint8Array(b * h),
      soll = FLECK / (m * m);
    for (let s = 0; s < b * h; s++) {
      if (!C[s] || war[s]) continue;
      const L = [s];
      war[s] = 1;
      for (let q = 0; q < L.length; q++) {
        const i = L[q] % b,
          j = (L[q] / b) | 0;
        for (const [u, v] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          // prettier-ignore
          const n = (j + v) * b + i + u;
          if (i + u < 0 || i + u >= b || j + v < 0 || j + v >= h || !C[n] || war[n]) continue;
          war[n] = 1;
          L.push(n);
        }
      }
      if (L.length >= soll) for (const n of L) G[n] = 1;
    }
    return (K.gross = G);
  }
  function bilanz(K, ring, haeuser = []) {
    const G = pfuetzen(K),
      [x0, x1, y0, y1] = rahmen(ring),
      N = new Array(7).fill(0),
      H = haeuser.map(R => ({ R, k: rahmen(R) })),
      a = K.m * K.m;
    let m2 = 0;
    for (let j = Math.max(0, Math.floor((K.y1 - y1) / K.m)); j < Math.min(K.h, (K.y1 - y0) / K.m); j++)
      for (let i = Math.max(0, Math.floor((x0 - K.x0) / K.m)); i < Math.min(K.b, (x1 - K.x0) / K.m); i++) {
        const x = K.x0 + (i + 0.5) * K.m,
          y = K.y1 - (j + 0.5) * K.m;
        if (!drin(ring, x, y)) continue;
        m2 += a;
        const q = j * K.b + i;
        if (G[q] && !H.some(({ R, k }) => x > k[0] && x < k[1] && y > k[2] && y < k[3] && drin(R, x, y)))
          N[K.K[q]] += a;
      }
    const nass = N.reduce((s, v) => s + v, 0);
    // (the deepest place is one of a square metre at least)
    let tief = 0;
    for (let k = 6, s = 0; k && !tief; k--) if ((s += N[k]) >= 1) tief = k;
    return { m2, nass, anteil: m2 ? nass / m2 : 0, tief };
  }
  function satz({ nass, anteil, tief }) {
    if (!tief) return T('Auf deinem Grundstück steht nirgends mehr als 10 cm Wasser.');
    const f = Math.round(nass).toLocaleString('de-DE'),
      t = spanne(tief),
      p = Math.round(anteil * 100);
    if (anteil > 0.97)
      return tief === 1
        ? T('Dein ganzes Grundstück steht unter Wasser, {t} hoch.', { t })
        : T('Dein ganzes Grundstück steht unter Wasser, an der tiefsten Stelle {t}.', { t });
    if (anteil < 0.01)
      return tief === 1
        ? T('Auf {f} m² deines Grundstücks steht Wasser, {t} hoch.', { f, t })
        : T('Auf {f} m² deines Grundstücks steht Wasser, an der tiefsten Stelle {t}.', { f, t });
    return tief === 1
      ? T('Auf {f} m² deines Grundstücks ({p} %) steht Wasser, {t} hoch.', { f, p, t })
      : T('Auf {f} m² deines Grundstücks ({p} %) steht Wasser, an der tiefsten Stelle {t}.', { f, p, t });
  }
  function unter(K, ring) {
    const [x0, x1, y0, y1] = rahmen(ring),
      N = new Array(7).fill(0),
      schritt = Math.max(0.1, Math.min(0.5, Math.min(x1 - x0, y1 - y0) / 4));
    let n = 0;
    for (let x = x0 + schritt / 2; x < x1; x += schritt)
      for (let y = y0 + schritt / 2; y < y1; y += schritt) if (drin(ring, x, y)) (n++, N[tiefe(K, x, y)]++);
    for (let k = 6, s = 0; k && n; k--) if ((s += N[k]) >= 0.15 * n) return k;
    return 0;
  }

  // ---------------- the water as a surface ----------------
  // the middle of its class at every pixel, softened over a metre and a half: what is narrower than a metre goes, the line between dry and wet stays at 10 cm
  function meter(K) {
    const { b, h } = K,
      r = Math.max(1, Math.round(0.75 / K.m - 0.5));
    let D = Float32Array.from(K.K, k => MITTE[k]);
    const weich = (A, n, m, sx, sy) => {
      const B = new Float32Array(b * h);
      for (let j = 0; j < m; j++) {
        let s = 0;
        for (let i = -r; i < n + r; i++) {
          if (i + r < n) s += A[j * sy + (i + r) * sx];
          if (i - r - 1 >= 0) s -= A[j * sy + (i - r - 1) * sx];
          if (i >= 0 && i < n) B[j * sy + i * sx] = s / (2 * r + 1);
        }
      }
      return B;
    };
    for (let k = 0; k < 2; k++) D = weich(weich(D, b, h, 1, b), h, b, b, 1);
    for (let i = 0; i < D.length; i++) if (D[i] < 0.02) D[i] = 0;
    return D;
  }
  const quelle = () => ({
    was: T('Hinweiskarte Starkregengefahren'),
    von: `© BKG (${new Date().getFullYear()})`,
    lizenz: 'dl-de/by-2-0',
    link: 'https://www.govdata.de/dl-de/by-2-0',
    daten: DOKU + 'datenquellen/datenquellen_hwk_srg.pdf',
    mehr: DOKU + 'dokumentation/deu/hwk_srg_faq.pdf',
  });
  return { FARBEN, MITTE, adresse, hole, stufen, spanne, tiefe, bilanz, satz, unter, meter, quelle };
})();
