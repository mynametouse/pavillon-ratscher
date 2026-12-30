// ===================== natur-fertigung 8: the router at work (GGFRAESE) =====================
// Falko, 23.12.2026: „… diese eine Fräse …, die bei Einlegen von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt“.
// The planned machine (type fert-fraese) comes alive where it stands: its still picture steps aside for the one with moving parts, hands lay a blank into the
// corner of the stop, type in its measures, and the program of fert/fert_bahn.js runs move by move: gantry, slide and z box travel, the changer takes its
// tools from the magazine with compressed air, the shoe of the extraction floats on the wood. The board is a sheet of heights that every tool really cuts into
// (fert/fert_feld.js). Time runs as in the shop, ten or sixty times as fast. One strip below tells what happens and what one's own hands have to do.
// V39: a man works at it (gg/gg_fs_fraese.js): the board is where he carries it, the clamps close as he turns them, one sees him at it. „Augen“ shows it as he sees it, with
// one's own hands, as before.
//   GGFRAESE.zeig(id, { B, tempo, mass, film })   shows machine `id` of the draft with board B (mass: 'tippen' | 'taster'); film: true – a chapter of a longer film: it runs by
//                                     itself in 60 to 80 seconds, his hands as fast as hands are, the cutter in a time lapse, then it goes on (danach)       .zu()   everything back
//   GGFRAESE.springe(t)               to a second of the program              .lauf(bool)   .tempo(1 | 10 | 60)   .kamera('auto' | 'augen' | 'schnitt' | 'ganz' | 'hand')
//   GGFRAESE.S                        { an, t, prog, feld, spaene … } (tests)             .schritt(dt)
import * as THREE from 'three';
import { $, cam, scene, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MOTION, warmUp } from '../render/render.js';
import { CAMSET } from '../game/camera.js';
import { GB3D } from '../gbau/gb_3d.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { FMASS } from '../fert/fert_mass.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FBAHN } from '../fert/fert_bahn.js';
import { FBLICK } from '../fert/fert_blick.js';
import { FWORT } from '../fert/fert_wort.js';
import { FFELD } from '../fert/fert_feld.js';
import { FRAND } from '../fert/fert_rand.js';
import { FFRAESE } from '../fert/fert_mod_fraese.js';
import { FTEILE } from '../fert/fert_mod_fraese_teile.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FLEIT } from '../fert/fert_leitung.js';
import { FSPAENE } from '../fert/fert_spaene.js';
import { FTON } from '../fert/fert_ton.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { GGFARM } from './gg_fertigung_arm.js';
import { GGFHAND } from './gg_fertigung_haende.js';
import { GGFSCHIRM } from './gg_fertigung_schirm.js';
import { GGFSFRAESE } from './gg_fs_fraese.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGFSCHUTZ } from './gg_fertigung_schutz.js';
import { GGFHALLE } from './gg_fertigung_halle.js';
// one picture dissolves into the next where the page can do that (natur-erleben), else the change is at once
export const FBLENDE = fn =>
  window.BLENDE && window.BLENDE.ueber
    ? window.BLENDE.ueber(fn, { kind: 'motion', min: 0.05, max: 0.6, ms: 650 })
    : fn();
