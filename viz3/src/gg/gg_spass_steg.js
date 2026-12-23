// ===================== natur-spass 9: the wobbly bridge (GGSPASS art 'wackelbruecke') =====================
// Nothing to press: as soon as somebody is on the walkway it gives way under him, every step rocks it on, sideways too – as gb_spass_rein.js
// (steg, stegSchritt) works it out from its length, its sag and one's weight. A jump makes it leap. Boards, ropes and hand ropes are one mesh,
// bent every frame while it moves; the floor one walks on goes along. When it hangs still again nothing runs.
import { GBSPREIN as R } from '../gbau/gb_spass_rein.js';
import { WALK } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { GGSPASS } from './gg_spass.js';
import { GGSPKLANG } from './gg_spass_klang.js';
export const GGSPSTEG = (() => {
  const S = { max: 0, laeuft: 0 }; // (tests) the largest movement
  const lokal = (X, x, y) => {
    const r = X.L.r,
      dx = x - r.cx,
      dy = y - r.cy;
    return [dx * r.c + dy * r.s, -dx * r.s + dy * r.c];
  };
  // where the walker is on it: metres from its beginning, null if not on it
  function drauf(X) {
    const [x, y] = lokal(X, P.x, P.y),
      a = X.sp.a,
      u = x - a[0];
    if (u < 0.02 || u > X.sp.l - 0.02 || Math.abs(y - a[1]) > X.sp.breit / 2 + 0.12) return null;
    const z = X.hoch(a[2] + X.z.B.leer(u) + X.z.B.dz(u));
    return P.feet > z - 0.5 && P.feet < z + 1.4 ? u : null;
  }
  // its floors in the walker's list: the level strips the kit laid out (gb_frei.js gehen)
  function boden(X) {
    if (X.z.F) return X.z.F;
    const a = X.sp.a,
      l = X.sp.l,
      L = [];
    for (const e of WALK) {
      if (e[9] !== X.L.r || e[4] < -40) continue;
      const m = (e[0] + e[1]) / 2 - a[0],
        z = X.hoch(a[2] + X.z.B.leer(m));
      if (m > 0 && m < l && Math.abs(e[4] - z) < 0.03 && e[1] - e[0] < 0.62) L.push({ e, m, z: e[4] });
    }
    return (X.z.F = L);
  }
  function los(X) {
    const B = X.z.B,
      a = X.sp.a;
    let feet = P.feet,
      luft = 0,
      kn = 0,
      v1 = 0;
    X.laeuft(dt => {
      const u = drauf(X),
        h = Math.min(dt, 0.1);
      // a landing after a jump
      let stoss = 0;
      if (P.air) luft = Math.min(luft, P.vz);
      else if (luft < -1.6) {
        if (u !== null) stoss = -luft;
        luft = 0;
      } else luft = 0;
      R.stegSchritt(B, h, u, P.speed || 0, stoss);
      if (stoss) {
        const q = X.welt(a[0] + B.x0, 0);
        GGSPKLANG.spiele('knarr', q[0], q[1], { vol: 0.9, rate: 0.8 });
      }
      X.biege('steg', (x, y, z, o) => {
        const m = x - a[0],
          s = B.dy(m),
          // the boards tilt as the walkway swings out; the hand ropes above only follow
          k = z - (a[2] + B.leer(Math.max(0, Math.min(X.sp.l, m)))),
          t = k < 0.35 ? (s / (0.8 * B.s)) * 0.8 : 0;
        o[0] = x;
        o[1] = y + s * (k < 0.35 ? 1 : 0.7);
        o[2] = z + B.dz(m) + (y - a[1]) * t;
      });
      let hub = 0;
      for (const f of boden(X)) {
        const d = B.dz(f.m);
        f.e[4] = f.z + d;
        hub = Math.max(hub, Math.abs(d));
      }
      S.max = Math.max(S.max, hub);
      // it takes one along sideways
      if (u !== null && !P.air) {
        const d = B.dy(u) - (X.z.y || 0),
          p = X.welt(0, d),
          p0 = X.welt(0, 0);
        P.x += p[0] - p0[0];
        P.y += p[1] - p0[1];
        X.z.y = B.dy(u);
      } else X.z.y = u === null ? 0 : B.dy(u);
      // the ropes creak where the swing turns
      const v = B.v[0] + B.v[1];
      if (v * v1 < 0 && (kn -= 1) <= 0 && B.unruhe > 0.045) {
        kn = 2 + Math.floor(Math.random() * 3);
        const q = X.welt(a[0] + B.x0, 0);
        GGSPKLANG.spiele('knarr', q[0], q[1], { vol: Math.min(0.8, B.unruhe * 4), rate: 0.9 + Math.random() * 0.3 });
      }
      v1 = v;
      feet = P.feet;
      if (u === null && B.auf < 0.01 && B.unruhe < 0.0035) ruhig(X);
    });
  }
  function ruhig(X) {
    const B = X.z.B;
    B.q.fill(0);
    B.v.fill(0);
    B.y = B.vy = B.auf = 0;
    X.gerade('steg');
    for (const f of boden(X)) f.e[4] = f.z;
    X.z.y = 0;
    X.laeuft(null);
  }
  GGSPASS.art('wackelbruecke', {
    melde(X) {
      X.z.B = R.steg({ l: X.sp.l, s: X.sp.s, m: 17 * X.sp.breit, p: 80 });
      return [];
    },
    nah(X) {
      if (!GGSPASS.LAUF.has(X) && drauf(X) !== null) {
        X.z.F = null;
        los(X);
      }
    },
    weg(X) {
      // (the thing was moved or built anew: its floors are written afresh by gb_3d)
      X.z.F = null;
    },
  });
  return { S, drauf };
})();
window.GGSPSTEG = GGSPSTEG;
