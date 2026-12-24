// V39: the last board of the day is checked and packed (scenes `pruefen` and `packen` of fert/fert_st_packen.js) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp } = GGFKIT,
  { sin, PI } = Math,
  TW = 1.8, // the packing table
  TD = 0.8,
  ZT = 0.9045, // on its mat
  VORN = TD / 2 + 0.27; // there one stands
const gruppe = () => new THREE.Group();
// a table for both scenes: the packing table with its shelf and light, or a plain one on trestles
function tisch(Z, schlicht) {
  if (!schlicht)
    return Z.dazu(Z.masch(S => MODMOEBEL.packtisch(S, { l: 180 }, { w: TW, d: TD, h: 1.95 }), q => q.name !== 'Brett und Kartons')); // prettier-ignore
  const N = Z.neu();
  N.teil('fest').stoff('matt');
  N.quader(-TW / 2, TW / 2, -TD / 2, TD / 2, 0.862, 0.9, '#c39a68', { f: 0.004 });
  for (const x of [-0.62, 0.62]) {
    N.quader(x - 0.03, x + 0.03, -0.36, 0.36, 0.8, 0.862, '#a9824f', { f: 0.003 });
    for (const y of [-0.32, 0.32]) N.quader(x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0, 0.8, '#a9824f', { f: 0.003 });
    N.quader(x - 0.02, x + 0.02, -0.3, 0.3, 0.22, 0.27, '#a9824f', { f: 0.002 });
  }
  N.quader(-0.6, 0.38, -0.16, 0.35, 0.9, 0.9045, '#33463f', { f: 0.001 });
  return Z.dazu(Z.netz(N.fertig()));
}
// ---------------------------------------------------------------- checking ----------------------------------------------------------------
GGFSTAT.zeichne('pruefen', {
  bau(Z) {
    const { B, d } = Z,
      lehre = Z.wege.kontrolle === 'lehre';
    tisch(Z, !lehre);
    d.brett = Z.dazu(Z.brett('oel'));
    // a steel rule with a bevelled edge, longer than the board is broad
    const N = Z.neu(),
      l = 0.42;
    N.teil('lineal').stoff('metall');
    N.platte('x', [[-0.012, 0], [0.012, 0], [0.012, 0.034], [-0.004, 0.034]], -l / 2, l / 2, '#c3c9cc'); // prettier-ignore
    N.stoff('matt');
    N.quader(-l / 2 + 0.03, l / 2 - 0.03, -0.0135, -0.012, 0.012, 0.03, '#2b2f32', { f: 0 });
    // a caliper: beam, fixed and sliding jaw, thumb wheel
    N.teil('schieber').stoff('metall');
    N.quader(-0.05, 0.17, -0.008, 0.008, -0.002, 0.002, '#b9c0c4', { f: 0 });
    N.platte('z', [[-0.05, -0.008], [-0.026, -0.008], [-0.034, -0.075], [-0.05, -0.062]], -0.0018, 0.0018, '#aab1b5'); // prettier-ignore
    N.teil('backe').stoff('metall');
    N.quader(-0.022, 0.05, -0.013, 0.013, -0.0035, 0.0035, '#9aa1a6', { f: 0 });
    N.platte('z', [[0.0, -0.01], [0.024, -0.01], [0.0, -0.062], [-0.016, -0.075]], -0.0018, 0.0018, '#aab1b5'); // prettier-ignore
    N.zyl('z', [0.036, 0.015, 0], 0.007, -0.004, 0.004, '#5b6165', { seg: 12 });
    const F = N.fertig();
    d.lineal = Z.dazu(gruppe());
    d.lineal.add(Z.netz(F, 'lineal'));
    d.lineal.userData.pkt = { l: [l / 2 - 0.05, 0.03, 0], r: [-l / 2 + 0.05, 0.03, 0], lokal: true, oben: true };
    d.lineal.userData.ghBox = { c: new THREE.Vector3(0, 0.02, 0), a: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)], h: [l / 2, 0.016, 0.012] }; // prettier-ignore
    d.schieber = Z.dazu(gruppe());
    d.schieber.add(Z.netz(F, 'schieber'), (d.backe = Z.netz(F, 'backe')));
    d.schieber.userData.pkt = { r: [0.06, 0, 0], lokal: true, oben: true };
    d.ph = B.h / 1000;
    if (lehre) {
      // a gauge: two rails, a fixed stop, the bridge just as high as the board may be; a lamp that lies low
      const Q = Z.neu(),
        h = d.ph;
      Q.teil('fest').stoff('matt');
      for (const y of [-0.17, 0.17]) Q.quader(-0.03, 0.03, y - 0.02, y + 0.02, 0, h + 0.0006, '#b98f5e', { f: 0.002 });
      Q.stoff('lack');
      Q.quader(-0.035, 0.035, -0.19, 0.19, h + 0.0006, h + 0.026, '#b3261e', { f: 0.003 });
      Q.stoff('licht');
      Q.quader(-0.88, -0.86, -0.3, 0.3, 0.035, 0.05, '#ffffff', { f: 0 });
      Q.stoff('lack');
      Q.quader(-0.895, -0.88, -0.32, 0.32, 0, 0.065, '#2b2f32', { f: 0.002 });
      Z.dazu(Z.netz(Q.fertig()), 0, 0, ZT);
      d.xl = 0.45;
    }
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      h = B.h / 1000,
      b = B.b / 1000,
      l = B.l / 1000,
      lehre = !!d.xl,
      y0 = 0.08,
      ich = { x: -0.02, y: VORN, az: 180 };
    let bx = 0,
      by = y0,
      bz = ZT + h / 2;
    d.schieber.visible = was === 'dicke' && !lehre;
    d.lineal.visible = true;
    Z.hin(d.brett, bx, by, bz, 0);
    d.brett.rotation.set(0, 0, 0);
    // the rule rests at the back of the table
    let lx = -0.1,
      ly = -0.22,
      lz = ZT,
      la = 0;
    if (was === 'lineal') {
      // the board is laid down first, then the rule stands on it four times, the last time across the corner
      const ab = teil(u, 0, 0.16);
      if (ab < 1) {
        bx = mix(0.5, 0, ab);
        by = mix(0.38, y0, ab);
        bz = ZT + h / 2 + 0.2 * (1 - ab) + 0.04 * sin(PI * ab);
        Z.hin(d.brett, bx, by, bz, 0);
        ich.e = d.brett;
        ich.x = mix(0.3, -0.02, ab);
        ich.an = [bx, by, bz];
      } else {
        const k = clamp((u - 0.2) / 0.78, 0, 0.9999) * 4,
          i = Math.floor(k),
          f = k - i,
          O = [[-l * 0.32, 90], [0, 90], [l * 0.32, 90], [0, 128]], // prettier-ignore
          [x0, a0] = i ? O[i - 1] : [lx, 0],
          [x1, a1] = O[i],
          g = teil(f, 0, 0.4),
          y1 = i ? y0 : ly;
        lx = mix(x0, x1, g);
        ly = mix(y1, y0, g);
        la = mix(i ? a0 : 0, a1, g);
        lz = ZT + h + 0.0004 + 0.05 * sin(PI * g) - (i ? 0 : h * (1 - g));
        ich.e = d.lineal;
        ich.pkt = d.lineal.userData.pkt;
        ich.x = lx * 0.5 - 0.02;
        ich.an = [lx, ly, ZT + h];
      }
    } else if (was === 'dicke') {
      if (lehre) {
        // through the gauge: it stands at his left
        const k = teil(u, 0.12, 0.9);
        by = mix(y0, 0.0, teil(u, 0, 0.15));
        bx = mix(0, 0.0, k) + 0.52 * k;
        Z.hin(d.brett, bx, by, bz, 0);
        ich.e = d.brett;
        ich.x = 0.2 * k;
        ich.an = [d.xl, 0, ZT];
      } else {
        const k = clamp(u / 0.98, 0, 0.9999) * 3,
          i = Math.floor(k),
          f = k - i,
          O = [[-l * 0.3], [0.02], [l * 0.3]], // prettier-ignore
          x = O[i][0],
          auf = 0.02 * (1 - teil(f, 0.25, 0.45)) + 0.02 * teil(f, 0.85, 1);
        // it hangs over the front edge of the board, the jaws above and below: so the board is held out over the table's edge
        by = 0.4 - b / 2 + 0.05;
        Z.hin(d.brett, bx, by, bz, 0);
        Z.hin(d.schieber, x, by + b / 2 + 0.045 + auf * 1.5, ZT + h + 0.026, 0);
        d.schieber.rotation.set(0, PI / 2, -PI / 2, 'YXZ');
        d.backe.position.x = -0.026 + h - 0.0 + auf;
        ich.y = VORN + 0.12;
        ich.r = [x - 0.03, by + b / 2 + 0.07, ZT + h + 0.05];
        ich.l = [l * 0.36, by + b / 2 - 0.03, ZT + h + 0.012];
        ich.oben = true;
        ich.an = [x, by + b / 2, ZT + h];
      }
    } else {
      // a palm over the face, then the board stands on edge and both hands go along it
      const k = teil(u, 0.5, 0.64) - teil(u, 0.9, 1);
      if (u < 0.5) {
        const w = u * 2,
          x = -l * 0.32 * Math.cos(w * PI * 3),
          y = y0 + mix(-b * 0.28, b * 0.3, w);
        ich.r = [x - 0.02, y, ZT + h + 0.012];
        ich.l = [l / 2 - 0.02, y0 + b * 0.36, ZT + h + 0.01];
        ich.oben = true;
        ich.an = [x, y, ZT + h];
      } else {
        bz = mix(ZT + h / 2, 1.26, k);
        by = mix(y0, 0.24, k);
        Z.hin(d.brett, bx, by, bz, 0);
        d.brett.rotation.set((1.05 + 0.12 * sin(t * 1.6)) * k, 0.16 * sin(t * 1.1) * k, 0);
        ich.e = d.brett;
        ich.an = [0, by, bz];
      }
    }
    Z.hin(d.lineal, lx, ly, lz, la);
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'lineal') return u < 0.24 ? [[-1.5, -0.95, 1.75], [0.05, 0.25, 1.0], 44, 'an'] : [[-0.95, -0.62, 1.22], [0.0, 0.12, 0.96], 40, 'nah']; // prettier-ignore
    if (was === 'dicke') return [[-1.0, 0.95, 1.32], [0.0, 0.3, 0.93], 38, 'dicke'];
    return [[-1.15, -1.25, 1.6], [0.0, 0.3, 1.05], 44, 'kante'];
  },
});
// ---------------------------------------------------------------- packing ----------------------------------------------------------------
const PAPPE = '#b58a5a',
  INNEN = '#a67d50',
  PAPIER = '#c9a877';
