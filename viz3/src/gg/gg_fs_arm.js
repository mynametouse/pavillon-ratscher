// V39: the arm at work, a person beside it (scenes of fert/fert_st_arm.js) – see gg/gg_fertigung_station.js
// V42: all of them play in one and the same cell (gg/gg_fertigung_zelle.js) – one arm, its head changed by hand, one device docked before it. Each scene moves only its part.
// Everything of a scene hangs on one second s, counted from its own first step: so each step begins as the one before has ended.
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFZELLE } from './gg_fertigung_zelle.js';
const { teil, mix, clamp } = GGFKIT,
  { sin, cos, atan2, hypot, min, max, abs, floor, PI } = Math,
  D2R = PI / 180,
  { M, AB, DOCK, WAGEN_Z, TI, PLATTE, BY, TIEF, TELLER, KOPF, ortVon, wegVon, lauf, gruppe } = GGFZELLE,
  { BADW } = FZELLE;
const AUF = 0.012, // so far the legs open round a board
  SEITEN = [['l', 1], ['r', -1]], // his left hand, his right one, and to which side of the way he looks they are
  LASCHEN = [['l', 0], ['r', 1]]; // prettier-ignore
// eases through a few values: L = [[second, value] …]
const stufen = (s, L) => {
  let i = 1;
  while (i < L.length - 1 && s > L[i][0]) i++;
  return mix(L[i - 1][1], L[i][1], teil(s, L[i - 1][0], L[i][0]));
};
// what stands on the floor (for the check on the workbench): column, lift, stand, post, trolley, the devices at the edge – and what is docked
const sperr = r => [
  [-0.2, 0.2, -0.62, -0.22],
  [-1.21, -0.51, -0.68, -0.16],
  [-0.99, -0.71, -0.04, 0.62],
  [0.82, 1.08, 0.54, 0.78],
  [-2.76, -1.74, 1.05, 1.55],
  [-2.86, -2.12, -1.33, 0.93],
  r,
];
const RAUM = [[-1.95, 2.2, 1.95], [0.2, 0.32, 0.98], 48, 'raum'];
// the shots all of them share: a head is changed, a device docked (the second shot begins where the time in between is left out) …
const WECHSEL = [[-0.86, 0.36, 1.74], [0.6, 0.88, 1.14], 47, 'wechsel'],
  HERAUS = [[-1.5, 0.04, 1.84], [-0.05, 0.95, 0.9], 56, 'heraus'],
  HERAN = [[0.95, -0.24, 1.86], [-0.3, 1.05, 0.86], 56, 'heran'],
  vorher = (was, t) => (was === 'greifer' ? WECHSEL : was === 'andocken' ? (t < 3 ? HERAUS : HERAN) : null),
  // … he takes the boards from the trolley, fills the lift, presses, the arm takes the uppermost one
  STAPEL = [[-1.28, 0.16, 1.8], [-2.02, 1.6, 1.0], 50, 'stapel'],
  LEGT = [[-0.12, 2.25, 1.86], [-1.42, 0.52, 0.92], 50, 'legt'],
  REGAL = [[-1.95, 0.0, 1.86], [-1.5, 1.28, 0.98], 54, 'regal'],
  KNOPF = [[-0.5, 2.15, 1.72], [0.85, 0.95, 1.18], 46, 'knopf'],
  DECKEL = [[-1.3, 0.3, 1.78], [0.12, 0.68, 1.08], 46, 'deckel'],
  HOLT = [[-1.95, 0.72, 1.7], [-0.72, -0.35, 0.98], 42, 'greift'],
  // (these two look at the trolley, wherever that stands: they were set up for [−2.25, 1.3])
  mit = (Z, [[x, y, z], [a, b, c], w, n], k = 1) => {
    const [dx, dy] = [k * (Z.d.C.wagen[0] + 2.25), k * (Z.d.C.wagen[1] - 1.3)];
    return [[x + dx, y + dy, z], [a + dx, b + dy, c], w, n];
  },
  // (on his way from the dock or the post the last shot goes on)
  holtBlick = (Z, t, A, bis, E) => ((s, C) => (s < -0.8 ? (C.kam ? HERAN : WECHSEL) : s < bis ? mit(Z, A) : E))(t - Z.d.C.spaet, Z.d.C); // prettier-ignore
// ---------------------------------------------------------------- what he does in more than one of them ----------------------------------------------------------------
// The last three boards from the trolley, round into the lane, onto the lift: from there he fills it, outside the yellow line. → { ich, tief: how far the lift is under its place }
const LANE = [-1.5, M[1]],
  FERTIG = 4.75, // then he has let go of them
  umWagen = ([x, y]) => [[x + 0.2, y + 0.52], [x + 0.67, y + 0.5]]; // prettier-ignore
