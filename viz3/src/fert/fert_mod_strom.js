// ===================== V34: where the power of the workshop comes from (FMSTROM, pure) =====================
// Falko, 24.12.2026, 16:29: „Strom nutzen wir eben vom Aggregat … vom Benzingenerator … 230 Volt, damit läuft auch die Blochbandsäge und der Trommelschleifer, … einzeln, weil sonst
// zu viel Strom gezogen würde“. A petrol generator of 5.8 kW on two wheels, as it stands outside beside the workshop (its fumes are poison: never inside, never under a closed roof), a
// cable reel, the plugs. Nets of triangles (fert/fert_netz.js) in metres; x along the width, +y the side with the sockets, z up. Nobody's name on any of them.
//   FMSTROM.aggregat({ grob })   'aggregat' the whole of it, 'zug' the grip of its starter       .AGG   { w, d, h, dose: { p, d }, cee: { p, d }, auspuff }: its sockets, where the fumes come out
//   FMSTROM.trommel()            'trommel' the reel                                              .TR    { h, dosen: [{ p, d }], hinein: { p, d } }: its three sockets, where its own cord goes in
//   FMSTROM.stecker(blau)        'stecker': zero where it sits on the socket, its cord goes out along +y; .STECKER[+blau] how long it is with its sleeve
import { FNETZ } from './fert_netz.js';
export const FMSTROM = (() => {
  const { PI, cos, sin } = Math,
    { an, um, reihe, rund } = FNETZ,
    F = {
      rahmen: '#b9521f',
      dunkel: '#2b3034',
      nah: '#17191a',
      tank: '#2b3033',
      alu: '#a3a9ac',
      stahl: '#7f878b',
      heiss: '#6e655c',
      gummi: '#141617',
      blau: '#2a5fa3',
      grau: '#8d9599',
    };
  const PX = 0.088;
  const AGG = {
    w: 0.7,
    d: 0.62,
    h: 0.58,
    dose: { p: [-0.225 + PX, 0.262, 0.165], d: [0, 0.94, -0.34] },
    cee: { p: [-0.105 + PX, 0.262, 0.165], d: [0, 0.94, -0.34] },
    auspuff: [0.2, -0.27, 0.3],
  };
  // a round tube through corners that are bent, not broken; zu: it closes
  function gebogen(P, r, zu) {
    const n = P.length,
      L = [];
    for (let i = 0; i < n; i++) {
      if (!zu && (!i || i === n - 1)) {
        L.push(P[i]);
        continue;
      }
      const a = P[(i + n - 1) % n],
        b = P[i],
        c = P[(i + 1) % n],
        zug = (u, v) => {
          const d = u.map((q, k) => v[k] - q),
            l = Math.hypot(...d);
          return [d.map(q => q / l), l];
        },
        [u, lu] = zug(b, a),
        [w, lw] = zug(b, c),
        q = Math.min(r, lu * 0.48, lw * 0.48);
      for (const t of [0, 0.33, 0.67, 1]) L.push(b.map((v, k) => v + u[k] * q * (1 - t) * (1 - t) + w[k] * q * t * t));
    }
    if (zu) L.push(L[0]);
    return L;
  }
  // a lid over a socket, a little proud of the plate (its middle [x, z] on the plate y)
  function dose(N, x, y, z, blau) {
    const c = blau ? F.blau : F.grau;
    N.mit(reihe(an(x, y, z), um.x(-0.35)), () => {
      N.stoff('lack');
      N.tafel('y', rund(blau ? 0.066 : 0.06, blau ? 0.072 : 0.06, 0.008), 0, 0.012, c, 0.0015);
      N.zyl('y', [0, 0, 0], blau ? 0.029 : 0.0245, 0.012, blau ? 0.036 : 0.018, blau ? F.blau : '#6d757a', { seg: 24, f: 0.0014 }); // prettier-ignore
      N.stoff('matt');
      N.zyl('y', [0, 0, 0], blau ? 0.0235 : 0.0195, blau ? 0.0362 : 0.0182, blau ? 0.0366 : 0.0186, F.nah, {
        seg: 22,
        f: 0,
      });
      N.stoff('lack');
      // (the lid stands open over it while something is plugged in)
      N.mit(reihe(an(0, 0.014, blau ? 0.036 : 0.03), um.x(1.15)), () =>
        N.tafel('y', rund(blau ? 0.056 : 0.05, blau ? 0.056 : 0.05, blau ? 0.026 : 0.012), -0.004, 0.003, c, 0.001)
      );
    });
  }
  function aggregat(o = {}) {
    const bau = () => {
      const N = FNETZ.neu(),
        { quader, zyl, dreh, rohr, tafel, platte, blatt, scheibe } = N,
        R = 0.0142;
      N.teil('aggregat').stoff('lack');
      // ---- the frame: two hoops of bent tube, bars between them, two under engine and alternator ----
      for (const s of [-1, 1])
        rohr(gebogen([[-0.335, s * 0.235, 0.05], [0.335, s * 0.235, 0.05], [0.335, s * 0.235, 0.545], [-0.335, s * 0.235, 0.545]], 0.075, true), R, F.rahmen, { seg: 12 }); // prettier-ignore
      for (const [x, z] of [[-0.335, 0.2], [-0.335, 0.4], [0.335, 0.2], [0.335, 0.4], [-0.2, 0.05], [0.16, 0.05]]) zyl('y', [x, 0, z], 0.0125, -0.235, 0.235, F.rahmen, { seg: 12, f: 0 }); // prettier-ignore
      for (const s of [-1, 1]) for (const x of [-0.2, 0.22]) quader(x - 0.018, x + 0.018, s * 0.205 - 0.03, s * 0.205 + 0.03, 0.378, 0.384, F.rahmen, { f: 0.0012, k: 1 }); // prettier-ignore
      N.stoff('matt');
      for (const [x, y] of [[-0.18, -0.13], [-0.18, 0.13], [0.16, -0.13], [0.16, 0.13]]) zyl('z', [x, y, 0], 0.02, 0.062, 0.088, F.gummi, { seg: 14 }); // prettier-ignore
      // two feet at the end one lifts, two wheels at the other
      for (const s of [-1, 1]) zyl('z', [0.27, s * 0.235, 0], 0.024, 0, 0.038, F.gummi, { seg: 16, f: 0.004 });
      for (const s of [-1, 1]) {
        dreh('y', [-0.27, 0, 0.1], [[0.06, s * 0.272], [0.088, s * 0.27], [0.1, s * 0.28], [0.1, s * 0.306], [0.088, s * 0.316], [0.06, s * 0.314]], F.gummi, { seg: 30 }); // prettier-ignore
        for (let i = 0; i < 15; i++) {
          const w = (i / 15) * 2 * PI;
          N.mit(reihe(an(-0.27, 0, 0.1), um.y(w)), () => quader(-0.004, 0.004, s * 0.293 - 0.012, s * 0.293 + 0.012, 0.0985, 0.1024, '#0d0f10', { f: 0 })); // prettier-ignore
        }
      }
      N.stoff('metall');
      zyl('y', [-0.27, 0, 0.1], 0.0085, -0.322, 0.322, F.stahl, { seg: 12 });
      for (const s of [-1, 1]) dreh('y', [-0.27, 0, 0.1], [[0, s * 0.31], [0.022, s * 0.31], [0.03, s * 0.302], [0.06, s * 0.3], [0.062, s * 0.286], [0, s * 0.284]], '#c3c8ca', { seg: 24 }); // prettier-ignore
      // ---- the engine: crankcase, the cylinder leaning back with its fins, the head, the plug ----
      tafel('y', [[0.0, 0.09], [0.2, 0.09], [0.215, 0.13], [0.215, 0.25], [0.18, 0.275], [0.03, 0.275], [0.0, 0.25]], -0.115, 0.125, F.alu, 0.006); // prettier-ignore
      zyl('y', [0.105, 0, 0.18], 0.07, 0.124, 0.142, F.alu, { seg: 26, f: 0.004 });
      for (let i = 0; i < 6; i++) {
        const w = (i / 6) * 2 * PI + 0.3;
        zyl('y', [0.105 + 0.058 * cos(w), 0, 0.18 + 0.058 * sin(w)], 0.0055, 0.14, 0.1475, F.stahl, { seg: 6 });
      }
      N.mit(reihe(an(0.105, -0.045, 0.235), um.x(0.72)), () => {
        zyl('z', [0, 0, 0], 0.052, 0, 0.12, F.alu, { seg: 22 });
        for (let i = 0; i < 9; i++) tafel('z', rund(0.15, 0.142, 0.02), 0.022 + i * 0.0108, 0.0256 + i * 0.0108, i % 2 ? '#a9afb2' : '#9aa1a4', 0.0008); // prettier-ignore
        tafel('z', rund(0.128, 0.12, 0.022), 0.12, 0.15, '#8f979b', 0.004);
        N.stoff('matt');
        zyl('x', [0, 0.02, 0.135], 0.0095, 0.062, 0.1, F.nah, { seg: 12 });
        N.stoff('metall');
      });
      // the fan's housing with the rope starter: a round shell with slots, the grip in its bracket
      N.stoff('lack');
      dreh('x', [0, 0, 0.2], [[0.12, 0.214], [0.128, 0.22], [0.128, 0.272], [0.118, 0.284], [0.085, 0.29]], F.dunkel, { seg: 34 }); // prettier-ignore
      dreh(
        'x',
        [0, 0, 0.2],
        [
          [0.085, 0.29],
          [0.08, 0.306],
          [0.062, 0.312],
          [0, 0.312],
        ],
        F.rahmen,
        { seg: 28 }
      );
      N.stoff('matt');
      for (let i = 0; i < 20; i++) {
        const w = (i / 20) * 2 * PI;
        N.mit(reihe(an(0, 0, 0.2), um.x(w)), () => {
          quader(0.281, 0.2865, -0.0032, 0.0032, 0.093, 0.114, F.nah, { f: 0 });
          if (i % 2) quader(0.3075, 0.3126, -0.0026, 0.0026, 0.03, 0.055, F.nah, { f: 0 });
        });
      }
      // the box of the air filter in front above, the pipe to the carburettor
      tafel('y', rund(0.15, 0.115, 0.018).map(q => [q[0] + 0.115, q[1] + 0.325]), 0.075, 0.172, F.nah, 0.006); // prettier-ignore
      for (let i = 0; i < 5; i++) quader(0.065, 0.165, 0.1715, 0.1745, 0.287 + i * 0.0165, 0.292 + i * 0.0165, '#2b3034', { f: 0 }); // prettier-ignore
      N.stoff('metall');
      zyl('y', [0.115, 0, 0.387], 0.0065, 0.09, 0.14, '#c3c8ca', { seg: 10 });
      // ---- the silencer behind it: a box of hot sheet with its guard, the outlet to the back ----
      N.mit(an(0.115, -0.205, 0.31), () => {
        tafel('y', rund(0.23, 0.125, 0.045), -0.032, 0.062, F.heiss, 0.006);
        for (let i = 0; i < 9; i++)
          for (let k = 0; k < 4; k++) quader(-0.092 + i * 0.023, -0.08 + i * 0.023, -0.0338, -0.0322, -0.042 + k * 0.025, -0.0275 + k * 0.025, '#241f1b', { f: 0 }); // prettier-ignore
        zyl('y', [0.082, 0, -0.012], 0.0135, -0.066, -0.028, '#57504a', { seg: 14, f: 0 });
        N.stoff('matt');
        zyl('y', [0.082, 0, -0.012], 0.0105, -0.0664, -0.066, '#0b0b0b', { seg: 12, f: 0 });
        N.stoff('metall');
      });
      rohr([[0.115, -0.145, 0.33], [0.115, -0.165, 0.335], [0.115, -0.18, 0.325]], 0.017, '#6a6259', { seg: 12 }); // prettier-ignore
      // ---- the alternator: a round body, ribs, its end with the slots ----
      N.stoff('metall');
      zyl('x', [0, 0, 0.19], 0.098, -0.205, 0.005, '#8c9498', { seg: 32, f: 0.005 });
      for (let i = 0; i < 7; i++) zyl('x', [0, 0, 0.19], 0.1005, -0.175 + i * 0.0245, -0.167 + i * 0.0245, '#9aa2a6', { seg: 32, f: 0 }); // prettier-ignore
      dreh('x', [0, 0, 0.19], [[0.1, -0.205], [0.104, -0.21], [0.104, -0.226], [0.085, -0.25], [0.04, -0.256], [0, -0.256]], '#7f878b', { seg: 30 }); // prettier-ignore
      N.stoff('matt');
      for (let i = 0; i < 14; i++)
        N.mit(reihe(an(0, 0, 0.19), um.x((i / 14) * 2 * PI)), () => quader(-0.2475, -0.2405, -0.0045, 0.0045, 0.052, 0.082, F.nah, { f: 0 })); // prettier-ignore
      // ---- the battery of the starter, strapped down beside it ----
      quader(-0.31, -0.17, -0.2, -0.115, 0.07, 0.175, F.nah, { f: 0.003 });
      quader(-0.308, -0.172, -0.198, -0.117, 0.175, 0.189, '#4a5156', { f: 0.002 });
      N.stoff('lack');
      zyl('z', [-0.285, -0.157, 0], 0.0075, 0.189, 0.199, '#b3231d', { seg: 10 });
      zyl('z', [-0.195, -0.157, 0], 0.0075, 0.189, 0.199, F.nah, { seg: 10 });
      // ---- the tank of 25 litres between the hoops: moulded, a step along its rim, the cap, the gauge ----
      N.stoff('matt');
      tafel('z', rund(0.56, 0.4, 0.05), 0.386, 0.4, F.tank, 0.004);
      tafel('z', rund(0.535, 0.375, 0.055), 0.4, 0.512, F.tank, 0.016);
      tafel('z', rund(0.46, 0.3, 0.05), 0.512, 0.529, '#30363a', 0.009);
      dreh('z', [-0.03, 0.02, 0], [[0.05, 0.529], [0.046, 0.536], [0.036, 0.538], [0.036, 0.566], [0.032, 0.571], [0, 0.571]], F.nah, { seg: 26 }); // prettier-ignore
      for (let i = 0; i < 16; i++)
        N.mit(reihe(an(-0.03, 0.02, 0), um.z((i / 16) * 2 * PI)), () => quader(0.0355, 0.0375, -0.0022, 0.0022, 0.541, 0.565, '#0d0f10', { f: 0 })); // prettier-ignore
      scheibe('z', [0.13, 0.05, 0.529], 0.0225, 0.0008, '#0d0f10');
      scheibe('z', [0.13, 0.05, 0.529], 0.0185, 0.0014, '#e9ebe6');
      N.mit(reihe(an(0.13, 0.05, 0), um.z(0.5)), () => quader(-0.001, 0.001, -0.004, 0.015, 0.5306, 0.5312, '#c02a1c', { f: 0 })); // prettier-ignore
      // ---- the panel under it: voltmeter, key, breaker, two sockets, a pair of clamps for 12 volts ----
      // (so far from the wheel that a plug goes past it)
      N.mit(an(PX, 0, 0), () => {
        N.stoff('lack');
        tafel(
          'y',
          rund(0.31, 0.27, 0.02).map(q => [q[0] - 0.165, q[1] + 0.225]),
          0.205,
          0.25,
          F.dunkel,
          0.004
        );
        N.stoff('matt');
        dreh('y', [-0.245, 0, 0.305], [[0.031, 0.25], [0.031, 0.257], [0.027, 0.259], [0.026, 0.2535], [0, 0.2535]], F.nah, { seg: 26 }); // prettier-ignore
        scheibe('y', [-0.245, 0.2536, 0.305], 0.0255, 0.0002, '#eceee9');
        for (let i = 0; i < 9; i++)
        N.mit(reihe(an(-0.245, 0, 0.297), um.y(-1.1 + i * 0.275)), () => quader(-0.0007, 0.0007, 0.2539, 0.2541, 0.021, 0.0255, F.nah, { f: 0 })); // prettier-ignore
        N.mit(reihe(an(-0.245, 0, 0.297), um.y(0.28)), () => quader(-0.0006, 0.0006, 0.2541, 0.2543, 0, 0.0235, '#c02a1c', { f: 0 })); // prettier-ignore
        N.stoff('metall');
        zyl('y', [-0.165, 0, 0.305], 0.0115, 0.25, 0.2565, '#c3c8ca', { seg: 18 });
        quader(-0.1665, -0.1635, 0.256, 0.283, 0.297, 0.313, '#d3d7d8', { f: 0.0006, k: 1 });
        N.stoff('matt');
        zyl('y', [-0.165, 0, 0.305], 0.013, 0.272, 0.292, F.nah, { seg: 14 });
        quader(-0.118, -0.088, 0.25, 0.254, 0.285, 0.325, F.nah, { f: 0.001, k: 1 });
        quader(-0.109, -0.097, 0.253, 0.263, 0.302, 0.317, '#d8dbd8', { f: 0.0012, k: 1 });
        dose(N, -0.225, 0.25, 0.175, false);
        dose(N, -0.105, 0.25, 0.175, true);
        N.stoff('lack');
        for (const [x, c] of [[-0.047, '#b3231d'], [-0.027, F.nah]]) zyl('y', [x, 0, 0.19], 0.0072, 0.25, 0.266, c, { seg: 12 }); // prettier-ignore
        blatt('y', -0.062, -0.012, 0.29, 0.325, 0.2502, '#d9b52a', 1); // (the yellow sign: read the manual, fumes, not in the rain)
        for (let i = 0; i < 3; i++) blatt('y', -0.058, -0.016 - i * 0.006, 0.296 + i * 0.009, 0.299 + i * 0.009, 0.2504, '#221e12', 1); // prettier-ignore
      });
      // ---- the two grips, folded down at the end without wheels ----
      N.stoff('lack');
      for (const s of [-1, 1]) rohr(gebogen([[0.335, s * 0.15, 0.43], [0.368, s * 0.15, 0.42], [0.366, s * 0.15, 0.2]], 0.03), 0.0115, F.rahmen, { seg: 10 }); // prettier-ignore
      N.stoff('matt');
      for (const s of [-1, 1]) zyl('z', [0.366, s * 0.15, 0], 0.0165, 0.17, 0.29, F.gummi, { seg: 14, f: 0.004 });
      N.teil('zug').stoff('matt');
      zyl('y', [0.285, 0, 0.345], 0.0095, 0.02, 0.09, F.gummi, { seg: 12, f: 0.003 });
      zyl('z', [0.285, 0.055, 0], 0.0035, 0.318, 0.345, '#d8d3c6', { seg: 6, f: 0 });
      return N.fertig();
    };
    return o.grob ? FNETZ.grob(bau) : bau();
  }
  // ---- the reel: drum on a stand of bent tube, the cord wound on it, three sockets on its side ----
  const TR = {
    h: 0.37,
    r: 0.14,
    dosen: [0, 1, 2].map(i => {
      const w = PI / 2 + (i * 2 * PI) / 3;
      return { p: [0.066 * cos(w), 0.092, 0.17 + 0.066 * sin(w)], d: [0, 1, 0] };
    }),
    hinein: { p: [0.09, 0.0, 0.052], d: [0.96, 0, -0.28] },
  };
  function trommel() {
    const N = FNETZ.neu(),
      { zyl, dreh, rohr, tafel, quader } = N,
      Z = 0.17;
    N.teil('trommel').stoff('lack');
    for (const s of [-1, 1])
      rohr(gebogen([[-0.15, s * 0.1, 0.012], [0.15, s * 0.1, 0.012], [0.075, s * 0.1, 0.33], [-0.075, s * 0.1, 0.33]], 0.05, true), 0.008, F.rahmen, { seg: 10 }); // prettier-ignore
    for (const [x, z] of [[-0.12, 0.012], [0.12, 0.012]]) zyl('y', [x, 0, z], 0.007, -0.1, 0.1, F.rahmen, { seg: 8, f: 0 }); // prettier-ignore
    N.stoff('matt');
    zyl('y', [0, 0, 0.334], 0.0145, -0.1, 0.1, F.gummi, { seg: 14, f: 0.004 });
    // the two discs, between them turn beside turn
    for (const s of [-1, 1]) dreh('y', [0, 0, Z], [[0, s * 0.082], [0.128, s * 0.082], [TR.r, s * 0.078], [TR.r, s * 0.072], [0.13, s * 0.07], [0, s * 0.07]], F.dunkel, { seg: 34 }); // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const y = -0.0643 + i * 0.0117;
      dreh('y', [0, 0, Z], [[0.108, y - 0.0058], [0.1165, y - 0.0035], [0.1185, y], [0.1165, y + 0.0035], [0.108, y + 0.0058]], i % 3 === 1 ? '#25292b' : '#1c1f20', { seg: 30, weich: 1 }); // prettier-ignore
    }
    // the middle of the side one plugs into: three sockets with their lids, the button of the cut-out, the grip one winds with
    N.stoff('lack');
    zyl('y', [0, 0, Z], 0.1, 0.082, 0.088, '#3a4145', { seg: 32 });
    for (const { p } of TR.dosen) {
      zyl('y', [p[0], 0, p[2]], 0.0275, 0.088, 0.098, F.grau, { seg: 22 });
      N.stoff('matt');
      zyl('y', [p[0], 0, p[2]], 0.0205, 0.098, 0.0985, F.nah, { seg: 20, f: 0 });
      N.stoff('lack');
      N.mit(reihe(an(p[0], 0.094, p[2] + 0.028), um.x(1.25)), () => tafel('y', rund(0.052, 0.05, 0.014), -0.003, 0.002, F.grau, 0.0008)); // prettier-ignore
    }
    zyl('y', [0, 0, Z], 0.008, 0.088, 0.096, '#b3231d', { seg: 14 });
    N.stoff('matt');
    zyl('y', [-0.105, 0, Z + 0.06], 0.0105, 0.08, 0.135, F.gummi, { seg: 14, f: 0.003 });
    quader(-0.13, -0.08, 0.078, 0.084, Z + 0.045, Z + 0.075, F.dunkel, { f: 0.002, k: 1 });
    return N.fertig();
  }
  // ---- plugs: the common one with its bent sleeve, the round blue one the band mill has ----
  const STECKER = [0.062, 0.135];
  function stecker(blau) {
    const N = FNETZ.neu(),
      { dreh, zyl, quader } = N;
    N.teil('stecker').stoff(blau ? 'lack' : 'matt');
    if (blau) {
      dreh('y', [0, 0, 0], [[0, -0.012], [0.0295, -0.012], [0.031, -0.006], [0.031, 0.034], [0.027, 0.04], [0.0255, 0.088], [0.0205, 0.102], [0.0165, 0.108]], F.blau, { seg: 26 }); // prettier-ignore
      for (let i = 0; i < 10; i++)
        N.mit(um.y((i / 10) * 2 * PI), () =>
          quader(0.0262, 0.0278, 0.046, 0.082, -0.0024, 0.0024, '#234f88', { f: 0 })
        );
      N.stoff('matt');
      zyl('y', [0, 0, 0], 0.0165, 0.106, 0.122, F.nah, { seg: 18 });
      zyl('y', [0, 0, 0], 0.0085, 0.12, STECKER[1], F.nah, { seg: 12 });
    } else {
      dreh('y', [0, 0, 0], [[0, -0.004], [0.0185, -0.004], [0.0195, 0.002], [0.0195, 0.014], [0.0165, 0.022], [0.0135, 0.036], [0.0085, 0.042]], F.nah, { seg: 22 }); // prettier-ignore
      for (const s of [-1, 1]) quader(s > 0 ? 0.0165 : -0.0205, s > 0 ? 0.0205 : -0.0165, 0.001, 0.013, -0.006, 0.006, '#24282a', { f: 0.001, k: 1 }); // prettier-ignore
      dreh(
        'y',
        [0, 0, 0],
        [
          [0.0085, 0.04],
          [0.0066, 0.05],
          [0.0052, STECKER[0]],
        ],
        F.nah,
        { seg: 12 }
      );
    }
    return N.fertig();
  }
  return { aggregat, trommel, stecker, gebogen, AGG, TR, STECKER, F };
})();
if (typeof window !== 'undefined') window.FMSTROM = FMSTROM;
