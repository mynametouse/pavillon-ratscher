// ===================== natur-aussen: things that move by themselves or by hand (GGTUN) =====================
// A piece that K.teil() marked (gg_dinge_daten.js) is a mesh of its own, turning about its own point: the tubes of a wind chime swing and ring in the wind,
// the handle of a hand pump goes up and down and water runs. Only what is near moves (12 m), nothing before the first such thing stands.
//   GGTUN.tue(id, i, was)   'pumpen': a few strokes of the pump    → true when it began
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { LAGE } from '../core/gartenrahmen.js';
import { sun } from '../garden/env.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { floorAt } from '../game/walkable.js'; // v65-dinge
import { GB3D } from '../gbau/gb_3d.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBSZENEN } from '../gbau/gb_szenen.js';
import { GGINNEN } from './gg_innen.js';
import { GGALMEHR } from './gg_alltag_mehr.js';
export const GGTUN = (() => {
  const S = { teile: 0, toene: 0, pumpen: 0 };
  const W = new Map(); // mesh → { teil, id, i, s: a number of its own, naechst }
  const PUMPE = new Map(); // id:i → seconds left
  // the wind now: 0 … 1 (wetter/wx_wind.js: metres of lean at the height of a crown)
  const wind = () => {
    const X = window.WXWIND,
      a = X && X.U ? X.U.wxSw.value[0] : 0;
    return Math.max(0.12, Math.min(1, a * 2.2));
  };
  const TON = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // a chime's five notes, no two that quarrel
  function ton(at, k, laut) {
    const A = audio.raw && audio.raw();
    if (!A || A.ctx.state !== 'running') return;
    const c = A.ctx,
      sp = audio.spatial ? audio.spatial(at[0], at[1], 4) : { vol: 1, pan: 0 };
    if (sp.vol < 0.03) return;
    const t = c.currentTime + 0.01,
      f = TON[k % 6] * 1.5,
      aus = c.createGain();
    let ziel = A.sfx;
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, sp.pan));
      p.connect(A.sfx);
      ziel = p;
    }
    aus.connect(ziel);
    aus.gain.value = 1;
    // a tube's own tones: the second and third stand at 2.76 and 5.4 times the first
    for (const [m, v, d] of [
      [1, 1, 2.6],
      [2.76, 0.42, 1.3],
      [5.4, 0.16, 0.5],
    ]) {
      const o = c.createOscillator(),
        g = c.createGain();
      o.type = 'sine';
      o.frequency.value = f * m * (1 + (Math.random() - 0.5) * 0.002);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.03 * v * laut * sp.vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g);
      g.connect(aus);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    S.toene++;
  }
  function wasser(at, dauer) {
    const A = audio.raw && audio.raw();
    if (!A || A.ctx.state !== 'running') return;
    if (window.GGFEUER) window.GGFEUER.klang('wasser', at, dauer);
  }
  // ---------------- v65-dinge: a sundial (gg_alltag_mehr.js). Its plate is a piece of its own ('norden') and lies towards the north of the sky however its pedestal is turned.
  // The shadow of a sheet of brass five millimetres thick is far finer than the picture's shadows are: it is worked out from the sun's place and laid on the plate as
  // a dark patch, anew when the sun has gone on by a tenth of a degree. Seen from near only, not at night, fainter the less sun there is.
  const NORD = LAGE.an ? (LAGE.nord ?? 2.99) : 0;
  let RISS = null;
  function sonnenuhr(m, q) {
    // (which way its group looks: the plate turns back by that, and by what the garden is turned against north)
    m.parent.updateWorldMatrix(true, false);
    const e = m.parent.matrixWorld.elements,
      dreh = -Math.atan2(-e[2], e[0]) - (NORD * Math.PI) / 180;
    let neu = false;
    if (Math.abs(m.rotation.y - dreh) > 1e-4) {
      m.rotation.y = dreh;
      neu = true;
    }
    if (!m.material.map) return neu; // (its shadow belongs to the plate with the picture)
    const s = window.DN && window.DN.active && window.DN.state;
    if (!q.riss) {
      if (!RISS) RISS = new THREE.MeshBasicMaterial({ color: 0x1a120a, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }); // prettier-ignore
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 96), 3));
      q.riss = new THREE.Mesh(g, RISS);
      q.riss.name = 'sonnenuhr-schatten';
      q.riss.position.y = GGALMEHR.U.z + 0.0007;
      q.riss.frustumCulled = false;
      q.riss.visible = false;
      m.add(q.riss);
    }
    // (behind the house or under a crown it shows nothing: asked again every few seconds, and at once when somebody turns the clock)
    if (s && ((q.frage = (q.frage || 0) - 1) < 0 || Math.abs((q.az || 0) - s.sunAz) > 2)) {
      q.frage = 12;
      q.az = s.sunAz;
      const U = window.GGSZENEN && window.GGSZENEN.umfeld();
      q.frei = U && U.bauten ? 1 - GBSZENEN.schattig(e[12], -e[14], s.sunAz + NORD, s.sunEl, U) : 1;
    }
    const k = s ? Math.min(1, sun.intensity / 1.6) * (q.frei ?? 1) : 0,
      an = !!s && k > 0.12;
    if (q.riss.visible !== an) {
      q.riss.visible = an;
      neu = true;
    }
    if (!an) return neu;
    RISS.opacity = 0.62 * k;
    if (q.sonne && Math.abs(q.sonne[0] - s.sunAz) < 0.1 && Math.abs(q.sonne[1] - s.sunEl) < 0.1) return neu;
    q.sonne = [s.sunAz, s.sunEl];
    const P = GGALMEHR.schattenriss({ az: s.sunAz, el: s.sunEl }, GGALMEHR.breite()),
      a = q.riss.geometry.attributes.position;
    let n = 0;
    for (let i = 1; i + 1 < P.length && n < 94; i++)
      for (const p of [P[0], P[i], P[i + 1]]) a.setXYZ(n++, p[0], 0, -p[1]);
    a.needsUpdate = true;
    q.riss.geometry.setDrawRange(0, n);
    return true;
  }
  // ---------------- v65-dinge: what stands on wheels or reaches over a length follows the ground (hang: [half across, half deep] – the four places where it touches the ground, in its
  // own frame): on a drive that rises a car stands as the drive does, not level with two wheels in the air, and on the paving, not on the lawn three centimetres below. Asked
  // four times in two seconds, since the way may be laid after the car is parked; nothing is drawn anew as long as nothing has changed.
  const HOCH = new THREE.Vector3(0, 1, 0),
    [N, V] = [new THREE.Vector3(), new THREE.Vector3()],
    [QA, QB] = [new THREE.Quaternion(), new THREE.Quaternion()];
  // how thick the way or the place is that lies at (x, y), over the ground (gb_weg3d.js hebe keeps it): who walks on it is carried by squares, each level in itself and with gaps
  // on the outside of a bend, so a wheel does not ask them
  function dicke(x, y) {
    let d = 0;
    for (const L of GB3D.LIVE.values()) {
      const f = L.hubWeg && L.hubWeg.length && L.B.foot && L.B.foot.form;
      if (!f || !f.length) continue;
      const [e] = GBFORM.eigen(L.it, [[x, y]]);
      if ((Array.isArray(f[0][0]) ? f : [f]).some(P => GBFORM.drin(P, e[0], e[1]))) d = Math.max(d, L.hubWeg[0]);
    }
    return d;
  }
  function neige(m, q) {
    const t = GGINNEN.dinge(q.id).find(k => k.g === m);
    if (!t || !t.e) return false;
    m.parent.updateWorldMatrix(true, false); // (it may just have been put there: no picture was drawn since)
    QA.setFromAxisAngle(HOCH, (-(t.e.az - 90) * Math.PI) / 180);
    const [a, b] = q.hang,
      W4 = m.parent.matrixWorld,
      ort = [
        [-a, b],
        [a, b],
        [-a, -b],
        [a, -b],
      ].map(([x, y]) => {
        V.set(x, 0, -y).applyQuaternion(QA);
        V.x += t.e.x;
        V.z -= t.e.y;
        V.applyMatrix4(W4);
        const z = KERN.ground(V.x, -V.z);
        return [z, Math.max(z, Math.min(z + 0.3, floorAt(V.x, -V.z, z + 0.3)))];
      }),
      dick = dicke(m.matrixWorld.elements[12], -m.matrixWorld.elements[14]),
      belag = ort.map(q => q[1]),
      // (a way follows the ground; a deck is level whatever the ground below it does)
      eben = Math.max(...belag) - Math.min(...belag) < 0.015 && ort.every(q => q[1] - q[0] > dick - 0.005),
      Z = ort.map(q => (eben ? q[1] : q[0] + dick) - W4.elements[13]);
    let sa = (Z[1] + Z[3] - Z[0] - Z[2]) / (4 * a),
      sb = (Z[0] + Z[1] - Z[2] - Z[3]) / (4 * b);
    const y = (Z[0] + Z[1] + Z[2] + Z[3]) / 4 + (t.e.z || 0),
      // (steeper than 20° nothing stands: there it is held at that)
      k = Math.min(1, 0.36 / (Math.hypot(sa, sb) || 1));
    if (!Number.isFinite(y + sa + sb)) return false;
    [sa, sb] = [sa * k, sb * k];
    QA.multiply(QB.setFromUnitVectors(HOCH, N.set(-sa, 1, sb).normalize()));
    if (m.quaternion.angleTo(QA) < 0.002 && Math.abs(m.position.y - y) < 0.003) return false;
    m.quaternion.copy(QA);
    m.position.y = y;
    m.updateMatrixWorld(true);
    markDirty(true);
    return true;
  }
  KERN.on('gginnen:ding', ({ id, i }) => {
    const t = GGINNEN.dinge(id).find(q => q.i === i);
    if (!t || !t.g) return;
    if (t.d && t.d.hang) W.set(t.g, { teil: 'hang', id, i, s: 0, naechst: 0, hang: t.d.hang });
    t.g.traverse(m => {
      if (!m.isMesh || !m.userData.teil) return;
      W.set(m, { teil: m.userData.teil, id, i, s: (id * 0.37 + i * 1.7) % 6.28, naechst: 1, y0: m.position.y });
      // the water of a pump runs only while one pumps
      if (m.userData.teil === 'wasser') m.visible = false;
    });
    S.teile = W.size;
  });
  function tue(id, i, was) {
    if (was !== 'pumpen') return false;
    PUMPE.set(id + ':' + i, 3.4);
    S.pumpen++;
    return true;
  }
  let uhr = 0,
    acc = 0;
  KERN.tick(dt => {
    if (!W.size) return;
    uhr += dt;
    acc += dt;
    if (acc < 0.03) return;
    const d0 = acc;
    acc = 0;
    let was = false;
    const w = wind();
    for (const [m, q] of W) {
      if (!m.parent || !m.parent.parent) {
        W.delete(m);
        S.teile = W.size;
        continue;
      }
      const e = m.matrixWorld.elements,
        d = Math.hypot(e[12] - cam.position.x, e[13] - cam.position.y, e[14] - cam.position.z),
        P = PUMPE.get(q.id + ':' + q.i) || 0;
      if (q.teil === 'hang') {
        if ((q.naechst -= d0) > 0) continue;
        q.naechst = d > 60 ? 2 : 0.5;
        if (neige(m, q)) was = true;
      } else if (q.teil === 'norden') {
        if ((q.naechst -= d0) > 0) continue;
        q.naechst = d > 40 ? 3 : d > 12 ? 1 : 0.25;
        if (sonnenuhr(m, q)) was = true;
      } else if (q.teil === 'windspiel') {
        if (d > 12) continue;
        const a = 0.03 + 0.11 * w,
          b = Math.sin(uhr * 1.9 + q.s) * (0.6 + 0.4 * Math.sin(uhr * 0.37 + q.s * 2));
        m.rotation.set(a * b, 0.5 * Math.sin(uhr * 0.31 + q.s), a * 0.8 * Math.sin(uhr * 1.63 + q.s * 1.7));
        q.naechst -= d0 * (0.35 + 1.6 * w * Math.abs(b));
        if (q.naechst <= 0) {
          q.naechst = 0.7 + Math.random() * 2.6;
          ton([e[12], -e[14]], Math.floor(Math.random() * 6), 0.5 + 0.5 * Math.random());
          if (Math.random() < 0.45) ton([e[12], -e[14]], Math.floor(Math.random() * 6), 0.4);
        }
        was = true;
      } else if (q.teil === 'wiegt') {
        // a bench that hangs from its frame: the wind rocks it a little
        if (d > 12) continue;
        m.rotation.x = (0.006 + 0.03 * w) * Math.sin(uhr * 2.3 + q.s) * (0.65 + 0.35 * Math.sin(uhr * 0.29 + q.s));
        was = true;
      } else if (q.teil === 'schwengel') {
        const z = P > 0 ? Math.sin((3.4 - P) * 5.6) : 0,
          soll = P > 0 ? -0.36 + 0.36 * z : 0;
        if (Math.abs(m.rotation.x - soll) > 0.002) {
          m.rotation.x += (soll - m.rotation.x) * 0.45;
          was = true;
        }
      } else if (q.teil === 'wasser') {
        const an = P > 0 && P < 2.9;
        if (m.visible !== an) {
          m.visible = an;
          was = true;
          if (an) wasser([e[12], -e[14]], 2.8);
        }
        if (an) {
          m.scale.set(0.8 + 0.25 * Math.sin(uhr * 23), 1, 0.8 + 0.25 * Math.cos(uhr * 19));
          was = true;
        }
      }
    }
    for (const [k, v] of PUMPE) {
      if (v - d0 <= 0) PUMPE.delete(k);
      else PUMPE.set(k, v - d0);
    }
    if (was) markDirty(false, true);
  }, 'gg/gg_dinge_tun');
  return { S, W, tue, wind };
})();
window.GGTUN = GGTUN;
