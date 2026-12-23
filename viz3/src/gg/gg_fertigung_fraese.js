// ===================== natur-fertigung 8: the router at work (GGFRAESE) =====================
// Falko, 23.12.2026: „… diese eine Fräse …, die bei Einlegen von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt“.
// The planned machine (type fert-fraese) comes alive where it stands: its still picture steps aside for the one with moving parts, a blank is laid in, the
// jaws close, the hood comes down and the program of fert/fert_bahn.js runs move by move. The board is a sheet of heights that every tool really cuts into
// (fert/fert_feld.js); chips fly to the nozzle or fall and lie. Time runs as in the shop, ten or sixty times as fast. One strip below tells what happens.
//   GGFRAESE.zeig(id, { B, tempo })   shows machine `id` of the draft with board B        .zu()   everything back as it was
//   GGFRAESE.springe(t)               to a second of the program                          .lauf(bool)   .tempo(1 | 10 | 60)   .kamera('auto' | 'nah' | 'ganz' | 'hand')
//   GGFRAESE.S                        { an, t, prog, feld, spaene … } (tests)             .schritt(dt)
import * as THREE from 'three';
import { $, cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { CAMSET } from '../game/camera.js';
import { GB3D } from '../gbau/gb_3d.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBAHN } from '../fert/fert_bahn.js';
import { FFELD } from '../fert/fert_feld.js';
import { FFRAESE } from '../fert/fert_mod_fraese.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FTON } from '../fert/fert_ton.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { GGFARM } from './gg_fertigung_arm.js';
// one picture dissolves into the next where the page can do that (natur-erleben), else the change is at once
export const FBLENDE = fn =>
  window.BLENDE && window.BLENDE.ueber
    ? window.BLENDE.ueber(fn, { kind: 'motion', min: 0.05, max: 0.6, ms: 650 })
    : fn();
export const GGFRAESE = (() => {
  const { min, max, sin, cos, PI, hypot, abs, floor, random, atan2 } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    glatt = t => {
      t = clamp(t, 0, 1);
      return t * t * (3 - 2 * t);
    },
    v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const S = {
    an: false,
    id: null,
    t: 0,
    tempo: 10,
    lauf: false,
    prog: null,
    feld: null,
    B: null,
    kam: 'auto',
    schnitte: 0,
    ms: 0,
    msMax: 0,
    fertig: false,
    schau: 0, // seconds since the board is done: it is shown from above, then turned over
  };
  const M = FFRAESE,
    Z0 = M.Z0;
  let R = null, // the rig: groups by part
    WO = {}, // where everything is now (FBAHN.stelle)
    WZG = {}, // the tools as groups
    N = null; // the blank's net
  // a place in the machine's frame → in the rig's (three)
  const ort = (x, y, z, w = v3()) => w.set(x, z, -y);
  // ---------------------------------------------------------------- building ----------------------------------------------------------------
  let FEST = null; // the machine's nets, made once
  function bau(B) {
    const t0 = performance.now(),
      G = new THREE.Group();
    G.name = 'fert-fraese-lebt';
    G.userData.noMerge = true;
    if (!FEST) FEST = M.bau().netze;
    const g = { G };
    for (const t of ['fest', 'portal', 'schlitten', 'pinole', 'klappe']) g[t] = FSTOFF.gruppe(FEST, t);
    G.add(g.fest, g.portal, g.klappe);
    g.portal.add(g.schlitten);
    g.schlitten.add(g.pinole);
    g.klappe.position.copy(ort(0, M.HAUBE.knick + 0.014, M.HAUBE.z1));
    // the panes: seen from outside they belong to the machine, near the tool they would only lie over the picture
    g.glas = [];
    for (const q of [g.fest, g.klappe]) q.traverse(m => m.isMesh && /:glas$/.test(m.name) && g.glas.push(m));
    // the tools: one hangs in the spindle, the others in the rack
    for (const w of FBAHN.SLOT) {
      const q = M.werkzeug(w, { r: B.rr }),
        o = FSTOFF.gruppe(q.netze, 'wz');
      o.userData.L = q.L;
      G.add(o);
      WZG[w] = o;
    }
    // jaws: hard ones in front for the blank, soft ones behind for the turned board
    const P = FBAHN.platz(B),
      r = FBRETT.roh(B);
    g.spann = [];
    [
      [r.l, r.b, false, 1],
      [B.l, B.b, true, -1],
    ].forEach(([l, b, weich, vorn], i) => {
      const q = M.klemmen(l, b, weich),
        a = {};
      for (const t of ['spann', 'spannX', 'spannY']) a[t] = FSTOFF.gruppe(q.netze, t);
      const o = new THREE.Group();
      o.add(a.spann, a.spannX, a.spannY);
      o.position.copy(ort(P[i][0], P[i][1], Z0));
      // behind, the same set stands turned round: its stops at the rail in the middle, its pushers to the back
      if (vorn < 0) o.rotation.y = PI;
      G.add(o);
      g.spann.push(a);
    });
    // the hose between the slide and the arm in the hood: bent anew every frame
    g.schlauch = schlauch();
    G.add(g.schlauch.m);
    g.wagen = wagen();
    G.add(g.wagen);
    R = g;
    brett(B);
    spaeneBau();
    S.msBau = Math.round(performance.now() - t0);
    return G;
  }
  // a small table on castors beside the machine: the blank waits there, the finished board comes to lie there
  const WAG = { x: 1.04, y: 0.4, z: M.TISCH.h },
    WAG_HAND = [1.04, 0.4],
    WAG_ARM = [0.95, 0.98];
  function wagen() {
    const o = FSTOFF.gruppe(M.beistell(), 'wagen');
    o.position.copy(ort(WAG.x, WAG.y, 0));
    return o;
  }
  // ---- the workpiece ----
  function brett(B) {
    S.B = B;
    S.prog = FBAHN.programm(B);
    S.feld = FFELD.neu(B);
    S.t = 0;
    S.fertig = false;
    S.schnitte = 0;
    if (N) {
      N.m.removeFromParent();
      N.m.geometry.dispose();
      N.m.material.map.dispose();
      N.m.material.dispose();
    }
    const n = S.feld.netz(),
      g = FSTOFF.geo(n),
      bild = FSTOFF.maserung(B),
      m = new THREE.Mesh(g, FSTOFF.holz(bild.tex));
    for (const k of ['position', 'normal', 'color']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
    m.name = 'fert:brett';
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    // turned about its long axis: that goes through the middle of its thickness
    const o = new THREE.Group();
    o.add(m);
    R.G.add(o);
    N = { m, g, o, bild, werk: {} };
  }
  const cutter = s => {
    const k = s.fein ? 'fein' : s.wz;
    return N.werk[k] || (N.werk[k] = Object.assign({ art: s.wz }, FFELD.WERK[k](S.B)));
  };
  // ---------------------------------------------------------------- cutting from one second to the next ----------------------------------------------------------------
  const _a = [0, 0, 0],
    _b = [0, 0, 0];
  function schneide(t0, t1) {
    const L = S.prog.schritte;
    let vol = 0;
    for (const s of L) {
      if (s.art !== 'bahn' || s.t0 + s.t <= t0 || s.t0 >= t1) continue;
      const W = cutter(s),
        u0 = max(0, t0 - s.t0),
        u1 = min(s.t, t1 - s.t0);
      for (let i = 1; i < s.P.length; i++) {
        if (s.T[i] <= u0) continue;
        if (s.T[i - 1] >= u1) break;
        const d = s.T[i] - s.T[i - 1],
          a = d > 1e-9 ? clamp((u0 - s.T[i - 1]) / d, 0, 1) : 0,
          b = d > 1e-9 ? clamp((u1 - s.T[i - 1]) / d, 0, 1) : 1,
          P = s.P[i - 1],
          Q = s.P[i];
        if (P[2] > 50 && Q[2] > 50) continue;
        for (let k = 0; k < 3; k++) {
          _a[k] = P[k] + (Q[k] - P[k]) * a;
          _b[k] = P[k] + (Q[k] - P[k]) * b;
        }
        vol += S.feld.schnitt(s.seite, W, _a, _b);
        S.schnitte++;
      }
    }
    return vol;
  }
  function zeichne() {
    const g = N.g,
      A = [g.attributes.position, g.attributes.normal, g.attributes.color];
    for (const a of A) a.clearUpdateRanges();
    const n = S.feld.frisch((i, k) => {
      for (const a of A) a.addUpdateRange(i * 3, k * 3);
    });
    if (n) for (const a of A) a.needsUpdate = true;
    return n;
  }
  function springe(t) {
    t = clamp(t, 0, S.prog.t);
    if (t < S.t - 1e-6) {
      // back: a fresh blank, cut again up to there
      const z = S.feld.netz(),
        n = FFELD.neu(S.B);
      S.feld = n;
      // the net on the graphics card stays, its numbers are written anew
      n.nimm(z);
      for (const k of ['position', 'normal', 'color']) {
        N.g.attributes[k].clearUpdateRanges();
        N.g.attributes[k].needsUpdate = true;
      }
      S.t = 0;
      spaeneWeg();
    }
    schneide(S.t, t);
    S.t = t;
    S.fertig = t >= S.prog.t;
    zeichne();
    stelle(0);
    leiste();
    markDirty(true);
  }
  // ---------------------------------------------------------------- chips ----------------------------------------------------------------
  const NS = 900, // flying and lying ones in one instanced mesh
    SP = { m: null, i: 0, x: null, v: null, w: null, z: null, rest: 0, da: 0 };
  function spaeneBau() {
    const g = new THREE.BufferGeometry(),
      l = 0.0044,
      b = 0.0015,
      pos = [],
      idx = [];
    // a crumb of end grain, a little curled
    for (let i = 0; i <= 3; i++) {
      const w = (i / 3 - 0.5) * 1.9;
      pos.push(
        sin(w) * l * 0.5,
        (cos(w) - 0.8) * l * 0.42,
        -b * 0.5,
        sin(w) * l * 0.5,
        (cos(w) - 0.8) * l * 0.42,
        b * 0.5
      );
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const c = new Float32Array(pos.length).fill(1);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const mt = FSTOFF.mat('matt').clone();
    mt.side = THREE.DoubleSide;
    mt.name = 'fert_span';
    const m = new THREE.InstancedMesh(g, mt, NS);
    m.name = 'fert:spaene';
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.userData.noMerge = true;
    const f = new THREE.Color(),
      H = FBRETT.HOLZ[S.B.holz];
    for (let i = 0; i < NS; i++) {
      const k = 1.02 + random() * 0.4;
      // freshly cut wood is lighter than any face of it
      f.setRGB(
        min(1, (H.a[0] / 255) * k),
        min(1, (H.a[1] / 255) * k),
        min(1, (H.a[2] / 255) * k * 0.95),
        THREE.SRGBColorSpace
      );
      m.setColorAt(i, f);
    }
    if (SP.m) {
      SP.m.removeFromParent();
      SP.m.dispose();
    }
    SP.m = m;
    SP.x = new Float32Array(NS * 3);
    SP.v = new Float32Array(NS * 3);
    SP.w = new Float32Array(NS * 4); // turn: axis angle, speed, size, life
    SP.z = new Uint8Array(NS); // 0 none, 1 flies, 2 lies, 3 is sucked away
    R.G.add(m);
    spaeneWeg();
  }
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _e = new THREE.Euler();
  function spanSetz(i) {
    const s = SP.z[i] ? SP.w[i * 4 + 2] : 0;
    _p.set(SP.x[i * 3], SP.x[i * 3 + 1], SP.x[i * 3 + 2]);
    _e.set(SP.w[i * 4], SP.w[i * 4] * 1.7, SP.z[i] === 2 ? 0 : SP.w[i * 4] * 0.6);
    if (SP.z[i] === 2) _e.set(0, SP.w[i * 4], 0);
    _q.setFromEuler(_e);
    _m.compose(_p, _q, _s.set(s, s, s));
    SP.m.setMatrixAt(i, _m);
  }
  function spaeneWeg(nurBrett) {
    if (!SP.m) return;
    for (let i = 0; i < NS; i++) {
      if (nurBrett && !(SP.z[i] === 2 && SP.x[i * 3 + 1] > Z0 + 0.004)) continue;
      SP.z[i] = 0;
      spanSetz(i);
    }
    SP.m.instanceMatrix.needsUpdate = true;
  }
  // n new ones at the cutter: they fly off the way it turns
  function streue(n, wo, wz) {
    const r = { plan: 0.024, schaft: 0.006, kehl: 0.005, rund: 0.008, fase: 0.014 }[wz] || 0.006;
    for (let k = 0; k < n; k++) {
      // take the oldest place that is free or lies longest
      SP.i = (SP.i + 1) % NS;
      const i = SP.i,
        w = random() * 2 * PI,
        f = 0.55 + random() * 1.15;
      SP.z[i] = 1;
      SP.x[i * 3] = wo.x + cos(w) * r;
      SP.x[i * 3 + 1] = Z0 + wo.z + 0.002 + random() * 0.004;
      SP.x[i * 3 + 2] = -(wo.y + sin(w) * r);
      // clockwise seen from above, a little outward and up
      SP.v[i * 3] = (sin(w) * 0.9 + cos(w) * 0.5) * f;
      SP.v[i * 3 + 1] = 0.45 + random() * 1.0;
      SP.v[i * 3 + 2] = -(-cos(w) * 0.9 + sin(w) * 0.5) * f;
      SP.w[i * 4] = random() * 6;
      SP.w[i * 4 + 1] = (random() - 0.5) * 40;
      SP.w[i * 4 + 2] = 0.75 + random() * 1.45;
      SP.w[i * 4 + 3] = random() < 0.45 ? 1 : 0; // this one the nozzle gets
    }
  }
  function spaene(dt, wo, saugt) {
    let n = 0;
    const L = M.LAENGE[wo.wz] || 0.07,
      dx = wo.x + M.DUESE[0][0],
      dy = wo.n + M.DUESE[0][2] + 0.0,
      dz = -(wo.y - M.VOR + M.DUESE[0][1]);
    void L;
    for (let i = 0; i < NS; i++) {
      const z = SP.z[i];
      if (!z || z === 2) continue;
      n++;
      const a = i * 3;
      if (z === 1) {
        SP.v[a + 1] -= 9.8 * dt;
        SP.v[a] *= 1 - 2.2 * dt;
        SP.v[a + 2] *= 1 - 2.2 * dt;
        if (saugt && SP.w[i * 4 + 3] && random() < dt * 6) SP.z[i] = 3;
      } else {
        // drawn to the nozzle
        const ex = dx - SP.x[a],
          ey = dy - SP.x[a + 1],
          ez = dz - SP.x[a + 2],
          l = hypot(ex, ey, ez) || 1e-6;
        if (l < 0.03 || !saugt) {
          SP.z[i] = saugt ? 0 : 1;
          spanSetz(i);
          continue;
        }
        const v = 1.6 / max(0.25, l * 4);
        SP.v[a] += ((ex / l) * v - SP.v[a]) * min(1, dt * 14);
        SP.v[a + 1] += ((ey / l) * v - SP.v[a + 1]) * min(1, dt * 14);
        SP.v[a + 2] += ((ez / l) * v - SP.v[a + 2]) * min(1, dt * 14);
      }
      SP.x[a] += SP.v[a] * dt;
      SP.x[a + 1] += SP.v[a + 1] * dt;
      SP.x[a + 2] += SP.v[a + 2] * dt;
      SP.w[i * 4] += SP.w[i * 4 + 1] * dt;
      if (SP.z[i] === 1) {
        // what is under it: the board, the table, the floor of the hood
        const b = boden(SP.x[a], -SP.x[a + 2]);
        if (SP.x[a + 1] <= b + 0.0008) {
          SP.x[a + 1] = b + 0.0009;
          SP.z[i] = 2;
        }
      }
      spanSetz(i);
    }
    SP.da = n;
    if (n || SP.neu) SP.m.instanceMatrix.needsUpdate = true;
    SP.neu = 0;
  }
  // height of what lies at a place of the machine's frame, as far as a chip can tell
  function boden(x, y) {
    const s = WO.s;
    if (s && s.platz !== undefined && s.seite && N && N.liegt === s.platz) {
      const p = S.prog.platz[s.platz],
        a = (x - p[0]) * 1000,
        b = (y - p[1]) * 1000,
        r = S.feld.R;
      if (abs(a) < r.l / 2 && abs(b) < r.b / 2) return Z0 + S.feld.hoehe(s.seite, a, b) / 1000;
    }
    if (abs(x - M.MITTE[0]) < 0.41 && abs(y - M.MITTE[1]) < 0.41) return Z0;
    return abs(x) < 0.43 && abs(y - 0.05) < 0.43 ? 0.845 : M.HB;
  }
  // ---------------------------------------------------------------- the hose ----------------------------------------------------------------
  function schlauch() {
    const n = 26,
      k = 10,
      pos = new Float32Array((n + 1) * (k + 1) * 3),
      nor = new Float32Array(pos.length),
      col = new Float32Array(pos.length),
      idx = [];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= k; i++) {
        const o = (j * (k + 1) + i) * 3,
          c = j % 2 ? 0.045 : 0.075;
        col[o] = col[o + 1] = col[o + 2] = c;
        if (j < n && i < k) {
          const a = j * (k + 1) + i;
          idx.push(a, a + 1, a + k + 1, a + 1, a + k + 2, a + k + 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, FSTOFF.mat('matt'));
    m.name = 'fert:schlauch';
    m.frustumCulled = false;
    m.castShadow = true;
    m.userData.noMerge = true;
    return { m, g, n, k };
  }
  const _t = v3(),
    _n1 = v3(),
    _n2 = v3(),
    _c = v3(),
    _d = v3(),
    P0 = v3(),
    P1 = v3(),
    P2 = v3(),
    P3 = v3();
  function biege(wo) {
    // from the pipe's upper end on the slide up in a bow to the arm in the roof
    const H = R.schlauch,
      D = M.DUESE[M.DUESE.length - 1];
    ort(wo.x + D[0], wo.y - M.VOR + D[1], wo.n + D[2] - 0.01, P0);
    ort(0, M.HAUBE.y0 + 0.345, M.HAUBE.z1 - 0.092, P3);
    const l = P0.distanceTo(P3);
    P1.copy(P0);
    P1.y += 0.1 + l * 0.3;
    P2.copy(P3);
    P2.z += 0.12 + l * 0.22;
    P2.y -= 0.02;
    const pos = H.g.attributes.position.array,
      nor = H.g.attributes.normal.array;
    for (let j = 0; j <= H.n; j++) {
      const t = j / H.n,
        u = 1 - t;
      _c.set(0, 0, 0)
        .addScaledVector(P0, u * u * u)
        .addScaledVector(P1, 3 * u * u * t)
        .addScaledVector(P2, 3 * u * t * t)
        .addScaledVector(P3, t * t * t);
      _t.set(0, 0, 0)
        .addScaledVector(P0, -3 * u * u)
        .addScaledVector(P1, 3 * u * u - 6 * u * t)
        .addScaledVector(P2, 6 * u * t - 3 * t * t)
        .addScaledVector(P3, 3 * t * t)
        .normalize();
      _n1.set(1, 0, 0).addScaledVector(_t, -_t.x).normalize();
      _n2.crossVectors(_t, _n1);
      const r = 0.0265 + (j % 2 ? -0.0012 : 0.0012);
      for (let i = 0; i <= H.k; i++) {
        const w = (i / H.k) * 2 * PI,
          o = (j * (H.k + 1) + i) * 3;
        _d.set(0, 0, 0).addScaledVector(_n1, cos(w)).addScaledVector(_n2, sin(w));
        nor[o] = _d.x;
        nor[o + 1] = _d.y;
        nor[o + 2] = _d.z;
        pos[o] = _c.x + _d.x * r;
        pos[o + 1] = _c.y + _d.y * r;
        pos[o + 2] = _c.z + _d.z * r;
      }
    }
    H.g.attributes.position.needsUpdate = H.g.attributes.normal.needsUpdate = true;
  }
  // ---------------------------------------------------------------- everything to its place ----------------------------------------------------------------
  const PV = v3(),
    PN = v3();
  function stelle(dt) {
    const P = S.prog,
      w = FBAHN.stelle(P, S.t, WO),
      s = w.s;
    // axes
    const gy = w.y - M.VOR;
    ort(0, gy, 0, R.portal.position);
    ort(w.x, 0, 0, R.schlitten.position);
    ort(0, 0, w.n, R.pinole.position);
    // tools
    const dreh = s.art === 'bahn' ? (S.drehw = (S.drehw || 0) + dt * 91) : S.drehw || 0;
    for (const k of FBAHN.SLOT) {
      const o = WZG[k];
      if (k === w.wz) {
        ort(w.x, w.y, w.n - o.userData.L, o.position);
        o.rotation.y = dreh;
      } else {
        const i = FBAHN.SLOT.indexOf(k);
        ort(M.RECHEN.x[i], M.RECHEN.y, M.RECHEN.z + 0.0065 - o.userData.L, o.position);
        o.rotation.y = i * 0.9;
      }
    }
    biege(w);
    const scheibe = S.kam === 'ganz' || (S.kam === 'auto' && S.blick === 'zelle');
    for (const m of R.glas) m.visible = scheibe;
    // hood: open while hands are at it
    const auf = haube(P, w);
    R.klappe.rotation.x = auf * 1.32;
    // jaws
    [0, 1].forEach(i => {
      const zu = backe(P, w, i),
        a = R.spann[i],
        h = M.HUB * (1 - zu);
      a.spannX.position.set(h, 0, 0);
      a.spannY.position.set(0, 0, -h);
    });
    brettOrt(P, w);
    return w;
  }
  const nach = (P, w, id) => {
    const s = P.schritte.find(q => q.id === id);
    return s ? clamp((S.t - s.t0) / s.t, 0, 1) : 0;
  };
  // 1 open, 0 down
  function haube(P, w) {
    return (
      1 - glatt(nach(P, w, 'zu')) + glatt(nach(P, w, 'auf')) - glatt(nach(P, w, 'zu-2')) + glatt(nach(P, w, 'auf-2'))
    );
  }
  const backe = (P, w, i) =>
    i
      ? glatt(nach(P, w, 'spannen-B')) - glatt(nach(P, w, 'loesen-B'))
      : glatt(nach(P, w, 'spannen-A')) - glatt(nach(P, w, 'loesen-A'));
  // the board: from the little table into the front place, over into the rear one, back to the little table, groove up
  function brettOrt(P, w) {
    const T = S.feld.T / 1000,
      o = N.o,
      W0 = [WAG.x, WAG.y, WAG.z],
      A = [P.platz[0][0], P.platz[0][1], Z0],
      B = [P.platz[1][0], P.platz[1][1], Z0],
      e = nach(P, w, 'einlegen'),
      d = nach(P, w, 'wenden'),
      f = nach(P, w, 'entnehmen'),
      // hands need a moment before and after
      q = t => (S.arm ? (t > 0.5 ? 1 : 0) : clamp((t - 0.1) / 0.8, 0, 1)),
      // up, across, down; vor: how far it swings out towards the one who carries it, round the panel at the corner of the machine
      bogen = (a, b, t, h, vor) => {
        const u = glatt((t - 0.08) / 0.84),
          k = sin(PI * clamp(t, 0, 1));
        return [
          a[0] + (b[0] - a[0]) * u,
          a[1] + (b[1] - a[1]) * u + vor * k,
          a[2] + (b[2] - a[2]) * t + h * max(0, k) ** 0.7,
        ];
      };
    let p,
      k = 0,
      gier = 0;
    const m = T / 2;
    if (S.arm) {
      const s = w.s,
        u = s.t ? (S.t - s.t0) / s.t : 0,
        im = GGFARM.stelle(S.fertig ? '' : s.id, u);
      if (im) {
        N.liegt = null;
        S.traegt = false;
        ort(im.c[0], im.c[1], im.c[2], o.position);
        o.rotation.set(-im.roll, im.th, 0, 'YXZ');
        N.m.position.set(0, -m, 0);
        return;
      }
      if (s.id === 'einlegen' && GGFARM.hat('einlegen', u) < 0) {
        // still the uppermost of the stack
        const q = GGFARM.S.keys.einlegen[2][1];
        N.liegt = null;
        S.traegt = false;
        ort(q.W[0] + GGFARM.S.D * cos(q.th), q.W[1] + GGFARM.S.D * sin(q.th), q.W[2], o.position);
        o.rotation.set(0, q.th, 0, 'YXZ');
        N.m.position.set(0, -m, 0);
        return;
      }
    }
    N.liegt = null;
    if (S.fertig) {
      // done: it lies there a breath, then it is held into the light – the groove first, then slowly over, so that one sees the edge below
      const u = S.schau,
        h = glatt((u - 0.7) / 1.4),
        r = max(0, u - 2.4) % 17,
        kipp = 0.42 - 1.62 * (glatt((r - 3.2) / 3.2) - glatt((r - 11) / 3.4));
      // (before the control panel, near the eyes)
      p = [WAG.x + 0.12 * h, WAG.y + 0.42 * h, WAG.z + 0.34 * h];
      k = kipp * h; // (the one who looks stands at −z: + turns the upper face to him, − lifts the front edge)
      gier = h * 0.3 * sin(max(0, u - 1.4) * 0.32);
    } else if (f > 0) {
      p = bogen(B, W0, q(f), 0.24, 0.5);
      k = PI * (1 + q(f));
    } else if (d > 0) {
      p = bogen(A, B, q(d), 0.27, 0.16);
      k = PI * q(d);
      if (d >= 1) N.liegt = 1;
    } else {
      p = bogen(W0, A, q(e), 0.2, 0.34);
      if (e >= 1) N.liegt = 0;
    }
    // turned: the thickness it has then stands above the table
    ort(p[0], p[1], p[2] + m, o.position);
    o.rotation.set(-k, gier, 0, 'YXZ');
    N.m.position.set(0, -m, 0);
    S.traegt = !S.fertig && !S.arm && ((e > 0 && e < 1) || (d > 0 && d < 1) || (f > 0 && f < 1));
  }
  // ---------------------------------------------------------------- camera ----------------------------------------------------------------
  const K = {
    pos: v3(),
    ziel: v3(),
    sp: v3(),
    sz: v3(),
    fov: 42,
    fj: 42,
    da: false,
    az: 0.5,
    el: 0.55,
    r: 1.1,
    alt: null,
  };
  function soll() {
    const w = WO,
      s = w.s,
      P = S.prog,
      m = ort(0, 0.02, Z0 + 0.06, PV);
    let art = S.kam;
    if (art === 'hand') {
      K.sz.copy(S.fertig ? N.o.position : m);
      K.sz.y += K.dz || 0;
      K.sp
        .set(-sin(K.az) * cos(K.el), sin(K.el), -cos(K.az) * cos(K.el))
        .multiplyScalar(K.r)
        .add(K.sz);
      return;
    }
    if (S.fertig && art !== 'ganz') art = 'schluss';
    else if (art === 'auto')
      art =
        s.art === 'mensch'
          ? S.arm
            ? 'zelle'
            : 'traegt'
          : s.art === 'spannen' || s.art === 'loesen' || s.art === 'zu' || s.art === 'auf' || s.art === 'heim'
            ? S.arm
              ? 'zelle'
              : 'person'
            : s.art === 'wechsel'
              ? 'rechen'
              : 'nah';
    S.blick = art;
    if (art === 'ganz') {
      const f = frei();
      ort(0, 0, 0.98, K.sz);
      K.sp.copy(f);
      K.fov = 40;
    } else if (art === 'schluss') {
      const b = N.o.position;
      K.sz.set(b.x - 0.03, b.y - 0.045, b.z); // (the numbers stand below it)
      ort(WAG.x - 0.05, WAG.y + 1.03, WAG.z + 0.83, K.sp);
      K.fov = 40;
    } else if (art === 'traegt') {
      // the eyes of the one who carries it: they go with the board, near enough for both hands
      const b = N.o.position,
        y = -b.z;
      ort(b.x, y - 0.03, b.y, K.sz);
      ort(b.x * 0.7, max(0.42, y + 0.5), max(1.42, b.y + 0.5), K.sp);
      K.fov = 58;
    } else if (art === 'zelle') {
      // arm, magazine and the open hood in one picture
      const a = 0.16 * sin(S.uhr * 0.13);
      ort(-0.52, 0.72, 0.98, K.sz);
      ort(1.35 - a, 2.75, 1.95, K.sp);
      K.fov = 46;
    } else if (art === 'person') {
      ort(0.02, 0.1, 0.92, K.sz);
      ort(-0.12, 1.2, 1.66, K.sp);
      K.fov = 50;
    } else if (art === 'rechen') {
      ort(w.x * 0.5, M.RECHEN.y + 0.03, M.RECHEN.z - 0.02, K.sz);
      ort(-0.3, 0.36, 1.21, K.sp);
      K.fov = 44;
    } else {
      // near the cutter, always inside the hood: half on the tool, half on the board, from the front and above; for the edges lower
      const p = P.platz[s.platz ?? 0],
        tief = /kontur|kante|schweizer/.test(s.id || ''),
        x = p[0] + (w.x - p[0]) * 0.55,
        y = p[1] + (w.y - p[1]) * 0.5;
      ort(x, y, Z0 + 0.03, K.sz);
      const a = 0.42 * sin(S.uhr * 0.07) - 0.42,
        ey = min(M.HAUBE.y1 - 0.05, y + cos(a) * 0.62),
        // what the hood takes from the distance it gives back in height
        fehlt = y + cos(a) * 0.62 - ey;
      ort(clamp(x + sin(a) * 0.62, -0.52, 0.52), ey, min(1.36, Z0 + (tief ? 0.3 : 0.4) + fehlt * 0.35), K.sp);
      K.fov = 42 + fehlt * 26;
    }
  }
  // the whole machine: from where nothing stands between (asked again when it is shown anew)
  let FREI = null;
  const _ray = new THREE.Raycaster();
  function frei() {
    if (FREI) return FREI;
    const L = [],
      mitte = R.G.localToWorld(ort(0, 0, 1.05, v3())),
      kugel = new THREE.Sphere();
    scene.traverseVisible(m => {
      if (!m.isMesh || !m.geometry || m.isSkinnedMesh || m.isInstancedMesh) return;
      for (let q = m; q; q = q.parent) if (q === R.G) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      if (!m.geometry.boundingSphere) return;
      kugel.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld);
      if (kugel.radius < 0.05 || kugel.distanceToPoint(mitte) > 3) return;
      const n = m.geometry.index
        ? m.geometry.index.count
        : m.geometry.attributes.position
          ? m.geometry.attributes.position.count
          : 0;
      if (n < 240000) L.push(m);
    });
    let best = null;
    for (const [w, r, h] of [
      [-32, 2.36, 1.92],
      [30, 2.36, 1.92],
      [-52, 2.3, 1.95],
      [54, 2.3, 1.95],
      [-8, 2.3, 2.05],
      [-28, 1.75, 1.8],
      [28, 1.75, 1.8],
      [-84, 2.2, 2],
      [84, 2.2, 2],
      [-20, 1.5, 2.3],
    ]) {
      const p = R.G.localToWorld(ort(sin((w * PI) / 180) * r, cos((w * PI) / 180) * r, h, v3()));
      let zu = 0;
      for (const [x, y, z] of [
        [0, 0.1, 1.0],
        [-0.5, 0.45, 1.0],
        [0.5, 0.45, 1.0],
        [0, 0.5, 0.45],
        [0, -0.3, 1.5],
      ]) {
        const q = R.G.localToWorld(ort(x, y, z, v3())),
          d = q.sub(p),
          l = d.length();
        _ray.set(p, d.normalize());
        _ray.near = 0.02;
        _ray.far = l - 0.15;
        if (_ray.intersectObjects(L, false).length) zu++;
      }
      if (!best || zu < best.zu) best = { zu, p: ort(sin((w * PI) / 180) * r, cos((w * PI) / 180) * r, h, v3()) };
      if (!zu) break;
    }
    S.verdeckt = best.zu;
    return (FREI = best.p);
  }
  function kamera() {
    if (!S.an || !R) return false;
    cam.position.copy(K.pos);
    R.G.localToWorld(cam.position);
    _c.copy(K.ziel);
    R.G.localToWorld(_c);
    cam.up.set(0, 1, 0);
    cam.lookAt(_c);
    if (cam.fov !== K.f || cam.near !== 0.04) {
      K.f = K.fj;
      cam.fov = K.fj;
      cam.near = 0.04;
      cam.updateProjectionMatrix();
    }
    return true;
  }
  function fahre(dt) {
    soll();
    if (!K.da) {
      K.pos.copy(K.sp);
      K.ziel.copy(K.sz);
      K.fj = K.fov;
      K.da = true;
      return;
    }
    const k = 1 - Math.exp(-dt * (S.kam === 'hand' ? 14 : S.blick === 'traegt' || S.blick === 'person' ? 3.4 : 2.4));
    K.pos.lerp(K.sp, k);
    K.ziel.lerp(K.sz, k);
    if (S.kam !== 'hand') K.fj += abs(K.fov - K.fj) < 0.05 ? K.fov - K.fj : (K.fov - K.fj) * k;
  }
  // ---------------------------------------------------------------- hands ----------------------------------------------------------------
  // while a board is carried and the view is that of the one who stands there: both hands under its narrow ends, open, the thumbs up along the edge
  // (gg/gg_ernte_hand.js). As long as an arm would not reach, there is none
  const HR = { p: v3(), z: v3(), y: v3(), pose: 'cradle' },
    HL = { p: v3(), z: v3(), y: v3(), pose: 'cradle' };
  let haendeAn = false;
  function haende(dt) {
    const HD = window.GGERNTEHAND,
      s = WO.s,
      u = S.traegt && s && s.t ? (S.t - s.t0) / s.t : 0,
      da = HD && S.haende !== false && S.traegt && S.kam === 'auto' && s.art === 'mensch' && u > 0.05 && u < 0.95;
    if (!da) {
      if (haendeAn) {
        haendeAn = false;
        HD.aus();
      }
      return;
    }
    R.G.updateMatrixWorld(true);
    const l = S.prog.R.l / 2000,
      m = S.feld.T / 2000;
    // before it is lifted and after it is laid down the hands come and go from the side
    const weg = 0.16 * (1 - glatt((u - 0.05) / 0.07)) + 0.16 * glatt((u - 0.88) / 0.07);
    for (const [h, sd] of [
      [HR, 1],
      [HL, -1],
    ]) {
      // the end of the board on this side of the picture, whichever way it is turned
      const ax = _n1.set(1, 0, 0).applyQuaternion(N.o.getWorldQuaternion(_q));
      const re = _n2.set(1, 0, 0).applyQuaternion(cam.quaternion);
      const r = ax.dot(re) >= 0 ? 1 : -1;
      h.p.set(0, 0, 0);
      N.o.localToWorld(h.p);
      h.p.addScaledVector(ax, sd * r * (l + 0.004 + weg));
      // under its lower edge, whichever face looks down just now; a little nearer to the one who carries it than its middle
      h.p.y -= m * 0.6;
      h.p.addScaledVector(_t.set(0, 0, 1).applyQuaternion(cam.quaternion).setY(0).normalize(), 0.03);
      // the wrist: outside, behind and below
      h.z.copy(re).multiplyScalar(sd * 0.62);
      h.z.y -= 0.34;
      h.z.addScaledVector(_t, 0.72).normalize();
      // the index side looks forward
      h.y.copy(_t).multiplyScalar(-1);
      h.y.y += 0.25;
      h.y.normalize();
    }
    haendeAn = HD.zeig({ R: HR, L: HL }, dt) || haendeAn;
  }
  // ---------------------------------------------------------------- light ----------------------------------------------------------------
  // two of the lamps the game has anyway: under the hood while it works, over the finished board at the end
  KERN.lights.borrow({
    id: 'fert-fraese',
    n: 2,
    prio: 6,
    want: () => S.an,
    on: () => markDirty(true),
    tick: ls => {
      if (!R || !N) return;
      const ende = S.fertig && S.kam !== 'ganz',
        b = N.o.position;
      ls.forEach((l, i) => {
        if (ende) {
          if (i) ort(b.x + 0.62, -b.z - 0.5, b.y + 0.52, _c);
          else ort(b.x - 0.42, -b.z + 0.7, b.y + 0.62, _c);
        } else ort(i ? 0.34 : -0.34, (WO.y || 0) - M.VOR + (i ? 0.3 : 0.08), i ? 1.5 : M.LEUCHTE + 0.02, _c);
        l.position.copy(R.G.localToWorld(_c));
        l.distance = ende ? 4 : 3.2;
        l.decay = 1.7;
        l.color.setHex(ende && i ? 0xffe2b8 : 0xfff3e0);
        l.intensity = ende ? (i ? 1.5 : 1.9) : i ? 1.7 : 0.75;
      });
    },
    off: () => markDirty(true),
  });
  // ---------------------------------------------------------------- a frame ----------------------------------------------------------------
  S.uhr = 0;
  let schatten = 0,
    vorSchritt = null,
    volRate = 0;
  function schritt(dt) {
    if (!S.an) return;
    S.uhr += dt;
    if (!N.bild.fertig) N.bild.tu(7);
    const t0 = performance.now(),
      P = S.prog;
    let vol = 0;
    S.schau = S.fertig ? S.schau + dt : 0;
    if (S.lauf && !S.fertig) {
      // hands are not sixty times as fast: such steps take a second and a half at least
      const s = WO.s || P.schritte[0],
        f = s.P ? S.tempo : min(S.tempo, max(1, s.t / (s.art === 'mensch' ? (S.arm ? 7 : 2.4) : 0.8)));
      const t = min(P.t, S.t + min(dt, 0.1) * f);
      vol = schneide(S.t, t);
      S.t = t;
      if (t >= P.t) {
        S.fertig = true;
        S.lauf = false;
        FTON.klang('fertig', 0.8);
        KERN.emit('fertigung:brett', { B: S.B, minuten: P.t / 60 });
      }
    }
    zeichne();
    const w = stelle(dt),
      s = w.s;
    // chips: as many as wood goes, never more than the eye can follow
    volRate += (vol / max(1e-3, dt) - volRate) * min(1, dt * 10);
    if (vol > 0) {
      SP.rest += min(9, vol / 24);
      const n = floor(SP.rest);
      SP.rest -= n;
      if (n) {
        streue(n, w, w.wz);
        SP.neu = n;
      }
    }
    spaene(min(dt, 0.05), w, s.art === 'bahn' || s.art === 'wechsel');
    if (s !== vorSchritt) {
      ereignis(s);
      vorSchritt = s;
      leiste();
    }
    if (SP.los !== w.wz) {
      if (SP.los !== undefined && S.lauf && s.art === 'wechsel') FTON.klang(w.wz ? 'klack' : 'luft', 0.7);
      SP.los = w.wz;
    }
    // sound
    const q = FBAHN.WZ[w.wz],
      laeuft = S.lauf && s.art === 'bahn';
    if (S.lauf || FTON.S.an)
      FTON.lauf({
        an: laeuft,
        rpm: q ? q.rpm : 0,
        schneiden: q ? q.schneiden : 2,
        last: laeuft && vol > 0 ? clamp(0.35 + vol / max(1e-3, dt) / max(1, S.tempo) / 2600, 0, 1) : 0,
        v: S.lauf && s.P ? 1800 : 0,
        sauger: laeuft || (S.lauf && s.art === 'wechsel'),
        nah: S.lauf ? 0.9 : 0,
      });
    fahre(min(dt, 0.1));
    kamera();
    haende(dt);
    if (S.uhr - (S.uiT || 0) > 0.12) leiste();
    schatten -= dt;
    if (schatten <= 0) {
      // (the whole garden throws its shadows anew: three times a second is enough for a gantry that goes 4 cm a second)
      schatten = 0.3;
      markDirty(true);
    } else markDirty();
    const ms = performance.now() - t0;
    S.ms += (ms - S.ms) * 0.1;
    S.msMax = max(S.msMax, ms);
  }
  function ereignis(s) {
    if (!S.lauf) return;
    if (s.art === 'spannen' || s.art === 'loesen') FTON.klang('luft', 0.8);
    if (s.art === 'zu' || s.art === 'auf') {
      FTON.klang('haube', 0.7);
      if (s.art === 'auf') spaeneWeg(true);
    }
    if (s.art === 'mensch') FTON.klang('holz', 0.8);
  }
  // ---------------------------------------------------------------- the strip ----------------------------------------------------------------
  let EL = null;
  const minsek = t => floor(t / 60) + ':' + String(floor(t % 60)).padStart(2, '0');
  function leisteBau() {
    if (EL) return EL;
    const e = (EL = document.createElement('section'));
    e.id = 'ggfraese';
    e.className = 'gg-pan';
    e.setAttribute('aria-label', 'Die Fräse bei der Arbeit');
    e.innerHTML = `<div class="ggf-buehne" aria-hidden="true"></div><div class="ggf-schluss" hidden></div><div class="ggf-leiste">
      <button type="button" class="gg-sq" data-f="lauf" title="Anhalten oder weiter (Leertaste)" aria-label="Anhalten oder weiter"></button>
      <div class="ggf-was"><b></b><small></small></div>
      <div class="ggf-zeit" role="slider" aria-label="Ablauf" tabindex="0"><div class="ggf-teile"></div><i></i></div>
      <span class="ggf-uhr"></span>
      <div class="ggf-wahl" data-w="tempo">${[1, 10, 60].map(q => `<button type="button" data-t="${q}" title="${q === 1 ? 'so schnell wie in echt' : q + '-mal so schnell'}">${q}×</button>`).join('')}</div>
      <div class="ggf-wahl" data-w="kam">${[
        ['auto', 'Folgt', 'Die Kamera folgt der Arbeit'],
        ['ganz', 'Ganz', 'Die ganze Maschine'],
      ]
        .map(q => `<button type="button" data-k="${q[0]}" title="${q[2]}">${q[1]}</button>`)
        .join('')}</div>
      <button type="button" class="gg-sq sm" data-f="zu" title="Schließen (Esc)" aria-label="Schließen"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.f === 'lauf') knopf();
      else if (b.dataset.f === 'zu') zu();
      else if (b.dataset.t) tempo(+b.dataset.t);
      else if (b.dataset.k) kameraWahl(b.dataset.k);
      b.blur();
    });
    const Z = e.querySelector('.ggf-zeit');
    Z.addEventListener('pointerdown', ev => {
      const r = Z.getBoundingClientRect(),
        zieh = q => springe(clamp((q.clientX - r.left) / r.width, 0, 1) * S.prog.t);
      Z.setPointerCapture(ev.pointerId);
      const m = q => zieh(q);
      zieh(ev);
      Z.addEventListener('pointermove', m);
      Z.addEventListener('pointerup', () => Z.removeEventListener('pointermove', m), { once: true });
    });
    Z.addEventListener('keydown', ev => {
      if (ev.key === 'ArrowRight') springe(S.t + 20);
      if (ev.key === 'ArrowLeft') springe(S.t - 20);
    });
    // the picture itself: drag turns the view, the wheel goes nearer
    const F = e.querySelector('.ggf-buehne');
    F.addEventListener('pointerdown', ev => {
      F.setPointerCapture(ev.pointerId);
      hand();
      let x = ev.clientX,
        y = ev.clientY;
      const m = q => {
        K.az -= (q.clientX - x) * 0.006;
        K.el = clamp(K.el + (q.clientY - y) * 0.005, 0.08, 1.45);
        x = q.clientX;
        y = q.clientY;
      };
      F.addEventListener('pointermove', m);
      F.addEventListener('pointerup', () => F.removeEventListener('pointermove', m), { once: true });
    });
    F.addEventListener(
      'wheel',
      ev => {
        hand();
        K.r = clamp(K.r * Math.exp(ev.deltaY * 0.0012), 0.3, 3.2);
        ev.preventDefault();
      },
      { passive: false }
    );
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  // from the view that follows to one's own: it begins where the camera is
  function hand() {
    if (S.kam === 'hand') return;
    _d.copy(K.pos).sub(K.ziel);
    K.r = clamp(_d.length(), 0.3, 3.2);
    _d.normalize();
    K.el = Math.asin(clamp(_d.y, -1, 1));
    K.az = atan2(-_d.x, -_d.z);
    S.kam = 'hand';
    leiste(true);
  }
  function knopf() {
    if (S.fertig) {
      springe(0);
      spaeneWeg();
    }
    lauf(!S.lauf);
  }
  // what the minutes at the router are worth beside the days round them
  function schluss() {
    const P = S.prog,
      J = FABLAUF.rechne({ B: S.B, wege: FABLAUF.STUFEN[1].wege }),
      zahl = (v, n) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
      std = z =>
        z.w >= 1440 ? `${zahl(z.w / 1440, 0)} ${z.w >= 2880 ? 'Tage' : 'Tag'}` : `${zahl(z.w / 60, 1)} Stunden`;
    return `<div><b>${zahl(P.maschine / 60, 0)}</b><span>Minuten<br>Maschine</span></div><div><b>${zahl(P.mensch / 60, 1)}</b><span>Minuten<br>${S.arm ? 'Greifarm' : 'Hand'}</span></div><div><b>${zahl(J.warten / 1440, 0)}</b><span>Tage warten: Leim ${std(J.S.leimen)},<br>ruhen ${std(J.S.trocknen)}, Öl ${std(J.S.oelen)}</span></div>`;
  }
  const FARB = { mensch: 'm', bahn: 'b', wechsel: 'w' };
  function leiste(alles) {
    if (!S.an || !EL) return;
    S.uiT = S.uhr;
    const P = S.prog,
      s = (WO.s && P.schritte[WO.i]) || P.schritte[0],
      q = FBAHN.WZ[s.wz],
      setz = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      };
    if (!S.prog.id0 || EL.dataset.prog !== S.prog.id0) {
      S.prog.id0 = EL.dataset.prog = String(Date.now() + random());
      EL.querySelector('.ggf-teile').innerHTML = P.schritte
        .map(
          x =>
            `<span class="${FARB[x.art] || 'k'}" style="width:${((x.t / P.t) * 100).toFixed(3)}%" title="${x.text}"></span>`
        )
        .join('');
      alles = true;
    }
    const sch = EL.querySelector('.ggf-schluss');
    if (sch.hidden === S.fertig) {
      sch.hidden = !S.fertig;
      if (S.fertig) sch.innerHTML = schluss();
    }
    setz(EL.querySelector('.ggf-was b'), S.fertig ? 'Fertig gefräst' : s.text);
    setz(
      EL.querySelector('.ggf-was small'),
      S.fertig
        ? 'Danach schleifen, wässern, ölen'
        : s.art === 'bahn'
          ? `${q.name} ${s.wz === 'kehl' ? 'R ' + S.B.rr : q.mass} · ${q.rpm.toLocaleString('de-DE')} je min · ${(q.vf / 1000).toFixed(1).replace('.', ',')} m/min`
          : s.art === 'mensch'
            ? (S.arm ? 'der Greifarm, ' : 'von Hand, ') + Math.round(s.t) + ' Sekunden'
            : s.art === 'wechsel'
              ? 'Werkzeugwechsel, Platz ' + q.nr
              : 'die Maschine'
    );
    EL.querySelector('.ggf-zeit i').style.left = ((S.t / P.t) * 100).toFixed(2) + '%';
    setz(EL.querySelector('.ggf-uhr'), minsek(S.t) + ' / ' + minsek(P.t));
    const b = EL.querySelector('[data-f="lauf"]'),
      z = S.lauf ? 'an' : S.fertig ? 'neu' : 'aus';
    if (b.dataset.z !== z) {
      b.dataset.z = z;
      b.innerHTML =
        z === 'an'
          ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>'
          : z === 'neu'
            ? '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M12.7 6A5 5 0 1 0 13 9M13 3v3.4H9.6"/></svg>'
            : '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 2.8 13 8l-8.5 5.2z"/></svg>';
    }
    if (alles || EL.dataset.w !== S.tempo + S.kam) {
      EL.dataset.w = S.tempo + S.kam;
      for (const x of EL.querySelectorAll('[data-t]')) x.classList.toggle('an', +x.dataset.t === S.tempo);
      for (const x of EL.querySelectorAll('[data-k]')) x.classList.toggle('an', x.dataset.k === S.kam);
    }
  }
  function lauf(v) {
    S.lauf = !!v && !S.fertig;
    if (!S.lauf) FTON.still();
    leiste(true);
    markDirty();
  }
  function tempo(v) {
    S.tempo = v;
    leiste(true);
  }
  function kameraWahl(k) {
    if (k === 'ganz') FREI = null;
    S.kam = k;
    leiste(true);
  }
  // ---------------------------------------------------------------- on, off ----------------------------------------------------------------
  const MAG = { vor: null, meshes: [] };
  // (near the middle of the site the box stays where it is – garden/env.js sunFollow –, there it keeps its size)
  const schattenUm = (x, y) => [x, y, Math.hypot(x - 2, y - 2) > 9 ? 8 : 16];
  function zeig(id, o = {}) {
    const L = GB3D.LIVE.get(id);
    if (!L) return false;
    if (S.an) schliesse();
    abraeumen();
    const B = FBRETT.ok(o.B || {});
    if (R) FSTOFF.frei(R.G);
    N = null;
    WZG = {};
    const wer = o.arm === false ? null : GGFARM.da(id);
    S.arm = !!wer;
    [WAG.x, WAG.y] = wer ? WAG_ARM : WAG_HAND;
    const G = bau(B);
    G.position.copy(L.group.position);
    G.quaternion.copy(L.group.quaternion);
    G.translateZ(-M.VERSATZ);
    scene.add(G);
    G.updateMatrixWorld(true);
    if (wer) {
      const m = S.feld.T / 2000,
        [a, b] = S.prog.platz;
      GGFARM.baue(G, wer, {
        A: [a[0], a[1], Z0 + m],
        B: [b[0], b[1], Z0 + m],
        T: [WAG.x, WAG.y, WAG.z + m],
        m,
        l: S.prog.R.l / 1000,
      });
    }
    // the still machine steps aside
    MAG.meshes = [];
    L.group.traverse(m => {
      if (m.isMesh && m.visible) {
        m.visible = false;
        MAG.meshes.push(m);
      }
    });
    S.an = true;
    S.id = id;
    S.tempo = o.tempo || S.tempo;
    S.kam = 'auto';
    S.uhr = 0;
    S.msMax = 0;
    K.da = false;
    FREI = null;
    MAG.vor = CAMSET.fn;
    CAMSET.fn = kamera;
    // the sun's shadows only round the machine: four times as fine, and fewer things to draw into them
    MAG.schatten = CAMSET.schatten;
    CAMSET.schatten = schattenUm(L.group.position.x, -L.group.position.z);
    MAG.cam = { fov: cam.fov, near: cam.near };
    leisteBau();
    EL.hidden = false;
    document.body.dataset.ggfraese = '1';
    vorSchritt = null;
    stelle(0);
    fahre(0);
    warmUp(G);
    lauf(o.lauf !== false);
    leiste(true);
    KERN.emit('fertigung:fraese', { an: true, id });
    markDirty(true);
    return true;
  }
  // the finished board stays: it lies on the little table beside the machine until the next one is made
  let LIEGT = null;
  function ablegen() {
    const L = GB3D.LIVE.get(S.id);
    if (!L || !N) return false;
    const g = (LIEGT = new THREE.Group());
    g.name = 'fert:liegt';
    g.userData.noMerge = true;
    g.position.z = -M.VERSATZ;
    ort(WAG.x, WAG.y, WAG.z + S.feld.T / 2000, N.o.position);
    N.o.rotation.set(0, 0, 0);
    g.add(R.wagen, N.o);
    L.group.add(g);
    return true;
  }
  function abraeumen() {
    if (!LIEGT) return;
    LIEGT.traverse(m => m.isMesh && m.material.map && m.material.map.dispose());
    FSTOFF.frei(LIEGT);
    LIEGT.removeFromParent();
    LIEGT = null;
  }
  // the picture at the machine dissolves into the garden again (render/blende.js)
  const zu = () => S.an && FBLENDE(schliesse);
  function schliesse() {
    if (!S.an) return;
    S.an = false;
    S.lauf = false;
    FTON.still();
    if (haendeAn && window.GGERNTEHAND) window.GGERNTEHAND.aus();
    haendeAn = false;
    CAMSET.fn = MAG.vor;
    CAMSET.schatten = MAG.schatten;
    cam.fov = MAG.cam.fov;
    cam.near = MAG.cam.near;
    K.f = null;
    cam.updateProjectionMatrix();
    for (const m of MAG.meshes) m.visible = true;
    GGFARM.zu();
    if (R) {
      const bleibt = S.fertig && ablegen();
      R.G.removeFromParent();
      FSTOFF.frei(R.G);
      if (!bleibt && N && N.m.material.map) N.m.material.map.dispose();
      R = null;
    }
    if (EL) EL.hidden = true;
    delete document.body.dataset.ggfraese;
    KERN.emit('fertigung:fraese', { an: false, id: S.id });
    markDirty(true);
  }
  KERN.tick(dt => {
    if (S.an) schritt(dt);
  }, 'gg/gg_fertigung_fraese');
  window.addEventListener('keydown', ev => {
    if (!S.an || ev.defaultPrevented) return;
    if (ev.key === ' ' && !/input|textarea|select/i.test((ev.target && ev.target.tagName) || '')) {
      knopf();
      ev.preventDefault();
      ev.stopPropagation();
    }
  });
  return {
    S,
    K,
    SP,
    zeig,
    zu,
    springe,
    lauf,
    tempo,
    kamera: kameraWahl,
    schattenUm,
    schritt,
    get rig() {
      return R;
    },
    get wo() {
      return WO;
    },
    get netz() {
      return N;
    },
    PN,
    get liegt() {
      return LIEGT;
    },
  };
})();
window.GGFRAESE = GGFRAESE;
