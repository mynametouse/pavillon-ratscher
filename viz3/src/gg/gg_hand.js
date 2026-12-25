// ===================== echt-bauen: the people who build – they stand, walk, carry, kneel, climb, and their hands work (GGHAND) =====================
// Falko, 22.12.2026: „… zeigen wie die Spielfigur oder Helfer samt Material und Vorbereitung das ganze Stück für Stück … umsetzen.“
// Everything in site coordinates: x east, y north, z up (metres, absolute), directions in compass degrees (0 north, 90 east), times in seconds.
//
//   GGHAND.umgebung({ scene, lade, boden, dirty, mat, cam, schatten })   once: where the figures live, how files load, the ground, materials, camera
//       lade(art, name) → Promise: ('figur', 'player_m') → { scene } · ('clips', 'pclips_m') → JSON · ('modell', 'spade') → Object3D (names of
//       viz3/model_alias.json) · boden(x, y) → z · dirty(shadow) → draw again (shadow: the platform came or went, the sun's map too) ·
//       mat({ color, roughness, metalness }) → material (app: core/assets.js plain) · cam: camera | null · schatten: figures and tools in the
//       sun's shadow map (the workbench; the app has a pass of its own for figures, npc/npc_real.js fsAdd)
//   F = GGHAND.figur('falko' | 'christoph' | 'sarah' | 'ronald')   loads on first call; F.da() → true when it can be seen
//   F.g                       the figure as a group in the scene; F.g.visible belongs to the caller; hidden or far away nothing is worked out
//   per picture, in this order:
//   F.stelle(x, y, z, az)     stands there at once (z: height of the feet)
//   F.geh([x, y, z, az?], dt) the place on its way now: steps from the way covered, looks where it goes; a jump over 1 m is like stelle
//   F.traegt(obj, { l, r, lokal?, oben? } | null)   the hands on a part that the caller moves; l, r: [x, y, z] in site coordinates (oben: from above, a handle; lokal: true → in the
//                             part's own frame, then once is enough); without points it takes hold at the edge by itself. Its size:
//                             obj.userData.kasten { a: [3 axes, long, second, thin; z up], l: [lengths] }, else its geometry; neither: l and r are the
//                             shafts of a barrow. As long as it is out of reach the figure waits with hanging arms
//   F.griff(art, { an, n, teil, seite, dauer, boden, ziel }, t)   works at an = [x, y, z], n = [nx, ny] from there to the person; t: seconds since it began
//       seite: 'oben' | 'vorn' | 'unten' – from where the tool works (else: from above below chest height, from the front above it)
//       film: how many seconds of the picture's own time it lasts (a time lapse: the body gets there faster; may be left out)
//       ziel (setzen, legen; may be left out): [x, y, z] where the middle of the part ends – the figure steps up to it, a platform gets its height
//       → { treffer: how many blows so far, tief: 0…1 how far the tool is in, rel: [dx, dy, dz] a part being set is still away from its place }
//   F.ruhe([x, y, z]?)        stands and looks there
//   F.behalte(on)             the tool of the last grip stays in the hand meanwhile (between two places of the same work; before F.takt, every picture)
//   F.frei({ L, R, an })      after stelle or geh, every picture: each hand on a place of its own, or null (it hangs; what it holds by traegt it keeps): { p: [x, y, z], art, f, n, r, oben }
//       art: 'flach' the palm on p · 'greif' round something at p (r: its radius) · 'spitz' the pointing finger's tip on p · 'haken' under an edge, 'kante' an edge between thumb and
//       fingers, 'rund', 'faust', 'locker'; f: the fingers' way, n: where the palm looks (both may be left out: as it is natural there; oben: from above). an: what he looks at.
//       'brett' round the edge of a board, nothing of the hand in the wood: p on the edge, halfway between the faces, f: the way into the board, n: from the fingers through it to the
//       thumb, r: half its thickness (0.015). Without f and n: a board carried before him, the thumbs on top
//       The trunk bends as far as the arms want it, the feet stand or walk; a place that jumps, another art: the hand goes there from where it is
//   F.takt(dt)                works out the picture
//   GGHAND.schlaege(art, dauer?) → { takt: seconds of one round, bei: [seconds of the blows in a round] }  (sounds). With dauer – the length of the
//       grip as in F.griff – as the grip is then played: rounds are fitted into that time, a short grip plays the essential part of one round
//   GGHAND.abstand(art, h) → metres from `an` at which the figure stands best (h: height of `an` over the feet)
//   F.mess → { hand: metres hand–handle, spitze: metres tool–place, gelenk: degrees of the wrist, fuss: metres a standing foot is off }  (tests)
// Files: gg_hand_rig.js (skeleton, arms, legs), gg_hand_griffe.js (what the hands do, per art), gg_werkzeug.js (the tools).
import * as THREE from 'three';
import { GGRIG } from './gg_hand_rig.js';
import { GGWERKZEUG } from './gg_werkzeug.js';
import { GGGRIFFE } from './gg_hand_griffe.js';
import './gg_hand_gesten.js'; // natur-trupp: drinking, signs (they join GGGRIFFE.ART)
import { GGDABEI } from './gg_hand_dabei.js'; // natur-trupp: the tool comes along in the hand
export const GGHAND = (() => {
  const { clamp, glatt, SEITEN } = GGRIG;
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const D2R = Math.PI / 180;
  const PERSON = {
    falko: { name: 'Falko', figur: 'player_m', clips: 'pclips_m', h: 1.8 },
    christoph: { name: 'Christoph', figur: 'player_christoph', clips: 'pclips_m', h: 1.78 },
    sarah: { name: 'Sarah', figur: 'player_sarah', clips: 'pclips_f', h: 1.68 },
    ronald: { name: 'Ronald', figur: 'ronald_rb', clips: 'pclips_m', h: 1.76 },
    // natur-trupp: two helpers – figures from the street, nobody in particular
    helfer: { name: 'Helfer', figur: 'vk_m16', clips: 'pclips_m', h: 1.8 },
    helferin: { name: 'Helferin', figur: 'vk_f12', clips: 'pclips_f', h: 1.67 },
  };
  const WER = ['falko', 'christoph', 'sarah', 'ronald', 'helfer', 'helferin']; // GRIFF.wer
  const WEIT = 60; // metres from the camera beyond which a figure keeps its last pose
  let U = null;
  const FIG = {};
  const ART = GGGRIFFE.ART;
  function umgebung(u) {
    U = Object.assign(
      U || { boden: () => 0, dirty: () => {}, mat: o => new THREE.MeshStandardMaterial(o), cam: null },
      u
    );
    GGWERKZEUG.umgebung(U);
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
    w: 0,
    P: new V3(),
    t: new V3(1, 0, 0),
    f: null,
    fl: null,
    r: 0.015,
    h: 'greif',
    h2: null,
    hw: 0,
    teil: null,
    kneif: false,
    qw: null,
    _f: new V3(0, 0, 1),
    _fl: new V3(),
  });
  const fussNeu = x => ({ x, z: 0, y: 0, yaw: 0, ferse: 0, knie: false, kx: x, kz: 0 });
  // the posture that a grip asks for: hips (hx left, hy times the standing height, hz ahead; pp, py, pr pitch, yaw, roll), trunk on top of them
  // (tp, ty, tr), feet, look, hands. Angles in rad: pitch forward, yaw to the left, roll to the right are positive.
  const haltungNeu = () => ({
    hx: 0,
    hy: 1,
    hz: 0,
    pp: 0,
    py: 0,
    pr: 0,
    tp: 0,
    ty: 0,
    tr: 0,
    fL: fussNeu(0.13),
    fR: fussNeu(-0.13),
    knieAus: 0.18,
    blick: new V3(),
    blickW: 0,
    L: zielNeu(),
    R: zielNeu(),
    reich: 1,
  });
  function haltungLeer(H) {
    H.hx = H.hz = H.pp = H.py = H.pr = H.tp = H.ty = H.tr = H.blickW = 0;
    H.hy = 1;
    H.knieAus = 0.18;
    H.reich = 1;
    for (let i = 0; i < 2; i++) {
      const f = i ? H.fR : H.fL,
        x = i ? -0.13 : 0.13;
      f.x = f.kx = x;
      f.z = f.y = f.ferse = f.kz = 0;
      f.yaw = Math.sign(x) * 0.16;
      f.knie = false;
    }
    for (const sd of SEITEN) {
      const h = H[sd];
      h.w = h.hw = 0;
      h.f = h.fl = h.h2 = h.teil = h.qw = null;
      h.kneif = false;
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
    const S = {
      x: 0,
      y: 0,
      z: 0,
      az: 0,
      da: false,
      t: 0,
      weg: 0,
      geh: 0,
      rief: 0,
      vx: 0,
      v: 0,
      art: null,
      blick: null,
    };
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
    const UE = {
      w: 1,
      dauer: 0.5,
      root: new V3(),
      rq: new QT(),
      L: new V3(),
      R: new V3(),
      Lq: new QT(),
      Rq: new QT(),
      neu: true,
    };
    const mess = { hand: 0, spitze: 0, gelenk: 0, dreh: 0, fuss: 0 };
    const erg = { treffer: 0, tief: 0, rel: [0, 0, 0] };
    const BK = { g: null, h: 0, x: 0, y: 0, z: 0, az: 0, an: false }; // the working platform under one's feet
    let schr = null; // the screw or nail that is being driven
    const DB = GGDABEI.neu(); // natur-trupp: the tools in the hands
    // whoever hides the figure hides the platform too, even if no picture is worked out any more
    let zuSehen = true;
    Object.defineProperty(g, 'visible', {
      get: () => zuSehen,
      set: an => {
        zuSehen = !!an;
        if (!zuSehen) bockWeg();
      },
    });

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
      for (const j of R.wirbel) {
        j.q.fromArray(BAS, j.i * 4);
        R.fkJ(j);
        R.dreh(j, _a.x, _a.y, _a.z, H.tp * 0.5);
        R.dreh(j, 0, Math.cos(H.pp), Math.sin(H.pp), H.ty * 0.5);
        _b.crossVectors(_a, Y);
        R.dreh(j, _b.x, _b.y, _b.z, H.tr * 0.5);
      }
      for (const j of R.guertel) {
        j.q.fromArray(BAS, j.i * 4);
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
      for (const sd of SEITEN) {
        const z = H[sd],
          G = R.arm[sd];
        if (!z.w) continue;
        _d.subVectors(z.P, G.A.wp);
        const l = _d.length(),
          ue = (l - (z.kneif ? 0.1 : 0.06) - G.L * 0.95 - 0.02) * z.w;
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
      let th = clamp((cz * _a.y - cy * _a.z) / r2, -0.4, 0.4);
      // first the back and the hips share it, a deep bend comes from the hips
      const kp = H.pp + H.tp < 0.7 ? 0.45 : 0.75,
        p0 = H.pp,
        t0 = H.tp;
      H.pp = clamp(H.pp + th * kp, -0.3, Math.max(p0, 1.3));
      H.tp = clamp(H.tp + th * (1 - kp), -0.3, Math.max(t0, 0.85));
      th = H.pp - p0 + (H.tp - t0) * 0.7;
      const ry = cy + _a.z * th,
        rz = cz - _a.y * th;
      // (on the knees the hips stay over them: sitting back on the heels would take the shoulders away from the work)
      if (H.fL.knie || H.fR.knie) H.hy = clamp(H.hy + (ry * 0.25) / R.mass.wurzel, R.mass.knie * 0.93, R.mass.knie);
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
      for (const sd of SEITEN) {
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
          _fq
            .setFromAxisAngle(Y, -F0.yaw * 0.8)
            .premultiply(_q2.setFromAxisAngle(X, al))
            .multiply(F0.q);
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
    // ---- the hands on a part: a box with its three axes (long, second, thin) in the frame of the object that the caller moves. The caller may
    // hand it in – obj.userData.kasten = { a: [[x, y, z], …] unit vectors, z up, l: [lengths] }, its middle the object's origin –, otherwise it
    // is read from the object's geometry ----
    const _bx = new THREE.Box3();
    function teilBox(o) {
      const u = o.userData;
      if (u.kasten) {
        if (!u.ghBox || u.ghVon !== u.kasten) {
          const i = [0, 1, 2].sort((p, q) => u.kasten.l[q] - u.kasten.l[p]);
          u.ghVon = u.kasten;
          u.ghBox = {
            c: new V3(),
            a: i.map(k => new V3(u.kasten.a[k][0], u.kasten.a[k][2], -u.kasten.a[k][1])),
            h: i.map(k => u.kasten.l[k] / 2),
          };
        }
        return u.ghBox;
      }
      if (u.ghBox && !u.ghVon) return u.ghBox;
      const box = new THREE.Box3();
      o.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
      o.traverse(x => {
        if (!x.geometry) return;
        if (!x.geometry.boundingBox) x.geometry.computeBoundingBox();
        box.union(_bx.copy(x.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(inv, x.matrixWorld)));
      });
      // nothing known and no places for two hands: a short squared timber across
      if (box.isEmpty())
        return { c: new V3(), a: [new V3(1, 0, 0), new V3(0, 1, 0), new V3(0, 0, 1)], h: [0.4, 0.04, 0.04] };
      box.getSize(_s);
      const d = [_s.x, _s.y, _s.z],
        i = [0, 1, 2].sort((p, q) => d[q] - d[p]);
      return (u.ghBox = {
        c: box.getCenter(new V3()),
        a: i.map(k => new V3().setComponent(k, 1)),
        h: i.map(k => d[k] / 2),
      });
    }
    // per hand: the place along the three axes, the axis the edge runs along, for a plate's edge the way into the plate (rand) or the face the
    // palm lies on (flach), the chosen turn of the hand round the edge
    // (z: the place chosen, u: where the hand is now – it slides there and never further along a bar than the arm reaches)
    const teilNeu = () => ({
      u: [0, 0, 0],
      u0: [0, 0, 0],
      z: [0, 0, 0],
      ax: 0,
      rand: 0,
      flach: 0,
      sig: 0,
      da: false,
      a: new V3(),
    });
    const TG = { L: teilNeu(), R: teilNeu() };
    const TM = new THREE.Matrix4(), // the part's frame against the figure's
      TQ = new QT();
    function teilRahmen() {
      _qy.setFromAxisAngle(Y, Math.PI - FR.az * D2R);
      _m.compose(_a.set(FR.x, FR.z, -FR.y), _qy, _b.set(1, 1, 1)).invert();
      TM.multiplyMatrices(_m, T.obj.matrixWorld);
      TM.decompose(_a, TQ, _s);
      if (T.box && (TG.L.da || TG.R.da)) teilNach();
    }
    const PLATTE = 0.24; // wider than a hand can go round
    const _ax = [new V3(), new V3(), new V3()],
      _mi = new V3();
    // a place on the part for a hand: along the axes u0, u1 (halves of the box at most), on an edge, a face or round a bar
    function setzPunkt(sd, u0, u1, wo) {
      const q = TG[sd],
        h = T.box.h,
        b = h[1] * 2 > PLATTE;
      const ax = wo === 'ende' ? 1 : 0,
        fl = wo === 'innen' ? -Math.sign(_ax[2].dot(_mi) || 1) : 0; // the face that looks at the body
      const u = [clamp(u0, -h[0], h[0]), b ? clamp(u1, -h[1], h[1]) : 0, 0];
      let rand = 0;
      if (b && !fl) {
        rand = Math.sign(u[1 - ax]) || -1;
        u[1 - ax] = rand * h[1 - ax];
      }
      if (fl) u[2] = fl * h[2];
      const neuA = q.ax !== ax || q.rand !== rand || q.flach !== fl || !q.war;
      if (neuA) {
        q.sig = 0;
        T.fest = false; // another edge: the hand lets go and takes hold anew
      }
      q.ax = ax;
      q.rand = rand;
      q.flach = fl;
      for (let i = 0; i < 3; i++) {
        q.u0[i] = neuA ? u[i] : q.u[i];
        q.z[i] = u[i];
        if (neuA) q.u[i] = u[i];
      }
      q.da = true;
    }
    // the hands on their way along the part; along a bar or an edge no further than the arm reaches from about where the shoulder is
    function teilNach() {
      if (T.holme) return;
      const b = T.box,
        w = glatt(T.ug),
        sk = P.h / 1.8;
      for (const sd of SEITEN) {
        const q = TG[sd];
        if (!q.da) continue;
        for (let i = 0; i < 3; i++) q.u[i] = q.u0[i] + (q.z[i] - q.u0[i]) * w;
        if (q.flach) continue;
        const k = sd === 'L' ? 1 : -1,
          h = b.h[q.ax];
        q.a.copy(b.a[q.ax]).transformDirection(TM);
        teilOrt(sd, _mi);
        const y = _mi.y;
        _mi.addScaledVector(q.a, -q.u[q.ax]); // the middle of that edge
        // the shoulder over the height of the hand there (it comes down with the knees)
        _d.set(0.19 * sk * k, clamp(y + 0.55 * sk, 0.78 * sk, R.mass.schulter), 0.1).sub(_mi);
        const s0 = _d.dot(q.a), // the nearest place on it
          quer2 = _d.lengthSq() - s0 * s0,
          r = Math.sqrt(Math.max(0.02, (0.63 * sk) ** 2 - quer2));
        q.u[q.ax] = clamp(clamp(q.u[q.ax], s0 - r, s0 + r), -h + 0.03, h - 0.03);
      }
      const L = TG.L,
        Re = TG.R;
      if (
        L.da &&
        Re.da &&
        !L.flach &&
        !Re.flach &&
        L.ax === Re.ax &&
        L.rand === Re.rand &&
        Math.abs(L.u[L.ax] - Re.u[L.ax]) < 0.16
      ) {
        // not one hand on the other
        const i = L.ax,
          h = b.h[i],
          m = (L.u[i] + Re.u[i]) / 2,
          s = Math.sign(L.z[i] - Re.z[i]) || 1;
        L.u[i] = clamp(m + 0.08 * s, -h + 0.03, h - 0.03);
        Re.u[i] = clamp(m - 0.08 * s, -h + 0.03, h - 0.03);
      }
    }
    // where one takes hold of it: by the caller's two points, or by itself – a bar across in front at both sides of the middle, a bar along the
    // side with the near hand at the hip and the far one ahead, a bar on the shoulder with one hand, a post with one hand over the other, a
    // plate at its side edges, under its lower edge, flat on its face
    function teilPunkte(eigen) {
      const b = (T.box = teilBox(T.obj)),
        h = b.h,
        sk = P.h / 1.8;
      // two places and no thing known between them: the shafts of a wheelbarrow, one in each hand
      T.holme = !!(T.pkt && T.pkt.l && T.pkt.r && !T.kasten && !T.obj.userData.ghBox);
      if (T.holme) {
        for (const sd of SEITEN) {
          TG[sd].da = true;
          TG[sd].rand = TG[sd].flach = TG[sd].sig = 0;
        }
        T.ug = 1;
        return;
      }
      for (let i = 0; i < 3; i++) _ax[i].copy(b.a[i]).transformDirection(TM);
      _mi.copy(b.c).applyMatrix4(TM);
      const platte = h[1] * 2 > PLATTE,
        pkt = T.pkt;
      T.ug = T.fest === undefined ? 1 : 0;
      T.fest = T.fest !== false;
      TG.L.war = TG.L.da;
      TG.R.war = TG.R.da;
      TG.L.da = TG.R.da = false;
      // walking with it the hands choose for themselves where the size is known; at a grip the caller's places count
      if (pkt && (pkt.l || pkt.r) && !(eigen && T.kasten)) {
        const uv = { L: null, R: null };
        for (const sd of SEITEN) {
          const pt = pkt[sd.toLowerCase()];
          if (!pt) continue;
          if (T.lokal) _d.set(pt[0], pt[1], pt[2]);
          else _d.set(pt[0], pt[2], -pt[1]).applyMatrix4(_m2.copy(T.obj.matrixWorld).invert());
          _d.sub(b.c);
          uv[sd] = [_d.dot(b.a[0]), _d.dot(b.a[1])];
        }
        if (uv.L && uv.R && Math.abs(_ax[0].x) < 0.5 && Math.abs(_ax[0].y) < 0.5) {
          // both on one side of the body, one behind the other: the far hand comes in front
          const vL = uv.L[0] * _ax[0].z,
            vR = uv.R[0] * _ax[0].z,
            rechts = _mi.x < 0;
          if (rechts ? vL < vR : vR < vL) [uv.L, uv.R] = [uv.R, uv.L];
        }
        for (const sd of SEITEN) {
          const u = uv[sd];
          if (!u) continue;
          let wo = 'kante';
          if (platte) {
            const e0 = h[0] - Math.abs(u[0]),
              e1 = h[1] - Math.abs(u[1]);
            wo = Math.min(e0, e1) > 0.09 ? 'innen' : e0 < e1 ? 'ende' : 'kante';
            if (wo === 'innen' && Math.abs(_ax[2].y) > 0.6) {
              // it lies flat: under the edge that is nearest to the body, not on top of it
              const a0 = Math.abs(_ax[0].z),
                a1 = Math.abs(_ax[1].z),
                i = a1 >= a0 ? 1 : 0;
              wo = i ? 'kante' : 'ende';
              u[i] = -(Math.sign(_ax[i].z) || 1) * h[i];
            }
          }
          setzPunkt(sd, u[0], u[1], wo);
        }
        return;
      }
      const quer = Math.abs(_ax[0].x),
        auf = Math.abs(_ax[0].y),
        sX = Math.sign(_ax[0].x) || 1,
        sY = Math.sign(_ax[0].y) || 1,
        sZ = Math.sign(_ax[0].z) || 1;
      // where along the long axis a level or a depth is
      const beiX = x => ((x - _mi.x) / (_ax[0].x || 1e-3)) * 1,
        beiY = y => (y - _mi.y) / (_ax[0].y || 1e-3),
        beiZ = z => (z - _mi.z) / (_ax[0].z || 1e-3);
      const nah = _mi.x < 0 ? 'R' : 'L',
        fern = nah === 'R' ? 'L' : 'R',
        einhand = pkt && (!pkt.l || !pkt.r); // the caller wants one hand on it
      if (!platte) {
        if (auf > 0.75) {
          // upright: one hand over the other
          const lo = _mi.y - h[0] * auf + 0.06,
            hi = _mi.y + h[0] * auf - 0.06,
            m = clamp(1.12 * sk, lo + 0.14, hi - 0.14);
          setzPunkt('R', beiY(m + 0.15), 0);
          setzPunkt('L', beiY(m - 0.15), 0);
        } else if (quer > 0.6) {
          const w = Math.min(h[0] * 0.84, 0.27 * sk),
            m = clamp(beiX(0) * sX, -h[0] + w, h[0] - w); // the middle of the body, as far as the bar goes
          setzPunkt('L', (m + w) * sX, 0);
          setzPunkt('R', (m - w) * sX, 0);
        } else if (_mi.y > R.mass.schulter - 0.02 && Math.abs(_mi.x) > 0.08) setzPunkt(nah, beiZ(0.36 * sk), 0);
        else if (Math.abs(_mi.x) < 0.1) {
          setzPunkt('R', beiZ(_mi.z * 0 + 0.3 * sk), 0);
          setzPunkt('L', beiZ(0.52 * sk), 0);
        } else {
          // the higher it is carried, the further ahead the near hand: the forearm under it, the elbow at the body
          const v = 0.24 * clamp((_mi.y / sk - 0.76) / 0.2, 0, 1) * sk;
          setzPunkt(nah, beiZ(v), 0);
          if (!einhand) setzPunkt(fern, beiZ(v + 0.27 * sk), 0);
        }
        return;
      }
      const dv = Math.abs(_ax[2].z),
        ds = Math.abs(_ax[2].x);
      if (ds > 0.6) {
        // a plate along the side: the near hand under the lower edge, the far one flat on it, ahead
        const u1 = Math.sign(_ax[1].y) || 1;
        if (auf < 0.6) {
          setzPunkt(nah, beiZ(0.04), -u1 * h[1]);
          setzPunkt(fern, beiZ(0.3 * sk), clamp((1.2 * sk - _mi.y) * u1, -h[1] + 0.12, h[1] - 0.12), 'innen');
        } else {
          setzPunkt(nah, -sY * h[0], 0, 'ende');
          setzPunkt(fern, clamp(beiY(1.2 * sk), -h[0] + 0.12, h[0] - 0.12), 0, 'innen');
        }
        return;
      }
      // in front of the body, upright (dv) or lying: at the two side edges if the arms are wide enough, else under the lower / near edge
      const breit = quer > 0.6 ? h[0] : h[1],
        lo = quer > 0.6 ? 1 : 0;
      if (breit <= 0.6) {
        const y = dv > 0.6 ? clamp(1.0 * sk - _mi.y, -h[lo] + 0.08, h[lo] - 0.08) * (Math.sign(_ax[lo].y) || 1) : 0;
        const sB = Math.sign((quer > 0.6 ? _ax[0] : _ax[1]).x) || 1;
        for (const [sd, k] of [
          ['L', 1],
          ['R', -1],
        ])
          if (quer > 0.6) setzPunkt(sd, k * sB * h[0], y, 'ende');
          else setzPunkt(sd, y, k * sB * h[1]);
      } else {
        const v = dv > 0.6 ? -(Math.sign(_ax[lo].y) || 1) : -(Math.sign(_ax[lo].z) || 1);
        for (const [sd, k] of [
          ['L', 1],
          ['R', -1],
        ])
          if (quer > 0.6) setzPunkt(sd, beiX(0.27 * k * sk), v * h[1]);
          else setzPunkt(sd, v * h[0], (0.27 * k * sk - _mi.x) * (Math.sign(_ax[1].x) || 1), 'ende');
      }
    }
    const _in = new V3(),
      _f0 = new V3(),
      _ff = new V3();
    function teilOrt(sd, out) {
      if (T.holme) {
        const p = sd === 'L' ? T.pkt.l : T.pkt.r;
        return T.lokal ? out.set(p[0], p[2], -p[1]).applyMatrix4(TM) : hin(p[0], p[1], p[2], out);
      }
      const q = TG[sd],
        b = T.box;
      out.copy(b.c);
      for (let i = 0; i < 3; i++) out.addScaledVector(b.a[i], q.u[i]);
      return out.applyMatrix4(TM);
    }
    // one way for the hand to lie at its place on the part (art: ±1 which way the index finger looks, ±2 the hand free round the edge) → its strain
    function probiere(sd, z, art) {
      const q = TG[sd],
        b = T.box,
        M = R.mess[sd],
        hd = R.hand[sd];
      const sig = Math.sign(art),
        lose = Math.abs(art) > 1.5; // the hand turns round the edge as the forearm wants it
      z.f = z.fl = null;
      z.t.copy(q.a).multiplyScalar(sig);
      if (q.rand) {
        // the edge of a plate lies across the palm, fingers on one face, thumb on the other; the hand may turn round the edge a little
        z.r = 0.004;
        R.greife(sd, z);
        _in
          .copy(b.a[1 - q.ax])
          .transformDirection(TM)
          .multiplyScalar(-q.rand); // the way into the plate = out of the palm
        _f0.crossVectors(z.t, _in).multiplyScalar(sd === 'R' ? -1 : 1);
        _ff.copy(hd.f).applyQuaternion(hd.H.wq);
        _ff.addScaledVector(z.t, -_ff.dot(z.t)).normalize();
        _c.crossVectors(_f0, _ff);
        const w = Math.atan2(_c.dot(z.t), _f0.dot(_ff)),
          k = clamp(w, -0.6, 0.6);
        if (k !== w && !lose) {
          z._f.copy(_f0).applyAxisAngle(z.t, k);
          z.f = z._f;
          R.greife(sd, z);
        }
      } else {
        z.r = b.h[2];
        for (let i = 0; i < 2; i++) {
          R.greife(sd, z);
          // how far the skin of the part is from its middle line towards the palm
          _c.copy(hd.innen).applyQuaternion(hd.H.wq);
          let l = 9;
          for (const k of [1, 2]) {
            const v = Math.abs(_d.copy(b.a[k]).transformDirection(TM).dot(_c));
            if (v > 0.25) l = Math.min(l, b.h[k] / v);
          }
          z.r = clamp(l, 0.004, 0.13);
        }
        R.greife(sd, z);
      }
      // a load lies on the palm or hangs in the fingers, it does not hang under a hand that comes from above
      _c.copy(hd.innen).applyQuaternion(hd.H.wq);
      // (V29b, pkt.oben: a handle one pulls at, no load – there the hand does come from above)
      const last =
        T.pkt && T.pkt.oben
          ? Math.max(0, _c.y + 0.15) * 2.2
          : z.P.y < R.mass.schulter + 0.1
            ? Math.max(0, -_c.y - 0.15) * 2.2
            : 0;
      return (M.w / 32) ** 2 + (M.tw / 75) ** 2 + (M.d / 0.03) ** 2 + last * last + (lose ? 1.2 : 0);
    }
    const WAHL2 = [1, -1],
      WAHL4 = [1, -1, 2, -2];
    function teilZiel(sd, z) {
      const q = TG[sd],
        b = T.box;
      teilOrt(sd, z.P);
      if (T.holme) {
        // the arms hang down straight, the fists round the shafts, thumbs ahead
        z.qw = null;
        z.f = z._f.set(0, -0.94, 0.34);
        z.fl = null;
        z.t.set(0, 0.26, 0.965);
        z.r = 0.018;
        R.greife(sd, z);
        R.finger(sd, 'faust');
        return;
      }
      z.qw = TQ;
      if (q.flach) {
        // the palm flat on the face, the fingers up and ahead
        z._fl.copy(b.a[2]).transformDirection(TM).multiplyScalar(-q.flach);
        z._f.set(0, 0.75, 0.65);
        z.f = z._f;
        z.fl = z._fl;
        z.r = -0.004;
        R.greife(sd, z);
        R.finger(sd, 'flach');
        return;
      }
      q.a.copy(b.a[q.ax]).transformDirection(TM);
      // which way round is chosen once, and again only when it has become a strain or the hand does not get there any more
      const jetzt = q.sig ? probiere(sd, z, q.sig) : 1e9;
      if (jetzt > 9 || R.mess[sd].d > 0.02) {
        let best = jetzt - (jetzt > 9 ? 2 : 1),
          wahl = q.sig;
        for (const a of q.rand ? WAHL4 : WAHL2) {
          const c = probiere(sd, z, a);
          if (c < best || !wahl) {
            best = c;
            wahl = a;
          }
        }
        q.sig = wahl;
        probiere(sd, z, wahl);
      }
      R.finger(sd, q.rand ? 'kante' : z.r < 0.024 ? 'greif' : z.r < 0.042 ? 'rund' : 'haken');
    }
    // the trunk turns and leans towards a part at the side that the arms alone do not reach (over the clip of walking)
    function dreheZum() {
      const n = R.n;
      for (let it = 0; it < 3; it++) {
        let w = 0,
          v = 0;
        for (const sd of SEITEN) {
          if (!TG[sd].da) continue;
          const G = R.arm[sd];
          teilOrt(sd, _a).sub(G.A.wp);
          const ue = _a.length() - 0.05 - G.L * 0.95;
          if (ue <= 0.004) continue;
          _a.normalize();
          w += clamp(-_a.x * (sd === 'L' ? 1 : -1) * 0 + (sd === 'L' ? -1 : 1) * Math.max(0, _a.z), -1, 1) * ue * 3.2;
          v += Math.max(0, _a.z * 0.6 - _a.y * 0.8) * ue * 1.5;
          if (_a.x * (sd === 'L' ? 1 : -1) < -0.3) w += (sd === 'L' ? -1 : 1) * ue * 2.4;
        }
        if (!w && !v) return;
        w = clamp(w, -0.28, 0.28);
        v = clamp(v, 0, 0.16);
        for (const j of [n.Spine1, n.Spine2]) {
          R.fkJ(j);
          R.dreh(j, 0, 1, 0, w * 0.5);
          R.dreh(j, 1, 0, 0, v * 0.5);
        }
        for (const j of [n.Neck, n.Head, n.LeftShoulder, n.LeftArm, n.RightShoulder, n.RightArm]) R.fkJ(j);
        R.brustkorb();
      }
    }
    function arme() {
      R.brustkorb();
      mess.hand = mess.gelenk = mess.dreh = 0;
      for (const sd of SEITEN) {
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
        messe(sd);
      }
    }
    function messe(sd) {
      const M = R.mess[sd];
      mess.hand = Math.max(mess.hand, M.d);
      mess.gelenk = Math.max(mess.gelenk, M.w);
      mess.dreh = Math.max(mess.dreh, Math.abs(M.tw));
    }
    // the head turns to what it looks at: a third the neck, the rest the head, no further than a neck can
    function kopf(ziel, w) {
      const n = R.n;
      n.Head.q.fromArray(BAS, n.Head.i * 4);
      R.fkJ(n.Head);
      if (!w) return;
      kopfTeil(n.Neck, 0.3, ziel, w);
      R.fkJ(n.Head);
      kopfTeil(n.Head, 1, ziel, w);
    }
    function kopfTeil(j, k, ziel, w) {
      const n = R.n;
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
    }
    const BL = new V3(); // where the eyes were in the picture before (three's world)
    let blDa = false;
    // the eyes go over to something new, they do not jump
    function augen() {
      if (!H.blickW) {
        blDa = false;
        return;
      }
      if (blDa && R.dt > 0) H.blick.lerp(weltZu(_a.copy(BL)), Math.exp(-R.dt * 7));
      zuWelt(BL.copy(H.blick));
      blDa = true;
    }
    function koerper() {
      augen();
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
      mess.hand = mess.gelenk = mess.dreh = mess.spitze = 0;
      if (T) {
        teilRahmen();
        dreheZum();
        for (const sd of SEITEN)
          if (TG[sd].da) {
            teilZiel(sd, H[sd]);
            messe(sd);
          } else if (w < 0.5) haengt(sd);
      }
      if ((S.blick || S.wart) && w < 0.9) {
        if (S.blick) hin(S.blick[0], S.blick[1], S.blick[2], H.blick);
        else hin(S.wart.x, -S.wart.z, S.wart.y, H.blick);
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
      const Q = R.pose(); // (one of its own: V keeps the posture that one comes from)
      for (let i = 0; i < 16; i++) {
        R.probe(C, (C.d * i) / 16, Q);
        R.setze(Q);
        R.fk();
        for (const sd of SEITEN) {
          const F0 = R.fuss[sd],
            Fu = R.bein[sd].E,
            Ze = R.n[(sd === 'L' ? 'Left' : 'Right') + 'ToeBase'];
          lo = Math.min(lo, Fu.wp.y - F0.h, Ze.wp.y - F0.zehH);
        }
      }
      return (C.dy = clamp(-lo, -0.05, 0.05));
    }

    // ---- V39: at work with free hands (F.frei): each has a place of its own, a way for its fingers, a side its palm looks to. The trunk bends after them as far as the
    // arms want it, the feet stand or walk. Whatever comes next, a hand goes there from where it was: nothing begins anew ----
    const freiNeu = () => ({
      an: false, // it has a place in this picture
      war: '', // what it did in the picture before ('': nothing, 'hang', or its art)
      P: new V3(), // the goal: the middle of what it holds, and the hand's frame (three's world)
      Q: new QT(),
      G: new V3(), // the goal of the picture before, how fast it went
      V: new V3(),
      vP: new V3(), // from where it comes …
      vQ: new QT(),
      t: 1, // … and how far it is
      auf: 0,
      oft: 0, // how often it was sent somewhere else on its way
      T: 0.4,
      W: new V3(), // the wrist and the hand's frame as they were drawn last
      WQ: new QT(),
      h: 'locker',
      h0: 'locker',
      r: 0,
      w0: 0, // how much of it the trunk had to go after when it set out, and now
      w: 0,
    });
    const FH = { da: false, war: false, neu: true, x: 0, y: 0, v: 0, L: freiNeu(), R: freiNeu() };
    // art → the pose of the fingers, how far the middle of what it holds is from the palm
    const FREI = {
      flach: ['flach', -0.004],
      greif: ['greif', 0.012],
      rund: ['rund', 0.03],
      haken: ['haken', 0.02],
      kante: ['kante', 0.004],
      faust: ['faust', 0.01],
      locker: ['locker', 0.004],
      spitz: ['zeig', 0],
    };
    const _tip = { L: null, R: null };
    // the tip of the pointing finger, and the middle of a handle, in the hand's bone
    function tipp(sd) {
      if (_tip[sd]) return _tip[sd];
      const hd = R.hand[sd],
        j = R.n[(sd === 'L' ? 'Left' : 'Right') + 'HandIndex3'];
      R.setze(R.ruhe);
      R.finger(sd, 'zeig');
      R.fk(0, R.NB);
      return (_tip[sd] = j.off
        .clone()
        .setLength(j.off.length() * 0.85 + 0.004)
        .applyQuaternion(j.wq)
        .add(j.wp)
        .sub(hd.H.wp)
        .applyQuaternion(hd.H.wq.clone().invert()));
    }
    const mitte = (sd, r, out) => out.copy(R.hand[sd].f).multiplyScalar(R.hand[sd].L * 0.78).addScaledVector(R.hand[sd].innen, 0.012 + r); // prettier-ignore
    const richt = (v, out) => {
      const a = FR.az * D2R,
        s = Math.sin(a),
        c = Math.cos(a);
      return out.set(-(v[0] * c - v[1] * s), v[2], v[0] * s + v[1] * c);
    };
    const _hf = new V3(),
      _ht = new V3(),
      _hn = new V3(),
      _hq = new QT(),
      _hb = new QT();
    // V40: round the edge of a board – the finger tips on one face, the thumb's on the other, the edge in the fork between. Searched with the figure's own skin, for a sheet, a thin board
    // and boards of 25 to 45 mm: up to which thickness, the pose, how far the palm is tilted and rolled (degrees), how far its middle lies in from the edge and off the board's middle
    // (and by which share of the thickness more)
    const BRETT = [
      [0.008, 'kante', 35, 10, 0.019, 0.021, 0],
      [0.022, 'kante', 45, 20, -0.011, 0.015, 0],
      [Infinity, 'locker', 30, 20, -0.006, 0.0225, 0.25],
    ].map(([bis, art, th, ro, vor, ab, je]) => ({
      bis,
      art,
      vor,
      ab,
      je,
      c: Math.cos(th * D2R),
      s: Math.sin(th * D2R),
      cr: Math.cos(ro * D2R),
      sr: Math.sin(ro * D2R),
    }));
    const brettNeu = () => ({ p: [0, 0, 0], art: '', f: [0, 0, 0], n: [0, 0, 0], r: 0, schnell: 0 }),
      BR = { L: brettNeu(), R: brettNeu() };
    function freiBrett(sd, { p, f, n, r = 0.015, schnell }) {
      const q = BR[sd],
        k = sd === 'L' ? 1 : -1,
        h = 2 * r,
        rein = f || [Math.sin(FR.az * D2R), Math.cos(FR.az * D2R), 0],
        zu = n || [0, 0, 1];
      let i = 0;
      while (h >= BRETT[i].bis) i++;
      const { art, vor, ab, je, c, s, cr, sr } = BRETT[i];
      for (let i = 0; i < 3; i++) {
        const a = (i + 1) % 3,
          b = (i + 2) % 3,
          quer = cr * zu[i] + sr * k * (rein[a] * zu[b] - rein[b] * zu[a]); // (rolled about the way in: the edge itself is the third direction)
        q.p[i] = p[i] + vor * rein[i] - (ab + je * h) * zu[i];
        q.f[i] = c * rein[i] - s * quer;
        q.n[i] = s * rein[i] + c * quer;
      }
      q.art = art;
      q.schnell = schnell;
      return q;
    }
    // the goal of a hand as it was asked for, into FH[sd] (world)
    function freiZiel(sd, o) {
      if (o.art === 'brett') o = freiBrett(sd, o);
      const z = FH[sd],
        k = sd === 'L' ? 1 : -1,
        art = FREI[o.art] ? o.art : o.oben ? 'flach' : 'greif',
        [h, r0] = FREI[art],
        r = o.r ?? r0;
      hin(o.p[0], o.p[1], o.p[2], _a);
      // the fingers ahead, away from the shoulder and a little inwards; the palm down, or to the other hand, or up under an edge
      _b.set(_a.x - 0.19 * k, 0, Math.max(0.25, _a.z)).normalize();
      if (o.f) richt(o.f, _hf);
      else if (art === 'haken' || art === 'kante') _hf.set(_b.x - 0.3 * k, 0.02, _b.z);
      else if (art === 'greif' && !o.oben) _hf.set(_b.x, -0.12, _b.z);
      else _hf.set(_b.x - 0.22 * k, art === 'flach' ? -0.06 : -0.55, _b.z);
      if (o.n) richt(o.n, _hn);
      else if (art === 'haken' || art === 'kante') _hn.set(-0.55 * k, 1, 0);
      else if (art === 'greif' && !o.oben) _hn.set(-k, 0, 0);
      else _hn.set(0, -1, art === 'flach' ? 0 : 0.2);
      if (sd === 'L') _ht.crossVectors(_hn, _hf);
      else _ht.crossVectors(_hf, _hn);
      // (flat: the palm counts more than the way of the fingers)
      if (o.n || art === 'flach') _hf.addScaledVector(_hn, -_hf.dot(_hn) / _hn.lengthSq());
      GGRIG.basis(_hf, _ht, _hq);
      if (art === 'spitz') {
        // the finger's tip at the place
        _hb.copy(_hq).multiply(R.hand[sd].iq);
        _a.add(mitte(sd, r, _b).sub(tipp(sd)).applyQuaternion(_hb));
      }
      z.P.copy(zuWelt(_a));
      z.Q.multiplyQuaternions(qF(FR.az, _q), _hq);
      z.r = r;
      freiWeg(z, art, h, sd, o.schnell);
    }
    // it sets out: from where the hand is now to its goal
    function freiLos(z, art, sd, schnell) {
      _hb.copy(z.WQ).multiply(R.hand[sd].iq); // (the bone's turn)
      z.vP.copy(z.W).add(mitte(sd, z.r, _c).applyQuaternion(_hb));
      z.vQ.copy(z.WQ);
      const weit = z.vP.distanceTo(z.P),
        w = 2 * Math.acos(Math.min(1, Math.abs(z.vQ.dot(z.Q))));
      // (one that sets out again and again arrives all the same)
      z.oft = z.t < 1 ? z.oft + 1 : 0;
      z.T =
        (clamp(Math.max(0.16 + weit / 1.5, w / 5), 0.18, 0.75) * (schnell || 1)) / (1 + 0.6 * Math.max(0, z.oft - 1));
      z.t = 0;
      z.w0 = z.war ? z.w : 0;
      z.h0 = z.war ? z.h : 'locker';
      // (from beside the leg up over the edge of a table first, down there again last)
      z.auf = art === 'hang' ? -1 : z.war === 'hang' ? 1 : 0;
    }
    // has the goal jumped, or does the hand begin something else?
    function freiWeg(z, art, h, sd, schnell) {
      const dt = R.dt;
      let los = !z.war || (z.war !== art && (!FREI[z.war] || art === 'hang' || FREI[z.war][0] !== h));
      if (!los && dt > 0) {
        _c.copy(z.G).addScaledVector(z.V, dt);
        los = _c.distanceTo(z.P) > (art === 'hang' ? 9 : 0.035 + 1.3 * dt);
      }
      if (FH.neu || !(dt > 0)) z.t = 1;
      else if (los) freiLos(z, art, sd, schnell);
      if (dt > 0 && !los) z.V.subVectors(z.P, z.G).multiplyScalar(1 / dt);
      else z.V.set(0, 0, 0);
      z.G.copy(z.P);
      z.h = h;
      z.war = art;
      if (z.t < 1) z.t = Math.min(1, z.t + dt / z.T);
    }
    // where it is now on this way: into the goal H[sd] (figure)
    function freiHand(sd, Z) {
      const z = FH[sd],
        w = glatt(z.t);
      Z.P.copy(z.P);
      _hq.copy(z.Q);
      if (w < 1) {
        const weit = z.vP.distanceTo(z.P);
        const frueh = glatt(Math.min(1, z.t * 1.55)),
          spaet = glatt((z.t - 0.3) / 0.7);
        Z.P.lerpVectors(z.vP, z.P, z.auf > 0 ? spaet : z.auf < 0 ? frueh : w);
        Z.P.y = z.vP.y + (z.P.y - z.vP.y) * (z.auf > 0 ? frueh : z.auf < 0 ? spaet : w);
        Z.P.y += Math.sin(Math.PI * w) * Math.min(0.07, weit * 0.16);
        _hq.slerpQuaternions(z.vQ, z.Q, w);
      }
      weltZu(Z.P);
      _hq.premultiply(qF(FR.az, _q).invert());
      Z._f.set(1, 0, 0).applyQuaternion(_hq);
      Z.f = Z._f;
      Z.fl = null;
      Z.t.set(0, 1, 0).applyQuaternion(_hq);
      Z.r = z.r;
      Z.h = z.h0;
      Z.h2 = z.h;
      Z.hw = w;
      Z.kneif = false;
      Z.qw = null;
      Z.teil = null;
      z.w = z.w0 + ((z.war === 'hang' ? 0 : 1) - z.w0) * w;
      return z.w;
    }
    // how far the trunk bends so that a hand gets there with its elbow still bent
    function freiBeuge() {
      const sk = P.h / 1.8;
      let tief = 0,
        x = 0,
        z = 0,
        n = 0;
      for (const sd of SEITEN) {
        const q = H[sd];
        if (!q.w) continue;
        // (low down the knees give way, too)
        tief = Math.max(tief, clamp((0.74 * sk - q.P.y) / (0.62 * sk), 0, 1) * 0.5 * q.w);
        x += q.P.x * q.w;
        z += Math.max(0.2, q.P.z) * q.w;
        n += q.w;
      }
      const stell = b => {
        GGGRIFFE.steh(H, 0.3, 0.1, 0.006 + tief + 0.05 * Math.max(0, b - 0.5), b);
        // (from the hips, the back stays long; far over a table they do not go back so much, over something low they do)
        const o = 1 - glatt(tief / 0.2);
        H.pp = b * (0.5 + 0.18 * o);
        H.tp = b * (0.5 - 0.18 * o);
        H.hz *= 1 - 0.65 * o * glatt((b - 0.45) / 0.6);
        if (tief > 0.15) H.fL.ferse = H.fR.ferse = clamp((tief - 0.15) * 1.2, 0, 0.35);
        H.knieAus = 0.18 + 0.35 * tief;
        H.ty = n ? clamp(Math.atan2(x / n, z / n) * 0.4, -0.32, 0.32) : 0;
      };
      R.setze(BAS);
      // (the farther he has to reach, the longer he makes his arm)
      const fehlt = b => {
        stell(b);
        rumpf();
        let f = -1;
        for (const sd of SEITEN) {
          const q = H[sd];
          if (!q.w) continue;
          _d.subVectors(q.P, R.arm[sd].A.wp);
          f = Math.max(f, _d.length() - (R.arm[sd].L + 0.07) * Math.min(0.99, 0.8 + 0.3 * b + tief * 0.4) - (1 - q.w));
        }
        return f;
      };
      let u = 0.03;
      if (n && fehlt(u) > 0) {
        let o = 1.2;
        for (let i = 0; i < 6; i++) {
          const m = (u + o) / 2;
          if (fehlt(m) > 0) u = m;
          else o = m;
        }
        u = (u + o) / 2;
      }
      stell(u);
      // he breathes, his weight goes from one leg to the other
      H.hx = 0.012 * Math.sin(S.t * 0.55 + P.h * 9);
      H.tp += 0.007 * Math.sin(S.t * 1.7);
    }
    const _gP = { L: new V3(), R: new V3() },
      _gQ = { L: new QT(), R: new QT() },
      _gK = { L: new V3(), R: new V3() };
    function freiBild(o) {
      // (a short slow step is a small one: the clip's long strides would carry a foot into what he stands at)
      FH.v += ((S.v || 0) - FH.v) * Math.min(1, R.dt * 9);
      const geht = glatt(Math.min(S.geh, FH.v / 0.75)),
        walk = geht > 0.001 ? R.clip('walk') : null;
      if (Math.hypot(S.x - FH.x, S.y - FH.y) > 0.8) FH.neu = true;
      FH.x = S.x;
      FH.y = S.y;
      if (T) teilRahmen();
      haltungLeer(H);
      let hoch = 1;
      if (walk) {
        // the legs of the walk
        R.probe(walk, (S.weg / (walk.weg * R.s)) * walk.d, W);
        W[R.NB * 4 + 1] += dyVon(walk);
        R.setze(W);
        R.fk();
        for (const sd of SEITEN) {
          const G = R.bein[sd];
          _gP[sd].copy(G.E.wp);
          _gQ[sd].copy(G.E.wq);
          _gK[sd].copy(G.M.wp).sub(_a.addVectors(G.A.wp, G.E.wp).multiplyScalar(0.5));
          if (_gK[sd].lengthSq() < 1e-4) _gK[sd].set(0, 0, 1);
          _gK[sd].normalize();
        }
        hoch = R.n.Root.wp.y / R.mass.wurzel;
      }
      for (const sd of SEITEN) {
        const Z = H[sd],
          q = o[sd];
        FH[sd].an = false;
        if (T && TG[sd].da) {
          // at the part: it takes hold of that, too, from where it is
          const z = FH[sd],
            dt = R.dt;
          Z.teil = T.obj;
          z.P.copy(zuWelt(teilOrt(sd, Z.P)));
          weltZu(Z.P);
          _c.copy(z.G).addScaledVector(z.V, dt);
          const los = z.war !== 'teil' || _c.distanceTo(z.P) > 0.05 + 1.5 * dt;
          if (FH.neu || !(dt > 0)) z.t = 1;
          else if (los) {
            z.r = 0.004;
            z.Q.copy(z.WQ);
            freiLos(z, 'teil', sd);
          }
          if (dt > 0 && !los) z.V.subVectors(z.P, z.G).multiplyScalar(1 / dt);
          else z.V.set(0, 0, 0);
          z.G.copy(z.P);
          z.war = 'teil';
          z.h = 'kante';
          if (z.t < 1) z.t = Math.min(1, z.t + dt / z.T);
          const w = glatt(z.t);
          if (w < 1) Z.P.lerp(weltZu(_b.copy(z.vP)), 1 - w);
          z.w = z.w0 + (1 - z.w0) * w;
          Z.w = Math.max(0.01, w < 1 ? z.w : 1);
        } else if (q && q.p) {
          freiZiel(sd, q);
          Z.w = Math.max(0.01, freiHand(sd, Z));
          FH[sd].an = true;
        } else if (FH[sd].war && FH[sd].war !== 'hang') {
          // let go of just now: the trunk comes up while the hand goes
          weltZu(Z.P.copy(FH[sd].P));
          Z.w = 1;
        } else if (FH[sd].war === 'hang' && FH[sd].t < 1) Z.w = freiHand(sd, Z);
      }
      freiBeuge();
      if (walk) H.hy *= 1 + (hoch - 1) * geht;
      if (o.an) {
        hin(o.an[0], o.an[1], o.an[2], H.blick);
        H.blickW = H.blick.z > -0.1 ? 0.88 : 0;
      }
      augen();
      R.setze(BAS);
      for (let i = 0; i < 5; i++) {
        rumpf();
        if (!reich()) break;
      }
      for (const sd of SEITEN) {
        const f = sd === 'L' ? H.fL : H.fR,
          k = sd === 'L' ? 1 : -1;
        fussZiel(sd, f, _fp, _fq);
        _c.set(Math.sin(f.yaw * 0.7) + H.knieAus * k, 0, Math.cos(f.yaw * 0.7));
        if (walk) {
          _fp.lerp(_gP[sd], geht);
          _fq.slerp(_gQ[sd], geht);
          _c.lerp(_gK[sd], geht);
        }
        R.setzeBein(sd, _fp, _fq, _c);
        if (f.ferse) zehen(sd, f.ferse * (1 - geht));
      }
      kopf(H.blick, H.blickW);
      R.brustkorb();
      mess.hand = mess.gelenk = mess.dreh = mess.spitze = 0;
      for (const sd of SEITEN) freiArm(sd, true);
      FH.neu = false;
    }
    // one arm: at its place, on the part, or hanging down – quietly, from the shoulder, however far he bends
    function freiArm(sd, zuerst) {
      const Z = H[sd];
      if (Z.teil) {
        teilZiel(sd, Z);
        const z = FH[sd];
        if (z.t < 1) {
          // (how it will lie there is known now: the way to it)
          const o = Z.teil,
            hd = R.hand[sd];
          zuWelt(z.P.copy(hd.H.wp).add(mitte(sd, z.r, _c).applyQuaternion(hd.H.wq)));
          z.Q.multiplyQuaternions(qF(FR.az, _q), hd.H.wq).multiply(hd.gq);
          freiHand(sd, Z);
          R.greife(sd, Z);
          R.finger(sd, Z.h, Z.h2, Z.hw);
          Z.teil = o;
        }
      } else {
        if (!FH[sd].an) {
          const z = FH[sd],
            G = R.arm[sd],
            k = sd === 'L' ? 1 : -1;
          if (zuerst) {
            R.schulter(sd, null);
            _a.copy(G.A.wp);
            _a.y -= G.L * 0.97 + 0.07;
            _a.x += 0.05 * k;
            _a.z += 0.05;
            z.P.copy(zuWelt(_a));
            GGRIG.basis(_hf.set(-0.05 * k, -1, 0.16), _ht.set(-0.25 * k, 0.15, 1), _hq);
            z.Q.multiplyQuaternions(qF(FR.az, _q), _hq);
            z.r = 0;
            freiWeg(z, 'hang', 'locker', sd);
          }
          freiHand(sd, Z);
        }
        R.greife(sd, Z);
        R.finger(sd, Z.h, Z.h2, Z.hw);
      }
      if (zuerst && Z.w) messe(sd);
    }
    // the hands as they are now: from there they go on
    function freiMerk() {
      for (const sd of SEITEN) {
        const h = R.hand[sd],
          z = FH[sd];
        zuWelt(z.W.copy(h.H.wp));
        z.WQ.multiplyQuaternions(qF(FR.az, _q), h.H.wq).multiply(h.gq);
        if (!FH.da) z.war = '';
      }
    }

    // ---- from one posture into the next: the feet step, the rest flows ----
    function merke() {
      // the picture of now in site terms
      R.lies(V);
      qF(FR.az, _q);
      UE.rq.multiplyQuaternions(_q, R.n.Root.wq);
      zuWelt(UE.root.copy(R.n.Root.wp));
      for (const sd of SEITEN) {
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
      _kR = new V3(),
      Zi = { L: _zL, R: _zR },
      Zq = { L: _zLq, R: _zRq },
      Kn = { L: _kL, R: _kR };
    function uebergang(dt) {
      if (UE.w >= 1) return;
      UE.w = Math.min(1, UE.w + Math.max(0, dt) / UE.dauer);
      const w = glatt(UE.w);
      if (w >= 1) return;
      const n = R.n;
      R.fk();
      for (const sd of SEITEN) {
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
      for (const sd of SEITEN) {
        // one foot after the other, lifted a little when it has a way to go
        const v = sd === 'R' ? glatt(UE.w / 0.62) : glatt((UE.w - 0.38) / 0.62);
        weltZu(_c.copy(UE[sd]));
        const weg = _c.distanceTo(Zi[sd]);
        _c.lerp(Zi[sd], v);
        _c.y += Math.min(0.09, weg * 0.35) * Math.sin(Math.PI * v);
        qF(FR.az, _q)
          .invert()
          .multiply(UE[sd + 'q'])
          .slerp(Zq[sd], v);
        _d.copy(Kn[sd]);
        if (_d.lengthSq() < 1e-4) _d.set(0, 0, 1);
        _d.z += 0.05;
        R.setzeBein(sd, _c, _q, _d);
      }
      R.fk(n.Neck.i + 1); // (arms again under the mixed trunk)
      if (T && T.fest) {
        // what was in the hands before stays in them
        R.brustkorb();
        for (const sd of SEITEN) if (TG[sd].da) teilZiel(sd, H[sd]);
      }
      if (FH.da) {
        R.brustkorb();
        for (const sd of SEITEN) if (FH[sd].an) freiArm(sd, false);
      }
    }

    // ---- the grip ----
    // how high the hands will work: at the place, or where a part that is set can be held – an upright one (a post, a door) lower down
    function hoeheZu(D, o) {
      let z = o.an[2];
      if (!D.teil || !T || !T.box) return z;
      if (o.ziel) z = o.ziel[2];
      const b = T.box;
      let hz = 0;
      for (let i = 0; i < 3; i++) hz += Math.abs(b.a[i].y) * b.h[i];
      return z - Math.max(0, hz - 0.12);
    }
    function griffStart(art, o) {
      const D = ART[art] || ART.halten;
      const b = o.boden != null ? o.boden : S.z,
        sk = P.h / 1.8,
        hAn = hoeheZu(D, o) - b,
        // higher than the arms work well: up on a platform, so that the place is at the height of the chest
        // (natur-trupp: for a sign to somebody up there one does not climb)
        hoch =
          hAn > 1.8 * sk && !D.geste ? clamp(Math.ceil((hAn - (D.hoehe || 1.38) * sk) * 10 - 1e-6) / 10, 0.3, 1.7) : 0;
      const k = (K = {
        art,
        D,
        o,
        H,
        R,
        F,
        erg,
        sk,
        boden: b,
        hoch,
        h: P.h,
        u: o.an[2] - b - hoch,
        ab: 0.55,
        quer: 0,
        kniet: false,
        seite: null,
        werk: null,
        zweit: null,
        W: null,
        W2: null,
        A: new V3(),
        S: new V3(),
        Z: new V3(), // natur-trupp: the head of the one he does it with …
        zu: false, // … if there is one
        spitze: null,
        dH: null,
        fr: null,
        greifen,
        zeigSchraube,
      });
      D.stand(k, GGGRIFFE);
      // where it stands: at the grip's own distance from the place, but no more than a step from where the caller put it
      const nx = o.n[0],
        ny = o.n[1],
        az = Math.atan2(-nx, -ny) / D2R,
        rx = Math.cos(az * D2R),
        ry = -Math.sin(az * D2R); // to the figure's right
      let x = o.an[0] + nx * k.ab + rx * k.quer,
        y = o.an[1] + ny * k.ab + ry * k.quer;
      const dx = x - S.x,
        dy = y - S.y,
        l = Math.hypot(dx, dy);
      if (l > 0.36 && !o.frei) {
        x = S.x + (dx / l) * 0.36;
        y = S.y + (dy / l) * 0.36;
      }
      // with a part in the hands the caller's place counts: two people stand at its two ends; only a small step to or from it
      if (D.teil && D.folgt) {
        const f = S.az * D2R,
          A = o.ziel || o.an,
          v = clamp((A[0] - S.x) * Math.sin(f) + (A[1] - S.y) * Math.cos(f) - k.ab, -0.2, o.ziel ? 0.5 : 0.2);
        k.fr = { x: S.x + Math.sin(f) * v, y: S.y + Math.cos(f) * v, z: b + hoch, az: S.az };
      } else k.fr = { x, y, z: b + hoch, az };
      const nimm = w => {
        if (!w) return null;
        if (!wz[w]) {
          wz[w] = GGWERKZEUG.hol(w, U);
          if (wz[w]) {
            R.inner.add(wz[w].g);
            wz[w].g.visible = false;
          }
        }
        return wz[w];
      };
      k.W = nimm(k.werk);
      k.W2 = nimm(k.zweit);
      if (hoch) stelleBock(k.fr, hoch);
      // the posture of a grip stays the same over its round: the stretch that the farthest reach needs, found once
      k.dH = null;
      if (!D.folgt && !D.weich) {
        rahmen(k.fr.x, k.fr.y, k.fr.z, k.fr.az);
        const T0 = D.takt || o.dauer || 4;
        let m = [0, 0, 0, 0, 0, 0],
          best = 0;
        for (let i = 0; i < 12; i++) {
          hin(o.an[0], o.an[1], o.an[2], k.A);
          haltungLeer(H);
          D.bewege(k, (T0 * (i + 0.5)) / 12, H, GGGRIFFE);
          R.setze(BAS);
          const v = [H.hx, H.hy, H.hz, H.pp, H.tp, H.ty];
          for (let j = 0; j < 6; j++) {
            aufKnien();
            rumpf();
            if (!reich()) break;
          }
          const d = [H.hx, H.hy, H.hz, H.pp, H.tp, H.ty].map((x, j) => x - v[j]),
            l = Math.abs(d[1]) * 1.5 + Math.abs(d[2]) + (Math.abs(d[3]) + Math.abs(d[4])) * 0.6;
          if (l > best) {
            best = l;
            m = d;
          }
        }
        k.dH = m;
      }
      return k;
    }
    const _gm = new V3(),
      _sk = [0, 0, 0];
    // the middle of the two hands on the part, in the figure's frame; null when there is none in the hands
    function greifen() {
      if (!T || !T.box) return null;
      let c = 0;
      _gm.set(0, 0, 0);
      for (const sd of SEITEN)
        if (TG[sd].da) {
          _gm.add(teilOrt(sd, _a));
          c++;
        }
      return c ? _gm.multiplyScalar(1 / c) : null;
    }
    // the screw or nail at the place, l out of the wood
    function zeigSchraube(l) {
      if (!schr) {
        if (!(l > 0.003)) return;
        schr = GGWERKZEUG.schraube(U);
        R.inner.add(schr);
      }
      schr.visible = l > 0.003;
      if (!schr.visible) return;
      const d = GGGRIFFE.RICHT[K.seite] || GGGRIFFE.RICHT.oben;
      schr.position.copy(K.A);
      schr.quaternion.setFromUnitVectors(Z, _a.copy(d).negate());
      schr.children[0].scale.z = l;
      schr.children[1].position.z = l;
    }
    function stelleBock(fr, h) {
      if (!BK.g || BK.h !== h) {
        if (BK.g) BK.g.removeFromParent();
        BK.g = GGWERKZEUG.bock(h, U);
        BK.h = h;
      }
      const par = g.parent || (U && U.scene);
      if (par && BK.g.parent !== par) par.add(BK.g);
      BK.g.position.set(fr.x, fr.z, -fr.y);
      BK.g.rotation.y = -fr.az * D2R;
      BK.x = fr.x;
      BK.y = fr.y;
      BK.z = fr.z;
      BK.az = fr.az;
      BK.an = true;
      BK.sx = S.x;
      BK.sy = S.y;
      BK.g.visible = true;
      U.dirty(true);
    }
    function bockWeg() {
      if (!BK.g || !BK.g.visible) return;
      BK.g.visible = false;
      U.dirty(true);
    }
    function griffBild(t) {
      const o = K.o;
      rahmen(K.fr.x, K.fr.y, K.fr.z, K.fr.az);
      hin(o.an[0], o.an[1], o.an[2], K.A);
      if ((K.zu = !!o.zu)) hin(o.zu[0], o.zu[1], o.zu[2], K.Z);
      haltungLeer(H);
      if (T) teilRahmen();
      K.D.bewege(K, t, H, GGGRIFFE);
      if (K.dH) {
        const m = K.dH;
        H.hx += m[0] * 0.9;
        H.hy += m[1] * 0.9;
        if (!H.fL.knie && !H.fR.knie) H.hz += m[2] * 0.9;
        H.pp += m[3] * 0.9;
        H.tp += m[4] * 0.9;
        H.ty += m[5] * 0.9;
      }
      if (T && K.D.teil)
        for (const sd of SEITEN)
          if (TG[sd].da) {
            const z = H[sd],
              k = sd === 'L' ? 1 : -1;
            z.w = 1;
            teilOrt(sd, z.P);
            // from about where the shoulder will be
            _d.set(0.2 * K.sk * k, clamp(z.P.y + 0.45 * K.sk, 0.7 * K.sk, R.mass.schulter), 0.12);
            _c.subVectors(z.P, _d);
            const l = _c.length(),
              zuWeit = l > 0.98 * K.sk;
            z.teil = zuWeit ? null : T.obj;
            if (zuWeit) {
              z.P.copy(_d).addScaledVector(_c, (0.66 * K.sk) / l);
              z._f.copy(_c).multiplyScalar(1 / l);
              z.t.set(0, 1, 0).addScaledVector(z._f, -z._f.y);
              if (z.t.lengthSq() < 0.05) z.t.set(-k, 0, 0);
              z.t.normalize();
              z.f = z._f;
              z.fl = null;
              z.r = 0;
              z.h = 'locker';
            }
          }
      koerper();
      mess.spitze = 0;
      if (K.W && K.spitze) {
        _a.set(0, 0, 0).applyQuaternion(K.W.g.quaternion).add(K.W.g.position);
        mess.spitze = _a.distanceTo(K.spitze);
      }
    }

    // is it still the same grip: the same art at the same place (compared number by number, the caller may reuse its arrays)
    let Knr = 0;
    const KO = { art: '', a: [0, 0, 0], n: [0, 0], s: '', b: 0, z: 0 };
    function gleich(o) {
      const a = o.an,
        n = o.n,
        s = o.seite || '',
        b = o.boden ?? 0;
      const ja =
        Kkey &&
        KO.art === S.art &&
        KO.a[0] === a[0] &&
        KO.a[1] === a[1] &&
        KO.a[2] === a[2] &&
        KO.n[0] === n[0] &&
        KO.n[1] === n[1] &&
        KO.s === s &&
        KO.b === b;
      if (ja) return true;
      KO.art = S.art;
      for (let i = 0; i < 3; i++) KO.a[i] = a[i];
      KO.n[0] = n[0];
      KO.n[1] = n[1];
      KO.s = s;
      KO.b = b;
      return false;
    }
    const F = {
      g,
      name: P.name,
      person: P,
      fehler: null,
      spur: true, // V28c: false while he walks for a scene of its own (nothing of it stays in the lawn)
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
        R.mass.knie = (R.bein.R.L1 * 0.995 + KNIE()) / R.mass.wurzel; // upright on the knees, as a part of the standing height
        R.wirbel = [R.n.Spine1, R.n.Spine2];
        R.guertel = [R.n.Neck, R.n.LeftShoulder, R.n.LeftArm, R.n.RightShoulder, R.n.RightArm];
        R.nase = new V3(0, 0, 1).applyQuaternion(R.n.Head.wq.clone().invert());
        R.scheitel = new V3(0, 1, 0).applyQuaternion(R.n.Head.wq.clone().invert()); // natur-trupp
        R.steht = [R.n.Spine2.wp.clone(), R.n.RightArm.wp.clone()]; // natur-trupp: chest and shoulder of who stands upright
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
        if (l > 1) {
          UE.w = 1;
          UE.neu = FH.neu = true; // (somewhere else at once: nothing flows over from there, not the hands either)
        }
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
        if (F.spur && dt > 0 && l > 0.002 && typeof window !== 'undefined' && window.GGPFADE)
          window.GGPFADE.tritt(S.x, S.y, p[0], p[1]); // natur-pfade: the helpers wear the lawn too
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
        if (neuT || T.kasten !== obj.userData.kasten) {
          T = { obj, pkt: null, lokal: false, kasten: obj.userData.kasten, box: null, neu: true, zwei: true };
          TG.L.sig = TG.R.sig = 0;
        }
        if (neuT || !pkt !== !T.pkt || (pkt && (!pkt.l !== !T.pkt.l || !pkt.r !== !T.pkt.r))) T.neu = true;
        // (the places move with the part: they are read when the hands take hold, and again when the way of using it changes)
        T.pkt = pkt || null;
        T.lokal = !!(pkt && pkt.lokal);
      },
      griff(art, o, t) {
        S.rief |= 2;
        const D0 = ART[art] || ART.halten,
          zt = GGGRIFFE.zeit(D0, o.dauer);
        t = zt.a + t * zt.f; // the round fitted into the time there is
        S.art = art;
        S.o = o;
        S.tg = t;
        if (!R) return erg;
        // (the result belongs to t: worked out here from the grip's own times, the picture follows in takt)
        return GGGRIFFE.ergebnis(D0, o, t, erg);
      },
      ruhe(blick) {
        S.rief |= 4;
        S.art = null;
        S.blick = blick || null;
      },
      behalte(an) {
        S.behalte = !!an;
      },
      // V39: free hands, see the head
      frei(o) {
        S.rief |= 8;
        S.art = null;
        S.frei = o;
      },
      // natur-trupp: how far his chest (or his shoulder) is now from where it is when he stands upright at his place: [east, north, up] – what
      // else he carries goes with it; null as long as he only stands or walks
      senkt(schulter) {
        if (!R || !g.visible || (!K && UE.w >= 1)) return null;
        const w = K ? 1 : 1 - glatt(UE.w);
        zuWelt(_a.copy((schulter ? R.n.RightArm : R.n.Spine2).wp));
        _b.copy(R.steht[schulter ? 1 : 0]).applyQuaternion(qF(S.az, _q));
        _sk[0] = (_a.x - _b.x - S.x) * w;
        _sk[1] = (-_a.z + _b.z - S.y) * w;
        _sk[2] = (_a.y - _b.y - S.z) * w;
        return _sk;
      },
      takt(dt) {
        if (!R) return;
        S.t += Math.max(0, dt);
        R.dt = dt > 0 && dt < 0.4 && !UE.neu ? dt : 0;
        const rief = S.rief;
        S.rief = 0;
        const laeuft = rief & 1 && !(rief & 2) && S.v > 0.04;
        S.geh = clamp(S.geh + (laeuft ? 1 : -1) * Math.max(0, dt) * 5, 0, 1);
        if (S.art && S.geh > 0) S.geh = 0;
        if (!g.visible || (U.cam && zuWeit())) {
          UE.w = 1;
          UE.neu = FH.neu = true;
          Kkey = '';
          K = null;
          for (const k in wz) wz[k].g.visible = false;
          DB.weg();
          if (schr) schr.visible = false;
          BK.an = false;
          bockWeg();
          return;
        }
        // a part that nobody can reach from here is not in the hands yet: one waits for the other, arms down, and looks at it
        const Tganz = T;
        S.wart = null;
        if (T && !S.art && zuFern()) {
          S.wart = T.obj.position;
          T = null;
        }
        const Tda = T ? T.obj : null;
        if (T) {
          const eigen = !S.art && laeuft;
          // (V39, pkt.frei: two hands on their own ways, no thing between them – read in every picture)
          const frei = T.pkt && T.pkt.frei;
          if (T.neu || frei || (T.kasten && eigen !== T.eigen && (S.art || laeuft))) {
            rahmen(S.x, S.y, S.z, S.az);
            teilRahmen();
            teilPunkte(eigen);
            if (frei) T.ug = 1;
            T.neu = false;
            T.eigen = eigen;
          } else if (T.ug < 1) T.ug = Math.min(1, T.ug + Math.max(0, dt) / 0.4);
        }
        const o = S.o,
          key = !S.art ? '' : gleich(o) ? Kkey : S.art + ' ' + ++Knr;
        FH.war = FH.da;
        FH.da = !!(rief & 8) && !S.art;
        if (key !== Kkey || Tda !== S.Tvor || FH.da !== FH.war) {
          // something new begins, or a part is taken up or let go: from the picture of now
          const z0 = S.zVor;
          // (free hands, before and now: each goes over by itself, and the trunk after them)
          const selbst = FH.da && FH.war && !Kkey;
          if (!selbst && !UE.neu && dt > 0 && dt < 0.4 && (key || Kkey || Tda !== S.Tvor || FH.da !== FH.war)) {
            merke();
            UE.dauer = key === Kkey ? 0.3 : 0.5;
          } else if (!selbst || UE.neu || !(dt > 0 && dt < 0.4)) UE.w = 1;
          if (T && Tda !== S.Tvor) T.fest = false;
          S.Tvor = Tda;
          S.zVor = z0;
        }
        if (key !== Kkey) {
          for (const k in wz) wz[k].g.visible = false;
          if (schr) schr.visible = false;
          const hv = K ? K.fr.z : FR.z;
          if (key) {
            BK.an = false;
            griffStart(S.art, o);
            if (Math.abs(K.fr.z - hv) > 0.25) UE.dauer = 0.6 + 0.5 * Math.abs(K.fr.z - hv); // up or down a platform
            // natur-trupp: in the time lapse he is there before it is over (o.film: how long one sees this grip, seconds)
            if (o.film) UE.dauer = Math.min(UE.dauer, Math.max(0.09, o.film * 0.55));
          } else K = null;
          Kkey = key;
        }
        // between two grips up there one stays up; walking off, one steps down
        if (!K && BK.an && (rief & 1 || Math.hypot(S.x - BK.sx, S.y - BK.sy) > 0.05)) {
          BK.an = false;
          if (UE.w >= 1 && !UE.neu && dt > 0 && dt < 0.4) merke();
          UE.dauer = 0.6 + 0.4 * BK.h;
        }
        if (K) griffBild(S.tg);
        else if (FH.da) {
          rahmen(S.x, S.y, S.z, S.az);
          freiBild(S.frei);
        } else {
          if (BK.an) rahmen(BK.x, BK.y, BK.z, BK.az);
          else rahmen(S.x, S.y, S.z, S.az);
          haltungLeer(H);
          geher(dt);
          DB.faust(S.behalte && !T);
        }
        if (K) DB.vor(R, H, K);
        uebergang(dt);
        if (T && UE.w >= 1) T.fest = true;
        if (!BK.an && UE.w >= 1) bockWeg();
        UE.neu = false;
        freiMerk();
        R.bildEnde();
        g.position.set(FR.x, FR.z, -FR.y);
        g.rotation.y = -FR.az * D2R;
        R.schreibe();
        T = Tganz;
        if (K && K.W) K.W.g.visible = true;
        if (K && K.W2) K.W2.g.visible = true;
        // natur-trupp: on the way the tool goes with the hand, and a nail is there when the hand is
        DB.nach(K, UE.w, S.behalte && !T);
        if (K && schr && UE.w < 0.8) schr.visible = false;
        U.dirty();
      },
      _: {
        S,
        H,
        FR,
        get K() {
          return K;
        },
        get T() {
          return T;
        },
        wz,
        DB,
      },
    };
    // both places further away than arms and a bent back go (a little less once it is in the hands)
    function zuFern() {
      const p = T.pkt;
      if (!p || T.lokal || (!p.l && !p.r)) return false;
      rahmen(S.x, S.y, S.z, S.az);
      let d = 9;
      for (const q of [p.l, p.r])
        if (q) {
          hin(q[0], q[1], q[2], _a);
          d = Math.min(d, Math.hypot(_a.x, _a.z, (_a.y - R.mass.schulter) * (_a.y > R.mass.schulter ? 1 : 0.35)));
        }
      return (T.fern = d > (T.fern === false ? 1.05 : 0.8) * (P.h / 1.8));
    }
    function zuWeit() {
      _a.set(S.x, S.z + 1, -S.y);
      return _a.distanceToSquared(U.cam.position) > WEIT * WEIT;
    }
    return F;
  }
  const schlaege = (art, dauer) => GGGRIFFE.schlaege(ART[art], dauer);
  const abstand = (art, h = 1) => {
    const D = ART[art];
    return D && D.abstand ? (typeof D.abstand === 'function' ? D.abstand(h) : D.abstand) : 0.6;
  };
  return { umgebung, figur, neu, schlaege, abstand, PERSON, WER, ARTEN: Object.keys(ART) };
})();
if (typeof window !== 'undefined') window.GGHAND = GGHAND;
