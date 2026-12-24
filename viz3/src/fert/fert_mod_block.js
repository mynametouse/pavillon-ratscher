// ===================== V28: what one needs from the glued panels to the smoked board (FMBLOCK, pure) =====================
// Table, beams and clamps for the block, the board its rest stands on in the band sawmill, glue, roller, the box in which oak turns dark over night. Nets of
// triangles (fert/fert_netz.js) in metres; x along the width, +y the front, z up. What moves has a part of its own.
//   FMBLOCK.kiste({ n })   the smoking box for n boards on edge: 'fest', 'front', 'deckel' (its zero is the hinge), 'klappe' (its zero is its upper edge)
//   FMBLOCK.anschlag(w, h) the corner the panels lie in, .leiste(h) a batten in front of them, .HALT where the clamps go across
//   FMBLOCK.KISTE(n)       its measures        .tisch(w) .balken(w) .zwinge(h) .unterlage(l, b, d) .rolle() .eimer() .kanister() .schale() .lappen() .bock(l, b)
import { FNETZ } from './fert_netz.js';
export const FMBLOCK = (() => {
  const C = {
    holz: '#c2a070',
    kante: '#a98556',
    bau: '#d3b684',
    dunkel: '#6f5a3e',
    stahl: '#9aa0a4',
    schwarz: '#232628',
    rot: '#b23a2c',
    zink: '#b9bfc2',
    gummi: '#1e2022',
    weiss: '#efeee6',
    blau: '#2f5d7c',
  };
  const { max } = Math;
  // ---------------------------------------------------------------- the smoking box ----------------------------------------------------------------
  const KISTE = (n = 12) => ({
    w: n * 0.085 + 0.2,
    d: 0.64,
    z0: 0.07,
    h: 0.62,
    wand: 0.018,
    boden: 0.17,
    abstand: 0.085,
  });
  function kiste({ n = 12 } = {}) {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      K = KISTE(n),
      X = K.w / 2,
      Y = K.d / 2,
      t = K.wand,
      z0 = K.z0,
      z1 = z0 + K.h;
    N.teil('fest').stoff('matt');
    // feet, bottom, back, sides: board of birch, glued and screwed
    for (const x of [-X + 0.1, X - 0.1]) quader(x - 0.03, x + 0.03, -Y, Y, 0, z0, C.dunkel, { f: 0.003 });
    quader(-X, X, -Y, Y, z0, z0 + t, C.holz);
    quader(-X, X, -Y, -Y + t, z0 + t, z1, C.holz);
    for (const s of [-1, 1]) quader(s > 0 ? X - t : -X, s > 0 ? X : -X + t, -Y + t, Y - t, z0 + t, z1, C.holz);
    // battens at the corners inside, a rail for the slats
    for (const y of [-Y + 0.075, Y - 0.095])
      quader(-X + t, X - t, y - 0.011, y + 0.011, z0 + K.boden - 0.045, z0 + K.boden, C.bau);
    // combs that keep the boards apart
    for (const y of [-Y + 0.12, Y - 0.14])
      for (let i = 0; i <= n; i++) {
        const x = -(n * K.abstand) / 2 + i * K.abstand;
        zyl('z', [x, y, 0], 0.0055, z0 + K.boden - 0.03, z0 + K.boden + 0.13, C.bau, { seg: 6 });
      }
    // the seal on the rim, black
    N.stoff('matt');
    quader(-X, X, -Y, -Y + t, z1, z1 + 0.006, C.gummi, { f: 0 });
    for (const s of [-1, 1])
      quader(s > 0 ? X - t : -X, s > 0 ? X : -X + t, -Y + t, Y, z1, z1 + 0.006, C.gummi, { f: 0 });
    // handles, hinges
    N.stoff('metall');
    for (const s of [-1, 1]) {
      const x = s * X;
      quader(s > 0 ? x : x - 0.028, s > 0 ? x + 0.028 : x, -0.075, 0.075, z1 - 0.2, z1 - 0.182, C.stahl);
      for (const y of [-0.07, 0.07])
        quader(s > 0 ? x : x - 0.028, s > 0 ? x + 0.028 : x, y - 0.008, y + 0.008, z1 - 0.2, z1 - 0.15, C.stahl);
    }
    for (const x of [-X * 0.62, X * 0.62])
      zyl('x', [0, -Y - 0.008, z1 + 0.008], 0.008, x - 0.05, x + 0.05, C.stahl, { seg: 8 });
    // the front with its hatch for the dish
    N.teil('front').stoff('matt');
    const hx = 0.2,
      h0 = z0 + t,
      h1 = z0 + t + 0.115;
    quader(-X, X, Y - t, Y, h1, z1, C.holz);
    quader(-X, -hx, Y - t, Y, h0, h1, C.holz);
    quader(hx, X, Y - t, Y, h0, h1, C.holz);
    N.stoff('metall');
    for (const x of [-X * 0.62, X * 0.62]) {
      quader(x - 0.018, x + 0.018, Y, Y + 0.012, z1 - 0.09, z1 - 0.02, C.zink);
      quader(x - 0.006, x + 0.006, Y + 0.012, Y + 0.022, z1 - 0.075, z1 + 0.022, C.stahl);
    }
    N.teil('klappe').stoff('matt');
    quader(-hx - 0.02, hx + 0.02, 0, 0.012, -0.135, 0.005, C.kante);
    N.stoff('metall');
    zyl('y', [0, 0, -0.085], 0.011, 0.012, 0.036, C.schwarz, { seg: 12 });
    N.teil('deckel').stoff('matt');
    quader(-X - 0.012, X + 0.012, 0, K.d + 0.016, 0.006, 0.026, C.holz, { f: 0.003 });
    for (const x of [-X * 0.55, X * 0.55])
      quader(x - 0.022, x + 0.022, 0.05, K.d - 0.05, 0.026, 0.046, C.kante, { f: 0.003 });
    N.stoff('metall');
    quader(-0.07, 0.07, K.d + 0.016, K.d + 0.034, 0.004, 0.018, C.stahl);
    return N.fertig();
  }
  // a flat dish; the water in it is a part of its own
  function schale() {
    const N = FNETZ.neu(),
      { quader } = N;
    N.teil('schale').stoff('lack');
    quader(-0.17, 0.17, -0.13, 0.13, 0, 0.004, C.weiss, { f: 0 });
    for (const s of [-1, 1]) {
      quader(-0.17, 0.17, s > 0 ? 0.126 : -0.13, s > 0 ? 0.13 : -0.126, 0.004, 0.05, C.weiss, { f: 0 });
      quader(s > 0 ? 0.166 : -0.17, s > 0 ? 0.17 : -0.166, -0.126, 0.126, 0.004, 0.05, C.weiss, { f: 0 });
    }
    N.teil('wasser').stoff('glas');
    quader(-0.165, 0.165, -0.125, 0.125, 0.005, 0.024, '#e9f3f4', { f: 0 });
    return N.fertig();
  }
  function kanister() {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N;
    N.teil('kanister').stoff('lack');
    quader(-0.075, 0.075, -0.11, 0.11, 0, 0.27, '#dfe5e2', { f: 0.016 });
    zyl('z', [0, 0.06, 0], 0.024, 0.27, 0.305, C.blau, { seg: 16, f: 0.002 });
    rohr([[0, -0.085, 0.27], [0, -0.08, 0.318], [0, 0.0, 0.318], [0, 0.01, 0.27]], 0.011, '#dfe5e2', { seg: 8 }); // prettier-ignore
    N.stoff('matt');
    // the label with its red diamond
    quader(0.0751, 0.0757, -0.075, 0.075, 0.05, 0.21, '#f4f1e6', { f: 0 });
    N.platte('x', [[0, 0.088], [0.038, 0.126], [0, 0.164], [-0.038, 0.126]], 0.0757, 0.0762, C.rot); // prettier-ignore
    N.platte('x', [[0, 0.1], [0.026, 0.126], [0, 0.152], [-0.026, 0.126]], 0.0762, 0.0766, '#f4f1e6'); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- gluing ----------------------------------------------------------------
  const TISCH = { h: 0.52, lauf: 0.09, l: 1.16 };
  // low, because the block weighs half a hundredweight and more; two runners keep it up so that the clamps reach under the beams
  function tisch(w) {
    const N = FNETZ.neu(),
      { quader } = N,
      X = TISCH.l / 2,
      Y = max(0.3, w / 2 + 0.12),
      h = TISCH.h;
    N.teil('tisch').stoff('matt');
    quader(-X, X, -Y, Y, h - 0.04, h, '#b9986a', { f: 0.004 });
    for (const x of [-X + 0.07, X - 0.07])
      for (const y of [-Y + 0.06, Y - 0.06])
        quader(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, h - 0.04, C.kante, { f: 0.004 });
    for (const y of [-Y + 0.06, Y - 0.06]) quader(-X + 0.11, X - 0.11, y - 0.02, y + 0.02, 0.12, 0.2, C.kante);
    for (const y of [-0.07, 0.07])
      quader(-X + 0.1, X - 0.1, y - 0.03, y + 0.03, h, h + TISCH.lauf, C.bau, { f: 0.003 });
    return N.fertig();
  }
  const BALKEN = 0.06;
  // a beam across the stack, wrapped in tape where the glue runs
  function balken(w) {
    const N = FNETZ.neu();
    N.teil('balken').stoff('matt');
    N.quader(-0.03, 0.03, -w / 2 - 0.095, w / 2 + 0.095, 0, BALKEN, C.bau, { f: 0.003 });
    N.quader(-0.0306, 0.0306, -w / 2 - 0.02, w / 2 + 0.02, -0.0004, BALKEN + 0.0004, '#c9a65e', { f: 0.003 });
    return N.fertig();
  }
  // a screw clamp standing upright: z = 0 the lower jaw's face, h the upper one's; the rail stands at y = 0, the jaws reach to −y
  function zwinge(h) {
    const N = FNETZ.neu(),
      { quader, zyl } = N;
    N.teil('zwinge').stoff('metall');
    quader(-0.005, 0.005, -0.0125, 0.0125, -0.05, h + 0.2, C.zink, { f: 0.001 });
    for (let i = 0; i < 14; i++)
      quader(-0.0053, 0.0053, 0.0118, 0.0128, -0.03 + i * 0.03, -0.022 + i * 0.03, '#7c8286', { f: 0 });
    N.stoff('lack');
    quader(-0.014, 0.014, -0.075, 0.018, -0.036, 0, '#31363a', { f: 0.004 });
    N.teil('zwoben').stoff('lack');
    quader(-0.015, 0.015, -0.078, 0.022, h + 0.03, h + 0.066, C.rot, { f: 0.005 });
    N.stoff('metall');
    zyl('z', [0, -0.055, 0], 0.0075, h + 0.006, h + 0.13, C.stahl, { seg: 10 });
    zyl('z', [0, -0.055, 0], 0.017, h, h + 0.009, C.stahl, { seg: 14 });
    N.stoff('matt');
    zyl('z', [0, -0.055, 0], 0.0155, h + 0.13, h + 0.235, '#8a5f34', { seg: 12, f: 0.004 });
    return N.fertig();
  }
  // What keeps the panels from sliding while the glue is wet (Falko, 24.12.2026: „… dass beim Verleimen der Platten sich die Platten nicht seitlich verschieben“).
  // A fixed corner behind the stack and at its end (−x), film on it so that no glue sticks; w: the panels' breadth, h: how high it reaches; its zero is the corner's foot
  // in the middle of the stack. Two battens in front ('leiste'), each pulled to the corner by a clamp across the stack.
  const HALT = { x: 0.255, dick: 0.018, luft: 0.003, leiste: 0.03 };
  function anschlag(w, h) {
    const N = FNETZ.neu(),
      { quader } = N,
      { x, dick, luft, leiste } = HALT,
      y1 = -w / 2 - luft,
      y0 = y1 - dick,
      x1 = -0.4 - luft,
      x0 = x1 - dick;
    N.teil('anschlag').stoff('lack');
    quader(x0, 0.36, y0, y1, 0, h, '#5b3a28', { f: 0.001 });
    quader(x0, x1, y1, w / 2 - 0.05, 0, h, '#5b3a28', { f: 0.001 });
    N.stoff('matt');
    // (the edges: plywood) and the ribs the clamps lie on, a corner block
    quader(x0 + 0.001, 0.359, y0 + 0.001, y1 - 0.001, h, h + 0.0006, C.bau, { f: 0 });
    quader(x0 + 0.001, x1 - 0.001, y1, w / 2 - 0.051, h, h + 0.0006, C.bau, { f: 0 });
    for (const s of [-1, 1]) quader(s * x - 0.022, s * x + 0.022, y0 - leiste, y0, 0, h, C.bau, { f: 0.002 });
    quader(x0 - 0.03, x0, y0, y0 + 0.05, 0, h * 0.9, C.bau, { f: 0.002 });
    return N.fertig();
  }
  // a batten in front of the stack: its zero is the foot of its inner face
  function leiste(h) {
    const N = FNETZ.neu();
    N.teil('leiste').stoff('matt');
    N.quader(-0.024, 0.024, 0, HALT.leiste, 0, h, C.bau, { f: 0.002 });
    N.quader(-0.0246, 0.0246, -0.0006, 0.012, 0.004, h - 0.004, '#c9a65e', { f: 0 }); // tape: glue does not stick to it
    return N.fertig();
  }
  function rolle() {
    const N = FNETZ.neu();
    N.teil('rolle').stoff('matt');
    N.zyl('x', [0, 0, 0.024], 0.024, -0.055, 0.055, '#f1eee2', { seg: 16, f: 0.003 });
    N.stoff('metall');
    N.rohr([[0.062, 0, 0.024], [0.074, 0, 0.024], [0.074, 0.06, 0.06], [0, 0.085, 0.075], [0, 0.12, 0.09]], 0.0035, C.stahl, { seg: 6 }); // prettier-ignore
    N.stoff('lack');
    N.rohr([[0, 0.12, 0.09], [0, 0.24, 0.135]], 0.013, C.rot, { seg: 10 }); // prettier-ignore
    return N.fertig();
  }
  function eimer() {
    const N = FNETZ.neu();
    N.teil('eimer').stoff('lack');
    N.dreh('z', [0, 0, 0], [[0, 0], [0.095, 0], [0.115, 0.2], [0.121, 0.205], [0.121, 0.212], [0.11, 0.212], [0.107, 0.15], [0, 0.15]], '#e8e6dc', { seg: 24 }); // prettier-ignore
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.106, 0.15, 0.152, '#fbfaf3', { seg: 24 });
    N.quader(-0.06, 0.06, 0.1, 0.1125, 0.05, 0.14, C.blau, { f: 0 });
    return N.fertig();
  }
  // ---------------------------------------------------------------- in the saw ----------------------------------------------------------------
  // the board one lays between the rails, on the flat legs of their L: l along them, b from upright to upright leg, d thick; its zero is its underside
  function unterlage(l, b, d) {
    const N = FNETZ.neu();
    N.teil('unterlage').stoff('matt');
    N.quader(-l / 2, l / 2, -b / 2, b / 2, 0, d, '#c7ab84', { f: 0.0015 });
    // (its layers show at the edges: plywood)
    for (let i = 1; i < 5; i++) {
      const z = (i * d) / 5;
      for (const s of [-1, 1]) {
        N.quader(-l / 2 + 0.002, l / 2 - 0.002, s * b * 0.5 - 0.0003, s * b * 0.5 + 0.0003, z - 0.0012, z + 0.0012, C.kante, { f: 0 }); // prettier-ignore
        N.quader(s * l * 0.5 - 0.0003, s * l * 0.5 + 0.0003, -b / 2 + 0.002, b / 2 - 0.002, z - 0.0012, z + 0.0012, C.kante, { f: 0 }); // prettier-ignore
      }
    }
    return N.fertig();
  }
  // two battens on the floor: there the blanks are piled
  function bock(l, b) {
    const N = FNETZ.neu();
    N.teil('bock').stoff('matt');
    for (const s of [-1, 1])
      N.quader(-b / 2 - 0.05, b / 2 + 0.05, s * l * 0.3 - 0.035, s * l * 0.3 + 0.035, 0, 0.09, C.dunkel, { f: 0.004 });
    return N.fertig();
  }
  // a folded cloth, wet with oil
  function lappen() {
    const N = FNETZ.neu();
    N.teil('lappen').stoff('matt');
    N.quader(-0.052, 0.052, -0.04, 0.04, 0, 0.012, '#d8cfae', { f: 0.005, k: 1 });
    N.quader(-0.046, 0.05, -0.036, 0.034, 0.012, 0.023, '#cfc49e', { f: 0.005, k: 1 });
    return N.fertig();
  }
  function dose() {
    const N = FNETZ.neu();
    N.teil('dose').stoff('metall');
    N.zyl('z', [0, 0, 0], 0.055, 0, 0.13, '#8f979b', { seg: 22, f: 0.002 });
    N.zyl('z', [0, 0, 0], 0.03, 0.13, 0.142, C.zink, { seg: 16, f: 0.002 });
    N.stoff('matt');
    N.dreh('z', [0, 0, 0], [[0.0554, 0.03], [0.0556, 0.03], [0.0556, 0.1], [0.0554, 0.1]], '#b98a3c', { seg: 22 }); // prettier-ignore
    return N.fertig();
  }
  return {
    C,
    KISTE,
    TISCH,
    BALKEN,
    kiste,
    schale,
    kanister,
    tisch,
    balken,
    zwinge,
    rolle,
    eimer,
    unterlage,
    HALT,
    anschlag,
    leiste,
    bock,
    lappen,
    dose,
  };
})();
