// ===================== bau3d: a house (BAUHAUS, pure) =====================
// Put together from its look (bau_look.js), its roof (bau_dach.js) and its walls (bau_wand.js).
//   BAUHAUS.netz(haus, H) → bag (bau_netz.js)
//   BAUHAUS.angebaut(haus, H) → the sides of its outline that touch another house at least as high as its eaves: no overhang, no gutter, no window there
//   BAUHAUS.fuss(haus, H) → the height all heights of the house count from (traufe, first, flaechen): the ground in the middle of its outline
import { BAUNETZ } from './bau_netz.js';
import { BAUDACH } from './bau_dach.js';
import { BAULOOK } from './bau_look.js';
import { BAUWAND } from './bau_wand.js';
export const BAUHAUS = (() => {
  const STOFFE = { ...BAUDACH.STOFFE, ...BAUWAND.STOFFE };
  // counter-clockwise, without points twice or in a straight line
  function rein(P0) {
    let P = P0.map(p => [p[0], p[1]]);
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    if (s < 0) P.reverse();
    for (let i = P.length - 1; i >= 0 && P.length > 3; i--) {
      const a = P[(i + P.length - 1) % P.length],
        b = P[i],
        c = P[(i + 1) % P.length],
        l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (
        Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02 ||
        Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l < 0.01
      )
        P.splice(i, 1);
    }
    return P;
  }
  function mitte(P) {
    let f = 0,
      x = 0,
      y = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        k = a[0] * b[1] - b[0] * a[1];
      f += k;
      x += (a[0] + b[0]) * k;
      y += (a[1] + b[1]) * k;
    }
    return f ? [x / (3 * f), y / (3 * f)] : P[0];
  }
  const fuss = (d, H) => H.hoehe(...mitte(rein(d.grundriss)));
  // every house of the packet with the box around it, reckoned once
  const alle = new WeakMap();
  function haeuser(p) {
    let A = alle.get(p);
    if (!A || A.n !== (p.bestand || []).length) {
      const L = [...(p.bestand || []).filter(d => d.typ === 'haus'), ...((p.umgebung && p.umgebung.haeuser) || [])];
      A = L.map(d => {
        const P = rein(d.grundriss),
          x = P.map(q => q[0]),
          y = P.map(q => q[1]),
          hoch = d.first ?? (d.flaechen ? Math.max(...d.flaechen.flat().map(q => q[2])) : 5);
        return { P, hoch, K: [Math.min(...x) - 1, Math.max(...x) + 1, Math.min(...y) - 1, Math.max(...y) + 1] };
      });
      A.n = (p.bestand || []).length;
      alle.set(p, A);
    }
    return A;
  }
  function angebaut(d, H, P = rein(d.grundriss)) {
    if (!H.paket) return [];
    const x = P.map(q => q[0]),
      y = P.map(q => q[1]),
      K = [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)],
      N = haeuser(H.paket).filter(
        h =>
          h.K[0] < K[1] &&
          h.K[1] > K[0] &&
          h.K[2] < K[3] &&
          h.K[3] > K[2] &&
          !(h.P.length === P.length && h.P[0][0] === P[0][0] && h.P[0][1] === P[0][1] && h.P[1][0] === P[1][0]) &&
          h.hoch > (d.traufe ?? 3) - 0.3
      );
    if (!N.length) return [];
    return P.flatMap((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        o = [((b[1] - a[1]) / l) * 0.3, (-(b[0] - a[0]) / l) * 0.3],
        n = [0.2, 0.5, 0.8].filter(t =>
          N.some(h => BAUDACH.innen(h.P, a[0] + (b[0] - a[0]) * t + o[0], a[1] + (b[1] - a[1]) * t + o[1]))
        ).length;
      return n >= 2 ? [i] : [];
    });
  }
  // where one goes in and out: the middle of each door on the wall, at the height of its sill, and the way it looks (0 north, 90 east) – the front door first
  const TUER = { tuer: 0, terrasse: 1, bretter: 2, tor: 3 };
  function tueren(E, z0) {
    return E.O.filter(o => o.art in TUER)
      .sort((a, b) => TUER[a.art] - TUER[b.art] || (b.wand === E.haustuer) - (a.wand === E.haustuer) || a.z0 - b.z0)
      .map(o => {
        const w = E.W[o.wand],
          t = (o.t0 + o.t1) / 2;
        return {
          x: w.a[0] + w.d[0] * t,
          y: w.a[1] + w.d[1] * t,
          z: z0 + o.z0,
          az: ((Math.atan2(w.n[0], w.n[1]) * 180) / Math.PI + 360) % 360,
          breite: o.t1 - o.t0,
          art: o.art,
        };
      });
  }
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      P = rein(d.grundriss),
      L = BAULOOK.von({ ...d, grundriss: P }, { land: H.land, fern: !!H.fern }),
      z0 = fuss(d, H),
      an = angebaut(d, H, P),
      D = BAUDACH.neu({ ...d, grundriss: P, angebaut: an }, L);
    D.male(N, { z0, fein: H.fein, boden: H.hoehe });
    const W = BAUWAND.baue(N, {
      P,
      boden: H.hoehe,
      z0,
      oben: D.oben,
      traufe: D.traufe,
      first: D.first,
      look: L,
      fein: H.fein,
      angebaut: an,
      paket: H.paket,
    });
    N.daten = { fuss: z0, tueren: tueren(W, z0), geschaetzt: BAULOOK.HINWEIS };
    return N;
  }
  return { netz, fuss, angebaut, rein, mitte, STOFFE };
})();
