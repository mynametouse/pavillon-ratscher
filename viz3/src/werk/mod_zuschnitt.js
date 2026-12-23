// ===================== V25 maschinen: what cuts wood to size (MODZUSCHNITT, pure) =====================
// The mitre saw on its roller table, the table saw (cast table or folding stand as today). Frame: gbau/gb_mehr_werkstatt.js – x along the width, the person
// stands at +y. S collects the shapes (werk/mod_form.js); q: the choices of the type, m: its measures.
import { MODFORM } from './mod_form.js';
export const MODZUSCHNITT = (() => {
  const { cos, sin, PI, round, floor, max, min } = Math,
    rund = MODFORM.rund;

  // a piece of roller table from x0 to x1, its top at z; the rollers lie across
  function rollen(S, x0, x1, z, x = {}) {
    const n = max(2, round((x1 - x0) / 0.2)),
      y0 = -0.17,
      y1 = 0.17;
    S.teil('Rollentisch');
    for (const y of [y0, y1]) {
      S.profil('zink', 'x', x0, x1, [[y - 0.004, z - 0.085], [y + 0.004, z - 0.085], [y + 0.004, z - 0.006], [y - 0.004, z - 0.006]], { k: 0 }); // prettier-ignore
      S.kasten('zink', x0, x1, y - (y < 0 ? 0 : 0.026), y + (y < 0 ? 0.026 : 0), z - 0.089, z - 0.085, { k: 0 });
    }
    for (let i = 0; i < n; i++) {
      const a = x0 + 0.1 + (i * (x1 - x0 - 0.2)) / max(1, n - 1);
      S.zyl('zink', [a, y0 + 0.006, z - 0.025], 0.025, y1 - y0 - 0.012, { ax: 'y', seg: 14, k: 0.003 });
      for (const s of [-1, 1]) S.schraube([a, s * 0.174, z - 0.025], [0, s, 0], 0.0085, 0.006);
    }
    // legs: two pairs, a strut below, feet one can turn
    const B = x1 - x0 > 1.5 ? [x0 + 0.14, x1 - 0.14] : [x.fuss === 'l' ? x0 + 0.14 : x1 - 0.14];
    for (const a of B) {
      for (const y of [y0 + 0.012, y1 - 0.012]) {
        S.kasten('blaugrau', a - 0.02, a + 0.02, y - 0.02, y + 0.02, 0.06, z - 0.0895, { k: 0.003 });
        S.fuss(a, y, 0.065, 0.03);
      }
      S.kasten('blaugrau', a - 0.015, a + 0.015, y0 + 0.03, y1 - 0.03, 0.2, 0.23, { k: 0 });
    }
  }

  // ---------------------------------------------------------------- the mitre saw ----------------------------------------------------------------
  // the saw alone, its table's middle at 0/0/0, the fence at y = −0.02, the handle to the front
  function kapp(S) {
    S.teil('Kappsäge');
    // base and turntable
    S.profil('kunstgrau', 'z', 0.0, 0.07, rund([[-0.4, -0.11], [0.4, -0.11], [0.4, 0.07], [0.17, 0.2], [-0.17, 0.2], [-0.4, 0.07]], 0.03, 3), { k: 0.006 }); // prettier-ignore
    S.zyl('alu', [0, 0.005, 0.066], 0.155, 0.012, { seg: 30 });
    for (const s of [-1, 1]) S.kasten('alu', s * 0.165, s * 0.395, -0.1, 0.06, 0.068, 0.0785, { k: 0.002 });
    S.kasten('kunstrot', -0.008, 0.008, -0.12, 0.27, 0.0781, 0.0792, { k: 0 }); // the slot's insert
    S.kasten('kunst', -0.0025, 0.0025, -0.12, 0.27, 0.0792, 0.0796, { k: 0 });
    // the arm of the turntable with its scale and the grip that holds the angle
    S.profil('alu', 'z', 0.03, 0.0775, [[-0.05, 0.1], [0.05, 0.1], [0.032, 0.31], [-0.032, 0.31]], { k: 0.004 }); // prettier-ignore
    S.bild('gehrung', [0, 0.158, 0.0792], 0.27, 0.0675, { n: 'o' });
    S.griff('kunst', [0, 0.305, 0.052], [0, 0.4, 0.045], 0.02);
    S.kasten('kunstrot', -0.012, 0.012, 0.29, 0.318, 0.076, 0.085, { k: 0.002 });
    // the fence: two cast halves, polished where the wood slides
    for (const s of [-1, 1]) {
      S.profil('alu', 'y', -0.06, -0.022, [[s * 0.022, 0.078], [s * 0.4, 0.078], [s * 0.4, 0.13], [s * 0.3, 0.175], [s * 0.04, 0.175]], { k: 0.003 }); // prettier-ignore
      S.kasten('blank', s * 0.024, s * 0.398, -0.0225, -0.0208, 0.08, 0.126, { k: 0 });
    }
    // two rods the head slides on, the hinge behind
    S.kasten('kunstgrau', -0.07, 0.07, -0.36, -0.15, 0.02, 0.09, { k: 0.01 });
    S.kasten('alu', -0.055, 0.055, -0.36, -0.24, 0.09, 0.3, { k: 0.014 });
    for (const s of [-1, 1]) S.zyl('chrom', [s * 0.032, -0.42, 0.265], 0.0125, 0.36, { ax: 'y', seg: 12 });
    S.kasten('kunstgrau', -0.052, 0.052, -0.1, -0.045, 0.235, 0.33, { k: 0.01 });
    S.zyl('kunst', [0.055, -0.3, 0.2], 0.022, 0.03, { ax: 'x', seg: 12, k: 0.005 });
    // the head, folded up: blade in its guard, motor at the side, handle in front
    S.in({ t: [0, -0.07, 0.3], r: ['x', 24] }, () => {
      const c = [0, 0.2, 0.03],
        R = 0.1525;
      S.profil('kunstgrau', 'x', -0.028, 0.03, rund([[c[1] - 0.17, 0.02], [c[1] + 0.17, 0.02], [c[1] + 0.165, 0.11], [c[1] + 0.06, 0.205], [c[1] - 0.08, 0.205], [c[1] - 0.2, 0.09], [c[1] - 0.24, 0.0]], 0.05, 4), { k: 0.008 }); // prettier-ignore
      S.los('blatt', () => S.saegeblatt(c, 'x', R, 40, { d: 0.0028 }));
      // the lower guard, clear, swung down over the blade
      S.dreh('klar', [-0.024, c[1], c[2]], [[0.05, 0], [0.163, 0], [0.163, 0.046], [0.05, 0.046]], { ax: 'x', von: 5, bis: 185, seg: 30, von2: [[0, -1, 0], [0, 0, -1]] }); // prettier-ignore
      S.motor([0.035, c[1], c[2] + 0.055], 'x', 0.058, 0.2, { st: 'kunst', rippen: 12, kasten: false, welle: 0.001 });
      S.zyl('kunst', [0.03, c[1], c[2] + 0.055], 0.066, 0.06, { ax: 'x', seg: 20, k: 0.008 });
      S.rohr('kunst', [[0.0, c[1] + 0.06, 0.2], [0.0, c[1] + 0.13, 0.255], [0.0, c[1] + 0.24, 0.235], [0.0, c[1] + 0.27, 0.15], [0.0, c[1] + 0.17, 0.12]], 0.0165, { biege: 0.05 }); // prettier-ignore
      S.kasten('kunstrot', -0.01, 0.01, c[1] + 0.19, c[1] + 0.235, 0.21, 0.225, { k: 0.002 });
      S.bild('hand', [-0.0292, c[1] - 0.05, 0.14], 0.06, 0.053, { n: 'l' });
      // dust goes into a bag behind
      S.rohr(
        'kunst',
        [
          [0, c[1] - 0.18, 0.08],
          [0, c[1] - 0.26, 0.13],
        ],
        0.022,
        { seg: 12 }
      );
      S.dreh('tuchgrau', [0, c[1] - 0.25, 0.125], [[0.026, 0], [0.05, 0.03], [0.062, 0.1], [0.058, 0.18], [0.03, 0.225], [0, 0.23]], { ax: [0, -0.96, 0.02], seg: 14 }); // prettier-ignore
    });
    S.bild('schild', [-0.3, 0.0905, 0.04], 0.075, 0.05);
    // a clamp that holds the wood down
    S.zyl('zink', [0.22, -0.045, 0.08], 0.008, 0.2, { seg: 8 });
    S.kasten('schwarz', 0.208, 0.232, -0.055, 0.05, 0.232, 0.252, { k: 0.003 });
    S.zyl('zink', [0.22, 0.035, 0.135], 0.006, 0.14, { seg: 8 });
    S.zyl('kunst', [0.22, 0.035, 0.125], 0.019, 0.012, { seg: 12 });
    S.knauf([0.22, 0.035, 0.272], 'z', 0.017);
  }
  function kappsaege(S, q, m) {
    const x0 = -m.w / 2,
      b = 0.86,
      z = 0.86,
      s = x0 + q.links + b / 2; // the blade
    if (q.links) rollen(S, x0, x0 + q.links, z, { fuss: 'l' });
    if (q.rechts) rollen(S, m.w / 2 - q.rechts, m.w / 2, z);
    // the saw's own stand, a drawer in it
    S.teil('Untergestell');
    const zt = z - 0.08;
    for (const a of [s - 0.38, s + 0.38])
      for (const y of [-0.3, 0.24]) {
        S.kasten('blaugrau', a - 0.019, a + 0.019, y - 0.019, y + 0.019, 0.06, zt - 0.031, { k: 0.003 });
        S.fuss(a, y, 0.065, 0.03);
      }
    for (const y of [-0.3, 0.24])
      S.kasten('blaugrau', s - 0.4, s + 0.4, y - 0.02, y + 0.02, zt - 0.07, zt - 0.03, { k: 0.003 });
    for (const a of [s - 0.38, s + 0.38])
      S.kasten('blaugrau', a - 0.0195, a + 0.0195, -0.281, 0.221, zt - 0.069, zt - 0.031, { k: 0 });
    S.kasten('multiplex', s - 0.42, s + 0.42, -0.33, 0.27, zt - 0.03, zt, { k: 0.002, lang: 'x' });
    S.kasten('multiplex', s - 0.36, s + 0.36, -0.28, 0.22, 0.28, 0.298, { k: 0, lang: 'x' });
    for (const y of [-0.3, 0.24]) S.kasten('blaugrau', s - 0.38, s + 0.38, y - 0.012, y + 0.012, 0.25, 0.28, { k: 0 });
    S.in({ t: [s, -0.02, zt] }, () => kapp(S));
    // the fence along the rollers with its rule and the stop that makes every piece the same
    S.teil('Anschlag');
    for (const [a, e, spiegel] of [
      [x0 + 0.02, x0 + q.links - 0.02, -1],
      [m.w / 2 - q.rechts + 0.02, m.w / 2 - 0.02, 1],
    ]) {
      if (e - a < 0.3) continue;
      S.kasten('alu', a, e, -0.075, -0.043, z, z + 0.075, { k: 0.002, lang: 'x' });
      const n = max(1, round((e - a) / 0.5));
      for (let i = 0; i < n; i++)
        S.bild('massband', [a + ((i + 0.5) * (e - a)) / n, -0.0425, z + 0.058], (e - a) / n, 0.02, { staub: 0 });
      // the stop: a clamp on the rail, its plate folded down
      const k = spiegel < 0 ? a + (e - a) * 0.36 : a + (e - a) * 0.55;
      S.kasten('rot', k - 0.032, k + 0.032, -0.086, -0.03, z + 0.05, z + 0.092, { k: 0.004 });
      S.kasten('blank', k - 0.005, k + 0.005, -0.05, 0.045, z + 0.006, z + 0.075, { k: 0.002 });
      S.zyl('zink', [k, -0.06, z + 0.09], 0.006, 0.02, { seg: 8 });
      S.knauf([k, -0.06, z + 0.108], 'z', 0.015);
    }
    // a board lies ready, one end at the stop
    S.teil('Brett');
    const l0 = s - 0.12 - min(1.35, q.links * 0.72);
    S.kasten('eiche', l0, s + 0.02, -0.036, 0.095, z + 0.0005, z + 0.0285, { k: 0.0015, lang: 'x' });
    S.flaeche('brettstirn', 'x', l0 - 0.001, [[-0.036, z + 0.0005], [0.095, z + 0.0005], [0.095, z + 0.0285], [-0.036, z + 0.0285]], [-0.036, 0.095, z, z + 0.0285], -1); // prettier-ignore
    // offcuts in a box, sawdust under the saw
    S.teil('Kiste');
    const kx = s + 0.02;
    for (const [a, b_, c, d] of [
      [-0.22, 0.22, -0.16, -0.148],
      [-0.22, 0.22, 0.148, 0.16],
      [-0.22, -0.208, -0.148, 0.148],
      [0.208, 0.22, -0.148, 0.148],
    ])
      S.kasten('fichte', kx + a, kx + b_, -0.03 + c, -0.03 + d, 0.298, 0.46, { k: 0 });
    const zz = MODFORM.zufall(q.links * 10 + q.rechts + 3);
    for (let i = 0; i < 9; i++)
      S.in({ t: [kx - 0.13 + zz() * 0.26, -0.1 + zz() * 0.15, 0.298 + 0.009 * i], r: [['z', zz() * 180], ['y', (zz() - 0.5) * 12]] }, () => S.kasten(i % 3 ? 'eiche' : 'fichte', -0.05 - zz() * 0.05, 0.05, -0.022, 0.022, 0, 0.026, { k: 0 })); // prettier-ignore
    S.teil('Späne');
    S.haufen([s - 0.02, -0.33, 0], 0.26, 0.05, { sx: 1.2, sy: 0.7, seg: 18, saat: 12 });
    S.spaene([s, -0.1, 0], [0.75, 0.45], 90, { saat: 31 });
    S.spaene([s, -0.02, zt + 0.0795], [0.36, 0.05], 40, { saat: 32, gross: 0.008 });
    S.teil('Kabel');
    S.kabel([[s + 0.06, -0.38, zt + 0.2], [s + 0.12, -0.42, zt - 0.1], [s + 0.16, -0.4, 0.05], [s + 0.42, -0.42, 0.008], [s + 0.6, -0.34, 0.008]]); // prettier-ignore
    S.stecker([s + 0.6, -0.34, 0], 25);
    return { cols: [[-m.w / 2, m.w / 2, -0.2, 0.2, 0, z + 0.09], [s - 0.42, s + 0.42, -0.45, 0.3, 0, 1.4]] }; // prettier-ignore
  }

  // ---------------------------------------------------------------- the table saw ----------------------------------------------------------------
  // the push stick lies in two clips on the right side of the housing (at x, from y on, at the height z), where the hand finds it
  function schiebestock(S, x, y, z) {
    const P = rund([[-0.02, 0], [0.012, 0], [0.018, 0.16], [0.03, 0.24], [0.018, 0.3], [-0.012, 0.3], [-0.022, 0.2]], 0.008, 2); // prettier-ignore
    S.teil('Schiebestock');
    S.profil('kunstrot', 'x', x + 0.005, x + 0.013, P.map(([w, l]) => [y + l, z + w]), { k: 0.001 }); // prettier-ignore
    for (const l of [0.05, 0.19]) {
      S.kasten('schwarz', x, x + 0.016, y + l - 0.009, y + l + 0.009, z - 0.031, z - 0.021, { k: 0 });
      S.kasten('schwarz', x + 0.013, x + 0.017, y + l - 0.009, y + l + 0.009, z - 0.031, z - 0.008, { k: 0 });
      S.kasten('schwarz', x, x + 0.005, y + l - 0.009, y + l + 0.009, z - 0.031, z + 0.012, { k: 0 });
    }
  }
  // blade, riving knife and the guard over them; b: the blade's line, z: the table's top
  function blatt(S, b, z, r, hoch) {
    S.teil('Sägeblatt');
    S.los('blatt', () => S.saegeblatt([b, 0, z + hoch - r], 'x', r, 40));
    S.teil('Haube');
    // the knife follows the blade's round
    const P = [];
    for (let i = 0; i <= 8; i++) {
      const a = ((-6 + i * 11) * PI) / 180;
      P.push([-(r + 0.006) * cos(a), z + hoch - r + (r + 0.006) * sin(a)]);
    }
    P.push([-0.035, z + hoch + 0.05], [-0.075, z + hoch + 0.052]);
    for (let i = 8; i >= 0; i--) {
      const a = ((-6 + i * 9) * PI) / 180;
      P.push([-(r + 0.05) * cos(a), z + hoch - r + (r + 0.05) * sin(a)]);
    }
    S.profil('stahl', 'x', b - 0.0011, b + 0.0011, P, { k: 0 }); // prettier-ignore
    S.profil('klar', 'x', b - 0.021, b + 0.021, rund([[-0.17, z + hoch + 0.03], [-0.15, z + 0.022], [0.14, z + 0.022], [0.175, z + 0.06], [0.1, z + hoch + 0.052], [-0.1, z + hoch + 0.058]], 0.02, 3), { k: 0.003 }); // prettier-ignore
    S.kasten('kunstrot', b - 0.024, b + 0.024, -0.115, -0.03, z + hoch + 0.04, z + hoch + 0.062, { k: 0.004 });
    S.rohr(
      'kunstrot',
      [
        [b, -0.09, z + hoch + 0.05],
        [b, -0.17, z + hoch + 0.085],
      ],
      0.018,
      { seg: 12 }
    );
  }
  function guss(S, q, m) {
    const z = 0.86,
      b = q.b, // the blade's line
      xl = b - 0.36,
      xr = b + 0.36;
    // the cabinet: a softened box, a door, slots, a plinth
    S.teil('Gehäuse');
    S.kasten('blaugrau', b - 0.27, b + 0.27, -0.27, 0.25, 0.075, z - 0.06, { k: 0.012 });
    S.kasten('dunkel', b - 0.255, b + 0.255, -0.255, 0.235, 0, 0.075, { k: 0.004 });
    S.ton(0.94, () => S.kasten('blaugrau', b + 0.27, b + 0.278, -0.2, 0.17, 0.14, 0.52, { k: 0.003 }));
    S.bild('kamm', [b + 0.2787, -0.015, 0.45], 0.2, 0.07, { n: 'r' });
    S.kasten('kunst', b + 0.278, b + 0.292, 0.11, 0.135, 0.3, 0.37, { k: 0.003 });
    S.bild('schild', [b - 0.17, 0.2506, 0.62], 0.1, 0.067);
    S.bild('auge', [b - 0.075, 0.2506, 0.62], 0.052, 0.052);
    S.bild('ohr', [b - 0.018, 0.2506, 0.62], 0.052, 0.052);
    S.bild('hand', [b + 0.21, 0.2506, 0.63], 0.07, 0.061);
    // one wheel lifts, one tilts
    S.teil('Handräder');
    S.zyl('schwarz', [b - 0.05, 0.25, 0.42], 0.05, 0.012, { ax: 'y', seg: 20 });
    S.handrad([b - 0.05, 0.292, 0.42], 'y', 0.082);
    S.zyl('schwarz', [b - 0.27, -0.02, 0.42], 0.045, 0.012, { ax: [-1, 0, 0], seg: 18 });
    S.handrad([b - 0.312, -0.02, 0.42], [-1, 0, 0], 0.075);
    S.zyl('blank', [b - 0.3, -0.02, 0.42], 0.009, 0.032, { ax: 'x', seg: 8, k: 0 });
    S.profil('schwarz', 'y', 0.25, 0.256, [[b - 0.17, 0.5], [b + 0.17, 0.5], [b + 0.15, 0.535], [b, 0.55], [b - 0.15, 0.535]], { k: 0.001 }); // prettier-ignore
    S.teil('Schalter');
    S.in({ t: [b + 0.18, 0.25, 0.44] }, () => {
      S.schalter([0, 0.052, 0]);
      S.notaus([0, 0.046, 0.108]);
    });
    // the table: ground cast iron with two mitre slots and the insert round the blade
    S.teil('Tisch');
    const nut = [
        [b - 0.19, 0.01],
        [b + 0.17, 0.01],
      ],
      sl = 0.0098,
      yT = 0.41;
    let a = xl;
    for (const [c, h] of [...nut, [xr + 1, 0]]) {
      const e = min(c - h, xr);
      S.kasten('blank', a, e, -yT, yT, z - 0.045, z, { k: 0.002, lang: 'y' });
      if (c < xr) S.kasten('guss', c - h, c + h, -yT, yT, z - 0.045, z - sl, { k: 0 });
      a = c + h;
    }
    for (const y of [-0.3, -0.1, 0.1, 0.3])
      S.kasten('schwarz', xl + 0.02, xr - 0.02, y - 0.008, y + 0.008, z - 0.075, z - 0.045, { k: 0 });
    S.kasten('kunstrot', b - 0.045, b + 0.045, -0.2, 0.2, z - 0.001, z + 0.0008, { k: 0 });
    S.kasten('kunst', b - 0.004, b + 0.004, -0.15, 0.14, z + 0.0008, z + 0.0012, { k: 0 });
    if (q.breit) {
      S.teil('Verbreiterung');
      const e = m.w / 2 - 0.02;
      S.kasten('siebdruck', xr + 0.004, e, -yT, yT, z - 0.03, z - 0.001, { k: 0.002 });
      S.kasten('multiplex', xr + 0.005, e + 0.0008, -yT - 0.0008, yT + 0.0008, z - 0.027, z - 0.004, { k: 0 });
      for (const y of [-yT + 0.05, yT - 0.05]) {
        S.kasten('blaugrau', e - 0.07, e - 0.03, y - 0.02, y + 0.02, 0.06, z - 0.03, { k: 0.003 });
        S.fuss(e - 0.05, y, 0.065, 0.028);
      }
    }
    if (q.schlitten) {
      // the slide on its two rods left of the table, a fence across it
      S.teil('Schiebeschlitten');
      const c = xl - 0.2;
      for (const x of [c - 0.1, c + 0.1]) {
        S.zyl('chrom', [x, -0.53, z - 0.075], 0.0125, 1.06, { ax: 'y', seg: 10 });
        for (const y of [-0.19, 0.17])
          S.kasten('schwarz', x - 0.024, x + 0.024, y - 0.035, y + 0.035, z - 0.099, z - 0.0498, { k: 0 }); // the bearings it runs on
      }
      for (const y of [-0.5, 0.5])
        S.kasten('schwarz', c - 0.13, xl + 0.02, y - 0.02, y + 0.02, z - 0.1, z - 0.05, { k: 0.003 });
      S.kasten('alu', c - 0.15, c + 0.17, -0.26, 0.24, z - 0.05, z, { k: 0.003, lang: 'y' });
      for (const x of [c - 0.08, c + 0.04])
        S.kasten('schwarz', x - 0.005, x + 0.005, -0.258, 0.238, z, z + 0.0006, { k: 0 });
      S.kasten('alu', c - 0.18, b - 0.03, 0.12, 0.15, z + 0.004, z + 0.062, { k: 0.002, lang: 'x' });
      S.bild('massband', [(c - 0.18 + b - 0.03) / 2, 0.1505, z + 0.045], b - 0.03 - c + 0.18, 0.018, {
        teil: [0, min(1, (b - 0.03 - c + 0.18) / 0.5)],
        staub: 0,
      });
      S.knauf([c, 0.135, z + 0.062], 'z', 0.018);
      S.kasten('rot', c - 0.1, c - 0.06, 0.085, 0.157, z + 0.03, z + 0.085, { k: 0.004 });
    }
    // the rip fence on its tube, a lever that locks it, a rule along the tube
    S.teil('Parallelanschlag');
    const t0 = xl,
      t1 = m.w / 2;
    S.kasten('blank', t0, t1, yT + 0.012, yT + 0.052, z - 0.062, z - 0.022, { k: 0.004, lang: 'x' });
    const n = max(1, floor((t1 - b) / 0.5 + 0.02));
    for (let i = 0; i < n; i++)
      S.bild('massband', [b + 0.25 + i * 0.5, yT + 0.032, z - 0.0214], 0.5, 0.024, { n: 'o', staub: 0 });
    S.kasten('blank', t0, t1, -yT - 0.03, -yT - 0.012, z - 0.05, z - 0.02, { k: 0, lang: 'x' });
    const f = b + (q.breit ? 0.26 : 0.2);
    S.kasten('alu', f, f + 0.034, -yT - 0.025, yT + 0.004, z + 0.004, z + 0.066, { k: 0.002, lang: 'y' });
    S.kasten('rot', f - 0.05, f + 0.095, yT + 0.006, yT + 0.075, z - 0.018, z + 0.034, { k: 0.008 });
    S.rohr('stahl', [[f + 0.02, yT + 0.07, z], [f + 0.02, yT + 0.12, z - 0.02], [f + 0.02, yT + 0.17, z - 0.075]], 0.007, { biege: 0.03 }); // prettier-ignore
    S.griff('kunst', [f + 0.02, yT + 0.15, z - 0.05], [f + 0.02, yT + 0.195, z - 0.11], 0.013);
    S.kasten('klar', f - 0.05, f - 0.012, yT + 0.022, yT + 0.066, z - 0.02, z - 0.014, { k: 0 });
    schiebestock(S, b + 0.27, -0.13, 0.66);
    blatt(S, b, z, 0.127, 0.062);
    // a strip lies at the fence, half cut
    S.teil('Leiste');
    S.kasten('eiche', b + 0.004, f - 0.001, 0.13, 0.62, z + 0.0008, z + 0.036, { k: 0.0015, lang: 'y' });
    S.flaeche('brettstirn', 'y', 0.621, [[b + 0.004, z], [f - 0.001, z], [f - 0.001, z + 0.036], [b + 0.004, z + 0.036]], [b, b + 0.13, z, z + 0.036], 1); // prettier-ignore
    // dust pipe at the back, motor cable, chips
    S.teil('Absaugstutzen');
    S.zyl('schwarz', [b, -0.27, 0.2], 0.052, 0.06, { ax: [0, -1, 0], seg: 18 });
    S.ring('zink', [b, -0.318, 0.2], 0.053, 0.004, { ax: 'y', seg: 18, seg2: 5 });
    S.kabel([[b + 0.15, -0.27, 0.3], [b + 0.18, -0.36, 0.2], [b + 0.24, -0.42, 0.01], [b + 0.4, -0.44, 0.008]]); // prettier-ignore
    S.stecker([b + 0.4, -0.44, 0], -12);
    S.teil('Späne');
    S.haufen([b + 0.02, -0.12, z], 0.12, 0.014, { sx: 0.7, sy: 1.5, seg: 14, saat: 3 });
    S.spaene([b + 0.05, 0, z + 0.0004], [0.3, 0.36], 80, { saat: 41, gross: 0.009 });
    S.haufen([b - 0.1, 0.42, 0], 0.24, 0.028, { sx: 1.3, sy: 0.6, seg: 16, saat: 7 });
    S.spaene([b, 0.2, 0], [0.62, 0.7], 80, { saat: 42 });
    return { cols: [[xl, m.w / 2, -yT, yT + 0.06, 0, z], [b - 0.02, b + 0.02, -0.2, 0.2, z, z + 0.12]] }; // prettier-ignore
  }
  function klapp(S) {
    // the folding stand of today: yellow and black, two pairs of legs crossed
    const z = 0.86,
      zt = 0.56;
    S.teil('Klappgestell');
    const zk = 0.03 + (zt - 0.05) * 0.6; // where the legs cross
    for (const s of [-1, 1]) {
      const y = s * 0.27;
      S.rohr('kunstgelb', [[-0.36, y, 0.03], [0.24, y, zt - 0.02]], 0.017, { seg: 10 }); // prettier-ignore
      S.rohr('kunst', [[0.36, y - s * 0.04, 0.03], [-0.24, y - s * 0.04, zt - 0.02]], 0.017, { seg: 10 }); // prettier-ignore
      S.schraube([0, y + s * 0.017, zk], [0, s, 0], 0.013, 0.01);
      S.zyl('zink', [0, y - s * 0.062, zk], 0.007, 0.075, { ax: [0, s, 0], seg: 8, k: 0 }); // the bolt both legs turn on
      for (const x of [-0.36, 0.36])
        S.zyl('gummi', [x, y - (x > 0 ? s * 0.04 : 0), 0], 0.026, 0.036, { seg: 12, k: 0.005 });
    }
    for (const x of [-0.24, 0.24]) S.rohr(x < 0 ? 'kunst' : 'kunstgelb', [[x, -0.275, zt - 0.02], [x, 0.275, zt - 0.02]], 0.017, { seg: 10 }); // prettier-ignore
    for (const x of [-0.3, 0.3]) S.rohr(x < 0 ? 'kunstgelb' : 'kunst', [[x, -0.275, 0.085], [x, 0.275, 0.085]], 0.013, { seg: 8 }); // prettier-ignore
    S.teil('Gehäuse');
    S.kasten('kunst', -0.27, 0.27, -0.26, 0.25, zt, z - 0.05, { k: 0.02 });
    S.profil('kunstgelb', 'y', 0.25, 0.256, rund([[-0.25, zt + 0.02], [0.25, zt + 0.02], [0.25, z - 0.07], [-0.25, z - 0.07]], 0.03, 3), { k: 0.002 }); // prettier-ignore
    S.bild('schild', [-0.16, 0.2566, z - 0.12], 0.08, 0.053);
    S.bild('hand', [-0.07, 0.2566, z - 0.12], 0.06, 0.053);
    S.handrad([0.02, 0.292, zt + 0.1], 'y', 0.062);
    S.zyl('blank', [0.02, 0.25, zt + 0.1], 0.009, 0.03, { ax: 'y', seg: 8, k: 0 });
    S.in({ t: [0.19, 0.256, zt + 0.12] }, () => S.schalter([0, 0.02, 0]));
    S.teil('Tisch');
    S.kasten('alu', -0.37, 0.37, -0.3, 0.3, z - 0.05, z, { k: 0.005, lang: 'x' });
    for (const x of [-0.19, 0.19]) S.kasten('kunst', x - 0.009, x + 0.009, -0.299, 0.299, z, z + 0.0007, { k: 0 });
    S.kasten('kunstrot', -0.04, 0.04, -0.18, 0.18, z, z + 0.001, { k: 0 });
    S.kasten('alu', -0.395, 0.395, 0.305, 0.335, z - 0.035, z - 0.004, { k: 0.002, lang: 'x' });
    S.bild('massband', [0.14, 0.32, z - 0.0034], 0.5, 0.02, { n: 'o', staub: 0 });
    S.teil('Parallelanschlag');
    S.kasten('alu', 0.12, 0.15, -0.3, 0.3, z + 0.003, z + 0.055, { k: 0.002, lang: 'y' });
    S.kasten('kunst', 0.085, 0.185, 0.3, 0.355, z - 0.02, z + 0.04, { k: 0.008 });
    S.kasten('kunstrot', 0.11, 0.16, 0.352, 0.372, z - 0.012, z + 0.02, { k: 0.004 });
    schiebestock(S, 0.27, -0.16, zt + 0.13);
    blatt(S, 0, z, 0.127, 0.06);
    S.teil('Kabel');
    S.kabel([[0.2, -0.26, zt + 0.08], [0.24, -0.34, zt - 0.1], [0.28, -0.32, 0.05], [0.3, -0.1, 0.008], [0.42, 0.02, 0.008]]); // prettier-ignore
    S.stecker([0.42, 0.02, 0], 40);
    S.teil('Späne');
    S.haufen([-0.02, -0.04, 0], 0.3, 0.075, { seg: 18, saat: 15 });
    S.spaene([0, 0, 0], [0.62, 0.55], 110, { saat: 51 });
    S.spaene([0.03, 0, z + 0.0008], [0.3, 0.26], 50, { saat: 52, gross: 0.008 });
    return { cols: [[-0.38, 0.38, -0.31, 0.33, 0, z]] };
  }
  const tischsaege = (S, q, m) => (q.klapp ? klapp(S) : guss(S, q, m));
  return { kappsaege, tischsaege, rollen };
})();
