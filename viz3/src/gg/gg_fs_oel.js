// V39: oil, water and smoke (scenes of fert/fert_st_oel.js) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp } = GGFKIT,
  { sin, cos, PI, max, min, abs } = Math,
  D2R = PI / 180;
// ---------------------------------------------------------------- what the scenes share ----------------------------------------------------------------
const gruppe = () => new THREE.Group();
// a place where hands take hold of a thing: a bar along one of its edges, a grip. More than one for a thing: each is a thing of its own that goes with it
function halt(Z, o, a) {
  const g = new THREE.Object3D();
  Z.griff(g, a);
  o.add(g);
  return g;
}
const _q = new THREE.Quaternion(),
  X3 = new THREE.Vector3(1, 0, 0),
  Y3 = new THREE.Vector3(0, 1, 0),
  Z3 = new THREE.Vector3(0, 0, 1);
// a thing whose +y side is raised by kx (all the way round, if need be) and which then leans: its +x end raised by kipp; at last it is turned to az
function lage(o, x, y, z, kx = 0, kipp = 0, az = 0) {
  GGFKIT.setz(o, x, y, z);
  o.quaternion
    .setFromAxisAngle(Y3, -az * D2R)
    .multiply(_q.setFromAxisAngle(Z3, kipp * D2R))
    .multiply(_q.setFromAxisAngle(X3, kx * D2R));
}
// the phases of a piece of work, [name, seconds] …: which one at second s, and how far
function phase(P, s) {
  let a = 0;
  for (const [n, d] of P) {
    if (s < a + d) return [n, clamp((s - a) / d, 0, 1)];
    a += d;
  }
  return [P[P.length - 1][0], 1];
}
// drops that gather at an edge, let go and fall: ort(i, a) → [x, y, from, down to], a: a chance of its own 0 … 1
function tropfen(Z, n, farbe) {
  const N = Z.neu(),
    z = FNETZ.zufall(n + 3),
    A = Array.from({ length: n }, () => [z(), z(), z()]);
  N.teil('t').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0, -0.005], [0.0034, -0.0028], [0.004, 0.0005], [0.002, 0.005], [0, 0.0115]], farbe); // prettier-ignore
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 't'), n),
    p = new THREE.Vector3();
  Z.G.add(V.G);
  return (t, an, wo) => {
    let k = 0;
    for (let i = 0; i < n * an; i++) {
      const [a, b, c] = A[i],
        T = 0.75 + 0.8 * b,
        τ = (t / T + c) % 1,
        [x, y, z0, z1] = wo(i, a),
        s = max(0, τ - 0.6) * T,
        zz = z0 - 0.004 - 4.9 * s * s;
      if (zz < z1) continue;
      V.setz(k++, GGFKIT.ort(x, y, zz, p), undefined, τ < 0.6 ? 0.25 + 0.75 * (τ / 0.6) : 1);
    }
    V.zahl(k);
  };
}
// strands of oil that run from an edge down to a surface and get thinner, one after the other: ort(i, a) → [x, y, from, down to]
function straehnen(Z, n, farbe) {
  const N = Z.neu(),
    z = FNETZ.zufall(n + 21),
    A = Array.from({ length: n }, () => [z(), z()]),
    p = new THREE.Vector3(),
    s = new THREE.Vector3();
  N.teil('s').stoff('lack');
  N.dreh(
    'z',
    [0, 0, 0],
    [
      [0.003, 0],
      [0.0019, -0.12],
      [0.0015, -0.6],
      [0.0024, -1],
    ],
    farbe,
    { seg: 6 }
  );
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 's'), n);
  Z.G.add(V.G);
  return (an, wo) => {
    let k = 0;
    for (let i = 0; i < n; i++) {
      const [a, b] = A[i],
        w = clamp(an * 1.6 - b * 0.6, 0, 1);
      if (w < 0.03) continue;
      const [x, y, z0, z1] = wo(i, a);
      if (z0 - z1 < 0.004) continue;
      V.setz(k++, GGFKIT.ort(x, y, z0, p), undefined, s.set(w, z0 - z1, w));
    }
    V.zahl(k);
  };
}
// bubbles that come up where the wood lies under the oil, rest a moment and burst
function blasen(Z, n) {
  const N = Z.neu(),
    z = FNETZ.zufall(n + 5),
    A = Array.from({ length: n }, () => [z(), z(), z(), z()]);
  N.teil('b').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0.0078, 0], [0.0066, 0.0038], [0.0038, 0.0062], [0, 0.007]], '#d3a257', { weich: true }); // prettier-ignore
  const V = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 'b'), n),
    p = new THREE.Vector3();
  Z.G.add(V.G);
  return (t, an, wo) => {
    let k = 0;
    for (let i = 0; i < n * an; i++) {
      const [a, b, c, d] = A[i],
        τ = (t / (0.5 + 0.7 * d) + c) % 1;
      if (τ > 0.92) continue;
      const [x, y, h] = wo(a, b);
      V.setz(k++, GGFKIT.ort(x, y, h, p), undefined, (0.35 + 0.65 * d) * (0.3 + 0.7 * min(1, τ * 2.2)));
    }
    V.zahl(k);
  };
}
// the cloth: folded twice, a little askew, wider than a hand; its zero its underside, .TUCH its height
const TUCH = 0.021;
function tuch(Z) {
  const N = Z.neu();
  N.teil('t').stoff('matt');
  N.tafel('z', [[-0.095, -0.05], [-0.03, -0.066], [0.075, -0.058], [0.09, -0.01], [0.082, 0.056], [0.0, 0.066], [-0.082, 0.052]], 0, 0.009, '#cdbf93', 0.003); // prettier-ignore
  N.tafel('z', [[-0.074, -0.058], [0.02, -0.052], [0.078, -0.04], [0.07, 0.046], [-0.012, 0.055], [-0.088, 0.036]], 0.008, 0.015, '#d9cda3', 0.003); // prettier-ignore
  N.tafel('z', [[-0.07, -0.03], [-0.02, -0.046], [0.052, -0.038], [0.06, 0.03], [0.004, 0.044], [-0.06, 0.03]], 0.014, TUCH, '#c4b486', 0.003); // prettier-ignore
  return Z.dazu(Z.netz(N.fertig(), 't'));
}
// a flat hand on something hard: so far its middle lies off the thing when the skin just touches it (and on the cloth, which gives way)
const AUF = 0.028,
  WEICH = 0.019;
// a hand against the left end of a board: it does not slide away under what the other one does; one that rests on the table meanwhile
const HAELT = { art: 'flach', r: AUF, f: [0, -1, -0.12], n: [-1, 0, 0] },
  RUHT = { art: 'flach', r: AUF, f: [-0.3, -1, 0] };
// A hand (sd: 'l' or 'r') round the edge of a board (gg/gg_hand.js, 'brett'). p: a point on the edge, halfway between the faces; rein: the way into the board; zu: from the fingers through
// it to the thumb; h: how thick it is
function umKante(ich, sd, p, rein, zu, h) {
  ich[sd] = p;
  ich[sd + 'h'] = { art: 'brett', f: rein, n: zu, r: h / 2 };
}
// His finger tips on a face before him, the palm off it: no wrist bends so far that a whole hand would lie on a wall. p: where they touch, m: the way into the face, auf: along it, towards
// it the fingers are turned off m by w degrees; gerade: nearly straight fingers, to stroke or to push a door, else bent ones
function tippt(ich, sd, p, m, auf, w = 8, gerade = false) {
  const [a, b] = gerade ? [0.097, 0.032] : [0.068, 0.056], // the tip of the middle finger in the hand
    [c, s] = [cos(w * D2R), sin(w * D2R)];
  ich[sd] = p.map((v, i) => v - (a * c + b * s) * m[i] - (a * s - b * c) * auf[i]);
  ich[sd + 'h'] = {
    art: gerade ? 'flach' : 'locker',
    r: 0,
    f: m.map((v, i) => c * v + s * auf[i]),
    n: m.map((v, i) => s * v - c * auf[i]),
  };
}
// umKante at a board that lies at P (as `lage` takes it): wo: [x, y] on its edge, rein: [x, y] the way into it there, seite: the fingers on its own upper (1) or lower (-1) face
const _o = new THREE.Object3D(),
  _w = new THREE.Vector3();
