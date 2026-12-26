// ===================== V48: no bough in a house (BAUMRAUMREIN, pure) =====================
// Falko, 26.12.2026: „wenn du fehler oder unstimmigkeiten am planer bemerkst dann bitte ausbessern“. The garage beside the new hall stands under the cherry tree: its lowest boughs came
// through the wall and hung before the oiling table. Whoever sets a house beside a tree cuts such boughs off; the leaves' material leaves them out in these boxes (garden/baum_licht.js RAUM).
//   BAUMRAUMREIN.kasten(P, z0, z1, rand)   the rectangle round an outline P [[x, y] …] in site metres, wider by rand, from z0 to z1 → { m, u, hx, hy, z0, z1 }
//   BAUMRAUMREIN.wahl(K, kronen, max)      those of the boxes K that a crown { x, y, z, rh, rv } reaches, the ones deepest in it first
//   BAUMRAUMREIN.zahlen(K)                 eight numbers a box, in three's axes (x, −y): its middle, the way of its first side, its half sides, foot, top
//   BAUMRAUMREIN.drin(q, p)                is the place p [x, y, z] in the box q? (as the shader counts it)
export const BAUMRAUMREIN = (() => {
  function kasten(P, z0, z1, rand = 0) {
    // along its longest side
    let u = [1, 0],
      best = 0;
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best + 1e-6) [best, u] = [l, [(b[0] - a[0]) / l, (b[1] - a[1]) / l]];
    });
    const L = P.map(p => p[0] * u[0] + p[1] * u[1]),
      Q = P.map(p => p[1] * u[0] - p[0] * u[1]),
      [l0, l1, q0, q1] = [Math.min(...L), Math.max(...L), Math.min(...Q), Math.max(...Q)],
      l = (l0 + l1) / 2,
      q = (q0 + q1) / 2;
    return {
      m: [l * u[0] - q * u[1], l * u[1] + q * u[0]],
      u,
      hx: (l1 - l0) / 2 + rand,
      hy: (q1 - q0) / 2 + rand,
      z0,
      z1,
    };
  }
  const drin = (q, p) => {
    const x = p[0] - q.m[0],
      y = p[1] - q.m[1];
    return (
      p[2] > q.z0 && p[2] < q.z1 && Math.abs(x * q.u[0] + y * q.u[1]) < q.hx && Math.abs(y * q.u[0] - x * q.u[1]) < q.hy
    );
  };
  // how deep a crown leans into the box, seen from above (≤ 0: not at all, or only over its roof)
  function tief(q, k) {
    if (k.z - k.rv * 2 > q.z1) return 0;
    const x = k.x - q.m[0],
      y = k.y - q.m[1],
      dx = Math.max(0, Math.abs(x * q.u[0] + y * q.u[1]) - q.hx),
      dy = Math.max(0, Math.abs(y * q.u[0] - x * q.u[1]) - q.hy);
    return k.rh * 1.3 - Math.hypot(dx, dy);
  }
  const wahl = (K, kronen, max = 8) =>
    K.map(q => ({ q, t: Math.max(0, ...kronen.map(k => tief(q, k))) }))
      .filter(e => e.t > 0)
      .sort((a, b) => b.t - a.t)
      .slice(0, max)
      .map(e => e.q);
  const zahlen = K => K.flatMap(q => [q.m[0], -q.m[1], q.u[0], -q.u[1], q.hx, q.hy, q.z0, q.z1]);
  return { kasten, drin, tief, wahl, zahlen };
})();
