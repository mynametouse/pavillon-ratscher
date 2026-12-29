// V47: the new ideas to watch (scenes `blockrund`, `vnut`, `feld` of fert/fert_st_idee.js) – see gg/gg_fertigung_station.js
// What every single board needs on its sides and edges is done once, at the block as it lies on the gluing table: sanded all round, its corners rounded, a V groove wherever the saw will
// cut. And six boards lie in one frame under the sander.
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FFORM } from '../fert/fert_form.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFSGERAET } from './gg_fs_tisch.js';
const { teil, mix, v3 } = GGFKIT,
  { gruppe, lauf, an, nach, holz, leitung, amGeraet, FLACH } = GGFSGERAET,
  { sin, cos, PI, min, max, abs, floor } = Math,
  D2R = PI / 180,
  HOCH = v3(0, 1, 0),
  _p = v3(),
  _q = new THREE.Quaternion(),
  RUHIG = new THREE.Quaternion();
// ---------------------------------------------------------------- the block ----------------------------------------------------------------
const AUF = FMBLOCK.ZW.h + FMBLOCK.ZW.lauf + FMBLOCK.ZW.balken, // so high it lies on the small beams of the gluing table
  NUT = 4, // half as wide as a groove is, and as deep (90 degrees), in mm
  RUND = 4; // the corners
