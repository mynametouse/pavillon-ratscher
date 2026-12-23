// ===================== natur-bach: candles and lanterns at the brook by night – halo, pool of light, their trail on the water (GGBACHLICHT) =====================
// What stands at the bank says where its flames are (B.info.ufer.lampen, gbau/gb_bachdinge.js). From dusk on every flame gets a small bright core and
// a soft halo turned to the eye, a pool of light lying on the ground round it – and its trail on the water: glints where a rippled surface
// would throw the flame to the eye, between flame and viewer, each trembling by itself. Everything is one mesh with one round picture, added to what
// is behind it: one call for all the lights of the brook, nothing by day, no light source of its own. The one lamp the garden has for such things
// (garden/garten_in.js) goes to the nearest group, so that stones and leaves round it are really lit.
// On warm nights from mid-June to the end of July the glow-worms are there too: some sit in the grass and glow steadily, some drift low over the
// bank, on for a few breaths, off again – two of the same round pictures each, in the same mesh.
//   GGBACHLICHT.S         { lampen, an (0 … 1), quads, kaefer }
//   GGBACHLICHT.neu()     after the things at the brook have changed (gg/gg_bachleben.js)
import * as THREE from 'three';
import { cam, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { warmUp } from '../render/render.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKARTEN } from '../gbau/gb_karten.js';
import { GBUFER } from '../gbau/gb_bachufer.js';
export const GGBACHLICHT = (() => {
  const S = { lampen: 0, an: 0, quads: 0, kaefer: 0 };
  const GLANZ = 13, // of the trail on the water: five long soft pieces, eight glints on them
    ZELLEN = 8, // the pool's cells across: fine enough to follow the bank (with four the bank stood through it in green almonds)
    WEIT = 60; // m: farther away nothing trembles
  let LAMPEN = [], // { x, y, z, k, s: its seed, laterne, boden, wz }
    KAEFER = [], // the glow-worms: { x, y, z, r: how far it drifts, s: its seed, sitzt }
    GRUPPEN = [], // the shared lamp's records
    mesh = null,
    POS = null,
    COL = null,
    letzte = -1,
    uhr = 0,
    acc = 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // how dark it is: 0 by day … 1 when the sun is four degrees below the horizon
  function dunkel() {
    try {
      if (DN.mode === 'night') return 1;
      if (DN.active) return clamp((1.5 - DN.sky(DN.jdOf(CLOCK.t)).sunEl) / 5.5, 0, 1);
    } catch (e) {}
    return sun.visible ? clamp(1 - Math.max(0, sun.intensity) / 1.2, 0, 1) : 1;
  }
  let MATERIAL = null;
  function material() {
    if (MATERIAL) return MATERIAL;
    // one round shine: a bright middle, running out softly
    const n = 64,
      D = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const r = Math.min(1, Math.hypot(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1)),
          v = Math.round(255 * (0.55 * Math.pow(1 - r, 3.4) + 0.45 * Math.pow(1 - r, 1.5) * (1 - r))),
          i = (y * n + x) * 4;
        D[i] = D[i + 1] = D[i + 2] = v;
        D[i + 3] = 255;
      }
    const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true;
    t.needsUpdate = true;
    MATERIAL = new THREE.MeshBasicMaterial({
      name: 'ufer:schein',
      map: t,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -8,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    return MATERIAL;
  }
  const JE = 2 + GLANZ, // quads of a flame that follow the eye
    QUADS = JE + ZELLEN * ZELLEN;
  function baue() {
    if (mesh) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh = null;
    }
    const nl = LAMPEN.length * QUADS,
      n = (S.quads = nl + KAEFER.length * 2);
    if (!n) return;
    const g = new THREE.BufferGeometry(),
      uv = new Float32Array(n * 8),
      idx = new Uint32Array(n * 6);
    POS = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage);
    COL = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < n; i++) {
      const im = i % QUADS,
        z = i < nl ? im - JE : -1,
        cx = z >= 0 ? z % ZELLEN : 0,
        cy = z >= 0 ? Math.floor(z / ZELLEN) : 0,
        e = z >= 0 ? 1 / ZELLEN : 1;
      uv.set([cx * e, cy * e, (cx + 1) * e, cy * e, (cx + 1) * e, (cy + 1) * e, cx * e, (cy + 1) * e], i * 8);
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    }
    g.setAttribute('position', POS);
    g.setAttribute('color', COL);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    mesh = new THREE.Mesh(g, material());
    mesh.name = 'ufer:schein';
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = false;
    mesh.renderOrder = 5; // after the water
    mesh.raycast = () => {};
    mesh.userData.noMerge = true;
    mesh.visible = false;
    scene.add(mesh);
    // the pools lie still: laid on the ground once
    LAMPEN.forEach((l, j) => {
      const R = (l.laterne ? 1.0 : 0.62) * (l.z - l.boden > 0.7 ? 1.25 : 1),
        h = (i, k) => {
          const x = l.x + ((i / ZELLEN) * 2 - 1) * R,
            y = l.y + ((k / ZELLEN) * 2 - 1) * R,
            b = KERN.ground(x, y),
            S0 = window.STREAM,
            nass = S0 && S0.inWater && S0.inWater(x, y);
          return [x, (nass ? Math.max(b, GBUFER.wasser(x, y)) : b) + 0.028, -y];
        };
      for (let z = 0; z < ZELLEN * ZELLEN; z++) {
        const cx = z % ZELLEN,
          cy = Math.floor(z / ZELLEN),
          o = (j * QUADS + JE + z) * 12;
        POS.array.set([...h(cx, cy), ...h(cx + 1, cy), ...h(cx + 1, cy + 1), ...h(cx, cy + 1)], o);
      }
    });
    POS.needsUpdate = true;
  }
  const RE = new THREE.Vector3(),
    AUF = new THREE.Vector3(),
    AUGE = new THREE.Vector3();
  function quad(i, c, a, b, r, g, bl) {
    const o = i * 12,
      p = POS.array,
      f = COL.array;
    for (let e = 0; e < 4; e++) {
      const sa = e === 0 || e === 3 ? -1 : 1,
        sb = e < 2 ? -1 : 1;
      p[o + e * 3] = c[0] + a[0] * sa + b[0] * sb;
      p[o + e * 3 + 1] = c[1] + a[1] * sa + b[1] * sb;
      p[o + e * 3 + 2] = c[2] + a[2] * sa + b[2] * sb;
      f[o + e * 3] = r;
      f[o + e * 3 + 1] = g;
      f[o + e * 3 + 2] = bl;
    }
  }
  const NULL = [0, 0, 0];
  function zeichne() {
    if (!mesh) return;
    const N = S.an,
      S0 = window.STREAM;
    RE.setFromMatrixColumn(cam.matrixWorld, 0);
    AUF.setFromMatrixColumn(cam.matrixWorld, 1);
    AUGE.setFromMatrixPosition(cam.matrixWorld);
    const ex = AUGE.x,
      ez = AUGE.z,
      eh = AUGE.y;
    LAMPEN.forEach((l, j) => {
      const o = j * QUADS,
        t = uhr,
        // a candle's unrest: slow breathing, now and then a flutter
        fl =
          0.9 +
          0.07 * Math.sin(t * 2.3 + l.s * 9) * Math.sin(t * 5.1 + l.s * 4) +
          0.07 * Math.max(0, Math.sin(t * 0.7 + l.s * 21)) * Math.sin(t * 17 + l.s * 5),
        hell = N * fl * l.k,
        c = [l.x, l.z, -l.y],
        d = [ex - c[0], eh - c[1], ez - c[2]],
        dl = Math.hypot(...d) || 1,
        v = Math.min(0.14, dl * 0.2) / dl,
        q = [c[0] + d[0] * v, c[1] + d[1] * v, c[2] + d[2] * v],
        gr = l.laterne ? 0.42 : 0.25,
        r = s => [RE.x * s, RE.y * s, RE.z * s],
        u = s => [AUF.x * s, AUF.y * s, AUF.z * s];
      quad(o, q, r(gr), u(gr), 0.62 * hell, 0.3 * hell, 0.095 * hell);
      quad(o + 1, q, r(0.021), u(0.045), 3.2 * hell, 1.9 * hell, 0.75 * hell);
      // the trail on the water: where between flame and eye a slope of the ripples would mirror it
      const h = Math.max(0.03, l.z - l.wz),
        H = Math.max(0.2, eh - l.wz),
        dx = ex - l.x,
        dz = ez + l.y,
        D = Math.hypot(dx, dz) || 1,
        ux = dx / D,
        uz = dz / D,
        SIG = 0.1,
        // the ends of the trail: as far as a slope of ±2.2 SIG carries
        weg = th => {
          let a = 0.005,
            b = D * 0.98;
          for (let i = 0; i < 12; i++) {
            const m = (a + b) / 2;
            if ((Math.atan2(H, D - m) - Math.atan2(h, m)) / 2 < th) a = m;
            else b = m;
          }
          return a;
        },
        x0 = weg(-2.2 * SIG),
        x1 = weg(2.2 * SIG);
      for (let i = 0; i < GLANZ; i++) {
        const weich = i < 5,
          e = weich ? (i + 0.5) / 5 : (i - 4.5) / 8,
          x = x0 + (x1 - x0) * (e + (weich ? 0 : 0.035 * Math.sin(t * 1.9 + i * 2.4 + l.s * 13))),
          th = (Math.atan2(H, D - x) - Math.atan2(h, x)) / 2,
          w = Math.exp((-th * th) / (2 * SIG * SIG)),
          zit = weich ? 0.62 : Math.max(0, 0.5 + 0.65 * Math.sin(t * (2.1 + (i % 3) * 0.7) + i * 2.7 + l.s * 17)),
          seit = (weich ? 0.012 : 0.045) * Math.sin(t * 1.3 + i * 4.1 + l.s * 7) * (0.4 + e),
          px = l.x + ux * x - uz * seit,
          pz = -l.y + uz * x + ux * seit,
          nass = l.offen && S0 && Math.abs(S0.across(px, -pz)) < S0.WW - 0.02,
          b = weich ? 0.05 + 0.03 * e : 0.028 + 0.05 * e + 0.02 * Math.sin(i * 5.3 + l.s * 3),
          tief = weich ? (x1 - x0) * 0.17 + 0.03 : 0.012 + 0.02 * e,
          // steeper views see less of it
          f = nass ? hell * w * zit * (0.45 + 0.9 * Math.pow(1 - H / Math.hypot(H, D - x), 1.3)) : 0;
        if (f < 0.004) quad(o + 2 + i, NULL, NULL, NULL, 0, 0, 0);
        else {
          const g = weich ? 0.95 : 2.6;
          quad(
            o + 2 + i,
            [px, l.wz + (weich ? 0.011 : 0.015), pz],
            [-uz * b, 0, ux * b],
            [ux * tief, 0, uz * tief],
            g * f,
            g * 0.54 * f,
            g * 0.18 * f
          );
        }
      }
      const p = 0.34 * hell * (l.laterne ? 1 : 0.8);
      for (let z = 0; z < ZELLEN * ZELLEN; z++) {
        const f = COL.array,
          k = (o + JE + z) * 12;
        for (let e = 0; e < 4; e++) {
          f[k + e * 3] = p;
          f[k + e * 3 + 1] = p * 0.5;
          f[k + e * 3 + 2] = p * 0.17;
        }
      }
    });
    KAEFER.forEach((k, j) => {
      const o = LAMPEN.length * QUADS + j * 2,
        t = uhr * (0.16 + 0.05 * Math.sin(k.s)) + k.s * 6,
        ph = (uhr / (5 + 2.5 * Math.sin(k.s * 3) + 2.5) + k.s) % 1,
        an = k.sitzt ? 0.75 + 0.25 * Math.sin(uhr * 0.6 + k.s * 5) : ss(0, 0.13, ph) * (1 - ss(0.42, 0.6, ph)),
        f = clamp((N - 0.55) / 0.35, 0, 1) * an,
        x = k.x + k.r * (Math.sin(t) + 0.4 * Math.sin(2.3 * t + k.s)),
        y = k.y + k.r * (Math.cos(0.8 * t + k.s) + 0.4 * Math.cos(1.9 * t)),
        z = k.z + (k.sitzt ? 0 : 0.16 * Math.sin(1.7 * t + k.s * 4)),
        c = [x, z, -y],
        R = q => [RE.x * q, RE.y * q, RE.z * q],
        A = q => [AUF.x * q, AUF.y * q, AUF.z * q];
      quad(o, c, R(0.1), A(0.1), 0.1 * f, 0.24 * f, 0.035 * f);
      quad(o + 1, c, R(0.017), A(0.017), 1.5 * f, 3.2 * f, 0.5 * f);
    });
    POS.needsUpdate = COL.needsUpdate = true;
  }
  const ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  // is it their season, and is the garden being planned? Then sixteen of them along the brook, always at the same places
  function kaeferzeit() {
    const d = GBKARTEN.doy ? GBKARTEN.doy() : 0;
    return !!(window.GG && window.GG.on && window.STREAM && window.STREAM.cOff && d > 160 && d < 214);
  }
  let saison = false;
  function kaefer() {
    KAEFER = [];
    saison = kaeferzeit();
    if (!saison) return;
    const B = window.STREAM,
      A = GBUFER.abschnitt(),
      n = 16;
    for (let i = 0; i < n; i++) {
      const rnd = GBFORM.rnd,
        t = A.von + ((A.bis - A.von) * (i + rnd(i, 61))) / n,
        a = (rnd(i, 62) < 0.55 ? 1 : -1) * (0.85 + 1.7 * rnd(i, 63)),
        [x, y] = B.wpt(t, B.cOff(t) + a),
        sitzt = rnd(i, 64) < 0.4;
      KAEFER.push({
        x,
        y,
        z: KERN.ground(x, y) + (sitzt ? 0.12 + 0.16 * rnd(i, 65) : 0.5 + 0.7 * rnd(i, 66)),
        r: sitzt ? 0 : 0.35 + 0.6 * rnd(i, 67),
        s: 1 + rnd(i, 68) * 5,
        sitzt,
      });
    }
  }
  // the flames of everything that stands at the brook now
  function neu() {
    LAMPEN = [];
    const G = [];
    for (const L of GB3D.LIVE.values()) {
      const U = L.B.extra && L.B.extra.ufer;
      if (!U || !U.lampen || !U.lampen.length || !L.group.visible) continue;
      let sx = 0,
        sy = 0,
        sz = 0;
      for (const q of U.lampen) {
        const [x, y] = GB3D.toSite(L.r, q.x, q.y),
          [fx, fy] = GB3D.toSite(L.r, q.fuss[0], q.fuss[1]),
          wz = GBUFER.wasser(x, y),
          z = (q.wasser ? wz : KERN.ground(fx, fy)) + q.z,
          S0 = window.STREAM;
        LAMPEN.push({
          x,
          y,
          z,
          k: Math.min(1.25, q.k || 1),
          s: ((x * 7.13 + y * 3.7) % 1) + 1,
          laterne: q.art === 'laterne',
          boden: KERN.ground(x, y),
          wz,
          offen: !!S0 && (!S0.open || S0.open(x, y)),
        });
        sx += x;
        sy += y;
        sz += z;
      }
      const n = U.lampen.length;
      G.push({ id: L.it.id, x: sx / n, y: sy / n, z: sz / n + 0.42, n });
    }
    S.lampen = LAMPEN.length;
    // the shared lamp: one place for every group
    for (const r of GRUPPEN) {
      try {
        GARTEN.set(r.key, false, true);
      } catch (e) {}
      const i = GLAMPS.indexOf(r);
      if (i >= 0) GLAMPS.splice(i, 1);
    }
    GRUPPEN = G.map(q => ({
      key: 'ufer:' + q.id,
      b: { c: [q.x, q.y], az: 0 },
      lx: 0,
      ly: 0,
      z: q.z,
      mat: null,
      glow: 0,
      dist: 7.5,
      inten: 1.5 + Math.min(1.6, q.n * 0.22),
      color: 0xffa858,
      sw: null,
      label: 'Laternen am Bach',
      room: () => false,
      r: 1,
    }));
    GLAMPS.push(...GRUPPEN);
    kaefer();
    S.kaefer = KAEFER.length;
    baue();
    letzte = -1;
    if (mesh) setTimeout(() => mesh && warmUp(mesh), 40);
    schalte(true);
  }
  function schalte(zwang) {
    const d = LAMPEN.length || KAEFER.length ? dunkel() : 0;
    if (!zwang && Math.abs(d - letzte) < 0.015) return;
    const an = d > 0.02,
      war = letzte > 0.02;
    letzte = S.an = d;
    const m = LAMPEN.length ? GB3D.mat('u_licht', {}) : null;
    if (m) m.emissiveIntensity = 0.12 + 1.35 * d;
    if (mesh) mesh.visible = an;
    if (an !== war || zwang)
      for (const r of GRUPPEN)
        try {
          GARTEN.set(r.key, an, true);
        } catch (e) {}
    zeichne();
    markDirty();
  }
  const VOR = new THREE.Matrix4();
  let schau = 0;
  KERN.tick(dt => {
    schau += dt;
    if (schau > 0.5) {
      schau = 0;
      if (kaeferzeit() !== saison) neu();
      schalte(false);
    }
    if (!mesh || !mesh.visible) return;
    const l = LAMPEN[0] || KAEFER[8],
      nah = Math.hypot(cam.position.x - l.x, cam.position.z + l.y) < WEIT;
    if (!nah) return;
    uhr = (uhr + Math.min(dt, 0.1)) % 10000;
    acc += dt;
    const bewegt = !VOR.equals(cam.matrixWorld);
    if (!bewegt && acc < 0.05) return;
    acc = 0;
    cam.updateMatrixWorld();
    VOR.copy(cam.matrixWorld);
    zeichne();
    markDirty(false, true);
  }, 'gg/gg_bachlicht');
  return { S, neu, dunkel, schalte, lampen: () => LAMPEN };
})();
window.GGBACHLICHT = GGBACHLICHT;
