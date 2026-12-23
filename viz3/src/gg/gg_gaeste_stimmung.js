// ===================== natur-gaeste 5: what the host puts out for the party (GGGASTIM) =====================
// The table with the food, the grill if the garden has none, a light string on four poles over the place, lanterns, candles, a small radio – things of the
// library (gg/gg_dinge.js) and a few parts in its materials; no new light: the garden buildings' one lamp (garden/garten_in.js) goes to the string or the
// embers, whichever is nearer. All of it is only there while the party is on.
//   GGGASTIM.auf(P)      P: { fest, tisch: { x, y, az }, grill: { x, y, az } | null, pfosten: [[x, y] …], laternen: [[x, y] …], z(x, y), zusatz }
//   GGGASTIM.licht(an)   string, candles, lanterns, embers      GGGASTIM.takt(dt)      GGGASTIM.weg()
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { scene, V } from '../core/head.js';
import { markDirty, plain } from '../core/assets.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGDINGE } from './gg_dinge.js';
export const GGGASTIM = (() => {
  const S = { an: false, brennt: false, meshes: 0 };
  const M = {};
  const mat = (k, o) => (M[k] = M[k] || plain(o));
  let G = null,
    DI = [],
    REC = [],
    BIRNE = null,
    nr = 0,
    t = 0;
  const setz = (o, x, y, z, az = 90) => {
    o.position.copy(V(x, y, z));
    o.rotation.y = (-(az - 90) * Math.PI) / 180;
  };
  const netz = (geo, m, schatten = true) => {
    const q = new THREE.Mesh(geo, m);
    q.castShadow = schatten;
    q.receiveShadow = true;
    q.userData.noMerge = true;
    return q;
  };
  const bei = (geo, x, y, z) => geo.translate(x, z, -y); // (x right, y to the front, z up → three's axes)
  function ding(id, x, y, z, az, nach) {
    const meine = nr;
    GGDINGE.bau(id, g => {
      if (!g || meine !== nr || !G) return;
      setz(g, x, y, z, az);
      G.add(g);
      DI.push(g);
      if (nach) nach(g);
      if (S.brennt) GGDINGE.licht(g, true);
      markDirty(true);
    });
  }
  // ---- on the table (its frame: x along it, y to the front): what there is to eat
  function gedeck(P, h) {
    const T = new THREE.Group(),
      weiss = mat('weiss', { color: 0xf3f0e8, roughness: 0.4 }),
      zyl = (r0, r1, d, x, y, z, n = 20) => bei(new THREE.CylinderGeometry(r0, r1, d, n), x, y, z + d / 2);
    const tuch = mergeGeometries([
      bei(new THREE.BoxGeometry(1.2, 0.006, 0.72), 0, 0, h + 0.003),
      bei(new THREE.BoxGeometry(1.2, 0.17, 0.005), 0, 0.36, h - 0.08),
      bei(new THREE.BoxGeometry(1.2, 0.17, 0.005), 0, -0.36, h - 0.08),
      bei(new THREE.BoxGeometry(0.005, 0.17, 0.72), 0.6, 0, h - 0.08),
      bei(new THREE.BoxGeometry(0.005, 0.17, 0.72), -0.6, 0, h - 0.08),
    ]);
    T.add(
      netz(
        tuch,
        mat('tuch' + P.fest, {
          color: { kaffee: 0xe9e3d3, grill: 0xa9b7a0, kinder: 0xe8c65a, wein: 0xd9cdb8 }[P.fest],
          roughness: 0.95,
        })
      )
    );
    // a stack of plates, a row of glasses
    const teller = [];
    for (let i = 0; i < 9; i++)
      teller.push(zyl(0.105, 0.07, 0.012, 0.42 + (i % 3) * 0.003, 0.17, h + 0.006 + i * 0.011));
    const glas = [];
    for (let i = 0; i < 8; i++)
      glas.push(
        zyl(
          0.032,
          0.026,
          0.1,
          -0.52 + (i % 4) * 0.078,
          0.24 - Math.floor(i / 4) * 0.085 + (i % 3) * 0.008,
          h + 0.006,
          12
        )
      );
    T.add(netz(mergeGeometries(teller), weiss, false));
    T.add(netz(mergeGeometries(glas), mat('glas', { color: 0xcfdad6, roughness: 0.08, metalness: 0.1 }), false));
    const braun = [],
      rot = [],
      hell = [],
      gruen = [],
      platte = [];
    const beeren = (L, x, y, z, r, n, g) => {
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          q = r * Math.sqrt((i + 0.5) / n);
        L.push(bei(new THREE.IcosahedronGeometry(g, 1), x + Math.cos(a) * q, y + Math.sin(a) * q, z));
      }
    };
    if (P.fest === 'kaffee' || P.fest === 'kinder') {
      // a cake with berries, a marble cake in slices, a plate with buns
      platte.push(
        zyl(0.16, 0.15, 0.015, 0.05, 0.02, h + 0.006),
        zyl(0.13, 0.12, 0.015, -0.3, -0.12, h + 0.006),
        zyl(0.13, 0.12, 0.015, 0.4, -0.16, h + 0.006)
      );
      braun.push(zyl(0.135, 0.13, 0.03, 0.05, 0.02, h + 0.021, 28));
      hell.push(zyl(0.133, 0.133, 0.035, 0.05, 0.02, h + 0.051, 28));
      beeren(rot, 0.05, 0.02, h + 0.094, 0.115, 26, 0.013);
      for (let i = 0; i < 5; i++) {
        const b = new THREE.BoxGeometry(0.028, 0.075, 0.1);
        b.rotateZ(-0.16 * i);
        braun.push(bei(b, -0.38 + i * 0.038, -0.12, h + 0.06));
      }
      beeren(braun, 0.4, -0.16, h + 0.045, 0.085, 7, 0.036);
      if (P.fest === 'kinder')
        for (let i = 0; i < 8; i++)
          rot.push(
            zyl(0.004, 0.004, 0.06, 0.05 + Math.cos(i * 0.785) * 0.09, 0.02 + Math.sin(i * 0.785) * 0.09, h + 0.088, 6)
          );
    } else if (P.fest === 'grill') {
      // two bowls of salad, a board with bread, a row of sauces
      platte.push(zyl(0.15, 0.09, 0.075, 0.02, 0.06, h + 0.006, 24), zyl(0.13, 0.08, 0.07, 0.34, -0.14, h + 0.006, 24));
      beeren(gruen, 0.02, 0.06, h + 0.082, 0.12, 24, 0.028);
      beeren(rot, 0.02, 0.06, h + 0.1, 0.1, 7, 0.017);
      beeren(hell, 0.34, -0.14, h + 0.076, 0.1, 20, 0.022);
      for (let i = 0; i < 7; i++)
        braun.push(
          bei(new THREE.BoxGeometry(0.022, 0.08, 0.13).rotateZ(-0.12 * i), -0.44 + i * 0.03, -0.17, h + 0.055)
        );
      for (let i = 0; i < 3; i++)
        (i ? (i > 1 ? hell : gruen) : rot).push(zyl(0.022, 0.026, 0.15, -0.14 + i * 0.065, -0.22, h + 0.006, 12));
    } else {
      // a board with cheese, grapes, bread; two bottles
      braun.push(bei(new THREE.BoxGeometry(0.42, 0.018, 0.24), 0.02, 0, h + 0.015));
      hell.push(
        bei(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 20, 1, false, 0, 5), -0.08, 0.02, h + 0.047),
        bei(new THREE.BoxGeometry(0.1, 0.05, 0.07), 0.06, -0.05, h + 0.05)
      );
      beeren(rot, 0.14, 0.05, h + 0.036, 0.055, 20, 0.012);
      beeren(rot, 0.14, 0.05, h + 0.053, 0.032, 9, 0.012);
      for (const [x, y] of [
        [-0.22, -0.2],
        [-0.12, -0.24],
        [0.45, -0.18],
      ])
        gruen.push(
          zyl(0.037, 0.037, 0.2, x, y, h + 0.006, 16),
          zyl(0.013, 0.034, 0.05, x, y, h + 0.206, 14),
          zyl(0.013, 0.013, 0.07, x, y, h + 0.256, 12)
        );
    }
    for (const [L, m] of [
      [platte, weiss],
      [braun, mat('braun', { color: 0xa8743f, roughness: 0.85 })],
      [hell, mat('hell', { color: 0xefdcae, roughness: 0.7 })],
      [rot, mat('rot', { color: 0x9c1f2a, roughness: 0.35 })],
      [
        gruen,
        mat('gruen' + (P.fest === 'wein'), {
          color: P.fest === 'wein' ? 0x22331f : 0x5d8a35,
          roughness: P.fest === 'wein' ? 0.12 : 0.7,
        }),
      ],
    ])
      if (L.length) T.add(netz(mergeGeometries(L.map(g => (g.index ? g.toNonIndexed() : g))), m, false));
    return T;
  }
  // ---- the string: from pole to pole and once across, the cable hangs through, a bulb every 45 cm
  function kette(P) {
    const Q = P.pfosten,
      holz = [],
      kabel = [],
      birnen = [],
      fass = [],
      H = 2.55,
      Z = Q.map(p => P.z(p[0], p[1]));
    Q.forEach((p, i) =>
      holz.push(
        new THREE.CylinderGeometry(0.028, 0.036, H + 0.02, 8).translate(...V(p[0], p[1], Z[i] + H / 2).toArray())
      )
    );
    const B =
      Q.length > 2
        ? Q.map((_, i) => [i, (i + 1) % Q.length]).concat(Q.length > 3 ? [[0, 2]] : [])
        : Q.length > 1
          ? [[0, 1]]
          : [];
    for (const [i, j] of B) {
      const a = V(Q[i][0], Q[i][1], Z[i] + H),
        b = V(Q[j][0], Q[j][1], Z[j] + H),
        l = a.distanceTo(b),
        tief = Math.min(0.42, l * 0.075),
        n = Math.max(6, Math.round(l / 0.45)),
        pt = u => {
          const p = a.clone().lerp(b, u);
          p.y -= 4 * tief * u * (1 - u);
          return p;
        };
      const C = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => pt(k / 8)));
      kabel.push(new THREE.TubeGeometry(C, 24, 0.0055, 4));
      for (let k = 0; k < n; k++) {
        const p = pt((k + 0.5) / n);
        fass.push(new THREE.CylinderGeometry(0.011, 0.013, 0.034, 7).translate(p.x, p.y - 0.018, p.z));
        birnen.push(new THREE.SphereGeometry(0.024, 9, 7).scale(1, 1.25, 1).translate(p.x, p.y - 0.06, p.z));
      }
    }
    if (holz.length) G.add(netz(mergeGeometries(holz), GB3D.mat('holz', { farbe: 'natur' })));
    if (kabel.length) {
      G.add(
        netz(
          mergeGeometries([...kabel.map(g => g.toNonIndexed()), ...fass.map(g => g.toNonIndexed())]),
          mat('kabel', { color: 0x23221f, roughness: 0.7 }),
          false
        )
      );
      BIRNE = plain({ color: 0xf6ead0, emissive: 0xffb45e, emissiveIntensity: 0, roughness: 0.3 });
      G.add(netz(mergeGeometries(birnen), BIRNE, false));
    }
  }
  const rec = (key, x, y, z, dist, inten, farbe) => {
    const r = {
      key,
      b: { c: [x, y], az: 0 },
      lx: 0,
      ly: 0,
      z,
      mat: null,
      glow: 0,
      dist,
      inten,
      color: farbe,
      sw: null,
      label: 'Fest',
      room: (a, b) => Math.hypot(a - x, b - y) < dist * 0.8,
      r: 1,
    };
    REC.push(r);
    GLAMPS.push(r);
  };
  function auf(P) {
    weg();
    nr++;
    S.an = true;
    G = new THREE.Group();
    G.name = 'gartenfest';
    scene.add(G);
    const { tisch, grill } = P,
      zt = P.z(tisch.x, tisch.y);
    const a = ((tisch.az || 90) * Math.PI) / 180,
      auft = (lx, ly) => [tisch.x + lx * Math.sin(a) - ly * Math.cos(a), tisch.y + lx * Math.cos(a) + ly * Math.sin(a)];
    ding('tisch-holz', tisch.x, tisch.y, zt, tisch.az);
    const g = gedeck(P, 0.742);
    setz(g, tisch.x, tisch.y, zt, tisch.az);
    G.add(g);
    const k = auft(-0.5, -0.24);
    ding(P.fest === 'wein' ? 'kerze' : 'sturmlaterne', k[0], k[1], zt + 0.748, tisch.az);
    // the radio: a small wooden box with a cloth front and a dial
    const R = new THREE.Group();
    R.add(
      netz(
        bei(new THREE.BoxGeometry(0.2, 0.125, 0.085), 0, 0, 0.0625),
        mat('radio', { color: 0x7a4a28, roughness: 0.45 })
      )
    );
    R.add(
      netz(
        mergeGeometries([
          bei(new THREE.BoxGeometry(0.105, 0.09, 0.004), -0.035, 0.043, 0.0625),
          bei(new THREE.BoxGeometry(0.05, 0.03, 0.004), 0.06, 0.043, 0.09),
        ]),
        mat('radiotuch', { color: 0xcdb98c, roughness: 0.95 }),
        false
      )
    );
    const r = auft(0.52, -0.26);
    setz(R, r[0], r[1], zt + 0.748, tisch.az + 12);
    G.add(R);
    if (grill && !grill.da) ding('grill', grill.x, grill.y, P.z(grill.x, grill.y), grill.az);
    if (P.pfosten.length > 1) kette(P);
    for (const [x, y] of P.laternen) ding('sturmlaterne', x, y, P.z(x, y), 40);
    if (P.pfosten.length) {
      const m = P.pfosten.reduce((s, p) => [s[0] + p[0] / P.pfosten.length, s[1] + p[1] / P.pfosten.length], [0, 0]);
      rec('fest:kette', m[0], m[1], P.z(m[0], m[1]) + 2.25, 9, 7, 0xffbe78);
    } else rec('fest:tisch', tisch.x, tisch.y, zt + 1.9, 7, 4, 0xffbe78);
    if (grill) rec('fest:grill', grill.x, grill.y, P.z(grill.x, grill.y) + 1.25, 3.5, 1.6, 0xff7a34);
    G.traverse(o => {
      if (o.isMesh) S.meshes++;
    });
    markDirty(true);
  }
  function licht(an) {
    if (!S.an || S.brennt === an) return;
    S.brennt = an;
    if (BIRNE) BIRNE.emissiveIntensity = an ? 7 : 0;
    for (const g of DI) if (g.userData.ding !== 'grill' && g.userData.ding !== 'tisch-holz') GGDINGE.licht(g, an);
    for (const r of REC)
      try {
        GARTEN.set(r.key, an, true);
      } catch (e) {}
    markDirty(true);
  }
  function grillt(an) {
    const g = DI.find(q => q.userData.ding === 'grill');
    if (g && !!g.userData.an !== an) GGDINGE.licht(g, an);
  }
  // the light of a fire is never quite still
  function takt(dt) {
    t += dt;
    if (S.brennt && GARTEN.flicker)
      GARTEN.flicker('fest:grill', 0.82 + 0.12 * Math.sin(t * 9.1) + 0.06 * Math.sin(t * 23.7));
  }
  function weg() {
    nr++;
    if (S.brennt) licht(false);
    for (const r of REC) {
      const i = GLAMPS.indexOf(r);
      if (i >= 0) GLAMPS.splice(i, 1);
    }
    REC = [];
    for (const g of DI) GGDINGE.weg(g);
    DI = [];
    if (G) {
      G.traverse(o => {
        if (o.isMesh) o.geometry.dispose();
      });
      scene.remove(G);
      G = null;
    }
    if (BIRNE) BIRNE.dispose();
    BIRNE = null;
    S.an = false;
    S.brennt = false;
    S.meshes = 0;
    markDirty(true);
  }
  return { S, auf, licht, grillt, takt, weg };
})();
