// ===================== garten-buendel-fern (16.12.2026): small things far away cost no draw call in the orbit and plan views (FERN) =====================
// Falko, 15.12.: „Flüssiger und echter“ – on his laptop (onboard graphics) every draw call costs CPU time before the chip does anything.
// CULL (core/assets.js, V17g) moves small meshes (under 4 m across) to a layer no camera draws when they are far – but only while walking.
// „Garten gestalten“ lives in the orbit view (the Vogelblick, 68–74 m away) and the plan (90 m above): there a cup, a hinge, a saw's guide
// is under two pixels and still costs a call. FERN decides there by the size a mesh has on screen (render/fern_rein.js: radius / distance ×
// the view's pixel scale): under 1.5 px it goes to CULL's layer, what can glow at a quarter of that. CULL.update calls it in the orbit and
// plan views; CULL.scan's list (meshes under 4 m across, not instanced) is the one both use, so the layers stay CULL's (walking takes over
// at once: CULL.last is reset). Never culled here: planned things (gbau, their doors), the planner's plants, the garden mode's helpers
// (gg-*), shade meshes (userData.echt), the thing chosen in the garden mode (all of it); of each thing of today its largest piece stays,
// so every thing of today stays visible and can be clicked from any distance (gg/gg_bestand.js picks with a ray that skips CULL's
// layer). A mesh on CULL's layer drops out of the sun's shadow pass too (its shadow is as small); when shadow casters come back (zooming
// in, back on foot) a new shadow map is asked for, at most every 0.7 s. ?nobuendelfern switches it off: these views draw everything, as
// before; ?nocull switches CULL and FERN off.
import * as THREE from 'three';
import { R } from '../core/head.js';
import { CULL, markDirty } from '../core/assets.js';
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
      H = (R.domElement && R.domElement.height) || 760,
      sk = FERNREIN.skala(H, (cam && cam.fov) || 45),
      key = selKey();
    S.aktiv = true;
    if (CULL.list !== S.list) markAll(CULL.list);
    else if (p.distanceToSquared(S.last) < 1 && sk === S.sk && key === S.key && now - S.t < 400) return;
    S.last.copy(p);
    S.sk = sk;
    S.key = key;
    S.t = now;
    const bit = 1 << CULL.BIT;
    let n = 0,
      nSh = 0,
      back = false;
    for (const e of CULL.list) {
      let far = false;
      if (!e.fx && !e.big && !chosen(e, key)) {
        const d = _v.copy(e.c).applyMatrix4(e.o.matrixWorld).distanceTo(p);
        far = FERNREIN.klein(e.r, d, sk, e.g);
      }
      if (far !== e.far) {
        e.far = far;
        e.o.layers.mask = far ? bit : 1;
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
    // tests and the console: the state of the last decision
    stat: () => ({
      on: S.on && CULL.on,
      aktiv: S.aktiv,
      n: S.n,
      nSh: S.nSh,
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
