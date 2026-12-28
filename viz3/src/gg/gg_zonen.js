// ===================== feat/garten-zonen 2: the place finder – the ground shows where a thing fits (GGZONEN) =====================
// Falko, 3.12.2026: „Platz-Finder: beim Setzen und Schieben färbt sich der Boden – grün passt, gelb Hinweis, rot nicht erlaubt.“ The
// field comes from gbau/gb_zonen.js (the adviser asked cell by cell); this module shows it and follows the mode:
//   · something armed (the catalogue, later the library) → its field; a thing dragged or turned → the field for it (it is left out of
//     the others); let go, it fades within a second. Nothing of these → hidden, unless the switch „Platz-Finder“ is on (saved, off at
//     first): then for the chosen thing all the time (not on foot). (v25-menue, lead, 23.12.2026: until then it was on at first – half of
//     the garden lay under red and orange as soon as anything was chosen, also when one only wanted another colour)
//   · the plan: one picture (a canvas) under the outlines, laid over the ground with the projection the plan's overlay hands to its
//     hooks – seen through tree crowns too, nothing over buildings of today; the reason at the pointer, in the adviser's words.
//   · Vogelblick and on foot: the same canvas as the texture of one mesh draped over the terrain (heights from KERN.ground), drawn a
//     little towards the eye, no shadows, one unlit material.
//   · a small legend: „hier passt es“, „Hinweis“, „nicht erlaubt“ – one reason alone is named instead.
// The field is worked out in slices of a few milliseconds per frame: the coarse picture is there at once, its borders sharpen within
// a moment. Nothing runs before the mode starts (the tick returns at once), and everything is gone after „Beenden“.
//   GGZONEN.zeige(spec | id | null)   { typ, o, az } or a catalogue type: this field, until the next call · an item id: where could
//                                     this thing go · null: nothing by hand – the mode is followed again
//   GGZONEN.stufe(typ, o, az, x, y, ohne?) → { lv: 0 fits | 1 hint | 2 not allowed, text }   one place exactly, for a preview
//   GGZONEN.schalte(bool) / .an       the switch · GGZONEN.zustand() → what is shown (tests)
// With the frame (window.GG) the switch is a tool of its row: registered through the queue GGQ, never imported.
import * as THREE from 'three';
import { SAVE } from '../core/save.js';
import { $, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js'; // garten-wasser2
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBZONEN } from '../gbau/gb_zonen.js';
export const GGZONEN = (() => {
  // (v2: the switch means something else than in v1 – what was saved there is not asked for any more)
  const KS = SAVE.key('pav-gg-zonen-v2', {
    owner: 'garten-zonen',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && typeof v === 'object' && v.v === 1 && typeof v.an === 'boolean'),
  });
  // picture: pixels per cell of half a metre; mesh: a vertex every MASCHE cells; the first slice may take longer than the following
  const PIX = 2,
    MASCHE = 2,
    ERST = 12,
    SCHEIBE = 5,
    HOCH = 0.05,
    // v25-menue: how strong the colours are over the garden itself (the plan has its own picture under the outlines) · ms: turned by a key or a button, the
    // ground shows for this long · ms: and this long it takes to go
    DECK = 0.66,
    NACH = 450,
    AUS = 750;
  const U = {
    an: false,
    aus: 0, // since when it fades
    nachT: -1e9, // when the chosen thing was moved or turned by a key or a button
    lage: '', // … where it stood until then
    geladen: false,
    hand: undefined, // GGZONEN.zeige: undefined = follow the mode, else { spec, ohne }
    ziel: null, // what is shown: { spec, ohne, grund, sig }
    job: null,
    cv: null,
    ctx: null,
    gemalt: -1, // questions answered when the picture was painted last
    maltT: 0,
    mesh: null,
    mat: null,
    tex: null,
    leg: null,
    legKey: '',
    zeiger: null,
    ptr: null, // the pointer over the plan: { cx, cy, g: [x, y] }
    ptrNeu: false,
    hoert: false,
    ver: 0, // counts changes of the plan (gbau:geaendert)
    pfl: '', // the planned plants, as a short signature
    pflT: 0,
    siteObj: null, // the adviser's site the field was worked out for (GPLAN.site() gives a new object when it changes)
    fragAz: null, // the turn a preview asked for last (GGZONEN.stufe) and when
    fragT: 0,
    zieht: null, // a thing dragged, as the event gbau:zieht tells it: { id, x, y, az, t }
    stat: { builds: 0, netzMs: 0, bildMs: 0, feldMs: 0 },
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const jetzt = () => performance.now();
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const modusAn = () => !!(GBAU.on || rahmen());
  function laden() {
    if (U.geladen) return;
    U.geladen = true;
    const v = SAVE.get(KS);
    if (v) U.an = v.an;
  }
  // ---------------- what the adviser needs besides the thing ----------------
  const site = () => {
    try {
      return GPLAN.site ? GPLAN.site() : null;
    } catch (e) {
      return null;
    }
  };
  // the planner's plants, grown up (as gbau/gb_modus.js hands them to the adviser)
  function pflanzen() {
    const out = [];
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const g = GPMODEL.sizeAt(e.p, 999, e.seed);
          out.push({ x: e.x, y: e.y, r: g.w / 2, tree: GPMODEL.isTree(e.p), name: e.p.name });
        }
    } catch (e) {}
    return out;
  }
  const dinge = () => (GBAU.state && Array.isArray(GBAU.state.items) ? GBAU.state.items : []);
  const ding = id => dinge().find(it => it.id === id) || null;
  const bekannt = typ =>
    typeof typ === 'string' && !!(typ.startsWith('v:') ? GBKAT.vorlage(typ.slice(2)) : GBKAT.typ(typ));
  // natur-versorgung: devices and lines have their own search (gg/gg_versorgung_ort.js), the rules of buildings say nothing about them
  const geraet = typ => {
    const T = typ && !String(typ).startsWith('v:') && GBKAT.typ(typ);
    return !!T && (!!T.vs || !!T.masch || typ === 'leitung'); // (v25-werkstatt: a machine stands in a workshop – its own marks say where it is too narrow)
  };
  // natur-wege: what is drawn with the mouse goes wherever the hand goes – a red and green ground would only hide it
  const frei = typ => typeof typ === 'string' && !!(GBKAT.typ(typ) || {}).frei;
  // ---------------- what to show: the mode is followed ----------------
  function wunsch() {
    if (U.hand !== undefined) return U.hand ? { spec: U.hand.spec, ohne: U.hand.ohne, grund: 'hand' } : null;
    if (!modusAn()) return null;
    const ui = GBAU.ui || {},
      G = rahmen(),
      ga = G && G.armiert && G.armiert.art === 'bau' ? G.armiert.id : null,
      arm = bekannt(ui.arm) ? ui.arm : bekannt(ga) ? ga : null;
    if (arm && (geraet(arm) || frei(arm))) return null; // natur-versorgung, natur-wege
    if (arm) {
      // its turn: what a preview asked for a moment ago (on foot the thing turns with the mouse wheel), else as it will be set
      const az = U.fragAz !== null && jetzt() - U.fragT < 400 ? U.fragAz : undefined;
      return { spec: { typ: arm, o: {}, az }, ohne: null, grund: 'arm' };
    }
    // dragged: in the plan (GBAU.ui.drag) or wherever gbau:zieht comes from (a drag in the Vogelblick) – its turn as it is dragged;
    // a drag that never said „ende“ is over after eight seconds without news
    if (U.zieht && jetzt() - U.zieht.t > 8000) U.zieht = null;
    const zieht = ui.drag ? ding(ui.drag.id) : U.zieht ? ding(U.zieht.id) : null;
    if (zieht && geraet(zieht.typ)) return null; // natur-versorgung
    if (zieht && !frei(zieht.typ)) {
      const az = !ui.drag && U.zieht && Number.isFinite(U.zieht.az) ? U.zieht.az : zieht.az;
      return { spec: { typ: zieht.typ, o: zieht.o, az }, ohne: zieht.id, grund: 'zieht' };
    }
    // (echt-bauen assistent: while it is open it has found the place already – the ground stays green)
    if (window.GGASSI && window.GGASSI.U.an) return null;
    if (!U.an && jetzt() - U.nachT > NACH) return null; // v25-menue
    // natur-verweilen: on foot the ground takes its colours only while something is set or moved – whoever walks through the garden sees the garden
    if (P.mode === 'walk') return null;
    // natur-innen: a house being furnished from above stays where it is – the ground keeps its own colours
    if (window.GGEINR && window.GGEINR.id) return null;
    const gs = G && G.sel && G.sel.art === 'bau' ? G.sel.id : null,
      wahl = ding(ui.sel) || (gs !== null ? ding(gs) : null);
    // (v25-werkstatt: a workshop chosen shows the room round its machines on its floor; the ground takes its colours while it is dragged)
    return wahl && !geraet(wahl.typ) && !frei(wahl.typ) && wahl.typ !== 'werkschuppen'
      ? { spec: { typ: wahl.typ, o: wahl.o, az: wahl.az }, ohne: wahl.id, grund: 'wahl' }
      : null;
  }
  const sigOf = w =>
    w
      ? [
          w.grund,
          w.spec.typ,
          JSON.stringify(w.spec.o || {}),
          Number.isFinite(w.spec.az) ? Math.round(w.spec.az / 15) : '',
          w.ohne,
          U.ver,
          U.pfl,
        ].join('|')
      : '';
  // the plants change without an event of the mode: looked at now and then
  function pflSig() {
    try {
      const L = GPLAN.state && GPLAN.state.items;
      if (!GPLAN.ready || !Array.isArray(L)) return '';
      let s = 0;
      for (const p of L)
        s = (s * 31 + Math.round(p.x * 10) * 7 + Math.round(p.y * 10) * 13 + String(p.id).length) % 1e9;
      return L.length + ':' + s;
    } catch (e) {
      return '';
    }
  }
  // v25-menue: the colours, 0 … 1 of their strength
  function deck(f) {
    if (U.mat) U.mat.opacity = DECK * f;
    if (U.cv) U.cv.style.opacity = f < 1 ? f.toFixed(2) : '';
    markDirty();
  }
  const gewaehlt = () => ding((GBAU.ui || {}).sel);
  // sofort: no fading (asked for by hand, the switch)
  function folge(sofort) {
    const t = jetzt();
    if (t - U.pflT > 500) {
      U.pflT = t;
      U.pfl = pflSig();
      // the adviser's site follows the construction phase (in phase 0 the garage's later place is free) and buildings moved in the
      // old plan view: another site object – the field is worked out anew
      const S = site();
      if (S !== U.siteObj) {
        if (U.siteObj) U.ver++;
        U.siteObj = S;
      }
    }
    const w = wunsch(),
      sig = sigOf(w);
    if (U.aus && w) {
      U.aus = 0;
      deck(1);
      legende();
    }
    if (sig === (U.ziel ? U.ziel.sig : '')) return;
    // v25-menue: set, let go, turned – the thing stays chosen, its ground fades
    if (!w && !sofort && U.ziel && U.gemalt >= 0 && gewaehlt() && modusAn()) {
      if (!U.aus) {
        U.aus = t;
        U.ptrNeu = true;
        legende();
      }
      if (t - U.aus < AUS) return deck(1 - (t - U.aus) / AUS);
    }
    if (!w) return weg();
    const S = site(),
      job = S ? GBZONEN.auftrag(w.spec, dinge(), S, { plants: pflanzen() }, { ohne: w.ohne }) : null;
    if (!job) return weg();
    U.ziel = Object.assign(w, { sig });
    U.job = job;
    U.gemalt = -1;
    job.schritt(ERST);
    male(true);
    hoere(true);
  }
  // ---------------- the picture: one canvas, the plan's overlay and the mesh's texture ----------------
  function leinwand(F) {
    const w = F.nx * PIX,
      h = F.ny * PIX;
    if (!U.cv) {
      const c = document.createElement('canvas');
      c.className = 'gg-zonen-bild';
      c.style.display = 'none';
      c.setAttribute('aria-hidden', 'true');
      const svg = $('topsvg');
      if (svg && svg.parentNode) svg.parentNode.insertBefore(c, svg);
      else stage.appendChild(c);
      U.cv = c;
    }
    if (U.cv.width !== w || U.cv.height !== h) {
      U.cv.width = w;
      U.cv.height = h;
      U.cv.style.width = w + 'px';
      U.cv.style.height = h + 'px';
      U.ctx = U.cv.getContext('2d');
      // another size: the texture and the mesh are made anew
      netzWeg();
    }
    if (!U.ctx) U.ctx = U.cv.getContext('2d');
    return U.cv;
  }
  function male(jetztGleich) {
    const J = U.job;
    if (!J) return;
    const F = J.feld,
      t = jetzt();
    if (F.n === U.gemalt) return;
    // while the borders sharpen the picture is renewed a few times a second, not every frame
    if (!jetztGleich && !F.fertig && t - U.maltT < 160) return;
    leinwand(F);
    const B = GBZONEN.bild(F, { f: PIX });
    U.ctx.putImageData(new ImageData(B.data, B.w, B.h), 0, 0);
    U.gemalt = F.n;
    U.maltT = t;
    U.stat.bildMs = +(jetzt() - t).toFixed(1);
    U.stat.feldMs = +F.ms.toFixed(1);
    if (U.tex) U.tex.needsUpdate = true;
    zeigeAn();
    legende();
    U.ptrNeu = true;
  }
  // which of the two shows the picture: the overlay in the plan, the mesh in the Vogelblick and on foot
  function zeigeAn() {
    const F = U.job && U.job.feld,
      da = !!F && F.nx > 0 && U.gemalt >= 0,
      plan = P.mode === 'top';
    if (da && !plan) netz(F);
    if (U.mesh) U.mesh.visible = da && !plan;
    if (U.cv) {
      if (!da || !plan) U.cv.style.display = 'none';
      // newly in the plan: the camera is set once more – that redraws the plan's overlay, and its hook below lays the picture on the
      // ground (not drawOverlay alone: the camera may still stand where another view left it)
      else if (U.cv.style.display === 'none' && SITEPLAN.S && SITEPLAN.S.on) applyCam();
    }
    markDirty();
  }
  // the plan's overlay calls its hooks at every redraw with the projection (site point → stage pixels): the top view looks straight
  // down, so three corners of the picture give its place, size and (none) turn
  function draw(pr) {
    const F = U.job && U.job.feld,
      c = U.cv;
    if (!c || !F || !F.nx || U.gemalt < 0 || P.mode !== 'top') {
      if (c) c.style.display = 'none';
      return '';
    }
    const x1 = F.x0 + F.nx * F.st,
      y1 = F.y0 + F.ny * F.st,
      a = pr.ebene(F.x0, y1, HOCH),
      b = pr.ebene(x1, y1, HOCH),
      d = pr.ebene(F.x0, F.y0, HOCH),
      m = [
        (b[0] - a[0]) / c.width,
        (b[1] - a[1]) / c.width,
        (d[0] - a[0]) / c.height,
        (d[1] - a[1]) / c.height,
        a[0],
        a[1],
      ];
    if (!m.every(Number.isFinite)) return '';
    c.style.display = 'block';
    c.style.transform = 'matrix(' + m.map(v => v.toFixed(4)).join(',') + ')';
    return '';
  }
  SITEPLAN.hooks.push({ draw });
  // ---------------- Vogelblick and on foot: one mesh draped over the terrain, the picture its texture ----------------
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  function netz(F) {
    if (U.mesh) return U.mesh;
    const t0 = jetzt(),
      mx = Math.ceil(F.nx / MASCHE),
      my = Math.ceil(F.ny / MASCHE),
      pos = new Float32Array((mx + 1) * (my + 1) * 3),
      uv = new Float32Array((mx + 1) * (my + 1) * 2),
      idx = [];
    for (let j = 0; j <= my; j++)
      for (let i = 0; i <= mx; i++) {
        const ci = Math.min(F.nx, i * MASCHE),
          cj = Math.min(F.ny, j * MASCHE),
          x = F.x0 + ci * F.st,
          y = F.y0 + cj * F.st,
          p = V(x, y, boden(x, y) + HOCH),
          q = j * (mx + 1) + i;
        pos[q * 3] = p.x;
        pos[q * 3 + 1] = p.y;
        pos[q * 3 + 2] = p.z;
        uv[q * 2] = ci / F.nx;
        uv[q * 2 + 1] = cj / F.ny;
      }
    // only where the plot is (a quad with a cell inside the boundary, or beside one: the picture's soft edge)
    const drin = (i, j) => {
      for (let cj = j * MASCHE - 1; cj <= (j + 1) * MASCHE; cj++)
        for (let ci = i * MASCHE - 1; ci <= (i + 1) * MASCHE; ci++)
          if (ci >= 0 && cj >= 0 && ci < F.nx && cj < F.ny && F.innen[cj * F.nx + ci]) return true;
      return false;
    };
    for (let j = 0; j < my; j++)
      for (let i = 0; i < mx; i++) {
        if (!drin(i, j)) continue;
        const a = j * (mx + 1) + i,
          b = a + 1,
          c = a + mx + 1,
          d = c + 1;
        // seen from above: counter-clockwise in three's axes (x east, z south)
        idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    if (!U.tex) {
      U.tex = new THREE.CanvasTexture(U.cv);
      U.tex.colorSpace = THREE.SRGBColorSpace;
      U.tex.wrapS = U.tex.wrapT = THREE.ClampToEdgeWrapping;
      U.tex.minFilter = THREE.LinearMipmapLinearFilter;
      U.tex.magFilter = THREE.LinearFilter;
    }
    if (!U.mat) U.mat = feldMat(U.tex);
    else U.mat.map = U.tex;
    const m = new THREE.Mesh(g, U.mat);
    m.name = 'gg-zonen';
    m.castShadow = false;
    m.receiveShadow = false;
    m.renderOrder = 1;
    m.matrixAutoUpdate = false;
    scene.add(m);
    U.mesh = m;
    U.stat.builds++;
    U.stat.netzMs = +(jetzt() - t0).toFixed(1);
    U.stat.tris = idx.length / 3;
    return m;
  }
  function netzWeg() {
    if (U.mesh) {
      scene.remove(U.mesh);
      U.mesh.geometry.dispose();
      U.mesh = null;
    }
    if (U.tex) {
      U.tex.dispose();
      U.tex = null;
      if (U.mat) U.mat.map = null;
    }
  }
  // ---------------- the legend, the switch where there is no frame, the reason at the pointer ----------------
  function legende() {
    const F = U.job && U.job.feld,
      G = rahmen(),
      zeig = modusAn() && ((!!F && U.gemalt >= 0 && !U.aus) || (!G && !!ding((GBAU.ui || {}).sel)));
    if (!zeig) {
      if (U.leg) U.leg.hidden = true;
      U.legKey = '';
      return;
    }
    const L = F && U.gemalt >= 0 && !U.aus ? GBZONEN.legende(F) : [],
      key = [U.an, !!G, F ? F.name : '', L.map(e => e.lv + e.text + e.gruende.length).join('/')].join('|');
    if (!U.leg) {
      const el = document.createElement('div');
      el.id = 'ggzonen';
      el.className = 'gg-zonen-leg';
      el.setAttribute('role', 'group');
      el.setAttribute('aria-label', 'Wo es passt');
      el.addEventListener('click', e => {
        if (e.target.closest('[data-zonen="schalter"]')) schalte(!U.an);
      });
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.leg = el;
    }
    U.leg.hidden = false;
    if (key === U.legKey) return;
    U.legKey = key;
    // without the frame the switch sits here; with it, in the frame's row of tools
    let h = G
      ? ''
      : `<button type="button" class="gg-zonen-schalter gg-chip sm" data-zonen="schalter" aria-pressed="${U.an}" title="Zeigt auch für das gewählte Teil, wo es passt. Beim Setzen und Schieben färbt sich der Boden immer.">Wo es passt</button>`;
    if (L.length) {
      h += `<span class="gg-zonen-was gg-mono">${esc(F.name || '')}</span>`;
      for (const e of L) {
        const tip = e.gruende
          .slice(0, 6)
          .map(g => g.text)
          .filter(Boolean)
          .join(' · ');
        h += `<span class="gg-zonen-e"${tip ? ` title="${esc(tip)}"` : ''}><i class="gg-zonen-f lv${e.lv}"></i><span>${esc(e.text).replace('Gewässerrand', 'Gewässerrand&shy;')}</span></span>`;
      }
    }
    U.leg.innerHTML = h;
  }
  // the pointer over the plan: the window hears it while a field is shown (the plan's own handlers stop the event at the canvas)
  function zeigerHoert(e) {
    if (!U.ziel || P.mode !== 'top' || !SITEPLAN.ground) return;
    const r = stage.getBoundingClientRect();
    if (e.target !== stage && !stage.contains(e.target)) {
      if (U.ptr) {
        U.ptr = null;
        U.ptrNeu = true;
      }
      return;
    }
    const g = SITEPLAN.ground(e);
    U.ptr = g ? { cx: e.clientX - r.left, cy: e.clientY - r.top, g } : null;
    U.ptrNeu = true;
  }
  function hoere(on) {
    if (on === U.hoert) return;
    U.hoert = on;
    if (on) window.addEventListener('pointermove', zeigerHoert, { capture: true, passive: true });
    else window.removeEventListener('pointermove', zeigerHoert, { capture: true });
  }
  function zeiger() {
    U.ptrNeu = false;
    const Z = U.aus ? null : U.ziel,
      p = U.ptr,
      S = Z && p && P.mode === 'top' ? site() : null;
    if (!S) {
      if (U.zeiger) U.zeiger.hidden = true;
      return;
    }
    // where the thing's middle would be: under the pointer – a thing dragged stands where it is
    const it = Z.grund === 'zieht' ? ding(Z.ohne) : null,
      ev = it && !(GBAU.ui || {}).drag && U.zieht && U.zieht.id === it.id ? U.zieht : null,
      x = ev && Number.isFinite(ev.x) ? ev.x : it ? it.x : Math.round(p.g[0] * 10) / 10,
      y = ev && Number.isFinite(ev.y) ? ev.y : it ? it.y : Math.round(p.g[1] * 10) / 10,
      az = ev && Number.isFinite(ev.az) ? ev.az : it ? it.az : Z.spec.az,
      A = GBZONEN.punkt({ typ: Z.spec.typ, o: Z.spec.o, az }, dinge(), S, { plants: pflanzen() }, x, y, {
        ohne: Z.ohne,
      });
    // outside the plot nothing is said; looking around with a chosen thing, only where the ground is yellow or red
    if (!A.lv || (A.aussen && !it) || (A.lv === 1 && Z.grund !== 'arm' && Z.grund !== 'zieht')) {
      if (U.zeiger) U.zeiger.hidden = true;
      return;
    }
    if (!U.zeiger) {
      const el = document.createElement('div');
      el.className = 'gg-zonen-zeiger';
      el.setAttribute('aria-hidden', 'true');
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      U.zeiger = el;
    }
    const el = U.zeiger,
      txt = `<i class="gg-zonen-f lv${A.lv}"></i>${esc(A.text)}`;
    if (el.dataset.t !== txt) {
      el.dataset.t = txt;
      el.innerHTML = txt;
    }
    el.hidden = false;
    el.style.transform = `translate(${Math.round(p.cx + 16)}px,${Math.round(p.cy + 18)}px)`;
  }
  // ---------------- hide, end ----------------
  function weg() {
    const war = !!U.ziel;
    if (U.aus) {
      U.aus = 0;
      deck(1);
    }
    U.ziel = null;
    U.job = null;
    U.gemalt = -1;
    U.ptr = null;
    hoere(false);
    if (U.cv) U.cv.style.display = 'none';
    if (U.zeiger) U.zeiger.hidden = true;
    // the mesh and its texture go with the field; the material stays for the next one (no shader built twice) until the mode ends
    netzWeg();
    legende();
    if (war) markDirty();
  }
  function ende() {
    U.hand = undefined;
    weg();
    if (U.mat) {
      U.mat.dispose();
      U.mat = null;
    }
    for (const k of ['cv', 'leg', 'zeiger'])
      if (U[k]) {
        U[k].remove();
        U[k] = null;
      }
    U.ctx = null;
    U.legKey = '';
    U.fragAz = null;
    U.zieht = null;
    U.siteObj = null;
    GBZONEN.vergiss();
  }
  // ---------------- the mode's beat ----------------
  let warAn = false,
    modeWar = '',
    legWar = '';
  KERN.tick(() => {
    const on = modusAn();
    if (!on && U.hand === undefined) {
      // not in the mode and nothing asked for by hand: nothing to do – and nothing left behind
      if (warAn || U.cv || U.mat || U.leg) ende();
      warAn = false;
      return;
    }
    if (on && !warAn) laden();
    warAn = on;
    folge();
    if (U.job && !U.job.fertig) {
      U.job.schritt(SCHEIBE);
      male(false);
    }
    if (P.mode !== modeWar) {
      modeWar = P.mode;
      if (U.ziel) zeigeAn();
      U.ptrNeu = true;
    }
    // the legend (and, without the frame, the switch) comes and goes with what is shown and chosen
    const lw =
      (U.ziel ? 1 : 0) + '|' + (ding((GBAU.ui || {}).sel) ? 1 : 0) + '|' + (rahmen() ? 1 : 0) + '|' + (on ? 1 : 0);
    if (lw !== legWar) {
      legWar = lw;
      legende();
    }
    if (U.ptrNeu) zeiger();
  }, 'gg/gg_zonen');
  KERN.on('gbau:geaendert', () => {
    U.ver++;
    // v25-menue: the chosen thing moved or turned by a key or a button (not: painted, made larger) – its ground for a moment
    const it = gewaehlt(),
      l = it ? [it.id, it.x, it.y, it.az].join('|') : '';
    // … let go after a drag: at once (the properties come back to where the legend stood)
    if (it && U.lage !== l && U.lage.startsWith(it.id + '|') && !(U.ziel && U.ziel.grund === 'zieht'))
      U.nachT = jetzt();
    U.lage = l;
  });
  // (… and where it stood, from the moment it was chosen)
  KERN.on('gbau:auswahl', () => {
    const it = gewaehlt();
    U.lage = it ? [it.id, it.x, it.y, it.az].join('|') : '';
  });
  // garten-wasser2: the field's material (garten-zonen) – made once. It is drawn double-sided and transparent: three draws such a
  // thing in two passes (back, then front), two programs. Before, they were compiled at the field's first showing – while the
  // first thing was set, dragged or resized in the Vogelblick (garten_wasser2.py counted them: „basic … uv“, mesh gg-zonen). Now
  // when the mode starts, with a stand-in picture (the field's own comes with its first showing: only the map changes)
  function feldMat(tex) {
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: DECK,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -6,
      side: THREE.DoubleSide,
    });
  }
  KERN.on('gbau:modus', d => {
    if (!d || !d.on || U.mat) return;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 4;
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      U.mat = feldMat(t);
      const g = new THREE.PlaneGeometry(0.01, 0.01),
        m = new THREE.Mesh(g, U.mat);
      m.position.set(0, -50, 0);
      scene.add(m);
      try {
        warmUp(m);
      } finally {
        scene.remove(m);
        g.dispose();
      }
    } catch (e) {
      console.warn('gg/gg_zonen: vorbereiten', e);
    }
  });
  // the mode's events (since V20k): a thing dragged – also where GBAU.ui.drag is not set
  KERN.on('gbau:zieht', d => {
    U.zieht = d && !d.ende && Number.isFinite(d.id) ? { id: d.id, x: d.x, y: d.y, az: d.az, t: jetzt() } : null;
    U.ptrNeu = true;
  });
  // ---------------- the switch, the API ----------------
  function schalte(v) {
    laden();
    U.an = !!v;
    SAVE.set(KS, { v: 1, an: U.an });
    U.legKey = '';
    if (modusAn()) {
      folge(true);
      legende();
    }
    const G = rahmen();
    if (G && G.neu) G.neu();
    return U.an;
  }
  function zeige(was) {
    // unknown things show nothing by hand: the mode is followed (as with null)
    U.hand = undefined;
    if (typeof was === 'number') {
      const it = ding(was);
      if (it) U.hand = { spec: { typ: it.typ, o: it.o, az: it.az }, ohne: it.id };
    } else if (was !== null && was !== undefined) {
      const spec = typeof was === 'string' ? { typ: was } : was;
      if (bekannt(spec && spec.typ)) U.hand = { spec: { typ: spec.typ, o: spec.o || {}, az: spec.az }, ohne: null };
    }
    folge(true);
    return U.hand !== undefined && !!U.ziel;
  }
  // one place exactly, for a preview: 0 fits, 1 hint, 2 not allowed (the contract of docs/plans/auftraege/garten-gemeinsam.md)
  function stufe(typ, o, az, x, y, ohne) {
    const S = site();
    if (!S || !bekannt(typ)) return { lv: 0, text: '' };
    if (Number.isFinite(az)) {
      U.fragAz = az;
      U.fragT = jetzt();
    }
    const A = GBZONEN.punkt({ typ, o: o || {}, az }, dinge(), S, { plants: pflanzen() }, x, y, { ohne });
    return { lv: Math.max(0, A.lv - 1), text: A.text, k: A.k, satz: A.satz, aussen: A.aussen };
  }
  function zustand() {
    const F = U.job && U.job.feld,
      n = [0, 0, 0, 0];
    if (F) for (let i = 0; i < F.lv.length; i++) n[F.lv[i]]++;
    return {
      an: U.an,
      sichtbar: !!U.ziel && U.gemalt >= 0 && !U.aus,
      blasst: !!U.aus,
      grund: U.ziel ? U.ziel.grund : '',
      typ: U.ziel ? U.ziel.spec.typ : '',
      ohne: U.ziel ? U.ziel.ohne : null,
      fertig: !!F && F.fertig,
      grob: !!F && F.grob,
      az: F ? F.az : null,
      zellen: F ? F.zellen : 0,
      passt: n[1],
      hinweis: n[2],
      nein: n[3],
      fragen: F ? F.n : 0,
      gruende: F ? F.gruende.slice(1) : [],
      feld: F ? { x0: F.x0, y0: F.y0, st: F.st, nx: F.nx, ny: F.ny } : null,
      bild: !!U.cv && U.cv.style.display !== 'none',
      netz: !!U.mesh && U.mesh.visible && U.mesh.parent === scene,
      legende: !!U.leg && !U.leg.hidden,
      zeiger: !!U.zeiger && !U.zeiger.hidden ? U.zeiger.textContent : '',
      zeigerOrt: U.ptr ? U.ptr.g.map(v => Math.round(v * 100) / 100) : null,
      stat: Object.assign({}, U.stat),
    };
  }
  // the frame's row of tools (the frame drains the queue when it starts and whenever something is pushed later)
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.werkzeug)
      GG.werkzeug({
        id: 'zonen',
        name: 'Platz',
        order: 30,
        an: () => (laden(), U.an),
        schalte: v => schalte(v),
      });
  });
  return {
    zeige,
    // v25-menue: a picture of the garden is taken – without the colours, whatever is chosen (modus/modus_garten.js)
    ohne(f) {
      const m = U.mesh,
        war = !!m && m.visible;
      if (m) m.visible = false;
      try {
        return f();
      } finally {
        if (m) m.visible = war;
      }
    },
    stufe,
    schalte,
    zustand,
    get an() {
      laden();
      return U.an;
    },
    get feld() {
      return U.job ? U.job.feld : null;
    },
  };
})();
window.GGZONEN = GGZONEN;
window.GBZONEN = GBZONEN;
