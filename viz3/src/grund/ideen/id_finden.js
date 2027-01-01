// ===================== planer: the thing in a picture, found without a tap (IDFINDEN) =====================
// Whoever collects pictures wants what they show, and does not want to point at it in every one of thirty. The small model says what is in a picture and where it sees it (id_auge.js wo),
// the scissors cut out what lies under a point (tipp). But the middle of an arbour is the hedge behind it, and the middle of a chair a gap between two slats. So several points are tried,
// and every piece that comes out is laid on a plain ground and looked at alone: only what the model recognises there as well, without anything around it, is that thing. The best three are
// then cut out once more by how far away everything is (raum), which finds the legs and the roof the scissors left behind, and looked at again. And at the end the finished body is turned
// to both sides: what nobody would recognise there any more is not put into a garden by itself.
//   await IDFINDEN.finde(c, b, A, { spur })   c: the picture (canvas), b: what it shows { concept: 0 … 1 } (id_sicht.js zusammen), A: { wo, tipp, schau } as IDAUGE has them
//                                             → up to three pieces, the best first: [{ was, sicher: 0 … 1, punkte, maske, M (as IDFORM.schneide) }]; spur: a list for every piece that was tried
//   await IDFINDEN.genau(c, b, L, A, raum)    L: these pieces, raum(piece) → its outline by depth ({ b, h, m } as IDAUGE.raum) → the one that is it, with the new M, or null: nothing stands out
//   await IDFINDEN.haelt(D, views, A)         D: that piece, views: [canvas] the finished body from its sides → 0 … 1: how well one still sees what it is
//   IDFINDEN.stellbar(concept)                is that a thing one can put somewhere?
import { IDBILD } from './id_bild.js';
import { IDFORM } from './id_form.js';
import { IDSICHT } from './id_sicht.js';
import { IDWORTE } from './id_worte.js';
import { RAUMART } from './raum_art.js';
export const IDFINDEN = (() => {
  const N = 28, // the model's map of a concept has so many fields each way
    OHNE = new Set(['stil', 'zeit', 'stoff', 'sonst']),
    SICHER = 0.6, // from here on no other piece is looked for
    REICHT = 0.2; // below that it is none
  const gruppe = id => (IDWORTE.von(id) || {}).g || 'sonst',
    stellbar = id => !OHNE.has(gruppe(id)) && RAUMART.zuerst(id, gruppe(id)),
    hoechstes = (s, G) => Math.max(0, ...Object.keys(s).filter(id => G.includes(gruppe(id))).map(id => s[id])); // prettier-ignore
  // ---------------- a piece ----------------
  // how much of each field of the map it covers
  function raster(M) {
    const R = new Float32Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let s = 0;
        for (const [p, q] of [
          [0.25, 0.25],
          [0.75, 0.25],
          [0.25, 0.75],
          [0.75, 0.75],
        ]) {
          // prettier-ignore
          const u = ((x + p) / N - M.x0) / (M.x1 - M.x0),
            v = ((y + q) / N - M.y0) / (M.y1 - M.y0);
          if (u >= 0 && v >= 0 && u < 1 && v < 1) s += M.a[((v * M.h) | 0) * M.b + ((u * M.b) | 0)];
        }
        R[y * N + x] = s / 1020;
      }
    return R;
  }
  const summe = R => R.reduce((s, v) => s + v, 0),
    raender = M => [M.x0 < 0.012, M.x1 > 0.988, M.y0 < 0.012, M.y1 > 0.988].filter(Boolean).length;
  // alone on a plain ground, a little room round it
  function allein(c, M, n = 384) {
    const w = (M.x1 - M.x0) * c.width,
      h = (M.y1 - M.y0) * c.height,
      f = n / (Math.max(w, h) * 1.16),
      k = IDBILD.flaeche(n, n),
      g = k.getContext('2d', { willReadFrequently: true }),
      m = IDBILD.flaeche(M.b, M.h),
      q = m.getContext('2d'),
      d = q.createImageData(M.b, M.h),
      t = IDBILD.flaeche(n, n),
      s = t.getContext('2d'),
      ort = [(n - w * f) / 2, (n - h * f) / 2, w * f, h * f];
    for (let i = 0; i < M.a.length; i++) d.data[i * 4 + 3] = M.a[i];
    q.putImageData(d, 0, 0);
    s.drawImage(m, ...ort);
    s.globalCompositeOperation = 'source-in';
    s.drawImage(c, M.x0 * c.width, M.y0 * c.height, w, h, ...ort);
    g.fillStyle = '#d9d9d6';
    g.fillRect(0, 0, n, n);
    g.drawImage(t, 0, 0);
    return k;
  }
  async function kennt(c, M, A) {
    const q = await A.schau(allein(c, M), { eng: true });
    return q ? IDSICHT.zusammen({ worte: null, brett: null, blick: q.w }).b : {};
  }
  // what it is taken for, and how good a catch: recognised alone, and as something the whole picture shows too; not a crumb, not cut off by the edge of the picture, rather in its middle
  function wert(s, b, { teil, rand, weit }) {
    let was = '',
      v = 0;
    for (const id in s) {
      const w = stellbar(id) ? s[id] * Math.min(1, 0.25 + 1.1 * (b[id] || 0)) : 0;
      if (w > v) [was, v] = [id, w];
    }
    // (people never come along as a thing)
    if (s.mensch > 0.35 && s.mensch > v) return ['', 0];
    // a wall of flowers is a plant, whatever box it grows in
    const gruen = hoechstes(s, ['pflanze']);
    if (gruen > s[was]) v *= (s[was] / gruen) ** 2;
    return [was, v * Math.min(1, (teil / 0.07) ** 0.7) * [1, 0.86, 0.62, 0.3, 0.15][rand] * (1 - 0.35 * weit) * Math.min(1, 1.9 - 1.8 * teil)]; // prettier-ignore
  }
  // a piece with all that is to be said about it: how much of the picture it is, how far from its middle, at how many edges it is cut off
  function stueck(M) {
    const R = raster(M),
      n = summe(R) || 1e-6,
      mitte = f => R.reduce((s, r, k) => s + r * (f(k) + 0.5), 0) / n / N,
      weit = Math.hypot(mitte(k => k % N) - 0.5, mitte(k => (k / N) | 0) - 0.54) / 0.5;
    return { was: '', sicher: 0, M, R, s: {}, teil: n / (N * N), weit: Math.min(1, weit), rand: raender(M) };
  }
  const teilt = (q, o) => q.R.reduce((s, r, k) => s + Math.min(r, o.R[k]), 0);
  // the best of them; of a part and the whole the whole, as long as it does not run into the edge of the picture
  function bestes(V) {
    const L = V.slice().sort((p, q) => q.sicher - p.sicher);
    let D = L[0] || null;
    for (const q of L.slice(1))
      if (teilt(D, q) > 0.85 * summe(D.R) && q.teil > 1.25 * D.teil && q.rand <= D.rand + (D.teil < 0.15 ? 1 : 0) && q.sicher > 0.5 * D.sicher) D = q; // prettier-ignore
    return D;
  }

  // ---------------- the pieces ----------------
  // (where it is mostly: in the middle, a little above and below it, to its sides)
  const MITTE = [[0.5, 0.56], [0.5, 0.38], [0.5, 0.74], [0.34, 0.56], [0.66, 0.56]]; // prettier-ignore
  async function finde(c, b, A, { spur } = {}) {
    const zu = new Float32Array(N * N), // where nothing new is to be found
      V = [],
      // (a sure small piece may be the seat of a bench)
      fertig = q => !!q && q.sicher >= SICHER && q.rand < 2 && q.teil > 0.1;
    async function versuche([x, y]) {
      const [i, j] = [(x * N) | 0, (y * N) | 0];
      for (let v = -2; v <= 2; v++)
        for (let u = -2; u <= 2; u++)
          if (i + u >= 0 && j + v >= 0 && i + u < N && j + v < N && u * u + v * v < 6) zu[(j + v) * N + i + u] = 1;
      const maske = await A.tipp(c, x, y),
        M = maske && IDFORM.schneide(maske, [[x, y]], c.width, c.height, 360);
      if (!M) return null;
      const q = { ...stueck(M), punkte: [[x, y]], maske };
      for (let k = 0; k < q.R.length; k++) zu[k] = Math.max(zu[k], q.R[k]);
      // (the same piece once more)
      if (V.some(o => teilt(q, o) > 0.85 * Math.max(summe(q.R), summe(o.R)))) return null;
      if (q.teil < 0.012 || q.teil > 0.92) return null;
      q.s = await kennt(c, M, A);
      [q.was, q.sicher] = wert(q.s, b, q);
      V.push(q);
      if (spur) spur.push(q);
      return q;
    }
    // the place where the map of a concept is strongest and nothing was cut out yet
    function naechster(K) {
      let best = 0.5,
        p = null;
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          let s = 0;
          for (const k of [0, 1, -1, N, -N]) s += (K[y * N + x + k] / 1275) * (1 - zu[y * N + x + k]);
          if (s > best) [best, p] = [s, [(x + 0.5) / N, (y + 0.5) / N]];
        }
      return p;
    }
    const frei = ([x, y]) => zu[((y * N) | 0) * N + ((x * N) | 0)] < 0.5;
    await (async () => {
      for (const p of MITTE) if (frei(p) && fertig(await versuche(p))) return;
      // then where the model sees what it knows (that takes three seconds)
      const L = Object.keys(b).filter(id => stellbar(id) && b[id] >= 0.3).sort((p, q) => b[q] - b[p]).slice(0, 3), // prettier-ignore
        W = L.length ? await A.wo(c, L) : null;
      if (!W) return;
      for (const [n, id] of L.entries()) {
        if (frei(W.orte[id]) && fertig(await versuche(W.orte[id]))) return;
        for (let i = 0; i < (n ? 2 : 4); i++) {
          const p = naechster(W.karten[id]);
          if (!p) break;
          if (fertig(await versuche(p))) return;
        }
      }
    })();
    const D = bestes(V);
    return D ? [D, ...V.filter(q => q !== D && !gruen(q)).sort((p, q) => q.sicher - p.sicher)].slice(0, fertig(D) ? 2 : 3) : []; // prettier-ignore
  }
  // hedge, lawn and fence: never the thing when nobody said so
  const GRUEN = ['pflanze', 'boden', 'beet', 'grenze'],
    gruen = q => q.sicher < 0.05 && hoechstes(q.s, GRUEN) >= 0.25;

  // ---------------- its whole outline ----------------
  async function genau(c, b, L, A, raum, { spur } = {}) {
    const V = [];
    for (const k of L) {
      const U = await raum(k),
        M = U && U.m && IDFORM.schneide(U, null, c.width, c.height, 360);
      if (!M) continue;
      const q = { ...stueck(M), punkte: k.punkte, maske: k.maske };
      if (spur) spur.push(q);
      if (V.some(o => teilt(q, o) > 0.93 * Math.max(summe(q.R), summe(o.R)))) continue;
      q.s = await kennt(c, M, A);
      [q.was, q.sicher] = wert(q.s, b, q);
      V.push(q);
    }
    const D = bestes(V);
    if (!D) return null;
    if (D.sicher >= REICHT) return D;
    // something the picture as a whole did not show it (a lantern at night, a shop's photograph, a thing it never learnt): what stands free round the middle and looks like a thing
    // when it is alone. Where it knows what the picture shows and no piece looks like that, every piece is a wrong one; so are green ones, water, and above all people
    if (Object.keys(b).some(id => b[id] >= 0.5 && !['stil', 'stoff'].includes(gruppe(id)) && id !== 'ding'))
      return null;
    for (const q of V) {
      const L = Object.keys(q.s).filter(id => stellbar(id)).sort((p, r) => q.s[r] - q.s[p]); // prettier-ignore
      q.was = L.length && q.s[L[0]] >= 0.3 ? L[0] : '';
    }
    const m = V.filter(q => (q.was || q.s.ding >= 0.3) && !(q.s.mensch >= 0.2) && hoechstes(q.s, [...GRUEN, 'wasser']) < 0.15 && q.teil > 0.03 && q.teil < 0.75 && q.rand < 2 && q.weit < 0.4).sort((p, q) => q.teil - p.teil)[0]; // prettier-ignore
    return m ? { ...m, sicher: 0.1 } : null;
  }

  // ---------------- and the finished body ----------------
  // a picture of it on the plain ground all pieces are looked at on
  function aufGrund(k, n = 384) {
    const c = IDBILD.flaeche(n, n),
      g = c.getContext('2d', { willReadFrequently: true }),
      f = (n * 0.88) / Math.max(k.width, k.height);
    g.fillStyle = '#d9d9d6';
    g.fillRect(0, 0, n, n);
    g.drawImage(k, (n - k.width * f) / 2, (n - k.height * f) / 2, k.width * f, k.height * f);
    return c;
  }
  async function haelt(D, bilder, A) {
    let v = 0;
    const g = gruppe(D.was);
    for (const k of bilder) {
      const q = await A.schau(aufGrund(k), { eng: true }),
        s = q ? IDSICHT.zusammen({ worte: null, brett: null, blick: q.w }).b : {};
      // (the same thing, or one of its kind; what had no name needs none)
      for (const id in s) if (id === D.was || (D.was ? gruppe(id) === g : id === 'ding')) v = Math.max(v, s[id]);
    }
    return v;
  }
  return { finde, genau, haelt, stellbar, allein };
})();
