// ===================== garten-buendel-fern (16.12.2026): small things far away cost no draw call in the orbit and plan views (FERN) =====================
// Falko, 15.12.: „Flüssiger und echter“ – on his laptop (onboard graphics) every draw call costs CPU time before the chip does anything.
// CULL (core/assets.js, V17g) moves small meshes (under 4 m across) to a layer no camera draws when they are far – but only while walking.
// „Garten gestalten“ lives in the orbit view (the Vogelblick, 68–74 m away) and the plan (90 m above): there a cup, a hinge, a saw's guide
// is under two pixels and still costs a call. FERN decides there by the size a mesh has on screen (render/fern_rein.js: radius / distance ×
// the view's pixel scale): under 1.9 px it goes to CULL's layer, what can glow at a quarter of that. CULL.update calls it in the orbit and
// plan views; CULL.scan's list (meshes under 4 m across, not instanced) is the one both use, so the layers stay CULL's (walking takes over
// at once: CULL.last is reset). Never culled here: planned things (gbau, their doors), the planner's plants, the garden mode's helpers
// (gg-*), shade meshes (userData.echt), the thing chosen in the garden mode (all of it); of each thing of today its largest piece stays,
// so every thing of today stays visible and can be clicked from any distance (gg/gg_bestand.js picks with a ray that skips CULL's
// layer). Besides, what lies inside a closed building of today (furniture, shelves, cupboards – ZU below) is left out while the eye is
// outside and more than 40 m from it and none of its doors is open. A mesh on CULL's layer drops out of the sun's shadow pass too (its
// shadow is as small, or inside a house); when shadow casters come back (zooming
// in, back on foot) a new shadow map is asked for, at most every 0.7 s. ?nobuendelfern switches it off: these views draw everything, as
// before; ?nocull switches CULL and FERN off.
import * as THREE from 'three';
import { R } from '../core/head.js';
import { CULL, markDirty } from '../core/assets.js';
import { GERAET } from '../boot/geraet.js';
import { FERNREIN } from './fern_rein.js';

