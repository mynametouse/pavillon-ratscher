// ===================== V30: the tools one holds in the hand, and what holds the board (FMWERK, pure) =====================
// For the way they work today (Falko, 24.12.2026, 12:15): a slim router with a cord, a chamfering and a round-nose cutter, the template for the juice groove, a flat random orbital
// sander, sponge, the sled of the table saw, battens with points to dry on; cord and hose hang by themselves (fert/fert_kabel.js). Nets of triangles (fert/fert_netz.js) in metres; x along the width, +y the front, z up.
// Nobody's name or colours on any of them.
//   FMWERK.fraese(B)       'fraese': its zero is the cutter's axis at the underside of its base; 'fase', 'kehl' the two cutters, 'spann' what flies
//   FMWERK.schablone(B, rahmen)   'schablone': its zero is the middle of the board's upper face; rahmen: with four stops round the board, it falls into place
//                          .FR its height, half its base, how thick it is where one holds it, how high that is; .KORD where the cord leaves it [place, direction]
//   FMWERK.schleifer()     'schleifer': zero in the middle of its disc, its tail to the back; .SL its height, .ROHR and .KORD2 where hose and cord leave it
//   FMWERK.schwamm()   .hobel()   the planer, zero at its knife
//   FMWERK.schlitten(l)    'schlitten': zero at the blade's line on the table, it lies to its left (−x); .LADE how thick it is
//   FMWERK.spitzen(l)      'spitzen': two battens, points up, l long; zero on the points, .SPITZ over the table
//   FMWERK.tisch()         'tisch' the bench all this is done on, 'matte' the mat that keeps the board from sliding, 'sauger' the vacuum behind it; .TISCH its measures
//   FMWERK.stock()         'stock' the push stick, its zero at the notch        .auszug(x0, x1)   'auszug': the table saw's table pulled out to x1 for a wide board
import { FNETZ } from './fert_netz.js';
import { FMBLOCK } from './fert_mod_block.js';
export const FMWERK = (() => {
  const C = FMBLOCK.C,
    { max, abs } = Math,
    HAND = {
      dunkel: '#2b3034',
      hell: '#8d9599',
      warn: '#c0692a',
      sohle: '#d7dbdc',
      mdf: '#b58f5f',
      mdfKante: '#94703f',
    };
  const LADE = 0.012,
    PLATTE = 0.012; // the template's plate
  // a piece of a tube's wall between two angles (0: +x, against the clock), closed all round
  function schale(N, ri, ra, z0, z1, w0, w1, col) {
    N.dreh('z', [0, 0, 0], [[ri, z0], [ra, z0], [ra, z1], [ri, z1], [ri, z0]], col, { seg: 30, von: w0, bis: w1 }); // prettier-ignore
    for (const [w, s] of [
      [w0, 1],
      [w1, -1],
    ]) {
      const c = Math.cos(w),
        d = Math.sin(w);
      N.flach([[ri * c, ri * d, z0], [ra * c, ra * d, z0], [ra * c, ra * d, z1], [ri * c, ri * d, z1]], col, [(ri * c - s * d) * 0.9, (ri * d + s * c) * 0.9, (z0 + z1) / 2]); // prettier-ignore
    }
  }
  // V34 (Falko, 24.12.2026, 16:29: „damit es eben der Originale ist“): the slim router with a cord. 550 W, 1.4 kg, 19 cm high on a base of 9 × 9 cm: a black sole, the cast
  // basket with its two windows and a clear shield towards him who works, the split sleeve with lever and wheel, the motor's bare metal with its rack, the slim body, the cord behind
  const FR = { h: 0.189, b: 0.045, r: 0.0322, griff: 0.122 };
  function fraese(B) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, tafel, rohr, blatt } = N,
      { cos, sin, PI } = Math,
      alu = '#b4babd',
      guss = '#9da4a8',
      nah = '#1b1e20';
    N.fein(1.55);
    N.teil('fraese').stoff('matt');
    tafel('z', FNETZ.rund(0.09, 0.09, 0.014), 0, 0.0056, '#1d2022', 0.0012);
    N.stoff('metall');
    // the foot of the basket, its two posts to the left and right, the sleeve over the windows
    tafel('z', FNETZ.rund(0.082, 0.082, 0.02), 0.0056, 0.0098, guss, 0.0012);
    for (const s of [0, PI]) schale(N, 0.0345, 0.0392, 0.0096, 0.05, s - 0.62, s + 0.62, guss);
    schale(N, 0.0333, 0.0392, 0.05, 0.079, -PI / 2 + 0.07, 1.5 * PI - 0.07, guss);
    for (const s of [-1, 1]) quader(s > 0 ? 0.0028 : -0.0128, s > 0 ? 0.0128 : -0.0028, -0.051, -0.0365, 0.053, 0.076, guss, { f: 0.0016, k: 1 }); // prettier-ignore
    for (const [x, y] of [[-0.034, -0.034], [0.034, -0.034], [-0.034, 0.034], [0.034, 0.034]]) zyl('z', [x, y, 0], 0.0034, 0.0098, 0.0112, '#6d7478', { seg: 10 }); // prettier-ignore
    // the clamp's bolt and its lever, laid round the sleeve
    zyl('x', [0, -0.0445, 0.0645], 0.0036, -0.02, 0.0165, alu, { seg: 10 });
    N.stoff('lack');
    rohr([[0.0172, -0.046, 0.0645], [0.029, -0.0405, 0.0645], [0.0395, -0.0265, 0.0645], [0.0445, -0.008, 0.0645], [0.0455, 0.006, 0.0645]], t => 0.0052 - 0.0013 * t, HAND.warn, { seg: 8 }); // prettier-ignore
    // the wheel that moves the motor up and down, knurled
    N.stoff('matt');
    zyl('x', [0, -0.012, 0.0665], 0.0098, -0.0505, -0.0392, HAND.dunkel, { seg: 20, f: 0.0014 });
    for (let i = 0; i < 12; i++) {
      const w = (i / 12) * 2 * PI,
        y = -0.012 + 0.0099 * cos(w),
        z = 0.0665 + 0.0099 * sin(w);
      quader(-0.0498, -0.0405, y - 0.0009, y + 0.0009, z - 0.0009, z + 0.0009, nah, { f: 0 });
    }
    // the motor in its sleeve: bare metal with a scale in front and the rack at the side of the wheel; collet and nut below
    N.stoff('metall');
    zyl('z', [0, 0, 0], 0.0326, 0.0275, 0.097, alu, { seg: 30, f: 0.0014 });
    dreh('z', [0, 0, 0], [[0.02, 0.0275], [0.016, 0.0215], [0.0105, 0.0205], [0.0105, 0.0105], [0.0085, 0.0085], [0.0032, 0.0085]], '#7f878b', { seg: 6 }); // prettier-ignore
    for (let i = 0; i < 9; i++) blatt('y', -0.0035 - (i % 2 ? 0 : 0.003), 0.0035, 0.0826 + i * 0.0015, 0.083 + i * 0.0015, 0.0327, '#2a2e30', 1); // prettier-ignore
    for (let i = 0; i < 8; i++) quader(-0.0345, -0.032, -0.0145, -0.0085, 0.0805 + i * 0.002, 0.0815 + i * 0.002, '#7a8286', { f: 0 }); // prettier-ignore
    // the body: a slim waist to hold, the wider head with the fan's slots, flat on top so that it stands on it while one changes the cutter
    N.stoff('lack');
    dreh('z', [0, 0, 0], [[0.0318, 0.0955], [0.0345, 0.0962], [0.0352, 0.1], [0.0345, 0.106], [0.0322, 0.116], [0.0316, 0.126], [0.0322, 0.138], [0.0338, 0.15], [0.0352, 0.159]], '#5b656a', { seg: 32, weich: 1 }); // prettier-ignore
    N.stoff('matt');
    // … soft where the fingers lie
    for (const s of [0, PI])
      for (let i = 0; i < 7; i++) schale(N, 0.031, 0.0333 + 0.0005 * abs((i - 3) / 3), 0.1115 + i * 0.0047, 0.1148 + i * 0.0047, s - 0.95, s + 0.95, HAND.dunkel); // prettier-ignore
    dreh('z', [0, 0, 0], [[0.0352, 0.159], [0.0364, 0.1605], [0.0366, 0.176], [0.0352, 0.184], [0.032, 0.1885], [0, FR.h]], HAND.dunkel, { seg: 32 }); // prettier-ignore
    for (let i = 0; i < 18; i++) {
      const w = (i / 18) * 2 * PI + 0.17;
      if (abs(cos(w)) < 0.36) continue; // (cord and switch sit there)
      N.mit(FNETZ.um.z(w), () => quader(0.0362, 0.0369, -0.0021, 0.0021, 0.1635, 0.1745, '#0c0e0f', { f: 0 }));
    }
    // the switch towards him, a ring in the warm colour under the head
    quader(-0.0078, 0.0078, 0.034, 0.0386, 0.1625, 0.1795, nah, { f: 0.0014, k: 1 });
    quader(-0.0052, 0.0052, 0.0384, 0.0402, 0.1655, 0.1765, '#33393d', { f: 0.0008, k: 1 });
    blatt('y', -0.0004, 0.0004, 0.1725, 0.1753, 0.04025, '#e9ecee', 1);
    N.stoff('lack');
    zyl('z', [0, 0, 0], 0.0357, 0.1568, 0.1594, HAND.warn, { seg: 32 });
    // the cord's sleeve
    N.stoff('matt');
    rohr([[0, -0.031, 0.1735], [0, -0.041, 0.1765], [0, -0.057, 0.1835], [0, -0.0735, 0.1925]], t => 0.0078 - 0.0036 * t, nah, { seg: 10 }); // prettier-ignore
    for (let i = 0; i < 4; i++) rohr([[0, -0.0425 - i * 0.0062, 0.1772 + i * 0.0029], [0, -0.0449 - i * 0.0062, 0.1783 + i * 0.0029]], 0.0079 - i * 0.0007, '#0f1112', { seg: 10 }); // prettier-ignore
    // through it one looks at the cutter
    N.stoff('glas');
    schale(N, 0.0398, 0.041, 0.0098, 0.0495, PI / 2 - 0.92, PI / 2 + 0.92, '#e9f3f4');
    N.fein(1);
    for (const [t, L] of [
      // a bearing below, the cone over it
      [
        'fase',
        [
          [0, -0.021],
          [0.006, -0.021],
          [0.006, -0.015],
          [0.0065, -0.0145],
          [0.0165, -0.0045],
          [0.0165, -0.002],
          [0.004, 0],
          [0.004, 0.012],
        ],
      ],
      // the round nose reaches through the template into the wood
      [
        'kehl',
        [
          [0, -PLATTE - B.rt / 1000],
          ...[0.4, 0.75, 0.95, 1].map(q => [
            q * (B.rr / 1000),
            -PLATTE - B.rt / 1000 + (B.rr / 1000) * (1 - Math.sqrt(1 - q * q)),
          ]),
          [B.rr / 1000, -0.004],
          [0.004, 0],
          [0.004, 0.012],
        ],
      ],
    ]) {
      N.teil(t).stoff('metall');
      dreh('z', [0, 0, 0], L, '#cfd4d6', { seg: 18 });
      // (two edges of hard metal, so that one sees it turn)
      for (const s of [-1, 1]) quader(s > 0 ? 0.003 : -max(0.005, L[4][0]), s > 0 ? max(0.005, L[4][0]) : -0.003, -0.0012, 0.0012, L[3][1], -0.003, '#7b8286', { f: 0 }); // prettier-ignore
    }
    return N.fertig();
  }
  // the opening is as much larger than the groove's middle line as the bush round the cutter is wide
  const HUELSE = 0.0095;
  function schablone(B, rahmen) {
    const N = FNETZ.neu(),
      { quader } = N,
      l = B.l / 2000,
      b = B.b / 2000,
      i = B.ra / 1000 - HUELSE, // so far inside the board's edge
      a = 0.085,
      d = PLATTE,
      X = l + a,
      Y = b + a,
      xi = l - i,
      yi = b - i,
      ecke = 0.012;
    N.teil('schablone').stoff('matt');
    quader(-X, X, yi, Y, 0, d, HAND.mdf, { f: 0.001 });
    quader(-X, X, -Y, -yi, 0, d, HAND.mdf, { f: 0.001 });
    quader(xi, X, -yi, yi, 0, d, HAND.mdf, { f: 0.001 });
    quader(-X, -xi, -yi, yi, 0, d, HAND.mdf, { f: 0.001 });
    // its corners are round, as the cutter goes: a small step in each
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const [u, v] of [
          [ecke * 0.35, ecke],
          [ecke, ecke * 0.35],
        ])
          quader(...(sx > 0 ? [xi - u, xi] : [-xi, -xi + u]), ...(sy > 0 ? [yi - v, yi] : [-yi, -yi + v]), 0, d, HAND.mdf, { f: 0 }); // prettier-ignore
    // the board's outline drawn on it with a pencil
    for (const s of [-1, 1]) {
      quader(-l, l, s * b - 0.0004, s * b + 0.0004, d, d + 0.0002, '#5d4a33', { f: 0 });
      quader(s * l - 0.0004, s * l + 0.0004, -b, b, d, d + 0.0002, '#5d4a33', { f: 0 });
    }
    if (rahmen) {
      const h = B.h / 1000 - 0.004,
        n = 0.0012,
        w = 0.024;
      for (const s of [-1, 1]) {
        quader(-l * 0.72, l * 0.72, s > 0 ? b + n : -b - n - w, s > 0 ? b + n + w : -b - n, -h, 0, C.bau, { f: 0.002 });
        quader(s > 0 ? l + n : -l - n - w, s > 0 ? l + n + w : -l - n, -b * 0.7, b * 0.7, -h, 0, C.bau, { f: 0.002 });
      }
    }
    return N.fertig();
  }
  // V34: the flat one: a disc of 15 cm, five millimetres of orbit, a brushless motor over it hardly ten centimetres high, a long paddle on top that the palm presses, behind it the
  // slim part with the keys for its speed and the cord, under that the pipe the hose is pushed onto. Its tail looks away from him (−y)
  const SL = { h: 0.108, tuelle: [0, -0.214, 0.047], kabel: [0, -0.231, 0.0905] };
  function schleifer() {
    const N = FNETZ.neu(),
      { zyl, dreh, rohr, quader, platte, blatt } = N,
      { PI, cos } = Math,
      oval = q => [q, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      nah = '#1b1e20';
    N.fein(1.55);
    N.teil('schleifer').stoff('matt');
    zyl('z', [0, 0, 0], 0.075, 0, 0.0016, '#b98a55', { seg: 40, f: 0 }); // the paper
    zyl('z', [0, 0, 0], 0.0746, 0.0016, 0.0032, '#d8d3c6', { seg: 40, f: 0 });
    dreh('z', [0, 0, 0], [[0.0742, 0.0032], [0.0742, 0.0098], [0.0715, 0.0128], [0.05, 0.014], [0, 0.014]], '#2c3134', { seg: 40 }); // prettier-ignore
    // the rubber lip that brakes the disc, over it the hood for the dust
    dreh(
      'z',
      [0, 0, 0],
      [
        [0.05, 0.0145],
        [0.0672, 0.0145],
        [0.0692, 0.0215],
        [0.0668, 0.0225],
      ],
      '#141618',
      { seg: 36 }
    );
    N.stoff('lack');
    dreh('z', [0, 0, 0], [[0.0668, 0.0222], [0.0675, 0.0275], [0.0655, 0.034], [0.0565, 0.0415], [0.0475, 0.047], [0.0448, 0.0525]], '#5b656a', { seg: 36, weich: 1 }); // prettier-ignore
    zyl('z', [0, 0, 0], 0.0454, 0.0522, 0.0552, HAND.warn, { seg: 36 });
    dreh(
      'z',
      [0, 0, 0],
      [
        [0.0446, 0.055],
        [0.0448, 0.064],
        [0.0446, 0.078],
      ],
      '#6d777c',
      { seg: 36 }
    );
    N.stoff('matt');
    // the motor's slots, the cap one lays the hand on
    for (let i = 0; i < 22; i++) {
      const w = (i / 22) * 2 * PI;
      if (cos(w + PI / 2) > 0.72) continue; // (there the tail begins)
      N.mit(FNETZ.um.z(w), () => quader(0.0442, 0.0452, -0.0019, 0.0019, 0.0585, 0.0725, '#101213', { f: 0 }));
    }
    dreh('z', [0, 0, 0], [[0.0449, 0.0775], [0.0456, 0.0815], [0.045, 0.0895], [0.0418, 0.0962], [0.0345, 0.1006], [0.022, 0.1026], [0, 0.103]], HAND.dunkel, { seg: 36, weich: 1 }); // prettier-ignore
    // the tail: broad where it leaves the head, slim at its end
    N.stoff('lack');
    N.mit(oval(1.28), () => rohr([[0, -0.03, 0.0775], [0, -0.06, 0.078], [0, -0.1, 0.0785], [0, -0.14, 0.078], [0, -0.168, 0.0775], [0, -0.183, 0.0775]], t => 0.0235 - 0.0052 * t, '#5b656a', { seg: 20 })); // prettier-ignore
    N.stoff('matt');
    N.mit(oval(1.28), () => dreh('y', [0, 0, 0.0775], [[0, -0.1905], [0.0135, -0.1895], [0.0185, -0.184], [0.0188, -0.176]], HAND.dunkel, { seg: 20 })); // prettier-ignore
    // soft underneath, where the finger tips come round
    for (const s of [-1, 1]) quader(s > 0 ? 0.0225 : -0.0288, s > 0 ? 0.0288 : -0.0225, -0.128, -0.062, 0.07, 0.086, HAND.dunkel, { f: 0.0026, k: 1 }); // prettier-ignore
    // the paddle: over the cap, down towards the tail, a hinge at its end
    N.stoff('metall');
    platte('x', [[0.031, 0.1058], [0.0335, 0.1066], [0.031, 0.1085], [0.01, 0.1096], [-0.03, 0.1098], [-0.075, 0.1078], [-0.118, 0.1032], [-0.1205, 0.1008], [-0.117, 0.1002], [-0.075, 0.1048], [-0.03, 0.1068], [0.01, 0.1066]], -0.0148, 0.0148, '#8d9599'); // prettier-ignore
    N.stoff('matt');
    platte('x', [[0.026, 0.1088], [0.01, 0.1099], [-0.03, 0.1101], [-0.07, 0.1082], [-0.07, 0.109], [-0.03, 0.1109], [0.01, 0.1107], [0.026, 0.1094]], -0.0118, 0.0118, '#23282b'); // prettier-ignore
    quader(-0.012, 0.012, -0.124, -0.114, 0.0945, 0.1012, nah, { f: 0.0016, k: 1 });
    // the keys: on, slower, faster, and seven small lamps
    for (const [x, y] of [[0, -0.139], [-0.0085, -0.154], [0.0085, -0.154]]) zyl('z', [x, y, 0], 0.0048, 0.0962, 0.0984, x ? '#3a4145' : HAND.warn, { seg: 14 }); // prettier-ignore
    for (let i = 0; i < 7; i++) blatt('z', -0.0113 + i * 0.0034, -0.0092 + i * 0.0034, -0.1665, -0.1645, 0.0962, i < 4 ? '#9fe08a' : '#3f4a42', 1); // prettier-ignore
    // the pipe for the dust, out of the hood and along under the tail; on its end the hose sits with its sleeve
    rohr([[0, -0.048, 0.031], [0, -0.075, 0.0355], [0, -0.11, 0.0425], [0, -0.15, 0.0462], [0, -0.196, 0.047]], t => 0.0172 - 0.0022 * t, HAND.dunkel, { seg: 18 }); // prettier-ignore
    dreh('y', [0, 0, 0.047], [[0.0142, -0.186], [0.0188, -0.187], [0.0198, -0.192], [0.0196, -0.212], [0.0178, -0.217], [0.0155, -0.217]], '#15181a', { seg: 20 }); // prettier-ignore
    // the cord's sleeve
    rohr(
      [
        [0, -0.186, 0.0815],
        [0, -0.2, 0.0835],
        [0, -0.231, 0.0905],
      ],
      t => 0.0068 - 0.0032 * t,
      nah,
      { seg: 10 }
    );
    return N.fertig();
  }
  function schwamm() {
    const N = FNETZ.neu();
    N.teil('schwamm').stoff('matt');
    N.quader(-0.065, 0.065, -0.042, 0.042, 0.001, 0.036, '#d9b45a', { f: 0.007 });
    N.quader(-0.0645, 0.0645, -0.0415, 0.0415, 0.036, 0.044, '#4d6b4a', { f: 0.003 });
    return N.fertig();
  }
  // an electric planer: sole, body, grip; its zero is the knife, it goes along +x
  function hobel() {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N;
    N.teil('hobel').stoff('metall');
    quader(-0.16, -0.004, -0.045, 0.045, 0, 0.012, HAND.sohle, { f: 0.002, k: 1 });
    quader(0.008, 0.13, -0.045, 0.045, 0.0008, 0.0128, HAND.sohle, { f: 0.002, k: 1 });
    N.stoff('lack');
    quader(-0.14, 0.09, -0.045, 0.043, 0.012, 0.07, HAND.hell, { f: 0.008 });
    N.stoff('matt');
    quader(-0.05, 0.05, 0.043, 0.062, 0.016, 0.062, HAND.dunkel, { f: 0.006 });
    zyl('z', [0.085, 0, 0], 0.02, 0.07, 0.098, HAND.dunkel, { seg: 18, f: 0.004 });
    zyl('z', [0.085, 0, 0], 0.0205, 0.084, 0.088, HAND.warn, { seg: 18 });
    rohr([[-0.02, 0, 0.066], [-0.035, 0, 0.115], [-0.09, 0, 0.128], [-0.14, 0, 0.1], [-0.13, 0, 0.062]], 0.0165, HAND.dunkel, { seg: 12 }); // prettier-ignore
    rohr([[-0.13, 0, 0.09], [-0.2, 0, 0.1], [-0.34, 0.03, 0.02], [-0.42, 0.16, -0.2], [-0.44, 0.3, -0.5]], 0.0042, '#17191a', { seg: 6 }); // prettier-ignore
    return N.fertig();
  }
  // the sled: a plate, a strip in the table's slot, behind the board a fence with two grips, a stop at its end
  function schlitten(l) {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      x0 = -l - 0.05,
      y1 = 0.31;
    N.teil('schlitten').stoff('matt');
    quader(x0, -0.003, -0.24, y1, 0.0008, LADE, C.bau, { f: 0.001 });
    quader(x0, -0.003, y1 - 0.045, y1, LADE, 0.075, '#c7a068', { f: 0.003 });
    quader(x0 + 0.004, x0 + 0.03, 0.0, y1 - 0.045, LADE, 0.05, '#c7a068', { f: 0.002 });
    N.stoff('lack');
    for (const x of [x0 + 0.1, -0.12]) zyl('z', [x, y1 - 0.022, 0], 0.016, 0.075, 0.135, C.rot, { seg: 14, f: 0.004 });
    return N.fertig();
  }
  function spitzen(l) {
    const N = FNETZ.neu(),
      { quader, zyl } = N;
    N.teil('spitzen').stoff('matt');
    for (const x of [-l * 0.3, l * 0.3]) quader(x - 0.022, x + 0.022, -0.2, 0.2, -0.05, -0.006, C.bau, { f: 0.003 });
    N.stoff('metall');
    for (const x of [-l * 0.3, l * 0.3])
      for (const y of [-0.13, -0.05, 0.05, 0.13]) {
        zyl('z', [x, y, 0], 0.0018, -0.007, -0.0015, C.zink, { seg: 6 });
        zyl('z', [x, y, 0], 0.0008, -0.0015, 0, C.zink, { seg: 5 });
      }
    return N.fertig();
  }
  const TISCH = { w: 1.1, d: 0.66, h: 0.9, dick: 0.04, matte: 0.003 },
    SPITZ = 0.05;
  function tisch() {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      { w, d, h, dick } = TISCH;
    N.teil('tisch').stoff('matt');
    // a top of glued boards, legs, rails under it, a shelf
    for (let i = 0; i < 4; i++) {
      const y = -d / 2 + (i * d) / 4;
      quader(-w / 2, w / 2, y + 0.0004, y + d / 4 - 0.0004, h - dick, h, i % 2 ? '#c4a373' : '#ba9866', {
        f: 0.0015,
        k: 1,
      });
    }
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        const a = x * (w / 2 - 0.075),
          b = y * (d / 2 - 0.06);
        quader(a - 0.035, a + 0.035, b - 0.035, b + 0.035, 0, h - dick, C.bau, { f: 0.003 });
      }
    for (const y of [-1, 1]) quader(-w / 2 + 0.04, w / 2 - 0.04, y * (d / 2 - 0.06) - 0.014, y * (d / 2 - 0.06) + 0.014, h - dick - 0.09, h - dick, C.kante, { f: 0.002 }); // prettier-ignore
    for (const x of [-1, 1]) quader(x * (w / 2 - 0.075) - 0.014, x * (w / 2 - 0.075) + 0.014, -d / 2 + 0.06, d / 2 - 0.06, h - dick - 0.09, h - dick, C.kante, { f: 0.002 }); // prettier-ignore
    quader(-w / 2 + 0.05, w / 2 - 0.05, -d / 2 + 0.05, d / 2 - 0.05, 0.24, 0.258, C.holz, { f: 0.002 });
    // on the shelf: a box with discs of paper, a bucket of water
    N.stoff('lack');
    quader(-0.42, -0.14, -0.13, 0.11, 0.258, 0.37, '#7d868a', { f: 0.006 });
    zyl('z', [0.24, -0.02, 0], 0.115, 0.258, 0.45, '#2f5d7c', { seg: 24 });
    N.stoff('metall');
    zyl('z', [0.24, -0.02, 0], 0.118, 0.444, 0.452, C.zink, { seg: 24 });
    // behind it on the ground the vacuum the sander's hose leads to
    N.teil('sauger').stoff('matt');
    quader(0.33, 0.71, -1.06, -0.64, 0.07, 0.3, '#3a4145', { f: 0.014 });
    for (const x of [0.36, 0.68]) for (const y of [-1.0, -0.7]) zyl('x', [0, y, 0.045], 0.045, x - 0.018, x + 0.018, '#1b1d1f', { seg: 16, f: 0.004 }); // prettier-ignore
    N.stoff('lack');
    quader(0.34, 0.7, -1.05, -0.65, 0.302, 0.42, HAND.hell, { f: 0.022 });
    quader(0.45, 0.59, -0.652, -0.644, 0.27, 0.33, HAND.warn, { f: 0.002, k: 1 });
    N.stoff('matt');
    zyl('y', [0.5, 0, 0.34], 0.026, -0.66, -0.63, '#1b1d1f', { seg: 16 });
    N.teil('matte').stoff('matt');
    quader(-0.36, 0.36, -0.19, 0.31, h, h + TISCH.matte, '#39443f', { f: 0 });
    return N.fertig();
  }
  // a plate of wood with a notch and a grip; it lies in the notch behind the board
  function stock() {
    const N = FNETZ.neu();
    N.teil('stock').stoff('lack');
    N.quader(-0.006, 0.006, -0.02, 0.012, 0.0, 0.03, C.rot, { f: 0.002, k: 1 });
    N.teil('stock').stoff('lack');
    N.rohr([[0, 0.0, 0.026], [0, 0.07, 0.075], [0, 0.15, 0.125], [0, 0.2, 0.15]], 0.0125, C.rot, { seg: 10 }); // prettier-ignore
    N.stoff('matt');
    N.rohr([[0, 0.14, 0.12], [0, 0.19, 0.145], [0, 0.235, 0.15]], 0.0165, '#2b3034', { seg: 10 }); // prettier-ignore
    return N.fertig();
  }
  // two rails out of the saw's table to the right of him who stands there (−x) and a strip across them, level with it (zero: the table's upper face)
  function auszug(x0, x1) {
    const N = FNETZ.neu();
    N.teil('auszug').stoff('metall');
    for (const y of [-0.19, 0.19]) N.quader(-x1, -x0, y - 0.011, y + 0.011, -0.043, -0.021, C.zink, { f: 0.002, k: 1 });
    N.quader(-x1, 0.075 - x1, -0.3, 0.3, -0.021, 0, '#c4c9cc', { f: 0.002, k: 1 });
    return N.fertig();
  }
  return {
    fraese,
    schablone,
    schleifer,
    schwamm,
    hobel,
    schlitten,
    spitzen,
    tisch,
    stock,
    auszug,
    LADE,
    PLATTE,
    HUELSE,
    TISCH,
    SPITZ,
    FR,
    SL,
    KORD: { p: [0, -0.0735, 0.1925], d: [0, -0.88, 0.475] },
    KORD2: { p: SL.kabel, d: [0, -0.97, 0.24] },
    ROHR: { p: SL.tuelle, d: [0, -1, 0] },
  };
})();
if (typeof window !== 'undefined') window.FMWERK = FMWERK;
