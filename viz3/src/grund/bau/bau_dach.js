// ===================== bau3d: roofs (BAUDACH, pure) =====================
// A roof is a handful of flat faces. They come from the official 3D buildings (LoD2: `flaechen`) or are built from the outline and the form of the roof; everything after
// that – edges, overhang, the walls' upper edge, tiles, gutters – knows only faces.
//   BAUDACH.neu(haus { grundriss (counter-clockwise), dach, traufe, first, az, flaechen, angebaut: [sides that touch a neighbour's house] }, look) → D
//     D.flaechen  [{ P: [[x, y, z above the house's zero] …] counter-clockwise from above, over the outline; e: [a, b, c] → z = a·x + b·y + c; K: the edge of each side }]
//     D.mit       the same with the overhang (P, K)          D.dicke  how much the underside lies below (straight down)
//     D.kanten    [{ a, b, art, f, g, seite, unten }]  art: traufe | ortgang | hochkante | rand (flat) on the outside, first | grat | kehle | knick | glatt between two faces,
//                 stufe (this face ends above another: unten = the other's height at a and b) | anschluss (this face ends at a higher one's wall)
//     D.kante(a, b) → the same for a wall from a to b inside the outline (round a courtyard), the house on its left
//     D.oben(i) → [[t, z] …]   the upper edge of the wall over the i-th side of the outline: t metres from its beginning, z above the house's zero; twice the same t: a step
//     D.hoehe(x, y) → height of the roof's skin over a point (NaN: none)     D.traufe, D.first, D.flach
//     D.male(N, { z0, fein, boden(x, y) })  puts the roof into a bag (bau_dach_haut.js)
// The form: a rectilinear outline is covered with overlapping wings (the largest carries the ridge), each a lowest of planes that rise from its eaves; the roof is the highest of
// the wings. So valleys, hips and the ends of ridges come by themselves. Everything is cut exactly (convex pieces by half planes), nothing is sampled.
import { BAUNETZ } from './bau_netz.js';
import { BAUHAUT } from './bau_dach_haut.js';
export const BAUDACH = (() => {
  const { abs, min, max, hypot, sin, cos, tan, atan2, sqrt, PI, round } = Math,
    D2R = PI / 180;
  const flaeche = P => {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    return s / 2;
  };
  // a line as a distance [A, B, C]: A·x + B·y + C metres to the left of a → b (inside, for an outline that runs counter-clockwise)
  const linie = (a, b) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
        A = -(b[1] - a[1]) / l,
        B = (b[0] - a[0]) / l;
      return [A, B, -(A * a[0] + B * a[1])];
    },
    um = h => [-h[0], -h[1], -h[2]],
    diff = (g, h, k = 0) => [g[0] - h[0], g[1] - h[1], g[2] - h[2] + k],
    wert = (h, p) => h[0] * p[0] + h[1] * p[1] + h[2],
    ebene = (t, m, h, weg = 0) => [m * h[0], m * h[1], m * (h[2] - weg) + t]; // rises m per metre from the line `weg` metres inside h
  // a convex piece, the part where h >= 0
  function schnitt(P, h) {
    const Q = [];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        x = wert(h, a),
        y = wert(h, b);
      if (x >= -1e-9) Q.push(a);
      if ((x > 1e-9 && y < -1e-9) || (x < -1e-9 && y > 1e-9)) {
        const t = x / (x - y);
        Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    return Q.length >= 3 && flaeche(Q) > 1e-5 ? Q : [];
  }
  const schnitte = (P, H) => H.reduce((Q, h) => (Q.length ? schnitt(Q, h) : Q), P);
  // a convex piece without the region where all of H are >= 0 → convex pieces
  function ohne(P, H) {
    if (!schnitte(P, H).length) return [P];
    const aus = [];
    let rest = P;
    for (const h of H) {
      const a = schnitt(rest, um(h));
      if (a.length) aus.push(a);
      rest = schnitt(rest, h);
      if (!rest.length) break;
    }
    return aus;
  }
  // an outline in convex pieces: ears, put together again as long as they stay convex
  function konvex(P) {
    const T = BAUNETZ.ohren(
      P.map(p => [p[0], p[1], 0]),
      [0, 0, 1]
    ).map(t => [...t]);
    const ok = Q =>
      Q.every((_, i) => {
        const a = P[Q[i]],
          b = P[Q[(i + 1) % Q.length]],
          c = P[Q[(i + 2) % Q.length]];
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) >= -1e-9;
      });
    for (let neu = true; neu;) {
      neu = false;
      for (let i = 0; i < T.length && !neu; i++)
        for (let j = i + 1; j < T.length && !neu; j++)
          for (let k = 0; k < T[i].length && !neu; k++) {
            const a = T[i][k],
              b = T[i][(k + 1) % T[i].length],
              q = T[j].indexOf(b);
            if (q < 0 || T[j][(q + 1) % T[j].length] !== a) continue;
            const A = [...T[i].slice(k + 1), ...T[i].slice(0, k + 1)], // b … a
              B = [...T[j].slice(q + 1), ...T[j].slice(0, q + 1)], // a … b
              Q = [...A, ...B.slice(1, -1)];
            if (!ok(Q)) continue;
            T[i] = Q;
            T.splice(j, 1);
            neu = true;
          }
    }
    return T.map(t => t.map(i => P[i]));
  }

  // ---------------- heights and form that nobody told ----------------
  const NEBEN =
    /garage|carport|schuppen|gartenhaus|stall|neben|laube|h(ü|ue)tte|technik|^dach|(ü|ue)berdach|unterstand/;
  const PITCH = { sattel: 40, walm: 34, krueppelwalm: 45, pult: 9, zelt: 28, mansard: 48, rund: 32 };
  function angaben(d, L, halb) {
    const art = String(d.funktion || (L && L.art) || ''),
      A = abs(flaeche(d.grundriss)),
      neben = NEBEN.test(art) || (!art && A < 30);
    let form = d.dach || 'unbekannt';
    if (form === 'unbekannt')
      form =
        d.first !== undefined && d.traufe !== undefined
          ? d.first - d.traufe < 0.5
            ? 'flach'
            : d.first - d.traufe < 0.32 * halb
              ? 'pult'
              : 'sattel'
          : A > 420 || (neben && /garage|carport|dach|technik/.test(art))
            ? 'flach'
            : neben && A < 22
              ? 'pult'
              : 'sattel';
    const steil = tan((neben && form === 'sattel' ? 26 : PITCH[form] || 40) * D2R) * (form === 'pult' ? 2 : 1);
    let t = d.traufe,
      f = d.first;
    if (t === undefined && f === undefined) t = neben ? 2.3 : A > 420 ? 6 : A > 150 ? 5.8 : 4.2;
    if (form === 'flach') return { form, t: f ?? t, f: f ?? t };
    const h = min(steil * halb, 7);
    if (t === undefined) t = max(f - h, min(2.1, f * 0.7));
    if (f === undefined || f < t + 0.05) f = t + h;
    return { form, t, f };
  }

  // ---------------- faces from outline and form ----------------
  // the planes of a wing: two eaves E, two ends S (null: open), half its width h, half its length l, the rise r of the main wing whose half width was h0
  function ebenen(form, { t, r, h0 }, { E, S, h, l }) {
    const R = h >= h0 ? r : (r * h) / h0, // a narrower wing of the same pitch has a lower ridge, a wider one is flatter
      m = R / h,
      aus = [];
    if (form === 'mansard') {
      const k = 0.62 * r,
        a = min(k / tan(70 * D2R), 0.32 * min(h, h0)),
        m2 = (r - k) / (max(h, h0) - a);
      for (const e of E) aus.push(ebene(t, k / a, e), ebene(t + k, m2, e, a));
      return aus;
    }
    if (form === 'rund') {
      const n = 4;
      for (const e of E)
        for (let i = 0; i < n; i++) {
          const w = [i, i + 1].map(q => (q * PI) / 2 / n),
            x = w.map(q => h * (1 - cos(q))),
            z = w.map(q => R * sin(q));
          aus.push(ebene(t + z[0], (z[1] - z[0]) / (x[1] - x[0]), e, x[0]));
        }
      return aus;
    }
    for (const e of E) aus.push(ebene(t, m, e));
    for (const s of S) {
      if (!s) continue;
      if (form === 'walm') aus.push(ebene(t, max(m, R / l), s));
      if (form === 'zelt') aus.push(ebene(t, R / l, s));
      if (form === 'krueppelwalm') aus.push(ebene(t + 0.55 * R, max(m, 1, (0.45 * R) / (0.55 * l)), s));
    }
    return aus;
  }
  const RIESIG = [[-1e4, -1e4], [1e4, -1e4], [1e4, 1e4], [-1e4, 1e4]]; // prettier-ignore

  // which way the sides run, modulo 90°
  function richtung(P) {
    let c = 0,
      s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]),
        w = 4 * atan2(b[1] - a[1], b[0] - a[0]);
      c += l * cos(w);
      s += l * sin(w);
    }
    return atan2(s, c) / 4;
  }
  // the lines on which the sides of a rectilinear outline lie, and its cells between them; null: not rectilinear
  function raster(P, w) {
    const c = cos(w),
      s = sin(w),
      Q = P.map(p => [p[0] * c + p[1] * s, -p[0] * s + p[1] * c]),
      n = Q.length,
      X = [[], []]; // lines across u, lines across v: { v: where, h: distance, positive towards higher values, l }
    const dazu = (k, v, h, l) => {
      const da = X[k].find(q => abs(q.v - v) < 0.06);
      if (!da) X[k].push({ v, h, l });
      else if (l > da.l) Object.assign(da, { v, h, l });
    };
    const quer = (k, v) => (k ? [-s, c, -v] : [c, s, -v]); // a line square to the axis k at v
    let vorher = -1;
    for (let i = 0; i <= n; i++) {
      const a = Q[i % n],
        b = Q[(i + 1) % n],
        du = abs(b[0] - a[0]),
        dv = abs(b[1] - a[1]),
        l = hypot(du, dv);
      if (min(du, dv) > max(0.1, 0.09 * l)) return null;
      const k = du >= dv ? 1 : 0; // a side along u is a line across v
      if (k === vorher) dazu(1 - k, a[1 - k], quer(1 - k, a[1 - k]), 0); // two sides in a row the same way: a small step between them
      vorher = k;
      if (i === n) break;
      let h = linie(P[i], P[(i + 1) % n]);
      if ((k ? -h[0] * s + h[1] * c : h[0] * c + h[1] * s) < 0) h = um(h);
      dazu(k, (a[k] + b[k]) / 2, h, l);
    }
    for (const x of X) x.sort((a, b) => a.v - b.v);
    if (X[0].length < 2 || X[1].length < 2 || X[0].length * X[1].length > 260) return null;
    const drin = (x, y) => innen(Q, x, y),
      Z = [];
    for (let i = 0; i + 1 < X[0].length; i++) {
      Z.push([]);
      for (let j = 0; j + 1 < X[1].length; j++)
        Z[i].push(drin((X[0][i].v + X[0][i + 1].v) / 2, (X[1][j].v + X[1][j + 1].v) / 2));
    }
    return { U: X[0], V: X[1], Z };
  }
  function innen(P, x, y) {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  }
  // the largest rectangles of whole cells
  function rechtecke({ U, V, Z }) {
    const nu = U.length - 1,
      nv = V.length - 1,
      aus = [],
      voll = (a, b, c, d) => {
        if (a < 0 || c < 0 || b > nu || d > nv) return false;
        for (let i = a; i < b; i++) for (let j = c; j < d; j++) if (!Z[i][j]) return false;
        return true;
      };
    for (let a = 0; a < nu; a++)
      for (let c = 0; c < nv; c++)
        for (let b = a + 1; b <= nu && voll(a, b, c, c + 1); b++)
          for (let d = c + 1; d <= nv && voll(a, b, c, d); d++)
            if (!voll(a - 1, b, c, d) && !voll(a, b + 1, c, d) && !voll(a, b, c - 1, d) && !voll(a, b, c, d + 1))
              aus.push([a, b, c, d]);
    return aus;
  }

  function ausForm(d, L) {
    const P = d.grundriss,
      w0 = richtung(P),
      gewollt = Number.isFinite(d.az) ? (90 - d.az) * D2R : null;
    let w = w0;
    if (gewollt !== null) w = w0 + round((gewollt - w0) / (PI / 2)) * (PI / 2);
    let G = raster(P, w),
      Q = G && rechtecke(G);
    const mass = r => [G.U[r[1]].v - G.U[r[0]].v, G.V[r[3]].v - G.V[r[2]].v],
      groesste = () => Q.reduce((a, b) => (mass(a)[0] * mass(a)[1] >= mass(b)[0] * mass(b)[1] ? a : b));
    if (G && Q.length && gewollt === null) {
      const m = mass(groesste());
      if (m[1] > m[0] * 1.02) {
        w += PI / 2;
        G = raster(P, w);
        Q = G && rechtecke(G);
      }
    }
    const teile = []; // the wings: { H: half planes of its region, E: planes }
    let A;
    if (G && Q.length && !['flach', 'pult'].includes(d.dach)) {
      const haupt = groesste(),
        [lang, breit] = mass(haupt);
      A = angaben(d, L, breit / 2);
      if (!['flach', 'pult'].includes(A.form)) {
        const M = { t: A.t, r: A.f - A.t, h0: breit / 2 },
          offen = new Set(),
          decke = r => {
            for (let i = r[0]; i < r[1]; i++) for (let j = r[2]; j < r[3]; j++) offen.delete(i * 1000 + j);
          },
          rest = r => {
            let s = 0;
            for (let i = r[0]; i < r[1]; i++)
              for (let j = r[2]; j < r[3]; j++)
                if (offen.has(i * 1000 + j)) s += (G.U[i + 1].v - G.U[i].v) * (G.V[j + 1].v - G.V[j].v);
            return s;
          };
        G.Z.forEach((z, i) => z.forEach((q, j) => q && offen.add(i * 1000 + j)));
        // a wing over a rectangle; quer: its ridge runs across the main one; ab: which end is open, H: further limits
        const fluegel = (r, quer, zu, H = []) => {
          const u = [G.U[r[0]].h, um(G.U[r[1]].h)],
            v = [G.V[r[2]].h, um(G.V[r[3]].h)],
            m = mass(r),
            E = quer ? u : v,
            S = quer ? v : u;
          const e = ebenen(A.form === 'zelt' && teile.length ? 'walm' : A.form, M, {
            E,
            S: [zu[0] ? S[0] : null, zu[1] ? S[1] : null],
            h: (quer ? m[0] : m[1]) / 2,
            l: (quer ? m[1] : m[0]) / 2,
          });
          teile.push({ r, quer, H: [...u, ...v, ...H], E: e });
        };
        fluegel(haupt, false, [true, true]);
        decke(haupt);
        for (let wache = 0; offen.size && wache < 40; wache++) {
          const r = Q.reduce((a, b) => (rest(b) > rest(a) + 1e-9 ? b : a));
          if (rest(r) < 1e-6) break;
          // the wing it grows out of: the one it overlaps most
          const ueber = q => max(0, G.U[min(q[1], r[1])].v - G.U[max(q[0], r[0])].v) * max(0, G.V[min(q[3], r[3])].v - G.V[max(q[2], r[2])].v), // prettier-ignore
            E = teile.reduce((a, b) => (ueber(b.r) > ueber(a.r) ? b : a)),
            p = E.r,
            aus = [r[0] < p[0], r[1] > p[1], r[2] < p[2], r[3] > p[3]],
            tief = [G.U[p[0]].v - G.U[r[0]].v, G.U[r[1]].v - G.U[p[1]].v, G.V[p[2]].v - G.V[r[2]].v, G.V[r[3]].v - G.V[p[3]].v]; // prettier-ignore
          const seiten = aus.filter(Boolean).length,
            k = aus.indexOf(true),
            steigung = max(...E.E.map(e => hypot(e[0], e[1])));
          if (seiten === 1 && ueber(p) > 0 && tief[k] < min(1.3, 0.95 / max(0.3, steigung))) {
            // a bay: the roof it stands under runs on over it
            const grenze = [um(G.U[p[0]].h), G.U[p[1]].h, um(G.V[p[2]].h), G.V[p[3]].h][k];
            teile.push({
              r,
              quer: E.quer,
              H: [G.U[r[0]].h, um(G.U[r[1]].h), G.V[r[2]].h, um(G.V[r[3]].h), grenze],
              E: E.E,
              erker: true,
            });
          } else if (seiten === 1 && ueber(p) > 0) {
            // it sticks out at one side: its roof runs in under the other one's as far as its middle
            const mitte = k < 2 ? diff(um(G.U[p[1]].h), G.U[p[0]].h) : diff(um(G.V[p[3]].h), G.V[p[2]].h), // > 0 in the lower half
              H = [k % 2 ? um(mitte) : mitte],
              quer = k >= 2; // its ridge runs the way it sticks out
            fluegel(r, quer, [k % 2 === 1 ? false : true, k % 2 === 1 ? true : false], H);
          } else fluegel(r, mass(r)[1] > mass(r)[0], [true, true]);
          decke(r);
        }
      }
    }
    if (!teile.length) {
      // any other outline, or one plane over the whole: planes from the sides that run along the ridge
      const c = cos(w),
        s = sin(w),
        K = [Infinity, -Infinity, Infinity, -Infinity];
      for (const p of P) {
        const u = p[0] * c + p[1] * s,
          v = -p[0] * s + p[1] * c;
        K[0] = min(K[0], u);
        K[1] = max(K[1], u);
        K[2] = min(K[2], v);
        K[3] = max(K[3], v);
      }
      const h = (K[3] - K[2]) / 2,
        l = (K[1] - K[0]) / 2;
      A = A || angaben(d, L, h);
      const { t, f } = A,
        r = f - t,
        form = A.form,
        lin = { u: [[c, s, -K[0]], [-c, -s, K[1]]], v: [[-s, c, -K[2]], [s, -c, K[3]]] }, // prettier-ignore
        teil = konvex(P);
      let E;
      if (form === 'flach') E = [[0, 0, f]];
      else if (form === 'pult') E = [ebene(t, r / (2 * h), lin.v[0])];
      else if (teil.length === 1 && ['walm', 'zelt', 'sattel', 'krueppelwalm'].includes(form)) {
        // convex: every side its own plane – all of them for a hipped roof, only those along the ridge for a gable
        const m = [(K[0] + K[1]) / 2, (K[2] + K[3]) / 2],
          M = [m[0] * c - m[1] * s, m[0] * s + m[1] * c];
        let N = [];
        for (let i = 0; i < P.length; i++) {
          const a = P[i],
            b = P[(i + 1) % P.length],
            q = linie(a, b),
            laengs = abs(((b[0] - a[0]) * c + (b[1] - a[1]) * s) / hypot(b[0] - a[0], b[1] - a[1]));
          if (form === 'sattel' || form === 'krueppelwalm' ? laengs < 0.8 : false) continue;
          N.push([r / max(0.5, form === 'zelt' ? wert(q, M) : min(wert(q, M), h)), q]);
        }
        if (N.length < 2) N = lin.v.map(q => [r / h, q]);
        // eaves that are not parallel: a ridge that climbs – its highest point is the height that was told
        E = N.map(([m, q]) => ebene(t, m, q));
        const spitze = max(...E.flatMap((e, i) => schnitte(P, E.flatMap((q, j) => (j === i ? [] : [diff(q, e)]))).map(p => wert(e, p)))); // prettier-ignore
        if (spitze > t + 0.05) E = N.map(([m, q]) => ebene(t, (m * r) / (spitze - t), q));
      } else E = ebenen(form, { t, r, h0: h }, { E: lin.v, S: lin.u, h, l });
      for (const q of teil) teile.push({ H: q.map((a, i) => linie(a, q[(i + 1) % q.length])), E, P: q });
    }
    // the faces: each plane where it is the lowest of its wing and its wing the highest of all
    const F = [],
      eps = 1e-6;
    teile.forEach((T, i) => {
      const gebiet = T.P || schnitte(RIESIG, T.H);
      if (!gebiet.length) return;
      T.E.forEach((e, k) => {
        let S = [schnitte(gebiet, T.E.flatMap((q, j) => (j === k ? [] : [diff(q, e, j < k ? -eps * 1e-2 : 0)])))]; // prettier-ignore
        teile.forEach((M, m) => {
          if (m === i || (T.P && M.P)) return;
          const H = [...M.H, ...M.E.map(q => diff(q, e, m < i ? eps : -eps))];
          S = S.flatMap(Q => (Q.length ? ohne(Q, H) : []));
        });
        for (const Q of S) if (Q.length && flaeche(Q) > 1e-4) F.push({ P: Q, e });
      });
    });
    return { F, t: A.t, f: A.f, form: A.form, tol: 1e-4 };
  }

  // ---------------- faces as the state measured them ----------------
  function ausFlaechen(d) {
    const F = [];
    const dazu = Q => {
      let A = flaeche(Q);
      if (abs(A) < 0.04) return; // (upright: a wall)
      if (A < 0) Q = Q.slice().reverse();
      const n = BAUNETZ.normale(Q),
        m = [0, 1, 2].map(i => Q.reduce((s, p) => s + p[i], 0) / Q.length);
      let e = [-n[0] / n[2], -n[1] / n[2], 0];
      if (hypot(e[0], e[1]) < 0.025) e = [0, 0, 0];
      e[2] = m[2] - e[0] * m[0] - e[1] * m[1];
      if (Q.length > 3 && Q.some(p => abs(wert(e, p) - p[2]) > 0.15)) {
        for (const [a, b, c] of BAUNETZ.ohren(Q, BAUNETZ.eins(n))) dazu([Q[a], Q[b], Q[c]]);
        return;
      }
      F.push({ P: Q.map(p => [p[0], p[1]]), e });
    };
    for (const Q0 of d.flaechen) {
      const Q = Q0.filter((p, i) => {
        const q = Q0[(i + 1) % Q0.length];
        return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.01;
      });
      if (Q.length >= 3) dazu(Q);
    }
    if (!F.length) return null;
    const A = abs(flaeche(d.grundriss)) - (d.loecher || []).reduce((s, l) => s + abs(flaeche(l)), 0),
      B = F.reduce((s, f) => s + flaeche(f.P), 0);
    if (B < 0.55 * A) return null; // (half a roof is worse than an invented one)
    const Z = F.flatMap(f => f.P.map(p => wert(f.e, p)));
    return { F, t: d.traufe ?? min(...Z), f: d.first ?? max(...Z), form: d.dach || 'unbekannt', tol: 0.06, echt: true };
  }

  // ---------------- edges ----------------
  // corners that nearly meet become one, corners in the middle of another face's side are put into it
  function verschweisse(F, tol) {
    const S = [];
    const ort = p => {
      let q = S.find(s => abs(s.x - p[0]) < tol && abs(s.y - p[1]) < tol && hypot(s.x - p[0], s.y - p[1]) < tol);
      if (!q) S.push((q = { x: p[0], y: p[1], n: 0, sx: 0, sy: 0 }));
      q.n++;
      q.sx += p[0];
      q.sy += p[1];
      return q;
    };
    for (const f of F) f.S = f.P.map(ort);
    for (const s of S) s.p = [s.sx / s.n, s.sy / s.n];
    for (const f of F) f.S = f.S.filter((s, i) => s !== f.S[(i + 1) % f.S.length]);
    for (const f of F) {
      const Q = [];
      f.S.forEach((a, i) => {
        const b = f.S[(i + 1) % f.S.length],
          dx = b.p[0] - a.p[0],
          dy = b.p[1] - a.p[1],
          l2 = dx * dx + dy * dy,
          Z = [];
        for (const s of S) {
          if (s === a || s === b) continue;
          const t = ((s.p[0] - a.p[0]) * dx + (s.p[1] - a.p[1]) * dy) / l2;
          if (t <= 0 || t >= 1) continue;
          if (abs((s.p[0] - a.p[0]) * dy - (s.p[1] - a.p[1]) * dx) / sqrt(l2) < tol) Z.push([t, s]);
        }
        Z.sort((x, y) => x[0] - y[0]);
        Q.push(a, ...Z.map(z => z[1]));
      });
      f.P = Q.filter((s, i) => s !== Q[(i + 1) % Q.length]).map(s => [s.p[0], s.p[1], wert(f.e, s.p)]);
      delete f.S;
    }
    return F.filter(f => f.P.length >= 3 && flaeche(f.P) > 1e-4);
  }
  function kanten(F, P, echt, angebaut) {
    const K = [],
      M = new Map(),
      name = (a, b) => `${a[0].toFixed(4)},${a[1].toFixed(4)}|${b[0].toFixed(4)},${b[1].toFixed(4)}`;
    F.forEach((f, i) => {
      f.K = [];
      f.P.forEach((a, j) => {
        const n = name(a, f.P[(j + 1) % f.P.length]);
        if (!M.has(n)) M.set(n, []);
        M.get(n).push([i, j]);
      });
    });
    const FAST = 0.05;
    F.forEach((f, i) =>
      f.P.forEach((a, j) => {
        if (f.K[j]) return;
        const b = f.P[(j + 1) % f.P.length],
          l = hypot(b[0] - a[0], b[1] - a[1]),
          t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          n = [-t[1], t[0]], // inwards
          k = { a, b, art: '', f: i, g: -1, seite: -1, l },
          flachK = abs(b[2] - a[2]) / l < 0.03;
        f.K[j] = k;
        const sf = f.e[0] * n[0] + f.e[1] * n[1]; // how it rises away from the edge
        // its partner: the same side the other way round – the one nearest in height
        let g = null;
        for (const [q, r] of M.get(name(b, a)) || []) {
          if (q === i || F[q].K[r]) continue;
          const dz = abs(F[q].P[r][2] - b[2]) + abs(F[q].P[(r + 1) % F[q].P.length][2] - a[2]);
          if (!g || dz < g.dz) g = { q, r, dz };
        }
        if (g) {
          const G = F[g.q],
            za = G.P[(g.r + 1) % G.P.length][2],
            zb = G.P[g.r][2];
          k.g = g.q;
          if (abs(za - a[2]) < FAST * (echt ? 3 : 1) && abs(zb - b[2]) < FAST * (echt ? 3 : 1)) {
            const sg = -(G.e[0] * n[0] + G.e[1] * n[1]);
            G.K[g.r] = k;
            if (abs(sf + sg) < (echt ? 0.03 : 1e-4) || max(f.m, G.m) < 0.1)
              k.art = 'glatt'; // (or two flat ones)
            else if (sf + sg < 0) k.art = flachK ? (sf < 0.02 && sg < 0.02 ? 'first' : 'knick') : 'grat';
            else k.art = flachK && !(sf > 0.02 && sg > 0.02) ? 'knick' : 'kehle';
          } else if (za + zb > a[2] + b[2]) k.art = 'anschluss';
          else {
            k.art = 'stufe';
            k.unten = [min(za, a[2]), min(zb, b[2])];
          }
          K.push(k);
          return;
        }
        // nobody at this side: another face below or above it, or the outside
        const m = [(a[0] + b[0]) / 2 - n[0] * 0.08, (a[1] + b[1]) / 2 - n[1] * 0.08],
          z = wert(f.e, m);
        let u = null;
        F.forEach((q, r) => {
          if (r !== i && innen(q.P, m[0], m[1]) && (!u || wert(q.e, m) > wert(u.e, m))) u = q;
        });
        if (u && abs(wert(u.e, m) - z) < 0.12) k.art = 'glatt';
        else if (u && wert(u.e, m) > z) k.art = 'anschluss';
        else if (u) {
          k.art = 'stufe';
          k.unten = [min(wert(u.e, a), a[2]), min(wert(u.e, b), b[2])];
        } else {
          const laengs = abs(f.e[0] * t[0] + f.e[1] * t[1]);
          k.art = hypot(f.e[0], f.e[1]) < 0.06 ? 'rand' : laengs > abs(sf) * 0.6 ? 'ortgang' : sf > 0 ? 'traufe' : 'hochkante'; // prettier-ignore
          let best = echt ? 0.5 : 0.2;
          P.forEach((p, s) => {
            const h = linie(p, P[(s + 1) % P.length]);
            const e = max(abs(wert(h, a)), abs(wert(h, b)));
            const L = hypot(P[(s + 1) % P.length][0] - p[0], P[(s + 1) % P.length][1] - p[1]),
              q = ((m[0] - p[0]) * h[1] - (m[1] - p[1]) * h[0]) / L;
            if (e < best && q > -0.02 && q < 1.02) {
              best = e;
              k.seite = s;
            }
          });
          k.zu = angebaut.includes(k.seite);
        }
        K.push(k);
      })
    );
    return K;
  }
  // the outer sides moved out in the plane of the face
  function weiter(f, u) {
    const n = f.P.length,
      P = [],
      K = [],
      setze = (x, y, k) => {
        P.push([x, y, f.e[0] * x + f.e[1] * y + f.e[2]]);
        K.push(k);
      };
    const T = f.P.map((a, i) => {
      const b = f.P[(i + 1) % n],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    });
    for (let i = 0; i < n; i++) {
      const j = (i + n - 1) % n,
        p = f.P[i],
        oj = [T[j][1], -T[j][0]],
        oi = [T[i][1], -T[i][0]],
        uj = u[j],
        ui = u[i];
      if (!uj && !ui) {
        setze(p[0], p[1], f.K[i]);
        continue;
      }
      const D = oj[0] * oi[1] - oj[1] * oi[0];
      let x, y;
      if (abs(D) > 0.05) {
        x = (uj * oi[1] - ui * oj[1]) / D;
        y = (ui * oj[0] - uj * oi[0]) / D;
      }
      if (x !== undefined && hypot(x, y) < 0.4 + 2.6 * max(uj, ui)) setze(p[0] + x, p[1] + y, f.K[i]);
      else if (abs(uj - ui) < 1e-6) setze(p[0] + oi[0] * ui, p[1] + oi[1] * ui, f.K[i]);
      else {
        setze(p[0] + oj[0] * uj, p[1] + oj[1] * uj, { art: 'stoss', f: f.i, g: -1, seite: -1 });
        setze(p[0] + oi[0] * ui, p[1] + oi[1] * ui, f.K[i]);
      }
    }
    return { P, K, e: f.e, i: f.i };
  }

  function neu(d, L) {
    const P = d.grundriss,
      G = (d.flaechen && d.flaechen.length && ausFlaechen(d)) || ausForm(d, L),
      F = verschweisse(G.F, G.tol),
      neben = NEBEN.test(String(d.funktion || (L && L.art) || '')) || abs(flaeche(P)) < 30;
    F.forEach((f, i) => {
      f.i = i;
      f.m = hypot(f.e[0], f.e[1]);
    });
    const K = kanten(F, P, !!G.echt, d.angebaut || []),
      gross = F.reduce((a, b) => (flaeche(b.P) > flaeche(a.P) ? b : a), F[0]),
      steil = F.filter(f => f.m >= 0.06),
      haupt = steil.length ? steil.reduce((a, b) => (flaeche(b.P) > flaeche(a.P) ? b : a)) : null,
      [uT, uO] = (L && L.ueberstand) || [0.5, 0.3],
      klein = neben ? 0.5 : 1,
      m0 = haupt ? haupt.m : 0,
      fall = min(uT * klein * m0, 0.55),
      flach = gross.m < 0.06,
      attika = flach && !neben ? 0.28 : 0;
    // how far a side stands out: eaves so that they all end at one height
    const weit = k => {
      if (k.zu || k.g >= 0) return 0;
      if (k.art === 'traufe') return min(1.4 * uT * klein, fall / max(0.03, F[k.f].m));
      if (k.art === 'ortgang' || k.art === 'hochkante') return uO * klein;
      if (k.art === 'rand') return F[k.f].m < 0.06 && !attika && neben ? 0.12 : 0;
      return 0;
    };
    const mit = F.map(f => weiter(f, f.K.map(weit))),
      dicke = steil.length ? min(0.34, (neben ? 0.07 : 0.16) * sqrt(1 + min(m0, 1.6) ** 2)) : neben ? 0.12 : 0.24;
    const hoehe = (x, y) => {
      let z = NaN;
      for (const f of F) if (innen(f.P, x, y) && !(wert(f.e, [x, y]) <= z)) z = wert(f.e, [x, y]);
      return z;
    };
    const traufe = G.t,
      first = G.f;
    // what the wall below a face reaches: into the thickness of the roof, or up over a flat roof as its parapet
    // (looked up a little inside: as far as the faces keep back from this wall)
    const wandoben = (f, z) => (f.m < 0.06 && attika ? z + attika : z - dicke + 0.02);
    function oben(i) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      return kante(a, b, K.reduce((q, k) => (k.seite === i ? max(q, 0.012 + max(wert(linie(a, b), k.a), wert(linie(a, b), k.b))) : q), G.echt ? 0.03 : 0.012)); // prettier-ignore
    }
    // … of any wall from a to b with the house on its left; e: how far inside it is looked up
    function kante(a, b, e = 0.03) {
      const l = hypot(b[0] - a[0], b[1] - a[1]),
        t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
        o = [a[0] - t[1] * e, a[1] + t[0] * e],
        T = [0, l],
        X = F.map(f => {
          const S = [];
          f.P.forEach((p, j) => {
            const q = f.P[(j + 1) % f.P.length],
              x = (p[0] - o[0]) * -t[1] + (p[1] - o[1]) * t[0],
              y = (q[0] - o[0]) * -t[1] + (q[1] - o[1]) * t[0];
            if (x > 0 === y > 0) return;
            const s = x / (x - y);
            S.push((p[0] + (q[0] - p[0]) * s - o[0]) * t[0] + (p[1] + (q[1] - p[1]) * s - o[1]) * t[1]);
          });
          S.sort((p, q) => p - q);
          for (const s of S) if (s > 0.02 + e && s < l - 0.02 - e) T.push(s);
          return S;
        });
      T.sort((p, q) => p - q);
      const O = [],
        z = (f, s) => wandoben(f, wert(f.e, [a[0] + t[0] * s, a[1] + t[1] * s]));
      let vor = null;
      for (let k = 0; k + 1 < T.length; k++) {
        const s0 = T[k],
          s1 = T[k + 1];
        if (s1 - s0 < 0.02 && !(k === 0 && T.length === 2)) continue;
        const m = (s0 + s1) / 2,
          x = o[0] + t[0] * m,
          y = o[1] + t[1] * m;
        let g = null;
        F.forEach((f, j) => {
          let n = 0;
          for (const s of X[j]) if (s < m) n++;
          if (n % 2 && (!g || wert(f.e, [x, y]) > wert(g.e, [x, y]))) g = f;
        });
        g = g || vor || F.reduce((p, q) => (abst(q.P, x, y) < abst(p.P, x, y) ? q : p));
        vor = g;
        O.push([s0, z(g, s0)], [s1, z(g, s1)]);
      }
      if (!O.length) return [[0, traufe - dicke], [l, traufe - dicke]]; // prettier-ignore
      O[0][0] = 0;
      O[O.length - 1][0] = l;
      // points twice and points in a straight line go
      const R = [];
      for (const q of O) {
        const v = R[R.length - 1];
        if (v && abs(v[0] - q[0]) < 0.021 && abs(v[1] - q[1]) < 0.03) continue;
        const w = R[R.length - 2];
        if (w && v && v[0] - w[0] > 1e-6 && q[0] - v[0] > 1e-6 && abs((v[1] - w[1]) / (v[0] - w[0]) - (q[1] - v[1]) / (q[0] - v[0])) < 1e-5) R.pop(); // prettier-ignore
        R.push([q[0], q[1]]);
      }
      R[R.length - 1][0] = l;
      if (R.length === 1) R.push([l, R[0][1]]);
      return R;
    }
    const D = { flaechen: F, mit, kanten: K, dicke, traufe, first, flach, attika, neben, form: G.form, echt: !!G.echt, hoehe, oben, kante, grundriss: P, ueberstand: weit, weiter, konvex, schnitte, innen, flaeche }; // prettier-ignore
    D.male = (N, o) => BAUHAUT.male(N, D, d, L, o);
    return D;
  }
  function abst(P, x, y) {
    let d = Infinity;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length],
        dx = b[0] - a[0],
        dy = b[1] - a[1],
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = min(d, hypot(a[0] + dx * t - x, a[1] + dy * t - y));
    }
    return d;
  }
  return { neu, STOFFE: BAUHAUT.STOFFE, innen, flaeche, linie, konvex, schnitte };
})();