function anBrett(ich, sd, P, wo, rein, seite, h) {
  lage(_o, ...P);
  const weg = (x, y, z) => {
    _w.set(x, z, -y).applyQuaternion(_o.quaternion);
    return [_w.x, -_w.z, _w.y];
  };
  const p = weg(wo[0], wo[1], 0).map((v, i) => v + P[i]);
  umKante(ich, sd, p, weg(rein[0], rein[1], 0), weg(0, 0, -seite), h);
}
// A board turned over in the air: he has it by its two ends, the thumbs on top; its far edge comes up towards him and goes on down, till the thumbs are below. It lies at o, f: 0 … 1 how
// far; ab, bis: when it turns. → where it is
function gewendet(ich, o, f, { l, b, h }, ab, bis) {
  const w = teil(f, ab, bis),
    s = sin(PI * w),
    P = [o[0], o[1] - 0.015 * s, o[2] + (b / 2 + 0.02) * s ** 0.7, -180 * w, 0, 0];
  if (f < bis + 0.05) {
    anBrett(ich, 'l', P, [l / 2, 0], [-1, 0], -1, h);
    anBrett(ich, 'r', P, [-l / 2, 0], [1, 0], -1, h);
  }
  return P;
}
// a wet film over a face, taken away behind the cloth: a sheet one metre broad from its zero to −y
function film(Z, o, s) {
  const { B } = Z,
    N = Z.neu(),
    g = gruppe();
  N.teil('film').stoff('glas');
  N.quader(-B.l / 2000 + 0.002, B.l / 2000 - 0.002, -1, 0, 0, 0.0004, '#fff', { f: 0 });
  g.add(Z.netz(N.fertig(), 'film'));
  GGFKIT.setz(g, 0, (s * B.b) / 2000 - s * 0.002, s * (B.h / 2000 + 0.0018));
  if (s < 0) g.rotation.x = PI;
  o.add(g);
  return g;
}
// ---------------------------------------------------------------- what changes bit by bit ----------------------------------------------------------------
// A net cut into pieces of a thumb's breadth that stand in the order in which something happens to them: wann(x, y, z, nx, ny, nz) → when (the piece's middle and where it looks, in the
// frame of the thing, z up). A piece is hidden under the roller or the hand while it turns from one state into the other
const FEIN = 0.034;
function zerlegt(geo, wann, feinX = FEIN, feinY = feinX) {
  const F = ['position', 'normal', 'uv', 'color'].map(k => [k, geo.attributes[k]]).filter(f => f[1]),
    W = F.reduce((n, f) => n + f[1].itemSize, 0),
    I = geo.index ? geo.index.array : null,
    n = I ? I.length : geo.attributes.position.count,
    E = Array.from({ length: geo.attributes.position.count }, () => new Array(W)),
    T = [];
  let o = 0;
  for (const [, { array, itemSize }] of F) {
    for (let i = 0; i < E.length; i++) for (let k = 0; k < itemSize; k++) E[i][o + k] = array[i * itemSize + k];
    o += itemSize;
  }
  // the polygon's part on one side of a plane: s · (p[a] − c) ≤ 0
  const halb = (P, a, c, s) => {
    const R = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i],
        q = P[i + 1 < P.length ? i + 1 : 0],
        u = s * (p[a] - c),
        v = s * (q[a] - c);
      if (u <= 0) R.push(p);
      if (u * v < 0) {
        const m = new Array(W),
          f = u / (u - v);
        for (let k = 0; k < W; k++) m[k] = p[k] + (q[k] - p[k]) * f;
        R.push(m);
      }
    }
    return R;
  };
  const teile = (P, a, fein, tu) => {
    let lo = 1e9,
      hi = -1e9;
    for (const p of P) {
      if (p[a] < lo) lo = p[a];
      if (p[a] > hi) hi = p[a];
    }
    const i0 = Math.floor(lo / fein + 1e-4),
      i1 = Math.ceil(hi / fein - 1e-4);
    if (i1 - i0 < 2) return tu(P); // (nothing to cut)
    let rest = P;
    for (let i = i0 + 1; i < i1; i++) {
      const Q = halb(rest, a, i * fein, 1);
      if (Q.length > 2) tu(Q);
      rest = halb(rest, a, i * fein, -1);
    }
    if (rest.length > 2) tu(rest);
  };
  const fertig = Q => {
    const M = [0, 0, 0, 0, 0, 0];
    for (const p of Q) for (let k = 0; k < 6; k++) M[k] += p[k] / Q.length;
    const w = wann(M[0], -M[2], M[1], M[3], -M[5], M[4]);
    for (let k = 1; k < Q.length - 1; k++) T.push([w, Q[0], Q[k], Q[k + 1]]);
  };
  for (let i = 0; i < n; i += 3) {
    const P = [0, 1, 2].map(k => E[I ? I[i + k] : i + k]);
    teile(P, 0, feinX, X => teile(X, 2, feinY, fertig));
  }
  T.sort((a, b) => a[0] - b[0]);
  const g = new THREE.BufferGeometry();
  o = 0;
  for (const [k, { itemSize }] of F) {
    const A = new Float32Array(T.length * 3 * itemSize);
    let j = 0;
    for (const t of T) for (let e = 1; e < 4; e++) for (let c = 0; c < itemSize; c++) A[j++] = t[e][o + c];
    g.setAttribute(k, new THREE.BufferAttribute(A, itemSize));
    o += itemSize;
  }
  g.computeBoundingSphere();
  return { g, wann: Float32Array.from(T, t => t[0]) };
}
// a mesh of such pieces: .zeig(a, b) shows those whose time lies between a and b
function stueckweise(Z, { g, wann: W }, mat) {
  const m = GGFKIT.netz(g, Z.r ? mat : [mat], 'stueck'),
    bis = t => {
      let a = 0,
        b = W.length;
      while (a < b) {
        const c = (a + b) >> 1;
        if (W[c] < t) a = c + 1;
        else b = c;
      }
      return a;
    };
  if (!Z.r) g.addGroup(0, Infinity, 0); // (the workbench knows groups, no draw range)
  m.zeig = (a, b) => {
    const i = bis(a),
      n = max(0, bis(b) - i);
    m.visible = n > 0;
    g.setDrawRange(i * 3, n * 3);
    if (!Z.r) Object.assign(g.groups[0], { start: i * 3, count: n * 3 });
  };
  return m;
}
// a board in two states at once: .bis(t) – what has happened to it up to t shows the second one
function wandel(Z, o, alt, neu, wann) {
  let vor = null;
  const [A, N] = [alt, neu].map(zu => {
    const q = Z.brett(zu).children[0];
    let S;
    if (vor && vor.von === q.geometry) {
      // (in the page both states are the same net: cut once, shown twice)
      S = { g: new THREE.BufferGeometry(), wann: vor.S.wann };
      for (const [k, v] of Object.entries(vor.S.g.attributes)) S.g.setAttribute(k, v);
      S.g.computeBoundingSphere();
    } else S = zerlegt(q.geometry, wann);
    vor = { von: q.geometry, S };
    const m = stueckweise(Z, S, q.material);
    o.add(m);
    return m;
  });
  return {
    bis(t) {
      N.zeig(-1e9, t);
      A.zeig(t, 1e9);
    },
    sicht(an) {
      if (!an) A.visible = N.visible = false;
    },
  };
}
// a wet film over a board's face (s: 1 the upper, −1 the lower one), piece by piece: .zeig(a, b)
function nassfilm(Z, o, s, wann, fein) {
  const { B } = Z,
    [X, Y, z] = [B.l / 2000 - 0.004, B.b / 2000 - 0.004, s * (B.h / 2000 + 0.0018)],
    [nx, ny] = [X, Y].map(v => Math.round((2 * v) / (fein || FEIN))),
    T = [];
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const [x0, x1] = [i, i + 1].map(v => -X + (2 * X * v) / nx),
        [y0, y1] = [j, j + 1].map(v => -Y + (2 * Y * v) / ny);
      T.push([wann((x0 + x1) / 2, (y0 + y1) / 2), x0, x1, y0, y1]);
    }
  T.sort((a, b) => a[0] - b[0]);
  const P = new Float32Array(T.length * 18),
    N = new Float32Array(T.length * 18);
  T.forEach(([, x0, x1, y0, y1], i) => {
    // (three's frame: y up, z to him)
    const E =
      s > 0 ? [x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1] : [x0, y0, x1, y1, x1, y0, x0, y0, x0, y1, x1, y1];
    for (let k = 0; k < 6; k++) {
      P.set([E[k * 2], z, -E[k * 2 + 1]], i * 18 + k * 3);
      N[i * 18 + k * 3 + 1] = s;
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.computeBoundingSphere();
  const m = stueckweise(Z, { g, wann: Float32Array.from(T.flatMap(t => [t[0], t[0]])) }, FSTOFF.mat('glas'));
  m.castShadow = m.receiveShadow = false;
  m.renderOrder = 2;
  o.add(m);
  return m;
}
// ---------------------------------------------------------------- the bath of oil ----------------------------------------------------------------
// From his left to his right: bath, tray, table, and at its end the trolley, its open side to the table
const X0 = 0.85, // the bath's middle
  W0 = FZELLE.BAD.boden,
  XK = [X0 - 0.315, X0 + 0.3], // the basket's middle: on the tray, in the bath
  KIPP = -11, // how it leans on the tray
  ZK = [FZELLE.BAD.blech[1] + 0.006 + 0.255 * sin(11 * D2R), W0 + 0.42, W0 + 0.006], // its zero: on the tray, over the rim, on the floor of the bath
  XT = -0.35, // the table
  YT = 0.07,
  ZT = 0.945, // on its two battens: a hand has room under a board
  XW = -1.52, // the trolley
  YW = 0.72,
  FACH = 0.13 + 2 * 0.345 + 0.032, // its middle shelf
  PLATZ = [3, 2], // where the two go
  STEHT = 0.56;
const fachY = i => YW - 0.49 + i * 0.14;
const EINS = [['raus', 2.2], ['tuch', 0.45], ['oben', 1.5], ['weg', 0.2], ['um', 1.6], ['tuch2', 0.45], ['unten', 1.35], ['weg2', 0.25]], // prettier-ignore
  WAGEN = [['hoch', 1], ['dreh', 1.2], ['rein', 1.2], ['schub', 1.1], ['los', 0.5]], // prettier-ignore
  ZWEI = [['hin', 0.9], ['raus', 1.6], ['tuch', 0.3], ['oben', 0.85], ['weg', 0.15], ['um', 1.25], ['tuch2', 0.3], ['unten', 0.7], ['weg2', 0.15], ['hoch', 0.55], ['dreh', 0.75], ['rein', 0.55], ['schub', 0.6], ['los', 0.35]], // prettier-ignore
  FOLGE = ZWEI.map(p => p[0]),
  dauer = P => P.reduce((n, p) => n + p[1], 0);
GGFSTAT.zeichne('tauchbad', {
  sperr: [
    [X0 - 0.62, X0 + 0.62, -0.26, 0.26],
    [XT - 0.4, XT + 0.4, -0.3, 0.3],
    [XW - 0.33, XW + 0.33, YW - 0.62, YW + 0.62],
  ],
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      F = FZELLE.tauchbad({ teile: true });
    Z.dazu(Z.netz(F), X0);
    d.oel = Z.dazu(Z.netz(F, 'oel'), X0, 0, W0 + 0.002);
    d.korb = Z.dazu(Z.netz(F, 'korb'));
    d.henkel = halt(Z, d.korb, { l: [0.08, 0, 0.53], r: [-0.08, 0, 0.53], oben: true, kasten: [0.34, 0.028, 0.028], mitte: [0, 0, 0.53] }); // prettier-ignore
    d.deckel = Z.dazu(Z.netz(F, 'deckel'), X0, FZELLE.BAD.scharnier[0], FZELLE.BAD.scharnier[1]);
    // how high the oil stands without the boards, and how much higher with them: they are to be under it by a finger's breadth
    d.steigt = (2 * l * b * h) / (0.596 * 0.416);
    d.pegel = 0.012 + b + 0.018 - d.steigt;
    // the table with two battens
    Z.dazu(Z.tisch({ w: 0.8, d: 0.6, h: 0.9, matte: false }), XT);
    const N = Z.neu();
    N.teil('fest').stoff('matt');
    for (const x of [-0.11, 0.11]) N.quader(XT + x - 0.012, XT + x + 0.012, YT - 0.2, YT + 0.2, 0.9, ZT, '#d3b586', { f: 0.002, k: 1 }); // prettier-ignore
    // oil that runs down the tray to the lip, the thread that falls from it
    const [xl, zl] = [X0 + FZELLE.BAD.lippe, FZELLE.BAD.blech[1]];
    N.teil('lauf').stoff('lack');
    N.platte('z', [[-0.33, -0.1], [-0.2, -0.125], [-0.1, -0.06], [-0.03, -0.018], [xl - X0, -0.012], [xl - X0, 0.012], [-0.03, 0.018], [-0.09, 0.07], [-0.21, 0.13], [-0.34, 0.09]], 0, 0.0004, '#9a6420'); // prettier-ignore
    N.teil('faden');
    N.dreh(
      'z',
      [0, 0, 0],
      [
        [0.0022, 0],
        [0.0014, -0.3],
        [0.001, -1],
      ],
      '#a56c22',
      { seg: 6 }
    );
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.lauf = Z.dazu(Z.netz(Q, 'lauf'), X0, 0, zl + 0.0035);
    d.lauf.rotation.z = -0.0315;
    d.faden = Z.dazu(Z.netz(Q, 'faden'), xl, 0, zl);
    d.faden0 = zl;
    // the trolley, its boards of before
    Z.dazu(Z.netz(FZELLE.wagen({ n: 0 })), XW, YW, 0, 270);
    const V = Z.bretter(30, 'oel');
    Z.dazu(V.G);
    let k = 0;
    const voll = [[0, 1, 2, 3, 4, 5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7], [4, 5, 6, 7]]; // prettier-ignore
    voll.forEach((L, i) =>
      L.forEach(
        j => (i * 5 + j * 3) % 11 !== 4 && V.setz(k++, XW, fachY(j), FACH + (i - 2) * 0.345 + b / 2 + 0.001, 0, 90)
      )
    );
    V.zahl(k);
    // the two boards, the wet film on their faces
    d.b = [0, 1].map(() => {
      const g = Z.dazu(Z.brett('fein'));
      g.userData.film = [film(Z, g, 1), film(Z, g, -1)];
      return g;
    });
    d.tuch = tuch(Z);
    d.tropf = tropfen(Z, 54, '#cf9440');
    d.straehne = straehnen(Z, 16, '#d6a24e');
    d.blas = blasen(Z, 90);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      I = { korb: 0, tauchen: 1, zehn: 2, heben: 3, tropfen: 4, wischen: 5, wagen: 6, zwei: 7 }[was],
      ich = { x: XT, y: STEHT, az: 180, an: [XT, 0, ZT] };
    // ---- the basket ----
    let xk = XK[0],
      zk = ZK[0],
      kipp = KIPP;
    if (I === 1) {
      const hoch = teil(u, 0.12, 0.38),
        quer = teil(u, 0.32, 0.6),
        ab = teil(u, 0.55, 0.94);
      xk = mix(XK[0], XK[1], quer);
      zk = mix(mix(ZK[0], ZK[1], hoch), ZK[2], ab);
      kipp = KIPP * (1 - hoch);
    } else if (I === 2) {
      xk = XK[1];
      zk = ZK[2] + 0.014 * (0.5 - 0.5 * cos(u * 6 * PI)) * sin(PI * u);
      kipp = 0;
    } else if (I === 3) {
      const hoch = teil(u, 0.05, 0.48),
        quer = teil(u, 0.56, 0.8),
        ab = teil(u, 0.77, 0.94);
      xk = mix(XK[1], XK[0], quer);
      zk = mix(mix(ZK[2], ZK[1], hoch), ZK[0], ab);
      kipp = KIPP * ab;
    }
    lage(d.korb, xk, 0, zk, 0, kipp);
    const s = sin(kipp * D2R),
      c = cos(kipp * D2R),
      hz = 0.006 + b / 2,
      ys = k => (k ? 0.0875 : -0.0875);
    // ---- the oil: it rises by what of the boards is under it ----
    const k0 = d.steigt / b,
      zb = zk + 0.006 - W0 - 0.002,
      unter = I >= 1 && I <= 3 && xk > X0 + 0.1 ? clamp((d.pegel - zb) / (1 - k0) / b, 0, 1) : 0,
      pegel = d.pegel + d.steigt * unter,
      zo = W0 + 0.002 + pegel;
    d.oel.scale.y = pegel;
    const nass = I > 1 || (I === 1 && u > 0.7 && unter >= 1);
    // ---- the two boards: out of the pile into the basket, out of it onto the table, wiped, turned, wiped, into the trolley ----
    // the way between the table (q = 0, lying) and the basket (q = 1, in its place), hanging from the hands at its near edge
    const YQ = 0.3; // so far before the basket it goes by
    const korbweg = (k, q, zs) => {
      const auf = teil(q, 0.02, 0.32),
        quer = teil(q, 0.24, 0.62),
        rein = teil(q, 0.58, 0.84),
        ab = teil(q, 0.82, 1),
        phi = 90 * auf,
        zi = XK[0] - hz * sin(KIPP * D2R),
        ze = ZK[0] + hz * cos(KIPP * D2R),
        zf = max(zs + b / 2 + 0.02, 0.945 + b / 2);
      return [
        mix(XT, zi, quer),
        mix(mix(YT + b / 2, YQ, auf) - (b / 2) * cos(phi * D2R), ys(k), rein),
        mix(mix(zs + (b / 2) * sin(phi * D2R) + 0.02 * auf, zf, quer), ze, ab),
        phi,
        KIPP * rein,
      ];
    };
    // both hands over the edge of a board that is raised or hangs from them: s: its own +y or -y edge; the fingers on the far side, the thumbs on his
    const vonOben = (P, q, xl = 0.1, xr = -0.1) => {
      anBrett(ich, 'l', P, [xl, (q * b) / 2], [0, -q], q, h);
      anBrett(ich, 'r', P, [xr, (q * b) / 2], [0, -q], q, h);
    };
    const ort = [null, null]; // [x, y, z, kx, kipp]
    let halte = false; // is a board in his hands?
    for (const k of [0, 1]) {
      const g = d.b[k],
        F = g.userData.film;
      F[0].visible = F[1].visible = nass;
      F[0].scale.z = F[1].scale.z = b - 0.004;
      ort[k] = [xk - hz * s, ys(k), zk + hz * c, 90, kipp];
    }
    // (between tray and bath: his feet hardly move, he turns with the basket)
    const steh = () => {
      const v = (xk - X0) / 0.31;
      ich.x = X0 + 0.11 * v;
      ich.y = STEHT - 0.04;
      ich.az = 180 - 14 * v;
    };
    if (I === 0) {
      const w = u * 2.02 - (u > 0.5 ? 1 : 0),
        k = u > 0.5 ? 1 : 0;
      if (!k) ort[1] = [XT, YT, ZT + h / 2, 0, 0];
      const f = k ? clamp((w - 0.1) / 0.78, 0, 1) : clamp((w - 0.06) / 0.78, 0, 1);
      ort[k] = korbweg(k, f, ZT + h / 2 + (k ? 0 : h));
      halte = k ? w > 0.06 && w < 0.93 : w < 0.9;
      ich.x = mix(XT, X0 - 0.11, k ? teil(w, 0.28, 0.6) : teil(w, 0.24, 0.56) - teil(w, 0.9, 1.0) * 0.55);
      if (k) ich.x = mix(mix(X0 - 0.11, XT, 0.55), ich.x, teil(w, 0, 0.12));
      if (k) ich.y = STEHT - 0.04 * teil(w, 0.6, 1);
      if (halte) vonOben(ort[k], 1);
      ich.an = ort[k].slice(0, 3);
    } else if (I === 1 || I === 3) {
      steh();
      ich.e = u < (I === 1 ? 1.1 : 0.965) ? d.henkel : null;
      ich.an = [xk, 0, max(zo, zk + 0.1)];
    } else if (I === 2) {
      steh();
      ich.e = d.henkel;
      ich.an = [xk, 0, zo];
    }
    // ---- the lid ----
    let auf = 99;
    if (I === 4) auf = 99 * (1 - teil(u, 0.5, 0.88));
    if (I > 4) auf = 0;
    d.deckel.rotation.x = auf * D2R;
    if (I === 4) {
      const L = FZELLE.BAD.deckel,
        y = FZELLE.BAD.scharnier[0] + L * cos(auf * D2R),
        z = FZELLE.BAD.scharnier[1] + L * sin(auf * D2R);
      ich.x = mix(mix(X0 - 0.11, X0 + 0.3, teil(u, 0.18, 0.4)), XK[0], teil(u, 0.86, 1));
      ich.y = mix(STEHT - 0.04, 0.46, teil(u, 0.38, 0.5)) + 0.12 * teil(u, 0.55, 0.85);
      ich.an = u < 0.3 ? [XK[0], 0, zk + 0.1] : [X0 + 0.3, y, z];
      if (u > 0.4 && u < 0.9) {
        // (by the strip at its front: the fingers behind it, the thumbs on its inner side)
        const c2 = cos(auf * D2R),
          s2 = sin(auf * D2R),
          p = [y + 0.024 * c2 + 0.0095 * s2, z + 0.024 * s2 - 0.0095 * c2];
        umKante(ich, 'l', [X0 + 0.366, ...p], [0, -c2, -s2], [0, s2, -c2], 0.005);
        umKante(ich, 'r', [X0 + 0.234, ...p], [0, -c2, -s2], [0, s2, -c2], 0.005);
      }
    }
    // ---- at the table and the trolley ----
    const TU = [XT - 0.295, YT + 0.02, 0.9]; // where the cloth lies
    let tx = TU[0],
      ty = TU[1],
      tz = TU[2];
    const arbeit = (k, P, s0) => {
      const [ph, f] = phase(P, s0),
        n = FOLGE.indexOf(ph),
        g = d.b[k],
        F = g.userData.film,
        zl = ZT + h / 2,
        ist = v => n > FOLGE.indexOf(v), // that is behind him
        fl = b - 0.004;
      if (ph === 'hin') {
        const w = Z.weg([[XW + 0.77, fachY(PLATZ[0]) + 0.03], [XT, 0.62], [XK[0], STEHT]], teil(f, 0, 0.9)); // prettier-ignore
        Object.assign(ich, { x: w.x, y: w.y, az: f < 0.75 ? undefined : 180, an: [XK[0], 0, 1.1] });
        return;
      }
      if (ph === 'raus') {
        const e = 1 - clamp((f - 0.14) / 0.8, 0, 1);
        ort[k] = korbweg(k, e, zl);
        ich.x = mix(XT, XK[0], teil(e, 0.24, 0.6));
        if (f < 0.97) vonOben(ort[k], 1);
        ich.an = ort[k].slice(0, 3);
        return;
      }
      // the cloth: its strokes begin and end at the right, from the far edge to the near one
      const zt = ZT + h + 0.002,
        x0 = -(l / 2 - 0.05),
        y0 = YT - b / 2 + 0.045,
        y1 = YT + b / 2 - 0.045,
        zuege = P === EINS ? 4 : 2,
        halten = () => {
          ich.l = [XT + l / 2 + 0.001, YT + 0.02, ZT + h * 0.55];
          ich.lh = HAELT;
        };
      if (ph === 'tuch' || ph === 'tuch2') {
        const w = teil(f, 0.45, 1);
        tx = mix(TU[0], XT + x0, w);
        ty = mix(TU[1], y0, w);
        tz = mix(TU[2], zt, teil(f, 0.4, 0.75)) + 0.03 * sin(PI * w);
      } else if (ph === 'oben' || ph === 'unten') {
        tx = XT + x0 * cos(PI * zuege * f);
        ty = mix(y0, y1, teil(f, 0.02, 0.98));
        tz = zt;
      } else if (ph === 'weg' || ph === 'weg2') {
        tx = mix(XT + x0, TU[0], f);
        ty = mix(y1, TU[1], f);
        tz = mix(zt, TU[2], teil(f, 0.3, 1)) + 0.02 * sin(PI * f);
      }
      if (/^(tuch|oben|weg|unten)/.test(ph)) {
        halten();
        ich.r = [tx, ty + 0.01, tz + TUCH];
        ich.rh = { art: 'flach', r: WEICH };
        ich.an = [tx, ty, tz];
        ich.x = XT + (tx - XT) * 0.12;
      }
      const rest = v => (ph === v ? clamp((YT + b / 2 - ty - 0.03) / b, 0, 1) : ist(v) ? 0 : 1);
      F[0].scale.z = max(0.001, fl * rest('oben'));
      F[1].scale.z = max(0.001, fl * rest('unten'));
      F[0].visible = F[0].scale.z > 0.01;
      F[1].visible = F[1].scale.z > 0.01;
      if (ph === 'um') {
        ort[k] = gewendet(ich, [XT, YT, zl], f, { l, b, h }, 0.3, 0.9);
        ich.an = ort[k].slice(0, 3);
        return;
      }
      if (n < FOLGE.indexOf('hoch')) {
        ort[k] = [XT, YT, zl, ist('um') ? 180 : 0, 0];
        return;
      }
      // up on its edge, round to the trolley, over the bar into its place
      const yf = fachY(PLATZ[1 - k]),
        zf = FACH + b / 2 + 0.001,
        x1 = XW + 0.33 + l / 2 + 0.04, // before the trolley
        x2 = XW + 0.17 + l / 2 - 0.04, // its end lies on the first bar
        a = ph === 'hoch' ? teil(f, 0.3, 1) : 1,
        w = ph === 'hoch' ? 0 : ph === 'dreh' ? teil(f, 0.05, 1) : 1,
        r1 = ph === 'rein' ? teil(f, 0.05, 1) : ist('rein') ? 1 : 0,
        r2 = ph === 'schub' ? teil(f, 0.22, 0.95) : ist('schub') ? 1 : 0;
      ort[k] = [
        mix(mix(mix(XT, x1, w), x2, r1), XW, r2),
        mix(mix(YT, 0.24, a) + (b / 2) * (cos(PI * 0.5 * a) - 1) * 0, yf, w),
        mix(zl + (b / 2 + 0.03) * sin(PI * 0.5 * a), zf + 0.012 * (1 - r1), w) + 0.03 * sin(PI * w),
        180 + 90 * a,
        0,
      ];
      const zurueck = XW + 0.33 + 0.44;
      ich.x = mix(mix(XT, zurueck + 0.3, w), zurueck, r1);
      ich.y = mix(STEHT, yf + 0.02, w);
      ich.az = ph === 'hoch' ? 180 : mix(180, 270, teil(w, 0, 0.7));
      ich.an = ph === 'hoch' ? ort[k].slice(0, 3) : [XW + 0.2, yf, FACH + 0.15];
      // (up it hangs from both hands; before the trolley it lies along his way: his left hand comes over the edge from its other side; at last he pushes it home by its end)
      if (ph === 'hoch') vonOben(ort[k], -1);
      else if (ph === 'schub') {
        anBrett(ich, 'l', ort[k], [l / 2, -b * 0.28], [-1, 0], 1, h);
        anBrett(ich, 'r', ort[k], [l / 2, b * 0.2], [-1, 0], -1, h);
      } else if (ph !== 'los') {
        const v = ph === 'dreh' ? f : 1;
        vonOben(ort[k], -1, 0.1, mix(-0.1, l / 2 - 0.2, teil(v, 0.1, 0.6)));
        if (v > 0.4) anBrett(ich, 'l', ort[k], [l / 2 - 0.04, -b / 2], [0, 1], 1, h);
      }
    };
    if (I === 5) arbeit(1, EINS, u * dauer(EINS));
    if (I === 6) arbeit(1, WAGEN, u * dauer(WAGEN));
    if (I === 7) {
      ort[1] = [XW, fachY(PLATZ[0]), FACH + b / 2 + 0.001, 270, 0];
      d.b[1].userData.film.forEach(f => (f.visible = false));
      arbeit(0, ZWEI, u * dauer(ZWEI));
    }
    for (const k of [0, 1]) {
      lage(d.b[k], ...ort[k]);
      Z.farbe(d.b[k], nass ? 'oel' : 'fein');
    }
    Z.hin(d.tuch, tx, ty, tz, 25);
    // ---- drops, the run back, bubbles ----
    const ueber = I === 3 && xk > X0 + 0.27, // still over the bath
      nur = I >= 5 ? 1 : 2, // how many hang there
      an = I === 3 ? teil(u, 0.12, 0.3) : I === 4 ? mix(0.9, 0.45, u) : I === 5 ? mix(0.4, 0.12, u) : I === 6 ? 0.08 : 0; // prettier-ignore
    d.tropf(t, an, (i, a) => {
      const v = I >= 4 || (I === 3 && u > 0.8) ? 1 - 0.6 * a * a : a, // (leaning, they come from the low corner)
        x = (v - 0.5) * (l - 0.01),
        y = ys(nur > 1 ? i % 2 : 0) + ((i % 3) - 1) * h * 0.4,
        ze = zk + 0.004 + x * s;
      return [xk + x * c, y, ze, ueber ? zo : xk + x < X0 - 0.03 ? FZELLE.BAD.blech[1] + 0.002 : zo];
    });
    d.straehne(I === 3 ? teil(u, 0.06, 0.16) * (1 - teil(u, 0.42, 0.62)) : 0, (i, a) => [
      xk + (a - 0.5) * (l - 0.02),
      ys(i % 2) + ((i % 3) - 1) * h * 0.35,
      zk + 0.006,
      zo,
    ]);
    const lauf = I === 3 ? teil(u, 0.9, 1) : I === 4 ? 1 : I === 5 ? 1 - teil(u, 0.3, 0.8) : 0;
    d.lauf.visible = lauf > 0.02;
    d.lauf.scale.z = max(0.02, lauf);
    d.faden.visible = lauf > 0.02 && I < 5;
    d.faden.scale.set(lauf, d.faden0 - zo, lauf);
    d.blas(t, I === 2 ? mix(1, 0.4, u) : I === 1 ? teil(u, 0.75, 0.95) : I === 3 ? 0.4 * (1 - teil(u, 0.02, 0.2)) : 0, (a, e) => [XK[1] + (a - 0.5) * l, (e > 0.5 ? 0.0875 : -0.0875) + (e * 7 % 1 - 0.5) * 0.05, zo]); // prettier-ignore
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'korb') return [[-0.75, -1.75, 1.85], [0.1, 0.2, 1.02], 42, 'korb'];
    if (was === 'zehn') return [[1.95, -0.17, 1.62], [1.05, 0.1, 0.9], 40, 'nah'];
    if (was === 'tauchen') return [[2.8, -0.14, 1.85], [0.9, 0.2, 1.1], 41, 'bad'];
    if (was === 'heben') return u < 0.5 ? [[2.2, -0.19, 1.55], [0.98, 0.12, 1.02], 42, 'hoch'] : [[2.8, -0.14, 1.85], [0.9, 0.2, 1.1], 41, 'bad']; // prettier-ignore
    if (was === 'tropfen' && u < 0.36) return [[1.72, -0.19, 1.5], [0.66, 0.03, 0.96], 40, 'lippe'];
    if (was === 'tropfen') return [[2.35, -0.85, 1.85], [0.75, 0.16, 1.03], 44, 'tropft'];
    if (was === 'wischen') return [[0.4, -1.7, 1.85], [-0.08, 0.18, 1.08], 44, 'tisch'];
    if (was === 'wagen') return [[0.35, -1.45, 1.7], [-0.85, 0.4, 1.0], 42, 'wagen'];
    return u < 0.68 ? [[0.4, -1.7, 1.85], [-0.08, 0.18, 1.08], 44, 'tisch'] : [[0.35, -1.45, 1.7], [-0.85, 0.4, 1.0], 42, 'wagen']; // prettier-ignore
  },
});
// ---------------------------------------------------------------- roller, brush, tray ----------------------------------------------------------------
const RR = 0.022; // the roller's radius
// a small roller of foam: its zero is its axle, the grip leads back to him (+y); .rolle turns, .h where the hand holds it
function walze(Z) {
  const N = Z.neu();
  N.teil('rolle').stoff('matt');
  N.zyl('x', [0, 0, 0], RR, -0.052, 0.052, '#c18d4c', { seg: 16, f: 0.003 });
  for (let i = 0; i < 7; i++)
    N.mit(
      FNETZ.um.x((i * 2 * PI) / 7),
      () =>
      N.quader(-0.05 + (i % 3) * 0.02, 0.01 + (i % 2) * 0.036, -0.0025, 0.0025, RR - 0.0012, RR + 0.0004, i % 2 ? '#a9722f' : '#d3a35f', { f: 0 }) // prettier-ignore
    );
  N.teil('griff').stoff('metall');
  N.rohr([[0.054, 0, 0], [0.065, 0.001, 0.002], [0.066, 0.048, 0.034], [0.058, 0.062, 0.043], [0.008, 0.082, 0.052], [0, 0.092, 0.055], [0, 0.118, 0.0635]], 0.003, '#a4aaad', { seg: 6 }); // prettier-ignore
  N.stoff('lack');
  N.rohr([[0, 0.108, 0.0605], [0, 0.115, 0.0632], [0, 0.17, 0.0868], [0, 0.23, 0.1125], [0, 0.236, 0.115]], t => (t < 0.02 || t > 0.98 ? 0.008 : 0.0125), '#b23a2c', { seg: 10 }); // prettier-ignore
  const Q = N.fertig(),
    g = Z.dazu(gruppe()),
    rolle = Z.netz(Q, 'rolle'),
    h = new THREE.Object3D();
  lage(h, 0, 0.18, 0.091, 23.3);
  Z.griff(h, { r: [0, 0, 0], oben: true, kasten: [0.025, 0.1, 0.025] });
  g.add(rolle, Z.netz(Q, 'griff'), h);
  // (p: where it touches, neig: the grip raised)
  const an = (x, y, z, kx, w) => (lage(g, x, y, z, kx), (rolle.rotation.x = w / RR)); // (its axle, how far it has rolled)
  return { g, h, an, stelle: (x, y, z, neig = 0) => an(x, y, z + RR, neig, y) };
}
// the tray: its middle on the table, the slope with its ridges towards him, the oil behind; .hoch(y) how high the slope is there
const RAMPE = y => 0.009 + max(0, y + 0.03) * 0.1412;
function wanne(Z, x, y, z) {
  const N = Z.neu(),
    c = '#434b50',
    { quader, platte } = N;
  N.teil('w').stoff('lack');
  for (const s of [-1, 1]) platte('x', [[-0.17, 0], [0.15, 0], [0.15, 0.041], [-0.03, 0.05], [-0.17, 0.06]], s > 0 ? 0.122 : -0.125, s > 0 ? 0.125 : -0.122, c); // prettier-ignore
  quader(-0.125, 0.125, -0.17, -0.167, 0, 0.06, c, { f: 0 });
  quader(-0.125, 0.125, 0.147, 0.15, 0, 0.041, c, { f: 0 });
  quader(-0.122, 0.122, -0.167, -0.03, 0.004, 0.009, c, { f: 0 });
  platte(
    'x',
    [
      [-0.03, 0.009],
      [0.147, 0.034],
      [0.147, 0.03],
      [-0.03, 0.004],
    ],
    -0.122,
    0.122,
    c
  );
  for (let i = 0; i < 6; i++) {
    const v = 0.05 + i * 0.016;
    quader(-0.1, 0.1, v - 0.002, v + 0.002, RAMPE(v) - 0.001, RAMPE(v) + 0.0016, '#59636a', { f: 0 });
  }
  quader(-0.1215, 0.1215, -0.1665, 0.048, 0.0185, 0.02, '#8a5517', { f: 0 });
  return Z.dazu(Z.netz(N.fertig(), 'w'), x, y, z);
}
// a flat brush: its zero the tips of its bristles, the handle up, its broad side along x
function pinsel(Z) {
  const N = Z.neu();
  N.teil('p').stoff('matt');
  N.platte(
    'y',
    [
      [-0.0155, 0],
      [0.0155, 0],
      [0.018, 0.046],
      [-0.018, 0.046],
    ],
    -0.0052,
    0.0052,
    '#a8752f'
  );
  N.stoff('metall');
  N.quader(-0.0188, 0.0188, -0.0074, 0.0074, 0.043, 0.069, '#b9bfc2', { f: 0.001, k: 1 });
  N.stoff('lack');
  N.dreh('z', [0, 0, 0], [[0.0085, 0.066], [0.0075, 0.088], [0.0112, 0.125], [0.0088, 0.165], [0.0104, 0.196], [0.007, 0.205], [0, 0.207]], '#9a6a38', { weich: true }); // prettier-ignore
  const g = Z.dazu(gruppe());
  g.add(Z.netz(N.fertig(), 'p'));
  Z.griff(g, { r: [0, 0, 0.12], oben: true, kasten: [0.02, 0.02, 0.09], mitte: [0, 0, 0.12] });
  return g;
}
// ---- when the roller, the brush are where (a board's own frame; s: 1 its upper face, −1 its lower one after it was turned over): lanes from his left to his right, one away from him, the next
// one back to him; then the edges, from the front one round the right end
const bahnen = l => Math.ceil(l / 0.105);
const bahnZeit = (l, b, s) => {
  const n = bahnen(l);
  return (x, y) => {
    const j = clamp(Math.floor(((l / 2 - x) / l) * n), 0, n - 1),
      f = clamp((b / 2 - s * y) / b, 0, 0.9999);
    return j + (j % 2 ? 1 - f : f);
  };
};
// where the roller is at time k (scene: x, y against the board's middle, +y towards him)
const bahnOrt = (l, b, k) => {
  const n = bahnen(l),
    j = min(n - 1, Math.floor(k)),
    f = clamp(k - j, 0, 1),
    w = j % 2 ? 1 - f : f;
  return [l / 2 - ((j + 0.5) * l) / n, b / 2 - w * b];
};
// the roller's ways: resting in the tray S, taking oil on its slope (w: how far, m: strokes), on the board (its middle X, Y, its face at z) at time k; from one lane to the next he lifts it
function rollplan(l, b, X, Y, z, S) {
  const n = bahnen(l),
    auf = k => {
      const [x, y] = bahnOrt(l, b, k);
      return [X + x, Y + y, z, 6];
    };
  return {
    n,
    ruh: [S[0], S[1] + 0.1, 0.9 + RAMPE(0.1), -34],
    satt(w, m) {
      const y = 0.085 + 0.045 * cos(w * m * PI);
      return [S[0], S[1] + y, 0.9 + RAMPE(y), 4];
    },
    auf,
    bahn(f) {
      const j = f * n,
        i = Math.round(j),
        r = j - i;
      if (i < 1 || i > n - 1 || abs(r) > 0.09) return auf(j);
      const w = teil(r, -0.09, 0.09),
        [a, e] = [auf(i - 0.0001), auf(i)];
      return [mix(a[0], e[0], w), a[1], z + 0.012 * sin(PI * w), 6];
    },
    zu: (a, e, w, hub = 0) => a.map((v, i) => mix(v, e[i], w) + (i === 2 ? hub * sin(PI * w) : 0)),
  };
}
const kantenZeit = (l, b) => (x, y) => {
  const a = [b / 2 - y, x + l / 2, y + b / 2, l / 2 - x], // how far from the front edge, the right end, the back, the left end
    i = a.indexOf(min(...a));
  return i + clamp([(l / 2 - x) / l, (b / 2 - y) / b, (x + l / 2) / l, (y + b / 2) / b][i], 0, 0.9999);
};
// ---------------------------------------------------------------- on points ----------------------------------------------------------------
const LX = -0.02, // the board he works at
  LY = 0.06,
  LZ = 0.9 + FMWERK.SPITZ, // on the points
  LS = [-0.6, 0.02], // the tray
  LJ = [-0.36, -0.215], // the tin with the brush
  LT = [-0.375, 0.215], // the cloth
  LP = 0.63, // the pile of those to come
  LG = 1.5, // the stand
  LGY = 0.1,
  STOCK = Array.from({ length: 8 }, (_, i) => 0.28 + i * 0.15);
