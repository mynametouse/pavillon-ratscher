// ===================== v27-netz 3: hours of sun at a plant, and who takes them (GPWALDLICHT, pure) =====================
// The sun map (gp_sonnenkarte.js) lays every shadow on the ground, cell by cell. Here the places are the plants themselves, at the height of their leaves: the
// same day, the same steps, the same sun, but each ray from a plant to the sun is asked which crown or house it meets – eighty plants among a hundred crowns
// in a few milliseconds, and it is known who stands in the light (viz3/test/unit/gp_waldgarten_licht.test.mjs holds both against each other).
//   GPWALDLICHT.lauf(nord)                       the steps of 21 June: [{ x, y, z: towards the sun, dt: hours }], their sum .max
//   GPWALDLICHT.stunden(orte, kronen, kisten, L)  orte [{ x, y, z, selbst? }]  kronen [{ x, y, zc, a, r, k }]  kisten [{ foot, h, k }]  k: the share it stops
//        → { h: Float32Array hours, nimmt(i, j) hours that crown j takes from place i (kisten follow after the crowns) }
import { GPSUN } from './gplan_sun.js';
import { GPSONNE } from './gp_sonnenkarte.js';
export const GPWALDLICHT = (() => {
  const TAG = { y: 2027, m: 6, d: 21 },
    D2R = Math.PI / 180,
    LAUF = new Map();
  // (the garden may lie turned in its coordinates: site.nord, gplan/gplan_sun.js)
  function lauf(nord, schritt = 20) {
    const n0 = GPSUN.nord,
      n = Number.isFinite(nord) ? nord : n0,
      key = n + ':' + schritt;
    if (LAUF.has(key)) return LAUF.get(key);
    let L;
    try {
      GPSUN.nord = n;
      L = GPSONNE.lauf(TAG, { schritt })
        .steps.filter(s => s.auf)
        .map(s => {
          const c = Math.cos(s.el * D2R);
          return {
            x: Math.sin(s.az * D2R) * c,
            y: Math.cos(s.az * D2R) * c,
            z: Math.sin(s.el * D2R),
            dt: schritt / 60,
          };
        });
    } finally {
      GPSUN.nord = n0;
    }
    L.max = L.reduce((s, e) => s + e.dt, 0);
    if (LAUF.size > 8) LAUF.clear();
    LAUF.set(key, L);
    return L;
  }
  // does the way from (x, y) by (dx, dy) cross the outline, or start in it?
  function trifftKiste(P, x, y, dx, dy) {
    let drin = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const ax = P[j][0],
        ay = P[j][1],
        bx = P[i][0],
        by = P[i][1];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) drin = !drin;
      const ex = bx - ax,
        ey = by - ay,
        n = dx * ey - dy * ex;
      if (n > -1e-12 && n < 1e-12) continue;
      const u = ((ax - x) * ey - (ay - y) * ex) / n,
        v = ((ax - x) * dy - (ay - y) * dx) / n;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) return true;
    }
    return drin;
  }
  function stunden(orte, kronen, kisten = [], L = lauf()) {
    const n = orte.length,
      m = kronen.length,
      q = kisten.length,
      h = new Float32Array(n),
      N = new Float32Array(n * (m + q)),
      K = kronen.map(k => ({ x: k.x, y: k.y, zc: k.zc, top: k.zc + k.a, r2: k.r * k.r, f: k.r / k.a, k: k.k })),
      B = kisten.map(b => {
        const c = b.foot.reduce((s, p) => [s[0] + p[0] / b.foot.length, s[1] + p[1] / b.foot.length], [0, 0]);
        return {
          P: b.foot,
          h: b.h,
          k: b.k ?? 1,
          x: c[0],
          y: c[1],
          r: Math.max(...b.foot.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))),
        };
      }),
      treff = new Int32Array(m + q);
    for (const s of L) {
      for (const k of K) {
        k.uz = s.z * k.f;
        k.A = s.x * s.x + s.y * s.y + k.uz * k.uz;
      }
      const w = Math.hypot(s.x, s.y) || 1e-9;
      for (let i = 0; i < n; i++) {
        const o = orte[i];
        let licht = 1,
          t = 0;
        for (let j = 0; j < m; j++) {
          const k = K[j];
          if (k.top <= o.z || j === o.selbst) continue;
          const x = o.x - k.x,
            y = o.y - k.y,
            // seen from beside: how far the crown's middle lies off the ray
            quer = x * s.y - y * s.x;
          if (quer * quer > k.r2 * w * w) continue;
          const z = (o.z - k.zc) * k.f,
            b = x * s.x + y * s.y + z * k.uz,
            c = x * x + y * y + z * z - k.r2;
          if (c >= 0 && (b >= 0 || b * b < k.A * c)) continue;
          licht *= 1 - k.k;
          treff[t++] = j;
        }
        for (let j = 0; j < q; j++) {
          const b = B[j];
          if (b.h <= o.z) continue;
          const weit = (b.h - o.z) / s.z,
            quer = ((o.x - b.x) * s.y - (o.y - b.y) * s.x) / w;
          if (quer > b.r || quer < -b.r) continue;
          if (!trifftKiste(b.P, o.x, o.y, s.x * weit, s.y * weit)) continue;
          licht *= 1 - b.k;
          treff[t++] = m + j;
        }
        h[i] += licht * s.dt;
        if (!t) continue;
        // what is lost goes to those in the way, by how much each stops alone
        let S = 0;
        for (let e = 0; e < t; e++) S += treff[e] < m ? K[treff[e]].k : B[treff[e] - m].k;
        if (!S) continue;
        const f = ((1 - licht) * s.dt) / S;
        for (let e = 0; e < t; e++) N[i * (m + q) + treff[e]] += f * (treff[e] < m ? K[treff[e]].k : B[treff[e] - m].k);
      }
    }
    return { h, nimmt: (i, j) => N[i * (m + q) + j] };
  }
  return { TAG, lauf, stunden };
})();
