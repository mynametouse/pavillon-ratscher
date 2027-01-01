// ===================== planer: shaping the ground of a property (FORMENREIN, pure) =====================
// Site metres (x east, y north), heights in metres. An earthwork takes the ground as it is and gives another one; several work one after another, each on what the
// earlier ones left. Between the edge of a level area and the land round it lies a bank 1 : n, or a retaining wall; how much earth that moves is counted from the same heights.
//   FORMENREIN.aus(things, ground, o)     the earthworks among the planned things of a draft { id, typ, x, y, az, o } → like kette()
//   FORMENREIN.kette(works, ground, o)    { hoehe(x, y, s), nach(i) → heights after the first i works, werke, bilanz(i), mauern(i) }       ground: (x, y) → z
//     o.bleibt: outlines under which nothing changes (the houses)      o.merke = FORMENREIN.merke(): the same works laid again are not measured anew
//     a work: { art: 'eben', P outline, z | stufe 'aus' | 'oben' | 'unten' and dz, n bank 1 : n, tal, berg: 'mauer' | 'boeschung', gef: [dz/dx, dz/dy], dick: the wall's thickness }
//             { art: 'mulde', P, tief, n, sohle: 'eben' | 'weich' }     { art: 'huegel', kasten, auf(x, y) }
//             { art: 'stufen', L: a way's line, b: its width, rand: 'mauer' | 'boeschung' }: level across, with steps where it climbs (formen_weg.js), after all others
//     bilanz(i) { ab, auf (m³ taken away, put on), tief, hoch (m), flaeche (m²), wasser (m³ a hollow holds) } of work i, without i of all together
//     mauern(i) [{ seite: 'tal' | 'berg', p: [[x, y, foot, top] …] along the outline, zu, hoch, lang }]
//   FORMENREIN.flicken(net, chain, o)  what is drawn instead of the net's cells that change: { pos, nrm, uv, ix, zellen, fein, rest (the net's other triangles), hoehe(x, y) }
import { GBFORM } from '../../gbau/gb_form.js';
import { GBHUEGEL } from '../../gbau/gb_huegel.js';
import { FORMENWEG } from './formen_weg.js';
export const FORMENREIN = (() => {
  const { min, max, abs, floor, ceil, round, hypot, sqrt } = Math,
    klemm = (v, a, b) => max(a, min(b, v)),
    glatt = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  const WEIT = 12, // no bank runs on further than this
    AUS = 3, // … on its last metres it fades into the land
    KANTE = 0.05, // the upper edge of a bank is rounded, so is its foot
    FUSS = 0.1,
    SAUM = 0.03, // the drawn step of a wall lies this far outside the outline: under the wall
    KNICK = 0.012, // an outline that is further than this from straight within a cell of the patch …
    TEILE = 3, // … gets so many times finer cells there
    SPUR = 0.06, // a step lower than this needs no wall
    UNTEN = 0.06, // the foot of a wall beside steps
    LEISTE = 0.25; // … and up to this one the ground closes it itself, there the wall may have run out

  // ---------------- outlines ----------------
  // without the points that lie on a straight line between their neighbours: a rectangle has four sides again
  function schlank(P) {
    const Q = [];
    const n = P.length;
    for (let i = 0; i < n; i++) {
      const a = Q.length ? Q[Q.length - 1] : P[(i + n - 1) % n],
        b = P[i],
        c = P[(i + 1) % n],
        l = hypot(c[0] - a[0], c[1] - a[1]) || 1;
      if (abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / l > 5e-4) Q.push([b[0], b[1]]);
    }
    return Q.length >= 3 ? Q : P.map(q => [q[0], q[1]]);
  }
  const flaeche = P =>
    P.reduce((s, a, i) => s + a[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * a[1], 0) / 2;
  const links = P => (flaeche(P) < 0 ? P.slice().reverse() : P);
  // its nearest point: an(x, y) → metres from the edge (inside positive), the point itself in R.x, R.y until the next question
  //   nah(x, y, q)   is the edge nearer than q? (K: the outline's box – the houses of a village are far from nearly every place)
  //   drin(x, y)     is it inside, or on the edge? aus(x, y): not even in its box. Then nothing is measured: a balance asks that of every place for some ten thousand spots
  const BUND = 8; // so many sides have a box together: those farther off than the side that was nearest last time are not asked
  function rand(P) {
    const n = P.length,
      A = new Float64Array(n * 5),
      K = GBFORM.kasten(P),
      B = new Float64Array(ceil(n / BUND) * 4).map((_, i) => (i % 2 ? -1e18 : 1e18));
    for (let i = 0; i < n; i++) {
      const [x, y] = P[i],
        [u, v] = P[(i + 1) % n],
        b = floor(i / BUND) * 4;
      A.set([x, y, u - x, v - y, 1 / ((u - x) * (u - x) + (v - y) * (v - y) || 1e-12)], i * 5);
      for (const q of [x, x + (u - x)]) ((B[b] = min(B[b], q)), (B[b + 1] = max(B[b + 1], q)));
      for (const q of [y, y + (v - y)]) ((B[b + 2] = min(B[b + 2], q)), (B[b + 3] = max(B[b + 3], q)));
    }
    const nah = (x, y, q) => x > K[0] - q && x < K[1] + q && y > K[2] - q && y < K[3] + q && abs(an(x, y)) < q,
      haar = q => q * (1 + 1e-9) + 1e-12; // (two ways of rounding must not hide a side)
    const aus = (x, y) => x < K[0] - 1e-6 || x > K[1] + 1e-6 || y < K[2] - 1e-6 || y > K[3] + 1e-6,
      drin = (x, y) => !aus(x, y) && an(x, y) >= 0;
    const R = { x: 0, y: 0, i: 0, an, nah, aus, drin, K }; // (i: the side it lies on)
    let X = NaN, // (most places are asked for twice in a row: is the edge near, and how high is it there)
      Y = NaN,
      D = 0;
    function an(x, y) {
      if (x === X && y === Y) return D;
      let g = 1e18,
        c = false,
        weit = haar((A[R.i * 5] - x) ** 2 + (A[R.i * 5 + 1] - y) ** 2);
      for (let b = 0, i = 0; b < B.length; b += 4) {
        const ende = min(n * 5, i + BUND * 5),
          u = x < B[b] ? B[b] - x : x > B[b + 1] ? x - B[b + 1] : 0,
          v = y < B[b + 2] ? B[b + 2] - y : y > B[b + 3] ? y - B[b + 3] : 0;
        // (nor does a line from the place to the east cross them)
        if (u * u + v * v > weit && (y < B[b + 2] || y >= B[b + 3] || x > B[b + 1] + 1e-6)) {
          i = ende;
          continue;
        }
        for (; i < ende; i += 5) {
          const ax = A[i],
            ay = A[i + 1],
            dx = A[i + 2],
            dy = A[i + 3],
            t = ((x - ax) * dx + (y - ay) * dy) * A[i + 4],
            w = t < 0 ? 0 : t > 1 ? 1 : t,
            ex = ax + dx * w,
            ey = ay + dy * w,
            q = (ex - x) * (ex - x) + (ey - y) * (ey - y);
          if (q < g) {
            g = q;
            weit = min(weit, haar(q));
            R.x = ex;
            R.y = ey;
            R.i = i / 5;
          }
          if (ay > y !== ay + dy > y && x < (dx * (y - ay)) / dy + ax) c = !c;
        }
      }
      ((X = x), (Y = y));
      return (D = c ? sqrt(g) : -sqrt(g));
    }
    return R;
  }
  const weiter = (K, r) => [K[0] - r, K[1] + r, K[2] - r, K[3] + r];
  // the points of a grid over a box, each the middle of its cell
  function raster(K, q, f) {
    const nx = max(1, ceil((K[1] - K[0]) / q)),
      ny = max(1, ceil((K[3] - K[2]) / q)),
      dx = (K[1] - K[0]) / nx,
      dy = (K[3] - K[2]) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f(K[0] + (i + 0.5) * dx, K[2] + (j + 0.5) * dy);
    return dx * dy;
  }
  // the plane that lies best in the ground under an outline: its fall
  function trend(P, R, vor) {
    const M = GBFORM.mitte(P),
      K = GBFORM.kasten(P);
    let xx = 0,
      xy = 0,
      yy = 0,
      xz = 0,
      yz = 0,
      z = 0,
      sx = 0,
      sy = 0,
      n = 0;
    raster(K, max(0.2, sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 900)), (x, y) => {
      if (R.an(x, y) < 0) return;
      const u = x - M[0],
        v = y - M[1],
        h = vor(x, y);
      ((xx += u * u), (xy += u * v), (yy += v * v), (xz += u * h), (yz += v * h));
      ((z += h), (sx += u), (sy += v), n++);
    });
    if (n < 3) return [0, 0];
    ((xx -= (sx * sx) / n), (xy -= (sx * sy) / n), (yy -= (sy * sy) / n), (xz -= (sx * z) / n), (yz -= (sy * z) / n));
    const d = xx * yy - xy * xy;
    return abs(d) < 1e-9 ? [0, 0] : [(xz * yy - yz * xy) / d, (yz * xx - xz * xy) / d];
  }

  // ---------------- one work ----------------
  // each gives { kasten: outside of it nothing changes, nach(x, y, p, s): the height where it was p; s: how far beyond the outline a wall's step is taken }
  const weichMax = (a, b, k) => {
      const h = max(k - abs(a - b), 0);
      return max(a, b) + (k > 0 ? (h * h) / (4 * k) : 0);
    },
    weichMin = (a, b, k) => -weichMax(-a, -b, k);
  function eben(E, vor) {
    const P = links(schlank(E.P)),
      R = rand(P),
      M = GBFORM.mitte(P),
      K = GBFORM.kasten(P),
      n = E.n || 2,
      tal = E.tal === 'mauer',
      berg = E.berg === 'mauer';
    let [gx, gy] = E.gef || [0, 0];
    if (E.fall) {
      const [a, b] = trend(P, R, vor),
        l = hypot(a, b);
      // so many in a hundred down the hill (on level ground: to the front of the thing), or as the land falls
      if (E.fall === 'hang') [gx, gy] = [a, b];
      else if (l > 0.004) [gx, gy] = [(a / l) * E.fall, (b / l) * E.fall];
      else if (E.vorn) [gx, gy] = [-E.vorn[0] * E.fall, -E.vorn[1] * E.fall];
    }
    const an = (x, y) => gx * (x - M[0]) + gy * (y - M[1]),
      // the height at a place d metres from the outline, whose nearest point lies e above the level's middle
      hoehe = (z, d, p, s) => {
        if (d >= 0) return z;
        const a = -d;
        if (p < z ? tal : berg) return a < s ? z : p;
        if (a >= WEIT) return p;
        const g = (sqrt(a * a + KANTE * KANTE) - KANTE) / n,
          k = min(FUSS, g),
          h = p < z ? weichMax(p, z - g, k) : weichMin(p, z + g, k);
        return a > WEIT - AUS ? p + ((h - p) * (WEIT - a)) / AUS : h;
      };
    const W = Object.assign({}, E, {
      P,
      n,
      tal: tal ? 'mauer' : 'boeschung',
      berg: berg ? 'mauer' : 'boeschung',
      gef: [gx, gy],
      R,
    });
    const reicht = z => {
      let r = 0.75;
      for (; r < WEIT; r = min(WEIT, r * 1.4))
        if (
          !amRand(
            weiter(K, r),
            (x, y) => abs(hoehe(z + (R.an(x, y), an(R.x, R.y)), R.an(x, y), vor(x, y), 0) - vor(x, y)) > 1e-4
          )
        )
          break;
      return r;
    };
    W.z = Number.isFinite(E.z) ? E.z : stufe() + (E.dz || 0);
    const r = reicht(W.z);
    W.kasten = weiter(K, r + 0.1);
    W.endlos =
      r >= WEIT - AUS &&
      amRand(
        weiter(K, WEIT - AUS),
        (x, y) => abs(hoehe(W.z + (R.an(x, y), an(R.x, R.y)), R.an(x, y), vor(x, y), 0) - vor(x, y)) > 0.02
      );
    W.stand = (x, y) => W.z + an(x, y);
    W.nach = (x, y, p, s = 0) => {
      const d = R.an(x, y);
      return hoehe(W.z + (d >= 0 ? an(x, y) : an(R.x, R.y)), d, p, s);
    };
    return W;
    function stufe() {
      let lo = 1e9,
        hi = -1e9;
      const probe = (x, y) => {
        const h = vor(x, y) - an(x, y);
        lo = min(lo, h);
        hi = max(hi, h);
      };
      for (const q of dicht(P, 0.5)) probe(q[0], q[1]);
      raster(K, max(0.3, sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 600)), (x, y) => R.an(x, y) >= 0 && probe(x, y));
      if (E.stufe === 'oben') return hi;
      if (E.stufe === 'unten') return lo;
      // balanced: the sum of all changes is none; it grows with the height, so halving finds it. The banks' reach follows from the height itself
      let z = (lo + hi) / 2;
      for (let mal = 0, r0 = 0; mal < 4; mal++) {
        const r = reicht(z);
        if (r <= r0) break;
        r0 = r;
        const D = [],
          Z = [],
          V = [],
          B = weiter(K, r);
        raster(B, max(0.08, sqrt(((B[1] - B[0]) * (B[3] - B[2])) / 9000)), (x, y) => {
          const d = R.an(x, y);
          D.push(d);
          Z.push(d >= 0 ? an(x, y) : an(R.x, R.y));
          V.push(vor(x, y));
        });
        let a = lo - 0.01,
          b = hi + 0.01;
        for (let i = 0; i < 22; i++) {
          z = (a + b) / 2;
          let s = 0;
          for (let j = 0; j < D.length; j++) s += hoehe(z + Z[j], D[j], V[j], 0) - V[j];
          if (s > 0) b = z;
          else a = z;
        }
      }
      return z;
    }
  }
  function amRand(K, f) {
    const nx = ceil((K[1] - K[0]) / 0.4),
      ny = ceil((K[3] - K[2]) / 0.4);
    for (let i = 0; i <= nx; i++) for (const y of [K[2], K[3]]) if (f(K[0] + ((K[1] - K[0]) * i) / nx, y)) return true;
    for (let i = 0; i <= ny; i++) for (const x of [K[0], K[1]]) if (f(x, K[2] + ((K[3] - K[2]) * i) / ny)) return true;
    return false;
  }
  // a hollow. For the rain (sohle 'eben') it has a level rim, dug into the hill on one side, a dam on the other, so that it holds its water on any slope; a soft one follows the land
  function mulde(E, vor) {
    const n = E.n || 3,
      tief = E.tief || 0.3,
      // the smooth step is steepest in its middle, one and a half times its mean
      senke = d => tief * glatt(d / (1.5 * n * tief));
    if (E.sohle === 'eben') {
      const W = eben({ P: E.P, n: min(2, n) }, vor);
      return Object.assign({}, E, {
        P: W.P,
        n,
        R: W.R,
        saum: W.z,
        endlos: W.endlos,
        kasten: W.kasten,
        nach(x, y, p, s = 0) {
          const d = W.R.an(x, y);
          return d <= 0 ? W.nach(x, y, p, s) : W.z - senke(d);
        },
      });
    }
    const P = links(schlank(E.P)),
      R = rand(P);
    return Object.assign({}, E, {
      P,
      n,
      R,
      saum: min(...dicht(P, 0.3).map(q => vor(q[0], q[1]))), // where the water would run over
      kasten: weiter(GBFORM.kasten(P), 0.05),
      nach(x, y, p) {
        const d = R.an(x, y);
        return d <= 0 ? p : p - senke(d);
      },
    });
  }
  // a way laid into the slope: level across, its ground that of formen_weg.js. Beside it a bank runs to the land; next to a stair, where the land lies more than a good foot higher or
  // lower, a low wall holds it. What lies on that ground – the stones – is formen_stufen.js's
  const WANGE = 0.35, // so much difference asks for a wall beside the steps
    LUFT = 0.1, // so much wider than the way is what is levelled, on both sides
    BANK = 1.5, // the banks beside it, 1 : n
    NEBEN = 4, // … end within this
    SCHULTER = 0.25; // so far beside it the ground still follows its treads, then runs smooth
  // the corners of a way: so far before and behind each a step would lie askew, narrow inside and wide outside → [[from, to] …] metres along it
  function absaetze(L, h) {
    const aus = [];
    for (let i = 1, s = 0; i < L.length - 1; i++) {
      const [a, b, c] = [L[i - 1], L[i], L[i + 1]];
      s += hypot(b[0] - a[0], b[1] - a[1]);
      const [u, v0] = [[b[0] - a[0], b[1] - a[1]], [c[0] - b[0], c[1] - b[1]]], // prettier-ignore
        w = abs(Math.atan2(u[0] * v0[1] - u[1] * v0[0], u[0] * v0[0] + u[1] * v0[1]));
      if (w < 0.38) continue; // (a bow: its steps lie like a fan)
      const t = h * Math.tan(min(w, 2.4) / 2) + 0.04,
        v = aus[aus.length - 1];
      if (v && s - t - v[1] < 0.6) v[1] = s + t;
      else aus.push([s - t, s + t]);
    }
    return aus;
  }
  // … and where another way joins it (wege: [{ L, b }]): there one steps aside
  function zweige(E, wege) {
    const gleich = L => abstand2(L[0], E.L[0]) + abstand2(L[L.length - 1], E.L[E.L.length - 1]) < 1e-6,
      lang = GBFORM.laenge(E.L),
      aus = [];
    for (const { L, b } of wege) {
      if (L.length < 2 || gleich(L)) continue;
      const h = b / 2 + LUFT;
      for (const q of [L[0], L[L.length - 1]]) {
        let [g, s] = [1e9, 0];
        for (let i = 1, bis = 0; i < E.L.length; i++) {
          const [a, c] = [E.L[i - 1], E.L[i]],
            [dx, dy] = [c[0] - a[0], c[1] - a[1]],
            l = hypot(dx, dy),
            t = klemm(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (l * l || 1), 0, 1),
            d = hypot(a[0] + dx * t - q[0], a[1] + dy * t - q[1]);
          if (d < g) [g, s] = [d, bis + t * l];
          bis += l;
        }
        if (g < E.b / 2 + 0.25 && s > h && s < lang - h) aus.push([s - h, s + h]);
      }
    }
    return aus;
  }
  const abstand2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  // both, one after the other: two that lie close together are one
  function ruhig(L) {
    const aus = [];
    for (const [a, b] of L.sort((p, q) => p[0] - q[0])) {
      const v = aus[aus.length - 1];
      if (v && a - v[1] < 0.6) v[1] = max(v[1], b);
      else aus.push([a, b]);
    }
    return aus;
  }
  function stufen(E, vor, vorige, alle) {
    const DS = 0.05,
      ort = FORMENWEG.ort(E.L),
      Q = [[E.L[0][0], E.L[0][1]]]; // its line every five centimetres
    for (let i = 1, rest = DS; i < E.L.length; i++) {
      const [a, b] = [E.L[i - 1], E.L[i]],
        l = hypot(b[0] - a[0], b[1] - a[1]);
      for (; rest <= l + 1e-9; rest += DS)
        Q.push([a[0] + ((b[0] - a[0]) * rest) / l, a[1] + ((b[1] - a[1]) * rest) / l]);
      rest -= l;
    }
    if (Q.length < 3) return Object.assign({}, E, { P: [], laeufe: [], stufen: [], frei: [], haengt: [0, 0], kasten: [0, 0, 0, 0], nach: (x, y, p) => p, stand: vor, wangen: () => [] }); // prettier-ignore
    const orte = vorige.filter(W => W.art === 'eben'),
      // (a way it branches off from keeps its ground and its steps: this one begins at its edge)
      wege = vorige.filter(W => W.art === 'stufen' && W.R),
      // (on the very edge of an area it is the area's height that counts)
      bei = q => orte.findLast(W => W.R.an(q[0], q[1]) > -1e-3) || wege.findLast(W => W.durch(q[0], q[1])),
      auf = Q.map(bei),
      // (a stair may have to be cut deeper into a place than the way is drawn: its line runs on there, at both ends)
      laenger = (a, b, W) => {
        const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          aus = [];
        for (let s = DS; W && W.art === 'eben' && s < 4; s += DS) {
          const q = [b[0] + ((b[0] - a[0]) * s) / l, b[1] + ((b[1] - a[1]) * s) / l];
          if (W.R.an(q[0], q[1]) < 0.3 || bei(q) !== W) break;
          aus.push(q);
        }
        return aus;
      },
      anfang = laenger(E.L[1], E.L[0], auf[0]).reverse(),
      ende = laenger(E.L[E.L.length - 2], E.L[E.L.length - 1], auf[Q.length - 1]);
    Q.unshift(...anfang);
    auf.unshift(...anfang.map(() => auf[0]));
    Q.push(...ende);
    auf.push(...ende.map(() => auf[auf.length - 1]));
    schraeg(Q, auf, E.b, DS, vor);
    const { frei, zu, schnitt, eng } = davor(Q, auf, E.b, DS, vor),
      // so much earlier than drawn it begins now
      vorn = anfang.length * DS,
      still = s => zu.some(([a, b]) => s > a && s < b),
      // a place it only grazes keeps its ground there, and its wall: so far along the way it is not on that place, nor near to it
      kaesten = orte.map(W => ({ W, K: GBFORM.kasten(W.P) })),
      streift = (x, y, s) => {
        const o = kaesten.findLast(({ W, K }) => x >= K[0] && x <= K[1] && y >= K[2] && y <= K[3] && W.R.an(x, y) > -1e-3); // prettier-ignore
        if (!o || schnitt.some(([a, b]) => s > a - 0.3 && s < b + 0.3)) return false;
        const k = ceil((E.b / 2 + 0.3) / DS),
          i = round(s / DS);
        for (let j = max(0, i - k); j <= min(auf.length - 1, i + k); j++) if (auf[j] === o.W) return false;
        return true;
      },
      G = FORMENWEG.lege(
        Q.map((q, i) => {
          if (auf[i]) return auf[i].stand(q[0], q[1]);
          // (where it is cut into a place that place is gone: it goes down at once)
          const e = schnitt.find(([a, b]) => i * DS >= a && i * DS <= b);
          return e ? e[2] : vor(q[0], q[1]);
        }),
        auf.map((W, i) => !!W || still(i * DS)),
        DS,
        ruhig([...absaetze(E.L, E.b / 2 + LUFT), ...zweige(E, alle)]).map(([a, b]) => [a + vorn, b + vorn])
      ),
      hb = E.b / 2 + LUFT,
      unterm = E.b / 2 + 0.01, // so far from its middle the ground lies hidden under the stones (formen_stufen.js UEBER: they are 2 cm wider than the way)
      P = links(
        schlank(
          GBFORM.band(
            Q.filter((_, i) => i % 6 === 0 || i === Q.length - 1),
            2 * hb
          ).P
        )
      ),
      R = rand(P),
      // … in few points, for the question how far along it a place lies
      K = [0];
    for (let i = 0; i < Q.length - 1;) {
      let j = i + 1;
      const gerade = e => {
        const l = hypot(Q[e][0] - Q[i][0], Q[e][1] - Q[i][1]) || 1;
        for (let k = i + 1; k < e; k++)
          if (abs((Q[e][0] - Q[i][0]) * (Q[k][1] - Q[i][1]) - (Q[e][1] - Q[i][1]) * (Q[k][0] - Q[i][0])) / l > 0.006) return false; // prettier-ignore
        return true;
      };
      while (j < Q.length - 1 && gerade(j + 1)) j++;
      K.push((i = j));
    }
    // (each piece: where it begins, its run, the square of its length, its first point and how many it has)
    const Z = Float64Array.from(
      K.slice(1).flatMap((j, k) => {
        const a = Q[K[k]],
          dx = Q[j][0] - a[0],
          dy = Q[j][1] - a[1];
        return [a[0], a[1], dx, dy, dx * dx + dy * dy || 1e-12, K[k], j - K[k]];
      })
    );
    let fern = 0; // … and how far from it
    function entlang(x, y) {
      let g = 1e18,
        s = 0;
      for (let k = 0; k < Z.length; k += 7) {
        const dx = Z[k + 2],
          dy = Z[k + 3],
          v = ((x - Z[k]) * dx + (y - Z[k + 1]) * dy) / Z[k + 4],
          t = v < 0 ? 0 : v > 1 ? 1 : v,
          ex = Z[k] + dx * t - x,
          ey = Z[k + 1] + dy * t - y,
          q = ex * ex + ey * ey;
        if (q < g) {
          g = q;
          s = (Z[k + 5] + Z[k + 6] * t) * DS;
        }
      }
      fern = sqrt(g);
      return s;
    }
    // ---- along its edge: how high the land lies there, and where a wall holds it ----
    const U = [],
      von = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9,
        [nx, ny] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
        z = max(1, ceil(l / 0.05));
      von.push({ j: U.length, z, l });
      for (let k = 0; k < z; k++) {
        const x = a[0] + ((b[0] - a[0]) * (k + 0.5)) / z,
          y = a[1] + ((b[1] - a[1]) * (k + 0.5)) / z,
          s = entlang(x, y),
          d = G.linie(s) - vor(x + nx * 0.15, y + ny * 0.15),
          treppe = G.treppen.some(t => s > t[0] - 0.05 && s < t[1] + 0.05),
          // (where the area it leaves has its own wall, that one holds the land)
          A = orte.find(W => {
            const o = W.R.an(x, y);
            return o < 0 && o > -(W.dick || 0.4) && (d > 0 ? W.tal : W.berg) === 'mauer';
          });
        U.push({
          x, y, nx, ny, s, d,
          kap: s < 0.02 || s > G.lang - 0.02 || still(s),
          da: A ? -A.R.an(x, y) - (A.dick || 0.4) + 0.05 : 1, // from here on (> 0) it has to be a wall of its own
          wand: '', bau: false, treppe,
        }); // prettier-ignore
      }
    });
    // (where it is cut into a place its sides stand upright, however low they are and whatever the rest of it has: paving does not run down a bank)
    const kerbe = s => schnitt.some(([a, b]) => s > a - 0.3 && s < b + 0.3);
    if (E.rand === 'mauer' || schnitt.length) {
      const n = U.length,
        geht = q => !q.kap && (kerbe(q.s) ? abs(q.d) >= 0.04 : E.rand === 'mauer' && abs(q.d) >= (q.treppe ? 0.08 : 0.25)), // prettier-ignore
        gleich = (a, b) => geht(a) && geht(b) && a.d > 0 === b.d > 0;
      let a0 = U.findIndex((q, j) => !gleich(U[(j + n - 1) % n], q));
      for (let k = 0, a = max(0, a0); k < n;) {
        const G0 = [];
        do G0.push(U[(a + k++) % n]);
        while (k < n && gleich(G0[G0.length - 1], U[(a + k) % n]));
        if (geht(G0[0]) && G0.some(q => kerbe(q.s) || abs(q.d) >= WANGE))
          for (const q of G0) {
            q.wand = q.d > 0 ? 'tal' : 'berg';
            q.bau = q.wand === 'berg' || q.da > 0;
          }
      }
    }
    const wandBei = () => {
      const v = von[R.i],
        t = hypot(R.x - P[R.i][0], R.y - P[R.i][1]) / v.l;
      return U[v.j + min(v.z - 1, floor(t * v.z))].wand;
    };
    function nach(x, y, p, s = 0) {
      // (what has to stand level stays so here, too: the bank beside a free stair ends where a third place begins)
      const dort = frei.length ? orte.findLast(W => W.R.drin(x, y)) : null;
      for (const q of frei) if (!dort || q.zwischen.includes(dort)) p = q.grund(x, y, p);
      const e = entlang(x, y);
      if (fern > hb + NEBEN || still(e)) return p;
      if (wege.some(W => W.durch(x, y))) return p;
      const d = R.an(x, y);
      if (d >= 0) return streift(x, y, e) ? p : fern > unterm ? G.hang(e) : G.boden(e);
      const a = -d,
        wand = wandBei(),
        w = entlang(R.x, R.y);
      // (what has to stand level stays so: a bank ends where a place begins, but for the stair that is cut into it)
      if (still(w) || (orte.some(W => W.R.drin(x, y)) && !schnitt.some(([a, b]) => w > a - 0.3 && w < b + 0.3)))
        return p;
      const z = wand || a < SCHULTER ? G.hang(w) + (wand ? 0 : ((G.linie(w) - G.hang(w)) * a) / SCHULTER) : G.linie(w);
      if (wand) return a < s ? z : p;
      if (a >= NEBEN) return p;
      const g = (sqrt(a * a + KANTE * KANTE) - KANTE) / BANK,
        k = min(FUSS, g),
        h = p < z ? weichMax(p, z - g, k) : weichMin(p, z + g, k);
      return a > NEBEN - 1 ? p + (h - p) * (NEBEN - a) : h;
    }
    const sprung = L => (x, y) => {
      if (x < W.kasten[0] || x > W.kasten[1] || y < W.kasten[2] || y > W.kasten[3]) return 1e9;
      const s = entlang(x, y);
      if (fern > hb + 0.6) return 1e9;
      let d = 1e9;
      for (const c of L) if (abs(s - c) < abs(d)) d = s - c;
      return d;
    };
    // the sides of its stones: metres outside of them, along the whole flight and a metre beyond (where the line ends no jump is near)
    const flanke = (x, y) => {
      if (x < W.kasten[0] || x > W.kasten[1] || y < W.kasten[2] || y > W.kasten[3]) return 1e9;
      const s = entlang(x, y);
      return fern < hb + 0.6 && G.laeufe.some(l => s > min(l.a, l.b) - 1 && s < max(l.a, l.b) + 1)
        ? fern - unterm
        : 1e9;
    };
    // the walls beside its steps, as mauern() gives them
    function wangen(drin) {
      const aus = [],
        n = U.length,
        T = U.map(q => {
          if (!q.bau || drin(q.x + q.nx * 0.2, q.y + q.ny * 0.2)) return null;
          const z = G.linie(q.s),
            dick = E.dick || 0.4,
            p = vor(q.x + q.nx * dick, q.y + q.ny * dick);
          // (its top lies a hand over the line through the feet of the steps: their stones end on it)
          return q.wand === 'tal'
            ? p < z
              ? [q.x, q.y, p, z + 0.09]
              : null
            : p > z
              ? [q.x, q.y, z - UNTEN, p + 0.05]
              : null;
        }),
        a = T.findIndex((t, j) => !t !== !T[(j + n - 1) % n] || (t && U[j].wand !== U[(j + n - 1) % n].wand));
      if (a < 0) return aus;
      for (let k = 0; k < n;) {
        const p = [],
          seite = U[(a + k) % n].wand,
          da = !!T[(a + k) % n];
        while (k < n && !!T[(a + k) % n] === da && U[(a + k) % n].wand === seite) {
          if (da) p.push(T[(a + k) % n]);
          k++;
        }
        if (p.length > 5) aus.push(lauf(seite, p, false));
      }
      return aus;
    }
    const W = Object.assign({}, E, {
      P,
      R,
      G,
      eng: G.eng || eng,
      vorn,
      laeufe: G.laeufe.map(l => ({ ...l, a: l.a - vorn, b: l.b - vorn })),
      frei,
      schnitt: schnitt.map(([a, b, z]) => ({ a: a - vorn, b: b - vorn, z })), // (where it is cut into the upper place)
      stufen: [
        ...G.stufen.map(q => {
          const { x, y, u } = ort(q.s - vorn);
          return Object.assign({ x, y, u: [u[0] * q.dir, u[1] * q.dir] }, q, { s: q.s - vorn });
        }),
        ...frei.flatMap(q =>
          FORMENWEG.stufen({ a: 0, b: q.n * q.l, n: q.n, z: q.z, u: q.fuss, f: 0 }).map(t =>
            Object.assign({ x: q.x + q.u[0] * t.s, y: q.y + q.u[1] * t.s, u: q.u, frei: true }, t)
          )
        ),
      ],
      // does it go through here (a wall opens) – not where its steps stand before that wall
      tritt: (x, y) => frei.some(q => q.tritt(x, y)),
      // so far it lies off the land at both ends, where it ends on open land
      haengt: [0, Q.length - 1].map(i => (auf[i] || still(i * DS) ? 0 : G.linie(i * DS) - vor(...Q[i]))),
      durch: (x, y) => {
        if (R.aus(x, y) || R.an(x, y) <= 0) return frei.some(q => q.durch(x, y));
        const s = entlang(x, y);
        return (!still(s) && !streift(x, y, s)) || frei.some(q => q.durch(x, y));
      },
      wand: U.some(q => q.wand),
      stand: (x, y) => G.linie(entlang(x, y)),
      // where the ground jumps under its stones: first the sides of the stones, for under them it lies lower than beside them; then metres along the way to the nearest
      // jump – every second one by itself, so no triangle meets two of them
      kanten: (G.spruenge.length ? [flanke] : [])
        .concat(
          [0, 1]
            .map(k => G.spruenge.filter((_, i) => i % 2 === k))
            .filter(L => L.length)
            .map(sprung)
        ) // prettier-ignore
        .map(an => ({ R: { an }, s: 0, wand: true, leiste: 1 })),
      nach,
      wangen,
    });
    // outside of this box nothing changes
    let r = 0.5;
    const B = GBFORM.kasten([...P, ...frei.flatMap(q => q.ecken)]);
    for (; r < NEBEN; r = min(NEBEN, r * 1.4))
      if (!amRand(weiter(B, r), (x, y) => abs(nach(x, y, vor(x, y)) - vor(x, y)) > 1e-4)) break;
    W.kasten = weiter(B, r + 0.05);
    return W;
  }
  // where a way comes in askew one of its sides lies on the level place before its middle does. From there on it is as high as the place over its whole width, or the edge of the
  // place, a wall even, would run across half of it. Only as far as there is room left for the steps before it
  function schraeg(Q, auf, b, DS, vor) {
    const n = Q.length,
      mitte = auf.slice(),
      seite = (j, W) => {
        const [a, c] = [Q[max(0, j - 2)], Q[min(n - 1, j + 2)]],
          l = hypot(c[0] - a[0], c[1] - a[1]) || 1,
          t = (b / 2 - 0.02) / l,
          [nx, ny] = [-(c[1] - a[1]) * t, (c[0] - a[0]) * t];
        return W.R.an(Q[j][0] + nx, Q[j][1] + ny) > 0.03 || W.R.an(Q[j][0] - nx, Q[j][1] - ny) > 0.03;
      };
    for (const v of [1, -1])
      for (let i = 0; i < n; i++) {
        const W = mitte[i];
        if (!W || W.art !== 'eben' || !Q[i - v] || mitte[i - v]) continue;
        // (a way that turns in at last has run along the edge before that)
        let m = 0;
        for (let k = 1; k * DS < 2.5 && Q[i - v * k] && !auf[i - v * k]; k++) if (seite(i - v * k, W)) m = k;
        const z = W.stand(...Q[i]),
          // (to what comes next, or down to the land and to its end)
          platz = k => {
            let trifft = false,
              g = i - v * (k + 1),
              d = 0;
            for (; Q[g] && !auf[g]; g -= v) if (abs(vor(...Q[g]) - z) <= 0.45 * (d += DS)) trifft = true;
            const ziel = auf[g] ? auf[g].stand(...Q[g]) : d ? vor(...Q[g + v]) : z;
            return (!!auf[g] || trifft) && abs(ziel - z) <= 0.45 * d;
          };
        while (m > 1 && !platz(m)) m = floor(m * 0.7);
        if (m > 1) for (let k = 1; k <= m; k++) auf[i - v * k] = W;
      }
  }
  // two level places so near each other that no stair finds room between them: it stands on the lower one, straight before the wall of the upper, which is its topmost step. Where the
  // lower one is too small the stair is cut into the upper: that one then counts as land as far as the stair needs it (auf changes). The same before the wall that holds the land
  // above a place dug into the slope, when the way comes down over that land from near by → { frei, zu: [[s0, s1] …] here the way itself does nothing to the ground, schnitt: here it is cut into a place, eng }
  const LANDUNG = 0.6; // so much of the lower place stays free before the last step
  function davor(Q, auf, b, DS, vor) {
    const frei = [],
      zu = [],
      schnitt = [],
      n = Q.length,
      L = []; // the way by what it lies on: [{ W, a, b }], W null: open land
    let eng = false;
    for (let i = 0; i < n; i++) {
      const W = auf[i] || null;
      if (L.length && L[L.length - 1].W === W) L[L.length - 1].b = i;
      else L.push({ W, a: i, b: i });
    }
    const mitte = q => (q.a ? (q.b < n - 1 ? ((q.a + q.b) / 2) * DS : 1e9) : -1),
      eben = q => !!q.W && q.W.art === 'eben';
    for (let i = 0; i < L.length; i++) {
      // A and what the way comes to next; between them open land, or nothing
      const A = L[i],
        B = !A.W || (L[i + 1] && !L[i + 1].W && L[i + 2]) ? L[i + (A.W ? 2 : 1)] : L[i + 1];
      if (!B || (!A.W && i) || (!eben(A) && !eben(B))) continue;
      const land = [A, B].find(q => !q.W), // the way begins or ends on open land
        [ja, jb] = [A.W ? A.b : A.a, B.W ? B.a : B.b],
        z = (q, j) => (q.W ? q.W.stand(...Q[j]) : vor(...Q[j])),
        [zA, zB] = [z(A, ja), z(B, jb)],
        H = abs(zA - zB),
        l = (jb - ja) * DS;
      // (from place to place it leads straight up the land as long as its steps are 17 cm high and 29 deep: better than to dig a stair down to the lower one)
      if (H < 0.08 || H <= (land ? FORMENWEG.MASS.STEIL : 0.59) * l) continue;
      const [O, T, jo, jt] = zA > zB ? [A, B, ja, jb] : [B, A, jb, ja],
        r = [Q[jt][0] - Q[jo][0], Q[jt][1] - Q[jo][1]];
      if (eben(T) && T.W.berg === 'mauer' && !(eben(O) && O.W.tal === 'mauer')) {
        const q = treppe(T.W, T.W, Q[jt], r, b, 0, 0, vor);
        if (q) {
          q.zwischen = [T.W];
          const dick = (T.W.dick || 0.4) + 0.06,
            dir = jo > jt ? 1 : -1;
          let j = jt;
          while (j !== jo && T.W.R.an(...Q[j + dir]) > -dick) j += dir;
          frei.push(q);
          zu.push(dir > 0 ? [mitte(T), (j + 0.5) * DS] : [(j - 0.5) * DS, mitte(T)]);
          continue;
        }
      }
      if (eben(T)) {
        if (land) continue;
        const q = treppe(O.W, T.W, Q[jo], r, b, H, l);
        if (q) {
          q.zwischen = [O.W, T.W];
          if (q.n) frei.push(q);
          zu.push([mitte(A), mitte(B)]);
          continue;
        }
      }
      // … into the upper one, as long as something of it is left. The same where the way ends on open land before a stair from the place has come down to it
      // (from place to place a hair steeper than linie() lets a way run down to the land: so it leads straight from one to the other)
      const { STEIL } = FORMENWEG.MASS,
        k = land ? ceil((H / STEIL - l) / DS) + 1 : floor((H / (1.01 * STEIL) - l) / DS),
        da = O.b - O.a,
        weit = min(k, da - 1),
        dir = jo > jt ? 1 : -1;
      // (what one step overcomes needs no room)
      if (!land && H > 0.19 && (!eben(O) || k * DS + 0.8 > da * DS)) eng = true;
      if (!eben(O) || (land && k * DS + 0.8 > da * DS)) continue;
      for (let m = 0; m < weit; m++) auf[jo + dir * m] = null;
      schnitt.push([min(jo, jo + dir * (weit - 1)) * DS - 1e-6, max(jo, jo + dir * (weit - 1)) * DS + 1e-6, min(zA, zB)]); // prettier-ignore
    }
    return { frei, zu, schnitt, eng };
  }
  // the stair itself: straight before the edge of O where the way leaves it at p for T, as wide as the way. O === T: before the wall that holds the land (vor) above T
  function treppe(O, T, p, r, b, H, l, vor) {
    const innen = O === T,
      wand = innen || O.tal === 'mauer',
      dick = wand && !innen ? (O.dick || 0.4) + SAUM : 0,
      hin = innen ? -1 : 1,
      n = O.P.length,
      S = [0];
    for (let i = 0; i < n; i++) S.push(S[i] + hypot(O.P[(i + 1) % n][0] - O.P[i][0], O.P[(i + 1) % n][1] - O.P[i][1]));
    const rund = S[n],
      bei = s => {
        const v = ((s % rund) + rund) % rund;
        let i = 0;
        while (i < n - 1 && S[i + 1] <= v) i++;
        const [a, c] = [O.P[i], O.P[(i + 1) % n]],
          t = (v - S[i]) / (S[i + 1] - S[i] || 1);
        return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t];
      };
    O.R.an(p[0], p[1]);
    const s0 = S[O.R.i] + hypot(O.R.x - O.P[O.R.i][0], O.R.y - O.P[O.R.i][1]);
    let gut = null;
    // the piece of its edge nearest to the way that is straight enough and looks towards the lower place
    for (let m = 0; m <= 10 && !gut; m++)
      for (const v of m ? [m * 0.1, -m * 0.1] : [0]) {
        const [a, c] = [bei(s0 + v - b / 2), bei(s0 + v + b / 2)],
          w = hypot(c[0] - a[0], c[1] - a[1]),
          u = [(hin * (c[1] - a[1])) / (w || 1), (-hin * (c[0] - a[0])) / (w || 1)];
        if (w < 0.94 * b || u[0] * r[0] + u[1] * r[1] < 0) continue;
        let [tief, weit] = [0, 0];
        for (let e = -5; e <= 5; e++) {
          const g = bei(s0 + v + (e * b) / 10),
            d = (g[0] - a[0]) * u[0] + (g[1] - a[1]) * u[1];
          tief = min(tief, d);
          weit = max(weit, d);
        }
        if (weit - tief > 0.15) continue;
        const x = (a[0] + c[0]) / 2 + u[0] * (dick + tief),
          y = (a[1] + c[1]) / 2 + u[1] * (dick + tief),
          im = s =>
            [-0.45, 0, 0.45].every(e => T.R.an(x + u[0] * s - u[1] * e * b, y + u[1] * s + u[0] * e * b) > -0.02);
        let an = 0;
        while (an < l + 0.6 && !im(an)) an += 0.05;
        if (!im(an)) continue;
        let platz = an;
        while (platz < 8 && im(platz + 0.05)) platz += 0.05;
        const oben = innen ? vor(x - u[0] * (O.dick || 0.4), y - u[1] * (O.dick || 0.4)) - T.stand(x, y) : H,
          e = oben > 0.08 ? FORMENWEG.davor(oben, platz - LANDUNG, wand) : null;
        if (e && !gut) gut = { x, y, u, an, wand, e };
      }
    if (!gut) return null;
    const { x, y, u, an, e } = gut,
      fuss = T.stand(x + u[0] * (an + 0.02), y + u[1] * (an + 0.02)),
      hb = b / 2 + LUFT,
      lang = e.n * e.l,
      quer = (px, py) => [(px - x) * u[0] + (py - y) * u[1], -(px - x) * u[1] + (py - y) * u[0]];
    return {
      x,
      y,
      u,
      b,
      n: e.n,
      l: e.l,
      z: fuss + e.n * e.h,
      fuss,
      ecken: [[-0.1, -hb], [lang, -hb], [lang, hb], [-0.1, hb]].map(([s, v]) => [x + u[0] * s - u[1] * v, y + u[1] * s + u[0] * v]), // prettier-ignore
      durch(px, py) {
        const [s, v] = quer(px, py);
        return !innen && s > 0 && s < max(an + 0.1, lang) && abs(v) < hb;
      },
      // here one steps over the wall that holds the land: it ends flush with it
      tritt(px, py) {
        const [s, v] = quer(px, py);
        return innen && abs(s) < 0.15 && abs(v) < b / 2 + 0.02;
      },
      // between the wall and the lower place the ground is that of the lower place, beside it a bank
      grund(px, py, h) {
        if (an < 0.03) return h;
        const [s, v] = quer(px, py),
          a = abs(v) - hb;
        if (s < -0.02 || s > an + 0.02 || a > NEBEN) return h;
        const d = max(0, a) / BANK;
        return h > fuss ? min(h, fuss + d) : max(h, fuss - d);
      },
    };
  }
  function lauf(seite, p, zu) {
    let lang = 0;
    for (let j = zu ? 0 : 1; j < p.length; j++)
      lang += hypot(p[j][0] - p[(j + p.length - 1) % p.length][0], p[j][1] - p[(j + p.length - 1) % p.length][1]);
    return { seite, p, zu, lang, hoch: max(...p.map(q => q[3] - q[2])) };
  }
  // the points of an outline no further apart than q, its corners among them
  function dicht(P, q) {
    const Q = [];
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / q - 1e-9));
      for (let j = 0; j < n; j++) Q.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
    });
    return Q;
  }

  // ---------------- one after another ----------------
  // o.bleibt: houses, the ground under them stays; o.wege: all ways [{ L, b }], if there are others than those with steps
  // o.merke = merke(): for whoever lays the same works several times over one ground, with others after them (the design engine does it four times for each garden): a work that is the
  // same again, on the same ones before it, is not measured anew. Nobody may write into the works then
  const merke = () => ({ grund: null, haeuser: '', L: [] });
  function kette(L, grund, o = {}) {
    const werke = [],
      wege0 = o.wege || L.filter(E => E.art === 'stufen'),
      fest = (o.bleibt || []).filter(P => P && P.length > 2).map(P => ({ R: rand(schlank(P)), K: GBFORM.kasten(P) })),
      // s: the drawn step at a house lies that far inside its wall
      imHaus = (x, y, s, F = fest) =>
        F.some(({ R, K }) => x > K[0] && x < K[1] && y > K[2] && y < K[3] && R.an(x, y) > s),
      // (of all houses of a village those a box touches)
      nahe = (B, q = 0) => fest.filter(({ K }) => K[0] < B[1] + q && K[1] > B[0] - q && K[2] < B[3] + q && K[3] > B[2] - q); // prettier-ignore
    // the heights after the first i works. Mounds that run into one another are one land, the higher one shows
    // (auch: also those before the last of them, in ohne – whoever wants both gets them for one way through)
    let ohne = 0;
    const haeuserBei = i => [...new Set(werke.slice(0, i).flatMap(W => nahe(W.kasten)))];
    const nach = i => {
      const F = haeuserBei(i),
        F0 = haeuserBei(max(0, i - 1));
      return (x, y, s = 0, auch = false) => {
        const g = grund(x, y);
        let h = g,
          b = g,
          v = g;
        for (let j = 0; j < i; j++) {
          const W = werke[j],
            K = W.kasten;
          v = h;
          if (x < K[0] || x > K[1] || y < K[2] || y > K[3]) continue;
          if (W.art === 'huegel') h = max(h, b + max(0, W.auf(x, y)));
          else b = h = W.nach(x, y, h, s);
        }
        if (auch) ohne = F0.length && imHaus(x, y, s, F0) ? g : v;
        return F.length && imHaus(x, y, s, F) ? g : h;
      };
    };
    const M = o.merke,
      haeuser = M && JSON.stringify(o.bleibt || []);
    if (M && (M.grund !== grund || M.haeuser !== haeuser)) Object.assign(M, { grund, haeuser, L: [] });
    for (const E of L) {
      const i = werke.length,
        // (a hill says its height itself, in a function: nothing to compare)
        k = M && !E.auf ? JSON.stringify(E.art === 'stufen' ? [E, wege0] : E) : null;
      if (k && M.L[i] && M.L[i].k === k) {
        werke.push(M.L[i].W);
        continue;
      }
      const W =
        E.art === 'eben'
          ? eben(E, nach(i))
          : E.art === 'mulde'
            ? mulde(E, nach(i))
            : E.art === 'stufen'
              ? stufen(E, nach(i), werke.slice(), wege0)
              : Object.assign({}, E);
      werke.push(W);
      // (what came after it then lay on something else)
      if (M) M.L.splice(i, Infinity, { k, W });
    }
    const hoehe = nach(werke.length),
      mauer = W => (W.art === 'eben' && (W.tal === 'mauer' || W.berg === 'mauer')) || (W.art === 'stufen' && W.wand),
      wege = werke.filter(W => W.art === 'stufen' && W.P.length);
    function bilanz(i) {
      const alle = i === undefined,
        N = alle ? werke : [werke[i]],
        dann = alle ? hoehe : nach(i + 1),
        B = { ab: 0, auf: 0, tief: 0, hoch: 0, flaeche: 0, wasser: 0 };
      if (!N.length) return B;
      const K = N.reduce(
          (k, W) => [min(k[0], W.kasten[0]), max(k[1], W.kasten[1]), min(k[2], W.kasten[2]), max(k[3], W.kasten[3])],
          [1e9, -1e9, 1e9, -1e9]
        ),
        q = klemm(sqrt(((K[1] - K[0]) * (K[3] - K[2])) / 12000), 0.04, 0.5),
        M = N.filter(mauer),
        H = nahe(K, q),
        saum = alle || N[0].art !== 'mulde' ? null : N[0].saum;
      const punkt = (x, y, a) => {
        const h = dann(x, y, 0, !alle),
          d = h - (alle ? grund(x, y) : ohne);
        if (d > 0) B.auf += d * a;
        else B.ab -= d * a;
        if (abs(d) > 0.005) B.flaeche += a;
        B.tief = max(B.tief, -d);
        B.hoch = max(B.hoch, d);
        if (saum !== null && N[0].R.an(x, y) > 0) B.wasser += max(0, saum - h) * a;
      };
      // … along a wall, where the height jumps, finer
      raster(K, q, (x, y) => {
        if (!M.some(W => W.R.nah(x, y, q)) && !H.some(({ R }) => R.nah(x, y, q))) return punkt(x, y, 1);
        for (let a = 0; a < 4; a++)
          for (let b = 0; b < 4; b++) punkt(x + ((a + 0.5) / 4 - 0.5) * q, y + ((b + 0.5) / 4 - 0.5) * q, 1 / 16);
      });
      const A = ((K[1] - K[0]) / max(1, ceil((K[1] - K[0]) / q))) * ((K[3] - K[2]) / max(1, ceil((K[3] - K[2]) / q)));
      for (const k of ['ab', 'auf', 'flaeche', 'wasser']) B[k] *= A;
      return B;
    }
    // the walls of a level area: where the land outside stands lower or higher than its edge
    function mauern(i) {
      const W = werke[i];
      if (!mauer(W)) return [];
      if (W.art === 'stufen')
        return W.wangen((x, y) => (fest.length && imHaus(x, y, 0)) || wege.some(w => w !== W && w.durch(x, y)));
      const dick = W.dick || 0.4,
        n = W.P.length,
        Q = [];
      W.P.forEach((b, k) => {
        const a = W.P[(k + n - 1) % n],
          c = W.P[(k + 1) % n],
          l = hypot(c[0] - b[0], c[1] - b[1]) || 1,
          m = hypot(b[0] - a[0], b[1] - a[1]) || 1,
          // outwards: to the right of the way round; at a corner so far that both faces meet
          u = [(c[1] - b[1]) / l, -(c[0] - b[0]) / l],
          v = [(b[1] - a[1]) / m, -(b[0] - a[0]) / m],
          e = max(0.35, 1 + u[0] * v[0] + u[1] * v[1]),
          z = max(1, ceil(l / 0.3 - 1e-9));
        Q.push([b[0], b[1], (u[0] + v[0]) / e, (u[1] + v[1]) / e]);
        for (let j = 1; j < z; j++)
          Q.push([b[0] + ((c[0] - b[0]) * j) / z, b[1] + ((c[1] - b[1]) * j) / z, u[0], u[1]]);
      });
      // where a way with steps goes through the wall opens, to the centimetre
      const auf = (x, y) => wege.some(w => w.durch(x, y));
      for (let k = Q.length - 1; wege.length && k >= 0; k--) {
        const [a, b] = [Q[k], Q[(k + 1) % Q.length]],
          innen = auf(a[0], a[1]);
        if (innen === auf(b[0], b[1])) continue;
        let [l, h] = [0, 1];
        const bei = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (let j = 0; j < 12; j++) auf(...bei((l + h) / 2)) === innen ? (l = (l + h) / 2) : (h = (l + h) / 2);
        // (its own direction outwards is that of the side it lies on)
        Q.splice(k + 1, 0, [
          ...bei(innen ? h : l),
          ...(k + 1 < Q.length && hypot(b[2], b[3]) > 1.001 ? a : b).slice(2),
        ]);
      }
      const S = Q.map(([x, y, u, v]) => {
        if (wege.length && auf(x, y)) return null;
        // (what lies against it in the end: a place or the bank of a way that came later, too)
        const z = W.stand(x, y),
          p = hoehe(x + u * dick, y + v * dick);
        if (fest.length && imHaus(x + (u * dick) / 2, y + (v * dick) / 2, 0)) return null;
        if (W.tal === 'mauer' && p < z - SPUR) return { seite: 'tal', p: [x, y, p, z] };
        if (W.berg === 'mauer' && p > z + SPUR)
          return { seite: 'berg', p: [x, y, z, p + (wege.some(w => w.tritt(x, y)) ? 0 : 0.05)] };
        return null;
      });
      const N = S.length,
        gleich = (a, b) => (a && a.seite) === (b && b.seite),
        von = S.findIndex((s, j) => !gleich(s, S[(j + N - 1) % N])),
        aus = [];
      if (von < 0)
        return S[0]
          ? [
              lauf(
                S[0].seite,
                S.map(s => s.p),
                true
              ),
            ]
          : [];
      for (let j = 0; j < N;) {
        const s = S[(von + j) % N],
          p = [];
        while (j < N && gleich(S[(von + j) % N], s)) {
          if (s) p.push(S[(von + j) % N].p);
          j++;
        }
        if (s && p.length > 1) aus.push(lauf(s.seite, p, false));
      }
      return aus;
    }
    // where the ground may jump: [{ R: an outline, s: how far outside of it the drawn step lies, wand: a wall stands there where the step is high enough, leiste: up to this height the ground closes the step itself }]
    const kanten = [
      ...werke.filter(mauer).map(W => ({ R: W.R, s: SAUM, wand: true })),
      ...fest.map(({ R }) => ({ R, s: -SAUM })),
      ...werke.flatMap(W => W.kanten || []),
    ];
    return { hoehe, nach, werke, bilanz, mauern, grund, kanten };
  }

  // ---------------- what is drawn ----------------
  // The cells of the net that change are drawn anew, o.fein times finer, with the very heights of the net at their edge: no gap, no line. Along a wall the triangles are cut,
  // level on this side, untouched on that one. o.neigung(x, y): the slope [dz/dx, dz/dy] the net is shaded with, beside the work the patch takes the same
  function flicken(N, K, o = {}) {
    const { n, schritt: s, weite } = N,
      halb = weite / 2,
      F = o.fein || 6,
      q = s / F,
      neigung = o.neigung || (() => [0, 0]),
      zelle = v => klemm(floor((v + halb) / s), 0, n - 1),
      an = new Uint8Array(n * n),
      zellen = [];
    let k0 = n,
      k1 = -1,
      j0 = n,
      j1 = -1;
    for (const { kasten: B } of K.werke) {
      if (B[0] > halb || B[1] < -halb || B[2] > halb || B[3] < -halb) continue;
      k0 = min(k0, zelle(B[0]));
      k1 = max(k1, zelle(B[1]));
      j0 = min(j0, zelle(B[2]));
      j1 = max(j1, zelle(B[3]));
    }
    // the fine grid over all of it; NaN: nobody asked yet
    const nx = max(0, (k1 - k0 + 1) * F + 1),
      ny = max(0, (j1 - j0 + 1) * F + 1),
      x0 = -halb + k0 * s,
      y0 = -halb + j0 * s,
      H = new Float32Array(nx * ny).fill(NaN),
      G = new Float32Array(nx * ny),
      X = i => x0 + i * q,
      Y = j => y0 + j * q,
      wert = (i, j) => {
        const e = j * nx + i;
        if (Number.isNaN(H[e])) {
          G[e] = N.hoehe(X(i), Y(j));
          H[e] = K.hoehe(X(i), Y(j), SAUM);
        }
        return H[e];
      };
    for (const { kasten: B } of K.werke) {
      if (B[0] > halb || B[1] < -halb || B[2] > halb || B[3] < -halb) continue;
      for (let j = zelle(B[2]); j <= zelle(B[3]); j++)
        for (let k = zelle(B[0]); k <= zelle(B[1]); k++) {
          if (an[j * n + k]) continue;
          let neu = false;
          for (let b = 0; b <= F && !neu; b++)
            for (let a = 0; a <= F && !neu; a++) {
              const i = (k - k0) * F + a,
                l = (j - j0) * F + b;
              neu = abs(wert(i, l) - G[l * nx + i]) > 4e-4;
            }
          if (neu) ((an[j * n + k] = 1), zellen.push(j * n + k));
        }
    }
    // what stays of the net: its triangles in all other cells (where a brook has its bed a cell has more than two, bau/bau_bett.js)
    let rest = N.ix;
    if (zellen.length) {
      rest = new Uint32Array(N.ix.length);
      let i = 0;
      for (let t = 0; t < N.ix.length; t += 3) {
        const [a, b, c] = [N.ix[t] * 3, N.ix[t + 1] * 3, N.ix[t + 2] * 3];
        if (
          an[zelle((N.pos[a + 1] + N.pos[b + 1] + N.pos[c + 1]) / 3) * n + zelle((N.pos[a] + N.pos[b] + N.pos[c]) / 3)]
        )
          continue;
        for (let k = 0; k < 3; k++) rest[i++] = N.ix[t + k];
      }
      rest = rest.slice(0, i);
    }

    const pos = [],
      nrm = [],
      ix = [],
      I = new Int32Array(nx * ny).fill(-1),
      schnitt = new Uint8Array(nx * ny),
      M = K.kanten,
      // (an outline farther away than d metres, by its box: a village has a hundred houses)
      fern = ({ K: k }, x, y, d) => !!k && (x < k[0] - d || x > k[1] + d || y < k[2] - d || y > k[3] + d),
      innen = (x, y) => K.werke.some(W => W.R && !fern(W.R, x, y, SAUM) && W.R.an(x, y) > -SAUM);
    // the slope at a place: that of the shaped ground where it was shaped, that of the net beside it. Across a wall the smaller of the two sides counts
    const diff = (l, m, r, h) => {
      const a = (m - l) / h,
        b = (r - m) / h;
      return abs(a - b) > 0.9 ? (abs(a) < abs(b) ? a : b) : (a + b) / 2;
    };
    function normale(x, y, gx, gy, w) {
      const [a, b] = w < 1 ? neigung(x, y) : [0, 0],
        u = a * (1 - w) + gx * w,
        v = b * (1 - w) + gy * w,
        l = hypot(u, v, 1);
      nrm.push(-u / l, -v / l, 1 / l);
    }
    function ecke(i, j) {
      const e = j * nx + i;
      if (I[e] >= 0) return I[e];
      const x = X(i),
        y = Y(j),
        h = wert(i, j),
        z = (a, b) => (a < 0 || b < 0 || a >= nx || b >= ny ? K.hoehe(x0 + a * q, y0 + b * q, SAUM) : wert(a, b)),
        d = (a, b) => (a < 0 || b < 0 || a >= nx || b >= ny ? 0 : abs(z(a, b) - G[b * nx + a])),
        w = innen(x, y) ? 1 : klemm(max(d(i, j), d(i - 1, j), d(i + 1, j), d(i, j - 1), d(i, j + 1)) / 0.04, 0, 1);
      pos.push(x, y, h);
      normale(x, y, w ? diff(z(i - 1, j), h, z(i + 1, j), q) : 0, w ? diff(z(i, j - 1), h, z(i, j + 1), q) : 0, w);
      return (I[e] = pos.length / 3 - 1);
    }
    // a triangle cut along a wall: each piece takes the heights of its own side, so its corners belong to it alone. A corner on the cut brings along where to ask ([x, y, there x, there y])
    function stueck(T) {
      const cx = (T[0][0] + T[1][0] + T[2][0]) / 3,
        cy = (T[0][1] + T[1][1] + T[2][1]) / 3,
        Z = T.map(([x, y, u = x + (cx - x) * 0.002, v = y + (cy - y) * 0.002]) => K.hoehe(u, v, SAUM)),
        d = (T[1][0] - T[0][0]) * (T[2][1] - T[0][1]) - (T[1][1] - T[0][1]) * (T[2][0] - T[0][0]);
      if (d < 1e-10) return;
      const gx = ((Z[1] - Z[0]) * (T[2][1] - T[0][1]) - (Z[2] - Z[0]) * (T[1][1] - T[0][1])) / d,
        gy = ((Z[2] - Z[0]) * (T[1][0] - T[0][0]) - (Z[1] - Z[0]) * (T[2][0] - T[0][0])) / d,
        w = innen(cx, cy) ? 1 : klemm(abs(Z[0] - N.hoehe(T[0][0], T[0][1])) / 0.04, 0, 1);
      T.forEach(([x, y], i) => {
        ix.push(pos.length / 3);
        pos.push(x, y, Z[i]);
        normale(x, y, gx, gy, w);
      });
    }
    // where the wall has run out (or none is needed) the low step has a side of its own, turned to the lower ground
    function kante(p, q, a, b, leiste = LEISTE) {
      const l = hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 1e-6) return;
      let u = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
      if (u[0] * (a[0] - p[0]) + u[1] * (a[1] - p[1]) < 0) u = [-u[0], -u[1]];
      // (each end asks a hair inside of its own piece: beside a stone the ground jumps on one side of that end only)
      const e = min(0.003, l / 3) / l,
        h = (P, Q, w) => K.hoehe(P[0] + (Q[0] - P[0]) * e + u[0] * w, P[1] + (Q[1] - P[1]) * e + u[1] * w, SAUM),
        A = [h(p, q, 0.002), h(q, p, 0.002)],
        B = [h(p, q, -0.002), h(q, p, -0.002)],
        d = max(abs(A[0] - B[0]), abs(A[1] - B[1]));
      if (d < 0.002 || d > leiste) return;
      const w = A[0] + A[1] < B[0] + B[1] ? 1 : -1, // to where it looks
        g = (q[1] - p[1]) * u[0] * w - (q[0] - p[0]) * u[1] * w > 0,
        [r, s, i, j] = g ? [p, q, 0, 1] : [q, p, 1, 0],
        E = [[...r, min(A[i], B[i])], [...s, min(A[j], B[j])], [...s, max(A[j], B[j])], [...r, max(A[i], B[i])]]; // prettier-ignore
      for (const k of [0, 1, 2, 0, 2, 3]) {
        ix.push(pos.length / 3);
        pos.push(...E[k]);
        normale(E[k][0], E[k][1], -0.6 * w * u[0], -0.6 * w * u[1], 1);
      }
    }
    // where the side a–b of a triangle meets the outline (u, v: the distances at its ends), as a corner of a's piece and of b's: each asks for its height a hair on its own side.
    // A straight guess hits it but where the outline turns close by
    function kreuzt({ R, s }, a, b, u, v) {
      let [l, r, t] = [0, 1, u / (u - v)];
      for (let i = 0; i < 24; i++) {
        const z = R.an(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) + s;
        if (abs(z) < 1e-5) break;
        if (z > 0 === u > 0) [l, u] = [t, z];
        else [r, v] = [t, z];
        t = i < 3 ? l + ((r - l) * u) / (u - v) : (l + r) / 2;
      }
      const e = 3e-4 / (hypot(b[0] - a[0], b[1] - a[1]) || 1),
        [ax, ay, bx, by] = [a[2] ?? a[0], a[3] ?? a[1], b[2] ?? b[0], b[3] ?? b[1]];
      return [max(t - e, 0), min(t + e, 1)].map(w => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        ax + (bx - ax) * w,
        ay + (by - ay) * w,
      ]);
    }
    // does the outline turn within the cell? The distance is no straight function of the place then
    function knickt({ R, s }, i, j) {
      const f = (a, b) => R.an(X(i + a), Y(j + b)) + s,
        [a, b, c, d] = [f(0, 0), f(1, 0), f(0, 1), f(1, 1)];
      return [
        [0.5, 0, (a + b) / 2],
        [0, 0.5, (a + c) / 2],
        [1, 0.5, (b + d) / 2],
        [0.5, 1, (c + d) / 2],
        [0.5, 0.5, (a + b + c + d) / 4],
      ].some(([x, y, z]) => abs(f(x, y) - z) > KNICK);
    }
    // (M: the outlines that may run through its cell)
    function teile(T, w, M) {
      if (w === M.length) return stueck(T);
      const f = T.map(([x, y, u = x, v = y]) => M[w].R.an(u, v) + M[w].s),
        i = [0, 1, 2].find(a => f[a] > 0 !== f[(a + 1) % 3] > 0 && f[a] > 0 !== f[(a + 2) % 3] > 0);
      if (i === undefined) return teile(T, w + 1, M);
      const [a, b, c] = [T[i], T[(i + 1) % 3], T[(i + 2) % 3]],
        [u, v, x] = [f[i], f[(i + 1) % 3], f[(i + 2) % 3]],
        [ab, ba] = kreuzt(M[w], a, b, u, v),
        [ac, ca] = kreuzt(M[w], a, c, u, x);
      if (M[w].wand) kante(ab.slice(0, 2), ac.slice(0, 2), a, b, M[w].leiste);
      teile([a, ab, ac], w + 1, M);
      teile([ba, b, c], w + 1, M);
      teile([ba, c, ca], w + 1, M);
    }
    for (const z of zellen) {
      const j = (floor(z / n) - j0) * F,
        k = ((z % n) - k0) * F;
      for (let b = j; b < j + F; b++)
        for (let a = k; a < k + F; a++) {
          const mx = X(a + 0.5),
            my = Y(b + 0.5);
          const nah = M.filter(W => !fern(W.R, mx, my, q * 0.75 + abs(W.s)) && abs(W.R.an(mx, my) + W.s) < q * 0.75);
          if (nah.length) {
            const hier = M.filter(W => !W.R.K || nah.includes(W));
            schnitt[b * nx + a] = 1;
            const f = nah.some(W => knickt(W, a, b)) ? 1 / TEILE : 1;
            for (let v = b; v < b + 1 - 1e-6; v += f)
              for (let u = a; u < a + 1 - 1e-6; u += f) {
                const [c, d, e, g] = [[X(u), Y(v)], [X(u + f), Y(v)], [X(u), Y(v + f)], [X(u + f), Y(v + f)]]; // prettier-ignore
                teile([c, d, g], 0, hier);
                teile([c, g, e], 0, hier);
              }
          } else {
            const c = ecke(a, b),
              d = ecke(a + 1, b),
              e = ecke(a, b + 1),
              g = ecke(a + 1, b + 1);
            ix.push(c, d, g, c, g, e);
          }
        }
    }
    const uv = new Float32Array((pos.length / 3) * 2);
    for (let i = 0; i < uv.length / 2; i++) uv.set([pos[i * 3] / weite + 0.5, pos[i * 3 + 1] / weite + 0.5], i * 2);
    // the height one stands on: that of the triangle drawn there
    function hoehe(x, y) {
      if (!zellen.length || !(x >= -halb && x <= halb && y >= -halb && y <= halb) || !an[zelle(y) * n + zelle(x)])
        return N.hoehe(x, y);
      const u = (x - x0) / q,
        v = (y - y0) / q,
        i = klemm(floor(u), 0, nx - 2),
        j = klemm(floor(v), 0, ny - 2),
        e = j * nx + i,
        a = u - i,
        b = v - j;
      if (schnitt[e]) return K.hoehe(x, y, SAUM);
      const c = H[e],
        g = H[e + nx + 1];
      return a >= b ? c + (H[e + 1] - c) * (a - b) + (g - c) * b : c + (H[e + nx] - c) * (b - a) + (g - c) * a;
    }
    return {
      pos: new Float32Array(pos),
      nrm: new Float32Array(nrm),
      uv,
      ix: new Uint32Array(ix),
      zellen,
      fein: F,
      rest,
      hoehe,
    };
  }

  // ---------------- the planned things that are earthworks ----------------
  const NEIG = { steil: 1.5, mittel: 2, flach: 3 },
    DICK = { trocken: 0.4, beton: 0.14, gabionen: 0.5, palisaden: 0.14 }; // how thick a wall is (formen_mauer.js)
  function werk(it) {
    const o = (it && it.o) || {},
      f = GBFORM.ok(o.f, it && it.typ === 'boden-stufen' ? 'linie' : 'flaeche'),
      zahl = (v, a, b, sonst) => (Number.isFinite(v) ? klemm(v, a, b) : sonst);
    if (!f || ![it.x, it.y, it.az].every(Number.isFinite)) return null;
    const L = { x: it.x, y: it.y, az: it.az },
      n = NEIG[o.boesch] || (it.typ === 'boden-mulde' ? 3 : 2);
    if (it.typ === 'boden-stufen')
      return {
        id: it.id,
        art: 'stufen',
        L: GBFORM.welt(L, GBFORM.kurve(f.p, false, 0.25)).map(q => [q[0], q[1]]),
        b: zahl(f.b, 0.4, 6, 1.2),
        rand: o.rand === 'mauer' ? 'mauer' : 'boeschung',
        dick: DICK[o.mauer] || DICK.trocken,
      };
    if (it.typ === 'huegel-frei') {
      const Q = GBHUEGEL.feld(f, zahl(o.h, 0.1, 3, 0.4)),
        a = (it.az * Math.PI) / 180,
        c = Math.sin(a),
        s = Math.cos(a);
      return {
        id: it.id,
        art: 'huegel',
        kasten: weiter(GBFORM.kasten(GBFORM.welt(L, Q.P)), 0.3),
        auf: (x, y) => Q.hoehe((x - it.x) * c + (y - it.y) * s, -(x - it.x) * s + (y - it.y) * c),
      };
    }
    const P = GBFORM.welt(L, GBFORM.umriss(f, { q: 0.25 })).map(q => [q[0], q[1]]);
    if (it.typ === 'boden-mulde')
      return {
        id: it.id,
        art: 'mulde',
        P,
        n,
        tief: zahl(o.h, 0.05, 3, 0.3),
        sohle: o.sohle === 'weich' ? 'weich' : 'eben',
      };
    const m = o.rand === 'mauer';
    return {
      id: it.id,
      art: 'eben',
      P,
      n,
      stufe: ['oben', 'unten'].includes(o.stufe) ? o.stufe : 'aus',
      dz: zahl(o.h, -5, 5, 0),
      tal: m || o.rand === 'mauer-unten' ? 'mauer' : 'boeschung',
      berg: m || o.rand === 'mauer-oben' ? 'mauer' : 'boeschung',
      dick: DICK[o.mauer] || DICK.trocken,
      // (a paved place lies level: its slabs are one body)
      fall: o.belag && o.belag !== 'gras' ? 0 : o.fall === 'zwei' ? 0.02 : o.fall === 'hang' ? 'hang' : 0,
      vorn: GBFORM.welt({ x: 0, y: 0, az: it.az }, [[0, 1]])[0],
    };
  }
  const TYPEN = new Set(['boden-eben', 'boden-mulde', 'huegel-frei', 'boden-stufen']),
    ist = it => !!it && TYPEN.has(it.typ),
    // the ways among some things: [{ L, b }]
    linien = dinge =>
      dinge
        .filter(it => it && it.typ === 'weg-frei')
        .map(it => werk({ ...it, typ: 'boden-stufen' }))
        .filter(Boolean)
        .map(({ L, b }) => ({ L, b })),
    // … that end on a stair which is not their own: it has a landing there
    seitwege = dinge => {
      const S = dinge.filter(it => it && it.typ === 'boden-stufen').map(werk).filter(Boolean); // prettier-ignore
      return S.length ? linien(dinge).filter(W => S.some(E => zweige(E, [W]).length)) : [];
    },
    // (steps lead from one place to another: these are made first)
    aus = (dinge, grund, o) => {
      const W = dinge.filter(ist).map(werk).filter(Boolean),
        S = w => w.art === 'stufen',
        wege = (o && o.wege) || seitwege(dinge);
      return kette([...W.filter(w => !S(w)), ...W.filter(S)], grund, { ...o, wege: [...wege, ...W.filter(S)] });
    };

  // ---------------- a level place for a thing that stands on a slope ----------------
  // half a metre wider than its foot { hx, hy }, as high as the ground there is on the average; null where the ground falls by less than a hand's breadth
  // (what was drawn with an outline of its own, a pond, a terrace, is judged by that: the corners of the box round it are none of its business, and neither is
  // the ground under the house it touches, haeuser)
  function platz(it, { hx, hy }, grund, { saum = 0.5, ab = 0.12, steil = 0.6, haeuser = [] } = {}) {
    const [a, b] = [hx + saum, hy + saum].map(v => Math.round(v * 100) / 100),
      f = { p: [[-a, -b, 1], [a, -b, 1], [a, b, 1], [-a, b, 1]], zu: true }, // prettier-ignore
      eigen = it.o && it.o.f && it.o.f.zu && GBFORM.ok(it.o.f, 'flaeche'),
      Z = GBFORM.welt(
        it,
        dicht(
          eigen
            ? GBFORM.kurve(eigen.p, true, 0.4)
            : [
                [-hx, -hy],
                [hx, -hy],
                [hx, hy],
                [-hx, hy],
              ],
          0.4
        )
      ) // prettier-ignore
        .filter(q => !haeuser.some(H => GBFORM.drin(H, q[0], q[1]) || Math.abs(GBFORM.abstand(H, q[0], q[1])) < 0.15))
        .map(q => grund(q[0], q[1])),
      fall = Z.length ? max(...Z) - min(...Z) : 0;
    if (!(fall >= ab)) return null;
    const { x, y, az = 0 } = it;
    return {
      fall,
      ding: {
        typ: 'boden-eben',
        x,
        y,
        az,
        o: { f, rand: fall > steil ? 'mauer' : 'boeschung', fuer: { id: it.id, typ: it.typ, x, y, az } },
      },
    };
  }
  // such a place goes along when its thing is moved or turned: how the two stand to each other is kept, where the thing stood is written down (o.fuer) →
  // true when one moved. The same again changes nothing, so a step back needs nothing of its own. Steps have the line of their way, whatever becomes of
  // it; made wider or narrower than the way they stay so
  function folge(dinge) {
    let neu = false;
    const linie = q => JSON.stringify((GBFORM.ok(q.o && q.o.f, 'linie') || {}).p),
      breit = q => (q.o && q.o.f && +q.o.f.b) || 0,
      // how high its cover lies over the ground (gbau/gb_weg.js BELAG); the steps in it reach up to that
      decke = q => (q.typ === 'weg-frei' && { kies: 0.036, splitt: 0.034, mulch: 0.045, platten: 0.05, bohlen: 0.115, pflaster: 0.032, klinker: 0.032, rasengitter: 0.032 }[(q.o && q.o.belag) || 'kies']) || 0; // prettier-ignore
    for (const it of dinge) {
      let F = ist(it) && it.o && it.o.fuer;
      if (!F) continue;
      const stufen = it.typ === 'boden-stufen';
      let P = dinge.find(q => q.id === F.id && q.typ === F.typ);
      // (steps of a garden that was just laid do not know the number of their way yet: it lies where they lie)
      if (!P && stufen && !F.id) {
        P = dinge.find(
          q => q.typ === F.typ && q.x === it.x && q.y === it.y && q.az === it.az && linie(q) === linie(it)
        );
        if (P) it.o = { ...it.o, fuer: (F = { id: P.id, typ: P.typ, x: P.x, y: P.y, az: P.az, b: breit(P) }) };
      }
      if (!P) continue;
      const b = stufen ? breit(P) - (F.b ?? breit(P)) : 0;
      // (another cover on the way moves nothing)
      const d = stufen ? decke(P) : 0;
      if (stufen && d !== (F.d || 0)) {
        const { d: _, ...fuer } = F;
        it.o = { ...it.o, fuer: (F = d ? { ...fuer, d } : fuer) };
      }
      if (P.x === F.x && P.y === F.y && P.az === F.az && !b && !(stufen && linie(P) !== linie(it))) continue;
      const r = v => Math.round(v * 1e4) / 1e4 || 0,
        [q] = GBFORM.welt(P, GBFORM.eigen(F, [[it.x, it.y]]));
      Object.assign(it, { x: r(q[0]), y: r(q[1]), az: (((it.az + P.az - F.az) % 360) + 360) % 360 });
      it.o = { ...it.o, fuer: { id: P.id, typ: P.typ, x: P.x, y: P.y, az: P.az } };
      if (stufen) {
        it.o.fuer.b = breit(P);
        if (d) it.o.fuer.d = d;
        it.o.f = { p: P.o.f.p.map(q => [...q]), b: Math.round((breit(it) + b) * 100) / 100 };
      }
      neu = true;
    }
    return neu;
  }
  return { aus, kette, merke, flicken, werk, ist, linien, seitwege, rand, dicht, platz, folge, SAUM, WEIT, DICK, LUFT };
})();
