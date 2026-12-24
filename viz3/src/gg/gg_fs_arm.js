// V39: the arm at work, a person beside it (scenes of fert/fert_st_arm.js) – see gg/gg_fertigung_station.js
// One arm serves them all: `arm` draws it and sets its joints, `bahn` leads its hand from place to place – up, round its column over everything that stands there, down,
// the corners rounded, one speed all the way. Everything of a scene hangs on one second s, counted from its first step: so each step begins as the one before has ended.
//   arm(Z, x, y, az, { spann, auf, buegel, werkzeug, motor, kipp }) → { fuehre([x, y, z] between its pads, heading of the hand, how far a leg is open, how the board is turned about
//                                 the pads, how far the legs swing out), griff: the board's place for Z.hin(…), hand, P: where each part is }
//   bahn([x, y], L) → s => { p, r, auf, roll, kipp }      L: [[second, { p, r, auf, roll, kipp }, 'l' straight | 'b' a round way, { hoch: over what it goes, um: which way round,
//                                 roll, kipp: [from, to] in which share of it the board turns, the legs swing out }] …]
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTATION } from '../fert/fert_station.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp, glatt } = GGFKIT,
  { sin, cos, atan2, hypot, min, max, abs, floor, PI } = Math,
  D2R = PI / 180,
  { ARM, MAG } = FZELLE;
const gruppe = () => new THREE.Group();
// ---------------------------------------------------------------- nets ----------------------------------------------------------------
// nets laid together: L = [[net { pos, nor, col, idx }, x, y, z, az] …] → one
function eins(L) {
  let n = 0,
    m = 0;
  for (const [g] of L) {
    n += g.pos.length;
    m += g.idx.length;
  }
  const R = { pos: new Float32Array(n), nor: new Float32Array(n), col: new Float32Array(n), idx: new Uint32Array(m) };
  n = m = 0;
  for (const [g, x = 0, y = 0, z = 0, az = 0] of L) {
    const c = cos(az * D2R),
      s = sin(az * D2R),
      { pos: p, nor: q } = g,
      a = n / 3;
    // (three's frame: x, up, −y)
    for (let i = 0; i < p.length; i += 3) {
      R.pos[n + i] = p[i] * c - p[i + 2] * s + x;
      R.pos[n + i + 1] = p[i + 1] + z;
      R.pos[n + i + 2] = p[i] * s + p[i + 2] * c - y;
      R.nor[n + i] = q[i] * c - q[i + 2] * s;
      R.nor[n + i + 1] = q[i + 1];
      R.nor[n + i + 2] = q[i] * s + q[i + 2] * c;
    }
    R.col.set(g.col, n);
    for (let i = 0; i < g.idx.length; i++) R.idx[m + i] = g.idx[i] + a;
    n += p.length;
    m += g.idx.length;
  }
  return R;
}
const sammle = (R, k, e) => (R[k] || (R[k] = [])).push(e),
  fertig = R => Object.fromEntries(Object.entries(R).map(([k, L]) => [k, eins(L)]));
// rubber and cables of what moves shine like lacquer: one net less for each part
function einig(N, ja = () => true) {
  const R = {};
  for (const [k, g] of Object.entries(N)) if (ja(k.split(':')[0])) sammle(R, k.replace(':matt', ':lack'), [g]);
  return fertig(R);
}
// all that stands still in one net for each surface: L = [[nets, part, x, y, z, az] …]
function fest(Z, L) {
  const R = {};
  for (const [N, t, x, y, z, az] of L) for (const [k, g] of Object.entries(N)) if (k.startsWith(t + ':')) sammle(R, 'fest:' + k.split(':')[1], [g, x, y, z, az]); // prettier-ignore
  return Z.dazu(Z.netz(fertig(R)));
}
// ---------------------------------------------------------------- the arm ----------------------------------------------------------------
const TEILE = ['dreh', 'ober', 'unter', 'hand', 'greif', 'balken', 'teller', 'vorn', 'hinten'];
function arm(Z, x, y, az = 0, { spann = 0.3, auf = 0.03, buegel = ARM.buegel, werkzeug, ...o } = {}) {
  const N = FZELLE.arm(Object.assign({ l: spann, balken: spann / 2 + 0.054 + auf, buegel }, o)),
    B = werkzeug
      ? Object.assign(
          einig(N, t => /^(dreh|ober|unter|hand)$/.test(t)),
          einig(werkzeug)
        ) // (greif, balken: as the yoke's)
      : einig(N, t => t !== 'fest'),
    G = Z.dazu(gruppe(), x, y, 0, az),
    T = {},
    X = new THREE.Vector3(),
    Y = X.clone(),
    W = X.clone(),
    c = cos(az * D2R),
    s = sin(az * D2R);
  for (const t of TEILE) {
    const g = Z.netz(B, t);
    if (!g.children.length) continue;
    g.matrixAutoUpdate = false;
    G.add((T[t] = g));
  }
  const setze = (g, M) => {
    // rows of a turn in the machine's frame (z up) → three's
    X.set(M[0], M[6], -M[3]);
    Y.set(M[2], M[8], -M[5]);
    W.set(-M[1], -M[7], M[4]);
    g.matrix.makeBasis(X, Y, W).setPosition(M[9], M[11], -M[10]);
    g.matrixWorldNeedsUpdate = true;
  };
  const A = {
    N,
    G,
    T,
    griff: [0, 0, 0, 0, 0, 0],
    hand: [0, 0, 0],
    // p: the middle between its pads; r: where the hand points; roll: the board turned about the pads, its far end up; kipp: the legs swing out to the front
    fuehre(p, r, offen = 0, roll = 0, kipp = 0) {
      const g = (90 - r + az) * D2R,
        k = kipp * D2R,
        u = p[0] - x,
        v = p[1] - y,
        px = u * c - v * s - buegel * sin(k) * cos(g),
        py = u * s + v * c - buegel * sin(k) * sin(g),
        w = FZELLE.winkel([px, py, p[2] + buegel * cos(k)], g),
        P = FZELLE.pose(w, offen),
        { an, um, reihe } = FNETZ;
      if (k || T.balken) {
        P.balken = reihe(P.greif, an(ARM.greif, 0, 0), um.y(-k), an(-ARM.greif, 0, 0));
        P.vorn = reihe(P.balken, an(0, offen, 0));
        P.hinten = reihe(P.balken, an(0, -offen, 0));
      }
      if (T.teller) P.teller = reihe(P.balken, an(ARM.greif, 0, 0), um.z(A.dreht || 0));
      A.P = P; // (where each part is, in the arm's own frame)
      for (const t in T) setze(T[t], P[t]);
      A.griff = [...p, r - 90, 0, roll];
      A.hand = p;
      A.offen = offen;
      A.w = w;
      return A.griff;
    },
  };
  return A;
}
// speed that swells and fades: a third of the time up, a third down
const lauf = (u, a = 0.34) => {
  u = clamp(u, 0, 1);
  const f = q => a * (q * q * q - (q * q * q * q) / 2);
  return (u < a ? f(u / a) : u > 1 - a ? 1 - a - f((1 - u) / a) : a / 2 + u - a) / (1 - a);
};
// one round way from a to b about the column Q: k (0 … 1) of its length → between them
function bogen(Q, a, b, { hoch = 1.3, um = 0, rund = 0.2, ein = 0.12 }) {
  const pol = p => [atan2(p[1] - Q[1], p[0] - Q[0]), hypot(p[0] - Q[0], p[1] - Q[1])],
    [f0, r0] = pol(a.p),
    [f1, r1] = pol(b.p);
  let df = f1 - f0;
  df -= 2 * PI * Math.round(df / (2 * PI));
  if (um && df * um < 0) df += um * 2 * PI;
  const tief = min(ein * min(1, abs(df)), max(0, (r0 + r1) / 2 - 0.5)), // on its way it draws the board in
    S = max(1e-4, hypot(abs(df) * ((r0 + r1) / 2 - tief * 0.6), r1 - r0)),
    va = max(0, min(hoch - a.p[2], rund)),
    vb = max(0, min(hoch - b.p[2], rund)),
    ha = min(S / 2, max(va, 0.03)),
    hb = min(S / 2, max(vb, 0.03)),
    // the hand's heading against the way out from the column (degrees), the short way
    nah = w => w - 360 * Math.round(w / 360),
    d0 = nah(a.r - (90 - f0 / D2R)),
    d1 = nah(b.r - (90 - f1 / D2R)),
    e = (p, q) => (PI / 2) * hypot(p, q) * Math.SQRT1_2,
    L = [hoch - a.p[2] - va, e(ha, va), S - ha - hb, e(hb, vb), hoch - b.p[2] - vb].map(v => max(0, v)),
    G = L.reduce((p, q) => p + q, 0);
  return k => {
    let l = clamp(k, 0, 1) * G,
      i = 0;
    while (i < 4 && l > L[i]) l -= L[i++];
    const t = L[i] ? min(1, l / L[i]) : 1,
      w = (t * PI) / 2;
    const [σ, z] =
      i === 0
        ? [0, a.p[2] + l]
        : i === 1
          ? [ha * (1 - cos(w)), hoch - va + va * sin(w)]
          : i === 2
            ? [ha + l, hoch]
            : i === 3
              ? [S - hb + hb * sin(w), hoch - vb + vb * cos(w)]
              : [S, hoch - vb - l];
    const q = clamp(σ / S, 0, 1),
      f = f0 + df * q,
      r = mix(r0, r1, q) - tief * sin(PI * q) ** 2;
    return { p: [Q[0] + r * cos(f), Q[1] + r * sin(f), z], r: 90 - f / D2R + mix(d0, d1, glatt(q)), q, weg: G };
  };
}
function bahn(Q, L, H = ARM.buegel) {
  const W = L.map((e, i) => {
    if (!i) return null;
    const [, a] = L[i - 1],
      [, b, art, o] = e;
    return art === 'b' ? bogen(Q, a, b, o || {}) : null;
  });
  return s => {
    let i = 1;
    while (i < L.length - 1 && s > L[i][0]) i++;
    const [t0, a] = L[i - 1],
      [t1, b, art, x] = L[i],
      u = clamp((s - t0) / max(1e-6, t1 - t0), 0, 1),
      k = art === 'b' ? lauf(u) : glatt(u),
      o = W[i] ? W[i](k) : { p: a.p.map((v, j) => mix(v, b.p[j], k)), r: mix(a.r, b.r, k), q: k },
      ka = a.kipp || 0,
      kb = b.kipp || 0;
    const im = w => (w ? glatt((o.q - w[0]) / (w[1] - w[0])) : o.q);
    o.auf = mix(a.auf || 0, b.auf || 0, o.q);
    o.roll = mix(a.roll || 0, b.roll || 0, im(x && x.roll));
    o.kipp = mix(ka, kb, im(x && x.kipp));
    if (ka !== kb) {
      // legs that swing out: the beam goes straight on, the pads follow
      const vor = w => sin(w * D2R) * H,
        ab = w => cos(w * D2R) * H,
        f = vor(o.kipp) - mix(vor(ka), vor(kb), o.q);
      o.p[0] += f * sin(o.r * D2R);
      o.p[1] += f * cos(o.r * D2R);
      o.p[2] -= ab(o.kipp) - mix(ab(ka), ab(kb), o.q);
    }
    return o;
  };
}
// ---------------------------------------------------------------- round about it ----------------------------------------------------------------
// the yellow line on the floor: P = [[x, y] …]
function linie(N, P, b = 0.06) {
  N.stoff('lack');
  for (let i = 0; i < P.length - 1; i++) {
    const [x0, y0] = P[i],
      [x1, y1] = P[i + 1];
    N.quader(min(x0, x1) - b / 2, max(x0, x1) + b / 2, min(y0, y1) - b / 2, max(y0, y1) + b / 2, 0, 0.003, '#e2b21c', { f: 0 }); // prettier-ignore
  }
}
// the box one starts it from: a post with a small screen, a green button at the right of who stands before it, a red one at his left; its front looks to +y
const KNOPF = [-0.055, 0.075, 1.03],
  DRUECKT = { art: 'spitz', f: [0, -1, -0.1] };
