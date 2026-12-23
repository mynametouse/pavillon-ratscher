// ===================== garten-umbau (V20z): a building of today rebuilt in a draft – applied to its model (GBUMBAU) =====================
// A draft may give a building of today a new coat of paint and a new roof covering (gbau/gb_umbau_rein.js: the format and what it
// costs). Here the model takes it. The buildings of today are built by their own modules (garden/bungalow.js …) into merged meshes, one
// per material; what is façade and what is roof covering is found on the model itself, once per building:
//   the façade         the boards outside: among the meshes that cast a shadow and are mostly upright faces (60 % of their area), made
//                      of boards or larch, the one with the largest wall area – and those of the same boards (the workshop's gables)
//   the roof covering  among the meshes that are mostly faces looking up or down (80 %) and lie above 1.5 m, the one whose upward
//                      faces lie highest (the covering lies on the boarding) – and those of the same material
// A new coat of paint is the catalogue's own board material in that finish (GB3D.mat 'fassV' | 'fassH': the boards keep their
// direction), a new covering the catalogue's roofing (GB3D.mat 'dach_…') on a copy of the geometry whose texture coordinates are laid
// anew in metres – u along the eaves, v up the slope –, as the catalogue's roofs have them. Nothing is thrown away: taken back, mesh
// by mesh the material and the geometry as built return.
//   GBUMBAU.setze(u)        apply a draft's { [key]: { farbe?, dach? } } (idempotent; gbau/gb_bestand.js with every change) → changed
//   GBUMBAU.fakten(key)     { fassade, dachfl: m², neig: the roof's mean pitch (°), kannFarbe, kannDach, farbe, dach: applied now,
//                             grund: { farbe, dach } the look under the draft's change } | null
//   GBUMBAU.aend(key)       { farbe?, dach? } applied now, or null
// garten-umbau2 (night of 15./16.12.2026): under a draft's change lies the building's base look – what it wears by itself in every
// draft and in „Vorher“. Built in (STD): the bungalow's roof wears the wooden hut's green scallop shingles – Falko, 15.12.2026, asked
// how the bungalow's roof shall look in the planned state: „Dach sieht aus wie die Holzhütte“. garden/bungalow.js builds that roof as a
// plain light slab; here it gets the hut's own roofing (garden/site_base.js MATS.shingle, what garden/holzhaus.js lays on its roof:
// the same material, the same program) with its rows laid level. Laid on when the garden mode first starts (nothing before), and not
// at all once the model itself is built with those shingles in level rows. The hut's own roof gets its rows laid level the same
// way: as built they run up the slope (garden/site_base.js slopeSlabX lays the picture for boards).
//   GBUMBAU.standard(on?)   the built-in base look on or off (tests and pictures: before | after) → on
// More buildings (gbau/gb_umbau_rein.js art): the sheet-metal garage takes paint – its corrugated walls and the sheets of its two
// sliding leaves wear a twin of their own sheet material in the paint's colour (the same program, only the colour differs); the
// carport's timber frame takes paint (a plain colour) and its roof a covering like the others. The greenhouse has nothing to rebuild.
// „Als Heute übernehmen“: a building that looks like the draft's rebuilding in reality takes that look as its base – paint and
// covering are then today's, in every draft, in „Vorher“ and in the game (HEUTE; laid on at load when there is one). Kept in this
// browser (pav-gbumbau-heute-v1); the plan of the site can carry it to other devices (world/siteplan.js: a diff for the lead).
//   GBUMBAU.grund(u)        the looks taken over as today, all of them { [key]: { farbe?, dach? } } → changed
//   GBUMBAU.grundState()    … to store, or null for none
//   GBUMBAU.liste(u)        a draft's rebuilding with each building's measures [{ key, c, M }]; listeText(u): its part of the
//                           timber and material list; jobs(u, heute): its jobs for the project list (gbau/gb_umbau_rein.js)
import * as THREE from 'three';
import { BUILD, PHN } from '../core/geo.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain, whenLoaded } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { SAVE } from '../core/save.js';
import { GBKAT } from './gb_katalog.js';
import { MATS } from '../garden/site_base.js';
import { GARAGE } from '../garden/garage.js'; // garten-umbau (V21u)
import { GB3D } from './gb_3d.js';
import { GBUMBAUREIN } from './gb_umbau_rein.js';
export const GBUMBAU = (() => {
  const { KEYS, norm } = GBUMBAUREIN;
  // garten-umbau2: the look a building has by itself, under every draft. huette: the covering is the wooden hut's own roofing
  // (bitumen shingles – 'schindel' for the texts)
  const STD = { bungalow: { dach: 'schindel', huette: true }, holzhaus: { dach: 'schindel', huette: true } };
  const TEILE = new Map(), // key → what was found { ph, fass: [mesh …], dach: [mesh …], senk, fassade, dachfl, neig }
    AKT = {}, // key → { farbe?, dach? } applied now: the base look and the draft's change together
    ALT = new Map(), // mesh → { m, g }: its material and geometry as built
    DGEO = new WeakMap(); // geometry as built → its copy with the covering's texture coordinates
  const S = { n: 0, ms: 0 }; // garten-umbau2: models read (teile), and the time that took
  let WUNSCH = {}, // what the draft asks for, as last given to setze
    HEUTE = {}, // garten-umbau2: key → { farbe?, dach? } taken over as today
    STDAN = false; // garten-umbau2: the built-in base look is laid on (from the first start of the garden mode)
  // garten-umbau2: the looks taken over as today, kept in this browser
  const KS = SAVE.key('pav-gbumbau-heute-v1', {
    owner: 'Garten gestalten: Umbau als Heute übernommen',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && typeof v === 'object' && !Array.isArray(v)),
  });
  const r1 = v => Math.round(v * 10) / 10;
  const A = new THREE.Vector3(),
    B2 = new THREE.Vector3(),
    C = new THREE.Vector3(),
    N = new THREE.Vector3();
  // a mesh's faces by where they look: upright (wand), up (auf, with their mean height zAuf and mean steepness), down (ab)
  function messen(o, y0) {
    const g = o.geometry,
      pos = g.attributes.position,
      idx = g.index,
      n = idx ? idx.count : pos.count,
      s = { o, wand: 0, auf: 0, ab: 0, zAuf: 0, cosAuf: 0, zmin: Infinity };
    let zs = 0,
      cs = 0;
    for (let i = 0; i + 2 < n; i += 3) {
      A.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
      B2.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
      C.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
      const my = (A.y + B2.y + C.y) / 3 - y0;
      s.zmin = Math.min(s.zmin, A.y - y0, B2.y - y0, C.y - y0);
      N.crossVectors(B2.sub(A), C.sub(A));
      const ar = N.length() / 2;
      if (ar < 1e-9) continue;
      const ny = N.y / (ar * 2);
      if (Math.abs(ny) < 0.3) s.wand += ar;
      else if (ny > 0) {
        s.auf += ar;
        zs += ar * my;
        cs += ar * ny;
      } else s.ab += ar;
    }
    if (s.auf > 0) {
      s.zAuf = zs / s.auf;
      s.cosAuf = cs / s.auf;
    }
    return s;
  }
  // garten-umbau2: do a roof mesh's texture coordinates lay a covering in level rows – on every face that slopes and looks up, v
  // counting metres up the slope? (a mesh without such faces: yes)
  function reihenWaagerecht(o) {
    const g = (ALT.get(o) || { g: o.geometry }).g,
      pos = g.attributes.position,
      uv = g.attributes.uv,
      idx = g.index,
      n = idx ? idx.count : pos.count;
    if (!uv) return false;
    for (let i = 0; i + 2 < n; i += 3) {
      const I = [0, 1, 2].map(j => (idx ? idx.getX(i + j) : i + j));
      A.fromBufferAttribute(pos, I[0]);
      B2.fromBufferAttribute(pos, I[1]);
      C.fromBufferAttribute(pos, I[2]);
      N.crossVectors(B2.clone().sub(A), C.clone().sub(A));
      const ar = N.length();
      if (ar < 1e-4) continue;
      N.divideScalar(ar);
      const h = Math.hypot(N.x, N.z);
      if (N.y < 0.3 || h < 0.05) continue;
      const P = [A, B2, C].map((p, j) => [p.y, uv.getY(I[j])]);
      if (Math.max(P[0][0], P[1][0], P[2][0]) - Math.min(P[0][0], P[1][0], P[2][0]) < 0.1) continue;
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ])
        if (Math.abs((P[a][1] - P[b][1]) * h - (P[a][0] - P[b][0])) > 0.03) return false;
    }
    return true;
  }
  // garten-umbau2: a mesh's triangles in the garden's frame (metres, y up from the building's foot) – for dachMasse
  function dreiecke(o, y0, L) {
    const pos = o.geometry.attributes.position,
      idx = o.geometry.index,
      n = idx ? idx.count : pos.count;
    for (let i = 0; i + 2 < n; i += 3) {
      A.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(o.matrixWorld);
      B2.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
      C.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
      L.push([A.x, A.y - y0, A.z, B2.x, B2.y - y0, B2.z, C.x, C.y - y0, C.z]);
    }
  }
  const zurueckMesh = o => {
    const a = ALT.get(o);
    if (!a) return;
    o.material = a.m;
    o.geometry = a.g;
  };
  function teile(k) {
    const B = BUILD[k];
    if (!B || !KEYS.includes(k)) return null;
    const ph = window.PHASE | 0;
    let T = TEILE.get(k);
    if (T && T.ph === ph) return T;
    const t0 = performance.now();
    // another building phase shows other meshes: what was changed returns to how it was built, then the model is read anew
    if (T) for (const o of [...T.fass, ...T.dach]) zurueckMesh(o);
    B.root.updateMatrixWorld(true);
    const y0 = B.root.getWorldPosition(new THREE.Vector3()).y,
      L = [];
    // (garten-umbau V21u: in phase 0 the garage of the later phases is not shown yet – its parts are read all the same: they wear the coat from their
    // phase on. natur-haus2: today's old one is painted by garden/garage.js, its own walls are the measure – fakten below)
    const spaeter = k === 'garage' && ph < PHN.garage;
    B.root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.castShadow) return;
      if (!o.material || !o.geometry || !o.geometry.attributes.position) return;
      // (the building itself may be taken away in this draft – its parts are read all the same)
      if (!spaeter) for (let p = o; p && p !== B.root; p = p.parent) if (!p.visible) return;
      L.push(messen(o, y0));
    });
    const ges = s => s.wand + s.auf + s.ab,
      holz = s => s.o.material.name === 'boards' || s.o.material.name === 'larch';
    // garten-umbau2: what kind of skin the building has – boards (as before), corrugated sheet (the garage: the walls and the
    // sheets of the sliding leaves, every mesh of the sheet material that is mostly upright), a painted timber frame (the carport:
    // every mesh of the white the frame is painted with)
    const ar = GBUMBAUREIN.art(k),
      mat0 = s => (ALT.get(s.o) || { m: s.o.material }).m;
    // (echt-bauen umbau: hueNeu – boards of a wall built anew with other openings, however small)
    const W = L.filter(
        s => holz(s) && (s.wand >= 4 || (s.o.userData.hueNeu && s.wand > 0.2)) && s.wand >= 0.6 * ges(s)
      ).sort((a, b) => b.wand - a.wand),
      haupt = ar.fass === 'bretter' ? W[0] || null : null,
      fass =
        ar.fass === 'blech'
          ? L.filter(s => mat0(s) === MAT.metal && s.wand >= 0.6 * ges(s))
          : ar.fass === 'gebaelk'
            ? L.filter(s => mat0(s) === MATS.white)
            : haupt
              ? W.filter(
                  s =>
                    s === haupt ||
                    s.o.material === haupt.o.material ||
                    (s.o.material.name === haupt.o.material.name && s.o.material.color.equals(haupt.o.material.color))
                )
              : [];
    const D = L.filter(s => s.auf >= 5 && s.auf + s.ab >= 0.8 * ges(s) && s.zmin >= 1.5).sort(
        (a, b) => b.zAuf - a.zAuf
      ),
      top = ar.dach ? D[0] || null : null,
      dach = top ? D.filter(s => s === top || s.o.material === top.o.material) : [];
    const auf = dach.reduce((n, s) => n + s.auf, 0),
      cos = auf ? dach.reduce((n, s) => n + s.cosAuf * s.auf, 0) / auf : 1,
      hm = haupt ? haupt.o.material : null;
    // garten-umbau2: the roof measured as the rain meets it (gbau/gb_umbau_rein.js dachMasse) – before, every face looking up
    // counted, also the bungalow's gable prism under its slabs (82 m² for a roof of 54 m²); with it the metres of eaves, ridge,
    // verges and upper edges for the material list
    const tris = [];
    for (const s of dach) dreiecke(s.o, y0, tris);
    const DM = GBUMBAUREIN.dachMasse(tris),
      gemessen = DM.flaeche > 0;
    T = {
      ph,
      fass: fass.map(s => s.o),
      dach: dach.map(s => s.o),
      // the boards' direction: upright unless the material's picture is turned (garden/site_base.js boardMat)
      // (echt-bauen umbau: the larch's photo lies turned by itself – the wash house's boards stand upright)
      senk: !(hm && hm.map && hm.name !== 'larch' && Math.abs(hm.map.rotation) > 0.7),
      // the walls are boxes: outer and inner face – the façade is half of it (garten-umbau2: the garage's sheet has its outer
      // face only – the inner one is another material; of the carport's timber every face is painted)
      fassade: r1(
        ar.fass === 'blech'
          ? fass.reduce((n, s) => n + s.wand, 0)
          : ar.fass === 'gebaelk'
            ? fass.reduce((n, s) => n + ges(s), 0)
            : fass.reduce((n, s) => n + s.wand, 0) / 2
      ),
      art: ar,
      dachfl: r1(gemessen ? DM.flaeche : auf),
      neig: Math.round(gemessen ? DM.neig : (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI),
      traufe: r1(DM.traufe),
      first: r1(DM.first),
      ortgang: r1(DM.ortgang),
      pult: r1(DM.pult),
      rand: r1(DM.rand),
      // its faces with their own pitch: a roofing must suit every one of them
      flaechen: DM.flaechen.map(f => ({ a: r1(f.a), neig: Math.round(f.neig) })),
      // garten-umbau2: what the roof wears as built (the mesh may wear a covering laid on before this reading), and whether a
      // covering's rows lie level on it as built
      dachMat: top ? (ALT.get(top.o) || { m: top.o.material }).m : null,
      reihen: dach.length > 0 && dach.every(s => reihenWaagerecht(s.o)),
    };
    TEILE.set(k, T);
    S.n++;
    S.ms += performance.now() - t0;
    // garten-umbau2: read anew for another phase, the meshes shown now wear at once what was laid on (before: only with the next
    // change of the draft – asking for the facts in between left the building as built)
    if (AKT[k]) anlegen(k, AKT[k]);
    return T;
  }
  // garten-umbau2: the base look of a building – null when it has none, or when the model is built that way already
  // (what was taken over as today lies over the built-in look)
  function grundVon(k) {
    const s = STDAN ? STD[k] : null,
      h = HEUTE[k] || null;
    if (!s && !h) return null;
    const T = teile(k);
    if (!T) return null;
    const g = {};
    if (h && h.dach && T.dach.length) g.dach = h.dach;
    // (built with that covering in level rows already: nothing to lay on)
    else if (
      s &&
      s.dach &&
      T.dach.length &&
      !(T.reihen && T.dachMat === (s.huette ? MATS.shingle : GB3D.mat('dach_' + s.dach, {})))
    ) {
      g.dach = s.dach;
      if (s.huette) g.huette = true;
    }
    if (h && h.farbe && T.fass.length) g.farbe = h.farbe;
    else if (s && s.farbe && T.fass.length) g.farbe = s.farbe;
    return g.dach || g.farbe ? g : null;
  }
  // the look to apply: the draft's change over the base
  function ziel(k) {
    const g = grundVon(k) || {},
      w = WUNSCH[k] || {},
      c = {};
    if (w.farbe || g.farbe) c.farbe = w.farbe || g.farbe;
    if (w.dach || g.dach) c.dach = w.dach || g.dach;
    if (!w.dach && g.dach && g.huette) c.huette = true;
    return c.farbe || c.dach ? c : null;
  }
  const gleich = (a, b) =>
    (!a && !b) || (!!a && !!b && a.farbe === b.farbe && a.dach === b.dach && !!a.huette === !!b.huette);
  // the geometry of a roof mesh with texture coordinates for a covering: in metres, u level along the eaves, v up the slope. The
  // meshes are merged boxes and prisms, every face with corners of its own, so a corner's normal is its face's.
  function dachGeo(g0) {
    let g = DGEO.get(g0);
    if (g) return g;
    g = g0.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position,
      nor = g.attributes.normal,
      uv = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        nx = nor.getX(i),
        ny = nor.getY(i),
        nz = nor.getZ(i),
        h = Math.hypot(nx, nz);
      if (h < 0.03) {
        uv[2 * i] = x;
        uv[2 * i + 1] = z;
      } else {
        // level along the face: (−nz, 0, nx) / h; up the face: (−nx·ny, h², −nz·ny) / h
        uv[2 * i] = (-nz * x + nx * z) / h;
        uv[2 * i + 1] = (-nx * ny * x + h * h * y - nz * ny * z) / h;
      }
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    DGEO.set(g0, g);
    return g;
  }
  // garten-umbau2: paint on sheet and on timber. Sheet: a twin of the sheet material – the same program (its patch and cache key go
  // along, as the year slider's grey twins do: gg/gg_projekte.js), the colour multiplies the sheet's picture (about a third
  // bright; garden/garage.js paints today's garage the same way), painted sheet shines less. Timber: a plain colour. One of each
  // per finish.
  const LACK = {};
  function lack(haut, id) {
    const key = haut + ':' + id;
    if (LACK[key]) return LACK[key];
    const f = GBKAT.FARBEN.find(e => e.id === id) || GBKAT.FARBEN[0];
    let m;
    if (haut === 'blech') {
      const c = new THREE.Color(f.hex);
      m = MAT.metal.clone();
      m.onBeforeCompile = MAT.metal.onBeforeCompile;
      m.customProgramCacheKey = MAT.metal.customProgramCacheKey;
      m.userData = MAT.metal.userData;
      m.color.setRGB(c.r / 0.34, c.g / 0.34, c.b / 0.34);
      m.metalness = 0.15;
      m.name = 'blech:' + id;
    } else m = plain({ color: f.hex, roughness: 0.75 });
    return (LACK[key] = m);
  }
  function anlegen(k, c) {
    const T = teile(k);
    if (!T) return;
    // garten-umbau (V21u): the old garage on the slab (phase 0, garden/garage.js) wears the garage's coat too
    if (k === 'garage') {
      const f = c && c.farbe ? GBKAT.FARBEN.find(e => e.id === c.farbe) : null;
      GARAGE.anstrich(f ? f.hex : null);
    }
    for (const o of T.fass) {
      if (!ALT.has(o)) ALT.set(o, { m: o.material, g: o.geometry });
      o.material = !(c && c.farbe)
        ? ALT.get(o).m
        : T.art.fass === 'bretter'
          ? GB3D.mat(T.senk ? 'fassV' : 'fassH', { farbe: c.farbe })
          : lack(T.art.fass, c.farbe);
    }
    for (const o of T.dach) {
      if (!ALT.has(o)) ALT.set(o, { m: o.material, g: o.geometry });
      const a = ALT.get(o);
      if (c && c.dach) {
        o.geometry = dachGeo(a.g);
        o.material = c.huette ? MATS.shingle : GB3D.mat('dach_' + c.dach, {});
      } else {
        o.geometry = a.g;
        o.material = a.m;
      }
    }
  }
  function setze(u) {
    WUNSCH = norm(u) || {};
    return lege();
  }
  // garten-umbau2: every building wears its look – the draft's change over its base (idempotent)
  function lege() {
    const ph = window.PHASE | 0;
    let n = 0;
    for (const k of KEYS) {
      if (!BUILD[k]) continue;
      // (asked before the look is worked out: reading the model anew for another phase takes back what was laid on)
      const T0 = TEILE.get(k),
        andere = !!T0 && T0.ph !== ph,
        c = ziel(k),
        had = AKT[k] || null,
        neuPh = andere && !!(c || had);
      if (!neuPh && gleich(c, had)) continue;
      anlegen(k, c);
      if (c) AKT[k] = c;
      else delete AKT[k];
      n++;
    }
    if (n) markDirty(false);
    return n > 0;
  }
  // garten-umbau2: the built-in base look, laid on when the garden mode first starts; it stays, like a draft's changes
  function standard(on) {
    if (on !== undefined && !!on !== STDAN) {
      STDAN = !!on;
      lege();
    }
    return STDAN;
  }
  // garten-umbau2: the looks taken over as today – only paint and covering count (no year, no state)
  function grundNorm(u) {
    const n = norm(u) || {},
      out = {};
    for (const k of Object.keys(n)) {
      out[k] = {};
      if (n[k].farbe) out[k].farbe = n[k].farbe;
      if (n[k].dach) out[k].dach = n[k].dach;
    }
    return out;
  }
  function grund(u) {
    const neu = grundNorm(u);
    if (JSON.stringify(neu) === JSON.stringify(HEUTE)) return false;
    HEUTE = neu;
    SAVE.set(KS, Object.keys(neu).length ? { v: 1, um: neu } : null);
    lege();
    markDirty(false);
    KERN.emit('gbbest:geaendert', { keys: ['umbau'] });
    return true;
  }
  const grundState = () => (Object.keys(HEUTE).length ? JSON.parse(JSON.stringify(HEUTE)) : null);
  // what this browser took over, from the start (a broken value: none)
  whenLoaded(() => {
    try {
      const v = SAVE.get(KS),
        neu = v && v.v === 1 ? grundNorm(v.um) : {};
      if (!Object.keys(neu).length || Object.keys(HEUTE).length) return;
      HEUTE = neu;
      lege();
    } catch (e) {
      console.warn('gb_umbau', e);
    }
  });
  KERN.on('gbau:modus', d => {
    if (!d || !d.on || STDAN) return;
    try {
      standard(true);
    } catch (e) {
      console.warn('gb_umbau', e);
    }
  });
  function fakten(k) {
    const T = teile(k);
    if (!T) return null;
    const a = AKT[k] || {},
      g = grundVon(k) || {},
      heute = k === 'garage' && T.ph < PHN.garage; // natur-haus2: the old tin garage – 4 × 4 m under a gable roof of sheet, nothing on it
    return {
      fassade: heute ? r1(GARAGE.blech) : T.fassade,
      satteldach: heute,
      dachfl: T.dachfl,
      neig: T.neig,
      kannFarbe: T.fass.length > 0,
      kannDach: T.dach.length > 0,
      // garten-umbau2: the kind of skin ('bretter' | 'blech' | 'gebaelk'); a roof whose covering lies on the rafters without boarding
      haut: T.art.fass,
      ohneSchalung: !T.art.schalung,
      senk: T.senk,
      farbe: a.farbe || '',
      dach: a.dach || '',
      grund: { farbe: g.farbe || '', dach: g.dach || '' },
      // … and what of it was taken over as today
      heute: { farbe: (HEUTE[k] || {}).farbe || '', dach: (HEUTE[k] || {}).dach || '' },
      // what comes off before a new covering goes on: the covering taken over as today, else what the photos show
      altDach: (HEUTE[k] || {}).dach || GBUMBAUREIN.HEUTE_DACH[k] || '',
      // garten-umbau2: metres of eaves, ridge, verges, upper edges of single slopes and edges of flat faces
      traufe: T.traufe,
      first: T.first,
      ortgang: T.ortgang,
      pult: T.pult,
      rand: T.rand,
      flaechen: T.flaechen,
    };
  }
  // garten-umbau2: a draft's rebuilding with the measures of each building [{ key, c, M }] – for the lists (gbau/gb_umbau_rein.js
  // material, text), the rebuild's part of the timber and material list as text, and its jobs for the project list by year
  function liste(u) {
    const U = norm(u) || {};
    return KEYS.filter(k => U[k] && BUILD[k])
      .map(k => ({ key: k, c: U[k], M: fakten(k) }))
      .filter(e => e.M);
  }
  const listeText = u => GBUMBAUREIN.text(liste(u));
  const jobs = (u, heute) => GBUMBAUREIN.jobs(u, k => (BUILD[k] ? fakten(k) : null), { heute });
  const aend = k => (AKT[k] ? Object.assign({}, AKT[k]) : null);
  // echt-bauen umbau: the building's hull is built anew (gbau/gb_huelle.js) – fn works on the model as built: what was laid on comes off
  // first, then the model is read again and wears it again (the new boards too)
  function huelle(k, fn) {
    const T = TEILE.get(k);
    if (T) for (const o of [...T.fass, ...T.dach]) zurueckMesh(o);
    TEILE.delete(k);
    if (BUILD[k]) BUILD[k].root.traverse(o => ALT.delete(o));
    fn();
    if (AKT[k]) teile(k);
  }
  return { KEYS, S, huelle, setze, fakten, aend, standard, liste, listeText, jobs, grund, grundState };
})();
window.GBUMBAU = GBUMBAU;
