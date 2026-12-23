// ===================== V27c: from where one watches the router (FBLICK, pure) =====================
// The eye for what happens just now, in the machine's frame (metres; +x the left of the one who stands before it, +y the front). Front left stands the screen, right of the
// tool hangs the hose: one looks from the front, from the middle or a little from the right, never through the screen, never with the nose at it.
//   FBLICK.art(s, { arm, fertig })     the kind of view for a step        .auge(kind, w, prog, { uhr, brett, tisch, nocke })   → { p: [x, y, z], z: [x, y, z], fov }
//                                      ('schnitt': right at the cutter, chosen by hand)
//   FBLICK.frei(p, z, box, nah)        true: the line of sight does not go through the box, the eye is not nearer than `nah`
import { FMASS } from './fert_mass.js';
import { FTEILE } from './fert_mod_fraese_teile.js';
export const FBLICK = (() => {
  const { min, max, sin, cos, hypot } = Math,
    W = FMASS,
    Z0 = W.Z0,
    BOX = FTEILE.GESTELL.schirm, // [x0, x1, y0, y1, z0, z1]
    LINKS = BOX[0] - 0.27; // further to the left the eye never goes before the machine
  const art = (s, { arm = false, fertig = false } = {}) =>
    fertig
      ? 'schluss'
      : s.art === 'wechsel'
        ? 'rechen'
        : s.art === 'bahn'
          ? 'nah'
          : arm
            ? 'zelle'
            : s.art === 'start'
              ? 'start'
              : s.art === 'mensch'
                ? 'traegt'
                : s.art === 'eingeben'
                  ? 'schirm'
                  : s.art === 'spannen' || s.art === 'loesen'
                    ? 'griff'
                    : 'person';
  function auge(kind, w, prog, { uhr = 0, brett = [0, 0, Z0], tisch = [0, 0, 0.7], nocke = null } = {}) {
    const p = prog.platz[0],
      s = w.s;
    if (kind === 'schluss')
      // the finished board held into the light (the numbers stand below it)
      return {
        z: [brett[0] - 0.03, brett[1], brett[2] - 0.045],
        p: [tisch[0] - 0.05, tisch[1] + 1.03, tisch[2] + 0.83],
        fov: 40,
      };
    if (kind === 'traegt') {
      // the eyes of the one who carries it: they go with the board, near enough for both hands
      const [x, y, z] = brett;
      return {
        z: [x * 0.98, y - 0.03, z - 0.03],
        p: [min(LINKS, x * 0.88), max(0.6, y + 0.44), max(1.34, z + 0.44)],
        fov: 60,
      };
    }
    // router, arm, stack and table in one picture, from the front: the arm works at the right
    if (kind === 'zelle') return { z: [-0.66, 0.1, 0.96], p: [-0.42 + 0.14 * sin(uhr * 0.13), 2.35, 1.95], fov: 46 };
    // the whole machine while its axes look for their zero
    if (kind === 'start') return { z: [0.06, -0.02, 0.98], p: [-0.6 + 0.12 * sin(uhr * 0.2), 1.24, 1.52], fov: 46 };
    if (kind === 'griff' && nocke) {
      // over the clamp one turns: near enough for the hand with the key
      const [x, y] = nocke;
      return { z: [x, y + 0.02, Z0 + 0.035], p: [min(LINKS, x + 0.03), y + 0.36, Z0 + 0.4], fov: 50 };
    }
    if (kind === 'person' || kind === 'griff')
      return { z: [p[0] * 0.6, p[1] + 0.02, Z0 + 0.03], p: [-0.12, 0.98, 1.5], fov: 48 };
    if (kind === 'schirm') {
      // before the screen: what one types in stands there
      const q = FTEILE.SCHIRM.p;
      return { z: [q[0] - 0.02, q[1] - 0.05, q[2] - 0.05], p: [q[0] - 0.27, q[1] + 0.41, q[2] + 0.13], fov: 50 };
    }
    if (kind === 'rechen') {
      // over the board to the magazine: the changer comes down on its block, the sensor stands at the right
      const x = max(-0.2, min(0.2, w.x));
      return {
        z: [x * 0.9, W.MAG.y + 0.02, Z0 + 0.055],
        p: [min(LINKS, x * 0.7 - 0.02), W.MAG.y + 0.56, Z0 + 0.27],
        fov: 40,
      };
    }
    if (kind === 'schnitt') {
      // right at the cutter, the shoe taken away (gg/gg_fertigung_fraese.js): the edge, the chips, the fresh face behind it
      const q = [w.x, w.y, Z0 + w.z],
        a = -0.38 + 0.2 * sin(uhr * 0.11),
        x = min(LINKS, q[0] + sin(a) * 0.27);
      return {
        z: [q[0], q[1], q[2] + 0.018],
        p: [x, q[1] + Math.sqrt(max(0.02, 0.073 - (x - q[0]) ** 2)), q[2] + 0.15],
        fov: 40,
      };
    }
    if (kind === 'nah' && /schweizer|kante/.test(s.id)) {
      // an edge: low, from the front corner on the right along it, so that one sees the bevel grow round by round
      const rechts = p[0] - prog.R.b / 2000,
        vorn = p[1] + prog.R.l / 2000,
        k = 0.03 * sin(uhr * 0.09);
      return {
        z: [rechts + 0.05 + (w.x - rechts) * 0.3, p[1] + 0.06 + (w.y - p[1]) * 0.45, Z0 + 0.035],
        p: [max(-0.42, rechts - 0.24) + k, vorn + 0.17, Z0 + 0.21],
        fov: 44,
      };
    }
    // near the cutter: more on the tool than on the board, from the front and above; for the probe lower
    const x = p[0] + (w.x - p[0]) * 0.72,
      y = p[1] + (w.y - p[1]) * 0.72,
      a = -0.12 + 0.16 * sin(uhr * 0.07),
      r = 0.5 + prog.R.l * 0.0001;
    return {
      z: [x - 0.01, y + 0.015, Z0 + 0.035],
      p: [min(LINKS, x + sin(a) * r), y + cos(a) * r, Z0 + (s.messen ? 0.24 : 0.33)],
      fov: 42,
    };
  }
  function frei(p, z, B = BOX, nah = 0.25) {
    const d = [0, 1, 2].map(i => max(B[i * 2] - p[i], 0, p[i] - B[i * 2 + 1]));
    if (hypot(...d) < nah) return false;
    let t0 = 0,
      t1 = 1;
    for (let i = 0; i < 3; i++) {
      const v = z[i] - p[i];
      if (Math.abs(v) < 1e-9) {
        if (p[i] < B[i * 2] || p[i] > B[i * 2 + 1]) return true;
        continue;
      }
      const a = (B[i * 2] - p[i]) / v,
        b = (B[i * 2 + 1] - p[i]) / v;
      t0 = max(t0, min(a, b));
      t1 = min(t1, max(a, b));
      if (t0 > t1) return true;
    }
    return false;
  }
  return { art, auge, frei, BOX, LINKS };
})();
