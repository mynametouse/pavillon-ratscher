// ===================== V25 maschinen: the large ones of a joiner's workshop (MODGROSS, pure) =====================
// Band saw, planer and thicknesser, sliding table saw. Frame as in gbau/gb_mehr_werkstatt.js, drawn from the front with x to the right (the catalogue changes
// left and right over once). S: werk/mod_form.js.
import { MODFORM } from './mod_form.js';
export const MODGROSS = (() => {
  const { cos, sin, PI, max, min, round } = Math,
    rund = MODFORM.rund;

  // ---------------------------------------------------------------- the band saw ----------------------------------------------------------------
  // B: its row in gb_mehr_werkstatt.js – w, d, h, hoch and breit (mm); b: the blade's line on x
  function bandsaege(S, B, b, m) {
    const H = m.h,
      R = (B.breit / 1000 + 0.02) / 2, // the wheels: as wide as the throat, a little more
      xs = b - B.breit / 1000 - 0.02, // the column's right edge
      xm = b - R, // the wheels' axles
      zt = 0.9, // the table
      zu = 0.09 + R + 0.03, // lower and upper axle
      zo = H - R - 0.05,
      y0 = -0.14,
      y1 = 0.1, // the case, back to front
      st = 'blaugrau';
    S.teil('Fuß');
    S.kasten('dunkel', -m.w / 2 + 0.02, m.w / 2 - 0.02, -m.d / 2 + 0.08, m.d / 2 - 0.12, 0, 0.05, { k: 0.006 });
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      S.schraube([x * (m.w / 2 - 0.06), y > 0 ? m.d / 2 - 0.17 : -m.d / 2 + 0.13, 0.05], 'z', 0.013, 0.012);
    S.teil('Gestell');
    // column, the two round cases for the wheels
    const xl = xm - R - 0.045;
    S.kasten(st, xl + 0.002, xs, y0 + 0.002, y1 - 0.03, 0.05, H - R * 0.6, { k: 0.014 });
    const kreis = (zc, unten) => {
      const P = [],
        r = R + 0.045;
      if (unten) {
        P.push([xl, zt - 0.12], [xl, 0.05], [xm + r, 0.05]);
        P.push([b + 0.055, zc], [b + 0.055, zt - 0.12]);
      } else {
        P.push([b + 0.055, H - 2 * R - 0.07 + R * 0.12], [b + 0.055, zc]);
        for (let i = 0; i <= 12; i++) P.push([xm + r * cos((i * PI) / 12), zc + r * sin((i * PI) / 12)]);
        P.push([xl, H - 2 * R - 0.07 + R * 0.12]);
      }
      return P;
    };
    S.profil(st, 'y', y0, y1, rund(kreis(zu, true), [0.01, 0.02, 0.06, 0.04, 0.02], 4), { k: 0.012 });
    S.profil(st, 'y', y0, y1, kreis(zo, false), { k: 0.012 });
    // doors: a little proud, a hinge, a knob, a window at the top one
    S.teil('Türen');
    const tuer = (P, zk) => {
      S.ton(1.07, () => S.profil(st, 'y', y1, y1 + 0.016, P, { k: 0.005 }));
      S.knauf([b + 0.028, y1 + 0.016, zk], 'y', 0.017);
      for (const s of [-1, 1])
        S.zyl('zink', [xl + 0.012, y1 + 0.006, zk + s * R * 0.42 - 0.025], 0.008, 0.05, { seg: 8 });
    };
    const D1 = [];
    for (let i = 0; i <= 12; i++) D1.push([xm + (R + 0.03) * cos((i * PI) / 12), zo + (R + 0.03) * sin((i * PI) / 12)]);
    tuer([[b + 0.04, H - 2 * R - 0.045 + R * 0.12], ...D1, [xl + 0.014, H - 2 * R - 0.045 + R * 0.12]], zo - R * 0.4);
    tuer(rund([[xl + 0.014, zt - 0.145], [xl + 0.014, 0.075], [b + 0.04, 0.075], [b + 0.04, zt - 0.145]], 0.03, 3), 0.42); // prettier-ignore
    S.bild('auge', [xm - 0.06, y1 + 0.0168, zo + R * 0.2], 0.07, 0.07);
    S.bild('ohr', [xm + 0.02, y1 + 0.0168, zo + R * 0.2], 0.07, 0.07);
    S.bild('hand', [xm + 0.1, y1 + 0.0168, zo + R * 0.2], 0.075, 0.066);
    S.bild('schild', [xm, y1 + 0.0168, 0.55], 0.12, 0.08);
    S.bild('naht', [xm, y1 + 0.0168, H - 2 * R - 0.02 + R * 0.12], R * 1.6, 0.03);
    // the blade, its guides on a bar with a rack that goes up and down
    S.teil('Sägeband');
    const zg = zt + 0.16; // the upper guide: a hand over the wood
    S.los('band', () => {
      S.kasten('klinge', b - 0.0005, b + 0.0005, -0.012, 0.012, zt - 0.12, H - 2 * R + 0.02, { k: 0 });
      for (let i = 0; i < 16; i++) S.profil('klinge', 'x', b - 0.0007, b + 0.0007, [[0.012, zt + 0.004 + i * 0.0145], [0.0165, zt + 0.004 + i * 0.0145], [0.012, zt + 0.014 + i * 0.0145]], { k: 0 }); // prettier-ignore
    });
    S.teil('Bandführung');
    S.kasten('blank', b + 0.012, b + 0.034, -0.05, -0.028, zg + 0.02, H - 2 * R + 0.05, { k: 0.002 });
    S.kasten('guss', b - 0.03, b + 0.04, -0.06, 0.004, zg, zg + 0.04, { k: 0.004 });
    for (const s of [-1, 1])
      S.zyl('blank', [b + s * 0.0115 - 0.005, -0.004, zg + 0.012], 0.011, 0.01, { ax: 'x', seg: 12 });
    S.kasten('gelb', b + 0.008, b + 0.012, -0.014, 0.022, zg + 0.04, zg + 0.34, { k: 0 });
    S.kasten('gelb', b - 0.014, b + 0.012, 0.018, 0.022, zg + 0.04, zg + 0.34, { k: 0 });
    S.handrad([b + 0.085, -0.02, H - 2 * R + 0.02], 'x', 0.05);
    S.zyl('blank', [b + 0.02, -0.02, H - 2 * R + 0.02], 0.008, 0.055, { ax: 'x', seg: 8, k: 0 });
    // the wheel on the roof that tightens the blade, a scale in its window
    S.zyl('blank', [xm, y0 + 0.1, H - 0.02], 0.011, 0.03, { seg: 10 });
    S.handrad([xm, y0 + 0.1, H - 0.0], 'z', 0.075, { griff: false });
    S.kasten('kunst', xl - 0.002, xl + 0.004, y0 + 0.04, y0 + 0.1, H - R - 0.42, H - R - 0.22, { k: 0.001 });
    S.bild('hoehe', [xl - 0.0025, y0 + 0.07, H - R - 0.32], 0.028, 0.17, { n: 'l' });
    // the table: cast, a slot from the blade to the edge, a trunnion below; fence and rule
    S.teil('Tisch');
    const tw = min(m.w / 2 + 0.0 - b + 0.16, 0.36),
      tl = min(b - xs - 0.02, 0.62),
      ty = m.d / 2 - 0.02;
    S.kasten('blank', b - tl, b - 0.006, -ty + 0.16, ty, zt - 0.045, zt, { k: 0.003, lang: 'y' });
    S.kasten('blank', b + 0.006, b + tw, -ty + 0.16, ty, zt - 0.045, zt, { k: 0.003, lang: 'y' });
    S.kasten('blank', b - 0.006, b + 0.006, -ty + 0.16, -0.02, zt - 0.045, zt, { k: 0, lang: 'y' });
    S.zyl('alu', [b, 0, zt - 0.002], 0.032, 0.0026, { seg: 18 });
    S.kasten('guss', b - 0.12, b + 0.1, -0.05, 0.05, zt - 0.13, zt - 0.045, { k: 0.006 });
    S.kasten('guss', b - tl * 0.62 - 0.008, b - tl * 0.62 + 0.008, -ty + 0.162, ty - 0.002, zt, zt + 0.0006, { k: 0 });
    S.kasten('alu', b - tl, b + tw, ty + 0.004, ty + 0.03, zt - 0.038, zt - 0.006, { k: 0.002, lang: 'x' });
    S.bild('massband', [b - 0.25, ty + 0.017, zt - 0.0054], 0.5, 0.02, { n: 'o', staub: 0 });
    const f = b - 0.15;
    S.kasten('alu', f - 0.028, f, -ty + 0.18, ty - 0.01, zt + 0.003, zt + 0.12, { k: 0.002, lang: 'y' });
    S.kasten('rot', f - 0.07, f + 0.02, ty - 0.005, ty + 0.05, zt - 0.03, zt + 0.035, { k: 0.008 });
    S.zyl('zink', [f - 0.025, ty + 0.05, zt], 0.007, 0.03, { ax: 'y', seg: 8 });
    S.knauf([f - 0.025, ty + 0.078, zt], 'y', 0.016);
    // a thick piece being split, the cut a hand deep
    S.teil('Bohle');
    S.kasten('eiche', f + 0.001, b - 0.001, 0.014, 0.52, zt + 0.0006, zt + 0.105, { k: 0.002, lang: 'y' });
    S.flaeche('brettstirn', 'y', 0.521, [[f, zt], [b, zt], [b, zt + 0.105], [f, zt + 0.105]], [f, b, zt, zt + 0.105], 1); // prettier-ignore
    S.teil('Motor');
    S.motor([xm + 0.02, y0 - 0.27, zu], 'y', 0.07 + B.kw * 0.014, 0.25, { st, welle: 0.02 });
    S.teil('Schalter');
    S.in({ t: [xl + 0.09, y1 - 0.0285, 1.3] }, () => {
      S.schalter([0, 0.05, 0]);
      S.notaus([0, 0.046, 0.11]);
    });
    S.teil('Absaugstutzen');
    for (const [x, z] of [
      [xl - 0.002, 0.24],
      [xl - 0.002, zt - 0.2],
    ]) {
      const r = B.st / 2000;
      S.dreh('schwarz', [x, -0.03, z], [[r + 0.014, 0], [r + 0.012, 0.01], [r + 0.001, 0.02], [r, 0.06]], { ax: [-1, 0, 0], seg: 16 }); // prettier-ignore
    }
    S.kabel([[xl + 0.09, y1 - 0.02, 1.24], [xl - 0.012, 0.02, 1.1], [xl - 0.012, -0.06, 0.3], [xl + 0.05, -m.d / 2 + 0.02, 0.01], [xl + 0.35, -m.d / 2 - 0.04, 0.008]]); // prettier-ignore
    S.stecker([xl + 0.35, -m.d / 2 - 0.04, 0], 0);
    S.teil('Späne');
    S.haufen([b - 0.04, 0.0, zt], 0.07, 0.012, { sy: 1.6, seg: 14, saat: 151 });
    S.spaene([b, 0.05, zt + 0.0004], [0.26, 0.24], 40, { saat: 152, gross: 0.005 });
    S.haufen([b + 0.02, 0.22, 0], 0.2, 0.03, { seg: 18, saat: 153 });
    return { cols: [[-m.w / 2, m.w / 2, -m.d / 2 + 0.05, y1 + 0.03, 0, H], [b - tl, b + tw, -ty + 0.16, ty, zt - 0.05, zt]] }; // prettier-ignore
  }

  // ---------------------------------------------------------------- planer and thicknesser ----------------------------------------------------------------
  function hobel(S, q, m) {
    const B = q.breite / 100,
      W = m.w / 2,
      klein = q.breite === 26,
      z = 0.86,
      yv = 0.06 + B / 2, // the tables' front and back edge
      yh = 0.06 - B / 2,
      st = 'blaugrau',
      R = klein ? 0.032 : 0.045,
      bx = min(W * 0.62, 0.52); // half the case
    S.teil('Gehäuse');
    if (klein) {
      for (const x of [-bx + 0.03, bx - 0.03])
        for (const y of [yh, yv - 0.02]) {
          S.kasten(st, x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.05, 0.5, { k: 0.003 });
          S.zyl('gummi', [x, y, 0], 0.028, 0.05, { seg: 12, k: 0.005 });
        }
      for (const y of [yh, yv - 0.02]) S.kasten(st, -bx + 0.05, bx - 0.05, y - 0.012, y + 0.012, 0.2, 0.235, { k: 0 });
    } else {
      S.kasten('dunkel', -bx + 0.02, bx - 0.02, yh - 0.04, yv, 0, 0.07, { k: 0.004 });
      S.kasten(st, -bx, bx, yh - 0.06, yv + 0.02, 0.07, 0.5, { k: 0.014 });
      S.bild('kamm', [bx * 0.45, yv + 0.0208, 0.22], 0.2, 0.09);
    }
    // two cheeks carry the tables; between them the wood goes through when one planes to thickness
    for (const s of [-1, 1]) {
      const y = s > 0 ? yv - 0.012 : yh - 0.02;
      S.profil(st, 'y', y, y + 0.032, rund([[-bx, 0.49], [bx, 0.49], [bx, z - 0.13], [bx * 0.55, z - 0.055], [-bx * 0.55, z - 0.055], [-bx, z - 0.13]], 0.03, 3), { k: 0.004 }); // prettier-ignore
    }
    S.teil('Dickentisch');
    S.kasten('blank', -bx * 0.92, bx * 0.92, yh + 0.016, yv - 0.016, 0.58, 0.612, { k: 0.004, lang: 'x' });
    S.zyl('blank', [0, 0.06, 0.42], 0.03, 0.16, { seg: 16 });
    for (const x of [-0.07, 0.07]) S.zyl('gummi', [x, yh + 0.016, 0.71], 0.017, B - 0.032, { ax: 'y', seg: 12 });
    // the cutter block: knives in it, a guard over it
    S.teil('Messerwelle');
    S.los('welle', () => {
      S.zyl('blank', [0, yh + 0.01, z - R - 0.0005], R, B - 0.02, { ax: 'y', seg: 22, k: 0 });
      for (let i = 0; i < 4; i++) S.in({ t: [0, 0, z - R - 0.0005], r: ['y', i * 90 + 20] }, () => S.kasten('klinge', -0.0015, 0.0015, yh + 0.012, yv - 0.012, R - 0.004, R + 0.0012, { k: 0 })); // prettier-ignore
    });
    // the long tables, ground; the right one a hair lower
    S.teil('Abrichttische');
    const sp = R * 0.9;
    for (const [a, b, dz] of [
      [-W, -sp, 0],
      [sp, W, -0.002],
    ]) {
      S.kasten('blank', a, b, yh, yv, z - 0.032 + dz, z + dz, { k: 0.003, lang: 'x' });
      S.kasten(
        'guss',
        a + (a < 0 ? 0.03 : 0.0),
        b - (a < 0 ? 0 : 0.03),
        yh + 0.03,
        yv - 0.03,
        z - 0.055 + dz,
        z - 0.032 + dz,
        { k: 0 }
      );
    }
    for (const s of [-1, 1]) {
      S.zyl('schwarz', [s * bx * 0.72, yv + 0.02, z - 0.1], 0.02, 0.014, { ax: 'y', seg: 14 });
      S.rohr('chrom', [[s * bx * 0.72, yv + 0.034, z - 0.1], [s * bx * 0.72 + s * 0.06, yv + 0.05, z - 0.17]], 0.006, { seg: 6 }); // prettier-ignore
      S.knauf([s * bx * 0.72 + s * 0.058, yv + 0.049, z - 0.166], [s * 0.6, 0.15, -0.75], 0.014);
    }
    // the fence: an aluminium section at the back, it leans
    S.teil('Anschlag');
    const ya = yh + 0.05,
      lf = min(1.1, m.w * 0.68);
    S.profil('alu', 'x', -lf / 2, lf / 2, [[ya, z + 0.002], [ya + 0.022, z + 0.002], [ya + 0.022, z + 0.15], [ya, z + 0.15]], { k: 0.003 }); // prettier-ignore
    S.kasten('guss', -0.04, 0.04, yh - 0.1, ya, z + 0.01, z + 0.05, { k: 0.004 });
    S.zyl('chrom', [0, yh - 0.16, z + 0.03], 0.014, 0.2, { ax: 'y', seg: 10 });
    S.zyl('zink', [0.045, ya - 0.04, z + 0.05], 0.007, 0.03, { seg: 8 });
    S.knauf([0.045, ya - 0.04, z + 0.078], 'z', 0.016);
    // the bridge over the knives, held by its arm in front: only what is planed is free
    S.teil('Messerschutz');
    S.kasten('alu', -0.05, 0.05, ya + 0.12, yv + 0.13, z + 0.036, z + 0.05, { k: 0.004, lang: 'y' });
    S.kasten('kunstrot', -0.052, 0.052, ya + 0.118, ya + 0.15, z + 0.034, z + 0.052, { k: 0.003 });
    S.kasten('schwarz', -0.03, 0.03, yv + 0.03, yv + 0.075, z - 0.07, z + 0.036, { k: 0.005 });
    S.knauf([0, yv + 0.075, z - 0.02], 'y', 0.018);
    // wood on its way: a strip half over the knives, two planed ones on the table behind
    S.teil('Leisten');
    S.kasten('eiche', -0.2, W * 0.86, ya + 0.0225, ya + 0.075, z + 0.0004, z + 0.035, { k: 0.001, lang: 'x' });
    S.flaeche('brettstirn', 'x', W * 0.86 + 0.0006, [[ya + 0.0225, z], [ya + 0.075, z], [ya + 0.075, z + 0.035], [ya + 0.0225, z + 0.035]], [ya, ya + 0.12, z, z + 0.04], 1); // prettier-ignore
    for (let i = 0; i < 2; i++) S.ton(0.92 + i * 0.12, () => S.kasten('eiche', -W * 0.95, -W * 0.95 + 0.42, yv - 0.09 - i * 0.05, yv - 0.05 - i * 0.05, z + 0.0004, z + 0.035, { k: 0.001, lang: 'x' })); // prettier-ignore
    S.teil('Schaltfeld');
    const xs = -bx + 0.12;
    S.in({ t: [xs, yv + 0.02, klein ? 0.56 : 0.38] }, () => {
      S.schalter([0, 0.05, 0]);
      S.notaus([0.1, 0.046, 0.02]);
    });
    if (!klein) {
      S.bild('schild', [0.05, yv + 0.0208, 0.4], 0.11, 0.073);
      S.bild('ohr', [0.145, yv + 0.0208, 0.4], 0.055, 0.055);
      S.bild('auge', [0.205, yv + 0.0208, 0.4], 0.055, 0.055);
    }
    // thickness: a wheel and a scale
    S.teil('Dickeneinstellung');
    S.zyl('schwarz', [bx * 0.62, yv + 0.02, klein ? 0.52 : 0.36], 0.03, 0.02, { ax: 'y', seg: 14 });
    S.handrad([bx * 0.62, yv + 0.062, klein ? 0.52 : 0.36], 'y', klein ? 0.055 : 0.082);
    S.bild('hoehe', [bx - 0.05, yv + 0.0208, 0.66], 0.026, 0.18, { staub: 0 });
    S.teil('Absaugstutzen');
    const r = klein ? 0.05 : 0.06;
    S.kasten('schwarz', -0.13, 0.13, yh - 0.12, yh - 0.02, 0.63, 0.76, { k: 0.01 });
    S.dreh('schwarz', [0, yh - 0.12, 0.695], [[r + 0.012, 0], [r + 0.01, 0.012], [r + 0.001, 0.02], [r, 0.07]], { ax: [0, -1, 0], seg: 18 }); // prettier-ignore
    if (!klein) {
      S.teil('Motor');
      S.kabel([[-bx + 0.1, yh - 0.06, 0.3], [-bx + 0.04, yh - 0.12, 0.1], [-bx + 0.2, yh - 0.16, 0.008], [-bx + 0.6, yh - 0.18, 0.008]], { r: 0.0075 }); // prettier-ignore
      S.dreh('kunstrot', [-bx + 0.6, yh - 0.18, 0.031], [[0, 0], [0.016, 0], [0.03, 0.02], [0.03, 0.09], [0, 0.09]], { ax: 'x', seg: 14 }); // prettier-ignore
    } else {
      S.kabel([[-bx + 0.03, yh, 0.5], [-bx - 0.02, yh - 0.06, 0.2], [-bx + 0.1, yh - 0.12, 0.008], [-bx + 0.4, yh - 0.14, 0.008]]); // prettier-ignore
      S.stecker([-bx + 0.4, yh - 0.14, 0], 0);
    }
    // long curled shavings, more of them than from any saw
    S.teil('Späne');
    S.haufen([0, yh - 0.02, 0], 0.32, 0.09, { sx: 1.3, sy: 0.7, seg: 22, saat: 161 });
    S.spaene([0, 0.1, 0], [W, 0.5], 90, { saat: 162, gross: 0.03 });
    S.spaene([0.1, 0.06, z + 0.0004], [0.4, B * 0.4], 46, { saat: 163, gross: 0.018 });
    return { cols: [[-W, W, yh, yv, z - 0.06, z], [-bx, bx, yh - 0.06, yv + 0.03, 0, z]] }; // prettier-ignore
  }

  // ---------------------------------------------------------------- the sliding table saw ----------------------------------------------------------------
  // F: its row (w, bl: how far the rip fence reaches), s: the slide in m
  function format(S, q, m) {
    const s = q.s,
      W = m.w / 2,
      b = W - q.bl - 0.05, // the blade
      z = 0.9,
      st = 'blaugrau',
      L = s / 2,
      dk = s < 2 ? 0.42 : 0.52; // half the case
    S.teil('Gehäuse');
    S.kasten('dunkel', b - 0.24, b + 0.66, -dk + 0.02, dk - 0.02, 0, 0.08, { k: 0.004 });
    S.kasten(st, b - 0.26, b + 0.68, -dk, dk, 0.08, z - 0.07, { k: 0.014 });
    S.kasten('blaugrau', b - 0.262, b + 0.682, -dk - 0.002, dk + 0.002, 0.62, 0.7, { k: 0.002 });
    S.bild('kamm', [b + 0.5, dk + 0.0008, 0.28], 0.2, 0.12);
    S.bild('schild', [b + 0.52, dk + 0.0028, 0.66], 0.11, 0.073);
    S.bild('auge', [b - 0.17, dk + 0.0028, 0.66], 0.06, 0.06);
    S.bild('ohr', [b - 0.1, dk + 0.0028, 0.66], 0.06, 0.06);
    S.bild('staub', [b - 0.03, dk + 0.0028, 0.66], 0.06, 0.06);
    S.teil('Schaltfeld');
    S.kasten('dunkel', b + 0.0, b + 0.34, dk, dk + 0.03, 0.4, 0.58, { k: 0.008 });
    S.in({ t: [b + 0.06, dk + 0.03, 0.49] }, () => S.schalter([0, 0.03, 0]));
    S.in({ t: [b + 0.17, dk + 0.03, 0.49] }, () => S.notaus([0, 0.03, 0]));
    S.bild('anzeige', [b + 0.27, dk + 0.0308, 0.51], 0.08, 0.04);
    S.handrad([b + 0.16, dk + 0.045, 0.25], 'y', 0.085);
    S.zyl('schwarz', [b + 0.16, dk, 0.25], 0.03, 0.03, { ax: 'y', seg: 14 });
    // the fixed table and its wide leaf to the right
    S.teil('Tisch');
    S.kasten('blank', b + 0.012, b + 0.7, -dk - 0.04, dk + 0.04, z - 0.05, z, { k: 0.003, lang: 'y' });
    S.kasten('guss', b + 0.0, b + 0.012, -dk - 0.02, dk + 0.02, z - 0.05, z - 0.012, { k: 0 });
    S.kasten('blank', b + 0.704, W - 0.02, -dk + 0.02, dk + 0.04, z - 0.04, z - 0.001, { k: 0.003, lang: 'y' });
    S.kasten('blaugrau', b + 0.7, W - 0.02, dk - 0.06, dk, z - 0.09, z - 0.04, { k: 0.003 });
    S.rohr('blaugrau', [[W - 0.1, dk - 0.06, z - 0.07], [b + 0.68, dk - 0.06, 0.4]], 0.014, { seg: 8 }); // prettier-ignore
    // the slide: a long aluminium beam in its hollow profile, beside the blade
    S.teil('Schiebetisch');
    S.profil('alu', 'y', -L, L, rund([[b - 0.33, z - 0.16], [b - 0.09, z - 0.16], [b - 0.07, z - 0.08], [b - 0.35, z - 0.08]], 0.015, 2), { k: 0.004 }); // prettier-ignore
    S.los('schlitten', () => {
      S.kasten('alu', b - 0.36, b - 0.008, -L, L, z - 0.074, z, { k: 0.005, lang: 'y' });
      S.kasten('schwarz', b - 0.205, b - 0.191, -L + 0.001, L - 0.001, z, z + 0.0006, { k: 0 });
      for (const e of [-1, 1])
        S.kasten('kunst', b - 0.36, b - 0.01, e * L, e * (L + 0.012), z - 0.07, z - 0.004, { k: 0.004 });
      // the outrigger with its bars, the long cross fence with a rule and two stops
      const x0 = -W + 0.02,
        yq = min(L - 0.42, 0.62);
      for (const y of [yq - 0.22, yq + 0.0, yq + 0.26])
        S.kasten('alu', x0, b - 0.36, y - 0.018, y + 0.018, z - 0.05, z - 0.004, { k: 0.002, lang: 'x' });
      for (const x of [x0 + 0.015, b - 0.38])
        S.kasten('alu', x - 0.015, x + 0.015, yq - 0.24, yq + 0.28, z - 0.055, z - 0.004, { k: 0.002, lang: 'y' });
      S.zyl('gummi', [x0 + 0.03, yq + 0.02, z - 0.028], 0.02, b - 0.4 - x0, { ax: 'x', seg: 12 });
      S.kasten('alu', x0 - 0.0, b - 0.05, yq + 0.05, yq + 0.09, z + 0.004, z + 0.09, { k: 0.003, lang: 'x' });
      const n = max(1, round((b - 0.05 - x0) / 0.5));
      for (let i = 0; i < n; i++) S.bild('massband', [x0 + ((i + 0.5) * (b - 0.05 - x0)) / n, yq + 0.0495, z + 0.07], (b - 0.05 - x0) / n, 0.02, { n: 'h', staub: 0 }); // prettier-ignore
      for (const x of [x0 + 0.25, x0 + 0.72]) {
        if (x > b - 0.4) continue;
        S.kasten('rot', x - 0.03, x + 0.03, yq + 0.035, yq + 0.1, z + 0.075, z + 0.115, { k: 0.004 });
        S.kasten('blank', x - 0.004, x + 0.004, yq - 0.05, yq + 0.045, z + 0.01, z + 0.1, { k: 0.001 });
      }
      // the clamp shoe at the front end, a handle
      S.kasten('schwarz', b - 0.32, b - 0.06, L - 0.2, L - 0.13, z, z + 0.05, { k: 0.006 });
      S.rohr('chrom', [[b - 0.19, L - 0.04, z - 0.03], [b - 0.19, L + 0.06, z - 0.02], [b - 0.19, L + 0.1, z + 0.06]], 0.011, { biege: 0.04, seg: 8 }); // prettier-ignore
      S.zyl('gummi', [b - 0.19, L + 0.095, z + 0.03], 0.0155, 0.09, { ax: [0, 0.1, 1], seg: 10, k: 0.004 });
    });
    // rip fence on its round bar
    S.teil('Parallelanschlag');
    S.zyl('chrom', [b + 0.04, dk + 0.075, z - 0.04], 0.0175, q.bl - 0.04, { ax: 'x', seg: 14 });
    const f = b + 0.42;
    S.kasten('guss', f - 0.03, f + 0.13, dk + 0.02, dk + 0.12, z - 0.07, z + 0.02, { k: 0.01 });
    S.kasten('alu', f, f + 0.03, -dk * 0.55, dk + 0.05, z + 0.003, z + 0.09, { k: 0.002, lang: 'y' });
    S.griff('kunst', [f + 0.08, dk + 0.11, z + 0.01], [f + 0.08, dk + 0.18, z + 0.06], 0.0125);
    for (let i = 0; i < round((q.bl - 0.1) / 0.5); i++)
      S.bild('massband', [b + 0.27 + i * 0.5, dk + 0.0385, z - 0.02], 0.5, 0.02, { n: 'v', staub: 0 });
    // the blade, the small one before it, the hood on its arm
    S.teil('Sägeblatt');
    S.los('blatt', () => S.saegeblatt([b, 0, z + 0.07 - 0.1575], 'x', 0.1575, 48, { d: 0.0032 }));
    S.kasten('klinge', b - 0.0014, b + 0.0014, 0.25, 0.3, z - 0.03, z + 0.0018, { k: 0 });
    S.teil('Haube');
    S.profil('klar', 'x', b - 0.045, b + 0.045, rund([[-0.24, z + 0.03], [0.24, z + 0.03], [0.2, z + 0.16], [-0.2, z + 0.16]], 0.04, 4), { k: 0.004 }); // prettier-ignore
    S.kasten('kunstrot', b - 0.05, b + 0.05, -0.2, 0.2, z + 0.155, z + 0.18, { k: 0.008 });
    S.rohr('blaugrau', [[b, -0.05, z + 0.2], [b, -0.05, z + 0.56], [b + 0.5, -0.05, z + 0.56], [b + 0.8, -dk - 0.02, z + 0.45], [b + 0.8, -dk - 0.02, 0.3]], 0.022, { biege: 0.09, seg: 12 }); // prettier-ignore
    S.rohr('schlauch', [[b, 0.06, z + 0.18], [b, 0.05, z + 0.36], [b + 0.12, 0.0, z + 0.5], [b + 0.5, -0.02, z + 0.5], [b + 0.72, -dk, z + 0.3]], 0.041, { biege: 0.14, seg: 12, zu: false }); // prettier-ignore
    S.teil('Absaugstutzen');
    S.dreh('schwarz', [b + 0.24, -dk, 0.25], [[0.075, 0], [0.072, 0.012], [0.061, 0.022], [0.06, 0.08]], { ax: [0, -1, 0], seg: 18 }); // prettier-ignore
    // a sheet on the slide, a kerf in its front edge
    S.teil('Platte');
    const pw = min(0.78, b + W - 0.3),
      yq = min(L - 0.42, 0.62);
    S.kasten('multiplex', b - pw, b - 0.003, yq - 0.75, yq + 0.05, z + 0.0008, z + 0.0188, { k: 0, lang: 'x' });
    S.teil('Späne');
    S.haufen([b + 0.1, -0.1, z], 0.1, 0.01, { seg: 14, saat: 171 });
    S.spaene([b + 0.2, 0, z + 0.0004], [0.3, 0.4], 60, { saat: 172, gross: 0.007 });
    S.haufen([b - 0.1, dk + 0.2, 0], 0.24, 0.025, { sx: 1.4, sy: 0.6, seg: 18, saat: 173 });
    S.kabel([[b + 0.6, -dk, 0.2], [b + 0.64, -dk - 0.1, 0.02], [b + 0.3, -dk - 0.2, 0.008]], { r: 0.0075 }); // prettier-ignore
    return { cols: [[b - 0.36, b + 0.7, -L, L, 0, z], [b + 0.7, W, -dk, dk, z - 0.1, z], [-W, b - 0.36, 0, min(L, 1), z - 0.06, z]] }; // prettier-ignore
  }
  return { bandsaege, hobel, format };
})();
