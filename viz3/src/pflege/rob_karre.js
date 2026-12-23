// ===================== v25-roboter 23: a wheelbarrow that comes along (ROBKARRE, pure) =====================
// Nobody pushes: two motors in the hubs, a battery under the tub, an eye in front that keeps its owner in sight. It drives the way he went, a good metre behind him, and
// stops where it is told to. Electric barrows can be bought, one that follows through a garden is a trial.
//   ROBKARRE.bau(K)        → { top, b, t, dreh }        moves: 'karre' (all but the wheels), 'radL', 'radR' (dreh: { um: [x, y, z] })
//   ROBKARRE.neu(x, y, az)   .merke(Z, x, y)   .folge(Z, px, py, dt)      the trail of the walker and how it drives along it (metres, degrees from north)
import { ROBFORM } from './rob_form.js';
export const ROBKARRE = (() => {
  const { sin, cos, atan2, hypot, max, min, PI, abs } = Math;
  const eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k),
    M = { rad: 0.19, spur: 0.29, achse: 0.05, abstand: 1.55 }; // wheel, half its track, where the axle is, how far behind
  // ---------------- its way: where somebody walked there is room ----------------
  const neu = (x, y, az) => ({ x, y, az, v: 0, w: 0, links: 0, rechts: 0, spur: [], wartet: true });
  function merke(Z, x, y) {
    const l = Z.spur.length ? Z.spur[Z.spur.length - 1] : [Z.x, Z.y],
      d = hypot(x - l[0], y - l[1]);
    if (d > 3.2) {
      // he jumped, or came by another way: it waits until he fetches it
      Z.spur.length = 0;
      Z.wartet = true;
    } else if (d > 0.28) Z.spur.push([x, y]);
    if (Z.wartet && hypot(x - Z.x, y - Z.y) < 2.4) {
      Z.wartet = false;
      Z.spur.length = 0;
    }
  }
  function folge(Z, px, py, dt) {
    while (Z.spur.length && hypot(Z.spur[0][0] - Z.x, Z.spur[0][1] - Z.y) < 0.34) Z.spur.shift();
    // what is left of the trail
    let l = 0,
      a = [Z.x, Z.y];
    for (const p of [...Z.spur, [px, py]]) {
      l += hypot(p[0] - a[0], p[1] - a[1]);
      a = p;
    }
    const z = Z.spur[0] || [px, py],
      soll = Z.wartet ? 0 : max(0, min(2.9, (l - M.abstand) * 1.7)),
      ziel = (atan2(z[0] - Z.x, z[1] - Z.y) * 180) / PI,
      da = ((ziel - Z.az + 540) % 360) - 180,
      // it turns on the spot when the way goes back, and slows down in a bend
      vs = soll * max(0, cos((min(90, abs(da) * 1.15) * PI) / 180)),
      dreh = soll > 0.03 ? max(-170, min(170, da * 4)) : 0;
    Z.v += (vs - Z.v) * min(1, dt * 4.5);
    if (Z.v < 0.004) Z.v = 0;
    Z.w += (dreh - Z.w) * min(1, dt * 9);
    if (abs(Z.w) < 0.05) Z.w = 0;
    Z.az += Z.w * dt;
    const r = (Z.az * PI) / 180;
    Z.x += sin(r) * Z.v * dt;
    Z.y += cos(r) * Z.v * dt;
    const k = ((Z.w * PI) / 180) * M.spur;
    Z.links += ((Z.v + k) * dt) / M.rad;
    Z.rechts += ((Z.v - k) * dt) / M.rad;
    return Z.v > 0 || Z.w !== 0;
  }

  // ---------------- its body: forward is +y ----------------
  function bau(K) {
    const Y = M.achse,
      W = ROBFORM.kit(K, 'karre'),
      { F } = W;
    K.phase(1);
    K.teil('Gestell');
    for (const s of [-1, 1]) {
      W.zug('dunkel', [[s * 0.16, -0.4, 0.3], [s * 0.16, 0.1, 0.27], [s * 0.15, 0.42, 0.3]], ROBFORM.rund(0.017, 10), { biege: 0.12 }); // prettier-ignore
      // the handle, for the days when it is pushed after all
      W.zug('dunkel', [[s * 0.16, -0.36, 0.3], [s * 0.2, -0.5, 0.56], [s * 0.21, -0.66, 0.9]], ROBFORM.rund(0.015, 10), { biege: 0.1 }); // prettier-ignore
      W.zug('gummi', [[s * 0.205, -0.645, 0.868], [s * 0.21, -0.665, 0.91], [s * 0.19, -0.675, 0.928], [s * 0.05, -0.675, 0.928]], ROBFORM.rund(0.0185, 10), { biege: 0.02 }); // prettier-ignore
      // fork and hub
      F.kasten('dunkel', s * 0.2 - 0.02, s * 0.2 + 0.02, Y - 0.035, Y + 0.035, M.rad - 0.03, 0.3, 0.005);
      F.dreh('stahl', [s > 0 ? 0.17 : -0.25, Y, M.rad], [[0, 0], [0.016, 0], [0.016, 0.08], [0, 0.08]], { ax: 'x', seg: 12 }); // prettier-ignore
    }
    for (const [y, z] of [[-0.3, 0.292], [0.36, 0.294]]) W.zug('dunkel', [[-0.16, y, z], [0.16, y, z]], ROBFORM.rund(0.013, 8), { biege: 0 }); // prettier-ignore
    W.zug(
      'dunkel',
      [
        [-0.05, -0.675, 0.928],
        [0.05, -0.675, 0.928],
      ],
      ROBFORM.rund(0.015, 10),
      { biege: 0 }
    );
    // two feet behind, on small wheels
    for (const s of [-1, 1]) {
      W.zug(
        'dunkel',
        [
          [s * 0.15, -0.33, 0.29],
          [s * 0.15, -0.35, 0.1],
        ],
        ROBFORM.rund(0.013, 8),
        { biege: 0 }
      );
      F.dreh('gummi', [s * 0.15 - 0.016, -0.35, 0.056], [[0, 0], [0.05, 0], [0.056, 0.007], [0.056, 0.025], [0.05, 0.032], [0, 0.032]], { ax: 'x', seg: 18 }); // prettier-ignore
      F.dreh('hellgrau', [s * 0.15 - 0.0175, -0.35, 0.056], [[0, 0], [0.028, 0], [0.028, 0.035], [0, 0.035]], { ax: 'x', seg: 14 }); // prettier-ignore
    }
    K.teil('Akku');
    F.kasten('dunkel', -0.13, 0.13, -0.3, -0.1, 0.16, 0.285, 0.012);
    F.kasten('hellgrau', -0.122, 0.122, -0.308, -0.299, 0.17, 0.276, 0.004);
    W.tafel({ c: [-0.045, -0.3085, 0.235], w: 0.1, h: 0.05, n: [0, -1, 0], feld: 'anzeige' });
    F.dreh('rot', [0.065, -0.308, 0.225], [[0, 0], [0.018, 0], [0.019, 0.004], [0.016, 0.014], [0, 0.017]], { ax: [0, -1, 0], seg: 16 }); // prettier-ignore
    W.licht('vs_gruen', { art: 'dreh', f: 'leuchtgruen', c: [0.1, -0.3075, 0.255], p: [[0, 0], [0.0045, 0], [0.004, 0.0025], [0, 0.003]], ax: [0, -1, 0], seg: 10 }); // prettier-ignore
    // ---- the tub ----
    K.phase(2);
    K.teil('Mulde');
    W.put({ art: 'mulde', f: 'lack', fi: 'lack', c: [0, 0.08], unten: [0.18, 0.27], oben: [0.3, 0.45], z0: 0.315, z1: 0.6, vor: 0.05, n: 4, d: 0.004 }); // prettier-ignore
    // what the day brought: a heap of ripe compost, clods and a few blades on it
    W.kuppel({ c: [0, 0.12], a: 0.252, b: 0.382, n: 3.4, p: 2.2, q: 1.7, z0: 0.5, top: [[-0.4, 0.6], [-0.1, 0.665], [0.12, 0.69], [0.4, 0.6]], ringe: 9, seg: 30, feld: 'erde' }); // prettier-ignore
    const S = [],
      E = [];
    for (let i = 0; i < 70; i++) {
      const a = 6.283 * ROBFORM.wurf(i, 61),
        r = Math.sqrt(ROBFORM.wurf(i, 62)) * 0.9,
        x = 0.245 * r * cos(a),
        y = 0.37 * r * sin(a),
        z = 0.69 - 0.12 * r * r;
      if (i % 5 === 0) S.push([x, 0.12 + y, z + 0.008, x * 1.4, y * 0.9, 1, 0.012]);
      E.push([x, 0.12 + y, z, 0.006 + 0.011 * ROBFORM.wurf(i, 64), i % 3 ? 'erde' : 'stiel', i]);
    }
    W.brocken({ orte: E });
    W.put({ art: 'schnipsel', k: 12, n: 26, l: 0.07, orte: S, stroh: true });
    // ---- its eye, a strip of light below ----
    K.phase(3);
    K.teil('Auge');
    F.kasten('schwarz', -0.09, 0.09, 0.5, 0.535, 0.44, 0.492, 0.012);
    for (const s of [-1, 1]) {
      F.dreh('dunkel', [s * 0.048, 0.533, 0.468], [[0, 0], [0.0155, 0], [0.0155, 0.007], [0.0115, 0.007], [0.0105, 0.003], [0, 0.003]], { ax: 'y', seg: 18 }); // prettier-ignore
      F.dreh('dunkelblau', [s * 0.048, 0.535, 0.468], [[0, 0], [0.0102, 0], [0.008, 0.003], [0, 0.0042]], { ax: 'y', seg: 14 }); // prettier-ignore
    }
    W.licht('rob_lampe', { art: 'kasten', f: 'weiss', q: [-0.062, 0.062, 0.5345, 0.5365, 0.4455, 0.4505], r: 0.0008 });
    F.kasten('dunkel', -0.02, 0.02, 0.4, 0.505, 0.42, 0.446, 0.004);
    // ---- the driven wheels ----
    K.teil('Räder');
    for (const [n, s] of [
      ['radL', -1],
      ['radR', 1],
    ]) {
      // prettier-ignore
      const R = ROBFORM.kit(K, n),
        x = s * M.spur,
        b = 0.075,
        c = [x - b / 2, Y, M.rad];
      R.F.dreh('gummi', c, [[0.118, 0.004], [0.15, 0], [0.174, 0.006], [0.183, 0.02], [0.185, b / 2], [0.183, b - 0.02], [0.174, b - 0.006], [0.15, b], [0.118, b - 0.004]], { ax: 'x', seg: 34 }); // prettier-ignore
      R.stollen({ c: [x, Y, M.rad], r: 0.1838, b: b * 0.66, n: 22, h: 0.0065, w: 0.013, schraeg: 0.1 });
      R.F.dreh('hellgrau', [x - 0.024, Y, M.rad], [[0.122, 0], [0.126, 0.002], [0.126, 0.046], [0.122, 0.048], [0.108, 0.044], [0.104, 0.024], [0.108, 0.004], [0.122, 0]], { ax: 'x', seg: 30 }); // prettier-ignore
      R.F.dreh('dunkel', [x - 0.03, Y, M.rad], [[0, 0], [0.05, 0], [0.055, 0.005], [0.055, 0.055], [0.05, 0.06], [0, 0.06]], { ax: 'x', seg: 24 }); // prettier-ignore
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 2 * PI;
        R.zug('hellgrau', [[x, Y + 0.045 * cos(a), M.rad + 0.045 * sin(a)], [x, Y + 0.113 * cos(a), M.rad + 0.113 * sin(a)]], eck(0.026, 0.03, 0.005), { biege: 0, auf: [1, 0, 0] }); // prettier-ignore
      }
    }
    return { top: 0.95, b: 0.7, t: 1.3, dreh: { radL: { um: [-M.spur, Y, M.rad] }, radR: { um: [M.spur, Y, M.rad] } } };
  }
  return { bau, neu, merke, folge, masse: () => M };
})();
if (typeof window !== 'undefined') window.ROBKARRE = ROBKARRE;
