// ===================== everyday things, part four: what people type into the search and did not find (GGALMEHR, pure) =====================
// A mud kitchen, a real sundial, a scarecrow, a slackline between posts of its own, garden chess, turning bars, a cantilever sunshade, a flagpole, a blackboard.
// Made like parts one and two (gg_alltag_spiel.js, gg_alltag_haus.js) from the kit's parts, as big as such things are sold or built; what the shelf says stands in
// gg_alltag_dinge.js. A thing's frame: x across, y deep with the front at +y, z up, metres.
//   GGALMEHR.stundenlinie(lat, h)     the angle of the sundial's line for h hours after noon, degrees from the noon line (clockwise in the northern half of the earth)
//   GGALMEHR.schattenriss(S, G, r)    the shadow of the sundial's gnomon on its plate as an outline [[x, y] …] (x east, y north), clipped to the plate (r: its radius)
import { GGALSPIEL } from './gg_alltag_spiel.js';
export const GGALMEHR = (() => {
  const { sin, cos, tan, atan2, PI, max, min, round, hypot, sqrt, abs, pow } = Math,
    TAU = PI * 2,
    rad = d => (d * PI) / 180,
    mix = (a, b, t) => a + (b - a) * t,
    { um } = GGALSPIEL;

  // ---------------------------------------------------------------- the sundial ----------------------------------------------------------------
  // A horizontal dial: the gnomon's edge is parallel to the axis of the earth, so it rises towards north by the latitude, and its shadow turns by the same line at the
  // same hour all the year. The line of the hour h after noon lies at atan(sin(latitude) × tan(15° h)) from the noon line. (It shows the sun's own time: no summer
  // time, no zone.) U: the measures of the plate and the gnomon – shared by the model, the picture on the plate (gg_dinge.js) and the shadow (gg_dinge_tun.js)
  const U = { r: 0.17, z: 0.92, fuss: -0.052, spitze: 0.082, dick: 0.0045 };
  const stundenlinie = (lat, h) => {
    const w = rad(15 * h);
    return (atan2(sin(rad(lat)) * sin(w), cos(w)) * 180) / PI;
  };
  // where the garden lies: as far north as the sky over it (time/daynight.js), in a test the middle of Germany
  const breite = () => max(30, min(66, (typeof window !== 'undefined' && window.DN && window.DN.LAT) || 51));
  // the foot of the gnomon's edge (where all hour lines meet), its tip over the plate's north side
  const gnomon = lat => {
    const l = U.spitze - U.fuss;
    return { f: [0, U.fuss], n: [0, U.spitze], h: l * tan(rad(lat)) };
  };
  // S: { az, el } the sun, degrees (az clockwise from north)
  function schattenriss(S, lat, r = U.r - 0.004) {
    if (!(S.el > 1)) return [];
    const G = gnomon(lat),
      l = G.h / tan(rad(S.el)),
      a = rad(S.az + 180),
      T = [G.n[0] + sin(a) * l, G.n[1] + cos(a) * l],
      // the plate's thickness gives the shadow its breadth when the sun stands in the plate's own plane
      d = U.dick / 2;
    let P = [
      [G.f[0] - d, G.f[1]],
      [G.f[0] + d, G.f[1]],
      [G.n[0] + d, G.n[1]],
      [T[0] + d, T[1]],
      [T[0] - d, T[1]],
      [G.n[0] - d, G.n[1]],
    ];
    // the outline round them all (they stand almost on a triangle)
    P = huelle(P);
    // … as far as the plate reaches
    for (let i = 0; i < 24; i++) {
      const w = (i / 24) * TAU,
        nx = cos(w),
        ny = sin(w),
        g = r * cos(PI / 24),
        Q = [];
      for (let j = 0; j < P.length; j++) {
        const p = P[j],
          q = P[(j + 1) % P.length],
          u = p[0] * nx + p[1] * ny - g,
          v = q[0] * nx + q[1] * ny - g;
        if (u <= 0) Q.push(p);
        if (u < 0 !== v < 0 && u !== v) Q.push([mix(p[0], q[0], u / (u - v)), mix(p[1], q[1], u / (u - v))]);
      }
      P = Q;
      if (P.length < 3) return [];
    }
    return P;
  }
  function huelle(P) {
    const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]),
      halb = L => {
        const Q = [];
        for (const q of L) {
          while (Q.length > 1) {
            const a = Q[Q.length - 2],
              b = Q[Q.length - 1];
            if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-12) break;
            Q.pop();
          }
          Q.push(q);
        }
        return Q.slice(0, -1);
      };
    return halb(S).concat(halb(S.reverse()));
  }

  // ---------------------------------------------------------------- helpers ----------------------------------------------------------------
  // a figure turned on the lathe with few triangles: P [[radius, height] …] from below, at (x, y)
  function gedrechselt(K, m, x, y, z0, P, seg) {
    const v = [],
      I = [],
      n = P.length;
    for (const [r, z] of P)
      for (let i = 0; i < seg; i++) v.push(x + cos((i / seg) * TAU) * r, y + sin((i / seg) * TAU) * r, z0 + z);
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = j * seg + i,
          b = j * seg + ((i + 1) % seg);
        if (P[j][0] > 1e-6) I.push(a, b, b + seg);
        if (P[j + 1][0] > 1e-6 || P[j][0] <= 1e-6) I.push(a, b + seg, a + seg);
        else if (P[j][0] > 1e-6) continue;
      }
    K.netz(m, v, I);
  }
  const BAU = {
    // ---------------------------------------------------------------- the mud kitchen ----------------------------------------------------------------
    // made of boards by somebody's father: a worktop at the height of a five-year-old's hips with two bowls let into it, a wall behind with a shelf and hooks, a
    // canister with a tap over the left bowl, pots below, a mud cake on a board
    almatschkueche: K => {
      const w = 1.2,
        h = 0.54,
        x = w / 2,
        m = 'laerche',
        yv = 0.21,
        yh = -0.21;
      for (const sx of [-1, 1]) {
        K.box(m, sx * x - (sx > 0 ? 0.06 : 0), sx * x + (sx > 0 ? 0 : 0.06), yh, yh + 0.045, 0, 1.18, {
          r: 0.004,
          g: 'z',
        });
        K.box(m, sx * x - (sx > 0 ? 0.06 : 0), sx * x + (sx > 0 ? 0 : 0.06), yv - 0.045, yv, 0, h - 0.022, {
          r: 0.004,
          g: 'z',
        });
        K.box(
          m,
          sx * x - (sx > 0 ? 0.06 : 0.0),
          sx * x + (sx > 0 ? 0.0 : 0.06),
          yh + 0.045,
          yv - 0.045,
          h - 0.092,
          h - 0.022,
          { g: 'y' }
        );
        K.box(m, sx * x - (sx > 0 ? 0.045 : 0), sx * x + (sx > 0 ? 0 : 0.045), yh + 0.045, yv - 0.045, 0.1, 0.16, {
          g: 'y',
        });
      }
      K.box(m, -x + 0.06, x - 0.06, yv - 0.034, yv - 0.012, h - 0.092, h - 0.022, { g: 'x' });
      // the worktop: a board in front and one behind, the ones between them sawn out round where the bowls hang
      const S = [-0.29, 0.13],
        r = 0.143,
        q0 = 0.152;
      for (const [y0, y1] of [[yh - 0.01, -q0 - 0.003], [q0 + 0.003, yv + 0.01]]) K.box(m, -x - 0.02, x + 0.02, y0, y1, h - 0.022, h, { r: 0.003, g: 'x' }); // prettier-ignore
      for (const [a, b] of [[-x - 0.02, S[0] - q0], [S[0] + q0, S[1] - q0], [S[1] + q0, x + 0.02]]) // prettier-ignore
        for (const [y0, y1] of [[-q0, -0.0015], [0.0015, q0]]) K.box(m, a, b, y0, y1, h - 0.022, h, { r: 0.002, g: 'x' }); // prettier-ignore
      for (const c of S) {
        // (a square of the board with a round hole in it, its grain running on)
        const v = [],
          uv = [],
          I = [],
          n = 16;
        for (let i = 0; i < n; i++) {
          const a = ((i + 0.5) / n) * TAU,
            e = q0 / max(abs(cos(a)), abs(sin(a)));
          for (const k of [r, e]) {
            v.push(c + cos(a) * k, sin(a) * k, h);
            uv.push(sin(a) * k + 0.4, c + cos(a) * k);
          }
        }
        // (the corners of the square)
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          I.push(i * 2, i * 2 + 1, j * 2 + 1, i * 2, j * 2 + 1, j * 2);
          const [p, w] = [i * 2 + 1, j * 2 + 1].map(o => [v[o * 3] - c, v[o * 3 + 1]]);
          if (abs(abs(p[0]) - abs(w[0])) > 1e-6 && abs(abs(p[1]) - abs(w[1])) > 1e-6) {
            const e = v.length / 3,
              ex = Math.sign(p[0] + w[0]) * q0,
              ey = Math.sign(p[1] + w[1]) * q0;
            v.push(c + ex, ey, h);
            uv.push(ey + 0.4, c + ex);
            I.push(i * 2 + 1, e, j * 2 + 1);
          }
        }
        K.netz(m, v, I, { uv });
      }
      S.forEach((c, i) => {
        // a bowl of enamel: rim, inside, outside
        const st = i ? 'zinkblech' : 'emailleschale',
          P = [
            [0.02, h - 0.085],
            [0.09, h - 0.08],
            [0.128, h - 0.045],
            [0.143, h + 0.006],
            [0.158, h + 0.009],
          ];
        K.tuch(st, 19, P.length, (u, v) => {
          const [q, z] = P[round(v * (P.length - 1))];
          return um(-u * TAU, q, z, [c, 0]);
        });
        K.scheibe(i ? 'schlamm' : 'al_poolwasser', [c, 0, h - (i ? 0.03 : 0.052)], i ? 0.135 : 0.12, 'z', { seg: 16 });
      });
      // the wall behind it: boards, a shelf, a rail with hooks
      for (let i = 0; i < 4; i++)
        K.box(m, -x + 0.06, x - 0.06, yh + 0.004, yh + 0.022, h + 0.03 + i * 0.128, h + 0.15 + i * 0.128, {
          r: 0.003,
          g: 'x',
        });
      K.box(m, -x - 0.02, x + 0.02, yh - 0.01, yh + 0.15, 1.15, 1.172, { r: 0.004, g: 'x' });
      K.box(m, -x + 0.06, x - 0.06, yh + 0.022, yh + 0.04, 1.0, 1.045, { r: 0.004, g: 'x' });
      // the canister on the shelf's left end, its tap over the bowl
      const kx = -0.29,
        kz = h + 0.32;
      for (const sx of [-1, 1]) K.prisma(m, 'x', kx + sx * 0.12 - 0.01, kx + sx * 0.12 + 0.01, [[yh + 0.022, kz - 0.09], [yh + 0.17, kz - 0.012], [yh + 0.17, kz], [yh + 0.022, kz]]); // prettier-ignore
      K.box(m, kx - 0.14, kx + 0.14, yh + 0.022, yh + 0.19, kz, kz + 0.018, { r: 0.003, g: 'x' });
      K.box('al_kanister', kx - 0.105, kx + 0.105, yh + 0.035, yh + 0.165, kz + 0.018, kz + 0.25, {
        r: 0.028,
        weich: true,
      });
      K.rohr('al_kanister', [[kx - 0.06, yh + 0.1, kz + 0.24], [kx - 0.055, yh + 0.1, kz + 0.285], [kx + 0.05, yh + 0.1, kz + 0.285], [kx + 0.055, yh + 0.1, kz + 0.24]], 0.012, { seg: 8, rad: 5 }); // prettier-ignore
      K.rund('al_rot', [kx, yh + 0.163, kz + 0.045], [kx, yh + 0.215, kz + 0.045], 0.012, { seg: 7 });
      K.rund('al_rot', [kx, yh + 0.208, kz + 0.05], [kx, yh + 0.208, kz + 0.008], 0.009, { seg: 7 });
      K.box('al_rot', kx - 0.022, kx + 0.022, yh + 0.187, yh + 0.195, kz + 0.057, kz + 0.066);
      // a pan and two ladles on the hooks
      const haken = [0.1, 0.24, 0.4];
      for (const a of haken) K.rohr('zink', [[a, yh + 0.04, 1.02], [a, yh + 0.062, 1.012], [a, yh + 0.064, 1.03]], 0.0028, { straff: true, seg: 4, rad: 4 }); // prettier-ignore
      const pf = [0.4, yh + 0.052, 0.83];
      K.rund('gusseisen', [pf[0], pf[1] - 0.012, pf[2]], [pf[0], pf[1] + 0.018, pf[2]], 0.078, { w2: 0.088, seg: 18 });
      K.stab('gusseisen', [pf[0], pf[1], pf[2] + 0.075], [pf[0], pf[1], 1.022], 0.018, 0.007);
      for (const [a, l] of [
        [0.1, 0.24],
        [0.24, 0.2],
      ]) {
        // prettier-ignore
        K.stab('esche', [a, yh + 0.056, 1.02], [a, yh + 0.056, 1.02 - l], 0.014, 0.008);
        K.kugel('esche', [a, yh + 0.056, 1.02 - l - 0.022], 0.026, { seg: [9, 6] });
      }
      // a pot below, a bucket, stones for potatoes
      K.box(m, -x + 0.06, x - 0.06, yh + 0.05, yv - 0.05, 0.16, 0.178, { r: 0.003, g: 'x' });
      const topf = (cx, cy, z, q, hh, st) => {
        K.rund(st, [cx, cy, z], [cx, cy, z + hh], q, { seg: 16 });
        K.rund(st, [cx, cy, z + hh], [cx, cy, z + hh + 0.012], q * 1.04, { w2: q * 0.7, seg: 16 });
        K.kugel('al_schwarz', [cx, cy, z + hh + 0.024], 0.014, { seg: [7, 5] });
        for (const s of [-1, 1]) K.rohr('al_schwarz', [[cx + s * q * 0.98, cy - 0.03, z + hh * 0.75], [cx + s * (q + 0.028), cy - 0.022, z + hh * 0.75], [cx + s * (q + 0.028), cy + 0.022, z + hh * 0.75], [cx + s * q * 0.98, cy + 0.03, z + hh * 0.75]], 0.006, { seg: 6, rad: 4 }); // prettier-ignore
      };
      topf(-0.3, 0, 0.178, 0.1, 0.12, 'emailleblau');
      topf(0.0, 0.01, 0.178, 0.078, 0.095, 'al_rot');
      K.rund('zink', [0.32, 0, 0.178], [0.32, 0, 0.35], 0.075, { w2: 0.1, seg: 16, offen: true });
      K.scheibe('schlamm', [0.32, 0, 0.31], 0.09, 'z', { seg: 14 });
      // on the worktop: a cake of mud with daisies on a slice of wood
      K.rund('hirn', [0.43, 0.02, h], [0.43, 0.02, h + 0.018], 0.1, { seg: 14 });
      K.rund('schlamm', [0.43, 0.02, h + 0.018], [0.43, 0.02, h + 0.072], 0.074, { w2: 0.064, seg: 14 });
      for (let i = 0; i < 6; i++) {
        const [a, b, c] = um(i * 1.05 + 0.3, i ? 0.046 : 0, h + 0.075, [0.43, 0.02]);
        K.scheibe('al_weiss', [a, b, c], 0.0125, 'z', { seg: 7 });
        K.scheibe('al_gelb', [a, b, c + 0.0015], 0.0052, 'z', { seg: 5 });
      }
      for (const [a, b, q, s] of [[-0.02, 1.0, 0.03, 3], [0.06, 1.0, 0.024, 7], [0.5, 1, 0.032, 11]]) K.fels('stein2', [a, yh + 0.09, 1.172 + q * 0.6], q, s, { s: [1, 0.8, 0.7 * b] }); // prettier-ignore
    },

    // ---------------------------------------------------------------- the sundial ----------------------------------------------------------------
    // a stone pedestal of three pieces with a slab on top; the plate of brass with its gnomon is a piece of its own that turns back to north whatever way the pedestal
    // stands (gg_dinge_tun.js), and so does the shadow on it, which is reckoned from the sun: no shadow of the picture is as fine as that of a sheet of brass
    alsonnenuhr: (K, par = {}) => {
      const lat = par.lat || breite(),
        z = U.z;
      K.box('steinplatte', -0.19, 0.19, -0.19, 0.19, 0, 0.09, { r: 0.012 });
      K.box('steinplatte', -0.155, 0.155, -0.155, 0.155, 0.09, 0.15, { r: 0.016 });
      gedrechselt(
        K,
        'sandstein',
        0,
        0,
        0.15,
        [
          [0.13, 0],
          [0.13, 0.02],
          [0.105, 0.045],
          [0.092, 0.07],
          [0.1, 0.17],
          [0.112, 0.25],
          [0.104, 0.36],
          [0.085, 0.5],
          [0.08, 0.6],
          [0.095, 0.63],
          [0.1, 0.65],
          [0.128, 0.68],
          [0.14, 0.7],
        ],
        20
      );
      K.box('steinplatte', -0.19, 0.19, -0.19, 0.19, z - 0.07, z - 0.014, { r: 0.014 });
      // (turns to north)
      K.teil('norden', [0, 0, 0]);
      K.rund('messing', [0, 0, z - 0.014], [0, 0, z - 0.0005], U.r + 0.004, { seg: 36 });
      K.scheibe('sonnenuhr', [0, 0, z], U.r, 'z', { seg: 36 });
      const G = gnomon(lat),
        d = U.dick / 2;
      // the gnomon: a sheet of brass standing in the meridian, cut out below its edge like a wave
      K.prisma('messing', 'x', -d, d, [[G.f[1], z], [G.n[1], z], [G.n[1], z + G.h], [mix(G.f[1], G.n[1], 0.5), z + G.h * 0.5]]); // prettier-ignore
      for (const s of [-1, 1])
        K.rund('messing', [s * 0.011, U.spitze - 0.01, z], [s * 0.011, U.spitze - 0.01, z + 0.004], 0.004, { seg: 6 });
      K.teil();
    },

    // ---------------------------------------------------------------- the scarecrow ----------------------------------------------------------------
    // two poles bound crosswise, an old checked shirt and a jacket's worth of straw, a sack for a head with buttons for eyes, a hat of straw, a red scarf; a crow
    // sits on one arm and is not in the least afraid
    alvogelscheuche: K => {
      const zs = 1.3,
        arm = 0.62;
      K.rund('holzzweig', [0.0, -0.01, 0], [0.012, 0, 1.52], 0.021, { w2: 0.017, seg: 7 });
      K.rund('holzzweig', [-arm, -0.02, zs + 0.03], [arm, 0.01, zs - 0.015], 0.015, { w2: 0.012, seg: 7 });
      // the shirt: a wide body, narrower at the belt, its hem hanging in folds
      const falte = (a, k) => 0.5 + 0.5 * sin(a * 7 + k);
      K.tuch('karo', 25, 7, (u, v) => {
        const a = -u * TAU,
          z = mix(0.72, zs + 0.07, v),
          b =
            mix(0.2, 0.17, v) * (v > 0.82 ? 1 - 0.9 * pow((v - 0.82) / 0.18, 1.6) * 0.55 : 1) -
            0.035 * sin(PI * min(1, v * 2.2)),
          f = 1 + 0.12 * (1 - v) * (falte(a, 1) - 0.5) + 0.05 * (falte(a * 1.7, 2) - 0.5);
        return [cos(a) * b * f * 1.12, sin(a) * b * f * 0.62, z - 0.03 * (1 - v) * falte(a, 4)];
      });
      // sleeves hanging from the cross pole, straw sticking out of the cuffs
      for (const s of [-1, 1]) {
        K.tuch('karo', 11, 5, (u, v) => {
          const a = -u * TAU * s,
            x = mix(0.11, 0.53, v),
            r = mix(0.085, 0.066, v),
            haengt = 0.055 * sin(PI * v) + 0.03 * v;
          return [s * x, cos(a) * r * 0.75, zs + 0.012 - haengt * 0.7 + sin(a) * r - (sin(a) < 0 ? haengt * 0.55 : 0)];
        });
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + s,
            q = 0.012 + 0.03 * ((i * 0.37) % 1);
          K.rund(
            i % 3 ? 'al_stroh' : 'al_strohhell',
            [s * 0.5, cos(a) * q, zs - 0.03 + sin(a) * q],
            [s * (0.62 + 0.05 * ((i * 0.61) % 1)), cos(a) * q * 3.2, zs - 0.055 + sin(a) * q * 3],
            0.0032,
            { seg: 3, offen: true }
          );
        }
      }
      // straw below the hem and at the collar
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4,
          q = 0.05 + 0.09 * ((i * 0.618) % 1);
        K.rund(
          i % 3 ? 'al_stroh' : 'al_strohhell',
          [cos(a) * q, sin(a) * q * 0.6, 0.79],
          [cos(a) * q * 1.35, sin(a) * q * 0.85, 0.6 - 0.05 * ((i * 0.37) % 1)],
          0.0034,
          { seg: 3, offen: true }
        );
      }
      // a belt of rope, two buttons
      K.ring('seil', [0, 0, 0.93], 0.1, 0.009, 'z', { seg: 18, rad: 4, s: [1.88, 1.1] });
      // the head: a filled sack, tied off below; a face
      K.tuch('al_sack', 17, 8, (u, v) => {
        const a = -u * TAU,
          t = v * PI,
          r = 0.112 * pow(sin(max(0.12, min(PI - 0.05, t))), 0.72) * (1 + 0.035 * sin(a * 5 + 3 * v));
        return [cos(a) * r * 0.94, sin(a) * r * 0.92, 1.49 - cos(t) * 0.128];
      });
      const auge = (x, r) => K.scheibe('al_schwarz', [x, 0.103, 1.52], r, 'y', { seg: 9 });
      auge(-0.038, 0.0145);
      auge(0.04, 0.012);
      K.prisma('al_orange', 'y', 0.09, 0.125, [[-0.013, 1.482], [0.013, 1.482], [0, 1.505]]); // prettier-ignore
      for (let i = 0; i < 7; i++) {
        const t = (i - 3) / 3,
          y = sqrt(max(0, 0.107 * 0.107 - pow(t * 0.05, 2)));
        K.box(
          'al_schwarz',
          t * 0.05 - 0.003,
          t * 0.05 + 0.003,
          y - 0.004,
          y + 0.002,
          1.432 + 0.016 * t * t,
          1.45 + 0.016 * t * t
        );
      }
      // the scarf, one end hanging
      K.ring('stoffrot', [0, 0, 1.372], 0.06, 0.026, 'z', { seg: 14, rad: 6 });
      K.tuch('stoffrot', 4, 5, (u, v) => [
        0.035 + (u - 0.5) * 0.075 + 0.02 * v,
        0.1 + 0.018 * sin(v * 3) + 0.006 * sin(u * 6),
        1.375 - 0.3 * v,
      ]);
      // the hat: brim and crown of straw, a band
      K.tuch('strohhut', 22, 6, (u, v) => {
        const a = u * TAU,
          P = [
            [0.225, -0.018],
            [0.17, 0.002],
            [0.11, 0.012],
            [0.1, 0.075],
            [0.078, 0.118],
            [0.001, 0.13],
          ],
          [r, z] = P[round(v * 5)];
        return [
          cos(a) * r * 1.04,
          sin(a) * r,
          1.575 + z + (r > 0.15 ? 0.02 * sin(a * 2 + 0.6) - 0.012 * sin(a * 3) : 0),
        ];
      });
      K.rund('stoffrot', [0, 0, 1.59], [0, 0, 1.612], 0.1085, { w2: 0.105, seg: 18, offen: true });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + 0.2;
        if (sin(a) > 0.55) continue; // (not before the face)
        K.rund(
          'al_stroh',
          [cos(a) * 0.09, sin(a) * 0.09, 1.575],
          [cos(a) * 0.125, sin(a) * 0.125, 1.47 + 0.02 * sin(i * 5)],
          0.0032,
          { seg: 3, offen: true }
        );
      }
      // the crow on the right arm
      const kx = 0.4,
        kz = zs + 0.012;
      // (one body from the tail over back and head to the bill: [y, z, half its height, half its width])
      const LEIB = [[-0.185, 0.012, 0.004, 0.02], [-0.12, 0.034, 0.012, 0.026], [-0.06, 0.062, 0.036, 0.04], [-0.01, 0.083, 0.047, 0.047], [0.035, 0.108, 0.04, 0.04], [0.058, 0.138, 0.029, 0.029], [0.075, 0.156, 0.027, 0.027], [0.096, 0.154, 0.02, 0.019], [0.108, 0.15, 0.011, 0.009]]; // prettier-ignore
      K.tuch('kraehe', 11, LEIB.length, (u, v) => {
        const [y, z, hh, b] = LEIB[round(v * (LEIB.length - 1))],
          a = u * TAU;
        return [kx + cos(a) * b, y - sin(a) * hh * 0.35, kz + z + sin(a) * hh];
      });
      K.tuch('al_dunkel', 7, 3, (u, v) => {
        const a = u * TAU,
          k = [1, 0.7, 0.03][round(v * 2)];
        return [kx + cos(a) * 0.0085 * k, mix(0.1, 0.158, v), kz + mix(0.15, 0.141, v) + sin(a) * 0.0105 * k];
      });
      for (const s of [-1, 1]) K.kugel('al_weiss', [kx + s * 0.0235, 0.083, kz + 0.163], 0.0035, { seg: [5, 4] });
      for (const s of [-1, 1])
        K.rund('al_schwarz', [kx + s * 0.014, 0.0, kz + 0.04], [kx + s * 0.014, 0.004, kz], 0.0035, { seg: 4 });
    },

    // ---------------------------------------------------------------- the slackline ----------------------------------------------------------------
    // eight metres of webbing at the height of a knee between two frames of its own: a post leaning outwards on a foot plate, a strut before it, anchored behind; the
    // ratchet under its pad at one end; the line sags a little and stands on edge at its ends
    alslackline: K => {
      const L = 4,
        z = 0.42;
      for (const s of [-1, 1]) {
        // two legs astride, an axle on top, the anchor rope down to a long peg
        for (const e of [-1, 1]) {
          K.stab('laerche', [s * L, e * 0.03, z + 0.05], [s * (L - 0.1), e * 0.34, 0], 0.07, 0.07, { r: 0.006 });
        }
        K.stab('laerche', [s * (L - 0.075), -0.26, 0.12], [s * (L - 0.075), 0.26, 0.12], 0.06, 0.04, { r: 0.004 });
        K.rund('zink', [s * L, -0.11, z], [s * L, 0.11, z], 0.017, { seg: 9 });
        K.stab('al_band', [s * L, 0, z], [s * (L + 0.62), 0, 0.03], 0.05, 0.003);
        K.rund('rost', [s * (L + 0.6), 0, 0.075], [s * (L + 0.65), 0, 0.01], 0.013, { seg: 7 });
        K.ring('zink', [s * (L + 0.592), 0, 0.055], 0.021, 0.006, 'y', { seg: 10, rad: 4 });
      }
      // the line, 5 cm wide, lying flat; from the posts to the middle it sinks by a hand's breadth
      K.tuch('al_slack', 3, 25, (u, v) => {
        const x = mix(-L, L, v),
          t = (2 * v - 1) ** 2;
        return [x, (u - 0.5) * 0.05, z + 0.017 - 0.045 * (1 - t) + (u === 0.5 ? 0.0008 : 0)];
      });
      // the ratchet under its padded cover
      K.box('zink', -L + 0.2, -L + 0.36, -0.035, 0.035, z - 0.035, z + 0.008, { r: 0.006 });
      K.box('al_tuerkis', -L + 0.12, -L + 0.5, -0.05, 0.05, z - 0.045, z + 0.022, { r: 0.02, weich: true });
    },

    // ---------------------------------------------------------------- garden chess ----------------------------------------------------------------
    // eight by eight slabs of 36 cm in a frame of edging stones, set level with the lawn; the men 30 to 60 cm tall, hollow, light enough for a child. A game has begun
    alschach: K => {
      const f = 0.36,
        h = 0.03,
        R = 4 * f;
      for (const [m, g] of [
        ['al_feldhell', 0],
        ['al_felddunkel', 1],
      ]) {
        // prettier-ignore
        const v = [],
          I = [];
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            if ((i + j) % 2 === g) continue;
            const x0 = -R + i * f + 0.003,
              x1 = x0 + f - 0.006,
              y0 = -R + j * f + 0.003,
              y1 = y0 + f - 0.006,
              n = v.length / 3;
            v.push(x0, y0, h, x1, y0, h, x1, y1, h, x0, y1, h);
            I.push(n, n + 1, n + 2, n, n + 2, n + 3);
          }
        K.netz(m, v, I);
      }
      K.box('al_tief', -R, R, -R, R, 0.0, h - 0.004);
      for (const s of [-1, 1]) {
        K.box('al_rand', s > 0 ? R : -R - 0.06, s > 0 ? R + 0.06 : -R, -R - 0.06, R + 0.06, 0, h + 0.006, {
          r: 0.004,
          g: 'y',
        });
        K.box('al_rand', -R, R, s > 0 ? R : -R - 0.06, s > 0 ? R + 0.06 : -R, 0, h + 0.006, { r: 0.004, g: 'x' });
      }
      // the men, turned from below: [radius, height] in centimetres
      const F = {
        bauer: [[8.4, 0], [8.2, 3.2], [3.6, 10.5], [2.8, 18], [5.2, 19.8], [5.2, 25.5], [3, 30], [0, 30.8]], // prettier-ignore
        turm: [[9.8, 0], [9.6, 4.2], [5.6, 12.5], [5.1, 26], [7.3, 29.5], [7.4, 38], [0, 37]], // prettier-ignore
        laeufer: [[9.6, 0], [9.4, 4.2], [4.2, 13], [3.1, 29], [6, 31.2], [5.4, 38], [1.3, 47], [0, 49.6]], // prettier-ignore
        dame: [[10.4, 0], [10.2, 4.2], [4.6, 14], [3.4, 34], [6.8, 37], [5, 43], [7.4, 50.3], [2.1, 53.4], [0, 55.6]], // prettier-ignore
        koenig: [[10.8, 0], [10.6, 4.2], [4.8, 14], [3.7, 37], [7, 40], [5.2, 46], [6.8, 53], [0, 55.8]], // prettier-ignore
        sockel: [[9.8, 0], [9.6, 4.2], [5.4, 11], [5.4, 13.4], [0, 13.6]], // prettier-ignore
      };
      const setze = (wer, i, j, weiss) => {
        const m = weiss ? 'al_figurhell' : 'al_figurdunkel',
          x = -R + (i + 0.5) * f,
          y = -R + (j + 0.5) * f,
          P = q => F[q].map(([r, z]) => [r / 100, z / 100]);
        if (wer === 'springer') {
          // a horse's head on the same foot, sawn from the side and rounded: it looks at the other side
          const s = weiss ? 1 : -1,
            Q = [[-5.4, 13], [5.2, 13], [4.4, 19], [3.6, 23.5], [5.5, 26], [9.8, 26.6], [11.2, 29.4], [9.6, 32.4], [6, 35.2], [3.4, 39.6], [1.2, 43.4], [0.2, 39.8], [-3.6, 37.4], [-6.6, 31.6], [-7.2, 24]].map(([a, b]) => [y + (s * a) / 100, h + b / 100]); // prettier-ignore
          gedrechselt(K, m, x, y, h, P('sockel'), 7);
          K.prisma(m, 'x', x - 0.026, x + 0.026, s > 0 ? Q : Q.reverse());
          return;
        }
        gedrechselt(K, m, x, y, h, P(wer), wer === 'bauer' ? 6 : 8);
        if (wer === 'turm') for (let k = 0; k < 4; k++) { const [a, b] = um((k / 4) * TAU + 0.4, 0.064, 0, [x, y]); K.box(m, a - 0.016, a + 0.016, b - 0.016, b + 0.016, h + 0.375, h + 0.405); } // prettier-ignore
        if (wer === 'koenig') {
          K.box(m, x - 0.0085, x + 0.0085, y - 0.008, y + 0.008, h + 0.55, h + 0.64);
          K.box(m, x - 0.027, x + 0.027, y - 0.008, y + 0.008, h + 0.592, h + 0.61);
        }
      };
      const REIHE = ['turm', 'springer', 'laeufer', 'dame', 'koenig', 'laeufer', 'springer', 'turm'],
        // 1. e4 e5  2. Sf3 Sc6  3. Lc4: where a man of the first two rows has gone to
        ZUG = { '4,1': [4, 3], '4,6': [4, 4], '6,0': [5, 2], '1,7': [2, 5], '5,0': [2, 3] };
      for (const [j, wer] of [
        [0, null],
        [1, 'bauer'],
        [6, 'bauer'],
        [7, null],
      ])
        // prettier-ignore
        for (let i = 0; i < 8; i++) {
          const [a, b] = ZUG[i + ',' + j] || [i, j];
          setze(wer || REIHE[i], a, b, j < 2);
        }
    },

    // ---------------------------------------------------------------- turning bars ----------------------------------------------------------------
    // three bars of steel between four posts, for small, middling and big ones
    alreck: K => {
      const X = [-1.8, -0.62, 0.58, 1.8],
        H0 = [0.95, 1.25, 1.6];
      X.forEach((x, i) => {
        const h = max(H0[i - 1] || 0, H0[i] || 0) + 0.1;
        K.box('laerche', x - 0.045, x + 0.045, -0.045, 0.045, 0, h, { r: 0.008, g: 'z' });
        // a cap against the rain
        K.prisma('zinkblech', 'x', x - 0.052, x + 0.052, [[-0.052, h], [0.052, h], [0.052, h + 0.006], [0, h + 0.022], [-0.052, h + 0.006]]); // prettier-ignore
        // (worn bare by many feet)
        K.scheibe('erde', [x, 0, 0.004], 0.11, 'z', { seg: 10 });
      });
      H0.forEach((h, i) => {
        K.rund('zink', [X[i] - 0.05, 0, h], [X[i + 1] + 0.05, 0, h], 0.0168, { seg: 10 });
        for (const [x, s] of [[X[i], 1], [X[i + 1], -1]]) K.rund('zink', [x + s * 0.045, 0, h], [x + s * 0.052, 0, h], 0.035, { seg: 12 }); // prettier-ignore
      });
    },

    // ---------------------------------------------------------------- the cantilever sunshade ----------------------------------------------------------------
    // a mast at the side on a cross under four slabs, an arm that carries the shade from above: nothing stands in the middle, where the table goes
    alampelschirm: K => {
      const mx = -1.72,
        zt = 2.52,
        cx = 0.2,
        n = 8,
        r = 1.5,
        z0 = 2.12,
        z1 = 2.46;
      for (const [a, b] of [[1, 0], [0, 1]]) K.box('al_dunkel3', mx - (a ? 0.5 : 0.04), mx + (a ? 0.5 : 0.04), -(b ? 0.5 : 0.04), b ? 0.5 : 0.04, 0.0, 0.035, { r: 0.004 }); // prettier-ignore
      for (const a of [-1, 1]) for (const b of [-1, 1]) K.box('al_betonplatte', mx + (a > 0 ? 0.045 : -0.495), mx + (a > 0 ? 0.495 : -0.045), b > 0 ? 0.045 : -0.495, b > 0 ? 0.495 : -0.045, 0.004, 0.054, { r: 0.006 }); // prettier-ignore
      K.rund('al_dunkel3', [mx, 0, 0.03], [mx, 0, zt - 0.16], 0.038, { seg: 12 });
      K.box('al_dunkel3', mx - 0.055, mx + 0.055, -0.05, 0.05, 1.02, 1.2, { r: 0.012 });
      K.rund('al_dunkel3', [mx, 0.05, 1.11], [mx, 0.12, 1.11], 0.012, { seg: 8 });
      K.rund('al_schwarz', [mx - 0.0, 0.115, 1.11], [mx + 0.09, 0.115, 1.16], 0.011, { seg: 7 });
      // the arm, a gentle bow, and its strut
      K.rohr('al_dunkel3', [[mx - 0.02, 0, 1.62], [mx + 0.42, 0, 2.18], [mx + 1.1, 0, 2.5], [cx, 0, zt + 0.06]], 0.024, { seg: 16, rad: 8 }); // prettier-ignore
      K.rund('al_dunkel3', [mx, 0, zt - 0.18], [mx + 0.62, 0, 2.31], 0.016, { seg: 8 });
      K.rund('al_dunkel3', [cx, 0, zt + 0.07], [cx, 0, z1 - 0.06], 0.02, { seg: 9 });
      // the cloth: eight fields, each hanging a little between its ribs, a vent on top
      const eck = (i, q) => {
        const a = ((i + 0.5) / n) * TAU;
        return [cx + cos(a) * r * q, sin(a) * r * q];
      };
      for (let i = 0; i < n; i++)
        K.tuch('al_dach2', 5, 5, (u, v) => {
          const q = mix(1, 0.16, v),
            [a, b] = [eck(i, q), eck(i + 1, q)],
            z = mix(z0, z1, (1 - q) / 0.84) - 0.05 * sin(PI * u) * (1 - v * 0.8);
          return [mix(a[0], b[0], u), mix(a[1], b[1], u), z];
        });
      for (let i = 0; i < n; i++) {
        const [a, b] = [eck(i, 1), eck(i + 1, 1)];
        // the valance
        K.tuch('al_dach2', 5, 2, (u, v) => [
          mix(a[0], b[0], u),
          mix(a[1], b[1], u),
          z0 - 0.05 * sin(PI * u) - 0.14 * v,
        ]);
        K.stab('al_dunkel3', [...eck(i, 0.99), z0 - 0.012], [...eck(i, 0.06), z1 - 0.03], 0.014, 0.02);
        const p = eck(i, 0.24),
          q = eck(i + 1, 0.24);
        K.netz('al_dach2', [p[0], p[1], z1 + 0.018, q[0], q[1], z1 + 0.018, cx, 0, z1 + 0.085], [0, 1, 2]);
      }
    },

    // ---------------------------------------------------------------- the flagpole ----------------------------------------------------------------
    // six metres of aluminium with a plain striped banner that hangs in the lee: nobody's colours
    alfahnenmast: K => {
      const h = 6;
      K.box('al_betonplatte', -0.16, 0.16, -0.16, 0.16, 0, 0.025, { r: 0.005 });
      K.rund('zink', [0, 0, 0.02], [0, 0, 0.12], 0.052, { seg: 14 });
      K.rund('al_mast', [0, 0, 0.05], [0, 0, h], 0.036, { w2: 0.026, seg: 14 });
      K.kugel('messing', [0, 0, h + 0.045], 0.055, { seg: [14, 9] });
      // the arm at its top, the halyard and its cleat
      K.rund('al_mast', [0, 0, h - 0.12], [0.86, 0, h - 0.12], 0.0125, { seg: 8 });
      K.kugel('al_mast', [0.86, 0, h - 0.12], 0.02, { seg: [8, 6] });
      K.rund('seil', [0.044, 0.012, 1.15], [0.036, 0.012, h - 0.14], 0.0035, { seg: 4, offen: true });
      K.box('al_schwarz', 0.03, 0.05, -0.006, 0.02, 1.02, 1.17, { r: 0.004 });
      // the banner, in seven stripes along it, in soft folds that grow towards its lower end
      const S = 7,
        b = 0.78;
      for (let s = 0; s < S; s++)
        K.tuch(s % 2 ? 'al_fahnehell' : 'al_fahnegruen', 3, 13, (u, v) => {
          const a = (s + u) / S,
            z = h - 0.14 - 2.6 * v;
          // (it is held above; below it draws together)
          return [
            0.055 + a * b * (1 - 0.16 * v),
            (0.012 + 0.075 * v) * sin(a * 11 + v * 1.7) + 0.03 * v * sin(a * 4 + 2.2 * v),
            z,
          ];
        });
      K.rund('zink', [0.06, 0.03, h - 2.76], [0.7, 0.06, h - 2.76], 0.009, { seg: 6 });
    },

    // ---------------------------------------------------------------- the blackboard ----------------------------------------------------------------
    // for children, standing by itself on two feet of larch: what somebody drew this morning, a ledge with chalks and a sponge on a string
    alkreidetafel: K => {
      const w = 1.1,
        x = w / 2,
        m = 'laerche',
        z0 = 0.36,
        z1 = 1.12;
      for (const s of [-1, 1]) {
        K.box(m, s * x - (s > 0 ? 0.055 : 0), s * x + (s > 0 ? 0 : 0.055), -0.022, 0.022, 0.04, 1.24, {
          r: 0.005,
          g: 'z',
        });
        K.box(m, s * x - (s > 0 ? 0.06 : -0.005), s * x + (s > 0 ? -0.005 : 0.06), -0.24, 0.24, 0, 0.045, {
          r: 0.006,
          g: 'y',
        });
        for (const t of [-1, 1])
          K.stab(m, [s * (x - 0.0275), t * 0.17, 0.045], [s * (x - 0.0275), t * 0.02, 0.27], 0.035, 0.03, { r: 0.003 });
      }
      for (const [a, b] of [[z0 - 0.055, z0], [z1, z1 + 0.055]]) K.box(m, -x + 0.055, x - 0.055, -0.016, 0.016, a, b, { r: 0.004, g: 'x' }); // prettier-ignore
      K.box('al_tief', -x + 0.055, x - 0.055, -0.011, 0.004, z0, z1);
      // the board itself, its picture square to the front
      K.netz(
        'tafelbild',
        [-x + 0.055, 0.0075, z0, x - 0.055, 0.0075, z0, x - 0.055, 0.0075, z1, -x + 0.055, 0.0075, z1],
        [0, 2, 1, 0, 3, 2],
        { uv: [1, 0, 0, 0, 0, 1, 1, 1] }
      ); // (one looks at it from +y: +x is on the left)
      // a little roof against the rain, the ledge
      K.box(m, -x - 0.03, x + 0.03, -0.07, 0.07, 1.236, 1.256, { r: 0.005, g: 'x' });
      K.box(m, -x + 0.055, x - 0.055, 0.014, 0.075, z0 - 0.045, z0 - 0.03, { r: 0.003, g: 'x' });
      K.box(m, -x + 0.055, x - 0.055, 0.068, 0.078, z0 - 0.045, z0 - 0.012, { g: 'x' });
      [
        ['al_weiss', -0.36, 0.085],
        ['al_gelb', -0.24, 0.07],
        ['al_rosa', -0.13, 0.08],
        ['al_hellblau', -0.02, 0.06],
      ].forEach(([c, a, l], i) =>
        // prettier-ignore
        K.rund(c, [a, 0.036 + 0.006 * (i % 2), z0 - 0.022], [a + l, 0.044 - 0.007 * (i % 2), z0 - 0.022], 0.008, { seg: 7 })
      );
      K.box('schwamm', 0.2, 0.32, 0.018, 0.064, z0 - 0.03, z0 + 0.01, { r: 0.01, weich: true });
      K.rohr('seil', [[0.32, 0.04, z0 - 0.012], [0.4, 0.06, z0 - 0.12], [0.47, 0.03, z0 - 0.045], [0.495, 0.02, z0 + 0.05]], 0.0025, { seg: 10, rad: 4 }); // prettier-ignore
    },
  };
  const STOFF = {
    emailleschale: { c: 0xeef0ea, r: 0.22, me: 0.05, zwei: true },
    schlamm: { c: 0x4b3423, r: 0.8 },
    al_kanister: { c: 0xd9dcd6, r: 0.55 },
    sonnenuhr: { bild: 'sonnenuhr', c: 0xb79a5e },
    sandstein: { c: 0xa99c86, r: 0.95 },
    al_sack: { c: 0xc7ad7e, r: 1, zwei: true },
    strohhut: { c: 0xcfb06a, r: 0.95, zwei: true },
    kraehe: { c: 0x1b1d22, r: 0.45 },
    al_band: { c: 0x2f3436, r: 0.8 },
    al_slack: { c: 0x3fa39b, r: 0.75, zwei: true },
    al_feldhell: { c: 0xb9b4a7, r: 0.93 },
    al_felddunkel: { c: 0x55544f, r: 0.93 },
    al_rand: { c: 0x8f8c84, r: 0.95 },
    al_figurhell: { c: 0xe6dfcd, r: 0.45 },
    al_figurdunkel: { c: 0x2b2826, r: 0.4 },
    al_betonplatte: { c: 0x9b9890, r: 0.95 },
    al_dach2: { c: 0xd8d2c2, r: 0.95, zwei: true },
    al_mast: { c: 0xd4d7d8, r: 0.35, me: 0.4 },
    al_fahnegruen: { c: 0x5f8267, r: 0.9, zwei: true },
    al_fahnehell: { c: 0xf0e9d8, r: 0.9, zwei: true },
    tafelbild: { bild: 'tafel', c: 0x2c3a33 },
    schwamm: { c: 0xd9b24a, r: 1 },
  };
  return { BAU, STOFF, U, breite, stundenlinie, gnomon, schattenriss };
})();
if (typeof window !== 'undefined') window.GGALMEHR = GGALMEHR; // (gg_dinge_bilder.js paints the sundial's plate, gg_dinge_tun.js its shadow)
