// ===================== natur-aussen: where on a wall there is room for a lamp (GGWANDREIN, pure) =====================
// A wall seen square on, cut into cells of 5 cm: how far out its surface stands in each, and what it is there. A lamp hangs on bare wall – beside a window
// and its shutters, not before the pane, not on a door leaf –, a flower box under the window.
//   GGWANDREIN.neu(u0, u1, z0, z1)     an empty map: u metres along the wall, z above its foot
//   GGWANDREIN.male(K, a, b, c, art)   a triangle, corners [u, z, how far out (m)]; art 0 wall and whatever stands on it, 1 glass, 2 a door
//   GGWANDREIN.ebene(K)                how far out the bare wall is: the depth most of it has
//   GGWANDREIN.platz(K, u, z, r, o)    the nearest place for a thing touching the wall with r = [half width, from, to] over its foot: [du, dz], or null;
//                                      o.unter: rather lower than aside
//   GGWANDREIN.vorn(K, u, z, r, t0)    how far out the wall stands under it
export const GGWANDREIN = (() => {
  const ZELLE = 0.05,
    LEER = -9;
  function neu(u0, u1, z0, z1) {
    const nu = Math.max(1, Math.ceil((u1 - u0) / ZELLE)),
      nz = Math.max(1, Math.ceil((z1 - z0) / ZELLE));
    return { u0, z0, nu, nz, t: new Float32Array(nu * nz).fill(LEER), a: new Uint8Array(nu * nz) };
  }
  function male(K, a, b, c, art) {
    const x = p => (p[0] - K.u0) / ZELLE - 0.5,
      y = p => (p[1] - K.z0) / ZELLE - 0.5,
      ax = x(a),
      ay = y(a),
      bx = x(b),
      by = y(b),
      cx = x(c),
      cy = y(c),
      F = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (Math.abs(F) < 1e-9) return;
    const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
      i1 = Math.min(K.nu - 1, Math.floor(Math.max(ax, bx, cx))),
      j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))),
      j1 = Math.min(K.nz - 1, Math.floor(Math.max(ay, by, cy)));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const v = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / F,
          w = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / F;
        if (v < -1e-6 || w < -1e-6 || v + w > 1 + 1e-6) continue;
        const t = a[2] + (b[2] - a[2]) * v + (c[2] - a[2]) * w,
          k = j * K.nu + i;
        if (t > K.t[k]) {
          K.t[k] = t;
          K.a[k] = art;
        }
      }
  }
  // (the bare wall under the windows and between them has more cells of one depth than anything standing on it)
  function ebene(K) {
    const H = new Map();
    for (let k = 0; k < K.t.length; k++) {
      if (K.a[k] || K.t[k] < -0.4 || K.t[k] > 0.4) continue;
      const b = Math.round(K.t[k] * 100);
      for (const e of [-1, 0, 1]) H.set(b + e, (H.get(b + e) || 0) + (e ? 0.5 : 1));
    }
    let best = null;
    for (const [b, n] of H) if (!best || n > best[1]) best = [b, n];
    return best ? best[0] / 100 : null;
  }
  // does it touch bare wall there: grooves between boards and logs may lie deeper, nothing may stand out
  function frei(K, t0, u, z, r, rand = 0.02) {
    const i0 = Math.floor((u - r[0] - rand - K.u0) / ZELLE),
      i1 = Math.floor((u + r[0] + rand - K.u0) / ZELLE),
      j0 = Math.floor((z + r[1] - K.z0) / ZELLE),
      j1 = Math.floor((z + r[2] - K.z0) / ZELLE);
    if (i0 < 0 || i1 >= K.nu || j0 < 0 || j1 >= K.nz) return false;
    let gut = 0,
      n = 0;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * K.nu + i;
        n++;
        if (K.a[k]) return false;
        if (K.t[k] > t0 - 0.05 && K.t[k] < t0 + 0.028) gut++;
      }
    return gut >= 0.93 * n;
  }
  // the outermost of the wall under it: there its back lies
  function vorn(K, u, z, r, t0) {
    let t = LEER;
    for (let j = Math.floor((z + r[1] - K.z0) / ZELLE); j <= Math.floor((z + r[2] - K.z0) / ZELLE); j++)
      for (let i = Math.floor((u - r[0] - K.u0) / ZELLE); i <= Math.floor((u + r[0] - K.u0) / ZELLE); i++) {
        const v = i >= 0 && i < K.nu && j >= 0 && j < K.nz ? K.t[j * K.nu + i] : LEER;
        if (v < t0 + 0.028) t = Math.max(t, v);
      }
    return t > t0 - 0.05 ? t : t0;
  }
  function platz(K, u, z, r, o = {}) {
    const t0 = o.ebene ?? ebene(K);
    if (t0 === null) return null;
    let best = null;
    for (let j = 0; j <= 20; j++)
      for (const sz of j ? [-1, 1] : [0])
        for (let i = 0; i <= 32; i++)
          for (const su of i ? [-1, 1] : [0]) {
            const du = i * su * ZELLE,
              dz = j * sz * ZELLE;
            // a lamp keeps its height as far as it can, a flower box its place along the wall
            const w = o.unter ? Math.abs(du) * 2.4 + (dz > 0 ? dz * 3 : -dz) : Math.abs(du) + Math.abs(dz) * 4;
            if (best && w >= best[2]) continue;
            if (frei(K, t0, u + du, z + dz, r)) best = [du, dz, w];
          }
    return best && best[2] <= (o.weit ?? 1.7) ? [best[0], best[1]] : null;
  }
  return { ZELLE, neu, male, ebene, frei, vorn, platz };
})();
