// V39: the workshop's mark goes on the board (scene `laser` of fert/fert_st_laser.js, one board or four) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FSTATION } from '../fert/fert_station.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp } = GGFKIT,
  { sin, cos, abs, PI, hypot, floor, round, atan2, min, max } = Math,
  D2R = PI / 180;
// ---------------------------------------------------------------- the mark ----------------------------------------------------------------
// A plain leaf and the name of the village in lines of its own: u to the right for who stands in front, v up, millimetres. It is burnt column by column, so its small pieces lie in
// the order in which the light meets them – how far it is done is how many of them are drawn.
export const GGZEICHEN = (() => {
  const W = 92,
    H = 27,
    PX = 0.5,
    HOCH = 0.0016; // over the wood: nearer it flickers from afar
  const bogen = (cx, cy, rx, ry, a, b, n = 10) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const w = (a + ((b - a) * i) / n) * D2R;
      return [cx + rx * cos(w), cy + ry * sin(w)];
    });
  // (one: the height of a small letter)
  const ABC = {
    R: [0.98, [[0, 0], [0, 1.5]], [[0, 1.5], [0.42, 1.5], ...bogen(0.42, 1.12, 0.4, 0.38, 90, -90), [0, 0.74]], [[0.42, 0.74], [0.92, 0]]],
    a: [0.86, bogen(0.4, 0.5, 0.4, 0.5, 40, 320, 16), [[0.8, 1], [0.8, 0]]],
    t: [0.56, [[0.22, 1.42], [0.22, 0.28], ...bogen(0.44, 0.24, 0.22, 0.24, 180, 285, 5)], [[0, 0.98], [0.5, 0.98]]],
    s: [0.68, [...bogen(0.33, 0.74, 0.28, 0.25, 35, 250, 9), ...bogen(0.33, 0.26, 0.3, 0.26, 75, -145, 10)]],
    c: [0.76, bogen(0.42, 0.5, 0.42, 0.5, 48, 312, 16)],
    h: [0.82, [[0, 0], [0, 1.5]], [[0, 0.55], ...bogen(0.36, 0.62, 0.36, 0.38, 165, 0, 8), [0.72, 0]]],
    e: [0.84, [[0.02, 0.52], [0.8, 0.52], ...bogen(0.41, 0.5, 0.4, 0.5, 3, 318, 16)]],
    r: [0.5, [[0, 0], [0, 1]], [[0, 0.5], ...bogen(0.42, 0.55, 0.42, 0.45, 172, 78, 6)]],
  }; // prettier-ignore
  const strecke = (p, a, b) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      k = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1), 0, 1);
    return hypot(p[0] - a[0] - x * k, p[1] - a[1] - y * k);
  };
  let N = null;
  // the pieces: places in millimetres about the middle of the mark, and how many of them are done when a column is
  function stuecke() {
    if (N) return N;
    const S = [], // [from, to, half its width]
      E = 8.4; // mm, a small letter
    let u = 30;
    for (const b of 'Ratscher') {
      const [w, ...L] = ABC[b];
      for (const P of L) for (let i = 1; i < P.length; i++) S.push([P[i - 1], P[i]].map(p => [u + p[0] * E, 7.4 + p[1] * E]).concat(0.62)); // prettier-ignore
      u += (w + 0.13) * E;
    }
    const breit = (92 - 30) / (u - 0.13 * E - 30); // (the word fills its place)
    for (const s of S) for (const p of [s[0], s[1]]) p[0] = 30 + (p[0] - 30) * breit;
    S.push([[30, 3.2], [91.5, 3.2], 0.36]); // prettier-ignore
    // the leaf stands a little aslant on its stalk; its ribs stay bare
    const a = 24 * D2R,
      dreh = (x, y) => [12.5 + x * cos(a) + y * sin(a), 2.2 - x * sin(a) + y * cos(a)],
      innen = p => {
        const x = (p[0] - 12.5) * cos(a) - (p[1] - 2.2) * sin(a),
          y = (p[0] - 12.5) * sin(a) + (p[1] - 2.2) * cos(a),
          k = (y - 2.5) / 23;
        if (k <= 0 || k >= 1) return false;
        if (abs(x) > 8.2 * sin(PI * k ** 0.82) ** 0.85) return false;
        if (abs(x) < 0.42) return false;
        const q = (y - abs(x) * 0.62 - 4.5) / 4.1; // the side ribs run up to the edge
        return !(q > -0.1 && q < 4.2 && abs(q - round(q)) * 4.1 * 0.85 < 0.36);
      };
    S.push([dreh(0, -1.6), dreh(0, 3.4), 0.5]);
    const pos = [],
      col = [],
      bis = [],
      z = FNETZ.zufall(23),
      NX = round(W / PX),
      NY = round(H / PX);
    for (let i = 0; i < NX; i++) {
      const x = (i + 0.5) * PX,
        R = [];
      let von = -1;
      for (let j = 0; j <= NY; j++) {
        const p = [x, (j + 0.5) * PX],
          an = j < NY && (S.some(([s, e, w]) => x > min(s[0], e[0]) - w && x < max(s[0], e[0]) + w && strecke(p, s, e) < w) || (x < 28 && innen(p))); // prettier-ignore
        if (an && von < 0) von = j;
        if (!an && von >= 0) {
          R.push([von * PX, j * PX]);
          von = -1;
        }
      }
      if (i % 2) R.reverse();
      for (const [v0, v1] of R) {
        const f = 0.75 + 0.5 * z();
        // (u to the right is −x of the board, v up is −y)
        for (const [q, v] of [[i * PX, v0], [(i + 1) * PX, v0], [(i + 1) * PX, v1], [i * PX, v1]]) pos.push(-(q - W / 2) / 1000, 0, (v - H / 2) / 1000); // prettier-ignore
        for (let k = 0; k < 4; k++) col.push(0.026 * f, 0.0125 * f, 0.0058 * f);
      }
      bis.push(pos.length / 12);
    }
    const n = pos.length / 12,
      idx = [];
    for (let k = 0; k < n; k++) idx.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3);
    const nor = new Float32Array(pos.length);
    for (let k = 1; k < nor.length; k += 3) nor[k] = 1;
    return (N = { netz: { pos: Float32Array.from(pos), nor, col: Float32Array.from(col), idx: Uint32Array.from(idx) }, bis, NX }); // prettier-ignore
  }
  // the mark as something to lay on a board: .bis(k) burnt so far (0 … 1)
  function neu() {
    const { netz, bis, NX } = stuecke(),
      g = FSTOFF.geo(netz),
      m = GGFKIT.netz(g, FSTOFF.mat('matt'), 'zeichen');
    m.castShadow = false;
    return {
      m,
      bis(k) {
        const i = round(clamp(k, 0, 1) * NX);
        m.visible = i > 0;
        g.setDrawRange(0, i ? bis[i - 1] * 6 : 0);
      },
    };
  }
  // where its middle lies on a board: near the edge one stands at, at the right hand
  const ort = B => [-B.l / 2000 + 0.042 + W / 2000, B.b / 2000 - 0.04 - H / 2000, B.h / 2000 + HOCH];
  return { W: W / 1000, H: H / 1000, HOCH, neu, ort };
})();
// ---------------------------------------------------------------- the laser ----------------------------------------------------------------
const T = 0.78, // its stand
  ZW = T + 0.0355, // the honeycomb
  ZT = 0.8, // the table beside it
  UNTER = -0.011; // hands take a board so far below its middle: their fingers lie under it, not in it
