// ===================== V30: the board as it becomes one by hand (FWERDEN, pure) =====================
// Falko, 24.12.2026, 12:15, how a blank gets its form today: trimmed on the table saw, level under the drum sander, „und danach fräsen wir … die Kanten, also anfasen, und dann mit so
// einer Art Frässchablone die Saftrillen rein, die Schweizer Kante … an der Tischkreissäge“. The router's scene cuts a sheet of heights (fert/fert_feld.js); here four plain tools go
// once round the board, so its profile (fert/fert_form.js) is led round the outline and every place of the outline knows whether the tool has been there: before it lies the
// old edge, behind it the new one.
//   const W = FWERDEN.neu(B)       B: FBRETT.ok(…) → { pos, nor, uv, col, idx } in metres, three's frame, lying on its lower side
//   W.setz(S) → changed?           S = { dick: mm, raus: [4] mm what still stands over at each side, saum: [4], bevel: [4] 0 … 1 how far the saw is along each side,
//                                  fase, rille: 0 … 1 how far round the hand router is }
//   W.ort('fase' | 'rille', u)     where the cutter is then: [x, y, nx, ny] in mm, the normal looks outwards. The chamfer goes against the clock, seen from above, the
//                                  groove inside its frame with it: so a hand router pulls itself to the wood
//   FWERDEN.SEITE                  the four sides in the order they are sawn: [axis the saw goes along, sign of the side]
import { FBRETT } from './fert_brett.js';
import { FFORM } from './fert_form.js';
export const FWERDEN = (() => {
  const { sin, cos, max, min, hypot, PI, round } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    ECK = 6, // steps round a corner
    FEIN = 14; // mm from place to place along a side
  // side j: along x or y, on which side of the board, and in which direction the outline runs there (against the clock)
  const SEITE = [
    ['x', 1],
    ['y', -1],
    ['x', -1],
    ['y', 1],
  ];
  const FARBE = {
    oben: [0.86, 0.75, 0.61],
    rille: [0.77, 0.66, 0.53],
    rand: [0.8, 0.69, 0.56],
    unten: [0.84, 0.73, 0.6],
  };
  // the profile from inside to outside and down, each row with what it was before its tool came: { d, z, n: [out, up], s, art, vor: { z, n, s } }
  function reihen(B) {
    const P = FFORM.profil(B),
      h = B.h,
      R = [];
    let rand = false;
    for (const [d, z, no, nz, s] of P) {
      if (s === 'rand') rand = true;
      const q = { d, z, n: [no, nz], s, art: '', oben: !rand || z > h / 2, vor: null };
      if (s === 'rille') Object.assign(q, { art: 'rille', vor: { z: h, n: [0, 1], s: 'oben' } });
      else if (s === 'rand' && z > h / 2) Object.assign(q, { art: 'fase', vor: { z: h, n: no === 1 ? [1, 0] : [0, 1], s: no === 1 ? 'rand' : 'oben' } }); // prettier-ignore
      else if (s === 'rand') Object.assign(q, { art: 'bevel', vor: { z: 0, n: no === 1 ? [1, 0] : [0, -1], s: no === 1 ? 'rand' : 'unten' } }); // prettier-ignore
      R.push(q);
    }
    return R;
  }
  // places round the outline, the same number for every inset: [corner, angle] and between two corners points along the side
  function umlauf(B) {
    const nx = max(4, round(B.l / FEIN)),
      ny = max(4, round(B.b / FEIN)),
      L = []; // { c: corner 0 … 3, a: degrees } or { c, e: 0 … 1 along the side after corner c }
    for (let c = 0; c < 4; c++) {
      for (let i = 0; i <= ECK; i++) L.push({ c, a: c * 90 + (i / ECK) * 90 });
      const n = c % 2 ? ny : nx;
      for (let i = 1; i < n; i++) L.push({ c, e: i / n });
    }
    const eck = max(10, B.ecke + 6 - B.ra); // the corner of the groove's middle line (fert/fert_form.js)
    function ring(d) {
      const l = B.l / 2 - d,
        b = B.b / 2 - d,
        e = B.rille && d > B.ra - B.rr - 1 ? eck - (d - B.ra) : B.ecke - d,
        r = max(0.4, min(e, l, b)),
        M = [
          [l - r, b - r],
          [-l + r, b - r],
          [-l + r, -b + r],
          [l - r, -b + r],
        ],
        ecke = (c, a) => {
          const w = (a * PI) / 180;
          return [M[c][0] + r * cos(w), M[c][1] + r * sin(w), cos(w), sin(w)];
        };
      return L.map(q => {
        if (q.e === undefined) return ecke(q.c, q.a);
        const p = ecke(q.c, q.c * 90 + 90),
          z = ecke((q.c + 1) % 4, q.c * 90 + 90);
        return [p[0] + (z[0] - p[0]) * q.e, p[1] + (z[1] - p[1]) * q.e, p[2], p[3]];
      });
    }
    return { n: L.length, ring };
  }
  // how far round each place of such a ring is, 0 … 1 (one more than it has places: the last is the first again)
  function weit(P) {
    const W = [0];
    for (let i = 1; i <= P.length; i++) {
      const p = P[i - 1],
        q = P[i % P.length];
      W.push(W[i - 1] + hypot(q[0] - p[0], q[1] - p[1]));
    }
    return W.map(v => v / W[P.length]);
  }
  function neu(B) {
    const R = reihen(B),
      U = umlauf(B),
      n = U.n,
      raus0 = FBRETT.roh(B),
      nv = R.length * n + 2,
      pos = new Float32Array(nv * 3),
      nor = new Float32Array(nv * 3),
      uv = new Float32Array(nv * 2),
      col = new Float32Array(nv * 3),
      idx = [],
      ringe = R.map(r => U.ring(r.d)),
      aussen = U.ring(0),
      mitte = B.rille ? U.ring(B.ra) : aussen,
      wA = weit(aussen),
      wM = weit(mitte);
    for (let i = 1; i < R.length; i++)
      for (let k = 0; k < n; k++) {
        const a = (i - 1) * n + k,
          b = (i - 1) * n + ((k + 1) % n),
          c = i * n + k,
          e = i * n + ((k + 1) % n);
        idx.push(a, c, e, a, e, b);
      }
    const M0 = nv - 2,
      M1 = nv - 1,
      letzt = (R.length - 1) * n;
    for (let k = 0; k < n; k++) {
      idx.push(M0, k, (k + 1) % n);
      idx.push(M1, letzt + ((k + 1) % n), letzt + k);
    }
    // how far a cut along side j is at the place k: 1 behind the saw. The saw goes the way the outline runs
    const seite = (L, k) => {
      if (!L) return 1;
      let q = 1;
      const [x, y, nx, ny] = aussen[k];
      for (const [j, [ax, s]] of SEITE.entries()) {
        const auf = ax === 'x' ? ny * s : nx * s; // does it look to that side?
        if (auf < 0.02) continue;
        const u = L[j];
        if (u >= 1) continue;
        // along the side, 0 where the saw comes in
        const t = ax === 'x' ? 0.5 - (x * s) / B.l : 0.5 + (y * s) / B.b;
        q = min(q, clamp((u * 1.02 - t) / 0.012, 0, 1));
      }
      return q;
    };
    let alt = '';
    function setz(S) {
      const key = [S.dick, S.raus, S.saum, S.bevel, S.fase, S.rille].map(v => (Array.isArray(v) ? v.map(q => q.toFixed(4)) : (+v).toFixed(4))).join(); // prettier-ignore
      if (key === alt) return false;
      alt = key;
      const hub = S.dick - B.h, // the upper face moves with the thickness, the lower one lies on the table
        geht = {
          rille: new Float32Array(n),
          fase: new Float32Array(n),
          bevel: new Float32Array(n),
        },
        mehr = new Float32Array(n * 2);
      for (let k = 0; k < n; k++) {
        geht.fase[k] = S.fase >= 1 ? 1 : clamp((S.fase * 1.012 - wA[k]) / 0.01, 0, 1);
        geht.rille[k] = S.rille >= 1 ? 1 : clamp((S.rille * 1.012 - (1 - wM[k])) / 0.01, 0, 1);
        geht.bevel[k] = seite(S.bevel, k);
        // what stands over: outwards at each side that has not been sawn yet
        const [x, y, nx, ny] = aussen[k];
        for (const [j, [ax, s]] of SEITE.entries()) {
          const r = S.raus[j];
          if (!r) continue;
          const auf = ax === 'x' ? ny * s : nx * s;
          if (auf < 0.02) continue;
          const t = ax === 'x' ? 0.5 - (x * s) / B.l : 0.5 + (y * s) / B.b,
            v = r * (1 - clamp((S.saum[j] * 1.02 - t) / 0.012, 0, 1)) * min(1, auf * 2.5);
          mehr[2 * k + (ax === 'x' ? 1 : 0)] = s * v;
        }
      }
      for (let i = 0, v = 0; i < R.length; i++) {
        const q = R[i],
          P = ringe[i],
          G = q.vor ? geht[q.art] : null,
          c1 = FARBE[q.s],
          c0 = q.vor ? FARBE[q.vor.s] : c1,
          am = q.d < 9 ? 1 : 0; // (only the rim stands over)
        for (let k = 0; k < n; k++, v++) {
          const f = G ? G[k] : 1,
            p = P[k],
            z = (q.vor ? q.vor.z + (q.z - q.vor.z) * f : q.z) + (q.oben ? hub : 0),
            x = p[0] + am * mehr[2 * k],
            y = p[1] + am * mehr[2 * k + 1];
          let no = q.n[0],
            nz = q.n[1];
          if (q.vor && f < 1) {
            no = q.vor.n[0] + (no - q.vor.n[0]) * f;
            nz = q.vor.n[1] + (nz - q.vor.n[1]) * f;
            const l = hypot(no, nz) || 1;
            no /= l;
            nz /= l;
          }
          pos[3 * v] = x / 1000;
          pos[3 * v + 1] = z / 1000;
          pos[3 * v + 2] = -y / 1000;
          nor[3 * v] = p[2] * no;
          nor[3 * v + 1] = nz;
          nor[3 * v + 2] = -p[3] * no;
          uv[2 * v] = x / raus0.l + 0.5;
          uv[2 * v + 1] = y / raus0.b + 0.5;
          for (let j = 0; j < 3; j++) col[3 * v + j] = c0[j] + (c1[j] - c0[j]) * f;
        }
      }
      for (const [v, z, nz, s] of [
        [M0, S.dick, 1, 'oben'],
        [M1, 0, -1, 'unten'],
      ]) {
        pos.set([0, z / 1000, 0], 3 * v);
        nor.set([0, nz, 0], 3 * v);
        uv.set([0.5, 0.5], 2 * v);
        col.set(FARBE[s], 3 * v);
      }
      return true;
    }
    function ort(art, u) {
      const P = art === 'rille' ? mitte : aussen,
        W = art === 'rille' ? wM : wA,
        w = clamp(art === 'rille' ? 1 - u : u, 0, 0.99999);
      let a = 0,
        b = n - 1;
      while (a < b) {
        const m = (a + b + 1) >> 1;
        if (W[m] <= w) a = m;
        else b = m - 1;
      }
      const p = P[a],
        q = P[(a + 1) % n],
        f = (w - W[a]) / (W[a + 1] - W[a] || 1),
        x = p[2] + (q[2] - p[2]) * f,
        y = p[3] + (q[3] - p[3]) * f,
        l = hypot(x, y) || 1;
      return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, x / l, y / l];
    }
    const N = { pos, nor, uv, col, idx: Uint32Array.from(idx), setz, ort, n };
    setz({ dick: B.h, raus: [0, 0, 0, 0], saum: [1, 1, 1, 1], bevel: [1, 1, 1, 1], fase: 1, rille: 1 });
    return N;
  }
  return { neu, SEITE, reihen, umlauf };
})();
if (typeof window !== 'undefined') window.FWERDEN = FWERDEN;
