// ===================== natur-verweilen: lying in the hammock (GGMATTE) =====================
// The hammock in its stand (gg/gg_dinge_daten.js 'haengematte') becomes a real one while somebody lies in it: the cloth, the spreader bars and the ropes
// of the thing are hidden, the same parts stand here as one group that swings about the two hooks – as a pendulum of a body's weight does, 2π·√(L/g),
// dying away slowly, set going again with a nudge of the foot. The cloth sinks under the body and curls up beside it (GGVREIN.form), one sees one's own
// shirt, trousers and feet (GGKOERPER), the ropes creak at the turning points while it swings wide.
// Six draw calls instead of the thing's four, no new light, no new shader program: the linen of the page tinted, plain materials with a picture.
// Built when first needed (vorbereiten: when a hammock stands near), everything gone when one gets up.
import * as THREE from 'three';
import { ANISO, markDirty, patchSV, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { sun, sunDir } from '../garden/env.js';
import { warmUp } from '../render/render.js';
import { audio } from '../audio/audio.js';
import { GGVREIN } from './gg_verweilen_rein.js';
import { GGKOERPER } from './gg_verweilen_koerper.js';
import { GGVTON } from './gg_verweilen_ton.js';
import { GGINNEN } from './gg_innen.js';
export const GGMATTE = (() => {
  const V = GGVREIN,
    K = GGKOERPER,
    NU = 57,
    NV = 43,
    S = { gebaut: 0, ms: 0, an: false, stups: 0, knarz: 0 };
  // the middle of a lying person: 0.80 m above the ground, the hooks at 1.139 m
  let PEND = V.pendel({ H: V.HAKEN.z, z: 0.8, k: 0.13 });
  const STAND = PEND.T;
  let T = null; // what is built once: { g, schwing, tuch, seile, leib, stangen }
  const Z = {
    an: false,
    id: 0,
    i: 0,
    ding: null,
    weg: [],
    last: 0,
    s: { w: 0, v: 0 },
    ruhig: true,
    seite: 1,
    H: V.HAKEN.z, // the height of the line it swings about: the hooks of the stand, or where the ropes hold at two trees
    baum: null, // … then { H, netz } (gg/gg_verweilen_baum.js)
    vor: 0,
    klangT: 0,
  };
  // ---------------- pictures ----------------
  const bildAus = (w, h, f) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    f(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = ANISO;
    return t;
  };
  // the cloth from near: the stripes of the thing (gg/gg_dinge.js 'streifen'), woven – threads up and down, a little uneven, the light ones worn
  function gewebe() {
    const F = [
        [47, 79, 115],
        [233, 224, 204],
        [201, 147, 46],
        [233, 224, 204],
        [165, 64, 47],
        [233, 224, 204],
      ],
      B = [0.2, 0.08, 0.07, 0.08, 0.06, 0.08];
    const t = bildAus(256, 512, (q, w, h) => {
      const im = q.createImageData(w, h);
      let a = 7;
      const z = () => (a = (a * 16807) % 2147483647) / 2147483647,
        faden = Float32Array.from({ length: h }, () => z() - 0.5),
        kette = Float32Array.from({ length: w }, () => z() - 0.5);
      for (let j = 0; j < h; j++) {
        // 0.57 m of the cloth's width on the picture's height
        let s = (j / h) * 0.57,
          k = 0;
        while (k < 5 && s > B[k]) s -= B[k++];
        const rand = Math.min(s, B[k] - s) < 0.0016 ? 0.86 : 1;
        for (let i = 0; i < w; i++) {
          const oben = (i + j) % 4 < 2,
            v = rand * (0.9 + (oben ? 0.09 : -0.05) + faden[j] * 0.09 + kette[i] * 0.07 + (z() - 0.5) * 0.07),
            n = (j * w + i) * 4;
          for (let c = 0; c < 3; c++) im.data[n + c] = Math.max(0, Math.min(255, F[k][c] * v));
          im.data[n + 3] = 255;
        }
      }
      q.putImageData(im, 0, 0);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / 0.285, 1 / 0.57);
    return t;
  }
  // the ramp of the skin (GGKOERPER.TON), then rope, steel, horn button – each a field of the picture
  const FELD = { seil: 0.6, stahl: 0.75, knopf: 0.9 };
  const rampeMalen = (q, w, h) => {
      const g = q.createLinearGradient(0, 0, w, 0);
      for (const [a, c] of [
        [0, '#e2b498'],
        [0.08, '#dfae90'],
        [0.35, '#cd9474'],
        [0.62, '#bd7a5e'],
        [0.8, '#c4866b'],
        [0.9, '#dfb4a2'],
        [1, '#e6c1b1'],
      ])
        g.addColorStop(a, c);
      q.fillStyle = g;
      q.fillRect(0, 0, w, h * 0.5);
      for (const [y, c] of [
        [FELD.seil, '#c2a673'],
        [FELD.stahl, '#5b5c5c'],
        [FELD.knopf, '#8d7a5c'],
      ]) {
        q.fillStyle = c;
        q.fillRect(0, (y - 0.075) * h, w, 0.15 * h);
      }
    },
    rampe = () => bildAus(128, 32, rampeMalen);
  // skin, rope, steel, horn: one material with this picture
  let BUNT = null;
  const stoffBunt = () => BUNT || (BUNT = plain({ map: rampe(), roughness: 0.62 }));
  // the page's linen in another colour: the same shader program
  function leinen(farbe, rauh = 1) {
    const m = MAT.linen.clone();
    delete m.userData.svPatched;
    patchSV(m);
    m.color.set(farbe);
    m.roughness = rauh;
    return m;
  }
  // site frame (x along, y left, z up) → three (x, z, −y)
  function geo(n) {
    const g = new THREE.BufferGeometry(),
      d = a => {
        const o = new Float32Array(a.length);
        for (let i = 0; i < a.length; i += 3) {
          o[i] = a[i];
          o[i + 1] = a[i + 2];
          o[i + 2] = -a[i + 1];
        }
        return o;
      };
    g.setAttribute('position', new THREE.BufferAttribute(d(n.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(d(n.nor), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(n.uv.slice(), 2));
    g.setIndex(new THREE.BufferAttribute(Uint32Array.from(n.idx), 1));
    return g;
  }
  const feldUv = (n, v) => {
    for (let i = 0; i < n.uv.length; i += 2) {
      n.uv[i] = 0.5;
      n.uv[i + 1] = 1 - v;
    }
    return n;
  };
  // ---------------- ropes, rings, links for a load ----------------
  function seilNetz(last) {
    const P = V.stange(last),
      L = [],
      ring = (c, r, d) => {
        const R = [];
        for (let i = 0; i <= 14; i++) {
          const a = (i / 14) * 2 * Math.PI;
          R.push({ p: [c[0] + Math.cos(a) * r, c[1], c[2] + Math.sin(a) * r], a: d, b: d, u: i / 14 });
        }
        return feldUv(K.rohr(R, [0, 1, 0], { seg: 6 }), FELD.stahl);
      },
      strang = (a, b, d, durch, v) =>
        feldUv(
          K.rohr(
            [0, 0.5, 1].map(k => ({
              p: [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k - (i === 2 ? durch * 4 * k * (1 - k) : 0)),
              a: d,
              b: d,
              u: k,
            })),
            [0, 1, 0.01],
            { seg: 5 }
          ),
          v
        );
    for (const s of [-1, 1]) {
      const [kx, kz] = [V.HAKEN.x * s, V.HAKEN.z];
      L.push(ring([kx, 0, kz], 0.024, 0.0045), ring([P.rx * s, 0, P.rz], 0.03, 0.005));
      // the link into the hook
      L.push(strang([P.rx * s + s * 0.026, 0, P.rz + 0.008], [kx - s * 0.02, 0, kz - 0.012], 0.004, 0, FELD.stahl));
      for (let i = 0; i < 9; i++) {
        const q = -1 + i / 4,
          k = V.form(s, q * 0.94, last);
        L.push(strang([k[0], k[1], P.z], [P.rx * s - s * 0.028, 0, P.rz], 0.0031, 0.004 * (1 - last), FELD.seil));
      }
    }
    return K.zusammen(L);
  }
  // ---------------- built once ----------------
  function baue() {
    if (T) return T;
    const t0 = performance.now(),
      g = new THREE.Group(),
      schwing = new THREE.Group(),
      H = V.HAKEN.z,
      mesh = (ge, mt, name) => {
        const m = new THREE.Mesh(ge, mt);
        m.castShadow = m.receiveShadow = true;
        m.userData.noMerge = true;
        m.name = 'matte:' + name;
        m.position.y = -H;
        schwing.add(m);
        return m;
      };
    g.name = 'natur-verweilen:matte';
    schwing.position.y = H;
    g.add(schwing);
    // the cloth: its places follow the load, everything else about it stays
    const n = {
      pos: new Float32Array(NU * NV * 3),
      nor: new Float32Array(NU * NV * 3),
      uv: new Float32Array(NU * NV * 2),
      idx: [],
    };
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        n.uv[(j * NU + i) * 2] = (i / (NU - 1)) * 2.12;
        n.uv[(j * NU + i) * 2 + 1] = (j / (NV - 1)) * 0.94;
        if (i && j) {
          const a = (j - 1) * NU + i - 1;
          n.idx.push(a, a + 1, a + NU, a + 1, a + NU + 1, a + NU);
        }
      }
    const bild = gewebe(),
      tuch = mesh(
        geo(n),
        // (its own picture glows as well: the sun through the cloth – durchschein; the one new shader program here, compiled at once)
        plain({
          map: bild,
          emissiveMap: bild,
          emissive: 0xffffff,
          emissiveIntensity: 0,
          roughness: 0.92,
          side: THREE.DoubleSide,
        }),
        'tuch'
      ),
      L = K.liegend(),
      bunt = stoffBunt(),
      // skin and buttons in one mesh
      kn = L.knoepfe.map(({ p, n: nn }) => {
        const a = [0, 0.0016, 0.0032].map((h, k) => ({
          p: [0, 1, 2].map(i => p[i] + nn[i] * h),
          a: [0.0056, 0.0062, 0.0001][k],
          b: [0.0056, 0.0062, 0.0001][k],
          u: k / 2,
        }));
        return feldUv(K.rohr(a, [1, 0, 0], { seg: 10 }), FELD.knopf);
      }),
      hv = K.zusammen([L.haut]);
    // the ramp lies in the upper half of the picture
    for (let i = 1; i < hv.uv.length; i += 2) hv.uv[i] = 0.75;
    // feet, buttons and, last, the arm: it is left out while the hands hold the book (arm)
    const kz = K.zusammen(kn),
      nF = L.ohneArm.haut,
      alles = K.zusammen([hv, kz]);
    alles.idx = Uint32Array.from([
      ...alles.idx.slice(0, nF),
      ...alles.idx.slice(hv.idx.length),
      ...alles.idx.slice(nF, hv.idx.length),
    ]);
    const haut = mesh(geo(alles), bunt, 'haut'),
      hemd = mesh(geo(L.hemd), leinen(0xa6c6eb), 'hemd'),
      hose = mesh(geo(L.hose), leinen(0xd4c8ae), 'hose'),
      seile = mesh(new THREE.BufferGeometry(), bunt, 'seile'),
      stange = new THREE.CylinderGeometry(0.015, 0.015, 0.96, 10);
    stange.rotateX(Math.PI / 2);
    const stangen = [-1, 1].map(s => {
      const m = mesh(stange, MAT.oak, 'stange');
      m.userData.s = s;
      return m;
    });
    T = { g, schwing, tuch, seile, haut, hemd, hose, stangen, last: -1, ohneArm: [nF + kz.idx.length, L.ohneArm.hemd] };
    S.gebaut++;
    S.ms = Math.round(performance.now() - t0);
    lastSetzen(1);
    lastSetzen(0);
    warmUp(tuch);
    return T;
  }
  // the sun shines through thin cotton: the side between it and oneself glows in the colours of its stripes (less in the shade of a crown)
  let schatten = 1,
    lichtT = 9;
  function durchschein() {
    if (!T || !Z.ding || !Z.ding.g) return;
    const e = Z.ding.g.matrixWorld.elements,
      quer = Math.abs(e[8] * sunDir.x + e[10] * sunDir.z),
      hoch = V.glatt(V.clamp(sunDir.y / 0.16, 0, 1)),
      k = sun.intensity * 0.085 * (0.3 + 0.7 * quer) * hoch * schatten,
      m = T.tuch.material;
    if (Math.abs(k - m.emissiveIntensity) < 0.004) return;
    m.emissiveIntensity = k;
    m.emissive.copy(sun.color);
    markDirty();
  }
  function lastSetzen(k) {
    if (!T || Math.abs(T.last - k) < 1e-4) return;
    T.last = k;
    const ge = T.tuch.geometry,
      p = ge.attributes.position;
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const [x, y, z] = V.form(-1 + (2 * i) / (NU - 1), -1 + (2 * j) / (NV - 1), k);
        // the cords pull the ends into small scallops; from there long soft creases run along the cloth and lose themselves beside the body
        const t = -1 + (2 * i) / (NU - 1),
          q = -1 + (2 * j) / (NV - 1),
          ende = Math.pow(Math.abs(t), 6),
          falte = 1 - Math.pow(Math.abs(Math.sin(q * 14.5 + Math.sin(t * 2.1 + q * 3) * 0.7)), 0.7),
          neben = V.glatt(V.clamp((Math.abs(q) - 0.24) / 0.3, 0, 1)),
          welle =
            Math.sin(q * 25.1) * 0.0045 * ende +
            falte * 0.0085 * (0.3 + 0.7 * k) * (1 - ende) * neben * (0.6 + 0.4 * Math.sin(t * 5 + q * 9));
        p.setXYZ(j * NU + i, x, z + welle, -y);
      }
    p.needsUpdate = true;
    ge.computeVertexNormals();
    ge.computeBoundingSphere();
    const P = V.stange(k);
    for (const m of T.stangen) m.position.set(P.x * m.userData.s, P.z - Z.H, 0);
    const alt = T.seile.geometry;
    T.seile.geometry = geo(Z.baum ? K.zusammen([seilNetz(k), Z.baum.netz]) : seilNetz(k));
    T.seile.geometry.computeBoundingSphere();
    alt.dispose();
  }
  // ---------------- lying down ----------------
  const ding = (id, i) => GGINNEN.dinge(id).find(q => q.i === i) || null;
  // hammock frame → site
  const _v = new THREE.Vector3(),
    _m = new THREE.Matrix4();
  function welt(p, mitSchwung = true) {
    if (!Z.ding || !Z.ding.g) return null;
    Z.ding.g.updateWorldMatrix(true, false);
    const c = mitSchwung ? Math.cos(Z.s.w) : 1,
      s = mitSchwung ? Math.sin(Z.s.w) : 0,
      H = Z.H,
      // the pendulum about the line between the hooks: what hangs swings to +y for w > 0
      y = p[1] * c - (p[2] - H) * s,
      z = H + (p[2] - H) * c + p[1] * s;
    _v.set(p[0], z, -y).applyMatrix4(Z.ding.g.matrixWorld);
    return [_v.x, -_v.z, _v.y];
  }
  // which way one looks along the hammock (degrees), from the thing's own direction
  function gier() {
    _m.copy(Z.ding.g.matrixWorld);
    const e = _m.elements;
    return (Math.atan2(e[0], -e[2]) * 180) / Math.PI;
  }
  // take the thing over: { auge, yaw, rand } in the site, or null when it is not there (still loading, not a hammock)
  function legen(id, i, von) {
    const d = ding(id, i);
    if (!d || !d.g || d.e.d !== 'haengematte') return null;
    baue();
    Object.assign(Z, { an: true, id, i, ding: d, s: { w: 0, v: 0 }, last: 0, vor: 0, ruhig: false, klangT: 0 });
    // all that hangs of the thing gives way – the stand (it reaches the ground) stays
    Z.weg = [];
    d.g.traverse(m => {
      if (!m.isMesh || m === d.g || m.userData.vwBleibt) return;
      m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox.min.y + m.position.y > 0.2) Z.weg.push([m, m.visible]);
    });
    for (const [m] of Z.weg) m.visible = false;
    d.g.add(T.g);
    // between two trees it hangs higher: a longer pendulum, a slower swing
    Z.baum = d.g.userData.vwBaum || null;
    Z.H = Z.baum ? Z.baum.H : V.HAKEN.z;
    PEND = V.pendel({ H: Z.H, z: 0.8, k: 0.13 });
    T.schwing.position.y = Z.H;
    T.schwing.rotation.x = 0;
    for (const m of T.schwing.children) m.position.y = -Z.H;
    T.last = -1;
    lastSetzen(0);
    leib(false);
    lichtT = 9;
    S.an = true;
    // from which side one gets in
    if (von) {
      _v.set(von[0], 0, -von[1]);
      d.g.updateWorldMatrix(true, false);
      _v.applyMatrix4(_m.copy(d.g.matrixWorld).invert());
      Z.seite = -_v.z >= 0 ? 1 : -1;
    }
    markDirty(true);
    const auge = K.LAGE.auge;
    return { auge: welt(auge, false), yaw: gier(), rand: welt([-0.28, Z.seite * 0.5, 1.2], false) };
  }
  function leib(an) {
    if (T) T.haut.visible = T.hemd.visible = T.hose.visible = an;
  }
  // a longer pendulum gets the smaller push: it swings as wide as the one in the stand, about ten degrees
  const ruck = () => STAND / PEND.T;
  // how far one has got in: k 0 (beside it) … 1 (lying)
  function hinein(k) {
    if (!Z.an) return;
    const l = V.glatt((k - 0.3) / 0.55);
    lastSetzen(Math.round(l * 60) / 60);
    leib(k > 0.72);
    // one's weight comes from one side: that sets it swinging
    if (k > 0.45 && !Z.vor) {
      Z.vor = 1;
      Z.s.v += Z.seite * -0.85 * ruck();
      ton('tuch', 0.5);
      wach();
    }
  }
  function stups(st = 1) {
    if (!Z.an) return false;
    // pushed in the direction it is already going – against it one would stop it
    const r = Math.abs(Z.s.v) > 0.05 ? Math.sign(Z.s.v) : Math.sign(Z.s.w || 1) * -1;
    if (V.weite(Z.s, PEND) > 0.4) return false;
    Z.s.v += r * 0.8 * st * ruck();
    S.stups++;
    ton('stups', 0.35);
    wach();
    return true;
  }
  const wach = () => {
    Z.ruhig = false;
  };
  function ton(art, vol) {
    if (!audio.ready || !audio.ready()) return;
    const A = audio.raw(),
      x = GGVTON.rechne(art, Math.floor(Math.random() * 9)),
      w = welt([0, 0, 1]);
    if (!A || !x || !w) return;
    const b = A.ctx.createBuffer(1, x.length, GGVTON.SR);
    b.copyToChannel(x, 0);
    audio.at(null, w[0], w[1], { buf: b, vol, ref: 6, rate: 0.94 + Math.random() * 0.12 });
  }
  // one step: true while something moved
  function takt(dt) {
    if (!Z.an || !T) return false;
    if (!Z.ding.g || !Z.ding.g.parent) return void auf() || false;
    lichtT += dt;
    if (lichtT > 0.5) {
      lichtT = 0;
      durchschein();
    }
    if (Z.ruhig) return false;
    const v0 = Z.s.v;
    V.schwing(Z.s, dt, PEND);
    T.schwing.rotation.x = Z.s.w;
    const w = V.weite(Z.s, PEND);
    Z.klangT -= dt;
    // at the turning points of a wide swing the ropes creak
    if (v0 * Z.s.v < 0 && w > 0.045 && Z.klangT <= 0 && Math.random() < 0.72) {
      Z.klangT = 0.9;
      S.knarz++;
      ton('knarz', Math.min(0.5, 0.1 + w * 1.4));
    }
    if (w < 0.0012 && Math.abs(Z.s.v) < 0.004) {
      Z.s.w = Z.s.v = 0;
      T.schwing.rotation.x = 0;
      Z.ruhig = true;
      markDirty(true);
      return true;
    }
    markDirty();
    return true;
  }
  function auf() {
    if (!Z.an) return;
    Z.an = false;
    S.an = false;
    if (T && T.g.parent) T.g.parent.remove(T.g);
    for (const [m, v] of Z.weg) m.visible = v;
    Z.weg = [];
    Z.ding = null;
    markDirty(true);
  }
  // the right arm on the belly – not while both hands hold something (gg/gg_buch.js)
  function arm(da) {
    if (!T) return;
    T.haut.geometry.setDrawRange(0, da ? Infinity : T.ohneArm[0]);
    T.hemd.geometry.setDrawRange(0, da ? Infinity : T.ohneArm[1]);
    markDirty(true);
  }
  return {
    S,
    get PEND() {
      return PEND;
    },
    Z,
    KIT: { geo, feldUv, FELD, stoffBunt }, // for gg/gg_verweilen_baum.js
    baue,
    arm,
    // under a crown (0 … 1: how much of the sun comes through)
    set schatten(v) {
      schatten = v;
    },
    rampeMalen,
    legen,
    hinein,
    stups,
    takt,
    auf,
    welt,
    get an() {
      return Z.an;
    },
    get winkel() {
      return Z.s.w;
    },
    auge: () => welt(K.LAGE.auge),
    weite: () => V.weite(Z.s, PEND),
  };
})();
window.GGMATTE = GGMATTE;