const L_ROLLE = [['nimm', 0.5], ['satt', 1.2], ['hin', 0.5], ['bahn', 4.3], ['steht', 0.5]], // prettier-ignore
  L_PINSEL = [['weg', 0.7], ['nimm', 0.45], ['hin', 0.45], ['rund', 3.3], ['weg2', 0.6]], // prettier-ignore
  L_ZWEI = [['nimm', 0.5], ['satt', 0.9], ['hin', 0.45], ['bahn', 3.4], ['weg', 0.75]], // prettier-ignore
  L_TUCH = [['nimm', 0.55], ['oben', 2], ['kipp', 1], ['unten', 2.2], ['weg', 0.75]], // prettier-ignore
  L_WEITER = [['fass', 0.95], ['hoch', 0.65], ['geh', 1.3], ['rein', 1], ['ab', 0.4], ['los', 0.25], ['zurueck', 0.9], ['nimm', 0.35], ['hoch2', 0.5], ['rueber', 0.85], ['ab2', 0.55], ['los2', 0.3]], // prettier-ignore
  NEIGT = 20; // so far its near edge stays up between cloth and carrying: his hands come under it
GGFSTAT.zeichne('leisten', {
  sperr: [
    [-0.95, 0.95, -0.36, 0.36],
    [LG - 0.3, LG + 0.3, LGY - 0.22, LGY + 0.22],
  ],
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      n = bahnen(l);
    Z.dazu(Z.tisch({ w: 1.9, d: 0.72, h: 0.9, matte: false }));
    Z.dazu(Z.netz(FMWERK.spitzen(l), 'spitzen'), LX, LY, LZ);
    wanne(Z, ...LS, 0.9);
    d.walze = walze(Z);
    d.pinsel = pinsel(Z);
    d.tuch = tuch(Z);
    // the tin for the brush, battens under the pile, a timer, the stand: posts, on every level two battens with points
    const N = Z.neu(),
      { quader, zyl } = N,
      holz = '#d3b684';
    N.teil('fest').stoff('metall');
    N.dreh('z', [...LJ, 0.9], [[0, 0.002], [0.038, 0.002], [0.04, 0.004], [0.04, 0.085], [0.0415, 0.086], [0.0385, 0.086], [0.0375, 0.05], [0, 0.05]], '#a9aeb0', { seg: 20 }); // prettier-ignore
    N.stoff('lack');
    zyl('z', [...LJ, 0], 0.0372, 0.948, 0.952, '#8a5517', { seg: 18 });
    N.stoff('matt');
    for (const x of [-0.11, 0.11]) quader(LP + x - 0.012, LP + x + 0.012, LY - 0.17, LY + 0.17, 0.9, 0.92, holz, { f: 0.002, k: 1 }); // prettier-ignore
    const X = l / 2 + 0.055;
    for (const x of [-X, X]) {
      for (const y of [-0.2, 0.2]) quader(LG + x - 0.02, LG + x + 0.02, LGY + y - 0.02, LGY + y + 0.02, 0, 1.46, holz, { f: 0.003 }); // prettier-ignore
      quader(LG + x - 0.015, LG + x + 0.015, LGY - 0.18, LGY + 0.18, 0.06, 0.1, '#a98556', { f: 0.002 });
    }
    for (const z of STOCK) {
      N.stoff('matt');
      for (const y of [-0.2, 0.2]) quader(LG - X + 0.02, LG + X - 0.02, LGY + y - 0.012, LGY + y + 0.012, z - 0.062, z - 0.034, '#a98556', { f: 0.002 }); // prettier-ignore
      for (const x of [-l * 0.42, l * 0.42]) {
        N.stoff('matt');
        quader(LG + x - 0.016, LG + x + 0.016, LGY - 0.21, LGY + 0.21, z - 0.034, z - 0.007, holz, { f: 0.002 });
        N.stoff('metall');
        for (const y of [-0.12, 0.12]) zyl('z', [LG + x, LGY + y, 0], 0.0016, z - 0.008, z, '#b9bfc2', { seg: 5 });
      }
    }
    N.stoff('lack');
    zyl('z', [0.3, -0.23, 0], 0.034, 0.9, 0.926, '#e4e1d6', { seg: 24, f: 0.002 });
    N.teil('uhr').stoff('lack');
    zyl('z', [0, 0, 0], 0.031, 0, 0.018, '#b23a2c', { seg: 24, f: 0.003 });
    quader(-0.004, 0.004, -0.03, 0.03, 0.018, 0.03, '#f1efe6', { f: 0.001 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.uhr = Z.dazu(Z.netz(Q, 'uhr'), 0.3, -0.23, 0.926);
    const V = Z.bretter(9, 'oel'),
      T = Z.bretter(4, 'fein');
    Z.dazu(V.G);
    Z.dazu(T.G);
    for (let i = 0; i < 5; i++) V.setz(i, LG + (i % 2 ? 0.004 : -0.005), LGY, STOCK[i] + h / 2, 0, 180);
    V.zahl(5);
    for (let i = 0; i < 3; i++) T.setz(i, LP + (i % 2 ? 0.004 : -0.003), LY, 0.92 + h * (i + 0.5) + i * 0.0006, i - 1);
    T.zahl(3);
    // the board that is oiled: when the roller, the brush, the roller again come to a piece of it
    const oben = bahnZeit(l, b, 1),
      unten = bahnZeit(l, b, -1),
      rand = kantenZeit(l, b);
    d.brett = Z.dazu(gruppe());
    d.wandel = wandel(Z, d.brett, 'fein', 'oel', (x, y, z, nx, ny, nz) =>
      nz > 0.5 || (z > 0 && abs(nz) > 0.05 && max(abs(x) - l / 2, abs(y) - b / 2) < -0.012)
        ? oben(x, y)
        : nz < -0.8
          ? n + 4 + unten(x, y)
          : n + rand(x, y)
    );
    // wet: what the roller has laid on; then it goes in, but for some puddles, and these the cloth takes away
    const flecken = (x, y) =>
      0.5 + 0.28 * sin(x * 31 + y * 17 + 1.1) * cos(y * 37 - x * 9) + 0.22 * sin(x * 73 - y * 59);
    const zieht = wischt => (x, y) => {
      const f = flecken(x, y);
      return f < 0.6 ? clamp(f / 0.6, 0, 0.999) : 1 + clamp(wischt(x, y), 0, 0.999);
    };
    d.nass = [nassfilm(Z, d.brett, 1, oben), nassfilm(Z, d.brett, -1, unten)];
    d.rest = [
      nassfilm(
        Z,
        d.brett,
        1,
        zieht((x, y) => (y + b / 2) / b),
        0.0125
      ),
      nassfilm(
        Z,
        d.brett,
        -1,
        zieht((x, y) => (b / 2 - y) / b),
        0.0125
      ),
    ];
    d.neu = Z.dazu(Z.brett('fein'));
  },
  bild(Z, was, u) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      n = bahnen(l),
      I = ['rolle', 'pinsel', 'wenden', 'zwei', 'warten', 'tuch', 'weiter'].indexOf(was),
      zO = LZ + h, // the board's upper face
      ich = { x: LX - 0.02, y: 0.64, az: 180, an: [LX, LY, zO] },
      links = () => {
        ich.l = [LX + l / 2 + 0.001, LY + 0.03, LZ + h * 0.55];
        ich.lh = HAELT;
      };
    let B0 = [LX, LY, LZ + h / 2, I > 2 ? 180 : 0, 0, 0], // the board
      k = I > 3 ? 1e3 : I === 3 ? n + 4 : I ? n + (I > 1 ? 4 : 0) : 0; // how far it is oiled
    // ---- the roller ----
    const P = rollplan(l, b, LX, LY, zO, LS);
    let ro = P.ruh;
    if (I === 0 || I === 3) {
      const [ph, f] = phase(I ? L_ZWEI : L_ROLLE, u * dauer(I ? L_ZWEI : L_ROLLE)),
        k0 = I ? n + 4 : 0,
        m = I ? 2 : 3;
      if (ph === 'nimm') ro = P.zu(P.ruh, P.satt(0, m), teil(f, 0.6, 1));
      else if (ph === 'satt') ro = P.satt(teil(f, 0, 1) * 0.6 + f * 0.4, m);
      else if (ph === 'hin') ro = P.zu(P.satt(1, m), P.auf(0), teil(f, 0, 1), 0.07);
      else if (ph === 'bahn') {
        ro = P.bahn(f);
        k = k0 + f * n;
      } else {
        k = k0 + n;
        ro = P.zu(P.auf(n), P.ruh, ph === 'weg' ? teil(f, 0.05, 0.8) : 0, 0.09);
      }
      ich.e = ph === 'weg' && f > 0.9 ? null : d.walze.h;
      if (ph === 'nimm' || ph === 'satt') {
        ich.l = [LX + 0.28, 0.3, 0.9];
        ich.lh = RUHT;
      } else links();
      ich.an = ro.slice(0, 3);
      ich.x = LX - 0.02 + (ro[0] - LX) * 0.35 * (ph === 'nimm' ? teil(f, 0, 1) : 1);
    }
    // ---- the brush ----
    const PRUH = [LJ[0], LJ[1], 0.953, -16, 0, 40];
    let pi = PRUH;
    if (I === 1) {
      const [ph, f] = phase(L_PINSEL, u * dauer(L_PINSEL)),
        rund = q => {
          const i = min(3, Math.floor(q)),
            e = q - i,
            m = LZ + h * 0.5;
          const P = [
            [LX + l / 2 - e * l, LY + b / 2 + 0.002, m, -46],
            [LX - l / 2 - 0.002, LY + b / 2 - e * b, m, -46],
            [LX - l / 2 + e * l, LY - b / 2 - 0.002, m, -8],
            [LX + l / 2 + 0.002, LY - b / 2 + e * b, m, -46],
          ][i];
          // (round the corners it turns)
          const w = i + (e > 0.86 && i < 3 ? 0.5 * teil(e, 0.86, 1.14) : e < 0.14 && i ? -0.5 + 0.5 * teil(e, -0.14, 0.14) : 0); // prettier-ignore
          return [P[0], P[1], P[2], P[3], 0, -90 * w];
        };
      if (ph === 'weg') {
        ro = P.zu(P.auf(n), P.ruh, teil(f, 0.05, 0.8), 0.09);
        ich.e = f > 0.9 ? null : d.walze.h;
        ich.an = ro.slice(0, 3);
        ich.x = LX - 0.02 + (ro[0] - LX) * mix(0.35, 0.3, f);
      } else {
        const a = rund(0),
          w = ph === 'nimm' ? 0 : ph === 'hin' ? teil(f, 0, 1) : ph === 'weg2' ? 1 - teil(f, 0, 0.85) : 1,
          q = ph === 'rund' ? f * 3.999 : ph === 'weg2' ? 3.999 : 0,
          o = ph === 'weg2' ? rund(3.999) : ph === 'rund' ? rund(q) : a,
          az = PRUH[5] - (ph === 'weg2' ? 360 : 0);
        pi = [0, 1, 2, 3, 4].map(i => mix(PRUH[i], o[i], w) + (i === 2 ? 0.16 * sin(PI * w) : 0));
        pi.push(mix(az, o[5], w));
        k = n + (ph === 'rund' ? q : ph === 'weg2' ? 4 : 0);
        ich.e = ph === 'weg2' && f > 0.9 ? null : d.pinsel;
        ich.an = pi.slice(0, 3);
        ich.x = LX - 0.02 + (pi[0] - LX) * mix(0.2, 0.62, teil(k - n, 1.6, 2.7)) * (ph === 'weg2' ? 1 - teil(f, 0.1, 0.95) : 1); // prettier-ignore
        if (ph === 'nimm') ich.x = mix(LX - 0.02 + (P.ruh[0] - LX) * 0.3, ich.x, teil(f, 0, 1));
      }
      if (k - n < 2.55) links();
      else {
        ich.l = [LX + l / 2 + 0.13, 0.27, 0.9];
        ich.lh = RUHT;
      }
    }
    // ---- turned over, held by its two ends ----
    if (I === 2) {
      B0 = gewendet(ich, B0, u, { l, b, h }, 0.2, 0.86);
      ich.an = B0.slice(0, 3);
    }
    // ---- twenty minutes: he goes to the stand and comes back ----
    let weich = I > 4 ? 1 : 0,
      zeit = I > 4 ? 1 : 0;
    if (I === 4) {
      weich = teil(u, 0.02, 0.95) * 1.0;
      zeit = u;
      const g = u < 0.5 ? teil(u, 0.04, 0.3) : 1 - teil(u, 0.72, 0.98),
        w = Z.weg([[LX - 0.02 + (u < 0.5 ? (P.ruh[0] - LX) * 0.35 : 0), 0.64], [LG - 0.1, 0.85]], g); // prettier-ignore
      Object.assign(ich, { x: w.x, y: w.y, az: g > 0.02 && g < 0.98 ? (u < 0.5 ? 90 : 270) : 180, an: [g > 0.5 ? LG : LX, LY, 1] }); // prettier-ignore
    }
    d.uhr.rotation.y = 2.1 * (1 - zeit);
    // ---- the cloth ----
    let tu = [...LT, 0.9],
      kippt = 0,
      wisch = [weich, weich]; // the lower face, the one that is up now
    if (I === 5) {
      const [ph, f] = phase(L_TUCH, u * dauer(L_TUCH)),
        bahn = (w, zz) => -(l / 2 - 0.075) * cos(PI * zz * w),
        ya = -b / 2 + 0.05,
        ye = b / 2 - 0.05,
        ist = v => L_TUCH.findIndex(q => q[0] === ph) > L_TUCH.findIndex(q => q[0] === v);
      kippt = ph === 'kipp' ? 74 * teil(f, 0.42, 1) : ph === 'weg' ? mix(74, NEIGT, teil(f, 0.3, 1)) : ist('kipp') ? 74 : 0; // prettier-ignore
      // on the raised board: v from its upper edge down, off its face that looks at him
      const c = cos(kippt * D2R),
        s = sin(kippt * D2R),
        flaeche = (x, v, ab) => [LX + x, LY - b / 2 + (b - v) * c + ab * s, LZ + (b - v) * s - ab * c];
      const weg0 = [LX + bahn(1, 4), LY + ye, zO + 0.002],
        vorn = [LT[0] + 0.03, LT[1] + 0.02, 0.9]; // (meanwhile the hand rests on it beside the board)
      if (ph === 'nimm')
        tu = tu.map((v, i) => mix(v, [LX + bahn(0, 4), LY + ya, zO + 0.002][i], teil(f, 0.4, 1)) + (i === 2 ? 0.04 * sin(PI * teil(f, 0.4, 1)) : 0)); // prettier-ignore
      else if (ph === 'oben') tu = [LX + bahn(f, 4), LY + mix(ya, ye, f), zO + 0.002];
      else if (ph === 'kipp')
        tu = weg0.map((v, i) => mix(v, vorn[i], teil(f, 0, 0.4)) + (i === 2 ? 0.02 * sin(PI * teil(f, 0, 0.4)) : 0)); // prettier-ignore
      else if (ph === 'unten') {
        const a = teil(f, 0, 0.12),
          w = clamp((f - 0.12) / 0.88, 0, 1),
          o = flaeche(bahn(w, 4), mix(0.06, b - 0.045, w), 0.002);
        tu = vorn.map((v, i) => mix(v, o[i], a) + (i === 1 ? 0.05 * sin(PI * a) : i === 2 ? 0.06 * sin(PI * a) : 0));
      } else {
        const o = flaeche(bahn(1, 4), b - 0.045, 0.002);
        tu = o.map((v, i) => mix(v, [...LT, 0.9][i], teil(f, 0.05, 0.75)) + (i === 1 ? 0.1 * sin(PI * teil(f, 0.05, 0.75)) : 0)); // prettier-ignore
      }
      const steil = ph === 'unten' ? teil(f, 0, 0.12) : ph === 'weg' ? 1 - teil(f, 0.05, 0.5) : 0;
      d.tuchK = steil * (kippt - 180);
      if (!(ph === 'weg' && f > 0.85)) {
        const e = d.tuchK * D2R; // (where its upper side looks: there the palm lies)
        ich.r = [tu[0], tu[1] - sin(e) * TUCH + 0.01 * (1 - steil), tu[2] + cos(e) * TUCH];
        ich.rh = { art: 'flach', r: WEICH, n: [0, sin(e), -cos(e)], f: [0.3, -cos(e) - 0.16 * sin(e), -sin(e) + 0.16 * cos(e)] }; // prettier-ignore
      }
      ich.an = tu;
      ich.y = 0.64 + 0.03 * (kippt / 74);
      wisch = [
        ph === 'unten' ? 1 + f : ist('unten') ? 2 : weich,
        ph === 'oben' ? 1 + (f * (b - 0.1) + 0.05) / b : ist('oben') ? 2 : weich,
      ];
      B0 = [LX, LY - b / 2 + (b / 2) * c + (h / 2) * s * 0, LZ + (b / 2) * s, 180 + kippt, 0, 0];
      B0[1] -= (h / 2) * s;
      B0[2] += (h / 2) * c;
      // (its near edge raised: his hand comes over it from above, the thumb towards him)
      if (ph === 'nimm' || ph === 'oben') links();
      else anBrett(ich, 'l', B0, [l * 0.22, -b / 2], [0, 1], -1, h);
    } else d.tuchK = 0;
    // ---- into the stand, the next one out of the pile ----
    let N0 = [LP, LY + 0.06, 0.92 + h * 3.5 + 0.002, 0, 0, 0]; // (it lies a little forward: his fingers find room under it)
    if (I === 6) {
      wisch = [2, 2];
      const [ph, f] = phase(L_WEITER, u * dauer(L_WEITER)),
        i = L_WEITER.findIndex(q => q[0] === ph),
        ist = v => i > L_WEITER.findIndex(q => q[0] === v),
        w = (v, a = 0, e = 1) => (ph === v ? teil(f, a, e) : ist(v) ? 1 : 0),
        zi = STOCK[5] + h / 2,
        xg = min(0.12, l * 0.42 - 0.066), // (between the battens of the stand)
        // carried before him, its near edge in both hands: the middle so far ahead, so high
        vor = 0.17 + b / 2;
      const hoch = w('hoch'),
        geh = w('geh'),
        rein = w('rein'),
        ab = w('ab');
      ich.x = mix(LX - 0.02, LG, geh);
      ich.y = mix(0.64, 0.86, w('geh', 0, 0.5)) - 0.2 * rein;
      ich.az = 180 - 72 * sin(PI * geh);
      const a = ich.az * D2R,
        s0 = NEIGT * D2R,
        kipp = NEIGT * (1 - hoch) - 3 * hoch * (1 - rein),
        fern = [ich.x + vor * sin(a), ich.y + vor * cos(a), zi + 0.035 + 0.05 * (1 - rein)],
        von = [LX, LY - b / 2 + (b / 2) * cos(s0) - (h / 2) * sin(s0), LZ + (b / 2) * sin(s0) + (h / 2) * cos(s0)];
      B0 = [0, 1, 2].map(j => mix(von[j], fern[j], hoch) + (j === 2 ? 0.05 * sin(PI * hoch) : 0));
      if (rein) {
        B0[0] = mix(B0[0], LG, rein);
        B0[1] = mix(0.86 - vor, LGY, rein);
      }
      // (the last bit it drops off his finger tips onto the points)
      if (ist('rein')) B0 = [LG, LGY, zi + mix(0.035, 0.012, ab) * (1 - w('los', 0.1, 0.3) ** 2)];
      B0.push(180 + kipp, 0, ich.az - 180);
      if (i < 6) {
        const nimm = ph === 'fass' ? f : 1;
        // (one hand after the other comes under the raised edge; then the thumbs are on top)
        if (nimm < 0.5) anBrett(ich, 'l', B0, [l * 0.22, -b / 2], [0, 1], -1, h);
        else if (i < 5) anBrett(ich, 'l', B0, [xg, -b / 2], [0, 1], 1, h);
        if (i < 5) anBrett(ich, 'r', B0, [-xg, -b / 2], [0, 1], 1, h);
        ich.an = B0.slice(0, 3);
      } else {
        const zur = w('zurueck'),
          auf = w('hoch2'),
          rue = w('rueber'),
          ab2 = w('ab2'),
          zp = N0[2];
        ich.x = mix(mix(LG, LP, zur), LX - 0.02, rue);
        ich.y = mix(0.66, 0.64, zur) + 0.12 * sin(PI * zur);
        ich.az = 180 + 65 * sin(PI * zur) + 16 * sin(PI * rue);
        const phi = 24 * sin(PI * 0.5 * auf) * (1 - ab2);
        N0 = [
          mix(LP, LX, rue),
          LY + 0.06 * (1 - rue) + 0.03 * auf * (1 - ab2),
          mix(zp + 0.07 * auf, LZ + h / 2, ab2 * 1),
          phi,
          0,
          0,
        ];
        N0[2] += 0.5 * b * sin(phi * D2R) + 0.03 * sin(PI * rue);
        if (ph !== 'zurueck' && ph !== 'los2') for (const [sd, x] of [['l', 0.12], ['r', -0.12]]) anBrett(ich, sd, N0, [x, b / 2], [0, -1], -1, h); // prettier-ignore
        ich.an = N0.slice(0, 3);
      }
    }
    lage(d.brett, ...B0);
    lage(d.neu, ...N0);
    d.walze.stelle(...ro);
    lage(d.pinsel, ...pi);
    lage(d.tuch, ...tu, d.tuchK, 0, d.tuchK < -5 ? 0 : 20);
    d.wandel.bis(k);
    const erste = I < 1 ? k : 1e3;
    d.nass[0].zeig(-1, I < 4 ? erste : -1);
    d.nass[1].zeig(-1, I === 3 ? k - n - 4 : -1);
    d.rest[0].zeig(I > 3 ? wisch[0] : 1e3, 1e3);
    d.rest[1].zeig(I > 3 ? wisch[1] : 1e3, 1e3);
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'warten') return [[-0.62, -0.72, 1.55], [-0.02, 0.06, 0.95], 36, 'nah'];
    if (was === 'tuch' && u > 0.4) return [[-1.5, 0.12, 1.62], [0.0, 0.3, 1.02], 42, 'seite'];
    if (was === 'weiter') return [[-0.35, -1.75, 1.95], [0.7, 0.3, 0.95], 48, 'gestell'];
    return [[-1.2, -1.4, 1.85], [-0.16, 0.2, 1.03], 41, 'tisch'];
  },
});
// ---------------------------------------------------------------- into the rack ----------------------------------------------------------------
const FX = -0.2, // the board on the table
  FY = 0.06,
  FZ = 0.945, // on two battens: a hand has room under it
  FS = [-0.76, 0.02], // the tray
  FR = 1.2, // the rack's middle
  FQ = { w: 1.15, d: 0.6, h: 1.75 },
  FB = Array.from({ length: 12 }, (_, i) => 0.2 + (i * (FQ.h - 0.32)) / 11 + 0.0006),
  FN = 7, // the shelf it comes into
  FT = [FR - FQ.w / 2 - 0.05, 0.12, FQ.h - 0.35]; // the grip of the rack, over it hangs the cloth
