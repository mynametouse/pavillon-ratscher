// ===================== echt-bauen: what the hands do – one movement per art of grip, as a function of time (GGGRIFFE, only three.js) =====================
// Each art: takt (seconds of one round), bei (the blows in it), abstand (metres from the place), stand(K) chooses tool, stance and distance once,
// bewege(K, t, H) sets the posture H and the tool for the time t. Frame: the figure's (x left, y up, z ahead, metres; gg/gg_hand.js), the place
// is K.A, its height over the feet K.u. Tool frames: gg/gg_werkzeug.js (the working tip at the origin, +z the way it works).
import * as THREE from 'three';
export const GGGRIFFE = (() => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const glatt = s => (s <= 0 ? 0 : s >= 1 ? 1 : s * s * (3 - 2 * s));
  const misch = (a, b, w) => a + (b - a) * w;
  const X = new V3(1, 0, 0);
  const _x = new V3(),
    _y = new V3(),
    _z = new V3(),
    _v = new V3(),
    _u = new V3(),
    _q = new QT(),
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
  // the right knee on the ground at kz, the left foot ahead of it; hy: the hips' height as a part of the standing height (0.53 upright, 0.36 on the heel)
  function knien(H, K, kz, hy, beuge) {
    const s = K.sk;
    H.fR.knie = true;
    H.fR.kx = -0.12 * s;
    H.fR.kz = kz;
    H.fL.x = 0.16 * s;
    H.fL.z = kz + 0.34 * s;
    H.fL.yaw = 0.2;
    H.hy = hy;
    H.pp = beuge * 0.4;
    H.tp = beuge * 0.6;
    H.knieAus = 0.25;
  }
  // both knees on the ground
  function knien2(H, K, kz, hy, beuge) {
    const s = K.sk;
    for (const [f, k] of [
      [H.fL, 1],
      [H.fR, -1],
    ]) {
      f.knie = true;
      f.kx = 0.13 * s * k;
      f.kz = kz;
    }
    H.hy = hy;
    H.pp = beuge * 0.45;
    H.tp = beuge * 0.55;
  }
  function blick(H, v, w = 1) {
    H.blick.copy(v);
    H.blickW = w;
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
    if (g.palm) {
      // the palm under or against it: f × … gives the way it presses
      Z._f.copy(g.f).applyQuaternion(W.g.quaternion);
      Z.f = Z._f;
      Z._fl.set(0, 1, 0).applyQuaternion(W.g.quaternion);
      Z.fl = Z._fl;
    } else if (g.f) {
      Z._f.copy(g.f).applyQuaternion(W.g.quaternion);
      Z.f = Z._f;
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
  }
  // from goal a to goal b (both with a fingers' way), the hand passing a little in front of the body
  const _ta = new V3(),
    _fa = new V3();
  function zwischen(Z, w, p, f, t, h, r, bogen = 0.05) {
    // Z holds a; b by its parts
    if (w <= 0) return;
    if (w >= 1) {
      hand(Z, p, f, t, h, r);
      return;
    }
    if (!Z.f) {
      Z._f.set(0, 0, 1);
      Z.f = Z._f;
    }
    Z.P.lerp(p, w);
    Z.P.z += Math.sin(Math.PI * w) * bogen;
    Z._f.lerp(_fa.copy(f).normalize(), w).normalize();
    Z.t.lerp(_ta.copy(t).normalize(), w).normalize();
    Z.f = Z._f;
    Z.fl = null;
    Z.r = misch(Z.r, r, w);
    Z.h2 = h;
    Z.hw = w;
  }
  const _tp = new V3(),
    _tf = new V3(-0.12, -0.85, 0.42),
    _tt2 = new V3(0, 0.42, 0.85);
  // the pouch with screws and nails at the left hip
  function tasche(K, H) {
    return _tp.set(H.hx + 0.185 * K.sk, H.hy * K.R.mass.wurzel + 0.03, H.hz + 0.09);
  }
  const _qx = new QT();
  // a turn of the tool about the figure's lateral axis through a point
  function kippe(W, um, w) {
    _qx.setFromAxisAngle(X, w);
    W.g.quaternion.premultiply(_qx);
    W.g.position.sub(um).applyQuaternion(_qx).add(um);
  }
  const RICHT = { oben: new V3(0, -1, 0), vorn: new V3(0, 0, 1), unten: new V3(0, 1, 0) };
  const AUF = { oben: new V3(0, 0, 1), vorn: new V3(0, 1, 0), unten: new V3(0, 0, -1) }; // which way the tool's +y looks then
  const _p = new V3(),
    _f = new V3(),
    _t = new V3();
  const seite = (K, grenze) => (K.seite = K.o.seite && RICHT[K.o.seite] ? K.o.seite : K.u < grenze ? 'oben' : 'vorn');
  // the stance for a place of work at height u: kneeling low, standing with the trunk bent, upright
  function haltung(K, H, beuge0 = 0.08) {
    if (K.kniet) knien(H, K, 0, K.u < 0.28 ? 0.45 : 0.52, K.u < 0.28 ? 0.62 : 0.3);
    else steh(H, 0.3, 0.24, K.u < 0.95 ? 0.04 : 0.01, K.u < 1.05 ? beuge0 + (1.05 - K.u) * 0.95 : beuge0);
  }

  const ART = {
    // holding: both hands on the part (or where it would be), the body still
    halten: {
      teil: true,
      abstand: 0.55,
      stand(K) {
        K.ab = 0.52;
        K.kniet = K.u < 0.4;
      },
      bewege(K, t, H) {
        const A = K.A;
        haltung(K, H, 0.05);
        H.tr += Math.sin(t * 0.9) * 0.008;
        blick(H, A, 0.7);
        const hoch = K.u > 0.95 && K.o.seite !== 'oben';
        if (hoch) {
          // a post: one hand over the other
          hand(H.R, _p.set(A.x - 0.03, A.y + 0.14, A.z - 0.02), _f.set(0.15, 0.1, 1), _t.set(0, 1, 0), 'rund', 0.04);
          hand(H.L, _p.set(A.x + 0.03, A.y - 0.2, A.z - 0.02), _f.set(-0.15, 0, 1), _t.set(0, 1, 0), 'rund', 0.04);
        } else {
          hand(H.R, _p.set(A.x - 0.24, A.y, A.z), _f.set(0, 0, 1), _t.set(1, 0, 0), 'rund', 0.02);
          hand(H.L, _p.set(A.x + 0.24, A.y, A.z), _f.set(0, 0, 1), _t.set(-1, 0, 0), 'rund', 0.02);
        }
      },
    },
    // the cordless driver: the left hand holds the screw until it bites, then steadies the machine; clutch, back, the next screw from the pouch
    schrauben: {
      takt: 3.6,
      bei: [2.35],
      abstand: h => (h < 0.62 ? 0.52 : 0.6),
      stand(K) {
        const s = seite(K, 1.0);
        K.werk = 'akkuschrauber';
        K.kniet = K.u < 0.62;
        K.ab = K.kniet ? 0.5 : s === 'oben' ? 0.46 : 0.62;
        K.quer = -0.1;
        K.L = 0.045; // the screw
        K.spitze = null;
      },
      weg: [
        [0, 0.075],
        [0.4, 0.0455, 0],
        [0.75, 0.045, 3],
        [2.25, 0, 0],
        [2.5, 0, 0],
        [2.95, 0.1, 0],
        [3.6, 0.075],
      ],
      bewege(K, t, H, G) {
        const p = t % 3.6,
          s = K.seite,
          d = RICHT[s],
          a = lauf(this.weg, p),
          dreht = p > 0.6 && p < 2.35 ? 1 : 0;
        haltung(K, H);
        const druck = lauf([[0, 0], [0.7, 0], [1.2, 1], [2.3, 1], [2.7, 0]], p);
        H.tp += 0.05 * druck;
        H.hz += 0.012 * druck;
        const W = K.W;
        if (!W) return;
        _p.copy(K.A).addScaledVector(d, -a);
        richte(W, _p, d, AUF[s]);
        // the machine shakes a little while it turns, and twists back when the clutch lets go
        const kl = Math.exp(-Math.max(0, p - 2.3) * 14) * (p > 2.3 ? 1 : 0);
        W.g.rotateZ(dreht * (0.012 * Math.sin(t * 71) + 0.02) + kl * 0.1);
        amWerk(W, H.R, 'R');
        K.spitze = p > 2.28 && p < 2.48 ? K.A : null;
        blick(H, K.A);
        // the left hand: at the screw – steadying – to the pouch
        amWerk(W, H.L, 'L');
        const halt = lauf([[0, 1], [0.7, 1], [1.1, 0], [2.6, 0], [2.61, 0]], p),
          tas = lauf([[0, 0], [2.4, 0], [2.95, 1], [3.1, 1], [3.55, 0]], p);
        _u.copy(K.A).addScaledVector(d, -Math.min(a, 0.04) * 0.5);
        if (halt > 0) schraubeHalten(H.L, halt, _u, s);
        if (tas > 0) {
          if (p > 3.02) schraubeHalten(H.L, 1, _u, s);
          zwischen(H.L, tas, tasche(K, H), _tf, _tt2, 'spitz', 0.02);
        }
      },
    },
  };
  // the left hand at a screw or a nail: thumb and first fingers from the left
  const SH = {
    oben: { f: new V3(-0.72, -0.62, 0.3), t: new V3(-0.35, 0.05, -0.94) },
    vorn: { f: new V3(-0.72, -0.1, 0.68), t: new V3(0.1, 0.95, 0.2) },
    unten: { f: new V3(-0.5, 0.75, 0.3), t: new V3(0, -0.3, 0.9) },
  };
  function schraubeHalten(Z, w, p, s) {
    const q = SH[s];
    // the finger tips are at the screw, so the palm's middle is behind them
    _v.copy(q.f).normalize();
    _u.copy(p);
    _fa.copy(q.f).normalize();
    _tp2.copy(_u).addScaledVector(_fa, -0.075);
    zwischen(Z, w, _tp2, q.f, q.t, 'spitz', 0.035, 0.03);
  }
  const _tp2 = new V3();

  // what a grip has done after t seconds, without a figure
  function ergebnis(D, o, t, e) {
    e.rel[0] = e.rel[1] = e.rel[2] = 0;
    if (D.takt) {
      const n = Math.floor(Math.max(0, t) / D.takt),
        p = t - n * D.takt,
        b = D.bei || [];
      e.treffer = n * b.length + b.filter(x => x <= p).length;
      e.tief = D.tiefe ? D.tiefe(p) : clamp(p / D.takt, 0, 1);
    } else {
      e.treffer = 0;
      e.tief = clamp(t / (o.dauer || 4), 0, 1);
    }
    return e;
  }
  return { ART, ergebnis, lauf, steh, knien, knien2, RICHT, AUF };
})();
