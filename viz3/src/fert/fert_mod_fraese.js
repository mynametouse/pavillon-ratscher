// ===================== natur-fertigung 2: the table router with its tool changer (FFRAESE, pure) =====================
// Falko, 23.12.2026: „… diese eine Fräse, die ich mal rausgesucht habe, die bei Einlegen von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch
// das Planfräsen übernimmt“. A gantry router on a cupboard, under a clear hood: work space 800 × 800 × 118 mm, 2.2 kW spindle, five tools in a rack at the
// back. No maker's shape, no name. Its frame: x along the width, +y the front, z up; the sacrificial board's top is Z0, the middle of the table MITTE.
//   FFRAESE.bau(o)          { netze: { 'part:surface': net }, … }  parts: fest · portal (moves in y) · schlitten (x) · pinole (z) · klappe (the hood's front)
//   FFRAESE.werkzeug(id)    a tool in its holder: the tip at z = 0, the spindle's nose at z = L
//   FFRAESE.klemmen(l, b)   stops and pushers round a blank of l × b mm: parts spann (fixed), spannX, spannY (pushed by 14 mm)
//   FFRAESE.ACHSE           how a place of the tool's tip becomes places of the parts
import { FNETZ } from './fert_netz.js';
export const FFRAESE = (() => {
  const { min, max, PI, sin, cos } = Math;
  const HB = 0.72, // the cupboard's top
    Z0 = 0.863, // top of the sacrificial board: z = 0 of the program
    MITTE = [0, 0.05],
    VERSATZ = 0.055, // the middle of its box lies so far behind the frame's zero: the catalogue wants it at 0
    VOR = 0.128, // the spindle's axis stands so far in front of the gantry's middle
    LEUCHTE = 1.073, // the band of light under the gantry's beam
    RECHEN = { y: -0.405, z: 0.945, x: [-0.26, -0.13, 0, 0.13, 0.26] }; // the tool rack: the holders' collars hang at z
  const FARBE = {
    rahmen: '#33383c',
    platte: '#2f5f63',
    alu: '#c3c7c9',
    stahl: '#8f9599',
    schwarz: '#1c1e20',
    holz: '#b98f5e',
    mdf: '#a98660',
    messing: '#b08d3e',
    rot: '#b3261e',
    gelb: '#d8a816',
  };
  const S = FARBE;
  // ---------------------------------------------------------------- the machine ----------------------------------------------------------------
  function bau() {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, rohr, platte, profil, schraube } = N;
    // ---- the cupboard it stands on: steel frame, two shelves of birch, drawers, the box with the electrics ----
    N.teil('fest').stoff('lack');
    for (const x of [-0.59, 0.59])
      for (const y of [-0.6, 0.5]) {
        quader(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0.035, HB - 0.036, S.rahmen);
        N.stoff('matt');
        zyl('z', [x, y, 0], 0.032, 0, 0.03, S.schwarz, { seg: 14 });
        N.stoff('metall');
        zyl('z', [x, y, 0], 0.009, 0.02, 0.05, S.stahl, { seg: 8 });
        N.stoff('lack');
      }
    for (const z of [0.13, HB - 0.066]) {
      for (const y of [-0.6, 0.5]) quader(-0.56, 0.56, y - 0.02, y + 0.02, z - 0.03, z + 0.03, S.rahmen);
      for (const x of [-0.59, 0.59]) quader(x - 0.02, x + 0.02, -0.57, 0.47, z - 0.03, z + 0.03, S.rahmen);
    }
    N.stoff('matt');
    quader(-0.575, 0.575, -0.585, 0.485, 0.16, 0.178, S.holz);
    quader(-0.63, 0.63, -0.655, 0.545, HB - 0.036, HB, S.holz, { f: 0.004 });
    // the edge of a birch board: its plies
    for (let i = 0; i < 5; i++)
      quader(-0.6295, 0.6295, 0.5448, 0.5454, HB - 0.033 + i * 0.0068, HB - 0.0305 + i * 0.0068, '#7a5a38', { f: 0 });
    N.stoff('lack');
    // three drawers at the left
    quader(-0.56, -0.1, -0.5, 0.478, 0.18, 0.61, '#4a5156');
    for (let i = 0; i < 3; i++) {
      const z = 0.2 + i * 0.137;
      quader(-0.55, -0.11, 0.478, 0.496, z, z + 0.128, '#5b6368', { f: 0.004 });
      N.stoff('metall');
      rohr(
        [
          [-0.43, 0.496, z + 0.088],
          [-0.43, 0.526, z + 0.088],
          [-0.42, 0.532, z + 0.088],
          [-0.24, 0.532, z + 0.088],
          [-0.23, 0.526, z + 0.088],
          [-0.23, 0.496, z + 0.088],
        ],
        0.0055,
        S.alu,
        { seg: 7 }
      );
      N.stoff('matt');
      quader(-0.37, -0.29, 0.4965, 0.4975, z + 0.026, z + 0.056, '#e9e4d6', { f: 0 });
      N.stoff('lack');
    }
    // the electrics at the right: a grey box with a fan, a main switch, a cable gland
    quader(0.02, 0.5, -0.42, 0.44, 0.2, 0.6, '#c9ccca', { f: 0.004 });
    quader(0.035, 0.485, 0.44, 0.446, 0.215, 0.585, '#d4d7d5', { f: 0.003 });
    quader(0.09, 0.17, 0.446, 0.45, 0.47, 0.55, S.gelb, { f: 0.002 });
    zyl('y', [0.13, 0, 0.51], 0.017, 0.449, 0.462, S.rot, { seg: 16 });
    quader(0.124, 0.136, 0.46, 0.476, 0.49, 0.53, S.rot);
    N.stoff('matt');
    for (let i = 0; i < 7; i++)
      quader(0.29, 0.44, 0.4455, 0.447, 0.26 + i * 0.014, 0.267 + i * 0.014, '#2b2e30', { f: 0 });
    rohr(
      [
        [0.4, -0.42, 0.3],
        [0.4, -0.5, 0.3],
        [0.43, -0.56, 0.4],
        [0.45, -0.6, 0.62],
        [0.45, -0.62, 0.78],
      ],
      0.011,
      S.schwarz,
      { seg: 8 }
    );
    // ---- the bed: two beams, cross beams, the table of slotted plates, rubber feet ----
    N.stoff('metall');
    for (const x of [-0.47, 0.47]) {
      profil('y', -0.64, 0.54, x, 0.78, 0.08, 0.12, '#b4b9bc');
      // the rail and the end caps
      quader(x - 0.0115, x + 0.0115, -0.635, 0.535, 0.84, 0.852, '#a9afb3', { f: 0.002 });
      quader(x - 0.009, x + 0.009, -0.635, 0.535, 0.852, 0.858, '#d5d9db', { f: 0.002 });
      for (let i = 0; i < 15; i++)
        dreh(
          'z',
          [x, -0.6 + i * 0.08, 0.8581],
          [
            [0.004, 0],
            [0, -0.0005],
          ],
          '#2a2c2e',
          { seg: 8 }
        );
      N.stoff('matt');
      for (const y of [-0.645, 0.54]) quader(x - 0.041, x + 0.041, y, y + 0.005, 0.719, 0.841, S.schwarz);
      for (const y of [-0.55, 0.45]) zyl('z', [x, y, 0], 0.03, HB, HB + 0.012, S.schwarz, { seg: 16 });
      N.stoff('metall');
    }
    for (const y of [-0.56, -0.2, 0.12, 0.44]) profil('x', -0.43, 0.43, y, 0.785, 0.04, 0.08, '#aeb3b6');
    // slotted plates along x: strips of aluminium with a slot between them
    for (let i = 0; i < 9; i++) {
      const y = MITTE[1] - 0.41 + i * 0.0925;
      quader(-0.425, 0.425, y, y + 0.08, 0.828, 0.845, '#c6cacc', { f: 0.0015 });
    }
    N.stoff('matt');
    quader(-0.42, 0.42, MITTE[1] - 0.41, MITTE[1] + 0.42, 0.822, 0.829, '#202224', { f: 0 });
    // the sacrificial board: brown fibre board with threaded brass bushes in a grid, scars of other programs
    quader(MITTE[0] - 0.41, MITTE[0] + 0.41, MITTE[1] - 0.41, MITTE[1] + 0.41, 0.845, Z0, S.mdf, { f: 0.0015 });
    const zf = FNETZ.zufall(7);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = MITTE[0] - 0.35 + i * 0.1,
          y = MITTE[1] - 0.35 + j * 0.1;
        N.stoff('metall');
        dreh(
          'z',
          [x, y, Z0 + 0.0002],
          [
            [0.0055, 0],
            [0.0036, 0.0001],
          ],
          S.messing,
          { seg: 7 }
        );
        N.stoff('matt');
        dreh(
          'z',
          [x, y, Z0 + 0.0001],
          [
            [0.0036, 0.0001],
            [0, 0.0001],
          ],
          '#151310',
          { seg: 7 }
        );
      }
    for (let i = 0; i < 9; i++) {
      // shallow tracks: a shade lighter, where a cutter went a hair too deep
      const l = 0.12 + zf() * 0.42,
        x = MITTE[0] - 0.33 + zf() * 0.6,
        y = MITTE[1] - 0.34 + zf() * 0.68,
        q = zf() < 0.5;
      if (q) quader(x, min(x + l, MITTE[0] + 0.4), y, y + 0.012, Z0, Z0 + 0.00025, '#c1a27c', { f: 0 });
      else quader(x, x + 0.012, y, min(y + l, MITTE[1] + 0.4), Z0, Z0 + 0.00025, '#bd9d76', { f: 0 });
    }
    // two scales at the edges
    N.stoff('metall');
    quader(-0.4, 0.4, MITTE[1] + 0.411, MITTE[1] + 0.424, 0.845, 0.848, '#d6d9da', { f: 0 });
    N.stoff('matt');
    for (let i = 0; i <= 80; i++) {
      const h = i % 10 ? (i % 5 ? 0.004 : 0.006) : 0.009;
      quader(
        -0.4 + i * 0.01 - 0.0003,
        -0.4 + i * 0.01 + 0.0003,
        MITTE[1] + 0.4125,
        MITTE[1] + 0.4125 + h,
        0.848,
        0.8483,
        '#23272a',
        { f: 0 }
      );
    }
    // ---- the rack at the back: a bar on two posts, five forks, a clear strip against dust above it ----
    N.stoff('metall');
    for (const x of [-0.35, 0.35])
      quader(x - 0.015, x + 0.015, RECHEN.y - 0.055, RECHEN.y - 0.035, 0.719, RECHEN.z + 0.02, '#aab0b3'); // (v25-sinn: down to the top of the cupboard)
    quader(-0.36, 0.36, RECHEN.y - 0.055, RECHEN.y - 0.037, RECHEN.z - 0.014, RECHEN.z + 0.03, '#b9bec1');
    N.stoff('lack');
    for (const x of RECHEN.x) {
      // a fork of black plastic with a spring that holds the collar
      const g = [
        [x - 0.03, RECHEN.y - 0.036],
        [x + 0.03, RECHEN.y - 0.036],
        [x + 0.03, RECHEN.y + 0.022],
        [x + 0.0165, RECHEN.y + 0.022],
        [x + 0.0165, RECHEN.y - 0.004],
        [x + 0.0118, RECHEN.y - 0.0135],
        [x, RECHEN.y - 0.0172],
        [x - 0.0118, RECHEN.y - 0.0135],
        [x - 0.0165, RECHEN.y - 0.004],
        [x - 0.0165, RECHEN.y + 0.022],
        [x - 0.03, RECHEN.y + 0.022],
      ];
      platte('z', g, RECHEN.z - 0.004, RECHEN.z + 0.004, '#26292b');
      schraube('z', x - 0.021, RECHEN.y - 0.027, RECHEN.z + 0.004, 0.004, 0.003);
      schraube('z', x + 0.021, RECHEN.y - 0.027, RECHEN.z + 0.004, 0.004, 0.003);
    }
    N.stoff('matt');
    RECHEN.x.forEach((x, i) => {
      // its number: so many strokes
      for (let k = 0; k <= i; k++)
        quader(
          x - i * 0.0035 + k * 0.007 - 0.001,
          x - i * 0.0035 + k * 0.007 + 0.001,
          RECHEN.y - 0.0371,
          RECHEN.y - 0.0366,
          RECHEN.z + 0.01,
          RECHEN.z + 0.022,
          '#1f2224',
          { f: 0 }
        );
    });
    // ---- the gantry: two cheeks, the beam with its two rails, the screw between them, the motors ----
    N.teil('portal');
    for (const s of [-1, 1]) {
      const a = min(s * 0.516, s * 0.532),
        b = max(s * 0.516, s * 0.532);
      N.stoff('lack');
      platte(
        'x',
        [
          [-0.125, 0.79],
          [0.125, 0.79],
          [0.125, 0.885],
          [0.105, 0.925],
          [0.045, 1.0],
          [0.03, 1.05],
          [0.03, 1.275],
          [0.018, 1.29],
          [-0.112, 1.29],
          [-0.125, 1.277],
        ],
        a,
        b,
        S.platte
      );
      // the carriages on the rail and the block that joins them to the cheek
      N.stoff('metall');
      for (const y of [-0.08, 0.08]) {
        quader(s * 0.47 - 0.024, s * 0.47 + 0.024, y - 0.038, y + 0.038, 0.857, 0.882, '#7e858a', { f: 0.003 });
        N.stoff('matt');
        for (const e of [-1, 1])
          quader(
            s * 0.47 - 0.0235,
            s * 0.47 + 0.0235,
            y + e * 0.041 - 0.003,
            y + e * 0.041 + 0.003,
            0.857,
            0.881,
            '#1f4f8a'
          );
        N.stoff('metall');
      }
      quader(min(s * 0.445, s * 0.517), max(s * 0.445, s * 0.517), -0.122, 0.122, 0.882, 0.9, '#aab0b3');
      for (const [y, z] of [
        [-0.09, 1.1],
        [0.0, 1.1],
        [-0.09, 1.24],
        [0.0, 1.24],
        [-0.09, 0.892],
        [0.09, 0.892],
        [0, 0.892],
      ])
        schraube('x', s * 0.532, y, z, 0.0065, 0.005, s);
    }
    N.stoff('metall');
    profil('x', -0.516, 0.516, -0.055, 1.17, 0.09, 0.17, '#bcc1c4', { nu: 2, nv: 4 });
    for (const z of [1.108, 1.232]) {
      quader(-0.5, 0.5, -0.01, 0.003, z - 0.0105, z + 0.0105, '#a9afb3', { f: 0.002 });
      quader(-0.5, 0.5, 0.003, 0.009, z - 0.008, z + 0.008, '#d5d9db', { f: 0.002 });
    }
    // the ball screw, its thread as rings of light and shade
    dreh(
      'x',
      [0, 0.012, 1.17],
      Array.from({ length: 50 }, (_, i) => [i % 2 ? 0.0068 : 0.0078, -0.49 + i * 0.02]),
      '#cfd3d5',
      { seg: 10 }
    );
    for (const x of [-0.497, 0.497]) quader(x - 0.013, x + 0.013, -0.01, 0.032, 1.148, 1.192, '#84898d');
    // the x motor outside the right cheek
    N.stoff('lack');
    quader(0.532, 0.55, -0.035, 0.05, 1.128, 1.212, '#9aa0a4');
    quader(0.55, 0.62, -0.031, 0.046, 1.132, 1.208, S.schwarz, { f: 0.006 });
    quader(0.62, 0.632, -0.031, 0.046, 1.132, 1.208, '#9aa0a4', { f: 0.004 });
    // the chain for the cables lies along the beam's top at the back
    N.stoff('matt');
    for (let i = 0; i < 24; i++)
      quader(
        -0.5 + i * 0.0245,
        -0.5 + i * 0.0245 + 0.021,
        -0.128,
        -0.106,
        1.262,
        1.288,
        i % 2 ? '#232628' : '#2a2d30',
        { f: 0.003 }
      );
    N.stoff('metall');
    quader(-0.51, 0.51, -0.131, -0.103, 1.255, 1.2605, '#aeb3b6');
    // ---- the carriage that runs along the beam ----
    // a band of light under the beam: it goes with the tool
    N.stoff('metall');
    quader(-0.44, 0.44, -0.03, -0.006, LEUCHTE + 0.004, LEUCHTE + 0.013, '#d8dbdc', { f: 0.001 });
    N.stoff('licht');
    quader(-0.43, 0.43, -0.027, -0.009, LEUCHTE, LEUCHTE + 0.004, '#ffffff', { f: 0 });
    N.teil('schlitten').stoff('metall');
    for (const z of [1.108, 1.232])
      for (const x of [-0.045, 0.045])
        quader(x - 0.032, x + 0.032, 0.004, 0.027, z - 0.02, z + 0.02, '#7e858a', { f: 0.003 });
    N.stoff('lack');
    quader(-0.085, 0.085, 0.027, 0.042, 1.075, 1.33, S.platte, { f: 0.003 });
    N.stoff('metall');
    for (const [x, z] of [
      [-0.07, 1.09],
      [0.07, 1.09],
      [-0.07, 1.25],
      [0.07, 1.25],
      [-0.07, 1.17],
      [0.07, 1.17],
    ])
      schraube('y', x, 0.042, z, 0.0055, 0.004, -1 + 2);
    for (const x of [-0.05, 0.05]) {
      quader(x - 0.0075, x + 0.0075, 0.042, 0.051, 1.09, 1.32, '#d5d9db', { f: 0.002 });
    }
    dreh(
      'z',
      [0, 0.052, 0],
      Array.from({ length: 41 }, (_, i) => [i % 2 ? 0.0052 : 0.006, 1.095 + i * 0.0055]),
      '#cfd3d5',
      { seg: 8 }
    );
    quader(-0.04, 0.04, 0.03, 0.085, 1.322, 1.338, '#9aa0a4');
    N.stoff('lack');
    quader(-0.029, 0.029, 0.028, 0.086, 1.338, 1.402, S.schwarz, { f: 0.006 });
    quader(-0.029, 0.029, 0.028, 0.086, 1.402, 1.412, '#9aa0a4', { f: 0.004 });
    N.stoff('matt');
    // the cable loop from the gantry's chain
    rohr(
      [
        [0.05, -0.115, 1.29],
        [0.05, -0.11, 1.37],
        [0.05, -0.06, 1.42],
        [0.04, 0.0, 1.42],
        [0.03, 0.03, 1.39],
      ],
      0.011,
      '#25282a',
      { seg: 8 }
    );
    // ---- what goes up and down: its height is the spindle's nose at z = 0 ----
    N.teil('pinole').stoff('lack');
    quader(-0.068, 0.068, 0.052, 0.066, 0.035, 0.3, '#d9dcdc', { f: 0.003 });
    N.stoff('metall');
    // the split block that holds the spindle, its two screws
    for (const z of [0.075, 0.185]) {
      platte('z', klemmblock(), z, z + 0.04, '#b9bec1');
      schraube('x', 0.058, 0.128 + 0.033, z + 0.02, 0.0055, 0.005, 1);
    }
    // the spindle: a round housing with ribs, the nose, the fan's grid on top
    N.stoff('metall');
    dreh(
      'z',
      [0, VOR, 0],
      [
        [0.021, 0],
        [0.024, 0.003],
        [0.024, 0.02],
        [0.034, 0.026],
        [0.04, 0.034],
        [0.04, 0.29],
        [0.037, 0.296],
        [0.037, 0.31],
        [0, 0.312],
      ],
      ['#9aa0a4', '#c9cdcf', '#a5abae', '#a5abae', '#ced2d4', '#8b9195', '#8b9195', '#6d7377'],
      { seg: 28 }
    );
    N.stoff('matt');
    for (let i = 0; i < 18; i++)
      N.mit(FNETZ.reihe(FNETZ.an(0, VOR, 0), FNETZ.um.z((i / 18) * 2 * PI)), () =>
        quader(0.0398, 0.0406, -0.0022, 0.0022, 0.235, 0.283, '#3a3e41', { f: 0 })
      );
    quader(-0.02, 0.02, VOR + 0.0392, VOR + 0.0408, 0.12, 0.17, '#dfe2e2', { f: 0 });
    quader(-0.016, 0.004, VOR + 0.0405, VOR + 0.0411, 0.157, 0.163, '#3a4045', { f: 0 });
    quader(-0.016, 0.016, VOR + 0.0405, VOR + 0.0411, 0.145, 0.148, '#80878b', { f: 0 });
    quader(-0.016, 0.01, VOR + 0.0405, VOR + 0.0411, 0.136, 0.139, '#80878b', { f: 0 });
    // power cable and the thin hose of the tool clamp
    rohr(
      [
        [0.018, VOR - 0.005, 0.31],
        [0.018, VOR - 0.005, 0.36],
        [0.02, 0.09, 0.42],
        [0.03, 0.03, 0.44],
        [0.045, -0.04, 0.42],
      ],
      0.0075,
      '#1f2123',
      { seg: 8 }
    );
    rohr(
      [
        [-0.016, VOR, 0.31],
        [-0.016, VOR, 0.35],
        [-0.02, 0.08, 0.41],
        [-0.03, 0.02, 0.43],
      ],
      0.0035,
      '#2f6fb0',
      { seg: 6 }
    );
    // the nozzle of the extraction beside the tool: a flat mouth, the pipe up to the hose
    N.stoff('lack');
    N.stoff('metall');
    quader(-0.112, -0.062, 0.06, 0.078, 0.2, 0.225, '#aab0b3');
    N.stoff('matt');
    rohr(
      DUESE.map(q => q),
      t => 0.019 + 0.006 * t,
      '#23272a',
      { seg: 14 }
    );
    // ---- the hood: a frame of thin profiles, clear panels, lamps in its roof ----
    haube(N);
    return { netze: N.fertig(), Z0, MITTE, VOR, RECHEN };
  }
  // the split clamp seen from above
  function klemmblock() {
    const P = [
        [-0.058, 0.066],
        [0.058, 0.066],
        [0.058, VOR + 0.04],
      ],
      n = 18;
    // round the spindle and back
    for (let i = 0; i <= n; i++) {
      const w = PI * (0.12 + (0.76 * i) / n);
      P.push([0.05 * cos(w) * 1.02, VOR + 0.05 * sin(w)]);
    }
    P.push([-0.058, VOR + 0.04]);
    return P;
  }
  // the extraction's pipe on the slide, from its mouth upwards (slide's frame)
  const DUESE = [
    [-0.042, VOR + 0.012, -0.028],
    [-0.058, VOR + 0.008, -0.002],
    [-0.078, VOR - 0.008, 0.035],
    [-0.088, 0.088, 0.085],
    [-0.09, 0.072, 0.15],
    [-0.09, 0.07, 0.21],
    [-0.09, 0.07, 0.26],
  ];
  // ---- hood ----
  const HAUBE = { x: 0.655, y0: -0.7, y1: 0.585, z0: HB, z1: 1.6, knick: 0.12 };
  function haube(N) {
    const H = HAUBE,
      { quader, rohr } = N,
      q = 0.028,
      alu = '#c9cdcf';
    N.teil('fest').stoff('metall');
    for (const x of [-H.x, H.x])
      for (const y of [H.y0, H.knick]) quader(x - q / 2, x + q / 2, y - q / 2, y + q / 2, H.z0, H.z1, alu);
    for (const x of [-H.x, H.x]) {
      quader(x - q / 2, x + q / 2, H.y0 + q / 2, H.knick - q / 2, H.z1 - q, H.z1, alu);
      quader(x - q / 2, x + q / 2, H.y0 + q / 2, H.y1, H.z0, H.z0 + 0.012, alu);
      quader(x - q / 2, x + q / 2, H.y1 - q, H.y1, H.z0 + 0.012, H.z0 + 0.2, alu);
      // a low side wall in front, so that chips stay inside when the flap is open
      N.stoff('glas');
      quader(x - 0.002, x + 0.002, H.knick + q / 2, H.y1 - q, H.z0 + 0.012, H.z0 + 0.19, '#ffffff', { f: 0 });
      quader(x - 0.002, x + 0.002, H.y0 + q / 2, H.knick - q / 2, H.z0 + 0.012, H.z1 - q, '#ffffff', { f: 0 });
      N.stoff('metall');
    }
    for (const y of [H.y0, H.knick]) quader(-H.x + q / 2, H.x - q / 2, y - q / 2, y + q / 2, H.z1 - q, H.z1, alu);
    N.stoff('glas');
    quader(-H.x + q / 2, H.x - q / 2, H.y0 - 0.002, H.y0 + 0.002, H.z0 + 0.012, H.z1 - q, '#ffffff', { f: 0 });
    N.stoff('lack');
    quader(-H.x + q / 2, H.x - q / 2, H.y0 + q / 2, H.knick - q / 2, H.z1 - 0.012, H.z1 - 0.008, '#e3e5e4', { f: 0 });
    // lamps under the roof
    N.stoff('metall');
    for (const y of [H.y0 + 0.1, H.knick - 0.07])
      quader(-0.5, 0.5, y - 0.014, y + 0.014, H.z1 - 0.032, H.z1 - 0.012, '#d8dbdc');
    N.stoff('licht');
    for (const y of [H.y0 + 0.1, H.knick - 0.07])
      quader(-0.49, 0.49, y - 0.009, y + 0.009, H.z1 - 0.0345, H.z1 - 0.032, '#ffffff', { f: 0 });
    // the arm that carries the hose over the gantry, the pipe through the back
    N.stoff('metall');
    quader(-0.02, 0.02, H.y0 + 0.03, H.y0 + 0.36, H.z1 - 0.06, H.z1 - 0.03, '#aab0b3');
    N.stoff('matt');
    rohr(
      [
        [0, H.y0 + 0.34, H.z1 - 0.09],
        [0, H.y0 + 0.2, H.z1 - 0.085],
        [0, H.y0 + 0.06, H.z1 - 0.1],
        [0, H.y0 - 0.02, H.z1 - 0.14],
        [0, H.y0 - 0.1, H.z1 - 0.26],
      ],
      0.03,
      '#3a3e41',
      { seg: 14 }
    );
    // the operator's panel on its arm at the right
    N.stoff('metall');
    rohr(
      [
        [H.x + 0.014, 0.3, H.z0 + 0.1],
        [H.x + 0.05, 0.36, H.z0 + 0.12],
        [H.x + 0.07, 0.44, H.z0 + 0.2],
        [H.x + 0.07, 0.5, H.z0 + 0.36],
      ],
      0.011,
      '#aab0b3',
      { seg: 9 }
    );
    N.mit(FNETZ.reihe(FNETZ.an(H.x + 0.07, 0.52, H.z0 + 0.44), FNETZ.um.x(0.28)), () => {
      N.stoff('lack');
      quader(-0.1, 0.1, -0.02, 0.016, -0.085, 0.085, '#2a2e31', { f: 0.006 });
      N.stoff('matt');
      quader(-0.088, 0.05, 0.0155, 0.0168, -0.03, 0.07, '#0f1c22', { f: 0 });
      for (let i = 0; i < 6; i++)
        quader(-0.085 + i * 0.022, -0.069 + i * 0.022, 0.0155, 0.018, -0.06, -0.044, i === 5 ? '#3f8f56' : '#8b9296', {
          f: 0.001,
        });
      N.stoff('lack');
      N.zyl('y', [0.074, 0, 0.045], 0.02, 0.016, 0.0185, S.gelb, { seg: 18 });
      N.zyl('y', [0.074, 0, 0.045], 0.0135, 0.018, 0.034, S.rot, { seg: 18, f: 0.004 });
    });
    // the flap: front and the front half of the roof, hinged at the bend
    N.teil('klappe').stoff('metall');
    const y1 = H.y1 - H.knick - q / 2,
      z1 = H.z1 - H.z0 - 0.2;
    // its own frame: the hinge at 0, 0, 0
    for (const x of [-H.x, H.x]) {
      quader(x - q / 2, x + q / 2, 0.006, y1 + q / 2, -q, 0, alu);
      quader(x - q / 2, x + q / 2, y1 - q / 2, y1 + q / 2, -z1, -q, alu);
    }
    quader(-H.x + q / 2, H.x - q / 2, y1 - q / 2, y1 + q / 2, -q, 0, alu);
    quader(-H.x + q / 2, H.x - q / 2, y1 - q / 2, y1 + q / 2, -z1, -z1 + q, alu);
    rohr(
      [
        [-0.2, y1 + q / 2, -z1 + 0.06],
        [-0.2, y1 + 0.05, -z1 + 0.06],
        [-0.19, y1 + 0.056, -z1 + 0.06],
        [0.19, y1 + 0.056, -z1 + 0.06],
        [0.2, y1 + 0.05, -z1 + 0.06],
        [0.2, y1 + q / 2, -z1 + 0.06],
      ],
      0.009,
      '#2b2e31',
      { seg: 9 }
    );
    N.stoff('glas');
    quader(-H.x + q / 2, H.x - q / 2, 0.012, y1 - q / 2, -0.012, -0.008, '#ffffff', { f: 0 });
    quader(-H.x + q / 2, H.x - q / 2, y1 - 0.002, y1 + 0.002, -z1 + q, -q, '#ffffff', { f: 0 });
    for (const x of [-H.x, H.x]) quader(x - 0.002, x + 0.002, 0.012, y1 - q / 2, -z1, -q, '#ffffff', { f: 0 });
  }
  // ---------------------------------------------------------------- tools ----------------------------------------------------------------
  // the holder: cone, collar with its groove (that is what the fork holds), nut; L: from the tip to the spindle's nose
  const HALTER = 0.036;
  const LAENGE = { plan: 0.062, schaft: 0.092, kehl: 0.078, rund: 0.074, fase: 0.072 };
  function werkzeug(id, o = {}) {
    const N = FNETZ.neu(),
      { dreh, quader, zyl } = N,
      L = LAENGE[id],
      s = '#d3d6d8',
      hm = '#6f7478',
      kupfer = o.kupfer || '#7a7f83';
    N.teil('wz').stoff('metall');
    // above the nose: the cone (seen only in the rack)
    dreh(
      'z',
      [0, 0, L],
      [
        [0.021, 0],
        [0.0215, 0.003],
        [0.0175, 0.0032],
        [0.0085, 0.036],
        [0.0085, 0.046],
        [0.006, 0.05],
        [0, 0.05],
      ],
      ['#8a9094', '#aeb3b6', '#cfd3d5', '#9aa0a4', '#9aa0a4', '#9aa0a4'],
      { seg: 20 }
    );
    dreh(
      'z',
      [0, 0, L],
      [
        [0.0055, -HALTER],
        [0.0145, -HALTER],
        [0.0165, -HALTER + 0.003],
        [0.0165, -0.02],
        [0.0145, -0.018],
        [0.0145, -0.013],
        [0.0215, -0.012],
        [0.0215, -0.0085],
        [0.018, -0.0075],
        [0.018, -0.0045],
        [0.0215, -0.0035],
        [0.021, 0],
      ],
      [
        '#7c8286',
        '#8f9599',
        '#5f6569',
        '#8f9599',
        '#8f9599',
        '#a9aeb1',
        '#b9bec1',
        '#7c8286',
        '#7c8286',
        '#b9bec1',
        '#b9bec1',
      ],
      { seg: 20 }
    );
    // the nut's flats
    for (let i = 0; i < 6; i++)
      N.mit(FNETZ.reihe(FNETZ.an(0, 0, L), FNETZ.um.z((i * PI) / 3)), () =>
        quader(0.0152, 0.0168, -0.004, 0.004, -HALTER + 0.004, -0.021, '#4e5458', { f: 0.0006 })
      );
    const oben = L - HALTER; // where the shank goes into the nut
    if (id === 'plan') {
      // 50 mm across, three square inserts screwed on
      zyl('z', [0, 0, 0], 0.006, 0.02, oben + 0.004, s, { seg: 14 });
      dreh(
        'z',
        [0, 0, 0],
        [
          [0, 0.0018],
          [0.019, 0.0018],
          [0.022, 0.0035],
          [0.022, 0.011],
          [0.011, 0.018],
          [0.0062, 0.021],
        ],
        ['#5c6266', '#7b8185', '#8c9296', '#a2a8ab', '#a2a8ab'],
        { seg: 30 }
      );
      for (let i = 0; i < 3; i++)
        N.mit(FNETZ.um.z((i * 2 * PI) / 3), () => {
          N.stoff('metall');
          quader(0.0128, 0.0248, -0.0002, 0.0026, 0, 0.0118, hm, { f: 0.0006 });
          quader(0.0125, 0.0225, -0.0095, -0.0002, 0.002, 0.0125, '#747a7e', { f: 0.001 });
          N.stoff('matt');
          zyl('y', [0.0188, 0, 0.006], 0.0021, 0.0025, 0.0031, '#26292b', { seg: 8 });
        });
    } else if (id === 'schaft') {
      zyl('z', [0, 0, 0], 0.006, 0.042, oben + 0.004, s, { seg: 14 });
      spirale(N, 0.006, 0, 0.046, kupfer);
    } else if (id === 'kehl') {
      const r = (o.r || 6) / 1000;
      zyl('z', [0, 0, 0], 0.004, r + 0.01, oben + 0.004, s, { seg: 14 });
      // the ball: a round end in two halves, each with a bright cutting edge
      const P = Array.from({ length: 9 }, (_, i) => [r * sin((i / 8) * (PI / 2)), r - r * cos((i / 8) * (PI / 2))]);
      dreh(
        'z',
        [0, 0, 0],
        [...P.map(([a, b]) => [a * 0.93, b + r * 0.03]), [r * 0.93, r + 0.008], [0.004, r + 0.0115]],
        kupfer,
        { seg: 20, weich: true }
      );
      schneiden(N, P.concat([[r, r + 0.007]]), hm);
    } else if (id === 'rund') {
      // the quarter-round: a small foot, the hollow curve, the full width
      const r = 0.006,
        a = 0.004,
        P = [
          [0, 0],
          [a, 0],
          [a, 0.0015],
        ];
      for (let i = 0; i <= 8; i++) {
        const w = (i / 8) * (PI / 2);
        P.push([a + r - r * cos(w), 0.0015 + r * sin(w)]);
      }
      P.push([a + r + 0.0015, 0.0015 + r], [a + r + 0.0015, 0.0115], [0.004, 0.0165]);
      zyl('z', [0, 0, 0], 0.004, 0.015, oben + 0.004, s, { seg: 14 });
      dreh(
        'z',
        [0, 0, 0],
        P.map(([x, z]) => [max(0, x - 0.0006), z + 0.0002]),
        kupfer,
        { seg: 22 }
      );
      schneiden(N, P.slice(1, -1), hm);
    } else if (id === 'fase') {
      // 45°: a cone pointing down, 40 mm wide
      zyl('z', [0, 0, 0], 0.006, 0.02, oben + 0.004, s, { seg: 14 });
      dreh(
        'z',
        [0, 0, 0],
        [
          [0, 0.0008],
          [0.0024, 0.0008],
          [0.0192, 0.0178],
          [0.0192, 0.021],
          [0.0066, 0.0245],
        ],
        ['#5c6266', kupfer, '#8c9296', '#a2a8ab'],
        { seg: 26 }
      );
      schneiden(
        N,
        [
          [0.0004, 0],
          [0.003, 0.0002],
          [0.02, 0.0172],
          [0.02, 0.0205],
        ],
        hm
      );
    }
    return { netze: N.fertig(), L };
  }
  // two blades standing out of the body along its profile
  function schneiden(N, P, c) {
    for (const w of [0, PI])
      N.mit(FNETZ.um.z(w), () => {
        N.stoff('metall');
        for (let i = 0; i < P.length - 1; i++) {
          const [a, b] = [P[i], P[i + 1]];
          N.platte(
            'y',
            [
              [a[0], a[1]],
              [b[0], b[1]],
              [max(0, b[0] - 0.0035), b[1] + 0.0004],
              [max(0, a[0] - 0.0035), a[1] + 0.0004],
            ],
            -0.0002,
            0.0012,
            c
          );
        }
      });
  }
  // a spiral cutter: two flutes wound round the core
  function spirale(N, r, z0, z1, c) {
    const n = 34,
      hell = '#c2b06a';
    N.stoff('metall');
    N.zyl('z', [0, 0, 0], r * 0.62, z0, z1, c, { seg: 10, f: 0.0004 });
    for (const w0 of [0, PI])
      for (let i = 0; i < n; i++) {
        const w = w0 + i * 0.3,
          z = z0 + ((z1 - z0) * i) / n;
        N.mit(FNETZ.reihe(FNETZ.an(0, 0, z), FNETZ.um.z(w), FNETZ.um.x(-0.55)), () =>
          N.quader(r * 0.3, r, -r * 0.42, r * 0.18, 0, (z1 - z0) / n + 0.0012, i % 1 ? c : hell, { f: 0.0003 })
        );
      }
  }
  // ---------------------------------------------------------------- holding the blank ----------------------------------------------------------------
  // l, b: the blank (mm). Left and back stand stops, from the right and the front two pushers each press it against them; everything stays under 11 mm, the
  // cutter goes round above it. Frame: the middle of the blank on the sacrificial board
  const HUB = 0.014;
  function klemmen(l, b, weich = false) {
    const N = FNETZ.neu(),
      { quader, zyl, schraube, rohr } = N,
      X = l / 2000,
      Y = b / 2000,
      by = max(0.05, Y - 0.05),
      bx = max(0.06, X - 0.07),
      backe = weich ? '#2f6fb0' : '#c3c7c9',
      h = 0.0105;
    const festK = (x, y, dreht) =>
      N.mit(FNETZ.reihe(FNETZ.an(x, y, 0), FNETZ.um.z(dreht)), () => {
        // looks along +x at the blank's edge at x = 0
        N.teil('spann').stoff('metall');
        quader(-0.05, -0.006, -0.022, 0.022, 0, h, '#aab0b3', { f: 0.0015 });
        N.stoff(weich ? 'matt' : 'metall');
        quader(-0.006, 0, -0.02, 0.02, 0.0006, h, backe, { f: 0.001 });
        schraube('z', -0.036, 0, h, 0.0065, 0.005);
        N.stoff('matt');
        quader(-0.02, -0.012, -0.015, 0.015, h, h + 0.0002, '#5d6367', { f: 0 });
      });
    festK(-X, -by, 0);
    festK(-X, by, 0);
    festK(-bx, -Y, PI / 2);
    festK(bx, -Y, PI / 2);
    const schiebK = (teil, x, y, dreht) =>
      N.mit(FNETZ.reihe(FNETZ.an(x, y, 0), FNETZ.um.z(dreht)), () => {
        // the cylinder's housing stays, the jaw moves (open: HUB away from the blank)
        N.teil('spann').stoff('lack');
        quader(-0.092, -0.038, -0.026, 0.026, 0, 0.0245, '#3d4448', { f: 0.003 });
        N.stoff('metall');
        for (const s of [-1, 1]) schraube('z', -0.08, s * 0.017, 0.0245, 0.0042, 0.003);
        zyl('x', [0, -0.012, 0.013], 0.0038, -0.1, -0.092, S.messing, { seg: 10 });
        N.stoff('matt');
        rohr(
          [
            [-0.1, -0.012, 0.013],
            [-0.118, -0.012, 0.013],
            [-0.14, -0.016, 0.009],
            [-0.17, -0.03, 0.005],
          ],
          0.003,
          '#2f6fb0',
          { seg: 6 }
        );
        N.teil(teil).stoff('metall');
        for (const s of [-1, 1]) zyl('x', [0, s * 0.013, 0.0072], 0.0032, -0.045, -0.012, '#d5d9db', { seg: 8 });
        quader(-0.017, -0.006, -0.024, 0.024, 0.0006, h, '#aab0b3', { f: 0.0015 });
        N.stoff(weich ? 'matt' : 'metall');
        quader(-0.006, 0, -0.022, 0.022, 0.0006, h, backe, { f: 0.001 });
      });
    schiebK('spannX', X, -by, PI);
    schiebK('spannX', X, by, PI);
    schiebK('spannY', -bx, Y, -PI / 2);
    schiebK('spannY', bx, Y, -PI / 2);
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
  return {
    bau,
    werkzeug,
    klemmen,
    beistell,
    TISCH,
    LAENGE,
    HALTER,
    Z0,
    MITTE,
    VERSATZ,
    VOR,
    RECHEN,
    HAUBE,
    DUESE,
    HB,
    HUB,
    FARBE,
  };
})();
