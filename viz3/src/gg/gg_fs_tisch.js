// V39: at the router table (scenes `fraestisch`, `fraeskante` of fert/fert_st_tisch.js), at the bench (`hobel`, `feile`), with the sander (`nachschleifen`, `feingang`) – see
// gg/gg_fertigung_station.js
// The board is one net that grows its edges behind the tool (fert/fert_werden.js). It lies on its face there: turned about its length, so its +y side looks away from him.
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FWERDEN } from '../fert/fert_werden.js';
import { FFORM } from '../fert/fert_form.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { FBRETT } from '../fert/fert_brett.js';
import { FHANDW } from '../fert/fert_hand.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp, v3 } = GGFKIT,
  { sin, cos, PI, min, max, abs } = Math,
  D2R = PI / 180,
  N0 = [0, 0, 0, 0],
  N1 = [1, 1, 1, 1];
const gruppe = () => new THREE.Group();
const lauf = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// ---------------------------------------------------------------- the board ----------------------------------------------------------------
const holz = (Z, zu) => {
  const [c, gl] = GGFSTAT.ZUSTAND[zu],
    m = FSTOFF.holz(Z.r ? Z.r.hirn.tex : null);
  m.color.setRGB(...c);
  m.roughness = gl;
  (Z.d.mat = Z.d.mat || []).push(m);
  // (what the scene has made goes with it)
  Z.d.frei = () => {
    for (const q of Z.d.mat) q.dispose();
    Z.G.traverse(o => o.isMesh && o.geometry.dispose());
  };
  return m;
};
// the one that is worked at: its middle at its zero; hands take it at its two ends, `vor` metres before their middle
function werkstueck(Z, zu, vor = 0) {
  const { B } = Z,
    W = FWERDEN.neu(B),
    g = gruppe(),
    geo = FSTOFF.geo(W),
    m = GGFKIT.netz(geo, holz(Z, zu), 'werkstueck'),
    A = ['position', 'normal', 'uv', 'color'].map(k => geo.attributes[k]);
  for (const a of A) a.setUsage(THREE.DynamicDrawUsage);
  m.position.y = -B.h / 2000;
  g.add(m);
  // (however narrow it is, for the hands it is a plate) – `quer`: they hold it at its long sides instead
  const quer = gruppe(),
    q = quer.userData;
  q.ghBox = { c: v3(), a: [v3(0, 0, -1), v3(1, 0, 0), v3(0, 1, 0)], h: [B.b / 2000, B.l / 2000, B.h / 2000] };
  q.pkt = { l: [0, 0, B.b / 2000], r: [0, 0, -B.b / 2000], lokal: true };
  q.um = { l: [0, 0, -B.b / 2000], r: [0, 0, B.b / 2000], lokal: true };
  const gegen = gruppe(); // (the same, turned half round: hands take hold anew only of another thing)
  Object.assign(gegen.userData, { ghBox: q.ghBox, pkt: q.um });
  g.add(quer, gegen);
  g.userData.ghBox = { c: v3(), a: [v3(1, 0, 0), v3(0, 0, -1), v3(0, 1, 0)], h: [B.l / 2000, max(0.125, B.b / 2000), B.h / 2000] }; // prettier-ignore
  g.userData.pkt = { l: [B.l / 2000, 0, vor], r: [-B.l / 2000, 0, vor], lokal: true };
  g.userData.um = { l: [-B.l / 2000, 0, 0], r: [B.l / 2000, 0, 0], lokal: true }; // (turned half round: his left hand has the other end)
  Z.dazu(g);
  return {
    g,
    quer,
    gegen,
    W,
    form(S) {
      if (W.setz(S)) for (const a of A) a.needsUpdate = true;
    },
  };
}
// many that wait, or are done: plain ones, as far as they are
function stapel(Z, n, zu, form) {
  const V = GGFKIT.viele([[FSTOFF.geo(FFORM.netz(Object.assign({}, Z.B, form))), holz(Z, zu)]], n);
  Z.dazu(V.G);
  return V;
}
const _p = v3(),
  _q = new THREE.Quaternion(),
  _q2 = new THREE.Quaternion(),
  HOCH = v3(0, 1, 0),
  LIEGT = GGFKIT.q4(v3(0, 0, 1), v3(-1, 0, 0), v3(0, -1, 0));
function lege(V, n, x, y, z, h) {
  for (let i = 0; i < n; i++) {
    const s = sin(i * 7.3 + x);
    V.setz(i, _p.set(x + 0.004 * s, z + i * h, -y - 0.004 * cos(i * 5.1)), _q.setFromAxisAngle(HOCH, 0.012 * s));
  }
  V.zahl(n);
}
// how a hand lies on what it holds: flat on a face, round an upright handle, over the edge of a thin plate, one finger on a button
const FLACH = { art: 'flach' },
  DRUECKT = { art: 'spitz' },
  KNAUF = { art: 'greif', r: 0.0135 },
  LIEGEND = { art: 'greif', r: 0.0135, oben: true },
  FUEHLT = { art: 'kante', f: [0.35, -1, 0.1], n: [1, 0.15, 0] },
  LEHRE = { art: 'kante', f: [0, -1, -0.5], n: [0, -0.35, -1] };
// ---------------------------------------------------------------- the router table ----------------------------------------------------------------
// its cutter stands in the zero of the scene, its plate at ZT; a board slides a hair over it
const ZT = 0.92,
  ZA = ZT + 0.0012,
  FW = 0.6, // half its width
  Y0 = -0.38,
  Y1 = 0.34,
  VORN = Y1 + 0.24, // there he stands
  BIRKE = '#c39a68',
  STAHL = '#aab1b5',
  DUNKEL = '#23282b',
  KU = [-0.115, 0.07], // the crank of the lift goes in before the cutter, to his right
  KN = [0.648, 0.13, ZT - 0.034]; // the green button, on a box at the left end of the table
function maschine(Z) {
  const N = Z.neu(),
    { quader, zyl, dreh, tafel, scheibe, strich, schraube, platte } = N;
  N.teil('fest').stoff('matt');
  // frame: four posts, rails, a shelf with a box of cutters
  for (const x of [-0.52, 0.52]) {
    for (const y of [-0.3, 0.27]) quader(x - 0.035, x + 0.035, y - 0.035, y + 0.035, 0.012, ZT - 0.036, BIRKE, { f: 0.004 }); // prettier-ignore
    quader(x - 0.016, x + 0.016, -0.265, 0.235, 0.2, 0.28, '#a9824f', { f: 0.003 });
    quader(x - 0.016, x + 0.016, -0.265, 0.235, ZT - 0.13, ZT - 0.036, '#a9824f', { f: 0.003 });
    for (const y of [-0.3, 0.27]) zyl('z', [x, y, 0], 0.026, 0, 0.012, '#1b1d1f', { seg: 14 });
  }
  for (const y of [-0.3, 0.27]) quader(-0.485, 0.485, y - 0.014, y + 0.014, ZT - 0.13, ZT - 0.036, '#a9824f', { f: 0.003 }); // prettier-ignore
  quader(-0.5, 0.5, -0.29, 0.26, 0.282, 0.3, BIRKE, { f: 0.002 });
  N.stoff('lack');
  quader(-0.44, -0.16, -0.14, 0.14, 0.3, 0.42, '#7d868a', { f: 0.006 });
  // the plate: birch ply under a dark, smooth face
  N.stoff('matt');
  quader(-FW, FW, Y0, Y1, ZT - 0.036, ZT - 0.0022, BIRKE, { f: 0.002, k: 1 });
  N.stoff('lack');
  quader(-FW + 0.001, FW - 0.001, Y0 + 0.001, Y1 - 0.001, ZT - 0.0022, ZT, '#46555a', { f: 0 });
  // rails for the stops
  N.stoff('metall');
  const rinne = (x0, x1, y0, y1) => {
    const quer = x1 - x0 > y1 - y0,
      q = (quer ? y1 - y0 : x1 - x0) / 2 - 0.0035;
    quader(x0, x1, y0, y1, ZT - 0.004, ZT + 0.0004, '#aeb6ba', { f: 0 });
    if (quer) strich(x0, x1, (y0 + y1) / 2 - q, (y0 + y1) / 2 + q, ZT + 0.0006, '#16191b');
    else strich((x0 + x1) / 2 - q, (x0 + x1) / 2 + q, y0, y1, ZT + 0.0006, '#16191b');
  };
  for (const s of [-1, 1]) {
    for (const y of [-0.028, 0.028]) rinne(...(s > 0 ? [0.22, FW - 0.002] : [-FW + 0.002, -0.22]), y - 0.0085, y + 0.0085); // prettier-ignore
    rinne(s * 0.185 - 0.0085, s * 0.185 + 0.0085, Y0 + 0.002, Y1 - 0.002);
  }
  // the insert the router hangs from, its ring round the cutter
  tafel('z', FNETZ.rund(0.3, 0.235, 0.018), ZT - 0.005, ZT + 0.0007, '#8f989d', 0.0006);
  for (const x of [-0.137, 0.137]) for (const y of [-0.105, 0.105]) schraube('z', x, y, ZT + 0.0007, 0.0045, 0.0002);
  N.stoff('matt');
  dreh('z', [0, 0, 0], [[0.047, ZT + 0.0009], [0.0225, ZT + 0.0009]], '#b3261e', { seg: 36 }); // prettier-ignore
  scheibe('z', [0, 0, ZT + 0.0009], 0.0225, 0, '#08090a', '#08090a');
  // the lift's hole the crank goes into
  scheibe('z', [KU[0], KU[1], ZT + 0.0009], 0.008, 0, '#08090a', '#08090a');
  // under it the motor in a box, a pipe out of its back
  quader(-0.2, -0.186, -0.21, 0.17, 0.5, ZT - 0.036, BIRKE, { f: 0 });
  quader(0.186, 0.2, -0.21, 0.17, 0.5, ZT - 0.036, BIRKE, { f: 0 });
  quader(-0.2, 0.2, -0.224, -0.21, 0.5, ZT - 0.036, BIRKE, { f: 0 });
  quader(-0.2, 0.2, -0.224, 0.17, 0.486, 0.5, BIRKE, { f: 0 });
  N.stoff('lack');
  zyl('z', [0, 0, 0], 0.045, 0.56, 0.78, '#5b656a', { seg: 24, f: 0.006 });
  zyl('z', [0, 0, 0], 0.046, 0.72, 0.728, '#c0692a', { seg: 24 });
  N.stoff('metall');
  zyl('z', [0, 0, 0], 0.03, 0.78, 0.84, STAHL, { seg: 20 });
  for (const x of [-0.08, 0.08]) zyl('z', [x, 0, 0], 0.009, 0.52, ZT - 0.03, '#c9ced1', { seg: 12 });
  quader(-0.1, 0.1, -0.03, 0.03, 0.62, 0.65, '#8f989d', { f: 0.003, k: 1 });
  N.stoff('glas');
  quader(-0.186, 0.186, 0.164, 0.168, 0.5, ZT - 0.13, '#e9f3f4', { f: 0 });
  N.stoff('matt');
  zyl('y', [0, 0, 0.62], 0.032, -0.29, -0.224, DUNKEL, { seg: 18 });
  // the switch: green, before it the red one to hit; lower than the plate, so nothing that slides over it touches it
  N.stoff('lack');
  quader(FW, KN[0] + 0.042, 0.09, 0.25, ZT - 0.12, KN[2] - 0.006, '#d8a816', { f: 0.004 });
  zyl('z', [KN[0], KN[1], 0], 0.0125, KN[2] - 0.006, KN[2], '#2f8f3f', { seg: 16 });
  zyl('z', [KN[0], KN[1] + 0.07, 0], 0.021, KN[2] - 0.006, KN[2] + 0.012, '#b3261e', { seg: 20, f: 0.004 });
  // ---- the crank, its zero at the plate; the gauge over the cutter ----
  N.teil('kurbel').stoff('metall');
  zyl('z', [0, 0, 0], 0.0065, 0, 0.1, STAHL, { seg: 12 });
  quader(-0.006, 0.066, -0.007, 0.007, 0.096, 0.106, STAHL, { f: 0.002, k: 1 });
  N.stoff('matt');
  zyl('z', [0.058, 0, 0], 0.0135, 0.106, 0.166, DUNKEL, { seg: 16, f: 0.004 });
  const t = Z.B.rt / 1000;
  N.teil('lehre').stoff('metall');
  platte('y', [[-0.05, 0], [-0.02, 0], [-0.02, t], [0.02, t], [0.02, 0], [0.13, 0], [0.13, 0.026], [-0.05, 0.026]], -0.003, 0.003, '#c7a04a'); // prettier-ignore
  return N;
}
// behind it on the ground the vacuum, its hose to A (it leaves there towards a)
function sauger(Z, A, a, L) {
  Z.dazu(Z.netz(FMWERK.tisch(), 'sauger'));
  const P = new Float64Array(3 * 44);
  FKABEL.bogen(P, A, a, [0.5, -0.618, 0.34], [0, 1, 0], L, FKABEL.kante(), 0.024);
  const N = FKABEL.haut(FKABEL.netz(44, 12, '#33393c'), P, i => (i % 2 ? 0.0225 : 0.025));
  Z.dazu(GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), 'schlauch'));
}
// a low trolley for boards
function wagen(Z, x, y, h) {
  const N = Z.neu(),
    { quader, zyl } = N,
    w = 0.29,
    d = 0.19;
  N.teil('fest').stoff('matt');
  quader(-w, w, -d, d, h - 0.022, h, BIRKE, { f: 0.003 });
  quader(-w + 0.02, w - 0.02, -d + 0.02, d - 0.02, 0.16, 0.178, BIRKE, { f: 0.002 });
  for (const a of [-w + 0.03, w - 0.03])
    for (const b of [-d + 0.03, d - 0.03]) {
      quader(a - 0.018, a + 0.018, b - 0.018, b + 0.018, 0.1, h - 0.022, '#a9824f', { f: 0.002 });
      N.stoff('metall');
      quader(a - 0.012, a + 0.012, b - 0.014, b + 0.014, 0.07, 0.1, STAHL, { f: 0 });
      N.stoff('matt');
      zyl('x', [0, b, 0.036], 0.036, a - 0.011, a + 0.011, '#1b1d1f', { seg: 16, f: 0.003 });
    }
  Z.dazu(Z.netz(N.fertig()), x, y, 0);
}
// the board on its face, its near edge on the plate at yn, its far one raised by a (degrees): the place of its middle
const kippen = (yn, a, b, h) => {
  const c = cos(a * D2R),
    s = sin(a * D2R);
  return [yn - (b / 2) * c + (h / 2) * s, ZA + (b / 2) * s + (h / 2) * c];
};
// ---------------------------------------------------------------- the groove ----------------------------------------------------------------
const WX = 0.99, // the trolleys: what waits to his right, what is done to his left
  WY = 0.2,
  WH = 0.72;
