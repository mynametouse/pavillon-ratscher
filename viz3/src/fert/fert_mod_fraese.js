// ===================== V27c: the gantry router with its tool changer (FFRAESE, pure) =====================
// Falko, 23.12.2026, 20:33: „sichergehen, dass die dargestellte Fräse realistisch diese hier nachstellt in Aufbau, Funktionen und Arbeitsweise“. An open machine for the
// bench: the table stands still, the gantry goes along y on both side beams, the slide along x, the tall box with motor and changer as a whole up and down. The tools
// hang in the last plate of the table. Its measures: fert_mass.js; tools, clamps, stand, compressor, screen: fert_mod_fraese_teile.js; hoses and cables: fert_leitung.js.
// Metres in the machine's frame: +y the front, z up, +x the left of the one who stands before it (LI). Parts and their zeros:
//   fest      the machine's zero            portal  y = axis − VOR (the middle of the beam)      schlitten  in the gantry, x = axis
//   pinole    in the slide, z = the nose    spindel in the box, about its own axis               absaug     in the slide, z = the tips of the bristles
//   FFRAESE.bau()   { netze: { 'part:surface': net } }      FFRAESE.stelle(w)   [[part, [x, y, z]] …] for w = { x, y, n, b } (axis, nose, bristles)
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
import { FKLEIN } from './fert_kleinteile.js';
import { FTEILE } from './fert_mod_fraese_teile.js';
export const FFRAESE = (() => {
  const { PI, sin, cos, min, max, sign, abs, atan2, hypot } = Math;
  const { HB, Z0, RAHMEN, TAFEL, DURCHLASS, WEG, VOR, ECKE, MAG, NR, ABS, DUESE } = FMASS;
  const LI = sign(ECKE[0]), // the stop stands front left: this way is left for the one before the machine
    RE = -LI;
  const C = {
    graphit: '#3a3f43',
    dunkel: '#25292c',
    schwarz: '#17191a',
    petrol: '#234a4e',
    alu: '#c5c9cb',
    alu2: '#b0b5b8',
    stahl: '#8f9599',
    hell: '#d9dcde',
    platte: '#e4e3dd',
    kern: '#b59b78',
    messing: '#b08d3e',
    blau: '#2f6fb0',
  };
  // ---- the machine's own measures (all others: FMASS) ----
  const XI = TAFEL.b / 2, // the table's edge
    XA = RAHMEN.b / 2, // the side beams' outer face
    XM = (XI + XA) / 2, // the slot in their top: the gantry's feet go down there
    YT = TAFEL.t / 2,
    BL = 0.0045, // the end plates
    U = HB + 0.006, // the frame's underside on its rubber feet
    O = Z0 - 0.0006, // the side beams' top: almost flush with the table
    HINTEN = YT + 0.008 - RAHMEN.t, // behind the motors
    BU = Z0 + DURCHLASS, // the lamp's underside
    B0 = BU + 0.004, // the beam: from here
    B1 = B0 + 0.1, // to here
    BT = 0.022, // half its depth
    WX = 0.334, // the cheeks' inner face
    KB = 0.045, // half the box's breadth
    KV = VOR - 0.043, // the box's front face; the motor stands before it
    KH = BT + 0.025, // its back
    MZ = 0.052, // the z motor on top of it
    KO = HB + RAHMEN.h - WEG.z[1] - MZ, // the box's top over the nose: with z all the way up the machine is as high as it says
    KU = max(-0.017, KO - 0.331),
    KL = ABS.hoch + ABS.borsten + 0.012, // the clamp's underside over the nose: the lifted shoe has room below it
    KD = 0.022,
    W1 = KL + KD, // the changer's upper stage …
    W2 = W1 + 0.037,
    M0 = W2 + 0.008, // … the motor, 250 long
    M1 = M0 + 0.25;
  // directions seen from a hole's middle: n even ones and those to the corners of the outline round it (else its corners would be cut off)
  const richtung = (n, x0, x1, y0, y1) =>
    [
      ...Array.from({ length: n }, (_, i) => -PI + ((i + 0.5) / n) * 2 * PI),
      atan2(y0, x0),
      atan2(y0, x1),
      atan2(y1, x0),
      atan2(y1, x1),
    ].sort((a, b) => a - b);
  const kreis = (R, r, x = 0, y = 0) => R.map(w => [x + r * cos(w), y + r * sin(w)]);
  // … and the outline in these directions: a rectangle about (x, y) with corners of radius r
  const rechteck = (R, x0, x1, y0, y1, r, x = 0, y = 0) =>
    R.map(w => {
      const c = cos(w),
        s = sin(w),
        t = min(c > 1e-9 ? x1 / c : c < -1e-9 ? x0 / c : 9, s > 1e-9 ? y1 / s : s < -1e-9 ? y0 / s : 9),
        p = [c * t, s * t],
        q = [min(max(p[0], x0 + r), x1 - r), min(max(p[1], y0 + r), y1 - r)],
        d = hypot(p[0] - q[0], p[1] - q[1]);
      // (in a corner's square: onto its arc)
      return r > 0 && abs(p[0] - q[0]) > 1e-9 && abs(p[1] - q[1]) > 1e-9
        ? [x + q[0] + ((p[0] - q[0]) * r) / d, y + q[1] + ((p[1] - q[1]) * r) / d]
        : [x + p[0], y + p[1]];
    });
  // a socket cap screw on a face that looks along ±ax (near ones; the others: N.schraube)
  const kopf = (N, ax, x, y, z, s, r = 0.004, h = 0.0034, c = '#6e7579') =>
    N.mit(
      FNETZ.reihe(
        FNETZ.an(x, y, z),
        ax === 'x' ? FNETZ.um.y((s * PI) / 2) : ax === 'y' ? FNETZ.um.x((-s * PI) / 2) : FNETZ.an(0, 0, 0)
      ),
      () => FKLEIN.kopf(N, 0, 0, 0, r, h, c)
    );
  // ---------------------------------------------------------------- frame, table, magazine ----------------------------------------------------------------
  function rahmen(N) {
    const { quader, tafel, scheibe, zyl, dreh, rohr, schraube, blatt } = N;
    N.teil('fest');
    for (const s of [-1, 1]) {
      const a = min(s * XI, s * XA),
        b = max(s * XI, s * XA);
      N.stoff('metall');
      quader(a, b, -YT, YT, U, O, C.alu, { f: 0.0022 });
      N.stoff('matt');
      // flat grooves along its outer face, the slot in its top with two lips against the chips
      for (const z of [0.02, 0.026, 0.049, 0.072, 0.078])
        blatt('x', -YT + 0.002, YT - 0.002, U + z - 0.0011, U + z + 0.0011, s * (XA + 0.0002), '#767c80', s);
      blatt('z', s * XM - 0.0075, s * XM + 0.0075, -YT + 0.004, YT - 0.004, O + 0.0002, '#101213');
      for (const e of [-1, 1]) {
        const x = s * XM;
        N.platte(
          'y',
          [
            [x + e * 0.0072, O + 0.0002],
            [x + e * 0.0004, O + 0.0021],
            [x + e * 0.0009, O + 0.0027],
            [x + e * 0.0072, O + 0.0016],
          ],
          -YT + 0.004,
          YT - 0.004,
          '#1d1f21'
        );
      }
      for (const y of [-0.39, 0.39]) zyl('z', [s * 0.335, y, 0], 0.017, HB, U, C.schwarz, { f: 0 });
    }
    // two cross beams carry the table, and the frame is square through them
    N.stoff('metall');
    for (const y of [-0.27, 0.27]) quader(-XI, XI, y - 0.02, y + 0.02, Z0 - TAFEL.d - 0.04, Z0 - TAFEL.d, C.alu2);
    // the end plates: as high as the beams, their corners round; screws, and the ends of both screws of y in their bearings
    for (const s of [1, -1]) {
      N.stoff('lack');
      const y = s * YT;
      tafel(
        'y',
        FNETZ.rund(XA * 2, O - U, 0.009, 5).map(q => [q[0], q[1] + (U + O) / 2]),
        min(y, y + s * BL),
        max(y, y + s * BL),
        C.graphit,
        0.0011
      );
      const h = y + s * BL;
      for (const e of [-1, 1]) {
        for (const [x, z] of [
          [0.012, 0.014],
          [-0.012, 0.014],
          [0.012, 0.084],
          [-0.012, 0.084],
        ])
          schraube('y', e * XM + x, h, U + z, 0.0036, 0.0022, s, '#8b9195');
        for (const x of [0.09, 0.24]) schraube('y', e * x, h, Z0 - 0.041, 0.0042, 0.0026, s, '#8b9195');
        if (s > 0) {
          N.stoff('metall');
          dreh(
            'y',
            [e * XM, h, U + 0.049],
            [
              [0.0125, 0],
              [0.0125, 0.0016],
              [0.0112, 0.0024],
              [0, 0.0024],
            ],
            C.alu2,
            { seg: 16 }
          );
          dreh(
            'y',
            [e * XM, h, U + 0.049],
            [
              [0.005, 0.002],
              [0.005, RAHMEN.t + HINTEN - YT - BL],
              [0, RAHMEN.t + HINTEN - YT - BL],
            ],
            C.hell,
            { seg: 12 }
          );
        }
      }
    }
    // the motors of y stand behind, one on either side: both screws are driven
    for (const s of [-1, 1]) {
      const x = s * (XA - 0.0285),
        z = U + 0.05;
      N.stoff('metall');
      quader(x - 0.0285, x + 0.0285, -YT - BL - 0.005, -YT - BL, z - 0.0285, z + 0.0285, C.alu2, { k: 1, f: 0.001 });
      N.stoff('lack');
      quader(x - 0.028, x + 0.028, HINTEN + 0.005, -YT - BL - 0.005, z - 0.028, z + 0.028, C.schwarz, { f: 0.005 });
      N.stoff('metall');
      quader(x - 0.028, x + 0.028, HINTEN, HINTEN + 0.005, z - 0.028, z + 0.028, C.alu2, { k: 1, f: 0.0016 });
      N.stoff('matt');
      rohr(
        [
          [x - s * 0.029, -0.47, z - 0.012],
          [x - s * 0.042, -0.47, z - 0.012],
          [x - s * 0.05, -0.47, z - 0.018],
          [x - s * 0.052, -0.47, HB + 0.055],
        ],
        0.0034,
        C.dunkel,
        { seg: 6 }
      );
    }
    // ---- the table: coated boards, an aluminium slot between them ----
    const nuten = TAFEL.nuten,
      hb = 0.008; // half a slot's bar
    for (let k = 0; k < nuten.length; k++) {
      const y0 = nuten[k] + hb,
        y1 = k < nuten.length - 1 ? nuten[k + 1] - hb : YT;
      N.stoff('lack');
      quader(-XI, XI, y0, y1, Z0 - TAFEL.d, Z0, FNETZ.hell(FNETZ.lin(C.platte), 1 - 0.035 * ((k * 5) % 3)), {
        k: 1,
        f: 0.0007,
      });
      N.stoff('metall');
      const ys = y1 - y0 > 0.06 ? [y0 + 0.018, y1 - 0.018] : [(y0 + y1) / 2];
      for (const x of [-0.29, -0.1, 0.1, 0.29])
        for (const y of ys) scheibe('z', [x, y, Z0], 0.0052, 0.0002, '#a2a7aa', '#1b1d1f');
      nut(N, nuten[k]);
    }
    // traces of work on the boards: where a cutter went a hair too deep, a shade darker (seen from near, not in the still picture)
    if (!N.grob) {
      const zf = FNETZ.zufall(11);
      N.stoff('matt');
      for (let i = 0; i < 16; i++) {
        const k = 1 + ((zf() * (nuten.length - 2)) | 0),
          u = nuten[k] + hb + 0.012,
          o = nuten[k] + 0.1 - hb - 0.012,
          x = ECKE[0] - 0.03 - zf() * 0.36,
          y = u + zf() * (o - u),
          laengs = zf() < 0.6,
          l = 0.03 + zf() * 0.12,
          c = FNETZ.hell(FNETZ.lin('#c9c4b6'), 0.94 + zf() * 0.1);
        if (laengs) blatt('z', max(-XI + 0.02, x - l), x, y, y + 0.0009, Z0 + 0.00012, c);
        else blatt('z', x, x + 0.0009, max(u, y - l), y, Z0 + 0.00012, c);
      }
    }
    magazin(N);
    kasten(N);
  }
  // an aluminium bar with an open slot, 9 mm deep, along x
  function nut(N, y) {
    const { quader, blatt } = N,
      q = TAFEL.nut / 2,
      t = Z0 - 0.0005;
    N.stoff('metall');
    for (const s of [-1, 1])
      quader(-XI, XI, min(y + s * q, y + s * 0.0078), max(y + s * q, y + s * 0.0078), Z0 - 0.012, t, C.alu);
    N.stoff('matt');
    blatt('z', -XI, XI, y - 0.0078, y + 0.0078, Z0 - 0.0095, '#4a4f53');
  }
  // ---- the magazine: the last plate of the table with ten places and the length sensor ----
  const PLATZ = Object.values(NR).map(n => n - 1);
  function magazin(N) {
    const { quader, ring, blatt, dreh, zyl, rohr, schraube } = N,
      [y0, yv, z0, z1] = MAG.platte,
      y1 = yv - 0.008,
      n = 24,
      loch = 0.0155,
      my = MAG.y;
    N.stoff('metall');
    // the plate in fields: with a hole where a tool hangs through
    const X = [...MAG.x, MAG.sensor[0]].sort((a, b) => a - b),
      rand = [-XI, ...X.slice(1).map((x, i) => (x + X[i]) / 2), XI];
    X.forEach((x, i) => {
      const da = PLATZ.some(k => MAG.x[k] === x);
      if (da) {
        const e = [rand[i] - x, rand[i + 1] - x, y0 - my, y1 - my],
          R = richtung(n, ...e);
        ring('z', rechteck(R, ...e, 0, x, my), kreis(R, 0.0165, x, my), z0, z1, C.alu, { nur: true, oben: true });
      } else {
        blatt('z', rand[i], rand[i + 1], y0, y1, z1, C.alu);
      }
    });
    blatt('y', -XI, XI, z0, z1, y1, C.alu2);
    for (const x of [-0.3, 0.3])
      for (const y of [y0 + 0.014, y1 - 0.014]) schraube('z', x, y, z1, 0.0045, 0.0018, 1, '#8b9195');
    // blocks: the collar lies on the rim of the hole, cutter and nut hang down through the plate
    for (const k of PLATZ) {
      const x = MAG.x[k];
      N.stoff('metall');
      const e = [-0.021, 0.021, -0.021, 0.021],
        R = richtung(n, ...e);
      ring('z', rechteck(R, ...e, 0.004, x, my), kreis(R, loch, x, my), z1, MAG.z - 0.0008, C.alu2, {
        oben: true,
      });
      ring('z', kreis(R, 0.0195, x, my), kreis(R, loch + 0.0002, x, my), MAG.z - 0.0008, MAG.z, C.hell, { oben: true });
      for (const e of [-1, 1]) schraube('z', x + e * 0.0168, my + 0.0168, MAG.z - 0.0008, 0.0024, 0.0004, 1, '#6e7579');
    }
    // the places' numbers, in strokes
    N.stoff('matt');
    MAG.x.forEach((x, i) => ziffern(N, String(i + 1), x, y1 - 0.0105, z1 + 0.0002, 0.0075, '#2a2e31'));
    // flat black plugs in the empty places
    N.stoff('matt');
    MAG.x.forEach((x, i) => {
      if (PLATZ.includes(i)) return;
      dreh(
        'z',
        [x, my, z1],
        [
          [0.0185, 0],
          [0.0185, 0.002],
          [0.0172, 0.0032],
          [0.0085, 0.0032],
          [0.0075, 0.0022],
          [0, 0.0022],
        ],
        C.schwarz,
        { seg: 18 }
      );
    });
    // the length sensor: foot, body, the button it is touched on; its cable goes over the edge into the box behind
    const [sx, sy, sz] = MAG.sensor;
    N.stoff('metall');
    quader(sx - 0.0185, sx + 0.0185, sy - 0.0185, sy + 0.0185, z1, z1 + 0.009, C.alu2, { k: 1, f: 0.0012 });
    for (const e of [-1, 1]) schraube('z', sx + e * 0.0135, sy - e * 0.0135, z1 + 0.009, 0.0024, 0.0014, 1, '#6e7579');
    N.stoff('lack');
    dreh(
      'z',
      [sx, sy, z1 + 0.009],
      [
        [0.0128, 0],
        [0.0128, 0.013],
        [0.0116, 0.0145],
        [0.0075, 0.0145],
      ],
      C.graphit,
      { seg: 18 }
    );
    N.stoff('metall');
    dreh(
      'z',
      [sx, sy, 0],
      [
        [0.0068, z1 + 0.0225],
        [0.0068, sz - 0.001],
        [0.0058, sz],
        [0, sz],
      ],
      '#dfe2e4',
      { seg: 16 }
    );
    N.stoff('matt');
    rohr(
      [
        [sx, sy - 0.012, z1 + 0.012],
        [sx, sy - 0.024, z1 + 0.0115],
        [sx, y0 + 0.004, z1 + 0.0035],
        [sx, y0 - 0.006, z1 + 0.0025],
        [sx, y0 - 0.011, z1 - 0.006],
        [sx, y0 - 0.0125, HB + 0.07],
      ],
      0.0022,
      C.dunkel,
      { seg: 6 }
    );
    // under the plate, outside on the end plate: two air valves with their silencers
    for (const e of [-1, 1]) {
      const x = LI * 0.1 + e * 0.02,
        h = -YT - BL;
      N.stoff('lack');
      quader(x - 0.0125, x + 0.0125, h - 0.028, h, Z0 - 0.036, Z0 - 0.012, C.dunkel, { k: 1, f: 0.0015 });
      N.stoff('metall');
      quader(x - 0.0095, x + 0.0095, h - 0.024, h - 0.004, Z0 - 0.012, Z0 - 0.007, C.alu2);
      N.stoff('matt');
      zyl('y', [x, 0, Z0 - 0.018], 0.0042, h - 0.043, h - 0.028, C.messing, { f: 0 });
      rohr(
        [
          [x + e * 0.006, h - 0.028, Z0 - 0.029],
          [x + e * 0.006, h - 0.038, Z0 - 0.029],
          [x + e * 0.004, h - 0.041, Z0 - 0.037],
          [x + e * 0.004, h - 0.041, HB + 0.066],
        ],
        0.003,
        C.blau,
        { seg: 6 }
      );
    }
  }
  // seven strokes make a digit; h: its height; read by the one who stands before the machine
  const SEG = {
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    6: 'afgedc',
    7: 'abc',
    8: 'abcdefg',
    9: 'abcdfg',
    0: 'abcdef',
  };
  function ziffern(N, t, x, y, z, h, c) {
    const b = h * 0.5,
      w = h * 0.13,
      k = b + h * 0.24,
      x0 = ((t.length - 1) * k) / 2;
    [...t].forEach((q, i) => {
      const m = x0 - i * k; // (u runs to the right of the reader)
      for (const s of SEG[q]) {
        const [u0, u1, v0, v1] = {
          a: [-b / 2, b / 2, h / 2 - w, h / 2],
          g: [-b / 2, b / 2, -w / 2, w / 2],
          d: [-b / 2, b / 2, -h / 2, -h / 2 + w],
          b: [b / 2 - w, b / 2, 0, h / 2],
          c: [b / 2 - w, b / 2, -h / 2, 0],
          f: [-b / 2, -b / 2 + w, 0, h / 2],
          e: [-b / 2, -b / 2 + w, -h / 2, 0],
        }[s];
        // (LI is his left: his right is −LI)
        const a = x + LI * (m - u0),
          e = x + LI * (m - u1);
        N.blatt('z', min(a, e), max(a, e), y - v1, y - v0, z, c);
      }
    });
  }
  const DOSE = [RE * 0.05, HINTEN + 0.002, HB + 0.0375]; // where the sleeve goes into the electronics: from behind, the tall box comes over it from above
  // ---- the box with the electronics, low at the back between the two motors ----
  function kasten(N) {
    const { quader, blatt, scheibe, dreh, zyl, schraube } = N,
      h = HINTEN + 0.004,
      v = -YT - BL,
      z0 = HB + 0.009,
      z1 = HB + 0.066,
      b = 0.235;
    N.teil('fest').stoff('lack');
    quader(-b, b, h, v, z0, z1, '#5d6468', { f: 0.0025 });
    N.stoff('matt');
    // the lid's seam, a small window with the board behind it, two lamps, the fan
    blatt('y', -b + 0.004, b - 0.004, z1 - 0.0085, z1 - 0.0078, h - 0.0002, '#2a2e31', -1);
    blatt('y', LI * 0.045 - 0.027, LI * 0.045 + 0.027, z0 + 0.012, z0 + 0.041, h - 0.0003, '#14211d', -1);
    for (let i = 0; i < 5; i++)
      blatt(
        'y',
        LI * 0.045 - 0.021 + i * 0.009,
        LI * 0.045 - 0.0155 + i * 0.009,
        z0 + 0.018 + (i % 2) * 0.009,
        z0 + 0.024 + (i % 2) * 0.009,
        h - 0.0005,
        i % 2 ? '#4b6b52' : '#8f9a86',
        -1
      );
    scheibe('y', [LI * 0.045 - 0.02, h, z0 + 0.0345], 0.002, -0.0006, '#58d874', '#a8ffb8', -1);
    scheibe('y', [LI * 0.045 - 0.012, h, z0 + 0.0345], 0.002, -0.0006, '#e6b524', '#ffe68a', -1);
    for (const r of [0.0185, 0.0125, 0.0065])
      dreh(
        'y',
        [LI * 0.115, h, (z0 + z1) / 2 - 0.004],
        [
          [r - 0.0032, -0.0006],
          [r, -0.0006],
        ],
        '#191b1c',
        { seg: 20 }
      );
    scheibe('y', [LI * 0.115, h, (z0 + z1) / 2 - 0.004], 0.0035, -0.0008, '#191b1c', null, -1);
    N.stoff('metall');
    for (const [x, z] of [
      [-b + 0.012, z1 - 0.005],
      [b - 0.012, z1 - 0.005],
      [0, z1 - 0.005],
      [-b + 0.012, z0 + 0.008],
      [b - 0.012, z0 + 0.008],
    ])
      schraube('y', x, h, z, 0.0024, 0.0013, -1, '#9aa0a4');
    // sockets: power, network, emergency stop; the gland the sleeve goes in at
    N.stoff('matt');
    dreh(
      'y',
      [DOSE[0], h, DOSE[2]],
      [
        [0.0085, -0.004],
        [0.0125, -0.004],
        [0.0145, -0.0015],
        [0.0145, 0],
      ],
      C.schwarz,
      { seg: 16 }
    );
    quader(RE * 0.2 - 0.011, RE * 0.2 + 0.011, HINTEN, h, z0 + 0.012, z0 + 0.03, C.schwarz);
    quader(RE * 0.14 - 0.008, RE * 0.14 + 0.008, HINTEN + 0.001, h, z0 + 0.014, z0 + 0.028, '#8d9498');
    zyl('y', [LI * 0.2, 0, z0 + 0.021], 0.0085, HINTEN + 0.001, h, C.schwarz, { f: 0 });
  }
  // ---------------------------------------------------------------- the gantry ----------------------------------------------------------------
  function portal(N) {
    const { quader, tafel, schraube, blatt, scheibe, dreh, rohr } = N,
      F = VOR + 0.0135; // the feet's middle: under the spindle, as far from both ends of the slot
    N.teil('portal');
    // two flat cheeks: down into the slots of the side beams, up and back to the beam
    const w = [
      [F + 0.047, Z0 - 0.01],
      [F + 0.047, Z0 + 0.016],
      [F + 0.036, Z0 + 0.03],
      [BT + 0.052, B0 - 0.016],
      [BT + 0.034, B0 + 0.012],
      [BT + 0.034, B1 - 0.004],
      [BT + 0.026, B1 + 0.006],
      [-BT - 0.008, B1 + 0.006],
      [-BT - 0.016, B1 - 0.002],
      [-BT - 0.016, B0 - 0.004],
      [-BT + 0.002, B0 - 0.032],
      [F - 0.047, Z0 + 0.012],
      [F - 0.047, Z0 - 0.01],
    ];
    for (const s of [-1, 1]) {
      N.stoff('lack');
      const a = min(s * WX, s * (WX + 0.01)),
        b = max(s * WX, s * (WX + 0.01));
      tafel('x', w, a, b, C.petrol, 0.0014);
      for (const [y, z] of [
        [-0.012, B0 + 0.018],
        [0.012, B0 + 0.018],
        [-0.012, B1 - 0.018],
        [0.012, B1 - 0.018],
      ])
        schraube('x', s * (WX + 0.01), y, z, 0.0046, 0.0034, s, '#8b9195');
      for (const y of [F - 0.032, F + 0.032])
        schraube('x', s * (WX + 0.01), y, Z0 + 0.011, 0.0034, 0.0024, s, '#8b9195');
    }
    // the beam, its two rails in front, the screw between them, a small ruler below
    N.stoff('metall');
    quader(-WX, WX, -BT, BT, B0, B1, C.alu, { f: 0.0022 });
    N.stoff('matt');
    for (const y of [-0.009, 0.009]) blatt('z', -WX + 0.001, WX - 0.001, y - 0.003, y + 0.003, B1 + 0.0002, '#1d1f21');
    for (const z of [B0 + 0.03, B0 + 0.07])
      blatt('y', -WX + 0.001, WX - 0.001, z - 0.003, z + 0.003, -BT - 0.0002, '#1d1f21', -1);
    N.stoff('metall');
    for (const z of ZS) {
      quader(-WX + 0.004, WX - 0.004, BT, BT + 0.0075, z - 0.0055, z + 0.0055, C.hell, { k: 1, f: 0.0012 });
      for (let i = 0; i < 13; i++)
        scheibe('y', [-0.3 + i * 0.05, BT + 0.0075, z], 0.0024, 0.0002, '#7b8185', '#17191a');
    }
    N.zyl('x', [0, SP, ZM], 0.0055, -0.312, 0.312, C.hell, { f: 0 });
    FKLEIN.wendel(
      N,
      [
        [-0.312, SP, ZM],
        [0.312, SP, ZM],
      ],
      0.0062,
      0.0125,
      '#8d9397',
      0.0058,
      10
    );
    for (const s of [-1, 1])
      quader(s * 0.322 - 0.012, s * 0.322 + 0.012, BT, SP + 0.013, ZM - 0.015, ZM + 0.015, '#84898d', {
        k: 1,
        f: 0.0012,
      });
    N.stoff('lack');
    blatt('y', -0.25, 0.25, B0 + 0.0008, B0 + 0.0108, BT + 0.0003, '#dfe0dc');
    N.stoff('matt');
    for (let i = 0; i <= 48; i++) {
      const h = i % 10 ? (i % 5 ? 0.0028 : 0.0042) : 0.0062;
      blatt(
        'y',
        -0.24 + i * 0.01 - 0.0004,
        -0.24 + i * 0.01 + 0.0004,
        B0 + 0.0014,
        B0 + 0.0014 + h,
        BT + 0.0005,
        '#23272a'
      );
    }
    // the band of light under the beam
    N.stoff('metall');
    quader(-0.31, 0.31, -0.012, 0.014, BU + 0.0016, B0, C.hell);
    N.stoff(N.grob ? 'lack' : 'licht'); // (in the still picture the machine rests: its lamp is off)
    quader(-0.305, 0.305, -0.009, 0.011, BU, BU + 0.0016, '#ffffff', { f: 0 });
    // the x motor outside the left cheek
    motor(N, 'x', LI * (WX + 0.01), LI, SP, ZM);
    N.stoff('matt');
    // the holders on the beam: bendy arms of links with a clip, they carry hose and cables over the machine
    for (const B of [BOGEN, KABEL]) {
      const [x, y, z] = B.p,
        q = [0, B.d[2], -B.d[1]], // up in the ring's plane
        R = B.r + 0.003,
        e = [y - q[1] * (R + 0.003), z - q[2] * (R + 0.003)]; // the arm's end
      N.stoff('metall');
      quader(x - 0.016, x + 0.016, -0.018, 0.018, B1, B1 + 0.008, C.dunkel, { k: 1, f: 0.0012 });
      N.stoff('matt');
      const P = [];
      for (let i = 0; i <= 20; i++) {
        const t = i / 20,
          t2 = t * t * (3 - 2 * t);
        P.push([
          x,
          (e[0] < 0 ? -0.03 : 0.03) * sin(PI * t) * (1 - t) + e[0] * t2,
          B1 + 0.008 + (e[1] - B1 - 0.008) * t,
        ]);
      }
      rohr(P, (t, i) => (i % 2 ? 0.0052 : 0.0066), C.dunkel, { seg: 7 });
      // the clip round the hose
      rohr(
        Array.from({ length: 17 }, (_, i) => {
          const a = -PI / 2 + (i / 16) * 2 * PI;
          return [x + cos(a) * R, y + q[1] * sin(a) * R, z + q[2] * sin(a) * R];
        }),
        0.0032,
        C.schwarz,
        { seg: 6 }
      );
    }
    // the x motor's cable over the cheek to the holder
    N.stoff('matt');
    rohr(
      FNETZ.linie(
        [
          [LI * 0.372, 0.004, ZM + 0.026],
          [LI * 0.372, 0, ZM + 0.05],
          [LI * 0.36, -0.01, B1 + 0.0125],
          [LI * 0.342, -0.013, B1 + 0.0125],
          [LI * 0.32, -0.0145, B1 + 0.0045],
          [LI * 0.12, -0.0145, B1 + 0.004],
          [KABEL.p[0] + LI * 0.014, -0.0145, B1 + 0.005],
        ],
        4
      ),
      0.0036,
      C.dunkel,
      { seg: 6 }
    );
  }
  const ZM = B0 + 0.05, // the screw of x, the rails above and below it
    ZS = [B0 + 0.021, B0 + 0.079],
    SP = BT + 0.0135;
  // a stepping motor, 57 mm square, standing out from a face along ax (s: which way); u, v: the middle of its shaft
  function motor(N, ax, h, s, u, v, l = MZ) {
    const q = 0.0285,
      w = (a, b, r, c, o) => {
        const x0 = min(h + s * a, h + s * b),
          x1 = max(h + s * a, h + s * b);
        if (ax === 'x') N.quader(x0, x1, u - r, u + r, v - r, v + r, c, o);
        else N.quader(u - r, u + r, v - r, v + r, x0, x1, c, o);
      };
    N.stoff('metall');
    w(0, 0.005, q, C.alu2, { k: 1, f: 0.0012 });
    N.stoff('lack');
    w(0.005, l - 0.006, q - 0.0006, C.schwarz, { f: 0.005 });
    N.stoff('metall');
    w(l - 0.006, l, q - 0.0004, C.alu2, { k: 1, f: 0.0018 });
  }
  // ---------------------------------------------------------------- the slide along the beam ----------------------------------------------------------------
  function schlitten(N) {
    const { quader, tafel, schraube } = N;
    N.teil('schlitten').stoff('metall');
    // four carriages on the rails, the nut on the screw
    for (const z of ZS)
      for (const x of [-0.027, 0.027]) {
        quader(x - 0.0165, x + 0.0165, BT + 0.0015, KH - 0.0105, z - 0.0115, z + 0.0115, '#7e858a', { k: 1, f: 0.001 });
        N.stoff('matt');
        for (const e of [-1, 1])
          quader(
            x + e * 0.0182 - 0.0017,
            x + e * 0.0182 + 0.0017,
            BT + 0.002,
            KH - 0.0112,
            z - 0.011,
            z + 0.011,
            C.dunkel
          );
        N.stoff('metall');
      }
    N.dreh(
      'x',
      [0, SP, ZM],
      [
        [0.0062, -0.02],
        [0.0112, -0.02],
        [0.0112, 0.02],
        [0.0062, 0.02],
      ],
      C.alu2,
      { seg: 14 }
    );
    // the plate, and on both sides the guides in which the tall box goes up and down
    N.stoff('lack');
    tafel(
      'y',
      FNETZ.rund(0.108, B1 - B0 + 0.026, 0.006, 3).map(q => [q[0], q[1] + (B0 + B1) / 2 + 0.006]),
      KH - 0.0105,
      KH - 0.0008,
      C.petrol,
      0.0012
    );
    for (const s of [-1, 1]) {
      N.stoff('metall');
      const x0 = min(s * (KB + 0.0006), s * (KB + 0.0085)),
        x1 = max(s * (KB + 0.0006), s * (KB + 0.0085));
      quader(x0, x1, KH - 0.0008, KH + 0.018, B0 + 0.004, B1 + 0.008, C.alu2, { k: 1, f: 0.001 });
      for (const z of [B0 + 0.016, ZM + 0.006, B1 - 0.004])
        schraube('x', s * (KB + 0.0085), KH + 0.0085, z, 0.0032, 0.0024, s, '#6e7579');
    }
  }
  // ---------------------------------------------------------------- box, clamp, changer, motor ----------------------------------------------------------------
  function pinole(N) {
    const { quader, tafel, schraube, blatt, dreh, zyl, rohr } = N;
    N.teil('pinole').stoff('metall');
    quader(-KB, KB, KH, KV, KU + 0.004, KO - 0.004, C.alu, { f: 0.0024 });
    N.stoff('lack');
    quader(-KB, KB, KH, KV, KU, KU + 0.004, C.graphit, { k: 1, f: 0.001 });
    quader(-KB, KB, KH, KV, KO - 0.004, KO, C.graphit, { k: 1, f: 0.001 });
    N.stoff('matt');
    // flat grooves in front and at the sides; in the rear ones the guides run
    for (const x of [-0.03, 0.03]) blatt('y', x - 0.0013, x + 0.0013, KU + 0.005, KO - 0.005, KV + 0.0002, '#6d7377');
    for (const s of [-1, 1]) {
      blatt('x', KH + 0.0065, KH + 0.0105, KU + 0.005, KO - 0.005, s * (KB + 0.0002), '#2a2d30', s);
      blatt('x', KV - 0.02, KV - 0.0175, KU + 0.005, KO - 0.005, s * (KB + 0.0002), '#6d7377', s);
    }
    for (const x of [-0.037, 0.037])
      for (const z of [KU + 0.012, KO - 0.012]) schraube('y', x, KV, z, 0.0026, 0.0014, 1, '#6e7579');
    motor(N, 'z', KO, 1, 0, (KH + KV) / 2);
    // the plate with the clamp for the changer's 43 mm: it reaches out from the box, slit in front, closed by a lever
    N.stoff('metall');
    tafel(
      'y',
      FNETZ.rund(0.084, 0.062, 0.004, 3).map(q => [q[0] + LI * 0.004, q[1] + KL + 0.031]),
      KV,
      KV + 0.0075,
      C.alu2,
      0.001
    );
    const K = [
        [LI * 0.046, KV + 0.0075],
        [LI * 0.046, VOR - 0.02],
        [LI * 0.036, VOR - 0.004],
      ],
      LA = 0.0115, // its two lugs in front, a slit between them
      LV = VOR + 0.043,
      n = 7,
      w0 = Math.acos(LA / 0.0315);
    for (let i = 0; i <= n; i++) K.push([LI * 0.0315 * cos((i / n) * w0), VOR + 0.0315 * sin((i / n) * w0)]);
    K.push(
      [LI * LA, LV],
      [LI * 0.0012, LV],
      [LI * 0.0012, VOR + 0.0216],
      [RE * 0.0012, VOR + 0.0216],
      [RE * 0.0012, LV],
      [RE * LA, LV]
    );
    for (let i = n; i >= 0; i--) K.push([RE * 0.0315 * cos((i / n) * w0), VOR + 0.0315 * sin((i / n) * w0)]);
    K.push([RE * 0.0315, VOR - 0.02], [RE * 0.036, VOR - 0.029], [RE * 0.036, KV + 0.0075]);
    tafel('z', K, KL, KL + KD, C.alu, 0.0009);
    for (const [x, z] of [
      [-0.03, KL + 0.034],
      [0.038, KL + 0.034],
      [-0.03, KL + 0.055],
      [0.038, KL + 0.055],
    ])
      kopf(N, 'y', LI * x, KV + 0.0075, z, 1, 0.0036, 0.003);
    // a screw through both lugs, its head on one side, on the other the lever that closes it
    const ys = VOR + 0.0365,
      zs = KL + 0.011;
    kopf(N, 'x', RE * LA, ys, zs, RE, 0.0048, 0.0045);
    zyl('x', [0, ys, zs], 0.0032, min(LI * LA, LI * 0.0235), max(LI * LA, LI * 0.0235), C.stahl, { f: 0 });
    N.stoff('lack');
    const H = [];
    for (let i = 0; i <= 8; i++) H.push([ys + 0.0082 * cos(PI + (i / 8) * PI), zs + 0.0082 * sin(PI + (i / 8) * PI)]);
    H.push([ys + 0.0098, zs + 0.017], [ys + 0.0135, zs + 0.036]);
    for (let i = 0; i <= 5; i++)
      H.push([ys + 0.0093 + 0.0043 * cos((i / 5) * PI), zs + 0.045 + 0.0043 * sin((i / 5) * PI)]);
    H.push([ys + 0.002, zs + 0.03], [ys - 0.0062, zs + 0.01]);
    tafel('x', H, min(LI * 0.0125, LI * 0.0205), max(LI * 0.0125, LI * 0.0205), C.schwarz, 0.0012);
    // the changer: an aluminium cylinder in two stages, a black ring on top, two air fittings
    N.stoff('metall');
    dreh(
      'z',
      [0, VOR, 0],
      [
        [0.0168, 0],
        [0.0195, 0.0006],
        [0.0215, 0.0036],
        [0.0215, 0.026],
        [0.0206, 0.0272],
        [0.0206, 0.0302],
        [0.0215, 0.0314],
        [0.0215, KL],
      ],
      ['#8f9599', C.hell, C.alu, '#6d7377', '#6d7377', '#6d7377', C.alu],
      { seg: 28 }
    );
    dreh(
      'z',
      [0, VOR, 0],
      [
        [0.0215, W1],
        [0.029, W1],
        [0.031, W1 + 0.002],
        [0.031, W2 - 0.0085],
        [0.0302, W2 - 0.0075],
        [0.0302, W2],
      ],
      [C.alu2, C.hell, C.alu, C.alu2, '#7b8185'],
      { seg: 28 }
    );
    N.stoff('matt');
    dreh(
      'z',
      [0, VOR, 0],
      [
        [0.0302, W2],
        [0.0325, W2 + 0.0004],
        [0.0325, M0 - 0.0008],
        [0.03, M0],
      ],
      C.schwarz,
      { seg: 28 }
    );
    for (const e of [-1, 1]) {
      const y = VOR + e * 0.009,
        z = W1 + 0.016;
      N.stoff('metall');
      zyl('x', [0, y, z], 0.0036, min(LI * 0.029, LI * 0.037), max(LI * 0.029, LI * 0.037), C.messing, { f: 0 });
      N.stoff('matt');
      zyl('x', [0, y, z], 0.0048, min(LI * 0.037, LI * 0.044), max(LI * 0.037, LI * 0.044), C.dunkel, { f: 0 });
      // thin hoses up in the gap between motor and box, over its edge into the sleeve
      const yt = VOR + (e < 0 ? -0.032 : -0.0255),
        xo = LI * (e < 0 ? 0.0375 : 0.0442);
      rohr(
        FNETZ.linie(
          [
            [LI * 0.043, y, z],
            [LI * 0.0485, y - 0.002, z + 0.002],
            [LI * 0.0492, (y + yt) / 2 + 0.003, z + 0.013],
            [LI * 0.0455, yt + 0.004, z + 0.035],
            [LI * 0.0435, yt, z + 0.06],
            [LI * 0.0435, yt, KU + 0.262],
            [xo, KV + 0.0034, KU + 0.3],
            [xo, KV + 0.0034, KO - 0.008],
            [xo, KV - 0.006, KO + 0.009],
            [LI * 0.0445, KV - 0.026, KO + 0.018],
            [LI * 0.0452, KV - 0.0335, KO + 0.032],
          ],
          3
        ),
        0.003,
        e < 0 ? C.blau : '#22262a',
        { seg: 6 }
      );
    }
    N.stoff('metall');
    // (a clip holds them at the box)
    quader(
      min(LI * 0.033, LI * 0.0485),
      max(LI * 0.033, LI * 0.0485),
      KV,
      KV + 0.0072,
      KO - 0.03,
      KO - 0.024,
      C.dunkel
    );
    fraesmotor(N);
    heber(N);
  }
  // the milling motor, 81 mm thick, 250 long, before the box
  function fraesmotor(N) {
    const { dreh, quader, rohr, blatt } = N,
      A = [0, VOR, M0];
    N.stoff('metall');
    dreh(
      'z',
      A,
      [
        [0.03, 0],
        [0.0335, 0.0015],
        [0.0335, 0.013],
        [0.0385, 0.0165],
      ],
      [C.alu2, C.alu, C.alu2],
      { seg: 28 }
    );
    N.stoff('lack');
    dreh(
      'z',
      A,
      [
        [0.0385, 0.0165],
        [0.0405, 0.0185],
        [0.0405, 0.052],
        [0.0398, 0.053],
        [0.0398, 0.056],
        [0.0405, 0.057],
        [0.0405, 0.196],
        [0.0398, 0.197],
        [0.0398, 0.2],
        [0.0405, 0.201],
        [0.0405, 0.236],
        [0.037, 0.2425],
        [0.0265, 0.2435],
        [0.0265, 0.25],
        [0, 0.25],
      ],
      [
        C.graphit,
        C.graphit,
        C.schwarz,
        C.schwarz,
        C.schwarz,
        C.graphit,
        C.schwarz,
        C.schwarz,
        C.schwarz,
        C.dunkel,
        C.dunkel,
        C.dunkel,
        C.dunkel,
        C.dunkel,
      ],
      { seg: 28 }
    );
    // slots for its air: below where it blows out, above where it draws in
    N.stoff('matt');
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * 2 * PI;
      N.mit(FNETZ.reihe(FNETZ.an(0, VOR, M0), FNETZ.um.z(w)), () => {
        blatt('x', -0.0021, 0.0021, 0.024, 0.045, 0.04062, '#0c0d0e');
        blatt('x', -0.0021, 0.0021, 0.207, 0.231, 0.04062, '#0c0d0e');
      });
    }
    // a plate with its numbers, no name
    N.mit(FNETZ.reihe(FNETZ.an(0, VOR, M0), FNETZ.um.z(PI / 2)), () => {
      N.stoff('lack');
      blatt('x', -0.013, 0.013, 0.1, 0.15, 0.0409, '#c9ccca');
      N.stoff('matt');
      for (const [z, l] of [
        [0.141, 0.018],
        [0.133, 0.012],
        [0.125, 0.016],
        [0.112, 0.02],
        [0.107, 0.014],
      ])
        blatt('x', -0.0105, -0.0105 + l, z, z + 0.0016, 0.0411, '#4b5357');
    });
    // its cable: a rubber boot, a bow to the bracket on the box
    N.stoff('matt');
    dreh(
      'z',
      [0, VOR - 0.012, M1],
      [
        [0.0085, 0],
        [0.0072, 0.012],
        [0.0052, 0.024],
      ],
      C.schwarz,
      { seg: 12 }
    );
    rohr(
      FNETZ.linie(
        [
          [0, VOR - 0.012, M1 + 0.02],
          [0, VOR - 0.014, M1 + 0.042],
          [LI * 0.014, VOR - 0.034, M1 + 0.06],
          [LI * 0.031, KV - 0.012, M1 + 0.046],
          [LI * 0.041, KV - 0.029, M1 + 0.014],
          [LI * 0.0425, KV - 0.034, KO + 0.03],
        ],
        4
      ),
      0.0042,
      C.schwarz,
      { seg: 8 }
    );
    // … with its plug
    N.stoff('lack');
    rohr(
      [
        [0, VOR - 0.012, M1 + 0.024],
        [0, VOR - 0.0123, M1 + 0.027],
        [0, VOR - 0.0128, M1 + 0.039],
        [0, VOR - 0.013, M1 + 0.041],
      ],
      (t, k) => (k % 3 ? 0.0082 : 0.0052),
      C.dunkel,
      { seg: 10 }
    );
    // the bracket on the box behind the motor: from here everything goes in one sleeve to the holder on the beam
    N.stoff('metall');
    quader(min(LI * 0.03, LI * 0.058), max(LI * 0.03, LI * 0.058), KV - 0.045, KV - 0.012, KO, KO + 0.004, C.alu2);
  }
  // the small air cylinder that lifts the shoe, beside the clamp
  function heber(N) {
    const { zyl, quader } = N,
      [x, y] = ZYL;
    N.stoff('metall');
    zyl('z', [x, VOR + y, 0], 0.0082, KL + 0.002, KL + 0.158, C.hell, { f: 0.001 });
    N.stoff('lack');
    zyl('z', [x, VOR + y, 0], 0.0092, KL + 0.0015, KL + 0.014, C.dunkel, { f: 0.001 });
    zyl('z', [x, VOR + y, 0], 0.0092, KL + 0.146, KL + 0.158, C.dunkel, { f: 0.001 });
    N.stoff('metall');
    quader(min(LI * 0.046, x), max(LI * 0.046, x), KV, KV + 0.0075, KL + 0.02, KL + 0.04, C.alu2);
  }
  const ZYL = [LI * 0.0585, -0.0365]; // from the spindle's axis
  // ---- what turns in the changer: its end with the cone's seat, two notches ----
  function spindel(N) {
    N.teil('spindel').stoff('metall');
    N.dreh(
      'z',
      [0, 0, 0],
      [
        [0.0165, 0.0012],
        [0.0165, -0.0001],
        [0.0122, -0.0001],
        [0.0104, 0.018],
        [0.0078, 0.047],
        [0, 0.049],
      ],
      ['#8f9599', '#cfd3d5', '#6d7377', '#4a4f53', '#24272a'],
      { seg: 20 }
    );
    N.stoff('matt');
    for (const s of [-1, 1])
      N.blatt('z', s * 0.0142 - 0.0021, s * 0.0142 + 0.0021, -0.0032, 0.0032, -0.0003, '#24272a', -1);
  }
  // ---------------------------------------------------------------- the shoe of the extraction ----------------------------------------------------------------
  // its frame: z = 0 the tips of the bristles, the spindle's axis at y = VOR
  const STUTZEN = { p: [DUESE[0] + RE * 0.014, 0, ABS.borsten + 0.066], d: [RE * 0.2, 0, 0.98], r: 0.0215 };
  function absaug(N) {
    const { ring, dreh, rohr, quader, zyl, scheibe } = N,
      n = 48,
      [x0, x1] = ABS.x,
      r = ABS.y[1],
      z0 = ABS.borsten,
      z1 = z0 + 0.006;
    // its outline, drawn in by e: two half rounds and what lies between; m points at even distances from the far end round
    const um = (e, m) => {
      const q = r - e,
        a = x0 + r,
        c = x1 - r,
        g = c - a,
        L = 2 * g + 2 * PI * q;
      return Array.from({ length: m }, (_, i) => {
        let t = (i / m) * L;
        if (t < g) return [a + t, VOR - q];
        t -= g;
        if (t < PI * q) return [c + q * sin(t / q), VOR - q * cos(t / q)];
        t -= PI * q;
        if (t < g) return [c - t, VOR + q];
        t -= g;
        return [a - q * sin(t / q), VOR + q * cos(t / q)];
      });
    };
    N.teil('absaug').stoff('glas');
    const A0 = um(0, n);
    ring(
      'z',
      A0,
      A0.map(q => atan2(q[1] - VOR, q[0])).map(w => [ABS.loch * cos(w), VOR + ABS.loch * sin(w)]),
      z0,
      z1,
      '#ffffff'
    );
    // the bristles: strands of unequal length in a black strip, a little spread below
    N.stoff('matt');
    const zf = FNETZ.zufall(5);
    ring('z', um(0.001, n), um(0.0068, n), z0 - 0.007, z0, C.schwarz);
    const wand = (e, m, s) => {
      const P = um(e, m),
        // every corner a little further out at its lower end
        U = P.map((q, i) => {
          const a = P[(i + m - 1) % m],
            b = P[(i + 1) % m],
            l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [q[0] + ((s * (b[1] - a[1])) / l) * 0.0018, q[1] - ((s * (b[0] - a[0])) / l) * 0.0018];
        });
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m,
          t = zf() * 0.0014,
          Q = [
            [...U[i], t],
            [...U[j], t],
            [...P[j], z0 - 0.0065],
            [...P[i], z0 - 0.0065],
          ];
        N.vier(...(s > 0 ? Q : Q.reverse()), ['#141617', '#1e2123', '#2a2d30', '#1a1c1e'][(zf() * 4) | 0]);
      }
    };
    wand(0.0015, 150, 1);
    wand(0.0062, 76, -1);
    // the stub beside the tool, leaning away from the motor
    N.stoff('lack');
    const [dx, dy] = DUESE,
      [px, py, pz] = STUTZEN.p;
    dreh(
      'z',
      [dx, VOR + dy, z1],
      [
        [0.0268, 0],
        [0.0268, 0.0024],
        [0.0246, 0.0034],
        [0.0225, 0.0036],
      ],
      C.graphit,
      { seg: 24 }
    );
    const band = k => [px - STUTZEN.d[0] * k, VOR + py, pz - STUTZEN.d[2] * k];
    N.stoff('metall');
    rohr([band(0.016), band(0.008)], 0.0246, C.hell, { seg: 18 });
    kopf(N, 'y', ...band(0.012).map((v, i) => (i === 1 ? v + 0.0242 : v)), 1, 0.0034, 0.004);
    N.stoff('lack');
    rohr(
      [
        [dx, VOR + dy, z1],
        [dx + RE * 0.002, VOR + dy, z1 + 0.018],
        [dx + RE * 0.008, VOR + dy, z1 + 0.04],
        [px, VOR + py, pz],
      ],
      STUTZEN.r,
      C.graphit,
      { seg: 18 }
    );
    // the bar at its back, held on the clear plate by two magnets; two rods that slide through the clamp's plate, the cylinder's rod
    N.stoff('metall');
    const yb = VOR - 0.0355,
      zb = z1 + 0.005;
    quader(
      min(RE * 0.036, ZYL[0] + LI * 0.007),
      max(RE * 0.036, ZYL[0] + LI * 0.007),
      yb - 0.0045,
      yb + 0.0045,
      z1,
      zb,
      C.alu2,
      { k: 1, f: 0.0008 }
    );
    for (const x of STAB) zyl('z', [x, yb, 0], 0.003, zb, zb + 0.156, C.hell, { f: 0 });
    zyl('z', [ZYL[0], VOR + ZYL[1], 0], 0.0026, zb, zb + 0.15, C.hell, { f: 0 });
    for (const x of [-0.012, 0.012]) scheibe('z', [x, yb, zb], 0.0036, 0.0002, '#7b8185', '#cfd3d5');
  }
  const STAB = [LI * 0.034, RE * 0.031];
  // ---- where hose and cables leave the gantry: rings on the bendy holders (in the gantry's frame), and how they run there ----
  const BOGEN = { p: [RE * 0.25, -0.12, B1 + 0.4], d: [0, -0.7071, -0.7071], r: 0.0245 },
    KABEL = { p: [0, -0.1, B1 + 0.42], d: [0, -0.6428, -0.766], r: 0.0105 },
    AB = { p: [LI * 0.045, KV - 0.034, KO + 0.03], d: [LI * 0.1, -0.1, 0.99] }; // the sleeve at the box's top (in the box's frame)
  function bau() {
    const N = FNETZ.neu().fein(1.6);
    rahmen(N);
    portal(N);
    schlitten(N);
    pinole(N);
    spindel(N);
    absaug(N);
    return { netze: N.fertig(), Z0, MITTE: FMASS.MITTE, VOR, RECHEN };
  }
  // where the parts stand when the axis is at x, y, the nose at n, the tips of the bristles at b
  function stelle(w) {
    const y = w.y - VOR;
    return [
      ['fest', [0, 0, 0]],
      ['portal', [0, y, 0]],
      ['schlitten', [w.x, y, 0]],
      ['pinole', [w.x, y, w.n]],
      ['spindel', [w.x, w.y, w.n]],
      ['absaug', [w.x, y, w.b]],
    ];
  }
  // the box the catalogue reserves: the stand, the gantry that reaches over its back, the motor at its side
  const KASTEN = { x: [-0.5, 0.5], y: [-0.6, 0.5] },
    VERSATZ = -(KASTEN.y[0] + KASTEN.y[1]) / 2;
  const RECHEN = { y: MAG.y, z: MAG.z, x: MAG.x };
  return {
    bau,
    stelle,
    werkzeug: FTEILE.werkzeug,
    klemmen: FTEILE.klemmen,
    gestell: FTEILE.gestell,
    beistell: FTEILE.beistell,
    TISCH: FTEILE.TISCH,
    LAENGE: FMASS.LAENGE,
    HALTER: FMASS.HALTER,
    HB,
    Z0,
    MITTE: FMASS.MITTE,
    VERSATZ,
    VOR,
    WEG,
    ECKE,
    MAG,
    RECHEN,
    ABS,
    DUESE,
    HUB: FMASS.HUB,
    LEUCHTE: BU,
    STUTZEN,
    DOSE,
    BOGEN,
    KABEL,
    AB,
    KASTEN,
    LI,
    // (for the tests and the hoses: heights over the nose; the guides, where one part may stand in another)
    HOCH: { kasten: [KU, KO], oben: KO + MZ, motor: [M0, M1], klemme: KL, balken: [B0, B1] },
    TIEFE: { balken: BT, kasten: [KH, KV], breit: KB },
    FUEHRUNG: { schlitz: XM, schienen: ZS, spindel: ZM, stab: STAB.map(x => [x, -0.0355]), zylinder: ZYL },
    FARBE: C,
  };
})();
