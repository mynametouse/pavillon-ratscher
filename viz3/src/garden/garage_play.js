// ===================== feat/garage (Falko, 23.10.2026 10:53): the old garage to use – sliding doors, the lawn mower, petrol =====================
// „… zwei Schiebetüren, die man aufschieben kann. Und dort sind Geräte drin, also Rasenmäher, den kann man auch rausholen und damit den
// Rasen mähen übrigens. … Der Rasenmäher braucht auch Benzin. Auch das Aggregat läuft übrigens mit Benzin statt Diesel.“
// The garage itself (walls, leaves, shelves, the models) is garden/garage.js; here what one does with it, through the core services:
//  - the two leaves slide open and shut one by one (action „Tor aufschieben“ / „Tor zuschieben“), with a metal rumble; they are obstacles
//    where they are (VEH.extra: walkers and vehicles)
//  - the mower: „Rasenmäher nehmen“ at its handle – then one pushes it (it stays in front, turns with the view, walking backwards pulls it),
//    „Motor starten“ (pull cord, only with petrol), the running mower cuts the lawn (GRASS.cut in garden/grass.js, it grows back over a few
//    game days), the tank (1 l) lasts about an hour of game time; Q lets go (the safety bar stops the engine); KERN event 'garage:gemaeht'
//  - the red petrol can (PLAY thing): „Rasenmäher tanken“, „Aggregat tanken“ (the workshop's generator runs on petrol: its tank empties
//    while machines run, empty it stops them); an empty can is full again the next morning (the petrol station)
//  - where the mower and the cans stand: phase 0 in the old garage, from phase 1 at the garage at the south end (GARAGE.home); Hubert's
//    diesel can (game/quests.js) follows when the phase changes
//  - a task in the journal (TASKS): „Rasen mähen“ begins with the first start of the mower, ends when 120 m² are short and the mower is
//    back in the garage; once the lawn has grown again it begins anew
// Saved: one key, pav-garage-v1 (doors, mower, can, generator, the mown lawn as a coarse grid; the task's state is TASKS' own).
// Test: viz3/test/garage.py.
import * as THREE from 'three';
import { SAVE } from '../core/save.js';
import { KERN } from '../core/kern.js';
import { TASKS } from '../core/tasks.js';
import { LAGE } from '../core/gartenrahmen.js';
import { scene, V } from '../core/head.js';
import { dimIndoor, markDirty, patchSV, whenLoaded } from '../core/assets.js';
import { DOORS, PHN } from '../core/geo.js';
import { GARAGE, MOWER, mkMower, mkPetrolCan } from './garage.js';
import { WORKS } from './workshop.js';
import { GRASS } from './grass.js';
import { blocked, collide, floorAt, P, PHASE, setPhase } from '../game/walkable.js';
import { CAM3, go } from '../game/player.js';
import { audio } from '../audio/audio.js';
import { HELD, PLAY, SFX } from '../game/play.js';
import { QUESTS } from '../game/quests.js';
import { CLOCK } from '../time/clock.js';
import { VEH } from '../vehicles/vehicle.js';
export const GPLAY = (() => {
  const KEY = 'pav-garage-v1';
  const TANK = 1.0, // litres in the mower's tank
    BURN = 1.0, // litres per game hour: a tank lasts about an hour
    CAN_L = 10,
    GEN_L = 25, // (V34: his generator, 5.8 kW with a tank of 25 litres; one machine at a time is less than half its load)
    GEN_BURN = 1.6,
    REACH = 1.36, // the walker's middle → the middle of the deck
    CUT_R = 0.25; // blade radius
  const Z0 = GARAGE.Z0;
  const M = { x: 2, y: 2.78, z: Z0, az: 0, pitch: 0, mode: 'park', run: false, fuel: 0.6, warm: -1e9, tries: 0 };
  const C = { fuel: 8.0, refillAt: null };
  const GEN = { fuel: 9.0 };
  const S = {
    loaded: false,
    ph: null,
    gn: 0, // garten-umbau V21u: GARAGE.n and the homes where the things were put last
    home: null,
    gz: 0, // natur-haus2: GARAGE.z and the frame of the old garage the things in it stand by
    lage: null,
    px: 0,
    py: 0,
    cutAcc: 0,
    cutX: 1e9,
    cutY: 1e9,
    m2: 0,
    m2emit: 0,
    saveAcc: 0,
    tPrev: null,
    dirty: false,
  };
  const rnd2 = v => Math.round(v * 100) / 100,
    RAD1 = Math.PI / 180;
  const fwdOf = az => [Math.sin((az * Math.PI) / 180), Math.cos((az * Math.PI) / 180)];
  const rgtOf = az => [Math.cos((az * Math.PI) / 180), -Math.sin((az * Math.PI) / 180)];
  const angDiff = (a, b) => {
    let d = a - b;
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };
  const litres = v => (Math.round(v * 10) / 10).toLocaleString('de-DE') + ' l';
  const pct = (v, cap) => Math.round((100 * Math.max(0, v)) / cap) + ' %';
  // (garten-umbau V21u: a draft may have taken the old garage down – GARAGE.entwurf; natur-haus2: moved it is the old garage still)
  const on0 = () => PHASE <= PHN.bestand && !GARAGE.off,
    ALT = GARAGE.GAR.alt;
  // ======================= sounds (synthesised, positional through audio.spatial) =======================
  let nbuf = null;
  const ctxOf = () => (audio.ready && audio.ready() ? audio.raw() : null);
  function noise(c) {
    if (nbuf) return nbuf;
    const n = c.sampleRate * 2,
      b = c.createBuffer(1, n, c.sampleRate),
      d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (nbuf = b);
  }
  function burst(r, t, { f = 300, q = 0.8, type = 'bandpass', peak = 0.3, a = 0.005, d = 0.1, f1 = null, vol = 1 }) {
    const c = r.ctx,
      s = c.createBufferSource(),
      fl = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = noise(c);
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    s.connect(fl);
    fl.connect(g);
    g.connect(r.sfx);
    s.start(t, Math.random() * 1.2, a + d + 0.05);
  }
  function tone(r, t, { f0 = 200, f1 = null, type = 'triangle', peak = 0.1, a = 0.004, d = 0.2, vol = 1 }) {
    const c = r.ctx,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * vol), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    o.connect(g);
    g.connect(r.sfx);
    o.start(t);
    o.stop(t + a + d + 0.05);
  }
  const near = (x, y, ref = 7) => {
    const sp = audio.spatial ? audio.spatial(x, y, ref) : { vol: 1 };
    return Math.min(1, sp.vol * 1.4);
  };
  // the leaf on its rollers: a low rumble with rattling sheet, a clang at the stop
  function rumble(x, y, dur, open) {
    const r = ctxOf();
    if (!r) return;
    const t = r.ctx.currentTime + 0.01,
      vol = near(x, y, 9);
    if (vol < 0.01) return;
    burst(r, t, { type: 'lowpass', f: 220, peak: 0.5, a: 0.15, d: dur, vol });
    for (let i = 0; i < Math.round(dur * 14); i++)
      burst(r, t + 0.05 + i / 14 + Math.random() * 0.03, {
        f: 900 + Math.random() * 1400,
        q: 4,
        peak: 0.07,
        d: 0.04,
        vol,
      });
    for (let i = 0; i < 3; i++) tone(r, t + i * 0.35, { f0: 140 + i * 13, f1: 120, peak: 0.05, d: 0.4, vol });
    const te = t + dur;
    burst(r, te, { type: 'lowpass', f: 400, peak: 0.6, d: 0.18, vol });
    for (const [f, k] of [
      [310, 0.16],
      [520, 0.1],
      [830, 0.06],
    ])
      tone(r, te + 0.005, { f0: f, f1: f * 0.97, peak: k * (open ? 1 : 1.2), d: 0.5, vol });
  }
  // the starter rope: a quick rising rasp, a few strokes of the engine (caught or not)
  function pull(x, y, caught) {
    const r = ctxOf();
    if (!r) return;
    const t = r.ctx.currentTime + 0.01,
      vol = near(x, y, 8);
    burst(r, t, { f: 700, f1: 2600, q: 1.2, peak: 0.22, a: 0.25, d: 0.12, vol });
    for (let i = 0; i < (caught ? 4 : 6); i++) {
      const tt = t + 0.3 + i * (caught ? 0.07 : 0.11);
      burst(r, tt, { type: 'lowpass', f: 260, peak: 0.45, d: 0.06, vol });
      tone(r, tt, { f0: 95, f1: 70, type: 'sawtooth', peak: 0.06, d: 0.07, vol });
    }
  }
  // the engine dying: a few slower strokes
  function sputter(x, y) {
    const r = ctxOf();
    if (!r) return;
    const t = r.ctx.currentTime + 0.01,
      vol = near(x, y, 8);
    for (let i = 0; i < 5; i++) {
      const tt = t + i * (0.1 + i * 0.05);
      burst(r, tt, { type: 'lowpass', f: 240, peak: 0.4 - i * 0.06, d: 0.07, vol });
    }
  }
  const ENGINE = 'garage:maeher';
  function engineSound(on) {
    if (on) {
      if (!audio.hasLoop(ENGINE) && audio.has('generator')) {
        audio.loopAt(ENGINE, 'generator', M.x, M.y, { vol: 0.85, ref: 7, rate: 1.0 });
        audio.loopRate(ENGINE, 1.38, 0.35);
      }
    } else if (audio.hasLoop(ENGINE)) {
      audio.loopRate(ENGINE, 0.6, 0.5);
      audio.stopLoop(ENGINE, 0.9);
    }
  }
  // ======================= the sliding leaves =======================
  const leafOff = L => {
    const k = L.k * L.k * (3 - 2 * L.k);
    return L.side * L.travel * k;
  };
  // a leaf is there in the phases of its garage (the old one in phase 0, the one at the south end from phase 1)
  const leafOn = L =>
    PHASE >= L.gar.ph[0] && PHASE < L.gar.ph[1] && !((GARAGE.off || GARAGE.angedockt) && L.gar === ALT);
  const unit = v => {
    const n = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / n, v[1] / n];
  };
  const leafW = (L, lx) => L.gar.toW(lx, L.y);
  const leafBox = L => {
    if (!leafOn(L)) return null;
    const o = leafOff(L),
      A = L.gar.axes();
    return {
      c: leafW(L, (L.x0 + L.x1) / 2 + o),
      ax: unit(A.ax),
      ay: unit(A.ay),
      ex: (L.x1 - L.x0) / 2,
      ey: L.ey,
      z0: L.z0,
      z1: L.z1,
    };
  };
  function slide(L, v, quiet) {
    if (L.want === v) return;
    L.want = v;
    if (!quiet) {
      const w = leafW(L, (L.x0 + L.x1) / 2 + leafOff(L));
      rumble(w[0], w[1], 1.15, v > 0.5);
    }
    S.dirty = true;
  }
  for (const L of GARAGE.leaves) {
    VEH.extra.push({ box: () => leafBox(L), garage: L.key });
    KERN.act({
      id: 'garage:' + L.key,
      r: 1.7,
      prio: 0.1,
      obj: () => L.g,
      pos: () => [...leafW(L, L.hx + leafOff(L)), L.z0 + 1.08],
      label: () => (leafOn(L) ? (L.want > 0.5 ? 'Tor zuschieben' : 'Tor aufschieben') : null),
      run: () => slide(L, L.want > 0.5 ? 0 : 1),
    });
  }
  function leavesTick(dt) {
    let moving = false;
    for (const L of GARAGE.leaves) {
      if (L.k === L.want) continue;
      const s = dt / 1.15;
      L.k = L.want > L.k ? Math.min(L.want, L.k + s) : Math.max(L.want, L.k - s);
      L.g.position.x = leafOff(L);
      moving = true;
    }
    if (moving) markDirty(true);
  }
  // inside the garage that stands now
  const inGarage = (x, y) => !(GARAGE.stand === 'weg' && PHASE <= PHN.bestand) && GARAGE.insideAt(PHASE, x, y); // garten-umbau V21u
  // can a thing at p be reached from where the walker is (not through the closed garage): inside, or in front of an open leaf
  // (only at the old garage of phase 0, where the game starts; at the south garage – later phases – things stay at hand as before, the
  // neighbours' tasks and tests fetch Hubert's can from anywhere around it)
  GARAGE.reach = (p, px = P.x, py = P.y) => {
    if (!on0() || !inGarage(p[0], p[1]) || inGarage(px, py)) return true;
    const G = GARAGE.at(PHASE),
      [lx, ly] = G.toL(px, py),
      D = G.door,
      xm = (D.x0 + D.x1) / 2,
      [W, E] = G.leaves;
    return (
      ly > D.y - 0.2 &&
      ly < D.y + 1.4 &&
      lx > D.x0 - 0.3 &&
      lx < D.x1 + 0.3 &&
      ((lx < xm && W.k > 0.6) || (lx >= xm && E.k > 0.6))
    );
  };
  // ======================= the mower =======================
  const MW = mkMower();
  scene.add(MW.g);
  // indoors (in the old garage) the mower takes the dim garage colours (same shader programs as the garage)
  const dimOf = new Map();
  MW.g.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!dimOf.has(m)) {
      const d = m.clone();
      delete d.userData.svPatched;
      dimOf.set(m, patchSV(dimIndoor(d, 0.6, 0.6)));
    }
    o.userData.mat = [m, dimOf.get(m)];
  });
  let dimNow = null;
  function dimTick() {
    const d = inGarage(M.x, M.y);
    if (d === dimNow) return;
    dimNow = d;
    MW.g.traverse(o => {
      if (o.isMesh && o.userData.mat) o.material = o.userData.mat[d ? 1 : 0];
    });
    markDirty();
  }
  function pose() {
    MW.g.position.copy(V(M.x, M.y, M.z));
    MW.g.rotation.set(M.pitch, (-M.az * Math.PI) / 180, 0, 'YXZ');
    MW.g.updateMatrixWorld(true);
  }
  const floorUnder = (x, y, z) => floorAt(x, y, z + 0.05);
  function settle() {
    const f = fwdOf(M.az),
      zf = floorUnder(M.x + f[0] * 0.2, M.y + f[1] * 0.2, M.z),
      zb = floorUnder(M.x - f[0] * 0.21, M.y - f[1] * 0.21, M.z);
    M.z = (zf + zb) / 2;
    M.pitch = Math.atan2(zf - zb, 0.41);
  }
  const TOKEN = { garage: 'maeher' };
  // the footprint: deck, wheels and the grass catcher (the handle is above everything)
  const mowBox = (x, y, az, z) => {
    const f = fwdOf(az);
    return { c: [x - f[0] * 0.21, y - f[1] * 0.21], ax: rgtOf(az), ay: f, ex: 0.34, ey: 0.55, z0: z, z1: z + 0.5 };
  };
  VEH.extra.push({ box: () => mowBox(M.x, M.y, M.az, M.z), tow: TOKEN, garage: 'maeher' });
  // would the mower bump into something there (walls, shelves, trees, the leaves, vehicles, the neighbours), or drop more than a step
  function hits(x, y, az, z) {
    const A = mowBox(x, y, az, z);
    if (VEH.boxHits(A, z + 0.06, z + 0.5, TOKEN).length) return true;
    const f = fwdOf(az);
    for (const s of [0.32, -0.75]) {
      const q = floorUnder(x + f[0] * s, y + f[1] * s, z);
      if (Math.abs(q - z) > 0.3) return true;
    }
    return false;
  }
  // the handle as a thing in the hand: the figure holds it with both arms (third person), nothing drawn in the first-person view
  const HANDLE = PLAY.thing({
    id: 'maeher',
    name: 'Rasenmäher',
    carry3: 'arms',
    grip3: { fwd: 0.3, dy: -0.05 },
    desc: () =>
      'Benzin-Rasenmäher am Griff: schieben (W), ziehen (S), lenken mit dem Blick. Tank ' +
      litres(M.fuel) +
      ' von 1 l.',
    world: null,
    held: new THREE.Group(),
    icon3d: () => MW.g,
    iconRot: [-0.5, 2.4, 0],
    dropLabel: 'Rasenmäher loslassen',
    sfx: () => SFX.click(),
    onPlace: () => {
      HANDLE.state = 'gone';
      release('drop');
    },
  });
  HANDLE.gone();
  // the grip in the world, and where one stands to push
  const gripW = () => {
    const f = fwdOf(M.az);
    return [M.x + f[0] * MOWER.grip[1], M.y + f[1] * MOWER.grip[1], M.z + MOWER.grip[2]];
  };
  const standW = () => {
    const f = fwdOf(M.az);
    return [M.x - f[0] * REACH, M.y - f[1] * REACH];
  };
  function grab() {
    if (M.mode === 'push') return;
    const [sx, sy] = standW(),
      fz = floorAt(sx, sy, M.z + 0.3),
      q = [sx, sy];
    collide(q, fz, true); // a wall, a shelf, a tree where one would stand
    if (blocked(sx, sy, fz) || Math.abs(fz - M.z) > 0.35 || Math.hypot(q[0] - sx, q[1] - sy) > 0.06) {
      PLAY.think('Da komme ich nicht hinter den Griff.');
      return;
    }
    P.x = sx;
    P.y = sy;
    P.feet = fz;
    P.vz = 0;
    P.yaw = M.az;
    P.body = M.az;
    if (!CAM3.on) P.pitch = Math.min(P.pitch, -22);
    S.px = P.x;
    S.py = P.y;
    M.mode = 'push';
    M.tries = 0;
    PLAY.give(HANDLE);
    if (PLAY.carry !== HANDLE) PLAY.toHand(HANDLE);
    S.dirty = true;
    markDirty();
  }
  function release(why) {
    if (M.mode !== 'push') return;
    M.mode = 'park';
    if (M.run) stop(why === 'drop' || why === 'hand' ? 'Bügel losgelassen – der Motor geht aus.' : null);
    if (PLAY.slotOf(HANDLE) >= 0) PLAY.take(HANDLE);
    HANDLE.state = 'gone';
    S.dirty = true;
    save();
  }
  function start() {
    if (M.run || M.mode !== 'push') return;
    if (M.fuel <= 0.005) {
      PLAY.think('Der Tank ist leer. Erst tanken: Mäher loslassen (Q), den Benzinkanister nehmen.');
      return;
    }
    // cold: the first pull seldom does it
    const cold = CLOCK.t - M.warm > 45 && M.tries === 0;
    M.tries++;
    pull(M.x, M.y, !cold);
    if (cold) {
      PLAY.think('Springt nicht an – kalt braucht er meist zwei Züge.', 2400);
      return;
    }
    M.run = true;
    M.warm = CLOCK.t;
    S.m2 = 0;
    S.m2emit = 0;
    setTimeout(() => M.run && engineSound(true), 380);
    KERN.emit('garage:start', { fuel: M.fuel });
  }
  function stop(msg) {
    if (!M.run) return;
    M.run = false;
    M.warm = CLOCK.t;
    engineSound(false);
    sputter(M.x, M.y);
    if (msg) PLAY.think(msg, 2600);
    if (S.m2 > 0.01) KERN.emit('garage:gemaeht', { m2: rnd2(S.m2), gesamt: rnd2(GRASS.cutArea(CLOCK.t)) });
    S.m2 = 0;
    S.m2emit = 0;
    S.dirty = true;
    save();
  }
  KERN.act({
    id: 'garage:maeher',
    r: 1.25,
    prio: 0.3,
    obj: () => MW.g,
    pos: () => gripW(),
    label: () =>
      M.mode === 'park' && !PLAY.hold && GARAGE.reach([M.x, M.y]) && !(VEH && VEH.cur) ? 'Rasenmäher nehmen' : null,
    run: grab,
  });
  KERN.act({
    id: 'garage:motor',
    r: 0.6,
    prio: 1.5,
    gest3: null,
    pos: () => [P.x, P.y, P.feet + 1.0],
    label: () =>
      M.mode === 'push' && PLAY.carry === HANDLE
        ? M.run
          ? 'Motor abstellen · Tank ' + pct(M.fuel, TANK)
          : M.fuel > 0.005
            ? 'Motor starten · Tank ' + pct(M.fuel, TANK)
            : 'Tank leer'
        : null,
    hold: () => (!M.run && M.fuel > 0.005 ? 0.7 : 0),
    holdLabel: 'Am Seil ziehen …',
    run: () => (M.run ? stop() : start()),
  });
  // ---- pushing: the mower stays in front, its heading follows the view (it swings round the walker), walking moves both along it ----
  function pushTick(dt) {
    if (PLAY.carry !== HANDLE || P.mode !== 'walk' || PLAY.seated() || (VEH && VEH.cur)) {
      release(PLAY.carry !== HANDLE ? 'hand' : 'away');
      return;
    }
    const f0 = fwdOf(M.az),
      d = angDiff(P.yaw, M.az),
      maxT = 85 * dt,
      tq = Math.max(-maxT, Math.min(maxT, d));
    // the step along the mower (sideways steps are not possible with it), slower than walking
    let s = (P.x - S.px) * f0[0] + (P.y - S.py) * f0[1];
    const vmax = 1.35 * dt * (s < 0 ? 0.7 : 1);
    s = Math.max(-vmax, Math.min(vmax, s * 0.55));
    const tryAt = (s1, t1) => {
      const az = M.az + t1,
        f = fwdOf(az),
        px = S.px + f0[0] * s1,
        py = S.py + f0[1] * s1,
        mx = px + f[0] * REACH,
        my = py + f[1] * REACH,
        mz = floorUnder(mx, my, M.z);
      if (hits(mx, my, az, mz)) return null;
      if (blocked(px, py, P.feet)) return null;
      return { az, px, py, mx, my, mz };
    };
    const r = tryAt(s, tq) || (Math.abs(tq) > 1e-4 ? tryAt(s, 0) : null) || (Math.abs(s) > 1e-5 ? tryAt(0, tq) : null);
    const ox = M.x,
      oy = M.y;
    if (r) {
      P.x = r.px;
      P.y = r.py;
      M.az = r.az;
      M.x = r.mx;
      M.y = r.my;
      M.z = r.mz;
    } else {
      P.x = S.px;
      P.y = S.py;
    }
    P.body = M.az;
    S.px = P.x;
    S.py = P.y;
    settle();
    const ds = Math.hypot(M.x - ox, M.y - oy) * Math.sign(s || 1);
    if (Math.abs(ds) > 1e-5) for (const w of MW.wheels) w.g.rotation.x -= ds / w.r;
    pose();
    markDirty();
  }
  // ---- the running engine: fuel, the lawn under the deck, the sound, a little shaking ----
  function runTick(dt, dmin) {
    M.fuel = Math.max(0, M.fuel - (dmin / 60) * BURN);
    M.warm = CLOCK.t;
    if (M.fuel <= 0) {
      stop('Der Tank ist leer – der Motor geht aus.');
      return;
    }
    S.cutAcc += dt;
    const moved = Math.hypot(M.x - S.cutX, M.y - S.cutY);
    if (S.cutAcc > 0.12 || moved > 0.1) {
      S.cutAcc = 0;
      S.cutX = M.x;
      S.cutY = M.y;
      if (!inGarage(M.x, M.y)) {
        const f = fwdOf(M.az),
          shade = Math.abs(f[1]) >= Math.abs(f[0]) ? Math.sign(f[1]) : Math.sign(f[0]);
        const m2 = GRASS.cut(M.x + f[0] * 0.03, M.y + f[1] * 0.03, CUT_R, CLOCK.t, shade);
        S.m2 += m2;
        if (S.m2 - S.m2emit >= 10) {
          S.m2emit = S.m2;
          KERN.emit('garage:gemaeht', { m2: rnd2(S.m2), gesamt: rnd2(GRASS.cutArea(CLOCK.t)), laeuft: true });
        }
        if (m2 > 0) S.dirty = true;
      }
    }
    MW.body.position.y = Math.sin(performance.now() * 0.09) * 0.0015;
    if (audio.hasLoop(ENGINE)) {
      audio.moveLoop(ENGINE, M.x, M.y);
      audio.loopRate(ENGINE, P.speed > 0.2 ? 1.28 : 1.38, 0.4);
    }
    markDirty();
  }
  // ======================= the petrol can =======================
  const CANT = PLAY.thing({
    id: 'benzin',
    name: 'Benzinkanister',
    carry3: 'side',
    grip3: { hang: 0.33 },
    desc: () =>
      'Roter Benzinkanister, 10 l – ' +
      (C.fuel > 0.05 ? 'noch ' + litres(C.fuel) + ' Benzin.' : 'leer.') +
      ' Für den Rasenmäher und das Stromaggregat.',
    world: mkPetrolCan(),
    held: mkPetrolCan(),
    r: 1.25,
    hz: 0.28,
    prio: 0.25,
    vm: { x: 0.3, y: -0.47, z: -0.56, ry: 1.4, rz: 0.06 },
    sfx: () => SFX.clunk(),
    can: () => GARAGE.reach(CANT.pos),
    takeLabel: () => 'Benzinkanister nehmen' + (C.fuel > 0.05 ? '' : ' (leer)'),
    onPlace: () => (S.dirty = true),
    onTake: () => (S.dirty = true),
  });
  // pouring: the can tilts in the first-person view
  const pourWork = k => {
    HELD.anim = {
      t: 0,
      dur: 1,
      f: () => ({ rz: -1.0 * Math.min(1, k * 4), dy: 0.2 * Math.min(1, k * 4), dx: -0.1 * Math.min(1, k * 4) }),
      res: () => {},
      kind: 'pour',
    };
  };
  const capW = () => {
    const f = fwdOf(M.az),
      r = rgtOf(M.az);
    return [M.x + f[0] * -0.04 + r[0] * 0.1, M.y + f[1] * -0.04 + r[1] * 0.1, M.z + 0.4];
  };
  KERN.act({
    id: 'garage:tanken',
    r: 1.3,
    prio: 0.8,
    obj: () => MW.g,
    pos: () => capW(),
    need: () => (PLAY.has(CANT) ? CANT : null),
    label: () => {
      if (!PLAY.has(CANT) || M.mode !== 'park' || !GARAGE.reach([M.x, M.y])) return null;
      if (C.fuel <= 0.01) return 'Benzinkanister ist leer';
      if (M.fuel >= TANK - 0.02) return 'Rasenmäher: Tank voll';
      return 'Rasenmäher tanken · Tank ' + pct(M.fuel, TANK);
    },
    hold: () => (C.fuel > 0.01 && M.fuel < TANK - 0.02 ? 2.6 : 0),
    holdLabel: 'Tanken …',
    anim3: 'pour',
    start: () => SFX.glug(2.4),
    work: pourWork,
    cancel: () => (HELD.anim = null),
    run: () => {
      HELD.anim = null;
      if (C.fuel <= 0.01) return PLAY.think(emptyCanText());
      if (M.fuel >= TANK - 0.02) return PLAY.think('Der Tank ist schon voll.');
      const q = Math.min(C.fuel, TANK - M.fuel);
      C.fuel -= q;
      M.fuel += q;
      checkEmptyCan();
      PLAY.think(
        'Getankt: ' + litres(q) + '. Im Kanister ' + (C.fuel > 0.05 ? 'noch ' + litres(C.fuel) + '.' : 'nichts mehr.'),
        2600
      );
      S.dirty = true;
      save();
    },
  });
  const emptyCanText = () =>
    'Der Benzinkanister ist leer. Morgen früh ist er wieder voll – dann ist die Tankstelle offen.';
  function checkEmptyCan() {
    if (C.fuel > 0.01 || C.refillAt != null) return;
    C.fuel = 0;
    C.refillAt = Math.round(CLOCK.t + CLOCK.until(7, 0));
  }
  // ======================= the generator at the workshop (petrol) =======================
  const genW = () => {
    const B0 = window.BUILD && window.BUILD.werkstatt,
      p = WORKS.GEN && WORKS.GEN.at ? WORKS.GEN.at(WORKS.GEN.x, WORKS.GEN.y) : [4.35, -38.6]; // (v25-werkstatt: a draft may have moved and turned it)
    return B0 ? B0.tf(p[0], p[1]) : p;
  };
  KERN.act({
    id: 'garage:aggregat',
    r: 1.5,
    prio: -0.15,
    pos: () => [...genW(), 0.5],
    need: () => (PLAY.carry === CANT ? CANT : null),
    label: () =>
      WORKS.fehlt && WORKS.fehlt('gen')
        ? null // v25-werkstatt: taken away in the draft
        : PLAY.carry === CANT
          ? WORKS.genOn
            ? 'Aggregat läuft – nicht tanken'
            : GEN.fuel >= GEN_L - 0.05
              ? 'Aggregat: Tank voll'
              : 'Aggregat tanken · Tank ' + pct(GEN.fuel, GEN_L)
          : 'Stromaggregat (Benzin) · Tank ' + pct(GEN.fuel, GEN_L),
    hold: () => (PLAY.carry === CANT && !WORKS.genOn && C.fuel > 0.01 && GEN.fuel < GEN_L - 0.05 ? 3.2 : 0),
    holdLabel: 'Tanken …',
    anim3: 'pour',
    start: () => SFX.glug(3.0),
    work: pourWork,
    cancel: () => (HELD.anim = null),
    run: () => {
      HELD.anim = null;
      if (PLAY.carry !== CANT)
        return PLAY.think(
          'Benzin-Stromaggregat, 5,8 kW: Es läuft, sobald eine Maschine in der Werkstatt an ist, und braucht dann rund anderthalb Liter in der Stunde. Tank: ' +
            litres(GEN.fuel) +
            ' von 25 l. Tanken mit dem roten Benzinkanister aus der Garage.',
          7000
        );
      if (WORKS.genOn) return PLAY.think('Nie bei laufendem Motor tanken – erst die Maschinen ausschalten.');
      if (C.fuel <= 0.01) return PLAY.think(emptyCanText());
      if (GEN.fuel >= GEN_L - 0.05) return PLAY.think('Der Tank des Aggregats ist voll.');
      const q = Math.min(C.fuel, GEN_L - GEN.fuel);
      C.fuel -= q;
      GEN.fuel += q;
      checkEmptyCan();
      PLAY.think('Aggregat getankt: ' + litres(q) + '. Tank ' + litres(GEN.fuel) + ' von 25 l.', 2800);
      S.dirty = true;
      save();
    },
  });
  let genWarn = -1e9;
  function genTick(dmin) {
    const ohne = !!(WORKS.fehlt && WORKS.fehlt('gen')); // v25-werkstatt: a draft has taken the generator away – the band mill has an engine of its own
    if (WORKS.genOn && !ohne) {
      GEN.fuel = Math.max(0, GEN.fuel - (dmin / 60) * GEN_BURN);
      S.dirty = true;
    }
    if (GEN.fuel > 0 && !ohne) return;
    // empty: the machines stop (and do not start)
    let off = 0;
    for (const m of WORKS.machines) {
      const d = DOORS[m.key];
      if (ohne && m.key === 'saw') continue;
      if (d && d.kind === 'machine' && d.target > 0.5) {
        d.target = 0;
        off++;
      }
    }
    if (off && performance.now() - genWarn > 15000) {
      genWarn = performance.now();
      PLAY.think(
        ohne
          ? 'Kein Strom – das Aggregat ist in diesem Entwurf weggestellt.'
          : 'Kein Strom – das Aggregat hat kein Benzin mehr. Mit dem Benzinkanister aus der Garage tanken.',
        4500
      );
    }
  }
  // ======================= where things stand =======================
  const dist2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function mowerHome(ph) {
    const h = GARAGE.home(ph).mower;
    M.x = h[0];
    M.y = h[1];
    M.az = h[3];
    M.z = floorUnder(h[0], h[1], h[2] + 0.1);
    settle();
    pose();
  }
  function canHome(T, h) {
    T.place(h[0], h[1], floorAt(h[0], h[1], h[2] + 0.1), (-h[3] * Math.PI) / 180);
  }
  // on the slab of the old garage once it is gone (natur-haus2: or where a draft has it), or still at the home of the phase before: to the home of this phase
  const inOld = p =>
    [LAGE.zurueck, ALT.toL].some(f => {
      const [x, y] = f(p[0], p[1]); // lage: the slab in the drawing's coordinates
      return x > -0.6 && x < 4.6 && y > -0.6 && y < 4.7;
    });
  // in front of the door of the old garage the ground is worn (no ferns, no tall grass) – only while it stands there
  const bareDoor = () =>
    GRASS.bare('garage', GARAGE.stand === 'weg' && PHASE <= PHN.bestand ? null : GARAGE.bare(PHASE)); // garten-umbau V21u
  // natur-haus2: a draft moves the old garage as one body – what stands in it goes along with every step (a drag's too): mower and cans keep their place on
  // its floor. Taken down they stay where they stood, on the slab or on the lawn
  function mitziehen() {
    const A = S.lage,
      B = GARAGE.lage(),
      th = Math.atan2(B.s, B.c) - Math.atan2(A.s, A.c),
      um = p => {
        const x = p[0] - A.cx,
          y = p[1] - A.cy,
          lx = x * A.c + y * A.s,
          ly = -x * A.s + y * A.c;
        return ALT.inside(lx, ly) ? [B.cx + lx * B.c - ly * B.s, B.cy + lx * B.s + ly * B.c] : null;
      };
    S.gz = GARAGE.z;
    S.lage = B;
    if (PHASE > PHN.bestand) return;
    const m = M.mode === 'push' ? null : um([M.x, M.y]);
    if (m) {
      M.x = m[0];
      M.y = m[1];
      M.az -= th / RAD1;
      pose();
    }
    for (const T of kannen()) {
      const p = um(T.pos);
      if (p) T.place(p[0], p[1], T.pos[2], (T.yaw || 0) + th);
    }
    // (a new phase in the same picture: onPhase brings the things home, from where they were)
    if (PHASE === S.ph) S.home = GARAGE.home(PHASE);
    S.dirty = true;
  }
  // v43-vor: a draft has the garage cleared out (GARAGE.raeume): mower and cans stand in that draft's shed, without one beside the garage; they keep their places in
  // the garage for when it is as today again. (The shed may be set a moment later than the garage is cleared: looked after twice a second.)
  function raeumen(dt) {
    if (GARAGE.frei === !!S.raus && (!S.raus || (S.rt = (S.rt || 0) + dt) < 0.5)) return;
    S.rt = 0;
    if (PHASE > PHN.bestand) return;
    const hd = GARAGE.headOf(ALT),
      D = QUESTS.things && QUESTS.things.CAN,
      K = [
        ['petrol', CANT],
        ['diesel', D],
      ].filter(k => k[1]);
    if (!GARAGE.frei) {
      const R = S.raus;
      S.raus = null;
      if (R.mower && M.mode === 'park' && dist2([M.x, M.y], R.wo.mower) < 0.4) {
        [M.x, M.y] = ALT.toW(R.mower[0], R.mower[1]);
        M.az = R.mower[2] + hd;
        M.z = floorUnder(M.x, M.y, Z0 + 0.05);
        settle();
        pose();
      }
      for (const [k, T] of K)
        if (R[k] && T.state === 'world' && dist2(T.pos, R.wo[k]) < 0.4) {
          const w = ALT.toW(R[k][0], R[k][1]);
          T.place(w[0], w[1], floorAt(w[0], w[1], Z0 + 0.1), R[k][2] - hd * RAD1);
        }
      S.home = GARAGE.home(PHASE);
      S.dirty = true;
      return;
    }
    const H = GARAGE.home(PHASE),
      neu = !S.raus,
      R = (S.raus = S.raus || { wo: {} }),
      da = p => ALT.inside(...ALT.toL(p[0], p[1]));
    if (
      M.mode === 'park' &&
      (neu ? da([M.x, M.y]) : R.mower && dist2([M.x, M.y], R.wo.mower) < 0.4) &&
      dist2([M.x, M.y], H.mower) > 0.05
    ) {
      if (neu) R.mower = [...ALT.toL(M.x, M.y), M.az - hd];
      mowerHome(PHASE);
      R.wo.mower = [M.x, M.y];
      markDirty(true);
    }
    for (const [k, T] of K)
      if (T.state === 'world' && (neu ? da(T.pos) : R[k] && dist2(T.pos, R.wo[k]) < 0.4) && dist2(T.pos, H[k]) > 0.05) {
        if (neu) R[k] = [...ALT.toL(T.pos[0], T.pos[1]), (T.yaw || 0) + hd * RAD1];
        canHome(T, H[k]);
        R.wo[k] = [T.pos[0], T.pos[1]];
      }
    S.home = H;
    S.dirty = true;
  }
  // the two cans where they stand in the world
  const kannen = () => [CANT, QUESTS.things && QUESTS.things.CAN].filter(T => T && T.state === 'world');
  // … its base comes and goes with it: once the floors are the new ones (GARAGE.n) what stood on them is set down
  function absetzen() {
    const da = (x, y, z) => z < Z0 + 0.1 && ALT.inside(...ALT.toL(x, y));
    if (PHASE > PHN.bestand) return;
    if (M.mode !== 'push' && da(M.x, M.y, M.z)) {
      M.z = floorUnder(M.x, M.y, Z0 + 0.05);
      settle();
      pose();
    }
    for (const T of kannen())
      if (da(...T.pos)) T.place(T.pos[0], T.pos[1], floorAt(T.pos[0], T.pos[1], Z0 + 0.1), T.yaw || 0);
  }
  // the place to jump to stands before its door
  const sprung = () =>
    KERN.spot('garage', { pos: ALT.toW(2.0, 7.4), yaw: (((GARAGE.headOf(ALT) + 180) % 360) + 360) % 360 });
  function onPhase(old, ph) {
    bareDoor();
    sprung();
    if (M.mode === 'push') release('phase');
    // (garten-umbau V21u: S.home – where the things were put last: the garage may have moved since)
    const H0 = old == null ? null : S.home || GARAGE.home(old),
      H1 = (S.home = GARAGE.home(ph)),
      moveIt = p => ph > PHN.bestand && inOld(p);
    if ((H0 && dist2([M.x, M.y], H0.mower) < 0.4) || moveIt([M.x, M.y])) mowerHome(ph);
    if (CANT.state === 'world' && ((H0 && dist2(CANT.pos, H0.petrol) < 0.4) || moveIt(CANT.pos)))
      canHome(CANT, H1.petrol);
    const D = QUESTS.things && QUESTS.things.CAN;
    if (D && D.state === 'world' && ((H0 && dist2(D.pos, H0.diesel) < 0.4) || moveIt(D.pos))) canHome(D, H1.diesel);
    absetzen();
    S.dirty = true;
  }
  // ======================= saving =======================
  // lage (22.12.2026): places are kept in the coordinates of the garden's drawing, turned garden or not – ?lage=echt finds the mower where it was
  // left (ORT, game/walkable.js: [x, y, turn in degrees counter-clockwise]; at a building of today with that building, far away as in the world)
  // natur-haus2: what stands in the old garage is kept by its place in there (g: 1; the same numbers as long as that stands on its slab)
  const drin = (x, y) => PHASE <= PHN.bestand && !GARAGE.off && GARAGE.inside(x, y);
  const merke = (x, y) =>
    drin(x, y)
      ? [...ALT.toL(x, y), GARAGE.headOf(ALT)]
      : window.ORT && window.ORT.merke
        ? window.ORT.merke(x, y)
        : [...LAGE.zurueck(x, y), -LAGE.PHI];
  const lies = (x, y, g) =>
    g && PHASE <= PHN.bestand
      ? [...ALT.toW(x, y), -GARAGE.headOf(ALT)]
      : window.ORT && window.ORT.lies
        ? window.ORT.lies(x, y)
        : [...LAGE.nach(x, y), LAGE.PHI];
  function save() {
    // (v43-vor: a proposal is only being looked at – its garden is not one's own yet)
    if (!S.loaded || (window.GBAU && window.GBAU.geprobt)) return;
    S.dirty = false;
    const mp = merke(M.x, M.y),
      cp = merke(CANT.pos[0], CANT.pos[1]);
    SAVE.set(KEY, {
      v: 1,
      doors: GARAGE.leaves.map(L => (L.want > 0.5 ? 1 : 0)),
      mower: {
        x: rnd2(mp[0]),
        y: rnd2(mp[1]),
        z: rnd2(M.z),
        az: Math.round((M.az - mp[2]) * 10) / 10,
        g: drin(M.x, M.y) ? 1 : 0,
        fuel: Math.round(M.fuel * 1000) / 1000,
      },
      can: {
        fuel: rnd2(C.fuel),
        refill: C.refillAt,
        st: CANT.state === 'world' ? 'world' : PLAY.has(CANT) ? 'inv' : 'world',
        pos: [cp[0], cp[1], CANT.pos[2]].map(rnd2),
        yaw: rnd2((CANT.yaw || 0) + cp[2] * RAD1),
        g: drin(CANT.pos[0], CANT.pos[1]) ? 1 : 0,
        slot: PLAY.slotOf(CANT),
      },
      gen: rnd2(GEN.fuel),
      licht: LAMP.on ? 1 : 0,
      hint: S.hint ? 1 : 0,
      grass: GRASS.cutSave(CLOCK.t),
    });
  }
  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  function load() {
    const s = SAVE.get(KEY);
    S.ph = PHASE;
    S.gn = GARAGE.n;
    S.gz = GARAGE.z;
    S.lage = GARAGE.lage();
    S.home = GARAGE.home(PHASE);
    sprung();
    mowerHome(PHASE);
    canHome(CANT, GARAGE.home(PHASE).petrol);
    // (the start's phase may come between the quests' loading and this one: then the diesel can stands where the other garage would be)
    const D = QUESTS.things && QUESTS.things.CAN,
      dort = GARAGE.home(PHASE <= PHN.bestand ? PHN.bestand + 1 : PHN.bestand).diesel;
    if (D && D.state === 'world' && dist2(D.pos, dort) < 0.4) canHome(D, S.home.diesel);
    if (s && s.v === 1) {
      if (Array.isArray(s.doors))
        GARAGE.leaves.forEach((L, i) => {
          L.k = L.want = s.doors[i] === 1 ? 1 : 0;
          L.g.position.x = leafOff(L);
        });
      const m = s.mower;
      if (m && num(m.x, -300, 300) && num(m.y, -300, 300) && num(m.z, -20, 20) && num(m.az, -720, 720)) {
        const q = lies(m.x, m.y, m.g);
        M.x = q[0];
        M.y = q[1];
        M.z = m.z;
        M.az = m.az - q[2];
        settle();
        pose();
      }
      if (m && num(m.fuel, 0, TANK)) M.fuel = m.fuel;
      const c = s.can;
      if (c && num(c.fuel, 0, CAN_L)) C.fuel = c.fuel;
      if (c && num(c.refill, -1e9, 1e12)) C.refillAt = c.refill;
      if (c && c.st === 'inv') setTimeout(() => PLAY.give(CANT, num(c.slot, 0, 30) ? c.slot : undefined), 80);
      else if (c && Array.isArray(c.pos) && c.pos.length === 3 && c.pos.every(v => num(v, -300, 300))) {
        const q = lies(c.pos[0], c.pos[1], c.g);
        CANT.place(q[0], q[1], c.pos[2], (num(c.yaw, -10, 10) ? c.yaw : 0) + q[2] * RAD1);
      }
      if (num(s.gen, 0, GEN_L)) GEN.fuel = s.gen;
      LAMP.on = s.licht === 1;
      S.hint = s.hint === 1;
      if (s.grass) GRASS.cutLoad(s.grass, CLOCK.t);
    }
    S.tPrev = CLOCK.t;
    S.loaded = true;
    bareDoor();
    dimNow = null;
    dimTick();
    markDirty(true);
  }
  // ======================= every frame (KERN.tick: after the walk physics, before the figure is posed) =======================
  let growAcc = 0;
  // near the old garage's door
  const amTor = () => {
    const [x, y] = ALT.toL(P.x, P.y);
    return Math.hypot(x - 2, y - 4.6) < 6.5;
  };
  function tick(dt) {
    if (!S.loaded) return;
    GARAGE.on = on0();
    if (GARAGE.z !== S.gz) mitziehen();
    raeumen(dt);
    // garten-umbau (V21u): or a draft moved the garage, took it down, brought it back
    if (PHASE !== S.ph || GARAGE.n !== S.gn) {
      const old = S.ph;
      S.ph = PHASE;
      S.gn = GARAGE.n;
      onPhase(old, PHASE);
    }
    leavesTick(dt);
    const t = CLOCK.t,
      dmin = S.tPrev == null ? 0 : Math.max(0, Math.min(600, t - S.tPrev));
    S.tPrev = t;
    if (M.mode === 'push') pushTick(dt);
    if (M.run) runTick(dt, dmin);
    genTick(dmin);
    // the can taken out of the inventory by someone else (Menü → Aufgaben zurücksetzen empties the bag): back to its place
    if (CANT.state === 'inv' && !PLAY.has(CANT)) canHome(CANT, GARAGE.home(PHASE).petrol);
    if (C.refillAt != null && t >= C.refillAt) {
      C.fuel = CAN_L;
      C.refillAt = null;
      S.dirty = true;
    }
    dimTick();
    // a word the first time one comes to the old garage
    if (!S.hint && on0() && P.mode === 'walk' && amTor()) {
      S.hint = true;
      S.dirty = true;
      // a thought, not a news line (one news per visit is shared by all features)
      PLAY.think(
        'Die alte Blechgarage – zwei Schiebetore. Drinnen steht der Rasenmäher, Benzin im roten Kanister.',
        4200
      );
    }
    growAcc += dmin;
    if (growAcc >= 20) {
      growAcc = 0;
      GRASS.grow(t);
      // the lawn has grown again: the task begins anew with the next start of the mower
      const ts = TASKS.state(LAWN.id);
      if (ts && ts.st === 'erledigt' && GRASS.cutArea(t) < 1) TASKS.reset(LAWN.id);
    }
    S.saveAcc += dt;
    if (S.dirty && S.saveAcc > 4) {
      S.saveAcc = 0;
      save();
    }
  }
  KERN.tick(tick, 'garden/garage_play'); // KERN ticks run before window.TICKS: the figure (game/avatar.js) sees where the mower holds it
  whenLoaded(() => setTimeout(load, 450));
  // ---- the fluorescent tube: switched at the door; its light is one of the pavilion's, free before the built-ins (KERN.lights) ----
  const LAMP = { on: false, ls: null, t: 0 };
  KERN.lights.borrow({
    id: 'garage-licht',
    n: 1,
    prio: 2,
    want: () => {
      if (!LAMP.on || !on0()) return false;
      const o = KERN.where();
      return !!o && Math.hypot(o[0] - GARAGE.light[0], o[1] - GARAGE.light[1]) < 40;
    },
    on: ls => {
      LAMP.ls = ls;
      LAMP.t = 0;
    },
    tick: (ls, dt) => {
      const l = ls[0];
      LAMP.t += dt;
      // a cold tube flickers before it lights
      const k = LAMP.t > 0.7 || Math.sin(LAMP.t * 47) > 0.2 ? 1 : 0.05;
      l.position.copy(V(...GARAGE.light));
      l.distance = 6.5;
      l.decay = 1.6;
      l.color.setHex(0xeef3ff);
      l.intensity = 5.5 * k;
      GARAGE.tube.emissiveIntensity = 1.6 * k;
      if (LAMP.t < 1.0) markDirty(true);
    },
    off: () => {
      LAMP.ls = null;
      GARAGE.tube.emissiveIntensity = 0;
      markDirty(true);
    },
  });
  KERN.act({
    id: 'garage:licht',
    r: 1.3,
    prio: 0.2,
    pos: () => GARAGE.switch,
    label: () => (on0() ? (LAMP.on ? 'Licht aus' : 'Licht an') : null),
    run: () => {
      LAMP.on = !LAMP.on;
      SFX.click();
      if (!LAMP.on) GARAGE.tube.emissiveIntensity = 0;
      S.dirty = true;
      markDirty(true);
    },
  });
  // ---- where am I: inside the old garage (acoustics, the light on the thing in the hand) ----
  KERN.provide('inside', (x, y, z) => z !== undefined && z < GARAGE.at(PHASE).zf + 2.0 && inGarage(x, y));
  // the garage at the south end has its name (the old one: 'Alte Garage', game/player.js)
  KERN.provide(
    'place',
    (x, y, z) => (PHASE >= PHN.garage && z !== undefined && z < 3 && inGarage(x, y) ? 'Garage (Holzlager)' : undefined),
    55
  );
  // ---- a place to jump to and a start situation: in front of the old garage (phase 0) ----
  KERN.spot('garage', {
    mode: 'walk',
    pos: LAGE.nach(2.0, 7.4),
    z: 0,
    yaw: LAGE.az(180),
    pitch: -6,
    label: 'Alte Garage',
  });
  KERN.scenario('garage', {
    label: 'Alte Garage (Bauphase 0)',
    order: 14,
    run: () => {
      if (PHASE !== PHN.bestand) setPhase(PHN.bestand);
      go('garage');
    },
  });
  // ---- a task in the one journal (TASKS, core/tasks.js): it begins when the mower runs, ends with a short lawn and the mower parked ----
  const LAWN = { id: 'garage-rasen', m2: 120 };
  TASKS.define({
    id: LAWN.id,
    title: 'Rasen mähen',
    who: 'Garten',
    start: { on: 'garage:start' },
    steps: [
      {
        // read whenever the journal or the task card shows it: the area mown so far, in quarters (the card unfolds when its text changes)
        get text() {
          const q = Math.floor(GRASS.cutArea(CLOCK.t) / (LAWN.m2 / 4)) * (LAWN.m2 / 4);
          return q > 0
            ? `Mäh weiter: gut ${Math.round(q)} von ${LAWN.m2} m² sind kurz.`
            : `Mäh den Rasen: ${LAWN.m2} m² sollen kurz werden.`;
        },
        check: () => GRASS.cutArea(CLOCK.t) >= LAWN.m2,
      },
      {
        text: 'Stell den Rasenmäher zurück in die Garage.',
        target: () => GARAGE.home(PHASE).mower.slice(0, 2),
        z: 1.2,
        check: () => M.mode === 'park' && inGarage(M.x, M.y),
      },
    ],
    done: 'Der Rasen ist gemäht. In ein paar Tagen ist er nachgewachsen – dann wieder.',
  });
  return {
    M,
    C,
    GEN,
    MW,
    HANDLE,
    CANT,
    leaves: GARAGE.leaves,
    slide,
    grab,
    release,
    start,
    stop,
    save,
    load,
    home: () => GARAGE.home(PHASE),
    mowerHome,
    LAWN,
    TANK,
    CAN_L,
    GEN_L,
    REACH,
  };
})();
window.GPLAY = GPLAY;
