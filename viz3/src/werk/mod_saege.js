// ===================== V25 maschinen: the band sawmill (MODSAEGE, pure) =====================
// One source for the mill of today (garden/workshop.js – werk/platz_*.js) and for one planned in the garden (gbau/gb_mehr_werkstatt.js). Three bodies, because
// they move by themselves:
//   bett(S, o)      rails, bunks, stops, clamps, what it stands on; the middle of the track is 0/0, the rails run along x, the operator stands at +y
//   kopf(S, o)      the carriage with posts, crank and push bar: runs along x, its zero is the plane of the blade (the blade cuts towards −x)
//   einheit(S, o)   what goes up and down on the posts: wheels under their cover, blade, guides, engine; its zero is the blade
//   o = { l: rails in m, durch: largest log in cm, antrieb: 'benzin' | 'strom', stand: 'kloetze' | 'fuesse' | 'fahrgestell' }
//   (V29: bau: 'klein' – the small electric mill on its stones, werk/mod_saege_klein.js draws all three bodies and has the measures)
// Heights as today: rails up to 0.44, bunks up to 0.50, gauge 0.90. S: MODFORM.sammler().
import { MODFORM } from './mod_form.js';
import { KSAEGE } from './mod_saege_klein.js';
export const MODSAEGE = (() => {
  const SPUR = 0.45, // half the gauge
    OK = 0.44, // the rails' upper edge
    BANK = 0.5,
    { max, min, sqrt, cos, sin, PI, round, ceil } = Math;
  // the rails come in pieces of 2, 1.5 and 1 m
  function stuecke(l) {
    const L = [];
    let r = round(l * 2) / 2;
    while (r > 1e-6) {
      const s = r === 2.5 ? 1.5 : r >= 2 && r !== 2.5 ? 2 : r >= 1.5 ? 1.5 : 1;
      L.push(min(s, r));
      r = round((r - s) * 2) / 2;
    }
    return L;
  }
  const reihe = (a, b, d) => {
    const n = max(1, ceil((b - a) / d - 1e-6));
    return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  };
  const klein = o => o.bau === 'klein';
  const masse = o => {
    if (klein(o)) return KSAEGE.masse(o);
    const r = (o.durch || 70) / 200;
    return {
      yp: max(0.62, r + 0.27), // the posts
      yr: r + 0.15, // the wheels' axles
      frei: r + 0.03, // half of the opening for the log
      h: 1.2 + (o.durch || 70) / 100,
      ruhe: o.l / 2 - 0.55, // where the head parks
    };
  };

  // ---------------------------------------------------------------- the bed ----------------------------------------------------------------
  function bett(S, o) {
    if (klein(o)) return KSAEGE.bett(S, o);
    const l = o.l,
      h = l / 2,
      stand = o.stand || 'kloetze',
      z = MODFORM.zufall(round(l * 10) + 3),
      stuetz = reihe(-h + 0.2, h - 0.2, 1.15),
      baenke = reihe(-h + 0.5, h - 1.25, 1.05).filter((x, i, A) => A.length > 1 || i === 0);
    S.teil('Schienen');
    let x = -h;
    const L = stuecke(l);
    L.forEach((s, i) => {
      for (const y of [-SPUR, SPUR]) {
        S.kasten('zink', x + 0.001, x + s - 0.001, y - 0.03, y + 0.03, 0.36, OK, { k: 0.004 });
        // where the rollers run it is bright
        S.kasten('chrom', x + 0.001, x + s - 0.001, y - 0.009, y + 0.009, OK - 0.004, OK + 0.0012, { k: 0 });
      }
      x += s;
      if (i < L.length - 1)
        for (const y of [-1, 1]) {
          const a = y * (SPUR + 0.03);
          S.kasten('stahl', x - 0.1, x + 0.1, a, a + y * 0.007, 0.372, 0.428, { k: 0.0015 });
          for (const q of [-0.06, 0.06]) S.schraube([x + q, a + y * 0.007, 0.4], [0, y, 0], 0.0095, 0.007);
        }
    });
    // the tape on the operator's rail
    for (let k = 0; k < round(l * 2); k++)
      S.bild('massband', [-h + 0.25 + k * 0.5, SPUR + 0.0306, 0.421], 0.5, 0.0235, { staub: 0 });
    S.teil('Querträger');
    for (const q of stuetz) S.kasten('zink', q - 0.03, q + 0.03, -SPUR - 0.07, SPUR + 0.07, 0.3, 0.36, { k: 0 });
    for (const s of [-1, 1]) {
      S.kasten('orange', s * h - s * 0.012, s * h, -SPUR - 0.08, SPUR + 0.08, 0.33, 0.52, { k: 0.002 });
      for (const y of [-SPUR, SPUR]) {
        S.dreh('gummi', [s * h - s * 0.012, y, 0.485], [[0.02, 0], [0.02, 0.021], [0.013, 0.028], [0, 0.028]], { ax: [-s, 0, 0], seg: 9 }); // prettier-ignore
        S.schraube([s * h, y, 0.485], [s, 0, 0], 0.01, 0.007);
      }
    }
    S.teil('Auflagen');
    baenke.forEach((q, i) => {
      S.kasten('stahl', q - 0.026, q + 0.026, -0.4, 0.4, BANK - 0.055, BANK, { k: 0.004 });
      S.kasten('chrom', q - 0.012, q + 0.012, -0.33, 0.33, BANK - 0.003, BANK + 0.0008, { k: 0 }); // polished by the logs
      // (its two posts are bolted to the rails' inner sides)
      for (const s of [-1, 1])
        S.kasten('stahl', q - 0.022, q + 0.022, s * 0.36, s * (SPUR - 0.028), 0.36, BANK - 0.05, { k: 0 });
      // a stop at the back: it slides in its sleeve and is held by a screw
      if (i % 2 === 0 || baenke.length < 4) {
        const y = -0.355;
        S.kasten('orange', q + 0.028, q + 0.082, y - 0.028, y + 0.028, 0.38, 0.52, { k: 0 });
        S.zyl('chrom', [q + 0.055, y, 0.4], 0.0165, 0.46, { seg: 9, offen: true });
        S.dreh('kunst', [q + 0.055, y, 0.853], [[0.021, 0], [0.021, 0.018], [0.014, 0.026], [0, 0.026]], { seg: 9 }); // prettier-ignore
        S.zyl('zink', [q + 0.082, y, 0.47], 0.006, 0.03, { ax: 'x', seg: 6, offen: true });
        S.kasten('zink', q + 0.11, q + 0.119, y - 0.03, y + 0.03, 0.465, 0.475, { k: 0 });
      }
      // a clamp in front: sleeve, arm, spindle with a cross handle
      if (i % 2 === 1 || baenke.length < 4) {
        const y = 0.35,
          k = q - 0.055;
        S.kasten('orange', k - 0.027, k + 0.027, y - 0.028, y + 0.028, 0.38, 0.52, { k: 0 });
        S.kasten('gelb', k - 0.019, k + 0.019, y - 0.019, y + 0.019, 0.42, 0.7, { k: 0 });
        S.kasten('gelb', k - 0.026, k + 0.026, y - 0.04, y + 0.04, 0.6, 0.655, { k: 0 });
        S.zyl('zink', [k, y + 0.16, 0.628], 0.0095, 0.3, { ax: [0, -1, 0], seg: 8, offen: true });
        S.dreh('schwarz', [k, y - 0.14, 0.628], [[0, 0], [0.024, 0], [0.028, 0.012], [0.0095, 0.026]], { ax: 'y', seg: 10 }); // prettier-ignore
        S.zyl('zink', [k, y + 0.15, 0.628], 0.016, 0.03, { ax: 'y', seg: 8, k: 0 });
        S.rohr('chrom', [[k - 0.07, y + 0.165, 0.628], [k + 0.07, y + 0.165, 0.628]], 0.006); // prettier-ignore
      }
    });

    if (stand === 'fuesse') {
      S.teil('Stahlfüße');
      for (const q of stuetz)
        for (const y of [-SPUR, SPUR]) {
          S.kasten('zink', q - 0.025, q + 0.025, y - 0.025, y + 0.025, 0.09, 0.3, { k: 0 });
          S.profil('zink', 'y', y - 0.004, y + 0.004, [[q + 0.025, 0.3], [q + 0.1, 0.3], [q + 0.025, 0.2]], { k: 0 }); // prettier-ignore
          // (sixteen of them on the longest bed: plate, rod and nut, no more)
          S.dreh('gummi', [q, y, 0], [[0.055, 0], [0.055, 0.012], [0.012, 0.018]], { seg: 10 }); // prettier-ignore
          S.zyl('zink', [q, y, 0.014], 0.008, 0.08, { seg: 6, offen: true });
          S.schraube([q, y, 0.082], 'z', 0.016, 0.009);
        }
    } else if (stand === 'fahrgestell') {
      S.teil('Fahrgestell');
      const q = -0.12 * l;
      S.kasten('dunkel', q - 0.035, q + 0.035, -0.56, 0.56, 0.235, 0.3, { k: 0.004 });
      for (const s of [-1, 1]) {
        S.in({ t: [q, s * 0.625, 0.2] }, () => {
          const P = [[0.105, -0.05], [0.112, -0.055], [0.165, -0.06], [0.188, -0.05], [0.2, -0.034], [0.2, 0.034], [0.188, 0.05], [0.165, 0.06], [0.112, 0.055], [0.105, 0.05]]; // prettier-ignore
          S.dreh(
            'gummi',
            [0, 0, 0],
            P.filter((_, i) => ![1, 2, 7, 8].includes(i)),
            { ax: 'y', seg: 20 }
          );
          S.dreh('zink', [0, 0, 0], [[0, s > 0 ? 0.03 : -0.05], [0.045, s > 0 ? 0.03 : -0.05], [0.07, s > 0 ? 0.016 : -0.036], [0.095, s > 0 ? 0.018 : -0.038], [0.108, 0.05 * s], [0.108, s > 0 ? -0.05 : 0.05]].map(p => [p[0], p[1]]), { ax: 'y', seg: 14 }); // prettier-ignore
          for (let i = 0; i < 4; i++) S.schraube([cos((i * PI) / 2 + 0.7) * 0.055, s * 0.024, sin((i * PI) / 2 + 0.7) * 0.055], [0, s, 0], 0.01, 0.014, 'chrom'); // prettier-ignore
          S.zyl('schwarz', [0, s * 0.03, 0], 0.026, 0.02, { ax: [0, s, 0], seg: 10, k: 0 });
        });
        S.kasten('dunkel', q - 0.25, q + 0.25, s * 0.55, s * 0.7, 0.412, 0.418, { k: 0.002 });
        S.kasten('dunkel', q - 0.02, q + 0.02, s * 0.545, s * 0.557, 0.24, 0.415, { k: 0 }); // it stands on the axle
        for (const e of [-1, 1])
          S.kasten('dunkel', q + e * 0.25, q + e * 0.254, s * 0.55, s * 0.7, 0.33, 0.418, { k: 0 });
      }
      // props at the corners, wound down
      for (const e of [-1, 1])
        for (const s of [-1, 1]) {
          const a = e * (h - 0.35),
            y = s * (SPUR + 0.065);
          S.kasten('zink', a - 0.024, a + 0.024, y - 0.024, y + 0.024, 0.16, 0.4, { k: 0 });
          S.zyl('stahl', [a, y, 0.014], 0.016, 0.16, { seg: 8, offen: true });
          S.kasten('zink', a - 0.07, a + 0.07, y - 0.06, y + 0.06, 0, 0.014, { k: 0 });
          S.rohr('zink', [[a, y, 0.4], [a, y, 0.425], [a + 0.09, y, 0.425], [a + 0.09, y, 0.47]], 0.006, { biege: 0 }); // prettier-ignore
        }
      // the shaft, taken off and strapped along the track
      S.teil('Deichsel');
      const a = -min(h - 0.3, 0.9);
      S.kasten('zink', a, a + 1.35, -SPUR - 0.125, -SPUR - 0.075, 0.2, 0.25, { k: 0.004 });
      S.dreh('schwarz', [a, -SPUR - 0.1, 0.225], [[0, -0.12], [0.03, -0.115], [0.042, -0.08], [0.036, -0.05], [0.026, -0.03], [0.026, 0.01]], { ax: 'x', seg: 14 }); // prettier-ignore
    } else {
      S.teil('Holzklötze');
      for (const q of stuetz)
        for (const y of [-SPUR, SPUR]) {
          const w = () => (z() - 0.5) * 7;
          S.ton(0.82 + z() * 0.3, () =>
            S.in({ t: [q + (z() - 0.5) * 0.02, y, 0], r: ['z', w()] }, () =>
              S.kasten('altholz', -0.09, 0.09, -0.12, 0.12, 0, 0.16, { k: 0, lang: 'y' })
            )
          );
          S.ton(0.85 + z() * 0.32, () =>
            S.in({ t: [q + (z() - 0.5) * 0.015, y, 0.16], r: ['z', w()] }, () =>
              S.kasten('altholz', -0.12, 0.12, -0.085, 0.085, 0, 0.14, { k: 0.005, lang: 'x' })
            )
          );
        }
    }
    // what falls while one saws: most of it where the blade leaves the log
    S.teil('Späne');
    const m = max(0.6, l - 1.6);
    S.haufen([-0.35, 0.18, 0], 0.32, 0.075, { sx: m / 0.8, sy: 0.95, seg: 22, saat: 5 });
    S.haufen([-0.1, -0.26, 0], 0.22, 0.04, { sx: m / 0.7, sy: 0.8, seg: 18, saat: 9 });
    S.spaene([-0.3, 0.1, 0], [l / 2 - 0.3, 0.72], min(50, round(13 * l)), { saat: 21, gross: 0.02 });
    for (const q of stuetz.filter((_, i) => i % 2))
      S.spaene([q, 0, 0.36], [0.028, 0.4], 6, { saat: round(q * 100) + 500 });
  }

  // ---------------------------------------------------------------- the head on its rollers ----------------------------------------------------------------
  function kopf(S, o) {
    if (klein(o)) return KSAEGE.kopf(S, o);
    const { yp, h } = masse(o),
      strom = o.antrieb === 'strom';
    S.teil('Kopf');
    for (const s of [-1, 1]) {
      const y = s * yp;
      S.kasten('orange', -0.32, 0.42, y - 0.045, y + 0.045, 0.465, 0.555, { k: 0.005 });
      for (const e of [-0.32, 0.42])
        S.kasten('kunst', e - 0.003, e + 0.003, y - 0.04, y + 0.04, 0.47, 0.55, { k: 0.001 });
      for (const x of [-0.24, 0.34]) {
        S.dreh('blank', [x, s * SPUR - 0.034, OK + 0.047], [[0, 0], [0.058, 0], [0.046, 0.012, 1], [0.046, 0.056, 1], [0.058, 0.068], [0, 0.068]], { ax: 'y', seg: 10 }); // prettier-ignore
        S.zyl('stahl', [x, s * (SPUR + 0.03), OK + 0.047], 0.012, yp - SPUR - 0.06, {
          ax: [0, s, 0],
          seg: 8,
          offen: true,
        });
        S.kasten('kunst', x - s * 0 - 0.075, x - 0.069, s * SPUR - 0.028, s * SPUR + 0.028, OK + 0.002, OK + 0.05, {
          k: 0,
        }); // a brush keeps the rail clean
      }
      // post, foot plate, gussets
      S.kasten('orange', 0.02, 0.1, y - 0.04, y + 0.04, 0.555, h - 0.08, { k: 0.005 });
      S.kasten('orange', -0.03, 0.15, y - 0.05, y + 0.05, 0.555, 0.565, { k: 0.002 });
      for (const [a, b] of [
        [0.1, 0.22],
        [0.02, -0.1],
      ])
        S.profil('orange', 'y', y - 0.004, y + 0.004, [[a, 0.565], [b, 0.565], [a, 0.72]], { k: 0.001 }); // prettier-ignore
      // the spindle that lifts the unit
      S.zyl('blank', [0.15, y, 0.58], 0.0125, h - 0.68, { seg: 10 });
      for (const z of [0.575, h - 0.12]) S.kasten('schwarz', 0.1, 0.18, y - 0.028, y + 0.028, z, z + 0.04, { k: 0 });
    }
    S.kasten('orange', 0.02, 0.1, -yp - 0.04, yp + 0.04, h - 0.08, h, { k: 0.005 });
    // a shaft under the cross beam turns both spindles together
    S.zyl('stahl', [0.15, -yp, h - 0.055], 0.011, 2 * yp, { ax: 'y', seg: 8 });
    for (const s of [-1, 1])
      S.kasten('schwarz', 0.105, 0.195, s * yp - 0.045, s * yp + 0.045, h - 0.095, h - 0.012, { k: 0.008 });
    S.teil('Kurbel und Griff');
    // crank and scale on the operator's side
    const zk = 1.12;
    S.kasten('schwarz', 0.09, 0.2, yp + 0.04, yp + 0.1, zk - 0.06, zk + 0.06, { k: 0.008 });
    S.zyl('stahl', [0.15, yp + 0.07, zk + 0.05], 0.009, h - zk - 0.13, { seg: 8 });
    S.zyl('blank', [0.145, yp + 0.1, zk], 0.011, 0.045, { ax: 'y', seg: 10 });
    S.handrad([0.145, yp + 0.145, zk], 'y', 0.115, { gst: 'kunst' });
    S.kasten('weiss', 0.035, 0.085, yp + 0.04, yp + 0.0425, 0.62, 1.12 + 0.1, { k: 0 });
    S.bild('hoehe', [0.06, yp + 0.0432, 0.92], 0.05, 0.5, { staub: 0 });
    // the bar one pushes it with, foam where the hands are
    const zb = 1.02,
      xb = 0.4;
    S.rohr('schwarz', [[0.1, -yp, zb - 0.06], [xb - 0.05, -yp, zb - 0.02], [xb, -yp + 0.1, zb], [xb, yp - 0.1, zb], [xb - 0.05, yp, zb - 0.02], [0.1, yp, zb - 0.06]], 0.0145, { biege: 0.09, seg: 8 }); // prettier-ignore
    for (const s of [-1, 1]) S.zyl('gummi', [xb, s * 0.3 - 0.09, zb], 0.0205, 0.18, { ax: 'y', seg: 10, k: 0.004 });
    S.kasten('schwarz', xb - 0.018, xb + 0.018, 0.07, 0.115, zb - 0.02, zb + 0.026, { k: 0.004 });
    S.rohr('chrom', [[xb, 0.092, zb + 0.026], [xb - 0.02, 0.092, zb + 0.06], [xb - 0.075, 0.092, zb + 0.074]], 0.005, { biege: 0.02 }); // prettier-ignore
    S.knauf([xb - 0.07, 0.092, zb + 0.073], [-1, 0, 0.25], 0.011, 'kunstrot');
    S.kabel([[xb, 0.1, zb - 0.02], [xb - 0.02, 0.2, zb - 0.09], [0.16, yp - 0.09, zb - 0.1], [0.06, yp - 0.06, zb + 0.12]], { r: 0.004 }); // prettier-ignore
    if (strom) {
      S.in({ t: [0.06, yp + 0.04, 1.33] }, () => {
        S.schalter([0, 0.05, 0]);
        S.notaus([0, 0.05, 0.12]);
      });
      S.kabel([[0.06, yp + 0.03, 1.25], [0.1, yp + 0.11, 1.0], [0.2, yp + 0.13, 0.4], [0.35, yp + 0.18, 0.012], [0.62, yp + 0.3, 0.01]], { r: 0.0085, biege: 0.12 }); // prettier-ignore
    } else {
      S.kasten('kunst', 0.03, 0.09, yp + 0.04, yp + 0.07, 1.3, 1.36, { k: 0.005 });
      S.zyl('kunstrot', [0.06, yp + 0.07, 1.33], 0.014, 0.014, { ax: 'y', seg: 12 });
    }
    // water for the blade: a canister on its shelf, a tap, a thin hose
    S.teil('Wasser');
    const yk = -yp - 0.15;
    S.kasten('stahl', -0.06, 0.18, yk - 0.1, -yp - 0.04, 1.14, 1.146, { k: 0.001 });
    S.profil('stahl', 'x', 0.055, 0.065, [[-yp - 0.04, 1.14], [yk - 0.06, 1.14], [-yp - 0.04, 1.02]], { k: 0 }); // prettier-ignore
    S.kasten('kanister', -0.05, 0.17, yk - 0.09, yk + 0.09, 1.147, 1.44, { k: 0.022 });
    S.zyl('kunstblau', [0.0, yk, 1.44], 0.026, 0.022, { seg: 14 });
    S.rohr('kanister', [[0.05, yk, 1.43], [0.05, yk, 1.475], [0.14, yk, 1.475], [0.14, yk, 1.43]], 0.011, { biege: 0.025 }); // prettier-ignore
    S.zyl('messing', [-0.05, yk + 0.04, 1.175], 0.009, 0.045, { ax: [-1, 0, 0], seg: 10 });
    S.kasten('kunstrot', -0.092, -0.066, yk + 0.03, yk + 0.05, 1.188, 1.194, { k: 0.001 });
    S.rohr('schlauchhell', [[-0.095, yk + 0.04, 1.175], [-0.1, yk + 0.02, 1.07], [0.06, yk + 0.03, 0.98], [0.2, -yp - 0.03, 1.12], [0.2, -yp + 0.08, 1.3]], 0.0055, { biege: 0.08, zu: false }); // prettier-ignore
    // signs on the post
    S.bild('auge', [0.06, yp + 0.0405, 1.5], 0.055, 0.055);
    if (h > 1.75) S.bild('ohr', [0.06, yp + 0.0405, 1.565], 0.055, 0.055);
  }

  // ---------------------------------------------------------------- the unit that goes up and down ----------------------------------------------------------------
  const RAD = 0.2375,
    HUELLE = 0.285;
  function umriss(o, d = 0) {
    // two round housings joined by a beam, open below where the log goes through; [y, z]
    const { yr, frei } = masse(o),
      R = HUELLE - d,
      c = frei + d,
      e = yr - c,
      dz = sqrt(max(0.0001, R * R - e * e)),
      P = [],
      a0 = Math.atan2(-dz, -e),
      zi = 0.27 + d * 0.8;
    P.push([c, zi]);
    const n = 14,
      von = a0 + 2 * PI,
      bis = PI / 2 + 2 * PI;
    for (let i = 0; i <= n; i++) {
      const a = von + ((bis - von) * i) / n;
      P.push([yr + R * cos(a), RAD + R * sin(a)]);
    }
    for (let i = 0; i <= n; i++) {
      const a = PI / 2 + ((PI - a0 - PI / 2) * i) / n;
      P.push([-yr + R * cos(a), RAD + R * sin(a)]);
    }
    P.push([-c, zi]);
    return P.map(p => [p[0], p[1]]);
  }
  function einheit(S, o) {
    if (klein(o)) return KSAEGE.einheit(S, o);
    const { yp, yr, frei } = masse(o),
      strom = o.antrieb === 'strom';
    S.teil('Sägeeinheit');
    const U = umriss(o),
      n = U.length;
    const rund = MODFORM.rund(U, U.map((_, i) => (i === 0 || i === n - 1 ? 0.035 : 0)), 5); // prettier-ignore
    S.profil('orange', 'x', -0.055, 0.075, rund, { k: 0.006 });
    // the door towards the log: a hand's breadth smaller, hinges above, two catches
    const D = umriss(o, 0.022),
      DR = MODFORM.rund(D, D.map((_, i) => (i === 0 || i === D.length - 1 ? 0.03 : 0)), 5); // prettier-ignore
    S.ton(0.92, () => S.profil('orange', 'x', -0.066, -0.055, DR, { k: 0.004 }));
    for (const s of [-1, 1]) {
      S.dreh('schwarz', [-0.066, s * yr, RAD], [[0.05, 0], [0.05, 0.006], [0.036, 0.016], [0, 0.018]], { ax: [-1, 0, 0], seg: 18 }); // prettier-ignore
      for (let i = 0; i < 3; i++) S.schraube([-0.066, s * yr + 0.085 * cos(i * 2.094 + 0.5), RAD + 0.085 * sin(i * 2.094 + 0.5)], [-1, 0, 0], 0.008, 0.006); // prettier-ignore
      S.kasten('zink', -0.075, -0.055, s * (yr * 0.45) - 0.02, s * (yr * 0.45) + 0.02, 0.488, 0.512, { k: 0.002 });
      S.kasten('stahl', -0.08, -0.06, s * (frei + 0.045) - 0.012, s * (frei + 0.045) + 0.012, 0.285, 0.33, {
        k: 0.002,
      });
    }
    S.bild('naht', [-0.0672, 0, 0.306], 0.24, 0.045, { n: 'l' });
    S.bild('hand', [-0.0672, -yr - 0.02, 0.42], 0.07, 0.062, { n: 'l' });
    S.bild('schild', [-0.0672, yr + 0.02, 0.42], 0.1, 0.066, { n: 'l' });
    // it slides on the posts, a nut on each spindle
    for (const s of [-1, 1]) {
      S.kasten('schwarz', 0.005, 0.115, s * yp - 0.056, s * yp + 0.056, 0.29, 0.51, { k: 0.006 });
      S.kasten('schwarz', 0.115, 0.185, s * yp - 0.03, s * yp + 0.03, 0.36, 0.44, { k: 0 });
      S.kasten('schwarz', 0.06, 0.1, s * yp - s * 0.056, s * (yp - 0.12), 0.38, 0.46, { k: 0 });
      for (const z of [0.32, 0.48]) S.schraube([0.06, s * (yp + 0.056), z], [0, s, 0], 0.011, 0.008);
    }
    S.kasten('kunstrot', 0.045, 0.075, yp + 0.056, yp + 0.0625, 0.396, 0.402, { k: 0 }); // the pointer on the scale
    // the blade: an edge on, teeth towards the log
    S.teil('Sägeband');
    S.los('band', () => {
      S.kasten('klinge', -0.011, 0.016, -frei - 0.02, frei + 0.02, -0.0006, 0.0006, { k: 0 });
      const m = round((2 * frei) / 0.022);
      for (let i = 0; i < m; i++) {
        const y = -frei + ((i + 0.1) * 2 * frei) / m;
        S.profil('klinge', 'z', -0.0009, 0.0009, [[-0.011, y], [-0.0185, y + 0.004], [-0.011, y + 0.017]], { k: 0 }); // prettier-ignore
      }
    });
    S.teil('Bandführung');
    for (const s of [-1, 1]) {
      const y = s * (frei - (s < 0 ? 0.03 : 0.07));
      S.kasten('schwarz', 0.028, 0.052, y - 0.012, y + 0.012, 0.03, 0.32, { k: 0.002 });
      S.kasten('guss', -0.006, 0.055, y - 0.02, y + 0.02, 0.012, 0.05, { k: 0 });
      S.zyl('blank', [0.034, y, -0.016], 0.016, 0.03, { seg: 10 });
      S.zyl('blank', [0.0, y - 0.018, 0.0145], 0.0135, 0.036, { ax: 'y', seg: 10 });
      S.zyl('zink', [0.052, y, 0.1], 0.006, 0.03, { ax: 'x', seg: 8 });
      S.zyl('kunst', [0.08, y, 0.1], 0.015, 0.018, { ax: 'x', seg: 8, k: 0 });
    }
    // what of the blade is not needed stays covered
    S.kasten('gelb', -0.026, 0.026, frei - 0.05, frei + 0.004, 0.004, 0.1, { k: 0.003 });
    S.rohr('messing', [[0.02, -frei + 0.05, 0.2], [0.0, -frei + 0.05, 0.06], [-0.005, -frei + 0.06, 0.012]], 0.0035, { biege: 0.03 }); // prettier-ignore
    S.rohr('schlauchhell', [[0.02, -frei + 0.05, 0.2], [0.1, -frei + 0.04, 0.24], [0.125, -frei - 0.06, 0.4], [0.12, -yp + 0.1, 0.56]], 0.0055, { biege: 0.08, zu: false }); // prettier-ignore
    // the screw that tightens the blade, a spring on it
    const ys = -yr - HUELLE;
    S.kasten('schwarz', -0.025, 0.045, ys - 0.012, ys + 0.03, RAD - 0.035, RAD + 0.035, { k: 0.004 });
    S.zyl('blank', [0.01, ys - 0.012, RAD], 0.0095, 0.13, { ax: [0, -1, 0], seg: 10 });
    for (let i = 0; i < 4; i++)
      S.ring('stahl', [0.01, ys - 0.022 - i * 0.012, RAD], 0.0175, 0.0042, { ax: 'y', seg: 8, seg2: 3 });
    S.zyl('zink', [0.01, ys - 0.068, RAD], 0.02, 0.012, { ax: [0, -1, 0], seg: 12 });
    S.rohr('chrom', [[-0.045, ys - 0.128, RAD], [0.065, ys - 0.128, RAD]], 0.0065); // prettier-ignore
    for (const e of [-0.052, 0.072])
      S.zyl('kunst', [e - 0.007, ys - 0.128, RAD], 0.011, 0.014, { ax: 'x', seg: 9, k: 0 });

    // ---- the engine on its plate, a belt under its guard ----
    S.teil(strom ? 'Elektromotor' : 'Benzinmotor');
    const y0 = yr + HUELLE - 0.02;
    S.kasten('dunkel', -0.19, 0.2, y0, y0 + 0.36, 0.118, 0.13, { k: 0.002 });
    for (const x of [-0.17, 0.17]) S.profil('dunkel', 'x', x - 0.005, x + 0.005, [[y0, 0.118], [y0 + 0.26, 0.118], [y0, 0.02]], { k: 0 }); // prettier-ignore
    S.profil('schwarz', 'y', y0 + 0.005, y0 + 0.062, MODFORM.rund([[-0.15, 0.13], [0.15, 0.13], [0.15, 0.4], [-0.15, 0.4]], 0.09, 5), { k: 0.006 }); // prettier-ignore
    S.bild('kamm', [0, y0 + 0.0625, 0.27], 0.16, 0.1);
    const ym = y0 + 0.07;
    if (strom) {
      S.motor([0.0, ym + 0.29, 0.255], [0, -1, 0], 0.115, 0.28, { st: 'blaugrau' });
      for (const x of [-0.08, 0.08])
        S.kasten('blaugrau', x - 0.025, x + 0.025, ym + 0.06, ym + 0.2, 0.13, 0.17, { k: 0.003 });
      S.bild('strom', [0, ym + 0.13, 0.4005], 0.05, 0.05, { n: 'o' });
      S.kabel([[0.07, ym + 0.13, 0.36], [0.16, ym + 0.13, 0.42], [0.1, yp + 0.05, 0.56]], { r: 0.0085 }); // prettier-ignore
      return;
    }
    // crankcase, a leaning cylinder with its ribs, head, plug
    S.kasten('kunstgrau', -0.1, 0.11, ym, ym + 0.2, 0.13, 0.31, { k: 0.018 });
    S.in({ t: [-0.055, ym + 0.1, 0.235], r: ['y', -62] }, () => {
      for (let i = 0; i < 8; i++)
        S.kasten('alu', -0.066, 0.066, -0.072, 0.072, 0.045 + i * 0.0135, 0.0505 + i * 0.0135, { k: 0 });
      S.kasten('alu', -0.05, 0.05, -0.055, 0.055, 0.03, 0.155, { k: 0.004 });
      S.kasten('schwarz', -0.045, 0.045, -0.05, 0.05, 0.155, 0.178, { k: 0.008 });
      S.zyl('kunst', [0.052, 0.0, 0.14], 0.011, 0.045, { ax: 'x', seg: 10 });
    });
    S.kabel([[-0.2, ym + 0.1, 0.31], [-0.17, ym + 0.05, 0.38], [-0.05, ym + 0.02, 0.36]], { r: 0.0045 }); // prettier-ignore
    // tank with its cap, tap and gauge
    S.kasten('rot', -0.105, 0.14, ym + 0.005, ym + 0.215, 0.34, 0.455, { k: 0.024 });
    S.dreh('schwarz', [0.08, ym + 0.06, 0.452], [[0.029, 0], [0.029, 0.015], [0.024, 0.02], [0, 0.02]], { seg: 14 }); // prettier-ignore
    S.ring('schwarz', [0.08, ym + 0.06, 0.4565], 0.033, 0.004, { seg: 14, seg2: 3 });
    S.kasten('kunst', -0.06, -0.02, ym + 0.17, ym + 0.2, 0.4545, 0.461, { k: 0.002 });
    // air filter, carburettor
    S.kasten('kunst', -0.12, 0.0, ym + 0.2, ym + 0.285, 0.245, 0.375, { k: 0.014 });
    S.knauf([-0.06, ym + 0.285, 0.31], 'y', 0.012);
    S.zyl('alu', [0.02, ym + 0.215, 0.27], 0.022, 0.06, { ax: 'x', seg: 12 });
    // exhaust behind its grille
    S.kasten('rost', 0.0, 0.135, ym + 0.205, ym + 0.285, 0.145, 0.24, { k: 0.012 });
    S.bild('gitter', [0.0675, ym + 0.2895, 0.1925], 0.12, 0.084);
    S.rohr('rost', [[0.135, ym + 0.25, 0.2], [0.17, ym + 0.25, 0.2], [0.18, ym + 0.27, 0.17]], 0.012, { biege: 0.02 }); // prettier-ignore
    // recoil starter with its rope
    S.dreh('rot', [0.11, ym + 0.1, 0.225], [[0.105, 0], [0.1, 0.022], [0.08, 0.034], [0.045, 0.036], [0.04, 0.03], [0, 0.03]], { ax: 'x', seg: 20 }); // prettier-ignore
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4 + 0.2;
      S.in({ t: [0.1455, ym + 0.1 + 0.062 * cos(a), 0.225 + 0.062 * sin(a)], r: ['x', (a * 180) / PI] }, () => S.kasten('kunst', -0.001, 0.0012, -0.012, 0.012, -0.004, 0.004, { k: 0 })); // prettier-ignore
    }
    S.griff('kunst', [0.12, ym + 0.02, 0.352], [0.12, ym + 0.1, 0.368], 0.011);
    S.zyl('kunstgelb', [0.03, ym + 0.2, 0.15], 0.011, 0.018, { ax: 'y', seg: 10 });
    S.bild('schild', [-0.03, ym + 0.2159, 0.4], 0.075, 0.05);
  }
  // a log on the bunks, its first slab already off: { r, x0, x1, z: the cut, poly: its cross-section [y, z] }
  function stamm(o) {
    const r = min(0.27, o.durch / 200 - 0.06),
      x0 = -o.l / 2 + 0.42,
      x1 = max(x0 + 0.95, min(o.l / 2 - 1.05, x0 + 5)),
      c = BANK + r,
      z = c + r * 0.72,
      P = [];
    const a = Math.acos(0.72),
      n = 18;
    for (let i = 0; i <= n; i++) {
      const f = PI / 2 + a + ((2 * PI - 2 * a) * i) / n,
        k = r * (1 + 0.018 * sin(f * 3 + 1) + 0.012 * sin(f * 5));
      P.push([k * cos(f), i === 0 || i === n ? z : c + k * sin(f)]);
    }
    return { r, x0, x1, z, c, poly: P };
  }
  // ---- the mill as it stands in a garden ----
  function ganz(S, o, x = {}) {
    const m = masse(o),
      z = x.z ?? 0.86;
    bett(S, o);
    S.in({ t: [x.kopf ?? m.ruhe, 0, 0] }, () => kopf(S, o));
    S.in({ t: [x.kopf ?? m.ruhe, 0, z] }, () => einheit(S, o));
  }
  return { bett, kopf, einheit, ganz, stamm, masse, stuecke, SPUR, OK, BANK };
})();
