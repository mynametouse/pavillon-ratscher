// ===================== planer: what lies on ground that jumps (FORMENBELAG) =====================
// The cover of a way, a place, a terrace is a net of cells a foot wide, and every corner of it lies on the ground under it (gbau/gb_3d.js drape). Over the edge of a step such a
// cell would hang like a cloth: too high on one side, under the lawn on the other. Here the net is cut along the ground's jumps (FORMENREIN kanten), and each piece takes the
// height of its own side. Where a stair is cut into a place the place's cover is taken away.
//   FORMENBELAG.schneide(xy, ix, K) → null: nothing to cut; else { ix, neu }        (pure)
//     xy: [x, y, x, y …] the corners in metres of the plot, ix: three for each triangle
//     K:  [{ an(x, y): metres from the edge, one side positive } | { weg: a convex outline, nothing stays in it }]
//     neu: the corners that come after the old ones: [a, b, c, u, v, w, x, y]: between the old corners a, b, c with these shares; its height is that of the ground at x, y
//   FORMENBELAG.lege(L, e, toSite, K, nr)   one net of a thing that stands (LIVE of gb_3d.js, one of its L.own) before it is laid on the ground: cut anew where the works (FORMEN.K, its
//                                           number FORMEN.nr) or its own place are another way now
//   FORMENBELAG.ort(e, i)                   where corner i asks for the ground: [x, y] in metres of the plot, or null (at its own place)
export const FORMENBELAG = (() => {
  const { hypot, max, min, abs } = Math,
    INNEN = 0.006, // so far inside its own piece a corner asks for the height
    RAND = 0.18; // so far beside a way a place's cover ends where its stair is cut in: the wall there stands from 0.1 on
  // the sides of a convex outline: metres inside each of them
  function seiten(P) {
    const m =
      P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) < 0 ? -1 : 1;
    return P.map((a, i) => {
      const b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        n = [(-(b[1] - a[1]) / l) * m, ((b[0] - a[0]) / l) * m];
      return (x, y) => (x - a[0]) * n[0] + (y - a[1]) * n[1];
    });
  }
  function schneide(xy, ix, K) {
    const M = K.map(k => (k.weg ? { S: seiten(k.weg) } : { an: k.an })),
      neu = [],
      aus = [],
      n0 = xy.length / 2;
    let T0 = null; // the triangle that is being cut
    const punkt = ([x, y, u, v, w], cx, cy) => {
        const d = hypot(cx - x, cy - y),
          t = d > 1e-9 ? min(0.5, INNEN / d) : 0;
        neu.push([...T0, u, v, w, x + (cx - x) * t, y + (cy - y) * t]);
        return n0 + neu.length - 1;
      },
      stueck = T => {
        const d = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]);
        if (abs(d) < 1e-9) return;
        const cx = (T[0][0] + T[1][0] + T[2][0]) / 3,
          cy = (T[0][1] + T[1][1] + T[2][1]) / 3;
        for (const p of T) aus.push(punkt(p, cx, cy));
      },
      // along one line: [pieces on its positive side, pieces on the other]
      teile = (T, an) => {
        const f = T.map(p => an(p[0], p[1])),
          i = [0, 1, 2].find(a => f[a] > 0 !== f[(a + 1) % 3] > 0 && f[a] > 0 !== f[(a + 2) % 3] > 0);
        if (i === undefined) return f[0] > 0 ? [[T], []] : [[], [T]];
        const [a, b, c] = [T[i], T[(i + 1) % 3], T[(i + 2) % 3]],
          [u, v, w] = [f[i], f[(i + 1) % 3], f[(i + 2) % 3]],
          auf = (p, q, t) => p.map((z, k) => z + (q[k] - z) * t),
          ab = auf(a, b, u / (u - v)),
          ac = auf(a, c, u / (u - w)),
          eins = [[a, ab, ac]],
          zwei = [
            [ab, b, c],
            [ab, c, ac],
          ];
        return u > 0 ? [eins, zwei] : [zwei, eins];
      };
    let anders = false;
    for (let t = 0; t < ix.length; t += 3) {
      const I = [ix[t], ix[t + 1], ix[t + 2]],
        P = I.map(k => [xy[k * 2], xy[k * 2 + 1]]),
        cx = (P[0][0] + P[1][0] + P[2][0]) / 3,
        cy = (P[0][1] + P[1][1] + P[2][1]) / 3,
        r = max(...P.map(p => hypot(p[0] - cx, p[1] - cy)));
      let L = [P.map((p, i) => [p[0], p[1], +(i === 0), +(i === 1), +(i === 2)])],
        geschnitten = false;
      for (const m of M) {
        if (m.an) {
          if (abs(m.an(cx, cy)) > r * 1.5) continue;
          const N = L.flatMap(T => teile(T, m.an).flat());
          if (N.length > L.length) geschnitten = true;
          L = N;
        } else {
          if (m.S.some(s => s(cx, cy) < -r)) continue;
          // what lies outside of one of its sides stays, what is inside of all goes
          const bleibt = [];
          let innen = L;
          for (const s of m.S) {
            const Q = innen.map(T => teile(T, s));
            bleibt.push(...Q.flatMap(q => q[1]));
            innen = Q.flatMap(q => q[0]);
          }
          if (!innen.length) continue; // (it only touches it)
          geschnitten = true;
          L = bleibt;
        }
        if (!L.length) break;
      }
      if (!geschnitten) {
        aus.push(...I);
        continue;
      }
      anders = true;
      T0 = I;
      L.forEach(stueck);
    }
    return anders ? { ix: aus, neu } : null;
  }

  // ---------------- in the garden ----------------
  // what lies there: covers, slabs, boards, earth. Blades and loose stones stand each at its own place, plants too
  const LIEGT = /^weg_(?!rand|feld|lose)/;
  // the stairs that are cut into a place, as convex pieces along the way; its cover ends under the low wall beside the steps
  function kerben(W) {
    const aus = [];
    for (const { a, b } of W.schnitt || []) {
      const n = max(1, Math.ceil((b - a) / 0.3 - 1e-9)),
        h = W.b / 2 + RAND,
        Q = [];
      for (let i = 0; i <= n; i++) {
        let s = a + ((b - a) * i) / n,
          k = 1;
        for (; k < W.L.length - 1; k++) {
          const l = hypot(W.L[k][0] - W.L[k - 1][0], W.L[k][1] - W.L[k - 1][1]);
          if (s <= l) break;
          s -= l;
        }
        const [p, q] = [W.L[k - 1], W.L[k]],
          l = hypot(q[0] - p[0], q[1] - p[1]) || 1,
          u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
        Q.push({ x: p[0] + u[0] * s, y: p[1] + u[1] * s, u });
      }
      for (let i = 1; i <= n; i++) {
        const seite = (q, w) => [q.x - q.u[1] * w, q.y + q.u[0] * w];
        aus.push({ weg: [seite(Q[i - 1], -h), seite(Q[i], -h), seite(Q[i], h), seite(Q[i - 1], h)] });
      }
    }
    return aus;
  }
  // the lines a net in this box is cut along
  function linien(K, box, platz) {
    const nah = k => k[0] < box[1] && k[1] > box[0] && k[2] < box[3] && k[3] > box[2],
      aus = [];
    for (const W of (K && K.werke) || []) {
      if (W.art !== 'stufen' || !nah(W.kasten)) continue;
      for (const k of W.kanten || []) aus.push({ an: (x, y) => k.R.an(x, y) + (k.s || 0) });
      if (platz) aus.push(...kerben(W));
    }
    return aus;
  }
  function neu(e, L, g) {
    g.userData = e.g.userData;
    g.computeBoundingSphere();
    for (const m of L.group.children) if (m.geometry === e.g) m.geometry = g;
    e.g.dispose(); // (what the graphics card held of it: the whole net can be shown again)
    e.g = g;
    e.farbe = null; // (gbau/gb_weg3d.js lege remembers the colours of each corner)
  }
  function lege(L, e, toSite, K, nr) {
    if (!LIEGT.test(e.m) || (!e.ganz && !(K && K.werke.length))) return;
    const o = toSite(L.r, 0, 0),
      u = toSite(L.r, 1, 0),
      key = [nr, ...o, ...u].map(v => Math.round(v * 1e4)).join();
    if (e.ganz && e.ganz.key === key) return;
    const G = e.ganz || { g: e.g, base: e.base, farbe: e.g.attributes.color && e.g.attributes.color.array.slice() },
      n = G.base.length / 3,
      xy = new Float64Array(n * 2);
    G.key = key;
    let box = [1e9, -1e9, 1e9, -1e9];
    for (let i = 0; i < n; i++) {
      const [x, y] = toSite(L.r, G.base[i * 3], -G.base[i * 3 + 2]);
      xy[i * 2] = x;
      xy[i * 2 + 1] = y;
      box = [min(box[0], x), max(box[1], x), min(box[2], y), max(box[3], y)];
    }
    const M = linien(K, box, L.it.typ !== 'weg-frei'),
      ix = G.g.index ? G.g.index.array : Uint32Array.from({ length: n }, (_, i) => i),
      N = M.length ? schneide(xy, ix, M) : null;
    if (!N && !e.ganz) return;
    e.ganz = G;
    if (!N) {
      if (e.g !== G.g) {
        if (G.farbe) G.g.attributes.color.array.set(G.farbe);
        neu(e, L, G.g);
        Object.assign(e, { base: G.base, wo: null });
      }
      return;
    }
    // every corner that is new takes what the three old ones round it have, each with its share
    const A = G.g.attributes,
      g = new G.g.constructor();
    for (const k in A) {
      const w = A[k].itemSize,
        alt = k === 'position' ? G.base : k === 'color' ? G.farbe : A[k].array,
        a = new Float32Array((n + N.neu.length) * w);
      a.set(alt.subarray(0, n * w));
      N.neu.forEach(([p, q, r, x, y, z], i) => {
        for (let c = 0; c < w; c++) a[(n + i) * w + c] = alt[p * w + c] * x + alt[q * w + c] * y + alt[r * w + c] * z;
      });
      g.setAttribute(k, new A[k].constructor(a, w));
    }
    g.setIndex(new A.position.constructor(new Uint32Array(N.ix), 1));
    e.wo = N.neu;
    e.base = g.attributes.position.array.slice();
    neu(e, L, g);
  }
  function ort(e, i) {
    const q = e.wo && e.wo[i - e.ganz.base.length / 3];
    return q ? [q[6], q[7]] : null;
  }

  return { schneide, lege, ort };
})();
if (typeof window !== 'undefined') window.FORMENBELAG = FORMENBELAG;
