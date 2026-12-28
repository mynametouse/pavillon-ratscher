// ===================== natur-bach: the things at the brook in use – sitting at the water, the wheel, the splashing, the lights (GGBACHLEBEN) =====================
// Looks at what stands at the bank (GB3D.LIVE, a few times a second, only the ids and places) and when it changed: seats become entries of the action
// button („Hinsetzen · Bank am Wasser“ – the look goes to the water), the lights are laid anew (gg/gg_bachlicht.js), a water wheel gets its axle,
// a step its splashing. What turns is the thing's own mesh ('u_rad'), taken out of the batches; it turns only while someone is near.
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { audio } from '../audio/audio.js';
import { PLAY, SFX } from '../game/play.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBUFER } from '../gbau/gb_bachufer.js';
import { GGBACHLICHT } from './gg_bachlicht.js';
export const GGBACHLEBEN = (() => {
  const S = { dinge: 0, sitze: 0, raeder: 0, stufen: 0 };
  let sig = '',
    acts = [],
    RAD = [], // { m: the wheel's mesh, p: its axle in the thing's frame (three), om: rad/s, x, y }
    TON = []; // { name, x, y } the splashing
  const ufer = L => L.B.extra && L.B.extra.ufer;
  function sitz(L, n, k) {
    const id = 'ufer:sitz:' + L.it.id + ':' + k,
      lebt = () => {
        const l = GB3D.LIVE.get(L.it.id);
        return l && l.group.visible ? l : null;
      };
    KERN.act({
      id,
      r: 1.25,
      get prio() {
        // (as gg_nutzen.js: at a seat, sitting comes before taking the thing up)
        return -0.12 + (window.GGGRIFF && GGGRIFF.an && !(GGGRIFF.armiert && GGGRIFF.armiert()) ? 3 : 0);
      },
      label: () => (PLAY.seat || !lebt() ? null : 'Hinsetzen · ' + n.name),
      pos: () => {
        const l = lebt();
        if (!l) return null;
        const [x, y] = GB3D.toSite(l.r, n.x, n.y);
        return [x, y, KERN.ground(x, y) + n.z - 0.6];
      },
      gest3: null,
      run: () => {
        const l = lebt();
        if (!l) return;
        const [x, y] = GB3D.toSite(l.r, n.x, n.y);
        // who sits down puts the plan aside: nothing stays chosen, no colours of the zones on the meadow
        if (window.GG && window.GG.waehle) window.GG.waehle(null);
        if (window.GBAU && window.GBAU.select) window.GBAU.select(0);
        PLAY.sit({
          x,
          y,
          eye: KERN.ground(x, y) + n.z,
          yaw: (((l.it.az - 90 + (n.yaw || 0)) % 360) + 360) % 360,
          pitch: -9,
          kind: 'sit',
          leaveLabel: 'Aufstehen',
          onSit: () => {
            if (SFX.drop) SFX.drop();
            KERN.emit('ufer:sitzt', { id: l.it.id });
          },
          onLeave: () => KERN.emit('ufer:steht', { id: l.it.id }),
        });
      },
    });
    acts.push(id);
    S.sitze++;
  }
  function neu(D) {
    for (const id of acts) KERN.unact(id);
    acts = [];
    S.dinge = D.length;
    S.sitze = 0;
    RAD = [];
    const T = [];
    for (const L of D) {
      const U = ufer(L);
      (U.sitze || []).forEach((n, k) => sitz(L, n, k));
      if (U.rad) {
        const mat = GB3D.mat('u_rad', L.B.o),
          m = L.group.children.find(c => c.isMesh && c.material === mat);
        if (m) {
          m.frustumCulled = false; // (never into a batch: gbau/gb_buendel.js)
          const [x, y] = GB3D.toSite(L.r, U.rad.x, U.rad.y);
          RAD.push({
            m,
            p: new THREE.Vector3(U.rad.x, GBUFER.wasser(x, y) - L.gz + U.rad.z, -U.rad.y),
            om: U.rad.om,
            w: (L.it.id * 1.7) % 6.28,
            x,
            y,
          });
        }
      }
      if (U.klang) {
        const [x, y] = GB3D.toSite(L.r, U.klang.x, U.klang.y);
        T.push({ name: 'ufer:' + L.it.id, x, y, vol: U.klang.vol, rate: U.klang.rate });
      }
    }
    S.raeder = RAD.length;
    S.stufen = T.length;
    for (const t of TON) if (!T.some(q => q.name === t.name)) audio.stopLoop(t.name, 0.6);
    TON = T;
    dreh(0);
    GGBACHLICHT.neu();
  }
  const M1 = new THREE.Matrix4(),
    M2 = new THREE.Matrix4(),
    Y = new THREE.Vector3(0, 0, 1);
  // a wheel turned about its axle (the thing's local y: three's z)
  function dreh(dt) {
    for (const r of RAD) {
      r.w = (r.w + r.om * dt) % (2 * Math.PI);
      M1.makeTranslation(-r.p.x, -r.p.y, -r.p.z);
      M2.makeRotationAxis(Y, r.w).multiply(M1);
      M1.makeTranslation(r.p.x, r.p.y, r.p.z).multiply(M2);
      r.m.matrixAutoUpdate = false;
      r.m.matrix.copy(M1);
      r.m.matrixWorldNeedsUpdate = true;
      r.m.updateMatrixWorld(true);
    }
  }
  let acc = 0;
  KERN.tick(dt => {
    if (RAD.length) {
      const nah = RAD.some(r => Math.hypot(cam.position.x - r.x, cam.position.z + r.y) < 26);
      if (nah) {
        dreh(Math.min(dt, 0.1));
        markDirty(false, true);
      }
    }
    acc += dt;
    if (acc < 0.35) return;
    acc = 0;
    const D = [];
    let s = '';
    for (const L of GB3D.LIVE.values()) {
      if (!ufer(L)) continue;
      D.push(L);
      // (its height, too: when the ground under it is shaped, the axle of the wheel goes along)
      s += L.group.id + ':' + L.it.x + ',' + L.it.y + ',' + L.it.az + ',' + L.gz + (L.group.visible ? '+' : '-') + ';';
    }
    if (s !== sig) {
      sig = s;
      neu(D);
    }
    // the splashing starts when one comes near – and only when sounds are on (audio.js answers before that with nothing)
    for (const t of TON) {
      const d = Math.hypot(cam.position.x - t.x, cam.position.z + t.y);
      if (d < 30 && !audio.hasLoop(t.name))
        audio.loopAt(t.name, 'stream', t.x, t.y, { vol: t.vol, ref: 1.6, rate: t.rate });
      else if (d > 40 && audio.hasLoop(t.name)) audio.stopLoop(t.name, 0.6);
      else if (audio.hasLoop(t.name)) audio.moveLoop(t.name, t.x, t.y);
    }
  }, 'gg/gg_bachleben');
  return { S, raeder: () => RAD };
})();
window.GGBACHLEBEN = GGBACHLEBEN;