GGFSTAT.zeichne('fraestisch', {
  sperr: [
    [-FW, FW, Y0, Y1],
    [-WX - 0.29, -WX + 0.29, 0, 0.39],
    [WX - 0.29, WX + 0.29, 0, 0.39],
  ],
  bau(Z) {
    const { B, d } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      ra = B.ra / 1000,
      t = B.rt / 1000,
      r = B.rr / 1000,
      N = maschine(Z),
      { quader, zyl, dreh } = N;
    // four stops: as far from the cutter as the board is long and broad, less what the groove lies inside
    N.teil('fest');
    const X = l - ra,
      Y = b - ra,
      n = b * 0.22,
      stopp = (x0, x1, y0, y1, K) => {
        N.stoff('matt');
        quader(x0, x1, y0, y1, ZT + 0.0006, ZT + 0.015, '#d9b071', { f: 0.0015, k: 1 });
        for (const [x, y] of K) {
          N.stoff('metall');
          zyl('z', [x, y, 0], 0.009, ZT + 0.015, ZT + 0.0165, STAHL, { seg: 14 });
          N.stoff('matt');
          zyl('z', [x, y, 0], 0.0135, ZT + 0.0165, ZT + 0.034, DUNKEL, { seg: 14, f: 0.003 });
        }
      };
    for (const s of [-1, 1]) {
      const a = s > 0 ? [X, X + 0.045] : [-X - 0.045, -X],
        e = s > 0 ? [Y, Y + 0.045] : [-Y - 0.045, -Y];
      stopp(...a, -n, n, [[s * (X + 0.028), -0.028], [s * (X + 0.028), 0.028]]); // prettier-ignore
      stopp(-0.23, 0.23, ...e, [[-0.185, s * (Y + 0.028)], [0.185, s * (Y + 0.028)]]); // prettier-ignore
    }
    // the round nose, two edges on it; its zero at the plate, there it stands just as high as the groove is deep
    N.teil('fraeser').stoff('metall');
    const P = [[0, t]];
    for (const a of [20, 40, 60, 78, 90]) P.push([r * sin(a * D2R), t - r * (1 - cos(a * D2R))]);
    P.push([r, -0.03], [0.004, -0.032], [0.004, -0.06]);
    dreh('z', [0, 0, 0], P, '#cfd4d6', { seg: 18 });
    for (const s of [-1, 1]) quader(s > 0 ? 0.001 : -r - 0.0004, s > 0 ? r + 0.0004 : -0.001, -0.0009, 0.0009, -0.02, t - r * 0.5, '#4c5357', { f: 0 }); // prettier-ignore
    // what falls beside the hole
    N.teil('spaene').stoff('matt');
    const z = FNETZ.zufall(11);
    for (let i = 0; i < 150; i++) {
      const w = z() * 6.3,
        q = 0.02 + 0.07 * z() ** 2,
        c = z() < 0.5 ? '#c79f68' : '#a97f4f';
      N.mit(FNETZ.reihe(FNETZ.an(q * cos(w), q * sin(w), ZT + 0.001), FNETZ.um.z(z() * 6)), () => quader(0, 0.0025 + 0.003 * z(), 0, 0.0016, 0, 0.0004 + 0.022 * z() * (0.1 - q), c, { f: 0 })); // prettier-ignore
    }
    const F = N.fertig(),
      teilVon = k => Z.netz(F, k);
    Z.dazu(teilVon('fest'));
    d.fraeser = Z.dazu(gruppe());
    d.fraeser.add(teilVon('fraeser'));
    d.kurbel = Z.dazu(teilVon('kurbel'));
    d.lehre = Z.dazu(teilVon('lehre'));
    d.spaene = Z.dazu(teilVon('spaene'));
    sauger(Z, [0, -0.29, 0.62], [0, -1, -0.1], 0.86);
    wagen(Z, -WX, WY, WH);
    wagen(Z, WX, WY, WH);
    const h = B.h / 1000;
    lege(stapel(Z, 5, 'roh', { rille: false, unten: 'fase' }), 5, -WX, WY, WH, h);
    lege(stapel(Z, 3, 'roh', { unten: 'fase' }), 3, WX, WY, WH, h);
    d.brett = werkstueck(Z, 'roh', 0.03);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      R = { hoehe: 0, absenken: 1, rund: 2, wenden: 3 }[was],
      ist = k => (R > k ? 1 : R < k ? 0 : u),
      ich = { x: 0, y: VORN, az: 180, an: [0, 0, ZT] },
      ton = { rpm: 0, last: 0, v: 0, sauger: false };
    // ---- the cutter comes up to the gauge; then both are laid aside ----
    const a = ist(0),
      kurbel = teil(a, 0.16, 0.7),
      w = -3 * 2 * PI * kurbel + 0.5,
      weg = teil(a, 0.8, 0.96),
      raus = teil(a, 0.74, 0.84),
      her = teil(a, 0.02, 0.13),
      ab = teil(a, 0.74, 0.92),
      kx = mix(KU[0], -0.4, weg),
      ky = mix(KU[1], 0.325, weg),
      kz = mix(ZT, ZT + 0.0135, weg) + 0.09 * raus * (1 - weg);
    // (it lies down on its side)
    Z.hin(d.kurbel, kx, ky, kz);
    d.kurbel.quaternion.setFromAxisAngle(HOCH, w).slerp(LIEGT, weg);
    const gx = a < 0.5 ? mix(0.2, 0, her) : mix(0, 0.36, ab),
      gy = a < 0.5 ? mix(0.2, 0, her) : mix(0, 0.322, ab),
      gz = ZT + 0.0009 + 0.05 * sin(PI * (a < 0.5 ? her : ab));
    Z.hin(d.lehre, gx, gy, gz + 0.003 * ab, 0, -90 * ab);
    if (R === 0) {
      _p.set(0.058, 0.136, 0).applyQuaternion(d.kurbel.quaternion);
      ich.x = 0.02;
      ich.r = [kx + _p.x, ky - _p.z, kz + _p.y];
      ich.rh = weg > 0.5 ? LIEGEND : KNAUF;
      ich.l = [gx + 0.105, gy, gz + mix(0.026, 0.008, ab)];
      ich.lh = LEHRE;
      ich.an = [0, 0.02, ZT];
    }
    // ---- the motor ----
    const an = ist(1) > 0.068;
    d.fraeser.position.y = ZT - 0.0068 * (1 - kurbel);
    d.fraeser.rotation.y = an ? (t * 41 + R) % 6.283 : 0.6;
    if (an) Object.assign(ton, { rpm: 18000, last: 0.05, sauger: true });
    // ---- the board ----
    const s = d.brett,
      Y = b - B.ra / 1000,
      st = s.W.ort('rille', 0),
      x0 = -st[0] / 1000,
      x1 = 0.45 * x0 - 0.02, // (there he stands before it)
      zs = WH + 5 * h + h / 2;
    let x = -WX,
      y = WY,
      z = zs,
      neig = 0, // (its far edge raised, degrees)
      rille = 0;
    if (R === 1) {
      const holt = teil(u, 0.26, 0.33),
        trag = teil(u, 0.31, 0.5),
        senk = lauf(u, 0.55, 0.94);
      ich.x = mix(mix(mix(0.02, 0.2, teil(u, 0, 0.06)), -0.85, teil(u, 0.085, 0.22)), x1, teil(u, 0.33, 0.5)); // prettier-ignore
      if (u < 0.1) {
        // one hand on the button
        const q = teil(u, 0.03, 0.065) - teil(u, 0.075, 0.1);
        ich.l = [KN[0], KN[1], KN[2] + 0.05 - 0.05 * q];
        ich.lh = DRUECKT;
        ich.oben = true;
        ich.an = KN;
      } else if (u < 0.2) ich.an = [-WX, WY, WH];
      else {
        neig = mix(0, 30, trag) * (1 - senk) ** 1.6;
        const [ky1, kz1] = kippen(Y, neig, b, h);
        x = mix(-WX, x0, trag);
        y = mix(WY, ky1, trag);
        z = mix(zs + 0.14 * holt, kz1, teil(u, 0.42, 0.54)) + 0.05 * sin(PI * trag);
        ich.e = s.g;
        ich.an = [x, 0, ZT];
      }
    } else if (R === 2) {
      rille = lauf(u, 0.07, 0.95);
      const p = s.W.ort('rille', rille);
      x = -p[0] / 1000;
      // (the groove is round in its corners: from the stop it comes away a little first, and goes back to it at last)
      y = mix(p[1] / 1000, Y - b / 2, 1 - teil(u, 0, 0.07) + teil(u, 0.95, 1));
      z = ZA + h / 2;
      Object.assign(ton, { last: rille > 0 && rille < 1 ? 0.5 : 0.05, v: 1500 });
      const hx = min(0.13, l / 2 - 0.09),
        zo = ZA + h;
      Object.assign(ich, { x: 0.45 * x - 0.02, l: [x + hx, y + 0.05, zo], r: [x - hx, y + 0.05, zo], lh: FLACH, rh: FLACH, oben: true, an: [x * 0.6, 0, ZT] }); // prettier-ignore
    } else if (R === 3) {
      rille = 1;
      const hoch = teil(u, 0.08, 0.26),
        dreh = teil(u, 0.24, 0.42),
        um = teil(u, 0.64, 0.8),
        geht = teil(u, 0.64, 0.82),
        sinkt = teil(u, 0.82, 0.93),
        zf = WH + 3 * h + h / 2;
      neig = 32 * hoch + 60 * dreh + 88 * um;
      const [ky1, kz1] = kippen(Y, 32 * hoch, b, h);
      x = mix(mix(x0, 0, dreh), WX, geht);
      y = mix(mix(ky1, 0.24, dreh), WY, geht);
      z = mix(mix(kz1, 1.24, dreh), mix(zf + 0.16, zf, sinkt), geht);
      ich.x = mix(x1 * (1 - dreh), 0.93, geht);
      ich.y = VORN - 0.05 * geht;
      ich.an = [x, y, z];
      ich.e = u < 0.95 ? s.g : null;
    }
    Z.hin(s.g, x, y, z, 0, 180 - neig);
    s.form({ dick: B.h, raus: N0, saum: N1, bevel: B.unten === 'schweizer' ? N0 : N1, fase: 1, rille });
    d.spaene.visible = R > 2 || (R === 2 && u > 0.9);
    return { leute: [ich, null], ton };
  },
  blick(Z, was, u) {
    if (was === 'hoehe') return u > 0.3 && u < 0.72 ? [[0.055, -0.215, 0.962], [-0.012, 0.0, 0.93], 32, 'nah'] : [[0.52, -0.72, 1.5], [0.0, 0.1, 0.97], 40, u < 0.5 ? 'hoehe' : 'weg']; // prettier-ignore
    if (was === 'absenken') return u < 0.5 ? [[0.2, -2.0, 1.95], [-0.26, 0.2, 0.9], 50, 'holen'] : [[-1.1, -1.05, 1.55], [-0.05, 0.12, 0.98], 42, 'ab']; // prettier-ignore
    if (was === 'rund') return [[0.5, -1.05, 1.72], [0, 0.13, 0.99], 45, 'rund'];
    return u < 0.64 ? [[0.42, -1.25, 1.5], [0.02, 0.2, 1.08], 44, 'zeigen'] : [[-0.55, -1.5, 1.7], [0.6, 0.25, 0.9], 48, 'weg']; // prettier-ignore
  },
});
// ---------------------------------------------------------------- the edges ----------------------------------------------------------------
// The far side of the board runs along the fence, from his right to his left, against the way the cutter turns; then a quarter turn against the clock, and the next side.
const RB = 0.0063; // the bearing: so far before the cutter's axis is the edge
const drehen = (x, y, w) => [x * cos(w) - y * sin(w), x * sin(w) + y * cos(w)];
// once round, at u: middle and turn of the board on the table, which side, how far along it, his two hands
function umrunden(B, u, o) {
  const l = B.l / 1000,
    b = B.b / 1000,
    k = clamp(u, 0, 0.99999) * 4,
    j = Math.floor(k),
    v = k - j,
    lang = i => (i % 2 ? b : l), // along the fence
    tief = i => (i % 2 ? l : b) / 2, // half of it away from the fence
    L = lang(j),
    t = tief(j),
    A = 0.1,
    E = j < 3 ? 0.7 : 0.82,
    um = j < 3 ? teil(v, 0.76, 1) : 0,
    w = (um * PI) / 2,
    s = mix(-L / 2 - 0.045, L / 2 + 0.045, lauf(v, A, E)),
    e = (L / 2) * sin(w) + t * cos(w); // (so far it reaches towards the fence while it turns)
  o.j = j;
  o.x = mix(s, j < 3 ? -lang(j + 1) / 2 - 0.045 : s, um);
  o.y = RB + e + 0.014 * sin(PI * um);
  o.dreh = j * 90 + um * 90;
  o.weit = clamp((s + L / 2) / L, 0, 1);
  o.drin = o.weit > 0 && o.weit < 1;
  o.steht = max(VORN, RB + 2 * e + 0.17);
  // flat on the board: one behind, one before the middle while it is pushed; for the turn the left one goes to the end, the right one to the near side
  const schieb = (i, q) => [q * max(0.052, lang(i) / 2 - 0.085), tief(i) - 0.055],
    wende = (i, q) => (q > 0 ? [lang(i) / 2 - 0.05, 0.01] : [-0.05, tief(i) - 0.05]),
    um1 = teil(v, E, 0.76),
    her = j ? teil(v, 0, A) : 1;
  for (const [n, q] of [
    ['l', 1],
    ['r', -1],
  ]) {
    // prettier-ignore
    const a = schieb(j, q),
      c = wende(j, q),
      vor = j ? drehen(...wende(j - 1, q), PI / 2) : a,
      p = j < 3 && um1 > 0 ? drehen(mix(a[0], c[0], um1), mix(a[1], c[1], um1), w) : [mix(vor[0], a[0], her), mix(vor[1], a[1], her)]; // prettier-ignore
    o[n][0] = o.x + p[0];
    o[n][1] = o.y + p[1];
  }
  return o;
}
GGFSTAT.zeichne('fraeskante', {
  sperr: [
    [-FW, FW, Y0, Y1],
    [-WX - 0.29, -WX + 0.29, 0, 0.39],
    [WX - 0.29, WX + 0.29, 0, 0.39],
  ],
  bau(Z) {
    const { B, d } = Z,
      h = B.h / 1000,
      R = (B.kante === 'rund' ? 6 : 3) / 1000,
      N = maschine(Z),
      { quader, zyl, dreh, platte } = N;
    // the fence in two halves, just behind the bearing; between them the cutter, behind it the hood of the vacuum
    N.teil('fest').stoff('matt');
    for (const s of [-1, 1]) {
      const [a, e] = s > 0 ? [0.026, 0.57] : [-0.57, -0.026];
      quader(a, e, RB - 0.019, RB - 0.0004, ZT + 0.0008, ZT + 0.085, '#d9b071', { f: 0.002, k: 1 });
      quader(a, e, -0.115, RB - 0.019, ZT + 0.0008, ZT + 0.0185, BIRKE, { f: 0.002, k: 1 });
      for (const x of [0.12, 0.34, 0.54]) platte('x', [[-0.105, ZT + 0.0185], [RB - 0.019, ZT + 0.0185], [RB - 0.019, ZT + 0.08]], s * x - 0.006, s * x + 0.006, BIRKE); // prettier-ignore
      N.stoff('metall');
      zyl('z', [s * 0.185, -0.078, 0], 0.012, ZT + 0.0185, ZT + 0.0205, STAHL, { seg: 14 });
      N.stoff('matt');
      zyl('z', [s * 0.185, -0.078, 0], 0.017, ZT + 0.0205, ZT + 0.046, DUNKEL, { seg: 14, f: 0.003 });
      // a comb that holds the board down: its teeth look the way the board goes
      const z = ZA + h,
        x0 = s > 0 ? 0.055 : -0.165;
      N.stoff('lack');
      quader(x0, x0 + 0.11, RB, RB + 0.017, z + 0.02, z + 0.044, '#c0692a', { f: 0.002, k: 1 });
      for (let i = 0; i < 9; i++) platte('y', [[x0 + i * 0.012, z + 0.021], [x0 + 0.0035 + i * 0.012, z + 0.021], [x0 + 0.0145 + i * 0.012, z], [x0 + 0.011 + i * 0.012, z]], RB + 0.001, RB + 0.016, '#c0692a'); // prettier-ignore
      N.stoff('matt');
      for (const x of [x0 + 0.03, x0 + 0.08]) zyl('y', [x, 0, z + 0.032], 0.009, RB + 0.017, RB + 0.029, DUNKEL, { seg: 12, f: 0.002 }); // prettier-ignore
    }
    quader(-0.045, 0.045, -0.115, -0.105, ZT + 0.0008, ZT + 0.085, BIRKE, { f: 0 });
    quader(-0.045, 0.045, -0.115, RB - 0.02, ZT + 0.079, ZT + 0.085, BIRKE, { f: 0 });
    for (const x of [-0.045, 0.039]) quader(x, x + 0.006, -0.115, RB - 0.02, ZT + 0.0008, ZT + 0.085, BIRKE, { f: 0 });
    zyl('y', [0, 0, ZT + 0.045], 0.032, -0.18, -0.115, DUNKEL, { seg: 18 });
    // the cutter: two slanted edges under a ball bearing; its zero at the plate
    N.teil('fraeser').stoff('metall');
    const P = B.kante === 'rund' ? [[RB + R + 0.001, -0.02], [RB + R + 0.001, 0], [RB + R, 0.0006], [RB + R * 0.62, R * 0.08], [RB + R * 0.29, R * 0.29], [RB + R * 0.08, R * 0.62], [RB, R]] : [[RB + R + 0.001, -0.02], [RB + R + 0.001, 0], [RB, R]]; // prettier-ignore
    dreh('z', [0, 0, 0], [[0.004, -0.02], ...P, [0.004, R + 0.0008]], '#c2c8cb', { seg: 18 });
    dreh('z', [0, 0, 0], [[0.004, R + 0.0008], [RB, R + 0.0008], [RB, R + 0.0078], [0.004, R + 0.0078]], '#e6e9ea', { seg: 20 }); // prettier-ignore
    zyl('z', [0, 0, 0], 0.0034, R + 0.0078, R + 0.0105, '#4c5357', { seg: 6 });
    for (const s of [-1, 1]) quader(s > 0 ? 0.002 : -RB - R - 0.0015, s > 0 ? RB + R + 0.0015 : -0.002, -0.0012, 0.0012, -0.018, R * 0.3, '#4c5357', { f: 0 }); // prettier-ignore
    const F = N.fertig();
    Z.dazu(Z.netz(F, 'fest'));
    d.fraeser = Z.dazu(gruppe());
    d.fraeser.add(Z.netz(F, 'fraeser'));
    sauger(Z, [0, -0.18, ZT + 0.045], [0, -1, 0], 1.12);
    wagen(Z, -WX, WY, WH);
    wagen(Z, WX, WY, WH);
    lege(stapel(Z, 5, 'roh', { rille: false, unten: 'fase', kante: 'scharf' }), 5, -WX, WY, WH, h);
    lege(stapel(Z, 3, 'roh', { rille: false, unten: 'fase' }), 3, WX, WY, WH, h);
    d.brett = werkstueck(Z, 'roh', 0.03);
    d.o = { l: [0, 0, ZA + h], r: [0, 0, ZA + h] };
    d.bevel = [0, 0, 0, 0];
    d.links = { l: [0.05, 0, ((B.unten === 'schweizer' ? 1 : -1) * B.b) / 2000], lokal: true };
    d.fahne = Z.fahne({ n: 46, farbe: '#c79f68', mass: [0.0035, 0.0018, 0.0007], leben: 0.22, streu: 0.7, weit: 0.012, g: 3 }); // prettier-ignore
    Z.dazu(d.fahne.G);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      s = d.brett,
      o = d.o,
      zwei = B.unten !== 'schweizer',
      ich = { x: 0, y: VORN, az: 180, an: [0, 0, ZT] },
      ton = { rpm: 0, last: 0, v: 0, sauger: false },
      an = was !== 'anlegen' || u > 0.075,
      zs = WH + 5 * h + h / 2;
    let fase = was === 'anlegen' ? 0 : 1,
      schnitt = 0;
    d.bevel.fill(/^(ansehen|ablegen)$/.test(was) && zwei ? 1 : 0);
    d.fraeser.position.y = ZT;
    d.fraeser.rotation.y = an ? (t * 41) % 6.283 : 0.6;
    if (an) Object.assign(ton, { rpm: 18000, last: 0.05, sauger: true });
    if (was === 'anlegen') {
      const holt = teil(u, 0.28, 0.36),
        trag = teil(u, 0.34, 0.62),
        senk = teil(u, 0.55, 0.78),
        an1 = teil(u, 0.72, 0.88), // … and against the fence
        x1 = -l / 2 - 0.045;
      ich.x = mix(mix(mix(0.02, 0.2, teil(u, 0, 0.06)), -0.85, teil(u, 0.095, 0.25)), 0.55 * x1, teil(u, 0.36, 0.6)); // prettier-ignore
      let x = -WX,
        y = WY,
        z = zs;
      if (u < 0.11) {
        const q = teil(u, 0.03, 0.07) - teil(u, 0.085, 0.11);
        ich.l = [KN[0], KN[1], KN[2] + 0.05 - 0.05 * q];
        ich.lh = DRUECKT;
        ich.oben = true;
        ich.an = KN;
      } else if (u < 0.23) ich.an = [-WX, WY, WH];
      else {
        x = mix(-WX, x1, trag);
        y = mix(mix(WY, RB + b / 2 + 0.05, trag), RB + b / 2, an1);
        z = mix(zs + 0.12 * holt, ZA + h / 2, senk) + 0.04 * sin(PI * trag);
        ich.e = s.g;
        ich.an = [x, y, z];
      }
      Z.hin(s.g, x, y, z, 0, 180);
    } else if (was === 'rundum' || was === 'zweite') {
      const erste = was === 'rundum',
        k = clamp((u - 0.02) / 0.98, 0, 1);
      umrunden(B, k, o);
      Z.hin(s.g, o.x, o.y, ZA + h / 2, -o.dreh, erste ? 180 : 0);
      const S = [0, l, l + b, 2 * l + b];
      if (erste) fase = (S[o.j] + o.weit * (o.j % 2 ? b : l)) / (2 * (l + b));
      else for (let i = 0; i < 4; i++) d.bevel[i] = i < o.j ? 1 : i === o.j ? o.weit : 0;
      schnitt = o.drin ? 1 : 0;
      Object.assign(ich, { x: 0.55 * o.x, y: o.steht, l: o.l, r: o.r, lh: FLACH, rh: FLACH, oben: true, an: [0.4 * o.x, 0.06, ZT] }); // prettier-ignore
    } else {
      // after the last side its long axis looks to him
      umrunden(B, 1, o);
      const f = zwei ? 1 : -1, // (which face lies below)
        kx = zwei && was !== 'umdrehen' ? 0 : 180,
        quer = zwei ? s.quer.userData.um : s.quer.userData.pkt,
        yk = o.y + l / 2; // its near edge
      if (was === 'umdrehen') {
        const k = teil(u, 0.1, 0.9);
        Z.hin(s.g, mix(o.x, -l / 2 - 0.045, k), mix(o.y, RB + b / 2, k) + 0.05 * sin(PI * k), ZA + h / 2 + (0.05 + l / 2) * sin(PI * k)); // prettier-ignore
        s.g.rotation.set(PI, 1.5 * PI, 0, 'YXZ');
        s.g.quaternion.slerp(_q.identity(), k);
        Object.assign(ich, { x: mix(0.55 * o.x, -0.14, k), y: mix(o.steht, VORN, k), e: k < 0.5 ? s.quer : s.g, an: [mix(o.x, -l / 2, k), 0.1, ZT + 0.1] }); // prettier-ignore
      } else if (was === 'ansehen') {
        // up with the far end, until it stands before him on the near one, the milled face to the front; the left hand holds it, the right one feels along the edge
        const a = 90 * teil(u, 0.05, 0.24),
          zu = teil(u, 0.22, 0.34),
          c = cos(a * D2R),
          n = sin(a * D2R),
          x = mix(o.x, 0.04, teil(u, 0.05, 0.3)),
          y = mix(yk - (l / 2) * c + (h / 2) * n, 0.24, zu),
          z = ZA + (l / 2) * n + (h / 2) * c + 0.03 * sin(PI * zu);
        Z.hin(s.g, x, y, z, -270, kx, f * a);
        Object.assign(ich, {
          x: mix(0.55 * o.x, 0.08, zu),
          y: mix(o.steht, VORN, zu),
          an: [x, y, z],
          e: s.quer,
          pkt: quer,
        });
        if (u > 0.36) {
          const k = 0.5 - 0.5 * cos(2 * PI * lauf(u, 0.42, 0.97));
          ich.pkt = d.links;
          ich.r = [x - b / 2 - 0.002, y - h * 0.3, z + mix(0.38, -0.32, k) * l];
          ich.rh = FUEHLT;
          ich.an = ich.r;
        }
      } else {
        const k = teil(u, 0.16, 0.66),
          sinkt = teil(u, 0.62, 0.86),
          zf = WH + 3 * h + h / 2,
          x = mix(0.04, WX, k),
          y = mix(0.24, WY, k),
          z = mix(ZA + l / 2 + 0.06 * teil(u, 0, 0.16), zf + 0.13 * (1 - sinkt), k) + 0.12 * sin(PI * k);
        Z.hin(s.g, x, y, z, -270 - 90 * k, kx, f * (90 + 90 * k));
        Object.assign(ich, { x: mix(0.08, 0.95, k), y: mix(VORN, VORN - 0.04, k), an: [x, y, z] });
        if (u < 0.92) Object.assign(ich, k < 0.5 ? { e: s.quer, pkt: quer } : { e: s.g, pkt: s.g.userData.um });
      }
    }
    s.form({ dick: B.h, raus: N0, saum: N1, bevel: d.bevel, fase, rille: 0 });
    Object.assign(ton, schnitt ? { last: 0.45, v: 2500 } : null);
    d.fahne.stelle(t, [0, RB - 0.004, ZT + 0.006], [0.25, -0.55, 0.2], schnitt);
    return { leute: [ich, null], ton };
  },
  blick(Z, was, u) {
    if (was === 'anlegen') return u < 0.52 ? [[0.2, -2.0, 1.95], [-0.26, 0.2, 0.9], 50, 'holen'] : [[-0.95, -1.05, 1.62], [-0.12, 0.12, 0.98], 42, 'an']; // prettier-ignore
    if (was === 'rundum') return u < 0.52 ? [[1.16, 0.22, 1.56], [0.02, 0.16, 1.01], 46, 'links'] : [[0.8, -0.72, 1.85], [0, 0.2, 0.98], 44, 'vorn']; // prettier-ignore
    if (was === 'umdrehen') return [[0.8, -0.72, 1.85], [0, 0.2, 0.98], 46, 'vorn'];
    if (was === 'zweite') return [[1.16, 0.22, 1.56], [0.02, 0.16, 1.01], 46, 'links'];
    if (was === 'ansehen') return u < 0.4 ? [[0.42, -1.25, 1.5], [0.02, 0.2, 1.12], 44, 'zeigen'] : [[-0.42, -0.4, 1.38], [-0.06, 0.24, 1.14], 40, 'nah']; // prettier-ignore
    return [[-0.55, -1.5, 1.7], [0.6, 0.25, 0.9], 48, 'weg'];
  },
});
// ---------------------------------------------------------------- at the bench ----------------------------------------------------------------
// By hand an edge does not come all at once behind the tool, it gets broader with every stroke: the profile (fert/fert_form.js) grows out of the sharp corner, on each side as far as it
// is – behind the tool a little more than before it. Side j as in FWERDEN.SEITE (0: +y, 1: −x, 2: −y, 3: +x).
const TOP = { unten: [90, [0, -90, -180, -270]], oben: [-90, [180, 90, 0, -90]] }; // in the vice: the face towards him, and so far each side is turned to be the upper one
function wachsen(W, B, welche) {
  const { reihen, umlauf } = FWERDEN,
    R = reihen(B),
    n = W.n,
    O = umlauf(B).ring(0),
    roh = FBRETT.roh(B),
    unten = welche === 'unten',
    art = unten ? 'bevel' : 'fase',
    i0 = R.findIndex(q => q.art === art),
    L = R.map((q, i) => i)
      .filter(i => R[i].art === art)
      .concat(unten ? R.length - 1 : i0 - 1), // (with the flat face it runs out into)
    e = max(...L.map(i => R[i].d)), // how broad it gets, seen from above
    zc = unten ? 0 : B.h,
    H = [B.b / 2, B.l / 2, B.b / 2, B.l / 2],
    // how far each place is from the side's plane, and where along that side – as it lies in the vice, in the way of the stroke
    ab = O.map(([x, y]) => [H[0] - y, H[1] + x, H[2] + y, H[3] - x]),
    bei = O.map(([x, y]) => TOP[welche][1].map(w => (x * cos(w * D2R) - y * sin(w * D2R)) / 1000)),
    F = [0, 0, 0, 0];
  // S[j] = [before the tool, behind it, where the tool is]: 0 … 1 of its breadth
  return S => {
    for (let k = 0; k < n; k++) {
      let m = 0;
      for (let j = 0; j < 4; j++) {
        const [vor, nach, p] = S[j];
        F[j] = nach + (vor - nach) * clamp((bei[k][j] - p) / 0.012 + 0.5, 0, 1);
        m = max(m, F[j] - ab[k][j] / e);
      }
      for (const i of L) {
        const { d, z } = R[i],
          x = clamp(O[k][0], d * F[1] - H[1], H[3] - d * F[3]),
          y = clamp(O[k][1], d * F[2] - H[2], H[0] - d * F[0]),
          v = i * n + k;
        W.pos[3 * v] = x / 1000;
        W.pos[3 * v + 1] = (zc + (z - zc) * m) / 1000;
        W.pos[3 * v + 2] = -y / 1000;
        W.uv[2 * v] = x / roh.l + 0.5;
        W.uv[2 * v + 1] = y / roh.b + 0.5;
      }
    }
  };
}
// the bench: its front vice at his left stands in the middle of the scene; what he clamps stands on the vice's bars, its middle at VX
const BM = { w: 1.5, d: 0.75, h: 0.9 },
  VX = 0.1,
  BX = VX - BM.w / 2 + 0.24,
  BZ = 0.86, // its plate
  BY = BM.d / 2 - 0.06, // the front of the plate: against it the board is pressed
  BU = BZ - 0.0865, // the bars it stands on
  XL = -0.9, // there the board lies before, at the other end of the bench; the tools between it and the vice: so no arm reaches through what is clamped
  XA = v3(1, 0, 0);
