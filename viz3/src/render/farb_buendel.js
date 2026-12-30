// ===================== farb-buendel (22.12.2026): many small things in few draw calls (FARBBUENDEL) =====================
// Falko, 20.12.2026: „Mir ist übrigens aufgefallen, dass es inzwischen relativ ruckelig ist. Das bitte beheben.“ Measured on his Dell
// Latitude 7290 (Intel UHD 620): one picture of the garden 80 ms, 48 ms of them for some 500 single small meshes – the frame of a door,
// a chair, a shelf's boards –, each a draw call of its own because each has its own material object. Most of those materials differ in
// nothing but colour and roughness. Here such meshes are drawn together: one net per kind of material (same program, same pictures),
// shadow flags, draw order and cell of the world, its vertices in world space, the colour, roughness and metalness of each part in its
// vertices. The picture is the same.
// The meshes themselves stay as they are: picked by the ray, moved, hidden, shown and recoloured by the other modules, looked into by the
// tests. They are only not drawn while a net draws them – an own bounding sphere that no frustum meets (as gbau/gb_buendel.js does).
// Before every render (scene.onBeforeRender, chained) each part is looked at (its place, shown or not, material, geometry): one that
// moved is drawn on its own at once and goes back into its place in the net when it has been still for RUHE; a hidden one leaves a hole in the
// net (degenerate triangles, a small upload) and comes back without a merge; a recoloured one gets its new colour in the net; what changed
// in any other way leaves the net for good. What moves again and again stays out.
// New things: a walk through the scene in small steps (KERN.tick) every few seconds; what is new and has kept still goes into a net of its
// kind while the picture rests. Not taken: planned things (GBBUENDEL has them), transparent, glowing, instanced, skinned, animated ones,
// materials with a shader of their own (only together with meshes of the very same material).
// ?nofarbbuendel (or FARBBUENDEL.schalte(false)): every mesh drawn on its own, as before.
import * as THREE from 'three';
import { QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { CULL, markDirty } from '../core/assets.js';
import { warmUp } from './render.js';

export const FARBBUENDEL = (() => {
  // netze: nets drawn; teile: meshes in them; solo: of those drawn on their own now; weg: hidden now; ecken: vertices; gebaut: nets built;
  // ms / msMax: the last build's time, the longest; msBlick / msBlickMax: the look before a render
  const S = {
    an: !QS.has('nofarbbuendel'),
    da: false, // started (after the load)
    netze: 0,
    teile: 0,
    solo: 0,
    weg: 0,
    ecken: 0,
    gebaut: 0,
    ms: 0,
    msMax: 0,
    msStart: 0,
    msBlick: 0,
    msBlickMax: 0,
    raus: 0, // how often a part left its net for a while (moved)
    rein: 0, // … and came back
    farben: 0, // materials recoloured in the nets
    einmal: 0, // see-through materials drawn in one pass
    fort: 0, // parts gone for good
    err: '',
    blind: false,
  };
  const RUHE = 900, // ms at rest before a part that moved goes back into its net (more after it moved again and again)
    KMAX = 6, // a part that moved this often stays out
    MAXV = 8000, // vertices of one part at most (a larger mesh is worth its own call; 437 of 467 meshes in view are smaller)
    NETZV = 200000, // … of one net
    ZELLE = 140, // m: a net's cell (the garden lies in the middle of one)
    WEIT = 1500, // m: nothing farther from the middle (single precision in world space)
    TAKT = 4000, // ms between two walks through the scene
    STILLBILD = 260; // ms without a render: the picture rests
  const STD = THREE.Material.prototype,
    OBJ = THREE.Object3D.prototype,
    NIE = () => {},
    AUS = new THREE.Sphere(new THREE.Vector3(), -Infinity), // met by no frustum
    CULLBIT = 1 << CULL.BIT;
  const ROOT = new THREE.Group();
  ROOT.name = 'farb:buendel';
  ROOT.matrixAutoUpdate = false;
  ROOT.userData.noMerge = true;
  let NETZE = [], // { key, art, mesh, teile, ix (its whole index), tot }
    T = [], // all parts, in the order of the nets
    MATS = new Map(), // material → { m, v, r, g, b, ro, me, env, teile, k, t }
    lauf = 0, // the number of the look (parents are asked once per look)
    letztes = -1e9; // when the scene was last rendered
  const TEIL = new Map(); // mesh → its part
  const PAR = new Map(); // parent → { o, up, l, s, ok }
  const OFT = new WeakMap(); // mesh → how often it left a net (moved, taken away): too often: never again
  const FMAT = new Map(); // kind of material → the net's material
  // ---------------- what kind a material is ----------------
  const BILDER = [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'aoMap',
    'bumpMap',
    'displacementMap',
    'emissiveMap',
    'envMap',
    'lightMap',
  ];
  const TEXTE = new Map(); // a program key's text → a number
  const nr = s => {
    if (!TEXTE.has(s)) TEXTE.set(s, TEXTE.size + 1);
    return TEXTE.get(s);
  };
  const GLATT = /^\|sv(\|g)?(\|lk)?$/; // core/assets.js patchSV alone: its uniforms are the same objects for all (but uSvDim, uGrime: below)
  const ART = new WeakMap(); // material → { v, key, quer, uv, tr }
  function artOf(m) {
    const alt = ART.get(m),
      gl = glueht(m); // a lamp that is lit is another kind than the same lamp dark – its version does not tell
    if (alt && alt.v === m.version && alt.gl === gl) return alt;
    const a = { v: m.version, gl, key: '', quer: false, uv: false, tr: m.transparent };
    ART.set(m, a);
    if (!m.isMeshStandardMaterial || !m.visible || m.wireframe || m.alphaMap || m.alphaHash) return a;
    // (see-through ones only when they do not hide what lies behind them: sheets that write their depth must come back to front)
    if (m.transparent && (m.transmission > 0 || m.map || m.depthWrite)) return a;
    if (m.blending !== THREE.NormalBlending || m.stencilWrite || (m.clippingPlanes && m.clippingPlanes.length))
      return a;
    const q = [
      m.type,
      m.side,
      m.shadowSide,
      m.flatShading ? 1 : 0,
      m.fog ? 1 : 0,
      m.toneMapped ? 1 : 0,
      m.dithering ? 1 : 0,
      m.depthTest ? 1 : 0,
      m.depthWrite ? 1 : 0,
      m.depthFunc,
      m.colorWrite ? 1 : 0,
      m.polygonOffset ? m.polygonOffsetFactor + ',' + m.polygonOffsetUnits : 0,
      m.forceSinglePass ? 1 : 0,
      m.alphaToCoverage ? 1 : 0,
      m.precision,
      m.opacity,
      m.alphaTest,
      m.envMapIntensity,
      m.normalMap ? m.normalScale.x + ',' + m.normalScale.y + ',' + m.normalMapType : 0,
      m.aoMap ? m.aoMapIntensity : 0,
      m.bumpMap ? m.bumpScale : 0,
    ];
    for (const k of BILDER) {
      const t = m[k];
      if (!t) continue;
      if (t.channel) return a; // a second set of coordinates: on its own
      if (k !== 'envMap') a.uv = true;
      q.push(k + t.uuid);
    }
    let ck = '';
    try {
      ck = String(m.customProgramCacheKey());
    } catch (e) {
      return a;
    }
    // (v25-fluss: the numbers of indoor light and weathering are uniforms now, no longer part of the program's key)
    q.push(nr(ck), (m.userData.svDim || []).join('_'), (m.userData.grime || []).join('_'));
    // may parts of other materials of this kind be drawn with it? Only when nothing but numbers of three's own tells them apart
    const eigen = m.onBeforeCompile !== STD.onBeforeCompile,
      sv = ck.lastIndexOf('|sv'),
      rein =
        !eigen ||
        (m.userData.svPatched &&
          (!m.svPrev || m.svPrev === STD.onBeforeCompile) &&
          sv >= 0 &&
          GLATT.test(ck.slice(sv)));
    // (with pictures only the very same material: three draws by the material's number, and where two surfaces lie in the very same plane
    // the later one shows – a net with a material of its own would come last and win against all)
    a.quer = m.type === 'MeshStandardMaterial' && rein && !a.uv && !m.envMap && !m.transparent && !gl;
    if (!a.quer) q.push(m.uuid);
    a.key = q.join('|');
    return a;
  }
  const glueht = m => !!m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * m.emissiveIntensity > 0;
  // ---------------- the material of a net whose parts have different ones ----------------
  function netzMat(m0, art) {
    let c = FMAT.get(art.key);
    if (c) return c;
    c = m0.clone();
    c.name = 'farb:' + (m0.name || 'glatt');
    c.color.setRGB(1, 1, 1);
    c.roughness = 1;
    c.metalness = 1;
    c.vertexColors = true;
    const vor = m0.onBeforeCompile,
      key = m0.customProgramCacheKey();
    c.onBeforeCompile = (sh, r) => {
      vor.call(m0, sh, r);
      sh.vertexShader =
        'attribute vec2 aRM;\nvarying vec2 vRM;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRM = aRM;');
      sh.fragmentShader =
        'varying vec2 vRM;\n' +
        sh.fragmentShader
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vRM.x;')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vRM.y;');
    };
    c.customProgramCacheKey = () => key + '|fb';
    FMAT.set(art.key, c);
    return c;
  }
  // ---------------- can this mesh be drawn in a net? → its key, or '' ----------------
  const GEO = new WeakMap(); // geometry → fits
  const KENNT = new Set(['position', 'normal', 'uv', 'uv1', 'uv2', 'color', 'tangent']);
  function geoGeht(g) {
    if (GEO.has(g)) return GEO.get(g);
    const A = g.attributes,
      ok =
        !!A.position &&
        !!A.normal &&
        A.position.count > 0 &&
        A.position.count <= MAXV &&
        A.normal.count === A.position.count &&
        !g.isInstancedBufferGeometry &&
        !Object.keys(g.morphAttributes || {}).length &&
        Object.keys(A).every(k => KENNT.has(k) && !A[k].isInstancedBufferAttribute) &&
        (!A.color || A.color.itemSize === 3);
    GEO.set(g, ok);
    return ok;
  }
  function keyOf(o) {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences) return '';
    if (o.boundingSphere !== undefined || o.frustumCulled === false) return ''; // parked by another module, or always drawn
    if (o.layers.mask !== 1 && o.layers.mask !== CULLBIT) return '';
    if (o.customDepthMaterial || o.customDistanceMaterial) return '';
    if (o.onBeforeRender !== OBJ.onBeforeRender || o.onAfterRender !== OBJ.onAfterRender) return '';
    if (o.onBeforeShadow !== OBJ.onBeforeShadow || (OFT.get(o) || 0) >= KMAX) return '';
    const m = o.material,
      g = o.geometry;
    if (!m || Array.isArray(m) || !g || !geoGeht(g)) return '';
    if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return '';
    const a = artOf(m);
    if (!a.key || (a.uv && !g.attributes.uv) || (m.vertexColors && !g.attributes.color)) return '';
    if (m.normalMap && g.attributes.tangent && m.vertexTangents) return '';
    const e = o.matrixWorld.elements;
    if (!(Math.abs(e[12]) < WEIT && Math.abs(e[14]) < WEIT)) return '';
    return (
      a.key +
      '#' +
      (o.castShadow ? 1 : 0) +
      (o.receiveShadow ? 1 : 0) +
      '|' +
      o.renderOrder +
      '|' +
      Math.round(e[12] / ZELLE) +
      ',' +
      Math.round(e[14] / ZELLE) +
      (a.tr ? '|' + wurzel(o) : '')
    );
  }
  // large to small one behind the other in a net: CULL and FERN (core/assets.js, render/fern.js) leave out what is too small to see from here, part by
  // part – of a net only the sizes are drawn of which a part is to be seen (from the village the whole garden's small things were drawn; v25-fluss: one
  // net and a shorter stretch of it, not three nets). altlasten: as small as those two see it – a merged bucket of boards and tools counts by its largest
  // piece (userData.fernR), not by the room it is spread over: with the walls it kept its whole net in the picture, from the village 117,000 triangles of
  // which 16,000 were to be seen; and six sizes instead of three
  // … and what stands in a house comes last, by size again: from the gate or the village none of it is drawn (render/fern.js gehend)
  const STUFEN = [2, 1, 0.6, 0.3, 0.15], // m: the radii between them (2: CULL never leaves out anything larger)
    NG = STUFEN.length + 1,
    NS = 2 * NG;
  function groesse(o) {
    const g = o.geometry,
      f = o.userData.fernR;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r =
      (f > 0 ? Math.min(g.boundingSphere.radius, f) : g.boundingSphere.radius) * o.matrixWorld.getMaxScaleOnAxis();
    let k = 0;
    while (k < NG - 1 && r < STUFEN[k]) k++;
    return window.FERN && window.FERN.drinnen && window.FERN.drinnen(o) ? k + NG : k;
  }
  // see-through things are sorted by their distance: only those of one thing (a fence, a brook) are drawn together, and only with the very
  // same material – one colour over itself looks the same in any order
  function wurzel(o) {
    let q = o;
    while (q.parent && q.parent !== scene) q = q.parent;
    return q === o ? 'frei' : q.id;
  }
  // what is under these is not looked into: planned things, the planner, the garden mode's helpers, the nets themselves
  const zu = o =>
    o === ROOT ||
    o.userData.gbau != null ||
    o.isCamera ||
    o.isLight ||
    (o.name && /^(gbau:|gplan|gg-|schattenwahl)/.test(o.name)) ||
    (typeof o.userData.door === 'string' && o.userData.door.startsWith('gbau:'));
  // ---------------- a part's numbers in its net ----------------
  const _n3 = new THREE.Matrix3(),
    _kugel = new THREE.Sphere();
  // where it is: positions and normals by its world matrix
  function schreibOrt(x) {
    const A = x.geo.attributes,
      p = A.position,
      n = A.normal,
      e = x.o.matrixWorld.elements,
      m = _n3.getNormalMatrix(x.o.matrixWorld).elements,
      P = x.N.P,
      Q = x.N.Q;
    const dp =
        p.isBufferAttribute &&
        !p.isInterleavedBufferAttribute &&
        !p.normalized &&
        p.array instanceof Float32Array &&
        p.itemSize === 3,
      dn =
        n.isBufferAttribute &&
        !n.isInterleavedBufferAttribute &&
        !n.normalized &&
        n.array instanceof Float32Array &&
        n.itemSize === 3,
      pa = p.array,
      na = n.array;
    for (let i = 0, o = x.v0 * 3; i < x.nv; i++, o += 3) {
      const j = i * 3,
        a = dp ? pa[j] : p.getX(i),
        b = dp ? pa[j + 1] : p.getY(i),
        c = dp ? pa[j + 2] : p.getZ(i);
      P[o] = e[0] * a + e[4] * b + e[8] * c + e[12];
      P[o + 1] = e[1] * a + e[5] * b + e[9] * c + e[13];
      P[o + 2] = e[2] * a + e[6] * b + e[10] * c + e[14];
      const u = dn ? na[j] : n.getX(i),
        v = dn ? na[j + 1] : n.getY(i),
        w = dn ? na[j + 2] : n.getZ(i);
      const X = m[0] * u + m[3] * v + m[6] * w,
        Y = m[1] * u + m[4] * v + m[7] * w,
        Z = m[2] * u + m[5] * v + m[8] * w,
        l = Math.sqrt(X * X + Y * Y + Z * Z) || 1;
      Q[o] = X / l;
      Q[o + 1] = Y / l;
      Q[o + 2] = Z / l;
    }
    x.spiegel = x.o.matrixWorld.determinant() < 0;
  }
  // how it looks: its material's colour (times its own vertex colours), roughness and metalness
  function schreibFarbe(x) {
    const C = x.N.C,
      M = x.N.M;
    if (!C) return;
    const m = x.mat,
      vc = m.vertexColors ? x.geo.attributes.color : null,
      eins = x.N.eins,
      r = eins ? 1 : m.color.r,
      g = eins ? 1 : m.color.g,
      b = eins ? 1 : m.color.b;
    for (let i = 0, o = x.v0 * 3, q = x.v0 * 2; i < x.nv; i++, o += 3, q += 2) {
      C[o] = vc ? r * vc.getX(i) : r;
      C[o + 1] = vc ? g * vc.getY(i) : g;
      C[o + 2] = vc ? b * vc.getZ(i) : b;
      if (M) {
        M[q] = m.roughness;
        M[q + 1] = m.metalness;
      }
    }
  }
  // its triangles into the net's whole index
  function schreibIndex(x) {
    const I = x.N.ix,
      g = x.geo.index,
      s = x.spiegel;
    for (let i = 0; i + 2 < x.ni; i += 3) {
      const a = g ? g.getX(i) : i,
        b = g ? g.getX(i + 1) : i + 1,
        c = g ? g.getX(i + 2) : i + 2;
      I[x.i0 + i] = x.v0 + a;
      I[x.i0 + i + 1] = x.v0 + (s ? c : b);
      I[x.i0 + i + 2] = x.v0 + (s ? b : c);
    }
  }
  const hoch = (a, von, n) => {
    a.addUpdateRange(von, n);
    a.needsUpdate = true;
  };
  function loch(x) {
    const a = x.N.mesh.geometry.index;
    a.array.fill(x.v0, x.i0, x.i0 + x.ni);
    hoch(a, x.i0, x.ni);
    x.N.voll--;
  }
  function voll(x) {
    const a = x.N.mesh.geometry.index;
    a.array.set(x.N.ix.subarray(x.i0, x.i0 + x.ni), x.i0);
    hoch(a, x.i0, x.ni);
    x.N.voll++;
  }
  // ---------------- a net built of parts ----------------
  function parOf(o) {
    if (!o) return null;
    let p = PAR.get(o);
    if (!p) PAR.set(o, (p = { o, up: o === scene ? null : parOf(o.parent), l: -1, s: false, ok: true }));
    return p;
  }
  function merke(x) {
    const e = x.o.matrixWorld.elements,
      M = x.W;
    x.wv = x.o._wv; // core/matrizen.js: the number of its world matrix
    M[0] = e[0];
    M[1] = e[1];
    M[2] = e[2];
    M[3] = e[4];
    M[4] = e[5];
    M[5] = e[6];
    M[6] = e[8];
    M[7] = e[9];
    M[8] = e[10];
    M[9] = e[12];
    M[10] = e[13];
    M[11] = e[14];
  }
  const anders = x => {
    if (x.wv !== undefined && x.wv === x.o._wv) return false; // the very same world matrix
    const e = x.o.matrixWorld.elements,
      M = x.W;
    x.wv = x.o._wv;
    return (
      M[9] !== e[12] ||
      M[10] !== e[13] ||
      M[11] !== e[14] ||
      M[0] !== e[0] ||
      M[1] !== e[1] ||
      M[2] !== e[2] ||
      M[3] !== e[4] ||
      M[4] !== e[5] ||
      M[5] !== e[6] ||
      M[6] !== e[8] ||
      M[7] !== e[9] ||
      M[8] !== e[10]
    );
  };
  function matRec(m) {
    let q = MATS.get(m);
    if (!q) {
      MATS.set(m, (q = { m, teile: new Set(), k: 0, t: 0, a: artOf(m).key }));
      matMerk(q);
    }
    return q;
  }
  function matMerk(q) {
    const m = q.m;
    q.v = m.version;
    q.r = m.color.r;
    q.g = m.color.g;
    q.b = m.color.b;
    q.ro = m.roughness;
    q.me = m.metalness;
    q.env = m.envMapIntensity;
    q.gl = glueht(m);
  }
  function bau(key, L) {
    const t0 = performance.now(),
      m0 = L[0].material,
      art = artOf(m0),
      eins = L.every(o => o.material === m0);
    // (three draws by the material's number: where two parts lie in the very same plane the later one shows – the same order in the net)
    const G = new Map(L.map(o => [o, groesse(o)]));
    L.sort((a, b) => G.get(a) - G.get(b) || (eins ? 0 : a.material.id - b.material.id));
    let nv = 0,
      ni = 0;
    const bis = new Array(NS).fill(0); // where the parts of each size end in the index
    const teile = L.map(o => {
      const g = o.geometry,
        x = {
          o,
          N: null,
          geo: g,
          gv: g.attributes.position.version,
          iv: g.index ? g.index.version : 0,
          mat: o.material,
          P: parOf(o.parent),
          W: new Float64Array(12),
          wv: undefined,
          c: o.castShadow,
          rs: o.receiveShadow,
          ro: o.renderOrder,
          v0: nv,
          nv: g.attributes.position.count,
          i0: ni,
          ni: g.index
            ? g.index.count - (g.index.count % 3)
            : g.attributes.position.count - (g.attributes.position.count % 3),
          st: 0, // 0 in the net, 1 hidden (a hole), 2 on its own (a hole)
          t: 0,
          k: 0,
          gr: G.get(o),
          spiegel: false,
        };
      nv += x.nv;
      ni += x.ni;
      for (let i = x.gr; i < NS; i++) bis[i] = ni;
      return x;
    });
    const mitC = !eins || m0.vertexColors,
      geo = new THREE.BufferGeometry(),
      zahlen = k => geo.attributes[k] && geo.attributes[k].array;
    const N = {
      key,
      art: art.key,
      eins,
      teile,
      voll: teile.length,
      nah: new Array(NS).fill(1), // parts of each size to be seen from here
      bis,
      tot: 0,
      nv,
      // (its rows are asked for at the net itself: on a phone they are let go of once the graphics card has them, core/netz_leicht.js)
      get P() {
        return zahlen('position');
      },
      get Q() {
        return zahlen('normal');
      },
      get C() {
        return zahlen('color');
      },
      get M() {
        return zahlen('aRM');
      },
      ix: nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
      mesh: null,
    };
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    if (art.uv) {
      const U = new Float32Array(nv * 2);
      for (const x of teile) {
        const u = x.geo.attributes.uv;
        for (let i = 0, k = x.v0 * 2; i < x.nv; i++, k += 2) {
          U[k] = u.getX(i);
          U[k + 1] = u.getY(i);
        }
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    }
    if (mitC) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    if (!eins) geo.setAttribute('aRM', new THREE.BufferAttribute(new Float32Array(nv * 2), 2));
    for (const x of teile) {
      x.N = N;
      schreibOrt(x);
      schreibFarbe(x);
      schreibIndex(x);
      merke(x);
      matRec(x.mat).teile.add(x);
      TEIL.set(x.o, x);
    }
    geo.setIndex(new THREE.BufferAttribute(N.ix.slice(), 1));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, eins ? m0 : netzMat(m0, art));
    mesh.name = 'farb:netz';
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = L[0].castShadow;
    mesh.receiveShadow = L[0].receiveShadow;
    mesh.renderOrder = L[0].renderOrder;
    mesh.raycast = NIE; // never met by a ray: the things' own meshes are
    mesh.layers.mask = 1 | (1 << 30); // a second layer no one uses keeps CULL (core/assets.js: meshes on layer 0 alone) off it
    mesh.userData.noMerge = true;
    mesh.userData.farbBuendel = teile.length;
    N.mesh = mesh;
    ROOT.add(mesh);
    NETZE.push(N);
    for (const x of teile) x.o.boundingSphere = AUS;
    S.gebaut++;
    S.ms = +(performance.now() - t0).toFixed(1);
    S.msMax = Math.max(S.msMax, S.ms);
    return N;
  }
  // a part leaves for good (another geometry, material or parent, taken out of the scene): drawn on its own again, its place a hole
  function fort(x, oft) {
    if (x.st === 0) loch(x);
    if (x.o.boundingSphere === AUS) delete x.o.boundingSphere;
    x.st = 3;
    x.N.tot++;
    TEIL.delete(x.o);
    const q = MATS.get(x.mat);
    if (q) {
      q.teile.delete(x);
      if (!q.teile.size) MATS.delete(x.mat);
    }
    if (oft) OFT.set(x.o, (OFT.get(x.o) || 0) + oft);
    S.fort++;
    raeumen = true;
  }
  let raeumen = false; // parts gone: the lists are tidied after the look
  function netzWeg(N) {
    ROOT.remove(N.mesh);
    N.mesh.geometry.dispose();
    NETZE.splice(NETZE.indexOf(N), 1);
  }
  function liste() {
    for (const N of [...NETZE]) {
      if (N.tot) N.teile = N.teile.filter(x => x.st !== 3);
      if (!N.teile.length) netzWeg(N);
    }
    T = [];
    for (const N of NETZE) for (const x of N.teile) T.push(x);
    // parents no part has any more
    const nutzt = new Set();
    for (const x of T) for (let p = x.P; p && !nutzt.has(p); p = p.up) nutzt.add(p);
    for (const [o, p] of PAR) if (!nutzt.has(p)) PAR.delete(o);
    raeumen = false;
    S.netze = NETZE.length;
    S.teile = T.length;
    S.ecken = NETZE.reduce((a, N) => a + N.nv, 0);
  }
  // ---------------- the look before a render ----------------
  function zeigt(p) {
    if (p.l === lauf) return p.s;
    p.l = lauf;
    const o = p.o;
    if (o === scene) return (p.s = true);
    p.ok = !!p.up && o.parent === p.up.o; // taken out, or hung under something else: its parts leave
    const s = p.up ? zeigt(p.up) : false;
    if (p.up && !p.up.ok) p.ok = false;
    return (p.s = s && p.ok && o.visible);
  }
  function blick() {
    lauf++;
    const now = performance.now();
    letztes = now;
    for (const q of MATS.values()) {
      const m = q.m;
      if (
        m.version === q.v &&
        m.color.r === q.r &&
        m.color.g === q.g &&
        m.color.b === q.b &&
        m.roughness === q.ro &&
        m.metalness === q.me &&
        m.envMapIntensity === q.env &&
        glueht(m) === q.gl
      )
        continue;
      neuFarbe(q, now);
    }
    let solo = 0,
      weg = 0;
    for (const N of NETZE) N.nah.fill(0); // parts of it to be seen from here
    for (let i = 0; i < T.length; i++) {
      const x = T[i],
        o = x.o;
      if (x.st === 3) continue;
      const lm = o.layers.mask,
        da = zeigt(x.P) && o.visible && lm !== 0;
      // left for good: taken out of the scene or hung under something else, another layer (the time journey's two worlds), another
      // material, geometry or shadow – drawn on its own as it is now
      const g = x.geo;
      if (
        !x.P.ok ||
        o.parent !== x.P.o ||
        (lm !== 1 && lm !== CULLBIT && lm !== 0) ||
        o.material !== x.mat ||
        o.geometry !== g ||
        o.castShadow !== x.c ||
        o.receiveShadow !== x.rs ||
        o.renderOrder !== x.ro ||
        g.attributes.position.version !== x.gv ||
        g.drawRange.count !== Infinity ||
        (g.index !== null && g.index.version !== x.iv)
      ) {
        fort(x, 0.5);
        continue;
      }
      if (x.st === 2) {
        if (anders(x)) {
          merke(x);
          x.t = now;
        } else if (now - x.t > RUHE * (1 << Math.min(x.k - 1, 4)) && da) rein(x);
        if (x.st === 2) solo++;
        else if (lm === 1) x.N.nah[x.gr]++;
        continue;
      }
      if (!da) {
        if (x.st === 0) {
          loch(x);
          x.st = 1;
        }
        weg++;
        continue;
      }
      if (anders(x)) {
        // moved: on its own from this picture on
        if (x.st === 0) loch(x);
        x.st = 2;
        x.t = now;
        x.k++;
        merke(x);
        if (o.boundingSphere === AUS) delete o.boundingSphere;
        S.raus++;
        if (x.k >= KMAX) fort(x, KMAX);
        else solo++;
        continue;
      }
      if (x.st === 1) {
        voll(x);
        x.st = 0;
      }
      if (lm === 1) x.N.nah[x.gr]++;
    }
    for (const N of NETZE) {
      let a = 0,
        z = NS - 1;
      while (a < z && !N.nah[a]) a++;
      while (z > a && !N.nah[z]) z--;
      const v = N.voll > 0 && N.nah[z] > 0;
      if (N.mesh.visible !== v) N.mesh.visible = v;
      if (v) {
        const von = a ? N.bis[a - 1] : 0,
          q = N.mesh.geometry.drawRange;
        q.start = von;
        q.count = N.bis[z] - von;
      }
    }
    S.solo = solo;
    S.weg = weg;
    if (raeumen) liste();
  }
  // back into its place in the net: only its own vertices are written anew
  function rein(x) {
    const N = x.N,
      geo = N.mesh.geometry,
      s0 = x.spiegel;
    schreibOrt(x);
    hoch(geo.attributes.position, x.v0 * 3, x.nv * 3);
    hoch(geo.attributes.normal, x.v0 * 3, x.nv * 3);
    if (x.spiegel !== s0) schreibIndex(x);
    if (!x.geo.boundingSphere) x.geo.computeBoundingSphere();
    geo.boundingSphere.union(_kugel.copy(x.geo.boundingSphere).applyMatrix4(x.o.matrixWorld));
    voll(x);
    x.st = 0;
    x.o.boundingSphere = AUS;
    S.rein++;
  }
  // a material changed: its new colour, roughness and metalness into the nets – or, changed in kind, its parts leave them
  function neuFarbe(q, now) {
    q.k = now - q.t < 1500 ? q.k + 1 : 0;
    q.t = now;
    const art = artOf(q.m),
      bleibt = art.key === q.a && q.m.envMapIntensity === q.env && q.k < 12;
    matMerk(q);
    if (!bleibt) {
      // (one that changes with every picture – a screen, a lamp – stays out)
      ART.delete(q.m);
      for (const x of [...q.teile]) fort(x, q.k >= 12 ? KMAX : 1);
      return;
    }
    S.farben++;
    for (const x of q.teile) {
      if (x.N.eins) continue; // the net has this very material
      schreibFarbe(x);
      const A = x.N.mesh.geometry.attributes;
      hoch(A.color, x.v0 * 3, x.nv * 3);
      hoch(A.aRM, x.v0 * 2, x.nv * 2);
    }
  }
  // ---------------- what could go into a net: the walk through the scene ----------------
  const shown = o => {
    for (let a = o; a; a = a.parent) {
      if (!a.visible) return false;
      if (a === scene) return true;
    }
    return false;
  };
  function gruppen(L) {
    const G = new Map();
    for (const o of L) {
      const k = keyOf(o);
      if (!k) continue;
      if (!G.has(k)) G.set(k, []);
      G.get(k).push(o);
    }
    return G;
  }
  // meshes of one kind in portions of NETZV vertices at most
  function portionen(L) {
    const out = [];
    let p = [],
      n = 0;
    for (const o of L) {
      const c = o.geometry.attributes.position.count;
      if (n + c > NETZV && p.length) {
        out.push(p);
        p = [];
        n = 0;
      }
      p.push(o);
      n += c;
    }
    if (p.length) out.push(p);
    return out.filter(q => q.length > 1);
  }
  // all at once (after the load, tests)
  function alles() {
    if (!S.an) return S;
    const t0 = performance.now(),
      L = [];
    scene.updateMatrixWorld();
    const geh = o => {
      if (!o.visible || zu(o)) return;
      if (o.isMesh && !TEIL.has(o)) L.push(o);
      for (const c of o.children) geh(c);
    };
    for (const c of scene.children) geh(c);
    for (const [k, M] of gruppen(L)) for (const p of portionen(M)) bau(k, p);
    if (!ROOT.parent) scene.add(ROOT);
    liste();
    S.msStart = +(performance.now() - t0).toFixed(1);
    return S;
  }
  // later: step by step. A walk (a few hundred objects per step) finds meshes that no net has; found again at the next walk in the same
  // place, they are due; built while the picture rests (or after a while anyway), one net per step
  let W = null, // the walk in hand: a stack of objects
    wT = 0,
    wegW = 0,
    neu = new Map(), // mesh → { e: where it stood, t }
    faellig = [], // [key, meshes]
    fT = 0;
  const wo = o => {
    const e = o.matrixWorld.elements;
    return e[12] + ',' + e[13] + ',' + e[14] + ',' + e[0] + ',' + e[2] + ',' + e[5];
  };
  let gesehen = null;
  function schritt() {
    const now = performance.now();
    if (!W) {
      if (faellig.length || now - wT < (Math.abs(S.weg - wegW) > 15 ? TAKT / 8 : TAKT)) return;
      wegW = S.weg; // (many things shown or hidden at once – another building phase: the next walk soon)
      W = [...scene.children];
      gesehen = new Map();
      wT = now;
    }
    const t0 = now;
    let n = 0;
    while (W.length) {
      const o = W.pop();
      if (!o.visible || zu(o)) continue;
      if (o.isMesh && !TEIL.has(o) && keyOf(o)) gesehen.set(o, wo(o));
      for (const c of o.children) W.push(c);
      if (++n % 50 === 0 && performance.now() - t0 > 0.5) return;
    }
    W = null;
    const reif = [];
    // (what a building phase shows stands still by its nature: due at once)
    for (const [o, e] of gesehen)
      if (
        o.parent &&
        (neu.get(o) === e || o.userData.merged || o.userData.ph !== undefined || o.userData.phEnd !== undefined)
      )
        reif.push(o);
    neu = gesehen;
    gesehen = null;
    if (!reif.length) return;
    const offen = new Map(); // small nets of a kind: new parts are taken in with theirs
    for (const N of NETZE) if (N.nv < 40000) offen.set(N.key, (offen.get(N.key) || []).concat(N));
    for (const [k, M] of gruppen(reif)) if (M.length > 1 || offen.has(k)) faellig.push([k, M]);
    if (faellig.length) fT = now;
  }
  function arbeit() {
    const now = performance.now();
    if (!faellig.length) return;
    // while the picture rests one per step; in motion a small one every second, a large one every 8 s
    if (now - letztes <= STILLBILD) {
      let n = 0;
      if (now - fT < 8000) {
        if (now - fT < 1000) return;
        for (const o of faellig[0][1]) n += o.geometry.attributes.position.count;
        for (const N of NETZE) if (N.key === faellig[0][0] && N.nv < 40000) n += N.nv;
        if (n > 6000) return;
      }
    }
    fT = now;
    const [k, M] = faellig.shift();
    let L = M.filter(o => !TEIL.has(o) && shown(o) && keyOf(o) === k);
    // the small nets of the same kind are merged anew with them
    const alt = NETZE.filter(N => N.key === k && N.nv < 40000);
    if (!L.length || (L.length < 2 && !alt.length)) return;
    for (const N of alt) {
      for (const x of N.teile) {
        if (x.st === 3) continue;
        if (x.o.boundingSphere === AUS) delete x.o.boundingSphere;
        TEIL.delete(x.o);
        const q = MATS.get(x.mat);
        if (q) q.teile.delete(x);
        if (x.st !== 1 && shown(x.o) && keyOf(x.o) === k) L.push(x.o);
        x.st = 3;
      }
      N.teile = [];
    }
    for (const [m, q] of MATS) if (!q.teile.size) MATS.delete(m);
    L = [...new Set(L)];
    for (const p of portionen(L)) {
      const N = bau(k, p);
      warmUp(N.mesh); // a new kind of net: its program made before the first picture that shows it
    }
    liste();
  }
  // ---------------- on, off ----------------
  function start() {
    if (S.da || !S.an) return;
    S.da = true;
    try {
      if (CULL.on) CULL.scan(); // (it switches the shadow of the smallest things off – before they go into the nets)
      einmal();
      alles();
    } catch (e) {
      fehler(e);
    }
  }
  function fehler(e) {
    if (!S.err) console.warn('farbbuendel', e);
    S.err = String((e && e.stack) || e).slice(0, 300);
    schalte(false);
  }
  function schalte(an) {
    an = !!an;
    if (an === S.an && (!an || S.da)) return S.an;
    S.an = an;
    if (!an) {
      for (const x of TEIL.values()) if (x.o.boundingSphere === AUS) delete x.o.boundingSphere;
      TEIL.clear();
      PAR.clear();
      MATS.clear();
      for (const N of [...NETZE]) netzWeg(N);
      T = [];
      faellig = [];
      W = null;
      if (ROOT.parent) ROOT.parent.remove(ROOT);
      S.netze = S.teile = S.solo = S.weg = S.ecken = 0;
      S.da = false;
    } else start();
    markDirty(true);
    return S.an;
  }
  // a see-through material with two sides is drawn twice by three (its back, then its front) and its program looked up anew for each: where
  // nothing hides the other side (no depth written, or flat sheets that all face one way) one pass shows the same picture. Set before the
  // shaders are made (one program instead of two).
  function flach(g) {
    const n = g && g.attributes.normal;
    if (!n || n.count > 4000) return false;
    const x = n.getX(0),
      y = n.getY(0),
      z = n.getZ(0);
    for (let i = 1; i < n.count; i++) if (n.getX(i) * x + n.getY(i) * y + n.getZ(i) * z < 0.999) return false;
    return true;
  }
  function einmal() {
    const M = new Map(); // material → may be drawn once
    scene.traverse(o => {
      for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [])
        if (m && m.isMeshStandardMaterial && m.transparent && m.side === THREE.DoubleSide && !m.forceSinglePass)
          M.set(m, M.get(m) !== false && (!m.depthWrite || (o.isMesh && !o.isSkinnedMesh && flach(o.geometry))));
    });
    for (const [m, ja] of M)
      if (ja) {
        m.forceSinglePass = true;
        S.einmal++;
      }
  }
  // tests: the picture without the nets for a moment – every part drawn on its own where it is now –, and back
  function blind(an) {
    S.blind = !!an;
    ROOT.visible = !an;
    for (const x of T)
      if (x.st < 2) {
        if (an) delete x.o.boundingSphere;
        else x.o.boundingSphere = AUS;
      }
  }
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (r, sc, cam, rt) {
    if (prev) prev.call(this, r, sc, cam, rt);
    if (!S.an || !S.da || S.blind) return;
    try {
      const t0 = performance.now();
      blick();
      S.msBlick = +(performance.now() - t0).toFixed(3);
      if (lauf > 20) S.msBlickMax = Math.max(S.msBlickMax, S.msBlick);
    } catch (e) {
      fehler(e); // never in the way of a picture: everything drawn on its own
    }
  };
  KERN.tick(() => {
    if (!S.an || !S.da) return;
    try {
      schritt();
      arbeit();
    } catch (e) {
      fehler(e);
    }
  }, 'render/farb_buendel');
  return {
    S,
    start,
    schalte,
    alles,
    blick,
    blind,
    ROOT,
    AUS,
    teil: o => TEIL.get(o) || null,
    netze: () =>
      NETZE.map(N => ({
        n: N.teile.length,
        voll: N.voll,
        v: N.nv,
        eins: N.eins,
        m: N.mesh.material.name || N.mesh.material.type,
        c: N.mesh.castShadow,
      })),
    faellig: () => faellig.length,
  };
})();
window.FARBBUENDEL = FARBBUENDEL;
