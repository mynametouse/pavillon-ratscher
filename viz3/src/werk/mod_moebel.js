// ===================== V25 maschinen: what a workshop has besides its machines (MODMOEBEL, pure) =====================
// Glue table with clamps, workbench, press, racks for boards, drying rack, a cart for sheets, the packing table, the drying chamber. Everything on them
// belongs to the way an end-grain board is made (docs/features/werkstatt.md). Frame as in gbau/gb_mehr_werkstatt.js, drawn from the front with x to the right.
import { MODFORM } from './mod_form.js';
import { MODSCHLEIF } from './mod_schleif.js';
export const MODMOEBEL = (() => {
  const { max, min, round, hypot } = Math,
    { zufall } = MODFORM,
    { brett, gestell } = MODSCHLEIF;

  // ---------------------------------------------------------------- small things that lie about ----------------------------------------------------------------
  // a bottle of glue with its nozzle; st: its colour
  function leimflasche(S, x, y, z, h = 0.2, st = 'kunstweiss') {
    const r = h * 0.19;
    S.dreh(
      st,
      [x, y, z],
      [
        [0, 0],
        [r, 0.002],
        [r, h * 0.62],
        [r * 0.45, h * 0.78],
        [r * 0.42, h * 0.82],
      ],
      { seg: 14 }
    );
    S.dreh('kunstrot', [x, y, z + h * 0.8], [[r * 0.5, 0], [r * 0.5, h * 0.05], [r * 0.16, h * 0.17], [0, h * 0.18]], { seg: 10 }); // prettier-ignore
    S.bild('leim', [x, y + r * 1.01, z + h * 0.32], r * 1.5, h * 0.32);
  }
  // a brush: handle, ferrule, bristles
  function pinsel(S, at, w = 0) {
    S.in({ t: at, r: ['z', w] }, () => {
      S.griff('buche', [0, 0, 0.011], [0.13, 0, 0.011], 0.009);
      S.kasten('zink', 0.13, 0.155, -0.014, 0.014, 0.004, 0.018, { k: 0.002 });
      S.kasten('spandunkel', 0.155, 0.2, -0.0155, 0.0155, 0.004, 0.017, { k: 0 });
    });
  }
  // a bar clamp along x from a to b (the faces of its jaws); the bar's top at z, the jaws reach up over it
  function zwinge(S, a, b, y, z, x = {}) {
    const auf = x.auf ?? 1, // 1: the jaws stand up from the bar, −1: they hang down
      h = 0.095,
      e = b + 0.1;
    S.kasten('stahl', a - 0.05, e, y - 0.0045, y + 0.0045, z - (auf > 0 ? 0.026 : 0), z + (auf > 0 ? 0 : 0.026), {
      k: 0,
      lang: 'x',
    });
    const k = (u0, u1, st) => S.kasten(st, u0, u1, y - 0.019, y + 0.019, auf > 0 ? z - 0.034 : z - h, auf > 0 ? z + h : z + 0.034, { k: 0.004 }); // prettier-ignore
    k(a - 0.04, a, 'kunst');
    k(b, b + 0.045, 'kunst');
    S.kasten('kunstrot', a - 0.0405, a - 0.006, y - 0.0195, y + 0.0195, auf > 0 ? z + 0.03 : z - 0.06, auf > 0 ? z + 0.06 : z - 0.03, { k: 0.002 }); // prettier-ignore
    const zg = z + auf * 0.042;
    S.zyl('zink', [b + 0.045, y, zg], 0.007, 0.04, { ax: 'x', seg: 8 });
    S.griff('kunstrot', [b + 0.075, y, zg], [b + 0.175, y, zg], 0.0165);
  }
  // twenty strips glued to a board of 50 × 30 cm, some glue pressed out of the joints
  function leisten(S, x0, y0, z, saat, x = {}) {
    const n = x.n || 20,
      b = 0.025,
      l = 0.3,
      d = 0.035,
      R = zufall(saat);
    for (let i = 0; i < n; i++)
      S.ton(
        0.8 + R() * 0.42,
        () =>
        S.kasten('eiche', x0 + i * b + 0.0003, x0 + (i + 1) * b - 0.0003, y0 + (R() - 0.5) * 0.006, y0 + l + (R() - 0.5) * 0.006, z, z + d + (R() - 0.5) * 0.0012, { k: 0, lang: 'y' }) // prettier-ignore
      );
    for (let i = 1; i < n; i++)
      if (R() < 0.7) {
        const y = y0 + 0.02 + R() * 0.2;
        S.kasten('creme', x0 + i * b - 0.0016, x0 + i * b + 0.0016, y, y + 0.03 + R() * 0.07, z + d, z + d + 0.0018, {
          k: 0,
        });
      }
  }

  // ---------------------------------------------------------------- the glue table ----------------------------------------------------------------
  function leimtisch(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      z = 0.86,
      n = round(q.zw / 3); // boards at once
    S.teil('Gestell');
    for (const x of [-W + 0.07, W - 0.07])
      for (const y of [-D + 0.07, D - 0.07])
        S.kasten('fichte', x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0, z - 0.04, { k: 0.003, lang: 'z' });
    for (const y of [-D + 0.07, D - 0.07]) {
      S.kasten('fichte', -W + 0.105, W - 0.105, y - 0.02, y + 0.02, z - 0.14, z - 0.04, { k: 0.002, lang: 'x' });
      S.kasten('fichte', -W + 0.105, W - 0.105, y - 0.02, y + 0.02, 0.18, 0.25, { k: 0.002, lang: 'x' });
    }
    for (const x of [-W + 0.07, W - 0.07]) {
      S.kasten('fichte', x - 0.02, x + 0.02, -D + 0.105, D - 0.105, z - 0.14, z - 0.04, { k: 0.002, lang: 'y' });
      S.kasten('fichte', x - 0.02, x + 0.02, -D + 0.105, D - 0.105, 0.18, 0.25, { k: 0.002, lang: 'y' });
    }
    S.kasten('multiplex', -W + 0.05, W - 0.05, -D + 0.05, D - 0.05, 0.25, 0.268, { k: 0, lang: 'x' });
    S.teil('Platte');
    S.kasten('siebdruck', -W, W, -D, D, z - 0.0405, z, { k: 0.003 });
    S.kasten('multiplex', -W - 0.0008, W + 0.0008, -D - 0.0008, D + 0.0008, z - 0.036, z - 0.006, { k: 0 });
    // old glue on the film: it springs off when it is dry
    const R = zufall(round(m.w * 10) + n);
    for (let i = 0; i < 16; i++) {
      const x = (R() * 2 - 1) * (W - 0.1),
        y = (R() * 2 - 1) * (D - 0.08),
        r = 0.006 + R() * 0.016;
      S.zyl('creme', [x, y, z - 0.0008], r, 0.0016, { seg: 8, k: 0 });
    }
    S.teil('Rohlinge');
    // boards under their clamps: two below, one above, wedges of film against sticking
    const breit = 0.5;
    for (let i = 0; i < n; i++) {
      const c = n === 1 ? -0.06 : (i - (n - 1) / 2) * min(0.86, (m.w - 0.5) / max(1, n - 1) || 0.86),
        quer = n > 1 && m.w < 2.2;
      if (quer) {
        // little room: they stand behind each other, each a little turned
        const zz = z + i * 0.0;
        S.in({ t: [-W + 0.42 + ((m.w - 0.9) * i) / max(1, n - 1), 0, 0], r: ['z', 90] }, () =>
          satz(S, 0, -0.15, zz, i)
        );
      } else satz(S, c, -0.15, z, i);
    }
    function satz(S_, x, y, z_, i) {
      leisten(S_, x - breit / 2, y, z_ + 0.036, 100 + i * 7);
      for (const v of [0.05, 0.25]) zwinge(S_, x - breit / 2, x + breit / 2, y + v, z_ + 0.034);
      zwinge(S_, x - breit / 2, x + breit / 2, y + 0.15, z_ + 0.036 + 0.037, { auf: -1 });
    }
    S.teil('Leim und Pinsel');
    const xf = W - 0.13;
    leimflasche(S, xf, D - 0.13, z, 0.22);
    pinsel(S, [xf - 0.24, D - 0.09, z], 12);
    S.dreh('kunstblau', [xf - 0.12, D - 0.12, z], [[0, 0.004], [0.042, 0], [0.055, 0.045], [0.052, 0.045], [0.04, 0.008], [0, 0.01]], { seg: 16 }); // prettier-ignore
    S.bild('liste', [xf - 0.01, -D + 0.14, z + 0.0008], 0.13, 0.18, { n: 'o', staub: 0 });
    // clamps wait on the shelf, a canister of glue
    S.teil('Zwingen im Fach');
    for (let i = 0; i < min(5, 2 + n); i++)
      zwinge(S, -W + 0.2, -W + 0.2 + min(0.6, m.w - 0.72), -D + 0.16 + i * 0.06, 0.304);
    S.kasten('kanister', W - 0.33, W - 0.13, -0.09, 0.09, 0.268, 0.5, { k: 0.02 });
    S.zyl('kunstrot', [W - 0.28, 0, 0.5], 0.024, 0.02, { seg: 14 });
    S.bild('leim', [W - 0.23, 0.0908, 0.38], 0.125, 0.084);
    return { cols: [[-W, W, -D, D, 0, z]] };
  }

  // ---------------------------------------------------------------- the workbench ----------------------------------------------------------------
  function hobelbank(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      z = 0.86,
      yk = -D + 0.17; // before the tray
    S.teil('Gestell');
    for (const x of [-W + 0.3, W - 0.34]) {
      S.kasten('buche', x - 0.045, x + 0.045, -D + 0.05, D - 0.1, 0, 0.075, { k: 0.006, lang: 'y' });
      S.kasten('buche', x - 0.045, x + 0.045, -D + 0.08, D - 0.12, z - 0.17, z - 0.09, { k: 0.004, lang: 'y' });
      for (const y of [-D + 0.13, D - 0.18])
        S.kasten('buche', x - 0.04, x + 0.04, y - 0.045, y + 0.045, 0.075, z - 0.17, { k: 0.005, lang: 'z' });
      for (const y of [-D + 0.13, D - 0.18]) S.schraube([x + 0.04, y, 0.3], 'x', 0.013, 0.01);
    }
    for (const y of [-D + 0.13, D - 0.18])
      S.kasten('buche', -W + 0.34, W - 0.38, y - 0.02, y + 0.02, 0.23, 0.37, { k: 0.004, lang: 'x' });
    // two drawers between the feet
    S.teil('Schubladen');
    const a = -W + 0.34, // (v25-sinn: from foot to foot, they hung 2 cm beside them)
      b = W - 0.38,
      mi = (a + b) / 2;
    S.kasten('fichte', a, b, -D + 0.14, D - 0.21, 0.4, 0.62, { k: 0, lang: 'x' });
    for (const [u, v] of [
      [a + 0.01, mi - 0.006],
      [mi + 0.006, b - 0.01],
    ]) {
      S.kasten('buche', u, v, D - 0.21, D - 0.19, 0.415, 0.605, { k: 0.003, lang: 'x' });
      S.dreh('messing', [(u + v) / 2, D - 0.19, 0.52], [[0.008, 0], [0.007, 0.012], [0.016, 0.02], [0.012, 0.028], [0, 0.03]], { ax: 'y', seg: 12 }); // prettier-ignore
    }
    S.teil('Platte');
    S.kasten('buche', -W + 0.02, W - 0.2, yk, D - 0.06, z - 0.09, z, { k: 0.004, lang: 'x' });
    // the tray at the back for what one lays down
    S.kasten('buche', -W + 0.02, W - 0.02, -D, -D + 0.028, z - 0.09, z, { k: 0.003, lang: 'x' });
    S.kasten('fichte', -W + 0.022, W - 0.022, -D + 0.024, yk + 0.004, z - 0.075, z - 0.058, { k: 0, lang: 'x' });
    for (const x of [-W + 0.02, W - 0.048])
      S.kasten('buche', x + 0.001, x + 0.027, -D + 0.026, yk + 0.002, z - 0.089, z - 0.001, { k: 0, lang: 'y' });
    // holes for the dogs, two of them up
    for (let i = 0; i < 9; i++) {
      const x = -W + 0.32 + (i * (m.w - 0.66)) / 8;
      S.kasten('schwarz', x - 0.011, x + 0.011, D - 0.13, D - 0.108, z + 0.0002, z + 0.0008, { k: 0 });
    }
    S.teil('Vorderzange');
    const xv = -W + 0.24;
    S.kasten('buche', xv - 0.2, xv + 0.2, D - 0.045, D + 0.005, z - 0.17, z - 0.002, { k: 0.007, lang: 'x' });
    S.zyl('blank', [xv, D - 0.3, z - 0.1], 0.0135, 0.31, { ax: 'y', seg: 10 });
    for (const x of [-0.13, 0.13]) S.zyl('blank', [xv + x, D - 0.3, z - 0.1], 0.0095, 0.262, { ax: 'y', seg: 8 });
    S.dreh('schwarz', [xv, D + 0.005, z - 0.1], [[0.034, 0], [0.034, 0.008], [0.024, 0.014], [0.022, 0.045], [0, 0.047]], { ax: 'y', seg: 14 }); // prettier-ignore
    S.griff('buche', [xv - 0.11, D + 0.035, z - 0.145], [xv + 0.11, D + 0.035, z - 0.055], 0.0115);
    S.teil('Hinterzange');
    const xh = W - 0.19;
    S.kasten('buche', xh, W - 0.02, yk + 0.02, D - 0.06, z - 0.12, z, { k: 0.006, lang: 'y' });
    S.kasten('buche', xh - 0.012, W - 0.02, D - 0.06, D - 0.02, z - 0.12, z, { k: 0.004, lang: 'x' });
    S.dreh('schwarz', [W - 0.02, D - 0.12, z - 0.06], [[0.03, 0], [0.03, 0.007], [0.02, 0.012], [0.019, 0.04], [0, 0.042]], { ax: 'x', seg: 14 }); // prettier-ignore
    S.griff('buche', [W + 0.008, D - 0.22, z - 0.1], [W + 0.008, D - 0.02, z - 0.02], 0.0105);
    S.kasten('stahl', xh + 0.04, xh + 0.058, D - 0.128, D - 0.11, z - 0.02, z + 0.026, { k: 0.002 });
    S.kasten('stahl', xh - 0.6, xh - 0.582, D - 0.128, D - 0.11, z - 0.02, z + 0.026, { k: 0.002 });
    // a board held between the dogs, half oiled: a tin, a rag
    S.teil('Brett in Arbeit');
    const xb = xh - 0.58;
    brett(S, xb + 0.0, xb + 0.5, D - 0.36, D - 0.08, z + 0.0004);
    S.kasten('klar', xb + 0.01, xb + 0.3, D - 0.35, D - 0.09, z + 0.0362, z + 0.0368, { k: 0 });
    // the groove for the juice round its edge
    const g = z + 0.0366;
    for (const [u0, u1, v0, v1] of [
      [xb + 0.02, xb + 0.48, D - 0.342, D - 0.334],
      [xb + 0.02, xb + 0.48, D - 0.106, D - 0.098],
      [xb + 0.02, xb + 0.028, D - 0.334, D - 0.106],
      [xb + 0.472, xb + 0.48, D - 0.334, D - 0.106],
    ])
      S.kasten('spandunkel', u0, u1, v0, v1, g - 0.0006, g, { k: 0 });
    S.zyl('zink', [xb - 0.14, D - 0.2, z], 0.042, 0.105, { seg: 18, k: 0.003 });
    S.zyl('zink', [xb - 0.14, D - 0.2, z + 0.105], 0.016, 0.014, { seg: 12 });
    S.bild('oel', [xb - 0.14, D - 0.2 + 0.0425, z + 0.055], 0.066, 0.036);
    S.haufen([xb - 0.02, D - 0.24, z], 0.075, 0.022, { seg: 12, saat: 131, sx: 1.2, sy: 0.8 });
    // the orbital sander on its side, its hose; plane and brush in the tray
    S.teil('Werkzeug');
    S.in({ t: [-0.02, -0.02, z] }, () => {
      S.zyl('schleifhell', [0, 0, 0.0], 0.0625, 0.007, { seg: 22, k: 0 });
      S.zyl('gummi', [0, 0, 0.007], 0.0615, 0.012, { seg: 22, k: 0.003 });
      S.dreh('kunst', [0, 0, 0.019], [[0.046, 0], [0.05, 0.012], [0.044, 0.045], [0.032, 0.062], [0.034, 0.09], [0.043, 0.11], [0.03, 0.128], [0, 0.132]], { seg: 18 }); // prettier-ignore
      S.kasten('kunstrot', -0.012, 0.012, 0.03, 0.042, 0.09, 0.1, { k: 0.002 });
      S.rohr(
        'kunst',
        [
          [-0.03, 0, 0.04],
          [-0.09, 0, 0.045],
        ],
        0.0165,
        { seg: 12 }
      );
      S.dreh('tuchgrau', [-0.09, 0, 0.045], [[0.018, 0], [0.036, 0.02], [0.038, 0.08], [0.02, 0.1], [0, 0.102]], { ax: [-1, 0, 0], seg: 14 }); // prettier-ignore
      S.kabel([[0.02, -0.03, 0.12], [0.08, -0.08, 0.1], [0.14, -0.13, 0.01], [0.2, -0.24, -0.05]]); // prettier-ignore
    });
    S.in({ t: [-0.36, -D + 0.1, z - 0.058], r: ['z', 6] }, () => {
      // a wooden plane with its horn
      S.kasten('buche', -0.12, 0.12, -0.03, 0.03, 0, 0.062, { k: 0.006, lang: 'x' });
      S.dreh('buche', [-0.075, 0, 0.055], [[0.018, 0], [0.015, 0.03], [0.02, 0.06], [0.012, 0.075], [0, 0.077]], { ax: [-0.35, 0, 1], seg: 10 }); // prettier-ignore
      S.in({ t: [0.01, 0, 0.05], r: ['y', 42] }, () => {
        S.kasten('blank', -0.003, 0.003, -0.022, 0.022, -0.03, 0.11, { k: 0 });
        S.kasten('buche', 0.004, 0.02, -0.02, 0.02, -0.01, 0.07, { k: 0.002, lang: 'z' });
      });
    });
    S.in({ t: [0.12, -D + 0.09, z - 0.058], r: ['z', -8] }, () => {
      S.kasten('buche', -0.14, 0.14, -0.012, 0.012, 0.045, 0.065, { k: 0.005, lang: 'x' });
      S.kasten('spandunkel', -0.02, 0.135, -0.01, 0.01, 0, 0.045, { k: 0 });
    });
    for (let i = 0; i < 3; i++)
      S.in({ t: [0.42 + i * 0.045, -D + 0.1, z - 0.045], r: ['z', 80 + i * 6] }, () => {
        S.griff('buche', [-0.12, 0, 0], [0.0, 0, 0], 0.0125);
        S.kasten('blank', 0.0, 0.11, -0.004 - i * 0.003, 0.004 + i * 0.003, -0.002, 0.002, { k: 0 });
      });
    S.teil('Späne');
    S.spaene([0, 0, z], [W - 0.25, 0.14], 60, { saat: 132, gross: 0.012 });
    S.haufen([xv + 0.4, D + 0.02, 0], 0.22, 0.03, { sx: 1.3, sy: 0.6, seg: 16, saat: 133 });
    S.spaene([0, 0.2, 0], [W, 0.45], 70, { saat: 134, gross: 0.022 });
    return { cols: [[-W, W, -D, D, 0, z]] };
  }

  // ---------------------------------------------------------------- the press ----------------------------------------------------------------
  function presse(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      H = m.h,
      n = q.l > 2 ? 5 : 3, // frames
      st = 'blaugrau';
    S.teil('Rahmen');
    const xs = Array.from({ length: n }, (_, i) => -W + 0.14 + (i * (m.w - 0.28)) / (n - 1));
    // leaning back a little so that the strips stay where they are
    const neig = 8;
    S.in({ t: [0, -0.02, 0.24], r: ['x', neig] }, () => {
      for (const x of xs) {
        S.kasten(st, x - 0.03, x + 0.03, -0.09, -0.03, 0, H - 0.32, { k: 0.004 });
        S.kasten(st, x - 0.03, x + 0.03, 0.1, 0.16, 0, H - 0.32, { k: 0.004 });
        for (const z of [0, H - 0.38]) S.kasten(st, x - 0.028, x + 0.028, -0.03, 0.1, z, z + 0.06, { k: 0.002 });
      }
      S.kasten(st, -W + 0.06, W - 0.06, -0.12, -0.09, H - 0.44, H - 0.38, { k: 0.003 });
      S.kasten(st, -W + 0.06, W - 0.06, -0.12, -0.09, 0.02, 0.08, { k: 0.003 });
      // boards in it, side by side and one above the other, strips of film between
      const k = q.l > 2 ? 4 : 2;
      for (let i = 0; i < k; i++)
        for (let j = 0; j < 2; j++) {
          const x = -((k - 1) * 0.56) / 2 + i * 0.56,
            z = 0.075 + j * 0.53,
            R = zufall(200 + i * 5 + j);
          for (let p = 0; p < 20; p++)
            S.ton(0.8 + R() * 0.42, () => S.kasten('eiche', x - 0.15 + (R() - 0.5) * 0.005, x + 0.15 + (R() - 0.5) * 0.005, 0.0, 0.035, z + p * 0.025, z + (p + 1) * 0.025 - 0.0004, { k: 0, lang: 'x' })); // prettier-ignore
        }
      for (const z of [0.06, 0.59, 1.12])
        S.kasten('stahl', -W + 0.08, W - 0.08, -0.005, 0.04, z - 0.014, z + (z > 1 ? 0.02 : 0.0), { k: 0.002 });
      // pressure from above: spindles, or cylinders with their hose
      for (const x of xs) {
        if (q.hyd) {
          S.zyl(st, [x, 0.018, 1.2], 0.03, H - 0.44 - 1.2, { seg: 16, k: 0.004 });
          S.zyl('chrom', [x, 0.018, 1.14], 0.015, 0.07, { seg: 12 });
          S.zyl('messing', [x, 0.045, 1.24], 0.007, 0.02, { ax: 'y', seg: 8 });
        } else {
          S.zyl('blank', [x, 0.018, 1.15], 0.0125, H - 0.32 - 1.15 + 0.09, { seg: 10 });
          S.kasten('schwarz', x - 0.026, x + 0.026, -0.01, 0.046, H - 0.42, H - 0.38, { k: 0.003 });
          S.schraube([x, 0.018, H - 0.32 + 0.085], 'z', 0.017, 0.014);
        }
        S.zyl('schwarz', [x, 0.018, 1.135], 0.026, 0.014, { seg: 14 });
        // one from the front keeps them level
        S.kasten('gelb', x - 0.022, x + 0.022, 0.04, 0.05, 0.12, 1.08, { k: 0.002 });
        for (const z of [0.35, 0.85]) {
          S.zyl('blank', [x, 0.05, z], 0.009, 0.16, { ax: 'y', seg: 8 });
          S.rohr(
            'chrom',
            [
              [x - 0.05, 0.2, z],
              [x + 0.05, 0.2, z],
            ],
            0.005,
            { seg: 6 }
          );
        }
      }
      if (q.hyd) S.rohr('gummi', [[xs[0], 0.065, 1.24], ...xs.slice(1).flatMap((x, i) => [[(x + xs[i]) / 2, 0.07, 1.19], [x, 0.065, 1.24]])], 0.006, { biege: 0.1, seg: 6 }); // prettier-ignore
    });
    S.teil('Füße');
    for (const x of [xs[0], xs[n - 1]]) {
      S.kasten('dunkel', x - 0.035, x + 0.035, -D, D - 0.02, 0.03, 0.1, { k: 0.004 });
      for (const y of [-D + 0.05, D - 0.07]) S.zyl('gummi', [x, y, 0], 0.034, 0.03, { seg: 12, k: 0.004 });
      S.kasten('dunkel', x - 0.03, x + 0.03, -0.1, 0.12, 0.1, 0.25, { k: 0.003 });
      S.profil('dunkel', 'x', x - 0.005, x + 0.005, [[-D + 0.05, 0.1], [-0.1, 0.1], [-0.24, 0.62]], { k: 0 }); // prettier-ignore
    }
    S.kasten('dunkel', xs[0], xs[n - 1], -0.03, 0.03, 0.04, 0.09, { k: 0 });
    if (q.hyd) {
      S.teil('Handpumpe');
      const x = W - 0.18;
      S.kasten('gelb', x - 0.06, x + 0.06, D - 0.2, D - 0.04, 0.1, 0.2, { k: 0.01 });
      S.zyl('gelb', [x, D - 0.18, 0.225], 0.03, 0.22, { ax: [-1, 0, 0], seg: 14 });
      S.rohr('stahl', [[x + 0.04, D - 0.12, 0.2], [x + 0.05, D - 0.1, 0.55]], 0.0095, { seg: 8 }); // prettier-ignore
      S.zyl('gummi', [x + 0.0475, D - 0.105, 0.45], 0.014, 0.11, { ax: [0.03, 0.057, 1], seg: 10, k: 0.004 });
      S.zyl('schwarz', [x - 0.03, D - 0.1, 0.26], 0.034, 0.02, { ax: 'y', seg: 18 });
      S.bild('uhr', [x - 0.03, D - 0.0795, 0.26], 0.062, 0.062, { rund: true });
      S.kabel([[x, D - 0.2, 0.18], [x + 0.06, D - 0.3, 0.3], [xs[n - 1] + 0.03, 0.1, 0.8], [xs[n - 1], -0.1, 1.3]], { st: 'gummi', r: 0.006 }); // prettier-ignore
    } else {
      // the ratchet hangs on a hook at the last post
      S.teil('Schlüssel');
      S.in({ t: [0, -0.02, 0.24], r: ['x', neig] }, () => {
        const x = xs[n - 1] + 0.05;
        S.rohr('chrom', [[x, 0.13, 0.98], [x, 0.13, 0.6]], 0.0085, { seg: 8 }); // prettier-ignore
        S.zyl('chrom', [x - 0.012, 0.13, 0.98], 0.018, 0.034, { ax: 'x', seg: 12 });
        S.zyl('gummi', [x, 0.13, 0.6], 0.0135, 0.11, { seg: 10, k: 0.003 });
        for (const z of [0.93, 0.74]) S.kasten('schwarz', x - 0.02, x + 0.014, 0.117, 0.143, z, z + 0.008, { k: 0 });
      });
    }
    leimflasche(S, -W + 0.3, D - 0.12, 0.0, 0.22);
    return { cols: [[-W, W, -0.3, 0.25, 0, H], [-W + 0.08, W - 0.08, -D, D, 0, 0.12]] }; // prettier-ignore
  }

  // ---------------------------------------------------------------- racks ----------------------------------------------------------------
  // a plank as the saw left it: a waney edge now and then
  function bohle(S, x0, x1, y0, y1, z, d, st, R) {
    S.ton(0.82 + R() * 0.36, () => S.kasten(st, x0, x1, y0, y1, z, z + d, { k: 0, lang: 'x' }));
    if (R() < 0.45)
      S.kasten('rinde', x0 + 0.01, x1 - 0.01, y1 - 0.0005, y1 + 0.004, z + 0.002, z + d * 0.7, { k: 0, lang: 'x' });
    for (const s of [-1, 1])
      S.flaeche('brettstirn', 'x', s < 0 ? x0 - 0.0006 : x1 + 0.0006, [[y0, z], [y1, z], [y1, z + d], [y0, z + d]], [y0, y0 + max(0.13, y1 - y0), z, z + max(0.04, d)], s, { ton: 0.85 + R() * 0.3 }); // prettier-ignore
  }
  function kragarm(S, q, m) {
    const W = m.w / 2,
      n = max(2, round(m.w)),
      st = 'blaugrau',
      R = zufall(round(m.w * 7) + (q.zwei ? 3 : 1)),
      y0 = q.zwei ? 0 : -m.d / 2 + 0.05,
      xs = Array.from({ length: n }, (_, i) => -W + 0.18 + (i * (m.w - 0.36)) / (n - 1)),
      T = q.zwei ? m.d / 2 : m.d - 0.1, // how far the arms reach
      zs = [0.34, 0.72, 1.1, 1.48, 1.86];
    S.teil('Ständer');
    for (const x of xs) {
      // an I-beam: web and two flanges
      S.kasten(st, x - 0.004, x + 0.004, y0 - 0.04, y0 + 0.04, 0.08, m.h, { k: 0 });
      for (const y of [-0.045, 0.04]) S.kasten(st, x - 0.036, x + 0.036, y0 + y, y0 + y + 0.006, 0.08, m.h, { k: 0 });
      S.kasten(st, x - 0.036, x + 0.036, q.zwei ? -T : y0 - 0.05, y0 + T, 0.0, 0.08, { k: 0.003 });
      S.kasten('kunst', x - 0.034, x + 0.034, y0 - 0.043, y0 + 0.044, m.h, m.h + 0.004, { k: 0 });
    }
    for (const z of [0.55, 1.68]) S.kasten(st, xs[0], xs[n - 1], y0 - 0.052, y0 - 0.046, z - 0.03, z + 0.03, { k: 0 });
    S.rohr(
      'zink',
      [
        [xs[0], y0 - 0.055, 0.6],
        [xs[1], y0 - 0.055, 1.62],
      ],
      0.006,
      { seg: 5 }
    );
    S.rohr(
      'zink',
      [
        [xs[1], y0 - 0.055, 0.6],
        [xs[0], y0 - 0.055, 1.62],
      ],
      0.006,
      { seg: 5 }
    );
    S.teil('Arme');
    const seiten = q.zwei ? [1, -1] : [1];
    for (const s of seiten)
      for (const z of zs)
        for (const x of xs) {
          // an arm rises a little to its end, a red cap on it
          S.profil(st, 'x', x - 0.018, x + 0.018, [[y0 + s * 0.045, z - 0.075], [y0 + s * 0.045, z - 0.01], [y0 + s * (T - 0.02), z], [y0 + s * (T - 0.02), z - 0.032]], { k: 0 }); // prettier-ignore
          S.kasten('kunstrot', x - 0.02, x + 0.02, y0 + s * (T - 0.022), y0 + s * (T - 0.002), z - 0.035, z + 0.028, {
            k: 0.002,
          });
        }
    S.teil('Bretter');
    for (const [si, s] of seiten.entries())
      zs.forEach((z, e) => {
        // oak below, thick; spruce and leftovers above
        const st2 = e < 3 ? 'eiche' : 'fichte',
          d = [0.055, 0.045, 0.034, 0.026, 0.024][e],
          reihen = e === 4 ? 1 : 2,
          lagen = e < 2 ? 2 : 3;
        for (let k = 0; k < lagen; k++) {
          let y = 0.075;
          for (let j = 0; j < reihen; j++) {
            const b = min(T - 0.06 - y, 0.16 + R() * 0.12);
            if (b < 0.08) break;
            const l = m.w * (0.72 + R() * 0.24),
              x = (R() - 0.5) * (m.w - l) * 0.8,
              zz = z + 0.002 + k * (d + 0.0008),
              a = s > 0 ? y0 + y : y0 - y - b;
            if (k === lagen - 1 && R() < 0.25) break;
            bohle(S, x - l / 2, x + l / 2, a, a + b, zz, d, st2, R);
            y += b + 0.008 + R() * 0.012;
          }
        }
        if (!si && e === 2) S.bild('zettel', [xs[0] + 0.0, y0 + T + 0.0005 - 0.001, z - 0.004], 0.09, 0.06);
      });
    S.teil('Späne');
    S.spaene([0, y0 + T * 0.5, 0], [W, 0.3], 24, { saat: 141 });
    return { cols: [[-W, W, q.zwei ? -m.d / 2 : -m.d / 2, m.d / 2, 0, m.h]] };
  }
  function plattenwagen(S, m) {
    const W = m.w / 2,
      D = m.d / 2,
      R = zufall(17);
    S.teil('Rollen');
    for (const x of [-W + 0.09, W - 0.09])
      for (const y of [-D + 0.08, D - 0.08]) S.rolle(x, y, 0.13, x > 0 ? 25 : 0, x > 0 && y > 0);
    S.teil('Wagen');
    for (const y of [-D + 0.05, D - 0.05]) S.kasten('blaugrau', -W, W, y - 0.02, y + 0.02, 0.13, 0.17, { k: 0.003 });
    for (const x of [-W + 0.02, 0, W - 0.02])
      S.kasten('blaugrau', x - 0.02, x + 0.02, -D + 0.07, D - 0.07, 0.13, 0.17, { k: 0 });
    for (const y of [-0.2, 0.2]) S.kasten('fichte', -W, W, y - 0.05, y + 0.05, 0.17, 0.19, { k: 0.002, lang: 'x' });
    // the leaning frame in the middle
    const h = m.h;
    for (const x of [-W + 0.04, W - 0.04])
      for (const s of [-1, 1]) S.profil('blaugrau', 'x', x - 0.018, x + 0.018, [[s * 0.13, 0.17], [s * 0.17, 0.17], [s * 0.04, h - 0.03], [0, h - 0.03]], { k: 0.002 }); // prettier-ignore
    S.rohr(
      'blaugrau',
      [
        [-W + 0.04, 0, h - 0.02],
        [W - 0.04, 0, h - 0.02],
      ],
      0.0165,
      { seg: 10 }
    );
    S.teil('Platten');
    // sheets lean on both sides
    for (const s of [-1, 1]) {
      let y = 0.012;
      for (let i = 0; i < (s > 0 ? 4 : 2); i++) {
        const d = [0.018, 0.012, 0.021, 0.015][i],
          l = 2 * W * (0.72 + R() * 0.26),
          hh = 0.74 + R() * 0.26,
          x = (R() - 0.5) * 0.1,
          st = ['multiplex', 'siebdruck', 'multiplex', 'fichte'][(i + (s < 0 ? 1 : 0)) % 4];
        S.in({ t: [x, s * 0.185, 0.192], r: ['x', s * 8.6] }, () => {
          S.kasten(st, -l / 2, l / 2, s * y, s * (y + d), 0, hh, { k: 0, lang: 'x' });
          if (st === 'siebdruck') S.kasten('multiplex', -l / 2 - 0.0006, l / 2 + 0.0006, s * (y + 0.002), s * (y + d - 0.002), 0, hh + 0.0006, { k: 0, lang: 'x' }); // prettier-ignore
        });
        y += d + 0.003;
      }
    }
    return { cols: [[-W, W, -D, D, 0, m.h]] };
  }

  // ---- boards drying after the oil ----
  function trockenregal(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      n = q.boeden,
      st = 'zink',
      z0 = 0.2,
      dz = (m.h - 0.12 - z0) / (n - 1),
      R = zufall(n);
    S.teil('Rahmen');
    for (const x of [-W + 0.02, W - 0.02])
      for (const y of [-D + 0.03, D - 0.03]) {
        S.kasten(st, x - 0.0125, x + 0.0125, y - 0.0125, y + 0.0125, 0.12, m.h, { k: 0.002 });
        S.kasten('kunst', x - 0.013, x + 0.013, y - 0.013, y + 0.013, m.h, m.h + 0.004, { k: 0 });
        S.rolle(x, y, 0.12, x > 0 ? 30 : -10, y > 0);
      }
    for (const z of [0.125, m.h - 0.03]) {
      for (const y of [-D + 0.03, D - 0.03])
        S.kasten(st, -W + 0.03, W - 0.03, y - 0.0125, y + 0.0125, z, z + 0.025, { k: 0 });
      for (const x of [-W + 0.02, W - 0.02])
        S.kasten(st, x - 0.0125, x + 0.0125, -D + 0.04, D - 0.04, z, z + 0.025, { k: 0 });
    }
    S.rohr('kunst', [[W + 0.0, -D + 0.05, m.h - 0.35], [W + 0.05, -D + 0.05, m.h - 0.35], [W + 0.05, D - 0.05, m.h - 0.35], [W + 0.0, D - 0.05, m.h - 0.35]], 0.0125, { biege: 0.04 }); // prettier-ignore
    S.teil('Leisten');
    for (let i = 0; i < n; i++) {
      const z = z0 + i * dz;
      for (const x of [-W + 0.02, W - 0.02])
        S.kasten(st, x - 0.014, x + 0.014, -D + 0.04, D - 0.04, z - 0.022, z - 0.016, { k: 0 });
      // slats on edge: the board touches two lines only
      for (const y of [-0.1, 0.1]) S.profil('fichte', 'x', -W + 0.02, W - 0.02, [[y - 0.012, z - 0.016], [y + 0.012, z - 0.016], [y + 0.003, z], [y - 0.003, z]], { k: 0 }); // prettier-ignore
    }
    S.teil('Bretter');
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        if ((i * 2 + (s > 0 ? 1 : 0)) % 11 === 7) continue; // one is out
        const z = z0 + i * dz,
          x = s * 0.265 + (R() - 0.5) * 0.012,
          y = (R() - 0.5) * 0.02;
        S.ton(0.78 + R() * 0.3, () => {
          S.kasten('eiche', x - 0.25, x + 0.25, y - 0.15, y + 0.15, z + 0.0004, z + 0.0354, { k: 0.003 });
          S.flaeche('stirnbrett', 'z', z + 0.0359, [[x - 0.247, y - 0.147], [x + 0.247, y - 0.147], [x + 0.247, y + 0.147], [x - 0.247, y + 0.147]], [x - 0.25, x + 0.25, y - 0.15, y + 0.15], 1); // prettier-ignore
        });
      }
    return { cols: [[-W, W, -D, D, 0, m.h]] };
  }

  // ---------------------------------------------------------------- packing ----------------------------------------------------------------
  function karton(S, x, y, z, b, t, h, w = 0, zu = true) {
    S.in({ t: [x, y, z], r: ['z', w] }, () => {
      S.kasten('pappe', -b / 2, b / 2, -t / 2, t / 2, 0, h, { k: 0.0015, ohne: zu ? '' : '+z' });
      S.kasten(
        'papier',
        -b / 2 - 0.0006,
        b / 2 + 0.0006,
        -0.026,
        0.026,
        zu ? h * 0.7 : h * 0.8,
        h + (zu ? 0.0008 : -0.02),
        { k: 0 }
      );
      S.bild('etikett', [b * 0.16, t / 2 + 0.0008, h * 0.45], min(0.12, b * 0.4), min(0.05, h * 0.6));
      if (!zu) for (const s of [-1, 1]) S.in({ t: [0, (s * t) / 2, h], r: ['x', -s * 38] }, () => S.kasten('pappe', -b / 2, b / 2, -0.0015, 0.0015, 0, t * 0.42, { k: 0 })); // prettier-ignore
    });
  }
  function packtisch(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      z = 0.9;
    S.teil('Gestell');
    gestell(S, -W + 0.02, W - 0.02, -D + 0.02, D - 0.04, z - 0.035, { hoehen: [0.2, z - 0.09] });
    S.kasten('multiplex', -W + 0.03, W - 0.03, -D + 0.04, D - 0.06, 0.24, 0.255, { k: 0, lang: 'x' });
    S.teil('Platte');
    S.kasten('multiplex', -W, W, -D, D, z - 0.035, z, { k: 0.004, lang: 'x' });
    S.kasten('gummi', -W + 0.28, W - 0.52, -D + 0.24, D - 0.05, z, z + 0.004, { k: 0.001 }); // a mat one cuts on
    // posts at the back carry a shelf and the light
    S.teil('Aufsatz');
    for (const x of [-W + 0.04, W - 0.04])
      S.kasten('blaugrau', x - 0.018, x + 0.018, -D + 0.02, -D + 0.056, z, m.h, { k: 0.003 });
    S.kasten('blaugrau', -W + 0.04, W - 0.04, -D + 0.022, -D + 0.054, m.h - 0.05, m.h - 0.01, { k: 0 });
    S.kasten('multiplex', -W + 0.02, W - 0.02, -D, -D + 0.32, 1.45, 1.468, { k: 0.002, lang: 'x' });
    for (const x of [-W + 0.04, W - 0.04]) S.profil('blaugrau', 'x', x - 0.004, x + 0.004, [[-D + 0.056, 1.45], [-D + 0.3, 1.45], [-D + 0.056, 1.28]], { k: 0 }); // prettier-ignore
    S.kasten('kunstweiss', -0.42, 0.42, -D + 0.06, -D + 0.13, m.h - 0.05, m.h - 0.025, { k: 0.003 });
    S.kasten('lampewarm', -0.4, 0.4, -D + 0.07, -D + 0.12, m.h - 0.053, m.h - 0.05, { k: 0 });
    // the roll of paper on its bar, a strip pulled out
    S.teil('Papierrolle');
    const xr = -W + 0.36;
    S.zyl('zink', [xr - 0.32, -D + 0.17, z + 0.17], 0.0095, 0.64, { ax: 'x', seg: 8 });
    for (const s of [-1, 1]) S.profil('blaugrau', 'x', xr + s * 0.3 - 0.003, xr + s * 0.3 + 0.003, [[-D + 0.05, z], [-D + 0.29, z], [-D + 0.19, z + 0.19], [-D + 0.15, z + 0.19]], { k: 0 }); // prettier-ignore
    S.zyl('papier', [xr - 0.25, -D + 0.17, z + 0.17], 0.088, 0.5, { ax: 'x', seg: 24, k: 0 });
    S.zyl('pappe', [xr - 0.2505, -D + 0.17, z + 0.17], 0.034, 0.501, { ax: 'x', seg: 14, k: 0 });
    S.profil('papier', 'x', xr - 0.25, xr + 0.25, [[-D + 0.258, z + 0.17], [-D + 0.257, z + 0.17], [-D + 0.3, z + 0.02], [-D + 0.38, z + 0.0056], [D - 0.1, z + 0.0052], [D - 0.1, z + 0.006], [-D + 0.38, z + 0.0066], [-D + 0.303, z + 0.021]], { k: 0 }); // prettier-ignore
    // a finished board on the paper, cartons
    S.teil('Brett und Kartons');
    S.in({ t: [xr + 0.03, D - 0.27, z + 0.0068], r: ['z', 4] }, () => brett(S, -0.2, 0.2, -0.13, 0.13, 0));
    karton(S, W - 0.27, D - 0.28, z, 0.46, 0.34, 0.1, -6, false);
    for (let i = 0; i < 4; i++) karton(S, W - 0.32, -0.02, 0.255 + i * 0.085, 0.5, 0.36, 0.083, (i % 2 ? 2 : -3) + i);
    for (let i = 0; i < 3; i++)
      karton(S, -W + 0.4 + i * 0.02, -D + 0.17, 1.468 + i * 0.082, 0.42, 0.27, 0.08, i * 3 - 3);
    // flat cartons stand below
    for (let i = 0; i < 7; i++) S.in({ t: [-W + 0.14 + i * 0.016, 0, 0.256], r: ['y', 5 + i * 0.6] }, () => S.kasten('pappe', 0, 0.006, -0.26, 0.26, 0, 0.42 + (i % 3) * 0.05, { k: 0 })); // prettier-ignore
    // tape, knife, labels, a small scale
    S.teil('Kleinzeug');
    const xk = W - 0.62;
    S.in({ t: [xk + 0.1, -D + 0.34, z], r: ['z', 20] }, () => {
      S.kasten('kunstblau', -0.1, 0.09, -0.02, 0.02, 0, 0.02, { k: 0.005 });
      S.zyl('papier', [0.03, -0.024, 0.062], 0.048, 0.048, { ax: 'y', seg: 18, k: 0 });
      S.zyl('kunst', [0.03, -0.0245, 0.062], 0.026, 0.049, { ax: 'y', seg: 12, k: 0 });
      S.kasten('blank', -0.1, -0.094, -0.022, 0.022, 0.02, 0.045, { k: 0 });
    });
    for (let i = 0; i < 3; i++)
      S.zyl('papier', [xk - 0.12 + i * 0.09, -D + 0.14, 1.468], 0.036, 0.05, { seg: 14, k: 0 });
    S.zyl('weiss', [xk + 0.17, -D + 0.14, 1.468], 0.03, 0.06, { seg: 14, k: 0 });
    return { cols: [[-W, W, -D, D, 0, z], [-W, W, -D, -D + 0.32, 0.9, m.h]] }; // prettier-ignore
  }

  // ---------------------------------------------------------------- the drying chamber ----------------------------------------------------------------
  function kammer(S, q, m) {
    const W = m.w / 2,
      D = m.d / 2,
      H = m.h,
      t = 0.09,
      hd = H - 0.14; // the walls' top in front; the roof falls to the back
    S.teil('Boden');
    for (const y of [-D + 0.12, D - 0.12])
      S.kasten('altholz', -W + 0.02, W - 0.02, y - 0.05, y + 0.05, 0, 0.1, { k: 0.003, lang: 'x' });
    S.kasten('siebdruck', -W, W, -D, D, 0.1, 0.125, { k: 0.002 });
    S.teil('Wände');
    // boards upright, a hair's gap between them
    const wand = (x0, y0, x1, y1) => {
      const l = hypot(x1 - x0, y1 - y0),
        k = max(3, round(l / 0.14)),
        R = zufall(round(l * 100) + round(x0 * 10));
      for (let i = 0; i < k; i++)
        S.ton(0.86 + R() * 0.24, () => {
          if (y0 === y1) S.kasten('fichte', x0 + (i * l) / k + 0.001, x0 + ((i + 1) * l) / k - 0.001, y0 - t / 2, y0 + t / 2, 0.125, hd - (y0 < 0 ? 0.08 : 0), { k: 0, lang: 'z' }); // prettier-ignore
          else S.kasten('fichte', x0 - t / 2, x0 + t / 2, y0 + (i * l) / k + 0.001, y0 + ((i + 1) * l) / k - 0.001, 0.125, hd - 0.08 + (0.08 * (i + 0.5)) / k, { k: 0, lang: 'z' }); // prettier-ignore
        });
    };
    wand(-W, -D + t / 2, W, -D + t / 2);
    wand(-W + t / 2, -D + t, -W + t / 2, D);
    wand(W - t / 2, -D + t, W - t / 2, D);
    S.kasten('creme', -W + t, W - t, -D + t, -D + t + 0.004, 0.125, hd - 0.09, { k: 0 }); // lined inside
    for (const s of [-1, 1])
      S.kasten('creme', s * (W - t), s * (W - t - 0.004), -D + t, D - 0.04, 0.125, hd - 0.04, { k: 0 });
    S.teil('Dach');
    S.profil('zink', 'x', -W - 0.06, W + 0.06, [[-D - 0.07, hd - 0.085], [D + 0.08, hd + 0.015], [D + 0.08, hd + 0.035], [-D - 0.07, hd - 0.065]], { k: 0.002 }); // prettier-ignore
    S.profil('fichte', 'x', -W - 0.004, W + 0.004, [[-D - 0.004, hd - 0.14], [D + 0.004, hd - 0.055], [D + 0.004, hd + 0.01], [-D - 0.004, hd - 0.081]], { k: 0 }); // prettier-ignore
    // one door shut, one open, so that one sees the stack
    S.teil('Türen');
    const bt = W - t / 2,
      tuer = () => {
        const k = max(3, round(bt / 0.14));
        for (let i = 0; i < k; i++) S.ton(0.88 + ((i * 7) % 5) * 0.045, () => S.kasten('fichte', (i * bt) / k + 0.001, ((i + 1) * bt) / k - 0.001, -0.045, 0, 0.14, hd - 0.07, { k: 0, lang: 'z' })); // prettier-ignore
        for (const z of [0.3, hd - 0.3]) {
          S.kasten('fichte', 0.02, bt - 0.02, 0, 0.022, z - 0.045, z + 0.045, { k: 0.002, lang: 'x' });
          S.kasten('schwarz', -0.02, bt * 0.6, 0.022, 0.027, z - 0.016, z + 0.016, { k: 0 });
        }
        S.kasten('gummi', 0, bt, -0.05, -0.045, 0.14, 0.155, { k: 0 });
      };
    S.in({ t: [-W + t / 2, D + 0.045, 0] }, tuer);
    // (hinged at the right: drawn as the other one and changed over)
    S.in({ t: [W - t / 2, D + 0.045, 0], r: ['z', 104] }, () => S.spiegel(tuer));
    S.kasten('schwarz', -0.06, -0.02, D + 0.045, D + 0.075, 1.0, 1.18, { k: 0.004 });
    // the stack inside: boards on stickers, one above the other
    S.teil('Holzstapel');
    const l = m.w - 2 * t - 0.5,
      x0 = -W + t + 0.12,
      R = zufall(31),
      lagen = max(4, round((hd - 0.62) / 0.075));
    for (let k = 0; k < lagen; k++) {
      const z = 0.2 + k * 0.075;
      for (const x of [x0 + 0.08, x0 + l / 2, x0 + l - 0.08])
        S.kasten('fichte', x - 0.0125, x + 0.0125, -D + 0.18, D - 0.14, k ? z - 0.025 : 0.125, z, { k: 0 }); // (v25-sinn: the first ones from the floor)
      let y = -D + 0.18;
      while (y < D - 0.3) {
        const b = 0.15 + R() * 0.07;
        if (y + b > D - 0.12) break;
        bohle(S, x0 + R() * 0.03, x0 + l - R() * 0.04, y, y + b, z, 0.05, 'eiche', R); // (v25-sinn: planks of 5 cm – between thinner ones the stickers hung in the air)
        y += b + 0.02;
      }
    }
    // the dehumidifier beside it, its hose to the outside; a fan above the stack; the gauge at the door
    S.teil('Entfeuchter');
    const xe = W - t - 0.2;
    S.kasten('kunstweiss', xe - 0.15, xe + 0.13, -D + 0.16, -D + 0.42, 0.14, 0.66, { k: 0.02 });
    S.bild('kamm', [xe - 0.01, -D + 0.4208, 0.5], 0.2, 0.13);
    S.bild('anzeige', [xe - 0.01, -D + 0.4208, 0.61], 0.09, 0.04);
    S.rohr('schlauchhell', [[xe + 0.1, -D + 0.2, 0.2], [W - t, -D + 0.2, 0.19], [W + 0.03, -D + 0.2, 0.17], [W + 0.05, -D + 0.2, 0.03]], 0.0095, { biege: 0.04 }); // prettier-ignore
    S.los('luefter', () => {
      for (let i = 0; i < 5; i++) S.in({ t: [x0 + l * 0.5, -D + t + 0.08, hd - 0.28], r: [['x', 22], ['y', i * 72]] }, () => S.kasten('kunst', 0.02, 0.105, -0.0015, 0.0015, -0.025, 0.025, { k: 0 })); // prettier-ignore
      S.zyl('kunst', [x0 + l * 0.5, -D + t + 0.06, hd - 0.28], 0.028, 0.04, { ax: 'y', seg: 14 });
    });
    S.ring('schwarz', [x0 + l * 0.5, -D + t + 0.08, hd - 0.28], 0.12, 0.007, { ax: 'y', seg: 22, seg2: 5 });
    // v25-sinn: the bracket of the fan at the back wall; gauge and note sit on the door
    S.kasten('schwarz', x0 + l * 0.5 - 0.125, x0 + l * 0.5 + 0.125, -D + t, -D + t + 0.05, hd - 0.286, hd - 0.274, {
      k: 0,
    });
    for (const s of [-1, 1])
      S.kasten('schwarz', x0 + l * 0.5 + s * 0.12 - 0.005, x0 + l * 0.5 + s * 0.12 + 0.005, -D + t, -D + t + 0.085, hd - 0.286, hd - 0.274, { k: 0 }); // prettier-ignore
    S.teil('Anzeige');
    S.kasten('kunstgrau', -W + 0.2, -W + 0.4, D + 0.044, D + 0.1, 1.3, 1.46, { k: 0.008 });
    S.bild('anzeige', [-W + 0.3, D + 0.1008, 1.405], 0.13, 0.055);
    S.bild('zettel', [-W + 0.3, D + 0.0458, 1.58], 0.15, 0.1);
    return { cols: [[-W, W, -D, D + 0.05, 0, H]] };
  }
  return { leimtisch, hobelbank, presse, kragarm, plattenwagen, trockenregal, packtisch, kammer };
})();