const F_ROLLE = [['nimm', 0.5], ['satt', 1.2], ['hin', 0.5], ['bahn', 4.3]], // prettier-ignore
  F_HOCH = [['holt', 0.55], ['satt', 0.8], ['hin', 0.6], ['bahn', 4.1], ['weg', 0.95]], // prettier-ignore
  F_FACH = [['senk', 0.45], ['fass', 0.7], ['hoch', 0.5], ['geh', 1.25], ['rein', 1.2], ['los', 0.35], ['fort', 1.05]], // prettier-ignore
  F_TUCH = [['komm', 0.8], ['nimm', 0.65], ['geh', 0.85], ['zieh', 0.7], ['oben', 2], ['drunter', 0.45], ['unten', 1.8], ['schieb', 0.75]], // prettier-ignore
  F_NAECH = [['geh', 0.6], ['zieh', 0.65], ['oben', 1.5], ['drunter', 0.4], ['unten', 1.3], ['schieb', 0.65], ['los', 0.4]]; // prettier-ignore
GGFSTAT.zeichne('oelregal', {
  sperr: [
    [FX - 0.95, FX + 0.6, -0.36, 0.36],
    [FR - 0.575, FR + 0.575, -0.3, 0.3],
  ],
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      n = bahnen(l);
    Z.dazu(Z.tisch({ w: 1.55, d: 0.72, h: 0.9, matte: false }), FX - 0.175);
    Z.dazu(Z.masch(S => MODMOEBEL.trockenregal(S, { boeden: 12 }, FQ), q => q.name !== 'Bretter'), FR); // prettier-ignore
    const N = Z.neu();
    N.teil('fest').stoff('matt');
    for (const x of [-0.11, 0.11]) N.quader(FX + x - 0.012, FX + x + 0.012, FY - 0.17, FY + 0.17, 0.9, FZ, '#d3b684', { f: 0.002, k: 1 }); // prettier-ignore
    // the cloth over the grip: two flaps
    N.teil('haengt').stoff('matt');
    N.tafel('x', [[-0.075, 0.014], [0.07, 0.014], [0.082, -0.06], [0.06, -0.17], [-0.05, -0.15], [-0.084, -0.07]], 0.0135, 0.0185, '#d2c698', 0.002); // prettier-ignore
    N.tafel('x', [[-0.075, 0.014], [0.07, 0.014], [0.075, -0.07], [0.03, -0.13], [-0.07, -0.12]], -0.0185, -0.0135, '#c4b486', 0.002); // prettier-ignore
    N.quader(-0.0185, 0.0185, -0.075, 0.07, 0.0135, 0.0185, '#d9cda3', { f: 0 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.haengt = Z.dazu(Z.netz(Q, 'haengt'), ...FT);
    wanne(Z, ...FS, 0.9);
    d.walze = walze(Z);
    d.tuch = tuch(Z);
    const V = Z.bretter(24, 'oel');
    Z.dazu(V.G);
    let k = 0;
    for (let i = 0; i < FN; i++)
      for (const v of [-1, 1])
        if (i !== 3 || v < 0) V.setz(k++, FR + v * 0.265 + ((i * 7) % 3) * 0.004 - 0.004, ((i * 5) % 4) * 0.005 - 0.008, FB[i] + h / 2, ((i * 3 + v) % 3) * 0.6 - 0.6); // prettier-ignore
    V.zahl(k);
    // two whose face one sees change: the one that is rolled now, its neighbour on the same shelf
    const oben = bahnZeit(l, b, 1),
      unten = bahnZeit(l, b, -1),
      flecken = (x, y) => 0.5 + 0.28 * sin(x * 29 - y * 21 + 0.6) * cos(y * 33 + x * 11) + 0.22 * sin(x * 67 + y * 61),
      rest = (o, s) =>
        nassfilm(
          Z,
          o,
          s,
          (x, y) => {
            const f = flecken(x * s, y);
            return f < 0.55 ? clamp(f / 0.55, 0, 0.999) : 1 + clamp((y + b / 2) / b, 0, 0.999);
          },
          0.0125
        );
    d.brett = Z.dazu(gruppe());
    d.wandel = wandel(Z, d.brett, 'fein', 'oel', (x, y, z, nx, ny, nz) => (nz < -0.8 ? n + unten(x, y) : oben(x, y)));
    d.nass = [nassfilm(Z, d.brett, 1, oben), nassfilm(Z, d.brett, -1, unten)];
    d.nachbar = Z.dazu(Z.brett('oel'), FR - 0.265, 0, FB[FN] + h / 2);
    d.rest = [d.brett, d.nachbar].map(o => [rest(o, 1), rest(o, -1)]);
  },
  bild(Z, was, u) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      n = bahnen(l),
      I = ['rolle', 'hochkant', 'fach', 'warten', 'tuch', 'naechstes'].indexOf(was),
      zO = FZ + h,
      P = rollplan(l, b, FX, FY, zO, FS),
      ich = { x: FX - 0.02, y: 0.64, az: 180, an: [FX, FY, zO] },
      links = () => {
        ich.l = [FX + l / 2 + 0.001, FY + 0.03, FZ + h * 0.55];
        ich.lh = HAELT;
      },
      XF = FR + 0.265, // its place in the rack
      zF = FB[FN] + h / 2;
    let k = I ? n : 0,
      phi = 0, // how far the board is tipped up, about its far edge
      ro = P.ruh,
      B0 = null;
    // seen from him: the face that looks at him while it stands; r from its foot upwards, ab off it
    const YP = FY - b / 2,
      flaeche = (x, r, ab, p) => [FX + x, YP + r * cos(p * D2R) + ab * sin(p * D2R), FZ + r * sin(p * D2R) - ab * cos(p * D2R)]; // prettier-ignore
    // where the board is when it is tipped up by p; his left hand over its raised edge from above, the thumb towards him
    const gekippt = p => {
        const c = cos(p * D2R),
          s = sin(p * D2R);
        return [FX, YP + (b / 2) * c - (h / 2) * s, FZ + (b / 2) * s + (h / 2) * c, p, 0, 0];
      },
      haelt = P => anBrett(ich, 'l', P, [l * 0.24, b / 2], [0, -1], 1, h);
    let frei = null; // the roller on the raised face: [x, r, how far its grip stands off]
    if (I === 0) {
      const [ph, f] = phase(F_ROLLE, u * dauer(F_ROLLE));
      if (ph === 'nimm') ro = P.zu(P.ruh, P.satt(0, 3), teil(f, 0.6, 1));
      else if (ph === 'satt') ro = P.satt(teil(f, 0, 1) * 0.6 + f * 0.4, 3);
      else if (ph === 'hin') ro = P.zu(P.satt(1, 3), P.auf(0), teil(f, 0, 1), 0.07);
      else ((ro = P.bahn(f)), (k = f * n));
      if (ph === 'nimm' || ph === 'satt') {
        ich.l = [FX + 0.3, 0.3, 0.9];
        ich.lh = RUHT;
      } else links();
      ich.e = d.walze.h;
      ich.an = ro.slice(0, 3);
      ich.x += (ro[0] - FX) * 0.35;
    }
    if (I === 1) {
      const [ph, f] = phase(F_HOCH, u * dauer(F_HOCH)),
        STEIL = 74;
      phi = ph === 'holt' ? 0 : ph === 'satt' ? STEIL * teil(f, 0.1, 1) : STEIL;
      if (ph === 'holt') ro = P.zu(P.auf(n), P.satt(0, 2), teil(f, 0, 1), 0.08);
      else if (ph === 'satt') ro = P.satt(f, 2);
      else {
        const [x, y] = bahnOrt(l, b, ph === 'bahn' ? f * n : ph === 'weg' ? n : 0),
          r = clamp(b / 2 - y, 0.012, b - 0.012);
        frei = [x, r, mix(76, 10, r / b)];
        k = n + (ph === 'bahn' ? f * n : ph === 'weg' ? n : 0);
        // (on its way there and back)
        const w = ph === 'hin' ? 1 - teil(f, 0, 1) : ph === 'weg' ? teil(f, 0, 0.85) : 0;
        if (w > 0) frei.push(w, ph === 'hin' ? P.satt(1, 2) : P.ruh);
      }
      if (ph === 'holt' && f < 0.5) links();
      else haelt(gekippt(phi));
      ich.e = ph === 'weg' && f > 0.9 ? null : d.walze.h;
      ich.x += ((frei ? FX + frei[0] : ro[0]) - FX) * 0.25 * (ph === 'weg' ? 1 - teil(f, 0.2, 1) : 1);
      ich.an = frei ? flaeche(frei[0], frei[1], 0, phi) : ro.slice(0, 3);
    }
    // ---- into its shelf ----
    if (I === 2) {
      const [ph, f] = phase(F_FACH, u * dauer(F_FACH)),
        i = F_FACH.findIndex(q => q[0] === ph),
        w = (v, a = 0, e = 1) => {
          const j = F_FACH.findIndex(q => q[0] === v);
          return i === j ? teil(f, a, e) : i > j ? 1 : 0;
        },
        vor = 0.17 + b / 2,
        hoch = w('hoch'),
        geh = w('geh'),
        rein = w('rein', 0, 0.85),
        ab = w('rein', 0.8, 1);
      k = 2 * n;
      ich.x = mix(FX - 0.02, XF, geh);
      ich.y = mix(0.64, 0.82, w('geh', 0, 0.5)) - 0.2 * rein;
      ich.az = 180 - 72 * sin(PI * geh);
      const a = ich.az * D2R,
        fern = [ich.x + vor * sin(a), ich.y + vor * cos(a), zF + 0.02 + 0.03 * (1 - rein)],
        neigt = mix(74, NEIGT, w('senk')),
        von = gekippt(neigt);
      B0 = [0, 1, 2].map(j => mix(von[j], fern[j], hoch) + (j === 2 ? 0.05 * sin(PI * hoch) : 0));
      if (rein) {
        B0[0] = XF;
        B0[1] = mix(0.82 - vor, 0, rein);
      }
      B0[2] = mix(B0[2], zF, ab);
      B0.push(neigt * (1 - hoch) - 3 * hoch * (1 - rein), 0, ich.az - 180);
      // (one hand after the other comes under the raised edge; then the thumbs are on top)
      if (ph === 'senk' || (ph === 'fass' && f < 0.5)) haelt(B0);
      else if (i < 5) anBrett(ich, 'l', B0, [0.12, b / 2], [0, -1], -1, h);
      if (i > 0 && i < 5) anBrett(ich, 'r', B0, [-0.12, b / 2], [0, -1], -1, h);
      ich.an = B0.slice(0, 3);
      if (ph === 'fort') {
        const g = Z.weg([[XF, 0.62], [XF - 0.3, 0.86], [FX + 0.25, 0.8]], teil(f, 0, 1)); // prettier-ignore
        Object.assign(ich, { x: g.x, y: g.y, az: f > 0.12 && f < 0.8 ? 270 : f < 0.5 ? 200 : 180, an: [FX, 0, 1] });
      }
    }
    // ---- twenty minutes later: half out, wiped above and below, back ----
    let raus = [0, 0], // how far each of the two is drawn out
      weich = I > 3 ? 1 : 0,
      wisch = [[weich, weich], [weich, weich]], // prettier-ignore
      tu = null; // [x, y, z, kx] of the cloth
    if (I === 3) {
      weich = teil(u, 0.05, 0.95);
      wisch = [[weich, weich], [weich, weich]]; // prettier-ignore
      Object.assign(ich, { x: FX + 0.25, y: 0.8, az: 180, an: [FX, 0, 1] });
    }
    if (I >= 4) {
      const j = I - 4, // whose turn it is
        L = j ? F_NAECH : F_TUCH,
        [ph, f] = phase(L, u * dauer(L)),
        i = L.findIndex(q => q[0] === ph),
        ist = v => i > L.findIndex(q => q[0] === v),
        X = j ? FR - 0.265 : XF,
        weit = 0.17 + b * 0.18;
      if (j) wisch[0] = [2, 2];
      raus[j] = weit * (ph === 'zieh' ? teil(f, 0.35, 1) : ph === 'schieb' ? 1 - teil(f, 0.05, 0.9) : ist('zieh') && !ist('schieb') ? 1 : 0); // prettier-ignore
      ich.x = X + 0.03;
      ich.y = 0.7;
      ich.an = [X, raus[j], zF];
      if (ph === 'komm') {
        const g = Z.weg([[FX + 0.25, 0.8], [FT[0] - 0.02, 0.66]], teil(f, 0, 1)); // prettier-ignore
        Object.assign(ich, { x: g.x, y: g.y, az: f > 0.1 && f < 0.7 ? 100 : 165, an: FT });
      } else if (ph === 'nimm') Object.assign(ich, { x: FT[0] - 0.02, y: 0.66, az: 165, an: FT });
      else if (ph === 'geh') {
        const w = teil(f, 0, 1);
        ich.x = mix(j ? XF + 0.03 : FT[0] - 0.02, X + 0.03, w);
        ich.y = 0.7 + (j ? 0 : 0.12 * sin(PI * w) - 0.04 * (1 - w));
        if (!j) ich.az = 180 - 70 * sin(PI * w);
      }
      // the cloth: over the grip; in his hand; on the board's upper side, from its far edge to the near one; under it the same way
      const oben = [X, raus[j], zF + h / 2 + 0.002],
        unter = [X, raus[j], zF - h / 2 - 0.006],
        z4 = j ? 2 : 4,
        zug = w => [-(l / 2 - 0.08) * cos(PI * z4 * w), mix(-b / 2 + 0.055, b / 2 - 0.05, w)],
        parkt = [X - l / 2 - 0.02, 0.46, zF + 0.05, -90]; // before the board, at its right
      const o0 = zug(0),
        o1 = zug(1);
      const bei = v => [ich.x - 0.03 - l / 2 - 0.02 + v, ich.y - 0.24, zF + 0.05, -90];
      if (ph === 'nimm' && f > 0.55) tu = P.zu([FT[0], FT[1] + 0.04, FT[2] - 0.05, -90], bei(0.02), teil(f, 0.55, 1));
      else if (ph === 'geh') tu = bei(0.02 * (1 - f) * (1 - j));
      else if (ph === 'zieh') tu = parkt;
      else if (ph === 'oben') {
        const a = teil(f, 0, 0.12),
          w = clamp((f - 0.12) / 0.88, 0, 1),
          [x, y] = zug(w);
        tu = P.zu(parkt, [oben[0] + x, oben[1] + y, oben[2], 0], a, 0.03);
        wisch[j][0] = 1 + (f > 0.12 ? (w * (b - 0.1) + 0.05) / b : 0);
      } else if (ph === 'drunter') {
        const a = teil(f, 0, 1);
        tu = [oben[0] + mix(o1[0], o0[0], a), mix(oben[1] + o1[1], unter[1] + b / 2 - 0.05, a) + 0.09 * sin(PI * a), mix(oben[2], unter[2], a), -180 * a]; // prettier-ignore
        wisch[j][0] = 2;
      } else if (ph === 'unten') {
        // (from the near edge as far as the front batten)
        const w = -(l / 2 - 0.08) * cos(PI * (j ? 2 : 4) * f);
        tu = [unter[0] + w, unter[1] + b / 2 - 0.05 - (b - 0.1) * sin((PI / 2) * f) * 0.62, unter[2], -180];
        wisch[j] = [2, 1 + f];
      } else if (ph === 'schieb' || ph === 'los') {
        wisch[j] = [2, 2];
        tu = P.zu([unter[0] - (l / 2 - 0.08), unter[1] + b / 2 - 0.05 - (b - 0.1) * 0.62, unter[2], -180], parkt, ph === 'los' ? 1 : teil(f, 0, 0.4)); // prettier-ignore
        if (ph === 'schieb') tu[1] = max(tu[1], mix(tu[1], 0.46, teil(f, 0, 0.4)));
      }
      // his left hand under the near edge: it draws the board out, bears it, pushes it back
      if (ph === 'zieh' || (ist('zieh') && ph !== 'los')) {
        anBrett(ich, 'l', [X, raus[j], zF], [l * 0.26, b / 2], [0, -1], -1, h);
      }
      if (tu) {
        const e = tu[3] * D2R;
        ich.r = [tu[0], tu[1] - sin(e) * TUCH, tu[2] + cos(e) * TUCH];
        ich.rh = tu[3] < -60 && tu[3] > -120 ? { art: 'greif', r: 0.012, f: [0.2, -1, -0.1], n: [0.6, 0, -0.8] } : { art: 'flach', r: WEICH, n: [0, sin(e), -cos(e)], f: [0.25, -1, 0] }; // prettier-ignore
      } else if (ph === 'nimm') {
        ich.r = [FT[0] - 0.01, FT[1] + 0.03, FT[2] + 0.01];
        ich.rh = { art: 'greif', oben: true };
      }
    }
    // ---- where all of it is ----
    if (!B0) B0 = I > 2 ? [XF, raus[0], zF, 0, 0, 0] : gekippt(phi);
    if (I > 2) k = 2 * n;
    lage(d.brett, ...B0);
    GGFKIT.setz(d.nachbar, FR - 0.265, raus[1], zF);
    if (frei) {
      const o = flaeche(frei[0], frei[1], RR, phi),
        A = [...o, phi - 180 + frei[2]];
      if (frei.length > 3) {
        const [w, z] = [frei[3], frei[4]],
          E = [z[0], z[1], z[2] + RR, z[3]];
        d.walze.an(...A.map((v, i) => mix(v, E[i], w) + (i === 2 ? 0.05 : i === 1 ? 0.12 : 0) * sin(PI * w)), mix(frei[1], z[1], w)); // prettier-ignore
      } else d.walze.an(...A, frei[1]);
    } else d.walze.stelle(...ro);
    d.haengt.visible = I < 4 || (I === 4 && !tu && u < 0.5);
    d.tuch.visible = !!tu;
    if (tu) lage(d.tuch, tu[0], tu[1], tu[2], tu[3]);
    d.wandel.bis(k);
    d.nass[0].zeig(-1, I < 3 ? k : -1);
    d.nass[1].zeig(-1, I < 3 ? k - n : -1);
    d.rest[0].forEach((f, i) => f.zeig(I > 2 ? wisch[0][i] : 1e3, 1e3));
    d.rest[1].forEach((f, i) => f.zeig(I > 2 ? wisch[1][i] : -1, 1e3));
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'hochkant' && u > 0.2) return [[-1.62, 0.02, 1.6], [-0.16, 0.26, 1.04], 40, 'seite'];
    if (was === 'fach') return u < 0.27 ? [[-1.62, 0.02, 1.6], [-0.16, 0.26, 1.04], 40, 'seite'] : [[2.7, 1.35, 1.9], [0.95, 0.38, 1.0], 44, 'regal']; // prettier-ignore
    if (was === 'warten') return [[0.92, 1.05, 1.75], [1.36, 0.02, 1.12], 40, 'nah'];
    if (was === 'tuch') return u < 0.2 ? [[-0.75, 1.25, 1.8], [0.55, 0.3, 1.12], 44, 'kommt'] : [[2.55, 0.95, 1.82], [1.34, 0.32, 1.1], 42, 'links']; // prettier-ignore
    if (was === 'naechstes') return [[-0.12, 1.02, 1.78], [1.0, 0.3, 1.12], 42, 'rechts'];
    return [[-1.45, -1.4, 1.85], [-0.36, 0.2, 1.03], 41, 'tisch'];
  },
});
// ---------------------------------------------------------------- smoked over night ----------------------------------------------------------------
// a net without those of its triangles that lie wholly where fort(x, y, z) says so (its own frame, z up)
function ohne(R, fort) {
  const aus = {};
  for (const [k, g] of Object.entries(R)) {
    const weg = Array.from({ length: g.pos.length / 3 }, (_, i) =>
        fort(g.pos[i * 3], -g.pos[i * 3 + 2], g.pos[i * 3 + 1])
      ),
      idx = [];
    for (let i = 0; i < g.idx.length; i += 3)
      if (!(weg[g.idx[i]] && weg[g.idx[i + 1]] && weg[g.idx[i + 2]])) idx.push(g.idx[i], g.idx[i + 1], g.idx[i + 2]);
    aus[k] = Object.assign({}, g, { idx: Uint32Array.from(idx) });
  }
  return aus;
}
// boards on a thing o that turn dark: .setz as Z.bretter, in the frame of o; .dunkel(k) from fresh (0) to smoked (1)
function dunkelnd(Z, o, n) {
  const A = Z.bretter(n, 'fein'),
    N = Z.bretter(n, 'rauch'),
    eigen = A.G.children.map(m => (m.material = m.material.clone())),
    von = eigen.map(m => m.color.clone()),
    zu = new THREE.Color(0.55, 0.44, 0.35);
  o.add(A.G, N.G);
  A.zahl(n);
  N.zahl(n);
  Z.d.frei = () => eigen.forEach(m => m.dispose());
  return {
    setz(...a) {
      A.setz(...a);
      N.setz(...a);
    },
    dunkel(k) {
      const hell = k < 1 || !Z.r; // (the workbench has no picture of the smoked oak)
      A.G.visible = hell;
      N.G.visible = !hell;
      eigen.forEach((m, i) => m.color.copy(von[i]).lerp(zu, k));
    },
  };
}
// the canister, the dish, what runs from one into the other
function salmiak(Z) {
  const K = FMBLOCK.kanister(),
    S = FMBLOCK.schale(),
    N = Z.neu();
  N.teil('strahl').stoff('glas');
  N.dreh(
    'z',
    [0, 0, 0],
    [
      [0.0065, 0],
      [0.0045, -0.3],
      [0.0035, -1],
    ],
    '#fff',
    { seg: 8 }
  );
  N.teil('kern').stoff('lack');
  N.dreh(
    'z',
    [0, 0, 0],
    [
      [0.0022, 0],
      [0.0014, -1],
    ],
    '#e6eef0',
    { seg: 6 }
  );
  const Q = N.fertig(),
    kanister = Z.dazu(gruppe()),
    schale = Z.dazu(gruppe()),
    wasser = Z.netz(S, 'wasser'),
    strahl = Z.dazu(gruppe());
  kanister.add(Z.netz(K, 'kanister'));
  schale.add(Z.netz(S, 'schale'), wasser);
  strahl.add(Z.netz(Q, 'strahl'), Z.netz(Q, 'kern'));
  const p = new THREE.Vector3(),
    // a place or a direction of the canister's own, in the scene
    von = (x, y, z, ort) => {
      p.set(x, z, -y).applyQuaternion(kanister.quaternion);
      if (ort) p.add(kanister.position);
      return [p.x, -p.z, p.y];
    };
  return {
    kanister,
    schale,
    // his right hand round the grip, the fingers away from him; the left one under its foot
    haelt(ich, unten) {
      ich.r = von(0, -0.038, 0.318, true);
      ich.rh = { art: 'greif', r: 0.012, f: von(1, 0, 0), n: von(0, 0, -1) };
      if (!unten) return;
      ich.l = von(0, -0.085, 0, true);
      ich.lh = { art: 'flach', r: AUF, n: [0.35, 0, 0.94], f: [0.3, -0.95, -0.1] };
    },
    // the canister at K0 = [x, y, z, kx, kipp, az], the dish at S0 with voll of its liquor; it runs while lauft > 0
    stelle(K0, S0, voll, lauft) {
      lage(kanister, ...K0);
      GGFKIT.setz(schale, ...S0);
      wasser.scale.y = max(0.05, voll);
      wasser.visible = voll > 0.02;
      strahl.visible = lauft > 0;
      if (lauft <= 0) return;
      p.set(0, 0.303, -0.082).applyQuaternion(kanister.quaternion).add(kanister.position); // the lip of its mouth
      strahl.position.copy(p);
      strahl.scale.set(lauft, max(0.01, p.y - S0[2] - 0.02), lauft);
    },
  };
}
const BIRKE = '#c2a070',
  RAND = '#a98556';
