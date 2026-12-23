// ===================== natur-wasser: the devices of the garden's water, piece by piece (VSWBAU, pure) =====================
// A well with its pump, a pressure station, a filter wall, a table filter, tanks, a bath stove, a shower, a sink, a dry toilet, a reed bed, a tap, a
// sprinkler. Local frame as everywhere: x along the front, y towards the one who uses it, z up. The shapes are VSWFORM's (vs_wasser_form.js), timber
// and gravel the kit's own. Every part has a name (K.teil) – vs_wasser_werk.js puts them in the order one builds them.
//   VSWBAU.klein[id](K, T0, o, B)       builds it             VSWBAU.anschl[id](o)   its connections [{ id, netz, p, ein, max }]
//   VSWBAU.FILTER[o.stufen]             the stages of a filter wall (ids of VSWR.STUFEN), breite(stufen) its width
import { VSWFORM } from './vs_wasser_form.js';
import { VSPROD_WASSER } from './vs_produkte_wasser.js';
export const VSWBAU = (() => {
  const P = VSPROD_WASSER.produkte,
    PI = Math.PI,
    rnd = (i, k = 0) => {
      const v = Math.sin(i * 127.1 + k * 311.7 + 0.137) * 43758.5453;
      return v - Math.floor(v);
    };
  // the list: a product by its key, or material by its row
  const kauf = (K, key, n = 1) => K.fl('Versorgung', P[key].name, n, 'Stück');
  const mat = (K, bez, n, e = 'Stück') => K.fl('Versorgung', bez, n, e);

  // ---------------------------------------------------------------- what many need ----------------------------------------------------------------
  // field stones round a place, a bed of gravel in it
  function kiesrund(K, r, n, seed, x = {}) {
    K.teil('Kiesbett');
    K.pipe('kies', 'z', [x.x || 0, x.y || 0, 0.02], 0.05, r, { uvm: 1, seg: 26, cap: true });
    K.teil('Randstein');
    for (let k = 0; k < n; k++) {
      const a = ((k + (rnd(k, seed) - 0.5) * 0.45) / n) * 2 * PI,
        s = 0.045 + 0.04 * rnd(k, seed + 1);
      K.ball(
        ['w_stein1', 'w_stein2', 'w_stein3'][Math.floor(rnd(k, seed + 2) * 3)],
        [(x.x || 0) + Math.cos(a) * (r + 0.01), (x.y || 0) + Math.sin(a) * (r + 0.01), s * 0.35],
        s,
        0.62,
        1,
        {
          knorrig: seed * 7 + k,
          s: [1 + rnd(k, seed + 3) * 0.5, 0.8 + rnd(k, seed + 4) * 0.3],
          rot: rnd(k, seed + 5) * 6.28,
        }
      );
    }
  }
  // a gauge on its stem: c the middle of its back, facing v (front)
  function uhr(F, x, y, z, r = 0.032) {
    F.dreh(
      'messing',
      [x, y, z - r - 0.035],
      [
        [0, 0],
        [0.007, 0],
        [0.007, 0.04],
        [0, 0.04],
      ]
    );
    F.dreh(
      'schwarz',
      [x, y - 0.012, z],
      [
        [0, 0],
        [r * 0.94, 0],
        [r, 0.004],
        [r, 0.022, 1],
        [r * 0.88, 0.024, 1],
        [0, 0.0225],
      ],
      { ax: 'y', seg: 20 }
    );
    F.bild('druck', [x, y + 0.0115, z], r * 1.74, r * 1.74);
  }
  // a ball valve in a pipe running along x (ax 'x') or up ('z'); its red lever towards the front
  function kugelhahn(F, c, ax = 'x', farbe = 'rot', r = 0.016) {
    const [x, y, z] = c,
      p = [
        [0, -0.032],
        [r * 1.25, -0.032],
        [r * 1.25, -0.018, 1],
        [r * 1.05, -0.018, 1],
        [r * 1.35, 0],
        [r * 1.05, 0.018, 1],
        [r * 1.25, 0.018, 1],
        [r * 1.25, 0.032, 1],
        [0, 0.032],
      ];
    F.dreh('messing', c, p, { ax, seg: 12 });
    F.dreh(
      'messing',
      [x, y + r, z],
      [
        [0, 0],
        [0.006, 0],
        [0.006, 0.016],
        [0, 0.016],
      ],
      { ax: 'y', seg: 8 }
    );
    if (ax === 'x') F.kasten(farbe, x - 0.008, x + 0.075, y + r + 0.014, y + r + 0.019, z - 0.007, z + 0.007, 0.002);
    else F.kasten(farbe, x - 0.007, x + 0.007, y + r + 0.014, y + r + 0.019, z - 0.008, z + 0.075, 0.002);
  }
  // a brass garden tap: comes out of a wall or post at c towards the front, spout down
  function hahn(F, c, x = {}) {
    const [a, b, z] = c,
      f = x.f || 'messing';
    F.dreh(
      f,
      [a, b, z],
      [
        [0, 0],
        [0.026, 0],
        [0.026, 0.006, 1],
        [0.012, 0.008, 1],
        [0.012, 0.03],
        [0.017, 0.036],
        [0.017, 0.062],
        [0, 0.066],
      ],
      { ax: 'y', seg: 14 }
    );
    F.rohr(
      f,
      [
        [a, b + 0.05, z],
        [a, b + 0.1, z],
        [a, b + 0.108, z - 0.05],
      ],
      0.0105,
      { biege: 0.03, seg: 10 }
    );
    F.dreh(
      f,
      [a, b + 0.108, z - 0.075],
      [
        [0, 0],
        [0.0135, 0],
        [0.0135, 0.016, 1],
        [0.0105, 0.018],
        [0.0105, 0.03],
      ],
      { seg: 12 }
    );
    F.dreh(
      f,
      [a, b + 0.049, z + 0.014],
      [
        [0.009, 0],
        [0.009, 0.014],
        [0.005, 0.016],
        [0.005, 0.034],
        [0, 0.034],
      ],
      { seg: 10 }
    );
    // the handle: a small cross
    F.kasten(x.g || 'rot', a - 0.03, a + 0.03, b + 0.044, b + 0.054, z + 0.046, z + 0.054, 0.003);
    F.kasten(x.g || 'rot', a - 0.005, a + 0.005, b + 0.022, b + 0.076, z + 0.046, z + 0.054, 0.003);
  }
  // a watering can, its spout to the side s; a zinc bucket with water
  function kanne(K, F, x, y, z, s = 1) {
    K.teil('Gießkanne');
    F.dreh(
      'zink',
      [x, y, z],
      [
        [0, 0.006],
        [0.098, 0.006],
        [0.1, 0, 1],
        [0.102, 0.012, 1],
        [0.1, 0.02],
        [0.098, 0.235],
        [0.1, 0.24, 1],
        [0.092, 0.24, 1],
        [0.09, 0.03],
        [0, 0.03],
      ]
    );
    F.m = 'vsw_nass';
    F.dreh(
      'hellblau',
      [x, y, z + 0.19],
      [
        [0.09, 0],
        [0, 0.0005],
      ]
    );
    F.m = 'vsw';
    F.rohr(
      'zink',
      [
        [x + s * 0.09, y, z + 0.05],
        [x + s * 0.2, y, z + 0.15],
        [x + s * 0.3, y, z + 0.29],
      ],
      0.013,
      { biege: 0.2 }
    );
    F.dreh(
      'messing',
      [x + s * 0.295, y, z + 0.284],
      [
        [0.013, 0],
        [0.034, 0.045],
        [0.032, 0.05, 1],
        [0, 0.056],
      ],
      { ax: [s * 0.62, 0, 0.78], seg: 14 }
    );
    F.rohr(
      'zink',
      [
        [x + s * 0.06, y, z + 0.235],
        [x, y, z + 0.33],
        [x - s * 0.13, y, z + 0.28],
        [x - s * 0.17, y, z + 0.16],
        [x - s * 0.098, y, z + 0.08],
      ],
      0.007,
      { biege: 0.09, seg: 6 }
    );
  }
  function eimer(K, F, x, y, z) {
    K.teil('Eimer');
    F.dreh(
      'zink',
      [x, y, z],
      [
        [0, 0.012],
        [0.1, 0.012],
        [0.102, 0, 1],
        [0.106, 0.01],
        [0.142, 0.25],
        [0.147, 0.254],
        [0.147, 0.262, 1],
        [0.138, 0.258, 1],
        [0.1, 0.02],
        [0, 0.02],
      ],
      { seg: 24 }
    );
    F.m = 'vsw_nass';
    F.dreh(
      'hellblau',
      [x, y, z + 0.19],
      [
        [0.129, 0],
        [0, 0.0005],
      ],
      { seg: 24 }
    );
    F.m = 'vsw';
    F.rohr(
      'zink',
      [
        [x - 0.146, y, z + 0.235],
        [x - 0.12, y - 0.1, z + 0.29],
        [x, y - 0.15, z + 0.3],
        [x + 0.12, y - 0.1, z + 0.29],
        [x + 0.146, y, z + 0.235],
      ],
      0.0035,
      { biege: 0.08 }
    );
  }
  // boards of larch side by side as a wall of its own: along x at y, from z0 to z1
  function bretterwand(K, x0, x1, y, z0, z1, x = {}) {
    const n = Math.max(1, Math.round((z1 - z0) / 0.14)),
      b = (z1 - z0) / n;
    for (let i = 0; i < n; i++)
      K.box(x.m || 'moebel', x0, x1, y, y + 0.024, z0 + i * b + 0.002, z0 + (i + 1) * b - 0.004, 'x');
  }
  // a small lean-to roof over a wall: shingles on boards; high in front? no: high at the back edge y0, falling to the front
  function schutzdach(K, x0, x1, y0, y1, zv, zh) {
    const st = (a, b) => [
      [y0, zh + a],
      [y1, zv + a],
      [y1, zv + b],
      [y0, zh + b],
    ];
    K.teil('Dachbrett');
    K.prism('moebel', 'x', x0, x1, st(0, 0.02));
    K.teil('Dachhaut');
    K.prism('dach_schindel', 'x', x0 - 0.015, x1 + 0.015, st(0.02, 0.03));
    K.teil('Blende');
    K.box('trim', x0 - 0.016, x1 + 0.016, y1, y1 + 0.018, zv - 0.05, zv + 0.03, 'x');
  }

  // Seen from the front (+y) the local x runs from right to left. A row that is read like a line of writing – water comes in on the left – is
  // built along x and then turned over: every part from number n0 on; pictures stay readable.
  function spiegel(K, F, n0) {
    const um = q => [-q[0], q[1], q[2]];
    for (const p of K.P.slice(n0)) {
      if (p.vsw) {
        const v = p.vsw;
        if (v.q) v.q = [-v.q[1], -v.q[0], ...v.q.slice(2)];
        if (v.c) v.c = um(v.c);
        if (v.art === 'rohr') v.p = v.p.map(um);
        if (Array.isArray(v.ax)) v.ax = um(v.ax);
        F.neu(p);
      } else if (p.t === 'box') p.a = [-p.a[1], -p.a[0], ...p.a.slice(2)];
      else if (p.t === 'prism' && p.ax === 'x') [p.a0, p.a1] = [-p.a1, -p.a0];
      else if (p.c) p.c = um(p.c);
    }
  }

  // ---------------------------------------------------------------- the well ----------------------------------------------------------------
  const pumpeArt = o => (o.produkt === 'pumpe-hand' ? 'hand' : o.produkt === 'pumpe-hww' ? 'hww' : 'solar');
  function brunnen(K, T0, o, B) {
    let strahl = null; // where the water leaves it
    const F = VSWFORM.kit(K),
      art = pumpeArt(o);
    K.phase(1);
    kiesrund(K, 0.56, 17, 61);
    K.teil('Brunnenrohr');
    F.dreh(
      'peblau',
      [0, 0, -1.6],
      [
        [0.0625, 0],
        [0.0625, 1.74, 1],
        [0.056, 1.74, 1],
        [0.056, 0],
      ]
    );
    K.teil('Abdeckung');
    F.dreh(
      'stein',
      [0, 0, 0.045],
      [
        [0.07, 0],
        [0.43, 0],
        [0.44, 0.012],
        [0.44, 0.055],
        [0.425, 0.07],
        [0.07, 0.074],
      ],
      { seg: 36 }
    );
    if (art === 'hand') {
      const zb = 0.4;
      K.teil('Sockel');
      F.kasten('stein', -0.17, 0.17, -0.17, 0.17, 0.116, zb, 0.016);
      K.phase(2);
      K.teil('Pumpe');
      // base flange with its four bolts, the foot, the cylinder with its rings, the open top with the guide of the rod
      F.dreh(
        'guss',
        [0, 0, zb],
        [
          [0, 0],
          [0.108, 0],
          [0.11, 0.004],
          [0.11, 0.014],
          [0.106, 0.018],
          [0.06, 0.024],
          [0.042, 0.05],
          [0.038, 0.09],
          [0.04, 0.13],
          [0.052, 0.16],
          [0.06, 0.168, 1],
          [0.066, 0.17],
          [0.066, 0.184],
          [0.056, 0.188, 1],
          [0.054, 0.2],
          [0.054, 0.43],
          [0.058, 0.436, 1],
          [0.066, 0.438],
          [0.066, 0.452],
          [0.058, 0.456, 1],
          [0.058, 0.52],
          [0.068, 0.53],
          [0.074, 0.55],
          [0.072, 0.562],
          [0.04, 0.572],
          [0.024, 0.59],
          [0.02, 0.61],
          [0, 0.61],
        ],
        { seg: 24 }
      );
      for (let i = 0; i < 4; i++) {
        const a = PI / 4 + (i * PI) / 2;
        F.dreh(
          'stahl',
          [Math.cos(a) * 0.089, Math.sin(a) * 0.089, zb + 0.016],
          [
            [0, 0],
            [0.011, 0],
            [0.011, 0.009, 1],
            [0.006, 0.009, 1],
            [0.006, 0.02],
            [0, 0.02],
          ],
          { seg: 6 }
        );
      }
      // the spout, as wide as two thumbs, its mouth turned down
      F.rohr(
        'guss',
        [
          [0, 0.04, zb + 0.495],
          [0, 0.17, zb + 0.5],
          [0, 0.225, zb + 0.43],
        ],
        0.027,
        { biege: 0.07, seg: 14 }
      );
      F.dreh(
        'guss',
        [0, 0.213, zb + 0.415],
        [
          [0.024, 0],
          [0.034, 0.002],
          [0.034, 0.016],
          [0.026, 0.02],
        ],
        { ax: [0, -0.62, 0.78], seg: 14 }
      );
      // the fork that carries the lever, the rod, the lever itself: a long S with a knob
      F.kasten('guss', -0.026, -0.014, -0.1, -0.04, zb + 0.5, zb + 0.69, 0.004);
      F.kasten('guss', 0.014, 0.026, -0.1, -0.04, zb + 0.5, zb + 0.69, 0.004);
      F.rohr(
        'stahl',
        [
          [-0.034, -0.07, zb + 0.672],
          [0.034, -0.07, zb + 0.672],
        ],
        0.007
      );
      F.rohr(
        'stahl',
        [
          [0, 0, zb + 0.6],
          [0, 0, zb + 0.7],
        ],
        0.008
      );
      K.teil('Schwengel');
      F.m = 'vsw_lose';
      F.rohr(
        'gusshell',
        [
          [0, 0.012, zb + 0.695],
          [0, -0.07, zb + 0.672],
          [0, -0.2, zb + 0.6],
          [0, -0.4, zb + 0.4],
          [0, -0.52, zb + 0.33],
        ],
        0.0125,
        { biege: 0.16, seg: 10 }
      );
      F.dreh(
        'gusshell',
        [0, -0.52, zb + 0.325],
        [
          [0, 0],
          [0.014, 0.003],
          [0.02, 0.014],
          [0.014, 0.026],
          [0, 0.03],
        ],
        { ax: [0, -0.86, -0.5], seg: 12 }
      );
      F.m = 'vsw';
      K.phase(3);
      eimer(K, F, 0, 0.3, 0.115);
      kauf(K, 'pumpe-hand');
      mat(K, 'Rückflussverhinderer mit Saugkorb', 1);
      mat(K, 'Zinkeimer 12 l', 1);
      K.col(-0.17, 0.17, -0.45, 0.24, 0, 1.1);
      strahl = { p: [0, 0.225, zb + 0.41], bis: 0.33, art: 'pumpe', dreh: [-0.07, zb + 0.672] };
      B.top = 1.1;
    } else if (art === 'solar') {
      K.phase(2);
      K.teil('Brunnenkopf');
      F.dreh(
        'anthrazit',
        [0, 0, 0.1],
        [
          [0.074, 0],
          [0.082, 0.004],
          [0.082, 0.05],
          [0.07, 0.056, 1],
          [0.07, 0.066],
          [0, 0.07],
        ],
        { seg: 24 }
      );
      for (let i = 0; i < 6; i++)
        F.dreh(
          'stahl',
          [Math.cos((i * PI) / 3) * 0.074, Math.sin((i * PI) / 3) * 0.074, 0.15],
          [
            [0, 0],
            [0.007, 0],
            [0.007, 0.006, 1],
            [0, 0.007],
          ],
          { seg: 6 }
        );
      K.teil('Steigrohr');
      F.rohr(
        'pe',
        [
          [0, 0, 0.16],
          [0, 0, 0.3],
          [0.2, 0, 0.3],
          [0.2, 0, 0.08],
        ],
        0.016,
        { biege: 0.06 }
      );
      F.dreh(
        'dunkelblau',
        [0, 0, 0.17],
        [
          [0.016, 0],
          [0.027, 0.002],
          [0.027, 0.03],
          [0.022, 0.034],
          [0.016, 0.036],
        ],
        { seg: 12 }
      );
      F.dreh(
        'dunkelblau',
        [0.075, 0, 0.3],
        [
          [0.016, 0],
          [0.027, 0.002],
          [0.027, 0.03],
          [0.022, 0.034],
          [0.016, 0.036],
        ],
        { ax: 'x', seg: 12 }
      );
      kugelhahn(F, [0.147, 0, 0.3]);
      F.dreh(
        'messing',
        [0.03, 0, 0.3],
        [
          [0, 0],
          [0.012, 0],
          [0.012, 0.05],
          [0, 0.05],
        ],
        { ax: [0, 0, 1], seg: 8 }
      );
      uhr(F, 0.03, 0.004, 0.415);
      K.teil('Pfosten');
      K.box('moebel', -0.345, -0.255, -0.045, 0.045, 0.04, 1.12, 'z');
      F.dreh(
        'zink',
        [-0.3, 0, 1.12],
        [
          [0.066, 0],
          [0.066, 0.006, 1],
          [0, 0.03],
        ],
        { seg: 4 }
      );
      K.teil('Regler');
      F.kasten('weiss', -0.385, -0.215, 0.045, 0.125, 0.74, 0.98, 0.01);
      F.bild('steuer', [-0.3, 0.1256, 0.9], 0.13, 0.065);
      F.dreh(
        'rot',
        [-0.3, 0.125, 0.79],
        [
          [0, 0],
          [0.016, 0],
          [0.016, 0.012],
          [0.012, 0.016],
          [0, 0.016],
        ],
        { ax: 'y', seg: 14 }
      );
      for (const x of [-0.35, -0.3, -0.25])
        F.dreh(
          'schwarz',
          [x, 0.085, 0.722],
          [
            [0, 0],
            [0.008, 0],
            [0.011, 0.008],
            [0.011, 0.018],
            [0, 0.018],
          ],
          { seg: 10 }
        );
      F.rohr(
        'schwarz',
        [
          [-0.25, 0.085, 0.725],
          [-0.25, 0.085, 0.6],
          [-0.2, 0.05, 0.25],
          [-0.06, 0.02, 0.22],
          [-0.045, 0, 0.165],
        ],
        0.005,
        { biege: 0.08 }
      );
      F.rohr(
        'schwarz',
        [
          [-0.35, 0.085, 0.725],
          [-0.35, 0.07, 0.6],
          [-0.36, 0.062, 0.06],
        ],
        0.005,
        { biege: 0.06 }
      );
      K.teil('Schild');
      F.bild('keintrink', [-0.3, 0.0465, 0.6], 0.12, 0.09);
      kauf(K, 'pumpe-solar');
      mat(K, 'Laderegler für die Pumpe mit Trockenlaufschutz', 1);
      mat(K, 'Brunnenkopf DN 125', 1);
      mat(K, 'Kugelhahn ¾ Zoll', 1);
      mat(K, 'Manometer 0 bis 6 bar', 1);
      mat(K, 'Hinweisschild „Kein Trinkwasser“', 1);
      K.col(-0.35, -0.25, -0.05, 0.13, 0, 1.12);
      K.col(-0.09, 0.22, -0.09, 0.09, 0, 0.45);
      B.top = 1.15;
    } else {
      // a domestic water work under a small wooden hood
      K.phase(2);
      K.teil('Brunnenkopf');
      F.dreh(
        'anthrazit',
        [0, 0, 0.1],
        [
          [0.074, 0],
          [0.082, 0.004],
          [0.082, 0.05],
          [0.07, 0.056, 1],
          [0.07, 0.066],
          [0, 0.07],
        ],
        { seg: 24 }
      );
      K.teil('Haubenpfosten');
      for (const s of [-1, 1])
        for (const y of [-0.34, 0.24])
          K.box('moebel', s * 0.36 - 0.03, s * 0.36 + 0.03, y - 0.03, y + 0.03, 0.03, y < 0 ? 0.98 : 0.86, 'z');
      K.teil('Haubenwand');
      bretterwand(K, -0.4, 0.4, -0.394, 0.1, 0.9);
      schutzdach(K, -0.47, 0.47, -0.45, 0.36, 0.845, 1.005);
      K.teil('Pumpe');
      const zk = 0.31;
      F.dreh(
        'blau',
        [-0.1, -0.12, zk],
        [
          [0, -0.235],
          [0.06, -0.228],
          [0.105, -0.205],
          [0.13, -0.165],
          [0.134, -0.145],
          [0.134, 0.145],
          [0.13, 0.165],
          [0.105, 0.205],
          [0.06, 0.228],
          [0, 0.235],
        ],
        { ax: 'x', seg: 24 }
      );
      for (const x of [-0.24, 0.04]) F.kasten('dunkelblau', x - 0.015, x + 0.015, -0.22, -0.02, 0.119, 0.22, 0.004);
      F.kasten('dunkelblau', -0.23, 0.05, -0.2, -0.04, 0.435, 0.455, 0.004);
      F.dreh(
        'anthrazit',
        [-0.2, -0.12, 0.53],
        [
          [0, 0],
          [0.05, 0],
          [0.068, 0.012],
          [0.072, 0.03, 1],
          [0.066, 0.034, 1],
          [0.066, 0.19],
          [0.072, 0.2],
        ],
        { ax: 'x', seg: 20 }
      );
      for (let i = 0; i < 6; i++)
        F.ring('schwarz', [-0.16 + i * 0.025, -0.12, 0.53], 0.066, 0.004, { ax: 'x', seg: 18 });
      F.dreh(
        'edelstahl',
        [0, -0.12, 0.53],
        [
          [0.078, 0],
          [0.082, 0.005],
          [0.08, 0.1],
          [0.07, 0.13],
          [0.04, 0.142],
          [0, 0.145],
        ],
        { ax: 'x', seg: 20 }
      );
      F.kasten('schwarz', -0.13, -0.04, -0.17, -0.07, 0.596, 0.665, 0.008);
      F.bild('steuer', [-0.085, -0.0695, 0.63], 0.07, 0.035);
      F.dreh(
        'messing',
        [0.07, -0.12, 0.6],
        [
          [0, 0],
          [0.018, 0],
          [0.018, 0.05],
          [0.022, 0.052],
          [0.022, 0.075],
          [0, 0.076],
        ],
        { seg: 10 }
      );
      uhr(F, 0.07, -0.116, 0.745, 0.03);
      K.teil('Steigrohr');
      F.rohr(
        'pe',
        [
          [0, 0, 0.16],
          [0, 0, 0.24],
          [0.12, 0, 0.3],
          [0.2, -0.12, 0.42],
          [0.2, -0.12, 0.53],
          [0.13, -0.12, 0.53],
        ],
        0.016,
        { biege: 0.06 }
      );
      F.rohr(
        'matt',
        [
          [0.09, -0.12, 0.655],
          [0.16, -0.12, 0.655],
          [0.27, -0.12, 0.6],
          [0.28, -0.12, 0.3],
          [0.28, -0.12, 0.03],
        ],
        0.012,
        { biege: 0.09 }
      );
      kugelhahn(F, [0.28, -0.12, 0.45], 'z');
      kauf(K, 'pumpe-hww');
      mat(K, 'Brunnenkopf DN 125', 1);
      mat(K, 'Rückflussverhinderer mit Saugkorb', 1);
      mat(K, 'Panzerschlauch 1 Zoll', 1);
      mat(K, 'Kugelhahn 1 Zoll', 1);
      K.holz('Garten', 'Haube: Pfosten', [6, 6], 0.9, 4);
      K.fl('Garten', 'Lärchenbohlen für Rückwand und Dach', 1.4);
      K.col(-0.42, 0.42, -0.42, 0.28, 0, 1);
      B.top = 1.03;
    }
    mat(K, 'Brunnenabdeckung aus Beton mit Loch', 1);
    mat(K, 'Kies 8/16 um den Brunnen', 0.1, 't');
    B.info = { wasser: { art: 'pumpe', pumpe: art, strahl } };
  }

  // ---------------------------------------------------------------- the pressure station ----------------------------------------------------------------
  function druck(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      gross = o.produkt === 'kessel-80',
      r = gross ? 0.22 : 0.14,
      h = gross ? 0.62 : 0.5,
      zf = 0.14,
      xk = -o.w / 2 + 0.1 + r;
    const n0 = K.P.length;
    K.phase(1);
    K.teil('Platte');
    K.box('platte', -o.w / 2 + 0.03, o.w / 2 - 0.03, -o.d / 2 + 0.03, o.d / 2 - 0.03, -0.02, 0.05, 'x');
    K.teil('Brett');
    for (const s of [-1, 1])
      K.box(
        'moebel',
        s * (o.w / 2 - 0.12) - 0.035,
        s * (o.w / 2 - 0.12) + 0.035,
        -o.d / 2 + 0.05,
        -o.d / 2 + 0.09,
        0.05,
        1.05,
        'z'
      );
    bretterwand(K, -o.w / 2 + 0.04, o.w / 2 - 0.04, -o.d / 2 + 0.09, 0.35, 1.05);
    const yw = -o.d / 2 + 0.114;
    K.phase(2);
    K.teil('Kessel');
    const yk = yw + r + 0.03;
    for (let i = 0; i < 3; i++) {
      const a = PI / 2 + (i * 2 * PI) / 3;
      F.kasten(
        'dunkelblau',
        xk + Math.cos(a) * r * 0.78 - 0.014,
        xk + Math.cos(a) * r * 0.78 + 0.014,
        yk + Math.sin(a) * r * 0.78 - 0.014,
        yk + Math.sin(a) * r * 0.78 + 0.014,
        0.05,
        zf + 0.09,
        0.003
      );
    }
    F.dreh(
      'blau',
      [xk, yk, zf],
      [
        [0, 0],
        [r * 0.5, 0.012],
        [r * 0.82, 0.05],
        [r * 0.97, 0.1],
        [r, 0.13],
        [r, h / 2 - 0.006],
        [r + 0.004, h / 2, 1],
        [r, h / 2 + 0.006, 1],
        [r, h - 0.13],
        [r * 0.97, h - 0.1],
        [r * 0.82, h - 0.05],
        [r * 0.5, h - 0.012],
        [0, h],
      ],
      { seg: 32 }
    );
    F.dreh(
      'schwarz',
      [xk, yk, zf + h - 0.004],
      [
        [0, 0],
        [0.024, 0],
        [0.024, 0.018],
        [0.018, 0.024],
        [0, 0.024],
      ],
      { seg: 14 }
    );
    F.dreh(
      'stahl',
      [xk, yk, 0.09],
      [
        [0, 0],
        [0.017, 0],
        [0.017, 0.055],
        [0, 0.055],
      ],
      { seg: 10 }
    );
    K.teil('Pumpe');
    const xp = o.w / 2 - 0.25,
      zp = 0.78;
    F.kasten('gummi', xp - 0.1, xp + 0.1, yw, yw + 0.02, zp - 0.06, zp + 0.06, 0.004);
    F.dreh(
      'grau',
      [xp - 0.02, yw + 0.07, zp],
      [
        [0, 0],
        [0.036, 0.002],
        [0.044, 0.01],
        [0.044, 0.1],
        [0.04, 0.108],
        [0, 0.11],
      ],
      { ax: 'x', seg: 20 }
    );
    F.kasten('schwarz', xp - 0.1, xp - 0.02, yw + 0.022, yw + 0.118, zp - 0.05, zp + 0.05, 0.012);
    F.kasten('schwarz', xp - 0.08, xp - 0.04, yw + 0.05, yw + 0.09, zp + 0.05, zp + 0.08, 0.006);
    F.rohr(
      'rot',
      [
        [xp - 0.05, yw + 0.06, zp + 0.08],
        [xp - 0.05, yw + 0.05, zp + 0.13],
        [xp + 0.09, yw + 0.012, zp + 0.17],
        [xp + 0.09, yw + 0.012, zp + 0.26],
      ],
      0.0035,
      { biege: 0.03 }
    );
    F.rohr(
      'schwarz',
      [
        [xp - 0.07, yw + 0.06, zp + 0.08],
        [xp - 0.07, yw + 0.04, zp + 0.14],
        [xp + 0.075, yw + 0.012, zp + 0.185],
        [xp + 0.075, yw + 0.012, zp + 0.26],
      ],
      0.0035,
      { biege: 0.03 }
    );
    K.teil('Leitung');
    const ys = yw + 0.055,
      z1 = 0.62;
    F.rohr(
      'kupfer',
      [
        [-o.w / 2 + 0.05, ys, 0.05],
        [-o.w / 2 + 0.05, ys, z1 + 0.24],
        [xp - 0.16, ys, z1 + 0.24],
        [xp - 0.16, ys, zp],
        [xp - 0.1, ys, zp],
      ],
      0.009,
      { biege: 0.03 }
    );
    F.rohr(
      'kupfer',
      [
        [xp - 0.03, ys + 0.03, zp - 0.04],
        [xp - 0.03, ys + 0.03, z1 - 0.1],
        [xk + r + 0.05, ys + 0.03, z1 - 0.1],
        [xk + r + 0.05, yk, 0.1],
        [xk, yk, 0.1],
      ],
      0.009,
      { biege: 0.035 }
    );
    F.rohr(
      'kupfer',
      [
        [xp - 0.03, ys + 0.03, z1 - 0.1],
        [o.w / 2 - 0.07, ys + 0.03, z1 - 0.1],
        [o.w / 2 - 0.07, ys + 0.03, 0.05],
      ],
      0.009,
      { biege: 0.03 }
    );
    K.teil('Armatur');
    F.dreh(
      'messing',
      [xp - 0.03, ys + 0.03, z1 - 0.125],
      [
        [0, 0],
        [0.015, 0],
        [0.015, 0.05],
        [0, 0.05],
      ],
      { seg: 10 }
    );
    F.kasten('grau', xp + 0.03, xp + 0.1, ys + 0.01, ys + 0.06, z1 - 0.085, z1 - 0.02, 0.006); // the pressure switch
    uhr(F, xp - 0.03, ys + 0.034, z1 - 0.01, 0.034);
    kugelhahn(F, [o.w / 2 - 0.07, ys + 0.03, 0.34], 'z');
    kugelhahn(F, [-o.w / 2 + 0.05, ys, 0.34], 'z', 'blau');
    F.dreh(
      'messing',
      [xk + r + 0.05, ys + 0.03, z1 - 0.09],
      [
        [0, 0],
        [0.012, 0],
        [0.012, 0.03],
        [0.018, 0.034],
        [0.018, 0.05],
        [0.012, 0.056],
        [0, 0.056],
      ],
      { seg: 10 }
    ); // safety valve
    F.bild('pfeil', [(xk + r + xp) / 2, yw + 0.0005, z1 + 0.05], 0.12, 0.03);
    kauf(K, o.produkt);
    kauf(K, 'pumpe-druck');
    mat(K, 'Druckschalter 1,5 bis 3 bar', 1);
    mat(K, 'Manometer 0 bis 6 bar', 1);
    mat(K, 'Sicherheitsventil 6 bar', 1);
    mat(K, 'Kugelhahn ¾ Zoll', 2);
    mat(K, 'Kupferrohr 15 mm', 4, 'm');
    mat(K, 'Messing- und Klemmverbinder', 1, 'Satz');
    K.fl('Garten', 'Lärchenbohlen für die Rückwand', o.w * 0.75);
    spiegel(K, F, n0);
    K.col(-o.w / 2, o.w / 2, -o.d / 2, o.d / 2 - 0.05, 0, 1.05);
    B.top = 1.06;
    B.info = { wasser: { art: 'druck', l: P[o.produkt].w.l } };
  }

  // ---------------------------------------------------------------- the filter wall ----------------------------------------------------------------
  const FILTER = {
    garten: ['sieb'],
    eisen: ['sieb', 'eisen'],
    klein: ['sieb', 'fein', 'kohle', 'uf'],
    trink: ['sieb', 'fein', 'kohle', 'uf', 'uv'],
    voll: ['sieb', 'eisen', 'fein', 'kohle', 'uf', 'uv'],
    osmose: ['sieb', 'eisen', 'fein', 'kohle', 'osmose', 'uv'],
  };
  const BREIT = { sieb: 0.2, eisen: 0.42, fein: 0.18, kohle: 0.18, uf: 0.22, osmose: 0.36, uv: 0.24 };
  const breite = L => Math.round((L.reduce((s, k) => s + BREIT[k], 0) + 0.42) * 10) / 10;
  function filter(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      L = FILTER[o.stufen] || FILTER.trink,
      hw = o.w / 2,
      hd = o.d / 2,
      frei = o.platz !== 'haus',
      yb = -hd + 0.12, // the front of the back wall
      zr = 1.34; // the pipe that joins the stages
    const n0 = K.P.length;
    K.phase(1);
    K.teil('Platte');
    const np = Math.max(2, Math.round(o.w / 0.5));
    for (let i = 0; i < np; i++)
      K.box(
        'platte',
        -hw + (i * o.w) / np + 0.004,
        -hw + ((i + 1) * o.w) / np - 0.004,
        -hd,
        hd - 0.02,
        -0.03,
        0.03 + 0.003 * rnd(i, 3),
        'x'
      );
    K.phase(2);
    K.teil('Pfosten');
    for (const s of [-1, 1])
      K.box(
        'moebel',
        s * (hw - 0.09) - 0.04,
        s * (hw - 0.09) + 0.04,
        -hd + 0.016,
        -hd + 0.096,
        0.03,
        frei ? 2.06 : 1.8,
        'z'
      );
    K.teil('Wandbrett');
    bretterwand(K, -hw + 0.03, hw - 0.03, -hd + 0.096, 0.42, 1.8);
    if (frei) schutzdach(K, -hw - 0.08, hw + 0.08, -hd - 0.06, hd + 0.1, 1.94, 2.07);
    K.phase(3);
    K.teil('Leitung');
    const yr = yb + 0.085;
    F.rohr(
      'kupfer',
      [
        [-hw + 0.1, yr, 0.03],
        [-hw + 0.1, yr, zr],
        [-hw + 0.24, yr, zr],
      ],
      0.011,
      { biege: 0.035 }
    );
    kugelhahn(F, [-hw + 0.1, yr, 0.62], 'z', 'blau');
    F.bild('pfeil', [-hw + 0.17, yb + 0.0006, zr + 0.09], 0.12, 0.03);
    let x = -hw + 0.21;
    const kopf = (xm, f, r = 0.062) => {
      // the head of a filter: a cap with its two sockets
      F.dreh(
        f,
        [xm, yr, zr - 0.036],
        [
          [r * 0.86, -0.03],
          [r, -0.028],
          [r, 0.03],
          [r * 0.94, 0.044],
          [r * 0.5, 0.054],
          [0, 0.056],
        ],
        { seg: 24 }
      );
      F.rohr(
        f,
        [
          [xm - r - 0.018, yr, zr],
          [xm + r + 0.018, yr, zr],
        ],
        0.019,
        { seg: 12 }
      );
      F.dreh(
        'rot',
        [xm, yr, zr + 0.018],
        [
          [0, 0],
          [0.009, 0],
          [0.009, 0.008],
          [0, 0.01],
        ],
        { seg: 10 }
      ); // the button that lets the air out
      F.kasten('anthrazit', xm - 0.045, xm + 0.045, yb, yr - r * 0.7, zr - 0.02, zr + 0.035, 0.004);
    };
    const kanne_ = (xm, lang, r = 0.052) => {
      // its bowl: clear, one sees the candle and what it has caught
      F.m = 'vsw_klar';
      F.dreh(
        'hellblau',
        [xm, yr, zr - 0.066 - lang],
        [
          [0, 0],
          [r * 0.7, 0.004],
          [r * 0.95, 0.02],
          [r, 0.045],
          [r, lang],
        ],
        { seg: 24 }
      );
      F.m = 'vsw';
      F.ring('dunkelblau', [xm, yr, zr - 0.075], r + 0.006, 0.009, { seg: 24 });
    };
    const bez = (xm, k, z) => F.bild('l-' + k, [xm, yb + 0.0007, z], 0.11, 0.055);
    let xe = x;
    L.forEach((k, i) => {
      const xm = x + BREIT[k] / 2;
      K.teil('Stufe', String(i + 1));
      if (k === 'sieb') {
        kopf(xm, 'messing', 0.045);
        F.m = 'vsw_klar';
        F.dreh(
          'hellblau',
          [xm, yr, zr - 0.066 - 0.13],
          [
            [0, 0.012],
            [0.03, 0.014],
            [0.038, 0.03],
            [0.038, 0.13],
          ],
          { seg: 20 }
        );
        F.m = 'vsw';
        F.dreh(
          'edelstahl',
          [xm, yr, zr - 0.185],
          [
            [0, 0],
            [0.022, 0],
            [0.022, 0.12],
            [0, 0.12],
          ],
          { seg: 18 }
        );
        F.dreh(
          'sand',
          [xm, yr, zr - 0.183],
          [
            [0, 0],
            [0.034, 0],
            [0.03, 0.014],
            [0.022, 0.018],
          ],
          { seg: 16 }
        );
        F.dreh(
          'messing',
          [xm, yr, zr - 0.225],
          [
            [0, 0],
            [0.012, 0],
            [0.012, 0.03],
            [0.02, 0.034],
            [0, 0.045],
          ],
          { seg: 12 }
        );
        kugelhahn(F, [xm, yr, zr - 0.252], 'z', 'schwarz', 0.011);
        uhr(F, xm, yr + 0.05, zr + 0.105, 0.032);
        bez(xm, k, 1.68);
      } else if (k === 'eisen') {
        const rk = 0.13,
          yk = yb + 0.16,
          hk = 1.13;
        F.dreh(
          'schwarz',
          [xm, yk, 0.03],
          [
            [0, 0],
            [rk + 0.012, 0],
            [rk + 0.012, 0.05],
            [rk, 0.1, 1],
            [rk * 0.98, 0.1],
          ],
          { seg: 26 }
        );
        F.dreh(
          'peblau',
          [xm, yk, 0.13],
          [
            [rk, 0],
            [rk, hk - 0.19],
            [rk * 0.96, hk - 0.13],
            [rk * 0.8, hk - 0.07],
            [rk * 0.5, hk - 0.035],
            [0.05, hk - 0.025],
            [0.05, hk],
          ],
          { seg: 30 }
        );
        // the head with its valve: a dark block, a display, three sockets
        F.kasten('anthrazit', xm - 0.075, xm + 0.075, yk - 0.07, yk + 0.085, 0.13 + hk, 0.13 + hk + 0.155, 0.014);
        F.bild('steuer', [xm, yk + 0.0855, 0.13 + hk + 0.09], 0.12, 0.06);
        F.rohr(
          'matt',
          [
            [xm - 0.19, yr, zr],
            [xm - 0.12, yr, zr],
            [xm - 0.07, yk - 0.03, zr],
          ],
          0.013,
          { biege: 0.04 }
        );
        F.rohr(
          'matt',
          [
            [xm + 0.07, yk - 0.03, zr],
            [xm + 0.12, yr, zr],
            [xm + 0.2, yr, zr],
          ],
          0.013,
          { biege: 0.04 }
        );
        F.rohr(
          'grau',
          [
            [xm + 0.05, yk + 0.06, 0.13 + hk + 0.02],
            [xm + 0.17, yk + 0.09, 0.13 + hk - 0.06],
            [xm + 0.17, yk + 0.09, 0.03],
          ],
          0.008,
          { biege: 0.08 }
        ); // the drain of its rinsing
        F.bild('l-eisen', [xm, yk + rk + 0.001, 0.86], 0.13, 0.065);
        bez(xm, k, 1.68);
      } else if (k === 'fein' || k === 'kohle') {
        kopf(xm, 'dunkelblau');
        kanne_(xm, 0.27);
        const f = k === 'fein' ? 'kerze' : 'kohle';
        F.dreh(
          f,
          [xm, yr, zr - 0.322],
          [
            [0, 0],
            [0.032, 0],
            [0.032, 0.25],
            [0, 0.25],
          ],
          { seg: 20 }
        );
        if (k === 'fein') {
          for (let j = 0; j < 9; j++) F.ring('creme', [xm, yr, zr - 0.31 + j * 0.028], 0.0318, 0.0024, { seg: 18 });
          F.dreh(
            'ocker',
            [xm, yr, zr - 0.321],
            [
              [0.0325, 0],
              [0.0328, 0.02],
              [0.0325, 0.07],
            ],
            { seg: 20 }
          ); // what it has caught
        } else
          for (const z of [0, 0.244])
            F.dreh(
              'creme',
              [xm, yr, zr - 0.325 + z],
              [
                [0, 0],
                [0.034, 0],
                [0.034, 0.01],
                [0, 0.01],
              ],
              { seg: 20 }
            );
        bez(xm, k, 1.68);
      } else if (k === 'uf' && o.stufen === 'klein') {
        // the cheap way: a cartridge of hollow fibres in a bowl like the two before it
        kopf(xm, 'dunkelblau');
        kanne_(xm, 0.27);
        F.zyl('weiss', [xm, yr, zr - 0.322], 0.034, 0.25, { seg: 20 });
        for (const z of [0.012, 0.226]) F.ring('blau', [xm, yr, zr - 0.322 + z], 0.0345, 0.003, { seg: 20 });
        bez(xm, k, 1.68);
      } else if (k === 'uf') {
        const u = 0.45;
        F.dreh(
          'weiss',
          [xm, yr, u],
          [
            [0, 0],
            [0.05, 0],
            [0.054, 0.006],
            [0.054, 0.06],
            [0.047, 0.066, 1],
            [0.047, 1.03],
            [0.054, 1.036, 1],
            [0.054, 1.09],
            [0.05, 1.096],
            [0, 1.1],
          ],
          { seg: 26 }
        );
        for (const z of [0.09, 1.0]) F.ring('edelstahl', [xm, yr, u + z], 0.048, 0.004, { seg: 24 });
        for (const z of [0.72, 1.24])
          F.kasten('anthrazit', xm - 0.04, xm + 0.04, yb, yr - 0.02, z - 0.015, z + 0.015, 0.004);
        F.rohr(
          'matt',
          [
            [xm - 0.11, yr, zr],
            [xm - 0.075, yr, zr],
            [xm - 0.075, yr, u + 0.03],
            [xm - 0.04, yr, u + 0.03],
          ],
          0.011,
          { biege: 0.03 }
        );
        F.rohr(
          'matt',
          [
            [xm + 0.04, yr, u + 1.06],
            [xm + 0.08, yr, u + 1.06],
            [xm + 0.08, yr, zr],
            [xm + 0.11, yr, zr],
          ],
          0.011,
          { biege: 0.03 }
        );
        F.rohr(
          'grau',
          [
            [xm, yr, u + 0.01],
            [xm, yr, 0.03],
          ],
          0.008
        ); // what the rinsing washes off
        F.kasten('anthrazit', xm - 0.03, xm + 0.03, yr + 0.02, yr + 0.075, u - 0.09, u - 0.02, 0.006);
        bez(xm, k, 1.68);
      } else if (k === 'osmose') {
        F.kasten('weiss', xm - 0.15, xm + 0.15, yb, yb + 0.2, 0.86, 1.28, 0.02);
        F.bild('uv', [xm, yb + 0.2006, 1.18], 0.13, 0.065);
        for (const s of [-1, 1]) {
          F.dreh(
            'grau',
            [xm + s * 0.07, yb + 0.2, 0.98],
            [
              [0, 0],
              [0.042, 0],
              [0.042, 0.008],
              [0.038, 0.014],
              [0, 0.014],
            ],
            { ax: 'y', seg: 22 }
          );
          F.kasten(
            'hellblau',
            xm + s * 0.07 - 0.005,
            xm + s * 0.07 + 0.005,
            yb + 0.213,
            yb + 0.222,
            0.945,
            1.015,
            0.002
          );
        }
        F.rohr(
          'hellblau',
          [
            [xm - 0.18, yr, zr],
            [xm - 0.1, yr, zr],
            [xm - 0.1, yr, 1.27],
          ],
          0.007,
          { biege: 0.03 }
        );
        F.rohr(
          'hellblau',
          [
            [xm + 0.1, yr, 1.27],
            [xm + 0.1, yr, zr],
            [xm + 0.18, yr, zr],
          ],
          0.007,
          { biege: 0.03 }
        );
        F.rohr(
          'grau',
          [
            [xm, yb + 0.1, 0.87],
            [xm, yb + 0.1, 0.03],
          ],
          0.007
        );
        bez(xm, k, 1.68);
      } else if (k === 'uv') {
        const u = 0.7;
        F.dreh(
          'edelstahl',
          [xm, yr, u],
          [
            [0, 0],
            [0.03, 0],
            [0.04, 0.006],
            [0.04, 0.55],
            [0.03, 0.556],
            [0.03, 0.57, 1],
            [0, 0.57],
          ],
          { seg: 24 }
        );
        F.dreh(
          'schwarz',
          [xm, yr, u + 0.565],
          [
            [0.031, 0],
            [0.033, 0.004],
            [0.031, 0.04],
            [0.02, 0.05],
            [0, 0.05],
          ],
          { seg: 20 }
        );
        F.dreh(
          'leuchtblau',
          [xm, yr + 0.037, u + 0.34],
          [
            [0, 0],
            [0.011, 0],
            [0.011, 0.008],
            [0, 0.009],
          ],
          { ax: 'y', seg: 14 }
        ); // the window: it glows as long as the lamp burns
        F.ring('chrom', [xm, yr + 0.045, u + 0.34], 0.0125, 0.0028, { ax: 'y', seg: 16 });
        F.rohr(
          'matt',
          [
            [xm - 0.12, yr, zr],
            [xm - 0.075, yr, zr],
            [xm - 0.075, yr, u + 0.05],
            [xm - 0.035, yr, u + 0.05],
          ],
          0.011,
          { biege: 0.03 }
        );
        F.rohr(
          'matt',
          [
            [xm + 0.035, yr, u + 0.5],
            [xm + 0.075, yr, u + 0.5],
            [xm + 0.075, yr, zr],
            [xm + 0.12, yr, zr],
          ],
          0.011,
          { biege: 0.025 }
        );
        F.kasten('weiss', xm - 0.07, xm + 0.07, yb, yb + 0.05, 1.47, 1.6, 0.01);
        F.bild('uv', [xm, yb + 0.0506, 1.535], 0.11, 0.055);
        F.rohr(
          'schwarz',
          [
            [xm, yb + 0.025, 1.47],
            [xm, yr, 1.4],
            [xm, yr, u + 0.61],
          ],
          0.004,
          { biege: 0.04 }
        );
        F.kasten('anthrazit', xm - 0.03, xm + 0.03, yb, yr - 0.02, u + 0.27, u + 0.3, 0.004);
        bez(xm, k, 1.68);
      }
      // the short pipe to the next one
      const xn = x + BREIT[k];
      if (k !== 'eisen')
        F.rohr(
          'kupfer',
          [
            [xn - 0.045, yr, zr],
            [xn + (i + 1 < L.length ? 0.045 : 0.02), yr, zr],
          ],
          0.011
        );
      x = xe = xn;
    });
    K.teil('Zapfstelle');
    const xz = hw - 0.12,
      trink = L.includes('uf') || L.includes('uv');
    F.rohr(
      'kupfer',
      [
        [xe, yr, zr],
        [xz + 0.045, yr, zr],
        [xz + 0.045, yr, 0.03],
      ],
      0.011,
      { biege: 0.03 }
    );
    kugelhahn(F, [xz + 0.045, yr, 0.62], 'z');
    F.dreh(
      'messing',
      [xz + 0.045, yr, 1.02],
      [
        [0, -0.02],
        [0.016, -0.02],
        [0.016, 0.02],
        [0, 0.02],
      ],
      { seg: 10 }
    );
    hahn(F, [xz + 0.045, yr + 0.006, 1.02], trink ? { f: 'chrom', g: 'blau' } : {});
    F.bild(trink ? 'trink' : 'keintrink', [xz + 0.02, yb + 0.0008, 1.66], 0.15, 0.1125);
    if (trink) {
      K.teil('Bord');
      K.box('moebel', xz - 0.07, xz + 0.11, yb, yb + 0.23, 0.76, 0.782, 'x');
      F.m = 'vsw_klar';
      F.dreh(
        'hellblau',
        [xz + 0.045, yr + 0.112, 0.782],
        [
          [0, 0.004],
          [0.026, 0.004],
          [0.027, 0],
          [0.033, 0.11],
          [0.031, 0.11],
          [0.0255, 0.01],
          [0, 0.01],
        ],
        { seg: 18 }
      );
      F.m = 'vsw';
    }
    // what stands in the list
    const n = k => L.includes(k);
    if (n('sieb')) mat(K, 'Rückspülfilter 100 µm mit Manometer', 1);
    if (n('eisen')) kauf(K, 'filter-eisen');
    if (n('fein')) kauf(K, 'filter-drei');
    if (n('uf')) kauf(K, o.stufen === 'klein' ? 'filter-keim' : 'filter-uf');
    if (n('osmose')) kauf(K, 'filter-osmose');
    if (n('uv')) kauf(K, n('uf') ? 'filter-uv-led' : 'filter-uv');
    mat(K, 'Kugelhahn ¾ Zoll', 2);
    mat(K, 'Probehahn zum Abflammen', 1);
    mat(K, 'Kupferrohr 15 mm', Math.ceil(o.w + 3), 'm');
    mat(K, 'Messing- und Klemmverbinder', 1, 'Satz');
    K.holz('Garten', 'Filterwand: Pfosten', [8, 8], frei ? 2.1 : 1.8, 2);
    K.fl('Garten', 'Lärchenbohlen für Wand und Dach', o.w * (frei ? 2.1 : 1.4));
    K.fl('Garten', 'Natursteinplatten unter der Filterwand', o.w * o.d);
    spiegel(K, F, n0);
    K.col(-hw, hw, -hd, yb + (L.includes('eisen') ? 0.3 : 0.2), 0, 1.9);
    B.top = frei ? 2.12 : 1.8;
    B.info = { wasser: { art: 'filter', stufen: L, trink } };
  }

  // ---------------------------------------------------------------- the filter on the table ----------------------------------------------------------------
  function tischfilter(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2 - 0.02,
      hd = o.d / 2 - 0.02,
      zt = 0.74;
    K.phase(1);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        K.teil('Bein', `${sx}${sy}`);
        K.box(
          'moebel',
          sx * (hw - 0.05) - 0.025,
          sx * (hw - 0.05) + 0.025,
          sy * (hd - 0.05) - 0.025,
          sy * (hd - 0.05) + 0.025,
          0,
          zt - 0.028,
          'z'
        );
      }
    K.teil('Zarge');
    for (const s of [-1, 1]) {
      K.box(
        'moebel',
        -hw + 0.075,
        hw - 0.075,
        s * (hd - 0.05) - 0.011,
        s * (hd - 0.05) + 0.011,
        zt - 0.11,
        zt - 0.028,
        'x'
      );
      K.box(
        'moebel',
        s * (hw - 0.05) - 0.011,
        s * (hw - 0.05) + 0.011,
        -hd + 0.075,
        hd - 0.075,
        zt - 0.11,
        zt - 0.028,
        'y'
      );
    }
    K.phase(2);
    K.teil('Tischplatte');
    const n = 5;
    for (let i = 0; i < n; i++)
      K.box(
        'moebel',
        -hw,
        hw,
        -hd + (i * 2 * hd) / n + 0.002,
        -hd + ((i + 1) * 2 * hd) / n - 0.002,
        zt - 0.028,
        zt,
        'x'
      );
    K.phase(3);
    K.teil('Filter');
    const xf = -0.08,
      zf = zt + 0.05;
    // three feet, the lower vessel, the upper one with its candles inside, the lid
    for (let i = 0; i < 3; i++)
      F.dreh(
        'edelstahl',
        [xf + Math.cos(i * 2.094 + 0.5) * 0.09, -0.04 + Math.sin(i * 2.094 + 0.5) * 0.09, zt],
        [
          [0, 0],
          [0.009, 0],
          [0.007, 0.055],
          [0, 0.055],
        ],
        { seg: 8 }
      );
    const t = 0.108;
    F.dreh(
      'edelstahl',
      [xf, -0.04, zf],
      [
        [0, 0],
        [t - 0.008, 0],
        [t, 0.008],
        [t, 0.225],
        [t + 0.004, 0.229],
        [t + 0.004, 0.237],
        [t, 0.241],
        [t, 0.452],
        [t + 0.004, 0.456],
        [t + 0.004, 0.464, 1],
        [t - 0.004, 0.47],
        [t * 0.7, 0.492],
        [t * 0.3, 0.503],
        [0, 0.505],
      ],
      { seg: 32 }
    );
    F.dreh(
      'schwarz',
      [xf, -0.04, zf + 0.503],
      [
        [0.006, 0],
        [0.007, 0.01],
        [0.016, 0.018],
        [0.016, 0.028],
        [0.008, 0.034],
        [0, 0.035],
      ],
      { seg: 16 }
    );
    hahn(F, [xf, t - 0.045, zf + 0.045], { f: 'chrom', g: 'schwarz' });
    K.teil('Glas');
    F.m = 'vsw_klar';
    F.dreh(
      'hellblau',
      [xf, 0.17, zt],
      [
        [0, 0.004],
        [0.026, 0.004],
        [0.027, 0],
        [0.033, 0.075],
        [0.031, 0.075],
        [0.0255, 0.01],
        [0, 0.01],
      ],
      { seg: 18 }
    );
    F.dreh(
      'hellblau',
      [0.17, 0.02, zt],
      [
        [0, 0.004],
        [0.05, 0.004],
        [0.052, 0],
        [0.056, 0.05],
        [0.05, 0.13],
        [0.032, 0.18],
        [0.03, 0.21],
        [0.036, 0.235],
        [0.034, 0.235],
        [0.028, 0.21],
        [0.03, 0.18],
        [0.048, 0.13],
        [0.053, 0.05],
        [0.049, 0.01],
        [0, 0.01],
      ],
      { seg: 22 }
    );
    F.dreh(
      'hellblau',
      [0.17, 0.02, zt + 0.12],
      [
        [0.049, 0],
        [0, 0.0005],
      ],
      { seg: 20 }
    );
    F.m = 'vsw';
    kauf(K, 'tischfilter');
    K.holz('Garten', 'Tischchen: Beine', [5, 5], 0.72, 4);
    K.holz('Garten', 'Tischchen: Zarge und Platte', [10, 2.8], o.w, 7);
    K.col(-hw, hw, -hd, hd, 0, zt);
    B.top = zf + 0.54;
    B.info = { wasser: { art: 'filter', stufen: ['tisch'] } };
  }

  // ---------------------------------------------------------------- tanks ----------------------------------------------------------------
  function hausTank(K, T0, o, B) {
    // half round, its flat side to the wall
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2;
    K.phase(1);
    K.teil('Unterlage');
    K.box('moebel', -hw, hw, -hd, hd, 0, 0.04, 'x');
    K.phase(2);
    K.teil('Tank');
    F.kasten('tank', -hw + 0.02, hw - 0.02, -hd + 0.015, hd - 0.02, 0.04, 0.77, 0.07);
    for (const z of [0.24, 0.42, 0.6])
      F.kasten('tank', -hw + 0.012, hw - 0.012, -hd + 0.01, hd - 0.012, z - 0.022, z + 0.022, 0.02);
    F.dreh(
      'schwarz',
      [0, 0, 0.765],
      [
        [0.112, 0],
        [0.112, 0.03],
        [0.106, 0.04],
        [0.09, 0.046],
        [0, 0.046],
      ],
      { seg: 28 }
    );
    for (let i = 0; i < 12; i++)
      F.kasten(
        'schwarz',
        Math.cos((i * PI) / 6) * 0.112 - 0.006,
        Math.cos((i * PI) / 6) * 0.112 + 0.006,
        Math.sin((i * PI) / 6) * 0.112 - 0.006,
        Math.sin((i * PI) / 6) * 0.112 + 0.006,
        0.768,
        0.796,
        0.002
      );
    F.bild('skala', [hw - 0.12, hd - 0.0085, 0.42], 0.05, 0.5);
    K.phase(3);
    K.teil('Anschluss');
    F.dreh(
      'messing',
      [-hw + 0.17, hd - 0.02, 0.12],
      [
        [0, 0],
        [0.026, 0],
        [0.026, 0.012],
        [0.016, 0.014],
        [0.016, 0.045],
        [0, 0.045],
      ],
      { ax: 'y', seg: 12 }
    );
    kugelhahn(F, [-hw + 0.17, hd + 0.05, 0.12], 'x');
    F.rohr(
      'kupfer',
      [
        [-hw + 0.14, hd + 0.05, 0.12],
        [-hw + 0.05, hd + 0.05, 0.12],
        [-hw + 0.05, hd + 0.05, 0.02],
      ],
      0.009,
      { biege: 0.025 }
    );
    F.rohr(
      'kupfer',
      [
        [-hw + 0.17, hd + 0.02, 0.12],
        [-hw + 0.17, hd + 0.05, 0.12],
      ],
      0.012
    );
    F.rohr(
      'kupfer',
      [
        [hw - 0.1, -hd - 0.03, 0.02],
        [hw - 0.1, -hd - 0.03, 0.84],
        [hw - 0.1, -hd + 0.12, 0.84],
        [hw - 0.1, -hd + 0.12, 0.765],
      ],
      0.009,
      { biege: 0.03 }
    );
    F.rohr(
      'grau',
      [
        [-hw + 0.03, -0.05, 0.71],
        [-hw - 0.03, -0.05, 0.71],
        [-hw - 0.03, -0.05, 0.02],
      ],
      0.013,
      { biege: 0.03 }
    ); // the overflow
    kauf(K, 'tank-300');
    mat(K, 'Kugelhahn ¾ Zoll', 1);
    mat(K, 'Messing- und Klemmverbinder', 1, 'Satz');
    K.fl('Garten', 'Lärchenbohlen als Unterlage', o.w * o.d);
    K.col(-hw, hw, -hd, hd, 0, 0.8);
    B.top = 0.82;
    B.info = { wasser: { art: 'tank', l: P['tank-300'].w.l } };
  }
  // the tank in the ground: what one sees is a green lid in the lawn and the vent; the rest is drawn, too, for the one who watches it being set
  function erdTank(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      q = P[o.produkt].w,
      [l, b, h] = q.m,
      decke = 0.8, // of earth over its shoulders
      zo = -decke,
      zu = zo - (h - 0.12);
    K.phase(2);
    K.teil('Tank');
    F.kasten('tank', -l / 2, l / 2, -b / 2, b / 2, zu, zo, 0.16);
    const nr = Math.round(l / 0.34);
    for (let i = 1; i < nr; i++) {
      const x = -l / 2 + (i * l) / nr;
      F.kasten('tank', x - 0.05, x + 0.05, -b / 2 - 0.025, b / 2 + 0.025, zu - 0.012, zo + 0.025, 0.05);
    }
    K.teil('Dom');
    F.dreh(
      'tank',
      [0, 0, zo],
      [
        [0.36, -0.02],
        [0.36, 0.09],
        [0.33, 0.11, 1],
        [0.325, 0.12],
        [0.325, decke - 0.02],
        [0.3, decke - 0.02],
      ],
      { seg: 32 }
    );
    K.teil('Leitung');
    F.rohr(
      'grau',
      [
        [-l / 2 - 0.1, 0, -0.62],
        [-0.32, 0, -0.62],
      ],
      0.05,
      { seg: 12 }
    );
    F.rohr(
      'pe',
      [
        [0.32, 0, -1],
        [l / 2 + 0.1, 0, -1],
      ],
      0.016
    );
    K.phase(3);
    K.teil('Deckel');
    F.dreh(
      'gruen',
      [0, 0, -0.01],
      [
        [0, 0],
        [0.365, 0],
        [0.37, 0.008],
        [0.37, 0.034],
        [0.355, 0.046],
        [0.3, 0.05],
        [0, 0.056],
      ],
      { seg: 36 }
    );
    F.bild('deckel', [0, 0, 0.0475], 0.4, 0.4, { n: 'o' });
    for (const a of [0.4, 2.5, 4.6])
      F.dreh(
        'stahl',
        [Math.cos(a) * 0.325, Math.sin(a) * 0.325, 0.036],
        [
          [0, 0],
          [0.012, 0],
          [0.012, 0.01],
          [0, 0.011],
        ],
        { seg: 6 }
      );
    K.teil('Lüfter');
    F.dreh(
      'grau',
      [0.5, -0.14, -0.7],
      [
        [0.0375, 0],
        [0.0375, 1.12],
        [0.03, 1.12],
      ],
      { seg: 14 }
    );
    F.dreh(
      'grau',
      [0.5, -0.14, 0.4],
      [
        [0.034, 0],
        [0.066, 0.004],
        [0.068, 0.03],
        [0.05, 0.052],
        [0, 0.062],
      ],
      { seg: 18 }
    );
    K.teil('Randstein');
    for (let k = 0; k < 15; k++) {
      const a = ((k + (rnd(k, 31) - 0.5) * 0.4) / 15) * 2 * PI,
        s = 0.05 + 0.03 * rnd(k, 32);
      K.ball(
        ['w_stein1', 'w_stein2', 'w_stein3'][k % 3],
        [Math.cos(a) * 0.45, Math.sin(a) * 0.45, s * 0.25],
        s,
        0.6,
        1,
        { knorrig: 700 + k, s: [1.1 + rnd(k, 33) * 0.4, 0.9], rot: a + 1.57 }
      );
    }
    kauf(K, o.produkt);
    mat(K, 'Tankkopf mit Schlauch und Schwimmer', 1);
    mat(K, 'Lüftungsrohr DN 75', 1.5, 'm');
    mat(K, 'Kies 8/16 für das Bett', Math.round(l * b * 0.12 * 1.7 * 10) / 10, 't');
    K.col(0.42, 0.58, -0.22, -0.06, 0, 0.5);
    B.top = 0.5;
    B.bare = false;
    B.bareL = [[-0.42, 0.42, -0.42, 0.42]];
    B.info = {
      wasser: {
        art: 'tank',
        l: q.l,
        aushub: Math.round((l + 0.9) * (b + 0.9) * (decke + h) * 10) / 10,
        tief: Math.round((decke + h + 0.12) * 100) / 100,
      },
    };
  }
  // a used tank of 1000 litres in its cage: what transport firms give away. A dark cover keeps the light out, else the water turns green
  function gitterTank(K, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      z0 = 0.2,
      zp = z0 + 0.14, // the pallet's top
      h = zp + 1.0;
    K.phase(1);
    K.teil('Sockelstein');
    for (const x of [-hw + 0.12, 0, hw - 0.12])
      for (const e of [-1, 1])
        F.kasten('beton', x - 0.1, x + 0.1, e > 0 ? 0.004 : -hd + 0.03, e > 0 ? hd - 0.03 : -0.004, 0, z0, 0.01);
    K.phase(2);
    K.teil('Palette');
    for (const y of [-hd + 0.05, 0, hd - 0.05]) {
      K.box('kiste', -hw, hw, y - 0.05, y + 0.05, z0, z0 + 0.022, 'x');
      for (const x of [-hw + 0.08, 0, hw - 0.08])
        K.box('kiste', x - 0.07, x + 0.07, y - 0.05, y + 0.05, z0 + 0.022, zp - 0.04, 'x');
    }
    for (const x of [-hw + 0.08, 0, hw - 0.08]) K.box('kiste', x - 0.07, x + 0.07, -hd, hd, zp - 0.04, zp - 0.022, 'y');
    for (let i = 0; i < 7; i++) {
      const y = -hd + 0.055 + (i * (o.d - 0.11)) / 6;
      K.box('kiste', -hw, hw, y - 0.045, y + 0.045, zp - 0.022, zp, 'x');
    }
    K.teil('Tank');
    F.kasten('weiss', -hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, zp, h - 0.06, 0.07);
    F.dreh('schwarz', [0, 0, h - 0.062], [[0.11, 0], [0.11, 0.03], [0.1, 0.045], [0, 0.047]], { seg: 24 }); // prettier-ignore
    K.teil('Gitter');
    const R = 0.0075,
      ring = z => F.rohr('zink', [[-hw + 0.012, -hd + 0.012, z], [hw - 0.012, -hd + 0.012, z], [hw - 0.012, hd - 0.012, z], [-hw + 0.012, hd - 0.012, z], [-hw + 0.012, -hd + 0.012, z]], R, { biege: 0.06, seg: 6 }); // prettier-ignore
    for (let i = 0; i < 6; i++) ring(zp + 0.03 + i * 0.178);
    for (let i = 0; i < 7; i++) {
      const x = -hw + 0.09 + (i * (o.w - 0.18)) / 6;
      for (const y of [-hd + 0.01, hd - 0.01]) F.rohr('zink', [[x, y, zp], [x, y, h - 0.07]], R, { seg: 6 }); // prettier-ignore
    }
    for (let i = 0; i < 5; i++) {
      const y = -hd + 0.1 + (i * (o.d - 0.2)) / 4;
      for (const x of [-hw + 0.01, hw - 0.01]) F.rohr('zink', [[x, y, zp], [x, y, h - 0.07]], R, { seg: 6 }); // prettier-ignore
    }
    for (const y of [-0.24, 0.24]) F.rohr('zink', [[-hw + 0.012, y, h - 0.07], [-hw + 0.04, y, h - 0.03], [hw - 0.04, y, h - 0.03], [hw - 0.012, y, h - 0.07]], R, { biege: 0.03, seg: 6 }); // prettier-ignore
    K.teil('Hülle');
    // dark cloth over the upper two thirds, its lower edge a little uneven
    F.kasten('tank', -hw - 0.004, hw + 0.004, -hd - 0.004, hd + 0.004, zp + 0.36, h - 0.012, 0.035);
    K.phase(3);
    K.teil('Zulauf');
    const xr = hw - 0.1,
      yr = -hd - 0.06;
    F.dreh('zink', [xr, yr, 0.02], [[0.04, 0], [0.04, 1.98], [0.036, 1.98]], { seg: 16 }); // prettier-ignore
    F.dreh('grau', [xr, yr, h - 0.02], [[0.04, 0], [0.056, 0.006], [0.056, 0.15], [0.04, 0.156]], { seg: 18 }); // prettier-ignore
    F.rohr('grau', [[xr, yr, h + 0.06], [xr - 0.13, yr, h + 0.07], [xr - 0.2, -hd + 0.16, h + 0.08], [xr - 0.2, -hd + 0.2, h - 0.03]], 0.016, { biege: 0.05 }); // prettier-ignore
    for (const z of [0.6, 1.8]) {
      F.ring('zink', [xr, yr, z], 0.041, 0.005, { seg: 16 });
      F.kasten('zink', xr - 0.006, xr + 0.006, yr + 0.03, yr + 0.052, z - 0.012, z + 0.012, 0.002);
    }
    K.teil('Rohrhalter');
    K.box('moebel', xr - 0.035, xr + 0.035, yr + 0.05, yr + 0.058, 0, 1.96, 'z');
    K.teil('Hahn');
    // the outlet low in the middle: a black valve with its red lever, a brass tap screwed to it
    F.dreh('schwarz', [0, hd - 0.05, zp + 0.09], [[0, 0], [0.05, 0], [0.05, 0.05], [0.036, 0.055], [0.036, 0.11], [0, 0.112]], { ax: 'y', seg: 18 }); // prettier-ignore
    F.kasten('rot', -0.012, 0.012, hd - 0.005, hd + 0.035, zp + 0.13, zp + 0.2, 0.004);
    hahn(F, [0, hd + 0.06, zp + 0.09]);
    F.bild('keintrink', [0.32, hd + 0.0046, zp + 0.62], 0.12, 0.09);
    kanne(K, F, 0, hd + 0.21, 0, -1);
    kauf(K, 'ibc');
    kauf(K, 'regendieb');
    mat(K, 'Lichtdichte Hülle für den Gitterbehälter', 1);
    mat(K, 'Auslaufhahn für den Gitterbehälter', 1);
    mat(K, 'Hinweisschild „Kein Trinkwasser“', 1);
    mat(K, 'Betonsteine als Sockel', 6);
    K.col(-hw, hw, -hd - 0.06, hd, 0, h);
    B.top = 2.0;
    B.info = { wasser: { art: 'regen', l: 1000, strahl: { p: [0, hd + 0.168, zp + 0.015], bis: 0.24, art: 'regen' } } };
  }
  function regenTank(K, T0, o, B) {
    if (o.bauart === 'gitter') return gitterTank(K, o, B);
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      h = o.h,
      z0 = 0.34;
    K.phase(1);
    K.teil('Sockelstein');
    for (const x of [-hw + 0.14, 0, hw - 0.14])
      F.kasten('beton', x - 0.1, x + 0.1, -hd + 0.03, hd - 0.03, 0, z0 - 0.045, 0.01);
    K.teil('Bohle');
    for (const y of [-hd + 0.14, 0, hd - 0.14])
      K.box('moebel', -hw + 0.01, hw - 0.01, y - 0.09, y + 0.09, z0 - 0.045, z0, 'x');
    K.phase(2);
    K.teil('Tank');
    // behind larch laths: one sees wood, not plastic
    F.kasten('tank', -hw + 0.05, hw - 0.05, -hd + 0.05, hd - 0.06, z0, h - 0.03, 0.05);
    F.dreh(
      'schwarz',
      [0, 0, h - 0.035],
      [
        [0.1, 0],
        [0.1, 0.03],
        [0.092, 0.04],
        [0, 0.042],
      ],
      { seg: 24 }
    );
    K.teil('Verkleidung');
    const n = Math.round((2 * hw - 0.02) / 0.075);
    for (let i = 0; i < n; i++) {
      const x = -hw + 0.02 + ((i + 0.5) * (2 * hw - 0.04)) / n;
      if (Math.abs(x) < 0.05) continue; // the tap comes through here
      K.box('moebel', x - 0.027, x + 0.027, hd - 0.036, hd - 0.014, z0 - 0.02, h - 0.02 + 0.006 * rnd(i, 9), 'z');
    }
    for (const z of [z0 + 0.12, h - 0.14])
      K.box('moebel', -hw + 0.02, hw - 0.02, hd - 0.06, hd - 0.036, z - 0.03, z + 0.03, 'x');
    for (const s of [-1, 1])
      for (let i = 0; i < Math.round(o.d / 0.09); i++)
        K.box(
          'moebel',
          s > 0 ? hw - 0.04 : -hw + 0.018,
          s > 0 ? hw - 0.018 : -hw + 0.04,
          -hd + 0.03 + i * 0.09,
          -hd + 0.095 + i * 0.09,
          z0 - 0.02,
          h - 0.02,
          'z'
        );
    K.phase(3);
    K.teil('Fallrohr');
    const xr = hw - 0.08,
      yr = -hd - 0.02;
    F.dreh(
      'zink',
      [xr, yr, 0.02],
      [
        [0.04, 0],
        [0.04, 1.98],
        [0.036, 1.98],
      ],
      { seg: 16 }
    );
    F.dreh(
      'grau',
      [xr, yr, h - 0.24],
      [
        [0.04, 0],
        [0.056, 0.006],
        [0.056, 0.15],
        [0.04, 0.156],
      ],
      { seg: 18 }
    ); // the diverter with its sieve
    F.rohr(
      'grau',
      [
        [xr, yr, h - 0.16],
        [xr - 0.1, yr, h - 0.15],
        [xr - 0.14, -hd + 0.12, h - 0.1],
        [xr - 0.14, -hd + 0.14, h - 0.04],
      ],
      0.016,
      { biege: 0.05 }
    );
    for (const z of [0.6, 1.7]) {
      F.ring('zink', [xr, yr, z], 0.041, 0.005, { seg: 16 });
      F.kasten('zink', xr - 0.006, xr + 0.006, yr + 0.03, yr + 0.1, z - 0.012, z + 0.012, 0.002);
    }
    K.teil('Rohrhalter');
    K.box('moebel', xr - 0.035, xr + 0.035, yr + 0.055, yr + 0.115, 0, 1.96, 'z');
    K.teil('Hahn');
    F.rohr(
      'messing',
      [
        [0, hd - 0.08, z0 + 0.09],
        [0, hd - 0.015, z0 + 0.09],
      ],
      0.012
    );
    hahn(F, [0, hd - 0.018, z0 + 0.09]);
    F.bild('keintrink', [0, hd - 0.0555, z0 + 0.36], 0.085, 0.064);
    kanne(K, F, 0, hd + 0.14, 0, -1);
    const l = Math.round(((o.w - 0.1) * (o.d - 0.11) * (h - z0 - 0.08) * 1000) / 10) * 10;
    mat(K, 'Regenspeicher aus Kunststoff', l, 'l');
    kauf(K, 'regendieb');
    mat(K, 'Wasserhahn Messing', 1);
    mat(K, 'Hinweisschild „Kein Trinkwasser“', 1);
    mat(K, 'Gießkanne 10 l', 1);
    K.holz('Garten', 'Regenspeicher: Lattenkleid', [5.5, 2.2], h - z0, n + 2 * Math.round(o.d / 0.09));
    K.holz('Garten', 'Regenspeicher: Bohlen', [18, 4.5], o.w, 3);
    K.col(-hw, hw, -hd - 0.05, hd, 0, h);
    B.top = 2.0;
    const strahl = { p: [0, hd + 0.09, z0 + 0.015], bis: 0.04, art: 'regen' };
    B.info = { wasser: { art: 'regen', l, strahl } };
  }

  // ---------------------------------------------------------------- hot water ----------------------------------------------------------------
  const warmArt = o => (o.produkt === 'boiler-15' ? 'elektro' : o.produkt === 'speicher-100' ? 'tauscher' : 'ofen');
  function warmwasser(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      art = warmArt(o),
      hd = o.d / 2,
      hw = o.w / 2;
    K.phase(1);
    K.teil('Platte');
    K.box('platte', -hw, hw, -hd, hd, -0.03, 0.04, 'x');
    if (art === 'ofen') {
      const y = -0.05,
        innen = o.produkt === 'badeofen' ? 'edelstahl' : o.produkt === 'badeofen-bg' ? 'matt' : 'emaille';
      K.phase(2);
      K.teil('Unterofen');
      for (let i = 0; i < 3; i++)
        F.dreh(
          'schwarz',
          [Math.cos(PI / 2 + i * 2.094) * 0.15, y + Math.sin(PI / 2 + i * 2.094) * 0.15, 0.04],
          [
            [0, 0],
            [0.018, 0],
            [0.014, 0.05],
            [0.022, 0.07],
            [0, 0.07],
          ],
          { seg: 10 }
        );
      F.dreh(
        'schwarz',
        [0, y, 0.1],
        [
          [0, 0],
          [0.19, 0],
          [0.198, 0.008],
          [0.198, 0.44],
          [0.19, 0.45],
          [0, 0.452],
        ],
        { seg: 32 }
      );
      F.dreh(
        'anthrazit',
        [0, y, 0.55],
        [
          [0.17, 0],
          [0.205, 0.004],
          [0.205, 0.022],
          [0.17, 0.03],
        ],
        { seg: 32 }
      );
      // the fire door with its hinges, the glow in the slit of the ash door
      F.kasten('anthrazit', -0.085, 0.085, y + 0.17, y + 0.208, 0.3, 0.48, 0.006);
      F.kasten('stahl', 0.05, 0.075, y + 0.206, y + 0.226, 0.37, 0.41, 0.004);
      for (const z of [0.33, 0.45])
        F.dreh(
          'stahl',
          [-0.09, y + 0.2, z - 0.015],
          [
            [0, 0],
            [0.007, 0],
            [0.007, 0.03],
            [0, 0.03],
          ],
          { seg: 8 }
        );
      F.kasten('anthrazit', -0.085, 0.085, y + 0.172, y + 0.206, 0.15, 0.25, 0.005);
      K.box('glut', -0.06, 0.06, y + 0.2, y + 0.2085, 0.235, 0.243, 'x', { cast: false });
      K.teil('Kessel');
      F.dreh(
        innen,
        [0, y, 0.57],
        [
          [0.17, 0],
          [0.18, 0.006],
          [0.18, 0.05],
          [0.184, 0.056],
          [0.184, 0.066],
          [0.18, 0.072],
          [0.18, 0.93],
          [0.184, 0.936],
          [0.184, 0.948],
          [0.178, 0.955],
          [0.12, 0.985],
          [0.064, 0.998],
        ],
        { seg: 36 }
      );
      F.bild('thermo', [0.0, y + 0.1808, 1.32], 0.075, 0.075);
      F.ring('chrom', [0, y + 0.181, 1.32], 0.038, 0.004, { ax: 'y', seg: 22 });
      K.teil('Rauchrohr');
      F.dreh(
        'anthrazit',
        [0, y, 1.55],
        [
          [0.062, 0],
          [0.062, 0.68],
          [0.066, 0.682],
          [0.066, 0.72],
          [0.062, 0.722],
          [0.062, 1.25],
          [0.056, 1.25],
        ],
        { seg: 20 }
      );
      F.dreh(
        'anthrazit',
        [0, y, 2.87],
        [
          [0.115, 0],
          [0.12, 0.004],
          [0.02, 0.06],
          [0, 0.062],
        ],
        { seg: 20 }
      );
      for (let i = 0; i < 3; i++)
        F.kasten(
          'stahl',
          Math.cos(i * 2.094) * 0.066 - 0.008,
          Math.cos(i * 2.094) * 0.066 + 0.008,
          y + Math.sin(i * 2.094) * 0.066 - 0.008,
          y + Math.sin(i * 2.094) * 0.066 + 0.008,
          2.76,
          2.89,
          0.002
        );
      K.phase(3);
      K.teil('Armatur');
      F.rohr(
        'chrom',
        [
          [-0.07, y + 0.18, 0.86],
          [-0.07, y + 0.25, 0.86],
        ],
        0.011
      );
      F.rohr(
        'chrom',
        [
          [0.07, y + 0.18, 0.86],
          [0.07, y + 0.25, 0.86],
        ],
        0.011
      );
      F.rohr(
        'chrom',
        [
          [-0.115, y + 0.25, 0.86],
          [0.115, y + 0.25, 0.86],
        ],
        0.017
      );
      for (const [s, f] of [
        [-1, 'kalt'],
        [1, 'warm'],
      ]) {
        F.dreh(
          'chrom',
          [s * 0.115, y + 0.25, 0.86],
          [
            [0.017, 0],
            [0.026, 0.006],
            [0.026, 0.03],
            [0.02, 0.038],
            [0, 0.04],
          ],
          { ax: [s, 0, 0], seg: 16 }
        );
        F.bild(f, [s * 0.07, y + 0.2672, 0.86], 0.02, 0.02);
      }
      F.rohr(
        'chrom',
        [
          [0, y + 0.25, 0.86],
          [0, y + 0.31, 0.87],
          [0, y + 0.37, 0.82],
        ],
        0.011,
        { biege: 0.04 }
      );
      F.rohr(
        'kupfer',
        [
          [-0.1, y + 0.13, 0.62],
          [-0.26, y + 0.1, 0.62],
          [-0.3, y, 0.55],
          [-0.3, y, 0.04],
        ],
        0.009,
        { biege: 0.05 }
      );
      F.rohr(
        'kupfer',
        [
          [0.1, y + 0.1, 1.46],
          [0.26, y + 0.06, 1.46],
          [0.3, y, 1.38],
          [0.3, y, 0.04],
        ],
        0.009,
        { biege: 0.05 }
      );
      F.dreh(
        'messing',
        [-0.3, y, 0.4],
        [
          [0, 0],
          [0.015, 0],
          [0.015, 0.06],
          [0, 0.06],
        ],
        { seg: 10 }
      );
      F.dreh(
        'messing',
        [-0.3, y + 0.012, 0.43],
        [
          [0, 0],
          [0.012, 0],
          [0.012, 0.03],
          [0.017, 0.034],
          [0.017, 0.05],
          [0, 0.054],
        ],
        { ax: 'y', seg: 10 }
      ); // safety valve
      K.teil('Holzkorb');
      const xk = hw - 0.17,
        yk = hd - 0.17;
      F.dreh(
        'ocker',
        [xk, yk, 0.04],
        [
          [0, 0.01],
          [0.12, 0.01],
          [0.125, 0],
          [0.15, 0.2],
          [0.155, 0.215],
          [0.145, 0.215],
          [0.118, 0.02],
          [0, 0.02],
        ],
        { seg: 18 }
      );
      for (let i = 0; i < 5; i++) F.ring('braun', [xk, yk, 0.07 + i * 0.035], 0.129 + i * 0.0045, 0.006, { seg: 20 });
      for (let i = 0; i < 6; i++) {
        const a = rnd(i, 51) * 3.1;
        K.stab(
          'scheit',
          [xk - Math.cos(a) * 0.11, yk - Math.sin(a) * 0.11, 0.09 + i * 0.032],
          [xk + Math.cos(a) * 0.11, yk + Math.sin(a) * 0.11, 0.12 + i * 0.034],
          [0.05, 0.045]
        );
      }
      kauf(K, o.produkt);
      mat(K, 'Ofenrohr 120 mm', 1.5, 'm');
      mat(K, 'Regenhaube für das Ofenrohr', 1);
      mat(K, 'Sicherheitsventil 6 bar', 1);
      mat(K, 'Mischautomat für die Dusche', 1);
      K.col(-0.21, 0.21, y - 0.21, y + 0.23, 0, 1.6);
      B.top = 2.93;
    } else if (art === 'elektro') {
      K.phase(2);
      K.teil('Brett');
      for (const s of [-1, 1]) K.box('moebel', s * 0.2 - 0.03, s * 0.2 + 0.03, -hd + 0.03, -hd + 0.08, 0.04, 1.5, 'z');
      bretterwand(K, -0.28, 0.28, -hd + 0.08, 0.6, 1.5);
      K.teil('Kessel');
      const yb = -hd + 0.104;
      F.kasten('emaille', -0.17, 0.17, yb, yb + 0.28, 0.98, 1.44, 0.045);
      F.kasten('grau', -0.172, 0.172, yb + 0.02, yb + 0.26, 1.02, 1.03, 0.003);
      F.dreh(
        'grau',
        [0, yb + 0.28, 1.1],
        [
          [0, 0],
          [0.026, 0],
          [0.024, 0.014],
          [0, 0.016],
        ],
        { ax: 'y', seg: 20 }
      );
      F.kasten('rot', -0.002, 0.002, yb + 0.295, yb + 0.298, 1.1, 1.122, 0.0005);
      F.dreh(
        'leuchtgruen',
        [0.09, yb + 0.279, 1.1],
        [
          [0, 0],
          [0.004, 0],
          [0.004, 0.003],
          [0, 0.004],
        ],
        { ax: 'y', seg: 8 }
      );
      K.phase(3);
      K.teil('Armatur');
      F.rohr(
        'kupfer',
        [
          [-0.07, yb + 0.12, 0.985],
          [-0.07, yb + 0.12, 0.8],
          [-0.2, yb + 0.05, 0.8],
          [-0.2, yb + 0.05, 0.04],
        ],
        0.009,
        { biege: 0.03 }
      );
      F.rohr(
        'kupfer',
        [
          [0.07, yb + 0.12, 0.985],
          [0.07, yb + 0.12, 0.74],
          [0.2, yb + 0.05, 0.74],
          [0.2, yb + 0.05, 0.04],
        ],
        0.009,
        { biege: 0.03 }
      );
      kugelhahn(F, [-0.2, yb + 0.05, 0.55], 'z', 'blau');
      F.bild('kalt', [-0.2, yb + 0.0006, 0.88], 0.04, 0.04);
      F.bild('warm', [0.2, yb + 0.0006, 0.88], 0.04, 0.04);
      F.rohr(
        'weiss',
        [
          [0.14, yb + 0.1, 0.985],
          [0.14, yb + 0.06, 0.93],
          [0.25, yb + 0.015, 0.93],
          [0.25, yb + 0.015, 0.62],
        ],
        0.0045,
        { biege: 0.03 }
      );
      F.dreh(
        'weiss',
        [0.25, yb, 0.62],
        [
          [0, 0],
          [0.036, 0],
          [0.036, 0.03],
          [0.03, 0.036],
          [0, 0.036],
        ],
        { ax: 'y', seg: 18 }
      );
      kauf(K, o.produkt);
      mat(K, 'Sicherheitsventil 6 bar', 1);
      mat(K, 'Kugelhahn ¾ Zoll', 1);
      mat(K, 'Kupferrohr 15 mm', 3, 'm');
      K.fl('Garten', 'Lärchenbohlen für die Rückwand', 0.6);
      K.col(-0.3, 0.3, -hd, yb + 0.28, 0, 1.5);
      B.top = 1.52;
    } else {
      // a store of 100 litres whose coil the stove heats
      K.phase(2);
      K.teil('Kessel');
      for (let i = 0; i < 3; i++)
        F.dreh(
          'schwarz',
          [Math.cos(PI / 2 + i * 2.094) * 0.17, Math.sin(PI / 2 + i * 2.094) * 0.17 - 0.03, 0.04],
          [
            [0, 0],
            [0.022, 0],
            [0.018, 0.045],
            [0, 0.045],
          ],
          { seg: 10 }
        );
      F.dreh(
        'weiss',
        [0, -0.03, 0.08],
        [
          [0, 0],
          [0.23, 0],
          [0.246, 0.012],
          [0.25, 0.03],
          [0.25, 0.92],
          [0.246, 0.94],
          [0.22, 0.958],
          [0, 0.965],
        ],
        { seg: 36 }
      );
      F.dreh(
        'grau',
        [0, -0.03, 1.03],
        [
          [0.2, 0],
          [0.2, 0.014],
          [0.19, 0.02],
          [0, 0.022],
        ],
        { seg: 32 }
      );
      F.bild('thermo', [0, 0.2208, 0.86], 0.08, 0.08);
      F.ring('chrom', [0, 0.221, 0.86], 0.04, 0.004, { ax: 'y', seg: 22 });
      F.dreh(
        'grau',
        [0, 0.17, 0.32],
        [
          [0, 0],
          [0.075, 0],
          [0.075, 0.06],
          [0.068, 0.068],
          [0, 0.07],
        ],
        { ax: 'y', seg: 22 }
      ); // the flange over the coil
      for (let i = 0; i < 6; i++)
        F.dreh(
          'stahl',
          [Math.cos((i * PI) / 3) * 0.058, 0.239, 0.32 + Math.sin((i * PI) / 3) * 0.058],
          [
            [0, 0],
            [0.007, 0],
            [0.007, 0.006, 1],
            [0, 0.007],
          ],
          { ax: 'y', seg: 6 }
        );
      K.phase(3);
      K.teil('Armatur');
      const seite = (s, z, f, zu) => {
        F.dreh(
          'messing',
          [s * 0.245, -0.03, z],
          [
            [0, 0],
            [0.02, 0],
            [0.02, 0.022],
            [0.012, 0.024],
            [0.012, 0.045],
            [0, 0.045],
          ],
          { ax: [s, 0, 0], seg: 12 }
        );
        F.rohr(
          'kupfer',
          [
            [s * 0.28, -0.03, z],
            [s * zu, -0.03, z],
            [s * zu, -0.03, 0.04],
          ],
          0.011,
          { biege: 0.035 }
        );
        F.bild(f, [s * 0.14, 0.1785, z], 0.04, 0.04, { n: 'v' });
      };
      seite(-1, 0.72, 'warm', 0.33);
      seite(-1, 0.28, 'kalt', 0.37);
      seite(1, 0.9, 'warm', 0.33);
      seite(1, 0.18, 'kalt', 0.37);
      F.dreh(
        'rot',
        [0.33, 0.06, 0.5],
        [
          [0, 0],
          [0.06, 0.012],
          [0.085, 0.05],
          [0.088, 0.075, 1],
          [0.085, 0.1],
          [0.06, 0.138],
          [0, 0.15],
        ],
        { seg: 22 }
      ); // the expansion vessel
      F.rohr(
        'kupfer',
        [
          [0.33, -0.03, 0.46],
          [0.33, 0.06, 0.46],
          [0.33, 0.06, 0.51],
        ],
        0.008,
        { biege: 0.02 }
      );
      kauf(K, o.produkt);
      mat(K, 'Sicherheitsventil 6 bar', 1);
      mat(K, 'Mischautomat für die Dusche', 1);
      mat(K, 'Kupferrohr 15 mm', 6, 'm');
      mat(K, 'Dämmschale 20 mm', 6, 'm');
      K.col(-0.39, 0.42, -0.29, 0.25, 0, 1.06);
      B.top = 1.07;
    }
    K.fl('Garten', 'Natursteinplatten als Unterlage', o.w * o.d);
    B.info = { wasser: { art: 'boiler', heizung: art } };
  }

  // ---------------------------------------------------------------- the shower ----------------------------------------------------------------
  function dusche(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      kab = o.bauart === 'kabine',
      x0 = kab ? 0.09 : 0.02;
    K.phase(1);
    K.teil('Kiesbett');
    K.box('kies', -hw + 0.01, hw - 0.01, -hd + 0.01, hd - 0.01, -0.04, 0.02, 'x', { cast: false });
    K.teil('Lagerholz');
    for (const x of [-hw + x0 + 0.08, 0, hw - x0 - 0.08])
      K.box('moebel', x - 0.03, x + 0.03, -hd + x0, hd - x0, 0.02, 0.065, 'y');
    K.teil('Rostlatte');
    const n = Math.floor((o.d - 2 * x0) / 0.09);
    for (let i = 0; i < n; i++)
      K.box('moebel', -hw + x0, hw - x0, -hd + x0 + i * 0.09 + 0.004, -hd + x0 + i * 0.09 + 0.082, 0.065, 0.089, 'x');
    K.walk(-hw + 0.05, hw - 0.05, -hd + 0.05, hd - 0.05, 0.089);
    if (o.bauart === 'sack') {
      // a post with an arm, on it a black bag of twenty litres that lay in the sun since morning
      K.phase(2);
      K.teil('Pfosten');
      const y = -hd + 0.12;
      K.box('moebel', -0.045, 0.045, y - 0.045, y + 0.045, 0.089, 2.3, 'z');
      K.box('moebel', -0.035, 0.035, y + 0.045, y + 0.6, 2.2, 2.27, 'y');
      K.stab('moebel', [0, y + 0.03, 1.86], [0, y + 0.42, 2.21], [0.05, 0.05]);
      K.phase(3);
      K.teil('Duschsack');
      const ys = y + 0.5;
      F.ring('stahl', [0, ys, 2.19], 0.018, 0.004, { ax: 'x', seg: 14 });
      F.rohr('stahl', [[-0.17, ys, 2.12], [0, ys, 2.175], [0.17, ys, 2.12]], 0.005, { biege: 0.03 }); // prettier-ignore
      F.dreh('schwarz', [0, ys, 1.62], [[0, 0], [0.09, 0.012], [0.16, 0.05], [0.185, 0.12], [0.19, 0.24], [0.17, 0.38], [0.15, 0.46], [0.15, 0.495, 1], [0, 0.5]], { seg: 22 }); // prettier-ignore
      F.bild('warm', [0, ys + 0.1895, 1.86], 0.05, 0.05);
      F.rohr('schwarz', [[0.03, ys, 1.63], [0.035, ys + 0.02, 1.5], [0.03, ys + 0.1, 1.42]], 0.007, { biege: 0.05 }); // prettier-ignore
      F.dreh('weiss', [0.03, ys + 0.13, 1.385], [[0, 0], [0.03, 0], [0.032, 0.006], [0.014, 0.04], [0.009, 0.06], [0, 0.06]], { ax: [0, -0.62, 0.78], seg: 18 }); // prettier-ignore
      kauf(K, 'duschsack');
      mat(K, 'Haken und Schrauben für den Duschsack', 1);
      K.holz('Garten', 'Dusche: Pfosten', [9, 9], 2.9, 1);
      K.holz('Garten', 'Dusche: Arm und Strebe', [7, 7], 1.2, 1);
      K.col(-0.05, 0.05, y - 0.05, y + 0.05, 0, 2.3);
      B.top = 2.3;
    } else if (!kab) {
      K.phase(2);
      K.teil('Säule');
      const y = -hd + 0.16;
      F.kasten('stahl', -0.12, 0.12, y - 0.12, y + 0.12, 0.089, 0.1, 0.002);
      F.kasten('schwarz', -0.085, 0.085, y - 0.085, y + 0.085, 0.1, 2.0, 0.022); // 35 litres behind black skin
      F.kasten('chrom', -0.087, 0.087, y - 0.087, y + 0.087, 1.02, 1.045, 0.006);
      F.kasten('chrom', -0.087, 0.087, y - 0.087, y + 0.087, 0.1, 0.13, 0.006);
      K.phase(3);
      K.teil('Armatur');
      F.rohr(
        'chrom',
        [
          [0, y + 0.08, 1.9],
          [0, y + 0.3, 1.94],
        ],
        0.01
      );
      F.dreh(
        'chrom',
        [0, y + 0.31, 1.9],
        [
          [0, 0],
          [0.095, 0],
          [0.1, 0.004],
          [0.1, 0.01],
          [0.03, 0.02],
          [0.014, 0.036],
          [0, 0.04],
        ],
        { seg: 28 }
      );
      F.dreh(
        'chrom',
        [0, y + 0.085, 1.2],
        [
          [0, 0],
          [0.026, 0],
          [0.024, 0.04],
          [0, 0.044],
        ],
        { ax: 'y', seg: 18 }
      );
      F.kasten('chrom', -0.007, 0.007, y + 0.11, y + 0.128, 1.18, 1.31, 0.004);
      F.bild('warm', [-0.045, y + 0.0862, 1.26], 0.022, 0.022);
      F.bild('kalt', [0.045, y + 0.0862, 1.26], 0.022, 0.022);
      hahn(F, [0, y + 0.085, 0.42], { f: 'chrom', g: 'chrom' });
      F.rohr(
        'gruen',
        [
          [0, y - 0.085, 0.2],
          [0, y - 0.13, 0.17],
          [0.06, y - 0.14, 0.03],
          [0.4, y - 0.14, 0.03],
        ],
        0.011,
        { biege: 0.06 }
      );
      kauf(K, 'solardusche');
      K.col(-0.1, 0.1, y - 0.1, y + 0.1, 0, 2);
      B.top = 2.0;
    } else {
      K.phase(2);
      const P4 = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (const [sx, sy] of P4) {
        K.teil('Pfosten', `${sx}${sy}`);
        K.box(
          'moebel',
          sx * (hw - 0.045) - 0.045,
          sx * (hw - 0.045) + 0.045,
          sy * (hd - 0.045) - 0.045,
          sy * (hd - 0.045) + 0.045,
          0,
          sy < 0 ? 2.28 : 2.16,
          'z'
        );
      }
      K.teil('Lamelle');
      for (let i = 0; i < 14; i++) {
        const z = 0.24 + i * 0.128;
        K.box('moebel', -hw + 0.09, hw - 0.09, -hd + 0.01, -hd + 0.034, z, z + 0.11, 'x');
        K.box('moebel', -hw + 0.01, -hw + 0.034, -hd + 0.09, hd - 0.09, z, z + 0.11, 'y');
        if (i < 11) K.box('moebel', hw - 0.034, hw - 0.01, -hd + 0.09, hd - 0.09, z, z + 0.11, 'y');
      }
      K.teil('Rähm');
      for (const s of [-1, 1])
        K.prism('moebel', 'x', s * (hw - 0.045) - 0.03, s * (hw - 0.045) + 0.03, [
          [-hd - 0.08, 2.285],
          [hd + 0.14, 2.143],
          [hd + 0.14, 2.223],
          [-hd - 0.08, 2.365],
        ]);
      K.teil('Dach');
      const dz = y => 2.366 - ((y + hd + 0.08) * 0.142) / (o.d + 0.22); // on the two timbers
      K.prism('dach_blech', 'x', -hw - 0.1, hw + 0.1, [
        [-hd - 0.12, dz(-hd - 0.12)],
        [hd + 0.2, dz(hd + 0.2)],
        [hd + 0.2, dz(hd + 0.2) + 0.012],
        [-hd - 0.12, dz(-hd - 0.12) + 0.012],
      ]);
      K.phase(3);
      K.teil('Armatur');
      const y = -hd + 0.034;
      for (const s of [-1, 1])
        F.rohr(
          'kupfer',
          [
            [s * 0.075, y + 0.03, 0.089],
            [s * 0.075, y + 0.03, 1.12],
          ],
          0.009
        );
      for (const s of [-1, 1])
        for (const z of [0.4, 0.9])
          F.kasten('messing', s * 0.075 - 0.014, s * 0.075 + 0.014, y, y + 0.022, z - 0.006, z + 0.006, 0.002);
      F.rohr(
        'chrom',
        [
          [-0.11, y + 0.045, 1.14],
          [0.11, y + 0.045, 1.14],
        ],
        0.02,
        { seg: 14 }
      );
      for (const [s, f] of [
        [-1, 'kalt'],
        [1, 'warm'],
      ]) {
        F.dreh(
          'chrom',
          [s * 0.108, y + 0.045, 1.14],
          [
            [0.02, 0],
            [0.028, 0.005],
            [0.028, 0.034],
            [0.022, 0.04],
            [0, 0.042],
          ],
          { ax: [s, 0, 0], seg: 18 }
        );
        F.bild(f, [s * 0.06, y + 0.0655, 1.14], 0.022, 0.022);
      }
      F.rohr(
        'kupfer',
        [
          [0, y + 0.045, 1.155],
          [0, y + 0.045, 2.06],
          [0, y + 0.36, 2.06],
          [0, y + 0.36, 2.02],
        ],
        0.0095,
        { biege: 0.05 }
      );
      F.dreh(
        'chrom',
        [0, y + 0.36, 1.985],
        [
          [0, 0],
          [0.115, 0],
          [0.12, 0.005],
          [0.12, 0.011],
          [0.03, 0.02],
          [0.013, 0.04],
          [0, 0.042],
        ],
        { seg: 32 }
      );
      K.teil('Kleinkram');
      // a board with soap and a bottle, a hook with a towel
      K.box('moebel', 0.16, 0.42, y, y + 0.12, 1.04, 1.062, 'x');
      F.kasten('creme', 0.19, 0.26, y + 0.035, y + 0.085, 1.062, 1.086, 0.01);
      F.dreh(
        'braun',
        [0.36, y + 0.06, 1.062],
        [
          [0, 0],
          [0.028, 0],
          [0.03, 0.006],
          [0.03, 0.11],
          [0.012, 0.13],
          [0.012, 0.15],
          [0, 0.152],
        ],
        { seg: 16 }
      );
      F.rohr(
        'stahl',
        [
          [-hw + 0.034, hd - 0.3, 1.72],
          [-hw + 0.08, hd - 0.3, 1.71],
          [-hw + 0.085, hd - 0.3, 1.74],
        ],
        0.005,
        { biege: 0.02 }
      );
      F.kasten('weiss', -hw + 0.05, -hw + 0.078, hd - 0.41, hd - 0.19, 1.02, 1.72, 0.011);
      F.kasten('hellblau', -hw + 0.049, -hw + 0.079, hd - 0.411, hd - 0.189, 1.1, 1.13, 0.008);
      F.kasten('hellblau', -hw + 0.049, -hw + 0.079, hd - 0.411, hd - 0.189, 1.15, 1.16, 0.004);
      mat(K, 'Duscharmatur mit Kopfbrause', 1);
      mat(K, 'Kupferrohr 15 mm', 4, 'm');
      mat(K, 'Messing- und Klemmverbinder', 1, 'Satz');
      K.holz('Garten', 'Dusche: Pfosten', [9, 9], 2.3, 4);
      K.holz('Garten', 'Dusche: Lamellen', [11, 2.4], o.w - 0.18, 14);
      K.holz('Garten', 'Dusche: Lamellen', [11, 2.4], o.d - 0.18, 25);
      K.holz('Garten', 'Dusche: Dachhölzer', [8, 6], o.d + 0.25, 2);
      K.fl('Dach', 'Stehfalzblech', (o.w + 0.2) * (o.d + 0.33));
      K.col(-hw, hw, -hd, -hd + 0.05, 0, 2.3);
      K.col(-hw, -hw + 0.05, -hd, hd, 0, 2.3);
      K.col(hw - 0.05, hw, -hd, hd, 0, 2.3);
      B.top = 2.41;
    }
    K.fl('Garten', 'Kies 16/32 unter dem Rost', o.w * o.d);
    K.holz('Garten', 'Dusche: Rost', [8, 2.4], o.w - 2 * x0, n);
    const strahl =
      o.bauart === 'sack'
        ? { p: [0.03, -hd + 0.76, 1.37], bis: 0.1, art: 'sack' }
        : {
            p: kab ? [0, -hd + 0.394, 1.98] : [0, -hd + 0.47, 1.895],
            bis: 0.1,
            art: kab ? 'kabine' : 'sonne',
          };
    B.info = { wasser: { art: 'dusche', bauart: o.bauart || 'sonne', strahl } };
  }

  // ---------------------------------------------------------------- the sink ----------------------------------------------------------------
  function spuele(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      zt = 0.9,
      xb = -hw + 0.38;
    K.phase(1);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        K.teil('Bein', `${sx}${sy}`);
        K.box(
          'moebel',
          sx * (hw - 0.06) - 0.035,
          sx * (hw - 0.06) + 0.035,
          sy * (hd - 0.06) - 0.035,
          sy * (hd - 0.06) + 0.035,
          0,
          sy < 0 ? 1.42 : zt - 0.04,
          'z'
        );
      }
    K.teil('Riegel');
    for (const z of [0.2, zt - 0.09]) {
      for (const s of [-1, 1])
        K.box(
          'moebel',
          s * (hw - 0.06) - 0.02,
          s * (hw - 0.06) + 0.02,
          -hd + 0.095,
          hd - 0.095,
          z - 0.035,
          z + 0.035,
          'y'
        );
      for (const s of [-1, 1])
        K.box(
          'moebel',
          -hw + 0.095,
          hw - 0.095,
          s * (hd - 0.06) - 0.02,
          s * (hd - 0.06) + 0.02,
          z - 0.035,
          z + 0.035,
          'x'
        );
    }
    K.phase(2);
    K.teil('Ablage');
    for (let i = 0; i < 6; i++)
      K.box(
        'moebel',
        -hw + 0.03,
        hw - 0.03,
        -hd + 0.1 + (i * (o.d - 0.2)) / 6 + 0.006,
        -hd + 0.1 + ((i + 1) * (o.d - 0.2)) / 6 - 0.006,
        0.235,
        0.257,
        'x'
      );
    K.teil('Arbeitsplatte');
    // boards of oak, cut out for the basin
    const bx = [xb - 0.23, xb + 0.23],
      by = [-0.1, 0.22];
    K.box('eiche', -hw, bx[0], -hd + 0.025, hd, zt - 0.04, zt, 'x');
    K.box('eiche', bx[1], hw, -hd + 0.025, hd, zt - 0.04, zt, 'x');
    K.box('eiche', bx[0], bx[1], -hd + 0.025, by[0], zt - 0.04, zt, 'x');
    K.box('eiche', bx[0], bx[1], by[1], hd, zt - 0.04, zt, 'x');
    K.teil('Rückwand');
    bretterwand(K, -hw + 0.02, hw - 0.02, -hd + 0.095, zt, 1.42);
    K.phase(3);
    K.teil('Becken');
    const g = 0.17;
    // rim, four walls and the floor of the basin
    for (const [a, b, c, d] of [
      [bx[0] - 0.014, bx[1] + 0.014, by[0] - 0.014, by[0] + 0.02],
      [bx[0] - 0.014, bx[1] + 0.014, by[1] - 0.02, by[1] + 0.014],
      [bx[0] - 0.014, bx[0] + 0.02, by[0] + 0.02, by[1] - 0.02],
      [bx[1] - 0.02, bx[1] + 0.014, by[0] + 0.02, by[1] - 0.02],
    ])
      F.kasten('edelstahl', a, b, c, d, zt, zt + 0.007, 0);
    F.kasten('edelstahl', bx[0], bx[1], by[0], by[0] + 0.004, zt - g, zt, 0);
    F.kasten('edelstahl', bx[0], bx[1], by[1] - 0.004, by[1], zt - g, zt, 0);
    F.kasten('edelstahl', bx[0], bx[0] + 0.004, by[0], by[1], zt - g, zt, 0);
    F.kasten('edelstahl', bx[1] - 0.004, bx[1], by[0], by[1], zt - g, zt, 0);
    F.kasten('matt', bx[0], bx[1], by[0], by[1], zt - g - 0.004, zt - g, 0);
    F.dreh(
      'chrom',
      [xb, 0.06, zt - g],
      [
        [0, 0.001],
        [0.02, 0.002],
        [0.036, 0.005],
        [0.04, 0.003],
        [0.04, 0],
      ],
      { seg: 22 }
    );
    K.teil('Armatur');
    const ya = -0.145;
    F.dreh(
      'messing',
      [xb, ya, zt],
      [
        [0, 0],
        [0.03, 0],
        [0.03, 0.006],
        [0.015, 0.012],
        [0.015, 0.07],
        [0.019, 0.076],
        [0.019, 0.1],
        [0.012, 0.106],
      ],
      { seg: 16 }
    );
    F.rohr(
      'messing',
      [
        [xb, ya, zt + 0.09],
        [xb, ya, zt + 0.3],
        [xb, ya + 0.17, zt + 0.32],
        [xb, ya + 0.19, zt + 0.22],
      ],
      0.0105,
      { biege: 0.09, seg: 10 }
    );
    F.rohr(
      'messing',
      [
        [xb - 0.08, ya, zt + 0.055],
        [xb + 0.08, ya, zt + 0.055],
      ],
      0.011
    );
    for (const [s, f] of [
      [1, 'warm'],
      [-1, 'kalt'],
    ]) {
      F.dreh(
        'messing',
        [xb + s * 0.08, ya, zt + 0.04],
        [
          [0, 0],
          [0.014, 0],
          [0.014, 0.04],
          [0.006, 0.044],
          [0.006, 0.06],
          [0, 0.06],
        ],
        { seg: 12 }
      );
      F.kasten(
        'messing',
        xb + s * 0.08 - 0.03,
        xb + s * 0.08 + 0.03,
        ya - 0.005,
        ya + 0.005,
        zt + 0.096,
        zt + 0.106,
        0.004
      );
      F.kasten(
        'messing',
        xb + s * 0.08 - 0.005,
        xb + s * 0.08 + 0.005,
        ya - 0.03,
        ya + 0.03,
        zt + 0.096,
        zt + 0.106,
        0.004
      );
      F.bild(f, [xb + s * 0.08, ya, zt + 0.1068], 0.012, 0.012, { n: 'o' });
    }
    K.teil('Abfluss');
    F.dreh(
      'weiss',
      [xb, 0.06, zt - g - 0.09],
      [
        [0, 0],
        [0.02, 0],
        [0.02, 0.05],
        [0.036, 0.06],
        [0.036, 0.086],
        [0, 0.086],
      ],
      { seg: 16 }
    );
    F.rohr(
      'weiss',
      [
        [xb, 0.06, zt - g - 0.08],
        [xb, 0.06, zt - g - 0.2],
        [xb, -0.09, zt - g - 0.2],
        [xb, -0.09, zt - g - 0.12],
        [xb, -0.16, zt - g - 0.12],
        [xb, -0.16, 0.0],
      ],
      0.02,
      { biege: 0.045, seg: 12 }
    );
    F.rohr(
      'kupfer',
      [
        [xb - 0.08, ya, zt - 0.03],
        [xb - 0.08, ya, 0],
      ],
      0.008
    );
    F.rohr(
      'kupfer',
      [
        [xb + 0.08, ya, zt - 0.03],
        [xb + 0.08, ya, 0],
      ],
      0.008
    );
    K.teil('Geschirr');
    // what makes it a kitchen: a board with bread knife, a jug, plates in a rack, cloth, ladles on hooks, a crate of vegetables
    const xr = hw - 0.3;
    F.kasten('braun', xr - 0.17, xr + 0.13, -0.02, 0.18, zt, zt + 0.02, 0.006);
    F.kasten('stahl', xr - 0.12, xr + 0.04, 0.09, 0.115, zt + 0.02, zt + 0.0225, 0.001);
    F.kasten('schwarz', xr + 0.04, xr + 0.12, 0.092, 0.113, zt + 0.02, zt + 0.034, 0.005);
    for (let i = 0; i < 5; i++)
      F.dreh(
        'emaille',
        [xr - 0.13 + i * 0.035, -0.17, zt + 0.115],
        [
          [0, 0],
          [0.06, 0.002],
          [0.105, 0.014],
          [0.106, 0.018],
          [0.06, 0.007],
          [0, 0.005],
        ],
        { ax: [0.96, 0, 0.28], seg: 26 }
      );
    F.dreh(
      'emaille',
      [xr + 0.17, -0.14, zt],
      [
        [0, 0],
        [0.055, 0],
        [0.06, 0.01],
        [0.062, 0.1],
        [0.045, 0.16],
        [0.045, 0.185],
        [0.052, 0.2],
        [0.049, 0.2],
        [0.042, 0.185],
        [0.042, 0.16],
        [0.058, 0.1],
        [0, 0.02],
      ],
      { seg: 24 }
    );
    F.ring('dunkelblau', [xr + 0.17, -0.14, zt + 0.199], 0.0505, 0.003, { seg: 24 });
    F.rohr(
      'emaille',
      [
        [xr + 0.222, -0.14, zt + 0.165],
        [xr + 0.265, -0.14, zt + 0.15],
        [xr + 0.265, -0.14, zt + 0.07],
        [xr + 0.23, -0.14, zt + 0.06],
      ],
      0.006,
      { biege: 0.03 }
    );
    const yh = -hd + 0.119;
    F.rohr(
      'stahl',
      [
        [xr - 0.2, yh + 0.03, 1.34],
        [xr + 0.2, yh + 0.03, 1.34],
      ],
      0.005
    );
    for (const s of [-0.2, 0.2])
      F.rohr(
        'stahl',
        [
          [xr + s, yh, 1.34],
          [xr + s, yh + 0.03, 1.34],
        ],
        0.005
      );
    [
      [-0.13, 0.2],
      [-0.05, 0.24],
      [0.03, 0.22],
    ].forEach(([dx, l], i) => {
      F.kasten('matt', xr + dx - 0.006, xr + dx + 0.006, yh + 0.026, yh + 0.03, 1.345 - l, 1.345, 0.001);
      if (i === 0)
        F.dreh(
          'matt',
          [xr + dx, yh + 0.028, 1.345 - l - 0.03],
          [
            [0, 0],
            [0.026, 0.008],
            [0.036, 0.03],
            [0.034, 0.03],
            [0, 0.004],
          ],
          { seg: 16 }
        );
      else F.kasten('matt', xr + dx - 0.03, xr + dx + 0.03, yh + 0.026, yh + 0.029, 1.345 - l - 0.08, 1.345 - l, 0.001);
    });
    F.kasten('hellblau', xr + 0.1, xr + 0.2, yh + 0.022, yh + 0.04, 1.06, 1.345, 0.007);
    for (const [y0, y1] of [
      [-0.18, -0.165],
      [0.145, 0.16],
    ])
      for (const z of [0.262, 0.342]) K.box('kiste', xr - 0.2, xr + 0.2, y0, y1, z, z + 0.07, 'x');
    for (const s of [-1, 1])
      for (const z of [0.262, 0.342])
        K.box('kiste', xr + s * 0.2 - 0.0075, xr + s * 0.2 + 0.0075, -0.18, 0.16, z, z + 0.07, 'y');
    K.box('kiste', xr - 0.2, xr + 0.2, -0.17, 0.15, 0.257, 0.268, 'x');
    for (let i = 0; i < 17; i++)
      K.ball(
        ['tomate', 'orange', 'blatthell', 'stiel'][i % 4],
        [xr - 0.15 + 0.075 * (i % 5), -0.105 + 0.066 * Math.floor(i / 5), 0.35 + 0.035 * rnd(i, 71)],
        0.036 + 0.01 * rnd(i, 72),
        0.9,
        2
      );
    mat(K, 'Edelstahlbecken 46 × 36 cm', 1);
    mat(K, 'Standarmatur für kaltes und warmes Wasser', 1);
    mat(K, 'Geruchsverschluss DN 40', 1);
    mat(K, 'Kupferrohr 15 mm', 2, 'm');
    K.holz('Garten', 'Spüle: Gestell', [7, 7], 1.42, 2);
    K.holz('Garten', 'Spüle: Gestell', [7, 7], 0.86, 2);
    K.holz('Garten', 'Spüle: Riegel', [7, 4], o.w - 0.19, 4);
    K.holz('Garten', 'Spüle: Riegel', [7, 4], o.d - 0.19, 4);
    K.holz('Garten', 'Spüle: Arbeitsplatte aus Eiche', [15, 4], o.w, 4);
    K.fl('Garten', 'Lärchenbohlen für Rückwand und Ablage', o.w * (0.5 + o.d));
    K.col(-hw, hw, -hd, hd, 0, zt);
    B.top = 1.42;
    const strahl = { p: [xb, 0.045, zt + 0.215], bis: zt - g + 0.004, art: 'spuele' };
    B.info = { wasser: { art: 'spuele', strahl } };
  }

  // ---------------------------------------------------------------- the dry toilet in its little house ----------------------------------------------------------------
  // the bought one: a white seat with its front parting, a box behind
  function sitz(F, yt, zb) {
    F.kasten('emaille', -0.23, 0.23, yt - 0.33, yt + 0.3, zb, zb + 0.36, 0.06);
    F.kasten('emaille', -0.2, 0.2, yt - 0.33, yt - 0.12, zb + 0.34, zb + 0.5, 0.04);
    F.dreh(
      'weiss',
      [0, yt + 0.06, zb + 0.36],
      [
        [0.1, 0.022],
        [0.1, 0.008],
        [0.135, 0],
        [0.18, 0.004],
        [0.185, 0.016],
        [0.17, 0.028],
        [0.12, 0.03],
        [0.1, 0.022],
      ],
      { seg: 32 }
    );
    F.dreh(
      'schwarz',
      [0, yt + 0.06, zb + 0.3605],
      [
        [0.1, 0],
        [0, 0.0004],
      ],
      { seg: 28 }
    );
    F.dreh(
      'weiss',
      [0, yt - 0.1, zb + 0.55],
      [
        [0, 0],
        [0.18, 0.002],
        [0.185, 0.014],
        [0.17, 0.024],
        [0, 0.026],
      ],
      { ax: [0, 0.95, 0.3], seg: 30 }
    );
  }
  // the bench one builds oneself: larch boards, in it the white insert that parts the two, a lid, sawdust beside it
  function sitzbank(K, F, yt, zb, ohne) {
    const b = 0.29,
      y0 = yt - 0.32,
      y1 = yt + 0.24,
      h = zb + 0.42;
    if (ohne) K.phase(1);
    K.teil('Sitzkasten');
    for (let i = 0; i < 3; i++) {
      const z0 = zb + 0.012 + i * 0.13,
        z1 = z0 + 0.126;
      K.box('moebel', -b, b, y1 - 0.024, y1, z0, z1, 'x');
      K.box('moebel', -b, b, y0, y0 + 0.024, z0, z1, 'x');
      for (const s of [-1, 1])
        K.box('moebel', s > 0 ? b - 0.024 : -b, s > 0 ? b : -b + 0.024, y0 + 0.024, y1 - 0.024, z0, z1, 'y');
    }
    K.box('moebel', -b - 0.012, b + 0.012, y0 - 0.006, y0 + 0.1, h - 0.024, h, 'x');
    K.box('moebel', -b - 0.012, b + 0.012, y1 - 0.09, y1 + 0.014, h - 0.024, h, 'x');
    for (const s of [-1, 1])
      K.box('moebel', s > 0 ? 0.2 : -b - 0.012, s > 0 ? b + 0.012 : -0.2, y0 + 0.1, y1 - 0.09, h - 0.024, h, 'y');
    if (ohne) K.phase(2);
    K.teil('Einsatz');
    const ym = (y0 + 0.1 + y1 - 0.09) / 2;
    F.kasten('weiss', -0.202, 0.202, y0 + 0.098, y1 - 0.088, h - 0.03, h + 0.003, 0.002);
    F.dreh('schwarz', [0, ym - 0.05, h + 0.0031], [[0.095, 0], [0, 0.0004]], { seg: 26 }); // prettier-ignore
    F.dreh('grau', [0, ym + 0.105, h + 0.0031], [[0.062, 0], [0.03, 0.0003], [0, 0.0004]], { seg: 22 }); // prettier-ignore
    F.dreh('harz', [0, ym, h + 0.003], [[0.115, 0.018], [0.12, 0.004], [0.15, 0], [0.185, 0.004], [0.19, 0.014], [0.175, 0.024], [0.13, 0.025], [0.115, 0.018]], { seg: 30 }); // prettier-ignore
    // the lid leans open at the back
    F.dreh('harz', [0, y0 + 0.045, h + 0.19], [[0, 0], [0.18, 0], [0.184, 0.008], [0.18, 0.018], [0, 0.018]], { ax: [0, 0.97, 0.24], seg: 30 }); // prettier-ignore
  }
  // a bucket of sawdust with its scoop
  function streu(F, x, y, z) {
    F.dreh('ocker', [x, y, z], [[0, 0.01], [0.1, 0.01], [0.102, 0], [0.115, 0.24], [0.119, 0.25], [0.112, 0.25], [0.098, 0.02], [0, 0.18]], { seg: 20 }); // prettier-ignore
    F.dreh('harz', [x, y, z + 0.19], [[0.108, 0], [0.06, 0.03], [0, 0.036]], { seg: 14 }); // prettier-ignore
  }
  // only the toilet, for a room that is there: the washhouse, a shed
  function kloAllein(K, F, o, B) {
    const selbst = o.produkt === 'trenneinsatz';
    if (selbst) sitzbank(K, F, 0.03, 0, true);
    else {
      K.phase(1);
      K.teil('Toilette');
      sitz(F, 0, 0);
      K.phase(2);
      K.teil('Lüfter');
      F.rohr('anthrazit', [[0, -0.31, 0.42], [0, -0.33, 0.42], [0, -0.33, 1.3]], 0.0375, { biege: 0.02, seg: 14 }); // prettier-ignore
    }
    K.teil('Streueimer');
    streu(F, 0.43, 0.1, 0);
    if (selbst) {
      kauf(K, 'trenneinsatz');
      mat(K, 'Kanister 10 l mit Schlauch', 1);
      mat(K, 'Klobrille und Scharniere', 1);
      K.fl('Garten', 'Lärchenbohlen für den Sitzkasten', 1.3);
    } else {
      kauf(K, 'trenntoilette');
      mat(K, 'Lüftungsrohr DN 75', 2.8, 'm');
    }
    mat(K, 'Komposteimer mit Deckel', 1);
    K.col(-0.3, 0.3, -0.3, 0.28, 0, 0.45);
    B.top = selbst ? 0.64 : 1.32;
    B.info = { wasser: { art: 'toilette', selbst } };
  }
  function klo(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      zb = 0.16,
      zv = 2.28,
      zh = 2.06;
    if (o.huette === 'ohne') return kloAllein(K, F, o, B);
    K.phase(1);
    K.teil('Fundament');
    for (const x of [-hw + 0.15, 0, hw - 0.15])
      for (const y of [-hd + 0.15, hd - 0.15])
        K.box('platte', x - 0.15, x + 0.15, y - 0.15, y + 0.15, -0.02, 0.05, 'x');
    K.teil('Lagerholz');
    for (const x of [-hw + 0.12, 0, hw - 0.12])
      K.box('moebel', x - 0.035, x + 0.035, -hd + 0.03, hd - 0.03, 0.05, zb - 0.027, 'y');
    K.teil('Diele');
    const nd = Math.round((o.d - 0.06) / 0.14);
    for (let i = 0; i < nd; i++)
      K.box(
        'boden',
        -hw + 0.03,
        hw - 0.03,
        -hd + 0.03 + (i * (o.d - 0.06)) / nd + 0.002,
        -hd + 0.03 + ((i + 1) * (o.d - 0.06)) / nd - 0.002,
        zb - 0.027,
        zb,
        'x'
      );
    K.phase(2);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      K.teil('Pfosten', `${sx}${sy}`);
      K.box(
        'holz',
        sx * (hw - 0.065) - 0.035,
        sx * (hw - 0.065) + 0.035,
        sy * (hd - 0.065) - 0.035,
        sy * (hd - 0.065) + 0.035,
        zb,
        sy > 0 ? zv - 0.02 : zh,
        'z'
      );
    }
    K.teil('Rähm');
    K.box('holz', -hw + 0.03, hw - 0.03, hd - 0.1, hd - 0.03, zv - 0.02, zv + 0.06, 'x');
    K.box('holz', -hw + 0.03, hw - 0.03, -hd + 0.03, -hd + 0.1, zh, zh + 0.08, 'x');
    K.teil('Wandbrett');
    // boards standing on end, their upper ends cut to the slope
    const tan = (zv + 0.06 - zh - 0.08) / (o.d - 0.13),
      oben = y => zh + 0.08 + (y + hd - 0.065) * tan,
      nb = Math.round(o.d / 0.125);
    for (const s of [-1, 1])
      for (let i = 0; i < nb; i++) {
        const y0 = -hd + (i * o.d) / nb + 0.0015,
          y1 = -hd + ((i + 1) * o.d) / nb - 0.0015;
        K.prism('fassV', 'x', s > 0 ? hw - 0.03 : -hw + 0.008, s > 0 ? hw - 0.008 : -hw + 0.03, [
          [y0, 0.07],
          [y1, 0.07],
          [y1, oben(y1)],
          [y0, oben(y0)],
        ]);
      }
    const nh = Math.round((o.w - 0.06) / 0.125);
    for (let i = 0; i < nh; i++)
      K.box(
        'fassV',
        -hw + 0.03 + (i * (o.w - 0.06)) / nh + 0.0015,
        -hw + 0.03 + ((i + 1) * (o.w - 0.06)) / nh - 0.0015,
        -hd + 0.008,
        -hd + 0.03,
        0.42,
        zh + 0.08,
        'z'
      );
    const tw = 0.7; // the door
    for (const s of [-1, 1])
      K.box(
        'fassV',
        s > 0 ? tw / 2 + 0.02 : -hw + 0.03,
        s > 0 ? hw - 0.03 : -tw / 2 - 0.02,
        hd - 0.03,
        hd - 0.008,
        0.07,
        zv + 0.06,
        'z'
      );
    K.box('fassV', -tw / 2 - 0.02, tw / 2 + 0.02, hd - 0.03, hd - 0.008, 2.04, zv + 0.06, 'x');
    K.teil('Sparren');
    const st = (a, b, y0 = -hd - 0.16, y1 = hd + 0.28) => [
      [y0, oben(y0) + a],
      [y1, oben(y1) + a],
      [y1, oben(y1) + b],
      [y0, oben(y0) + b],
    ];
    for (const x of [-hw + 0.06, 0, hw - 0.06]) K.prism('holz', 'x', x - 0.03, x + 0.03, st(0, 0.08));
    K.teil('Dachschalung');
    K.prism('moebel', 'x', -hw - 0.12, hw + 0.12, st(0.08, 0.1));
    K.teil('Deckung');
    K.prism('dach_schindel', 'x', -hw - 0.14, hw + 0.14, st(0.1, 0.112, -hd - 0.18, hd + 0.3));
    K.teil('Blende');
    K.box('trim', -hw - 0.14, hw + 0.14, hd + 0.3, hd + 0.32, oben(hd + 0.3) - 0.01, oben(hd + 0.3) + 0.11, 'x');
    K.phase(3);
    K.teil('Tür');
    // it stands ajar, 45 degrees out: a leaf of boards with a brace, a heart in it
    const w = 0.8,
      c = Math.cos(w),
      s = Math.sin(w),
      hx = -tw / 2,
      hy = hd - 0.012,
      at = (u, v, z) => [hx + u * c - v * s, hy + u * s + v * c, z];
    for (let i = 0; i < 5; i++) {
      const u = ((i + 0.5) * tw) / 5;
      K.stab('fassV', at(u, 0, 0.19), at(u, 0, 2.02), [tw / 5 - 0.004, 0.022], { n: [-s, c, 0] });
    }
    for (const z of [0.42, 1.72]) K.stab('moebel', at(0.02, -0.022, z), at(tw - 0.02, -0.022, z), [0.022, 0.1]);
    K.stab('moebel', at(0.06, -0.022, 0.48), at(tw - 0.08, -0.022, 1.66), [0.022, 0.09]);
    for (const z of [0.42, 1.72]) K.stab('ofen', at(-0.02, 0.013, z), at(0.34, 0.013, z), [0.004, 0.034]);
    K.stab('ofen', at(tw - 0.07, 0.03, 1.02), at(tw - 0.07, 0.03, 1.18), [0.014, 0.014]);
    // the heart: two lobes and a point, dark, just before the boards
    for (const u of [-0.026, 0.026])
      F.dreh(
        'schwarz',
        at(tw / 2 + u, 0.0115, 1.58),
        [
          [0, 0],
          [0.032, 0],
          [0.032, 0.002],
          [0, 0.002],
        ],
        { ax: [-s, c, 0], seg: 18 }
      );
    const zp = 1.578;
    for (let i = 0; i < 6; i++) {
      const q = i / 6,
        b = 0.0545 * (1 - q * 0.98);
      K.stab(
        'sack',
        at(tw / 2 - b, 0.0125, zp - 0.012 - q * 0.07),
        at(tw / 2 + b, 0.0125, zp - 0.012 - q * 0.07),
        [0.002, 0.0135]
      );
    }
    const yt = -hd + 0.42,
      selbst = o.produkt === 'trenneinsatz';
    if (selbst) sitzbank(K, F, yt, zb);
    else {
      K.teil('Toilette');
      sitz(F, yt, zb);
    }
    K.teil('Lüfter');
    F.rohr(
      'anthrazit',
      [
        [0, yt - 0.32, zb + 0.42],
        [0, -hd - 0.06, zb + 0.42],
        [0, -hd - 0.06, 2.62],
      ],
      0.0375,
      { biege: 0.07, seg: 14 }
    );
    F.dreh(
      'anthrazit',
      [0, -hd - 0.06, 2.6],
      [
        [0.04, 0],
        [0.066, 0.02],
        [0.066, 0.05],
        [0.03, 0.075],
        [0, 0.078],
      ],
      { seg: 18 }
    );
    for (const z of [0.9, 1.7]) F.kasten('stahl', -0.045, 0.045, -hd - 0.1, -hd + 0.01, z - 0.01, z + 0.01, 0.003);
    K.teil('Behälter');
    F.kasten('blau', hw - 0.02, hw + 0.2, -hd + 0.12, -hd + 0.42, 0, 0.3, 0.03); // the urine canister outside, easy to carry off
    F.dreh(
      'rot',
      [hw + 0.12, -hd + 0.34, 0.3],
      [
        [0, 0],
        [0.026, 0],
        [0.026, 0.024],
        [0.02, 0.028],
        [0, 0.028],
      ],
      { seg: 14 }
    );
    F.rohr(
      'grau',
      [
        [0.2, yt + 0.02, zb + 0.06],
        [hw + 0.06, yt - 0.04, zb + 0.1],
        [hw + 0.09, -hd + 0.27, 0.36],
        [hw + 0.09, -hd + 0.27, 0.29],
      ],
      0.013,
      { biege: 0.05 }
    );
    K.teil('Kleinkram');
    F.dreh(
      'ocker',
      [hw - 0.2, hd - 0.42, zb],
      [
        [0, 0.01],
        [0.1, 0.01],
        [0.102, 0],
        [0.115, 0.24],
        [0.119, 0.25],
        [0.112, 0.25],
        [0.098, 0.02],
        [0, 0.18],
      ],
      { seg: 20 }
    );
    F.dreh(
      'harz',
      [hw - 0.2, hd - 0.42, zb + 0.19],
      [
        [0.108, 0],
        [0.06, 0.03],
        [0, 0.036],
      ],
      { seg: 14 }
    );
    F.rohr(
      'stahl',
      [
        [hw - 0.03, -0.02, 0.86],
        [hw - 0.1, -0.02, 0.86],
        [hw - 0.1, 0.12, 0.86],
      ],
      0.005,
      { biege: 0.02 }
    );
    F.dreh(
      'weiss',
      [hw - 0.1, 0.0, 0.86],
      [
        [0.02, 0],
        [0.052, 0],
        [0.054, 0.003],
        [0.054, 0.097],
        [0.052, 0.1],
        [0.02, 0.1],
      ],
      { ax: 'y', seg: 22 }
    );
    kauf(K, selbst ? 'trenneinsatz' : 'trenntoilette');
    if (selbst) K.fl('Garten', 'Lärchenbohlen für den Sitzkasten', 1.3);
    if (selbst) mat(K, 'Klobrille und Scharniere', 1);
    mat(K, 'Lüftungsrohr DN 75', 2.8, 'm');
    mat(K, 'Komposteimer mit Deckel', 1);
    K.holz('Wände', 'Pfosten', [7, 7], 2.12, 2);
    K.holz('Wände', 'Pfosten', [7, 7], 1.9, 2);
    K.holz('Wände', 'Rähm', [7, 8], o.w, 2);
    K.holz('Boden', 'Lagerholz', [7, 8], o.d, 3);
    K.holz('Dach', 'Sparren', [6, 8], o.d + 0.5, 3);
    K.fl('Boden', 'Dielen 27 mm', o.w * o.d);
    K.fl('Wände', 'Boden-Deckel-Schalung (senkrecht)', 2 * o.d * 2.2 + 1.6 * o.w * 2.2);
    K.fl('Dach', 'Dachschalung (Rauspund 20 mm)', (o.w + 0.24) * (o.d + 0.46));
    K.fl('Dach', 'Bitumenschindeln', (o.w + 0.28) * (o.d + 0.5));
    K.fl('Türen und Fenster', 'Brettertür', 1, 'Stück');
    K.walk(-hw + 0.05, hw - 0.05, -hd + 0.05, hd, zb);
    K.col(-hw, hw, -hd, -hd + 0.04, 0, 2.3);
    K.col(-hw, -hw + 0.04, -hd, hd, 0, 2.3);
    K.col(hw - 0.04, hw, -hd, hd, 0, 2.3);
    K.col(tw / 2, hw, hd - 0.04, hd, 0, 2.3);
    K.col(-hw, -tw / 2, hd - 0.04, hd, 0, 2.3);
    B.top = 2.72;
    B.info = { wasser: { art: 'toilette', selbst } };
  }

  // ---------------------------------------------------------------- the reed bed ----------------------------------------------------------------
  function klaerbeet(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      hw = o.w / 2,
      hd = o.d / 2,
      zk = 0.16,
      xs = -hw;
    K.phase(1);
    K.teil('Rahmen');
    // two rows of planks on edge, held by stakes
    for (const [i, z0, z1] of [
      [0, 0, 0.115],
      [1, 0.119, 0.235],
    ]) {
      for (const s of [-1, 1])
        K.box('moebel', -hw, hw, s * hd - (s > 0 ? 0.04 : 0), s * hd + (s > 0 ? 0 : 0.04), z0, z1, 'x');
      for (const s of [-1, 1])
        K.box('moebel', s * hw - (s > 0 ? 0.04 : 0), s * hw + (s > 0 ? 0 : 0.04), -hd + 0.04, hd - 0.04, z0, z1, 'y');
    }
    K.teil('Eckpfosten');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.box(
          'moebel',
          sx * (hw - 0.075) - 0.035,
          sx * (hw - 0.075) + 0.035,
          sy * (hd - 0.075) - 0.035,
          sy * (hd - 0.075) + 0.035,
          0,
          0.27,
          'z'
        );
    K.teil('Folie');
    for (const s of [-1, 1]) {
      K.box(
        'gel_folie',
        -hw + 0.04,
        hw - 0.04,
        s > 0 ? hd - 0.043 : -hd + 0.04,
        s > 0 ? hd - 0.04 : -hd + 0.043,
        0,
        0.225,
        'x',
        { cast: false }
      );
      K.box(
        'gel_folie',
        s > 0 ? hw - 0.043 : -hw + 0.04,
        s > 0 ? hw - 0.04 : -hw + 0.043,
        -hd + 0.043,
        hd - 0.043,
        0,
        0.225,
        'y',
        { cast: false }
      );
    }
    K.phase(2);
    K.teil('Filtersand');
    K.box('sand', -hw + 0.043, hw - 0.043, -hd + 0.043, hd - 0.043, 0, zk - 0.05, 'x', { cast: false });
    K.teil('Kies');
    K.box('kies', -hw + 0.043, hw - 0.043, -hd + 0.043, hd - 0.043, zk - 0.05, zk, 'x', { cast: false });
    for (let i = 0; i < Math.round(o.w * o.d * 16); i++)
      K.ball(
        ['w_stein1', 'w_stein2', 'w_stein3'][i % 3],
        [(rnd(i, 81) - 0.5) * (o.w - 0.2), (rnd(i, 82) - 0.5) * (o.d - 0.2), zk],
        0.02 + 0.025 * rnd(i, 83),
        0.6,
        0
      );
    K.phase(3);
    K.teil('Verteilrohr');
    // the water comes in along the middle and trickles from holes on short stones
    F.rohr(
      'grau',
      [
        [xs - 0.3, 0, 0.32],
        [xs + 0.12, 0, 0.32],
        [xs + 0.2, 0, zk + 0.045],
        [hw - 0.28, 0, zk + 0.045],
      ],
      0.025,
      { biege: 0.07, seg: 12 }
    );
    const nq = Math.max(2, Math.round(o.w / 0.8));
    for (let i = 0; i < nq; i++) {
      const x = -hw + 0.45 + (i * (o.w - 0.9)) / Math.max(1, nq - 1);
      F.rohr(
        'grau',
        [
          [x, -hd + 0.2, zk + 0.045],
          [x, hd - 0.2, zk + 0.045],
        ],
        0.016,
        { seg: 10 }
      );
      for (const s of [-1, 1])
        K.ball('w_stein2', [x + 0.03, s * (hd - 0.28), zk + 0.006], 0.04, 0.6, 1, {
          knorrig: 900 + i,
          s: [1.2, 0.9],
          rot: i,
        });
    }
    K.teil('Schacht');
    // before it: where grease and hair settle; behind it: where one takes a sample
    F.dreh(
      'grau',
      [xs - 0.3, 0, -0.5],
      [
        [0.16, 0],
        [0.16, 0.62],
        [0.15, 0.62],
      ],
      { seg: 24 }
    );
    F.dreh(
      'gruen',
      [xs - 0.3, 0, 0.115],
      [
        [0, 0],
        [0.175, 0],
        [0.178, 0.006],
        [0.178, 0.03],
        [0.165, 0.038],
        [0, 0.042],
      ],
      { seg: 28 }
    );
    F.bild('l-probe', [hw + 0.22, 0, 0.1125], 0.12, 0.06, { n: 'o' });
    F.dreh(
      'grau',
      [hw + 0.22, 0, -0.5],
      [
        [0.1, 0],
        [0.1, 0.57],
        [0.095, 0.57],
      ],
      { seg: 20 }
    );
    F.dreh(
      'gruen',
      [hw + 0.22, 0, 0.07],
      [
        [0, 0],
        [0.112, 0],
        [0.114, 0.005],
        [0.114, 0.026],
        [0.104, 0.034],
        [0, 0.037],
      ],
      { seg: 24 }
    );
    K.teil('Schilf');
    // reed in clumps: stalks with leaves to both sides, some with last year's plume
    const ab = Math.max(0.42, Math.sqrt((o.w * o.d) / 32)), // a large bed: wider apart, no more leaves to draw
      nx = Math.max(3, Math.round((o.w - 0.3) / ab)),
      ny = Math.max(2, Math.round((o.d - 0.3) / ab));
    for (let i = 0; i < nx; i++)
      for (let k = 0; k < ny; k++) {
        const c = i * ny + k,
          cx = (((i + 0.5 + (rnd(c, 91) - 0.5) * 0.7) / nx) * 2 - 1) * (hw - 0.17),
          cy = (((k + 0.5 + (rnd(c, 92) - 0.5) * 0.7) / ny) * 2 - 1) * (hd - 0.17),
          m = 4 + Math.round(6 * rnd(c, 93)); // here and there a gap, here and there a thicket
        F.schilf(cx, cy, zk - 0.02, m, c, 0.17);
      }
    mat(K, 'Teichfolie 1 mm mit Vlies', Math.ceil((o.w + 1.9) * (o.d + 1.9)), 'm²');
    mat(K, 'Filtersand 0/2', Math.round(o.w * o.d * 0.6 * 1.6 * 10) / 10, 't');
    mat(K, 'Kies 8/16 für Verteilung und Dränage', Math.round(o.w * o.d * 0.35 * 1.7 * 10) / 10, 't');
    mat(K, 'Schilfpflanzen im Topf', Math.round(o.w * o.d * 4), 'Stück');
    mat(K, 'Absetzschacht mit Sieb', 1);
    mat(K, 'Prüfschacht mit Deckel', 1);
    mat(K, 'Verteilrohr DN 50', Math.ceil(o.w + nq * o.d), 'm');
    K.holz('Garten', 'Schilfbeet: Rahmen', [11.5, 4], o.w, 4);
    K.holz('Garten', 'Schilfbeet: Rahmen', [11.5, 4], o.d, 4);
    K.col(-hw, hw, -hd, hd, 0, 0.24);
    B.top = 1.9;
    B.info = { wasser: { art: 'klaer', m2: Math.round(o.w * o.d * 10) / 10 } };
  }

  // ---------------------------------------------------------------- the tap in the garden ----------------------------------------------------------------
  function zapfstelle(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      art = o.bauart || 'einfach';
    K.phase(1);
    kiesrund(K, 0.34, 13, 23, { y: 0.06 });
    if (art === 'frost') {
      K.phase(2);
      K.teil('Säule');
      F.dreh(
        'edelstahl',
        [0, -0.12, -0.8],
        [
          [0.024, 0],
          [0.024, 1.66],
          [0.03, 1.665],
          [0.03, 1.74],
          [0.022, 1.75],
          [0, 1.752],
        ],
        { seg: 20 }
      );
      F.dreh(
        'messing',
        [0, -0.12, -0.9],
        [
          [0, 0],
          [0.034, 0],
          [0.034, 0.1],
          [0, 0.1],
        ],
        { seg: 14 }
      );
      F.rohr(
        'edelstahl',
        [
          [0, -0.1, 0.84],
          [0, 0.0, 0.85],
          [0, 0.03, 0.77],
        ],
        0.014,
        { biege: 0.045, seg: 12 }
      );
      F.dreh(
        'messing',
        [0, 0.031, 0.735],
        [
          [0, 0],
          [0.0135, 0],
          [0.0135, 0.016, 1],
          [0.017, 0.018],
          [0.017, 0.04],
        ],
        { seg: 12 }
      );
      F.rohr(
        'edelstahl',
        [
          [0, -0.12, 0.95],
          [0, -0.12, 0.985],
          [0, -0.3, 1.02],
        ],
        0.008,
        { biege: 0.03 }
      );
      F.dreh(
        'schwarz',
        [0, -0.3, 1.02],
        [
          [0, 0],
          [0.013, 0.002],
          [0.015, 0.05],
          [0.01, 0.09],
          [0, 0.092],
        ],
        { ax: [0, -0.98, 0.19], seg: 12 }
      );
      kauf(K, 'hahn-frost');
      mat(K, 'Sickerpackung aus Kies', 1);
      K.col(-0.05, 0.05, -0.17, -0.07, 0, 1);
      B.top = 1.04;
    } else {
      K.phase(2);
      K.teil('Pfosten');
      K.box('moebel', -0.06, 0.06, -0.18, -0.06, 0.02, 1.0, 'z');
      F.dreh(
        'zink',
        [0, -0.12, 1.0],
        [
          [0.088, 0],
          [0.088, 0.006, 1],
          [0, 0.04],
        ],
        { seg: 4 }
      );
      K.teil('Rohr');
      F.rohr(
        'kupfer',
        [
          [0, -0.19, 0.02],
          [0, -0.19, 0.76],
        ],
        0.009
      );
      for (const z of [0.2, 0.55]) F.kasten('messing', -0.016, 0.016, -0.2, -0.178, z - 0.006, z + 0.006, 0.002);
      F.rohr(
        'messing',
        [
          [0, -0.19, 0.76],
          [0, -0.175, 0.76],
        ],
        0.013
      );
      K.phase(3);
      K.teil('Hahn');
      hahn(F, [0, -0.06, 0.76]);
      F.bild('keintrink', [0, -0.0594, 0.92], 0.1, 0.075);
      if (art === 'uhr') {
        K.teil('Gießuhr');
        F.kasten('grau', -0.075, 0.075, -0.012, 0.085, 0.55, 0.67, 0.014);
        F.bild('uhr', [0, 0.0856, 0.62], 0.11, 0.055);
        F.dreh(
          'schwarz',
          [0, 0.048, 0.668],
          [
            [0, 0],
            [0.02, 0],
            [0.02, 0.018],
            [0, 0.02],
          ],
          { seg: 14 }
        );
        for (const s of [-1, 1]) {
          F.dreh(
            'schwarz',
            [s * 0.045, 0.036, 0.515],
            [
              [0, 0],
              [0.014, 0],
              [0.014, 0.022],
              [0.018, 0.024],
              [0.018, 0.036],
              [0, 0.036],
            ],
            { seg: 12 }
          );
          F.rohr(
            'orange',
            [
              [s * 0.045, 0.036, 0.495],
              [s * 0.045, 0.036, 0.52],
            ],
            0.013,
            { seg: 10 }
          );
          F.rohr(
            s < 0 ? 'gruen' : 'gelb',
            [
              [s * 0.045, 0.036, 0.5],
              [s * 0.05, 0.05, 0.3],
              [s * 0.12, 0.12, 0.055],
              [s * 0.5, 0.2 + 0.1 * s, 0.03],
            ],
            0.0095,
            { biege: 0.16, seg: 8 }
          );
        }
        K.teil('Fühler');
        F.dreh(
          'orange',
          [-0.3, 0.3, -0.12],
          [
            [0, 0],
            [0.012, 0.004],
            [0.014, 0.1],
            [0.05, 0.115],
            [0.05, 0.13],
            [0.03, 0.14],
            [0.03, 0.17],
            [0, 0.175],
          ],
          { seg: 18 }
        );
        F.bild('feuchte', [-0.3, 0.3, 0.0558], 0.04, 0.04, { n: 'o' });
        F.rohr(
          'schwarz',
          [
            [-0.3, 0.27, 0.03],
            [-0.2, 0.15, 0.03],
            [-0.07, 0.03, 0.05],
            [-0.07, 0.03, 0.56],
          ],
          0.003,
          { biege: 0.06 }
        );
        kauf(K, 'giessuhr');
        kauf(K, 'bodenfeuchte');
      } else kanne(K, F, 0, 0.09, 0.045, 1);
      mat(K, 'Wasserhahn Messing', 1);
      mat(K, 'Kupferrohr 15 mm', 1, 'm');
      mat(K, 'Hinweisschild „Kein Trinkwasser“', 1);
      if (art !== 'uhr') mat(K, 'Gießkanne 10 l', 1);
      K.holz('Garten', 'Zapfstelle: Pfosten', [12, 12], 1.6, 1);
      K.col(-0.06, 0.06, -0.2, -0.06, 0, 1);
      B.top = 1.04;
    }
    mat(K, 'Kies 16/32 als Sickerbett', 0.1, 't');
    const strahl =
      art === 'frost'
        ? { p: [0, 0.031, 0.735], bis: 0.03, art: 'hahn' }
        : { p: [0, 0.048, 0.685], bis: art === 'uhr' ? 0.672 : 0.3, art: art === 'uhr' ? 'uhr' : 'hahn' };
    B.info = { wasser: { art: 'hahn', bauart: art, strahl } };
  }

  // ---------------------------------------------------------------- the sprinkler ----------------------------------------------------------------
  function regner(K, T0, o, B) {
    const F = VSWFORM.kit(K);
    K.phase(1);
    K.teil('Erdspieß');
    F.dreh(
      'schwarz',
      [0, 0, -0.26],
      [
        [0, 0],
        [0.012, 0.05],
        [0.016, 0.26],
        [0.03, 0.262],
        [0.03, 0.275],
        [0.014, 0.28],
        [0.013, 0.36],
        [0, 0.36],
      ],
      { seg: 12 }
    );
    for (const a of [0.8, 2.37])
      F.rohr(
        'schwarz',
        [
          [Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.012],
          [-Math.cos(a) * 0.07, -Math.sin(a) * 0.07, 0.012],
        ],
        0.007
      );
    K.phase(2);
    K.teil('Schlauch');
    F.rohr(
      'gelb',
      [
        [0.03, -0.012, 0.055],
        [0.12, -0.05, 0.03],
        [0.3, -0.22, 0.014],
        [0.46, -0.3, 0.012],
      ],
      0.0095,
      { biege: 0.16, seg: 8 }
    );
    F.dreh(
      'orange',
      [0.012, -0.004, 0.06],
      [
        [0, 0],
        [0.013, 0],
        [0.013, 0.05],
        [0, 0.05],
      ],
      { ax: [0.94, -0.33, -0.08], seg: 12 }
    );
    K.teil('Regnerkopf');
    F.m = 'vsw_lose';
    F.dreh(
      'messing',
      [0, 0, 0.1],
      [
        [0, 0],
        [0.016, 0],
        [0.016, 0.02],
        [0.012, 0.024],
        [0.012, 0.05],
        [0.018, 0.054],
        [0.018, 0.064],
        [0.01, 0.068],
        [0, 0.068],
      ],
      { seg: 14 }
    );
    F.dreh(
      'messing',
      [0, 0.004, 0.15],
      [
        [0, 0],
        [0.012, 0],
        [0.0085, 0.075],
        [0.0055, 0.095],
        [0, 0.095],
      ],
      { ax: [0, 0.89, 0.46], seg: 12 }
    ); // the nozzle points up a little
    F.rohr(
      'messing',
      [
        [0, 0, 0.165],
        [0, 0, 0.215],
        [0, 0.02, 0.222],
      ],
      0.004,
      { biege: 0.012 }
    );
    F.rohr(
      'gelb',
      [
        [0, 0.09, 0.212],
        [0, 0.03, 0.214],
        [0, -0.075, 0.2],
      ],
      0.006,
      { biege: 0.05 }
    ); // the hammer that beats it round
    F.kasten('gelb', -0.012, 0.012, 0.086, 0.104, 0.196, 0.222, 0.004);
    F.kasten('gelb', -0.01, 0.01, -0.09, -0.07, 0.188, 0.21, 0.004);
    F.ring('stahl', [0, 0, 0.183], 0.011, 0.0018, { seg: 14 });
    F.ring('stahl', [0, 0, 0.19], 0.011, 0.0018, { seg: 14 });
    F.rohr(
      'stahl',
      [
        [0.02, 0.0, 0.155],
        [0.035, 0.03, 0.16],
      ],
      0.0016
    );
    F.rohr(
      'stahl',
      [
        [-0.02, 0.0, 0.155],
        [-0.035, 0.03, 0.16],
      ],
      0.0016
    );
    kauf(K, 'regner');
    mat(K, 'Erdspieß für Regner', 1);
    K.col(-0.03, 0.03, -0.03, 0.03, 0, 0.22);
    B.top = 0.3;
    const strahl = { p: [0, 0.089, 0.194], bis: 0, r: +o.weite || 8, art: 'sprenger' };
    B.info = { wasser: { art: 'sprenger', r: +o.weite || 8, strahl } };
  }

  // ---------------------------------------------------------------- drip pipes on a bed ----------------------------------------------------------------
  // rows along x, one every 40 cm, a dripper every 30 cm; the header at the +x end, there the reducer and the fine filter; the far ends are folded over
  const TROPF = { reihe: 0.4, abstand: 0.3 };
  const tropfReihen = o => Math.max(1, Math.round(o.d / TROPF.reihe));
  function tropf(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      n = tropfReihen(o),
      hw = o.w / 2,
      xv = hw - 0.12,
      z = 0.014,
      ys = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * (o.d / n));
    K.phase(1);
    K.teil('Verteiler');
    F.rohr('schwarz', [[xv, ys[0] - 0.02, z], [xv, ys[n - 1] + 0.1, z]], 0.0105, { seg: 8 }); // prettier-ignore
    // where the hose comes: fine filter and pressure reducer, two small bodies one behind the other
    const yk = ys[n - 1] + 0.1;
    F.dreh('schwarz', [xv, yk, z + 0.004], [[0, 0], [0.016, 0], [0.024, 0.012], [0.024, 0.06], [0.016, 0.07], [0, 0.07]], { ax: 'y', seg: 14 }); // prettier-ignore
    F.dreh('gruen', [xv, yk + 0.07, z + 0.004], [[0, 0], [0.013, 0], [0.013, 0.012], [0.02, 0.016], [0.02, 0.044], [0.013, 0.05], [0, 0.05]], { ax: 'y', seg: 14 }); // prettier-ignore
    F.dreh('orange', [xv, yk + 0.12, z + 0.004], [[0, 0], [0.013, 0], [0.013, 0.035], [0, 0.035]], { ax: 'y', seg: 12 }); // prettier-ignore
    K.phase(2);
    ys.forEach((y, i) => {
      K.teil('Tropfrohr', String(i + 1));
      const P_ = [],
        m = Math.max(2, Math.round((o.w - 0.24) / 0.9));
      // it never lies quite straight
      for (let j = 0; j <= m; j++)
        P_.push([xv - ((o.w - 0.24) * j) / m, y + (j && j < m ? 0.014 * Math.sin(j * 2.3 + i * 1.7) : 0), z - 0.004]);
      F.rohr('braun', P_, 0.0072, { biege: 0.2, seg: 6 });
      const x1 = P_[m][0];
      F.rohr('braun', [[x1, y, z - 0.004], [x1 - 0.035, y, z - 0.002], [x1 - 0.03, y + 0.016, z], [x1 + 0.05, y + 0.016, z]], 0.007, { biege: 0.012, seg: 6 }); // prettier-ignore
      F.kasten('schwarz', x1 + 0.012, x1 + 0.028, y - 0.012, y + 0.028, z - 0.013, z + 0.013, 0.002);
      F.dreh('schwarz', [xv - 0.02, y, z - 0.004], [[0, 0], [0.012, 0], [0.012, 0.03], [0, 0.03]], { ax: [-1, 0, 0], seg: 8 }); // prettier-ignore
    });
    K.phase(3);
    ys.forEach((y, i) => {
      const L = o.w - 0.24;
      // the drippers: a darker ring in the pipe, the earth under it wet
      K.teil('Tropfer');
      const nT = Math.floor(L / TROPF.abstand);
      for (let j = 0; j < nT; j++) {
        const x = xv - 0.18 - j * TROPF.abstand;
        if (x < -hw + 0.13) break;
        F.dreh('schwarz', [x, y, z - 0.004], [[0, 0], [0.0088, 0], [0.0088, 0.022], [0, 0.022]], { ax: 'x', seg: 6 }); // prettier-ignore
      }
      K.teil('Haken');
      const nH = Math.max(2, Math.round(L / 0.9));
      for (let j = 0; j < nH; j++) {
        const x = xv - 0.3 - ((L - 0.45) * j) / (nH - 1);
        F.rohr('stahl', [[x, y - 0.014, -0.05], [x, y - 0.014, 0.024], [x, y + 0.014, 0.024], [x, y + 0.014, -0.05]], 0.0022, { biege: 0.012, seg: 5 }); // prettier-ignore
      }
    });
    K.teil('Fühler');
    const yf = n > 1 ? (ys[0] + ys[1]) / 2 : ys[0] + 0.12;
    F.dreh('orange', [0.1, yf, -0.05], [[0, 0], [0.01, 0.004], [0.012, 0.05], [0.036, 0.056], [0.036, 0.072], [0.022, 0.08], [0.02, 0.1], [0, 0.104]], { seg: 16 }); // prettier-ignore
    F.bild('feuchte', [0.1, yf, 0.0546], 0.026, 0.026, { n: 'o' });
    const m = Math.ceil(n * o.w);
    K.fl('Versorgung', `${P.tropfrohr.name}: für ${m} m`, Math.ceil(m / 50), 'Stück');
    mat(K, 'Druckminderer mit Feinfilter', 1);
    mat(K, 'Verteilrohr und Verbinder', 1);
    mat(K, 'Rohrhaken', n * Math.max(2, Math.round(o.w / 0.9)), 'Stück');
    kauf(K, 'bodenfeuchte');
    B.top = 0.12;
    B.info = { wasser: { art: 'tropf', m } };
  }

  // ---------------------------------------------------------------- water from home ----------------------------------------------------------------
  function kanisterRegal(K, T0, o, B) {
    const F = VSWFORM.kit(K),
      n = +o.zahl === 4 ? 4 : 2,
      hw = o.w / 2,
      hd = o.d / 2,
      zt = 0.8;
    K.phase(1);
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        K.teil('Bein', `${sx}${sy}`);
        K.box('moebel', sx * (hw - 0.03) - 0.025, sx * (hw - 0.03) + 0.025, sy * (hd - 0.03) - 0.025, sy * (hd - 0.03) + 0.025, 0, zt - 0.024, 'z'); // prettier-ignore
      }
    K.teil('Zarge');
    for (const y of [-hd + 0.03, hd - 0.03])
      K.box('moebel', -hw + 0.055, hw - 0.055, y - 0.011, y + 0.011, zt - 0.114, zt - 0.024, 'x');
    for (const x of [-hw + 0.03, hw - 0.03])
      K.box('moebel', x - 0.011, x + 0.011, -hd + 0.055, hd - 0.055, zt - 0.114, zt - 0.024, 'y');
    K.teil('Regalbrett');
    for (const z of [0.2, zt]) {
      const e = z === zt ? 0.012 : -0.056;
      for (let i = 0; i < 3; i++) {
        const y0 = -hd + 0.004 + (i * (o.d - 0.008)) / 3;
        if (z !== zt && i === 1) K.box('moebel', -hw + 0.004, hw - 0.004, y0 + 0.002, y0 + o.d / 3 - 0.006, z - 0.022, z, 'x');
        else K.box('moebel', -hw - e, hw + e, y0 + (z !== zt && !i ? 0.054 : 0.002), y0 + o.d / 3 - (z !== zt && i ? 0.058 : 0.006), z - 0.022, z, 'x'); // prettier-ignore
      }
    }
    K.phase(2);
    const einer = (x, z, name) => {
      // food-safe white, a screw cap on top, a grip, a tap low in front
      K.teil('Kanister', name);
      F.kasten('weiss', x - 0.13, x + 0.13, -0.15, 0.13, z, z + 0.33, 0.035);
      F.dreh('blau', [x + 0.06, 0.05, z + 0.325], [[0, 0], [0.034, 0], [0.034, 0.03], [0.03, 0.034], [0, 0.034]], { seg: 20 }); // prettier-ignore
      F.rohr('weiss', [[x - 0.09, -0.03, z + 0.32], [x - 0.09, -0.03, z + 0.375], [x + 0.02, -0.03, z + 0.375], [x + 0.02, -0.03, z + 0.32]], 0.012, { biege: 0.025, seg: 10 }); // prettier-ignore
      F.dreh('blau', [x, 0.128, z + 0.045], [[0, 0], [0.017, 0], [0.017, 0.012], [0.011, 0.014], [0.011, 0.05], [0, 0.052]], { ax: 'y', seg: 14 }); // prettier-ignore
      F.dreh('blau', [x, 0.166, z + 0.015], [[0.007, 0], [0.01, 0], [0.01, 0.035], [0, 0.035]], { seg: 12 }); // prettier-ignore
      F.kasten('rot', x - 0.022, x + 0.022, 0.158, 0.174, z + 0.056, z + 0.066, 0.003);
    };
    for (let i = 0; i < n; i++) einer(((i % 2) - 0.5) * 0.36, i < 2 ? zt : 0.2, String(i + 1));
    K.teil('Glas');
    F.m = 'vsw_klar';
    F.dreh('hellblau', [hw - 0.05, 0.1, zt], [[0, 0.004], [0.026, 0.004], [0.027, 0], [0.033, 0.11], [0.031, 0.11], [0.0255, 0.01], [0, 0.01]], { seg: 18 }); // prettier-ignore
    F.m = 'vsw';
    kauf(K, 'kanister-20', n);
    K.holz('Garten', 'Kanisterregal: Beine', [5, 5], zt, 4);
    K.fl('Garten', 'Lärchenbohlen für das Kanisterregal', 0.9);
    K.col(-hw, hw, -hd, hd, 0, zt + 0.35);
    B.top = zt + 0.4;
    B.info = {
      wasser: {
        art: 'kanister',
        l: 20 * n,
        strahl: { p: [-0.18, 0.166, zt + 0.012], bis: zt - 0.28, art: 'kanister' },
      },
    };
  }

  // ---------------------------------------------------------------- where the pipes meet them ----------------------------------------------------------------
  const an = (id, netz, x, y, z, ein, max = 1500) => ({ id, netz, p: [x, y, z], ein, max });
  // (druck and filter are turned over, their connections too)
  const um = L => L.map(a => Object.assign(a, { p: [-a.p[0], a.p[1], a.p[2]] }));
  const anschl = {
    'vs-brunnen': o => {
      const a = pumpeArt(o);
      return a === 'hand'
        ? []
        : a === 'solar'
          ? [an('raus', 'kalt', 0.2, 0, 0, false, 440), an('strom', 'dc12', -0.36, 0.06, 0, true, 150)]
          : [an('raus', 'kalt', 0.28, -0.12, 0, false, 3700), an('strom', 'ac230', -0.3, -0.3, 0, true, 800)];
    },
    'vs-druck': o =>
      um([
        an('rein', 'kalt', -o.w / 2 + 0.05, -o.d / 2 + 0.17, 0, true, 600),
        an('raus', 'kalt', o.w / 2 - 0.07, -o.d / 2 + 0.2, 0, false, 600),
        an('strom', 'dc12', o.w / 2 - 0.17, -o.d / 2 + 0.13, 0.9, true, 90),
      ]),
    'vs-filter': o => {
      const L = FILTER[o.stufen] || FILTER.trink,
        trink = L.includes('uf') || L.includes('uv'),
        y = -o.d / 2 + 0.205,
        A = [
          an('rein', 'kalt', -o.w / 2 + 0.1, y, 0, true),
          an('raus', trink ? 'trink' : 'kalt', o.w / 2 - 0.075, y, 0, false),
        ];
      if (L.includes('eisen') || (L.includes('uf') && o.stufen !== 'klein') || L.includes('osmose'))
        A.push(an('spuel', 'ab', 0, y + 0.1, 0, false));
      if (L.some(k => ['eisen', 'osmose', 'uv'].includes(k)))
        A.push(an('strom', 'ac230', o.w / 2 - 0.2, -o.d / 2 + 0.12, 1.5, true, 100));
      return um(A);
    },
    'vs-tischfilter': () => [],
    'vs-wassertank': o => [
      an('zu', 'kalt', o.w / 2 - 0.1, -o.d / 2 - 0.03, 0, true),
      an('ab', 'kalt', -o.w / 2 + 0.05, o.d / 2 + 0.05, 0, false),
    ],
    'vs-erdtank': o => [
      an('zu', 'regen', -P[o.produkt].w.m[0] / 2 - 0.1, 0, 0, true),
      an('fuell', 'kalt', -0.36, 0, 0, true),
      an('ab', 'kalt', P[o.produkt].w.m[0] / 2 + 0.1, 0, 0, false),
    ],
    'vs-regentank': o =>
      o.bauart === 'gitter'
        ? [an('dach', 'regen', o.w / 2 - 0.1, -o.d / 2 - 0.06, 1.9, true), an('ab', 'kalt', 0, o.d / 2 + 0.06, 0.43, false)] // prettier-ignore
        : [an('dach', 'regen', o.w / 2 - 0.08, -o.d / 2 - 0.02, 1.9, true), an('ab', 'kalt', 0, o.d / 2 - 0.02, 0.43, false)], // prettier-ignore
    'vs-warmwasser': o => {
      const a = warmArt(o),
        A =
          a === 'ofen'
            ? [
                an('kalt', 'kalt', -0.3, -0.05, 0, true),
                an('warm', 'warm', 0.3, -0.05, 0, false),
                an('rauch', 'rauch', 0, -0.05, 2.8, false),
              ]
            : a === 'elektro'
              ? [
                  an('kalt', 'kalt', -0.2, -o.d / 2 + 0.154, 0, true),
                  an('warm', 'warm', 0.2, -o.d / 2 + 0.154, 0, false),
                  an('strom', 'ac230', 0.25, -o.d / 2 + 0.12, 0.62, true, 2000),
                ]
              : [
                  an('vor', 'heiz', -0.33, -0.03, 0, true),
                  an('rueck', 'heiz', -0.37, -0.03, 0, false),
                  an('warm', 'warm', 0.33, -0.03, 0, false),
                  an('kalt', 'kalt', 0.37, -0.03, 0, true),
                ];
      return A;
    },
    'vs-dusche': o => {
      const y = -o.d / 2;
      return o.bauart === 'kabine'
        ? [
            an('kalt', 'kalt', -0.075, y + 0.064, 0, true),
            an('warm', 'warm', 0.075, y + 0.064, 0, true),
            an('ab', 'ab', 0, 0, 0, false),
          ]
        : o.bauart === 'sack'
          ? [an('ab', 'ab', 0, 0, 0, false)]
          : [an('kalt', 'kalt', 0.4, y + 0.02, 0, true), an('ab', 'ab', 0, 0, 0, false)];
    },
    'vs-spuele': o => {
      const xb = -o.w / 2 + 0.38;
      return [
        an('kalt', 'trink', xb - 0.08, -0.145, 0, true),
        an('warm', 'warm', xb + 0.08, -0.145, 0, true),
        an('ab', 'ab', xb, -0.16, 0, false),
      ];
    },
    'vs-kanister': () => [],
    'vs-toilette': o =>
      o.produkt === 'trenneinsatz'
        ? []
        : o.huette === 'ohne'
          ? [an('strom', 'dc12', 0, -0.3, 0.3, true, 5)]
          : [an('strom', 'dc12', 0, -o.d / 2, 0.6, true, 5)],
    'vs-schilfbeet': o => [an('zu', 'ab', -o.w / 2 - 0.3, 0, 0, true), an('ab', 'ab', o.w / 2 + 0.22, 0, 0, false)],
    'vs-zapfstelle': o => [an('zu', 'kalt', 0, o.bauart === 'frost' ? -0.12 : -0.19, 0, true)],
    'vs-regner': () => [an('zu', 'kalt', 0.46, -0.3, 0, true)],
    'vs-tropf': o => [an('zu', 'kalt', o.w / 2 - 0.12, o.d / 2 - o.d / tropfReihen(o) / 2 + 0.26, 0, true, 400)],
  };
  const klein = {
    'vs-brunnen': brunnen,
    'vs-druck': druck,
    'vs-filter': filter,
    'vs-tischfilter': tischfilter,
    'vs-wassertank': hausTank,
    'vs-erdtank': erdTank,
    'vs-regentank': regenTank,
    'vs-warmwasser': warmwasser,
    'vs-dusche': dusche,
    'vs-spuele': spuele,
    'vs-toilette': klo,
    'vs-schilfbeet': klaerbeet,
    'vs-zapfstelle': zapfstelle,
    'vs-regner': regner,
    'vs-tropf': tropf,
    'vs-kanister': kanisterRegal,
  };
  return { klein, anschl, FILTER, BREIT, breite, pumpeArt, warmArt, tropfReihen };
})();
