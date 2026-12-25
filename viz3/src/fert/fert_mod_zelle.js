// ===================== natur-fertigung 12: what stands round the router in the cell (FZELLE, pure) =====================
// Falko: „… oder noch weiter automatisiert“ – a magazine that lifts the next blank, an arm that puts it in, turns it over and takes it out, a bath of oil, a
// trolley the oiled boards dry on, a laser under a coloured lid; for the line of the future a glue station and a camera. Nobody's shape, no names. Frame of a
// machine: x along the width, +y the front, z up, metres. Surfaces and shapes: fert_netz.js.
//   FZELLE.magazin({ n })   .tauchbad()   .wagen({ n })   .laser({ breit, teile })   .leimstation()   .kamera({ teile })      → nets, part 'fest' (magazine also 'heber')
//   FZELLE.arm({ l })       parts: fest · dreh (about z) · ober (shoulder) · unter (elbow) · hand (keeps level) · hebel (of the quick changer) · greif (the yoke) · vorn, hinten (its legs)
//   FZELLE.kann({ l, b, h })  may the arm serve this blank (mm)? '' · 'lang' (for the magazine) · 'schwer' · 'duenn' (its pads would meet the stop)
//   FZELLE.winkel(p)        the arm's angles for a grip at p = [x, y, z] (its own frame, metres), reaching level towards it: { dreh, ober, unter, hand }
//   FZELLE.pose(a, auf, hebel)   where the parts stand for these angles: { part: [12 numbers] } (rows of a turn, then the shift); auf: how far each leg is open, metres;
//                           hebel: 0 the head is held … 1 it can be taken off
//   FZELLE.tauchwagen()     V42: the bath the arm dips in – the deep half of tauchbad on castors, its lid opens to the side (parts 'fest', 'oel', 'deckel'; BADW)
import { FNETZ } from './fert_netz.js';
export const FZELLE = (() => {
  const { PI, sin, cos, atan2, acos, hypot, min, max } = Math;
  const F = {
    rahmen: '#33383c',
    dunkel: '#23272a',
    alu: '#c3c7c9',
    stahl: '#8f9599',
    edel: '#b9bfc2',
    schwarz: '#1c1e20',
    holz: '#b98f5e',
    birke: '#c39a68',
    weiss: '#dfe2e0',
    rot: '#b3261e',
    gelb: '#d8a816',
    petrol: '#2f5f63',
    messing: '#b08d3e',
    kabel: '#1d1f21',
  };
  const EICHE = FNETZ.lin('#a97f4f'),
    OEL = FNETZ.lin('#98693a');
  // a board of end-grain strips: lying flat (dick upwards) or standing on its long edge (steh: thick along `achse`)
  function brett(N, x, y, z, o = {}) {
    const l = o.l || 0.5,
      b = o.b || 0.3,
      h = o.h || 0.035,
      n = o.n || 10,
      zz = o.zz || FNETZ.zufall(7),
      c0 = o.oel ? OEL : EICHE;
    N.stoff(o.oel ? 'lack' : 'matt');
    for (let i = 0; i < n; i++) {
      const t = 0.82 + 0.32 * zz(),
        a = -l / 2 + (i * l) / n,
        e = a + l / n,
        f = FNETZ.hell(c0, t);
      if (o.steh === 'x') N.quader(x - h / 2, x + h / 2, y + a, y + e, z, z + b, f, { f: 0 });
      else if (o.steh === 'y') N.quader(x + a, x + e, y - h / 2, y + h / 2, z, z + b, f, { f: 0 });
      else N.quader(x + a, x + e, y - b / 2, y + b / 2, z, z + h, f, { f: o.f ?? 0.0008, unten: 0.72 });
    }
  }
  const lenkrolle = (N, x, y, r = 0.04) => {
    N.stoff('metall');
    N.quader(x - 0.022, x + 0.022, y - 0.022, y + 0.022, r * 2 + 0.008, r * 2 + 0.016, F.stahl);
    for (const s of [-1, 1])
      N.quader(x + s * 0.015, x + s * 0.0185, y - 0.012, y + 0.02, r * 0.7, r * 2 + 0.01, F.stahl, { f: 0 });
    N.stoff('matt');
    N.zyl('x', [0, y + 0.006, r], r, x - 0.012, x + 0.012, '#2b2d2f', { seg: 18, f: 0.004 });
  };
  // ---------------------------------------------------------------- the magazine ----------------------------------------------------------------
  // two shafts: blanks at the left of the operator (a stack on a lift, the uppermost always at the same height), finished boards at the right in a comb
  const MAG = { w: 1.3, d: 0.52, h: 1.32, x: [0.31, -0.31], oben: 0.93, stapel: 12, lang: 530 }; // lang: the longest blank between its guides, mm
  // V39 (gg/gg_fs_arm.js): halb – only the shaft of the blanks (x = 0 … 0.62), its guides set to boards of l × b × h metres
  function magazin({ n = 10, fertig = 5, halb = false, l = 0.512, b = 0.312, h = 0.0385 } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, rohr, profil, platte, schraube } = N,
      XS = halb ? [0, 0.62] : [-0.62, 0, 0.62],
      gx = l / 2 + 0.016,
      gy = min(0.13, b / 2 - 0.026);
    N.teil('fest').stoff('metall');
    // (the half with the blanks is low and open above: the arm lifts the uppermost one off)
    const TIEFE = 0.78,
      hoch = x => (halb || x > 0.3 ? TIEFE : MAG.h - 0.04);
    for (const x of XS) for (const y of [-0.22, 0.22]) profil('z', 0.05, hoch(x), x, y, 0.04, 0.04);
    for (const y of [-0.22, 0.22]) {
      for (const z of halb ? [] : [0.09, MAG.h - 0.06]) profil('x', -0.6, -0.02, y, z, 0.04, 0.04);
      for (const z of [0.09, TIEFE - 0.02]) profil('x', 0.02, 0.6, y, z, 0.04, 0.04);
    }
    // (the upper one in the middle stands back a little: the beam of the arm's yoke comes down beside it)
    for (const [x, z] of [
      [-0.62, 0.09],
      [-0.62, MAG.h - 0.06],
      [0, 0.09],
      halb ? [0, TIEFE - 0.02] : [-0.075, MAG.h - 0.06],
      [0.62, 0.09],
      [0.62, TIEFE - 0.02],
    ])
      if (!halb || x >= 0) profil('y', -0.2, 0.2, x, z, 0.04, 0.04);
    if (halb) for (const s of [-1, 1]) quader(MAG.x[0] + s * gx - 0.012, MAG.x[0] + s * gx + 0.012, -0.2, 0.2, 0.1, 0.112, F.alu, { f: 0.001 }); // prettier-ignore
    // corner plates with their screws, feet
    N.stoff('metall');
    for (const x of halb ? XS : [-0.62, 0.62])
      for (const z of [0.135, hoch(x) - 0.065]) {
        const s = z > 0.5 ? -1 : 1,
          aus = x > 0 ? 1 : -1;
        platte(
          'y',
          [
            [x + aus * 0.018, z - 0.06 * s],
            [x - aus * 0.09, z - 0.06 * s],
            [x + aus * 0.018, z + 0.05 * s],
          ],
          0.2405,
          0.2435,
          F.alu
        );
        schraube('y', x, 0.2435, z - 0.04 * s);
        schraube('y', x - aus * 0.055, 0.2435, z - 0.045 * s);
        schraube('y', x, 0.2435, z + 0.012 * s);
      }
    N.stoff('matt');
    for (const x of XS)
      for (const y of [-0.22, 0.22]) {
        zyl('z', [x, y, 0], 0.03, 0, 0.018, F.schwarz, { seg: 16 });
        N.stoff('metall');
        zyl('z', [x, y, 0], 0.007, 0.016, 0.055, F.stahl, { seg: 8 });
        N.stoff('matt');
      }
    // the shaft of the blanks: four round guides with rubber, the spindle at the back, its motor under it
    const X = MAG.x[0];
    N.stoff('metall');
    for (const [x, y] of [
      [X - gx, -gy],
      [X - gx, gy],
      [X + gx, -gy],
      [X + gx, gy],
    ])
      zyl('z', [x, y, 0], 0.008, 0.11, MAG.oben + 0.06, F.edel, { seg: 12 });
    dreh(
      'z',
      [X, -0.2, 0],
      [
        [0.008, 0.2],
        [0.008, 0.88],
      ],
      F.stahl,
      { seg: 10 }
    );
    for (let i = 0; i < 30; i++)
      dreh(
        'z',
        [X, -0.2, 0.21 + i * 0.022],
        [
          [0.0082, 0],
          [0.0096, 0.004],
          [0.0082, 0.008],
        ],
        '#a7adb1',
        { seg: 8 }
      );
    N.stoff('lack');
    quader(X - 0.029, X + 0.029, -0.229, -0.171, 0.115, 0.195, '#26292c');
    N.stoff('metall');
    quader(X - 0.029, X + 0.029, -0.229, -0.171, 0.108, 0.117, F.alu);
    // the eye that watches the uppermost blank: a light barrier with a red point
    for (const s of [-1, 1]) {
      N.stoff('lack');
      quader(X + s * 0.292 - 0.011, X + s * 0.292 + 0.011, 0.148, 0.183, MAG.oben - 0.012, MAG.oben + 0.03, F.gelb, {
        f: 0.002,
      });
      N.stoff('licht');
      quader(
        X + s * 0.292 - 0.002,
        X + s * 0.292 + 0.002,
        0.183,
        0.1842,
        MAG.oben + 0.016,
        MAG.oben + 0.02,
        '#ff3a22',
        { f: 0 }
      );
      N.stoff('matt');
      rohr(
        [
          [X + s * 0.292, 0.15, MAG.oben],
          [X + s * 0.297, 0.1, MAG.oben - 0.05],
          [X + s * 0.3, -0.1, 0.5],
          [X + s * 0.3, -0.19, 0.14],
        ],
        0.0028,
        F.kabel,
        { seg: 6 }
      );
    }
    // the shaft of the finished boards: combs of beech pins, two and two
    const Y = MAG.x[1];
    N.stoff('metall');
    for (const x of halb ? [] : [Y - 0.272, Y + 0.272])
      for (const y of [-0.12, 0.12]) profil('z', 0.11, MAG.h - 0.08, x, y, 0.02, 0.02, '#b9bec1', { nu: 1, nv: 1 });
    N.stoff('matt');
    for (let k = 0; k < (halb ? 0 : 9); k++)
      for (const x of [Y - 0.262, Y + 0.262])
        for (const y of [-0.12, 0.12])
          zyl(
            'x',
            [0, y, 0.22 + k * 0.105],
            0.008,
            min(x, x - Math.sign(x - Y) * 0.05),
            max(x, x - Math.sign(x - Y) * 0.05),
            '#c9a877',
            { seg: 10 }
          );
    const zz = FNETZ.zufall(19);
    for (let k = 0; k < (halb ? 0 : fertig); k++) brett(N, Y, 0, 0.2285 + k * 0.105, { zz, n: 14 });
    // signs
    N.stoff('matt');
    quader(X - 0.09, X + 0.09, 0.2405, 0.2425, TIEFE - 0.035, TIEFE - 0.005, '#efe9da', { f: 0 });
    quader(X - 0.07, X + 0.02, 0.2425, 0.2428, TIEFE - 0.024, TIEFE - 0.016, '#4a463d', { f: 0 });
    if (!halb) {
      quader(Y - 0.09, Y + 0.09, 0.2405, 0.2425, MAG.h - 0.075, MAG.h - 0.045, '#efe9da', { f: 0 });
      quader(Y - 0.07, Y + 0.05, 0.2425, 0.2428, MAG.h - 0.064, MAG.h - 0.056, '#4a463d', { f: 0 });
    }
    // ---- the lift with its stack; the uppermost blank lies with its top at MAG.oben
    N.teil('heber').stoff('lack');
    const je = h + 0.0007,
      zP = -n * je - 0.012,
      px = min(0.25, l / 2 - 0.005),
      py = min(0.145, b / 2 - 0.01);
    quader(X - px, X + px, -py, py, zP - 0.012, zP, '#5b6368', { f: 0.003 });
    N.stoff('metall');
    quader(X - 0.045, X + 0.045, -0.225, -py + 0.005, zP - 0.02, zP + 0.012, F.alu);
    zyl('z', [X, -0.2, 0], 0.017, zP - 0.032, zP + 0.02, F.messing, { seg: 16 });
    const z2 = FNETZ.zufall(31);
    for (let k = 0; k < n; k++)
      brett(N, X + (z2() - 0.5) * 0.008, (z2() - 0.5) * 0.008, zP + k * je, { zz: z2, n: 20, l, b, h });
    return N.fertig();
  }
  // ---------------------------------------------------------------- the arm ----------------------------------------------------------------
  // its plane turns with the first joint, the hand keeps level and carries a yoke that reaches over the board and holds it by the middles of its narrow sides;
  // buegel: from the hand's axis down to the pads, balken: half the beam, auf: how far a leg opens, last: what it lifts with the yoke, kg, eigen: the yoke itself
  const ARM = {
    h0: 0.74,
    s: 0.125,
    a: 0.6,
    b: 0.56,
    hand: 0.125,
    greif: 0.15,
    sockel: 0.19,
    buegel: 0.235,
    balken: 0.32,
    auf: 0.012,
    motor: 0.185, // so high over the pads sits what turns the board: it stays out of the oil and over the walls of the laser
    last: 7,
    eigen: 1.5,
  };
  // l: the length of the board it holds, metres. V42 (Falko: „… sondern einen mit unterschiedlichen Greifern“): one and the same yoke for all it carries – at the router, into the oil, into
  // the laser, into the carton; its legs slide on the beam to the length of the board. Hand and head meet in a quick changer (gg/gg_fertigung_zelle.js: the other heads)
  function arm({ l = 0.5 } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, rohr, platte, schraube, profil } = N,
      huelle = '#d6dadb',
      blau = '#4f8791';
    // ---- a column of welded tube on a plate screwed to the floor, the control box at its back
    N.teil('fest').stoff('lack');
    quader(-0.2, 0.2, -0.2, 0.2, 0, 0.014, F.rahmen, { f: 0.002 });
    for (const x of [-0.165, 0.165]) for (const y of [-0.165, 0.165]) schraube('z', x, y, 0.014, 0.011, 0.009);
    quader(-0.075, 0.075, -0.075, 0.075, 0.014, ARM.h0 - 0.016, F.rahmen, { f: 0.006 });
    for (const [ax, s] of [
      ['x', 1],
      ['x', -1],
      ['y', 1],
      ['y', -1],
    ]) {
      const U = [
        [0.075, 0.014],
        [0.16, 0.014],
        [0.075, 0.12],
      ].map(q => [q[0] * s, q[1]]);
      platte(ax === 'x' ? 'y' : 'x', U, -0.004, 0.004, F.rahmen);
    }
    quader(-0.105, 0.105, -0.105, 0.105, ARM.h0 - 0.016, ARM.h0, F.rahmen, { f: 0.002 });
    N.stoff('matt');
    quader(-0.13, 0.13, -0.19, -0.0755, 0.2, 0.56, '#3d4348', { f: 0.004 });
    for (let i = 0; i < 9; i++)
      quader(-0.1, 0.1, -0.191, -0.1895, 0.26 + i * 0.016, 0.268 + i * 0.016, '#1b1d1f', { f: 0 });
    N.stoff('lack');
    quader(0.1305, 0.134, -0.165, -0.105, 0.47, 0.53, F.gelb, { f: 0.001 });
    zyl('x', [0, -0.135, 0.5], 0.019, 0.134, 0.156, F.rot, { seg: 18, f: 0.004 });
    N.stoff('matt');
    rohr(
      [
        [0.03, -0.16, 0.56],
        [0.03, -0.165, 0.63],
        [0.02, -0.13, 0.7],
        [0.0, -0.09, 0.745],
        [0, -0.06, 0.77],
      ],
      0.01,
      F.kabel,
      { seg: 8 }
    );
    N.stoff('metall');
    dreh(
      'z',
      [0, 0, 0],
      [
        [0.078, ARM.h0],
        [0.078, ARM.h0 + 0.012],
        [0.072, ARM.h0 + 0.014],
        [0.072, ARM.h0 + 0.05],
        [0, ARM.h0 + 0.05],
      ],
      F.alu,
      { seg: 28 }
    );
    // ---- joint housings: a drum with a coloured ring; closed by a lid
    const trommel = (ax, c, r, h0, h1) => {
      N.stoff('lack');
      const m = (h0 + h1) / 2;
      dreh(
        ax,
        c,
        [
          [0, h0],
          [r * 0.82, h0],
          [r, h0 + r * 0.16],
          [r, m - 0.004],
        ],
        huelle,
        { seg: 26 }
      );
      dreh(
        ax,
        c,
        [
          [r * 0.985, m - 0.004],
          [r * 0.985, m + 0.004],
        ],
        blau,
        { seg: 26 }
      );
      dreh(
        ax,
        c,
        [
          [r, m + 0.004],
          [r, h1 - r * 0.16],
          [r * 0.82, h1],
          [0, h1],
        ],
        huelle,
        { seg: 26 }
      );
    };
    // turret: about z, zero at the column's top; the shoulder's drum lies along y
    N.teil('dreh');
    trommel('z', [0, 0, 0], 0.07, 0.002, 0.115);
    trommel('y', [0, 0, ARM.s], 0.066, -0.075, 0.075);
    // upper arm: along +x from the shoulder; it hangs beside the turret at +y
    N.teil('ober');
    trommel('y', [0, 0, 0], 0.064, 0.077, 0.19);
    N.stoff('metall');
    dreh(
      'x',
      [0, 0.133, 0],
      [
        [0.046, 0.05],
        [0.046, ARM.a - 0.05],
      ],
      F.alu,
      { seg: 22 }
    );
    N.stoff('lack');
    for (const x of [0.056, ARM.a - 0.075])
      dreh(
        'x',
        [x, 0.133, 0],
        [
          [0.043, 0],
          [0.047, 0.004],
          [0.047, 0.016],
          [0.043, 0.02],
        ],
        blau,
        { seg: 22 }
      );
    trommel('y', [ARM.a, 0, 0], 0.055, 0.077, 0.18);
    // forearm: back to the middle plane
    N.teil('unter');
    trommel('y', [0, 0, 0], 0.052, -0.045, 0.075);
    N.stoff('metall');
    dreh(
      'x',
      [0, 0.012, 0],
      [
        [0.039, 0.04],
        [0.039, ARM.b - 0.04],
      ],
      F.alu,
      { seg: 20 }
    );
    N.stoff('lack');
    for (const x of [0.046, ARM.b - 0.062])
      dreh(
        'x',
        [x, 0.012, 0],
        [
          [0.036, 0],
          [0.039, 0.004],
          [0.039, 0.014],
          [0.036, 0.018],
        ],
        blau,
        { seg: 20 }
      );
    trommel('y', [ARM.b, 0, 0], 0.042, -0.042, 0.062);
    // the wrist keeps level: two short joints, then the flange along +x
    N.teil('hand');
    trommel('z', [0, 0, 0], 0.04, -0.058, 0.05);
    trommel('x', [0, 0, -0.004], 0.038, 0.03, ARM.hand);
    // the quick changer: a plate with a plug that goes into the plate of the head, round it the ring with the lever
    N.stoff('metall');
    zyl('x', [0, 0, 0], 0.036, ARM.hand, ARM.hand + 0.013, F.alu, { seg: 22 });
    zyl('x', [0, 0, 0], 0.018, ARM.hand + 0.013, ARM.hand + 0.024, F.stahl, { seg: 14, f: 0.002 });
    N.teil('hebel').stoff('lack');
    zyl('x', [0, 0, 0], 0.0385, 0.0025, 0.0105, F.rahmen, { seg: 22 });
    quader(0.003, 0.01, 0.036, 0.096, -0.0065, 0.0065, F.rot, { f: 0.0015, k: true });
    zyl('y', [0.0065, 0, 0], 0.0085, 0.088, 0.122, F.rot, { seg: 12, f: 0.003 });
    N.teil('hand');
    N.stoff('matt');
    rohr(
      [
        [0.02, 0.041, 0.02],
        [0.07, 0.06, 0.03],
        [0.12, 0.052, 0.026],
        [0.15, 0.036, 0.018],
      ],
      0.004,
      F.kabel,
      { seg: 6 }
    );
    // ---- the yoke (V27c): a beam across, two legs that slide on it, at their feet small rubber pads that turn. The board hangs between them by the middles of its
    // two narrow sides, above the stop and the clamps of the router's table (they are 12 mm high) – so it comes in from above and is turned over in the air
    const H = ARM.buegel,
      G = ARM.greif,
      B = ARM.balken,
      hm = ARM.motor,
      zl = min(0.13, l / 2 - 0.012); // half the cylinder: between the legs
    N.teil('greif').stoff('metall');
    zyl('x', [0, 0, 0], 0.036, 0.0135, 0.026, F.alu, { seg: 22 });
    quader(0.02, G - 0.02, -0.024, 0.024, -0.019, 0.019, '#9aa0a4', { f: 0.003 });
    profil('y', -B, B, G, 0, 0.04, 0.04);
    for (const y of [-0.045, 0.045]) schraube('x', G + 0.02, y, 0, 0.0055, 0.004);
    // the cylinder that closes both legs at once, its rods, its hose
    zyl('y', [G, 0, 0.036], 0.0145, -zl, zl, '#aab0b3', { seg: 18, f: 0.002 });
    zyl('y', [G, 0, 0.036], 0.0045, -l / 2 - 0.02, l / 2 + 0.02, F.edel, { seg: 10 });
    N.stoff('matt');
    for (const s of [-1, 1])
      quader(G - 0.0205, G + 0.0205, min(s * B, s * (B + 0.004)), max(s * B, s * (B + 0.004)), -0.0205, 0.0205, F.schwarz, { f: 0.001 }); // prettier-ignore
    rohr([[0.03, 0.036, 0.018], [0.075, 0.05, 0.05], [G - 0.02, 0.07, 0.062], [G, 0.085, 0.05]], 0.003, F.kabel, { seg: 6 }); // prettier-ignore
    for (const [teil, s] of [
      ['vorn', 1],
      ['hinten', -1],
    ]) {
      const y0 = s * (l / 2 + 0.018), // the leg's inner face
        q = (x0, x1, u, v, z0, z1, farbe, o) =>
          quader(x0, x1, min(y0 + s * u, y0 + s * v), max(y0 + s * u, y0 + s * v), z0, z1, farbe, o);
      N.teil(teil).stoff('lack');
      q(G - 0.028, G + 0.028, -0.004, 0.03, -0.028, 0.054, '#3d4348', { f: 0.004 }); // the shoe on the beam
      N.stoff('metall');
      q(G - 0.018, G + 0.018, 0, 0.008, -0.13, -0.02, F.alu, { f: 0.0015 });
      q(G - 0.0095, G + 0.0095, 0, 0.008, -H - 0.0062, -0.128, F.alu, { f: 0.0012 });
      q(G - 0.003, G + 0.003, 0.0078, 0.02, -0.12, -0.026, F.alu, { f: 0.001 });
      // the pad: a hub, then rubber against the wood
      zyl('y', [G, 0, -H], 0.0045, min(y0, y0 - s * 0.008), max(y0, y0 - s * 0.008), F.edel, { seg: 14 });
      N.stoff('matt');
      zyl('y', [G, 0, -H], 0.006, min(y0 - s * 0.007, (s * l) / 2), max(y0 - s * 0.007, (s * l) / 2), '#26282a', {
        seg: 16,
        f: 0.001,
      });
      if (s < 0) continue;
      // the little motor that turns the board, its belt under a cover
      N.stoff('lack');
      q(G - 0.0085, G + 0.0085, 0.008, 0.014, -H - 0.005, -H + hm + 0.015, '#2b2f32', { f: 0.002 });
      zyl('y', [G, 0, -H + hm], 0.0145, y0 + 0.014, y0 + 0.058, '#2b2f32', { seg: 18, f: 0.003 });
    }
    return N.fertig();
  }
  // the grip lies at p, the last link reaches towards p from the arm's own axis, or along `gier` (the direction it points to, seen from above)
  function winkel(p, gier = null) {
    const L = ARM.hand + ARM.greif;
    let wx = p[0],
      wy = p[1];
    const g = gier == null ? atan2(p[1], p[0]) : gier;
    wx -= L * cos(g);
    wy -= L * sin(g);
    const r = max(0.02, hypot(wx, wy)),
      z = p[2] - ARM.h0 - ARM.s,
      d = min(ARM.a + ARM.b - 0.002, max(0.12, hypot(r, z))),
      e = acos(max(-1, min(1, (ARM.a * ARM.a + d * d - ARM.b * ARM.b) / (2 * ARM.a * d)))),
      k = acos(max(-1, min(1, (ARM.a * ARM.a + ARM.b * ARM.b - d * d) / (2 * ARM.a * ARM.b)))),
      hebt = atan2(z, r) + e;
    // angles about the joints' own axis (y), positive lifts
    return { dreh: atan2(wy, wx), ober: hebt, unter: hebt - (PI - k), gier: g, weit: hypot(r, z) };
  }
  // rows of a turn and a shift for every part, in the arm's frame
  function pose(w, auf = 0, hebel = 0) {
    const M = FNETZ,
      um = M.um,
      an = M.an,
      d = M.reihe(an(0, 0, ARM.h0), um.z(w.dreh)),
      s = M.reihe(d, an(0, 0, ARM.s)),
      o = M.reihe(s, um.y(-w.ober)),
      e = M.reihe(s, an(ARM.a * cos(w.ober), 0, ARM.a * sin(w.ober)), um.y(-w.unter)),
      hx = ARM.a * cos(w.ober) + ARM.b * cos(w.unter),
      hz = ARM.a * sin(w.ober) + ARM.b * sin(w.unter),
      h = M.reihe(s, an(hx, 0, hz), um.z(w.gier - w.dreh)),
      g = M.reihe(h, an(ARM.hand, 0, 0));
    return {
      fest: an(0, 0, 0),
      dreh: d,
      ober: o,
      unter: e,
      hand: h,
      hebel: M.reihe(g, um.x(-0.45 + 1.75 * hebel)),
      greif: g,
      vorn: M.reihe(g, an(0, auf, 0)),
      hinten: M.reihe(g, an(0, -auf, 0)),
    };
  }
  // What it may carry: seven kilograms with the yoke, no longer than the magazine's shaft. The pads (12 mm) sit in the middle of the board's thickness: under a thin
  // one there is no room over the stop, unless the board is so wide that stop and clamps leave the middles of its narrow sides free
  function kann({ l, b, h }) {
    if (l > MAG.lang) return 'lang';
    if ((l * b * h * 0.72) / 1e6 + ARM.eigen > ARM.last) return 'schwer';
    return h / 2 < 18 && b < 290 ? 'duenn' : '';
  }
  // ---------------------------------------------------------------- the bath of oil ----------------------------------------------------------------
  // in the film: the tray (its floor at the far and at the near end), how far the lip reaches, the bow, how deep the lid is
  const BAD = { boden: 0.52, blech: [0.873, 0.855], lippe: 0.036, buegel: [-0.572, 0.953], deckel: 0.45, scharnier: [-0.226, 0.894] }; // prettier-ignore
  // a tub of stainless steel, open at the top, a rim folded over
  function wanne(N, x0, x1, y0, y1, z0, z1, d = 0.002) {
    const { quader } = N;
    quader(x0, x1, y0, y1, z0, z0 + d, F.edel, { f: 0 });
    quader(x0, x0 + d, y0, y1, z0, z1, F.edel, { f: 0 });
    quader(x1 - d, x1, y0, y1, z0, z1, F.edel, { f: 0 });
    quader(x0, x1, y0, y0 + d, z0, z1, F.edel, { f: 0 });
    quader(x0, x1, y1 - d, y1, z0, z1, F.edel, { f: 0 });
    quader(x0 - 0.018, x0 + d, y0 - 0.018, y1 + 0.018, z1, z1 + 0.003, F.alu, { f: 0.001 });
    quader(x1 - d, x1 + 0.018, y0 - 0.018, y1 + 0.018, z1, z1 + 0.003, F.alu, { f: 0.001 });
    quader(x0, x1, y0 - 0.018, y0 + d, z1, z1 + 0.003, F.alu, { f: 0.001 });
    quader(x0, x1, y1 - d, y1 + 0.018, z1, z1 + 0.003, F.alu, { f: 0.001 });
  }
  // V42: the one the arm dips in. It holds the board over the bath until that has dripped off, so the shallow end is not needed: the deep half alone, on castors, zero in the middle of the
  // tub. The lid (zero: its hinge, shut it reaches to −x) opens to the side, there it stands in nobody's way
  const BADW = { boden: 0.52, rand: 0.8925, scharnier: [0.33, 0.896], deckel: 0.655, tief: 0.226 };
  function tauchwagen() {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      Z = BADW.boden;
    N.teil('fest');
    for (const x of [-0.3, 0.3])
      for (const y of [-0.24, 0.24]) {
        lenkrolle(N, x, y);
        N.stoff('lack');
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.096, Z + 0.02, F.rahmen);
      }
    for (const z of [0.16, Z - 0.02]) {
      for (const y of [-0.24, 0.24]) quader(-0.28, 0.28, y - 0.014, y + 0.014, z - 0.014, z + 0.014, F.rahmen);
      for (const x of [-0.3, 0.3]) quader(x - 0.014, x + 0.014, -0.22, 0.22, z - 0.014, z + 0.014, F.rahmen);
    }
    N.stoff('metall');
    quader(-0.275, 0.275, -0.23, 0.23, 0.175, 0.182, F.edel, { f: 0 }); // a tray for drips under all of it
    for (const y of [-0.23, 0.23]) quader(-0.275, 0.275, y - 0.0015, y + 0.0015, 0.175, 0.21, F.edel, { f: 0 });
    // a canister of oil, the tin with a lid for the cloths
    N.stoff('lack');
    quader(-0.225, -0.055, -0.11, 0.11, 0.182, 0.42, '#3d5a45', { f: 0.014 });
    zyl('z', [-0.095, 0.06, 0], 0.022, 0.42, 0.446, '#c9ccca', { seg: 14 });
    zyl('z', [0.12, 0, 0], 0.105, 0.182, 0.44, '#8d2f25', { seg: 26, f: 0.003 });
    zyl('z', [0.12, 0, 0], 0.11, 0.44, 0.462, '#7a281f', { seg: 26, f: 0.006 });
    N.stoff('matt');
    quader(-0.2, -0.08, 0.1102, 0.1112, 0.24, 0.36, '#e9e1cc', { f: 0 });
    quader(-0.185, -0.12, 0.1112, 0.1114, 0.32, 0.332, '#4a463d', { f: 0 });
    N.stoff('metall');
    wanne(N, -0.3, 0.3, -0.21, 0.21, Z, Z + 0.37);
    zyl('y', [0.2, 0, Z + 0.03], 0.012, 0.21, 0.25, F.messing, { seg: 14 });
    quader(0.17, 0.23, 0.238, 0.244, Z + 0.036, Z + 0.044, F.rot);
    const [hx, hz] = BADW.scharnier,
      L = BADW.deckel,
      t = BADW.tief;
    for (const y of [-0.13, 0.13]) {
      zyl('y', [hx, 0, hz], 0.006, y - 0.03, y + 0.03, F.stahl, { seg: 10 });
      quader(0.312, hx, y - 0.024, y + 0.024, hz - 0.006, hz - 0.002, F.stahl, { f: 0 });
    }
    N.teil('oel').stoff('lack');
    quader(-0.298, 0.298, -0.208, 0.208, 0, 1, '#84500f', { f: 0 });
    N.teil('deckel').stoff('metall');
    quader(-L, -0.002, -t, t, 0, 0.003, F.edel, { f: 0 });
    for (const y of [-t, t - 0.002]) quader(-L, -0.002, y, y + 0.002, -0.018, 0, F.edel, { f: 0 });
    quader(-L, -L + 0.002, -t, t, -0.018, 0, F.edel, { f: 0 });
    N.stoff('lack');
    quader(-L + 0.06, -L + 0.36, t, t + 0.022, -0.01, -0.004, F.rahmen, { f: 0.002 }); // a grip along the front
    return N.fertig();
  }
  // teile: what moves in the film has a part and a zero of its own – 'oel' (its floor, one metre high: to be stretched to its level), 'korb' (the middle of its lower wires),
  // 'deckel' (its hinge, shut); no boards. The shallow end is a sloping tray there with a lip over the bath and a bow that holds one end of the basket up
  function tauchbad({ teile = false } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr, platte, schraube } = N,
      Z = 0.52, // the tub's floor
      stueck = (name, m, fn) => (teile ? (N.teil(name).mit(m, fn), N.teil('fest')) : fn());
    N.teil('fest').stoff('lack');
    for (const x of [-0.6, 0.6])
      for (const y of [-0.24, 0.24]) {
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.03, Z + 0.02, F.rahmen);
        N.stoff('matt');
        zyl('z', [x, y, 0], 0.026, 0, 0.03, F.schwarz, { seg: 14 });
        N.stoff('lack');
      }
    for (const z of [0.16, Z - 0.02]) {
      for (const y of [-0.24, 0.24]) quader(-0.58, 0.58, y - 0.014, y + 0.014, z - 0.014, z + 0.014, F.rahmen);
      for (const x of [-0.6, 0.6]) quader(x - 0.014, x + 0.014, -0.22, 0.22, z - 0.014, z + 0.014, F.rahmen);
    }
    N.stoff('metall');
    quader(-0.57, 0.57, -0.23, 0.23, 0.175, 0.182, F.edel, { f: 0 }); // a tray for drips under all of it
    for (const y of [-0.23, 0.23]) quader(-0.57, 0.57, y - 0.0015, y + 0.0015, 0.175, 0.21, F.edel, { f: 0 });
    // canisters of oil on the tray, a tin for the wiping cloths with a lid
    N.stoff('lack');
    for (const [x, c] of [
      [-0.42, '#3d5a45'],
      [-0.22, '#3d5a45'],
    ]) {
      quader(x - 0.085, x + 0.085, -0.11, 0.11, 0.182, 0.42, c, { f: 0.014 });
      zyl('z', [x + 0.045, 0.06, 0], 0.022, 0.42, 0.446, '#c9ccca', { seg: 14 });
      N.stoff('matt');
      quader(x - 0.06, x + 0.06, 0.1102, 0.1112, 0.24, 0.36, '#e9e1cc', { f: 0 });
      quader(x - 0.045, x + 0.02, 0.1112, 0.1114, 0.32, 0.332, '#4a463d', { f: 0 });
      N.stoff('lack');
    }
    zyl('z', [0.36, 0, 0], 0.105, 0.182, 0.44, '#8d2f25', { seg: 26, f: 0.003 });
    zyl('z', [0.36, 0, 0], 0.11, 0.44, 0.462, '#7a281f', { seg: 26, f: 0.006 });
    N.stoff('metall');
    wanne(N, 0.0, 0.6, -0.21, 0.21, Z, Z + 0.37); // deep: two boards stand in it on edge
    if (teile) {
      const [za, ze] = BAD.blech;
      platte('y', [[-0.6, za], [-0.03, ze], [-0.03, ze - 0.002], [-0.6, za - 0.002]], -0.21, 0.21, F.edel); // prettier-ignore
      for (const y of [-0.21, 0.208]) quader(-0.6, -0.03, y, y + 0.002, ze - 0.002, Z + 0.372, F.edel, { f: 0 });
      for (const x of [-0.6, -0.032]) quader(x, x + 0.002, -0.21, 0.21, ze - 0.002, Z + 0.372, F.edel, { f: 0 });
      for (const y of [-0.228, 0.208]) quader(-0.618, -0.03, y, y + 0.02, Z + 0.37, Z + 0.373, F.alu, { f: 0 });
      quader(-0.618, -0.598, -0.21, 0.21, Z + 0.37, Z + 0.373, F.alu, { f: 0 });
      // the lip, the bow
      quader(-0.032, BAD.lippe, -0.024, 0.024, ze - 0.002, ze, F.edel, { f: 0 });
      for (const y of [-0.026, 0.024])
        quader(-0.032, BAD.lippe, y, y + 0.002, ze - 0.002, ze + 0.014, F.edel, { f: 0 });
      const [bx, bz] = BAD.buegel;
      rohr([[bx, -0.16, za - 0.01], [bx, -0.16, bz - 0.012], [bx, -0.148, bz], [bx, 0.148, bz], [bx, 0.16, bz - 0.012], [bx, 0.16, za - 0.01]], 0.004, F.edel, { seg: 6 }); // prettier-ignore
    } else wanne(N, -0.6, -0.03, -0.21, 0.21, Z + 0.24, Z + 0.37); // shallow: they drip off here, it runs back
    N.stoff('lack');
    for (const x of [-0.56, -0.07])
      for (const y of [-0.19, 0.19])
        quader(x - 0.012, x + 0.012, y - 0.012, y + 0.012, Z - 0.006, Z + (teile ? 0.334 : 0.24), F.rahmen);
    // the oil, amber and still; a drain with a tap
    if (teile) {
      N.teil('oel').stoff('lack');
      quader(0.002, 0.598, -0.208, 0.208, 0, 1, '#84500f', { f: 0 });
      N.teil('fest');
    } else {
      N.stoff('glas');
      quader(0.003, 0.597, -0.207, 0.207, Z + 0.004, Z + 0.3, '#a8651b', { f: 0 });
    }
    N.stoff('metall');
    zyl('y', [0.3, 0, Z + 0.03], 0.012, 0.21, 0.27, F.messing, { seg: 14 });
    quader(0.294, 0.306, 0.24, 0.252, Z + 0.03, Z + 0.075, F.messing);
    quader(0.27, 0.33, 0.243, 0.249, Z + 0.072, Z + 0.08, F.rot);
    stueck('korb', FNETZ.an(-0.3, 0, -Z - 0.03), () => {
      // the basket: wire frame with a handle, hanging in the oil with two boards
      const draht = (P, r = 0.003) => rohr(P, r, F.edel, { seg: 6 });
      for (const y of [-0.13, -0.045, 0.045, 0.13]) {
        draht([
          [0.04, y, Z + 0.4],
          [0.04, y, Z + 0.03],
          [0.56, y, Z + 0.03],
          [0.56, y, Z + 0.4],
        ]);
      }
      for (const x of [0.04, 0.56])
        draht([
          [x, -0.13, Z + 0.4],
          [x, 0.13, Z + 0.4],
        ]);
      draht(
        [
          [0.04, 0, Z + 0.4],
          [0.05, 0, Z + 0.52],
          [0.12, 0, Z + 0.56],
          [0.48, 0, Z + 0.56],
          [0.55, 0, Z + 0.52],
          [0.56, 0, Z + 0.4],
        ],
        0.005
      );
      N.stoff('matt');
      zyl('x', [0, 0, Z + 0.56], 0.014, 0.2, 0.4, '#2a2c2e', { seg: 14 });
    });
    if (!teile) {
      const zz = FNETZ.zufall(5);
      for (const y of [-0.0875, 0.0875])
        brett(N, 0.3, y, Z + 0.036, { steh: 'y', oel: true, n: 14, zz, l: 0.5, b: 0.3 });
      // one more drips off in the shallow end, leaning on pegs
      for (const y of [-0.06, 0.06])
        brett(N, -0.315, y, Z + 0.246, { steh: 'y', oel: true, n: 14, zz, l: 0.5, b: 0.3 });
      N.stoff('matt');
      for (const x of [-0.5, -0.13])
        for (const y of [-0.12, 0, 0.12]) zyl('z', [x, y, 0], 0.006, Z + 0.24, Z + 0.33, '#c9a877', { seg: 8 });
    }
    // the lid stands open at the back on its hinges
    N.stoff('metall');
    if (teile) {
      N.teil('deckel');
      quader(-0.018, 0.618, 0.002, BAD.deckel, 0, 0.003, F.edel, { f: 0 });
      quader(-0.018, 0.618, BAD.deckel - 0.002, BAD.deckel, -0.022, 0, F.edel, { f: 0 });
      quader(0.18, 0.42, BAD.deckel, BAD.deckel + 0.026, -0.012, -0.007, F.stahl, { f: 0.001 });
      N.teil('fest');
      for (const x of [0.1, 0.5]) zyl('x', [0, -0.226, Z + 0.374], 0.006, x - 0.03, x + 0.03, F.stahl, { seg: 10 });
      return N.fertig();
    }
    platte(
      'x',
      [
        [-0.226, Z + 0.375],
        [-0.223, Z + 0.375],
        [-0.283, Z + 0.72],
        [-0.286, Z + 0.72],
      ],
      -0.02,
      0.618,
      F.edel
    );
    quader(0.2, 0.4, -0.275, -0.262, Z + 0.655, Z + 0.67, F.stahl, { f: 0.002 });
    for (const x of [0.1, 0.5]) zyl('x', [0, -0.226, Z + 0.374], 0.006, x - 0.03, x + 0.03, F.stahl, { seg: 10 });
    schraube('y', 0.12, 0.2115, Z + 0.35);
    schraube('y', 0.48, 0.2115, Z + 0.35);
    return N.fertig();
  }
  // ---------------------------------------------------------------- the trolley ----------------------------------------------------------------
  // five shelves, on each eight boards standing on their long edge between pegs: air comes to both faces
  const WAG = { w: 1.24, d: 0.66, h: 1.86, b: 5, je: 8 };
  function wagen({ n = 26 } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      dz = 0.345;
    N.teil('fest');
    for (const x of [-0.56, 0.56]) for (const y of [-0.27, 0.27]) lenkrolle(N, x, y, 0.05);
    N.stoff('lack');
    for (const x of [-0.6, 0.6])
      for (const y of [-0.3, 0.3]) quader(x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0.11, WAG.h - 0.01, F.petrol);
    for (let k = 0; k <= WAG.b; k++) {
      const z = k === WAG.b ? WAG.h - 0.025 : 0.13 + k * dz;
      for (const y of [-0.3, 0.3]) quader(-0.585, 0.585, y - 0.0125, y + 0.0125, z - 0.0125, z + 0.0125, F.petrol);
      for (const x of [-0.6, 0.6]) quader(x - 0.0125, x + 0.0125, -0.285, 0.285, z - 0.0125, z + 0.0125, F.petrol);
      if (k === WAG.b) continue;
      // two bars of beech the boards stand on, with pegs between them
      N.stoff('matt');
      for (const y of [-0.17, 0.17])
        quader(-0.585, 0.585, y - 0.015, y + 0.015, z + 0.0125, z + 0.032, '#c9a877', { f: 0.001 });
      for (let i = 0; i <= WAG.je; i++)
        for (const y of [-0.17, 0.17])
          zyl('z', [-0.56 + i * 0.14, y, 0], 0.0065, z + 0.03, z + 0.16, '#d3b586', { seg: 8 });
      N.stoff('lack');
    }
    // a grip at one end, a paper with the day
    N.stoff('metall');
    rohr(
      [
        // (v25-sinn: from post to post)
        [0.612, -0.3, 1.02],
        [0.665, -0.29, 1.02],
        [0.672, -0.25, 1.02],
        [0.672, 0.25, 1.02],
        [0.665, 0.29, 1.02],
        [0.612, 0.3, 1.02],
      ],
      0.011,
      F.edel,
      { seg: 10 }
    );
    N.stoff('matt');
    quader(-0.08, 0.13, 0.3126, 0.3134, WAG.h - 0.175, WAG.h - 0.035, '#efe9da', { f: 0 });
    for (let i = 0; i < 4; i++)
      quader(
        -0.06,
        0.02 + (i % 2) * 0.06,
        0.3134,
        0.3137,
        WAG.h - 0.07 - i * 0.024,
        WAG.h - 0.062 - i * 0.024,
        '#4a463d',
        { f: 0 }
      );
    const zz = FNETZ.zufall(77);
    let da = 0;
    for (let k = 0; k < WAG.b; k++)
      for (let i = 0; i < WAG.je && da < n; i++, da++) {
        if ((k * 5 + i * 3) % 11 === 4) continue; // some places are free: one sees how they stand
        brett(N, -0.49 + i * 0.14, 0, 0.13 + k * dz + 0.032, { steh: 'x', oel: true, n: 9, zz });
      }
    return N.fertig();
  }
  // ---------------------------------------------------------------- the laser ----------------------------------------------------------------
  // V39 (gg/gg_fs_laser.js): teile – no boards in it, and what moves stands by itself: 'deckel' (zero: the middle of its hinge at y0 + 0.004, z1; shut it lies towards +y, a flap with a
  // bar for the hands at its front), 'feder' and 'stange' (a gas spring; zero: its pins, on the housing at y0 + 0.36, T + 0.05, on the lid 0.17 before the hinge; both along +y),
  // 'bruecke' (zero: the middle of its x), 'kopf' (zero: x and y of the beam, 31 mm beside the bridge), 'strahl' (zero: the nozzle's tip at T + 0.078; one metre down)
  function laserTeile(N, { x0, x1, y0, y1, z1, T }) {
    const { quader, zyl, dreh, profil } = N,
      ly = y1 - y0 - 0.004,
      hz = -0.15, // the flap reaches a finger over the front wall
      sw = '#2b2f32';
    N.teil('fest').stoff('metall');
    for (const s of [-1, 1]) {
      const x = s > 0 ? x1 : x0;
      zyl('x', [0, y0 + 0.36, T + 0.05], 0.006, min(x, x + s * 0.022), max(x, x + s * 0.022), F.stahl, { seg: 10 });
      zyl('x', [0, y0 + 0.36, T + 0.05], 0.013, min(x, x + s * 0.003), max(x, x + s * 0.003), F.stahl, { seg: 14 });
    }
    N.stoff('lack');
    zyl('y', [x0 + 0.135, 0, T + 0.0575], 0.009, y1 + 0.004, y1 + 0.013, '#2f9e57', { seg: 16, f: 0.002 });
    N.teil('deckel');
    for (const [a, b] of [
      [0, 0.024],
      [ly - 0.024, ly + 0.013],
    ])
      quader(x0, x1, a, b, 0.001, 0.015, sw, { f: 0.002, k: true });
    for (const x of [x0, x1 - 0.024]) {
      quader(x, x + 0.024, 0.024, ly - 0.024, 0.001, 0.015, sw, { f: 0.002, k: true });
      quader(x, x + 0.024, ly + 0.001, ly + 0.013, hz, 0.001, sw, { f: 0.002, k: true });
    }
    quader(x0 + 0.024, x1 - 0.024, ly + 0.001, ly + 0.013, hz, hz + 0.028, sw, { f: 0.002, k: true });
    N.stoff('glas');
    quader(x0 + 0.02, x1 - 0.02, 0.02, ly - 0.02, 0.006, 0.009, '#c8461a', { f: 0 });
    quader(x0 + 0.02, x1 - 0.02, ly + 0.005, ly + 0.008, hz + 0.02, 0.002, '#c8461a', { f: 0 });
    N.stoff('metall');
    zyl('x', [0, ly + 0.05, hz + 0.014], 0.009, -0.17, 0.17, F.edel, { seg: 14 });
    for (const x of [-0.145, 0.145]) zyl('y', [x, 0, hz + 0.014], 0.006, ly + 0.013, ly + 0.048, F.edel, { seg: 10 });
    for (const s of [-1, 1]) {
      const x = s > 0 ? x1 : x0;
      zyl('x', [0, 0.17, 0.008], 0.006, min(x, x + s * 0.022), max(x, x + s * 0.022), F.stahl, { seg: 10 });
    }
    N.teil('feder').stoff('lack');
    zyl('y', [0, 0, 0], 0.0095, 0.008, 0.24, F.schwarz, { seg: 14, f: 0.002 });
    zyl('x', [0, 0, 0], 0.0095, -0.005, 0.005, F.schwarz, { seg: 12 });
    N.teil('stange').stoff('metall');
    zyl('y', [0, 0, 0], 0.0042, 0.006, 0.262, F.edel, { seg: 10 });
    zyl('x', [0, 0, 0], 0.0085, -0.005, 0.005, F.schwarz, { seg: 12 });
    N.teil('bruecke').stoff('metall');
    profil('y', y0 + 0.04, y1 - 0.04, 0, T + 0.192, 0.02, 0.04);
    N.stoff('lack');
    for (const y of [y0 + 0.04, y1 - 0.04]) quader(-0.026, 0.026, y - 0.017, y + 0.017, T + 0.171, T + 0.214, sw, { f: 0.002, k: true }); // prettier-ignore
    N.teil('kopf');
    quader(-0.019, 0.02, -0.028, 0.027, T + 0.1, T + 0.222, '#24282b', { f: 0.005 });
    N.stoff('metall');
    for (let i = 0; i < 6; i++) quader(-0.021, 0.019, -0.024 + i * 0.008, -0.021 + i * 0.008, T + 0.196, T + 0.231, '#8d9397', { f: 0 }); // prettier-ignore
    dreh('z', [0, 0, T], [[0.011, 0.1], [0.011, 0.086], [0.004, 0.078], [0, 0.078]], F.messing, { seg: 14 }); // prettier-ignore
    N.teil('strahl').stoff('licht');
    zyl('z', [0, 0, 0], 0.0008, -1, 0, '#7fa8ff', { seg: 6, f: 0 });
    N.teil('fest');
  }
  // V42, rollen: on castors for the arm's cell, its hose close to its back
  function laser({ breit = false, teile = false, rollen = false } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr, dreh, schraube, profil } = N,
      X = breit ? 0.62 : 0.4,
      Y = breit ? 0.44 : 0.33,
      T = 0.78; // the stand's top
    N.teil('fest').stoff('lack');
    for (const x of [-X + 0.03, X - 0.03])
      for (const y of [-Y + 0.03, Y - 0.03]) {
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, rollen ? 0.096 : 0.025, T - 0.03, F.rahmen);
        N.stoff('matt');
        if (rollen) lenkrolle(N, x, y);
        else zyl('z', [x, y, 0], 0.025, 0, 0.025, F.schwarz, { seg: 14 });
        N.stoff('lack');
      }
    for (const y of [-Y + 0.03, Y - 0.03]) quader(-X + 0.045, X - 0.045, y - 0.014, y + 0.014, 0.2, 0.228, F.rahmen);
    N.stoff('matt');
    quader(-X + 0.02, X - 0.02, -Y + 0.02, Y - 0.02, 0.228, 0.244, F.birke);
    quader(-X, X, -Y, Y, T - 0.03, T, F.birke, { f: 0.003 });
    // the filter box on the shelf, its hose
    N.stoff('lack');
    quader(-X + 0.08, -X + 0.36, -Y + 0.08, Y - 0.1, 0.244, 0.56, '#c9ccca', { f: 0.008 });
    N.stoff('matt');
    for (let i = 0; i < 8; i++)
      quader(-X + 0.11, -X + 0.33, Y - 0.1005, Y - 0.099, 0.29 + i * 0.016, 0.298 + i * 0.016, '#2b2e30', { f: 0 });
    rohr(
      Array.from({ length: 40 }, (_, i) => {
        const t = i / 39,
          a = t * PI;
        return [-X + 0.22 + 0.1 * sin(a * 0.9), -Y - 0.012 - (rollen ? 0.02 : 0.075) * sin(a), 0.52 + t * (T + 0.14 - 0.52)]; // prettier-ignore
      }),
      (t, j) => (j % 2 ? 0.038 : 0.043),
      '#8f9599',
      { seg: 12 }
    );
    // the housing: steel tray, sides, back; the lid of orange pane in a frame
    const x0 = -X + 0.03,
      x1 = X - 0.03,
      y0 = -Y + 0.03,
      y1 = Y - 0.03,
      z1 = T + 0.24;
    N.stoff('lack');
    quader(x0, x1, y0, y1, T + 0.012, T + 0.022, '#3d4348');
    quader(x0, x0 + 0.012, y0, y1, T + 0.012, z1, '#e4e6e3', { f: 0.004 });
    quader(x1 - 0.012, x1, y0, y1, T + 0.012, z1, '#e4e6e3', { f: 0.004 });
    quader(x0, x1, y0, y0 + 0.012, T + 0.012, z1, '#e4e6e3', { f: 0.004 });
    quader(x0, x1, y1 - 0.012, y1, T + 0.012, T + 0.1, '#e4e6e3', { f: 0.004 });
    N.stoff('matt');
    for (const x of [x0 + 0.03, x1 - 0.03])
      for (const y of [y0 + 0.03, y1 - 0.03]) zyl('z', [x, y, 0], 0.014, T, T + 0.013, F.schwarz, { seg: 12 });
    // honeycomb: dark with fine bright strips
    quader(x0 + 0.014, x1 - 0.014, y0 + 0.014, y1 - 0.014, T + 0.022, T + 0.034, '#191b1c', { f: 0 });
    N.stoff('metall');
    for (let i = 1; i < (breit ? 40 : 26); i++) {
      const x = x0 + 0.014 + ((x1 - x0 - 0.028) * i) / (breit ? 40 : 26);
      quader(x - 0.0006, x + 0.0006, y0 + 0.016, y1 - 0.016, T + 0.034, T + 0.0355, '#8d9397', { f: 0 });
    }
    // the boards that are being marked
    const zz = FNETZ.zufall(3),
      orte = breit
        ? [
            [-0.28, -0.17],
            [0.28, -0.17],
            [-0.28, 0.16],
            [0.28, 0.16],
          ]
        : [[0.02, 0]];
    for (const [x, y] of teile ? [] : orte) {
      brett(N, x, y, T + 0.0355, { zz, n: 20, oel: true });
      N.stoff('matt');
      // a branded leaf in the corner
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * PI;
        quader(
          x + 0.16 + 0.02 * cos(a) - 0.0012,
          x + 0.16 + 0.02 * cos(a) + 0.0012,
          y + 0.085 - 0.0012,
          y + 0.085 + 0.032 * sin(a) + 0.0012,
          T + 0.0705,
          T + 0.0709,
          '#2c1a0d',
          { f: 0 }
        );
      }
    }
    // the gantry with its head
    N.stoff('metall');
    for (const y of [y0 + 0.04, y1 - 0.04]) profil('x', x0 + 0.02, x1 - 0.02, y, T + 0.15, 0.02, 0.04);
    if (teile) laserTeile(N, { x0, x1, y0, y1, z1, T });
    else {
      const gx = 0.12;
      profil('y', y0 + 0.04, y1 - 0.04, gx, T + 0.17, 0.02, 0.04);
      N.stoff('lack');
      quader(gx - 0.05, gx - 0.011, 0.03, 0.085, T + 0.1, T + 0.215, '#24282b', { f: 0.005 });
      N.stoff('metall');
      for (let i = 0; i < 6; i++)
        quader(gx - 0.052, gx - 0.012, 0.034 + i * 0.008, 0.037 + i * 0.008, T + 0.19, T + 0.225, '#8d9397', { f: 0 });
      dreh(
        'z',
        [gx - 0.031, 0.058, T],
        [
          [0.011, 0.1],
          [0.011, 0.086],
          [0.004, 0.078],
          [0, 0.078],
        ],
        F.messing,
        { seg: 14 }
      );
      N.stoff('licht');
      zyl('z', [gx - 0.031, 0.058, 0], 0.0008, T + 0.0705, T + 0.078, '#7fa8ff', { seg: 6, f: 0 });
      // the lid, a hand open
      const kl = 0.42,
        ly = y1 - y0,
        L = (u, h) => [y0 + 0.004 + u * cos(kl) - h * sin(kl), z1 + u * sin(kl) + h * cos(kl)];
      N.stoff('glas');
      N.platte(
        'x',
        [L(0.02, 0.002), L(ly - 0.02, 0.002), L(ly - 0.02, 0.005), L(0.02, 0.005)],
        x0 + 0.02,
        x1 - 0.02,
        '#c8461a'
      );
      N.stoff('lack');
      for (const [u0, u1] of [
        [0, 0.024],
        [ly - 0.024, ly],
      ])
        N.platte('x', [L(u0, -0.004), L(u1, -0.004), L(u1, 0.012), L(u0, 0.012)], x0, x1, '#2b2f32');
      for (const x of [x0, x1 - 0.024])
        N.platte(
          'x',
          [L(0.02, -0.004), L(ly - 0.02, -0.004), L(ly - 0.02, 0.012), L(0.02, 0.012)],
          x,
          x + 0.024,
          '#2b2f32'
        );
      N.stoff('metall');
      for (const x of [x0 + 0.03, x1 - 0.03]) {
        const p = L(ly * 0.45, -0.004);
        rohr(
          [
            [x, y0 + 0.19, T + 0.2],
            [x, p[0], p[1]],
          ],
          0.004,
          F.edel,
          { seg: 8 }
        );
      }
    }
    // panel, key switch, warning sign
    N.stoff('lack');
    quader(x0 + 0.03, x0 + 0.16, y1, y1 + 0.004, T + 0.03, T + 0.085, '#15181a', { f: 0.001 });
    N.stoff('licht');
    quader(x0 + 0.036, x0 + 0.11, y1 + 0.004, y1 + 0.0045, T + 0.04, T + 0.075, '#3f7d86', { f: 0 });
    N.stoff('lack');
    zyl('y', [x1 - 0.06, 0, T + 0.056], 0.014, y1, y1 + 0.014, F.rot, { seg: 16, f: 0.003 });
    N.platte(
      'y',
      [
        [x1 - 0.145, T + 0.034],
        [x1 - 0.1, T + 0.034],
        [x1 - 0.1225, T + 0.074],
      ],
      y1,
      y1 + 0.0012,
      F.gelb
    );
    schraube('x', x1, y0 + 0.05, T + 0.05, 0.004, 0.003);
    return N.fertig();
  }
  // ---------------------------------------------------------------- the line of the future ----------------------------------------------------------------
  // strips run over a glue roller onto a table; a press with warm plates closes over them
  // V39, block: { w, l }: the same station for whole panels of that breadth and length (metres), in parts that move – 'fest' · 'walze', 'rolle' (the glue roller and the one below,
  // each about its axle) · 'platte' (the upper warm plate, its zero is its lower face) · 'kolben' (one metre of rod, down from its zero) · 'schieber' (its zero is the face
  // it pushes the block with, on the lower plate). Where that is: FZELLE.LEIM({ w, l, t })
  const LEIM = ({ w, l, t = 0.25 }) => ({
    walze: [0.86, 0.908], // x, height of the axle
    rolle: [0.86, 0.83],
    band: 0.86, // so high the panels run
    presse: -0.58,
    tisch: 0.85, // the lower warm plate
    auf: min(1.43, max(1.3, 0.98 + t)), // the upper one at rest: a hand's breadth over a block t high
    joch: 1.52,
    pfosten: [l / 2 + 0.08, max(w / 2, 0.2) + 0.07],
    pult: [-1.28, 0.47], // the desk with its two buttons
    knoepfe: 0.13,
    ph: 1.046, // … and how high they are
  });
  function leimstation({ block = null } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, rohr, profil, schraube } = N,
      Q = block && LEIM(block),
      teil = t => (block ? N.teil(t) : N);
    N.teil('fest').stoff('lack');
    // base frame and table
    for (const x of [-1.05, -0.2, 0.2, 1.05])
      for (const y of [-0.36, 0.36]) quader(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0.02, 0.8, F.rahmen);
    for (const z of [0.14, 0.78])
      for (const y of [-0.36, 0.36]) quader(-1.08, 1.08, y - 0.025, y + 0.025, z - 0.025, z + 0.025, F.rahmen);
    N.stoff('metall');
    quader(-1.1, 1.1, -0.4, 0.4, 0.805, 0.825, '#aeb3b6', { f: 0.002 });
    const zz = FNETZ.zufall(41);
    if (block) {
      // the way in and the way out of the rollers, their cheeks, the trough above
      const [x, z] = Q.walze,
        h = block.w / 2 + 0.012;
      N.stoff('matt');
      quader(-0.04, x - 0.045, -h, h, 0.825, Q.band - 0.0008, '#2a2d2f', { f: 0.004 });
      quader(x + 0.045, 1.1, -h, h, 0.825, Q.band - 0.0008, '#2a2d2f', { f: 0.004 });
      N.stoff('lack');
      for (const v of [-1, 1]) quader(x - 0.06, x + 0.06, v * (h + 0.03) - 0.014, v * (h + 0.03) + 0.014, 0.825, 1.06, '#5b6368', { f: 0.004 }); // prettier-ignore
      quader(x - 0.07, x + 0.07, -h, h, 1.02, 1.08, '#e4e6e3', { f: 0.006 });
      N.stoff('metall');
      zyl('y', [x + 0.046, 0, z + 0.046], 0.018, -h, h, F.edel, { seg: 16 }); // it takes off what is too much
      N.stoff('matt');
      rohr(
        FNETZ.linie([[x, -0.1, 1.08], [x, -0.16, 1.2], [x, -0.3, 1.25], [x, -0.43, 1.12], [x, -0.44, 0.8], [x, -0.36, 0.66], [x, -0.2, 0.59]], 3), // prettier-ignore
        0.012,
        '#cfd3cf',
        { seg: 8 }
      );
      N.dreh(
        'z',
        [x, -0.17, 0],
        [
          [0, 0],
          [0.145, 0],
          [0.15, 0.01],
          [0.15, 0.54],
          [0.156, 0.545],
          [0.156, 0.575],
          [0, 0.58],
        ],
        ['#2f5f8a', '#2f5f8a', '#2f5f8a', '#2f5f8a', '#1d1f21', '#2c3135'],
        { seg: 24 }
      ); // prettier-ignore // prettier-ignore
      N.teil('walze').stoff('matt');
      zyl('y', [0, 0, 0], 0.03, -h, h, '#d9d3c0', { seg: 22 });
      for (let i = 0; i < 10; i++) N.mit(FNETZ.um.y((i * PI) / 5), () => quader(-0.002, 0.002, -h + 0.002, h - 0.002, 0.028, 0.0305, '#8f8a78', { f: 0 })); // prettier-ignore
      N.teil('rolle').stoff('metall');
      zyl('y', [0, 0, 0], 0.03, -h, h, F.edel, { seg: 22 });
      N.teil('fest');
    } else {
      // at the left of the operator: the strips on a belt, the roller with its tray
      N.stoff('matt');
      quader(0.35, 1.08, -0.19, 0.19, 0.825, 0.84, '#2a2d2f', { f: 0.004 });
      for (let i = 0; i < 9; i++)
        quader(0.52 + i * 0.058, 0.545 + i * 0.058, -0.15, 0.15, 0.84, 0.875, FNETZ.hell(EICHE, 0.82 + 0.3 * zz()), {
          f: 0.0008,
        });
      N.stoff('metall');
      for (const z of [0.9, 0.965]) {
        zyl('y', [0.42, 0, z], 0.03, -0.17, 0.17, z > 0.93 ? '#d9d3c0' : F.edel, { seg: 22 });
        zyl('y', [0.42, 0, z], 0.009, -0.19, 0.19, F.edel, { seg: 10 }); // v25-sinn: its axle, in the cheeks
      }
      N.stoff('lack');
      for (const y of [-0.2, 0.2]) quader(0.36, 0.48, y - 0.014, y + 0.014, 0.825, 1.06, '#5b6368', { f: 0.004 });
      quader(0.35, 0.49, -0.17, 0.17, 1.02, 1.08, '#e4e6e3', { f: 0.006 });
      N.stoff('matt');
      rohr(
        [
          [0.42, -0.1, 1.08],
          [0.42, -0.14, 1.2],
          [0.42, -0.24, 1.26],
          [0.42, -0.33, 1.1],
          [0.42, -0.36, 0.6],
        ],
        0.012,
        '#cfd3cf',
        { seg: 8 }
      );
    }
    // the press: four posts, two warm plates with felt, a board of strips between them, cylinders above
    const xp = block ? Q.presse : -0.58,
      [px, py] = block ? Q.pfosten : [0.34, 0.28],
      [hx, hy] = block ? [block.l / 2 + 0.01, max(block.w / 2, 0.2) + 0.01] : [0.37, 0.3],
      ab = block ? 1.035 : 0; // (the upper plate as a part of its own has its zero at its lower face)
    N.stoff('metall');
    for (const x of block ? [xp - px, xp + px] : [-0.92, -0.24])
      for (const y of [-py, py]) zyl('z', [x, y, 0], 0.022, 0.825, 1.62, F.edel, { seg: 18 });
    N.stoff('lack');
    if (block) quader(xp - px - 0.08, xp + px + 0.08, -py - 0.06, py + 0.06, 1.52, 1.62, F.petrol, { f: 0.006 });
    else quader(-1.0, -0.16, -0.34, 0.34, 1.52, 1.62, F.petrol, { f: 0.006 });
    teil('platte');
    if (block) quader(xp - hx + 0.01, xp + hx - 0.01, -hy, hy, 1.06 - ab, 1.12 - ab, '#5b6368', { f: 0.004 });
    else quader(-0.96, -0.2, -0.31, 0.31, 1.06, 1.12, '#5b6368', { f: 0.004 });
    N.stoff('matt');
    if (block) quader(xp - hx, xp + hx, -hy, hy, 1.035 - ab, 1.06 - ab, '#b5542f', { f: 0.002 });
    else quader(-0.95, -0.21, -0.3, 0.3, 1.035, 1.06, '#b5542f', { f: 0.002 });
    teil('fest');
    if (block) quader(xp - hx, xp + hx, -hy, hy, 0.825, 0.85, '#b5542f', { f: 0.002 });
    else quader(-0.95, -0.21, -0.3, 0.3, 0.825, 0.85, '#b5542f', { f: 0.002 });
    if (block) {
      // two rails the pusher runs on, and what it is
      N.stoff('metall');
      for (const v of [-1, 1]) quader(xp - px - 0.02, xp + px + 0.02, v * (hy + 0.02) - 0.008, v * (hy + 0.02) + 0.008, 0.825, 0.862, F.stahl, { f: 0 }); // prettier-ignore
      N.teil('schieber').stoff('lack');
      quader(0, 0.026, -hy - 0.03, hy + 0.03, 0.02, 0.1, F.gelb, { f: 0.003 });
      for (const v of [-1, 1]) quader(-0.02, 0.05, v * (hy + 0.02) - 0.014, v * (hy + 0.02) + 0.014, 0.013, 0.05, F.dunkel, { f: 0.003 }); // prettier-ignore
      N.stoff('matt');
      quader(-0.003, 0, -hy + 0.02, hy - 0.02, 0.026, 0.094, F.schwarz, { f: 0 });
      N.teil('fest');
    } else brett(N, -0.58, 0, 0.85, { zz, n: 20, l: 0.51, b: 0.31, h: 0.0385 });
    N.stoff('metall');
    for (const x of block ? [xp - 0.22, xp + 0.22] : [-0.78, -0.38]) {
      zyl('z', [x, 0, 0], 0.05, 1.62, 1.78, F.alu, { seg: 22 });
      if (block) continue;
      zyl('z', [x, 0, 0], 0.02, 1.12, 1.52, F.edel, { seg: 16 });
    }
    if (block) {
      N.teil('kolben');
      for (const x of [xp - 0.22, xp + 0.22]) zyl('z', [x, 0, 0], 0.02, -1, 0, F.edel, { seg: 16 });
      N.teil('fest');
      profil('x', xp - px, xp + px, py + 0.072, 1.57, 0.02, 0.04);
    } else profil('x', -0.98, -0.18, 0.352, 1.57, 0.02, 0.04);
    const pult = () => {
      N.stoff('lack');
      quader(-0.12, 0.12, 0.3, 0.38, 1.12, 1.4, '#24282b', { f: 0.006 });
      if (!block) quader(-0.02, 0.02, 0.33, 0.37, 0.825, 1.12, F.rahmen);
      N.stoff('licht');
      quader(-0.1, 0.1, 0.38, 0.381, 1.2, 1.37, '#3f7d86', { f: 0 });
      N.stoff('lack');
      zyl('y', [0, 0, 1.155], 0.018, 0.38, 0.4, F.rot, { seg: 18, f: 0.004 });
    };
    if (block) {
      // the desk on a foot of its own: one button for either hand
      const [x, y] = Q.pult;
      N.mit(FNETZ.an(x, y - 0.38, 0), pult);
      N.stoff('lack');
      quader(x - 0.16, x + 0.16, y - 0.09, y + 0.09, 0, 0.02, F.dunkel, { f: 0.004 });
      quader(x - 0.03, x + 0.03, y - 0.055, y + 0.005, 0.02, 1.12, F.rahmen, { f: 0.003 });
      quader(x - 0.19, x + 0.19, y - 0.04, y + 0.12, 0.99, 1.02, '#24282b', { f: 0.005 });
      for (const v of [-1, 1]) {
        zyl('z', [x + v * Q.knoepfe, y + 0.055, 0], 0.03, 1.02, 1.028, F.gelb, { seg: 18 });
        zyl('z', [x + v * Q.knoepfe, y + 0.055, 0], 0.024, 1.028, Q.ph, '#2f7d46', { seg: 18, f: 0.004 });
      }
    } else pult();
    for (const x of [-1.05, 1.05]) for (const y of [-0.36, 0.36]) schraube('z', x, y, 0.825, 0.008, 0.006);
    return N.fertig();
  }
  // a gate of two light bars and an eye above the belt (V39, gg/gg_fs_laser.js, teile: without belt and board – they run through it there)
  function kamera({ teile = false } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, rohr, profil } = N;
    N.teil('fest').stoff('metall');
    for (const x of [-0.44, 0.44]) for (const y of [-0.26, 0.26]) profil('z', 0.03, 1.5, x, y, 0.04, 0.04);
    for (const z of [0.12, 0.74, 1.48]) {
      for (const y of [-0.26, 0.26]) profil('x', -0.42, 0.42, y, z, 0.04, 0.04);
      for (const x of [-0.44, 0.44]) profil('y', -0.24, 0.24, x, z, 0.04, 0.04);
    }
    N.stoff('matt');
    for (const x of [-0.44, 0.44])
      for (const y of [-0.26, 0.26]) zyl('z', [x, y, 0], 0.028, 0, 0.03, F.schwarz, { seg: 14 });
    if (!teile) {
      quader(-0.42, 0.42, -0.24, 0.24, 0.762, 0.774, '#23272a', { f: 0.002 });
      brett(N, 0, 0, 0.774, { n: 20, oel: true, zz: FNETZ.zufall(9) });
    }
    N.stoff('lack');
    quader(-0.045, 0.045, -0.045, 0.045, 1.36, 1.47, '#24282b', { f: 0.004 });
    // v25-sinn: what holds it all – a beam across over the eye, an angle at each end of the light bars, a plate behind the screen
    for (const x of [-0.405, 0.405])
      for (const y of [-0.246, 0.246]) quader(x - 0.022, x + 0.022, y - 0.01, y + 0.01, 1.086, 1.104, F.rahmen);
    quader(0.38, 0.45, 0.276, 0.288, 1.2, 1.28, F.rahmen);
    N.stoff('metall');
    profil('y', -0.24, 0.24, 0, 1.485, 0.04, 0.04);
    dreh(
      'z',
      [0, 0, 0],
      [
        [0.03, 1.36],
        [0.03, 1.31],
        [0.026, 1.306],
        [0.024, 1.312],
        [0, 1.314],
      ],
      ['#1b1d1f', '#5b6368', '#0c0d10', '#26405a'],
      { seg: 24 }
    );
    for (const x of [-0.36, 0.36]) {
      N.stoff('lack');
      quader(x - 0.03, x + 0.03, -0.24, 0.24, 1.08, 1.11, '#d6dadb', { f: 0.004 });
      N.stoff('licht');
      quader(x - 0.022, x + 0.022, -0.23, 0.23, 1.0785, 1.08, '#fff2d8', { f: 0 });
    }
    N.stoff('lack');
    quader(0.17, 0.4, 0.282, 0.3, 1.16, 1.32, '#15181a', { f: 0.003 });
    N.stoff('licht');
    quader(0.18, 0.39, 0.3, 0.3006, 1.17, 1.31, '#3f7d86', { f: 0 });
    N.stoff('matt');
    rohr(
      [
        [0, 0.02, 1.47],
        [0.05, 0.1, 1.46],
        [0.2, 0.2, 1.42],
        [0.28, 0.27, 1.33],
      ],
      0.004,
      F.kabel,
      { seg: 6 }
    );
    return N.fertig();
  }
  return {
    magazin,
    arm,
    kann,
    tauchbad,
    tauchwagen,
    wagen,
    laser,
    leimstation,
    LEIM,
    kamera,
    winkel,
    pose,
    brett,
    MAG,
    ARM,
    WAG,
    BAD,
    BADW,
  };
})();
// ===================== V42: what stands round the arm =====================
// Where: ORT.arm of fert/fert_halle.js. Drawn once, for the scenes (gg/gg_fertigung_zelle.js) and for the things of the planner (fert/fert_typen.js); all of it in the frame of the scene, the
// arm's column at [0, -0.42], +y to the man. Each of the first draws into a net of FNETZ.
//   FZELLE.saeule(N, staub)  .schirm(N, an)  .lampe(N)   the post with its forks for the heads (staub: a vacuum, a boom for its hose), lamp and screen, what of them is lit or pressed
//   FZELLE.platz(N)  .stifte(N)  .rast(N)                the place to dock, its two bolts, the lever that lets them go (zero: its axle)
//   FZELLE.ablage(N)  .rolle(N, x, y, r)  .riegel(N, b)  the stand for boards, a castor, the bar for the bolts under every device
//   FZELLE.tisch(N, pumpe)  .platte(N, l, b)  .ventil(N, geht)   the table on castors, the plate with suckers for boards of l × b metres, the lever of its valve
//   FZELLE.bad()  .laserwagen()     → { R: the nets of its own, steht, ruht: [[nets, part, x, y, z, az] …] what never moves, all of it at rest }, zero at DOCK when it is docked
//   FZELLE.schleifkopf()            the sander: parts greif · balken (tilts) · teller (turns)      .haengt(name) → the matrix of a head on the post
//   FZELLE.TEILE, .teil(was)        what of it are things of the planner ('dock' with its table | 'halter' the post | 'heber' the lift and the stand), round a middle of their own
//   FZELLE.schlauch(B)              the points its hose goes through from the head (its matrix B) over the boom to the vacuum
Object.assign(
  FZELLE,
  (() => {
    const { min, max, hypot, PI } = Math,
      { an, um, reihe } = FNETZ,
      { ARM, BADW } = FZELLE,
      mix = (a, b, k) => a + (b - a) * k;
    const HEBER = [-0.86, -0.42], // the middle of the boards on the lift
      AB = { x: -0.85, z: 0.64, flach: 0.12, rechen: k => 0.323 + 0.076 * k }, // the stand: flat at the back, pegs at the front
      DOCK = [0, 0.31],
      PU = [0.95, 0.66], // the post
      RAST = [-0.5, 0.66], // the lever that lets the bolts go
      PARK = { tisch: [-2.49, 0.61, 90], laser: [-2.47, -0.19, 180], bad: [-2.71, -1.0, 90] },
      TI = { rollen: 0.72, sauger: 0.875, c: 0.05 }, // the table: top of its rollers, lips of the suckers, so far before its middle lies the board
      BY = 0.12, // so far before the middle of its castors the tub is
      KNOPF = [-0.055, 0.075, 1.32],
      // how the heads hang on the post, one between the legs of the other
      HAKEN = {
        greifer: { x: PU[0], y: PU[1] + 0.07, z: 1.1, r: 0 },
        teller: { x: PU[0], y: PU[1] + 0.07, z: 0.86, r: 0 },
      },
      haengt = k => reihe(an(HAKEN[k].x, HAKEN[k].y, HAKEN[k].z), um.z(((90 - HAKEN[k].r) * PI) / 180));
    // the sander: a fork, in it a spindle with a hood round its disc (it turns: part 'teller', zero in the axle about which the spindle tilts). KOPF: from there to the paper
    const KOPF = 0.14,
      TELLER = 0.075;
    function schleifkopf() {
      const N = FNETZ.neu(),
        G = ARM.greif,
        R = KOPF;
      N.teil('greif').stoff('metall');
      N.zyl('x', [0, 0, 0], 0.036, 0.0135, 0.026, '#c3c7c9', { seg: 22 });
      N.quader(0.02, G - 0.075, -0.024, 0.024, -0.019, 0.019, '#9aa0a4', { f: 0.003 });
      N.quader(G - 0.075, G - 0.063, -0.063, 0.063, -0.024, 0.024, '#c3c7c9', { f: 0.002 });
      for (const s of [-1, 1]) N.quader(G - 0.064, G + 0.022, min(s * 0.051, s * 0.063), max(s * 0.051, s * 0.063), -0.024, 0.024, '#c3c7c9', { f: 0.002 }); // prettier-ignore
      N.stoff('lack');
      N.zyl('y', [G, 0, 0], 0.027, 0.063, 0.108, '#2b2f32', { seg: 18, f: 0.004 });
      N.teil('balken');
      N.zyl('y', [G, 0, 0], 0.014, -0.051, 0.051, '#8f9599', { seg: 14 });
      N.dreh('z', [G, 0, 0], [[0, 0.048], [0.034, 0.048], [0.041, 0.041], [0.041, -0.07], [0.03, -0.078], [0.03, -R + 0.045]], '#d6dadb', { seg: 26 }); // prettier-ignore
      N.dreh('z', [G, 0, 0], [[0.0405, 0.03], [0.0418, 0.03], [0.0418, 0.022], [0.0405, 0.022]], '#4f8791', { seg: 26 }); // prettier-ignore
      N.dreh('z', [G, 0, 0], [[0.03, -R + 0.05], [0.05, -R + 0.046], [0.079, -R + 0.03], [0.081, -R + 0.014], [0.0785, -R + 0.014]], '#3d4348', { seg: 30 }); // prettier-ignore
      // where the dust leaves the hood: a bend upwards beside the spindle
      N.rohr([[G - 0.05, -0.03, -R + 0.036], [G - 0.078, -0.036, -R + 0.05], [G - 0.088, -0.04, -R + 0.08], [G - 0.088, -0.044, -R + 0.105]], 0.019, '#2b2f32', { seg: 12 }); // prettier-ignore
      N.teil('teller');
      N.zyl('z', [0, 0, 0], TELLER, -R, -R + 0.002, '#b98a55', { seg: 36, f: 0 });
      N.zyl('z', [0, 0, 0], TELLER - 0.001, -R + 0.002, -R + 0.013, '#2c3134', { seg: 36, f: 0.002 });
      for (let i = 0; i < 6; i++) N.mit(um.z((i * PI) / 3), () => N.quader(TELLER - 0.003, TELLER + 0.0006, -0.006, 0.006, -R + 0.004, -R + 0.011, '#c9a13a', { f: 0 })); // prettier-ignore
      return N.fertig();
    }
    const DUNKEL = '#33383c',
      BLECH = '#5b6368',
      BIRKE = '#c39a68';
    // the post: a small screen, a green button at the right of who stands before it, a red one at his left; below two forks for the heads. staub: a vacuum beside it, a boom for its hose
    const SAUGER = [1.22, 0.72],
      GALGEN = [1.13, 0.52, 1.78];
    function saeule(N, staub) {
      const [x, y] = PU,
        q = (x0, x1, y0, y1, z0, z1, c, o) => N.quader(x + x0, x + x1, y + y0, y + y1, z0, z1, c, o);
      N.stoff('lack');
      q(-0.14, 0.14, -0.13, 0.13, 0, 0.012, DUNKEL, { f: 0.002 });
      q(-0.03, 0.03, -0.03, 0.03, 0.012, 1.26, DUNKEL, { f: 0.003 });
      q(-0.12, 0.12, -0.05, 0.05, 1.24, 1.51, '#d6dadb', { f: 0.008 });
      q(-0.1, 0.1, 0.05, 0.053, 1.37, 1.49, '#15181a', { f: 0 });
      N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.022, y + 0.05, y + 0.054, '#d8a816', { seg: 18 });
      N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.0155, y + 0.054, y + 0.078, '#b3261e', { seg: 18, f: 0.004 });
      N.zyl('y', [x + KNOPF[0], 0, KNOPF[2]], 0.019, y + 0.05, y + 0.056, '#2b2f32', { seg: 18 });
      // a fork each: the neck of the head lies in it, its plate behind it
      for (const k in HAKEN) {
        const z = HAKEN[k].z;
        q(-0.012, 0.012, 0.028, 0.106, z - 0.062, z - 0.04, BLECH, { f: 0.002 });
        q(-0.045, 0.045, 0.1, 0.106, z - 0.062, z - 0.0195, BLECH, { f: 0.001 });
        for (const s of [-1, 1]) q(min(s * 0.0255, s * 0.045), max(s * 0.0255, s * 0.045), 0.1, 0.106, z - 0.03, z + 0.024, BLECH, { f: 0.001 }); // prettier-ignore
      }
      if (!staub) return;
      const [u, v] = SAUGER,
        s = (x0, x1, y0, y1, z0, z1, c, o) => N.quader(u + x0, u + x1, v + y0, v + y1, z0, z1, c, o);
      s(-0.16, 0.16, -0.19, 0.19, 0.07, 0.36, '#3d4348', { f: 0.012 });
      s(-0.15, 0.15, -0.18, 0.18, 0.36, 0.5, '#c9ccca', { f: 0.02 });
      s(-0.09, 0.09, 0.1795, 0.184, 0.39, 0.46, '#23272a', { f: 0 });
      N.zyl('z', [u, v - 0.08, 0], 0.032, 0.5, 0.52, '#23272a', { seg: 16 });
      N.stoff('matt');
      for (const a of [-0.13, 0.13]) for (const b of [-0.15, 0.15]) N.zyl('x', [0, v + b, 0.045], 0.045, u + a - 0.014, u + a + 0.014, '#23272a', { seg: 16, f: 0.004 }); // prettier-ignore
      N.stoff('metall');
      N.rohr([[x + 0.012, y - 0.04, 0.9], [x + 0.012, y - 0.06, 1.3], [x + 0.03, y - 0.07, 1.62], [x + 0.09, y - 0.1, 1.76], [GALGEN[0], GALGEN[1], 1.8]], 0.009, '#b9bfc2', { seg: 8 }); // prettier-ignore
    }
    // its lamp and its screen, dark or (over them) lit; the button
    function schirm(N, an) {
      const e = an ? 0.0008 : 0,
        [c, b] = an ? ['#39d06a', '#2f7d5a'] : ['#6b5310', '#3a3f42'];
      N.stoff('lack');
      N.zyl('z', [0, 0, 0], 0.022 + e, 1.512, 1.58 + e, c, { seg: 18, f: 0.006 });
      N.quader(-0.09, 0.09, 0.0525, 0.055 + e, 1.38, 1.48, b, { f: 0 });
      for (let i = 0; i < 3; i++) N.quader(-0.075, 0.03 + 0.03 * (i % 2), 0.055, 0.057 + e, 1.455 - i * 0.026, 1.463 - i * 0.026, '#dfe8ea', { f: 0 }); // prettier-ignore
    }
    function lampe(N) {
      N.teil('an');
      schirm(N, true);
      N.teil('knopf');
      N.zyl('y', [KNOPF[0], 0, KNOPF[2]], 0.0145, 0.054, 0.068, '#2f9e57', { seg: 18, f: 0.003 });
    }
    // where a device is docked: a plate with two rails for its castors, two bolts that come up into the bar under it, a post with the lever for both
    const BOLZEN = [0.2, 0.64];
    function platz(N) {
      const [u, v] = RAST;
      N.stoff('metall');
      N.quader(-0.42, 0.42, -0.05, 0.72, 0, 0.005, '#8f9599', { f: 0 });
      N.stoff('lack');
      for (const s of [-1, 1]) {
        N.quader(min(s * 0.352, s * 0.37), max(s * 0.352, s * 0.37), -0.04, 0.6, 0.005, 0.032, '#d8a816', { f: 0.003 });
        N.zyl('z', [s * BOLZEN[0], BOLZEN[1], 0], 0.02, 0.005, 0.1, DUNKEL, { seg: 14, f: 0.002 });
      }
      N.quader(-0.36, 0.36, -0.045, -0.03, 0.005, 0.05, '#d8a816', { f: 0.003 });
      N.quader(u, 0.21, 0.694, 0.708, 0.006, 0.018, BLECH, { f: 0 });
      N.quader(u - 0.05, u + 0.05, v - 0.05, v + 0.05, 0, 0.01, DUNKEL, { f: 0.002 });
      N.quader(u - 0.018, u + 0.018, v - 0.018, v + 0.018, 0.01, 0.84, DUNKEL, { f: 0.003 });
      N.stoff('metall');
      N.zyl('x', [0, v, 0.835], 0.012, u - 0.026, u + 0.026, '#c3c7c9', { seg: 14 });
    }
    // the stand: two rails of beech, flat at the back, at the front pegs between which boards stand on edge; so narrow that a device gets past
    function ablage(N) {
      const { x, z } = AB,
        c = '#2f5f63';
      N.stoff('lack');
      for (const y of [-0.02, 0.6]) {
        for (const s of [-1, 1]) N.quader(x + s * 0.11 - 0.015, x + s * 0.11 + 0.015, y - 0.015, y + 0.015, 0.012, z - 0.034, c); // prettier-ignore
        N.quader(x - 0.14, x + 0.14, y - 0.015, y + 0.015, 0, 0.012, c, { f: 0.002 });
        N.quader(x - 0.095, x + 0.095, y - 0.012, y + 0.012, z - 0.058, z - 0.034, c);
      }
      N.quader(x - 0.012, x + 0.012, -0.005, 0.585, 0.2, 0.224, c);
      N.stoff('metall');
      // (what still drips falls on a sheet)
      N.quader(x - 0.14, x + 0.14, 0.26, 0.61, z - 0.09, z - 0.087, '#b9bfc2', { f: 0 });
      for (const y of [0.26, 0.61]) N.quader(x - 0.14, x + 0.14, y - 0.001, y + 0.001, z - 0.09, z - 0.07, '#b9bfc2', { f: 0 }); // prettier-ignore
      N.stoff('matt');
      for (const s of [-1, 1]) {
        N.quader(x + s * 0.11 - 0.015, x + s * 0.11 + 0.015, -0.035, 0.615, z - 0.034, z, '#c9a877', { f: 0.001 });
        N.quader(x + s * 0.11 - 0.014, x + s * 0.11 + 0.014, -0.03, 0.27, z, z + 0.0015, '#33463f', { f: 0 });
        for (let k = 0; k < 5; k++) N.zyl('z', [x + s * 0.11, 0.285 + 0.076 * k, 0], 0.006, z - 0.002, z + 0.13, '#d8bd8f', { seg: 8 }); // prettier-ignore
      }
    }
    function stifte(N) {
      N.stoff('metall');
      for (const s of [-1, 1]) N.zyl('z', [s * BOLZEN[0], BOLZEN[1], 0], 0.009, 0.03, 0.152, '#dfe3e5', { seg: 10, f: 0.002 }); // prettier-ignore
    }
    function rast(N) {
      N.stoff('lack');
      N.quader(-0.009, 0.009, -0.009, 0.009, 0, 0.13, '#b3261e', { f: 0.002 });
      N.zyl('z', [0, 0, 0], 0.0145, 0.1, 0.205, '#1d1f21', { seg: 14, f: 0.004 });
    }
    // ---- the devices on castors ----
    // each in a frame of its own: x across, +y to him, its zero at DOCK when it is docked. Under its front all have the same bar for the bolts
    function rolle(N, x, y, r = 0.04) {
      N.stoff('metall');
      N.quader(x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0.088, 0.096, '#8f9599');
      for (const s of [-1, 1]) N.quader(x + s * 0.015, x + s * 0.0185, y - 0.012, y + 0.02, r * 0.7, 0.09, '#8f9599', { f: 0 }); // prettier-ignore
      N.stoff('matt');
      N.zyl('x', [0, y + 0.006, r], r, x - 0.012, x + 0.012, '#2b2d2f', { seg: 18, f: 0.004 });
    }
    function riegel(N, b = 0.28) {
      N.stoff('lack');
      N.quader(-b, b, 0.312, 0.348, 0.116, 0.14, '#8f9599', { f: 0.002 });
      for (const s of [-1, 1]) N.zyl('z', [s * BOLZEN[0], BOLZEN[1] - DOCK[1], 0], 0.019, 0.108, 0.148, '#c3c7c9', { seg: 14, f: 0.002 }); // prettier-ignore
    }
    // rollers between two cheeks, a stop at the arm's end; under them a shelf for paper, open to him, runners for the plate with the suckers, a pump
    function tisch(N, pumpe) {
      for (const x of [-0.285, 0.285])
        for (const y of [-0.33, 0.33]) {
          rolle(N, x, y);
          N.stoff('lack').quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.096, 0.66, DUNKEL, { f: 0.002 });
        }
      for (const y of [-0.33, 0.33]) N.quader(-0.267, 0.267, y - 0.014, y + 0.014, 0.2, 0.228, DUNKEL);
      for (const x of [-0.285, 0.285]) N.quader(x - 0.014, x + 0.014, -0.312, 0.312, 0.2, 0.228, DUNKEL);
      for (const s of [-1, 1]) {
        N.quader(min(s * 0.296, s * 0.32), max(s * 0.296, s * 0.32), -0.37, 0.37, 0.65, TI.rollen + 0.01, BLECH, { f: 0.002 }); // prettier-ignore
        N.quader(min(s * 0.252, s * 0.268), max(s * 0.252, s * 0.268), -0.3, 0.3, 0.44, 0.452, BLECH, { f: 0 });
      }
      N.quader(-0.32, 0.32, -0.37, -0.355, 0.66, 0.79, BLECH, { f: 0.002 });
      N.quader(-0.3, 0.3, 0.352, 0.37, 0.635, 0.7, BLECH, { f: 0.003 });
      N.stoff('metall');
      for (let i = 0; i < 9; i++) N.zyl('x', [0, -0.32 + i * 0.08, TI.rollen - 0.02], 0.02, -0.296, 0.296, '#c3c7c9', { seg: 12 }); // prettier-ignore
      N.stoff('matt');
      N.quader(-0.267, 0.267, -0.3, 0.345, 0.61, 0.62, BIRKE, { f: 0 });
      N.quader(-0.27, 0.27, -0.315, 0.315, 0.228, 0.242, BIRKE);
      if (pumpe) {
        N.stoff('lack');
        N.quader(-0.2, 0.04, -0.14, 0.08, 0.242, 0.4, '#2f5f63', { f: 0.01 });
        N.zyl('x', [0, -0.03, 0.33], 0.055, 0.04, 0.15, BLECH, { seg: 18, f: 0.004 });
        N.rohr([[0.1, 0.02, 0.35], [0.16, 0.16, 0.34], [0.24, 0.27, 0.45], [0.252, 0.29, 0.6], [0.252, 0.29, 0.7]], 0.007, '#3f7d86', { seg: 8 }); // prettier-ignore
      }
      riegel(N);
    }
    // the plate that is laid on the rollers for sanding: four suckers on their posts for boards of l × b, a rail with the valve. Zero: under its middle; lips at 0.153
    const PLATTE = { oben: [0, TI.c, TI.sauger - 0.153], unten: [0, 0, 0.452], ventil: [0.2, 0.245, 0.068] };
    function platte(N, l, b) {
      const t = 0.028,
        zS = 0.153,
        [vx, vy] = PLATTE.ventil;
      N.stoff('lack');
      N.quader(-0.25, 0.25, -0.23, 0.275, 0, t, '#aeb3b6', { f: 0.003 });
      const [sx, sy] = [l * 0.24, b * 0.2];
      for (const x of [-sx, sx])
        for (const y of [-sy, sy]) {
          N.stoff('metall');
          N.zyl('z', [x, y, 0], 0.03, t, t + 0.012, '#9aa0a4', { seg: 18 });
          N.zyl('z', [x, y, 0], 0.011, t + 0.012, zS - 0.024, '#c3c7c9', { seg: 12 });
          N.stoff('matt');
          N.dreh(
            'z',
            [x, y, 0],
            [
              [0.014, zS - 0.026],
              [0.02, zS - 0.014],
              [0.032, zS],
              [0, zS],
            ],
            '#b0452c',
            { seg: 20 }
          );
          N.rohr([[x, y, t + 0.03], [x * 0.9, y + 0.03, t + 0.02], [x * 0.5, 0.1, t + 0.008], [0.05, 0.2, t + 0.008], [vx - 0.05, vy, t + 0.02]], 0.0045, '#3f7d86', { seg: 6 }); // prettier-ignore
        }
      N.stoff('lack');
      N.quader(vx - 0.05, vx + 0.045, vy - 0.025, vy + 0.025, t, t + 0.04, '#9aa0a4', { f: 0.003 });
    }
    // (at work its zero is on the block of the valve and it lies along it; nobody works: it points to him)
    function ventil(N, geht) {
      N.stoff('lack');
      const [x, y, z] = geht ? [0, 0, 0] : PLATTE.ventil;
      N.zyl('z', [x, y, 0], 0.012, z, z + 0.016, '#c3c7c9', { seg: 14 });
      if (geht) N.quader(-0.07, 0.008, -0.007, 0.007, 0.012, 0.022, '#b3261e', { f: 0.002 });
      else N.quader(x - 0.007, x + 0.007, y - 0.008, y + 0.07, z + 0.012, z + 0.022, '#b3261e', { f: 0.002 });
    }
    const nur = fn => {
      const N = FNETZ.neu();
      N.teil('fest');
      fn(N);
      return N.fertig();
    };
    function bad() {
      const R = FZELLE.tauchwagen(),
        [hx, hz] = BADW.scharnier,
        steht = [[R, 'fest', 0, BY], [nur(N => riegel(N)), 'fest']]; // prettier-ignore
      return { R, steht, ruht: [...steht, [R, 'deckel', hx, BY, hz]] };
    }
    // (its front looks to the lift, its lid opens to the other side: so arm and man both get at it)
    const LASER = [0.37, -0.296]; // the hinge of its lid
    function laserwagen() {
      const R = FZELLE.laser({ teile: true, rollen: true }),
        [xs, ys] = LASER,
        // the motor that lifts the lid, at the hinge
        motor = nur(N => {
          N.stoff('lack');
          N.zyl('x', [0, ys, 1.02], 0.032, xs + 0.004, xs + 0.03, '#2b2f32', { seg: 18, f: 0.004 });
          N.quader(xs - 0.006, xs + 0.026, ys - 0.03, ys + 0.03, 0.93, 1.01, '#2b2f32', { f: 0.003 });
        }),
        steht = [[nur(N => riegel(N, 0.3)), 'fest'], [motor, 'fest', 0, 0, 0, 270], [R, 'fest', 0, 0, 0, 270]]; // prettier-ignore
      return { R, steht, ruht: [...steht, [R, 'deckel', 0.296, 0, 1.02, 270], [R, 'bruecke', 0, 0.331, 0, 270], [R, 'kopf', 0.2, 0.3, 0, 270]] }; // prettier-ignore
    }
    // from the hood up beside the spindle, over the table to the boom, or down to it when the head hangs on the post
    const ort = (M, x, y, z) => [M[0] * x + M[1] * y + M[2] * z + M[9], M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]]; // prettier-ignore
    function schlauch(B) {
      const a = ort(B, ARM.greif - 0.088, -0.044, 0.1 - KOPF),
        b = ort(B, ARM.greif - 0.085, -0.075, 0.03),
        [gx, gy, gz] = GALGEN,
        nah = max(0, min(1, 1 - (hypot(b[0] - gx, b[1] - gy) - 0.35) / 0.5));
      return [
        a,
        b,
        [mix(b[0], gx, 0.3 + 0.55 * nah), mix(b[1], gy, 0.3 + 0.3 * nah), mix(b[2], gz, mix(0.62, 0.3, nah))],
        [mix(b[0], gx, mix(0.72, 1.02, nah)), mix(b[1], gy, 0.75), mix(b[2], gz, mix(0.98, 0.72, nah))],
        [gx, gy, gz],
        [gx + 0.07, gy + 0.01, gz - 0.16],
        [SAUGER[0] + 0.02, SAUGER[1] - 0.12, 1.0],
        [SAUGER[0], SAUGER[1] - 0.08, 0.52],
      ];
    }
    // Three things of the planner stand there beside the arm: the place to dock with its table, the post, the lift with the stand. [middle in the scene, breadth, depth, height], and their
    // nets round this middle: [[nets, part, x, y, z, az] …]
    const TEILE = { dock: [-0.055, 0.315, 0.94, 0.82, 1.06], halter: [1.01, 0.73, 0.78, 0.44, 1.84], heber: [-0.865, -0.03, 0.67, 1.32, 1.02] }; // prettier-ignore
    function teil(was) {
      const [mx, my] = TEILE[was];
      let L;
      if (was === 'dock')
        L = [
          [nur(N => (platz(N), stifte(N), N.mit(reihe(an(...RAST, 0.835), um.x((8 * PI) / 180)), () => rast(N)))), 'fest'], // prettier-ignore
          [nur(N => tisch(N, true)), 'fest', ...DOCK],
          [nur(N => (platte(N, 0.4, 0.25), ventil(N, false))), 'fest', DOCK[0], DOCK[1] + PLATTE.oben[1], PLATTE.oben[2]], // prettier-ignore
        ];
      else if (was === 'halter') {
        const M = haengt('teller'),
          K = schleifkopf(),
          // (what hangs there: its nets under the matrix of the fork)
          kopf = Object.fromEntries(
            Object.entries(K).map(([k, g]) => {
              const Q = k.startsWith('teller:') ? reihe(M, an(ARM.greif, 0, 0)) : M,
                pos = [],
                nor = [];
              for (let i = 0; i < g.pos.length; i += 3) {
                const p = ort(Q, g.pos[i], -g.pos[i + 2], g.pos[i + 1]),
                  n = ort([...Q.slice(0, 9), 0, 0, 0], g.nor[i], -g.nor[i + 2], g.nor[i + 1]);
                pos.push(p[0], p[2], -p[1]);
                nor.push(n[0], n[2], -n[1]);
              }
              return [k, Object.assign({}, g, { pos, nor })];
            })
          );
        L = [
          [nur(N => (saeule(N, true), N.mit(an(...PU, 0), () => schirm(N, false)), N.stoff('lack').rohr(rund(schlauch(M), 30), 0.018, '#4b5257', { seg: 8 }))), 'fest'], // prettier-ignore
          [(N => (lampe(N), N.fertig()))(FNETZ.neu()), 'knopf', ...PU],
          ...['greif', 'balken', 'teller'].map(t => [kopf, t]),
        ];
      } else {
        const R = FZELLE.magazin({ n: 6, halb: true }),
          x = HEBER[0] - FZELLE.MAG.x[0];
        L = [[R, 'fest', x, HEBER[1]], [R, 'heber', x, HEBER[1], FZELLE.MAG.oben], [nur(ablage), 'fest']]; // prettier-ignore
      }
      return L.map(([N, t, x = 0, y = 0, z = 0, az = 0]) => [N, t, x - mx, y - my, z, az]);
    }
    // a smooth line through a few points, n of them
    function rund(P, n) {
      return Array.from({ length: n + 1 }, (_, k) => {
        const s = (k / n) * (P.length - 1),
          i = min(P.length - 2, s | 0),
          t = s - i,
          [a, b, c, d] = [P[max(0, i - 1)], P[i], P[i + 1], P[min(P.length - 1, i + 2)]];
        return b.map((v, j) => v + 0.5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))); // prettier-ignore
      });
    }
    return { HEBER, AB, DOCK, PU, RAST, PARK, TI, BY, KNOPF, HAKEN, KOPF, TELLER, PLATTE, LASER, haengt, schleifkopf, saeule, schirm, lampe, platz, ablage, stifte, rast, rolle, riegel, tisch, platte, ventil, bad, laserwagen, schlauch, TEILE, teil }; // prettier-ignore
  })()
);
if (typeof window !== 'undefined') window.FZELLE = FZELLE;