function bank(Z) {
  const { d, B } = Z,
    S0 = S => MODMOEBEL.hobelbank(S, { l: 1.5 }, BM);
  Z.dazu(
    Z.masch(S0, q => !/^(Vorderzange|Brett in Arbeit|Werkzeug|Späne)$/.test(q.name)),
    BX
  );
  d.zange = Z.dazu(
    Z.masch(S => {
      S.teil('Vorderzange');
      S.kasten('buche', -0.2, 0.2, BY, BY + 0.05, BZ - 0.17, BZ - 0.002, { k: 0.007, lang: 'x' });
      S.zyl('blank', [0, BY - 0.24, BZ - 0.1], 0.0135, 0.27, { ax: 'y', seg: 10 });
      for (const x of [-0.13, 0.13]) S.zyl('blank', [x, BY - 0.24, BZ - 0.1], 0.0095, 0.25, { ax: 'y', seg: 8 });
      S.dreh('schwarz', [0, BY + 0.05, BZ - 0.1], [[0.034, 0], [0.034, 0.008], [0.024, 0.014], [0.022, 0.045], [0, 0.047]], { ax: 'y', seg: 14 }); // prettier-ignore
    }),
    VX
  );
  d.hebel = Z.dazu(gruppe());
  const g = Z.masch(S => {
    S.teil('Griff');
    S.griff('buche', [-0.125, 0, 0], [0.125, 0, 0], 0.0115);
  });
  d.hebel.add(g);
  d.dick = B.h / 1000;
}
// the vice is open by `auf` (metres, 0 … AUF), its handle turned over the top with it; `an`: where his right hand is on the handle (metres from the spindle)
const AUF = 0.035;
function zange(Z, auf, an = 0.075) {
  const { d } = Z,
    w = -0.15 - (auf / AUF) * 2.75,
    y = BY + d.dick + auf;
  Z.hin(d.zange, VX, y - BY, 0);
  Z.hin(d.hebel, VX, y + 0.08, BZ - 0.1);
  d.hebel.rotation.z = w;
  return [VX - an * cos(w), y + 0.085, BZ - 0.1 - an * sin(w)];
}
// the board in the vice, side j up, `hoch` metres over the bars; w: so far it is still turned from there (degrees)
function steht(Z, g, welche, j, hoch, w = 0, x = VX, y = BY + Z.B.h / 2000) {
  const [a, T] = TOP[welche],
    { l, b } = Z.B,
    t = (T[j] + w) * D2R,
    halb = (abs(cos(t)) * b + abs(sin(t)) * l) / 2000;
  Z.hin(g, x, y, BU + halb + hoch);
  g.quaternion.setFromAxisAngle(XA, a * D2R).multiply(_q.setFromAxisAngle(HOCH, t));
  return halb;
}
// ---------------------------------------------------------------- the plane ----------------------------------------------------------------
// a place on a thing, or a direction of it, in the axes of the scene
const _w = v3();
const an = (g, x, y, z) => (GGFKIT.ort(x, y, z, _w).applyQuaternion(g.quaternion).add(g.position), [_w.x, -_w.z, _w.y]);
const nach = (g, x, y, z) => (GGFKIT.ort(x, y, z, _w).applyQuaternion(g.quaternion), [_w.x, -_w.z, _w.y]);
// a tool on its way from where it lies (p, q) to the edge, to _p and z, w: 0 … 1 – first up, then over: nothing goes through the board
function heran(g, p, q, z, w) {
  const h = w ** 1.7;
  g.position.set(mix(p.x, _p.x, h), mix(p.y, _p.y, 1 - (1 - w) ** 1.7) + 0.05 * sin(PI * w), mix(p.z, _p.z, h));
  g.quaternion.slerpQuaternions(q, z, w);
}
// a wooden plane with a horn: it goes along +x, its sole lies on z = 0, its zero is the edge of the iron
function handhobel(N) {
  const { quader, platte, rohr } = N,
    c = cos(50 * D2R),
    s = sin(50 * D2R),
    eisen = (v, a, b, d) => [[v - c * a, s * a], [v - c * b, s * b], [v - c * b + d * s, s * b + d * c], [v - c * a + d * s, s * a + d * c]]; // prettier-ignore
  N.teil('hobel').stoff('matt');
  quader(-0.135, 0.105, -0.0325, 0.0325, 0.009, 0.062, '#b0713a', { f: 0.004, k: 1 });
  quader(-0.135, 0.105, -0.0324, 0.0324, 0, 0.009, '#dcc08f', { f: 0.0012, k: 1 });
  quader(-0.034, 0.016, -0.0235, 0.0235, 0.0615, 0.0624, '#2a190c', { f: 0 }); // (the throat the shavings come out of)
  platte('y', eisen(0.0125, 0.055, 0.135, 0.011), -0.021, 0.021, '#8f5a2b');
  rohr([[0.07, 0, 0.056], [0.077, 0, 0.074], [0.088, 0, 0.092], [0.093, 0, 0.108], [0.087, 0, 0.124], [0.077, 0, 0.133], [0.07, 0, 0.134]], (t, i) => [0.018, 0.0145, 0.0135, 0.015, 0.0155, 0.011, 0.004][i], '#9c6231', { seg: 14 }); // prettier-ignore
  N.stoff('metall');
  platte('y', eisen(0, 0, 0.172, 0.0035), -0.0225, 0.0225, '#aeb5b8');
  platte('y', eisen(0.0052, 0.004, 0.15, 0.003), -0.0225, 0.0225, '#7f878b');
}
const HN = [7, 4, 2, 3], // strokes on each side
  HORN = [0.09, 0, 0.1],
  HECK = [-0.1, 0, 0.066];
