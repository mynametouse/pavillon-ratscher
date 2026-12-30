// ===================== everyday things, part three: a parked car (GGALAUTO, pure) =====================
// A driveway without a car says nothing about whether the car fits. This one stands still and is made of the kit's parts like every other thing (the traffic's cars,
// verkehr/vk_werk.js, bring a program and a worker of their own and come only with guests). It is nobody's: a compact car as they are sold by many, 4.40 × 1.80 m,
// no badge, plates without a number. Its skin is reckoned from two drawings – the line over bonnet, roof and tail seen from the side, and how wide the body is at
// every place of its side –, so that light runs over it in one sweep; the wheel arches are cut out, not painted.
// A thing's frame: x across, y deep with the front at +y, z up, metres.
import { GBFORM } from '../gbau/gb_form.js';
export const GGALAUTO = (() => {
  const { sin, cos, PI, max, min, hypot, sqrt, abs, pow, round, floor } = Math,
    TAU = PI * 2,
    mix = (a, b, t) => a + (b - a) * t,
    glatt = (a, b, x) => {
      const t = min(1, max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  // ---------------------------------------------------------------- the two drawings ----------------------------------------------------------------
  const RAD = 0.316, // the tyre
    BOGEN = 0.372, // the arch round it
    ACHSE = [1.29, -1.33],
    // over the car from the front bumper's lower edge to the rear one's: [y, z, which piece it belongs to from here on]
    LINIE = [
      [2.05, 0.2, 'unten'],
      [2.1185, 0.285, 'stoss'],
      [2.145, 0.4, 'stoss'],
      [2.14, 0.53, 'stoss'],
      [2.105, 0.655, 'stoss'],
      [2.0, 0.755, 'haube'],
      [1.78, 0.835, 'haube'],
      [1.4, 0.905, 'haube'],
      [1.08, 0.95, 'haube'],
      [0.98, 0.968, 'scheibe'],
      [0.62, 1.185, 'scheibe'],
      [0.27, 1.372, 'dach'],
      [-0.05, 1.45, 'dach'],
      [-0.45, 1.485, 'dach'],
      [-0.92, 1.48, 'dach'],
      [-1.4, 1.435, 'dach'],
      [-1.74, 1.372, 'heck'],
      [-1.9, 1.19, 'heck'],
      [-2.035, 0.99, 'klappe'],
      [-2.1, 0.83, 'klappe'],
      [-2.135, 0.64, 'stoss'],
      [-2.145, 0.46, 'stoss'],
      [-2.112, 0.285, 'unten'],
      [-2.05, 0.2, 'unten'],
    ];
  // half its width at a place of its side: widest at the door handles, drawn in above the belt, below the doors, and round the corners in front and behind
  function halb(y, z) {
    let w =
      0.888 -
      0.05 * pow(max(0, (0.5 - z) / 0.32), 1.6) +
      0.006 * sin(((z - 0.55) / 0.3) * PI) * (z > 0.55 && z < 0.85 ? 1 : 0);
    if (z > 0.9) w -= 0.285 * pow((z - 0.9) / 0.58, 1.12);
    w *= 1 - 0.17 * pow(max(0, y - 1.15) / 1, 2.3) - 0.12 * pow(max(0, -1.35 - y) / 0.8, 2.3);
    // (the arches stand out by a finger)
    for (const a of ACHSE) w += 0.012 * (1 - glatt(BOGEN, BOGEN + 0.12, hypot(y - a, z - RAD)));
    return w;
  }
  // a smooth line through the points, n steps from one to the next: [y, z, piece]
  function weich(n) {
    const out = [],
      g = i => LINIE[max(0, min(LINIE.length - 1, i))];
    for (let i = 0; i < LINIE.length - 1; i++)
      for (let j = 0; j < n; j++) {
        const f = j / n,
          v = k => {
            const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]];
            return (
              0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f)
            );
          };
        out.push([v(0), v(1), LINIE[i][2]]);
      }
    out.push(LINIE[LINIE.length - 1].slice());
    return out;
  }
  // how round the edge between its side and what lies above it is
  const KANTE = 0.075,
    FUSS = 0.285; // below that it is dark plastic, all round
  // Nets laid side by side, one of which has corners on their common line that the other has not: flat that is no matter, on a bent body light shines through. A triangle
  // that passes such a corner is cut there. tri: [a, b, c, tag] …
  function dicht(pos, tri) {
    for (let runde = 0; runde < 8; runde++) {
      const E = new Map(),
        P = i => [pos[i * 2], pos[i * 2 + 1]],
        ort = i =>
          P(i)
            .map(v => Math.round(v * 1e4))
            .join(),
        name = (a, b) => (ort(a) < ort(b) ? ort(a) + '|' + ort(b) : ort(b) + '|' + ort(a));
      for (const t of tri)
        for (let k = 0; k < 3; k++) E.set(name(t[k], t[(k + 1) % 3]), (E.get(name(t[k], t[(k + 1) % 3])) || 0) + 1);
      const rand = new Map();
      for (const t of tri)
        for (let k = 0; k < 3; k++)
          if (E.get(name(t[k], t[(k + 1) % 3])) === 1) for (const i of [t[k], t[(k + 1) % 3]]) rand.set(ort(i), i);
      let n = 0;
      tri = tri.flatMap(t => {
        for (let k = 0; k < 3; k++) {
          const [a, b, c] = [t[k], t[(k + 1) % 3], t[(k + 2) % 3]];
          if (E.get(name(a, b)) !== 1) continue;
          const [A, B] = [P(a), P(b)],
            l = hypot(B[0] - A[0], B[1] - A[1]);
          let best = null;
          for (const i of rand.values()) {
            const [y, z] = P(i),
              f = ((y - A[0]) * (B[0] - A[0]) + (z - A[1]) * (B[1] - A[1])) / (l * l);
            if (f * l < 1e-3 || (1 - f) * l < 1e-3 || (best && best[0] < f)) continue;
            if (abs((y - A[0]) * (B[1] - A[1]) - (z - A[1]) * (B[0] - A[0])) / l < 2e-4) best = [f, i];
          }
          if (best) return n++, [[a, best[1], c, t[3]], [best[1], b, c, t[3]]]; // prettier-ignore
        }
        return [t];
      });
      if (!n) break;
    }
    return tri;
  }

  function bau(K, par = {}) {
    const lack = par.lack || 'al_lack',
      L = weich(1),
      n = L.length;
    // ---------------- over the top: strips from one side to the other, each piece in its own stuff ----------------
    // a place of the skin above: i along the line (0 … n − 1, in between too), s from −1 (left) to 1, h: lifted off it
    const kante = (y, z) => halb(y, z) - KANTE * 0.72,
      ort = (t, s, h = 0) => {
        const i = min(n - 2, max(0, floor(t))),
          f = t - i,
          a = L[i],
          b = L[i + 1],
          y = mix(a[0], b[0], f),
          z = mix(a[1], b[1], f),
          p = L[max(0, i - 1)],
          q = L[min(n - 1, i + 2)],
          // the way the line runs here, and square to it outwards
          dy = mix(b[0] - p[0], q[0] - a[0], f),
          dz = mix(b[1] - p[1], q[1] - a[1], f),
          l = hypot(dy, dz) || 1,
          ny = dz / l,
          nz = -dy / l,
          // crowned: the middle stands out, on a bumper most
          c = 0.03 + 0.03 * abs(ny) + h,
          k = c * (1 - s * s) + (s * s > 0.999 ? 0 : h * s * s);
        return [kante(y, z) * s, y + ny * k, z + nz * k];
      };
    const stueck = (m, t0, t1, s0, s1, nu, h = 0) => {
      const nv = max(2, round(t1 - t0) + 1);
      K.tuch(m, nu, nv, (u, v) => ort(mix(t0, t1, v), mix(s0, s1, u), h));
    };
    let i0 = 0;
    const STOFF = {
      unten: 'al_kunststoff',
      stoss: lack,
      haube: lack,
      scheibe: 'glas',
      dach: lack,
      heck: 'glas',
      klappe: lack,
    };
    for (let i = 1; i <= n - 1; i++) {
      if (i < n - 1 && L[i][2] === L[i0][2]) continue;
      const w = L[i0][2],
        m = STOFF[w];
      if (m === 'glas') {
        // a pane between two posts, a hand's breadth of roof over it is the roof's
        const p = 0.875;
        stueck(lack, i0, i, -1, -p, 2);
        stueck(lack, i0, i, p, 1, 2);
        stueck('al_autoglas', i0, i, -p, p, 7);
        // (its black rim)
        for (const [a, b] of [[i0, i0 + 0.16], [i - 0.12, i]]) stueck('al_tief', a, b, -p, p, 7, 0.004); // prettier-ignore
      } else stueck(m, i0, i, -1, 1, 9);
      i0 = i;
    }

    // ---------------- its two sides: cut out along the line above, the sill and the arches ----------------
    const g0 = Math.asin((RAD - 0.2) / BOGEN),
      g1 = Math.asin((RAD - FUSS) / BOGEN),
      fuss = (a, s, g) => a + s * cos(g) * BOGEN, // where the arch round a meets the sill (0.2 m high: g0) or the seam above it (g1)
      bogen = a =>
        Array.from({ length: 13 }, (_, j) => PI + g1 - ((PI + 2 * g1) * j) / 12).map(w => [
          a + cos(w) * BOGEN,
          RAD + sin(w) * BOGEN,
        ]),
      [vorn, hinten] = [L[1], L[n - 2]],
      [ah, av] = [ACHSE[1], ACHSE[0]],
      // near its ends the seam has corners where the side begins to turn the corner
      saumV = [vorn[0] - KANTE, vorn[0] - 0.028].map(y => [y, FUSS]),
      saumH = [hinten[0] + 0.028, hinten[0] + KANTE].map(y => [y, FUSS]),
      saumM = [-0.58, -0.2, 0.18, 0.56].map(y => [y, FUSS]),
      linie = L.map(q => [q[0], q[1]]),
      R = GBFORM.randVon(linie, true),
      // the painted side (anticlockwise seen from the right side: y to the right, z up), and below it three pieces of plastic
      OBEN = [
        linie[n - 2],
        ...saumH,
        ...bogen(ah),
        ...saumM,
        ...bogen(av),
        ...saumV,
        linie[1],
        ...linie.slice(2, n - 2),
      ],
      UNTEN = [
        [linie[n - 1], [-2.022, 0.2], [-1.975, 0.2], [fuss(ah, -1, g0), 0.2], [fuss(ah, -1, g1), FUSS], ...saumH.slice().reverse(), linie[n - 2]], // prettier-ignore
        [[fuss(ah, 1, g0), 0.2], [fuss(av, -1, g0), 0.2], [fuss(av, -1, g1), FUSS], ...saumM.slice().reverse(), [fuss(ah, 1, g1), FUSS]], // prettier-ignore
        [[fuss(av, 1, g0), 0.2], [1.975, 0.2], [2.022, 0.2], linie[0], linie[1], ...saumV.slice().reverse(), [fuss(av, 1, g1), FUSS]], // prettier-ignore
      ],
      N = (() => {
        const pos = [];
        let tri = [];
        [OBEN, ...UNTEN].forEach((P, i) => {
          const F = GBFORM.netz(P, 0.36, i ? 0 : KANTE),
            von = pos.length / 2;
          pos.push(...F.pos);
          for (let k = 0; k < F.tri.length; k += 3) tri.push([F.tri[k] + von, F.tri[k + 1] + von, F.tri[k + 2] + von, i ? 1 : 0]); // prettier-ignore
        });
        tri = dicht(pos, tri);
        // each stuff with its own places only
        return [0, 1].map(was => {
          const neu = new Map(),
            p = [],
            I = [];
          for (const t of tri)
            if (t[3] === was)
              for (const i of t.slice(0, 3)) {
                if (!neu.has(i)) {
                  neu.set(i, p.length / 2);
                  p.push(pos[i * 2], pos[i * 2 + 1]);
                }
                I.push(neu.get(i));
              }
          return { pos: p, tri: I };
        });
      })(),
      quer = (y, z) => {
        const d = min(KANTE, R.nah(y, z, KANTE * 1.01));
        return halb(y, z) - (d >= KANTE ? 0 : KANTE * 0.72 * (1 - sqrt(max(0, 1 - (1 - d / KANTE) ** 2))));
      },
      // the way out to the line above from a place near it, as long as the rounded edge is steep there: on the line itself the side looks the way the skin above does,
      // so that light runs round the corner without a crease
      steil = (y, z) => {
        let d = KANTE,
          v = [0, 0];
        for (let i = 1; i < linie.length; i++) {
          const [a, b] = [linie[i - 1], linie[i]],
            [uy, uz] = [b[0] - a[0], b[1] - a[1]],
            l = hypot(uy, uz) || 1,
            t = min(1, max(0, ((y - a[0]) * uy + (z - a[1]) * uz) / (l * l))),
            q = hypot(a[0] + uy * t - y, a[1] + uz * t - z);
          if (q > d + 1e-4) continue;
          if (q < d - 1e-4) v = [0, 0];
          d = min(d, q);
          v = [v[0] + uz / l, v[1] - uy / l];
        }
        const u = 1 - d / KANTE,
          k = u <= 0 ? 0 : min(8, (0.72 * u) / sqrt(max(1e-6, 1 - u * u))) / (hypot(v[0], v[1]) || 1);
        return [v[0] * k, v[1] * k];
      },
      seite = (sx, m, P, tri, h = 0) => {
        const v = [],
          nor = [],
          I = [],
          e = 0.012;
        for (let i = 0; i < P.length; i += 2) {
          const [y, z] = [P[i], P[i + 1]],
            [ay, az] = steil(y, z),
            dy = (halb(y + e, z) - halb(y - e, z)) / (2 * e) - ay,
            dz = (halb(y, z + e) - halb(y, z - e)) / (2 * e) - az,
            l = hypot(1, dy, dz);
          v.push(sx * (quer(y, z) + h), y, z);
          nor.push(sx / l, -dy / l, -dz / l);
        }
        for (let i = 0; i < tri.length; i += 3)
          I.push(tri[i], ...(sx > 0 ? [tri[i + 1], tri[i + 2]] : [tri[i + 2], tri[i + 1]]));
        K.netz(m, v, I, { nor });
      },
      // an outline on the side (y, z), lifted off it by h
      feld = (sx, m, P, h, q = 0.3) => {
        const F = GBFORM.netz(P, q, 0);
        seite(sx, m, F.pos, F.tri, h);
      },
      // a line drawn on it: a gap between two panels
      fuge = (sx, P, b = 0.0042, m = 'al_tief', h = 0.006) => {
        const Q = P.flatMap((a, i) => {
          const c = P[i + 1],
            k = c ? Math.ceil(hypot(c[0] - a[0], c[1] - a[1]) / 0.16) : 1;
          return Array.from({ length: k }, (_, j) => (c ? [mix(a[0], c[0], j / k), mix(a[1], c[1], j / k)] : a));
        });
        for (let i = 0; i + 1 < Q.length; i++) {
          const [a, c] = [Q[i], Q[i + 1]],
            l = hypot(c[0] - a[0], c[1] - a[1]) || 1,
            u = (-(c[1] - a[1]) / l) * b,
            w = ((c[0] - a[0]) / l) * b,
            v = [];
          for (const [y, z] of [[a[0] - u, a[1] - w], [c[0] - u, c[1] - w], [c[0] + u, c[1] + w], [a[0] + u, a[1] + w]]) v.push(sx * (quer(y, z) + h), y, z); // prettier-ignore
          K.netz(m, v, sx > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
        }
      };
    // (side windows: a front one, a rear one, a small one behind it, the posts between them black)
    const FENSTER = [
      [[0.77, 0.99], [0.74, 1.035], [0.27, 1.318], [-0.02, 1.392], [-0.33, 1.412], [-0.4, 0.985]], // prettier-ignore
      [[-0.455, 0.985], [-0.4, 1.414], [-0.92, 1.408], [-1.16, 1.385], [-1.32, 0.99]], // prettier-ignore
      [[-1.385, 0.992], [-1.24, 1.374], [-1.5, 1.325], [-1.7, 1.12], [-1.6, 1.0]], // prettier-ignore
    ];
    for (const sx of [1, -1]) {
      seite(sx, lack, N[0].pos, N[0].tri);
      seite(sx, 'al_kunststoff', N[1].pos, N[1].tri);
      feld(sx, 'al_tief', [[0.85, 0.968], [0.78, 1.035], [0.27, 1.338], [-0.03, 1.412], [-0.42, 1.432], [-0.95, 1.427], [-1.3, 1.394], [-1.54, 1.34], [-1.76, 1.12], [-1.64, 0.97]], 0.007); // prettier-ignore
      for (const P of FENSTER) feld(sx, 'al_autoglas', P, 0.0115);
      // two doors, the lid of the tank, handles
      fuge(sx, [[0.84, 0.97], [0.86, 0.72], [0.83, 0.42], [0.79, 0.29]]); // prettier-ignore
      fuge(sx, [[-0.425, 0.975], [-0.42, 0.6], [-0.4, 0.29]]); // prettier-ignore
      fuge(sx, [[-1.35, 0.98], [-1.24, 0.79], [-1.05, 0.68], [-0.93, 0.5]]); // prettier-ignore
      for (const y of [-0.22, -1.08]) {
        const w = quer(y, 0.82);
        K.box(
          lack,
          min(sx * (w + 0.008), sx * (w + 0.03)),
          max(sx * (w + 0.008), sx * (w + 0.03)),
          y - 0.085,
          y + 0.085,
          0.806,
          0.834,
          { r: 0.008, g: 'y' }
        );
      }
      // a mirror on its foot, black below, its glass looking back
      const w = quer(0.7, 0.99);
      K.stab('al_kunststoff', [sx * (w - 0.02), 0.7, 0.985], [sx * (w + 0.06), 0.69, 1.02], 0.05, 0.03);
      K.kugel(lack, [sx * (w + 0.118), 0.69, 1.05], 0.1, { seg: [8, 5], s: [0.92, 0.56, 0.72] });
      K.box(
        'al_autoglas',
        min(sx * (w + 0.05), sx * (w + 0.182)),
        max(sx * (w + 0.05), sx * (w + 0.182)),
        0.638,
        0.65,
        1.005,
        1.093
      );
      // inside the arches: black
      for (const a of ACHSE) {
        const v = [],
          I = [],
          g = Math.asin((RAD - 0.2) / BOGEN),
          nn = 9;
        for (let j = 0; j <= nn; j++) {
          const q = PI + g - ((PI + 2 * g) * j) / nn,
            y = a + cos(q) * BOGEN,
            z = RAD + sin(q) * BOGEN;
          v.push(sx * halb(y, z), y, z, sx * 0.6, y, z);
          if (j)
            I.push(
              ...(sx > 0
                ? [j * 2 - 2, j * 2 - 1, j * 2, j * 2 - 1, j * 2 + 1, j * 2]
                : [j * 2 - 2, j * 2, j * 2 - 1, j * 2 - 1, j * 2, j * 2 + 1])
            );
        }
        K.netz('al_innenschwarz', v, I);
        rad(K, sx, a);
      }
    }
    // ---------------- in front and behind: lamps, the opening for the radiator, plates ----------------
    // how high the line above lies at y: a lamp on the side ends below it
    const oberhalb = y => {
        let z = 0;
        for (let i = 1; i < n; i++) {
          const [a, b] = [L[i - 1], L[i]];
          if ((a[0] - y) * (b[0] - y) <= 0 && a[0] !== b[0]) z = max(z, mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])));
        }
        return z || 2;
      },
      bei = z => {
        // where on the line in front (from the bumper up) this height is
        for (let i = 0; i < 7; i++) if (L[i + 1][1] >= z) return i + (z - L[i][1]) / (L[i + 1][1] - L[i][1]);
        return 6;
      },
      hint = z => {
        for (let i = n - 1; i > n - 9; i--) if (L[i - 1][1] >= z) return i - (z - L[i][1]) / (L[i - 1][1] - L[i][1]);
        return n - 7;
      },
      flick = (m, t0, t1, s0, s1, nu, h) => K.tuch(m, nu, 3, (u, v) => ort(mix(t0, t1, v), mix(s0, s1, u), h));
    for (const s of [-1, 1]) {
      // a lamp runs from the front round the corner onto the side, in one piece that follows the body: over the skin above as far as its edge (across: 1), over the rounded edge
      // onto the side (1 + metres back along it). H: [across, height below, height above], narrower at both ends
      const lampe = (m, wo, H, h) =>
        K.tuch(m, H.length, 3, (u, v) => {
          const vorn = wo === bei,
            // (one side is the other seen in a mirror, behind is in front seen in one: always drawn so that it looks outwards)
            q = H[round((s > 0 ? u : 1 - u) * (H.length - 1))],
            // (the middle row lies on the crease of the body, where it runs through the lamp: a sheet across it would dip into the paint)
            zk = vorn ? 0.655 : 0.83,
            z =
              v > 0.1 && v < 0.9
                ? zk > q[1] + 0.015 && zk < q[2] - 0.015
                  ? zk
                  : (q[1] + q[2]) / 2
                : mix(q[1], q[2], vorn ? v : 1 - v);
          if (q[0] <= 1) {
            const p = ort(wo(z), s * q[0], h);
            if (q[0] === 1) p[0] += s * h * 0.8;
            return p;
          }
          const kn = ort(wo(z), 1),
            y = kn[1] + (vorn ? -1 : 1) * (q[0] - 1);
          return [s * (quer(y, min(z, oberhalb(y) - 0.004)) + h), y, z];
        });
      lampe('al_autoglas', bei, [[0.5, 0.655, 0.675], [0.64, 0.625, 0.708], [0.82, 0.608, 0.728], [1, 0.603, 0.745], [1.075, 0.612, 0.748], [1.2, 0.66, 0.768], [1.38, 0.745, 0.79]], 0.006); // prettier-ignore
      lampe('al_scheinwerfer', bei, [[0.56, 0.684, 0.69], [0.78, 0.7, 0.712], [1, 0.712, 0.726], [1.075, 0.718, 0.731], [1.19, 0.735, 0.747], [1.3, 0.754, 0.764]], 0.0125); // prettier-ignore
      lampe('al_ruecklicht', hint, [[0.58, 0.84, 0.862], [0.7, 0.8, 0.93], [0.86, 0.788, 0.965], [1, 0.785, 0.972], [1.075, 0.79, 0.968], [1.24, 0.84, 0.95]], 0.007); // prettier-ignore
      // two round lenses behind the glass
      for (const [q, z, r] of [
        [0.7, 0.664, 0.024],
        [0.83, 0.666, 0.028],
      ]) {
        // prettier-ignore
        const [cx, cy, cz] = ort(bei(z), s * q, 0.012);
        K.kugel('al_scheinwerfer', [cx, cy - 0.006, cz], r, { seg: [7, 3], s: [1, 0.3, 1] });
      }
      // fog lamps low in the corners
      const f = s > 0 ? [0.72, 0.9] : [-0.9, -0.72];
      flick('al_tief', bei(0.3), bei(0.38), ...f, 3, 0.004);
    }
    flick('al_tief', bei(0.52), bei(0.625), -0.52, 0.52, 7, 0.003);
    flick('al_innenschwarz', bei(0.265), bei(0.4), -0.62, 0.62, 7, 0.003);
    for (const z of [0.548, 0.572, 0.597]) flick('al_chrom', bei(z), bei(z + 0.006), -0.5, 0.5, 7, 0.0075);
    // (plates without a number)
    const [, yv] = ort(bei(0.45), 0),
      [, yh] = ort(hint(0.6), 0);
    K.box('al_weiss', -0.26, 0.26, yv - 0.004, yv + 0.012, 0.4, 0.505, { r: 0.004, g: 'x' });
    K.box('al_weiss', -0.26, 0.26, yh - 0.012, yh + 0.004, 0.555, 0.66, { r: 0.004, g: 'x' });
    // a wiper at the foot of each pane, a short aerial, the exhaust
    for (const [x0, x1] of [
      [-0.52, 0.05],
      [0.02, 0.58],
    ]) {
      // prettier-ignore
      const t = 9.15;
      K.rund('al_tief', ort(t, x0 / 0.8, 0.016), ort(t + 0.35, x1 / 0.8, 0.016), 0.006, { seg: 4 });
    }
    K.prisma('al_tief', 'x', -0.012, 0.012, [[-1.36, 1.462], [-1.22, 1.472], [-1.37, 1.522]]); // prettier-ignore
    K.rund('zink', [0.52, -2.1, 0.235], [0.52, -1.95, 0.235], 0.026, { seg: 9 });
    // below: a floor, or one looks through it
    // (between the arches as wide as the body, beside the wheels a tunnel: what stands behind a wheel is black)
    K.box('al_innenschwarz', -0.845, 0.845, -0.965, 0.93, 0.19, 0.23);
    K.box('al_innenschwarz', -0.72, 0.72, 1.6, 2.06, 0.195, 0.23);
    K.box('al_innenschwarz', -0.76, 0.76, -2.05, -1.66, 0.2, 0.235);
    for (const a of ACHSE) K.box('al_innenschwarz', -0.6, 0.6, a - BOGEN, a + BOGEN, 0.19, RAD + BOGEN);
  }

  // a wheel on the side sx at y = a: the tyre turned from its section, a light alloy rim with five double spokes over black
  function rad(K, sx, a) {
    const aus = 0.866,
      tyre = [
        [-0.205, 0.2],
        [-0.205, 0.283],
        [-0.178, RAD],
        [-0.028, RAD],
        [-0.004, 0.286],
        [-0.008, 0.212],
      ],
      nu = 16,
      v = [],
      I = [],
      m = tyre.length;
    for (let j = 0; j <= nu; j++)
      for (const [x, r] of tyre) v.push(sx * (aus + x), a + cos((j / nu) * TAU) * r, RAD + sin((j / nu) * TAU) * r);
    for (let j = 0; j < nu; j++)
      for (let i = 0; i < m - 1; i++) {
        const p = j * m + i,
          q = p + m;
        I.push(...(sx > 0 ? [p, q, p + 1, p + 1, q, q + 1] : [p, p + 1, q, p + 1, q + 1, q]));
      }
    K.netz('gummi', v, I);
    const kreis = (r0, r1, x0, x1, st, seg) => {
      const w = [],
        J = [];
      for (let j = 0; j <= seg; j++)
        for (const [r, x] of [[r0, x0], [r1, x1]]) w.push(sx * (aus + x), a + cos((j / seg) * TAU) * r, RAD + sin((j / seg) * TAU) * r); // prettier-ignore
      for (let j = 0; j < seg; j++) {
        const p = j * 2;
        J.push(...(sx > 0 ? [p, p + 1, p + 2, p + 1, p + 3, p + 2] : [p, p + 2, p + 1, p + 1, p + 2, p + 3]));
      }
      K.netz(st, w, J);
    };
    kreis(0.001, 0.206, -0.055, -0.05, 'al_innenschwarz', 14);
    kreis(0.19, 0.214, -0.014, -0.007, 'al_felge', 20);
    kreis(0.001, 0.058, -0.012, -0.02, 'al_felge', 10);
    for (let s = 0; s < 5; s++)
      for (const e of [-0.12, 0.12]) {
        const w = (s / 5) * TAU + PI / 2 + e,
          p = [cos(w), sin(w)],
          q = [-p[1], p[0]],
          c = [],
          b0 = 0.016,
          b1 = 0.013;
        for (const [r, b, x] of [
          [0.04, b0, -0.018],
          [0.196, b1, -0.011],
        ])
          // prettier-ignore
          for (const g of [-b, b]) c.push(sx * (aus + x), a + p[0] * r + q[0] * g, RAD + p[1] * r + q[1] * g);
        K.netz('al_felge', c, sx > 0 ? [0, 2, 1, 1, 2, 3] : [0, 1, 2, 1, 3, 2]);
      }
  }
  // tyres are dark, the car's own colours: gg_alltag_dinge.js STOFF
  const STOFF = {
    al_lack: { c: 0x4d6579, r: 0.26, me: 0.35 },
    al_lackrot: { c: 0x8e2a26, r: 0.26, me: 0.25 },
    al_lackweiss: { c: 0xe4e5e2, r: 0.3, me: 0.05 },
    al_autoglas: { c: 0x1a2023, r: 0.07, me: 0.25 },
    al_kunststoff: { c: 0x26292b, r: 0.75 },
    al_innenschwarz: { c: 0x0d0e0f, r: 0.95 },
    al_scheinwerfer: { c: 0xdfe7ea, r: 0.12, me: 0.35 },
    al_ruecklicht: { c: 0x8f1717, r: 0.18, me: 0.1 },
    al_chrom: { c: 0xb9bec2, r: 0.2, me: 0.9 },
    al_felge: { c: 0xaab0b4, r: 0.32, me: 0.75 },
  };
  return { BAU: { alauto: (K, par) => bau(K, par) }, STOFF, halb, LINIE };
})();
