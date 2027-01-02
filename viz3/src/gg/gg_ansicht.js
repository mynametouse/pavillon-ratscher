// ===================== feat/garten-ansicht 2: Plan · Vogelblick · Zu Fuß as one picture at three heights (GGANSICHT) =====================
// Falko, 3.12.2026: „diese ganze Menüführung zwischen Draufsicht und Begehen, das muss einfach praktisch und gut sein.“ Until now the
// garden mode's three views were hard cuts without relation. Here:
//   GGANSICHT.geh(v, { x, y, fokus, ganz, sofort })  v = 'plan' | 'vogel' | 'fuss': a short flight instead of the cut (Tab, Shift+Tab);
//       what one looked at stays – the plan over the walker, the Vogelblick round the plan's centre or the chosen thing, on foot before
//       the chosen thing or where one stood
//   „hier stehen“      a double click on the ground in the plan or the Vogelblick puts the walker there (never into a building or the water)
//   GGANSICHT.mini()   the small plan on foot (top left): boundary, buildings, what is planned, the walker with the cone of view; a click goes there
//   Vogelblick         a chosen thing from the side with the freest view; the wheel zooms towards the pointer, the right button moves the view
//   GGANSICHT.vorher(on)  Vorher | Nachher (key V): the garden without what is planned
// How the flight works: the view changes at once (P.mode and the view's own values – so the end is the same as after a direct jump);
// while the flight lasts, a hook at the top of applyCam (game/camera.js GGCAM) lets the view's own camera be set, reads it and blends
// from the camera the flight began with to it (gg/gg_ansicht_rein.js flug). The target is the live camera: the flight ends in it exactly.
// During a flight the wheel and dragging wait; a click ends the flight at once and acts in the view it was going to.
// Nothing runs before the garden mode starts (only listeners for its start), everything is gone after „Beenden“.
import * as THREE from 'three';
import { $, cam, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { COL, PHN } from '../core/geo.js';
import { STREAM } from '../garden/stream_geo.js';
import { cellItems, CG, floorAt, P, phOk, toLocal, toWorld } from '../game/walkable.js';
import { CAM3, go } from '../game/player.js';
import { applyCam, GGCAM, ORBMAX, topAz, TOPMAX } from '../game/camera.js';
import { cv, look, zoom3 } from '../game/input.js';
import { HUD } from '../game/hud.js';
import { PLAY } from '../game/play.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGFINGER } from './gg_finger.js';
export const GGANSICHT = (() => {
  const MODE = { plan: 'top', vogel: 'orbit', fuss: 'walk' },
    NAME = { top: 'plan', orbit: 'vogel', walk: 'fuss' },
    FOLGE = ['plan', 'vogel', 'fuss'],
    MW = 150,
    MH = 262;
  const S = {
    on: false,
    fl: null, // the flight: { A: the camera it began with, t, T, v, d }
    innen: false, // the view's own camera is being asked (the hook lets it through)
    vor: null, // Vorher: { show: the plants' „im Garten“ before }
    orbit0: null, // the model view's target as the mode found it
    eigen: null, // the side the user turned the Vogelblick to: { az, el }
    soll: null, // the side the last change of view set (to notice a turn by hand)
    gesetzt: null, // what the last change of view set (to notice that the view was moved)
    merke: false,
    planAlt: null, // the plan as it was left: { tx, ty, th }; ausPlan: the Vogelblick shown came from it
    ausPlan: false,
    sel: null, // the selection as last seen, selWeg: the one just lost (a double click's first tap deselects)
    selWeg: null,
    gruppe: null, // the group just set that a view has shown already
    ver: 0,
    aus: [],
    mini: null,
    zug: null,
    n: { flug: 0, schnitt: 0 },
  };
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const rahmenAn = () => !!(window.GG && window.GG.on);
  const ruhig = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const tippt = () => {
    const a = document.activeElement;
    return !!a && (['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName) || a.isContentEditable);
  };
  const besetzt = () =>
    !!(window.HUD && (window.HUD.open || window.HUD.invOpen)) || document.body.dataset.modwahl === '1';

  // ---------------- what is chosen, and what a chosen thing is for the views ----------------
  function auswahl() {
    const G = window.GG;
    if (G && G.on) return G.sel || null;
    if (!GBAU.on) return null;
    const U = GBAU.ui;
    if (U.sel) return { art: 'bau', id: U.sel };
    if (U.kat === 'pflanzen' && GPLAN.ui && GPLAN.ui.sel >= 0) return { art: 'pflanze', id: GPLAN.ui.sel };
    if (U.kat === 'pavillon') return { art: 'pavillon', id: 0 };
    return null;
  }
  // a group just set (a ready-made ensemble): the next change of view shows it, once (GBAU.view showed it every time)
  function gruppe() {
    const f = GBAU.on && GBAU.ui.focus;
    if (!f || f === S.gruppe) return null;
    S.gruppe = f;
    return { x: f.x, y: f.y, gr: 10, h: 3, front: f.az - 90 };
  }
  const gleich = (a, b) => (!a && !b) || (!!a && !!b && a.art === b.art && a.id === b.id && a.x === b.x && a.y === b.y);
  function waehle(sel) {
    const G = window.GG;
    if (G && G.on && G.waehle) G.waehle(sel.art, sel.id);
    else if (sel.art === 'bau') GBAU.select(sel.id);
    else if (sel.art === 'pflanze' && GPLAN.select) GPLAN.select(sel.id);
  }
  const armiert = () => {
    const G = window.GG;
    return !!((G && G.on && G.armiert) || (GBAU.on && GBAU.ui.arm) || (GPLAN.ui && GPLAN.ui.arm && GPLAN.ui.arm.id));
  };
  const mitte = poly => [
    poly.reduce((a, p) => a + p[0], 0) / poly.length,
    poly.reduce((a, p) => a + p[1], 0) / poly.length,
  ];
  // → { x, y, z, gr, h, front, klein, flach, vor, fest } (gg_ansicht_rein.js) or null
  function fokusVon(sel) {
    if (!sel) return null;
    try {
      if (sel.art === 'bau') {
        const it = GBAU.state.items.find(q => q.id === sel.id),
          B = it && GBAU.built(it);
        if (!B) return null;
        const f = B.foot,
          t =
            B.facts.geschlossen && f.door
              ? GB3D.toSite(GB3D.rotOf(it), (f.door[0] + f.door[1]) / 2, f.hy + f.ver + 3.2)
              : null;
        return {
          x: it.x,
          y: it.y,
          z: boden(it.x, it.y),
          gr: Math.max(B.o.w, B.o.d),
          h: Math.max(0.3, B.facts.first || 1),
          front: GBREGELN.frontDeg(it),
          klein: !!B.facts.klein,
          flach: !!B.facts.flaeche,
          vor: t ? { x: t[0], y: t[1] } : null,
        };
      }
      if (sel.art === 'pflanze') {
        const it = GPLAN.state.items[sel.id];
        if (!it) return null;
        const e = GPLAN.ready ? GPLAN.entries().find(q => q.i === sel.id) : null,
          s = e ? GPLAN.M.sizeAt(e.p, e.age === null ? 0 : e.age, e.seed) : { w: 1.5, h: 2 };
        return {
          x: it.x,
          y: it.y,
          z: boden(it.x, it.y),
          gr: Math.max(1, s.w),
          h: Math.max(0.5, s.h),
          front: null,
          klein: s.h < 2.2,
          // a tree needs room above it in the picture
          r: GGAR.clamp(Math.max(s.w, s.h) * 2.2 + 5, 6, 26),
          el0: 24,
        };
      }
      // garten-bestand (V20t): a small thing of today – its footprint where the draft puts it (gbau/gb_bestand.js)
      if (sel.art === 'heute' && window.GBBEST && window.GBBEST.dinge) {
        const d = window.GBBEST.ding('h:' + sel.id); // (v25-werkstatt: a machine too)
        if (!d) return null;
        return {
          x: d.r.c[0],
          y: d.r.c[1],
          z: boden(d.r.c[0], d.r.c[1]),
          gr: Math.max(1, 2 * Math.max(d.r.hx, d.r.hy)),
          h: d.nachbar ? 4 : d.art === 'jung' ? 2 : 1.2, // (v27-nachbarn: a building)
          front: null,
          klein: true,
        };
      }
      if (sel.art === 'pavillon') {
        const sp = KERN.spots().eingang,
          [px, py] = LAGE.nach(2.95, 2);
        return {
          x: px,
          y: py,
          z: boden(px, py),
          gr: 7.9,
          h: 7.2,
          front: null,
          fest: { tgt: [...LAGE.nach(3.4, 2.4), 3.2], r: 24, az: LAGE.az(225), el: 14 },
          vor: sp && sp.pos ? { x: sp.pos[0], y: sp.pos[1], pitch: sp.pitch } : null,
        };
      }
      if (sel.art === 'bestand') {
        const pts = GPLAN.site()
          .buildings.filter(b => b.key === sel.id)
          .flatMap(b => b.foot.map(p => [p[0], p[1], b.h]));
        if (!pts.length) return null;
        const g = GGAR.rahmen(pts),
          gr = Math.max(g.w, g.h);
        // a building of today with what stands around it
        return {
          x: g.cx,
          y: g.cy,
          z: boden(g.cx, g.cy),
          gr,
          h: pts[0][2],
          front: null,
          r: GGAR.clamp(gr * 3 + 8, 16, 34),
          el0: 22,
        };
      }
      if (Number.isFinite(sel.x) && Number.isFinite(sel.y))
        return {
          x: sel.x,
          y: sel.y,
          z: boden(sel.x, sel.y),
          gr: sel.gr > 0 ? sel.gr : 2,
          h: sel.h > 0 ? sel.h : 1.5,
          front: Number.isFinite(sel.front) ? sel.front : null,
          klein: !!sel.klein,
          fest: sel.fest || null, // v25-pflege: a camera worked out for this place (gg/gg_pflege.js blickAuf)
        };
    } catch (e) {}
    return null;
  }
  // the trees of today, the buildings and what else is planned as simple shapes: what may stand between the camera and a thing
  // (genau: a free form by its outline, not by the rectangle round it)
  function hindernisse(ohne, genau) {
    const H = { kronen: [], koerper: [] };
    try {
      const site = GPLAN.site();
      for (const t of site.trees)
        H.kronen.push({ x: t[0], y: t[1], z: boden(t[0], t[1]) + t[3] * 0.65, rh: t[2], rv: t[3] * 0.32 });
      for (const b of site.buildings) {
        if (
          ohne &&
          ((ohne.art === 'bestand' && ohne.id === b.key) || (ohne.art === 'pavillon' && b.key === 'pavillon'))
        )
          continue;
        const c = mitte(b.foot),
          g = boden(c[0], c[1]),
          // before its frame stands the pavilion is the old garage on the slab
          h = b.key === 'pavillon' && (window.PHASE | 0) < PHN.egFrame ? 2.4 : b.h;
        H.koerper.push({ poly: b.foot, z0: g - 1, z1: g + h, haus: true });
      }
      // (planer: the neighbours' houses, where the page knows them – window.SITE.haeuser)
      for (const n of (window.SITE && window.SITE.haeuser) || [])
        if (n.nachbar) {
          const c = mitte(n.foot),
            g = boden(c[0], c[1]);
          H.koerper.push({ poly: n.foot, z0: g - 1, z1: g + n.h });
        }
      if (!S.vor)
        for (const it of GBAU.state.items) {
          if (ohne && ohne.art === 'bau' && ohne.id === it.id) continue;
          const B = GBAU.built(it);
          if (!B || B.facts.flaeche || !(B.facts.first > 1.3)) continue;
          const g = boden(it.x, it.y);
          H.koerper.push({
            poly: genau ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, GBREGELN.wallRect(B)),
            z0: g - 1,
            z1: g + B.facts.first,
            haus: /^(haus|offen)$/.test(B.facts.kind) && it.typ !== 'baumhaus', // V48 (gg/gg_kronen.js)
          });
        }
      if (!S.vor && GPLAN.ready)
        for (const e of GPLAN.entries()) {
          if (!e.vis || e.age === null || (ohne && ohne.art === 'pflanze' && ohne.id === e.i)) continue;
          const s = GPLAN.M.sizeAt(e.p, e.age, e.seed);
          if (s.h > 1.5)
            H.kronen.push({ x: e.x, y: e.y, z: boden(e.x, e.y) + s.h * 0.65, rh: s.w / 2, rv: s.h * 0.32 });
        }
    } catch (e) {}
    return H;
  }
  // planer: on foot one never starts in leaves or right before a hedge – on pages that say <html data-figur="frei"> (gg/gg_figur.js: nor is the figure hidden)
  const FREI = document.documentElement.dataset.figur === 'frei';
  // the leaves planned, as wide and high as they are this year: { x, y, z: the middle, rh, rv }
  function laub() {
    if (!FREI || S.vor || !GPLAN.ready) return [];
    const L = [];
    for (const e of GPLAN.entries()) {
      if (!e.vis || e.age === null) continue;
      const k = GPLAN.M.crown(e.p, GPLAN.M.sizeAt(e.p, e.age, e.seed));
      L.push({ x: e.x, y: e.y, z: boden(e.x, e.y) + k.zc, rh: k.r, rv: k.a });
    }
    return L;
  }
  // hedges, walls, boarded fences round (x, y), planned ones and those of today: what stops the walker and reaches to his eyes
  function waende(x, y, weit) {
    const L = [];
    for (const c of COL) {
      if (!phOk(c)) continue;
      const E = [
          [c[0], c[2]],
          [c[1], c[2]],
          [c[1], c[3]],
          [c[0], c[3]],
        ].map(p => toWorld(c, p[0], p[1])),
        mx = (E[0][0] + E[2][0]) / 2,
        my = (E[0][1] + E[2][1]) / 2;
      if (Math.hypot(mx - x, my - y) > weit + Math.hypot(E[0][0] - mx, E[0][1] - my)) continue;
      const g = boden(mx, my);
      if (c[5] > g + 1.3 && c[4] < g + 1.3) L.push({ poly: E, z0: c[4], z1: c[5] });
    }
    return L;
  }
  // the planned ground by what one does on it: { weg: paths and paving, beet: beds, hedges, water – the outlines }
  const WEGE = /^(weg-frei|platz-frei|kies|platten|holzsteg|trittsteine|mulchweg|hirnplatz)$/,
    BEETE =
      /beet|^(wiese|huegel|teich|hecke|zaun|mauer)-frei$|^(gemuese|stauden|wildhecke|teich|wasserlauf|quellstein|staustufe|ufer-)/;
  function flaechen() {
    const F = { weg: [], beet: [] };
    if (S.vor) return F;
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (!B) continue;
      const wo = WEGE.test(it.typ) ? F.weg : BEETE.test(it.typ) ? F.beet : null;
      if (wo) wo.push(GBREGELN.grundriss(it, B));
    }
    return F;
  }
  // where one may stand: not in a building of today or a planned one, not in the brook or a pond, not in what stops the walker, not in leaves
  function stehLage() {
    const L = { haeuser: [], rand: 0.45, laub: laub() };
    try {
      for (const b of GPLAN.site().buildings) L.haeuser.push(b.foot);
      if (!S.vor)
        for (const it of GBAU.state.items) {
          const B = GBAU.built(it);
          if (B && (B.facts.geschlossen || GBKAT.wasser(it.typ) === 'teich'))
            L.haeuser.push(GBREGELN.corners(it, GBREGELN.wallRect(B)));
        }
    } catch (e) {}
    L.nass = (x, y) => STREAM.inDitch(x, y, 0.35) && !STREAM.onBridge(x, y);
    L.fest = (x, y) => {
      const g = boden(x, y),
        pad = 0.38;
      for (const K of L.laub) if (GGAR.imLaub(x, y, g, K)) return true;
      for (const [ox, oy] of [
        [0, 0],
        [pad, 0],
        [-pad, 0],
        [0, pad],
        [0, -pad],
      ])
        for (const i of cellItems(CG, x + ox, y + oy)) {
          const c = COL[i];
          if (!phOk(c) || c[5] <= g + 0.3 || c[4] >= g + 1.7) continue;
          const lp = c[9] ? toLocal(c, x, y) : [x, y];
          if (lp[0] > c[0] - pad && lp[0] < c[1] + pad && lp[1] > c[2] - pad && lp[1] < c[3] + pad) return true;
        }
      // beyond the modelled site: the walls and trunks of the surroundings
      if (Math.abs(x) > 50 || Math.abs(y) > 55) {
        const p = [x, y];
        if (KERN.pushOut(p, 0.4) && Math.hypot(p[0] - x, p[1] - y) > 0.05) return true;
      }
      return false;
    };
    return L;
  }
  // what covers the picture at its sides (px)
  // how high the properties reach from below where they are a sheet over the whole width (a phone, shell/css/ruhig.css); else 0
  // (and the card of the first moment in a garden, grund/pruefer/ankunft.js: the plot stands above it, not behind it)
  function blatt() {
    const hoch = el => {
      const q = el && !el.hidden && el.offsetWidth >= stage.clientWidth * 0.9 ? el.getBoundingClientRect() : null;
      return q && q.height ? cv.getBoundingClientRect().bottom - q.top : 0;
    };
    return window.GG && window.GG.on ? Math.max(hoch(window.GG.el && window.GG.el.eig), hoch($('gpankunft'))) : 0;
  }
  function raender() {
    const G = window.GG;
    // the frame's library (left) and properties (right), its bar and lever – as GG.planRahmen measures them
    if (G && G.on && G.el) {
      // (a phone: a panel over the whole width covers no side – the library while one chooses, the properties as a sheet at the bottom)
      const breit = stage.clientWidth * 0.9,
        w = el => (el && !el.hidden && el.offsetWidth && el.offsetWidth < breit ? el.offsetWidth + 24 : 0);
      // (natur-versorgung: its panel stands in the library's place)
      return {
        l: Math.max(w(G.el.bib), w($('ggvs')), w($('ggpflege'))), // (v25-pflege)
        r: w(G.el.eig),
        t: 72 + ((window.GGLUFT && window.GGLUFT.hoehe) || 0),
        b: Math.max(78, blatt()),
      };
    }
    const R = { l: 0, r: 0, t: 12, b: 12 },
      pan = $('gbau'),
      bar = $('gbbar');
    if (pan && !pan.hidden && stage.clientWidth > 760 && getComputedStyle(pan).display !== 'none')
      R.r = pan.offsetWidth + 24;
    if (bar && !bar.hidden) R.b = 70;
    return R;
  }

  // ---------------- the camera as a pose, the hook, the flight ----------------
  const _f = new THREE.Vector3(),
    _u = new THREE.Vector3(),
    RC = new THREE.Raycaster();
  // three: X = x, Y = z, Z = −y
  function pose(mode) {
    _f.set(0, 0, -1).applyQuaternion(cam.quaternion);
    _u.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const b = GGAR.blick([_f.x, -_f.z, _f.y], [_u.x, -_u.z, _u.y]),
      p = [cam.position.x, -cam.position.z, cam.position.y];
    return {
      p,
      h: b.h,
      n: b.n,
      fov: cam.fov,
      nah: cam.near,
      fern: cam.far,
      // how far it looks: the plan down to the ground, the Vogelblick to its target; on foot it is free
      d:
        mode === 'top'
          ? P.th / (2 * Math.tan((cam.fov * Math.PI) / 360))
          : mode === 'orbit'
            ? Math.hypot(p[0] - P.tgt[0], p[1] - P.tgt[1], p[2] - P.tgt[2])
            : null,
    };
  }
  // the view's own camera, whatever flies
  function eigeneKamera() {
    const i = S.innen;
    S.innen = true;
    try {
      applyCam();
    } finally {
      S.innen = i;
    }
    return pose(P.mode);
  }
  // game/camera.js applyCam asks this first while a flight lasts: true = the camera is set
  function kamera() {
    const F = S.fl;
    if (!F || S.innen) return false;
    const B = eigeneKamera(),
      q = GGAR.flug(F.A, B, GGAR.ease(F.t / F.T), boden, F.steil);
    F.d = q.d;
    cam.fov = q.fov;
    cam.near = Math.max(0.05, q.nah);
    cam.far = Math.max(F.A.fern, B.fern);
    cam.updateProjectionMatrix();
    cam.up.set(q.u[0], q.u[2], -q.u[1]);
    cam.position.set(q.p[0], q.p[2], -q.p[1]);
    cam.lookAt(q.p[0] + q.f[0], q.p[2] + q.f[2], -(q.p[1] + q.f[1]));
    return true;
  }
  function endeFlug() {
    S.fl = null;
    GGCAM.fn = null;
    document.body.dataset.ggFlug = '';
    markDirty(true);
  }
  const zustand = () =>
    P.mode === 'top'
      ? { mode: 'top', x: P.tx, y: P.ty, k: P.th }
      : P.mode === 'orbit'
        ? { mode: 'orbit', x: P.tgt[0], y: P.tgt[1], k: P.r }
        : { mode: 'walk', x: P.x, y: P.y, k: 1 };
  // the view still shows what the last change of view set (turning the Vogelblick round its target does not move it)
  function unberuehrt() {
    // still on its way (a flight, or the first frame after a cut): nobody can have moved it – input waits
    if (S.merke) return true;
    const g = S.gesetzt,
      z = zustand();
    return !!g && g.mode === z.mode && Math.hypot(g.x - z.x, g.y - z.y) < 1.5 && Math.abs(Math.log(z.k / g.k)) < 0.14;
  }
  function kontext(o) {
    const g = GGAR.rahmen(GPLAN.site().boundary, LAGE, window.SITE),
      ich = LAGE.zurueck(P.x, P.y), // (lage: the garden's frame is measured along its own axes)
      sel = 'fokus' in o ? o.fokus : auswahl() || gruppe(),
      sp = KERN.spots().garten,
      L = stehLage(),
      frei = (x, y) => GGAR.stehFrei(x, y, L),
      c = {
        von: P.mode,
        P: {
          x: P.x,
          y: P.y,
          feet: P.feet,
          yaw: P.yaw,
          pitch: P.pitch,
          tx: P.tx,
          ty: P.ty,
          th: P.th,
          tgt: P.tgt.slice(),
          r: P.r,
          az: P.az,
          el: P.el,
        },
        fokus: fokusVon(sel),
        ort:
          Number.isFinite(o.x) && Number.isFinite(o.y)
            ? { x: o.x, y: o.y, yaw: o.yaw, r: o.r, az: o.az, el: o.el, frei: o.frei }
            : null,
        ganz: !!o.ganz,
        garten: g,
        W: stage.clientWidth,
        H: stage.clientHeight,
        rand: raender(),
        orbmax: ORBMAX(),
        topmax: TOPMAX(),
        boden,
        eigen: S.eigen,
        kam: { h: pose(P.mode).h },
        planAlt: S.planAlt,
        planZurueck: S.ausPlan && unberuehrt(),
        unberuehrt: unberuehrt(),
        daheim: ich[0] > g.x0 - 12 && ich[0] < g.x1 + 12 && ich[1] > g.y0 - 12 && ich[1] < g.y1 + 12,
        start: sp && sp.pos ? { x: sp.pos[0], y: sp.pos[1], yaw: sp.yaw, pitch: sp.pitch } : null,
      };
    c.weit = c.W / Math.max(200, c.W - c.rand.l - c.rand.r);
    return {
      c,
      wahl: (D, r) => GGAR.besteRichtung(D, r, hindernisse(sel)),
      seite: (Z, was) =>
        GGAR.freieSeite(Z, hindernisse(null, true), {
          punkte: Array.isArray(was) ? was.map(p => [p[0], p[1], boden(p[0], p[1]) + 0.9]) : null,
        }),
      platz: (x, y, zu) => GGAR.freierPlatz(x, y, frei, { zu }),
      // (selbst: he walked there himself – only out of the leaves)
      gut: (x, y, yaw, selbst) => {
        if (selbst && frei(x, y)) return { x, y, yaw, neu: false };
        const H = hindernisse(null, true),
          B = flaechen(),
          R = GPLAN.site().boundary,
          in_ = Us => (a, b) => Us.some(U => GGAR.inPoly(a, b, U)),
          beet = in_(B.beet),
          // in the garden, not behind its hedge (where he walked himself: anywhere)
          drin = (a, b) => selbst || !R || (GGAR.inPoly(a, b, R) && GGAR.polyAbstand(a, b, R) > 0.8);
        for (const k of L.laub) if (k.z + k.rv > boden(k.x, k.y) + 1.2) H.kronen.push(k);
        // (only what stands near enough to be seen from there)
        H.kronen = H.kronen.filter(k => Math.hypot(k.x - x, k.y - y) < 26 + k.rh);
        H.koerper.push(...waende(x, y, 22));
        return GGAR.guterPlatz(x, y, yaw, {
          frei: (a, b) => drin(a, b) && !beet(a, b) && frei(a, b),
          boden,
          H,
          weg: in_(B.weg),
          hinter: CAM3.want ? CAM3.d : 0,
        });
      },
    };
  }
  // the view becomes what Z says – through the game's own way into each view (go), so everything that hangs on it follows
  function setze(Z) {
    const war = P.mode;
    if (Z.mode === 'top') {
      if (war !== 'top') go('draufsicht');
      P.tx = Z.tx;
      P.ty = Z.ty;
      P.th = Z.th;
      // the whole garden: with the frame exactly as the frame frames it
      if (Z.ganz && rahmenAn() && window.GG.planRahmen) {
        try {
          window.GG.planRahmen();
        } catch (e) {}
      }
    } else if (Z.mode === 'orbit') {
      if (war !== 'orbit') go('modell');
      P.tgt = Z.tgt.slice();
      P.r = Z.r;
      P.az = Z.az;
      P.el = Z.el;
      S.soll = { az: Z.az, el: Z.el };
    } else {
      const feet = Z.bleibt ? P.feet : boden(Z.x, Z.y) + 0.6;
      if (war !== 'walk') go('garten');
      else if (window.PLAY && window.PLAY.seated && window.PLAY.seated()) window.PLAY.stand(true);
      P.x = Z.x;
      P.y = Z.y;
      P.feet = floorAt(Z.x, Z.y, feet);
      P.vz = 0;
      P.air = false;
      P.yaw = Z.yaw;
      P.pitch = Z.pitch;
      P.body = Z.yaw;
      // the camera behind the figure at its full distance at once (it comes closer by itself next to a wall): the flight ends in a view at rest
      if (war !== 'walk') CAM3.cur = CAM3.d;
    }
  }
  // the change of view: v = 'plan' | 'vogel' | 'fuss'; o: { x, y: a place, yaw, fokus: { art, id } | { x, y, gr, h, front } | null,
  // ganz: the whole garden (plan, Vogelblick), sofort: a cut, neben: a window beside which the place is to be seen,
  // frei: from a side with nothing in the way of the place, or of [[x, y] …] there }. → true when the view is (or is on its way to) v
  function geh(v, o = {}) {
    const mode = MODE[v];
    if (!mode) return false;
    if (!S.on && (GBAU.on || rahmenAn())) start();
    // the camera of now – in a flight, where it has got to
    applyCam();
    const A = pose(P.mode);
    if (S.fl) A.d = S.fl.d > 0 ? S.fl.d : null;
    const von = P.mode;
    if (von === 'top' && mode !== 'top') S.planAlt = { tx: P.tx, ty: P.ty, th: P.th };
    const K = kontext(o),
      Z =
        v === 'plan'
          ? GGAR.zielPlan(K.c)
          : v === 'vogel'
            ? GGAR.zielVogel(K.c, K.wahl, (FREI || o.frei) && K.seite)
            : GGAR.zielFuss(K.c, K.platz, FREI && K.gut);
    // v25-erleben: the plan's noon light and the light of the hour dissolve into each other (gg/gg_hinein.js)
    if (S.on && !o.sofort && window.GGHINEIN) window.GGHINEIN.vor(von, mode);
    setze(Z);
    if (o.neben) daneben(o.neben, o);
    S.gesetzt = null;
    S.merke = true;
    // the Vogelblick round what the plan showed: going back, the plan is exactly as it was left
    S.ausPlan = mode === 'orbit' && von === 'top' && !K.c.fokus && !K.c.ort;
    const T = S.on && !o.sofort && !S.gleich && !ruhig() ? GGAR.dauer(A, eigeneKamera()) : 0;
    if (T > 0) {
      S.fl = { A, t: 0, T, v, d: A.d };
      GGCAM.fn = kamera;
      document.body.dataset.ggFlug = '1';
      S.n.flug++;
    } else {
      endeFlug();
      S.n.schnitt++;
    }
    miniSicher(0);
    markDirty(true);
    KERN.emit('gg:flug', { v, an: !!S.fl });
    return true;
  }
  const ansicht = () => NAME[P.mode] || 'fuss';
  // Tab: plan → Vogelblick → on foot → plan; Shift+Tab back
  function weiter(dir = 1) {
    const v = S.fl ? S.fl.v : ansicht();
    return geh(FOLGE[(FOLGE.indexOf(v) + (dir < 0 ? 2 : 1)) % 3]);
  }
  const hier = (x, y, o = {}) => geh('fuss', Object.assign({}, o, { x, y }));

  // ---------------- Vorher | Nachher ----------------
  const gruppen = () => {
    let n = 0;
    for (const L of GB3D.LIVE.values()) if (L.group.visible) n++;
    return n;
  };
  // fest (luftbild, gg/gg_luftbild.js): it stays while things of today are chosen and put right – until the one who asked for it, or V, ends it
  // the key of „Heute“: V, on foot H – there V is what it is in the game, the figure or one's own eyes (game/input.js). Falko, 23.12.2026, 20:29: „Mit V klappt es
  // nicht, da er hier nur den Garten von heute als Vergleich zeigt“
  const heuteTaste = () => (P.mode === 'walk' ? 'H' : 'V');
  function vorher(on, fest) {
    on = on === undefined ? !S.vor : !!on;
    if (on === !!S.vor || (on && !S.on)) return !!S.vor;
    S.vorFest = on && !!fest;
    if (on) {
      S.vor = { show: !!(GPLAN.state && GPLAN.state.show) };
      GB3D.sichtbar(false);
      if (S.vor.show) GPLAN.setShow(false);
    } else {
      const v = S.vor;
      S.vor = null;
      GB3D.sichtbar(true);
      if (v.show) GPLAN.setShow(true);
    }
    document.body.dataset.ggVorher = on ? '1' : '';
    // with the workplace its hint line says it (the bar's button shows the state); without it the own sign
    const G = window.GG;
    if (G && G.on && G.hinweis) {
      try {
        // (v26-praxis: the panel of „Vergleichen“ says it itself)
        if (!S.vorFest)
          G.hinweis(
            on && !(window.GGREITER && window.GGREITER.tafel)
              ? `Der Garten, wie er heute ist. ${heuteTaste()} zeigt wieder deinen Entwurf.`
              : null
          );
      } catch (e) {}
    }
    if (S.schild) S.schild.hidden = !on || rahmenAn();
    S.ver++;
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    if (window.GG && window.GG.neu) window.GG.neu();
    markDirty(true);
    KERN.emit('gg:vorher', { on });
    return on;
  }

  // ---------------- the Vogelblick: the wheel towards the pointer, the right button moves, a double click ----------------
  function strahl(e) {
    applyCam();
    cam.updateMatrixWorld();
    const r = cv.getBoundingClientRect();
    RC.setFromCamera(
      new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1),
      cam
    );
    return RC.ray;
  }
  function bodenUnter(e) {
    const q = strahl(e);
    return GGAR.strahlBoden(
      [q.origin.x, -q.origin.z, q.origin.y],
      [q.direction.x, -q.direction.z, q.direction.y],
      boden,
      Math.max(300, P.r * 6)
    );
  }
  // the target stays over the ground and near the garden
  function haltZiel(dz) {
    const g = GGAR.rahmen(GPLAN.site().boundary, LAGE),
      t = LAGE.zurueck(P.tgt[0], P.tgt[1]);
    [P.tgt[0], P.tgt[1]] = LAGE.nach(GGAR.clamp(t[0], g.x0 - 90, g.x1 + 90), GGAR.clamp(t[1], g.y0 - 90, g.y1 + 90));
    P.tgt[2] = boden(P.tgt[0], P.tgt[1]) + GGAR.clamp(dz, 0.3, 8);
  }
  const imBild = e => e.target === cv && S.on;
  // Most people at a laptop have no mouse at hand (Falko, 1.1.2027: „am Laptop hat man ja meistens keine Maus, sondern man benutzt … einfach nur das Trackpad“). Two fingers look round on foot; above
  // the garden they turn the view sideways and bring it nearer up and down, as on a map. Spreading them goes nearer in both
  let PAD = null,
    padVon = null;
  function vomPad(e) {
    if (padVon !== e) ((padVon = e), (PAD = GGAR.pad(e, PAD)));
    return PAD.pad;
  }
  const halte1 = (v, m) => Math.max(-m, Math.min(m, v));
  function fussRad(e) {
    const G = window.GGGRIFF;
    if (HUD.LOCK.on || (G && G.S.hand) || PLAY.seated() || !vomPad(e)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.ctrlKey) return void zoom3(Math.exp(halte1(e.deltaY, 30) * 0.01));
    look(halte1(e.deltaX, 90) * 0.14, -halte1(e.deltaY, 90) * 0.11);
  }
  function rad(e) {
    if (!imBild(e)) return;
    if (S.fl) {
      // input waits while the flight lasts
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    if (P.mode === 'walk') return void fussRad(e);
    if (P.mode !== 'orbit') return;
    const finger = vomPad(e);
    // (Shift and the wheel turn what is in hand: gg/gg_griff.js)
    e.preventDefault();
    e.stopImmediatePropagation();
    if (finger && !e.ctrlKey && PAD.achse !== 'y') {
      if (PAD.achse === 'x') {
        P.az += halte1(e.deltaX, 90) * 0.22;
        markDirty();
      }
      return;
    }
    const dz = P.tgt[2] - boden(P.tgt[0], P.tgt[1]),
      g = bodenUnter(e),
      far = g ? Math.hypot(g[0] - P.tgt[0], g[1] - P.tgt[1]) / (2.5 * P.r) : 0;
    // a point near the horizon would pull the view far away: not farther than two and a half distances from the target
    if (far > 1) for (let i = 0; i < 3; i++) g[i] = P.tgt[i] + (g[i] - P.tgt[i]) / far;
    const z = GGAR.zoomZu(P.tgt, P.r, g, Math.exp(e.ctrlKey ? halte1(e.deltaY, 30) * 0.01 : e.deltaY * (finger ? 0.002 : 0.0012)), 4, ORBMAX()), // prettier-ignore
      q = z.r / P.r;
    P.tgt = z.tgt;
    P.r = z.r;
    // the target's height over the ground changes with the distance – so the ground under the pointer really stays under it
    haltZiel(dz * q);
    markDirty();
  }
  // two fingers in the Vogelblick: the ground under their middle stays under it, spreading brings it nearer, turning them turns the view. The first finger has been turning the
  // view until then (game/input.js); it is not heard again before both are up, or the view would jump
  const FINGER = new Map();
  let paar = null;
  const zweie = () => {
    const [a, b] = [...FINGER.values()];
    return {
      clientX: (a[0] + b[0]) / 2,
      clientY: (a[1] + b[1]) / 2,
      weit: Math.max(24, Math.hypot(b[0] - a[0], b[1] - a[1])),
      dreh: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI,
    };
  };
  function fingerAb(e) {
    FINGER.set(e.pointerId, [e.clientX, e.clientY]);
    if (FINGER.size !== 2 || P.mode !== 'orbit' || S.fl) return false;
    const m = zweie(),
      g = bodenUnter(m);
    paar = { ...m, r: P.r, az: P.az, g, dz: P.tgt[2] - boden(P.tgt[0], P.tgt[1]) };
    return true;
  }
  function fingerZug(e) {
    if (!FINGER.has(e.pointerId)) return false;
    FINGER.set(e.pointerId, [e.clientX, e.clientY]);
    if (!paar) return false;
    if (FINGER.size !== 2 || P.mode !== 'orbit' || S.fl) return true;
    const m = zweie();
    P.r = GGAR.clamp((paar.r * paar.weit) / m.weit, 7, ORBMAX());
    P.az = paar.az - (((m.dreh - paar.dreh + 540) % 360) - 180);
    if (paar.g) haelt(m, paar.g, paar.g[2], paar.dz);
    markDirty();
    return true;
  }
  function fingerAuf(e) {
    FINGER.delete(e.pointerId);
    if (!FINGER.size) paar = null;
  }
  // the view goes so far that the ground at g (height z) lies under the pointer
  function haelt(e, g, z, dz) {
    const q = strahl(e),
      ab = q.direction.y;
    if (ab > -0.02) return null;
    const t = (z - q.origin.y) / ab,
      x = q.origin.x + q.direction.x * t,
      y = -(q.origin.z + q.direction.z * t);
    if (!g) return [x, y, z];
    if (Math.hypot(g[0] - x, g[1] - y) > P.r * 2) return g;
    P.tgt[0] += g[0] - x;
    P.tgt[1] += g[1] - y;
    haltZiel(dz);
    return g;
  }
  // A window that speaks of a place lies over the middle of the picture, on a phone always: the place goes into the middle of the largest part that stays free, seen from as far and as
  // steeply as before. Where the window leaves the middle alone nothing changes
  function daneben(el, o) {
    if (P.mode === 'walk' || el.hidden || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return;
    const q = cv.getBoundingClientRect(),
      w = el.getBoundingClientRect(),
      m = q.width * 0.12,
      mx = q.left + q.width / 2,
      my = q.top + q.height / 2;
    if (!w.width || mx < w.left - m || mx > w.right + m || my < w.top - m || my > w.bottom + m) return;
    const R = raender(),
      [l, r, t, b] = [q.left, q.right, q.top + R.t, q.bottom - R.b],
      gross = f => Math.max(0, f[1] - f[0]) * Math.max(0, f[3] - f[2]),
      F = [[l, r, t, Math.min(b, w.top)], [l, r, Math.max(t, w.bottom), b], [l, w.left, t, b], [w.right, r, t, b]].sort((p, n) => gross(n) - gross(p))[0], // prettier-ignore
      e = { clientX: (F[0] + F[1]) / 2, clientY: (F[2] + F[3]) / 2 },
      z = boden(o.x, o.y);
    if (F[1] - F[0] < 120 || F[3] - F[2] < 120) return;
    eigeneKamera();
    const hoch = Math.atan(((my - e.clientY) / (q.height / 2)) * Math.tan((cam.fov * Math.PI) / 360)) * (180 / Math.PI),
      i = S.innen;
    S.innen = true;
    try {
      if (P.mode === 'orbit') {
        const el0 = P.el;
        P.el = GGAR.clamp(P.el + hoch, 8, 80);
        P.r *= Math.sin((el0 * Math.PI) / 180) / Math.sin((P.el * Math.PI) / 180);
        S.soll = { az: P.az, el: P.el };
        for (let k = 0; k < 3; k++) haelt(e, [o.x, o.y, z], z, P.tgt[2] - boden(P.tgt[0], P.tgt[1]));
      } else {
        const g = haelt(e, null, z);
        if (g) {
          P.tx += o.x - g[0];
          P.ty += o.y - g[1];
        }
      }
    } finally {
      S.innen = i;
    }
  }
  // planer (2.1.2027, a tester's way on a phone): the whole garden is no wider than a hand there, and a bench somebody puts into it seven points large – he taps, and nothing seems to
  // happen. So the view goes up to what has just come, no nearer than to see what stands around it. What he still has in his hand goes down beside it with the next tap
  // ab: smaller than so many points on the screen, and the view is on its way
  function naeher({ x, y, gr }, ab) {
    const weit = Math.hypot(cam.position.x - x, cam.position.y - boden(x, y), cam.position.z + y),
      r = GGAR.nahGenug({ gr, weit, hoch: stage.clientHeight, fov: cam.fov, ab });
    return !!r && geh('vogel', { fokus: null, x, y, r, az: P.az, el: GGAR.clamp(P.el, 32, 60), frei: true });
  }
  function gesetzt(d) {
    if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y) || P.mode !== 'orbit' || S.fl || !GGFINGER.an()) return;
    const it = d.art === 'bau' && GBAU.state.items.at(-1),
      B = it && GBAU.built(it);
    naeher({ x: d.x, y: d.y, gr: B ? Math.max(B.o.w, B.o.d) : d.art === 'pflanze' ? 2.5 : 6 }, 44);
  }
  // what is chosen and would lie under that sheet glides into the free part of the picture above it
  function freiMachen() {
    if (!S.on || P.mode !== 'orbit' || S.fl || !blatt()) return;
    const sel = auswahl(),
      f = fokusVon(sel);
    if (!f) return;
    applyCam();
    cam.updateMatrixWorld();
    const q = cv.getBoundingClientRect(),
      v = new THREE.Vector3(f.x, f.z + f.h / 2, -f.y).project(cam),
      x = q.left + ((v.x + 1) / 2) * q.width,
      y = q.top + ((1 - v.y) / 2) * q.height,
      oben = q.top + 76,
      unten = q.bottom - blatt() - 56,
      seite = Math.min(60, q.width * 0.15);
    // (a thing chosen from so far away that no finger can move it: one goes up to it. Not to a plant: a tree is large enough, and easily tapped by mistake)
    if (sel.art === 'bau' && GGFINGER.an() && naeher(f, 30)) return;
    if (v.z < 1 && y > oben && y < unten && x > q.left + seite && x < q.right - seite) return;
    const A = pose(P.mode);
    haelt(
      {
        clientX: GGAR.clamp(x, q.left + q.width * 0.3, q.right - q.width * 0.3),
        clientY: oben + (unten - oben) * 0.62,
      },
      [f.x, f.y, f.z],
      f.z,
      P.tgt[2] - boden(P.tgt[0], P.tgt[1])
    );
    if (!ruhig()) {
      S.fl = { A, t: 0, T: 0.35, v: 'vogel', d: A.d };
      GGCAM.fn = kamera;
    }
    markDirty(true);
  }
  function zeigerAb(e) {
    if (!imBild(e)) return;
    if (e.pointerType === 'touch' && GGFINGER.an() && fingerAb(e)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    // a click during a flight does not act on the moving camera: the flight ends at once and the click acts in the view it was going to
    if (S.fl) {
      endeFlug();
      if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    }
    if (P.mode !== 'orbit' || e.button !== 2) return;
    // the right button moves the view: the ground under the pointer follows the pointer
    e.preventDefault();
    e.stopImmediatePropagation();
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (er) {}
    const g = bodenUnter(e);
    S.zug = { id: e.pointerId, g, z: g ? g[2] : P.tgt[2], dz: P.tgt[2] - boden(P.tgt[0], P.tgt[1]) };
  }
  function zeigerZug(e) {
    if (e.pointerType === 'touch' && fingerZug(e)) return void e.stopImmediatePropagation();
    const Z = S.zug;
    if (!Z || e.pointerId !== Z.id) return;
    e.stopImmediatePropagation();
    if (P.mode !== 'orbit' || S.fl) return;
    const g = haelt(e, Z.g, Z.z, Z.dz);
    if (!g) return;
    Z.g = g;
    markDirty();
  }
  function zeigerAuf(e) {
    fingerAuf(e);
    if (!S.zug || e.pointerId !== S.zug.id) return;
    e.stopImmediatePropagation();
    S.zug = null;
  }
  const keinMenue = e => {
    if (imBild(e) && P.mode !== 'walk') e.preventDefault();
  };
  // a planned thing under the pointer (Vogelblick): { id, flach, p: [x, y] } or null
  function dingUnter(e) {
    const q = strahl(e),
      L = [];
    for (const l of GB3D.LIVE.values()) if (l.group.visible) L.push(l.group);
    const hit = RC.intersectObjects(L, true)[0];
    if (!hit || !hit.object.userData.gbau) return null;
    const l = GB3D.LIVE.get(hit.object.userData.gbau);
    return q && l ? { id: hit.object.userData.gbau, flach: !!l.B.facts.flaeche, p: [hit.point.x, -hit.point.z] } : null;
  }
  // a thing that stands at a point of the plan (what lies – a lawn, a terrace – one may stand on)
  function dingBei(x, y) {
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (B && !B.facts.flaeche && GBREGELN.inP([x, y], GBREGELN.corners(it, GBREGELN.wallRect(B)))) return it.id;
    }
    return 0;
  }
  function doppel(e) {
    if (window.GGZEICHNEN && window.GGZEICHNEN.eben) return; // natur-wege: it ended a line or took a point
    if (!imBild(e) || S.fl || e.button > 0 || armiert() || document.body.dataset.ggschau) return; // echt-bauen schau
    if (P.mode === 'walk') {
      // on foot one goes to the spot one points at, and looks on the same way (V78: with a trackpad that is easier than the keys)
      if (HUD.LOCK.on || PLAY.seated() || document.body.dataset.ggtraegt === '1') return;
      const d = dingUnter(e),
        g = d ? (d.flach ? d.p : null) : bodenUnter(e),
        weit = g ? Math.hypot(g[0] - P.x, g[1] - P.y) : 0;
      if (weit < 1.2 || weit > 80) return;
      e.preventDefault();
      hier(g[0], g[1], { yaw: P.yaw });
      return;
    }
    merkeAuswahl();
    if (P.mode === 'top') {
      if (SITEPLAN.S.draw || !SITEPLAN.ground) return;
      const gp = SITEPLAN.ground(e);
      if (!gp || (!S.vor && dingBei(gp[0], gp[1]))) return;
      e.preventDefault();
      // the double click's first tap on free ground let go of what was chosen: it is what one wants to look at from there
      if (S.selWeg && performance.now() - S.selWeg.t < 900 && !auswahl()) waehle(S.selWeg.sel);
      hier(gp[0], gp[1]);
      return;
    }
    const d = dingUnter(e);
    if (d && !d.flach) {
      // a thing: close to it
      e.preventDefault();
      waehle({ art: 'bau', id: d.id });
      geh('vogel', { fokus: { art: 'bau', id: d.id } });
      return;
    }
    const g = d ? d.p : bodenUnter(e);
    if (g) {
      e.preventDefault();
      hier(g[0], g[1]);
    }
  }
  function taste(e) {
    if (!S.on || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    // with the frame, the frame has the keys (Tab → GG.ansicht → geh; V through GG.taste)
    if (rahmenAn() && window.GG.taste) return;
    if (tippt() || besetzt()) return;
    const k = e.key;
    if (k === 'Tab') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) weiter(e.shiftKey ? -1 : 1);
    } else if (k === 'h' || k === 'H' || ((k === 'v' || k === 'V') && P.mode !== 'walk')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) vorher();
    }
  }

  // ---------------- the small plan on foot ----------------
  function miniBau() {
    const el = document.createElement('div');
    el.id = 'gg-ansicht-mini';
    el.className = 'gg-ansicht-mini';
    el.hidden = true;
    el.innerHTML =
      `<svg width="${MW}" height="${MH}" viewBox="0 0 ${MW} ${MH}" role="img" aria-label="Kleiner Plan – antippen, um dort zu stehen"><title>Antippen: dort stehen</title>` +
      '<g class="gg-ansicht-m-fest"></g><polygon class="gg-ansicht-m-kegel" points=""/><circle class="gg-ansicht-m-ich" r="4.5"/></svg>' +
      '<button type="button" class="gg-ansicht-m-fuss" title="Zum Plan (Tab)"><span>Plan</span><span class="gg-ansicht-key">Tab</span></button>' +
      '<button type="button" class="gg-ansicht-m-zu" aria-label="Kleinen Plan ein- und ausklappen"></button>'; // natur-menue
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    const svg = el.querySelector('svg');
    svg.addEventListener('pointerdown', e => {
      if (e.button > 0 || S.fl || !S.mini.M) return;
      e.preventDefault();
      e.stopPropagation();
      const r = svg.getBoundingClientRect(),
        p = S.mini.M.von(((e.clientX - r.left) / r.width) * MW, ((e.clientY - r.top) / r.height) * MH);
      hier(p[0], p[1]);
    });
    el.querySelector('button').addEventListener('click', () => geh('plan'));
    // natur-menue: folded to one line when it is in the way, remembered like the fold-outs of the workplace
    const zu = el.querySelector('.gg-ansicht-m-zu'),
      falt = () => (window.GG && window.GG.falt) || null,
      klapp = auf => {
        el.classList.toggle('klein', !auf);
        zu.title = auf ? 'Kleinen Plan einklappen' : 'Kleinen Plan zeigen';
        zu.setAttribute('aria-expanded', String(auf));
      };
    zu.addEventListener('click', () => {
      const auf = el.classList.contains('klein');
      if (falt()) falt().setze('fuss:plan', auf);
      klapp(auf);
      zu.blur();
    });
    klapp(!falt() || falt().offen('fuss:plan', true));
    S.mini = {
      el,
      fest: el.querySelector('.gg-ansicht-m-fest'),
      kegel: el.querySelector('.gg-ansicht-m-kegel'),
      ich: el.querySelector('.gg-ansicht-m-ich'),
      M: null,
      t: 1,
      sigFest: '',
      sigIch: '',
      n: 0,
    };
    const sch = document.createElement('div');
    sch.id = 'gg-ansicht-vorher';
    sch.className = 'gg-ansicht-vorher';
    sch.hidden = true;
    sch.innerHTML =
      '<span>Der Garten, wie er <b>heute</b> ist</span><button type="button" title="Das Geplante wieder zeigen (V)">Entwurf <span class="gg-ansicht-key">V</span></button>';
    el.parentNode.appendChild(sch);
    sch.querySelector('button').addEventListener('click', () => vorher(false));
    S.schild = sch;
  }
  // what stands still in the small plan, and a signature of it
  const festSig = () =>
    [
      S.ver,
      JSON.stringify(S.sel),
      GPLAN.ui ? GPLAN.ui.ver || 0 : 0,
      GPLAN.state ? GPLAN.state.items.length : 0,
      GBAU.state.items.length,
      GBAU.state.entw.cur,
      window.PHASE | 0,
    ].join('|');
  function miniFest() {
    const m = S.mini,
      site = GPLAN.site(),
      L = {
        grenze: site.boundary,
        wege: site.paths,
        haeuser: site.buildings.map(b => b.foot),
        dinge: [],
        pflanzen: [],
      };
    m.M = GGAR.miniMass(GGAR.rahmen(site.boundary, LAGE), MW, MH);
    // the brook next to the garden
    const tl = STREAM.tLim;
    L.bach = [];
    for (let t = tl[0]; t <= tl[1]; t += 3) L.bach.push(STREAM.wpt(t, STREAM.cOff(t)));
    if (!S.vor) {
      for (const it of GBAU.state.items) {
        const B = GBAU.built(it);
        if (!B) continue;
        L.dinge.push({
          poly: GBREGELN.corners(it, GBREGELN.wallRect(B)),
          art: GBKAT.wasser(it.typ) ? 'teich' : B.facts.linie ? 'linie' : B.facts.flaeche ? 'flaeche' : 'bau',
          an: !!S.sel && S.sel.art === 'bau' && S.sel.id === it.id,
        });
      }
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const s = GPLAN.M.sizeAt(e.p, e.age === null ? 0 : e.age, e.seed);
          L.pflanzen.push({ x: e.x, y: e.y, r: s.w / 2 });
        }
    }
    m.fest.innerHTML = GGAR.miniBild(m.M, L);
    m.n++;
  }
  function miniIch() {
    const m = S.mini,
      q = GGAR.miniIch(m.M, P.x, P.y, P.yaw);
    m.kegel.setAttribute('points', q.kegel);
    m.ich.setAttribute('cx', q.cx.toFixed(1));
    m.ich.setAttribute('cy', q.cy.toFixed(1));
  }
  // shown on foot, not during a flight; drawn at most four times a second and only what changed
  function miniZeig(dt = 0) {
    const m = S.mini;
    if (!m || m.aus) return;
    const zeig = S.on && P.mode === 'walk' && !S.fl && !(window.GGGENUSS && window.GGGENUSS.an); // natur-geniessen
    if (m.el.hidden === zeig) {
      m.el.hidden = !zeig;
      m.t = 1;
    }
    if (!zeig) return;
    m.t += dt;
    if (m.t < 0.25) return;
    m.t = 0;
    const fs = festSig(),
      is = P.x.toFixed(1) + '|' + P.y.toFixed(1) + '|' + Math.round(P.yaw / 3);
    if (fs !== m.sigFest) {
      m.sigFest = fs;
      m.sigIch = '';
      miniFest();
    }
    if (is !== m.sigIch) {
      m.sigIch = is;
      miniIch();
    }
  }
  // the small plan must never stop a frame or a change of view: after an error it stays away
  function miniSicher(dt) {
    try {
      miniZeig(dt);
    } catch (e) {
      if (S.mini && !S.mini.aus) {
        S.mini.aus = true;
        S.mini.el.hidden = true;
        console.warn('gg_ansicht: kleiner Plan', e);
      }
    }
  }
  // for tests and the others: the small plan as it is
  function mini() {
    const m = S.mini;
    if (!m) return null;
    if (!m.M) miniFest();
    return {
      sichtbar: !m.el.hidden,
      breite: MW,
      hoehe: MH,
      zu: m.M.zu,
      von: m.M.von,
      ich: m.M.zu(P.x, P.y),
      gezeichnet: m.n,
      klick: (px, py) => {
        const p = m.M.von(px, py);
        return hier(p[0], p[1]);
      },
    };
  }
  // the walker in the plan: where „Zu Fuß“ goes back to
  const HOOK = {
    draw(pr) {
      if (!S.on || P.mode !== 'top') return '';
      const a = ((P.yaw - topAz()) * Math.PI) / 180, // (lage: against what is up in the plan)
        c = pr(P.x, P.y, 0.1);
      // (from on foot into the plan it is drawn once before the camera has left the walker's head: the feet are then in the camera's own plane, 1/0)
      if (!c.every(Number.isFinite)) return '';
      const k = [-0.5, 0.5].map(d => [c[0] + Math.sin(a + d) * 44, c[1] - Math.cos(a + d) * 44]),
        f = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
      return `<g class="gg-ansicht-ich"><polygon points="${f(c)} ${f(k[0])} ${f(k[1])}"/><circle cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="5"/></g>`;
    },
  };

  // ---------------- per frame, start and end of the mode ----------------
  function merkeAuswahl() {
    const s = auswahl();
    if (gleich(s, S.sel)) return;
    if (!s && S.sel && S.sel.art) S.selWeg = { sel: S.sel, t: performance.now() };
    S.sel = s;
    // something is taken in hand: what is planned is shown again
    if (s && S.vor && !S.vorFest) vorher(false);
  }
  function takt(dt) {
    const F = S.fl;
    if (F) {
      F.t += dt;
      markDirty();
      if (F.t >= F.T) {
        endeFlug();
        if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
      }
    }
    if (!S.on) return;
    if (!S.fl && S.merke) {
      S.merke = false;
      S.gesetzt = zustand();
    }
    // the Vogelblick turned by hand: that side is kept for the next time
    if (
      !S.fl &&
      P.mode === 'orbit' &&
      S.soll &&
      (Math.abs(P.az - S.soll.az) > 0.5 || Math.abs(P.el - S.soll.el) > 0.5)
    ) {
      S.eigen = { az: GGAR.norm(P.az), el: P.el };
      S.soll = { az: P.az, el: P.el };
    }
    merkeAuswahl();
    miniSicher(dt);
  }
  function start() {
    if (S.on) return;
    S.on = true;
    // (the mode's own first view may have moved the target already – then the mode has kept the one it found)
    const t0 = GBAU.ui.tgt0 && GBAU.ui.tgt0.tgt;
    S.orbit0 = (Array.isArray(t0) ? t0 : P.tgt).slice();
    S.eigen = S.soll = S.gesetzt = S.planAlt = S.selWeg = null;
    S.ausPlan = false;
    S.sel = auswahl();
    const L = (t, n, f, o) => {
      t.addEventListener(n, f, o);
      S.aus.push(() => t.removeEventListener(n, f, o));
    };
    S.aus.push(KERN.tick(takt, 'gg/gg_ansicht'));
    S.aus.push(
      KERN.on('gbau:geaendert', () => {
        S.ver++;
        if (S.vor && !S.vorFest) vorher(false);
      })
    );
    S.aus.push(KERN.on('gbau:auswahl', merkeAuswahl));
    S.aus.push(KERN.on('gg:auswahl', merkeAuswahl));
    // (once the sheet stands there with what it says)
    const frei = () => setTimeout(freiMachen, 90);
    S.aus.push(KERN.on('gg:auswahl', d => d && d.art && frei()));
    S.aus.push(KERN.on('gbau:zieht', d => d && d.ende && frei()));
    S.aus.push(KERN.on('gg:gesetzt', gesetzt));
    // something taken from the library to be set: what is planned is shown again
    S.aus.push(
      KERN.on('gg:arm', d => {
        if (d && d.art && S.vor) vorher(false);
      })
    );
    // before everything on the canvas: input waits during a flight; the Vogelblick's wheel and right button
    L(window, 'keydown', taste, true);
    L(window, 'wheel', rad, { passive: false, capture: true });
    L(window, 'pointerdown', zeigerAb, true);
    L(window, 'pointermove', zeigerZug, true);
    L(window, 'pointerup', zeigerAuf, true);
    L(window, 'pointercancel', zeigerAuf, true);
    L(window, 'contextmenu', keinMenue, true);
    L(window, 'dblclick', doppel, true);
    // a page left during „Vorher“ must not keep the plants hidden
    L(window, 'pagehide', () => vorher(false));
    SITEPLAN.hooks.push(HOOK);
    S.aus.push(() => {
      const i = SITEPLAN.hooks.indexOf(HOOK);
      if (i >= 0) SITEPLAN.hooks.splice(i, 1);
    });
    miniBau();
    S.aus.push(() => {
      S.mini.el.remove();
      S.schild.remove();
      S.mini = S.schild = null;
    });
  }
  function stop() {
    if (!S.on) return;
    vorher(false);
    endeFlug();
    S.on = false;
    S.zug = null;
    for (const f of S.aus.splice(0)) f();
    document.body.dataset.ggVorher = '';
    // the model view of the game looks at the pavilion again
    if (S.orbit0) P.tgt = S.orbit0;
    S.orbit0 = null;
    markDirty(true);
  }
  const modus = d => (d && d.on ? start() : rahmenAn() || GBAU.on ? null : stop());
  KERN.on('gbau:modus', modus);
  KERN.on('gg:modus', modus);
  // the frame (gg/gg_rahmen.js): it changes the views through geh (GG.ansicht) and handles Tab itself; here the keys V and H and the switch in
  // its top bar
  (window.GGQ = window.GGQ || []).push(GG => {
    const heute = e => (e && e.repeat) || (S.on && (vorher(), true));
    if (GG.taste) {
      GG.taste('v', heute, { wenn: () => P.mode !== 'walk' }); // (on foot it goes on to the game: game/input.js setView3)
      GG.taste('h', heute);
    }
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'vorher',
        order: 40,
        html: () => `Heute <span class="gg-key">${heuteTaste()}</span>`,
        klick: () => vorher(),
        an: () => !!S.vor,
      });
  });
  return {
    geh,
    weiter,
    hier,
    vorher,
    heuteTaste,
    mini,
    ansicht,
    vomPad,
    // tests: the side chosen for a thing with every candidate, a free spot, the state
    richtung: (sel, r) => {
      const F = fokusVon(sel);
      return F
        ? GGAR.besteRichtung(
            Object.assign({}, F, { el0: F.el0 || (F.flach ? 30 : F.klein ? 22 : 16) }),
            r || 9,
            hindernisse(sel)
          )
        : null;
    },
    platz: (x, y) => {
      const L = stehLage();
      return GGAR.freierPlatz(x, y, (a, b) => GGAR.stehFrei(a, b, L));
    },
    // v25-erleben: … asked for many places at once: (x, y) → may one stand there
    eigeneKamera, // v25-erleben
    unberuehrt: () => unberuehrt(), // does the view still show what the last change of view set? (grund/pruefer/ankunft.js)
    steht: () => {
      const L = stehLage();
      return (x, y) => GGAR.stehFrei(x, y, L);
    },
    gruppen,
    hindernisse, // echt-bauen assistent: what may stand between the camera and a place
    boden,
    get an() {
      return S.on;
    },
    get fliegt() {
      return !!S.fl;
    },
    get vorherAn() {
      return !!S.vor;
    },
    get S() {
      return S;
    },
    rein: GGAR,
  };
})();
window.GGANSICHT = GGANSICHT;
