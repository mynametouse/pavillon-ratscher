// ===================== garten-echt 2: planned things sit on the ground – their soft shade, drawn (GBECHT) =====================
// Falko, 15.12.2026 (laptop, graphics tier „mittel“ / „schnell“): „Sieht nicht echt genug aus“. gbau/gb_echt_rein.js works out where
// the ground under and round a thing sees less of the sky; here that shade is drawn: one small flat mesh per planned thing, a child
// of the thing's group (it moves, hides and goes with it – gbau/gb_3d.js calls sitz() when it builds a thing and weg() when it drops
// one, two marked lines). The material is a copy of the figures' soft ground shadow (npc/npc.js: the same shader text, so the same
// program – no new one; without figures in the scene there is no shade). Nothing is loaded, nothing runs before a thing is planned,
// no tick: how dark the shade is follows the sun when a frame is drawn anyway (deep under a grey sky, lighter in sunshine, where
// the cast shadows do the work). ?noecht leaves it out; GBECHT.schalte(false) takes it away and brings it back (tests, pictures).
// The garden of today gets the same while the garden mode is on (a planned house with a shade beside a bungalow without one would
// look wrong the other way round): one mesh for the buildings (not the pavilion: its ground has baked sky light) and the trees as
// GPLAN.site() lists them – where they stand in the draft, without what was taken away or felled, the crowns lighter while bare.
// Built when the mode starts, anew when the site or the day changes, gone with „Beenden“.
import * as THREE from 'three';
import { QS, scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { sun } from '../garden/env.js';
import { BLOBS } from '../npc/npc.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBECHTREIN } from './gb_echt_rein.js';
export const GBECHT = (() => {
  // S: an – drawn at all; n, tris – meshes and triangles standing; ms – the last one's arithmetic; builds; s – the strength now
  // heute: the garden of today's mesh – its triangles (0: none), buildings and trees in it, how often built
  const S = {
    an: !QS.has('noecht'),
    n: 0,
    tris: 0,
    ms: 0,
    builds: 0,
    s: 0,
    heute: { tris: 0, bau: 0, baum: 0, laub: 1, builds: 0, ms: 0 },
    pflanzen: 0, // triangles under the planner's plants
  };
  // a layer's darkest: under a grey sky (all light comes from the sky) and in full sun (a share of the light only)
  const TIEF = GBECHTREIN.TIEF,
    SONNE = 0.46,
    A0 = 0.62 * 0.875; // the blob shader's own factor in its middle (npc/npc.js BLOBM, v = 0.5)
  let MATERIAL = null,
    bild = -1;
  function material() {
    if (MATERIAL) return MATERIAL;
    const b = BLOBS.find(q => q.m && q.m.material && q.m.material.isShaderMaterial);
    if (!b) return null;
    MATERIAL = b.m.material.clone();
    MATERIAL.name = 'gbecht';
    MATERIAL.uniforms.s.value = S.s = TIEF / A0;
    return MATERIAL;
  }
  // once per frame drawn (the first of our meshes in it): the strength by the sun's light of the moment
  function licht(r) {
    const f = r && r.info ? r.info.render.frame : -2;
    if (f === bild || !MATERIAL) return;
    bild = f;
    const w = Math.min(1, Math.max(0, sun.intensity / 2.6));
    const ST = window.STIMMUNG; // natur-stimmung: under the ground mist the shade on the ground pales
    MATERIAL.uniforms.s.value = S.s =
      ((TIEF + (SONNE - TIEF) * w) / A0) * (ST ? 1 - 0.75 * Math.min(1, ST.S.nebel * 1.4) : 1);
    // another day (the season's leaves): the garden of today's shade anew, after this frame
    if (HEUTE.mesh && tag() !== HEUTE.tag) setTimeout(heute, 0);
    // the planner's plants hidden („Vorher“, the planner's switch): their shade with them
    if (PFL.mesh) PFL.mesh.visible = !(GPLAN.state && GPLAN.state.show === false);
  }
  const NIE = () => {};
  function mesh(N, name) {
    const m = material();
    if (!m || !N) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(N.pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(N.uv, 2));
    g.setIndex(new THREE.BufferAttribute(N.idx, 1));
    g.computeBoundingSphere();
    const me = new THREE.Mesh(g, m);
    me.name = name;
    me.renderOrder = -1; // before everything else that is see-through (glass, wire, water drawn later lie over it)
    me.castShadow = me.receiveShadow = false;
    me.raycast = NIE; // never picked: a click on the lawn beside a house is a click on the lawn
    me.userData.noMerge = true;
    me.userData.echt = N.n;
    me.onBeforeRender = licht;
    return me;
  }
  // gbau/gb_3d.js add(): a thing's group has its meshes – its shade on the ground joins them. → the mesh or null
  function sitz(group, B) {
    if (!S.an || !group || !B) return null;
    try {
      const t0 = performance.now(),
        me = mesh(GBECHTREIN.netz(B), 'gbecht:boden');
      S.ms = +(performance.now() - t0).toFixed(2);
      if (!me) return null;
      group.add(me);
      S.builds++;
      S.n++;
      S.tris += me.userData.echt;
      return me;
    } catch (e) {
      // never in the way of building a thing
      if (!S.err) console.warn('gbecht', e);
      S.err = String((e && e.message) || e);
      return null;
    }
  }
  // gbau/gb_3d.js drop(): the thing goes – its shade's geometry is given back
  function weg(group) {
    if (!group) return;
    for (const c of group.children.slice())
      if (c.userData && c.userData.echt) {
        group.remove(c);
        c.geometry.dispose();
        S.n--;
        S.tris -= c.userData.echt;
      }
  }
  // ---------------- the sun's shadow box in the Vogelblick (game/game.js, marked line) ----------------
  // It covered ±16 m round the view's target only; the garden mode starts 68 m away over the whole garden – on „schnell“ (no far
  // shadows) half the view stood without a shadow, on „mittel“ the coarse far tiles drew it. From far the box is half as wide as
  // 0.7 × the distance, in steps of 8 m (each step one new shadow map – none while turning round the target), at most ±64 m.
  // Switched off (?noecht, schalte(false)): 16 m as before. → the half width (m)
  // Lead (16.12.2026): only while the garden mode is on (HEUTE.on) – the orbit view elsewhere keeps its ±16 m, its cost is unmeasured
  const kasten = r =>
    S.an && HEUTE.on && Number.isFinite(r) ? Math.min(64, Math.max(16, Math.ceil((r * 0.7) / 8) * 8)) : 16;
  // ---------------- the garden of today: its buildings and trees, while the garden mode is on ----------------
  const HEUTE = { mesh: null, site: null, tag: -1, laub: -1, on: false },
    ART = { carport: 'offen', werkstatt: 'offen', greenhouse: 'glas' };
  // the game's day as garden/laub_jahr.js counts it: the clock's day and the date's offset („Jahreszeit“ sets the date by DN.e0)
  const tag = () =>
    (window.DN ? Number(window.DN.e0) || 0 : 0) +
    (window.CLOCK && Number.isFinite(window.CLOCK.t) ? Math.floor(window.CLOCK.t / 1440) : 0);
  // how much of their leaves the garden's trees carry today (garden/laub_jahr.js; without it: all)
  function laub() {
    try {
      const J = window.LAUBJAHR && window.LAUBJAHR.jetzt ? window.LAUBJAHR.jetzt() : null,
        A = J && J.arten ? Object.values(J.arten) : [];
      if (!A.length) return 1;
      return (
        A.reduce((s, a) => s + (a.sichtbar === false ? 0 : Number.isFinite(a.anteil) ? a.anteil : 1), 0) / A.length
      );
    } catch (e) {
      return 1;
    }
  }
  function heuteWeg() {
    if (!HEUTE.mesh) return;
    scene.remove(HEUTE.mesh);
    HEUTE.mesh.geometry.dispose();
    HEUTE.mesh = null;
    HEUTE.site = null;
    S.heute.tris = S.heute.bau = S.heute.baum = 0;
    markDirty();
  }
  // v25-blick: in construction phase 0 the workshop is the open lean-to of the photos (garden/workshop.js T0), not the hall of the plan. The hall's outline,
  // twice as wide and deep and shaded like a closed house, lay round the small roof on the lawn as a dark green cloud (and black on its floor)
  function schlepp() {
    const B = window.BUILD && window.BUILD.werkstatt,
      T = window.WORKS && window.WORKS.T0;
    if (!B || !T || (window.PHASE | 0) > 0) return null;
    return [
      [T.LX0, T.LX1],
      [T.LX1, T.EX1],
    ].map(([x0, x1]) => ({
      foot: [
        [x0, T.LYB],
        [x1, T.LYB],
        [x1, T.LYF],
        [x0, T.LYF],
      ].map(p => B.tf(p[0], p[1])),
      h: 2.2,
      art: 'offen',
    }));
  }
  // built anew when the site (a building moved or taken away, a tree felled or put right), the day or the leaves changed
  function heute() {
    if (!HEUTE.on || !S.an) return heuteWeg();
    try {
      const site = GPLAN.site(),
        t = tag();
      if (HEUTE.mesh && site === HEUTE.site && t === HEUTE.tag) return;
      const lb = Math.round(laub() * 20) / 20;
      if (HEUTE.mesh && site === HEUTE.site && lb === HEUTE.laub) {
        HEUTE.tag = t;
        return;
      }
      const t0 = performance.now(),
        heuteWerk = schlepp(), // v25-blick
        bau = site.buildings
          .filter(b => b.key !== 'pavillon')
          // natur-boden: the workshop's third outline is the ground of its band saw, no house – it lay on the lawn as a black cloud
          .filter((b, i, L) => !(b.key === 'werkstatt' && L.findIndex(q => q.key === b.key) + 2 === i))
          .filter(b => !(heuteWerk && b.key === 'werkstatt'))
          .map(b => ({ foot: b.foot, h: b.h, art: ART[b.key] || 'zu' }))
          .concat(heuteWerk || []),
        baum = site.trees,
        boden = (x, y) => {
          const z = KERN.ground ? KERN.ground(x, y) : 0;
          return Number.isFinite(z) ? z : 0;
        },
        me = mesh(GBECHTREIN.bestand(bau, baum, lb, boden), 'gbecht:heute');
      heuteWeg();
      HEUTE.site = site;
      HEUTE.tag = t;
      HEUTE.laub = lb;
      if (!me) return;
      scene.add(me);
      HEUTE.mesh = me;
      S.heute.tris = me.userData.echt;
      S.heute.bau = bau.length;
      S.heute.baum = baum.length;
      S.heute.laub = lb;
      S.heute.builds++;
      S.heute.ms = +(performance.now() - t0).toFixed(1);
      markDirty();
    } catch (e) {
      if (!S.err) console.warn('gbecht heute', e);
      S.err = String((e && e.message) || e);
    }
  }
  // ---------------- the planner's plants (trees and shrubs of the plan), while the garden mode is on ----------------
  const PFL = { mesh: null, key: '' },
    STRAUCH = new Set(['strauch']),
    MIT = new Set(['baum', 'kleinbaum', 'strauch']);
  function pflanzenWeg() {
    if (!PFL.mesh) return;
    scene.remove(PFL.mesh);
    PFL.mesh.geometry.dispose();
    PFL.mesh = null;
    PFL.key = '';
    S.pflanzen = 0;
    markDirty();
  }
  function pflanzen() {
    if (!HEUTE.on || !S.an || !GPLAN.state || !Array.isArray(GPLAN.state.items)) return pflanzenWeg();
    try {
      const L = [];
      GPLAN.state.items.forEach((it, i) => {
        const f = GPLAN.info ? GPLAN.info(i) : null;
        if (!f || !f.p || !MIT.has(f.p.schicht) || f.alter === null || !f.jetzt) return;
        L.push({ x: it.x, y: it.y, r: f.jetzt.w / 2, h: f.jetzt.h, strauch: STRAUCH.has(f.p.schicht) });
      });
      const key = JSON.stringify(L.map(q => [q.x, q.y, +q.r.toFixed(2), +q.h.toFixed(1), q.strauch ? 1 : 0]));
      if (PFL.mesh && key === PFL.key) return;
      pflanzenWeg();
      PFL.key = key;
      const boden = (x, y) => {
          const z = KERN.ground ? KERN.ground(x, y) : 0;
          return Number.isFinite(z) ? z : 0;
        },
        me = mesh(GBECHTREIN.pflanzen(L, boden), 'gbecht:pflanzen');
      if (!me) return;
      me.visible = !(GPLAN.state && GPLAN.state.show === false);
      scene.add(me);
      PFL.mesh = me;
      S.pflanzen = me.userData.echt;
      markDirty();
    } catch (e) {
      if (!S.err) console.warn('gbecht pflanzen', e);
      S.err = String((e && e.message) || e);
    }
  }
  KERN.on('gbau:modus', d => {
    HEUTE.on = !!(d && d.on);
    heute();
    pflanzen();
  });
  for (const ev of ['gplan:geaendert', 'gplan:zeitraffer', 'gplan:daten'])
    KERN.on(ev, () => {
      if (HEUTE.on) pflanzen();
    });
  for (const ev of ['gbau:geaendert', 'gbbest:geaendert', 'gbau:entwurf'])
    KERN.on(ev, () => {
      if (HEUTE.on) heute();
    });
  // all planned things and the garden of today with (true) or without (false) their shade – for comparing; → the number of
  // meshes at planned things
  function schalte(an) {
    an = !!an;
    const G = window.GB3D;
    if (an === S.an || !G || !G.LIVE) return S.n;
    S.an = an;
    for (const L of G.LIVE.values()) {
      weg(L.group);
      if (an) sitz(L.group, L.B);
    }
    heute();
    pflanzen();
    markDirty();
    return S.n;
  }
  return { S, sitz, weg, schalte, heute, pflanzen, kasten, material, TIEF, SONNE };
})();
window.GBECHT = GBECHT;
