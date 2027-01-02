// ===================== planer: the ground of a property out of open elevation tiles (GELAENDE, pure) =====================
// Map tiles whose colours are heights („Terrarium“: metres = R · 256 + G + B / 256 − 32768) become the ground of the packet (grund_schema.js, gelaende). docs/planer/daten.md
//   await GELAENDE.hole({ ort: { lat, lon }, grenze: [[x, y] …] }, { netz (NETZ.mach()), rand = 20, fern = 400 (m), meldung(text, 0 … 1) })
//     → { gelaende: { x0, y0, schritt, nx, ny, z: [whole cm above hoehe], fern?: { the same, coarser } }, hoehe (m above the sea at the origin), quelle, hinweise: [German] }
//       1 m steps over the border + rand (coarser when that were more than 40 000 points), around it 10 or 20 m steps out to ± fern
//       no ground to be had: gelaende, hoehe, quelle are null and a Hinweis says so. Nothing is thrown but giving up (error.art === 'abbruch').
//   GELAENDE.entziffere(bild) → { w, h, z: metres (NaN: none), q: the step they are rounded to }      GELAENDE.kodiere(z, w, h, q) → a picture of heights
//   GELAENDE.glatt(z, w, h, q) → the raster mended (holes, single points far off) and without the stairs of the rounding
// Pitfalls:
//   – Mapterhorn rounds to 2^(19 − zoom) / 256 m: 3 cm at zoom 16, 12 cm at 14, 50 cm at 12. A gentle slope arrives as terraces. The step is read from the data (q).
//   – Whole cm are the last rounding: they leave a slope an error of about 0.4 cm per m, more than smoothing does.
//   – Pictures begin in the north, the fields of the packet in the south. The middle of a pixel is at + 0.5.
//   – In Germany zoom 16 is everywhere (0.7 … 0.8 m per pixel, a tile 350 … 415 m wide), 17 only here and there: nobody asks for it.
//   – Sicily is asked first at the service of its Region (stueck), which sends one piece of 32-bit numbers; what it does not know comes from the tiles as everywhere.
//   – The second source is 25 m data in 1/256 m: no stairs, but its tiles are a few cm off each other at their borders, and woods and houses look like gentle hills.
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { GRUND } from '../grund_schema.js';
import { T } from '../grund_text.js';
import { LAND } from '../karte/laender.js';
import { OBERFLAECHE } from '../karte/oberflaeche.js';
export const GELAENDE = (() => {
  // Sicily has measured its ground from the air (laser, 2 m, 2012/2013): hills terraced for a thousand years, of which a map with a point every 10 m knows nothing. Its service cuts out the very piece that is
  // wanted (stueck), as numbers and not as colours: GeoTIFF, metres
  const SIZILIEN = {
    stueck: ([w, s, o, n], b, h) => `https://map.sitr.regione.sicilia.it/gis/rest/services/modelli_digitali/mdt_2013/ImageServer/exportImage?bbox=${[w, s, o, n].map(v => v.toFixed(3)).join()}&bboxSR=3857&imageSR=3857&size=${b},${h}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&compression=LZ77&f=image`, // prettier-ignore
    px: 512,
    fein: 15, // (1.9 m a pixel there)
    grob: 13,
    quelle: {
      was: 'Gelände',
      von: 'Regione Siciliana – S.I.T.R., MDT 2 m, Volo ATA 2012/2013',
      lizenz: 'CC BY 4.0',
      stand: '2013',
      link: 'https://www.sitr.regione.sicilia.it/geoportale/it/Home/Terms',
    },
  };
  // in the order they are asked. px: pixels per tile, fein … grob: the finest and the coarsest zoom worth asking for
  const DIENSTE = [
    {
      url: (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`,
      px: 512,
      fein: 16,
      grob: 12,
      quelle: {
        was: 'Gelände',
        von: '© Mapterhorn, offene Geländemodelle der Länder',
        lizenz: 'offene Daten, je Land (siehe Link)',
        stand: '',
        link: 'https://mapterhorn.com/attribution',
      },
    },
    {
      url: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
      px: 256,
      fein: 13,
      grob: 11,
      raster: 25, // (m between the points of the data behind it)
      quelle: {
        was: 'Gelände',
        von: 'Terrain Tiles (Mapzen, AWS), EU-DEM',
        lizenz: 'offene Daten (siehe Link)',
        stand: '',
        link: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
      },
    },
  ];
  const NULL = 8388608, // the raw number of 0 m: 32768 · 256
    SCHRITTE = [1, 1.5, 2, 3, 4, 5, 6, 8, 10, 15, 20], // of the fine field (m)
    GROB = 3.5, // pixels wider than this (m) are worth a word
    GAENGE = [4, 2, 1, 1, 1, 1], // smoothing: how many pixels away the neighbours are, pass by pass
    WEICH = 45, // (m) how widely a surface seen from space is smoothed
    SAUM = 12; // pixels around the part that is needed: as far as smoothing and reading look

  // ---------------- colours ↔ heights ----------------
  function entziffere({ w, h, data }) {
    const z = new Float64Array(w * h);
    let alle = 0;
    for (let k = 0, i = 0; k < z.length; k++, i += 4) {
      const r = data[i] * 65536 + data[i + 1] * 256 + data[i + 2],
        m = (r - NULL) / 256;
      if (data[i + 3] && m >= -500 && m <= 9000) {
        z[k] = m;
        alle |= r;
      } else z[k] = NaN;
    }
    // the greatest power of two in all the numbers: their lowest bit (a tile all of one height tells nothing: at most 1 m)
    return { w, h, z, q: Math.min(256, alle & -alle || 256) / 256 };
  }
  function kodiere(z, w, h, q = 1 / 256) {
    const data = new Uint8ClampedArray(w * h * 4);
    for (let k = 0, i = 0; k < w * h; k++) {
      const r = Number.isFinite(z[k]) ? Math.round(Math.round(z[k] / q) * q * 256) + NULL : 0;
      data[i++] = r >> 16;
      data[i++] = (r >> 8) & 255;
      data[i++] = r & 255;
      data[i++] = 255;
    }
    return { w, h, data };
  }

  // ---------------- reading between the points ----------------
  // Catmull–Rom, kept within the four points around the place: no swinging beside a wall
  const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  function bei(z, w, h, x, y) {
    x = Math.max(0, Math.min(w - 1, x));
    y = Math.max(0, Math.min(h - 1, y));
    const i = Math.floor(x),
      j = Math.floor(y),
      l = Math.max(0, i - 1),
      m = Math.min(w - 1, i + 1),
      n = Math.min(w - 1, i + 2),
      reihe = v => {
        const r = Math.max(0, Math.min(h - 1, v)) * w;
        return cr(z[r + l], z[r + i], z[r + m], z[r + n], x - i);
      },
      o = j * w,
      u = Math.min(h - 1, j + 1) * w,
      E = [z[o + i], z[o + m], z[u + i], z[u + m]];
    return Math.max(
      Math.min(...E),
      Math.min(Math.max(...E), cr(reihe(j - 1), reihe(j), reihe(j + 1), reihe(j + 2), y - j))
    );
  }

  // ---------------- mending ----------------
  // a point more than 15 m off the middle one of the 5 × 5 around it is none
  function spitzen(z, w, h) {
    const weg = [];
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k++) {
        const v = z[k];
        // (a quick look at those two to each side first: hardly any stands out)
        if (
          v !== v ||
          (Math.abs(2 * v - z[k - Math.min(2, x)] - z[k + Math.min(2, w - 1 - x)]) <= 15 &&
            Math.abs(2 * v - z[k - Math.min(2, y) * w] - z[k + Math.min(2, h - 1 - y) * w]) <= 15)
        )
          continue;
        const L = [];
        for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2); j++)
          for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) {
            const n = z[j * w + i];
            if (n === n && (i !== x || j !== y)) L.push(n);
          }
        L.sort((a, b) => a - b);
        if (Math.abs(v - L[L.length >> 1]) > 15) weg.push(k);
      }
    for (const k of weg) z[k] = NaN;
    return z;
  }
  // holes: coarser and coarser means of what is known, and from them back into the holes
  function fuelle(z, w, h) {
    if (!z.includes(NaN)) return z;
    const W = (w + 1) >> 1,
      H = (h + 1) >> 1,
      g = new Float64Array(W * H),
      n = new Float64Array(W * H);
    z.forEach((v, k) => {
      const o = (Math.floor(k / w) >> 1) * W + ((k % w) >> 1);
      if (v === v) {
        g[o] += v;
        n[o]++;
      }
    });
    n.forEach((a, k) => (g[k] /= a)); // (0 / 0: nothing known there either)
    if (z.length > 1) fuelle(g, W, H);
    z.forEach((v, k) => {
      if (v !== v) z[k] = bei(g, W, H, (k % w) / 2 - 0.25, Math.floor(k / w) / 2 - 0.25);
    });
    return z;
  }

  // ---------------- the stairs of the rounding ----------------
  // Pass by pass every point goes towards the mean of its neighbours, and never further from the data than the rounding may have moved it (half a step): stairs become slopes,
  // and nothing is said that the data do not say. A neighbour more than a stair and a half away belongs to a steep slope or an edge (wall, ditch) and moves nothing.
  function glatt(feld, w, h, q) {
    const roh = spitzen(Float64Array.from(feld), w, h),
      z = fuelle(roh.slice(), w, h),
      t = new Float64Array(w * h),
      e = q / 2,
      g = 1.5 * q;
    const zu = (f, k, d) => {
      const m = f[k],
        a = f[k - d] - m,
        b = f[k + d] - m;
      return (a <= g && a >= -g && b <= g && b >= -g) || roh[k] !== roh[k] ? m + (a + b) / 4 : m;
    };
    for (const s of GAENGE) {
      for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) t[k] = zu(z, k, Math.min(s, x, w - 1 - x));
      for (let y = 0, k = 0; y < h; y++) {
        const d = Math.min(s, y, h - 1 - y) * w;
        for (let x = 0; x < w; x++, k++) {
          const v = zu(t, k, d),
            r = roh[k]; // (NaN, a filled hole: free to move)
          z[k] = v < r - e ? r - e : v > r + e ? r + e : v;
        }
      }
    }
    return z;
  }

  // What satellites saw every 25 or 30 m is the top of houses and trees, too: a garden beside them would tilt. Smoothed over s pixels (a bell) nine gardens of ten are less
  // than 6.6 cm per m off their true slope, before it was 9.2 (80 places in Germany, where the ground is known). In place; where there are no heights it stays as it is
  function weich(f, w, h, s) {
    const n = Math.ceil(3 * s),
      G = Array.from({ length: n + 1 }, (_, i) => Math.exp(-(i * i) / (2 * s * s)));
    for (const [weit, laengs, quer] of [
      [w, 1, w],
      [h, w, 1],
    ])
      // prettier-ignore
      for (let a = 0; a < (w * h) / weit; a++) {
        const Z = Float64Array.from({ length: weit }, (_, i) => f[a * quer + i * laengs]);
        for (let i = 0; i < weit; i++) {
          if (Z[i] !== Z[i]) continue;
          // (as far to one side as to the other: so a slope stays one at the rim)
          let summe = Z[i],
            gewicht = 1;
          for (let k = 1; k <= n && i - k >= 0 && i + k < weit; k++) {
            const [l, r] = [Z[i - k], Z[i + k]];
            if (l !== l || r !== r) continue;
            summe += G[k] * (l + r);
            gewicht += 2 * G[k];
          }
          f[a * quer + i * laengs] = summe / gewicht;
        }
      }
  }

  // ---------------- from the tiles to a field ----------------
  // The raster of a zoom around K = [u0, u1, v0, v1] (pixels of the world, pixel metres wide): only the part that is needed. null: nothing here at this zoom. false: the
  // service does not answer.
  // da(u, v): are there heights at the four pixels around the place? One in a narrow gap is mended and counts, a missing tile or a wide hole is left to a coarser zoom.
  async function raster(D, z, K, pixel, lade) {
    if (D.stueck) return stueck(D, z, K, lade);
    const g = D.px,
      [X0, X1, Y0, Y1] = [K[0] - 2, K[1] + 2, K[2] - 2, K[3] + 2].map(v => Math.floor(v / g)),
      b = X1 - X0 + 1,
      L = [];
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) L.push(lade(D, z, (x + 2 ** z) % 2 ** z, y)); // (the world is round)
    const T = await Promise.all(L);
    if (!T.some(Boolean)) return T.includes(false) ? false : null;
    const u0 = Math.max(X0 * g, Math.floor(K[0]) - SAUM),
      u1 = Math.min((X1 + 1) * g, Math.ceil(K[1]) + SAUM),
      v0 = Math.max(Y0 * g, Math.floor(K[2]) - SAUM),
      v1 = Math.min((Y1 + 1) * g, Math.ceil(K[3]) + SAUM),
      w = u1 - u0,
      h = v1 - v0,
      roh = new Float64Array(w * h).fill(NaN);
    T.forEach((t, n) => {
      if (!t) return;
      const x = (X0 + (n % b)) * g,
        y = (Y0 + Math.floor(n / b)) * g,
        links = Math.max(u0, x),
        rechts = Math.min(u1, x + g);
      for (let v = Math.max(v0, y); v < Math.min(v1, y + g); v++)
        roh.set(t.z.subarray((v - y) * g + links - x, (v - y) * g + rechts - x), (v - v0) * w + links - u0);
    });
    const f = glatt(roh, w, h, Math.min(...T.map(t => (t ? t.q : 1))));
    if (D.raster || z <= D.grob) weich(f, w, h, Math.min(SAUM / 3, WEICH / pixel));
    return leser(roh, f, w, h, u0, v0);
  }
  // … of a service that cuts out just this piece: one answer and no tiles
  async function stueck(D, z, K, lade) {
    const welt = 2 ** z * D.px,
      halb = Math.PI * 6378137,
      u0 = Math.floor(K[0]) - SAUM,
      u1 = Math.ceil(K[1]) + SAUM,
      v0 = Math.floor(K[2]) - SAUM,
      v1 = Math.ceil(K[3]) + SAUM,
      [w, h] = [u1 - u0, v1 - v0],
      x = u => (u / welt) * 2 * halb - halb,
      t = w > 3000 || h > 3000 ? null : await lade(D, D.stueck([x(u0), -x(v1), x(u1), -x(v0)], w, h));
    if (!t) return t; // (null: nothing there, false: no answer)
    if (t.b !== w || t.h !== h) return false;
    // (the sea and what was not flown over come as a number far below all seas, or as none)
    const roh = Float64Array.from(t.H, v => (v > -500 && v < 9000 ? v : NaN));
    if (roh.every(v => v !== v)) return null;
    return leser(roh, glatt(roh, w, h, 0.01), w, h, u0, v0);
  }
  function leser(roh, f, w, h, u0, v0) {
    const gut = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !Number.isNaN(roh[y * w + x]),
      heil = (x, y) => gut(x, y) || (gut(x - 2, y) && gut(x + 2, y)) || (gut(x, y - 2) && gut(x, y + 2));
    return {
      da: (u, v) => {
        const x = Math.floor(u - 0.5) - u0,
          y = Math.floor(v - 0.5) - v0;
        return heil(x, y) && heil(x + 1, y) && heil(x, y + 1) && heil(x + 1, y + 1);
      },
      bei: (u, v) => bei(f, w, h, u - u0 - 0.5, v - v0 - 0.5),
    };
  }
  // The heights (m) at the points of a field, out of the zoom whose pixels are about half its step wide, the mean over a step. Where there are none coarser zooms step in.
  // → { H, pixel: the widest one (m), stellen: the share of points out of coarse zooms, luecken: of guessed ones } | null | false as above
  async function feld(D, ort, { x0, y0, schritt, nx, ny }, lade) {
    const H = new Float64Array(nx * ny).fill(NaN),
      // a row in tiles of zoom 0: its beginning, the way from point to point, its north
      R = Array.from({ length: ny }, (_, j) => {
        const [a, n] = GRUNDGEO.kachel(0, ...GRUNDGEO.grad(ort, x0, y0 + j * schritt)),
          [b] = GRUNDGEO.kachel(0, ...GRUNDGEO.grad(ort, x0 + (nx - 1) * schritt, y0 + j * schritt));
        return [a, (b - a) / (nx - 1), n];
      }),
      weite = R[ny >> 1][1] * D.px; // a step in pixels of zoom 0
    let offen = H.length,
      pixel = 0,
      stellen = 0;
    for (let z = Math.max(D.grob, Math.min(D.fein, Math.round(Math.log2(2 / weite)))); offen && z >= D.grob; z--) {
      const s = weite * 2 ** z, // a step in pixels
        L = [],
        K = [Infinity, -Infinity, Infinity, -Infinity];
      for (let k = 0; k < H.length; k++) {
        if (H[k] === H[k]) continue;
        const [a, d, n] = R[Math.floor(k / nx)],
          u = (a + (k % nx) * d) * 2 ** z * D.px,
          v = n * 2 ** z * D.px;
        L.push([k, u, v]);
        K[0] = Math.min(K[0], u);
        K[1] = Math.max(K[1], u);
        K[2] = Math.min(K[2], v);
        K[3] = Math.max(K[3], v);
      }
      const B = await raster(D, z, K, schritt / s, lade);
      if (B === false && offen === H.length) return false;
      if (B === false) break; // (it answered before and does not any more: no use waiting for every zoom)
      if (!B) continue;
      const n = Math.max(1, Math.round(s)),
        T = Array.from({ length: n }, (_, i) => ((i + 0.5) / n - 0.5) * s); // where the mean is taken
      for (const [k, u, v] of L) {
        if (!B.da(u, v)) continue;
        let m = 0;
        for (const a of T) for (const b of T) m += B.bei(u + a, v + b);
        H[k] = m / (n * n);
        offen--;
        pixel = Math.max(pixel, schritt / s);
        if (schritt / s > GROB) stellen++;
      }
    }
    const n = H.length;
    return offen < n ? { H: fuelle(H, nx, ny), pixel, stellen: stellen / n, luecken: offen / n } : null;
  }

  // ---------------- the whole ----------------
  const punkte = (von, bis, schritt) => Math.max(2, Math.ceil((bis - von) / schritt) + 1),
    gitter = (x0, y0, x1, y1, s) => ({ x0, y0, schritt: s, nx: punkte(x0, x1, s), ny: punkte(y0, y1, s) }),
    passt = (L, n) => L.find(f => f.nx * f.ny <= n) || L[L.length - 1]; // the finest with no more than n points
  async function hole({ ort, grenze }, { netz, rand = 20, fern = 400, meldung } = {}) {
    const [a, b, c, d] = GBFORM.kasten(grenze && grenze.length ? grenze : [[0, 0]]),
      nah = passt(
        SCHRITTE.map(s => gitter(Math.floor(a - rand), Math.floor(c - rand), b + rand, d + rand, s)),
        40000
      ),
      ende = Math.max(nah.x0 + (nah.nx - 1) * nah.schritt, nah.y0 + (nah.ny - 1) * nah.schritt),
      r = Math.ceil(Math.max(fern, 150 + Math.max(-nah.x0, -nah.y0, ende)) / 20) * 20,
      weit = passt(
        [10, 20].map(s => gitter(-r, -r, r, r, s)),
        6999
      ),
      da = new Map(),
      hinweise = [];
    let fertig = 0,
      anteil = 0,
      stumm = false; // (did a service not answer?)
    const sag = v => {
      anteil = Math.max(anteil, v);
      if (meldung) meldung(T('Gelände laden'), anteil);
    };
    // a tile, read – null: there is none – false: the service does not answer, or with something else
    async function kachel(D, url) {
      let k = false;
      try {
        if (D.stueck) {
          const b = await netz.hole(url, 'bytes');
          k = b && b.length ? OBERFLAECHE.tiff(b.slice().buffer) : null;
        } else {
          k = await netz.hole(url, 'bild');
          if (k) k = k.w === D.px && k.h === D.px && entziffere(k);
        }
      } catch (e) {
        if (e && e.art === 'abbruch') throw e;
        k = false;
      }
      sag(++fertig / (da.size + 1));
      return k;
    }
    const lade = (D, z, x, y) => {
      const url = D.stueck ? z : D.url(z, x, y);
      if (!da.has(url)) da.set(url, kachel(D, url)); // (each once)
      return da.get(url);
    };
    for (const D of LAND.sizilien(ort.lon, ort.lat) ? [SIZILIEN, ...DIENSTE] : DIENSTE) {
      const [N, F] = await Promise.all([feld(D, ort, nah, lade), feld(D, ort, weit, lade)]);
      if (!N) {
        stumm = stumm || N === false;
        continue;
      }
      const grob = D.raster || (N.stellen > 0.01 && Math.round(N.pixel));
      if (grob)
        hinweise.push(
          stumm
            ? T('Das genaue Gelände ist gerade nicht zu erreichen. Dieses hier ist grob (etwa alle {n} m ein Punkt), kleine Hänge und Stufen fehlen. Versuch es später noch einmal.', { n: grob }) // prettier-ignore
            : D.raster || N.stellen > 0.9
              ? T('Für diesen Ort gibt es das Gelände nur grob (etwa alle {n} m ein Punkt), kleine Hänge und Stufen fehlen.', { n: grob }) // prettier-ignore
              : T('Ein Teil des Geländes ist nur grob bekannt (etwa alle {n} m ein Punkt), kleine Hänge und Stufen fehlen.', { n: grob }) // prettier-ignore
        );
      if (N.luecken > 0.01)
        hinweise.push(T('Für einen Teil des Geländes fehlen die Höhen, sie sind aus der Umgebung geschätzt.'));
      if (!F) hinweise.push(T('Das Gelände der weiteren Umgebung war nicht zu bekommen, sie bleibt erst einmal eben.'));
      // the origin is what the packet itself says about it: it need not be a point of the field, nor lie on the property
      const gelaende = { ...nah, z: N.H };
      if (F) gelaende.fern = { ...weit, z: F.H };
      const hoehe = GRUND.r2(100 * GRUND.hoehe({ gelaende })(0, 0)) + 0, // (+ 0: no −0)
        cm = H => Array.from(H, m => Math.round((m - hoehe) * 100) + 0);
      gelaende.z = cm(N.H);
      if (F) gelaende.fern.z = cm(F.H);
      sag(1);
      return { gelaende, hoehe, quelle: { ...D.quelle }, hinweise };
    }
    sag(1);
    hinweise.push(
      stumm
        ? T(
            'Das Gelände ist gerade nicht zu bekommen, dein Garten bleibt erst einmal eben. Versuch es später noch einmal.'
          )
        : T('Für diesen Ort gibt es keine Höhen, dein Garten bleibt erst einmal eben.')
    );
    return { gelaende: null, hoehe: null, quelle: null, hinweise };
  }
  return { hole, entziffere, glatt, kodiere };
})();
