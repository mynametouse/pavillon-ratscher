// ===================== planer: a photo of any size, read by a small net (NETZBILD) =====================
// The nets of schreber_netz.js look at a square of some hundred pixels of 25 cm. A garden's photo has other pixels and may be larger: here it is cut into pieces that overlap, each is read
// beside the page where the browser has workers, and every half metre gets its answer from the piece whose middle is nearer.
//   await NETZBILD.lies(bild, { ordner, holen }) → { aus: [Float32Array per map of the net], R, G, B: the photo's colours, b, h, m: 0.5, x0, y0 }: cells of half a metre, first row north
//     bild: { data: ImageData, x0, y0: its upper left corner in metres, mProPx }        ordner: where the weights lie (…json, …bin), each fetched once. Throws when they do not come
//     karten: what is known beside the photo, for a net that asks for it: a Float32Array for each map, in the cells of the answer
//   NETZBILD.gitter(bild) → { b, h, m, x0, y0 }   those cells
import { SCHREBERNETZ } from './schreber_netz.js';
export const NETZBILD = (() => {
  const { min, max, floor, ceil, round } = Math,
    PX = 0.25, // m a pixel, as in the lessons
    STUECK = 384, // pixels: more at a time only costs memory
    RAND = 32, // … of which so many at the rim are the neighbouring piece's
    gewichte = {},
    helfer = {};
  let nr = 0;
  // beyond the rim the photo is mirrored, and what is known with it
  const spiegel = (a, g) => ((a = Math.abs(a)), a > g - 1 ? max(0, 2 * (g - 1) - a) : a);
  const hol = (ordner, holen) =>
    (gewichte[ordner] ||= Promise.all([
      holen(ordner + '.json').then(r => (r.ok ? r.json() : Promise.reject(r.status))),
      holen(ordner + '.bin').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))),
    ]).catch(e => (delete gewichte[ordner], Promise.reject(e))));

  // a square of the photo in pixels of the lessons, its corner at (u0, v0)
  function stueck({ data: { data: D, width: w, height: h }, mProPx }, u0, v0, n) {
    const A = new Uint8ClampedArray(n * n * 4),
      f = PX / mProPx,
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
  // the same square of the known maps, one after the other
  function wissen(karten, { b, h }, u0, v0, n) {
    const m = n / 2,
      A = new Float32Array(karten.length * m * m);
    let q = 0;
    for (const F of karten)
      for (let j = 0; j < m; j++) {
        const v = spiegel(v0 / 2 + j, h) * b;
        for (let i = 0; i < m; i++, q++) A[q] = F[v + spiegel(u0 / 2 + i, b)];
      }
    return A;
  }
  // beside the page where the browser has workers, one for each net: the arithmetic is a function that stands by itself
  function rechne(ordner, x, n, lagen, bytes, karte) {
    const selbst = () => SCHREBERNETZ.rechne(x, n, lagen, bytes, karte);
    if (typeof Worker !== 'function' || typeof Blob !== 'function') return Promise.resolve(selbst());
    try {
      helfer[ordner] ||= new Worker(URL.createObjectURL(new Blob([`onmessage=({data:[k,...a]})=>postMessage([k,(${SCHREBERNETZ.rechne})(...a)])`], { type: 'text/javascript' }))); // prettier-ignore
    } catch (e) {
      return Promise.resolve(selbst());
    }
    const k = ++nr,
      W = helfer[ordner];
    return new Promise((ok, nein) => {
      const hoer = e => {
        if (e.data[0] !== k) return;
        W.removeEventListener('message', hoer);
        ok(e.data[1]);
      };
      W.addEventListener('message', hoer);
      W.addEventListener('error', nein, { once: true });
      W.postMessage([k, x, n, lagen, bytes, karte]);
    });
  }
  function gitter({ data: { width, height }, mProPx, x0, y0 }) {
    return { b: floor((width * mProPx) / PX / 2), h: floor((height * mProPx) / PX / 2), m: 2 * PX, x0, y0 };
  }
  async function lies(bild, { ordner, holen = (...a) => fetch(...a), karten: wissend = null }) {
    const [spez, bytes] = await hol(ordner, holen),
      Z = gitter(bild),
      [w, h] = [2 * Z.b, 2 * Z.h],
      feld = () => new Float32Array(Z.b * Z.h),
      K = { aus: [], R: feld(), G: feld(), B: feld(), ...Z },
      // (each layer with a step halves the piece: it has to come out even)
      t = spez.lagen.reduce((p, l) => p * l.schritt, 1),
      n = min(STUECK, ceil(max(w, h) / t) * t),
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
          karte = wissend && wissen(wissend, Z, u, v, n),
          { karten } = await rechne(ordner, SCHREBERNETZ.norm(A, n), n, spez.lagen, bytes, karte);
        for (const k of karten.keys()) K.aus[k] ||= feld();
        for (let y = GV[j][0]; y < GV[j][1]; y++)
          for (let x = GU[i][0]; x < GU[i][1]; x++) {
            const [q, k, a] = [y * K.b + x, ((y - v / 2) * n) / 2 + x - u / 2, ((2 * y - v) * n + 2 * x - u) * 4];
            for (const [c, F] of karten.entries()) K.aus[c][q] = F[k];
            for (const o of [a, a + 4, a + 4 * n, a + 4 * n + 4])
              ((K.R[q] += A[o] / 4), (K.G[q] += A[o + 1] / 4), (K.B[q] += A[o + 2] / 4));
          }
      }
    return K;
  }
  return { lies, gitter };
})();