// ---------------------------------------------------------------- the big box ----------------------------------------------------------------
// Its insert comes in at the end (+x) over a small ramp, on wheels; in front the pane, the hatch for the dish with a ledge before it
const GN = 24,
  GX = -1.53, // its middle
  GK = FMBLOCK.KISTE(GN),
  GE = GX + GK.w / 2, // the open end
  GO = GK.z0 + GK.wand, // its floor
  GR = 0.5, // the ramp
  GL = 2.08, // the insert
  GG = 0.55, // its grip, over the wheels
  GH = [GO + 0.115 + 0.005, GK.d / 2]; // the hatch's hinge
const boden = x => (x < GE ? GO : x < GE + GR ? GO * (1 - (x - GE) / GR) : 0);
const G_REIN = [['fass', 0.5], ['schub', 5.6], ['los', 0.4]], // prettier-ignore
  G_TUER = [['geh', 0.5], ['zu', 1.9], ['spann', 1.6]], // prettier-ignore
  G_SCHALE = [['geh', 1.3], ['nimm', 0.9], ['heb', 0.8], ['giess', 2.4], ['ab', 0.9], ['los', 0.2]], // prettier-ignore
  G_KLAPPE = [['auf', 0.9], ['schieb', 1.7], ['zu', 0.9], ['riegel', 1.5], ['fort', 1.5]], // prettier-ignore
  G_LUFT = [['hin', 0.4], ['spann', 1.1], ['auf', 1.5], ['zurueck', 1], ['wart', 1.7]], // prettier-ignore
  G_RAUS = [['hin', 0.9], ['fass', 0.5], ['zieh', 3.4], ['schau', 1.4]]; // prettier-ignore
