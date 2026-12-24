// ===================== V28: what one needs from the glued panels to the smoked board (FMBLOCK, pure) =====================
// Table and press for the block (measures: fert/fert_presse.js), the board its rest stands on in the band sawmill, glue, roller, the box in which oak turns dark over night. Nets of
// triangles (fert/fert_netz.js) in metres; x along the width, +y the front, z up. What moves has a part of its own.
//   FMBLOCK.kiste({ n })   the smoking box for n boards on edge: 'fest', 'front', 'deckel' (its zero is the hinge), 'klappe' (its zero is its upper edge)
//   FMBLOCK.anschlag(w, h) the corner the panels lie in, .leiste(h) a batten in front of them, .HALT where the two battens stand
//   FMBLOCK.unten(w)       the table with the lower half of the press, .oben() its upper half: 'balken', 'laengs', 'platte', .stange(h) a rod: 'stange', 'scheibe', 'mutter';
//                          .klemme() block and wedge between batten and rod, .schluessel() the torque wrench      .AUFBAU how high plate, timber and beam are together
//   FMBLOCK.tisch(w) .klein(w) .anschlagZ(w, h) .ZW   the same with clamps: a low table with runners, a small beam, the corner; .zwinge(h) a clamp h wide open
//   FMBLOCK.KISTE(n)       its measures        .unterlage(l, b, d) .rolle() .eimer() .kanister() .schale() .lappen() .bock(l, b) .klotz(l, b, h)
import { FNETZ } from './fert_netz.js';
import { FPRESSE } from './fert_presse.js';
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
  const { min, max } = Math;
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
  // The press (fert/fert_presse.js): its zero is the underside of the lower beams, in the middle; what lies above the stack has its zero at the stack's upper face
  const Q = FPRESSE.M,
    AUFBAU = Q.balken + Q.laengs[1] + Q.platte;
  // low, because the block weighs half a hundredweight and more: with the press on it the panels lie at the height of a kitchen chair and a half. Narrower than the beams
  // are long, so that the rods go down beside it
  const TISCH = { h: 0.407, l: 1.0, b: 0.48 };
  // a beam: a slot down through either end, the rod is pushed in from the side
  function balken(N, x, y, z, q = 1) {
    const { quader } = N,
      B = Q.balken / 2,
      L = Q.bl / 2,
      s = Q.schlitz / 2,
      y1 = Q.y - 0.014,
      f = { f: 0.004 };
    quader(x - B, x + B, y - y1, y + y1, z, z + Q.balken, C.bau, f);
    for (const v of [-1, 1])
      for (const u of [-1, 1]) {
        const a = [x + (u > 0 ? s : -B), x + (u > 0 ? B : -s)],
          e = [y + (v > 0 ? y1 : -L), y + (v > 0 ? L : -y1)];
        quader(...a, ...e, z, z + Q.balken, C.bau, f);
        // (its end grain)
        if (q) quader(a[0] + 0.004, a[1] - 0.004, y + v * L - 0.0004, y + v * L + 0.0004, z + 0.004, z + Q.balken - 0.004, '#bb9560', { f: 0 }); // prettier-ignore
      }
  }
  const laengs = (N, y, z) =>
    N.quader(-Q.lang / 2, Q.lang / 2, y - Q.laengs[0] / 2, y + Q.laengs[0] / 2, z, z + Q.laengs[1], '#cfae7a', {
      f: 0.004,
    });
  // three layers of plywood glued to one, both faces covered with parcel tape: glue does not hold on it
  function platte(N, z) {
    const { quader } = N,
      X = Q.lang / 2,
      Y = Q.breit / 2,
      d = Q.platte;
    N.stoff('matt');
    quader(-X, X, -Y, Y, z + 0.0012, z + d - 0.0012, '#c7ab84', { f: 0 });
    for (const h of [d / 3, (2 * d) / 3]) {
      quader(-X - 0.0004, X + 0.0004, -Y - 0.0004, Y + 0.0004, z + h - 0.0012, z + h + 0.0012, C.dunkel, { f: 0 });
    }
    N.stoff('lack');
    for (const h of [0, d - 0.0014]) quader(-X, X, -Y, Y, z + h, z + h + 0.0014, '#a27848', { f: 0 });
    // (strip beside strip)
    N.stoff('matt');
    for (let i = 1; i < 10; i++)
      quader(-Y * 1.6 + i * 0.08 - 0.0006, -Y * 1.6 + i * 0.08 + 0.0006, -Y, Y, z + d - 0.0001, z + d + 0.0002, '#7f5c36', { f: 0 }); // prettier-ignore
  }
  function unten(w, l) {
    const N = FNETZ.neu(),
      { quader } = N,
      X = TISCH.l / 2,
      Y = TISCH.b / 2,
      h = TISCH.h;
    N.teil('unten').stoff('matt');
    quader(-X, X, -Y, Y, h - 0.045, h, '#b9986a', { f: 0.004 });
    for (const x of [-X + 0.07, X - 0.07])
      for (const y of [-Y + 0.06, Y - 0.06])
        quader(x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, h - 0.045, C.kante, { f: 0.004 });
    for (const y of [-Y + 0.06, Y - 0.06]) quader(-X + 0.115, X - 0.115, y - 0.02, y + 0.02, 0.1, 0.18, C.kante);
    for (const x of FPRESSE.wo('rahmen', l)) balken(N, x, 0, h);
    for (const v of [-1, 1]) laengs(N, v * w * Q.q, h + Q.balken);
    platte(N, h + Q.balken + Q.laengs[1]);
    return N.fertig();
  }
  // the upper half, part by part: each has its zero where it lies on the one below
  function oben() {
    const N = FNETZ.neu();
    N.teil('balken').stoff('matt');
    balken(N, 0, 0, 0);
    N.teil('laengs').stoff('matt');
    laengs(N, 0, 0);
    N.teil('platte');
    platte(N, 0);
    return N.fertig();
  }
  // ---- what they press with today (Falko, 24.12.2026, 12:15: „Wir nutzen nur Schraubzwingen bisher und … kleine Mini-Balken“): a low table, two runners on it so that the
  // clamps reach under the beams, five small beams below, five above, a clamp at either end of each. The stack lies as high as in the frame
  const ZW = { h: 0.52, lauf: 0.09, l: 1.16, balken: 0.06, luft: 0.035, x: FPRESSE.ZX };
  function tisch(w) {
    const N = FNETZ.neu(),
      { quader } = N,
      X = ZW.l / 2,
      Y = max(0.3, w / 2 + 0.12),
      h = ZW.h;
    N.teil('tisch').stoff('matt');
    quader(-X, X, -Y, Y, h - 0.04, h, '#b9986a', { f: 0.004 });
    for (const x of [-X + 0.07, X - 0.07])
      for (const y of [-Y + 0.06, Y - 0.06])
        quader(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0, h - 0.04, C.kante, { f: 0.004 });
    for (const y of [-Y + 0.06, Y - 0.06]) quader(-X + 0.11, X - 0.11, y - 0.02, y + 0.02, 0.12, 0.2, C.kante);
    for (const y of [-0.07, 0.07]) quader(-X + 0.1, X - 0.1, y - 0.03, y + 0.03, h, h + ZW.lauf, C.bau, { f: 0.003 });
    return N.fertig();
  }
  // a small beam across the stack, wrapped in tape where the glue runs
  function klein(w) {
    const N = FNETZ.neu(),
      b = ZW.balken;
    N.teil('klein').stoff('matt');
    N.quader(-b / 2, b / 2, -w / 2 - 0.075, w / 2 + 0.075, 0, b, C.bau, { f: 0.003 });
    N.quader(-b / 2 - 0.0006, b / 2 + 0.0006, -w / 2 - 0.02, w / 2 + 0.02, -0.0004, b + 0.0004, '#c9a65e', {
      f: 0.003,
    });
    return N.fertig();
  }
  // a rod M16, a metre long, a square of steel and a nut at either end; h: from the underside of the lower to the upper side of the upper beam. Its zero is the lower beam's
  // underside, that of 'scheibe' and 'mutter' the upper beam's upper side. What is too long hangs down below: so the key reaches the upper nut
  function stange(h) {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      [a, d] = Q.stahl,
      [sw, hm] = Q.mutter,
      r = sw / Math.sqrt(3),
      auf = h + d + hm + 0.012;
    N.teil('stange').stoff('metall');
    zyl('z', [0, 0, 0], Q.stange / 2, auf - Q.sl, auf, '#a4aaad', { seg: 10 });
    // (its thread, where one looks: a darker line every now and then)
    for (let i = 0; i < 9; i++)
      zyl('z', [0, 0, 0], Q.stange / 2 + 0.0003, 0.16 + i * 0.05, 0.162 + i * 0.05, '#7f8689', { seg: 10 });
    quader(-a / 2, a / 2, -a / 2, a / 2, -d, 0, C.stahl, { f: 0.001, k: 1 });
    zyl('z', [0, 0, 0], r, -d - hm, -d, C.zink, { seg: 6 });
    N.teil('scheibe').stoff('metall');
    quader(-a / 2, a / 2, -a / 2, a / 2, 0, d, C.stahl, { f: 0.001, k: 1 });
    N.teil('mutter').stoff('metall');
    zyl('z', [0, 0, 0], r, d, d + hm, C.zink, { seg: 6 });
    return N.fertig();
  }
  // between batten and rod: a block (a tenth of a metre long, to be stretched) and a wedge driven in from above; +y to the rod, their zero at the batten
  const KEIL = 0.012;
  function klemme() {
    const N = FNETZ.neu();
    N.teil('klotz').stoff('matt');
    N.quader(-0.0225, 0.0225, 0, 0.1, -0.0225, 0.0225, C.bau, { f: 0.002 });
    N.teil('keil').stoff('matt');
    N.platte('x', [[0, -0.05], [KEIL * 0.6, -0.05], [KEIL * 1.35, 0.075], [0, 0.075]], -0.02, 0.02, '#a87b45'); // prettier-ignore
    return N.fertig();
  }
  // a torque wrench: its zero is the nut's centre at the height of the beam, the handle runs along −x
  const GRIFF = { l: 0.36, h: 0.075 };
  function schluessel() {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      d = Q.stahl[1],
      h = GRIFF.h;
    N.teil('key').stoff('metall');
    zyl('z', [0, 0, 0], 0.0172, d + 0.002, d + 0.05, '#c3c8ca', { seg: 16, f: 0.0015 }); // the socket
    zyl('z', [0, 0, 0], 0.021, h - 0.013, h + 0.013, '#d2d6d8', { seg: 18, f: 0.003 }); // the ratchet
    zyl('x', [0, 0, h], 0.0085, -0.25, -0.015, '#c9cdcf', { seg: 12 });
    zyl('x', [0, 0, h], 0.0125, -0.305, -0.2, '#bfc4c6', { seg: 14, f: 0.0015 }); // the sleeve with the scale
    N.stoff('matt');
    for (let i = 0; i < 6; i++) quader(-0.214 - i * 0.014, -0.2125 - i * 0.014, -0.006, 0.006, h + 0.0118, h + 0.0129, C.schwarz, { f: 0 }); // prettier-ignore
    zyl('x', [0, 0, h], 0.0165, -0.43, -0.3, C.schwarz, { seg: 14, f: 0.003 });
    N.stoff('lack');
    zyl('x', [0, 0, h], 0.0172, -0.312, -0.3, C.rot, { seg: 14 });
    zyl('x', [0, 0, h], 0.0172, -0.434, -0.424, C.rot, { seg: 14 });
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
  // A fixed corner behind the stack and at its end (−x), screwed to the lower plate; w: the panels' breadth, h: how high it reaches; its zero is the corner's foot in the
  // middle of the stack. Two battens in front ('leiste') at the outermost rods, each wedged against its rod: that takes no clamp more, and none is in the way of the press
  // (with clamps the battens stand between the beams, and a clamp across the stack pulls each to the corner's ribs)
  const HALT = { x: Q.x[3], xz: 0.255, dick: 0.018, luft: 0.003, leiste: 0.03 };
  function anschlagZ(w, h) {
    const N = FNETZ.neu(),
      { quader } = N,
      { xz, dick, luft, leiste } = HALT,
      y1 = -w / 2 - luft,
      y0 = y1 - dick,
      x1 = -Q.lang / 2 - luft,
      x0 = x1 - dick;
    N.teil('anschlag').stoff('lack');
    quader(x0, 0.36, y0, y1, 0, h, '#5b3a28', { f: 0.001 });
    quader(x0, x1, y1, w / 2 - 0.05, 0, h, '#5b3a28', { f: 0.001 });
    N.stoff('matt');
    quader(x0 + 0.001, 0.359, y0 + 0.001, y1 - 0.001, h, h + 0.0006, C.bau, { f: 0 });
    quader(x0 + 0.001, x1 - 0.001, y1, w / 2 - 0.051, h, h + 0.0006, C.bau, { f: 0 });
    for (const v of [-1, 1]) quader(v * xz - 0.022, v * xz + 0.022, y0 - leiste, y0, 0, h, C.bau, { f: 0.002 });
    quader(x0 - 0.03, x0, y0, y0 + 0.05, 0, h * 0.9, C.bau, { f: 0.002 });
    return N.fertig();
  }
  function anschlag(w, h) {
    const N = FNETZ.neu(),
      { quader } = N,
      { dick, luft } = HALT,
      y1 = -w / 2 - luft,
      y0 = y1 - dick,
      x1 = -Q.lang / 2 - luft,
      x0 = x1 - dick,
      frei = y1 <= -Q.breit / 2, // as wide as the plate: the corner goes down its edge
      rippe = frei ? 0.014 : 0.03;
    N.teil('anschlag').stoff('lack');
    quader(x0, 0.36, y0, y1, frei ? -Q.platte + 0.004 : 0, h, '#5b3a28', { f: 0.001 });
    quader(x0, x1, y1, min(w / 2 - 0.05, Q.breit / 2), -Q.platte + 0.004, h, '#5b3a28', { f: 0.001 });
    N.stoff('matt');
    // (the edges: plywood), ribs behind it, a corner block, a batten along its foot
    quader(x0 + 0.001, 0.359, y0 + 0.001, y1 - 0.001, h, h + 0.0006, C.bau, { f: 0 });
    quader(x0 + 0.001, x1 - 0.001, y1, min(w / 2 - 0.051, Q.breit / 2), h, h + 0.0006, C.bau, { f: 0 });
    for (const s of [-1, 1]) quader(s * 0.232 - 0.022, s * 0.232 + 0.022, y0 - rippe, y0, 0, h, C.bau, { f: 0.002 });
    if (!frei) quader(-0.4, 0.36, y0 - 0.03, y0, 0, 0.03, C.bau, { f: 0.002 });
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
  // the wooden block under the last of it: three beams side by side, screwed on from below; its zero is its foot
  function klotz(l, b, h) {
    const N = FNETZ.neu(),
      n = 3;
    N.teil('klotzholz').stoff('matt');
    for (let i = 0; i < n; i++) N.quader(-l / 2, l / 2, -b / 2 + (i * b) / n + 0.0008, -b / 2 + ((i + 1) * b) / n - 0.0008, 0, h, i % 2 ? C.bau : '#cbab74', { f: 0.003 }); // prettier-ignore
    return N.fertig();
  }
  // h: its height – two battens on the ground, or on legs, so that nobody has to bend down for every board
  function bock(l, b, h = 0.09) {
    const N = FNETZ.neu(),
      z = h - 0.09;
    N.teil('bock').stoff('matt');
    for (const s of [-1, 1]) {
      const y = s * l * 0.3;
      N.quader(-b / 2 - 0.05, b / 2 + 0.05, y - 0.035, y + 0.035, z, h, C.dunkel, { f: 0.004 });
      if (z < 0.1) continue;
      for (const v of [-1, 1]) N.quader(v * (b / 2) - 0.03, v * (b / 2) + 0.03, y - 0.03, y + 0.03, 0, z, C.bau, { f: 0.003 }); // prettier-ignore
      N.quader(-b / 2 + 0.03, b / 2 - 0.03, y - 0.012, y + 0.012, 0.14, 0.2, C.bau, { f: 0.003 });
    }
    if (z > 0.1) N.quader(-0.03, 0.03, -l * 0.3 + 0.012, l * 0.3 - 0.012, 0.145, 0.195, C.bau, { f: 0.003 });
    return N.fertig();
  }
  // ---- V33: what a long panel is divided with: two battens, a rail across, the circular saw on it (its zero: the blade's plane, the underside of its base, over the axle; it goes +y)
  function latten(l, b, h) {
    const N = FNETZ.neu();
    N.teil('latten').stoff('matt');
    for (const v of [-1, 1]) N.quader(-l / 2, l / 2, (v * b) / 2 - 0.03, (v * b) / 2 + 0.03, 0, h, C.bau, { f: 0.003 });
    return N.fertig();
  }
  function schiene(l) {
    const N = FNETZ.neu();
    N.teil('schiene').stoff('metall');
    N.quader(-0.2, -0.004, -l / 2, l / 2, 0, 0.0045, '#c2c8ca', { f: 0 });
    N.quader(-0.108, -0.094, -l / 2, l / 2, 0.0045, 0.012, '#c2c8ca', { f: 0 });
    N.stoff('matt');
    N.quader(-0.004, 0, -l / 2, l / 2, 0, 0.0045, '#1d2022', { f: 0 });
    for (const x of [-0.17, -0.045]) N.quader(x - 0.012, x + 0.012, -l / 2, l / 2, 0.0045, 0.0052, '#4b5357', { f: 0 });
    return N.fertig();
  }
  const ACHSE = 0.0215; // the blade's axle over the base: 16 cm of blade reach through three panels and the rail
  function kreissaege() {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      dunkel = '#2b3034',
      warn = '#c0692a';
    N.teil('saege').stoff('metall');
    quader(-0.165, 0.028, -0.13, 0.17, 0, 0.004, '#b9bfc1', { f: 0.001 });
    N.stoff('lack');
    // the hood over the blade: a round, a narrower one on it so that its rim looks broken
    for (const [r, x] of [[0.092, 0.016], [0.089, 0.0185]]) // prettier-ignore
      N.platte('x', [[-r, 0.004], ...Array.from({ length: 19 }, (_, i) => [-r * Math.cos((i * Math.PI) / 18), ACHSE + r * Math.sin((i * Math.PI) / 18)]), [r, 0.004]], -x, x, '#8d9599'); // prettier-ignore
    N.stoff('matt');
    // the motor beside it, its handle behind, the knob in front, the cable
    zyl('x', [0, -0.004, 0.066], 0.043, 0.018, 0.15, dunkel, { seg: 22, f: 0.006 });
    zyl('x', [0, -0.004, 0.066], 0.0437, 0.06, 0.07, warn, { seg: 22 });
    for (let i = 0; i < 4; i++)
      zyl('x', [0, -0.004, 0.066], 0.0441, 0.1 + i * 0.01, 0.104 + i * 0.01, '#1c1f21', { seg: 22 });
    rohr([[0.024, 0.03, 0.1], [0.03, -0.01, 0.17], [0.03, -0.06, 0.2], [0.03, -0.15, 0.185], [0.03, -0.185, 0.12], [0.028, -0.12, 0.05]], 0.0165, dunkel, { seg: 12 }); // prettier-ignore
    zyl('z', [0.03, 0.1, 0], 0.012, 0.004, 0.135, dunkel, { seg: 12 });
    zyl('z', [0.03, 0.1, 0], 0.021, 0.13, 0.17, dunkel, { seg: 16, f: 0.008 });
    rohr([[0.03, -0.18, 0.12], [0.06, -0.23, 0.095], [0.13, -0.29, -0.04], [0.2, -0.32, -0.34], [0.23, -0.31, -0.73]], 0.0042, '#17191a', { seg: 6 }); // prettier-ignore
    N.teil('blatt').stoff('metall');
    zyl('x', [0, 0, 0], 0.08, -0.0011, 0.0011, '#cfd4d6', { seg: 40 });
    for (let i = 0; i < 5; i++) {
      const w = (i * 2 * Math.PI) / 5;
      zyl('x', [0, 0.052 * Math.cos(w), 0.052 * Math.sin(w)], 0.0045, -0.0013, 0.0013, '#6d7477', { seg: 8 });
    }
    zyl('x', [0, 0, 0], 0.017, -0.004, 0.004, '#7d8588', { seg: 14 });
    return Object.assign(N.fertig(), {});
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
    AUFBAU,
    KEIL,
    GRIFF,
    kiste,
    schale,
    kanister,
    latten,
    schiene,
    kreissaege,
    ACHSE,
    ZW,
    tisch,
    klein,
    anschlagZ,
    unten,
    oben,
    stange,
    klemme,
    schluessel,
    zwinge,
    rolle,
    eimer,
    unterlage,
    HALT,
    anschlag,
    leiste,
    klotz,
    bock,
    lappen,
    dose,
  };
})();