// a shaving, rolled up
function locke(N) {
  const n = 22,
    P = i => {
      const a = (i / n) * 4.4 * PI,
        r = 0.0055 + (0.0065 * i) / n;
      return [r * cos(a), (0.005 * i) / n, r * sin(a)];
    };
  N.teil('locke').stoff('matt');
  for (let i = 0; i < n; i++) {
    const [x0, y0, z0] = P(i),
      [x1, y1, z1] = P(i + 1),
      V = [[x0, y0 - 0.007, z0], [x1, y1 - 0.007, z1], [x1, y1 + 0.007, z1], [x0, y0 + 0.007, z0]]; // prettier-ignore
    N.flach(V, '#e2c490');
    N.flach(V.slice().reverse(), '#cfae78');
  }
}
// n strokes, k of all of them done: where the iron is on its way, 0 … 1, how far lifted, what is there before and behind it (0 … 1 of the breadth)
function zuege(n, k, o) {
  const q = clamp(k, 0, 1) * n,
    i = min(n - 1, Math.floor(q)),
    v = q - i,
    letzt = i === n - 1;
  o.i = i;
  o.weg = v < 0.6 ? teil(v, 0.1, 0.58) : letzt ? 1 : 1 - teil(v, 0.64, 1);
  o.hoch = v < 0.1 ? (i ? 1 - v / 0.1 : 0) : v < 0.58 ? 0 : teil(v, 0.58, 0.68);
  o.vor = i / n;
  o.nach = (i + 1) / n;
  o.stoss = v > 0.1 && v < 0.58;
  o.durch = v >= 0.58;
  o.v = v;
  return o;
}
const KANTE = { art: 'kante', f: [0, -1, -0.35], n: [0, -0.2, -1] }, // over the upper edge of what stands in the vice
  HEBEL = { art: 'greif', r: 0.0115 },
  SEITLICH = [
    { art: 'kante', f: [0, -1, 0], n: [-1, 0, 0] },
    { art: 'kante', f: [0, -1, 0], n: [1, 0, 0] },
  ];