export const GGFRAESE = (() => {
  const { min, max, sin, cos, PI, abs, floor, random, atan2 } = Math,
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
    rand: true, // V28: it trims the sides itself; false: that was done on the table saw before
    kam: 'auto',
    schnitte: 0,
    ms: 0,
    msMax: 0,
    fertig: false,
    schau: 0, // seconds since the board is done: it is shown from above, then turned over
    druck: 1, // what is left in the compressor's tank
    pumpt: false,
    film: false, // V39: a chapter of a longer film
    raffer: 0, // so many times faster than in the shop just now, where nobody's hands are in it
  };
  const M = FFRAESE,
    W = FMASS,
    Z0 = W.Z0;
  let R = null, // the rig: groups by part
    WO = {}, // where everything is now (FBAHN.stelle)
    WZG = {}, // the tools as groups
    SP = null, // the chips
    N = null, // the blank's net
    MS = null; // the one who works there (GGFSFRAESE.neu)
  // V52: his other work meanwhile. an: there is some; fuer: the step his way was looked up for; dort: he is over there now; platz: where; s: what he does; sicht: the picture shows him
  const NB = { an: false, fuer: '', dort: false, platz: null, s: null, sicht: false, war: false };
  // the workshop round it, when it is a chapter of the film of one board
  const halle = () => (window.GGFBLOCK && window.GGFBLOCK.S.ruht && window.GGFBLOCK.S.halle) || null;
  // is he to be seen? (his figure is loaded, one does not look through his eyes)
  const mensch = () => S.kam !== 'augen' && GGFZWEI.da();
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
    const r = S.rand ? FBRETT.roh(B) : B,
      q = M.klemmen(r.l, r.b),
      o = new THREE.Group();
    g.spann = {};
    for (const t of ['spann', 'spannX', 'spannY']) o.add((g.spann[t] = FSTOFF.gruppe(q.netze, t)));
    const p = FBAHN.platz(B, r)[0];
    ort(p[0], p[1], Z0, o.position);
    G.add(o);
    // the cams one turns with the key: right, then behind
    g.nocken = q.nocken && [q.nocken.x[0], q.nocken.y[0]].map(e => [p[0] + e[0], p[1] + e[1], Z0 + 0.012]);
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
    g.schirm = GGFSCHIRM.neu();
    G.add(g.wagen, g.schirm.m);
    g.zeug = GGFSFRAESE.teile(G);
    R = g;
    lage = '';
    brett(B);
    if (SP) SP.m.dispose();
    SP = FSPAENE.neu(hell(B));
    G.add(SP.m);
    S.msBau = Math.round(performance.now() - t0);
    return G;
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
  // (smoked it is only after the sanding: here the oak is still light)
  const hell = B => (B.holz === 'raeucher' ? Object.assign({}, B, { holz: 'eiche' }) : B);
  function brett(B) {
    S.B = B;
    S.prog = FBAHN.programm(B, { mass: S.mass, arm: !!S.arm, rand: S.rand });
    MS = GGFSFRAESE.neu(S.prog, { arm: !!S.arm, tisch: [WAG.x, WAG.y, WAG.z] });
    S.feld = FFELD.neu(B);
    S.saum = FRAND.neu(B, S.prog.R); // what stands over all round until it is trimmed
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
      bild = FSTOFF.maserung(hell(B)),
      m = new THREE.Mesh(g, FSTOFF.holz(bild.tex));
    for (const k of ['position', 'normal', 'color']) g.attributes[k].setUsage(THREE.DynamicDrawUsage);
    m.name = 'fert:brett';
    m.castShadow = m.receiveShadow = true;
    m.userData.noMerge = true;
    // turned about its long axis: that goes through the middle of its thickness
    const o = new THREE.Group();
    o.add(m);
    R.G.add(o);
    N = { m, g, o, bild, werk: {}, saum: null };
    // what a hand can go round (gg/gg_hand.js): its length, its breadth, its thickness
    o.userData.ghBox = {
      c: v3(0, 0, 0),
      a: [v3(1, 0, 0), v3(0, 0, 1), v3(0, 1, 0)],
      h: [S.prog.R.l / 2000, S.prog.R.b / 2000, S.feld.T / 2000],
    };
    if (S.saum) {
      const q = (N.saum = new THREE.Mesh(FSTOFF.geo(S.saum.netz()), m.material));
      for (const k of ['position', 'normal', 'color']) q.geometry.attributes[k].setUsage(THREE.DynamicDrawUsage);
      q.name = 'fert:saum';
      q.castShadow = q.receiveShadow = true;
      q.userData.noMerge = true;
      m.add(q);
    }
  }
  const cutter = s =>
    s.wz === 'kontur' ? null : N.werk[s.wz] || (N.werk[s.wz] = Object.assign({ art: s.wz }, FFELD.WERK[s.wz](S.B)));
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
        if (S.saum && (s.wz === 'plan' || s.wz === 'kontur'))
          vol += S.saum.schnitt(s.seite, s.wz, _a, _b, FBAHN.WZ[s.wz].r);
        if (s.wz !== 'kontur') vol += S.feld.schnitt(s.seite, Wz, _a, _b);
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
    saumNeu(S.saum && S.saum.frisch());
    return n;
  }
  const saumNeu = ja => {
    if (ja) for (const k of ['position', 'normal', 'color']) N.saum.geometry.attributes[k].needsUpdate = true;
  };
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
      if (S.saum) {
        const w = FRAND.neu(S.B, S.prog.R),
          a = N.saum.geometry.attributes;
        w.weiter({ pos: a.position.array, nor: a.normal.array, col: a.color.array });
        S.saum = w;
        saumNeu(true);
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
      const p = S.prog.platz[s.platz || 0],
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
  const _c = v3(),
    _d = v3();
  // ---------------------------------------------------------------- everything to its place ----------------------------------------------------------------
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
    // for the look at the cut the shoe is taken away, with it its hose
    const ohne = S.blick === 'schnitt';
    if (R.absaug.visible === ohne) {
      R.absaug.visible = !ohne;
      for (const m of R.leit.children) m.visible = !ohne || /matt$/.test(m.name);
    }
    // the one who works there: the board in his hands, the key, the nozzle, the clamps he turns
    MS.w = w;
    GGFSFRAESE.stelle(MS, S.t, S.fertig ? S.schau : -1, N.o);
    R.zeug.stelle(MS);
    // the side clamps: the right ones close to the left (+x), the rear ones to the front (+y)
    // (turned over it is trimmed where they hold it: they close a hair further)
    const zwei = (i, v) => (nach('wenden') > 0.5 ? klemmt(i) * v * 0.002 : 0);
    ort(-W.HUB * (1 - klemmt(0)) + zwei(0, P.R.rb), 0, 0, R.spann.spannX.position);
    ort(0, -W.HUB * (1 - klemmt(1)) + zwei(1, P.R.rl), 0, R.spann.spannY.position);
    brettOrt(P, w);
    return w;
  }
  const nach = id => {
    const s = S.prog.schritte.find(q => q.id === id);
    return s ? clamp((S.t - s.t0) / s.t, 0, 1) : 0;
  };
  // 1: the clamps hold the board. Hands turn the right ones first (i 0), then the rear ones (1), compressed air moves all of them at once
  const klemmt = i => {
    if (!S.arm) return MS.zu[i];
    const t = n => glatt(n * 1.3);
    return t(nach('spannen-A')) - t(nach('loesen-A')) + t(nach('spannen-B')) - t(nach('loesen-B'));
  };
  // which cam is turned just now: its place, how far this one is through
  function griff() {
    const s = WO.s;
    if (!s || !s.hand || (s.art !== 'spannen' && s.art !== 'loesen')) return null;
    return GGFSFRAESE.nocke(MS);
  }
  // the board is where he carries it (gg_fs_fraese.js), or in the arm's yoke
  function brettOrt(P, w) {
    const o = N.o,
      m = S.feld.T / 2000,
      b = MS.b0;
    N.m.position.set(0, -m, 0);
    if (S.arm && mitArm(P, w, m)) return;
    N.liegt = b.liegt;
    ort(b.p[0], b.p[1], b.p[2], o.position);
    o.quaternion.copy(b.q);
    S.traegt = !S.fertig && !!MS.traegt;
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
  // the view for what happens just now (fert/fert_blick.js), or one's own
  function soll() {
    const w = WO,
      b = N.o.position;
    let art = S.kam;
    if (art === 'hand') {
      if (S.fertig) K.sz.copy(b);
      else ort(0, 0.02, Z0 + 0.06, K.sz);
      K.sz.y += K.dz || 0;
      K.sp
        .set(-sin(K.az) * cos(K.el), sin(K.el), -cos(K.az) * cos(K.el))
        .multiplyScalar(K.r)
        .add(K.sz);
      return;
    }
    // V52: from above over the whole workshop, between the machine and the one who works beside it
    if (art === 'oben' && halle()) {
      const H = halle(),
        o = H.plan.ort.fraese || { x: 0, y: 0 },
        p = NB.dort && NB.platz ? muehle(NB.platz) : [o.x, o.y],
        [e, z, f] = GGFHALLE.oben(H, cam.aspect, [(o.x + p[0]) / 2, (o.y + p[1]) / 2]);
      S.blick = art;
      R.G.worldToLocal(H.G.localToWorld(ort(e[0], e[1], e[2], K.sp)));
      R.G.worldToLocal(H.G.localToWorld(ort(z[0], z[1], z[2], K.sz)));
      K.fov = f;
      return;
    }
    if (art === 'ganz' && !mensch()) {
      S.blick = art;
      ort(0, 0, 0.92, K.sz);
      K.sp.copy(frei());
      K.fov = 40;
      return;
    }
    // him at his work, wherever there is something of it to see
    const er = mensch() && (art === 'ganz' ? art : GGFSFRAESE.blick(MS));
    if (er) {
      const [p, z, fov] = sicht(er);
      S.blick = art === 'ganz' ? art : 'er:' + er;
      ort(p[0] + 0.03 * sin(S.uhr * 0.23), p[1], p[2] + 0.015 * sin(S.uhr * 0.31), K.sp);
      ort(z[0], z[1], z[2], K.sz);
      // (held upright a phone is narrow: he and the machine beside each other want so and so much)
      const eng = 1.3 / max(0.4, cam.aspect || 1.6);
      K.fov = eng > 1 ? min(82, (atan2(Math.tan((fov * PI) / 360) * eng, 1) * 360) / PI) : fov;
      return;
    }
    const folgt = FBLICK.art(w.s, { arm: S.arm, fertig: S.fertig });
    art = art === 'schnitt' && folgt === 'nah' && !w.s.messen ? art : folgt;
    S.blick = art;
    const g = griff(),
      q = FBLICK.auge(art, w, S.prog, {
        uhr: S.uhr,
        brett: [b.x, -b.z, b.y],
        tisch: [WAG.x, WAG.y, WAG.z],
        nocke: g && g.p,
      });
    ort(...q.p, K.sp);
    ort(...q.z, K.sz);
    K.fov = q.fov;
  }
  // the whole machine: from where nothing stands between (asked again when it is shown anew)
  let FREI = null,
    SICHT = {}, // the same for the views of him
    WAND = null; // what stands round the machine
  const _ray = new THREE.Raycaster();
  function wand() {
    if (WAND) return WAND;
    const L = (WAND = []),
      mitte = R.G.localToWorld(ort(0, 0, 0.95, v3())),
      kugel = new THREE.Sphere();
    scene.traverseVisible(m => {
      if (!m.isMesh || !m.geometry || m.isSkinnedMesh || m.isInstancedMesh) return;
      for (let q = m; q; q = q.parent) if (q === R.G || /^bautrupp /.test(q.name)) return;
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
    return L;
  }
  // how many of these places one does not see from p (all in the machine's frame)
  function verdeckt(p, L) {
    const von = R.G.localToWorld(ort(...p, v3()));
    let zu = 0;
    for (const z of L) {
      const d = R.G.localToWorld(ort(...z, v3())).sub(von),
        l = d.length();
      _ray.set(von, d.normalize());
      _ray.near = 0.02;
      _ray.far = l - 0.15;
      if (_ray.intersectObjects(wand(), false).length) zu++;
    }
    return zu;
  }
  function frei() {
    if (FREI) return FREI;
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
      const p = [sin((w * PI) / 180) * r, cos((w * PI) / 180) * r, h],
        zu = verdeckt(p, [
          [0, 0.1, 0.9],
          [-0.3, 0.4, 0.88],
          [0.3, 0.4, 0.88],
          [0, 0.45, 0.45],
          [0, -0.25, 1.25],
        ]);
      if (!best || zu < best.zu) best = { zu, p: ort(...p) };
      if (!zu) break;
    }
    S.verdeckt = best.zu;
    return (FREI = best.p);
  }
  // how much stands right before the lens (a post of the workshop): of rays a good metre long to both sides of the picture
  function davor([p, z, fov]) {
    const von = R.G.localToWorld(ort(...p, v3())),
      vor = R.G.localToWorld(ort(...z, v3()))
        .sub(von)
        .normalize(),
      quer = v3()
        .crossVectors(vor, v3(0, 1, 0))
        .normalize(),
      weit = Math.tan((fov * PI) / 360) * max(1, cam.aspect || 1.6);
    let n = 0;
    for (const k of [-0.9, -0.6, -0.35, 0.35, 0.6, 0.9]) {
      _ray.set(
        von,
        vor
          .clone()
          .addScaledVector(quer, k * weit)
          .normalize()
      );
      _ray.near = 0.02;
      _ray.far = 1.3;
      if (_ray.intersectObjects(wand(), false).length) n++;
    }
    return n;
  }
  // of the views of him the first one with nothing between: to what one looks at, a hand's breadth beside it, his head
  function sicht(name) {
    if (SICHT[name]) return SICHT[name];
    let best = null;
    for (const q of GGFSFRAESE.BLICKE[name]) {
      const z = q[1],
        zu = verdeckt(q[0], [z, [z[0] - 0.25, z[1], z[2] - 0.05], [z[0] + 0.2, z[1], z[2]], [z[0], z[1] + 0.3, 1.55]]),
        n = zu + 0.3 * davor(q);
      if (!best || n < best.n) best = { zu, n, q };
      if (!n) break;
    }
    if (name === 'ganz') S.verdeckt = best.zu;
    return (SICHT[name] = best.q);
  }
  function kamera() {
    if (!S.an || !R) return false;
    if (NB.war) return window.GGFBLOCK.nebenKamera(0);
    cam.position.copy(K.pos);
    R.G.localToWorld(cam.position);
    _c.copy(K.ziel);
    R.G.localToWorld(_c);
    // (V52: from above no crown hangs before it)
    if (S.kam === 'oben' && window.GGFBLOCK) window.GGFBLOCK.lichte(cam.position, _c);
    else if (BAUMLICHT.AST.value) BAUMLICHT.BLICK.value.w = BAUMLICHT.AST.value = 0;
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
  // V52: which cuts one looks at from near, during which at the one who works beside it
  const IHN = /^(kontur-A|kante-A|planen-B|kontur-B)$/;
  const ZUG = { an: false }; // (the picture from above in the hand of whoever watches)
  function fahre(dt) {
    const F = window.GGFBLOCK;
    if (NB.sicht !== NB.war) {
      if (NB.war) F.nebenAus();
      NB.war = NB.sicht;
      K.da = false;
      if (NB.war) return void F.nebenKamera(dt, true);
    }
    if (NB.war) return void F.nebenKamera(dt);
    const vor = K.nr;
    soll();
    // from one view of him to the next, from him to the machine: a cut, as in a film
    K.nr = S.kam !== 'hand' && /^er:/.test(S.blick) ? S.blick : '';
    if (K.nr !== vor && !/^(hand|ganz|oben)$/.test(S.kam) && K.pos.distanceTo(K.sp) > 0.5) K.da = false;
    if (!K.da) {
      K.pos.copy(K.sp);
      K.ziel.copy(K.sz);
      K.fj = K.fov;
      K.da = true;
      return;
    }
    const k =
      1 -
      Math.exp(
        -dt *
          (S.kam === 'hand' || ZUG.an
            ? 14
            : S.kam === 'oben'
              ? 1.4
              : S.blick === 'traegt' || S.blick === 'griff'
                ? 3.6
                : 2.4)
      );
    K.pos.lerp(K.sp, k);
    K.ziel.lerp(K.sz, k);
    if (S.kam !== 'hand') K.fj += abs(K.fov - K.fj) < 0.05 ? K.fov - K.fj : (K.fov - K.fj) * k;
  }
  // ---------------------------------------------------------------- V52: nobody only watches ----------------------------------------------------------------
  // Falko, 27.12.2026: „… der Mensch sollte ja nicht nur zuschauen, sondern steht dann daneben und arbeitet am Brett, was eben vorher gerade rauskam aus der Fräse … Und er … arbeitet trotzdem
  // daneben, sodass er einen Blick drauf hat oder das Brett dann eben wenden kann“. When he has pressed „Start“ he goes over to the bench; there the steps after the router go on with the board
  // before (gg/gg_fertigung_block.js neben), as long as the machine needs nobody; when its spindle goes home he comes back.
  NB.steht = {};
  const _n = v3(),
    nord = () => (_n.set(0, 0, -1).transformDirection(R.G.matrixWorld), (atan2(_n.x, -_n.z) * 180) / PI);
  // site [x, y, z, heading] → the machine's frame, and back; the machine's frame → that of the workshop's plan
  const hier = p => (R.G.worldToLocal(_n.set(p[0], 0, -p[1])), [_n.x, -_n.z, (p[3] || 0) - nord()]),
    dort = p => (R.G.localToWorld(ort(p[0], p[1], 0, _n)), [_n.x, -_n.z]),
    muehle = p => (R.G.localToWorld(ort(p[0], p[1], 0, _n)), halle().G.worldToLocal(_n), [_n.x, -_n.z]);
  function weg(a, b, az, an) {
    const P = window.GGFBLOCK.gang(dort(a), dort(b)).map(p => hier(p).slice(0, 2));
    P[0] = [a[0], a[1]];
    P[P.length - 1] = [b[0], b[1]];
    S.prog.nebenan = max(0.6, P.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0)); // prettier-ignore
    MS.neben = { P, az, an };
    // from the machine's far side one sees him go: over it to the bench, or from beside it
    const q = P[P.length - 1],
      p = P[0],
      m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      r = atan2(q[0] - p[0], q[1] - p[1]);
    GGFSFRAESE.BLICKE.hinueber = [180, 145, -145, 110, -110, 80, -80, 40, -40].map(g => {
      const d = 2.2 + l * 0.55,
        a2 = r + (g * PI) / 180;
      return [[m[0] + sin(a2) * d, m[1] + cos(a2) * d, 1.95], [m[0], m[1], 0.95], 50];
    });
    SICHT.hinueber = null;
  }
  function nebenbei() {
    if (!NB.an) return;
    const L = S.prog.schritte;
    let i = 0;
    while (i < L.length - 1 && L[i + 1].t0 <= S.t) i++;
    const s = L[i],
      v = L[i - 1],
      hin = s.art === 'wechsel' && !!v && !!v.hand,
      her = s.art === 'heim',
      F = window.GGFBLOCK;
    if ((hin || her) && NB.fuer !== s.id + i) {
      NB.fuer = s.id + i;
      if (hin) {
        const z = F.nebenOrt(),
          q = z && hier(z);
        NB.platz = q;
        // (all of it done already: he may watch for once)
        if (q)
          weg(MS.O.schirm, q, q[2], [q[0] + 0.5 * sin((q[2] * PI) / 180), q[1] + 0.5 * cos((q[2] * PI) / 180), 0.95]);
        else MS.neben = null;
      } else if (MS.neben && NB.platz) weg(NB.platz, MS.O.brett, 180, [0, 0, Z0]);
    }
    NB.dort = !!MS.neben && !hin && !her && /^(bahn|wechsel)$/.test(s.art) && NB.fuer.startsWith('wechsel');
    const b = s.art === 'bahn' ? s : L[i + 1];
    NB.sicht = NB.dort && !!NB.s && S.kam === 'auto' && IHN.test(b ? b.id : '');
  }
  // ---------------------------------------------------------------- hands ----------------------------------------------------------------
  // he himself (gg/gg_fs_fraese.js), or – through his eyes, or as long as he is not loaded – only two hands (gg/gg_fertigung_haende.js)
  const KEINER = [null, null],
    _g = v3(),
    // V65: a router at 24.000 turns: whoever works beside it has goggles and ear defenders on – in the film of the workshop what he came with, else he has put them on before
    LAUT = [{ brille: true, ohr: true }, null];
  function haende(dt) {
    R.G.updateMatrixWorld(true);
    if (!NB.dort) GGFSCHUTZ.traegt((S.film && window.GGFBLOCK && window.GGFBLOCK.schutz()) || LAUT);
    // (over at the bench: the film of the workshop has him)
    if (NB.dort) {
      NB.s = window.GGFBLOCK.neben(S.lauf ? dt : 0);
      if (!NB.s)
        GGFZWEI.arbeit(R.G, [Object.assign(NB.steht, { x: NB.platz[0], y: NB.platz[1], az: NB.platz[2], an: [0, 0, Z0] }), null], dt); // prettier-ignore
      else NB.platz = hier(GGFZWEI.wo(0));
      return GGFHAND.aus();
    }
    NB.s = null;
    const er = mensch();
    GGFZWEI.arbeit(R.G, er ? MS.leute : KEINER, dt);
    R.zeug.key.visible = er || S.arm || !griff();
    if (er) return GGFHAND.aus();
    const s = WO.s,
      u = WO.anteil,
      da = S.haende !== false && S.kam !== 'ganz' && S.kam !== 'hand' && !S.fertig && s && s.hand && !S.arm;
    if (da && S.traegt && s.art === 'mensch' && u > 0.05 && u < 0.95)
      return GGFHAND.tragen(N.o, { l: S.prog.R.l / 2000, b: S.prog.R.b / 2000, m: S.feld.T / 2000, u }, dt);
    const g = da && griff();
    if (g) return GGFHAND.drehen(R.G, g.p, g.t, dt);
    if (da && s.art === 'eingeben') return GGFHAND.tippen(R.G, u, dt);
    if (da && MS.duese.hand) return GGFHAND.greifen(R.G, ort(...MS.griff, _g), dt, false, true);
    GGFHAND.aus();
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
      const ende = S.fertig && S.kam !== 'ganz' && S.kam !== 'oben',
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
    if (S.film) return max(1, (s.t / GGFSFRAESE.film(s, S.prog)) * (S.kam === 'oben' ? 1.5 : 1));
    const er = GGFSFRAESE.sekunden(s, S.arm) * (S.tempo > 20 ? 0.75 : 1);
    if (er && GGFZWEI.da()) return min(S.tempo, max(1, s.t / er));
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
    // a chapter of a longer film goes on by itself (once)
    if (S.fertig && S.film && S.schau > 2.5 && o0.danach) {
      S.film = false;
      return weiter();
    }
    if (S.lauf && !S.fertig) {
      f = tempoVon(WO.s || P.schritte[0]);
      S.raffer = WO.s && !WO.s.hand && f > 1.5 ? f : 0;
      // (never past the end of a step in one go: the next one, slower perhaps, begins at its beginning)
      const e = WO.s ? WO.s.t0 + WO.s.t : 0;
      let t = min(P.t, S.t + min(dt, 0.1) * f);
      if (S.t < e && t > e) t = min(P.t, e + 1e-4);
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
    nebenbei();
    const w = stelle(dt),
      s = w.s;
    // chips: the more wood goes the more of them, but a light cut at an edge throws some too; never more than the eye can follow
    volRate += (vol / max(1e-3, dt) - volRate) * min(1, dt * 10);
    if (vol > 0) {
      spanRest += min(9, max(vol / 26, 1.15 * Math.sqrt(vol * dt)));
      const n = floor(spanRest);
      spanRest -= n;
      // (over the face the bristles hold nearly all of them; at an edge they hang half in the air)
      if (n)
        SP.streue(
          n,
          w.x,
          Z0 + w.z,
          -w.y,
          w.wz,
          S.blick === 'schnitt' ? 0.6 : w.wz === 'plan' ? 0.07 : w.wz === 'kehl' ? 0.03 : 0.3
        );
    }
    SP.lauf(min(dt, 0.05), sog(w), boden);
    if (s !== vorSchritt) {
      ereignis(s);
      vorSchritt = s;
      leiste();
    }
    marke(w, f, dt);
    ton(w, vol, dt);
    if (R.schirm.male(w, S.prog, S.t, S.uhr, S.lauf) && w.s.art === 'eingeben' && S.lauf) FTON.klang('taste', 0.5);
    // what lies on the table goes into the nozzle as he comes by with it
    if (MS.saugt) {
      const [a, b, c] = MS.duese.p;
      SP.weg([a - 0.07, a + 0.07, c - 0.05, c + 0.09, -b - 0.07, -b + 0.07]);
    }
    fahre(min(dt, 0.1));
    kamera();
    haende(dt);
    if (S.uhr - (S.uiT || 0) > 0.12) leiste();
    if (S.lauf && !S.fertig) MOTION.bis = performance.now() + 120; // V39b, as in gg/gg_fertigung_block.js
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
        ['augen', 'Augen', 'Mit eigenen Augen: Du siehst nur deine Hände'],
        ['schnitt', 'Schnitt', 'Ganz nah am Fräser, die Absaugung ist dafür weggenommen'],
        ['ganz', 'Ganz', 'Die ganze Maschine'],
        ['oben', 'Von oben', 'Von oben über die ganze Werkstatt. Ziehen dreht, das Mausrad holt näher'],
      ]
        .filter(q => q[0] !== 'augen' || !(window.innerWidth < 1000)) // (on a phone the strip has no room for a fourth)
        .map(q => `<button type="button" data-k="${q[0]}" title="${q[2]}">${q[1]}</button>`)
        .join('')}</div>
      <button type="button" class="gg-sq sm" data-f="zu" title="Schließen (Esc)" aria-label="Schließen"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></div>`;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.f === 'lauf') knopf();
      else if (b.dataset.f === 'zu') zu();
      else if (b.dataset.f === 'weiter' && o0.danach) return weiter();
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
      const oben = S.kam === 'oben',
        O = GGFHALLE.OB;
      if (!oben) hand();
      ZUG.an = oben;
      let x = ev.clientX,
        y = ev.clientY;
      const m = q => {
        if (oben) {
          O.az += (q.clientX - x) * 0.28;
          O.el = clamp(O.el + (q.clientY - y) * 0.22, 32, 88);
        }
        K.az -= (q.clientX - x) * 0.006;
        K.el = clamp(K.el + (q.clientY - y) * 0.005, 0.08, 1.45);
        x = q.clientX;
        y = q.clientY;
      };
      F.addEventListener('pointermove', m);
      F.addEventListener('pointerup', () => ((ZUG.an = false), F.removeEventListener('pointermove', m)), { once: true }); // prettier-ignore
    });
    F.addEventListener(
      'wheel',
      ev => {
        ev.preventDefault();
        if (S.kam === 'oben') return void (GGFHALLE.OB.nah = clamp(GGFHALLE.OB.nah * Math.exp(ev.deltaY * 0.0012), 0.22, 1.15)); // prettier-ignore
        hand();
        K.r = clamp(K.r * Math.exp(ev.deltaY * 0.0012), 0.3, 3.2);
      },
      { passive: false }
    );
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  // on with the story it is a chapter of
  function weiter() {
    const f = o0.danach,
      um = () => {
        schliesse();
        f();
      };
    // (from above the picture stays the same one: no fade)
    if (S.kam === 'oben') um();
    else FBLENDE(um);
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
    nebenWeg();
    leiste(true);
  }
  function knopf() {
    if (S.fertig) {
      S.film = false;
      springe(0);
      SP.weg();
    }
    lauf(!S.lauf);
  }
  // what the minutes at the router are worth beside the days round them
  function schluss() {
    const P = S.prog,
      J = FABLAUF.stufe('halb', { B: S.B }),
      zahl = (v, n) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
      std = z =>
        z.w >= 1440 ? `${zahl(z.w / 1440, 0)} ${z.w >= 2880 ? 'Tage' : 'Tag'}` : `${zahl(z.w / 60, 1)} Stunden`;
    // (where the arm serves it nobody has a hand in it: its own minutes stand there)
    const arm = P.schritte.reduce((n, s) => n + (s.arm ? s.t : 0), 0);
    return `<div><b>${zahl((P.maschine - arm) / 60, 0)}</b><span>Minuten<br>Maschine</span></div><div><b>${zahl((P.mensch + arm) / 60, 1)}</b><span>Minuten<br>${S.arm ? 'Greifarm' : 'Hand'}</span></div><div><b>${zahl(J.warten / 1440, 0)}</b><span>Tage warten: ${S.B.holz === 'raeucher' ? `Räuchern ${std(J.S.raeuchern)},` : `Block ${std(J.S.leimen)},`}<br>Öl ${std(J.S.oelen)}</span></div>${o0.weiter ? `<button type="button" class="gg-btn acc" data-f="weiter">${o0.weiter}</button>` : ''}`;
  }
  let o0 = {}; // what follows when it is done: { weiter: the button's words, danach: fn, zu: fn – closed for good, nothing follows } (gg/gg_fertigung_block.js)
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
    // (as a chapter it goes on at once: nothing to read there)
    const ende = S.fertig && !(S.film && o0.danach);
    if (sch.hidden === ende) {
      sch.hidden = !ende;
      if (ende) sch.innerHTML = schluss();
    }
    setz(EL.querySelector('.ggf-was b'), S.fertig ? 'Fertig gefräst' : s.text);
    setz(
      EL.querySelector('.ggf-was small'),
      S.fertig
        ? S.B.holz === 'raeucher'
          ? 'Danach schleifen, räuchern, ölen'
          : 'Danach schleifen, wässern, ölen'
        : NB.s
          ? `Nebenbei am Brett davor: ${NB.s.text}`
          : FWORT.tut(WO.s ? WO : { s, k: 0, rpm: 0 }, S.B)
    );
    setz(EL.querySelector('.ggf-was i'), S.fertig ? '' : FWORT.technik(s, S.B));
    EL.querySelector('.ggf-was').classList.toggle('hand', !S.fertig && !!s.hand);
    EL.querySelector('.ggf-zeit i').style.left = ((S.t / P.t) * 100).toFixed(2) + '%';
    // (in a chapter of the film time runs faster where no hands are at work: there one reads how much – as short as the whole time, so that nothing moves)
    const rf = S.film && S.lauf ? S.raffer : 0;
    setz(
      EL.querySelector('.ggf-uhr'),
      minsek(S.t) + (rf ? ` · ${rf < 20 ? Math.round(rf) : Math.round(rf / 10) * 10}×` : ' / ' + minsek(P.t))
    );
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
    S.film = false; // (from here on it is his who watches)
    leiste(true);
  }
  function kameraWahl(k) {
    if (k === 'ganz') FREI = WAND = SICHT.ganz = null;
    S.kam = k;
    // (V52: he who works beside it is shown by the workshop's film, from above or from near as this one)
    const B = window.GGFBLOCK;
    if (B && B.S.ruht) B.S.kam = k === 'oben' ? k : B.S.kam === 'oben' ? 'auto' : B.S.kam;
    nebenWeg();
    leiste(true);
    KERN.emit('fertigung:kamera', { kam: k });
  }
  // (another view: that of the workshop's film is over)
  function nebenWeg() {
    NB.sicht = NB.war = false;
    if (window.GGFBLOCK) window.GGFBLOCK.nebenAus();
    if (S.kam !== 'hand') K.da = false;
  }
  // ---------------------------------------------------------------- on, off ----------------------------------------------------------------
  const MAG = { vor: null, meshes: [] };
  // (near the middle of the site the box stays where it is – garden/env.js sunFollow –, there it keeps its size)
  const schattenUm = (x, y) => [x, y, Math.hypot(x - 2, y - 2) > 9 ? 8 : 16];
  function zeig(id, o = {}) {
    const L = GB3D.LIVE.get(id);
    if (!L) return false;
    if (S.an) ganz();
    abraeumen();
    const B = FBRETT.ok(o.B || {});
    S.mass = o.mass === 'taster' ? 'taster' : 'tippen';
    S.rand = o.rand !== false;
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
        [a, a2] = S.prog.platz;
      GGFARM.baue(G, wer, {
        A: [a[0], a[1], Z0 + m],
        B: [a2[0], a2[1], Z0 + m],
        T: [WAG.x, WAG.y, WAG.z + m],
        m,
        l: S.prog.R.l / 1000,
        b: S.prog.R.b / 1000,
      });
      // the man lays the last blank on the stack and takes the finished board from the table
      MS.stapel = GGFARM.stapel();
      MS.ablage = GGFARM.S.W.stelle('entnehmen', 1);
      // (in the film the lift of its cell stands there)
      R.wagen.visible = !o.film;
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
    S.film = !!o.film;
    S.raffer = 0;
    o0 = { weiter: o.weiter || '', danach: o.danach || null, zu: o.zu || null };
    S.tempo = o.tempo || S.tempo;
    S.kam = o.oben && halle() ? 'oben' : 'auto';
    Object.assign(NB, { an: o.neben === true && !S.arm && !!halle(), fuer: '', dort: false, platz: null, s: null, sicht: false, war: false }); // prettier-ignore
    S.uhr = 0;
    S.msMax = 0;
    K.da = false;
    K.nr = '';
    FREI = WAND = null;
    SICHT = {};
    GGFZWEI.hol();
    MAG.vor = CAMSET.fn;
    CAMSET.fn = kamera;
    // the sun's shadows only round the machine: four times as fine, and fewer things to draw into them
    MAG.schatten = CAMSET.schatten;
    CAMSET.schatten = schattenUm(L.group.position.x, -L.group.position.z);
    MAG.cam = { fov: cam.fov, near: cam.near };
    leisteBau();
    EL.hidden = false;
    // (alone it has no workshop to look into from above)
    for (const x of EL.querySelectorAll('[data-k]')) if (/^(ganz|oben)$/.test(x.dataset.k)) x.hidden = (x.dataset.k === 'oben') !== !!halle(); // prettier-ignore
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
  const zu = () => S.an && FBLENDE(ganz);
  // (closed for good: the film that waits behind it goes, too)
  function ganz() {
    const f = o0.zu;
    schliesse();
    if (f) f();
  }
  function schliesse() {
    if (!S.an) return;
    Object.assign(NB, { an: false, dort: false, sicht: false, war: false });
    if (window.GGFBLOCK) window.GGFBLOCK.nebenAus();
    S.an = false;
    S.lauf = false;
    FTON.still();
    GGFHAND.aus();
    GGFHAND.loese();
    GGFZWEI.aus();
    if (BAUMLICHT.AST.value) BAUMLICHT.BLICK.value.w = BAUMLICHT.AST.value = 0;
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
      R.schirm.frei();
      R.zeug.frei();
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
    tut: () => FWORT.tut(WO, S.B),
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
    get er() {
      return MS;
    },
    get liegt() {
      return LIEGT;
    },
  };
})();
window.GGFRAESE = GGFRAESE;
