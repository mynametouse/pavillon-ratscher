// ===================== only what is in view of the ground round the garden (GELSICHT, altlasten 23.12.2026) =====================
// The ground beyond the garden is two nets, 114,000 and 80,000 triangles, with the garden in the middle of both (world/ratscher.js buildTerrain): whichever way
// one looks, all of it went to the graphics card, most of it behind one's back. Here the triangles are put in order by the direction in which they lie from the
// middle – N sectors, written twice one after the other, so that any stretch round the circle is one stretch of the index –, and before each picture the stretch
// in view is chosen (geometry.drawRange). One call as before, the same triangles in view, no new program; a mirror or a map with a camera of its own gets its own.
//   GELSICHT.ordne(mesh, x, y)   the net's triangles by their direction from (x, y), which must lie in a hole of the net · GELSICHT.wahl(mesh, camera)
//   [from, count] of the index · GELSICHT.S { an, netze, ganz, gezeichnet }  (triangles, last picture)    ?nogelsicht: all of it, as before
import * as THREE from 'three';
export const GELSICHT = (() => {
  const S = { an: !/[?&]nogelsicht\b/.test(location.search), netze: 0, ganz: 0, gezeichnet: 0 };
  const N = 32,
    NETZE = new WeakMap(); // mesh → { n: its whole index, von: where each sector begins, K: the corners of each sector's box }
  function ordne(me, x, y) {
    if (!S.an) return;
    const g = me.geometry,
      p = g.attributes.position.array, // (natur-start: read straight from the row, two hundred thousand triangles)
      I = g.index.array,
      n = I.length,
      sek = new Uint8Array(n / 3),
      F = Array.from({ length: N }, () => ({ n: 0, a0: 9, a1: -9, r0: Infinity, r1: 0, z0: Infinity, z1: -Infinity })),
      w = (2 * Math.PI) / N;
    for (let t = 0; t < n; t += 3) {
      const a = I[t],
        b = I[t + 1],
        c = I[t + 2],
        mx = (p[a * 3] + p[b * 3] + p[c * 3]) / 3 - x,
        my = -(p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3 - y,
        s = Math.min(N - 1, Math.floor((Math.atan2(my, mx) + Math.PI) / w)),
        f = F[s];
      sek[t / 3] = s;
      f.n += 3;
      for (let k = 0; k < 3; k++) {
        const i = I[t + k] * 3,
          vx = p[i] - x,
          vy = -p[i + 2] - y,
          r = Math.hypot(vx, vy),
          z = p[i + 1];
        let d = Math.atan2(vy, vx) + Math.PI - (s + 0.5) * w; // from the sector's middle
        if (d > Math.PI) d -= 2 * Math.PI;
        if (d < -Math.PI) d += 2 * Math.PI;
        f.a0 = Math.min(f.a0, d);
        f.a1 = Math.max(f.a1, d);
        f.r0 = Math.min(f.r0, r);
        f.r1 = Math.max(f.r1, r);
        f.z0 = Math.min(f.z0, z);
        f.z1 = Math.max(f.z1, z);
      }
    }
    const von = new Uint32Array(2 * N + 1),
      zu = new Uint32Array(N);
    for (let s = 0; s < 2 * N; s++) von[s + 1] = von[s] + F[s % N].n;
    const neu = new I.constructor(2 * n);
    zu.set(von.subarray(0, N));
    for (let t = 0; t < n; t += 3) {
      const o = zu[sek[t / 3]];
      neu[o] = neu[o + n] = I[t];
      neu[o + 1] = neu[o + 1 + n] = I[t + 1];
      neu[o + 2] = neu[o + 2 + n] = I[t + 2];
      zu[sek[t / 3]] += 3;
    }
    g.setIndex(new THREE.BufferAttribute(neu, 1));
    g.setDrawRange(0, n); // (for whoever else looks into the net – a ray –: each triangle once)
    // the corners of a sector: seen from above a quarter of a ring, its outer edge laid outside the arc
    const K = F.map((f, s) => {
      if (!f.n) return null;
      const m = (s + 0.5) * w - Math.PI,
        aus = f.r1 / Math.cos(Math.min(1.2, (f.a1 - f.a0) / 2)),
        L = [];
      for (const [d, r] of [
        [f.a0, f.r0],
        [f.a1, f.r0],
        [f.a0, aus],
        [f.a1, aus],
      ])
        for (const z of [f.z0, f.z1]) L.push(x + Math.cos(m + d) * r, z, -(y + Math.sin(m + d) * r));
      return L;
    });
    NETZE.set(me, { n, von, K });
    S.netze++;
    const vor = me.onBeforeRender,
      nach = me.onAfterRender;
    me.onBeforeRender = function (r, sc, cam, geo, mat, gr) {
      vor.call(this, r, sc, cam, geo, mat, gr);
      const [a, c] = S.an ? wahl(me, cam) : [0, n]; // (an: tests compare the picture with all of it)
      g.drawRange.start = a;
      g.drawRange.count = c;
      S.ganz = n / 3;
      S.gezeichnet = c / 3;
    };
    me.onAfterRender = function (r, sc, cam, geo, mat, gr) {
      g.drawRange.start = 0;
      g.drawRange.count = n;
      nach.call(this, r, sc, cam, geo, mat, gr);
    };
  }
  const M = new THREE.Matrix4(),
    FR = new THREE.Frustum(),
    da = new Uint8Array(N);
  // a sector is out of view when all its corners lie behind one and the same side of what the camera sees
  function wahl(me, cam) {
    const Q = NETZE.get(me);
    FR.setFromProjectionMatrix(
      M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(me.matrixWorld)
    );
    let zahl = 0;
    for (let s = 0; s < N; s++) {
      const L = Q.K[s];
      let drin = L ? 1 : 0;
      for (let p = 0; drin && p < 6; p++) {
        const { normal: v, constant: c } = FR.planes[p];
        let aus = true;
        for (let i = 0; aus && i < 24; i += 3) aus = v.x * L[i] + v.y * L[i + 1] + v.z * L[i + 2] + c < 0;
        if (aus) drin = 0;
      }
      da[s] = drin;
      zahl += drin;
    }
    if (!zahl) return [0, 0];
    if (zahl === N) return [0, Q.n];
    // round the circle without the longest gap
    let best = 0,
      nach = 0;
    for (let s = 0; s < N; s++) {
      if (da[s]) continue;
      let l = 0;
      while (l < N && !da[(s + l) % N]) l++;
      if (l > best) {
        best = l;
        nach = (s + l) % N; // the first sector after it
      }
      s += l - 1;
    }
    // (a gap over the seam is found in two parts, the second at the beginning: the first part, near the end, is counted round)
    return [Q.von[nach], Q.von[nach + N - best] - Q.von[nach]];
  }
  return { S, ordne, wahl };
})();
window.GELSICHT = GELSICHT;
