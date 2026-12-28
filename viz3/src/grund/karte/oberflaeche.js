// ===================== planer: how high everything stands above the ground (OBERFLAECHE) =====================
// Some states measure their surface from the air, roofs and crowns and hedges with it, and give it away. Less the ground, that is how high a tree is – and that one stands there at
// all, bare or in leaf. Here a piece of it is fetched; what stands there makes wipfel.js of it.
//   OBERFLAECHE.fuer('SN') → { art: 'laser' | 'bild', … } | null         laser: hits every crown, also a bare one. bild: reckoned from aerial photos of early spring, much of what is bare is missing
//   await OBERFLAECHE.hole({ ort, kasten: [w, s, o, n] metres around ort }, { pixel, holen }) → R = { H, b, h, m, x0, y1, decke, art, land, relief? } | null: nobody to ask there
//       H: Float32Array of metres above the ground, first row north, NaN: not known; m: metres a cell; x0, y1: the north west corner; decke: from here on it is only „at least so high“
//       relief: { g, b, h, m } the shaded relief of the surface from the same corner on, 0 … 255, level ground is 143. Only where tall trees reach the decke
//       Throws when the service does not answer
//   await OBERFLAECHE.spitze(ort, [[x, y] …], { holen, m }) → the greatest true height at these places | null        for what reaches the decke. m: R.m, the cells they were seen in
//   await OBERFLAECHE.tag(ort, { holen }) → '27.11. – 28.12.2024' | ''      when it was flown there        OBERFLAECHE.quelle(land, tag) → the entry for paket.quellen
//   pure: .tiff(ArrayBuffer) → { b, h, H }     .farbe(r, g, b, a) → metres
// Where it is from, how good it is, how long it takes: docs/planer/karte.md
import { GRUNDGEO } from '../grund_geo.js';
import { LAND } from './laender.js';
import { LUFTBILD } from './luftbild.js';
export const OBERFLAECHE = (() => {
  const { max, round, ceil, floor, min } = Math,
    JAHR = new Date().getFullYear(),
    BY20 = { lizenz: 'dl-de/by-2-0', link: 'https://www.govdata.de/dl-de/by-2-0' },
    CCBY = { lizenz: 'CC BY 4.0', link: 'https://creativecommons.org/licenses/by/4.0/deed.de' },
    LGB = 'https://isk.geobasis-bb.de/ows/',
    WEIT = 2000, // cells a side at most: a larger property gets larger ones
    GEDULD = 20000,
    HOCH = 50, // m²: so much has to reach the end of the scale before the relief is worth asking for
    BB = { art: 'bild', m: 1, oben: [LGB + 'bdom_wcs', 'bb_bdom'], unten: [LGB + 'dgm_wcs', 'bb_dgm'], von: '© GeoBasis-DE/LGB', ...BY20 }; // prettier-ignore
  const NRW = 'https://www.wcs.nrw.de/geobasis/';
  const L = {
    NW: { art: 'laser', m: 1, oben: [NRW + 'wcs_nw_dom', 'nw_dom'], unten: [NRW + 'wcs_nw_dgm', 'nw_dgm'], von: 'Geobasis NRW', lizenz: 'dl-de/zero-2-0', link: 'https://www.govdata.de/dl-de/zero-2-0' }, // prettier-ignore
    SN: { art: 'laser', m: 0.25, wms: 'https://geodienste.sachsen.de/wms_geosn_hoehe/guest', von: 'GeoSN', ...BY20 }, // prettier-ignore
    MV: { art: 'bild', m: 1, oben: ['https://www.geodaten-mv.de/dienste/ndom_wcs', 'mv_ndom'], von: `© GeoBasis-DE/M-V ${JAHR}`, ...CCBY }, // prettier-ignore
    BB,
    BE: { ...BB, von: '© GeoBasis-DE/LGB, © Geoportal Berlin' },
  };
  const fuer = land => L[land] || null,
    landVon = ort => ort.bundesland || LAND.bei(ort.lon, ort.lat, 0.05)[0] || '';

  // ---------------- Saxony: a picture in 256 colours, from −1.5 m to 15 m and more ----------------
  // the ladder of the service: straight lines between these steps (step: colour)
  const STUFEN = '0:0b2c7a 30:17708c 45:1d9495 49:1f9891 55:1f9e8a 65:1aab7b 77:13bb5f 87:0cc83f 98:04d613 102:00db00 118:48e600 137:a7f400 153:ffff00 176:f7d109 203:eea213 223:dd7b25 240:cf6232 255:c2523c', // prettier-ignore
    UNTEN = -1.5,
    OBEN = 15,
    LEITER = STUFEN.split(' ')
      .map(s => s.split(':'))
      .map(([k, f]) => [+k, ...[0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16))])
      .flatMap((a, i, A) => {
        const b = A[i + 1];
        return b ? Array.from({ length: b[0] - a[0] }, (_, k) => [1, 2, 3].map(c => a[c] + ((b[c] - a[c]) * k) / (b[0] - a[0]))) : [a.slice(1)]; // prettier-ignore
      }),
    kennt = new Map();
  function farbe(r, g, b, a) {
    if (a < 255) return NaN;
    const k = (r << 16) | (g << 8) | b;
    if (!kennt.has(k)) {
      let d = 1e9,
        n = 0;
      LEITER.forEach((f, i) => {
        const e = (f[0] - r) ** 2 + (f[1] - g) ** 2 + (f[2] - b) ** 2;
        if (e < d) [d, n] = [e, i];
      });
      if (kennt.size > 5000) kennt.clear();
      kennt.set(k, d < 13 ? round((UNTEN + (n * (OBEN - UNTEN)) / 255) * 100) / 100 : NaN);
    }
    return kennt.get(k);
  }

  // ---------------- a GeoTIFF of floats, packed (LZW) or not ----------------
  // The codes are 9 to 12 bits long, the highest bit first. Each stands for a piece that has been written already: the one before and one byte more, so a place and a length say it
  function entpackt(B, laenge) {
    const aus = new Uint8Array(laenge),
      wo = new Uint32Array(4096),
      lang = new Uint16Array(4096);
    let o = 0, // written so far
      p = 0,
      rest = 0,
      da = 0, // bits of it
      bits = 9,
      frei = 258, // the next entry of the table; 256: a new table, 257: the end
      vor = -1, // where the piece before stands, and how long it is
      weit = 0;
    while (o < laenge) {
      for (; da < bits; da += 8) {
        if (p === B.length) throw new Error('a broken TIFF');
        rest = ((rest & 0xffff) << 8) | B[p++];
      }
      da -= bits;
      const c = (rest >> da) & ((1 << bits) - 1);
      if (c === 257) break;
      if (c === 256) {
        [bits, frei, vor] = [9, 258, -1];
        continue;
      }
      if (vor >= 0 && frei < 4096) {
        wo[frei] = vor;
        lang[frei] = weit + 1;
        if (++frei >= (1 << bits) - 1 && bits < 12) bits++;
      }
      if (c >= frei || (vor < 0 && c > 255)) throw new Error('a broken TIFF');
      const n = c < 256 ? 1 : lang[c];
      if (c < 256) aus[o] = c;
      else for (let k = 0; k < n && o + k < laenge; k++) aus[o + k] = aus[wo[c] + k];
      [vor, weit] = [o, n];
      o += n;
    }
    if (o < laenge) throw new Error('a broken TIFF');
    return aus;
  }
  function tiff(buffer) {
    const v = new DataView(buffer),
      le = v.getUint16(0) === 0x4949;
    if (!le && v.getUint16(0) !== 0x4d4d) throw new Error('no TIFF');
    const zahl = (o, art) => (art === 3 ? v.getUint16(o, le) : v.getUint32(o, le)),
      F = {},
      an = v.getUint32(4, le);
    for (let i = 0, n = v.getUint16(an, le); i < n; i++) {
      const o = an + 2 + i * 12,
        art = v.getUint16(o + 2, le),
        c = v.getUint32(o + 4, le),
        g = art === 3 ? 2 : 4;
      if (art !== 3 && art !== 4) continue;
      const p = c * g > 4 ? v.getUint32(o + 8, le) : o + 8;
      F[v.getUint16(o, le)] = Array.from({ length: c }, (_, k) => zahl(p + k * g, art));
    }
    const eins = (t, sonst) => (F[t] || [sonst])[0],
      b = eins(256, 0),
      h = eins(257, 0),
      lzw = eins(259, 1) === 5;
    if (
      !(b && h) ||
      !(lzw || eins(259, 1) === 1) ||
      eins(317, 1) !== 1 ||
      eins(258, 1) !== 32 ||
      eins(339, 1) !== 3 ||
      eins(277, 1) !== 1
    )
      // prettier-ignore
      throw new Error('a TIFF of another kind');
    const kachel = !!F[322],
      tb = kachel ? F[322][0] : b,
      th = kachel ? F[323][0] : eins(278, h),
      spalten = ceil(b / tb),
      H = new Float32Array(b * h);
    (kachel ? F[324] : F[273]).forEach((o, k) => {
      const x = (k % spalten) * tb,
        y = ((k / spalten) | 0) * th,
        zeilen = min(th, h - y),
        S = lzw ? new DataView(entpackt(new Uint8Array(buffer).subarray(o, o + F[kachel ? 325 : 279][k]), 4 * tb * (kachel ? th : zeilen)).buffer) : new DataView(buffer, o); // prettier-ignore
      for (let j = 0; j < zeilen; j++)
        for (let i = 0; i < tb && x + i < b; i++) H[(y + j) * b + x + i] = S.getFloat32(4 * (j * tb + i), le);
    });
    return { b, h, H };
  }

  // ---------------- asking ----------------
  const box = (ort, w, s, o, n) => [...GRUNDGEO.merc(...GRUNDGEO.grad(ort, w, s)), ...GRUNDGEO.merc(...GRUNDGEO.grad(ort, o, n))]; // prettier-ignore
  async function frage(url, holen = (...a) => fetch(...a), geduld = GEDULD) {
    const r = await holen(url, { signal: AbortSignal.timeout(geduld) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r;
  }
  // Saxony, asked in its own system: only there are its pictures true to the cell and say the same as its answers at a point. In Web Mercator they are up to three cells off
  const wms = (q, mehr) => `${q.wms}?${new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', STYLES: '', CRS: 'EPSG:25833', FORMAT: 'image/png', ...mehr })}`; // prettier-ignore
  // metres of the property → that system's: over some hundred metres a small turn
  function dorthin(ort) {
    const p = (x, y) => GRUNDGEO.utm(...GRUNDGEO.grad(ort, x, y), 33),
      [e, n] = p(0, 0),
      [ex, nx] = p(100, 0),
      [ey, ny] = p(0, 100);
    return (x, y) => [e + ((ex - e) * x + (ey - e) * y) / 100, n + ((nx - n) * x + (ny - n) * y) / 100];
  }
  async function bild(q, ebene, { ort, kasten }, m, b, h, wert, wie) {
    const [w, , , n] = kasten,
      U = dorthin(ort),
      E = [[0, 0], [b, 0], [0, h], [b, h]].map(([i, j]) => U(w + i * m, n - j * m).map(v => v / m)), // prettier-ignore
      [e0, n0] = [0, 1].map(k => floor(min(...E.map(p => p[k])))),
      [e1, n1] = [0, 1].map(k => ceil(max(...E.map(p => p[k])))),
      B = e1 - e0,
      url = wms(q, { REQUEST: 'GetMap', LAYERS: ebene, BBOX: [e0, n0, e1, n1].map(v => (v * m).toFixed(3)).join(','), WIDTH: B, HEIGHT: n1 - n0 }), // prettier-ignore
      { data } = await (wie.pixel || LUFTBILD.pixel)(url, B, n1 - n0, { geduld: GEDULD, ...wie }),
      H = new Float32Array(b * h);
    for (let j = 0, i = 0; j < h; j++)
      for (let x = 0; x < b; x++, i++) {
        const [e, no] = U(w + (x + 0.5) * m, n - (j + 0.5) * m),
          p = 4 * (floor(n1 - no / m) * B + floor(e / m - e0));
        H[i] = wert(data[p], data[p + 1], data[p + 2], data[p + 3]);
      }
    return H;
  }
  // where the heights end, the light goes on: what is tall is told apart by its shades
  async function sachsen(q, feld, R, wie) {
    const H = await bild(q, 'hoehendifferenz', feld, R.m, R.b, R.h, farbe, wie),
      decke = OBEN - 0.04,
      fertig = { ...R, H, decke };
    if (H.reduce((n, v) => n + (v >= decke), 0) * R.m * R.m < HOCH) return fertig;
    const m = max(0.5, R.m),
      b = ceil((R.b * R.m) / m),
      h = ceil((R.h * R.m) / m),
      grau = (r, g, bl, a) => (a < 255 ? 143 : r);
    try {
      return { ...fertig, relief: { g: await bild(q, 'relief_dom', feld, m, b, h, grau, { ...wie, geduld: 4000 }), b, h, m } }; // prettier-ignore
    } catch {
      return fertig;
    }
  }
  async function deckung([url, id], { ort, kasten }, m, b, h, wie) {
    const [w, , , n] = kasten,
      K = box(ort, w, n - h * m, w + b * m, n).map(v => v.toFixed(3)),
      crs = 'http://www.opengis.net/def/crs/EPSG/0/3857',
      Q = ['SERVICE=WCS', 'VERSION=2.0.1', 'REQUEST=GetCoverage', 'COVERAGEID=' + id, 'SUBSETTINGCRS=' + crs, 'OUTPUTCRS=' + crs, `SUBSET=x(${K[0]},${K[2]})`, `SUBSET=y(${K[1]},${K[3]})`, `SCALESIZE=x(${b}),y(${h})`, 'INTERPOLATION=NEAREST', 'FORMAT=image/tiff'], // prettier-ignore
      r = await frage(url + '?' + Q.join('&'), wie.holen),
      t = tiff(await r.arrayBuffer());
    if (t.b !== b || t.h !== h) throw new Error('another size than asked for');
    return t.H.map(v => (v > -900 && v < 9000 ? v : NaN));
  }
  async function hole({ ort, kasten }, wie = {}) {
    const land = landVon(ort),
      q = L[land];
    if (!q) return null;
    const [w, s, o, n] = kasten,
      m = max(q.m, round((100 * max(o - w, n - s)) / WEIT) / 100),
      b = min(WEIT, round((o - w) / m)),
      h = min(WEIT, round((n - s) / m)),
      R = { b, h, m, x0: w, y1: n, art: q.art, land, decke: Infinity };
    if (q.wms) return sachsen(q, { ort, kasten }, R, wie);
    const [A, B] = await Promise.all([q.oben, q.unten].map(d => d && deckung(d, { ort, kasten }, m, b, h, wie)));
    return { ...R, H: B ? A.map((v, i) => v - B[i]) : A };
  }

  // ---------------- one place ----------------
  // what the service says about one point of a layer: the value of a field, '' if it does not know. (At the middle of its cell: near a border the next one answers)
  async function dort(q, ebene, feld, ort, p, wie) {
    const m = wie.m || q.m,
      [e, n] = dorthin(ort)(...p).map(v => (floor(v / m) + 0.5) * m),
      K = [e - 1, n - 1, e + 1, n + 1],
      url = wms(q, { REQUEST: 'GetFeatureInfo', LAYERS: ebene, QUERY_LAYERS: ebene, BBOX: K.map(v => v.toFixed(3)).join(','), WIDTH: 101, HEIGHT: 101, I: 50, J: 50, INFO_FORMAT: 'text/xml' }), // prettier-ignore
      t = await (await frage(url, wie.holen, 8000)).text(),
      i = t.indexOf('>' + feld + '<');
    return i < 0 ? '' : ((/Wert>\s*([^<]*?)\s*</.exec(t.slice(i)) || [])[1] || '').trim();
  }
  async function spitze(ort, orte, wie = {}) {
    const q = L[landVon(ort)];
    if (!q || !q.wms) return null;
    const W = await Promise.all(orte.map(p => dort(q, 'hoehendifferenz', 'Raster.DifferenzM', ort, p, wie).catch(() => ''))), // prettier-ignore
      Z = W.map(w => parseFloat(w.replace(',', '.'))).filter(v => v > 0 && v < 60);
    return Z.length ? max(...Z) : null;
  }
  async function tag(ort, wie = {}) {
    const q = L[landVon(ort)];
    if (!q || !q.wms) return '';
    const w = await dort(q, 'aktualitaet', 'Datum', ort, [0, 0], wie).catch(() => '');
    return /\d{4}/.test(w) ? w.replace(/\s*[-–]\s*/, ' – ').slice(0, 40) : '';
  }
  function quelle(land, wann) {
    const q = L[land];
    return { was: q.art === 'laser' ? 'Höhe von Bäumen und Hecken (Laser vom Flugzeug aus)' : 'Höhe von Bäumen (aus Luftbildern berechnet)', von: q.von, lizenz: q.lizenz, stand: wann || String(JAHR), link: q.link }; // prettier-ignore
  }
  return { fuer, hole, spitze, tag, quelle, tiff, farbe };
})();