GGFSTAT.zeichne('packen', {
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      L = (d.L = l + 0.035),
      W = (d.W = b + 0.055),
      K = (d.K = 0.13);
    tisch(Z, Z.wege.verpacken === 'hand');
    d.brett = Z.dazu(Z.brett('oel'));
    // the sheet: its middle lies under the board, two flaps go over it
    const N = Z.neu(),
      p = 0.0007,
      F = b * 0.8;
    N.teil('bogen').stoff('matt');
    N.quader(-L / 2 - 0.03, L / 2 + 0.03, -b / 2 - 0.012, b / 2 + 0.012, 0, p, PAPIER, { f: 0 });
    N.teil('blatt');
    N.quader(-L / 2 - 0.03, L / 2 + 0.03, 0, F, 0, p, PAPIER, { f: 0 });
    // the wrapped board: folded ends, a crease along the middle
    N.teil('paket');
    N.quader(-l / 2 - 0.006, l / 2 + 0.006, -b / 2 - 0.006, b / 2 + 0.006, -h / 2 - 0.002, h / 2 + 0.003, PAPIER, { f: 0.004 }); // prettier-ignore
    N.quader(-l / 2 - 0.006, l / 2 + 0.006, -0.03, b / 2 + 0.004, h / 2 + 0.003, h / 2 + 0.0042, '#bf9d6b', { f: 0 });
    N.quader(-0.03, 0.03, -0.05, 0.01, h / 2 + 0.0042, h / 2 + 0.0046, '#d9d2bf', { f: 0 });
    // the carton: floor and four walls, its zero in the middle of the floor; four flaps, each with its zero at the crease
    N.teil('karton');
    const w = 0.004;
    N.quader(-L / 2, L / 2, -W / 2, W / 2, 0, w, INNEN, { f: 0 });
    N.quader(-L / 2, L / 2, -W / 2, -W / 2 + w, 0, K, PAPPE, { f: 0 });
    N.quader(-L / 2, L / 2, W / 2 - w, W / 2, 0, K, PAPPE, { f: 0 });
    N.quader(-L / 2, -L / 2 + w, -W / 2, W / 2, 0, K, PAPPE, { f: 0 });
    N.quader(L / 2 - w, L / 2, -W / 2, W / 2, 0, K, PAPPE, { f: 0 });
    N.teil('lang'); // along x, towards +y
    N.quader(-L / 2 + 0.002, L / 2 - 0.002, 0, W / 2 - 0.001, -w, 0, PAPPE, { f: 0 });
    N.teil('kurz'); // along y, towards +x
    N.quader(0, W / 2 - 0.004, -W / 2 + 0.004, W / 2 - 0.004, -w, 0, INNEN, { f: 0 });
    // a strip of tape one unit long, the dispenser, the label
    N.teil('band').stoff('lack');
    N.quader(0, 1, -0.025, 0.025, 0, 0.0006, '#c79a55', { f: 0 });
    N.teil('abroller');
    N.zyl('y', [0, 0, 0.075], 0.052, -0.026, 0.026, '#c79a55', { seg: 22, f: 0.002 });
    N.zyl('y', [0, 0, 0.075], 0.03, -0.028, 0.028, '#2c3a63', { seg: 16 });
    N.quader(-0.055, -0.045, -0.028, 0.028, 0.0, 0.08, '#b3261e', { f: 0.002 });
    N.stoff('matt');
    N.zyl('z', [0.075, 0, 0], 0.016, 0.0, 0.13, '#23272a', { seg: 14, f: 0.004 });
    N.quader(0.03, 0.08, -0.012, 0.012, 0.04, 0.06, '#b3261e', { f: 0.002 });
    N.teil('zettel');
    N.quader(-0.075, 0.075, -0.05, 0.05, 0, 0.0006, '#f1f1ec', { f: 0 });
    for (let i = 0; i < 4; i++) N.quader(-0.055, 0.02 + 0.02 * (i % 2), 0.02 - i * 0.017, 0.026 - i * 0.017, 0.0006, 0.0008, '#33363a', { f: 0 }); // prettier-ignore
    N.quader(0.045, 0.066, -0.04, 0.04, 0.0006, 0.0008, '#1d1f21', { f: 0 });
    // the care set: a bottle of brown glass, a sanding sponge, a folded cloth
    N.teil('flasche').stoff('lack');
    N.zyl('z', [0, 0, 0], 0.019, 0, 0.068, '#5a3312', { seg: 18, f: 0.004 });
    N.zyl('z', [0, 0, 0], 0.008, 0.068, 0.08, '#4a2a10', { seg: 12 });
    N.zyl('z', [0, 0, 0], 0.011, 0.078, 0.098, '#1d1f21', { seg: 14, f: 0.002 });
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.0193, 0.018, 0.05, '#e9e1cc', { seg: 18, f: 0 });
    N.teil('schwamm');
    N.quader(-0.05, 0.05, -0.035, 0.035, 0, 0.02, '#c8a13a', { f: 0.003 });
    N.quader(-0.05, 0.05, -0.035, 0.035, 0.02, 0.026, '#4c4a45', { f: 0.001 });
    N.quader(-0.06, 0.06, -0.045, 0.045, -0.012, 0, '#e8e3d6', { f: 0.004 });
    // parcels that are done, on a pallet
    N.teil('palette');
    for (const y of [-0.3, 0, 0.3]) N.quader(-0.42, 0.42, y - 0.05, y + 0.05, 0, 0.1, '#a9824f', { f: 0.002 });
    for (let i = 0; i < 5; i++) N.quader(-0.42 + i * 0.185, -0.32 + i * 0.185, -0.38, 0.38, 0.1, 0.12, '#b98f5e', { f: 0.002 }); // prettier-ignore
    for (let i = 0; i < 4; i++) N.quader(-L / 2, L / 2, -W / 2, W / 2, 0.121 + i * (K + 0.002), 0.121 + K + i * (K + 0.002), i % 2 ? PAPPE : '#ae8455', { f: 0.002 }); // prettier-ignore
    N.stoff('lack');
    for (let i = 0; i < 4; i++) N.quader(-L / 2 - 0.0006, L / 2 + 0.0006, -0.025, 0.025, 0.12 + i * (K + 0.002) + 0.02, 0.1217 + K + i * (K + 0.002), '#c79a55', { f: 0 }); // prettier-ignore
    const Q = N.fertig(),
      n = k => Z.netz(Q, k);
    d.bogen = Z.dazu(n('bogen'));
    d.vorn = Z.dazu(gruppe());
    d.vorn.add(n('blatt'));
    d.hinten = Z.dazu(gruppe());
    d.hinten.add(n('blatt'));
    d.paket = Z.dazu(n('paket'));
    d.paket.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [l + 0.012, b + 0.012, h + 0.005] }; // prettier-ignore
    d.karton = Z.dazu(gruppe());
    d.karton.add(n('karton'));
    d.karton.userData.ghBox = { c: new THREE.Vector3(0, K / 2, 0), a: [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0)], h: [L / 2, W / 2, K / 2] }; // prettier-ignore
    d.karton.userData.pkt = { l: [L / 2, K * 0.4, 0.02], r: [-L / 2, K * 0.4, 0.02], lokal: true };
    d.klappe = [];
    for (const [k, x, y, a] of [
      ['kurz', -L / 2, 0, 0],
      ['kurz', L / 2, 0, PI],
      ['lang', 0, -W / 2, 0],
      ['lang', 0, W / 2, PI],
    ]) {
      // prettier-ignore
      const g = gruppe(),
        m = n(k);
      GGFKIT.setz(g, x, y, K);
      g.rotation.y = a;
      g.add(m);
      d.karton.add(g);
      d.klappe.push(m);
    }
    d.band = n('band');
    d.zettel = n('zettel');
    d.karton.add(d.band, d.zettel);
    d.abroller = Z.dazu(n('abroller'));
    d.abroller.userData.pkt = { r: [0.075, 0.075, 0], lokal: true, oben: true };
    d.flasche = Z.dazu(n('flasche'));
    d.schwamm = Z.dazu(n('schwamm'));
    Z.dazu(n('palette'), 1.5, 0.1, 0);
    d.hoch = 0.121 + 4 * (K + 0.002);
  },
  bild(Z, was, u) {
    const { d, B } = Z,
      b = B.b / 1000,
      h = B.h / 1000,
      { L, W, K } = d,
      x0 = -0.14,
      y0 = 0.06,
      xk = 0.48,
      yk = 0.1,
      f = b * 0.8,
      ich = { x: x0, y: VORN, az: 180, an: [x0, y0, ZT] },
      R = { papier: 0, karton: 1, set: 2, zu: 3, weg: 4 }[was],
      ist = k => (R > k ? 1 : R < k ? 0 : u);
    // ---- the paper ----
    const legt = teil(ist(0), 0.02, 0.2),
      v = teil(ist(0), 0.3, 0.55),
      r = teil(ist(0), 0.62, 0.86),
      um = ist(0) > 0.9;
    d.bogen.visible = d.vorn.visible = d.hinten.visible = d.brett.visible = !um;
    d.paket.visible = um;
    if (!um) {
      Z.hin(d.brett, mix(x0 + 0.42, x0, legt), mix(0.42, y0, legt), ZT + 0.001 + h / 2 + 0.16 * (1 - legt), 0);
      Z.hin(d.bogen, x0, y0, ZT);
      // (a flap turns about the crease beside the board; it lies on top at last)
      const auf = k => ZT + (h + 0.0025) * teil(k, 0.3, 0.7) + 0.0004;
      Z.hin(d.vorn, x0, y0 + mix(b / 2 + 0.012, b / 2 + 0.004, v), auf(v));
      d.vorn.rotation.x = -PI * v;
      Z.hin(d.hinten, x0, y0 - mix(b / 2 + 0.012, b / 2 + 0.004, r), auf(r) + 0.0012 * r);
      d.hinten.rotation.set(-PI * (1 - r), 0, 0); // (it lies to the back at first)
      if (legt < 1) Object.assign(ich, { e: d.brett, an: [x0, y0, ZT], x: mix(x0 + 0.3, x0, legt) });
      else {
        const rand = (k, s) => [
          y0 + s * (b / 2 + 0.01) + s * f * 0.94 * Math.cos(PI * k),
          auf(k) + f * 0.94 * sin(PI * k) + 0.012,
        ];
        const [yy, zz] = ist(0) < 0.58 ? rand(v, 1) : rand(r, -1);
        ich.l = [x0 + 0.15, yy, zz];
        ich.r = [x0 - 0.15, yy, zz];
        ich.oben = true;
        ich.an = [x0, yy, zz];
      }
    }
    // ---- the carton comes from under the table, its flaps open; the board goes into it ----
    const kommt = teil(ist(1), 0.02, 0.3),
      offen = teil(ist(1), 0.3, 0.48),
      rein = clamp((ist(1) - 0.52) / 0.44, 0, 1);
    let kx = xk,
      ky = yk,
      kz = ZT;
    d.karton.visible = R > 0;
    if (R === 1 && kommt < 1) {
      kx = mix(xk + 0.25, xk, kommt);
      ky = mix(0.5, yk, teil(kommt, 0.35, 1));
      kz = mix(0.45, ZT, teil(kommt, 0, 0.75)) + 0.06 * sin(PI * kommt);
      Object.assign(ich, {
        x: xk + 0.05,
        y: VORN + 0.2 * (1 - kommt),
        e: d.karton,
        pkt: d.karton.userData.pkt,
        an: [xk, yk, ZT],
      });
    }
    // closed: the short ones first
    const kz1 = teil(ist(3), 0.02, 0.2),
      kz2 = teil(ist(3), 0.24, 0.46),
      a1 = mix(mix(-0.1, 1.95, offen), -PI / 2 + PI / 2, kz1),
      a2 = mix(mix(0.0, 2.05, offen), 0, kz2);
    const w1 = R < 1 ? 0 : R === 3 || R === 4 ? mix(1.95, 0.012, kz1) : a1,
      w2 = R < 1 ? 0 : R === 3 || R === 4 ? mix(2.05, 0, kz2) : a2;
    d.klappe[0].rotation.z = d.klappe[1].rotation.z = w1;
    d.klappe[2].rotation.x = w2;
    d.klappe[3].rotation.x = w2;
    if (R === 1 && kommt >= 1 && ist(1) < 0.52) {
      const c = Math.cos(w2),
        s = sin(w2);
      ich.x = xk;
      ich.l = [xk + L * 0.3, yk + W / 2 - (W / 2 - 0.02) * c, ZT + K + (W / 2 - 0.02) * s];
      ich.r = [xk - L * 0.3, yk + W / 2 - (W / 2 - 0.02) * c, ZT + K + (W / 2 - 0.02) * s];
      ich.oben = true;
      ich.an = [xk, yk, ZT + K];
    }
    // ---- the wrapped board ----
    if (um) {
      const g = teil(rein, 0.02, 0.62),
        s = teil(rein, 0.62, 1),
        px = mix(x0, xk, g),
        py = mix(y0, yk, g),
        pz = ZT + h / 2 + 0.003 + (K + 0.17) * sin((PI / 2) * teil(rein, 0, 0.45)) - (K + 0.165) * s;
      Z.hin(d.paket, R > 1 ? kx : px, R > 1 ? ky : py, R > 1 ? kz + h / 2 + 0.008 : pz, 0);
      if (R === 1 && ist(1) >= 0.52) Object.assign(ich, { x: mix(x0, xk, g), e: d.paket, an: [px, py, pz] });
    }
    // ---- bottle, sponge and cloth ----
    const fl = clamp((ist(2) - 0.02) / 0.46, 0, 1),
      sw = clamp((ist(2) - 0.5) / 0.46, 0, 1);
    d.flasche.visible = d.schwamm.visible = R > 0;
    const lege = (o, k, ax, ay, bx, bz) => {
      const g = teil(k, 0.12, 0.6),
        s = teil(k, 0.62, 0.9);
      const x = R > 2 ? kx + bx : mix(ax, xk + bx, g),
        y = R > 2 ? ky : mix(ay, yk, g),
        z = R > 2 ? kz + bz : k <= 0 ? ZT : mix(ZT + 0.26 * teil(k, 0.05, 0.4), kz + bz, s);
      Z.hin(o, x, y, z, 0);
      return [x, y, z];
    };
    const zi = h + 0.016, // on the wrapped board
      pf = lege(d.flasche, fl, -0.52, 0.0, -0.1, zi + 0.02),
      ps = lege(d.schwamm, sw, -0.4, -0.06, 0.06, zi + 0.012);
    d.flasche.rotation.z = (-PI / 2) * (R > 2 ? 1 : teil(fl, 0.4, 0.8));
    if (R === 2) {
      const p = u < 0.5 ? pf : ps;
      ich.x = mix(-0.2, xk - 0.05, teil(u < 0.5 ? fl : sw, 0.1, 0.6));
      ich.r = [p[0], p[1], p[2] + (u < 0.5 ? 0.06 : 0.04)];
      ich.oben = true;
      ich.an = p;
    }
    // ---- tape ----
    const kl = clamp((ist(3) - 0.52) / 0.42, 0, 1),
      z1 = kz + K + 0.001;
    d.band.visible = kl > 0;
    d.band.scale.x = Math.max(0.001, (L + 0.05) * kl);
    GGFKIT.setz(d.band, L / 2 + 0.025, 0, K + 0.0008);
    d.band.rotation.y = PI;
    d.abroller.visible = R < 4;
    if (R === 3 && u > 0.5) {
      const x = kx + L / 2 + 0.02 - (L + 0.05) * kl;
      Z.hin(d.abroller, x, ky, z1 + 0.02 * (1 - teil(u, 0.5, 0.53)) + 0.05 * teil(u, 0.95, 1), 0);
      Object.assign(ich, { x: x * 0.6 + 0.12, e: d.abroller, pkt: d.abroller.userData.pkt, an: [x, ky, z1] });
    } else {
      Z.hin(d.abroller, -0.62, -0.05, ZT, 0);
      if (R === 3) {
        const c = u < 0.22 ? w1 : w2;
        ich.x = xk;
        if (u < 0.22) {
          ich.l = [xk + L / 2 - (W / 2 - 0.03) * Math.cos(c), yk, ZT + K + (W / 2 - 0.03) * sin(c) + 0.012];
          ich.r = [xk - L / 2 + (W / 2 - 0.03) * Math.cos(c), yk, ZT + K + (W / 2 - 0.03) * sin(c) + 0.012];
        } else {
          const y = yk + W / 2 - (W / 2 - 0.02) * Math.cos(c),
            z = ZT + K + (W / 2 - 0.02) * sin(c) + 0.012;
          ich.l = [xk + 0.1, y, z];
          ich.r = [xk - 0.1, y, z];
        }
        ich.oben = true;
        ich.an = [xk, yk, ZT + K];
      }
    }
    // ---- the label, and onto the pile ----
    d.zettel.visible = R === 4 && u > 0.1;
    GGFKIT.setz(d.zettel, -0.02, 0.0, K + 0.0016 + 0.25 * (1 - teil(ist(4), 0.1, 0.22)) * (R === 4 ? 1 : 0));
    if (R === 4) {
      if (u < 0.3) {
        const p = 0.25 * (1 - teil(u, 0.1, 0.22));
        ich.x = xk;
        ich.r = [xk - 0.04, yk, ZT + K + 0.014 + p];
        ich.oben = true;
        ich.an = [xk, yk, ZT + K];
      } else {
        const g = teil(u, 0.3, 0.42),
          q = teil(u, 0.42, 0.78),
          s = teil(u, 0.78, 0.93);
        kx = mix(xk, 1.5, q);
        ky = mix(yk, 0.1, q) + 0.32 * g * (1 - s);
        kz = mix(ZT + 0.12 * g, d.hoch, s);
        Object.assign(ich, {
          x: kx,
          y: VORN + 0.32 * g - 0.12 * s,
          az: 180,
          e: d.karton,
          pkt: d.karton.userData.pkt,
          an: [kx, ky, kz],
        });
        if (u > 0.95) ich.e = null;
      }
    }
    Z.hin(d.karton, kx, ky, kz, 0);
    if (R === 4) {
      Z.hin(d.paket, kx, ky, kz + h / 2 + 0.008, 0);
      d.flasche.visible = d.schwamm.visible = false;
    }
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'papier') return [[-1.25, -1.05, 1.62], [-0.08, 0.2, 1.0], 44, 'papier'];
    if (was === 'karton') return [[-0.7, 1.75, 1.75], [0.25, 0.15, 0.98], 46, 'karton'];
    if (was === 'set') return [[-0.95, -0.9, 1.72], [0.3, 0.2, 0.98], 46, 'set'];
    if (was === 'zu') return [[-0.55, -1.15, 1.62], [0.45, 0.2, 1.0], 44, 'zu'];
    return u < 0.3 ? [[-0.55, -1.15, 1.62], [0.45, 0.2, 1.0], 44, 'zu'] : [[-0.6, 2.75, 1.7], [0.95, 0.25, 0.85], 48, 'weg']; // prettier-ignore
  },
});
