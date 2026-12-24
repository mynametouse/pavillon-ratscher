// ===================== echt-bauen: what the hands do – one movement per art of grip, as a function of time (GGGRIFFE, only three.js) =====================
// Each art: takt (seconds of one round), bei (the blows in it), abstand (metres from the place), stand(K) chooses tool, stance and distance once,
// bewege(K, t, H) sets the posture H and the tool for the time t. Frame: the figure's (x left, y up, z ahead, metres; gg/gg_hand.js), the place
// is K.A, its height over the feet K.u. Tool frames: gg/gg_werkzeug.js (the working tip at the origin, +z the way it works).
// folgt: the hands follow a part that the caller moves, weich: the whole body moves with the work (either way the posture is worked out anew each
// time instead of once for the round); teil: the hands lie on that part.
import * as THREE from 'three';
export const GGGRIFFE = (() => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const glatt = s => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
  const misch = (a, b, w) => a + (b - a) * w;
  const X = new V3(1, 0, 0),
    Y = new V3(0, 1, 0);
  const _x = new V3(),
    _y = new V3(),
    _z = new V3(),
    _v = new V3(),
    _u = new V3(),
    _p = new V3(),
    _f = new V3(),
    _t = new V3(),
    _d = new V3(),
    _m = new THREE.Matrix4();
  // ---- curves through keys: [t, value, ease to the next] – 0 soft, 1 speeding up (a blow), 2 slowing down (after it), 3 even ----
  const EASE = [glatt, s => s * s, s => 1 - (1 - s) * (1 - s), s => s];
  function lauf(k, t) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (t <= k[i][0]) {
        const a = k[i - 1],
          b = k[i];
        return a[1] + (b[1] - a[1]) * EASE[a[2] || 0]((t - a[0]) / (b[0] - a[0]));
      }
    return k[k.length - 1][1];
  }
  // one column of a table of keys [t, a, b, c …], through its points without a halt (Catmull–Rom, flat at its ends)
  function kurve(k, t, j) {
    const n = k.length;
    if (t <= k[0][0]) return k[0][j];
    if (t >= k[n - 1][0]) return k[n - 1][j];
    let i = 0;
    while (t > k[i + 1][0]) i++;
    const a = k[Math.max(0, i - 1)],
      b = k[i],
      c = k[i + 1],
      d = k[Math.min(n - 1, i + 2)],
      h = c[0] - b[0],
      s = (t - b[0]) / h,
      m = i && (c[j] - b[j]) * (b[j] - a[j]) > 0 ? ((c[j] - a[j]) / (c[0] - a[0])) * h : 0, // no overshoot at a turning point
      e = i + 2 < n && (d[j] - c[j]) * (c[j] - b[j]) > 0 ? ((d[j] - b[j]) / (d[0] - b[0])) * h : 0,
      s2 = s * s,
      s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * b[j] + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * c[j] + (s3 - s2) * e;
  }
  const W6 = [0, 0, 0, 0, 0, 0];
  // ---- stances ----
  // on both feet: b apart, s the left foot ahead, tief: 0…0.5 how far the hips go down, beuge: the trunk forward (rad)
  function steh(H, b, s, tief, beuge) {
    H.fL.x = b / 2;
    H.fR.x = -b / 2;
    H.fL.z = s / 2;
    H.fR.z = -s / 2;
    H.fL.yaw = 0.14;
    H.fR.yaw = -0.2 - Math.abs(s) * 0.8;
    H.hy = 1 - tief;
    H.pp = beuge * 0.45;
    H.tp = beuge * 0.55;
    H.hz = -0.17 * Math.sin(beuge) - tief * 0.12;
  }
  // the right knee on the ground at kz, the left foot ahead of it; hy: the hips' height (0.53 upright over the knee, 0.36 back on the heel)
  function knien(H, K, kz, hy, beuge) {
    const s = K.sk;
    H.fR.knie = true;
    H.fR.kx = -0.12 * s;
    H.fR.kz = kz;
    H.fL.x = 0.19 * s;
    H.fL.z = kz + 0.31 * s;
    H.fL.yaw = 0.35;
    H.hy = (hy / 0.53) * K.R.mass.knie;
    H.pp = beuge * 0.5;
    H.tp = beuge * 0.5;
    H.knieAus = 0.3;
  }
  // both knees on the ground
  function knien2(H, K, kz, hy, beuge) {
    const s = K.sk;
    for (let i = 0; i < 2; i++) {
      const f = i ? H.fR : H.fL,
        k = i ? -1 : 1;
      f.knie = true;
      f.kx = 0.14 * s * k;
      f.kz = kz;
    }
    H.hy = (hy / 0.53) * K.R.mass.knie;
    H.pp = beuge * 0.55;
    H.tp = beuge * 0.45;
  }
  // down to something at the height y, z ahead of the feet: knees and hips bend, the back stays long, the shoulders over the hands
  function hocke(H, K, y, z) {
    const s = K.sk,
      M = K.R.mass,
      ys = clamp(y + 0.6 * s, 0.66 * s, M.schulter),
      tiefe = clamp((M.schulter - ys) / (M.schulter - 0.66 * s), 0, 1),
      w = 0.06 + 1.02 * glatt(tiefe * 0.85 + 0.075 * (tiefe > 0 ? 1 : 0));
    steh(H, 0.36, 0.16, 0, w);
    const hy = clamp(ys - M.rumpf * Math.cos(w), 0.4 * s, M.wurzel);
    H.hy = hy / M.wurzel;
    H.hz = clamp(z - 0.1 - M.rumpf * Math.sin(w), -0.34 * s, 0.04);
    H.pp = w * 0.56;
    H.tp = w * 0.44;
    H.knieAus = 0.32;
    H.fL.ferse = H.fR.ferse = clamp((0.62 - H.hy) * 1.6, 0, 0.35);
    return tiefe;
  }
  // working from the front one stands closer the higher the place is
  const naeher = (K, ab) => misch(ab, ab - 0.15, clamp((K.u - 1.35) / 0.5, 0, 1));
  // the stance for a place of work at height u: kneeling low, standing with the trunk bent, upright
  function haltung(K, H, beuge0 = 0.08) {
    if (K.u > 1.5) beuge0 *= 0.3;
    if (K.kniet) knien(H, K, 0, misch(0.5, 0.53, clamp(K.u / 0.4, 0, 1)), misch(0.62, 0.28, clamp(K.u / 0.6, 0, 1)));
    else steh(H, 0.3, 0.24, K.u < 0.95 ? 0.04 : 0.01, K.u < 1.05 ? beuge0 + (1.05 - K.u) * 0.95 : beuge0);
  }
  function blick(H, v, w = 1) {
    H.blick.copy(v);
    H.blickW = w;
  }
  // natur-trupp: who does it with somebody else (K.zu: that one's head) looks at him from the share a of the time to b, and nods
  const _w = new V3();
  function zumAndern(K, H, p, a, b) {
    if (!K.zu || p <= a || p >= b) return;
    const d = b - a,
      w = glatt((p - a) / (d * 0.28)) * (1 - glatt((p - a - d * 0.68) / (d * 0.32))),
      nick = Math.sin(clamp((p - a - d * 0.3) / (d * 0.4), 0, 1) * Math.PI);
    _w.copy(K.Z);
    _w.y -= 0.28 * nick;
    H.blick.lerp(_w, w);
    H.blickW = misch(H.blickW, 0.95, w);
  }
  // ---- the tool: its tip at p, working along d, its +y as near to u as it can ----
  function richte(W, p, d, u) {
    _z.copy(d).normalize();
    _x.crossVectors(u, _z).normalize();
    _y.crossVectors(_z, _x);
    W.g.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    W.g.position.copy(p);
  }
  // the hands where the tool has its handles
  function amWerk(W, Z, sd) {
    const g = W[sd];
    Z.w = 1;
    Z.P.copy(g.p).applyQuaternion(W.g.quaternion).add(W.g.position);
    Z.t.copy(g.t).applyQuaternion(W.g.quaternion);
    Z.r = g.r;
    Z.h = g.h;
    Z.f = Z.fl = null;
    Z.kneif = !!g.kneif;
    Z.qw = W.g.quaternion;
    if (g.f) {
      Z._f.copy(g.f).applyQuaternion(W.g.quaternion);
      Z.f = Z._f;
    }
    if (g.fl) {
      Z._fl.copy(g.fl).applyQuaternion(W.g.quaternion);
      Z.fl = Z._fl;
    }
  }
  // a goal by hand: middle, fingers' way, index side
  function hand(Z, p, f, t, h, r = 0.015) {
    Z.w = 1;
    Z.P.copy(p);
    Z.t.copy(t).normalize();
    Z._f.copy(f).normalize();
    Z.f = Z._f;
    Z.fl = null;
    Z.h = h;
    Z.r = r;
    Z.kneif = false;
    Z.qw = null;
  }
  // the palm flat on something: it presses along fl, the fingers along f
  function flach(Z, p, f, fl, h = 'flach') {
    Z.w = 1;
    Z.P.copy(p);
    Z._f.copy(f).normalize();
    Z._fl.copy(fl).normalize();
    Z.f = Z._f;
    Z.fl = Z._fl;
    Z.h = h;
    Z.r = -0.003;
    Z.kneif = false;
    Z.qw = null;
  }
  // the way of a hand from where it was put (goal a, with a fingers' way) to goal b: w 0…1, a little in front of the body on the way
  const _A = { P: new V3(), f: new V3(), t: new V3(), h: 'greif', r: 0, k: false };
  function merk(Z) {
    _A.P.copy(Z.P);
    _A.t.copy(Z.t);
    _A.h = Z.h;
    _A.r = Z.r;
    _A.k = Z.kneif;
    if (Z.fl) {
      _A.f.copy(Z.f);
      _A.t.crossVectors(Z.fl, Z.f); // (left hand)
    } else if (Z.f) _A.f.copy(Z.f);
    else
      _A.f
        .set(0, -0.3, 1)
        .addScaledVector(_A.t, -_A.t.z + 0.3 * _A.t.y)
        .normalize();
  }
  function von(Z, w, bogen = 0.05) {
    // Z holds the goal b (with a fingers' way); mixed with what merk kept
    if (w >= 1) return;
    const bh = Z.h;
    if (Z.fl) {
      _t.crossVectors(Z.fl, Z.f);
      Z.t.copy(_t);
      Z.fl = null;
    }
    if (!Z.f) {
      Z._f
        .set(0, -0.3, 1)
        .addScaledVector(Z.t, -Z.t.z + 0.3 * Z.t.y)
        .normalize();
      Z.f = Z._f;
    }
    Z.P.lerpVectors(_A.P, Z.P, w);
    Z.P.z += Math.sin(Math.PI * w) * bogen;
    Z._f
      .copy(Z.f)
      .multiplyScalar(w)
      .addScaledVector(_A.f, 1 - w);
    if (Z._f.lengthSq() < 1e-3) Z._f.set(0, -1, 0);
    Z._f.normalize();
    Z.f = Z._f;
    Z.t.multiplyScalar(w).addScaledVector(_A.t, 1 - w);
    if (Z.t.lengthSq() < 1e-3) Z.t.set(0, 0, 1);
    Z.t.normalize();
    Z.r = misch(_A.r, Z.r, w);
    Z.qw = null;
    Z.kneif = w < 0.5 ? _A.k : Z.kneif;
    Z.h = _A.h;
    Z.h2 = bh;
    Z.hw = w;
  }
  // ---- places on one's own body for the free hand ----
  // where the hips will be: the posture and the stretch that this grip needs (K.dH), over a knee that stays on the ground
  const _h = new V3();
  function hueften(K, H) {
    const d = K.dH,
      M = K.R.mass;
    let y = H.hy + (d ? d[1] * 0.9 : 0),
      z = H.hz + (d ? d[2] * 0.9 : 0);
    y *= M.wurzel;
    const f = H.fR.knie ? H.fR : H.fL.knie ? H.fL : null;
    if (f) {
      const L1 = K.R.bein.R.L1;
      z = f.kz - Math.sqrt(Math.max(0.0004, L1 * L1 - Math.min(y - 0.058 * K.sk, L1 * 0.999) ** 2));
    }
    return _h.set(H.hx + (d ? d[0] * 0.9 : 0), y, z);
  }
  // the pouch with screws and nails at the left hip
  function tasche(K, H, Z) {
    const h = hueften(K, H);
    hand(
      Z,
      _p.set(h.x + 0.19 * K.sk, h.y + 0.05, h.z + 0.1),
      _f.set(-0.12, -0.85, 0.42),
      _t.set(0, 0.42, 0.85),
      'spitz',
      0.02
    );
  }
  // resting on the thigh of the leg that is ahead (kneeling), at the hip (standing)
  function ruht(K, H, Z) {
    if (!K.kniet) {
      tasche(K, H, Z);
      Z.h = 'locker';
      return;
    }
    const h = hueften(K, H),
      G = K.R.bein.L,
      hx = h.x + K.R.mass.hueftX,
      ax = H.fL.x,
      ay = K.R.fuss.L.h,
      az = H.fL.z;
    // the knee of that leg: on the circle between hip and ankle, ahead and out
    const dx = ax - hx,
      dy = ay - h.y,
      dz = az - h.z,
      d = Math.min(Math.hypot(dx, dy, dz), G.L * 0.998),
      q = (G.L1 * G.L1 - G.L2 * G.L2 + d * d) / (2 * d),
      r = Math.sqrt(Math.max(0, G.L1 * G.L1 - q * q));
    _u.set(dx, dy, dz).normalize();
    _v.set(Math.sin(H.fL.yaw * 0.7) + H.knieAus, 0, Math.cos(H.fL.yaw * 0.7));
    _v.addScaledVector(_u, -_v.dot(_u)).normalize();
    const kx = hx + _u.x * q + _v.x * r,
      ky = h.y + _u.y * q + _v.y * r,
      kz = h.z + _u.z * q + _v.z * r;
    _v.set(kx - hx, ky - h.y, kz - h.z).normalize(); // along the thigh
    _p.set(misch(hx, kx, 0.78), misch(h.y, ky, 0.78), misch(h.z, kz, 0.78));
    _d.set(0, -1, 0).addScaledVector(_v, _v.y).normalize(); // onto it
    _p.addScaledVector(_d, -0.078 * K.sk);
    _f.set(-0.35, 0, 0).add(_v);
    flach(Z, _p, _f, _d, 'locker');
  }
  // on the hip, the elbow out
  function huefte(K, H, Z, k) {
    const h = hueften(K, H);
    flach(
      Z,
      _p.set(h.x + 0.165 * K.sk * k, h.y + 0.085 * K.sk, h.z + 0.045),
      _f.set(-0.35 * k, -0.35, 0.86),
      _d.set(-k, 0, -0.25),
      'locker'
    );
  }
  const RICHT = { oben: new V3(0, -1, 0), vorn: new V3(0, 0, 1), unten: new V3(0, 1, 0) };
  const AUF = { oben: new V3(0, 0, 1), vorn: new V3(0, 1, 0), unten: new V3(0, 0, -1) }; // which way the tool's +y looks then
  const seite = (K, grenze) => (K.seite = K.o.seite && RICHT[K.o.seite] ? K.o.seite : K.u < grenze ? 'oben' : 'vorn');
  // the left hand at a screw or a nail: thumb and first fingers from the left, the others out of the way
  const SH = {
    oben: { f: new V3(-0.5, -0.78, 0.36), t: new V3(-0.42, -0.1, -0.9) },
    vorn: { f: new V3(-0.62, 0.05, 0.78), t: new V3(0.05, 1, 0.0) },
    unten: { f: new V3(-0.45, 0.8, 0.35), t: new V3(0.1, -0.35, 0.93) },
  };
  function kneife(Z, p, s) {
    const q = SH[s];
    hand(Z, p, q.f, q.t, 'spitz', 0);
    Z.kneif = true;
  }
  const _S = new V3(),
    _N = new V3(); // the nail (the other scratch vectors do not outlive a helper)
  // ---- screwing and drilling share the machine ----
  function maschine(K, H, p, tipp, druck, dreht, klack, t) {
    const s = K.seite,
      d = RICHT[s],
      W = K.W;
    haltung(K, H);
    H.tp += 0.045 * druck;
    H.hz += K.kniet ? 0 : 0.012 * druck;
    if (!W) return;
    _p.copy(K.A).addScaledVector(d, -tipp);
    richte(W, _p, d, AUF[s]);
    // it trembles while it turns, and twists back when the clutch lets go
    W.g.rotateZ(dreht * (0.012 * Math.sin(t * 71) + 0.02) + klack * 0.1);
    amWerk(W, H.R, 'R');
    amWerk(W, H.L, s === 'oben' ? 'Lo' : 'L');
    blick(H, K.A);
  }
  // ---- a blow with a hammer: k 0…1 how far it is drawn back; the hand rises and comes back, the head goes round it ----
  const _qx = new QT();
  function schlag(K, H, W, ziel, k, weit) {
    const s = K.seite,
      w = -k * weit;
    richte(W, ziel, RICHT[s], AUF[s]);
    if (s === 'oben') W.g.rotateX(0.12); // the hand a little higher than the nail
    _qx.setFromAxisAngle(X, w);
    // about the fist
    _u.copy(W.R.p).applyQuaternion(W.g.quaternion).add(W.g.position);
    W.g.position.sub(_u).applyQuaternion(_qx).add(_u);
    W.g.quaternion.premultiply(_qx);
    if (s === 'oben') {
      W.g.position.y += k * weit * 0.13;
      W.g.position.z -= k * weit * 0.02;
      W.g.position.x -= k * weit * 0.07; // past the head on its right
    } else {
      W.g.position.y += k * weit * 0.03;
      W.g.position.z -= k * weit * 0.1;
    }
    amWerk(W, H.R, 'R');
  }
  // two hands on a shaft: where along it, which way the index finger looks
  function amStiel(W, Z, z, y, vorn, r) {
    Z.w = 1;
    Z.P.set(0, y, z).applyQuaternion(W.g.quaternion).add(W.g.position);
    Z.t.set(0, 0, vorn).applyQuaternion(W.g.quaternion);
    Z.f = Z.fl = null;
    Z.r = r;
    Z.h = 'greif';
    Z.kneif = false;
    Z.qw = W.g.quaternion;
  }
  // the lower hand lets go, slides and takes hold again the other way round: its frame by hand on the way (w 0 upright thumb up … 1 thumb to the blade)
  function rutsch(W, Z, z0, z1, y0, y1, w, r) {
    const z = misch(z0, z1, w);
    amStiel(W, Z, z, misch(y0, y1, w), w < 0.5 ? -1 : 1, r);
    if (w > 0.02 && w < 0.98) {
      const o = Math.sin(Math.PI * w);
      _d.set(0, 0, 1).applyQuaternion(W.g.quaternion); // towards the blade
      Z.t.copy(_d).multiplyScalar(-Math.cos(Math.PI * w));
      // turned about the way the fingers point
      _f.set(-0.55, -0.35, 0.75).addScaledVector(_d, -_d.dot(_f)).normalize();
      _x.crossVectors(_d, _f);
      Z.t.addScaledVector(_x, o).normalize();
      Z._f.copy(_f);
      Z.f = Z._f;
      Z.P.addScaledVector(_f, -0.03 * o);
      Z.h2 = 'locker';
      Z.hw = o * 0.8;
    }
  }

  // curves used by one movement each
  const WEG = {
    waage: [
      [0.8, 0, 0],
      [1.6, 1, 0],
      [3.6, 1, 0],
      [4.4, 0],
    ],
    augen: [
      [1.5, -0.33, 0],
      [2.2, 0.33, 0],
      [2.4, 0.33, 0],
      [3.0, -0.36, 0],
      [3.7, -0.36, 0],
      [4.7, 0.3],
    ],
    zeigt: [
      [1.4, 0, 0],
      [2.1, 1, 0],
      [3.4, 1, 0],
      [4.1, 0],
    ],
    blick: [
      [0, 0, 0],
      [1.2, 0.35, 0],
      [2.4, 0.1, 0],
      [3.4, -0.4, 0],
      [4.6, -0.1, 0],
      [6, 0],
    ],
    nickt: [
      [4.5, 0, 0],
      [4.75, 1, 0],
      [5.0, 0.1, 0],
      [5.25, 0.8, 0],
      [5.6, 0],
    ],
    tunkt: [
      [2.4, 0, 0],
      [3.05, 1, 0],
      [3.45, 1, 0],
      [4.2, 0],
    ],
  };
  const ART = {
    // ================= with a part in the hands =================
    // taking it up: down to it, both hands on it, up again (the caller lifts it from 0.3 of the time on)
    holen: {
      teil: true,
      hoehe: 1.55,
      folgt: true,
      abstand: 0.5,
      stand(K) {
        K.ab = 0.48;
      },
      bewege(K, t, H) {
        const T = K.o.dauer || 3,
          p = t / T,
          A = K.A;
        let y = A.y,
          z = A.z;
        const g = K.greifen(); // where the hands lie on it now
        if (g) {
          y = g.y;
          z = g.z;
        } else y = misch(1.0 * K.sk, A.y, glatt(p / 0.27));
        hocke(H, K, y, z);
        blick(H, A, 0.9);
        zumAndern(K, H, p, 0.02, 0.34); // natur-trupp: a look at the other one, a nod: up with it
        if (!g) {
          const w = glatt(p / 0.24);
          for (const [Z, k] of [
            [H.L, 1],
            [H.R, -1],
          ])
            hand(
              Z,
              _p.set(misch(0.25, 0.27, w) * k, misch(0.86 * K.sk, A.y + 0.01, w), misch(0.12, A.z, w)),
              _f.set(0.12 * -k, -0.85, 0.5),
              _t.set(0.15 * -k, 0.4, 0.9),
              'haken',
              0.03
            );
        }
      },
    },
    // setting it: the hands go with it to its place, the eyes on the joint
    setzen: {
      teil: true,
      hoehe: 1.55,
      folgt: true,
      abstand: 0.55,
      stand(K) {
        K.ab = 0.55;
      },
      rel: [
        [0, 1],
        [0.66, 0.12],
        [0.92, 0],
      ],
      bewege(K, t, H) {
        const p = t / (K.o.dauer || 3),
          A = K.A,
          k = lauf(this.rel, p);
        K.erg.rel[2] = 0.3 * k;
        const g = K.greifen();
        let y = A.y + 0.3 * k,
          z = A.z - 0.08 * k;
        if (g) {
          y = g.y;
          z = g.z;
        }
        hocke(H, K, y, z);
        blick(H, A, 0.9);
        zumAndern(K, H, p, 0.86, 1.3); // natur-trupp: … and when it sits
        if (!g) {
          hand(H.R, _p.set(-0.24, y, z), _f.set(0.1, -0.3, 1), _t.set(-1, 0, 0), 'haken', 0.03);
          hand(H.L, _p.set(0.24, y, z), _f.set(-0.1, -0.3, 1), _t.set(1, 0, 0), 'haken', 0.03);
        }
      },
    },
    // laying slabs, stones, strips: on the knees, the part down between the hands, a little shaken into its bed
    legen: {
      teil: true,
      folgt: true,
      abstand: 0.5,
      stand(K) {
        K.ab = 0.45;
        K.kniet = K.u < 0.5;
      },
      bewege(K, t, H) {
        const p = t / (K.o.dauer || 3),
          A = K.A,
          k = lauf(ART.setzen.rel, p);
        K.erg.rel[2] = 0.3 * k;
        const g = K.greifen(),
          y = g ? g.y : A.y + 0.3 * k + 0.02,
          z = g ? g.z : A.z - 0.06 * k;
        if (K.kniet)
          knien(H, K, 0.0, misch(0.53, 0.5, clamp((0.75 - y) / 0.6, 0, 1)), 0.18 + 0.7 * clamp((0.8 - y) / 0.75, 0, 1));
        else hocke(H, K, y, z);
        blick(H, A, 0.95);
        if (!g)
          for (const [Z, s] of [
            [H.L, 1],
            [H.R, -1],
          ])
            hand(Z, _p.set(0.2 * s, y, z), _f.set(-0.1 * s, -0.75, 0.65), _t.set(0, 0.65, 0.75), 'kante', 0.004);
      },
    },
    // carrying on the spot
    tragen: {
      teil: true,
      hoehe: 1.55,
      folgt: true,
      abstand: 0.4,
      stand(K) {
        K.ab = 0.4;
      },
      bewege(K, t, H) {
        const g = K.greifen();
        hocke(H, K, g ? Math.max(g.y, 0.8 * K.sk) : 1, g ? g.z : 0.35);
        H.tr += Math.sin(t * 0.8) * 0.01;
        blick(H, _v.set(0, 1.3, 3), 0.4);
        if (!g)
          for (const [Z, s] of [
            [H.L, 1],
            [H.R, -1],
          ])
            hand(Z, _p.set(0.24 * s, 0.98 * K.sk, 0.33), _f.set(-0.2 * s, 0, 1), _t.set(s, 0, 0), 'haken', 0.03);
      },
    },
    // holding: both hands on the part (or where it would be), the body still
    halten: {
      teil: true,
      hoehe: 1.55,
      abstand: 0.52,
      stand(K) {
        K.ab = 0.5;
        K.kniet = K.u < 0.4;
      },
      bewege(K, t, H) {
        const A = K.A;
        haltung(K, H, 0.05);
        H.tr += Math.sin(t * 0.9) * 0.008;
        blick(H, _v.set(A.x, A.y + 0.05, A.z), 0.7);
        const hoch = K.u > 0.95 && K.o.seite !== 'oben';
        if (hoch) {
          // a post: one hand over the other
          hand(H.R, _p.set(A.x - 0.02, A.y + 0.14, A.z - 0.02), _f.set(0.15, 0.1, 1), _t.set(0, 1, 0), 'haken', 0.045);
          hand(H.L, _p.set(A.x + 0.02, A.y - 0.2, A.z - 0.02), _f.set(-0.15, 0, 1), _t.set(0, 1, 0), 'haken', 0.045);
        } else {
          // something lying: pressed down from above
          for (const [Z, s] of [
            [H.L, 1],
            [H.R, -1],
          ])
            flach(Z, _p.set(A.x + 0.24 * s, A.y, A.z), _f.set(-0.2 * s, 0, 1), _d.set(0, -1, 0));
        }
      },
    },
    // ================= machines =================
    // the cordless driver: the left hand holds the screw until it bites, then steadies the machine; clutch, back, the next screw from the pouch
    schrauben: {
      takt: 3.6,
      kern: [0.25, 2.8],
      bei: [2.3],
      abstand: h => (h < 0.62 ? 0.5 : h < 1 ? 0.46 : 0.62),
      stand(K) {
        const s = seite(K, 1.0);
        K.werk = 'akkuschrauber';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.46 : s === 'oben' ? 0.42 : naeher(K, 0.62);
        K.quer = -0.09;
      },
      weg: [
        [0, 0.09],
        [0.4, 0.0455, 0],
        [0.75, 0.045, 3],
        [2.25, 0, 0],
        [2.5, 0, 0],
        [2.95, 0.11, 0],
        [3.6, 0.09],
      ],
      druck: [
        [0, 0],
        [0.7, 0],
        [1.2, 1],
        [2.3, 1],
        [2.7, 0],
      ],
      bewege(K, t, H) {
        const p = t % 3.6,
          tipp = lauf(this.weg, p);
        maschine(
          K,
          H,
          p,
          tipp,
          lauf(this.druck, p),
          p > 0.6 && p < 2.3 ? 1 : 0,
          p > 2.3 ? Math.exp(-(p - 2.3) * 14) : 0,
          t
        );
        if (!K.W) return;
        K.spitze = p > 2.26 && p < 2.48 ? K.A : null;
        K.zeigSchraube(p < 2.5 || p > 3.1 ? Math.min(0.045, tipp) : 0);
        // the left hand: at the screw – steadying – to the pouch and back with the next one
        _S.copy(K.A).addScaledVector(RICHT[K.seite], -0.026);
        if (p < 1.15) {
          const w = glatt((p - 0.72) / 0.43);
          kneife(H.L, _S, K.seite);
          merk(H.L);
          amWerk(K.W, H.L, K.seite === 'oben' ? 'Lo' : 'L');
          von(H.L, w);
          if (w <= 0) kneife(H.L, _S, K.seite);
        } else if (p > 2.45) {
          const w = glatt((p - 2.45) / 0.45),
            v = glatt((p - 3.1) / 0.48);
          if (v <= 0) {
            merk(H.L);
            tasche(K, H, H.L);
            von(H.L, w);
          } else {
            tasche(K, H, H.L);
            merk(H.L);
            kneife(H.L, _S, K.seite);
            von(H.L, v);
          }
        }
      },
      tiefe: p => clamp((p - 0.75) / 1.5, 0, 1),
    },
    // drilling: both hands on the machine, in, once back for the chips, through, out
    bohren: {
      takt: 3.2,
      kern: [0.1, 2.75],
      bei: [1.95],
      abstand: h => (h < 0.62 ? 0.52 : h < 1 ? 0.46 : 0.66),
      stand(K) {
        const s = seite(K, 1.0);
        K.werk = 'bohrer';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.46 : s === 'oben' ? 0.42 : naeher(K, 0.68);
        K.quer = -0.09;
      },
      weg: [
        [0, 0.05],
        [0.35, 0, 0],
        [0.55, 0, 3],
        [1.95, -0.08, 0],
        [2.15, -0.08, 0],
        [2.7, 0.06, 0],
        [3.2, 0.05],
      ],
      bewege(K, t, H) {
        const p = t % 3.2,
          tipp = lauf(this.weg, p);
        maschine(K, H, p, tipp, clamp(-tipp / 0.05, 0, 1.4), p > 0.45 && p < 2.6 ? 1 : 0, 0, t);
        K.spitze = p > 0.36 && p < 0.54 ? K.A : null;
      },
      tiefe: p => clamp((p - 0.55) / 1.4, 0, 1),
    },
    // ================= blows =================
    // the hammer: the left hand holds the nail for two light blows, takes the fingers away, then three real ones; the next nail from the pouch
    haemmern: {
      takt: 5.2,
      kern: [0.3, 4.12],
      bei: [0.75, 1.35, 2.35, 3.15, 3.95],
      abstand: h => (h < 0.62 ? 0.52 : 0.56),
      stand(K) {
        seite(K, 1.0);
        K.werk = 'hammer';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.46 : K.seite === 'oben' ? 0.5 : naeher(K, 0.52);
        K.quer = -0.1;
      },
      // how far it is drawn back
      hub: [
        [0, 0.16],
        [0.45, 0.5, 1],
        [0.75, 0, 2],
        [0.85, 0.08, 0],
        [1.1, 0.5, 1],
        [1.35, 0, 2],
        [1.46, 0.1, 0],
        [2.12, 1, 1],
        [2.35, 0, 2],
        [2.45, 0.12, 0],
        [2.92, 1, 1],
        [3.15, 0, 2],
        [3.25, 0.12, 0],
        [3.72, 1, 1],
        [3.95, 0, 2],
        [4.06, 0.1, 0],
        [4.7, 0.3, 0],
        [5.2, 0.16],
      ],
      nagel: [
        [0, 0.055],
        [0.7499, 0.055, 3],
        [0.76, 0.047],
        [1.3499, 0.047, 3],
        [1.36, 0.038],
        [2.3499, 0.038, 3],
        [2.36, 0.024],
        [3.1499, 0.024, 3],
        [3.16, 0.01],
        [3.9499, 0.01, 3],
        [3.96, 0],
      ],
      bewege(K, t, H) {
        const p = t % 5.2,
          k = lauf(this.hub, p),
          l = lauf(this.nagel, p + 0.012);
        haltung(K, H, 0.12);
        H.tp += -0.07 * k;
        H.ty += -0.12 * k - 0.16 * (1 - glatt((p - 1.4) / 0.5) * (1 - glatt((p - 4.5) / 0.6)));
        blick(H, K.A);
        const W = K.W;
        if (!W) return;
        _S.copy(K.A).addScaledVector(RICHT[K.seite], -l);
        const leicht = p < 1.6 || p > 4.1;
        schlag(K, H, W, _S, k, leicht ? 0.95 : 1.5);
        K.spitze = null;
        for (const b of this.bei) if (p >= b && p < b + 0.012) K.spitze = K.S.copy(_S);
        K.zeigSchraube(p < 4.3 ? l : 0);
        // the left hand
        _N.copy(K.A).addScaledVector(RICHT[K.seite], -0.027);
        if (p < 1.4) kneife(H.L, _N, K.seite);
        else if (p < 4.1) {
          kneife(H.L, _N, K.seite);
          merk(H.L);
          ruht(K, H, H.L);
          von(H.L, glatt((p - 1.42) / 0.4));
        } else {
          const w = glatt((p - 4.05) / 0.35),
            v = glatt((p - 4.6) / 0.55);
          ruht(K, H, H.L);
          merk(H.L);
          tasche(K, H, H.L);
          von(H.L, w);
          if (v > 0) {
            tasche(K, H, H.L);
            merk(H.L);
            kneife(H.L, _N, K.seite);
            von(H.L, v);
          }
        }
      },
      tiefe: p => 1 - lauf(ART.haemmern.nagel, p) / 0.055,
    },
    // the rubber mallet: short, soft, the left hand feels whether it sits
    klopfen: {
      takt: 2.4,
      kern: [0.05, 1.85],
      bei: [0.45, 1.05, 1.65],
      abstand: h => (h < 0.62 ? 0.52 : 0.56),
      stand(K) {
        seite(K, 1.0);
        K.werk = 'gummihammer';
        K.kniet = K.u < 0.62;
        K.ab = 0.54;
        K.quer = -0.1;
      },
      hub: [
        [0, 0.55, 1],
        [0.0001, 0.55, 0],
        [0.2, 0.6, 1],
        [0.45, 0, 2],
        [0.56, 0.12, 0],
        [0.8, 0.6, 1],
        [1.05, 0, 2],
        [1.16, 0.12, 0],
        [1.4, 0.6, 1],
        [1.65, 0, 2],
        [1.8, 0.15, 0],
        [2.4, 0.55],
      ],
      bewege(K, t, H) {
        const p = t % 2.4,
          k = lauf(this.hub, p);
        haltung(K, H, 0.12);
        H.tp -= 0.03 * k;
        blick(H, K.A);
        const W = K.W;
        if (!W) return;
        schlag(K, H, W, K.A, k, 0.85);
        K.spitze = null;
        for (const b of this.bei) if (p >= b && p < b + 0.012) K.spitze = K.A;
        if (K.seite === 'oben')
          flach(H.L, _p.set(K.A.x + 0.2, K.A.y, K.A.z - 0.1), _f.set(-0.25, 0, 1), _d.set(0, -1, 0));
        else flach(H.L, _p.set(K.A.x + 0.24, K.A.y - 0.05, K.A.z), _f.set(-0.25, 1, 0), _d.set(0, 0, 1));
      },
      tiefe: p => clamp(p / 1.65, 0, 1),
    },
    // the tamper: up with both arms and the legs, let it fall, the knees give way
    stampfen: {
      takt: 1.25,
      bei: [0.72],
      abstand: 0.42,
      stand(K) {
        K.werk = 'stampfer';
        K.ab = 0.42;
      },
      hub: [
        [0, 0, 0],
        [0.12, 0, 0],
        [0.52, 1, 1],
        [0.72, 0, 3],
        [1.25, 0],
      ],
      bewege(K, t, H) {
        const p = t % 1.25,
          k = lauf(this.hub, p),
          nach = p > 0.72 ? Math.exp(-(p - 0.72) * 9) * Math.sin(Math.min(Math.PI, (p - 0.72) * 14)) : 0;
        steh(H, 0.42, 0.12, 0.05 - 0.04 * k + 0.035 * nach, 0.3 - 0.16 * k + 0.05 * nach);
        const W = K.W,
          v = Math.floor(t / 1.25) * 2.4; // every blow turned a little, on the same spot
        if (!W) return;
        _p.set(K.A.x, K.A.y + 0.24 * k, K.A.z - 0.02 * k);
        richte(W, _p, _d.set(0.0, -1, 0.05 - 0.06 * k), _u.set(Math.sin(Math.sin(v) * 0.3), 0, 1));
        amWerk(W, H.R, 'R');
        amWerk(W, H.L, 'L');
        K.spitze = p > 0.71 && p < 1.2 ? K.A : null;
        blick(H, K.A, 0.9);
      },
      tiefe: () => 1,
    },
    // ================= earth =================
    // digging: the edge set, the foot pushes it in, the shaft levered back, lifted, turned to the left, tipped, back. The spade by two points in
    // the frame of the turning body: its edge against the place (x, y, z) and its handle (x over the ground, y, z)
    graben: {
      takt: 5.4,
      kern: [0.1, 4.95],
      bei: [1.15, 4.0],
      abstand: 0.5,
      weich: true,
      stand(K) {
        K.werk = 'spaten';
        K.ab = 0.5;
        K.quer = 0.03;
      },
      // t, edge x, y, z, handle x, y, z
      weg: [
        [0, 0, 0.05, 0, -0.03, 1.12, 0.36],
        [0.3, 0, 0, 0, -0.03, 1.08, 0.37],
        [0.62, 0, -0.012, 0, -0.03, 1.06, 0.38],
        [1.15, 0, -0.21, 0.02, -0.03, 0.87, 0.4],
        [1.55, 0, -0.21, 0.02, -0.04, 0.86, 0.36],
        [2.15, 0, -0.12, 0.14, -0.14, 0.79, 0.16],
        [2.9, 0.04, 0.36, 0.42, -0.28, 0.88, 0.0],
        [3.6, 0.02, 0.56, 0.4, -0.34, 0.95, -0.06],
        [4.35, 0.02, 0.56, 0.4, -0.34, 0.96, -0.06],
        [5.4, 0, 0.05, 0, -0.03, 1.12, 0.36],
      ],
      dreh: [
        [0, 0],
        [2.7, 0, 0],
        [3.7, 1.05, 0],
        [4.3, 1.05, 0],
        [5.2, 0],
      ],
      kipp: [
        [0, 0],
        [3.6, 0, 1],
        [4.0, 1.9, 0],
        [4.35, 1.9, 0],
        [4.95, 0],
      ],
      fuss: [
        [0, 0],
        [0.1, 0, 0],
        [0.5, 1, 0],
        [1.25, 1, 0],
        [1.7, 0],
      ],
      rutscht: [
        [0, 0],
        [1.45, 0, 0],
        [2.7, 1, 0],
        [4.4, 1, 0],
        [5.3, 0],
      ],
      tritt: [
        [0.5, 0, 0],
        [0.8, 1, 0],
        [1.15, 1, 0],
        [1.5, 0],
      ],
      buecken: [
        [0, 0.22],
        [0.6, 0.22, 0],
        [1.15, 0.36, 0],
        [1.55, 0.36, 0],
        [2.15, 0.46, 0],
        [2.9, 0.26, 0],
        [4.3, 0.18, 0],
        [5.4, 0.22],
      ],
      bewege(K, t, H) {
        const p = t % 5.4,
          W = K.W,
          dr = lauf(this.dreh, p),
          fu = lauf(this.fuss, p),
          tritt = lauf(this.tritt, p),
          bu = lauf(this.buecken, p);
        steh(H, 0.4, 0.14, 0.02 + 0.3 * Math.max(0, bu - 0.36), bu);
        H.py = dr * 0.3;
        H.ty = dr * 0.55;
        H.hx = 0.04 * tritt + 0.05 * dr;
        H.hz += 0.06 * tritt;
        if (!W) return;
        const A = K.A,
          q = this.weg;
        for (let j = 0; j < 6; j++) W6[j] = kurve(q, p, j + 1);
        const s = K.sk;
        _p.set(A.x + W6[0], A.y + W6[1], A.z + W6[2]);
        _v.set(W6[3], W6[4] * s, W6[5]);
        _d.subVectors(_p, _v).normalize(); // from the handle to the edge
        _u.set(0, Math.max(0, _d.z), Math.max(0.05, -_d.y)); // the hollow side up and ahead
        if (dr) {
          _p.applyAxisAngle(Y, dr * 0.88);
          _d.applyAxisAngle(Y, dr * 0.88);
          _u.applyAxisAngle(Y, dr * 0.88);
        }
        richte(W, _p, _d, _u);
        const ki = lauf(this.kipp, p);
        if (ki) W.g.rotateZ(ki * 0.9); // the thumb side of the upper hand comes up
        amWerk(W, H.R, 'R');
        rutsch(W, H.L, -0.84, -0.5, -0.02, -0.02, lauf(this.rutscht, p), 0.0155);
        W.erde.visible = p > 1.75 && p < 4.02;
        if (W.erde.visible) W.erde.scale.set(0.08, 0.036, 0.125).multiplyScalar(glatt((p - 1.7) / 0.5));
        K.spitze = p > 0.31 && p < 0.55 ? A : null;
        // the right foot on the tread
        if (fu > 0) {
          _v.set(-0.045, W.tritt[1], W.tritt[2]).applyQuaternion(W.g.quaternion).add(W.g.position);
          const F = H.fR,
            bo = Math.sin(Math.PI * fu) * 0.1 * (fu < 1 ? 1 : 0);
          F.x = misch(F.x, _v.x - 0.01, fu);
          F.z = misch(F.z, _v.z - 0.13 * s, fu);
          F.y = misch(0, _v.y + 0.012, fu) + bo;
          F.yaw = misch(F.yaw, -0.05, fu);
        }
        blick(H, dr > 0.3 ? _v.copy(_p) : A, 0.85);
      },
      tiefe: p => clamp((p - 0.6) / 0.55, 0, 1),
    },
    // shovelling something loose: low into the heap, up, to the left, tipped
    schaufeln: {
      weich: true,
      takt: 3.6,
      kern: [0.1, 3.4],
      bei: [0.7, 2.35],
      abstand: 0.75,
      stand(K) {
        K.werk = 'schaufel';
        K.ab = 0.82;
        K.quer = 0.05;
      },
      vor: [
        [0, -0.2],
        [0.2, -0.2, 1],
        [0.7, 0.1, 2],
        [1.0, 0.1, 0],
        [1.5, 0.05, 0],
        [3.1, -0.05, 0],
        [3.6, -0.2],
      ],
      hoch: [
        [0, 0.03],
        [0.2, 0.012, 0],
        [0.75, 0.0, 0],
        [1.45, 0.3, 0],
        [2.0, 0.42, 0],
        [2.6, 0.42, 0],
        [3.6, 0.03],
      ],
      neig: [
        [0, 0.0],
        [0.7, -0.03, 0],
        [1.2, 0.16, 0],
        [2.0, 0.12, 0],
        [2.6, 0.06, 0],
        [3.6, 0.0],
      ],
      dreh: [
        [0, 0],
        [1.05, 0, 0],
        [2.1, 1.1, 0],
        [2.55, 1.1, 0],
        [3.4, 0],
      ],
      kipp: [
        [0, 0],
        [2.0, 0, 1],
        [2.35, 1.7, 0],
        [2.6, 1.7, 0],
        [3.1, 0],
      ],
      bewege(K, t, H) {
        const p = t % 3.6,
          W = K.W,
          vo = lauf(this.vor, p),
          ho = lauf(this.hoch, p),
          dr = lauf(this.dreh, p),
          ne = lauf(this.neig, p),
          tief = 1 - clamp(ho / 0.4, 0, 1);
        steh(H, 0.44, 0.34, 0.05 + 0.13 * tief, 0.26 + 0.42 * tief);
        H.py = dr * 0.32;
        H.ty = dr * 0.5 - 0.12 * tief;
        H.hz += 0.05 * clamp(vo / 0.1 + 0.5, 0, 1);
        if (!W) return;
        const A = K.A,
          r = Math.hypot(A.x, A.z) + vo,
          a0 = Math.atan2(A.x, A.z);
        _p.set(Math.sin(a0 + dr) * r, A.y + ho, Math.cos(a0 + dr) * r);
        _d.set(0, Math.sin(ne), Math.cos(ne)).applyAxisAngle(Y, dr + 0.24); // (the shaft runs past the right hip)
        _u.set(0, 1, 0);
        richte(W, _p, _d, _u);
        const ki = lauf(this.kipp, p);
        if (ki) W.g.rotateZ(ki * 0.85);
        amWerk(W, H.R, 'R');
        amWerk(W, H.L, 'L');
        W.erde.visible = p > 0.5 && p < 2.38;
        if (W.erde.visible) W.erde.scale.set(0.1, 0.05, 0.13).multiplyScalar(glatt((p - 0.45) / 0.35));
        K.spitze = null;
        blick(H, dr > 0.35 ? _v.copy(_p) : A, 0.85);
      },
      tiefe: p => clamp(p / 0.7, 0, 1),
    },
    // mixing concrete in the tub: with the spade round and through, from below up
    mischen: {
      takt: 3,
      bei: [0.6, 2.1],
      abstand: 0.8,
      weich: true,
      stand(K) {
        K.werk = 'spaten';
        K.zweit = 'kuebel';
        K.ab = 0.78;
      },
      bewege(K, t, H) {
        const p = t % 3,
          w = (p / 3) * Math.PI * 2,
          A = K.A;
        steh(H, 0.44, 0.24, 0.04, 0.26 + 0.05 * Math.cos(w));
        H.ty = 0.1 * Math.sin(w) - 0.05;
        H.hx = 0.03 * Math.sin(w);
        const W = K.W;
        if (K.W2) {
          K.W2.g.position.set(A.x, 0, A.z);
          K.W2.g.quaternion.identity();
        }
        if (!W) return;
        _p.set(A.x + 0.15 * Math.sin(w), 0.07 + 0.09 * Math.max(0, Math.cos(w)), A.z + 0.02 + 0.12 * Math.cos(w));
        _d.set(0.07 + 0.14 * Math.sin(w), -0.9, 0.4 + 0.14 * Math.cos(w));
        richte(W, _p, _d, _u.set(0.4 * Math.sin(w), 0.4, 0.9));
        amWerk(W, H.R, 'R');
        amStiel(W, H.L, -0.74, -0.02, -1, 0.0155);
        W.erde.visible = false;
        blick(H, _v.set(A.x, 0.2, A.z), 0.9);
      },
      tiefe: () => 1,
    },
    // pouring from the bucket: one hand under it, one at its bottom edge; it tips slowly
    giessen: {
      takt: 6,
      kern: [0.3, 4.9],
      bei: [],
      abstand: 0.62,
      stand(K) {
        K.werk = 'eimer';
        K.ab = 0.62;
      },
      kipp: [
        [0, 0],
        [0.6, 0, 0],
        [2.0, 1.25, 0],
        [4.4, 1.95, 0],
        [4.9, 1.95, 0],
        [6, 0],
      ],
      bewege(K, t, H) {
        const p = t % 6,
          k = lauf(this.kipp, p),
          A = K.A,
          W = K.W;
        steh(H, 0.44, 0.22, 0.08, 0.42);
        if (!W) return;
        // the lip stays over the place, the bucket turns about it
        _p.set(A.x, Math.max(A.y + 0.34, 0.5 * K.sk) + 0.12 * (1 - glatt(k)), A.z - 0.1);
        _d.set(0, -Math.cos(k), -Math.sin(k)); // from the rim to the bottom
        richte(W, _p, _d, _u.set(0, -Math.sin(k), Math.cos(k)));
        amWerk(W, H.R, 'R');
        amWerk(W, H.L, 'L');
        blick(H, A, 0.9);
      },
      tiefe: p => clamp((p - 1.4) / 3, 0, 1),
    },
    // pulling level: on both knees, the straightedge towards the body, a little to and fro
    abziehen: {
      takt: 4.6,
      kern: [0.2, 3.75],
      bei: [],
      abstand: 0.6,
      stand(K) {
        K.werk = 'latte';
        K.ab = 0.52;
        K.kniet = true;
      },
      weg: [
        [0, 0.1],
        [0.4, 0.1, 0],
        [3.4, -0.2, 0],
        [3.7, -0.2, 0],
        [4.6, 0.1],
      ],
      bewege(K, t, H) {
        const p = t % 4.6,
          z = lauf(this.weg, p),
          A = K.A,
          W = K.W,
          heb = p > 3.5 ? Math.sin(clamp((p - 3.5) / 1.1, 0, 1) * Math.PI) * 0.07 : 0,
          zick = p > 0.4 && p < 3.4 ? Math.sin((p - 0.4) * 5.2) * 0.035 : 0;
        knien2(H, K, 0, 0.5, 0.85 + z * 0.8);
        if (!W) return;
        _p.set(A.x + zick, A.y + heb, A.z + z);
        richte(W, _p, _d.set(0, -1, 0.28), _u.set(0.06 * zick * 10, 0, 1));
        amWerk(W, H.R, 'R');
        amWerk(W, H.L, 'L');
        K.spitze = null;
        blick(H, _v.set(A.x, A.y, A.z + z), 0.9);
      },
      tiefe: p => clamp((p - 0.4) / 3, 0, 1),
    },
    // ================= measuring, looking =================
    // the level: laid on (or held against a post), the last tremble, the eyes on the bubble
    wasserwaage: {
      takt: 5,
      kern: [0.15, 3.7],
      bei: [0.75],
      abstand: h => (h < 0.62 ? 0.5 : 0.52),
      stand(K) {
        const hoch = K.o.an[2] - K.boden;
        K.seite =
          K.o.seite === 'oben' || K.o.seite === 'vorn' ? K.o.seite : hoch < 0.95 || hoch > 2.05 ? 'oben' : 'vorn';
        K.werk = 'wasserwaage';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.5 : 0.5;
      },
      weg: [
        [0, 0.12],
        [0.2, 0.12, 0],
        [0.75, 0, 0],
        [4.3, 0, 0],
        [5, 0.12],
      ],
      bewege(K, t, H) {
        const p = t % 5,
          a = lauf(this.weg, p),
          W = K.W,
          ob = K.seite === 'oben',
          wackel = p > 0.75 && p < 4.3 ? 0.035 * Math.exp(-(p - 0.75) * 1.5) * Math.cos((p - 0.75) * 5) : 0,
          nah = lauf(WEG.waage, p);
        haltung(K, H, 0.1);
        H.tp += 0.1 * nah;
        H.tr += ob ? 0 : 0.07 * nah;
        if (!W) return;
        _p.copy(K.A).addScaledVector(RICHT[K.seite], -a);
        if (ob) richte(W, _p, RICHT.oben, _u.set(0, 0, 1));
        else richte(W, _p, RICHT.vorn, _u.set(-1, 0, 0));
        W.g.rotateY(wackel);
        amWerk(W, H.R, 'R');
        amWerk(W, H.L, 'L');
        if (!ob) {
          // upright: the right hand above, both thumbs up
          amStielX(W, H.R, 0.2);
          amStielX(W, H.L, -0.24);
        }
        K.spitze = p > 0.8 && p < 4.2 ? K.A : null;
        blick(H, ob ? _v.copy(K.A) : _v.set(K.A.x, K.A.y + 0.02, K.A.z), 1);
      },
      tiefe: p => clamp((p - 0.75) / 2.5, 0, 1),
    },
    // the tape: hook at the left end, drawn out to the right, read off, back
    messen: {
      takt: 5,
      kern: [0.35, 3.7],
      bei: [],
      abstand: 0.5,
      stand(K) {
        K.werk = 'massband';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.4 : 0.42;
      },
      zug: [
        [0, 0.12],
        [0.5, 0.12, 0],
        [1.8, 0.74, 0],
        [3.7, 0.74, 0],
        [4.7, 0.12, 0],
        [5, 0.12],
      ],
      bewege(K, t, H) {
        const p = t % 5,
          // low down and above the shoulders the arms do not spread as far
          eng = K.sk * misch(0.6, 1, clamp((K.u - 0.1) / 0.7, 0, 1)) * misch(1, 0.88, clamp((K.u - 1.3) / 0.3, 0, 1)),
          l = lauf(this.zug, p) * eng,
          W = K.W,
          A = K.A;
        haltung(K, H, 0.1);
        const h = clamp(0.37 - l, 0, 0.25) * 0.9; // before it is drawn out both hands are at the left end
        H.ty = 0.12 * (h / 0.225) - 0.05 * glatt((l - 0.4) / 0.4);
        H.tp += 0.05 * glatt((p - 1.6) / 0.6) * (1 - glatt((p - 3.6) / 0.6));
        if (!W) return;
        W.zug(l);
        _p.set(A.x + 0.37 * eng, A.y, A.z - 0.012);
        W.g.quaternion.setFromAxisAngle(Y, Math.PI);
        W.g.position.copy(_p);
        amWerk(W, H.L, 'L');
        const ab = 0.95 * clamp((1.3 - K.u) / 0.95, 0, 1); // low down the hands come from above
        hand(H.L, H.L.P, _f.set(-0.25, 0.1 - ab, 0.92), _t.set(0.12, 1, 0), 'spitz', 0);
        H.L.kneif = true;
        W.R.t.set(0, 1, 0);
        amWerk(W, H.R, 'R');
        hand(
          H.R,
          H.R.P,
          _f.set(misch(0.45, -0.05, clamp(l / 0.7, 0, 1)), 0.05 - ab, 0.88),
          _t.set(0, 1, 0),
          'rund',
          0.022
        );
        // the eyes go with the case, then along the tape to its hook and back to the number
        const s = lauf(WEG.augen, p);
        blick(H, _v.set(A.x + misch(0.37 * eng - l, s, glatt((p - 1.5) / 0.4)), A.y, A.z), 0.95);
      },
      tiefe: p => clamp(p / 1.8, 0, 1),
    },
    // looking whether it is right: a hand on the hip, along it with the eyes, a nod
    schauen: {
      takt: 6,
      kern: [1.1, 3.9],
      bei: [],
      abstand: 0.9,
      stand(K) {
        K.ab = 0.9;
      },
      bewege(K, t, H) {
        const p = t % 6,
          A = K.A;
        steh(H, 0.32, 0.1, 0.015, 0.03);
        H.hx = 0.03 + 0.012 * Math.sin(t * 0.7);
        H.pr = 0.03;
        H.tr = -0.045;
        H.ty = 0.1 * Math.sin((p / 6) * Math.PI * 2);
        huefte(K, H, H.R, -1);
        huefte(K, H, H.L, 1);
        // the right hand points along it for a while
        const w = lauf(WEG.zeigt, p);
        const s = lauf(WEG.blick, p);
        if (w > 0) {
          merkR(H.R);
          _v.set(A.x + s - 0.15, Math.min(A.y, 1.5 * K.sk), A.z);
          _f.set(_v.x + 0.21, _v.y - 1.3 * K.sk, _v.z).normalize();
          hand(
            H.R,
            _p.set(-0.21 * K.sk, 1.25 * K.sk, 0.08).addScaledVector(_f, 0.44 * K.sk),
            _f,
            _t.set(0.75, 0.65, 0),
            'zeig',
            0.02
          );
          von(H.R, w, 0.08);
        }
        const nick = lauf(WEG.nickt, p);
        blick(H, _v.set(A.x + s, A.y - nick * 0.16, A.z), 0.9);
      },
      tiefe: p => clamp(p / 4.5, 0, 1),
    },
    // ================= sawing, cutting, painting =================
    // the hand saw at the trestle: long strokes from the shoulder, the left hand presses the timber down beside the cut
    saegen: {
      takt: 1.3,
      bei: [0.42],
      abstand: 0.55,
      stand(K) {
        K.werk = 'saege';
        K.ab = 0.7;
        K.quer = -0.2; // the saw in line with the right shoulder
      },
      zug: [
        [0, -0.17, 0],
        [0.62, 0.17, 0],
        [1.3, -0.17],
      ],
      bewege(K, t, H) {
        const p = t % 1.3,
          s = lauf(this.zug, p),
          W = K.W,
          A = K.A,
          tief = Math.min(0.07, (t / (K.o.dauer || 8)) * 0.07),
          ein = Math.min(1, 0.35 + t * 0.5); // the first strokes are short
        steh(H, 0.42, 0.46, 0.08, 0.5 + (0.75 - K.u) * 0.5 + s * 0.12);
        H.ty = -0.12 + s * 0.35;
        H.py = -0.12;
        if (!W) return;
        const ne = 0.62; // the blade slopes down ahead
        _d.set(0.0, -Math.sin(ne), Math.cos(ne));
        _p.copy(A).addScaledVector(_d, s * ein);
        _p.y -= tief;
        richte(W, _p, _d, _u.set(0, Math.cos(ne), Math.sin(ne)));
        amWerk(W, H.R, 'R');
        flach(H.L, _p.set(A.x + 0.3, A.y, A.z - 0.01), _f.set(-0.35, 0, 1), _d.set(0, -1, 0));
        K.spitze = null;
        blick(H, A, 0.95);
      },
      tiefe: () => 0.5,
    },
    // cutting film, felt, roofing: kneeling, the knife drawn towards the body, the left hand holds it down
    schneiden: {
      takt: 3.2,
      kern: [0.2, 2.6],
      bei: [],
      abstand: 0.5,
      stand(K) {
        K.werk = 'messer';
        K.kniet = K.u < 0.62;
        K.ab = 0.52;
        K.quer = -0.1;
      },
      weg: [
        [0, 0.16],
        [0.4, 0.16, 0],
        [2.3, -0.16, 0],
        [3.2, 0.16],
      ],
      bewege(K, t, H) {
        const p = t % 3.2,
          z = lauf(this.weg, p),
          heb = p > 2.3 ? Math.sin(clamp((p - 2.3) / 0.9, 0, 1) * Math.PI) * 0.06 : 0,
          A = K.A,
          W = K.W;
        haltung(K, H, 0.12);
        H.tp += z * 0.25;
        if (!W) return;
        _p.set(A.x, A.y + heb, A.z + z);
        richte(W, _p, _d.set(0.05, -0.72, 0.62), _u.set(0, 0.6, 0.75));
        amWerk(W, H.R, 'R');
        flach(H.L, _p.set(A.x + 0.2, A.y, A.z + 0.02 + z * 0.3), _f.set(-0.25, 0, 1), _d.set(0, -1, 0));
        blick(H, _v.set(A.x, A.y, A.z + z), 0.95);
      },
      tiefe: p => clamp(p / 2.3, 0, 1),
    },
    // painting: long strokes down and up, the brush trails, the pot in the left hand
    streichen: {
      takt: 4.4,
      kern: [0, 3],
      bei: [],
      abstand: h => (h < 0.62 ? 0.52 : 0.6),
      stand(K) {
        K.seite = K.o.seite === 'oben' ? 'oben' : 'vorn';
        K.werk = 'pinsel';
        K.zweit = 'topf';
        K.kniet = K.u < 0.75;
        K.ab = K.kniet ? 0.6 : 0.58;
        K.quer = -0.1;
      },
      zug: [
        [0, 0.17, 0],
        [0.75, -0.17, 0],
        [1.5, 0.17, 0],
        [2.25, -0.17, 0],
        [3.0, 0.1, 0],
        [4.4, 0.17],
      ],
      bewege(K, t, H) {
        const p = t % 4.4,
          A = K.A,
          W = K.W,
          s = lauf(this.zug, p),
          v = lauf(this.zug, p + 0.05) - s, // which way it goes
          tunk = lauf(WEG.tunkt, p),
          bahn = p < 1.5 ? 0.035 : -0.035;
        haltung(K, H, 0.08);
        H.tp += -s * 0.12;
        // the pot in the left hand; working low it stands on the ground beside
        const pot = K.kniet
          ? _S.set(A.x + 0.34, 0.062, A.z - 0.12)
          : _S.set(0.17 * K.sk, Math.max(A.y - 0.22, H.hy * K.R.mass.wurzel + 0.22), H.hz + 0.32);
        if (K.W2) {
          K.W2.g.position.copy(pot);
          K.W2.g.quaternion.identity();
          if (K.kniet) ruht(K, H, H.L);
          else amWerk(K.W2, H.L, 'L');
        }
        if (!W) return;
        const la = clamp(-v * 9, -0.6, 0.6); // the bristles trail
        if (K.seite === 'vorn') {
          _p.set(A.x + bahn, A.y + s, A.z);
          _d.set(0, la * 0.8, 1);
          _u.set(1, 0, 0);
        } else {
          _p.set(A.x + bahn, A.y, A.z + s);
          _d.set(0, -1, -la * 0.8 + 0.35);
          _u.set(1, 0, 0);
        }
        if (tunk > 0) {
          _t.set(pot.x, pot.y + 0.075 - 0.02 * tunk, pot.z);
          _p.lerp(_t, tunk);
          _p.y += Math.sin(Math.PI * tunk) * 0.12;
          _d.normalize().lerp(_v.set(0, -1, 0.15), tunk);
        }
        richte(W, _p, _d, _u);
        amWerk(W, H.R, 'R');
        K.spitze = tunk <= 0 ? K.S.copy(_p) : null;
        blick(H, _v.copy(_p), 0.9);
      },
      tiefe: p => clamp(p / 3, 0, 1),
    },
  };
  // a place along the level held upright: thumbs up
  function amStielX(W, Z, x) {
    Z.P.set(x, 0, -0.028).applyQuaternion(W.g.quaternion).add(W.g.position);
    Z.t.set(1, 0, 0).applyQuaternion(W.g.quaternion);
    Z.f = null;
  }
  function merkR(Z) {
    merk(Z);
    if (Z.fl) _A.t.negate(); // (the right hand's palm is the other way round)
  }

  // A round fits the time that the caller has for it: as many whole rounds as go well into it, a little faster or slower; if there is time for
  // less than one and a half, the essential part of one (kern). → { f: how much faster, a: where in the round it begins }
  const _zeit = { f: 1, a: 0 };
  function zeit(D, dauer) {
    _zeit.f = 1;
    _zeit.a = 0;
    if (!D.takt || !(dauer > 0)) return _zeit;
    const n = dauer / D.takt;
    if (n < 1.5 && D.kern) {
      _zeit.a = D.kern[0];
      _zeit.f = clamp((D.kern[1] - D.kern[0]) / dauer, 0.6, 2);
    } else _zeit.f = clamp((Math.max(1, Math.round(n)) * D.takt) / dauer, 0.6, 2);
    return _zeit;
  }
  // the blows of a grip in the seconds of the caller: { takt, bei } for a grip of this length (sounds)
  function schlaege(D, dauer) {
    if (!D || !D.takt) return { takt: 0, bei: [] };
    const z = zeit(D, dauer),
      { a, f } = z,
      einmal = dauer > 0 && dauer / D.takt < 1.5 && !!D.kern;
    if (einmal) return { takt: dauer, bei: D.bei.filter(b => b >= a && b <= D.kern[1]).map(b => (b - a) / f) };
    return { takt: D.takt / f, bei: D.bei.map(b => b / f) };
  }

  // what a grip has done after t seconds of its own round, without a figure
  function ergebnis(D, o, t, e) {
    e.rel[0] = e.rel[1] = e.rel[2] = 0;
    if (D.takt) {
      const n = Math.floor(Math.max(0, t) / D.takt),
        p = t - n * D.takt,
        b = D.bei || [];
      let k = 0;
      for (let i = 0; i < b.length; i++) if (b[i] <= p) k++;
      e.treffer = n * b.length + k;
      e.tief = D.tiefe ? D.tiefe(p) : clamp(p / D.takt, 0, 1);
    } else {
      e.treffer = 0;
      e.tief = clamp(t / (o.dauer || 3), 0, 1);
      if (D === ART.setzen || D === ART.legen) e.rel[2] = 0.3 * lauf(ART.setzen.rel, e.tief);
    }
    return e;
  }
  return {
    ART,
    ergebnis,
    zeit,
    schlaege,
    lauf,
    steh,
    knien,
    knien2,
    hocke,
    haltung,
    RICHT,
    AUF,
    // natur-trupp: for the movements of gg/gg_hand_gesten.js
    glatt,
    hand,
    huefte,
    merkR,
    von,
    blick,
    richte,
    amWerk,
  };
})();
