// ===================== feat/garten-modelle: the things of the garden mode's library (GGDINGE) =====================
// Furniture and small things to furnish the planned buildings and the garden with (stage C of „Garten gestalten“): each a free glTF
// model (CC0, loaded when first used through core/assets.js loadModel) or a thing built here from the parts its data describes
// (GGDATEN.teile – merged by material: the page's photo materials, a few pictures drawn here, the plain colours in the garden kit's
// palette, so that a built thing is two to six meshes and needs no shader program of its own). GGDINGE.bau(id, cb) hands out a
// THREE.Group in metres with the origin at the base centre and the front to +y (the frame of a building in gbau/gb_bau.js; three: X = x,
// Y = up, Z = −y) – place it like a building: group.position.copy(V(x, y, z)); group.rotation.y = (-(az - 90) * Math.PI) / 180.
// Nothing happens before the first bau(): no fetch, no geometry. A thing is made once (the prototype) and every bau() gets a copy that
// shares its geometry and materials – nothing to dispose per copy but a lamp's own glowing material (GGDINGE.weg does it).
// Data: gg/gg_dinge_daten.js. Sources and licences of the models: viz3/extra/garten-modelle/QUELLEN.md.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ANISO, loadModel, markDirty, MODELS, patchSV, pbrMat, plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { KM, PAL } from '../garden/garten_kit.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGBILDER } from './gg_dinge_bilder.js'; // natur-aussen
import { GGSCHEIN } from './gg_dinge_schein.js'; // natur-aussen: flames that move, halos, sparks – and the lamps that light what is near
import { INNENBILD, INNENMAT, INNENWELT } from './gg_dinge_innen_bild.js'; // natur-innen
import { GGTON } from './gg_dinge_ton.js'; // planer „Ideen“: cloth and timber of one thing in the colours of a picture