// a prism along x with rounded corners: rings [x, how far in at the top, how far in at the other three sides], mm; ecken: how round each corner is (+y+z, −y+z, −y−z, +y−z)
function prisma(P, ringe, ecken, farbe) {
  const { w, t } = P,
    pos = [],
    nor = [],
    uv = [],
    col = [],
    idx = [],
    c = farbe || [1, 1, 1],
    // the picture of the block's sides, as gg/gg_fertigung_block.js lays it on: up and down the wide face of a panel, to the front and to the back all of them side by side
    bild = (x, y, z, stirn) => [stirn ? (w + z + t / 2) / (w + t) : (y + w / 2) / (w + t), x / FBLOCK.PLATTE.l];
  const ring = ([x, oben, sonst]) => {
    const L = [],
      hy = w / 2 - sonst;
    for (let e = 0; e < 4; e++) {
      const sy = e === 0 || e === 3 ? 1 : -1,
        sz = e < 2 ? 1 : -1,
        r = ecken[e],
        zz = sz > 0 ? t / 2 - oben : t / 2 - sonst;
      for (let i = 0; i <= 3; i++) {
        const a = (e * 90 + i * 30) * D2R;
        L.push([x, sy * (hy - r) + r * cos(a), sz * (zz - r) + r * sin(a), a]);
      }
    }
    return L;
  };
  const R = ringe.map(ring),
    n = R[0].length;
  for (let k = 0; k + 1 < R.length; k++)
    for (let j = 0; j < n; j++) {
      const A = R[k][j],
        D = R[k][(j + 1) % n],
        E = R[k + 1][j],
        C = R[k + 1][(j + 1) % n],
        o = pos.length / 3,
        u = [D[0] - A[0], D[1] - A[1], D[2] - A[2]],
        v = [E[0] - A[0], E[1] - A[1], E[2] - A[2]],
        q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...q) || 1,
        stirn = abs(q[1]) > abs(q[2]);
      for (const p of [A, D, C, E]) {
        pos.push(p[0] / 1000, p[2] / 1000, -p[1] / 1000);
        nor.push(q[0] / l, q[2] / l, -q[1] / l);
        uv.push(...bild(p[0], p[1], p[2], stirn));
        col.push(...c);
      }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  const g = FSTOFF.geo({ pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), col: Float32Array.from(col), idx: Uint32Array.from(idx) }); // prettier-ignore
  g.userData.je = n * 6; // (so many indices from ring to ring)
  return g;
}
// its two ends, cut across the grain
function stirnen(P, farbe) {
  const { w, t, l } = P,
    pos = [],
    nor = [],
    uv = [],
    col = [],
    idx = [];
  for (const s of [-1, 1]) {
    const o = pos.length / 3,
      E = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; // prettier-ignore
    for (const [a, b] of E) {
      pos.push(s < 0 ? 0 : l / 1000, (b * (t / 2 - 0.4)) / 1000, (-a * (w / 2 - 0.4)) / 1000);
      nor.push(s, 0, 0);
      uv.push(a / 2 + 0.5, b / 2 + 0.5);
      col.push(...(farbe || [1, 1, 1]));
    }
    idx.push(...(s > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
  }
  return FSTOFF.geo({ pos: Float32Array.from(pos), nor: Float32Array.from(nor), uv: Float32Array.from(uv), col: Float32Array.from(col), idx: Uint32Array.from(idx) }); // prettier-ignore
}
// two nets of the same rings: the first is drawn up to ring k of n, the other from there on
function bis(A, B, k, n) {
  const j = A.geometry.userData.je;
  A.visible = k > 0;
  B.visible = k < n;
  A.geometry.setDrawRange(0, k * j);
  B.geometry.setDrawRange(k * j, (n - k) * j);
}
const TEILE = 90;
const stoff = (Z, art) => (Z.r && Z.r[art]) || FSTOFF.mat('matt');
const FLACH2 = { art: 'flach', f: [0, -1, 0.35], n: [0, -0.35, -1] };
const HELL = [0.62, 0.42, 0.22], // (only on the workbench, where there is no picture of the wood)
  farbig = (Z, c) => (Z.r && Z.r.mLang ? null : c);
// what the block has been glued on, as the step before has left it: the low table with its small beams, or the lower half of the pressing frame, the upper one put down behind it (as in
// the scene `hubtisch`, gg/gg_fs_leim.js). The block's middle lies over the zero of the scene. → the table: half its length, half its width, its top
function leimtisch(Z, P) {
  const w = P.w / 1000,
    ort = (x, y, z) => GGFKIT.ort(x, y, z, _p),
    viele = (N, k, L) => {
      const V = GGFKIT.viele(GGFKIT.ausNetz(N, k), L.length);
      Z.dazu(V.G);
      L.forEach((q, i) => V.setz(i, ort(...q), RUHIG));
      V.zahl(L.length);
    };
  if ((Z.r && Z.r.pr ? Z.r.pr.art : 'zwingen') === 'zwingen') {
    Z.dazu(FSTOFF.gruppe(FMBLOCK.tisch(w), 'tisch'));
    viele(FMBLOCK.klein(w), 'klein', FPRESSE.wo('zwingen', P.l).map(x => [x, 0, FMBLOCK.ZW.h + FMBLOCK.ZW.lauf])); // prettier-ignore
    return [FMBLOCK.ZW.l / 2, max(0.3, w / 2 + 0.12), FMBLOCK.ZW.h];
  }
  const M = FPRESSE.M,
    O = FMBLOCK.oben(),
    [x0, y0] = [-1.21, -0.98];
  Z.dazu(FSTOFF.gruppe(FMBLOCK.unten(w, P.l), 'unten'));
  Z.dazu(FSTOFF.gruppe(FMBLOCK.bock(M.lang, M.breit), 'bock'), x0, y0, 0, 90);
  Z.dazu(FSTOFF.gruppe(O, 'platte'), x0, y0, 0.09 + M.balken + M.laengs[1]);
  viele(O, 'laengs', [1, -1].map(v => [x0, y0 + v * w * M.q, 0.09 + M.balken])); // prettier-ignore
  viele(O, 'balken', FPRESSE.wo('rahmen', P.l).map(x => [x0 + x, y0, 0.09])); // prettier-ignore
  return [FMBLOCK.TISCH.l / 2, FMBLOCK.TISCH.b / 2 + 0.05, FMBLOCK.TISCH.h];
}
// ---------------------------------------------------------------- hose and cord ----------------------------------------------------------------
// (V58: whoever works on that table as well: gg/gg_fs_teilen.js)
export const GGFSBLOCK = { leimtisch, AUF };
const NL = 56,
  SD = 0.0165,
  KD = 0.0036;
// the vacuum stands behind the table: MUND is where the hose goes in; T: the table [half its width, half its depth, its top], K: what lies on it, the same
const saugort = T => [0.5, -T[1] - 0.288, 0.34];
function schlauch(Z, T) {
  const { d } = Z;
  d.mund = saugort(T);
  Z.dazu(Z.netz(FMWERK.tisch(), 'sauger'), 0, d.mund[1] + 0.618, 0);
  d.schlauch = leitung(Z, NL, 12, '#33393c');
  d.kordel = leitung(Z, NL, 6, '#141617');
}
function haenge(Z, T, K) {
  const { d } = Z,
    g = d.geraet,
    A = an(g, ...FMWERK.ROHR.p),
    raus = nach(g, ...FMWERK.ROHR.d),
    M = d.mund,
    weit = Math.hypot(A[0] - M[0], A[1] - M[1] - 0.075, A[2] - M[2] - 0.075);
  FKABEL.muffe(d.schlauch.P, A, raus, M, 0.14 + 1.12 * weit + 0.1 * max(0, raus[2]), FKABEL.kante([-T[0], T[0], -T[1], T[1], T[2]], [-K[0], K[0], -K[1], K[1], K[2]]), SD); // prettier-ignore
  d.schlauch.haut(i => (i < 3 ? 0.0178 : i % 14 === 9 || i % 14 === 10 ? SD + 0.0019 : SD));
  FKABEL.neben(d.schlauch.P, d.kordel.P, an(g, ...FMWERK.KORD2.p), SD + KD * 0.8);
  for (let i = NL - 10; i < NL; i++) d.kordel.P[3 * i] += 0.075 * teil(i, NL - 10, NL - 1);
  d.kordel.haut(KD);
}
const DISC = 0.0022;
function schleifgeraet(Z, farbe = '#a5572f') {
  const { d } = Z,
    N = Z.neu();
  N.teil('teller');
  N.zyl('z', [0, 0, 0], 0.0751, -0.0006, 0.0034, '#1f2325', { seg: 40, f: 0 });
  N.zyl('z', [0, 0, 0], 0.075, -DISC, -0.0007, farbe, { seg: 40, f: 0 });
  const S = (d.geraet = Z.dazu(gruppe()));
  S.add(Z.netz(FMWERK.schleifer(), 'schleifer'), Z.netz(N.fertig(), 'teller'));
  d.H = [{}, {}];
}
// where the sander is on a face at height z: its tail away from him who stands at x0, y0
function aufFlaeche(g, x, y, z, x0, y0) {
  GGFKIT.ort(x, y, z + DISC, g.position);
  g.quaternion.setFromAxisAngle(HOCH, 0.5 * Math.atan2(x0 - x, y0 - y));
}
// dust and scratches that go behind the disc: a sheet of small fields over the face, each clears when the sander has been there. L, W: half its length, half its width
function schleier(Z, L, W, bahn, n = 64, m = 28) {
  const pos = [],
    nor = [],
    col = [],
    idx = [],
    zeit = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const x = -L + (2 * L * i) / n,
        y = -W + (2 * W * j) / m;
      pos.push(x, 0, -y);
      nor.push(0, 1, 0);
      col.push(0.93, 0.84, 0.68, 0);
      let w = 9;
      for (let k = 0; k <= 400; k++) {
        const [a, b] = bahn(k / 400);
        if ((a - x) ** 2 + (b - y) ** 2 < 0.0046) {
          w = k / 400;
          break;
        }
      }
      zeit.push(w);
    }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const p = j * (n + 1) + i;
      idx.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  g.attributes.color.setUsage(THREE.DynamicDrawUsage);
  const M = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), // prettier-ignore
    o = new THREE.Mesh(g, M),
    flecken = zeit.map((_, i) => 0.72 + 0.28 * sin(i * 12.9898) * cos(i * 4.137));
  o.receiveShadow = true;
  o.castShadow = false;
  o.renderOrder = 2;
  o.visible = !!Z.r; // (the workbench knows no transparent colours)
  (Z.d.mat = Z.d.mat || []).push(M);
  return {
    o,
    // k: how far the sander is on its way; deck: how thick it lies before
    setz(k, deck = 0.34) {
      const c = g.attributes.color.array;
      for (let i = 0; i < zeit.length; i++) c[4 * i + 3] = deck * flecken[i] * (k > zeit[i] ? max(0, 1 - (k - zeit[i]) * 60) : 1); // prettier-ignore
      g.attributes.color.needsUpdate = true;
    },
  };
}
// what is worked at and what one holds comes and goes with the work: only the tables, the frame, the vacuum stand there all the time (gg/gg_fertigung_halle.js)
const aufraeumen = Z => {
  for (const k of ['block', 'staub', 'geraet', 'fraese', 'nut', 'fuehrung', 'viele', 'letztes', 'keil']) {
    const o = Z.d[k];
    if (o) (o.G || o.o || o).userData.lose = true;
  }
  for (const k of ['schlauch', 'kordel', 'kabel']) if (Z.d[k] && Z.d[k].m) Z.d[k].m.userData.lose = true;
  Z.d.frei = () => {
    for (const q of Z.d.mat || []) q.dispose();
    Z.G.traverse(o => o.isMesh && o.geometry.dispose());
  };
};
// a way in lanes along x over a face: L, W the half lengths of the middle of the disc, n lanes
const bahnen = (L, W, n) => k => {
  const q = min(n - 1e-6, max(0, k * n)),
    i = floor(q),
    f = q - i,
    y = n > 1 ? W - (2 * W * i) / (n - 1) : 0,
    s = i % 2 ? 1 : -1,
    // (at the end of a lane it goes over to the next one in a small bow)
    e = f > 0.9 && i < n - 1 ? (f - 0.9) / 0.1 : 0;
  return [s * mix(-L, L, min(1, f / 0.9)), y - (e * 2 * W) / max(1, n - 1)];
};
// ================================================================ the block all round ================================================================
// where the sander and the router lie meanwhile: on the table's ends, beside the block
const STEHT = 0.32 + 0.23;
GGFSTAT.zeichne('blockrund', {
  sperr: [[-0.58, 0.58, -0.32, 0.32]],
  bau(Z) {
    const { d } = Z,
      P = (d.P = FBLOCK.plan(Z.B)),
      f = farbig(Z, HELL);
    d.T = leimtisch(Z, P);
    d.block = Z.dazu(gruppe(), 0, 0, AUF + P.t / 2000);
    // three corners are done or wait, the upper one at the front is what one watches: the block is there twice, each drawn as far as the router has been, or from there on
    const ringe = Array.from({ length: TEILE + 1 }, (_, i) => [(P.l * i) / TEILE, 0, 0]),
      g = r => GGFKIT.netz(prisma(P, ringe, r, f), stoff(Z, 'mLang'), 'block');
    d.scharf = g([0.4, 0.4, RUND, RUND]);
    d.rund = g([RUND, 0.4, RUND, RUND]);
    d.enden = GGFKIT.netz(stirnen(P, farbig(Z, [0.5, 0.33, 0.18])), stoff(Z, 'mHirn'), 'block');
    for (const m of [d.scharf, d.rund, d.enden]) {
      m.position.x = -P.l / 2000;
      d.block.add(m);
    }
    d.L = P.l / 2000;
    d.W = P.w / 2000;
    d.zo = AUF + P.t / 1000;
    d.bahn = bahnen(d.L - 0.05, d.W - 0.05, 4);
    d.staub = schleier(Z, d.L - 0.002, d.W - 0.002, d.bahn);
    Z.dazu(d.staub.o, 0, 0, d.zo + 0.0004);
    schleifgeraet(Z);
    schlauch(Z, d.T);
    const F = FMWERK.fraese(Z.B);
    d.fraese = Z.dazu(gruppe());
    d.fraese.add(Z.netz(F, 'fraese'), Z.netz(F, 'fase'));
    d.kabel = leitung(Z, 40, 6, '#17191a');
    d.span = Z.fahne({ n: 90, farbe: '#d8b27c', mass: [0.005, 0.003, 0.0006], leben: 0.75, streu: 0.7 });
    d.nebel = Z.fahne({ n: 26, farbe: '#ecd9b4', mass: [0.004, 0.004, 0.004], leben: 0.5, g: 0.6, streu: 0.25, wachs: 1.4, deck: 0.3 }); // prettier-ignore
    Z.dazu(d.span.G);
    Z.dazu(d.nebel.G);
    aufraeumen(Z);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { L, W, zo, T } = d,
      R = ['schleifen', 'ecken', 'fuehlen'].indexOf(was),
      ich = { x: 0, y: STEHT, az: 180, an: [0, 0, zo] },
      g = d.geraet,
      F = d.fraese;
    let reibt = false,
      fraest = false;
    // ---- the sander: on the block, afterwards on the table's end ----
    const k = R > 0 ? 1 : lauf(u, 0.1, 0.92),
      [x, y] = d.bahn(k),
      ab = R > 0 ? 1 : 0,
      hin = R === 1 ? teil(u, 0, 0.13) : ab;
    aufFlaeche(g, x, y, zo, ich.x, STEHT);
    if (R === 0) {
      const her = 1 - teil(u, 0, 0.09);
      g.position.y += 0.1 * her;
      reibt = k > 0 && k < 1;
      ich.x = g.position.x * 0.62;
      ich.an = [x, y, zo];
      ich.beugt = true;
    }
    if (hin > 0) {
      // … down onto the end of the table, to his left
      _p.copy(g.position);
      _q.copy(g.quaternion);
      GGFKIT.ort(T[0] - 0.05, 0.1, T[2] + DISC, g.position);
      g.quaternion.setFromAxisAngle(HOCH, -0.5);
      g.position.lerpVectors(_p, g.position.clone(), hin).y += 0.16 * sin(PI * hin);
      g.quaternion.slerpQuaternions(_q, g.quaternion.clone(), hin);
    }
    if (R === 0 || hin < 1) amGeraet(d, ich, false, false);
    d.staub.setz(k);
    haenge(Z, T, [L, W, zo]);
    // ---- the router: along the upper corner at the front, from his right to his left, against the way its cutter turns ----
    const rk = R > 1 ? 1 : R < 1 ? 0 : lauf(u, 0.3, 0.86),
      xr = mix(-L - 0.02, L + 0.02, rk),
      da = R === 1 ? teil(u, 0.14, 0.27) - teil(u, 0.9, 1) : 0;
    fraest = rk > 0 && rk < 1;
    GGFKIT.ort(mix(0.05 - T[0], xr, da), mix(0.12, W, da), mix(T[2] + 0.014, zo, da) + 0.1 * sin(PI * da), F.position); // prettier-ignore
    F.quaternion.setFromAxisAngle(HOCH, 0.5 * (1 - da) - 0.12 * da);
    if (R === 1 && u > 0.12) {
      ich.r = an(F, 0, 0.006, FMWERK.FR.griff);
      ich.rh = Object.assign(d.H[0], { art: 'rund', r: 0.036, f: nach(F, 0.35, -1, -0.1), n: nach(F, 0.9, 0.2, -0.1) });
      ich.l = [xr + 0.085 + 0.05 * (1 - da), W - 0.012, zo + 0.004];
      ich.lh = FLACH;
      if (da < 1) ich.l = null;
      ich.x = mix(-0.34, F.position.x * 0.8 + 0.1, teil(u, 0.14, 0.3));
      ich.an = [F.position.x, W, zo];
    }
    {
      // the cord: over the block to the back
      const A = an(F, ...FMWERK.KORD.p),
        a = nach(F, ...FMWERK.KORD.d);
      FKABEL.bogen(d.kabel.P, A, a, [-0.74, -T[1] - 0.1, 0.006], [0, -0.3, -1], 1.9, FKABEL.kante([-T[0], T[0], -T[1], T[1], T[2]], [-L, L, -W, W, zo]), KD); // prettier-ignore
      d.kabel.haut(KD);
    }
    // the corner: rounded behind the router, sharp before it
    bis(d.rund, d.scharf, Math.round((TEILE * (max(-L, min(L, xr)) + L)) / (2 * L)), TEILE);
    d.span.stelle(t, [xr, W + 0.006, zo - 0.004], [0.5, 1.3, 0.5], fraest ? 1 : 0);
    d.nebel.stelle(t, [g.position.x, -g.position.z, zo + 0.004], [0, 0.12, 0.06], reibt ? 1 : 0);
    if (R === 2) {
      const q = 0.5 - 0.5 * cos(2 * PI * lauf(u, 0.12, 0.98));
      ich.r = [mix(-0.3, 0.32, q), W - 0.045 + 0.015 * sin(9 * u), zo + 0.002];
      ich.rh = FLACH;
      ich.x = mix(-0.34, 0.12, q) + 0.06;
      ich.an = ich.r;
    }
    const ton = { rpm: reibt ? 9500 : fraest || (R === 1 && u > 0.24 && u < 0.92) ? 26000 : 0, last: reibt || fraest ? 0.2 : 0.03, v: 0, sauger: R === 0 && u > 0.04 }; // prettier-ignore
    return { leute: [ich, null], ton };
  },
  blick(Z, was, u) {
    const zo = Z.d.zo;
    if (was === 'schleifen') return [[-1.02, -1.06, zo + 0.78], [0.02, 0.06, zo - 0.03], 46, 'schleifen'];
    if (was === 'ecken') return u < 0.27 ? [[-1.0, -0.95, zo + 0.74], [0.06, 0.12, zo - 0.03], 46, 'ansetzen'] : [[-1.12, 0.44, zo + 0.31], [0.04, 0.19, zo - 0.03], 41, 'kante']; // prettier-ignore
    return [[-0.92, -0.98, zo + 0.62], [-0.02, 0.1, zo], 42, 'fuehlen'];
  },
});
// ================================================================ a groove where the saw will cut ================================================================
// The block's other three sides have theirs, now comes the wide one. The guide is a slat across the block with a fence at the front; a strip under it lies in the groove before.
const FB = 0.07; // how wide the slat is
GGFSTAT.zeichne('vnut', {
  sperr: [[-0.58, 0.58, -0.32, 0.32]],
  bau(Z) {
    const { d } = Z,
      P = (d.P = FBLOCK.plan(Z.B)),
      f = farbig(Z, HELL);
    d.T = leimtisch(Z, P);
    d.L = P.l / 2000;
    d.W = P.w / 2000;
    d.zo = AUF + P.t / 1000;
    d.n = P.n + 1;
    d.x = i => (P.oben + i * P.hub) / 1000 - d.L; // where the band will run
    const R = k => {
      const Q = [[0, 0, 0]];
      for (let i = 0; i < d.n; i++) {
        const x = P.oben + i * P.hub;
        Q.push([x - NUT, 0, 0], [x, k ? NUT : 0, NUT], [x + NUT, 0, 0]);
      }
      Q.push([P.l, 0, 0]);
      return Q;
    };
    d.ringe = 3 * d.n + 1;
    const ecken = [RUND, RUND, RUND, RUND],
      g = k => GGFKIT.netz(prisma(P, R(k), ecken, f), stoff(Z, 'mLang'), 'block');
    d.block = Z.dazu(gruppe(), -d.L, 0, AUF + P.t / 2000);
    d.glatt = g(0);
    d.genutet = g(1);
    d.block.add(d.glatt, d.genutet, GGFKIT.netz(stirnen(P, farbig(Z, [0.5, 0.33, 0.18])), stoff(Z, 'mHirn'), 'block')); // prettier-ignore
    const N = Z.neu(),
      { quader } = N,
      v = NUT / 1000;
    // the groove that is just being cut: its two faces, one in the light, one in the shade; its zero at the front edge, a metre long
    N.teil('nut').stoff('matt');
    quader(-v, 0, -1, 0, 0, 0.0004, '#8d6233', { f: 0 });
    quader(0, v, -1, 0, 0, 0.0004, '#e2b87c', { f: 0 });
    N.teil('fuehrung').stoff('matt');
    quader(-FMWERK.FR.b - FB, -FMWERK.FR.b - 0.0005, -d.W - 0.07, d.W + 0.075, 0.0006, 0.0126, '#cfa871', { f: 0.001 });
    quader(-FMWERK.FR.b - FB - 0.14, -FMWERK.FR.b + 0.02, d.W + 0.002, d.W + 0.03, -0.05, 0.0126, '#b78d57', { f: 0.002 }); // prettier-ignore
    for (const x of [-0.03, 0.03]) N.zyl('z', [-FMWERK.FR.b - FB / 2 + x * 0.6, d.W + 0.016, 0], 0.004, 0.0126, 0.0142, '#8b9296', { seg: 10 }); // prettier-ignore
    N.teil('bleistift');
    N.zyl('x', [0, 0, 0], 0.0036, -0.085, 0.07, '#c0392b', { seg: 6 });
    N.zyl('x', [0, 0, 0], 0.0022, 0.07, 0.085, '#e8cfa4', { seg: 6 });
    const Q = N.fertig();
    d.nut = Z.dazu(Z.netz(Q, 'nut'));
    d.fuehrung = Z.dazu(Z.netz(Q, 'fuehrung'));
    Z.dazu(Z.netz(Q, 'bleistift'), d.T[0] - 0.08, 0.17, d.T[2] + 0.004, 20);
    const F = FMWERK.fraese(Z.B);
    d.fraese = Z.dazu(gruppe());
    d.fraese.add(Z.netz(F, 'fraese'), Z.netz(F, 'fase'));
    d.kabel = leitung(Z, 40, 6, '#17191a');
    d.span = Z.fahne({ n: 80, farbe: '#dcb780', mass: [0.004, 0.003, 0.0006], leben: 0.6, streu: 0.6 });
    Z.dazu(d.span.G);
    // a blank as it will come off the saw: both its edges are broken already
    d.brett = Z.dazu(gruppe());
    d.brett.userData.lose = true;
    d.brett.add(GGFKIT.netz(FSTOFF.geo(FFORM.netz(Object.assign({}, Z.B, { rille: false, kante: 'fase', unten: 'fase' }))), holz(Z, 'roh'), 'brett')); // prettier-ignore
    d.brett.children[0].position.y = -Z.B.h / 2000;
    Z.griff(d.brett, { kasten: [Z.B.l / 1000, Z.B.b / 1000, Z.B.h / 1000], l: [Z.B.l / 2000, 0, 0], r: [-Z.B.l / 2000, 0, 0] }); // prettier-ignore
    d.H = [{}, {}];
    aufraeumen(Z);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { L, W, zo, n, T } = d,
      R = ['nuten', 'weiter', 'probe'].indexOf(was),
      ich = { x: 0, y: STEHT, az: 180, an: [0, 0, zo], beugt: true },
      F = d.fraese,
      // three of them, one sees every hand; then it is the last ones
      erste = R === 0 ? 6 : n - 2,
      m = R === 0 ? 3 : 2,
      q = R > 1 ? m : min(m - 1e-6, u * m),
      i = floor(q),
      v = R > 1 ? 1 : q - i,
      nr = erste + i, // the groove that is cut now
      fertig = R > 1 ? n : nr + (v > 0.76 ? 1 : 0),
      rueck = teil(v, 0, 0.2), // the slat goes on by one
      x = R > 1 ? d.x(n - 1) : mix(i || R ? d.x(nr - 1) : d.x(nr - 1), d.x(nr), rueck),
      vor = lauf(v, 0.3, 0.72),
      y = mix(W + 0.03, -W - 0.012, vor),
      hoch = 1 - teil(v, 0.2, 0.29) + teil(v, 0.74, 0.82),
      heim = teil(v, 0.76, 1);
    bis(d.genutet, d.glatt, R > 1 ? d.ringe : 3 * fertig, d.ringe);
    d.nut.visible = R < 2 && v < 0.76 && vor > 0;
    Z.hin(d.nut, d.x(nr), W, zo + 0.0002);
    d.nut.scale.z = max(1e-4, min(2 * W, W - y));
    const weg = R > 1 ? teil(u, 0, 0.12) : 0;
    Z.hin(d.fuehrung, x, 0, zo + 0.0002);
    d.fuehrung.visible = weg < 1;
    d.fuehrung.position.y += 0.02 * sin(PI * rueck) * (R > 1 ? 0 : 1) + 0.3 * weg;
    const fy = heim > 0 ? mix(y, W + 0.03, heim) : y,
      lage = [x, fy, zo + 0.0125 * 0 + 0.055 * hoch * (R > 1 ? 1 : 1)];
    if (R > 1)
      GGFKIT.ort(mix(x, T[0] - 0.05, weg), mix(W, 0.12, weg), mix(zo + 0.05, T[2] + 0.014, weg) + 0.12 * sin(PI * weg), F.position); // prettier-ignore
    else GGFKIT.ort(...lage, F.position);
    F.quaternion.setFromAxisAngle(HOCH, R > 1 ? 0.6 * weg : 0);
    {
      const A = an(F, ...FMWERK.KORD.p),
        a = nach(F, ...FMWERK.KORD.d);
      FKABEL.bogen(d.kabel.P, A, a, [-0.42, -0.62, 0.006], [0, -0.5, -1], 1.8, FKABEL.kante([-T[0], T[0], -T[1], T[1], T[2]], [-L, L, -W, W, zo]), KD); // prettier-ignore
      d.kabel.haut(KD);
    }
    const fraest = R < 2 && vor > 0 && vor < 1;
    if (R < 2) {
      ich.r = an(F, 0, 0.004, FMWERK.FR.griff);
      ich.rh = Object.assign(d.H[0], { art: 'rund', r: 0.036, f: nach(F, 0.3, -1, -0.1), n: nach(F, 0.95, 0.2, -0.1) });
      // the other hand holds the slat down, at its fence
      ich.l = an(d.fuehrung, -FMWERK.FR.b - FB / 2 - 0.0, W - 0.05, 0.0126);
      ich.lh = Object.assign(d.H[1], { art: 'flach', f: [0.25, -1, 0], n: [0, 0, -1] });
      ich.x = x + 0.02;
      ich.an = [x, fy * 0.6, zo];
    }
    d.span.stelle(t, [x, y + 0.02, zo + 0.002], [0.9, 0.9, 0.7], fraest ? 1 : 0);
    // ---- the blank in his hands, its edge to the light ----
    d.brett.visible = R === 2;
    if (R === 2) {
      const nimmt = teil(u, 0.08, 0.3),
        dreht = teil(u, 0.3, 0.46),
        h = Z.B.h / 1000,
        c = 0.5 - 0.5 * cos(2 * PI * lauf(u, 0.5, 0.96));
      Z.hin(d.brett, mix(0.1, 0.02, nimmt), mix(0.0, 0.2, nimmt), mix(zo + h / 2 + 0.001, zo + 0.2, nimmt), 0, 62 * dreht); // prettier-ignore
      ich.beugt = nimmt < 0.4;
      ich.x = 0.05;
      ich.an = [d.brett.position.x, -d.brett.position.z, d.brett.position.y];
      if (u > 0.05) {
        // a hand round either end, the fingers on the face one sees, the thumbs behind it
        const n = nach(d.brett, 0, 0, -1);
        ich.l = an(d.brett, Z.B.l / 2000, 0, 0);
        ich.r = an(d.brett, -Z.B.l / 2000, 0, 0);
        ich.lh = Object.assign(d.H[1], { art: 'brett', f: nach(d.brett, -1, 0, 0), n, r: h / 2 });
        ich.rh = Object.assign(d.H[0], { art: 'brett', f: nach(d.brett, 1, 0, 0), n, r: h / 2 });
      }
      if (u > 0.48) {
        // one hand goes along the broken edge
        ich.r = an(d.brett, mix(-0.42, 0.3, c) * (Z.B.l / 1000), Z.B.b / 2000 - 0.002, h / 2 - 0.001);
        ich.rh = Object.assign(d.H[0], { art: 'kante', r: undefined, f: nach(d.brett, 0.35, -1, -0.15), n: nach(d.brett, 0, -0.35, -1) }); // prettier-ignore
        ich.an = ich.r;
      }
    }
    return { leute: [ich, null], ton: { rpm: R < 2 ? 26000 : 0, last: fraest ? 0.25 : 0.02, v: 0, sauger: false } };
  },
  blick(Z, was, u) {
    const { zo } = Z.d;
    if (was === 'nuten') return u < 0.34 ? [[0.98, -0.8, zo + 0.76], [-0.1, 0.08, zo - 0.02], 45, 'nuten'] : [[0.5, -0.42, zo + 0.42], [-0.13, 0.06, zo - 0.01], 42, 'nah']; // prettier-ignore
    if (was === 'weiter') return [[-0.78, -0.92, zo + 0.7], [0.14, 0.04, zo - 0.04], 46, 'weiter'];
    return u < 0.42 ? [[0.52, -0.92, zo + 0.42], [0.02, 0.2, zo + 0.16], 44, 'probe'] : [[0.26, -0.42, zo + 0.36], [0.02, 0.2, zo + 0.18], 38, 'kante']; // prettier-ignore
  },
});
// ================================================================ six boards, one face ================================================================
const FT = { w: 1.62, d: 0.86, h: 0.86 };
GGFSTAT.zeichne('feld', {
  sperr: [[-FT.w / 2, FT.w / 2, -FT.d / 2, FT.d / 2]],
  bau(Z) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      YV = (d.yv = 0.05), // the field lies a little towards him
      X = 1.5 * l,
      Y = b;
    Z.dazu(Z.tisch({ w: FT.w, d: FT.d, h: FT.h, matte: false }));
    const N = Z.neu(),
      { quader } = N,
      hl = h * 0.72; // the slats are lower than the boards
    N.teil('rahmen').stoff('matt');
    quader(-X - 0.06, X + 0.06, YV - Y - 0.06, YV + Y + 0.05, FT.h, FT.h + 0.004, '#2f3f39', { f: 0.001 });
    quader(-X - 0.032, X + 0.06, YV - Y - 0.034, YV - Y - 0.002, FT.h + 0.004, FT.h + 0.004 + hl, '#c9a068', {
      f: 0.002,
    });
    quader(-X - 0.034, -X - 0.002, YV - Y - 0.002, YV + Y + 0.04, FT.h + 0.004, FT.h + 0.004 + hl, '#c9a068', { f: 0.002 }); // prettier-ignore
    quader(X + 0.024, X + 0.054, YV - Y - 0.002, YV + Y + 0.04, FT.h + 0.004, FT.h + 0.004 + hl, '#c9a068', { f: 0.002 }); // prettier-ignore
    N.teil('keil').stoff('matt');
    N.platte('z', [[0, -0.13], [0.0125, -0.13], [0.021, 0.13], [0, 0.13]], 0.004, 0.004 + hl * 0.95, '#a97a45'); // prettier-ignore
    const Q = N.fertig();
    Z.dazu(Z.netz(Q, 'rahmen'));
    d.keil = Z.dazu(Z.netz(Q, 'keil'));
    d.zb = FT.h + 0.004 + h / 2;
    d.zo = FT.h + 0.004 + h;
    d.ort = i => [(i % 3) * l - l, YV + (i < 3 ? -b / 2 : b / 2)];
    d.viele = Z.bretter(6, 'fein');
    Z.dazu(d.viele.G);
    d.letztes = Z.dazu(Z.brett('fein'));
    Z.griff(d.letztes, { kasten: [l, b, h], l: [l / 2, 0, 0], r: [-l / 2, 0, 0] });
    d.X = X;
    d.Y = Y;
    d.bahn = bahnen(X - 0.06, Y - 0.055, 6);
    d.staub = schleier(Z, X - 0.003, Y - 0.003, d.bahn, 96, 40);
    Z.dazu(d.staub.o, 0, YV, d.zo + 0.0005);
    schleifgeraet(Z, '#d9cba6');
    d.T = [FT.w / 2, FT.d / 2, FT.h];
    schlauch(Z, d.T);
    d.nebel = Z.fahne({ n: 26, farbe: '#ecd9b4', mass: [0.004, 0.004, 0.004], leben: 0.5, g: 0.6, streu: 0.25, wachs: 1.4, deck: 0.26 }); // prettier-ignore
    Z.dazu(d.nebel.G);
    aufraeumen(Z);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      { X, Y, yv, zo, zb, T } = d,
      R = ['legen', 'bahnen', 'fuehlen'].indexOf(was),
      vorn = FT.d / 2 + 0.23,
      ich = { x: 0, y: vorn, az: 180, an: [0, 0, zo] },
      g = d.geraet,
      l = B.l / 1000;
    // ---- the sixth one comes to the others, then the wedge ----
    const legt = R > 0 ? 1 : teil(u, 0.1, 0.42),
      [x5, y5] = d.ort(5);
    d.viele.zahl(5);
    for (let i = 0; i < 5; i++) d.viele.setz(i, ...d.ort(i), zb, i % 2 ? 180 : 0);
    Z.hin(d.letztes, mix(x5 + 0.1, x5, legt), mix(vorn - 0.32, y5, legt), mix(zo + 0.2, zb, teil(legt, 0.35, 1)), 0, 18 * (1 - teil(legt, 0.3, 0.9))); // prettier-ignore
    const keilt = R > 0 ? 1 : teil(u, 0.62, 0.86),
      kx = X + 0.0015,
      ky = mix(yv + 0.33, yv + 0.06, keilt);
    Z.hin(d.keil, kx, ky, FT.h);
    if (R === 0) {
      ich.x = mix(x5 + 0.1, X - 0.12, teil(u, 0.42, 0.6));
      ich.an = u < 0.45 ? [x5, y5, zo] : [X, yv + 0.1, zo];
      if (u < 0.44) ich.e = d.letztes;
      else {
        ich.r = [kx + 0.008, ky + 0.13 + 0.01, FT.h + 0.016];
        ich.rh = FLACH2;
        ich.l = [X - 0.16, yv + Y - 0.07, zo + 0.001];
        ich.lh = FLACH;
      }
    }
    // ---- the sander over all of them ----
    const k = R > 1 ? 1 : R < 1 ? 0 : lauf(u, 0.08, 0.95),
      [x, y] = d.bahn(k),
      reibt = R === 1 && k > 0 && k < 1,
      ruht = R === 1 ? 1 - teil(u, 0, 0.075) : R === 2 ? teil(u, 0, 0.14) : 1;
    ich.x = R === 1 ? x * 0.86 : ich.x;
    aufFlaeche(g, x, y + yv, zo, ich.x, vorn);
    if (ruht > 0) {
      _p.copy(g.position);
      _q.copy(g.quaternion);
      GGFKIT.ort(X - 0.1 + 0.05, FT.d / 2 - 0.09 + 0.0, FT.h + 0.012, g.position);
      // (there is no room beside the field: it stands on the board at the far end, on its disc)
      GGFKIT.ort(-X + 0.12, yv - 0.02, zo + DISC, g.position);
      g.quaternion.setFromAxisAngle(HOCH, 0.35);
      const w = g.position.clone(),
        v = g.quaternion.clone();
      g.position.lerpVectors(_p, w, ruht).y += 0.12 * sin(PI * ruht);
      g.quaternion.slerpQuaternions(_q, v, ruht);
    }
    if (R === 1) {
      amGeraet(d, ich, false, false);
      ich.beugt = true;
      ich.an = [g.position.x, -g.position.z, zo];
    }
    d.staub.setz(k, 0.3);
    haenge(Z, T, [X, Y + abs(yv), zo]);
    d.nebel.stelle(t, [g.position.x, -g.position.z, zo + 0.004], [0, 0.12, 0.06], reibt ? 1 : 0);
    if (R === 2) {
      if (ruht < 1) {
        amGeraet(d, ich, false, false);
        ich.x = mix(x * 0.86, -X + 0.3, ruht);
      } else {
        const q = 0.5 - 0.5 * cos(2 * PI * lauf(u, 0.2, 0.98));
        ich.r = [mix(-l * 0.9, l * 1.25, q), yv + 0.04 + 0.06 * sin(7 * q), zo + 0.002];
        ich.rh = FLACH;
        ich.x = mix(-l * 0.5, l * 0.95, q) + 0.08;
        ich.an = ich.r;
      }
    }
    return { leute: [ich, null], ton: { rpm: reibt ? 9500 : 0, last: reibt ? 0.18 : 0.03, v: 0, sauger: R === 1 } };
  },
  blick(Z, was, u) {
    const { zo } = Z.d;
    if (was === 'legen') return u < 0.5 ? [[-0.9, -1.1, zo + 0.95], [0.12, 0.1, zo - 0.05], 50, 'legen'] : [[1.5, -0.3, zo + 0.7], [0.45, 0.16, zo - 0.05], 44, 'keil']; // prettier-ignore
    if (was === 'bahnen') return [[-1.15, -1.0, zo + 1.0], [0.06, 0.08, zo - 0.08], 52, 'bahnen'];
    return [[0.95, -0.95, zo + 0.75], [0.0, 0.1, zo - 0.04], 48, 'fuehlen'];
  },
});
