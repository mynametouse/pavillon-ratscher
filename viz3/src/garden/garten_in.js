// ===================== feat/garten (Falko, 23.10.2026): the garden buildings to use – lamps with switches, sofa, bed, small jobs =====================
// The buildings (garden/bungalow.js, holzhaus.js, greenhouse.js) register their lamps, seats and jobs in garden/garten_kit.js; this module
// makes them work. One point light serves all of them: it goes to the lit lamp in the building the walker is in (or the nearest lit one), so
// the shaders count one light more, not one per lamp. Actions go through the game layer (PLAY, read at run time via LATE – it loads later).
import * as THREE from 'three';
import { LATE } from '../core/late.js';
import { scene, V } from '../core/head.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { worldOf } from './site_base.js';
import { GACTS, GLAMPS, GSEATS } from './garten_kit.js';
const GARTEN = (() => {
  const light = new THREE.PointLight(0xffd6a0, 0, 4.6, 2);
  light.name = 'garten-lamp';
  light.position.set(0, -50, 0);
  scene.add(light);
  const S = { on: {}, cur: null, acc: 1, wired: false };
  const W = (b, lx, ly) => worldOf(b, lx, ly);
  const pos = l => {
    const w = W(l.b, l.lx, l.ly);
    return [w[0], w[1], l.z];
  };
  function setGlow(l) {
    if (!l.mat) return;
    l.mat.emissiveIntensity = S.on[l.key] ? l.glow : 0;
    l.mat.color.set(S.on[l.key] ? 0xfff6e6 : 0xf3ead6);
  }
  // a lamp whose light flickers (the stove): k = 0..1 of its intensity, only while the light is with it
  function flicker(key, k) {
    if (S.cur && S.cur.key === key) light.intensity = S.cur.inten * k;
  }
  // which lamp the one light belongs to: a lit lamp in the room the walker is in, else the nearest lit one within 30 m
  function pick() {
    const P = LATE.P;
    if (!P) return null;
    let best = null,
      bd = 1e9;
    for (const l of GLAMPS) {
      if (!S.on[l.key] || (l.b && l.b.weg)) continue; // garten-bestand: its building taken away in the draft (gbau/gb_bestand.js)
      const p = pos(l),
        d = Math.hypot(p[0] - P.x, p[1] - P.y) - (l.room(P.x, P.y, P.feet + 1) ? 100 + l.inten : 0);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    return best && bd < 30 ? best : null;
  }
  // seen from outside the lamp reaches less far (no shadows: the light would shine through walls and roof onto lawn and trees);
  // l.aussen: … and how far – natur-waerme: a stove hardly beyond its own wall, its red stood on the snow behind the house
  function place(force) {
    const l = pick(),
      P = LATE.P,
      inRoom = !!(l && P && l.room(P.x, P.y, P.feet + 1));
    if (l === S.cur && inRoom === S.inRoom && !force) return;
    S.cur = l;
    S.inRoom = inRoom;
    if (l) {
      const p = pos(l);
      light.position.copy(V(p[0], p[1], p[2] - 0.06));
      light.distance = inRoom ? l.dist : l.dist * (l.aussen ?? 0.68);
      light.decay = l.decay || 2; // natur-innen: a lamp that stands for the light of a whole room falls off more slowly
      light.color.set(l.color);
      light.intensity = l.inten;
    } else light.intensity = 0;
    markDirty();
  }
  function set(key, v, quiet) {
    const l = GLAMPS.find(q => q.key === key);
    if (!l) return false;
    S.on[key] = v === undefined ? !S.on[key] : !!v;
    setGlow(l);
    place(true);
    if (!quiet && LATE.SFX && LATE.SFX.click) LATE.SFX.click();
    return S.on[key];
  }
  // ---- actions: switches, seats, small jobs (registered once the game layer is there) ----
  function wire() {
    const PLAY = LATE.PLAY;
    if (S.wired || !PLAY) return;
    S.wired = true;
    const P = () => LATE.P;
    for (const l of GLAMPS.filter(q => q.sw))
      PLAY.act({
        id: 'garten:licht:' + l.key,
        r: l.r || 1.3,
        prio: l.prio ?? -0.2,
        label: () => {
          const p = P();
          return p && (l.swRoom || l.room)(p.x, p.y, p.feet + 1) ? l.label + (S.on[l.key] ? ' aus' : ' an') : null;
        },
        pos: () => {
          const w = W(l.b, l.sw[0], l.sw[1]);
          return [w[0], w[1], l.sw[2]];
        },
        run: () => set(l.key),
      });
    // seats (feat/einrichtung: a label can be a function – null hides the seat –, and a seat may bring its own primary action, a moving
    // eye (follow: a rocking chair) and hooks when one sits down or gets up)
    for (const s of GSEATS) {
      const pose = () => {
        const w = W(s.b, s.lx, s.ly);
        return { x: w[0], y: w[1], eye: s.eye, yaw: s.b.az + s.yaw, pitch: s.pitch, kind: s.kind };
      };
      PLAY.act({
        id: 'seat:garten:' + s.key,
        r: s.r || 1.3,
        prio: s.prio ?? -0.15,
        label: () => (PLAY.seat ? null : typeof s.label === 'function' ? s.label() : s.label),
        pos: () => {
          const w = W(s.b, s.at[0], s.at[1]);
          return [w[0], w[1], s.eye - 0.6];
        },
        run: () => {
          const o = Object.assign(pose(), {
            onSit: () => {
              if (LATE.SFX && LATE.SFX.drop) LATE.SFX.drop();
              if (s.onSit) s.onSit();
            },
            onLeave: () => s.onLeave && s.onLeave(),
            leaveLabel: 'Aufstehen',
          });
          if (s.kind === 'lie') {
            o.primary = () => {
              if (LATE.DN && LATE.DN.canSleep()) LATE.DN.sleep();
            };
            o.primaryLabel = () => (LATE.DN && LATE.DN.canSleep() ? 'Schlafen bis 7 Uhr' : '');
          }
          if (s.primary) {
            o.primary = () => s.primary();
            o.primaryLabel = () => s.primaryLabel() || '';
          }
          if (s.follow)
            o.follow = () => {
              const f = s.follow();
              if (!f) return null;
              const w = W(s.b, f[0], f[1]);
              return { x: w[0], y: w[1], z: f[2] };
            };
          PLAY.sit(o);
        },
      });
    }
    for (const a of GACTS) {
      initAct(a);
      const st = a.st;
      st.think = t => PLAY.think(t); // shown as long as it takes to read (play.js: 65 ms a letter)
      PLAY.act({
        id: 'garten:' + a.key,
        r: a.r || 1.2,
        prio: -0.1,
        label: () => {
          const p = P();
          return p && (!a.room || a.room(p.x, p.y, p.feet + 1)) && !PLAY.seat ? a.label(st) : null;
        },
        pos: () => {
          const w = W(a.b, a.lx, a.ly);
          return [w[0], w[1], a.z];
        },
        run: () => a.run(st),
      });
    }
  }
  // a whistling kettle (synthesised, only when the walker is near)
  function whistle() {
    const A = LATE.audio,
      r = A && A.ready && A.ready() && A.raw();
    if (!r) return;
    const c = r.ctx,
      t = c.currentTime + 0.02,
      o = c.createOscillator(),
      lfo = c.createOscillator(),
      lg = c.createGain(),
      gn = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(1450, t);
    o.frequency.linearRampToValueAtTime(2150, t + 1.4);
    lfo.frequency.value = 7;
    lg.gain.value = 30;
    lfo.connect(lg);
    lg.connect(o.frequency);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(0.045, t + 1.1);
    gn.gain.setValueAtTime(0.045, t + 3.2);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
    o.connect(gn);
    gn.connect(r.sfx);
    o.start(t);
    lfo.start(t);
    o.stop(t + 4.5);
    lfo.stop(t + 4.5);
  }
  // the stove crackles: a few short noise bursts (synthesised), only near it
  let noiseBuf = null;
  function crackle() {
    const A = LATE.audio,
      r = A && A.ready && A.ready() && A.raw();
    if (!r) return;
    const c = r.ctx;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const t = c.currentTime + 0.02 + k * (0.03 + Math.random() * 0.09),
        src = c.createBufferSource(),
        f = c.createBiquadFilter(),
        gn = c.createGain();
      src.buffer = noiseBuf;
      f.type = 'bandpass';
      f.frequency.value = 900 + Math.random() * 2500;
      f.Q.value = 1.2;
      gn.gain.setValueAtTime(0.0001, t);
      gn.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.05, t + 0.004);
      gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.04 + Math.random() * 0.05);
      src.connect(f);
      f.connect(gn);
      gn.connect(r.sfx);
      src.start(t, Math.random() * 0.4, 0.12);
    }
  }
  // the state of a small job (also for jobs registered by modules further down: feat/einrichtung, garden/atelier.js)
  function initAct(a) {
    if (a.st) return;
    a.st = {
      k: 0,
      t: 0,
      think: () => {},
      dirty: () => markDirty(true),
      lamp: (key, v) => set(key, v, true),
      flicker,
      near: r => {
        const P = LATE.P,
          w = W(a.b, a.lx, a.ly);
        return !!P && Math.hypot(P.x - w[0], P.y - w[1]) < r;
      },
      sound: k => {
        const P = LATE.P,
          w = W(a.b, a.lx, a.ly);
        const d = P ? Math.hypot(P.x - w[0], P.y - w[1]) : 1e9;
        if (k === 'whistle' && d < 14) whistle();
        if (k === 'crackle' && d < 6 && !(LATE.KLANG && LATE.KLANG.feuer([w[0], w[1], 0.5], 'ofen'))) crackle(); // natur-klang: a fire that goes on
        if (typeof k === 'function' && d < 12) k(LATE.audio);
      },
    };
  }
  for (const a of GACTS) initAct(a);
  whenLoaded(wire);
  let tickAcc = 0;
  // per frame (throttled): the light follows the walker from building to building
  (window.TICKS = window.TICKS || []).push(dt => {
    if (!S.wired) wire();
    tickAcc += dt;
    if (tickAcc > 1 / 15) {
      let moved = false;
      for (const a of GACTS) if (a.tick && a.st && a.tick(tickAcc, a.st)) moved = true;
      if (moved) markDirty();
      tickAcc = 0;
    }
    S.acc += dt;
    if (S.acc < 0.3) return;
    S.acc = 0;
    place(false);
  });
  for (const l of GLAMPS) setGlow(l);
  whenLoaded(() => GLAMPS.forEach(setGlow)); // lamps registered further down (garden/atelier.js)
  return {
    light,
    lamps: GLAMPS,
    seats: GSEATS,
    acts: GACTS,
    set,
    isOn: k => !!S.on[k],
    cur: () => (S.cur ? S.cur.key : null),
    place,
  };
})();
window.GARTEN = GARTEN;
export { GARTEN };
