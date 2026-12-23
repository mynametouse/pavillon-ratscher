// ===================== v25-drinnen: the sun in a room – a beam one can see and the dust that dances in it (RAUMSTRAHL) =====================
// Falko, 23.12.2026: „ein Gefühl dafür zu bekommen, wie es ist, Zeit in dem Garten zu verbringen und die Seele baumeln zu lassen“. When the sun stands before a
// window its light hangs in the air of the room: a pale slant from the pane to the floor, and in it specks of dust that rise, sink and flash up. Nothing
// is painted here that would have to guess where the light is: beam and dust are thin faces that take the sun's own light with its own shadow – the
// window's cross, a branch before it, a drawn curtain cut them as they cut the patch on the floor. One kind of material the garden has already (a
// picture with see-through edges, garden/details_haus1.js), no lamp, no program; two draw calls while somebody is in the room and the sun shines in,
// nothing otherwise.
//   RAUMSTRAHL.S { an: how many beams, ms }          ?nostrahl   without
import * as THREE from 'three';
import { cam, QS, scene } from '../core/head.js';
import { markDirty, plain } from '../core/assets.js';
import { KERN } from '../core/kern.js';
import { RAUMREIN as RR } from './raum_rein.js';
import { RAUMLICHT } from './raumlicht.js';
export const RAUMSTRAHL = (() => {
  const S = { an: 0, ms: 0, weg: QS.has('nostrahl') };
  const NS = 84, // specks
    NB = 3; // beams at once
  let M = null;
  const zufall = (
    s => () =>
      ((s = (s * 16807) % 2147483647) - 1) / 2147483646
  )(90210);
  const T = Array.from({ length: NS }, () => Array.from({ length: 9 }, zufall));
  // the picture: left a soft speck, right the beam – soft along its sides, strongest behind the pane, gone before its end
  function bild() {
    const n = 64,
      d = new Uint8Array(2 * n * n * 4).fill(255);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < 2 * n; x++) {
        const u = (((x % n) + 0.5) / n) * 2 - 1,
          v = (y + 0.5) / n;
        let a;
        if (x < n) a = Math.pow(Math.max(0, 1 - Math.hypot(u, v * 2 - 1)), 1.5) * 1.3;
        else a = Math.pow(1 - Math.pow(Math.abs(u), 3), 1.5) * Math.min(1, v / 0.04) * Math.pow(1 - v, 1.7); // (gone well before the floor: there its cut edges would show)
        d[(y * 2 * n + x) * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
      }
    const t = new THREE.DataTexture(d, 2 * n, n, THREE.RGBAFormat);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = t.minFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  }
  function netz(nr, map, opacity, name) {
    const g = new THREE.BufferGeometry(),
      I = new Uint16Array(nr * 6);
    for (let i = 0; i < nr; i++)
      I.set(
        [0, 1, 2, 0, 2, 3].map(k => i * 4 + k),
        i * 6
      );
    g.setIndex(new THREE.BufferAttribute(I, 1));
    for (const [k, w] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
    ])
      g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(nr * 4 * w), w));
    const m = plain({ map, transparent: true, depthWrite: false, roughness: 1, opacity });
    m.blending = THREE.AdditiveBlending;
    m.name = name;
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.frustumCulled = false;
    me.castShadow = false;
    me.receiveShadow = true;
    me.renderOrder = 6;
    me.visible = false;
    me.userData.noMerge = true;
    scene.add(me);
    return me;
  }
  function baue() {
    const map = bild();
    M = { staub: netz(NS, map, 0.85, 'raum-staub'), strahl: netz(NB, map, 0.06, 'raum-strahl') };
    const uv = M.staub.geometry.attributes.uv,
      vv = M.strahl.geometry.attributes.uv;
    for (let i = 0; i < NS; i++)
      for (const [k, u, v] of [
        [0, 0.008, 0.016],
        [1, 0.492, 0.016],
        [2, 0.492, 0.984],
        [3, 0.008, 0.984],
      ])
        uv.setXY(i * 4 + k, u, v);
    for (let i = 0; i < NB; i++)
      for (const [k, u, v] of [
        [0, 0.508, 0.008],
        [1, 0.992, 0.008],
        [2, 0.992, 0.992],
        [3, 0.508, 0.992],
      ])
        vv.setXY(i * 4 + k, u, v);
  }
  function aus() {
    if (!S.an) return;
    S.an = 0;
    M.staub.visible = M.strahl.visible = false;
    markDirty();
  }
  const X = new THREE.Vector3(),
    U = new THREE.Vector3(),
    A = new THREE.Vector3(),
    N = new THREE.Vector3(),
    Q = new THREE.Vector3(),
    C = new THREE.Vector3();
  let acc = 1,
    zeit = 0,
    J = null; // { L: the beams, F, w }
  // looked up a few times a second: where the sun shines in
  function schau() {
    const r = RAUMLICHT.auge();
    J = null;
    if (!r || r.hell < 0.35) return aus();
    const L = RR.strahlen(r.R, r.w, r.an).slice(0, NB);
    if (!L.length) return aus();
    J = { L, F: r.F, w: r.w, k: Math.min(1, r.hell / 2.2) };
    if (!M) baue();
    if (!S.an) M.staub.visible = M.strahl.visible = true;
    S.an = L.length;
  }
  const welt = (v, x, y, z, F) => v.set(F.cx + x * F.c - y * F.s, z + (F.z || 0), -(F.cy + x * F.s + y * F.c));
  const richtung = (v, d, F) => v.set(d[0] * F.c - d[1] * F.s, d[2], -(d[0] * F.s + d[1] * F.c));
  function stelle() {
    const { L, F, w } = J,
      sp = M.staub.geometry.attributes,
      bp = M.strahl.geometry.attributes,
      sum = L.reduce((s, b) => s + b.k * b.l, 0);
    richtung(N, w, F);
    X.setFromMatrixColumn(cam.matrixWorld, 0);
    U.setFromMatrixColumn(cam.matrixWorld, 1);
    // ---- the specks: each has its place in one of the beams, drifts, turns over (it flashes), and comes in again at the pane when it is through ----
    for (let i = 0; i < NS; i++) {
      const t = T[i];
      let q = t[0] * sum,
        b = L[0];
      for (const e of L) {
        b = e;
        if ((q -= e.k * e.l) < 0) break;
      }
      const s = (t[1] + (zeit * (0.004 + 0.008 * t[2])) / b.l) % 1,
        a = (t[3] * 2 - 1) * b.hu * 1.02,
        h = (t[4] * 2 - 1) * b.hv * 1.02,
        l = 0.08 + s * (b.l - 0.1),
        d = 0.055,
        dx = d * Math.sin(zeit * (0.11 + 0.13 * t[5]) + t[6] * 40),
        dy = d * Math.sin(zeit * (0.09 + 0.12 * t[7]) + t[8] * 40),
        dz = 0.07 * Math.sin(zeit * (0.07 + 0.1 * t[2]) + t[3] * 40),
        p = [0, 1, 2].map(k => b.c[k] + b.u[k] * a + b.v[k] * h - w[k] * l);
      welt(C, p[0] + dx, p[1] + dy, p[2] + dz, F);
      const e = C.distanceTo(cam.position),
        blitz = 0.55 + 0.45 * Math.sin(zeit * (0.7 + 1.6 * t[5]) + t[0] * 60),
        r =
          Math.max(0.0016 + 0.0016 * t[7], 0.00125 * e) *
          blitz *
          Math.min(1, s * 12, (1 - s) * 8) *
          (e < 0.25 ? e * 4 : 1);
      for (let k = 0; k < 4; k++) {
        const sx = k === 1 || k === 2 ? r : -r,
          sy = k > 1 ? r : -r;
        sp.position.setXYZ(i * 4 + k, C.x + X.x * sx + U.x * sy, C.y + X.y * sx + U.y * sy, C.z + X.z * sx + U.z * sy);
        sp.normal.setXYZ(i * 4 + k, N.x, N.y, N.z);
      }
    }
    sp.position.needsUpdate = sp.normal.needsUpdate = true;
    // ---- the beams: a face along each of them, turned about its way until it looks at the eye ----
    let k0 = 0,
      weit = 0;
    for (let i = 0; i < NB; i++) {
      const b = L[i];
      if (!b) {
        for (let k = 0; k < 4; k++) bp.position.setXYZ(i * 4 + k, 0, -50, 0);
        continue;
      }
      welt(C, b.c[0] - (w[0] * b.l) / 2, b.c[1] - (w[1] * b.l) / 2, b.c[2] - (w[2] * b.l) / 2, F);
      A.copy(C).sub(cam.position);
      // towards the sun dust shines most, away from it hardly
      k0 = Math.max(k0, 0.35 + 1.25 * Math.pow(Math.max(0, A.clone().normalize().dot(N)), 2));
      Q.crossVectors(N, A); // (so that its front looks at the eye)
      if (Q.lengthSq() < 1e-6) Q.copy(X);
      Q.normalize();
      const breit = Math.abs(richtung(U, b.u, F).dot(Q)) * b.hu + Math.abs(richtung(U, b.v, F).dot(Q)) * b.hv + 0.04;
      weit = Math.max(weit, breit);
      welt(C, b.c[0], b.c[1], b.c[2], F);
      for (let k = 0; k < 4; k++) {
        const s = k === 1 || k === 2 ? breit : -breit,
          l = k > 1 ? b.l : 0.03;
        bp.position.setXYZ(i * 4 + k, C.x + Q.x * s - N.x * l, C.y + Q.y * s - N.y * l, C.z + Q.z * s - N.z * l);
        bp.normal.setXYZ(i * 4 + k, N.x, N.y, N.z);
      }
    }
    bp.position.needsUpdate = bp.normal.needsUpdate = true;
    M.strahl.material.opacity = ((0.096 * k0) / (1 + 1.4 * weit)) * J.k; // (a broad band of windows would lay milk over the whole room)
    M.staub.material.opacity = 0.9 * Math.min(1, 0.55 + 0.45 * k0) * J.k;
  }
  function takt(dt) {
    if (S.weg) return;
    acc += dt;
    if (acc > 0.35) {
      acc = 0;
      schau();
    }
    if (!J) return;
    zeit += Math.min(0.1, dt);
    const t0 = performance.now();
    stelle();
    S.ms = +(S.ms * 0.95 + (performance.now() - t0) * 0.05).toFixed(3);
    markDirty();
  }
  KERN.tick(takt, 'drinnen/sonnenstrahl');
  return { S, NS, schau };
})();
window.RAUMSTRAHL = RAUMSTRAHL;