function pult(N, x, y) {
  const q = (x0, x1, y0, y1, z0, z1, c, o) => N.quader(x + x0, x + x1, y + y0, y + y1, z0, z1, c, o);
  N.stoff('lack');
  q(-0.13, 0.13, -0.13, 0.13, 0, 0.012, '#33383c', { f: 0.002 });
  q(-0.03, 0.03, -0.03, 0.03, 0.012, 0.97, '#33383c', { f: 0.003 });
  q(-0.12, 0.12, -0.05, 0.05, 0.95, 1.22, '#d6dadb', { f: 0.008 });
  q(-0.1, 0.1, 0.05, 0.053, 1.08, 1.2, '#15181a', { f: 0 });
  N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.022, y + 0.05, y + 0.054, '#d8a816', { seg: 18 });
  N.zyl('y', [x + 0.055, 0, KNOPF[2]], 0.0155, y + 0.054, y + 0.078, '#b3261e', { seg: 18, f: 0.004 });
  N.zyl('y', [x + KNOPF[0], 0, KNOPF[2]], 0.019, y + 0.05, y + 0.056, '#2b2f32', { seg: 18 });
}
// its lamp and its button, dark or lit
function lampe(N) {
  for (const [t, c, b] of [
    ['aus', '#6b5310', '#3a3f42'],
    ['an', '#39d06a', '#2f7d5a'],
  ]) {
    // prettier-ignore
    N.teil(t).stoff('lack');
    N.zyl('z', [0, 0, 0], 0.022, 1.222, 1.29, c, { seg: 18, f: 0.006 });
    N.quader(-0.09, 0.09, 0.0525, 0.055, 1.09, 1.19, b, { f: 0 });
    for (let i = 0; i < 3; i++) N.quader(-0.075, 0.03 + 0.03 * (i % 2), 0.055, 0.057, 1.165 - i * 0.026, 1.173 - i * 0.026, '#dfe8ea', { f: 0 }); // prettier-ignore
  }
  N.teil('knopf');
  N.zyl('y', [KNOPF[0], 0, KNOPF[2]], 0.0145, 0.054, 0.068, '#2f9e57', { seg: 18, f: 0.003 });
}
// a low trolley for a stack: its top at h, a bar to push it at the far end (+y)
function wagen(N, w, l, h) {
  N.stoff('lack');
  const c = '#2f5f63';
  for (const x of [-w / 2 + 0.02, w / 2 - 0.02])
    for (const y of [-l / 2 + 0.02, l / 2 - 0.02]) {
      N.quader(x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0.1, h - 0.02, c);
      N.quader(x - 0.02, x + 0.02, y - 0.012, y + 0.012, 0.075, 0.1, '#8f9599');
      N.zyl('x', [0, y + 0.01, 0.04], 0.04, x - 0.012, x + 0.012, '#2b2d2f', { seg: 16 });
    }
  for (const z of [0.2, h - 0.032]) {
    for (const x of [-w / 2 + 0.02, w / 2 - 0.02]) N.quader(x - 0.012, x + 0.012, -l / 2 + 0.03, l / 2 - 0.03, z - 0.012, z + 0.012, c); // prettier-ignore
    for (const y of [-l / 2 + 0.02, l / 2 - 0.02]) N.quader(-w / 2 + 0.03, w / 2 - 0.03, y - 0.012, y + 0.012, z - 0.012, z + 0.012, c); // prettier-ignore
  }
  N.stoff('matt');
  N.quader(-w / 2 + 0.01, w / 2 - 0.01, -l / 2 + 0.01, l / 2 - 0.01, 0.212, 0.224, '#c39a68');
  N.quader(-w / 2, w / 2, -l / 2, l / 2, h - 0.02, h - 0.003, '#c39a68');
  N.quader(-w / 2 + 0.01, w / 2 - 0.01, -l / 2 + 0.01, l / 2 - 0.01, h - 0.003, h, '#33463f', { f: 0 });
  N.stoff('metall');
  const x = w / 2 - 0.02,
    y = l / 2 - 0.02;
  N.rohr([[-x, y, h - 0.04], [-x, y + 0.03, h + 0.1], [-x, y + 0.1, h + 0.2], [-x + 0.03, y + 0.11, h + 0.22], [x - 0.03, y + 0.11, h + 0.22], [x, y + 0.1, h + 0.2], [x, y + 0.03, h + 0.1], [x, y, h - 0.04]], 0.011, '#b9bfc2', { seg: 10 }); // prettier-ignore
}
// the magazine with n boards of one state, its uppermost one in the middle of M; three of them he still brings → { net (what stands), stelle(how far the lift is under its place,
// [x, y, z, az] of the three in his hands | none, how many have gone) }
function magazin(Z, M, n, zu) {
  const [l, b, h] = [Z.B.l / 1000, Z.B.b / 1000, Z.B.h / 1000],
    je = h + 0.0007,
    mag = FZELLE.magazin({ n: 0, halb: true, l, b, h }),
    x0 = M[0] - MAG.x[0],
    V = Z.bretter(n, zu),
    heber = Z.dazu(
      Z.netz(
        einig(mag, t => t === 'heber'),
        'heber'
      ),
      x0,
      M[1],
      0
    ),
    pack = Z.dazu(gruppe()),
    platz = (i, tief) => MAG.oben - h / 2 - (n - 1 - i) * je - tief;
  Z.dazu(V.G);
  Z.griff(pack, { kasten: [l, b, 3 * je] });
  return {
    net: [mag, 'fest', x0, M[1]],
    V,
    pack,
    je,
    oben: MAG.oben - h / 2,
    mitte: tief => platz(n - 2, tief),
    stelle(tief, hand, weg = 0) {
      V.zahl(n - weg);
      for (let i = 0; i < n - weg; i++)
        if (hand && i >= n - 3) V.setz(i, hand[0], hand[1], hand[2] + (i - n + 2) * je, hand[3]);
        else V.setz(i, ...M, platz(i, tief), 180);
      if (hand) Z.hin(pack, ...hand);
      Z.hin(heber, x0, M[1], platz(0, tief) - h / 2 + 0.012);
    },
  };
}
// the box, its lamp, its button; the yellow line round the cell
function zelle(Z, P, x0 = -1.62, x1 = 1.72, y0 = -1.2, y1 = 0.92) {
  const N = Z.neu(),
    O = Z.neu();
  N.teil('fest');
  linie(N, [[x0, y0], [x0, y1]]); // prettier-ignore
  linie(N, [[x0, y1], [x1, y1]]); // prettier-ignore
  linie(N, [[x1, y1], [x1, y0]]); // prettier-ignore
  pult(N, ...P);
  lampe(O);
  const K = O.fertig(),
    [an, aus, knopf] = ['an', 'aus', 'knopf'].map(k => Z.dazu(Z.netz(K, k), ...P));
  return {
    N,
    // kn: the second it is pressed → how far his finger is there, where it goes
    stelle(s, kn) {
      const druck = teil(s, kn - 0.12, kn) * (1 - teil(s, kn + 0.35, kn + 0.5)),
        finger = teil(s, kn - 0.6, kn - 0.1) * (1 - teil(s, kn + 0.4, kn + 0.9));
      Z.hin(knopf, P[0], P[1] - 0.007 * druck, 0);
      an.visible = s >= kn;
      aus.visible = s < kn;
      return { x: P[0], y: P[1] + 0.42, az: 180, an: [P[0] + KNOPF[0], P[1] + 0.06, KNOPF[2]], r: [P[0] + KNOPF[0], P[1] + KNOPF[1] - 0.004 + 0.1 * (1 - finger) - 0.007 * druck, KNOPF[2]], rh: DRUECKT }; // prettier-ignore
    },
  };
}
// when each step of a scene begins
function zeiten(Z, id, weg) {
  const T = {};
  let t = 0;
  for (const [k, d] of FSTATION.L.find(q => q.id === id).schritte0(Z.B, weg, {})) {
    T[k] = t;
    t += d;
  }
  return T;
}
// ---------------------------------------------------------------- the sign ----------------------------------------------------------------
// a leaf and the name of the place, strokes of its own: → the lines of a laser that goes to and fro along v and creeps along u: [u, v0, v1] metres, in the order it burns them
function zeichen() {
  const P = [],
    H = 0.0135, // the letters' height
    BU = {
      R: [[0, 0, 0, 1, 0.42, 1, 0.6, 0.88, 0.6, 0.64, 0.42, 0.52, 0, 0.52], [0.3, 0.52, 0.62, 0]],
      A: [[0, 0, 0.32, 1, 0.64, 0], [0.12, 0.34, 0.52, 0.34]],
      T: [[0, 1, 0.64, 1], [0.32, 1, 0.32, 0]],
      S: [[0.6, 0.84, 0.44, 1, 0.18, 1, 0.02, 0.86, 0.02, 0.68, 0.14, 0.56, 0.48, 0.46, 0.6, 0.32, 0.6, 0.14, 0.44, 0, 0.16, 0, 0, 0.15]],
      C: [[0.6, 0.82, 0.44, 1, 0.2, 1, 0, 0.78, 0, 0.22, 0.2, 0, 0.44, 0, 0.6, 0.18]],
      H: [[0, 0, 0, 1], [0.6, 0, 0.6, 1], [0, 0.5, 0.6, 0.5]],
      E: [[0.56, 1, 0, 1, 0, 0, 0.56, 0], [0, 0.52, 0.46, 0.52]],
    }; // prettier-ignore
  const zug = (Q, w) => {
    for (let i = 0; i + 3 < Q.length; i += 2) P.push([Q[i], Q[i + 1], Q[i + 2], Q[i + 3], w]);
  };
  [...'RATSCHER'].forEach((b, i) => {
    for (const q of BU[b]) zug(q.map((v, j) => (j % 2 ? v * H - 0.03 : (v + i * 0.88 - 3.4) * H)), 0.00085); // prettier-ignore
  });
  // the leaf: two arcs from its stalk to its tip, a rib, veins to both sides
  const n = 14,
    blatt = (t, s) => {
      const q = 0.0115 * sin(PI * t ** 0.8) * s,
        l = -0.024 + 0.05 * t; // (leaning a little)
      return [l * 0.72 - q * 0.69 + 0.001, l * 0.69 + q * 0.72 + 0.011];
    };
  for (const s of [-1, 1]) zug(Array.from({ length: n + 1 }, (_, i) => blatt(i / n, s)).flat(), 0.0009);
  zug([...blatt(-0.16, 0), ...blatt(1, 0)], 0.0009);
  for (const t of [0.2, 0.36, 0.52, 0.68]) for (const s of [-1, 1]) zug([...blatt(t, 0), ...blatt(t + 0.15, s * 0.8)], 0.0006); // prettier-ignore
  const L = [];
  for (let u = -0.05; u < 0.05; u += 0.001) {
    // where this line meets the strokes, then what lies together in one
    const T = [];
    for (const [a, b, c, d, w] of P) {
      if (u < min(a, c) - w || u > max(a, c) + w) continue;
      const steil = abs(c - a) < w * 1.2,
        v = steil ? 0 : b + (d - b) * clamp((u - a) / (c - a), 0, 1),
        e = steil ? 0 : w * min(4, hypot(1, (d - b) / (c - a)));
      T.push(steil ? [min(b, d) - w, max(b, d) + w] : [max(v - e, min(b, d) - w), min(v + e, max(b, d) + w)]);
    }
    T.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < T.length; i++) {
      let [v0, v1] = T[i];
      while (i + 1 < T.length && T[i + 1][0] <= v1 + 0.0003) v1 = max(v1, T[++i][1]);
      if (v1 - v0 > 0.0004) L.push([u, v0, v1]);
    }
  }
  return L;
}
// burnt into the board: lines that appear one by one → { G (in the board's frame), stelle(k: so much of it), ort(k) → where the beam is }
function gravur(Z, u0, v0, h) {
  const L = zeichen(),
    N = Z.neu();
  N.teil('fest').stoff('matt');
  N.quader(-0.5, 0.5, -0.5, 0.5, -0.0006, 0.0012, '#24120a', { f: 0 });
  const [[g]] = GGFKIT.ausNetz(N.fertig(), 'fest'),
    M = FSTOFF.mat('matt').clone();
  M.polygonOffset = true;
  M.polygonOffsetFactor = -2;
  M.polygonOffsetUnits = -4;
  const V = GGFKIT.viele([[g, M]], L.length),
    p = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    m = new THREE.Vector3();
  // (one reads it from the front: its words run to −x, their heads look to −y)
  L.forEach(([u, a, b], i) => V.setz(i, GGFKIT.ort(u0 - u, v0 - (a + b) / 2, h / 2, p), q, m.set(0.00115, 1, b - a)));
  V.G.children.forEach(o => (o.castShadow = false));
  return {
    G: V.G,
    M,
    stelle: k => V.zahl(Math.round(L.length * clamp(k, 0, 1))),
    ort: (k, t) => {
      const e = L[min(L.length - 1, floor(L.length * clamp(k, 0, 1)))];
      return [u0 - e[0], v0 - mix(-0.032, 0.034, 0.5 + 0.5 * sin(t * 19))];
    },
  };
}
const RAUM = [[-1.95, 2.1, 1.9], [0.74, 0.22, 0.95], 46, 'raum'];
// ---------------------------------------------------------------- the laser is served ----------------------------------------------------------------
GGFSTAT.zeichne('arm_laser', {
  sperr: [
    [-0.2, 0.2, -0.62, -0.22],
    [-1.21, -0.51, -0.68, -0.16],
    [0.58, 1.38, -0.75, -0.09],
    [-0.21, 0.21, 0.12, 0.8],
    [0.56, 0.84, 0.96, 1.24],
  ],
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      Q = (d.Q = [0, -0.42]),
      M = (d.M = [-0.86, Q[1]]),
      Ls = (d.Ls = [0.98, Q[1]]),
      Wg = (d.Wg = [0, 0.44]),
      zW = (d.zW = 0.72),
      zL = (d.zL = 0.78 + 0.0355), // the laser's honeycomb
      P = (d.P = [0.7, 1.1]);
    d.h = h;
    d.T = zeiten(Z, 'arm_laser', 'arm');
    const las = FZELLE.laser({ teile: true }),
      A = (d.arm = arm(Z, Q[0], Q[1], 0, { spann: b, motor: false })),
      G = (d.mag = magazin(Z, M, 7, 'oel')),
      { N } = (d.zelle = zelle(Z, P));
    N.mit(FNETZ.an(Wg[0], Wg[1], 0), () => wagen(N, 0.42, 0.62, zW));
    // the motor that lifts the lid, at the hinge
    const [xs, ys] = [Ls[0] + 0.37, Ls[1] - 0.296];
    N.stoff('lack');
    N.zyl('x', [0, ys, 1.02], 0.032, xs + 0.004, xs + 0.075, '#2b2f32', { seg: 18, f: 0.004 });
    N.quader(xs, xs + 0.05, ys - 0.03, ys + 0.03, 0.93, 1.01, '#2b2f32', { f: 0.003 });
    fest(Z, [[N.fertig(), 'fest'], [A.N, 'fest', ...Q], G.net, [las, 'fest', ...Ls]]); // prettier-ignore
    const Lm = einig(las, t => t !== 'fest');
    d.deckel = Z.dazu(Z.netz(Lm, 'deckel'), Ls[0], Ls[1] - 0.296, 1.02);
    d.bruecke = Z.dazu(Z.netz(Lm, 'bruecke'), 0, Ls[1], 0);
    d.kopf = Z.dazu(Z.netz(Lm, 'kopf'));
    d.strahl = Z.dazu(Z.netz(Lm, 'strahl'));
    d.eins = Z.dazu(Z.brett('oel')); // the one that goes all the way
    d.zeichen = gravur(Z, l / 2 - 0.09, b / 2 - 0.072, h);
    d.eins.add(d.zeichen.G);
    d.rauch = Z.fahne({ n: 26, farbe: '#b9bcbd', mass: [0.011], leben: 1.1, g: -0.12, streu: 0.05, wachs: 1.5, deck: 0.3 }); // prettier-ignore
    Z.dazu(d.rauch.G);
    d.frei = () => d.zeichen.M.dispose();
    // ---- the way of the hand ----
    const T = d.T,
      x = 0.03,
      ruhe = { p: [Q[0] + 0.42, Q[1] + 0.36, 1.27], r: 49, auf: x },
      m = (z, auf = 0) => ({ p: [...M, z], r: -90, auf }),
      q = (z, auf = 0) => ({ p: [...Ls, z], r: 90, auf }),
      w = (z, auf = 0) => ({ p: [...Wg, z], r: 0, auf }),
      zM = G.oben,
      zA = zL + h / 2,
      zS = zW + h / 2,
      s1 = T.start + 2.2,
      s2 = T.stapel + 1.0;
    d.kn = T.start + 1.7; // the button is pressed
    d.nimmt = s1 + 3.9;
    d.laesst = s1 + 8.4;
    d.nimmt2 = s2 + 2.4;
    d.laesst2 = s2 + 5.4;
    d.weg = bahn(Q, [
      [0, ruhe],
      [s1, ruhe, 'l'],
      [s1 + 2.6, m(1.12, x), 'b', { hoch: 1.27, um: 1 }],
      [s1 + 3.4, m(zM, x), 'l'],
      [d.nimmt, m(zM), 'l'],
      [d.nimmt + 0.15, m(zM), 'l'],
      [d.laesst - 0.1, q(zA), 'b', { hoch: 1.3, um: -1 }],
      [d.laesst, q(zA), 'l'],
      [d.laesst + 0.35, q(zA, x), 'l'],
      [d.laesst + 2.2, ruhe, 'b', { hoch: 1.27 }],
      [s2, ruhe, 'l'],
      [s2 + 1.95, q(zA, x), 'b', { hoch: 1.27 }],
      [d.nimmt2, q(zA), 'l'],
      [d.nimmt2 + 0.15, q(zA), 'l'],
      [d.laesst2 - 0.1, w(zS), 'b', { hoch: 1.3 }],
      [d.laesst2, w(zS), 'l'],
      [d.laesst2 + 0.35, w(zS, x), 'l'],
      [d.laesst2 + 3.6, m(1.12, x), 'b', { hoch: 1.27, um: 1 }], // (and on to the next one)
    ]);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { T, h, M, Ls, Wg, zW, zL } = d,
      s = T[was] + t;
    // ---- the arm ----
    const o = d.weg(s),
      g = d.arm.fuehre(o.p, o.r, o.auf);
    // ---- the lid, the gantry, the beam ----
    const zu = teil(s, T.brennt + 0.1, T.brennt + 1.2),
      offen = teil(s, d.kn + 0.4, d.kn + 2.1) * (1 - zu) + teil(s, T.stapel, T.stapel + 1.2);
    Z.hin(d.deckel, Ls[0], Ls[1] - 0.296, 1.02, 0, 92 * offen);
    const br = clamp((s - T.brennt - 1.7) / (T.stapel - T.brennt - 2.1), 0, 1),
      brennt = br > 0 && br < 1,
      hin = teil(s, T.brennt + 1.0, T.brennt + 1.7) * (1 - teil(s, T.stapel - 0.4, T.stapel + 0.2)),
      [zx, zy] = d.zeichen.ort(br, t),
      bx = Ls[0] + mix(0.3, zx, hin),
      by = Ls[1] + mix(-0.2, zy, hin);
    Z.hin(d.bruecke, bx + 0.031, Ls[1], 0);
    Z.hin(d.kopf, bx, by, 0);
    d.strahl.visible = brennt;
    Z.hin(d.strahl, bx, by, 0.78 + 0.078);
    d.strahl.scale.y = 0.78 + 0.078 - zL - h;
    d.rauch.stelle(t, [bx, by, zL + h + 0.012], [0.02, -0.16, 0.07], brennt ? min(1, br * 12) : 0);
    // ---- he takes the last three from the trolley at his left and lays them into the shaft; the lift goes up to its place ----
    const legt = 4.9,
      { mag } = d,
      tief =
        0.045 * (1 - teil(s, legt + 0.5, legt + 1.5)) -
        (s >= d.nimmt ? mag.je * teil(s, d.nimmt + 2.2, d.nimmt + 3.2) : 0),
      ich = { x: M[0], y: M[1] + 0.59, az: 180, an: [...M, 0.9] };
    let hand = null;
    if (s < legt) {
      const geht = teil(s, 1.5, 3.3),
        hoch = teil(s, 0.7, 1.7),
        a = mix(90, 180, geht),
        vor = mix(mix(0.54, 0.46, hoch), 0.59, teil(s, 2.9, 3.6)),
        x = mix(-0.54, M[0], geht),
        y = mix(0.44, M[1] + 0.59, geht),
        z = mix(mix(zW + h / 2 + mag.je, 1.09, hoch), mag.mitte(tief), teil(s, 3.5, legt));
      hand = [x + vor * sin(a * D2R), y + vor * cos(a * D2R), z, a];
      Object.assign(ich, { x, y, az: a, e: mag.pack, an: hand.slice(0, 3) });
    }
    mag.stelle(tief, hand, s >= d.nimmt ? 1 : 0);
    // ---- the uppermost one: in the yoke, in the laser, on the trolley ----
    d.eins.visible = s >= d.nimmt;
    d.hat = (s >= d.nimmt && s < d.laesst) || (s >= d.nimmt2 && s < d.laesst2);
    Z.hin(d.eins, ...(d.hat ? g : s < d.nimmt2 ? [...Ls, zL + h / 2, 0, 0, 0] : [...Wg, zW + h / 2, -90, 0, 0]));
    d.zeichen.stelle(s < T.stapel ? br : 1);
    // ---- he goes to the box, presses, steps aside behind the line and looks on ----
    const los = T.start - 1.2,
      drueckt = d.zelle.stelle(s, d.kn);
    if (s >= los) {
      const k = teil(s, los, los + 2.2),
        j = teil(s, d.kn + 1.0, d.kn + 2.2),
        n = teil(s, T.stapel + 0.6, T.stapel + 2.6);
      if (k < 0.97)
        Object.assign(ich, Z.weg([[M[0], M[1] + 0.59], [M[0] + 0.05, 0.85], [-0.4, 1.38], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.8) Object.assign(ich, drueckt);
      else {
        Object.assign(ich, { x: mix(drueckt.x, 1.16, j), y: mix(drueckt.y, 1.24, j), az: mix(180, 214, j), an: [o.p[0], o.p[1], o.p[2] - 0.05] }); // prettier-ignore
        // the first one is out: he comes nearer
        if (n > 0) Object.assign(ich, Z.weg([[1.16, 1.24], [1.0, 1.56], [0.4, 1.6], [0.08, 1.36]], n)); // prettier-ignore
        if (n > 0.9) ich.az = 190;
      }
    }
    return { leute: [ich, null], ton: { rpm: 0, sauger: s > d.kn && s < T.stapel + 1 } };
  },
  blick(Z, was, u) {
    if (was === 'legt') return [[-1.35, -1.6, 1.85], [-0.6, 0.05, 1.02], 47, 'legt'];
    if (was === 'start') return u < 0.5 ? [[-0.62, 2.4, 1.66], [0.6, 1.16, 1.08], 46, 'knopf'] : RAUM;
    if (was === 'holt') return u < 0.34 ? [[-2.0, 0.95, 1.65], [-0.75, -0.4, 0.98], 40, 'greift'] : RAUM;
    if (was === 'brennt') return u < 0.24 ? RAUM : [[0.52, 0.46, 1.42], [0.96, -0.34, 0.85], 38, 'strahl'];
    return u < 0.45 ? RAUM : [[-1.75, 0.92, 1.5], [0.12, 0.78, 1.03], 48, 'stapel'];
  },
});
// ---------------------------------------------------------------- the arm at the bath of oil ----------------------------------------------------------------
// a trolley with shelves of spikes: a board lies on points there, air comes to both sides. Two places on every shelf, at x = ± WS.x
const WS = { fach: k => 0.13 + k * 0.345, auf: 0.05, x: 0.27, bar: 0.12 };
function spitzenwagen(N, b) {
  const c = '#2f5f63';
  for (const x of [-0.56, 0.56])
    for (const y of [-0.27, 0.27]) {
      N.stoff('metall');
      N.quader(x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0.1, 0.112, '#8f9599');
      for (const s of [-1, 1]) N.quader(x + s * 0.015 - 0.002, x + s * 0.015 + 0.002, y - 0.012, y + 0.02, 0.035, 0.105, '#8f9599', { f: 0 }); // prettier-ignore
      N.stoff('matt');
      N.zyl('x', [0, y + 0.006, 0.05], 0.05, x - 0.012, x + 0.012, '#2b2d2f', { seg: 18, f: 0.004 });
    }
  N.stoff('lack');
  for (const x of [-0.6, 0.6])
    for (const y of [-0.3, 0.3]) N.quader(x - 0.015, x + 0.015, y - 0.015, y + 0.015, 0.11, 1.85, c);
  for (let k = 0; k <= 5; k++) {
    const z = k === 5 ? 1.835 : WS.fach(k);
    N.stoff('lack');
    for (const y of [-0.3, 0.3]) N.quader(-0.585, 0.585, y - 0.0125, y + 0.0125, z - 0.0125, z + 0.0125, c);
    for (const x of [-0.6, 0.6]) N.quader(x - 0.0125, x + 0.0125, -0.285, 0.285, z - 0.0125, z + 0.0125, c);
    if (k === 5) continue;
    for (const y of [-WS.bar, WS.bar]) {
      N.stoff('matt');
      N.quader(-0.587, 0.587, y - 0.014, y + 0.014, z + 0.004, z + 0.028, '#c9a877', { f: 0.001 });
      N.stoff('metall');
      for (const s of [-1, 1]) for (const q of [-0.36, 0, 0.36]) N.dreh('z', [s * WS.x + q * b, y, z + 0.028], [[0.0042, 0], [0, WS.auf - 0.028]], '#aab0b3', { seg: 6 }); // prettier-ignore
    }
  }
  N.stoff('metall');
  N.rohr([[0.612, -0.3, 1.02], [0.665, -0.29, 1.02], [0.672, -0.25, 1.02], [0.672, 0.25, 1.02], [0.665, 0.29, 1.02], [0.612, 0.3, 1.02]], 0.011, '#b9bfc2', { seg: 10 }); // prettier-ignore
}
// drops that gather, let go and fall; threads of oil that get thinner. wo(i, a) → [x, y, from, down to], a: a chance of its own, 0 … 1
function oel(Z, n, m) {
  const N = Z.neu(),
    z = FNETZ.zufall(n + 5),
    A = Array.from({ length: n + m }, () => [z(), z(), z()]),
    p = new THREE.Vector3(),
    q = new THREE.Vector3();
  N.teil('t').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0, -0.005], [0.0034, -0.0028], [0.004, 0.0005], [0.002, 0.005], [0, 0.0115]].map(q => q.map(v => v * 1.35)), '#9a5c14'); // prettier-ignore
  N.teil('f').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0.004, 0], [0.0024, -0.1], [0.0017, -0.5], [0.0028, -1]], '#9a5c14', { seg: 6 }); // prettier-ignore
  const F = N.fertig(),
    T = GGFKIT.viele(GGFKIT.ausNetz(F, 't'), n),
    S = GGFKIT.viele(GGFKIT.ausNetz(F, 'f'), m);
  Z.dazu(T.G);
  Z.dazu(S.G);
  return {
    tropfen(t, an, wo) {
      let k = 0;
      for (let i = 0; i < n * an; i++) {
        const [a, b, c] = A[i],
          d = 0.8 + 0.8 * b,
          τ = (((t / d + c) % 1) + 1) % 1,
          [x, y, z0, z1] = wo(i, a),
          s = max(0, τ - 0.6) * d,
          h = z0 - 0.004 - 4.9 * s * s;
        if (h > z1) T.setz(k++, GGFKIT.ort(x, y, h, p), undefined, τ < 0.6 ? 0.25 + 1.25 * τ : 1);
      }
      T.zahl(k);
    },
    faeden(an, wo) {
      let k = 0;
      for (let i = 0; i < m; i++) {
        const [a, b] = A[n + i],
          w = clamp(an * 1.7 - b * 0.7, 0, 1);
        if (w < 0.04) continue;
        const [x, y, z0, z1] = wo(i, a);
        if (z0 - z1 > 0.004) S.setz(k++, GGFKIT.ort(x, y, z0, p), undefined, q.set(w * 1.3, z0 - z1, w * 1.3));
      }
      S.zahl(k);
    },
  };
}
// bubbles that come up over the board and burst: wo(a, b) → [x, y, z]
function blasen(Z, n) {
  const N = Z.neu(),
    z = FNETZ.zufall(n),
    A = Array.from({ length: n }, () => [z(), z(), z(), z()]),
    p = new THREE.Vector3();
  N.teil('b').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0.008, 0], [0.0068, 0.0038], [0.0038, 0.0062], [0, 0.007]], '#c79243', { weich: true }); // prettier-ignore
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 'b'), n);
  Z.dazu(V.G);
  return (t, an, wo) => {
    let k = 0;
    for (let i = 0; i < n * an; i++) {
      const [a, b, c, d] = A[i],
        τ = (((t / (0.5 + 0.7 * d) + c) % 1) + 1) % 1;
      if (τ < 0.92) V.setz(k++, GGFKIT.ort(...wo(a, b), p), undefined, (0.35 + 0.65 * d) * (0.3 + 0.7 * min(1, τ * 2.2))); // prettier-ignore
    }
    V.zahl(k);
  };
}
const RAUM2 = [[-1.95, 2.1, 1.9], [0.78, 0.2, 0.95], 46, 'raum'];
GGFSTAT.zeichne('arm_tauch', {
  sperr: [
    [-0.2, 0.2, -0.5, -0.1],
    [-1.21, -0.51, -0.56, -0.04],
    [0.2, 1.48, -0.55, -0.06],
    [-0.62, 0.62, -1.6, -0.9],
    [0.56, 0.84, 0.96, 1.24],
  ],
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      Q = (d.Q = [0, -0.3]),
      M = (d.M = [-0.86, Q[1]]),
      Bd = (d.Bd = [0.84, Q[1]]), // the bath's zero: the deep half at its right
      Tf = (d.Tf = [Bd[0] + 0.3, Q[1]]), // the middle of the deep half
      Wg = (d.Wg = [0, -1.25]),
      H = (d.H = max(ARM.buegel, l / 2 + 0.041)); // legs so long that the board has room before the beam
    d.T = zeiten(Z, 'arm_tauch', 'arm');
    const bad = FZELLE.tauchbad({ teile: true }),
      A = (d.arm = arm(Z, Q[0], Q[1], 0, { spann: b, motor: 0.17, kipp: true, buegel: H })),
      G = (d.mag = magazin(Z, M, 6, 'fein')),
      { N } = (d.zelle = zelle(Z, [0.7, 1.1], -1.62, 1.78, -1.45));
    N.mit(FNETZ.an(...Wg, 0), () => spitzenwagen(N, b));
    // a flat tray on the floor, under the way from the bath to the trolley
    N.stoff('metall');
    N.quader(0.3, 0.9, -0.88, -0.6, 0.002, 0.005, '#b9bfc2', { f: 0 });
    for (const x of [0.3, 0.9]) N.quader(x - 0.002, x + 0.002, -0.88, -0.6, 0.002, 0.03, '#b9bfc2', { f: 0 });
    for (const y of [-0.88, -0.6]) N.quader(0.3, 0.9, y - 0.002, y + 0.002, 0.002, 0.03, '#b9bfc2', { f: 0 });
    N.stoff('lack');
    for (const [x, y, r] of [[0.42, -0.7, 0.012], [0.55, -0.76, 0.017], [0.6, -0.68, 0.009], [0.71, -0.79, 0.013]]) N.zyl('z', [x, y, 0], r, 0.005, 0.0075, '#84500f', { seg: 12, f: 0 }); // prettier-ignore
    fest(Z, [[N.fertig(), 'fest'], [A.N, 'fest', ...Q], G.net, [bad, 'fest', ...Bd]]); // prettier-ignore
    d.oel = Z.dazu(Z.netz(bad, 'oel'), ...Bd, 0.522);
    d.deckel = Z.dazu(Z.netz(bad, 'deckel'), Bd[0], Bd[1] + FZELLE.BAD.scharnier[0], FZELLE.BAD.scharnier[1]);
    d.eins = Z.dazu(Z.brett('fein'));
    // what lies in the trolley already
    d.V = Z.bretter(3, 'oel');
    Z.dazu(d.V.G);
    d.fz = k => WS.fach(k) + WS.auf + h / 2;
    [[-1, 4], [1, 4], [-1, 3]].forEach(([s, k], i) => d.V.setz(i, Wg[0] + s * WS.x, Wg[1], d.fz(k), 90)); // prettier-ignore
    d.V.zahl(3);
    d.nass = oel(Z, 26, 16);
    d.blasen = blasen(Z, 34);
    // a puddle on the sheet, where it drips
    const O = Z.neu();
    O.teil('fest').stoff('lack');
    O.zyl('z', [0, 0, 0], 1, 0, 0.0015, '#9a5c14', { seg: 20, f: 0 });
    d.lache = Z.dazu(Z.netz(O.fertig()), Bd[0] - 0.066, Bd[1], 0.8585, 0, 0, -1.8);
    // ---- the way of the hand ----
    const T = d.T,
      x = 0.03,
      ruhe = { p: [Q[0] + 0.42, Q[1] + 0.36, 1.24], r: 49, auf: x },
      m = (z, auf = 0) => ({ p: [...M, z], r: -90, auf }),
      q = (z, roll = 0) => ({ p: [...Tf, z], r: 90, roll }),
      zF = d.fz(3),
      yb = Wg[1] - Q[1], // (how far the trolley's middle is from the column)
      w = (y, z, kipp = 0, auf = 0) => ({ p: [WS.x, Q[1] + yb + y, z], r: 180, kipp, auf }),
      s1 = T.start + 2.0;
    d.kn = T.start + 1.6;
    d.nimmt = s1 + 3.9;
    d.unten = T.taucht + 2.3;
    d.hebt = T.taucht + 5.8;
    d.laesst = T.wagen + 5.0;
    d.zO = 0.752; // the board's middle under the oil
    d.weg = bahn(
      Q,
      [
        [0, ruhe],
        [s1, ruhe, 'l'],
        [s1 + 2.6, m(1.12, x), 'b', { hoch: 1.24, um: 1 }],
        [s1 + 3.4, m(G.oben, x), 'l'],
        [d.nimmt, m(G.oben), 'l'],
        [d.nimmt + 0.15, m(G.oben), 'l'],
        [T.taucht - 0.9, q(1.13, -22), 'b', { hoch: 1.24, um: -1, roll: [0.45, 0.95] }],
        [T.taucht - 0.5, q(1.13, -22), 'l'],
        [d.unten, q(d.zO), 'l', { roll: [0.5, 1] }],
        [d.hebt, q(d.zO), 'l'],
        [d.hebt + 2.4, q(1.13, -24), 'l', { roll: [0.05, 0.6] }],
        [d.hebt + 3.0, q(1.13, -24), 'l'],
        [d.hebt + 4.7, { p: [Q[0] + 0.56, Q[1], 1.1], r: 90, roll: -20 }, 'l'],
        [T.wagen - 0.3, { p: [Q[0] + 0.56, Q[1], 1.1], r: 90, roll: -20 }, 'l'],
        [T.wagen + 1.7, w(0.58, zF + 0.035), 'b', { hoch: zF + 0.035, um: -1, ein: 0, roll: [0, 0.6] }],
        [T.wagen + 4.2, w(0, zF + 0.035, 90), 'l', { kipp: [0, 0.74] }],
        [T.wagen + 4.7, w(0, zF, 90), 'l'],
        [d.laesst, w(0, zF, 90, x), 'l'],
        [d.laesst + 0.2, w(0, zF, 90, x), 'l'],
        [d.laesst + 2.4, w(0.58, zF + 0.035, 0, x), 'l', { kipp: [0.26, 1] }],
        [d.laesst + 4.6, ruhe, 'b', { hoch: 1.3, um: 1, ein: 0 }],
      ],
      H
    );
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { T, M, Bd, Tf, Wg, mag } = d,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      s = T[was] + t;
    // ---- the arm: under the oil it rocks the board a little ----
    const o = d.weg(s),
      wiegt = teil(s, d.unten, d.unten + 0.5) * (1 - teil(s, d.hebt - 0.5, d.hebt)),
      roll = o.roll + 5 * sin((s - d.unten) * 2.6) * wiegt,
      g = d.arm.fuehre(o.p, o.r, o.auf, roll, o.kipp);
    // ---- the bath: the oil gives way to the board ----
    const drin = s > T.taucht - 0.6 && s < d.hebt + 2.4 ? 1 - teil(o.p[2], d.zO + 0.02, d.zO + 0.17) : 0,
      pegel = 0.8 + ((l * b * h) / 0.248) * drin;
    d.oel.scale.y = pegel - 0.522;
    d.blasen(t, teil(s, d.unten - 0.9, d.unten - 0.2) * (1 - 0.85 * teil(s, d.unten + 0.4, d.hebt)) * (s < d.hebt ? 1 : 0), (p, q) => [Tf[0] + (p - 0.5) * l * 0.96, Tf[1] + (q - 0.5) * b * 0.96, pegel]); // prettier-ignore
    // ---- the board ----
    const oelig = s > d.unten;
    d.eins.visible = s >= d.nimmt;
    Z.farbe(d.eins, oelig ? 'oel' : 'fein');
    d.hat = s >= d.nimmt && s < d.laesst;
    Z.hin(d.eins, ...(d.hat ? g : [Wg[0] + WS.x, Wg[1], d.fz(3), 90, 0, 0]));
    // its lowest edge: there the oil runs together
    const [ro, ri] = [roll * D2R, o.r * D2R],
      tx = o.p[0] + (l / 2) * cos(ro) * sin(ri),
      ty = o.p[1] + (l / 2) * cos(ro) * cos(ri),
      tz = o.p[2] + (l / 2) * sin(ro) - (h / 2) * cos(ro),
      kante = (i, a) => {
        const v = (a - 0.5) * b * 0.94,
          x = tx + v * cos(ri),
          y = ty - v * sin(ri),
          bx = x - Bd[0];
        return [x, y, tz + 0.002, bx > 0.01 && bx < 0.6 ? pegel : bx > -0.6 && bx <= 0.01 && abs(y - Bd[1]) < 0.2 ? 0.862 : 0.006]; // prettier-ignore
      };
    d.nass.faeden(oelig ? teil(s, d.hebt + 0.5, d.hebt + 1.1) * (1 - teil(s, d.hebt + 1.8, d.hebt + 4.6)) : 0, kante);
    d.nass.tropfen(t, oelig ? teil(s, d.hebt + 1.2, d.hebt + 2.4) * (1 - 0.5 * teil(s, d.hebt + 3, d.hebt + 6)) * (1 - teil(s, T.wagen + 0.6, T.wagen + 2.4)) : 0, kante); // prettier-ignore
    const nass = 0.02 + 0.98 * teil(s, d.hebt + 4.2, T.wagen + 0.6);
    d.lache.visible = s > d.hebt + 4.2;
    d.lache.scale.set(0.05 * nass, 1, 0.12 * nass);
    // ---- he brings the last three, opens the bath, presses, looks on ----
    const legt = 3.2,
      tief = 0.045 * (1 - teil(s, legt + 0.4, legt + 1.3)) - (s >= d.nimmt ? mag.je * teil(s, d.nimmt + 2.2, d.nimmt + 3.2) : 0), // prettier-ignore
      ich = { x: M[0], y: M[1] + 0.59, az: 180, an: [...M, 0.9] },
      da = [M[0], M[1] + 0.59],
      drueckt = d.zelle.stelle(s, d.kn);
    let hand = null,
      auf = 0;
    if (s < legt) {
      const w = Z.weg([[-1.95, 1.62], [-1.0, 0.8], da], teil(s, -0.5, 1.9)), // prettier-ignore
        a = mix(w.az, 180, teil(s, 0.9, 1.9)),
        vor = mix(0.46, 0.59, teil(s, 1.6, 2.2));
      hand = [w.x + vor * sin(a * D2R), w.y + vor * cos(a * D2R), mix(1.1, mag.mitte(tief), teil(s, 2.0, legt)), a];
      Object.assign(ich, { x: w.x, y: w.y, az: a, e: mag.pack, an: hand.slice(0, 3) });
    }
    mag.stelle(tief, hand, s >= d.nimmt ? 1 : 0);
    const hin = T.deckel - 0.8,
      L = FZELLE.BAD.deckel,
      [dy, dz] = [Bd[1] + FZELLE.BAD.scharnier[0], FZELLE.BAD.scharnier[1]],
      vorn = [Bd[0] + 0.3, Bd[1] + 0.44];
    if (s >= hin) {
      const k = teil(s, hin, hin + 2.1);
      Object.assign(ich, Z.weg([da, [-0.45, 0.62], [0.75, 0.56], [vorn[0], vorn[1] + 0.14]], k), { an: [vorn[0], dy + L, dz] }); // prettier-ignore
      if (k > 0.93) ich.az = 180;
    }
    if (s >= hin + 2.1) {
      auf = 99 * teil(s, T.deckel + 1.9, T.deckel + 3.6);
      const [c, e] = [cos(auf * D2R), sin(auf * D2R)],
        y = dy + L * c,
        z = dz + L * e,
        los = teil(s, T.deckel + 3.5, T.deckel + 3.9);
      ich.y = vorn[1] + 0.14 - 0.14 * teil(s, T.deckel + 2.0, T.deckel + 2.9);
      ich.an = [vorn[0], y, z];
      if (los < 0.5) {
        ich.l = [vorn[0] + 0.12, y - 0.012 * c, z - 0.012 * e];
        ich.r = [vorn[0] - 0.12, y - 0.012 * c, z - 0.012 * e];
        ich.lh = ich.rh = { art: 'kante', f: [0, -c, -e], n: [0, e, -c] };
      }
    }
    d.deckel.rotation.x = auf * D2R;
    const geht = T.deckel + 4.2;
    if (s >= geht) {
      const k = teil(s, geht, geht + 1.9),
        j = teil(s, d.kn + 1.0, d.kn + 2.2);
      delete ich.l;
      delete ich.r;
      if (k < 0.97) Object.assign(ich, Z.weg([vorn, [1.3, 0.75], [1.12, 1.42], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.8) Object.assign(ich, drueckt);
      else Object.assign(ich, { x: mix(drueckt.x, 1.2, j), y: mix(drueckt.y, 1.24, j), az: mix(180, 205, j), an: [o.p[0], o.p[1], o.p[2] - 0.05] }); // prettier-ignore
    }
    return { leute: [ich, null], ton: { rpm: 0 } };
  },
  blick(Z, was, u) {
    if (was === 'legt') return [[-1.7, -1.6, 1.85], [-0.78, 0.2, 1.02], 47, 'legt'];
    if (was === 'deckel')
      return u < 0.2
        ? [[-1.7, -1.6, 1.85], [-0.78, 0.2, 1.02], 47, 'legt']
        : [[-0.08, 1.02, 1.75], [0.98, -0.1, 1.02], 50, 'deckel'];
    if (was === 'start') return u < 0.6 ? [[-0.62, 2.4, 1.66], [0.6, 1.16, 1.08], 46, 'knopf'] : RAUM2;
    if (was === 'holt') return u < 0.42 ? [[-2.0, 1.07, 1.65], [-0.75, -0.28, 1.0], 42, 'greift'] : RAUM2;
    if (was === 'taucht') return [[0.42, 0.72, 1.6], [1.11, -0.3, 0.88], 41, 'bad'];
    if (was === 'tropft') return [[0.02, 0.98, 1.42], [0.9, -0.3, 1.0], 48, 'tropft'];
    return u < 0.76 ? [[-1.62, 0.82, 1.8], [0.12, -0.95, 1.2], 46, 'wagen'] : RAUM2;
  },
});
// ---------------------------------------------------------------- the arm lays the board into its carton ----------------------------------------------------------------
const PAPPE = '#b58a5a',
  INNEN = '#a67d50',
  PAPIER = '#cdb086',
  WAND = 0.004,
  LAGE = 0.002, // (sheets and tape lie so far over what is under them)
  _v = new THREE.Vector3(),
  _w = new THREE.Matrix4();
// a point of the thing o, a way seen from it, in the frame of the scene
const ortVon = (Z, o, x, y, z) => {
  o.updateWorldMatrix(true, false);
  Z.G.worldToLocal(_v.set(x, z, -y).applyMatrix4(o.matrixWorld));
  return [_v.x, -_v.z, _v.y];
};
const wegVon = (Z, o, x, y, z) => {
  o.updateWorldMatrix(true, false);
  _v.set(x, z, -y).transformDirection(o.matrixWorld).transformDirection(_w.copy(Z.G.matrixWorld).invert());
  return [_v.x, -_v.z, _v.y];
};
// rollers along y from y0 to y1, their top at h; behind them a table for what goes into the carton
function rollen(N, w, y0, y1, y2, h) {
  const c = '#5b6368';
  N.stoff('lack');
  for (const s of [-1, 1]) {
    N.quader(min(s * w, s * (w + 0.025)), max(s * w, s * (w + 0.025)), y0, y1, h - 0.07, h + 0.012, c, { f: 0.002 });
    for (const y of [y0 + 0.08, (y0 + y1) / 2, y1 - 0.08]) N.quader(s * w - 0.02, s * w + 0.02, y - 0.02, y + 0.02, 0, h - 0.07, '#33383c', { f: 0.002 }); // prettier-ignore
  }
  for (const y of [y0 + 0.08, y1 - 0.08]) N.quader(-w + 0.02, w - 0.02, y - 0.014, y + 0.014, 0.2, 0.228, '#33383c');
  N.quader(-w - 0.025, w + 0.025, y0 - 0.02, y0, h - 0.05, h + 0.05, c, { f: 0.002 }); // the stop
  N.stoff('metall');
  const n = Math.round((y1 - y0) / 0.075);
  for (let i = 0; i < n; i++) N.zyl('x', [0, y0 + ((i + 0.5) * (y1 - y0)) / n, h - 0.02], 0.02, -w, w, '#c3c7c9', { seg: 12 }); // prettier-ignore
  N.stoff('matt');
  N.quader(-w - 0.03, w + 0.03, y1 + 0.004, y2, h - 0.03, h, '#c39a68', { f: 0.003 });
  for (const x of [-w, w]) N.quader(x - 0.022, x + 0.022, y2 - 0.07, y2 - 0.026, 0, h - 0.03, '#a9824f');
}
GGFSTAT.zeichne('arm_packen', {
  sperr: [
    [-0.2, 0.2, -0.62, -0.22],
    [-1.21, -0.51, -0.68, -0.16],
    [-0.3, 0.3, 0.02, 2.08],
    [0.74, 0.98, 0.85, 1.1],
    [1.12, 1.88, 0.92, 1.72],
  ],
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      Q = (d.Q = [0, -0.42]),
      M = (d.M = [-0.86, Q[1]]),
      zR = (d.zR = 0.72), // the rollers
      L = (d.L = l + 0.045),
      W = (d.W = b + 0.085),
      K = (d.K = 0.13),
      C1 = (d.C1 = [0, 0.03 + L / 2 + 0.002]), // the carton at the stop
      N = Z.neu();
    d.C2 = [0, 1.2]; // … and before him
    d.S = [0.6, 1.2]; // there he stands, his face to −x
    d.Pa = [1.5, 1.32];
    d.T = zeiten(Z, 'arm_packen', 'arm');
    const A = (d.arm = arm(Z, Q[0], Q[1], 0, { spann: b, motor: false })),
      G = (d.mag = magazin(Z, M, 7, 'oel')),
      zl = (d.zelle = zelle(Z, [0.86, 0.98], -1.62, 1.5, -1.2, 0.8));
    rollen(zl.N, 0.25, 0.03, 1.5, 2.06, zR);
    // parcels that are done, on a pallet; sheets of paper on the table
    zl.N.mit(FNETZ.reihe(FNETZ.an(...d.Pa, 0), FNETZ.um.z(PI / 2)), () => {
      zl.N.stoff('matt');
      for (const y of [-0.3, 0, 0.3]) zl.N.quader(-0.4, 0.4, y - 0.05, y + 0.05, 0, 0.1, '#a9824f', { f: 0.002 });
      for (let i = 0; i < 5; i++) zl.N.quader(-0.4 + i * 0.175, -0.3 + i * 0.175, -0.38, 0.38, 0.1, 0.12, '#b98f5e', { f: 0 }); // prettier-ignore
      for (let i = 0; i < 5; i++) {
        const z = 0.121 + i * (K + 0.002),
          v = i % 2 ? 0.005 : -0.004;
        zl.N.stoff('matt').quader(-L / 2 + v, L / 2 + v, -W / 2, W / 2, z, z + K, i % 2 ? PAPPE : '#ae8455', { f: 0.002 }); // prettier-ignore
        zl.N.stoff('lack');
        for (const x of [-L / 2 + v, L / 2 + v]) zl.N.quader(x - LAGE, x + LAGE, -0.025, 0.025, z + K - 0.045, z + K, '#c79a55', { f: 0 }); // prettier-ignore
        if (i === 4) zl.N.quader(-L / 2 + v, L / 2 + v, -0.025, 0.025, z + K, z + K + 0.0018, '#c79a55', { f: 0 });
      }
    });
    d.hoch = 0.121 + 5 * (K + 0.002) + 0.001;
    zl.N.stoff('matt').quader(-0.24, 0.2, 1.52, 1.52 + min(0.3, b), zR, zR + 0.012, PAPIER, { f: 0 });
    fest(Z, [[zl.N.fertig(), 'fest'], [A.N, 'fest', ...Q], G.net]); // prettier-ignore
    // the carton: its zero in the middle of its floor, its +y side to him; four flaps, each with its zero at its crease, shut it reaches to −y
    N.teil('kasten').stoff('matt');
    N.quader(-L / 2, L / 2, -W / 2, W / 2, 0, WAND, INNEN, { f: 0 });
    for (const s of [-1, 1]) {
      const [a, e] = [min(s * (W / 2 - WAND), (s * W) / 2), max(s * (W / 2 - WAND), (s * W) / 2)];
      N.quader(-L / 2, L / 2, a, e, 0, K, PAPPE, { f: 0 });
      const [p, q] = [min(s * (L / 2 - WAND), (s * L) / 2), max(s * (L / 2 - WAND), (s * L) / 2)];
      N.quader(p, q, -W / 2 + WAND, W / 2 - WAND, 0, K, '#b08657', { f: 0 });
    }
    N.quader(-l / 2, l / 2, -b / 2, b / 2, WAND, WAND + LAGE, PAPIER, { f: 0 });
    N.teil('lang');
    N.quader(-L / 2 + 0.002, L / 2 - 0.002, -W / 2 + 0.0015, 0, -WAND, 0, '#b28858', { f: 0 });
    N.teil('kurz');
    N.quader(-W / 2 + 0.006, W / 2 - 0.006, -W / 2 + 0.004, 0, -WAND, 0, INNEN, { f: 0 });
    N.teil('bogen');
    N.quader(-l / 2 - 0.008, l / 2 + 0.008, -b / 2 - 0.02, b / 2 + 0.02, 0, 0.0008, PAPIER, { f: 0 });
    N.teil('band').stoff('lack');
    N.quader(0, 1, -0.025, 0.025, 0, 0.0004, '#c79a55', { f: 0 });
    N.teil('ende');
    N.quader(-0.0002, 0.0002, -0.025, 0.025, 0, 0.045, '#c79a55', { f: 0 });
    // the dispenser: its zero where the tape meets the carton, the grip ahead of it at +x
    N.teil('abroller');
    N.zyl('y', [0, 0, 0.077], 0.052, -0.026, 0.026, '#c79a55', { seg: 22, f: 0.002 });
    N.zyl('y', [0, 0, 0.077], 0.03, -0.028, 0.028, '#2c3a63', { seg: 16 });
    N.quader(-0.052, -0.044, -0.028, 0.028, 0.0, 0.075, '#b3261e', { f: 0.002 });
    N.quader(-0.048, 0.07, -0.031, -0.028, 0.06, 0.094, '#b3261e', { f: 0 });
    N.quader(0.02, 0.085, -0.031, 0.012, 0.026, 0.046, '#b3261e', { f: 0.002, k: true });
    N.zyl('z', [0.08, 0, 0], 0.016, 0.012, 0.135, '#23272a', { seg: 14, f: 0.004 });
    N.teil('flasche');
    N.zyl('z', [0, 0, 0], 0.019, 0, 0.068, '#5a3312', { seg: 18, f: 0.004 });
    N.zyl('z', [0, 0, 0], 0.008, 0.068, 0.08, '#4a2a10', { seg: 12 });
    N.zyl('z', [0, 0, 0], 0.011, 0.078, 0.098, '#1d1f21', { seg: 14, f: 0.002 });
    N.zyl('z', [0, 0, 0], 0.0193, 0.018, 0.05, '#e9e1cc', { seg: 18, f: 0 });
    N.teil('schwamm').stoff('matt');
    N.quader(-0.05, 0.05, -0.035, 0.035, 0.012, 0.032, '#c8a13a', { f: 0.003, k: true });
    N.quader(-0.05, 0.05, -0.035, 0.035, 0.032, 0.038, '#4c4a45', { f: 0 });
    N.quader(-0.06, 0.06, -0.045, 0.045, 0, 0.012, '#e8e3d6', { f: 0.003, k: true });
    const F = N.fertig(),
      n = k => Z.netz(F, k),
      T = (d.karton = Z.dazu(gruppe()));
    T.add(n('kasten'));
    // [at his left (its +x end), at his right, the near one, the far one]
    d.lasche = [['kurz', L / 2, 0, 90], ['kurz', -L / 2, 0, -90], ['lang', 0, W / 2, 0], ['lang', 0, -W / 2, 180]].map(([k, x, y, az]) => {
      const g = gruppe(),
        f = n(k);
      Z.hin(g, x, y, K - (k === 'kurz' ? WAND + 0.0006 : 0), az);
      g.add(f);
      T.add(g);
      return f;
    }); // prettier-ignore
    d.band = [n('ende'), n('band'), n('ende')];
    T.add(...d.band);
    for (const k of ['bogen', 'abroller', 'flasche', 'schwamm']) d[k] = Z.dazu(n(k));
    d.eins = Z.dazu(Z.brett('oel'));
    d.zwei = Z.dazu(Z.brett('oel'));
    // ---- the way of the hand ----
    const t = d.T,
      x = 0.03,
      eng = 0.006, // so far it opens in the carton
      ruhe = { p: [Q[0] - 0.3, Q[1] + 0.5, 1.27], r: -31, auf: x },
      m = (z, auf = 0) => ({ p: [...M, z], r: -90, auf }),
      c = (z, auf = 0) => ({ p: [...C1, z], r: 0, auf }),
      zC = (d.zC = zR + WAND + 2 * LAGE + h / 2),
      s1 = t.karton + 6.2;
    d.kn = t.karton + 5.9;
    d.nimmt = s1 + 3.4;
    d.laesst = s1 + 6.6;
    d.nimmt2 = d.laesst + 5.4;
    d.weg = bahn(Q, [
      [0, ruhe],
      [s1, ruhe, 'l'],
      [s1 + 2.1, m(1.12, x), 'b', { hoch: 1.27, um: 1 }],
      [s1 + 2.9, m(G.oben, x), 'l'],
      [d.nimmt, m(G.oben), 'l'],
      [d.nimmt + 0.15, m(G.oben), 'l'],
      [d.laesst - 0.1, c(zC), 'b', { hoch: 1.24, um: -1 }],
      [d.laesst, c(zC), 'l'],
      [d.laesst + 0.3, c(zC, eng), 'l'],
      [d.laesst + 1.2, c(1.16, eng), 'l'],
      [d.laesst + 3.9, m(1.12, x), 'b', { hoch: 1.27, um: 1 }],
      [d.laesst + 4.8, m(G.oben, x), 'l'],
      [d.nimmt2, m(G.oben), 'l'],
      [d.nimmt2 + 0.2, m(G.oben), 'l'],
      [d.nimmt2 + 2.6, { p: [Q[0] - 0.25, Q[1] + 0.6, 1.24], r: -23 }, 'b', { hoch: 1.24, um: -1 }],
    ]);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { T, L, W, K, C1, C2, S, Pa, zR, zC, mag } = d,
      h = B.h / 1000,
      s = T[was] + t,
      o = d.weg(s),
      g = d.arm.fuehre(o.p, o.r, o.auf),
      drueckt = d.zelle.stelle(s, d.kn),
      ich = { x: S[0], y: S[1], az: 270, an: [...C2, zR + K] };
    // ---- the carton: set down, pushed to the stop, pulled back, carried off ----
    const stellt = teil(s, 0.1, 1.2),
      schiebt = teil(s, 3.8, 5.3),
      zieht = teil(s, T.set + 0.6, T.set + 2.0),
      we = s - T.weg,
      hebt = teil(we, 0.5, 1.2),
      dreht = teil(we, 1.1, 2.7),
      setzt = teil(we, 2.6, 3.8);
    let cx = 0,
      cy = mix(mix(C2[1], C1[1], schiebt), C2[1], zieht),
      cz = zR + 0.0006 + 0.24 * (1 - stellt),
      ca = 90;
    if (we > 0) {
      const a = 270 - 180 * dreht,
        vor = mix(mix(S[0], 0.47, hebt), 0.56, setzt),
        px = mix(S[0], Pa[0] - 0.56, dreht),
        py = mix(S[1], Pa[1], dreht);
      cx = px + vor * sin(a * D2R);
      cy = py + vor * cos(a * D2R);
      cz = mix(zR + 0.0006 + 0.2 * hebt, d.hoch, setzt) + 0.07 * sin(PI * setzt);
      ca = a - 180;
      Object.assign(ich, { x: px, y: py, az: a, an: [cx, cy, cz + K] });
    }
    Z.hin(d.karton, cx, cy, cz, ca);
    // ---- its flaps: 0 shut, 90 upright, 205 hanging down outside ----
    const zu = s - T.zu,
      weit = 205,
      auf1 = teil(s, 1.35, 2.15),
      auf2 = teil(s, 2.4, 3.3),
      k1 = teil(zu, 0.35, 1.25),
      k2 = teil(zu, 1.5, 2.3),
      k3 = teil(zu, 1.9, 2.7),
      LA = [
        mix(mix(92, weit, auf1), 0, k1),
        mix(mix(mix(92, 112, auf1), weit, teil(s, T.set + 1.9, T.set + 2.5)), 0, k1),
        mix(mix(92, weit, auf2), 0, k3),
        mix(mix(92, weit, auf2), 0, k2),
      ];
    d.lasche.forEach((f, i) => Z.hin(f, 0, 0, 0, 0, -LA[i]));
    const F = (i, tief, seit = 0, aus = 0) => ortVon(Z, d.lasche[i], seit, -tief, aus),
      FW = (i, x, y, z) => wegVon(Z, d.lasche[i], x, y, z),
      an = (x, y, z) => ortVon(Z, d.karton, x, y, z),
      hin = (x, y, z) => wegVon(Z, d.karton, x, y, z),
      flanke = v => ({ art: 'flach', n: hin(-v, -0.16, 0), f: hin(0.16 * v, -1, -0.2) }),
      enden = () => {
        ich.l = an(L / 2 + 0.012, 0.02, K * 0.45);
        ich.r = an(-L / 2 - 0.012, 0.02, K * 0.45);
        ich.lh = flanke(1);
        ich.rh = flanke(-1);
      };
    // ---- the boards: into the carton; the next one waits in the yoke ----
    const weg = s >= d.nimmt2 ? 2 : s >= d.nimmt ? 1 : 0;
    mag.stelle(-mag.je * (teil(s, d.nimmt + 2, d.nimmt + 3) + teil(s, d.nimmt2 + 1.6, d.nimmt2 + 2.6)), null, weg);
    d.eins.visible = s >= d.nimmt && zu < 2.8;
    d.zwei.visible = s >= d.nimmt2;
    d.hat = (s >= d.nimmt && s < d.laesst) || s >= d.nimmt2;
    if (s < d.laesst) Z.hin(d.eins, ...g);
    else Z.hin(d.eins, cx, cy, cz + zC - zR, -90);
    if (s >= d.nimmt2) Z.hin(d.zwei, ...g);
    // ---- the sheet, the bottle, sponge and cloth ----
    const se = s - T.set,
      oben = cz + zC - zR + h / 2, // on the board
      zeig = zu < 2.8 && we < 0,
      bo = clamp((se - 2.5) / 2.0, 0, 1),
      bz = teil(bo, 0.12, 0.45),
      by = teil(bo, 0.3, 0.72),
      bs = teil(bo, 0.68, 0.96),
      bogen = [mix(-0.02, 0, by), mix(1.52 + min(0.3, B.b / 1000) / 2, C2[1], by), mix(mix(zR + 0.0145, zR + K + 0.1, bz), oben + LAGE, bs)]; // prettier-ignore
    Z.hin(d.bogen, ...bogen, mix(0, 90, by));
    d.bogen.visible = zeig;
    const lege = (o, a, e, von, nach) => {
      const q = clamp((se - a) / (e - a), 0, 1),
        x = teil(q, 0.36, 0.72),
        p = [mix(von[0], nach[0], x), mix(von[1], nach[1], x), mix(von[2] + (zR + K + 0.12 - von[2]) * teil(q, 0.26, 0.5), nach[2], teil(q, 0.7, 0.9))]; // prettier-ignore
      o.visible = zeig;
      return { p, q, da: se >= a && q < 1 };
    };
    const f1 = lege(d.flasche, 4.6, 6.6, [0.12, 1.92, zR + LAGE], [0.03, C2[1] + 0.12, oben + 2 * LAGE + 0.0195]),
      f2 = lege(d.schwamm, 6.7, 8.6, [-0.1, 1.93, zR + LAGE], [0.0, C2[1] - 0.07, oben + 2 * LAGE]),
      kippt = 90 * teil(f1.q, 0.4, 0.7);
    Z.hin(d.flasche, ...f1.p, 90, 0, kippt);
    Z.hin(d.schwamm, ...f2.p, mix(0, 90, teil(f2.q, 0.3, 0.7)));
    // ---- the tape: up at his left end, across, down at the other ----
    const kl = clamp((zu - 3.4) / 3.0, 0, 1),
      GL = L + 0.09,
      ww = kl * GL,
      bm = clamp(ww - 0.045, 0, L);
    d.band[0].visible = ww > 0;
    d.band[1].visible = bm > 0;
    d.band[2].visible = ww > L + 0.045;
    Z.hin(d.band[0], L / 2 + LAGE, 0, K - 0.045);
    Z.hin(d.band[1], L / 2, 0, K + LAGE, 180);
    d.band[1].scale.x = max(0.001, bm);
    Z.hin(d.band[2], -L / 2 - LAGE, 0, K - 0.045);
    const RUHE = [0.16, 1.72, zR + LAGE],
      von = teil(zu, 2.8, 3.4),
      bis = teil(zu, 6.45, 7.3),
      frei = zu < 0 ? 1 : von < 1 ? 1 - von : bis,
      yb = C2[1] - L / 2 - 0.004 + clamp(ww - 0.045, 0, L + 0.004),
      steil = ww < 0.045 ? ww - 0.045 : ww > L + 0.045 ? L + 0.045 - ww : 0,
      kipp = 90 * (1 - teil(ww, 0.02, 0.07)) - 70 * teil(ww, L + 0.03, L + 0.09);
    Z.hin(d.abroller, mix(0, RUHE[0], frei), mix(yb, RUHE[1], frei), mix(zR + K + 2 * LAGE + steil, RUHE[2], frei) + 0.12 * sin(PI * frei), -90, 0, kipp * (1 - frei)); // prettier-ignore
    // ---- what he does ----
    if (s < 1.3) {
      ich.an = [cx, cy, cz];
      enden();
    } else if (s < 2.3) {
      for (const [k, i] of [['l', 0], ['r', 1]]) ich[k] = F(i, W * 0.32, 0, 0.008); // prettier-ignore
      ich.lh = { art: 'flach', n: FW(0, 0, 0, -1), f: hin(0.3, -1, 0) };
      ich.rh = { art: 'flach', n: FW(1, 0, 0, -1), f: hin(-0.3, -1, 0) };
    } else if (s < 3.45) {
      // the near one down with the right hand, the far one with the left
      ich.r = F(2, W * 0.3, -0.05, 0.008);
      ich.l = F(3, W * 0.3, -0.05, 0.008);
      ich.rh = { art: 'flach', n: FW(2, 0, 0, -1), f: hin(-0.2, -0.6, 0.3) };
      ich.lh = { art: 'flach', n: FW(3, 0, 0, -1), f: hin(0.2, -1, 0.2) };
    } else if (s < 5.35) {
      // a push, and it runs to the stop
      ich.y = S[1] - 0.16 * teil(s, 3.5, 4.8);
      const bei = max(cy, C2[1] - 0.42);
      if (s < 5.0) {
        ich.r = [0.04, bei + L / 2 + 0.012, zR + K * 0.45];
        ich.rh = { art: 'flach', n: [0, -1, 0], f: [-1, -0.1, 0.1] };
      }
      ich.an = [cx, cy, cz + K];
    } else if (s < d.kn + 0.7) Object.assign(ich, drueckt);
    else if (was === 'karton' || was === 'greift') {
      const j = teil(s, d.kn + 0.8, d.kn + 1.8);
      Object.assign(ich, { x: mix(drueckt.x, S[0], j), y: mix(drueckt.y, S[1] + 0.05, j), az: mix(180, 236, j), an: [o.p[0], o.p[1], o.p[2] - 0.05] }); // prettier-ignore
    } else if (was === 'set') {
      ich.y = S[1] + 0.05;
      if (se < 2.5) {
        // he pulls it back by the flap that stands, and folds that one down, too
        ich.y = S[1] - 0.14 * (teil(se, 0, 0.5) - teil(se, 0.8, 2.0));
        ich.r = F(1, W * 0.36, 0.05, 0);
        ich.rh = { art: 'kante', f: hin(0.1, -0.5, -1), n: hin(1, 0, -0.1) };
        ich.an = [cx, cy, cz + K];
      } else if (se < 4.55) {
        ich.y = mix(S[1] + 0.05, S[1] + 0.2, teil(bo, 0, 0.12) - teil(bo, 0.3, 0.7));
        ich.az = 270 + 42 * (teil(bo, 0, 0.12) - teil(bo, 0.3, 0.7));
        ich.an = bogen;
        if (bo > 0.02 && bo < 0.95) {
          // by two corners of the edge that is next to him
          const l2 = B.l / 2000 - 0.03,
            e = B.b / 2000 + 0.018;
          ich.l = ortVon(Z, d.bogen, l2, mix(0, e, by), 0.002);
          ich.r = ortVon(Z, d.bogen, -l2, mix(0, e, by), 0.002);
          ich.lh = ich.rh = { art: 'kante', f: [-1, 0, -0.35], n: [0, 0, -1] };
        }
      } else {
        const e = f1.da ? f1 : f2,
          a = teil(e.q, 0, 0.24) - teil(e.q, 0.4, 0.75);
        ich.y = S[1] + 0.04 + 0.2 * a;
        ich.az = 270 + 38 * a;
        ich.an = e.p;
        if (e.q < 0.95) {
          const c = cos(kippt * D2R),
            n = sin(kippt * D2R);
          ich.r = e === f1 ? ortVon(Z, d.flasche, 0, 0, 0.045) : [e.p[0], e.p[1], e.p[2] + 0.03];
          ich.rh = e === f1 ? { art: 'greif', r: 0.02, n: [0, -c, -n], f: [-1, 0.15, -0.15] } : { art: 'rund', r: 0.028, n: [0, 0, -1], f: [-1, 0.1, -0.35] }; // prettier-ignore
        }
        // the other hand rests on the near edge
        ich.l = an(L * 0.3, W / 2 - 0.002, K + 0.004);
        ich.lh = { art: 'kante', f: hin(-0.1, -0.5, -1), n: hin(0, -1, 0) };
      }
    } else if (was === 'zu') {
      ich.an = [cx, cy, cz + K];
      if (zu < 1.35) {
        for (const [k, i] of [['l', 0], ['r', 1]]) ich[k] = F(i, W * 0.34, 0, -WAND - 0.006); // prettier-ignore
        ich.lh = { art: 'flach', n: FW(0, 0, 0, 1), f: hin(0.25, -1, 0) };
        ich.rh = { art: 'flach', n: FW(1, 0, 0, 1), f: hin(-0.25, -1, 0) };
      } else if (zu < 2.8) {
        // the far one is pulled over, the near one pushed
        ich.l = F(3, W / 2 - 0.006, -L * 0.2, 0);
        ich.lh = { art: 'haken', n: hin(0, 0.6, -0.8), f: hin(0, -1, -0.45) };
        ich.r = F(2, W * 0.24, -L * 0.2, -WAND - 0.006);
        ich.rh = { art: 'flach', n: FW(2, 0, 0, 1), f: FW(2, 0, -1, 0.1) };
        if (zu > 2.35) ((ich.l = an(L * 0.2, 0.06, K + 0.008)), (ich.lh = { art: 'flach', f: hin(-0.3, -1, 0) }));
      } else {
        ich.y = S[1] + 0.12 * (frei > 0 ? teil(frei, 0.2, 1) : 0);
        ich.r = ortVon(Z, d.abroller, 0.08, 0, 0.075);
        ich.rh = { art: 'greif', r: 0.016, f: wegVon(Z, d.abroller, 0, 1, 0), n: wegVon(Z, d.abroller, -1, 0, 0) };
        if (zu < 6.9) ((ich.l = an(L * 0.12, W * 0.3, K + 0.008)), (ich.lh = { art: 'flach', f: hin(-0.5, -1, 0) }));
        ich.an = ich.r;
      }
    } else if (we < 4.0) enden();
    else {
      // back to the rollers: the next board is there already
      const j = teil(we, 4.3, 5.6);
      Object.assign(ich, { x: mix(Pa[0] - 0.56, S[0] + 0.04, j), y: mix(Pa[1], S[1] + 0.06, j), az: mix(90, 232, j), an: j > 0.2 ? [...o.p] : [...Pa, d.hoch + K] }); // prettier-ignore
    }
    return { leute: [ich, null], ton: { rpm: 0 } };
  },
  blick(Z, was, u) {
    const NAH = [[-1.5, 2.0, 1.85], [0.16, 0.92, 0.95], 46, 'platz'];
    if (was === 'greift') return u < 0.46 ? [[-2.0, 0.95, 1.65], [-0.72, -0.4, 1.0], 42, 'greift'] : [[-1.6, 1.3, 1.9], [0.02, 0.24, 0.96], 48, 'karton']; // prettier-ignore
    if (was === 'weg') return u < 0.16 ? NAH : u < 0.72 ? [[0.3, 3.1, 1.75], [0.96, 1.2, 1.0], 50, 'weg'] : [[-1.95, 2.2, 1.9], [0.2, 0.7, 0.98], 48, 'raum']; // prettier-ignore
    return NAH;
  },
});
// ---------------------------------------------------------------- the arm sands ----------------------------------------------------------------
const TELLER = 0.075, // half a disc
  KOPF = 0.14; // from the axle its head tilts about to the paper
