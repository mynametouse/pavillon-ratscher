// ===================== planer: the colours of the roofs round the garden, out of the aerial photo (DACHFARBE, pure) =====================
// How a house looks is drawn by lot, as it is usual in its state (bau/bau_look.js). For roofs that was no better than a coin: red where the neighbour's is grey. The official photo shows
// them. It is the one that lies on the ground of the 3D garden (luftboden.js) and comes once, while the program loads (planer/laden.js).
//   DACHFARBE.hole(packet, { bild = LUFTBILD.bild }) → Promise of that photo, or null: abroad, an invented garden, trouble. Never throws. It stays in the browser (daten/dienstlager.js)
//   DACHFARBE.lege(packet, photo) → a new packet: every steep roof has its dachfarbe ('#8f4a34'), and the photo stands among the sources. One in the shade or below a tree has the
//       colour of the nearest roof that is seen well (dachfarbeGeschaetzt: true). The very same packet if the photo says nothing, or in trouble. To be shown, not kept.
//       Of the huts of an allotment ('laube') also the flat ones
// A roof is the median of the brighter half of its sunniest side, measured against the grey of the place: its streets in the sun. So neither the camera nor the light counts.
// What comes out is always a colour roofs have (FAECHER). Measured against OpenStreetMap in twelve towns: docs/planer/karte.md, „Dachfarben“.
import { GBFORM } from '../../gbau/gb_form.js';
import { DIENSTLAGER } from '../daten/dienstlager.js';
import { VORAB } from '../daten/frisch_vorab.js';
import { HAEUSER } from '../daten/haeuser.js';
import { ANTEIL } from '../karte/anteil.js';
import { LAND } from '../karte/laender.js';
import { LUFTBILD } from '../karte/luftbild.js';
export const DACHFARBE = (() => {
  const { abs, max, min, round, floor, ceil, log2, sqrt, hypot } = Math,
    RAND = 0.6, // metres along a side's edge that do not count: map and photo differ by that much
    DUNKEL = 0.28, // darker than this against the grey of the place: a roof in the shade
    BLAU = -0.5, // bluer than any tile: solar panels
    NAH = 60, // metres to the roof whose colour is borrowed
    // from grey over brown to red, each from dark to light, as roofs look from the street (the tones of bau/bau_look.js lie in it)
    FAECHER = [
      ['#3b3d41', '#4e5054', '#707276'],
      ['#4b3831', '#65463a', '#80604f'],
      ['#743a2b', '#8f4a34', '#a35f43'],
    ].map(L => L.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))),
    // (a hut has felt, corrugated sheets or plastic above it, no tiles: what is light there is nearly white)
    HELL = [[63, 65, 69], [106, 108, 109], [179, 180, 175]], // prettier-ignore
    // (Sicily: terraces of light stone, and tiles of pale clay)
    SUED = [['#67645f', '#8b877f', '#b3aea3'], ['#7d6753', '#9f8469', '#c2a684'], ['#93623f', '#b47c53', '#cd9d72']].map(L => L.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))), // prettier-ignore
    faecher = (h, land) => (/^SIZ/.test(land) ? SUED : h.funktion === 'laube' ? [HELL, ...FAECHER.slice(1)] : FAECHER);
  const lin = Float64Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4)),
    hell = (d, p) => 0.2126 * d[p] + 0.7152 * d[p + 1] + 0.0722 * d[p + 2],
    // a leaf is green and not bluish, as old copper is
    laub = (d, p) => 2 * d[p + 1] - d[p] - d[p + 2] > 16 && d[p + 2] < d[p] + 12,
    teil = (a, b, v) => max(0, min(1, (v - a) / (b - a))),
    // the value below which that share of them lies
    rang = (L, k) => L.sort((a, b) => a - b)[min(L.length - 1, floor(k * L.length))];

  // the pixels of the photo in an outline, `rand` metres away from its edge: where each begins in the data
  function drin(B, ring, rand) {
    const { width: W, height: H } = B.data,
      m = B.mProPx,
      [x0, x1, y0, y1] = GBFORM.kasten(ring),
      i0 = max(0, floor((x0 - B.x0) / m)),
      j0 = max(0, floor((B.y0 - y1) / m)),
      b = min(W, ceil((x1 - B.x0) / m)) - i0,
      h = min(H, ceil((B.y0 - y0) / m)) - j0,
      L = [];
    if (b < 1 || h < 1) return L;
    let F = ANTEIL.fuelle(new Uint8Array(b * h), { b, h, m, x0: B.x0 + i0 * m, y1: B.y0 - j0 * m }, [ring]);
    for (let n = round(rand / m); n > 0; n--) {
      const G = new Uint8Array(b * h);
      for (let j = 1; j < h - 1; j++)
        for (let k = j * b + 1; k < (j + 1) * b - 1; k++) G[k] = F[k] & F[k - 1] & F[k + 1] & F[k - b] & F[k + b];
      F = G;
    }
    for (let k = 0; k < b * h; k++) if (F[k]) L.push(((j0 + floor(k / b)) * W + i0 + (k % b)) * 4);
    return L;
  }
  // the median colour of the brighter half of such pixels: the shade of a chimney or a tree among them does not count
  function sonnig(d, L) {
    const mitte = (M, wert) => {
        const H = new Uint32Array(256);
        for (const p of M) H[round(wert(p))]++;
        let v = 0;
        for (let s = H[0]; s * 2 < M.length;) s += H[++v];
        return v;
      },
      ab = mitte(L, p => hell(d, p)) - 0.5,
      M = L.filter(p => hell(d, p) >= ab);
    return [0, 1, 2].map(k => mitte(M, p => d[p + k]));
  }

  // the grey of the place as this photo shows it: its streets, away from their edges and where no leaf hangs over them. Without a street: whatever is grey there
  function grau(paket, B) {
    const d = B.data.data,
      L = [];
    for (const w of (paket.umgebung && paket.umgebung.wege) || []) {
      if (!w.linie || w.bruecke || !/^(strasse|fahrweg)$/.test(w.art || (w.breite >= 3 ? 'strasse' : ''))) continue;
      if (/kies|sand|schotter|erde|gras|rasen|holz|mulch/.test(w.belag || '')) continue;
      const r = max(0.8, (w.breite || 5) * 0.3);
      for (let i = 1; i < w.linie.length; i++) {
        const [p, q] = [w.linie[i - 1], w.linie[i]],
          l = hypot(q[0] - p[0], q[1] - p[1]);
        if (l < 0.5) continue;
        const [u, v] = [(-(q[1] - p[1]) / l) * r, ((q[0] - p[0]) / l) * r];
        for (const k of drin(
          B,
          [
            [p[0] + u, p[1] + v],
            [q[0] + u, q[1] + v],
            [q[0] - u, q[1] - v],
            [p[0] - u, p[1] - v],
          ],
          0
        ))
          // prettier-ignore
          if (!laub(d, k)) L.push(k);
      }
    }
    if (L.length < 2000) {
      L.length = 0;
      for (let k = 0; k < d.length; k += 28)
        if (!laub(d, k) && hell(d, k) > 78 && max(d[k], d[k + 1], d[k + 2]) - min(d[k], d[k + 1], d[k + 2]) < 40) L.push(k); // prettier-ignore
    }
    return (L.length < 600 ? [158, 155, 151] : sonnig(d, L)).map(v => max(lin[v], 0.02));
  }

  // what one sees of a roof: { y: how bright, r: how red, both against that grey }, or null
  function sieh(B, h, G) {
    const d = B.data.data,
      S = [];
    for (const F of HAEUSER.dachflaechen(h) || [h.grundriss]) {
      if (abs(GBFORM.inhalt(F)) < 4) continue;
      const L = drin(B, F, RAND),
        frei = L.filter(p => !laub(d, p));
      if (frei.length * B.mProPx ** 2 < 1 || frei.length < 0.45 * L.length) continue;
      const c = sonnig(d, frei).map((v, k) => lin[v] / G[k]);
      S.push({ m: L.length, y: 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], r: log2(c[0] / max(c[2], 1e-3)) });
    }
    const gross = max(0, ...S.map(s => s.m)),
      L = S.filter(s => s.m >= 0.3 * gross && s.y >= DUNKEL).sort((a, b) => b.y - a.y);
    return L.find(s => s.r > BLAU) || L[0] || null;
  }

  // The states develop their photos differently, one paler than the other: what is red there, and how bright a roof is, counts half as this photo has it, half as photos usually have it
  function massstab(S) {
    const rot = S.map(s => s.r).filter(r => r > 0.3);
    return {
      rot: rot.length < 4 ? 0.9 : max(0.6, min(1.15, (0.9 + rang(rot, 0.8)) / 2)),
      hell: S.length < 6 ? 0.95 : sqrt(0.95 * rang(S.map(s => s.y), 0.5)), // prettier-ignore
    };
  }
  function ton(s, m, F) {
    const r = 2 * teil(0.12, m.rot, s.r),
      v = 2 * teil(-1.2, 1.2, log2(s.y / m.hell)),
      [i, j] = [min(1, floor(r)), min(1, floor(v))],
      misch = (a, b, t) => a.map((x, k) => x + (b[k] - x) * t),
      zeile = Z => misch(Z[j], Z[j + 1], v - j);
    return '#' + misch(zeile(F[i]), zeile(F[i + 1]), r - i).map(x => round(x).toString(16).padStart(2, '0')).join(''); // prettier-ignore
  }

  function faerbe(paket, B) {
    const U = paket.umgebung || {},
      H = [...paket.bestand.filter(d => d.typ === 'haus'), ...(U.haeuser || [])].filter(h => h.grundriss && (h.dach !== 'flach' || h.funktion === 'laube') && !h.dachfarbe), // prettier-ignore
      G = grau(paket, B),
      da = H.map(h => ({ h, s: sieh(B, h, G), o: GBFORM.kasten(h.grundriss) })),
      klar = da.filter(q => q.s);
    if (!klar.length) return paket;
    const m = massstab(klar.map(q => q.s)),
      weg = (a, b) => hypot(a.o[0] + a.o[1] - b.o[0] - b.o[1], a.o[2] + a.o[3] - b.o[2] - b.o[3]) / 2,
      neu = new Map();
    for (const q of klar) neu.set(q.h, { ...q.h, dachfarbe: ton(q.s, m, faecher(q.h, B.land)) });
    for (const q of da) {
      if (q.s) continue;
      const n = klar.reduce((a, b) => (weg(q, b) < weg(q, a) ? b : a));
      if (weg(q, n) <= NAH) neu.set(q.h, { ...q.h, dachfarbe: ton(n.s, m, faecher(q.h, B.land)), dachfarbeGeschaetzt: true }); // prettier-ignore
    }
    const wie = L => L.map(d => neu.get(d) || d);
    return {
      ...paket,
      bestand: wie(paket.bestand),
      ...(paket.umgebung && { umgebung: { ...U, haeuser: wie(U.haeuser || []) } }),
      quellen: [...(paket.quellen || []), ...(B.quelle ? [{ ...B.quelle, was: 'Dachfarben' }] : [])],
    };
  }

  // (a garden opens without them as well)
  function lege(paket, B) {
    try {
      return B && B.data ? faerbe(paket, B) : paket;
    } catch (e) {
      return paket;
    }
  }

  async function hole({ ort, grenze, quellen }, { bild = w => LUFTBILD.bild(w, { holen: DIENSTLAGER.ueber() }) } = {}) {
    try {
      // (an invented garden lies in a public park: the photo there has nothing to do with it)
      if (!ort || (quellen || []).some(q => /^erfunden/.test(q.von || '')) || !LAND.dienste(ort.lon, ort.lat, 1.5).length) return null; // prettier-ignore
      return await bild(VORAB.umland({ ort, grenze }));
    } catch (e) {
      return null;
    }
  }
  return { hole, lege };
})();
