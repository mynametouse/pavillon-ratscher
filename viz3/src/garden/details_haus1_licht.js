// ===================== natur-haus1: warm light that falls out of the windows in the evening (FENSTERLICHT) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, in dem auf den Wiesen … alles was sozusagen
// gemütlich macht“. The garden's lamps share one real light (garden/garten_in.js), and that stays in the room somebody is in. What one sees
// from the lawn is made here without any light: for each window of a room with a burning lamp a soft patch of light on the ground before it and a
// glow in its panes, for each lantern outside a pool of light under it – additive pictures over what is there, one little texture (three
// fields), one mesh a window, all of them out of the scene by day and while the lamps are off. Drawn curtains keep the light in; a window
// closed in a draft (garden/huelle.js) takes its light along.
import * as THREE from 'three';
import { LATE } from '../core/late.js';
import { V } from '../core/head.js';
import { GACTS } from './garten_kit.js';
export const FENSTERLICHT = (() => {
  const L = []; // { me, lampen: [[key, how strong]], vorhang: key of the curtain's job, k }
  const W = 192,
    H = 64;
  let T = null;
  const glatt = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  // pure: the picture – how bright the light lies, 0 … 1: [0] the patch before a window (v: away from the wall), [1] a pane from outside,
  // [2] a pool under a lantern
  function hell(feld, u, v) {
    const x = u * 2 - 1;
    if (feld === 1) return (0.55 + 0.45 * v) * (1 - 0.3 * x * x);
    if (feld === 2) {
      const r = Math.hypot(x, v * 2 - 1);
      return r >= 1 ? 0 : Math.pow(1 - r, 1.9) * 0.9 + 0.1 * Math.pow(1 - r, 0.8);
    }
    const breit = 0.36 + 0.34 * v,
      weich = 0.1 + 0.34 * v,
      sprosse = 1 - 0.42 * Math.exp(-Math.pow(x / (0.05 + 0.16 * v), 2)) * (1 - v);
    return (
      glatt(0.02, 0.2, v) *
      Math.pow(1 - v, 1.55) *
      (1 - glatt(breit, breit + weich, Math.abs(x))) *
      sprosse *
      glatt(1, 0.86, Math.abs(x))
    );
  }
  function bild() {
    if (T) return T;
    const d = new Uint8Array(W * H * 4);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const f = Math.floor(x / 64),
          k = Math.max(0, Math.min(1, hell(f, ((x % 64) + 0.5) / 64, (y + 0.5) / H))),
          i = (y * W + x) * 4;
        d[i] = d[i + 1] = d[i + 2] = Math.round(255 * k);
        d[i + 3] = 255;
      }
    T = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
    T.magFilter = T.minFilter = THREE.LinearFilter;
    T.needsUpdate = true;
    return T;
  }
  const stoff = () =>
    new THREE.MeshBasicMaterial({
      map: bild(),
      color: 0x000000,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
  // quads [[x, y, z] × 4 (u0 v0, u1 v0, u1 v1, u0 v1), field] as one geometry
  function netz(Q) {
    const p = [],
      uv = [],
      ix = [];
    for (const [E, f] of Q) {
      const i = p.length / 3,
        a = V(...E[0]),
        n = V(...E[1])
          .sub(a)
          .cross(V(...E[2]).sub(a));
      E.forEach((e, j) => {
        const q = V(...e);
        p.push(q.x, q.y, q.z);
        uv.push((f * 64 + (j === 1 || j === 2 ? 63.2 : 0.8)) / W, (j > 1 ? H - 0.8 : 0.8) / H);
      });
      // (its front: up, or away from the wall – given by the order of the corners; flipped where it looks down)
      if (f !== 1 && n.y < -1e-6) ix.push(i, i + 2, i + 1, i, i + 3, i + 2);
      else ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    return g;
  }
  function neu(g, geo, lampen, vorhang, k) {
    const me = new THREE.Mesh(geo, stoff());
    me.visible = me.castShadow = me.receiveShadow = false;
    me.renderOrder = 3;
    me.userData.noMerge = true;
    me.name = 'fensterlicht';
    g.add(me);
    L.push({ me, lampen, vorhang, k, an: -1 });
    return me;
  }
  // a window of the wall W (garden/huelle.js) with the opening o: light on the ground out to `weit` metres, a glow in the panes
  function fenster(g, Wd, o, lampen, vorhang = null, weit = 3.4, z = 0.1) {
    const m = (o.a0 + o.a1) / 2,
      b = (o.a1 - o.a0) / 2,
      P = (a, t, h) => (Wd.run === 'x' ? [a, Wd.aus + Wd.k * t, h] : [Wd.aus + Wd.k * t, a, h]),
      s = (Wd.run === 'x') === Wd.k > 0 ? -1 : 1, // (u from left to right as seen from outside)
      t0 = 0.12,
      e = b * 1.9,
      f = b * 1.9 + weit * 0.42;
    return neu(
      g,
      netz([
        [[P(m - s * e, t0, z), P(m + s * e, t0, z), P(m + s * f, weit, z), P(m - s * f, weit, z)], 0],
        [
          [
            P(m - s * (b - 0.05), -0.02, o.s + 0.05),
            P(m + s * (b - 0.05), -0.02, o.s + 0.05),
            P(m + s * (b - 0.05), -0.02, o.h - 0.05),
            P(m - s * (b - 0.05), -0.02, o.h - 0.05),
          ],
          1,
        ],
      ]),
      lampen,
      vorhang,
      1
    );
  }
  // a pool of light under a lantern at x, y on the ground at z
  const lache = (g, x, y, z, r, lampen, k = 1) =>
    neu(
      g,
      netz([
        [
          [
            [x - r, y - r, z],
            [x + r, y - r, z],
            [x + r, y + r, z],
            [x - r, y + r, z],
          ],
          2,
        ],
      ]),
      lampen,
      null,
      k
    );
  // panes that glow as a whole (a glass house with a lamp in it): F = [[corner × 4 (low left, low right, high right, high left)] …]
  const scheiben = (g, F, lampen, k = 1) => neu(g, netz(F.map(E => [E, 1])), lampen, null, k);
  // how dark it is outside, 0 … 1
  const dunkel = () => {
    const D = LATE.DN || window.DN;
    if (!D || !D.active || !D.state) return 0;
    return glatt(1.5, -5, D.state.sunEl);
  };
  // looked at three times a second: which lamps burn, which curtains are drawn, how dark it is → true when something changed
  function stelle() {
    const G = window.GARTEN,
      n = G ? dunkel() : 0;
    let neuN = false;
    for (const e of L) {
      let k = 0;
      if (n > 0.02) for (const [l, s] of e.lampen) if (G.isOn(l)) k = Math.max(k, s);
      if (k && e.vorhang) {
        const a = GACTS.find(q => q.key === 'vorhang:' + e.vorhang);
        if (a && a.st) k *= 1 - 0.9 * (a.st.f || 0);
      }
      k = Math.round(k * n * e.k * 100) / 100;
      if (k === e.an) continue;
      e.an = k;
      e.me.visible = k > 0.01;
      e.me.material.color.setRGB(0.42 * k, 0.27 * k, 0.115 * k);
      neuN = true;
    }
    return neuN;
  }
  // the job that keeps it up to date (b: a building it belongs to, for the near test nobody needs here)
  const wache = b =>
    GACTS.push({
      key: 'fensterlicht',
      b,
      lx: 0,
      ly: 0,
      z: 0,
      r: 0.1,
      label: () => null,
      run: () => {},
      tick: (dt, st) => {
        st.t = (st.t || 0) + dt;
        if (st.t < 0.33) return false;
        st.t = 0;
        return stelle();
      },
    });
  return { L, hell, fenster, lache, scheiben, stelle, wache, dunkel };
})();
window.FENSTERLICHT = FENSTERLICHT;
