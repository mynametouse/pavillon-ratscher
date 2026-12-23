// ===================== natur-hand: the movements of one's own hands – they follow the mouse, not a clock (GGSGRIFFE) =====================
// The builder's figure of gg/gg_hand.js does the work, seen through its own eyes. Its grips are functions of time (gg/gg_hand_griffe.js); these
// here are functions of the state Z, which the workbench (gg/gg_selbst_kern.js) writes for every picture: where the pencil's tip is, how far the
// saw is pushed, how the level lies. Registered under names of their own in GGGRIFFE.ART and GGWERKZEUG.BAU – nothing there is changed.
// Places in Z are metres against the grip's `an`: x to the worker's right, y ahead, z up. Figure's frame: x left, y up, z ahead.
import * as THREE from 'three';
import { GGGRIFFE } from './gg_hand_griffe.js';
import { GGRIG } from './gg_hand_rig.js';
import { GGWERKZEUG } from './gg_werkzeug.js';
export const GGSGRIFFE = (() => {
  // A hand laid flat on something: at rest the fingers of these people bend by a third of a right angle, here they are stretched (degrees, as
  // GGRIG.HAND; every figure makes its poses when it loads).
  const PLATT = [
    [-12, -10, -5],
    [-12, -10, -5],
    [-12, -10, -5],
    [-10, -8, -4],
  ];
  GGRIG.HAND.platt = [[-34, -12, -4], ...PLATT];
  GGRIG.HAND.kantig = [[8, 4, 0], ...PLATT]; // … its thumb round an edge
  GGRIG.HAND.greifend = [[-34, -12, -4], ...GGRIG.HAND.flach.slice(1)]; // … the fingers over the far edge, the thumb flat
  // Lay the hand H flat on a face: p where its middle comes, n the way into the face, f the fingers' way along it (measured on the nets of Falko,
  // Christoph and Sarah: so far off, and turned so much, heel, thumb and fingertips lie on it and nothing reaches into it)
  function flachAuf(H, p, n, f, h = 'platt', ab = 0.024) {
    for (let k = 0; k < 3; k++) {
      H.p[k] = p[k] - n[k] * ab;
      H.f[k] = f[k];
      H.fl[k] = n[k] - f[k] * 0.05;
    }
    H.h = h;
    return H;
  }
  const V3 = THREE.Vector3,
    clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const _x = new V3(),
    _y = new V3(),
    _z = new V3(),
    _p = new V3(),
    _q = new V3(),
    _d = new V3(),
    _u = new V3(),
    _f = new V3(),
    _t = new V3(),
    _r = new THREE.Quaternion(),
    _m = new THREE.Matrix4();
  // what the workbench wants to be seen
  const Z = {
    ab: 0.46, // how far the feet stand from the place, how far to the right
    quer: 0,
    beuge: 0.34,
    spitze: [0, 0, 0], // the tool's tip and the way it points (bench)
    axe: [-0.41, 0.39, -0.82],
    hand: [-0.62, 0.7, -0.3], // the writing hand: which way its fingers point, where its thumb side looks (bench)
    daumen: [-0.35, 0.05, 0.93],
    links: null, // the left hand: { p, f, fl | t, h, r } (bench)
    schau: [0, 0, 0],
    zug: 0, // the saw along its stroke, metres
    neig: 0.7, // the slope of its blade
    dreh: 0, // its heading, rad
    hub: 0, // a hammer drawn back, 0 … 1
    lage: 0, // the level's own slope, rad
    kipp: [0, 0], // a drill off square, rad: to the right, ahead
  };
  // ---- small helpers, as in gg_hand_griffe.js ----
  const punkt = (K, p, o) => o.set(K.A.x - p[0], K.A.y + p[2], K.A.z + p[1]);
  const richtung = (p, o) => o.set(-p[0], p[2], p[1]);
  function richte(W, p, d, u) {
    _z.copy(d).normalize();
    _x.crossVectors(u, _z).normalize();
    _y.crossVectors(_z, _x);
    W.g.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    W.g.position.copy(p);
  }
  function amWerk(W, H, sd) {
    const g = W[sd];
    H.w = 1;
    H.P.copy(g.p).applyQuaternion(W.g.quaternion).add(W.g.position);
    H.t.copy(g.t).applyQuaternion(W.g.quaternion);
    H.r = g.r;
    H.h = g.h;
    H.f = H.fl = null;
    H.kneif = !!g.kneif;
    H.qw = W.g.quaternion;
    if (g.f) H.f = H._f.copy(g.f).applyQuaternion(W.g.quaternion);
    if (g.fl) H.fl = H._fl.copy(g.fl).applyQuaternion(W.g.quaternion);
  }
  // the left hand as Z.links says: flat on something (fl: the way it presses) or round something (t: towards the index finger)
  function linke(K, H, q) {
    if (!q) return;
    H.w = 1;
    H.P.copy(punkt(K, q.p, _q));
    H.f = H._f.copy(richtung(q.f, _f)).normalize();
    H.fl = q.fl ? H._fl.copy(richtung(q.fl, _t)).normalize() : null;
    if (q.t) H.t.copy(richtung(q.t, _t)).normalize();
    H.h = q.h || 'flach';
    H.r = q.r != null ? q.r : -0.003;
    H.kneif = !!q.kneif;
    H.qw = null;
  }
  function blick(K, H) {
    H.blick.copy(punkt(K, Z.schau, _q));
    H.blickW = 1;
  }
  const steh = (H, b, s, tief, beuge) => GGGRIFFE.steh(H, b, s, tief, beuge);
  const NEU = {
    // the carpenter's pencil in the right hand, the left one holds the rule or the square
    'selbst-stift': {
      weich: true,
      abstand: 0.46,
      stand(K) {
        K.werk = 'zimmerstift';
        K.ab = Z.ab;
        K.quer = Z.quer;
      },
      bewege(K, t, H) {
        steh(H, 0.32, 0.14, 0.03, Z.beuge + (0.86 - K.u) * 0.7);
        H.ty = -0.05;
        blick(K, H);
        linke(K, H.L, Z.links);
        if (!K.W) return;
        richte(K.W, punkt(K, Z.spitze, _p), richtung(Z.axe, _d), _u.set(0.5, 0.1, 1));
        // as one writes: the hand lies behind the tip, to the right and below, the thumb side up – what is measured stays in sight
        H.R.w = 1;
        H.R.P.copy(_p).addScaledVector(_d.normalize(), -0.064);
        H.R.f = H.R._f.copy(richtung(Z.hand, _f)).normalize();
        H.R.fl = null;
        H.R.t.copy(richtung(Z.daumen, _t)).normalize();
        H.R.h = 'spitz';
        H.R.r = 0;
        H.R.kneif = true;
        H.R.qw = null;
      },
    },
    // the hand saw: the arm pushes from the shoulder, the trunk goes with it a little
    'selbst-saege': {
      weich: true,
      abstand: 0.7,
      stand(K) {
        K.werk = 'saege';
        K.ab = Z.ab;
        K.quer = Z.quer;
      },
      bewege(K, t, H) {
        const s = Z.zug;
        steh(H, 0.42, 0.46, 0.08, 0.46 + (0.86 - K.u) * 0.5 + s * 0.26);
        H.ty = -0.12 + s * 0.4;
        H.py = -0.12;
        blick(K, H);
        linke(K, H.L, Z.links);
        if (!K.W) return;
        const c = Math.cos(Z.neig),
          n = Math.sin(Z.neig),
          a = Math.sin(Z.dreh);
        _d.set(-a * c, -n, c);
        richte(K.W, punkt(K, Z.spitze, _p), _d, _u.set(-a * n, c, n));
        amWerk(K.W, H.R, 'R');
      },
    },
    // both hands at something that is not a tool of the figure (the square put on, a level laid down, a post held)
    'selbst-hand': {
      weich: true,
      abstand: 0.5,
      stand(K) {
        K.ab = Z.ab;
        K.quer = Z.quer;
        K.kniet = K.u < 0.5;
      },
      bewege(K, t, H) {
        if (K.kniet) GGGRIFFE.knien(H, K, 0, 0.5, 0.4 + (0.5 - K.u) * 0.6);
        else if (K.u < 0.75) GGGRIFFE.hocke(H, K, K.u + 0.05, K.A.z);
        else steh(H, 0.36, 0.2, 0.02, clamp(Z.beuge + (1.0 - K.u) * 0.75, 0.02, 0.9));
        blick(K, H);
        linke(K, H.L, Z.links);
        linke(K, H.R, Z.rechts);
      },
    },
  };
  Object.assign(NEU, {
    // drill and driver: the machine square to the wood, as far as the hand holds it so
    'selbst-maschine': {
      weich: true,
      abstand: 0.5,
      stand(K) {
        K.werk = Z.werk;
        K.seite = Z.seite;
        K.kniet = K.u < 0.62;
        K.ab = Z.ab;
        K.quer = Z.quer;
      },
      bewege(K, t, H) {
        haltung(K, H, true);
        blick(K, H);
        if (!K.W) return;
        const d = _d.copy(GGGRIFFE.RICHT[Z.seite]),
          an = Z.seite === 'oben';
        // off square: kipp[0] the back of the machine to the right, kipp[1] away from the worker (from above) or up (at a wall)
        d.x += Math.tan(Z.kipp[0]);
        if (an) d.z -= Math.tan(Z.kipp[1]);
        else d.y -= Math.tan(Z.kipp[1]);
        d.normalize();
        punkt(K, Z.spitze, _p).addScaledVector(d, -Z.tipp);
        richte(K.W, _p, d, GGGRIFFE.AUF[Z.seite]);
        if (Z.dreht) K.W.g.rotateZ(Z.dreht * 0.012 * Math.sin(t * 71));
        amWerk(K.W, H.R, 'R');
        amWerk(K.W, H.L, an ? 'Lo' : 'L');
      },
    },
    // the hammer: drawn back round the fist by Z.hub, its face on Z.spitze when it strikes; the left hand holds the nail or keeps away
    'selbst-hammer': {
      weich: true,
      abstand: 0.52,
      stand(K) {
        K.werk = 'hammer';
        K.seite = Z.seite;
        K.kniet = K.u < 0.62;
        K.ab = Z.ab;
        K.quer = Z.quer;
      },
      bewege(K, t, H) {
        haltung(K, H);
        blick(K, H);
        H.tp -= 0.05 * Z.hub;
        linke(K, H.L, Z.links);
        const W = K.W;
        if (!W) return;
        const an = Z.seite === 'oben',
          weit = 1.35;
        richte(W, punkt(K, Z.spitze, _p), GGGRIFFE.RICHT[Z.seite], GGGRIFFE.AUF[Z.seite]);
        if (an) W.g.rotateX(0.12);
        _r.setFromAxisAngle(_x.set(1, 0, 0), -Z.hub * weit);
        _u.copy(W.R.p).applyQuaternion(W.g.quaternion).add(W.g.position); // about the fist
        W.g.position.sub(_u).applyQuaternion(_r).add(_u);
        W.g.quaternion.premultiply(_r);
        const k = Z.hub * weit;
        if (an) {
          W.g.position.y += k * 0.13;
          W.g.position.z -= k * 0.02;
          W.g.position.x -= k * 0.06;
        } else {
          W.g.position.y += k * 0.03;
          W.g.position.z -= k * 0.1;
        }
        amWerk(W, H.R, 'R');
      },
    },
  });
  // the driver is a grip of its own, so that the hand changes the tool
  NEU['selbst-schrauber'] = { ...NEU['selbst-maschine'] };
  // the stance for a place at this height: kneeling low (beide: on both knees, no knee stands before the eyes), bent, upright
  function haltung(K, H, beide) {
    const u = K.u,
      k = (a, b, w) => a + (b - a) * clamp(w, 0, 1);
    if (K.kniet) GGGRIFFE[beide ? 'knien2' : 'knien'](H, K, 0, k(0.5, 0.53, u / 0.4), k(0.62, 0.28, u / 0.6));
    else steh(H, 0.3, 0.24, u < 0.95 ? 0.04 : 0.01, u < 1.05 ? 0.08 + (1.05 - u) * 0.95 : u > 1.5 ? 0.03 : 0.08);
  }
  Object.assign(Z, { rechts: null, werk: 'bohrer', seite: 'oben', tipp: 0, dreht: 0 });
  // ---- the pencil: 17 cm, flat, red, sharpened with a knife; its tip at the origin, +z the way it writes ----
  function stift(g) {
    const L = GGWERKZEUG.hol('messer').g.children[0].layers; // (the figures' tools show to the eye's camera only)
    const mat = o => umgebung.mat(o),
      m = (G, o) => {
        const e = new THREE.Mesh(G, mat(o));
        e.layers = L;
        e.userData.noMerge = true;
        e.receiveShadow = true;
        g.add(e);
      };
    m(new THREE.ConeGeometry(0.0017, 0.009, 7).rotateX(Math.PI / 2).translate(0, 0, -0.0045), {
      color: 0x1d1b19,
      roughness: 0.5,
    });
    m(
      new THREE.CylinderGeometry(0.0016, 0.0052, 0.016, 8)
        .rotateX(Math.PI / 2)
        .scale(1, 0.72, 1)
        .translate(0, 0, -0.0165),
      {
        color: 0xe6c592,
        roughness: 0.8,
      }
    );
    m(
      new THREE.CylinderGeometry(0.0056, 0.0056, 0.145, 6)
        .rotateX(Math.PI / 2)
        .scale(1, 0.72, 1)
        .translate(0, 0, -0.096),
      {
        color: 0xb52a22,
        roughness: 0.42,
      }
    );
    return { R: { p: [0, 0, -0.043], t: [0.35, 0.2, -0.9], f: [0.62, -0.1, 0.6], r: 0, h: 'spitz', kneif: 1 } };
  }
  let umgebung = { mat: o => new THREE.MeshStandardMaterial(o) };
  let da = false;
  function anmelden(U) {
    if (U) umgebung = U;
    if (da) return;
    da = true;
    Object.assign(GGGRIFFE.ART, NEU);
    GGWERKZEUG.BAU.zimmerstift = stift;
    // the drill with a bit of 5 mm: a pilot hole is thinner than the screw
    GGWERKZEUG.BAU.vorbohrer = g => {
      const q = GGWERKZEUG.BAU.bohrer(g);
      for (const e of g.children.slice(-2)) e.scale.set(0.42, 0.42, 1);
      return q;
    };
  }
  return { Z, anmelden, NEU, flachAuf };
})();
if (typeof window !== 'undefined') window.GGSGRIFFE = GGSGRIFFE;
