// ===================== versorgung waerme 3: stoves, chimney, wood, insulation as they stand there (VSWBAU, pure) =====================
// Built with the kit of gbau/gb_bau.js (K.box, .pipe, .prism, .stab …; local frame: x across, +y the front, z up from the ground). Neutral shapes, no maker's look.
// What the place gives a device is set by vs/vs_waerme_ort.js as plain numbers: o.zb the floor it stands on (m above the ground), o.zd the roof's skin above
// it, o.zk the mouth of the chimney; without them it stands free in the garden with a short pipe of its own.
import { VSWHAUS } from './vs_waerme_haus.js';
import { VSPROD_WAERME } from './vs_produkte_waerme.js';
export const VSWBAU = (() => {
  const P = VSPROD_WAERME.produkte,
    rnd = k => {
      const s = Math.sin(k * 127.1 + 311.7) * 43758.5453;
      return s - Math.floor(s);
    };
  const N = { cast: false };
  // what comes as one piece from the shop keeps one name for the building plan (gbau/gb_werk.js), whatever it is made of
  function ganz(K, name, f) {
    const teil = K.teil;
    teil(name);
    K.teil = () => {};
    f();
    K.teil = teil;
  }
  // ---------------- small helpers ----------------
  // a turned body: [[r, z] …] from below, as a stack of cones
  function dreh(K, m, x, y, prof, x1 = {}) {
    for (let i = 0; i < prof.length - 1; i++) {
      const [r0, z0] = prof[i],
        [r1, z1] = prof[i + 1];
      if (z1 - z0 < 1e-4) continue;
      K.pipe(
        m,
        'z',
        [x, y, (z0 + z1) / 2],
        z1 - z0,
        Math.max(1e-3, r1),
        Object.assign({ r2: Math.max(1e-3, r0), cap: true, seg: 24 }, x1)
      );
    }
  }
  // a box with a niche in its front face (+y): n [x0, x1, z0, z1, depth]
  function korpus(K, m, a, n, x = {}) {
    const [x0, x1, y0, y1, z0, z1] = a,
      [u0, u1, v0, v1, t] = n;
    K.box(m, x0, u0, y0, y1, z0, z1, 'z', x);
    K.box(m, u1, x1, y0, y1, z0, z1, 'z', x);
    K.box(m, u0, u1, y0, y1, z0, v0, 'z', x);
    K.box(m, u0, u1, y0, y1, v1, z1, 'z', x);
    K.box(m, u0, u1, y0, y1 - t, v0, v1, 'z', x);
  }
  // a split log lying along ax: a wedge of light wood with its bark on the round side
  function scheit(K, c, ax, len, r, k, holz = 'scheitend', rinde = 'scheit') {
    const w0 = rnd(k) * 6.283,
      n = 3 + (rnd(k + 0.3) > 0.6 ? 1 : 0),
      poly = [];
    for (let i = 0; i < n; i++) {
      const w = w0 + (i / n) * 6.283 + (rnd(k + i) - 0.5) * 0.5,
        q = r * (0.85 + rnd(k + i + 0.5) * 0.3);
      poly.push([(ax === 'x' ? c[1] : c[0]) + Math.cos(w) * q, c[2] + Math.sin(w) * q]);
    }
    const m = ax === 'x' ? c[0] : c[1],
      l = len * (0.94 + rnd(k + 0.9) * 0.1);
    K.prism(holz, ax, m - l / 2, m + l / 2, poly);
    // the bark: a thin strip over one side
    const [p, q] = [poly[0], poly[1]],
      dx = p[0] - q[0],
      dz = p[1] - q[1],
      L = Math.hypot(dx, dz) || 1,
      s = 0.012,
      mx = (poly[0][0] + poly[1][0]) / 2 - poly.reduce((a, e) => a + e[0], 0) / n,
      mz = (poly[0][1] + poly[1][1]) / 2 - poly.reduce((a, e) => a + e[1], 0) / n,
      f = (-dz * mx + dx * mz > 0 ? 1 : -1) * s;
    const nx = (-dz / L) * f,
      nz = (dx / L) * f;
    K.prism(rinde, ax, m - l / 2 - 0.001, m + l / 2 + 0.001, [
      [p[0], p[1]],
      [p[0] - dx * 0.2 + nx, p[1] - dz * 0.2 + nz],
      [q[0] + dx * 0.2 + nx, q[1] + dz * 0.2 + nz],
      [q[0], q[1]],
    ]);
  }
  // a crate of slats full of logs, its middle (x, y) on the floor z
  const kiste = (K, ...a) => ganz(K, 'Holzkiste', () => kiste_(K, ...a));
  function kiste_(K, x, y, z, w, d, h, k = 1) {
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        K.box(
          'kiste',
          x + sx * (w / 2 - 0.02) - 0.018,
          x + sx * (w / 2 - 0.02) + 0.018,
          y + sy * (d / 2 - 0.02) - 0.018,
          y + sy * (d / 2 - 0.02) + 0.018,
          z,
          z + h,
          'z'
        );
    for (let i = 0; i < 3; i++) {
      const a = z + 0.03 + (i * (h - 0.05)) / 3,
        b = a + h / 3 - 0.045;
      for (const s of [-1, 1]) {
        K.box('kiste', x - w / 2, x + w / 2, y + s * (d / 2) - 0.007, y + s * (d / 2) + 0.007, a, b, 'x');
        K.box('kiste', x + s * (w / 2) - 0.007, x + s * (w / 2) + 0.007, y - d / 2, y + d / 2, a, b, 'y');
      }
    }
    K.box('kiste', x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + 0.015, z + 0.03, 'x', N);
    K.teil('Scheite');
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < 4; i++)
        scheit(
          K,
          [x, y - d / 2 + 0.06 + (i + (r % 2) * 0.35) * ((d - 0.1) / 4), z + 0.08 + r * ((h - 0.02) / 3.6)],
          'x',
          w - 0.07,
          0.042,
          k * 31 + r * 7 + i
        );
    K.col(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z, z + h);
  }
  // shovel and poker hanging on a stand
  const besteck = (K, ...a) => ganz(K, 'Kaminbesteck', () => besteck_(K, ...a));
  function besteck_(K, x, y, z) {
    dreh(
      K,
      'ofen',
      x,
      y,
      [
        [0.09, z],
        [0.09, z + 0.012],
        [0.02, z + 0.03],
      ],
      { seg: 16 }
    );
    K.pipe('ofen', 'z', [x, y, z + 0.32], 0.6, 0.007, { cap: true });
    K.pipe('ofen', 'x', [x, y, z + 0.58], 0.16, 0.005, { cap: true });
    for (const [dx, b] of [
      [-0.07, 0.035],
      [0.07, 0.008],
    ]) {
      K.pipe('ofen', 'z', [x + dx, y + 0.012, z + 0.34], 0.46, 0.005, { cap: true });
      K.box('ofen', x + dx - b, x + dx + b, y + 0.006, y + 0.018, z + 0.08, z + 0.17, 'z');
      K.pipe('stiel', 'z', [x + dx, y + 0.012, z + 0.52], 0.09, 0.011, { cap: true });
    }
  }
  const kessel = (K, ...a) => ganz(K, 'Teekessel', () => kessel_(K, ...a)); // a whistling kettle
  function kessel_(K, x, y, z, m = 'vsw_email') {
    dreh(
      K,
      m,
      x,
      y,
      [
        [0.085, z],
        [0.1, z + 0.03],
        [0.1, z + 0.07],
        [0.06, z + 0.125],
        [0.045, z + 0.13],
        [0.03, z + 0.14],
      ],
      { seg: 20 }
    );
    K.ball('sack', [x, y, z + 0.15], 0.012);
    K.stab(m, [x + 0.085, y, z + 0.06], [x + 0.16, y, z + 0.13], [0.022, 0.022], { rund: 8 });
    const B = [];
    for (let i = 0; i <= 8; i++) {
      const w = (i / 8) * Math.PI;
      B.push([x - Math.cos(w) * 0.075, y, z + 0.1 + Math.sin(w) * 0.1]);
    }
    for (let i = 0; i < 8; i++) K.stab('sack', B[i], B[i + 1], [0.011, 0.011], { rund: 6 });
  }
  // the plate before and under the stove: 50 cm to the front, 30 cm to the sides of the door (FeuV § 4 Abs. 8)
  function platte(K, hw, hd, zb, m = 'ofen') {
    K.teil('Funkenschutzplatte');
    const b = Math.max(hw + 0.06, 0.42);
    K.box(m, -b, b, -hd - 0.08, hd + 0.52, zb, zb + 0.008, 'x', N);
    return b;
  }
  // a shield of sheet steel with air behind it, standing behind the stove
  function schild(K, hw, hd, zb, h) {
    K.teil('Hitzeschutzblech');
    const y = -hd - 0.13,
      b = hw + 0.16;
    K.box('ofen', -b, b, y, y + 0.003, zb + 0.05, zb + h, 'z');
    for (const s of [-1, 1]) {
      K.box('ofen', s * (b - 0.05) - 0.015, s * (b - 0.05) + 0.015, y - 0.03, y, zb, zb + h - 0.05, 'z', N);
      for (const z of [0.2, h - 0.15])
        K.pipe('stahl', 'y', [s * (b - 0.05), y + 0.005, zb + z], 0.006, 0.008, { cap: true });
    }
  }
  // a square sheet round the pipe lying on a slope through (x, y, z): b half its side, d thick, sx/sy how the slope rises along x and y
  function blatt(K, m, x, y, z, b, d, sx, sy) {
    const l = Math.hypot(sx, sy),
      [u, v] = l > 1e-3 ? [sx / l, sy / l] : [1, 0],
      k = b / Math.hypot(1, l);
    K.stab(m, [x - u * k, y - v * k, z - l * k], [x + u * k, y + v * k, z + l * k], [2 * b, d], { n: [-sx, -sy, 1] });
  }
  // the flue: black pipe from the stove, then the insulated steel chimney through the roof, its mouth 40 cm over the ridge (o.zk)
  // (x, y, z0) the stove's pipe socket, dn the pipe's diameter m
  function rohr(K, o, x, y, z0, dn, liste = true) {
    const r = dn / 2,
      frei = o.zk == null,
      zk = frei ? Math.max(z0 + 0.9, 2.3) : o.zk,
      zd = o.zd ?? zk - 0.8, // the roof's skin and the ceiling's underside where the pipe goes through, and how they rise there
      decke = frei ? zk : (o.zi ?? zd - 0.14),
      sx = o.zx || 0,
      sy = o.zy || 0,
      // the insulated chimney begins 40 cm under the ceiling (a black pipe keeps that distance to timber)
      zi = frei ? zk - 0.35 : Math.max(z0 + 0.35, decke - 0.4),
      R = r + 0.028;
    K.phase(2);
    K.teil('Rauchrohr');
    K.pipe('ofen', 'z', [x, y, (z0 + zi) / 2], zi - z0, r, { seg: 20 });
    dreh(
      K,
      'ofen',
      x,
      y,
      [
        [r + 0.012, z0],
        [r + 0.012, z0 + 0.03],
        [r, z0 + 0.034],
      ],
      { seg: 20 }
    );
    if (zi - z0 > 0.5) {
      const zm = z0 + 0.3;
      K.pipe('ofen', 'z', [x, y, zm + 0.3 < zi ? zm + 0.3 : zi - 0.05], 0.02, r + 0.004, { seg: 20 }); // a seam
      // the damper's knob and the little door for the sweep
      K.pipe('ofen', 'x', [x + r + 0.03, y, zm], 0.06, 0.005, { cap: true });
      K.ball('stahl', [x + r + 0.065, y, zm], 0.013);
      K.box('ofen', x - 0.045, x + 0.045, y + r - 0.012, y + r + 0.006, zm + 0.08, zm + 0.2, 'z');
      K.pipe('stahl', 'y', [x, y + r + 0.01, zm + 0.14], 0.016, 0.01, { cap: true });
    }
    K.phase(3);
    if (!frei) {
      K.teil('Schornstein');
      K.pipe('stahl', 'z', [x, y, (zi + zk) / 2], zk - zi, R, { seg: 24 });
      dreh(
        K,
        'stahl',
        x,
        y,
        [
          [r, zi - 0.03],
          [R, zi],
        ],
        { seg: 24 }
      );
      for (let z = zi + 0.5; z < zk - 0.12; z += 0.5) K.pipe('stahl', 'z', [x, y, z], 0.045, R + 0.006, { seg: 24 });
      // the plate under the ceiling, lying against it; the flashing lying on the roof, its boot round the pipe, the storm collar over it
      K.teil('Deckenblende');
      blatt(K, 'stahl', x, y, decke - (o.zi == null ? 0.09 : 0.011), R + 0.07, 0.008, o.zf ? 0 : sx, o.zf ? 0 : sy);
      K.teil('Dachdurchführung');
      const zo = zd + (R + 0.04) * Math.hypot(sx, sy); // the upper side of the pipe's hole
      blatt(K, 'zink', x, y, zd + 0.008, R + 0.2, 0.006, sx, sy);
      blatt(K, 'zink', x, y, zd + 0.03, R + 0.06, 0.044, sx, sy);
      dreh(
        K,
        'zink',
        x,
        y,
        [
          [R + 0.045, zo + 0.02],
          [R + 0.012, zo + 0.15],
        ],
        { seg: 20 }
      );
      dreh(
        K,
        'zink',
        x,
        y,
        [
          [R + 0.05, zo + 0.17],
          [R + 0.004, zo + 0.215],
        ],
        { seg: 20 }
      );
      if (zk - zd > 1.5) {
        // more than 1.5 m over the roof: two struts hold it against the wind
        for (const s of [-1, 1])
          K.stab(
            'stahl',
            [x, y, zd + (zk - zd) * 0.66],
            [x + s * 0.7, y - 0.35, zd + s * 0.7 * sx - 0.35 * sy],
            [0.016, 0.016],
            { rund: 6 }
          );
      }
    } else {
      K.teil('Schornstein');
      K.pipe('ofen', 'z', [x, y, (zi + zk) / 2], zk - zi, r, { seg: 20 });
    }
    // the rain cap on three legs
    K.teil('Regenhaube');
    const Rk = frei ? r : R;
    for (let i = 0; i < 3; i++) {
      const w = i * 2.094 + 0.4;
      K.box(
        frei ? 'ofen' : 'stahl',
        x + Math.cos(w) * Rk * 0.93 - 0.007,
        x + Math.cos(w) * Rk * 0.93 + 0.007,
        y + Math.sin(w) * Rk * 0.93 - 0.007,
        y + Math.sin(w) * Rk * 0.93 + 0.007,
        zk,
        zk + 0.1,
        'z'
      );
    }
    dreh(
      K,
      frei ? 'ofen' : 'stahl',
      x,
      y,
      [
        [Rk + 0.07, zk + 0.09],
        [Rk + 0.07, zk + 0.095],
        [0.02, zk + 0.17],
      ],
      { seg: 24 }
    );
    if (liste) {
      K.fl(
        'Versorgung',
        `Rauchrohr Stahl schwarz DN ${Math.round(dn * 1000)}`,
        Math.max(0.5, Math.round((zi - z0) * 10) / 10),
        'm'
      );
      if (!frei) {
        K.fl('Versorgung', 'Schornstein doppelwandig, Grundpaket 3 m mit Dachdurchführung', 1, 'Satz');
        if (zk - zi > 3)
          K.fl('Versorgung', 'Schornstein doppelwandig, Verlängerung', Math.ceil((zk - zi - 3) * 2) / 2, 'm');
      }
    }
    return zk + 0.05;
  }
  // the fire behind the glass: bricks, logs, embers (the embers' mesh shows only while it burns – gg/gg_feuer.js)
  function feuer(K, x0, x1, y0, y1, z0, z1, k = 3) {
    K.brenn = [(x0 + x1) / 2, (y0 + y1) / 2 - 0.005, z0 + 0.045, x1 - x0, z1 - z0]; // where it burns: middle, foot, width, height (gg/gg_waerme.js)
    K.teil('Feuerraum');
    K.box('vsw_russ', x0 + 0.004, x1 - 0.004, y0 + 0.002, y0 + 0.02, z0, z1, 'z', N);
    K.box('vsw_russ', x0 + 0.004, x1 - 0.004, y0, y1 - 0.02, z0, z0 + 0.025, 'x', N);
    for (const s of [x0 + 0.004, x1 - 0.02]) K.box('vsw_russ', s, s + 0.016, y0, y1 - 0.02, z0, z1, 'z', N);
    const b = x1 - x0,
      yc = (y0 + y1) / 2 - 0.005;
    K.box('asche', x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03, z0 + 0.025, z0 + 0.034, 'x', N);
    K.box('glut', x0 + b * 0.16, x1 - b * 0.16, y0 + 0.04, y1 - 0.05, z0 + 0.034, z0 + 0.05, 'x', N);
    // flames: slim tongues standing on the embers
    for (let i = 0; i < 6; i++) {
      const x = x0 + b * (0.22 + (0.56 * i) / 5),
        h = (z1 - z0) * (0.38 + 0.4 * rnd(k + i));
      const fy = yc + (rnd(k + i) - 0.5) * 0.06,
        fr = 0.017 + 0.009 * rnd(k + i + 5);
      for (const [a, b, r0, r1] of [
        [0, 0.22, 0.55, 1],
        [0.22, 0.6, 1, 0.62],
        [0.6, 1, 0.62, 0.06],
      ])
        K.pipe(
          'vsw_flamme',
          'z',
          [x + (rnd(k + i + 8) - 0.5) * 0.02 * a, fy, z0 + 0.05 + (h * (a + b)) / 2],
          h * (b - a),
          fr * r1,
          { r2: fr * r0, seg: 8, cast: false }
        );
    }
    for (let i = 0; i < 2; i++)
      scheit(
        K,
        [(x0 + x1) / 2 + (i - 0.5) * 0.02, yc + (i - 0.5) * 0.05, z0 + 0.075 + i * 0.03],
        'x',
        b * 0.66,
        0.03,
        k + i * 3,
        'vsw_kohle',
        'vsw_kohle'
      );
  }
  // a door of steel round the glass, hinge left, handle right
  function tuer(K, x0, x1, y, z0, z1, x = {}) {
    const r = x.r ?? 0.045,
      m = x.m || 'ofen';
    K.teil('Ofentür');
    K.box(m, x0 - r, x1 + r, y, y + 0.018, z0 - r, z0, 'x');
    K.box(m, x0 - r, x1 + r, y, y + 0.018, z1, z1 + r, 'x');
    K.box(m, x0 - r, x0, y, y + 0.018, z0, z1, 'z');
    K.box(m, x1, x1 + r, y, y + 0.018, z0, z1, 'z');
    K.box('vsw_scheibe', x0, x1, y + 0.006, y + 0.01, z0, z1, 'x', { cast: false, glass: true });
    for (const z of [z0 + 0.04, z1 - 0.04]) K.pipe(m, 'z', [x0 - r - 0.004, y + 0.012, z], 0.05, 0.009, { cap: true });
    // the handle stands off, a coil of wire keeps it cool
    const xh = x1 + r * 0.45,
      zm = (z0 + z1) / 2;
    K.pipe('stahl', 'y', [xh, y + 0.034, zm - 0.055], 0.035, 0.006, { cap: true });
    K.pipe('stahl', 'y', [xh, y + 0.034, zm + 0.055], 0.035, 0.006, { cap: true });
    K.pipe('stahl', 'z', [xh, y + 0.052, zm], 0.16, 0.009, { cap: true });
  }
  // the wheel or slider for the air
  const luft = (K, x, y, z) => {
    K.teil('Luftregler');
    K.box('stahl', x - 0.07, x + 0.07, y, y + 0.006, z - 0.004, z + 0.004, 'x', N);
    K.pipe('stahl', 'y', [x + 0.03, y + 0.016, z], 0.03, 0.009, { cap: true });
  };
  // fresh air from outside: a grate with a flap in the floor beside the stove, its pipe goes down through the boards (Thüringer Feuerungsverordnung
  // § 3 (2): 150 cm² into the open – a pipe of 15 cm)
  function zuluft(K, x, y, zb) {
    K.teil('Zuluft');
    K.pipe('stahl', 'z', [x, y, zb + 0.005], 0.01, 0.09, { cap: true, seg: 24 });
    K.pipe('ofen', 'z', [x, y, zb + 0.011], 0.003, 0.074, { cap: true, seg: 24, cast: false });
    for (const d of [-0.045, -0.015, 0.015, 0.045]) {
      const b = Math.sqrt(0.074 ** 2 - d * d) - 0.003;
      K.box('stahl', x - b, x + b, y + d - 0.005, y + d + 0.005, zb + 0.01, zb + 0.016, 'x', N);
    }
    if (zb > 0.2) K.pipe('zink', 'z', [x, y, (zb + 0.04) / 2], zb - 0.04, 0.077, { cap: true, seg: 16 });
  }
  // what belongs to every fire: x0 the stove's left side, y its back
  const beiwerk = (K, o, x0, y) => {
    K.phase(1);
    K.fl('Versorgung', 'Funkenschutzplatte 100 × 100 cm', 1, 'Stück');
    if (o.zk != null) {
      zuluft(K, Math.min(x0 - 0.06, -0.42) - 0.11, y + 0.03, o.zb || 0);
      K.fl('Versorgung', 'Zuluftrohr DN 150 mit Klappe', 1, 'Satz');
      K.phase(3);
      K.fl('Versorgung', 'Hitzeschutzblech mit Luftspalt', 1, 'Stück');
      K.fl('Versorgung', 'Abnahme durch den Schornsteinfeger', 1, 'Satz');
    }
  };
  // ---------------- the stoves ----------------
  function ofen(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      dn = (p.w.rohr || 150) / 1000,
      innen = o.zk != null;
    let hw, hd, top, yr, fz;
    K.phase(1);
    if (o.produkt === 'ofen-speicher') {
      // a column of storage stone: slabs with fine joints, the door in the lower third
      hw = hd = 0.26;
      top = 1.74;
      yr = 0;
      platte(K, hw, hd, zb, 'vsw_schiefer');
      const z0 = zb + 0.008;
      K.phase(2);
      K.teil('Sockel');
      K.box('vsw_stein', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.03, z0, z0 + 0.1, 'x');
      const F = [-0.15, 0.15, z0 + 0.36, z0 + 0.72];
      K.teil('Speicherstein');
      let z = z0 + 0.1;
      const L = [0.2, 0.52, 0.22, 0.22, 0.22, 0.2];
      L.forEach((h, i) => {
        K.teil('Speicherstein', i);
        const a = [-hw, hw, -hd, hd, z + 0.002, z + h - 0.002];
        if (i === 1) korpus(K, 'vsw_stein', a, [F[0] - 0.05, F[1] + 0.05, F[2] - 0.05, F[3] + 0.05, 0.24]);
        else K.box('vsw_stein', ...a, 'z');
        K.box('ofenstein', -hw + 0.006, hw - 0.006, -hd + 0.006, hd - 0.006, z + h - 0.003, z + h + 0.003, 'x', N);
        z += h;
      });
      K.teil('Deckplatte');
      K.box('vsw_stein', -hw - 0.02, hw + 0.02, -hd - 0.02, hd + 0.02, z, z + 0.05, 'x');
      top = z + 0.05 - zb;
      feuer(K, F[0], F[1], hd - 0.22, hd - 0.02, F[2], F[3], 5);
      tuer(K, F[0], F[1], hd - 0.004, F[2], F[3]);
      luft(K, 0, hd, z0 + 0.24);
      fz = F[2] + 0.1;
    } else if (o.produkt === 'ofen-guss') {
      // cast iron on curved legs, a bulging body with ribs, a moulded top; the logs lie below
      hw = 0.24;
      hd = 0.19;
      yr = -0.05;
      platte(K, hw, hd, zb, 'vsw_schiefer');
      const z0 = zb + 0.008,
        zk0 = z0 + 0.34,
        zk1 = z0 + 0.8,
        F = [-0.13, 0.13, zk0 + 0.1, zk1 - 0.09];
      K.phase(2);
      ganz(K, 'Ofen', () => {
        K.teil('Fuß');
        for (const sx of [-1, 1])
          for (const sy of [-1, 1]) {
            const x = sx * (hw - 0.03),
              y = sy * (hd - 0.035);
            K.stab('ofen', [x, y, zk0], [x + sx * 0.022, y + sy * 0.012, z0 + 0.16], [0.03, 0.03], { rund: 8 });
            K.stab(
              'ofen',
              [x + sx * 0.022, y + sy * 0.012, z0 + 0.17],
              [x + sx * 0.008, y + sy * 0.004, z0 + 0.012],
              [0.024, 0.024],
              { rund: 8 }
            );
            dreh(
              K,
              'ofen',
              x + sx * 0.008,
              y + sy * 0.004,
              [
                [0.024, z0],
                [0.02, z0 + 0.014],
                [0.012, z0 + 0.02],
              ],
              { seg: 12 }
            );
          }
        K.teil('Holzfach');
        K.box('ofen', -hw + 0.02, hw - 0.02, -hd + 0.03, hd - 0.03, z0 + 0.1, z0 + 0.108, 'x');
        for (let i = 0; i < 4; i++) scheit(K, [0, -0.1 + i * 0.066, z0 + 0.148], 'x', 0.33, 0.035, 41 + i);
        for (let i = 0; i < 3; i++) scheit(K, [0.01, -0.07 + i * 0.066, z0 + 0.208], 'x', 0.32, 0.035, 47 + i);
        K.teil('Ofenkörper');
        K.box('ofen', -hw - 0.012, hw + 0.012, -hd - 0.012, hd + 0.012, zk0 - 0.02, zk0 + 0.012, 'x');
        korpus(
          K,
          'ofen',
          [-hw, hw, -hd, hd, zk0 + 0.012, zk1],
          [F[0] - 0.03, F[1] + 0.03, F[2] - 0.03, F[3] + 0.03, 0.26]
        );
        for (const s of [-1, 1]) {
          K.box(
            'ofen',
            s > 0 ? hw : -hw - 0.007,
            s > 0 ? hw + 0.007 : -hw,
            -hd + 0.035,
            hd - 0.035,
            zk0 + 0.06,
            zk1 - 0.05,
            'z'
          );
          for (let y = -hd + 0.07; y < hd - 0.06; y += 0.036)
            K.pipe('ofen', 'z', [s * (hw + 0.007), y, (zk0 + zk1) / 2], zk1 - zk0 - 0.16, 0.007, { seg: 8 });
        }
        K.teil('Deckplatte');
        K.box('ofen', -hw - 0.02, hw + 0.02, -hd - 0.02, hd + 0.025, zk1, zk1 + 0.014, 'x');
        K.box('ofen', -hw - 0.008, hw + 0.008, -hd - 0.008, hd + 0.012, zk1 + 0.014, zk1 + 0.03, 'x');
        dreh(
          K,
          'ofen',
          0.09,
          0.06,
          [
            [0.075, zk1 + 0.03],
            [0.07, zk1 + 0.036],
            [0.066, zk1 + 0.038],
          ],
          { seg: 22 }
        );
        feuer(K, F[0], F[1], hd - 0.24, hd - 0.02, F[2], F[3], 7);
        tuer(K, F[0], F[1], hd - 0.002, F[2], F[3], { r: 0.034 });
        luft(K, 0, hd + 0.014, zk0 + 0.035);
      });
      top = zk1 + 0.03 - zb;
      kessel(K, -0.12, 0.05, zk1 + 0.03);
      fz = F[2] + 0.1;
    } else {
      // plain steel: a slim body with a large pane, a drawer for the ash, the logs below (the small one stands on legs)
      const kl = o.produkt === 'ofen-klein';
      hw = kl ? 0.2 : 0.25;
      hd = kl ? 0.18 : 0.195;
      yr = -0.06;
      platte(K, hw, hd, zb);
      const z0 = zb + 0.008,
        zu = z0 + (kl ? 0.2 : 0.03),
        zo = z0 + (kl ? 0.72 : 0.85),
        F = kl ? [-0.13, 0.13, z0 + 0.33, z0 + 0.6] : [-0.17, 0.17, z0 + 0.44, z0 + 0.74];
      K.phase(2);
      ganz(K, 'Ofen', () => {
        K.teil('Fuß');
        if (kl)
          for (const sx of [-1, 1])
            for (const sy of [-1, 1])
              K.stab('ofen', [sx * (hw - 0.03), sy * (hd - 0.03), zu + 0.01], [sx * hw, sy * hd, z0], [0.02, 0.02], {
                rund: 8,
              });
        else K.box('ofen', -hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.03, z0, zu, 'x');
        K.teil('Ofenkörper');
        if (kl) korpus(K, 'ofen', [-hw, hw, -hd, hd, zu, zo], [F[0], F[1], F[2], F[3], 0.24]);
        else {
          korpus(K, 'ofen', [-hw, hw, -hd, hd, zu + 0.32, zo], [F[0], F[1], F[2], F[3], 0.26]);
          korpus(K, 'ofen', [-hw, hw, -hd, hd, zu, zu + 0.32], [-hw + 0.02, hw - 0.02, zu + 0.02, zu + 0.3, 0.33]);
          K.teil('Holzfach');
          for (let r = 0; r < 3; r++)
            for (let i = 0; i < 5 - (r === 2 ? 1 : 0); i++)
              scheit(
                K,
                [-0.18 + i * 0.09 + (r % 2) * 0.03, 0.02, zu + 0.06 + r * 0.075],
                'y',
                0.29,
                0.04,
                61 + r * 9 + i
              );
        }
        K.teil('Deckplatte');
        K.box('ofen', -hw - 0.008, hw + 0.008, -hd - 0.008, hd + 0.02, zo, zo + 0.012, 'x');
        top = zo + 0.012 - zb;
        feuer(K, F[0], F[1], hd - 0.22, hd - 0.02, F[2], F[3], 9);
        tuer(K, F[0], F[1], hd - 0.002, F[2], F[3], { r: kl ? 0.03 : 0.04 });
        luft(K, 0, hd, F[2] - 0.075);
      });
      if (kl) {
        dreh(
          K,
          'ofen',
          0.05,
          0.05,
          [
            [0.08, zb + top],
            [0.076, zb + top + 0.006],
            [0.07, zb + top + 0.008],
          ],
          { seg: 22 }
        );
        kessel(K, 0.05, 0.05, zb + top + 0.008);
      }
      fz = F[2] + 0.1;
    }
    if (innen && o.produkt !== 'ofen-speicher') schild(K, hw, hd, zb, Math.min(1.25, top + 0.25));
    const z1 = rohr(K, o, 0, yr, zb + top, dn);
    K.phase(3);
    if (innen) {
      kiste(K, hw + 0.46, -0.05, zb, 0.4, 0.34, 0.34, 2);
      besteck(K, -hw - 0.36, 0, zb);
    }
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    beiwerk(K, o, -hw, -hd);
    K.col(-hw, hw, -hd, hd, zb, zb + top);
    B.top = z1 + 0.15;
    B.info = {
      feuer: { brenn: K.brenn, x: 0, y: hd - 0.045, z: fz, flue: [0, yr, z1 + 0.08], hw: 3, hd: 3, art: 'ofen' },
    };
  }
  // the kitchen range: enamel, a steel plate with rings, oven door, warming rail, towel
  function herd(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      hw = 0.35,
      hd = 0.3,
      z0 = zb + 0.008,
      m = 'vsw_email';
    K.phase(1);
    platte(K, hw, hd, zb, 'vsw_schiefer');
    K.phase(2);
    const F = [-0.29, -0.09, z0 + 0.5, z0 + 0.68],
      O = [-0.02, 0.3, z0 + 0.36, z0 + 0.68];
    ganz(K, 'Herd', () => {
      K.teil('Sockel');
      K.box('ofen', -hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.05, z0, z0 + 0.09, 'x');
      K.teil('Herdkörper');
      korpus(K, m, [-hw, -0.055, -hd, hd, z0 + 0.09, z0 + 0.8], [F[0], F[1], F[2], F[3], 0.24]);
      K.box(m, -0.055, hw, -hd, hd, z0 + 0.09, z0 + 0.8, 'z');
      K.teil('Herdplatte');
      K.box('ofen', -hw - 0.012, hw + 0.012, -hd - 0.012, hd + 0.022, z0 + 0.8, z0 + 0.822, 'x');
      for (const [x, r] of [
        [-0.17, 0.115],
        [0.14, 0.09],
      ])
        for (const f of [1, 0.66, 0.34])
          dreh(
            K,
            'ofen',
            x,
            0.02,
            [
              [r * f, z0 + 0.822 + (1 - f) * 0.003],
              [r * f - 0.004, z0 + 0.826 + (1 - f) * 0.003],
            ],
            { seg: 28 }
          );
      feuer(K, F[0], F[1], hd - 0.2, hd - 0.02, F[2], F[3], 13);
      tuer(K, F[0], F[1], hd - 0.002, F[2], F[3], { r: 0.022 });
      K.teil('Backofentür');
      K.box(m, O[0], O[1], hd, hd + 0.022, O[2], O[3], 'x');
      K.box('glas', O[0] + 0.05, O[1] - 0.05, hd + 0.022, hd + 0.025, O[2] + 0.05, O[3] - 0.09, 'x', {
        cast: false,
        glass: true,
      });
      K.box('sack', O[0] + 0.055, O[1] - 0.055, hd + 0.0215, hd + 0.0225, O[2] + 0.055, O[3] - 0.095, 'x', N);
      K.pipe('stahl', 'x', [(O[0] + O[1]) / 2, hd + 0.05, O[3] - 0.035], 0.24, 0.008, { cap: true });
      for (const x of [O[0] + 0.05, O[1] - 0.05])
        K.pipe('stahl', 'y', [x, hd + 0.035, O[3] - 0.035], 0.03, 0.006, { cap: true });
      // thermometer
      K.pipe('tasse', 'y', [(O[0] + O[1]) / 2, hd + 0.026, O[3] - 0.065], 0.008, 0.022, { cap: true, seg: 16 });
      K.teil('Aschekasten');
      K.box(m, F[0] - 0.02, F[1] + 0.02, hd, hd + 0.018, z0 + 0.3, z0 + 0.44, 'x');
      K.ball('stahl', [(F[0] + F[1]) / 2, hd + 0.032, z0 + 0.37], 0.014);
      K.teil('Holzwagen');
      K.box(m, -hw + 0.04, hw - 0.04, hd, hd + 0.018, z0 + 0.11, z0 + 0.27, 'x');
      K.pipe('stahl', 'x', [0, hd + 0.04, z0 + 0.22], 0.3, 0.007, { cap: true });
      for (const x of [-0.13, 0.13]) K.pipe('stahl', 'y', [x, hd + 0.028, z0 + 0.22], 0.024, 0.005, { cap: true }); // v25-sinn
      // the rail round the plate and a towel on it
      K.teil('Reling');
      const zr = z0 + 0.79,
        yr = hd + 0.075;
      K.pipe('stahl', 'x', [0, yr, zr], 2 * hw + 0.06, 0.008, { cap: true });
      for (const s of [-1, 1])
        K.pipe('stahl', 'y', [s * (hw + 0.02), (yr + hd) / 2, zr], yr - hd, 0.008, { cap: true });
      K.teil('Geschirrtuch');
      K.box('stoff', 0.1, 0.26, yr + 0.008, yr + 0.014, zr - 0.3, zr + 0.01, 'x');
      K.box('stoff', 0.1, 0.26, yr - 0.014, yr - 0.008, zr - 0.2, zr + 0.01, 'x');
      K.box('stoff', 0.1, 0.26, yr - 0.012, yr + 0.012, zr + 0.008, zr + 0.013, 'x');
    });
    K.phase(3);
    // a pot simmers, the kettle beside it
    const zp = z0 + 0.83;
    ganz(K, 'Kochtopf', () => {
      dreh(
        K,
        'ofen',
        -0.17,
        0.02,
        [
          [0.1, zp],
          [0.115, zp + 0.02],
          [0.118, zp + 0.13],
          [0.124, zp + 0.135],
        ],
        { seg: 24 }
      );
      dreh(
        K,
        'ofen',
        -0.17,
        0.02,
        [
          [0.122, zp + 0.135],
          [0.1, zp + 0.15],
          [0.02, zp + 0.162],
        ],
        { seg: 24 }
      );
      K.ball('stahl', [-0.17, 0.02, zp + 0.176], 0.015);
      for (const s of [-1, 1])
        K.box('ofen', -0.17 + s * 0.13 - 0.018, -0.17 + s * 0.13 + 0.018, 0, 0.04, zp + 0.1, zp + 0.112, 'x');
    });
    kessel(K, 0.14, 0.02, zp);
    if (o.zk != null) schild(K, hw, hd, zb, 1.3);
    const z1 = rohr(K, o, 0.22, -0.2, zp - 0.006, (p.w.rohr || 120) / 1000);
    K.phase(3);
    if (o.zk != null) kiste(K, hw + 0.42, 0, zb, 0.36, 0.4, 0.38, 5);
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    beiwerk(K, o, -hw, -hd);
    K.col(-hw, hw, -hd, hd, zb, zb + 0.86);
    B.top = z1 + 0.15;
    B.info = {
      feuer: {
        brenn: K.brenn,
        x: -0.19,
        y: hd - 0.045,
        z: F[2] + 0.08,
        flue: [0.22, -0.2, z1 + 0.08],
        hw: 3,
        hd: 3,
        art: 'ofen',
      },
    };
  }
  // the bath stove: a slim boiler of 100 litres on a small fire box, tap and hand shower
  function bade(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      z0 = zb + 0.008,
      r = 0.19,
      m = 'tasse';
    K.phase(1);
    platte(K, r, r, zb, 'vsw_schiefer');
    K.phase(2);
    ganz(K, 'Feuerung', () => {
      dreh(K, 'ofen', 0, 0, [
        [0.17, z0 + 0.06],
        [0.185, z0 + 0.08],
        [0.185, z0 + 0.46],
        [0.175, z0 + 0.48],
      ]);
      for (const a of [0.8, 2.35, 3.95, 5.5])
        K.pipe('ofen', 'z', [Math.cos(a) * 0.14, Math.sin(a) * 0.14, z0 + 0.035], 0.07, 0.016, { cap: true });
      K.teil('Ofentür');
      K.box('ofen', -0.1, 0.1, 0.14, 0.192, z0 + 0.24, z0 + 0.42, 'x');
      K.box('ofen', -0.085, 0.085, 0.192, 0.202, z0 + 0.255, z0 + 0.405, 'x');
      K.box('glut', -0.03, 0.03, 0.202, 0.204, z0 + 0.3, z0 + 0.31, 'x', N);
      K.pipe('stahl', 'z', [0.065, 0.215, z0 + 0.33], 0.08, 0.007, { cap: true });
      K.box('ofen', -0.1, 0.1, 0.14, 0.192, z0 + 0.1, z0 + 0.2, 'x');
      K.pipe('stahl', 'y', [0, 0.2, z0 + 0.15], 0.02, 0.016, { cap: true });
    });
    ganz(K, 'Kessel', () => {
      dreh(
        K,
        m,
        0,
        0,
        [
          [r - 0.012, z0 + 0.48],
          [r, z0 + 0.5],
          [r, z0 + 1.47],
          [r - 0.03, z0 + 1.51],
          [0.09, z0 + 1.53],
        ],
        { seg: 32 }
      );
      for (const z of [0.52, 1.45]) K.pipe('stahl', 'z', [0, 0, z0 + z], 0.018, r + 0.004, { seg: 32 });
      K.pipe('stahl', 'y', [0, r + 0.004, z0 + 1.25], 0.014, 0.036, { cap: true, seg: 20 });
      K.pipe('tasse', 'y', [0, r + 0.012, z0 + 1.25], 0.004, 0.031, { cap: true, seg: 20 });
      K.box('tomate', -0.002, 0.002, r + 0.014, r + 0.016, z0 + 1.248, z0 + 1.274, 'z', N);
    });
    const zt = z0 + 0.72;
    ganz(K, 'Mischbatterie', () => {
      K.pipe('stahl', 'x', [0, r + 0.05, zt], 0.2, 0.014, { cap: true });
      for (const s of [-1, 1]) {
        K.pipe('stahl', 'y', [s * 0.06, r + 0.022, zt], 0.05, 0.012, { cap: true });
        dreh(
          K,
          'stahl',
          s * 0.115,
          r + 0.05,
          [
            [0.02, zt - 0.018],
            [0.024, zt],
            [0.02, zt + 0.018],
          ],
          { seg: 10 }
        );
      }
      K.stab('stahl', [0, r + 0.05, zt], [0, r + 0.2, zt - 0.02], [0.02, 0.02], { rund: 8 });
      K.pipe('stahl', 'z', [0, r + 0.2, zt - 0.035], 0.04, 0.011, { cap: true });
      // the hose hangs in a bow to the hand shower on its hook
      K.teil('Brauseschlauch');
      const S = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        S.push([0.02 + 0.2 * t, r + 0.06 - 0.03 * t, zt - 0.02 - Math.sin(t * Math.PI) * 0.34 + t * 0.62]);
      }
      for (let i = 0; i < 14; i++) K.stab('stahl', S[i], S[i + 1], [0.012, 0.012], { rund: 6 });
      K.stab('stahl', S[14], [0.2, r + 0.09, zt + 0.72], [0.02, 0.02], { rund: 8 });
      dreh(
        K,
        'stahl',
        0.2,
        r + 0.11,
        [
          [0.036, zt + 0.69],
          [0.03, zt + 0.715],
          [0.012, zt + 0.73],
        ],
        { seg: 14 }
      );
    });
    // cold water comes up, warm goes out
    K.phase(3);
    K.teil('Anschlussrohr');
    for (const [x, zt1] of [
      [-0.1, 0.6],
      [0.1, 1.38],
    ]) {
      K.pipe('vsw_kupfer', 'z', [x, -r - 0.05, zb + zt1 / 2], zt1, 0.009, { cap: true });
      K.pipe('vsw_kupfer', 'y', [x, -r + 0.01, zb + zt1], 0.12, 0.009, { cap: true });
    }
    const z1 = rohr(K, o, 0, 0, z0 + 1.53, (p.w.rohr || 102) / 1000);
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    if (o.produkt === 'badeofen') K.fl('Versorgung', 'Thermische Ablaufsicherung und Sicherheitsgruppe', 1, 'Satz');
    beiwerk(K, o, -r, -r);
    K.col(-r, r, -r, r, zb, zb + 1.55);
    B.top = z1 + 0.15;
    B.info = {
      feuer: { brenn: K.brenn, x: 0, y: r, z: z0 + 0.32, flue: [0, 0, z1 + 0.08], hw: 3, hd: 3, art: 'ofen' },
    };
  }
  // copper pipes at the back of what heats water: supply (up) and return
  function wasserrohre(K, xs, y, zb, zl) {
    K.teil('Heizrohr');
    xs.forEach((x, i) => {
      K.pipe('vsw_kupfer', 'z', [x, y, zb + zl[i] / 2], zl[i], 0.011, { cap: true });
      K.pipe('vsw_kupfer', 'y', [x, y + 0.05, zb + zl[i]], 0.1, 0.011, { cap: true });
      for (const z of [0.12, zl[i] - 0.1]) K.pipe('stahl', 'z', [x, y, zb + z], 0.03, 0.017, { cap: true, seg: 6 });
    });
  }
  // the stove with a water jacket: a wide steel stove, half of its heat goes into the buffer
  function wasserofen(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      z0 = zb + 0.008,
      hw = 0.28,
      hd = 0.24,
      F = [-0.19, 0.19, z0 + 0.5, z0 + 0.86];
    K.phase(1);
    platte(K, hw, hd, zb, 'vsw_schiefer');
    K.phase(2);
    ganz(K, 'Ofen', () => {
      K.teil('Sockel');
      K.box('ofen', -hw + 0.03, hw - 0.03, -hd + 0.03, hd - 0.04, z0, z0 + 0.05, 'x');
      K.teil('Ofenkörper');
      korpus(K, 'ofen', [-hw, hw, -hd, hd, z0 + 0.05, z0 + 1.08], [F[0], F[1], F[2], F[3], 0.28]);
      for (const s of [-1, 1])
        K.box(
          'vsw_stein',
          s > 0 ? hw : -hw - 0.03,
          s > 0 ? hw + 0.03 : -hw,
          -hd + 0.01,
          hd - 0.02,
          z0 + 0.06,
          z0 + 1.07,
          'z'
        );
      K.teil('Deckplatte');
      K.box('vsw_stein', -hw - 0.035, hw + 0.035, -hd - 0.005, hd + 0.015, z0 + 1.08, z0 + 1.11, 'x');
      feuer(K, F[0], F[1], hd - 0.24, hd - 0.02, F[2], F[3], 15);
      tuer(K, F[0], F[1], hd - 0.002, F[2], F[3], { r: 0.05 });
      luft(K, 0, hd, z0 + 0.38);
      K.teil('Klappe');
      K.box('ofen', -hw + 0.02, hw - 0.02, hd, hd + 0.012, z0 + 0.08, z0 + 0.33, 'x');
      K.ball('stahl', [0, hd + 0.026, z0 + 0.28], 0.014);
    });
    K.phase(3);
    wasserrohre(K, [-0.18, 0.18], -hd - 0.1, zb, [0.95, 0.25]);
    K.teil('Manometer');
    K.pipe('stahl', 'y', [-0.18, -hd - 0.02, zb + 1.0], 0.02, 0.028, { cap: true, seg: 16 });
    const z1 = rohr(K, o, 0, -0.08, z0 + 1.11, 0.15);
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    K.fl('Versorgung', 'Thermische Ablaufsicherung und Sicherheitsgruppe', 1, 'Satz');
    beiwerk(K, o, -hw, -hd);
    K.col(-hw - 0.03, hw + 0.03, -hd, hd, zb, zb + 1.12);
    B.top = z1 + 0.15;
    B.info = {
      feuer: {
        brenn: K.brenn,
        x: 0,
        y: hd - 0.045,
        z: F[2] + 0.12,
        flue: [0, -0.08, z1 + 0.08],
        hw: 3,
        hd: 3,
        art: 'ofen',
      },
    };
  }
  // the bench stove: a small storage stove in lime plaster, its warm flue runs through a tiled bench beside it before it rises
  function bank(K, T0, o, B) {
    const zb = o.zb || 0,
      bl = 1.35, // the bench
      hd = 0.3,
      x0 = -(bl + 0.6) / 2,
      xo = x0 + 0.6, // stove from x0 to xo, bench from xo
      xe = xo + bl,
      z0 = zb + 0.008,
      F = [x0 + 0.15, xo - 0.15, z0 + 0.42, z0 + 0.74],
      cx = (x0 + xo) / 2;
    K.phase(1);
    K.teil('Funkenschutzplatte');
    // bricks laid flat in half bond, a finger's width of joint
    {
      const bx0 = x0 - 0.05,
        bx1 = xe + 0.02,
        by0 = -hd - 0.04,
        by1 = hd + 0.5;
      K.box('vsw_putz', bx0, bx1, by0, by1, zb, zb + 0.004, 'x', N);
      for (let r = 0, y = by0; y < by1 - 0.03; r++, y += 0.125)
        for (let q = 0, x = bx0 - (r % 2) * 0.125; x < bx1 - 0.03; q++, x += 0.25) {
          const u = Math.max(bx0, x) + 0.004,
            v = Math.min(bx1, x + 0.25) - 0.004;
          if (v - u > 0.03)
            K.box(
              rnd(r * 13 + q) > 0.6 ? 'vsw_klinker2' : 'klinker',
              u,
              v,
              y + 0.004,
              Math.min(by1, y + 0.125) - 0.004,
              zb + 0.002,
              zb + 0.008,
              'x',
              N
            );
        }
    }
    K.phase(2);
    K.teil('Ofenkörper');
    korpus(K, 'vsw_putz', [x0, xo, -hd, hd, z0, z0 + 1.5], [F[0] - 0.05, F[1] + 0.05, F[2] - 0.05, F[3] + 0.05, 0.28]);
    // softened corners: round bars set into the edges
    for (const x of [x0, xo]) K.pipe('vsw_putz', 'z', [x, hd, z0 + 0.75], 1.5, 0.018, { cap: true, seg: 10 });
    K.pipe('vsw_putz', 'x', [cx, hd, z0 + 1.5], 0.6, 0.018, { cap: true, seg: 10 });
    // a stepped top, a niche for the kettle
    K.box('vsw_putz', x0 + 0.05, xo - 0.05, -hd, hd - 0.06, z0 + 1.5, z0 + 1.62, 'x');
    K.box('vsw_putz', x0 + 0.1, xo - 0.1, -hd, hd - 0.13, z0 + 1.62, z0 + 1.72, 'x');
    ganz(K, 'Ofentür', () => {
      feuer(K, F[0], F[1], hd - 0.24, hd - 0.02, F[2] - 0.045, F[3], 17); // (v25-sinn: on the floor of its chamber)
      tuer(K, F[0], F[1], hd - 0.002, F[2], F[3]);
      luft(K, cx, hd, z0 + 0.3);
      // (v25-sinn: the iron frame the door hangs in – a gap of 4 cm ran round it into the fire)
      K.teil('Ofentür');
      const r0 = 0.03,
        r1 = 0.062;
      for (const [a, b, c, d] of [
        [F[0] - r1, F[1] + r1, F[2] - r1, F[2] - r0],
        [F[0] - r1, F[1] + r1, F[3] + r0, F[3] + r1],
        [F[0] - r1, F[0] - r0, F[2] - r0, F[3] + r0],
        [F[1] + r0, F[1] + r1, F[2] - r0, F[3] + r0],
      ])
        K.box('ofen', a, b, hd - 0.02, hd + 0.006, c, d, 'x', N);
    });
    K.phase(3);
    K.teil('Ofenbank');
    K.box('vsw_putz', xo, xe, -hd, hd - 0.04, z0, z0 + 0.38, 'x');
    K.pipe('vsw_putz', 'z', [xe, hd - 0.04, z0 + 0.19], 0.38, 0.018, { cap: true, seg: 10 });
    // hand-made tiles on the seat, each a little different in height
    K.teil('Kachel');
    const n = 6,
      tw = bl / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < 3; j++) {
        const d = (2 * hd - 0.02) / 3,
          y = -hd + j * d,
          h = 0.022 + rnd(i * 5 + j) * 0.003;
        K.box(
          (i * 7 + j * 3) % 5 === 0 ? 'vsw_kachel2' : 'vsw_kachel',
          xo + i * tw + 0.003,
          xo + (i + 1) * tw - 0.003,
          y + 0.003,
          y + d - 0.003,
          z0 + 0.38,
          z0 + 0.38 + h,
          'x'
        );
      }
    // the backrest, a cushion and a folded blanket
    K.teil('Lehne');
    K.box('vsw_putz', xo, xe, -hd, -hd + 0.09, z0 + 0.38, z0 + 0.86, 'x');
    // (v25-sinn: the board, the cushion and the blanket keep clear of the stove and of the hot pipe, which rose through the cushion)
    K.box('moebel', xo + 0.1, xe - 0.4, -hd - 0.005, -hd + 0.11, z0 + 0.86, z0 + 0.885, 'x');
    K.teil('Kissen');
    for (const [e, t] of [
      [0, 0.035],
      [0.025, 0.07],
      [0.06, 0.1],
      [0.11, 0.12],
    ])
      K.box(
        'stoff',
        xe - 0.86 + e,
        xe - 0.48 - e,
        -hd + 0.16 - t / 2,
        -hd + 0.16 + t / 2,
        z0 + 0.41 + e,
        z0 + 0.77 - e,
        'z'
      );
    K.box('teppich', xo + 0.1, xo + 0.44, -hd + 0.13, -hd + 0.42, z0 + 0.4, z0 + 0.45, 'x');
    K.box('stoff', xo + 0.11, xo + 0.43, -hd + 0.14, -hd + 0.41, z0 + 0.45, z0 + 0.48, 'x');
    K.teil('Putzdeckel');
    K.box('ofen', xe - 0.3, xe - 0.16, hd - 0.04, hd - 0.032, z0 + 0.1, z0 + 0.2, 'x');
    const z1 = rohr(K, o, xe - 0.16, -hd + 0.2, z0 + 0.4, 0.15);
    K.phase(2);
    K.fl('Versorgung', P['ofen-speicher'].name, 1, 'Stück');
    K.phase(3);
    K.fl('Versorgung', 'Sitzbank aus Lehm und Ziegeln mit Warmluftzug', 1, 'Satz');
    beiwerk(K, o, x0, -hd);
    K.col(x0, xo, -hd, hd, zb, zb + 1.7);
    K.col(xo, xe, -hd, hd - 0.04, zb, zb + 0.4);
    K.walk(xo, xe, -hd, hd - 0.04, zb + 0.41);
    B.top = z1 + 0.15;
    B.info = {
      feuer: {
        brenn: K.brenn,
        x: cx,
        y: hd - 0.045,
        z: F[2] + 0.1,
        flue: [xe - 0.16, -hd + 0.2, z1 + 0.08],
        hw: 3,
        hd: 3,
        art: 'ofen',
      },
    };
  }
  // the smallest log boiler there is: a steel box with two doors, a fan, a control panel
  function vergaser(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      z0 = zb + 0.06,
      hw = 0.31,
      hd = 0.38;
    K.phase(1);
    K.teil('Sockel');
    K.box('beton', -hw - 0.06, hw + 0.06, -hd - 0.06, hd + 0.06, zb, z0, 'x');
    K.phase(2);
    ganz(K, 'Kessel', () => {
      K.teil('Kesselkörper');
      K.box('vsw_blech', -hw, hw, -hd, hd - 0.02, z0 + 0.03, z0 + 1.12, 'z');
      K.box('ofen', -hw + 0.02, hw - 0.02, -hd + 0.02, hd - 0.04, z0, z0 + 0.03, 'x');
      for (const [a, b] of [
        [0.62, 0.98],
        [0.16, 0.54],
      ]) {
        K.teil('Kesseltür');
        K.box('ofen', -0.2, 0.2, hd - 0.02, hd + 0.03, z0 + a, z0 + b, 'x');
        for (const z of [a + 0.06, b - 0.06])
          K.pipe('ofen', 'z', [-0.215, hd + 0.01, z0 + z], 0.07, 0.012, { cap: true });
        K.stab('stahl', [0.13, hd + 0.05, z0 + (a + b) / 2], [0.24, hd + 0.05, z0 + (a + b) / 2 - 0.03], [0.02, 0.02], {
          rund: 8,
        });
        K.pipe('stahl', 'y', [0.13, hd + 0.04, z0 + (a + b) / 2], 0.03, 0.016, { cap: true });
      }
      K.pipe('glut', 'y', [0, hd + 0.031, z0 + 0.35], 0.003, 0.02, { cap: true, seg: 14, cast: false });
      K.teil('Regelung');
      K.box('sack', -hw + 0.02, hw - 0.02, hd - 0.1, hd - 0.01, z0 + 1.02, z0 + 1.12, 'x');
      K.box('tasse', -0.2, -0.08, hd - 0.01, hd - 0.006, z0 + 1.05, z0 + 1.1, 'x', N);
      for (const x of [0.02, 0.1, 0.18]) K.pipe('stahl', 'y', [x, hd - 0.002, z0 + 1.07], 0.014, 0.013, { cap: true });
      K.teil('Gebläse');
      K.pipe('ofen', 'y', [0, -hd - 0.06, z0 + 0.86], 0.12, 0.08, { cap: true, seg: 18 });
    });
    K.phase(3);
    wasserrohre(K, [-0.2, 0.2], -hd - 0.1, zb, [1.05, 0.22]);
    K.pipe('ofen', 'y', [0, -hd - 0.1, z0 + 1.0], 0.2, 0.075, { seg: 18 });
    dreh(
      K,
      'ofen',
      0,
      -hd - 0.2,
      [
        [0.085, z0 + 0.9],
        [0.085, z0 + 1.08],
      ],
      { seg: 20 }
    );
    const z1 = rohr(K, o, 0, -hd - 0.2, z0 + 1.08, 0.15);
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    K.fl('Versorgung', 'Thermische Ablaufsicherung und Sicherheitsgruppe', 1, 'Satz');
    beiwerk(K, o, -hw, -hd);
    K.col(-hw, hw, -hd, hd, zb, z0 + 1.12);
    B.top = z1 + 0.15;
    B.info = {
      feuer: { brenn: K.brenn, x: 0, y: hd, z: z0 + 0.35, flue: [0, -hd - 0.2, z1 + 0.08], hw: 3, hd: 3, art: 'ofen' },
    };
  }
  // the buffer: a cylinder in a silver-grey jacket with a zip, thermometers one above the other – hot stays on top
  function puffer(K, T0, o, B) {
    const p = P[o.produkt],
      zb = o.zb || 0,
      r = p.w.mass[0] / 2,
      h = p.w.mass[2];
    K.phase(1);
    K.teil('Fuß');
    dreh(K, 'ofen', 0, 0, [
      [r - 0.12, zb],
      [r - 0.12, zb + 0.08],
    ]);
    K.phase(2);
    ganz(K, 'Speicher', () => {
      dreh(
        K,
        'vsw_mantel',
        0,
        0,
        [
          [r - 0.03, zb + 0.08],
          [r, zb + 0.12],
          [r, zb + h - 0.12],
          [r - 0.05, zb + h - 0.03],
          [r - 0.16, zb + h],
        ],
        { seg: 40 }
      );
      K.box('sack', -0.012, 0.012, -r - 0.004, -r + 0.01, zb + 0.14, zb + h - 0.14, 'z', N);
    });
    K.phase(3);
    ganz(K, 'Thermometer', () => {
      for (const z of [0.4, 0.8, 1.2, 1.5]) {
        K.pipe('stahl', 'y', [0, r + 0.006, zb + z], 0.02, 0.034, { cap: true, seg: 18 });
        K.pipe('tasse', 'y', [0, r + 0.017, zb + z], 0.003, 0.029, { cap: true, seg: 18 });
        const w = 2.4 - z * 1.7;
        K.stab(
          'tomate',
          [0, r + 0.02, zb + z],
          [Math.sin(w) * -0.022, r + 0.02, zb + z + Math.cos(w) * 0.022],
          [0.003, 0.002],
          N
        );
      }
    });
    K.teil('Heizrohr');
    for (const [s, z] of [
      [-1, 0.25],
      [-1, 1.45],
      [1, 0.25],
      [1, 1.45],
    ]) {
      K.pipe('vsw_kupfer', 'x', [s * (r + 0.07), 0, zb + z], 0.16, 0.014, { cap: true });
      K.pipe('stahl', 'x', [s * (r + 0.02), 0, zb + z], 0.03, 0.026, { cap: true, seg: 6 });
      K.box(
        'tomate',
        s * (r + 0.09) - 0.035,
        s * (r + 0.09) + 0.035,
        0.02,
        0.028,
        zb + z + 0.012,
        zb + z + 0.022,
        'x',
        N
      );
      K.pipe('vsw_kupfer', 'z', [s * (r + 0.15), 0, zb + z / 2], z, 0.014, { cap: true });
    }
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    K.col(-r, r, -r, r, zb, zb + h);
    B.top = zb + h + 0.05;
  }
  // a rocket stove for the meadow: an elbow of steel, three pan rests, twigs in its mouth, an iron pan
  function rakete(K, T0, o, B) {
    const p = P[o.produkt],
      zs = 0.42; // it stands on a round of a trunk: cooking at a sensible height
    K.phase(1);
    K.teil('Hackklotz');
    dreh(
      K,
      'stamm',
      0,
      0,
      [
        [0.25, 0],
        [0.225, 0.1],
        [0.22, zs],
      ],
      { cap: false, seg: 22 }
    );
    K.pipe('scheitend', 'z', [0, 0, zs - 0.002], 0.006, 0.221, { cap: true, seg: 22 });
    K.phase(2);
    ganz(K, 'Raketenofen', () => {
      dreh(
        K,
        'ofen',
        0,
        0,
        [
          [0.115, zs + 0.002],
          [0.115, zs + 0.02],
          [0.1, zs + 0.03],
          [0.1, zs + 0.3],
          [0.115, zs + 0.31],
          [0.115, zs + 0.325],
        ],
        { seg: 24 }
      );
      K.pipe('stahl', 'z', [0, 0, zs + 0.315], 0.026, 0.07, { seg: 20 });
      K.box('ofen', -0.055, 0.055, 0.08, 0.16, zs + 0.05, zs + 0.16, 'x');
      K.box('glut', -0.043, 0.043, 0.16, 0.163, zs + 0.09, zs + 0.15, 'x', N);
      K.box('ofen', -0.06, 0.06, 0.155, 0.34, zs + 0.045, zs + 0.053, 'y');
      for (let i = 0; i < 5; i++)
        K.stab(
          'scheit',
          [-0.035 + i * 0.017, 0.16, zs + 0.075],
          [-0.05 + i * 0.026 + rnd(i) * 0.01, 0.46 + rnd(i + 3) * 0.06, zs + 0.085 + rnd(i + 7) * 0.02],
          [0.017, 0.017],
          { rund: 7 }
        );
      for (const s of [-1, 1]) {
        K.stab('stahl', [s * 0.108, 0, zs + 0.17], [s * 0.14, 0, zs + 0.17], [0.01, 0.01], { rund: 6 });
        K.pipe('stiel', 'z', [s * 0.145, 0, zs + 0.17], 0.12, 0.012, { cap: true });
      }
      K.teil('Topfauflage');
      for (let i = 0; i < 3; i++) {
        const w = i * 2.094 + 0.5;
        K.stab(
          'ofen',
          [Math.cos(w) * 0.05, Math.sin(w) * 0.05, zs + 0.34],
          [Math.cos(w) * 0.112, Math.sin(w) * 0.112, zs + 0.34],
          [0.01, 0.03]
        );
      }
    });
    K.teil('Pfanne');
    const zp = zs + 0.356;
    dreh(
      K,
      'ofen',
      0,
      0,
      [
        [0.125, zp],
        [0.15, zp + 0.045],
        [0.156, zp + 0.048],
      ],
      { seg: 28, cap: false }
    );
    K.pipe('ofen', 'z', [0, 0, zp + 0.004], 0.006, 0.128, { cap: true, seg: 28 });
    K.stab('ofen', [-0.15, 0, zp + 0.035], [-0.36, 0.02, zp + 0.075], [0.03, 0.012]);
    // potatoes and onions in it
    for (let i = 0; i < 9; i++)
      K.ball(
        i % 3 ? 'zitrone' : 'orange',
        [(rnd(i + 20) - 0.5) * 0.17, (rnd(i + 40) - 0.5) * 0.17, zp + 0.016],
        0.017,
        0.7
      );
    // a bundle of dry twigs beside the block
    K.phase(3);
    K.teil('Reisig');
    for (let i = 0; i < 16; i++) {
      const y = -0.05 + rnd(i) * 0.13,
        z = 0.03 + rnd(i + 5) * 0.1,
        x = 0.36 + rnd(i + 9) * 0.05;
      K.stab(
        'scheit',
        [x, y - 0.22, z],
        [x + 0.03 * (rnd(i + 2) - 0.5), y + 0.2, z + 0.02 * rnd(i + 3)],
        [0.014 + 0.01 * rnd(i + 1), 0.014 + 0.01 * rnd(i + 1)],
        { rund: 6 }
      );
    }
    K.phase(2);
    K.fl('Versorgung', p.name, 1, 'Stück');
    K.col(-0.25, 0.25, -0.25, 0.25, 0, zs + 0.32);
    B.top = 0.85;
    B.info = {
      feuer: { brenn: K.brenn, x: 0, y: 0.15, z: zs + 0.12, flue: [0, 0, zs + 0.45], hw: 2, hd: 2, art: 'ofen' },
    };
  }
  // ---------------- wood ----------------
  // a round stack (Holzhausen): rings of logs lying towards the middle, slightly falling outwards, bark up; a roof of logs like shingles; it stands on pallets
  function hausen(K, T0, o, B) {
    const R = o.w / 2,
      H = o.h,
      z0 = 0.13,
      zr = H - 0.28 * R - 0.1,
      hs = 0.115, // a course
      n = Math.max(4, Math.round((zr - z0) / hs));
    K.phase(1);
    K.teil('Palette');
    for (let x = -R * 0.72; x <= R * 0.72; x += 0.145) {
      const l = Math.sqrt(Math.max(0, (R * 0.8) ** 2 - x * x));
      K.box('kiste', x - 0.05, x + 0.05, -l, l, z0 - 0.022, z0, 'y');
    }
    for (const y of [-R * 0.5, 0, R * 0.5]) {
      const l = Math.sqrt((R * 0.8) ** 2 - y * y);
      K.box('kiste', -l, l, y - 0.05, y + 0.05, 0, z0 - 0.022, 'x');
    }
    K.phase(2);
    K.teil('Scheitring');
    const lang = 0.33,
      m = Math.round((2 * Math.PI * R) / 0.135);
    // the dark inside
    K.pipe('erde', 'z', [0, 0, (z0 + zr) / 2], zr - z0, R - lang * 0.72, { cap: true, seg: 24, cast: false });
    for (let k = 0; k < n; k++) {
      const z = z0 + (k + 0.5) * ((zr - z0) / n),
        Rk = R * (1 - 0.02 * Math.sin((k / n) * 3.1)) - 0.012 * (k % 2);
      for (let i = 0; i < m; i++) {
        const s = k * 97 + i,
          w = ((i + (k % 2) * 0.5 + (rnd(s) - 0.5) * 0.22) / m) * 2 * Math.PI,
          c = Math.cos(w),
          si = Math.sin(w),
          a = Rk + (rnd(s + 0.4) - 0.5) * 0.05,
          q = 0.088 + rnd(s + 0.7) * 0.045,
          hh = 0.082 + rnd(s + 0.2) * 0.04;
        holzstueck(
          K,
          [c * a, si * a, z - 0.012 + (rnd(s + 0.6) - 0.5) * 0.02],
          [c * (a - lang), si * (a - lang), z + 0.012],
          q,
          hh,
          s
        );
      }
    }
    K.phase(3);
    K.teil('Scheitdach');
    // the roof: three rings of logs bark up, each lying over the next lower one
    for (const [r0, zz, mm] of [
      // (v25-sinn: 3 cm lower – it hung above the stack)
      [R + 0.03, zr + 0.02, m * 0.9],
      [R * 0.74, zr + 0.02 + 0.27 * R * 0.36, m * 0.68],
      [R * 0.46, zr + 0.02 + 0.27 * R * 0.72, m * 0.42],
    ]) {
      const g = Math.round(mm);
      for (let i = 0; i < g; i++) {
        const s = 5000 + i + g * 13,
          w = ((i + (rnd(s) - 0.5) * 0.3) / g) * 2 * Math.PI,
          c = Math.cos(w),
          si = Math.sin(w),
          a = r0 + (rnd(s + 0.4) - 0.5) * 0.05,
          e = Math.max(0.03, a - 0.36),
          dz = (a - e) * 0.42;
        holzstueck(K, [c * a, si * a, zz], [c * e, si * e, zz + dz], 0.13 + rnd(s + 0.7) * 0.03, 0.05, s, true);
      }
    }
    K.pipe('erde', 'z', [0, 0, zr + 0.13 * R], 0.26 * R, 0.1, { r2: R - 0.16, cap: true, seg: 24, cast: false });
    K.col(-R * 0.86, R * 0.86, -R * 0.86, R * 0.86, 0, H * 0.9);
    K.phase(1);
    K.fl('Versorgung', 'Paletten als Unterlage', Math.max(2, Math.round((R * R * Math.PI) / 0.96)), 'Stück');
    B.top = H;
  }
  // one split log from its outer to its inner end: the light split faces and a cap of bark
  function holzstueck(K, a, b, w, h, s, dach) {
    const rot = rnd(s + 0.1);
    if (dach || rot > 0.72) {
      // bark up: a half log
      K.stab('scheitend', a, b, [w * 0.94, h * 0.55]);
      const u = [0, 0, h * 0.42];
      K.stab(
        'scheit',
        a.map((v, i) => v + u[i]),
        b.map((v, i) => v + u[i]),
        [w, h * 0.5],
        { rund: dach ? 0 : 0 }
      );
    } else if (rot > 0.4) K.stab(rot > 0.56 ? 'scheitend' : 'vsw_scheit2', a, b, [w * 0.9, h]);
    else {
      // a round one, or turned on its edge
      K.stab(rot > 0.2 ? 'vsw_scheit2' : 'scheitend', a, b, [h * 1.05, h * 1.05], { rund: rot > 0.2 ? 5 : 3 });
    }
  }
  // ---------------- insulation: a piece of the wall cut open, layer by layer, to look at and to touch ----------------
  function daemmung(K, T0, o, B) {
    const w = VSWHAUS.warmOk({ stoff: o.stoff, cm: +o.cm, glas: o.glas }),
      zb = o.zb || 0,
      d = Math.max(0.06, w.cm / 100),
      W = 0.86,
      H = 1.25,
      z0 = zb + 0.06,
      x0 = -W / 2,
      st = 0.06, // a stud
      m = 'vsw_' + (w.stoff === 'keine' ? 'holzfaser' : w.stoff);
    const y0 = -d / 2; // outside at −y, the room at +y
    K.phase(1);
    K.teil('Fuß');
    for (const s of [-1, 1])
      K.box('holz', s * (W / 2 - 0.09) - 0.04, s * (W / 2 - 0.09) + 0.04, -0.27, 0.27, zb, z0, 'y');
    K.teil('Ständer');
    K.box('holz', x0, x0 + W, y0, y0 + d, z0, z0 + 0.06, 'x');
    for (const x of [x0, x0 + 0.62, x0 + W - st]) K.box('holz', x, x + st, y0, y0 + d, z0 + 0.06, z0 + H, 'z');
    K.box('holz', x0, x0 + W, y0, y0 + d, z0 + H, z0 + H + 0.06, 'x');
    if (w.stoff !== 'keine') {
      K.phase(2);
      K.teil('Dämmung');
      // two mats, the upper one pushed in with a slight bulge
      const g = [z0 + 0.06, z0 + 0.66, z0 + H];
      for (let i = 0; i < 2; i++) {
        K.box(m, x0 + st, x0 + 0.62, y0 + 0.002, y0 + d + (i ? 0.004 : 0.001), g[i] + 0.002, g[i + 1] - 0.003, 'x');
        K.box(m, x0 + 0.62 + st, x0 + W - st, y0 + 0.002, y0 + d + 0.002, g[i] + 0.002, g[i + 1] - 0.003, 'x');
      }
    }
    // outside: soft board, battens, upright boards – each a step shorter so that one sees them all
    K.phase(3);
    K.teil('Holzfaserplatte');
    K.box('vsw_weich', x0, x0 + W * 0.86, y0 - 0.022, y0, z0, z0 + H + 0.06, 'x');
    K.teil('Lattung');
    for (const z of [0.08, 0.6, 1.12])
      K.box('holz', x0, x0 + W * 0.7, y0 - 0.052, y0 - 0.022, z0 + z, z0 + z + 0.05, 'x');
    K.teil('Außenschalung');
    for (let i = 0; i < 4; i++)
      K.box('moebel', x0 + i * 0.137, x0 + i * 0.137 + 0.132, y0 - 0.074, y0 - 0.052, z0 - 0.02, z0 + H + 0.08, 'z');
    // inside: the vapour brake with its taped joint, the lining
    K.phase(3);
    K.teil('Dampfbremse');
    K.box('vsw_bahn', x0, x0 + W * 0.62, y0 + d + 0.005, y0 + d + 0.007, z0, z0 + H + 0.06, 'x');
    K.box('vsw_band', x0, x0 + W * 0.62, y0 + d + 0.007, y0 + d + 0.008, z0 + 0.62, z0 + 0.68, 'x', N);
    K.teil('Innenschalung');
    for (let i = 0; i < 9; i++)
      K.box(
        'boden',
        x0,
        x0 + W * (i < 5 ? 0.42 : 0.3),
        y0 + d + 0.008,
        y0 + d + 0.023,
        z0 + i * 0.146 + 0.001,
        z0 + i * 0.146 + 0.143,
        'x'
      );
    // the bread knife that cuts the mats, a piece left over
    K.phase(2);
    K.teil('Zuschnitt');
    if (w.stoff !== 'keine') K.box(m, W / 2 + 0.12, W / 2 + 0.52, -0.2, 0.2, zb, zb + d, 'x');
    K.box('stahl', W / 2 + 0.16, W / 2 + 0.42, 0.02, 0.05, zb + d + 0.001, zb + d + 0.004, 'x', N);
    K.box('stiel', W / 2 + 0.42, W / 2 + 0.53, 0.018, 0.05, zb + d, zb + d + 0.018, 'x');
    K.col(-W / 2, W / 2, -d / 2 - 0.07, d / 2 + 0.03, zb, z0 + H);
    // the list: what the whole building needs (o.aw, o.ad, o.ab, o.ag: its walls, roof, floor, panes in m² – vs_waerme_ort.js)
    const A = (o.aw || 0) + (o.ad || 0) + (o.ab || 0) || 1.1, // (on its own: just the piece)
      name = {
        holzfaser: 'Holzfaser zwischen die Ständer',
        hanf: 'Hanf zwischen die Ständer',
        zellulose: 'Zellulose in die Fächer',
      }[w.stoff];
    if (A > 0 && name) {
      K.phase(2);
      K.fl('Versorgung', `${name}, ${w.cm} cm`, Math.round(A * 0.9 * 10) / 10);
      K.phase(3);
      K.fl('Versorgung', 'Holzfaserplatte 22 mm als Windschutz', Math.round((o.aw || 0) * 10) / 10);
      K.phase(3);
      K.fl('Versorgung', 'Dampfbremse feuchtevariabel mit Klebeband', Math.round(A * 1.1 * 10) / 10);
      K.fl('Versorgung', 'Innenschalung Fichte 15 mm', Math.round(((o.aw || 0) + (o.ad || 0)) * 10) / 10);
    }
    if (o.ag > 0 && w.glas !== 'einfach')
      K.fl('Versorgung', w.glas === 'zwei' ? 'Zweifachglas' : 'Dreifachglas', Math.round(o.ag * 10) / 10);
    B.top = z0 + H + 0.1;
  }
  // the carbon monoxide alarm at breathing height beside the bed: on a stool with matches and a torch
  function melder(K, T0, o, B) {
    const zb = o.zb || 0,
      z = zb + 0.45;
    K.phase(1);
    ganz(K, 'Hocker', () => {
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          K.stab('moebel', [sx * 0.11, sy * 0.1, z - 0.03], [sx * 0.15, sy * 0.14, zb], [0.032, 0.032], { rund: 10 });
      for (const sy of [-1, 1])
        K.stab('moebel', [-0.137, sy * 0.126, zb + 0.16], [0.137, sy * 0.126, zb + 0.16], [0.02, 0.02], { rund: 8 });
      dreh(
        K,
        'moebel',
        0,
        0,
        [
          [0.15, z - 0.032],
          [0.165, z - 0.022],
          [0.165, z - 0.006],
          [0.158, z],
        ],
        { seg: 28 }
      );
    });
    K.phase(2);
    ganz(K, 'Melder', () => {
      // a white disc on its foot, leaning back a little: display, test button, slots
      const x = -0.03,
        zm = z + 0.062;
      K.box('tasse', x - 0.035, x + 0.035, -0.04, 0.02, z, z + 0.008, 'x');
      K.pipe('tasse', 'y', [x, -0.01, zm], 0.03, 0.06, { cap: true, seg: 28 });
      K.pipe('tasse', 'y', [x, 0.008, zm], 0.008, 0.054, { cap: true, seg: 28 });
      K.box('sack', x - 0.024, x + 0.024, 0.012, 0.0135, zm + 0.008, zm + 0.028, 'x', N);
      K.pipe('vsw_mantel', 'y', [x, 0.0135, zm - 0.018], 0.004, 0.012, { cap: true, seg: 16 });
      for (let i = -2; i <= 2; i++)
        K.box(
          'sack',
          x - 0.018,
          x + 0.018,
          0.0118,
          0.0126,
          zm - 0.036 - i * 0.0022 - 0.0005,
          zm - 0.036 - i * 0.0022 + 0.0005,
          'x',
          N
        );
      K.pipe('blatthell', 'y', [x + 0.036, 0.0125, zm + 0.018], 0.002, 0.003, { cap: true, seg: 8, cast: false });
    });
    K.teil('Taschenlampe');
    K.pipe('sack', 'x', [0.05, 0.09, z + 0.015], 0.11, 0.013, { cap: true });
    K.pipe('stahl', 'x', [-0.012, 0.09, z + 0.018], 0.03, 0.018, { cap: true });
    K.teil('Streichhölzer');
    K.box('kiste', 0.07, 0.12, -0.03, 0.005, z, z + 0.014, 'x');
    K.box('tomate', 0.07, 0.12, 0.005, 0.0055, z + 0.002, z + 0.012, 'x', N);
    K.col(-0.16, 0.16, -0.15, 0.15, zb, z);
    K.phase(2);
    K.fl('Versorgung', P.melder.name, 1, 'Stück');
    B.top = z + 0.13;
  }
  // ---------------- an insulated house from inside: boards over studs and rafters, a reveal round every opening ----------------
  // K the kit, o its options, B what haus() of gb_bau.js hands back (WALLS, OPS, R, RF, zf), cut: a wall's rectangles round its openings
  function innenhaut(K, o, B, cut) {
    if (!B.WALLS || !B.R) return;
    const T = 0.09,
      D = 0.015,
      { WALLS, OPS, R, RF, zf, zE } = B,
      hw = o.w / 2 - T,
      hd = o.d / 2 - T,
      m = 'liner';
    K.phase(6);
    K.teil('Innenschalung');
    const quer = (W, a0, a1, p, q, z0, z1) => {
      const t0 = W.t - W.out * q,
        t1 = W.t - W.out * p;
      if (W.run === 'x') K.box(m, a0, a1, Math.min(t0, t1), Math.max(t0, t1), z0, z1, 'z', N);
      else K.box(m, Math.min(t0, t1), Math.max(t0, t1), a0, a1, z0, z1, 'z', N);
    };
    const sattel = R.kind === 'sattel',
      halb = R.ax === 'y' ? hw : hd; // half the span inside
    // what the room has already: boards or plaster of its own choice (gbau/gb_innen_raum.js), the lining a bigger budget brings (gbau/gb_budget_bau.js)
    const hat = n => K.P.find(p => p.bt === n),
      wandDa = !!hat('Innenverkleidung'),
      deckeDa = !!hat('Innendecke'),
      farbe = hat('Deckenbretter');
    for (const k of wandDa ? [] : ['v', 'h', 'l', 'r']) {
      const W = WALLS[k],
        h = W.run === 'x' ? hw : hd,
        ops = (OPS[k] || []).map(e => ({ a0: e.a0 - 0.01, a1: e.a1 + 0.01, s: e.s - 0.01, h: e.h + 0.01 })),
        // the walls under the eaves reach up to the boards under the rafters
        oben = W.run === R.ax ? RF.under(sattel ? halb : W.out * halb) - 0.012 : zf + W.top - 0.02;
      for (const [a0, a1, z0, z1] of cut(-h, h, zf, oben, ops)) if (a1 - a0 > 0.005) quer(W, a0, a1, T, T + D, z0, z1);
    }
    // the triangles of the gables, the wedges of a mono-pitch roof
    const u = b => RF.under(b) - 0.018,
      ende = R.ax === 'y' ? hd : hw;
    for (const s of wandDa ? [] : [-1, 1]) {
      const a = s > 0 ? ende - D : -ende,
        z = zE - 0.02;
      if (sattel)
        K.prism(
          m,
          R.ax,
          a,
          a + D,
          [
            [-halb, z],
            [halb, z],
            [halb, Math.max(z, u(halb))],
            [0, u(0)],
            [-halb, Math.max(z, u(halb))],
          ],
          N
        );
      else
        K.prism(
          m,
          R.ax,
          a,
          a + D,
          [
            [-halb, z],
            [halb, z],
            [halb, Math.max(z, u(halb))],
            [-halb, Math.max(z, u(-halb))],
          ],
          N
        );
    }
    // under the rafters, in the colour chosen for the ceiling
    if (deckeDa) return void K.phase(8);
    const dach = Object.assign({ decke: true }, N);
    const flach = (b0, b1) =>
      K.prism(
        farbe ? farbe.m : 'liner',
        R.ax,
        -ende,
        ende,
        [
          [b0, u(b0) - D + 0.018],
          [b1, u(b1) - D + 0.018],
          [b1, u(b1) + 0.018],
          [b0, u(b0) + 0.018],
        ],
        dach
      );
    if (sattel) {
      flach(-halb, 0);
      flach(0, halb);
    } else flach(-halb, halb);
    K.phase(8);
  }
  return {
    klein: {
      'vs-ofen': ofen,
      'vs-herd': herd,
      'vs-badeofen': bade,
      'vs-wasserofen': wasserofen,
      'vs-ofenbank': bank,
      'vs-kessel': vergaser,
      'vs-puffer': puffer,
      'vs-rakete': rakete,
      'vs-holzhausen': hausen,
      'vs-daemmung': daemmung,
      'vs-melder': melder,
    },
    scheit,
    innenhaut,
  };
})();
