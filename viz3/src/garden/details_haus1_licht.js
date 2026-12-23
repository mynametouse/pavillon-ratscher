// ===================== natur-haus1: warm light that falls out of the windows in the evening (FENSTERLICHT) =====================
// Falko, 23.12.2026: „schöne Dekorationen in der Nacht, also auch Beleuchtung, ob jetzt an den Gebäuden, in dem auf den Wiesen … alles was sozusagen
// gemütlich macht“. The garden's lamps share one real light (garden/garten_in.js), and that stays in the room somebody is in. What one sees
// from the lawn is made here without any light: for each window of a room with a burning lamp a soft patch of light on the ground before it and a
// glow in its panes, for each lantern outside a pool of light under it. These pictures multiply what is drawn behind them (colour × (1 + light)):
// grass stays grass, only brighter and warmer, and through a pane one sees the room as if lit. The panes: one little texture (three fields), one
// mesh a window. The ground round the bungalow: one square whose picture is the sum of all that lies on it (where two windows' light meets it is
// brighter, never burnt), painted anew only when a lamp or a curtain changes. All of it out of the scene by day and while the lamps are off.
// Drawn curtains keep the light in; a window closed in a draft (garden/huelle.js) takes its light along.
import * as THREE from 'three';
import { LATE } from '../core/late.js';
import { V } from '../core/head.js';
import { BLD, inLocal, INSIDE } from './site_base.js';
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
  const stoff = (map = bild()) =>
    new THREE.MeshBasicMaterial({
      map,
      color: 0x000000,
      transparent: true,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.DstColorFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.ZeroFactor,
      blendDstAlpha: THREE.OneFactor,
      fog: false,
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
  function netzAn(g, geo, m) {
    const me = new THREE.Mesh(geo, m);
    me.visible = me.castShadow = me.receiveShadow = false;
    me.renderOrder = 3;
    me.userData.noMerge = true;
    me.name = 'fensterlicht';
    g.add(me);
    return me;
  }
  function neu(g, geo, lampen, vorhang, k) {
    const me = netzAn(g, geo, stoff());
    L.push({ me, lampen, vorhang, k, an: -1 });
    return me;
  }
  // ---- the ground round a house as one picture ----
  const GRUND = new Map(), // group → { me, E, T, Q: [{ p: (x, y) → 0 … 1, box, lampen, vorhang, k, me }], sig, an }
    KN = 128;
  // before the windows of a house: the ground E = [x0, x1, y0, y1] round it at the height z (over the short grass, which is lit with it); haus:
  // rectangles nothing lies in
  function boden(g, E, z, haus = []) {
    const T2 = new THREE.DataTexture(new Uint8Array(KN * KN * 4), KN, KN, THREE.RGBAFormat),
      geo = new THREE.BufferGeometry(),
      p = [
        [E[0], E[2]],
        [E[1], E[2]],
        [E[1], E[3]],
        [E[0], E[3]],
      ].flatMap(([x, y]) => V(x, y, z).toArray());
    T2.magFilter = T2.minFilter = THREE.LinearFilter;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const me = netzAn(g, geo, stoff(T2));
    me.name = 'fensterlicht-boden';
    GRUND.set(g, { me, E, T: T2, Q: [], haus, sig: '', an: -1 });
    return me;
  }
  // pure: the light before a window as a function of the place (in the house's frame), and the rectangle it lies in
  function vorFenster(Wd, o, weit) {
    const m = (o.a0 + o.a1) / 2,
      b = (o.a1 - o.a0) / 2,
      t0 = 0.12,
      e = b * 1.9,
      f = e + weit * 0.42,
      t1 = Wd.aus + Wd.k * weit,
      p = (x, y) => {
        const t = Wd.k * ((Wd.run === 'x' ? y : x) - Wd.aus),
          v = (t - t0) / (weit - t0);
        if (v <= 0 || v >= 1) return 0;
        const u = 0.5 + ((Wd.run === 'x' ? x : y) - m) / (2 * (e + (f - e) * v));
        return u <= 0 || u >= 1 ? 0 : hell(0, u, v);
      },
      A = [m - f, m + f],
      B = [Math.min(Wd.aus, t1), Math.max(Wd.aus, t1)];
    return { p, box: Wd.run === 'x' ? [...A, ...B] : [...B, ...A] };
  }
  const teich = (cx, cy, r) => ({
    p: (x, y) => (Math.hypot(x - cx, y - cy) >= r ? 0 : hell(2, 0.5 + (x - cx) / (2 * r), 0.5 + (y - cy) / (2 * r))),
    box: [cx - r, cx + r, cy - r, cy + r],
  });
  // pure: the sum of the lights Q with the strengths K on the ground E, n × n → 0 … 1 (bent, so that it never burns out)
  function summe(E, haus, Q, K, n = KN) {
    const S = new Float32Array(n * n),
      dx = (E[1] - E[0]) / n,
      dy = (E[3] - E[2]) / n;
    Q.forEach((q, k) => {
      if (!(K[k] > 0)) return;
      const i0 = Math.max(0, Math.floor((q.box[0] - E[0]) / dx)),
        i1 = Math.min(n - 1, Math.ceil((q.box[1] - E[0]) / dx)),
        j0 = Math.max(0, Math.floor((q.box[2] - E[2]) / dy)),
        j1 = Math.min(n - 1, Math.ceil((q.box[3] - E[2]) / dy));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) S[j * n + i] += K[k] * q.p(E[0] + (i + 0.5) * dx, E[2] + (j + 0.5) * dy);
    });
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = E[0] + (i + 0.5) * dx,
          y = E[2] + (j + 0.5) * dy,
          drin = haus.some(h => x > h[0] && x < h[1] && y > h[2] && y < h[3]);
        S[j * n + i] = drin ? 0 : 1 - Math.exp(-2.2 * S[j * n + i]);
      }
    return S;
  }
  // a window of the wall W (garden/huelle.js) with the opening o: light on the ground out to `weit` metres, a glow in the panes
  // (z: over the ground, so that the short grass is lit with it)
  function fenster(g, Wd, o, lampen, vorhang = null, weit = 3.4, z = 0.14) {
    const m = (o.a0 + o.a1) / 2,
      b = (o.a1 - o.a0) / 2,
      P = (a, t, h) => (Wd.run === 'x' ? [a, Wd.aus + Wd.k * t, h] : [Wd.aus + Wd.k * t, a, h]),
      s = (Wd.run === 'x') === Wd.k > 0 ? -1 : 1, // (u from left to right as seen from outside)
      t0 = 0.12,
      e = b * 1.9,
      f = b * 1.9 + weit * 0.42,
      scheibe = [
        [
          P(m - s * (b - 0.05), -0.02, o.s + 0.05),
          P(m + s * (b - 0.05), -0.02, o.s + 0.05),
          P(m + s * (b - 0.05), -0.02, o.h - 0.05),
          P(m - s * (b - 0.05), -0.02, o.h - 0.05),
        ],
        1,
      ],
      G = GRUND.get(g);
    if (G) {
      // (the lamp itself lights the room behind the pane a little, garden/garten_in.js: the glow only lifts what one sees)
      const me = neu(g, netz([scheibe]), lampen, vorhang, 0.42);
      G.Q.push({ ...vorFenster(Wd, o, weit), lampen, vorhang, k: 1, me });
      return me;
    }
    return neu(
      g,
      netz([[[P(m - s * e, t0, z), P(m + s * e, t0, z), P(m + s * f, weit, z), P(m - s * f, weit, z)], 0], scheibe]),
      lampen,
      vorhang,
      1
    );
  }
  // a pool of light under a lantern at x, y on the ground at z
  const lache = (g, x, y, z, r, lampen, k = 1) => {
    const G = GRUND.get(g);
    if (G) {
      G.Q.push({ ...teich(x, y, r), lampen, vorhang: null, k, me: null });
      return null;
    }
    return neu(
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
  };
  // panes that glow as a whole (a glass house with a lamp in it): F = [[corner × 4 (low left, low right, high right, high left)] …]
  const scheiben = (g, F, lampen, k = 1) => neu(g, netz(F.map(E => [E, 1])), lampen, null, k);
  // how dark it is outside, 0 … 1: after sunset the lamps win only slowly over the light of the sky
  const dunkel = () => {
    const D = LATE.DN || window.DN;
    if (!D || !D.active || !D.state) return 0;
    return glatt(1, -9, D.state.sunEl);
  };
  // the eye in a room (render/modes.js): by day it opens as in the pavilion, at night, by the lamp, it closes a little. e: what the hour gives for the pavilion's rooms → for one who stands at x, y with the feet at z, in the bungalow or the washhouse
  const RAEUME = [BLD.bungalow, BLD.washhouse];
  const auge = (x, y, z, e) =>
    e !== 1 &&
    INSIDE.some(
      i => RAEUME.includes(i.b) && z + 0.9 > i.z0 && z + 0.9 < i.z1 && inLocal(i.b, x, y, i.hx, i.hy, i.ox, i.oy)
    )
      ? e
      : 1;
  // how strongly the lamps of e burn, behind its curtain, 0 … 1
  function staerke(e, G) {
    let k = 0;
    for (const [l, s] of e.lampen) if (G.isOn(l)) k = Math.max(k, s);
    if (k && e.vorhang) {
      const a = GACTS.find(q => q.key === 'vorhang:' + e.vorhang);
      if (a && a.st) k *= 1 - 0.9 * (a.st.f || 0);
    }
    return k * e.k;
  }
  // looked at three times a second: which lamps burn, which curtains are drawn, how dark it is → true when something changed
  const farbe = (m, k) => m.color.setRGB(6.4 * k, 4.3 * k, 2.0 * k);
  function stelle() {
    const G = window.GARTEN,
      n = G ? dunkel() : 0;
    let neuN = false;
    for (const e of L) {
      const k = n > 0.02 ? Math.round(staerke(e, G) * n * 100) / 100 : 0;
      if (k === e.an) continue;
      e.an = k;
      e.me.visible = k > 0.01;
      farbe(e.me.material, k);
      neuN = true;
    }
    for (const B of GRUND.values()) {
      let an = 0;
      if (n > 0.02) {
        // (a window closed in a draft: garden/huelle.js makes its pane as small as nothing)
        const K = B.Q.map(q => (q.me && q.me.scale.x < 0.001 ? 0 : Math.round(staerke(q, G) * 50) / 50)),
          sig = K.join();
        an = K.some(k => k > 0) ? Math.round(n * 100) / 100 : 0;
        if (an && sig !== B.sig) {
          B.sig = sig;
          const S = summe(B.E, B.haus, B.Q, K),
            d = B.T.image.data;
          for (let i = 0; i < S.length; i++) {
            d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = Math.round(255 * S[i]);
            d[i * 4 + 3] = 255;
          }
          B.T.needsUpdate = true;
          neuN = true;
        }
      }
      if (an === B.an) continue;
      B.an = an;
      B.me.visible = an > 0.01;
      farbe(B.me.material, an);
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
  // natur-innen: stoff – the furnished planned houses shine with it too (gg/gg_innen_fenster.js)
  return {
    L,
    GRUND,
    hell,
    vorFenster,
    teich,
    summe,
    boden,
    fenster,
    lache,
    scheiben,
    stelle,
    wache,
    dunkel,
    auge,
    stoff,
  };
})();
window.FENSTERLICHT = FENSTERLICHT;
