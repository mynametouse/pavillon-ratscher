// ===================== V27c: what belongs to the gantry router (FTEILE, pure) =====================
// The tools in their holders, the fixed stop and the side clamps, the little table beside it. The stand with what is under it: fert_mod_fraese_gestell.js. The
// machine itself: fert_mod_fraese.js. All measures from FMASS; metres, x along the width, +y the front, z up; +x is the left hand of the one who stands before it.
//   FTEILE.werkzeug(id, { r, winkel, rund })   { netze, L }  id: plan kehl fase rund taster – part „wz“: the nose at z = L, the tip at z = 0, cone and stud above
//                                the nose. The edges are ground for a spindle that turns clockwise seen from above. r: the groove’s radius (mm), winkel: of the
//                                bevel (45 or 30°), rund: radius of the quarter-round (6 mm, as the program cuts it) – the shapes FFELD.WERK takes out of the wood
//   FTEILE.klemmen(l, b)         { netze, HUB, nocken }  stop and clamps round a blank of l × b mm (l along y, b along x; its middle at 0/0, z = 0 the table): parts spann
//                                (stays), spannX (right, closes towards +x) and spannY (at the back, closes towards +y) – drawn closed, open they stand HUB away
//   FTEILE.beistell(n), .TISCH   the little table beside it with n blanks that wait
//   FTEILE.gestell(), .SAUGER, .SCHIRM, .GESTELL   the stand (part „fest“), the upper end of its hose, the face of its screen, the boxes it takes up
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
import { FKLEIN } from './fert_kleinteile.js';
import { FGESTELL } from './fert_mod_fraese_gestell.js';
export const FTEILE = (() => {
  const { min, max, sin, cos, tan, PI, hypot, abs } = Math,
    TAU = 2 * PI,
    { an, um, reihe } = FNETZ,
    { rund, scheit, eck, innen, huelle, sechs, viel, kopf, scheibchen, mutter } = FKLEIN,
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
          q(max(p, r - 0.0007), 0); // the last seven tenths of the face are ground bright
          q(r, 0);
          q(r * 0.985, t);
          q(r * 0.98, t + min(0.12, 0.0003 / max(r, 0.0004))); // … and between plate and body shines the seam of solder
          q(r * 0.95, t + (1.2 - t) * 0.48);
          q(r * 0.88, 1.2);
          q(c * 1.1, 1.75);
        }
        return [z, frei ? Q.map(q => [q[0] * frei, q[1] * frei]) : Q];
      },
      R = P.map(q => schnitt(q)),
      F = [dunkel, S.hart, S.blank, [S.blank, S.hart], S.lot, koerper, koerper, dunkel, dunkel],
      n = F.length;
    R.push([zo + h * 0.72, schnitt([max(rn, ro * 0.62), zo])[1]]);
    huelle(N, R, (i, j) => (i < 0 ? dunkel : j < R.length - 2 ? F[i % n] : (i % n) % (n - 1) < 3 ? dunkel : hell));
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
          N.mit(reihe(an(0, 0.0017, 0), um.x(PI / 2)), () => platte(N, eck(0.0032, 0.015, 0, 0.0118), 0.0017));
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
      // a cone down to a point, 45° or flatter: 28 mm wide, so it hangs down through its block
      const w = tan(((o.winkel || 45) * PI) / 180),
        a = 0.00012,
        R = FTMASS.fase / 2,
        z = x => (x - a) * w;
      schaft(
        N,
        fluegel(
          N,
          [
            [a, 0],
            [0.005, z(0.005)],
            [R, z(R)],
            [R, z(R) + 0.0022],
          ],
          0.0044,
          0.0052
        ),
        oben
      );
    } else if (id === 'rund') {
      // the quarter-round: a foot 8 mm wide, the hollow curve, the full width (its radius is its own, not the groove’s)
      const a = FTMASS.fuss,
        q = max(3, min(10, o.rund || 6)) / 1000,
        P = [0, 20, 40, 60, 78, 90].map(w => [a + q - q * cos((w * PI) / 180), q * sin((w * PI) / 180)]);
      schaft(N, fluegel(N, [...P, [a + q, q + 0.0028]], 0.0036, 0.0046), oben);
    } else if (id === 'kontur') {
      // V28, the one that trims the sides: solid carbide, 8 mm, two flutes that wind up it once
      const rr = FTMASS.kontur / 2,
        lang = 0.05,
        n = N.grob ? 5 : 15,
        schnitt = (k, f = 1) => {
          const U = [];
          for (let e = 0; e < 2; e++)
            for (const [q, w] of [
              [1, 0],
              [0.985, 0.32],
              [0.93, 0.95],
              [0.56, 1.35],
              [0.46, 1.95],
              [0.52, 2.6],
            ])
              // prettier-ignore
              U.push([rr * f * q * cos(e * PI + w + k * 1.1 * TAU), rr * f * q * sin(e * PI + w + k * 1.1 * TAU)]);
          return U;
        },
        R = [
          [0, schnitt(0, 0.93)],
          ...Array.from({ length: n + 1 }, (_, i) => [0.0004 + (lang * i) / n, schnitt(i / n)]),
        ],
        F = [S.blank, '#aeb4b8', S.hart, '#5a6064', '#4c5155', '#6b7175'];
      huelle(N, R, (i, j) => (i < 0 ? S.hart : F[i % 6]));
      schaft(N, lang - 0.0006, oben);
    } else if (id === 'taster') taster(N, L, oben);
    return { netze: N.fertig(), L };
  }
  // an insert of carbide: the face that cuts looks along +z, d thick, a bright line round it; behind the edge it draws in
  function platte(N, U, d) {
    const I = innen(U, 0.0007),
      R = innen(U, 0.0005),
      m = [U.reduce((s, q) => s + q[0], 0) / U.length, U.reduce((s, q) => s + q[1], 0) / U.length, d / 2],
      an_ = (L, z) => L.map(q => [...q, z]);
    N.flach(an_(I, d), S.hart, m);
    N.flach(an_(R, 0), S.hart, m);
    U.forEach((q, i) => {
      const j = (i + 1) % U.length;
      N.flach(
        [
          [...q, d],
          [...U[j], d],
          [...I[j], d],
          [...I[i], d],
        ],
        S.blank,
        [m[0], m[1], 0]
      );
      N.flach(
        [
          [...R[i], 0],
          [...R[j], 0],
          [...U[j], d],
          [...q, d],
        ],
        '#a9afb3',
        m
      );
    });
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
      scheibchen(N, -a, y, 0.0036, 0.006, 0.0012);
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
    N.flach(
      viel(6, 0.0034).map(q => [q[0] - 0.0385, q[1], 0.01195]),
      '#0e0f10'
    );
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
    if (s > 0.075)
      N.flach(
        [...viel(10, 0.0034).slice(8), ...viel(10, 0.0034).slice(0, 3)]
          .map(q => [q[0] - 0.0664, q[1], 0.00425])
          .concat(
            viel(10, 0.0034)
              .slice(3, 8)
              .map(q => [q[0] - s - 0.0045, q[1], 0.00425])
          ),
        '#26292b'
      );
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
      quer = min(0.112, 2 * X - 0.008),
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
        [0.034, quer - 0.018].map(v => -li * v),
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
    const quere = 2 * X < 0.26 ? [X - min(X, 0.09)] : [X - 0.065, X - 0.2];
    for (const x of quere) wo(li * x, -Y, PI / 2, () => spanner(N, 'spannY', s, false));
    // nocken: the middles of the cams one turns, on the table: the right ones, then the rear ones
    return {
      netze: N.fertig(),
      HUB,
      nocken: { x: paar.map(y => [-li * (X + 0.0385), y]), y: quere.map(x => [li * x, -Y - 0.0385]) },
    };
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
    quader(X - 0.012, X + 0.008, -0.12, 0.02, 0.585, 0.615, S.petrol, { f: 0.005 });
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
  const FTMASS = { plan: 0.03, fase: 0.028, fuss: 0.004, kontur: 0.008 };
  return {
    werkzeug,
    klemmen,
    beistell,
    TISCH,
    FTMASS,
    NUTEN,
    // the stand and what is under it, part „fest“ in the machine’s frame; the end of its hose; the boxes it takes up
    gestell: FGESTELL.bau,
    SAUGER: FGESTELL.SAUGER,
    SCHIRM: FGESTELL.SCHIRM,
    GESTELL: FGESTELL.MASS,
  };
})();
