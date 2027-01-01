// ===================== planer: yards, drives, terraces, sheds and garages out of what a net says of the photo (BODENFUND, pure) =====================
// No official map knows a paved yard or the shed in the corner; without them every garden arrives as a lawn with a house in it. A net (auge.js) says of every half metre what it is. Here that
// becomes things of the packet: outlines with few corners and straight sides, which run with the walls and the border and end exactly there, and small buildings with four corners.
// What is doubtful is left out: a yard that does not exist disturbs more than one that is missing.
//   BODENFUND.finde(map, { grenze, haeuser, wege }) → [{ typ: 'flaeche', art: 'hof' | 'terrasse', umriss } | { typ: 'weg', umriss } | { typ: 'haus', funktion: 'schuppen' | 'garage', grundriss }],
//                                                      each with sicher (0 … 1) and quelle: 'luftbild'; where a street says how the light is: belag 'asphalt' | 'kies' (missing: what is usual there) and ton
//                                                      [r, g, b], its colour against the usual one
//     map: { aus: [paved, roof, lawn, tree, soil, water] 0 … 1, R, G, B, b, h, m, x0, y0, rot, hoch } (AUGE.karte; rot, hoch: the net knew infrared, heights)
//     haeuser: things with a grundriss        wege: the streets and ways of the map
import { ENTSCHNITT } from '../../entwurf/entwurf_schnitt.js';
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUND } from '../grund_schema.js';
import { ABTAST } from '../karte/abtasten.js';
import { SCHREBERLAUBE } from '../karte/schreber_laube.js';
export const BODENFUND = (() => {
  const { min, max, abs, hypot, floor, ceil, round, atan2, cos, sin, PI } = Math,
    [PFLASTER, DACH] = [0, 1],
    KLEIN = 5, // m²: a smaller patch is a slab under a dustbin, or a mistake
    INSEL = 3, // m²: a smaller gap in a yard is none
    TRAUFE = 1.5, // m: so far a roof reaches beyond the wall the map knows
    UNTER = 3, // m: so far an area goes on below walls and beyond the border before it is cut off there
    SCHMAL = 0.8, // m: what is narrower on average is a rim of something
    // So sure a yard has to be (the mean of what the net says of its cells), with infrared, without, and where deep shadow lies over it and nothing but the photo speaks. Of what the net is less
    // sure of, one in four is something else (docs/planer/auge.md)
    SICHER = { rot: 0.66, foto: 0.74, dunkel: 0.85 },
    DUNKEL = 150, // red + green + blue: below it the photo shows a shadow rather than the ground
    // … and a roof; one of 40 m² and more where nobody measured heights: it is asphalt as often as not
    DACHSICHER = { klein: 0.64, gross: 0.9, dunkel: 0.85 },
    r2 = v => round(v * 100) / 100,
    inhalt = P => abs(GBFORM.inhalt(P)),
    breit = P => (2 * inhalt(P)) / GBFORM.laenge([...P, P[0]]);

  // ---------------- cells ----------------
  function glatt(F, b, h) {
    const O = new Float32Array(b * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        let s = 0,
          z = 0;
        for (let v = max(0, y - 1); v <= min(h - 1, y + 1); v++)
          for (let u = max(0, x - 1); u <= min(b - 1, x + 1); u++) {
            const g = u === x && v === y ? 3 : 1;
            ((s += g * F[v * b + u]), (z += g));
          }
        O[y * b + x] = s / z;
      }
    return O;
  }
  // the cells whose middle lies in one of the outlines or so near to it (metres)
  function decke(K, L, nah = 0) {
    const F = new Uint8Array(K.b * K.h);
    for (const P of L) {
      const k = GBFORM.kasten(P),
        [x0, x1] = [max(0, floor((k[0] - nah - K.x0) / K.m)), min(K.b - 1, ceil((k[1] + nah - K.x0) / K.m))],
        [y0, y1] = [max(0, floor((K.y0 - k[3] - nah) / K.m)), min(K.h - 1, ceil((K.y0 - k[2] + nah) / K.m))];
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const ort = [K.x0 + (x + 0.5) * K.m, K.y0 - (y + 0.5) * K.m];
          if (!F[y * K.b + x] && (GBFORM.drin(P, ...ort) || (nah && GBFORM.abstand(P, ...ort) > -nah))) F[y * K.b + x] = 1; // prettier-ignore
        }
    }
    return F;
  }
  // the places round a cell, the nearest first
  const umher = r => {
    const L = [];
    for (let v = -ceil(r); v <= r; v++) for (let u = -ceil(r); u <= r; u++) if (hypot(u, v) <= r + 0.01) L.push([u, v]); // prettier-ignore
    return L.sort((p, q) => hypot(...p) - hypot(...q));
  };
  const UMHER = umher(8);
  function dehne(F, b, h, r, was = 1) {
    const O = F.slice(),
      S = umher(r);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++)
        if (F[y * b + x] === was)
          for (const [u, v] of S) {
            const [p, q] = [x + u, y + v];
            if (p >= 0 && q >= 0 && p < b && q < h) O[q * b + p] = was;
          }
    return O;
  }
  // a doubtful cell goes with its neighbours (some rounds of a Potts model; darf: the cells that say something)
  function ruhig(F, darf, b, h) {
    const eigen = F.map(p => Math.log(max(0.03, min(0.97, p)) / (1 - max(0.03, min(0.97, p))))),
      N = [[-1, 0, 0.5], [1, 0, 0.5], [0, -1, 0.5], [0, 1, 0.5], [-1, -1, 0.35], [1, -1, 0.35], [-1, 1, 0.35], [1, 1, 0.35]]; // prettier-ignore
    let Q = F.slice();
    for (let r = 0; r < 3; r++) {
      const O = Q.slice();
      for (let y = 0; y < h; y++)
        for (let x = 0; x < b; x++) {
          const q = y * b + x;
          if (!darf[q]) continue;
          let s = eigen[q];
          for (const [u, v, g] of N) if (x + u >= 0 && y + v >= 0 && x + u < b && y + v < h && darf[q + v * b + u]) s += g * (2 * Q[q + v * b + u] - 1); // prettier-ignore
          O[q] = 1 / (1 + Math.exp(-s));
        }
      Q = O;
    }
    return Q;
  }
  const schliesse = (F, b, h, r) => dehne(dehne(F, b, h, r, 1), b, h, r, 0);
  // only what a brush of k × k cells can paint stays
  function pinsel(F, b, h, k) {
    const O = new Uint8Array(b * h);
    for (let y = 0; y + k <= h; y++)
      for (let x = 0; x + k <= b; x++) {
        let voll = true;
        for (let v = 0; v < k && voll; v++) for (let u = 0; u < k && voll; u++) voll = !!F[(y + v) * b + x + u];
        if (voll) for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) O[(y + v) * b + x + u] = 1;
      }
    return O;
  }
  // pieces that hang together → [[cell …] …]
  function stuecke(F, b, h) {
    const S = new Uint8Array(b * h),
      L = [];
    for (let an = 0; an < b * h; an++) {
      if (S[an] || !F[an]) continue;
      const Z = [an];
      S[an] = 1;
      for (let k = 0; k < Z.length; k++) {
        const o = Z[k],
          x = o % b;
        for (const q of [x ? o - 1 : -1, x < b - 1 ? o + 1 : -1, o - b, o + b]) if (q >= 0 && q < b * h && !S[q] && F[q]) ((S[q] = 1), Z.push(q)); // prettier-ignore
      }
      L.push(Z);
    }
    return L;
  }

  // ---------------- outlines ----------------
  const quer = (a, b) => {
    const d = abs(a - b) % (PI / 2);
    return min(d, PI / 2 - d);
  };
  // the ways the walls and the border run near a place, 0 to 90 degrees, those of the longer sides first
  function richtungen(L, [x0, x1, y0, y1]) {
    const W = [],
      nah = 6;
    for (const P of L)
      P.forEach((a, i) => {
        const e = P[(i + 1) % P.length],
          l = hypot(e[0] - a[0], e[1] - a[1]);
        if (l < 2.5 || max(a[0], e[0]) < x0 - nah || min(a[0], e[0]) > x1 + nah || max(a[1], e[1]) < y0 - nah || min(a[1], e[1]) > y1 + nah) return; // prettier-ignore
        const w = ((atan2(e[1] - a[1], e[0] - a[0]) % (PI / 2)) + PI / 2) % (PI / 2),
          q = W.find(t => quer(t.w, w) < 0.035);
        if (q) q.l += l;
        else W.push({ w, l });
      });
    return W.sort((p, q) => q.l - p.l).map(t => t.w);
  }
  // Of a mask of cells the outline of its only piece, in metres. Any line that a stretch of the edge suggests may lead round it, in its own direction or in that of a wall; taken is the way round that
  // lies nearest to the edge with the fewest corners (a shortest way through [step of the edge] × [line]). So a bite that a car or a shrub takes out of a yard goes, for it would cost four corners.
  // Below a wall or beyond the border (not frei) nobody sees the edge: there it may lie elsewhere
  // What hides an edge lies always on the same side of it: a shrub hangs over the paving, a car stands on it. So it costs more to cut something off than to lay some more (seite −1: of an island)
  const KNICK = 4, // what a corner costs, in steps of the edge that lie STREU off the line
    STREU = 0.38, // m
    DANEBEN = 1.6; // what a step costs at most
  function* umriss(K, S, L, frei, seite = 1) {
    const R = ABTAST.umrunde(S, K.b, K.h),
      n = R.length,
      // (the middles of the steps lie nearer to the edge than their corners)
      M = R.map((p, i) => [
        K.x0 + ((p[0] + R[(i + 1) % n][0]) / 2) * K.m,
        K.y0 - ((p[1] + R[(i + 1) % n][1]) / 2) * K.m,
      ]),
      gilt = R.map((p, i) => {
        const q = R[(i + 1) % n],
          [x, y] = [min(p[0], q[0]), min(p[1], q[1])],
          bei = (u, v) => u >= 0 && v >= 0 && u < K.b && v < K.h && frei[v * K.b + u];
        return p[1] === q[1] ? bei(x, y - 1) && bei(x, y) : bei(x - 1, y) && bei(x, y);
      }),
      // (an unseen step: so far is it to what one sees of the piece)
      tief = M.map((p, i) => {
        if (gilt[i]) return 0;
        const [x, y] = [floor((p[0] - K.x0) / K.m), floor((K.y0 - p[1]) / K.m)],
          t = UMHER.find(([u, v]) => x + u >= 0 && y + v >= 0 && x + u < K.b && y + v < K.h && S[(y + v) * K.b + x + u] && frei[(y + v) * K.b + x + u]); // prettier-ignore
        return t ? hypot(...t) * K.m : UNTER;
      }),
      // which way the edge runs there
      lauf = M.map((_, i) =>
        atan2(M[(i + 3) % n][1] - M[(i + n - 3) % n][1], M[(i + 3) % n][0] - M[(i + n - 3) % n][0])
      );
    if (n < 8) return null;
    const W = richtungen(L, GBFORM.kasten(M)),
      G = [];
    const linie = (w, v, kostet, lang, wand = false) => {
      const a = G.find(g => cos(g.w - w) > 0.9998 && abs(g.v - v) < 0.1);
      if (a && wand) ((a.v = v), (a.wand = true));
      if (a) ((a.kostet = min(a.kostet, kostet)), (a.lang = max(a.lang, lang)));
      else G.push({ w, d: [cos(w), sin(w)], v, kostet, lang, wand });
    };
    for (const tol of [0.42, 0.95]) {
      const E = ABTAST.ecken(M, tol);
      E.forEach((e, i) => {
        const bis = E[(i + 1) % E.length],
          Z = [],
          sicht = [];
        for (let k = e; k !== bis; k = (k + 1) % n) (Z.push(M[k]), gilt[k] && sicht.push(M[k]));
        const rund = min(2, floor(Z.length / 5)), // (near its ends a side is round)
          Q = sicht.length > 3 ? sicht.slice(1, -1) : Z.slice(rund, Z.length - rund || undefined),
          c = [0, 1].map(j => Q.reduce((s, p) => s + p[j], 0) / Q.length),
          [xx, yy, xy] = Q.reduce(([a, b, d], p) => [a + (p[0] - c[0]) ** 2, b + (p[1] - c[1]) ** 2, d + (p[0] - c[0]) * (p[1] - c[1])], [0, 0, 0]), // prettier-ignore
          an = atan2(M[bis][1] - M[e][1], M[bis][0] - M[e][0]),
          l = hypot(M[bis][0] - M[e][0], M[bis][1] - M[e][1]);
        let w = l > 1.5 && Q.length > 3 ? 0.5 * atan2(2 * xy, xx - yy) : an;
        if (cos(w - an) < 0) w += PI;
        const V = Q.map(p => p[0] * cos(w) + p[1] * sin(w)),
          sieht = max(0.5, max(...V) - min(...V)), // (the longer a side can be seen, the better its own direction is known)
          // (the piece lies to the left of its edge: a smaller v is further out)
          lagen = w => {
            const v = Q.map(p => p[1] * cos(w) - p[0] * sin(w)).sort((p, q) => seite * (p - q));
            return [v[Q.length >> 1], v[Q.length >> 2]];
          };
        let eigen = 1;
        for (const t of W) {
          const ab = quer(t, w);
          eigen = min(eigen, ab);
          if (ab > max(0.07, min(0.5, 3 / sieht))) continue;
          const r = t + round((w - t) / (PI / 2)) * (PI / 2),
            [v, aussen] = lagen(r);
          linie(r, v, 0, l);
          linie(r, aussen, 0, l);
          // (in line with a wall close by it lies exactly there)
          for (const P of L)
            P.forEach((a, k) => {
              const b = P[(k + 1) % P.length],
                vw = a[1] * cos(r) - a[0] * sin(r),
                u = [a, b, M[e], M[bis]].map(p => p[0] * cos(r) + p[1] * sin(r));
              if (abs(vw - v) > 0.45 || abs(b[1] * cos(r) - b[0] * sin(r) - vw) > 0.06 || hypot(b[0] - a[0], b[1] - a[1]) < 1.5) return; // prettier-ignore
              if (min(u[2], u[3]) - max(u[0], u[1]) > 3 || min(u[0], u[1]) - max(u[2], u[3]) > 3) return;
              linie(r, vw, 0, l, true);
            });
        }
        // (what runs nearly as a wall does will run as it does; a short side alone in its direction is rather a corner that the cells have rounded)
        if (eigen > 0.06) for (const v of lagen(w)) linie(w, v, eigen < 0.35 ? 8 : min(8, 2 + 18 / sieht), l);
      });
    }
    G.sort((p, q) => q.lang - p.lang).splice(max(70, n >> 2));
    const g = G.length,
      // where two of them meet; [a, b]: they run on beside each other, a step leads across; null: they never follow one another
      X = new Array(g * g),
      treff = (j, k) => (X[j * g + k] === undefined ? (X[j * g + k] = kreuzung(G[j], G[k])) : X[j * g + k]),
      kreuzung = (a, b) => {
        const q = a.d[0] * b.d[1] - a.d[1] * b.d[0];
        if (abs(q) < 0.17) return a.d[0] * b.d[0] + a.d[1] * b.d[1] > 0 ? 0 : null;
        // (the line: x = d·t + v·(−d₁, d₀))
        const t = (b.v - a.v * (a.d[0] * b.d[0] + a.d[1] * b.d[1])) / -q;
        return [a.d[0] * t - a.v * a.d[1], a.d[1] * t + a.v * a.d[0]];
      },
      D = [],
      fern = (i, j) => abs(M[i][1] * G[j].d[0] - M[i][0] * G[j].d[1] - G[j].v);
    for (let i = 0; i < n; i++) {
      if (i % 64 === 63) yield;
      const p = M[i];
      D.push(
        G.map(l => {
          const d = p[1] * l.d[0] - p[0] * l.d[1] - l.v;
          // (there the line may run anywhere, as long as it cuts off nothing one sees)
          if (!gilt[i]) return min(DANEBEN, (max(0, -seite * d - tief[i]) / STREU) ** 2 + 0.03 * abs(d)) + (cos(lauf[i] - l.w) < -0.5 ? 0.3 : 0); // prettier-ignore
          return (l.wand && abs(d) < 0.46 ? -0.3 : 0) + min(seite * d > 0 ? 0.75 * DANEBEN : DANEBEN, (d / (seite * d > 0 ? 1.4 * STREU : STREU)) ** 2 + (cos(lauf[i] - l.w) < 0.4 ? 1 : 0)); // prettier-ignore
        })
      );
    }
    // begin in the middle of the longest stretch that runs straight on
    let [an, best] = [0, -1];
    const E = ABTAST.ecken(M, 0.42);
    E.forEach((e, i) => {
      const lang = (E[(i + 1) % E.length] - e + n) % n,
        k = (e + (lang >> 1)) % n;
      if (lang + (gilt[k] ? n : 0) > best) ((best = lang + (gilt[k] ? n : 0)), (an = k));
    });
    const start = G.map((_, j) => j).sort((p, q) => D[an][p] + 0.1 * fern(an, p) - D[an][q] - 0.1 * fern(an, q)).slice(0, 4); // prettier-ignore
    let weg = null;
    for (const s of start) {
      let C = new Float64Array(g).fill(1e9);
      C[s] = 0;
      const von = [];
      for (let z = 1; z <= n; z++) {
        if (z % 32 === 31) yield;
        const i = (an + z) % n,
          N = new Float64Array(g),
          V = new Int16Array(g),
          nah = [];
        for (let j = 0; j < g; j++) if (fern(i, j) < (gilt[i] ? 1.6 : 5)) nah.push(j);
        for (let j = 0; j < g; j++) ((N[j] = C[j]), (V[j] = j));
        for (const k of nah)
          for (const j of nah) {
            if (j === k || C[j] > 1e8) continue;
            const x = treff(j, k);
            if (x === null) continue;
            const teuer = gilt[i] ? 1 : 0.35;
            let c = C[j] + G[k].kostet * teuer + (x ? KNICK * teuer : 2 * KNICK * teuer);
            if (x) {
              c += teuer * ((x[0] - M[i][0]) ** 2 + (x[1] - M[i][1]) ** 2) * (gilt[i] ? 2 : 0.15);
              if (G[j].d[0] * G[k].d[0] + G[j].d[1] * G[k].d[1] < -0.8) c += KNICK * teuer; // (a spike)
            }
            if (c < N[k]) ((N[k] = c), (V[k] = j));
          }
        for (let j = 0; j < g; j++) N[j] += D[i][j];
        von.push(V);
        C = N;
      }
      if (!weg || C[s] < weg.kosten) weg = { kosten: C[s], von, s };
    }
    if (!weg || weg.kosten > 1e8) return null;
    const P = [];
    let k = weg.s;
    for (let z = n; z >= 1; z--) {
      const j = weg.von[z - 1][k];
      if (j !== k) {
        const p = M[(an + z) % n],
          x = treff(j, k),
          lot = l => { const t = p[0] * l.d[0] + p[1] * l.d[1]; return [l.d[0] * t - l.v * l.d[1], l.d[1] * t + l.v * l.d[0]]; }; // prettier-ignore
        if (x) P.push(x);
        else P.push(lot(G[k]), lot(G[j]));
      }
      k = j;
    }
    P.reverse();
    // is it the piece, as far as one sees it?
    const A = decke(K, [P]);
    let [voll, anders] = [0, 0];
    for (let q = 0; q < A.length; q++) if (frei[q]) ((voll += S[q]), (anders += A[q] !== S[q]));
    ((voll *= K.m * K.m), (anders *= K.m * K.m));
    if (P.length < 3 || GBFORM.kreuzt(P) || anders > 0.2 * voll + 3) return grob(M, voll);
    return P;
  }
  // (the way back where that does not come out: the corners that matter most)
  function grob(M, voll) {
    const E = ABTAST.ecken(M, 0.42).map(i => M[i]);
    while (E.length > 4) {
      const w = E.map((b, i) => {
          const [a, c] = [E[(i + E.length - 1) % E.length], E[(i + 1) % E.length]];
          return abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        }),
        k = w.indexOf(min(...w));
      if (w[k] > max(0.5, min(2, 0.3 + 0.01 * voll))) break;
      E.splice(k, 1);
    }
    return E.length > 2 ? E : null;
  }

  // the crumbs of the cuts: a corner that hardly changes the area goes
  function putz(P) {
    const Q = P.slice();
    while (Q.length > 3) {
      const w = Q.map((b, i) => {
          const [a, c] = [Q[(i + Q.length - 1) % Q.length], Q[(i + 1) % Q.length]];
          return abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        }),
        k = w.indexOf(min(...w));
      if (w[k] > 0.08) break;
      Q.splice(k, 1);
    }
    return Q;
  }

  // ---------------- the map of one garden ----------------
  function* lage(K, { grenze, haeuser = [] }) {
    const { b, h, m } = K,
      n = b * h,
      H = haeuser.map(d => d.grundriss || d).filter(P => P && P.length > 2),
      P = [];
    for (const F of K.aus) {
      P.push(glatt(F, b, h));
      yield;
    }
    const innen = decke(K, [grenze]),
      haus = decke(K, H),
      nah = decke(K, H, TRAUFE),
      // (a photo is taken from one place: the higher a roof, the further it may lie beside its walls)
      schief = new Uint8Array(n),
      dach = new Uint8Array(n);
    for (const d of haeuser) {
      yield;
      const G = d.grundriss || d,
        T = G && G.length > 2 ? decke(K, [G], TRAUFE + 0.12 * max(0, (d.first || d.traufe || 4) - 4)) : [];
      for (let q = 0; q < T.length; q++) if (T[q]) schief[q] = 1;
    }
    // roofs the map does not know: what a brush of two metres can paint; the rest beside a wall is its eaves
    for (let q = 0; q < n; q++) dach[q] = P[DACH][q] > 0.5 && !haus[q] ? 1 : 0;
    yield;
    const fest = pinsel(dach, b, h, round(2 / m)),
      traufe = dach.map((v, q) => (v && !fest[q] && nah[q] ? 1 : 0));
    return { P, H, innen, haus, dach: fest, traufe, schief };
  }

  const finster = (K, q) => K.R[q] + K.G[q] + K.B[q] < DUNKEL;
  // ---------------- buildings ----------------
  function* bauten(K, o, X) {
    const { b, h, m } = K,
      n = max(b, h),
      F = new Float32Array(n * n),
      // (its rim is soft: what lies there says how far it goes)
      mit = dehne(X.dach, b, h, 1.5);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < b; x++) {
        const q = y * b + x;
        if (mit[q] && !X.haus[q]) F[y * n + x] = X.P[DACH][q];
      }
    const W = richtungen([...X.H, o.grenze], GBFORM.kasten(o.grenze)).map(w => -w),
      aus = [];
    yield;
    const gefunden = SCHREBERLAUBE.daecher(F, n, {
      ab: 0.5,
      halb: 0.46,
      richtungen: W.length ? W.slice(0, 3) : null,
    });
    for (const { P, sicher } of gefunden) {
      yield;
      const Q = P.map(([u, v]) => [K.x0 + u * m, K.y0 - v * m]),
        [x, y] = [0, 1].map(k => Q.reduce((s, p) => s + p[k], 0) / 4),
        gross = inhalt(Q),
        kurz = min(hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]));
      if (sicher < DACHSICHER.klein || gross < 4.5 || gross > 260 || kurz < 1.7 || GBFORM.abstand(o.grenze, x, y) < -0.3) continue; // prettier-ignore
      if (X.H.some(G => GBFORM.drin(G, x, y))) continue;
      // beside a wall the photo shows the eaves, and of a tall house, which leans, still more: a lean-to reaches out further
      const D = decke(K, [Q]);
      let [alle, draussen, dunkel] = [0, 0, 0];
      for (let q = 0; q < D.length; q++) if (D[q]) (alle++, X.schief[q] || draussen++, (dunkel += finster(K, q)));
      if (draussen < 0.4 * alle || draussen * m * m < 3) continue;
      if (!K.rot && dunkel > alle / 2 && sicher < DACHSICHER.dunkel) continue;
      if (!K.hoch && gross >= 40 && sicher < DACHSICHER.gross) {
        // (hard ground it is in any case)
        decke(K, [Q], 1).forEach((v, q) => v && !X.schief[q] && ((X.P[PFLASTER][q] += X.P[DACH][q]), (X.P[DACH][q] = 0))); // prettier-ignore
        continue;
      }
      const strasse = min(...(o.wege || []).filter(w => w.linie && (w.breite || 3) > 2.4).map(w => weg(w.linie, x, y) - (w.breite || 3) / 2), 99); // prettier-ignore
      const art = gross > 75 ? 'nebengebaeude' : gross > 13 && kurz > 2.4 && strasse < 14 ? 'garage' : 'schuppen';
      aus.push({
        typ: 'haus',
        funktion: art,
        grundriss: Q.map(p => [r2(p[0]), r2(p[1])]),
        sicher: r2(min(0.95, sicher)),
        quelle: 'luftbild',
      });
    }
    return aus;
  }
  const weg = (L, x, y) => {
    let d = 1e9;
    for (let i = 1; i < L.length; i++) d = min(d, GBFORM.fuss([x, y], L[i - 1], L[i]).d);
    return d;
  };

  // ---------------- what it is made of ----------------
  // the colour of a piece where the sun lies on it: the middle of its lighter cells
  function farbe(K, L) {
    const hell = q => K.R[q] + K.G[q] + K.B[q],
      mitte = A => A.sort((a, b) => a - b)[A.length >> 1],
      ab = 0.8 * L.map(hell).sort((a, b) => a - b)[floor(0.75 * L.length)],
      M = L.filter(q => hell(q) >= ab);
    return [K.R, K.G, K.B].map(F => mitte(M.map(q => F[q])));
  }
  // Colours of a photo say little by themselves, but the same sun and the same camera have seen the street: asphalt, grey with age. null: there is none, or it lies in the shade
  function strasse(K, X, { wege = [] }) {
    const S = decke(K, wege.filter(w => w.linie && (w.breite || 3) > 2.4).flatMap(w => w.linie.slice(1).map((b, i) => {
        const a = w.linie[i],
          l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          [u, v] = [b[1] - a[1], a[0] - b[0]].map(t => (t / l) * max(0.8, (w.breite || 3) / 2 - 0.5));
        return [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]];
      }))), // prettier-ignore
      L = [];
    S.forEach((v, q) => v && !X.innen[q] && X.P[PFLASTER][q] > 0.8 && L.push(q));
    const c = L.length * K.m * K.m > 15 && farbe(K, L);
    return c && c[0] + c[1] + c[2] > 240 ? c : null;
  }
  // (so light a kind usually is, the street being 1)
  const USUS = { pflaster: 0.88, platten: 0.95, kies: 0.95, asphalt: 0.72 };
  function stoff(c, s, gross, d) {
    if (!s) return {};
    const v = c.map((t, i) => t / s[i]),
      m = (v[0] + v[1] + v[2]) / 3,
      belag = abs(v[0] - v[2]) < 0.05 && m < 0.78 && gross > 40 ? 'asphalt' : d.art !== 'terrasse' && v[0] - v[2] > 0.085 && v[0] - v[1] < v[1] - v[2] + 0.02 && m > 0.82 ? 'kies' : '', // prettier-ignore
      T = v.map(t => (t / USUS[belag || (d.art === 'terrasse' ? 'platten' : 'pflaster')]) ** 2.2),
      mt = (T[0] + T[1] + T[2]) / 3,
      k = max(0.55, min(1.35, mt)) / mt,
      ton = T.map(t => r2(t * k));
    // (in the shade a photo says nothing about the stones)
    return GRUND.stein(ton) ? { ...(belag && { belag }), ton } : {};
  }

  // ---------------- paving ----------------
  function* pflaster(K, o, X, neu) {
    const { b, h, m } = K,
      n = b * h,
      { P, innen } = X,
      bau = neu.map(d => d.grundriss),
      haus = decke(K, bau),
      wand = [...X.H, ...bau],
      alle = [...wand, o.grenze],
      // ground that can be seen; below walls, eaves and beyond the border it goes on as it is beside them
      frei = new Uint8Array(n);
    for (let q = 0; q < n; q++) frei[q] = innen[q] && !X.haus[q] && !haus[q] && !X.traufe[q] ? 1 : 0;
    yield;
    const klar = ruhig(P[PFLASTER], frei, b, h);
    yield;
    let F = new Uint8Array(n);
    for (let q = 0; q < n; q++) F[q] = frei[q] && klar[q] > 0.5 ? 1 : 0;
    // (where the net is not quite sure of itself the half lies too far in: a cell at the edge belongs to it as long as nothing else is likelier there)
    const rand = dehne(F, b, h, 1);
    for (let q = 0; q < n; q++) if (rand[q] && !F[q] && frei[q] && P.every((A, c) => c === PFLASTER || A[q] <= P[PFLASTER][q])) F[q] = 1; // prettier-ignore
    yield;
    F = schliesse(F, b, h, 1.5);
    yield;
    for (let q = 0; q < n; q++) if (!frei[q] || P[PFLASTER][q] < 0.4) F[q] = 0;
    F = pinsel(F, b, h, 2);
    const S = umher(UNTER / m),
      grau = strasse(K, X, o),
      aus = [];
    for (const Z of stuecke(F, b, h)) {
      if (Z.length * m * m < KLEIN) continue;
      const T = new Uint8Array(n);
      let dunkel = 0;
      for (const q of Z) ((T[q] = 1), (dunkel += finster(K, q)));
      // (at its rim no map is sure of itself: what lies inside says how sure a piece is, else a way would be doubtful because it is narrow)
      const kern = Z.filter(q => T[q - 1] && T[q + 1] && T[q - b] && T[q + b]),
        sagt = kern.length > 0.15 * Z.length ? kern : Z,
        p = sagt.reduce((s, q) => s + P[PFLASTER][q], 0) / sagt.length;
      if (p < (K.rot ? SICHER.rot : dunkel > Z.length / 2 ? SICHER.dunkel : SICHER.foto)) continue;
      const V = T.slice(),
        [x0, x1, y0, y1] = Z.reduce(
          ([a, c, d, e], q) => [min(a, q % b), max(c, q % b), min(d, floor(q / b)), max(e, floor(q / b))],
          [b, 0, h, 0]
        ),
        r = ceil(UNTER / m);
      for (let y = max(0, y0 - r); y <= min(h - 1, y1 + r); y++)
        for (let x = max(0, x0 - r); x <= min(b - 1, x1 + r); x++) {
          if (frei[y * b + x]) continue;
          const t = S.find(([u, v]) => x + u >= 0 && y + v >= 0 && x + u < b && y + v < h && frei[(y + v) * b + x + u]);
          if (t && T[(y + t[1]) * b + x + t[0]]) V[y * b + x] = 1;
        }
      // gaps in it: small ones and walls close, a bed or a tree with its ring of lawn stays open
      const loch = [];
      for (const I of stuecke(
        V.map(v => 1 - v),
        b,
        h
      )) {
        if (I.some(q => q % b === 0 || q % b === b - 1 || q < b || q >= n - b)) continue;
        if (I.filter(q => frei[q]).length * m * m < INSEL) for (const q of I) V[q] = 1;
        else loch.push(I);
      }
      const voll = V.slice();
      for (const I of loch) for (const q of I) voll[q] = 1;
      const ganz = stuecke(voll, b, h).sort((p, q) => q.length - p.length)[0],
        A = new Uint8Array(n);
      for (const q of ganz) A[q] = 1;
      yield;
      const U = yield* umriss(K, A, alle, frei);
      if (!U || GBFORM.kreuzt(U)) continue;
      let L = ENTSCHNITT.innen(U, o.grenze).flatMap(Q => ENTSCHNITT.ohneAlle(Q, wand));
      for (const I of loch) {
        const J = new Uint8Array(n);
        for (const q of I) J[q] = 1;
        yield;
        const Q = yield* umriss(K, J, alle, frei, -1);
        if (Q && !GBFORM.kreuzt(Q) && inhalt(Q) >= INSEL) L = L.flatMap(t => ENTSCHNITT.ohne(t, Q));
      }
      const bunt = L.length && farbe(K, Z);
      for (const t of L.map(putz)) {
        const g = inhalt(t),
          br = breit(t);
        if (g < KLEIN || br < SCHMAL) continue;
        yield;
        const was = art(t, g, br, o, X),
          darin = was.typ === 'weg' && decke(K, [t], 0.4); // (a wall may cut a piece in two)
        aus.push({
          ...was,
          ...stoff(bunt, grau, g, was),
          ...((was.typ === 'weg' && band(K, Z.filter(q => darin[q]), richtungen(alle, GBFORM.kasten(t)), o)) || { umriss: t.map(q => [r2(q[0]), r2(q[1])]) }), // prettier-ignore
          sicher: r2(min(0.95, p)),
          quelle: 'luftbild',
        });
      }
    }
    return aus;
  }
  // A narrow piece as one draws a way by hand: a line along its middle, and a width. Its line is the shortest one from end to end that keeps to the middle, its sides are laid through what lies beside
  // them, in the direction of a wall where that is nearly theirs. null: it forks, or it is no band
  function band(K, Z, W, { grenze }) {
    const { b, m } = K,
      N = Z.length,
      nr = new Map(Z.map((q, i) => [q, i])),
      bei = (q, f) => nr.get(q + f), // (the piece never touches the rim of the map: it is cut at the border of the plot)
      tief = new Float32Array(N).fill(9);
    let rand = Z.map((_, i) => i).filter(i => [1, -1, b, -b].some(f => bei(Z[i], f) === undefined));
    for (let t = 1; rand.length; t++) {
      for (const i of rand) tief[i] = t;
      rand = [...new Set(rand.flatMap(i => [1, -1, b, -b].map(f => bei(Z[i], f)).filter(k => k !== undefined && tief[k] === 9)))]; // prettier-ignore
    }
    const wege = von => {
      const D = new Float64Array(N).fill(1e9),
        V = new Int32Array(N).fill(-1),
        Q = [[0, von]]; // (a heap: the nearest first)
      D[von] = 0;
      while (Q.length) {
        const [d, i] = Q[0],
          l = Q.pop();
        for (let p = 0; Q.length;) {
          let k = 2 * p + 1;
          if (k + 1 < Q.length && Q[k + 1][0] < Q[k][0]) k++;
          if (k >= Q.length || Q[k][0] >= l[0]) {
            Q[p] = l;
            break;
          }
          Q[p] = Q[k];
          p = k;
        }
        if (d > D[i]) continue;
        for (const v of [-1, 0, 1])
          for (const u of [-1, 0, 1]) {
            const k = bei(Z[i], v * b + u);
            if (k === undefined || k === i) continue;
            const c = D[i] + hypot(u, v) * (1 + 3 / tief[k] ** 2);
            if (c >= D[k]) continue;
            ((D[k] = c), (V[k] = i));
            let p = Q.length;
            for (; p && Q[(p - 1) >> 1][0] > c; p = (p - 1) >> 1) Q[p] = Q[(p - 1) >> 1];
            Q[p] = [c, k];
          }
      }
      return { D, V };
    };
    const ende = D => D.reduce((a, d, i) => (d < 1e8 && d > D[a] ? i : a), 0),
      an = ende(wege(0).D),
      { D, V } = wege(an),
      ort = i => [K.x0 + ((Z[i] % b) + 0.5) * m, K.y0 - (floor(Z[i] / b) + 0.5) * m],
      P = [];
    for (let i = ende(D); i >= 0; i = V[i]) P.push(ort(i));
    if (P.length < 4) return null;
    const schnitt = (a, b, c, d) => {
        const k = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]),
          t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / k;
        return abs(k) > 0.25 * hypot(b[0] - a[0], b[1] - a[1]) * hypot(d[0] - c[0], d[1] - c[1]) ? [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] : null; // prettier-ignore
      },
      weich = L => L.map((p, i) => (i && i < L.length - 1 ? [0, 1].map(k => p[k] / 2 + (L[i - 1][k] + L[i + 1][k]) / 4) : p)), // prettier-ignore
      E = GBFORM.duenn(weich(weich(weich(P))), 0.5);
    // (the line ends in a corner of the piece: its last steps lead aside. And it cuts off every corner: a short stretch between two others is one)
    while (E.length > 2 && hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]) < 1.8) E.shift();
    while (E.length > 2 && hypot(E.at(-1)[0] - E.at(-2)[0], E.at(-1)[1] - E.at(-2)[1]) < 1.8) E.pop();
    for (let i = 1; i + 2 < E.length; i++) {
      const [a, e, f, c] = E.slice(i - 1, i + 3),
        x = hypot(f[0] - e[0], f[1] - e[1]) < 2.6 && schnitt(a, e, f, c);
      if (x && hypot(x[0] - (e[0] + f[0]) / 2, x[1] - (e[1] + f[1]) / 2) < 2) E.splice(i, 2, x);
    }
    const C = Z.map((_, i) => ort(i)),
      // every stretch: the middle of the cells beside it
      S = E.slice(1).map((e, i) => {
        const a = E[i],
          l = hypot(e[0] - a[0], e[1] - a[1]);
        let w = atan2(e[1] - a[1], e[0] - a[0]);
        const wand = W.map(t => t + round((w - t) / (PI / 2)) * (PI / 2)).filter(t => abs(t - w) < (l > 3 ? 0.12 : 0.3)).sort((p, q) => abs(p - w) - abs(q - w)); // prettier-ignore
        if (wand.length) w = wand[0];
        const d = [cos(w), sin(w)],
          s = p => (p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1],
          quer = p => (p[1] - a[1]) * d[0] - (p[0] - a[0]) * d[1],
          nah = C.filter(p => s(p) > min(0.8, l / 4) && s(p) < l - min(0.8, l / 4) && abs(quer(p)) < 2.5),
          v = nah.length ? nah.reduce((z, p) => z + quer(p), 0) / nah.length : 0;
        return { a: [a[0] - v * d[1], a[1] + v * d[0]], d };
      }),
      L = E.slice(1, -1).map((e, i) => {
        const [p, q] = [S[i], S[i + 1]],
          x = schnitt(p.a, [p.a[0] + p.d[0], p.a[1] + p.d[1]], q.a, [q.a[0] + q.d[0], q.a[1] + q.d[1]]);
        return x && hypot(x[0] - e[0], x[1] - e[1]) < 1.5 ? x : e;
      });
    // both ends: as far as the piece goes, and up to the border when that is near
    const spitze = ({ a, d }, e, sg) => {
      const s = p => sg * ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]),
        t = max(...C.filter(p => hypot(p[0] - e[0], p[1] - e[1]) < 2 && abs((p[1] - a[1]) * d[0] - (p[0] - a[0]) * d[1]) < 1).map(s), s(e)) + m / 2, // prettier-ignore
        x = z => [a[0] + sg * z * d[0], a[1] + sg * z * d[1]];
      for (let z = t - 0.5; z < t + 1; z += 0.02) if (GBFORM.abstand(grenze, ...x(z)) <= 0) return x(z);
      return x(t);
    };
    L.unshift(spitze(S[0], E[0], -1));
    L.push(spitze(S[S.length - 1], E[E.length - 1], 1));
    const lang = GBFORM.laenge(L),
      breite = round(10 * max(0.6, min(3, (N * m * m) / lang))) / 10,
      da = p => weg(L, ...p) < breite / 2 + 0.3,
      drin = C.filter(da).length;
    return drin < 0.86 * N || lang < 2.2 * breite || GBFORM.kreuzt(L, false) ? null : { linie: L.map(p => p.map(r2)), breite }; // prettier-ignore
  }
  // a yard or a drive leads out, a terrace lies at the house and leads nowhere, a band is a way
  function art(P, g, br, { grenze, wege = [] }, { H }) {
    const rand = P.filter((p, i) => {
        const q = P[(i + 1) % P.length],
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        return hypot(q[0] - p[0], q[1] - p[1]) > 1 && abs(GBFORM.abstand(grenze, ...m)) < 0.3 && wege.some(w => w.linie && weg(w.linie, ...m) < (w.breite || 3) / 2 + 4); // prettier-ignore
      }).length,
      anHaus = P.some((p, i) => {
        const q = P[(i + 1) % P.length],
          m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        return hypot(q[0] - p[0], q[1] - p[1]) > 1 && H.some(G => inhalt(G) > 35 && abs(GBFORM.abstand(G, ...m)) < 0.3);
      });
    if (br < 1.9 && g / br / br > (anHaus && !rand && br > 1.35 ? 9 : 4.5)) return { typ: 'weg' };
    if (!rand && g < 70 && (anHaus || g < 30)) return { typ: 'flaeche', art: 'terrasse' };
    return { typ: 'flaeche', art: 'hof' };
  }

  // (step by step: a large plot takes a while, and the page is being used meanwhile)
  function* schritte(K, o) {
    const X = yield* lage(K, o),
      B = yield* bauten(K, o, X);
    return [...B, ...(yield* pflaster(K, o, X, B))];
  }
  function finde(K, o) {
    for (const g = schritte(K, o); ;) {
      const q = g.next();
      if (q.done) return q.value;
    }
  }
  // (luft: what lets the page have its turn, BAEUME.luft)
  async function nebenbei(K, o, { takt = 20, luft }) {
    let t = performance.now();
    for (const g = schritte(K, o); ;) {
      const q = g.next();
      if (q.done) return q.value;
      if (performance.now() - t < takt) continue;
      await luft();
      t = performance.now();
    }
  }
  return { finde, nebenbei };
})();
