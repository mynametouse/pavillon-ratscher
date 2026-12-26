// V50: the routing place one works by hand, to watch (scene `handfraes` of fert/fert_st_handfraes.js) – see gg/gg_fertigung_station.js
// Falko, 26.12.2026, 21:03: „bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte und physische, prozessuale Sinnhaftigkeit von Aufbau und einzelnen Schritten“
// Every step is a row of grips. Each of them (G) says for its own share of time, 0 … 1, where every thing is and what his hands do; it begins where the one before has left everything. So
// one can jump anywhere: all grips before are asked for their end, one after the other. The wood goes where the cutter has been and nowhere else (fert/fert_feld.js); the ways of the
// cutters, the heights, the order: fert/fert_handfraes.js. The board comes from the trolley that brings it, and it goes back there.
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FFELD } from '../fert/fert_feld.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FHANDF } from '../fert/fert_handfraes.js';
import { FMHAND } from '../fert/fert_mod_handfraes.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { FSTATION } from '../fert/fert_station.js';
import { FWAGEN } from '../fert/fert_wagen.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFSGERAET } from './gg_fs_tisch.js';
const { teil, mix, clamp, v3, ort } = GGFKIT,
  { gruppe, holz, leitung } = GGFSGERAET,
  { H, HUB, GROSS, KLEIN, EX } = FMHAND,
  { sin, cos, PI, min, max, abs, hypot, atan2 } = Math,
  D2R = PI / 180,
  mm = v => v / 1000,
  HM = FHANDF.M;
// ---------------------------------------------------------------- places ----------------------------------------------------------------
// where a thing is: P = [x, y, z, az, kx, ky], turned as Z.hin of the scenes does it; a place on it, a direction of it
const _e = new THREE.Euler(0, 0, 0, 'YXZ'),
  _q = new THREE.Quaternion(),
  _v = v3();
