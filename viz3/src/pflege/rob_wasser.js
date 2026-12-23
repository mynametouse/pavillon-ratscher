// ===================== v25-roboter 11: watering by itself (ROBWASSER, pure) =====================
// What stands between the pump and the plants. The valve box: a small chest of larch, in it filter, pressure reducer and a row of valves, one for every
// circle of the garden, each with its sign; a clock opens one after the other early in the morning. The mast feels rain, wind and how wet the soil is, and
// tells the clock when it may stay in bed. Micro sprinklers: small rotors on stakes that lay a fine rain over a bed.
//   ROBWASSER.ventile(K, o)   o.kreise '4' | '6'        ROBWASSER.mast(K, o)        ROBWASSER.mikro(K, o)   o.w, o.d
//   → { top, b, t, dreh }     what moves: 'deckel' (dreh.deckel { um, zu (degrees from open to closed) }), 'lampe' (dreh.lampe { n, ab }), 'schalen', 'fahne'
//                             ({ um }), 'rotor', 'spruh' (dreh.koepfe [[x, y, z] …])      ROBWASSER.regen(koepfe, r, k) → { pos, uv }  their fine rain
import { ROBFORM } from './rob_form.js';
export const ROBWASSER = (() => {
  const { sin, cos, PI, max, round, floor, ceil } = Math;
  const eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k),
    w01 = (...v) => ROBFORM.wurf(...v);
  const KREISE = ['Rasen', 'Beet', 'Hecke', 'Beeren', 'Töpfe', 'Haus'];

  // ---------------- the valve box ----------------
  function ventile(K, o) {
    const n = o.kreise === '4' ? 4 : 6,
      ab = 0.118,
      b = 0.42 + n * ab,
      hb = b / 2,
      ht = 0.22, // half its depth
      z0 = 0.07,
      vorn = 0.5,
      hint = 0.6,
      R = ROBFORM.kit(K),
      { F } = R;
    const brett = (a, e, br, di, auf, k) =>
      R.zug('holz', [a, e], eck(br, di), { biege: 0, auf, lang: 1.2, ab: 2 * w01(k, 5) });
    K.phase(1);
    K.teil('Trittplatte');
    for (const s of [-1, 1])
      F.kasten('beton', s * (hb - 0.1) - 0.1, s * (hb - 0.1) + 0.1, -ht - 0.02, ht + 0.02, -0.02, 0.045, 0.006);
    K.teil('Truhe');
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) brett([sx * (hb - 0.043), sy * (ht - 0.043), 0.046], [sx * (hb - 0.043), sy * (ht - 0.043), (sy > 0 ? vorn : hint) - 0.03], 0.044, 0.044, [0, 1, 0], 3 + sx + sy * 2); // prettier-ignore
    const hoehe = (y, z) => z; // (the boards run level, the uppermost of the sides is cut to the slope)
    const reihen = 3,
      hr = (vorn - z0) / reihen;
    for (let i = 0; i < reihen; i++) {
      const z = hoehe(0, z0 + (i + 0.5) * hr);
      brett([-hb, ht - 0.01, z], [hb, ht - 0.01, z], 0.02, hr - 0.004, [0, 0, 1], 10 + i);
      brett([-hb, -ht + 0.01, z], [hb, -ht + 0.01, z], 0.02, hr - 0.004, [0, 0, 1], 20 + i);
      for (const s of [-1, 1]) brett([s * (hb - 0.01), -ht + 0.0205, z], [s * (hb - 0.01), ht - 0.0205, z], 0.02, hr - 0.004, [0, 0, 1], 30 + i * 2 + s); // prettier-ignore
      for (const s of [-1, 1])
        for (const x of [-hb + 0.043, hb - 0.043]) for (const dz of [-0.03, 0.03]) F.dreh('stahl', [x + dz * 0.3, s * ht - (s < 0 ? 0.0025 : 0), z + dz], [[0, 0], [0.0042, 0], [0.0036, 0.0025], [0, 0.0025]], { ax: 'y', seg: 8 }); // prettier-ignore
    }
    brett(
      [-hb, -ht + 0.01, (vorn + hint) / 2],
      [hb, -ht + 0.01, (vorn + hint) / 2],
      0.02,
      hint - vorn - 0.004,
      [0, 0, 1],
      41
    );
    for (const s of [-1, 1]) R.blech('holz', [s * (hb - 0.01), 0, 0], [[-ht + 0.0205, vorn], [ht - 0.0205, vorn], [-ht + 0.0205, hint - 0.006]].map(([y, z]) => [-y, z]), [1, 0, 0], 0.02); // prettier-ignore
    // two brass hinges, a handle, a stay that holds the lid
    K.phase(3);
    K.teil('Deckel');
    const D = ROBFORM.kit(K, 'deckel'),
      um = [0, -ht - 0.004, hint + 0.004],
      neig = (Math.atan2(hint - vorn, 2 * ht) * 180) / PI,
      auf = 78; // it stands open so far beyond its closed place
    D.stelle = { x: 0, y: um[1], z: um[2], k: auf - neig };
    // (drawn as it lies: from the hinge to the front, level)
    const lt = (2 * ht) / cos((neig * PI) / 180) + 0.05,
      nb = 4,
      bb = lt / nb;
    for (let i = 0; i < nb; i++) D.zug('holz', [[-hb - 0.02, (i + 0.5) * bb, 0.011], [hb + 0.02, (i + 0.5) * bb, 0.011]], eck(bb - 0.003, 0.02), { biege: 0, lang: 1.2, ab: 2 * w01(i, 77) }); // prettier-ignore
    for (const s of [-1, 1]) D.zug('holz', [[s * (hb - 0.12), 0.03, -0.0085], [s * (hb - 0.12), lt - 0.06, -0.0085]], eck(0.05, 0.018), { biege: 0, lang: 1.2 }); // prettier-ignore
    // zinc on it, its edges turned down
    D.zug('zink', [[-hb - 0.026, lt / 2, 0.0225], [hb + 0.026, lt / 2, 0.0225]], [[-lt / 2 - 0.006, -0.02], [-lt / 2 - 0.0045, -0.02], [-lt / 2 - 0.0045, -0.0012], [lt / 2 + 0.0045, -0.0012], [lt / 2 + 0.0045, -0.024], [lt / 2 + 0.006, -0.024], [lt / 2 + 0.006, 0.0008], [-lt / 2 - 0.006, 0.0008]], { biege: 0 }); // prettier-ignore
    D.zug('dunkel', [[-0.055, lt - 0.045, 0.024], [-0.055, lt - 0.045, 0.045], [0.055, lt - 0.045, 0.045], [0.055, lt - 0.045, 0.024]], ROBFORM.rund(0.006, 8), { biege: 0.012 }); // prettier-ignore
    // inside the lid: which circle is which, for whoever comes after
    D.zug(
      'weiss',
      [
        [0, 0.12, -0.0005],
        [0, 0.12 + 0.12, -0.0005],
      ],
      eck(0.34, 0.0012, 0.0004),
      { biege: 0 }
    );
    for (let i = 0; i < n; i++) D.tafel({ c: [0.14 - (i * 0.28) / (n - 1), 0.18, -0.0015], w: 0.046, h: 0.056, n: [0, 0, -1], auf: [0, 1, 0], feld: 'kreise', teil: [i / 6, (i + 1) / 6] }); // prettier-ignore
    for (const s of [-1, 1]) {
      F.dreh(
        'messing',
        [s * (hb - 0.14) - 0.03, um[1], um[2]],
        [
          [0, 0],
          [0.0055, 0],
          [0.0055, 0.06],
          [0, 0.06],
        ],
        { ax: 'x', seg: 10 }
      );
      F.kasten(
        'messing',
        s * (hb - 0.14) - 0.03,
        s * (hb - 0.14) + 0.03,
        -ht - 0.0035,
        -ht - 0.0005,
        hint - 0.055,
        hint + 0.002,
        0.001
      );
      D.F.kasten('messing', s * (hb - 0.14) - 0.028, s * (hb - 0.14) + 0.028, 0.004, 0.05, 0.0205, 0.0225, 0.0008);
    }
    // ---- in the chest ----
    K.phase(2);
    K.teil('Kies');
    const L = [];
    for (let i = 0; i < 90; i++) L.push([(2 * w01(i, 1) - 1) * (hb - 0.06), (2 * w01(i, 2) - 1) * (ht - 0.06), 0.052, 0.012 + 0.014 * w01(i, 3), i % 3 ? 'stein' : 'beton', i]); // prettier-ignore
    R.brocken({ orte: L });
    F.kasten('erde', -hb + 0.03, hb - 0.03, -ht + 0.03, ht - 0.03, 0.03, 0.053, 0.002);
    const zv = 0.33,
      ym = -0.085, // the pipe that feeds them all
      xa = -hb + 0.3,
      xe = xa + 0.04 + (n - 1) * ab + 0.05;
    K.teil('Filter');
    // the water comes up at the left: tap, filter with its clear bowl, reducer with a gauge
    F.rohr(
      'peblau',
      [
        [-hb + 0.08, ym, -0.05],
        [-hb + 0.08, ym, zv],
        [-hb + 0.1, ym, zv],
      ],
      0.0125,
      { biege: 0.02 }
    );
    F.dreh('messing', [-hb + 0.094, ym, zv], [[0, 0], [0.0175, 0], [0.0175, 0.012], [0.014, 0.014], [0.0165, 0.02], [0.0165, 0.034], [0.014, 0.04], [0.0175, 0.042], [0.0175, 0.054], [0, 0.054]], { ax: 'x', seg: 12 }); // prettier-ignore
    F.zyl('messing', [-hb + 0.121, ym, zv + 0.012], 0.006, 0.016);
    R.zug('rot', [[-hb + 0.121, ym, zv + 0.028], [-hb + 0.121, ym + 0.03, zv + 0.031], [-hb + 0.121, ym + 0.075, zv + 0.031]], eck(0.013, 0.003, 0.001), { biege: 0.006, auf: [0, 0, 1] }); // prettier-ignore
    F.dreh('schwarz', [-hb + 0.186, ym, zv - 0.014], [[0, 0], [0.03, 0], [0.032, 0.004], [0.032, 0.022], [0.024, 0.032], [0, 0.034]], { seg: 22 }); // prettier-ignore
    F.dreh('tank', [-hb + 0.186, ym, zv - 0.125], [[0, 0], [0.014, 0], [0.022, 0.006], [0.0255, 0.018], [0.0265, 0.111], [0, 0.111]], { seg: 20 }); // prettier-ignore
    F.dreh(
      'hellblau',
      [-hb + 0.186, ym, zv - 0.128],
      [
        [0, 0],
        [0.006, 0],
        [0.006, 0.005],
        [0, 0.005],
      ],
      { seg: 10 }
    );
    F.dreh(
      'schwarz',
      [-hb + 0.148, ym, zv],
      [
        [0, 0],
        [0.0125, 0],
        [0.0125, 0.012],
        [0, 0.012],
      ],
      { ax: 'x', seg: 10 }
    );
    F.dreh(
      'messing',
      [-hb + 0.214, ym, zv],
      [
        [0, 0],
        [0.0135, 0],
        [0.0135, 0.052],
        [0, 0.052],
      ],
      { ax: 'x', seg: 10 }
    );
    F.dreh('messing', [-hb + 0.241, ym, zv + 0.008], [[0, 0], [0.0165, 0], [0.0165, 0.02], [0.0125, 0.024], [0.0125, 0.04], [0.006, 0.043], [0, 0.043]], { seg: 14 }); // prettier-ignore
    F.dreh('chrom', [-hb + 0.241, ym + 0.014, zv], [[0, 0], [0.005, 0], [0.005, 0.014], [0.021, 0.0145], [0.0215, 0.026], [0.0195, 0.0265], [0.0195, 0.024], [0, 0.024]], { ax: 'y', seg: 22 }); // prettier-ignore
    R.scheibe({ c: [-hb + 0.241, ym + 0.0384, zv], r: 0.0195, ax: 'y', f: 'weiss', seg: 20 });
    R.zug('rot', [[-hb + 0.241 + 0.004, ym + 0.0394, zv - 0.004], [-hb + 0.241 - 0.011, ym + 0.0394, zv + 0.0105]], eck(0.0016, 0.0008, 0), { biege: 0, auf: [0, 1, 0] }); // prettier-ignore
    K.teil('Verteiler');
    F.dreh(
      'schwarz',
      [xa - 0.035, ym, zv],
      [
        [0, 0],
        [0.0165, 0],
        [0.0165, xe - xa + 0.035],
        [0, xe - xa + 0.035],
      ],
      { ax: 'x', seg: 14 }
    );
    for (const x of [xa - 0.02, xe - 0.012]) F.dreh('schwarz', [x, ym, zv], [[0, 0], [0.0215, 0], [0.0215, 0.014], [0, 0.014]], { ax: 'x', seg: 12 }); // prettier-ignore
    F.dreh(
      'messing',
      [xe, ym, zv - 0.03],
      [
        [0, 0],
        [0.0065, 0],
        [0.0065, 0.02],
        [0, 0.02],
      ],
      { seg: 6 }
    ); // the drain for the winter
    for (let i = 0; i < n; i++) {
      const x = xa + 0.02 + i * ab;
      K.teil('Ventil', String(i + 1));
      // tee, union, the domed body with its four screws, the coil on it, the knob that opens it by hand
      F.dreh('schwarz', [x, ym, zv], [[0, 0], [0.0195, 0], [0.0195, 0.03], [0.0225, 0.032], [0.0225, 0.05], [0.016, 0.052], [0, 0.052]], { ax: 'y', seg: 12 }); // prettier-ignore
      F.dreh('dunkel', [x, ym + 0.05, zv], [[0, 0], [0.0175, 0], [0.0205, 0.012], [0.0205, 0.064], [0.0175, 0.078], [0, 0.078]], { ax: 'y', seg: 14 }); // prettier-ignore
      F.dreh('dunkel', [x, ym + 0.089, zv - 0.004], [[0, 0], [0.036, 0], [0.0375, 0.003], [0.0375, 0.018], [0.034, 0.025], [0.02, 0.032], [0, 0.034]], { seg: 24 }); // prettier-ignore
      for (let q = 0; q < 6; q++) {
        const a = (q * PI) / 3 + 0.3;
        F.dreh('edelstahl', [x + 0.0305 * cos(a), ym + 0.089 + 0.0305 * sin(a), zv + 0.02], [[0, 0], [0.0036, 0], [0.0036, 0.004], [0, 0.0045]], { seg: 6 }); // prettier-ignore
      }
      F.dreh(
        'schwarz',
        [x, ym + 0.083, zv + 0.028],
        [
          [0, 0],
          [0.0125, 0],
          [0.0125, 0.03],
          [0.0105, 0.034],
          [0, 0.034],
        ],
        { seg: 16 }
      );
      F.dreh(
        'gruen',
        [x, ym + 0.112, zv + 0.024],
        [
          [0, 0],
          [0.0075, 0],
          [0.0085, 0.003],
          [0.0085, 0.011],
          [0, 0.012],
        ],
        { seg: 10 }
      );
      F.dreh(
        'grau',
        [x, ym + 0.083, zv + 0.062],
        [
          [0, 0],
          [0.0052, 0],
          [0.0046, 0.002],
          [0, 0.0024],
        ],
        { seg: 10 }
      );
      F.rohr('schwarz', [[x + 0.01, ym + 0.076, zv + 0.045], [x + 0.03, ym + 0.05, zv + 0.075], [x + 0.034, ym - 0.045, zv + 0.085], [x + 0.034, -ht + 0.032, zv + 0.075]], 0.0018, { biege: 0.02, seg: 5 }); // prettier-ignore
      // out in front and down into the ground
      F.dreh('schwarz', [x, ym + 0.126, zv], [[0, 0], [0.0225, 0], [0.0225, 0.016], [0.018, 0.018], [0, 0.018]], { ax: 'y', seg: 12 }); // prettier-ignore
      F.rohr(
        'pe',
        [
          [x, ym + 0.142, zv],
          [x, ym + 0.187, zv],
          [x, ym + 0.187, -0.05],
        ],
        0.0125,
        { biege: 0.026, seg: 10 }
      );
      R.zug(
        'blau',
        [
          [x, ym + 0.1997, zv - 0.03],
          [x, ym + 0.1997, 0.03],
        ],
        eck(0.005, 0.0006, 0),
        { biege: 0, auf: [0, 1, 0] }
      );
      // its sign, tilted so that one reads it from above
      F.kasten('schwarz', x - 0.004, x + 0.004, ym + 0.122, ym + 0.13, zv + 0.012, zv + 0.041, 0.001);
      R.zug('weiss', [[x, ym + 0.119, zv + 0.054], [x, ym + 0.154, zv + 0.0765 - 0.05]].map(p => p), eck(0.066, 0.003, 0.001), { biege: 0, auf: [0, 0.62, 0.78] }); // prettier-ignore
      R.tafel({ c: [x, ym + 0.1377, zv + 0.0424], w: 0.06, h: 0.0385, n: [0, 0.619, 0.785], auf: [0, -0.785, 0.619], feld: 'kreise', teil: [i / 6, (i + 1) / 6] }); // prettier-ignore
    }
    K.teil('Gießuhr');
    const xu = hb - 0.13,
      zu = 0.4;
    brett([-hb + 0.06, -ht + 0.029, zv + 0.075], [hb - 0.06, -ht + 0.029, zv + 0.075], 0.014, 0.07, [0, 0, 1], 51); // the board that carries the wires
    F.kasten('hellgrau', xu - 0.062, xu + 0.062, -ht + 0.036, -ht + 0.088, zu - 0.075, zu + 0.085, 0.008);
    F.kasten('dunkel', xu - 0.04, xu + 0.02, -ht + 0.086, -ht + 0.091, zu - 0.03, zu + 0.064, 0.003);
    R.tafel({ c: [xu - 0.01, -ht + 0.0916, zu + 0.017], w: 0.05, h: 0.076, n: [0, 1, 0], feld: 'uhr' });
    F.dreh(
      'gruen',
      [xu + 0.041, -ht + 0.087, zu + 0.03],
      [
        [0, 0],
        [0.0125, 0],
        [0.012, 0.009],
        [0, 0.0095],
      ],
      { ax: 'y', seg: 18 }
    );
    for (const dz of [-0.005, -0.03]) F.dreh('grau', [xu + 0.041, -ht + 0.087, zu + dz], [[0, 0], [0.007, 0], [0.0065, 0.004], [0, 0.004]], { ax: 'y', seg: 12 }); // prettier-ignore
    F.rohr(
      'schwarz',
      [
        [xu, -ht + 0.06, zu - 0.074],
        [xu, -ht + 0.055, 0.2],
        [xu + 0.03, -ht + 0.05, -0.04],
      ],
      0.0036,
      { biege: 0.03, seg: 6 }
    );
    // the light of the circle that runs: it wanders from valve to valve
    ROBFORM.kit(K, 'lampe').licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [xa + 0.02, ym + 0.083, zv + 0.0625], p: [[0, 0], [0.0062, 0], [0.0056, 0.0026], [0, 0.0032]], ax: 'z', seg: 14 }); // prettier-ignore
    K.col(-hb, hb, -ht, ht, 0, vorn);
    return {
      top: hint + 0.03 + lt * sin(((auf - neig) * PI) / 180),
      b: b + 0.06,
      t: 0.5,
      dreh: { deckel: { um, achse: [1, 0, 0], zu: -auf }, lampe: { n, ab }, neig },
    };
  }

  // ---------------- the mast that feels the weather ----------------
  function mast(K) {
    const R = ROBFORM.kit(K),
      { F } = R,
      zt = 1.78;
    K.phase(1);
    K.teil('Mast');
    F.dreh(
      'beton',
      [0, 0, -0.06],
      [
        [0, 0],
        [0.13, 0],
        [0.13, 0.066],
        [0.118, 0.078],
        [0.03, 0.084],
        [0, 0.084],
      ],
      { seg: 24 }
    );
    F.rohr(
      'zink',
      [
        [0, 0, 0],
        [0, 0, zt],
      ],
      0.021,
      { biege: 0, seg: 16 }
    );
    F.dreh(
      'schwarz',
      [0, 0, zt],
      [
        [0, 0],
        [0.0225, 0],
        [0.0225, 0.008],
        [0.016, 0.013],
        [0, 0.014],
      ],
      { seg: 16 }
    );
    const schelle = (z, a) => {
      F.dreh('dunkel', [0, 0, z - 0.016], [[0.02, 0], [0.0285, 0], [0.03, 0.004], [0.03, 0.028], [0.0285, 0.032], [0.02, 0.032]], { seg: 18 }); // prettier-ignore
      for (const s of [-1, 1]) F.dreh('stahl', [0.027 * sin(a) + s * 0.012 * cos(a) - 0.003, 0.027 * cos(a), z], [[0, 0], [0.0042, 0], [0.0042, 0.006], [0, 0.006]], { ax: 'x', seg: 6 }); // prettier-ignore
    };
    K.phase(2);
    K.teil('Windmesser');
    const za = zt - 0.08,
      arm = 0.33;
    schelle(za, 0);
    F.rohr(
      'zink',
      [
        [-arm, 0, za],
        [arm, 0, za],
      ],
      0.0095,
      { biege: 0, seg: 10 }
    );
    for (const s of [-1, 1]) {
      F.dreh('schwarz', [s * arm, 0, za - 0.014], [[0, 0], [0.013, 0], [0.0145, 0.004], [0.0145, 0.045], [0.0115, 0.056], [0.0115, 0.074], [0.006, 0.077], [0, 0.077]], { seg: 16 }); // prettier-ignore
      F.zyl('stahl', [s * arm, 0, za + 0.06], 0.003, 0.022);
    }
    // three cups round their shaft
    const S = ROBFORM.kit(K, 'schalen'),
      zs = za + 0.085;
    S.F.dreh('schwarz', [-arm, 0, zs - 0.012], [[0, 0], [0.0115, 0], [0.0125, 0.004], [0.0125, 0.017], [0.007, 0.024], [0, 0.025]], { seg: 16 }); // prettier-ignore
    for (let q = 0; q < 3; q++) {
      const a = (q * 2 * PI) / 3,
        d = [cos(a), sin(a)],
        t = [-sin(a), cos(a)],
        c = [-arm + d[0] * 0.066, d[1] * 0.066, zs];
      S.F.rohr('schwarz', [[-arm + d[0] * 0.008, d[1] * 0.008, zs], [c[0] - d[0] * 0.02, c[1] - d[1] * 0.02, zs]], 0.0026, { biege: 0, seg: 6 }); // prettier-ignore
      // a half ball, open to one side, thin
      const P = [],
        r = 0.0245;
      for (let i = 0; i <= 7; i++) P.push([r * sin(((i / 7) * PI) / 2), -r * cos(((i / 7) * PI) / 2)]);
      for (let i = 7; i >= 0; i--)
        P.push([(r - 0.0016) * sin(((i / 7) * PI) / 2), -(r - 0.0016) * cos(((i / 7) * PI) / 2)]);
      S.F.dreh('schwarz', c, P, { ax: [t[0], t[1], 0], seg: 18 });
    }
    // the vane: a fin behind, a weight in front
    const V = ROBFORM.kit(K, 'fahne'),
      zf = zs;
    V.F.dreh('schwarz', [arm, 0, zf - 0.012], [[0, 0], [0.0115, 0], [0.0125, 0.004], [0.0125, 0.017], [0.007, 0.024], [0, 0.025]], { seg: 16 }); // prettier-ignore
    V.F.rohr(
      'schwarz',
      [
        [arm, -0.085, zf],
        [arm, 0.115, zf],
      ],
      0.0032,
      { biege: 0, seg: 6 }
    );
    V.F.dreh(
      'messing',
      [arm, 0.1, zf],
      [
        [0, 0],
        [0.0075, 0.002],
        [0.0075, 0.018],
        [0, 0.034],
      ],
      { ax: 'y', seg: 12 }
    );
    V.zug('rot', [[arm - 0.0008, -0.118, zf + 0.002], [arm + 0.0008, -0.118, zf + 0.002]], [[0.05, -0.03], [0.05, 0.036], [-0.03, 0.01], [-0.03, -0.01]], { biege: 0, auf: [0, 0, 1] }); // prettier-ignore
    K.teil('Regenmesser');
    const zr = 1.2,
      yr = -0.17;
    schelle(zr + 0.02, PI);
    F.rohr(
      'zink',
      [
        [0, -0.02, zr + 0.02],
        [0, yr + 0.07, zr + 0.02],
      ],
      0.009,
      { biege: 0, seg: 10 }
    );
    F.dreh('weiss', [0, yr, zr - 0.06], [[0, 0.004], [0.07, 0.004], [0.074, 0], [0.078, 0.004], [0.078, 0.165], [0.0805, 0.168], [0.0805, 0.176], [0.077, 0.177], [0.0745, 0.17], [0.045, 0.135], [0.012, 0.115], [0, 0.114]], { seg: 32 }); // prettier-ignore
    F.dreh(
      'schwarz',
      [0, yr, zr - 0.06 + 0.1165],
      [
        [0, 0],
        [0.011, 0],
        [0.01, 0.012],
        [0, 0.014],
      ],
      { seg: 12 }
    );
    R.tafel({ c: [0, yr - 0.0786, zr + 0.02], w: 0.04, h: 0.015, n: [0, -1, 0], feld: 'typ' });
    K.teil('Strahlenschutz');
    const zw = 1.38,
      yw = 0.135;
    schelle(zw + 0.052, 0);
    F.rohr(
      'zink',
      [
        [0, 0.02, zw + 0.052],
        [0, yw, zw + 0.052],
        [0, yw, zw + 0.035],
      ],
      0.008,
      { biege: 0.02, seg: 8 }
    );
    for (let i = 0; i < 7; i++) F.dreh('weiss', [0, yw, zw + 0.028 - i * 0.0185], i ? [[0.03, 0.005], [0.042, 0.004], [0.0565, -0.005], [0.058, -0.004], [0.0435, 0.0065], [0.03, 0.0075]] : [[0, 0.007], [0.03, 0.006], [0.0565, -0.005], [0.058, -0.004], [0.034, 0.0105], [0, 0.0115]], { seg: 28 }); // prettier-ignore
    for (let q = 0; q < 3; q++) F.rohr('stahl', [[0.036 * cos(q * 2.1), yw + 0.036 * sin(q * 2.1), zw - 0.09], [0.036 * cos(q * 2.1), yw + 0.036 * sin(q * 2.1), zw + 0.03]], 0.0016, { biege: 0, seg: 5 }); // prettier-ignore
    K.phase(3);
    K.teil('Funkkasten');
    const zk = 0.98;
    schelle(zk + 0.05, 0);
    schelle(zk - 0.05, 0);
    F.kasten('hellgrau', -0.075, 0.075, 0.03, 0.085, zk - 0.1, zk + 0.1, 0.008);
    F.kasten('weiss', -0.077, 0.077, 0.084, 0.104, zk - 0.102, zk + 0.102, 0.007);
    R.tafel({ c: [0, 0.1052, zk + 0.035], w: 0.11, h: 0.06, n: [0, 1, 0], feld: 'stand' });
    R.licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [0.045, 0.1035, zk - 0.05], p: [[0, 0], [0.004, 0], [0.0036, 0.0022], [0, 0.0028]], ax: 'y', seg: 10 }); // prettier-ignore
    F.dreh('schwarz', [-0.055, 0.057, zk + 0.098], [[0, 0], [0.006, 0], [0.006, 0.014], [0.0038, 0.018], [0.0028, 0.11], [0, 0.112]], { seg: 10 }); // prettier-ignore
    // a small module to the south keeps its battery full
    K.teil('Solarmodul');
    const zp = 1.56,
      kipp = (52 * PI) / 180,
      np = [0, sin(kipp), cos(kipp)],
      ap = [0, -cos(kipp), sin(kipp)];
    schelle(zp, 0);
    F.rohr(
      'zink',
      [
        [0, 0.02, zp],
        [0, 0.075, zp],
      ],
      0.007,
      { biege: 0, seg: 8 }
    );
    R.zug(
      'alu',
      [
        [-0.125, 0.09, zp],
        [0.125, 0.09, zp],
      ],
      eck(0.182, 0.014, 0.002),
      { biege: 0, auf: np }
    );
    R.tafel({ c: [0, 0.09 + np[1] * 0.0076, zp + np[2] * 0.0076], w: 0.234, h: 0.166, n: np, auf: ap, feld: 'zelle' });
    // the feelers in the soil: green heads, their cables lie on the ground
    K.teil('Bodenfühler');
    F.rohr('schwarz', [[0.02, 0.06, zk - 0.1], [0.024, 0.026, zk - 0.16], [0.024, 0.012, 0.2], [0.03, 0.02, 0.05]], 0.003, { biege: 0.03, seg: 5 }); // prettier-ignore
    for (const [x, y, w] of [
      [0.36, 0.3, 0.4],
      [-0.31, 0.38, -0.5],
    ]) {
      F.rohr('schwarz', [[0.03, 0.02, 0.05], [0.05 * Math.sign(x), 0.14, 0.024], [x * 0.6, y * 0.5, 0.012], [x * 0.95, y * 0.72, 0.014], [x, y - 0.02, 0.06], [x, y, 0.075]], 0.0026, { biege: 0.06, seg: 5 }); // prettier-ignore
      const Q = ROBFORM.kit(K);
      Q.stelle = { x, y, z: 0, w: (w * 180) / PI, k: 6 };
      Q.F.kasten('lack', -0.02, 0.02, -0.009, 0.009, 0.036, 0.078, 0.005);
      Q.F.kasten('dunkel', -0.0165, 0.0165, -0.0065, 0.0065, 0.022, 0.037, 0.003);
      for (const s of [-1, 1])
        Q.F.kasten('leuchtgruen', s * 0.0095 - 0.0045, s * 0.0095 + 0.0045, -0.001, 0.001, -0.05, 0.024, 0.0004);
    }
    K.col(-0.06, 0.06, -0.06, 0.06, 0, zt);
    return {
      top: zt + 0.05,
      b: 0.8,
      t: 0.8,
      dreh: { schalen: { um: [-arm, 0, zs], achse: [0, 0, 1] }, fahne: { um: [arm, 0, zf], achse: [0, 0, 1] } },
    };
  }

  // ---------------- micro sprinklers over a bed ----------------
  const MIKRO = { r: 0.95, h: 0.58 }; // how far they throw, how high they stand: over the salad, or its leaves keep the rain to themselves
  function koepfe(o) {
    const nx = max(1, round((o.w - 0.5) / 1.15) + 1),
      ny = max(1, round((o.d - 0.7) / 1.1) + 1),
      L = [];
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        L.push([
          nx > 1 ? -o.w / 2 + 0.25 + (i * (o.w - 0.5)) / (nx - 1) : 0,
          ny > 1 ? -o.d / 2 + 0.35 + (j * (o.d - 0.7)) / (ny - 1) : 0,
          MIKRO.h,
          j,
        ]);
    return L;
  }
  function mikro(K, o) {
    const R = ROBFORM.kit(K),
      { F } = R,
      L = koepfe(o),
      reihen = [...new Set(L.map(q => q[1]))],
      xl = o.w / 2 - 0.08;
    K.phase(1);
    K.teil('Zuleitung');
    F.rohr('pe', [[xl, reihen[0] - 0.02, 0.012], [xl, reihen[reihen.length - 1] + 0.16, 0.012]], 0.0105, { biege: 0, seg: 8 }); // prettier-ignore
    F.dreh('schwarz', [xl, reihen[reihen.length - 1] + 0.16, 0.012], [[0, 0], [0.0165, 0], [0.0165, 0.02], [0.0135, 0.024], [0.0135, 0.045], [0, 0.045]], { ax: 'y', seg: 12 }); // prettier-ignore
    F.dreh('gruen', [xl, reihen[reihen.length - 1] + 0.205, 0.012], [[0, 0], [0.0155, 0], [0.0155, 0.02], [0.011, 0.024], [0.011, 0.036], [0, 0.036]], { ax: 'y', seg: 14 }); // prettier-ignore
    reihen.forEach((y, j) => {
      const P = [],
        x0 = -o.w / 2 + 0.2,
        m = ceil((xl - x0) / 0.7);
      for (let i = 0; i <= m; i++)
        P.push([xl - ((xl - x0) * i) / m, y + (i && i < m ? 0.018 * sin(i * 2.1 + j) : 0), 0.009]);
      F.rohr('pe', P, 0.008, { biege: 0.2, seg: 8 });
      F.kasten('schwarz', x0 - 0.004, x0 + 0.014, y - 0.011, y + 0.011, 0.0, 0.02, 0.003);
      // pegs hold it down
      for (let x = x0 + 0.5; x < xl - 0.2; x += 1.1) F.rohr('schwarz', [[x, y - 0.012, -0.03], [x, y - 0.012, 0.016], [x, y + 0.012, 0.016], [x, y + 0.012, -0.03]], 0.002, { biege: 0.006, seg: 5 }); // prettier-ignore
    });
    K.phase(2);
    L.forEach(([x, y, h], i) => {
      K.teil('Sprüher', String(i + 1));
      const yk = y + 0.045;
      // the stake, a thin hose up to the head
      R.zug('schwarz', [[x, yk, -0.09], [x, yk, 0.02], [x, yk, h - 0.03]], [[-0.0055, -0.0012], [-0.0012, -0.0012], [-0.0012, -0.0055], [0.0012, -0.0055], [0.0012, -0.0012], [0.0055, -0.0012], [0.0055, 0.0012], [0.0012, 0.0012], [0.0012, 0.0055], [-0.0012, 0.0055], [-0.0012, 0.0012], [-0.0055, 0.0012]], { biege: 0, auf: [0, 1, 0] }); // prettier-ignore
      F.rohr('schwarz', [[x + 0.004, y, 0.016], [x + 0.018, y + 0.012, 0.05], [x + 0.012, yk - 0.008, 0.13], [x, yk - 0.0065, h - 0.05], [x, yk, h - 0.02]], 0.0026, { biege: 0.03, seg: 6 }); // prettier-ignore
      F.dreh('schwarz', [x, yk, h - 0.032], [[0, 0], [0.0062, 0], [0.0068, 0.003], [0.0068, 0.014], [0.0045, 0.018], [0.0045, 0.022], [0, 0.022]], { seg: 12 }); // prettier-ignore
      // a small bridge holds the rotor
      R.zug('schwarz', [[x - 0.0095, yk, h - 0.012], [x - 0.0095, yk, h + 0.018], [x + 0.0095, yk, h + 0.018], [x + 0.0095, yk, h - 0.012]], eck(0.0038, 0.0024, 0.0005), { biege: 0.004, auf: [0, 1, 0] }); // prettier-ignore
      ROBFORM.kit(K, 'rotor').F.dreh(['blau', 'gruen', 'rot'][i % 3], [x, yk, h - 0.006], [[0, 0], [0.0022, 0], [0.0025, 0.004], [0.0076, 0.0085], [0.0078, 0.0115], [0.002, 0.0135], [0.0016, 0.0215], [0, 0.0215]], { seg: 10 }); // prettier-ignore
    });
    K.col(xl - 0.012, xl + 0.012, reihen[0], reihen[reihen.length - 1] + 0.16, 0, 0.024);
    return {
      top: MIKRO.h + 0.03,
      b: o.w,
      t: o.d,
      dreh: { koepfe: L.map(([x, y, h]) => [x, y + 0.045, h]), r: MIKRO.r },
    };
  }
  // The fine rain below the heads [[x, y, z] …], picture k of three that change: soft veils of mist along the arc and in them the drops. pos in the frame of
  // the picture (y up), uv into a soft round spot (rob_leben_wasser.js fleck): solid in its middle, clear at the rim. Seen from both sides.
  function regen(K, r, k) {
    const pos = [],
      uv = [],
      wurf = (i, j) => {
        const v = sin(i * 127.1 + j * 311.7) * 43758.5453;
        return v - floor(v);
      },
      bogen = (z, f) => max(0.004, z + 0.012 + 0.64 * f * (1 - f) - (z + 0.01) * f * f),
      // how dense → where in the spot
      dicht = a => 0.5 + (3 + 28 * (a < 0.36 ? 1 - (0.25 * a) / 0.36 : 0.75 - 0.6 * (a - 0.36))) / 64,
      drei = (A, B, C, a, b, c) => {
        // prettier-ignore
        for (const [p, u] of [[A, a], [B, b], [C, c], [A, a], [C, c], [B, b]]) {
          pos.push(p[0], p[2], -p[1]);
          uv.push(u, 0.5);
        }
      },
      N = 11, // veils round a head
      F = [[0.02, 0.4], [0.2, 0.34], [0.46, 0.25], [0.76, 0.13], [1, 0]], // prettier-ignore
      klar = dicht(0);
    K.forEach(([x, y, z], q) => {
      for (let j = 0; j < N; j++) {
        const n = j + q * N,
          a = (2 * PI * (j + 0.8 * wurf(n, 31) + 0.12 * wurf(n, 51 + k))) / N, // (the veils stay, they only waver)
          w = r * (0.7 + 0.26 * wurf(n, 37) + 0.04 * wurf(n, 57 + k)),
          m = (0.45 + 0.55 * wurf(n, 41)) * (0.78 + 0.22 * wurf(n, 61 + k)),
          // upright and level: from its line it grows clear to both sides
          L = F.map(([f, d]) => {
            const c = [x + cos(a) * w * f, y + sin(a) * w * f, bogen(z, f)],
              h = 0.012 + 0.12 * f,
              b = 0.012 + 0.34 * w * f;
            return {
              c,
              d: dicht(d * m),
              r: [[0, 0, h], [0, 0, -h], [-sin(a) * b, cos(a) * b, 0], [sin(a) * b, -cos(a) * b, 0]].map(e => [c[0] + e[0], c[1] + e[1], max(0.004, c[2] + e[2])]), // prettier-ignore
            };
          });
        for (let i = 0; i + 1 < L.length; i++)
          for (let e = 0; e < 4; e++) {
            drei(L[i].c, L[i + 1].c, L[i + 1].r[e], L[i].d, L[i + 1].d, klar);
            drei(L[i].c, L[i + 1].r[e], L[i].r[e], L[i].d, klar, klar);
          }
      }
      for (let i = 0; i < 110; i++) {
        const n = i + q * 110,
          a = 2 * PI * wurf(n, 3 + k),
          w = r * (0.35 + 0.65 * Math.sqrt(wurf(n, 11 + k))),
          f = 0.04 + 0.94 * wurf(n, 23 + k),
          l = 0.013 + 0.017 * f, // half as long as the drop is drawn: it falls while one looks
          b = 0.0011 + 0.0011 * f,
          P = g => [x + cos(a) * w * g, y + sin(a) * w * g, bogen(z, g)],
          A = P(max(0, f - l / w)),
          B = P(f + l / w),
          d = B.map((t, i) => t - A[i]),
          m = Math.hypot(...d) || 1,
          s = [-sin(a) * b, cos(a) * b, 0], // across, level …
          h = [(-cos(a) * d[2] * b) / m, (-sin(a) * d[2] * b) / m, (Math.hypot(d[0], d[1]) * b) / m]; // … and upright
        for (const e of [s, h]) drei(A, B.map((t, i) => t + e[i]), B.map((t, i) => t - e[i]), 0.5, 0.5, 0.5); // prettier-ignore
      }
    });
    return { pos, uv };
  }
  return { ventile, mast, mikro, regen, koepfe, KREISE, MIKRO, floor };
})();
if (typeof window !== 'undefined') window.ROBWASSER = ROBWASSER;
