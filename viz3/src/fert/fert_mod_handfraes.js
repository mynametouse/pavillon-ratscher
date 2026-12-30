// ===================== V50: the routing place one works by hand, as nets (FMHAND, pure) =====================
// Table, fences, clamps, bridge, three routers, frame and block of fert/fert_handfraes.js – once for the film (gg/gg_fs_handfraes.js) and once for the thing of the planner (fert/fert_typen.js).
// Nets of triangles (fert/fert_netz.js) in metres, in the frame of the scene: x along the front (to the left of him who stands there), +y where he stands, z up. Nobody's name or colours.
//   FMHAND.H                 heights over the ground: tisch, bett (there the thickest of their boards lies), flansch: on that the big router slides        .maesse(B) FHANDF.platz in metres
//   FMHAND.tisch(B)          'tisch' the table with its vacuum, barrel, hose up to the boom, 'schienen' the rails that come with the bridge        .GALGEN(maesse) where the hose leaves the boom        .KABEL(maesse) { kante, rille, schraeg }
//                            at which x the cords of the small routers go over the edge behind
//   FMHAND.exzenter()        'exzenter', 'exzenterv' (the same, mirrored): zero is the pin on the bed, the lever to +x        .SPANN(B) [[x, y, open, shut, part] …] where they stand, degrees
//                            against the clock seen from above        .vorher(B) the size that was there before
//   FMHAND.unterlage(B)      'unterlage' the sheet under a thinner board        .PLATTE(B) { l, b, d, mitte } how large, where        .ABLAGE(B) where it hangs while nobody needs it
//   FMHAND.bruecke(B)        'bruecke' its zero: the middle of what slides on it, on the flanges
//   FMHAND.gross()           'gross' what stands on the bridge, 'grossmotor' what dips, 'planer' the cutter, its zero at its own tip        .GROSS { griff: [x, y, z], tief, port, raus, revolver }
//   FMHAND.klein(B)          'klein', 'kleinmotor', 'acryl' the broad plate, 'kehl', 'schraeg' the cutters (zero at the sole)        .KLEIN the same
//   FMHAND.rahmen(B)         'rahmen' the frame, its zero: the middle of the board's upper face        .klotz(B) 'klotz' its zero: the middle of its lower side        .besen() 'besen'
//   FMHAND.kleines(B)        'fase' the cutter in their small router, 'keil', 'schale', 'probe', 'lehre', 'schieber', 'muffe', 'span'
//   FMHAND.schutz(colour)    what he wears: 'ohr' ear defenders (zero: between his ears), 'brille' glasses (zero: between their hinges), 'buegel' an arm of them (zero: its hinge). Here x is his
//                            right, y where he looks        .TRAGE { ohr, band, scharnier } so wide
//   FMHAND.ORT(B)            where they lie, stand, hang while nobody needs them: { rille, schraeg, kante, rahmen, klotz, besen, schale, probe, lehre, brille, ohr }: [x, y, z, az, kx, ky]
//   FMHAND.still(o)          for fert/fert_typen.js: all of it standing still, o: { bruecke, schraege } 'nein' leaves it out → { L: [[nets, part, place, turns …] …], B, P, brett, kante }
import { FNETZ } from './fert_netz.js';
import { FBRETT } from './fert_brett.js';
import { FHANDF } from './fert_handfraes.js';
export const FMHAND = (() => {
  const { sin, cos, PI, max, sqrt, tan } = Math,
    HM = FHANDF.M,
    mm = v => v / 1000;
  const C = {
    birke: '#c9a06b',
    kante: '#a9824f',
    mdf: '#b58f5f',
    alu: '#b9bfc2',
    stahl: '#9aa1a5',
    dunkel: '#2b3034',
    schwarz: '#17191a',
    gehaeuse: '#59636a',
    warn: '#c0692a',
    gummi: '#1b1d1f',
    rot: '#b3261e',
  };
  const TI = 0.84,
    H = {
      tisch: TI,
      bett: TI + 0.021,
      arm: TI + 0.021 + mm(HM.hoch + 3 + HM.luft), // under the angles of the bridge
      flansch: TI + 0.021 + mm(HM.hoch + 3 + HM.luft + HM.winkel),
    };
  function maesse(B) {
    const P = FHANDF.platz(B);
    return {
      ecke: P.ecke.map(mm),
      mitte: P.mitte.map(mm),
      schiene: mm(P.schiene),
      breit: mm(P.breit),
      park: mm(P.park),
      // the table: the rails end a hand's breadth beyond the bridge, on his left the routers stand
      x0: mm(P.park) - 0.17,
      x1: mm(P.ecke[0]) + 0.67,
      y: mm(P.schiene) + 0.045,
      b: B.b / 1000,
      l: B.l / 1000,
      h: B.h / 1000,
      boden: mm(FHANDF.hoehen(B).boden),
    };
  }
  // ---------------------------------------------------------------- the table ----------------------------------------------------------------
  const GALGEN = P => [P.ecke[0] - 0.27, -0.12, 1.93];
  // … and there, before his eyes, a bar for his glasses and the ear defenders: where it begins, how long it is
  const STANGE = P => [GALGEN(P)[0] + 0.06, GALGEN(P)[1] + 0.1, 1.96, 0.3];
  const BUEGEL = { zu: 86, auf: -11 }; // the right arm of the glasses, turned about its hinge (degrees, with the clock seen from above)
  const TRAGE = { ohr: 0.1, band: 0.147, scharnier: 0.073 };
  const KABEL = P => ({ kante: P.ecke[0] + 0.24, rille: P.ecke[0] + 0.37, schraeg: P.ecke[0] + 0.52 });
  function tisch(B) {
    const N = FNETZ.neu(),
      P = maesse(B),
      { quader, zyl, dreh, rohr } = N,
      { x0, x1, y } = P;
    N.teil('tisch').stoff('matt');
    // a top of glued boards on six legs, a shelf below
    for (let i = 0; i < 4; i++) {
      const a = -y + (i * y) / 2;
      quader(x0, x1, a + 0.0004, a + y / 2 - 0.0004, TI - 0.036, TI, i % 2 ? '#c6a273' : '#bc9765', {
        f: 0.0015,
        k: 1,
      });
    }
    for (const x of [x0 + 0.05, x1 - 0.05])
      for (const s of [-1, 1]) quader(x - 0.035, x + 0.035, s * (y - 0.06) - 0.035, s * (y - 0.06) + 0.035, 0, TI - 0.036, C.birke, { f: 0.003 }); // prettier-ignore
    for (const s of [-1, 1]) quader(x0 + 0.085, x1 - 0.085, s * (y - 0.06) - 0.016, s * (y - 0.06) + 0.016, TI - 0.136, TI - 0.036, C.kante, { f: 0.002 }); // prettier-ignore
    for (const x of [x0 + 0.05, x1 - 0.05]) quader(x - 0.016, x + 0.016, -y + 0.095, y - 0.095, TI - 0.136, TI - 0.036, C.kante, { f: 0.002 }); // prettier-ignore
    for (const x of [x0 + 0.05, x1 - 0.05]) quader(x - 0.016, x + 0.016, -y + 0.095, y - 0.095, 0.1, 0.16, C.kante, { f: 0.002 }); // prettier-ignore
    quader(x0 + 0.085, x1 - 0.085, -y + 0.045, -y + 0.077, 0.1, 0.16, C.kante, { f: 0.002 });
    // the bed the board lies on
    quader(-P.ecke[0] - 0.095, P.ecke[0] + 0.085, -y + 0.095, y - 0.095, TI, H.bett, C.mdf, { f: 0.001, k: 1 });
    anschlaege(N, B, P);
    // two rails for the bridge (a part of their own: they come with it): a round bar on its support, a stop at either end
    N.teil('schienen');
    for (const s of [-1, 1]) {
      const a = s * P.schiene,
        r0 = x0 + 0.03,
        r1 = P.ecke[0] + 0.14;
      N.stoff('metall');
      quader(r0, r1, a - 0.02, a + 0.02, TI, TI + 0.005, C.alu, { f: 0 });
      quader(r0, r1, a - 0.006, a + 0.006, TI + 0.005, TI + 0.018, C.alu, { f: 0 });
      zyl('x', [0, a, TI + 0.024], 0.008, r0, r1, '#d5dadc', { seg: 12 });
      for (let x = r0 + 0.06; x < r1; x += 0.2) for (const v of [-1, 1]) N.schraube('z', x, a + v * 0.0145, TI + 0.005, 0.0032, 0.002); // prettier-ignore
      N.stoff('matt');
      for (const x of [r0, r1]) quader(x - 0.012, x + 0.012, a - 0.02, a + 0.02, TI, TI + 0.04, C.gummi, { f: 0.002 });
    }
    // a line on the table for every step of the bridge
    N.stoff('matt');
    for (let i = 0; i * 0.04 < 2 * P.ecke[0]; i++) {
      const x = P.ecke[0] - mm(HM.plan / 2 - 5) - i * 0.04;
      N.strich(x - 0.0007, x + 0.0007, P.schiene - 0.052, P.schiene - (i % 5 ? 0.034 : 0.026), TI + 0.0004, '#3a2c1c');
    }
    // a mat where the routers stand
    N.teil('tisch').stoff('matt');
    quader(P.ecke[0] + 0.175, x1 - 0.012, -y + 0.012, y - 0.012, TI, TI + 0.003, '#39443f', { f: 0 });
    // (the broad plate lies on two strips there: under it hangs its bush)
    const R0 = ORT(B).rille;
    for (const s of [-1, 1]) quader(R0[0] + s * 0.11 - 0.011, R0[0] + s * 0.11 + 0.011, R0[1] - P.breit * 0.42, R0[1] + P.breit * 0.42, TI + 0.003, TI + 0.011, C.birke, { f: 0.0008 }); // prettier-ignore
    // two pegs at the front edge for the frame, two for the block
    N.stoff('metall');
    const peg = (x, h) => zyl('y', [x, 0, TI - 0.022], 0.004, y, y + h, C.stahl, { seg: 8 });
    for (const x of [-0.11, 0.11]) peg(x1 - 0.32 + x, 0.05);
    for (const x of [-0.08, 0.08]) peg(x0 + 0.24 + x, 0.055);
    for (const b of [0.17, -0.055]) zyl('x', [0, b, TI - 0.022], 0.004, x0 - 0.03, x0, C.stahl, { seg: 8 });
    // the cords of the three small ones go over the edge behind, to a strip of sockets under the table
    N.stoff('matt');
    const K = KABEL(P);
    for (const x of Object.values(K)) rohr([[x, -y + 0.01, TI + 0.004], [x, -y - 0.004, TI + 0.002], [x, -y - 0.009, TI - 0.02], [x, -y - 0.009, TI - 0.12], [x + 0.004, -y - 0.026, TI - 0.2]], 0.0036, '#141617', { seg: 6 }); // prettier-ignore
    N.stoff('lack');
    quader(K.kante - 0.05, K.schraeg + 0.05, -y - 0.046, -y - 0.004, TI - 0.245, TI - 0.2, '#e4e2dc', { f: 0.003, k: 1 }); // prettier-ignore
    // ---- the vacuum on the ground, before it a barrel with a cyclone: a block gives three buckets of chips
    const fx = x0 + 0.27,
      vx = fx + 0.64;
    N.stoff('matt');
    quader(vx - 0.2, vx + 0.2, -0.2, 0.2, 0.07, 0.3, '#3a4145', { f: 0.014 });
    for (const a of [-0.17, 0.17]) for (const b of [-0.15, 0.15]) zyl('x', [0, b, 0.045], 0.045, vx + a - 0.018, vx + a + 0.018, C.gummi, { seg: 14, f: 0.004 }); // prettier-ignore
    N.stoff('lack');
    quader(vx - 0.19, vx + 0.19, -0.19, 0.19, 0.302, 0.42, '#8d9599', { f: 0.022 });
    quader(vx - 0.05, vx + 0.05, 0.188, 0.194, 0.33, 0.39, C.warn, { f: 0.002, k: 1 });
    dreh('z', [fx, -0.02, 0], [[0, 0.02], [0.16, 0.02], [0.17, 0.035], [0.18, 0.42], [0.186, 0.425], [0.186, 0.44], [0, 0.44]], '#40606a', { seg: 26 }); // prettier-ignore
    N.stoff('matt');
    dreh('z', [fx, -0.02, 0], [[0.035, 0.44], [0.035, 0.47], [0.085, 0.64], [0.09, 0.645], [0.09, 0.7], [0, 0.7]], '#23282b', { seg: 22 }); // prettier-ignore
    const schlauch = (L, r) => rohr(FNETZ.linie(L, 6), r, '#33393c', { seg: 10 });
    schlauch([[fx, -0.02, 0.7], [fx + 0.02, -0.02, 0.74], [fx + 0.16, 0.0, 0.755], [vx - 0.36, 0.06, 0.6], [vx - 0.27, 0.1, 0.38], [vx - 0.19, 0.1, 0.34]], 0.02); // prettier-ignore
    // a post at the corner behind on his right, a boom from there to over the board: hose and cord hang from above and lie in nobody's way
    const G = GALGEN(P),
      px = x0 + 0.06,
      py = -y - 0.02,
      weit = Math.hypot(G[0] - px, G[1] - py),
      ux = (G[0] - px) / weit,
      uy = (G[1] - py) / weit,
      auf = (w, z, q = 0) => [px + ux * w - uy * q, py + uy * w + ux * q, z];
    N.stoff('metall');
    rohr([[px, py, 0.55], [px, py, 1.76], auf(0.03, 1.87), auf(0.1, 1.945), auf(0.2, 1.965), auf(weit - 0.01, 1.972)], 0.013, C.stahl, { seg: 10 }); // prettier-ignore
    rohr([[px, py, 1.5], auf(0.36, 1.955)], 0.007, C.stahl, { seg: 8 });
    for (const z of [TI - 0.09, TI - 0.02]) quader(px - 0.03, px + 0.03, py - 0.018, -y, z - 0.012, z + 0.012, C.stahl, { f: 0.002 }); // prettier-ignore
    schlauch([[fx - 0.085, -0.06, 0.67], [fx - 0.13, -0.18, 0.665], [px + 0.06, py + 0.05, 0.69], [px + 0.036, py - 0.012, 0.95], [px + 0.035, py - 0.012, 1.68], auf(0.05, 1.84, -0.03), auf(0.15, 1.922, -0.012), auf(0.3, 1.937), auf(weit - 0.07, 1.94), auf(weit - 0.008, 1.925), [G[0], G[1], G[2] - 0.035]], 0.0185); // prettier-ignore
    const [sx, sy, sz, sl] = STANGE(P);
    N.stoff('metall');
    rohr([auf(weit - 0.03, 1.972), [G[0] + 0.012, G[1] + 0.05, 1.968], [sx - 0.02, sy - 0.01, sz + 0.002], [sx, sy, sz], [sx + sl, sy, sz]], 0.0055, C.stahl, { seg: 8 }); // prettier-ignore
    const br = ORT(B).brille;
    rohr([[br[0], sy, sz], [br[0], sy - 0.004, sz - 0.022], [br[0], sy + 0.002, sz - 0.034], [br[0], sy + 0.012, sz - 0.036], [br[0], sy + 0.02, sz - 0.027]], 0.0018, C.stahl, { seg: 6 }); // prettier-ignore
    N.stoff('matt');
    dreh('x', [sx + sl, sy, sz], [[0, -0.008], [0.011, -0.008], [0.011, 0.008], [0, 0.008]], C.gummi, { seg: 12 }); // prettier-ignore
    for (const z of [1.0, 1.3, 1.6]) quader(px - 0.016, px + 0.054, py - 0.033, py + 0.008, z - 0.006, z + 0.006, C.gummi, { f: 0 }); // prettier-ignore
    for (const w of [0.32, 0.52]) N.mit(FNETZ.reihe(FNETZ.an(...auf(w, 1.956)), FNETZ.um.z(Math.atan2(uy, ux))), () => quader(-0.006, 0.006, -0.02, 0.02, -0.042, 0.032, C.gummi, { f: 0 })); // prettier-ignore
    // a strip of sockets with its red switch at the front, within reach of the hip
    N.stoff('lack');
    quader(-0.16, 0.16, y, y + 0.03, TI - 0.1, TI - 0.055, '#e4e2dc', { f: 0.003, k: 1 });
    quader(-0.148, -0.118, y + 0.03, y + 0.036, TI - 0.09, TI - 0.066, C.rot, { f: 0.001, k: 1 });
    N.stoff('matt');
    for (let i = 0; i < 4; i++) N.scheibe('y', [-0.07 + i * 0.062, y + 0.0304, TI - 0.0775], 0.019, 0, '#c9c6be', '#b4b1a9'); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- what holds the board ----------------------------------------------------------------
  // Two fences are the corner behind at his left. In front and at the right an eccentric stands in a hole of the bed, every size has its own two. Shutting, both of them turn so that they
  // pull the board into its corner: the one in front against the clock, the one at the right with it. Under a thinner board lies a sheet, so that its upper face is as high as that of the others
  const EX = { r: 0.025, e: 0.005, h: mm(HM.wand) - 0.002, hebel: 0.085 },
    GROESSEN = [
      [298, 198, 25],
      [398, 250, 30],
      [498, 300, 35],
    ];
  const SPANN = B => {
    const { ecke, l, b } = maesse(B);
    return [
      [ecke[0] - l * 0.5, ecke[1] + b + EX.r + EX.e, 112, 176, 'exzenterv'],
      [ecke[0] - l - EX.r - EX.e, ecke[1] + b * 0.52, 158, 94, 'exzenter'],
    ];
  };
  // the other one of their three sizes that was on this table before
  const vorher = B => FBRETT.ok(B.b > 270 ? { l: 398, b: 250, h: 30 } : { l: 498, b: 300, h: 35 });
  // so large is the sheet under the board, so thick (metres); it lies in the same corner
  const PLATTE = B => {
    const P = maesse(B);
    return { l: P.l - 0.016, b: P.b - 0.016, d: P.boden, mitte: [P.ecke[0] - P.l / 2 + 0.008, P.ecke[1] + P.b / 2 - 0.008] }; // prettier-ignore
  };
  // fences and holes, as they are on every table
  function anschlaege(N, B, P) {
    const { quader } = N,
      [cx, cy] = P.ecke,
      h = mm(HM.wand),
      z = H.bett,
      w = 0.058,
      s = 0.009; // (in the corner a gap: there the chips go out)
    N.stoff('matt');
    quader(-cx - 0.06, cx - s, cy - w, cy, z, z + h, C.birke, { f: 0.0008, k: 1 });
    quader(cx, cx + w, cy + s, -cy + 0.03, z, z + h, C.birke, { f: 0.0008, k: 1 });
    N.stoff('metall');
    for (const x of [-cx + 0.02, 0, cx - 0.08]) N.schraube('z', x, cy - w / 2, z + h, 0.0045, 0.0012);
    for (const y of [cy + 0.05, -cy - 0.03]) N.schraube('z', cx + w / 2, y, z + h, 0.0045, 0.0012);
    // one, two, three strokes beside a hole: the small, the middle, the large board
    N.stoff('matt');
    const G = GROESSEN.map(([l, b, h1]) => FBRETT.ok({ l, b, h: h1 }));
    if (!G.some(g => g.l === B.l && g.b === B.b)) G.push(B);
    G.forEach((g, i) => {
      SPANN(g).forEach(([x, y], j) => {
        N.scheibe('z', [x, y, z + 0.0003], 0.0048, 0, '#2a1d10', '#2a1d10');
        for (let k = 0; k <= i && i < 3; k++) {
          const a = x + (j ? -0.012 - k * 0.004 : 0.012 + k * 0.004);
          N.strich(a - 0.0008, a + 0.0008, y - 0.005, y + 0.005, z + 0.0004, '#3a2c1c');
        }
      });
    });
  }
  // 'unterlage' the sheet, its zero the middle of its lower side
  function unterlage(B) {
    const N = FNETZ.neu(),
      U = PLATTE(B);
    N.teil('unterlage').stoff('matt');
    if (U.d > 0.0005) N.quader(-U.l / 2, U.l / 2, -U.b / 2, U.b / 2, 0, U.d, '#d5b27e', { f: 0.0006, k: 1 });
    return N.fertig();
  }
  // where the sheets hang that are not needed: at the right end of the table, near its front corner, so that one reaches them round it
  const ABLAGE = B => {
    const { x0 } = maesse(B),
      U = PLATTE(B);
    return [x0 - 0.004, B.b > 224 ? 0.17 : -0.055, TI - 0.01 - U.l / 2, 0, 0, 90];
  };
  function exzenter() {
    const N = FNETZ.neu(),
      { r, e, h, hebel } = EX;
    // the disc stands off its pin, across the lever; that is as thin as the disc and stays under every cutter
    for (const [name, v] of [
      ['exzenter', -1],
      ['exzenterv', 1],
    ]) {
      const U = [];
      for (let i = 0; i <= 18; i++) {
        const a = (28 + (304 * i) / 18) * (PI / 180);
        U.push([r * cos(a), v * e + r * sin(a)]);
      }
      U.push([hebel - 0.007, v * e * 0.4 - 0.01], [hebel, v * e * 0.4 - 0.003], [hebel, v * e * 0.4 + 0.004], [hebel - 0.007, v * e * 0.4 + 0.01]); // prettier-ignore
      N.teil(name).stoff('matt');
      N.platte('z', U, 0, h, C.kante);
      N.stoff('metall');
      N.schraube('z', 0, 0, h, 0.0062, 0.001);
    }
    return N.fertig();
  }
  // ---------------------------------------------------------------- the bridge ----------------------------------------------------------------
  function bruecke(B) {
    const N = FNETZ.neu(),
      P = maesse(B),
      { quader, zyl } = N,
      a = mm(HM.halb),
      F = H.flansch,
      L = P.schiene + 0.038;
    N.teil('bruecke').stoff('metall');
    // two angles: on their lower legs slides the plate, between their upper ones it is led
    for (const s of [-1, 1]) {
      const i = s * (a - 0.003),
        o = s * a;
      quader(Math.min(i, o), Math.max(i, o), -L, L, H.arm - F, H.arm - F + 0.04, C.alu, { f: 0.0006, k: 1 });
      quader(Math.min(s * (a - 0.03), i), Math.max(s * (a - 0.03), i), -L, L, H.arm - F, 0, C.alu, { f: 0 });
    }
    // a cross piece at either end, the bearings on the rails
    for (const s of [-1, 1]) {
      quader(-a, a, s * (L - 0.006) - 0.006, s * (L - 0.006) + 0.006, H.arm - F, H.arm - F + 0.04, C.alu, { f: 0.0008, k: 1 }); // prettier-ignore
      quader(-a, a, s * P.schiene - 0.03, s * P.schiene + 0.03, H.arm - F - 0.007, H.arm - F, '#a7aeb2', { f: 0.001, k: 1 }); // prettier-ignore
      for (const x of [-0.078, 0.078]) {
        quader(x - 0.024, x + 0.024, s * P.schiene - 0.0225, s * P.schiene + 0.0225, TI + 0.0085 - F, H.arm - F - 0.007, '#c3c9cc', { f: 0.002 }); // prettier-ignore
        for (const v of [-1, 1]) for (const u of [-1, 1]) N.schraube('z', x + u * 0.016, s * P.schiene + v * 0.021, H.arm - F, 0.0034, 0.002); // prettier-ignore
      }
    }
    // a bar in front to pull it by, the pointer for the lines on the table
    N.stoff('matt');
    zyl('x', [0, L + 0.02, H.arm - F + 0.02], 0.0095, -0.055, 0.055, C.dunkel, { seg: 14, f: 0.003 });
    N.stoff('metall');
    for (const x of [-0.045, 0.045]) zyl('y', [x, 0, H.arm - F + 0.02], 0.004, L, L + 0.02, C.stahl, { seg: 8 });
    N.stoff('lack');
    N.platte('z', [[0, P.schiene - 0.052], [0.008, P.schiene - 0.034], [-0.008, P.schiene - 0.034]], H.arm - F - 0.004, H.arm - F - 0.002, C.rot); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- the routers ----------------------------------------------------------------
  // Two columns, on them the motor with its two grips: pressed down it dips, let go the springs lift it, and the cutter stands over its sole again.
  const HUB = 0.045, // … so far
    GROSS = { griff: [0.12, 0, 0.112], r: 0.0165, tief: HUB, port: [0.062, -0.128, 0.056], raus: [0.15, -0.62, 0.77], revolver: [-0.049, 0.049, 0.05], h: 0.292, kord: [0, -0.078, 0.292] }, // prettier-ignore
    KLEIN = { griff: [0.088, 0, 0.092], r: 0.019, tief: HUB, port: [0.05, -0.104, 0.05], raus: [0.15, -0.62, 0.77], h: 0.232, kord: [0, -0.063, 0.232] }; // prettier-ignore
  // a router of this size: its base's radius, its motor's, its height; both parts with their zero at the underside of the base, the motor as it is when it is pressed down
  function fraese(N, name, { sohle, motor, h, saeule, griff, gr, port, knauf }) {
    const { quader, zyl, dreh, rohr } = N,
      z = 0.009;
    N.fein(1.35);
    N.teil(name).stoff('metall');
    // the base is a ring one looks through, a clear shield before the cutter
    N.ring('z', kreis(sohle, 28), kreis(sohle * 0.42, 28), 0, z, '#a3aaae');
    N.stoff('matt');
    N.ring('z', kreis(sohle - 0.002, 28), kreis(sohle * 0.42, 28), -0.0004, 0.0002, C.schwarz);
    N.stoff('metall');
    for (const s of [-1, 1]) zyl('z', [s * saeule, 0, 0], 0.0075, z, h * 0.74, '#d5dadc', { seg: 12 });
    // the stop with its three steps, and where the dust leaves
    zyl('z', [-sohle * 0.6, sohle * 0.6, 0], 0.0125, z, z + 0.008, C.dunkel, { seg: 16 });
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3;
      zyl('z', [-sohle * 0.6 + 0.0068 * cos(a), sohle * 0.6 + 0.0068 * sin(a), 0], 0.0028, z + 0.008, z + 0.013 + i * 0.006, '#d0b060', { seg: 8 }); // prettier-ignore
    }
    N.stoff('matt');
    rohr([[port[0] * 0.55, -sohle * 0.5, 0.026], [port[0] * 0.85, port[1] * 0.78, 0.031], [port[0], port[1], port[2]]], 0.0165, C.dunkel, { seg: 14 }); // prettier-ignore
    N.stoff('glas');
    dreh('z', [0, 0, 0], [[sohle * 0.46, z], [sohle * 0.46, 0.052], [sohle * 0.45, 0.052], [sohle * 0.45, z]], '#e9f3f4', { seg: 24, von: PI / 2 - 1.1, bis: PI / 2 + 1.1 }); // prettier-ignore
    N.teil(name + 'motor').stoff('metall');
    // collet and nut, the bridge between the columns
    dreh('z', [0, 0, 0], [[0.0062, 0.013], [0.0105, 0.0135], [0.0125, 0.017], [0.0125, 0.031], [0.0085, 0.034], [0.0085, 0.062]], '#8b9296', { seg: 6 }); // prettier-ignore
    N.stoff('lack');
    quader(-saeule - 0.017, saeule + 0.017, -0.024, 0.024, 0.062, 0.094, '#8d9599', { f: 0.006, k: 1 });
    dreh('z', [0, 0, 0], [[motor * 0.78, 0.058], [motor * 0.98, 0.066], [motor, 0.074], [motor, h * 0.62], [motor * 0.96, h * 0.7], [motor * 0.9, h * 0.72]], C.gehaeuse, { seg: 28 }); // prettier-ignore
    zyl('z', [0, 0, 0], motor * 0.985, h * 0.72, h * 0.737, C.warn, { seg: 28 });
    N.stoff('matt');
    dreh('z', [0, 0, 0], [[motor * 0.94, h * 0.737], [motor * 0.95, h * 0.9], [motor * 0.86, h * 0.965], [motor * 0.5, h], [0, h]], C.dunkel, { seg: 28 }); // prettier-ignore
    for (let i = 0; i < 16; i++) N.mit(FNETZ.um.z((i / 16) * 2 * PI + 0.1), () => quader(motor * 0.92, motor * 0.955, -0.0025, 0.0025, h * 0.78, h * 0.87, '#0c0e0f', { f: 0 })); // prettier-ignore
    // the two grips
    for (const s of [-1, 1]) {
      N.stoff('lack');
      const bis = knauf ? griff[0] : griff[0] - 0.042;
      quader(s > 0 ? motor * 0.9 : -bis, s > 0 ? bis : -motor * 0.9, -0.014, 0.014, griff[2] - 0.012, griff[2] + 0.01, '#8d9599', { f: 0.004, k: 1 }); // prettier-ignore
      N.stoff('matt');
      if (knauf)
        dreh('z', [s * griff[0], 0, 0], [[0, griff[2] - 0.02], [gr * 0.75, griff[2] - 0.018], [gr, griff[2] - 0.006], [gr, griff[2] + 0.01], [gr * 0.72, griff[2] + 0.024], [0, griff[2] + 0.027]], C.schwarz, { seg: 18, weich: 1 }); // prettier-ignore
      // (a bar across, one holds it as a handlebar)
      else zyl('x', [0, 0, griff[2]], gr, s * griff[0] - 0.047, s * griff[0] + 0.047, C.schwarz, { seg: 18, f: 0.006 }); // prettier-ignore
    }
    // the rod of the stop, the lever that holds it down, the cord's sleeve
    N.stoff('metall');
    zyl('z', [-sohle * 0.6, sohle * 0.6, 0], 0.0035, z + 0.02, h * 0.55, '#d5dadc', { seg: 8 });
    quader(-sohle * 0.6 - 0.006, -sohle * 0.6 + 0.02, sohle * 0.6 - 0.024, sohle * 0.6 + 0.006, 0.07, 0.086, '#8d9599', { f: 0.002, k: 1 }); // prettier-ignore
    N.stoff('lack');
    rohr([[motor * 0.6, motor * 0.75, 0.1], [motor * 0.95, motor * 1.02, 0.1], [motor * 1.25, motor * 0.95, 0.098]], 0.0052, C.warn, { seg: 8 }); // prettier-ignore
    N.stoff('matt');
    rohr([[0, -motor * 0.8, h * 0.9], [0, -motor * 1.15, h * 0.93], [0, -motor * 1.5, h]], t => 0.0075 - 0.003 * t, C.schwarz, { seg: 8 }); // prettier-ignore
    N.fein(1);
  }
  const kreis = (r, n) => Array.from({ length: n }, (_, i) => [r * cos((2 * PI * i) / n), r * sin((2 * PI * i) / n)]);
  function gross() {
    const N = FNETZ.neu(),
      { quader, dreh } = N,
      p = mm(HM.platte),
      a = mm(HM.halb) - 0.0036,
      b = mm(HM.schlitten);
    N.teil('gross').stoff('lack');
    // its plate slides on the flanges, a brush under it closes the gap to the wood
    N.ring('z', eckig(a, b, 28), kreis(0.036, 28), 0, p, '#3b4347');
    N.stoff('matt');
    dreh('z', [0, 0, 0], [[0.041, 0], [0.0405, -0.0115], [0.0375, -0.0115], [0.038, 0]], '#4a4038', { seg: 30 }); // prettier-ignore
    const R = FNETZ.an(0, 0, p);
    N.mit(R, () => fraese(N, 'gross', { sohle: 0.082, motor: 0.052, h: GROSS.h - p, saeule: 0.058, griff: [GROSS.griff[0], 0, GROSS.griff[2] - p], gr: GROSS.r, port: [GROSS.port[0], GROSS.port[1], GROSS.port[2] - p] })); // prettier-ignore
    // the cutter: a flat body with three plates of hard metal, 50 mm wide
    N.teil('planer').stoff('metall');
    dreh('z', [0, 0, 0], [[0, 0.0008], [0.0225, 0.0008], [0.0245, 0.002], [0.0245, 0.01], [0.019, 0.0135], [0.006, 0.0145], [0.006, 0.045]], '#6d7478', { seg: 24 }); // prettier-ignore
    for (let i = 0; i < 3; i++) N.mit(FNETZ.um.z((i * 2 * PI) / 3), () => quader(0.0118, 0.025, -0.0008, 0.0022, 0, 0.0112, '#d8b84e', { f: 0 })); // prettier-ignore
    return N.fertig();
  }
  // a rectangle as many points as a ring wants, seen from the middle
  function eckig(a, b, n) {
    return Array.from({ length: n }, (_, i) => {
      const w = (2 * PI * i) / n,
        c = cos(w),
        s = sin(w),
        k = Math.min(a / max(1e-9, Math.abs(c)), b / max(1e-9, Math.abs(s)));
      return [c * k, s * k];
    });
  }
  function klein(B) {
    const N = FNETZ.neu(),
      { quader, dreh } = N,
      P = maesse(B);
    fraese(N, 'klein', { sohle: 0.074, motor: 0.042, h: KLEIN.h, saeule: 0.049, griff: KLEIN.griff, gr: KLEIN.r, port: KLEIN.port, knauf: true }); // prettier-ignore
    // the broad plate: one sees the groove through it. Under it the bush that runs along the frame
    const A = P.breit / 2,
      d = mm(HM.acryl);
    N.teil('acryl').stoff('glas');
    N.ring('z', eckig(A, A, 28), kreis(0.021, 28), 0, d, '#dbeef2');
    N.stoff('metall');
    dreh('z', [0, 0, 0], [[0.0128, -0.0055], [mm(HM.huelse), -0.0055], [mm(HM.huelse), 0.0002], [0.021, 0.0002], [0.021, 0.002], [0.0128, 0.002]], '#c7a04a', { seg: 26 }); // prettier-ignore
    for (const x of [-1, 1]) for (const y of [-1, 1]) N.schraube('z', x * 0.052, y * 0.034, d, 0.0036, 0.0002);
    // the round nose: its zero is the underside of the broad plate; it reaches through the frame into the wood
    const rr = B.rr / 1000,
      t = mm(HM.rahmen + B.rt),
      Q = [[0, -t]];
    for (const q of [0.4, 0.75, 0.95, 1]) Q.push([q * rr, -t + rr * (1 - sqrt(1 - q * q))]);
    N.teil('kehl').stoff('metall');
    dreh('z', [0, 0, 0], [...Q, [rr, -t + 0.014], [0.004, -t + 0.017], [0.004, 0.03]], '#cfd4d6', { seg: 18 });
    for (const s of [-1, 1]) quader(s > 0 ? 0.001 : -rr - 0.0003, s > 0 ? rr + 0.0003 : -0.001, -0.0009, 0.0009, -t + rr * 0.6, -t + 0.013, '#4c5357', { f: 0 }); // prettier-ignore
    // the chamfering cutter: its bearing below, its zero the sole. As deep as in the last round
    const rb = mm(HM.lager),
      tief = B.unten === 'schweizer' ? B.tief / 1000 : 0.003,
      k = tan(((B.unten === 'schweizer' ? B.winkel : 45) * PI) / 180),
      hs = 0.0157;
    N.teil('schraeg').stoff('metall');
    dreh('z', [0, 0, 0], [[0, -tief - 0.008], [0.0035, -tief - 0.008], [0.0035, -tief - 0.0055], [rb, -tief - 0.0055], [rb, -tief - 0.0006], [rb + 0.0006, -tief], [rb + hs / k, -tief + hs], [rb + hs / k, -tief + hs + 0.002], [0.004, -tief + hs + 0.005], [0.004, 0.03]], '#cfd4d6', { seg: 20 }); // prettier-ignore
    for (const s of [-1, 1]) N.platte('y', s > 0 ? [[rb, -tief], [rb + hs / k + 0.0004, -tief + hs], [0.004, -tief + hs]] : [[-rb, -tief], [-0.004, -tief + hs], [-rb - hs / k - 0.0004, -tief + hs]], -0.0011, 0.0011, '#7b8286'); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- frame, block, small things ----------------------------------------------------------------
  // its opening is as much larger than the groove's middle line as the bush is wide; four strips under it lie round the board, two of them soft
  function rahmen(B) {
    const N = FNETZ.neu(),
      { quader } = N,
      l = B.l / 2000,
      b = B.b / 2000,
      i = mm(B.ra - HM.huelse),
      s = mm(HM.steg),
      d = mm(HM.rahmen),
      t = mm(HM.leiste),
      c = max(10, B.ecke + 6 - B.ra) + HM.huelse,
      um = (L, W, r) => FBRETT.umriss(L * 1000, W * 1000, r, 0, 6).slice(1, -1).map(p => p.map(mm)); // prettier-ignore
    N.teil('rahmen').stoff('matt');
    N.ring('z', um(2 * (l - i + s), 2 * (b - i + s), 14), um(2 * (l - i), 2 * (b - i), c), 0, d, C.birke, { innen: C.kante }); // prettier-ignore
    const n = 0.0008,
      w = 0.018;
    // (the corner behind at his left is the measure, the other two give way by foam rubber)
    quader(-l * 0.8, l * 0.8, -b - n - w, -b - n, -t, 0, C.kante, { f: 0.0015 });
    quader(l + n, l + n + w, -b * 0.75, b * 0.75, -t, 0, C.kante, { f: 0.0015 });
    quader(-l * 0.8, l * 0.8, b + 0.003, b + 0.003 + w, -t, 0, C.kante, { f: 0.0015 });
    quader(-l - 0.003 - w, -l - 0.003, -b * 0.75, b * 0.75, -t, 0, C.kante, { f: 0.0015 });
    quader(-l * 0.8, l * 0.8, b + 0.0004, b + 0.003, -t + 0.001, -0.001, C.dunkel, { f: 0 });
    quader(-l - 0.003, -l - 0.0004, -b * 0.75, b * 0.75, -t + 0.001, -0.001, C.dunkel, { f: 0 });
    return N.fertig();
  }
  function klotz(B) {
    const N = FNETZ.neu(),
      r = mm(HM.blockRand),
      l = B.l / 2000 - r,
      b = B.b / 2000 - r,
      h = mm(HM.block);
    N.teil('klotz').stoff('matt');
    N.quader(-l, l, -b, b, 0.002, h - 0.002, C.birke, { f: 0.0015, k: 1 });
    for (const [a, e] of [[0, 0.002], [h - 0.002, h]]) N.quader(-l + 0.004, l - 0.004, -b + 0.004, b - 0.004, a, e, '#2f3f39', { f: 0 }); // prettier-ignore
    return N.fertig();
  }
  // a small hand brush: its zero under the bristles, its grip to him (+y)
  function besen() {
    const N = FNETZ.neu(),
      { quader, rohr } = N;
    N.teil('besen').stoff('matt');
    quader(-0.026, 0.026, -0.13, 0.03, 0.032, 0.046, '#b98d58', { f: 0.004 });
    quader(-0.022, 0.022, -0.126, 0.024, 0, 0.032, '#3a2f26', { f: 0.003 });
    rohr(
      [
        [0, 0.02, 0.04],
        [0, 0.07, 0.044],
        [0, 0.15, 0.052],
      ],
      t => 0.0125 - 0.002 * t,
      '#b98d58',
      { seg: 12 }
    );
    return N.fertig();
  }
  // 'fase' the cutter in their small router (zero: the underside of its base), 'keil' a thin wedge (it lies along x, its thin end at −x), 'schale' where the wedges lie, 'probe' a piece
  // left over, on which every depth is tried first, 'lehre' the caliper, 'schieber' its slide, 'muffe' the end of the hose (its mouth at zero, the hose to +z), 'span' a chip
  function kleines(B) {
    const N = FNETZ.neu(),
      { quader, zyl, dreh, platte } = N,
      rund = B.kante === 'rund',
      rb = mm(HM.lager),
      t = mm(rund ? HM.rund : HM.fase);
    N.teil('fase').stoff('metall');
    const bogen = rund
      ? [0, 0.35, 0.7, 0.92, 1].map(q => [rb + t * q, -t + sqrt(max(0, t * t - (t - t * q) ** 2))])
      : [
          [rb, -t],
          [rb + 0.009, -t + 0.009],
        ];
    dreh('z', [0, 0, 0], [[0, -t - 0.007], [0.0035, -t - 0.007], [0.0035, -t - 0.005], [rb, -t - 0.005], [rb, -t - 0.0004], ...bogen, [0.004, 0.011], [0.004, 0.02]], '#cfd4d6', { seg: 18 }); // prettier-ignore
    N.teil('keil').stoff('matt');
    platte(
      'y',
      [
        [-0.032, 0],
        [0.032, 0],
        [0.032, 0.0026],
        [-0.032, 0.0003],
      ],
      -0.0045,
      0.0045,
      '#e0c79a'
    );
    N.teil('schale');
    quader(-0.05, 0.05, -0.032, 0.032, 0, 0.004, C.kante, { f: 0.001 });
    for (const v of [-1, 1]) {
      quader(-0.05, 0.05, v * 0.03 - 0.002, v * 0.03 + 0.002, 0.004, 0.02, C.birke, { f: 0.0006 });
      quader(v * 0.048 - 0.002, v * 0.048 + 0.002, -0.028, 0.028, 0.004, 0.02, C.birke, { f: 0.0006 });
    }
    for (let i = 0; i < 7; i++) quader(-0.034 + (i % 2) * 0.004, 0.03 + (i % 3) * 0.004, -0.024 + i * 0.0068, -0.0185 + i * 0.0068, 0.004, 0.0075 + (i % 3) * 0.0012, '#e0c79a', { f: 0 }); // prettier-ignore
    // (of oak, with a piece of the groove and the chamfer all three depths were tried on)
    N.teil('probe');
    platte('y', [[-0.06, 0], [0.06, 0], [0.06, 0.03], [0.057, 0.033], [0.036, 0.033], [0.034, 0.0295], [0.03, 0.028], [0.026, 0.0295], [0.024, 0.033], [-0.05, 0.033], [-0.06, 0.023]], -0.04, 0.04, '#b98a52'); // prettier-ignore
    N.teil('lehre').stoff('metall');
    quader(-0.09, 0.09, -0.008, 0.008, 0, 0.0035, C.stahl, { f: 0.0006 });
    platte(
      'z',
      [
        [-0.09, 0.008],
        [-0.076, 0.008],
        [-0.082, 0.046],
        [-0.09, 0.046],
      ],
      0,
      0.0035,
      C.stahl
    );
    platte(
      'z',
      [
        [-0.09, -0.008],
        [-0.09, -0.024],
        [-0.086, -0.024],
        [-0.078, -0.008],
      ],
      0,
      0.0035,
      C.stahl
    );
    for (let i = 0; i < 24; i++) N.strich(-0.066 + i * 0.006, -0.0656 + i * 0.006, -0.0075, i % 5 ? -0.003 : 0, 0.0037, '#20262a'); // prettier-ignore
    N.teil('schieber');
    quader(-0.018, 0.02, -0.011, 0.011, -0.0012, 0.0052, '#c4cacd', { f: 0.0008 });
    platte(
      'z',
      [
        [-0.018, 0.011],
        [-0.004, 0.011],
        [-0.012, 0.046],
        [-0.018, 0.046],
      ],
      0,
      0.0035,
      '#c4cacd'
    );
    platte(
      'z',
      [
        [-0.018, -0.011],
        [-0.018, -0.024],
        [-0.0145, -0.024],
        [-0.008, -0.011],
      ],
      0,
      0.0035,
      '#c4cacd'
    );
    N.teil('muffe').stoff('matt');
    dreh('z', [0, 0, 0], [[0.0168, 0], [0.0202, 0], [0.0205, 0.03], [0.0225, 0.034], [0.0225, 0.05], [0.0192, 0.054], [0.0187, 0.075], [0.0165, 0.075]], '#1d2123', { seg: 18 }); // prettier-ignore
    for (let i = 0; i < 4; i++) zyl('z', [0, 0, 0], 0.0232, 0.0362 + i * 0.0036, 0.0378 + i * 0.0036, '#2f3538', { seg: 18, f: 0 }); // prettier-ignore
    N.teil('span');
    platte('y', [[-0.0065, 0], [0.0015, 0.0008], [0.0065, 0.0036], [0.0056, 0.0042], [0.001, 0.0018], [-0.0065, 0.0009]], -0.0026, 0.0026, '#e2c494'); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- what he wears ----------------------------------------------------------------
  function schutz(farbe = C.warn) {
    const N = FNETZ.neu(),
      { dreh, rohr, platte, quader } = N,
      o = TRAGE.ohr;
    // two cups, a little higher than wide, with soft rings; the band goes over the crown
    N.teil('ohr');
    for (const a of [0, PI])
      N.mit(FNETZ.reihe(FNETZ.um.z(a), [1, 0, 0, 0, 0.86, 0, 0, 0, 1.12, 0, 0, 0]), () => {
        N.stoff('matt');
        dreh('x', [0, 0, 0], [[0, o + 0.004], [0.022, o + 0.003], [0.03, o], [0.038, o + 0.001], [0.0425, o + 0.007], [0.0405, o + 0.015]], C.gummi, { seg: 20, weich: true }); // prettier-ignore
        N.stoff('lack');
        dreh('x', [0, 0, 0], [[0.0405, o + 0.015], [0.042, o + 0.018], [0.0415, o + 0.028], [0.036, o + 0.041], [0.024, o + 0.048], [0, o + 0.05]], farbe, { seg: 20, weich: true }); // prettier-ignore
      });
    const halb = [[0.126, 0.03], [0.126, 0.052], [0.117, 0.08], [0.099, 0.107], [0.073, 0.128], [0.04, 0.142], [0, TRAGE.band]], // prettier-ignore
      bogen = d => {
        const R = halb.map(([x, z], i) => {
          const p = halb[max(0, i - 1)],
            q = halb[i + 1] || [-0.04, 0.142],
            l = Math.hypot(q[0] - p[0], q[1] - p[1]);
          return [x + ((q[1] - p[1]) / l) * d, z - ((q[0] - p[0]) / l) * d];
        });
        return [...R, ...R.slice(0, -1).reverse().map(([x, z]) => [-x, z])]; // prettier-ignore
      };
    N.stoff('matt');
    platte('y', [...bogen(0), ...bogen(0.0042).reverse()], -0.0105, 0.0105, C.dunkel);
    // clear panes, a little round the face; the arms fold behind them
    N.teil('brille').stoff('glas');
    for (const s of [-1, 1]) N.mit(FNETZ.reihe(FNETZ.an(s * 0.037, 0.0045, 0), FNETZ.um.z(-s * 0.13)), () => platte('y', [[-0.032, 0.02], [-0.0315, -0.006], [-0.024, -0.021], [0.022, -0.021], [0.032, -0.012], [0.034, 0.02]].map(([x, z]) => [s * x, z]), -0.0009, 0.0009, '#8b9da3')); // prettier-ignore
    N.stoff('matt');
    rohr([[-0.0735, -0.001, 0.014], [-0.069, 0.001, 0.02], [-0.037, 0.0052, 0.0222], [-0.012, 0.0085, 0.0195], [0, 0.0092, 0.0165], [0.012, 0.0085, 0.0195], [0.037, 0.0052, 0.0222], [0.069, 0.001, 0.02], [0.0735, -0.001, 0.014]], 0.0024, C.dunkel, { seg: 6 }); // prettier-ignore
    for (const s of [-1, 1]) quader(s * 0.073 - 0.003, s * 0.073 + 0.003, -0.006, 0.0015, 0.006, 0.019, C.dunkel, { f: 0 }); // prettier-ignore
    N.teil('buegel').stoff('matt');
    rohr([[0, 0, 0.0125], [0, -0.05, 0.0125], [0, -0.088, 0.009], [0, -0.112, -0.004], [0, -0.126, -0.024]], 0.0025, C.dunkel, { seg: 6 }); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- while nobody needs it ----------------------------------------------------------------
  function ORT(B) {
    const P = maesse(B),
      { x0, x1, y } = P,
      z = TI + 0.003,
      S = STANGE(P),
      m = P.ecke[0] + 0.185; // where the mat begins
    return {
      rille: [m + P.breit / 2 + 0.004, -y + 0.02 + P.breit / 2, z + 0.008, 0, 0, 0],
      schraeg: [x1 - 0.11, y - 0.095, z, 0, 0, 0],
      kante: [m + 0.075, y - 0.075, z, 0, 0, 0],
      schale: [m + 0.225, 0.105, z, 0, 0, 0],
      probe: [m + 0.09, 0.105, z, 0, 0, 0],
      lehre: [m + 0.09, 0.052, z, 0, 0, 0],
      // (its handle looks over the front edge)
      besen: [m + 0.187, y - 0.045, z, 0, 0, 0],
      // upright before the edge of the table, over their pegs: lifted and tilted away from him each comes to lie the right way up
      rahmen: [x1 - 0.32, y + 0.022, TI - 0.022 - (B.b / 2000 - mm(B.ra - HM.huelse)) - 0.004, 0, 90, 0],
      klotz: [x0 + 0.24, y + 0.03, TI - 0.02 - B.b / 2000, 0, 90, 0],
      // over the bar at the end of the boom: the glasses folded on a small hook, the ear defenders astride it, one cup towards him
      brille: [S[0] + 0.085, S[1] + 0.004, S[2] - 0.05, 180, 0, 0],
      ohr: [S[0] + 0.225, S[1], S[2] + 0.0055 - TRAGE.band, 90, 0, 0],
    };
  }
  // ---------------------------------------------------------------- all of it, standing still ----------------------------------------------------------------
  // for fert/fert_typen.js: [[nets, part, [x, y, z], turn about z, about x, about y] …], in the frame of the scene
  function still(o = {}) {
    const B = FBRETT.ok({ l: 398, b: 250, h: 30 }),
      T = tisch(B),
      P = maesse(B),
      O = ORT(B),
      ja = k => o[k] !== 'nein',
      K = klein(B),
      G = gross(),
      E = exzenter(),
      an = p => [p[0], p[1], p[2]],
      U = PLATTE(B),
      L = [[T, 'tisch'], [unterlage(B), 'unterlage', [...U.mitte, H.bett]], [rahmen(B), 'rahmen', an(O.rahmen), 0, PI / 2]]; // prettier-ignore
    for (const [x, y, , zu, k] of SPANN(B)) L.push([E, k, [x, y, H.bett], (zu * PI) / 180]);
    const C1 = FBRETT.ok({ l: 298, b: 198, h: 25 });
    L.push([unterlage(C1), 'unterlage', an(ABLAGE(C1)), 0, 0, -PI / 2]);
    L.push([besen(), 'besen', an(O.besen)]);
    const D = kleines(B);
    for (const k of ['schale', 'probe', 'lehre']) L.push([D, k, an(O[k])]);
    const A = schutz(),
      zu = [an(O.brille), PI];
    L.push([A, 'brille', ...zu], [A, 'ohr', an(O.ohr), -PI / 2]);
    for (const s of [-1, 1]) L.push([A, 'buegel', [O.brille[0] - s * TRAGE.scharnier, O.brille[1], O.brille[2]], PI - s * BUEGEL.zu * (PI / 180)]); // prettier-ignore
    if (ja('bruecke')) {
      const p = [P.park, 0, H.flansch];
      L.push([T, 'schienen'], [bruecke(B), 'bruecke', p], [G, 'gross', p], [G, 'grossmotor', [p[0], p[1], p[2] + HUB]]);
    }
    const stelle = (q, dz, L1) => L1.forEach(([k, h]) => L.push([K, k, [q[0], q[1], q[2] + dz + h]]));
    stelle(O.rille, 0, [['acryl', 0], ['klein', mm(HM.acryl)], ['kleinmotor', mm(HM.acryl) + HUB]]); // prettier-ignore
    if (ja('schraege')) {
      stelle(O.schraeg, 0, [['klein', 0], ['kleinmotor', HUB]]); // prettier-ignore
      L.push([klotz(B), 'klotz', an(O.klotz), 0, PI / 2]);
    }
    return { L, B, P, brett: [P.mitte[0], P.mitte[1], H.bett + P.boden], kante: O.kante };
  }
  return { H, C, HUB, maesse, GALGEN, KABEL, TRAGE, BUEGEL, schutz, tisch, EX, SPANN, exzenter, vorher, unterlage, PLATTE, ABLAGE, bruecke, GROSS, KLEIN, gross, klein, rahmen, klotz, besen, kleines, ORT, still }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FMHAND = FMHAND;