const lage = P => _q.setFromEuler(_e.set((P[4] || 0) * D2R, -(P[3] || 0) * D2R, (P[5] || 0) * D2R, 'YXZ'));
const an = (P, x, y, z) => (ort(x, y, z, _v).applyQuaternion(lage(P)), [P[0] + _v.x, P[1] - _v.z, P[2] + _v.y]);
const nach = (P, x, y, z) => (ort(x, y, z, _v).applyQuaternion(lage(P)), [_v.x, -_v.z, _v.y]);
// k of a way through L = [[when, [number …]] …]: smooth, it stops only at its two ends and where it turns back
function fahrt(L, k) {
  const n = L.length;
  if (k <= L[0][0]) return L[0][1].slice();
  if (k >= L[n - 1][0]) return L[n - 1][1].slice();
  let i = 0;
  while (k > L[i + 1][0]) i++;
  const [a, A] = L[i],
    [b, C] = L[i + 1],
    h = b - a,
    t = (k - a) / h,
    u = t * t * (3 - 2 * t),
    p = t * (1 - t) * (1 - t) * h,
    q = t * t * (1 - t) * h,
    steil = (j, m) => {
      const [x0, X0] = L[m - 1],
        X1 = L[m][1],
        [x2, X2] = L[m + 1];
      return (X1[j] - X0[j]) * (X2[j] - X1[j]) > 0 ? (X2[j] - X0[j]) / (x2 - x0) : 0;
    };
  return A.map((v, j) => v + (C[j] - v) * u + (i ? steil(j, i) * p : 0) - (i + 2 < n ? steil(j, i + 1) * q : 0));
}
// 0 … 1, evenly but for a soft start and a soft end
const sanft = v => (v < 0.12 ? (v * v) / 0.24 : v < 0.88 ? v - 0.06 : 0.88 - (1 - v) ** 2 / 0.24) / 0.88;
// ---------------------------------------------------------------- his hands ----------------------------------------------------------------
// a grip: { p: the place, art, f: the way of the fingers, n: where the palm looks, r } – see gg/gg_hand.js, F.frei
const flach = (p, n = [0, 0, -1], f = [0, -1, -0.05]) => ({ p, art: 'flach', f, n });
const finger = p => ({ p, art: 'spitz', f: [0, -1, -0.55], n: [0, -0.55, -1] });
// from above on a knob or across a bar; s: 1 the left one, −1 the right one
const knauf = (p, s, r = 0.02) => ({ p, art: 'rund', r, f: [-0.25 * s, -1, -0.3], n: [0, -0.3, -1] });
// by its rim: x, y on it in its own axes, ins the way into it, d half as thick, daumen: on which side of it the thumb lies
const rand = (P, x, y, z, ins, d, daumen) => ({ p: an(P, x, y, z), art: 'brett', r: d, f: nach(P, ...ins), n: nach(P, 0, 0, daumen) }); // prettier-ignore
// round something upright, from the side the arm comes from
function saeule(c, s, p, r) {
  let x = p[0] - (c.ich.x + 0.2 * s),
    y = p[1] - c.ich.y;
  const l = hypot(x, y) || 1;
  x /= l;
  y /= l;
  return { p, art: 'greif', r, f: [x, y, 0], n: s > 0 ? [y, -x, 0] : [-y, x, 0] };
}
// between two of them, over a small hump
function misch(a, b, k, hoch = 0.05) {
  if (!a || !b || k >= 1) return b;
  if (k <= 0) return a;
  const l = hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]),
    m = (u, v) => u.map((x, i) => mix(x, v[i], k)),
    p = m(a.p, b.p);
  p[2] += min(hoch, l * 0.35) * sin(PI * k);
  return { p, art: k < 0.35 ? a.art : b.art, f: m(a.f, b.f), n: m(a.n, b.n), r: mix(a.r || 0.02, b.r || 0.02, k) };
}
// a hand's way through a grip: [[from, to, where] …], there as long as it says, in between on its way
function griffe(k, L) {
  let i = 0;
  while (i < L.length - 1 && k > L[i][1]) i++;
  const [a, , g] = L[i];
  return k >= a || !i ? g : misch(L[i - 1][2], g, teil(k, L[i - 1][1], a));
}
// ---------------------------------------------------------------- what the scene knows ----------------------------------------------------------------
// c: the scene's own things. c.M: its measures (metres), c.O: where everything lies while nobody needs it, c.L: all grips in their order, c.W: where everything is just now, c.ich: he
function kontext(Z) {
  const B = Z.B,
    W = FHANDF.was(Z.wege),
    M = FMHAND.maesse(B),
    F = FHANDF.hoehen(B),
    D = FSTATION.L.find(q => q.id === 'handfraes'),
    c = { Z, B, M, F, O: FMHAND.ORT(B), was: W, P: W.plan, R: W.rille && B.rille, K: W.kante || (W.plan && W.brechen), S: W.schraeg && B.unten === 'schweizer', SPANN: FMHAND.SPANN(B), KABEL: FMHAND.KABEL(M), GALGEN: FMHAND.GALGEN(M), SCH: FHANDF.schlauch(B, W), L: [], W: null, ich: null, v0: [0, 0, 0] }; // prettier-ignore
  c.G = FHANDF.gaenge(B, W);
  c.nr = Object.fromEntries(c.G.map((g, i) => [g.id, i]));
  for (const [teil, , , , x] of D.schritte0(B, '', { wege: Z.wege })) {
    let t = 0;
    for (const [name, d, arg] of x.griffe) {
      c.L.push({ teil, name, d, arg, t });
      t += d;
    }
  }
  // how thick the wood on the table is, and how high it lies
  c.dick = mm(c.P ? F.oben : F.fertig);
  c.boden = H.bett + M.boden;
  c.STEH = M.y + 0.235;
  // the size before this one: from its holes the clamps come; one sheet goes or comes
  const V = FMHAND.vorher(B),
    legt = M.boden > 0.0005,
    Q = legt ? B : V;
  c.SPANN0 = FMHAND.SPANN(V);
  c.sheet = { B: Q, U: FMHAND.PLATTE(Q), haken: FMHAND.ABLAGE(Q), weg: !legt };
  c.rahmen = [B.l / 2000 - mm(B.ra - HM.huelse) + mm(HM.steg), B.b / 2000 - mm(B.ra - HM.huelse) + mm(HM.steg)];
  c.block = [B.l / 2000 - mm(HM.blockRand), B.b / 2000 - mm(HM.blockRand)];
  // so far a router's sole is over the wood it stands on, by the way of its cutter
  c.oben = { brechen: F.roh, kante: c.P ? F.oben : F.fertig, brechenU: F.oben, kanteU: F.fertig };
  return c;
}
// where the trolley waits, and on it the place this board has come from: in the garden's workshop as the plan says, on the workbench at his right behind him
function vomWagen(c) {
  const { Z, B } = c,
    S = Z.S || {},
    p = S.halle && S.halle.plan.ort.fraesplatz;
  if (c.wagenVon === (p || 'bank')) return c.wagen;
  c.wagenVon = p || 'bank';
  let w = [-1.2, 1.15, 0];
  if (p && p.wagen) {
    const a = p.az * D2R,
      x = p.wagen[0] - p.x,
      y = p.wagen[1] - p.y;
    w = [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), p.wagen[2] - p.az];
  }
  const n = FBLOCK.plan(B).n,
    q = FWAGEN.brett(n - 1, n, B),
    b = w[2] * D2R;
  c.steht = w;
  c.n = n;
  return (c.wagen = [w[0] + q[0] * cos(b) + q[1] * sin(b), w[1] - q[0] * sin(b) + q[1] * cos(b), q[2] + (c.dick - B.h / 1000) / 2, q[3] + w[2], 0, 0]); // prettier-ignore
}
const anfang = c => ({
  exz: c.SPANN0.map(q => [q[0], q[1], 0]), // the pins of both clamps, how far they are pulled out
  hebel: [0, 0], // 0 open, 1 shut
  unterlage: c.sheet.weg ? [...c.sheet.U.mitte, H.bett, 0, 0, 0] : c.sheet.haken.slice(),
  brett: vomWagen(c).slice(),
  daumen: 1, // on which face of the board his thumbs are
  keil: an(c.O.schale, 0, 0.012, 0.0095).concat(0, 0, 0),
  drin: false,
  besen: c.O.besen.slice(),
  probe: c.O.probe.slice(),
  lehre: c.O.lehre.slice(),
  weit: 0.03, // how far the caliper is open
  rahmen: c.O.rahmen.slice(),
  klotz: c.O.klotz.slice(),
  bx: c.M.park,
  by: 0,
  rille: c.O.rille.slice(),
  schraeg: c.O.schraeg.slice(),
  kante: c.O.kante.slice(),
  hub: { gross: 0, rille: 0, schraeg: 0 }, // 0 its springs hold it up, 1 it is pressed down
  ueber: { gross: 0, rille: 0, schraeg: 0 }, // so far its cutter stands above its last depth
  dreht: { gross: 0, rille: 0, schraeg: 0, kante: 0 },
  schlauch: c.SCH.erst, // which router has the hose; null: it is in his hand
  hose: null,
  schnitt: [0, 0], // so many of the ways are done, and so much of the next one
  brille: 0, // 0 they hang at the end of the boom, 1 he wears them
  ohr: 0,
  span: 1, // chips where the board will lie
  fliegt: null, // where they fly just now
});
// ---------------------------------------------------------------- where one takes hold ----------------------------------------------------------------
// both ends of the board: in the air the fingers go under it, low between the fences the palms press on them
function enden(c) {
  const { W, B } = c,
    P = W.brett,
    l = B.l / 2000,
    d = c.dick / 2,
    tief = P[2] - abs(cos(P[4] * D2R)) * d - (abs(sin(P[4] * D2R)) * B.b) / 2000 - c.boden,
    unten = tief < 0.02 && abs(sin(P[4] * D2R)) < 0.3 && abs(P[1] - c.M.mitte[1]) < 0.1 && P[2] < c.boden + 0.06;
  return [1, -1].map(s =>
    unten
      ? flach(an(P, s * l, 0.01, W.daumen * d * 0.35), [-s, 0, 0], [-0.1 * s, -0.75, -0.65])
      : rand(P, s * l, 0, 0, [-s, 0, 0], d, W.daumen)
  );
}
// its top edge while it stands upright on the fence behind
const oberkante = (c, x) => {
  const u = sin(c.W.brett[4] * D2R) > 0 ? 1 : -1;
  return rand(c.W.brett, x, (u * c.B.b) / 2000, 0, [0, -u, 0], c.dick / 2, -c.W.daumen);
};
// the two grips of a router
function griffAn(c, name) {
  const { W } = c;
  if (name === 'kante') {
    const [x, y, z] = W.kante;
    return [saeule(c, 1, [x, y, z + 0.043], 0.041), saeule(c, -1, [x, y, z + FMWERK.FR.griff], FMWERK.FR.r)];
  }
  const g = name === 'gross' ? GROSS : KLEIN,
    P = name === 'gross' ? [W.bx, W.by, H.flansch] : W[name],
    z = P[2] + (name === 'rille' ? mm(HM.acryl) : 0) + g.griff[2] + hoehe(W, name) + (name === 'gross' ? 0 : 0.012);
  return [1, -1].map(s => knauf([P[0] + s * g.griff[0], P[1], z], s, g.r));
}
const hoehe = (W, name) => HUB * (1 - W.hub[name]) + mm(W.ueber[name]);
const beide = (c, L) => ([c.ich.L, c.ich.R] = L);
// where the hose goes in, and the way out of there
const RAUS = (() => {
  const l = hypot(...GROSS.raus);
  return GROSS.raus.map(v => v / l);
})();
function stutzen(c, name) {
  const { W } = c;
  if (!name) return W.hose;
  const P = name === 'gross' ? [W.bx, W.by, H.flansch] : W[name],
    q = (name === 'gross' ? GROSS : KLEIN).port;
  return [P[0] + q[0], P[1] + q[1], P[2] + q[2] + (name === 'rille' ? mm(HM.acryl) : 0)];
}
const amSchlauch = (c, p, s) => ({ p: p.map((v, i) => v + RAUS[i] * 0.043), art: 'greif', r: 0.022, f: [0, RAUS[2] * -1, RAUS[1]], n: [-s, 0, 0] }); // prettier-ignore
const hebelEnde = (c, i) => {
  const [, , auf, zu] = c.SPANN[i],
    [x, y] = c.W.exz[i],
    a = mix(auf, zu, c.W.hebel[i]) * D2R;
  return [x + EX.hebel * 0.82 * cos(a), y + EX.hebel * 0.82 * sin(a), H.bett + EX.h + 0.004];
};
// he goes to [x, y, az] in this share of the time
function geh(c, k, x, y, az, a = 0, b = 0.6) {
  const [x0, y0, az0] = c.v0,
    w = teil(k, a, b);
  Object.assign(c.ich, { x: mix(x0, x, w), y: mix(y0, y, w), az: mix(az0, az, w) });
}
const legt = (c, name, L, k) => (c.W[name] = fahrt([[0, c.W[name]], ...L], k));
// where the board lies (hoch: on the block), how it is turned: 0 … 180
const imTisch = (c, kx, hoch = 0) => [c.M.mitte[0], c.M.mitte[1], c.boden + hoch + c.dick / 2, 0, kx, 0];
// upright on the fence behind
const hinten = (c, kx) => [c.M.mitte[0], c.M.ecke[1] - 0.006 - c.dick / 2, H.bett + mm(HM.wand) + c.B.b / 2000, 0, kx, 0]; // prettier-ignore
const imRahmen = c => [c.M.mitte[0], c.M.mitte[1], c.boden + mm(c.P ? c.F.oben : c.F.fertig), 0, 0, 0];
// k of the time → k of the way: every lane has its share of it, the first ones more, so that one sees how it goes
function bahnZeit(g, langsam) {
  const n = g.P.length / 2,
    T = [0],
    S = [0];
  for (let i = 0; i < n; i++) {
    const w = (langsam && [2.6, 1.8, 1.25][i]) || 1;
    T.push(T[T.length - 1] + w);
    S.push(g.S[2 * i + 1]);
    if (i === n - 1) break;
    T.push(T[T.length - 1] + 0.3 * w);
    S.push(g.S[2 * i + 2]);
  }
  const t = T[T.length - 1];
  return k => {
    const z = clamp(k, 0, 1) * t;
    let i = 1;
    while (i < T.length - 1 && z > T[i]) i++;
    return (S[i - 1] + (S[i] - S[i - 1]) * sanft((z - T[i - 1]) / (T[i] - T[i - 1]))) / g.d;
  };
}
// ---------------------------------------------------------------- the grips ----------------------------------------------------------------
const G = {
  // ---- once a block ----
  umstecken(c, k) {
    // both eccentrics out of the holes of the size before, into those of this one: the left hand the one in front, the right hand the other
    const { W, SPANN: S, SPANN0: V } = c;
    geh(c, k, 0.02, c.STEH - 0.02, 180, 0, 0.3);
    W.exz = [0, 1].map(i => fahrt([[0.2 + 0.12 * i, [V[i][0], V[i][1], 0]], [0.36 + 0.12 * i, [mix(V[i][0], S[i][0], 0.2), mix(V[i][1], S[i][1], 0.2), 0.045]], [0.58 + 0.12 * i, [mix(V[i][0], S[i][0], 0.95), mix(V[i][1], S[i][1], 0.95), 0.04]], [0.76 + 0.12 * i, [S[i][0], S[i][1], 0]]], k)); // prettier-ignore
    const hand = i => {
      const [x, y, z] = W.exz[i];
      return { p: [x, y + 0.004, H.bett + z + EX.h * 0.75], art: 'greif', r: EX.r * 0.8, f: [i ? 0.35 : -0.35, -0.55, -0.75], n: [0, -0.6, -0.8] }; // prettier-ignore
    };
    beide(c, [hand(0), hand(1)]);
    c.ich.an = [W.exz[0][0] * 0.5 + W.exz[1][0] * 0.5, 0.05, H.bett];
  },
  unterlage(c, k) {
    // the sheet for this size comes from its peg at the end of the table round the corner into the corner of the fences; or the one of the size before goes there
    const { W, M } = c,
      P = c.sheet,
      T = [...P.U.mitte, H.bett, 0, 0, 0],
      A = P.haken,
      weg = P.weg,
      L = [[0.3, A], [0.4, [A[0] - 0.07, A[1] + 0.02, A[2] + 0.035, 0, 0, 90]], [0.55, [A[0] - 0.06, 0.47, 1.0, 0, 12, 62]], [0.7, [-0.3, 0.46, 1.06, 0, 26, 18]], [0.84, [T[0], 0.12, 0.98, 0, 14, 0]], [0.96, T]], // prettier-ignore
      w = weg ? 1 - k : k,
      // he goes to the corner of the table and back
      [x, y, az] = fahrt([[0, [weg ? -0.46 : c.v0[0], weg ? c.STEH + 0.1 : c.v0[1], weg ? 206 : 180]], [0.26, [-0.52, c.STEH + 0.1, 210]], [0.45, [-0.48, c.STEH + 0.16, 205]], [0.75, [-0.12, c.STEH + 0.1, 184]], [1, [0, c.STEH, 180]]], w); // prettier-ignore
    Object.assign(c.ich, { x, y, az });
    W.unterlage = fahrt(L, w);
    // its upper edge while it hangs, its front one as it lies down
    const oben = rand(W.unterlage, P.U.l / 2, P.U.b * 0.25, P.U.d / 2, [-1, 0, 0], P.U.d / 2, 1),
      vorn = rand(W.unterlage, -0.02, P.U.b / 2, P.U.d / 2, [0, -1, 0], P.U.d / 2, 1);
    c.ich.R = griffe(w, [
      [0, 0.56, oben],
      [0.74, 1, vorn],
    ]);
    c.ich.L = w > 0.7 ? rand(W.unterlage, P.U.l / 2, 0.02, P.U.d / 2, [-1, 0, 0], P.U.d / 2, 1) : null;
    if (weg ? k > 0.94 : k < 0.12) c.ich.R = null;
    c.ich.an = W.unterlage.slice(0, 3);
  },
  probe(c, k) {
    // a piece left over in one hand, the caliper in the other: are the depths right?
    const { W, O } = c;
    geh(c, k, 0.2, c.STEH + 0.02, 176, 0, 0.3);
    W.probe = fahrt(
      [
        [0.24, O.probe],
        [0.44, [0.27, 0.27, 1.12, 0, 14, 0]],
        [1, [0.26, 0.28, 1.125, 0, 14, 0]],
      ],
      k
    );
    const m = [0.176, 0.285, 1.199, 90, 0, 90];
    W.lehre = fahrt(
      [
        [0.27, O.lehre],
        [0.47, [0.1, 0.3, 1.19, 86, 0, 80]],
        [0.58, m],
        [1, m],
      ],
      k
    );
    W.weit = mix(0.03, -0.0248, teil(k, 0.58, 0.68)) + 0.006 * (teil(k, 0.78, 0.82) - teil(k, 0.86, 0.9));
    c.ich.L = rand(W.probe, 0.06, 0, 0.0165, [-1, 0, 0], 0.0165, 1);
    c.ich.R = Object.assign(saeule(c, -1, an(W.lehre, W.weit, -0.006, 0.002), 0.009), k < 0.3 && { f: [0.2, -1, -0.4], n: [0.3, -0.35, -1] }); // prettier-ignore
    c.ich.an = W.probe.slice(0, 3);
  },
  probeweg(c, k) {
    const { W, O } = c;
    geh(c, k, 0.16, c.STEH, 178);
    legt(c, 'probe', [[0.72, O.probe]], k);
    legt(c, 'lehre', [[0.72, O.lehre]], k);
    W.weit = mix(-0.0248, 0.03, teil(k, 0.1, 0.5));
    c.ich.L = rand(W.probe, 0.06, 0, 0.0165, [-1, 0, 0], 0.0165, 1);
    c.ich.R = { p: an(W.lehre, 0, -0.006, 0.002), art: 'greif', r: 0.009, f: [0.2, -1, -0.4], n: [0.3, -0.35, -1] };
    c.ich.an = W.probe.slice(0, 3);
  },
  // ---- glasses, then the ear defenders, before the first cut; after the last board they go back ----
  auf: (c, k, was) => traegt(c, k, was, k),
  ab: (c, k, was) => traegt(c, k, was, 1 - k),
  // ---- the brush: the left hand has it, the right one holds the board if that stands behind ----
  besenher(c, k) {
    const { W, M } = c;
    geh(c, k, 0.1, c.STEH, 180);
    legt(
      c,
      'besen',
      [
        [0.42, c.O.besen],
        [1, [M.ecke[0] - 0.03, kehrY(c, 0), c.boden + 0.05, 0, 0, 0]],
      ],
      k
    );
    besenhand(c);
    haelt(c);
  },
  kehren(c, k) {
    // two lanes, away from the corner: what lies there would keep the board from its measure
    const { W, M } = c,
      x0 = M.ecke[0] - 0.03,
      x1 = M.ecke[0] - M.l + 0.03,
      lang = [[0, [x0, kehrY(c, 0), 0.012]], [0.08, [x0, kehrY(c, 0), 0]], [0.42, [x1, kehrY(c, 0) + 0.02, 0]], [0.5, [x1 + 0.06, kehrY(c, 1), 0.05]], [0.58, [x0, kehrY(c, 1), 0.012]], [0.62, [x0, kehrY(c, 1), 0]], [0.94, [x1, kehrY(c, 1), 0]], [1, [x1, kehrY(c, 1), 0.03]]], // prettier-ignore
      [x, y, z] = fahrt(lang, k);
    geh(c, k, 0.06, c.STEH, 180);
    W.besen = [x, y, c.boden + z, 10 * sin(k * 9), 0, 0];
    W.span = 1 - k;
    besenhand(c);
    haelt(c);
  },
  besenweg(c, k) {
    const { W, O } = c;
    W.span = 0;
    geh(c, k, 0.1, c.STEH, 180);
    legt(
      c,
      'besen',
      [
        [0.3, [0.4, 0.27, 0.98, 0, 0, 0]],
        [0.72, O.besen],
      ],
      k
    );
    besenhand(c);
    haelt(c);
  },
  // ---- the blank from the trolley into its corner ----
  zumwagen(c, k) {
    const s = stand(c);
    geh(c, k, s.x, s.y, s.az, 0, 1);
    c.ich.L = c.ich.R = null;
    c.ich.an = c.W.brett.slice(0, 3);
  },
  nehmen(c, k) {
    const { W } = c,
      s = stand(c);
    geh(c, k, s.x, s.y, s.az);
    const A = W.brett;
    W.brett = fahrt(
      [
        [0.5, A],
        [1, [A[0] + s.hin[0] * -0.12, A[1] + s.hin[1] * -0.12, A[2] + 0.17, A[3], 0, 0]],
      ],
      k
    );
    beide(c, laengs(c, s));
    c.ich.an = W.brett.slice(0, 3);
  },
  bringen(c, k) {
    const { W, M } = c,
      s = stand(c),
      A = W.brett,
      ziel = [M.mitte[0] * 0.6, c.STEH + 0.03];
    geh(c, k, ziel[0], ziel[1], 180, 0, 0.92);
    // before his body all the way: it stays as it lies, he turns under it
    const a = c.ich.az * D2R,
      vor = [c.ich.x + 0.41 * sin(a), c.ich.y + 0.41 * cos(a)],
      w = teil(k, 0.1, 0.5);
    W.brett = [mix(A[0], vor[0], w), mix(A[1], vor[1], w), mix(A[2], 1.07, teil(k, 0, 0.5)), nah(A[3], 0) * (1 - teil(k, 0.2, 0.8)), 0, 0]; // prettier-ignore
    const quer = laengs(c, s),
      end = enden(c);
    c.ich.L = griffe(k, [
      [0, 0.32, quer[0]],
      [0.5, 1, end[0]],
    ]);
    c.ich.R = griffe(k, [
      [0, 0.52, quer[1]],
      [0.7, 1, end[1]],
    ]);
    c.ich.an = W.brett.slice(0, 3);
  },
  einlegen(c, k) {
    // its far edge first, against the rim behind; then it goes down
    const { W, M } = c,
      z = c.boden + c.dick / 2;
    geh(c, k, M.mitte[0] * 0.8, c.STEH - 0.02, 180);
    legt(c, 'brett', [[0.45, [M.mitte[0] - 0.004, M.mitte[1] + 0.02, z + 0.085, 0, 9, 0]], [0.72, [M.mitte[0] - 0.003, M.mitte[1] + 0.0035, z + 0.02, 0, 5, 0]], [0.95, [M.mitte[0] - 0.0026, M.mitte[1] + 0.0026, z, 0, 0, 0]]], k); // prettier-ignore
    beide(c, enden(c));
    c.ich.an = W.brett.slice(0, 3);
  },
  ecke(c, k) {
    const { W, M, B } = c,
      s = teil(k, 0.35, 0.8),
      kx = W.brett[4] > 90 ? 180 : 0,
      Q = imTisch(c, kx);
    geh(c, k, M.mitte[0] * 0.8, c.STEH - 0.02, 180);
    W.brett = [Q[0] - 0.0026 * (1 - s), Q[1] + 0.0026 * (1 - s), Q[2], 0, kx, 0];
    // the left one from the front, the right one from its end
    const zo = c.boden + c.dick * 0.72;
    c.ich.L = flach([Q[0] + B.l * 0.0002, Q[1] + B.b / 2000 + 0.004, zo], [0, -1, 0], [-0.75, -0.1, -0.65]);
    c.ich.R = flach([Q[0] - B.l / 2000 - 0.004, Q[1] + 0.03, zo], [1, 0, 0], [0.1, -0.75, -0.65]);
    c.ich.an = [...Q.slice(0, 2), c.boden];
  },
  wackeln(c, k) {
    // pressed on two corners across from each other, there and back: does it rock?
    const { W, M, B } = c,
      Q = imTisch(c, 0),
      w = 0.32 * sin(clamp((k - 0.25) / 0.6, 0, 1) * 4 * PI),
      x = B.l / 2000 - 0.045,
      y = B.b / 2000 - 0.04;
    geh(c, k, M.mitte[0] * 0.8, c.STEH - 0.04, 180);
    W.brett = [Q[0], Q[1], Q[2] + 0.0006, 0, w * 0.8, -w * 0.6];
    const zo = P => P + 0.004;
    c.ich.L = flach(an(W.brett, x, -y * 0.3, zo(c.roh / 2)));
    c.ich.R = flach(an(W.brett, -x, y * 0.8, zo(c.roh / 2)));
    c.ich.an = [Q[0], Q[1], c.boden];
  },
  keil(c, k) {
    // a thin wedge out of its tray, from the front under the corner that is in the air; the right hand holds the other one down
    const { W, M, B, O } = c,
      Q = imTisch(c, 0),
      A = an(O.schale, 0, 0.012, 0.0095).concat(0, 0, 0),
      x = M.ecke[0] - 0.04,
      y = M.ecke[1] + M.b;
    geh(c, k, 0.14, c.STEH - 0.01, 180);
    W.brett = Q;
    W.drin = true;
    W.keil = fahrt([[0.2, A], [0.3, [A[0] - 0.02, A[1] + 0.02, A[2] + 0.06, 0, 0, 0]], [0.55, [x, y + 0.1, c.boden + 0.03, 270, 0, 0]], [0.66, [x, y + 0.055, c.boden + 0.0004, 270, 0, 0]], [0.86, [x, y - 0.018, c.boden + 0.0004, 270, 0, 0]]], k); // prettier-ignore
    c.ich.L = griffe(k, [[0, 0.9, { p: an(W.keil, 0.026, 0, 0.006), art: 'kante', f: [-0.15, -1, -0.45], n: [0, -0.4, -1] }], [1, 1, flach(an(Q, B.l / 2000 - 0.06, B.b / 2000 - 0.05, c.roh / 2 + 0.004))]]); // prettier-ignore
    c.ich.R = flach(an(Q, -B.l / 2000 + 0.07, 0.02, c.roh / 2 + 0.004));
    c.ich.an = W.keil.slice(0, 3);
  },
  spannen(c, k) {
    const { W, M } = c;
    geh(c, k, M.mitte[0] * 0.8, c.STEH, 180);
    W.brett = imTisch(c, W.brett[4] > 90 ? 180 : 0);
    W.hebel = [teil(k, 0.22, 0.52), teil(k, 0.56, 0.86)];
    c.ich.L = finger(hebelEnde(c, 0));
    c.ich.R = finger(hebelEnde(c, 1));
    c.ich.an = [M.mitte[0], M.mitte[1] + 0.1, c.boden];
  },
  loesen(c, k) {
    const { W, M } = c;
    geh(c, k, M.mitte[0] * 0.8, c.STEH, 180);
    W.hebel = [1 - teil(k, 0.45, 0.75), 1 - teil(k, 0.3, 0.6)];
    c.ich.L = finger(hebelEnde(c, 0));
    c.ich.R = finger(hebelEnde(c, 1));
    c.ich.an = [M.mitte[0], M.mitte[1] + 0.1, c.boden];
  },
  keilweg(c, k) {
    // out with the wedge: on the planed face it lies flat by itself
    const { W, M, O } = c,
      A = an(O.schale, 0, 0.012, 0.0095).concat(0, 0, 0),
      x = M.ecke[0] - 0.04,
      y = M.ecke[1] + M.b;
    geh(c, k, 0.14, c.STEH, 180);
    W.keil = fahrt([[0.28, [x, y - 0.018, c.boden + 0.0004, 270, 0, 0]], [0.48, [x, y + 0.08, c.boden + 0.012, 270, 0, 0]], [0.9, A]], k); // prettier-ignore
    W.drin = k < 0.9;
    c.ich.L = { p: an(W.keil, 0.026, 0, 0.006), art: 'kante', f: [-0.15, -1, -0.45], n: [0, -0.4, -1] };
    c.ich.R = null;
    c.ich.an = W.keil.slice(0, 3);
  },
  // ---- the board stands up behind, is laid down again with its other face up, or goes onto the block ----
  aufstellen(c, k, hand) {
    const { W, M } = c,
      A = W.brett,
      kx = A[4] > 90 ? 180 : 0,
      Q = hinten(c, kx + 90);
    W.daumen = kx ? -1 : 1;
    geh(c, k, M.mitte[0] * 0.6 + (hand === 'l' ? -0.1 : 0.06), c.STEH - 0.02, 180, 0.2, 0.9);
    W.brett = fahrt([[0.12, A], [0.34, [Q[0], A[1] + 0.02, A[2] + 0.07, 0, kx + 8, 0]], [0.66, [Q[0], mix(A[1], Q[1], 0.7), Q[2] + 0.07, 0, kx + 78, 0]], [0.86, Q]], k); // prettier-ignore
    W.span = max(W.span, teil(k, 0.12, 0.4));
    const [l, r] = enden(c),
      los = teil(k, 0.9, 1);
    c.halt = hand;
    // one hand goes to its upper edge and stays there, the other one is free
    c.ich.L = hand === 'l' ? misch(l, oberkante(c, 0.12), los) : l;
    c.ich.R = hand === 'l' ? r : misch(r, oberkante(c, -0.12), los);
    c.ich.an = W.brett.slice(0, 3);
  },
  umlegen(c, k) {
    const { W, M } = c,
      A = hinten(c, 90),
      Q = imTisch(c, 180);
    geh(c, k, M.mitte[0] * 0.8, c.STEH + 0.02, 180);
    W.brett = fahrt([[0.16, A], [0.38, [Q[0], -0.04, A[2] + 0.075, 0, 100, 0]], [0.66, [Q[0] - 0.003, Q[1] + 0.03, c.boden + 0.15, 0, 158, 0]], [0.95, [Q[0] - 0.0026, Q[1] + 0.0026, Q[2], 0, 180, 0]]], k); // prettier-ignore
    c.halt = null;
    beide(c, enden(c));
    c.ich.an = W.brett.slice(0, 3);
  },
  klotzher(c, k) {
    // the board stands behind, the left hand has it; the right one takes the block off its pegs and lays it down there
    const { W, M, O } = c;
    geh(c, k, mix(O.klotz[0], M.mitte[0], teil(k, 0.4, 0.8)) * 0.42, c.STEH + 0.03, 180, 0, 0.35);
    const A = O.klotz;
    W.klotz = fahrt([[0.24, A], [0.36, [A[0] + 0.02, A[1] + 0.075, A[2] + 0.05, 0, 88, 0]], [0.58, [A[0] * 0.5, 0.24, 1.0, 0, 50, 0]], [0.82, [M.mitte[0], M.mitte[1] + 0.006, c.boden + 0.04, 0, 6, 0]], [0.95, [M.mitte[0], M.mitte[1], c.boden, 0, 0, 0]]], k); // prettier-ignore
    haelt(c);
    c.ich.R = klotzhand(c);
    c.ich.an = W.klotz.slice(0, 3);
  },
  auflegen(c, k) {
    const { W, M } = c,
      Q = imTisch(c, 180, mm(HM.block)),
      A = W.brett;
    geh(c, k, M.mitte[0] * 0.8, c.STEH, 180);
    W.brett = A[4] > 181 ? fahrt([[0.2, A], [0.42, [Q[0], -0.03, A[2] + 0.07, 0, 262, 0]], [0.7, [Q[0], Q[1] + 0.02, Q[2] + 0.1, 0, 202, 0]], [0.93, Q]], k) : fahrt([[0, A], [0.5, [Q[0], Q[1] + 0.05, Q[2] + 0.12, 0, 180, 0]], [0.93, Q]], k); // prettier-ignore
    c.halt = null;
    W.daumen = -1;
    beide(c, enden(c));
    c.ich.an = W.brett.slice(0, 3);
  },
  klotzweg(c, k) {
    const { W, O } = c,
      A = W.klotz,
      E = O.klotz;
    geh(c, k, mix(0, E[0], 0.45), c.STEH + 0.03, 180, 0.1, 0.7);
    W.klotz = fahrt([[0.18, A], [0.4, [A[0] * 0.5 + E[0] * 0.3, 0.22, 1.0, 0, 45, 0]], [0.72, [E[0] + 0.02, E[1] + 0.075, E[2] + 0.05, 0, 88, 0]], [0.94, E]], k); // prettier-ignore
    c.ich.L = null;
    c.ich.R = klotzhand(c);
    c.ich.an = W.klotz.slice(0, 3);
  },
  // ---- their small router: once round the board ----
  kantenfraese(c, k) {
    const { W, O } = c,
      Q = kantenort(c, naechster(c), 0);
    geh(c, k, 0.18, c.STEH, 180);
    legt(c, 'kante', [[0.34, O.kante], [0.52, [O.kante[0] - 0.05, O.kante[1] + 0.03, Q[2] + 0.07, 0, 0, 0]], [0.92, Q]], k); // prettier-ignore
    W.dreht.kante = teil(k, 0.8, 1);
    beide(c, griffAn(c, 'kante'));
    c.ich.an = W.kante.slice(0, 3);
  },
  rundK(c, k, id) {
    const { W } = c,
      i = c.nr[id],
      s = sanft(k);
    W.kante = kantenort(c, id, s);
    W.schnitt = [i, s];
    if (k >= 1) W.schnitt = [i + 1, 0];
    W.dreht.kante = 1;
    c.ich.x = 0.06 + 0.45 * W.kante[0];
    c.ich.y = c.STEH - 0.02;
    beide(c, griffAn(c, 'kante'));
    c.ich.an = W.kante.slice(0, 3);
    fliegt(c, 'kante', W.kante, c.G[i], s);
  },
  kanteweg(c, k) {
    const { W, O } = c,
      A = W.kante;
    geh(c, k, 0.18, c.STEH, 180);
    legt(
      c,
      'kante',
      [
        [0.12, A],
        [0.32, [A[0] + 0.08, A[1] + 0.05, A[2] + 0.08, 0, 0, 0]],
        [0.8, O.kante],
      ],
      k
    );
    W.dreht.kante = 1 - teil(k, 0, 0.5);
    beide(c, griffAn(c, 'kante'));
    c.ich.an = W.kante.slice(0, 3);
  },
  // ---- the big one on its bridge ----
  gross(c, k) {
    geh(c, k, c.W.bx * 0.62, c.STEH, 184);
    beide(c, griffAn(c, 'gross'));
    c.ich.an = [c.W.bx, 0, H.flansch + 0.1];
  },
  bruecke(c, k) {
    const { W, M } = c,
      p = c.G[c.nr[naechster(c)]].P[0],
      s = teil(k, 0.12, 1);
    W.bx = mix(M.park, M.mitte[0] + mm(p[0]), s);
    W.by = mix(0, M.mitte[1] + mm(p[1]), s);
    W.dreht.gross = teil(k, 0, 0.3);
    amGrossen(c);
  },
  tauchen(c, k) {
    c.W.hub.gross = teil(k, 0.1, 0.85);
    amGrossen(c);
  },
  bahnen(c, k, id) {
    const { W, M } = c,
      i = c.nr[id],
      g = c.G[i],
      s = (g.zeit ||= bahnZeit(g, id === 'planen'))(k),
      [x, y] = FHANDF.auf(g, s);
    W.bx = M.mitte[0] + mm(x);
    W.by = M.mitte[1] + mm(y);
    W.schnitt = k >= 1 ? [i + 1, 0] : [i, s];
    amGrossen(c);
    fliegt(c, 'gross', [W.bx, W.by, H.flansch], g, s);
  },
  hoch(c, k) {
    c.W.hub.gross = 1 - teil(k, 0.05, 0.6);
    c.W.dreht.gross = 1 - teil(k, 0.55, 1.6);
    amGrossen(c);
  },
  parken(c, k) {
    const { W, M } = c,
      s = teil(k, 0, 0.9);
    W.dreht.gross = 0.75 * (1 - teil(k, 0, 0.8));
    W.bx = mix(W.bx, M.park, s);
    W.by = mix(W.by, 0, s);
    amGrossen(c);
  },
  // ---- the frame, on it the second router ----
  rahmenher(c, k) {
    const { W, O } = c,
      A = O.rahmen,
      Q = imRahmen(c);
    Object.assign(c.ich, (([x, y, az]) => ({ x, y, az }))(fahrt([[0, c.v0], [0.24, [A[0] - 0.1, c.STEH + 0.16, 178]], [0.45, [A[0] - 0.16, c.STEH + 0.24, 180]], [0.75, [0.04, c.STEH + 0.06, 180]], [1, [0.03, c.STEH, 180]]], k))); // prettier-ignore
    W.rahmen = fahrt([[0.27, A], [0.4, [A[0] - 0.01, A[1] + 0.13, A[2] + 0.03, 0, 88, 0]], [0.56, [A[0] - 0.27, 0.47, 1.02, 0, 70, 0]], [0.7, [Q[0] + 0.05, 0.27, 1.16, 0, 30, 0]], [0.86, [Q[0], Q[1] + 0.004, Q[2] + 0.045, 0, 3, 0]], [0.97, Q]], k); // prettier-ignore
    beide(c, rahmenhand(c));
    c.ich.an = W.rahmen.slice(0, 3);
  },
  rahmenweg(c, k) {
    const { W, O } = c,
      A = imRahmen(c),
      E = O.rahmen;
    Object.assign(c.ich, (([x, y, az]) => ({ x, y, az }))(fahrt([[0, c.v0], [0.22, [0.04, c.STEH + 0.02, 180]], [0.55, [0.2, c.STEH + 0.22, 180]], [0.8, [E[0] - 0.12, c.STEH + 0.2, 179]], [1, [E[0] - 0.14, c.STEH + 0.14, 179]]], k))); // prettier-ignore
    W.rahmen = fahrt([[0.16, A], [0.32, [A[0], A[1] + 0.03, A[2] + 0.09, 0, 8, 0]], [0.5, [A[0] + 0.1, 0.28, 1.16, 0, 34, 0]], [0.66, [E[0] - 0.24, 0.48, 1.0, 0, 74, 0]], [0.84, [E[0] - 0.01, E[1] + 0.12, E[2] + 0.03, 0, 88, 0]], [0.97, E]], k); // prettier-ignore
    beide(c, rahmenhand(c));
    c.ich.an = W.rahmen.slice(0, 3);
  },
  rillefraese(c, k) {
    const { W, O } = c,
      Q = kleinOrt(c, 'rille', 0),
      A = O.rille;
    geh(c, k, mix(A[0], Q[0], teil(k, 0.4, 0.95)) * 0.72, c.STEH - 0.03, 180, 0, 0.3);
    W.rille = fahrt([[0.3, A], [0.46, [A[0] - 0.02, A[1] + 0.03, A[2] + 0.12, 0, 0, 0]], [0.76, [Q[0] + 0.03, Q[1], Q[2] + 0.06, 0, 0, 0]], [0.95, Q]], k); // prettier-ignore
    beide(c, griffAn(c, 'rille'));
    c.ich.an = W.rille.slice(0, 3);
  },
  tauchR(c, k) {
    taucht(c, k, 'rille');
  },
  rundR(c, k) {
    rundum(c, k, 'rille', 'rille');
  },
  hochR(c, k) {
    steigt(c, k, 'rille');
  },
  rilleweg(c, k) {
    const { W, O } = c,
      A = W.rille,
      E = O.rille;
    W.dreht.rille = 0;
    geh(c, k, E[0] * 0.55, c.STEH - 0.02, 180, 0.2, 0.7);
    W.rille = fahrt([[0.1, A], [0.32, [A[0] + 0.05, A[1] - 0.03, A[2] + 0.08, 0, 0, 0]], [0.66, [E[0] - 0.01, E[1] + 0.02, E[2] + 0.1, 0, 0, 0]], [0.9, E]], k); // prettier-ignore
    beide(c, griffAn(c, 'rille'));
    c.ich.an = W.rille.slice(0, 3);
  },
  // ---- the third one, round the board on its block ----
  schraegfraese(c, k) {
    const { W, O } = c,
      Q = kleinOrt(c, 'schraeg', 0),
      A = O.schraeg;
    geh(c, k, mix(A[0], Q[0], teil(k, 0.4, 0.95)) * 0.72, c.STEH + 0.02, 180, 0, 0.3);
    W.schraeg = fahrt([[0.3, A], [0.46, [A[0] - 0.03, A[1] + 0.02, A[2] + 0.13, 0, 0, 0]], [0.76, [Q[0] + 0.03, Q[1], Q[2] + 0.06, 0, 0, 0]], [0.95, Q]], k); // prettier-ignore
    beide(c, griffAn(c, 'schraeg'));
    c.ich.an = W.schraeg.slice(0, 3);
  },
  tauchS(c, k) {
    taucht(c, k, 'schraeg');
  },
  rundS(c, k) {
    rundum(c, k, 'schraeg', 'schraeg');
  },
  hochS(c, k) {
    steigt(c, k, 'schraeg');
  },
  schraegweg(c, k) {
    const { W, O } = c,
      A = W.schraeg,
      E = O.schraeg;
    W.dreht.schraeg = 0;
    geh(c, k, E[0] * 0.6, c.STEH + 0.02, 180, 0.2, 0.7);
    W.schraeg = fahrt([[0.1, A], [0.34, [A[0] + 0.08, A[1] + 0.02, A[2] + 0.09, 0, 0, 0]], [0.66, [E[0] - 0.02, E[1] + 0.01, E[2] + 0.11, 0, 0, 0]], [0.9, E]], k); // prettier-ignore
    beide(c, griffAn(c, 'schraeg'));
    c.ich.an = W.schraeg.slice(0, 3);
  },
  // ---- one hose for all of them: off here, on there ----
  schlauch(c, k, ziel) {
    const { W } = c,
      von = W.schlauch,
      A = stutzen(c, von),
      E = stutzen(c, ziel),
      s = A[0] > 0.32 ? 1 : -1, // (what is far to his left the left hand takes)
      ab = (p, w) => p.map((v, i) => v + RAUS[i] * w),
      M1 = [mix(A[0], E[0], 0.5), mix(A[1], E[1], 0.5) + 0.05, max(A[2], E[2]) + 0.13];
    const p = fahrt(
      [
        [0.26, A],
        [0.38, ab(A, 0.075)],
        [0.56, M1],
        [0.74, ab(E, 0.075)],
        [0.86, E],
      ],
      k
    );
    W.hose = p;
    W.schlauch = k < 0.26 ? von : k >= 0.86 ? ziel : null;
    geh(c, k, mix(clamp(A[0], -0.45, 0.6) * 0.5, clamp(E[0], -0.45, 0.6) * 0.5, teil(k, 0.3, 0.75)), c.STEH - 0.02, 180, 0, 0.26); // prettier-ignore
    const h = amSchlauch(c, k < 0.26 ? A : p, s),
      steht = griffAn(c, ziel === 'gross' ? 'gross' : ziel)[s > 0 ? 1 : 0];
    if (s > 0) beide(c, [h, steht]);
    else beide(c, [ziel === 'gross' ? griffAn(c, von)[0] : steht, h]);
    c.ich.an = p;
  },
  // ---- off, onto the trolley ----
  abheben(c, k) {
    const { W, M } = c,
      A = W.brett;
    W.daumen = A[4] > 90 ? -1 : 1;
    geh(c, k, M.mitte[0] * 0.8, c.STEH, 180);
    legt(
      c,
      'brett',
      [
        [0.3, A],
        [1, [M.mitte[0], 0.17, 1.08, 0, A[4], 0]],
      ],
      k
    );
    beide(c, enden(c));
    c.ich.an = W.brett.slice(0, 3);
  },
  ablegen(c, k) {
    // the way it came, back onto its place there
    const { W } = c,
      s = stand(c),
      A = W.brett,
      E = c.wagen,
      kx = A[4] > 90 ? 180 : 0,
      w = teil(k, 0.12, 0.62);
    geh(c, k, s.x, s.y, s.az, 0, 0.6);
    const a = c.ich.az * D2R,
      vor = [c.ich.x + 0.41 * sin(a), c.ich.y + 0.41 * cos(a)],
      auf = teil(k, 0.55, 0.78),
      ab = teil(k, 0.72, 0.9),
      x = mix(mix(A[0], vor[0], teil(k, 0, 0.3)), E[0], auf),
      y = mix(mix(A[1], vor[1], teil(k, 0, 0.3)), E[1], auf);
    W.brett = [x, y, mix(1.08, E[2] + 0.12, auf) - 0.12 * ab, nah(E[3], 0) * (kx ? -1 : 1) * w, kx, 0];
    if (k >= 0.9) W.brett[2] = E[2];
    const quer = laengs(c, s),
      end = enden(c);
    c.ich.L = griffe(k, [
      [0, 0.24, end[0]],
      [0.4, 1, quer[0]],
    ]);
    c.ich.R = griffe(k, [
      [0, 0.42, end[1]],
      [0.56, 1, quer[1]],
    ]);
    c.ich.an = W.brett.slice(0, 3);
  },
  heim(c, k) {
    geh(c, k, 0, c.STEH + 0.02, 180, 0, 1);
    c.ich.L = c.ich.R = null;
    c.ich.an = [0, 0, c.boden];
  },
};
// ---------------------------------------------------------------- what he wears ----------------------------------------------------------------
// Where his head is only his figure knows, once its pose of this picture is worked out: it calls c.nach, and glasses and ear defenders go to where they sit, whatever he does. His hands
// take them by what the picture before has said.
//   so far their zeros are from the joint of his head (metres, his own: right, forward, up), how wide and how high the ear defenders are drawn for him
const KOPF = {
  player_m: { brille: [0, 0.113, 0.1], ohr: [0, 0.002, 0.085], b: 1, h: 1 },
  player_christoph: { brille: [0, 0.107, 0.107], ohr: [0, 0.002, 0.08], b: 0.9, h: 0.95 },
};
const _m = new THREE.Matrix4(),
  _x = v3(),
  _y = v3(),
  _z = v3(),
  _s = v3(),
  _w = v3(),
  _r = new THREE.Quaternion();
