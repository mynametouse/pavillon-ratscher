// ===================== V25 maschinen: what makes wood level and smooth (MODSCHLEIF, pure) =====================
// The drum sander (closed, or open on one side), the wide belt sander, the edge sander. Frame as in gbau/gb_mehr_werkstatt.js, drawn from the front with x to
// the right (the catalogue changes left and right over once). The wood runs from the front (+y) to the back. S: werk/mod_form.js.
import { MODFORM } from './mod_form.js';
export const MODSCHLEIF = (() => {
  const { cos, sin, PI } = Math,
    rund = MODFORM.rund;
  // an end-grain board from above: x0 … x1, y0 … y1, its underside at z
  function brett(S, x0, x1, y0, y1, z, d = 0.035) {
    S.kasten('eiche', x0, x1, y0, y1, z, z + d, { k: 0.0015 });
    S.flaeche('stirnbrett', 'z', z + d + 0.0006, [[x0 + 0.002, y0 + 0.002], [x1 - 0.002, y0 + 0.002], [x1 - 0.002, y1 - 0.002], [x0 + 0.002, y1 - 0.002]], [x0, x1, y0, y1], 1); // prettier-ignore
  }
  // a frame of tubes with a shelf: x0 … x1, y0 … y1, its top at z
  function gestell(S, x0, x1, y0, y1, z, x = {}) {
    const t = x.t || 0.02,
      st = x.st || 'blaugrau';
    for (const a of [x0 + t, x1 - t])
      for (const b of [y0 + t, y1 - t]) {
        S.kasten(st, a - t, a + t, b - t, b + t, 0.06, z, { k: 0.003 });
        S.fuss(a, b, 0.065, 0.032);
      }
    for (const h of x.hoehen || [0.24, z - 0.05]) {
      for (const b of [y0 + t, y1 - t])
        S.kasten(st, x0 + 2 * t, x1 - 2 * t, b - t * 0.8, b + t * 0.8, h, h + 0.04, { k: 0 });
      for (const a of [x0 + t, x1 - t])
        S.kasten(st, a - t * 0.8, a + t * 0.8, y0 + 2 * t, y1 - 2 * t, h, h + 0.04, { k: 0 });
    }
  }

  // ---------------------------------------------------------------- the drum sander ----------------------------------------------------------------
  function trommel(S, q, m) {
    const B = q.breite / 100,
      offen = q.breite === 41,
      // v31: the one that stands in the workshop has two drums one behind the other – the first takes off, the second makes smooth –, two outlets for the dust and hardly
      // any table before and behind it (Falko, 24.12.2026, 14:04; measures and speeds: a dealer's data sheet of such a machine)
      zwei = q.breite === 64,
      TIEF = zwei ? 0.215 : 0.145, // half its hood
      WALZEN = zwei ? [0.085, -0.085] : [0],
      ROLLEN = zwei ? [-0.178, 0, 0.178] : [-0.1, 0.1],
      RW = zwei ? 0.0635 : 0.066,
      W = m.w / 2,
      xc = offen ? -0.2 : -0.07, // the middle of the table
      xl = xc - B / 2 - 0.03,
      xr = xc + B / 2 + 0.03,
      z = 0.86; // where the wood lies
    S.teil('Untergestell');
    gestell(S, -W + 0.06, W - 0.06, -0.27, 0.27, 0.62);
    S.kasten('dunkel', -W + 0.05, W - 0.05, -0.28, 0.28, 0.62, 0.632, { k: 0.002 });
    S.kasten('stahl', -W + 0.09, W - 0.09, -0.24, 0.24, 0.279, 0.285, { k: 0 });
    // rolls of abrasive on the shelf
    for (const [a, b, r, l, g] of [
      [-0.3, 0.05, 0.062, 0.11, 0],
      [-0.16, 0.08, 0.055, 0.11, 1],
      [-0.23, -0.06, 0.06, 0.11, 0],
    ]) {
      S.zyl(g ? 'schleifhell' : 'schleif', [a, b, 0.285], r, l, { seg: 18, k: 0.001 });
      S.zyl('pappe', [a, b, 0.286], r * 0.42, l + 0.0008, { seg: 12, k: 0 });
    }
    S.bild('korn', [-0.3, 0.05 + 0.0624, 0.34], 0.05, 0.025);
    // the motor hangs under the table, a guard over its belt
    S.teil('Motor');
    S.motor([W - 0.36, -0.06, 0.48], 'x', 0.085, 0.24, { st: 'blaugrau' });
    S.kasten('stahl', W - 0.36, W - 0.14, -0.16, 0.04, 0.59, 0.6, { k: 0 });
    // columns: the wide one carries gear and panel
    S.teil('Ständer');
    const st = zwei ? 0.21 : 0.15;
    S.kasten('blaugrau', xr, W - 0.03, -st - 0.02, st, 0.632, 1.16, { k: 0.016 });
    if (!offen) S.kasten('blaugrau', -W + 0.03, xl, -st, st - 0.02, 0.632, 1.12, { k: 0.016 });
    S.profil('schwarz', 'x', W - 0.03, W - 0.004, rund([[-0.15, 0.4], [0.03, 0.4], [0.12, 0.9], [0.1, 1.08], [-0.1, 1.08], [-0.13, 0.9]], 0.05, 3), { k: 0.005 }); // prettier-ignore
    S.bild('strom', [W - 0.0035, 0, 0.98], 0.05, 0.05, { n: 'r' });
    // the table: a belt with grit carries the wood; tables of ground steel before and behind
    S.teil('Tisch');
    S.kasten('guss', xl + 0.012, xr - 0.012, -0.25, 0.25, 0.7, z - 0.045, { k: 0.004 });
    S.los('vorschub', () => {
      const P = [];
      for (let i = 0; i <= 8; i++) {
        const a = -PI / 2 + (i * PI) / 8;
        P.push([0.27 + 0.021 * cos(a), z - 0.0225 + 0.0215 * sin(a)]);
      }
      for (let i = 0; i <= 8; i++) {
        const a = PI / 2 + (i * PI) / 8;
        P.push([-0.27 + 0.021 * cos(a), z - 0.0225 + 0.0215 * sin(a)]);
      }
      S.band('schleif', 'x', xc - B / 2 - 0.005, xc + B / 2 + 0.005, P);
    });
    for (const s of [-1, 1]) {
      S.zyl('zink', [xl + 0.004, s * 0.27, z - 0.0225], 0.0195, xr - xl - 0.008, { ax: 'x', seg: 14 });
      const a = s * 0.302,
        b = s * (m.d / 2 - 0.02);
      S.kasten('blank', xc - B / 2, xc + B / 2, a, b - s * 0.045, z - 0.006, z - 0.001, { k: 0, lang: 'x' });
      S.kasten('stahl', xc - B / 2, xc + B / 2, b - s * 0.05, b - s * 0.044, z - 0.05, z - 0.002, { k: 0 });
      S.zyl('blank', [xc - B / 2, b - s * 0.02, z - 0.018], 0.0165, B, { ax: 'x', seg: 12 });
      for (const c of [xc - B / 2 + 0.006, xc + B / 2 - 0.006])
        S.kasten('blaugrau', c - 0.006, c + 0.006, s * 0.25, b - s * 0.004, z - 0.06, z - 0.006, { k: 0 });
    }
    // the drum (or two) under its hood, rubber rollers before and behind
    S.teil('Schleiftrommel');
    const zt = z + (zwei ? 0.1 : 0.115);
    for (const [i, y] of WALZEN.entries()) {
      S.los(i ? 'trommel2' : 'trommel', () => {
        S.zyl('schleif', [xc - B / 2, y, zt], RW, B, { ax: 'x', seg: 26, k: 0 });
        for (const s of [-1, 1]) S.zyl('alu', [xc + (s * B) / 2, y, zt], RW - 0.008, 0.012, { ax: [s, 0, 0], seg: 18 });
      });
      S.zyl('stahl', [xl - 0.004, y, zt], 0.014, xr - xl + 0.008, { ax: 'x', seg: 10, k: 0 }); // its shaft in the bearings
    }
    for (const y of ROLLEN) {
      S.zyl('gummi', [xc - B / 2, y, z + 0.06], 0.019, B, { ax: 'x', seg: 12 });
      S.zyl('stahl', [xl - 0.004, y, z + 0.06], 0.007, xr - xl + 0.008, { ax: 'x', seg: 6, k: 0 });
    }
    S.teil('Haube');
    const h0 = z + 0.075,
      h1 = z + 0.255,
      // (its top half as broad as its foot)
      T = TIEF,
      t = zwei ? 0.13 : 0.07,
      U = rund([[-T, h0], [-T, h1 - 0.05], [-t, h1], [t, h1], [T, h1 - 0.05], [T, h0], [T - 0.008, h0], [T - 0.008, h1 - 0.055], [t - 0.004, h1 - 0.009], [0.004 - t, h1 - 0.009], [0.008 - T, h1 - 0.055], [0.008 - T, h0]], [0, 0.03, 0.03, 0.03, 0.03, 0, 0, 0.026, 0.026, 0.026, 0.026, 0], 3); // prettier-ignore
    S.profil('grau', 'x', offen ? xl + 0.02 : xl, xr, U, { k: 0.002, quer: true });
    if (offen) S.profil('grau', 'x', xl + 0.012, xl + 0.024, rund([[-0.15, h0], [-0.15, h1 - 0.05], [-0.072, h1 + 0.004], [0.072, h1 + 0.004], [0.15, h1 - 0.05], [0.15, h0]], [0, 0.03, 0.03, 0.03, 0.03, 0], 3), { k: 0.003 }); // prettier-ignore
    S.kasten('kunstrot', xc - 0.09, xc + 0.09, T + 0.0005, T + 0.008, h0 + 0.052, h0 + 0.068, { k: 0.002 }); // the catch
    for (const s of [-0.2, 0.2])
      S.kasten('schwarz', xc + s * B - 0.02, xc + s * B + 0.02, -T - 0.01, 0.025 - T, h1 - 0.075, h1 - 0.04, {
        k: 0.003,
      });
    S.bild('pfeil', [xc - B * 0.32, T + 0.0009, h0 + 0.045], 0.1, 0.038, { n: 'v' });
    S.bild('schild', [xc + B * 0.3, T + 0.0009, h0 + 0.055], 0.1, 0.067);
    // the outlet for the dust, a piece of hose on it
    S.teil('Absaugstutzen');
    const AB = zwei ? [xc - 0.16, xc + 0.16] : [xc],
      ya = zwei ? 0 : -0.03;
    for (const x of AB) {
      S.dreh(
        'schwarz',
        [x, ya, h1 - 0.012],
        [
          [0.09, 0],
          [0.085, 0.02],
          [0.054, 0.055],
          [0.052, 0.1],
        ],
        { seg: 20 }
      );
      S.ring('zink', [x, ya, h1 + 0.082], 0.054, 0.0045, { seg: 18, seg2: 5 });
    }
    if (zwei) {
      // both hoses into one branch behind the hood, from there one to the extraction
      for (const s of [-1, 1])
        S.rohr('schlauch', [[xc + s * 0.16, 0, h1 + 0.06], [xc + s * 0.16, -0.03, h1 + 0.15], [xc + s * 0.13, -0.17, h1 + 0.18], [xc + s * 0.035, -0.3, h1 + 0.13]], 0.0525, { biege: 0.1, seg: 14, zu: false }); // prettier-ignore
      S.rohr('schwarz', [[xc, -0.27, h1 + 0.145], [xc, -m.d / 2 - 0.02, h1 + 0.08]], 0.062, { seg: 14 });
    } else S.rohr('schlauch', [[xc, -0.03, h1 + 0.06], [xc, -0.05, h1 + 0.17], [xc, -0.2, h1 + 0.2], [xc, -m.d / 2 + 0.05, h1 + 0.12]], 0.0525, { biege: 0.12, seg: 14, zu: false }); // prettier-ignore
    // the crank that sets the height, a scale and its pointer
    S.teil('Höhenverstellung');
    const xk = (xr + W) / 2 - 0.01,
      yf = st; // the front of the wide column
    if (zwei) {
      // here the table goes up and down: the wheel sits in front below it, the scale at the left
      S.zyl('blank', [xc, 0.24, 0.545], 0.011, 0.09, { ax: 'y', seg: 10 });
      S.kasten('guss', xc - 0.045, xc + 0.045, 0.235, 0.262, 0.5, 0.62, { k: 0.004 });
      S.handrad([xc, 0.345, 0.545], 'y', 0.085);
      S.bild('hoehe', [xl - 0.055, st - 0.0192, 1.0], 0.03, 0.22, { staub: 0 });
      S.kasten('kunstrot', xl - 0.038, xl - 0.012, st - 0.02, st - 0.0155, 0.985, 0.989, { k: 0 });
    } else {
      S.zyl('schwarz', [xk, -0.02, 1.16], 0.034, 0.016, { seg: 18 });
      S.zyl('blank', [xk, -0.02, 1.17], 0.011, 0.045, { seg: 10 });
      S.handrad([xk, -0.02, 1.215], 'z', 0.085);
      S.bild('hoehe', [xr + 0.035, 0.1508, 1.0], 0.03, 0.22, { staub: 0 });
      S.kasten('kunstrot', xr + 0.052, xr + 0.078, 0.15, 0.1545, 0.985, 0.989, { k: 0 });
    }
    // the panel: switch, stop, the dial of the feed, a note one wrote oneself
    S.teil('Schaltfeld');
    const xp = xk + 0.005;
    S.in({ t: [xp, yf, 0.8] }, () => {
      S.schalter([-0.055, 0.05, 0]);
      S.notaus([0.055, 0.044, 0.028]);
    });
    S.bild('drehzahl', [xp + 0.055, yf + 0.0008, 0.752], 0.066, 0.066, { rund: true });
    S.zyl('kunst', [xp + 0.055, yf + 0.001, 0.752], 0.015, 0.02, { ax: 'y', seg: 12, k: 0.004 });
    S.bild('zettel', [xp + 0.035, yf + 0.0012, 1.07], 0.115, 0.077, { kipp: 0 });
    S.bild('auge', [xp - 0.06, yf + 0.0008, 0.92], 0.048, 0.048);
    S.bild('ohr', [xp - 0.008, yf + 0.0008, 0.92], 0.048, 0.048);
    S.bild('staub', [xp + 0.044, yf + 0.0008, 0.92], 0.048, 0.048);
    // the board that goes in next
    S.teil('Brett');
    brett(S, xc - 0.17, xc + 0.13, zwei ? 0 : 0.09, zwei ? 0.45 : 0.59 - (offen ? 0.06 : 0), z);
    S.teil('Kabel');
    S.kabel([[W - 0.1, -0.17, 0.72], [W - 0.08, -0.26, 0.6], [W - 0.05, -0.3, 0.05], [W - 0.2, -0.4, 0.008], [W - 0.45, -0.42, 0.008]]); // prettier-ignore
    S.stecker([W - 0.45, -0.42, 0], 175);
    S.teil('Späne');
    S.haufen([xc + 0.1, -0.36, 0], 0.22, 0.02, { sx: 1.5, sy: 0.6, seg: 18, saat: 61 });
    S.spaene([xc, 0.1, 0], [W, 0.5], 40, { saat: 62, gross: 0.006 });
    return {
      cols: [[-W + 0.05, W, -0.28, 0.28, 0, 1.16], [xc - B / 2, xc + B / 2, -m.d / 2, m.d / 2, 0.75, z]], // prettier-ignore
    };
  }

  // ---------------------------------------------------------------- the wide belt sander ----------------------------------------------------------------
  function breitband(S, q, m) {
    const B = q.breite / 100,
      W = m.w / 2,
      D = m.d / 2,
      z = 0.9,
      xc = -0.09,
      xl = xc - B / 2 - 0.04,
      xr = xc + B / 2 + 0.04;
    S.teil('Gehäuse');
    // base, side walls, the tall head that holds the belts
    S.kasten('grau', -W, W, -D * 0.62, D * 0.62, 0.05, 0.74, { k: 0.014 });
    S.kasten('dunkel', -W + 0.02, W - 0.02, -D * 0.6, D * 0.6, 0, 0.05, { k: 0.003 });
    for (const [a, b] of [
      [-W, xl],
      [xr, W],
    ])
      S.kasten('grau', a, b, -D * 0.62, D * 0.62, 0.74, 1.05, { k: 0.006 });
    S.kasten('blaugrau', -W, W, -D * 0.5, D * 0.5, 1.05, m.h, { k: 0.03 });
    // the door at the side one changes the belt through, a window in it
    S.kasten('grau', -W - 0.012, -W, -D * 0.4, D * 0.4, 1.1, m.h - 0.08, { k: 0.004 });
    S.kasten('klar', -W - 0.016, -W - 0.012, -0.16, 0.16, 1.3, m.h - 0.22, { k: 0 });
    S.kasten('kunst', -W - 0.034, -W - 0.012, D * 0.3, D * 0.34, 1.35, 1.52, { k: 0.004 });
    S.bild('hand', [-W - 0.0128, -D * 0.24, 1.2], 0.085, 0.075, { n: 'l' });
    // louvres and plate on the front of the base
    S.kasten('grau', -W + 0.09, W - 0.3, D * 0.62, D * 0.62 + 0.008, 0.12, 0.62, { k: 0.004 });
    S.bild('kamm', [xc + 0.02, D * 0.62 + 0.0088, 0.26], 0.34, 0.12);
    for (const x of [-W + 0.14, W - 0.35])
      S.zyl('schwarz', [x, D * 0.62 + 0.008, 0.37], 0.016, 0.012, { ax: 'y', seg: 14 });
    // a hatch before the belts, its two catches, a broad line across the head
    const yh = D * 0.5 + 0.007;
    S.kasten('blaugrau', -W + 0.05, xr - 0.03, D * 0.5, yh, 1.15, m.h - 0.09, { k: 0.004 });
    S.kasten('dunkel', -W + 0.054, xr - 0.034, yh, yh + 0.0008, m.h - 0.3, m.h - 0.255, { k: 0 });
    S.kasten('kunstrot', -W + 0.054, xr - 0.034, yh, yh + 0.0008, m.h - 0.317, m.h - 0.306, { k: 0 });
    for (const x of [-W + 0.13, xr - 0.11])
      S.kasten('schwarz', x - 0.026, x + 0.026, yh, yh + 0.014, 1.18, 1.215, { k: 0.004 });
    S.bild('pfeil', [xc, yh + 0.0008, 1.3], 0.16, 0.06);
    S.bild('ohr', [xr - 0.1, yh + 0.0008, 1.31], 0.07, 0.07);
    S.bild('staub', [xr - 0.18, yh + 0.0008, 1.31], 0.07, 0.07);
    S.bild('schild', [-W + 0.17, D * 0.62 + 0.0088, 0.55], 0.12, 0.08);
    S.teil('Tisch');
    S.kasten('guss', xl + 0.01, xr - 0.01, -D * 0.72, D * 0.72, z - 0.13, z - 0.05, { k: 0.004 });
    S.los('vorschub', () => {
      const P = [],
        l = D * 0.76,
        r = 0.03;
      for (let i = 0; i <= 9; i++)
        P.push([l + r * cos(-PI / 2 + (i * PI) / 9), z - r + r * sin(-PI / 2 + (i * PI) / 9)]);
      for (let i = 0; i <= 9; i++)
        P.push([-l + r * cos(PI / 2 + (i * PI) / 9), z - r + r * sin(PI / 2 + (i * PI) / 9)]);
      S.band('gummi', 'x', xc - B / 2, xc + B / 2, P);
    });
    for (const s of [-1, 1]) {
      S.zyl('zink', [xl + 0.01, s * D * 0.76, z - 0.03], 0.027, xr - xl - 0.02, { ax: 'x', seg: 14 });
      for (let i = 0; i < 2; i++)
        S.zyl('blank', [xl + 0.02, s * (D * 0.86 + i * 0.075), z - 0.018], 0.0165, xr - xl - 0.04, {
          ax: 'x',
          seg: 12,
        });
      for (const a of [xl + 0.015, xr - 0.015])
        S.kasten('blaugrau', a - 0.008, a + 0.008, s * D * 0.7, s * (D - 0.005), z - 0.06, z - 0.01, { k: 0 });
    }
    // the slot the wood goes into: dark, fingers of rubber
    S.kasten('gummi', xl, xr, -D * 0.49, D * 0.49, z + 0.075, 1.05, { k: 0 });
    S.kasten('kunstrot', xl, xr, D * 0.5, D * 0.5 + 0.012, z + 0.09, z + 0.1, { k: 0.002 }); // touch it and it stops
    S.bild('naht', [xc, D * 0.5 + 0.0008, 1.075], 0.4, 0.045);
    S.teil('Schaltfeld');
    S.kasten('dunkel', xr + 0.0, W - 0.012, D * 0.5, D * 0.5 + 0.05, 1.12, m.h - 0.25, { k: 0.008 });
    const xp = (xr + W) / 2 - 0.005,
      yp = D * 0.5 + 0.0508;
    S.bild('anzeige', [xp, yp, m.h - 0.36], 0.12, 0.06);
    S.bild('uhr', [xp, yp, m.h - 0.48], 0.075, 0.075, { rund: true });
    S.bild('drehzahl', [xp, yp, m.h - 0.57], 0.07, 0.07, { rund: true });
    for (let i = 0; i < 3; i++)
      S.zyl(
        ['lampegruen', 'kunstweiss', 'kunstgelb'][i],
        [xp - 0.045 + i * 0.045, yp - 0.001, m.h - 0.29],
        0.0095,
        0.007,
        { ax: 'y', seg: 10 }
      );
    S.in({ t: [xp, D * 0.5 + 0.045, 1.21] }, () => S.schalter([0, 0.03, 0]));
    S.in({ t: [xp, D * 0.62, 0.9] }, () => S.notaus([0, 0.044, 0]));
    // two outlets on the roof
    S.teil('Absaugstutzen');
    for (const s of [-1, 1]) {
      const a = xc + s * B * 0.26;
      S.dreh(
        'zink',
        [a, -0.1, m.h - 0.004],
        [
          [0.13, 0],
          [0.12, 0.02],
          [0.08, 0.06],
          [0.078, 0.13],
        ],
        { seg: 20 }
      );
      S.ring('zink', [a, -0.1, m.h + 0.1], 0.08, 0.005, { seg: 18, seg2: 5 });
    }
    S.teil('Druckluft');
    S.kasten('kunst', W - 0.16, W - 0.09, -D * 0.62 - 0.05, -D * 0.62, 0.52, 0.62, { k: 0.006 });
    S.dreh(
      'klar',
      [W - 0.125, -D * 0.62 - 0.03, 0.42],
      [
        [0, 0],
        [0.022, 0.006],
        [0.024, 0.1],
      ],
      { seg: 12 }
    );
    S.rohr('kunstblau', [[W - 0.09, -D * 0.62 - 0.03, 0.57], [W - 0.03, -D * 0.62 - 0.06, 0.45], [W - 0.05, -D * 0.62 - 0.08, 0.02], [W - 0.4, -D * 0.62 - 0.1, 0.01]], 0.007, { biege: 0.1, zu: false }); // prettier-ignore
    S.teil('Brett');
    brett(S, xc - 0.22, xc + 0.08, D * 0.45, D * 0.45 + 0.5, z);
    return {
      cols: [
        [-W, W, -D * 0.62, D * 0.62, 0, m.h],
        [xl, xr, -D, D, 0.7, z],
      ],
    };
  }

  // ---------------------------------------------------------------- the edge sander ----------------------------------------------------------------
  function kanten(S, q, m) {
    const gross = q.band === 3000,
      W = m.w / 2,
      D = m.d / 2,
      hB = gross ? 0.2 : 0.15, // the belt's width
      z = 0.88, // the table's top
      R = gross ? 0.085 : 0.07,
      l = W - R - 0.06, // half the way between the rollers
      yb = 0.02; // the line of the belt's front
    S.teil('Untergestell');
    S.kasten('blaugrau', -W + 0.14, W - 0.14, -D + 0.08, 0.1, 0.05, 0.72, { k: 0.012 });
    S.kasten('dunkel', -W + 0.1, W - 0.1, -D + 0.05, 0.14, 0, 0.05, { k: 0.003 });
    S.bild('kamm', [W - 0.3, 0.1008, 0.5], 0.2, 0.07);
    S.bild('schild', [-W + 0.27, 0.1008, 0.6], 0.1, 0.067);
    S.bild('auge', [-W + 0.4, 0.1008, 0.6], 0.05, 0.05);
    S.bild('staub', [-W + 0.46, 0.1008, 0.6], 0.05, 0.05);
    // the plate the belt runs on, a graphite pad in front, rollers at both ends
    S.teil('Schleifband');
    const zb = z + 0.012,
      z1 = zb + hB,
      yc = yb - R;
    S.kasten('guss', -l + 0.02, l - 0.02, yc - 0.05, yb - 0.004, z - 0.1, z1 - 0.004, { k: 0.003 });
    S.los('band', () => {
      const P = [];
      for (let i = 0; i <= 10; i++)
        P.push([l + R * cos(-PI / 2 + (i * PI) / 10), yc + R * sin(-PI / 2 + (i * PI) / 10)]);
      for (let i = 0; i <= 10; i++)
        P.push([-l + R * cos(PI / 2 + (i * PI) / 10), yc + R * sin(PI / 2 + (i * PI) / 10)]);
      S.band('schleifhell', 'z', zb, z1, P);
    });
    for (const s of [-1, 1]) {
      S.zyl('gummi', [s * l, yc, zb - 0.01], R - 0.0025, hB + 0.02, { seg: 22 });
      S.zyl('stahl', [s * l, yc, zb - 0.06], 0.014, hB + 0.12, { seg: 10 });
    }
    // a roof over the belt, open in front
    S.profil('blaugrau', 'z', z1 + 0.018, z1 + 0.036, rund([[-l - R - 0.03, yc - R - 0.03], [l + R + 0.03, yc - R - 0.03], [l + R + 0.03, yc + 0.03], [l - 0.02, yb - 0.012], [-l + 0.02, yb - 0.012], [-l - R - 0.03, yc + 0.03]], 0.03, 3), { k: 0.004 }); // prettier-ignore
    S.kasten('blaugrau', -l - R - 0.028, l + R + 0.028, yc - R - 0.034, yc - R - 0.026, z - 0.1, z1 + 0.02, {
      k: 0.002,
    });
    S.kasten('blaugrau', l + R + 0.018, l + R + 0.028, yc - R - 0.03, yc + 0.03, z - 0.1, z1 + 0.02, { k: 0.002 });
    // the motor stands upright behind
    S.teil('Motor');
    S.motor([l, yc, z - 0.4], 'z', gross ? 0.095 : 0.075, 0.28, { st: 'blaugrau' });
    // table and fence, polished by the work
    S.teil('Tisch');
    S.kasten('blank', -W + 0.2, W - 0.2, yb + 0.003, D - 0.02, z - 0.03, z, { k: 0.003, lang: 'x' });
    S.kasten('blank', W - 0.2 - 0.02, W - 0.01, yb - 0.02, D * 0.55, z - 0.03, z, { k: 0.003, lang: 'x' }); // the small table round the roller
    for (const x of [-W + 0.32, W - 0.32]) {
      S.profil('guss', 'x', x - 0.012, x + 0.012, [[0.1, 0.6], [0.1, z - 0.03], [D - 0.05, z - 0.03]], { k: 0.002 }); // prettier-ignore
      S.zyl('zink', [x + 0.012, 0.15, 0.78], 0.01, 0.03, { ax: 'x', seg: 8 });
      S.knauf([x + 0.04, 0.15, 0.78], 'x', 0.017);
    }
    S.kasten('alu', -W + 0.21, -W + 0.24, yb + 0.008, D - 0.03, z, z + 0.05, { k: 0.002, lang: 'y' });
    S.teil('Schalter');
    S.in({ t: [0.02, 0.1, 0.56] }, () => {
      S.schalter([0, 0.05, 0]);
      S.notaus([0.1, 0.046, 0.02]);
    });
    S.teil('Absaugstutzen');
    S.dreh('schwarz', [-l - R + 0.003, yc, z + hB * 0.5], [[0.075, 0], [0.075, 0.023], [0.07, 0.037], [0.053, 0.053], [0.052, 0.093]], { ax: [-1, 0, 0], seg: 18 }); // prettier-ignore
    S.teil('Brett');
    S.in({ t: [0.1, yb + 0.006, z + 0.0005], r: ['z', 0] }, () => brett(S, -0.25, 0.25, 0, 0.3, 0));
    S.teil('Kabel');
    S.kabel([[0.02, -D + 0.08, 0.3], [0.02, -D + 0.02, 0.15], [0.12, -D, 0.008], [0.42, -D + 0.02, 0.008]]); // prettier-ignore
    S.stecker([0.42, -D + 0.02, 0], 8);
    S.teil('Späne');
    S.haufen([-0.1, 0.2, 0], 0.25, 0.022, { sx: 1.4, sy: 0.6, seg: 18, saat: 71 });
    S.spaene([0, 0.2, z], [W - 0.25, 0.16], 40, { saat: 72, gross: 0.004 });
    return { cols: [[-W, W, -D, 0.12, 0, m.h], [-W + 0.2, W - 0.2, 0, D, z - 0.1, z]] }; // prettier-ignore
  }
  return { trommel, breitband, kanten, brett, gestell };
})();