// where the left hand holds the board by its upper edge, w metres to either side: near the middle; it comes from the right end (k: 0 … 1) and leaves there – the straight way from the
// tools and to them would go through the board
const halt = (w, k) => VX + mix(0.03 - w, 0.06, k);
// off the bench and upright into the vice, the first side up: `welche` face to him
function spannen(Z, u, welche, s, ich) {
  const h = Z.B.h / 1000,
    hebt = teil(u, 0.12, 0.2),
    geht = teil(u, 0.17, 0.42),
    ab = teil(u, 0.42, 0.54),
    auf = AUF * (1 - teil(u, 0.64, 0.92)),
    y = BY + h / 2 + auf / 2,
    griff = zange(Z, auf),
    halb = steht(Z, s.g, welche, 0, 0.2 * (1 - ab), 0, VX, y),
    p = s.g.position;
  if (geht < 1) {
    _p.copy(p);
    // (it lies there with that face up)
    if (welche === 'unten') _q.setFromAxisAngle(XA, PI);
    else _q.setFromAxisAngle(HOCH, PI);
    _q.slerp(s.g.quaternion, teil(u, 0.15, 0.36));
    Z.hin(s.g, mix(XL, VX, geht), mix(0.13, y, geht), mix(BZ + h / 2, _p.y, teil(u, 0.12, 0.34)) + 0.06 * hebt * (1 - geht)); // prettier-ignore
    s.g.quaternion.copy(_q);
  }
  ich.x = mix(XL + 0.1, VX - 0.18, geht);
  ich.y = mix(0.62, 0.72, geht);
  ich.an = [p.x, -p.z, p.y];
  if (u < 0.56) {
    ich.e = s.g;
    if (welche !== 'unten') ich.pkt = s.g.userData.um;
  } else {
    ich.r = griff;
    ich.rh = HEBEL;
    ich.l = [halt(Z.B.l / 2000, 1 - teil(u, 0.88, 1)), y, p.y + halb];
    ich.lh = KANTE;
    ich.an = griff;
  }
}
// from one side of the board to the next, k: loosen, turn, tighten. → where his hands are, how far the vice is open, which way round the board still is
function wechsel(Z, k, welche, j, s, ich) {
  const { l, b } = Z.B,
    auf = AUF * (teil(k, 0.06, 0.27) - teil(k, 0.76, 0.98)),
    dreh = teil(k, 0.36, 0.66),
    halb = steht(Z, s.g, welche, j, 0.02 * sin(PI * dreh), 90 * (1 - dreh), VX, BY + Z.B.h / 2000 + auf / 2),
    griff = zange(Z, auf),
    zm = s.g.position.y,
    oben = zm + halb;
  if (k < 0.27 || k > 0.67) {
    ich.r = griff;
    ich.rh = HEBEL;
    ich.l = [halt(((TOP[welche][1][j] + (k < 0.5 ? 90 : 0)) % 180 === 0 ? l : b) / 2000, k < 0.5 ? teil(k, 0, 0.16) : 1 - teil(k, 0.78, 1)), BY + Z.B.h / 2000 + auf / 2, oben]; // prettier-ignore
    ich.lh = KANTE;
    ich.an = k < 0.5 ? griff : [VX, BY, oben];
  } else {
    // at its two ends; half-way they take it anew
    const a = 90 * dreh,
      neu = a > 45,
      w = (neu ? 90 - a : -a) * D2R,
      liegt = (TOP[welche][1][j] + (neu ? 0 : 90)) % 180 === 0,
      h = (liegt ? l : b) / 2000,
      y = BY + Z.B.h / 2000 + auf / 2;
    ich.l = [VX + h * cos(w), y, zm + h * sin(w) + 0.03];
    ich.r = [VX - h * cos(w), y, zm - h * sin(w) + 0.03];
    [ich.lh, ich.rh] = SEITLICH;
    ich.an = [VX, y, zm];
  }
  return halb;
}
GGFSTAT.zeichne('hobel', {
  sperr: [
    [BX - 0.75, BX + 0.75, -0.375, 0.375],
    [VX - 0.2, VX + 0.2, 0.3, 0.44],
  ],
  bau(Z) {
    const { B, d } = Z,
      N = Z.neu();
    bank(Z);
    handhobel(N);
    locke(N);
    // the pencil line round the lower side, and the one on the edge
    const e = B.tief / 1000 / Math.tan(B.winkel * D2R),
      l = B.l / 2000,
      b = B.b / 2000,
      t = B.tief / 1000,
      h = B.h / 2000,
      G = '#4d525a';
    N.stoff('matt');
    for (const [j, q] of [
      [0, 1],
      [2, -1],
    ]) {
      // prettier-ignore
      N.teil('strich' + j);
      N.quader(-l, l, q * (b - e) - 0.0006, q * (b - e) + 0.0006, -h - 0.0003, -h + 0.001, G, { f: 0 });
      N.quader(-l + 0.003, l - 0.003, q * b - 0.0004, q * b + 0.0002 * q + 0.0002, -h + t - 0.0006, -h + t + 0.0006, G, { f: 0 }); // prettier-ignore
    }
    for (const [j, q] of [
      [1, -1],
      [3, 1],
    ]) {
      // prettier-ignore
      N.teil('strich' + j);
      N.quader(q * (l - e) - 0.0006, q * (l - e) + 0.0006, -b, b, -h - 0.0003, -h + 0.001, G, { f: 0 });
      N.quader(q * l - 0.0004, q * l + 0.0002 * q + 0.0002, -b + 0.003, b - 0.003, -h + t - 0.0006, -h + t + 0.0006, G, { f: 0 }); // prettier-ignore
    }
    const F = N.fertig();
    d.brett = werkstueck(Z, 'roh');
    d.kante = wachsen(d.brett.W, B, 'unten');
    d.S = [0, 1, 2, 3].map(() => [0, 0, 0]);
    d.strich = d.S.map((q, j) => Z.netz(F, 'strich' + j));
    d.brett.g.add(...d.strich);
    d.hobel = Z.dazu(gruppe());
    d.hobel.add(Z.netz(F, 'hobel'));
    d.locken = GGFKIT.viele(GGFKIT.ausNetz(F, 'locke'), 40);
    Z.dazu(d.locken.G);
    d.fahne = Z.fahne({ n: 26, farbe: '#d9b983', mass: [0.006, 0.0025, 0.0006], leben: 0.55, streu: 0.5, weit: 0.02 });
    Z.dazu(d.fahne.G);
    d.o = {};
    d.e = e;
    const z = FNETZ.zufall(5);
    d.liegt = Array.from({ length: 40 }, () => [z(), z(), z(), z()]);
    // how the plane lies when it rests: on its side; and how it goes: tilted as the edge is
    const L = Math.hypot(e, t),
      auf = v3(0, t / L, -e / L);
    d.ruhe = [-0.42, 0.13, BZ + 0.0325];
    d.pRuhe = GGFKIT.ort(...d.ruhe);
    d.qRuhe = GGFKIT.q4(v3(1, 0, 0), v3(0, 0, 1), v3(0, -1, 0));
    d.qGeht = GGFKIT.q4(v3(1, 0, 0), auf, v3(1, 0, 0).cross(auf));
    d.auf = [e / L, t / L];
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      h = B.h / 1000,
      l = B.l / 1000,
      b = B.b / 1000,
      s = d.brett,
      o = d.o,
      tief = B.tief / 1000,
      R = { spannen: 0, stossen: 1, stirn: 2, rest: 3, fertig: 4 }[was],
      ich = { x: -0.32, y: 0.7, az: 180, an: [VX, BY, 1] },
      Y = BY + h / 2;
    let seite = 0, // which one is up
      k = -1, // the plane at work: how much of its strokes
      n = HN[0],
      nimmt = 0, // how far the plane is on its way from where it lies
      greift = false, // (the hands are there first)
      drueben = 0; // he stands where he planes, 0: before the vice
    // ---- the board and the vice ----
    if (R === 0) spannen(Z, u, 'unten', s, ich);
    else if (R === 1) {
      steht(Z, s.g, 'unten', 0, 0);
      zange(Z, 0);
      greift = true;
      nimmt = teil(u, 0.045, 0.15);
      drueben = teil(u, 0, 0.08);
      k = lauf(u, 0.15, 0.99);
    } else if (R < 4) {
      const m = R === 2 ? 0 : min(1, Math.floor(u * 2)),
        v = R === 2 ? u : u * 2 - m,
        [A, C, E] = R === 2 ? [0.105, 0.45, 0.595] : [0.16, 0.49, 0.7]; // the plane is down, the vice is tight, the plane is at the edge
      seite = R === 2 ? 1 : 2 + m;
      n = HN[seite];
      nimmt = v < 0.4 ? 1 - teil(v, 0, A) : teil(v, C + 0.04, E);
      greift = v > C;
      drueben = v < 0.3 ? 1 - teil(v, A - 0.03, A + 0.07) : teil(v, C - 0.02, C + 0.08);
      if (v < E) wechsel(Z, lauf(v, A, C), 'unten', seite, s, ich);
      else steht(Z, s.g, 'unten', seite, 0);
      if (v >= E) zange(Z, 0);
      if (v >= E - 0.0001) k = lauf(v, E, 0.99);
      if (v < A) {
        k = 1;
        seite -= 1;
        n = HN[seite];
        steht(Z, s.g, 'unten', seite, 0);
        zange(Z, 0);
      }
    } else {
      // out of the vice, over with its upper edge towards him, and down on the bench: the good face looks up
      const legt = teil(u, 0.32, 0.56),
        auf = AUF * teil(u, 0.18, 0.27),
        raus = teil(u, 0.28, 0.39),
        griff = zange(Z, auf);
      seite = 3;
      nimmt = 1 - teil(u, 0, 0.14);
      drueben = 1 - teil(u, 0.1, 0.2);
      const halb = steht(Z, s.g, 'unten', 3, 0.16 * raus, 0, VX, Y + auf / 2),
        p = s.g.position;
      if (u < 0.14) {
        k = 1;
        n = HN[3];
      }
      if (u < 0.275) {
        ich.r = griff;
        ich.rh = HEBEL;
        ich.l = [halt(b / 2, teil(u, 0.12, 0.2)), Y + auf / 2, p.y + halb];
        ich.lh = KANTE;
      } else {
        // … there it lies as if it floated; then the fingers go under it
        const hoch = teil(u, 0.82, 0.95),
          w = teil(u, 0.34, 0.54);
        _p.copy(p);
        _q.setFromAxisAngle(HOCH, TOP.unten[1][3] * D2R);
        s.g.quaternion.slerp(_q, w);
        Z.hin(s.g, mix(VX, XL + 0.12, legt), mix(-_p.z, BY - l / 2 - 0.005, legt), mix(_p.y, BZ + h / 2, teil(u, 0.38, 0.58)) + 0.12 * sin(PI * legt) + 0.12 * hoch); // prettier-ignore
        if (hoch) s.g.quaternion.premultiply(_q.setFromAxisAngle(XA, 0.22 * hoch));
        ich.x = mix(VX - 0.18, XL + 0.14, legt);
        ich.y = mix(0.72, 0.58, legt);
        ich.an = [s.g.position.x, -s.g.position.z, s.g.position.y];
        if (u > 0.6 && u < 0.74) {
          ich.l = [XL + 0.12 + b / 2 + 0.1, 0.2, BZ];
          ich.r = [XL + 0.12 - b / 2 - 0.1, 0.2, BZ];
          ich.lh = ich.rh = FLACH;
        } else {
          ich.e = s.quer;
        }
      }
    }
    // ---- how far the four sides are ----
    d.S.forEach((q, j) => {
      const da = R === 4 || j < seite ? 1 : 0;
      q[0] = q[1] = da;
      q[2] = 0;
    });
    const g = d.hobel,
      L = seite % 2 ? b : l,
      zo = BU + (seite % 2 ? l : b);
    Z.hin(g, ...d.ruhe);
    g.quaternion.copy(d.qRuhe);
    let f = 0;
    if (k >= 0) {
      zuege(n, k, o);
      f = o.durch || o.stoss ? o.nach : max(o.vor, 0.02);
      const x = VX + mix(-L / 2 - 0.02, L / 2 + 0.02, o.weg);
      Object.assign(d.S[seite], [o.vor, o.nach, o.durch ? 9 : o.v < 0.1 ? -9 : x - VX]);
      const hub = 0.035 * o.hoch;
      _p.copy(GGFKIT.ort(x, BY + h - (tief * f) / 2 + d.auf[0] * hub, zo - (d.e * f) / 2 + d.auf[1] * hub, _w));
    } else {
      const x = VX - L / 2 - 0.02;
      GGFKIT.ort(x, BY + h, zo, _p);
    }
    if (nimmt > 0 || k >= 0 || greift) {
      const w = nimmt;
      heran(g, d.pRuhe, d.qRuhe, d.qGeht, w);
      ich.l = an(g, ...HORN);
      ich.lh = Object.assign(d.lh || (d.lh = {}), { art: 'greif', r: 0.0145, f: nach(g, 0.9, -0.1, -0.3), n: nach(g, 0.1, -1, 0) }); // prettier-ignore
      ich.r = an(g, ...HECK);
      ich.rh = Object.assign(d.rh || (d.rh = {}), { art: 'rund', r: 0.028, f: nach(g, 0.75, -0.45, -0.5), n: nach(g, 0, -0.35, -1) }); // prettier-ignore
      ich.e = null;
      ich.az = 180 - 34 * w;
      ich.an = [g.position.x + 0.05, -g.position.z, g.position.y];
    }
    if (R && (R < 4 || u < 0.275)) {
      ich.x = mix(VX - 0.18, VX - 0.4 + 0.5 * (g.position.x - VX), drueben);
      ich.y = 0.72;
    }
    // ---- two shavings a stroke: they roll up out of the throat, then they lie about ----
    const vorher = R === 4 ? HN[0] + HN[1] + HN[2] + HN[3] : HN.reduce((q, m, j) => q + (j < seite ? m : 0), 0);
    let z = 0;
    const locke = (x, y, zz, m, gross, w) => {
      const r = d.liegt[m % 40];
      _q.setFromAxisAngle(HOCH, 6.28 * r[2]).multiply(_q2.setFromAxisAngle(XA, w));
      d.locken.setz(z++, GGFKIT.ort(x, y, zz, _p), _q, gross * (0.85 + 0.5 * r[3]));
    };
    const fort = (m, v) => {
      // where shaving m lies, or on its way there (v < 1) from the plane
      const r = d.liegt[m % 40],
        bank = m % 5 === 1,
        x = VX + (bank ? -0.42 + 0.58 * r[0] : -0.28 + 0.6 * r[0]),
        y = bank ? BY - 0.07 - 0.16 * r[1] : BY + 0.17 + 0.34 * r[1],
        zu = bank ? BZ + 0.011 : 0.011;
      if (v >= 1) return locke(x, y, zu, m, 1, 0.4 * r[2]);
      const [x0, y0, z0] = an(g, -0.005, 0, 0.075),
        q = v * v;
      locke(mix(x0, x, v), mix(y0, y, v), mix(z0, zu, q) + 0.05 * sin(PI * v), m, 1, 5 * v);
    };
    for (let m = 0; m < 2 * vorher; m++) fort(m, 1);
    if (k >= 0 && nimmt === 1) {
      for (let m = 0; m < 2 * o.i; m++) fort(2 * vorher + m, 1);
      for (const m of [0, 1]) {
        if (o.durch) fort(2 * (vorher + o.i) + m, clamp((o.v - 0.6) / 0.38, 0, 1));
        else if (o.stoss && o.weg > 0.05) {
          const [x, y, zz] = an(g, -0.008 + 0.018 * m, 0.008 - 0.016 * m, 0.066 + 0.016 * o.weg);
          locke(x, y, zz, 2 * (vorher + o.i) + m, 0.35 + 0.75 * o.weg, 7 * o.weg);
        }
      }
    }
    d.locken.zahl(z);
    d.fahne.stelle(t, an(g, 0, 0, 0.07), [0.15, 0.35, 0.5], k >= 0 && o.stoss ? 1 : 0);
    s.form({ dick: B.h, raus: N0, saum: N1, bevel: N1, fase: 1, rille: 1 });
    d.kante(d.S);
    for (const a of ['position', 'uv']) s.g.children[0].geometry.attributes[a].needsUpdate = true;
    d.strich.forEach((q, j) => (q.visible = d.S[j][1] < 0.97 || (j === seite && k >= 0 && !o.durch)));
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'spannen') return [[1.1, 1.2, 1.66], [-0.2, 0.25, 0.95], 48, 'spannen'];
    if (was === 'stossen') return u < 0.42 ? [[1.12, 0.3, 1.62], [-0.06, 0.4, 1.13], 45, 'stossen'] : [[0.76, 0.64, 1.36], [0.1, 0.34, 1.02], 36, 'nah']; // prettier-ignore
    if (was === 'stirn') return [[1.05, 0.95, 1.6], [0.0, 0.32, 1.05], 44, 'stirn'];
    if (was === 'rest') return [[-0.4, -1.25, 1.78], [-0.08, 0.3, 1.05], 47, 'rest'];
    return u < 0.6 ? [[1.1, 1.2, 1.66], [-0.24, 0.25, 0.95], 48, 'raus'] : [[-0.26, -0.64, 1.18], [-0.77, 0.08, 0.93], 40, 'schwebt']; // prettier-ignore
  },
});
// ---------------------------------------------------------------- file and block ----------------------------------------------------------------
// both work with their lower face, z = 0, their zero in its middle; the file points along +x
function feilzeug(N) {
  const { platte, dreh, quader, zyl } = N,
    U = (w, v) => [[-0.128, -w], [0.095, -w], [0.128, -w * v], [0.128, w * v], [0.095, w], [-0.128, w]]; // prettier-ignore
  N.teil('feile').stoff('metall');
  platte('z', U(0.0125, 0.55), 0, 0.0045, '#7b8388');
  platte('z', U(0.0085, 0.5), 0.0045, 0.0068, '#8a9297');
  zyl('x', [0, 0, 0.0035], 0.0042, -0.155, -0.127, '#8a9297', { seg: 8 });
  dreh(
    'x',
    [0, 0, 0.0035],
    [
      [0.0095, -0.158],
      [0.0115, -0.157],
      [0.0115, -0.147],
      [0.0095, -0.146],
    ],
    '#b9bec1',
    { seg: 16 }
  );
  N.stoff('lack');
  dreh('x', [0, 0, 0.0035], [[0.002, -0.268], [0.011, -0.265], [0.0155, -0.252], [0.0165, -0.232], [0.014, -0.205], [0.0125, -0.185], [0.0142, -0.165], [0.0115, -0.157]], '#c9893f', { seg: 18, weich: 1 }); // prettier-ignore
  N.teil('klotz').stoff('matt');
  quader(-0.08, 0.08, -0.034, 0.034, 0.0012, 0.04, '#c49a63', { f: 0.004, k: 1 });
  quader(-0.08, 0.08, -0.0342, 0.0342, 0, 0.0014, '#8c5b34', { f: 0 });
  for (const v of [-1, 1]) quader(-0.08, 0.08, v > 0 ? 0.0338 : -0.0352, v > 0 ? 0.0352 : -0.0338, 0, 0.024, '#8c5b34', { f: 0 }); // prettier-ignore
}
const FN = [5, 3, 2, 2]; // strokes of the file on each side
GGFSTAT.zeichne('feile', {
  sperr: [
    [BX - 0.75, BX + 0.75, -0.375, 0.375],
    [VX - 0.2, VX + 0.2, 0.3, 0.44],
  ],
  bau(Z) {
    const { B, d } = Z,
      N = Z.neu();
    bank(Z);
    feilzeug(N);
    const F = N.fertig(),
      w = (FBRETT.schraeg(B) * PI) / 180,
      auf = v3(0, sin(w), -cos(w)),
      f = v3(cos(0.42), 0, 0).addScaledVector(v3(1, 0, 0).cross(auf), sin(0.42)); // aslant over the edge, its tip away from him
    d.brett = werkstueck(Z, 'roh');
    d.kante = wachsen(d.brett.W, B, 'oben');
    d.S = [0, 1, 2, 3].map(() => [0, 0, 0]);
    d.auf = [cos(w), sin(w)]; // towards him, up
    d.breit = B.kante === 'rund' ? [0.0035, 0.0035] : [((B.kante === 'fase' ? 3 : 1) / 1000) * Math.tan(w), (B.kante === 'fase' ? 3 : 1) / 1000]; // prettier-ignore
    // (the file lies on its tip and on the belly of its handle)
    for (const [k, x, y, z, a, ky] of [
      ['feile', -0.37, 0.24, 0.005, 3, -2.1],
      ['klotz', -0.44, 0.1, 0.0004, -12, 0],
    ]) {
      const g = (d[k] = Z.dazu(gruppe(), x, y, BZ + z, a, 0, ky));
      g.add(Z.netz(F, k));
      g.userData.ruhe = { p: g.position.clone(), q: g.quaternion.clone() };
    }
    d.qFeile = GGFKIT.q4(f, auf, f.clone().cross(auf));
    d.qKlotz = GGFKIT.q4(v3(1, 0, 0), auf, v3(1, 0, 0).cross(auf));
    d.f = f;
    d.fahne = Z.fahne({ n: 60, farbe: '#d8b984', mass: [0.0014, 0.0011, 0.0009], leben: 0.6, streu: 0.22, weit: 0.05 });
    Z.dazu(d.fahne.G);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      h = B.h / 1000,
      l = B.l / 1000,
      b = B.b / 1000,
      s = d.brett,
      R = { spannen: 0, feilen: 1, weiter: 2, rest: 3, klotz: 4, fertig: 5 }[was],
      ich = { x: VX - 0.18, y: 0.72, az: 180, an: [VX, BY, 1] };
    let seite = 0,
      fe = 0, // the file: 0 … 1 through its strokes, how far it is in the hand
      nf = 0,
      kl = 0,
      nk = 0,
      greift = 0, // (the hands are at the file, at the block, before it moves)
      drueben = 0; // he stands where he files, 0: before the vice
    if (R === 0) spannen(Z, u, 'oben', s, ich);
    else if (R === 5) seite = 3;
    else {
      const m = R === 3 ? min(1, Math.floor(u * 2)) : 0,
        v = R === 3 ? u * 2 - m : u;
      seite = [0, 0, 1, 2 + m, 3][R];
      if (R === 1) {
        nf = teil(v, 0.05, 0.17) - teil(v, 0.88, 1);
        drueben = teil(v, 0, 0.09) - teil(v, 0.92, 1);
        greift = v < 0.5 ? 1 : 0;
        fe = lauf(v, 0.17, 0.88);
      } else if (R === 4) {
        fe = 1;
        nk = teil(v, 0.07, 0.25) - teil(v, 0.82, 1);
        drueben = teil(v, 0, 0.12) - teil(v, 0.86, 1);
        greift = v < 0.5 ? 2 : 0;
        kl = lauf(v, 0.25, 0.82);
      } else {
        if (v < 0.36) wechsel(Z, lauf(v, 0.01, 0.35), 'oben', seite, s, ich);
        nf = teil(v, 0.41, 0.56) - teil(v, 0.85, 1);
        drueben = teil(v, 0.35, 0.47) - teil(v, 0.89, 1);
        fe = lauf(v, 0.56, 0.85);
        greift = v > 0.36 && v < 0.6 ? 1 : 0;
      }
      if (R === 1 || R === 4 || v >= 0.36) {
        steht(Z, s.g, 'oben', seite, 0);
        zange(Z, 0);
      }
    }
    const L = seite % 2 ? b : l,
      zo = BU + (seite % 2 ? l : b),
      n = FN[seite],
      q = fe * n,
      i = min(n - 1, Math.floor(q)),
      v = q - i,
      weg = v < 0.62 ? teil(v, 0.04, 0.6) : i === n - 1 ? 1 : 1 - teil(v, 0.66, 1),
      hoch = v < 0.62 ? 0 : sin(PI * lauf(v, 0.62, i === n - 1 ? 1.4 : 1)),
      f = fe >= 1 ? 1 : (i + (v < 0.62 ? weg : 1)) / n;
    d.S.forEach(
      (e, j) => (e[0] = e[1] = R === 5 || j < seite || (j === seite && f) ? (j === seite && R < 5 ? f : 1) : 0)
    );
    if (R === 0) for (const e of d.S) e[0] = e[1] = 0;
    // the middle of the chamfer as broad as it is, x metres from the middle of the side
    const auf = (x, hub, w) => GGFKIT.ort(VX + x, BY + h - (d.breit[0] * f) / 2 + d.auf[0] * hub, zo - (d.breit[1] * f) / 2 + d.auf[1] * hub, w); // prettier-ignore
    const lage = (g, w, qz) => heran(g, g.userData.ruhe.p, g.userData.ruhe.q, qz, w);
    auf(mix(-0.3, 0.3, weg) * L, 0.02 * hoch + 0.0002, _p).addScaledVector(d.f, mix(-0.075, 0.075, weg));
    lage(d.feile, nf, d.qFeile);
    const w = 0.5 - 0.5 * cos(PI * 6 * kl);
    auf(mix(-0.5, 0.5, w) * (L - 0.1), 0.0002, _p);
    lage(d.klotz, nk, d.qKlotz);
    if (nf > 0 || greift === 1) {
      const g = d.feile;
      ich.r = an(g, -0.215, 0, 0.0035);
      ich.rh = Object.assign(d.rh || (d.rh = {}), { art: 'greif', r: 0.0145, f: nach(g, 0.1, -1, -0.15), n: nach(g, 0, -0.1, -1) }); // prettier-ignore
      ich.l = an(g, 0.095, 0.01, 0.007);
      ich.lh = Object.assign(d.lh || (d.lh = {}), { art: 'rund', r: 0.014, f: nach(g, 0.35, -1, -0.25), n: nach(g, 0, -0.2, -1) }); // prettier-ignore
      ich.az = 180 - 28 * nf;
      ich.an = [g.position.x + 0.03, -g.position.z, g.position.y];
    } else if (nk > 0 || greift === 2) {
      const g = d.klotz;
      ich.r = an(g, -0.044, 0, 0.038);
      ich.l = an(g, 0.046, 0, 0.038);
      const f = nach(g, 0.1, -1, -0.12),
        n = nach(g, 0, -0.1, -1);
      ich.rh = Object.assign(d.kr || (d.kr = {}), { art: 'rund', r: 0.028, f, n });
      ich.lh = Object.assign(d.kl || (d.kl = {}), { art: 'rund', r: 0.028, f, n });
      ich.an = [g.position.x, -g.position.z, g.position.y];
    }
    if (R && R < 5) ich.x = mix(VX - 0.18, R === 4 ? VX - 0.12 + 0.5 * (d.klotz.position.x - VX) : VX - 0.4 + 0.35 * (d.feile.position.x - VX), drueben); // prettier-ignore
    const reibt = (nf === 1 && v < 0.62) || (nk === 1 && kl < 1);
    d.fahne.stelle(t, nf === 1 ? an(d.feile, mix(0.075, -0.075, weg), 0, 0) : an(d.klotz, 0, 0, 0), [0, 0.12, -0.1], reibt ? 1 : 0); // prettier-ignore
    if (R === 5) {
      // out of the vice; it stands on the bench, he feels along the edge
      const auf5 = AUF * teil(u, 0.06, 0.16),
        raus = teil(u, 0.2, 0.32),
        geht = teil(u, 0.26, 0.45),
        ab = teil(u, 0.38, 0.5),
        halb = steht(Z, s.g, 'oben', 3, 0.2 * raus, 0, VX, BY + h / 2 + auf5 / 2),
        griff = zange(Z, auf5),
        p = s.g.position,
        x = mix(VX, XL + 0.04, geht),
        y = mix(BY + h / 2 + auf5 / 2, 0.17, geht),
        z = mix(p.y, BZ + l / 2 + 0.12 * (1 - ab), geht);
      Z.hin(s.g, x, y, z);
      // (turned round on the way: now the filed side looks to the front)
      s.g.quaternion.premultiply(_q.setFromAxisAngle(HOCH, PI * geht));
      ich.x = mix(VX - 0.18, XL + 0.09, geht);
      ich.y = mix(0.72, 0.6, geht);
      ich.an = [x, y, z];
      if (u < 0.165) {
        ich.r = griff;
        ich.rh = HEBEL;
        ich.l = [halt(b / 2, teil(u, 0, 0.08)), y, z + halb];
        ich.lh = KANTE;
      } else {
        ich.e = geht < 0.72 ? s.gegen : s.quer;
        if (u > 0.5) {
          const c = 0.5 - 0.5 * cos(2 * PI * lauf(u, 0.56, 0.98));
          ich.pkt = d.links || (d.links = { l: [0.05, 0, B.b / 2000], lokal: true });
          ich.r = [x - b / 2 - 0.002, y - h * 0.3, z + mix(0.38, -0.3, c) * l];
          ich.rh = FUEHLT;
          ich.an = ich.r;
        }
      }
    }
    s.form({ dick: B.h, raus: N0, saum: N1, bevel: B.unten === 'schweizer' ? N0 : N1, fase: 1, rille: 0 });
    d.kante(d.S);
    for (const a of ['position', 'uv']) s.g.children[0].geometry.attributes[a].needsUpdate = true;
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    if (was === 'spannen') return [[1.1, 1.2, 1.66], [-0.2, 0.25, 0.95], 48, 'spannen'];
    if (was === 'feilen') return u < 0.5 ? [[1.12, 0.3, 1.62], [-0.06, 0.4, 1.13], 45, 'feilen'] : [[0.3, 0.0, 1.72], [0.05, 0.34, 1.0], 42, 'nah']; // prettier-ignore
    if (was === 'klotz') return [[0.85, 0.75, 1.42], [0.04, 0.34, 1.04], 40, 'klotz'];
    if (was === 'weiter') return [[1.05, 0.95, 1.6], [0.0, 0.32, 1.05], 44, 'weiter'];
    if (was === 'rest') return [[-0.4, -1.25, 1.78], [-0.08, 0.3, 1.05], 47, 'rest'];
    return [[0.1, -1.15, 1.7], [-0.42, 0.26, 1.03], 50, 'fertig'];
  },
});
// ---------------------------------------------------------------- the sander ----------------------------------------------------------------
// The board lies on a block with a mat, so that the disc comes to its edges, too. Its two faces are nets of small fields over it: each is as the router (or the water) left it until
// the disc has been there.
const TT = FMWERK.TISCH,
  KLOTZ = 0.078, // so high is the block
  ZB = TT.h + KLOTZ, // there the board lies
  YB = 0.02,
  STEHT = TT.d / 2 + 0.24,
  DISC = 0.0022, // the disc of paper sticks on the sander's own
  RUHE = [-0.44, 0.035], // there the sander stands meanwhile, the discs and the cloth lie before it
  VORRAT = [-0.42, 0.215];
