// ===================== V30: the tools one holds in the hand, and what holds the board (FMWERK, pure) =====================
// For the way they work today (Falko, 24.12.2026, 12:15): a small cordless router with a chamfering and a round-nose cutter, the template for the juice groove, a random orbital
// sander with its hose, sponge, the sled of the table saw, battens with points to dry on. Nets of triangles (fert/fert_netz.js) in metres; x along the width, +y the front, z up.
// Nobody's name or colours on any of them.
//   FMWERK.fraese(B)       'fraese': its zero is the cutter's axis at the underside of its base; 'fase', 'kehl' the two cutters, 'spann' what flies
//   FMWERK.schablone(B, rahmen)   'schablone': its zero is the middle of the board's upper face; rahmen: with four stops round the board, it falls into place
//   FMWERK.schleifer()     'schleifer': zero in the middle of its disc, 'schlauch' the hose        .schwamm()   .hobel()   the planer, zero at its knife
//   FMWERK.schlitten(l)    'schlitten': zero at the blade's line on the table, it lies to its left (−x); .LADE how thick it is
//   FMWERK.spitzen(l)      'spitzen': two battens, points up, l long; zero on the points, .SPITZ over the table
//   FMWERK.tisch()         'tisch' the bench all this is done on, 'matte' the mat that keeps the board from sliding, 'sauger' the vacuum behind it; .TISCH its measures
//   FMWERK.stock()         'stock' the push stick, its zero at the notch        .auszug(x0, x1)   'auszug': the table saw's table pulled out to x1 for a wide board
import { FNETZ } from './fert_netz.js';
import { FMBLOCK } from './fert_mod_block.js';
export const FMWERK = (() => {
  const C = FMBLOCK.C,
    { max } = Math,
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
  function fraese(B) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh } = N;
    N.teil('fraese').stoff('metall');
    // the base: broad to the front, the body over the cutter
    quader(-0.045, 0.045, -0.062, 0.078, 0.002, 0.01, HAND.sohle, { f: 0.003, k: 1 });
    N.stoff('matt');
    quader(-0.044, 0.044, -0.061, 0.077, 0, 0.002, '#1d2022', { f: 0 });
    zyl('z', [0, 0, 0], 0.041, 0.01, 0.034, HAND.dunkel, { seg: 24, f: 0.003 });
    N.stoff('lack');
    dreh('z', [0, 0, 0], [[0.034, 0.03], [0.037, 0.04], [0.036, 0.1], [0.033, 0.12], [0.037, 0.15], [0.036, 0.17], [0, 0.172]], HAND.hell, { seg: 24 }); // prettier-ignore
    zyl('z', [0, 0, 0], 0.0385, 0.052, 0.062, HAND.warn, { seg: 24 });
    N.stoff('matt');
    // its rubber grip and the battery on top
    zyl('z', [0, 0, 0], 0.0385, 0.066, 0.118, HAND.dunkel, { seg: 24, f: 0.003 });
    for (let i = 0; i < 5; i++)
      zyl('z', [0, 0, 0], 0.0392, 0.071 + i * 0.01, 0.0735 + i * 0.01, '#1c1f21', { seg: 24 });
    quader(-0.031, 0.031, -0.036, 0.036, 0.168, 0.222, HAND.dunkel, { f: 0.006 });
    N.stoff('lack');
    quader(-0.012, 0.012, 0.0362, 0.0372, 0.18, 0.206, HAND.warn, { f: 0 });
    // the screws of the depth, a window at the cutter
    N.stoff('metall');
    zyl('x', [0, 0.03, 0.045], 0.007, 0.03, 0.06, '#b8bec1', { seg: 10 });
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
  function schleifer() {
    const N = FNETZ.neu(),
      { zyl, dreh, rohr } = N;
    N.teil('schleifer').stoff('matt');
    zyl('z', [0, 0, 0], 0.075, 0, 0.0018, '#b07a45', { seg: 32 }); // the paper
    zyl('z', [0, 0, 0], 0.0745, 0.0018, 0.013, '#24282a', { seg: 32, f: 0.002 });
    N.stoff('lack');
    dreh('z', [0, 0, 0], [[0.058, 0.016], [0.066, 0.02], [0.066, 0.034], [0.05, 0.052], [0.043, 0.075], [0.043, 0.11], [0.052, 0.125], [0.053, 0.142], [0.04, 0.158], [0, 0.163]], HAND.hell, { seg: 28 }); // prettier-ignore
    zyl('z', [0, 0, 0], 0.0525, 0.119, 0.126, HAND.warn, { seg: 28 });
    N.stoff('matt');
    dreh('z', [0, 0, 0], [[0.0535, 0.128], [0.054, 0.142], [0.041, 0.1595], [0, 0.1645]], HAND.dunkel, { seg: 28 }); // prettier-ignore
    N.teil('schlauch').stoff('matt');
    rohr([[0, -0.05, 0.034], [0, -0.09, 0.04], [0.01, -0.17, 0.075], [0.05, -0.3, 0.12], [0.16, -0.46, 0.1], [0.3, -0.56, 0.02], [0.42, -0.62, -0.2], [0.5, -0.66, -0.56]], 0.0165, '#3a3f43', { seg: 12 }); // prettier-ignore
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
  };
})();
if (typeof window !== 'undefined') window.FMWERK = FMWERK;
