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
import { GGSCHEIN } from './gg_dinge_schein.js'; // natur-aussen: flames that move, halos, pools of light

export const GGDINGE = (() => {
  const D = GGDATEN,
    rad = d => (d * Math.PI) / 180;
  const S = { geladen: 0, gebaut: 0, kopien: 0, fehlt: 0 }; // counted for the tests and the feature doc
  const PROTO = new Map(); // id → { g: Group | null, wait: [cb] | null, tris, tex }
  // ---- a model or a built group into the thing's frame: turned, scaled, leaning, the base centre (or the top, for a hanging thing) at
  // the origin; its meshes directly in the group ----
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
    g.remove(lehn);
    const sz = box.getSize(new THREE.Vector3()),
      big = Math.max(sz.x, sz.y, sz.z) >= 0.3;
    let tris = 0;
    const tex = new Set();
    for (const m of meshes) {
      m.castShadow = big && !m.userData.flamme;
      m.receiveShadow = true;
      m.userData.noMerge = true;
      m.userData.ding = d.id;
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
    // a lantern or a candle: a small flame at the wick, there only while it burns
    if (d.docht) {
      const f = new THREE.Mesh(flamme().geo, flamme().mat);
      GGSCHEIN.richte(f, 'lohe'); // natur-aussen
      f.position.set(d.docht[0], d.docht[2], -d.docht[1]);
      f.userData.flamme = true;
      f.userData.noMerge = true;
      f.userData.ding = d.id;
      f.visible = false;
      f.castShadow = false;
      g.add(f);
      meshes.push(f);
      tris += 40;
    }
    g.name = 'ding:' + d.id;
    g.userData.ding = d.id;
    g.userData.mass = [+sz.x.toFixed(3), +sz.y.toFixed(3), +sz.z.toFixed(3)];
    const leuchtet = meshes.some(m => m.userData.flamme || m.userData.leucht);
    return { g, tris: Math.round(tris), tex: tex.size, meshes: meshes.length, leuchtet };
  }
  const glows = mt => !!mt.emissiveMap || (mt.emissive.getHex() !== 0 && mt.emissiveIntensity > 0);
  // the flame of a wick: a still drop 4 cm high (natur-aussen: gg_dinge_schein.js), one geometry and one material for all
  let FL = null;
  function flamme() {
    if (!FL)
      FL = { geo: D.geo(GK, { t: 'lohe', c: [0, 0, -0.002], r: 0.011, h: 0.042, n: 2 }), mat: GGSCHEIN.flamme() };
    return FL;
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
    glas: () => KM.glassJar,
    // natur-aussen: silver-grey boards that stood outside for years, quarry stones, clay plaster, cloth of today's bungalow
    weather: () => heller(MAT.weather, 2.1, 1.98, 1.8),
    stein_a: () => GB3D.mat('gel_stein1', {}),
    stein_b: () => GB3D.mat('gel_stein2', {}),
    lehm: () => pbrMat('clay', { fallback: 0xc49a6a, color: 0xe0bb8d, nrm: 0.6, env: 0.8 }),
    wollhell: () => MAT.woolLight,
    salbei: () => MAT.sage,
    rostrot: () => MAT.rust,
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
    // natur-aussen: living flames, halos and pools of light (gg_dinge_schein.js)
    if (key.startsWith('an:lohe')) m = GGSCHEIN.flamme();
    else if (key.startsWith('an:schein')) m = GGSCHEIN.schein(key.endsWith('rot'));
    // flames: plain, seen from both sides, always glowing (the program of the garden's curtains); embers and bulbs: dark until lit
    else if (art === 'an') m = plain({ color: st.c, emissive: st.glow, emissiveIntensity: 2.4, roughness: 1, side });
    else if (art === 'gl') m = plain({ color: st.c, roughness: 0.6, emissiveIntensity: 0, side });
    else if (art === 'pal') m = st.zwei ? PAL.M.double : PAL.M.front;
    else if (st.mat) m = (FOTO[st.mat] || (() => MAT.kvh))();
    else if (st.bild) m = plain({ map: bild(st.bild), roughness: st.r ?? 0.9, side });
    else m = plain({ color: st.c, roughness: st.r ?? 0.85, metalness: st.me || 0, side });
    SMAT.set(key, m);
    return m;
  }
  function baue(d) {
    const by = new Map(),
      col = new THREE.Color();
    for (const p of D.teile(d.id)) {
      const st = D.STOFF[p.m],
        ge = D.geo(GK, p);
      if (!st || !ge) throw new Error(d.id + ': part ' + p.t + ' of ' + p.m);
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
            ? st.mat || 'bild:' + st.bild
            : art + ':' + p.m + (p.rot ? 'rot' : ''); // natur-aussen: the shine of a fire is redder than a lamp's
      const eimer = p.teil ? key + '@' + p.teil : key; // natur-aussen: a piece that moves is drawn on its own
      if (!by.has(eimer))
        by.set(eimer, {
          mat: stoffMat(key, st, art),
          art,
          glow: st.glow,
          kraft: st.kraft,
          m: p.m,
          teil: p.teil,
          um: p.um,
          geos: [],
        });
      by.get(eimer).geos.push(ge);
    }
    const inner = new THREE.Group();
    for (const b of by.values()) {
      const ge = b.geos.length > 1 ? mergeGeometries(b.geos) : b.geos[0];
      if (b.geos.length > 1) for (const x of b.geos) x.dispose();
      // natur-aussen: a piece that moves turns about its own point
      if (b.teil) ge.translate(-b.um[0], -b.um[2], b.um[1]);
      ge.computeBoundingSphere();
      const m = new THREE.Mesh(ge, b.mat);
      if (b.teil) {
        m.position.set(b.um[0], b.um[2], -b.um[1]);
        m.userData.teil = b.teil;
      }
      if (b.art === 'an') {
        m.userData.flamme = true;
        m.visible = false;
        if (b.m === 'lohe' || b.m === 'schein') GGSCHEIN.richte(m, b.m); // natur-aussen
      } else if (b.art === 'gl') {
        m.userData.leucht = true;
        m.userData.glow = b.glow;
        m.userData.kraft = b.kraft; // natur-aussen: wax glows less than a bulb
      }
      inner.add(m);
    }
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
    if (!d || (d.modell && !MODELS[d.modell]) || (!d.modell && !D.BAU[d.bau])) {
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
  // ---- a lamp (or a stove, a fire bowl) on or off: the glowing part gets its own material (same shader program), a flame shows only
  // while it burns ----
  function licht(g, an) {
    const d = D.byId.get(g.userData.ding),
      n = d && (d.nutzen || []).find(q => q.art === 'licht');
    g.traverse(m => {
      if (!m.isMesh) return;
      if (m.userData.flamme) m.visible = !!an;
      if (m.userData.leucht) {
        if (!m.userData.eigen) {
          m.material = dunkel(m.material);
          m.userData.eigen = true;
        }
        m.material.emissive.setHex(an ? m.userData.glow || (n && n.farbe) || 0xffd9a0 : 0x000000);
        m.material.emissiveIntensity = an ? (m.userData.kraft ?? 1.4) : 0;
      }
    });
    g.userData.an = !!an;
    GGSCHEIN.merke(g, !!an); // natur-aussen: what burns moves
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
    GGSCHEIN.merke(g, false); // natur-aussen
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
  return {
    liste: D.DINGE,
    kat: D.KAT,
    finde: id => D.byId.get(id) || null,
    nach: D.nach,
    zeile: D.zeile,
    bau,
    licht,
    weg,
    platz,
    info,
    fuss, // natur-aussen
    S,
  };
})();
window.GGDINGE = GGDINGE;
