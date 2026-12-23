// ===================== v25-roboter 25: a drum that turns compost (ROBTROMMEL, pure) =====================
// Nobody forks a heap over: what comes in at the hatch is turned a few times a week, gets air and is earth after two months or three. It hangs on an axle in a wooden
// trestle, so high that a crate fits below it.
//   ROBTROMMEL.bau(K)     → { top, b, t, dreh }       moves: 'trommel' about dreh.um (along x)
//   ROBTROMMEL.schwung(Z, dt)    Z { a: its angle, w: how fast } – it swings out with its load low
import { ROBFORM } from './rob_form.js';
export const ROBTROMMEL = (() => {
  const { sin, cos, PI, abs } = Math;
  const eck = (b, h, k = 0.003) => ROBFORM.eckig(b, h, k),
    M = { r: 0.29, l: 0.72, z: 0.82 };
  function schwung(Z, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.01)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      // the load slides back down: it pulls the drum round the last bit to where the hatch is on top, and rubs
      Z.w += (-7.5 * sin(Z.a) - 0.75 * Z.w) * h;
      Z.a += Z.w * h;
    }
    if (abs(Z.w) < 0.03 && abs(sin(Z.a)) < 0.02 && cos(Z.a) > 0) Z.w = Z.a = 0;
    return Z.w !== 0;
  }
  function bau(K) {
    const R = ROBFORM.kit(K),
      { F } = R,
      z = M.z,
      xs = M.l / 2 + 0.075,
      w01 = (...v) => ROBFORM.wurf(...v),
      brett = (a, b, br, di, auf, k) =>
        R.zug('holz', [a, b], eck(br, di), { biege: 0, auf, lang: 1.2, ab: 2 * w01(k, 27) });
    K.phase(1);
    K.teil('Bock');
    for (const s of [-1, 1]) {
      const x = s * xs;
      for (const y of [-1, 1]) {
        brett([x, y * 0.36, 0.01], [x, y * 0.025, z + 0.03], 0.055, 0.055, [1, 0, 0], x + y);
        F.kasten('beton', x - 0.08, x + 0.08, y * 0.36 - 0.08, y * 0.36 + 0.08, -0.03, 0.014, 0.006);
      }
      brett([x + s * 0.036, -0.3, 0.2], [x + s * 0.036, 0.3, 0.2], 0.09, 0.022, [0, 0, 1], x * 3);
      // the bearing: a block of oak with a steel strap over the axle
      F.kasten('braun', x - 0.03, x + 0.03, -0.05, 0.05, z - 0.045, z + 0.004, 0.005);
      R.zug('stahl', [[x, -0.047, z - 0.02], [x, -0.03, z + 0.022], [x, 0.03, z + 0.022], [x, 0.047, z - 0.02]], eck(0.034, 0.004, 0.001), { biege: 0.02, auf: [0, 0, 1] }); // prettier-ignore
    }
    brett([-xs, 0, 0.2], [xs, 0, 0.2], 0.05, 0.05, [0, 0, 1], 40);
    // ---- the drum ----
    K.phase(2);
    K.teil('Trommel');
    const T = ROBFORM.kit(K, 'trommel'),
      l = M.l / 2,
      P = [[0, 0], [0.09, 0], [0.1, 0.012], [0.2, 0.014], [0.262, 0.004], [M.r - 0.012, 0.012], [M.r, 0.03]]; // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const a = 0.05 + i * 0.105;
      P.push([M.r, a], [M.r + 0.009, a + 0.012], [M.r + 0.009, a + 0.03], [M.r, a + 0.042]);
    }
    P.push([M.r, M.l - 0.03], [M.r - 0.012, M.l - 0.012], [0.262, M.l - 0.004], [0.2, M.l - 0.014], [0.1, M.l - 0.012], [0.09, M.l], [0, M.l]); // prettier-ignore
    T.F.dreh('guss', [-l, 0, z], P, { ax: 'x', seg: 40 });
    T.F.dreh('stahl', [-xs - 0.06, 0, z], [[0, 0], [0.0145, 0], [0.0145, 2 * xs + 0.13], [0, 2 * xs + 0.13]], { ax: 'x', seg: 14 }); // prettier-ignore
    // holes for the air in both ends, a ring of them
    for (const s of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 2 * PI + 0.2;
        T.F.dreh('schwarz', [s * (l - 0.012) - (s < 0 ? 0.0055 : 0), 0.155 * cos(a), z + 0.155 * sin(a)], [[0, 0], [0.0125, 0], [0.0125, 0.0055], [0, 0.0055]], { ax: 'x', seg: 12 }); // prettier-ignore
      }
    // the hatch: a bent plate that slides, two rails, a grip, a catch
    const bogen = (r, a0, a1, x) => Array.from({ length: 9 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 8; return [x, r * sin(a), z + r * cos(a)]; }); // prettier-ignore
    T.zug('schwarz', bogen(M.r + 0.014, -0.5, 0.5, 0), eck(0.006, 0.34, 0.002), { biege: 0, auf: [1, 0, 0] });
    for (const x of [-0.185, 0.185]) T.zug('stahl', bogen(M.r + 0.016, -0.72, 0.72, x), eck(0.014, 0.022, 0.002), { biege: 0, auf: [1, 0, 0] }); // prettier-ignore
    T.zug('stahl', [[-0.06, 0.098, z + 0.292], [-0.055, 0.115, z + 0.322], [0.055, 0.115, z + 0.322], [0.06, 0.098, z + 0.292]], ROBFORM.rund(0.006, 8), { biege: 0.014 }); // prettier-ignore
    T.F.kasten('stahl', -0.025, 0.025, -0.168, -0.128, z + 0.268, z + 0.292, 0.003);
    // the crank: on the right, a wooden grip that turns
    const xk = xs + 0.062;
    T.zug(
      'stahl',
      [
        [xk, 0, z],
        [xk, 0.19, z - 0.1],
      ],
      eck(0.028, 0.008, 0.002),
      { biege: 0, auf: [1, 0, 0] }
    );
    T.F.dreh(
      'dunkel',
      [xk - 0.012, 0, z],
      [
        [0, 0],
        [0.024, 0],
        [0.024, 0.024],
        [0, 0.024],
      ],
      { ax: 'x', seg: 14 }
    );
    T.F.dreh('braun', [xk + 0.006, 0.19, z - 0.1], [[0, 0], [0.012, 0], [0.0175, 0.02], [0.0185, 0.06], [0.015, 0.1], [0.0165, 0.115], [0, 0.118]], { ax: 'x', seg: 14 }); // prettier-ignore
    // ---- a crate for what is ready ----
    K.teil('Kiste');
    for (let i = 0; i < 2; i++) {
      const h = 0.055 + i * 0.085;
      for (const y of [-0.21, 0.21]) brett([-0.3, y, h], [0.3, y, h], 0.014, 0.078, [0, 0, 1], 50 + i + y);
      for (const x of [-0.3, 0.3]) brett([x, -0.21, h], [x, 0.21, h], 0.014, 0.078, [0, 0, 1], 60 + i + x);
    }
    R.erdbett({ x0: -0.292, x1: 0.292, y0: -0.202, y1: 0.202, z: 0.115, c: 0.05, k: 14, rau: 0.02 });
    K.col(-xs, xs, -0.3, 0.3, 0, z + 0.3);
    return { top: z + M.r + 0.05, b: 2 * xs + 0.3, t: 0.8, dreh: { um: [0, 0, z] } };
  }
  return { bau, schwung, masse: () => M };
})();
if (typeof window !== 'undefined') window.ROBTROMMEL = ROBTROMMEL;
