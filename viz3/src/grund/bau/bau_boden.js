// ===================== bau3d: ways, water, areas and the ground itself (BAUBODEN, pure) =====================
//   BAUBODEN.gelaende(paket, { hoehe, bett })   bag of the land: fine on the property, ever wider triangles to the horizon; the beds of brooks and ponds are cut out of it
//   BAUBODEN.netz(thing, H)   bag of a weg { linie | umriss, breite, belag }, wasser { linie | umriss, breite, art } or flaeche { umriss, art }
//     H = { hoehe(x, y), paket, fein, fern, gitter: the triangles it lies on (BAUGITTER.fremd; none: those of gelaende()), bett: false – somebody else draws the ground, without beds: water lies on it; 'fremd' – … with the beds of bau_bett.js: the water in
//     them, its stones and sedge }
//   BAUBODEN.hoehe(paket, hoehe) → (x, y) → height with the beds
// Everything lies on the triangles of the land (bau_boden_gitter.js), a few centimetres above, in an order of its own (LAGE). Loose things (gravel, soil, forest floor) carry in their
// colour: tone, metres inside the edge, – ; their edge frays in the shader (bau_boden_stoff.js).
import { BAUNETZ } from './bau_netz.js';
import { BAUGITTER } from './bau_boden_gitter.js';
import { BAUZUG } from './bau_boden_zug.js';
import { BODENSTOFFE } from './bau_boden_stoff.js';
import { BODENGRUEN } from './bau_boden_gruen.js';
import { GBFORM } from '../../gbau/gb_form.js';
export const BAUBODEN = (() => {
  const { min, max, abs, hypot, sin, cos, round, ceil, floor, PI } = Math,
    f = BAUNETZ.farbe,
    rnd = GBFORM.rnd,
    STOFFE = BODENSTOFFE;
  // how high above the land things lie (m): so that two that cross do not flicker
  const LAGE = { wiese: 0.012, rasen: 0.012, wald: 0.014, acker: 0.016, sand: 0.018, gras: 0.018, erde: 0.02, beet: 0.024, kies: 0.024, splitt: 0.024, mulch: 0.024, asphalt: 0.028, hof: 0.032, strasse: 0.042, pflaster: 0.032, platten: 0.034, bohlen: 0.06 }; // prettier-ignore

  // ---------------- laying something on the land ----------------
  // Q: a convex outline (counter-clockwise); o: { ab: height above the land, uv(x, y) (none: metres of the site), farbe: [r, g, b] | (x, y) → [r, g, b], hoch: a level instead of the land }
  function lege(N, G, stoff, Q, o) {
    if (!Q || Q.length < 3) return;
    const t = N.teil(stoff),
      fa = o.farbe || [1, 1, 1],
      jede = typeof fa === 'function';
    G.auf(Q, (P, z) => {
      const k = t.pos.length / 3;
      for (const p of P) {
        const n = G.normale(p[0], p[1]),
          w = o.uv ? o.uv(p[0], p[1]) : p,
          c = jede ? fa(p[0], p[1]) : fa;
        t.pos.push(p[0], p[1], z(p[0], p[1]) + (o.ab || 0));
        t.nor.push(n[0], n[1], n[2]);
        t.uv.push(w[0], w[1]);
        t.col.push(c[0], c[1], c[2]);
      }
      for (let i = 1; i < P.length - 1; i++) {
        const [a, b, c] = [P[0], P[i], P[i + 1]];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 1e-7) t.idx.push(k, k + i, k + i + 1);
      }
    });
  }
  const ccw = P => (BAUGITTER.flaeche(P) < 0 ? P.slice().reverse() : P);
  const dreiecke = P => {
    const T = GBFORM.dreiecke(P),
      R = [];
    for (let i = 0; i < T.length; i += 3) R.push([P[T[i]], P[T[i + 1]], P[T[i + 2]]]);
    return R;
  };
  // a cross-section [[d, dz] …] drawn along a line: d to the left, dz above the land there (o.hoch: a height for all of it instead)
  function zieh(N, G, stoff, Z, profil, o = {}) {
    const q = o.auf ?? null; // the height is taken at this distance from the line (none: under each point itself)
    for (let i = 0; i + 1 < Z.length; i++) {
      const E = [Z[i], Z[i + 1]].map(z => {
        const h = o.hoch ? o.hoch(z) : q === null ? null : G.hoch(...BAUZUG.an(z, q));
        return profil.map(([d, dz]) => {
          const p = BAUZUG.an(z, d);
          return [p[0], p[1], (h === null ? G.hoch(p[0], p[1]) : h) + dz];
        });
      });
      let w = 0;
      for (let j = 0; j + 1 < profil.length; j++) {
        const b = hypot(profil[j + 1][0] - profil[j][0], profil[j + 1][1] - profil[j][1]);
        N.viereck(stoff, E[0][j], E[1][j], E[1][j + 1], E[0][j + 1], {
          farbe: o.farben ? o.farben[j] : o.farbe,
          uv: [[Z[i].s, w], [Z[i + 1].s, w], [Z[i + 1].s, w + b], [Z[i].s, w + b]], // prettier-ignore
        });
        w += b;
      }
    }
  }

  // ---------------- loose: gravel, soil, sand, forest floor … ----------------
  // an outline with a fraying edge: a ring in which the distance from the edge grows, and the middle
  function lose(N, G, stoff, P0, o = {}) {
    const P = ccw(BAUZUG.rein(P0, true)),
      ton = o.ton ?? 1;
    let saum = o.saum || 0.4,
      I = null;
    for (; saum > 0.05 && !I; saum *= 0.6) {
      I = BAUZUG.einzug(P, saum);
      if (I) break;
    }
    if (!I) {
      for (const D of dreiecke(P)) lege(N, G, stoff, D, { ab: o.ab, farbe: [ton, 0.3, 0] });
      return;
    }
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        l = BAUZUG.weg(a, b) || 1;
      lege(N, G, stoff, [a, b, I[(i + 1) % n], I[i]], {
        ab: o.ab,
        farbe: (x, y) => [ton, max(0, ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l), 0],
      });
    }
    for (const D of dreiecke(I)) lege(N, G, stoff, D, { ab: o.ab, farbe: [ton, saum, 1] });
  }
  // the outline of a way in loose material: rounded ends
  function bandUmriss(L, b) {
    const Z = BAUZUG.zug(L),
      h = b / 2,
      r = Z.map(z => BAUZUG.an(z, -h)),
      l = Z.map(z => BAUZUG.an(z, h)).reverse();
    const kappe = (p, q) => {
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        R = [];
      for (let k = 1; k < 5; k++) {
        const w = (PI * k) / 5,
          c = cos(w),
          s = 0.55 * sin(w);
        R.push([m[0] + (p[0] - m[0]) * c - (p[1] - m[1]) * s, m[1] + (p[1] - m[1]) * c + (p[0] - m[0]) * s]);
      }
      return R;
    };
    return [...r, ...kappe(r[r.length - 1], l[0]), ...l, ...kappe(l[l.length - 1], r[0])];
  }

  // ---------------- where ways meet ----------------
  // The ways of official data and of OpenStreetMap end in the middle of the road they run into. So the lesser way ends at the edge of the greater one, and no kerb runs across a
  // way that crosses it.
  const WEGE = new WeakMap();
  const breit = d => d.breite || (belagVon(d) === 'asphalt' ? 5 : 1.2),
    belagVon = d => BELAG[d.belag] || ((d.breite || 1) >= 3 ? 'asphalt' : 'kies'),
    rang = d => breit(d) + (belagVon(d) === 'asphalt' ? 100 : 0);
  function andere(d, H) {
    const p = H.paket || {},
      stand = JSON.stringify((p.bestand || []).filter(q => q.typ === 'weg').map(q => [q.linie, q.breite, q.belag])), // (they can be changed, those around cannot)
      alt = WEGE.get(p);
    let A = alt && alt.stand === stand ? alt.A : null;
    if (!A) {
      const U = p.umgebung || {};
      A = [...(p.bestand || []).filter(q => q.typ === 'weg'), ...(U.wege || [])]
        .filter(q => q.linie)
        .map(q => {
          // prettier-ignore
          const b = breit(q),
          L = BAUZUG.rund(q.linie, max(2, 1.4 * b)),
          K = GBFORM.kasten(L);
          return { linie: q.linie, L, h: b / 2, r: rang(q), K: [K[0] - b, K[1] + b, K[2] - b, K[3] + b] };
        });
      if (p.umgebung || p.bestand) WEGE.set(p, { A, stand });
    }
    const K = GBFORM.kasten(d.linie);
    return A.filter(q => q.linie !== d.linie && q.K[0] < K[1] && q.K[1] > K[0] && q.K[2] < K[3] && q.K[3] > K[2]);
  }
  // how far a point lies inside the nearest of these ways (negative: outside all)
  const tiefe = (A, x, y) => {
    let t = -Infinity;
    for (const q of A) {
      if (x < q.K[0] || x > q.K[1] || y < q.K[2] || y > q.K[3]) continue;
      for (let i = 0; i + 1 < q.L.length; i++) t = max(t, q.h - GBFORM.fuss([x, y], q.L[i], q.L[i + 1]).d);
    }
    return t;
  };
  // the pieces of a row of stations along which ausserhalb(z) holds, their ends set exactly
  function stuecke(Z, innen) {
    const R = [];
    let S = [];
    const mitte = (a, b, u) => {
      const R = {};
      for (const k in a)
        R[k] = Array.isArray(a[k]) ? a[k].map((v, i) => v + (b[k][i] - v) * u) : a[k] + (b[k] - a[k]) * u;
      return R;
    };
    for (let i = 0; i < Z.length; i++) {
      const z = Z[i],
        ein = innen(z);
      if (i && innen(Z[i - 1]) !== ein) {
        let a = 0,
          b = 1;
        for (let k = 0; k < 9; k++) {
          const u = (a + b) / 2;
          if (innen(mitte(Z[i - 1], z, u)) === ein) b = u;
          else a = u;
        }
        const g = mitte(Z[i - 1], z, (a + b) / 2);
        if (ein) (S.push(g), R.push(S), (S = []));
        else S = [g];
      }
      if (!ein) S.push(z);
    }
    R.push(S);
    return R.filter(q => q.length > 1);
  }
  // a way without what lies inside greater ones: lines
  function gekuerzt(L, d, A) {
    const G = A.filter(q => q.r > rang(d) + 1e-6);
    if (!G.length) return [L];
    return stuecke(BAUZUG.zug(BAUZUG.dicht(L, 0.7)), z => tiefe(G, z.p[0], z.p[1]) > 0.35).map(S => BAUZUG.rein(S.map(z => z.p))).filter(q => q.length > 1 && BAUZUG.weg(q[0], q[q.length - 1]) > 0.3); // prettier-ignore
  }

  // ---------------- firm: asphalt, paving, slabs, boards ----------------
  // where the picture of an area lies: along its longest side, whole rows between that side and the opposite one
  function richtung(P) {
    let b = 0,
      t = [1, 0],
      o = P[0];
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        c = P[(i + 1) % P.length],
        l = BAUZUG.weg(a, c);
      if (l > b + 0.01) {
        b = l;
        t = [(c[0] - a[0]) / l, (c[1] - a[1]) / l];
        o = a;
      }
    }
    return (x, y) => [(x - o[0]) * t[0] + (y - o[1]) * t[1], (y - o[1]) * t[0] - (x - o[0]) * t[1]];
  }
  const GRAU = [1, 1, 1],
    BORD = f('#ece8df'),
    KANTE = f('#dbd6ca');
  // the rows of paving of a picture `reihe` metres high fit the width: factor on v
  const passend = (breite, reihe) => {
    const n = max(1, round(breite / reihe));
    return (n * reihe) / breite;
  };
  const REIHE = { pflaster: 0.1, platten: 0.55, bohlen: 0.1111 };

  function fest(N, G, L, b, belag, H, A, ton) {
    const uneben = G.schritt < 3,
      Z = BAUZUG.zug(L),
      h = b / 2,
      ab = belag === 'asphalt' && b >= 3 ? LAGE.strasse : LAGE[belag] || 0.04,
      n = Z.length - 1;
    const eng = H.fein && !H.fern,
      quer = belag === 'platten' || belag === 'bohlen', // rows and boards lie across the way
      q = REIHE[belag] ? passend(b, REIHE[belag]) : 0;
    for (let i = 0; i < n; i++) {
      const ort = BAUZUG.lage(Z, i);
      lege(N, G, belag, BAUZUG.stueck(Z, i, -h, h), {
        ab,
        // (a road tells its material where one stands on it: metres along, metres across, half its width)
        farbe: belag === 'asphalt' && b >= 3 ? (x, y) => [...ort(x, y), h] : ton || GRAU,
        // asphalt in metres of the site (no seam at a bend), everything laid by hand along the way
        uv: q
          ? (x, y) => {
              const [s, d] = ort(x, y);
              return quer ? [(d + h) * q, s] : [s, (d + h) * q];
            }
          : null,
      });
    }
    // kerbs of a road, edging stones of a paved way
    const D = BAUZUG.zug(BAUZUG.dicht(L, uneben || !H.fern ? 2 : 6)),
      bord = belag === 'asphalt' && b >= 3 ? [0.13, 0.1] : belag === 'pflaster' || belag === 'asphalt' ? [0.07, ab + 0.012] : null; // prettier-ignore
    if (bord && (eng || b >= 3)) {
      const [w, z] = bord,
        gross = b >= 3,
        farbe = gross ? BORD : KANTE;
      for (const sg of [1, -1])
        for (const S of A.length ? stuecke(D, q => tiefe(A, ...BAUZUG.an(q, sg * (h + w / 2))) > -0.03) : [D]) {
          const K = [[h - 0.004, 0], [h, z], [h + w, z], [h + w, -0.08]]; // prettier-ignore
          zieh(N, G, 'bord', S, sg > 0 ? K : K.map(q => [-q[0], q[1]]).reverse(), { farbe, auf: sg * h });
          if (!gross) continue;
          // the verge behind the kerb: grass that runs up to it
          for (let i = 0; i + 1 < S.length; i++) {
            const an = (q, r, dz) => {
                const p = BAUZUG.an(q, sg * r);
                return [p[0], p[1], G.hoch(p[0], p[1]) + dz];
              },
              V = [an(S[i], h + w, z - 0.012), an(S[i + 1], h + w, z - 0.012), an(S[i + 1], h + w + 0.5, -0.02), an(S[i], h + w + 0.5, -0.02)]; // prettier-ignore
            if (sg < 0) V.reverse();
            N.viereck('wiese', ...V, { uv: V, farbe: [0.97, 0.98, 0.95], n: V.map(q => G.normale(q[0], q[1])) });
          }
        }
    } else if (belag === 'bohlen') {
      zieh(N, G, 'bohlen', D, [[h, ab], [h, -0.05]], { farbe: [0.7, 0.7, 0.7] }); // prettier-ignore
      zieh(N, G, 'bohlen', D, [[-h, -0.05], [-h, ab]], { farbe: [0.7, 0.7, 0.7] }); // prettier-ignore
    } else if (belag === 'platten' && eng) {
      zieh(N, G, 'bord', D, [[h, ab], [h, -0.06]], { farbe: KANTE }); // prettier-ignore
      zieh(N, G, 'bord', D, [[-h, -0.06], [-h, ab]], { farbe: KANTE }); // prettier-ignore
    }
  }
  // the stretches of an outline that are edges: not the two sides of the cut that leads to a gap in the middle (an outline has no holes) → [{ L: points, zu: all round }]
  function raender(P) {
    const n = P.length,
      nah = (a, b) => hypot(a[0] - b[0], a[1] - b[1]) < 0.06,
      schnitt = P.map((a, i) => P.some((c, j) => j !== i && nah(a, P[(j + 1) % n]) && nah(P[(i + 1) % n], c))),
      an = schnitt.findIndex((s, i) => !s && schnitt[(i + n - 1) % n]);
    if (an < 0) return [{ L: P, zu: true }];
    const R = [];
    for (let k = 0; k < n; k++) {
      const i = (an + k) % n;
      if (schnitt[i]) continue;
      if (!k || schnitt[(i + n - 1) % n]) R.push({ L: [P[i]], zu: false });
      R[R.length - 1].L.push(P[(i + 1) % n]);
    }
    return R;
  }
  // ton: [r, g, b] its colour against the usual one
  function festFlaeche(N, G, P0, belag, H, ton) {
    const P = ccw(BAUZUG.rein(P0, true)),
      ab = LAGE[belag] || 0.04,
      R = richtung(P),
      q = REIHE[belag] ? 1 : 0;
    for (const D of dreiecke(P)) lege(N, G, belag, D, { ab, uv: q ? (x, y) => (belag === 'bohlen' ? R(x, y).reverse() : R(x, y)) : null, farbe: ton }); // prettier-ignore
    if (H.fern) return;
    const w = 0.08,
      z = ab + 0.012;
    for (const { L, zu } of raender(P))
      zieh(N, G, 'bord', BAUZUG.zug(BAUZUG.dicht(L, 2, zu), zu), [[-w, -0.08], [-w, z], [0, z], [0.004, 0]], { farbe: KANTE, auf: 0 }); // prettier-ignore
  }

  // a terrace: level, of slabs, with an edge that goes down into the ground
  function terrasse(N, G, P0) {
    const P = ccw(BAUZUG.rein(P0, true)),
      R = BAUZUG.dicht(P, 1, true).map(p => G.hoch(p[0], p[1])).sort((a, b) => a - b), // prettier-ignore
      oben = R[floor(0.85 * (R.length - 1))] + 0.07;
    // slabs in rows along the longest side, whole ones between it and the opposite side
    const r = richtung(P),
      U = P.map(p => r(p[0], p[1])),
      von = [0, 1].map(i => min(...U.map(p => p[i]))),
      qu = passend(max(...U.map(p => p[0])) - von[0], 0.55),
      qv = passend(max(...U.map(p => p[1])) - von[1], 0.4);
    N.vieleck('platten', P.map(p => [p[0], p[1], oben]), { uv: U.map(p => [(p[0] - von[0]) * qu, (p[1] - von[1]) * qv]) }); // prettier-ignore
    const D = BAUZUG.zug(BAUZUG.dicht(P, 2, true), true);
    for (let i = 0; i + 1 < D.length; i++) {
      const [c, d] = [D[i + 1].p, D[i].p],
        zc = min(G.hoch(c[0], c[1]), oben - 0.05) - 0.15,
        zd = min(G.hoch(d[0], d[1]), oben - 0.05) - 0.15;
      N.viereck('bord', [d[0], d[1], zd], [c[0], c[1], zc], [c[0], c[1], oben], [d[0], d[1], oben], { farbe: KANTE }); // prettier-ignore
    }
  }

  // ---------------- water ----------------
  const UFER = 0.65, // width of a bank
    WTON = f('#ffffff');
  // the course of a brook: rounded, dense; how wide and deep it is there (it begins and ends narrow), the level of its water
  function bachlauf(d, G) {
    const b = d.breite || (d.art === 'graben' ? 0.6 : d.art === 'fluss' ? 8 : 1.5),
      L = BAUZUG.dicht(BAUZUG.rund(d.linie, max(3, 2 * b)), G.schritt < 3 ? 1 : 2.5),
      Z = BAUZUG.zug(L),
      u = min(UFER, 0.25 + 0.4 * b),
      lang = Z[Z.length - 1].s;
    for (const z of Z) {
      const e = min(1, 0.12 + min(z.s, lang - z.s) / max(1.5, b));
      z.b = (b / 2) * e;
      z.u = u * (0.4 + 0.6 * e);
      const [l, r] = [z.b + z.u, -z.b - z.u].map(q => G.hoch(...BAUZUG.an(z, q)));
      z.roh = min(G.hoch(z.p[0], z.p[1]) - 0.04, min(l, r) - (d.art === 'graben' ? 0.3 : 0.24) * e);
      z.tief = (d.art === 'fluss' ? 0.9 : 0.28) * e;
      z.ende = z.s === 0 || z.s === lang ? 1 : 0;
    }
    // smooth: the mean of the neighbours, a brook does not jump
    const w = 4;
    Z.forEach((z, i) => {
      let s = 0,
        n = 0;
      for (let k = max(0, i - w); k <= min(Z.length - 1, i + w); k++) ((s += Z[k].roh), n++);
      z.wl = min(s / n, z.roh + 0.06);
    });
    return Z;
  }
  // the pieces of a brook in the open: where a way crosses it, it runs through a pipe (a river does not – it would need a bridge)
  function offen(d, G, paket) {
    const Z = bachlauf(d, G),
      R = [];
    if (d.art === 'fluss' || d.breite > 4) return [Z];
    for (const q of andere(d, { paket }))
      for (let i = 0; i + 1 < Z.length; i++)
        for (let k = 0; k + 1 < q.L.length; k++) {
          const a = Z[i].p,
            c = q.L[k],
            [dx, dy] = [Z[i + 1].p[0] - a[0], Z[i + 1].p[1] - a[1]],
            [ex, ey] = [q.L[k + 1][0] - c[0], q.L[k + 1][1] - c[1]],
            n = dx * ey - dy * ex,
            t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / n,
            v = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / n;
          if (!(t >= 0 && t < 1 && v >= 0 && v <= 1)) continue;
          const si = abs(n) / (hypot(dx, dy) * hypot(ex, ey)),
            h = (q.h + 0.6 + (Z[i].b + Z[i].u) * Math.sqrt(max(0, 1 - si * si))) / max(0.35, si), // (askew: longer)
            s = Z[i].s + t * (Z[i + 1].s - Z[i].s);
          R.push([s - h, s + h]);
        }
    return R.length ? stuecke(Z, z => R.some(r => z.s > r[0] && z.s < r[1])) : [Z];
  }
  // the mouth of such a pipe: a low wall across the brook with a dark arch; sg: 1 the brook comes out, -1 it goes in
  function muendung(N, G, z, sg) {
    const r = z.b + z.u + 0.12,
      oben = max(...[-r, r].map(q => G.hoch(...BAUZUG.an(z, q)))) + 0.07,
      unten = z.wl - z.tief - 0.15,
      l = hypot(z.m[0], z.m[1]) || 1,
      q = (d, h, t) => {
        const p = BAUZUG.an(z, d * sg);
        return [p[0] + (sg * z.m[1] * t) / l, p[1] - (sg * z.m[0] * t) / l, h];
      },
      w = -0.24,
      o = { farbe: KANTE };
    N.viereck('bord', q(-r, unten, 0), q(r, unten, 0), q(r, oben, 0), q(-r, oben, 0), o);
    N.viereck('bord', q(-r, oben, 0), q(r, oben, 0), q(r, oben, w), q(-r, oben, w), o);
    N.viereck('bord', q(r, unten, w), q(-r, unten, w), q(-r, oben, w), q(r, oben, w), o);
    N.viereck('bord', q(-r, unten, w), q(-r, unten, 0), q(-r, oben, 0), q(-r, oben, w), o);
    N.viereck('bord', q(r, unten, 0), q(r, unten, w), q(r, oben, w), q(r, oben, 0), o);
    const a = min(0.8 * z.b, 0.7),
      h = max(0.05, min(a, oben - z.wl - 0.1)),
      hoch = x => z.wl + h * Math.sqrt(1 - x * x);
    for (let k = 0; k < 6; k++) {
      const [x, y] = [k, k + 1].map(i => -0.98 + (1.96 * i) / 6);
      N.viereck('bord', q(x * a, z.wl - 0.05, 0.012), q(y * a, z.wl - 0.05, 0.012), q(y * a, hoch(y), 0.012), q(x * a, hoch(x), 0.012), { farbe: [0.03, 0.03, 0.03] }); // prettier-ignore
    }
  }
  const bachStueck = (Z, i, k0, k1) => {
    const at = (z, k) => BAUZUG.an(z, (z.b + z.u) * k),
      Q = [at(Z[i], k0), at(Z[i + 1], k0), at(Z[i + 1], k1), at(Z[i], k1)];
    return BAUGITTER.flaeche(Q) > 1e-6 ? Q : null;
  };
  function teichrand(d, G) {
    const E = ccw(BAUZUG.rein(d.umriss, true)),
      P = d.art === 'becken' || E.length > 24 ? E : BAUZUG.rein(GBFORM.kurve(E, true, 0.7), true),
      R = BAUZUG.dicht(P, 1, true).map(p => G.hoch(p[0], p[1]));
    return { P, wl: min(...R) - (d.art === 'becken' ? 0.12 : 0.14) };
  }
  const steil = d => d.art === 'becken';
  // A pond the border cuts lies twice in the packet: what of it is on the property in bestand, its whole outline in umgebung. It is one water with one level, and the border is no
  // bank: the piece takes the whole outline (of two pieces the first), round about it is left out.
  function ganz(paket) {
    const B = paket.bestand || [],
      U = paket.umgebung || {},
      fern = [],
      statt = new Map();
    for (const w of U.wasser || []) {
      const L = w.umriss ? B.filter(d => d.typ === 'wasser' && d.umriss && !statt.has(d) && d.umriss.every(p => GBFORM.abstand(w.umriss, p[0], p[1]) > -0.3)) : []; // prettier-ignore
      L.forEach((d, i) => statt.set(d, i ? null : { ...d, umriss: w.umriss }));
      if (!L.length) fern.push(w);
    }
    if (!statt.size) return paket;
    return { ...paket, bestand: B.map(d => (statt.has(d) ? statt.get(d) : d)).filter(Boolean), umgebung: { ...U, wasser: fern } }; // prettier-ignore
  }
  // the basins of a packet as convex pieces: they have walls of their own, their hole is cut out of the land
  const becken = paket =>
    [...(paket.bestand || []).filter(q => q.typ === 'wasser'), ...((paket.umgebung || {}).wasser || [])]
      .filter(d => !d.linie && d.umriss && steil(d))
      .flatMap(d => dreiecke(ccw(BAUZUG.rein(d.umriss, true))));
  // what is cut out of the land: convex outlines
  function loecher(paket, G) {
    const R = [],
      U = paket.umgebung || {};
    for (const d of [...(paket.bestand || []).filter(q => q.typ === 'wasser'), ...(U.wasser || [])]) {
      if (d.linie) {
        for (const Z of offen(d, G, paket))
          for (let i = 0; i + 1 < Z.length; i++) {
            const Q = bachStueck(Z, i, -1, 1);
            if (Q) R.push(Q);
          }
      } else if (d.umriss) for (const D of dreiecke(teichrand(d, G).P)) R.push(D);
    }
    return R;
  }

  function wasser(N, G, d, H) {
    const eng = H.fein && !H.fern;
    if (d.linie) {
      const T = offen(d, G, H.paket || {});
      T.forEach((Z, k) => bach(N, G, d, H, Z, k));
      return;
    }
    teich(N, G, d, H, eng);
  }
  // a piece of a brook (the k-th)
  function bach(N, G, d, H, Z, nr) {
    const eng = H.fein && !H.fern,
      fremd = H.bett === 'fremd';
    if (H.bett === false) {
      for (let i = 0; i + 1 < Z.length; i++) {
        const ort = BAUZUG.lage(Z, i),
          k = Z[i].b / (Z[i].b + Z[i].u);
        lege(N, G, 'wasser', bachStueck(Z, i, -k, k), { ab: 0.05, uv: ort, farbe: [1, 1, 1] });
      }
      return;
    }
    const quer = z => {
      const r = z.b + z.u,
        rand = [-r, r].map(q => G.hoch(...BAUZUG.an(z, q))),
        q = (d, h) => {
          const p = BAUZUG.an(z, d);
          return [p[0], p[1], h];
        },
        welle = [-1, 1].map(s => 1 + 0.16 * GBFORM.welle(z.s, 3 + s)); // the water's edge is not drawn with a ruler
      return {
        boden: [
          q(-r - 0.1, rand[0] - 0.035),
          q(-r, rand[0] - 0.002),
          q(-z.b - 0.55 * z.u, z.wl + 0.62 * (rand[0] - z.wl)),
          q(-z.b * welle[0], z.wl),
          q(-z.b * 0.55, z.wl - z.tief * 0.8),
          q(z.b * 0.45, z.wl - z.tief),
          q(z.b * welle[1], z.wl),
          q(z.b + 0.55 * z.u, z.wl + 0.62 * (rand[1] - z.wl)),
          q(r, rand[1] - 0.002),
          q(r + 0.1, rand[1] - 0.035),
        ],
        wasser: [q(-z.b - 0.12 * z.u, z.wl), q(-z.b * 0.6, z.wl), q(z.b * 0.6, z.wl), q(z.b + 0.12 * z.u, z.wl)],
        s: z.s,
      };
    };
    for (let i = 0; i + 1 < Z.length; i++) {
      const E = [quer(Z[i]), quer(Z[i + 1])];
      const STOFF = ['wiese', 'wiese', 'wiese', 'bett', 'bett', 'bett', 'wiese', 'wiese', 'wiese'],
          TON = [[1, 1, 1], [0.94, 0.95, 0.92], [0.7, 0.72, 0.66], [0.9, 0.5, 0], [0.75, 0.5, 0], [0.9, 0.5, 0], [0.7, 0.72, 0.66], [0.94, 0.95, 0.92], [1, 1, 1]]; // prettier-ignore
      for (let j = 0; j < 9 && !fremd; j++) {
        const Q = [E[0].boden[j], E[1].boden[j], E[1].boden[j + 1], E[0].boden[j + 1]];
        N.viereck(STOFF[j], ...Q, { farbe: TON[j], uv: Q });
      }
      const flach = d.art === 'fluss' ? 1 : 0.72, // a brook is shallow: its gravel shows through
        tief = [0, flach, flach, 0];
      for (let j = 0; j < 3; j++) {
        const Q = [E[0].wasser[j], E[1].wasser[j], E[1].wasser[j + 1], E[0].wasser[j + 1]],
          v = [-1, -0.6, 0.6, 1];
        N.viereck('wasser', ...Q, {
          n: [0, 0, 1],
          uv: [[E[0].s, v[j]], [E[1].s, v[j]], [E[1].s, v[j + 1]], [E[0].s, v[j + 1]]], // prettier-ignore
          farbe: [tief[j], tief[j], tief[j + 1], tief[j + 1]].map(t => [t, 1, 1]),
        });
      }
    }
    // where it begins and ends: a little bank; at a pipe: its mouth
    for (const [z, sg] of [
      [Z[0], 1],
      [Z[Z.length - 1], -1],
    ]) {
      if (z.ende !== 1) {
        muendung(N, G, z, sg);
        continue;
      }
      if (fremd) continue;
      const B = quer(z).boden.slice(1, -1),
        O = B.map(p => [p[0], p[1], G.hoch(p[0], p[1])]);
      for (let j = 0; j + 1 < B.length; j++) {
        const Q = [B[j], B[j + 1], O[j + 1], O[j]];
        if (sg < 0) Q.reverse();
        N.viereck('wiese', ...Q, {
          uv: Q,
          farbe: [0.72, 0.74, 0.68],
          n: BAUNETZ.eins([sg * z.m[1], -sg * z.m[0], 1.2]),
        });
      }
    }
    if (eng) {
      steine(N, Z, nr);
      const L = [];
      for (let i = 2; i < Z.length - 2; i++)
        for (const sg of [-1, 1])
          for (let k = 0; k < 2; k++) {
            const z = Z[i],
              d = z.b + z.u * (0.12 + 0.6 * rnd(i * 4 + k, 81 + sg)),
              p = BAUZUG.an(z, sg * d),
              x = p[0] + 0.5 * (rnd(i * 4 + k, 84) - 0.5),
              y = p[1] + 0.3 * (rnd(i * 4 + k, 85) - 0.5),
              q = abs((x - z.p[0]) * z.m[0] + (y - z.p[1]) * z.m[1]) / hypot(z.m[0], z.m[1]); // how far from the middle it stands
            L.push([x, y, fremd ? bachhoehe(G.hoch(x, y), q, z.b, z.u, z.wl, z.tief) : z.wl + (G.hoch(p[0], p[1]) - z.wl) * min(1, (1.15 * (d - z.b)) / z.u)]); // prettier-ignore
          }
      BODENGRUEN.ufer(N, L);
    }
  }
  function teich(N, G, d, H, eng) {
    const { P, wl } = teichrand(d, G);
    if (H.bett === false) {
      for (const D of dreiecke(P)) lege(N, G, 'wasser', D, { ab: 0.05, farbe: [1, 1, 1] });
      return;
    }
    const D = BAUZUG.dicht(P, 1, true),
      n = D.length,
      ringe = steil(d) ? [[0, null, 0], [0.02, -1.2, 0]] : [[0, null, 0], [0.35, 0.02, 0], [0.9, -0.35, 1], [1.8, -0.7, 1]]; // prettier-ignore
    const land = H.bett !== 'fremd' || steil(d); // (its bed is not drawn yet by whoever draws the land)
    let vor = null;
    for (const [ein, z] of land ? ringe : []) {
      const Q = ein ? BAUZUG.einzug(D, ein) : D;
      if (!Q) break;
      const R = Q.map(p => [p[0], p[1], z === null ? G.hoch(p[0], p[1]) - 0.004 : wl + z]);
      if (vor)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n,
            S = [vor[i], vor[k], R[k], R[i]];
          N.viereck(steil(d) ? 'bord' : z > 0 ? 'wiese' : 'bett', ...S, steil(d) ? { farbe: f('#cfd6d4') } : { uv: S, farbe: z > 0 ? [0.85, 0.87, 0.8] : [0.8, 0.5, 0] }); // prettier-ignore
        }
      vor = R;
    }
    if (land)
      N.vieleck(
        steil(d) ? 'bord' : 'bett',
        vor,
        steil(d) ? { farbe: f('#cfd6d4') } : { uv: vor, farbe: [0.7, 0.5, 0] }
      );
    // the water: shallow at its edge
    const I = BAUZUG.einzug(D, 0.9);
    if (I && !steil(d)) {
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        N.viereck('wasser', [...D[i], wl], [...D[k], wl], [...I[k], wl], [...I[i], wl], { farbe: [[0, 1, 1], [0, 1, 1], [1, 1, 1], [1, 1, 1]] }); // prettier-ignore
      }
      N.vieleck('wasser', I.map(p => [...p, wl]), { farbe: [1, 1, 1] }); // prettier-ignore
    } else N.vieleck('wasser', P.map(p => [...p, wl]), { farbe: steil(d) ? [0.55, 0.2, 1] : [1, 1, 1] }); // prettier-ignore
    if (eng && !steil(d)) {
      // (of a lake only the bank near the property)
      const B = H.paket && H.paket.grenze,
        nah = p => !B || GBFORM.abstand(B, p[0], p[1]) > -12,
        L = [],
        ort = (x, y, p, t) => [x, y, (H.bett === 'fremd' ? teichhoehe(G.hoch(x, y), GBFORM.abstand(P, x, y), wl) : G.hoch(p[0], p[1])) - t]; // prettier-ignore
      D.forEach((p, i) => {
        if (nah(p) && rnd(i, 86) < 0.75)
          L.push(ort(p[0] + 0.2 * (rnd(i, 87) - 0.5), p[1] + 0.2 * (rnd(i, 88) - 0.5), p, 0.03));
      });
      BODENGRUEN.ufer(N, L);
      D.forEach((p, i) => {
        for (let k = 0; k < 3 && nah(p); k++) stein(N, ort(p[0] + 0.5 * (rnd(i * 3 + k, 89) - 0.5), p[1] + 0.5 * (rnd(i * 3 + k, 90) - 0.5), p, 0.04), 0.07 + 0.13 * rnd(i * 3 + k, 91), i * 3 + k); // prettier-ignore
      });
    }
    if (steil(d) && !H.fern) {
      const R = BAUZUG.zug(BAUZUG.dicht(P, 2, true), true);
      zieh(N, G, 'bord', R, [[-0.35, -0.05], [-0.35, 0.05], [0.03, 0.05], [0.03, -0.12]], { farbe: BORD, auf: 0 }); // prettier-ignore
    }
  }
  // stones in and beside the brook: flattened, turned, half sunk
  function steine(N, Z, nr) {
    const s0 = Z[0].s,
      lang = Z[Z.length - 1].s - s0,
      n = min(420, ceil(lang * 3.2));
    for (let k = 0; k < n; k++) {
      const s = rnd(k, 21 + 100 * nr) * lang,
        i = max(0, Z.findIndex(z => z.s > s0 + s) - 1),
        z = Z[i],
        sg = rnd(k, 22) < 0.5 ? -1 : 1,
        r = 0.05 + 0.2 * rnd(k, 23) ** 3 + 0.05 * rnd(k, 24),
        d = sg * z.b * (rnd(k, 25) < 0.25 ? rnd(k, 26) * 0.8 : 0.82 + 0.4 * rnd(k, 27)),
        p = BAUZUG.an(z, d);
      if (min(s, lang - s) < 0.4) continue;
      stein(N, [p[0], p[1], z.wl + (abs(d) > z.b ? 0.02 : -0.03) - 0.15 * r], r, k);
    }
  }
  const STEIN = (() => {
    // a ball of three rings
    const P = [[0, 0, 1]];
    for (const [w, h] of [[0.75, 0.66], [1, 0], [0.7, -0.6]]) for (let i = 0; i < 7; i++) P.push([w * cos((2 * PI * (i + (h === 0 ? 0.5 : 0))) / 7), w * sin((2 * PI * (i + (h === 0 ? 0.5 : 0))) / 7), h]); // prettier-ignore
    const T = [];
    for (let i = 0; i < 7; i++) {
      const j = (i + 1) % 7;
      T.push(
        [0, 1 + i, 1 + j],
        [1 + i, 8 + i, 1 + j],
        [1 + j, 8 + i, 8 + j],
        [8 + i, 15 + j, 8 + j],
        [8 + i, 15 + i, 15 + j]
      );
    }
    return { P, T };
  })();
  function stein(N, m, r, k) {
    const a = rnd(k, 31) * 6.283,
      fx = r * (0.8 + 0.5 * rnd(k, 32)),
      fy = r * (0.7 + 0.4 * rnd(k, 33)),
      fz = r * (0.45 + 0.3 * rnd(k, 34)),
      t = N.teil('bachstein'),
      g = 0.55 + 0.6 * rnd(k, 35),
      w = 0.1 * (rnd(k, 36) - 0.4),
      o = t.pos.length / 3,
      Q = STEIN.P.map((p, i) => {
        const q = 0.82 + 0.36 * rnd(k * 31 + i, 37),
          x = p[0] * fx * q,
          y = p[1] * fy * q;
        return [m[0] + x * cos(a) - y * sin(a), m[1] + x * sin(a) + y * cos(a), m[2] + p[2] * fz * q];
      });
    Q.forEach((p, i) => {
      const n = BAUNETZ.eins([(p[0] - m[0]) / fx, (p[1] - m[1]) / fy, (p[2] - m[2]) / fz]),
        nass = p[2] < m[2] + 0.1 * r ? 0.55 : 1; // wet and dark at the foot
      t.pos.push(...p);
      t.nor.push(...n);
      t.uv.push(p[0] + p[2] + k, p[1] - p[2]);
      t.col.push(g * (1 + w) * nass, g * nass, g * (1 - w) * nass);
    });
    for (const d of STEIN.T) t.idx.push(...d.map(i => o + i));
  }

  // ---------------- one thing ----------------
  const BELAG = { asphalt: 'asphalt', pflaster: 'pflaster', platten: 'platten', kies: 'kies', erde: 'erde', gras: 'gras', holz: 'bohlen', schotter: 'splitt', splitt: 'splitt', sand: 'sand', beton: 'asphalt', mulch: 'mulch' }; // prettier-ignore
  const FLAECHE = { beet: ['erde', 0.12], acker: ['acker', 0.5], wald: ['wald', 0.9], sand: ['sand', 0.25] };
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      G = H.gitter || BAUGITTER.neu(H.paket || {}, H.hoehe);
    if (d.typ === 'wasser') wasser(N, G, d, H);
    else if (d.typ === 'weg') {
      const belag = belagVon(d),
        lo = ['kies', 'splitt', 'erde', 'sand', 'mulch', 'gras'].includes(belag),
        // (asphalt has none: there the colour says where on the road one is)
        ton = belag !== 'asphalt' && Array.isArray(d.ton) && d.ton.length === 3 && d.ton.every(Number.isFinite) ? d.ton : null, // prettier-ignore
        hell = ton ? (ton[0] + ton[1] + ton[2]) / 3 : 1;
      if (d.umriss) {
        if (lo)
          lose(N, G, belag, d.umriss, { ab: LAGE[belag] ?? 0.03, saum: 0.35, ton: hell }); // prettier-ignore
        else festFlaeche(N, G, d.umriss, belag, H, ton);
      } else {
        const b = breit(d),
          A = andere(d, H),
          R = belag === 'platten' || belag === 'bohlen' ? BAUZUG.rein(d.linie) : BAUZUG.rund(d.linie, lo ? 2.5 + b : max(2, 1.4 * b)); // prettier-ignore
        if (R.length < 2) return N;
        for (const L of gekuerzt(R, d, A))
          if (lo)
            lose(N, G, belag, bandUmriss(L, b + 0.16), { ab: LAGE[belag] ?? 0.03, saum: min(0.35, b * 0.36), ton: belag === 'gras' ? 1.28 : hell }); // prettier-ignore
          else fest(N, G, L, b, belag, H, A, ton);
      }
    } else if (d.typ === 'flaeche') {
      const P = ccw(BAUZUG.rein(d.umriss, true));
      if (P.length < 3 || (H.fern && !['terrasse', 'hof', 'parkplatz'].includes(d.art) && !FLAECHE[d.art])) return N; // (out there the land is meadow already)
      if (d.art === 'terrasse') terrasse(N, G, P);
      else if (d.art === 'hof') festFlaeche(N, G, P, 'pflaster', H);
      else if (d.art === 'parkplatz') festFlaeche(N, G, P, 'asphalt', H);
      else if (FLAECHE[d.art]) {
        lose(N, G, FLAECHE[d.art][0], P, { ab: LAGE[d.art] ?? 0.02, saum: FLAECHE[d.art][1] + 0.25 });
        if (d.art === 'beet' && H.fein) BODENGRUEN.beet(N, (x, y) => G.hoch(x, y) + 0.02, P);
      } else {
        lose(N, G, 'gras', P, { ab: LAGE[d.art] ?? 0.012, saum: 0.5, ton: d.art === 'wiese' ? 0.88 : 1.1 });
        if (d.art === 'wiese' && H.fein) BODENGRUEN.wiese(N, G, P);
      }
    }
    return N;
  }

  // ---------------- the land ----------------
  function gelaende(paket0, H) {
    const N = BAUNETZ.neu(),
      paket = ganz(paket0),
      G = BAUGITTER.neu(paket, H.hoehe),
      t = N.teil('wiese'),
      nx = G.nx,
      voll = new Map(),
      ecke = new Int32Array(nx * G.ny).fill(-1);
    if (H.bett !== false)
      loecher(paket, G).forEach(Q => {
        G.auf(Q, (P, z, i, j) => {
          const c = j * nx + i;
          if (!voll.has(c)) voll.set(c, new Set());
          voll.get(c).add(Q);
        });
      });
    const punkt = (x, y, z) => {
      const n = G.normale(x, y);
      t.pos.push(x, y, z);
      t.nor.push(n[0], n[1], n[2]);
      t.uv.push(x, y);
      t.col.push(1, 1, 1);
      return t.pos.length / 3 - 1;
    };
    const eck = (i, j) => {
      const n = j * nx + i;
      if (ecke[n] < 0) ecke[n] = punkt(G.X[i], G.Y[j], G.Z[n]);
      return ecke[n];
    };
    for (let j = 0; j + 1 < G.ny; j++)
      for (let i = 0; i < nx - 1; i++) {
        const loch = voll.get(j * nx + i);
        if (!loch) {
          const a = eck(i, j),
            b = eck(i + 1, j),
            c = eck(i + 1, j + 1),
            d = eck(i, j + 1);
          if (G.ac(i, j)) t.idx.push(a, b, c, a, c, d);
          else t.idx.push(a, b, d, b, c, d);
          continue;
        }
        G.auf(
          [
            [G.X[i], G.Y[j]],
            [G.X[i + 1], G.Y[j]],
            [G.X[i + 1], G.Y[j + 1]],
            [G.X[i], G.Y[j + 1]],
          ],
          (P, z) => {
            // prettier-ignore
            let S = [P];
            for (const Q of loch) S = S.flatMap(s => BAUGITTER.ohne(s, Q));
            for (const s of S) {
              const E = s.map(p => punkt(p[0], p[1], z(p[0], p[1])));
              for (let m = 1; m < E.length - 1; m++) t.idx.push(E[0], E[m], E[m + 1]);
            }
          }
        );
      }
    if (H.ferne !== false) ferne(N, G);
    if (H.fein !== false && paket.grenze) {
      const B = paket.bestand || [],
        sperr = [];
      for (const d of B) {
        const U = d.grundriss || (d.umriss && !['rasen', 'wiese'].includes(d.art) ? d.umriss : null);
        if (U) sperr.push([GBFORM.kasten(U), (x, y) => GBFORM.abstand(U, x, y) > -0.06]);
        else if (d.linie) {
          const h = (d.breite || 0.1) / 2 + (d.typ === 'wasser' ? 0.7 : 0.1),
            K = GBFORM.kasten(d.linie),
            Z = BAUZUG.rund(d.linie, 2.5);
          sperr.push([[K[0] - h, K[1] + h, K[2] - h, K[3] + h], (x, y) => {
            for (let i = 0; i + 1 < Z.length; i++) {
              const a = Z[i],
                dx = Z[i + 1][0] - a[0],
                dy = Z[i + 1][1] - a[1],
                t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
              if (hypot(x - a[0] - dx * t, y - a[1] - dy * t) < h) return true;
            }
            return false;
          }]); // prettier-ignore
        }
      }
      BODENGRUEN.rasen(N, G, paket.grenze, (x, y) => !sperr.some(([K, f]) => x > K[0] - 0.1 && x < K[1] + 0.1 && y > K[2] - 0.1 && y < K[3] + 0.1 && f(x, y))); // prettier-ignore
    }
    return N;
  }

  // far out, in the haze: low wooded rises, so that the land does not end like a table (a backdrop – as high as the land around is hilly)
  function ferne(N, G) {
    let lo = Infinity,
      hi = -Infinity;
    for (let j = 0; j < G.ny; j++)
      for (let i = 0; i < G.nx; i++)
        if (abs(G.X[i]) < 500 && abs(G.Y[j]) < 500)
          ((lo = min(lo, G.Z[j * G.nx + i])), (hi = max(hi, G.Z[j * G.nx + i])));
    const t = N.teil('wiese'),
      n = 180;
    for (const [r, h0, ton, k] of [
      [780, 10, [0.4, 0.5, 0.45], 1],
      [1400, 22, [0.26, 0.33, 0.4], 2],
    ]) {
      // prettier-ignore
      const o = t.pos.length / 3,
        H = h0 + min(16, (hi - lo) * 0.3) * k;
      for (let i = 0; i <= n; i++) {
        const w = (2 * PI * i) / n,
          v =
            0.5 +
            0.28 * sin(3 * w + 1.3 * k) +
            0.16 * sin(7 * w + 2.1 * k) +
            0.08 * sin(17 * w + k) +
            (k === 1 ? 0.22 * rnd(i % n, 95) : 0), // (near: the tops of a wood)
          x = r * cos(w),
          y = r * sin(w),
          z = G.hoch(x, y);
        for (const [q, zz] of [
          [1, z - 6],
          [1.06, z + max(0.12, v) * H],
        ]) {
          // prettier-ignore
          t.pos.push(x * q, y * q, zz);
          t.nor.push(-cos(w) * 0.5, -sin(w) * 0.5, 0.7);
          t.uv.push(x * q, y * q + zz);
          t.col.push(...ton);
        }
      }
      for (let i = 0; i < n; i++) t.idx.push(o + 2 * i, o + 2 * i + 1, o + 2 * i + 2, o + 2 * i + 2, o + 2 * i + 1, o + 2 * i + 3); // prettier-ignore
    }
  }

  // the height of a bank and a bed: z the land there, q metres from the middle of the brook (half its width b, its bank u, its level wl, its depth tief)
  function bachhoehe(z, q, b, u, wl, tief) {
    if (q < b) return min(z, wl - tief * (1 - (q / b) ** 2));
    const e = min(1, (q - b) / u);
    return min(z, wl + (z - wl) * e * (1.6 - 0.6 * e)); // (steep at the water, round at the top)
  }
  // … of a pond, q metres inside its edge
  const teichhoehe = (z, q, wl) =>
    q <= 0 ? z : min(z, q < 0.35 ? z + ((wl - z) * q) / 0.35 : max(wl - 0.7, wl - 0.6 * (q - 0.35)));
  // the waters of a packet that have a bed: L brooks as lists of stations, T ponds as { P, wl }
  function laeufe(paket, h) {
    const G = BAUGITTER.neu(paket, h),
      U = paket.umgebung || {},
      W = [...(paket.bestand || []).filter(q => q.typ === 'wasser'), ...(U.wasser || [])];
    return {
      L: W.filter(d => d.linie).flatMap(d => offen(d, G, paket)),
      T: W.filter(d => !d.linie && d.umriss && !steil(d)).map(d => teichrand(d, G)),
    };
  }
  // the height with the beds, for whoever stands in the water
  function hoehe(paket, h) {
    const { L, T } = laeufe(ganz(paket), h);
    return (x, y) => {
      const z = h(x, y);
      for (const Z of L)
        for (let i = 0; i + 1 < Z.length; i++) {
          const a = Z[i],
            dx = Z[i + 1].p[0] - a.p[0],
            dy = Z[i + 1].p[1] - a.p[1],
            t = ((x - a.p[0]) * dx + (y - a.p[1]) * dy) / (dx * dx + dy * dy || 1);
          if (t < 0 || t > 1) continue;
          const q = hypot(x - a.p[0] - dx * t, y - a.p[1] - dy * t);
          if (q >= a.b + a.u) continue;
          return bachhoehe(z, q, a.b, a.u, a.wl, a.tief);
        }
      for (const t of T) {
        const q = GBFORM.abstand(t.P, x, y);
        if (q > 0) return teichhoehe(z, q, t.wl);
      }
      return z;
    };
  }
  return { netz, gelaende, hoehe, ganz, becken, laeufe, bachhoehe, teichhoehe, gitter: BAUGITTER.neu, STOFFE, LAGE };
})();
