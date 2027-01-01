// ===================== planer: where on a photo from above are the hedges? (HECKENNETZ) =====================
// Trimmed evergreen in June, brown twigs in March, half in the shade of a house: what a hedge looks like from the air no list of marks says well (baeume_hecken.js found one in four in
// real gardens). A small net has learnt it from places where somebody knows: the laser's heights of Saxony, which show every solid band of a metre or two, and the hedges people have drawn
// into OpenStreetMap in nine more states. It reads the photo in cells of 25 cm and says for every half metre how much it looks like a hedge. The arithmetic is that of the net for the
// allotments (karte/schreber_netz.js, here four cells at a time: netz_schnell.js), the weights are its own (viz3/planer/netz/hecken.*, some hundred kilobytes, fetched when the first photo is looked at).
// How it was taught and how good it is: docs/planer/hecken.md.
//   await HECKENNETZ.karte(bild, { holen, geduld }) → { P: 0 … 1 per cell, first row north, b, h, m: 0.5, x0, y0, W, L, G } | null       bild as for BAEUME.finde. null: no weights, or it took
//                                                     too long. W: how much it looks like something woody, L: how light, G: how green, both against the rest of the photo (hecken_spur.js judges by them)
//   await HECKENNETZ.finde(bild, o) → BAEUME.finde(bild, { ...o, hecken: that map }); without the map as before. o.holen, o.geduld as above; the rest as for BAEUME.finde
import { SCHREBERNETZ } from '../karte/schreber_netz.js';
import { BAEUME } from './baeume_finde.js';
import { NETZSCHNELL } from './netz_schnell.js';
export const HECKENNETZ = (() => {
  const { min, max, floor, ceil, round } = Math,
    PX = 0.25, // m a pixel, as in the lessons
    ZELLE = 2 * PX,
    STUECK = 384, // pixels: more at a time only costs memory
    RAND = 32, // … of which so many at the rim are the neighbouring piece's
    GEDULD = 15, // s
    ORDNER = 'netz/hecken';
  let gewichte = null,
    helfer = null,
    nr = 0;
  const hol = holen =>
    (gewichte ||= Promise.all([
      holen(ORDNER + '.json').then(r => (r.ok ? r.json() : Promise.reject(r.status))),
      holen(ORDNER + '.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))),
    ]).catch(e => ((gewichte = null), Promise.reject(e))));

  // a square of the photo in pixels of the lessons, its corner at (u0, v0); beyond the rim the photo is mirrored
  function stueck({ data: { data: D, width: w, height: h }, mProPx }, u0, v0, n) {
    const A = new Uint8ClampedArray(n * n * 4),
      f = PX / mProPx,
      spiegel = (a, g) => ((a = Math.abs(a)), a > g - 1 ? max(0, 2 * (g - 1) - a) : a),
      reihe = (o, g) =>
        Array.from({ length: n }, (_, i) => {
          const a = spiegel((o + i + 0.5) * f - 0.5, g),
            k = min(g - 2, floor(a));
          return [max(0, k), g > 1 ? a - k : 0];
        }),
      U = reihe(u0, w),
      V = reihe(v0, h);
    for (let j = 0, q = 0; j < n; j++) {
      const [v, b] = V[j];
      for (let i = 0; i < n; i++, q += 4) {
        const [u, a] = U[i],
          p = (v * w + u) * 4;
        for (let c = 0; c < 3; c++)
          A[q + c] = (1 - b) * ((1 - a) * D[p + c] + a * D[p + 4 + c]) + b * ((1 - a) * D[p + w * 4 + c] + a * D[p + w * 4 + 4 + c]); // prettier-ignore
        A[q + 3] = 255;
      }
    }
    return A;
  }
  // beside the page where the browser has workers: the net is a function that stands by itself
  function rechne(x, n, lagen, bytes) {
    const selbst = () => NETZSCHNELL.rechne(x, n, lagen, bytes) || SCHREBERNETZ.rechne(x, n, lagen, bytes);
    if (typeof Worker !== 'function' || typeof Blob !== 'function') return Promise.resolve(selbst());
    try {
      helfer ||= new Worker(URL.createObjectURL(new Blob([`onmessage=({data:[k,...a]})=>postMessage([k,(${NETZSCHNELL.rechne})(...a)||(${SCHREBERNETZ.rechne})(...a)])`], { type: 'text/javascript' }))); // prettier-ignore
    } catch (e) {
      return Promise.resolve(selbst());
    }
    const k = ++nr;
    return new Promise((ok, nein) => {
      const hoer = e => {
        if (e.data[0] !== k) return;
        helfer.removeEventListener('message', hoer);
        ok(e.data[1]);
      };
      helfer.addEventListener('message', hoer);
      helfer.addEventListener('error', nein, { once: true });
      helfer.postMessage([k, x, n, lagen, bytes]);
    });
  }
  async function lies(bild, holen) {
    const [spez, bytes] = await hol(holen),
      { width, height } = bild.data,
      w = floor((width * bild.mProPx) / PX / 2) * 2,
      h = floor((height * bild.mProPx) / PX / 2) * 2,
      feld = () => new Float32Array((w * h) / 4),
      K = { P: feld(), W: feld(), L: feld(), G: feld(), b: w / 2, h: h / 2, m: ZELLE, x0: bild.x0, y0: bild.y0 },
      n = min(STUECK, ceil(max(w, h) / 4) * 4),
      // where the pieces begin: they overlap, and each fills what is nearer to its middle
      orte = g => {
        if (g <= n) return [0];
        const z = ceil((g - 2 * RAND) / (n - 2 * RAND));
        return Array.from({ length: z }, (_, i) => round(((g - n) * i) / (z - 1) / 2) * 2);
      },
      grenzen = (O, g) => O.map((o, i) => [i ? (O[i - 1] + n + o) / 2 : 0, i < O.length - 1 ? (o + n + O[i + 1]) / 2 : g].map(a => round(a / 2))), // prettier-ignore
      [U, V] = [orte(w), orte(h)],
      [GU, GV] = [grenzen(U, w), grenzen(V, h)];
    for (const [j, v] of V.entries())
      for (const [i, u] of U.entries()) {
        const A = stueck(bild, u, v, n),
          { kante, innen } = await rechne(SCHREBERNETZ.norm(A, n), n, spez.lagen, bytes);
        for (let y = GV[j][0]; y < GV[j][1]; y++)
          for (let x = GU[i][0]; x < GU[i][1]; x++) {
            const [q, k, a] = [y * K.b + x, ((y - v / 2) * n) / 2 + x - u / 2, ((2 * y - v) * n + 2 * x - u) * 4];
            ((K.P[q] = kante[k]), (K.W[q] = innen[k]));
            for (const o of [a, a + 4, a + 4 * n, a + 4 * n + 4]) {
              K.L[q] += (A[o] + A[o + 1] + A[o + 2]) / 12;
              K.G[q] += (A[o + 1] - (A[o] + A[o + 2]) / 2) / 4;
            }
          }
      }
    // light and green as this photo has them: how far off its middle, in units of how much its light varies
    const [ml, mg] = [K.L, K.G].map(F => F.reduce((z, q) => z + q, 0) / F.length),
      sl = Math.sqrt(K.L.reduce((z, q) => z + (q - ml) ** 2, 0) / K.L.length) + 1;
    for (let q = 0; q < K.L.length; q++) ((K.L[q] = (K.L[q] - ml) / sl), (K.G[q] = (K.G[q] - mg) / sl));
    return K;
  }
  async function karte(bild, { holen = (...a) => fetch(...a), geduld = GEDULD } = {}) {
    let uhr;
    try {
      return await Promise.race([lies(bild, holen), new Promise(ok => (uhr = setTimeout(ok, geduld * 1000, null)))]);
    } catch (e) {
      console.info('planer: no net for the hedges:', String((e && e.message) || e));
      return null;
    } finally {
      clearTimeout(uhr);
    }
  }
  async function finde(bild, { holen, geduld, ...o } = {}) {
    const hecken = await karte(bild, { ...(holen && { holen }), ...(geduld && { geduld }) });
    return BAEUME.nebenbei(bild, hecken ? { ...o, hecken } : o);
  }
  return { karte, finde };
})();