export const GGDINGE = (() => {
  const D = GGDATEN,
    rad = d => (d * Math.PI) / 180;
  const S = { geladen: 0, gebaut: 0, kopien: 0, fehlt: 0 }; // counted for the tests and the feature doc
  const PROTO = new Map(); // id → { g: Group | null, wait: [cb] | null, tris, tex }
  // ---- a model or a built group into the thing's frame: turned, scaled, leaning, the base centre (or the top, for a hanging thing) at
  // the origin; its meshes directly in the group ----
  // v25-fluss: a model's geometry as plain numbers of its own (the files pack them: small whole numbers, one behind the other)
  function einfach(g) {
    const klar = a => !a.isInterleavedBufferAttribute && a.array instanceof Float32Array && !a.normalized;
    if (Object.values(g.attributes).every(klar)) return g;
    const n = g.clone();
    for (const [name, a] of Object.entries(g.attributes)) {
      if (klar(a)) continue;
      const f = new Float32Array(a.count * a.itemSize);
      for (let i = 0; i < a.count; i++)
        for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a.getComponent(i, k);
      n.setAttribute(name, new THREE.BufferAttribute(f, a.itemSize));
    }
    return n;
  }
  function stelle(d, inner) {
    const dreh = new THREE.Group(),
      lehn = new THREE.Group(),
      g = new THREE.Group();
    dreh.add(inner);
    dreh.rotation.y = rad(d.modell ? (d.dreh ?? 180) : 0);
    dreh.scale.setScalar(d.skal || 1);
    lehn.add(dreh);
    if (d.lehnt) lehn.rotation.x = rad(d.lehnt);
    g.add(lehn);
    g.updateMatrixWorld(true);
    // the bounds of what is always there (a built thing's flames stand above its bowl)
    const box = new THREE.Box3(),
      v = new THREE.Vector3();
    lehn.traverse(o => {
      if (!o.isMesh || o.userData.flamme) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld));
    });
    lehn.position.set(-(box.min.x + box.max.x) / 2, d.decke ? -box.max.y : -box.min.y, -(box.min.z + box.max.z) / 2);
    g.updateMatrixWorld(true);
    const meshes = [];
    g.traverse(o => {
      if (o.isMesh) meshes.push(o);
    });
    for (const m of meshes) g.attach(m);
    // natur-aussen: what of it burns or shines, in the frame of the group (site axes)
    const LI = lichter(d, inner, new THREE.Matrix4().copy(g.matrixWorld).invert().multiply(inner.matrixWorld));
    g.remove(lehn);
    const sz = box.getSize(new THREE.Vector3()),
      big = Math.max(sz.x, sz.y, sz.z) >= 0.3;
    let tris = 0;
    const tex = new Set();
    for (const m of meshes) {
      m.castShadow = big && !m.userData.flamme && !m.userData.hauch;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      m.userData.ding = d.id;
      // v25-fluss: as plain numbers – then the things standing in the garden can be drawn together (gbau/gb_buendel.js)
      if (d.modell && !Array.isArray(m.material)) m.geometry = einfach(m.geometry);
      const ge = m.geometry;
      tris += (ge.index ? ge.index.count : ge.attributes.position.count) / 3;
      for (const mt of Array.isArray(m.material) ? m.material : [m.material]) {
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'])
          if (mt[k]) tex.add(mt[k].uuid);
        const nm = mt.name || '';
        // a lamp: what is only there while it burns (data: flamme – part of a material's name) and what glows (data: leucht, or a
        // material that glows by itself). The glowing part gets a material of its own, dark until the lamp is switched on
        // (a built thing's flames and glowing parts are marked already)
        if (m.userData.flamme || m.userData.leucht) continue;
        // (data: schirm – which of the model's meshes is the milky glass round the bulb: it shines too, softly)
        if (d.schirm === meshes.indexOf(m) && !Array.isArray(m.material) && mt.emissive) {
          m.userData.leucht = true;
          m.userData.kraft = 0.42;
          m.material = dunkel(mt);
          continue;
        }
        if (d.flamme && nm.includes(d.flamme)) {
          m.userData.flamme = true;
          m.visible = false;
          m.castShadow = false;
        } else if (!Array.isArray(m.material) && mt.emissive && ((d.leucht && nm.includes(d.leucht)) || glows(mt))) {
          m.userData.leucht = true;
          m.material = dunkel(mt);
        }
      }
    }
    g.name = 'ding:' + d.id;
    g.userData.ding = d.id;
    g.userData.mass = [+sz.x.toFixed(3), +sz.y.toFixed(3), +sz.z.toFixed(3)];
    const leuchtet = !!LI || meshes.some(m => m.userData.flamme || m.userData.leucht);
    return { g, tris: Math.round(tris), tex: tex.size, meshes: meshes.length, leuchtet, LI };
  }
  const glows = mt => !!mt.emissiveMap || (mt.emissive.getHex() !== 0 && mt.emissiveIntensity > 0);
  // natur-aussen: the lights of a thing – its flames, halos and sparks (GGSCHEIN draws them) and the lamps that light what stands around it (GGABEND) –
  // from the parts its data describes (K.lohe, K.hof, K.funken, K.lampe) or, for a model, from its wick or its use as a lamp. A: from the frame of the
  // parts to that of the finished group. null: it never shines
  const LICHTTEIL = new Set(['lohe', 'hof', 'lache', 'funken', 'lampe']);
  function lichter(d, inner, A) {
    const T = inner.userData.licht || [],
      punkte = [],
      lampen = [],
      v = new THREE.Vector3(),
      ort = c => {
        v.set(c[0], c[2], -c[1]).applyMatrix4(A);
        return [v.x, -v.z, v.y];
      },
      N = d.nutzen || [],
      nl = N.find(n => n.art === 'licht'),
      nf = N.find(n => n.art === 'feuer');
    let k = 0;
    const s = () => +((k++ * 0.61803 + d.id.length * 0.0937 + 0.13) % 1).toFixed(4),
      kerze = (c, r, h) => {
        punkte.push({ a: 'kerze', p: ort(c), w: 5 * r, h: h * 1.13, k: 1, fl: 0.12, s: s() });
      },
      feuer = (c, r, h) => {
        // sheets one behind the other, the big one in the middle – from every side they lie across each other
        for (const [dx, dz, g] of [
          [0, 0.02, 1],
          [0.34, 0, 0.76],
          [0.36, 0, 0.7],
          [0.12, 0, 0.53],
        ]) {
          const a = k * 2.4 + 0.6;
          punkte.push({
            a: 'feuer',
            p: ort([c[0] + Math.cos(a) * dx * r, c[1] + Math.sin(a) * dx * r, c[2] + dz * h]),
            w: 2.9 * r * g,
            h: 1.2 * h * g,
            k: 1,
            fl: 0.16,
            s: s(),
          });
        }
      };
    for (const p of T) {
      if (p.t === 'lohe') {
        const gross = p.r > 0.02;
        (gross ? feuer : kerze)(p.c, p.r, p.h);
        lampen.push(
          gross
            ? {
                p: ort([p.c[0], p.c[1], p.c[2] + p.h * 0.42]),
                cd: 34 * Math.pow((p.r * p.h) / 0.315, 0.48),
                w: 3.8 + 18 * p.r,
                gr: p.r + 0.2,
                fl: 0.55,
                c: 0xff9f4a,
                s: s(),
              }
            : {
                p: ort([p.c[0], p.c[1], p.c[2] + p.h * 0.6]),
                cd: 1.05,
                w: 2.5,
                gr: 0.09,
                fl: 0.32,
                c: 0xff9c48,
                s: s(),
              }
        );
      } else if (p.t === 'hof') {
        const o = ort(p.c);
        punkte.push({
          a: 'hof',
          p: o,
          w: p.s,
          h: p.s,
          k: p.k ?? 1,
          c: p.farbe ?? (p.rot ? 0xff7a30 : 0xffb468),
          fl: p.fl ?? (p.rot ? 0.3 : 0),
          b: p.b ?? Math.max(0, o[2]), // natur-innen: b – what hangs from the rafters or on a wall has no ground under it

          s: s(),
          vor: p.vor,
        });
        if (!p.stumm)
          lampen.push({
            p: o,
            cd: 4 * p.s,
            w: 2.2 + 2.6 * Math.min(1.2, p.s),
            gr: 0.06 + p.s * 0.12,
            fl: 0,
            c: p.farbe ?? 0xffb264,
            s: s(),
            hof: true,
          });
      } else if (p.t === 'funken')
        for (let i = 0; i < p.n; i++) {
          const a = i * 2.4,
            q = p.r * Math.sqrt((i + 0.5) / p.n);
          punkte.push({
            a: 'funke',
            p: ort([p.c[0] + Math.cos(a) * q, p.c[1] + Math.sin(a) * q, p.c[2]]),
            w: 0.012,
            h: 0.012,
            k: 1,
            fl: 0,
            s: +(s() + i).toFixed(3),
          });
        }
      else if (p.t === 'lampe')
        lampen.push({
          p: ort(p.c),
          cd: p.cd,
          w: p.weite,
          gr: p.gr ?? 0.1,
          fl: p.fl ?? 0,
          c: p.farbe ?? 0xffb264,
          s: s(),
          fest: true,
        });
    }
    // an open fire smokes: one plume over its largest flame (an oven keeps its smoke: rauch: false)
    const gf = T.filter(p => p.t === 'lohe' && p.r >= 0.06 && p.rauch !== false).sort((a, b) => b.r - a.r)[0];
    if (gf)
      punkte.push({
        a: 'rauch',
        p: ort([gf.c[0], gf.c[1], gf.c[2] + gf.h * 0.6]),
        w: 0.8 + 3.4 * gf.r,
        h: 2.4 + 5 * gf.r,
        k: Math.min(1, 0.45 + 3 * gf.r),
        fl: 0,
        s: s(),
      });
    // a model: the flame at its wick; a lamp of glass
    if (d.docht) {
      const w = d.docht;
      punkte.push(
        { a: 'kerze', p: w.slice(), w: 0.0425, h: 0.041, k: 1, fl: 0.12, s: s() },
        { a: 'hof', p: w.slice(), w: 0.34, h: 0.34, k: 0.8, c: 0xffa850, fl: 0.15, b: w[2], s: s() }
      );
      lampen.push({
        p: [w[0], w[1], w[2] + 0.03],
        cd: 1.7 * (nl ? nl.staerke : 1),
        w: nl ? Math.max(2.5, nl.weite) : 2.8,
        gr: 0.05,
        fl: 0.3,
        c: (nl && nl.farbe) || 0xff9c48,
        s: s(),
      });
    } else if (d.modell && nl) {
      punkte.push({
        a: 'hof',
        p: nl.at.slice(),
        w: 0.5,
        h: 0.5,
        k: 0.8,
        c: nl.farbe,
        fl: 0,
        b: d.decke ? undefined : nl.at[2],
        s: s(),
      });
      lampen.push({ p: nl.at.slice(), cd: 2.6 * nl.staerke, w: nl.weite * 1.1, gr: 0.1, fl: 0, c: nl.farbe, s: s() });
    } else if (nf && !lampen.length)
      lampen.push({ p: [nf.at[0], nf.at[1], nf.at[2] + 0.18], cd: 16, w: 7, gr: 0.34, fl: 0.5, c: 0xff9f4a, s: s() });
    if (!punkte.length && !lampen.length) return null;
    // said outright (K.lampe) counts alone; a flame's halo is its flame's light; bulbs that hang close together light as one
    let B = lampen.some(l => l.fest) ? lampen.filter(l => l.fest) : lampen;
    const F = B.filter(l => l.fl > 0.01),
      nahe = (a, b, r) => Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1], a.p[2] - b.p[2]) < r;
    B = B.filter(l => !l.hof || !F.some(f => nahe(f, l, 0.25)));
    const Z = [];
    for (const l of B) {
      const z = l.hof && Z.find(q => q.hof && nahe(q, l, 0.62));
      if (z) {
        z.p = z.p.map((q, i) => (q * z.cd + l.p[i] * l.cd) / (z.cd + l.cd));
        z.cd += l.cd;
        z.w = Math.max(z.w, l.w + 0.3);
        z.gr += 0.12;
      } else Z.push(Object.assign({}, l));
    }
    return { punkte, lampen: Z };
  }
  // a copy of a material that compiles to the same shader program (as garden/garten_kit.js twin), its glow switched off
  function dunkel(mt) {
    const c = mt.clone();
    delete c.userData.svPatched;
    patchSV(c);
    c.emissive.setHex(0x000000);
    c.emissiveIntensity = 0;
    return c;
  }
  // ---- a built thing: its parts (GGDATEN.teile) turned into geometry and merged by material ----
  const GK = { THREE, RoundedBoxGeometry };
  // the page's photo materials by the names the data uses (made by others, shared)
  const FOTO = {
    larch: () => MAT.larch,
    oak: () => MAT.oak,
    kvh: () => MAT.kvh,
    plank: () => MAT.plank,
    blacksteel: () => MAT.blacksteel,
    logs: () => MAT.logs,
    stone: () => MAT.stone,
    linen: () => MAT.linen,
    wool: () => MAT.wool,
    liner: () => GB3D.mat('liner', {}),
    rag: () => KM.rag,
    karo: () => KM.curtainRed,
    // natur-aussen: clear glass keeps none of the light of the candle behind it (the jar's own material turned milky beside a flame)
    glas: () => {
      const c = KM.glassJar.clone();
      delete c.userData.svPatched;
      patchSV(c);
      c.color.setHex(0x6a7873);
      c.opacity = 0.3;
      c.depthWrite = false;
      return c;
    },
    // natur-aussen: silver-grey boards that stood outside for years, quarry stones, clay plaster, cloth of today's bungalow
    weather: () => heller(MAT.weather, 2.1, 1.98, 1.8),
    stein_a: () => GB3D.mat('gel_stein1', {}),
    stein_b: () => GB3D.mat('gel_stein2', {}),
    lehm: () => pbrMat('clay', { fallback: 0xc49a6a, color: 0xe0bb8d, nrm: 0.6, env: 0.8 }),
    wollhell: () => MAT.woolLight,
    salbei: () => MAT.sage,
    rostrot: () => MAT.rust,
    nass: () => GB3D.mat('wasser', {}), // still, dark, the sky in it
    strahl: () => plain({ color: 0xcfe6f2, transparent: true, opacity: 0.4, depthWrite: false, roughness: 0.1 }),
    wellklar: () => GB3D.mat('wgsteg', {}),
  };
  // natur-aussen: a photo material in a lighter tone (its picture is darker than the thing) – same program, another colour
  function heller(m, r, g, b) {
    const c = m.clone();
    delete c.userData.svPatched;
    patchSV(c);
    if (c.map) c.color.setRGB(r, g, b);
    return c;
  }
  // pictures drawn here when first used: dials of the sauna's gauges, striped cloth, a towel
  function bild(name) {
    if (INNENBILD[name]) return INNENBILD[name](); // natur-innen
    const c = document.createElement('canvas'),
      q = c.getContext('2d'),
      rnd = D.zufall(name.length * 7 + 3);
    let rep = [1, 1];
    const zifferblatt = (lo, hi, step, label, needle, rot) => {
      c.width = c.height = 256;
      q.fillStyle = '#f2efe6';
      q.fillRect(0, 0, 256, 256);
      const a0 = (135 * Math.PI) / 180,
        span = (270 * Math.PI) / 180,
        at = t => a0 + span * ((t - lo) / (hi - lo));
      if (rot) {
        q.strokeStyle = 'rgba(190,60,40,0.85)';
        q.lineWidth = 10;
        q.beginPath();
        q.arc(128, 128, 96, at(rot[0]), at(rot[1]));
        q.stroke();
      }
      q.strokeStyle = '#2a2724';
      q.fillStyle = '#2a2724';
      q.font = 'bold 22px sans-serif';
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      for (let t = lo; t <= hi + 1e-6; t += step / 2) {
        const a = at(t),
          big = Math.abs(((t - lo) / step) % 1) < 1e-6,
          r0 = big ? 86 : 94;
        q.lineWidth = big ? 4 : 2;
        q.beginPath();
        q.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
        q.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
        q.stroke();
        if (big) q.fillText(String(t), 128 + Math.cos(a) * 66, 128 + Math.sin(a) * 66);
      }
      q.font = '20px sans-serif';
      q.fillText(label, 128, 186);
      const a = at(needle);
      q.strokeStyle = '#1b1a19';
      q.lineWidth = 5;
      q.beginPath();
      q.moveTo(128 - Math.cos(a) * 18, 128 - Math.sin(a) * 18);
      q.lineTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92);
      q.stroke();
      q.beginPath();
      q.arc(128, 128, 9, 0, 6.283);
      q.fill();
    };
    const baender = (w, h, quer, list) => {
      c.width = w;
      c.height = h;
      q.fillStyle = list[list.length - 1][0];
      q.fillRect(0, 0, w, h);
      let o = 0;
      const n = quer ? w : h;
      for (const [f, k] of list) {
        q.fillStyle = f;
        const L = Math.round(k * n);
        if (quer) q.fillRect(o, 0, L, h);
        else q.fillRect(0, n - o - L, w, L);
        o += L;
      }
      // woven: a little light and dark thread
      for (let i = 0; i < w * h * 0.04; i++) {
        q.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '0,0,0'},${0.05 + rnd() * 0.08})`;
        q.fillRect(rnd() * w, rnd() * h, quer ? 1 : 3, quer ? 3 : 1);
      }
    };
    if (GGBILDER[name])
      rep = GGBILDER[name](q, c, rnd); // natur-aussen
    else if (name === 'thermo') zifferblatt(0, 140, 20, '°C', 86, [80, 110]);
    else if (name === 'hygro') zifferblatt(0, 100, 20, '%', 18, null);
    else if (name === 'streifen') {
      // the hammock's cloth: stripes along its length (1 m of the picture across it)
      const B = ['#2f4f73', '#e9e0cc', '#c9932e', '#e9e0cc', '#a5402f', '#e9e0cc'],
        Wd = [0.2, 0.08, 0.07, 0.08, 0.06, 0.08];
      baender(
        16,
        256,
        false,
        [...B, ...B].map((f, i) => [f, Wd[i % 6] / 0.57 / 2])
      );
    } else if (name === 'markise') {
      // a deck chair's canvas: broad stripes across its width (the picture is 0.48 m wide)
      const L = [];
      for (let i = 0; i < 6; i++) L.push([i % 2 ? '#efe6cf' : '#d9a83c', 0.14], ['#2f4f73', 0.0267]);
      baender(256, 16, true, L);
      rep = [1 / 0.48, 1];
    } else if (name === 'frottee') {
      // terry towel: fine loops, a woven border near each end (the picture is the towel's whole length, 1.3 m)
      c.width = 64;
      c.height = 512;
      q.fillStyle = '#ece6d8';
      q.fillRect(0, 0, 64, 512);
      for (let i = 0; i < 9000; i++) {
        q.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '120,110,90'},${0.08 + rnd() * 0.12})`;
        q.fillRect(rnd() * 64, rnd() * 512, 1 + rnd(), 1 + rnd());
      }
      q.fillStyle = 'rgba(63,90,122,0.85)';
      for (const y of [22, 34, 470, 482]) q.fillRect(0, y, 64, 7);
      rep = [1 / 0.5, 1 / 1.3];
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
    t.anisotropy = ANISO;
    return t;
  }
  // the material of a part's kind of stuff: one per key for every built thing
  const SMAT = new Map();
  function stoffMat(key, st, art) {
    if (SMAT.has(key)) return SMAT.get(key);
    const side = st.zwei ? THREE.DoubleSide : THREE.FrontSide;
    let m;
    // flames: plain, seen from both sides, always glowing (the program of the garden's curtains); embers and bulbs: dark until lit
    if (art === 'an') m = plain({ color: st.c, emissive: st.glow, emissiveIntensity: 2.4, roughness: 1, side });
    else if (art === 'gl' && st.bildglut) {
      // natur-innen: paper or a cloth shade – its picture, and the same picture for the light that comes through
      const t = INNENBILD[st.bildglut]();
      m = plain({ map: t, emissiveMap: t, roughness: 0.95, emissiveIntensity: 0, side });
    } else if (art === 'gl') m = plain({ color: st.c, roughness: 0.6, emissiveIntensity: 0, side });
    else if (art === 'pal') m = st.zwei ? PAL.M.double : PAL.M.front;
    else if (st.mat)
      m = (FOTO[st.mat] || INNENMAT[st.mat] || (() => MAT.kvh))(); // natur-innen: INNENMAT
    else if (st.bild)
      m = plain(
        Object.assign(
          { map: bild(st.bild), roughness: st.r ?? 0.9, side },
          st.schnitt ? { alphaTest: st.schnitt, color: st.ton ?? 0xffffff } : null, // natur-aussen: leaves and flowers cut out of their picture
          st.hauch ? { transparent: true, depthWrite: false, color: st.ton ?? 0xffffff } : null // a net, a wire mesh: threads on a clear ground
        )
      );
    else m = plain({ color: st.c, roughness: st.r ?? 0.85, metalness: st.me || 0, side });
    SMAT.set(key, m);
    return m;
  }
  // natur-innen: the cloths of a thing in the colours of a room's world (INNENWELT) – its materials exchanged, the geometry shared as ever; '' or
  // 'natur': as they were. ton: the options of a loose thing, for its own colours (gg_dinge_ton.js)
  function farbwelt(g, welt, ton) {
    g.traverse(m => {
      if (!m.isMesh || Array.isArray(m.material) || m.userData.flamme || m.userData.leucht) return;
      let k = m.userData.stoff;
      if (k === undefined) {
        k = '';
        for (const [q, v] of SMAT) if (v === m.material) k = q;
        m.userData.stoff = k;
      }
      if (!k) return;
      const b = SMAT.get(k),
        n = INNENWELT.mat(welt, k, b) || b;
      if (m.material !== n) {
        m.material = n;
        markDirty();
      }
      if (GGTON.mesh(m, m.userData.ding, ton || {})) markDirty();
    });
  }
  function baue(d, T = D.teile(d.id)) {
    const by = new Map(),
      col = new THREE.Color(),
      licht = []; // natur-aussen
    for (const p of T) {
      // natur-aussen: what burns and shines is drawn by gg_dinge_schein.js, not as a mesh of the thing
      if (LICHTTEIL.has(p.t)) {
        licht.push(p);
        continue;
      }
      const st = D.STOFF[p.m],
        ge = D.geo(GK, p);
      if (!st || !ge) throw new Error(d.id + ': part ' + p.t + ' of ' + p.m);
      GGTON.merke(d.id, p.m, ge);
      let art = st.glow ? (p.an ? 'an' : 'gl') : st.mat || st.bild ? 'foto' : 'pal';
      if (art === 'pal') {
        // a plain colour: its swatch in the palette (the whole part on it), or a material of its own when the palette is full
        const t = PAL.uv({ color: col.setHex(st.c), roughness: st.r ?? 0.85, metalness: st.me || 0 });
        if (t) {
          const uv = ge.attributes.uv;
          for (let i = 0; i < uv.count; i++) uv.setXY(i, t[0], t[1]);
        } else art = 'eigen';
      }
      const key =
        art === 'pal'
          ? 'pal' + (st.zwei ? '2' : '1')
          : art === 'foto'
            ? st.mat || 'bild:' + st.bild + (st.hauch ? ':' + p.m : '')
            : art + ':' + p.m;
      const eimer = p.teil ? key + '@' + p.teil : key; // natur-aussen: a piece that moves is drawn on its own
      if (!by.has(eimer))
        by.set(eimer, {
          mat: stoffMat(key, st, art),
          art,
          glow: st.glow,
          kraft: st.kraft,
          hauch: st.hauch,
          m: p.m,
          teil: p.teil,
          um: p.um,
          achse: p.achse,
          geos: [],
          aus: [], // what it is made of, part by part (gg_dinge_ton.js)
        });
      by.get(eimer).geos.push(ge);
      by.get(eimer).aus.push([p.m, ge.attributes.position.count]);
    }
    const inner = new THREE.Group();
    for (const b of by.values()) {
      const ge = b.geos.length > 1 ? mergeGeometries(b.geos) : b.geos[0];
      if (b.geos.length > 1) for (const x of b.geos) x.dispose();
      // natur-aussen: a piece that moves turns about its own point
      if (b.teil) ge.translate(-b.um[0], -b.um[2], b.um[1]);
      ge.computeBoundingSphere();
      if (b.aus.some(e => GGTON.rolle(e[0]))) ge.userData = { stoffe: b.aus, palette: b.art === 'pal' };
      const m = new THREE.Mesh(ge, b.mat);
      if (b.teil) {
        m.position.set(b.um[0], b.um[2], -b.um[1]);
        m.userData.teil = b.teil;
        if (b.achse) m.userData.achse = b.achse;
      }
      if (b.hauch) m.userData.hauch = true; // (threads throw no shadow worth drawing)
      if (b.art === 'an') {
        m.userData.flamme = true;
        m.visible = false;
      } else if (b.art === 'gl') {
        m.userData.leucht = true;
        m.userData.glow = b.glow;
        m.userData.kraft = b.kraft; // natur-aussen: wax glows less than a bulb
      }
      inner.add(m);
    }
    if (licht.length) inner.userData.licht = licht; // natur-aussen
    return inner;
  }
  function kopie(P, o) {
    const g = P.g.clone(true);
    if (o && o.schatten === false)
      g.traverse(m => {
        if (m.isMesh) m.castShadow = false;
      });
    S.kopien++;
    return g;
  }
  // ---- bau(id, cb, o): cb(group | null). o.schatten false: the thing stands under a roof and casts no shadow of the sun ----
  function bau(id, cb, o) {
    const d = D.byId.get(id);
    // (planer „Ideen“: a thing out of somebody's own picture makes its body itself, d.macht – grund/ideen/id_eigen.js)
    if (!d || (!d.macht && ((d.modell && !MODELS[d.modell]) || (!d.modell && !D.BAU[d.bau])))) {
      S.fehlt++;
      cb(null);
      return;
    }
    let P = PROTO.get(id);
    if (P && P.g) {
      cb(kopie(P, o));
      return;
    }
    if (P) {
      P.wait.push([cb, o]);
      return;
    }
    P = { g: null, wait: [[cb, o]], tris: 0, tex: 0, meshes: 0 };
    PROTO.set(id, P);
    const done = inner => {
      const w = P.wait;
      P.wait = null;
      if (!inner) {
        PROTO.delete(id);
        S.fehlt++;
        for (const [f] of w) f(null);
        return;
      }
      Object.assign(P, stelle(d, inner));
      for (const [f, oo] of w) f(kopie(P, oo));
      markDirty(true);
    };
    if (d.macht) {
      S.gebaut++;
      d.macht(done);
      return;
    }
    if (d.bau) {
      // built at once (a few to some tens of milliseconds, once per thing)
      let inner = null;
      try {
        inner = baue(d);
        S.gebaut++;
      } catch (e) {
        console.warn('GGDINGE: ' + id + ' not built', e);
      }
      done(inner);
      return;
    }
    S.geladen++;
    loadModel(d.modell, done);
  }
  // natur-aussen: a group straight from parts in metres, for what is as long as one draws it (gg_dinge_kette.js) → { g, LI: its lights }; its geometry
  // is its own: freigeben(g) when it goes
  function ausTeilen(id, T) {
    const g = baue({ id }, T);
    return { g, LI: lichter({ id }, g, new THREE.Matrix4()) };
  }
  function freigeben(g) {
    g.traverse(m => {
      if (!m.isMesh) return;
      m.geometry.dispose();
      if (m.userData.eigen) m.material.dispose();
    });
  }
  // what of a thing glows – bulbs, wax, paper – glows or goes dark
  function glimme(g, an, farbe) {
    g.traverse(m => {
      if (!m.isMesh) return;
      if (m.userData.flamme) m.visible = !!an;
      if (m.userData.leucht) {
        if (!m.userData.eigen) {
          m.material = dunkel(m.material);
          m.userData.eigen = true;
        }
        m.material.emissive.setHex(an ? m.userData.glow || farbe || 0xffd9a0 : 0x000000);
        m.material.emissiveIntensity = an ? (m.userData.kraft ?? 1.4) : 0;
      }
    });
    g.userData.an = !!an;
  }
  // ---- a lamp (or a stove, a fire bowl) on or off: the glowing part gets its own material (same shader program), a flame shows only
  // while it burns ----
  // (natur-aussen) wo: 'innen' – in a closed room only its small flames light up what is near, the room has its own lamp (garden/garten_in.js)
  function licht(g, an, wo) {
    const d = D.byId.get(g.userData.ding),
      P = PROTO.get(g.userData.ding),
      n = d && (d.nutzen || []).find(q => q.art === 'licht');
    glimme(g, an, n && n.farbe);
    // natur-aussen: its flames and halos, and what they light up
    if (P && P.LI)
      GGSCHEIN.merke(
        g,
        !!an,
        P.LI.punkte,
        wo === 'innen' ? P.LI.lampen.filter(l => l.cd <= 4 && l.fl > 0) : P.LI.lampen
      );
    markDirty();
    return !!an;
  }
  // ---- a copy leaves: out of its parent, its own material freed (geometry and the other materials belong to the prototype) ----
  function weg(g) {
    if (!g) return;
    g.traverse(m => {
      if (m.isMesh && m.userData.eigen) m.material.dispose();
    });
    if (g.parent) g.parent.remove(g);
    GGSCHEIN.merke(g, false); // natur-aussen: its flames go with it
    markDirty(true);
  }
  // where a use of a placed thing is in the garden: pose { x, y, z, az } as a building's (az: compass direction of the local x axis)
  // → { x, y, z, eye, yaw } in site metres and compass degrees (PLAY.sit takes x, y, eye, yaw)
  function platz(id, i, pose) {
    const d = D.byId.get(id),
      n = d && (d.nutzen || [])[i];
    if (!n || !n.at) return null;
    const a = rad(pose.az || 0),
      c = Math.sin(a),
      s = Math.cos(a),
      z0 = pose.z || 0;
    return {
      art: n.art,
      x: pose.x + n.at[0] * c - n.at[1] * s,
      y: pose.y + n.at[0] * s + n.at[1] * c,
      z: z0 + (n.at[2] || 0),
      eye: n.eye !== undefined ? z0 + n.eye : undefined,
      yaw: n.yaw !== undefined ? ((((pose.az || 0) - 90 + n.yaw) % 360) + 360) % 360 : undefined,
    };
  }
  // natur-aussen: what of a thing stands on or hangs low over the ground, as boxes on a grid (cells of 10 cm; bigger things: 20) – the ground's
  // soft shade is worked out from it (gbau/gb_echt.js), as a building's from its parts. null before the thing is there
  const FUSS = new Map();
  function fuss(id) {
    if (FUSS.has(id)) return FUSS.get(id);
    const P = PROTO.get(id);
    if (!P || !P.g) return null;
    const m = P.g.userData.mass,
      c = Math.max(m[0], m[2]) > 2.6 ? 0.2 : 0.1,
      Z = new Map(),
      v = new THREE.Vector3();
    P.g.traverse(o => {
      if (!o.isMesh || o.userData.flamme) return;
      const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrix);
        if (v.y > 0.72) continue;
        const k = Math.floor(v.x / c) + ',' + Math.floor(-v.z / c),
          q = Z.get(k);
        if (!q) Z.set(k, [v.y, v.y]);
        else {
          if (v.y < q[0]) q[0] = v.y;
          if (v.y > q[1]) q[1] = v.y;
        }
      }
    });
    const parts = [];
    for (const [k, q] of Z) {
      const [i, j] = k.split(',').map(Number);
      parts.push({
        t: 'box',
        m: 'ding',
        a: [i * c, (i + 1) * c, j * c, (j + 1) * c, Math.max(0, q[0]), Math.max(q[1], q[0] + 0.05)],
      });
    }
    const B = parts.length ? { parts, facts: { kind: 'klein' }, foot: { hx: m[0] / 2, hy: m[2] / 2 }, o: {} } : null;
    FUSS.set(id, B);
    return B;
  }
  const info = id => {
    const P = PROTO.get(id);
    return P && P.g
      ? { tris: P.tris, tex: P.tex, meshes: P.meshes, leuchtet: P.leuchtet, mass: P.g.userData.mass.slice() }
      : null;
  };
  // v25-fluss: a thing made (or its model fetched) before the first one is set up – a finished garden set up fourteen kinds in one go, a quarter of a second
  // (gbau/gb_3d.js vorbau). → whether there was anything to do
  function vorrat(id) {
    if (PROTO.has(id) || !D.byId.get(id)) return false;
    bau(id, g => g && (window.BILDER?.fuer(g), weg(g))); // (planer: and its photos)
    return true;
  }
  return {
    liste: D.DINGE,
    kat: D.KAT,
    finde: id => D.byId.get(id) || null,
    nach: D.nach,
    zeile: D.zeile,
    bau,
    vorrat, // v25-fluss
    licht,
    weg,
    platz,
    info,
    fuss, // natur-aussen
    farbwelt, // natur-innen
    lichter: id => (PROTO.get(id) && PROTO.get(id).LI) || null, // natur-aussen: its flames, halos and lamps (tests)
    ausTeilen, // natur-aussen (and the two below)
    freigeben,
    glimme,
    S,
  };
})();
window.GGDINGE = GGDINGE;
