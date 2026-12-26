// ===================== V42: what stands at the places of the workshop (FMPLATZ, pure) =====================
// Falko, 25.12.2026, 0:17: „Auch diese ganzen Trockenschränke und Wässerschränke und so weiter müssen ja irgendwo stehen. Die können nicht einfach so erscheinen. Das hilft mir nicht für
// die spätere Planung.“ So the furniture of the scenes (gg/gg_fs_oel.js, gg_fs_tisch.js, gg_fs_leim.js) has its nets here, once for the film and once for the things of the planner
// (fert/fert_typen.js). Nets of triangles (fert/fert_netz.js) in metres, in the frame of their scene: x along the front, +y where one stands, z up. What moves has a part of its own.
//   (N, …) draws into a net that is there already; without N: the finished nets
//   .tisch(N, { w, d, h, matte }, x, y)   a plain work table        .beistell(N, x, y, h, b, t)   a small stand       .schaleZ(N, x, y, z, b, t) a tray       .hocker(N, x, y, h) a stool with a jug
//   .gestell(N, l, x, y)   the stand of battens with points, .STOCK its levels        .wanne() 'w' the oil's tray, .RAMPE(y) how high its slope is       .walze() 'rolle', 'griff', .RR its radius
//   .flasche() 'f', 'hebel' the spray bottle        .haube() the hood for mist: 'fest', 'hahn', 'folie', 'stab', .HAUBE its measures
//   .grosseKiste() the big smoking box → [box, box with its lid, the rest], .GROSS its measures
//   .schrank() the smoking cabinet: 'fest', 'taste', 'tuer', 'fluegel', 'hebel', .SCHRANK its measures
//   .fraestisch(rt) → N the router table: 'fest', 'kurbel', 'lehre' (rt: how deep the groove is, m), .stopps(N, l, b, ra), .ablagewagen(h), .FTISCH its measures
//   .leimgeraet(wr) 'geraet', 'walze'        .rahmenpresse(N, w, l) 'fest', 'balken', 'hebel', 'zeiger', 'ventil', 'kantholz', .blockwagen(N, h) 'wagen', .PRESSE its measures        .palette(N) 'palette'
//   .band(N, h)   the belt that brings the boards under the camera        .zelt({ w, d, h })   a tent of steel tube and tarpaulin, open in front: 'bogen…' its frames, 'plane…', 'wand…', .FIRST(d) how much higher its ridge is
//   .RAHMEN[place]   the ground a place takes in the frame of its scene, .mitte(place), .masse(place)        .schlauch(N, P, r) a hose that lies still        .bretter(N, L) boards that dry
import { FNETZ } from './fert_netz.js';
import { FMBLOCK } from './fert_mod_block.js';
export const FMPLATZ = (() => {
  const { max, min, abs, sin, cos, PI } = Math;
  // ---------------------------------------------------------------- tables, stands ----------------------------------------------------------------
  // (as the scenes' own: Z.tisch of gg/gg_fertigung_station.js)
  function tisch(N, { w = 1.6, d = 0.75, h = 0.9, matte = false } = {}, x0 = 0, y0 = 0) {
    const a = '#a9824f',
      q = (a0, a1, b0, b1, ...x) => N.quader(x0 + a0, x0 + a1, y0 + b0, y0 + b1, ...x);
    N.stoff('matt');
    q(-w / 2, w / 2, -d / 2, d / 2, h - 0.038, h, '#c39a68', { f: 0.004 });
    for (const x of [-w / 2 + 0.22, w / 2 - 0.22]) {
      q(x - 0.03, x + 0.03, -d / 2 + 0.03, d / 2 - 0.03, h - 0.1, h - 0.038, a, { f: 0.003 });
      for (const y of [-d / 2 + 0.07, d / 2 - 0.07]) q(x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0, h - 0.1, a, { f: 0.003 }); // prettier-ignore
      q(x - 0.02, x + 0.02, -d / 2 + 0.09, d / 2 - 0.09, 0.22, 0.27, a, { f: 0.002 });
    }
    q(-w / 2 + 0.24, w / 2 - 0.24, -0.02, 0.02, 0.225, 0.265, a, { f: 0.002 });
    if (matte) q(-w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.08, d / 2 - 0.03, h, h + 0.0045, '#33463f', { f: 0.001 });
    return N;
  }
  // a small stand for what one lays down
  function beistell(N, x, y, h, b, t) {
    N.stoff('matt');
    N.quader(x - b / 2, x + b / 2, y - t / 2, y + t / 2, h - 0.024, h, '#c39a68', { f: 0.003 });
    for (const u of [-1, 1])
      for (const v of [-1, 1])
        N.quader(x + u * (b / 2 - 0.035) - 0.018, x + u * (b / 2 - 0.035) + 0.018, y + v * (t / 2 - 0.035) - 0.018, y + v * (t / 2 - 0.035) + 0.018, 0, h - 0.024, '#a9824f', { f: 0.002 }); // prettier-ignore
    N.quader(x - b / 2 + 0.03, x + b / 2 - 0.03, y - t / 2 + 0.03, y + t / 2 - 0.03, 0.2, 0.216, '#b98f5e', { f: 0 });
  }
  function schaleZ(N, x, y, z, b, t) {
    N.stoff('lack');
    N.quader(x - b / 2, x + b / 2, y - t / 2, y + t / 2, z, z + 0.004, '#4c5357', { f: 0 });
    for (const v of [-1, 1]) {
      N.quader(x - b / 2, x + b / 2, y + v * (t / 2) - 0.003, y + v * (t / 2) + 0.003, z, z + 0.03, '#4c5357', {
        f: 0,
      });
      N.quader(x + v * (b / 2) - 0.003, x + v * (b / 2) + 0.003, y - t / 2, y + t / 2, z, z + 0.03, '#4c5357', {
        f: 0,
      });
    }
  }
  // a stool, on it a jug of water
  function hocker(N, x0, y0, h) {
    N.teil('fest').stoff('matt');
    N.quader(x0 - 0.16, x0 + 0.16, y0 - 0.16, y0 + 0.16, h - 0.03, h, '#c39a68', {
      f: 0.004,
      k: 1,
    });
    for (const x of [-0.125, 0.125]) for (const y of [-0.125, 0.125]) N.quader(x0 + x - 0.016, x0 + x + 0.016, y0 + y - 0.016, y0 + y + 0.016, 0, h - 0.03, '#a9824f', { f: 0.002, k: 1 }); // prettier-ignore
    for (const x of [-0.125, 0.125]) N.quader(x0 + x - 0.01, x0 + x + 0.01, y0 - 0.11, y0 + 0.11, 0.2, 0.235, '#a9824f', { f: 0 }); // prettier-ignore
    N.stoff('lack');
    N.dreh('z', [x0 + 0.07, y0 - 0.07, h], [[0, 0], [0.052, 0], [0.058, 0.13], [0.061, 0.135], [0.055, 0.135], [0.052, 0.09], [0, 0.09]], '#dfe5e2', { seg: 20 }); // prettier-ignore
  }
  // ---------------------------------------------------------------- oil: a stand of battens with points, tray, roller ----------------------------------------------------------------
  const STOCK = Array.from({ length: 8 }, (_, i) => 0.28 + i * 0.15);
  function gestell(N, l, gx, gy) {
    const { quader, zyl } = N,
      holz = '#d3b684';
    N.stoff('matt');
    const X = l / 2 + 0.055;
    for (const x of [-X, X]) {
      for (const y of [-0.2, 0.2]) quader(gx + x - 0.02, gx + x + 0.02, gy + y - 0.02, gy + y + 0.02, 0, 1.46, holz, { f: 0.003 }); // prettier-ignore
      quader(gx + x - 0.015, gx + x + 0.015, gy - 0.18, gy + 0.18, 0.06, 0.1, '#a98556', { f: 0.002 });
    }
    for (const z of STOCK) {
      N.stoff('matt');
      for (const y of [-0.2, 0.2]) quader(gx - X + 0.02, gx + X - 0.02, gy + y - 0.012, gy + y + 0.012, z - 0.062, z - 0.034, '#a98556', { f: 0.002 }); // prettier-ignore
      for (const x of [-l * 0.42, l * 0.42]) {
        N.stoff('matt');
        quader(gx + x - 0.016, gx + x + 0.016, gy - 0.21, gy + 0.21, z - 0.034, z - 0.007, holz, { f: 0.002 });
        N.stoff('metall');
        for (const y of [-0.12, 0.12]) zyl('z', [gx + x, gy + y, 0], 0.0016, z - 0.008, z, '#b9bfc2', { seg: 5 });
      }
    }
  }
  // the tray: the slope with its ridges towards him, the oil behind; RAMPE(y): how high the slope is there
  const RAMPE = y => 0.009 + max(0, y + 0.03) * 0.1412;
  function wanne() {
    const N = FNETZ.neu(),
      c = '#434b50',
      { quader, platte } = N;
    N.teil('w').stoff('lack');
    for (const s of [-1, 1]) platte('x', [[-0.17, 0], [0.15, 0], [0.15, 0.041], [-0.03, 0.05], [-0.17, 0.06]], s > 0 ? 0.122 : -0.125, s > 0 ? 0.125 : -0.122, c); // prettier-ignore
    quader(-0.125, 0.125, -0.17, -0.167, 0, 0.06, c, { f: 0 });
    quader(-0.125, 0.125, 0.147, 0.15, 0, 0.041, c, { f: 0 });
    quader(-0.122, 0.122, -0.167, -0.03, 0.004, 0.009, c, { f: 0 });
    platte(
      'x',
      [
        [-0.03, 0.009],
        [0.147, 0.034],
        [0.147, 0.03],
        [-0.03, 0.004],
      ],
      -0.122,
      0.122,
      c
    );
    for (let i = 0; i < 6; i++) {
      const v = 0.05 + i * 0.016;
      quader(-0.1, 0.1, v - 0.002, v + 0.002, RAMPE(v) - 0.001, RAMPE(v) + 0.0016, '#59636a', { f: 0 });
    }
    quader(-0.1215, 0.1215, -0.1665, 0.048, 0.0185, 0.02, '#8a5517', { f: 0 });
    return N.fertig();
  }
  // a small roller of foam: its zero is its axle, the grip leads back to him (+y)
  const RR = 0.022;
  function walze() {
    const N = FNETZ.neu();
    N.teil('rolle').stoff('matt');
    N.zyl('x', [0, 0, 0], RR, -0.052, 0.052, '#c18d4c', { seg: 16, f: 0.003 });
    for (let i = 0; i < 7; i++)
      N.mit(
        FNETZ.um.x((i * 2 * PI) / 7),
        () =>
        N.quader(-0.05 + (i % 3) * 0.02, 0.01 + (i % 2) * 0.036, -0.0025, 0.0025, RR - 0.0012, RR + 0.0004, i % 2 ? '#a9722f' : '#d3a35f', { f: 0 }) // prettier-ignore
      );
    N.teil('griff').stoff('metall');
    N.rohr([[0.054, 0, 0], [0.065, 0.001, 0.002], [0.066, 0.048, 0.034], [0.058, 0.062, 0.043], [0.008, 0.082, 0.052], [0, 0.092, 0.055], [0, 0.118, 0.0635]], 0.003, '#a4aaad', { seg: 6 }); // prettier-ignore
    N.stoff('lack');
    N.rohr([[0, 0.108, 0.0605], [0, 0.115, 0.0632], [0, 0.17, 0.0868], [0, 0.23, 0.1125], [0, 0.236, 0.115]], t => (t < 0.02 || t > 0.98 ? 0.008 : 0.0125), '#b23a2c', { seg: 10 }); // prettier-ignore
    return N.fertig();
  }
  // ---------------------------------------------------------------- water: a bottle, a hood ----------------------------------------------------------------
  // a bottle with a trigger: its zero its neck, where the hand is; the nozzle looks to −y
  function flasche() {
    const N = FNETZ.neu();
    N.teil('f').stoff('lack');
    N.dreh('z', [0, 0, 0], [[0, -0.225], [0.036, -0.225], [0.04, -0.218], [0.04, -0.1], [0.036, -0.075], [0.02, -0.045], [0.0145, -0.035], [0.0145, 0.012]], '#e6ecec', { seg: 20 }); // prettier-ignore
    N.dreh(
      'z',
      [0, 0, 0],
      [
        [0.0405, -0.2],
        [0.0405, -0.12],
      ],
      '#2f5d7c',
      { seg: 20 }
    );
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.018, -0.03, -0.004, '#1f4964', { seg: 14 });
    N.platte('x', [[-0.062, 0.018], [-0.062, 0.036], [-0.03, 0.044], [0.03, 0.044], [0.042, 0.026], [0.03, 0.006], [-0.02, 0.006]], -0.0125, 0.0125, '#1f4964'); // prettier-ignore
    N.zyl('y', [0, 0, 0.027], 0.0085, -0.074, -0.06, '#e9e3d6', { seg: 10 });
    N.teil('hebel').stoff('matt');
    N.platte('x', [[-0.004, 0.006], [0.006, 0.006], [0.002, -0.022], [-0.012, -0.046], [-0.018, -0.044], [-0.008, -0.02]], -0.006, 0.006, '#e9e3d6'); // prettier-ignore
    return N.fertig();
  }
  const NB = { x: 0.78, y: 0.47, z: 2.04 }, // the hood: half its width, half its depth, its height
    NV = [0.82, 0.505, 1.2]; // the valve
  function haube() {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      alu = '#b9bec1';
    N.teil('fest').stoff('metall');
    for (const x of [-NB.x, NB.x]) {
      for (const y of [-NB.y, NB.y])
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, NB.z, alu, { f: 0.002, k: 1 });
      for (const z of [0.04, NB.z - 0.018]) quader(x - 0.014, x + 0.014, -NB.y + 0.018, NB.y - 0.018, z - 0.014, z + 0.014, alu, { f: 0 }); // prettier-ignore
    }
    for (const y of [-NB.y, NB.y]) quader(-NB.x, NB.x, y - 0.014, y + 0.014, NB.z - 0.032, NB.z - 0.004, alu, { f: 0 });
    quader(-NB.x, NB.x, -NB.y - 0.014, -NB.y + 0.014, 0.026, 0.054, alu, { f: 0 });
    // the rail of the curtain
    zyl('x', [0, NB.y + 0.045, NB.z - 0.04], 0.008, -NB.x, NB.x, '#8f9599', { seg: 8 });
    for (const x of [-NB.x, NB.x])
      quader(x - 0.008, x + 0.008, NB.y, NB.y + 0.05, NB.z - 0.05, NB.z - 0.03, '#8f9599', { f: 0 });
    // clear sheets: back, both ends, roof
    N.stoff('glas');
    quader(-NB.x, NB.x, -NB.y - 0.001, -NB.y, 0.04, NB.z, '#fff', { f: 0 });
    for (const x of [-NB.x, NB.x]) quader(x, x + 0.001, -NB.y, NB.y, 0.04, NB.z, '#fff', { f: 0 });
    quader(-NB.x, NB.x, -NB.y, NB.y, NB.z, NB.z + 0.001, '#fff', { f: 0 });
    // two pipes with nozzles under the roof, down the post to the valve, a hose to pump and tank – these stand outside
    N.stoff('metall');
    for (const y of [-0.2, 0.2]) {
      zyl('x', [0, y, NB.z - 0.06], 0.008, -0.62, NB.x - 0.03, '#a4aaad', { seg: 10 });
      for (let i = 0; i < 5; i++)
        zyl('z', [-0.52 + i * 0.26, y, 0], 0.006, NB.z - 0.085, NB.z - 0.066, '#c9cdcf', { seg: 8 });
    }
    rohr([[NB.x - 0.03, -0.2, NB.z - 0.06], [NB.x - 0.03, 0.2, NB.z - 0.06], [NB.x - 0.03, NB.y + 0.0, NB.z - 0.06], [NV[0], NV[1], NB.z - 0.1], [...NV]], 0.008, '#a4aaad', { seg: 10 }); // prettier-ignore
    zyl('z', [NV[0], NV[1], 0], 0.016, NV[2] - 0.03, NV[2] + 0.03, '#b08d3e', { seg: 14 });
    N.stoff('matt');
    rohr(FNETZ.linie([[NV[0], NV[1], NV[2] - 0.03], [NV[0] + 0.01, NV[1] + 0.01, 0.8], [NV[0] + 0.06, NV[1] - 0.02, 0.35], [1.12, 0.32, 0.12], [1.18, 0.12, 0.2]], 4), 0.009, '#23282b', { seg: 8 }); // prettier-ignore
    quader(1.06, 1.3, -0.12, 0.12, 0.02, 0.3, '#3a4145', { f: 0.012 });
    N.stoff('lack');
    quader(1.09, 1.27, 0.121, 0.123, 0.16, 0.24, '#c0692a', { f: 0 });
    quader(1.02, 1.34, -0.5, -0.18, 0, 0.36, '#dfe5e2', { f: 0.02 });
    zyl('z', [1.18, -0.34, 0], 0.045, 0.36, 0.385, '#2f5d7c', { seg: 18 });
    N.stoff('matt');
    rohr(
      [
        [1.18, -0.3, 0.37],
        [1.18, -0.24, 0.42],
        [1.18, -0.14, 0.4],
        [1.18, -0.08, 0.3],
      ],
      0.008,
      '#23282b',
      { seg: 8 }
    );
    N.teil('hahn').stoff('lack');
    quader(-0.009, 0.009, 0.014, 0.021, -0.012, 0.012, '#b3261e', { f: 0 });
    quader(-0.0075, 0.0075, 0.017, 0.022, 0, 0.095, '#b3261e', { f: 0 });
    // the curtain: one metre broad from its fixed end, its bar with a grip
    N.teil('folie').stoff('glas');
    for (let i = 0; i < 6; i++) N.platte('z', [[i / 6, 0], [(i + 0.5) / 6, 0.022], [(i + 1) / 6, 0], [(i + 1) / 6, 0.001], [(i + 0.5) / 6, 0.023], [i / 6, 0.001]], 0.05, NB.z - 0.05, '#fff'); // prettier-ignore
    N.teil('stab').stoff('lack');
    zyl('z', [0, 0, 0], 0.012, 0.06, NB.z - 0.05, '#2f5f63', { seg: 12 });
    return N.fertig();
  }
  // ---------------------------------------------------------------- smoke: the tight cabinet ----------------------------------------------------------------
  // The whole trolley goes in, its end with the grip towards him; the door hangs at his right, a pane in it, behind the pane a small fan
  const BIRKE = '#c2a070',
    RAND = '#a98556';
  const CB = { x: 0.47, y0: -1.02, y1: 0.45, z: 2.06, t: 0.022, b: 0.02 }, // inside half as wide, from, to, high; walls, floor
    CT = { b: 0.96, h: 1.96, d: 0.036 }, // the door
    CH = [0.96, 1.5], // its two levers
    CK = [CB.x + 0.075, CB.y1 + 0.03, 1.24], // the switch
    FL = [0.15 + 0.14, -0.05, 1.8 - 0.13]; // the middle of the fan, seen from the door's hinge
  function schrank() {
    const N = FNETZ.neu(),
      { quader, zyl, rohr } = N,
      { x, y0, y1, z, t, b } = CB,
      X = x + 0.1; // the frame of the door stands out at both sides
    N.teil('fest').stoff('matt');
    quader(-x - t, x + t, y0 - t, y1, 0, b, '#8b7350', { f: 0 });
    N.platte(
      'x',
      [
        [y1, 0],
        [y1, b],
        [y1 + 0.3, b],
        [y1 + 0.42, 0.002],
        [y1 + 0.42, 0],
      ],
      -x,
      x,
      '#8b7350'
    );
    quader(-x - t, x + t, y0 - t, y0, b, z, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? x : -x - t, s > 0 ? x + t : -x, y0, y1, b, z, BIRKE);
    quader(-x - t, x + t, y0 - t, y1, z, z + t, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? x - 0.02 : -X, s > 0 ? X : -x + 0.02, y1 - 0.03, y1, 0, z + t, '#b3946a');
    quader(-x, x, y1 - 0.03, y1, b + CT.h - 0.03, z + t, '#b3946a');
    N.stoff('metall');
    for (const s of [-1, 1]) for (const y of [y0 - t, y1 - 0.06]) quader(s > 0 ? x + t : -x - t - 0.003, s > 0 ? x + t + 0.003 : -x - t, y, y + 0.03, 0.01, z + t, '#9aa0a4', { f: 0 }); // prettier-ignore
    // keepers for the levers, the switch box with its cable
    for (const h of CH) quader(x + 0.028, x + 0.062, y1, y1 + 0.02, h - 0.02, h + 0.02, '#9aa0a4', { f: 0.001, k: 1 });
    N.stoff('lack');
    quader(CK[0] - 0.03, CK[0] + 0.03, y1 - 0.0, CK[1] - 0.004, CK[2] - 0.05, CK[2] + 0.05, '#dfe2e0', {
      f: 0.004,
      k: 1,
    });
    zyl('y', [CK[0], 0, CK[2] - 0.022], 0.0095, CK[1] - 0.004, CK[1] + 0.002, '#b3261e', { seg: 14 });
    N.stoff('matt');
    rohr([[CK[0], y1 + 0.01, CK[2] + 0.05], [CK[0], y1 + 0.012, z - 0.1], [CK[0] - 0.02, y1 - 0.05, z + t + 0.008], [0.1, y1 - 0.1, z + t + 0.008]], 0.004, '#1d1f21', { seg: 6 }); // prettier-ignore
    N.teil('taste').stoff('lack');
    zyl('y', [0, 0, 0], 0.0105, -0.002, 0.005, '#3f8f4c', { seg: 14 });
    // the door: its zero at the hinge on the frame's face, closed it runs along +x
    N.teil('tuer').stoff('matt');
    const w = [0.15, CT.b - 0.15, 0.52, 1.8],
      D = CT.d;
    quader(0, w[0], 0.006, D, 0, CT.h, BIRKE);
    quader(w[1], CT.b, 0.006, D, 0, CT.h, BIRKE);
    quader(w[0], w[1], 0.006, D, 0, w[2], BIRKE);
    quader(w[0], w[1], 0.006, D, w[3], CT.h, BIRKE);
    for (const [a, e, u, v] of [[w[0] - 0.02, w[1] + 0.02, w[2] - 0.02, w[2]], [w[0] - 0.02, w[1] + 0.02, w[3], w[3] + 0.02], [w[0] - 0.02, w[0], w[2], w[3]], [w[1], w[1] + 0.02, w[2], w[3]]]) quader(a, e, D, D + 0.008, u, v, RAND, { f: 0 }); // prettier-ignore
    // the seal: a black strip all round on its inner side
    for (const [a, e, u, v] of [[0.03, 0.05, 0.03, CT.h - 0.03], [CT.b - 0.05, CT.b - 0.03, 0.03, CT.h - 0.03], [0.05, CT.b - 0.05, 0.03, 0.05], [0.05, CT.b - 0.05, CT.h - 0.05, CT.h - 0.03]]) quader(a, e, 0, 0.006, u, v, '#1e2022', { f: 0 }); // prettier-ignore
    N.stoff('metall');
    for (const h of [0.3, CT.h - 0.3]) (zyl('z', [-0.004, D * 0.6, 0], 0.009, h - 0.05, h + 0.05, '#9aa0a4', { seg: 10 }), quader(0, 0.08, D, D + 0.003, h - 0.02, h + 0.02, '#9aa0a4', { f: 0 })); // prettier-ignore
    rohr([[CT.b - 0.1, D, 1.0], [CT.b - 0.1, D + 0.045, 1.0], [CT.b - 0.1, D + 0.045, 1.22], [CT.b - 0.1, D, 1.22]], 0.008, '#8f9599', { seg: 8 }); // prettier-ignore
    // the fan's ring and bracket behind the pane, a motor in its middle
    zyl('y', [FL[0], 0, FL[2]], 0.016, FL[1] - 0.03, FL[1] + 0.012, '#5b6165', { seg: 14 });
    rohr(Array.from({ length: 25 }, (_, i) => [FL[0] + 0.088 * cos((i * PI) / 12), FL[1], FL[2] + 0.088 * sin((i * PI) / 12)]), 0.004, '#9aa0a4', { seg: 6 }); // prettier-ignore
    for (let i = 0; i < 3; i++) rohr([[FL[0], FL[1] - 0.01, FL[2]], [FL[0] + 0.088 * cos((i * 2 * PI) / 3 + 0.5), FL[1] - 0.004, FL[2] + 0.088 * sin((i * 2 * PI) / 3 + 0.5)]], 0.0025, '#9aa0a4', { seg: 5 }); // prettier-ignore
    quader(FL[0] - 0.1, FL[0] + 0.02, FL[1] - 0.004, 0.006, w[3] - 0.03, w[3] - 0.022, '#9aa0a4', { f: 0 });
    N.stoff('glas');
    quader(w[0], w[1], 0.016, 0.02, w[2], w[3], '#fff', { f: 0 });
    N.teil('fluegel').stoff('lack');
    for (let i = 0; i < 4; i++) N.mit(FNETZ.um.y((i * PI) / 2), () => N.platte('y', [[0.012, -0.012], [0.05, -0.026], [0.08, -0.02], [0.08, 0.016], [0.04, 0.02], [0.012, 0.012]], -0.001, 0.001, '#d9dcda')); // prettier-ignore
    zyl('y', [0, 0, 0], 0.018, -0.006, 0.008, '#3a4145', { seg: 14 });
    // a lever: its zero its pin on the door's outer side, up it is open
    N.teil('hebel').stoff('metall');
    zyl('y', [0, 0, 0], 0.017, 0, 0.018, '#9aa0a4', { seg: 16 });
    quader(-0.009, 0.009, 0.01, 0.02, 0, 0.075, '#9aa0a4', { f: 0 });
    N.stoff('lack');
    zyl('z', [0, 0.02, 0], 0.0115, 0.055, 0.155, '#23282b', { seg: 12 });
    return N.fertig();
  }
  // the big box: its insert comes in at the end (+x) over a small ramp, on wheels; in front the pane, the hatch for the dish with a ledge before it. → [the box without what belongs to
  // insert and door, the box as it is ('deckel', 'klappe'), what comes to it: 'fest', 'knopf', 'tuer', 'hebel', 'einschub']
  const GN = 24, // boards
    GK = FMBLOCK.KISTE(GN),
    GO = GK.z0 + GK.wand, // its floor
    GR = 0.5, // the ramp
    GL = 2.08, // the insert
    GG = 0.55; // its grip, over the wheels
  // a net without those of its triangles that lie wholly where fort(x, y, z) says so (its own frame, z up)
  function ohne(R, fort) {
    const aus = {};
    for (const [k, g] of Object.entries(R)) {
      const weg = Array.from({ length: g.pos.length / 3 }, (_, i) =>
          fort(g.pos[i * 3], -g.pos[i * 3 + 2], g.pos[i * 3 + 1])
        ),
        idx = [];
      for (let i = 0; i < g.idx.length; i += 3)
        if (!(weg[g.idx[i]] && weg[g.idx[i + 1]] && weg[g.idx[i + 2]])) idx.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
      aus[k] = Object.assign({}, g, { idx: Uint32Array.from(idx) });
    }
    return aus;
  }
  function grosseKiste() {
    const X = GK.w / 2,
      Y = GK.d / 2,
      t = GK.wand,
      z1 = GK.z0 + GK.h,
      K = FMBLOCK.kiste({ n: GN });
    // the box without the pins between the boards and without the wall and the handle at that end: these belong to the insert and the door
    const leer = ohne(
      K,
      (x, y, z) =>
        (z > 0.2 && z < 0.375 && (abs(y + Y - 0.12) < 0.007 || abs(y - Y + 0.14) < 0.007)) ||
        (x > X - t - 0.001 && z > GO - 0.001 && z < z1 + 0.001 && y > -Y + t - 0.001)
    );
    // its front with the pane, latches for the lid, two buttons at the hatch, the ledge, the ramp
    const N = FNETZ.neu(),
      { quader, zyl, platte } = N,
      [f0, f1] = [Y - t, Y],
      [w0, w1, wx] = [0.3, 0.6, X - 0.13];
    N.teil('fest').stoff('matt');
    quader(-X, -0.2, f0, f1, GO, 0.203, BIRKE);
    quader(0.2, X, f0, f1, GO, 0.203, BIRKE);
    quader(-X, X, f0, f1, 0.203, w0, BIRKE);
    quader(-X, X, f0, f1, w1, z1, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? wx : -X, s > 0 ? X : -wx, f0, f1, w0, w1, BIRKE);
    for (const [a, e, u, v] of [[-wx - 0.02, wx + 0.02, w0 - 0.02, w0], [-wx - 0.02, wx + 0.02, w1, w1 + 0.02], [-wx - 0.02, -wx, w0, w1], [wx, wx + 0.02, w0, w1], [-0.012, 0.012, w0, w1]]) quader(a, e, f1, f1 + 0.008, u, v, RAND, { f: 0 }); // prettier-ignore
    N.stoff('glas');
    quader(-wx, wx, f1 - 0.008, f1 - 0.004, w0, w1, '#fff', { f: 0 });
    N.stoff('metall');
    for (const x of [-X * 0.62, X * 0.62]) {
      quader(x - 0.018, x + 0.018, f1, f1 + 0.012, z1 - 0.07, z1 - 0.02, '#b9bfc2');
      quader(x - 0.006, x + 0.006, f1 + 0.012, f1 + 0.022, z1 - 0.06, z1 + 0.022, '#9aa0a4');
    }
    N.stoff('matt');
    quader(-0.3, 0.3, f1, f1 + 0.31, GO - 0.016, GO, RAND, { f: 0.002, k: 1 });
    for (const x of [-0.24, 0.24]) quader(x - 0.02, x + 0.02, f1 + 0.24, f1 + 0.28, 0, GO - 0.016, '#6f5a3e', { f: 0.002, k: 1 }); // prettier-ignore
    platte(
      'y',
      [
        [X, GO - 0.001],
        [X + GR, 0.004],
        [X + GR, 0],
        [X + GR - 0.05, 0],
        [X, 0.06],
      ],
      -0.28,
      0.28,
      RAND
    );
    N.teil('knopf').stoff('lack');
    quader(-0.012, 0.012, 0.0, 0.012, -0.016, 0.052, '#6f5a3e', { f: 0.003, k: 1 });
    N.stoff('metall');
    zyl('y', [0, 0, 0], 0.005, 0.012, 0.015, '#c9cdcf', { seg: 8 });
    // the door at the end: it hangs at the back; closed it runs along +y, its outside looks to +x
    N.teil('tuer').stoff('matt');
    const b = GK.d - t - 0.004,
      hh = z1 - GO - 0.002;
    quader(0, t, 0, b, 0, hh, BIRKE);
    quader(t, t + 0.016, 0.05, 0.1, 0.03, hh - 0.03, RAND, { f: 0.002, k: 1 });
    quader(t, t + 0.016, b - 0.1, b - 0.05, 0.03, hh - 0.03, RAND, { f: 0.002, k: 1 });
    N.quader(-0.005, 0, 0.02, 0.026, 0.01, hh - 0.01, '#1e2022', { f: 0 });
    N.quader(-0.005, 0, b - 0.03, b - 0.024, 0.01, hh - 0.01, '#1e2022', { f: 0 });
    N.stoff('metall');
    N.rohr([[t, b - 0.16, hh * 0.55], [t + 0.034, b - 0.16, hh * 0.55], [t + 0.034, b - 0.16, hh * 0.82], [t, b - 0.16, hh * 0.82]], 0.006, '#9aa0a4', { seg: 8 }); // prettier-ignore
    for (const z of [0.09, hh - 0.09]) quader(t, t + 0.004, -0.004, 0.07, z - 0.02, z + 0.02, '#9aa0a4', { f: 0 });
    // its two toggles: the lever's zero is its pin on the box's front corner
    N.teil('hebel').stoff('metall');
    quader(-0.012, 0.0, 0.0, 0.006, -0.018, 0.018, '#b9bfc2', { f: 0 });
    N.rohr(
      [
        [0, 0.006, 0],
        [0.02, 0.014, 0],
        [0.075, 0.018, 0],
      ],
      0.006,
      '#9aa0a4',
      { seg: 6 }
    );
    // the insert: two bars with pins, six wheels, a grip at its end; its zero on the floor in its middle
    N.teil('einschub').stoff('matt');
    for (const y of [-0.17, 0.17]) {
      quader(-GL / 2, GL / 2, y - 0.015, y + 0.015, 0.128, 0.158, '#c9a877', { f: 0.002, k: 1 });
      for (let i = 0; i <= GN; i++)
        zyl('z', [(i - GN / 2) * GK.abstand, y, 0], 0.0055, 0.156, 0.26, '#d3b684', { seg: 6 });
    }
    for (const x of [-0.95, -0.36, 0.36, 0.95]) {
      quader(x - 0.02, x + 0.02, -0.185, 0.185, 0.1, 0.128, '#a98556', { f: 0.002, k: 1 });
      for (const y of [-0.12, 0.12]) {
        N.stoff('metall');
        quader(x - 0.013, x + 0.013, y - 0.02, y - 0.016, 0.03, 0.1, '#8f9599', { f: 0 });
        quader(x - 0.013, x + 0.013, y + 0.016, y + 0.02, 0.03, 0.1, '#8f9599', { f: 0 });
        N.stoff('matt');
        zyl('y', [x, 0, 0.036], 0.036, y - 0.013, y + 0.013, '#2b2d2f', { seg: 16, f: 0.003 });
      }
    }
    for (const y of [-0.17, 0.17]) quader(GL / 2 - 0.03, GL / 2, y - 0.015, y + 0.015, 0.158, GG - 0.004, '#c9a877', { f: 0.002, k: 1 }); // prettier-ignore
    N.stoff('lack');
    zyl('y', [GL / 2 - 0.015, 0, GG], 0.0145, -0.2, 0.2, '#2f5f63', { seg: 14 });
    return [leer, K, N.fertig()];
  }
  // ---------------------------------------------------------------- the router table ----------------------------------------------------------------
  // its cutter stands in the zero of the scene, its plate at ZT
  const FTISCH = {
      ZT: 0.92,
      FW: 0.6, // half its width
      Y0: -0.38,
      Y1: 0.34,
      KU: [-0.115, 0.07], // the crank of the lift goes in before the cutter, to his right
      KN: [0.648, 0.13, 0.92 - 0.034], // the green button, on a box at the left end of the table
    },
    PLATTE = '#c39a68',
    STAHL = '#aab1b5',
    DUNKEL = '#23282b';
  function fraestisch(rt = 0.005) {
    const N = FNETZ.neu(),
      { ZT, FW, Y0, Y1, KU, KN } = FTISCH,
      { quader, zyl, dreh, tafel, scheibe, strich, schraube, platte } = N;
    N.teil('fest').stoff('matt');
    // frame: four posts, rails, a shelf with a box of cutters
    for (const x of [-0.52, 0.52]) {
      for (const y of [-0.3, 0.27]) quader(x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0.012, ZT - 0.036, PLATTE, { f: 0.004 }); // prettier-ignore
      quader(x - 0.016, x + 0.016, -0.265, 0.235, 0.2, 0.28, '#a9824f', { f: 0.003 });
      quader(x - 0.016, x + 0.016, -0.265, 0.235, ZT - 0.13, ZT - 0.036, '#a9824f', { f: 0.003 });
      for (const y of [-0.3, 0.27]) zyl('z', [x, y, 0], 0.026, 0, 0.012, '#1b1d1f', { seg: 14 });
    }
    for (const y of [-0.3, 0.27]) quader(-0.485, 0.485, y - 0.014, y + 0.014, ZT - 0.13, ZT - 0.036, '#a9824f', { f: 0.003 }); // prettier-ignore
    quader(-0.5, 0.5, -0.29, 0.26, 0.282, 0.3, PLATTE, { f: 0.002 });
    N.stoff('lack');
    quader(-0.44, -0.16, -0.14, 0.14, 0.3, 0.42, '#7d868a', { f: 0.006 });
    // the plate: birch ply under a dark, smooth face
    N.stoff('matt');
    quader(-FW, FW, Y0, Y1, ZT - 0.036, ZT - 0.0022, PLATTE, { f: 0.002, k: 1 });
    N.stoff('lack');
    quader(-FW + 0.001, FW - 0.001, Y0 + 0.001, Y1 - 0.001, ZT - 0.0022, ZT, '#46555a', { f: 0 });
    // rails for the stops
    N.stoff('metall');
    const rinne = (x0, x1, y0, y1) => {
      const quer = x1 - x0 > y1 - y0,
        q = (quer ? y1 - y0 : x1 - x0) / 2 - 0.0035;
      quader(x0, x1, y0, y1, ZT - 0.004, ZT + 0.0004, '#aeb6ba', { f: 0 });
      if (quer) strich(x0, x1, (y0 + y1) / 2 - q, (y0 + y1) / 2 + q, ZT + 0.0006, '#16191b');
      else strich((x0 + x1) / 2 - q, (x0 + x1) / 2 + q, y0, y1, ZT + 0.0006, '#16191b');
    };
    for (const s of [-1, 1]) {
      for (const y of [-0.028, 0.028]) rinne(...(s > 0 ? [0.22, FW - 0.002] : [-FW + 0.002, -0.22]), y - 0.0085, y + 0.0085); // prettier-ignore
      rinne(s * 0.185 - 0.0085, s * 0.185 + 0.0085, Y0 + 0.002, Y1 - 0.002);
    }
    // the insert the router hangs from, its ring round the cutter
    tafel('z', FNETZ.rund(0.3, 0.235, 0.018), ZT - 0.005, ZT + 0.0007, '#8f989d', 0.0006);
    for (const x of [-0.137, 0.137]) for (const y of [-0.105, 0.105]) schraube('z', x, y, ZT + 0.0007, 0.0045, 0.0002);
    N.stoff('matt');
    dreh('z', [0, 0, 0], [[0.047, ZT + 0.0009], [0.0225, ZT + 0.0009]], '#b3261e', { seg: 36 }); // prettier-ignore
    scheibe('z', [0, 0, ZT + 0.0009], 0.0225, 0, '#08090a', '#08090a');
    // the lift's hole the crank goes into
    scheibe('z', [KU[0], KU[1], ZT + 0.0009], 0.008, 0, '#08090a', '#08090a');
    // under it the motor in a box, a pipe out of its back
    quader(-0.2, -0.186, -0.21, 0.17, 0.5, ZT - 0.036, PLATTE, { f: 0 });
    quader(0.186, 0.2, -0.21, 0.17, 0.5, ZT - 0.036, PLATTE, { f: 0 });
    quader(-0.2, 0.2, -0.224, -0.21, 0.5, ZT - 0.036, PLATTE, { f: 0 });
    quader(-0.2, 0.2, -0.224, 0.17, 0.486, 0.5, PLATTE, { f: 0 });
    N.stoff('lack');
    zyl('z', [0, 0, 0], 0.045, 0.56, 0.78, '#5b656a', { seg: 24, f: 0.006 });
    zyl('z', [0, 0, 0], 0.046, 0.72, 0.728, '#c0692a', { seg: 24 });
    N.stoff('metall');
    zyl('z', [0, 0, 0], 0.03, 0.78, 0.84, STAHL, { seg: 20 });
    for (const x of [-0.08, 0.08]) zyl('z', [x, 0, 0], 0.009, 0.52, ZT - 0.03, '#c9ced1', { seg: 12 });
    quader(-0.1, 0.1, -0.03, 0.03, 0.62, 0.65, '#8f989d', { f: 0.003, k: 1 });
    N.stoff('glas');
    quader(-0.186, 0.186, 0.164, 0.168, 0.5, ZT - 0.13, '#e9f3f4', { f: 0 });
    N.stoff('matt');
    zyl('y', [0, 0, 0.62], 0.032, -0.29, -0.224, DUNKEL, { seg: 18 });
    // the switch: green, before it the red one to hit; lower than the plate, so nothing that slides over it touches it
    N.stoff('lack');
    quader(FW, KN[0] + 0.042, 0.09, 0.25, ZT - 0.12, KN[2] - 0.006, '#d8a816', { f: 0.004 });
    zyl('z', [KN[0], KN[1], 0], 0.0125, KN[2] - 0.006, KN[2], '#2f8f3f', { seg: 16 });
    zyl('z', [KN[0], KN[1] + 0.07, 0], 0.021, KN[2] - 0.006, KN[2] + 0.012, '#b3261e', { seg: 20, f: 0.004 });
    // ---- the crank, its zero at the plate; the gauge over the cutter ----
    N.teil('kurbel').stoff('metall');
    zyl('z', [0, 0, 0], 0.0065, 0, 0.1, STAHL, { seg: 12 });
    quader(-0.006, 0.066, -0.007, 0.007, 0.096, 0.106, STAHL, { f: 0.002, k: 1 });
    N.stoff('matt');
    zyl('z', [0.058, 0, 0], 0.0135, 0.106, 0.166, DUNKEL, { seg: 16, f: 0.004 });
    const t = rt;
    N.teil('lehre').stoff('metall');
    platte('y', [[-0.05, 0], [-0.02, 0], [-0.02, t], [0.02, t], [0.02, 0], [0.13, 0], [0.13, 0.026], [-0.05, 0.026]], -0.003, 0.003, '#c7a04a'); // prettier-ignore
    return N;
  }
  // four stops on it: as far from the cutter as the board is long and broad, less what the groove lies inside
  function stopps(N, l, b, ra) {
    const { quader, zyl } = N,
      { ZT } = FTISCH;
    N.teil('fest');
    const X = l - ra,
      Y = b - ra,
      n = b * 0.22,
      stopp = (x0, x1, y0, y1, K) => {
        N.stoff('matt');
        quader(x0, x1, y0, y1, ZT + 0.0006, ZT + 0.015, '#d9b071', { f: 0.0015, k: 1 });
        for (const [x, y] of K) {
          N.stoff('metall');
          zyl('z', [x, y, 0], 0.009, ZT + 0.015, ZT + 0.0165, STAHL, { seg: 14 });
          N.stoff('matt');
          zyl('z', [x, y, 0], 0.0135, ZT + 0.0165, ZT + 0.034, DUNKEL, { seg: 14, f: 0.003 });
        }
      };
    for (const s of [-1, 1]) {
      const a = s > 0 ? [X, X + 0.045] : [-X - 0.045, -X],
        e = s > 0 ? [Y, Y + 0.045] : [-Y - 0.045, -Y];
      stopp(...a, -n, n, [[s * (X + 0.028), -0.028], [s * (X + 0.028), 0.028]]); // prettier-ignore
      stopp(-0.23, 0.23, ...e, [[-0.185, s * (Y + 0.028)], [0.185, s * (Y + 0.028)]]); // prettier-ignore
    }
  }
  // a low trolley for boards
  function ablagewagen(h) {
    const N = FNETZ.neu(),
      { quader, zyl } = N,
      w = 0.29,
      d = 0.19;
    N.teil('fest').stoff('matt');
    quader(-w, w, -d, d, h - 0.022, h, PLATTE, { f: 0.003 });
    quader(-w + 0.02, w - 0.02, -d + 0.02, d - 0.02, 0.16, 0.178, PLATTE, { f: 0.002 });
    for (const a of [-w + 0.03, w - 0.03])
      for (const b of [-d + 0.03, d - 0.03]) {
        quader(a - 0.018, a + 0.018, b - 0.018, b + 0.018, 0.1, h - 0.022, '#a9824f', { f: 0.002 });
        N.stoff('metall');
        quader(a - 0.012, a + 0.012, b - 0.014, b + 0.014, 0.07, 0.1, STAHL, { f: 0 });
        N.stoff('matt');
        zyl('x', [0, b, 0.036], 0.036, a - 0.011, a + 0.011, '#1b1d1f', { seg: 16, f: 0.003 });
      }
    return N.fertig();
  }
  // ---------------------------------------------------------------- glue: the device, the press, a cart, a pallet ----------------------------------------------------------------
  // A tank over a rubber roller, a wooden bar to hold it with both hands. Its zero is where the roller touches; it runs along x, the roller is wr broad
  const GERAET = { RW: 0.024, GRIFFH: 0.215 };
  function leimgeraet(wr) {
    const N = FNETZ.neu(),
      { RW, GRIFFH } = GERAET,
      LEIM = '#f3ecd9',
      BUCHE = '#a9743f',
      STAHL = '#aab0b3',
      h = wr / 2,
      yb = 0.015;
    N.teil('geraet').stoff('lack');
    N.platte('y', [[-0.021, 0.052], [0.021, 0.052], [0.064, 0.152], [0.06, 0.152], [0.018, 0.056], [-0.018, 0.056], [-0.06, 0.152], [-0.064, 0.152]], -h, h, '#c6ccce'); // prettier-ignore
    for (const v of [-1, 1])
      N.platte('y', [[-0.026, 0.012], [0.026, 0.012], [0.034, 0.05], [0.07, 0.158], [-0.07, 0.158], [-0.034, 0.05]], v > 0 ? h : -h - 0.004, v > 0 ? h + 0.004 : -h, '#2f5d7c'); // prettier-ignore
    N.stoff('metall');
    N.zyl('y', [0, 0, RW], 0.006, -h - 0.012, h + 0.012, STAHL, { seg: 8 });
    N.zyl('y', [0.03, 0, 0.044], 0.0035, -h, h, STAHL, { seg: 6 });
    for (const v of [-1, 1])
      N.rohr([[v * 0.061, yb, 0.14], [v * 0.072, yb, 0.178], [v * 0.082, yb, GRIFFH]], 0.0055, STAHL, { seg: 6 }); // prettier-ignore
    N.stoff('matt');
    N.zyl('x', [0, yb, GRIFFH], 0.0165, -0.175, 0.175, BUCHE, { seg: 14, f: 0.005 });
    N.stoff('lack');
    N.quader(-0.047, 0.047, -h + 0.001, h - 0.001, 0.124, 0.126, LEIM, { f: 0 });
    N.teil('walze').stoff('matt');
    N.zyl('y', [0, 0, 0], RW, -h + 0.003, h - 0.003, '#e8e0cb', { seg: 18 });
    for (let i = 0; i < 9; i++)
      N.mit(FNETZ.um.y((i * 2 * PI) / 9), () => N.quader(-0.0022, 0.0022, -h + 0.003, h - 0.003, RW - 0.002, RW + 0.0006, '#8f918b', { f: 0 })); // prettier-ignore
    return N.fertig();
  }
  // A frame that is open in front: two beams on four posts below and above, three cylinders push a third one down. Beside it the hand pump, a cart as high as its table. The
  // press of the workshop (MODMOEBEL.presse) holds boards upright and only as thick as a hand, so this one is drawn here
  const PRESSE = { x: 0.6, y: 0.17, tisch: 0.74, auf: 1.4, joch: 1.56, oben: 1.68 }; // posts at ±x, ±y; heights: its table, the beam at rest (underside), the upper beams
  const P = { LACK: '#3f464b', DUNKEL: '#2b2f33', GELB: '#d8a816', FILMP: '#4b3527', STAHL: '#aab0b3' }; // (FILMP: plywood with a film on it)
  function rahmenpresse(N, w, l) {
    const Q = PRESSE,
      { quader, zyl, rohr, schraube } = N,
      { LACK, DUNKEL, GELB, FILMP, STAHL } = P;
    N.teil('fest').stoff('lack');
    for (const x of [-Q.x, Q.x]) {
      quader(x - 0.05, x + 0.05, -0.42, 0.42, 0.012, 0.08, DUNKEL, { f: 0.004 });
      for (const y of [-Q.y, Q.y]) quader(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0.08, Q.oben, LACK, { f: 0.004 });
      for (const z of [0.6, 1.6]) quader(x - 0.03, x + 0.03, -Q.y + 0.04, Q.y - 0.04, z, z + 0.07, LACK, { f: 0.003 });
    }
    for (const y of [-Q.y, Q.y])
      for (const [z0, z1] of [
        [Q.tisch - 0.18, Q.tisch - 0.06],
        [Q.joch, Q.oben],
      ])
        // prettier-ignore
        quader(-Q.x + 0.04, Q.x - 0.04, y - 0.035, y + 0.035, z0, z1, LACK, { f: 0.004 });
    // what the cylinders hang on, the cylinders, the hose from the pump
    for (const x of [-0.3, 0, 0.3]) {
      quader(x - 0.07, x + 0.07, -Q.y + 0.035, Q.y - 0.035, Q.oben - 0.05, Q.oben - 0.01, LACK, { f: 0.003 });
      zyl('z', [x, 0, 0], 0.046, Q.oben - 0.01, 2.06, LACK, { seg: 20, f: 0.006 });
      zyl('z', [x, 0, 0], 0.03, Q.oben - 0.075, Q.oben - 0.05, '#8f9599', { seg: 16 });
      N.stoff('metall');
      zyl('y', [x, 0, 1.76], 0.009, 0.044, 0.075, '#b08d3e', { seg: 8 });
      N.stoff('lack');
    }
    N.stoff('matt');
    rohr(FNETZ.linie([[0.3, 0.078, 1.76], [0.15, 0.1, 1.71], [0, 0.078, 1.76], [-0.15, 0.1, 1.71], [-0.3, 0.078, 1.76], [-0.5, 0.12, 1.74], [-0.67, 0.16, 1.55], [-0.72, 0.17, 1.1], [-0.8, 0.12, 0.72], [-0.86, 0.06, 0.6]], 4), 0.0065, '#17191a', { seg: 6 }); // prettier-ignore
    for (const x of [-Q.x, Q.x])
      for (const y of [-0.36, 0.36]) zyl('z', [x, y, 0], 0.035, 0, 0.014, '#1d1e20', { seg: 12 });
    // its table: a thick plate glue does not stick to; two brackets in front for the timbers
    quader(-0.52, 0.52, -0.3, 0.3, Q.tisch - 0.06, Q.tisch, FILMP, { f: 0.002 });
    quader(-0.5206, 0.5206, -0.3006, 0.3006, Q.tisch - 0.05, Q.tisch - 0.012, '#b99a6b', { f: 0 });
    N.stoff('lack');
    for (const x of [-0.3, 0.3]) {
      quader(x - 0.02, x + 0.02, 0.2, 0.45, 0.445, 0.46, DUNKEL, { f: 0.002 });
      quader(x - 0.02, x + 0.02, 0.436, 0.45, 0.46, 0.475, DUNKEL, { f: 0 });
      quader(x - 0.02, x + 0.02, 0.2, 0.215, 0.46, 0.56, DUNKEL, { f: 0 });
    }
    // the corner: two strips behind, one at his right
    N.stoff('metall');
    for (const x of [-0.24, 0.24]) quader(x - 0.03, x + 0.03, -w / 2 - 0.015, -w / 2 - 0.003, Q.tisch, Q.tisch + 0.33, STAHL, { f: 0.001 }); // prettier-ignore
    quader(-l / 2 - 0.015, -l / 2 - 0.003, -0.05, 0.05, Q.tisch, Q.tisch + 0.33, STAHL, { f: 0.001 });
    // the pump on its foot: tank, cylinder, gauge, the wheel of the valve
    N.stoff('lack');
    quader(-0.95, -0.77, -0.02, 0.3, 0, 0.03, DUNKEL, { f: 0.004 });
    quader(-0.9, -0.82, 0.03, 0.25, 0.03, 0.44, LACK, { f: 0.004 });
    quader(-0.94, -0.78, -0.01, 0.29, 0.44, 0.57, GELB, { f: 0.012 });
    quader(-0.9, -0.88, 0.2, 0.27, 0.57, 0.65, DUNKEL, { f: 0.002 });
    quader(-0.84, -0.82, 0.2, 0.27, 0.57, 0.65, DUNKEL, { f: 0.002 });
    zyl('z', [-0.86, 0.14, 0], 0.024, 0.57, 0.66, '#8f9599', { seg: 14 });
    N.stoff('metall');
    zyl('z', [-0.86, 0.05, 0], 0.011, 0.57, 0.8, '#b08d3e', { seg: 8 });
    N.stoff('lack');
    zyl('y', [-0.86, 0, 0.86], 0.062, 0.02, 0.056, DUNKEL, { seg: 24, f: 0.004 });
    N.stoff('matt');
    N.scheibe('y', [-0.86, 0.0578, 0.86], 0.054, 0, '#f4f1e6', '#fbfaf4', 1);
    for (let i = 0; i <= 8; i++) {
      const a = ((-130 + i * 32.5) * PI) / 180;
      rohr([[-0.86 - 0.04 * sin(a), 0.0592, 0.86 + 0.04 * cos(a)], [-0.86 - 0.048 * sin(a), 0.0592, 0.86 + 0.048 * cos(a)]], 0.0012, i > 5 ? '#b3261e' : '#23272a', { seg: 4 }); // prettier-ignore
    }
    schraube('y', -0.86, 0.058, 0.86, 0.005, 0.0045);
    // the beam: its zero is its underside, the pistons go up into the cylinders
    N.teil('balken').stoff('lack');
    for (const y of [-0.1, 0.1]) quader(-0.5, 0.5, y - 0.04, y + 0.04, 0, 0.09, '#54636c', { f: 0.004 });
    for (const x of [-0.3, 0, 0.3]) quader(x - 0.06, x + 0.06, -0.15, 0.15, 0.09, 0.11, '#54636c', { f: 0.003 });
    for (const x of [-0.5, 0.5]) quader(min(x, x * 1.105), max(x, x * 1.105), -0.12, 0.12, 0.02, 0.08, DUNKEL, { f: 0.003 }); // prettier-ignore
    N.stoff('metall');
    for (const x of [-0.3, 0, 0.3]) zyl('z', [x, 0, 0], 0.021, 0.11, 0.55, '#d6dadd', { seg: 18 });
    // the lever: its zero is the pin, it points to him
    N.teil('hebel').stoff('metall');
    quader(-0.018, 0.018, -0.09, 0.05, -0.012, 0.012, '#8f9599', { f: 0.002 });
    zyl('y', [0, 0, 0], 0.0115, 0.05, 0.6, '#8f9599', { seg: 10 });
    N.stoff('matt');
    zyl('y', [0, 0, 0], 0.0165, 0.4, 0.61, '#1d1e20', { seg: 12, f: 0.004 });
    N.teil('zeiger').stoff('matt');
    quader(-0.0016, 0.0016, 0, 0.0012, -0.012, 0.043, '#b3261e', { f: 0 });
    N.teil('ventil').stoff('lack');
    zyl('z', [0, 0, 0], 0.026, 0.02, 0.034, '#b3261e', { seg: 16, f: 0.004 });
    quader(-0.024, 0.024, -0.004, 0.004, 0.034, 0.038, '#7d1a14', { f: 0 });
    zyl('z', [0, 0, 0], 0.006, 0, 0.02, '#8f9599', { seg: 8 });
    // a timber as long as the panels
    N.teil('kantholz').stoff('matt');
    quader(-0.4, 0.4, -0.05, 0.05, 0, 0.08, '#cfae7a', { f: 0.004 });
  }
  // a cart for the block: castors, a top it slides on, as high as h; its zero on the ground
  function blockwagen(N, h) {
    const { LACK, FILMP, STAHL } = P;
    N.teil('wagen').stoff('lack');
    for (const x of [-0.4, 0.4])
      for (const y of [-0.2, 0.2]) {
        N.quader(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.13, h - 0.05, LACK, { f: 0.003 });
        N.stoff('matt');
        N.zyl('x', [0, y + 0.012, 0.05], 0.05, x - 0.013, x + 0.013, '#2b2d2f', { seg: 18, f: 0.004 });
        N.stoff('metall');
        for (const v of [-1, 1]) N.quader(x + v * 0.018 - 0.002, x + v * 0.018 + 0.002, y - 0.014, y + 0.022, 0.05, 0.125, STAHL, { f: 0 }); // prettier-ignore
        N.quader(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0.122, 0.132, STAHL, { f: 0 });
        N.stoff('lack');
      }
    for (const z of [0.2, h - 0.07]) {
      for (const y of [-0.2, 0.2]) N.quader(-0.38, 0.38, y - 0.015, y + 0.015, z, z + 0.035, LACK, { f: 0.002 });
      for (const x of [-0.4, 0.4]) N.quader(x - 0.015, x + 0.015, -0.18, 0.18, z, z + 0.035, LACK, { f: 0.002 });
    }
    N.stoff('matt');
    N.quader(-0.46, 0.46, -0.245, 0.245, h - 0.035, h, FILMP, { f: 0.003 });
    N.quader(-0.4606, 0.4606, -0.2456, 0.2456, h - 0.03, h - 0.006, '#b99a6b', { f: 0 });
  }
  function palette(N) {
    N.teil('palette').stoff('matt');
    for (const x of [-0.35, 0, 0.35]) {
      N.quader(x - 0.05, x + 0.05, -0.6, 0.6, 0, 0.022, '#a9824f', { f: 0 });
      for (const y of [-0.53, 0, 0.53]) N.quader(x - 0.05, x + 0.05, y - 0.07, y + 0.07, 0.022, 0.1, '#9a7546', { f: 0.002 }); // prettier-ignore
    }
    for (const y of [-0.53, 0, 0.53]) N.quader(-0.4, 0.4, y - 0.07, y + 0.07, 0.1, 0.122, '#a9824f', { f: 0 });
    for (let i = 0; i < 5; i++) N.quader(-0.4 + i * 0.17, -0.28 + i * 0.17, -0.6, 0.6, 0.122, 0.144, i % 2 ? '#b98f5e' : '#ad8453', { f: 0 }); // prettier-ignore
  }

  // ---------------------------------------------------------------- for the planner alone ----------------------------------------------------------------
  // How much ground each place takes, in the frame of its scene: [x0, x1, y0, y1, height]. The middle of it is the zero of the thing, so a thing and its scene lie on each other to the
  // centimetre (fert/fert_typen.js draws it, FPLATZ.DING of fert/fert_platz.js sets it; viz3/test/unit/fert_platz.test.mjs measures the nets against it)
  const RAHMEN = {
    schleifbank: [-0.55, 0.71, -1.06, 0.33, 1.02],
    'oeltisch:spitzen': [-0.95, 1.83, -0.36, 0.36, 1.46],
    'oeltisch:regal': [-1.15, 1.83, -0.36, 0.36, 1.76],
    'oeltisch:ohne': [-0.95, 0.95, -0.36, 0.36, 1.08],
    'wasser:regal': [-1.14, 0.63, -0.3, 0.58, 1.76],
    'wasser:haube': [-0.8, 1.35, -0.5, 0.53, 2.05],
    schrank: [-0.575, 0.575, -1.045, 0.5, 2.09],
    fraestisch: [-1.28, 1.28, -1.06, 0.39, 0.97],
    fraesplatz: [-0.73, 0.92, -0.41, 0.45, 1.99], // (V50: fert/fert_mod_handfraes.js)
    'leim:zwingen': [-0.93, 0.58, -1.56, 0.36, 1.16],
    'leim:rahmen': [-0.93, 0.58, -1.56, 0.36, 1.16],
    'leim:geraet': [-1.92, 0.51, -0.36, 0.36, 1.1],
    'leim:presse': [-1.51, 2.5, -0.43, 0.43, 2.07],
    band: [-1.98, 1.98, -1.02, 0.61, 1.52],
  };
  const mitte = k => [(RAHMEN[k][0] + RAHMEN[k][1]) / 2, (RAHMEN[k][2] + RAHMEN[k][3]) / 2],
    masse = k => ({ w: RAHMEN[k][1] - RAHMEN[k][0], d: RAHMEN[k][3] - RAHMEN[k][2], h: RAHMEN[k][4] });
  // a hose or a cord that lies still (in the film it hangs by itself, fert/fert_kabel.js)
  const schlauch = (N, P, r = 0.0225, c = '#33393c', seg = 10) => {
    N.stoff('matt');
    N.rohr(FNETZ.linie(P, 5), r, c, { seg });
  };
  // boards that dry: they lie flat, each a little lighter or darker; L: [[x, y, z] …] the middles of their undersides
  const TON = ['#8a5a30', '#94633a', '#7f5129', '#8f6035'];
  function bretter(N, L, l = 0.398, b = 0.25, h = 0.03) {
    N.stoff('matt');
    L.forEach(([x, y, z], i) => N.quader(x - l / 2, x + l / 2, y - b / 2, y + b / 2, z, z + h, TON[i % 4], { f: 0.002, k: 1 })); // prettier-ignore
  }
  // the belt that brings the boards under the camera (as the scene draws it: gg/gg_fs_laser.js, there with what moves), and the shelf before it
  const BAND = { z: 0.774, weit: 0.8 };
  function band(N, h = 0.03) {
    const { z: ZB, weit } = BAND;
    N.teil('fest').stoff('matt');
    N.quader(-1.95, 1.95, -0.2, 0.2, ZB - 0.012, ZB, '#23272a', { f: 0 });
    N.stoff('metall');
    for (const y of [-0.215, 0.215])
      for (const s of [-1, 1]) N.profil('x', s > 0 ? 0.47 : -1.95, s > 0 ? 1.95 : -0.47, y, ZB - 0.05, 0.02, 0.06);
    for (const x of [-1.62, 1.62, -0.95, 0.95]) {
      for (const y of [-0.215, 0.215]) N.profil('z', 0.02, ZB - 0.08, x, y, 0.04, 0.03);
      N.profil('y', -0.2, 0.2, x, 0.3, 0.03, 0.03);
    }
    N.stoff('lack');
    for (const s of [-1, 1]) {
      const q = (a, e, y0, y1, z0, z1, c, o) => N.quader(min(s * a, s * e), max(s * a, s * e), y0, y1, z0, z1, c, o);
      for (const v of [-1, 1]) q(1.32, 1.97, min(v * 0.235, v * 0.25), max(v * 0.235, v * 0.25), ZB - 0.02, ZB + 0.15, '#3f6a6e', { f: 0.001 }); // prettier-ignore
      q(1.32, 1.97, -0.25, 0.25, ZB + 0.15, ZB + 0.162, '#47757a', { f: 0.001 });
      q(1.957, 1.97, -0.25, 0.25, ZB - 0.02, ZB + 0.15, '#3f6a6e', { f: 0.001 });
      N.stoff('matt');
      for (let i = 0; i < 9; i++) q(1.325, 1.329, -0.233 + i * 0.052, -0.186 + i * 0.052, ZB + h + 0.006, ZB + 0.15, i % 2 ? '#2b2e30' : '#33373a', { f: 0 }); // prettier-ignore
      N.stoff('lack');
    }
    // the pusher behind it, drawn back
    for (const y of [-0.98, -0.42]) N.quader(-0.83, -0.77, y, y + 0.06, 0.02, ZB + 0.01, '#33383c', { f: 0.003 });
    for (const y of [-1.02, -0.46]) N.quader(-0.88, -0.72, y, y + 0.14, 0, 0.02, '#33383c', { f: 0.002 });
    for (const y of [-0.985, -0.35]) N.quader(-0.83, -0.77, y, y + 0.025, ZB + 0.005, ZB + 0.065, '#3d4348', { f: 0.002 }); // prettier-ignore
    N.quader(-weit - 0.14, -weit + 0.14, -0.262, -0.25, ZB + 0.006, ZB + 0.06, '#d8a816', { f: 0.002 });
    N.stoff('metall');
    N.zyl('y', [-weit, 0, ZB + 0.035], 0.022, -0.98, -0.33, '#aab0b3', { seg: 18, f: 0.002 });
    N.zyl('y', [-weit, 0, ZB + 0.035], 0.008, -0.33, -0.26, '#c9cdd0', { seg: 12 });
    tisch(N, { w: 0.74, d: 0.33, h: ZB - 0.002 }, -weit, 0.44);
  }
  // A tent for goods: frames of steel tube every two metres, tarpaulin over them, closed behind and at both ends, open in front. w along the front, d deep, h its eaves; the ridge runs along x
  const FIRST = d => 0.2 * d; // … that much higher than the eaves
  function zelt({ w = 8, d = 4, h = 2 }) {
    const N = FNETZ.neu(),
      n = max(1, Math.round(w / 2)),
      X = w / 2 - 0.05,
      Y = d / 2 - 0.05,
      z = h + FIRST(d),
      rohr = '#b9bfc2',
      tuch = '#5d7266',
      hell = '#6c8275';
    for (let i = 0; i <= n; i++) {
      const x = -X + (2 * X * i) / n;
      N.teil('bogen' + i).stoff('metall');
      N.rohr([[x, -Y, 0.01], [x, -Y, h - 0.05]], 0.02, rohr, { seg: 8 }); // prettier-ignore
      N.rohr([[x, Y, 0.01], [x, Y, h - 0.05]], 0.02, rohr, { seg: 8 }); // prettier-ignore
      N.rohr([[x, -Y, h - 0.05], [x, 0, z - 0.04], [x, Y, h - 0.05]], 0.02, rohr, { seg: 8 }); // prettier-ignore
      for (const y of [-Y, Y]) N.quader(x - 0.06, x + 0.06, y - 0.06, y + 0.06, 0, 0.008, '#8d9599', { f: 0 });
      // knees at the eaves, front and back: they hold the frame when the wind leans on it
      for (const v of [-1, 1]) N.rohr([[x, v * Y, h - 0.45], [x, v * (Y - 0.42), h - 0.03 + 0.42 * (FIRST(d) / (d / 2))]], 0.013, rohr, { seg: 8 }); // prettier-ignore
    }
    N.teil('bogen').stoff('metall'); // (what joins them)
    for (const [y, v] of [
      [-Y, h - 0.05],
      [0, z - 0.04],
      [Y, h - 0.05],
      [-Y, 1.0],
    ])
      N.zyl('x', [0, y, v], 0.016, -X, X, rohr, { seg: 8 });
    // the tarpaulin: two sheets of roof with a fall of cloth in front, the back, the ends with their gable; a strip lighter where two lengths are welded together
    const a = w / 2,
      b = d / 2,
      T = 0.006;
    for (let i = 0; i < n; i++) {
      const x0 = -a + (w * i) / n,
        x1 = -a + (w * (i + 1)) / n,
        c = i % 2 ? tuch : hell;
      N.teil('plane' + i).stoff('matt');
      N.platte('x', [[-b, h], [0, z], [b, h], [b, h - 0.22], [b - T, h - 0.22], [b - T, h - T], [0, z - T], [-b + T, h - T]], x0, x1, c); // prettier-ignore
      N.teil('wand' + i).stoff('matt');
      N.quader(x0, x1, -b, -b + T, 0.02, h, c, { f: 0 });
    }
    for (const s of [-1, 1]) {
      const [x0, x1] = s > 0 ? [a - T, a] : [-a, -a + T];
      N.teil('wand' + (s > 0 ? 'r' : 'l')).stoff('matt');
      N.platte('x', [[-b, 0.02], [b, 0.02], [b, h], [0, z], [-b, h]], x0, x1, tuch); // prettier-ignore
    }
    return N.fertig();
  }
  return { RAHMEN, mitte, masse, schlauch, bretter, BAND, band, FIRST, zelt, tisch, beistell, schaleZ, hocker, STOCK, gestell, RAMPE, wanne, RR, walze, flasche, HAUBE: { NB, NV }, haube, SCHRANK: { CB, CT, CH, CK, FL }, schrank, GROSS: { GN, GK, GO, GR, GL, GG }, grosseKiste, FTISCH, fraestisch, stopps, ablagewagen, GERAET, leimgeraet, PRESSE, rahmenpresse, blockwagen, palette }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FMPLATZ = FMPLATZ;
