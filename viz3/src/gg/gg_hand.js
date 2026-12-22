// ===================== echt-bauen: the people who build – they stand, walk, carry, kneel, climb, and their hands work (GGHAND) =====================
// Falko, 22.12.2026: „… zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück … umsetzen.“
// Everything in site coordinates: x east, y north, z up (metres, absolute), directions in compass degrees (0 north, 90 east), times in seconds.
//
//   GGHAND.umgebung({ scene, lade, boden, dirty, mat, cam })   once: where the figures live, how files load, the ground, materials, camera
//       lade(art, name) → Promise: ('figur', 'player_m') → { scene } · ('clips', 'pclips_m') → JSON · ('modell', 'rusted_spade_01') → Object3D
//       boden(x, y) → z · dirty() → draw again · mat({ color, roughness, metalness }) → material (app: core/assets.js plain) · cam: camera | null
//   F = GGHAND.figur('falko' | 'christoph' | 'sarah' | 'ronald')   loads on first call; F.da() → true when it can be seen
//   F.g                       the figure as a group in the scene; F.g.visible belongs to the caller; hidden or far away nothing is worked out
//   per picture, in this order:
//   F.stelle(x, y, z, az)     stands there at once (z: height of the feet)
//   F.geh([x, y, z, az?], dt) the place on its way now: steps from the way covered, looks where it goes; a jump over 1 m is like stelle
//   F.traegt(obj, { l, r, lokal? } | null)   the hands on a part that the caller moves; l, r: [x, y, z] in site coordinates (lokal: true → in the
//                             part's own frame, then once is enough); without points it takes hold at the edge by itself
//   F.griff(art, { an, n, teil, seite, dauer, boden }, t)   works at an = [x, y, z], n = [nx, ny] from there to the person; t: seconds since it began
//       seite: 'oben' | 'vorn' | 'unten' – from where the tool works (else: from above below chest height, from the front above it)
//       → { treffer: how many blows so far, tief: 0…1 how far the tool is in, rel: [dx, dy, dz] a part being set is still away from its place }
//   F.ruhe([x, y, z]?)        stands and looks there
//   F.takt(dt)                works out the picture
//   GGHAND.schlaege(art) → { takt: seconds of one round, bei: [seconds of the blows in a round] }  (sounds)
//   GGHAND.abstand(art, h) → metres from `an` at which the figure stands best (h: height of `an` over the feet)
//   F.mess → { hand: metres hand–handle, spitze: metres tool–place, gelenk: degrees of the wrist, fuss: metres a standing foot is off }  (tests)
// Files: gg_hand_rig.js (skeleton, arms, legs), gg_hand_griffe.js (what the hands do, per art), gg_werkzeug.js (the tools).
import * as THREE from 'three';
import { GGRIG } from './gg_hand_rig.js';
import { GGWERKZEUG } from './gg_werkzeug.js';
import { GGGRIFFE } from './gg_hand_griffe.js';
export const GGHAND = (() => {
  const { clamp, glatt, basis } = GGRIG;
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const D2R = Math.PI / 180;
  const PERSON = {
    falko: { name: 'Falko', figur: 'player_m', clips: 'pclips_m', h: 1.8 },
    christoph: { name: 'Christoph', figur: 'player_christoph', clips: 'pclips_m', h: 1.78 },
    sarah: { name: 'Sarah', figur: 'player_sarah', clips: 'pclips_f', h: 1.68 },
    ronald: { name: 'Ronald', figur: 'ronald_rb', clips: 'pclips_m', h: 1.76 },
  };
  const WER = ['falko', 'christoph', 'sarah', 'ronald']; // GRIFF.wer
  const WEIT = 60; // metres from the camera beyond which a figure keeps its last pose
  let U = null;
  const FIG = {};
  const ART = GGGRIFFE.ART;
  function umgebung(u) {
    U = Object.assign(U || { boden: () => 0, dirty: () => {}, mat: o => new THREE.MeshStandardMaterial(o), cam: null }, u);
    return U;
  }
  function figur(id) {
    const key = typeof id === 'number' ? WER[id] : id;
    if (FIG[key]) return FIG[key];
    const P = PERSON[key];
    if (!P) return null;
    const F = (FIG[key] = neu(P));
    if (U && U.lade)
      Promise.all([U.lade('figur', P.figur), U.lade('clips', P.clips)])
        .then(([gl, set]) => {
          F.baue(gl.scene, set, { h: P.h });
          U.dirty();
        })
        .catch(e => {
          F.fehler = String((e && e.message) || e);
          console.warn('gg_hand', key, e);
        });
    return F;
  }
  // ---- scratch ----
  const _q = new QT(),
    _q2 = new QT(),
    _qy = new QT(),
    _a = new V3(),
    _b = new V3(),
    _c = new V3(),
    _d = new V3(),
    _T = new V3(),
    _m = new THREE.Matrix4(),
    _m2 = new THREE.Matrix4(),
    _s = new V3(),
    X = new V3(1, 0, 0),
    Y = new V3(0, 1, 0),
    Z = new V3(0, 0, 1);
  // a goal of a hand: see GGRIG greife; w: how much of it (0: the arm hangs)
  const zielNeu = () => ({
    w: 0, P: new V3(), t: new V3(1, 0, 0), f: null, fl: null, r: 0.015, h: 'greif', h2: null, hw: 0, teil: null,
    _f: new V3(0, 0, 1), _fl: new V3(),
  });
  const fussNeu = x => ({ x, z: 0, y: 0, yaw: 0, ferse: 0, knie: false, kx: x, kz: 0 });
  // the posture that a grip asks for: hips (hx left, hy times the standing height, hz ahead; pp, py, pr pitch, yaw, roll), trunk on top of them
  // (tp, ty, tr), feet, look, hands. Angles in rad: pitch forward, yaw to the left, roll to the right are positive.
  const haltungNeu = () => ({
    hx: 0, hy: 1, hz: 0, pp: 0, py: 0, pr: 0, tp: 0, ty: 0, tr: 0, fL: fussNeu(0.13), fR: fussNeu(-0.13), knieAus: 0.18,
    blick: new V3(), blickW: 0, L: zielNeu(), R: zielNeu(), reich: 1,
  });
  function haltungLeer(H) {
    H.hx = H.hz = H.pp = H.py = H.pr = H.tp = H.ty = H.tr = H.blickW = 0;
    H.hy = 1;
    H.knieAus = 0.18;
    H.reich = 1;
    for (const [f, x] of [
      [H.fL, 0.13],
      [H.fR, -0.13],
    ]) {
      f.x = f.kx = x;
      f.z = f.y = f.ferse = f.kz = 0;
      f.yaw = Math.sign(x) * 0.16;
      f.knie = false;
    }
    for (const h of [H.L, H.R]) {
      h.w = h.hw = 0;
      h.f = h.fl = h.h2 = h.teil = null;
      h.r = 0.015;
      h.h = 'greif';
    }
    return H;
  }

  function neu(P) {
    const g = new THREE.Group();
    g.name = 'bautrupp ' + P.name;
    if (U && U.scene) U.scene.add(g);
    // where the caller put it (x, y, z, az); ox, oy: a step aside that a grip takes (≤ 0,35 m); oz: up on a ladder
    const S = { x: 0, y: 0, z: 0, az: 0, da: false, t: 0, weg: 0, geh: 0, rief: 0, vx: 0, v: 0, art: null, blick: null };
    const FR = { x: 0, y: 0, z: 0, az: 0 }; // the frame of the figure in this picture
    let R = null,
      A = null, // poses: standing, walking, the result, the one before a change
      W = null,
      E = null,
      V = null,
      BAS = null;
    const H = haltungNeu();
    const wz = {}; // the tools of this figure by name
    let T = null, // what it carries
      K = null, // the grip that runs (gg_hand_griffe.js)
      Kkey = '';
    const UE = { w: 1, dauer: 0.5, root: new V3(), rq: new QT(), L: new V3(), R: new V3(), Lq: new QT(), Rq: new QT(), neu: true };
    const mess = { hand: 0, spitze: 0, gelenk: 0, dreh: 0, fuss: 0 };
    const erg = { treffer: 0, tief: 0, rel: [0, 0, 0] };

    // ---- frames: site ↔ figure ----
    const qF = (az, out) => out.setFromAxisAngle(Y, Math.PI - az * D2R);
    function rahmen(x, y, z, az) {
      FR.x = x;
      FR.y = y;
      FR.z = z;
      FR.az = az;
    }
    // a site point → the figure's frame (x left, y up, z ahead)
    function hin(x, y, z, out) {
      const a = FR.az * D2R,
        s = Math.sin(a),
        c = Math.cos(a),
        dx = x - FR.x,
        dy = y - FR.y;
      return out.set(-(dx * c - dy * s), z - FR.z, dx * s + dy * c);
    }
    // three's world ↔ figure frame
    function weltZu(v) {
      _qy.setFromAxisAngle(Y, Math.PI - FR.az * D2R).invert();
      v.x -= FR.x;
      v.y -= FR.z;
      v.z += FR.y;
      return v.applyQuaternion(_qy);
    }
    function zuWelt(v) {
      _qy.setFromAxisAngle(Y, Math.PI - FR.az * D2R);
      v.applyQuaternion(_qy);
      v.x += FR.x;
      v.y += FR.z;
      v.z -= FR.y;
      return v;
    }

    // ---- the body ----
    function rumpf() {
      const n = R.n;
      _q.setFromAxisAngle(Y, H.py).multiply(_q2.setFromAxisAngle(X, H.pp)).multiply(_q2.setFromAxisAngle(Z, H.pr));
      R.setzeW(n.Root, _q.multiply(R.wurzelQ));
      n.Root.wp.set(H.hx, H.hy * R.mass.wurzel, H.hz);
      n.Root.off.copy(n.Root.wp).sub(n.Root.p.wp).applyQuaternion(_q2.copy(n.Root.p.wq).invert());
      R.fkJ(n.Hips);
      R.fkJ(n.Spine);
      _a.set(1, 0, 0).applyAxisAngle(Y, H.py); // the pelvis' lateral axis
      for (const j of [n.Spine1, n.Spine2]) {
        j.q.fromArray(BAS, j.i * 4);
        R.fkJ(j);
        R.dreh(j, _a.x, _a.y, _a.z, H.tp * 0.5);
        R.dreh(j, 0, Math.cos(H.pp), Math.sin(H.pp), H.ty * 0.5);
        _b.crossVectors(_a, Y);
        R.dreh(j, _b.x, _b.y, _b.z, H.tr * 0.5);
      }
      for (const j of [n.Neck, n.LeftShoulder, n.LeftArm, n.RightShoulder, n.RightArm]) {
        if (j !== n.LeftArm && j !== n.RightArm) j.q.fromArray(BAS, j.i * 4);
        R.fkJ(j);
      }
      R.fkJ(R.bein.L.A);
      R.fkJ(R.bein.R.A);
    }
    // a knee on the ground stays where it is: the hips swing over it
    function aufKnien() {
      const f = H.fR.knie ? H.fR : H.fL.knie ? H.fL : null;
      if (!f) return;
      const L1 = R.bein.R.L1,
        dy = H.hy * R.mass.wurzel - KNIE();
      H.hz = f.kz - Math.sqrt(Math.max(0.0004, L1 * L1 - Math.min(dy, L1 * 0.999) ** 2));
    }
    const KNIE = () => 0.058 * (P.h / 1.8);
    // the trunk goes after the hands where the arms are too short: bends, the hips come along, the knees give way
    function reich() {
      let cx = 0,
        cy = 0,
        cz = 0,
        c = 0;
      for (const [z, G] of [
        [H.L, R.arm.L],
        [H.R, R.arm.R],
      ]) {
        if (!z.w) continue;
        _d.subVectors(z.P, G.A.wp);
        const l = _d.length(),
          ue = (l - 0.06 - G.L * 0.95 - 0.02) * z.w;
        if (ue <= 0.002) continue;
        _d.multiplyScalar(ue / l);
        cx += _d.x;
        cy += _d.y;
        cz += _d.z;
        c++;
      }
      if (!c) return false;
      cx /= c;
      cy /= c;
      cz /= c;
      const n = R.n;
      _a.addVectors(n.LeftArm.wp, n.RightArm.wp).multiplyScalar(0.5).sub(n.Root.wp);
      const r2 = _a.y * _a.y + _a.z * _a.z;
      let th = (cz * _a.y - cy * _a.z) / r2;
      th = clamp(th, -0.4, 0.4);
      const max = 1.35 - H.tp - H.pp;
      th = Math.min(th, max);
      H.tp += th * 0.55;
      H.pp += th * 0.45;
      const ry = cy + _a.z * th,
        rz = cz - _a.y * th;
      if (H.fL.knie || H.fR.knie) H.hy = clamp(H.hy + ry / R.mass.wurzel, 0.3, 0.54);
      else {
        H.hy = clamp(H.hy + (ry * 0.9) / R.mass.wurzel, 0.45, 1);
        H.hz = clamp(H.hz + rz * 0.7, -0.35, 0.22);
      }
      H.hx += cx * 0.6;
      H.ty += clamp(((H.R.w ? 1 : 0) - (H.L.w ? 1 : 0)) * 0.6 * Math.hypot(cx, cz), -0.25, 0.25);
      return true;
    }
    const _fp = new V3(),
      _fq = new QT();
    // where the ankle is and how the foot turns for a foot of the posture; a heel that is up turns about the ball
    function fussZiel(sd, f, outP, outQ) {
      const F0 = R.fuss[sd];
      outQ.setFromAxisAngle(Y, f.yaw - F0.yaw * 0.6);
      _d.set(Math.sin(f.yaw), 0, Math.cos(f.yaw)); // the foot's way
      if (f.ferse) {
        const s = Math.sin(f.ferse),
          c = Math.cos(f.ferse),
          y = F0.h - F0.zehH,
          l = F0.zeh; // ankle against the ball: y up, l behind
        const yy = y * c + l * s,
          zz = y * s - l * c;
        outP.set(f.x + _d.x * (l + zz), f.y + F0.zehH + yy, f.z + _d.z * (l + zz));
        _s.crossVectors(Y, _d);
        outQ.premultiply(_q2.setFromAxisAngle(_s, f.ferse));
      } else outP.set(f.x, f.y + F0.h, f.z);
      outQ.multiply(F0.q);
    }
    const _knie = new V3();
    function beine() {
      for (const sd of ['L', 'R']) {
        const f = sd === 'L' ? H.fL : H.fR,
          G = R.bein[sd],
          F0 = R.fuss[sd];
        if (f.knie) {
          // kneeling: knee at (kx, kz) on the ground, the toes tucked in behind it
          const al = 1.12,
            y = F0.h - F0.zehH,
            ay = F0.zehH + y * Math.cos(al) + F0.zeh * Math.sin(al),
            ky = KNIE();
          _knie.set(f.kx, ky, f.kz);
          _fp.set(f.kx * 1.05, ay, f.kz - Math.sqrt(Math.max(0.01, G.L2 * G.L2 - (ay - ky) ** 2)));
          _fq.setFromAxisAngle(Y, -F0.yaw * 0.8).premultiply(_q2.setFromAxisAngle(X, al)).multiply(F0.q);
          R.fkJ(G.A);
          _c.addVectors(G.A.wp, _fp).multiplyScalar(-0.5).add(_knie);
          R.setzeBein(sd, _fp, _fq, _c);
          zehen(sd, al);
        } else {
          fussZiel(sd, f, _fp, _fq);
          const k = sd === 'L' ? 1 : -1;
          _c.set(Math.sin(f.yaw * 0.7) + H.knieAus * k, 0, Math.cos(f.yaw * 0.7));
          R.setzeBein(sd, _fp, _fq, _c);
          if (f.ferse) zehen(sd, f.ferse);
        }
      }
    }
    // the toes stay flat on the ground while the heel is up
    function zehen(sd, w) {
      const z = R.n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'];
      if (!z) return;
      _s.set(1, 0, 0);
      R.dreh(z, 1, 0, 0, -Math.min(0.75, w * 0.8));
    }
    // an arm that hangs: from the shoulder down, the palm to the thigh
    const hang = zielNeu();
    function haengt(sd) {
      const G = R.arm[sd],
        k = sd === 'L' ? 1 : -1;
      R.schulter(sd, null);
      hang.P.copy(G.A.wp);
      hang.P.y -= G.L * 0.97 + 0.07;
      hang.P.x += 0.055 * k;
      hang.P.z += 0.05;
      hang._f.set(-0.05 * k, -1, 0.16).normalize();
      hang.t.set(-0.25 * k, 0.15, 1).normalize();
      hang.f = hang._f;
      hang.fl = null;
      hang.r = 0;
      R.greife(sd, hang);
      R.finger(sd, 'locker');
    }
    // ---- the hands on a part: the edge they lie on, from which side ----
    const _bx = new THREE.Box3(),
      _bz = new V3();
    function teilBox(o) {
      if (o.userData.ghBox) return o.userData.ghBox;
      const box = new THREE.Box3();
      o.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
      o.traverse(x => {
        if (!x.geometry) return;
        if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
        _bx.copy(x.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(inv, x.matrixWorld));
        box.union(_bx);
      });
      if (box.isEmpty()) box.set(new V3(-0.2, -0.05, -0.05), new V3(0.2, 0.05, 0.05));
      return (o.userData.ghBox = box);
    }
    const teilNeu = () => ({ p: new V3(), ax: 0, sig: 0, w: new V3(), a: new V3(), c: new V3() });
    const TG = { L: teilNeu(), R: teilNeu() };
    // the part's frame against the figure's, once per picture
    const TM = new THREE.Matrix4(),
      TI = new THREE.Matrix4();
    function teilRahmen() {
      _qy.setFromAxisAngle(Y, Math.PI - FR.az * D2R);
      _m.compose(_a.set(FR.x, FR.z, -FR.y), _qy, _b.set(1, 1, 1)).invert();
      TM.multiplyMatrices(_m, T.obj.matrixWorld);
      TI.copy(TM).invert();
    }
    function teilPunkte() {
      const b = teilBox(T.obj);
      b.getSize(_s);
      const d = [_s.x, _s.y, _s.z],
        o = [0, 1, 2].sort((i, j) => d[j] - d[i]); // longest first
      for (const sd of ['L', 'R']) {
        const q = TG[sd],
          pt = T.pkt && T.pkt[sd.toLowerCase()];
        if (pt) {
          if (T.lokal) q.p.set(pt[0], pt[1], pt[2]);
          else q.p.set(pt[0], pt[2], -pt[1]).applyMatrix4(_m2.copy(T.obj.matrixWorld).invert());
        } else {
          // by itself: along the longest side, as far apart as the shoulders (or at the ends of something short)
          b.getCenter(q.p);
          const h = Math.min(d[o[0]] / 2, 0.3);
          _c.setComponent(o[0], 1);
          _c.set(0, 0, 0).setComponent(o[0], h);
          // which end is on the left
          _d.copy(_c).transformDirection(TM);
          q.p.addScaledVector(_c, (_d.x >= 0 ? 1 : -1) * (sd === 'L' ? 1 : -1));
        }
        // the edge: the long side on which the point is not at the end
        let ax = o[0];
        if (d[o[1]] > 0.24) {
          b.getCenter(_c);
          const e0 = Math.abs(q.p.getComponent(o[0]) - _c.getComponent(o[0])) / (d[o[0]] / 2 || 1),
            e1 = Math.abs(q.p.getComponent(o[1]) - _c.getComponent(o[1])) / (d[o[1]] / 2 || 1);
          if (e0 > e1 && e0 > 0.8) ax = o[1];
        }
        if (q.ax !== ax) {
          q.ax = ax;
          q.sig = 0;
        }
        // into the part's middle line across the edge, where the edge is thin enough to be in the fist
        b.getCenter(_c);
        for (const i of [0, 1, 2]) if (i !== ax && d[i] <= 0.24) q.p.setComponent(i, _c.getComponent(i));
      }
    }
    function teilZiel(sd, z) {
      const q = TG[sd],
        b = T.obj.userData.ghBox;
      q.a.set(0, 0, 0).setComponent(q.ax, 1).transformDirection(TM);
      z.P.copy(q.p).applyMatrix4(TM);
      z.f = z.fl = null;
      const probe = sig => {
        z.t.copy(q.a).multiplyScalar(sig);
        z.r = 0.02;
        for (let i = 0; i < 2; i++) {
          R.greife(sd, z);
          // how far the part's skin is from the point towards the palm
          _c.copy(R.hand[sd].innen).applyQuaternion(R.hand[sd].H.wq).negate();
          _d.copy(_c).transformDirection(TI);
          let l = 9;
          for (let k = 0; k < 3; k++) {
            const v = _d.getComponent(k);
            if (Math.abs(v) < 0.2 || k === q.ax) continue;
            l = Math.min(l, ((v > 0 ? b.max : b.min).getComponent(k) - q.p.getComponent(k)) / v);
          }
          z.r = clamp(l, 0.004, 0.14);
        }
        R.greife(sd, z);
        const M = R.mess[sd];
        return (M.w / 35) ** 2 + (M.tw / 75) ** 2 + (M.d / 0.03) ** 2;
      };
      if (!q.sig) {
        const p = probe(1),
          m = probe(-1);
        q.sig = p <= m ? 1 : -1;
      }
      probe(q.sig);
      R.finger(sd, z.r < 0.03 ? 'greif' : z.r < 0.05 ? 'rund' : 'haken');
    }
    function arme() {
      R.brustkorb();
      mess.hand = mess.gelenk = mess.dreh = 0;
      for (const sd of ['L', 'R']) {
        const z = H[sd];
        if (!z.w) {
          haengt(sd);
          continue;
        }
        if (z.teil) teilZiel(sd, z);
        else {
          R.greife(sd, z);
          R.finger(sd, z.h, z.h2, z.hw);
        }
        const M = R.mess[sd];
        mess.hand = Math.max(mess.hand, M.d);
        mess.gelenk = Math.max(mess.gelenk, M.w);
        mess.dreh = Math.max(mess.dreh, Math.abs(M.tw));
      }
    }
    // the head turns to what it looks at: a third the neck, the rest the head, no further than a neck can
    function kopf(ziel, w) {
      const n = R.n;
      n.Head.q.fromArray(BAS, n.Head.i * 4);
      R.fkJ(n.Head);
      if (!w) return;
      const drehe = (j, k) => {
        _a.copy(n.Head.wp);
        _a.y += 0.09;
        _b.subVectors(ziel, _a).normalize();
        _c.copy(R.nase).applyQuaternion(n.Head.wq);
        _d.crossVectors(_c, _b);
        const s = _d.length();
        if (s < 1e-4) return;
        _d.multiplyScalar(1 / s);
        const an = Math.min(Math.atan2(s, _c.dot(_b)), k === 1 ? 0.95 : 1.35) * k * w;
        R.dreh(j, _d.x, _d.y, _d.z, an);
      };
      drehe(n.Neck, 0.3);
      R.fkJ(n.Head);
      drehe(n.Head, 1);
    }
    function koerper() {
      R.setze(BAS);
      for (let i = 0; i < 5; i++) {
        aufKnien();
        rumpf();
        if (!H.reich || !reich()) break;
      }
      beine();
      if (K && K.nachBeinen) K.nachBeinen(H, R);
      kopf(H.blick, H.blickW);
      // (the neck carries the collar bones: the arms after it)
      arme();
    }

    // ---- standing and walking: the clips ----
    function geher(dt) {
      const w = S.geh;
      const idle = R.clip('idle'),
        walk = R.clip('walk');
      R.probe(idle, S.t * 0.85 + P.h * 7, A);
      A[R.NB * 4 + 1] += dyVon(idle);
      if (w > 0.001 && walk) {
        const l = walk.weg * R.s;
        R.probe(walk, (S.weg / l) * walk.d, W);
        W[R.NB * 4 + 1] += dyVon(walk);
        if (w < 0.999) R.mische(A, W, glatt(w), A);
        else A.set(W);
      }
      R.setze(A);
      R.fk();
      R.brustkorb();
      if (T) {
        teilRahmen();
        for (const sd of ['L', 'R']) {
          H[sd].teil = T.obj;
          H[sd].w = 1;
          teilZiel(sd, H[sd]);
        }
      }
      if (S.blick && w < 0.9) {
        hin(S.blick[0], S.blick[1], S.blick[2], H.blick);
        if (H.blick.z > -0.2) kopfDrauf(H.blick, (1 - w) * 0.8);
      }
    }
    // the head over a clip's own pose
    function kopfDrauf(ziel, w) {
      const n = R.n;
      _a.copy(n.Head.wp);
      _a.y += 0.09;
      _b.subVectors(ziel, _a).normalize();
      _c.copy(R.nase).applyQuaternion(n.Head.wq);
      _d.crossVectors(_c, _b);
      const s = _d.length();
      if (s < 1e-4) return;
      _d.multiplyScalar(1 / s);
      R.dreh(n.Head, _d.x, _d.y, _d.z, Math.min(Math.atan2(s, _c.dot(_b)), 0.9) * w);
    }
    // a clip made for longer or shorter legs: how much it has to come up so that the lowest foot of its round stands on the ground
    function dyVon(C) {
      if (C.dyDa) return C.dy;
      C.dyDa = true;
      let lo = 9;
      for (let i = 0; i < 16; i++) {
        R.probe(C, (C.d * i) / 16, V);
        R.setze(V);
        R.fk();
        for (const sd of ['L', 'R']) {
          const F0 = R.fuss[sd],
            Fu = R.bein[sd].E,
            Ze = R.n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'];
          lo = Math.min(lo, Fu.wp.y - F0.h, Ze.wp.y - F0.zehH);
        }
      }
      return (C.dy = clamp(-lo, -0.05, 0.05));
    }

    // ---- from one posture into the next: the feet step, the rest flows ----
    function merke() {
      // the picture of now in site terms
      R.lies(V);
      qF(FR.az, _q);
      UE.rq.multiplyQuaternions(_q, R.n.Root.wq);
      zuWelt(UE.root.copy(R.n.Root.wp));
      for (const sd of ['L', 'R']) {
        const Fu = R.bein[sd].E;
        zuWelt(UE[sd].copy(Fu.wp));
        UE[sd + 'q'].multiplyQuaternions(qF(FR.az, _q), Fu.wq);
      }
      UE.w = 0;
    }
    const _zL = new V3(),
      _zR = new V3(),
      _zLq = new QT(),
      _zRq = new QT(),
      _kL = new V3(),
      _kR = new V3();
    function uebergang(dt) {
      if (UE.w >= 1) return;
      UE.w = Math.min(1, UE.w + Math.max(0, dt) / UE.dauer);
      const w = glatt(UE.w);
      if (w >= 1) return;
      const n = R.n;
      R.fk();
      const Zi = { L: _zL, R: _zR },
        Zq = { L: _zLq, R: _zRq },
        Kn = { L: _kL, R: _kR };
      for (const sd of ['L', 'R']) {
        const G = R.bein[sd];
        Zi[sd].copy(G.E.wp);
        Zq[sd].copy(G.E.wq);
        Kn[sd].copy(G.M.wp).sub(_a.addVectors(G.A.wp, G.E.wp).multiplyScalar(0.5));
      }
      _b.copy(n.Root.wp);
      _q2.copy(n.Root.wq);
      // the root of before in the frame of now
      weltZu(_c.copy(UE.root)).lerp(_b, w);
      qF(FR.az, _q).invert().multiply(UE.rq).slerp(_q2, w);
      R.lies(E);
      R.mische(V, E, w, E);
      R.setze(E);
      R.setzeW(n.Root, _q);
      n.Root.wp.copy(_c);
      n.Root.off.copy(_c).sub(n.Root.p.wp).applyQuaternion(_q2.copy(n.Root.p.wq).invert());
      R.fk(1);
      for (const sd of ['L', 'R']) {
        // one foot after the other, lifted a little when it has a way to go
        const v = sd === 'R' ? glatt(UE.w / 0.62) : glatt((UE.w - 0.38) / 0.62);
        weltZu(_c.copy(UE[sd]));
        const weg = _c.distanceTo(Zi[sd]);
        _c.lerp(Zi[sd], v);
        _c.y += Math.min(0.09, weg * 0.35) * Math.sin(Math.PI * v);
        qF(FR.az, _q).invert().multiply(UE[sd + 'q']).slerp(Zq[sd], v);
        _d.copy(Kn[sd]);
        if (_d.lengthSq() < 1e-4) _d.set(0, 0, 1);
        _d.z += 0.05;
        R.setzeBein(sd, _c, _q, _d);
      }
      R.fk(R.n.Neck.i + 1); // (arms again under the mixed trunk)
    }

    // ---- the grip ----
    function griffStart(art, o) {
      const D = ART[art] || ART.halten;
      const k = (K = { art, D, o, H, R, F, S, erg, h: P.h, sk: P.h / 1.8, A: new V3(), d: new V3(), t0: 0, w: null, W: null, u: 0, seite: null });
      const b = o.boden != null ? o.boden : S.z;
      k.u = o.an[2] - b;
      k.boden = b;
      k.sp = R.mass.schulter;
      D.stand(k, GGGRIFFE);
      // where it stands: at the grip's own distance from the place, but no more than a step from where the caller put it
      const nx = o.n[0],
        ny = o.n[1],
        az = Math.atan2(-nx, -ny) / D2R,
        rx = Math.cos(az * D2R),
        ry = -Math.sin(az * D2R); // to the figure's right
      let x = o.an[0] + nx * k.ab + rx * (k.quer || 0),
        y = o.an[1] + ny * k.ab + ry * (k.quer || 0);
      const dx = x - S.x,
        dy = y - S.y,
        l = Math.hypot(dx, dy);
      if (l > 0.36 && !o.frei) {
        x = S.x + (dx / l) * 0.36;
        y = S.y + (dy / l) * 0.36;
      }
      k.fr = { x, y, z: b + (k.hoch || 0), az };
      if (k.werk && !wz[k.werk]) {
        const w = GGWERKZEUG.hol(k.werk, U);
        if (w) {
          wz[k.werk] = w;
          R.inner.add(w.g);
          w.g.visible = false;
        }
      }
      k.W = k.werk ? wz[k.werk] : null;
      return k;
    }
    function griffBild(t) {
      const o = K.o;
      rahmen(K.fr.x, K.fr.y, K.fr.z, K.fr.az);
      hin(o.an[0], o.an[1], o.an[2], K.A);
      haltungLeer(H);
      if (T) teilRahmen();
      K.D.bewege(K, t, H, GGGRIFFE);
      if (T && K.D.teil)
        for (const sd of ['L', 'R']) {
          H[sd].teil = T.obj;
          H[sd].w = 1;
          H[sd].P.copy(TG[sd].p).applyMatrix4(TM);
        }
      koerper();
      mess.spitze = 0;
      if (K.W && K.spitze) {
        _a.set(0, 0, 0).applyQuaternion(K.W.g.quaternion).add(K.W.g.position);
        mess.spitze = _a.distanceTo(K.spitze);
      }
    }

    const F = {
      g,
      name: P.name,
      person: P,
      fehler: null,
      mess,
      da: () => S.da,
      baue(model, set, o) {
        R = F.rig = GGRIG.baue(model, set, o);
        g.add(R.g);
        A = R.pose();
        W = R.pose();
        E = R.pose();
        V = R.pose();
        // the upright base of all work: the trunk of the standing clip, the root as at rest
        BAS = R.pose();
        R.setze(R.ruhe);
        R.fk();
        R.wurzelQ = R.n.Root.wq.clone();
        R.nase = new V3(0, 0, 1).applyQuaternion(R.n.Head.wq.clone().invert());
        R.lies(BAS);
        model.traverse(x => {
          if (x.isMesh) {
            x.castShadow = !!(U && U.schatten);
            x.frustumCulled = false;
          }
        });
        S.da = true;
      },
      stelle(x, y, z, az) {
        const l = Math.hypot(x - S.x, y - S.y);
        if (l > 1) UE.w = 1;
        S.x = x;
        S.y = y;
        S.z = z;
        if (az != null) S.az = az;
      },
      geh(p, dt) {
        const dx = p[0] - S.x,
          dy = p[1] - S.y,
          l = Math.hypot(dx, dy);
        S.rief |= 1;
        S.art = null;
        if (l > 1) {
          F.stelle(p[0], p[1], p[2], p[3]);
          S.v = 0;
          return;
        }
        S.weg += l;
        const v = dt > 1e-4 ? l / dt : 0;
        S.v = v;
        let ziel = p[3];
        if (ziel == null) ziel = l > 0.002 ? Math.atan2(dx, dy) / D2R : S.az;
        let d = ((((ziel - S.az) % 360) + 540) % 360) - 180;
        S.az += d * Math.min(1, Math.max(0, dt) * 7);
        S.x = p[0];
        S.y = p[1];
        S.z = p[2];
      },
      traegt(obj, pkt) {
        if (!obj) {
          T = null;
          return;
        }
        const neuT = !T || T.obj !== obj;
        if (neuT) {
          T = { obj, pkt: null, lokal: false };
          TG.L.sig = TG.R.sig = 0;
        }
        if (pkt || neuT) {
          T.pkt = pkt || null;
          T.lokal = !!(pkt && pkt.lokal);
          T.neu = true;
        }
      },
      griff(art, o, t) {
        S.rief |= 2;
        S.art = art;
        S.o = o;
        S.tg = t;
        if (!R) return erg;
        // (the result belongs to t: worked out here from the grip's own times, the picture follows in takt)
        const D = ART[art] || ART.halten;
        if (D.stand0) D.stand0(o, t, erg);
        else GGGRIFFE.ergebnis(D, o, t, erg);
        return erg;
      },
      ruhe(blick) {
        S.rief |= 4;
        S.art = null;
        S.blick = blick || null;
      },
      takt(dt) {
        if (!R) return;
        S.t += Math.max(0, dt);
        const rief = S.rief;
        S.rief = 0;
        const laeuft = rief & 1 && !(rief & 2) && S.v > 0.04;
        S.geh = clamp(S.geh + (laeuft ? 1 : -1) * Math.max(0, dt) * 5, 0, 1);
        if (S.art && S.geh > 0) S.geh = 0;
        if (!g.visible || (U.cam && zuWeit())) {
          UE.w = 1;
          UE.neu = true;
          Kkey = '';
          return;
        }
        if (T && T.neu) {
          rahmen(S.x, S.y, S.z, S.az);
          teilRahmen();
          teilPunkte();
          T.neu = false;
        }
        const o = S.o,
          key = S.art ? S.art + '|' + o.an.join() + '|' + o.n.join() + '|' + (o.seite || '') + '|' + (o.boden ?? '') : '';
        if (key !== Kkey) {
          // something new begins: from the picture of now
          if (!UE.neu && dt > 0 && dt < 0.4 && (key || Kkey)) {
            merke();
            UE.dauer = 0.5;
          } else UE.w = 1;
          for (const k in wz) wz[k].g.visible = false;
          if (key) {
            griffStart(S.art, o);
            TG.L.sig = TG.R.sig = 0;
          } else K = null;
          Kkey = key;
        }
        if (K) griffBild(S.tg);
        else {
          rahmen(S.x, S.y, S.z, S.az);
          haltungLeer(H);
          geher(dt);
        }
        uebergang(dt);
        UE.neu = false;
        g.position.set(FR.x, FR.z, -FR.y);
        g.rotation.y = -FR.az * D2R;
        R.schreibe();
        if (K && K.W) K.W.g.visible = true;
        U.dirty();
      },
      _: { S, H, FR, get K() { return K; }, get T() { return T; }, wz },
    };
    function zuWeit() {
      _a.set(S.x, S.z + 1, -S.y);
      return _a.distanceToSquared(U.cam.position) > WEIT * WEIT;
    }
    return F;
  }
  const schlaege = art => {
    const D = ART[art];
    return { takt: (D && D.takt) || 0, bei: (D && D.bei) || [] };
  };
  const abstand = (art, h = 1) => {
    const D = ART[art];
    return D && D.abstand ? (typeof D.abstand === 'function' ? D.abstand(h) : D.abstand) : 0.6;
  };
  return { umgebung, figur, neu, schlaege, abstand, PERSON, WER, ARTEN: Object.keys(ART) };
})();
if (typeof window !== 'undefined') window.GGHAND = GGHAND;