const feld = (N, x0, x1, y0, y1, z, auf, uv) => {
  const a = max(1, Math.round((x1 - x0) / 9)),
    c = max(1, Math.round((y1 - y0) / 9)),
    o = N.pos.length / 3;
  for (let j = 0; j <= c; j++)
    for (let i = 0; i <= a; i++) {
      const x = x0 + ((x1 - x0) * i) / a,
        y = y0 + ((y1 - y0) * j) / c;
      N.pos.push(x / 1000, z / 1000, -y / 1000);
      N.nor.push(0, auf, 0);
      N.uv.push(x / uv.l + 0.5, y / uv.b + 0.5);
      N.col.push(1, 1, 1);
      N.xy.push([x, y]);
    }
  for (let j = 0; j < c; j++)
    for (let i = 0; i < a; i++) {
      const p = o + j * (a + 1) + i,
        q = [p, p + 1, p + a + 2, p, p + a + 2, p + a + 1];
      if (auf < 0) q.reverse();
      N.idx.push(...q);
    }
};
// one face of the board; bahnen: the ways over it (FHANDW.bahn). → setz([k, k …]) how far each of them is, with the colours before, between and at last
function flaeche(Z, auf, bahnen, vor) {
  const { B } = Z,
    N = { pos: [], nor: [], uv: [], col: [], idx: [], xy: [] },
    R = FBRETT.roh(B),
    z = auf * (B.h / 2 + 0.12),
    l = B.l / 2,
    b = B.b / 2;
  if (auf > 0) {
    const i = B.rille ? B.ra + B.rr + 0.6 : B.kante === 'rund' ? 6.4 : 3.4;
    feld(N, -l + i, l - i, -b + i, b - i, z, auf, R);
    if (B.rille) {
      const a = B.kante === 'rund' ? 6.4 : 3.4,
        c = B.ra - B.rr - 0.6;
      feld(N, -l + a, l - a, b - c, b - a, z, auf, R);
      feld(N, -l + a, l - a, -b + a, -b + c, z, auf, R);
      feld(N, l - c, l - a, -b + c, b - c, z, auf, R);
      feld(N, -l + a, -l + c, -b + c, b - c, z, auf, R);
    }
  } else {
    const i = (B.unten === 'schweizer' ? B.tief / Math.tan(B.winkel * D2R) : B.unten === 'rund' ? 6 : 3) + 0.4;
    feld(N, -l + i, l - i, -b + i, b - i, z, auf, R);
  }
  const n = N.xy.length,
    col = Float32Array.from(N.col),
    // when the disc comes to each place (on its face the board is turned over: its y the other way round)
    wann = bahnen.map(Q => {
      const W = new Float32Array(n).fill(9),
        r2 = (Q.w / 2) ** 2;
      for (let k = 0; k <= 260; k++) {
        const [x, y] = FHANDW.auf(Q, k / 260);
        for (let i = 0; i < n; i++)
          if (W[i] > 8 && (N.xy[i][0] - x) ** 2 + (N.xy[i][1] * auf - y) ** 2 < r2) W[i] = k / 260;
      }
      return W;
    }),
    spur = N.xy.map(([x, y]) => (vor === 'nass' ? 0.97 + 0.05 * sin(x * 1.7 + y * 2.3) * sin(y * 1.1 - x * 0.7) : 0.95 + 0.055 * sin(y * 0.21) + 0.02 * sin(x * 0.9 + y))), // prettier-ignore
    geo = FSTOFF.geo({ pos: Float32Array.from(N.pos), nor: Float32Array.from(N.nor), uv: Float32Array.from(N.uv), col, idx: Uint32Array.from(N.idx) }), // prettier-ignore
    m = GGFKIT.netz(geo, holz(Z, 'fein'), 'flaeche'),
    A = geo.attributes.color,
    F = [0.86, 0.75, 0.61];
  A.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = false;
  let alt = '';
  return {
    m,
    // farben: one more than there are ways, each [r, g, b, how much of the tracks one still sees]
    setz(K, farben) {
      const key = K.map(k => k.toFixed(3)).join();
      if (key === alt) return;
      alt = key;
      for (let i = 0; i < n; i++) {
        let c = farben[0];
        K.forEach((k, j) => k > 0 && k >= wann[j][i] && (c = farben[j + 1]));
        const s = 1 + (spur[i] - 1) * c[3];
        for (let q = 0; q < 3; q++) col[3 * i + q] = F[q] * c[q] * s;
      }
      A.needsUpdate = true;
    },
  };
}
// a cord or a hose that hangs anew in every picture
function leitung(Z, n, seg, farbe) {
  const N = FKABEL.netz(n, seg, farbe),
    m = GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), 'leitung');
  for (const a of ['position', 'normal']) m.geometry.attributes[a].setUsage(THREE.DynamicDrawUsage);
  Z.dazu(m);
  return {
    P: new Float64Array(3 * n),
    haut(r) {
      FKABEL.haut(N, this.P, r);
      m.geometry.attributes.position.needsUpdate = m.geometry.attributes.normal.needsUpdate = true;
    },
  };
}
const SD = 0.0165, // the hose, the cord
  KD = 0.0036,
  NL = 56;
