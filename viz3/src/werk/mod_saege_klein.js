// ===================== V29: the small band mill, short, on its stones (KSAEGE, pure) =====================
// Falko, 24.12.2026, 9:29: „… in der ganz kurzen Variante, also nicht ganz aufgebaut, weil nicht nötig für den Block … Denn die Schienen stehen höher auf Steinen, die
// vielleicht 20 cm hoch sind oder 15 … weil die Schienen so ein L-Profil haben und sozusagen auf den inneren L-Teil können wir ein Brett legen“. An electric mill for logs up
// to 36 cm whose track comes in pieces of 1.5 m; one of them lies there, with a strut at either end. The same three bodies in the same frame as the large one
// (werk/mod_saege.js, which hands on to here when o.bau is 'klein'): bett(S, o) · kopf(S, o), its zero the plane of the blade, cutting towards −x · einheit(S, o), its
// zero the blade.
//   KSAEGE.M   its measures in metres. From the maker's manual (looked up 24.12.2026): largest log 0.36, widest cut 0.35, lowest blade 0.05, wheels 0.35 across, 0.21
//              of room over the blade, 2.2 kW, kerf 1.5–2.2 mm. Falko: the stones; the highest blade „ca. 38 cm“ over the rails. Assumed: 0.40 for that (with 0.38 the
//              second half of a block of 80 cm would stand too high), the rails' L of 90 × 60 × 6 mm and the gauge (taken off the manual's pictures), the board between them.
//   KSAEGE.HEUTE   its options as it stands in the workshop
import { MODFORM } from './mod_form.js';
export const KSAEGE = (() => {
  const { max, round, cos, sin, PI } = Math;
  const M = {
    l: 1.5, // a piece of the track
    spur: 0.3, // half the gauge: the outer faces of the upright legs
    steg: 0.06, // the L of the rails: its upright leg,
    fuss: 0.09, // its flat leg, inwards,
    stark: 0.006, // and how thick it is
    stein: 0.2, // what the feet stand on
    ok: 0.39, // the rails' upper edge over the ground
    hoch: 0.4, // the blade over the rails: highest
    tief: 0.05, // and lowest
    breit: 0.35, // between the guides
    ueber: 0.21, // between the blade and what is above it
    brett: 0.018, // the board one lays between the rails
    strebe: 0.03, // the strut's middle, so far from the end of the track
    pfosten: 0.335, // the posts, half their distance
    rad: 0.4125, // the wheels' axles, half their distance
    lang: 0.5, // the carriage behind the blade
  };
  // what one takes hold of at the carriage, metres in its own frame: the bar it is pushed by, the grip of its crank
  const GRIFF = { stange: [0.17, 0.8, M.ok + 0.94], kurbel: [0.32, 0.537, M.ok + 0.752] };
  // V34: where the cord of its motor lies on the ground, and which way it goes on from there
  const KORD = { p: [1.05, M.pfosten + 0.24, 0.01], d: [1, 0.13, 0] };
  const HEUTE = { bau: 'klein', l: M.l, durch: 36, antrieb: 'strom', stand: 'steine' }; // as it stands there
  const U = M.ok - M.steg, // under the rails
    AUF = U + M.stark; // on their flat legs: there lies the board
  const teile = l => max(1, round(l / M.l));
  const masse = o => ({
    yp: M.pfosten,
    yr: M.rad,
    frei: M.breit / 2 + 0.04,
    h: 1.42,
    ruhe: o.l / 2 - M.lang - 0.01,
    breite: 0.68, // half its width with the screw that tightens the blade
  });
  // ---------------------------------------------------------------- the track ----------------------------------------------------------------
  function bett(S, o) {
    const n = teile(o.l),
      h = (n * M.l) / 2,
      z = MODFORM.zufall(n * 7 + 3),
      spiegel = (P, s) => (s > 0 ? P : P.map(p => [-p[0], p[1]]).reverse());
    S.teil('Schienen');
    const L = [[M.spur, U], [M.spur, M.ok], [M.spur - M.stark, M.ok], [M.spur - M.stark, AUF], [M.spur - M.fuss, AUF], [M.spur - M.fuss, U]]; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const a = -h + i * M.l,
        b = a + M.l;
      for (const s of [-1, 1]) {
        S.profil('zink', 'x', a + 0.0008, b - 0.0008, spiegel(L, s), { k: 0 });
        // where the rollers run it is bright
        const y = s * (M.spur - M.stark / 2);
        S.kasten('chrom', a + 0.02, b - 0.02, y - 0.0024, y + 0.0024, M.ok - 0.002, M.ok + 0.0008, { k: 0 });
        // a foot near either end: a threaded rod through the flat leg, a nut above and below, a round plate
        for (const x of [a + 0.13, b - 0.13]) {
          const q = s * (M.spur - 0.05);
          S.zyl('zink', [x, q, M.stein + 0.012], 0.0078, AUF + 0.034 - M.stein, { seg: 9 });
          S.schraube([x, q, AUF], 'z', 0.0135, 0.012);
          S.schraube([x, q, U], [0, 0, -1], 0.0135, 0.012);
          S.dreh('zink', [x, q, M.stein], [[0.052, 0], [0.052, 0.003], [0.034, 0.011], [0.014, 0.022], [0, 0.022]], { seg: 18 }); // prettier-ignore
        }
      }
      if (i < n - 1)
        for (const s of [-1, 1]) {
          S.kasten('zink', b - 0.12, b + 0.12, s * (M.spur - 0.082), s * (M.spur - 0.012), U - 0.007, U, { k: 0 });
          for (const x of [-0.095, -0.035, 0.035, 0.095])
            for (const y of [0.03, 0.065]) S.schraube([b + x, s * (M.spur - y), AUF], 'z', 0.009, 0.007);
        }
    }
    // the hooks that stop the carriage
    for (const e of [-1, 1])
      for (const s of [-1, 1]) {
        const P = [[0, M.ok - 0.045], [0.04, M.ok - 0.045], [0.04, M.ok + 0.022], [0.028, M.ok + 0.022], [0.028, M.ok - 0.004], [0, M.ok - 0.004]].map(p => [e * (h - 0.012 + p[0]), p[1]]); // prettier-ignore
        S.profil('zink', 'y', s * M.spur + (s > 0 ? 0 : -0.006), s * M.spur + (s > 0 ? 0.006 : 0), e > 0 ? P : P.reverse(), { k: 0 }); // prettier-ignore
      }
    // struts from rail to rail: at both ends always; where logs lie, three to a piece
    S.teil('Querstreben');
    const X = [-h + M.strebe, h - M.strebe];
    if (n > 1) for (let i = 0; i < n; i++) for (const q of [0.4, 0.75, 1.1]) X.push(-h + i * M.l + q);
    for (const x of X) {
      const e = x < 0 ? -1 : 1,
        o1 = M.ok + 0.008;
      S.profil('zink', 'x', x - 0.0025, x + 0.0025, [[-0.27, AUF], [0.27, AUF], [0.245, o1], [-0.245, o1]], { k: 0 }); // prettier-ignore
      S.kasten('zink', x, x + e * 0.03, -0.245, 0.245, o1 - 0.004, o1, { k: 0 });
      for (const s of [-1, 1]) {
        S.kasten('zink', x, x - e * 0.05, s * 0.215, s * 0.288, AUF, AUF + 0.005, { k: 0 });
        for (const y of [0.232, 0.268]) S.schraube([x - e * 0.03, s * y, AUF + 0.005], 'z', 0.009, 0.007);
      }
    }
    // the stones: concrete blocks, set down as they came
    S.teil('Steine');
    for (let i = 0; i < n; i++)
      for (const q of [0.13, M.l - 0.13])
        for (const s of [-1, 1]) {
          const w = () => z() - 0.5;
          S.ton(0.86 + 0.24 * z(), () =>
            S.in(
              { t: [-h + i * M.l + q + 0.012 * w(), s * (M.spur - 0.02) + 0.01 * w(), 0], r: ['z', 9 * w()] },
              () => {
                S.kasten('beton', -0.12, 0.12, -0.1, 0.1, 0, M.stein, { k: 0.005 });
              }
            )
          );
        }
    S.teil('Späne');
    S.haufen([-h + 0.42, 0.3, 0], 0.2, 0.045, { sx: 1.5, sy: 0.8, seg: 18, saat: 5 });
    S.haufen([-h + 0.5, -0.34, 0], 0.15, 0.03, { sx: 1.4, sy: 0.7, seg: 16, saat: 9 });
    S.spaene([-h + 0.5, 0.05, 0], [0.62, 0.62], 46, { saat: 21, gross: 0.018 });
  }
  // ---------------------------------------------------------------- the carriage ----------------------------------------------------------------
  function kopf(S, o) {
    const z0 = M.ok + 0.046,
      oben = M.ok + 0.96,
      yp = M.pfosten;
    S.teil('Kopf');
    for (const s of [-1, 1]) {
      const y = s * yp;
      S.kasten('zink', 0.035, 0.475, y - 0.022, y + 0.022, z0, z0 + 0.05, { k: 0.003 });
      for (const x of [0.065, 0.445]) {
        // a grooved roller on the edge of the rail, its cap
        S.dreh('blank', [x, s * (M.spur - 0.003) - 0.016, M.ok + 0.029], [[0, 0], [0.038, 0], [0.03, 0.011, 1], [0.03, 0.021, 1], [0.038, 0.032], [0, 0.032]], { ax: 'y', seg: 14 }); // prettier-ignore
        S.zyl('stahl', [x, s * (M.spur - 0.02), M.ok + 0.029], 0.0095, 0.066, { ax: [0, s, 0], seg: 8 });
        S.profil('zink', 'y', y - 0.027, y - 0.022, [[x - 0.045, z0 - 0.022], [x + 0.045, z0 - 0.022], [x + 0.03, z0 + 0.05], [x - 0.03, z0 + 0.05]], { k: 0 }); // prettier-ignore
        S.schraube([x, y + s * 0.022, M.ok + 0.029], [0, s, 0], 0.013, 0.01);
      }
      for (const x of [0.105, 0.395])
        S.kasten('zink', x - 0.024, x + 0.024, y - 0.022, y + 0.022, z0 + 0.05, oben, { k: 0.003 });
      S.kasten('zink', 0.129, 0.371, y - 0.018, y + 0.018, M.ok + 0.6, M.ok + 0.645, { k: 0 });
      // the rod the unit slides on
      S.zyl('blank', [0.058, y, M.ok + 0.11], 0.0115, 0.82, { seg: 12 });
      for (const z of [0.1, 0.91]) S.kasten('zink', 0.036, 0.09, y - 0.02, y + 0.02, M.ok + z, M.ok + z + 0.022, { k: 0 }); // prettier-ignore
    }
    S.kasten('zink', 0.372, 0.418, -yp, yp, M.ok + 0.6, M.ok + 0.645, { k: 0 });
    // the hood over both sides, folded from one sheet
    S.teil('Haube');
    const H = [[-0.03, oben - 0.1], [0.1, oben + 0.012], [0.4, oben + 0.012], [0.53, oben - 0.1], [0.526, oben - 0.103], [0.398, oben + 0.007], [0.102, oben + 0.007], [-0.026, oben - 0.103]]; // prettier-ignore
    S.profil('rot', 'y', -0.42, 0.42, H.slice().reverse(), { k: 0 });
    for (const s of [-1, 1])
      S.profil('rot', 'y', s * 0.42 - (s > 0 ? 0.004 : 0), s * 0.42 + (s > 0 ? 0 : 0.004), [[-0.028, oben - 0.1], [0.528, oben - 0.1], [0.4, oben + 0.01], [0.1, oben + 0.01]], { k: 0 }); // prettier-ignore
    for (const [x, y] of [
      [0.105, yp],
      [0.105, -yp],
      [0.395, yp],
      [0.395, -yp],
    ])
      S.ring('zink', [x, y, oben + 0.034], 0.019, 0.0045, { ax: 'y', seg: 14, seg2: 5 });
    // pushed by a bar at the operator's side, the red button on it
    S.teil('Griff und Kurbel');
    const zg = oben - 0.03;
    S.rohr('rot', [[0.24, 0.36, zg], [0.24, 0.5, zg], [0.17, 0.62, zg + 0.01], [0.17, 0.9, zg + 0.01]], 0.0145, { biege: 0.06, seg: 10 }); // prettier-ignore
    S.zyl('gummi', [0.17, 0.83, zg + 0.01], 0.0185, 0.13, { ax: 'y', seg: 14, k: 0.004 });
    S.kasten('kunstgelb', 0.205, 0.275, 0.44, 0.52, zg + 0.014, zg + 0.062, { k: 0.006 });
    S.zyl('schwarz', [0.24, 0.48, zg + 0.062], 0.011, 0.01, { seg: 12 });
    S.dreh('kunstrot', [0.24, 0.48, zg + 0.072], [[0.02, 0], [0.021, 0.008], [0.015, 0.015], [0, 0.017]], { seg: 16 }); // prettier-ignore
    // the crank that lifts the unit on its ropes
    S.zyl('blank', [0.32, 0.42, zg - 0.03], 0.0105, 0.06, { ax: 'y', seg: 10 });
    S.kasten('zink', 0.311, 0.329, 0.474, 0.48, zg - 0.19, zg - 0.015, { k: 0.001 });
    S.zyl('zink', [0.32, 0.48, zg - 0.178], 0.006, 0.02, { ax: 'y', seg: 8 });
    S.zyl('gummi', [0.32, 0.492, zg - 0.178], 0.014, 0.09, { ax: 'y', seg: 12, k: 0.003 });
    // the scale beside the rod, the switch on the post, its cable
    S.kasten('weiss', 0.0805, 0.0813, yp + 0.021, yp + 0.0225, M.ok + 0.12, M.ok + 0.6, { k: 0 });
    S.bild('hoehe', [0.105, yp + 0.0224, M.ok + 0.36], 0.04, 0.44, { staub: 0 });
    S.in({ t: [0.395, yp - 0.028, M.ok + 0.77] }, () => S.schalter([0, 0.05, 0]));
    S.kabel([[0.395, yp + 0.02, M.ok + 0.72], [0.45, yp + 0.05, M.ok + 0.4], [0.56, yp + 0.08, 0.05], [0.75, yp + 0.2, 0.01], KORD.p], { r: 0.0065, biege: 0.12 }); // prettier-ignore
    // water for the blade
    S.teil('Wasser');
    S.kasten('kanister', 0.3, 0.5, -0.17, 0.08, oben + 0.016, oben + 0.25, { k: 0.024 });
    for (const y of [-0.176, 0.082]) S.kasten('rot', 0.29, 0.51, y, y + 0.006, oben + 0.012, oben + 0.075, { k: 0 });
    for (const x of [0.288, 0.506]) S.kasten('rot', x, x + 0.006, -0.176, 0.088, oben + 0.05, oben + 0.075, { k: 0 });
    S.zyl('kunstrot', [0.35, -0.11, oben + 0.25], 0.025, 0.022, { seg: 16 });
    S.rohr('schlauchhell', [[0.3, -0.1, oben + 0.05], [0.12, -0.2, oben + 0.03], [0.05, -0.3, oben - 0.12], [0.06, -0.31, oben - 0.35]], 0.005, { biege: 0.07, zu: false }); // prettier-ignore
  }
  // ---------------------------------------------------------------- the unit: two wheels under one cover, the blade ----------------------------------------------------------------
  // [y, z] over the blade: two housings cut at their corners, joined above the opening for the wood
  const UMRISS = d => [
    [0.215 + d, 0.215 + d],
    [0.265 + d, 0.0],
    [0.3 + d, -0.042 + d],
    [0.5 - d, -0.042 + d],
    [0.62 - d, 0.07],
    [0.62 - d, 0.285],
    [0.5 - d, 0.4 - d],
    [-0.5 + d, 0.4 - d],
    [-0.62 + d, 0.285],
    [-0.62 + d, 0.07],
    [-0.5 + d, -0.042 + d],
    [-0.3 - d, -0.042 + d],
    [-0.265 - d, 0.0],
    [-0.215 - d, 0.215 + d],
  ];
  function einheit(S, o) {
    const { frei, yr } = masse(o),
      yp = M.pfosten,
      rz = 0.175;
    S.teil('Sägeeinheit');
    const rund = P => MODFORM.rund(P, P.map((_, i) => ([0, 13].includes(i) ? 0.03 : [1, 2, 11, 12].includes(i) ? 0.02 : 0.03)), 4); // prettier-ignore
    S.profil('rot', 'x', -0.035, 0.034, rund(UMRISS(0)), { k: 0.003 });
    // its door towards the wood
    S.profil('rot', 'x', -0.088, -0.036, rund(UMRISS(0.007)), { k: 0.008 });
    for (const y of [-0.3, 0.3]) S.kasten('schwarz', -0.096, -0.06, y - 0.03, y + 0.03, 0.375, 0.402, { k: 0.002 });
    for (const y of [-0.55, 0.55]) S.kasten('zink', -0.093, -0.07, y - 0.012, y + 0.012, 0.03, 0.075, { k: 0.002 });
    S.bild('hand', [-0.0886, -0.5, 0.29], 0.06, 0.053, { n: 'l' });
    S.bild('schild', [-0.0886, -0.47, 0.06], 0.08, 0.053, { n: 'l' });
    // the beam behind it, sleeves on the two rods
    S.kasten('zink', 0.036, 0.082, -0.56, 0.56, 0.225, 0.275, { k: 0.003 });
    for (const s of [-1, 1]) {
      S.zyl('schwarz', [0.058, s * yp, 0.16], 0.025, 0.18, { seg: 14, k: 0.003 });
      S.zyl('schwarz', [0.036, s * yr, rz], 0.045, 0.03, { ax: 'x', seg: 16 });
      S.ring('stahl', [0.058, s * yp, 0.375], 0.015, 0.0035, { ax: 'x', seg: 12, seg2: 5 });
    }
    // the blade, teeth towards the wood
    S.teil('Sägeband');
    S.los('band', () => {
      S.kasten('klinge', -0.006, 0.009, -frei - 0.06, frei + 0.06, -0.0005, 0.0005, { k: 0 });
      const n = round((2 * frei) / 0.018);
      for (let i = 0; i < n; i++) {
        const y = -frei + ((i + 0.1) * 2 * frei) / n;
        S.profil('klinge', 'z', -0.0007, 0.0007, [[-0.006, y], [-0.0105, y + 0.003], [-0.006, y + 0.014]], { k: 0 }); // prettier-ignore
      }
    });
    S.teil('Bandführung');
    for (const s of [-1, 1]) {
      const y = s * (M.breit / 2 + 0.016);
      S.kasten('schwarz', 0.02, 0.04, y - 0.011, y + 0.011, 0.02, 0.24, { k: 0.002 });
      S.kasten('guss', -0.004, 0.04, y - 0.018, y + 0.018, 0.012, 0.044, { k: 0 });
      S.zyl('blank', [0.026, y, -0.015], 0.014, 0.028, { seg: 12 });
      S.zyl('blank', [0.0, y - 0.015, 0.0125], 0.0118, 0.03, { ax: 'y', seg: 12 });
      S.zyl('kunst', [0.04, y, 0.13], 0.013, 0.016, { ax: 'x', seg: 10, k: 0 });
    }
    // the guard over the blade at the operator's side: yellow, so that one keeps away
    S.kasten('gelb', -0.024, 0.024, 0.205, 0.33, 0.006, 0.05, { k: 0.003 });
    S.rohr('messing', [[0.03, -frei + 0.03, 0.2], [0.008, -frei + 0.03, 0.06], [0.002, -frei + 0.045, 0.012]], 0.003, { biege: 0.03 }); // prettier-ignore
    // the handle that tightens the blade
    S.zyl('blank', [0, 0.62, rz], 0.0095, 0.07, { ax: 'y', seg: 10 });
    for (let i = 0; i < 4; i++) S.ring('stahl', [0, 0.628 + i * 0.011, rz], 0.017, 0.004, { ax: 'y', seg: 9, seg2: 4 });
    S.zyl('gummi', [-0.055, 0.69, rz], 0.0145, 0.11, { ax: 'x', seg: 12, k: 0.004 });
    // the motor behind the driven wheel, its belt under a cover
    S.teil('Elektromotor');
    S.profil('schwarz', 'x', 0.036, 0.09, MODFORM.rund([[-0.56, 0.08], [-0.3, 0.08], [-0.3, 0.37], [-0.56, 0.37]], 0.08, 5), { k: 0.005 }); // prettier-ignore
    S.motor([0.095, -0.46, 0.27], [1, 0, 0], 0.088, 0.25, { st: 'anthrazit' });
    S.kabel([[0.2, -0.37, 0.33], [0.3, -0.3, 0.5], [0.36, -0.1, 0.62], [0.38, 0.2, 0.55]], { r: 0.0065 }); // prettier-ignore
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * PI) / 3 + 0.4;
      S.schraube([-0.088, yr + 0.07 * cos(a), rz + 0.07 * sin(a)], [-1, 0, 0], 0.006, 0.004);
      S.schraube([-0.088, -yr + 0.07 * cos(a), rz + 0.07 * sin(a)], [-1, 0, 0], 0.006, 0.004);
    }
  }
  return { M, AUF, GRIFF, KORD, HEUTE, bett, kopf, einheit, masse, teile };
})();