function laedt(Z, s, weg = 0, hebt = 0) {
  const { mag, wagen } = Z.d.C,
    b = Z.B.b / 1000,
    w = Z.weg([...umWagen(wagen), [-1.4, 1.35], [-1.42, 0.8], LANE], teil(s, 0.75, 3.15)),
    a = stufen(s, [[0.7, 180], [1.2, 128], [1.8, 172], [2.95, 183], [3.7, 90]]), // prettier-ignore
    vor = mix(0.52, 0.64, teil(s, 3.2, 3.8)),
    ende = Z.d.C.T.ende,
    // (at last it is let down again, ready for the next ones)
    tief = TIEF * (1 - teil(s, 4.8, 5.7) + teil(s, ende - 0.9, ende - 0.1)) - hebt,
    z = stufen(s, [[0.15, WAGEN_Z + 1.5 * mag.je], [0.85, 1.1], [3.5, 1.1], [4.3, mag.mitte(tief)]]), // prettier-ignore
    [f, g] = [sin(a * D2R), cos(a * D2R)], // the way he looks
    c = [w.x + vor * f, w.y + vor * g, z],
    ich = { x: w.x, y: w.y, az: a, an: c };
  if (s < 4.45)
    for (const [k, v] of SEITEN) {
      // (his palms at both long sides, the length of the boards points away from him)
      ich[k] = [c[0] - v * g * (b / 2 + 0.006) - 0.05 * f, c[1] + v * f * (b / 2 + 0.006) - 0.05 * g, z - 0.012];
      ich[k + 'h'] = { art: 'flach', n: [v * g, -v * f, 0], f: [f, g, -0.25] };
    }
  mag.stelle(tief, s < 4.35 ? [...c, a - 90] : null, weg);
  return ich;
}
// from the dock, or from the post, where he was busy before the scene began, to its first place (s below 0)
function kommt(Z, s, P) {
  const { C } = Z.d;
  return Z.weg([C.kam ? [-0.12, 1.13] : [0.54, 1.12], ...P], teil(s, -C.spaet + 0.1, -0.1));
}
// he looks on, where nothing can touch him
const schaut = (o, x, y, az) => ({ x, y, az, an: [o.p[0], o.p[1], o.p[2] - 0.05] });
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
// ---------------------------------------------------------------- the laser is served ----------------------------------------------------------------
GGFSTAT.zeichne('arm_laser', {
  sperr: sperr([-0.37, 0.4, -0.09, 0.71]),
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      C = (d.C = GGFZELLE.baue(Z, 'arm_laser', { boards: 'oel' })),
      { T, mag, ruhe } = C,
      zL = (d.zL = 0.78 + 0.0355); // the laser's honeycomb
    C.fest();
    d.eins = Z.dazu(Z.brett('oel')); // the one that goes all the way
    d.zeichen = gravur(Z, l / 2 - 0.09, b / 2 - 0.072, h);
    d.eins.add(d.zeichen.G);
    d.rauch = Z.fahne({ n: 26, farbe: '#b9bcbd', mass: [0.011], leben: 1.1, g: -0.12, streu: 0.05, wachs: 1.5, deck: 0.3 }); // prettier-ignore
    Z.dazu(d.rauch.G);
    d.frei = () => d.zeichen.M.dispose();
    // ---- the way of the hand ----
    const m = (z, auf = 0) => ({ p: [...M, z], r: 0, auf }),
      q = (z, auf = 0) => ({ p: [...DOCK, z], r: 90, auf }),
      w = (z, auf = 0) => ({ p: [AB.x, AB.flach, z], r: 0, auf }),
      zA = zL + h / 2,
      zS = AB.z + h / 2;
    d.kn = T.start + 2.9; // the button is pressed
    const s1 = d.kn + 0.4,
      s2 = T.stapel + 0.6;
    d.nimmt = s1 + 2.6;
    d.laesst = d.nimmt + 3.7;
    d.nimmt2 = s2 + 2.3;
    d.laesst2 = d.nimmt2 + 3.1;
    d.weg = C.bahn([
      [0, ruhe],
      [s1, ruhe, 'l'],
      [s1 + 1.5, m(1.12, AUF), 'b'],
      [s1 + 2.3, m(mag.oben, AUF), 'l'],
      [d.nimmt, m(mag.oben), 'l'],
      [d.nimmt + 0.15, m(mag.oben), 'l'],
      [d.laesst - 0.1, q(zA), 'b', { hoch: 1.26 }],
      [d.laesst, q(zA), 'l'],
      [d.laesst + 0.3, q(zA, AUF), 'l'],
      [d.laesst + 2.0, ruhe, 'b', { hoch: 1.27 }],
      [s2, ruhe, 'l'],
      [s2 + 1.95, q(zA, AUF), 'b', { hoch: 1.27 }],
      [d.nimmt2, q(zA), 'l'],
      [d.nimmt2 + 0.15, q(zA), 'l'],
      [d.laesst2 - 0.1, w(zS), 'b', { hoch: 1.26 }],
      [d.laesst2, w(zS), 'l'],
      [d.laesst2 + 0.3, w(zS, AUF), 'l'],
      [d.laesst2 + 2.0, ruhe, 'b', { hoch: 1.27 }],
    ]);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { C, zL } = d,
      { T, laser: La } = C,
      h = Z.B.h / 1000,
      s = C.uhr(was, t);
    // ---- the arm ----
    const o = d.weg(s),
      g = C.fuehre(o);
    // ---- the lid, the gantry, the beam ----
    const zu = teil(s, T.brennt + 0.1, T.brennt + 1.2),
      wieder = teil(s, d.laesst2 - 1.2, d.laesst2),
      offen = teil(s, d.kn + 0.4, d.kn + 2.0) * (1 - zu) + teil(s, T.stapel, T.stapel + 1.2) * (1 - wieder);
    La.auf(92 * offen);
    const br = clamp((s - T.brennt - 1.7) / (T.stapel - T.brennt - 2.1), 0, 1),
      brennt = br > 0 && br < 1,
      hin = teil(s, T.brennt + 1.0, T.brennt + 1.7) * (1 - teil(s, T.stapel - 0.4, T.stapel + 0.2)),
      // (the board lies the other way round in the laser's own frame)
      [zx, zy] = d.zeichen.ort(br, t),
      bx = mix(0.3, -zx, hin),
      by = mix(-0.2, -zy, hin);
    Z.hin(La.bruecke, bx + 0.031, 0, 0);
    Z.hin(La.kopf, bx, by, 0);
    La.strahl.visible = brennt;
    Z.hin(La.strahl, bx, by, 0.78 + 0.078);
    La.strahl.scale.y = 0.78 + 0.078 - zL - h;
    d.rauch.stelle(t, [DOCK[0] - by, DOCK[1] + bx, zL + h + 0.012], [0.16, 0.02, 0.07], brennt ? min(1, br * 12) : 0);
    // ---- he fills the lift; it goes on by one board when that is taken ----
    const hebt = C.mag.je * (teil(s, d.nimmt + 1.8, d.nimmt + 2.8) - teil(s, T.ende - 0.9, T.ende - 0.1)),
      ich = laedt(Z, s, s >= d.nimmt ? 1 : 0, hebt);
    // ---- the uppermost one: in the yoke, in the laser, on the stand ----
    d.eins.visible = s >= d.nimmt;
    d.hat = (s >= d.nimmt && s < d.laesst) || (s >= d.nimmt2 && s < d.laesst2);
    Z.hin(d.eins, ...(d.hat ? g : s < d.nimmt2 ? [...DOCK, zL + h / 2, 90, 0, 0] : [AB.x, AB.flach, AB.z + h / 2, 0, 0, 0])); // prettier-ignore
    d.zeichen.stelle(s < T.stapel ? br : 1);
    // ---- to the post, he presses, steps aside behind the line, at last he looks at it ----
    const drueckt = C.druck(s, d.kn);
    C.lampe(s, d.kn, T.ende - 0.4);
    if (s < 0) Object.assign(ich, kommt(Z, s, [[-0.6, 1.62], ...umWagen(C.wagen).reverse()]), { l: null, r: null, an: null }); // prettier-ignore
    if (s >= FERTIG) {
      const k = teil(s, FERTIG, FERTIG + 2.9),
        j = teil(s, d.kn + 0.8, d.kn + 1.8),
        n = teil(s, d.laesst2 + 0.2, d.laesst2 + 1.9);
      if (k < 0.98)
        Object.assign(ich, Z.weg([LANE, [-1.42, 0.8], [-1.12, 1.3], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.7) Object.assign(ich, drueckt);
      else Object.assign(ich, schaut(o, mix(drueckt.x, 0.5, j), mix(drueckt.y, 1.52, j), mix(180, 208, j)));
      if (n > 0)
        Object.assign(
          ich,
          Z.weg(
            [
              [0.5, 1.52],
              [-0.4, 1.5],
              [-0.82, 1.24],
            ],
            n
          ),
          { an: [AB.x, AB.flach, AB.z] }
        );
      if (n > 0.9) ich.az = 182;
    }
    return C.vorher(was, t) || { leute: [ich, null], ton: { rpm: 0, sauger: s > d.kn && s < T.stapel + 1 } };
  },
  blick(Z, was, u, t) {
    const V = vorher(was, t);
    if (V) return V;
    if (was === 'legt') return holtBlick(Z, t, STAPEL, 1.7, LEGT);
    if (was === 'start') return u < 0.24 ? LEGT : u < 0.74 ? KNOPF : RAUM;
    if (was === 'holt') return u < 0.4 ? HOLT : RAUM;
    if (was === 'brennt') return u < 0.2 ? RAUM : [[-0.62, 0.98, 1.46], [0.04, 0.27, 0.86], 38, 'strahl'];
    return u < 0.36 ? RAUM : [[-1.75, 1.35, 1.6], [-0.5, 0.12, 0.88], 44, 'ablage'];
  },
});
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
// ---------------------------------------------------------------- the arm at the bath of oil ----------------------------------------------------------------
GGFSTAT.zeichne('arm_tauch', {
  sperr: sperr([-0.33, 0.33, 0.17, 0.7]),
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      C = (d.C = GGFZELLE.baue(Z, 'arm_tauch', { boards: 'fein' })),
      {
        T,
        mag,
        ruhe,
        wagen: [wx, wy],
      } = C,
      Tf = (d.Tf = [DOCK[0], DOCK[1] + BY]), // the middle of the tub
      steht = (d.steht = AB.z + b / 2 + 0.001); // the middle of a board that stands on its edge
    C.fest();
    // round pegs plugged into the rails of the trolley: there they dry
    const N = Z.neu();
    N.teil('fest').stoff('matt');
    for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) N.zyl('z', [(i - 5) * 0.076, s * 0.11, 0], 0.006, 0, 0.13, '#d8bd8f', { seg: 6 }); // prettier-ignore
    d.staebe = Z.dazu(Z.netz(N.fertig()), wx, wy, WAGEN_Z);
    d.staebe.userData.lose = true;
    d.platz = i => wx + (i - 4.5) * 0.076; // (between two of them)
    d.eins = Z.dazu(Z.brett('fein'));
    // two that have dripped off already, some more on the trolley
    d.zwei = [Z.dazu(Z.brett('oel')), Z.dazu(Z.brett('oel'))];
    d.V = Z.bretter(3, 'oel');
    Z.dazu(d.V.G);
    d.V.zahl(3);
    for (let i = 0; i < 3; i++) d.V.setz(i, d.platz(i + 4), wy, WAGEN_Z + b / 2 + 0.001, 90, 86);
    // the cloth
    N.teil('tuch');
    N.dreh('z', [0, 0, 0], [[0.052, 0.002], [0.058, 0.01], [0.046, 0.022], [0.02, 0.03], [0, 0.028]], '#b9a27a', { seg: 14, weich: true }); // prettier-ignore
    d.tuch = Z.dazu(Z.netz(N.fertig(), 'tuch'));
    d.tuch.userData.lose = true;
    d.nass = oel(Z, 26, 16);
    d.blasen = blasen(Z, 34);
    // ---- the way of the hand ----
    const m = (z, auf = 0) => ({ p: [...M, z], r: 0, auf }),
      q = (z, roll = 0) => ({ p: [...Tf, z], r: 0, roll }),
      w = (z, auf = 0, roll = -90) => ({ p: [AB.x, AB.rechen(1), z], r: 0, roll, auf });
    d.kn = T.start + 0.7;
    const s1 = d.kn + 0.5;
    d.nimmt = s1 + 2.6;
    d.unten = T.taucht + 1.9;
    d.hebt = T.taucht + 4.9;
    d.laesst = T.wagen + 3.6;
    d.zO = 0.752; // the board's middle under the oil
    d.weg = C.bahn([
      [0, ruhe],
      [s1, ruhe, 'l'],
      [s1 + 1.5, m(1.12, AUF), 'b'],
      [s1 + 2.3, m(mag.oben, AUF), 'l'],
      [d.nimmt, m(mag.oben), 'l'],
      [d.nimmt + 0.15, m(mag.oben), 'l'],
      [T.taucht - 0.7, q(1.14, -24), 'b', { hoch: 1.2, roll: [0.45, 0.95] }],
      [T.taucht - 0.3, q(1.14, -24), 'l'],
      [d.unten, q(d.zO), 'l', { roll: [0.5, 1] }],
      [d.hebt, q(d.zO), 'l'],
      [d.hebt + 2.1, q(1.16, -72), 'l', { roll: [0.35, 1] }],
      [T.wagen + 0.1, q(1.16, -84), 'l'],
      [T.wagen + 2.3, w(1.16), 'b', { hoch: 1.17, ein: 0.04 }],
      [d.laesst - 0.25, w(steht), 'l'],
      [d.laesst, w(steht, AUF), 'l'],
      [d.laesst + 1.0, w(1.16, AUF), 'l'],
      [d.laesst + 2.9, ruhe, 'b', { hoch: 1.27, roll: [0.2, 0.9] }],
    ]);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { C, Tf, zwei } = d,
      { T, bad } = C,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      s = C.uhr(was, t);
    // ---- the arm: under the oil it rocks the board a little ----
    const o = d.weg(s),
      wiegt = teil(s, d.unten, d.unten + 0.5) * (1 - teil(s, d.hebt - 0.5, d.hebt));
    o.roll += 5 * sin((s - d.unten) * 2.6) * wiegt;
    const g = C.fuehre(o);
    // ---- the bath: the oil gives way to the board ----
    const drin = s > T.taucht - 0.6 && s < d.hebt + 2.2 ? 1 - teil(o.p[2], d.zO + 0.02, d.zO + 0.17) : 0,
      pegel = 0.8 + ((l * b * h) / 0.248) * drin;
    bad.oel.scale.y = pegel - BADW.boden - 0.002;
    d.blasen(s, teil(s, d.unten - 0.9, d.unten - 0.2) * (1 - 0.85 * teil(s, d.unten + 0.4, d.hebt)) * (s < d.hebt ? 1 : 0), (p, q) => [Tf[0] + (p - 0.5) * l * 0.96, Tf[1] + (q - 0.5) * b * 0.96, pegel]); // prettier-ignore
    // ---- the board ----
    const oelig = s > d.unten;
    d.eins.visible = s >= d.nimmt;
    Z.farbe(d.eins, oelig ? 'oel' : 'fein');
    d.hat = s >= d.nimmt && s < d.laesst;
    const imRechen = k => [AB.x, AB.rechen(k), d.steht, 0, -92, 0];
    Z.hin(d.eins, ...(d.hat ? g : imRechen(1)));
    // its lower long edge: there the oil runs together
    const ro = o.roll * D2R,
      [f, c] = [sin(o.r * D2R), cos(o.r * D2R)],
      aus = (b / 2) * cos(ro) + (h / 2) * sin(ro),
      tz = o.p[2] + (b / 2) * sin(ro) - (h / 2) * cos(ro),
      kante = (i, a) => {
        const v = (a - 0.5) * l * 0.94,
          x = o.p[0] + aus * f + v * c,
          y = o.p[1] + aus * c - v * f;
        return [x, y, tz + 0.002, abs(x - Tf[0]) < 0.29 && abs(y - Tf[1]) < 0.2 ? pegel : abs(x - AB.x) < 0.14 && y > 0.26 ? AB.z - 0.086 : 0.004]; // prettier-ignore
      };
    d.nass.faeden(oelig ? teil(s, d.hebt + 0.5, d.hebt + 1.1) * (1 - teil(s, d.hebt + 1.8, d.hebt + 4.4)) : 0, kante);
    d.nass.tropfen(s, oelig ? teil(s, d.hebt + 1.2, d.hebt + 2.4) * (1 - 0.6 * teil(s, d.hebt + 3, d.hebt + 5)) * (1 - teil(s, T.wagen + 0.4, T.wagen + 2.6)) : 0, kante); // prettier-ignore
    // ---- he brings the last three, opens the bath, presses, looks on ----
    const hebt = C.mag.je * (teil(s, d.nimmt + 1.8, d.nimmt + 2.8) - teil(s, T.ende - 0.9, T.ende - 0.1)),
      ich = laedt(Z, s, s >= d.nimmt ? 1 : 0, hebt),
      drueckt = C.druck(s, d.kn),
      w = s - T.wischt,
      spaet = 0.55 * min(1, hypot(C.wagen[0] + 2.25, C.wagen[1] - 1.3)), // (it is farther to the trolley and back)
      auf = 104 * (teil(s, T.deckel + 1.7, T.deckel + 3.3) - teil(w, 7.3 + spaet, 8.8 + spaet)),
      vorn = [0.12, 1.04]; // before the bath
    C.lampe(s, d.kn, T.wischt - 0.2);
    bad.auf(auf);
    if (s < 0) Object.assign(ich, kommt(Z, s, [[-0.6, 1.62], ...umWagen(C.wagen).reverse()]), { l: null, r: null, an: null }); // prettier-ignore
    // the lid: his fingers under its edge, he goes with it a little
    const deckel = () => {
      const a = auf * D2R,
        im = q => [BADW.scharnier[0] - q * cos(a), Tf[1] + BADW.tief + 0.012, BADW.scharnier[1] + q * sin(a) - 0.008 * cos(a)]; // prettier-ignore
      ich.x = vorn[0] - 0.1 + 0.2 * teil(auf, 10, 90);
      ich.r = im(0.5);
      ich.l = im(0.24);
      ich.lh = ich.rh = { art: 'haken', f: [0, -1, 0.1], n: [sin(a), 0, cos(a)] };
      ich.an = im(0.4);
    };
    if (s >= FERTIG) {
      const k = teil(s, FERTIG, FERTIG + 2.3),
        P = [LANE, [-1.42, 0.8], [-1.12, 1.3], [vorn[0] - 0.1, vorn[1]]];
      Object.assign(ich, Z.weg(P, k), { an: [Tf[0], Tf[1], 0.9] });
      if (k > 0.95) ich.az = 180;
      if (s > T.deckel + 1.4 && s < T.deckel + 3.6) deckel();
      if (s > T.deckel + 3.3) ich.x = vorn[0] + 0.1;
    }
    if (s >= T.deckel + 3.7) {
      const k = teil(s, T.deckel + 3.7, T.start + 0.2),
        j = teil(s, d.kn + 0.8, d.kn + 1.8);
      if (k < 0.98)
        Object.assign(ich, Z.weg([[vorn[0] + 0.1, vorn[1]], [0.55, 1.34], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.7) Object.assign(ich, drueckt);
      else Object.assign(ich, schaut(o, mix(drueckt.x, 0.55, j), mix(drueckt.y, 1.5, j), mix(180, 206, j)));
    }
    // ---- a quarter of an hour later: the one that stands foremost is wiped, goes to the trolley; the bath is shut ----
    for (const [i, e] of zwei.entries()) Z.hin(e, ...imRechen(i + 2));
    const haken = [AB.x - 0.15, AB.rechen(3) + 0.06, AB.z - 0.02]; // there his cloth hangs
    Z.hin(d.tuch, ...haken, 0, -90);
    if (w > -0.9) {
      const E = zwei[1],
        da = [AB.x, 1.13],
        dort = [C.wagen[0] + 0.9, C.wagen[1]],
        [x0, y0, z0] = imRechen(3),
        k = teil(w, -0.9, 0.7),
        g1 = teil(w, 3.9, 5.1),
        a = 180 + 90 * teil(w, 3.8, 4.9),
        hoch = teil(w, 3.2, 3.8),
        ab = teil(w, 5.0, 5.7),
        px = mix(da[0], dort[0], g1),
        py = mix(da[1], dort[1], g1),
        vor = mix(mix(da[1] - y0, 0.46, hoch), dort[0] - d.platz(7), ab),
        zE = mix(z0 + 0.36 * hoch, WAGEN_Z + b / 2 + 0.001, ab);
      // first it stays between its pegs, one hand holds it, the other one wipes to and fro and down
      if (w < 3.2) {
        Object.assign(ich, Z.weg([[0.55, 1.5], [-0.4, 1.45], da], k), { an: [x0, y0, z0] }); // prettier-ignore
        if (k > 0.94) ich.az = 180;
        const wi = clamp((w - 1.2) / 1.6, 0, 1),
          am = teil(w, 0.85, 1.2) * (1 - teil(w, 2.75, 3.05)), // on the board, not on its hook
          wx = mix(haken[0], x0 - (l / 2 - 0.07) * cos(wi * 4 * PI), am),
          wz = mix(haken[2], z0 + mix(b / 2 - 0.05, -b / 2 + 0.1, wi), am),
          yF = mix(haken[1], y0 + h / 2 + 0.004, am);
        if (w > 0.45) {
          ich.l = [x0 + l / 2 - 0.05, y0, z0 + b / 2 + 0.002];
          ich.lh = { art: 'kante', f: [-0.5, -1, -0.25], n: [0, 0, -1] };
          ich.r = [wx, yF + 0.026, wz];
          ich.rh = { art: 'flach', n: [0, -1, 0], f: [0.55, 0, 0.85] };
          ich.an = [wx, yF, wz];
        }
        Z.hin(d.tuch, wx, yF, wz, 0, -90);
      } else if (w < 6.0) {
        const [f1, c1] = [sin(a * D2R), cos(a * D2R)],
          [ex, ey] = [px + vor * f1, py + vor * c1];
        Z.hin(E, ex, ey, zE, a - 180, -92);
        Object.assign(ich, { x: px, y: py, az: a, an: [ex, ey, zE] });
        if (w < 5.85)
          for (const [q, v] of SEITEN) {
            // (round both ends of it: the thumbs on his side)
            ich[q] = [ex - (v * c1 * l) / 2, ey + (v * f1 * l) / 2, zE + 0.02];
            ich[q + 'h'] = { art: 'brett', f: [v * c1, -v * f1, 0], n: [-f1, -c1, 0], r: h / 2 };
          }
        Z.hin(d.tuch, ...haken, 0, -90);
      } else {
        Z.hin(E, d.platz(7), C.wagen[1], WAGEN_Z + b / 2 + 0.001, 90, -92);
        Z.hin(d.tuch, ...haken, 0, -90);
        const n = teil(w, 5.95, 7.1 + spaet);
        Object.assign(ich, Z.weg([dort, [-0.6, 1.36], [vorn[0] + 0.1, vorn[1]]], n), { an: [0.3, Tf[1], 1.2] });
        if (n > 0.93) ich.az = 180;
        if (w > 7.05 + spaet && w < 9 + spaet) deckel();
        else if (w >= 9 + spaet) ich.x = vorn[0] - 0.1;
      }
    }
    return C.vorher(was, t) || { leute: [ich, null], ton: { rpm: 0 } };
  },
  blick(Z, was, u, t) {
    const V = vorher(was, t);
    if (V) return V;
    if (was === 'legt') return holtBlick(Z, t, STAPEL, 1.7, LEGT);
    if (was === 'deckel') return u < 0.3 ? LEGT : DECKEL;
    if (was === 'start') return u < 0.55 ? KNOPF : RAUM;
    if (was === 'holt') return u < 0.5 ? HOLT : RAUM;
    if (was === 'taucht') return [[-0.85, 1.12, 1.6], [0.03, 0.42, 0.9], 40, 'bad'];
    if (was === 'tropft') return [[-0.95, 1.35, 1.42], [0, 0.42, 1.0], 42, 'tropft'];
    if (was === 'wagen') return u < 0.62 ? [[-1.85, 1.15, 1.55], [-0.52, 0.32, 0.95], 44, 'rechen'] : RAUM;
    if (u < 0.45) return [[-1.92, 1.02, 1.62], [-0.78, 0.7, 1.0], 44, 'wischt'];
    return u < 0.66 ? mit(Z, REGAL) : DECKEL;
  },
});
// ---------------------------------------------------------------- the arm lays the board into its carton ----------------------------------------------------------------
const PAPPE = '#b58a5a',
  INNEN = '#a67d50',
  PAPIER = '#cdb086',
  WAND = 0.004,
  LAGE = 0.002; // (sheets and tape lie so far over what is under them)
GGFSTAT.zeichne('arm_packen', {
  sperr: sperr([-0.32, 0.32, -0.06, 0.68]),
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      C = (d.C = GGFZELLE.baue(Z, 'arm_packen', { boards: 'oel' })),
      {
        T,
        mag,
        ruhe,
        wagen: [wx, wy],
      } = C,
      zR = TI.rollen,
      L = (d.L = l + 0.09), // (room for the legs of the yoke at both ends)
      W = (d.W = b + 0.045),
      K = (d.K = 0.13),
      N = Z.neu();
    d.C1 = [0, DOCK[1] - 0.353 + W / 2]; // the carton at the stop
    d.C2 = [0, min(0.54, 0.7 - W / 2)]; // … and before him
    d.S = [0, 1.07]; // there he stands
    // parcels lie across the trolley, the new one on top of the one next to him
    d.Pa = [wx + 0.385 - W / 2, wy];
    d.hoch = WAGEN_Z + K + 0.003;
    C.fest();
    // what is brought along goes with the table: in the frame of the scene as soon as that is docked
    const P = (d.auf = gruppe());
    P.position.z = DOCK[1];
    P.userData.lose = true;
    C.tisch.G.add(P);
    const mit = o => (Z.dazu(o), P.add(o), o);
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
    const flasche = () => {
        N.zyl('z', [0, 0, 0], 0.019, 0, 0.068, '#5a3312', { seg: 18, f: 0.004 });
        N.zyl('z', [0, 0, 0], 0.008, 0.068, 0.08, '#4a2a10', { seg: 12 });
        N.zyl('z', [0, 0, 0], 0.011, 0.078, 0.098, '#1d1f21', { seg: 14, f: 0.002 });
        N.zyl('z', [0, 0, 0], 0.0193, 0.018, 0.05, '#e9e1cc', { seg: 18, f: 0 });
      },
      schwamm = () => {
        N.quader(-0.05, 0.05, -0.035, 0.035, 0.012, 0.032, '#c8a13a', { f: 0.003, k: true });
        N.quader(-0.05, 0.05, -0.035, 0.035, 0.032, 0.038, '#4c4a45', { f: 0 });
        N.quader(-0.06, 0.06, -0.045, 0.045, 0, 0.012, '#e8e3d6', { f: 0.003, k: true });
      };
    N.teil('flasche');
    flasche();
    N.teil('schwamm');
    schwamm();
    // a box of wood hooked to the cheek at his right hand, in it what he lays into every carton; sheets of paper on the shelf under the rollers
    const [kx, kz] = (d.kasten = [-0.397, 0.65]);
    N.teil('kiste').stoff('lack');
    N.quader(kx - 0.075, kx + 0.078, 0.06, 0.62, kz - 0.012, kz, '#c39a68', { f: 0 });
    for (const x of [kx - 0.075, kx + 0.07])
      N.quader(x, x + 0.008, 0.06, 0.62, kz, kz + 0.055, '#b98f5e', { f: 0.001 });
    for (const y of [0.06, 0.612])
      N.quader(kx - 0.067, kx + 0.07, y, y + 0.008, kz, kz + 0.055, '#b98f5e', { f: 0.001 });
    for (const y of [0.14, 0.52]) N.quader(kx + 0.074, -0.318, y - 0.012, y + 0.012, kz + 0.02, TI.rollen + 0.014, '#8f9599', { f: 0 }); // prettier-ignore
    for (const [x, y] of [[-0.035, 0.11], [0.03, 0.11], [-0.035, 0.17], [0.03, 0.17]]) N.mit(FNETZ.an(kx + x, y, kz), flasche); // prettier-ignore
    for (const z of [0, 0.04]) N.mit(FNETZ.an(kx, 0.27, kz + z), schwamm);
    N.quader(-l / 2 - 0.006, l / 2 + 0.006, DOCK[1] + 0.31 - b, DOCK[1] + 0.35, 0.621, 0.631, PAPIER, { f: 0 }); // prettier-ignore
    const F = N.fertig(),
      n = k => Z.netz(F, k),
      Ka = (d.karton = mit(gruppe()));
    mit(n('kiste'));
    Ka.add(n('kasten'));
    // [at his left (its +x end), at his right, the near one, the far one]
    d.lasche = [['kurz', L / 2, 0, 90], ['kurz', -L / 2, 0, -90], ['lang', 0, W / 2, 0], ['lang', 0, -W / 2, 180]].map(([k, x, y, az]) => {
      const g = gruppe(),
        f = n(k);
      Z.hin(g, x, y, K - (k === 'kurz' ? WAND + 0.0006 : 0), az);
      g.add(f);
      Ka.add(g);
      return f;
    }); // prettier-ignore
    d.band = [n('ende'), n('band'), n('ende')];
    Ka.add(...d.band);
    for (const k of ['bogen', 'abroller', 'flasche', 'schwamm']) d[k] = mit(n(k));
    d.eins = Z.dazu(Z.brett('oel'));
    d.zwei = Z.dazu(Z.brett('oel'));
    // parcels on the trolley: one under the new one, two beside it
    N.teil('paket').stoff('matt');
    N.quader(-L / 2, L / 2, -W / 2, W / 2, 0, K, '#ae8455', { f: 0.002 });
    N.quader(-L / 2 - 0.0008, L / 2 + 0.0008, -0.025, 0.025, K - 0.045, K + 0.0012, '#c79a55', { f: 0 });
    const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 'paket'), 3),
      e = new THREE.Quaternion(),
      hin = new THREE.Vector3(0, 1, 0);
    V.G.userData.lose = true;
    Z.dazu(V.G);
    V.zahl(3);
    [[d.Pa[0], 0, 0.6], [wx - 0.385 + W / 2, 0, -0.8], [wx - 0.385 + W / 2, 1, 0.5]].forEach(([x, k, w], i) => V.setz(i, GGFKIT.ort(x, wy, WAGEN_Z + k * (K + 0.002)), e.setFromAxisAngle(hin, (-90 + w) * D2R).clone())); // prettier-ignore
    // ---- the way of the hand ----
    const t = T,
      eng = 0.006, // so far it opens in the carton
      m = (z, auf = 0) => ({ p: [...M, z], r: 0, auf }),
      c = (z, auf = 0) => ({ p: [...d.C1, z], r: 0, auf }),
      zC = (d.zC = zR + WAND + 2 * LAGE + h / 2);
    d.kn = t.karton + 6.1;
    const s1 = d.kn + 0.35;
    d.nimmt = s1 + 2.6;
    d.laesst = s1 + 5.9;
    d.nimmt2 = d.laesst + 4.6;
    d.weg = C.bahn([
      [0, ruhe],
      [s1, ruhe, 'l'],
      [s1 + 1.5, m(1.12, AUF), 'b'],
      [s1 + 2.3, m(mag.oben, AUF), 'l'],
      [d.nimmt, m(mag.oben), 'l'],
      [d.nimmt + 0.15, m(mag.oben), 'l'],
      [d.laesst - 0.1, c(zC), 'b', { hoch: 1.22 }],
      [d.laesst, c(zC), 'l'],
      [d.laesst + 0.25, c(zC, eng), 'l'],
      [d.laesst + 1.1, c(1.12, eng), 'l'],
      [d.laesst + 3.2, m(1.12, AUF), 'b', { hoch: 1.24 }],
      [d.laesst + 4.2, m(mag.oben, AUF), 'l'],
      [d.nimmt2, m(mag.oben), 'l'],
      [d.nimmt2 + 0.2, m(mag.oben), 'l'],
      [d.nimmt2 + 2.2, Object.assign({}, ruhe, { auf: 0 }), 'b', { hoch: 1.27 }],
    ]);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { C, L, W, K, C1, C2, S, Pa, zC } = d,
      { T, mag } = C,
      zR = TI.rollen,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      s = C.uhr(was, t),
      o = d.weg(s),
      g = C.fuehre(o),
      drueckt = C.druck(s, d.kn),
      ich = { x: S[0], y: S[1], az: 180, an: [...C2, zR + K] };
    C.lampe(s, d.kn, T.ende - 0.3);
    // ---- the carton: set down, pushed to the stop, pulled back, carried off ----
    // (it came with the table, if that was docked just before)
    // (else it stood on the floor beside him until the plate was off)
    const boden = s < 0 && !C.kam,
      stellt = C.kam ? 1 : teil(s, 0.1, 1.2),
      schiebt = teil(s, 3.5, 4.6),
      zieht = teil(s, T.set + 0.6, T.set + 1.9),
      we = s - T.weg,
      hebt = teil(we, 0.4, 1.0),
      dreht = teil(we, 1.0, 2.5),
      hinunter = teil(we, 3.0, 3.9);
    let cx = 0,
      cy = mix(mix(C2[1], C1[1], schiebt), C2[1], zieht),
      cz = zR + 0.0006 + 0.24 * (1 - stellt),
      ca = 0;
    if (we > 0) {
      // over the bar of the trolley and down behind it
      const a = 180 + 90 * dreht,
        dort = [C.wagen[0] + 0.89, C.wagen[1]],
        vor = mix(mix(S[1] - C2[1], 0.47, hebt), dort[0] - Pa[0], teil(we, 2.3, 3.2)),
        px = mix(S[0], dort[0], dreht),
        py = mix(S[1], dort[1], dreht);
      cx = px + vor * sin(a * D2R);
      cy = py + vor * cos(a * D2R);
      cz = mix(zR + 0.0006 + 0.31 * hebt, d.hoch, hinunter);
      ca = a - 180;
      Object.assign(ich, { x: px, y: py, az: a, an: [cx, cy, cz + K] });
    }
    if (boden) {
      const k = teil(s, 0.3 - C.spaet, 0.85 - C.spaet),
        a = 180 - 78 * k * (1 - teil(s, -0.75, -0.1)),
        q = teil(s, -0.75, -0.1),
        vor = mix(0.56, S[1] - C2[1], q);
      cx = mix(0.56, vor * sin(a * D2R), q);
      cy = mix(S[1] - 0.12, S[1] + vor * cos(a * D2R), q);
      cz = mix(0.002, cz, teil(s, -0.95, -0.2));
      ca = -78 * (1 - q);
      Object.assign(ich, { az: a, an: [cx, cy, cz + K] });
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
      kurz = mix(mix(92, weit, auf1), 0, k1),
      LA = [
        kurz,
        kurz,
        mix(mix(mix(92, 112, auf2), weit, teil(s, T.set + 1.9, T.set + 2.5)), 0, k3),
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
    mag.stelle(TIEF - (TIEF + mag.je * (teil(s, d.nimmt + 1.8, d.nimmt + 2.8) + teil(s, d.nimmt2 + 1.4, d.nimmt2 + 2.4))) * teil(s, 0.2, 1.4) * (1 - teil(s, T.ende - 1, T.ende - 0.1)), null, weg); // prettier-ignore
    d.eins.visible = s >= d.nimmt && zu < 2.8;
    d.zwei.visible = s >= d.nimmt2;
    d.hat = (s >= d.nimmt && s < d.laesst) || s >= d.nimmt2;
    if (s < d.laesst) Z.hin(d.eins, ...g);
    else Z.hin(d.eins, cx, cy, cz + zC - zR, 0);
    if (s >= d.nimmt2) Z.hin(d.zwei, ...g);
    // ---- the sheet, the bottle, sponge and cloth ----
    const se = s - T.set,
      oben = cz + zC - zR + h / 2, // on the board
      zeig = zu < 2.8 && we < 0,
      bo = clamp((se - 2.5) / 2.0, 0, 1),
      raus = teil(bo, 0.05, 0.35),
      hinauf = teil(bo, 0.28, 0.58),
      heim = teil(bo, 0.5, 0.78),
      legt = teil(bo, 0.74, 0.97),
      yB = DOCK[1] + 0.33 - b / 2, // there it lies on the shelf
      bogen = [0, mix(mix(yB, 0.7 + b / 2, raus), C2[1], heim), mix(mix(0.6315, zR + K + 0.08, hinauf), oben + LAGE, legt)]; // prettier-ignore
    Z.hin(d.bogen, ...bogen, 0);
    d.bogen.visible = zeig;
    const [kx, kz] = d.kasten,
      lege = (e, a, z, von, nach) => {
        const q = clamp((se - a) / (z - a), 0, 1),
          x = teil(q, 0.36, 0.72),
          p = [mix(von[0], nach[0], x), mix(von[1], nach[1], x), mix(von[2] + (zR + K + 0.12 - von[2]) * teil(q, 0.26, 0.5), nach[2], teil(q, 0.7, 0.9))]; // prettier-ignore
        e.visible = zeig;
        return { p, q, da: se >= a && q < 1 };
      },
      f1 = lege(d.flasche, 4.6, 6.6, [kx - 0.035, 0.36, kz], [-0.1, C2[1] + 0.03, oben + 2 * LAGE + 0.0195]),
      f2 = lege(d.schwamm, 6.7, 8.6, [kx, 0.45, kz], [0.08, C2[1], oben + 2 * LAGE]),
      kippt = 90 * teil(f1.q, 0.4, 0.7);
    Z.hin(d.flasche, ...f1.p, 0, 0, kippt);
    Z.hin(d.schwamm, ...f2.p, 0);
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
    const RUHE = [kx + 0.03, 0.55, kz],
      von = teil(zu, 2.8, 3.4),
      bis = teil(zu, 6.45, 7.3),
      frei = zu < 0 ? 1 : von < 1 ? 1 - von : bis,
      xb = L / 2 + 0.004 - clamp(ww - 0.045, 0, L + 0.004),
      steil = ww < 0.045 ? ww - 0.045 : ww > L + 0.045 ? L + 0.045 - ww : 0,
      kipp = 90 * (1 - teil(ww, 0.02, 0.07)) - 70 * teil(ww, L + 0.03, L + 0.09);
    Z.hin(d.abroller, mix(xb, RUHE[0], frei), mix(C2[1], RUHE[1], frei), mix(zR + K + 2 * LAGE + steil, RUHE[2], frei) + 0.16 * sin(PI * frei), 180 - 90 * frei, 0, kipp * (1 - frei)); // prettier-ignore
    // ---- what he does ----
    if (boden) {
      if (s > 0.75 - C.spaet) enden();
    } else if (s < 0) Object.assign(ich, kommt(Z, s, [S]), { az: 180 });
    else if (s < 1.3) {
      ich.an = [cx, cy, cz];
      enden();
    } else if (s < 2.3) {
      for (const [k, i] of LASCHEN) ich[k] = F(i, W * 0.32, 0, 0.008); // prettier-ignore
      ich.lh = { art: 'flach', n: FW(0, 0, 0, -1), f: hin(0.3, -1, 0) };
      ich.rh = { art: 'flach', n: FW(1, 0, 0, -1), f: hin(-0.3, -1, 0) };
    } else if (s < 3.45) {
      // the near one a little to him with the right hand, the far one down with the left
      ich.r = F(2, W * 0.3, -0.05, 0.008);
      ich.l = F(3, W * 0.3, -0.05, 0.008);
      ich.rh = { art: 'flach', n: FW(2, 0, 0, -1), f: hin(-0.2, -0.6, 0.3) };
      ich.lh = { art: 'flach', n: FW(3, 0, 0, -1), f: hin(0.2, -1, 0.2) };
    } else if (s < 4.75) {
      // a push, and it runs to the stop
      ich.y = S[1] - 0.12 * teil(s, 3.4, 4.5);
      for (const [k, v] of SEITEN) {
        ich[k] = [v * 0.11, max(cy, C2[1] - 0.3) + W / 2 + 0.012, zR + K * 0.42];
        ich[k + 'h'] = { art: 'flach', n: [0, -1, 0], f: [-0.35 * v, -0.1, 1] };
      }
      ich.an = [cx, cy, cz + K];
    } else if (was === 'karton' || was === 'greift') {
      const k = teil(s, 4.75, 5.7),
        j = teil(s, d.kn + 0.75, d.kn + 1.7);
      if (k < 0.98)
        Object.assign(ich, Z.weg([[S[0], S[1] - 0.12], [0.4, 1.28], [drueckt.x, drueckt.y]], k), { an: drueckt.an }); // prettier-ignore
      else if (s < d.kn + 0.65) Object.assign(ich, drueckt);
      else Object.assign(ich, schaut(o, mix(drueckt.x, 0.38, j), mix(drueckt.y, 1.42, j), mix(180, 205, j)));
    } else if (was === 'set') {
      const her = teil(se, -0.4, 0.5);
      if (se < 2.5) {
        // he pulls it back by the flap that stands, and folds that one down, too
        ich.x = mix(0.38, S[0], her);
        ich.y = mix(1.42, S[1], her) - 0.1 * (teil(se, 0.2, 0.6) - teil(se, 0.8, 1.9));
        if (her > 0.6)
          for (const [k, v] of SEITEN) {
            ich[k] = F(2, W * 0.4, 0.09 * v, 0);
            ich[k + 'h'] = { art: 'kante', f: hin(-0.1 * v, -0.5, -1), n: hin(0, 1, -0.1) };
          }
        ich.an = [cx, cy, cz + K];
      } else if (se < 4.55) {
        // from the shelf under the rollers: out to him, up, over the board
        const zur = teil(bo, 0, 0.25) - teil(bo, 0.45, 0.8);
        ich.y = S[1] + 0.24 * zur;
        ich.an = bogen;
        if (bo > 0.02 && bo < 0.95) {
          const e = b / 2 + 0.018;
          for (const [k, v] of SEITEN) {
            ich[k] = ortVon(Z, d.bogen, v * (l / 2 - 0.05), e, 0.002);
            ich[k + 'h'] = { art: 'kante', f: [0, -1, -0.3], n: [0, 0, -1] };
          }
        }
      } else {
        const e = f1.da ? f1 : f2,
          a = teil(e.q, 0, 0.24) - teil(e.q, 0.4, 0.75);
        ich.x = S[0] - 0.16 * a;
        ich.y = S[1] - 0.04 * a;
        ich.az = 180 + 26 * a;
        ich.an = e.p;
        if (e.q < 0.95) {
          const c = cos(kippt * D2R),
            n = sin(kippt * D2R);
          ich.r = e === f1 ? ortVon(Z, d.flasche, 0, 0, 0.045) : [e.p[0], e.p[1], e.p[2] + 0.03];
          ich.rh = e === f1 ? { art: 'greif', r: 0.02, n: [c, 0, -n], f: [0.15, -1, -0.15] } : { art: 'rund', r: 0.028, n: [0, 0, -1], f: [0.1, -1, -0.35] }; // prettier-ignore
        }
        // the other hand rests on the near edge
        ich.l = an(L * 0.3, W / 2 - 0.002, K + 0.004);
        ich.lh = { art: 'kante', f: hin(-0.1, -0.5, -1), n: hin(0, -1, 0) };
      }
    } else if (was === 'zu') {
      ich.an = [cx, cy, cz + K];
      if (zu < 1.35) {
        for (const [k, i] of LASCHEN) ich[k] = F(i, W * 0.34, 0, -WAND - 0.006); // prettier-ignore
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
        ich.x = S[0] - 0.12 * (frei > 0 ? teil(frei, 0.2, 1) : 0);
        ich.r = ortVon(Z, d.abroller, 0.08, 0, 0.075);
        ich.rh = { art: 'greif', r: 0.016, f: wegVon(Z, d.abroller, 0, 1, 0), n: wegVon(Z, d.abroller, -1, 0, 0) };
        if (zu < 6.9) ((ich.l = an(L * 0.12, W * 0.3, K + 0.008)), (ich.lh = { art: 'flach', f: hin(-0.5, -1, 0) }));
        ich.an = ich.r;
      }
    } else if (we < 4.05) enden();
    else {
      // back to the rollers: the next board is there already
      const j = teil(we, 4.3, 5.6);
      Object.assign(ich, { x: mix(C.wagen[0] + 0.89, -0.25, j), y: mix(C.wagen[1], 1.25, j), az: mix(270, 168, j), an: j > 0.2 ? [...o.p] : [...Pa, d.hoch + K] }); // prettier-ignore
    }
    return C.vorher(was, t) || { leute: [ich, null], ton: { rpm: 0 } };
  },
  blick(Z, was, u, t) {
    const V = vorher(was, t),
      NAH = [[-1.42, 0.28, 1.74], [0.04, 0.68, 0.9], 44, 'platz'];
    if (V) return V;
    if (was === 'karton') return u < 0.68 ? NAH : KNOPF;
    if (was === 'greift') return u < 0.42 ? HOLT : [[-1.2, 1.15, 1.75], [0.02, 0.2, 0.9], 46, 'karton'];
    if (was === 'weg') return u < 0.25 ? NAH : u < 0.72 ? mit(Z, [[-1.78, -0.1, 1.85], [-1.25, 1.25, 0.88], 54, 'weg'], 0.8) : [[1.05, 2.28, 1.85], [-0.35, 0.5, 0.95], 48, 'raum']; // prettier-ignore
    return NAH;
  },
});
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
// ---------------------------------------------------------------- the arm sands ----------------------------------------------------------------
GGFSTAT.zeichne('arm_schleif', {
  sperr: sperr([-0.32, 0.32, -0.06, 0.68]),
  bau(Z) {
    const { B, d } = Z,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      C = (d.C = GGFZELLE.baue(Z, 'arm_schleif')),
      {
        T,
        ruhe,
        wagen: [wx, wy],
      } = C,
      zS = TI.sauger; // the suckers' lips
    d.mitte = [DOCK[0], DOCK[1] + TI.c]; // the board's middle
    C.fest();
    // pencil on the wood
    const O = Z.neu();
    O.teil('strich').stoff('matt');
    O.quader(-0.5, 0.5, -0.0009, 0.0009, -0.0004, 0.0012, '#3b3a3c', { f: 0 });
    const [[g]] = GGFKIT.ausNetz(O.fertig(), 'strich'),
      m = FSTOFF.mat('matt').clone();
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    m.polygonOffsetUnits = -4;
    d.eins = Z.dazu(Z.brett('fein'));
    // the others wait on the trolley, he takes the uppermost one of the pile next to him
    d.stapel = [wx + 0.38 - b / 2, wy];
    d.V = Z.bretter(5, 'fein');
    Z.dazu(d.V.G);
    d.V.zahl(5);
    for (let i = 0; i < 5; i++) d.V.setz(i, i < 2 ? d.stapel[0] : wx - 0.38 + b / 2, wy, WAGEN_Z + ((i < 2 ? i : i - 2) + 0.5) * (h + 0.0007), 90); // prettier-ignore
    // lanes, and when the disc comes over each bit of pencil: what goes last stands first
    const V = (d.bahnen = bahnen(l, b)),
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
      const P = GGFKIT.viele([[g, m]], S.length),
        G = gruppe();
      S.forEach((p, i) => P.setz(i, GGFKIT.ort(p.x, p.y, h / 2, e), q.setFromAxisAngle(hoch, p.w), v.set(p.l, 1, 1))); // prettier-ignore
      P.G.children.forEach(o => (o.castShadow = false));
      G.add(P.G);
      if (s < 0) G.rotation.x = PI; // (what lies below: seen when it is turned over)
      d.eins.add(G);
      return k => P.zahl(k >= 1 ? 0 : S.findIndex(p => p.k <= k) < 0 ? S.length : S.findIndex(p => p.k <= k));
    });
    d.staub = Z.fahne({ n: 40, farbe: '#d9bd92', mass: [0.0022, 0.002, 0.0015], leben: 0.55, g: 2.5, streu: 0.5, weit: 0.03 }); // prettier-ignore
    Z.dazu(d.staub.G);
    d.frei = () => m.dispose();
    // ---- the way of the hand ----
    const [cx, cy] = d.mitte,
      z0 = zS + h, // the face
      zm = zS + h / 2,
      f = (k, z) => ({ p: [cx + V.ort(k)[0], cy + V.ort(k)[1], z], r: 0 }),
      hinten = (x, w = 0) => ({ p: [cx + x, cy - b / 2 - w, zm], r: 0, kipp: 90 }),
      seite = (v, y, w = 0) => ({ p: [cx + v * (l / 2 + w), cy + y, zm], r: -90 * v, kipp: 90 }),
      k0 = T.kanten,
      weit = 0.035,
      ax = l / 2 - 0.05,
      ay = b / 2 - 0.045;
    d.kn = T.start + 0.8;
    const s1 = d.kn + 0.4;
    d.an = s1 + 1.0; // the disc turns
    d.F1 = [T.flaeche + 0.35, T.kanten - 0.35];
    d.aus = T.wendet - 0.4;
    d.kn2 = T.zweite + 1.0;
    d.F2 = [T.zweite + 3.4, T.zweite + 8.1];
    d.weg = C.bahn([
      [0, ruhe],
      [s1, ruhe, 'l'],
      [T.flaeche - 0.2, f(0, z0 + 0.05), 'b', { hoch: 1.2 }],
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
      [T.wendet + 1.2, ruhe, 'b', { hoch: 1.25, ein: 0, kipp: [0.3, 1] }],
      [d.kn2 + 0.3, ruhe, 'l'],
      [d.F2[0] - 0.35, f(0, z0 + 0.05), 'b', { hoch: 1.2 }],
      [d.F2[0], f(0, z0), 'l'],
      [d.F2[1], f(1, z0), 'l'],
      [d.F2[1] + 0.35, f(1, z0 + 0.08), 'l'],
      [d.F2[1] + 1.8, ruhe, 'b', { hoch: 1.25 }],
    ]);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { C, bahnen: V } = d,
      { T } = C,
      [cx, cy] = d.mitte,
      [l, b, h] = [B.l / 1000, B.b / 1000, B.h / 1000],
      s = C.uhr(was, t),
      zS = TI.sauger;
    // ---- the arm: over the face it goes along its lanes ----
    const bahnk = F => lauf((s - F[0]) / (F[1] - F[0]), 0.06),
      auf = F => s > F[0] && s < F[1],
      o = d.weg(s),
      k1 = bahnk(d.F1),
      k2 = bahnk(d.F2);
    if (auf(d.F1) || auf(d.F2)) {
      const [x, y] = V.ort(auf(d.F1) ? k1 : k2);
      o.p = [cx + x, cy + y, zS + h];
      o.r = 0;
    }
    const dreht = teil(s, d.an, d.an + 0.8) * (1 - teil(s, d.aus, d.aus + 1)) + teil(s, d.kn2 + 0.5, d.kn2 + 1.3) * (1 - teil(s, d.F2[1] + 0.3, d.F2[1] + 1)); // prettier-ignore
    C.fuehre(o, dreht > 0 ? s * 23 : 0); // (as fast as the eye still takes it for a disc that turns)
    d.hat = false;
    const schleift = auf(d.F1) || auf(d.F2) || (o.kipp > 89 && s > T.kanten + 1.4 && s < T.kanten + 8.1);
    d.staub.stelle(t, [o.p[0], o.p[1], o.p[2] + 0.004], [0, 0, 0.15], schleift ? 0.55 : 0);
    // ---- he comes with the board, lays it on; later he turns it over ----
    const w = s - T.wendet,
      da = [0.05, 1.0],
      holt = [C.wagen[0] + 0.89, C.wagen[1]],
      zV = WAGEN_Z + 2.5 * (h + 0.0007),
      g = teil(s, 0.8, 2.2),
      a = 270 - 90 * teil(s, 1.0, 2.2), // he turns with it from the trolley to the table
      vor = mix(mix(holt[0] - d.stapel[0], 0.48, teil(s, 0.2, 0.9)), da[1] - cy, teil(s, 2.0, 2.9)),
      px = mix(holt[0], da[0], g),
      py = mix(holt[1], da[1], g),
      hoch = teil(w, 2.1, 2.8) - teil(w, 4.0, 4.7),
      um = teil(w, 2.6, 4.2),
      liegt = zS + h / 2 + 0.0004,
      quer = da[0] - cx, // (he stands a little beside its middle)
      bx = s < 3 ? px + vor * sin(a * D2R) - quer * g : cx,
      by = s < 3 ? py + vor * cos(a * D2R) : cy + 0.08 * hoch,
      bz = s < 3 ? mix(mix(zV, 1.12, teil(s, 0.15, 0.85)), liegt, teil(s, 2.2, 3.0)) : liegt + (b / 2 + 0.05) * hoch;
    Z.hin(d.eins, bx, by, bz, a - 180, 180 * um);
    d.strich[0](s < d.F1[0] ? 0 : k1);
    d.strich[1](s < d.F2[0] ? 0 : k2);
    // ---- the valve: along its block it holds the board, to him it lets go (so it is left when nobody works) ----
    const zu = s > T.ende - 0.02 ? 0 : teil(s, 3.65, 4.0) * (1 - teil(w, 1.45, 1.8)) + teil(w, 4.95, 5.3),
      vz = [PLATTE.ventil[0], cy + PLATTE.ventil[1], TI.sauger - 0.153 + PLATTE.ventil[2]],
      hw = 90 * (1 - zu) * D2R;
    Z.hin(C.tisch.hebel, ...PLATTE.ventil, 90 * (1 - zu));
    const griff = [vz[0] - 0.052 * cos(hw), vz[1] + 0.052 * sin(hw), vz[2] + 0.024],
      ich = { x: s < 3 ? px : da[0], y: s < 3 ? py : da[1], az: s < 3 ? a : 180, an: [bx, by, bz] },
      halte = () => {
        const [f, c] = [sin(ich.az * D2R), cos(ich.az * D2R)];
        for (const [k, v] of SEITEN) {
          ich[k] = [bx - v * c * (l / 2 + 0.008), by + v * f * (l / 2 + 0.008), bz];
          ich[k + 'h'] = { art: 'flach', n: [v * c, -v * f, 0], f: [f, c, -0.2 + 1.1 * sin(PI * um)] };
        }
      },
      hebel = () => {
        ich.l = griff;
        ich.lh = { art: 'greif', r: 0.008, f: [-0.5, -1, -0.5], n: [0, -0.2, -1] };
        ich.an = griff;
      },
      // the second time he presses it is the same button
      zwei = s > T.wendet,
      drueckt = C.druck(s, zwei ? d.kn2 : d.kn),
      B1 = [0.62, 1.5],
      los = 4.4;
    C.lampe(zwei ? s - 1000 : s, d.kn, d.aus + 0.6);
    if (zwei) C.lampe(s, d.kn2, d.F2[1] + 1.2);
    if (s < 0)
      Object.assign(ich, kommt(Z, s, [[-0.6, 1.45], holt]), { an: null }); // prettier-ignore
    else if (s < 3.35) halte();
    else if (s < 4.25) hebel();
    if (s >= los) {
      const k = teil(s, los, los + 1.3),
        j = teil(s, d.kn + 0.8, d.kn + 1.7);
      if (k < 0.98) Object.assign(ich, Z.weg([da, [0.45, 1.3], [drueckt.x, drueckt.y]], k), { an: drueckt.an });
      else if (s < d.kn + 0.7) Object.assign(ich, drueckt);
      else Object.assign(ich, schaut(o, mix(drueckt.x, B1[0], j), mix(drueckt.y, B1[1], j), mix(180, 212, j)));
    }
    if (w > 0.3) {
      // the arm stands still at its place: he goes in
      const k = teil(w, 0.4, 1.4);
      delete ich.r;
      delete ich.rh;
      Object.assign(ich, Z.weg([B1, [0.3, 1.32], da], k), { an: [cx, cy, zS] });
      if (k > 0.93) ich.az = 180;
      if (w > 1.25 && w < 2.0) hebel();
      else if (w >= 2.0 && w < 4.75) halte();
      else if (w >= 4.75 && w < 5.4) hebel();
      if (w >= 5.4) {
        // … and out again, before he presses a second time
        const n = teil(w, 5.4, 6.7),
          j = teil(s, d.kn2 + 0.8, d.kn2 + 1.7);
        delete ich.l;
        delete ich.lh;
        if (n < 0.98) Object.assign(ich, Z.weg([da, [0.45, 1.3], [drueckt.x, drueckt.y]], n), { an: drueckt.an });
        else if (s < d.kn2 + 0.7) Object.assign(ich, drueckt);
        else Object.assign(ich, schaut(o, mix(drueckt.x, B1[0], j), mix(drueckt.y, B1[1], j), mix(180, 212, j)));
      }
    }
    return C.vorher(was, t) || { leute: [ich, null], ton: { rpm: dreht > 0.05 ? 9000 * dreht : 0, last: schleift ? 0.5 : 0, schneiden: 1, sauger: dreht > 0.05 } }; // prettier-ignore
  },
  blick(Z, was, u, t) {
    const V = vorher(was, t),
      NAH = [[-0.88, 1.32, 1.56], [0.02, 0.32, 0.92], 40, 'nah'];
    if (V) return V;
    if (was === 'legt') return holtBlick(Z, t, REGAL, 1.4, [[-1.3, 0.02, 1.84], [-0.14, 0.74, 1.02], 52, 'auflegen']); // prettier-ignore
    if (was === 'start') return u < 0.45 ? KNOPF : RAUM;
    if (was === 'flaeche') return u < 0.72 ? NAH : RAUM;
    if (was === 'kanten') return [[-1.15, 1.2, 1.56], [0.02, 0.28, 0.92], 42, 'kante'];
    if (was === 'wendet') return u < 0.18 ? RAUM : [[-1.25, 0.05, 1.8], [0.08, 0.6, 0.98], 46, 'wendet'];
    return u < 0.34 ? RAUM : NAH;
  },
});
export const GGFSARM = { laedt };