function schleifplatz(Z, vor) {
  const { B, d } = Z,
    h = B.h / 1000,
    T = FMWERK.tisch(),
    N = Z.neu(),
    { quader, zyl } = N;
  Z.dazu(Z.netz(T, 'tisch'));
  Z.dazu(Z.netz(T, 'sauger'));
  N.teil('klotz').stoff('matt');
  quader(-0.13, 0.13, YB - 0.08, YB + 0.08, TT.h, ZB - 0.004, '#c7a068', { f: 0.004 });
  quader(-0.135, 0.135, YB - 0.085, YB + 0.085, ZB - 0.004, ZB, '#2e3a35', { f: 0.001, k: 1 });
  // the sander's own disc with its burrs, a disc of 120 and one of 180, a few more of them in a pile
  N.teil('teller');
  zyl('z', [0, 0, 0], 0.0751, -0.0006, 0.0034, '#1f2325', { seg: 40, f: 0 });
  for (const [k, c] of [
    ['s120', '#a5572f'],
    ['s180', '#d9cba6'],
  ]) {
    N.teil(k);
    zyl('z', [0, 0, 0], 0.075, -DISC, -DISC + 0.0008, c, { seg: 40, f: 0 });
    zyl('z', [0, 0, 0], 0.0748, -DISC + 0.0008, -0.0007, '#d8d3c6', { seg: 40, f: 0 });
  }
  N.teil('vorrat');
  for (let i = 0; i < 5; i++) zyl('z', [0.004 * sin(i * 2.4), 0.004 * cos(i * 1.7), 0], 0.075, i * 0.0017, i * 0.0017 + 0.0015, i % 2 ? '#d8d3c6' : '#d9cba6', { seg: 32, f: 0 }); // prettier-ignore
  // paper round a dowel, a folded cloth, dust
  N.teil('holz');
  zyl('x', [0, 0, 0], 0.0044, -0.062, 0.062, '#d9b884', { seg: 12 });
  zyl('x', [0, 0, 0], (B.rr / 1000) * 0.95, -0.04, 0.04, vor === 'nass' ? '#cdbb92' : '#9c5a35', { seg: 16, f: 0 });
  N.teil('tuch');
  quader(-0.075, 0.075, -0.05, 0.05, 0, 0.007, '#c4ccd1', { f: 0.003, k: 1 });
  quader(-0.073, 0.074, -0.049, 0.048, 0.0068, 0.0145, '#b7c0c6', { f: 0.004, k: 1 });
  const z = FNETZ.zufall(23),
    l = B.l / 2000,
    b = B.b / 2000;
  N.teil('staub');
  for (let i = 0; i < 170; i++) {
    const rand = i < 90,
      s = z() < 0.5 ? -1 : 1,
      laengs = z() < 0.6,
      q = (z() - 0.5) * 2,
      r = B.ra / 1000 + (z() - 0.5) * 0.006,
      [x, y] = rand ? (laengs ? [q * (l - r), s * (b - r)] : [s * (l - r), q * (b - r)]) : [q * l * 0.94, (z() - 0.5) * 1.9 * b], // prettier-ignore
      u = rand && B.rille ? h / 2 - B.rt / 1000 + 0.0004 : h / 2 + 0.0002,
      g = 0.0011 + 0.0013 * z();
    quader(x, x + g, y, y + g, u, u + g * 0.5, '#efe0c2', { f: 0 });
  }
  const F = N.fertig();
  Z.dazu(Z.netz(F, 'klotz'));
  d.brett = werkstueck(Z, 'roh');
  d.brett.form({ dick: B.h, raus: N0, saum: N1, bevel: N1, fase: 1, rille: 1 });
  d.Q = FHANDW.bahn(B, 150, 42);
  d.W = FHANDW.bahn(B, 118, 34);
  d.oben = flaeche(Z, 1, [d.Q, d.W], vor);
  d.unten = flaeche(Z, -1, [d.Q, d.W], vor);
  d.staub = Z.netz(F, 'staub');
  d.brett.g.add(d.oben.m, d.unten.m, d.staub);
  const S = (d.geraet = Z.dazu(gruppe()));
  S.add(GGFKIT.setz(Z.netz(FMWERK.schleifer(), 'schleifer'), 0, 0, 0), Z.netz(F, 'teller'));
  d.s120 = Z.dazu(Z.netz(F, 's120'));
  d.s180 = Z.dazu(Z.netz(F, 's180'));
  if (vor === 'nass') Z.dazu(Z.netz(F, 'vorrat'), ...VORRAT, TT.h);
  d.holz = Z.dazu(Z.netz(F, 'holz'));
  d.tuch = Z.dazu(Z.netz(F, 'tuch'));
  d.tuch.visible = vor !== 'nass';
  d.schlauch = leitung(Z, NL, 12, '#33393c');
  d.schlauch.frei = d.schlauch.P.subarray(0, 3 * (NL - NK));
  d.kordel = leitung(Z, NL, 6, '#141617');
  d.H = [{}, {}];
}
const XR = -0.8 * 0.44 + 0.04; // (he stands at the place where the sander lies)
const RP = GGFKIT.ort(RUHE[0], RUHE[1], TT.h + DISC, v3()),
  RQ = new THREE.Quaternion().setFromAxisAngle(HOCH, 0.25),
  KQ = new THREE.Quaternion(),
  UQ = new THREE.Quaternion()
    .setFromAxisAngle(v3(0, 0, 1), PI)
    .premultiply(new THREE.Quaternion().setFromAxisAngle(HOCH, -0.5)), // (upside down in his hand)
  P1 = v3(),
  P2 = v3(),
  X1 = v3(),
  X2 = v3(),
  X3 = v3(),
  BASIS = new THREE.Matrix4(),
  AB = v3(1, 0, -1).normalize(); // about this line a disc is peeled off
// where the sander is: flat on the board at its way over it, with its disc at an edge → _p, and _q or KQ
function aufFlaeche(d, k, zo) {
  const [x, y] = FHANDW.auf(d.Q, k);
  GGFKIT.ort(x / 1000, YB + y / 1000, zo + DISC, _p);
  _q.setFromAxisAngle(HOCH, 0.5 * Math.atan2(0.5 - x / 1000, 0.62 + y / 1000));
}
// k: 0 … 1 along the front edge and back along one end of the board: from the left to its right end (seite −1) or the other way round (1); at the corner it turns on the spot
const KE = { um: 0 };
function anKante(B, k, seite, w) {
  const l = B.l / 1000,
    b = B.b / 1000,
    ecke = 0.11, // (so much of the way the turn is worth)
    s = clamp(k, 0, 1) * (l + ecke + b - 0.03),
    v = min(s, l),
    r = max(0, s - l - ecke),
    um = teil(s, l, l + ecke) * (PI / 2),
    nx = seite * sin(um),
    ny = cos(um);
  KE.um = um;
  GGFKIT.ort(-seite * (l / 2 - v) + nx * DISC, YB + b / 2 - r + ny * DISC, ZB + B.h / 2000 + 0.012, w);
  // its head outwards, its tail with hose and cord up
  return KQ.setFromRotationMatrix(BASIS.makeBasis(X1.set(ny, 0, nx), X2.set(nx, 0, -ny), X3.set(0, 1, 0)));
}
// the hose: up out of the vacuum in an elbow, then in one bow to the sander; how much of it is up there follows from how far that is and whether it has to turn round over it
const NK = 8, // (so many of its points are the elbow)
  KR = 0.075,
  MUND = [0.5, -0.618, 0.34],
  OBEN = [MUND[0], MUND[1] + KR, MUND[2] + KR];