const kopf = c =>
  c.kopf ||
  // (nobody has said it yet: he stands upright)
  (c.kopf = {
    p: ort(c.ich.x + 0.03 * sin(c.ich.az * D2R), c.ich.y + 0.03 * cos(c.ich.az * D2R), 1.56, v3()),
    q: new THREE.Quaternion().copy(lage([0, 0, 0, c.ich.az])),
    m: KOPF.player_m,
  });
// k: 0 at the end of the boom, 1 on his head; between them before his chest, then past his face or over his crown → p, q in three's frame of the scene, s how wide and high, offen the arms
function wo(c, was, k, out) {
  const K = kopf(c),
    ohr = was === 'ohr',
    { ich, O } = c,
    a = ich.az * D2R,
    A = fahrt([[0.2, O[was].slice(0, 4)], [0.52, [ich.x + 0.36 * sin(a), ich.y + 0.36 * cos(a), ohr ? 1.6 : 1.46, ich.az]]], k), // prettier-ignore
    S = K.m[was],
    V = fahrt(ohr ? [[0.46, [0, 0.3, 0.12]], [0.7, [0, 0.07, S[2] + 0.17]], [0.88, S]] : [[0.46, [0, 0.33, 0.0]], [0.72, [0, 0.25, S[2] - 0.01]], [0.88, S]], k), // prettier-ignore
    w = teil(k, 0.44, 0.66);
  ort(A[0], A[1], A[2], out.p).lerp(
    ort(...V, _w)
      .applyQuaternion(K.q)
      .add(K.p),
    w
  );
  out.q.copy(lage([0, 0, 0, A[3]])).slerp(K.q, w);
  // (over his crown he pulls the cups apart)
  out.s = ohr ? [mix(1, K.m.b, w) * (1 + 0.13 * (teil(k, 0.5, 0.62) - teil(k, 0.8, 0.9))), mix(1, K.m.h, w)] : [1, 1];
  out.offen = teil(k, 0.32, 0.5);
  return out;
}
const WO = { p: v3(), q: new THREE.Quaternion(), s: [1, 1], offen: 0 };
function traegt(c, k, was, w) {
  const ohr = was === 'ohr';
  c.W[was] = w;
  geh(c, k, 0.12, c.STEH + 0.01, 180, 0, 0.3);
  const P = wo(c, was, w, WO),
    // a place on it, a direction of it, in the frame of the scene
    auf = (x, y, z) => (ort(x * P.s[0], y, z * P.s[1], _w).applyQuaternion(P.q).add(P.p), [_w.x, -_w.z, _w.y]),
    zu = (x, y, z) => (ort(x, y, z, _w).applyQuaternion(P.q), [_w.x, -_w.z, _w.y]),
    hand = s =>
      ohr
        ? { p: auf(s * 0.127, 0, -0.004), art: 'greif', r: 0.045, f: zu(0, 0.25, 0.95), n: zu(-s, 0, 0) }
        : { p: auf(s * FMHAND.TRAGE.scharnier, -0.012, 0.012), art: 'kante', f: zu(-s * 0.3, 0.55, 0.75), n: zu(-s * 0.8, -0.1, 0.1) }; // prettier-ignore
  // (his left hand takes the cup that hangs towards him, his right one the glasses; the other hand comes before his chest)
  c.ich.L = w < 0.95 && (ohr ? w > 0.02 : w > 0.36) ? hand(-1) : null;
  c.ich.R = w < 0.95 && (ohr ? w > 0.4 : w > 0.02) ? hand(1) : null;
  const a = c.ich.az * D2R,
    n = teil(w, 0.4, 0.6),
    p = auf(0, 0, 0);
  c.ich.an = [mix(p[0], c.ich.x + 2 * sin(a), n), mix(p[1], c.ich.y + 2 * cos(a), n), mix(p[2], 1.35, n)];
}
function sitzt(c) {
  const { d, W } = c;
  for (const was of ['brille', 'ohr']) {
    const o = d[was],
      P = wo(c, was, W[was], WO);
    o.position.copy(P.p);
    o.quaternion.copy(P.q);
    o.scale.set(P.s[0], P.s[1], 1);
    if (was === 'ohr') continue;
    const { zu, auf } = FMHAND.BUEGEL;
    d.buegel.forEach((g, i) => (g.rotation.y = (i ? -1 : 1) * -mix(zu, auf, P.offen) * D2R));
  }
}
// f: the figure. Its head in the frame of the scene, the axes of the head as he looks: right, up, backwards
function amKopf(Z) {
  const { c } = Z.d;
  return f => {
    const R = f.rig,
      K = c.kopf || (c.kopf = { p: v3(), q: new THREE.Quaternion() }),
      b = R && R.n.Head.b;
    if (!b) return;
    b.updateWorldMatrix(true, false);
    _m.copy(Z.G.matrixWorld).invert().multiply(b.matrixWorld).decompose(K.p, K.q, _s);
    _y.copy(R.scheitel);
    _z.copy(R.nase).negate();
    _x.crossVectors(_y, _z);
    K.q.multiply(_r.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)));
    K.m = KOPF[f.person.figur] || KOPF.player_m;
    for (const o of [c.d.brille, c.d.ohr]) o.visible = true;
    sitzt(c);
  };
}
// ---------------------------------------------------------------- what several of them need ----------------------------------------------------------------
const nah = (w, z) => ((((w - z) % 180) + 270) % 180) - 90; // (a board turned by half a turn looks the same)
const kehrY = (c, i) => (i ? c.M.ecke[1] + c.M.b - 0.03 : c.M.ecke[1] + 0.128);
function besenhand(c) {
  const P = c.W.besen;
  c.ich.L = {
    p: an(P, 0, 0.105, 0.047),
    art: 'greif',
    r: 0.012,
    f: nach(P, 0.1, -0.5, -0.86),
    n: nach(P, -1, 0, -0.1),
  };
  c.ich.an = P.slice(0, 3);
}
// one hand on the upper edge of the board, while it stands behind
function haelt(c) {
  if (c.halt === 'l') c.ich.L = oberkante(c, 0.12);
  else c.ich.R = c.halt === 'r' ? oberkante(c, -0.12) : null;
}
const klotzhand = c => rand(c.W.klotz, 0.02, c.block[1], mm(HM.block) / 2, [0, -1, 0], mm(HM.block) / 2, -1);
const rahmenhand = c => [1, -1].map(s => rand(c.W.rahmen, s * c.rahmen[0], 0.02, 0.006, [-s, 0, 0], 0.006, -1));
// before the trolley: where he stands, which way the board lies from him
function stand(c) {
  const [x, y] = c.wagen,
    dx = -0.1 - x,
    dy = 0.92 - y,
    l = hypot(dx, dy) || 1,
    // (straight before its side)
    q = abs(dx) > abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)],
    hin = [-q[0], -q[1]],
    w = c.B.l / 2000 + 0.36;
  return { x: x + q[0] * w, y: y + q[1] * w, az: (atan2(hin[0], hin[1]) / D2R + 360) % 360, hin, l };
}
// its two long sides, near the end that is towards him
function laengs(c, s) {
  const { W, B } = c,
    P = W.brett,
    d = c.dick / 2,
    li = [-s.hin[1], s.hin[0]], // to his left
    // the board's own axes, seen from above
    X = nach(P, 1, 0, 0),
    Y = nach(P, 0, 1, 0),
    vorn = -(X[0] * s.hin[0] + X[1] * s.hin[1]) > 0 ? 1 : -1,
    links = Y[0] * li[0] + Y[1] * li[1] > 0 ? 1 : -1;
  return [1, -1].map(v => rand(P, vorn * B.l * 0.0002, (v * links * B.b) / 2000, 0, [0, -v * links, 0], d, W.daumen)); // prettier-ignore
}
const naechster = c => c.G[min(c.G.length - 1, c.W.schnitt[0])].id;
// where a small router stands: its sole on the wood, by the way of its cutter
function kantenort(c, id, s) {
  const p = FHANDF.auf(c.G[c.nr[id]], s);
  return [c.M.mitte[0] + mm(p[0]), c.M.mitte[1] + mm(p[1]), c.boden + mm(c.oben[id]), 0, 0, 0];
}
function kleinOrt(c, name, s) {
  const p = FHANDF.auf(c.G[c.nr[name]], s),
    z = name === 'rille' ? imRahmen(c)[2] + mm(HM.rahmen) : c.boden + mm(HM.block + c.F.fertig);
  return [c.M.mitte[0] + mm(p[0]), c.M.mitte[1] + mm(p[1]), z, 0, 0, 0];
}
// so far the cutter is above the depth of its last round
const drueber = (c, name, z) => z - min(...c.G[c.nr[name]].P.map(p => p[2]));
function taucht(c, k, name) {
  const { W } = c,
    g = c.G[c.nr[name]];
  W[name] = kleinOrt(c, name, 0);
  W.dreht[name] = teil(k, 0.1, 0.5);
  W.hub[name] = teil(k, 0.5, 0.95);
  W.ueber[name] = drueber(c, name, g.P[0][2]);
  geh(c, k, W[name][0] * 0.6, c.STEH - 0.02, 180);
  beide(c, griffAn(c, name));
  c.ich.an = W[name].slice(0, 3);
}
function rundum(c, k, name, id) {
  const { W } = c,
    i = c.nr[id],
    g = c.G[i],
    s = sanft(k),
    p = FHANDF.auf(g, s);
  W[name] = kleinOrt(c, name, s);
  W.dreht[name] = 1;
  W.hub[name] = 1;
  W.ueber[name] = drueber(c, name, p[2]);
  W.schnitt = k >= 1 ? [i + 1, 0] : [i, s];
  c.ich.x = 0.03 + 0.5 * W[name][0];
  c.ich.y = c.STEH - 0.03;
  beide(c, griffAn(c, name));
  c.ich.an = W[name].slice(0, 3);
  fliegt(c, name, W[name], g, s);
}
function steigt(c, k, name) {
  const { W } = c;
  W[name] = kleinOrt(c, name, 1);
  W.hub[name] = 1 - teil(k, 0, 0.5);
  W.dreht[name] = 1 - teil(k, 0.4, 1);
  beide(c, griffAn(c, name));
  c.ich.an = W[name].slice(0, 3);
}
function amGrossen(c) {
  const { W, ich } = c;
  ich.x = 0.03 + 0.56 * W.bx;
  ich.y = c.STEH - 0.02;
  ich.az = 180 - 10 * W.bx;
  beide(c, griffAn(c, 'gross'));
  ich.an = [W.bx, W.by, H.flansch];
}
// chips fly while there is wood under the cutter; most of them the hose takes
function fliegt(c, name, P, g, s) {
  const a = FHANDF.auf(g, max(0, s - 0.004)),
    b = FHANDF.auf(g, min(1, s + 0.004)),
    l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  if (s > 0.004 && s < 0.996) c.W.fliegt = { name, p: P, v: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}
// ---------------------------------------------------------------- the wood ----------------------------------------------------------------
function neuesBrett(c, erst) {
  const { B } = c,
    F = FFELD.neu(B, { fein: 6.5, eben: !c.P });
  if (!erst) F.nimm(c.feld.netz());
  c.feld = F;
  c.ist = [0, 0];
  c.allesNeu = true;
  // what has been routed elsewhere, before it came here
  if (c.P) return;
  const da = { rille: c.R, kante: c.K, schraeg: c.S },
    I = ['rille', 'kante', 'schraeg'],
    vor = Object.fromEntries(I.map((q, i) => [q, !da[q] && i < I.findIndex(w => da[w])]));
  for (const g of FHANDF.gaenge(B, vor)) if (g.seite === 'A') schneide(c, g, 0, 1);
}
function schneide(c, g, k0, k1) {
  const s0 = k0 * g.d,
    s1 = k1 * g.d;
  for (let j = 1; j < g.P.length; j++) {
    if (g.S[j] <= s0 + 1e-9) continue;
    if (g.S[j - 1] >= s1 - 1e-9) break;
    c.feld.schnitt(g.seite, g.W, g.S[j - 1] >= s0 ? g.P[j - 1] : FHANDF.auf(g, k0), g.S[j] <= s1 ? g.P[j] : FHANDF.auf(g, k1)); // prettier-ignore
  }
}
function holzBis(c, i, k) {
  let [a, b] = c.ist;
  if (i < a || (i === a && k < b - 1e-9)) {
    neuesBrett(c);
    [a, b] = c.ist;
  }
  while (a < i) {
    schneide(c, c.G[a], b, 1);
    a++;
    b = 0;
  }
  if (k > b && c.G[a]) schneide(c, c.G[a], b, (b = k));
  c.ist = [a, b];
  const A = ['position', 'normal', 'color'].map(q => c.holz.geometry.attributes[q]);
  if (c.allesNeu || A[0].updateRanges.length > 120) for (const q of A) q.clearUpdateRanges();
  const ganz = c.allesNeu,
    n = c.feld.frisch((o, m) => {
      if (!ganz) for (const q of A) q.addUpdateRange(o * 3, m * 3);
    });
  if (n || ganz) for (const q of A) q.needsUpdate = true;
  c.allesNeu = false;
}
// ---------------------------------------------------------------- hose, cords ----------------------------------------------------------------
const NL = 44,
  SR = 0.0185,
  KR = 0.0036;
function leitungen(c) {
  const { W, M, d } = c,
    P = stutzen(c, W.schlauch),
    [gx, gy, gz] = c.GALGEN,
    [cx, cy] = M.ecke,
    oben = H.bett + mm(HM.wand),
    // the table, the bed, the two fences, the rail behind
    auf = [[M.x0, M.x1, -M.y, M.y, H.tisch], [-cx - 0.095, cx + 0.085, 0.095 - M.y, M.y - 0.095, H.bett], [-cx - 0.06, cx, cy - 0.058, cy, oben], [cx, cx + 0.058, cy, 0.03 - cy, oben], [M.x0 + 0.03, cx + 0.14, -M.schiene - 0.02, 0.02 - M.schiene, H.tisch + 0.032]]; // prettier-ignore
  if (P && d.schlauch) {
    const A = P.map((v, i) => v + RAUS[i] * 0.07),
      weit = hypot(A[0] - gx, A[1] - gy, A[2] - gz);
    if (anders(c, 'schlauch', A)) {
      FKABEL.bogen(d.schlauch.P, A, RAUS, [gx, gy, gz - 0.035], [0, 0, -1], weit * 1.075, null, SR);
      d.schlauch.haut(SR);
    }
    d.muffe.position.copy(ort(...P, _v));
    d.muffe.visible = true;
  } else if (d.muffe) d.muffe.visible = false;
  if (c.P) {
    const K = [W.bx + GROSS.kord[0], W.by + GROSS.kord[1], H.flansch + GROSS.kord[2] + hoehe(W, 'gross')];
    if (anders(c, 'strom', K)) {
      FKABEL.bogen(d.strom.P, K, [0, -0.6, 0.8], [gx - 0.024, gy + 0.03, gz - 0.01], [0, 0, -1], hypot(K[0] - gx, K[1] - gy, K[2] - gz) * 1.09, null, KR); // prettier-ignore
      d.strom.haut(KR);
    }
  }
  // the small ones come over the edge behind and lie on what is there
  const brett = [M.mitte[0] - M.l / 2, M.mitte[0] + M.l / 2, M.mitte[1] - M.b / 2, M.mitte[1] + M.b / 2, W.brett[2] + c.roh / 2]; // prettier-ignore
  const RA = c.R && abs(W.rahmen[4]) < 1 ? [M.mitte[0] - c.rahmen[0], M.mitte[0] + c.rahmen[0], M.mitte[1] - c.rahmen[1], M.mitte[1] + c.rahmen[1], W.rahmen[2] + mm(HM.rahmen)] : null, // prettier-ignore
    liegt = abs(W.brett[1] - M.mitte[1]) < 0.01 && abs(sin(W.brett[4] * D2R)) < 0.1 && W.brett[2] < c.boden + 0.08;
  for (const k of ['kante', 'rille', 'schraeg']) {
    if (!d['k_' + k]) continue;
    const Q = W[k],
      s = k === 'kante' ? FMWERK.KORD : null,
      K = s ? an(Q, ...s.p) : [Q[0] + KLEIN.kord[0], Q[1] + KLEIN.kord[1], Q[2] + KLEIN.kord[2] + hoehe(W, k) + (k === 'rille' ? mm(HM.acryl) : 0)]; // prettier-ignore
    if (!anders(c, 'k_' + k, K, liegt + (RA ? 1 : 0))) continue;
    FKABEL.liegt(d['k_' + k].P, K, s ? s.d : [0, -0.9, 0.4], [c.KABEL[k], -M.y, H.tisch + 0.004], FKABEL.kante(...auf, ...(liegt ? [brett] : []), ...(RA ? [RA] : [])), KR); // prettier-ignore
    d['k_' + k].haut(KR);
  }
}
// (only what has moved is reckoned anew)
function anders(c, name, p, x) {
  const q = p.map(v => Math.round(v * 5000)).join() + x;
  if (c.war[name] === q) return false;
  c.war[name] = q;
  return true;
}
// ---------------------------------------------------------------- the scene ----------------------------------------------------------------
const NSPAN = 70;
function baue(Z) {
  const c = (Z.d.c = kontext(Z)),
    { B, P, R, K, S, M, O } = c,
    d = (c.d = {}),
    TI = FMHAND.tisch(B),
    dazu = (n, ...k) => {
      const g = Z.dazu(gruppe());
      for (const q of k) g.add(Z.netz(n, q));
      return g;
    };
  c.war = {};
  c.roh = mm(P ? 2 * F_ROH(c) - c.dick * 1000 : c.F.fertig);
  Z.dazu(Z.netz(TI, 'tisch'));
  if (P) Z.dazu(Z.netz(TI, 'schienen'));
  // two clamps, the sheet that is laid down or taken away, the other one on its peg
  const E = FMHAND.exzenter();
  d.hebel = c.SPANN.map(q => dazu(E, q[4]));
  d.unterlage = dazu(FMHAND.unterlage(c.sheet.B), 'unterlage');
  for (const [l, b, h] of [
    [298, 198, 25],
    [398, 250, 30],
  ]) {
    const q = FBRETT.ok({ l, b, h });
    if (abs(q.b - c.sheet.B.b) > 25) Z.dazu(Z.netz(FMHAND.unterlage(q), 'unterlage'), ...FMHAND.ABLAGE(q));
  }
  const D = FMHAND.kleines(B);
  Z.dazu(Z.netz(D, 'schale'), ...O.schale);
  for (const k of ['keil', 'probe']) d[k] = dazu(D, k);
  d.lehre = dazu(D, 'lehre');
  d.schieber = Z.netz(D, 'schieber');
  d.lehre.add(d.schieber);
  d.besen = dazu(FMHAND.besen(), 'besen');
  if (P) {
    const q = FMHAND.gross();
    d.bruecke = dazu(FMHAND.bruecke(B), 'bruecke');
    d.gross = dazu(q, 'gross');
    d.grossmotor = dazu(q, 'grossmotor');
    d.planer = dazu(q, 'planer');
    d.strom = leitung(Z, NL, 6, '#141617');
  }
  if (R || S) {
    const q = FMHAND.klein(B);
    for (const [k, da, w] of [
      ['rille', R, 'kehl'],
      ['schraeg', S, 'schraeg'],
    ]) {
      if (!da) continue;
      const g = (d[k] = dazu(q, ...(k === 'rille' ? ['acryl'] : [])));
      g.add((g.userData.fuss = Z.netz(q, 'klein')), (g.userData.motor = Z.netz(q, 'kleinmotor')));
      g.add((g.userData.werk = Z.netz(q, w)));
      d['k_' + k] = leitung(Z, NL, 6, '#141617');
    }
  }
  if (R) d.rahmen = dazu(FMHAND.rahmen(B), 'rahmen');
  if (S) d.klotz = dazu(FMHAND.klotz(B), 'klotz');
  if (K) {
    d.kante = dazu(FMWERK.fraese(B), 'fraese');
    d.kante.add((d.fase = Z.netz(D, 'fase')));
    d.k_kante = leitung(Z, NL, 6, '#141617');
  }
  if (c.SCH.erst) {
    d.schlauch = leitung(Z, NL, 12, '#33393c');
    d.muffe = dazu(D, 'muffe');
    // (its hose goes on along the way out)
    d.muffe.quaternion.setFromUnitVectors(v3(0, 1, 0), ort(...RAUS, _v));
  }
  // what he wears
  const T = FMHAND.schutz();
  d.ohr = dazu(T, 'ohr');
  d.brille = dazu(T, 'brille');
  d.buegel = [1, -1].map(s => {
    const g = Z.netz(T, 'buegel');
    g.position.x = s * FMHAND.TRAGE.scharnier;
    d.brille.add(g);
    return g;
  });
  c.nach = amKopf(Z);
  // the board
  neuesBrett(c, true);
  const m = (c.holz = GGFKIT.netz(FSTOFF.geo(c.feld.netz()), holz(Z, 'fein'), 'brett'));
  for (const k of ['position', 'normal', 'color']) m.geometry.attributes[k].setUsage(THREE.DynamicDrawUsage);
  m.position.y = -c.dick / 2;
  if (!Z.r) m.material.color.setRGB(0.86, 0.62, 0.38); // (no picture of the wood on the workbench)
  d.brett = Z.dazu(gruppe());
  d.brett.userData.lose = true;
  d.brett.add(m);
  // chips: some lie where the board will be until they are swept away, others are in the air
  const z = FNETZ.zufall(31);
  d.span = GGFKIT.viele(GGFKIT.ausNetz(D, 'span'), NSPAN);
  d.span.G.userData.lose = true;
  Z.dazu(d.span.G);
  c.spaene = Array.from({ length: NSPAN }, () => {
    const vorn = z() < 0.5 ? 0 : 1,
      a = z();
    return { x: M.ecke[0] - 0.012 - (M.l - 0.024) * a, y: M.ecke[1] + 0.012 + (M.b - 0.024) * (vorn * 0.5 + 0.5 * z()), wann: vorn ? 0.62 + 0.32 * a : 0.08 + 0.34 * a, az: 360 * z(), ky: 40 * z() - 20 }; // prettier-ignore
  });
  d.fahne = Z.fahne({ n: 110, farbe: '#d8b98a', mass: [0.0062, 0.0034, 0.001], leben: 0.55, streu: 1.1, weit: 0.012 });
  Z.dazu(d.fahne.G);
  // on the workbench nobody has brought a trolley
  if (!Z.r) {
    vomWagen(c);
    const g = dazu(FWAGEN.ding('bretter', {}), 'fest'),
      V = Z.bretter(c.n - 1, 'roh'),
      [wx, wy, wa] = c.steht;
    g.userData.lose = true;
    Z.hin(g, wx, wy, 0, wa);
    for (let i = 0; i < c.n - 1; i++) {
      const [x, y, h, az] = FWAGEN.brett(i, c.n, B),
        a = wa * D2R;
      V.setz(i, wx + x * cos(a) + y * sin(a), wy - x * sin(a) + y * cos(a), h, az + wa);
    }
    V.zahl(c.n - 1);
    Z.dazu(V.G);
  }
}
const F_ROH = c => (c.F.roh + c.F.oben) / 2; // (so that from its middle, which stays that of the planed board, one gets to the top of the blank)
function stelle(Z, was, t) {
  const { c } = Z.d,
    { d } = c;
  vomWagen(c);
  const W = (c.W = anfang(c)),
    ich = (c.ich = { x: 0, y: c.STEH + 0.02, az: 180, an: [0, 0, c.boden], L: null, R: null });
  c.halt = null;
  // ---- all grips before this one, then this one ----
  let i = 0,
    j = c.L.findLastIndex(q => q.teil === was && q.t <= t + 1e-6);
  if (j < 0) j = c.L.findIndex(q => q.teil === was);
  for (; i < j; i++) {
    c.v0 = [ich.x, ich.y, ich.az];
    G[c.L[i].name](c, 1, c.L[i].arg);
  }
  const q = c.L[j],
    vor = [ich.L, ich.R],
    s = t - q.t;
  W.fliegt = null;
  c.v0 = [ich.x, ich.y, ich.az];
  G[q.name](c, clamp(s / q.d, 0, 1), q.arg);
  // (his hands need a moment from one thing to the next)
  const w = teil(s, 0, min(0.34, q.d * 0.45));
  ich.L = misch(vor[0], ich.L, w);
  ich.R = misch(vor[1], ich.R, w);
  // ---- everything to its place ----
  const hin = (o, P) => o && Z.hin(o, ...P);
  d.hebel.forEach((o, n) => Z.hin(o, W.exz[n][0], W.exz[n][1], H.bett + W.exz[n][2], -mix(c.SPANN[n][2], c.SPANN[n][3], W.hebel[n]))); // prettier-ignore
  for (const n of ['unterlage', 'keil', 'probe', 'lehre', 'besen', 'rahmen', 'klotz', 'kante', 'brett'])
    hin(d[n], W[n]);
  d.schieber.position.x = W.weit;
  if (d.bruecke) {
    Z.hin(d.bruecke, W.bx, 0, H.flansch);
    Z.hin(d.gross, W.bx, W.by, H.flansch);
    const z = hoehe(W, 'gross');
    Z.hin(d.grossmotor, W.bx, W.by, H.flansch + z);
    // its tip: as deep as the step of the stop says, on the upper face first, then on the lower one
    const id = c.G[min(c.G.length - 1, W.schnitt[0])].id,
      unten = !['brechen', 'planen'].includes(id);
    Z.hin(d.planer, W.bx, W.by, c.boden + mm(unten ? c.F.fertig : c.F.oben) + z);
    d.planer.rotation.y = -t * 31 * (W.dreht.gross > 0.05 ? 1 : 0);
  }
  for (const n of ['rille', 'schraeg']) {
    if (!d[n]) continue;
    const { fuss, motor, werk } = d[n].userData,
      a = n === 'rille' ? mm(HM.acryl) : 0;
    Z.hin(d[n], ...W[n]);
    fuss.position.y = a;
    motor.position.y = a + hoehe(W, n);
    werk.position.y = hoehe(W, n);
    werk.rotation.y = -t * 37 * (W.dreht[n] > 0.05 ? 1 : 0);
  }
  // (on nobody's head they are not seen)
  d.brille.visible = W.brille < 1;
  d.ohr.visible = W.ohr < 1;
  sitzt(c);
  if (d.fase) d.fase.rotation.y = -t * 41 * (W.dreht.kante > 0.05 ? 1 : 0);
  holzBis(c, ...W.schnitt);
  leitungen(c);
  // ---- chips ----
  let n = 0;
  const frei = W.brett[2] > c.boden + 0.09 || abs(sin(W.brett[4] * D2R)) > 0.3;
  if (frei && W.span > 0)
    for (const e of c.spaene) if (q.name === 'kehren' ? e.wann > clamp(s / q.d, 0, 1) : e.ky / 40 + 0.5 < W.span) d.span.setz(n++, ort(e.x, e.y, c.boden + 0.0005, _v), lage([0, 0, 0, e.az, 0, e.ky])); // prettier-ignore
  d.span.zahl(n);
  const f = W.fliegt;
  if (f) {
    const viel = f.name === 'kante',
      z = f.name === 'gross' ? c.boden + mm(c.F.oben) : f.p[2] - 0.004;
    d.fahne.stelle(t, [f.p[0], f.p[1], z], [-f.v[1] * -0.9 - f.v[0] * 0.5, -f.v[0] * 0.9 - f.v[1] * 0.5, 0.75], viel ? 1 : 0.16); // prettier-ignore
  } else d.fahne.stelle(0, [0, 0, -9], [0, 0, 0], 0);
  return { ich, W, q };
}
// from behind the table on his left one sees both, his hands and the wood; what he fetches is seen from where it is
const BLICKE = {
    nah: [[0.8, -0.86, 1.52], [0.02, 0.05, 0.955], 38, 'nah'],
    drueben: [[1.12, -1.2, 1.82], [0.0, 0.1, 0.98], 42, 'drueben'],
    flach: [[0.74, -0.82, 1.3], [0.0, 0.0, 0.93], 37, 'flach'],
    links: [[1.32, 0.1, 1.68], [0.02, -0.02, 0.97], 42, 'links'],
    ende: [[-1.62, -0.92, 1.72], [-0.4, 0.24, 0.92], 48, 'ende'],
    kopf: [[0.95, -1.0, 1.72], [0.1, 0.3, 1.52], 40, 'kopf'],
    messen: [[0.98, -0.78, 1.52], [0.2, 0.22, 1.04], 40, 'messen'],
    wagen: [[1.25, -0.85, 1.95], [-0.42, 0.62, 0.95], 50, 'wagen'],
    vorn: [[-0.62, -1.18, 1.75], [0.26, 0.24, 0.96], 48, 'vorn'],
  },
  NACH = Object.fromEntries(
    Object.entries({
      nah: 'umstecken besenher kehren besenweg einlegen ecke wackeln keil spannen kantenfraese rundK kanteweg tauchen bahnen loesen keilweg umlegen auflegen',
      ende: 'unterlage',
      messen: 'probe probeweg',
      kopf: 'auf ab',
      wagen: 'zumwagen nehmen bringen abheben ablegen heim klotzweg',
      vorn: 'rahmenher rahmenweg',
      links: 'aufstellen klotzher',
      flach: 'tauchS rundS hochS',
    }).flatMap(([k, L]) => L.split(' ').map(n => [n, k]))
  );
const LEUT = [null, null];
GGFSTAT.zeichne('handfraes', {
  bau: baue,
  bild(Z, was, u, t) {
    const { ich, W } = stelle(Z, was, t),
      { L, R } = ich,
      how = g => g && { art: g.art, f: g.f, n: g.n, r: g.r },
      dreht = W.dreht,
      laut = max(dreht.gross, dreht.rille, dreht.schraeg, dreht.kante),
      schneidet = !!W.fliegt;
    LEUT[0] = {
      x: ich.x,
      y: ich.y,
      az: ich.az,
      an: ich.an,
      l: L && L.p,
      r: R && R.p,
      lh: how(L),
      rh: how(R),
      nach: Z.d.c.nach,
    };
    return {
      leute: LEUT,
      ton: { rpm: laut * (dreht.gross > 0.05 ? 12000 : dreht.kante > 0.05 ? 25000 : 19000), last: schneidet ? 0.5 : 0.05, v: schneidet ? 0.05 : 0, schneiden: dreht.gross > 0.05 ? 3 : 2, sauger: laut > 0.05 && !(dreht.kante > 0.05) }, // prettier-ignore
    };
  },
  blick(Z, was, u) {
    // (which grip: the cuts follow what he does, not the clock)
    const L = Z.d.c.L.filter(q => q.teil === was),
      t = u * (L[L.length - 1].t + L[L.length - 1].d),
      q = L.findLast(e => e.t <= t + 1e-6) || L[0];
    return BLICKE[was === 'wenden' && /^(besen|kehren)/.test(q.name) ? 'links' : NACH[q.name] || 'drueben'];
  },
  sperr: [[-0.72, 0.94, -0.36, 0.36], [-1.45, -0.95, 0.65, 1.66]], // prettier-ignore
});
