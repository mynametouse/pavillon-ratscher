// ===================== natur-trupp: what the hands do between two handles – a sip of water, a sign to the others (adds to GGGRIFFE.ART) =====================
// Falko's crew works together, and that is to be seen: one beckons the beam in, one shows that it sits, somebody wipes his forehead, now and then
// a drink. Same frame and same rules as gg/gg_hand_griffe.js (the figure's: x left, y up, z ahead, metres); the place `an` is only where one looks
// – the feet stay where they are (stand: ab as far as `an` is away). Bottle and mug: gg/gg_werkzeug.js.
//   trinken   a sip from the bottle (o.becher: from the mug), wrist and head go with it     winken    „komm, noch ein Stück“, the hand beckons
//   halt      „halt, passt!“, the flat hand                                                 daumen    thumb up, a nod
//   stirn     the forearm over the forehead, a breath out
//   zwingen   (V29) both hands turn the handles of two screw clamps that point at him, one after the other (an: between the two, o.weit: half the way from one to the other)
import * as THREE from 'three';
import { GGGRIFFE as G } from './gg_hand_griffe.js';
export const GGGESTEN = (() => {
  const V3 = THREE.Vector3,
    QT = THREE.Quaternion;
  const { lauf, steh, haltung, hand, huefte, merkR, von, blick, richte, amWerk, glatt, ART } = G;
  const _p = new V3(),
    _f = new V3(),
    _t = new V3(),
    _u = new V3(),
    _d = new V3(),
    _v = new V3(),
    _m = new V3(),
    _q0 = new QT(),
    _q1 = new QT(),
    _p0 = new V3();
  // where the mouth is now (the head of the picture before: it follows the look a moment later), or where it will be upright
  function mund(K, vor, hoch, out) {
    const n = K.R.n.Head,
      s = K.sk;
    if (!K.R.scheitel) return out.set(0, 1.57 * s, 0.13 * s);
    out.copy(n.wp).addScaledVector(_v.copy(K.R.nase).applyQuaternion(n.wq), vor * s);
    return out.addScaledVector(_v.copy(K.R.scheitel).applyQuaternion(n.wq), hoch * s);
  }
  // standing at ease: weight on one leg, breathing, a hand on the hip
  function locker(K, H, t, k = 1) {
    steh(H, 0.3, 0.1, 0.012, 0.03);
    H.hx = 0.035 + 0.008 * Math.sin(t * 0.8);
    H.pr = 0.03;
    H.tr = -0.05;
    H.tp += 0.012 * Math.sin(t * 1.7);
    if (k) huefte(K, H, H.L, 1);
  }
  // the feet stay where they are, however far away it is that one looks
  const bleibt = (K, d) => (K.ab = K.o.ort ? Math.hypot(K.o.an[0] - K.o.ort[0], K.o.an[1] - K.o.ort[1]) : d);
  const ferne = (K, H, w = 0.6) => blick(H, _v.set(K.A.x, Math.max(1.1, K.A.y), Math.max(1.2, K.A.z)), w);
  Object.assign(ART, {
    trinken: {
      takt: 6,
      kern: [0, 5.2],
      bei: [],
      abstand: 0.6,
      weich: true,
      stand(K) {
        K.werk = K.o.becher ? 'becher' : 'flasche';
        bleibt(K, 0.6);
      },
      // how far it is up at the mouth, how far it is tipped
      hoch: [
        [0, 0, 0],
        [1.0, 1, 0],
        [3.5, 1, 0],
        [4.5, 0, 0],
        [6, 0],
      ],
      kipp: [
        [0, 0, 0],
        [0.9, 0.12, 0],
        [2.0, 0.75, 0],
        [3.1, 1, 0],
        [3.6, 0.1, 0],
        [6, 0],
      ],
      bewege(K, t, H) {
        const p = t % 6,
          w = lauf(this.hoch, p),
          k = lauf(this.kipp, p),
          s = K.sk,
          W = K.W;
        locker(K, H, t);
        H.tp -= 0.05 * k * w;
        // the look goes up with the bottle, afterwards to the others
        blick(H, _v.set(K.A.x * (1 - w) * 0.8, (1.55 + 0.95 * k * w) * s, 1.6), 0.55 + 0.35 * w);
        if (!W) return;
        // held in front of the hip …
        richte(W, _p.set(-0.2 * s, 1.17 * s, 0.24 * s), _d.set(0.05, 1, -0.12), _u.set(0, 0.1, 1));
        _p0.copy(W.g.position);
        _q0.copy(W.g.quaternion);
        // … and at the lips: the opening towards them, the bottom comes up
        const a = 0.75 - 1.0 * k;
        mund(K, 0.118, 0.022, _m);
        _d.set(0.16, Math.sin(a), -Math.cos(a)).normalize();
        richte(W, _m, _d, _u.set(0, Math.cos(a), Math.sin(a)));
        const b = Math.sin(Math.PI * w);
        W.g.position.lerpVectors(_p0, W.g.position, w);
        W.g.position.z += 0.07 * b;
        W.g.quaternion.copy(_q0.slerp(_q1.copy(W.g.quaternion), w));
        amWerk(W, H.R, 'R');
        K.spitze = w > 0.98 ? _m : null;
      },
      tiefe: p => glatt(p / 3.5),
    },
    // the forearm up, the hand beckons the others in: „komm, noch ein Stück“
    winken: {
      takt: 1.1,
      kern: null,
      bei: [],
      abstand: 1,
      weich: true,
      stand(K) {
        bleibt(K, 1);
      },
      bewege(K, t, H) {
        const s = K.sk,
          auf = glatt(t / 0.45),
          w = Math.sin((t / 1.1) * Math.PI * 2);
        locker(K, H, t);
        H.tp += 0.05 * auf;
        H.ty += 0.06 * w * auf;
        ferne(K, H, 0.95);
        huefte(K, H, H.R, -1);
        merkR(H.R);
        // (palm towards oneself, fingers up; they fold in and out from the wrist, the elbow stays low)
        const a = 0.35 + 0.55 * w;
        hand(
          H.R,
          _p.set(-0.24 * s, (1.3 + 0.03 * w) * s, (0.44 - 0.07 * w) * s),
          _f.set(0.05, Math.cos(a), -Math.sin(a)),
          _t.set(-1, 0.05, 0),
          'flach',
          0.01
        );
        von(H.R, auf, 0.1);
      },
      tiefe: () => 1,
    },
    // „halt, passt!“
    halt: {
      takt: 0,
      bei: [],
      abstand: 1,
      weich: true,
      stand(K) {
        bleibt(K, 1);
      },
      bewege(K, t, H) {
        const s = K.sk,
          d = K.o.dauer || 1.6,
          auf = glatt(t / 0.35) * (1 - glatt((t - d + 0.45) / 0.45));
        locker(K, H, t);
        ferne(K, H, 0.95);
        huefte(K, H, H.R, -1);
        merkR(H.R);
        hand(H.R, _p.set(-0.2 * s, 1.36 * s, 0.46 * s), _f.set(0.02, 1, 0.12), _t.set(1, 0, 0), 'flach', 0.01);
        von(H.R, auf, 0.08);
      },
      tiefe: () => 1,
    },
    // thumb up, a nod
    daumen: {
      takt: 0,
      bei: [],
      abstand: 1,
      weich: true,
      stand(K) {
        bleibt(K, 1);
      },
      bewege(K, t, H) {
        const s = K.sk,
          d = K.o.dauer || 1.8,
          auf = glatt(t / 0.4) * (1 - glatt((t - d + 0.45) / 0.45)),
          nick = Math.max(0, Math.sin((t - 0.5) * 6.5)) * (t > 0.5 && t < 1.5 ? 1 : 0);
        locker(K, H, t);
        blick(H, _v.set(K.A.x, Math.max(1.1, K.A.y) - 0.35 * nick, Math.max(1.2, K.A.z)), 0.95);
        huefte(K, H, H.R, -1);
        merkR(H.R);
        hand(
          H.R,
          _p.set(-0.17 * s, (1.24 + 0.012 * nick) * s, 0.42 * s),
          _f.set(0.42, 0.02, 0.9),
          _t.set(0, 1, 0),
          'daumen',
          0.0
        );
        von(H.R, auf, 0.08);
      },
      tiefe: () => 1,
    },
    // the back of the hand and the forearm over the forehead, a breath out
    stirn: {
      takt: 0,
      bei: [],
      abstand: 0.8,
      weich: true,
      stand(K) {
        bleibt(K, 0.8);
      },
      bewege(K, t, H) {
        const s = K.sk,
          d = K.o.dauer || 2.4,
          p = t / d,
          auf = glatt(p / 0.24) * (1 - glatt((p - 0.7) / 0.26)),
          zug = glatt((p - 0.26) / 0.42);
        locker(K, H, t);
        H.tp += 0.06 * auf;
        blick(H, _v.set(K.A.x * (1 - auf), 0.95, 1.4), 0.5 + 0.2 * auf);
        huefte(K, H, H.R, -1);
        merkR(H.R);
        mund(K, 0.112, 0.15, _m);
        hand(
          H.R,
          _p.set(_m.x + (0.1 - 0.2 * zug) * s, _m.y, _m.z + 0.012 - 0.05 * zug * zug),
          _f.set(0.93, 0.16, 0.3 - 0.35 * zug),
          _t.set(0.12, -1, 0),
          'locker',
          -0.012
        );
        von(H.R, auf, 0.1);
      },
      tiefe: p => p,
    },
  });
  // V29 (GGFZWEI): the block is drawn to the strut of the saw
  ART.zwingen = {
    takt: 1.1,
    kern: null,
    bei: [0.28, 0.83],
    abstand: 0.52,
    weich: true,
    stand(K) {
      K.kniet = K.u < 0.62;
      K.ab = 0.52;
    },
    bewege(K, t, H) {
      const d = K.o.weit || 0.11,
        T = K.o.dauer || 2,
        // tighter and tighter: the last turns are short and go with the shoulders
        fest = glatt(t / T);
      haltung(K, H, 0.16);
      blick(H, K.A, 0.95);
      for (const [Z, s, ph] of [
        [H.L, 1, 0],
        [H.R, -1, 0.5],
      ]) {
        // a stroke round the axis, back for the next one
        const p = (t / 1.1 + ph) % 1,
          w = (p < 0.55 ? -1 + 2 * glatt(p / 0.55) : 1 - 2 * glatt((p - 0.55) / 0.45)) * (0.55 - 0.3 * fest),
          a = 0.75 + w;
        H.tr += s * 0.02 * w;
        hand(
          Z,
          _p.set(K.A.x + d * s, K.A.y, K.A.z),
          _f.set(-s * Math.cos(a), -Math.sin(a), 0.42),
          _t.set(s * 0.12, 0.34, 0.93),
          'haken',
          0.017
        );
      }
    },
    tiefe: p => p / 1.1,
  };
  const ARTEN = ['trinken', 'winken', 'halt', 'daumen', 'stirn'];
  for (const a of ARTEN) ART[a].geste = true; // (done from where one stands: no platform for it)
  return { ART: ARTEN };
})();
if (typeof window !== 'undefined') window.GGGESTEN = GGGESTEN;
