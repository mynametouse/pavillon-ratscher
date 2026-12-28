// ===================== feat/garten-innen: the things in the planned buildings, in 3D (GGINNEN) =====================
// Falko, 3.12.2026: „… bis auf die Inneneinrichtung möglich sein, den Garten zu gestalten“. A planned building's loose furniture
// (gbau/gb_innen.js: B.innen.liste – the set or the list in o.moebel) stands as GGDINGE groups in the building's own group
// (GB3D.LIVE.get(id).group): they follow when it is moved, turned, rebuilt (other options: the group of the new build takes them over)
// or removed. Things of gbau/gb_innen.js's own (EIGEN: head rest, thermometer …) are built from their parts with GB3D's geometry and
// materials – no new shader programs. Loaded only when a furnished building is near (35 m) or chosen: nothing before, no fetch at the
// page's start; the per-frame callback returns at once while no planned building stands. Phones and tablets (coarse pointer, quality
// 'low') and the render tier 'schnell' get only what is used (seats, lamps) and the big things – no small things, no decoration.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { QUALITY } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { RENDER } from '../render/render.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GGDINGE } from './gg_dinge.js';
import { GGINNENRAUM } from './gg_innen_raum.js'; // natur-innen
import { GGINNENBUENDEL } from './gg_innen_buendel.js'; // natur-innen
import { GGINNENSCHATTEN } from './gg_innen_schatten.js'; // natur-innen
export const GGINNEN = (() => {
  const S = { gebaut: 0, dinge: 0, fehlt: 0, eigen: 0, ms: 0, lite: false }; // counted for the tests and the feature doc
  const NAH = 35;
  const rad = d => (d * Math.PI) / 180;
  // per building: { id, L, sig, group, things: [{ e, g, d, i }], wait }
  const ALL = new Map();
  const lite = () => QUALITY === 'low' || RENDER.tier === 'schnell';
  // on a phone: what one uses and what is big; small things and decoration stay away
  const zeigen = d =>
    !lite() || (d.nutzen || []).some(n => n.art !== 'nehmen') || (!d.klein && !GBINNEN.flach(d) && d.kat !== 'deko');
  // ---------------- own things: parts merged by material once, copies share geometry and materials ----------------
  const OWN = new Map();
  function eigen(id) {
    let P = OWN.get(id);
    if (!P) {
      const t0 = performance.now(),
        by = new Map(),
        g = new THREE.Group();
      for (const p of GBINNEN.teile(id)) {
        if (!by.has(p.m)) by.set(p.m, []);
        by.get(p.m).push(GB3D.geoOf(p));
      }
      for (const [m, list] of by) {
        const geo = list.length > 1 ? BufferGeometryUtils.mergeGeometries(list, false) : list[0];
        if (list.length > 1) for (const q of list) q.dispose();
        if (!geo) continue;
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, GB3D.mat(m, { farbe: 'natur' }));
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.userData.ding = id;
        if (m === 'glas') mesh.renderOrder = 2;
        g.add(mesh);
      }
      g.name = 'ding:' + id;
      g.userData.ding = id;
      P = { g };
      OWN.set(id, P);
      S.eigen++;
      S.ms = +(performance.now() - t0).toFixed(1);
    }
    const c = P.g.clone(true);
    c.userData.ding = id;
    return c;
  }
  function machen(id, cb) {
    const d = GBINNEN.ding(id);
    if (!d) return cb(null);
    if (d.bau === 'innen') return cb(eigen(id));
    GGDINGE.bau(id, cb, { schatten: FREI }); // natur-aussen: under the open sky a thing throws a shadow
  }
  // natur-aussen: a thing on its own in the garden (FREI: the one being loaded is one) sits on the ground – its soft shade as every planned
  // building has it (gbau/gb_echt.js; it goes with the thing's group, GBECHT.weg)
  let FREI = false;
  function schattig(L, d) {
    const E = window.GBECHT;
    if (L.it.typ !== 'ding') return;
    // what lies on the ground or stands low over it (a tray of candles, a bowl, a blanket): no grass grows through it
    const t = GGDINGE.finde(d),
      f = L.B.foot;
    if (t && t.kahl && f && !f.bare && window.GRASS && GRASS.bare) {
      f.bare = true;
      GRASS.bare('gbau:' + L.it.id, { c: [L.it.x, L.it.y], az: L.it.az, hx: f.hx + 0.02, hy: f.hy + 0.02 });
    }
    // (what hangs on a wall has no foot)
    if ((t && t.wand && t.hoch) || !E || !E.sitz || L.group.children.some(c => c.userData && c.userData.echt)) return;
    const B = GGDINGE.fuss(d);
    if (B) E.sitz(L.group, B);
  }
  function weg(t) {
    if (!t || !t.g) return;
    if (GBINNEN.EIGEN.some(q => q.id === t.e.d)) {
      if (t.g.parent) t.g.parent.remove(t.g);
    } else GGDINGE.weg(t.g);
    t.g = null;
  }
  // a thing where it stands in the building's group (three: x = local x, y = up, z = −local y)
  function stelle(t, zf) {
    const g = t.g,
      e = t.e;
    g.position.set(e.x, zf + (e.z || 0), -e.y);
    g.rotation.set(0, -rad(e.az - 90), 0);
    g.userData.innen = { i: t.i };
    if (t.d && t.d.seil) GGINNENRAUM.seil(t, g); // natur-innen: the cord from the rafters down to a lamp
    g.updateMatrixWorld(true);
  }
  // natur-innen: is – the colours of the cloths; planer „Ideen“: ts, ta, th – those of one loose thing (gg_dinge_ton.js)
  const farben = o => ['is', 'ts', 'ta', 'th'].map(k => (o && o[k]) || '').join();
  const sigOf = (I, it) => JSON.stringify(I.liste) + '|' + (lite() ? 1 : 0) + '|' + farben(it.o);
  // natur-innen: a thing is built once, that takes a few to some tens of milliseconds – a room full of new ones is furnished over a few frames, not in one
  // long one; the first of them stand at once
  const WARTE = []; // [the building's entry, its thing to make]
  function arbeite(ms) {
    const t0 = performance.now();
    while (WARTE.length && performance.now() - t0 < ms) {
      const [E, los] = WARTE.shift();
      if (ALL.get(E.id) === E) los(); // (else it was rebuilt or left meanwhile)
    }
  }
  // the things of one building made, or taken over from before (the same thing at the same index keeps its group)
  function lade(L) {
    const id = L.it.id,
      I = L.B.innen,
      old = ALL.get(id),
      zf = I.raum.zf,
      group = old ? old.group : new THREE.Group();
    if (old) GGINNENBUENDEL.loese(old); // natur-innen
    group.name = 'gginnen:' + id;
    if (group.parent !== L.group) L.group.add(group);
    const E = { id, L, sig: sigOf(I, L.it), group, things: [], wait: 0 };
    // registered before the things are made: a thing made at once (built, or a model already loaded) calls back right away
    ALL.set(id, E);
    const pool = new Map();
    if (old) for (const t of old.things) if (t.g) (pool.get(t.e.d) || pool.set(t.e.d, []).get(t.e.d)).push(t.g);
    I.liste.forEach((e, i) => {
      const d = GBINNEN.ding(e.d);
      // (planer „Ideen“: what somebody set up in the garden on its own – a statue, a gnome – stands there on a slow laptop too)
      if (!d || !(zeigen(d) || (i === 0 && L.it.typ === 'ding'))) return;
      const t = { e, g: null, d, i };
      E.things.push(t);
      const p = pool.get(e.d);
      if (p && p.length) {
        t.g = p.shift();
        GGDINGE.farbwelt(t.g, (L.it.o || {}).is, L.it.o); // natur-innen
        stelle(t, zf);
        return;
      }
      E.wait++;
      const los = () => {
        FREI = L.it.typ === 'ding'; // natur-aussen
        machen(e.d, da);
      };
      const da = g => {
        E.wait--;
        if (!g) {
          S.fehlt++;
          return;
        }
        // the building was rebuilt or left meanwhile: this copy is not wanted any more
        if (ALL.get(id) !== E || E.things.indexOf(t) < 0) {
          weg({ e, g });
          return;
        }
        t.g = g;
        if (farben(L.it.o).length > 3) GGDINGE.farbwelt(g, L.it.o.is, L.it.o); // natur-innen
        group.add(g);
        stelle(t, zf);
        S.dinge++;
        schattig(L, e.d); // natur-aussen
        KERN.emit('gginnen:ding', { id, i });
        markDirty(true);
      };
      if (L.it.typ === 'ding') los();
      else WARTE.push([E, los]);
    });
    arbeite(12);
    // what was not taken over goes
    for (const list of pool.values()) for (const g of list) weg({ e: { d: g.userData.ding }, g });
    S.gebaut++;
    KERN.emit('gginnen:geladen', { id });
    markDirty(true);
    return E;
  }
  function raeume(id) {
    const E = ALL.get(id);
    if (!E) return;
    GGINNENBUENDEL.loese(E); // natur-innen
    GGINNENSCHATTEN.weg(E.group); // natur-innen
    for (const t of E.things) weg(t);
    E.things = [];
    if (E.group.parent) E.group.parent.remove(E.group);
    ALL.delete(id);
    KERN.emit('gginnen:weg', { id });
    markDirty(true);
  }
  // ---------------- per frame (throttled): what stands, what is near or chosen ----------------
  let acc = 0;
  const gewaehlt = id =>
    (GBAU.ui && GBAU.ui.sel === id) || (window.GG && GG.sel && GG.sel.art === 'bau' && GG.sel.id === id);
  function takt(dt) {
    if (WARTE.length) arbeite(8); // natur-innen
    if (!GB3D.LIVE.size && !ALL.size) return;
    acc += dt;
    if (acc < 0.25) return;
    acc = 0;
    const o = KERN.where ? KERN.where() : null;
    for (const [id, L] of GB3D.LIVE) {
      const I = L.B.innen,
        E = ALL.get(id);
      if (!I || L.own) {
        if (E) raeume(id);
        continue;
      }
      if (E) {
        if (E.L !== L || E.sig !== sigOf(I, L.it)) lade(L);
        continue;
      }
      if (!I.liste.length && !(I.raum.eingebaut || []).length) continue;
      const nah = o && Math.hypot(o[0] - L.it.x, o[1] - L.it.y) < NAH;
      // feat/einrichtung-draussen: a thing on its own in the garden (gbau/gb_katalog.js 'ding') is all there is of it – seen from afar too
      if (nah || gewaehlt(id) || L.it.typ === 'ding') lade(L);
    }
    for (const id of [...ALL.keys()]) if (!GB3D.LIVE.has(id)) raeume(id);
    // „Aufbau zeigen“ (gg/gg_aufbau.js) hides the building's own children while it shows a phase: the things belong to the last one
    const A = window.GBAUFBAU && GBAUFBAU.stand ? GBAUFBAU.stand() : null;
    for (const E of ALL.values()) {
      let vis = true;
      if (A && A.id === E.id && A.n != null) {
        const P = GBAUFBAU.phasenVon(E.L.B),
          ph = P[A.n - 1];
        vis = !ph || ph.ph >= 8;
      }
      if (vis && window.GBBUENDEL && !window.GBBUENDEL.innen(E.L)) vis = false; // garten-buendel-plan: a closed house seen from far
      if (vis && !GGINNENBUENDEL.sichtbar(E.L)) vis = false; // natur-innen: no opening faces the camera
      GGINNENBUENDEL.takt(E); // natur-innen: one mesh per material while nobody furnishes
      GGINNENSCHATTEN.takt(E); // natur-innen: the soft shades where things touch
      if (E.group.visible !== vis) {
        E.group.visible = vis;
        markDirty(true);
      }
    }
    S.lite = lite();
  }
  KERN.tick(takt, 'gg/gg_innen');
  // ---------------- for the others (gg/gg_nutzen.js, the furnishing, the tests) ----------------
  // the things of a building: [{ e, g, d, i }] (g null while it loads)
  const dinge = id => (ALL.get(id) ? ALL.get(id).things : []);
  // building frame → site: [x, y] and the ground under the building
  function welt(id, x, y) {
    const L = GB3D.LIVE.get(id);
    return L ? GB3D.toSite(L.r, x, y) : null;
  }
  // what one building costs in 3D (tests, the feature doc)
  function info(id) {
    const E = ALL.get(id);
    if (!E) return null;
    let tris = 0,
      meshes = 0;
    E.group.traverse(m => {
      if (!m.isMesh || m.userData.ruht) return; // natur-innen: ruht – drawn by its room's merged mesh
      meshes++;
      const ge = m.geometry;
      tris += (ge.index ? ge.index.count : ge.attributes.position.count) / 3;
    });
    return {
      n: E.things.length,
      da: E.things.filter(t => t.g).length,
      wait: E.wait,
      dinge: E.things.map(t => t.e.d),
      tris: Math.round(tris),
      meshes,
      sichtbar: E.group.visible,
      inGruppe: E.group.parent === E.L.group,
    };
  }
  return {
    S,
    ALL,
    dinge,
    welt,
    info,
    lade: id => {
      const L = GB3D.LIVE.get(id);
      return L && L.B.innen ? lade(L) : null;
    },
    gruppe: id => (ALL.get(id) ? ALL.get(id).group : null),
    lite,
    // a copy of one of gbau/gb_innen.js's own things (the library's picture, tools/garten/bilder.py) – null for any other id
    eigen: id => (GBINNEN.EIGEN.some(q => q.id === id) ? eigen(id) : null),
  };
})();
window.GGINNEN = GGINNEN;