function haenge(Z, oben) {
  const { d, B } = Z,
    g = d.geraet,
    A = an(g, ...FMWERK.ROHR.p),
    S = d.schlauch,
    P = S.P,
    raus = nach(g, ...FMWERK.ROHR.d),
    weit = Math.hypot(A[0] - OBEN[0], A[1] - OBEN[1], A[2] - OBEN[2]);
  FKABEL.bogen(S.frei, A, raus, OBEN, [0, 0, 1], 0.12 + 1.12 * weit + 0.1 * max(0, raus[2]), FKABEL.kante([-TT.w / 2, TT.w / 2, -TT.d / 2, TT.d / 2, TT.h], [-B.l / 2000, B.l / 2000, YB - B.b / 2000, YB + B.b / 2000, oben]), SD); // prettier-ignore
  for (let i = 1; i <= NK; i++) {
    const w = ((i / NK) * PI) / 2,
      j = 3 * (NL - NK - 1 + i);
    P[j] = MUND[0];
    P[j + 1] = MUND[1] + KR * cos(w);
    P[j + 2] = MUND[2] + KR * (1 - sin(w));
  }
  S.haut(i => (i < 3 ? 0.0178 : i % 14 === 9 || i % 14 === 10 ? SD + 0.0019 : SD));
  FKABEL.neben(P, d.kordel.P, an(g, ...FMWERK.KORD2.p), SD + KD * 0.8);
  for (let i = NL - 10; i < NL; i++) d.kordel.P[3 * i] += 0.075 * teil(i, NL - 10, NL - 1);
  d.kordel.haut(KD);
}
// his hands on it: one presses on its head, the other leads it by its neck; steil: its disc stands at an edge
function amGeraet(d, ich, steil, links) {
  const g = d.geraet,
    K = Object.assign(d.H[0], { art: 'flach', r: undefined, f: nach(g, links ? -0.35 : 0.3, -1, 0), n: nach(g, 0, 0, -1) }),
    H = Object.assign(d.H[1], steil ? { art: 'greif', r: 0.025, f: null, n: null } : { art: 'rund', r: 0.026, f: nach(g, -0.8, -0.6, -0.15), n: nach(g, 0, 0, -1) }); // prettier-ignore
  const kopf = an(g, 0, 0.02, 0.107),
    hals = an(g, 0, -0.105, 0.079);
  Object.assign(ich, links ? { l: kopf, lh: K, r: hals, rh: H } : { r: kopf, rh: K, l: hals, lh: H });
}
function schleifBild(Z, was, u, t, fein) {
  const { d, B } = Z,
    l = B.l / 1000,
    b = B.b / 1000,
    h = B.h / 1000,
    zo = ZB + h, // the face one works at
    ich = { x: 0, y: STEHT, az: 180, an: [0, YB, zo] },
    REIHE = fein ? ['scheibe', 'bahnen', 'kanten', 'rille', 'fuehlen'] : ['bahnen', 'kanten', 'rille', 'wenden', 'zweite', 'wischen'], // prettier-ignore
    R = REIHE.indexOf(was),
    ist = k => (R > REIHE.indexOf(k) ? 1 : R < REIHE.indexOf(k) ? 0 : u),
    g = d.geraet,
    s = d.brett.g;
  let laeuft = 0,
    reibt = false,
    gewendet = fein ? 0 : ist('wenden');
  // ---- the board: turned over once, about its length ----
  {
    const w = fein ? 0 : teil(gewendet, 0.2, 0.75),
      hub = 0.19 * sin(PI * clamp((gewendet - 0.1) / 0.8, 0, 1)) + 0.02 * sin(PI * w);
    Z.hin(s, 0, YB, ZB + h / 2 + hub, 0, -180 * w);
    if (was === 'wenden') {
      if (u > 0.04 && u < 0.95) ich.e = s;
      ich.an = [0, YB, ZB + 0.1];
    }
  }
  // ---- the ways of the sander ----
  g.position.copy(RP);
  g.quaternion.copy(RQ);
  let steil = false,
    links = false,
    haelt = false;
  const kante = (k, seite) => {
    // along the front edge, round the corner and back along the end of the board
    const q = anKante(B, k, seite, _p);
    steil = true;
    links = seite > 0 && KE.um > 0.8;
    return q;
  };
  if (was === 'bahnen' || was === 'zweite') {
    const [A, E] = was === 'bahnen' ? [0.12, 0.93] : [0.1, 0.56],
      k = lauf(u, A, E),
      her = was === 'bahnen' && fein ? 1 : teil(u, 0.035, A - 0.005);
    laeuft = u > A - 0.03 ? 1 : 0;
    reibt = k > 0 && k < 1;
    aufFlaeche(d, k, zo);
    if (was === 'bahnen' && fein) {
      // (it comes from the last step, held over the board)
      const w = teil(u, 0.02, A);
      g.position.set(mix(-0.05, _p.x, w), mix(zo + 0.2, _p.y, w), mix(-0.2, _p.z, w));
      g.quaternion.copy(_q);
    } else if (her < 1) heran(g, RP, RQ, _q, her);
    else {
      g.position.copy(_p);
      g.quaternion.copy(_q);
    }
    haelt = true;
    if (was === 'zweite' && u > E) {
      // down to the front edge, its disc upright; from its right end to the left one and back along that
      const w = teil(u, E, 0.64),
        q = kante(lauf(u, 0.65, 0.88), 1),
        von = P1.copy(g.position),
        weg = teil(u, 0.89, 1);
      reibt = u > 0.65 && u < 0.88;
      steil = w > 0.5 && weg < 0.4;
      if (weg) {
        // (first up at the end of the board, then over it to where it stands)
        P2.set(_p.x, zo + 0.18, _p.z);
        g.position.lerpVectors(_p, P2, teil(weg, 0, 0.45)).lerp(RP, teil(weg, 0.28, 1));
        g.quaternion.slerpQuaternions(q, RQ, teil(weg, 0.1, 0.75));
      } else {
        g.position.lerpVectors(von, _p, w).y += 0.07 * sin(PI * w);
        g.position.z += 0.05 * sin(PI * w);
        g.quaternion.slerp(q, w);
      }
      laeuft = weg > 0 ? 0 : 1;
      haelt = weg < 1;
    }
  } else if (was === 'kanten') {
    const w = teil(u, 0, 0.14),
      q = kante(lauf(u, 0.16, 0.8), -1),
      weg = teil(u, 0.83, 1);
    steil = w > 0.5 && weg < 0.4;
    reibt = u > 0.16 && u < 0.8;
    laeuft = weg ? 0 : 1;
    if (weg) heran(g, RP, RQ, q, 1 - weg);
    else {
      P1.copy(_p);
      aufFlaeche(d, 1, zo);
      g.position.lerpVectors(_p, P1, w).y += 0.07 * sin(PI * w);
      g.position.z += 0.05 * sin(PI * w);
      g.quaternion.slerpQuaternions(_q, q, w);
    }
    haelt = weg < 1;
  }
  // ---- another disc: it is turned over in the hand, the old one pulled off, the new one pressed on ----
  const S1 = d.s120,
    S2 = d.s180,
    klebt = o => {
      o.position.copy(g.position);
      o.quaternion.copy(g.quaternion);
    };
  S1.visible = !fein || R === 0;
  S2.visible = fein;
  if (was === 'scheibe') {
    const auf = teil(u, 0.05, 0.24),
      zu = teil(u, 0.84, 1);
    _p.set(0.02, zo + 0.17, -0.2);
    if (zu) {
      g.position.set(mix(_p.x, -0.05, zu), mix(_p.y, zo + 0.2, zu), _p.z);
      aufFlaeche(d, 0, zo);
      g.quaternion.slerpQuaternions(UQ, _q, zu);
    } else heran(g, RP, RQ, UQ, auf);
    haelt = false;
    const rand = [-0.05, -0.045, -0.0015],
      ab = teil(u, 0.32, 0.4), // its rim comes up …
      fort = teil(u, 0.38, 0.52), // … and it goes onto the bench
      neu = teil(u, 0.58, 0.72),
      an2 = teil(u, 0.7, 0.8);
    klebt(S1);
    if (ab) {
      S1.quaternion.multiply(_q2.setFromAxisAngle(AB, 0.9 * ab * (1 - fort)));
      S1.position.y += 0.05 * ab;
      S1.position.lerp(P1.set(-0.255, TT.h + 0.0008 + DISC, -0.252), fort).y += 0.08 * sin(PI * fort);
      S1.quaternion.slerp(_q2.identity(), fort);
    }
    if (neu < 1 || an2 < 1) {
      klebt(S2);
      S2.position.y += 0.03 * (1 - an2);
      S2.quaternion.multiply(_q2.setFromAxisAngle(AB, 0.5 * (1 - an2)));
      P2.copy(S2.position);
      S2.position.lerpVectors(P1.set(VORRAT[0], TT.h + 5 * 0.0017 + DISC, -VORRAT[1]), P2, neu).y +=
        0.08 * sin(PI * neu);
      _q.copy(S2.quaternion);
      S2.quaternion.identity().slerp(_q, neu);
    } else klebt(S2);
    // the left hand holds it by its neck, the right one is at the paper
    const steht = u > 0.26 && u < 0.84;
    if (!steht) amGeraet(d, ich, false, false);
    else {
      amGeraet(d, ich, false, false);
      ich.lh = { art: 'greif', r: 0.025, f: nach(g, -1, -0.2, -0.3), n: nach(g, 0, 0, -1) };
      const o = u < 0.55 ? S1 : S2;
      ich.r = an(o, ...rand);
      ich.rh = { art: 'kante', f: nach(o, 0.8, 0.6, 0), n: nach(o, 0.5, 0.5, u < 0.55 ? 0.6 : 0.6) };
      if (u > 0.78) {
        // … flat on it: so it sticks
        ich.r = an(g, 0, 0, -DISC);
        ich.rh = FLACH;
      }
    }
    ich.x = mix(mix(-0.36, 0, auf), -0.12, teil(u, 0.42, 0.5) - teil(u, 0.62, 0.72));
    ich.an = u > 0.42 && u < 0.6 ? [-0.36, 0.2, TT.h] : [0.0, 0.2, zo + 0.16];
  } else klebt(fein ? S2 : S1);
  if (haelt) amGeraet(d, ich, steil, links);
  if (was === 'bahnen' || was === 'kanten' || was === 'zweite') {
    ich.x = clamp(g.position.x * 0.8, -0.36, 0.26) + 0.04;
    if (was === 'zweite') ich.x *= teil(u, 0, 0.05);
    // (with the disc upright it needs more room)
    ich.y = STEHT + 0.05 * (was === 'kanten' ? teil(u, 0.04, 0.12) - teil(u, 0.86, 0.95) : was === 'zweite' ? teil(u, 0.58, 0.63) - teil(u, 0.92, 0.98) : 0); // prettier-ignore
    ich.an = [g.position.x, -g.position.z, zo];
  }
  // ---- paper round a dowel, there and back in the groove ----
  const ri = was === 'rille' ? u : 0,
    ry = b / 2 - B.ra / 1000,
    rx = l / 2 - B.ra / 1000,
    X = rx - 0.045,
    um = teil(ri, 0.56, 0.62),
    hin = 0.5 - 0.5 * cos(3 * PI * lauf(ri, 0.13, 0.56)),
    hin2 = 0.5 - 0.5 * cos(3 * PI * lauf(ri, 0.62, 0.88)),
    da = teil(ri, 0.05, 0.13) - teil(ri, 0.9, 0.98),
    zr = zo - B.rt / 1000 + (B.rr / 1000) * 0.96,
    hx = um < 1 ? mix(mix(X, -X, hin), -rx, um) : -rx,
    hy = um < 1 ? YB + ry - 0.05 * um : YB + mix(ry - 0.05, -ry + 0.05, hin2);
  Z.hin(d.holz, mix(-0.1, hx, da), mix(0.29, hy, da), mix(TT.h + 0.006, zr, da) + 0.07 * sin(PI * da) + 0.012 * sin(PI * um)); // prettier-ignore
  d.holz.rotation.set(0, (PI / 2) * um * da + 0.2 * (1 - da), 0);
  if (was === 'rille') {
    ich.r = an(d.holz, 0, 0, 0.004);
    ich.rh = { art: 'kante', f: nach(d.holz, 0.15, -1, -0.45), n: nach(d.holz, 0, -0.3, -1) };
    ich.l = [l / 2, YB - 0.03, zo - 0.006];
    ich.lh = SEITLICH[0];
    ich.x = XR * (1 - teil(u, 0, 0.1));
    ich.an = [hx, hy, zo];
  }
  // ---- the cloth over it, or the flat hand ----
  const wi = was === 'wischen' ? u : 0,
    fu = was === 'fuehlen' ? u : 0,
    wisch = lauf(wi, 0.16, 0.86);
  {
    const [x, y] = FHANDW.auf(d.W, wisch),
      w = teil(wi, 0.06, 0.16) - teil(wi, 0.88, 0.98);
    Z.hin(
      d.tuch,
      mix(VORRAT[0], x / 1000, w),
      mix(VORRAT[1], YB + y / 1000, w),
      mix(TT.h, zo + 0.0006, w) + 0.06 * sin(PI * w),
      0
    );
    if (wi) {
      ich.r = an(d.tuch, 0, 0.01, 0.0145);
      ich.rh = FLACH;
      ich.an = ich.r;
    }
    if (fu) {
      const [a, c] = FHANDW.auf(d.W, lauf(u, 0.08, 0.95));
      ich.r = [a / 1000, YB + c / 1000 + 0.02, zo];
      ich.rh = FLACH;
      ich.an = ich.r;
    }
    if (wi || fu) {
      ich.l = [l / 2 - 0.004, YB + b / 2 - 0.06, zo - 0.006];
      ich.lh = SEITLICH[0];
    }
    if (was === 'wischen') ich.x = XR * (1 - teil(u, 0, 0.12));
  }
  // ---- what the disc has left ----
  const bo = lauf(ist('bahnen'), 0.12, 0.93),
    bu = lauf(ist('zweite'), 0.1, 0.56),
    vor = fein ? [0.95, 0.93, 0.9, 1] : [0.93, 0.87, 0.79, 1],
    staubig = [1.05, 1.05, 1.06, 0.12],
    C = [vor, staubig, [1, 1, 1, 0]];
  d.oben.setz([bo, 0], C);
  d.unten.setz([bu, wisch], C);
  const M = d.brett.g.children[0].material.color,
    e = fein ? ist('kanten') : (ist('kanten') + ist('zweite')) / 2;
  M.setRGB(mix(vor[0], 1, e), mix(vor[1], 1, e), mix(vor[2], 1, e));
  d.staub.visible = fein ? R >= 1 && (R > 1 || u > 0.5) : R > 0 || u > 0.5;
  if (reibt) g.position.x += 0.0004 * sin(t * 71);
  haenge(Z, zo);
  const ton = { rpm: laeuft ? 9500 : 0, last: reibt ? 0.16 : 0.03, v: 0, sauger: !!laeuft };
  return { leute: [ich, null], ton };
}
const SCHLEIF = {
  sperr: [
    [-TT.w / 2, TT.w / 2, -TT.d / 2, TT.d / 2],
    [0.33, 0.71, -1.06, -0.64],
  ],
  blick(Z, was, u) {
    if (was === 'bahnen') return [[-0.72, -0.98, 1.72], [0.0, 0.12, 1.06], 44, 'bahnen'];
    if (was === 'kanten') return [[-1.08, 0.2, 1.52], [-0.05, 0.16, 1.03], 46, 'kanten'];
    if (was === 'rille') return [[-0.5, -0.72, 1.62], [-0.04, 0.1, 1.0], 42, 'rille'];
    if (was === 'wenden') return [[-0.72, -0.98, 1.72], [0.0, 0.12, 1.06], 44, 'wenden'];
    if (was === 'zweite') return u < 0.58 ? [[-0.72, -0.98, 1.72], [0.0, 0.12, 1.06], 44, 'wenden'] : [[1.14, 0.14, 1.55], [0.04, 0.18, 1.06], 47, 'links']; // prettier-ignore
    if (was === 'scheibe') return [[-0.68, -0.85, 1.7], [-0.08, 0.16, 1.1], 42, 'scheibe'];
    return [[-0.6, -0.8, 1.6], [0, 0.1, 1.04], 44, was];
  },
};
GGFSTAT.zeichne('nachschleifen', Object.assign({ bau: Z => schleifplatz(Z, 'fraese'), bild: (Z, was, u, t) => schleifBild(Z, was, u, t, false) }, SCHLEIF)); // prettier-ignore
GGFSTAT.zeichne('feingang', Object.assign({ bau: Z => schleifplatz(Z, 'nass'), bild: (Z, was, u, t) => schleifBild(Z, was, u, t, true) }, SCHLEIF)); // prettier-ignore
