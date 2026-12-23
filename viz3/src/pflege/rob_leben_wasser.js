// ===================== v25-roboter 13: watering at work (ROBWASSERLEBEN) =====================
// Early in the morning, circle after circle, as the week's plan says (pflege/pf_plan.js). The valve box: its lid is shut while one walks about, opens by hand,
// a green light wanders from valve to valve. Drip pipes let the earth under every dripper grow dark, micro sprinklers lay a fine rain over their bed; the
// ground dries over the hours. On the mast the cups turn with the wind that blows right now, the vane looks into it. Who opens the box may let the circles
// run once by hand: then all of it can be seen in broad daylight.
//   ROBWASSERLEBEN.DA   id → { feucht: 0 … 1, laeuft, … }      .probe(s)  every circle runs for so many seconds      .deckel(id, on)      .schritt(dt)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { audio } from '../audio/audio.js';
import { CLOCK } from '../time/clock.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { VSWBAU } from '../vs/vs_wasser_geraete.js';
import { PFPLAN } from './pf_plan.js';
import { ROBWASSER } from './rob_wasser.js';
import { ROBKLANG } from './rob_klang.js';
export const ROBWASSERLEBEN = (() => {
  const TYP = /^(pf-(ventile|fuehler|mikro)|vs-tropf)$/,
    DA = new Map(),
    NAH = 30,
    TROCKEN = 200, // minutes until a wet spot has half dried
    S = { probe: 0, nr: 0 };
  let t = 0;
  const wurf = (i, k) => {
    const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  // ---------------- wet earth: soft dark spots, one mesh for a whole bed ----------------
  let fleckT = null;
  function fleck() {
    if (fleckT) return fleckT;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const q = c.getContext('2d'),
      g = q.createRadialGradient(32, 32, 3, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.86)');
    g.addColorStop(0.75, 'rgba(255,255,255,0.36)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = g;
    q.fillRect(0, 0, 64, 64);
    return (fleckT = new THREE.CanvasTexture(c));
  }
  // L [[x, y, r] …] in the thing's frame, laid on the ground
  function flecken(T, L, z) {
    const pos = [],
      uv = [],
      r = T.L.r;
    L.forEach(([x, y, w], i) => {
      const a = wurf(i, 1) * 6.28,
        c = Math.cos(a) * w,
        s = Math.sin(a) * w,
        E = [
          [-c + s, -s - c],
          [c + s, s - c],
          [c - s, s + c],
          [-c - s, -s + c],
        ].map(([dx, dy]) => {
          // prettier-ignore
          const [wx, wy] = GB3D.toSite(r, x + dx, y + dy);
          return [x + dx, KERN.ground(wx, wy) - T.L.gz + z, -y - dy];
        });
      for (const k of [0, 1, 2, 0, 2, 3]) {
        pos.push(...E[k]);
        uv.push(k === 1 || k === 2 ? 1 : 0, k > 1 ? 1 : 0);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        map: fleck(),
        color: 0x140c06,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      })
    );
    m.renderOrder = 2;
    m.visible = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    m.name = 'rob nass';
    T.L.group.add(m);
    T.nass = m;
  }
  function zeigeNass(T) {
    if (!T.nass) return;
    const o = 0.58 * Math.min(1, T.feucht);
    if (Math.abs(o - T.nass.material.opacity) < 0.004) return;
    T.nass.material.opacity = o;
    T.nass.visible = o > 0.02;
    markDirty();
  }
  // where the drippers lie (vs/vs_wasser_geraete.js tropf)
  function tropfer(o) {
    const n = VSWBAU.tropfReihen(o),
      L = [];
    for (let i = 0; i < n; i++)
      for (let x = o.w / 2 - 0.3; x > -o.w / 2 + 0.13; x -= 0.3) L.push([x - 0.011, (i - (n - 1) / 2) * (o.d / n), 0.13 + 0.05 * wurf(L.length, 2)]); // prettier-ignore
    return L;
  }
  // ---------------- fine rain: slim drops on their arc out of every head, three pictures that change ----------------
  function sprueh(T, K, r) {
    T.regen = [0, 1, 2].map(k => {
      const pos = [];
      K.forEach(([x, y, z], q) => {
        for (let i = 0; i < 64; i++) {
          const a = 6.2832 * wurf(i + q * 64, 3 + k),
            w = r * (0.35 + 0.65 * Math.sqrt(wurf(i + q * 64, 11 + k))),
            f = wurf(i + q * 64, 23 + k),
            s = w * f,
            h = z + 0.012 + 4 * 0.16 * f * (1 - f) - (z + 0.01) * f * f,
            l = 0.016 + 0.02 * f,
            dz = (4 * 0.16 * (1 - 2 * f) - 2 * (z + 0.01) * f) / w,
            n = Math.hypot(1, dz),
            d = [Math.cos(a) / n, Math.sin(a) / n, dz / n],
            p = [x + Math.cos(a) * s, y + Math.sin(a) * s, h],
            b = 0.0011 + 0.0008 * f,
            u = [-Math.sin(a) * b, Math.cos(a) * b, 0];
          const A = [p[0] - d[0] * l, p[1] - d[1] * l, p[2] - d[2] * l],
            E = [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
          for (const v of [[A[0], A[1], A[2]], [E[0] + u[0], E[1] + u[1], E[2]], [E[0] - u[0], E[1] - u[1], E[2]], [A[0], A[1], A[2]], [E[0] - u[0], E[1] - u[1], E[2]], [E[0], E[1], E[2] + b * 1.6]]) pos.push(v[0], Math.max(0.004, v[2]), -v[1]); // prettier-ignore
        }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, GB3D.mat('vsw_nass', {}));
      m.visible = false;
      m.castShadow = m.receiveShadow = false;
      m.renderOrder = 4;
      m.name = 'rob regen';
      m.raycast = () => {};
      T.L.group.add(m);
      return m;
    });
  }

  // ---------------- what stands there ----------------
  function aufstellen(id, L, alt) {
    const o = GBKAT.opts(L.it.typ, L.it.o),
      T = { id, L, o, typ: L.it.typ, m: {}, feucht: 0, uhr: CLOCK.t, w: 0, v: 0, auf: 0, soll: 0, dreh: (L.B.extra && L.B.extra.vs && L.B.extra.vs.dreh) || {} }; // prettier-ignore
    for (const q of L.group.children) if (q.userData.vsb) (T.m[q.userData.vsb] = T.m[q.userData.vsb] || []).push(q);
    if (T.typ === 'vs-tropf') flecken(T, tropfer(o), 0.052);
    if (T.typ === 'pf-mikro') {
      flecken(T, T.dreh.koepfe.map(q => [q[0], q[1], ROBWASSER.MIKRO.r * 0.95]), 0.052); // prettier-ignore
      sprueh(T, T.dreh.koepfe, ROBWASSER.MIKRO.r);
    }
    for (const m of T.m.lampe || []) m.visible = false;
    DA.set(id, T);
    if (alt) Object.assign(T, { feucht: alt.feucht, auf: alt.auf, soll: alt.soll, fuss: undefined });
    else T.feucht = rest(T);
    zeigeNass(T);
    if (T.typ === 'pf-ventile') griff(T);
  }
  // what is left of this morning's water
  function rest(T) {
    const e = PFPLAN.fuer(T.id),
      h = (CLOCK.t / 60) % 24;
    if (!e || e.von === null || h < e.bis || (!e.an && /wartet|zu/.test(e.warum) && !/fertig/.test(e.warum))) return 0;
    return 0.95 * Math.pow(0.5, ((h - e.bis) * 60) / TROCKEN);
  }
  function weg(T) {
    if (T.nass) {
      T.nass.geometry.dispose();
      T.nass.material.dispose();
    }
    for (const m of T.regen || []) m.geometry.dispose();
    KERN.unact('rob:' + T.id);
    ROBKLANG.still('rob:' + T.id);
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (TYP.test(L.it.typ)) {
        const T = DA.get(id);
        if (T && T.L === L) continue;
        if (T) weg(T);
        aufstellen(id, L, T);
      }
  }

  // ---------------- the chest ----------------
  function griff(T) {
    const mitte = () => GB3D.toSite(T.L.r, 0, 0.15);
    KERN.act({
      id: 'rob:' + T.id,
      r: 1.7,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => {
        if (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an)) return null;
        return !T.soll ? 'Ventilkasten öffnen' : S.probe > 0 ? 'Wasser zu' : 'Alle Kreise kurz laufen lassen';
      },
      pos: mitte,
      run: () => {
        if (!T.soll) return void deckel(T.id, true);
        if (S.probe > 0) return void (S.probe = 0);
        probe(8);
        PLAY.think(
          'Jeder Kreis läuft ein paar Sekunden. Das grüne Licht zeigt, welches Ventil gerade offen ist.',
          5200
        );
      },
    });
  }
  function deckel(id, an) {
    const T = DA.get(+id) || DA.get(id);
    if (!T || T.soll === (an ? 1 : 0)) return;
    T.soll = an ? 1 : 0;
    audio.at(an ? 'door_open' : 'door_close', T.L.it.x, T.L.it.y, { vol: 0.4, ref: 2.5 });
  }
  // all circles, one after the other, s seconds each
  function probe(s) {
    const T = [...DA.values()].find(q => q.typ === 'pf-ventile'),
      n = T ? T.dreh.lampe.n : 4;
    S.je = s;
    S.n = n;
    S.probe = s * n;
  }
  const Q = new THREE.Quaternion(),
    A = new THREE.Vector3(),
    U = new THREE.Vector3(),
    R = new THREE.Vector3();
  function drehe(M, um, achse, w) {
    A.set(achse[0], achse[2], -achse[1]);
    Q.setFromAxisAngle(A, w);
    U.set(um[0], um[2], -um[1]);
    R.copy(U).applyQuaternion(Q);
    for (const m of M || []) {
      m.quaternion.copy(Q);
      m.position.copy(U).sub(R);
    }
  }
  function truhe(T, dt, zuFuss) {
    // (in the Vogelblick and in the plan it stands open, as it was built: one wants to see what is in it)
    if (T.fuss !== zuFuss) {
      T.fuss = zuFuss;
      T.auf = zuFuss ? T.soll : 1;
      T.steht = -1;
    }
    const z = zuFuss ? T.soll : 1;
    if (T.auf !== z) T.auf = z > T.auf ? Math.min(z, T.auf + dt * 0.9) : Math.max(z, T.auf - dt * 1.1);
    if (T.auf !== T.steht) {
      T.steht = T.auf;
      const k = T.auf * T.auf * (3 - 2 * T.auf),
        d = T.dreh.deckel;
      drehe(T.m.deckel, d.um, d.achse, (d.zu * (1 - k) * Math.PI) / 180);
      markDirty();
    }
    if (zuFuss && T.soll && S.probe <= 0 && Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y) > 4.5) deckel(T.id, false);
    // the light at the valve that is open
    const e = PFPLAN.fuer(T.id),
      n = T.dreh.lampe.n,
      k = S.probe > 0 ? Math.min(n - 1, Math.floor((S.je * n - S.probe) / S.je)) : e && e.an ? Math.min(n - 1, Math.floor((((CLOCK.t / 60) % 24) - e.von) / (e.bis - e.von) * n)) : -1; // prettier-ignore
    if (k !== T.kreis) {
      T.kreis = k;
      for (const m of T.m.lampe || []) {
        m.visible = k >= 0;
        m.position.x = Math.max(0, k) * T.dreh.lampe.ab;
      }
      if (k >= 0 && zuFuss && T.soll) audio.at('click', T.L.it.x, T.L.it.y, { vol: 0.35, ref: 1.6 });
      markDirty();
    }
    if (k >= 0 && zuFuss && Math.hypot(P.x - T.L.it.x, P.y - T.L.it.y) < 7)
      ROBKLANG.lauf('rob:' + T.id, 'wasser', T.L.it.x, T.L.it.y, 0.1 + 0.16 * T.auf); // prettier-ignore
    else ROBKLANG.still('rob:' + T.id);
  }

  // ---------------- the mast ----------------
  function mast(T, dt) {
    const c = (window.WETTER && window.WETTER.S && window.WETTER.S.cur) || {},
      soll =
        Math.min(26, 0.6 + (c.wind || 0) * 0.55) * (0.75 + 0.25 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 0.31 + 1));
    T.v += (soll - T.v) * Math.min(1, dt * 0.6);
    T.w = (T.w + dt * T.v) % (2 * Math.PI);
    drehe(T.m.schalen, T.dreh.schalen.um, [0, 0, 1], T.w);
    // its nose looks to where the wind comes from, never quite still
    const vorn = (T.L.it.az + 270) % 360,
      z = -(((c.dir || 250) - vorn + 5 * Math.sin(t * 0.9) + 3 * Math.sin(t * 2.3)) * Math.PI) / 180;
    if (T.f === undefined) T.f = z;
    T.f += Math.atan2(Math.sin(z - T.f), Math.cos(z - T.f)) * Math.min(1, dt * 1.6);
    drehe(T.m.fahne, T.dreh.fahne.um, [0, 0, 1], T.f);
    markDirty();
  }

  // ---------------- the frame ----------------
  let takt = 0;
  function schritt(dt) {
    for (const T of DA.values()) {
      // (a thing with plants is built anew every week, without a word: gbau/gb_3d.js)
      const L = GB3D.LIVE.get(T.id);
      if (L && L !== T.L) {
        sammeln();
        break;
      }
    }
    t += dt;
    const zuFuss = P.mode === 'walk';
    if (S.probe > 0) S.probe = Math.max(0, S.probe - dt);
    const neu = t > takt;
    if (neu) takt = t + 0.5;
    for (const T of DA.values()) {
      const it = T.L.it,
        d = Math.hypot(P.x - it.x, P.y - it.y);
      if (T.typ === 'pf-ventile') {
        if (d < NAH || T.fuss !== zuFuss) truhe(T, dt, zuFuss);
        continue;
      }
      if (T.typ === 'pf-fuehler') {
        if (zuFuss && d < NAH && T.L.group.visible) mast(T, dt);
        continue;
      }
      if (neu) {
        const e = PFPLAN.fuer(T.id),
          min = CLOCK.t - T.uhr;
        T.laeuft = S.probe > 0 || !!(e && e.an);
        if (Math.abs(min) > 3) {
          T.uhr = CLOCK.t;
          if (min < 0 || min > 700) T.feucht = rest(T);
          else if (!T.laeuft) T.feucht *= Math.pow(0.5, min / TROCKEN);
        }
        // (the clock runs a minute a second: three quarters of an hour of dripping are over in three quarters of a minute)
        if (T.laeuft) T.feucht = Math.min(1, T.feucht + 0.5 / 26);
        zeigeNass(T);
      }
      const an = T.immer || (T.laeuft && zuFuss && d < NAH);
      if (T.regen) {
        const k = an ? Math.floor(t * 13) % 3 : -1;
        if (k !== T.bild) {
          T.bild = k;
          T.regen.forEach((m, i) => (m.visible = i === k));
          markDirty();
        }
      }
      if (an && d < 9) ROBKLANG.lauf('rob:' + T.id, 'wasser', it.x, it.y, T.regen ? 0.2 : 0.05);
      else ROBKLANG.still('rob:' + T.id);
    }
  }
  // for its card (tools/garten/bilder.py): the fine rain falls, whoever looks
  function bild(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T || !T.regen) return;
    T.immer = true;
    T.feucht = 1;
    zeigeNass(T);
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => TYP.test(L.it.typ))) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_wasser');
  return { DA, S, schritt, sammeln, probe, deckel, bild };
})();
window.ROBWASSERLEBEN = ROBWASSERLEBEN;