GGFSTAT.zeichne('grossekiste', {
  sperr: [[GX - GK.w / 2, GE - 0.02, -GK.d / 2, GK.d / 2]],
  bau(Z) {
    const { B, d } = Z,
      X = GK.w / 2,
      Y = GK.d / 2,
      t = GK.wand,
      z1 = GK.z0 + GK.h,
      K = FMBLOCK.kiste({ n: GN });
    // the box without the pins between the boards and without the wall and the handle at that end: these belong to the insert and the door
    const leer = ohne(
      K,
      (x, y, z) =>
        (z > 0.2 && z < 0.375 && (abs(y + Y - 0.12) < 0.007 || abs(y - Y + 0.14) < 0.007)) ||
        (x > X - t - 0.001 && z > GO - 0.001 && z < z1 + 0.001 && y > -Y + t - 0.001)
    );
    Z.dazu(Z.netz(leer), GX);
    Z.dazu(Z.netz(K, 'deckel'), GX, -Y - 0.008, z1);
    d.klappe = Z.dazu(Z.netz(K, 'klappe'), GX, GH[1], GH[0]);
    // its front with the pane, latches for the lid, two buttons at the hatch, the ledge, the ramp
    const N = Z.neu(),
      { quader, zyl, platte } = N,
      [f0, f1] = [Y - t, Y],
      [w0, w1, wx] = [0.3, 0.6, X - 0.13];
    N.teil('fest').stoff('matt');
    quader(-X, -0.2, f0, f1, GO, 0.203, BIRKE);
    quader(0.2, X, f0, f1, GO, 0.203, BIRKE);
    quader(-X, X, f0, f1, 0.203, w0, BIRKE);
    quader(-X, X, f0, f1, w1, z1, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? wx : -X, s > 0 ? X : -wx, f0, f1, w0, w1, BIRKE);
    for (const [a, e, u, v] of [[-wx - 0.02, wx + 0.02, w0 - 0.02, w0], [-wx - 0.02, wx + 0.02, w1, w1 + 0.02], [-wx - 0.02, -wx, w0, w1], [wx, wx + 0.02, w0, w1], [-0.012, 0.012, w0, w1]]) quader(a, e, f1, f1 + 0.008, u, v, RAND, { f: 0 }); // prettier-ignore
    N.stoff('glas');
    quader(-wx, wx, f1 - 0.008, f1 - 0.004, w0, w1, '#fff', { f: 0 });
    N.stoff('metall');
    for (const x of [-X * 0.62, X * 0.62]) {
      quader(x - 0.018, x + 0.018, f1, f1 + 0.012, z1 - 0.07, z1 - 0.02, '#b9bfc2');
      quader(x - 0.006, x + 0.006, f1 + 0.012, f1 + 0.022, z1 - 0.06, z1 + 0.022, '#9aa0a4');
    }
    N.stoff('matt');
    quader(-0.3, 0.3, f1, f1 + 0.31, GO - 0.016, GO, RAND, { f: 0.002, k: 1 });
    for (const x of [-0.24, 0.24]) quader(x - 0.02, x + 0.02, f1 + 0.24, f1 + 0.28, 0, GO - 0.016, '#6f5a3e', { f: 0.002, k: 1 }); // prettier-ignore
    platte(
      'y',
      [
        [X, GO - 0.001],
        [X + GR, 0.004],
        [X + GR, 0],
        [X + GR - 0.05, 0],
        [X, 0.06],
      ],
      -0.28,
      0.28,
      RAND
    );
    N.teil('knopf').stoff('lack');
    quader(-0.012, 0.012, 0.0, 0.012, -0.016, 0.052, '#6f5a3e', { f: 0.003, k: 1 });
    N.stoff('metall');
    zyl('y', [0, 0, 0], 0.005, 0.012, 0.015, '#c9cdcf', { seg: 8 });
    // the door at the end: it hangs at the back; closed it runs along +y, its outside looks to +x
    N.teil('tuer').stoff('matt');
    const b = GK.d - t - 0.004,
      hh = z1 - GO - 0.002;
    quader(0, t, 0, b, 0, hh, BIRKE);
    quader(t, t + 0.016, 0.05, 0.1, 0.03, hh - 0.03, RAND, { f: 0.002, k: 1 });
    quader(t, t + 0.016, b - 0.1, b - 0.05, 0.03, hh - 0.03, RAND, { f: 0.002, k: 1 });
    N.quader(-0.005, 0, 0.02, 0.026, 0.01, hh - 0.01, '#1e2022', { f: 0 });
    N.quader(-0.005, 0, b - 0.03, b - 0.024, 0.01, hh - 0.01, '#1e2022', { f: 0 });
    N.stoff('metall');
    N.rohr([[t, b - 0.16, hh * 0.55], [t + 0.034, b - 0.16, hh * 0.55], [t + 0.034, b - 0.16, hh * 0.82], [t, b - 0.16, hh * 0.82]], 0.006, '#9aa0a4', { seg: 8 }); // prettier-ignore
    for (const z of [0.09, hh - 0.09]) quader(t, t + 0.004, -0.004, 0.07, z - 0.02, z + 0.02, '#9aa0a4', { f: 0 });
    // its two toggles: the lever's zero is its pin on the box's front corner
    N.teil('hebel').stoff('metall');
    quader(-0.012, 0.0, 0.0, 0.006, -0.018, 0.018, '#b9bfc2', { f: 0 });
    N.rohr(
      [
        [0, 0.006, 0],
        [0.02, 0.014, 0],
        [0.075, 0.018, 0],
      ],
      0.006,
      '#9aa0a4',
      { seg: 6 }
    );
    // the insert: two bars with pins, six wheels, a grip at its end; its zero on the floor in its middle
    N.teil('einschub').stoff('matt');
    for (const y of [-0.17, 0.17]) {
      quader(-GL / 2, GL / 2, y - 0.015, y + 0.015, 0.128, 0.158, '#c9a877', { f: 0.002, k: 1 });
      for (let i = 0; i <= GN; i++)
        zyl('z', [(i - GN / 2) * GK.abstand, y, 0], 0.0055, 0.156, 0.26, '#d3b684', { seg: 6 });
    }
    for (const x of [-0.95, -0.36, 0.36, 0.95]) {
      quader(x - 0.02, x + 0.02, -0.185, 0.185, 0.1, 0.128, '#a98556', { f: 0.002, k: 1 });
      for (const y of [-0.12, 0.12]) {
        N.stoff('metall');
        quader(x - 0.013, x + 0.013, y - 0.02, y - 0.016, 0.03, 0.1, '#8f9599', { f: 0 });
        quader(x - 0.013, x + 0.013, y + 0.016, y + 0.02, 0.03, 0.1, '#8f9599', { f: 0 });
        N.stoff('matt');
        zyl('y', [x, 0, 0.036], 0.036, y - 0.013, y + 0.013, '#2b2d2f', { seg: 16, f: 0.003 });
      }
    }
    for (const y of [-0.17, 0.17]) quader(GL / 2 - 0.03, GL / 2, y - 0.015, y + 0.015, 0.158, GG - 0.004, '#c9a877', { f: 0.002, k: 1 }); // prettier-ignore
    N.stoff('lack');
    zyl('y', [GL / 2 - 0.015, 0, GG], 0.0145, -0.2, 0.2, '#2f5f63', { seg: 14 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q), GX);
    d.tuer = Z.dazu(Z.netz(Q, 'tuer'), GE, -Y + t + 0.002, GO + 0.001);
    d.hebel = [0.2, 0.48].map(z => Z.dazu(Z.netz(Q, 'hebel'), GE, Y, GO + z));
    d.knopf = [-0.245, 0.245].map(x => Z.dazu(Z.netz(Q, 'knopf'), GX + x, Y, 0.152));
    d.einschub = Z.dazu(Z.netz(Q, 'einschub'));
    d.V = dunkelnd(Z, d.einschub, GN);
    for (let j = 0; j < GN; j++) d.V.setz(j, (j - GN / 2 + 0.5) * GK.abstand, ((j * 7) % 5) * 0.003 - 0.006, 0.159 + B.b / 2000, 90, 90); // prettier-ignore
    d.salmiak = salmiak(Z);
    d.nebel = Z.fahne({ n: 26, farbe: '#eef2f0', mass: [0.13], leben: 2.6, g: -0.06, streu: 0.16, weit: 0.35, wachs: 1.3, deck: 0.03 }); // prettier-ignore
    Z.dazu(d.nebel.G);
    d.breit = B.b / 1000;
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      Y = GK.d / 2,
      I = ['einschub', 'tuer', 'schale', 'klappe', 'nacht', 'lueften', 'heraus'].indexOf(was),
      L = [G_REIN, G_TUER, G_SCHALE, G_KLAPPE, [['nacht', 1]], G_LUFT, G_RAUS][I],
      [ph, f] = phase(L, u * dauer(L)),
      wann = v => L.findIndex(q => q[0] === v),
      i = wann(ph),
      w = (v, a = 0, e = 1) => (ph === v ? teil(f, a, e) : i > wann(v) ? 1 : 0),
      ich = { x: 0.5, y: 0.1, az: 270, an: [GE, 0, 0.5] };
    // ---- the insert rolls over the ramp ----
    const WEIT = 2.62,
      weg = I === 0 ? WEIT * (1 - w('schub')) : I === 6 ? 1.12 * w('zieh') : 0,
      xi = GX + weg,
      [zv, zh] = [boden(xi - 0.95), boden(xi + 0.95)],
      kipp = Math.atan2(zh - zv, 1.9) / D2R,
      zi = (zv + zh) / 2,
      c = cos(kipp * D2R),
      s = sin(kipp * D2R),
      am = (x, y, z) => [xi + x * c - z * s, y, zi + x * s + z * c]; // a place on it
    lage(d.einschub, xi, 0, zi, 0, kipp);
    d.V.dunkel(I < 4 ? 0 : I === 4 ? min(0.999, teil(u, 0.04, 0.96)) : 1);
    const griff = am(GL / 2 - 0.015, 0, GG),
      fasst = () => {
        ich.l = [griff[0], -0.12, griff[2]];
        ich.r = [griff[0], 0.12, griff[2]];
        ich.lh = ich.rh = { art: 'greif', r: 0.0145, f: [-0.86, 0, 0.5], n: [-0.5, 0, -0.86] };
      };
    // ---- the door at its end, its toggles ----
    const auf = I === 0 ? 1 : I === 1 ? 1 - w('zu', 0.12, 0.95) : I < 5 ? 0 : I === 5 ? w('auf', 0.1, 1) : 1,
      a = 118 * auf * D2R,
      TB = GK.d - GK.wand - 0.004,
      th = [GE, -Y + GK.wand + 0.002],
      zu = I === 0 ? [0, 0] : I === 1 ? [w('spann', 0.12, 0.42), w('spann', 0.58, 0.88)] : I < 5 ? [1, 1] : I === 5 ? [1 - w('spann', 0.1, 0.42), 1 - w('spann', 0.55, 0.9)] : [0, 0], // prettier-ignore
      kante = (v, h, ab = 0) => [th[0] + v * sin(a) + ab * cos(a), th[1] + v * cos(a) - ab * sin(a), GO + h];
    d.tuer.rotation.y = -a;
    d.hebel.forEach((g, j) => (g.rotation.y = -mix(-0.35, 1.45, zu[j])));
    const amHebel = j => {
      const b = -mix(-0.35, 1.45, zu[j]);
      return [GE + 0.066 * cos(b) - 0.018 * sin(b), Y + 0.066 * sin(b) + 0.018 * cos(b), GO + [0.2, 0.48][j]];
    };
    // ---- the hatch, the dish, the canister ----
    const klappe = I < 3 ? 0 : I === 3 ? w('auf', 0.25, 1) * (1 - w('zu', 0.1, 0.9)) : 0,
      kw = 96 * klappe,
      rein = I < 3 ? 0 : I === 3 ? w('schieb', 0.12, 0.8) : 1,
      S0 = [GX, mix(Y + 0.165, 0.1, rein), GO + 0.001 + 0.006 * sin(PI * rein)],
      voll = I < 2 ? 0 : I === 2 ? w('giess', 0.16, 0.94) : 1,
      KA = [GX - 0.4, Y + 0.2, 0, 0, 0, 60], // it stands on the ground
      KG = [GX - 0.165, Y + 0.19, 0.27, -62, 0, 90], // over the dish
      KB = [GX - 0.4, Y + 0.2, 0.16, -8, 0, 75],
      hoch = I === 2 ? w('heb') * (1 - w('ab')) : 0,
      kippt = I === 2 ? w('giess', 0, 0.16) * (1 - w('giess', 0.9, 1)) : 0;
    let K0 = KA.map((v, j) => mix(v, KB[j], min(1, hoch * 1.0)));
    K0 = K0.map((v, j) => mix(v, KG[j], j < 3 || j === 5 ? hoch * hoch * (3 - 2 * hoch) : 0));
    K0[3] = mix(mix(0, -8, hoch), KG[3] + 10 * (voll - 0.5), kippt);
    d.klappe.rotation.x = kw * D2R;
    d.salmiak.stelle(K0, S0, voll, I === 2 ? w('giess', 0.12, 0.2) * (1 - w('giess', 0.88, 0.95)) : 0);
    const dreht = [0, 1].map(j => (I < 3 ? 1 : I === 3 ? w('riegel', j ? 0.5 : 0.08, j ? 0.85 : 0.4) : 1)); // (1: across the hatch)
    const los = I === 3 ? 1 - w('auf', 0, 0.2) : 1; // he turns them open first
    d.knopf.forEach((g, j) => (g.rotation.z = (j ? 1 : -1) * 1.571 * (I === 3 ? max(los, dreht[j]) : 1) * -1));
    // ---- what comes out of it the next day ----
    d.nebel.stelle(t, [GE + 0.1, 0, 0.45], [0.34, 0.03, 0.06], I === 5 ? w('auf', 0.1, 0.9) * (1 - 0.5 * w('wart')) : I === 6 ? 0.4 * (1 - teil(u, 0, 0.3)) : 0); // prettier-ignore
    // ---- he ----
    if (I === 0) {
      ich.x = min(2.68, max(griff[0] + 0.52, GE + 0.56));
      ich.y = 0;
      if (ph !== 'los') fasst();
      ich.an = [griff[0] - 0.8, 0, 0.45];
    } else if (I === 1) {
      ich.x = mix(GE + 0.56, GE + 0.62, w('geh'));
      ich.y = mix(0, 0.12, w('geh')) + 0.2 * w('zu', 0.3, 1);
      ich.az = 270 - 34 * w('geh') * (1 - w('zu', 0.2, 1)) - 14 * w('zu', 0.5, 1);
      if (ph === 'zu') {
        // (by its edge; for the last bit both hands push, no thumb is left in the gap)
        const e = [-sin(a), -cos(a), 0],
          m = [-cos(a), sin(a), 0];
        if (auf > 0.25) umKante(ich, 'l', kante(TB, 0.52, GK.wand / 2), e, m, GK.wand);
        else tippt(ich, 'l', kante(TB - 0.22, 0.5, GK.wand), m, [0, 0, 1]);
        if (f > 0.5) tippt(ich, 'r', kante(TB - 0.08, 0.5, GK.wand), m, [0, 0, 1]);
        ich.an = kante(TB, 0.52);
      }
    } else if (I === 2 || I === 3) {
      ich.x = GX - 0.12 + (I === 3 ? 0.14 * w('auf', 0, 0.7) : 0);
      ich.y = 0.98;
      ich.az = 180;
      ich.an = [GX, Y + 0.15, 0.12];
    }
    if (ph === 'spann') {
      const j = f < 0.5 ? 0 : 1;
      ich.r = amHebel(j);
      ich.rh = { art: 'greif', r: 0.008, f: [-0.5, -0.8, 0.2], n: [-0.8, 0.4, -0.3] };
      tippt(ich, 'l', kante(TB - 0.22, 0.5, GK.wand), [-1, 0, 0], [0, 0, 1]);
      ich.an = ich.r;
      ich.x = GE + 0.62;
      ich.y = 0.32;
      ich.az = 256;
    }
    if (I === 2) {
      if (ph === 'geh') {
        const g = Z.weg([[GE + 0.62, 0.32], [GE + 0.25, 0.92], [GX - 0.12, 0.98]], teil(f, 0, 1)); // prettier-ignore
        Object.assign(ich, { x: g.x, y: g.y, az: f > 0.08 && f < 0.86 ? undefined : f < 0.5 ? 300 : 180, an: [GX, Y, 0.2] }); // prettier-ignore
      } else {
        if (ph !== 'los') d.salmiak.haelt(ich, hoch > 0.3);
        if (hoch <= 0.3) {
          // (the left hand on the ledge before and after: he stays down)
          ich.l = [GX + 0.27, Y + 0.24, GO];
          ich.lh = { art: 'flach', r: AUF };
        }
        ich.an = hoch > 0.3 ? [GX, Y + 0.16, 0.12] : K0.slice(0, 3);
      }
    }
    if (I === 3) {
      const [c1, s1] = [cos(kw * D2R), sin(kw * D2R)],
        an = (x, z, ab) => [GX + x, Y - z * s1 + ab * c1, GH[0] + z * c1 + ab * s1]; // a place on the hatch: z below its hinge, ab off its inner face
      if (ph === 'auf' || ph === 'schieb' || (ph === 'zu' && f < 0.8)) {
        // (by its button, then by its lower edge, the fingers behind it)
        if (kw < 20) umKante(ich, 'l', an(0, -0.085, 0.038), [0, -c1, -s1], [0, -s1, c1], 0.021);
        else umKante(ich, 'l', an(0.1, -0.135, 0.006), [0, -s1, c1], [0, c1, s1], 0.012);
      }
      if (ph === 'auf') {
        if (f < 0.24) Object.assign(ich, { r: [GX - 0.245, Y + 0.022, 0.16], rh: { art: 'spitz', n: [0, -1, 0] } });
        else tippt(ich, 'r', [S0[0] - 0.05, S0[1] + 0.135, S0[2] + 0.03], [0, -1, 0], [0, 0, 1]);
      } else if (ph === 'schieb') {
        const zur = teil(f, 0.8, 1);
        tippt(
          ich,
          'r',
          [S0[0] - 0.03, mix(S0[1] + 0.13, Y + 0.14, zur), S0[2] + 0.03 + 0.05 * zur],
          [0, -1, 0],
          [0, 0, 1]
        );
      } else if (ph === 'zu') {
        tippt(ich, 'r', an(-0.1, -0.1, 0.012), [0, -c1, -s1], [0, -s1, c1]);
      } else if (ph === 'riegel') {
        const j = f < 0.46 ? 0 : 1;
        ich[j ? 'l' : 'r'] = [GX + (j ? 0.215 : -0.215), Y + 0.022, 0.156];
        ich[j ? 'lh' : 'rh'] = { art: 'greif', r: 0.008, n: [j ? -0.4 : 0.4, -0.9, 0], f: [j ? -0.7 : 0.7, -0.3, 0.6] };
        tippt(ich, j ? 'r' : 'l', [GX + (j ? -0.1 : 0.1), Y + 0.012, 0.15], [0, -1, 0], [0, 0, 1]);
      } else {
        const g = Z.weg([[GX + 0.02, 0.98], [GE + 0.15, 0.95], [GE + 0.75, 0.4]], teil(f, 0, 1)); // prettier-ignore
        Object.assign(ich, {
          x: g.x,
          y: g.y,
          az: f > 0.05 && f < 0.9 ? undefined : f < 0.5 ? 180 : 265,
          an: [GE, 0, 0.5],
        });
      }
    }
    if (I === 4) Object.assign(ich, { x: GE + 0.75, y: 0.4, az: 265 });
    if (I === 5) {
      const zur = w('zurueck');
      if (ph === 'hin') Object.assign(ich, { x: mix(GE + 0.75, GE + 0.62, w('hin')), y: mix(0.4, 0.32, w('hin')) });
      if (ph === 'auf') {
        umKante(ich, 'l', kante(TB, 0.52, GK.wand / 2), [-sin(a), -cos(a), 0], [-cos(a), sin(a), 0], GK.wand);
        ich.an = kante(TB, 0.52);
      }
      if (i >= wann('auf')) {
        ich.x = GE + 0.62 + 0.14 * w('auf') + 0.72 * zur;
        ich.y = 0.32 - 0.02 * zur;
        ich.az = 256 + 14 * zur;
        if (i > wann('auf')) ich.an = [GE, 0, 0.5];
      }
    }
    if (I === 6) {
      const hin = w('hin'),
        xs = max(griff[0] + 0.5, GE + 0.42);
      ich.x = ph === 'hin' ? mix(GE + 1.48, GE + 0.42, hin) : xs + 0.12 * w('schau');
      ich.y = mix(0.3, 0, hin) + 0.34 * w('schau');
      ich.az = 270 - 30 * w('schau');
      if (ph === 'fass' || ph === 'zieh') fasst();
      if (ph === 'schau') {
        // the palm over the edges of the boards
        const o = am(GL / 2 - 0.16 - 0.3 * teil(f, 0.35, 1), 0.06, 0.159 + d.breit);
        ich.r = [o[0], o[1] + 0.03, o[2]];
        ich.rh = { art: 'flach', r: AUF };
        ich.l = [griff[0], -0.06, griff[2]];
        ich.lh = { art: 'greif', r: 0.0145, f: [-0.86, 0, 0.5], n: [-0.5, 0, -0.86] };
      }
      ich.an = [griff[0] - 0.5, 0, 0.5];
    }
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'einschub') {
      const k = teil(u, 0.05, 0.92); // (the eye goes along with him)
      return [[mix(0.55, -0.55, k), 3, 1.95], [mix(1.3, -0.35, k), 0.05, 0.62], 46, 'lang'];
    }
    if (was === 'tuer') return [[-1.62, 2.0, 1.9], [-0.06, 0.12, 0.7], 41, 'tuer'];
    if (was === 'schale') return u < 0.17 ? [[-2.5, 2.75, 1.9], [-0.55, 0.35, 0.68], 42, 'vorn'] : [[-0.1, 1.42, 1.0], [-1.58, 0.52, 0.35], 42, 'schale']; // prettier-ignore
    if (was === 'klappe') return u < 0.75 ? [[-0.1, 1.42, 1.0], [-1.5, 0.45, 0.32], 38, 'schale'] : [[-2.5, 2.75, 1.9], [-0.55, 0.35, 0.68], 42, 'vorn']; // prettier-ignore
    if (was === 'nacht') return [[-1.0, 1.62, 0.92], [-1.42, 0.22, 0.42], 38, 'scheibe'];
    return [[1.05, 2.95, 1.9], [0.3, 0.1, 0.76], 41, 'luft'];
  },
});
// ---------------------------------------------------------------- wetted ----------------------------------------------------------------
// many boards that get wet and dry again, each half of each by itself: .setz as Z.bretter, .nass(i, half, k), then .fertig()
function feucht(Z, n) {
  const { B } = Z,
    q = Z.brett('fein').children[0],
    l = B.l / 1000,
    { g, wann } = zerlegt(q.geometry, x => (x < 0 ? 0 : 1), l, 9),
    grenze = wann.findIndex(w => w > 0),
    halb = [
      [0, grenze],
      [grenze, wann.length],
    ].map(([a, e]) => {
      const h = new THREE.BufferGeometry();
      for (const [k, v] of Object.entries(g.attributes)) h.setAttribute(k, new THREE.BufferAttribute(v.array.slice(a * 3 * v.itemSize, e * 3 * v.itemSize), v.itemSize)); // prettier-ignore
      h.computeBoundingSphere();
      return h;
    }),
    zu = new THREE.Color(0.7, 0.58, 0.46),
    c = new THREE.Color(),
    weiss = new THREE.Color(1, 1, 1),
    G = Z.dazu(gruppe()),
    // (the workbench knows no colour for one of many: there a second, darker set stands ready)
    mats = Z.r ? [q.material] : [q.material, q.material.clone()],
    V = halb.map(h => mats.map(m => GGFKIT.viele([[h, m]], n))),
    ort = [],
    e = new THREE.Euler(),
    k0 = new Float32Array(n * 2).fill(-1);
  let neu = false;
  if (!Z.r) mats[1].color.copy(zu);
  for (const P of V) for (const v of P) (G.add(v.G), v.zahl(n));
  if (!Z.r) Z.d.frei = () => mats[1].dispose();
  return {
    G,
    setz(i, x, y, z, az = 0, kx = 0, ky = 0) {
      ort[i] = [
        GGFKIT.ort(x, y, z).clone(),
        new THREE.Quaternion().setFromEuler(e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ')),
      ];
      for (const P of V) for (const v of P) v.setz(i, ...ort[i]);
    },
    nass(i, h, k) {
      if (k0[i * 2 + h] === k) return;
      k0[i * 2 + h] = k;
      neu = true;
      if (Z.r) V[h][0].G.children[0].setColorAt(i, c.copy(weiss).lerp(zu, k));
    },
    fertig() {
      if (!neu) return;
      neu = false;
      V.forEach((P, h) => {
        if (Z.r) return void (P[0].G.children[0].instanceColor.needsUpdate = true);
        const k = [0, 0];
        ort.forEach((o, i) => {
          const j = k0[i * 2 + h] > 0.5 ? 1 : 0;
          P[j].setz(k[j]++, ...o);
        });
        P.forEach((v, j) => v.zahl(k[j]));
      });
    },
  };
}
// a bottle with a trigger: its zero its neck, where the hand is; the nozzle looks to −y
function spruehflasche(Z) {
  const N = Z.neu();
  N.teil('f').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0, -0.225], [0.036, -0.225], [0.04, -0.218], [0.04, -0.1], [0.036, -0.075], [0.02, -0.045], [0.0145, -0.035], [0.0145, 0.012]], '#e6ecec', { seg: 20 }); // prettier-ignore
  N.dreh(
    'z',
    [0, 0, 0],
    [
      [0.0405, -0.2],
      [0.0405, -0.12],
    ],
    '#2f5d7c',
    { seg: 20 }
  );
  N.stoff('matt');
  N.zyl('z', [0, 0, 0], 0.018, -0.03, -0.004, '#1f4964', { seg: 14 });
  N.platte('x', [[-0.062, 0.018], [-0.062, 0.036], [-0.03, 0.044], [0.03, 0.044], [0.042, 0.026], [0.03, 0.006], [-0.02, 0.006]], -0.0125, 0.0125, '#1f4964'); // prettier-ignore
  N.zyl('y', [0, 0, 0.027], 0.0085, -0.074, -0.06, '#e9e3d6', { seg: 10 });
  N.teil('hebel').stoff('matt');
  N.platte('x', [[-0.004, 0.006], [0.006, 0.006], [0.002, -0.022], [-0.012, -0.046], [-0.018, -0.044], [-0.008, -0.02]], -0.006, 0.006, '#e9e3d6'); // prettier-ignore
  const Q = N.fertig(),
    g = Z.dazu(gruppe()),
    h = Z.netz(Q, 'hebel');
  GGFKIT.setz(h, 0, -0.034, 0.008);
  g.add(Z.netz(Q, 'f'), h);
  return { g, h };
}
const SP = { w: 1.15, d: 0.6, h: 1.75 },
  SB = Array.from({ length: 12 }, (_, i) => 0.2 + (i * (SP.h - 0.32)) / 11 + 0.0006),
  SH = [-0.98, 0.42, 0.6], // the stool with the bottle
  S_OBEN = [1.62, 1.32, 1.02, 0.72, 0.4], // so high he goes along it, one after the other
  S_UNTEN = [0.3, 0.68, 1.06, 1.42],
  S_HIN = [['nimm', 0.7], ['probe', 0.9], ['geh', 1.4]]; // prettier-ignore
