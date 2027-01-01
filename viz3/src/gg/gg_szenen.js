// ===================== natur-szenen: ready-made corners on the shelf and into the garden (GGSZENEN) =====================
// Falko, 23.12.2026: „noch mehr vorgefertigte Designs und auch schöne Dekorationen in der Nacht … alles was sozusagen gemütlich macht“. The shelf „Fertige
// Ecken“ shows every corner by day and in the evening; one is chosen, its panel says what it is good for, what it costs and where it lies best on this
// plot. It follows the pointer as it will stand – the real things, laid on the real ground –, turns to the view, the evening sun or the brook, gives way to
// trees and houses, and one click sets it. From then on it is so many single things of the plan; one „Rückgängig“ takes them all back.
//   the layout, its fitting in, its places and prices: gbau/gb_szenen.js (pure); the recipes: gbau/gb_szenen_daten.js
// The preview is made of the same shared geometries and materials the set corner has (GB3D's store, GGDINGE's prototypes): no new shader program;
// what lies on the ground is a translucent sheet until it is set. Nothing exists before a corner is chosen, nothing runs per frame without one.
// With the frame: art 'szene' is this module's own ('GG.arm'): the pointer, the wheel, R, Q, Esc and E are its while one is armed (gg_griff.js asks
// faengt() and fuehrt); without a click nothing is written to the plan.
import * as THREE from 'three';
import { cam, scene, stage, V } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, plain } from '../core/assets.js';
import { toast } from '../audio/audio.js';
import { P } from '../game/walkable.js';
import { applyCam } from '../game/camera.js';
import { cv } from '../game/input.js';
import { PLAN } from '../pavilion/plan.js';
import { worldOf } from '../garden/site_base.js';
import { GSEATS } from '../garden/garten_kit.js';
import { BAUMLISTE } from '../garden/trees.js';
import { GARAGE } from '../garden/garage.js';
import { PLAY } from '../game/play.js';
import { HUD } from '../game/hud.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GPSUN } from '../gplan/gplan_sun.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKETTE } from '../gbau/gb_kette.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBANBAU } from '../gbau/gb_anbau.js';
import { GBUFER } from '../gbau/gb_bachufer.js';
import { GBSZENEN } from '../gbau/gb_szenen.js';
import { GGGRIFFREIN as RN } from './gg_griff_rein.js';
import { GGGEIST } from './gg_geist.js';
import { GGFINGER } from './gg_finger.js';
import { GGDATEN } from './gg_dinge_daten.js';
import { GGDINGE } from './gg_dinge.js';
import { GGWAND } from './gg_dinge_wand.js';
import { GGSZBILD } from './gg_szenen_bild.js';
export const GGSZENEN = (() => {
  const S = {
    id: '', // the corner chosen
    g: 1,
    k: 0,
    abend: false, // the cards show the evening
    dreh: null, // a turn given by hand (heading az), null: by itself
    ziel: null, // { x, y, az, fang, wort }
    erg: null, // GBSZENEN.setze there
    maus: { x: 0, y: 0, auf: false, je: false },
    ab: null,
    fest: null, // a place taken with „Dort ansehen“: the preview waits there until the pointer moves on the ground
    platz: null, // where dorthin showed it last (zurueck)
    letzte: null, // the corner set last: { id, g, k, x, y, az, ids, pfl, stand }
    nacht: null, // the clock before „Am Abend ansehen“
    gesetzt: 0,
    ms: 0,
    bau: 0,
    fehler: '',
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rad = d => (d * Math.PI) / 180;
  const rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  const armiert = () => {
    const g = rahmen(),
      a = g && g.armiert;
    return a && a.art === 'szene' ? a.id : '';
  };
  const zuFuss = () => P.mode === 'walk' && !PLAN.on && !PLAY.seated();
  const L = () => (S.id ? GBSZENEN.baue(S.id, { g: S.g, k: S.k }) : null);

  // ---------------------------------------------------------------- the garden as it is now ----------------------------------------------------------------
  const BAUM = { apple: 'dem Apfelbaum', cherry: 'der Kirsche', alder: 'der Erle', willow: 'der Weide' };
  let UK = '',
    UM = null;
  // what really stands there: today (construction phase 0) it is the old tin garage on the slab – the big pavilion is only an idea one may add
  // (Falko, 23.12.2026), so no corner may count on it, lean on it or be described by it. While its foundation is dug nothing stands there.
  function heutig(b) {
    const ph = window.PHASE | 0,
      e = { key: b.key, name: b.name, gen: b.gen, h: b.h, P: b.foot };
    // (V23b: GPLAN.site() names the old garage itself – natur-haus2: also where a draft put it)
    if (b.key === 'garage' && ph < 1) return Object.assign(e, { alt: true });
    if (b.key !== 'pavillon' || ph >= 5) return e;
    // (a draft took the garage away or moved it: then it is not on the slab)
    if (ph > 0 || GARAGE.stand) return null;
    return { key: 'garage', name: 'Garage', gen: 'der Garage', h: 2.4, P: b.platte || b.foot, alt: true };
  }
  // the walls something may lean on: the measured ones of the houses (gbau/gb_passung.js – a shelter on posts has none; planned houses too), where a canopy
  // takes hold, and the three closed sides of the old garage
  function waende(bauten) {
    const L = [];
    try {
      for (const h of GBANBAU.hosts(GBAU.state.items, null, GBAU.built)) {
        if (h.key === 'pavillon' && (window.PHASE | 0) < 5) continue;
        if (bauten.some(b => b.alt && b.key === h.key)) continue; // (the tin garage's three closed sides: below)
        const bau = bauten.find(b => b.key === h.key) || { key: h.key, name: h.name, gen: '', P: h.P };
        for (const w of h.W || []) L.push({ p: w.a, q: w.b, n: w.n, bau, dock: true });
      }
    } catch (e) {
      console.warn('GGSZENEN', e);
    }
    const alt = bauten.find(b => b.alt);
    if (alt) {
      const m = alt.P.reduce((s, p) => [s[0] + p[0] / 4, s[1] + p[1] / 4], [0, 0]),
        tor = GARAGE.GAR.alt.axes().ay;
      alt.P.forEach((p, i) => {
        const q = alt.P[(i + 1) % alt.P.length],
          l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
        let n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
        if ((p[0] - m[0]) * n[0] + (p[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
        if (n[0] * tor[0] + n[1] * tor[1] < 0.6) L.push({ p, q, n, bau: alt, dock: false });
      });
    }
    return L;
  }
  // the shrubs that grew by themselves on the plot (bewuchs/bw_strauch.js, as far as its cells are there: x, y, kind, height, breadth, turn)
  function wildwuchs(P) {
    const L = [];
    try {
      const B = window.BWKARTE,
        K = GBFORM.kasten(P);
      if (B && B.cells)
        for (const c of B.cells.values()) {
          const A = c && c.shrubs;
          for (let i = 0; A && i + 5 < A.length; i += 6)
            if (A[i + 3] >= 1.1 && A[i] > K[0] && A[i] < K[1] && A[i + 1] > K[2] && A[i + 1] < K[3])
              L.push({ x: A[i], y: A[i + 1], h: A[i + 3], r: A[i + 4] / 2, wild: true });
        }
    } catch (e) {}
    return L;
  }
  function umfeld() {
    const s = GPLAN.site ? GPLAN.site() : null;
    if (!s) return {};
    const k = GBAU.state.items
        .map(it => it.id + ':' + it.x + ',' + it.y + ',' + it.az + ',' + JSON.stringify(it.o).length)
        .join(';'),
      wild = wildwuchs(s.boundary),
      key = k + '|' + (GBAU.state.entw && GBAU.state.entw.cur) + '|' + wild.length;
    if (UM && UM.s === s && UK === key) return UM.U;
    UK = key;
    const rP = r => GBREGELN.corners({ x: r.c[0], y: r.c[1], az: r.az }, [-r.hx, r.hx, -r.hy, r.hy]);
    let dinge = [];
    try {
      dinge =
        window.GBBEST && GBBEST.dinge
          ? GBBEST.dinge()
              .filter(d => d && !d.weg && !d.fehlt && d.r)
              .map(d => ({ name: d.name, P: rP(d.r) }))
          : [];
    } catch (e) {}
    // (the plank with the cat on it at the hut's sunny wall – garden/details_haus2.js – is in no list of the planner's)
    const kb = GSEATS.find(e => e.key === 'klotzbank');
    if (kb)
      dinge.push({
        name: 'Bank mit Katze',
        P: [
          [-0.5, -2.25],
          [1.34, -2.25],
          [1.34, -1.8],
          [-0.5, -1.8],
        ].map(p => worldOf(kb.b, p[0], p[1]).slice(0, 2)),
      });
    const geplant = [];
    for (const it of GBAU.state.items) {
      const B = GBAU.built(it);
      if (B)
        geplant.push({
          name: B.facts.name,
          fl: !!B.facts.flaeche && !B.facts.linie,
          P: B.foot.form ? GBFORM.welt(it, B.foot.form) : GBREGELN.corners(it, GBREGELN.wallRect(B)),
        });
    }
    const baeume = (s.trees || []).map(t => ({
      x: t[0],
      y: t[1],
      R: t[2] || 1.5,
      h: t[3] || 6,
      r: 0.14 + (t[3] || 6) * 0.014,
      name: BAUM[t[4]] || 'dem Baum',
      obst: ['apple', 'cherry', 'birne', 'pflaume'].includes(t[4]), // (v27-arten: the last two)
    }));
    // planned trees are trees too (as they will be)
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries())
          if (GPMODEL.isTree(e.p)) {
            const q = GPMODEL.sizeAt(e.p, 12, e.seed);
            baeume.push({ x: e.x, y: e.y, R: q.w / 2, h: q.h, r: 0.18, name: 'dem ' + e.p.name, plan: true });
          }
    } catch (e) {}
    const bauten = s.buildings.map(heutig).filter(Boolean);
    UM = {
      s,
      U: {
        grenze: s.boundary,
        bauten,
        waende: waende(bauten),
        docke: andocken, // v26-zusammen: the search weighs a canopy where it will stand
        baeume,
        // today's shrubs: the hedge along the fences, the bushes on the brook's banks (garden/trees.js), and what grew by itself
        straeucher: BAUMLISTE.filter(t => /^bush/.test(t.kind) && (t.phEnd == null || (window.PHASE | 0) < t.phEnd))
          .map(t => ({ x: t.x, y: t.y, r: t.r, h: t.h }))
          .concat(wild),
        dinge,
        geplant,
        wege: (s.paths || []).map(p => p.pts || p).filter(p => Array.isArray(p) && Array.isArray(p[0])),
        bach: s.brook,
        bruecke: Array.isArray(s.bridge) && s.bridge.length > 2 ? s.bridge : null, // v27-insel
        boden,
        nord: GPSUN.nord,
        sonne: (m, h) => GPSUN.sun(2026, m, 15, h),
        // v27-insel: which part of a June day the sun does not reach (x, y, z), what stands today and the crowns of dazu counted
        schatten: (x, y, z, dazu = []) =>
          GPSUN.shadeShare(x, y, z, [...(UM.werfer = UM.werfer || schattenwerfer(s)), ...dazu], 2026, 6, 21, 40).share,
      },
    };
    return UM.U;
  }

  // v27-insel: what throws shade in the garden, as the planner's adviser takes it (gplan_rules.js)
  const schattenwerfer = s => [
    ...(s.buildings || []).filter(b => b.h).map(b => ({ foot: b.foot, h: b.h })),
    ...(s.trees || []).map(t => ({
      x: t[0],
      y: t[1],
      c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] },
    })),
  ];

  // ---------------------------------------------------------------- the preview ----------------------------------------------------------------
  let G = null, // the group in the scene
    TL = [], // per part: { t (the layout's part), g (its group), keys, netz }
    PF = null, // the plants' soft bodies
    KG = ''; // which layout it shows
  const MT = {};
  // a translucent sheet of the garden's plain kind (the program of gg_geist.js' preview)
  function haut(farbe, op = 0.62) {
    const k = farbe + ':' + op;
    if (!MT[k])
      MT[k] = plain({
        color: farbe,
        emissive: farbe,
        emissiveIntensity: 0.16,
        opacity: op,
        roughness: 0.9,
        metalness: 0,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -2,
      });
    return MT[k];
  }
  const FARBE = {
    kies: 0xc8c0ae,
    splitt: 0xb3ada1,
    mulch: 0x7d5a3e,
    platten: 0xb0a898,
    pflaster: 0xaaa7a0,
    klinker: 0x9c5f47,
    rasengitter: 0x98a37f,
    tritt: 0xb0a898,
    gras: 0x9cc46a,
    bohlen: 0xb98d5e,
    holz: 0xb98d5e,
    beet: 0x7a5f45,
    wiese: 0xa9cf7c,
    teich: 0x4f8f9a,
    sonst: 0xa8b98a,
  };
  const farbeVon = t =>
    t.typ === 'weg-frei' || t.typ === 'platz-frei'
      ? FARBE[t.o.belag] || FARBE.kies
      : t.typ === 'beet-frei'
        ? FARBE.beet
        : t.typ === 'wiese-frei'
          ? FARBE.wiese
          : /^teich/.test(t.typ)
            ? FARBE.teich
            : FARBE.sonst;
  function weg() {
    if (!G) return;
    for (const q of TL) {
      for (const k of q.keys || []) GB3D.release(k);
      if (q.netz) q.netz.geometry.dispose();
      for (const ge of q.dazu || []) ge.dispose();
      for (const d of q.dinge || []) GGDINGE.weg(d);
    }
    if (PF) for (const m of PF.children) m.geometry.dispose();
    scene.remove(G);
    G = null;
    PF = null;
    TL = [];
    KG = '';
    markDirty(true);
  }
  // a string of lights as it will hang: a post at every point, the cord between them, a few lights on it (the real one is built when it is set)
  function seilGeist(t) {
    const P = t.o.f.p,
      A = GBKETTE.ARTEN[t.seil],
      M = [];
    if (!A || t.seil === 'baum') return M;
    for (const p of P) {
      const s = new THREE.CylinderGeometry(0.03, 0.04, 2.4, 6);
      s.translate(p[0], 1.2, -p[1]);
      M.push(new THREE.Mesh(s, haut(0x6f5b45, 0.9)));
    }
    for (let i = 0; i + 1 < P.length; i++) {
      const b = GBKETTE.bogen([P[i][0], P[i][1], 2.35], [P[i + 1][0], P[i + 1][1], 2.35], A.durch),
        L = Array.from({ length: 15 }, (_, j) => b(j / 14)).map(q => new THREE.Vector3(q[0], q[2], -q[1])),
        n = Math.max(4, Math.round(L[0].distanceTo(L[14]) / 0.4));
      M.push(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 20, 0.008, 4), haut(0x3c342c, 0.9)));
      for (let j = 1; j < n; j++) {
        const q = b(j / n),
          k = new THREE.SphereGeometry(t.seil === 'lampions' ? 0.12 : 0.045, 7, 5);
        k.translate(q[0], q[2] - (t.seil === 'lampions' ? 0.15 : 0.06), -q[1]);
        M.push(new THREE.Mesh(k, haut(t.seil === 'wimpel' ? 0xcf7a56 : 0xffdf9e, 0.95)));
      }
    }
    return M;
  }
  function baueGeist(Q) {
    const t0 = performance.now();
    weg();
    G = new THREE.Group();
    G.name = 'gg-szene-geist';
    G.userData.noMerge = true;
    KG = Q.id + '|' + Q.g + '|' + Q.k;
    const nur = m => {
      m.castShadow = false;
      m.receiveShadow = true;
      m.raycast = () => {};
      m.userData.noMerge = true;
      return m;
    };
    for (const t of Q.teile) {
      const g = new THREE.Group(),
        e = { t, g, keys: [], dinge: [], netz: null, dazu: [] };
      TL.push(e);
      G.add(g);
      if (t.typ === 'ding') {
        for (const m of t.o.moebel)
          GGDINGE.bau(m.d, q => {
            // (come too late: the corner was changed or put away meanwhile)
            if (!q || TL.indexOf(e) < 0) return void (q && GGDINGE.weg(q));
            if (t.o.ts || t.o.ta || t.o.th) GGDINGE.farbwelt(q, '', t.o); // planer „Ideen“
            q.position.set(m.x, m.z || 0, -m.y);
            q.rotation.set(0, -rad(m.az - 90), 0);
            q.traverse(o => o.isMesh && nur(o));
            g.add(q);
            e.dinge.push(q);
            markDirty(true);
          });
        continue;
      }
      if (t.seil) {
        for (const m of seilGeist(t)) {
          g.add(nur(m));
          e.dazu.push(m.geometry);
        }
        continue;
      }
      if (t.fl) {
        // what lies: a sheet over its outline, laid on the ground
        const B = GBBAU.build(t.typ, t.o),
          U =
            B.foot.form ||
            (/^teich/.test(t.typ)
              ? GBFORM.kurve(GBFORM.rund(2 * t.hx, 2 * t.hy, 3, { wellig: 0.06 }), true, 0.4)
              : [
                  [-t.hx, -t.hy],
                  [t.hx, -t.hy],
                  [t.hx, t.hy],
                  [-t.hx, t.hy],
                ]);
        try {
          const N = GBFORM.netz(U, 0.7),
            n = N.pos.length / 2,
            pos = new Float32Array(n * 3),
            nor = new Float32Array(n * 3);
          for (let i = 0; i < n; i++) {
            pos[i * 3] = N.pos[i * 2];
            pos[i * 3 + 2] = -N.pos[i * 2 + 1];
            nor[i * 3 + 1] = 1;
          }
          const ge = new THREE.BufferGeometry();
          ge.setAttribute('position', new THREE.BufferAttribute(pos, 3));
          ge.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
          ge.setIndex(Array.from(N.tri));
          e.netz = nur(new THREE.Mesh(ge, haut(farbeVon(t))));
          e.netz.frustumCulled = false;
          e.netz.renderOrder = 4;
          g.add(e.netz);
        } catch (er) {
          console.warn('GGSZENEN', t.typ, er);
        }
        continue;
      }
      // what stands: the geometry it will have
      const B = GBBAU.build(t.typ, t.o),
        key = GB3D.keyOf({ typ: t.typ, o: t.o }),
        L0 = GB3D.geos(B, key).list;
      e.keys.push(key);
      for (const q of L0) {
        const m = nur(new THREE.Mesh(q.g, GB3D.mat(q.m, B.o)));
        if (q.m === 'glas') m.renderOrder = 2;
        g.add(m);
      }
    }
    // plants: a soft green body the size they have after some years
    PF = new THREE.Group();
    const db = GPLAN.data && GPLAN.data.db;
    for (const p of Q.pflanzen) {
      const a = db && db.byId.get(p.id),
        s = a ? GPMODEL.sizeAt(a, 8) : { w: 0.5, h: 0.4 },
        tree = !!a && GPMODEL.isTree(a),
        c = a ? GPMODEL.crown(a, s) : { r: 0.25, a: 0.2, zc: 0.2 },
        ge = new THREE.SphereGeometry(1, 12, 8);
      ge.scale(Math.max(0.12, c.r), Math.max(0.1, c.a), Math.max(0.12, c.r));
      const m = nur(
        new THREE.Mesh(
          ge,
          haut(tree ? 0x5f9440 : a && a.bluete ? new THREE.Color(a.bluete.farbe).getHex() : 0x7fa653, 0.5)
        )
      );
      m.userData.p = p;
      m.userData.zc = c.zc;
      m.renderOrder = 5;
      PF.add(m);
    }
    G.add(PF);
    scene.add(G);
    S.bau++;
    S.ms = Math.round(performance.now() - t0);
  }
  // every part where the fitting put it
  function stelle() {
    if (!G || !S.erg) return;
    const da = new Map(S.erg.items.map(it => [it.i, it]));
    TL.forEach((e, i) => {
      const it = da.get(i);
      e.g.visible = !!it;
      if (!it) return;
      const z = boden(it.x, it.y);
      e.g.position.copy(V(it.x, it.y, z));
      e.g.rotation.set(0, -rad(it.az - 90), 0);
      if (!e.netz) return;
      // the sheet follows the ground
      const p = e.netz.geometry.attributes.position,
        r = GB3D.rotOf(it);
      for (let k = 0; k < p.count; k++) {
        const q = GB3D.toSite(r, p.getX(k), -p.getZ(k));
        p.setY(k, boden(q[0], q[1]) - z + 0.06);
      }
      p.needsUpdate = true;
    });
    const hier = new Set(S.erg.pflanzen.map(p => p.i));
    PF.children.forEach((m, i) => {
      const p = S.erg.pflanzen.find(q => q.i === i);
      m.visible = hier.has(i);
      if (!p) return;
      m.position.copy(V(p.x, p.y, boden(p.x, p.y) + m.userData.zc));
    });
    G.updateMatrixWorld(true);
    markDirty();
  }

  // ---------------------------------------------------------------- where it would stand ----------------------------------------------------------------
  const _o = new THREE.Vector3(),
    _d = new THREE.Vector3();
  function strahl(mitte) {
    let nx = 0,
      ny = 0;
    if (!mitte && S.maus.je) {
      const r = cv.getBoundingClientRect();
      nx = ((S.maus.x - r.left) / Math.max(1, r.width)) * 2 - 1;
      ny = -((S.maus.y - r.top) / Math.max(1, r.height)) * 2 + 1;
    }
    cam.updateMatrixWorld();
    _o.set(nx, ny, -1).unproject(cam);
    _d.set(nx, ny, 1).unproject(cam).sub(_o).normalize();
    // (from the eye where the picture has one; the plan looks straight down)
    if (cam.isPerspectiveCamera) _o.setFromMatrixPosition(cam.matrixWorld);
    return { o: [_o.x, -_o.z, _o.y], d: [_d.x, -_d.z, _d.y] };
  }
  function punkt() {
    const Q = L();
    if (!Q) return null;
    if (zuFuss()) {
      const st = strahl(HUD.LOCK.on || !S.maus.auf),
        hit = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 80 }),
        yaw = rad(P.yaw),
        z = RN.ziel([P.x, P.y], hit, [Math.sin(yaw), Math.cos(yaw)], { min: Q.r * 0.8 + 1.6, max: 18 });
      return [z.x, z.y];
    }
    if (!S.maus.auf) return null;
    const st = strahl(false),
      hit = RN.bodenpunkt(st.o, st.d, KERN.ground, { max: 900, st: 1 });
    return hit ? [hit[0], hit[1]] : null;
  }
  // the corner at a point: it takes hold of a tree or a wall, turns, gives way
  // a roof that leans on a house finds its own place there (gbau/gb_anbau.js: under the eaves, up on the roof, or free before the overhang);
  // what stands under it comes along – or its posts stand before the bench
  function andocken(Q, z) {
    const t = Q.teile.find(q => q.typ && (GBKAT.typ(q.typ) || {}).anbau);
    if (!t) return;
    const p = GBSZENEN.welt(z, t.x, t.y);
    let r = null;
    try {
      r = GBANBAU.ort(
        { id: 0, typ: t.typ, x: p[0], y: p[1], az: z.az + t.w, o: Object.assign({}, t.o) },
        p[0],
        p[1],
        GBAU.state.items,
        GBAU.built
      );
    } catch (e) {
      console.warn('GGSZENEN', e);
    }
    if (!r || Math.abs(((((r.az - z.az - t.w) % 360) + 540) % 360) - 180) > 4) return;
    const dx = r.x - p[0],
      dy = r.y - p[1];
    if (Math.hypot(dx, dy) > 1.6) return;
    z.x += dx;
    z.y += dy;
  }
  function lege(x, y) {
    const Q = L();
    if (!Q) return;
    const U = umfeld(),
      a = GBSZENEN.anker(S.id, x, y, U, Q),
      w = a.az != null ? { az: a.az, wort: '' } : GBSZENEN.richtung(S.id, a.x, a.y, U),
      az = S.dreh != null ? S.dreh : w.az;
    S.ziel = { x: a.x, y: a.y, az, fang: a.fang, wort: S.dreh != null ? '' : w.wort };
    if (a.fang === 'wand' && S.dreh == null) andocken(Q, S.ziel);
    S.baum = a.baum ? { baum: a.baum } : null; // (the tree it leans on)
    S.erg = GBSZENEN.setze(Q, S.ziel, U, S.baum);
    if (KG !== Q.id + '|' + Q.g + '|' + Q.k) baueGeist(Q);
    stelle();
  }

  // ---------------------------------------------------------------- drawn over the picture: its ring, its name ----------------------------------------------------------------
  let D = null;
  function seite() {
    if (D) return D;
    const root = document.createElement('div');
    root.id = 'ggszene';
    root.innerHTML =
      '<svg aria-hidden="true"><path class="u"/><path class="f"/></svg><div class="gg-sz-schild" hidden><b></b><span></span><i></i></div>';
    stage.appendChild(root);
    D = {
      root,
      u: root.querySelector('.u'),
      f: root.querySelector('.f'),
      s: root.querySelector('.gg-sz-schild'),
      b: root.querySelector('b'),
      t: root.querySelector('span'),
      i: root.querySelector('i'),
      last: '',
    };
    return D;
  }
  function male() {
    if (!S.ziel || !S.erg) return male0();
    const d = seite(),
      Bd = GGGEIST.bild(),
      Q = L(),
      ring = RN.kreis(S.ziel.x, S.ziel.y, Q.r + 0.15, 48),
      pf = GGGEIST.spur(ring, Bd);
    d.root.dataset.lv = S.erg.lv;
    d.u.setAttribute('d', pf);
    d.f.setAttribute('d', pf);
    const p = RN.punkt(
      RN.szene(S.ziel.x, S.ziel.y, boden(S.ziel.x, S.ziel.y) + (P.mode === 'top' ? 0.2 : 2.3)),
      Bd.V,
      Bd.P,
      Bd.W,
      Bd.H
    );
    d.s.hidden = !p;
    if (!p) return;
    const Z = GBSZENEN.finde(S.id),
      txt =
        S.erg.text +
        (S.erg.lv === 0 && S.ziel.wort ? ' ' + S.ziel.wort[0].toUpperCase() + S.ziel.wort.slice(1) + '.' : ''),
      key = S.id + txt;
    if (d.last !== key) {
      d.last = key;
      d.b.textContent = Z.name;
      d.t.textContent = txt;
    }
    const w = d.s.offsetWidth / 2 || 160,
      lib = document.getElementById('ggbib'),
      l0 = lib && !lib.hidden && lib.offsetWidth < Bd.W * 0.5 ? lib.offsetWidth + 24 : 8;
    d.s.style.transform = `translate(${Math.max(l0 + w, Math.min(Bd.W - w - 8, p[0])).toFixed(0)}px,${Math.max(120, Math.min(Bd.H - 150, p[1])).toFixed(0)}px) translate(-50%,-100%)`;
  }
  function male0() {
    if (!D) return;
    D.u.setAttribute('d', '');
    D.f.setAttribute('d', '');
    D.s.hidden = true;
  }

  // ---------------------------------------------------------------- set, turn, change ----------------------------------------------------------------
  // (with what each thing is: made larger or another colour it is a step of its own, and setting the corner anew would take back only that)
  const stand = () =>
    JSON.stringify(GBAU.state.items.map(it => [it.id, it.x, it.y, it.az, it.o])) + (GPLAN.state.items || []).length;
  // the corner's lamps on the wall behind it, if there is one within three metres: a ray from in front of it finds the place (gg_dinge_wand.js), stored as
  // gg_einrichten.js setzeFrei does – the garden's grid of 10 cm, the rest in the thing's own frame
  function anWand(Q, z) {
    const out = [],
      Z = GBSZENEN.finde(Q.id);
    if (!Q.wand || !Q.wand.length || !Z.tief) return out;
    const r1 = v => Math.round(v * 10) / 10,
      rc = new THREE.Raycaster(),
      dir = new THREE.Vector3();
    for (const q of Q.wand) {
      const d = GGDATEN.byId.get(q.d),
        [x, y] = GBSZENEN.welt(z, q.x, -Z.tief + 1.1),
        [bx, by] = GBSZENEN.welt(z, q.x, -Z.tief);
      dir.set(bx - x, 0, -(by - y)).normalize();
      rc.set(new THREE.Vector3(x, boden(x, y) + q.z, -y), dir);
      const p = d && GGWAND.unter(rc, d);
      if (!p || Math.hypot(p[0] - x, p[1] - y) > 3) continue;
      const az = Math.round(p.wand.az),
        w = (az * Math.PI) / 180,
        dx = p[0] - r1(p[0]),
        dy = p[1] - r1(p[1]);
      out.push({
        typ: 'ding',
        x: r1(p[0]),
        y: r1(p[1]),
        az: az % 360,
        o: {
          w: r1(Math.max(0.3, d.mass[0] + 0.2)),
          d: r1(Math.max(0.3, d.mass[2] + 0.2)),
          h: r1(Math.max(0.2, d.mass[1])),
          moebel: [
            {
              d: q.d,
              x: +(dx * Math.sin(w) + dy * Math.cos(w)).toFixed(2),
              y: +(dy * Math.sin(w) - dx * Math.cos(w)).toFixed(2),
              az: 90,
              z: +p.wand.z.toFixed(2),
            },
          ],
        },
      });
    }
    return out;
  }
  function setze() {
    const E = S.erg,
      Z = GBSZENEN.finde(S.id);
    if (!E || !Z || !S.ziel) return 0;
    if (E.lv > 1) {
      toast(E.text, 2600);
      return 0;
    }
    const z = Object.assign({}, S.ziel),
      Q = L();
    let ids = [],
      n = 0;
    const lampen = anWand(Q, z);
    const tue = () => {
      ids = GBAU.ersetze(
        [],
        E.items
          .map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: JSON.parse(JSON.stringify(it.o)) }))
          .concat(lampen)
      );
      const db = GPLAN.data && GPLAN.data.db,
        pf = db ? E.pflanzen.filter(p => db.byId.get(p.id)) : [];
      // (one step of the planner's own: the first plant takes the picture of before, the others join it)
      pf.forEach((p, i) => (GPLAN.add(p.id, p.x, p.y, i ? { quiet: true } : {}) >= 0 ? n++ : 0));
      if (n) {
        if (GPLAN.changed) GPLAN.changed();
        if (GPLAN.select) GPLAN.select(-1);
        if (!GPLAN.state.show) GPLAN.setShow(true);
      }
    };
    const g = rahmen();
    if (g && g.verlauf && g.verlauf.gruppe) g.verlauf.gruppe(Z.name, tue);
    else tue();
    if (GBAU.ui.sel) GBAU.select(0);
    S.gesetzt++;
    S.letzte = { id: S.id, g: S.g, k: S.k, x: z.x, y: z.y, az: z.az, dreh: S.dreh, ids, pfl: n, stand: stand() };
    weg();
    S.erg = S.ziel = S.fest = null;
    male0();
    if (g) g.arm(null);
    KERN.emit('gg:gesetzt', { art: 'szene', id: Z.id, x: z.x, y: z.y, az: z.az });
    toast(
      Z.allein
        ? `${Z.name} steht. Ziehen verschiebt, „Rückgängig“ nimmt es zurück.`
        : `${Z.name} steht: ${ids.length + n} Dinge, jedes für sich zu verschieben. „Rückgängig“ nimmt die ganze Ecke zurück.` +
            (Z.winter && !istWinter() ? ' Im Winter am schönsten.' : ''),
      4600
    );
    if (g) g.neu();
    return ids.length;
  }
  // the corner just set, unchanged since: another mixture, another size of it – set anew in the same place, still one step
  const frisch = () => !!S.letzte && S.letzte.stand === stand();
  function neuGesetzt(g, k) {
    const q = S.letzte,
      GGr = rahmen();
    if (!q || !frisch() || !GGr) return false;
    GGr.verlauf.zurueck();
    Object.assign(S, { id: q.id, g, k, dreh: q.dreh });
    UM = null;
    lege(q.x, q.y);
    S.ziel.az = q.az;
    S.erg = GBSZENEN.setze(L(), S.ziel, umfeld(), S.baum);
    if (S.erg.lv > 1) {
      // (larger than the place: as it was)
      toast('In dieser Größe ist hier kein Platz.', 2600);
      Object.assign(S, { g: q.g, k: q.k });
      lege(q.x, q.y);
      S.ziel.az = q.az;
      S.erg = GBSZENEN.setze(L(), S.ziel, umfeld(), S.baum);
    }
    return !!setze();
  }
  function groesse(g) {
    g = Math.max(0, Math.min(2, g));
    if (S.g === g) return;
    if (!armiert() && frisch()) return void neuGesetzt(g, S.letzte.k);
    S.g = g;
    neuGelegt();
  }
  function mische() {
    if (!armiert() && frisch()) return void neuGesetzt(S.letzte.g, S.letzte.k + 1);
    S.k++;
    neuGelegt();
  }
  function neuGelegt() {
    const z = S.ziel || S.fest;
    if (z && armiert()) lege(z.x, z.y);
    markDirty(true);
    const g = rahmen();
    if (g) g.neu();
  }
  // planer-ideen (grund/ideen): another recipe in the same place – what somebody left out of their idea, or put back. In the hand it changes there; one that stands is set anew, still one step
  function anders(id) {
    if (!armiert() && frisch()) {
      S.letzte.id = id;
      return void neuGesetzt(S.letzte.g, S.letzte.k);
    }
    const z = S.ziel || S.fest,
      g = rahmen();
    if (!g || !armiert()) return;
    S.id = id;
    S.erg = null;
    g.arm('szene', id);
    if (z) {
      S.fest = S.fest || { x: z.x, y: z.y, mx: S.maus.x, my: S.maus.y };
      lege(z.x, z.y);
    }
    markDirty(true);
    g.neu();
  }
  function drehe(n, st = 15) {
    if (!S.ziel) return false;
    S.dreh = (((Math.round((S.ziel.az + n * st) / 5) * 5) % 360) + 360) % 360;
    lege(S.ziel.x, S.ziel.y);
    markDirty();
    return true;
  }
  function ende() {
    if (!armiert()) return false;
    const g = rahmen();
    if (g) g.arm(null);
    return true;
  }
  function waehle(id) {
    const g = rahmen();
    if (!g) return;
    if (S.id === id && armiert()) return void g.arm(null);
    if (S.nacht && S.nacht.art === 'winter' && !GBSZENEN.finde(id).winter) anblick('');
    S.id = id;
    S.k = 0;
    S.dreh = S.ziel = S.erg = S.fest = S.platz = null;
    S.letzte = null;
    g.arm('szene', id);
  }

  // ---------------------------------------------------------------- where it lies best ----------------------------------------------------------------
  const ORT = new Map();
  function orte(id) {
    // (a large one asks for more room than a small one)
    const U = umfeld(),
      g = S.id === id ? S.g : 1,
      k = id + '|' + g + '|' + UK;
    if (!ORT.has(k)) {
      if (ORT.size > 60) ORT.clear();
      const t0 = performance.now();
      let r = [];
      try {
        r = GBSZENEN.plaetze(id, U, 3, GBSZENEN.baue(id, { g, k: 0 }));
      } catch (e) {
        console.warn('GGSZENEN', id, e);
      }
      S.msOrt = Math.round(performance.now() - t0);
      ORT.set(k, r);
    }
    return ORT.get(k);
  }
  let ortNr = 0;
  // from where one sees a corner from its front, d metres away: the first of these sides with no house in between
  // seite: of a thing made after a picture, the side the picture shows (planer-ideen): from there, or as near to it as it goes
  function freierBlick(o, d, blick, seite) {
    const U = umfeld(),
      H = [...(U.bauten || []), ...(U.geplant || []).filter(q => !q.fl)].map(q => q.P).filter(q => q && q.length > 2),
      quer = (a, b, p, q) => {
        const s = (u, v, t) => (v[0] - u[0]) * (t[1] - u[1]) - (v[1] - u[1]) * (t[0] - u[0]);
        return s(a, b, p) * s(a, b, q) < 0 && s(p, q, a) * s(p, q, b) < 0;
      };
    const W = Number.isFinite(seite) ? [0, 15, 345, 32, 328, 50, 310, 75, 285, 105, 255].map(v => (v + seite + 360) % 360) : [334, 26, 306, 54, 278, 82, 244, 116]; // prettier-ignore
    for (const w of W) {
      const a = rad(blick + w),
        p = [o.x + Math.sin(a) * (d + 1.2), o.y + Math.cos(a) * (d + 1.2)],
        q = [o.x, o.y];
      if (!H.some(P => GBFORM.drin(P, p[0], p[1]) || P.some((e, i) => quer(p, q, e, P[(i + 1) % P.length])))) return w;
    }
    return 152;
  }
  function dorthin() {
    const O = orte(S.id),
      g = rahmen();
    if (!O.length || !g) return;
    const o = O[ortNr++ % O.length];
    S.dreh = null;
    if (!armiert()) g.arm('szene', S.id);
    S.platz = { x: o.x, y: o.y };
    S.fest = { x: o.x, y: o.y, mx: S.maus.x, my: S.maus.y };
    lege(o.x, o.y);
    const Q = L();
    if (P.mode === 'walk') g.ansicht('vogel', { x: o.x, y: o.y });
    if (P.mode === 'top') {
      P.th = Math.min(P.th, Math.max(18, Q.r * 5));
      P.tx = o.x;
      P.ty = o.y;
      if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
    } else {
      // from behind and a little to the side, so that one sees what the corner sees; one made after a picture as the picture shows it, from the front (planer-ideen)
      const blick = GBSZENEN.blickVon(o.az),
        { idee: vorn, seite } = GBSZENEN.finde(S.id),
        r = Q.r * (vorn ? 1.9 : 2.2) + 4,
        el = vorn ? 21 : 30,
        w = vorn ? freierBlick(o, r * Math.cos(rad(el)), blick, seite) : 152;
      const dahin = () => g.schau(o.x, o.y, boden(o.x, o.y) + 0.6, r, el, (blick + w) % 360);
      dahin();
      setTimeout(dahin, 40);
    }
    markDirty(true);
  }

  // the pointer has gone from the garden to a button beside it: back to the place dorthin showed, not left lying where the pointer crossed the edge (planer-ideen)
  function zurueck() {
    if (!armiert() || S.fest || !S.platz) return;
    S.fest = { x: S.platz.x, y: S.platz.y, mx: S.maus.x, my: S.maus.y };
    lege(S.fest.x, S.fest.y);
    markDirty(true);
  }

  // ---------------------------------------------------------------- the evening ----------------------------------------------------------------
  // art: 'abend' – the lights at dusk –, 'winter' – a December afternoon with snow, for a corner that is at its best in the cold –, '' – as it was
  function anblick(art) {
    const vor = S.nacht;
    if ((vor ? vor.art : '') === art) return;
    if (vor) {
      DN.e0 = vor.e0;
      CLOCK.t = vor.t;
      if (vor.art === 'winter' && window.WETTER) {
        window.WETTER.preset(vor.wx);
        window.WETTER.snap();
      }
      S.nacht = null;
    }
    if (art) {
      const d = Math.floor(CLOCK.t / 1440),
        heute = new Date((DN.e0 + d) * 864e5);
      S.nacht = { art, e0: DN.e0, t: CLOCK.t, wx: window.WETTER ? window.WETTER.S.preset : null };
      if (art === 'winter') DN.e0 = Math.round(Date.UTC(heute.getUTCFullYear(), 11, 18) / 864e5) - d;
      let h = art === 'winter' ? 16.3 : 21.4;
      try {
        // (in December while it is still blue outside, in summer when the lights begin to count)
        const m = art === 'winter' ? 12 : heute.getUTCMonth() + 1;
        h = GPSUN.dayLight(heute.getUTCFullYear(), m, 15).set + (art === 'winter' ? 0.1 : 0.45);
      } catch (e) {}
      CLOCK.t = d * 1440 + h * 60;
      if (art === 'winter' && window.WETTER) {
        window.WETTER.preset('schnee');
        window.WETTER.snap();
      }
    }
    if (DN.update) DN.update(true);
    if (CLOCK.ui) CLOCK.ui();
    // candles, lanterns, the fire: on (gg_dinge_abend.js), afterwards by themselves again
    if (window.GGABEND) window.GGABEND.alle(art ? true : null);
    markDirty(true);
    const g = rahmen();
    if (g) g.neu();
  }
  const abend = an => anblick(an ? 'abend' : '');
  // is it winter in the garden shown now (November to February)?
  const istWinter = () => {
    const m = new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCMonth();
    return m >= 10 || m <= 1;
  };
  const MONAT = [
    'Januar',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ];

  // ---------------------------------------------------------------- the shelf ----------------------------------------------------------------
  const PREIS = new Map();
  function kosten(id, g = 1, k = 0) {
    const db = GPLAN.data && GPLAN.data.db ? GPLAN.data.db.byId : null,
      key = id + '|' + g + '|' + k + (db ? 'd' : '');
    if (!PREIS.has(key)) PREIS.set(key, GBSZENEN.kosten(GBSZENEN.baue(id, { g, k }), db));
    return PREIS.get(key);
  }
  // (a corner at the brook only where one runs: SITE.amBach, grund/grund_ort.js; a garden that does not say has one. One made round things that take hold of
  // the bank – the water wheel – needs a bank they know: GBUFER.da)
  const amUfer = id => !!(GBKAT.typ(id) || {}).ufer,
    hier = Z =>
      Z.sucht !== 'bach' ||
      ((!window.SITE || window.SITE.amBach !== false) && (GBUFER.da() || !(Z.braucht || []).some(amUfer)));
  function karten() {
    const N = new Map(GBSZENEN.GRUPPEN);
    return GBSZENEN.GRUPPEN.flatMap(([gr]) =>
      GBSZENEN.LISTE.filter(Z => Z.gruppe === gr && hier(Z)).map(Z => ({
        id: 'szene:' + Z.id,
        art: 'szene',
        name: Z.name,
        gruppe: N.get(gr),
        bild: bild(Z.id),
        zeile: `${Z.kurz}`,
        text: Z.gut,
        such:
          (gr === 'insel' // v27-insel
            ? 'Pflanzinsel Insel Gilde Pflanzgemeinschaft Waldgarten Permakultur Mischkultur essbar ernten Ecke '
            : 'Ecke Szene fertig gemütlich Abend Licht ') + Z.kurz,
        an: () => S.id === Z.id && (!!armiert() || frisch()),
        klick: () => waehle(Z.id),
      }))
    );
  }
  // a picture by day and one in the evening, one over the other; without pictures the corner drawn from above
  function bild(id) {
    const t = GGSZBILD.url(id, 'tag'),
      a = GGSZBILD.url(id, 'abend');
    if (!t && !a) return GGSZBILD.skizze(GBSZENEN.baue(id, { g: 1, k: 0 }), S.abend);
    return (
      `<span class="gg-sz-bild${S.abend ? ' abend' : ''}">` +
      `<img src="${esc(t || a)}" alt="" loading="lazy" decoding="async"><img class="a" src="${esc(a || t)}" alt="" loading="lazy" decoding="async"></span>`
    );
  }
  const monatVor = () =>
    S.nacht ? MONAT[new Date((S.nacht.e0 + Math.floor(S.nacht.t / 1440)) * 864e5).getUTCMonth()] : '';
  // a corner for the cold, looked at in summer: say so, and show it in December (and back again)
  function winterZeile(Z) {
    const drin = !!S.nacht && S.nacht.art === 'winter';
    if (!Z.winter || (!drin && istWinter()) || document.body.dataset.ggJahre === '1') return '';
    return (
      `<p class="gg-sz-ort gg-sz-winter"><span>${drin ? 'So sieht sie im Dezember aus.' : 'Im Winter am schönsten.'}</span> ` +
      `<button type="button" class="gg-btn sm" data-sz="winter">${drin ? 'Zurück zum ' + monatVor() : 'Im Dezember ansehen'}</button></p>`
    );
  }
  function kopf() {
    const Z = S.id ? GBSZENEN.finde(S.id) : null,
      da = !!Z && (!!armiert() || frisch()),
      umschalter =
        '<div class="gg-row gg-sz-licht" role="group" aria-label="Bilder">' +
        [
          [false, 'Am Tag'],
          [true, 'Am Abend'],
        ]
          .map(
            ([v, n]) =>
              `<button type="button" class="gg-chip sm${S.abend === v ? ' on' : ''}" data-sz="bild" data-v="${v ? 1 : 0}" aria-pressed="${S.abend === v}">${n}</button>`
          )
          .join('') +
        '</div>';
    if (!da)
      return (
        `<div class="gg-sz-kopf"><p class="gg-leise">Eine Ecke wählen, in den Garten setzen, fertig.</p>` +
        // (the evening or December is still shown, the corner is done with: the way back stays in sight)
        (S.nacht
          ? `<div class="gg-row"><button type="button" class="gg-btn sm" data-sz="zurueck">${S.nacht.art === 'winter' ? 'Zurück zum ' + monatVor() : 'Zurück zum Tag'}</button></div>`
          : '') +
        `${umschalter}</div>`
      );
    const c = kosten(S.id, S.g, S.k),
      steht = !armiert() && frisch(),
      O = steht ? [] : orte(S.id);
    return (
      '<div class="gg-sz-kopf gg-sz-an">' +
      `<h4>${esc(Z.name)}</h4><p>${esc(Z.gut)}</p>` +
      `<p class="gg-sz-zahl"><b>${GBSZENEN.preisWort(c.eur)}</b> · ${c.dinge} Dinge · Arbeit: ${esc(GBSZENEN.aufwand(c.std))}</p>` +
      (O.length ? `<p class="gg-sz-ort"><span>Am schönsten hier: ${esc(O[0].text)}.</span></p>` : '') +
      winterZeile(Z) +
      '<div class="gg-row" role="group" aria-label="Größe">' +
      GBSZENEN.GROESSEN.map(
        (n, i) =>
          `<button type="button" class="gg-chip sm${S.g === i ? ' on' : ''}" data-sz="g" data-v="${i}" aria-pressed="${S.g === i}">${n}</button>`
      ).join('') +
      '<button type="button" class="gg-btn sm" data-sz="misch" title="Andere Pflanzen, andere Kleinigkeiten (X)">Andere Mischung</button></div>' +
      '<div class="gg-row">' +
      (steht
        ? `<button type="button" class="gg-btn sm pri" data-sz="hin">Hingehen</button>` +
          (S.nacht && S.nacht.art === 'winter'
            ? ''
            : `<button type="button" class="gg-btn sm" data-sz="abend">${S.nacht ? 'Zurück zum Tag' : 'Am Abend ansehen'}</button>`)
        : (O.length
            ? `<button type="button" class="gg-btn sm" data-sz="dort">Dort zeigen${O.length > 1 ? ' (' + O.length + ' Plätze)' : ''}</button>`
            : '') + '<button type="button" class="gg-btn sm" data-sz="weg">Weglegen</button>') +
      '</div>' +
      umschalter +
      '</div>'
    );
  }
  function klick(t) {
    const b = t.closest('[data-sz]');
    if (!b) return false;
    const w = b.dataset.sz,
      v = b.dataset.v;
    if (w === 'bild') S.abend = v === '1';
    else if (w === 'g') groesse(+v);
    else if (w === 'misch') mische();
    else if (w === 'dort') dorthin();
    else if (w === 'weg') ende();
    else if (w === 'abend') abend(!S.nacht);
    else if (w === 'zurueck') anblick('');
    else if (w === 'winter') anblick(S.nacht && S.nacht.art === 'winter' ? '' : 'winter');
    else if (w === 'hin') hin();
    return true;
  }
  // on foot to the corner just set: in front of it, looking in
  function hin() {
    const q = S.letzte,
      g = rahmen();
    if (!q || !g) return;
    const Q = GBSZENEN.baue(q.id, { g: q.g, k: q.k }),
      p = GBSZENEN.welt(q, Q.r * 0.35, Q.r + 1.4),
      m = [q.x, q.y];
    g.ansicht('fuss', { x: p[0], y: p[1], yaw: ((Math.atan2(m[0] - p[0], m[1] - p[1]) * 180) / Math.PI + 360) % 360 });
  }

  // ---------------------------------------------------------------- pointer, wheel, keys ----------------------------------------------------------------
  const aufBild = e => e.target === cv,
    finger = e => !!e.pointerType && e.pointerType !== 'mouse'; // (a tap is the click, gg/gg_finger.js)
  window.addEventListener(
    'pointermove',
    e => {
      if (!armiert()) return;
      S.maus.auf = aufBild(e) && !finger(e);
      if (S.maus.auf && !HUD.LOCK.on) {
        if (S.fest && Math.hypot(e.clientX - S.fest.mx, e.clientY - S.fest.my) > 6) S.fest = null;
        S.maus.x = e.clientX;
        S.maus.y = e.clientY;
        S.maus.je = true;
        markDirty();
      }
    },
    { capture: true, passive: true }
  );
  window.addEventListener(
    'pointerdown',
    e => {
      S.ab = null;
      if (!armiert() || (finger(e) && !GGFINGER.tippt(e))) return;
      if (zuFuss() && HUD.LOCK.on) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.button === 0) jetzt() && setze();
        else if (e.button === 2) ende();
        return;
      }
      if (!aufBild(e) || (e.button !== 0 && e.button !== 2) || P.mode === 'top') return;
      S.ab = { x: e.clientX, y: e.clientY, t: e.timeStamp, b: e.button };
    },
    true
  );
  window.addEventListener(
    'pointerup',
    e => {
      const d = S.ab;
      S.ab = null;
      if (!d || !armiert() || (finger(e) && GGFINGER.mehr)) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || e.timeStamp - d.t > 700) return;
      e.stopImmediatePropagation();
      try {
        cv.dispatchEvent(new PointerEvent('pointercancel', { pointerId: e.pointerId, bubbles: true }));
      } catch (er) {}
      if (d.b === 2) return void ende();
      if (!S.fest) {
        S.maus.x = e.clientX;
        S.maus.y = e.clientY;
        S.maus.auf = S.maus.je = true;
        if (finger(e) && zuFuss()) S.maus.auf = false; // (on foot it stands where one looks)
        jetzt();
      }
      setze();
      if (finger(e)) S.maus.auf = false;
    },
    true
  );
  window.addEventListener(
    'contextmenu',
    e => {
      if (armiert() && aufBild(e)) e.preventDefault();
    },
    true
  );
  let radS = 0;
  window.addEventListener(
    'wheel',
    e => {
      if (!armiert() || e.ctrlKey) return;
      const walk = zuFuss();
      if (walk ? !(HUD.LOCK.on || aufBild(e)) : !(e.shiftKey && aufBild(e))) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      radS += Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      const n = Math.trunc(radS / 50);
      if (n) {
        radS -= n * 50;
        drehe(Math.sign(n), walk && !e.shiftKey ? 15 : 5);
      }
    },
    { capture: true, passive: false }
  );
  // the place for this very moment
  function jetzt() {
    if (S.fest) return !!S.erg;
    applyCam();
    const p = punkt();
    if (p) lege(p[0], p[1]);
    return !!S.erg;
  }
  // the plan: a tap sets it, nothing else is taken meanwhile
  SITEPLAN.hooks.unshift({
    down: () => (armiert() && P.mode === 'top' ? 'keep' : false),
    tap(e) {
      if (!armiert() || P.mode !== 'top') return false;
      if (!S.fest) {
        S.maus.x = e.clientX;
        S.maus.y = e.clientY;
        S.maus.auf = S.maus.je = true;
        jetzt();
      }
      setze();
      return true;
    },
  });
  const AKT = {
    id: 'gg:szene',
    r: 40,
    prio: 41,
    label: () => (armiert() && zuFuss() && S.erg && S.erg.lv < 2 ? GBSZENEN.finde(S.id).name + ' hier setzen' : null),
    pos: () => (S.ziel ? [S.ziel.x, S.ziel.y, P.feet + 0.4] : null),
    run: () => jetzt() && setze(),
  };

  // ---------------------------------------------------------------- while a corner is armed ----------------------------------------------------------------
  let off = null,
    zuletzt = '',
    acc = 0;
  function takt(dt) {
    if (!armiert()) return;
    try {
      acc += dt;
      if (!S.fest) {
        applyCam();
        const p = punkt();
        if (p) {
          const k = p.map(v => v.toFixed(2)).join() + '|' + S.id + S.g + '.' + S.k + '|' + S.dreh;
          // (laid anew at most sixteen times a second)
          if (k !== zuletzt && acc > 0.06) {
            acc = 0;
            zuletzt = k;
            lege(p[0], p[1]);
          }
        }
      }
      if (G) G.visible = !!S.erg;
      male();
    } catch (e) {
      if (!S.fehler) {
        S.fehler = String((e && e.stack) || e);
        console.warn('GGSZENEN', e);
      }
    }
  }
  KERN.on('gg:arm', d => {
    const g = rahmen();
    if (d && d.art === 'szene') {
      if (!GBSZENEN.finde(d.id)) return;
      S.id = d.id;
      zuletzt = '';
      if (!off) {
        off = KERN.tick(takt, 'gg/gg_szenen');
        KERN.act(AKT);
      }
      if (g) {
        const Z = GBSZENEN.finde(d.id),
          walk = P.mode === 'walk';
        g.hinweis(
          `${Z.name} · ${Z.allein ? 'Klick stellt es hin' : 'Klick setzt die ganze Ecke'} · ${walk ? 'Mausrad' : 'R'} dreht${Z.allein ? '' : ' · X mischt neu'} · ${walk ? 'Q' : 'Esc'} legt weg`
        );
      }
      // (a plant's data come on demand)
      if (!GPLAN.ready)
        Promise.resolve(GPLAN.loadData && GPLAN.loadData()).then(
          () => g && g.neu(),
          () => {}
        );
      return;
    }
    if (!off) return;
    off();
    off = null;
    KERN.unact(AKT.id);
    weg();
    male0();
    S.ziel = S.erg = S.fest = null;
    if (g) g.hinweis(null);
  });
  KERN.on('gg:modus', d => {
    if (d && d.on) return;
    anblick('');
    S.id = '';
    S.letzte = null;
    if (D) {
      D.root.remove();
      D = null;
    }
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    const wenn = () => !!armiert();
    GG.taste('r', e => drehe(e && e.shiftKey ? -1 : 1), { wenn });
    GG.taste('q', () => ende(), { wenn });
    GG.taste('escape', () => ende(), { wenn });
    GG.taste('x', () => (mische(), true), { wenn: () => wenn() || frisch() });
    GG.taste('+', () => (groesse(S.g + 1), true), { wenn });
    GG.taste('-', () => (groesse(S.g - 1), true), { wenn });
    // (natur-ordnung: no line of its own in the help – a corner is set like every other card, „Setzen“ says so)
    // a set table: what stands on it can be taken off piece by piece
    GG.eigenschaften.teil({
      id: 'szene-auf',
      order: 14,
      fuer: s => {
        const it = s && s.art === 'bau' ? GBAU.state.items.find(q => q.id === s.id) : null;
        return !!it && it.typ === 'ding' && Array.isArray(it.o.moebel) && it.o.moebel.length > 1;
      },
      html(s) {
        const it = GBAU.state.items.find(q => q.id === s.id);
        return (
          '<div class="gg-sz-auf"><h5 class="gg-mono">Darauf</h5>' +
          it.o.moebel
            .slice(1)
            .map((m, i) => {
              const d = GGDINGE.finde(m.d);
              return `<div class="gg-row"><span>${esc(d ? d.name : m.d)}</span><button type="button" class="gg-btn sm" data-szauf="${i + 1}" aria-label="${esc(d ? d.name : m.d)} wegnehmen">Wegnehmen</button></div>`;
            })
            .join('') +
          '</div>'
        );
      },
      klick(t, s) {
        const b = t.closest('[data-szauf]'),
          it = b && GBAU.state.items.find(q => q.id === s.id);
        if (!it) return;
        GBAU.setOpt(
          it.id,
          'moebel',
          it.o.moebel.filter((m, i) => i !== +b.dataset.szauf)
        );
        GG.neu();
      },
    });
  });
  return {
    S,
    karten,
    kopf,
    klick,
    waehle,
    setze,
    lege,
    groesse,
    mische,
    anders,
    drehe,
    ende,
    orte,
    dorthin,
    zurueck,
    abend,
    anblick,
    istWinter,
    umfeld,
    frisch,
    kosten,
    // gg/gg_griff.js: while a corner is armed the pointer is this module's
    faengt: () => !!armiert(),
    get fuehrt() {
      return !!armiert();
    },
    get geist() {
      return G;
    },
  };
})();
window.GGSZENEN = GGSZENEN;
