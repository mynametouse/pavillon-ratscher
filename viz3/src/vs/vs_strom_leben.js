// ===================== natur-strom 10: the devices alive (VSLEBEN) =====================
// The water wheel turns with the brook, the wind wheel with the little wind there is in this valley (it often stands), garden lamps come on at dusk (the robot
// mower: pflege/rob_leben.js). What moves is a mesh of its own (material key
// 'vsb:<name>:<material>', vs/vs_strom_bau.js beweglich); only its place in its thing's group changes. Runs only on foot and only near: the Vogelblick
// and the plan draw on demand and are not woken. Light: the garden's one shared lamp goes to the nearest lamp (garden/garten_in.js GLAMPS), every lamp
// has its own soft pool on the ground (one shared picture).
// The cupboard of a switchboard stands closed while one walks about; it opens by hand and falls shut again when nobody is near. In the Vogelblick and in the
// plan it stands open: one wants to see what is in it.
//   VSLEBEN.S    { teile }   (tests)      VSLEBEN.schritt(dt)      VSLEBEN.tuer(id, auf) .offen(id)   the doors of a cupboard
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { V } from '../core/head.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { GB3D } from '../gbau/gb_3d.js';
export const VSLEBEN = (() => {
  const S = { teile: 0 },
    NAH = 45;
  const TEIL = new Map(), // id → { L, was: { name: [meshes] }, dreh, w }
    LAMPE = new Map(); // id → { rec, hof }
  let t = 0,
    pruef = 0,
    dunkel = false;
  const Q = new THREE.Quaternion(),
    A = new THREE.Vector3(),
    U = new THREE.Vector3(),
    R = new THREE.Vector3();
  const nacht = () => {
    if (DN.mode === 'night') return true;
    if (!DN.active) return false;
    return DN.sky(DN.jdOf(CLOCK.t)).sunEl < -2;
  };
  // ---- what stands there: looked at again when something changed ----
  function sammeln() {
    for (const [id, T] of TEIL) if (GB3D.LIVE.get(id) !== T.L) TEIL.delete(id);
    for (const [id, l] of LAMPE) if (GB3D.LIVE.get(id) !== l.L) aus(id);
    for (const [id, L] of GB3D.LIVE) {
      const v = L.B.extra && L.B.extra.vs;
      if (!v) continue;
      if (L.it.typ === 'vs-licht') {
        if (!LAMPE.has(id)) an(id, L);
        continue;
      }
      if (TEIL.has(id)) continue;
      const M = L.group.children.filter(m => m.userData.vsb);
      if (M.length) TEIL.set(id, { L, M, dreh: v.dreh || null, w: 0 });
    }
    S.teile = TEIL.size;
  }
  // ---- wheels ----
  function drehe(T, name, w) {
    const d = T.dreh[name];
    A.set(d.achse[0], d.achse[2], -d.achse[1]).normalize();
    Q.setFromAxisAngle(A, w);
    U.set(d.um[0], d.um[2], -d.um[1]);
    R.copy(U).applyQuaternion(Q);
    for (const m of T.M) {
      if (m.userData.vsb !== name) continue;
      m.quaternion.copy(Q);
      m.position.copy(U).sub(R);
    }
  }
  // ---- the doors of a cupboard: w 0 closed … 1 open ----
  const TUER = new Map();
  function stellen(T, w) {
    const k = w * w * (3 - 2 * w);
    for (const n of ['tuerL', 'tuerR']) {
      const d = T.dreh[n];
      drehe(T, n, ((d.zu + (d.auf - d.zu) * k) * Math.PI) / 180);
    }
    markDirty();
  }
  const offen = id => !!(TUER.get(id) || {}).soll;
  // … a small light under its roof comes on with the doors when it is dark: one of the lamps of the evening (else the garden's one shared lamp)
  function schranklicht(Z, id, an) {
    if (!!Z.licht === an) return;
    const L = Z.T.L,
      G = window.GGABEND,
      key = 'vsschrank:' + id;
    if (an && G) {
      const w = GB3D.toSite(L.r, 0, 0.2);
      G.melde(key, { x: w[0], y: w[1], z: L.gz + 1.8, farbe: 0xffe9c8, cd: 1.5, weite: 3, gr: 0.12 });
      Z.licht = { abend: true };
    } else if (Z.licht && Z.licht.abend) {
      G.weg(key);
      Z.licht = null;
    } else if (an) {
      Z.licht = {
        key,
        b: { c: [L.it.x, L.it.y], az: L.it.az },
        lx: 0,
        ly: 0.3,
        z: L.gz + 1.86,
        mat: null,
        glow: 0,
        dist: 4,
        inten: 0.8,
        color: 0xffe9c8,
        sw: null,
        label: 'Licht im Schrank',
        room: () => false,
        r: 1,
      };
      GLAMPS.push(Z.licht);
      GARTEN.set(key, true, true);
    } else {
      GARTEN.set(key, false, true);
      const j = GLAMPS.indexOf(Z.licht);
      if (j >= 0) GLAMPS.splice(j, 1);
      Z.licht = null;
    }
    markDirty();
  }
  function tuer(id, auf) {
    const Z = TUER.get(id);
    if (!Z || Z.soll === !!auf) return;
    Z.soll = !!auf;
    const L = Z.T.L;
    audio.at(auf ? 'door_open' : 'door_close', L.it.x, L.it.y, { vol: 0.5, ref: 3 });
  }
  function tueren(dt) {
    const zuFuss = P.mode === 'walk';
    for (const [id, T] of TEIL) {
      if (!T.dreh || !T.dreh.tuerL) continue;
      let Z = TUER.get(id);
      if (!Z || Z.T !== T) {
        if (Z) schranklicht(Z, id, false);
        TUER.set(id, (Z = { T, w: -1, soll: Z ? Z.soll : false, fuss: null, licht: null }));
      }
      if (Z.fuss !== zuFuss) {
        Z.fuss = zuFuss;
        if (!zuFuss) {
          for (const n of ['tuerL', 'tuerR']) drehe(T, n, 0); // (as built: wide open)
          Z.soll = false;
          schranklicht(Z, id, false);
          markDirty();
          continue;
        }
        stellen(T, (Z.w = Z.soll ? 1 : 0));
      }
      if (!zuFuss) continue;
      if (Z.soll && Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y) > 4.5) tuer(id, false);
      const z = Z.soll ? 1 : 0;
      schranklicht(Z, id, Z.w > 0.25 && dunkel);
      if (Z.w !== z) stellen(T, (Z.w = z > Z.w ? Math.min(z, Z.w + dt * 1.3) : Math.max(z, Z.w - dt * 1.1)));
    }
    for (const [id, Z] of TUER)
      if (!TEIL.has(id)) {
        schranklicht(Z, id, false);
        TUER.delete(id);
      }
  }
  // the wind in the valley: long lulls, then a gust that brings the wheel up slowly
  const boe = s => Math.max(0, Math.sin(s * 0.11) + 0.6 * Math.sin(s * 0.047 + 1) + 0.3 * Math.sin(s * 0.31) - 0.35);
  // ---- lamps ----
  let hofT = null,
    hofM = null,
    hofG = null;
  function hof() {
    if (!hofM) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const q = c.getContext('2d'),
        g = q.createRadialGradient(64, 64, 2, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,205,135,0.46)');
      g.addColorStop(0.25, 'rgba(255,190,110,0.26)');
      g.addColorStop(0.6, 'rgba(255,175,90,0.07)');
      g.addColorStop(1, 'rgba(255,170,80,0)');
      q.fillStyle = g;
      q.fillRect(0, 0, 128, 128);
      hofT = new THREE.CanvasTexture(c);
      hofT.colorSpace = THREE.SRGBColorSpace;
      hofM = new THREE.MeshBasicMaterial({
        map: hofT,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: true,
      });
      hofG = new THREE.PlaneGeometry(1, 1);
      hofG.rotateX(-Math.PI / 2);
    }
    const m = new THREE.Mesh(hofG, hofM);
    m.renderOrder = 3;
    m.visible = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    return m;
  }
  function an(id, L) {
    const st = L.B.o.leuchte === 'strahler',
      z = st ? 0.6 : L.B.o.h - 0.12,
      key = 'vslicht:' + id,
      rec = {
        key,
        b: { c: [L.it.x, L.it.y], az: L.it.az },
        lx: 0,
        ly: st ? 0.5 : 0,
        z: L.gz + z,
        mat: null,
        glow: 0,
        dist: 7,
        inten: 1.6,
        color: 0xffcf94,
        sw: null,
        label: 'Gartenlicht',
        room: () => false,
        r: 1.3,
      },
      H = hof(),
      // the lamps of the evening light up what stands round them (natur-aussen, gg/gg_dinge_abend.js): one of the supply does the same and hears the same
      // switch; the pool of light on the ground is then only a breath of it, and the garden's one large lamp stays with the houses
      G = window.GGABEND || null,
      w = GB3D.toSite(L.r, 0, st ? 0.45 : 0),
      licht = G && {
        x: w[0],
        y: w[1],
        z: L.gz + z - (st ? 0.1 : 0.05),
        farbe: 0xffcf94,
        cd: st ? 7 : 4.6,
        weite: st ? 6 : 5,
        gr: 0.08,
        an: false,
      };
    H.scale.set(st ? 1.8 : 3.4, 1, st ? 1.8 : 3.4);
    H.position.copy(V(0, st ? 0.7 : 0, 0.05));
    if (!G) L.group.add(H);
    if (!G) GLAMPS.push(rec);
    if (licht) G.melde(key, licht);
    LAMPE.set(id, { L, rec, hof: H, an: false, licht });
    pruef = 0;
  }
  function aus(id) {
    const l = LAMPE.get(id);
    if (!l) return;
    if (l.licht) window.GGABEND.weg(l.rec.key);
    else if (l.an) GARTEN.set(l.rec.key, false, true);
    const j = GLAMPS.indexOf(l.rec);
    if (j >= 0) GLAMPS.splice(j, 1);
    if (l.hof.parent) l.hof.parent.remove(l.hof);
    LAMPE.delete(id);
  }
  function daemmern() {
    if (!LAMPE.size) return;
    const h = (CLOCK.t / 60) % 24,
      G = window.GGABEND,
      // (the time switch: off from midnight till five – but the switch for all lights goes before it)
      soll = G && G.hand !== null ? G.hand : nacht() && (h > 12 || h >= 5);
    for (const l of LAMPE.values())
      if (l.an !== soll) {
        l.an = l.hof.visible = soll;
        if (l.licht) G.melde(l.rec.key, Object.assign(l.licht, { an: soll }));
        else GARTEN.set(l.rec.key, soll, true);
        markDirty();
      }
  }
  // ---- the frame ----
  function schritt(dt) {
    t += dt;
    if (t > pruef) {
      pruef = t + 1.5;
      dunkel = nacht();
      daemmern();
    }
    if (!TEIL.size) return;
    tueren(dt);
    if (P.mode !== 'walk') return;
    for (const [id, T] of TEIL) {
      if (Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y) > NAH || !T.L.group.visible) continue;
      const typ = T.L.it.typ;
      if (typ === 'vs-wasserrad') drehe(T, 'rad', (T.w += dt * 0.62));
      else if (typ === 'vs-wind') {
        T.v = (T.v || 0) + (boe(t) * 5 - (T.v || 0)) * Math.min(1, dt * 0.25);
        drehe(T, 'fluegel', (T.w += dt * T.v));
      }
    }
  }
  let da = false;
  KERN.on('gbau:geaendert', () => {
    if (da || [...GB3D.LIVE.values()].some(L => /^vs-(licht|wind|wasserrad|zentrale)$/.test(L.it.typ))) {
      da = true;
      sammeln();
    }
  });
  KERN.tick(dt => {
    if (da) schritt(dt);
  }, 'vs/vs_strom_leben');
  return { S, schritt, sammeln, TEIL, LAMPE, tuer, offen };
})();
window.VSLEBEN = VSLEBEN;