GGFSTAT.zeichne('spruehen', {
  sperr: [
    [-0.575, 0.575, -0.3, 0.3],
    [SH[0] - 0.16, SH[0] + 0.16, SH[1] - 0.16, SH[1] + 0.16],
  ],
  bau(Z) {
    const { B, d } = Z,
      h = B.h / 1000;
    Z.dazu(Z.masch(S => MODMOEBEL.trockenregal(S, { boeden: 12 }, SP), q => q.name !== 'Bretter')); // prettier-ignore
    d.platz = [];
    for (let i = 0; i < 12; i++) for (const v of [1, -1]) if ((i * 2 + (v > 0 ? 1 : 0)) % 9 !== 7) d.platz.push([i, v]);
    d.F = feucht(Z, d.platz.length);
    d.platz.forEach(([i, v], j) => d.F.setz(j, v * 0.265 + ((i * 7) % 3) * 0.004 - 0.004, ((i * 5) % 4) * 0.005 - 0.008, SB[i] + h / 2, ((i * 3 + v) % 3) * 0.6 - 0.6)); // prettier-ignore
    d.fl = spruehflasche(Z);
    // a stool, on it a jug of water
    const N = Z.neu();
    N.teil('fest').stoff('matt');
    N.quader(SH[0] - 0.16, SH[0] + 0.16, SH[1] - 0.16, SH[1] + 0.16, SH[2] - 0.03, SH[2], '#c39a68', {
      f: 0.004,
      k: 1,
    });
    for (const x of [-0.125, 0.125]) for (const y of [-0.125, 0.125]) N.quader(SH[0] + x - 0.016, SH[0] + x + 0.016, SH[1] + y - 0.016, SH[1] + y + 0.016, 0, SH[2] - 0.03, '#a9824f', { f: 0.002, k: 1 }); // prettier-ignore
    for (const x of [-0.125, 0.125]) N.quader(SH[0] + x - 0.01, SH[0] + x + 0.01, SH[1] - 0.11, SH[1] + 0.11, 0.2, 0.235, '#a9824f', { f: 0 }); // prettier-ignore
    N.stoff('lack');
    N.dreh('z', [SH[0] + 0.07, SH[1] - 0.07, SH[2]], [[0, 0], [0.052, 0], [0.058, 0.13], [0.061, 0.135], [0.055, 0.135], [0.052, 0.09], [0, 0.09]], '#dfe5e2', { seg: 20 }); // prettier-ignore
    Z.dazu(Z.netz(N.fertig()));
    // fine drops, and what hangs in the air of them
    d.nebel = Z.fahne({ n: 210, farbe: '#f6fafc', mass: [0.0028, 0.0028, 0.0028], leben: 0.42, g: 0.9, streu: 0.6, weit: 0.006, deck: 0.5 }); // prettier-ignore
    d.tau = Z.fahne({ n: 22, farbe: '#f4f8fa', mass: [0.02], leben: 0.55, g: 0.3, streu: 0.42, weit: 0.02, wachs: 2.4, deck: 0.05 }); // prettier-ignore
    Z.dazu(d.nebel.G);
    Z.dazu(d.tau.G);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      I = ['flasche', 'oben', 'unten', 'trocken'].indexOf(was),
      ich = { x: 0.3, y: 0.98, az: 180, an: [0, 0.2, 1] },
      // along the levels: at k the hand is over the level H[floor(k)], going from one end to the other and back
      zug = (H, k) => {
        const j = min(H.length - 1, Math.floor(k)),
          f = min(1, k - j),
          g = teil(f, 0.02, 0.88),
          r = teil(f, 0.84, 1),
          s = j % 2 ? 1 : -1;
        return [s * -0.42 + s * 0.84 * g, mix(H[j], H[min(H.length - 1, j + 1)], r), j, g];
      },
      // when he comes past a place at x on the level z
      wann = (H, x, z) => {
        let j = 0;
        H.forEach((v, i) => abs(v - z) < abs(H[j] - z) && (j = i));
        const s = j % 2 ? 1 : -1;
        return j + 0.02 + 0.86 * clamp((x * s + 0.42) / 0.84, 0, 1) * 0.92 + 0.05;
      };
    const kO = I < 1 ? -1 : I === 1 ? (u / 0.985) * S_OBEN.length : 99,
      kU = I < 2 ? -1 : I === 2 ? clamp((u - 0.07) / 0.9, 0, 1) * S_UNTEN.length - (u < 0.07 ? 1 : 0) : 99,
      tr = I === 3 ? u : 0;
    d.platz.forEach(([i, v], j) => {
      for (const h of [0, 1]) {
        const x = v * 0.265 + (h ? 0.1 : -0.1),
          a = teil(kO, wann(S_OBEN, x, SB[i] + 0.06), wann(S_OBEN, x, SB[i] + 0.06) + 0.3),
          b = teil(kU, wann(S_UNTEN, x, SB[i] - 0.02), wann(S_UNTEN, x, SB[i] - 0.02) + 0.3),
          e = (((i * 5 + v * 3 + h * 2) % 7) + 7) % 7; // (they do not dry all at once)
        d.F.nass(j, h, (0.62 * a + 0.38 * b) * (1 - teil(tr, 0.12 + e * 0.05, 0.55 + e * 0.05)));
      }
    });
    d.F.fertig();
    // ---- the bottle and the hand on its neck: [x, y, z], how far the nozzle looks down ----
    const AB = [SH[0] - 0.06, SH[1] + 0.03, SH[2] + 0.226];
    let fl = AB,
      neig = 0,
      druck = 0,
      hand = false,
      az = 0;
    const puls = k => max(0, sin(k * 2 * PI)) ** 0.6; // he pulls the trigger again and again
    if (I === 0) {
      const [ph, f] = phase(S_HIN, u * dauer(S_HIN)),
        VOR = [SH[0] + 0.16, 0.62, 1.08],
        [x0, z0] = zug(S_OBEN, 0),
        ziel = [x0, 0.6, z0 + 0.05];
      if (ph === 'nimm') {
        const w = teil(f, 0.55, 1);
        fl = AB.map((v, i) => mix(v, VOR[i], w));
        hand = f > 0.05;
        ich.x = SH[0] + 0.24;
      } else if (ph === 'probe') {
        fl = VOR;
        hand = true;
        druck = f > 0.2 && f < 0.85 ? puls((f - 0.2) * 3.2) : 0;
        ich.x = SH[0] + 0.24;
      } else {
        const w = teil(f, 0, 1),
          g = Z.weg([[SH[0] + 0.24, 1.02], [-0.3, 1.1], [0.3, 1.0]], w); // prettier-ignore
        Object.assign(ich, { x: g.x, y: g.y, az: 180 - 62 * sin(PI * clamp(w * 1.1, 0, 1)) });
        fl = VOR.map((v, i) => mix(v, ziel[i], w));
        if (w < 1) fl = [mix(g.x - 0.08, ziel[0], teil(w, 0.6, 1)), mix(g.y - 0.38, ziel[1], w), mix(VOR[2], ziel[2], teil(w, 0.4, 1))]; // prettier-ignore
        hand = true;
        neig = 8 * w;
      }
      if (ph !== 'geh') ich.y = 1.02;
      ich.an = ph === 'nimm' ? fl : [fl[0], 0, fl[2] - 0.1];
    } else if (I === 1) {
      const [x, z] = zug(S_OBEN, kO);
      fl = [x, 0.6, z + 0.05];
      neig = mix(18, 8, teil(z, 0.4, 1.2));
      hand = true;
      druck = u < 0.98 ? 0.35 + 0.65 * puls(t * 2.6) : 0;
      ich.x = 0.06 + x * 0.62;
      ich.y = 1.0;
      ich.an = [x, 0.1, z];
    } else if (I === 2) {
      const [x, z] = zug(S_UNTEN, max(0, kU)),
        w = teil(u, 0, 0.07),
        [xe, ze] = zug(S_OBEN, S_OBEN.length);
      fl = [mix(xe, x, w), 0.6, mix(ze + 0.05, z - 0.09, w)];
      neig = mix(18, -30, w);
      hand = true;
      druck = u > 0.07 && u < 0.97 ? 0.35 + 0.65 * puls(t * 2.6) : 0;
      ich.x = 0.06 + fl[0] * 0.62;
      ich.y = 1.02;
      ich.an = [fl[0], 0.1, fl[2] + 0.08];
    } else {
      // he puts the bottle back and goes
      const [x, z] = zug(S_UNTEN, S_UNTEN.length),
        w = teil(u, 0, 0.2),
        g = Z.weg([[0.06 + x * 0.62, 1.02], [SH[0] + 0.2, 1.06]], w), // prettier-ignore
        v = teil(u, 0.14, 0.27),
        q = teil(w, 0, 0.35), // (first drawn to himself)
        von = [mix(x, g.x - 0.12, q), mix(0.6, g.y - 0.4, q), mix(z - 0.09, 1.05, w)];
      Object.assign(ich, { x: g.x, y: g.y, az: w > 0.03 && w < 0.9 ? 262 : 180, an: AB });
      fl = von.map((e, i) => mix(e, AB[i], v));
      neig = -30 * (1 - w);
      hand = u < 0.29;
      if (u > 0.32) {
        const k = teil(u, 0.32, 0.5);
        Object.assign(ich, { x: mix(SH[0] + 0.2, -2.2, k), y: mix(1.06, 1.5, k), az: k < 0.98 ? 292 : 250, an: [-2.6, 1.6, 1.4] }); // prettier-ignore
      }
    }
    lage(d.fl.g, ...fl, neig, 0, az);
    d.fl.h.rotation.x = 0.28 * druck;
    if (hand) {
      const e = neig * D2R;
      ich.r = [fl[0] - 0.002, fl[1] + 0.004, fl[2] - 0.012];
      ich.rh = { art: 'greif', r: 0.016, n: [1, 0, 0], f: [0, -cos(e - 0.25), -sin(e - 0.25) * -1 - 0.12] };
    }
    const c = cos(neig * D2R),
      s = sin(neig * D2R),
      duese = [fl[0], fl[1] - 0.076 * c - 0.027 * s, fl[2] - 0.076 * s + 0.027 * c];
    d.nebel.stelle(t, duese, [0, -1.15 * c, -1.15 * s], druck);
    d.tau.stelle(t, duese, [0, -0.95 * c, -0.95 * s], druck > 0.3 ? 1 : 0);
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'flasche') return [[1.35, 2.55, 1.75], [-0.35, 0.45, 1.0], 43, 'vorn'];
    if (was === 'oben') return [[2.35, 1.32, 1.72], [-0.02, 0.42, 1.02], 42, 'seite'];
    if (was === 'unten') return [[2.2, 1.4, 1.12], [-0.02, 0.45, 0.82], 43, 'tief'];
    return [[1.0, 2.3, 1.75], [-0.05, 0.1, 0.92], 42, 'trocken'];
  },
});
// the trolley full of boards on their long edges: a group, its zero on the floor in its middle; setz(j, x, y, z, az, kx) puts board j of n
const W_REIHE = (n, ohne = 4) => {
  const L = [];
  for (let k = 4; k >= 0; k--)
    for (let i = 0; i < 8; i++) if ((k * 5 + i * 3) % 11 !== ohne && (k * 3 + i) % 5 !== 2) L.push([k, i]);
  return L.slice(0, n);
};
function wagenVoll(Z, V, L) {
  const g = Z.dazu(gruppe());
  g.add(Z.netz(FZELLE.wagen({ n: 0 })));
  L.forEach(([k, i], j) => V.setz(j, -0.49 + i * 0.14, 0, 0.13 + k * 0.345 + 0.033 + Z.B.b / 2000, 90, 90));
  if (V.G) g.add(V.G);
  return g;
}
// both hands on a rail along x at z, he pushes away from himself
const schiebt = (ich, x, y, z, r = 0.0125) => {
  ich.l = [x + 0.2, y, z];
  ich.r = [x - 0.2, y, z];
  ich.lh = ich.rh = { art: 'greif', r, f: [0, -0.88, 0.47], n: [0, -0.47, -0.88] };
};
// ---------------------------------------------------------------- mist under a hood ----------------------------------------------------------------
const NB = { x: 0.78, y: 0.47, z: 2.04 }, // the hood: half its width, half its depth, its height
  NV = [0.82, 0.505, 1.2], // the valve
  N_ZU = [['geh', 0.5], ['fass', 0.35], ['zieh', 2.6], ['los', 0.35]], // prettier-ignore
  N_AUF = [['ventil', 1.2], ['geh', 0.45], ['fass', 0.3], ['zieh', 2.2], ['los', 0.35]]; // prettier-ignore
GGFSTAT.zeichne('nebel', {
  sperr: [[-NB.x, NB.x, -NB.y, NB.y]],
  bau(Z) {
    const { d } = Z,
      N = Z.neu(),
      { quader, zyl, rohr } = N,
      alu = '#b9bec1';
    N.teil('fest').stoff('metall');
    for (const x of [-NB.x, NB.x]) {
      for (const y of [-NB.y, NB.y])
        quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0, NB.z, alu, { f: 0.002, k: 1 });
      for (const z of [0.04, NB.z - 0.018]) quader(x - 0.014, x + 0.014, -NB.y + 0.018, NB.y - 0.018, z - 0.014, z + 0.014, alu, { f: 0 }); // prettier-ignore
    }
    for (const y of [-NB.y, NB.y]) quader(-NB.x, NB.x, y - 0.014, y + 0.014, NB.z - 0.032, NB.z - 0.004, alu, { f: 0 });
    quader(-NB.x, NB.x, -NB.y - 0.014, -NB.y + 0.014, 0.026, 0.054, alu, { f: 0 });
    // the rail of the curtain
    zyl('x', [0, NB.y + 0.045, NB.z - 0.04], 0.008, -NB.x, NB.x, '#8f9599', { seg: 8 });
    for (const x of [-NB.x, NB.x])
      quader(x - 0.008, x + 0.008, NB.y, NB.y + 0.05, NB.z - 0.05, NB.z - 0.03, '#8f9599', { f: 0 });
    // clear sheets: back, both ends, roof
    N.stoff('glas');
    quader(-NB.x, NB.x, -NB.y - 0.001, -NB.y, 0.04, NB.z, '#fff', { f: 0 });
    for (const x of [-NB.x, NB.x]) quader(x, x + 0.001, -NB.y, NB.y, 0.04, NB.z, '#fff', { f: 0 });
    quader(-NB.x, NB.x, -NB.y, NB.y, NB.z, NB.z + 0.001, '#fff', { f: 0 });
    // two pipes with nozzles under the roof, down the post to the valve, a hose to pump and tank – these stand outside
    N.stoff('metall');
    for (const y of [-0.2, 0.2]) {
      zyl('x', [0, y, NB.z - 0.06], 0.008, -0.62, NB.x - 0.03, '#a4aaad', { seg: 10 });
      for (let i = 0; i < 5; i++)
        zyl('z', [-0.52 + i * 0.26, y, 0], 0.006, NB.z - 0.085, NB.z - 0.066, '#c9cdcf', { seg: 8 });
    }
    rohr([[NB.x - 0.03, -0.2, NB.z - 0.06], [NB.x - 0.03, 0.2, NB.z - 0.06], [NB.x - 0.03, NB.y + 0.0, NB.z - 0.06], [NV[0], NV[1], NB.z - 0.1], [...NV]], 0.008, '#a4aaad', { seg: 10 }); // prettier-ignore
    zyl('z', [NV[0], NV[1], 0], 0.016, NV[2] - 0.03, NV[2] + 0.03, '#b08d3e', { seg: 14 });
    N.stoff('matt');
    rohr(FNETZ.linie([[NV[0], NV[1], NV[2] - 0.03], [NV[0] + 0.01, NV[1] + 0.01, 0.8], [NV[0] + 0.06, NV[1] - 0.02, 0.35], [1.12, 0.32, 0.12], [1.18, 0.12, 0.2]], 4), 0.009, '#23282b', { seg: 8 }); // prettier-ignore
    quader(1.06, 1.3, -0.12, 0.12, 0.02, 0.3, '#3a4145', { f: 0.012 });
    N.stoff('lack');
    quader(1.09, 1.27, 0.121, 0.123, 0.16, 0.24, '#c0692a', { f: 0 });
    quader(1.02, 1.34, -0.5, -0.18, 0, 0.36, '#dfe5e2', { f: 0.02 });
    zyl('z', [1.18, -0.34, 0], 0.045, 0.36, 0.385, '#2f5d7c', { seg: 18 });
    N.stoff('matt');
    rohr(
      [
        [1.18, -0.3, 0.37],
        [1.18, -0.24, 0.42],
        [1.18, -0.14, 0.4],
        [1.18, -0.08, 0.3],
      ],
      0.008,
      '#23282b',
      { seg: 8 }
    );
    N.teil('hahn').stoff('lack');
    quader(-0.009, 0.009, 0.014, 0.021, -0.012, 0.012, '#b3261e', { f: 0 });
    quader(-0.0075, 0.0075, 0.017, 0.022, 0, 0.095, '#b3261e', { f: 0 });
    // the curtain: one metre broad from its fixed end, its bar with a grip
    N.teil('folie').stoff('glas');
    for (let i = 0; i < 6; i++) N.platte('z', [[i / 6, 0], [(i + 0.5) / 6, 0.022], [(i + 1) / 6, 0], [(i + 1) / 6, 0.001], [(i + 0.5) / 6, 0.023], [i / 6, 0.001]], 0.05, NB.z - 0.05, '#fff'); // prettier-ignore
    N.teil('stab').stoff('lack');
    zyl('z', [0, 0, 0], 0.012, 0.06, NB.z - 0.05, '#2f5f63', { seg: 12 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.hahn = Z.dazu(Z.netz(Q, 'hahn'), ...NV);
    d.folie = Z.dazu(Z.netz(Q, 'folie'), -NB.x + 0.02, NB.y + 0.045, 0);
    d.stab = Z.dazu(Z.netz(Q, 'stab'), 0, NB.y + 0.045, 0);
    d.L = W_REIHE(20);
    d.F = feucht(Z, d.L.length);
    d.wagen = wagenVoll(Z, d.F, d.L);
    d.regen = Z.fahne({ n: 260, farbe: '#f6fafc', mass: [0.0032, 0.0032, 0.0032], leben: 2.3, g: 0.34, streu: 0.13, weit: 0.95, deck: 0.45 }); // prettier-ignore
    d.dunst = Z.fahne({ n: 20, farbe: '#f4f8fa', mass: [0.2], leben: 3.4, g: 0.02, streu: 0.12, weit: 0.8, wachs: 0.9, deck: 0.035 }); // prettier-ignore
    Z.dazu(d.regen.G);
    Z.dazu(d.dunst.G);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      I = ['schieben', 'vorhang', 'ventil', 'nebel', 'zu', 'trocken'].indexOf(was),
      ich = { x: 0, y: 1.0, az: 180, an: [0, 0, 1.1] };
    // ---- the trolley rolls under it ----
    const WEIT = 1.1,
      yw = I ? 0 : WEIT * (1 - teil(u, 0.1, 0.88));
    GGFKIT.setz(d.wagen, 0, yw, 0);
    // ---- the curtain, its bar at xs ----
    const XA = -0.66,
      XE = 0.72;
    let xs = I < 1 ? XA : XE;
    const P = I === 1 ? phase(N_ZU, u * dauer(N_ZU)) : I === 4 ? phase(N_AUF, u * dauer(N_AUF)) : ['', 0];
    if (I === 1) xs = mix(XA, XE, P[0] === 'zieh' ? teil(P[1], 0, 1) : P[0] === 'los' ? 1 : 0);
    if (I === 4) xs = mix(XE, XA, P[0] === 'zieh' ? teil(P[1], 0, 1) : P[0] === 'los' ? 1 : 0);
    if (I === 5) xs = XA;
    d.folie.scale.x = xs + NB.x - 0.02;
    d.stab.position.x = xs;
    // ---- the valve: across: shut, along the pipe: open ----
    const offen =
      I < 2
        ? 0
        : I === 2
          ? teil(u, 0.55, 0.78)
          : I === 3
            ? 1
            : I === 4
              ? 1 - (P[0] === 'ventil' ? teil(P[1], 0.35, 0.85) : 1)
              : 0;
    d.hahn.rotation.z = -PI * 0.5 * (1 - offen);
    // ---- mist, and what it does to the wood ----
    const da =
      I === 2 ? 0.5 * teil(u, 0.62, 1) : I === 3 ? 0.5 + 0.5 * teil(u, 0, 0.25) : I === 4 ? 1 - teil(u, 0.12, 0.5) : 0;
    d.regen.stelle(I === 3 ? t + 2 : I === 4 ? t + 9 : t, [0, 0, NB.z - 0.1], [0, 0, -0.34], da);
    d.dunst.stelle(I === 3 ? t + 2 : I === 4 ? t + 9 : t, [0, 0, 1.15], [0, 0, -0.06], I === 2 ? 0 : da);
    d.L.forEach(([k, i], j) => {
      const a = 0.1 + (4 - k) * 0.13 + ((i * 3) % 4) * 0.015,
        e = ((i * 5 + k * 3) % 7) * 0.045;
      for (const h of [0, 1]) d.F.nass(j, h, I < 3 ? 0 : I === 3 ? teil(u, a + h * 0.02, a + 0.3 + h * 0.02) : I === 4 ? 1 : 1 - teil(u, 0.1 + e, 0.62 + e)); // prettier-ignore
    });
    d.F.fertig();
    // ---- he ----
    const amStab = links => {
      const z = 1.22;
      ich[links ? 'l' : 'r'] = [xs, NB.y + 0.05, z];
      ich[links ? 'lh' : 'rh'] = { art: 'greif', r: 0.012, n: [links ? -1 : 1, 0, 0], f: [0, -1, 0.12] };
    };
    if (I === 0) {
      ich.y = yw + 0.33 + 0.42;
      if (u < 0.92) schiebt(ich, 0, yw + 0.3, 0.13 + 3 * 0.345);
      ich.an = [0, yw, 1.25];
    } else if (I === 1) {
      const [ph, f] = P,
        vor = teil(f, 0, 1);
      ich.x = ph === 'geh' ? mix(0, XA + 0.12, vor) : xs + 0.12 * (1 - 2 * (xs - XA) / (XE - XA)) * 1; // prettier-ignore
      ich.y = ph === 'geh' ? mix(0.75, 0.93, vor) : 0.93;
      ich.az = 180 - (ph === 'zieh' ? 30 * sin(PI * clamp(f, 0, 1)) : 0);
      if (ph === 'fass' || ph === 'zieh') amStab(false);
      ich.an = [xs, NB.y, 1.25];
    } else if (I === 2) {
      const w = teil(u, 0, 0.3);
      ich.x = mix(XE - 0.12, 0.84, w);
      ich.y = mix(0.93, 1.02, w);
      if (u > 0.3 && u < 0.88) {
        ich.r = [NV[0] - 0.05 * (1 - offen), NV[1] + 0.024, NV[2] + 0.055 * offen + 0.005];
        ich.rh = { art: 'kante', r: 0.006, n: [0.75 - 0.2 * offen, -0.65, 0], f: [-0.1, -0.35, 0.92] };
      }
      ich.an = u < 0.8 ? NV : [0.2, 0, 1.4];
    } else if (I === 3) {
      Object.assign(ich, { x: 0.84 - 0.24 * teil(u, 0.02, 0.2), y: 1.02 + 0.1 * teil(u, 0.02, 0.2), an: [0, 0, 1.5 - 0.5 * u] }); // prettier-ignore
    } else if (I === 4) {
      const [ph, f] = P;
      if (ph === 'ventil') {
        const w = teil(f, 0, 0.3);
        ich.x = mix(0.6, 0.84, w);
        ich.y = mix(1.12, 1.02, w);
        if (f > 0.12 && f < 0.95) {
          ich.r = [NV[0] - 0.05 * (1 - offen), NV[1] + 0.024, NV[2] + 0.055 * offen + 0.005];
          ich.rh = { art: 'kante', r: 0.006, n: [0.75 - 0.2 * offen, -0.65, 0], f: [-0.1, -0.35, 0.92] };
        }
        ich.an = NV;
      } else {
        ich.x = ph === 'geh' ? mix(0.84, XE - 0.1, teil(f, 0, 1)) : xs - 0.1 * (1 - 2 * (XE - xs) / (XE - XA)); // prettier-ignore
        ich.y = 0.95;
        ich.az = 180 + (ph === 'zieh' ? 30 * sin(PI * f) : 0);
        if (ph === 'fass' || ph === 'zieh') amStab(true);
        ich.an = [xs, NB.y, 1.25];
      }
    } else {
      const k = teil(u, 0.03, 0.26),
        g = Z.weg([[XA + 0.1, 0.95], [-1.0, 1.25], [-2.3, 1.5]], k); // prettier-ignore
      Object.assign(ich, { x: g.x, y: g.y, az: k > 0.02 && k < 0.98 ? undefined : k < 0.5 ? 180 : 250, an: k < 0.5 ? [0, 0, 1.1] : [-2.7, 1.6, 1.4] }); // prettier-ignore
    }
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'schieben') return [[2.35, 2.35, 1.85], [0.02, 0.6, 1.02], 45, 'schieben'];
    if (was === 'vorhang') return [[1.85, 2.45, 1.8], [0.05, 0.35, 1.08], 44, 'vorhang'];
    if (was === 'ventil' || (was === 'zu' && u < 0.24)) return [[1.95, 1.75, 1.6], [0.55, 0.42, 1.18], 38, 'ventil'];
    if (was === 'nebel') return [[-1.75, 2.35, 1.7], [0.12, 0.3, 1.05], 43, 'nebel'];
    if (was === 'zu') return [[1.85, 2.45, 1.8], [0.05, 0.35, 1.08], 44, 'vorhang'];
    return [[1.3, 2.5, 1.65], [-0.05, 0.05, 1.0], 42, 'trocken'];
  },
});
// ---------------------------------------------------------------- the tight cabinet ----------------------------------------------------------------
// The whole trolley goes in, its end with the grip towards him; the door hangs at his right, a pane in it, behind the pane a small fan
const CB = { x: 0.47, y0: -1.02, y1: 0.45, z: 2.06, t: 0.022, b: 0.02 }, // inside half as wide, from, to, high; walls, floor
  CT = { b: 0.96, h: 1.96, d: 0.036 }, // the door
  CW = -0.28, // the trolley's middle when it is in
  CH = [0.96, 1.5], // its two levers
  CK = [CB.x + 0.075, CB.y1 + 0.03, 1.24], // the switch
  C_WAGEN = [['fass', 0.35], ['schub', 3.9], ['los', 0.55]], // prettier-ignore
  C_SCHALE = [['hin', 0.75], ['stell', 1.25], ['nimm', 0.75], ['heb', 1.15], ['giess', 2.1], ['ab', 1.1], ['schieb', 1.3], ['los', 0.3]], // prettier-ignore
  C_TUER = [['geh', 0.9], ['zu', 2.4], ['h0', 1], ['h1', 1]], // prettier-ignore
  C_LUFT = [['h1', 0.95], ['h0', 0.95], ['auf', 2], ['zurueck', 0.9], ['wart', 1.2]], // prettier-ignore
  C_RAUS = [['hin', 1.1], ['fass', 0.35], ['zieh', 2.6], ['schau', 1.2]]; // prettier-ignore
