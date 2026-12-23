// ===================== V27c: the stand of the gantry router and what is under it (FGESTELL, pure) =====================
// A frame of steel tube on levelling feet: on top a folded plate, on it stands the machine; on the lower shelf at the back a quiet compressor, in front the vacuum, its
// clear hose goes along the right side to the back and up. Left the unit that cleans and regulates the air, front left the screen on its arm, front right the
// emergency stop; every cable ends where it belongs. Everything in the machine’s frame (FMASS), part „fest“; +x is the left hand of the one who stands before it.
//   FGESTELL.bau()      { 'fest:lack', 'fest:metall', … }      .SAUGER   the upper end of the fixed hose: from there the moving one goes on
//   .SCHIRM             the face of the screen (p, w, h, n, r, o): the page lays a live picture on it
//   .MASS               what it takes up: the stand, the screen, all of it: [x0, x1, y0, y1, z0, z1]
import { FNETZ } from './fert_netz.js';
import { FMASS } from './fert_mass.js';
import { FKLEIN } from './fert_kleinteile.js';
export const FGESTELL = (() => {
  const { sin, cos, PI, hypot, atan2 } = Math,
    { an, um, reihe } = FNETZ,
    { rund, scheit, klotz, eck, viel, bogen, kabel, wendel, uhr } = FKLEIN,
    HB = FMASS.HB;
  const S = {
    rohr: '#33383c',
    blech: '#3f464a',
    graphit: '#2a2e31',
    petrol: '#2f5f63',
    kante: '#5d8f93',
    alu: '#c3c7c9',
    stahl: '#8f9599',
    schwarz: '#1c1e20',
    holz: '#b98f5e',
    messing: '#b08d3e',
    rot: '#b3261e',
    gelb: '#d8a816',
    luft: '#27484c',
  };
  const P = { x: 0.4, y0: -0.52, y1: 0.48 }, // the plate on top
    BX = 0.37, // the legs
    BY = [-0.49, 0.45],
    BO = 0.158, // top of the lower shelf
    SAUGER = [-0.28, -0.614, 0.6]; // (so far behind that the moving hose clears the plate when the gantry stands in front)
  const MASS = {
    gestell: [-P.x, P.x, P.y0, P.y1, 0, HB],
    schirm: [0.33, 0.67, 0.255, 0.6, 0.55, 1.29],
    alles: [-0.41, 0.67, -0.66, 0.6, 0, 1.29],
  };
  // ---------------------------------------------------------------- the frame ----------------------------------------------------------------
  function rahmen(N) {
    const { quader } = N,
      r = 0.02;
    N.teil('fest').stoff('lack');
    for (const x of [-BX, BX])
      for (const y of BY) {
        quader(x - r, x + r, y - r, y + r, 0.046, HB - 0.024, S.rohr, { f: 0.003 });
        // levelling foot: plate, thread, lock nut
        N.stoff('metall');
        N.mit(an(x, y, 0), () => {
          scheit(N, viel(12, 0.026), 0, 0.013, '#6d7579', { f: 0.004, kante: '#a9afb3' });
          scheit(N, viel(6, 0.006), 0.012, 0.05, '#c9cdd0', { f: 0 });
          scheit(N, viel(6, 0.0105), 0.036, 0.046, S.stahl, { f: 0 });
        });
        N.stoff('lack');
      }
    for (const z of [0.12, HB - 0.044]) {
      for (const y of BY) quader(-BX + r, BX - r, y - r, y + r, z - r, z + r, S.rohr, { f: 0.003 });
      for (const x of [-BX, BX]) quader(x - r, x + r, BY[0] + r, BY[1] - r, z - r, z + r, S.rohr, { f: 0.003 });
    }
    // the folded plate the machine stands on
    klotz(N, -P.x, P.x, P.y0, P.y1, HB - 0.024, HB, S.blech, { f: 0.002, e: 0.008, kante: '#6d767b' });
    // the lower shelf: a board of birch, its plies at the front
    N.stoff('matt');
    klotz(N, -0.348, 0.348, -0.505, 0.466, BO - 0.018, BO, S.holz, { f: 0.0015, kante: '#cba676' });
    for (let i = 0; i < 4; i++) {
      const z = BO - 0.0155 + i * 0.0036;
      N.flach(
        [
          [0.347, 0.4662, z],
          [-0.347, 0.4662, z],
          [-0.347, 0.4662, z + 0.0014],
          [0.347, 0.4662, z + 0.0014],
        ],
        '#7a5a38'
      );
    }
    // a flat drawer for keys, clamps and cutters under the plate
    N.stoff('lack');
    for (const x of [-0.212, 0.206]) quader(x, x + 0.006, 0.12, 0.45, 0.598, HB - 0.064, S.rohr, { f: 0 });
    quader(-BX + r, BX - r, 0.11, 0.135, HB - 0.064, HB - 0.044, S.rohr, { f: 0 }); // (its rails hang from the front tube and from a bar across)
    quader(-0.2, 0.2, 0.14, 0.45, 0.606, 0.655, '#565e62', { f: 0 });
    klotz(N, -0.206, 0.206, 0.45, 0.466, 0.6, 0.666, '#5b6368', { f: 0.002, kante: '#80898e' });
    N.stoff('metall');
    griff(N, 0.13, 0.466, 0.633);
  }
  const griff = (N, b, y, z) =>
    kabel(
      N,
      bogen(
        [
          [-b, y - 0.001, z],
          [-b, y + 0.026, z],
          [b, y + 0.026, z],
          [b, y - 0.001, z],
        ],
        0.012,
        45
      ),
      0.0048,
      S.alu
    );
  // ---------------------------------------------------------------- the vacuum ----------------------------------------------------------------
  const VX = 0.03,
    VY = 0.2;
  function sauger(N) {
    const c = [VX, VY, BO];
    N.stoff('matt');
    for (const x of [-0.105, 0.105])
      for (const y of [-0.105, 0.105]) {
        N.mit(reihe(an(VX + x, VY + y, BO + 0.022), um.y(PI / 2)), () =>
          scheit(N, viel(8, 0.022), -0.009, 0.009, S.schwarz, { f: 0 })
        );
        N.quader(VX + x - 0.013, VX + x + 0.013, VY + y - 0.014, VY + y + 0.014, BO + 0.03, BO + 0.052, '#44494d', {
          f: 0,
        });
      }
    N.stoff('lack');
    rund(
      N,
      'z',
      c,
      [
        [0, 0.046],
        [0.14, 0.046],
        [0.16, 0.058],
        [0.162, 0.09],
        [0.152, 0.096],
        [0, 0.096],
      ],
      [S.graphit, '#3b4145', S.graphit, '#4d5458', S.graphit],
      18
    );
    rund(
      N,
      'z',
      c,
      [
        [0, 0.262],
        [0.158, 0.262],
        [0.166, 0.27],
        [0.166, 0.288],
        [0.158, 0.296],
        [0.156, 0.345],
        [0.14, 0.38],
        [0.105, 0.4],
        [0, 0.404],
      ],
      [S.graphit, S.graphit, '#3b4145', '#4d5458', S.petrol, S.petrol, S.kante, S.petrol],
      18
    );
    N.stoff('metall');
    rund(
      N,
      'z',
      c,
      [
        [0, 0.094],
        [0.152, 0.094],
        [0.156, 0.264],
        [0, 0.264],
      ],
      '#b4babd',
      18
    );
    // latches, the handle over the lid
    for (const s of [-1, 1])
      klotz(
        N,
        VX + s * 0.166 - 0.006,
        VX + s * 0.166 + 0.006,
        VY - 0.019,
        VY + 0.019,
        BO + 0.232,
        BO + 0.294,
        '#9aa0a4',
        { f: 0.002 }
      );
    N.stoff('lack');
    kabel(
      N,
      bogen(
        [
          [VX - 0.085, VY, BO + 0.39],
          [VX - 0.075, VY, BO + 0.432],
          [VX + 0.075, VY, BO + 0.432],
          [VX + 0.085, VY, BO + 0.39],
        ],
        0.022,
        30
      ),
      0.0095,
      S.graphit,
      6
    );
    // the panel: switch with its pointer, a socket for the machine (the vacuum starts with it), a lamp
    klotz(N, VX - 0.075, VX + 0.075, VY + 0.1, VY + 0.168, BO + 0.302, BO + 0.35, '#3b4145', { f: 0.003, e: 0.006 });
    N.mit(reihe(an(VX + 0.042, VY + 0.168, BO + 0.326), um.x(-PI / 2)), () => {
      scheit(N, viel(12, 0.0165), 0, 0.012, S.graphit, { f: 0.002, kante: '#5c6367' });
      N.strich(-0.0015, 0.0015, 0.002, 0.014, 0.0121, '#e8eaea');
    });
    N.mit(reihe(an(VX - 0.03, VY + 0.168, BO + 0.326), um.x(-PI / 2)), () => {
      scheit(N, viel(12, 0.02), 0, 0.005, '#6d7579', { f: 0.0012 });
      N.flach(
        viel(10, 0.014).map(q => [...q, 0.0051]),
        '#17191a'
      );
    });
    N.flach(
      eck(VX + 0.008, VX + 0.013, BO + 0.323, BO + 0.329).map(q => [q[0], VY + 0.1684, q[1]]),
      '#5fc97a',
      c
    );
    // the inlet at its right side
    N.stoff('metall');
    rund(
      N,
      'x',
      [VX - 0.153, VY, BO + 0.205],
      [
        [0, -0.048],
        [0.0262, -0.048],
        [0.0262, -0.012],
        [0.032, -0.01],
        [0.032, 0.004],
        [0, 0.004],
      ],
      ['#5c6367', '#8f9599', '#b4babd', '#b4babd', '#8f9599'],
      12
    );
    // its hose: along the right side to the back, out under the plate, up behind the machine
    schlauch(
      N,
      bogen(
        [
          [VX - 0.185, VY, BO + 0.205],
          [-0.296, VY, BO + 0.205],
          [-0.296, -0.3, BO + 0.2],
          [SAUGER[0], SAUGER[1], BO + 0.24],
          [SAUGER[0], SAUGER[1], SAUGER[2] - 0.045],
        ],
        0.11,
        22
      )
    );
    N.stoff('lack');
    rund(
      N,
      'z',
      [SAUGER[0], SAUGER[1], 0],
      [
        [0, SAUGER[2] - 0.075],
        [0.0268, SAUGER[2] - 0.075],
        [0.0282, SAUGER[2] - 0.071],
        [0.0282, SAUGER[2] - 0.004],
        [0.0268, SAUGER[2]],
        [0, SAUGER[2]],
      ],
      [S.schwarz, '#34383b', S.schwarz, '#34383b', S.schwarz],
      12
    );
    // what holds it: a strip down from the rear tube, a clip round the cuff
    N.stoff('metall');
    klotz(
      N,
      SAUGER[0] - 0.012,
      SAUGER[0] + 0.012,
      BY[0] - 0.024,
      BY[0] - 0.02,
      SAUGER[2] - 0.062,
      HB - 0.034,
      S.stahl,
      { f: 0.0008 }
    );
    klotz(
      N,
      SAUGER[0] - 0.009,
      SAUGER[0] + 0.009,
      SAUGER[1] + 0.027,
      BY[0] - 0.022,
      SAUGER[2] - 0.05,
      SAUGER[2] - 0.03,
      S.stahl,
      { f: 0.0008 }
    );
    rund(
      N,
      'z',
      [SAUGER[0], SAUGER[1], SAUGER[2] - 0.04],
      [
        [0.0276, -0.01],
        [0.0302, -0.01],
        [0.0302, 0.01],
        [0.0276, 0.01],
        [0.0276, -0.01],
      ],
      S.alu,
      12
    );
  }
  // a clear hose, 40 mm inside, a wire wound in its wall
  function schlauch(N, W, r = 0.0225) {
    N.stoff('glas');
    N.rohr(W, r, '#ffffff', { seg: 10 });
    N.stoff('metall');
    wendel(N, W, r - 0.0004, 0.024, '#aeb4b8', 0.0026, 7);
  }
  // ---------------------------------------------------------------- the compressor ----------------------------------------------------------------
  const KX = 0.055,
    KY = -0.27,
    KZ = BO + 0.17; // the axis of its vessel
  function verdichter(N) {
    // rubber feet, two saddles, the vessel with its domed ends
    N.stoff('matt');
    for (const x of [-0.165, 0.165])
      for (const y of [-0.085, 0.085])
        N.mit(an(KX + x, KY + y, BO), () => scheit(N, viel(8, 0.018), 0, 0.022, S.schwarz, { f: 0 }));
    N.stoff('lack');
    for (const x of [-0.165, 0.165])
      N.platte(
        'x',
        [
          [KY - 0.105, BO + 0.02],
          [KY + 0.105, BO + 0.02],
          [KY + 0.105, BO + 0.028],
          [KY + 0.075, BO + 0.085],
          [KY - 0.075, BO + 0.085],
          [KY - 0.105, BO + 0.028],
        ],
        KX + x - 0.018,
        KX + x + 0.018,
        '#454c50'
      );
    rund(
      N,
      'x',
      [KX, KY, KZ],
      [
        [0, -0.27],
        [0.055, -0.266],
        [0.096, -0.25],
        [0.119, -0.224],
        [0.125, -0.19],
        [0.125, 0.19],
        [0.119, 0.224],
        [0.096, 0.25],
        [0.055, 0.266],
        [0, 0.27],
      ],
      S.petrol,
      18,
      { weich: true }
    );
    // the plate on it, the motor with its ribs, a cylinder head at either end, before each a fan
    const zt = KZ + 0.125,
      zm = zt + 0.082;
    klotz(N, KX - 0.17, KX + 0.17, KY - 0.085, KY + 0.085, zt - 0.004, zt + 0.004, '#454c50', { f: 0.001 });
    for (const x of [-0.06, 0.06])
      N.quader(KX + x - 0.012, KX + x + 0.012, KY - 0.05, KY + 0.05, zt + 0.004, zt + 0.034, '#454c50', { f: 0 });
    const rippen = [[0, -0.082]];
    for (let i = 0; i < 5; i++) {
      const h = -0.082 + i * 0.0335;
      rippen.push([0.06, h], [0.06, h + (i < 4 ? 0.024 : 0.033)]);
      if (i < 4) rippen.push([0.0535, h + 0.029]);
    }
    rippen.push([0, 0.0855]);
    rund(N, 'x', [KX, KY, zm], rippen, S.graphit, 12);
    N.stoff('metall');
    for (const s of [-1, 1]) {
      const x = KX + s * 0.112;
      klotz(N, x - 0.028, x + 0.028, KY - 0.038, KY + 0.038, zm - 0.055, zm + 0.05, '#a9afb3', { f: 0.003 });
      for (let i = 0; i < 5; i++)
        N.quader(x - 0.034, x + 0.034, KY - 0.048, KY + 0.048, zm - 0.04 + i * 0.02, zm - 0.037 + i * 0.02, '#c3c7c9', {
          f: 0,
        });
      N.stoff('lack');
      const L = [
        [0, 0.03],
        [0.052, 0.03],
        [0.055, 0.034],
        [0.055, 0.05],
        [0.046, 0.058],
        [0, 0.058],
      ].map(([r, h]) => [r, s * h]);
      rund(N, 'x', [x, KY, zm], s > 0 ? L : L.reverse(), S.graphit, 12);
      for (let i = 1; i < 3; i++) {
        const r = i * 0.017;
        for (let k = 0; k < 6; k++) {
          const a = (k * 2 * PI) / 6 + 0.09,
            b = ((k + 1) * 2 * PI) / 6 - 0.09,
            q = (rr, w) => [x + s * 0.0583, KY + rr * cos(w), zm + rr * sin(w)];
          N.flach([q(r - 0.005, a), q(r + 0.005, a), q(r + 0.005, b), q(r - 0.005, b)], '#0d0e0f', [KX, KY, zm]);
        }
      }
      N.stoff('metall');
    }
    // the pressure switch on the vessel, before it the gauges and the regulator, the coupling
    const x0 = KX + 0.215;
    N.stoff('metall');
    N.mit(an(x0, KY, 0), () => scheit(N, viel(8, 0.011), KZ + 0.1, zt + 0.03, S.messing, { f: 0 }));
    N.stoff('lack');
    klotz(N, x0 - 0.034, x0 + 0.034, KY - 0.03, KY + 0.034, zt + 0.02, zt + 0.092, S.graphit, { f: 0.004 });
    N.mit(an(x0, KY, zt + 0.092), () => scheit(N, viel(8, 0.016), 0, 0.02, S.rot, { f: 0.003 }));
    N.mit(reihe(an(x0 + 0.014, KY + 0.054, zt + 0.062), um.x(-PI / 2)), () => uhr(N, 0.021, 0.72));
    N.stoff('metall');
    N.mit(reihe(an(x0 + 0.014, KY + 0.032, zt + 0.062), um.x(-PI / 2)), () =>
      scheit(N, viel(6, 0.006), 0, 0.01, S.messing, { f: 0 })
    );
    // … the regulator: a body, its knob, the second gauge, the quick coupling to the front
    klotz(N, x0 - 0.03, x0 - 0.004, KY + 0.034, KY + 0.068, zt + 0.018, zt + 0.05, S.alu, { f: 0.002 });
    N.mit(reihe(an(x0 - 0.017, KY + 0.068, zt + 0.034), um.x(-PI / 2)), () => {
      scheit(N, viel(6, 0.0085), 0, 0.007, S.messing, { f: 0 });
      scheit(N, viel(8, 0.0085), 0.007, 0.024, S.stahl, { f: 0 });
      scheit(N, viel(8, 0.0105), 0.024, 0.036, '#a9b0b4', { f: 0.0015 });
    });
    N.stoff('lack');
    N.mit(an(x0 - 0.017, KY + 0.051, zt + 0.05), () =>
      scheit(N, viel(8, 0.0125), 0, 0.022, S.schwarz, { f: 0.002, kante: '#4d5458' })
    );
    N.mit(reihe(an(x0 - 0.05, KY + 0.075, zt + 0.034), um.x(-PI / 2)), () => uhr(N, 0.021, 0.58));
    N.stoff('metall');
    N.mit(reihe(an(x0 - 0.03, KY + 0.051, zt + 0.034), um.y(-PI / 2)), () =>
      scheit(N, viel(6, 0.005), 0, 0.022, S.messing, { f: 0 })
    );
    // a bar to carry it by
    N.stoff('lack');
    kabel(
      N,
      bogen(
        [
          [KX - 0.2, KY - 0.055, KZ + 0.108],
          [KX - 0.215, KY - 0.055, zt + 0.12],
          [KX - 0.215, KY + 0.055, zt + 0.12],
          [KX - 0.2, KY + 0.055, KZ + 0.108],
        ],
        0.03,
        30
      ),
      0.0095,
      S.graphit,
      6
    );
    return [x0 - 0.017, KY + 0.104, zt + 0.034]; // the end of the coupling
  }
  // ---------------------------------------------------------------- air: filter, regulator, gauge at the left side of the stand ----------------------------------------------------------------
  function wartung(N, von) {
    const x = BX + 0.02,
      y = -0.2,
      z = 0.63;
    N.stoff('metall');
    klotz(N, x, x + 0.004, y - 0.075, y + 0.075, z - 0.02, z + 0.06, '#9aa0a4', { f: 0.0008 });
    for (const dy of [-0.034, 0.034])
      klotz(N, x + 0.004, x + 0.048, y + dy - 0.027, y + dy + 0.027, z - 0.018, z + 0.03, S.alu, { f: 0.003 });
    klotz(N, x + 0.01, x + 0.042, y - 0.008, y + 0.008, z - 0.012, z + 0.024, '#7e858a', { f: 0.001 });
    // the bowl of the filter in its guard, a little water in it; the regulator’s knob, its gauge
    N.stoff('glas');
    N.mit(an(x + 0.026, y + 0.034, 0), () => scheit(N, viel(12, 0.018), z - 0.085, z - 0.018, '#ffffff', { f: 0 }));
    N.stoff('lack');
    N.mit(an(x + 0.026, y + 0.034, 0), () => {
      scheit(N, viel(8, 0.0165), z - 0.083, z - 0.074, '#6f8f96', { f: 0 });
      scheit(N, viel(10, 0.0205), z - 0.03, z - 0.018, S.graphit, { f: 0 });
      scheit(N, viel(6, 0.0065), z - 0.098, z - 0.085, S.graphit, { f: 0 });
      for (let k = 0; k < 4; k++)
        N.mit(um.z((k * PI) / 2 + 0.4), () =>
          N.quader(0.0178, 0.02, -0.003, 0.003, z - 0.088, z - 0.03, S.graphit, { f: 0 })
        );
      scheit(N, viel(10, 0.0205), z - 0.09, z - 0.085, S.graphit, { f: 0 });
    });
    N.mit(an(x + 0.026, y - 0.034, 0), () =>
      scheit(N, viel(12, 0.0185), z - 0.056, z - 0.018, S.graphit, { f: 0, g: 0.003, kante: '#4d5458' })
    );
    N.mit(reihe(an(x + 0.064, y - 0.034, z + 0.006), um.z(PI / 2), um.x(PI / 2)), () => uhr(N, 0.021, 0.62));
    // hoses: from the compressor in at the front, out at the back, up to the valves under the magazine
    N.stoff('metall');
    for (const s of [-1, 1])
      N.mit(reihe(an(x + 0.026, y + s * 0.061, z + 0.006), um.x((-s * PI) / 2)), () =>
        scheit(N, viel(6, 0.0075), 0, 0.014, S.messing, { f: 0.001 })
      );
    N.stoff('matt');
    kabel(
      N,
      bogen(
        [
          von,
          [von[0], von[1] + 0.07, von[2]],
          [x + 0.026, von[1] + 0.09, von[2] - 0.012],
          [x + 0.026, von[1] + 0.095, z + 0.006],
          [x + 0.026, y + 0.074, z + 0.006],
        ],
        0.05,
        36
      ),
      0.0055,
      S.luft
    );
    kabel(
      N,
      bogen(
        [
          [x + 0.026, y - 0.074, z + 0.006],
          [x + 0.01, -0.531, z + 0.03],
          [0.1, -0.531, HB - 0.05],
          [0.1, -0.531, HB + 0.085],
          [0.1, -0.448, HB + 0.085],
        ],
        0.03,
        45
      ),
      0.0032,
      S.luft
    );
  }
  // ---------------------------------------------------------------- emergency stop, front right on the plate ----------------------------------------------------------------
  const HALT = [-0.28, 0.455];
  function nothalt(N) {
    const [x, y] = HALT;
    N.stoff('metall');
    N.mit(an(x, y, HB), () => scheit(N, viel(12, 0.0205), 0, 0.007, S.stahl, { f: 0.001 }));
    N.stoff('lack');
    klotz(N, x - 0.024, x + 0.024, y - 0.022, y + 0.022, HB + 0.007, HB + 0.043, S.graphit, { f: 0.002, e: 0.004 });
    klotz(N, x - 0.022, x + 0.022, y - 0.02, y + 0.02, HB + 0.043, HB + 0.0465, S.gelb, { f: 0.0008, e: 0.004 });
    rund(
      N,
      'z',
      [x, y, HB + 0.0465],
      [
        [0, 0],
        [0.0095, 0],
        [0.0095, 0.007],
        [0.0175, 0.01],
        [0.0195, 0.015],
        [0.0185, 0.0205],
        [0.013, 0.025],
        [0, 0.0265],
      ],
      ['#24282a', '#24282a', '#7d1a14', '#a5221b', S.rot, '#c23a30', '#c23a30'],
      12
    );
    // its cable: along the front edge, round the corner, under the plate to the back of the machine
    N.stoff('matt');
    const zu = HB - 0.031;
    kabel(
      N,
      bogen(
        [
          [x - 0.022, y, HB + 0.018],
          [x - 0.055, y, HB + 0.003],
          [-0.4035, y, HB + 0.003],
          [-0.4035, y - 0.02, zu - 0.012],
          [-0.394, -0.5168, zu - 0.012],
          [0.2, -0.5168, zu - 0.012],
          [0.2, -0.53, HB - 0.02],
          [0.2, -0.53, HB + 0.03],
          [0.2, -0.492, HB + 0.03],
        ],
        0.016,
        90
      ),
      0.0026,
      '#24282a'
    );
  }
  // ---------------------------------------------------------------- the screen on its arm, front left ----------------------------------------------------------------
  const MAST = [0.43, 0.28],
    SCHIRM = { c: [0.5, 0.45, 1.165], dreh: 0.56, kipp: 0.2, b: 0.345, h: 0.215 };
  // the face of its picture, for a live one laid on it: the middle p (half a millimetre before the painted one), w × h, and the way it looks: turned by dreh about the
  // upright axis, then leant back by kipp; n points to the one who looks, r to his right, o up along the screen – the machine’s frame
  const BILD = (() => {
    const { c, dreh: d, kipp: k, b, h } = SCHIRM,
      n = [-sin(d) * cos(k), cos(d) * cos(k), sin(k)],
      o = [sin(d) * sin(k), -cos(d) * sin(k), cos(k)],
      r = [-cos(d), -sin(d), 0];
    return { c, b, p: c.map((v, i) => v + n[i] * 0.0088), w: b, h, dreh: d, kipp: k, n, r, o };
  })();
  function schluessel(N) {
    const [x, y] = [0.06, 0.457];
    N.stoff('metall');
    kabel(
      N,
      [
        [x - 0.09, y, HB + 0.006],
        [x + 0.075, y - 0.006, HB + 0.0025],
      ],
      0.0023,
      '#c9cdd0',
      6
    );
    N.stoff('lack');
    N.mit(reihe(an(x - 0.098, y, HB + 0.006), um.z(-0.036), um.x(PI / 2)), () =>
      scheit(
        N,
        [
          [-0.007, -0.006],
          [0.007, -0.006],
          [0.009, 0],
          [0.007, 0.006],
          [-0.007, 0.006],
          [-0.009, 0],
        ],
        -0.0205,
        0.0205,
        S.petrol,
        { f: 0.002, g: 0.002, kante: S.kante }
      )
    );
  }
  function schirm(N) {
    const [mx, my] = MAST,
      { c, dreh, kipp, b, h } = SCHIRM,
      // the back of the screen, where the arm holds it
      ax = c[0] + sin(dreh) * 0.05,
      ay = c[1] - cos(dreh) * 0.05;
    N.stoff('metall');
    // a strip hangs from the side tube, two clips on it, the mast, its cap
    klotz(N, BX + 0.02, BX + 0.026, my - 0.026, my + 0.026, 0.56, HB - 0.026, S.stahl, { f: 0.0012, kante: '#b4babd' });
    for (const z of [0.585, 0.69])
      klotz(N, BX + 0.02, mx + 0.018, my - 0.018, my + 0.018, z - 0.012, z + 0.012, '#9aa0a4', { f: 0.002 });
    rund(
      N,
      'z',
      [mx, my, 0],
      [
        [0, 0.555],
        [0.0125, 0.555],
        [0.0125, 1.165],
        [0, 1.165],
      ],
      '#b9bec1',
      12
    );
    for (const [z, x, y] of [
      [1.135, mx, my],
      [1.135, ax, ay],
      [0.925, mx, my],
    ])
      N.mit(an(x, y, z), () => scheit(N, viel(12, 0.0195), -0.018, 0.018, '#4d5458', { f: 0.002, kante: '#80898e' }));
    N.stoff('lack');
    klotz(N, mx - 0.017, mx + 0.017, my + 0.012, my + 0.03, 0.985, 1.045, S.graphit, { f: 0.002, kante: '#4d5458' });
    N.flach(
      eck(-0.003, 0.003, -0.003, 0.003).map(q => [mx + q[0], my + 0.0302, 1.034 + q[1]]),
      '#5fc97a',
      [mx, my, 1]
    );
    const stange = (p, q, z, hh, d) => {
      // a flat bar between two joints
      const l = hypot(q[0] - p[0], q[1] - p[1]);
      N.mit(reihe(an(p[0], p[1], z), um.z(atan2(q[1] - p[1], q[0] - p[0]))), () =>
        klotz(N, 0.014, l - 0.014, -d, d, -hh, hh, S.blech, { f: 0.002, kante: '#6d767b' })
      );
    };
    stange(MAST, [ax, ay], 1.135, 0.012, 0.007);
    // the keyboard’s tray under it
    const t = [c[0] - sin(dreh) * 0.012, c[1] + cos(dreh) * 0.012];
    stange(MAST, [t[0] + 0.02, t[1] - 0.02], 0.925, 0.007, 0.011);
    N.mit(reihe(an(t[0], t[1], 0.9325), um.z(dreh), um.x(-0.1)), () => {
      klotz(N, -0.15, 0.15, -0.062, 0.062, -0.004, 0, S.blech, { f: 0.001, e: 0.01, kante: '#6d767b' });
      klotz(N, -0.138, 0.138, -0.05, 0.05, 0, 0.009, S.graphit, { f: 0.002, e: 0.006, kante: '#4d5458' });
      N.stoff('matt');
      // keys: five rows, the long one in the middle of the last
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 13; i++) {
          if (!j && i > 3 && i < 9) continue;
          const x = 0.1235 - i * 0.0198 - (j % 2) * 0.002,
            y = 0.036 - j * 0.0176; // (the first row lies nearest to the hands)
          N.strich(x - 0.0083, x + 0.0083, y - 0.0072, y + 0.0072, 0.0092, i % 12 ? '#4a5054' : '#5f676b');
        }
      N.strich(-0.0495, 0.0443, 0.0288, 0.0432, 0.0092, '#4a5054');
      N.stoff('lack');
    });
    N.mit(reihe(an(...c), um.z(dreh), um.x(kipp)), () => {
      const X = b / 2 + 0.006,
        Z = h / 2 + 0.006;
      // its case, behind it the small computer, the joint
      klotz(N, -X, X, -0.012, 0.006, -Z - 0.004, Z, S.graphit, { f: 0.002, e: 0.002, kante: '#4d5458' });
      klotz(N, -0.075, 0.075, -0.046, -0.012, -0.07, 0.05, '#3b4145', { f: 0.003, kante: '#5c6367' });
      N.stoff('matt');
      bild(N, b, h, 0.0063);
    });
  }
  // what it shows: where the axes stand, the way of the cutter over the board, the lines of the program, which tool. (u to the right and v up for the one who looks at
  // it from the front: there −x is to the right)
  const SEG = {
    0: 'abcdef',
    1: 'bc',
    2: 'abged',
    3: 'abgcd',
    4: 'fgbc',
    5: 'afgcd',
    6: 'afgedc',
    7: 'abc',
    8: 'abcdefg',
    9: 'abcdfg',
    '-': 'g',
  };
  function bild(N, b, h, y) {
    const feld = (u0, u1, v0, v1, c, k = 1) => {
        const d = y + k * 0.0003;
        N.flach(
          [
            [-u0, d, v0],
            [-u0, d, v1],
            [-u1, d, v1],
            [-u1, d, v0],
          ],
          c,
          [0, -1, 0]
        );
      },
      zug = (L, d, c, k = 1) => {
        // a line of straight pieces, d half its width
        const q = y + k * 0.0003;
        for (let i = 1; i < L.length; i++) {
          const [p, r] = [L[i - 1], L[i]],
            l = hypot(r[0] - p[0], r[1] - p[1]) || 1,
            nx = (-(r[1] - p[1]) / l) * d,
            ny = ((r[0] - p[0]) / l) * d;
          N.flach(
            [
              [-p[0] - nx, q, p[1] + ny],
              [-p[0] + nx, q, p[1] - ny],
              [-r[0] + nx, q, r[1] - ny],
              [-r[0] - nx, q, r[1] + ny],
            ],
            c,
            [0, -1, 0]
          );
        }
      },
      ziffer = (z, u, v, w, H, c) => {
        const t = 0.0011,
          m = v + H / 2,
          L = {
            a: [u, u + w, v + H - t, v + H + t],
            d: [u, u + w, v - t, v + t],
            g: [u, u + w, m - t, m + t],
            f: [u - t, u + t, m, v + H],
            b: [u + w - t, u + w + t, m, v + H],
            e: [u - t, u + t, v, m],
            c: [u + w - t, u + w + t, v, m],
          };
        for (const s of SEG[z] || '') feld(...L[s], c, 3);
      },
      zahl = (t, u, v, w, H, c) => {
        for (const z of t) {
          if (z === '.') {
            feld(u - 0.002, u, v - 0.001, v + 0.001, c, 3);
            u += 0.0025;
            continue;
          }
          ziffer(z, u, v, w, H, c);
          u += w * 1.62;
        }
      };
    const U = b / 2,
      V = h / 2,
      hell = '#d6e6e6',
      matt = '#5f7f84';
    feld(-U, U, -V, V, '#10201f', 0);
    feld(-U, U, V - 0.014, V, '#1d3a3c');
    feld(-U + 0.005, -U + 0.012, V - 0.0105, V - 0.0035, '#5fc97a', 2);
    for (let i = 0; i < 4; i++) feld(-U + 0.022 + i * 0.026, -U + 0.04 + i * 0.026, V - 0.0085, V - 0.0055, matt, 2);
    // the axes: a letter of strokes and a number each
    [
      ['X', '-084.20'],
      ['Y', '-131.75'],
      ['Z', '031.40'],
    ].forEach(([a, t], i) => {
      const v = V - 0.044 - i * 0.03,
        u = -U + 0.01,
        w = 0.0095,
        H = 0.017;
      feld(-U + 0.004, -0.02, v - 0.0055, v + H + 0.0055, '#16302f');
      if (a === 'X') {
        zug(
          [
            [u, v],
            [u + w, v + H],
          ],
          0.0011,
          '#7fc4c0',
          3
        );
        zug(
          [
            [u, v + H],
            [u + w, v],
          ],
          0.0011,
          '#7fc4c0',
          3
        );
      } else if (a === 'Y') {
        zug(
          [
            [u, v + H],
            [u + w / 2, v + H / 2],
            [u + w, v + H],
          ],
          0.0011,
          '#7fc4c0',
          3
        );
        zug(
          [
            [u + w / 2, v + H / 2],
            [u + w / 2, v],
          ],
          0.0011,
          '#7fc4c0',
          3
        );
      } else
        zug(
          [
            [u, v + H],
            [u + w, v + H],
            [u, v],
            [u + w, v],
          ],
          0.0011,
          '#7fc4c0',
          3
        );
      zahl(t, u + 0.024 + (t[0] === '-' ? 0 : 0.0154), v, w, H, hell);
    });
    // tool and speed
    feld(-U + 0.004, -0.02, V - 0.142, V - 0.119, '#1d3a3c');
    zug(
      [
        [-U + 0.01, V - 0.123],
        [-U + 0.019, V - 0.123],
      ],
      0.001,
      '#7fc4c0',
      3
    );
    zug(
      [
        [-U + 0.0145, V - 0.123],
        [-U + 0.0145, V - 0.138],
      ],
      0.001,
      '#7fc4c0',
      3
    );
    zahl('02', -U + 0.026, V - 0.138, 0.0075, 0.014, hell);
    zahl('16000', -U + 0.075, V - 0.138, 0.0075, 0.014, hell);
    // the program: line under line, the one that runs is marked
    const z0 = FNETZ.zufall(5);
    for (let i = 0; i < 5; i++) {
      const v = V - 0.153 - i * 0.0118;
      if (i === 2) feld(-U + 0.004, -0.02, v - 0.0028, v + 0.0068, '#2f5f63', 2);
      let u = -U + 0.01;
      for (let k = 0; k < 4; k++) {
        const l = k ? 0.014 + z0() * 0.013 : 0.011;
        feld(u, u + l, v + 0.0005, v + 0.0036, i === 2 ? hell : k ? matt : '#7f9a6a', 3);
        u += l + 0.006;
      }
    }
    // the board from above, the groove as a line, how far it is cut, where the cutter stands
    const c = [U - 0.085, -0.008],
      bx = 0.05,
      by = 0.076,
      ring = (x, z, r) => FNETZ.rund(2 * x, 2 * z, r, 3).map(q => [c[0] + q[0], c[1] + q[1]]);
    feld(-0.012, U - 0.005, -V + 0.006, V - 0.02, '#16302f');
    for (let i = 1; i < 5; i++) feld(-0.012 + i * 0.034, -0.0114 + i * 0.034, -V + 0.006, V - 0.02, '#21403f', 2);
    feld(c[0] - bx, c[0] + bx, c[1] - by, c[1] + by, '#a8814f', 3);
    const R = ring(bx - 0.011, by - 0.011, 0.007);
    zug([...R, R[0]], 0.0011, '#5a4022', 4);
    zug(R.slice(0, 9), 0.0016, '#e9f3f2', 5);
    const p = R[8];
    zug(
      [
        [p[0] - 0.008, p[1]],
        [p[0] + 0.008, p[1]],
      ],
      0.0006,
      '#d65a4a',
      6
    );
    zug(
      [
        [p[0], p[1] - 0.008],
        [p[0], p[1] + 0.008],
      ],
      0.0006,
      '#d65a4a',
      6
    );
  }
  // ---------------------------------------------------------------- current ----------------------------------------------------------------
  function strom(N) {
    const hinten = BY[0] - 0.02,
      dunkel = '#24282a',
      k = (L, r = 0.0032, R = 0.03) => kabel(N, bogen(L, R, 60), r, dunkel);
    N.stoff('lack');
    // the power supply behind the rear tube, a row of sockets on the lower one
    klotz(N, -0.2, -0.05, hinten - 0.036, hinten, HB - 0.082, HB - 0.03, S.graphit, { f: 0.003, kante: '#4d5458' });
    N.flach(
      eck(-0.062, -0.058, HB - 0.045, HB - 0.041).map(q => [q[0], hinten - 0.0364, q[1]]),
      '#5fc97a',
      [0, 0, 0]
    );
    klotz(N, -0.02, 0.26, hinten - 0.042, hinten, 0.098, 0.142, '#d9dcda', { f: 0.004 });
    for (let i = 0; i < 5; i++)
      N.mit(reihe(an(0.015 + i * 0.05, hinten - 0.042, 0.12), um.x(PI / 2)), () =>
        N.flach(
          viel(10, 0.0165).map(q => [...q, 0.0003]),
          i < 3 ? S.schwarz : '#b9bebd'
        )
      );
    N.stoff('matt');
    // plugs of what hangs on it
    for (let i = 0; i < 3; i++)
      N.mit(reihe(an(0.015 + i * 0.05, hinten - 0.042, 0.12), um.x(PI / 2)), () =>
        scheit(N, viel(8, 0.0155), 0, 0.03, dunkel, { f: 0.004 })
      );
    const st = i => [0.015 + i * 0.05, hinten - 0.07, 0.12];
    // machine → supply → socket; the network from the control box to the screen; compressor, vacuum; the lead to the wall
    k(
      [
        [-0.2, -0.492, HB + 0.03],
        [-0.2, -0.535, HB + 0.03],
        [-0.165, -0.55, HB - 0.02],
        [-0.165, hinten - 0.018, HB - 0.031],
      ],
      0.0036,
      0.015
    );
    k([[-0.08, hinten - 0.018, HB - 0.081], [-0.08, hinten - 0.05, 0.2], [st(0)[0], st(0)[1] - 0.035, 0.121], st(0)]);
    k(
      [
        [KX + 0.1, KY - 0.03, KZ + 0.135],
        [KX + 0.1, KY - 0.17, KZ + 0.1],
        [st(1)[0], hinten - 0.095, 0.17],
        [st(1)[0], st(1)[1] - 0.03, 0.12],
        st(1),
      ],
      0.0036
    );
    k(
      [
        [VX + 0.1, VY - 0.115, BO + 0.32],
        [0.334, VY - 0.18, BO + 0.2],
        [0.334, VY - 0.2, BO + 0.006],
        [0.334, -0.47, BO + 0.006],
        [st(2)[0], st(2)[1] - 0.035, 0.12],
        st(2),
      ],
      0.0036
    );
    k(
      [
        [0.258, hinten - 0.022, 0.12],
        [0.3, hinten - 0.024, 0.115],
        [0.31, hinten - 0.06, 0.004],
        [0.36, -0.64, 0.004],
      ],
      0.004
    );
    N.stoff('lack');
    k(
      [
        [-0.14, -0.492, HB + 0.03],
        [-0.14, -0.53, HB + 0.03],
        [-0.14, -0.53, HB - 0.036],
        [0.3965, -0.53, HB - 0.036],
        [0.3965, MAST[1] - 0.016, HB - 0.036],
        [MAST[0], MAST[1] - 0.016, HB - 0.02],
        [MAST[0], MAST[1] - 0.016, 1.04],
        [0.515, 0.4, 1.03],
        [0.515, 0.4, 1.1],
      ],
      0.0027
    );
  }
  function bau() {
    const N = FNETZ.neu();
    rahmen(N);
    sauger(N);
    wartung(N, verdichter(N));
    nothalt(N);
    schluessel(N);
    schirm(N);
    strom(N);
    return N.fertig();
  }
  return { bau, SAUGER, MASS, SCHIRM: BILD };
})();
