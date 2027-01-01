// ===================== entwurf 19: a garden on a slope (ENTHANG, pure) =====================
// Nobody sits, plays or mows on a slope of one in four. So what has to be level lies on steps along the slope, cut as much as filled and each held by a low dry wall; between them
// the slope stays as it is and is planted. A wall people can build themselves is knee-high (NABU: 50 to 70 cm without an engineer): that limits how deep a step can be. Where there is room and
// the slope is not too steep a planted bank does what a wall does, and costs nothing.
//   ENTHANG.hub(L, q)              metres between the highest and the lowest ground of a place { m: [u, v], r } or { m, w, d } or { P: [[u, v] …] }; 0 on level ground
//   ENTHANG.mag(L, q)              1 where a place lies as good as level … 0 where it would need walls as high as a man
//   ENTHANG.treppe(L, q, weite, z) 1 where there is room for the steps between the terrace (z: its height, weite: metres to it from every cell) and a place … 0 where they would be a ladder
//   ENTHANG.engt(L, weite, h)      metres of room round every cell, not more than a round place may have that is to fall no more than h metres
//   ENTHANG.steil(L, E, dT, m2)    how steep the ground is that a lawn of m2 square metres takes near the terrace: the share of it steeper than RASEN; .fall(…): metres per metre on average
//   ENTHANG.halt(L, E, dT, m2)     { art: 'boeschung' | 'mauer', luft: metres a step needs beside it for that }
//   ENTHANG.kanten(L, f, terrace)  what holds a level place, for the drawing: { mauer: lines, strich: the strokes of a bank } or null
//   ENTHANG.stufe(L, q, b)          → { P, vor, hub, z, art } the step a place lies on, no larger than what has to stand level there; null on level ground
//   ENTHANG.stufen(L, E, o)        → [{ Z: cells, P?: corners [u, v], m, hub, m2 }] level steps along the slope, the one nearest to the terrace first
//        o: { soll: m², m: middle of the terrace, dT, eckig, n, mod, luft, vor: metres to the terrace }
import { GBFORM } from '../gbau/gb_form.js';
import { ENTFORM } from './entwurf_form.js';
export const ENTHANG = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
    RASEN = 0.17, // steeper than this a lawn is no lawn any more: one does not sit on it, and balls roll away
    WAND = 0.65, // so high a wall beside a step may get, cut and filled …
    TIEF = 2.6, // … and so deep a step has to be at least
    KREIS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]),
    KASTEN = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]; // prettier-ignore
  function hub(L, q) {
    const H = L.relief;
    if (!H) return 0;
    const R = L.R;
    let [lo, hi] = [1e9, -1e9];
    const sieh = (u, v) => {
      const k = R.zelle(u, v);
      if (k < 0) return;
      const z = H.z[k];
      if (z < lo) lo = z;
      if (z > hi) hi = z;
    };
    if (q.P) for (const p of q.P) sieh(p[0], p[1]);
    else for (const [a, b] of q.r ? KREIS : KASTEN) sieh(q.m[0] + a * (q.r || q.w / 2), q.m[1] + b * (q.r || q.d / 2));
    return hi < lo ? 0 : hi - lo;
  }
  function mag(L, q) {
    const h = hub(L, q);
    return h < 0.5 ? 1 : h < 1.5 ? 1 - 0.45 * (h - 0.5) : h < 2.2 ? 0.55 - 0.7 * (h - 1.5) : 0.03;
  }
  // (a step rises 17 cm over 33: a place two metres below the terrace and two metres off would need a ladder)
  function treppe(L, q, weite, z0) {
    const H = L.relief;
    if (!H) return 1;
    const R = L.R;
    let [z, n, d] = [0, 0, 1e9];
    for (const [a, b] of [[0, 0], ...(q.r ? KREIS : KASTEN)]) {
      const k = R.zelle(q.m[0] + a * (q.r || q.w / 2), q.m[1] + b * (q.r || q.d / 2));
      if (k < 0) continue;
      [z, n, d] = [z + H.z[k], n + 1, Math.min(d, weite[k])];
    }
    const h = n ? Math.abs(z / n - z0) : 0;
    return h < 0.34 ? 1 : clamp(d / (h / 0.5 + 0.4), 0.05, 1) ** 1.5;
  }
  const engt = (L, weite, h) => (L.relief ? weite.map((w, k) => Math.min(w, (0.5 * h) / (L.relief.steil[k] + 1e-6))) : weite); // prettier-ignore
  // the step a place lies on (q: { m, r }), b: what of it has to lie level (entwurf_ecken.js EBEN). Its long side runs along the slope, and whoever sits there looks out over the valley
  // → { P: its corners [u, v], vor: where one looks, hub: metres it cuts through, z: how high it lies, art } or null where the ground is as good as level
  function stufe(L, q, b) {
    const H = L.relief;
    if (!H || !b) return null;
    const R = L.R;
    let [x, y, n] = [0, 0, 0];
    for (let k = 0; k < R.n; k++) {
      const p = R.ort(k);
      if (Math.hypot(p[0] - q.m[0], p[1] - q.m[1]) > q.r) continue;
      [x, y, n] = [x + H.gu[k], y + H.gv[k], n + 1];
    }
    const s = Math.hypot(x, y) / (n || 1);
    if (s * b[1] < 0.3) return null;
    const l = Math.hypot(x, y),
      ab = [-x / l, -y / l],
      quer = [-ab[1], ab[0]],
      m = [q.m[0] + ab[0] * b[2], q.m[1] + ab[1] * b[2]],
      // (a foot less than what lies level all round: a way that leads there ends on level ground, src/grund/entwuerfe/entw_hang.js)
      ecke = (i, j) => [0, 1].map(a => m[a] + (quer[a] * i * (b[0] - 0.5)) / 2 + (ab[a] * j * (b[1] - 0.5)) / 2),
      P = [ecke(-1, -1), ecke(1, -1), ecke(1, 1), ecke(-1, 1)],
      k = R.zelle(m[0], m[1]);
    // (a bank where the place has room for it on its own round, else a low wall)
    return { P, m, vor: ab, hub: hub(L, { P }), z: k < 0 ? 0 : H.z[k], art: s < 0.4 && b[1] / 2 + (s * b[1]) / 2 / (1 / 1.5 - s) < q.r - 0.1 ? 'boeschung' : 'mauer' }; // prettier-ignore
  }
  // the free ground nearest to the terrace, so much of it: how steep each cell is
  function naechste(L, E, dT, m2) {
    const S = [];
    for (let k = 0; k < E.length; k++) if (E[k]) S.push(k);
    S.sort((a, b) => dT[a] - dT[b]);
    return S.slice(0, Math.round(m2 / (L.R.q * L.R.q))).map(k => L.relief.steil[k]);
  }
  function steil(L, E, dT, m2) {
    if (!L.relief) return 0;
    const S = naechste(L, E, dT, m2);
    return S.length ? S.filter(v => v > RASEN).length / S.length : 0;
  }
  // … and by how much it falls there on average (metres per metre)
  function fall(L, E, dT, m2) {
    const S = L.relief ? naechste(L, E, dT, m2) : [];
    return S.length ? S.reduce((a, b) => a + b, 0) / S.length : 0;
  }
  // (a bank falls one metre in one and a half: on a slope it takes the longer to meet the ground the steeper that is)
  function halt(L, E, dT, m2) {
    const s = fall(L, E, dT, m2),
      reicht = WAND / Math.max(0.1, 1 / 1.5 - s);
    let t = 0;
    for (let k = 0; k < E.length; k++) if (E[k] && dT[k] > t) t = dT[k];
    return s < 0.32 && t > 2 * reicht + 5 ? { art: 'boeschung', luft: reicht + 0.3 } : { art: 'mauer', luft: 1.5 };
  }
  function stufen(L, E0, o) {
    const R = L.R,
      H = L.relief,
      q2 = R.q * R.q,
      E = E0.slice(),
      aus = [];
    let offen = o.soll;
    for (let k = 0; k < R.n; k++) if (o.dT[k] < (o.vor || o.luft || 1.5)) E[k] = 0; // (the terrace has a wall or a bank of its own)
    for (let nr = 0; nr < (o.n || 2) && offen > 10; nr++) {
      const S = (o.eckig ? kasten : band)(Math.min(offen, 150), nr);
      if (!S) break;
      aus.push(S);
      offen -= S.m2;
      // (between two steps a bank stays that something grows on)
      const d = R.weite(S.Z);
      for (let k = 0; k < R.n; k++) if (d[k] < Math.max(1.6, 1.7 * (o.luft || 0))) E[k] = 0;
    }
    return aus;
    // which way the slope falls round the terrace, and the line along it (unit vectors in the house grid)
    function richtung() {
      let [x, y] = [0, 0];
      for (let k = 0; k < R.n; k++) {
        if (!E[k] || H.steil[k] < 0.08) continue;
        const g = Math.exp(-o.dT[k] / 9);
        x += H.gu[k] * g;
        y += H.gv[k] * g;
      }
      const l = Math.hypot(x, y) || 1;
      return { auf: [x / l, y / l], quer: [-y / l, x / l] };
    }
    // soft gardens: the ground between two heights, as wide as it lies there – so the step follows every bend of the slope
    function band(soll, nr) {
      const { quer } = richtung(),
        breit = clamp(Math.sqrt(soll) * 1.6, 6.5, 17),
        dz = 0.2,
        lang = k => {
          const p = R.ort(k);
          return (p[0] - o.m[0]) * quer[0] + (p[1] - o.m[1]) * quer[1];
        },
        F = [];
      for (const h of [2 * WAND, 1.6 * WAND, 1.2 * WAND])
        for (const mitte of [0, -breit / 2, breit / 2]) {
          const T = new Map(); // height → what lies there
          for (let k = 0; k < R.n; k++) {
            if (!E[k] || Math.abs(lang(k) - mitte) > breit / 2) continue;
            const z = Math.round(H.z[k] / dz),
              t = T.get(z) || T.set(z, { n: 0, d: 0, s: 0 }).get(z);
            t.n++;
            t.d += o.dT[k];
            t.s += H.steil[k];
          }
          const r = Math.round(h / 2 / dz);
          for (const z of T.keys()) {
            let [n, d, s] = [0, 0, 0];
            for (let i = -r; i <= r; i++) {
              const t = T.get(z + i);
              if (t) [n, d, s] = [n + t.n, d + t.d, s + t.s];
            }
            if (n * q2 < 11) continue;
            const tief = h / Math.max(0.05, s / n);
            F.push({
              h,
              mitte,
              z: z * dz,
              x: Math.min(1, (n * q2) / soll) ** 0.8 * clamp(tief / 4.2, 0.2, 1) * Math.exp(-d / n / (nr ? 30 : 11)),
            });
          }
        }
      F.sort((a, b) => b.x - a.x);
      let best = null;
      for (const f of F.slice(0, 5)) {
        const M = new Uint8Array(R.n);
        for (let k = 0; k < R.n; k++) if (E[k] && Math.abs(H.z[k] - f.z) <= f.h / 2 && Math.abs(lang(k) - f.mitte) <= breit / 2) M[k] = 1; // prettier-ignore
        const Z = groesstes(ENTFORM.weich(L, M, TIEF / 2)),
          m2 = Z.reduce((s, v) => s + v, 0) * q2;
        if (m2 < 11) continue;
        const x = Math.min(1, m2 / soll) ** 0.8 * f.x;
        if (!best || x > best.x) best = { Z, m2, x };
      }
      return best && fertig(best.Z, best.m2);
    }
    // straight gardens: a long rectangle along the slope
    function kasten(soll, nr) {
      const { quer } = richtung();
      let w = (Math.atan2(quer[1], quer[0]) * 180) / Math.PI;
      w = w > 90 ? w - 180 : w <= -90 ? w + 180 : w;
      // (as good as along the house: then along the house)
      w = Math.abs(w) < 13 ? 0 : Math.abs(w) > 77 ? 90 : Math.round(w);
      const g = ENTFORM.kacheln(L, E, w, (o.mod || 1) / 2),
        q = ENTFORM.rechteck(g, {
          w: [3.6, clamp(Math.sqrt(soll) * 1.7, 6, 17)],
          d: [TIEF, 9],
          m2: [11, soll * 1.25],
          hoch: (a, b, f) => Math.min(1, f / soll) ** 0.8 * Math.min(1, b / 4),
          wert: p => {
            const x = Math.min(1, p.m2 / soll) ** 0.8 * Math.min(1, p.d / 4) * Math.min(1, 4.5 / (p.w / p.d)),
              k = R.zelle(p.m[0], p.m[1]);
            return k < 0 ? 0 : x * Math.exp(-o.dT[k] / (nr ? 30 : 11));
          },
          mal: p => {
            const h = hub(L, { P: [...g.ecken(p.i0, p.i1, p.j0, p.j1), g.mitte(p.i0, p.i1, p.j0, p.j1)] });
            return h > 2.2 * WAND ? 0 : h > 2 * WAND ? 0.4 : 1 - 0.12 * h;
          },
        });
      if (!q) return null;
      const Z = R.maske(q.P.map(p => R.welt(p[0], p[1])));
      return { ...fertig(Z, q.m2), P: q.P, winkel: w };
    }
    function groesstes(M) {
      const T = R.teile(M);
      let b = -1;
      T.m2.forEach((v, i) => {
        if (b < 0 || v > T.m2[b]) b = i;
      });
      return M.map((_, k) => (b >= 0 && T.nr[k] === b ? 1 : 0));
    }
    function fertig(Z, m2) {
      let [lo, hi, z, u, v, n] = [1e9, -1e9, 0, 0, 0, 0];
      for (let k = 0; k < R.n; k++) {
        if (!Z[k]) continue;
        const p = R.ort(k);
        [u, v, n, z] = [u + p[0], v + p[1], n + 1, z + H.z[k]];
        if (H.z[k] < lo) lo = H.z[k];
        if (H.z[k] > hi) hi = H.z[k];
      }
      return { Z, m2, m: [u / n, v / n], hub: hi - lo, z: z / n };
    }
  }
  // what holds a level place where it was cut into the slope or filled up on it, for the drawing: { mauer: [[x, y] …] lines, strich: [[from, to] …] the strokes of a bank }
  const LIEGT = /^(terrasse|platz|kueche|spiel|hof)$/;
  function kanten(L, f, ter) {
    const H = L.relief,
      R = L.R;
    if (!H || !f.P || f.bestand || !(f.eben || LIEGT.test(f.art))) return null;
    const P = GBFORM.kurve(f.P, true, 0.4),
      Z = P.map(p => {
        const k = R.zelle(...R.lok(p[0], p[1]));
        return k < 0 ? null : H.z[k];
      }),
      da = Z.filter(z => z !== null);
    if (!da.length || Math.max(...da) - Math.min(...da) < 0.45) return null;
    // (the terrace lies as high as the ground at the house, everything else as high as its middle)
    const tief = f === ter && L.haus ? P.map((p, i) => ({ d: GBFORM.abstand(L.haus.foot, p[0], p[1]), z: Z[i] })).filter(q => q.z !== null).sort((a, b) => b.d - a.d)[0].z : da.reduce((a, b) => a + b, 0) / da.length, // prettier-ignore
      vz = GBFORM.abstand(P, P[0][0] + 0.05 * (P[1][1] - P[0][1]), P[0][1] - 0.05 * (P[1][0] - P[0][0])) < 0 ? 1 : -1,
      mauer = [],
      strich = [];
    let lauf = null,
      weg = 0;
    for (let i = 0; i <= P.length; i++) {
      const [a, b] = [P[i % P.length], P[(i + 1) % P.length]],
        d = Z[i % P.length] === null ? 0 : Z[i % P.length] - tief;
      if (f.eben === 'boeschung') {
        weg += Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (Math.abs(d) < 0.15 || weg < 0.55) continue;
        weg = 0;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
          n = [((b[1] - a[1]) / l) * vz, (-(b[0] - a[0]) / l) * vz],
          t = clamp(Math.abs(d) / 0.42, 0.35, 1.9) * (strich.length % 2 ? 0.55 : 1);
        strich.push([[a[0], a[1]], [a[0] + n[0] * t, a[1] + n[1] * t]]); // prettier-ignore
      } else if (Math.abs(d) > 0.22) (lauf ||= (mauer.push([]), mauer[mauer.length - 1])).push([a[0], a[1]]);
      else lauf = null;
    }
    return { mauer: mauer.filter(q => q.length > 1), strich };
  }
  return { hub, mag, treppe, engt, kanten, steil, fall, halt, stufe, stufen, RASEN, WAND };
})();