const cBoden = y => CB.b * clamp((CB.y1 + 0.42 - y) / 0.12, 0, 1);
GGFSTAT.zeichne('schrank', {
  sperr: [[-CB.x - 0.1, CB.x + 0.1, CB.y0, CB.y1 + 0.02]],
  bau(Z) {
    const { d } = Z,
      N = Z.neu(),
      { quader, zyl, rohr } = N,
      { x, y0, y1, z, t, b } = CB,
      X = x + 0.1; // the frame of the door stands out at both sides
    N.teil('fest').stoff('matt');
    quader(-x - t, x + t, y0 - t, y1, 0, b, '#8b7350', { f: 0 });
    N.platte(
      'x',
      [
        [y1, 0],
        [y1, b],
        [y1 + 0.3, b],
        [y1 + 0.42, 0.002],
        [y1 + 0.42, 0],
      ],
      -x,
      x,
      '#8b7350'
    );
    quader(-x - t, x + t, y0 - t, y0, b, z, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? x : -x - t, s > 0 ? x + t : -x, y0, y1, b, z, BIRKE);
    quader(-x - t, x + t, y0 - t, y1, z, z + t, BIRKE);
    for (const s of [-1, 1]) quader(s > 0 ? x - 0.02 : -X, s > 0 ? X : -x + 0.02, y1 - 0.03, y1, 0, z + t, '#b3946a');
    quader(-x, x, y1 - 0.03, y1, b + CT.h - 0.03, z + t, '#b3946a');
    N.stoff('metall');
    for (const s of [-1, 1]) for (const y of [y0 - t, y1 - 0.06]) quader(s > 0 ? x + t : -x - t - 0.003, s > 0 ? x + t + 0.003 : -x - t, y, y + 0.03, 0.01, z + t, '#9aa0a4', { f: 0 }); // prettier-ignore
    // keepers for the levers, the switch box with its cable
    for (const h of CH) quader(x + 0.028, x + 0.062, y1, y1 + 0.02, h - 0.02, h + 0.02, '#9aa0a4', { f: 0.001, k: 1 });
    N.stoff('lack');
    quader(CK[0] - 0.03, CK[0] + 0.03, y1 - 0.0, CK[1] - 0.004, CK[2] - 0.05, CK[2] + 0.05, '#dfe2e0', {
      f: 0.004,
      k: 1,
    });
    zyl('y', [CK[0], 0, CK[2] - 0.022], 0.0095, CK[1] - 0.004, CK[1] + 0.002, '#b3261e', { seg: 14 });
    N.stoff('matt');
    rohr([[CK[0], y1 + 0.01, CK[2] + 0.05], [CK[0], y1 + 0.012, z - 0.1], [CK[0] - 0.02, y1 - 0.05, z + t + 0.008], [0.1, y1 - 0.1, z + t + 0.008]], 0.004, '#1d1f21', { seg: 6 }); // prettier-ignore
    N.teil('taste').stoff('lack');
    zyl('y', [0, 0, 0], 0.0105, -0.002, 0.005, '#3f8f4c', { seg: 14 });
    // the door: its zero at the hinge on the frame's face, closed it runs along +x
    N.teil('tuer').stoff('matt');
    const w = [0.15, CT.b - 0.15, 0.52, 1.8],
      D = CT.d;
    quader(0, w[0], 0.006, D, 0, CT.h, BIRKE);
    quader(w[1], CT.b, 0.006, D, 0, CT.h, BIRKE);
    quader(w[0], w[1], 0.006, D, 0, w[2], BIRKE);
    quader(w[0], w[1], 0.006, D, w[3], CT.h, BIRKE);
    for (const [a, e, u, v] of [[w[0] - 0.02, w[1] + 0.02, w[2] - 0.02, w[2]], [w[0] - 0.02, w[1] + 0.02, w[3], w[3] + 0.02], [w[0] - 0.02, w[0], w[2], w[3]], [w[1], w[1] + 0.02, w[2], w[3]]]) quader(a, e, D, D + 0.008, u, v, RAND, { f: 0 }); // prettier-ignore
    // the seal: a black strip all round on its inner side
    for (const [a, e, u, v] of [[0.03, 0.05, 0.03, CT.h - 0.03], [CT.b - 0.05, CT.b - 0.03, 0.03, CT.h - 0.03], [0.05, CT.b - 0.05, 0.03, 0.05], [0.05, CT.b - 0.05, CT.h - 0.05, CT.h - 0.03]]) quader(a, e, 0, 0.006, u, v, '#1e2022', { f: 0 }); // prettier-ignore
    N.stoff('metall');
    for (const h of [0.3, CT.h - 0.3]) (zyl('z', [-0.004, D * 0.6, 0], 0.009, h - 0.05, h + 0.05, '#9aa0a4', { seg: 10 }), quader(0, 0.08, D, D + 0.003, h - 0.02, h + 0.02, '#9aa0a4', { f: 0 })); // prettier-ignore
    rohr([[CT.b - 0.1, D, 1.0], [CT.b - 0.1, D + 0.045, 1.0], [CT.b - 0.1, D + 0.045, 1.22], [CT.b - 0.1, D, 1.22]], 0.008, '#8f9599', { seg: 8 }); // prettier-ignore
    // the fan's ring and bracket behind the pane, a motor in its middle
    const FL = [w[0] + 0.14, -0.05, w[3] - 0.13];
    zyl('y', [FL[0], 0, FL[2]], 0.016, FL[1] - 0.03, FL[1] + 0.012, '#5b6165', { seg: 14 });
    rohr(Array.from({ length: 25 }, (_, i) => [FL[0] + 0.088 * cos((i * PI) / 12), FL[1], FL[2] + 0.088 * sin((i * PI) / 12)]), 0.004, '#9aa0a4', { seg: 6 }); // prettier-ignore
    for (let i = 0; i < 3; i++) rohr([[FL[0], FL[1] - 0.01, FL[2]], [FL[0] + 0.088 * cos((i * 2 * PI) / 3 + 0.5), FL[1] - 0.004, FL[2] + 0.088 * sin((i * 2 * PI) / 3 + 0.5)]], 0.0025, '#9aa0a4', { seg: 5 }); // prettier-ignore
    quader(FL[0] - 0.1, FL[0] + 0.02, FL[1] - 0.004, 0.006, w[3] - 0.03, w[3] - 0.022, '#9aa0a4', { f: 0 });
    N.stoff('glas');
    quader(w[0], w[1], 0.016, 0.02, w[2], w[3], '#fff', { f: 0 });
    N.teil('fluegel').stoff('lack');
    for (let i = 0; i < 4; i++) N.mit(FNETZ.um.y((i * PI) / 2), () => N.platte('y', [[0.012, -0.012], [0.05, -0.026], [0.08, -0.02], [0.08, 0.016], [0.04, 0.02], [0.012, 0.012]], -0.001, 0.001, '#d9dcda')); // prettier-ignore
    zyl('y', [0, 0, 0], 0.018, -0.006, 0.008, '#3a4145', { seg: 14 });
    // a lever: its zero its pin on the door's outer side, up it is open
    N.teil('hebel').stoff('metall');
    zyl('y', [0, 0, 0], 0.017, 0, 0.018, '#9aa0a4', { seg: 16 });
    quader(-0.009, 0.009, 0.01, 0.02, 0, 0.075, '#9aa0a4', { f: 0 });
    N.stoff('lack');
    zyl('z', [0, 0.02, 0], 0.0115, 0.055, 0.155, '#23282b', { seg: 12 });
    const Q = N.fertig();
    Z.dazu(Z.netz(Q));
    d.taste = Z.dazu(Z.netz(Q, 'taste'), CK[0], CK[1], CK[2] + 0.02);
    d.tuer = Z.dazu(gruppe(), -CT.b / 2, y1 + 0.001, b + 0.004);
    d.fluegel = Z.netz(Q, 'fluegel');
    GGFKIT.setz(d.fluegel, FL[0], FL[1] + 0.016, FL[2]);
    d.hebel = CH.map(h => GGFKIT.setz(Z.netz(Q, 'hebel'), CT.b - 0.055, D, h - b));
    d.tuer.add(Z.netz(Q, 'tuer'), d.fluegel, ...d.hebel);
    // the trolley on a group of its own that rides over the edge of the floor
    d.fahrt = Z.dazu(gruppe());
    const L = W_REIHE(24, 4),
      V = dunkelnd(Z, d.fahrt, L.length),
      g = wagenVoll(Z, { setz: () => {} }, L);
    g.removeFromParent();
    Z.hin(g, 0, 0, 0, 270);
    d.fahrt.add(g);
    // (its frame turned: along +y, so the boards look at him with their broad side)
    L.forEach(([k, i], j) => V.setz(j, 0, -0.49 + i * 0.14, 0.13 + k * 0.345 + 0.033 + Z.B.b / 2000, 0, 90));
    d.V = V;
    d.salmiak = salmiak(Z);
    d.nebel = Z.fahne({ n: 26, farbe: '#eef2f0', mass: [0.15], leben: 2.6, g: -0.05, streu: 0.18, weit: 0.45, wachs: 1.3, deck: 0.03 }); // prettier-ignore
    Z.dazu(d.nebel.G);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      I = ['wagen', 'schale', 'tuer', 'luefter', 'nacht', 'lueften', 'heraus'].indexOf(was),
      L = [C_WAGEN, C_SCHALE, C_TUER, [['hin', 0.6], ['druck', 0.8], ['steht', 1.6]], [['nacht', 1]], C_LUFT, C_RAUS][I], // prettier-ignore
      [ph, f] = phase(L, u * dauer(L)),
      wann = v => L.findIndex(q => q[0] === v),
      i = wann(ph),
      w = (v, a = 0, e = 1) => (ph === v ? teil(f, a, e) : wann(v) >= 0 && i > wann(v) ? 1 : 0),
      ich = { x: 0, y: 1.0, az: 180, an: [0, 0, 1.1] };
    // ---- the trolley ----
    const yw = CW + (I === 0 ? 1.33 * (1 - w('schub')) : I === 6 ? 0.95 * w('zieh') : 0),
      [zv, zh] = [cBoden(yw - 0.56), cBoden(yw + 0.56)],
      griff = [0, yw + 0.672, 1.02 + (zv + zh) / 2];
    lage(d.fahrt, 0, yw, (zv + zh) / 2, Math.atan2(zh - zv, 1.12) / D2R);
    d.V.dunkel(I < 4 ? 0 : I === 4 ? min(0.999, teil(u, 0.04, 0.96)) : 1);
    // ---- the door: a: how far it stands open ----
    const offen = 114,
      a =
        (I < 2
          ? offen
          : I === 2
            ? offen * (1 - w('zu', 0.14, 0.97))
            : I < 5
              ? 0
              : I === 5
                ? offen * w('auf', 0.1, 1)
                : offen) * D2R,
      [ca, sa] = [cos(a), sin(a)],
      anTuer = (v, h, ab = CT.d) => [-CT.b / 2 + v * ca - ab * sa, CB.y1 + 0.001 + v * sa + ab * ca, h];
    d.tuer.rotation.y = a;
    const zu = [0, 1].map(j =>
      I < 2 ? 0 : I === 2 ? w('h' + j, 0.3, 0.8) : I < 5 ? 1 : I === 5 ? 1 - w('h' + j, 0.25, 0.75) : 0
    );
    d.hebel.forEach((g, j) => (g.rotation.z = -1.571 * zu[j])); // (from upright over to +x, behind its keeper)
    // ---- the fan ----
    const an = I < 3 ? 0 : I === 3 ? w('steht', 0, 1) : I === 4 ? 1 : 0;
    d.fluegel.rotation.z =
      I === 3 ? 9 * w('steht', 0, 1) * clamp(f, 0, 1) : I === 4 ? 9 + t * 11 : I > 4 ? 9 + 6.5 * 11 : 0;
    d.taste.position.z = -(CK[1] - 0.003 * (I === 3 ? w('druck', 0.4, 0.6) : an));
    // ---- canister and dish ----
    const rein = I < 1 ? 0 : I === 1 ? w('schieb', 0.25, 0.9) : 1,
      stell = I < 1 ? 0 : I === 1 ? w('stell', 0.22, 0.95) : 1, // (dish and canister wait beside the cabinet, out of the way of trolley and door)
      S0 = [mix(0.7, 0, stell), mix(mix(CB.y1 + 0.33, CB.y1 + 0.13, stell), 0.15, rein), mix(0.001, CB.b + 0.001, stell) + 0.1 * sin(PI * stell)], // prettier-ignore
      voll = I < 1 ? 0 : I === 1 ? w('giess', 0.16, 0.94) : 1,
      KA = [1.06, CB.y1 + 0.28, 0, 0, 0, 60],
      KB = [0.6, CB.y1 + 0.2, 0.14, -8, 0, 75],
      KG = [-0.165, CB.y1 + 0.15, 0.21, -62, 0, 90],
      hoch = I === 1 ? w('heb') * (1 - w('ab')) : 0,
      kippt = I === 1 ? w('giess', 0, 0.16) * (1 - w('giess', 0.9, 1)) : 0;
    let K0 = KA.map((v, j) => mix(v, KB[j], hoch));
    K0 = K0.map((v, j) => mix(v, KG[j], j < 3 || j === 5 ? hoch * hoch * (3 - 2 * hoch) : 0));
    K0[3] = mix(mix(0, -8, hoch), KG[3] + 10 * (voll - 0.5), kippt);
    d.salmiak.stelle(K0, S0, voll, I === 1 ? w('giess', 0.12, 0.2) * (1 - w('giess', 0.88, 0.95)) : 0);
    d.nebel.stelle(t, [0, CB.y1 + 0.15, 1.0], [0.03, 0.26, 0.05], I === 5 ? w('auf', 0.15, 0.9) * (1 - 0.5 * w('wart')) : I === 6 ? 0.4 * (1 - teil(u, 0, 0.25)) : 0); // prettier-ignore
    // ---- he ----
    if (I === 0) {
      ich.y = griff[1] + 0.44;
      if (ph !== 'los') schiebt(ich, 0, griff[1], griff[2], 0.011);
      ich.an = [0, yw, 1.2];
    } else if (I === 1) {
      ich.y = mix(0.832, 1.12, w('hin')) - 0.05 * w('nimm') * (1 - w('schieb', 0, 0.3));
      ich.x = mix(mix(mix(0, 0.46, w('hin')), 0.14, w('stell', 0.2, 1)), 0.7, w('nimm', 0, 0.7) * (1 - w('heb', 0.1, 1)) + w('ab', 0, 0.9) * (1 - w('schieb', 0, 0.35))) - 0.1 * w('schieb', 0.1, 0.4); // prettier-ignore
      ich.az = 180 - 40 * w('hin') * (1 - w('stell', 0.2, 1));
      if (ph === 'hin' || ph === 'stell') {
        if (ph === 'stell' || f > 0.75) {
          for (const [q, v] of [
            ['l', 1],
            ['r', -1],
          ]) {
            ich[q] = [S0[0] + 0.17 * v, S0[1] + 0.02, S0[2] + 0.034];
            ich[q + 'h'] = { art: 'flach', r: AUF, n: [-v, 0, 0], f: [0, -0.75, -0.55] };
          }
          if (ph === 'stell' && f > 0.97) ich.l = ich.r = undefined;
        }
        ich.an = S0;
      } else if (ph !== 'schieb' && ph !== 'los') {
        d.salmiak.haelt(ich, hoch > 0.72);
        ich.an = hoch > 0.3 ? S0 : K0.slice(0, 3);
      } else if (ph === 'schieb') {
        for (const [q, v] of [
          ['l', 0.09],
          ['r', -0.09],
        ]) {
          tippt(ich, q, [v, S0[1] + 0.13, S0[2] + 0.03], [0, -1, 0], [0, 0, 1]);
        }
        ich.an = S0;
      }
    } else if (I === 2 || (I === 5 && ph === 'auf')) {
      // round the door's edge, always outside its way
      const k = a / (offen * D2R),
        O = [
          [0.4, 1.0],
          [0.5, 1.4],
          [-0.26, 1.62],
        ], // where he stands: shut, half, open
        [p0, p1, m] = k < 0.5 ? [O[0], O[1], k * 2] : [O[1], O[2], k * 2 - 1];
      ich.x = mix(p0[0], p1[0], m);
      ich.y = mix(p0[1], p1[1], m);
      ich.az = 180 + 62 * teil(k, 0.1, 0.95);
      const e = anTuer(CT.b - 0.004, 1.2, CT.d / 2);
      ich.an = e;
      if (ph === 'geh') {
        const v = teil(f, 0, 1);
        ich.x = mix(0.04, O[2][0], v);
        ich.y = mix(1.12, O[2][1], v);
        ich.az = 180 + 62 * v;
      } else if (ph === 'zu' || ph === 'auf') {
        if (I === 5) {
          ich.r = anTuer(CT.b - 0.1, 1.11, CT.d + 0.045);
          ich.rh = { art: 'greif', r: 0.008, n: [ca, sa, 0], f: [sa * 0.95, -ca * 0.95, 0.15] };
        } else if (k > 0.42) {
          umKante(ich, 'r', anTuer(CT.b, 1.2, CT.d / 2), [-ca, -sa, 0], [sa, -ca, 0], CT.d);
        } else {
          tippt(ich, 'r', anTuer(CT.b - 0.2, 1.38, CT.d), [sa, -ca, 0], [0, 0, 1], 58, true);
          tippt(ich, 'l', anTuer(CT.b - 0.06, 1.24, CT.d), [sa, -ca, 0], [0, 0, 1], 58, true);
        }
      } else Object.assign(ich, { x: 0.4, y: 1.0, az: 180 });
    }
    if (ph === 'h0' || ph === 'h1') {
      const j = ph === 'h0' ? 0 : 1,
        q = 1.571 * zu[j],
        o = anTuer(CT.b - 0.055 + 0.105 * sin(q), CH[j] + 0.004 + 0.105 * cos(q), CT.d + 0.02);
      Object.assign(ich, { x: 0.36, y: 0.98, az: 180, r: o, an: o });
      ich.rh = { art: 'greif', r: 0.0115, n: [cos(q), -0.25, -sin(q)], f: [-0.15 * cos(q), -0.9, 0.35] };
      tippt(ich, 'l', [CB.x + 0.05, CB.y1, 1.16], [0, -1, 0], [0, 0, 1], 58, true);
    }
    if (I === 3) {
      ich.x = mix(0.36, 0.2, w('hin'));
      ich.y = 0.98 + 0.12 * w('steht', 0.2, 0.8);
      if (ph === 'druck' || (ph === 'hin' && f > 0.35)) {
        ich.l = [
          CK[0],
          CK[1] + 0.006 + (ph === 'hin' ? 0.05 : 0.05 * (1 - teil(f, 0.1, 0.5)) + 0.05 * teil(f, 0.65, 1)),
          CK[2] + 0.02,
        ];
        ich.lh = { art: 'spitz', f: [0.12, -1, 0.02], n: [-0.2, 0, -1] };
      }
      ich.an = ph === 'steht' ? [-0.16, CB.y1, 1.66] : CK;
    }
    if (I === 4) {
      const g = Z.weg([[0.2, 1.1], [1.3, 1.35], [2.1, 1.5]], u < 0.5 ? teil(u, 0.02, 0.24) : 1); // prettier-ignore
      Object.assign(ich, { x: g.x, y: g.y, az: u < 0.24 ? undefined : 100, an: [2.6, 1.6, 1.4] });
      if (u > 0.9) Object.assign(ich, { x: 0.36, y: 0.98, az: 180, an: [0, CB.y1, 1.2] });
    }
    if (I === 5 && (ph === 'zurueck' || ph === 'wart')) {
      const v = w('zurueck');
      Object.assign(ich, { x: mix(-0.26, 0.75, v), y: mix(1.62, 2.0, v), az: 242 - 40 * v, an: [0, 0.3, 1.1] });
    }
    if (I === 6) {
      const v = w('hin');
      ich.x = mix(0.75, 0, v) + 0.42 * w('schau');
      ich.y = mix(2.0, griff[1] + 0.44, v) - 0.06 * w('schau');
      ich.az = mix(202, 180, v) + 24 * w('schau');
      if (ph === 'fass' || ph === 'zieh') schiebt(ich, 0, griff[1], griff[2], 0.011);
      if (ph === 'schau') {
        // his finger tips over the broad side of the first board on the shelf in the middle
        const y = yw + 0.49 + Z.B.h / 2000,
          z = 0.13 + 3 * 0.345 + 0.033 + Z.B.b * 0.0007;
        tippt(ich, 'r', [0.05 - 0.08 * sin(PI * clamp((f - 0.3) / 0.7, 0, 1)), y, z], [0, -1, 0], [0, 0, 1], 58, true);
      }
      ich.an = [0, yw + 0.5, 1.2];
    }
    return { leute: [ich, null], ton: null };
  },
  blick(Z, was, u) {
    if (was === 'wagen') return [[2.5, 2.35, 1.95], [-0.08, 0.82, 1.0], 50, 'wagen'];
    if (was === 'schale') return [[1.95, 1.42, 1.3], [0.2, 0.68, 0.42], 42, 'schale'];
    if (was === 'tuer') return [[1.85, 2.55, 1.8], [-0.05, 0.75, 1.05], 45, 'tuer'];
    if (was === 'luefter') return [[1.55, 1.85, 1.75], [0.16, 0.5, 1.38], 38, 'schalter'];
    if (was === 'nacht') return [[0.42, 2.25, 1.55], [0.0, 0.3, 1.2], 38, 'scheibe'];
    if (was === 'lueften') return [[1.95, 2.75, 1.85], [0.05, 0.75, 1.05], 45, 'luft'];
    return [[1.95, 2.75, 1.85], [0.05, 0.75, 1.05], 45, 'luft'];
  },
});