GGFSTAT.zeichne('laser', {
  bau(Z) {
    const { B, d } = Z,
      vier = Z.wege.gravur === 'vier',
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      X = vier ? 0.62 : 0.4,
      Y = vier ? 0.44 : 0.33,
      x0 = -X + 0.03,
      x1 = X - 0.03,
      y0 = -Y + 0.03,
      y1 = Y - 0.03,
      F = FZELLE.laser({ breit: vier, teile: true }),
      n = k => Z.netz(F, k);
    Object.assign(d, { vier, X, Y, x0, x1, y0, y1, z1: T + 0.24, l, b, h, vorn: Y + (vier ? 0.27 : 0.29), auf: vier ? 63 : 76, wx: vier ? -0.42 : -0.28 }); // prettier-ignore
    Z.dazu(n('fest'));
    d.deckel = Z.dazu(n('deckel'));
    d.stab = new THREE.Object3D(); // the bar at its front edge
    GGFKIT.setz(d.stab, 0, y1 - y0 + 0.046, -0.136);
    d.deckel.add(d.stab);
    Z.griff(d.stab, { l: [0.11, 0, 0], r: [-0.11, 0, 0], oben: true, kasten: [0.34, 0.02, 0.02] });
    d.federn = [-1, 1].map(s => ({ s, f: Z.dazu(n('feder')), k: Z.dazu(n('stange')) }));
    d.bruecke = Z.dazu(n('bruecke'));
    d.kopf = Z.dazu(n('kopf'));
    d.strahl = Z.dazu(n('strahl'));
    // where the boards lie: a corner of two strips for each, at his left and behind the board
    d.platz = [];
    const xa = x1 - 0.057, // (a hand has room beside it)
      ya = vier ? [0.345 - 2 * b - 0.03, 0.345 - b] : [-0.1];
    for (const y of ya) for (let i = 0; i < (vier ? 2 : 1); i++) d.platz.push([xa - i * (l + 0.02) - l / 2, y + b / 2]);
    const N = Z.neu();
    N.teil('fest').stoff('metall');
    for (const [x, y] of d.platz) {
      N.quader(x + l / 2, x + l / 2 + 0.012, y - b / 2 - 0.012, y - b / 2 + 0.15, ZW, ZW + 0.012, '#b9bfc2', { f: 0.001, k: true }); // prettier-ignore
      N.quader(x + l / 2 - 0.2, x + l / 2, y - b / 2 - 0.012, y - b / 2, ZW, ZW + 0.012, '#b9bfc2', { f: 0.001, k: true }); // prettier-ignore
    }
    // the mouth of the hose in the back wall
    N.stoff('matt');
    N.zyl('y', [-X + 0.22, 0, T + 0.14], 0.047, y0 + 0.012, y0 + 0.014, '#141617', { seg: 22, f: 0 });
    N.stoff('metall');
    for (let i = -3; i <= 3; i++) N.quader(-X + 0.22 - 0.04, -X + 0.22 + 0.04, y0 + 0.014, y0 + 0.017, T + 0.14 + i * 0.012 - 0.0015, T + 0.14 + i * 0.012 + 0.0015, '#8d9397', { f: 0 }); // prettier-ignore
    N.teil('lampe').stoff('licht');
    N.zyl('y', [x0 + 0.135, 0, T + 0.0575], 0.0045, y1 + 0.013, y1 + 0.0148, '#ffffff', { seg: 12, f: 0 });
    N.teil('glut').stoff('licht');
    N.zyl('z', [0, 0, 0], 0.0014, 0, 0.002, '#ffffff', { seg: 10, f: 0 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.lampe = Z.dazu(Z.netz(Q, 'lampe'));
    d.glut = Z.dazu(Z.netz(Q, 'glut'));
    // the table at his left: boards that wait, boards that are done
    d.tx = X + 0.07 + 0.55;
    Z.dazu(Z.tisch({ w: 1.1, d: 0.62, h: ZT, matte: false }), d.tx, Y - 0.31, 0);
    d.sx = [d.tx - 0.275, d.tx + 0.275]; // the two stacks
    d.sy = Y - 0.03 - b / 2 - 0.02;
    d.n0 = 2; // boards below those of this scene, in either stack
    const L = Z.bretter(2 * d.n0, 'oel');
    Z.dazu(L.G);
    L.zahl(2 * d.n0);
    for (let i = 0; i < 2 * d.n0; i++) L.setz(i, d.sx[i % 2] + 0.004 * sin(i * 5), d.sy + 0.004 * cos(i * 3), ZT + h / 2 + floor(i / 2) * h, 0.8 * sin(i * 7)); // prettier-ignore
    const fertig = GGZEICHEN.neu(),
      o = GGZEICHEN.ort(B);
    Z.dazu(fertig.m, d.sx[1] + o[0], d.sy + o[1], ZT + d.n0 * h + GGZEICHEN.HOCH);
    fertig.bis(1);
    // the eye close to the marks at the front, between the bridge and the front edge of the lid
    const [mx, my] = [d.platz[vier ? 2 : 0][0] + o[0], d.platz[vier ? 2 : 0][1] + o[1]];
    d.nah = vier ? [[mx + 0.08, my + 0.12, 1.5], [mx - 0.24, my - 0.03, 0.86]] : [[mx + 0.3, my + 0.17, 1.2], [mx - 0.02, my - 0.01, 0.85]]; // prettier-ignore
    // the boards of this scene, each with its mark
    d.brett = d.platz.map((_, i) => {
      const g = Z.dazu(Z.brett('oel')),
        z = GGZEICHEN.neu();
      GGFKIT.setz(z.m, ...o);
      g.add(z.m);
      // (one that comes to lie beside another is held by its near edge there)
      Z.griff(g, { l: i % 2 ? [l / 2 - 0.09, b / 2, 0] : [l / 2, 0.02, 0], r: [-l / 2, 0.02, 0], kasten: [l, max(b, 0.244), h], mitte: [0, (b - max(b, 0.244)) / 2, UNTER] }); // prettier-ignore
      return { g, z };
    });
    d.rauch = Z.fahne({ n: 34, farbe: '#c9ced1', mass: [0.008], leben: 1.5, g: -0.02, streu: 0.03, weit: 0.004, wachs: 2.2, deck: 0.12 }); // prettier-ignore
    Z.dazu(d.rauch.G);
    this.sperr = [
      [-X, X, -Y - 0.08, Y],
      [d.tx - 0.55, d.tx + 0.55, Y - 0.62, Y],
    ];
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { h, vorn, platz, wx } = d,
      n = platz.length,
      ORDER = d.vier ? ['auf', 'hinten', 'vorn', 'zu', 'brennen', 'raus', 'ansehen'] : ['auf', 'einlegen', 'zu', 'brennen', 'raus', 'ansehen'], // prettier-ignore
      S = ORDER.indexOf(was),
      ist = k => (S > ORDER.indexOf(k) ? 1 : S < ORDER.indexOf(k) ? 0 : u),
      ich = { x: 0, y: vorn, az: 180, an: [0, 0, 1] };
    const tx = min(-0.06, d.x0 + 0.42); // from there his finger reaches the key
    // ---- the lid: he lifts it, the springs take it the last bit ----
    const hebt = (k, a, e) => 0.86 * teil(k, a, e) + 0.14 * teil(k, e - 0.06, e + 0.12),
      LID = { auf: [0.2, 0.66], zu: [0.12, 0.48], raus: d.vier ? [0.1, 0.3] : [0.12, 0.34] };
    const w = d.auf * (hebt(ist('auf'), ...LID.auf) - teil(ist('zu'), ...LID.zu) + hebt(ist('raus'), ...LID.raus)); // prettier-ignore
    const yh = d.y0 + 0.004,
      c = cos(w * D2R),
      s = sin(w * D2R);
    Z.hin(d.deckel, 0, yh, d.z1, 0, w);
    for (const { s: seite, f, k } of d.federn) {
      const x = seite * (d.x1 + 0.014),
        A = [d.y0 + 0.36, T + 0.05],
        P = [yh + 0.17 * c - 0.008 * s, d.z1 + 0.17 * s + 0.008 * c],
        a = atan2(P[1] - A[1], P[0] - A[0]) / D2R;
      Z.hin(f, x, A[0], A[1], 0, a);
      Z.hin(k, x, P[0], P[1], 0, a + 180);
    }
    // ---- the head: parked at his right, then over each mark in turn, column by column ----
    const o = GGZEICHEN.ort(Z.B),
      park = d.x0 + (d.vier ? 0.046 : 0.09),
      hinten = d.y0 + 0.13, // (parked at the back: his arm has room at the front)
      br = ist('brennen'),
      HIN = d.vier ? 0.24 : 0.1, // so much of a mark's time is the way to it
      zug = clamp((br - 0.07) / 0.86, 0, 0.99999) * n,
      j = floor(zug),
      f = zug - j,
      brennt = br > 0.07 && br < 0.93 && f > HIN,
      folge = d.vier ? [2, 3, 1, 0] : [0], // (the front ones first, back along the others)
      orte = folge.map(i => [platz[i][0] + o[0], platz[i][1] + o[1]]),
      a0 = p => p[0] + GGZEICHEN.W / 2 + 0.004, // (from his left to his right: as one reads)
      ab = j ? [orte[j - 1][0] - GGZEICHEN.W / 2, orte[j - 1][1]] : [park, hinten];
    const k = clamp((f - HIN) / (1 - HIN), 0, 1),
      hin = j ? teil(f, 0, HIN) : teil(br, 0.01, 0.07 + (0.86 * HIN) / n), // (to the first one straight from where it is parked)
      zeile = 2 * abs(((t * 1.9) % 1) - 0.5) * 2 - 1; // to and fro
    let hx = mix(mix(ab[0], a0(orte[j]), hin), orte[j][0] - GGZEICHEN.W / 2, k),
      hy =
        mix(ab[1], orte[j][1], hin) +
        (GGZEICHEN.H / 2 + 0.004) * zeile * (teil(f, HIN - 0.02, HIN + 0.02) - teil(f, 0.97, 1));
    const heim = teil(br, 0.93, 1);
    if (br >= 0.93) [hx, hy] = [mix(orte[n - 1][0] - GGZEICHEN.W / 2, park, heim), mix(orte[n - 1][1], hinten, heim)]; // prettier-ignore
    Z.hin(d.bruecke, hx + 0.031, 0, 0);
    Z.hin(d.kopf, hx, hy, 0);
    const zo = ZW + h; // the boards' upper side
    d.strahl.visible = d.glut.visible = brennt;
    Z.hin(d.strahl, hx, hy, T + 0.078);
    d.strahl.scale.y = T + 0.078 - zo;
    Z.hin(d.glut, hx, hy, zo + 0.001);
    d.lampe.visible = br > 0 && br < 1;
    folge.forEach((q, i) => d.brett[q].z.bis(br >= 0.93 || i < j ? 1 : i > j ? 0 : k));
    const zieht = [-d.X + 0.22 - hx, d.y0 + 0.02 - hy, T + 0.14 - zo];
    d.rauch.stelle(t, [hx, hy, zo + 0.004], zieht.map(v => v / 1.45), brennt ? 1 : 0); // prettier-ignore
    // ---- the boards ----
    const hoehe = k => ZT + h / 2 + (d.n0 + k) * h,
      wartet = i => [d.sx[0], d.sy, hoehe(d.vier ? [2, 3, 0, 1][i] : 0)],
      fertig = k => [d.sx[1], d.sy, hoehe(k)],
      liegt = i => [platz[i][0], platz[i][1], ZW + h / 2 + 0.0003],
      setz = (i, q) => Z.hin(d.brett[i].g, ...q, 0),
      haelt = i => {
        const q = d.brett[i].g.position;
        ich.e = d.brett[i].g;
        ich.an = [q.x, -q.z, q.y];
      };
    // in the box his hands come from above, the fingers at the ends of the board, the wrists over the rail and the wall
    const fasst = (i, links = true) => {
      const q = d.brett[i].g.position;
      for (const [k, s] of [
        ['l', 1],
        ['r', -1],
      ]) {
        ich[k] = [q.x + s * (d.l / 2 + 0.006), -q.z + 0.045, q.y + 0.05];
        ich[k + 'h'] = { art: 'flach', n: [-s, 0, 0], f: [(d.vier && s < 0 ? 0.34 : 0.14) * s, -0.4, -0.9] };
      }
      if (!links) {
        // (out of the gap before the board is pushed up to its neighbour)
        ich.l = [q.x + d.l / 2 - 0.03, -q.z + 0.08, q.y + 0.16];
        ich.lh = { art: 'locker', f: [0, -1, -0.6], n: [0, 0, -1] };
      }
      ich.an = [q.x, -q.z, q.y];
    };
    // and out of it, or on their way in: over the rim
    const ueberRand = () => {
      ich.l = [ich.x + 0.2, d.y1 + 0.02, d.z1 + 0.17];
      ich.r = [ich.x - 0.2, d.y1 + 0.02, d.z1 + 0.17];
      ich.lh = ich.rh = { art: 'locker', f: [0, -1, -0.6], n: [0, 0, -1] };
    };
    for (let i = 0; i < n; i++) setz(i, S < ORDER.indexOf('zu') ? wartet(i) : liegt(i));
    // one board on its way in (q: 0 … 1): over to the stack, both hands on it, up, back, down behind the front wall, against its corner, off
    const rein = (q, von) => {
      const A = wartet(0),
        E = liegt(0),
        hoch = teil(q, 0.27, 0.42),
        rueck = teil(q, 0.34, 0.58),
        an = teil(q, 0.84, 0.93);
      ich.x = mix(mix(von, A[0], teil(q, 0, 0.18)), E[0] * 0.8, rueck);
      setz(0, [
        mix(A[0], E[0] - 0.02 * (1 - an), rueck),
        mix(mix(A[1], vorn - 0.4, hoch), E[1] + 0.022 * (1 - an), teil(q, 0.56, 0.8)),
        mix(mix(A[2], 1.09, hoch), E[2], teil(q, 0.62, 0.84)),
      ]);
      if (q > 0.16 && q < 0.6) haelt(0);
      else if (q >= 0.6 && q < 0.95) fasst(0);
      else ich.an = q < 0.5 ? A : E;
      if (q >= 0.95) ueberRand();
    };
    // four places: two boards at a time, one on the other; the lower one stays at the left place, the upper one goes over to the right
    const paarRein = (a, q, von) => {
      const G = 0.21,
        f = clamp((q - G) / (1 - G), 0, 1),
        A = wartet(a),
        [E, F] = [liegt(a), liegt(a + 1)],
        hoch = teil(f, 0.08, 0.22),
        rueck = teil(f, 0.15, 0.42),
        p = [mix(A[0], E[0], rueck), mix(mix(A[1], vorn - 0.4, hoch), E[1], teil(f, 0.36, 0.52)), mix(mix(A[2], 1.09, hoch), E[2], teil(f, 0.42, 0.58))], // prettier-ignore
        um = teil(f, 0.71, 0.83),
        ab = teil(f, 0.81, 0.91);
      ich.x = mix(mix(mix(von, A[0], teil(q, 0, G)), E[0] * 0.8, rueck), F[0] * 0.8, teil(f, 0.66, 0.84));
      setz(a, p);
      setz(a + 1, [mix(p[0], F[0] - 0.014 * (1 - teil(f, 0.92, 0.97)), um), mix(p[1], F[1], um), mix(p[2] + h + 0.0005 + 0.05 * teil(f, 0.66, 0.73), F[2], ab)]); // prettier-ignore
      if (f > 0 && f < 0.38) haelt(a);
      else if (f >= 0.38 && f < 0.96) fasst(f < 0.6 ? a : a + 1, f < 0.9);
      else ich.an = f ? F : A;
      if (f >= 0.96) ueberRand();
    };
    const paarRaus = (a, q, von, lage, G) => {
      const f = clamp((q - G) / (1 - G), 0, 1),
        [E, F] = [liegt(a), liegt(a + 1)],
        A = fertig(lage),
        um = teil(f, 0.15, 0.31),
        weg = teil(f, 0.6, 0.89),
        ab = teil(f, 0.85, 0.96),
        p = [mix(E[0], A[0], weg), mix(mix(E[1], vorn - 0.4, teil(f, 0.5, 0.66)), A[1], ab), mix(mix(E[2], 1.1, teil(f, 0.46, 0.62)), A[2], ab)]; // prettier-ignore
      ich.x = mix(mix(mix(von, F[0] * 0.8, teil(q, 0, G)), E[0] * 0.8, teil(f, 0.16, 0.4)), A[0], weg);
      setz(a, p);
      setz(a + 1, [mix(F[0], p[0], um), mix(F[1], p[1], um), mix(mix(F[2], E[2] + h + 0.055, teil(f, 0.06, 0.17)), p[2] + h + 0.0005, teil(f, 0.29, 0.37))]); // prettier-ignore
      if (f > 0 && f < 0.58) fasst(f < 0.39 ? a + 1 : a);
      else if (f >= 0.58 && f < 0.975) haelt(a);
      else ich.an = f ? A : F;
      if (!f && q > G - 0.07) ueberRand();
    };
    const anStab = () => {
      const y = yh + (d.y1 - d.y0 + 0.046) * c + 0.136 * s,
        z = d.z1 + (d.y1 - d.y0 + 0.046) * s - 0.136 * c;
      ich.e = d.stab;
      ich.an = [0, y, z];
    };
    if (was === 'auf') {
      if (u > 0.08 && u < 0.7) anStab();
      ich.x = mix(0, 0.35, teil(u, 0.78, 1));
      if (u >= 0.7) ich.an = [d.sx[0], d.sy, ZT + 0.1];
    } else if (was === 'einlegen') rein(u, 0.35);
    else if (was === 'hinten') paarRein(0, u, 0.35);
    else if (was === 'vorn') {
      for (const i of [0, 1]) setz(i, liegt(i));
      paarRein(2, u, liegt(1)[0] * 0.8);
      if (u < 0.04) ueberRand();
    } else if (was === 'zu') {
      const von = liegt(n - 1)[0] * 0.8;
      ich.x = mix(von, 0, teil(u, 0, 0.1));
      if (u <= 0.04) ueberRand();
      if (u > 0.04 && u < 0.54) anStab();
      else if (u >= 0.54) {
        // the finger on the key, his other hand on the rim
        const dr = teil(u, 0.74, 0.8) - teil(u, 0.86, 0.92);
        ich.r = [d.x0 + 0.135, d.y1 + 0.036 - 0.021 * dr, T + 0.0575];
        ich.rh = { art: 'spitz', f: [0.12, -1, -0.12], n: [0.3, 0, -1] };
        ich.l = [tx + 0.24, d.y1 + 0.004, d.z1 + 0.018];
        ich.lh = { art: 'flach' };
        ich.an = ich.r;
        ich.x = mix(0, tx, teil(u, 0.54, 0.7));
        if (u > 0.93) {
          ich.r = [tx - 0.12, d.y1 + 0.02, d.z1 + 0.02];
          ich.rh = { art: 'flach' };
        }
      }
    } else if (was === 'brennen') {
      // he steps aside and looks on from there, his hands on the rim
      ich.x = mix(tx, wx, teil(u, 0, 0.1));
      ich.l = [wx + 0.13, d.y1 + 0.02, d.z1 + 0.02];
      ich.r = [wx - 0.13, d.y1 + 0.02, d.z1 + 0.02];
      ich.oben = true;
      ich.an = [hx, hy, zo];
    } else if (was === 'raus') {
      ich.x = mix(wx, 0, teil(u, 0, 0.08));
      const e = LID.raus[1] + 0.04;
      if (u > 0.03 && u < e) anStab();
      else if (u >= e) {
        const q = (u - e) / (1 - e);
        if (d.vier) paarRaus(2, q, 0, 0, 0.12);
        else {
          // up out of it, before his chest, over to the table
          const A = liegt(0),
            vor = teil(q, 0.36, 0.6),
            weg = teil(q, 0.6, 0.97);
          setz(0, [mix(mix(A[0], 0.1, vor), d.sx[1], weg), mix(A[1], vorn - 0.36, vor), mix(A[2], 1.13, teil(q, 0.26, 0.52))]); // prettier-ignore
          ich.x = mix(mix(0, d.l > 0.45 ? 0.07 : -0.05, teil(q, 0, 0.12)), d.sx[1], weg);
          if (q > 0.44) haelt(0);
          else if (q > 0.04) fasst(0);
          else ich.an = A;
        }
      }
    }
    if (was === 'ansehen') {
      const E = fertig(n - 1); // the one that comes last lies on top
      let q = u;
      if (d.vier) {
        for (const i of [2, 3]) setz(i, fertig(i - 2));
        if (u < 0.62) paarRaus(0, u / 0.62, d.sx[1], 2, 0.28);
        else for (const i of [0, 1]) setz(i, fertig(i + 2));
      } else {
        const kip = teil(q, 0.02, 0.14) - teil(q, 0.38, 0.48),
          ab = teil(q, 0.45, 0.58),
          p = [E[0], mix(vorn - 0.36 + 0.02 * kip, E[1], ab), mix(1.13 + 0.1 * kip, E[2], ab)];
        ich.x = E[0];
        Z.hin(d.brett[0].g, ...p, 0, -52 * kip);
        if (q < 0.62) ich.e = d.brett[0].g;
        ich.an = [p[0] + o[0] * kip, p[1] + 0.05 * kip, p[2]];
      }
      if (q >= 0.62) {
        // the thumb goes over it, once there and back
        const m = [E[0] + o[0], E[1] + o[1], E[2] + h / 2],
          w = mix(0.05, -0.045, teil(q, 0.68, 0.74)) + 0.08 * teil(q, 0.75, 0.8),
          fort = teil(q, 0.81, 0.87);
        ich.x = E[0] - 0.04 * teil(q, 0.62, 0.68);
        ich.r = [mix(m[0] + w, E[0] + 0.05, fort), mix(m[1] + 0.005, E[1] + d.b / 2 - 0.05, fort), m[2] + 0.005 + 0.03 * sin(PI * fort)]; // prettier-ignore
        ich.l = [E[0] + d.l / 2 - 0.02, E[1] + 0.02, m[2] + 0.005];
        ich.oben = true;
        ich.an = m;
      }
    }
    return { leute: [ich, null], ton: { rpm: br > 0 && br < 1 ? 2400 : 0, last: 0, v: 0, sauger: br > 0 && br < 1 } };
  },
  blick(Z, was, u) {
    const { d } = Z,
      g = d.vier ? 1.18 : 1;
    if (was === 'zu') return u < 0.56 ? [[1.5 * g, 0.98 * g, 1.6], [-0.05, 0.34, 1.16 + (d.vier ? 0.06 : 0)], 48, 'zu'] : [[d.x0 - 0.62, d.y1 + 0.62, 1.3], [d.x0 + 0.17, d.y1 + 0.06, 0.93], 38, 'taste']; // prettier-ignore
    if (was === 'brennen') return u < 0.6 ? [d.nah[0], d.nah[1], d.vier ? 52 : 38, 'nah'] : [[-1.35 * g, -0.75 * g, 1.65], [-0.05, 0.25, 1.05], 42, 'wartet']; // prettier-ignore
    if (was === 'ansehen' && (!d.vier || u > 0.64)) return [[d.sx[1] - 0.82, d.vorn + 0.24, 1.88], [d.sx[1] + 0.02, d.vorn - 0.36, 1.08], 42, 'stapel']; // prettier-ignore
    return [[-1.5 * g, -0.5 * g, 1.75], [0.3 * g, 0.28, 0.98], 46, 'seite'];
  },
});
// ---------------------------------------------------------------- the iron ----------------------------------------------------------------
const TT = 0.9045, // on the mat of the table
  STEH = 0.67; // there one stands
// a cable out of short pieces, laid anew in every picture: it goes from a to b, leaving them along va and vb
function kabel(Z, n, r, farbe) {
  const N = Z.neu();
  N.teil('fest').stoff('matt');
  N.zyl('z', [0, 0, 0], r, -0.5, 0.5, farbe, { seg: 7, f: 0 });
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 'fest'), n),
    P = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(1, 1, 1),
    auf = new THREE.Vector3(0, 1, 0);
  V.zahl(n);
  const bei = (a, va, b, vb, t, out) => {
    const u = 1 - t,
      k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t],
      w = i => a[i] * k[0] + (a[i] + va[i]) * k[1] + (b[i] + vb[i]) * k[2] + b[i] * k[3];
    return GGFKIT.ort(w(0), w(1), w(2), out);
  };
  return {
    G: V.G,
    lege(a, va, b, vb) {
      bei(a, va, b, vb, 0, P[0]);
      for (let i = 0; i < n; i++) {
        bei(a, va, b, vb, (i + 1) / n, P[1]);
        P[2].subVectors(P[1], P[0]);
        s.y = P[2].length() * 1.06;
        q.setFromUnitVectors(auf, P[2].normalize());
        V.setz(i, P[2].addVectors(P[0], P[1]).multiplyScalar(0.5), q, s);
        P[0].copy(P[1]);
      }
    },
  };
}
GGFSTAT.zeichne('brennstempel', {
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      N = Z.neu(),
      o = GGZEICHEN.ort(B);
    Z.dazu(Z.tisch({ w: 1.8, d: 0.8, h: 0.9 }));
    // the mark comes to lie right before him
    Object.assign(d, { l, b, h, mx: -0.02, my: 0.19 });
    d.dauer = Object.fromEntries(
      FSTATION.fuer('gravur', 'stempel')
        .schritte0(B, 'stempel', {})
        .map(q => [q[0], q[1]])
    );
    d.x0 = d.mx - o[0];
    d.y0 = d.my - o[1];
    d.ecke = [d.x0 - l / 2, d.y0 + b / 2]; // the corner the template sits on
    d.ruhe = [-0.44, 0.0, TT + 0.052]; // the iron in its rest
    d.st = [0.56, 0.24, TT + 0.0215]; // the template on the table
    d.brett = Z.dazu(Z.brett('oel'));
    Z.griff(d.brett, { l: [l / 2, 0, 0], r: [-l / 2, 0, 0], kasten: [l, max(b, 0.244), h], mitte: [0, 0, UNTER] });
    d.zeichen = GGZEICHEN.neu();
    GGFKIT.setz(d.zeichen.m, ...o);
    d.brett.add(d.zeichen.m);
    // the iron: its zero the middle of the brass face; heater, a shield, a shaft, a bar across for both hands
    N.teil('eisen').stoff('metall');
    N.quader(-0.047, 0.047, -0.0145, 0.0145, 0, 0.004, '#8a6a2c', { f: 0 });
    N.quader(-0.049, 0.049, -0.0165, 0.0165, 0.004, 0.02, '#b08d3e', { f: 0.0015, k: true });
    N.quader(-0.026, 0.026, -0.011, 0.011, 0.02, 0.034, '#8f9599', { f: 0.001, k: true });
    N.zyl('z', [0, 0, 0], 0.0135, 0.034, 0.15, '#777d81', { seg: 16 });
    for (let i = 0; i < 4; i++) N.zyl('z', [0, 0, 0], 0.0165, 0.052 + i * 0.022, 0.058 + i * 0.022, '#9aa1a6', { seg: 16, f: 0.0008 }); // prettier-ignore
    N.zyl('z', [0, 0, 0], 0.041, 0.15, 0.1535, '#c3c7c9', { seg: 26, f: 0.001 });
    N.zyl('z', [0, 0, 0], 0.0075, 0.1535, 0.295, '#b9bfc2', { seg: 12 });
    N.stoff('matt');
    N.zyl('x', [0, 0, 0.306], 0.0145, -0.13, -0.02, '#7a4a24', { seg: 16, f: 0.004 });
    N.zyl('x', [0, 0, 0.306], 0.0145, 0.02, 0.13, '#7a4a24', { seg: 16, f: 0.004 });
    N.quader(-0.021, 0.021, -0.015, 0.015, 0.29, 0.324, '#23272a', { f: 0.003, k: true });
    N.zyl('z', [0, -0.004, 0], 0.0065, 0.322, 0.342, '#1c1e20', { seg: 10 });
    // its rest: a plate, two posts, a fork open to the front that carries the shield
    const g = 0.15 + 0.052;
    N.teil('ablage').stoff('metall');
    N.quader(-0.085, 0.085, -0.07, 0.07, 0, 0.006, '#8f9599', { f: 0.001 });
    N.quader(-0.06, 0.06, -0.03, 0.03, 0.006, 0.012, '#d9d2c4', { f: 0 });
    for (const s of [-1, 1]) {
      N.quader(s * 0.068 - 0.006, s * 0.068 + 0.006, -0.012, 0.012, 0.006, g - 0.005, '#5b6368', { f: 0.001 });
      N.quader(s > 0 ? 0.019 : -0.074, s > 0 ? 0.074 : -0.019, -0.03, 0.035, g - 0.005, g - 0.0005, '#7d8488', {
        f: 0,
      });
    }
    N.quader(-0.019, 0.019, -0.03, -0.018, g - 0.005, g - 0.0005, '#7d8488', { f: 0 });
    // the box that keeps the heat, its knob, red and green
    N.teil('regler').stoff('lack');
    N.quader(-0.075, 0.075, -0.05, 0.05, 0.004, 0.08, '#3d4348', { f: 0.004, k: true });
    N.stoff('matt');
    N.quader(-0.066, 0.066, 0.05, 0.0518, 0.014, 0.07, '#d6dadb', { f: 0 });
    for (const s of [-1, 1]) N.quader(s * 0.055 - 0.012, s * 0.055 + 0.012, -0.04, 0.04, 0, 0.004, '#1c1e20', { f: 0 });
    N.teil('knopf').stoff('matt');
    N.zyl('y', [0, 0, 0], 0.017, 0, 0.018, '#1c1e20', { seg: 18, f: 0.002 });
    N.quader(-0.0012, 0.0012, 0.018, 0.0198, 0.004, 0.016, '#efe9da', { f: 0 });
    for (const [k, c] of [['rot', '#ff2a12'], ['gruen', '#28d060']]) {
      N.teil(k).stoff('lack');
      N.zyl('z', [0, 0, 0], 0.012, 0, 0.016, c, { seg: 16, f: 0.005 });
    } // prettier-ignore
    // the template: its zero over the board's corner; a window, two strips that reach over the edges
    N.teil('schablone').stoff('matt');
    N.ring('z', [[-0.012, -0.118], [0.18, -0.118], [0.18, 0.012], [-0.012, 0.012]], [[0.037, -0.0715], [0.139, -0.0715], [0.139, -0.0355], [0.037, -0.0355]], 0, 0.005, '#d2ab74', { innen: '#5a3b1f' }); // prettier-ignore
    N.quader(-0.012, -0.0005, -0.118, 0.012, -0.021, 0, '#8a5f38', { f: 0 });
    N.quader(-0.0005, 0.18, 0.0005, 0.012, -0.021, 0, '#8a5f38', { f: 0 });
    // a piece that was left over, with the first try on it
    N.teil('rest').stoff('matt');
    N.quader(-0.11, 0.11, -0.05, 0.05, 0, 0.022, '#8f6236', { f: 0.001, k: true });
    const Q = N.fertig(),
      n = k => Z.netz(Q, k);
    d.eisen = Z.dazu(n('eisen'));
    Z.dazu(n('ablage'), d.ruhe[0], d.ruhe[1], TT);
    d.rg = [-0.7, 0.16];
    Z.dazu(n('regler'), d.rg[0], d.rg[1], TT);
    d.knopf = Z.dazu(n('knopf'), d.rg[0] - 0.022, d.rg[1] + 0.052, TT + 0.042);
    // (the lamp on its lid: one sees it from everywhere)
    d.rot = Z.dazu(n('rot'), d.rg[0] + 0.03, d.rg[1], TT + 0.08);
    d.gruen = Z.dazu(n('gruen'), d.rg[0] + 0.03, d.rg[1], TT + 0.08);
    d.schablone = Z.dazu(n('schablone'));
    Z.dazu(n('rest'), 0.6, -0.16, TT, 6);
    const probe = GGZEICHEN.neu();
    probe.bis(1);
    Z.dazu(probe.m, 0.6, -0.16, TT + 0.022 + GGZEICHEN.HOCH, 6);
    d.kabel = kabel(Z, 30, 0.0034, '#1d1f21');
    Z.dazu(d.kabel.G);
    d.rauch = [0, 1].map(() => Z.fahne({ n: 26, farbe: '#d2d6d8', mass: [0.0055], leben: 2.1, g: -0.05, streu: 0.035, weit: 0.002, wachs: 3.4, deck: 0.13 })); // prettier-ignore
    for (const r of d.rauch) Z.dazu(r.G);
    this.sperr = [[-0.9, 0.9, -0.4, 0.4]];
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { l, h, b, x0, y0, mx, my, ecke, ruhe, st, rg } = d,
      REIHE = ['heizen', 'schablone', 'aufsetzen', 'druecken', 'abheben', 'ansehen'],
      S = REIHE.indexOf(was),
      ist = k => (S > REIHE.indexOf(k) ? 1 : S < REIHE.indexOf(k) ? 0 : u),
      zo = TT + h, // on the board
      ich = { x: 0, y: STEH, az: 180, an: [mx, my, zo] };
    // ---- the board comes from his left ----
    const he = ist('heizen'),
      ab = teil(he, 0.02, 0.24),
      bp = [mix(x0 + 0.3, x0, ab), mix(0.27, y0, ab), mix(TT + 0.22, TT + 0.0005 + h / 2, ab)],
      xb = x0 - 0.01; // (there he stands while he lays it down)
    Z.hin(d.brett, ...bp, 0);
    // ---- the heat ----
    const dreht = teil(he, 0.52, 0.72);
    d.knopf.rotation.set(0, 0, 0);
    d.knopf.rotateZ(-2.3 * dreht);
    const heiss = ist('schablone') > 0.8;
    d.rot.visible = he > 0.6 && !heiss;
    d.gruen.visible = heiss;
    // ---- the template ----
    const sc = ist('schablone'),
      an = ist('ansehen'),
      hol = teil(sc, 0.2, 0.62),
      weg = teil(an, 0.12, 0.4),
      // (first over the corner, then drawn tight against both edges)
      E = [ecke[0] - 0.02 * (1 - teil(sc, 0.7, 0.8)), ecke[1] + 0.02 * (1 - teil(sc, 0.7, 0.8)), zo + 0.0008],
      W = [0.5, 0.26, st[2]],
      sp = weg > 0 ? [mix(E[0], W[0], weg), mix(E[1], W[1], weg), mix(E[2], W[2], teil(weg, 0.4, 1)) + 0.13 * sin(PI * weg)] : [mix(st[0] - 0.08, E[0], hol), mix(st[1], E[1], hol), mix(st[2], E[2], teil(hol, 0.5, 1)) + 0.13 * sin(PI * hol)]; // prettier-ignore
    Z.hin(d.schablone, ...sp, 0);
    // ---- the iron: out of the fork to the front, over the window, straight down; and the same way back ----
    const auf = ist('aufsetzen'),
      dr = ist('druecken'),
      ho = ist('abheben'),
      WEG = [
        ruhe,
        [ruhe[0], ruhe[1], ruhe[2] + 0.02],
        [ruhe[0], ruhe[1] + 0.17, ruhe[2] + 0.05],
        [mx, my, zo + 0.12],
        [mx, my, zo + 0.0022],
      ],
      weit = k => {
        const T = [0, 0.1, 0.32, 0.72, 1],
          i = k >= 1 ? 3 : T.findIndex((q, j) => k >= q && k < T[j + 1]),
          f = teil(k, T[i], T[i + 1]);
        return WEG[i].map((v, j) => mix(v, WEG[i + 1][j], f));
      },
      p = weit(ho > 0 ? 1 - clamp((ho - 0.05) / 0.72, 0, 1) : clamp((auf - 0.18) / 0.8, 0, 1)),
      druck = teil(dr, 0.04, 0.16) * (1 - teil(ho, 0, 0.05)),
      wiegt = druck * (dr < 1 ? sin(PI * clamp((dr - 0.18) / 0.74, 0, 1)) : 0);
    Z.hin(d.eisen, p[0], p[1], p[2] - 0.0012 * druck, 0, 1.3 * wiegt * sin(t * 2.6), 1.1 * wiegt * cos(t * 2.2));
    d.zeichen.bis(dr > 0.1 ? 1 : 0);
    d.kabel.lege([rg[0] + 0.03, rg[1] - 0.05, TT + 0.03], [0.02, -0.26, 0.03], [p[0], p[1] - 0.004, p[2] + 0.342], [-0.1, -0.16, 0.16]); // prettier-ignore
    // smoke creeps out at two sides; a puff when the iron goes up, a thread that ends
    const qualm = 0.8 * (1 - teil(ho, 0.2, 0.7)) + 0.2 * (1 - teil(an, 0, 0.4));
    const seit = t - 0.4 + (S > 3 ? d.dauer.druecken : 0) + (S > 4 ? d.dauer.abheben : 0); // since it touched the wood
    d.rauch[0].stelle(seit, [mx - 0.052, my - 0.006, zo + 0.006], [-0.02, -0.015, 0.17], S > 2 ? qualm : 0);
    d.rauch[1].stelle(seit - 0.3, [mx + 0.02, my - 0.02, zo + 0.006], [0.015, -0.03, 0.19], S > 2 ? qualm * 0.8 : 0);
    // ---- his hands ----
    const griff = () => {
        ich.l = [p[0] + 0.078, p[1], p[2] + 0.306];
        ich.r = [p[0] - 0.078, p[1], p[2] + 0.306];
        ich.lh = ich.rh = { art: 'greif', r: 0.0145, f: [0, -0.86, -0.5 + 0.2 * druck], n: [0, -0.35, -1] };
      },
      haelt = () => {
        // the template at its two outer sides
        ich.r = [sp[0] - 0.014, sp[1] - 0.055, sp[2] - 0.004];
        ich.l = [sp[0] + 0.176, sp[1] - 0.045, sp[2] + 0.004];
        ich.rh = { art: 'kante', f: [0.5, -1, -0.35], n: [0.9, 0.3, -0.6] };
        ich.lh = { art: 'kante', f: [-0.5, -1, -0.35], n: [-0.9, 0.3, -0.6] };
        ich.an = [sp[0] + 0.08, sp[1], sp[2]];
      };
    if (was === 'heizen') {
      if (u < 0.27) Object.assign(ich, { e: d.brett, x: mix(xb + 0.3, xb, ab), y: STEH - 0.06 * ab, an: bp });
      else {
        ich.x = mix(xb, -0.34, teil(u, 0.26, 0.46)) + 0.34 * teil(u, 0.8, 1);
        ich.y = STEH - 0.06 * (1 - teil(u, 0.27, 0.4));
        ich.an = u < 0.8 ? [rg[0], rg[1], TT + 0.05] : [st[0], st[1], TT];
        if (u > 0.34 && u < 0.8) {
          ich.r = [rg[0] - 0.022, rg[1] + 0.066, TT + 0.042];
          ich.rh = { art: 'locker', f: [0.1 + 0.5 * dreht, -1, -0.25], n: [0.75 - 0.9 * dreht, 0.1, -0.7] };
          // (the other one on the table's edge)
          ich.l = [ich.x + 0.24, 0.385, TT + 0.004];
          ich.lh = { art: 'flach' };
        }
      }
    } else if (was === 'schablone') {
      ich.x = mix(mix(0, 0.3, teil(u, 0, 0.16)), 0.0, teil(u, 0.24, 0.6));
      ich.an = [sp[0] + 0.08, sp[1], sp[2]];
      if (u > 0.05 && u < 0.72) haelt();
      else if (u >= 0.72 && u < 0.92) {
        // pressed home: one palm against the end, the other against the front
        ich.r = [ecke[0] - 0.016, ecke[1] - 0.06, zo - 0.008];
        ich.rh = { art: 'flach', n: [1, -0.16, 0], f: [-0.16, -1, -0.15] };
        ich.l = [ecke[0] + 0.13, ecke[1] + 0.016, zo - 0.006];
        ich.lh = { art: 'flach', n: [0, -1, 0.1], f: [-1, -0.1, 0.05] };
      }
    } else if (was === 'aufsetzen') {
      ich.x = mix(mix(0, -0.3, teil(u, 0, 0.14)), mx, teil(u, 0.42, 0.74));
      ich.an = u < 0.3 ? [ruhe[0], ruhe[1], ruhe[2] + 0.2] : [mx, my, zo];
      if (u > 0.05) griff();
    } else if (was === 'druecken') {
      ich.x = mx;
      ich.y = STEH - 0.05 * druck;
      griff();
    } else if (was === 'abheben') {
      ich.x = mix(mx, -0.3, teil(u, 0.3, 0.62));
      ich.y = STEH - 0.05 * (1 - teil(u, 0.05, 0.2));
      ich.an = u < 0.4 ? [mx, my, zo] : [ruhe[0], ruhe[1], ruhe[2] + 0.15];
      if (u < 0.82) griff();
      else ich.x = mix(-0.3, 0, teil(u, 0.82, 1));
    } else {
      // the template off, a palm over it, and a good look
      ich.an = [mx, my, zo];
      ich.x = 0.02 + 0.16 * (teil(u, 0.14, 0.36) - teil(u, 0.42, 0.56));
      if (u < 0.41) haelt();
      else {
        const w = teil(u, 0.54, 0.64) - teil(u, 0.66, 0.76),
          fort = teil(u, 0.76, 0.86);
        ich.r = [mix(mx + 0.065 - 0.12 * w, x0 - l / 2 + 0.03, fort), mix(my + 0.012, y0 - b * 0.16, fort), zo + 0.006 + 0.03 * sin(PI * fort)]; // prettier-ignore
        ich.rh = { art: 'flach', f: [0.3, -1, 0] };
        ich.l = [x0 + l / 2 + 0.01, y0 + 0.05, TT + h * 0.6];
        ich.lh = { art: 'flach', n: [-1, -0.16, 0], f: [0.16, -1, -0.35] };
      }
    }
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'druecken') return [[0.74, -0.72, 1.5], [-0.03, 0.28, 1.2], 42, 'nah'];
    if (was === 'ansehen') return u < 0.48 ? [[0.8, -1.0, 1.7], [0.04, 0.24, 1.08], 44, 'tisch'] : [[0.98, 0.76, 1.88], [0.03, 0.22, 0.96], 32, 'ansehen']; // prettier-ignore
    return [[0.85, -1.1, 1.75], [0.0, 0.26, 1.06], 46, 'tisch'];
  },
});
// ---------------------------------------------------------------- the eye that checks ----------------------------------------------------------------
const ZB = 0.774, // the belt
  WEIT = 0.8, // from board to board
  TAKT = 3.4, // seconds a board: so long the belt runs, then it waits
  LAUF = 1.3,
  SCHLECHT = 4, // the board that is pushed off, and the gap it goes back into
  LUECKE = 10,
  _k = new THREE.Vector3();
