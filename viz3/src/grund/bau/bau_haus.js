// ===================== bau3d: a house (BAUHAUS, pure) =====================
// Put together from its look (bau_look.js), its roof (bau_dach.js) and its walls (bau_wand.js).
//   BAUHAUS.netz(haus, H) → bag (bau_netz.js)
//   BAUHAUS.angebaut(haus, H) → the sides of its outline that touch another house at least as high as its eaves: no overhang, no gutter, no window there
//   BAUHAUS.offen(haus) → true for a roof on posts: one walks through
//   BAUHAUS.stadt(packet) → true where the houses stand as close as in an old town
//   BAUHAUS.fuss(haus, H) → the height all heights of the house count from (traufe, first, flaechen): the ground in the middle of its outline, or as much more as keeps a flat roof clear of the slope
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
  // A garage dug into the slope: what the ground does where it stands is only guessed from around it and may lie above its flat roof. There the house goes up until the roof is free
  const FREI = 0.15;
  function fuss(d, H) {
    const P = rein(d.grundriss),
      z = H.hoehe(...mitte(P));
    if ((d.dach !== 'flach' && d.dach !== 'unbekannt') || !(d.traufe > 0)) return z;
    let hoch = z;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2) || 1;
      for (let k = 0; k < n; k++)
        hoch = Math.max(hoch, H.hoehe(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n));
    });
    return Math.max(z, hoch + FREI - d.traufe);
  }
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
      // built up as densely as an old town: a quarter of the ground and more is under roofs (a suburb: a tenth)
      const M = A.map(h => mitte(h.P)),
        m = [0, 1].map(k => M.reduce((s, q) => s + q[k], 0) / (M.length || 1)),
        r = Math.max(0, ...M.map(q => Math.hypot(q[0] - m[0], q[1] - m[1]))) + 8;
      A.stadt = A.length > 24 && A.reduce((s, h) => s + BAULOOK.inhalt(h.P), 0) > 0.25 * Math.PI * r * r;
      alle.set(p, A);
    }
    return A;
  }
  const stadt = p => !!p && haeuser(p).stadt;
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
  function stelle(E, o) {
    const w = E.W[o.wand],
      t = (o.t0 + o.t1) / 2;
    return {
      x: w.a[0] + w.d[0] * t,
      y: w.a[1] + w.d[1] * t,
      az: ((Math.atan2(w.n[0], w.n[1]) * 180) / Math.PI + 360) % 360,
      breite: o.t1 - o.t0,
    };
  }
  function tueren(E, z0) {
    return E.O.filter(o => o.art in TUER)
      .sort((a, b) => TUER[a.art] - TUER[b.art] || (b.wand === E.haustuer) - (a.wand === E.haustuer) || a.z0 - b.z0)
      .map(o => {
        // (where steps lead down: the place where one arrives counts, `weit` metres before the wall; the door itself is at `an`, for a flight runs along the wall)
        const F = o.fuss,
          w = E.W[o.wand],
          q = { ...stelle(E, o), z: z0 + o.z0, art: o.art };
        if (o.balkon) q.balkon = true; // (nobody goes into the garden there)
        return F ? { ...q, an: [q.x, q.y], x: w.a[0] + w.d[0] * F.t, y: w.a[1] + w.d[1] * F.t, z: z0 + F.z, weit: F.weit } : q; // prettier-ignore
      });
  }
  // where light falls out in the evening: the lit openings low enough to reach the ground, and the front doors, whose panes always shine. unten, oben: sill and lintel over the
  // ground there. lampe: the lamp beside the door – its place, and how far its light gets along the wall: [left, right, up], the canopy over it: [from, to, up], all seen from it;
  // stufen: the steps before the door, [from, to along the wall, from, to before it, height], from the middle of the door
  function lichter(E, z0) {
    return E.O.filter(o => o.licht || o.art === 'tuer').flatMap(o => {
      const w = E.W[o.wand],
        mitte = (o.t0 + o.t1) / 2,
        g = w.boden(mitte, -0.8),
        q = { ...stelle(E, o), unten: o.z0 - g, oben: o.z1 - g, tuer: o.art === 'tuer' };
      if (q.unten > 3.2 || q.oben < 0.6) return [];
      if (o.leuchte) {
        const [t, z] = o.leuchte;
        q.lampe = {
          ort: [w.a[0] + w.d[0] * t, w.a[1] + w.d[1] * t, z0 + z],
          wand: [-t, w.l - t, Math.min(...[-1, 0, 1].map(s => w.oben(Math.max(0, Math.min(w.l, t + s))))) - z],
          schirm: o.schirm ? [o.schirm[0] - t, o.schirm[1] - t, o.schirm[2] - z] : null,
        };
      }
      if (q.tuer && o.stufen) q.stufen = o.stufen.map(([a, b, l0, l1, z]) => [a - mitte, b - mitte, l0, l1, z0 + z]);
      return [q];
    });
  }
  // a roof on posts (a carport, a shelter, the canopy of a petrol station): one at each corner and every few metres between them, a beam on top; none along a house it leans on
  function stuetzen(N, { P, D, z0, boden, look, fein, an }) {
    const stahl = look.wand.stoff === 'lack',
      weit = stahl ? 6 : 4,
      r = stahl ? 0.08 : 0.06,
      c = look.wand.farbe,
      n = P.length,
      S = P.map((a, i) => {
        const b = P[(i + 1) % n],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6,
          t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
        return { a, b, l, t, rein: [-t[1], t[0]], O: D.oben(i), zu: an.includes(i) };
      }),
      rand = r + 0.06, // so far inside the edge
      auf = (s, t) => {
        // the upper edge over t (the lower of two at a step)
        let z = Infinity;
        for (let k = 0; k + 1 < s.O.length; k++) {
          const [p, q] = [s.O[k], s.O[k + 1]];
          if (t < p[0] - 1e-6 || t > q[0] + 1e-6) continue;
          z = Math.min(
            z,
            q[0] - p[0] < 1e-6 ? Math.min(p[1], q[1]) : p[1] + ((q[1] - p[1]) * (t - p[0])) / (q[0] - p[0])
          );
        }
        return z === Infinity ? s.O[0][1] : z;
      },
      pfosten = (x, y, s, z) => {
        const u = boden(x, y) - z0 - 0.3;
        if (z - u > 0.5) N.kasten(look.wand.stoff, [x, y, z0 + (z + u) / 2], [s.t[0] * r, s.t[1] * r, 0], [s.rein[0] * r, s.rein[1] * r, 0], [0, 0, (z - u) / 2], { farbe: c, ohne: 'C-' }); // prettier-ignore
      };
    S.forEach((s, i) => {
      const v = S[(i + n - 1) % n];
      if (!(s.zu && v.zu)) {
        const k = 1 + v.rein[0] * s.rein[0] + v.rein[1] * s.rein[1],
          m = k < 0.3 ? s.rein : [(v.rein[0] + s.rein[0]) / k, (v.rein[1] + s.rein[1]) / k];
        pfosten(s.a[0] + m[0] * rand, s.a[1] + m[1] * rand, s, auf(s, 0) - 0.02);
      }
      if (s.zu) return;
      const m = Math.max(1, Math.ceil(s.l / weit));
      for (let k = 1; k < m; k++) {
        const t = (s.l * k) / m;
        pfosten(s.a[0] + s.t[0] * t + s.rein[0] * rand, s.a[1] + s.t[1] * t + s.rein[1] * rand, s, auf(s, t) - 0.02);
      }
      if (!fein) return;
      for (let k = 0; k + 1 < s.O.length; k++) {
        const [p, q] = [s.O[k], s.O[k + 1]],
          h = (q[0] - p[0]) / 2;
        if (h < 0.05) continue;
        const t = (p[0] + q[0]) / 2;
        N.kasten(look.wand.stoff, [s.a[0] + s.t[0] * t + s.rein[0] * rand, s.a[1] + s.t[1] * t + s.rein[1] * rand, z0 + (p[1] + q[1]) / 2 - 0.09], [s.t[0] * h, s.t[1] * h, (q[1] - p[1]) / 2], [s.rein[0] * 0.05, s.rein[1] * 0.05, 0], [0, 0, 0.09], { farbe: c }); // prettier-ignore
      }
    });
  }
  // open all round: nobody is stopped there
  const offen = d => BAULOOK.art(d) === 'dach';
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      P = rein(d.grundriss),
      L = BAULOOK.von({ ...d, grundriss: P }, { land: H.land, fern: !!H.fern, stadt: stadt(H.paket) }),
      z0 = fuss(d, H),
      an = angebaut(d, H, P),
      D = BAUDACH.neu({ ...d, grundriss: P, angebaut: an }, L);
    if (D.echt) BAUWAND.absaetze(N, D, { look: L, z0, fein: H.fein });
    D.male(N, { z0, fein: H.fein, boden: H.hoehe });
    N.daten = { fuss: z0, tueren: [], lichter: [], geschaetzt: BAULOOK.HINWEIS };
    if (L.art === 'dach') {
      stuetzen(N, { P, D, z0, boden: H.hoehe, look: L, fein: H.fein, an });
      N.daten.offen = true;
      return N;
    }
    const wand = {
      boden: H.hoehe,
      z0,
      traufe: D.traufe,
      first: D.first,
      attika: D.attika,
      look: L,
      fein: H.fein,
      paket: H.paket,
    };
    // the walls round a courtyard look into it: the ring the other way round (an invented roof covers the yard, then there is none)
    if (D.echt)
      for (const l of d.loecher || []) {
        const R = rein(l).reverse();
        if (R.length > 2) BAUWAND.baue(N, { ...wand, P: R, oben: i => D.kante(R[i], R[(i + 1) % R.length]), angebaut: [], hof: true }); // prettier-ignore
      }
    const W = BAUWAND.baue(N, { ...wand, P, oben: D.oben, angebaut: an, tueren: d.tueren });
    N.daten.tueren = tueren(W, z0);
    N.daten.lichter = lichter(W, z0);
    if (W.O.some(o => o.schaufenster)) N.daten.laden = true;
    return N;
  }
  return { netz, fuss, offen, stadt, angebaut, rein, mitte, STOFFE };
})();
