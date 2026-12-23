// ===================== v25-roboter 19: hens in their run (ROBHUEHNERLEBEN) =====================
// With the sun the hatch goes up and four hens come down the ramp; they scratch and peck, drink, eat, bathe in the sand, come to the fence when somebody is there and run when a
// handful of grain is thrown. In the rain they stay under the house. At dusk they climb the ramp one after the other, sit down on the perch, and when the last one is in the
// hatch comes down by itself. Their eggs lie in the nest that opens from outside. They move only while one walks near by.
//   ROBHUEHNERLEBEN.DA   id → { H: the hens, auf: 0 … 1 the hatch, eier }     .streuen(id)  .sammle(id)  .schritt(dt)  .bild(id)  as on its card
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { sun, sunDir } from '../garden/env.js';
import { GB3D } from '../gbau/gb_3d.js';
import { PFPLAN } from './pf_plan.js';
import { ROBFORM } from './rob_form.js';
import { ROBHUEHNER } from './rob_huehner.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBHUEHNERLEBEN = (() => {
  const DA = new Map(),
    N = 4,
    NAH = 26,
    { ORT, RAND } = ROBHUEHNER,
    { sin, cos, min, max, hypot, atan2, PI } = Math;
  let t = 0;
  const z01 = () => Math.random();

  // ---------------- soft shade under each hen: one mesh for all of them ----------------
  let schattenT = null;
  function schattenbild() {
    if (schattenT) return schattenT;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const q = c.getContext('2d'),
      g = q.createRadialGradient(16, 16, 1, 16, 16, 15.5);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = g;
    q.fillRect(0, 0, 32, 32);
    return (schattenT = new THREE.CanvasTexture(c));
  }
  function schattenNetz() {
    const g = new THREE.BufferGeometry(),
      uv = [];
    for (let i = 0; i < N; i++) uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 18), 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: schattenbild(), color: 0x0a0d06, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); // prettier-ignore
    m.renderOrder = 2;
    m.frustumCulled = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    m.name = 'rob huhnschatten';
    return m;
  }
  function schatten(T) {
    const p = T.schatten.geometry.attributes.position,
      el = max(0.25, sunDir.y),
      // the shade falls away from the sun: into the thing's own axes
      sx = (-sunDir.x / el) * 0.13,
      sy = (sunDir.z / el) * 0.13,
      ex = GB3D.toSite(T.L.r, 1, 0),
      o = GB3D.toSite(T.L.r, 0, 0),
      ux = ex[0] - o[0],
      uy = ex[1] - o[1],
      dx = sx * ux + sy * uy,
      dy = -sx * uy + sy * ux;
    T.H.forEach((h, i) => {
      const da = h.A.g.visible && !h.auf,
        r = (h.az * PI) / 180,
        a = da ? 0.2 : 0,
        b = da ? 0.12 : 0,
        f = [sin(r), cos(r)],
        E = [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ].map(([l, q]) => [h.x + dx + f[0] * l - f[1] * q, (h.gz || 0) + h.z + 0.012, -(h.y + dy + f[1] * l + f[0] * q)]); // prettier-ignore
      [0, 1, 2, 0, 2, 3].forEach((k, j) => p.setXYZ(i * 6 + j, E[k][0], E[k][1], E[k][2]));
    });
    p.needsUpdate = true;
    T.schatten.material.opacity = 0.22 + 0.4 * min(1, sun.intensity / 3.6);
  }

  // ---------------- a handful of grain: sixty small grains in the picture of the devices ----------------
  function koerner(T, muster) {
    const pos = [],
      nor = [],
      uv = [],
      F = Object.keys(ROBFORM.FARBEN),
      zelle = f => [(F.indexOf(f) * 16 + 8) / ROBFORM.N, 1 - 992 / ROBFORM.N];
    for (let i = 0; i < 60; i++) {
      const r = 0.3 * Math.sqrt(ROBFORM.wurf(i, 1)),
        a = 6.283 * ROBFORM.wurf(i, 2),
        w = 6.283 * ROBFORM.wurf(i, 3),
        [x, y] = [r * cos(a), r * sin(a)],
        [c, s] = [cos(w) * 0.0055, sin(w) * 0.0055],
        u = zelle(i % 3 ? 'gelb' : 'saat');
      for (const [px, py] of [
        [c, s],
        [-s * 0.6, c * 0.6],
        [-c, -s],
        [c, s],
        [-c, -s],
        [s * 0.6, -c * 0.6],
      ]) {
        // prettier-ignore
        pos.push(x + px, 0.006, -(y + py));
        nor.push(0, 1, 0);
        uv.push(...u);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, muster.material);
    m.visible = false;
    m.userData.noMerge = true;
    m.raycast = () => {};
    m.name = 'rob koerner';
    T.L.group.add(m);
    return m;
  }

  // ---------------- what stands there ----------------
  const plan = T => PFPLAN.fuer(T.id),
    hell = T => {
      const e = plan(T);
      return !e || e.offen !== 0;
    },
    nass = () => ((PFPLAN.quelle.wetter() || {}).regen || 0) > 0.15,
    tag = () => Math.floor((CLOCK.t - 300) / 1440), // (a hen's day begins at five)
    monat = () => (PFPLAN.quelle.jetzt().datum || {}).m || 6;
  function aufstellen(id, L, alt) {
    const m = {};
    for (const q of L.group.children) if (q.userData.vsb) (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
    const T = { id, L, m, dreh: (L.B.extra && L.B.extra.vs && L.B.extra.vs.dreh) || {}, H: [], auf: 1, nest: 0, nestZu: 0, ton: 3, korn: null }; // prettier-ignore
    // (equal things share their triangles: the eggs that are taken out are only this nest's)
    for (const q of m.eier || []) q.geometry = q.geometry.clone();
    T.schatten = schattenNetz();
    L.group.add(T.schatten);
    T.koerner = koerner(T, (m.klappe || m.eier)[0]);
    // (the animals' bodies load later than this: tiere/tiere_koerper.js)
    for (let i = 0; i < N && window.TKOERPER; i++) {
      const A = window.TKOERPER.make('huhn', i === 3 ? { weiss: true } : {});
      A.g.scale.setScalar(0.94 + 0.045 * i);
      L.group.add(A.g);
      T.H.push({ A, i, x: 0, y: 0, z: 0, az: 90 * i, v: 0, weg: [], tut: 'pickt', bis: 0, auf: null, sprung: 0 });
    }
    T.S = ROBSCHATTEN.neu(L, T.H.map(h => h.A.g), 2.5, 0.3, () => [L.it.x, L.gz, -L.it.y]); // prettier-ignore
    T.tag = alt ? alt.tag : tag();
    T.eier = alt ? alt.eier : ROBHUEHNER.eier(monat(), T.tag);
    DA.set(id, T);
    setze(T);
    eier(T);
    griff(T);
  }
  // everyone where he belongs at this hour, the hatch with them
  function setze(T) {
    T.hell = hell(T);
    T.auf = T.hell ? 1 : 0;
    const L = [[1.2, 0.35], [0.9, 0.55], [0.35, -0.55], [-0.5, 0.75]]; // prettier-ignore
    for (const h of T.H) {
      h.weg = [];
      h.v = 0;
      h.sprung = 0;
      if (T.hell) {
        [h.x, h.y] = L[h.i];
        h.z = ROBHUEHNER.hoch(h.x, h.y);
        h.az = [200, 60, 300, 130][h.i];
        h.tut = 'pickt';
        h.auf = null;
        h.bis = t + 1 + 2 * z01();
      } else stange(h);
      stelle(T, h, 0.016);
    }
    klappe(T);
    schatten(T);
    markDirty();
  }
  const stange = h => {
    [h.x, h.y, h.z] = ORT.stange[h.i];
    h.az = h.i % 2 ? 4 : 352;
    h.tut = 'schläft';
    h.auf = 'stange';
    h.weg = [];
    h.v = 0;
  };
  function eier(T) {
    for (const q of T.m.eier || []) {
      const n = q.geometry.attributes.position.count;
      q.geometry.setDrawRange(0, Math.round((n * T.eier) / N));
      q.visible = T.eier > 0;
    }
  }
  function klappe(T) {
    const d = T.dreh.klappe,
      z = d.hub * T.auf;
    for (const q of T.m.klappe || []) q.position.y = z;
    const f = (d.lang - z) / d.lang;
    for (const q of T.m.schnur || []) {
      q.scale.y = f;
      q.position.y = d.oben * (1 - f);
    }
  }
  const Q = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0),
    U = new THREE.Vector3(),
    R = new THREE.Vector3();
  function deckel(T) {
    const n = T.dreh.nest,
      k = T.nest * T.nest * (3 - 2 * T.nest);
    Q.setFromAxisAngle(X, (n.auf * PI * k) / 180);
    U.set(n.um[0], n.um[2], -n.um[1]);
    R.copy(U).applyQuaternion(Q);
    for (const q of T.m.nest || []) {
      q.quaternion.copy(Q);
      q.position.copy(U).sub(R);
    }
  }
  function weg(T) {
    ROBSCHATTEN.weg(T.S);
    for (const h of T.H) h.A.dispose();
    for (const q of [T.schatten, T.koerner]) {
      if (q.parent) q.parent.remove(q);
      q.geometry.dispose();
    }
    T.schatten.material.dispose();
    KERN.unact('rob:' + T.id);
    ROBKLANG.still('rob:' + T.id);
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-huehner') {
        const T = DA.get(id);
        if (T && T.L === L) continue;
        if (T) weg(T);
        aufstellen(id, L, T);
      }
  }

  // ---------------- what one can do there ----------------
  const lokal = T => {
    const r = T.L.r,
      o = GB3D.toSite(r, 0, 0),
      e = GB3D.toSite(r, 1, 0),
      ux = e[0] - o[0],
      uy = e[1] - o[1],
      dx = P.x - o[0],
      dy = P.y - o[1];
    return [dx * ux + dy * uy, -dx * uy + dy * ux];
  };
  const amNest = (T, p) => hypot(p[0] - T.dreh.nest.x, p[1] - T.dreh.nest.y - 0.3) < 0.95;
  // the point of the run nearest to the walker, a little inside
  const amZaun = p => [max(RAND.x0 + 0.35, min(RAND.x1 - 0.35, p[0])), max(RAND.y0 + 0.25, min(RAND.y1 - 0.25, p[1]))];
  function griff(T) {
    KERN.act({
      id: 'rob:' + T.id,
      r: 1.5,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => {
        if (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an)) return null;
        const p = lokal(T);
        if (amNest(T, p) && T.eier > 0) return `Eier einsammeln (${T.eier})`;
        return T.hell && !T.korn && T.H.some(h => !h.auf) ? 'Eine Handvoll Körner streuen' : null;
      },
      pos: () => {
        const p = lokal(T),
          z = amNest(T, p)
            ? [T.dreh.nest.x, T.dreh.nest.y]
            : [max(-2.15, min(2.15, p[0])), max(-1.15, min(1.15, p[1]))];
        return GB3D.toSite(T.L.r, z[0], z[1]);
      },
      run: () => {
        if (amNest(T, lokal(T)) && T.eier > 0) sammle(T.id);
        else streuen(T.id);
      },
    });
  }
  function sammle(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T || !T.eier) return;
    const n = T.eier;
    T.nestZu = t + 3.4;
    T.nimm = t + 1.5;
    ROBKLANG.einmal('klock', T.L.it.x, T.L.it.y, 0.35, 1.25);
    PLAY.think(n > 2 ? `${['', '', '', 'Drei', 'Vier'][n]} Eier, eins ist noch warm.` : n > 1 ? 'Zwei Eier im Stroh.' : 'Ein Ei. Die Tage sind kurz, da legen sie wenig.', 4200); // prettier-ignore
  }
  function streuen(id, p0) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    let z = amZaun(p0 || lokal(T));
    for (let i = 0; i < 40 && !ROBHUEHNER.platz(z); i++) z = [z[0] + (z01() - 0.5) * 0.25, z[1] + (z01() - 0.5) * 0.25].map((v, k) => (k ? max(-0.75, min(0.75, v)) : max(-1.65, min(1.65, v)))); // prettier-ignore
    T.korn = { x: z[0], y: z[1], n: 60 };
    T.koerner.position.set(z[0], boden(T, z[0], z[1]) + ROBHUEHNER.hoch(z[0], z[1]), -z[1]);
    T.koerner.geometry.setDrawRange(0, 360);
    T.koerner.visible = true;
    for (const h of T.H)
      if (!h.auf) {
        const a = 1.57 * h.i + 0.6;
        gehe(T, h, [z[0] + 0.3 * cos(a), z[1] + 0.3 * sin(a)], 'frisst', 1.15);
      }
    gack(T, 3);
    markDirty();
  }

  // ---------------- a hen's day ----------------
  const boden = (T, x, y) => {
    const [wx, wy] = GB3D.toSite(T.L.r, x, y);
    return KERN.ground(wx, wy) - T.L.gz;
  };
  function gehe(T, h, ziel, tut, v = 0.42) {
    const w = ROBHUEHNER.weg([h.x, h.y], ziel);
    if (!w) return false;
    h.weg = w;
    h.dann = tut;
    h.blick = undefined;
    h.tut = 'geht';
    h.soll = v;
    return true;
  }
  const besetzt = (T, h, p, r) => T.H.some(q => q !== h && !q.auf && hypot((q.weg.length ? q.weg[q.weg.length - 1][0] : q.x) - p[0], (q.weg.length ? q.weg[q.weg.length - 1][1] : q.y) - p[1]) < r); // prettier-ignore
  function weiter(T, h, nahe) {
    const q = z01();
    if (nass()) {
      const L = ORT.unten.filter(p => !besetzt(T, h, p, 0.35));
      const p = L[Math.floor(q * L.length)];
      if (p && hypot(h.x - p[0], h.y - p[1]) > 0.2) return void gehe(T, h, p, 'ruht');
      h.tut = 'ruht';
      h.bis = t + 5 + 8 * z01();
      return;
    }
    const wahl = (L, tut) => {
      const p = L[Math.floor(z01() * L.length)];
      if (besetzt(T, h, p, 0.3) || !gehe(T, h, p, tut)) return false;
      h.blick = p[2];
      return true;
    };
    // somebody at the fence: perhaps he brings something
    if (nahe && q < 0.4) {
      const z = amZaun(nahe);
      for (let i = 0; i < 8; i++) {
        const p = [z[0] + (z01() - 0.5) * 0.9, z[1] + (z01() - 0.5) * 0.5];
        if (ROBHUEHNER.platz(p) && !besetzt(T, h, p, 0.32) && gehe(T, h, p, 'schaut', 0.6)) return;
      }
    }
    if (q > 0.93 && wahl(ORT.trink, 'trinkt')) return;
    if (q > 0.86 && wahl(ORT.futter, 'frisst')) return;
    if (q > 0.8 && !besetzt(T, h, ORT.sand, 0.6) && gehe(T, h, ORT.sand, 'badet')) return;
    // mostly a step or two to the next blade of grass, now and then across the run
    const w = z01() < 0.75 ? 0.45 : 2.2;
    for (let i = 0; i < 12; i++) {
      const a = 6.283 * z01(),
        l = w * (0.35 + 0.65 * z01()),
        p = [h.x + l * cos(a), h.y + l * sin(a)];
      if (ROBHUEHNER.platz(p) && !besetzt(T, h, p, 0.34) && gehe(T, h, p, 'pickt')) return;
    }
    h.tut = 'pickt';
    h.bis = t + 2;
  }
  const DAUER = { pickt: [2, 5], schaut: [2, 4], trinkt: [5, 5], frisst: [6, 7], badet: [9, 9], ruht: [6, 9] };
  function schrittHuhn(T, h, dt, nahe) {
    // up the ramp or down it: along its line, not on the ground
    if (h.auf === 'stange') {
      if (T.hell && T.auf > 0.95 && t > h.raus) {
        [h.x, h.y, h.z] = ORT.drin;
        h.auf = 'runter';
        h.az = 90;
      }
      return;
    }
    if (h.auf) {
      const runter = h.auf === 'runter',
        z = runter ? ORT.fuss : ORT.drin,
        r = runter ? 90 : 270;
      h.az = r;
      h.v += ((runter ? 0.4 : 0.3) - h.v) * min(1, dt * 5);
      h.x += (runter ? 1 : -1) * h.v * dt;
      h.y += (z[1] - h.y) * min(1, dt * 4);
      const f = max(0, min(1, (h.x - ORT.oben[0]) / (0.24 - ORT.oben[0])));
      h.z = f < 1 ? ORT.oben[2] * (1 - f) + 0.02 * f : 0;
      if (runter && h.x >= z[0]) {
        h.auf = null;
        h.tut = 'schaut';
        h.bis = t + 1 + z01();
      } else if (!runter && h.x <= z[0]) stange(h);
      return;
    }
    if (h.weg.length) {
      const [zx, zy] = h.weg[0],
        dx = zx - h.x,
        dy = zy - h.y,
        d = hypot(dx, dy);
      // (nobody walks into the one before him)
      const eng = T.H.some(q => q !== h && !q.auf && hypot(q.x - h.x, q.y - h.y) < 0.24 && (q.x - h.x) * dx + (q.y - h.y) * dy > 0 && (q.i < h.i || !q.weg.length)); // prettier-ignore
      h.v += ((eng ? 0.08 : h.soll) - h.v) * min(1, dt * 6);
      const s = h.v * dt;
      if (d <= s + 0.02) {
        h.weg.shift();
        if (!h.weg.length) {
          h.tut = h.dann;
          const D = DAUER[h.tut] || [2, 3];
          h.bis = t + D[0] + D[1] * z01();
          h.v = 0;
          if (h.tut === 'rein') h.auf = 'rauf';
        }
      } else {
        const az = (atan2(dx, dy) * 180) / PI,
          da = ((az - h.az + 540) % 360) - 180;
        h.az += max(-420 * dt, min(420 * dt, da));
        h.x += (dx / d) * s;
        h.y += (dy / d) * s;
      }
      h.z = ROBHUEHNER.hoch(h.x, h.y);
      return;
    }
    h.v = 0;
    if (!T.hell) {
      // in for the night, one after the other
      if (t > h.rein && !gehe(T, h, ORT.fuss, 'rein', 0.5)) h.rein = t + 1;
      return;
    }
    const drehe = z => (h.az += max(-160 * dt, min(160 * dt, ((z - h.az + 540) % 360) - 180)));
    if (h.tut === 'trinkt' || (h.tut === 'frisst' && !T.korn && h.blick !== undefined)) drehe(h.blick);
    else if (h.tut === 'frisst' && T.korn) drehe((atan2(T.korn.x - h.x, T.korn.y - h.y) * 180) / PI);
    else if (h.tut === 'schaut' && nahe) drehe((atan2(nahe[0] - h.x, nahe[1] - h.y) * 180) / PI);
    if (t > h.bis && !(T.korn && h.tut === 'frisst')) weiter(T, h, nahe);
  }
  // two that come too close step aside, as far as there is room
  function auseinander(T, dt) {
    for (const h of T.H) {
      if (h.auf) continue;
      for (const q of T.H) {
        if (q === h || q.auf) continue;
        let dx = h.x - q.x,
          dy = h.y - q.y,
          d = hypot(dx, dy);
        if (d > 0.3) continue;
        if (d < 0.01) [dx, dy, d] = [h.i < q.i ? 0.01 : -0.01, 0.004, 0.011];
        const s = (0.3 - d) * min(0.5, dt * 5),
          p = [h.x + (dx / d) * s, h.y + (dy / d) * s];
        if (!ROBHUEHNER.platz(p)) continue;
        [h.x, h.y] = p;
        // (its way may be barred from there)
        if (h.weg.length && !ROBHUEHNER.frei(p, h.weg[0])) h.weg = ROBHUEHNER.weg(p, h.weg[h.weg.length - 1]) || h.weg;
      }
    }
  }
  function stelle(T, h, dt) {
    const g = h.A.g,
      bad = h.tut === 'badet' && !h.weg.length,
      pick = !h.weg.length && !h.auf;
    let graze = 0,
      roll = 0;
    if (pick) {
      if (h.tut === 'pickt' || h.tut === 'frisst')
        graze = sin(t * 0.9 + h.i * 2) > -0.6 ? (h.tut === 'frisst' && !T.korn ? 0.55 : 1) : 0; // (the trough hangs higher)
      else if (bad) roll = 0.22 * sin(t * 11) * max(0, sin(t * 1.1 + h.i));
    }
    const liegt = bad || h.auf === 'stange' || (pick && h.tut === 'ruht');
    h.A.anim(dt, h.v, { graze, lie: liegt ? 1 : 0, look: h.tut === 'schaut' ? 0.2 * sin(t * 1.7 + h.i) : 0 });
    // drinking: the beak in the cup, then the head thrown back
    if (pick && h.tut === 'trinkt') h.A.b.neck.rotation.x = sin(t * 1.7 + h.i) > 0.1 ? 1 + 0.06 * sin(t * 9) : -0.35;
    const im = h.auf ? 0 : boden(T, h.x, h.y);
    // (in the bath it lies half in the sand; on the perch the feet are under it)
    g.position.set(h.x, im + h.z - (bad ? 0.03 : 0), -h.y);
    g.rotation.set(0, PI - (h.az * PI) / 180, roll);
    h.gz = im;
  }
  function gack(T, n = 1) {
    const s = T.H.filter(h => !h.auf),
      h = s[Math.floor(z01() * s.length)];
    if (!h) return;
    const [x, y] = GB3D.toSite(T.L.r, h.x, h.y),
      r = 0.86 + 0.09 * h.i;
    for (let i = 0; i < n; i++)
      T.rufe = (T.rufe || []).concat([[t + i * (0.2 + 0.1 * z01()), x, y, r * (0.96 + 0.1 * z01())]]);
  }

  // ---------------- the frame ----------------
  let takt = 0,
    bildT = 0;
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
    const neu = t > takt,
      zuFuss = P.mode === 'walk';
    if (neu) takt = t + 0.5;
    for (const T of DA.values()) {
      const d = hypot(P.x - T.L.it.x, P.y - T.L.it.y),
        nah = zuFuss && d < NAH && T.L.group.visible;
      if (neu) {
        const j = tag();
        if (j !== T.tag) {
          T.tag = j;
          T.eier = ROBHUEHNER.eier(monat(), j);
          eier(T);
        }
        const h = hell(T);
        if (h !== T.hell) {
          // near by one sees them come and go; from far, or when the clock jumps, they are there already
          const sprung = T.uhr !== undefined && Math.abs(CLOCK.t - T.uhr) > 40;
          T.hell = h;
          if (!nah || sprung) setze(T);
          else
            for (const q of T.H) {
              q.rein = t + 1.5 + 3.2 * q.i;
              q.raus = t + 3 + 2.6 * q.i;
              q.weg = [];
              q.tut = q.auf ? q.tut : 'schaut';
            }
        }
        T.uhr = CLOCK.t;
      }
      if (T.immer) continue;
      ROBSCHATTEN.an(T.S, nah && T.H.some(h => h.auf !== 'stange'));
      T.schatten.visible = !T.S.an;
      if (!nah) {
        if (T.klang) ROBKLANG.still('rob:' + T.id);
        T.klang = false;
        continue;
      }
      dt = min(dt, 0.1);
      const p = lokal(T),
        nahe = hypot(p[0] - max(-2.2, min(2.2, p[0])), p[1] - max(-1.2, min(1.2, p[1]))) < 2.4 && P.mode === 'walk' ? p : null; // prettier-ignore
      for (const h of T.H) schrittHuhn(T, h, dt, nahe);
      auseinander(T, dt);
      for (const h of T.H) stelle(T, h, dt);
      schatten(T);
      // the grain gets less where they peck
      if (T.korn) {
        const n = T.H.filter(h => h.tut === 'frisst' && !h.weg.length).length;
        T.korn.n -= dt * n * 1.6;
        T.koerner.geometry.setDrawRange(0, max(0, Math.floor(T.korn.n)) * 6);
        if (T.korn.n <= 0) {
          T.korn = null;
          T.koerner.visible = false;
          for (const h of T.H) if (h.tut === 'frisst') h.bis = t + z01();
        }
      }
      // the hatch: up with the sun, down when the last one is in
      const z = T.hell ? 1 : T.H.every(h => h.auf === 'stange') ? 0 : 1;
      if (T.auf !== z) {
        T.auf = z > T.auf ? min(z, T.auf + dt / 7) : max(z, T.auf - dt / 8);
        klappe(T);
        ROBKLANG.lauf('rob:' + T.id, 'motor', T.L.it.x, T.L.it.y, 0.09, 0.85);
        T.klang = true;
        if (T.auf === z) ROBKLANG.einmal('klock', T.L.it.x, T.L.it.y, 0.22, 1.5);
      } else if (T.klang) {
        T.klang = false;
        ROBKLANG.still('rob:' + T.id);
      }
      // the nest's lid
      const nz = t < T.nestZu ? 1 : 0;
      if (T.nest !== nz) {
        T.nest = nz > T.nest ? min(1, T.nest + dt * 1.5) : max(0, T.nest - dt * 1.7);
        deckel(T);
        if (!T.nest) ROBKLANG.einmal('klock', T.L.it.x, T.L.it.y, 0.4, 1);
      }
      if (T.nimm && t > T.nimm) {
        T.nimm = 0;
        T.eier = 0;
        eier(T);
      }
      // now and then one of them says something
      if (T.hell && (T.ton -= dt) < 0) {
        T.ton = 4 + 10 * z01();
        if (d < 14) gack(T, 1 + Math.floor(3 * z01()));
      }
      for (const r of T.rufe || []) if (r[0] <= t) ROBKLANG.einmal('gack', r[1], r[2], 0.3, r[3]);
      if (T.rufe) T.rufe = T.rufe.filter(r => r[0] > t);
      if (t - bildT > 1 / 32) {
        bildT = t;
        markDirty();
      }
    }
  }
  // for its card (tools/garten/bilder.py): the hatch open, the hens out
  function bild(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.immer = true;
    T.hell = true;
    T.auf = 1;
    klappe(T);
    [
      [1.25, 0.75, 215, 1],
      [0.55, 0.4, 100, 0],
      [0.62, -0.62, 135, 1],
      [-0.12, -0.08, 92, 0],
    ].forEach(([x, y, az, g], i) => {
      // prettier-ignore
      const h = T.H[i];
      Object.assign(h, { x, y, z: 0, az, v: 0, weg: [], auf: null, tut: g ? 'pickt' : 'schaut' });
      if (i === 3) Object.assign(h, { z: 0.17, auf: 'runter' });
      stelle(T, h, 0.3);
      if (i === 3) h.auf = null;
    });
    schatten(T);
    markDirty();
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-huehner')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_huehner');
  return { DA, schritt, sammeln, streuen, sammle, setze, bild };
})();
window.ROBHUEHNERLEBEN = ROBHUEHNERLEBEN;