export const FERN = (() => {
  const S = {
    on: !/[?&]nobuendelfern\b/.test(location.search),
    aktiv: false, // the last frame was decided here (the orbit or plan view)
    list: null, // CULL.list the marks belong to
    last: new THREE.Vector3(1e9, 0, 0),
    sk: 0,
    key: '',
    t: 0,
    n: 0, // culled here in the last decision
    nSh: 0, // … of them casting a shadow
    shT: 0,
    shTimer: 0,
    ms: 0, // the last decision's milliseconds (tests, the feature doc)
  };
  const _v = new THREE.Vector3();
  // never culled here: planned things and their doors, the planner, the garden mode's helpers, shade meshes; the thing of today or the
  // building of today a mesh belongs to (top) – the selection is checked per decision
  function markOne(e) {
    let fx = false,
      top = null,
      heute = null;
    for (let a = e.o; a; a = a.parent) {
      const u = a.userData || {},
        nm = a.name || '';
      if (
        u.gbau != null ||
        u.echt ||
        nm.startsWith('gbau:') ||
        nm.startsWith('gplan') ||
        nm.startsWith('gg-') ||
        (typeof u.door === 'string' && u.door.startsWith('gbau:'))
      ) {
        fx = true;
        break;
      }
      if (!top && (u.heute != null || u.bldRoot)) top = a;
      if (!heute && u.heute != null) heute = a;
    }
    e.fx = fx;
    e.top = top;
    e.heute = heute;
    e.big = false;
  }
  function markAll(L) {
    for (const e of L) if (e.fx === undefined || e.heute === undefined) markOne(e);
    // of each thing of today its largest piece stays drawn (and clickable)
    const keep = FERNREIN.groesste(L.map(e => ({ k: e.fx || !e.heute ? null : e.heute.uuid, r: e.r })));
    L.forEach((e, i) => (e.big = keep.has(i)));
    S.list = L;
  }
  const selKey = () => {
    const G = window.GG;
    const s = G && G.on && G.sel;
    return s ? s.art + ':' + s.id : '';
  };
  const chosen = (e, key) => {
    if (!key || !e.top) return false;
    const u = e.top.userData,
      i = key.indexOf(':'),
      art = key.slice(0, i),
      id = key.slice(i + 1);
    return (art === 'heute' && String(u.heute) === id) || (art === 'bestand' && String(u.bldRoot) === id);
  };
  // ---- inside a closed building of today: from far outside (more than INNEN_D from its middle, no door of it open) one sees no
  // furniture through the roof and hardly any through a window – the brief: „from 70 m above the roof you cannot“. ZU: buildings with
  // walls all round (the workshop's lean-to and the carport are open, the greenhouse is glass). Footprints from the planner's site
  // (gplan/gplan.js site(): where the buildings of today stand in this draft, moved or not).
  const ZU = new Set(['bungalow', 'holzhaus', 'washhouse', 'garage']),
    INNEN_D = 40;
  let siteObj = null,
    haeuser = null;
  function haeuserJetzt() {
    let s = null;
    try {
      s = window.GPLAN && GPLAN.site ? GPLAN.site() : null;
    } catch (e) {
      s = null;
    }
    if (!s || !s.buildings) return null;
    if (s === siteObj) return haeuser;
    siteObj = s;
    const M = new Map();
    for (const b of s.buildings) {
      if (!ZU.has(b.key) || !b.foot || b.foot.length < 3) continue;
      const h = M.get(b.key) || { k: b.key, rects: [], pts: [] };
      h.rects.push(b.foot);
      h.pts.push(...b.foot);
      M.set(b.key, h);
    }
    for (const h of M.values()) {
      h.c = [h.pts.reduce((a, q) => a + q[0], 0) / h.pts.length, h.pts.reduce((a, q) => a + q[1], 0) / h.pts.length];
      h.rad = Math.max(...h.pts.map(q => Math.hypot(q[0] - h.c[0], q[1] - h.c[1])));
      h.zf = window.KERN && KERN.ground ? KERN.ground(h.c[0], h.c[1]) || 0 : 0;
    }
    haeuser = M;
    return M;
  }
  const _b = new THREE.Box3();
  // the building of today whose inside a mesh is (cached until the buildings move), or null
  function innen(e, H) {
    if (e.inS === siteObj) return e.inK;
    e.inS = siteObj;
    e.inK = null;
    const k = e.top && e.top.userData.bldRoot,
      h = k && H.get(k),
      g = e.o.geometry;
    if (!h || !g) return null;
    if (!g.boundingBox) g.computeBoundingBox();
    _b.copy(g.boundingBox).applyMatrix4(e.o.matrixWorld);
    // three.js: x = x, y = up, z = −y
    if (FERNREIN.innen([_b.min.x, _b.max.x, -_b.max.z, -_b.min.z, _b.min.y, _b.max.y], h.rects, h.zf)) e.inK = k;
    return e.inK;
  }
  // the closed buildings whose inside is not seen from p: the eye outside, far, none of their doors open
  function zuVon(p, H) {
    const out = new Set();
    if (!H) return out;
    const x = p.x,
      y = -p.z;
    for (const h of H.values()) {
      if (h.rects.some(P => FERNREIN.inPoly(x, y, P)) || Math.hypot(x - h.c[0], y - h.c[1], p.y - h.zf) < INNEN_D)
        continue;
      let offen = false;
      for (const d of Object.values(window.DOORS || {}))
        if (
          d &&
          d.pos &&
          (d.t > 0.02 || d.target > 0) &&
          Math.hypot(d.pos[0] - h.c[0], d.pos[1] - h.c[1]) < h.rad + 0.8
        )
          offen = true;
      if (!offen) out.add(h.k);
    }
    return out;
  }
  // ---- altlasten (23.12.2026): on foot, too, the furniture of a closed house is not drawn – by day, from more than GEH_D m outside its walls. Since the
  // rooms were furnished in detail (V23b to V25) they are 420,000 triangles; from the garden gate 163,000 of them lay behind walls, 17 calls (counted in
  // node, tier „hoch“). What one sees of a room is what hangs at its windows: curtains carry no mark (garden/details_haus2_innen.js) and stay. In the evening the lit rooms show
  // from afar and everything stays; a door that opens brings all of it back. ----
  // (v59: fifteen metres on the tiers below „hoch“ – from the gate the furniture of all houses round the garden was in the picture, a tenth of its triangles)
  const GEH_D = () => (window.RENDER && window.RENDER.tier !== 'hoch' ? 15 : 22);
  // the building a mesh lies in: the one it was made for (userData.drin), or the one its box fits into
  function drin(o, H, box = _b) {
    const g = o.geometry,
      u = o.userData.drin;
    if (u) return H.has(u) ? u : null;
    if (!g) return null;
    if (!g.boundingBox) g.computeBoundingBox();
    box.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
    const B = [box.min.x, box.max.x, -box.max.z, -box.min.z, box.min.y, box.max.y];
    for (const h of H.values()) if (FERNREIN.innen(B, h.rects, h.zf)) return h.k;
    return null;
  }
  // (kept until the buildings move)
  function haus(e, H) {
    if (e.gS !== siteObj) {
      e.gS = siteObj;
      e.gK = drin(e.o, H);
    }
    return e.gK;
  }
  // may anything in it be seen from outside through a door?
  function auf(h) {
    for (const d of Object.values(window.DOORS || {}))
      if (d && d.pos && (d.t > 0.02 || d.target > 0) && Math.hypot(d.pos[0] - h.c[0], d.pos[1] - h.c[1]) < h.rad + 0.8)
        return true;
    if (h.k === 'garage' && window.GARAGE)
      for (const L of window.GARAGE.leaves || []) if (L.want > 0.02 || L.t > 0.02) return true;
    return false;
  }
  // CULL.update on foot: null, or which entries of its list stand in a house one does not look into from p
  function gehend(p) {
    if (!S.on || (window.DN && DN.active && DN.state && DN.state.sunEl < 4)) return null;
    const H = haeuserJetzt();
    if (!H) return null;
    const x = p.x,
      y = -p.z,
      cam = window.GAME && GAME.cam,
      // (through the field glasses, or with a long lens, a window is as near as it looks: 1 at the walker's view of 60° and wider)
      weit = GEH_D() * Math.max(1, 0.577 / Math.tan((((cam && cam.fov) || 60) * Math.PI) / 360)),
      zu = new Set();
    for (const h of H.values()) if (FERNREIN.abstand(x, y, h.rects) > weit && !auf(h)) zu.add(h.k);
    if (!zu.size) return null;
    if (CULL.list !== S.list) markAll(CULL.list);
    const key = selKey();
    return e => !e.fx && zu.has(haus(e, H)) && !chosen(e, key);
  }
  function shadowSoon() {
    const now = performance.now();
    if (now - S.shT > 700) {
      S.shT = now;
      markDirty(true);
    } else if (!S.shTimer)
      S.shTimer = setTimeout(() => {
        S.shTimer = 0;
        S.shT = performance.now();
        markDirty(true);
      }, 700);
  }
  // one decision for camera position p (CULL.update in the orbit and plan views; GAME.shot through VEG.update)
  function update(p, now = performance.now()) {
    const t0 = performance.now(),
      cam = window.GAME && GAME.cam,
      // (planer/scharf: on a phone in points of the page, of which it draws up to two for one: what was too small to be seen there still is)
      H = ((R.domElement && R.domElement.height) || 760) / (GERAET.finger ? R.getPixelRatio() : 1),
      sk = FERNREIN.skala(H, (cam && cam.fov) || 45),
      key = selKey(),
      dunkel = !!(window.DN && DN.active && DN.state && DN.state.sunEl < 4);
    S.aktiv = true;
    if (CULL.list !== S.list) markAll(CULL.list);
    else if (p.distanceToSquared(S.last) < 1 && sk === S.sk && key === S.key && now - S.t < 400) return;
    S.last.copy(p);
    S.sk = sk;
    S.key = key;
    S.t = now;
    const bit = 1 << CULL.BIT,
      HS = haeuserJetzt(),
      zu = zuVon(p, HS);
    let n = 0,
      nSh = 0,
      nIn = 0,
      back = false;
    for (const e of CULL.list) {
      let far = false;
      // (v26-fluss: the wick and the flame in a lantern: of a planned thing goes only what is two pixels or so across, and only by day – it may be lit)
      if (e.fx) {
        if (!dunkel && e.r < 0.05)
          far = FERNREIN.klein(e.r, _v.copy(e.c).applyMatrix4(e.o.matrixWorld).distanceTo(p), sk, false, 1.2);
      } else if (!e.big && !chosen(e, key)) {
        // the size as it is now (a mesh scaled or given another geometry since CULL's scan: its sphere and scale of this moment)
        const g = e.o.geometry,
          bs = g && (g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere)),
          m = e.o.matrixWorld.elements,
          sc = Math.sqrt(
            Math.max(
              m[0] * m[0] + m[1] * m[1] + m[2] * m[2],
              m[4] * m[4] + m[5] * m[5] + m[6] * m[6],
              m[8] * m[8] + m[9] * m[9] + m[10] * m[10]
            )
          ),
          fr = e.o.userData.fernO || e.o.userData.fernR, // (fernO: from above only, v26-fluss)
          r = bs && bs.radius > 0 ? (fr > 0 ? Math.min(bs.radius, fr) : bs.radius) * sc : e.r,
          d = _v
            .copy(bs ? bs.center : e.c)
            .applyMatrix4(e.o.matrixWorld)
            .distanceTo(p);
        far = FERNREIN.klein(r, d, sk, e.g && dunkel); // (v26-fluss: a lamp that is not lit by day is no larger than anything else)
        if (!far && zu.size && e.top && e.top.userData.bldRoot && zu.has(innen(e, HS))) {
          far = true;
          nIn++;
        }
      }
      if (far !== e.far) {
        e.far = far;
        e.o.layers.mask = e.o.userData.fort ? 0 : far ? bit : 1; // (fort: core/assets.js)
        if (!far && e.o.castShadow) back = true;
      }
      if (far) {
        n++;
        if (e.o.castShadow) nSh++;
      }
    }
    CULL.n = n;
    CULL.last.set(1e9, 0, 0); // walking decides anew on its first frame
    S.n = n;
    S.nSh = nSh;
    S.nIn = nIn;
    S.zu = [...zu];
    if (back) shadowSoon();
    S.ms = performance.now() - t0;
  }
  // the view left the orbit and plan views: CULL takes over (walking) or draws everything; casters it brings back want a new shadow map
  function aus() {
    if (!S.aktiv) return;
    S.aktiv = false;
    S.last.set(1e9, 0, 0);
    if (S.nSh) shadowSoon();
    S.n = S.nSh = 0;
  }
  return {
    get on() {
      return S.on && CULL.on;
    },
    PX: FERNREIN.PX,
    update,
    aus,
    gehend,
    // render/farb_buendel.js: does this mesh stand in a house (one that can be closed)?
    drinnen(o) {
      const H = haeuserJetzt();
      return !!H && !!drin(o, H);
    },
    // tests and the console: the state of the last decision
    stat: () => ({
      on: S.on && CULL.on,
      aktiv: S.aktiv,
      n: S.n,
      nSh: S.nSh,
      nIn: S.nIn || 0,
      zu: S.zu || [],
      list: CULL.list.length,
      big: CULL.list.filter(e => e.big).length,
      fx: CULL.list.filter(e => e.fx).length,
      ms: +S.ms.toFixed(2),
      sk: +S.sk.toFixed(1),
    }),
    S,
  };
})();
window.FERN = FERN;
