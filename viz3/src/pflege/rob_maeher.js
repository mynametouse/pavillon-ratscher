// ===================== v25-roboter 4: the robot mower and its station (ROBMAEHER, pure) =====================
// Falko, 23.12.2026: „… mit wenig menschlichem Aufwand … Rasenmähen“. A mower one likes to look at from a metre away: a light hood with its seam and the dirt it
// throws at itself, a dark body under it, wheels with cleats and clippings between them, a camera behind dark glass, a stop button one hits with the foot, a
// thin green light while it charges. It stands nose first at its tower; over it, if one likes, a small roof of larch with stonecrop.
//   ROBMAEHER.bau(K, o)     o.produkt 'draht' | 'frei', o.haus 'gruen' | 'ohne'  →  { top, b, t, dreh }
//   dreh.maeher             { p: [0, y] its axle on the plate, w: 180 where its nose looks there }        dreh.radL, radR  { um, r } the wheels it rolls on
// What moves: 'maeher' (the body), 'radL', 'radR' (pflege/rob_leben.js).
import { ROBFORM } from './rob_form.js';
export const ROBMAEHER = (() => {
  const { sin, cos, PI, pow, abs, sign } = Math;
  const hoch = (v, e) => sign(v) * pow(abs(v), e);
  // where it stands while it charges: the middle of its axle, its nose towards the tower
  const ACHSE = 0.2,
    RAD = 0.107, // m, over the cleats
    SPUR = 0.171; // the middle of a wheel beside its own middle
  const HAUBE = {
    c: [0, 0.135],
    a: 0.182,
    b: 0.295,
    n: 2.8,
    z0: 0.112,
    top: [
      [-0.3, 0.2],
      [-0.2, 0.232],
      [-0.05, 0.249],
      [0.08, 0.24],
      [0.2, 0.204],
      [0.3, 0.158],
    ],
    taille: [
      [-0.3, 0.72],
      [-0.14, 0.73],
      [0.0, 0.93],
      [0.1, 1],
      [0.3, 0.98],
    ],
    p: 3.3,
    q: 2.7,
  };
  // a point of its outline at the height z, d outside of it (w: 0 to its right, 90 its nose)
  const rand = (w, z, d = 0) => {
    const c = cos((w * PI) / 180),
      s = sin((w * PI) / 180),
      y = HAUBE.b * hoch(s, 2 / HAUBE.n);
    return [
      (HAUBE.a + d) * hoch(c, 2 / HAUBE.n) * ROBFORM.kurve(HAUBE.taille, y),
      HAUBE.c[1] + (HAUBE.b + d) * hoch(s, 2 / HAUBE.n),
      z,
    ];
  };
  const bogen = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n));

  function rad(R, s) {
    // one driven wheel, its axle in the middle of the frame
    const b = 0.054,
      x0 = -b / 2;
    R.F.dreh(
      'gummi',
      [x0, 0, 0],
      [
        [0.02, 0.004],
        [0.07, 0.004],
        [0.074, 0],
        [0.09, 0.001],
        [0.098, 0.007],
        [0.1, 0.015],
        [0.1, b - 0.015],
        [0.098, b - 0.007],
        [0.09, b - 0.001],
        [0.074, b],
        [0.07, b - 0.006],
        [0.02, b - 0.006],
      ],
      { ax: 'x', seg: 30 }
    );
    R.stollen({ c: [0, 0, 0], r: 0.099, b: b * 0.94, n: 15, h: RAD - 0.099, w: 0.012, schraeg: 0.19 });
    R.scheibe({ c: [s * (b / 2 - 0.007), 0, 0], r: 0.071, ax: 'x', s, feld: 'nabe', woelb: 0.006, seg: 26 });
    // grass pressed in between the cleats
    R.schnipsel({
      k: s + 3,
      n: 44,
      l: 0.02,
      orte: bogen(0, 2 * PI, 23, a => [
        ((a * 7919) % 0.044) - 0.022,
        0.101 * cos(a),
        0.101 * sin(a),
        0.2 * s,
        cos(a),
        sin(a),
        0.012,
      ]),
    });
  }

  function koerper(R) {
    const { F } = R;
    // the dark body: a tub with soft edges, its flat bottom with the turning plate and three small blades
    const W = { c: [0, 0.14], a: 0.166, b: 0.287, n: 3, taille: HAUBE.taille };
    R.kuppel({ ...W, z0: 0.05, top: [[-0.3, 0.165], [0.3, 0.14]], p: 7, q: 5, feld: 'gehaeuse', mantel: [3, 0.13], ringe: 9, innen: 0 }); // prettier-ignore
    R.boden({ c: W.c, a: 0.125, b: 0.27, n: 3, z0: 0.0505, f: 'schwarz' });
    F.dreh('grau', [0, 0.2, 0.034], [[0, 0], [0.088, 0], [0.092, 0.004], [0.06, 0.012], [0.03, 0.017], [0, 0.017]]); // prettier-ignore
    for (const a of [20, 140, 260]) {
      const c = cos((a * PI) / 180),
        q = sin((a * PI) / 180);
      R.zug('edelstahl', [[c * 0.075, 0.2 + q * 0.075, 0.033], [c * 0.118, 0.2 + q * 0.118, 0.033]], ROBFORM.eckig(0.017, 0.001)); // prettier-ignore
      F.zyl('messing', [c * 0.08, 0.2 + q * 0.08, 0.027], 0.004, 0.006);
    }
    // the hood on it
    R.kuppel({ ...HAUBE, feld: 'haube', ringe: 15, seg: 52, innen: 0.01 });
    // a bumper of rubber along its lower edge, from hip to hip round the nose
    R.zug(
      'gummi',
      bogen(8, 172, 30, w => rand(w, 0.098, 0.003)),
      ROBFORM.eckig(0.014, 0.026, 0.005),
      { biege: 0 }
    );
    // dark glass across the nose, behind it the eyes: a camera, two for sound
    R.zug(
      'schwarz',
      bogen(38, 142, 24, w => rand(w, 0.133, -0.0035)),
      ROBFORM.eckig(0.01, 0.03, 0.004),
      { biege: 0 }
    );
    const nase = rand(90, 0.134, 0.0015);
    F.dreh('grau', nase, [[0.012, 0], [0.012, 0.003], [0.0085, 0.0035], [0.0075, 0.001], [0, 0.0025]], { ax: 'y', seg: 18 }); // prettier-ignore
    F.dreh('dunkelblau', plusY(nase, 0.0005), [[0.0075, 0], [0.005, 0.0022], [0, 0.003]], { ax: 'y', seg: 14 }); // prettier-ignore
    for (const s of [-1, 1]) {
      const p = rand(90 - s * 24, 0.134, 0.0015);
      R.scheibe({ c: p, r: 0.0085, ax: [s * 0.34, 1, 0], f: 'stahl', woelb: 0.0025, seg: 14 });
      // the two strips it takes its power with
      const q = rand(90 - s * 7.5, 0.1, 0.0115);
      R.tafelF('messing', q[0], q[1], q[2], 0.017, 0.014);
    }
    // wings over the wheels
    for (const s of [-1, 1])
      R.zug(
        'dunkel',
        bogen(12, 158, 14, w => [
          s * SPUR,
          (RAD + 0.0135) * cos((w * PI) / 180),
          RAD + (RAD + 0.0135) * sin((w * PI) / 180),
        ]),
        ROBFORM.eckig(0.0055, 0.064, 0.0015),
        { biege: 0, auf: [1, 0, 0] }
      );
    // small wheels in front in their forks, they swing round by themselves
    for (const s of [-1, 1]) {
      const x = s * 0.108,
        y = 0.335;
      F.dreh('gummi', [x - 0.017, y - 0.018, 0.043], [[0.012, 0], [0.034, 0], [0.041, 0.006], [0.043, 0.012], [0.043, 0.022], [0.041, 0.028], [0.034, 0.034], [0.012, 0.034]], { ax: 'x', seg: 22 }); // prettier-ignore
      for (const q of [-1, 1]) F.dreh('grau', [x + q * 0.013 - 0.004, y - 0.018, 0.043], [[0, 0], [0.026, 0], [0.026, 0.008], [0, 0.008]], { ax: 'x', seg: 16 }); // prettier-ignore
      for (const q of [-1, 1]) R.zug('dunkel', [[x + q * 0.0215, y - 0.018, 0.043], [x + q * 0.021, y, 0.078], [x + q * 0.012, y, 0.094]], ROBFORM.eckig(0.016, 0.005, 0.001), { auf: [q, 0, 0.2], biege: 0.012 }); // prettier-ignore
      F.zyl('stahl', [x, y, 0.086], 0.011, 0.03);
      R.schnipsel({ k: 11 + s, n: 9, l: 0.014, orte: [[x, y - 0.018, 0.088, 0, 0, 1, 0.012], [x, y - 0.06, 0.05, 0, -1, 0.2, 0.012]] }); // prettier-ignore
    }
    // on top: the stop button with a thin light round it, the display behind it
    const z = y => {
      const P = ROBFORM.kuppelPunkt(HAUBE, 0, 0);
      return P ? ROBFORM.kurve(HAUBE.top, y - HAUBE.c[1]) : 0;
    };
    const ys = 0.115;
    F.dreh('dunkel', [0, ys, z(ys) - 0.012], [[0, 0.013], [0.05, 0.013], [0.053, 0.0115], [0.054, 0.004]], { seg: 32 }); // prettier-ignore
    R.licht('vs_gruen', {
      art: 'ring',
      f: 'leuchtgruen',
      c: [0, ys, z(ys) + 0.0012],
      R: 0.0455,
      r: 0.0021,
      ax: 'z',
      seg: 36,
    });
    F.dreh('rot', [0, ys, z(ys)], [[0.036, 0], [0.036, 0.011], [0.0345, 0.0145], [0.031, 0.016], [0, 0.0165]], { seg: 30 }); // prettier-ignore
    R.scheibe({ c: [0, ys, z(ys) + 0.0166], r: 0.031, feld: 'stop', woelb: 0.0012, seg: 26 });
    const yd = 0.02,
      n = [0, -0.06, 1];
    R.zug('dunkel', [[0, yd - 0.027, z(yd - 0.027) - 0.002], [0, yd + 0.027, z(yd + 0.027) - 0.002]], ROBFORM.eckig(0.112, 0.009, 0.003), { biege: 0 }); // prettier-ignore
    R.tafel({ c: [0, yd, z(yd) + 0.0031], w: 0.078, h: 0.037, n, auf: [0, 1, 0], feld: 'anzeige' });
    for (const [i, x] of [-0.047, 0.047].entries()) F.zyl(i ? 'gruen' : 'grau', [x, yd, z(yd) + 0.001], 0.005, 0.004);
    // behind: a loop to carry it by, the plate with what it can do, the sign
    R.zug('dunkel', [[-0.066, -0.11, 0.176], [-0.066, -0.178, 0.186], [0.066, -0.178, 0.186], [0.066, -0.11, 0.176]], ROBFORM.rund(0.0095, 10), { biege: 0.03 }); // prettier-ignore
    const h = rand(270, 0.128, 0.0012);
    R.tafel({ c: [-0.028, h[1], 0.128], w: 0.066, h: 0.025, n: [0, -1, 0], feld: 'typ' });
    R.tafel({ c: [0.034, h[1], 0.128], w: 0.026, h: 0.026, n: [0, -1, 0], feld: 'warn' });
    // clippings: thrown up along the lower edge, some on the hood, more behind
    R.schnipsel({ k: 5, n: 70, l: 0.021, orte: bogen(0, 360, 40, w => [...rand(w, 0.1 + 0.016 * sin(w * 0.31), 0.006), cos((w * PI) / 180), sin((w * PI) / 180), 0.25, 0.014]) }); // prettier-ignore
    R.schnipsel({ k: 8, n: 26, l: 0.019, orte: bogen(0, 25, 25, i => obenAuf(i)) });
  }
  const plusY = (p, d) => [p[0], p[1] + d, p[2]];
  // a place on the hood, more of them towards its rim
  function obenAuf(i) {
    const w = i * 2.4,
      s = 0.45 + 0.42 * ((i * 0.618) % 1),
      P = ROBFORM.kuppelPunkt(HAUBE, s, w),
      A = ROBFORM.kuppelPunkt(HAUBE, s + 0.01, w),
      C = ROBFORM.kuppelPunkt(HAUBE, s, w + 0.02),
      a = [A[0] - P[0], A[1] - P[1], A[2] - P[2]],
      c = [C[0] - P[0], C[1] - P[1], C[2] - P[2]],
      n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]],
      g = n[2] < 0 ? -1 : 1;
    return [...P, n[0] * g, n[1] * g, n[2] * g, 0.012];
  }

  function station(K, R, o) {
    const { F } = R;
    K.phase(1);
    K.teil('Ladestation');
    // the plate: ribs, the ruts of the wheels, a lip in front, pegs into the lawn
    F.kasten('dunkel', -0.235, 0.235, -0.36, 0.3, 0.001, 0.0165, 0.007);
    R.tafel({ c: [0, -0.03, 0.017], w: 0.452, h: 0.644, n: [0, 0, 1], auf: [0, 1, 0], feld: 'platte' });
    R.zug('dunkel', [[-0.235, 0.3, 0.001], [0.235, 0.3, 0.001]], [[0, 0], [0, 0.0145], [-0.055, 0.002], [-0.055, 0]], { biege: 0 }); // prettier-ignore
    // two low rails lead it in
    for (const s of [-1, 1])
      R.zug('grau', [[s * 0.118, 0.27, 0.019], [s * 0.125, 0.12, 0.022], [s * 0.125, -0.2, 0.022]], ROBFORM.eckig(0.012, 0.014, 0.004), { biege: 0.2 }); // prettier-ignore
    for (const s of [-1, 1])
      for (const y of [-0.31, -0.02, 0.265]) {
        F.dreh('gruen', [s * 0.219, y, 0.0165], [[0.0125, 0], [0.0125, 0.003], [0.009, 0.0055], [0, 0.006]], { seg: 14 }); // prettier-ignore
        R.zug('schwarz', [[s * 0.219 - 0.007, y, 0.0226], [s * 0.219 + 0.007, y, 0.0226]], ROBFORM.eckig(0.0028, 0.0012), { biege: 0 }); // prettier-ignore
      }
    // the tower: dark, soft edges, a light shield with the lamp, the arm with two springs of brass
    R.kuppel({ c: [0, -0.318], a: 0.108, b: 0.055, n: 4, z0: 0.016, top: [[-0.06, 0.262], [0.06, 0.292]], p: 9, q: 6, feld: 'gehaeuse', mantel: [2, 0.28], ringe: 11, seg: 36, innen: 0 }); // prettier-ignore
    R.zug('weiss', [[0, -0.2645, 0.187], [0, -0.262, 0.262]], ROBFORM.eckig(0.128, 0.007, 0.003), { biege: 0, auf: [0, 1, 0] }); // prettier-ignore
    R.licht('vs_gruen', { art: 'rohr', f: 'leuchtgruen', p: [[-0.032, -0.2575, 0.243], [0.032, -0.2575, 0.243]], r: 0.0022, biege: 0, seg: 6, zu: true }); // prettier-ignore
    F.kasten('grau', -0.062, 0.062, -0.272, -0.246, 0.072, 0.13, 0.006);
    for (const s of [-1, 1])
      R.zug('messing', [[s * 0.039, -0.249, 0.117], [s * 0.039, -0.236, 0.112], [s * 0.039, -0.2335, 0.098], [s * 0.039, -0.247, 0.085]], ROBFORM.eckig(0.012, 0.0012), { biege: 0.006, auf: [1, 0, 0] }); // prettier-ignore
    R.tafel({ c: [0.1085, -0.318, 0.11], w: 0.066, h: 0.025, n: [1, 0, 0], feld: 'typ' });
    // its cable goes down into the ground behind it, in a piece of black tube
    F.rohr('schwarz', [[0.05, -0.372, 0.045], [0.052, -0.4, 0.045], [0.07, -0.43, 0.012], [0.09, -0.442, -0.05]], 0.0042, { biege: 0.02 }); // prettier-ignore
    F.zyl('schwarz', [0.05, -0.378, 0.045], 0.008, 0.014, { ax: 'y' });
    F.rohr(
      'pe',
      [
        [0.078, -0.437, 0.018],
        [0.09, -0.442, -0.05],
      ],
      0.011,
      { biege: 0 }
    );
    // grass that lies about it
    R.schnipsel({ k: 21, n: 46, l: 0.026, orte: [[-0.17, 0.16, 0.018, 0, 0, 1, 0.09], [0.17, 0.12, 0.018, 0, 0, 1, 0.09], [0, 0.2, 0.018, 0, 0, 1, 0.12], [0.05, -0.12, 0.018, 0, 0, 1, 0.15]] }); // prettier-ignore
    if (o.produkt === 'draht') {
      // the wire that goes round the lawn comes out of the plate on both sides and dives into the turf
      for (const s of [-1, 1]) {
        F.rohr('gruen', [[s * 0.225, -0.335, 0.012], [s * 0.262, -0.345, 0.012], [s * 0.31, -0.35, 0.004], [s * 0.36, -0.352, -0.012]], 0.0017, { biege: 0.02 }); // prettier-ignore
        R.zug('gruen', [[s * 0.29, -0.348, -0.01], [s * 0.29, -0.348, 0.011], [s * 0.29, -0.336, 0.011]], ROBFORM.eckig(0.006, 0.003), { biege: 0.004 }); // prettier-ignore
      }
    } else {
      // no wire: the small mast that listens to the satellites
      K.teil('Empfänger');
      const x = o.haus === 'ohne' ? 0.33 : 0.455;
      F.rohr(
        'edelstahl',
        [
          [x, -0.38, -0.05],
          [x, -0.38, 1.02],
        ],
        0.011,
        { biege: 0, seg: 12 }
      );
      F.zyl('schwarz', [x, -0.38, 0.6], 0.0145, 0.035);
      F.dreh('weiss', [x, -0.38, 1.01], [[0, 0], [0.02, 0], [0.052, 0.014], [0.056, 0.022], [0.054, 0.034], [0.04, 0.045], [0.016, 0.051], [0, 0.052]], { seg: 24 }); // prettier-ignore
      R.licht('vs_gruen', {
        art: 'ring',
        f: 'leuchtgruen',
        c: [x, -0.38, 1.026],
        R: 0.0552,
        r: 0.0013,
        ax: 'z',
        seg: 24,
      });
      F.rohr('schwarz', [[x, -0.366, 0.612], [x - 0.004, -0.362, 0.4], [x - 0.002, -0.364, 0.06], [x - 0.05, -0.38, 0.012], [0.11, -0.392, 0.012], [0.085, -0.36, 0.05]], 0.003, { biege: 0.03, seg: 5 }); // prettier-ignore
    }
  }

  // the small house over it: four posts, a deck that falls to the back, a rim of boards, stonecrop on it
  const HAUS = { x: 0.375, y0: -0.47, y1: 0.4, vorn: 0.43, hint: 0.375 };
  function haus(K, R) {
    const { F } = R,
      q = HAUS,
      zu = y => q.hint + ((q.vorn - q.hint) * (y - q.y0)) / (q.y1 - q.y0), // the underside of the deck
      brett = (a, b, br, di, auf) =>
        R.zug('holz', [a, b], ROBFORM.eckig(br, di, 0.0025), { biege: 0, auf, lang: 1.2, ab: 2 * ROBFORM.wurf(...a) });
    K.phase(3);
    K.teil('Pfosten');
    for (const s of [-1, 1])
      for (const y of [q.y0 + 0.045, q.y1 - 0.075]) {
        const x = s * (q.x - 0.055);
        brett([x, y, 0.014], [x, y, zu(y) - 0.045], 0.044, 0.044, [0, 1, 0]);
        // shoes of steel hold them off the wet grass
        F.kasten('zink', x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0.002, 0.007, 0.002);
        for (const e of [-1, 1]) F.kasten('zink', x + e * 0.0245 - 0.0015, x + e * 0.0245 + 0.0015, y - 0.018, y + 0.018, 0.004, 0.06, 0.001); // prettier-ignore
        for (const e of [-1, 1]) F.dreh('stahl', [x + e * 0.0262 - (e < 0 ? 0.004 : 0), y, 0.043], [[0, 0], [0.006, 0], [0.006, 0.004], [0, 0.004]], { ax: 'x', seg: 6 }); // prettier-ignore
      }
    K.teil('Rahmen');
    for (const s of [-1, 1]) {
      const x = s * (q.x - 0.055);
      brett([x, q.y0 + 0.012, zu(q.y0 + 0.012) - 0.0225], [x, q.y1 - 0.012, zu(q.y1 - 0.012) - 0.0225], 0.044, 0.044);
    }
    // boards behind and halfway along the sides keep the rain off
    K.teil('Wetterseite');
    for (let i = 0; i < 3; i++) brett([-q.x + 0.03, q.y0 + 0.011, 0.085 + i * 0.1], [q.x - 0.03, q.y0 + 0.011, 0.085 + i * 0.1], 0.018, 0.088); // prettier-ignore
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) brett([s * (q.x - 0.022), q.y0 + 0.022, 0.085 + i * 0.1], [s * (q.x - 0.022), q.y0 + 0.3, 0.085 + i * 0.1], 0.018, 0.088); // prettier-ignore
    K.teil('Dach');
    const n = 8,
      bt = (q.y1 - q.y0) / n;
    for (let i = 0; i < n; i++) {
      const y = q.y0 + bt * (i + 0.5);
      brett([-q.x, y, zu(y) + 0.009], [q.x, y, zu(y) + 0.009], bt - 0.003, 0.018, [0, -(q.vorn - q.hint) / (q.y1 - q.y0), 1]); // prettier-ignore
    }
    // the rim: a tray for the stonecrop
    const hr = 0.075;
    for (const s of [-1, 1]) brett([s * (q.x + 0.009), q.y0 - 0.018, zu(q.y0) + hr / 2 - 0.006], [s * (q.x + 0.009), q.y1 + 0.018, zu(q.y1) + hr / 2 - 0.006], 0.018, hr); // prettier-ignore
    brett([-q.x, q.y1 + 0.009, zu(q.y1) + hr / 2 - 0.006], [q.x, q.y1 + 0.009, zu(q.y1) + hr / 2 - 0.006], 0.018, hr);
    brett([-q.x, q.y0 - 0.009, zu(q.y0) + hr / 2 - 0.006], [q.x, q.y0 - 0.009, zu(q.y0) + hr / 2 - 0.006], 0.018, hr);
    // what is too much runs out behind, down a chain
    F.rohr('kupfer', [[0.3, q.y0 + 0.02, zu(q.y0) + 0.026], [0.3, q.y0 - 0.055, zu(q.y0) + 0.02]], 0.0085, { biege: 0 }); // prettier-ignore
    for (let i = 0; i < 13; i++) F.ring('kupfer', [0.3, q.y0 - 0.052, zu(q.y0) + 0.004 - i * 0.0265], 0.0115, 0.0016, { ax: i % 2 ? 'x' : 'y', seg: 8 }); // prettier-ignore
    K.teil('Dachbegrünung');
    R.sedum({ x0: -q.x + 0.001, x1: q.x - 0.001, y0: q.y0 + 0.001, y1: q.y1 - 0.001, z: [[q.y0, zu(q.y0) + 0.036], [q.y1, zu(q.y1) + 0.036]], k: 3, hoch: 0.026, dicht: 520 }); // prettier-ignore
  }

  function bau(K, o) {
    const R = ROBFORM.kit(K),
      gr = o.haus !== 'ohne';
    R.tafelF = (f, x, y, z, w, h) => R.F.kasten(f, x - w / 2, x + w / 2, y - 0.0015, y + 0.0015, z - h / 2, z + h / 2, 0.001); // prettier-ignore
    station(K, R, o);
    K.phase(2);
    K.teil('Mäher');
    const M = ROBFORM.kit(K, 'maeher');
    M.tafelF = (f, x, y, z, w, h) => M.F.kasten(f, x - w / 2, x + w / 2, y - 0.0015, y + 0.0015, z - h / 2, z + h / 2, 0.001); // prettier-ignore
    M.stelle = { x: 0, y: ACHSE, z: 0.017, w: 180 };
    koerper(M);
    const dreh = { maeher: { p: [0, ACHSE], z: 0.017, w: 180 } };
    for (const [name, s] of [
      ['radL', -1],
      ['radR', 1],
    ]) {
      const Q = ROBFORM.kit(K, name);
      Q.stelle = { x: -s * SPUR, y: ACHSE, z: 0.017 + RAD, w: 180 };
      rad(Q, s);
      dreh[name] = { um: [-s * SPUR, ACHSE, 0.017 + RAD], r: RAD, spur: s * SPUR };
    }
    if (gr) haus(K, R);
    const b = gr ? 0.8 : 0.48;
    K.col(-b / 2, b / 2, gr ? -0.48 : -0.38, gr ? 0.4 : 0.36, 0, gr ? 0.5 : 0.28);
    return { top: gr ? 0.52 : 0.31, b: gr ? 0.86 : 0.6, t: gr ? 0.96 : 0.8, dreh };
  }
  return { bau, HAUBE, ACHSE, RAD, SPUR, HAUS };
})();
if (typeof window !== 'undefined') window.ROBMAEHER = ROBMAEHER;
