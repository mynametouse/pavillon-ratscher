// ===================== natur-gaeste 5: table, grill, fire, lights – what the host puts out for the party (GGGASTIM) =====================
// The table with the cloth, and on it what comes to it, dish by dish, as the guests put it down; the kettle grill with coals that catch fire, glow and brown what lies on them;
// a bowl with a fire where the plan has none; the string of lights on four poles, lanterns, candles, the small radio. Smoke rises, sparks fly. Where the garden's small
// evening lamps are there (gg_dinge_schein.js, gg_dinge_abend.js) every bulb has its halo and lights the grass and the faces round it; without them the garden
// buildings' one shared lamp goes to the string, the embers or the fire, whichever is nearest. All of it is only there while the party is on.
//   GGGASTIM.auf(P, F, z)   P as gbau/gb_gaeste_platz.js laid it out, F the party, z(x, y) the ground
//   GGGASTIM.takt(dt)       GGGASTIM.licht(an)       GGGASTIM.puff(x, y, z, o)       GGGASTIM.weg()
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cam, scene, V } from '../core/head.js';
import { markDirty, plain } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGDINGE } from './gg_dinge.js';
import { GGGADING as DING } from './gg_gaeste_dinge.js';
export const GGGASTIM = (() => {
  const S = { an: false, brennt: false, meshes: 0, tisch: 0, feuer: false, puffs: 0 };
  const RAD = Math.PI / 180;
  const M = {};
  const mat = (k, o) => (M[k] = M[k] || plain(o));
  let G = null,
    P = null,
    F = null,
    boden = () => 0,
    DI = [],
    REC = [],
    BIRNE = null,
    BIRNEN = [], // where the bulbs hang, site metres
    nr = 0,
    t = 0;
  // the small lights of the evening, if they are there
  const schein = () => (window.GGSCHEIN && window.GGSCHEIN.frei ? window.GGSCHEIN : null);
  const KEYS = new Set();
  function helle(key, punkte, lampen) {
    const s = schein();
    if (!s) return false;
    if (punkte) KEYS.add(key);
    else KEYS.delete(key);
    s.frei('fest:' + key, punkte, lampen);
    return true;
  }
  const setz = (o, x, y, z, az = 90) => {
    o.position.copy(V(x, y, z));
    o.rotation.y = (-(az - 90) * Math.PI) / 180;
    return o;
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
  // ---------------------------------------------------------------- the table ----------------------------------------------------------------
  const TUCH = { kaffee: 0xe9e3d3, offen: 0xdfe4d6, grill: 0xa9b7a0, kinder: 0xe8c65a, wein: 0xd9cdb8, geburtstag: 0xf0ead9, film: 0x8d9aa6, gluehwein: 0xa8463c, nacht: 0xb9c3a4 }; // prettier-ignore
  const H = 0.742; // its top
  // where a dish stands on it [x, y] (x along it, y to the front), and how much of its size
  const PLATZ = [[0.13, 0.1], [-0.17, 0.12], [0.3, -0.17], [-0.12, -0.18], [-0.42, -0.02], [0.44, 0.02], [0.08, -0.15], [-0.3, 0.2]]; // prettier-ignore
  const MASS = { kuchen: 0.68, torte: 0.8, salat: 0.72, schuessel: 0.72, obst: 0.72, brot: 0.68, nachtisch: 0.75, kaese: 0.66, stollen: 0.72, broetchen: 0.72, plaetzchen: 0.85, eier: 0.95, blumen: 0.9, popcorn: 0.8, kessel: 0.85 }; // prettier-ignore
  let TISCH = null; // { g: its group, z, L: [{ q, o }] }
  const amTisch = (lx, ly) => {
    const a = P.tisch.az * RAD;
    return [P.tisch.x + lx * Math.sin(a) - ly * Math.cos(a), P.tisch.y + lx * Math.cos(a) + ly * Math.sin(a)];
  };
  function decke() {
    const T = new THREE.Group(),
      h = H;
    T.add(
      netz(
        mergeGeometries([
          bei(new THREE.BoxGeometry(1.2, 0.006, 0.72), 0, 0, h + 0.003),
          bei(new THREE.BoxGeometry(1.2, 0.17, 0.005), 0, 0.36, h - 0.08),
          bei(new THREE.BoxGeometry(1.2, 0.17, 0.005), 0, -0.36, h - 0.08),
          bei(new THREE.BoxGeometry(0.005, 0.17, 0.72), 0.6, 0, h - 0.08),
          bei(new THREE.BoxGeometry(0.005, 0.17, 0.72), -0.6, 0, h - 0.08),
        ]),
        mat('tuch' + P.fest, { color: TUCH[P.fest] || 0xe9e3d3, roughness: 0.95 })
      )
    );
    // a stack of plates and what one drinks from
    const teller = DING.neu('geschirr', 0),
      glas = 'glas-' + ({ kaffee: 'tasse', offen: 'tasse', kinder: 'saft', gluehwein: 'becher', wein: 'wein', geburtstag: 'wein', film: 'limo' }[P.fest] || 'bier'); // prettier-ignore
    teller.position.set(0.46, h + 0.006, -0.24);
    T.add(teller);
    for (let i = 0; i < 6; i++) {
      const o = DING.neu(glas, i);
      o.position.set(-0.53 + (i % 3) * 0.09, h + 0.006, -0.28 + Math.floor(i / 3) * 0.09);
      T.add(o);
    }
    return T;
  }
  function gedeck() {
    if (!TISCH) return;
    const L = F.auftisch;
    if (TISCH.n === L.length && TISCH.gaben === F.gaben) return;
    if (L.length < TISCH.n) {
      // (the breakfast: everything of last night is gone)
      for (const e of TISCH.L) e.o.removeFromParent();
      TISCH.L = [];
      TISCH.n = 0;
      TISCH.k = 0;
    }
    for (let i = TISCH.n; i < L.length; i++) {
      const was = L[i].was;
      if (was === 'geschirr' || was === 'torteK') continue;
      const o = DING.neu(was, i);
      if (!o) continue;
      if (was === 'getraenke' || was === 'decke') {
        // a crate stands on the ground beside the table
        const n = TISCH.kisten++;
        o.position.set(-0.86 - (n % 2) * 0.1, Math.floor(n / 2) * 0.27, 0.12 - (n % 2) * 0.36);
        o.rotation.y = 0.2 - (n % 3) * 0.25;
        TISCH.g.add(o);
        continue;
      }
      if (was === 'geschenk') {
        const n = TISCH.pakete++;
        o.position.set(0.86 + (n % 2) * 0.27, Math.floor(n / 4) * 0.2, 0.22 - Math.floor((n % 4) / 2) * 0.36);
        o.rotation.y = n * 0.8;
        TISCH.g.add(o);
        continue;
      }
      // the oldest dish has been eaten up when there is no room left
      const k = TISCH.k++ % PLATZ.length,
        alt = TISCH.L.find(e => e.k === k);
      if (alt) {
        alt.o.removeFromParent();
        TISCH.L.splice(TISCH.L.indexOf(alt), 1);
      }
      o.position.set(PLATZ[k][0], H + 0.006, -PLATZ[k][1]);
      o.rotation.y = ((i * 37) % 50) * RAD - 0.4;
      o.scale.setScalar(MASS[was] || 1);
      TISCH.g.add(o);
      TISCH.L.push({ k, o, was });
    }
    TISCH.n = L.length;
    TISCH.gaben = F.gaben;
    S.tisch = TISCH.L.length;
    markDirty(true);
  }
  // ---------------------------------------------------------------- the string of lights ----------------------------------------------------------------
  // from pole to pole and once across, the cable hangs through, a bulb every 45 cm
  function kette() {
    const Q = P.pfosten,
      holz = [],
      kabel = [],
      birnen = [],
      fass = [],
      hoch = 2.55,
      Z = Q.map(p => boden(p[0], p[1]));
    BIRNEN = [];
    Q.forEach((p, i) =>
      holz.push(
        new THREE.CylinderGeometry(0.028, 0.036, hoch + 0.02, 8).translate(...V(p[0], p[1], Z[i] + hoch / 2).toArray())
      )
    );
    const B =
      Q.length > 2
        ? Q.map((_, i) => [i, (i + 1) % Q.length]).concat(Q.length > 3 ? [[0, 2], [1, 3]] : []) // prettier-ignore
        : Q.length > 1
          ? [[0, 1]]
          : [];
    for (const [i, j] of B) {
      const a = V(Q[i][0], Q[i][1], Z[i] + hoch),
        b = V(Q[j][0], Q[j][1], Z[j] + hoch),
        l = a.distanceTo(b),
        tief = Math.min(0.46, l * 0.08),
        n = Math.max(6, Math.round(l / 0.5)),
        pt = u => {
          const p = a.clone().lerp(b, u);
          p.y -= 4 * tief * u * (1 - u);
          return p;
        };
      const C = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, k) => pt(k / 8)));
      kabel.push(new THREE.TubeGeometry(C, 24, 0.0055, 4));
      for (let k = 0; k < n; k++) {
        const p = pt((k + 0.5) / n);
        fass.push(new THREE.CylinderGeometry(0.012, 0.014, 0.036, 7).translate(p.x, p.y - 0.018, p.z));
        birnen.push(new THREE.SphereGeometry(0.031, 10, 8).scale(1, 1.2, 1).translate(p.x, p.y - 0.068, p.z));
        BIRNEN.push([p.x, -p.z, p.y - 0.068]);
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
  function kettenlicht(an) {
    if (BIRNE) BIRNE.emissiveIntensity = an ? 9 : 0;
    if (!BIRNEN.length) return;
    if (!an) return void helle('kette', null);
    helle(
      'kette',
      BIRNEN.map((p, i) => ({ a: 'hof', p, w: 0.3, h: 0.3, k: 0.62, c: 0xffb055, fl: 0, s: (i * 0.618) % 1 })),
      BIRNEN.filter((_, i) => i % 5 === 2).map((p, i) => ({ p, cd: 7, w: 6.5, gr: 0.35, fl: 0, c: 0xffb462, s: i * 0.31 })) // prettier-ignore
    );
  }
  // ---------------------------------------------------------------- fire: tongues, sparks, embers ----------------------------------------------------------------
  // with the garden's own flames where they are there, else a few shapes of the common kind
  let FMAT = null,
    FGEO = null,
    SGEO = null;
  function flammen(q, an, g = 1) {
    if (an === !!q.an && (!an || q.g === g)) return;
    q.an = an;
    q.g = g;
    const s0 = (q.x * 3.1 + q.y * 1.7 + 7) % 1;
    if (schein()) {
      if (!an) return void helle(q.key, null);
      const L = [];
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4 + s0 * 6,
          r = i ? 0.12 * g : 0,
          e = [1, 0.74, 0.8, 0.62, 0.5][i] * g;
        L.push({ a: 'feuer', p: [q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, q.z], w: 0.95 * e, h: 1.1 * e, k: 1, fl: 0.16, s: (s0 + i * 0.618) % 1 }); // prettier-ignore
      }
      L.push({
        a: 'hof',
        p: [q.x, q.y, q.z + 0.4 * g],
        w: 2.2 * g,
        h: 2.2 * g,
        k: 0.42,
        c: 0xff7a30,
        fl: 0.3,
        b: 0.4 * g,
        s: s0,
      });
      for (let i = 0; i < 18 * g; i++) L.push({ a: 'funke', p: [q.x + Math.cos(i * 2.4) * 0.14, q.y + Math.sin(i * 2.4) * 0.14, q.z + 0.25], w: 0.013, h: 0.013, s: i + s0 }); // prettier-ignore
      helle(q.key, L, [{ p: [q.x, q.y, q.z + 0.45 * g], cd: 30 * g, w: 10, gr: 0.5, fl: 0.55, c: 0xff8a38, s: s0 }]);
      return;
    }
    if (!an) {
      if (q.fl) q.fl.removeFromParent();
      q.fl = null;
      return;
    }
    if (q.fl) q.fl.removeFromParent();
    if (!FMAT) {
      FMAT = plain({ color: 0x1a0802, emissive: 0xff6a1a, emissiveIntensity: 1.7, roughness: 1 });
      FGEO = new THREE.LatheGeometry([[0, 0], [0.09, 0.05], [0.12, 0.15], [0.09, 0.3], [0.04, 0.45], [0, 0.55]].map(([r, y]) => new THREE.Vector2(r, y)), 10); // prettier-ignore
      SGEO = new THREE.IcosahedronGeometry(0.012, 0);
    }
    const o = (q.fl = new THREE.Group());
    for (let k = 0; k < 6; k++) {
      const f = new THREE.Mesh(FGEO, FMAT),
        a = k * 1.9;
      f.position.set(Math.cos(a) * 0.12 * (k % 3) * g, 0, Math.sin(a) * 0.12 * (k % 3) * g);
      f.userData.a = a;
      f.userData.noMerge = true;
      o.add(f);
    }
    for (let k = 0; k < 9; k++) {
      const f = new THREE.Mesh(SGEO, FMAT);
      f.userData.funke = { t: k * 0.23, a: k * 2.4 };
      f.userData.noMerge = true;
      o.add(f);
    }
    o.position.copy(V(q.x, q.y, q.z));
    G.add(o);
  }
  function flackern(q) {
    if (!q.fl) return;
    for (const f of q.fl.children) {
      if (f.userData.funke) {
        const s = f.userData.funke,
          u = ((t * 0.6 + s.t) % 2) / 2;
        f.position.set(Math.cos(s.a + u * 3) * (0.1 + u * 0.3), 0.3 + u * 2.1, Math.sin(s.a + u * 3) * (0.1 + u * 0.3));
        f.visible = u < 0.85;
        continue;
      }
      const a = f.userData.a,
        k = (0.8 + 0.35 * Math.sin(t * 9 + a * 3) * Math.sin(t * 5.3 + a)) * q.g;
      f.scale.set((0.6 + 0.15 * Math.sin(t * 7 + a)) * q.g, k, (0.6 + 0.15 * Math.cos(t * 6 + a)) * q.g);
      f.rotation.y = t * 0.7 + a;
    }
  }
  // ---------------------------------------------------------------- smoke, steam ----------------------------------------------------------------
  // a soft cloud that turns to the eye, as gg_feuer.js has it: one picture, unlit, its colour after the light of the day
  const PUFF = [];
  let PGEO = null,
    PTEX = null;
  function wolke() {
    const n = 96,
      cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const c = cv.getContext('2d'),
      I = c.createImageData(n, n);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const dx = ((x + 0.5) / n) * 2 - 1,
          dy = ((y + 0.5) / n) * 2 - 1,
          r = Math.hypot(dx, dy),
          w =
            0.5 + 0.25 * Math.sin(Math.atan2(dy, dx) * 5 + r * 3) + 0.25 * Math.sin(dx * 9.1 + Math.sin(dy * 6.7) * 2),
          i = (y * n + x) * 4;
        I.data[i] = I.data[i + 1] = I.data[i + 2] = 255;
        I.data[i + 3] = Math.round(255 * Math.min(1, Math.pow(Math.max(0, 1 - r * (0.92 + 0.3 * w)), 1.7) * 1.3));
      }
    c.putImageData(I, 0, 0);
    const x = new THREE.CanvasTexture(cv);
    x.colorSpace = THREE.SRGBColorSpace;
    return x;
  }
  // o: { gross: metres when it is gone, s: seconds, steigt: m/s, farbe, dicht }
  function puff(x, y, z, o = {}) {
    let p = PUFF.find(q => !q.an);
    if (!p) {
      if (PUFF.length >= 34) return;
      PGEO = PGEO || new THREE.PlaneGeometry(1, 1);
      PTEX = PTEX || wolke();
      const m = new THREE.Mesh(PGEO, new THREE.MeshBasicMaterial({ map: PTEX, transparent: true, opacity: 0, depthWrite: false })); // prettier-ignore
      m.renderOrder = 4;
      m.userData.noMerge = true;
      m.name = 'fest wolke';
      p = { m };
      PUFF.push(p);
    }
    Object.assign(p, { an: true, t: 0, s: o.s || 5, gross: o.gross || 0.9, dicht: o.dicht || 0.3, farbe: o.farbe || 0x9a968f, p: [x, y, z], v: [0.16 + (Math.random() - 0.5) * 0.12, (Math.random() - 0.5) * 0.14, o.steigt || 0.5], d: Math.random() * 6.3, w: (Math.random() - 0.5) * 0.6 }); // prettier-ignore
    if (G) G.add(p.m);
    S.puffs++;
  }
  const ROT = new THREE.Quaternion(),
    ZA = new THREE.Vector3(0, 0, 1),
    CO = new THREE.Color();
  function wolken(dt) {
    let an = false;
    const hell = THREE.MathUtils.clamp(0.14 + (sun.visible ? sun.intensity : 0) * 0.26, 0.14, 1);
    for (const p of PUFF) {
      if (!p.an) continue;
      an = true;
      p.t += dt;
      const u = p.t / p.s;
      if (u >= 1) {
        p.an = false;
        p.m.removeFromParent();
        continue;
      }
      for (let k = 0; k < 3; k++) p.p[k] += p.v[k] * dt;
      p.m.position.copy(V(p.p[0], p.p[1], p.p[2]));
      p.d += p.w * dt;
      p.m.quaternion.copy(cam.quaternion).multiply(ROT.setFromAxisAngle(ZA, p.d));
      p.m.scale.setScalar(0.14 + u * p.gross);
      p.m.material.opacity = p.dicht * Math.sin(Math.PI * Math.min(1, u * 1.3));
      p.m.material.color.copy(CO.setHex(p.farbe).multiplyScalar(hell));
    }
    return an;
  }
  // ---------------------------------------------------------------- the garden's one shared lamp, where the small ones are missing ----------------------------------------------------------------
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
  const lampe = (key, an) => {
    if (!REC.some(r => r.key === key)) return;
    try {
      GARTEN.set(key, an, true);
    } catch (e) {}
  };
  // ---------------------------------------------------------------- putting it all out ----------------------------------------------------------------
  let GRILL = null, // { x, y, z, o: the grill, glut, L: [things on it], MW, fl: flames }
    FEUER = null;
  function auf(P1, F1, z) {
    weg();
    nr++;
    P = P1;
    F = F1;
    boden = z;
    S.an = true;
    G = new THREE.Group();
    G.name = 'gartenfest';
    scene.add(G);
    if (P.tisch) {
      const zt = boden(P.tisch.x, P.tisch.y);
      ding('tisch-holz', P.tisch.x, P.tisch.y, zt, P.tisch.az);
      const g = setz(decke(), P.tisch.x, P.tisch.y, zt, P.tisch.az);
      G.add(g);
      TISCH = { g, z: zt, L: [], n: 0, k: 0, kisten: 0, pakete: 0, gaben: 0 };
      const k = amTisch(-0.52, -0.27);
      ding(P.fest === 'wein' || P.fest === 'geburtstag' ? 'kerze' : 'sturmlaterne', k[0], k[1], zt + 0.748, P.tisch.az);
      // the radio: a small wooden box with a cloth front and a dial
      const R = new THREE.Group();
      R.add(netz(bei(new THREE.BoxGeometry(0.2, 0.125, 0.085), 0, 0, 0.0625), mat('radio', { color: 0x7a4a28, roughness: 0.45 }))); // prettier-ignore
      R.add(netz(mergeGeometries([bei(new THREE.BoxGeometry(0.105, 0.09, 0.004), -0.035, 0.043, 0.0625), bei(new THREE.BoxGeometry(0.05, 0.03, 0.004), 0.06, 0.043, 0.09)]), mat('radiotuch', { color: 0xcdb98c, roughness: 0.95 }), false)); // prettier-ignore
      const r = amTisch(0.5, -0.27);
      G.add(setz(R, r[0], r[1], zt + 0.748, P.tisch.az + 12));
      gedeck();
    }
    if (P.grill) {
      const { x, y, az, da } = P.grill,
        zg = boden(x, y),
        k = !!P.grill.kessel;
      GRILL = { x, y, z: zg + (k ? 0.08 : 0.72), kessel: k, o: null, glut: null, L: [], an: false, key: 'glut' };
      if (!da) {
        GRILL.o = setz(DING.neu(k ? 'dreibein' : 'kugelgrill'), x, y, zg, az);
        for (const m of GRILL.o.children)
          if (m.userData.teil === 'glut') m.material = GRILL.glut = plain({ color: 0x24100a, emissive: 0xff5a16, emissiveIntensity: 0, roughness: 1 }); // prettier-ignore
        GRILL.MW = plain({ vertexColors: true, roughness: 0.55, metalness: 0, envMapIntensity: 0.75 });
        G.add(GRILL.o);
      }
    }
    if (P.feuer) {
      const { x, y, da } = P.feuer,
        zf = boden(x, y);
      FEUER = { x, y, z: zf + (da ? 0.1 : 0.22), key: 'feuer', an: false };
      if (!da) {
        FEUER.schale = setz(DING.neu('feuerschale'), x, y, zf, 30);
        for (const m of FEUER.schale.children)
          if (m.userData.teil === 'glut') m.material = FEUER.glut = plain({ color: 0x24100a, emissive: 0xff5a16, emissiveIntensity: 0, roughness: 1 }); // prettier-ignore
        G.add(FEUER.schale);
      }
    }
    if (P.pfosten.length > 1) kette();
    for (const [x, y] of P.laternen || []) ding('sturmlaterne', x, y, boden(x, y), 40);
    if (!schein()) {
      if (P.pfosten.length) {
        const m = P.pfosten.reduce((s, p) => [s[0] + p[0] / P.pfosten.length, s[1] + p[1] / P.pfosten.length], [0, 0]);
        rec('fest:kette', m[0], m[1], boden(m[0], m[1]) + 2.25, 10, 9, 0xffbe78);
      } else if (P.tisch) rec('fest:tisch', P.tisch.x, P.tisch.y, TISCH.z + 1.9, 7, 4, 0xffbe78);
      if (GRILL) rec('fest:grill', GRILL.x, GRILL.y, GRILL.z + 0.5, 3.5, 1.6, 0xff7a34);
      if (FEUER && !P.feuer.da) rec('fest:feuer', FEUER.x, FEUER.y, FEUER.z + 0.6, 9, 9, 0xff8a40);
    }
    S.meshes = 0;
    G.traverse(o => {
      if (o.isMesh) S.meshes++;
    });
    markDirty(true);
  }
  // string, candles, lanterns
  function licht(an) {
    if (!S.an || S.brennt === an) return;
    S.brennt = an;
    kettenlicht(an);
    for (const g of DI) if (g.userData.ding !== 'grill' && g.userData.ding !== 'tisch-holz') GGDINGE.licht(g, an);
    lampe('fest:kette', an);
    lampe('fest:tisch', an);
    markDirty(true);
  }
  // ---- the coals: fire, glow, ash; what lies on them gets brown
  let rauch = 0;
  function kohlen(dt) {
    const K = F.kohle,
      g = GRILL,
      an = K.zust === 'an' || (g.kessel && K.zust === 'glut'), // (under a kettle it burns until the kettle is empty)
      soll = an ? 2.6 : K.zust === 'glut' ? 1.7 : 0;
    g.h = (g.h || 0) + (soll - (g.h || 0)) * Math.min(1, dt * 0.8);
    if (g.glut) g.glut.emissiveIntensity = g.h * (0.86 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 19.1));
    if (g.o) flammen(g, an, g.kessel ? 0.5 : 0.42);
    flackern(g);
    if (!schein()) lampe('fest:grill', g.h > 0.3 && F.min > F.dunkel - 60);
    else if (g.h > 0.3 !== !!g.licht && !an) {
      g.licht = g.h > 0.3;
      helle('grillglut', g.licht ? [{ a: 'hof', p: [g.x, g.y, g.z + 0.1], w: 0.8, h: 0.8, k: 0.3, c: 0xff6a20, fl: 0.2, s: 0.3 }] : null, [{ p: [g.x, g.y, g.z + 0.25], cd: 5, w: 3, gr: 0.2, fl: 0.25, c: 0xff7a34, s: 0.4 }]); // prettier-ignore
    }
    // smoke: thick at the beginning, thin over the embers, more when fat drips
    rauch -= dt;
    if (rauch <= 0 && g.h > 0.25) {
      rauch = an ? 0.16 : F.rost.length ? 0.34 : 1.1;
      puff(g.x + (Math.random() - 0.5) * 0.2, g.y + (Math.random() - 0.5) * 0.2, g.z + 0.18, { gross: an ? 1.3 : 0.85, dicht: an ? 0.34 : F.rost.length ? 0.2 : 0.1, s: an ? 5.5 : 4 }); // prettier-ignore
    }
    // the kettle steams, more and more
    if (g.kessel) {
      g.dampf = (g.dampf || 0) - dt;
      if (g.dampf <= 0 && an && F.topf > 0.12) {
        g.dampf = 1.15 - F.topf * 0.6;
        puff(g.x, g.y, g.z + 0.8, { gross: 0.75, dicht: 0.12 + F.topf * 0.12, s: 3.4, steigt: 0.5, farbe: 0xf1efe9 });
      }
      return;
    }
    // what is on it: ten places side by side
    if (!g.o) return;
    const L = F.rost.concat(Array.from({ length: Math.min(10 - Math.min(10, F.rost.length), F.fertig) }, () => ({ art: 'wurst', fertig: true }))); // prettier-ignore
    const key = L.map(q => q.art[0] + (q.fertig ? 'f' : '')).join('');
    if (g.key2 !== key) {
      g.key2 = key;
      for (const o of g.L) o.removeFromParent();
      g.L = L.slice(0, 16).map((q, i) => {
        const o = DING.neu(q.art),
          s = Math.floor(i / 2),
          r = q.fertig ? 1 : 0;
        for (const m of o.children) {
          m.material = r ? DING.M().matt : g.MW;
          m.castShadow = false;
        }
        if (r) for (const m of o.children) m.material = BRAUN();
        o.position.set((i % 2 ? 0.088 : -0.088) * (s > 4 ? 0.6 : 1), 0.843, -(-0.17 + (s % 6) * 0.068));
        o.rotation.y = (((i * 53) % 20) - 10) * RAD;
        g.o.add(o);
        return o;
      });
    }
    if (F.rost.length) {
      const u = Math.min(1, (F.min - F.rost[0].min) / 11);
      g.MW.color.setHex(0xe0a892).lerp(CO.setHex(0x8a4a20), u);
      // turned over once
      const d = F.rost[0].dreh ? Math.min(1, (F.s - F.rost[0].dreh) / 1.6) : 0;
      g.L.forEach((o, i) => {
        if (i >= F.rost.length) return;
        const v = Math.max(0, Math.min(1, d * 3 - (i / 10) * 2));
        o.rotation.x = v * Math.PI;
        o.position.y = 0.843 + Math.sin(v * Math.PI) * 0.07;
      });
    }
  }
  const BRAUN = () => M.braun || (M.braun = plain({ vertexColors: true, color: 0x8a4a20, roughness: 0.5, envMapIntensity: 0.8 })); // prettier-ignore
  // ---- the fire in the bowl
  let qualm = 0,
    mehr = 0;
  function feuer(dt) {
    const g = FEUER;
    if (P.feuer.da) {
      // the plan's own fire place burns by itself (gg_gaeste.js lights it)
      S.feuer = F.feuerAn;
      return;
    }
    // (higher for a while when somebody has put wood on)
    mehr = Math.max(0, mehr - dt);
    flammen(g, F.feuerAn, mehr > 0 ? 1.35 : 0.95);
    flackern(g);
    g.h = (g.h || 0) + ((F.feuerAn ? 2.2 : 0) - (g.h || 0)) * Math.min(1, dt * 0.35);
    if (g.glut) g.glut.emissiveIntensity = g.h * (0.85 + 0.15 * Math.sin(t * 5.1));
    if (S.feuer !== F.feuerAn) {
      S.feuer = F.feuerAn;
      lampe('fest:feuer', F.feuerAn);
    }
    qualm -= dt;
    if (qualm <= 0 && g.h > 0.3) {
      qualm = F.feuerAn ? 0.75 : 1.5;
      puff(g.x, g.y, g.z + 0.9, { gross: 1.5, dicht: 0.15, s: 6.5, steigt: 0.75 });
    }
  }
  // ---- snow takes the light as the grass under it would (its white is painted as a glow of its own, wetter/wx_boden.js): a warm shimmer on the ground makes up for it
  let GLANZ = null; // [{ m, an(): 0 … 1, h }]
  function schimmer(x, y, r, k, an) {
    const n = 14,
      pos = [],
      col = [],
      ix = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const u = (i / n) * 2 - 1,
          v = (j / n) * 2 - 1,
          d = Math.min(1, Math.hypot(u, v)),
          f = (k * (1 - d) * (1 - d)) / (1 + 2.2 * d * d);
        pos.push(x + u * r, boden(x + u * r, y + v * r) + 0.035, -(y + v * r));
        col.push(f, f * 0.66, f * 0.36);
        if (i < n && j < n) {
          const a = j * (n + 1) + i;
          ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); // prettier-ignore
    m.name = 'fest schnee';
    m.userData.noMerge = true;
    m.renderOrder = 2;
    m.visible = false;
    G.add(m);
    GLANZ.push({ m, an, h: 0 });
  }
  function schnee(dt) {
    if (!GLANZ) {
      if (!S.brennt && !F.feuerAn) return;
      GLANZ = [];
      let da = 0;
      try {
        da = window.WETTER.state().snowCover;
      } catch (e) {}
      if (!(da > 0.3)) return;
      if (P.feuer) schimmer(P.feuer.x, P.feuer.y, 6.5, 0.6, () => (F.feuerAn ? 0.86 + 0.09 * Math.sin(t * 8.3) + 0.05 * Math.sin(t * 21.7) : 0)); // prettier-ignore
      const Q = P.pfosten;
      if (Q.length > 1) {
        const m = [0, 1].map(k => Q.reduce((q, p) => q + p[k], 0) / Q.length);
        schimmer(m[0], m[1], 3 + Math.max(...Q.map(p => Math.hypot(p[0] - m[0], p[1] - m[1]))), 0.24, () => +S.brennt); // prettier-ignore
      }
    }
    for (const q of GLANZ) {
      q.h += (q.an() - q.h) * Math.min(1, dt * 5);
      q.m.visible = q.h > 0.01;
      q.m.material.color.setScalar(q.h);
    }
  }
  function takt(dt) {
    if (!S.an || !F) return;
    t += dt;
    if (F.D.winter) schnee(dt);
    gedeck();
    if (GRILL) kohlen(dt);
    if (FEUER) feuer(dt);
    // the pot steams in the cold
    if (F.D.winter && TISCH) {
      TISCH.dampf = (TISCH.dampf || 0) - dt;
      if (TISCH.dampf <= 0) {
        TISCH.dampf = 0.5;
        const q = TISCH.L.find(e => e.was === 'kessel');
        if (q) {
          const w = amTisch(q.o.position.x, -q.o.position.z);
          puff(w[0], w[1], TISCH.z + H + 0.2, { gross: 0.45, dicht: 0.34, s: 2.6, steigt: 0.4, farbe: 0xf4f4f2 });
        }
      }
    }
    wolken(dt);
    if (GARTEN.flicker && !schein()) {
      const f = 0.82 + 0.12 * Math.sin(t * 9.1) + 0.06 * Math.sin(t * 23.7);
      if (GRILL && GRILL.h > 0.3) GARTEN.flicker('fest:grill', f);
      if (S.feuer && !P.feuer.da) GARTEN.flicker('fest:feuer', f);
    }
  }
  function weg() {
    nr++;
    if (S.brennt) licht(false);
    for (const k of [...KEYS]) helle(k, null);
    for (const r of REC) {
      lampe(r.key, false);
      const i = GLAMPS.indexOf(r);
      if (i >= 0) GLAMPS.splice(i, 1);
    }
    REC = [];
    for (const g of DI) GGDINGE.weg(g);
    DI = [];
    for (const p of PUFF) {
      p.m.removeFromParent();
      p.m.material.dispose();
    }
    PUFF.length = 0;
    for (const q of [GRILL, FEUER]) {
      if (!q) continue;
      if (q.glut) q.glut.dispose();
      if (q.MW) q.MW.dispose();
    }
    if (G) {
      const eigen = new Set();
      G.traverse(o => {
        // (the shapes of gg_gaeste_dinge.js are shared and given back there)
        let e = o;
        while (e && !(e.userData && e.userData.ding)) e = e.parent;
        if (o.isMesh && !e && o.geometry !== FGEO && o.geometry !== SGEO) eigen.add(o.geometry);
      });
      for (const g of eigen) g.dispose();
      scene.remove(G);
      G = null;
    }
    if (BIRNE) BIRNE.dispose();
    for (const q of GLANZ || []) q.m.material.dispose();
    BIRNE = GLANZ = null;
    BIRNEN = [];
    TISCH = GRILL = FEUER = P = F = null;
    S.an = S.brennt = S.feuer = false;
    S.meshes = S.tisch = 0;
    markDirty(true);
  }
  return {
    S,
    auf,
    licht,
    takt,
    puff,
    funken: s => (mehr = Math.max(mehr, s)),
    helle,
    schein,
    weg,
    amTisch: (x, y) => (P && P.tisch ? amTisch(x, y) : null),
  };
})();
window.GGGASTIM = GGGASTIM;
