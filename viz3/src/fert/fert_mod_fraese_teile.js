// ===================== V27c: what belongs to the gantry router (FTEILE, pure) =====================
// The tools in their holders, the fixed stop and the side clamps, the little table beside it. The stand with what is under it: fert_mod_fraese_gestell.js. The
// machine itself: fert_mod_fraese.js. All measures from FMASS; metres, x along the width, +y the front, z up; +x is the left hand of the one who stands before it.
//   FTEILE.werkzeug(id, { r })   { netze, L }  id: plan kehl fase rund taster – part „wz“: the nose at z = L, the tip at z = 0, cone and stud above the nose. The
//                                edges are ground for a spindle that turns clockwise seen from above; r: radius of the groove or of the round, mm
//   FTEILE.klemmen(l, b)         { netze, HUB }  stop and clamps round a blank of l × b mm (l along y, b along x; its middle at 0/0, z = 0 the table): parts spann
//                                (stays), spannX (right, closes towards +x) and spannY (at the back, closes towards +y) – drawn closed, open they stand HUB away
//   FTEILE.beistell(n), .TISCH   the little table beside it with n blanks that wait
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
export const FTEILE = (() => {
  const { min, max, sin, cos, tan, PI, hypot, abs } = Math,
    TAU = 2 * PI,
    { an, um, reihe } = FNETZ,
    { HALTER: H, LAENGE, HUB, ECKE, TAFEL } = FMASS;
  const S = {
    rahmen: '#33383c',
    petrol: '#2f5f63',
    alu: '#c3c7c9',
    stahl: '#8f9599',
    schwarz: '#1c1e20',
    holz: '#b98f5e',
    schaft: '#d9dcde',
    hart: '#7d8286', // cemented carbide
    blank: '#eef1f2', // a ground edge
    lot: '#b08d5a', // the seam of solder behind it
  };
  // ---------------------------------------------------------------- shapes for near eyes ----------------------------------------------------------------
  // turned, and round also where the lens stands a hand’s breadth away: seg sides (a multiple of three), whatever the radius
  function rund(N, ax, c, prof, col, seg = 18, o = {}) {
    const k = Math.ceil(seg / 3);
    for (let i = 0; i < k; i++)
      N.dreh(ax, c, prof, col, Object.assign({ seg: 3, von: (i * TAU) / k, bis: ((i + 1) * TAU) / k }, o));
  }
  // an outline drawn in by d (counter-clockwise, convex)
  function innen(U, d) {
    const n = U.length;
    return U.map((q, i) => {
      const a = U[(i + n - 1) % n],
        b = U[(i + 1) % n],
        l = hypot(q[0] - a[0], q[1] - a[1]) || 1,
        m = hypot(b[0] - q[0], b[1] - q[1]) || 1,
        na = [-(q[1] - a[1]) / l, (q[0] - a[0]) / l],
        nb = [-(b[1] - q[1]) / m, (b[0] - q[0]) / m],
        k = d / max(0.2, 1 + na[0] * nb[0] + na[1] * nb[1]);
      return [q[0] + (na[0] + nb[0]) * k, q[1] + (na[1] + nb[1]) * k];
    });
  }
  // a plate cut out along a convex outline, from h0 to h1 along z; its edges broken by f above and by g below, the breaks in the colour „kante“
  function scheit(N, U, h0, h1, col, { f = 0.0006, g = 0, kante } = {}) {
    const n = U.length,
      k = kante || col,
      m = [U.reduce((s, q) => s + q[0], 0) / n, U.reduce((s, q) => s + q[1], 0) / n, (h0 + h1) / 2],
      O = f ? innen(U, f) : U,
      T = g ? innen(U, g) : U,
      z0 = h0 + g,
      z1 = h1 - f;
    N.flach(
      T.map(q => [...q, h0]),
      col,
      m
    );
    N.flach(
      O.map(q => [...q, h1]),
      col,
      m
    );
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      N.flach(
        [
          [...U[i], z0],
          [...U[j], z0],
          [...U[j], z1],
          [...U[i], z1],
        ],
        col,
        m
      );
      if (f)
        N.flach(
          [
            [...U[i], z1],
            [...U[j], z1],
            [...O[j], h1],
            [...O[i], h1],
          ],
          k,
          m
        );
      if (g)
        N.flach(
          [
            [...T[i], h0],
            [...T[j], h0],
            [...U[j], z0],
            [...U[i], z0],
          ],
          k,
          m
        );
    }
  }
  const eck = (x0, x1, y0, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
  // a body from ring to ring: R = [[z, [[x, y] …]] …], every ring counter-clockwise with as many points; farbe(i, j) → a colour or [at i, at i + 1]
  function huelle(N, R, farbe) {
    const n = R[0][1].length;
    for (let j = 0; j < R.length - 1; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          [z0, A] = R[j],
          [z1, B] = R[j + 1],
          c = farbe(i, j);
        N.flach(
          [
            [...A[i], z0],
            [...A[k], z0],
            [...B[k], z1],
            [...B[i], z1],
          ],
          Array.isArray(c) ? [c[0], c[1], c[1], c[0]] : c
        );
      }
    for (const [j, s] of [
      [0, -1],
      [R.length - 1, 1],
    ]) {
      const [z, P] = R[j];
      for (const t of FNETZ.ohren(P.map(q => [q[0] * 1e3, q[1] * 1e3])))
        N.flach(
          (s > 0 ? t : t.slice().reverse()).map(i => [...P[i], z]),
          farbe(-1, j)
        );
    }
  }
  // ---- screws: closed bodies, everything a size smaller than one thinks ----
  // a hexagon with its corners turned off, the way nuts are: af across the flats, d over the corners
  const sechs = (af, d) => {
    const w = Math.acos(af / d);
    return Array.from({ length: 12 }, (_, i) => {
      const a = (((i - (i % 2)) / 2) * PI) / 3 + (i % 2 ? w : -w);
      return [(d / 2) * cos(a), (d / 2) * sin(a)];
    });
  };
  const viel = (n, r) => Array.from({ length: n }, (_, i) => [r * cos((i * TAU) / n), r * sin((i * TAU) / n)]);
  // a socket cap screw standing on z: its head, a dark socket; r of the head, h its height
  function kopf(N, x, y, z, r = 0.005, h = 0.006, c = '#4a4f53') {
    N.dreh(
      'z',
      [x, y, z],
      [
        [0, 0],
        [r, 0],
        [r, h - 0.0006],
        [r - 0.0006, h],
        [0, h],
      ],
      c,
      { seg: 12 }
    );
    N.scheibe('z', [x, y, z], r * 0.52, h + 0.0001, '#0e0f10');
  }
  const ring = (N, x, y, z, r, h, c = '#b4babd') =>
    N.dreh(
      'z',
      [x, y, z],
      [
        [0, 0],
        [r, 0],
        [r, h],
        [0, h],
      ],
      c,
      { seg: 14 }
    );
  // washer, hexagon nut and the end of the stud: 7 mm over the plate it holds
  function mutter(N, x, y, z) {
    ring(N, x, y, z, 0.0061, 0.0011);
    N.mit(reihe(an(x, y, z + 0.0011), um.z(0.3)), () =>
      scheit(N, sechs(0.01, 0.0112), 0, 0.0046, '#a9b0b4', { f: 0.0006 })
    );
    N.dreh(
      'z',
      [x, y, z + 0.0057],
      [
        [0, 0],
        [0.003, 0],
        [0.003, 0.0008],
        [0.0022, 0.0014],
        [0, 0.0014],
      ],
      '#7f868a',
      { seg: 8 }
    );
  }
  // ---------------------------------------------------------------- tools ----------------------------------------------------------------
  // above its nut every tool is the same: stud, steep cone, collar with the groove the magazine’s spring holds, the nut with its flats, the collet’s face
  function halter(N, L) {
    const { kegel, bolzen, kragen: K, d, mutter: M, dm } = H,
      R = d / 2,
      o = 0.0006;
    N.teil('wz').stoff('metall');
    rund(
      N,
      'z',
      [0, 0, L],
      [
        [0, 0],
        [0.0075, 0],
        [0.0041, kegel * 0.73], // 7 : 24
        [0.0038, kegel],
        [0.0023, kegel],
        [0.0023, kegel + bolzen * 0.46],
        [0.0038, kegel + bolzen * 0.6],
        [0.0038, kegel + bolzen * 0.84],
        [0.0028, kegel + bolzen],
        [0, kegel + bolzen],
      ],
      ['#c9cdd0', '#dfe2e3', '#a7adb1', '#8d9397', '#8d9397', '#b9bfc2', '#d0d4d6', '#b9bfc2', '#9aa0a4'],
      12
    );
    rund(
      N,
      'z',
      [0, 0, L],
      [
        [0, -K],
        [R - o, -K],
        [R, -K + o],
        [R, -K * 0.66],
        [R - 0.0011, -K * 0.5],
        [R, -K * 0.34],
        [R, -o],
        [R - o, 0],
        [0, 0],
      ],
      ['#a2a8ac', '#e2e5e6', '#c3c8ca', '#565c60', '#565c60', '#c3c8ca', '#e2e5e6', '#b4babd'],
      18
    );
    // the nut: a neck, the hexagon, a turned nose; in it the collet
    const u = -K - M; // its lower face
    N.dreh(
      'z',
      [0, 0, L],
      [
        [0, -K - 0.004],
        [0.0082, -K - 0.004],
        [0.0082, -K],
        [0, -K],
      ],
      '#7e858a',
      { seg: 14 }
    );
    N.mit(an(0, 0, L), () =>
      scheit(N, sechs(0.017, dm), u + 0.0022, -K - 0.0034, '#b3b9bc', { f: 0.0011, g: 0.0011, kante: '#dde0e2' })
    );
    rund(
      N,
      'z',
      [0, 0, L],
      [
        [0, u - 0.0007],
        [0.0049, u - 0.0007],
        [0.0056, u],
        [0.0072, u],
        [0.0082, u + 0.0009],
        [0.0082, u + 0.0024],
        [0, u + 0.0024],
      ],
      ['#5b6165', '#c9cdcf', '#6d7377', '#d5d9db', '#a4aaae', '#a4aaae'],
      12
    );
    return L + u;
  }
  const schaft = (N, z0, z1) =>
    rund(
      N,
      'z',
      [0, 0, 0],
      [
        [0, z0],
        [H.schaft / 2, z0],
        [H.schaft / 2, z1],
        [0, z1],
      ],
      S.schaft,
      12
    );
  // flutes: P = [[r, z] …] the edge from the tip upwards. In every ring the ground face (it looks the way the edge runs: clockwise from above), behind it the plate of
  // carbide, the body falling away from the edge, the flute, open to the top; there the wings slope to the hub, and that to the shank
  function fluegel(N, P, kern, h, koerper = S.petrol, nr = 2) {
    const dunkel = FNETZ.hell(FNETZ.lin(koerper), 0.6),
      hell = FNETZ.hell(FNETZ.lin(koerper), 1.5),
      [ro, zo] = P[P.length - 1],
      rn = min(0.0052, ro * 0.93), // the hub
      schnitt = ([r, z], frei) => {
        const c = min(kern, r * 0.52),
          p = max(c, r * 0.5, r - 0.0052), // so deep the plate sits
          t = min(0.42, 0.0017 / max(r, 0.0004)), // … and is 1.7 mm thick
          Q = [];
        for (let k = 0; k < nr; k++) {
          const q = (rr, w) => Q.push([rr * cos((k * TAU) / nr + w), rr * sin((k * TAU) / nr + w)]);
          q(c, 0);
          q(p, 0);
          q(r, 0);
          q(r * 0.985, t);
          q(r * 0.95, t + (1.2 - t) * 0.48);
          q(r * 0.88, 1.2);
          q(c * 1.1, 1.75);
        }
        return [z, frei ? Q.map(q => [q[0] * frei, q[1] * frei]) : Q];
      },
      R = P.map(q => schnitt(q)),
      F = [dunkel, [S.hart, S.blank], [S.blank, S.hart], koerper, koerper, dunkel, dunkel];
    R.push([zo + h * 0.72, schnitt([max(rn, ro * 0.62), zo])[1]]);
    huelle(N, R, (i, j) => (i < 0 ? dunkel : j < R.length - 2 ? F[i % 7] : (i % 7) % 6 < 2 ? dunkel : hell));
    rund(
      N,
      'z',
      [0, 0, 0],
      [
        [0, zo - 0.0004],
        [rn, zo - 0.0004],
        [rn, zo + h * 0.72],
        [H.schaft / 2, zo + h],
        [0, zo + h],
      ],
      [koerper, koerper, hell, koerper],
      12
    );
    return zo + h - 0.0012;
  }
  function werkzeug(id, o = {}) {
    const N = FNETZ.neu(),
      L = LAENGE[id],
      r = max(3, min(10, o.r || 6)) / 1000,
      oben = halter(N, L) + 0.002;
    if (id === 'plan') {
      schaft(N, 0.014, oben);
      // the body: three seats, three flutes between them
      const Ra = 0.0138,
        U = [];
      for (let k = 0; k < 3; k++) {
        const q = (rr, w) => U.push([rr * cos((k * TAU) / 3 + w), rr * sin((k * TAU) / 3 + w)]);
        q(hypot(0.0034, 0.0017), Math.atan2(0.0017, 0.0034));
        q(hypot(Ra, 0.0017), Math.atan2(0.0017, Ra));
        for (const w of [22, 40, 58, 72]) q(Ra, (w * PI) / 180);
        q(0.0104, (81 * PI) / 180);
        q(0.0068, (94 * PI) / 180);
        q(0.0056, (113 * PI) / 180);
      }
      const eng = U.map(p => [p[0] * 0.955, p[1] * 0.955]),
        F = [S.stahl, S.petrol, S.petrol, S.petrol, S.petrol, S.petrol, '#22464a', '#22464a', '#22464a'];
      huelle(
        N,
        [
          [0.0013, eng],
          [0.002, U],
          [0.0122, U],
          [0.013, eng],
        ],
        (i, j) => (i < 0 ? '#274f53' : j === 1 ? F[i % 9] : '#5d8f93')
      );
      rund(
        N,
        'z',
        [0, 0, 0],
        [
          [0, 0.0125],
          [0.0082, 0.0125],
          [0.0082, 0.0148],
          [0.0062, 0.0168],
          [0, 0.0168],
        ],
        [S.petrol, S.petrol, '#5d8f93', S.petrol],
        12
      );
      // three square inserts of carbide, each with its screw: the lower edge planes, the outer one stands 1.2 mm out of the body
      for (let k = 0; k < 3; k++)
        N.mit(um.z((k * TAU) / 3), () => {
          N.mit(reihe(an(0, 0.0017, 0), um.x(PI / 2)), () =>
            scheit(N, eck(0.0032, 0.015, 0, 0.0118), 0, 0.0017, S.hart, { f: 0.0005, kante: S.blank })
          );
          N.mit(reihe(an(0.0091, 0, 0.0059), um.x(PI / 2)), () => {
            scheit(N, viel(6, 0.0026), 0, 0.0006, '#9aa0a4', { f: 0.0005, kante: '#cfd3d5' });
            N.scheibe('z', [0, 0, 0], 0.0013, 0.0007, '#121314');
          });
        });
    } else if (id === 'kehl') {
      // the round nose: a quarter circle from the tip to the full width, then a straight piece
      const P = [4, 16, 31, 48, 68, 90].map(w => [r * sin((w * PI) / 180), r - r * cos((w * PI) / 180)]);
      schaft(N, fluegel(N, [...P, [r, r + 0.0055]], 0.0028, 0.0034), oben);
    } else if (id === 'fase') {
      // 45° down to a point: 30 mm wide, the widest the magazine lets through
      const w = tan(PI / 4),
        a = 0.0004,
        R = FTMASS.fase / 2;
      schaft(
        N,
        fluegel(
          N,
          [
            [a, 0],
            [0.005, 0.005 * w - a],
            [R, R * w - a],
            [R, R * w + 0.0022],
          ],
          0.0044,
          0.0052
        ),
        oben
      );
    } else if (id === 'rund') {
      // the quarter-round: a foot 8 mm wide, the hollow curve, the full width
      const a = FTMASS.fuss,
        P = [0, 20, 40, 60, 78, 90].map(w => [a + r - r * cos((w * PI) / 180), r * sin((w * PI) / 180)]);
      schaft(N, fluegel(N, [...P, [a + r, r + 0.0028]], 0.0036, 0.0046), oben);
    } else if (id === 'taster') taster(N, L, oben);
    return { netze: N.fertig(), L };
  }
  // the probe with its radio: a black cylinder, a small lamp in a ring round it, below the cap that gives way, the pin and the ruby
  function taster(N, L, oben) {
    const zo = L - 0.0295, // its upper face
      zu = zo - 0.027,
      K = 0.0026; // half the ball
    schaft(N, zo - 0.001, oben);
    N.stoff('lack');
    rund(
      N,
      'z',
      [0, 0, 0],
      [
        [0, zu],
        [0.0098, zu],
        [0.0118, zu + 0.0016],
        [0.0118, zu + 0.0158],
        [0.0118, zu + 0.0172],
        [0.0118, zo - 0.0012],
        [0.0106, zo],
        [0, zo],
      ],
      [S.schwarz, '#2c2f31', S.schwarz, '#5fc9a0', S.schwarz, '#34383b', '#26292b'],
      18
    );
    // the ruby
    const P = Array.from({ length: 6 }, (_, i) => [K * sin((i * PI) / 5), K - K * cos((i * PI) / 5)]);
    rund(N, 'z', [0, 0, 0], P, '#b3122a', 12, { weich: true });
    N.stoff('metall');
    // the cap under it, the pin of ceramic and steel
    rund(
      N,
      'z',
      [0, 0, 0],
      [
        [0, zu - 0.0032],
        [0.0034, zu - 0.0032],
        [0.0068, zu - 0.0006],
        [0.0068, zu + 0.0004],
        [0, zu + 0.0004],
      ],
      ['#7e858a', '#aeb4b8', '#c9cdd0', '#7e858a'],
      12
    );
    N.dreh(
      'z',
      [0, 0, 0],
      [
        [0, zu - 0.0072],
        [0.0016, zu - 0.0072],
        [0.0021, zu - 0.0062],
        [0.0021, zu - 0.0028],
        [0, zu - 0.0028],
      ],
      '#d7dadc',
      { seg: 9 }
    );
    N.dreh(
      'z',
      [0, 0, 0],
      [
        [0, K * 1.2],
        [0.0008, K * 1.2],
        [0.0008, zu - 0.007],
        [0, zu - 0.007],
      ],
      '#e9ebec',
      { seg: 7 }
    );
  }
  // ---------------------------------------------------------------- holding the blank ----------------------------------------------------------------
  // Everything here stands in a frame of its own: the blank begins at x = 0 and lies towards +x, y runs along its edge, z = 0 is the table. Nothing is higher than 12 mm,
  // and the cone that goes round 12 mm outside the blank with its point 4.5 mm over the table (the thinnest blank) finds a lip, a low foot, and only then a body.
  const NUTEN = min(...TAFEL.nuten) > FMASS.MAG.platte[1] + 0.01 ? [FMASS.MAG.platte[1], ...TAFEL.nuten] : TAFEL.nuten; // … and the one before the magazine
  // the stop: an angle of aluminium, its short leg against the blank, its foot on the table, screwed into the slots: at y = L[i], a outside the blank
  function winkel(N, y0, y1, L, a, quer) {
    N.stoff('metall');
    N.platte(
      'y',
      [
        [-0.0415, 0],
        [0, 0],
        [0, 0.0108],
        [-0.0008, 0.0116],
        [-0.0034, 0.0116],
        [-0.0042, 0.0108],
        [-0.0042, 0.0048],
        [-0.0054, 0.0036],
        [-0.0407, 0.0036],
        [-0.0415, 0.0028],
      ],
      y0,
      y1,
      S.alu
    );
    for (const y of L) {
      ring(N, -a, y, 0.0036, 0.006, 0.0012);
      kopf(N, -a, y, 0.0048, 0.005, 0.0058);
      if (quer) stein(N, -a, y, 0.028, 0.0028);
    }
  }
  // the nut of a slot: it looks out from under the piece it holds; hx, hy half its measures
  const stein = (N, x, y, hx, hy) =>
    N.mit(an(x, y, 0), () =>
      scheit(N, eck(-hx, hx, -hy, hy), -0.0085, -0.003, '#777e82', { f: 0.0005, kante: '#a4aaae' })
    );
  // a side clamp: a lip on a tongue that a flat cam pushes (a hexagon key from above, a half turn); body and foot stay, s: where its stud stands in the slot
  function spanner(N, teil, s, laengs) {
    N.teil('spann').stoff('metall');
    N.platte(
      'x',
      [
        [-0.023, 0],
        [-0.0166, 0],
        [-0.0166, 0.0042],
        [0.0166, 0.0042],
        [0.0166, 0],
        [0.023, 0],
        [0.023, 0.0104],
        [0.0219, 0.0115],
        [-0.0219, 0.0115],
        [-0.023, 0.0104],
      ],
      -0.058,
      -0.0205,
      '#b3b9bc'
    );
    // the cam with its mark
    rund(
      N,
      'z',
      [-0.0385, 0, 0],
      [
        [0, 0.0105],
        [0.0098, 0.0105],
        [0.0098, 0.0114],
        [0.0092, 0.0119],
        [0, 0.0119],
      ],
      [S.petrol, S.petrol, '#5d8f93', S.petrol],
      18
    );
    N.scheibe('z', [-0.0385, 0, 0], 0.0033, 0.01195, '#0e0f10');
    N.strich(-0.0335, -0.0297, -0.0005, 0.0005, 0.01195, S.blank);
    // the foot: as long as the way to the slot, the stud at the end of its hole
    const e = -s - 0.014;
    scheit(
      N,
      [
        [-0.052, -0.02],
        [-0.052, 0.02],
        [e + 0.004, 0.02],
        [e, 0.016],
        [e, -0.016],
        [e + 0.004, -0.02],
      ],
      0,
      0.0042,
      '#a9b0b4',
      { f: 0.0006, kante: '#d5d9db' }
    );
    if (s > 0.075) N.strich(-s - 0.0075, -0.064, -0.0034, 0.0034, 0.00425, '#26292b');
    mutter(N, -s, 0, 0.0042);
    if (laengs) stein(N, -s, 0, 0.032, 0.0028);
    else stein(N, -s, 0, 0.0028, 0.032);
    // what moves: the tongue, the lip, its pad
    N.teil(teil);
    N.quader(-0.036, -0.0043, -0.016, 0.016, 0.0004, 0.0036, '#8f9599');
    N.mit(reihe(an(-0.0044, 0, 0), um.y(PI / 2)), () =>
      scheit(N, eck(-0.0116, -0.0004, -0.026, 0.026), 0, 0.0032, S.alu, { f: 0, g: 0.0007, kante: '#e2e5e6' })
    );
    N.stoff('matt');
    N.quader(-0.0013, 0, -0.0252, 0.0252, 0.0008, 0.0108, '#2b3a3c');
    N.stoff('metall');
  }
  function klemmen(l, b) {
    const N = FNETZ.neu(),
      X = b / 2000,
      Y = l / 2000,
      li = ECKE[0] > 0 ? 1 : -1, // on this side is the stop
      dl = li > 0 ? PI : 0,
      nut = NUTEN.map(y => y - ECKE[1] + Y), // the slots as the blank sees them
      wo = (x, y, w, fn) => N.mit(reihe(an(x, y, 0), um.z(w)), fn),
      vorn = nut[nut.length - 1] - Y; // the first slot lies before the blank
    N.teil('spann');
    // front left the fixed corner: 14 mm of it stay free, so that no chip gets between
    const lang = min(0.186, 2 * Y - 0.008),
      quer = min(0.142, 2 * X - 0.008),
      halt = nut.filter(y => y < Y - 0.03 && y > Y - lang + 0.012);
    // (its frame looks into the blank: left the edge runs the other way round)
    wo(li * X, Y, dl, () =>
      winkel(
        N,
        ...(li > 0 ? [0.014, lang] : [-lang, -0.014]),
        halt.map(y => (li > 0 ? Y - y : y - Y)),
        0.03,
        true
      )
    );
    wo(li * X, Y, -PI / 2, () =>
      winkel(
        N,
        ...(li > 0 ? [-quer, -0.014] : [0.014, quer]),
        [0.036, quer - 0.022].map(v => -li * v),
        vorn
      )
    );
    // the side clamps stand in slots, well apart: in the middle of the edge a hand or a gripper takes the blank
    const frei = nut.filter(y => abs(y) < Y - 0.028),
      weit = y => (abs(y) < 0.106 ? 1 - abs(y) : abs(abs(y) - 0.72 * Y)),
      best = L => L.slice().sort((p, q) => weit(p) - weit(q))[0],
      paar = [best(frei.filter(y => y > 0)), best(frei.filter(y => y <= 0))].filter(y => y !== undefined);
    for (const y of paar) wo(-li * X, y, li > 0 ? 0 : PI, () => spanner(N, 'spannX', 0.079, true));
    // a long blank would turn about the end of the stop: opposite the rear clamp a short one more
    const hinten = min(...paar);
    if (hinten < Y - lang - 0.02) {
      N.teil('spann');
      wo(li * X, hinten, dl, () => winkel(N, -0.022, 0.022, [0], 0.03, true));
    }
    // from behind: against the front stop, their feet reach to the next slot
    const s = -Y - max(...nut.filter(y => y < -Y - 0.066), -Y - 0.166);
    for (const x of 2 * X < 0.26 ? [X - min(X, 0.09)] : [X - 0.065, X - 0.2])
      wo(li * x, -Y, PI / 2, () => spanner(N, 'spannY', s, false));
    return { netze: N.fertig(), HUB };
  }
  // ---------------------------------------------------------------- the little table beside it ----------------------------------------------------------------
  // castors, two shelves of birch board; below lie blanks that wait. Its top is where one puts a board down: TISCH.h
  const TISCH = { w: 0.62, d: 0.44, h: 0.742 };
  function beistell(vorrat = 4) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      X = TISCH.w / 2,
      Y = TISCH.d / 2;
    N.teil('wagen');
    for (const x of [-X + 0.03, X - 0.03])
      for (const y of [-Y + 0.03, Y - 0.03]) {
        N.stoff('lack');
        quader(x - 0.0125, x + 0.0125, y - 0.0125, y + 0.0125, 0.085, TISCH.h - 0.018, S.rahmen);
        N.stoff('metall');
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.078, 0.085, S.stahl);
        quader(x - 0.014, x - 0.011, y - 0.012, y + 0.016, 0.022, 0.08, S.stahl, { f: 0 });
        quader(x + 0.011, x + 0.014, y - 0.012, y + 0.016, 0.022, 0.08, S.stahl, { f: 0 });
        N.stoff('matt');
        zyl('x', [0, y + 0.004, 0.032], 0.032, x - 0.0095, x + 0.0095, '#2b2d2f', { seg: 18, f: 0.004 });
      }
    N.stoff('lack');
    for (const z of [0.2, TISCH.h - 0.033]) {
      for (const y of [-Y + 0.03, Y - 0.03])
        quader(-X + 0.04, X - 0.04, y - 0.0125, y + 0.0125, z - 0.0125, z + 0.0125, S.rahmen);
      for (const x of [-X + 0.03, X - 0.03])
        quader(x - 0.0125, x + 0.0125, -Y + 0.04, Y - 0.04, z - 0.0125, z + 0.0125, S.rahmen);
    }
    N.stoff('matt');
    quader(-X + 0.012, X - 0.012, -Y + 0.012, Y - 0.012, 0.2125, 0.2275, S.holz);
    quader(-X, X, -Y, Y, TISCH.h - 0.0205, TISCH.h, '#c39a68', { f: 0.003 });
    // blanks waiting: oak on end, the strips as fine dark lines, each a little off the one below
    const z0 = FNETZ.zufall(31);
    for (let k = 0; k < vorrat; k++) {
      const x = (z0() - 0.5) * 0.02,
        y = (z0() - 0.5) * 0.02,
        z = 0.2275 + k * 0.0392,
        n = 20,
        l = 0.512 / n;
      for (let i = 0; i < n; i++) {
        const t = 0.82 + 0.3 * z0();
        quader(
          x - 0.256 + i * l,
          x - 0.256 + (i + 1) * l,
          y - 0.156,
          y + 0.156,
          z,
          z + 0.0385 + (z0() - 0.5) * 0.001,
          FNETZ.hell(FNETZ.lin('#a97f4f'), t),
          { f: 0.0006, unten: 0.72 }
        );
      }
    }
    // a hand brush hangs at its side
    N.stoff('lack');
    quader(X - 0.012, X + 0.008, -0.12, 0.02, 0.585, 0.615, '#b5542f', { f: 0.005 });
    N.stoff('matt');
    quader(X - 0.01, X + 0.006, -0.11, 0.01, 0.53, 0.586, '#c9b27c', { f: 0.002 });
    N.stoff('metall');
    rohr(
      [
        [X, 0.012, 0.61],
        [X + 0.004, 0.012, 0.65],
        [X - 0.006, 0.012, 0.664],
        [X - 0.018, 0.012, 0.655],
      ],
      0.002,
      S.stahl,
      { seg: 6 }
    );
    return N.fertig();
  }
  // what the cutters measure, for the program and for the sheet that is cut: the facing cutter and the cone over all, half the foot of the quarter-round
  const FTMASS = { plan: 0.03, fase: 0.03, fuss: 0.004 };
  return {
    werkzeug,
    klemmen,
    beistell,
    TISCH,
    FTMASS,
    NUTEN,
    gestell: () => {
      const N = FNETZ.neu();
      N.teil('fest').stoff('metall');
      return N.fertig();
    },
  };
})();