// what it carries there: a fork, in it a spindle with a hood round its disc; the disc turns by itself (part 'teller', its zero in the axle)
function schleifkopf() {
  const N = FNETZ.neu(),
    G = ARM.greif,
    R = KOPF;
  N.teil('greif').stoff('metall');
  N.zyl('x', [0, 0, 0], 0.031, 0, 0.014, '#c3c7c9', { seg: 22 });
  N.quader(0.014, G - 0.075, -0.024, 0.024, -0.019, 0.019, '#9aa0a4', { f: 0.003 });
  N.quader(G - 0.075, G - 0.063, -0.063, 0.063, -0.024, 0.024, '#c3c7c9', { f: 0.002 });
  for (const s of [-1, 1]) N.quader(G - 0.064, G + 0.022, min(s * 0.051, s * 0.063), max(s * 0.051, s * 0.063), -0.024, 0.024, '#c3c7c9', { f: 0.002 }); // prettier-ignore
  N.stoff('lack');
  N.zyl('y', [G, 0, 0], 0.027, 0.063, 0.108, '#2b2f32', { seg: 18, f: 0.004 });
  N.teil('balken');
  N.zyl('y', [G, 0, 0], 0.014, -0.051, 0.051, '#8f9599', { seg: 14 });
  N.dreh('z', [G, 0, 0], [[0, 0.048], [0.034, 0.048], [0.041, 0.041], [0.041, -0.07], [0.03, -0.078], [0.03, -R + 0.045]], '#d6dadb', { seg: 26 }); // prettier-ignore
  N.dreh(
    'z',
    [G, 0, 0],
    [
      [0.0405, 0.03],
      [0.0418, 0.03],
      [0.0418, 0.022],
      [0.0405, 0.022],
    ],
    '#4f8791',
    { seg: 26 }
  );
  N.dreh('z', [G, 0, 0], [[0.03, -R + 0.05], [0.05, -R + 0.046], [0.079, -R + 0.03], [0.081, -R + 0.014], [0.0785, -R + 0.014]], '#3d4348', { seg: 30 }); // prettier-ignore
  // where the dust leaves the hood: a bend towards the hand
  N.rohr([[G - 0.05, 0.03, -R + 0.036], [G - 0.078, 0.036, -R + 0.05], [G - 0.088, 0.04, -R + 0.08], [G - 0.088, 0.044, -R + 0.105]], 0.019, '#2b2f32', { seg: 12 }); // prettier-ignore
  N.teil('teller');
  N.zyl('z', [0, 0, 0], TELLER, -R, -R + 0.002, '#b98a55', { seg: 36, f: 0 });
  N.zyl('z', [0, 0, 0], TELLER - 0.001, -R + 0.002, -R + 0.013, '#2c3134', { seg: 36, f: 0.002 });
  for (let i = 0; i < 6; i++) N.mit(FNETZ.um.z((i * PI) / 3), () => N.quader(TELLER - 0.003, TELLER + 0.0006, -0.006, 0.006, -R + 0.004, -R + 0.011, '#c9a13a', { f: 0 })); // prettier-ignore
  return N.fertig();
}
// a hose of n short rings along a smooth line through a few points (set anew in every picture, nothing is built)
function schlauch(Z, n, r) {
  const N = Z.neu();
  N.teil('s').stoff('lack');
  N.dreh('z', [0, 0, 0], [[r * 0.9, -0.5], [r * 1.06, -0.2], [r * 1.06, 0.2], [r * 0.9, 0.5]], '#4b5257', { seg: 10 }); // prettier-ignore
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 's'), n),
    a = new THREE.Vector3(),
    b = a.clone(),
    c = a.clone(),
    q = new THREE.Quaternion(),
    hoch = new THREE.Vector3(0, 1, 0),
    s = a.clone(),
    C = new THREE.CatmullRomCurve3([], false, 'centripetal');
  Z.dazu(V.G);
  V.zahl(n);
  return P => {
    while (C.points.length < P.length) C.points.push(new THREE.Vector3());
    P.forEach((p, i) => GGFKIT.ort(p[0], p[1], p[2], C.points[i]));
    C.getPoint(0, a);
    for (let i = 0; i < n; i++) {
      C.getPoint((i + 1) / n, b);
      const l = c.subVectors(b, a).length() || 1e-4;
      V.setz(i, s.addVectors(a, b).multiplyScalar(0.5), q.setFromUnitVectors(hoch, c.multiplyScalar(1 / l)), a.set(1, l * 1.12, 1)); // prettier-ignore
      a.copy(b);
    }
  };
}
// lanes to and fro over a face of l × b, side by side, round at their ends → { L (how long), ort(k) → [x, y] from its middle }
function bahnen(l, b) {
  const a = l / 2 - 0.035,
    e = b / 2 - 0.04,
    n = Math.ceil((2 * e) / 0.068) + 1,
    d = (2 * e) / (n - 1),
    g = 2 * (a - d / 2),
    bo = (PI * d) / 2,
    L = n * g + (n - 1) * bo;
  return {
    L,
    ort(k) {
      let s = clamp(k, 0, 1) * L;
      const i = min(n - 1, floor(s / (g + bo))),
        v = i % 2 ? -1 : 1,
        y = e - i * d;
      s -= i * (g + bo);
      if (s <= g || i === n - 1) return [v * (min(s, g) - g / 2), y];
      const w = ((s - g) / bo) * PI;
      return [v * (g / 2 + (d / 2) * sin(w)), y - (d / 2) * (1 - cos(w))];
    },
  };
}
const RAUM4 = [[-1.75, 2.1, 1.9], [0.6, 0.44, 0.98], 48, 'raum'];
GGFSTAT.zeichne('arm_schleif', {
  sperr: [
    [-0.2, 0.2, -0.82, -0.42],
    [-0.46, 0.46, -0.13, 0.45],
    [-1.0, -0.6, -1.0, -0.5],
    [0.5, 0.78, 1.0, 1.28],
  ],
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      Q = (d.Q = [0, -0.62]),
      C = (d.C = [0, 0.16]), // the board's middle
      zT = (d.zT = 0.84),
      zS = (d.zS = zT + 0.125); // the suckers' lips
    d.T = zeiten(Z, 'arm_schleif', 'arm');
    const A = (d.arm = arm(Z, Q[0], Q[1], 0, { spann: b, buegel: KOPF, werkzeug: schleifkopf() })),
      zl = (d.zelle = zelle(Z, [0.64, 1.14], -1.62, 1.62, -1.3, 0.95)),
      { N } = zl,
      c = '#33383c';
    // a table of steel, on it four suckers on their posts, a rail with the valve; under it the pump
    N.stoff('lack');
    for (const x of [-0.4, 0.4]) for (const y of [-0.08, 0.4]) N.quader(x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0, zT - 0.04, c, { f: 0.002 }); // prettier-ignore
    for (const y of [-0.08, 0.4]) N.quader(-0.38, 0.38, y - 0.016, y + 0.016, 0.2, 0.232, c);
    for (const x of [-0.4, 0.4]) N.quader(x - 0.016, x + 0.016, -0.06, 0.38, 0.2, 0.232, c);
    N.quader(-0.45, 0.45, -0.12, 0.44, zT - 0.04, zT, '#aeb3b6', { f: 0.003 });
    N.quader(-0.36, -0.02, 0.02, 0.32, 0.235, 0.25, '#c39a68');
    N.quader(-0.32, -0.06, 0.06, 0.28, 0.25, 0.45, '#2f5f63', { f: 0.01 });
    N.zyl('x', [0, 0.17, 0.36], 0.06, -0.06, 0.05, '#5b6368', { seg: 18, f: 0.004 });
    const [sx, sy] = [l * 0.24, b * 0.2];
    for (const x of [-sx, sx])
      for (const y of [C[1] - sy, C[1] + sy]) {
        N.stoff('metall');
        N.zyl('z', [x, y, 0], 0.03, zT, zT + 0.012, '#9aa0a4', { seg: 18 });
        N.zyl('z', [x, y, 0], 0.011, zT + 0.012, zS - 0.024, '#c3c7c9', { seg: 12 });
        N.stoff('matt');
        N.dreh(
          'z',
          [x, y, 0],
          [
            [0.014, zS - 0.026],
            [0.02, zS - 0.014],
            [0.032, zS],
            [0, zS],
          ],
          '#b0452c',
          { seg: 20 }
        );
        N.rohr([[x, y, zT + 0.03], [x * 0.9, y + 0.03, zT + 0.02], [x * 0.5, C[1] + 0.1, zT + 0.008], [0.1, 0.36, zT + 0.008], [0.3, 0.405, zT + 0.02]], 0.0045, '#3f7d86', { seg: 6 }); // prettier-ignore
      }
    N.stoff('lack');
    N.quader(0.28, 0.4, 0.385, 0.435, zT, zT + 0.04, '#9aa0a4', { f: 0.003 });
    N.stoff('matt');
    N.rohr([[0.34, 0.39, zT + 0.01], [0.3, 0.34, zT - 0.1], [0.12, 0.2, 0.6], [0.0, 0.17, 0.42]], 0.007, '#3f7d86', { seg: 8 }); // prettier-ignore
    // what the dust goes into
    N.stoff('lack');
    N.quader(-0.98, -0.62, -0.98, -0.52, 0.07, 0.42, '#3d4348', { f: 0.012 });
    N.quader(-0.97, -0.63, -0.97, -0.53, 0.42, 0.6, '#c9ccca', { f: 0.02 });
    N.quader(-0.9, -0.7, -0.5205, -0.516, 0.46, 0.54, '#23272a', { f: 0 });
    N.stoff('matt');
    for (const x of [-0.93, -0.67]) for (const y of [-0.93, -0.57]) N.zyl('x', [0, y, 0.045], 0.045, x - 0.014, x + 0.014, '#23272a', { seg: 16, f: 0.004 }); // prettier-ignore
    N.zyl('y', [-0.8, 0, 0.32], 0.03, -0.52, -0.49, '#23272a', { seg: 16 });
    fest(Z, [[N.fertig(), 'fest'], [A.N, 'fest', ...Q]]); // prettier-ignore
    // the valve's lever: its zero on the block, it points to his left when it is shut
    const O = Z.neu();
    O.teil('hebel').stoff('lack');
    O.zyl('z', [0, 0, 0], 0.012, 0, 0.016, '#c3c7c9', { seg: 14 });
    O.quader(-0.008, 0.07, -0.007, 0.007, 0.012, 0.022, '#b3261e', { f: 0.002 });
    // pencil on the wood
    O.teil('strich').stoff('matt');
    O.quader(-0.5, 0.5, -0.0009, 0.0009, -0.0004, 0.0012, '#3b3a3c', { f: 0 });
    const F = O.fertig(),
      [[g]] = GGFKIT.ausNetz(F, 'strich'),
      m = FSTOFF.mat('matt').clone();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    d.hebel = Z.dazu(Z.netz(F, 'hebel'), 0.34, 0.41, zT + 0.04);
    d.eins = Z.dazu(Z.brett('fein'));
    // lanes, and when the disc comes over each bit of pencil: what goes last stands first
    const V = (d.V = bahnen(l, b)),
      W = Array.from({ length: 201 }, (_, i) => V.ort(i / 200)),
      S = [];
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 44; i++) {
        const f = k => [mix(-l / 2 + 0.03, l / 2 - 0.03, k / 44), (j - 1.5) * b * 0.23 + 0.11 * b * sin(k * 0.5 + j * 2)], // prettier-ignore
          [p, q] = [f(i), f(i + 1)],
          x = (p[0] + q[0]) / 2,
          y = (p[1] + q[1]) / 2;
        let k = 0;
        while (k < 200 && (W[k][0] - x) ** 2 + (W[k][1] - y) ** 2 > (TELLER - 0.012) ** 2) k++;
        S.push({ x, y, k: k / 200, w: atan2(q[1] - p[1], q[0] - p[0]), l: hypot(q[0] - p[0], q[1] - p[1]) + 0.001 });
      }
    S.sort((p, q) => q.k - p.k);
    const e = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      hoch = new THREE.Vector3(0, 1, 0);
    d.strich = [1, -1].map(s => {
      const T = GGFKIT.viele([[g, m]], S.length),
        G = gruppe();
      S.forEach((p, i) => T.setz(i, GGFKIT.ort(p.x, p.y, h / 2, e), q.setFromAxisAngle(hoch, p.w), v.set(p.l, 1, 1))); // prettier-ignore
      T.G.children.forEach(o => (o.castShadow = false));
      G.add(T.G);
      if (s < 0) G.rotation.x = PI; // (what lies below: seen when it is turned over)
      d.eins.add(G);
      return k => T.zahl(k >= 1 ? 0 : S.findIndex(p => p.k <= k) < 0 ? S.length : S.findIndex(p => p.k <= k));
    });
    d.schlauch = schlauch(Z, 46, 0.018);
    d.staub = Z.fahne({ n: 40, farbe: '#d9bd92', mass: [0.0022, 0.002, 0.0015], leben: 0.55, g: 2.5, streu: 0.5, weit: 0.03 }); // prettier-ignore
    Z.dazu(d.staub.G);
    d.frei = () => m.dispose();
    // ---- the way of the hand ----
    const T = d.T,
      z0 = zS + h, // the face
      zm = zS + h / 2,
      ruhe = { p: [Q[0] + 0.55, Q[1] + 0.12, 1.2], r: 78 },
      f = (k, z) => ({ p: [C[0] + V.ort(k)[0], C[1] + V.ort(k)[1], z], r: 0 }),
      hinten = (x, w = 0) => ({ p: [C[0] + x, C[1] - b / 2 - w, zm], r: 0, kipp: 90 }),
      seite = (v, y, w = 0) => ({ p: [C[0] + v * (l / 2 + w), C[1] + y, zm], r: -90 * v, kipp: 90 }),
      s1 = T.start + 1.7,
      k0 = T.kanten,
      weit = 0.035,
      ax = l / 2 - 0.05,
      ay = b / 2 - 0.045;
    d.kn = T.start + 1.4;
    d.an = s1 + 1.2; // the disc turns
    d.F1 = [T.flaeche + 0.35, T.kanten - 0.35];
    d.aus = T.wendet - 0.4;
    d.kn2 = T.zweite + 1.1;
    d.F2 = [T.zweite + 3.7, T.zweite + 8.5];
    d.weg = bahn(
      Q,
      [
        [0, ruhe],
        [s1, ruhe, 'l'],
        [T.flaeche - 0.2, f(0, z0 + 0.05), 'b', { hoch: 1.22 }],
        [d.F1[0], f(0, z0), 'l'],
        [d.F1[1], f(1, z0), 'l'], // (there it goes along the lanes)
        [k0, f(1, z0 + 0.05), 'l'],
        [k0 + 1.2, hinten(ax, weit), 'b', { hoch: zm + 0.2, rund: 0.1, ein: 0, kipp: [0.05, 0.8] }],
        [k0 + 1.4, hinten(ax), 'l'],
        [k0 + 2.9, hinten(-ax), 'l'],
        [k0 + 3.1, hinten(-ax, weit), 'l'],
        [k0 + 4.4, seite(-1, -ay, weit), 'b', { hoch: zm + 0.16, rund: 0.1, ein: 0 }],
        [k0 + 4.55, seite(-1, -ay), 'l'],
        [k0 + 5.35, seite(-1, ay), 'l'],
        [k0 + 5.5, seite(-1, ay, weit), 'l'],
        [k0 + 7.1, seite(1, ay, weit), 'b', { hoch: zm + 0.2, rund: 0.1, ein: 0 }],
        [k0 + 7.25, seite(1, ay), 'l'],
        [k0 + 8.05, seite(1, -ay), 'l'],
        [k0 + 8.2, seite(1, -ay, weit), 'l'],
        [T.wendet + 1.1, ruhe, 'b', { hoch: 1.2, ein: 0, kipp: [0.3, 1] }],
        [d.kn2 + 0.3, ruhe, 'l'],
        [d.F2[0] - 0.35, f(0, z0 + 0.05), 'b', { hoch: 1.22 }],
        [d.F2[0], f(0, z0), 'l'],
        [d.F2[1], f(1, z0), 'l'],
        [d.F2[1] + 0.4, f(1, z0 + 0.08), 'l'],
      ],
      KOPF
    );
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { T, C, Q, zS, zT, V, arm: A } = d,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      s = T[was] + t,
      z0 = zS + h;
    // ---- the arm: over the face it goes along its lanes ----
    const bahnk = F => lauf((s - F[0]) / (F[1] - F[0]), 0.06),
      auf = F => s > F[0] && s < F[1],
      o = d.weg(s),
      k1 = bahnk(d.F1),
      k2 = bahnk(d.F2);
    if (auf(d.F1) || auf(d.F2)) {
      const [x, y] = V.ort(auf(d.F1) ? k1 : k2);
      o.p = [C[0] + x, C[1] + y, z0];
      o.r = 0;
    }
    const dreht = teil(s, d.an, d.an + 0.8) * (1 - teil(s, d.aus, d.aus + 1)) + teil(s, d.kn2 + 0.5, d.kn2 + 1.3) * (1 - teil(s, d.F2[1] + 0.3, d.F2[1] + 1)); // prettier-ignore
    A.dreht = dreht > 0 ? s * 23 : 0; // (as fast as the eye still takes it for a disc that turns)
    A.fuehre(o.p, o.r, 0, 0, o.kipp);
    d.hat = false;
    // the hose: from the hood along forearm and upper arm to the box on the floor
    const ort = (M, x, y, z) => [Q[0] + M[0] * x + M[1] * y + M[2] * z + M[9], Q[1] + M[3] * x + M[4] * y + M[5] * z + M[10], M[6] * x + M[7] * y + M[8] * z + M[11]], // prettier-ignore
      { P } = A,
      G = ARM.greif;
    d.schlauch([
      ort(P.balken, G - 0.088, 0.044, 0.1 - KOPF),
      ort(P.greif, G - 0.12, 0.062, 0.05),
      ort(P.unter, ARM.b - 0.03, -0.02, 0.085),
      ort(P.unter, ARM.b * 0.5, -0.03, 0.07),
      ort(P.unter, 0.02, -0.1, 0.1),
      ort(P.ober, ARM.a * 0.75, 0.03, 0.075),
      ort(P.ober, ARM.a * 0.25, 0.04, 0.09),
      ort(P.dreh, -0.12, 0.06, 0.12),
      [Q[0] - 0.24, Q[1] - 0.05, 0.62],
      [Q[0] - 0.5, Q[1] + 0.17, 0.2],
      [-0.8, -0.36, 0.26],
      [-0.8, -0.49, 0.32],
    ]);
    const schleift = auf(d.F1) || auf(d.F2) || (o.kipp > 89 && s > T.kanten + 1.4 && s < T.kanten + 8.1);
    d.staub.stelle(t, [o.p[0], o.p[1], o.p[2] + 0.004], [0, 0, 0.15], schleift ? 0.55 : 0);
    // ---- the board: laid on, turned over ----
    const w = s - T.wendet,
      liegt = teil(s, 1.2, 2.5),
      hoch = teil(w, 2.1, 2.8) - teil(w, 4.0, 4.7),
      um = teil(w, 2.6, 4.2),
      by = mix(0.5, C[1], teil(s, 0.6, 1.9)) + 0.08 * hoch,
      bz = zS + h / 2 + 0.0004 + 0.16 * (1 - liegt) + (b / 2 + 0.05) * hoch;
    Z.hin(d.eins, C[0], by, bz, 0, 180 * um);
    d.strich[0](s < d.F1[0] ? 0 : k1);
    d.strich[1](s < d.F2[0] ? 0 : k2);
    // ---- he lays it on, turns the valve, presses, looks on, comes back and turns it over ----
    const zu = teil(s, 3.5, 3.9) * (1 - teil(w, 1.45, 1.8)) + teil(w, 4.95, 5.3),
      vz = [0.34, 0.41, zT + 0.04 + 0.022],
      hw = (90 * zu + 180) * D2R; // the lever: along the block, or across to him
    Z.hin(d.hebel, 0.34, 0.41, zT + 0.04, -90 * zu + 180);
    const griff = [vz[0] + 0.05 * cos(hw), vz[1] - 0.05 * sin(hw), vz[2] + 0.004],
      da = [0.06, 0.78],
      ich = { x: da[0], y: da[1], az: 180, an: [C[0], by, bz] },
      halte = () => {
        for (const [k, v] of [['l', 1], ['r', -1]]) {
          ich[k] = [C[0] + v * (l / 2 + 0.01), by + 0.01, bz];
          ich[k + 'h'] = { art: 'flach', n: [-v, -0.12, 0], f: [0.12 * v, -1, -0.2 + 1.1 * sin(PI * um)] };
        } // prettier-ignore
      },
      hebel = () => {
        ich.l = griff;
        ich.lh = { art: 'greif', r: 0.01, f: [-0.5, -1, -0.5], n: [0, -0.2, -1] };
        ich.an = griff;
      },
      drueckt = d.zelle.stelle(s < T.wendet ? s : s - d.kn2 + d.kn, d.kn),
      los = T.legt + 4.5;
    if (s < T.wendet && s > d.aus) d.zelle.stelle(0, 1); // (it is done: the lamp goes out)
    if (s < 2.9) halte();
    else if (s < 4.3) hebel();
    if (s >= los) {
      const k = teil(s, los, los + 2.0),
        j = teil(s, d.kn + 0.9, d.kn + 1.9);
      if (k < 0.97) Object.assign(ich, Z.weg([da, [0.22, 1.0], [0.3, 1.5], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.75) Object.assign(ich, drueckt);
      else Object.assign(ich, { x: mix(drueckt.x, 0.98, j), y: mix(drueckt.y, 1.34, j), az: mix(180, 220, j), an: [...o.p] }); // prettier-ignore
    }
    if (w > 0.3) {
      // the arm stands still at its place: he goes in
      const k = teil(w, 0.3, 1.5);
      delete ich.r;
      delete ich.rh;
      Object.assign(ich, Z.weg([[0.98, 1.34], [0.75, 1.62], [0.25, 1.5], [0.15, 1.05], da], k), { an: [C[0], C[1], zS] }); // prettier-ignore
      if (k > 0.95) ich.az = 180;
      if (w > 1.25 && w < 2.0) hebel();
      else if (w >= 2.0 && w < 4.75) halte();
      else if (w >= 4.75 && w < 5.4) hebel();
      if (w >= 5.35) {
        // … and out again, before he presses a second time
        const m = teil(w, 5.35, 7.2),
          j = teil(s, d.kn2 + 0.9, d.kn2 + 1.9);
        delete ich.l;
        delete ich.lh;
        if (m < 0.97) Object.assign(ich, Z.weg([da, [0.22, 1.0], [0.3, 1.5], [drueckt.x, drueckt.y]], m), { an: drueckt.an }); // prettier-ignore
        else if (s < d.kn2 + 0.75) Object.assign(ich, drueckt);
        else Object.assign(ich, { x: mix(drueckt.x, 0.98, j), y: mix(drueckt.y, 1.34, j), az: mix(180, 220, j), an: [...o.p] }); // prettier-ignore
      }
    }
    return { leute: [ich, null], ton: { rpm: dreht > 0.05 ? 9000 * dreht : 0, last: schleift ? 0.5 : 0, schneiden: 1, sauger: dreht > 0.05 } }; // prettier-ignore
  },
  blick(Z, was, u) {
    if (was === 'legt') return [[-1.1, -0.95, 1.8], [0.08, 0.36, 1.05], 46, 'legt'];
    if (was === 'start') return u < 0.5 ? [[-0.65, 2.5, 1.68], [0.5, 1.2, 1.08], 46, 'knopf'] : RAUM4;
    if (was === 'flaeche') return u < 0.72 ? [[-0.85, 1.12, 1.62], [0.04, 0.1, 1.0], 42, 'nah'] : RAUM4;
    if (was === 'kanten') return [[-1.2, 1.0, 1.62], [0.02, 0.06, 1.0], 44, 'kante'];
    if (was === 'wendet') return u < 0.2 ? RAUM4 : [[-1.15, -1.0, 1.8], [0.08, 0.34, 1.05], 46, 'wendet'];
    return u < 0.38 ? RAUM4 : [[-0.85, 1.12, 1.62], [0.04, 0.1, 1.0], 42, 'nah'];
  },
});
export const GGFSARM = { arm, bahn };
