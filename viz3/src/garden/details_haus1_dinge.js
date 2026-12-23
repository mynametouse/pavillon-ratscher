// ===================== natur-haus1: the small things themselves (HD) – what stands, lies and hangs at and in the bungalow, the greenhouse and the washhouse =====================
// Each builds itself into the group g at the origin of its own frame, its foot (or its hook) at 0, 0, 0; HAUS1.hier puts it in its place and turns it,
// HAUS1.nah makes one mesh per material of what stands together (garden/details_haus1.js). Sizes are real ones, in metres. Most are plain colours of
// the palette; wood that one comes close to has the photo (MAT.plank, MAT.oak).
import * as THREE from 'three';
import { V } from '../core/head.js';
import { MAT } from '../core/mats.js';
import { gB } from './site_base.js';
import { KM, mug, plant, pot, put, rng, soft } from './garten_kit.js';
import { HAUS1 } from './details_haus1.js';
export const HD = (() => {
  const { F, hier, lathe, draht, zyl, kugel, stab, tafel, spur, aufFeld, bild } = HAUS1,
    N = { cast: false },
    ZINK = F(0x9aa1a4, 0.45, 0.6),
    STAHL = F(0xb4b9bd, 0.35, 0.85),
    EISEN = F(0x3a3430, 0.7, 0.45),
    ROST = F(0x74472c, 0.9, 0.2),
    STIEL = F(0xb08a5a, 0.75),
    ERDE = F(0x4a3a2c, 1);
  // a picture lying flat, bent a little (pages): w along x, h along y
  function flach(g, k, w, h, z, biegung = 0, nx = 1) {
    const geo = aufFeld(new THREE.PlaneGeometry(w, h, nx, 1), k),
      p = geo.attributes.position;
    if (biegung)
      for (let i = 0; i < p.count; i++) {
        const u = Math.abs(p.getX(i)) / (w / 2);
        p.setZ(i, Math.sin(Math.min(1, u * 1.15) * Math.PI) * biegung);
      }
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return put(g, geo, bild(), 0, 0, z, N);
  }
  // ---- by the door ----
  function fussmatte(g, w = 0.74, d = 0.42) {
    put(g, aufFeld(new THREE.BoxGeometry(w, 0.019, d), 'matte'), bild(), 0, 0, 0.0095, N);
  }
  // a block with a square section that widens downwards: a × b at the top, c × d at the bottom
  function stumpf(g, z0, h, a, b, c, d, m, o) {
    const geo = new THREE.BoxGeometry(1, h, 1),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const oben = p.getY(i) > 0;
      p.setX(i, p.getX(i) * (oben ? a : c));
      p.setZ(i, p.getZ(i) * (oben ? b : d));
    }
    geo.computeVertexNormals();
    return put(g, geo, m, 0, 0, z0 + h / 2, o);
  }
  // a broom standing on its bristles, the handle straight up (its owner leans it)
  function besen(g) {
    stumpf(g, 0, 0.028, 0.056, 0.3, 0.07, 0.316, F(0x7c6038, 1));
    stumpf(g, 0.028, 0.07, 0.044, 0.275, 0.056, 0.3, F(0xa9864e, 1));
    gB(g, -0.024, 0.024, -0.145, 0.145, 0.096, 0.13, STIEL, { bevel: 0.008 });
    stab(g, [0, 0, 0.125], [0, 0, 1.38], 0.0125, STIEL, 8, 0.0115);
    stab(g, [0, 0, 1.36], [0, 0, 1.4], 0.0128, F(0x9c3a30, 0.6), 8);
  }
  function stiefelknecht(g) {
    gB(g, -0.055, 0.055, -0.03, 0.17, 0.028, 0.046, MAT.plank, { grain: 'y', cast: false });
    for (const s of [-1, 1]) {
      const m = gB(g, s * 0.034 - 0.02, s * 0.034 + 0.02, 0.16, 0.27, 0.03, 0.048, MAT.plank, {
        grain: 'y',
        cast: false,
      });
      m.rotation.y = s * 0.16;
    }
    gB(g, -0.05, 0.05, 0.12, 0.145, 0, 0.032, MAT.plank, N);
  }
  function napf(g, farbe, art) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.058, 0],
          [0.066, 0.008],
          [0.072, 0.045],
          [0.068, 0.046],
          [0.058, 0.014],
          [0, 0.011],
        ],
        18
      ),
      F(farbe, 0.3, 0.1),
      0,
      0,
      0,
      N
    );
    if (art === 'wasser') zyl(g, 0, 0, 0.03, 0.0315, 0.0635, F(0x9db8c2, 0.05, 0.1), 18);
    else {
      const R = rng(31);
      for (let i = 0; i < 26; i++) {
        const a = R() * 6.28,
          r = Math.sqrt(R()) * 0.05;
        kugel(
          g,
          Math.cos(a) * r,
          Math.sin(a) * r,
          0.018 + R() * 0.012,
          0.006,
          F([0x8a5a34, 0x744626, 0x9c6b3c][i % 3], 0.9),
          [1.2, 0.8, 1],
          5
        );
      }
    }
  }
  // a flat bar between two points of one side plane (y): t thick across, b wide in the plane
  function leiste(g, p, q, y, t, b, m) {
    const dx = q[0] - p[0],
      dz = q[1] - p[1],
      l = Math.hypot(dx, dz),
      geo = new THREE.BoxGeometry(b, l, t),
      uv = geo.attributes.uv,
      po = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) + po.getZ(i) + y, po.getY(i) + p[0]);
    const me = new THREE.Mesh(geo, m);
    me.position.copy(V((p[0] + q[0]) / 2, y, (p[1] + q[1]) / 2));
    me.rotation.z = -Math.atan2(dx, dz);
    me.castShadow = me.receiveShadow = true;
    g.add(me);
    return me;
  }
  // a folding garden chair of slats, its front towards +x, a cushion tied to it
  function stuhl(g, polster = true) {
    const H = MAT.plank;
    for (let i = 0; i < 6; i++) {
      const x = -0.18 + i * 0.072;
      gB(g, x - 0.029, x + 0.029, -0.22, 0.22, 0.428 + i * 0.003, 0.444 + i * 0.003, H, { grain: 'y' });
    }
    for (const y of [-0.21, 0.21]) {
      leiste(g, [0.24, 0], [-0.3, 0.9], y, 0.02, 0.034, H); // from the front foot up to the back
      leiste(g, [-0.24, 0], [0.2, 0.44], y * 0.88, 0.02, 0.034, H);
    }
    for (const [x, z] of [
      [0.2, 0.075],
      [-0.2, 0.05],
    ])
      gB(g, x - 0.012, x + 0.012, -0.2, 0.2, z, z + 0.03, H, { grain: 'y', cast: false });
    for (let i = 0; i < 4; i++) {
      const z = 0.59 + i * 0.08,
        x = 0.24 - ((z + 0.03) / 0.9) * 0.54 + 0.024,
        m = gB(g, x - 0.007, x + 0.007, -0.22, 0.22, z, z + 0.062, H, { grain: 'y' });
      m.rotation.z = 0.54;
    }
    if (polster) {
      soft(g, -0.18, 0.2, -0.2, 0.2, 0.448, 0.496, 0.022, KM.curtainRed, { puff: 0.018 });
      for (const y of [-0.17, 0.17])
        draht(
          g,
          [
            [-0.17, y, 0.47],
            [-0.2, y * 1.12, 0.45],
            [-0.205, y * 1.12, 0.4],
          ],
          0.003,
          F(0xb8352c, 0.9),
          4,
          4
        );
    }
  }
  // a small round table of sheet metal on three bent legs
  function tischchen(g) {
    const m = F(0x6d8f84, 0.5, 0.25);
    zyl(g, 0, 0, 0.583, 0.595, 0.215, m, 28, 0.215, { cast: true });
    put(g, new THREE.TorusGeometry(0.215, 0.007, 5, 32), m, 0, 0, 0.59, { rx: Math.PI / 2, cast: false });
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * 6.283 + 0.5,
        P = [
          [0.17, 0.585],
          [0.125, 0.42],
          [0.1, 0.25],
          [0.15, 0.08],
          [0.19, 0.008],
        ].map(([r, z]) => [Math.cos(a) * r, Math.sin(a) * r, z]);
      draht(g, P, 0.008, m, 12, 6, { cast: true });
    }
    put(g, new THREE.TorusGeometry(0.103, 0.005, 5, 24), m, 0, 0, 0.27, { rx: Math.PI / 2, cast: false });
  }
  function becher(g, m = KM.enamelGreen, kaffee = true) {
    mug(g, 0, 0, 0, m, 30);
    if (kaffee) zyl(g, 0, 0, 0.074, 0.0905, 0.0365, F(0x33211a, 0.2), 12);
  }
  function buch(g) {
    gB(g, -0.113, 0.113, -0.08, 0.08, 0, 0.004, F(0x35506b, 0.7), N);
    gB(g, -0.105, 0.105, -0.074, 0.074, 0.004, 0.011, F(0xe9e0c8, 0.9), N);
    flach(g, 'buch', 0.212, 0.15, 0.0115, 0.009, 16);
    gB(g, 0.012, 0.018, -0.1, 0.06, 0.0215, 0.0222, F(0xa8322a, 0.8), N);
  }
  function brille(g) {
    const m = F(0x2a2320, 0.35, 0.2);
    for (const s of [-1, 1]) {
      put(g, new THREE.TorusGeometry(0.02, 0.0018, 5, 16), m, s * 0.024, 0, 0.02, { rx: 0.32, cast: false });
      draht(
        g,
        [
          [s * 0.044, 0, 0.026],
          [s * 0.046, 0.05, 0.022],
          [s * 0.034, 0.1, 0.004],
        ],
        0.0015,
        m,
        6,
        4
      );
    }
    draht(
      g,
      [
        [-0.005, 0, 0.026],
        [0, -0.002, 0.029],
        [0.005, 0, 0.026],
      ],
      0.0016,
      m,
      4,
      4
    );
  }
  // a storm lantern; m: the flame's material (its emissive is switched by garden/garten_in.js). → the flame, a mesh of its own
  function laterne(g, m) {
    const B = F(0x7b2f27, 0.42, 0.35);
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.06, 0],
          [0.067, 0.01],
          [0.067, 0.036],
          [0.05, 0.052],
          [0.03, 0.058],
          [0, 0.058],
        ],
        18
      ),
      B,
      0,
      0,
      0
    );
    zyl(g, 0.045, 0.02, 0.045, 0.058, 0.011, MAT.brass, 8);
    zyl(g, 0, 0, 0.056, 0.074, 0.022, MAT.brass, 12);
    put(
      g,
      lathe(
        [
          [0.03, 0.072],
          [0.046, 0.092],
          [0.051, 0.12],
          [0.043, 0.155],
          [0.031, 0.172],
        ],
        16
      ),
      KM.glassJar,
      0,
      0,
      0,
      N
    );
    put(
      g,
      lathe(
        [
          [0.034, 0.17],
          [0.039, 0.18],
          [0.03, 0.2],
          [0.046, 0.211],
          [0.046, 0.217],
          [0.021, 0.236],
          [0, 0.238],
        ],
        16
      ),
      B,
      0,
      0,
      0
    );
    for (const s of [-1, 1])
      draht(
        g,
        [
          [s * 0.062, 0, 0.03],
          [s * 0.069, 0, 0.1],
          [s * 0.064, 0, 0.185],
          [s * 0.034, 0, 0.212],
        ],
        0.006,
        B,
        10,
        6
      );
    for (const z of [0.1, 0.135])
      put(g, new THREE.TorusGeometry(0.056, 0.0016, 4, 20), STAHL, 0, 0, z, { rx: Math.PI / 2, cast: false });
    draht(
      g,
      [
        [-0.066, 0, 0.19],
        [-0.058, 0.004, 0.26],
        [0, 0.006, 0.3],
        [0.058, 0.004, 0.26],
        [0.066, 0, 0.19],
      ],
      0.0026,
      STAHL,
      18,
      5
    );
    zyl(g, 0, 0.006, 0.292, 0.306, 0.006, STIEL, 6);
    const fl = kugel(g, 0, 0, 0.098, 0.009, m, [1, 2.1, 1], 8);
    fl.userData.noMerge = fl.userData.keep = true;
    return fl;
  }
  // a wind chime under its hook: { rohre, schwengel } swing about the hook (0, 0, 0), each a group of its own
  function windspiel(g) {
    const rohre = new THREE.Group(),
      schwengel = new THREE.Group(),
      garn = F(0xd8cdb4, 0.9);
    draht(
      rohre,
      [
        [0, 0, 0],
        [0, 0, -0.03],
        [0, 0, -0.06],
      ],
      0.0016,
      garn,
      3,
      4
    );
    zyl(rohre, 0, 0, -0.082, -0.07, 0.058, STIEL, 20, 0.054);
    [0.31, 0.28, 0.252, 0.226, 0.202, 0.18].forEach((l, i) => {
      const a = (i / 6) * 6.283,
        x = Math.cos(a) * 0.043,
        y = Math.sin(a) * 0.043;
      stab(rohre, [x, y, -0.112], [x, y, -0.08], 0.0012, garn, 3, 0.0012, N);
      stab(rohre, [x, y, -0.108 - l], [x, y, -0.108], 0.0072, F(0xc6cbce, 0.28, 0.9), 9, 0.0072, N);
    });
    draht(
      schwengel,
      [
        [0, 0, -0.075],
        [0, 0, -0.3],
        [0, 0, -0.5],
      ],
      0.0012,
      garn,
      4,
      3
    );
    zyl(schwengel, 0, 0, -0.262, -0.25, 0.026, STIEL, 14);
    // the sail that catches the wind: a small wooden leaf
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.quadraticCurveTo(0.034, -0.03, 0, -0.085);
    s.quadraticCurveTo(-0.034, -0.03, 0, 0);
    put(schwengel, new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }), F(0x9c6b3e, 0.8), 0, 0, -0.5, {
      ry: 0.6,
      cast: false,
    });
    g.add(rohre, schwengel);
    return { rohre, schwengel };
  }
  // small warm bulbs on a wire that hangs a little between its clips; m: their material
  function lichterkette(g, P, m, je = 0.21) {
    const K = [];
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        n = Math.max(1, Math.round(l / (je * 2)));
      for (let k = 0; k < n * 4; k++) {
        const t = k / (n * 4),
          h = Math.sin(((k % 4) / 4) * Math.PI) * 0.035;
        K.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - h]);
      }
    }
    K.push(P[P.length - 1]);
    draht(g, K, 0.0026, F(0x2c2a26, 0.7), K.length * 2, 4);
    const birnen = new THREE.Group();
    K.forEach((p, i) => {
      if (i % 2 === 0 || i >= K.length - 1) return;
      zyl(g, p[0], p[1], p[2] - 0.022, p[2] + 0.002, 0.0065, F(0x2c2a26, 0.7), 6);
      kugel(birnen, p[0], p[1], p[2] - 0.037, 0.015, m, [1, 1.2, 1], 6);
    });
    return birnen;
  }
  // ---- doors: a leaf in its own frame (three's axes: x from the hinges, y up, +z outside), as core/geo.js hingeDoor hangs it ----
  function tuerteile() {
    const G = new THREE.Group();
    return {
      G,
      b(x0, x1, y0, y1, z0, z1, m, o = {}) {
        const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0),
          uv = geo.attributes.uv,
          p = geo.attributes.position;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + p.getZ(i) + x0 * 1.7, p.getY(i) + y0);
        const me = new THREE.Mesh(geo, m);
        me.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
        me.castShadow = o.cast ?? true;
        me.receiveShadow = true;
        G.add(me);
        return me;
      },
      m(geo, m, x, y, z, r = [0, 0, 0]) {
        const me = new THREE.Mesh(geo, m);
        me.position.set(x, y, z);
        me.rotation.set(...r);
        me.receiveShadow = true;
        G.add(me);
        return me;
      },
    };
  }
  // handle and plate on both sides, hinges, a key in the lock
  function beschlag(T, w, h, farbe, schluesselInnen = true) {
    const m = farbe;
    for (const s of [1, -1]) {
      T.b(w - 0.078, w - 0.042, 0.88, 1.1, s > 0 ? 0.022 : -0.026, s > 0 ? 0.026 : -0.022, m, N);
      T.m(new THREE.CylinderGeometry(0.0075, 0.0075, 0.042, 8), m, w - 0.06, 1.04, s * 0.045, [Math.PI / 2, 0, 0]);
      T.m(new THREE.CapsuleGeometry(0.0085, 0.095, 3, 8), m, w - 0.108, 1.04, s * 0.064, [0, 0, Math.PI / 2]);
      T.m(new THREE.CylinderGeometry(0.0085, 0.0085, 0.008, 10), F(0x1c1a18, 0.6), w - 0.06, 0.935, s * 0.027, [
        Math.PI / 2,
        0,
        0,
      ]);
    }
    if (schluesselInnen) {
      T.b(w - 0.063, w - 0.057, 0.93, 0.94, -0.06, -0.026, MAT.brass, N);
      T.m(new THREE.TorusGeometry(0.011, 0.0025, 5, 12), MAT.brass, w - 0.06, 0.935, -0.068, [0, Math.PI / 2, 0]);
    }
    for (const y of [0.24, h - 0.3]) T.m(new THREE.CylinderGeometry(0.0085, 0.0085, 0.095, 8), m, 0.002, y, 0.026);
  }
  // the front door: a frame, three boards below, a window of four panes above, a rail that throws the rain off
  function haustuer(w, h, m) {
    const T = tuerteile(),
      a = 0.022,
      st = 0.11,
      zm = 0.86;
    for (const [x0, x1] of [
      [0.004, st],
      [w - st, w - 0.004],
    ])
      T.b(x0, x1, 0.006, h - 0.006, -a, a, m);
    for (const [y0, y1] of [
      [0.006, 0.2],
      [zm - 0.06, zm + 0.06],
      [h - 0.125, h - 0.006],
    ])
      T.b(st, w - st, y0, y1, -a, a, m);
    const n = 4,
      bw = (w - 2 * st) / n;
    for (let i = 0; i < n; i++)
      T.b(
        st + i * bw + 0.0015,
        st + (i + 1) * bw - 0.0015,
        0.2,
        zm - 0.06,
        -0.011 - (i % 2) * 0.0006,
        0.011 + (i % 2) * 0.0008,
        m
      );
    T.b(st, w - st, 0.2, zm - 0.06, -0.004, 0.004, F(0x8d8a80, 0.9), N);
    const g0 = zm + 0.06,
      g1 = h - 0.125;
    T.b(w / 2 - 0.011, w / 2 + 0.011, g0, g1, -0.014, 0.014, m, N);
    T.b(st, w - st, (g0 + g1) / 2 - 0.011, (g0 + g1) / 2 + 0.011, -0.014, 0.014, m, N);
    T.b(st - 0.004, w - st + 0.004, g0 - 0.004, g1 + 0.004, -0.003, 0.003, MAT.glass, N).renderOrder = 2;
    // a short curtain behind the lower panes, on a brass rod
    const v = new THREE.PlaneGeometry(w - 2 * st, 0.36, 26, 1),
      p = v.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 58) * 0.007);
    v.computeVertexNormals();
    T.m(v, KM.curtainLinen, w / 2, g0 + 0.195, -0.032);
    T.m(new THREE.CylinderGeometry(0.004, 0.004, w - 2 * st + 0.04, 6), MAT.brass, w / 2, g0 + 0.378, -0.032, [
      0,
      0,
      Math.PI / 2,
    ]);
    const r = T.b(0.02, w - 0.02, 0.05, 0.085, a, a + 0.032, m);
    r.rotation.x = 0.35;
    beschlag(T, w, h, F(0x3b3631, 0.45, 0.6));
    // a wreath of dried flowers hangs before the panes from a ribbon over the leaf's upper edge
    {
      const K = new THREE.Group(),
        R = rng(2512),
        r = 0.118;
      K.position.set(w / 2, 1.42, a + 0.03);
      T.G.add(K);
      const an = (geo, m, x, y, z, rot = [0, 0, 0], s = [1, 1, 1]) => {
        const me = new THREE.Mesh(geo, m);
        me.position.set(x, y, z);
        me.rotation.set(...rot);
        me.scale.set(...s);
        me.receiveShadow = true;
        K.add(me);
      };
      an(new THREE.TorusGeometry(r, 0.0165, 6, 26), F(0x7d6a48, 1), 0, 0, 0);
      const bl = new THREE.Shape();
      bl.moveTo(0, 0);
      bl.quadraticCurveTo(0.42, 0.4, 0, 1);
      bl.quadraticCurveTo(-0.42, 0.4, 0, 0);
      const BL = new THREE.ShapeGeometry(bl, 2),
        G1 = [0x7d8a58, 0x97a070, 0x6b7648, 0xa9a878].map(c => F(c, 0.95, 0, true));
      for (let i = 0; i < 74; i++) {
        const t = (i / 74) * Math.PI * 2,
          q = r + (R() - 0.5) * 0.034;
        an(
          BL,
          G1[i % 4],
          Math.cos(t) * q,
          Math.sin(t) * q,
          0.008 + R() * 0.012,
          [0.35 + R() * 0.5, (R() - 0.5) * 0.9, t + (R() - 0.5) * 1.5],
          [0.045, 0.05 + R() * 0.02, 0.05]
        );
      }
      const kopf = new THREE.SphereGeometry(1, 7, 5);
      for (let i = 0; i < 22; i++) {
        const t = i * 2.4 + R(),
          q = r + (R() - 0.5) * 0.03,
          k = 0.0085 + R() * 0.008;
        an(
          kopf,
          F([0xc9707a, 0xe0b35a, 0xf0e6d0, 0x8a6aa0, 0xb5553a][i % 5], 0.95),
          Math.cos(t) * q,
          Math.sin(t) * q,
          0.02 + R() * 0.006,
          [0, 0, 0],
          [k, k, k * 0.7]
        );
      }
      // the ribbon and its bow
      T.b(w / 2 - 0.009, w / 2 + 0.009, 1.42 + r, h - 0.002, a + 0.001, a + 0.0035, F(0x8c2f3a, 0.8), N);
      T.b(w / 2 - 0.009, w / 2 + 0.009, h - 0.003, h + 0.0005, -a, a + 0.0035, F(0x8c2f3a, 0.8), N);
      for (const s of [-1, 1]) {
        an(
          new THREE.TorusGeometry(0.018, 0.0045, 4, 12),
          F(0x8c2f3a, 0.8),
          s * 0.019,
          r + 0.012,
          0.014,
          [0, 0, s * 0.4],
          [1.25, 0.72, 1]
        );
        an(BL, F(0x8c2f3a, 0.8, 0, true), 0, r + 0.008, 0.016, [0.1, 0, Math.PI - s * 0.45], [0.05, 0.075, 1]);
      }
    }
    return T.G;
  }
  // a door of boards with ledges and a brace inside, a flap for the cat
  function brettertuer(w, h, m, katze = true) {
    const T = tuerteile(),
      n = Math.round(w / 0.133),
      bw = (w - 0.008) / n,
      kl = [w * 0.36, w * 0.36 + 0.19, 0.075, 0.275]; // the flap's opening
    for (let i = 0; i < n; i++) {
      const x0 = 0.004 + i * bw + 0.0012,
        x1 = 0.004 + (i + 1) * bw - 0.0012,
        d = [0, 0.0012, -0.0008, 0.0006, 0.0016, -0.0004][i % 6];
      if (katze && x1 > kl[0] && x0 < kl[1]) {
        T.b(x0, x1, 0.006, kl[2], -0.004 + d, 0.018 + d, m);
        T.b(x0, x1, kl[3], h - 0.006, -0.004 + d, 0.018 + d, m);
        if (x0 < kl[0]) T.b(x0, kl[0], kl[2], kl[3], -0.004 + d, 0.018 + d, m);
        if (x1 > kl[1]) T.b(kl[1], x1, kl[2], kl[3], -0.004 + d, 0.018 + d, m);
      } else T.b(x0, x1, 0.006, h - 0.006, -0.004 + d, 0.018 + d, m);
    }
    T.b(0.006, w - 0.006, kl[3] + 0.03, h - 0.008, -0.0015, 0.0145, F(0xa8a497, 0.95), N); // what one sees between the boards (v25-drinnen: painted along with them – nearly black it broke up into dashes from two steps away)
    for (const y of [0.34, h - 0.32]) T.b(0.03, w - 0.03, y, y + 0.12, -0.024, -0.004, m, N);
    const q = new THREE.BoxGeometry(0.11, Math.hypot(w - 0.2, h - 0.78), 0.018);
    T.m(q, m, w / 2, (0.46 + h - 0.32) / 2, -0.013, [0, 0, -Math.atan2(w - 0.2, h - 0.78)]);
    if (katze) {
      const f = F(0xe8e4d8, 0.5);
      for (const s of [1, -1]) {
        const z = s > 0 ? [0.018, 0.024] : [-0.012, -0.004];
        T.b(kl[0] - 0.022, kl[0], kl[2] - 0.022, kl[3] + 0.022, ...z, f, N);
        T.b(kl[1], kl[1] + 0.022, kl[2] - 0.022, kl[3] + 0.022, ...z, f, N);
        T.b(kl[0], kl[1], kl[2] - 0.022, kl[2], ...z, f, N);
        T.b(kl[0], kl[1], kl[3], kl[3] + 0.022, ...z, f, N);
      }
      T.b(kl[0] + 0.003, kl[1] - 0.003, kl[2] + 0.003, kl[3] - 0.002, 0.004, 0.008, F(0x8a8780, 0.35), N);
    }
    beschlag(T, w, h, F(0x3b3631, 0.45, 0.6));
    return T.G;
  }
  // ---- pots and what grows in them ----
  // a houseleek's rosette: four whorls of thick pointed leaves, the inner ones closed over the heart; the outer tips are red (radius 1)
  const [ROSETTE, SPITZEN] = (() => {
    const p = [[], []],
      ix = [[], []];
    for (const [n, r0, z0, l, e, w, q] of [
      [10, 0.22, 0.03, 0.78, 0.16, 0.36, 0],
      [9, 0.16, 0.09, 0.62, 0.5, 0.33, 0.35],
      [7, 0.09, 0.15, 0.44, 0.92, 0.27, 0.1],
      [4, 0.03, 0.19, 0.3, 1.32, 0.2, 0.5],
    ])
      for (let i = 0; i < n; i++) {
        const a = ((i + q) / n) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a),
          // (t along the leaf, b to its left, d above it; it bends up towards its tip)
          P = (t, b, d) => {
            const o = e + 0.35 * t,
              h = r0 + l * t * Math.cos(o) - d * Math.sin(o);
            return [c * h - s * b, s * h + c * b, z0 + l * t * Math.sin(o) + d * Math.cos(o)];
          },
          blattAus = (L, k) => {
            const j = p[k].length / 3;
            for (const v of L) p[k].push(...V(...v).toArray());
            for (let m = 1; m < L.length; m++) ix[k].push(j, j + m, j + (m === L.length - 1 ? 1 : m + 1));
          };
        blattAus(
          [
            P(0.55, 0, 0.1),
            P(0, -w * 0.3, 0),
            P(0.6, -w * 0.5, 0),
            P(1, 0, 0.02),
            P(0.6, w * 0.5, 0),
            P(0, w * 0.3, 0),
          ],
          0
        );
        if (l > 0.5)
          blattAus([P(0.86, 0, 0.055), P(0.82, -w * 0.25, 0.022), P(1.015, 0, 0.028), P(0.82, w * 0.25, 0.022)], 1);
      }
    return p.map((q, k) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((q.length / 3) * 2), 2));
      g.setIndex(ix[k]);
      g.computeVertexNormals();
      return g;
    });
  })();
  function hauswurz(g, x, y, z, r, c, R) {
    const o = { s: [r, r * (0.95 + R() * 0.2), r], ry: R() * 6.28, cast: false };
    put(g, ROSETTE, F(c, 0.7), x, y, z, o);
    put(g, SPITZEN, F(0x8c4a48, 0.7), x, y, z, o);
  }
  // an oval zinc tub on two bricks, houseleek and stones in it
  function zinkwanne(g) {
    for (const y of [-0.19, 0.19])
      gB(g, -0.13, 0.13, y - 0.045, y + 0.045, 0, 0.055, F(0x8c4b3a, 0.95), { bevel: 0.006 });
    const S = [1, 1, 1.5],
      W = lathe(
        [
          [0, 0],
          [0.17, 0],
          [0.176, 0.006],
          [0.212, 0.215],
          [0.221, 0.222],
          [0.217, 0.232],
          [0.206, 0.228],
          [0.2, 0.2],
        ],
        28
      );
    put(g, W, ZINK, 0, 0, 0.055, { s: S });
    for (const h of [0.07, 0.15])
      put(g, new THREE.TorusGeometry(0.182 + h * 0.165, 0.0032, 4, 32), ZINK, 0, 0, 0.055 + h, {
        rx: Math.PI / 2,
        s: [1, 1.5, 1],
        cast: false,
      });
    for (const s of [-1, 1])
      draht(
        g,
        [
          [-0.05, s * 0.325, 0.255],
          [-0.045, s * 0.36, 0.262],
          [0.045, s * 0.36, 0.262],
          [0.05, s * 0.325, 0.255],
        ],
        0.005,
        ZINK,
        10,
        5
      );
    zyl(g, 0, 0, 0.24, 0.252, 0.2, ERDE, 24, 0.2, { s: S });
    const R = rng(515),
      STEINE = [
        [0.1, 0.2, 0.032],
        [-0.09, -0.21, 0.04],
        [0.12, -0.05, 0.024],
      ],
      P = STEINE.map(([x, y, r]) => [x, y, r * 1.5]); // (nothing grows into the stones)
    for (let i = 0; i < 260 && P.length < 29; i++) {
      const a = R() * 6.283,
        q = Math.sqrt(R()) * 0.168,
        r = (i < 60 ? 0.044 : 0.026) + R() * 0.018,
        x = Math.cos(a) * q,
        y = Math.sin(a) * q * 1.5;
      if (P.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + r) * 0.8)) continue;
      P.push([x, y, r]);
      hauswurz(g, x, y, 0.254, r, [0x5f8250, 0x6f8a52, 0x4f7352, 0x7d8450][P.length % 4], R);
    }
    for (const [x, y, r] of STEINE)
      put(g, new THREE.IcosahedronGeometry(r, 1), F(0x9a958a, 0.95), x, y, 0.257, {
        s: [1.2, 0.7, 1],
        ry: x * 9,
        cast: false,
      });
  }
  function untersetzer(g, r) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [r, 0],
          [r * 1.12, 0.018],
          [r * 1.05, 0.018],
          [r * 0.95, 0.006],
          [0, 0.006],
        ],
        18
      ),
      KM.terracottaDark,
      0,
      0,
      0,
      N
    );
  }
  // heather: upright sprigs, violet at their ends
  function heide(g, r, h, seed) {
    untersetzer(g, r * 0.95);
    const z = pot(g, 0, 0, 0.006, r, h, KM.terracotta),
      R = rng(seed),
      gr = F(0x5e6d3e, 0.9),
      bl = [F(0x96567e, 0.9), F(0xa8688c, 0.9), F(0x7f4a70, 0.9)];
    zyl(g, 0, 0, z - 0.01, z + 0.002, r * 0.88, ERDE, 14);
    for (let i = 0; i < 34; i++) {
      const a = R() * 6.283,
        q = Math.sqrt(R()) * r * 0.72,
        l = r * (1.25 + R() * 0.75),
        n = q / r,
        p0 = [Math.cos(a) * q, Math.sin(a) * q, z],
        e = f => [
          p0[0] + Math.cos(a) * n * l * 0.55 * f,
          p0[1] + Math.sin(a) * n * l * 0.55 * f,
          z + l * f * (1 - n * 0.22),
        ];
      stab(g, p0, e(0.55), 0.006, gr, 4, 0.007, N);
      stab(g, e(0.45), e(1), 0.0095, bl[i % 3], 5, 0.002, N);
    }
  }
  function topf(g, r, h, art, seed) {
    untersetzer(g, r * 0.95);
    const z = pot(g, 0, 0, 0.006, r, h, KM.terracotta);
    zyl(g, 0, 0, z - 0.01, z + 0.002, r * 0.88, ERDE, 14);
    plant(g, 0, 0, z, r * (art === 'geranium' ? 2.2 : 1.9), art, rng(seed));
  }
  // ---- on the wall: the middle at 0, 0, 0, the wall behind it at x = 0, looking to +x ----
  function schild(g) {
    gB(g, 0.003, 0.008, -0.078, 0.078, -0.05, 0.05, F(0xe9e6da, 0.35, 0.1), N);
    tafel(g, 'schild', 0.156, 0.1, 0.0086, 0, 0, { ry: Math.PI / 2 });
  }
  function schild00(g) {
    gB(g, 0.003, 0.007, -0.047, 0.047, -0.032, 0.032, F(0xe9e6da, 0.35, 0.1), N);
    tafel(g, 'null', 0.094, 0.064, 0.0076, 0, 0, { ry: Math.PI / 2 });
  }
  function thermometer(g) {
    gB(g, 0.002, 0.007, -0.024, 0.024, -0.112, 0.112, F(0xe9e6da, 0.4, 0.1), { bevel: 0.002, cast: false });
    tafel(g, 'therm', 0.047, 0.22, 0.0076, 0, 0, { ry: Math.PI / 2 });
    zyl(g, 0.0095, 0, -0.092, 0.1, 0.0022, KM.glassJar, 6);
    kugel(g, 0.0095, 0, -0.092, 0.0042, KM.red, [1, 1.2, 1], 8);
  }
  function hufeisen(g) {
    const geo = new THREE.TorusGeometry(0.052, 0.0105, 6, 22, Math.PI * 1.5);
    geo.rotateZ(-Math.PI * 1.25);
    geo.scale(1, 1.08, 0.5);
    put(g, geo, F(0x5b3b29, 0.85, 0.35), 0.006, 0, 0, { ry: Math.PI / 2, cast: false });
    for (const a of [-1.5, -0.8, 0.8, 1.5])
      kugel(g, 0.0118, Math.sin(a) * 0.052, -Math.cos(a) * 0.056, 0.0035, EISEN, [0.5, 1, 1], 5);
  }
  function schluessel(g, l = 0.055) {
    // hanging from its ring at 0, 0, 0 (flat against the wall behind x = 0)
    put(g, new THREE.TorusGeometry(0.011, 0.0012, 4, 12), STAHL, 0, 0, -0.011, { ry: Math.PI / 2, cast: false });
    put(g, new THREE.TorusGeometry(0.0085, 0.0024, 4, 12), MAT.brass, 0, 0, -0.03, { ry: Math.PI / 2, cast: false });
    gB(g, -0.002, 0.002, -0.002, 0.002, -0.038 - l, -0.038, MAT.brass, N);
    gB(g, -0.0015, 0.0015, 0.002, 0.011, -0.038 - l, -0.027 - l, MAT.brass, N);
  }
  function schluesselbrett(g) {
    gB(g, 0, 0.014, -0.12, 0.12, -0.035, 0.035, MAT.oak, { cast: false, bevel: 0.004 });
    for (const [i, y] of [-0.08, -0.027, 0.027, 0.08].entries()) {
      draht(
        g,
        [
          [0.014, y, 0.005],
          [0.034, y, 0.001],
          [0.036, y, -0.012],
          [0.03, y, -0.018],
        ],
        0.0018,
        MAT.brass,
        8,
        4
      );
      if (i === 3) continue;
      hier(g, 0.032, y, -0.013, 0, q => {
        schluessel(q, i === 1 ? 0.075 : 0.045);
        if (i === 0) zyl(q, 0.003, 0.012, -0.052, -0.03, 0.009, F(0xc9a53a, 0.6), 10);
      });
    }
  }
  // ---- wood and tools ----
  function axt(g, laenge = 0.62) {
    // the head at 0, 0, 0 with its blade down, the handle away along +x
    const k = new THREE.Shape();
    k.moveTo(-0.045, 0.026);
    k.lineTo(0.03, 0.028);
    k.lineTo(0.034, -0.03);
    k.quadraticCurveTo(0.02, -0.06, 0.05, -0.11);
    k.lineTo(-0.075, -0.105);
    k.quadraticCurveTo(-0.04, -0.05, -0.045, 0.026);
    const geo = new THREE.ExtrudeGeometry(k, { depth: 0.03, bevelEnabled: false }),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setZ(i, (p.getZ(i) - 0.015) * Math.max(0.06, 1 - Math.max(0, -p.getY(i)) / 0.112));
    geo.computeVertexNormals();
    put(g, geo, F(0x5f6468, 0.5, 0.7), 0, 0, 0);
    draht(
      g,
      [
        [-0.05, 0, 0.004],
        [0.12, 0, 0.004],
        [0.34, 0, 0.016],
        [laenge - 0.08, 0, 0.004],
        [laenge, 0, -0.014],
      ],
      0.0145,
      STIEL,
      14,
      7,
      { cast: true }
    );
  }
  // a split log lying: a quarter of a round
  function scheit(g, x, y, z, a, r, l) {
    const s = new THREE.Shape();
    s.moveTo(-r * 0.95, 0);
    s.lineTo(r * 0.95, 0);
    s.quadraticCurveTo(r * 0.75, r * 1.15, 0, r * 1.35);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 4 });
    geo.translate(0, 0, -l / 2);
    return put(g, geo, F(0xc09a68, 0.95), x, y, z, { ry: a });
  }
  function hackklotz(g) {
    const R = rng(88),
      geo = new THREE.CylinderGeometry(0.2, 0.215, 0.42, 22, 3),
      p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)),
        k = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    // (bark and cut wood: two meshes, so that both find their material's mesh)
    const offen = new THREE.CylinderGeometry(0.2, 0.215, 0.42, 22, 3, true);
    offen.setAttribute('position', new THREE.BufferAttribute(new Float32Array(offen.attributes.position.count * 3), 3));
    const q = offen.attributes.position;
    for (let i = 0; i < q.count; i++) q.setXYZ(i, p.getX(i), p.getY(i), p.getZ(i));
    offen.computeVertexNormals();
    put(g, offen, MAT.logs, 0, 0, 0.21);
    zyl(g, 0, 0, 0.412, 0.42, 0.199, F(0xb99a6e, 0.95), 22);
    spur(g, 'riss', 'auf', 0, 0, 0.42, 0.38, 0.38);
    // the axe stands in it, the blade a few centimetres deep
    const A = new THREE.Group();
    A.position.copy(V(0.03, -0.02, 0.5));
    A.rotation.order = 'YXZ';
    A.rotation.y = 0.7;
    A.rotation.z = 0.36;
    g.add(A);
    axt(A);
    // chips and split logs round it
    for (let i = 0; i < 46; i++) {
      const a = R() * 6.283,
        w = 0.24 + Math.pow(R(), 1.6) * 0.55,
        hx = 0.012 + R() * 0.02,
        hy = 0.006 + R() * 0.008,
        me = gB(g, -hx, hx, -hy, hy, -0.002, 0.002, F([0xd2b283, 0xc4a06c, 0xb58d58][i % 3], 0.95), N);
      me.position.copy(V(Math.cos(a) * w, Math.sin(a) * w, 0.006 + R() * 0.004));
      me.rotation.set((R() - 0.5) * 0.5, R() * 6.28, (R() - 0.5) * 0.5);
    }
    for (const [x, y, a, r, l] of [
      [0.42, 0.18, 0.5, 0.055, 0.3],
      [0.46, 0.04, 0.9, 0.048, 0.28],
      [-0.12, 0.38, 2.4, 0.052, 0.31],
      [0.3, -0.34, -0.3, 0.05, 0.3],
    ])
      scheit(g, x, y, 0, a, r, l);
  }
  const handgriff = (g, z0, z1) => stab(g, [0, 0, z0], [0, 0, z1], 0.0155, STIEL, 8, 0.0135);
  function spaten(g) {
    const s = new THREE.Shape();
    s.moveTo(-0.085, 0.27);
    s.lineTo(0.085, 0.27);
    s.lineTo(0.08, 0.05);
    s.quadraticCurveTo(0.05, 0.0, 0, 0);
    s.quadraticCurveTo(-0.05, 0.0, -0.08, 0.05);
    put(g, new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }), F(0x6b6a66, 0.6, 0.55), 0, 0, 0, {
      ry: Math.PI / 2,
    });
    zyl(g, 0, 0, 0.24, 0.36, 0.019, F(0x6b6a66, 0.6, 0.55), 8, 0.017);
    handgriff(g, 0.33, 1.02);
    stab(g, [0, -0.055, 1.03], [0, 0.055, 1.03], 0.015, STIEL, 8);
  }
  function rechen(g) {
    handgriff(g, 0.05, 1.46);
    gB(g, -0.012, 0.012, -0.19, 0.19, 0.045, 0.062, EISEN, N);
    for (let i = 0; i < 13; i++)
      stab(g, [0.0, -0.18 + i * 0.03, 0.05], [0.045, -0.18 + i * 0.03, 0.0], 0.0032, EISEN, 4, 0.002, N);
  }
  function eimer(g, m = ZINK, r = 0.13, h = 0.24) {
    put(
      g,
      lathe(
        [
          [0, 0.004],
          [r * 0.76, 0.004],
          [r * 0.78, 0],
          [r, h - 0.008],
          [r + 0.006, h],
          [r - 0.004, h - 0.002],
          [r * 0.79, 0.012],
          [0, 0.012],
        ],
        20
      ),
      m,
      0,
      0,
      0
    );
    draht(
      g,
      [
        [-r, 0, h - 0.02],
        [-r * 0.98, 0.09, h + 0.02],
        [0, 0.155, h + 0.028],
        [r * 0.98, 0.09, h + 0.02],
        [r, 0, h - 0.02],
      ],
      0.0035,
      STAHL,
      18,
      5
    );
  }
  // a willow basket: woven sides, a thick rim, a handle over it
  function korb(g, r = 0.19, h = 0.2, s = 1.35) {
    const W = lathe(
        [
          [r * 0.8, 0],
          [r * 0.95, h * 0.5],
          [r, h],
        ],
        26
      ),
      uv = W.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, Math.abs(((uv.getX(i) * 2) % 2) - 1)); // there and back: no seam
    aufFeld(W, 'korb');
    put(g, W, bild(), 0, 0, 0, { s: [1, 1, s] });
    put(
      g,
      lathe(
        [
          [r * 0.97, h],
          [r * 0.92, h * 0.5],
          [r * 0.77, 0.008],
          [0, 0.008],
        ],
        20
      ),
      F(0x5c4128, 1, 0, true),
      0,
      0,
      0,
      { s: [1, 1, s], cast: false }
    );
    for (const [z, d, q] of [
      [h, 0.011, 1],
      [0.012, 0.008, 0.81],
    ])
      put(g, new THREE.TorusGeometry(r * q, d, 6, 30), F(0xa27a48, 0.9), 0, 0, z, {
        rx: Math.PI / 2,
        s: [1, s, 1],
        cast: false,
      });
    draht(
      g,
      [
        [-r * 0.98, 0, h * 0.8],
        [-r * 0.9, 0, h * 1.7],
        [0, 0, h * 2.15],
        [r * 0.9, 0, h * 1.7],
        [r * 0.98, 0, h * 0.8],
      ],
      0.009,
      F(0xa27a48, 0.9),
      18,
      6,
      { cast: true }
    );
  }
  // ---- cloth ----
  // a cloth over a line or a hook: hanging from 0, 0, 0 down by h, w along y, in folds; tief: its foot so far to +x
  function tuch(g, w, h, m, falten = 3, amp = 0.012, tief = 0) {
    const geo = new THREE.PlaneGeometry(w, h, 14, 5),
      p = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w + 0.5,
        v = 0.5 - p.getY(i) / h;
      p.setZ(i, Math.sin(u * Math.PI * 2 * falten + 0.6) * amp * (0.35 + v) + tief * v);
      p.setX(i, p.getX(i) * (1 - 0.05 * Math.sin(v * Math.PI)));
      p.setY(i, p.getY(i) - Math.sin(u * Math.PI) * 0.008 * (1 - v));
      uv.setXY(i, u * w, -v * h);
    }
    geo.translate(0, -h / 2, 0);
    geo.computeVertexNormals();
    return put(g, geo, m, 0, 0, 0, { ry: Math.PI / 2, cast: false });
  }
  function klammer(g, c = 0xc9a26a) {
    for (const s of [-1, 1]) {
      const m = gB(g, s * 0.005 - 0.0035, s * 0.005 + 0.0035, -0.005, 0.005, -0.045, 0.028, F(c, 0.8), N);
      m.rotation.z = s * 0.07;
    }
  }
  function handschuh(g, m) {
    // hanging from its cuff: a flat hand, the fingers down
    soft(g, -0.012, 0.012, -0.045, 0.045, -0.08, 0, 0.011, m, N);
    soft(g, -0.013, 0.013, -0.05, 0.05, -0.17, -0.07, 0.012, m, N);
    for (let i = 0; i < 4; i++)
      soft(
        g,
        -0.011,
        0.011,
        -0.048 + i * 0.0245,
        -0.026 + i * 0.0245,
        -0.235 + Math.abs(i - 1.4) * 0.012,
        -0.16,
        0.01,
        m,
        N
      );
    const d = soft(g, -0.011, 0.011, 0.046, 0.07, -0.16, -0.085, 0.01, m, N);
    d.rotation.x = 0.35;
  }
  function pantoffel(g, m) {
    soft(g, -0.13, 0.13, -0.042, 0.042, 0, 0.018, 0.009, F(0x3b322a, 0.95), N);
    put(g, new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0.05, 0, 0.014, {
      s: [0.085, 0.05, 0.043],
      cast: false,
    });
    put(g, new THREE.TorusGeometry(0.036, 0.007, 5, 14), F(0xd8cfc0, 0.95), -0.005, 0, 0.026, {
      ry: Math.PI / 2,
      s: [1, 0.6, 1],
      cast: false,
    });
  }
  // ---- kitchen and table ----
  function teller(g, rest = true) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.06, 0],
          [0.105, 0.014],
          [0.103, 0.017],
          [0.06, 0.005],
          [0, 0.004],
        ],
        24
      ),
      KM.porcelain,
      0,
      0,
      0,
      N
    );
    if (!rest) return;
    put(g, new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), F(0xb9793e, 0.8), 0.022, 0.016, 0.006, {
      s: [0.038, 0.027, 0.036],
      cast: false,
    });
    zyl(g, 0.022, 0.016, 0.0045, 0.0075, 0.036, F(0xeedfb8, 0.95), 14);
    spur(g, 'kruemel', 'auf', -0.02, -0.01, 0.0052, 0.11, 0.11);
  }
  function brot(g) {
    const m = F(0x8f5a2e, 0.9);
    put(g, new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0, 0, {
      s: [0.13, 0.082, 0.075],
      cast: false,
    });
    for (const x of [-0.05, 0, 0.05])
      draht(
        g,
        [
          [x - 0.012, -0.045, 0.066 - Math.abs(x) * 0.12],
          [x, 0, 0.0835 - Math.abs(x) * 0.13],
          [x + 0.012, 0.045, 0.066 - Math.abs(x) * 0.12],
        ],
        0.004,
        F(0xd9b27c, 0.95),
        6,
        4
      );
    // a slice cut off, the knife beside it, crumbs
    zyl(g, 0.17, 0, 0, 0.0095, 0.066, m, 16, 0.066);
    zyl(g, 0.17, 0, 0.001, 0.011, 0.062, F(0xe6d3a6, 0.95), 16);
    gB(g, -0.12, 0.06, -0.128, -0.106, 0, 0.0018, STAHL, N);
    gB(g, 0.06, 0.17, -0.129, -0.107, 0, 0.0135, F(0x4a3020, 0.6), { cast: false, bevel: 0.004 });
    spur(g, 'kruemel', 'auf', 0.12, -0.04, 0.0002, 0.16, 0.16);
  }
  function zeitung(g) {
    gB(g, -0.155, 0.155, -0.11, 0.11, 0, 0.005, F(0xd9d4c6, 0.95), N);
    flach(g, 'zeitung', 0.31, 0.222, 0.0056, 0.004, 8);
  }
  function kerze(g, h = 0.09) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.045, 0],
          [0.056, 0.012],
          [0.053, 0.013],
          [0.04, 0.004],
          [0.016, 0.005],
          [0.015, 0.022],
          [0, 0.022],
        ],
        18
      ),
      KM.enamelGreen,
      0,
      0,
      0,
      N
    );
    zyl(g, 0, 0, 0.018, 0.018 + h, 0.011, F(0xefe4c8, 0.6), 10, 0.0105);
    zyl(g, 0, 0, 0.018 + h, 0.026 + h, 0.0012, F(0x1d1a18, 1), 4);
    kugel(g, 0.009, 0.004, 0.02 + h * 0.8, 0.0045, F(0xefe4c8, 0.6), [0.8, 2.4, 0.8], 6);
  }
  function flasche(g, c, h = 0.24, r = 0.033) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [r, 0],
          [r, h * 0.55],
          [r * 0.4, h * 0.78],
          [r * 0.38, h * 0.95],
          [r * 0.46, h * 0.96],
          [r * 0.46, h],
        ],
        14
      ),
      F(c, 0.15, 0.1),
      0,
      0,
      0,
      N
    );
    zyl(g, 0, 0, h * 0.97, h * 1.06, r * 0.34, F(0xb08a5a, 0.9), 8);
  }
  // ---- greenhouse ----
  function zettel(g, i, h = 0.15) {
    // a wooden label stuck into the soil, its name to +x
    const m = F(0xc9b083, 0.9);
    gB(g, -0.002, 0.002, -0.009, 0.009, -0.03, h, m, N);
    gB(g, 0.002, 0.004, -0.045, 0.045, h - 0.03, h - 0.004, m, N);
    tafel(g, 'zettel' + i, 0.088, 0.0245, 0.0046, 0, h - 0.017, { ry: Math.PI / 2 });
  }
  function kelle(g) {
    // a trowel stuck into the soil, its handle up
    const s = new THREE.Shape();
    s.moveTo(-0.032, 0.05);
    s.quadraticCurveTo(-0.034, -0.03, 0, -0.075);
    s.quadraticCurveTo(0.034, -0.03, 0.032, 0.05);
    put(g, new THREE.ExtrudeGeometry(s, { depth: 0.002, bevelEnabled: false }), F(0x7d8285, 0.45, 0.7), 0, 0, 0, {
      ry: Math.PI / 2,
      cast: false,
    });
    draht(
      g,
      [
        [0, 0, 0.045],
        [0.014, 0, 0.075],
        [0.004, 0, 0.1],
      ],
      0.0042,
      F(0x7d8285, 0.45, 0.7),
      6,
      5
    );
    stab(g, [0.004, 0, 0.098], [0.0, 0, 0.205], 0.011, F(0x9c3a30, 0.6), 8, 0.013, N);
  }
  function schnurrolle(g) {
    // a ball of twine on a nail (at 0, 0, 0, the wall behind it at x = 0), its end hanging down
    kugel(g, 0.04, 0, -0.03, 0.036, KM.twine, [1, 1.05, 1], 14);
    for (const [a, b] of [
      [0.3, 0.2],
      [1.3, -0.4],
      [2.2, 0.5],
      [0.8, 1.2],
    ])
      put(g, new THREE.TorusGeometry(0.0362, 0.0016, 4, 20), F(0xb0935c, 1), 0.04, 0, -0.03, {
        rx: a,
        ry: b,
        cast: false,
      });
    draht(
      g,
      [
        [0.05, 0.02, -0.055],
        [0.055, 0.03, -0.16],
        [0.045, 0.026, -0.3],
      ],
      0.0013,
      KM.twine,
      8,
      4
    );
    stab(g, [0, 0, 0], [0.05, 0, 0.004], 0.002, EISEN, 5, 0.002, N);
  }
  function gelbtafel(g) {
    for (const s of [1, -1]) tafel(g, 'gelb', 0.075, 0.14, s * 0.0008, 0, -0.1, { ry: (s * Math.PI) / 2 });
    draht(
      g,
      [
        [0, 0, -0.03],
        [0, 0, -0.015],
        [0, 0, 0],
      ],
      0.0012,
      KM.twine,
      2,
      4
    );
  }
  function spruehflasche(g) {
    const bl = F(0x2f6f8f, 0.5);
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.036, 0],
          [0.038, 0.01],
          [0.038, 0.11],
          [0.014, 0.15],
          [0.014, 0.165],
        ],
        14
      ),
      F(0xc9d6d2, 0.35),
      0,
      0,
      0,
      N
    );
    zyl(g, 0, 0, 0.162, 0.185, 0.017, bl, 10);
    gB(g, -0.012, 0.065, -0.012, 0.012, 0.185, 0.205, bl, { cast: false, bevel: 0.004 });
    gB(g, 0.02, 0.028, -0.006, 0.006, 0.145, 0.186, bl, N);
  }
  // half a bag of potting soil, its top rolled down
  function erdsack(g) {
    const geo = new THREE.CylinderGeometry(0.15, 0.165, 0.26, 18, 6),
      p = geo.attributes.position,
      R = rng(303);
    for (let i = 0; i < p.count; i++) {
      if (Math.hypot(p.getX(i), p.getZ(i)) < 0.01) continue;
      const a = Math.atan2(p.getZ(i), p.getX(i)),
        y = p.getY(i) / 0.26,
        k = 1 + 0.07 * Math.sin(a * 5 + y * 6) + 0.04 * Math.sin(a * 11 - y * 9) + 0.1 * Math.sin((y + 0.5) * Math.PI);
      p.setX(i, p.getX(i) * k);
      p.setZ(i, p.getZ(i) * k * 0.72);
    }
    geo.computeVertexNormals();
    put(g, geo, F(0xd8d2c0, 0.7), 0, 0, 0.13);
    put(g, new THREE.TorusGeometry(0.152, 0.02, 7, 22), F(0xc9c3b0, 0.75), 0, 0, 0.262, {
      rx: Math.PI / 2,
      s: [1, 0.74, 1.1],
      cast: false,
    });
    zyl(g, 0, 0, 0.225, 0.262, 0.14, ERDE, 16, 0.14, { s: [1, 1, 0.72] });
    for (let i = 0; i < 12; i++)
      kugel(g, (R() - 0.5) * 0.2, (R() - 0.5) * 0.12, 0.264, 0.008 + R() * 0.008, ERDE, [1, 0.7, 1], 5);
  }
  function topfstapel(g, n = 5, r = 0.05) {
    // nested pots lying on their side, their rims to +x
    for (let i = 0; i < n; i++) {
      const G = new THREE.Group();
      G.position.copy(V(i * 0.021, 0, r * 1.02));
      G.rotation.z = -Math.PI / 2 - 0.08;
      g.add(G);
      pot(G, 0, 0, -0.04, r, r * 1.7, i % 2 ? KM.terracotta : KM.terracottaDark);
    }
  }
  function schnecke(g, s = 1) {
    // a snail creeping towards +x
    const k = F(0x9a8464, 0.5);
    kugel(g, 0, 0, 0.004 * s, 0.006 * s, k, [2.6, 0.7, 0.9], 8);
    kugel(g, 0.015 * s, 0, 0.008 * s, 0.005 * s, k, [1.1, 0.9, 0.8], 6);
    for (const q of [-1, 1])
      stab(
        g,
        [0.018 * s, q * 0.002 * s, 0.011 * s],
        [0.024 * s, q * 0.005 * s, 0.019 * s],
        0.0006 * s,
        k,
        3,
        0.0009 * s,
        N
      );
    put(g, new THREE.TorusGeometry(0.0052 * s, 0.0046 * s, 7, 14), F(0x7c5636, 0.45), -0.004 * s, 0, 0.0135 * s, N);
    kugel(g, -0.004 * s, 0, 0.0135 * s, 0.0036 * s, F(0xc7a878, 0.5), [1, 1, 1.5], 7);
  }
  // ---- washhouse ----
  function rolle(g) {
    // a roll of paper on its holder: the wall behind it at x = 0, its axis along y
    gB(g, 0, 0.012, -0.075, 0.075, 0, 0.05, STIEL, { cast: false, bevel: 0.004 });
    for (const y of [-0.066, 0.066]) gB(g, 0.01, 0.075, y - 0.006, y + 0.006, 0, 0.03, STIEL, N);
    stab(g, [0.062, -0.066, 0.014], [0.062, 0.066, 0.014], 0.008, STIEL, 8, 0.008, N);
    stab(g, [0.062, -0.05, 0.014], [0.062, 0.05, 0.014], 0.048, F(0xf1eee4, 0.95), 18, 0.048, N);
    gB(g, 0.1092, 0.1102, -0.05, 0.05, -0.09, 0.016, F(0xf1eee4, 0.95), N);
  }
  function seifenschale(g) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.04, 0],
          [0.056, 0.014],
          [0.053, 0.015],
          [0.038, 0.005],
          [0, 0.004],
        ],
        16
      ),
      KM.enamel,
      0,
      0,
      0,
      { s: [1.25, 1, 0.9], cast: false }
    );
    soft(g, -0.034, 0.034, -0.02, 0.02, 0.005, 0.026, 0.009, F(0xd9c79a, 0.5), N);
  }
  function zahnbecher(g) {
    put(
      g,
      lathe(
        [
          [0, 0],
          [0.03, 0],
          [0.035, 0.085],
          [0.0325, 0.085],
          [0.028, 0.004],
          [0, 0.004],
        ],
        14
      ),
      KM.enamel,
      0,
      0,
      0,
      N
    );
    for (const [c, a] of [
      [0x3f7fb0, 0.5],
      [0xc8453a, 2.4],
    ]) {
      const q = [Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0.165];
      stab(g, [Math.cos(a) * -0.012, Math.sin(a) * -0.012, 0.008], q, 0.0032, F(c, 0.4), 5, 0.0028, N);
      hier(g, q[0], q[1], q[2], 0, k => gB(k, -0.006, 0.006, -0.005, 0.005, -0.016, 0.006, F(0xf2f2ee, 0.8), N));
    }
  }
  return {
    ZINK,
    STAHL,
    EISEN,
    ROST,
    STIEL,
    ERDE,
    flach,
    fussmatte,
    besen,
    stiefelknecht,
    napf,
    leiste,
    stuhl,
    tischchen,
    becher,
    buch,
    brille,
    laterne,
    windspiel,
    lichterkette,
    haustuer,
    brettertuer,
    hauswurz,
    zinkwanne,
    untersetzer,
    heide,
    topf,
    schild,
    schild00,
    thermometer,
    hufeisen,
    schluessel,
    schluesselbrett,
    axt,
    hackklotz,
    scheit,
    spaten,
    rechen,
    eimer,
    korb,
    tuch,
    klammer,
    handschuh,
    pantoffel,
    teller,
    brot,
    zeitung,
    kerze,
    flasche,
    zettel,
    kelle,
    schnurrolle,
    gelbtafel,
    spruehflasche,
    erdsack,
    topfstapel,
    schnecke,
    rolle,
    seifenschale,
    zahnbecher,
  };
})();
window.HD = HD;
