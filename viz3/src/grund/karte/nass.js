// ===================== planer: the wet places of a property, for its packet (NASS) =====================
// Where a heavy rain gathers is worth knowing before a garden is drawn: there a pond or a hollow, not the terrace. So the map of heavy rain (starkregen.js) is asked once, when the
// property is made, and goes into the packet as outlines. After that the garden needs no service for it.
//   paket.nass = { jahre: 100 (how rarely it rains like that), stand: '2026-12-28', flaechen: [{ ab, umriss: [[x, y] …], loecher?: [[[x, y] …] …] } …] }
//       ab: at least so many metres deep, 0.1 | 0.3 | 0.5 | 1 | 2 | 4. The deeper lies inside the shallower: whoever wants all that is wet takes ab === 0.1
//       umriss: counter-clockwise, not closed, up to RAND metres beyond the border; loecher: what stays dry inside it. An empty list: nothing gets wetter than 10 cm. No field: not known
//   await NASS.fuer({ ort, grenze }, { pixel }) → such a field | null (no map there, or no answer)        NASS.trageEin(paket, nass) → the packet with it and its source
//   pure:  NASS.flaechen(K, ring) → the outlines of a map K = STARKREGEN.hole(…)        NASS.raster(flaechen) → a map again: STARKREGEN.tiefe, .unter, .bilanz read it
//          NASS.flaechen(K, ring, { gerade: true }): of something with straight edges (ANTEIL.wo), a slanting one becomes a line and no stair
import { GBFORM } from '../../gbau/gb_form.js';
import { ABTAST } from './abtasten.js';
import { STARKREGEN } from './starkregen.js';
export const NASS = (() => {
  const { max, min, abs, round, ceil, floor } = Math,
    RAND = 5, // so many metres beyond the border: it may still be put right in the garden
    GLATT = 0.45, // the outlines are as exact as that (half the points of 0.25, and 99 of 100 places keep their depth)
    KLEIN = 2, // m²: a smaller pool is noise …
    INSEL = 4, // … and so is a smaller island
    WEIT = 1000; // no property reaches further from its middle
  const r1 = v => round(v * 10) / 10 || 0;

  function flaechen(K, ring, { gerade = false } = {}) {
    const { b, h, m, x0, y1 } = K,
      tief = K.K.reduce((s, k) => max(s, k), 0),
      raus = [],
      // (a frame of dry pixels all round: what is dry beyond the pools hangs together)
      B = b + 2,
      H = h + 2,
      wo = new Uint8Array(B * H);
    if (tief)
      for (let j = 0; j < h; j++)
        for (let i = 0; i < b; i++)
          if (GBFORM.abstand(ring, x0 + (i + 0.5) * m, y1 - (j + 0.5) * m) > -RAND) wo[(j + 1) * B + i + 1] = 1;
    // the outline of an area of pixels, in metres
    const rund = F => {
      let R = ABTAST.umrunde(F, B, H);
      // (half way between the corners of the pixels a slanting edge is straight to half a pixel)
      if (gerade) R = R.map((p, i) => [0, 1].map(k => (p[k] + R[(i + 1) % R.length][k]) / 2));
      const P = ABTAST.ecken(R, GLATT / m).map(i => [r1(x0 + (R[i][0] - 1) * m), r1(y1 - (R[i][1] - 1) * m)]);
      return GBFORM.inhalt(P) < 0 ? P.reverse() : P;
    };
    for (let k = 1; k <= tief; k++) {
      const A = STARKREGEN.ebene(K, k),
        N = wo.map((w, q) => (w && A[(((q / B) | 0) - 1) * b + (q % B) - 1] > STARKREGEN.RUND ? 1 : 0)),
        war = ABTAST.fuelle(B, H, [0], q => !N[q]), // everything seen so far: first the land outside
        VON = new Int32Array(B * H).fill(-1), // the pool that a pixel belongs to
        L = [];
      for (const nass of [1, 0])
        for (let q = 0; q < B * H; q++) {
          if (war[q] || N[q] !== nass) continue;
          const F = ABTAST.fuelle(B, H, [q], p => N[p] === nass);
          let n = 0;
          F.forEach((f, p) => f && (n++, (war[p] = 1), nass && (VON[p] = L.length)));
          if (nass) L.push(n * m * m < KLEIN ? null : { ab: STARKREGEN.AB[k], umriss: rund(F) });
          // (the first pixel of an island has the pool that it lies in on its left)
          else if (n * m * m >= INSEL && L[VON[q - 1]])
            (L[VON[q - 1]].loecher = L[VON[q - 1]].loecher || []).push(rund(F));
        }
      raus.push(...L.filter(f => f && f.umriss.length > 2));
    }
    return raus;
  }

  // (what a file or a link brings may be anything)
  const ring = P => Array.isArray(P) && P.length > 2 && P.every(p => Array.isArray(p) && p.length > 1 && p.slice(0, 2).every(v => Number.isFinite(v) && abs(v) < WEIT)); // prettier-ignore
  function raster(roh, m = 0.5) {
    const F = (Array.isArray(roh) ? roh : []).filter(f => f && ring(f.umriss) && STARKREGEN.AB.indexOf(f.ab) > 0);
    if (!F.length) return { K: new Uint8Array(1), b: 1, h: 1, x0: 0, y1: 0, m, stufe: 'selten' };
    const [x0, x1, y0, y1] = GBFORM.kasten(F.flatMap(f => f.umriss)),
      b = ceil((x1 - x0) / m),
      h = ceil((y1 - y0) / m),
      K = new Uint8Array(b * h);
    for (const { ab, umriss, loecher } of F.sort((p, q) => p.ab - q.ab)) {
      const k = STARKREGEN.AB.indexOf(ab),
        L = (Array.isArray(loecher) ? loecher : []).filter(ring),
        [w, o, u, n] = GBFORM.kasten(umriss); // (only round the pool itself: a park has a hundred of them)
      for (let j = floor((y1 - n) / m); j < min(h, ceil((y1 - u) / m)); j++)
        for (let i = floor((w - x0) / m); i < min(b, ceil((o - x0) / m)); i++) {
          const x = x0 + (i + 0.5) * m,
            y = y1 - (j + 0.5) * m;
          if (GBFORM.drin(umriss, x, y) && !L.some(P => GBFORM.drin(P, x, y))) K[j * b + i] = k;
        }
    }
    return { K, b, h, x0, y1, m, stufe: 'selten' };
  }

  async function fuer({ ort, grenze }, wie) {
    const [x0, x1, y0, y1] = GBFORM.kasten(grenze),
      r = RAND + 3;
    try {
      const K = await STARKREGEN.hole({ ort, kasten: [x0 - r, y0 - r, x1 + r, y1 + r], mProPx: max(0.5, max(x1 - x0, y1 - y0) / 1000) }, wie); // prettier-ignore
      if (K.fehlt) return null;
      return { jahre: 100, stand: new Date().toISOString().slice(0, 10), flaechen: flaechen(K, grenze) };
    } catch (e) {
      return null;
    }
  }
  function trageEin(paket, nass) {
    if (!nass) return paket;
    const q = STARKREGEN.quelle();
    return {
      ...paket,
      nass,
      quellen: [
        ...(paket.quellen || []).filter(k => k.was !== q.was),
        { was: q.was, von: q.von, lizenz: q.lizenz, stand: nass.stand, link: q.daten },
      ],
    };
  }
  return { RAND, ring, flaechen, raster, fuer, trageEin };
})();