GGFSTAT.zeichne('kamera', {
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      N = Z.neu(),
      yA = 0.44; // the shelf at the side
    // (the belt goes on from step to step: when each of them begins)
    let t0 = 0;
    d.von = {};
    for (const [k, s] of FSTATION.fuer('kontrolle', 'kamera').schritte0(B, 'kamera', {})) {
      d.von[k] = t0;
      t0 += s;
    }
    Object.assign(d, { l, b, h, yA, zA: ZB - 0.002 });
    Z.dazu(Z.netz(FZELLE.kamera({ teile: true })));
    // the belt on its frame, at both ends it runs into a hood
    N.teil('fest').stoff('matt');
    N.quader(-1.95, 1.95, -0.2, 0.2, ZB - 0.012, ZB, '#23272a', { f: 0 });
    N.stoff('metall');
    for (const y of [-0.215, 0.215]) {
      for (const s of [-1, 1]) N.profil('x', s > 0 ? 0.47 : -1.95, s > 0 ? 1.95 : -0.47, y, ZB - 0.05, 0.02, 0.06);
    }
    for (const x of [-1.62, 1.62, -0.95, 0.95]) {
      for (const y of [-0.215, 0.215]) N.profil('z', 0.02, ZB - 0.08, x, y, 0.04, 0.03);
      N.profil('y', -0.2, 0.2, x, 0.3, 0.03, 0.03);
    }
    N.stoff('lack');
    for (const s of [-1, 1]) {
      const q = (a, e, y0, y1, z0, z1, c, o) => N.quader(min(s * a, s * e), max(s * a, s * e), y0, y1, z0, z1, c, o);
      q(1.32, 1.97, -0.25, -0.235, ZB - 0.02, ZB + 0.15, '#3f6a6e', { f: 0.001 });
      q(1.32, 1.97, 0.235, 0.25, ZB - 0.02, ZB + 0.15, '#3f6a6e', { f: 0.001 });
      q(1.32, 1.97, -0.25, 0.25, ZB + 0.15, ZB + 0.162, '#47757a', { f: 0.001 });
      q(1.957, 1.97, -0.25, 0.25, ZB - 0.02, ZB + 0.15, '#3f6a6e', { f: 0.001 });
      N.stoff('matt');
      for (let i = 0; i < 9; i++) q(1.325, 1.329, -0.233 + i * 0.052, -0.186 + i * 0.052, ZB + h + 0.006, ZB + 0.15, i % 2 ? '#2b2e30' : '#33373a', { f: 0 }); // prettier-ignore
      N.stoff('lack');
    }
    // the pusher behind the belt: its cylinder on a post
    N.quader(-0.83, -0.77, -0.98, -0.92, 0.02, ZB + 0.01, '#33383c', { f: 0.003 });
    N.quader(-0.83, -0.77, -0.42, -0.36, 0.02, ZB + 0.01, '#33383c', { f: 0.003 });
    N.quader(-0.88, -0.72, -1.02, -0.88, 0, 0.02, '#33383c', { f: 0.002 });
    N.quader(-0.88, -0.72, -0.46, -0.32, 0, 0.02, '#33383c', { f: 0.002 });
    N.stoff('metall');
    N.zyl('y', [-WEIT, 0, ZB + 0.035], 0.022, -0.98, -0.33, '#aab0b3', { seg: 18, f: 0.002 });
    N.stoff('lack');
    for (const y of [-0.985, -0.35])
      N.quader(-0.83, -0.77, y, y + 0.025, ZB + 0.005, ZB + 0.065, '#3d4348', { f: 0.002 });
    N.teil('schieber').stoff('metall');
    N.zyl('y', [0, 0, 0.035], 0.008, -0.66, -0.012, '#c9cdd0', { seg: 12 });
    N.stoff('lack');
    N.quader(-0.14, 0.14, -0.012, -0.003, 0.006, 0.06, '#d8a816', { f: 0.002 });
    N.stoff('matt');
    N.quader(-0.14, 0.14, -0.003, 0, 0.008, 0.04, '#26282a', { f: 0 });
    // the lamp on the gate: which way the board goes
    N.teil('mast').stoff('lack');
    N.zyl('z', [-0.44, 0.26, 0], 0.012, 1.5, 1.56, '#33383c', { seg: 12 });
    N.zyl('z', [-0.44, 0.26, 0], 0.024, 1.56, 1.6, '#4a1d17', { seg: 20, f: 0.002 });
    N.zyl('z', [-0.44, 0.26, 0], 0.024, 1.602, 1.642, '#1c3f28', { seg: 20, f: 0.002 });
    N.teil('rot').stoff('lack');
    N.zyl('z', [-0.44, 0.26, 0], 0.0262, 1.56, 1.6, '#ff2a12', { seg: 20, f: 0.003 });
    N.quader(0.182, 0.388, 0.3015, 0.303, 1.172, 1.204, '#ff2a12', { f: 0 });
    N.teil('gruen').stoff('lack');
    N.zyl('z', [-0.44, 0.26, 0], 0.0262, 1.602, 1.642, '#28d060', { seg: 20, f: 0.003 });
    N.quader(0.182, 0.388, 0.3015, 0.303, 1.172, 1.204, '#28d060', { f: 0 });
    // the line of light, the marks on the belt, the rough place, the sanding block
    N.teil('linie').stoff('licht');
    N.quader(-0.0016, 0.0016, -b / 2 + 0.002, b / 2 - 0.002, 0, 0.0008, '#ffffff', { f: 0 });
    N.teil('naht').stoff('matt');
    N.quader(-0.004, 0.004, -0.195, 0.195, 0, 0.0006, '#3f4549', { f: 0 });
    N.teil('rau').stoff('matt');
    const zz = FNETZ.zufall(5);
    for (let i = 0; i < 46; i++) {
      const x = (zz() - 0.5) * 0.075,
        y = (zz() - 0.5) * 0.03 * (1 - abs(x) * 14),
        w = 0.004 + 0.011 * zz();
      N.strich(x - w, x + w, y - 0.0004, y + 0.0005, 0.0002 * zz(), i % 4 ? '#d9b98a' : '#3a2413');
    }
    N.teil('klotz').stoff('matt');
    N.quader(-0.05, 0.05, -0.033, 0.033, 0.004, 0.034, '#b98f5e', { f: 0.003, k: true });
    N.quader(-0.05, 0.05, -0.033, 0.033, 0, 0.004, '#6b4a33', { f: 0 });
    const Q = N.fertig(),
      n = k => Z.netz(Q, k);
    Z.dazu(n('fest'));
    Z.dazu(n('mast'));
    d.rot = Z.dazu(n('rot'));
    d.gruen = Z.dazu(n('gruen'));
    d.schieber = Z.dazu(n('schieber'));
    d.linie = Z.dazu(n('linie'));
    d.klotz = Z.dazu(n('klotz'));
    d.naht = GGFKIT.viele(GGFKIT.ausNetz(Q, 'naht'), 20);
    Z.dazu(d.naht.G);
    d.viele = Z.bretter(6, 'oel');
    Z.dazu(d.viele.G);
    d.brett = Z.dazu(Z.brett('oel'));
    Z.griff(d.brett, {
      l: [l / 2, 0.02, 0],
      r: [-l / 2, 0.02, 0],
      kasten: [l, max(b, 0.244), h],
      mitte: [0, 0, UNTER],
    });
    d.rau = n('rau');
    d.fleck = [-0.06, 0.02]; // where it is rough, on the board
    GGFKIT.setz(d.rau, d.fleck[0], d.fleck[1], h / 2 + 0.0016);
    d.brett.add(d.rau);
    Z.dazu(Z.tisch({ w: 0.74, d: 0.33, h: d.zA, matte: false }), -WEIT, yA, 0);
    d.staub = Z.fahne({ n: 40, farbe: '#cda878', mass: [0.0016, 0.0014, 0.0012], leben: 0.7, streu: 0.16, weit: 0.05 });
    Z.dazu(d.staub.G);
    this.sperr = [
      [-1.97, 1.97, -0.28, 0.28],
      [-WEIT - 0.37, -WEIT + 0.37, 0.27, 0.605],
    ];
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { l, b, h, yA, zA } = d,
      T = d.von[was] + t,
      n = floor(T / TAKT),
      ph = T - n * TAKT, // how far this beat is
      M = n + teil(ph, 0, LAUF),
      steht = ph > LAUF,
      ich = { x: 0.3, y: 0.78, az: 180, an: [0, 0, ZB] };
    // ---- the belt ----
    for (let i = 0; i < 20; i++) d.naht.setz(i, GGFKIT.ort(1.28 - ((i * 0.128 + M * WEIT) % 2.56), 0, ZB + 0.0012, _k));
    d.naht.zahl(20);
    let k = 0;
    for (let i = floor(M) - 2; i <= floor(M) + 3; i++) {
      const x = WEIT * (i - M);
      if (i === SCHLECHT || i === LUECKE || abs(x) > 1.62) continue;
      d.viele.setz(k++, x, 0.004 * sin(i * 7), ZB + h / 2, 0.7 * sin(i * 5));
    }
    d.viele.zahl(k);
    // ---- the line goes over the one that stands under the eye ----
    const li = clamp((ph - LAUF - 0.15) / 1.45, 0, 1),
      unten = n + 1, // which one that is
      da = unten !== LUECKE && steht;
    d.linie.visible = da && li > 0 && li < 1;
    Z.hin(d.linie, mix(l / 2 - 0.004, -l / 2 + 0.004, li), 0, ZB + h + 0.0016);
    const urteil = da && ph > LAUF + 1.5;
    // (the verdict stays on the lamp until the next one is there)
    const letzte = urteil ? unten : n;
    d.rot.visible = letzte === SCHLECHT;
    d.gruen.visible = !d.rot.visible;
    // ---- the pusher: out while the belt stands, and back ----
    const tS = T - SCHLECHT * TAKT - LAUF, // since it lies before the pusher
      raus = teil(tS, 0.2, 1.2) - teil(tS, 1.3, 2.0),
      y0 = -b / 2 - 0.014,
      y1 = yA - b / 2 - 0.003,
      schiebt = tS > 0 ? mix(y0 - 0.1 * (1 - teil(tS, 0.05, 0.3)), y1, raus) : y0 - 0.1;
    Z.hin(d.schieber, -WEIT, schiebt, ZB);
    // ---- the doubtful one: on the belt, pushed over, in his hands, back ----
    const yq = tS > 0 ? mix(0, yA, clamp((max(schiebt, -b / 2) + b / 2) / (y1 + b / 2), 0, 1)) : 0,
      P = [-WEIT, yA, zA + h / 2 + 0.0004],
      an = was === 'ansehen' ? u : 0,
      sl = was === 'schleifen' ? u : was === 'zurueck' ? 1 : 0;
    let p = P,
      kipp = 0,
      dreh = 0;
    if (tS < 1.3) p = [tS < 0 ? WEIT * (SCHLECHT - M) : -WEIT, yq, ZB + h / 2 - 0.0016 * teil(yq, 0.1, 0.3)];
    const hoch = teil(an, 0.16, 0.36) - teil(an, 0.78, 0.95);
    if (hoch > 0) {
      p = [P[0], P[1] + 0.03 * hoch, P[2] + 0.36 * hoch];
      kipp = -48 * (teil(an, 0.24, 0.42) - teil(an, 0.72, 0.86));
      dreh = 12 * sin(PI * 2 * clamp((an - 0.42) / 0.3, 0, 1));
    }
    const zu = was === 'zurueck' ? t : -1,
      tz = (LUECKE + 0) * TAKT + LAUF - d.von.zurueck, // from then on the gap waits before the shelf
      rein = zu > 0 ? teil(zu, tz + 0.15, tz + 1.35) : 0;
    if (rein > 0) p = [P[0], mix(P[1], 0, rein), mix(P[2], ZB + h / 2, teil(rein, 0, 0.3))];
    const wieder = zu > 0 && T > (LUECKE + 1) * TAKT; // it goes on with the others
    if (wieder) p = [WEIT * (LUECKE - M), 0, ZB + h / 2];
    d.brett.visible = abs(p[0]) < 1.62;
    Z.hin(d.brett, ...p, dreh, kipp);
    // ---- the rough place goes away under the block ----
    const zuege = clamp((sl - 0.2) / 0.42, 0, 1),
      rest = 1 - teil(zuege, 0.15, 0.95);
    d.rau.visible = rest > 0.02;
    d.rau.scale.set(0.4 + 0.6 * rest, 1, rest);
    const fx = P[0] + d.fleck[0],
      fy = P[1] + d.fleck[1],
      zo = P[2] + h / 2,
      KL = [P[0] - 0.31, yA + 0.08, zA], // the block's place
      holt = teil(sl, 0.06, 0.16),
      legt = teil(sl, 0.66, 0.76),
      hin = holt * (1 - legt),
      sx = 0.085 * sin(zuege * PI * 12) * teil(zuege, 0, 0.06) * (1 - teil(zuege, 0.96, 1)),
      kl = [mix(KL[0], fx + sx, hin), mix(KL[1], fy + 0.012 * sin(zuege * 9), hin), mix(KL[2], zo + 0.0006, hin) + 0.09 * sin(PI * hin) * (hin < 1 ? 1 : 0)]; // prettier-ignore
    Z.hin(d.klotz, ...kl, 0);
    d.staub.stelle(t, [fx + sx, fy, zo + 0.004], [0.25 * sin(zuege * 40), 0.12, 0.08], was === 'schleifen' && zuege > 0.02 && zuege < 1 ? 0.7 : 0); // prettier-ignore
    // ---- he: sets it up at the screen, then looks on, a hand at the post of the gate ----
    const amPfosten = () => {
      ich.r = [0.462, 0.272, 1.2];
      ich.rh = { art: 'greif', r: 0.022, f: [0.3, -1, 0.05], n: [1, 0.25, 0] };
    };
    if (was === 'durchlauf' || was === 'messen') {
      const g = was === 'messen' ? 1 : teil(u, 0.48, 0.64);
      ich.x = mix(0.34, 0.64, g);
      ich.y = mix(0.74, 0.66, g);
      if (was === 'durchlauf' && u > 0.06 && u < 0.46) {
        const i = floor((u - 0.06) / 0.1334),
          f = (u - 0.06) / 0.1334 - i,
          stoss = teil(f, 0.45, 0.6) - teil(f, 0.7, 0.85);
        ich.r = [[0.24, 0.33, 0.29][i] ?? 0.29, 0.336 - 0.032 * stoss, [1.27, 1.23, 1.255][i] ?? 1.25];
        ich.rh = { art: 'spitz', f: [0.15, -1, 0.12], n: [0.25, 0, -1] };
        ich.l = [0.466, 0.276, 1.12];
        ich.lh = { art: 'greif', r: 0.022, f: [-0.2, -1, 0], n: [-1, 0.1, 0] };
        ich.an = [0.285, 0.3, 1.24];
      } else {
        if (g > 0.4) amPfosten();
        ich.an = was === 'messen' || u > 0.7 ? [0, 0, ZB + h] : [0.6, 0, ZB];
      }
    } else if (was === 'raus') {
      const w = Z.weg([[0.64, 0.66], [0.36, 0.88], [-0.3, 0.92], [-WEIT + 0.02, 0.92]], teil(u, 0.2, 0.86)); // prettier-ignore
      Object.assign(ich, w);
      if (u < 0.2 || u > 0.84) ich.az = 180;
      ich.an = [-WEIT, max(0, p[1]), ZB + h];
      if (u < 0.17) amPfosten();
    } else {
      ich.x = -WEIT + 0.02;
      ich.y = 0.92;
      ich.an = [p[0] + d.fleck[0], p[1], p[2] + h / 2];
      if (was === 'ansehen') {
        if (u > 0.05 && u < 0.97) ich.e = d.brett;
      } else if (was === 'schleifen') {
        ich.an = [fx, fy, zo];
        ich.l = [P[0] + l / 2 + 0.01, yA + 0.03, zA + h * 0.6];
        ich.lh = { art: 'flach', n: [-1, -0.16, 0], f: [0.16, -1, -0.35] };
        if (u < 0.77) {
          ich.r = [kl[0] - 0.004, kl[1] + 0.004, kl[2] + 0.03];
          ich.rh = { art: 'rund', r: 0.03, n: [0, 0, -1], f: [0.35, -1, -0.25] };
        } else {
          // the dust off, then a feel
          const w = teil(u, 0.8, 0.88) - teil(u, 0.89, 0.97);
          ich.r = [fx - 0.07 + 0.16 * w, fy + 0.01, zo + 0.005];
          ich.rh = { art: 'flach', f: [0.35, -1, 0] };
        }
      } else if (rein < 1 || !(zu > tz + 1.6)) {
        // flat over the shelf, both hands on it near the edge
        for (const [k, s] of [
          ['l', 1],
          ['r', -1],
        ]) {
          ich[k] = [p[0] + s * 0.26 * l, p[1] + b / 2 - 0.045, p[2] + h / 2 + 0.004];
          ich[k + 'h'] = { art: 'flach' };
        }
        ich.an = [P[0], p[1], p[2]];
      } else ich.an = [p[0], p[1], p[2]];
    }
    return { leute: [ich, null], ton: { rpm: ph < LAUF ? 500 : 0, last: 0, v: ph < LAUF ? WEIT / LAUF : 0, sauger: false } }; // prettier-ignore
  },
  blick(Z, was, u) {
    if (was === 'durchlauf') return [[1.05, -1.8, 1.75], [0.12, 0.15, 1.02], 48, 'band'];
    if (was === 'messen') return [[-0.24, -1.12, 1.52], [0.06, 0.04, 0.9], 44, 'tor'];
    if (was === 'raus') return [[-1.75, -1.2, 1.7], [-0.62, 0.36, 0.95], 48, 'schieber'];
    if (was === 'zurueck') return [[-1.95, -0.8, 1.7], [-0.78, 0.36, 1.06], 50, 'ablage'];
    return [[-1.75, -0.7, 1.65], [-0.78, 0.55, 1.14], 46, 'ablage'];
  },
});
