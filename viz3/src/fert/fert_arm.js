// ===================== V27c: how the arm serves the router (FARM, pure) =====================
// Falko: „… oder noch weiter automatisiert“. The router is open now and its board lies in one corner of the table: the arm's yoke comes in from above, holds the board
// by the middles of its two narrow sides over the stop and the clamps, lifts it off, turns it over in the air and lays it back into the same corner – while the
// gantry waits at the back. Here are the ways of the hand, moment by moment; the joints follow from them (FZELLE.winkel), the picture draws them (GGFARM).
//   FARM.neu({ Q, A, T, M, ax, b })   Q: foot of the column [x, y, z] · A: middle of the board in the corner · T: … on the little table · M: … uppermost on the stack
//                                 ax: the direction the magazine's own x axis looks · b: the board's breadth – metres of the machine's frame
//      .stelle(id, u)   step 'einlegen' | 'wenden' | 'entnehmen' at u (0 … 1); another id: it rests → { W: the wrist [x, y, z], g: where the hand points, auf: how far a
//                       leg is open, hat: -1 not yet · 0 it holds the board · 1 no more, c, th, roll: the board's middle, the angle of its long axis, its turn about that }
//      .stapel          { c, th } the blank that waits
import { FZELLE } from './fert_mod_zelle.js';
export const FARM = (() => {
  const { sin, cos, atan2, hypot, PI, max, min } = Math,
    { ARM } = FZELLE,
    D = ARM.hand + ARM.greif, // from the wrist to the beam of the yoke
    H = ARM.buegel,
    VOR = [0.42, 0.22],
    glatt = t => {
      t = max(0, min(1, t));
      return t * t * (3 - 2 * t);
    },
    // an angle brought next to another one
    nah = (w, zu) => w - 2 * PI * Math.round((w - zu) / (2 * PI));
  function neu({ Q, A, T, M, ax = 0, b = 0.3 }) {
    // it reaches over the table from its own side; the board's long axis there looks to the front (+90°), so does it keep to the hand all the way
    const gA = Q[0] <= A[0] ? 0 : PI,
      kappa = PI / 2 - gA,
      // the yoke lies along the blank, the hand points away from the column
      quer = (w, c) =>
        [w + PI / 2, w - PI / 2].sort(
          (p, q) => cos(q) * (c[0] - Q[0]) + sin(q) * (c[1] - Q[1]) - cos(p) * (c[0] - Q[0]) - sin(p) * (c[1] - Q[1])
        )[0],
      gM = nah(quer(ax, M), gA),
      // round by the front to the little table: the hand turns the same way as the arm
      gT = gA + PI / 2,
      hoch = max(1.25, A[2] + b / 2 + 0.14), // the board's middle while it is carried
      wende = A[2] + b / 2 + 0.05; // … and while it is turned over: its lower edge clear of stop and clamps
    // the wrist for a board with its middle at c
    const w = (c, g, z = c[2], roll = 0, auf = 0) => ({
      W: [c[0] - D * cos(g), c[1] - D * sin(g), z + H],
      g,
      roll,
      auf,
    });
    // before the table, on the arm's side and well to the front: every way in and out leads over this place, so the beam never comes near the waiting gantry
    const V = [A[0] - VOR[0] * cos(gA), A[1] + VOR[1]],
      vor = (z, roll = 0, auf = 0) => w(V, gA, z, roll, auf);
    const offen = ARM.auf,
      ruhe = w(M, gM, M[2] + 0.3, 0, offen),
      mit = (q, x) => Object.assign({}, q, x);
    // [share of the step, where, how it gets there: 'l' straight · 's' round its column, does it hold the board from here on]
    const WEG = {
      einlegen: [
        [0, ruhe],
        [0.11, w(M, gM, M[2], 0, offen), 'l'],
        [0.15, w(M, gM), 'l', 1],
        [0.28, w(M, gM, hoch), 'l', 1],
        [0.5, vor(hoch), 's', 1],
        [0.62, w(A, gA, hoch), 'l', 1],
        [0.77, w(A, gA), 'l', 1],
        [0.81, w(A, gA, A[2], 0, offen), 'l'],
        [0.87, w(A, gA, A[2] + 0.2, 0, offen), 'l'],
        [0.93, vor(A[2] + 0.25, 0, offen), 'l'],
        [1, ruhe, 's'],
      ],
      wenden: [
        [0, ruhe],
        [0.1, vor(A[2] + 0.25, 0, offen), 's'],
        [0.18, w(A, gA, A[2] + 0.2, 0, offen), 'l'],
        [0.26, w(A, gA, A[2], 0, offen), 'l'],
        [0.3, w(A, gA), 'l', 1],
        [0.4, w(A, gA, wende), 'l', 1],
        [0.6, w(A, gA, wende, PI), 'l', 1],
        [0.72, w(A, gA, A[2], PI), 'l', 1],
        [0.76, w(A, gA, A[2], PI, offen), 'l'],
        [0.83, w(A, gA, A[2] + 0.2, PI, offen), 'l'],
        [0.9, vor(A[2] + 0.25, PI, offen), 'l'],
        [1, mit(ruhe, { roll: PI }), 's'],
      ],
      entnehmen: [
        [0, mit(ruhe, { roll: PI })],
        [0.1, vor(A[2] + 0.25, PI, offen), 's'],
        [0.16, w(A, gA, A[2] + 0.2, PI, offen), 'l'],
        [0.22, w(A, gA, A[2], PI, offen), 'l'],
        [0.26, w(A, gA, A[2], PI), 'l', 1],
        [0.36, w(A, gA, hoch, PI), 'l', 1],
        [0.45, vor(hoch, PI), 'l', 1],
        [0.72, w(T, gT, hoch, PI), 'v', 1],
        [0.82, w(T, gT, T[2], PI), 'l', 1],
        [0.86, w(T, gT, T[2], PI, offen), 'l'],
        [0.92, w(T, gT, T[2] + 0.35, PI, offen), 'l'],
        [1, mit(ruhe, { roll: PI }), 's'],
      ],
    };
    const pol = P => [atan2(P[1] - Q[1], P[0] - Q[0]), hypot(P[0] - Q[0], P[1] - Q[1])],
      SEITE = atan2(1, 0); // the front, seen from the column
    function zwischen(a, e, k, art) {
      const mix = (p, q) => p + (q - p) * k;
      let W;
      if (art === 's' || art === 'v') {
        const p = pol(a.W),
          q = pol(e.W);
        // 'v': round by the front, where nothing stands; else the short way
        q[0] = nah(q[0], p[0]);
        if (art === 'v') {
          const vorn = nah(SEITE, p[0]),
            d = q[0] - p[0];
          if ((vorn - p[0]) * d < 0) q[0] -= Math.sign(d) * 2 * PI;
        }
        const f = mix(p[0], q[0]),
          // on the way it draws the board in a little
          r = mix(p[1], q[1]) - (a.auf ? 0 : 0.07 * sin(PI * k));
        W = [Q[0] + r * cos(f), Q[1] + r * sin(f), mix(a.W[2], e.W[2])];
      } else W = [0, 1, 2].map(i => mix(a.W[i], e.W[i]));
      return { W, g: mix(a.g, nah(e.g, a.g)), roll: mix(a.roll, e.roll), auf: mix(a.auf, e.auf) };
    }
    const lage = (c, g, roll) => ({ c: c.slice(0, 3), th: g + kappa, roll });
    function stelle(id, u) {
      const L = WEG[id];
      if (!L) return Object.assign({ hat: 0 }, ruhe, { c: null });
      let i = 1;
      while (i < L.length - 1 && u > L[i][0]) i++;
      const a = L[i - 1],
        e = L[i],
        o = zwischen(a[1], e[1], glatt((u - a[0]) / max(1e-6, e[0] - a[0])), e[2]),
        an = L.findIndex(q => q[3]), // closing on it
        ab = L.length - 1 - [...L].reverse().findIndex(q => q[3]); // the last moment it holds it
      o.hat = u <= L[an - 1][0] ? -1 : u >= L[ab][0] ? 1 : 0;
      const wo =
        o.hat < 0
          ? id === 'einlegen'
            ? lage(M, gM, 0)
            : lage(A, gA, id === 'wenden' ? 0 : PI)
          : o.hat > 0
            ? id === 'entnehmen'
              ? lage(T, gT, PI)
              : lage(A, gA, id === 'wenden' ? PI : 0)
            : lage([o.W[0] + D * cos(o.g), o.W[1] + D * sin(o.g), o.W[2] - H], o.g, o.roll);
      return Object.assign(o, wo);
    }
    return { stelle, ruhe, stapel: lage(M, gM, 0), WEG, D, H };
  }
  return { neu, D, H };
})();
if (typeof window !== 'undefined') window.FARM = FARM;
