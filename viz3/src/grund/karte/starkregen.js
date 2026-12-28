// ===================== planer: where the water stands when more rain falls than the ground and the drains take (STARKREGEN) =====================
// The federal mapping agency (BKG) has reckoned it with the states, metre by metre, for 14 of the 16: a rain of an hour over the real ground, how deep the water gets. The map comes as
// a picture in seven colours; here they become depths again, and the depths a sentence about the property. Pure but for the one question; the garden shows it: grund/welt/regen.js
//   STARKREGEN.hole({ ort, kasten: [w, s, o, n] metres around ort, mProPx, stufe: 'selten' | 'extrem' }, { pixel }) → K = { K: class of every pixel, b, h, x0, y1, m, stufe }
//       … or { fehlt: 'BY' | 'BW' | 'ausland' }: no such map there. Throws an Error with a German sentence when it does not come.        .stufen(ort) → the rains it knows there
//   classes: 0 under 10 cm · 1 to 30 · 2 to 50 · 3 to 1 m · 4 to 2 m · 5 to 4 m · 6 deeper        STARKREGEN.spanne(class) → '10 bis 30 cm'        .FARBEN[class]
//   STARKREGEN.tiefe(K, x, y) → class        .unter(K, ring) → the class that a good part of a thing's outline stands in
//   STARKREGEN.bilanz(K, ring, [houses]) → { m2, nass, anteil, tief }        .satz(bilanz)   .rat(bilanz)        .malen(K, fine) → { data: RGBA, w, h }: the picture for the plan, its edges rounded
//   STARKREGEN.ebene(K, class) → where it is at least so deep, 0 … 1 for every pixel, the edge at .RUND (karte/nass.js makes outlines of it)
//   STARKREGEN.regen(stufe, ort) → how hard it rains        .ohne('BY') → { satz, rat, wort, link }: no such map there, and what there is instead        .quelle()
// Its limits (docs/planer/karte.md): reckoned without drains and without anything seeping away, for the ground of today; a hint, no promise.
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
export const STARKREGEN = (() => {
  const { min, max, floor } = Math,
    URL_ = 'https://sgx.geodatenzentrum.de/wms_starkregen',
    DOKU = 'https://sgx.geodatenzentrum.de/web_public/gdz/',
    EBENE = { selten: 'tiefe_agw', extrem: 'tiefe_extrem' },
    // the legend of the service, the same in every state (GetLegendGraphic, 28 December 2026)
    FARBEN = ['#ffffff', '#ccecff', '#99ccff', '#6e99ff', '#3d66ff', '#0033cc', '#08306b'],
    RGB = FARBEN.map(f => [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16))),
    AB = [0, 0.1, 0.3, 0.5, 1, 2, 4], // metres: where each class begins
    MITTE = [0, 0.2, 0.4, 0.75, 1.5, 3, 4.5], // … and its middle
    OHNE = new Set(['BW', 'BY']), // planned for the end of 2027: asked by the name their layer will have, so that it is there the day it comes
    FLECK = 2, // m²: less is noise at a wall or a kerb
    RUND = 0.42; // … and an area drawn with rounded corners ends here: a ditch a metre wide stays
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
    const spaeter = OHNE.has(land),
      { url, b, h } = adresse({ ort, kasten, mProPx }, (spaeter ? land.toLowerCase() + '_' : '') + EBENE[stufe]);
    let bild;
    try {
      bild = await pixel(url, b, h, wie);
    } catch (e) {
      if (spaeter) return { fehlt: land };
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
      a = K.m * K.m,
      m2 = Math.abs(ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % ring.length][1] - ring[(i + 1) % ring.length][0] * p[1], 0)) / 2; // prettier-ignore
    for (let j = Math.max(0, Math.floor((K.y1 - y1) / K.m)); j < Math.min(K.h, (K.y1 - y0) / K.m); j++)
      for (let i = Math.max(0, Math.floor((x0 - K.x0) / K.m)); i < Math.min(K.b, (x1 - K.x0) / K.m); i++) {
        const x = K.x0 + (i + 0.5) * K.m,
          y = K.y1 - (j + 0.5) * K.m;
        if (!drin(ring, x, y)) continue;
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
    const f = Math.round(nass),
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
  // what a garden makes of it
  const rat = ({ tief, anteil }) =>
    tief && anteil < 0.7
      ? `${T('Dorthin passt ein Teich oder eine Mulde.')} ${T('Hütte, Strom und Kompost stehen daneben besser.')}`
      : '';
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

  // ---------------- the picture for the plan ----------------
  // one box blur over both directions, r pixels to each side
  function weich(A, b, h, r) {
    const zug = (A, n, m, sx, sy) => {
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
    return zug(zug(A, b, h, 1, b), h, b, b, 1);
  }
  // a class with all that is deeper as one area, its corners rounded: 0 … 1 for every pixel, its edge at RUND
  const ebene = (K, k) => {
    const G = pfuetzen(K);
    return weich(
      weich(
        Float32Array.from(K.K, (c, i) => (G[i] && c >= k ? 1 : 0)),
        K.b,
        K.h,
        1
      ),
      K.b,
      K.h,
      1
    );
  };
  // these areas one over the other, each edge where it was: at a wall the deep blue ends as sharply as the water does
  function malen(K, fein = 2) {
    const { K: C, b, h } = K,
      w = b * fein,
      data = new Uint8ClampedArray(w * h * fein * 4),
      tief = C.reduce((s, k) => max(s, k), 0);
    for (let k = 1; k <= tief; k++) {
      const A = ebene(K, k);
      for (let j = 0; j < h * fein; j++) {
        const v = min(h - 1.001, max(0, (j + 0.5) / fein - 0.5)),
          j0 = floor(v),
          fy = v - j0;
        for (let i = 0; i < w; i++) {
          const u = min(b - 1.001, max(0, (i + 0.5) / fein - 0.5)),
            i0 = floor(u),
            q = j0 * b + i0,
            o = A[q] + (A[q + 1] - A[q]) * (u - i0),
            n = A[q + b] + (A[q + b + 1] - A[q + b]) * (u - i0),
            a = min(1, max(0, (o + (n - o) * fy - RUND) * 3 * fein + 0.5));
          if (!a) continue;
          const p = (j * w + i) * 4,
            da = data[p + 3] ? 1 - a : 0;
          for (let c = 0; c < 3; c++) data[p + c] = da * data[p + c] + (1 - da) * RGB[k][c];
          data[p + 3] = max(data[p + 3], 255 * a);
        }
      }
    }
    return { data, w, h: h * fein };
  }

  // ---------------- its words ----------------
  function ohne(land) {
    if (!LAND.NAME[land]) return { satz: T('Diese Karte gibt es nur für Deutschland.'), rat: '', link: '' };
    return {
      satz: T('Für {land} gibt es diese Karte noch nicht, sie ist bis Ende 2027 geplant.', { land: LAND.NAME[land] }),
      ...(land === 'BY'
        ? { rat: T('Bayern hat eine eigene zum Ansehen:'), wort: T('Oberflächenabfluss und Sturzflut'), link: 'https://www.lfu.bayern.de/wasser/starkregen_und_sturzfluten/hinweiskarte/index.htm' } // prettier-ignore
        : { rat: T('Manche Gemeinden haben eine eigene, frag bei deiner nach:'), wort: T('Hochwasserportal'), link: 'https://www.hochwasser.baden-wuerttemberg.de/' }), // prettier-ignore
    };
  }
  const regen = (stufe, ort) =>
    stufe === 'selten'
      ? T('So hoch steht das Wasser bei einem Regen, wie er einmal in 100 Jahren vorkommt.')
      : T('So hoch steht das Wasser, wenn in einer Stunde {n} Liter auf jeden Quadratmeter fallen.', { n: landVon(ort) === 'NW' ? 90 : 100 }); // prettier-ignore
  const quelle = () => ({
    was: T('Hinweiskarte Starkregengefahren'),
    von: `© BKG (${new Date().getFullYear()})`,
    lizenz: 'dl-de/by-2-0',
    link: 'https://www.govdata.de/dl-de/by-2-0',
    daten: DOKU + 'datenquellen/datenquellen_hwk_srg.pdf',
    mehr: DOKU + 'dokumentation/deu/hwk_srg_faq.pdf',
  });
  return {
    FARBEN,
    MITTE,
    AB,
    RUND,
    ebene,
    adresse,
    hole,
    stufen,
    spanne,
    tiefe,
    bilanz,
    satz,
    rat,
    unter,
    malen,
    ohne,
    regen,
    quelle,
  };
})();
