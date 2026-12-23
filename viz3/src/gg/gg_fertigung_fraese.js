// ===================== natur-fertigung 8: the router at work (GGFRAESE) =====================
// Falko, 23.12.2026: „… diese eine Fräse …, die bei Einlegen von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt“.
// The planned machine (type fert-fraese) comes alive where it stands: its still picture steps aside for the one with moving parts, hands lay a blank into the
// corner of the stop, type in its measures, and the program of fert/fert_bahn.js runs move by move: gantry, slide and z box travel, the changer takes its
// tools from the magazine with compressed air, the shoe of the extraction floats on the wood. The board is a sheet of heights that every tool really cuts into
// (fert/fert_feld.js). Time runs as in the shop, ten or sixty times as fast. One strip below tells what happens and what one's own hands have to do.
//   GGFRAESE.zeig(id, { B, tempo, mass })   shows machine `id` of the draft with board B (mass: 'tippen' | 'taster')        .zu()   everything back as it was
//   GGFRAESE.springe(t)               to a second of the program                          .lauf(bool)   .tempo(1 | 10 | 60)   .kamera('auto' | 'nah' | 'ganz' | 'hand')
//   GGFRAESE.S                        { an, t, prog, feld, spaene … } (tests)             .schritt(dt)
import * as THREE from 'three';
import { $, cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { warmUp } from '../render/render.js';
import { CAMSET } from '../game/camera.js';
import { GB3D } from '../gbau/gb_3d.js';
import { FMASS } from '../fert/fert_mass.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBAHN } from '../fert/fert_bahn.js';
import { FFELD } from '../fert/fert_feld.js';
import { FFRAESE } from '../fert/fert_mod_fraese.js';
import { FTEILE } from '../fert/fert_mod_fraese_teile.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FLEIT } from '../fert/fert_leitung.js';
import { FSPAENE } from '../fert/fert_spaene.js';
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
    mass: 'tippen',
    kam: 'auto',
    schnitte: 0,
    ms: 0,
    msMax: 0,
    fertig: false,
    schau: 0, // seconds since the board is done: it is shown from above, then turned over
    druck: 1, // what is left in the compressor's tank
    pumpt: false,
  };
  const M = FFRAESE,
    W = FMASS,
    Z0 = W.Z0;
  let R = null, // the rig: groups by part
    WO = {}, // where everything is now (FBAHN.stelle)
    WZG = {}, // the tools as groups
    SP = null, // the chips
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
    if (!FEST) FEST = { m: M.bau().netze, g: FTEILE.gestell ? FTEILE.gestell() : {} };
    const g = { G };
    for (const t of ['fest', 'portal', 'schlitten', 'pinole', 'spindel', 'absaug']) g[t] = FSTOFF.gruppe(FEST.m, t);
    G.add(g.fest, FSTOFF.gruppe(FEST.g, 'fest'), g.portal);
    g.portal.add(g.schlitten);
    g.schlitten.add(g.pinole, g.absaug);
    // what turns at the changer's lower end hangs in a pivot on the spindle's axis, wherever its net has its zero
    const box = new THREE.Box3().setFromObject(g.spindel),
      achse = box.isEmpty() ? 0 : -(box.min.z + box.max.z) / 2;
    g.dreh = new THREE.Group();
    ort(0, W.VOR, 0, g.dreh.position);
    if (abs(achse - W.VOR) < W.VOR / 2) ort(0, -W.VOR, 0, g.spindel.position);
    g.dreh.add(g.spindel);
    g.pinole.add(g.dreh);
    // the tools: one hangs in the spindle, the others in their blocks
    for (const w of FBAHN.SLOT) {
      const q = M.werkzeug(w, { r: B.rr, winkel: FBRETT.schraeg(B) });
      if (!q || !q.netze) continue;
      const o = FSTOFF.gruppe(q.netze, 'wz');
      G.add(o);
      WZG[w] = o;
    }
    // the fixed stop front left, the side clamps right and behind
    const r = FBRETT.roh(B),
      q = M.klemmen(r.l, r.b),
      o = new THREE.Group();
    g.spann = {};
    for (const t of ['spann', 'spannX', 'spannY']) o.add((g.spann[t] = FSTOFF.gruppe(q.netze, t)));
    const p = FBAHN.platz(B)[0];
    ort(p[0], p[1], Z0, o.position);
    G.add(o);
    // hoses and cables hang in bows that follow every move (fert/fert_leitung.js)
    g.leitung = FLEIT.neu();
    g.leit = FSTOFF.gruppe(g.leitung.netze, 'leit');
    g.leit.traverse(m => {
      if (!m.isMesh) return;
      m.frustumCulled = false;
      for (const k of ['position', 'normal']) m.geometry.attributes[k].setUsage(THREE.DynamicDrawUsage);
    });
    G.add(g.leit);
    g.wagen = wagen();
    g.schirm = schirm();
    G.add(g.wagen, g.schirm.o);
    R = g;
    lage = '';
    brett(B);
    if (SP) SP.m.dispose();
    SP = FSPAENE.neu(B);
    G.add(SP.m);
    S.msBau = Math.round(performance.now() - t0);
    return G;
  }
  // ---- the screen: what the control says just now – axes, tool, step, how far it is; while hands are asked it shows what to type in ----
  const SCHIRM = FTEILE.SCHIRM || { c: [0.55, 0.45, 1.165], dreh: 0.56, kipp: 0.2, b: 0.345, h: 0.215 };
  function schirm() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 320;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(SCHIRM.b, SCHIRM.h),
      new THREE.MeshBasicMaterial({ map: tex, color: 0xd8d8d8 })
    );
    m.name = 'fert:schirm';
    m.userData.noMerge = true;
    // (its plane looks to the front; dreh turns it about the upright axis, kipp leans it back)
    const o = new THREE.Group();
    ort(...SCHIRM.c, o.position);
    o.rotation.set(0, SCHIRM.dreh + PI, 0);
    m.rotation.x = -SCHIRM.kipp;
    m.position.set(0, 0.0098 * sin(SCHIRM.kipp), 0.0098);
    o.add(m);
    return { o, m, c, x: c.getContext('2d'), tex, t: -1, was: '' };
  }
  function maleSchirm(w) {
    const Q = R.schirm;
    if (!Q || !Q.x || !Q.x.fillText || S.uhr - Q.t < 0.16) return;
    const s = w.s,
      P = S.prog,
      f = (v, n = 7) =>
        (v < 0 ? '−' : ' ') +
        abs(v)
          .toFixed(2)
          .padStart(n - 1, '0')
          .replace('.', ','),
      p = P.platz[0],
      // as the control counts: from the corner of the stop, to the right and to the back, up from the table
      X = (p[0] + P.R.b / 2000 - w.x) * 1000,
      Y = (p[1] + P.R.l / 2000 - w.y) * 1000,
      Z = w.z * 1000,
      tipp = s.art === 'eingeben' ? (S.t - s.t0) / s.t : 1,
      key = [f(X), f(Y), f(Z), s.id, w.wz, Math.round(w.rpm / 50), tipp < 1 ? floor(tipp * 24) : ''].join();
    if (key === Q.was) return;
    Q.was = key;
    Q.t = S.uhr;
    const x = Q.x,
      text = (t, a, b, g, c, fett = 500, r = 'left') => {
        x.font = `${fett} ${g}px ui-monospace, Menlo, Consolas, monospace`;
        x.fillStyle = c;
        x.textAlign = r;
        x.fillText(t, a, b);
      },
      hell = '#dfeceb',
      matt = '#7fa3a6';
    x.fillStyle = '#10201f';
    x.fillRect(0, 0, 512, 320);
    x.fillStyle = '#1d3a3c';
    x.fillRect(0, 0, 512, 26);
    x.fillStyle = s.hand ? '#e0b44c' : '#5fc97a';
    x.fillRect(10, 8, 11, 11);
    text(s.hand ? 'Wartet auf dich' : S.lauf ? 'Läuft' : 'Hält', 30, 18, 14, hell, 600);
    text(minsek(S.t) + ' / ' + minsek(P.t), 502, 18, 13, matt, 500, 'right');
    if (s.art === 'eingeben') {
      // three fields, filled one after the other
      text('Maße des Rohlings in Millimetern', 22, 62, 17, hell, 600);
      [
        ['Länge', P.R.l],
        ['Breite', P.R.b],
        ['Dicke', P.R.h],
      ].forEach(([n, v], i) => {
        const y = 84 + i * 58,
          u = clamp(tipp * 3.6 - i, 0, 1),
          z = String(v).replace('.', ',');
        text(n, 22, y + 30, 20, matt);
        x.fillStyle = u > 0 && u < 1 ? '#27494b' : '#182e2f';
        x.fillRect(140, y, 200, 44);
        text(
          z.slice(0, Math.ceil(u * z.length)) + (u > 0 && u < 1 && floor(S.uhr * 3) % 2 ? '|' : ''),
          156,
          y + 31,
          26,
          hell,
          600
        );
      });
      x.fillStyle = tipp > 0.86 ? '#3f8f56' : '#24423a';
      x.fillRect(370, 200, 120, 44);
      text('Start', 430, 229, 20, hell, 600, 'center');
      text('Nullpunkt: Ecke am Anschlag', 22, 296, 14, matt);
    } else {
      [
        ['X', X],
        ['Y', Y],
        ['Z', Z],
      ].forEach(([n, v], i) => {
        text(n, 16, 66 + i * 38, 24, matt, 600);
        text(f(v), 46, 66 + i * 38, 26, hell, 600);
      });
      const q = w.wz && FBAHN.WZ[w.wz];
      text(q ? `T${String(q.nr).padStart(2, '0')} ${wer(w.wz)}` : 'kein Fräser', 16, 180, 16, hell);
      text(Math.round(w.rpm / 10) * 10 + ' U/min', 16, 204, 16, w.rpm > 60 ? hell : matt);
      x.fillStyle = '#27494b';
      x.fillRect(8, 222, 224, 26);
      text(s.text, 16, 240, 14, hell, 600);
      text((P.schritte[w.i + 1] || { text: 'Ende' }).text, 16, 266, 14, matt);
      // the board from above, the way that is done of this step, where the tool stands
      const k = min(230 / P.R.b, 262 / P.R.l),
        a = 376 - (P.R.b * k) / 2,
        b = 168 + (P.R.l * k) / 2;
      x.fillStyle = '#a98250';
      x.fillRect(a, b - P.R.l * k, P.R.b * k, P.R.l * k);
      if (s.art === 'bahn') {
        x.strokeStyle = '#eef6f5';
        x.lineWidth = 1.6;
        x.beginPath();
        let auf = true;
        for (let i = max(2, w.k - 260); i <= w.k; i++) {
          const e = s.P[i];
          if (!e[4]) {
            auf = true;
            continue;
          }
          const u = a + (P.R.b / 2 + e[1]) * k,
            v = b - (P.R.l / 2 - e[0]) * k;
          if (auf) x.moveTo(u, v);
          else x.lineTo(u, v);
          auf = false;
        }
        x.lineTo(a + X * k, b - Y * k);
        x.stroke();
      }
      x.fillStyle = '#d8503c';
      x.fillRect(a + X * k - 9, b - Y * k - 1, 18, 2);
      x.fillRect(a + X * k - 1, b - Y * k - 9, 2, 18);
      x.fillStyle = '#27494b';
      x.fillRect(16, 292, 480, 8);
      x.fillStyle = '#5fc97a';
      x.fillRect(16, 292, (480 * S.t) / P.t, 8);
    }
    Q.tex.needsUpdate = true;
  }
  // a small table on castors right of the machine (left stands the screen): the blank waits there, the finished board comes to lie there
  const WAG_HAND = [-0.86, 0.3],
    WAG = { x: WAG_HAND[0], y: WAG_HAND[1], z: M.TISCH.h };
  function wagen() {
    const o = FSTOFF.gruppe(M.beistell(), 'wagen');
    o.position.copy(ort(WAG.x, WAG.y, 0));
    return o;
  }
  // ---- the workpiece ----
  function brett(B) {
    S.B = B;
    S.prog = FBAHN.programm(B, { mass: S.mass, arm: !!S.arm });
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
  const cutter = s => N.werk[s.wz] || (N.werk[s.wz] = Object.assign({ art: s.wz }, FFELD.WERK[s.wz](S.B)));
  // ---------------------------------------------------------------- cutting from one second to the next ----------------------------------------------------------------
  const _a = [0, 0, 0],
    _b = [0, 0, 0];
  function schneide(t0, t1) {
    const L = S.prog.schritte;
    let vol = 0;
    for (const s of L) {
      if (s.art !== 'bahn' || s.messen || s.t0 + s.t <= t0 || s.t0 >= t1) continue;
      const Wz = cutter(s),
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
        // (travelling high over the board)
        if (P[2] > S.prog.R.h + 4 && Q[2] > S.prog.R.h + 4) continue;
        for (let k = 0; k < 3; k++) {
          _a[k] = P[k] + (Q[k] - P[k]) * a;
          _b[k] = P[k] + (Q[k] - P[k]) * b;
        }
        vol += S.feld.schnitt(s.seite, Wz, _a, _b);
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
      SP.weg();
    }
    schneide(S.t, t);
    S.t = t;
    S.fertig = t >= S.prog.t;
    zeichne();
    stelle(0);
    leiste();
    markDirty(true);
  }
  // ---------------------------------------------------------------- what lies under a place ----------------------------------------------------------------
  // (in the rig's frame) as high as a chip can tell: the board, the table, the floor beside the machine
  function boden(x, z) {
    const s = WO.s,
      y = -z;
    if (s && s.seite && N && N.liegt !== null) {
      const p = S.prog.platz[0],
        a = (y - p[1]) * 1000,
        b = (p[0] - x) * 1000,
        r = S.feld.R;
      if (abs(a) < r.l / 2 && abs(b) < r.b / 2) return Z0 + S.feld.hoehe(s.seite, a, b) / 1000;
    }
    return abs(x) < W.TAFEL.b / 2 && y > W.MAG.platte[1] && y < W.TAFEL.t / 2
      ? Z0
      : abs(x) < 0.45 && abs(y) < 0.46
        ? W.HB
        : 0;
  }
  // ---------------------------------------------------------------- hoses and cables ----------------------------------------------------------------
  let lage = '';
  function biege(w) {
    const key = [w.x, w.y, w.n, w.absaug].map(v => v.toFixed(4)).join();
    if (key === lage) return; // (nothing moved)
    lage = key;
    R.leitung.biege({ x: w.x, y: w.y, n: w.n, b: Z0 + w.absaug });
    for (const m of R.leit.children)
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
  }
  const _t = v3(),
    _n1 = v3(),
    _n2 = v3(),
    _c = v3(),
    _d = v3(),
    _q = new THREE.Quaternion();
  // ---------------------------------------------------------------- everything to its place ----------------------------------------------------------------
  const PV = v3(),
    PN = v3();
  function stelle(dt) {
    const P = S.prog,
      w = FBAHN.stelle(P, S.t, WO);
    // axes: the gantry along y, the slide along x, the z box with motor and changer as a whole; the shoe has a height of its own
    ort(0, w.y - W.VOR, 0, R.portal.position);
    ort(w.x, 0, 0, R.schlitten.position);
    ort(0, 0, w.n, R.pinole.position);
    ort(0, 0, Z0 + w.absaug, R.absaug.position);
    // clockwise seen from above, as every spindle; as fast as the eye still sees it turn
    S.drehw = (S.drehw || 0) - dt * min(91, w.rpm * 0.0065);
    R.dreh.rotation.y = S.drehw;
    for (const k of FBAHN.SLOT) {
      const o = WZG[k];
      if (!o) continue;
      const L = W.LAENGE[k];
      if (k === w.wz) {
        ort(w.x, w.y, w.n - L, o.position);
        o.rotation.y = S.drehw;
      } else {
        const i = W.NR[k] - 1;
        ort(W.MAG.x[i], W.MAG.y, W.GREIF - L, o.position);
        o.rotation.y = i * 0.9;
      }
    }
    biege(w);
    // the side clamps: the right one closes to the left (+x), the rear one to the front (+y)
    const auf = W.HUB * (1 - klemmt());
    ort(-auf, 0, 0, R.spann.spannX.position);
    ort(0, -auf, 0, R.spann.spannY.position);
    brettOrt(P, w);
    return w;
  }
  const nach = id => {
    const s = S.prog.schritte.find(q => q.id === id);
    return s ? clamp((S.t - s.t0) / s.t, 0, 1) : 0;
  };
  // 1: the clamps hold the board (first the right one – both share one hand)
  const klemmt = () =>
    glatt(nach('spannen-A') * 1.3) -
    glatt(nach('loesen-A') * 1.3) +
    glatt(nach('spannen-B') * 1.3) -
    glatt(nach('loesen-B') * 1.3);
  // the board: from the little table into the corner; out, over, into the same corner again; back to the little table, groove up. On the table its length lies
  // along x, in the machine along y (a quarter turn, th). It comes down a finger's breadth beside the stop and is pushed against it
  const VIERTEL = PI / 2;
  function brettOrt(P, w) {
    const o = N.o,
      m = S.feld.T / 2000,
      W0 = [WAG.x, WAG.y, WAG.z],
      A = [P.platz[0][0], P.platz[0][1], Z0],
      e = nach('einlegen'),
      d = nach('wenden'),
      f = nach('entnehmen');
    N.m.position.set(0, -m, 0);
    if (S.arm && mitArm(P, w, m)) return;
    // over, across, down (until 0.74), then against the stop
    const bogen = (a, b, t, h, vor) => {
        const u = glatt((t - 0.06) / 0.62),
          k = sin(PI * clamp((t - 0.02) / 0.74, 0, 1));
        return [
          a[0] + (b[0] - a[0]) * u,
          a[1] + (b[1] - a[1]) * u + vor * k,
          a[2] + (b[2] - a[2]) * u + h * max(0, k) ** 0.75,
        ];
      },
      schub = t => 0.022 * (1 - glatt((t - 0.8) / 0.12)) * glatt(t / 0.3),
      teil = (t, a, b) => glatt((t - a) / (b - a));
    let p,
      k = 0,
      th = VIERTEL;
    N.liegt = null;
    if (S.fertig) {
      // done: it lies there a breath, then it is held into the light – the groove first, then slowly over, so that one sees the edge below
      const u = S.schau,
        h = glatt((u - 0.7) / 1.4),
        r = max(0, u - 2.4) % 17,
        kipp = 0.42 - 1.62 * (glatt((r - 3.2) / 3.2) - glatt((r - 11) / 3.4));
      p = [WAG.x + 0.02 * h, WAG.y + 0.42 * h, WAG.z + 0.34 * h];
      k = kipp * h; // (the one who looks stands at −z: + turns the upper face to him, − lifts the front edge)
      th = h * 0.3 * sin(max(0, u - 1.4) * 0.32);
    } else if (f > 0) {
      p = bogen(A, W0, f, 0.22, 0.3);
      th = VIERTEL * (1 - teil(f, 0.16, 0.6));
      k = PI * (1 + teil(f, 0.24, 0.66));
    } else if (d > 0) {
      // out to the front, across before one's chest, over, back into the corner
      p = bogen(A, A, d, 0.27, 0.34);
      p[0] -= schub(d) * (d > 0.5 ? 1 : 0);
      p[1] -= schub(d) * (d > 0.5 ? 1 : 0);
      th = VIERTEL * (1 - teil(d, 0.08, 0.28) + teil(d, 0.54, 0.72));
      k = PI * teil(d, 0.26, 0.56);
      if (d >= 0.76) N.liegt = 1;
    } else {
      p = bogen(W0, A, e, 0.2, 0.3);
      p[0] -= schub(e);
      p[1] -= schub(e);
      th = VIERTEL * teil(e, 0.14, 0.6);
      if (e >= 0.76) N.liegt = 0;
    }
    ort(p[0], p[1], p[2] + m, o.position);
    o.rotation.set(-k, th, 0, 'YXZ');
    S.traegt = !S.fertig && ((e > 0 && e < 1) || (d > 0 && d < 1) || (f > 0 && f < 1));
  }
  // where arm and magazine serve the router the board hangs in its clamp (gg_fertigung_arm.js)
  function mitArm(P, w, m) {
    const s = w.s,
      o = N.o,
      u = s.t ? (S.t - s.t0) / s.t : 0,
      im = GGFARM.stelle(S.fertig ? '' : s.id, u);
    S.traegt = false;
    if (im) {
      N.liegt = null;
      ort(im.c[0], im.c[1], im.c[2], o.position);
      if (im.q) o.quaternion.copy(im.q);
      else o.rotation.set(-im.roll, im.th, 0, 'YXZ');
      return true;
    }
    if (s.id === 'einlegen' && GGFARM.hat('einlegen', u) < 0 && GGFARM.stapel) {
      const q = GGFARM.stapel();
      N.liegt = null;
      ort(q.c[0], q.c[1], q.c[2], o.position);
      o.rotation.set(0, q.th, 0, 'YXZ');
      return true;
    }
    return false;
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
  // the view for what happens just now. x > 0 lies to the left of the one who stands before the machine: there stands the screen, the hose hangs right of the tool
  function soll() {
    const w = WO,
      s = w.s,
      p = S.prog.platz[0],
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
        s.art === 'wechsel'
          ? 'rechen'
          : s.art === 'bahn'
            ? 'nah'
            : S.arm
              ? 'zelle'
              : s.art === 'start'
                ? 'start'
                : s.art === 'mensch'
                  ? 'traegt'
                  : s.art === 'eingeben'
                    ? 'schirm'
                    : 'person';
    S.blick = art;
    if (art === 'ganz') {
      ort(0, 0, 0.92, K.sz);
      K.sp.copy(frei());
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
      ort(b.x * 0.95, y - 0.05, b.y - 0.02, K.sz);
      ort(b.x * 0.74, max(0.66, y + 0.56), max(1.4, b.y + 0.47), K.sp);
      K.fov = 56;
    } else if (art === 'zelle') {
      // arm, magazine and router in one picture
      const a = 0.16 * sin(S.uhr * 0.13);
      ort(-0.5, 0.5, 0.95, K.sz);
      ort(1.25 - a, 2.5, 1.9, K.sp);
      K.fov = 46;
    } else if (art === 'start') {
      // the whole machine while its axes look for their zero
      ort(0.06, -0.02, 0.98, K.sz);
      ort(-0.62 + 0.12 * sin(S.uhr * 0.2), 1.22, 1.5, K.sp);
      K.fov = 46;
    } else if (art === 'person') {
      ort(p[0] * 0.6, p[1] + 0.02, Z0 + 0.03, K.sz);
      ort(-0.06, 0.98, 1.5, K.sp);
      K.fov = 48;
    } else if (art === 'schirm') {
      // before the screen: what one types in stands there
      const q = SCHIRM.c;
      ort(q[0] - 0.02, q[1] - 0.05, q[2] - 0.05, K.sz);
      ort(q[0] - 0.36, q[1] + 0.5, q[2] + 0.17, K.sp);
      K.fov = 42;
    } else if (art === 'rechen') {
      // over the board to the magazine: the changer comes down on its block, the sensor stands at the right
      const x = clamp(w.x, -0.2, 0.2);
      ort(x * 0.9, W.MAG.y + 0.02, Z0 + 0.055, K.sz);
      ort(x * 0.7 + 0.16, W.MAG.y + 0.56, Z0 + 0.27, K.sp);
      K.fov = 40;
    } else {
      // near the cutter: more on the tool than on the board, from the front and above, between the screen and the hose; for the edges lower
      const tief = /kante|schweizer|tasten/.test(s.id || ''),
        x = p[0] + (w.x - p[0]) * 0.72,
        y = p[1] + (w.y - p[1]) * 0.72,
        // (along the right edge one stands further to the right: there one sees the bevel grow)
        a = 0.02 + 0.24 * sin(S.uhr * 0.07) - (tief ? 0.42 * glatt((p[0] - w.x) / (S.prog.R.b / 2000)) : 0),
        r = 0.5 + S.prog.R.l * 0.0001;
      ort(x - 0.01, y + 0.015, Z0 + 0.035, K.sz);
      ort(min(0.3, x + sin(a) * r), y + cos(a) * r, Z0 + (tief ? 0.24 : 0.33), K.sp);
      K.fov = 42;
    }
  }
  // the whole machine: from where nothing stands between (asked again when it is shown anew)
  let FREI = null;
  const _ray = new THREE.Raycaster();
  function frei() {
    if (FREI) return FREI;
    const L = [],
      mitte = R.G.localToWorld(ort(0, 0, 0.95, v3())),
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
      [-24, 2.0, 1.7],
      [-6, 2.0, 1.75],
      [-46, 2.0, 1.72],
      [14, 2.0, 1.8],
      [38, 2.0, 1.8],
      [-20, 1.65, 1.65],
      [6, 1.65, 1.7],
      [-78, 1.95, 1.8],
      [60, 1.95, 1.9],
      [-10, 1.4, 2.05],
    ]) {
      const p = R.G.localToWorld(ort(sin((w * PI) / 180) * r, cos((w * PI) / 180) * r, h, v3()));
      let zu = 0;
      for (const [x, y, z] of [
        [0, 0.1, 0.9],
        [-0.3, 0.4, 0.88],
        [0.3, 0.4, 0.88],
        [0, 0.45, 0.45],
        [0, -0.25, 1.25],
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
  // while a board is carried and the view is that of the one who stands there: both hands under its edges left and right, open, the thumbs up along the edge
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
      b = S.prog.R.b / 2000,
      m = S.feld.T / 2000;
    // before it is lifted and after it is laid down the hands come and go from the side
    const weg = 0.16 * (1 - glatt((u - 0.03) / 0.05)) + 0.16 * glatt((u - 0.93) / 0.05);
    N.o.getWorldQuaternion(_q);
    const re = _n2.set(1, 0, 0).applyQuaternion(cam.quaternion),
      // where the board's outline ends to the left and to the right of the one who looks, however it is turned
      kx = abs(_n1.set(1, 0, 0).applyQuaternion(_q).dot(re)),
      kz = abs(_n1.set(0, 0, 1).applyQuaternion(_q).dot(re)),
      ky = abs(_n1.set(0, 1, 0).applyQuaternion(_q).dot(re)),
      weit = min(l / max(kx, 0.01), b / max(kz, 0.01), kx + kz < 0.3 ? m / max(ky, 0.01) : 9);
    for (const [h, sd] of [
      [HR, 1],
      [HL, -1],
    ]) {
      h.p.set(0, 0, 0);
      N.o.localToWorld(h.p);
      h.p.addScaledVector(re, sd * (weit + 0.004 + weg));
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
  // two of the lamps the game has anyway: the band under the beam and one over one's shoulder while it works, both over the finished board at the end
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
        } else if (i) ort(-0.3, (WO.y || 0) + 0.6, 1.55, _c);
        else ort(0.12, (WO.y || 0) - W.VOR + 0.09, Z0 + W.DURCHLASS - 0.01, _c);
        l.position.copy(R.G.localToWorld(_c));
        l.distance = ende ? 4 : 3.2;
        l.decay = 1.7;
        l.color.setHex(ende && i ? 0xffe2b8 : 0xfff3e0);
        l.intensity = ende ? (i ? 1.5 : 1.9) : i ? 1.7 : 0.6;
      });
    },
    off: () => markDirty(true),
  });
  // ---------------------------------------------------------------- a frame ----------------------------------------------------------------
  S.uhr = 0;
  let schatten = 0,
    vorSchritt = null,
    vorMarke = '',
    volRate = 0,
    spanRest = 0;
  // how many times faster than in the shop: hands and a change of tools never so fast that one cannot follow
  function tempoVon(s) {
    const mind =
      s.art === 'mensch'
        ? S.arm
          ? 7
          : 2.6
        : s.hand
          ? 1.5
          : s.art === 'wechsel'
            ? S.tempo > 20
              ? 1.8
              : 3.4
            : s.art === 'start'
              ? 3
              : s.P
                ? 0
                : 0.8;
    return mind ? min(S.tempo, max(1, s.t / mind)) : S.tempo;
  }
  function schritt(dt) {
    if (!S.an) return;
    S.uhr += dt;
    if (!N.bild.fertig) N.bild.tu(7);
    const t0 = performance.now(),
      P = S.prog;
    let vol = 0,
      f = 0;
    S.schau = S.fertig ? S.schau + dt : 0;
    if (S.lauf && !S.fertig) {
      f = tempoVon(WO.s || P.schritte[0]);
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
      spanRest += min(9, vol / 26);
      const n = floor(spanRest);
      spanRest -= n;
      // (over the face the bristles hold nearly all of them; at an edge they hang half in the air)
      if (n) SP.streue(n, w.x, Z0 + w.z, -w.y, w.wz, w.wz === 'plan' ? 0.07 : w.wz === 'kehl' ? 0.03 : 0.3);
    }
    SP.lauf(min(dt, 0.05), sog(w), boden);
    if (s !== vorSchritt) {
      ereignis(s);
      vorSchritt = s;
      leiste();
    }
    marke(w, f, dt);
    ton(w, vol, dt);
    maleSchirm(w);
    fahre(min(dt, 0.1));
    kamera();
    haende(dt);
    if (S.uhr - (S.uiT || 0) > 0.12) leiste();
    schatten -= dt;
    if (schatten <= 0) {
      // (the whole garden throws its shadows anew: three times a second is enough for a gantry that goes 5 cm a second)
      schatten = 0.3;
      markDirty(true);
    } else markDirty();
    const ms = performance.now() - t0;
    S.ms += (ms - S.ms) * 0.1;
    S.msMax = max(S.msMax, ms);
  }
  // where the chips are drawn to: the stub on the shoe; the extraction runs with the motor
  const SOG = [0, 0, 0];
  function sog(w) {
    SOG[0] = w.x + W.DUESE[0];
    SOG[1] = Z0 + w.absaug + 0.05;
    SOG[2] = -(w.y + W.DUESE[1]);
    return w.rpm > 400 ? SOG : null;
  }
  // ---------------------------------------------------------------- sound ----------------------------------------------------------------
  // the air lets a holder go, grips it, lifts the shoe; the tip touches the sensor. What is taken from the tank the compressor fills up again
  const KLANG = { heb: ['luft', 0.5], los: ['zisch', 0.9], fest: ['klack', 0.9], senk: ['luft', 0.35] };
  function marke(w, f, dt) {
    const m = w.luft ? w.s.P[min(w.k + 1, w.s.P.length - 1)][5] : w.tast ? 'tast' : '';
    if (m !== vorMarke) {
      vorMarke = m;
      if (m && S.lauf) {
        const k = KLANG[m] || ['tick', 0.6];
        FTON.klang(k[0], k[1]);
        if (m !== 'tast') S.druck -= 0.055;
      }
    }
    if (!f) return;
    // sealing air keeps the dust out of the changer while the motor runs
    if (w.rpm > 400) S.druck -= dt * f * 0.0007;
    if (S.druck < 0.7) S.pumpt = true;
    if (S.pumpt) {
      S.druck += dt * max(f * 0.012, 0.05);
      if (S.druck >= 1) {
        S.druck = 1;
        S.pumpt = false;
        FTON.klang('ablass', 0.5);
      }
    }
  }
  function ton(w, vol, dt) {
    if (!S.lauf && !FTON.S.an) return;
    const s = w.s,
      q = FBAHN.WZ[w.wz],
      dreht = S.lauf && w.rpm > 60;
    FTON.lauf({
      an: dreht,
      rpm: S.lauf ? w.rpm : 0,
      schneiden: q ? q.schneiden : 2,
      last: dreht && vol > 0 ? clamp(0.3 + vol / max(1e-3, dt) / max(1, S.tempo) / 1500, 0, 1) : 0,
      v: S.lauf && s.P ? (s.art === 'bahn' && w.cut ? 1500 : 3600) : 0,
      sauger: S.lauf && w.rpm > 400,
      pumpe: S.lauf && S.pumpt,
      nah: S.lauf ? 0.9 : 0,
    });
  }
  function ereignis(s) {
    if (!S.lauf) return;
    if (s.art === 'spannen' || s.art === 'loesen') FTON.klang(s.arm ? 'luft' : 'ratsche', 0.7);
    // what lies on the table goes into the vacuum before the board is turned
    if (s.id === 'wenden' || s.id === 'entnehmen') SP.weg([-0.36, 0.36, Z0 - 0.02, Z0 + 0.2, -0.47, 0.47]);
    if (s.art === 'mensch') FTON.klang('holz', 0.8);
  }
  // ---------------------------------------------------------------- what it does just now, in plain words ----------------------------------------------------------------
  const ZWOELF = [
    '',
    'erste',
    'zweite',
    'dritte',
    'vierte',
    'fünfte',
    'sechste',
    'siebte',
    'achte',
    'neunte',
    'zehnte',
    'elfte',
    'zwölfte',
  ];
  const wer = k => (k === 'fase' && FBRETT.schraeg(S.B) !== 45 ? 'Winkelfräser' : FBAHN.WZ[k].name);
  function tut(w) {
    const s = w.s,
      P = s.P,
      q = P && P[min(w.k + 1, P.length - 1)];
    if (s.tun) return s.tun;
    if (s.art === 'start')
      return w.k < 4 ? 'Erst z ganz nach oben' : w.k < 8 ? 'dann x nach links' : 'dann y ganz nach hinten';
    if (s.art === 'heim') return w.rpm > 200 ? 'Der Motor läuft aus' : 'Gleich ist der Tisch frei';
    if (s.art === 'wechsel') {
      const an = m => P.findIndex(e => e[5] === m),
        i = w.k + 1,
        nr = FBAHN.WZ[s.wz].nr;
      if (q[5] === 'heb') return 'Druckluft hebt die Absaugung';
      if (q[5] === 'los') return 'Druckluft öffnet: Der Halter ist frei';
      if (q[5] === 'fest') return 'Druckluft weg: Der Halter sitzt fest';
      if (q[5] === 'senk') return 'Die Absaugung senkt sich';
      if (w.rpm > 200) return 'Der Motor läuft aus';
      if (s.alt && i < an('los')) return `${wer(s.alt)} zurück auf Platz ${FBAHN.WZ[s.alt].nr}`;
      if (i < an('fest')) return `Weiter zu Platz ${nr}: ${wer(s.wz)}`;
      return s.wz === 'taster' ? 'Der Taster kommt mit' : 'Der Sensor misst, wie weit der Fräser herausschaut';
    }
    if (s.messen) {
      const n = P.slice(0, w.k + 2).filter((e, i) => e[5] === 'tast' && e[3] > 100).length;
      return `Die Kugel tastet ${['', 'vorn', 'links', 'rechts', 'hinten', 'oben'][n] || 'vorn'} an`;
    }
    if (s.art === 'bahn') {
      if (w.rpm < s.rpm * 0.97 && !w.cut) return 'Der Motor läuft hoch';
      if (s.runden) {
        const n = max(1, s.runden.filter(i => i <= w.k + 1).length),
          alle = s.runden.length;
        return s.wz === 'plan'
          ? `${s.zuege > 1 ? (n <= alle / s.zuege ? 'Grob' : 'Fein') + ', ' : ''}Bahn ${((n - 1) % (alle / s.zuege)) + 1} von ${alle / s.zuege}`
          : alle > 1
            ? `${(ZWOELF[n] || n + '.').replace(/^./, c => c.toUpperCase())} Runde von ${alle}`
            : 'Einmal rundum';
      }
    }
    return '';
  }
  const technik = s => {
    const q = FBAHN.WZ[s.wz];
    return s.art === 'bahn' && !s.messen
      ? `${wer(s.wz)} ${s.wz === 'kehl' ? 'R ' + S.B.rr : s.wz === 'fase' ? FBRETT.schraeg(S.B) + '°' : q.mass}, ${q.rpm.toLocaleString('de-DE')} je min, ${(q.vf / 1000).toFixed(1).replace('.', ',')} m/min`
      : '';
  };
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
      <div class="ggf-was"><b></b><small></small><i></i></div>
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
      SP.weg();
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
  const FARB = { bahn: 'b', wechsel: 'w' };
  function leiste(alles) {
    if (!S.an || !EL) return;
    S.uiT = S.uhr;
    const P = S.prog,
      s = (WO.s && P.schritte[WO.i]) || P.schritte[0],
      setz = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      };
    if (!S.prog.id0 || EL.dataset.prog !== S.prog.id0) {
      S.prog.id0 = EL.dataset.prog = String(Date.now() + random());
      EL.querySelector('.ggf-teile').innerHTML = P.schritte
        .map(
          x =>
            `<span class="${x.hand ? 'm' : FARB[x.art] || 'k'}" style="width:${((x.t / P.t) * 100).toFixed(3)}%" title="${x.text}"></span>`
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
      S.fertig ? 'Danach schleifen, wässern, ölen' : tut(WO.s ? WO : { s, k: 0, rpm: 0 })
    );
    setz(EL.querySelector('.ggf-was i'), S.fertig ? '' : technik(s));
    EL.querySelector('.ggf-was').classList.toggle('hand', !S.fertig && !!s.hand);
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
    S.mass = o.mass === 'taster' ? 'taster' : 'tippen';
    S.druck = 1;
    S.pumpt = false;
    if (R) FSTOFF.frei(R.G);
    N = null;
    WZG = {};
    const wer = o.arm === false ? null : GGFARM.da(id, B);
    S.arm = !!wer;
    [WAG.x, WAG.y] = wer ? wer.tisch : WAG_HAND;
    const G = bau(B);
    G.position.copy(L.group.position);
    G.quaternion.copy(L.group.quaternion);
    G.translateZ(-(M.VERSATZ || 0));
    scene.add(G);
    G.updateMatrixWorld(true);
    if (wer) {
      const m = S.feld.T / 2000,
        [a] = S.prog.platz;
      GGFARM.baue(G, wer, {
        A: [a[0], a[1], Z0 + m],
        B: [a[0], a[1], Z0 + m],
        T: [WAG.x, WAG.y, WAG.z + m],
        m,
        l: S.prog.R.l / 1000,
        b: S.prog.R.b / 1000,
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
    g.position.z = -(M.VERSATZ || 0);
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
      SP.m.dispose();
      SP = null;
      R.schirm.tex.dispose();
      R.schirm.m.material.dispose();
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
    get SP() {
      return SP;
    },
    tut: () => tut(WO),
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
