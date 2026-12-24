// V39: panels of oak become a pressed block – four ways to glue and to fetch –, and it goes into the saw on a lifting table (scenes of fert/fert_st_leim.js) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FHEBEN } from '../fert/fert_heben.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FZELLE } from '../fert/fert_mod_zelle.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { KSAEGE } from '../werk/mod_saege_klein.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGGRIFFE } from './gg_hand_griffe.js';
const { teil, mix, clamp, v3, glatt } = GGFKIT,
  { sin, cos, PI, max, min, round, floor, abs } = Math,
  D2R = PI / 180,
  DP = FBLOCK.PLATTE.d / 1000, // a panel's thickness
  LUFT = 0.0018, // so far a film of glue lies over the wood: nearer, and the page cannot tell them apart
  LEIM = '#f3ecd9',
  BUCHE = '#a9743f',
  STAHL = '#aab0b3';
const _e = new THREE.Euler(),
  _q = new THREE.Quaternion(),
  _p = v3(),
  _s = v3(1, 1, 1);
const dreh = (az = 0, kx = 0, ky = 0) => _q.setFromEuler(_e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ'));
const gr = (x, y, z) => _s.set(x, z, y); // a scale in the scene's axes
const gruppe = (...L) => {
  const g = new THREE.Group();
  for (const o of L) g.add(o);
  return g;
};
// many of one thing, placed as Z.hin places one
function viele(Z, L, n) {
  const V = GGFKIT.viele(L, n);
  Z.dazu(V.G);
  V.zahl(n);
  return {
    G: V.G,
    zahl: V.zahl,
    roh: V.setz,
    setz: (i, x, y, z, az, kx, ky, s = 1) => V.setz(i, GGFKIT.ort(x, y, z, _p), dreh(az, kx, ky), s),
  };
}
// ---------------------------------------------------------------- the panels ----------------------------------------------------------------
const planVon = Z => (Z.r && Z.r.P) || FBLOCK.plan(Z.B);
// the meshes of one panel, its middle at its zero, x its length, y its breadth: with the picture of its grain in the page, in strips of colour on the workbench
function platteL(Z, P) {
  const r = Z.r,
    w = P.w / 1000,
    l = P.l / 1000;
  if (r && r.mLang && r.platten && r.platten[0]) {
    const g = r.platten[0].children[0].geometry.clone();
    g.translate(0, -l / 2, -(P.t / 2 - 9) / 1000);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0)));
    return [[g, [r.mHirn, r.mLang]]];
  }
  const N = FNETZ.neu(),
    z = FNETZ.zufall(23),
    k = round(w / 0.045),
    c0 = FNETZ.lin('#b98c57');
  N.teil('platte').stoff('matt');
  for (let i = 0; i < k; i++) {
    const y0 = -w / 2 + (i * w) / k,
      c = FNETZ.hell(c0, 0.82 + 0.34 * z());
    N.quader(-l / 2, l / 2, y0, y0 + w / k, -DP / 2, DP / 2, c, { f: 0 });
    for (let j = 0; j < 3; j++) {
      const y = y0 + (0.1 + 0.8 * z()) * (w / k);
      N.strich(-l / 2, l / 2, y, y + 0.001 + 0.0015 * z(), DP / 2 + 0.0001, FNETZ.hell(c, 0.84));
    }
  }
  return GGFKIT.ausNetz(N.fertig(), 'platte');
}
// all panels of the block: .stelle(on the stack, on the pile), one more in somebody's hands (d.hand), and the pale lines between them
function platten(Z, P, o) {
  const n = P.platten,
    w = P.w / 1000,
    l = P.l / 1000,
    V = viele(Z, platteL(Z, P), n + 2),
    z = FNETZ.zufall(5),
    J = Array.from({ length: n }, () => [(z() - 0.5) * 0.0016, (z() - 0.5) * 0.0016, z() < 0.5 ? 0 : 180]),
    N = FNETZ.neu();
  N.teil('fuge').stoff('lack');
  N.quader(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, '#e2d6b8', { f: 0 });
  const F = viele(Z, GGFKIT.ausNetz(N.fertig(), 'fuge'), 2 * n),
    hand = [0, 1].map(() => {
      const h = Z.dazu(gruppe());
      // (never as narrow as a bar: he holds it at two edges)
      h.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [l, max(w, 0.2405), DP] }; // prettier-ignore
      return h;
    });
  return {
    hand: hand[0],
    hand2: hand[1],
    o,
    // auf: so many lie in the stack at o.x, o.y, o.z (o.wirr: how untidy, 0 … 1); wartet: so many on the pile at o.px, o.py, o.pz (turned by o.paz), or where o.platz(i) puts them;
    // inHand: true, or a list of what is under way; dick: how much glue stands out of the joints
    stelle(auf, wartet, inHand, dick = 1) {
      let k = 0;
      for (let i = 0; i < auf; i++) {
        const m = i < n - 1 ? 1 + 14 * (o.wirr || 0) : 1; // (the last one lies as it is laid)
        V.setz(k++, o.x + J[i][0] * m, o.y + J[i][1] * m, o.z + (i + 0.5) * DP, J[i][2] + J[i][0] * (m - 1) * 90);
      }
      for (let i = 0; i < wartet; i++)
        if (o.platz) V.setz(k++, ...o.platz(i));
        else V.setz(k++, o.px + J[i][0] * 3, o.py + J[i][1] * 3, o.pz + (i + 0.5) * DP, o.paz + J[n - 1 - i][2]);
      for (const h of inHand === true ? [hand[0]] : inHand || []) V.roh(k++, h.position, h.quaternion);
      V.zahl(k);
      const f = dick > 0.02 ? max(0, auf - 1) : 0;
      for (let i = 0; i < f; i++) {
        const zz = o.z + (i + 1) * DP;
        F.setz(2 * i, o.x, o.y + w / 2, zz, 0, 0, 0, gr(l * 0.995, 2 * LUFT, 0.0013 * dick));
        F.setz(2 * i + 1, o.x + l / 2, o.y, zz, 0, 0, 0, gr(2 * LUFT, w * 0.99, 0.0013 * dick));
      }
      F.zahl(2 * f);
    },
  };
}
// what is pressed out of the joints in front and at the open end: beads, here and there a drop that runs down. stelle(q => 0 … 1, how much of it is there)
function perlen(Z, P, o) {
  const N = FNETZ.neu(),
    w = P.w / 1000,
    l = P.l / 1000,
    n = 190,
    z = FNETZ.zufall(77);
  N.teil('perle').stoff('lack');
  N.dreh('z', [0, 0, 0], [[0, -1], [0.7, -0.7], [1, 0], [0.7, 0.7], [0, 1]], LEIM, { seg: 7, weich: true }); // prettier-ignore
  const V = viele(Z, GGFKIT.ausNetz(N.fertig(), 'perle'), n),
    R = Array.from({ length: n }, (_, i) => {
      const ende = i % 4 === 3,
        f = 1 + (i % P.fugen),
        a = z() - 0.5,
        tropft = z() < 0.26;
      return {
        ende,
        x: ende ? l / 2 : a * (l - 0.02),
        y: ende ? a * (w - 0.02) : w / 2,
        z: f * DP,
        lang: tropft ? 0.0024 : 0.006 + 0.02 * z() * z(),
        tief: tropft ? 0.004 + 0.011 * z() : 0.0016,
        ab: 0.7 * z(), // when it comes
      };
    });
  return {
    R,
    stelle(da) {
      for (const [i, q] of R.entries()) {
        const g = da(q);
        if (g < 0.02) {
          V.setz(i, 0, 0, -1, 0, 0, 0, 0.0001);
          continue;
        }
        const t = q.tief * g,
          s = 0.0034 * min(1, g * 1.4),
          a = q.lang * (0.4 + 0.6 * g);
        V.setz(i, o.x + q.x, o.y + q.y, o.z + q.z - (q.tief > 0.002 ? t * 0.8 : 0), 0, 0, 0, q.ende ? gr(s, a, t) : gr(a, s, t)); // prettier-ignore
      }
    },
  };
}
const FI = 0.08; // (fingers that point up end below the upper face of what they push)
// how a hand pushes a panel's edge whose way out is n: over the edge as long as it lies low, flat against the side of the stack later
const schiebt = (n, hoch) => hoch ? { art: 'flach', n: n.map(v => -v), f: n[0] ? [0, -1, 0.25] : [0.25, 0, 1] } : { art: 'flach', oben: true }; // prettier-ignore
// ---------------------------------------------------------------- the glue device ----------------------------------------------------------------
// A tank over a rubber roller, a wooden bar to hold it with both hands. Its zero is where the roller touches; it runs along x, the roller is wr broad
const RW = 0.024,
  GRIFFH = 0.215;
function geraet(Z, wr) {
  const N = FNETZ.neu(),
    h = wr / 2,
    yb = 0.015;
  N.teil('geraet').stoff('lack');
  N.platte('y', [[-0.021, 0.052], [0.021, 0.052], [0.064, 0.152], [0.06, 0.152], [0.018, 0.056], [-0.018, 0.056], [-0.06, 0.152], [-0.064, 0.152]], -h, h, '#c6ccce'); // prettier-ignore
  for (const v of [-1, 1])
    N.platte('y', [[-0.026, 0.012], [0.026, 0.012], [0.034, 0.05], [0.07, 0.158], [-0.07, 0.158], [-0.034, 0.05]], v > 0 ? h : -h - 0.004, v > 0 ? h + 0.004 : -h, '#2f5d7c'); // prettier-ignore
  N.stoff('metall');
  N.zyl('y', [0, 0, RW], 0.006, -h - 0.012, h + 0.012, STAHL, { seg: 8 });
  N.zyl('y', [0.03, 0, 0.044], 0.0035, -h, h, STAHL, { seg: 6 });
  for (const v of [-1, 1])
    N.rohr([[v * 0.061, yb, 0.14], [v * 0.072, yb, 0.178], [v * 0.082, yb, GRIFFH]], 0.0055, STAHL, { seg: 6 }); // prettier-ignore
  N.stoff('matt');
  N.zyl('x', [0, yb, GRIFFH], 0.0165, -0.175, 0.175, BUCHE, { seg: 14, f: 0.005 });
  N.stoff('lack');
  N.quader(-0.047, 0.047, -h + 0.001, h - 0.001, 0.124, 0.126, LEIM, { f: 0 });
  N.teil('walze').stoff('matt');
  N.zyl('y', [0, 0, 0], RW, -h + 0.003, h - 0.003, '#e8e0cb', { seg: 18 });
  for (let i = 0; i < 9; i++)
    N.mit(FNETZ.um.y((i * 2 * PI) / 9), () => N.quader(-0.0022, 0.0022, -h + 0.003, h - 0.003, RW - 0.002, RW + 0.0006, '#8f918b', { f: 0 })); // prettier-ignore
  const Q = N.fertig(),
    g = gruppe(Z.netz(Q, 'geraet')),
    walze = Z.netz(Q, 'walze');
  walze.position.y = RW;
  g.add(walze);
  g.userData.walze = walze;
  Z.griff(g, { l: [0.112, yb, GRIFFH], r: [-0.112, yb, GRIFFH], oben: true, kasten: [0.35, 0.033, 0.033], mitte: [0, yb, GRIFFH] }); // prettier-ignore
  return Z.dazu(g);
}
// the film behind it: lanes one metre long and one broad, stretched as far as the roller has come
function film(Z) {
  const N = FNETZ.neu();
  N.teil('film').stoff('lack');
  for (let i = 0; i < 16; i++)
    N.strich(-0.5, 0.5, -0.5 + i / 16, -0.5 + (i + 1) / 16, 0, i % 2 ? '#f6f0e0' : '#e9e1ca');
  return viele(Z, GGFKIT.ausNetz(N.fertig(), 'film'), 2);
}
// … on a panel that lies at x, y (its upper face at z), turned to az: how much of the lane there and of the one back is wet, 0 … 1
function nass(d, b1, b2, x, y, z, az = 0) {
  const c = cos(az * D2R),
    s = sin(az * D2R),
    L = d.l - 0.008;
  [b1, d.wr < d.w ? b2 : 0].forEach((b, i) => {
    const u = ((i ? -1 : 1) * L * (1 - b)) / 2,
      v = d.bahn[i];
    d.film.setz(i, x + u * c + v * s, y - u * s + v * c, z + LUFT, az, 0, 0, b > 0.001 ? gr(L * b, d.wr - 0.006, 1) : 0.0001); // prettier-ignore
  });
}
// the measures of the block, for all scenes; what a scene has drawn goes with it
function masse(Z, d) {
  const P = planVon(Z),
    w = P.w / 1000;
  d.frei = () => Z.G.traverse(o => o.isMesh && o.geometry.dispose());
  return Object.assign(d, { P, w, l: P.l / 1000, t: P.t / 1000, n: P.platten, wr: w > 0.25 ? w / 2 : w, bahn: w > 0.25 ? [-w / 4, w / 4] : [0, 0] }); // prettier-ignore
}
// a small stand for what one lays down
function beistell(N, x, y, h, b, t) {
  N.stoff('matt');
  N.quader(x - b / 2, x + b / 2, y - t / 2, y + t / 2, h - 0.024, h, '#c39a68', { f: 0.003 });
  for (const u of [-1, 1])
    for (const v of [-1, 1])
      N.quader(x + u * (b / 2 - 0.035) - 0.018, x + u * (b / 2 - 0.035) + 0.018, y + v * (t / 2 - 0.035) - 0.018, y + v * (t / 2 - 0.035) + 0.018, 0, h - 0.024, '#a9824f', { f: 0.002 }); // prettier-ignore
  N.quader(x - b / 2 + 0.03, x + b / 2 - 0.03, y - t / 2 + 0.03, y + t / 2 - 0.03, 0.2, 0.216, '#b98f5e', { f: 0 });
}
function schaleZ(N, x, y, z, b, t) {
  N.stoff('lack');
  N.quader(x - b / 2, x + b / 2, y - t / 2, y + t / 2, z, z + 0.004, '#4c5357', { f: 0 });
  for (const v of [-1, 1]) {
    N.quader(x - b / 2, x + b / 2, y + v * (t / 2) - 0.003, y + v * (t / 2) + 0.003, z, z + 0.03, '#4c5357', { f: 0 });
    N.quader(x + v * (b / 2) - 0.003, x + v * (b / 2) + 0.003, y - t / 2, y + t / 2, z, z + 0.03, '#4c5357', { f: 0 });
  }
}
// a clock with a red case, its face looks to +y: hours pass
function uhr(Z) {
  const N = FNETZ.neu(),
    r = 0.058;
  N.teil('uhr').stoff('lack');
  N.zyl('y', [0, 0, r + 0.012], r, -0.03, 0.012, '#b3261e', { seg: 26, f: 0.004 });
  for (const v of [-1, 1]) N.zyl('z', [v * 0.034, -0.01, 0], 0.006, 0, 0.026, '#7d1a14', { seg: 8 });
  N.zyl('z', [0, -0.01, 0], 0.012, 2 * r + 0.01, 2 * r + 0.022, '#7d1a14', { seg: 10 });
  N.stoff('matt');
  N.scheibe('y', [0, 0.0138, r + 0.012], r * 0.88, 0, '#f4f1e6', '#fbfaf4', 1);
  for (let i = 0; i < 12; i++) {
    const w = (i * PI) / 6,
      a = i % 3 ? 0.044 : 0.041;
    N.rohr([[a * sin(w), 0.0155, r + 0.012 + a * cos(w)], [0.048 * sin(w), 0.0155, r + 0.012 + 0.048 * cos(w)]], i % 3 ? 0.0009 : 0.0018, '#23272a', { seg: 4 }); // prettier-ignore
  }
  for (const [k, l, b] of [
    ['stunde', 0.026, 0.0026],
    ['minute', 0.041, 0.0018],
  ])
    // prettier-ignore
    N.teil(k).quader(-b, b, 0, 0.0012, -0.006, l, '#16181a', { f: 0 });
  const Q = N.fertig(),
    g = gruppe(Z.netz(Q, 'uhr')),
    zeiger = ['stunde', 'minute'].map((k, i) => {
      const m = Z.netz(Q, k);
      m.position.set(0, r + 0.012, -0.0162 - i * 0.0016);
      g.add(m);
      return m;
    });
  g.userData.geht = min => {
    zeiger[0].rotation.z = (min / 720) * 2 * PI;
    zeiger[1].rotation.z = (min / 60) * 2 * PI;
  };
  Z.griff(g, { l: [r, -0.01, r + 0.012], r: [-r, -0.01, r + 0.012], kasten: [2 * r, 2 * r, 0.04], mitte: [0, -0.01, r + 0.012] }); // prettier-ignore
  return Z.dazu(g);
}
// ---------------------------------------------------------------- with the device and the frame ----------------------------------------------------------------
const M = FPRESSE.M,
  HB = 0.1, // the frame stands on higher legs than in the yard: whoever works at it stands upright
  ZB = FMBLOCK.TISCH.h + HB, // the underside of the lower beams
  ZP = ZB + FMBLOCK.AUFBAU, // there the panels lie
  HS = 0.72, // the stand with the panels, behind at the left
  XS = 1.04,
  YS = -0.95,
  HR = 0.56, // … with the upper half of the frame
  XR = -1.5,
  HT = 0.8, // … with the device in its tray
  XT = 0.95,
  YT = 0.72,
  BANK = FPRESSE.wo('rahmen');
GGFSTAT.zeichne('leimgeraet', {
  sperr: [
    [-0.42, 0.42, -0.3, 0.3],
    [XR - 0.4, XR + 0.4, -0.3, 0.3],
    [XS - 0.1, XS + 0.3, YS - 0.3, YS + 0.3],
    [XT - 0.2, XT + 0.2, YT - 0.2, YT + 0.2],
  ],
  bau(Z) {
    const d = masse(Z, Z.d),
      { P, w, l, t } = d,
      halt = t - 0.02;
    d.zo = ZP + t;
    d.xs = FPRESSE.wo('rahmen', P.l);
    // ---- the table with the lower half, its legs a hand longer ----
    Z.dazu(FSTOFF.gruppe(FMBLOCK.unten(w, P.l), 'unten'), 0, 0, HB);
    const N = Z.neu(),
      X = FMBLOCK.TISCH.l / 2 - 0.07,
      Y = FMBLOCK.TISCH.b / 2 - 0.06;
    N.teil('fest').stoff('matt');
    for (const x of [-X, X]) for (const y of [-Y, Y]) N.quader(x - 0.045, x + 0.045, y - 0.045, y + 0.045, 0, HB + 0.001, '#a98556', { f: 0.004 }); // prettier-ignore
    beistell(N, XT, YT, HT, 0.5, 0.5);
    schaleZ(N, XT - 0.1, YT - 0.04, HT, 0.17, 0.3);
    Z.dazu(Z.netz(N.fertig()));
    Z.dazu(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), XT + 0.02, YT, 0.216);
    Z.dazu(FSTOFF.gruppe(FMBLOCK.anschlag(w, halt), 'anschlag'), (M.lang - l) / 2, 0, ZP);
    Z.dazu(FSTOFF.gruppe(FMBLOCK.bock(M.lang, w, HS), 'bock'), XS, YS, 0);
    Z.dazu(FSTOFF.gruppe(FMBLOCK.bock(M.lang, 0.72, HR), 'bock'), XR, 0, 0);
    d.pl = platten(Z, P, { x: 0, y: 0, z: ZP, px: XS, py: YS, pz: HS, paz: 90 });
    d.perl = perlen(Z, P, { x: 0, y: 0, z: ZP });
    d.film = film(Z);
    d.ger = geraet(Z, d.wr);
    // ---- the upper half ----
    const O = FMBLOCK.oben(),
      ST = FMBLOCK.stange(2 * FMBLOCK.AUFBAU + t),
      KL = FMBLOCK.klemme(),
      ex = k => [ST, O, KL].flatMap(q => GGFKIT.ausNetz(q, k));
    d.platte = Z.dazu(FSTOFF.gruppe(O, 'platte'));
    Z.griff(d.platte, { kasten: [M.lang, M.breit, M.platte], mitte: [0, 0, M.platte / 2] });
    // (one takes hold of its front edge, the other of its rear one)
    d.pktP = [1, -1].map(v => ({ lokal: true, l: [v * 0.24, M.platte / 2, (-v * M.breit) / 2], r: [-v * 0.24, M.platte / 2, (-v * M.breit) / 2] })); // prettier-ignore
    d.laengs = viele(Z, ex('laengs'), 2);
    d.balken = viele(Z, ex('balken'), 5);
    d.stange = viele(Z, ex('stange'), 10);
    d.scheibe = viele(Z, ex('scheibe'), 10);
    d.mutter = viele(Z, ex('mutter'), 10);
    d.leiste = viele(Z, GGFKIT.ausNetz(FMBLOCK.leiste(halt), 'leiste'), 2);
    d.klotz = viele(Z, ex('klotz'), 2);
    d.keil = viele(Z, ex('keil'), 2);
    d.key = [0, 1].map(() => {
      const k = Z.dazu(FSTOFF.gruppe(FMBLOCK.schluessel(), 'key'));
      GGFZWEI.schluessel(k, FMBLOCK.GRIFF.l, FMBLOCK.GRIFF.h);
      return k;
    });
    d.lappen = [0, 1].map(() => Z.dazu(FSTOFF.gruppe(FMBLOCK.lappen(), 'lappen')));
    d.uhr = uhr(Z);
  },
  bild(Z, was, u) {
    const { d } = Z,
      { n, w, l, t, zo } = d,
      R = ['walze', 'auflegen', 'stapeln', 'rahmen', 'pressen', 'wischen', 'trocknen'].indexOf(was),
      ist = k => (R > k ? 1 : R < k ? 0 : u),
      ich = { x: 0, y: 0.52, az: 180, an: [0, 0, ZP] },
      du = { x: 0, y: -0.6, az: 0, an: [0, 0, ZP] },
      f = 0.24 + w / 2, // so far before him he carries a panel
      P1 = [XS - f, YS],
      W = [0.04, -1.0],
      hand = d.pl.hand;
    // ---- the glue: k through one round of the device on the panel whose upper face lies at z ----
    const zug = (k, z) => {
      const x0 = l / 2 - 0.035,
        g = teil(k, 0.07, 0.21) - teil(k, 0.82, 0.95),
        ab = teil(k, 0.2, 0.25) - teil(k, 0.79, 0.83),
        b1 = teil(k, 0.25, 0.5),
        q = teil(k, 0.5, 0.54),
        b2 = teil(k, 0.54, 0.79),
        xg = x0 - 2 * x0 * b1 + 2 * x0 * b2,
        yg = mix(d.bahn[0], d.bahn[1], q),
        az = mix(90, 180, g),
        s = sin(az * D2R),
        c = cos(az * D2R),
        xi = clamp(xg * 0.8, -0.28, 0.27),
        px = mix(XT - 0.1 - 0.44, xi, g),
        py = mix(YT - 0.04, 0.52, g),
        vor = mix(0.44, 0.52 - yg, g),
        quer = mix(0, xg - xi, g),
        gx = px + s * vor - c * quer,
        gy = py + c * vor + s * quer,
        gz = mix(HT + 0.005, z + LUFT + 0.03 * (1 - ab), g) + 0.13 * sin(PI * g) + 0.012 * sin(PI * q);
      Z.hin(d.ger, gx, gy, gz, az - 180);
      d.ger.userData.walze.rotation.z = -(b2 - b1) * ((2 * x0) / RW);
      nass(d, b1, b2, 0, 0, z);
      Object.assign(ich, { x: px, y: py, az, an: [gx, gy, gz + 0.1], e: k > 0.02 && k < 0.99 ? d.ger : null });
    };
    // ---- the next panel from the pile: k, m lie under it ----
    const holt = (k, m) => {
      const g = teil(k, 0.32, 0.96),
        az = 90 * (1 - g),
        x = mix(P1[0], W[0], g),
        y = mix(P1[1], W[1], g);
      Z.hin(hand, x + f * sin(az * D2R), y + f * cos(az * D2R), mix(HS + (m + 0.5) * DP, 1.17, teil(k, 0.16, 0.5)), az);
      Object.assign(du, { x, y, az, e: k > 0.02 ? hand : null, an: [hand.position.x, -hand.position.z, hand.position.y] }); // prettier-ignore
    };
    // ---- he lays it down with a finger's breadth of air, both push it into the corner; z: where it comes to lie ----
    const legt = (k, z) => {
      const vor = teil(k, 0, 0.26),
        ab = teil(k, 0.18, 0.46),
        hoch = z > ZP + 0.12,
        reib = sin(PI * clamp((k - 0.74) / 0.12, 0, 1)) * 0.006,
        x = mix(mix(W[0], 0.055, vor), 0, teil(k, 0.58, 0.74)) + reib,
        y = mix(mix(W[1] + f, 0.045, vor), 0, teil(k, 0.62, 0.78));
      Z.hin(hand, x, y, mix(1.17, z + DP / 2, ab), 0);
      Object.assign(du, { x: mix(W[0], 0.12, teil(k, 0.1, 0.5)), y: mix(W[1], -0.56, vor), az: 0, an: [x, y, z] });
      if (k < 0.5) du.e = hand;
      else if (k < 0.84) {
        du.r = [x + l / 2 + (hoch ? 0.004 : 0.012), y - 0.06, hoch ? z - 0.01 : z + DP * 0.6];
        du.l = [x - 0.12, y - w / 2 + 0.05, z + DP + 0.012];
        du.oben = true;
        du.rh = hoch ? { art: 'flach', n: [-1, 0, 0], f: [0, 1, 0.25] } : null;
      }
      // (he pushes from the front)
      if (k > 0.4 && k < 0.88) {
        const yy = y + w / 2 + (hoch ? 0.004 : 0.01);
        ich.l = [x + 0.16, yy, hoch ? z - FI : z + DP * 0.7];
        ich.r = [x - 0.16, yy, hoch ? z - FI : z + DP * 0.7];
        ich.lh = ich.rh = schiebt([0, 1, 0], hoch);
      }
      ich.an = [x, y + 0.1, z];
    };
    let auf = 1,
      inHand = false,
      dick = 0.5;
    d.uhr.visible = R === 6;
    nass(d, 0, 0, 0, 0, -1);
    if (R === 0) {
      zug(u, ZP + DP);
      holt(clamp((u - 0.3) / 0.68, 0, 1), n - 2);
      inHand = true;
    } else if (R === 1) {
      nass(d, 1, 1, 0, 0, ZP + DP);
      Z.hin(d.ger, XT - 0.1, YT - 0.04, HT + 0.005, -90);
      inHand = true;
      const hin = teil(u, 0, 0.28),
        weg = teil(u, 0.76, 1);
      Object.assign(ich, { x: mix(mix(XT - 0.54, 0, hin), XT - 0.54, weg), y: mix(mix(YT - 0.04, 0.52, hin), YT - 0.04, weg), az: 90 + 90 * (hin - weg) }); // prettier-ignore
      legt(min(1, u * 1.15), ZP + DP);
      if (u > 0.76) Object.assign(du, { x: mix(0.12, P1[0], weg), y: mix(-0.56, P1[1], weg), az: 90 * weg, an: [XS, YS, HS + n * DP] }); // prettier-ignore
    } else if (R === 2) {
      inHand = true;
      if (u < 0.42) {
        auf = 2;
        zug(mix(0.02, 0.5, u / 0.42), ZP + 2 * DP);
        holt(u / 0.42, n - 3);
      } else {
        const v = (u - 0.42) / 0.58,
          zz = ZP + (n - 1) * DP;
        auf = n - 1;
        if (v < 0.46) {
          zug(mix(0.62, 1, v / 0.46), zz);
          Z.hin(hand, W[0], W[1] + f, 1.17, 0);
          Object.assign(du, { x: W[0], y: W[1], az: 0, e: hand, an: [0, 0, zz] });
        } else {
          nass(d, 1, 1, 0, 0, zz);
          Z.hin(d.ger, XT - 0.1, YT - 0.04, HT + 0.005, -90);
          const g = teil(v, 0.46, 0.7);
          Object.assign(ich, { x: mix(XT - 0.54, 0, g), y: mix(YT - 0.04, 0.52, g), az: 90 + 90 * g });
        }
        if (v >= 0.4) legt((v - 0.4) / 0.6, zz);
      }
    } else {
      auf = n;
      Z.hin(d.ger, XT - 0.1, YT - 0.04, HT + 0.005, -90);
    }
    // ---------------- the upper half of the frame ----------------
    const s3 = ist(3),
      spaet = s3 > 0.52, // (a cut: timbers, beams and eight rods are on)
      zR = HR + M.balken + M.laengs[1],
      xp = mix(XR, 0, teil(s3, 0.27, 0.43)),
      zp = mix(mix(zR, max(zR, zo) + 0.13, teil(s3, 0.23, 0.31)), zo + 0.0004, teil(s3, 0.41, 0.49));
    Z.hin(d.platte, xp, 0, zp);
    const zL = zo + M.platte,
      zQ = zL + M.laengs[1],
      zT = zQ + M.balken; // the upper side of the beams
    for (const i of [0, 1]) d.laengs.setz(i, spaet ? 0 : XR, (i ? -1 : 1) * w * M.q, spaet ? zL : HR + M.balken);
    for (let i = 0; i < 5; i++) d.balken.setz(i, spaet ? d.xs[i] : XR + BANK[i], 0, spaet ? zQ : HR);
    const k3 = clamp((s3 - 0.52) / 0.48, 0, 1),
      auf3 = teil(k3, 0.12, 0.3), // the rods lean at the stack, then they are upright, then in their slots
      rein = teil(k3, 0.28, 0.48),
      sinkt = teil(k3, 0.48, 0.56),
      dreht = teil(k3, 0.62, 0.96);
    // how tight the end of beam b is
    const AN = [0.02, 0.21, 0.4, 0.59, 0.78],
      s4 = ist(4),
      zu = b => teil(s4, AN[b] + (b ? 0.05 : 0.02), AN[b] + 0.18);
    const LH = 2 * FMBLOCK.AUFBAU + t, // from the lower to the upper steel of a rod
      LU = M.sl - LH - M.stahl[1] - M.mutter[1] - 0.012, // what hangs out below
      neig = 0.34 * (1 - auf3),
      stab = [0, 1].map(i => {
        const v = i ? -1 : 1,
          y = mix(mix(0.66, 0.62, auf3), M.y, rein),
          z = mix(LU * cos(neig) + 0.004, ZB + 0.03 * (1 - sinkt), auf3);
        // so far up along it
        return { kx: (v * neig) / D2R, wo: h => [v * (y - (h + LU) * sin(neig)), z + h * cos(neig)] };
      });
    for (let j = 0; j < 10; j++) {
      const b = j >> 1,
        i = j % 2,
        v = i ? -1 : 1,
        s = spaet ? 1 : 0.0001,
        dr = -zu(b) * 280,
        Q = b === 4 ? stab[i] : null, // the pair they push in themselves
        ort = h => (Q ? Q.wo(h) : [v * M.y, ZB + h]),
        kx = Q ? Q.kx : 0;
      d.stange.setz(j, d.xs[b], ...ort(0), 0, kx, 0, s);
      d.scheibe.setz(j, d.xs[b], ...ort(LH), 0, kx, 0, s);
      d.mutter.setz(j, d.xs[b], ...ort(LH + (Q ? 0.012 * (1 - dreht) : 0)), dr - (Q ? dreht * 900 : 0), kx, 0, s);
    }
    // two battens in front, a block and a wedge between each and its rod
    const y0 = w / 2 + 0.0006 + FMBLOCK.HALT.leiste,
      luecke = M.y - M.stange / 2 - y0,
      block = max(0, luecke - FMBLOCK.KEIL);
    for (const i of [0, 1]) {
      const x = (i ? -1 : 1) * d.xs[3],
        z = ZP + (t - 0.02) / 2,
        da = spaet && (i || sinkt > 0.5);
      d.leiste.setz(i, x, w / 2 + 0.0006, ZP, 0, 0, 0, spaet ? 1 : 0.0001);
      d.klotz.setz(i, x, y0, z, 0, 0, 0, da && block > 0.002 ? gr(1, block * 10, 1) : 0.0001);
      d.keil.setz(i, x, y0 + block, z, 0, 0, 0, da ? gr(1, min(1, luecke / FMBLOCK.KEIL), 1) : 0.0001);
    }
    if (R === 3 && !spaet) {
      // both go to the pile beside the frame, take the plate between them and come back sideways
      const hin = teil(u, 0, 0.18);
      for (const [i, p] of [ich, du].entries()) {
        const v = i ? -1 : 1;
        Object.assign(p, { x: u < 0.23 ? mix(i ? 0.12 : 0, XR, hin) : xp, y: v * mix(0.54, M.breit / 2 + 0.36, teil(u, 0, 0.12)), az: hin > 0.02 && hin < 0.86 ? undefined : i ? 0 : 180, an: [xp, 0, zp] }); // prettier-ignore
        if (u > 0.17 && u < 0.515) {
          p.e = d.platte;
          p.pkt = d.pktP[i];
        }
      }
    } else if (R === 3) {
      const x = d.xs[4];
      for (const [i, p] of [ich, du].entries()) {
        const v = i ? -1 : 1,
          [yl, zl] = stab[i].wo(mix(0.36, zo - ZB - 0.1, auf3)),
          [yr, zr] = stab[i].wo(mix(LH - 0.16, LH + 0.035 - 0.009 * teil(k3, 0.56, 0.62), auf3)),
          w3 = 0.5 * sin(dreht * 30);
        Object.assign(p, { x: x - v * 0.05, y: v * mix(0.98, 0.72, rein), az: i ? 0 : 180, an: [x, yr, zr] });
        // both hands on the rod, one under the upper plate, one at its top; then that one turns the nut down, the fingers round it from above
        p.l = [x, yl, zl];
        p.r = [x, yr, zr];
        p.lh = { art: 'greif', r: 0.009 };
        p.rh = k3 < 0.58 ? p.lh : { art: 'greif', r: 0.012, f: [sin(w3), -v * cos(w3), -0.7], n: [0, -v * 0.35, -1] };
      }
    }
    // ---- two wrenches, one in front, one behind, always at the same beam ----
    let b = 0;
    while (b < 4 && s4 >= AN[b + 1]) b++;
    const gang = b ? clamp((s4 - AN[b]) / 0.05, 0, 1) : 1,
      k4 = clamp((s4 - AN[b] - (b ? 0.05 : 0.02)) / 0.14, 0, 1),
      kx = mix(b ? d.xs[b - 1] : 0, d.xs[b], glatt(gang)),
      heb = max(b ? 1 - teil(gang, 0.6, 1) : 0, b < 4 ? teil(s4, AN[b + 1] - 0.015, AN[b + 1]) : 0),
      hub = k4 * 2.55,
      zieht = hub % 1 < 0.64 ? glatt((hub % 1) / 0.64) : 1 - glatt(((hub % 1) - 0.64) / 0.36);
    for (const [i, K] of d.key.entries()) {
      const v = i ? -1 : 1;
      K.visible = spaet;
      Z.hin(K, kx, v * M.y, zT + 0.05 * heb, (i ? 180 : 0) + (0.4 - 0.72 * zieht) / D2R);
      if (R === 4) Object.assign(i ? du : ich, { x: kx - v * 0.17, y: v * (M.y + 0.5), az: i ? 0 : 180, e: K, an: [kx, v * M.y, zT] }); // prettier-ignore
    }
    // ---------------- glue comes out, the cloth takes it off ----------------
    const s5 = ist(5),
      XF = [-0.36, -0.2325, -0.0775, 0.0775, 0.2325, 0.36].map(x => (x * l) / 0.8), // the fields between the rods
      naechst = (L, x) => L.reduce((m, v, i) => (abs(v - x) < abs(L[m] - x) ? i : m), 0),
      feld = clamp((s5 - 0.18) / 0.76, 0, 0.9999) * XF.length,
      fi = floor(feld),
      ff = feld - fi;
    d.perl.stelle(q => {
      if (R < 4) return 0;
      const kommt = teil(zu(q.ende ? 3 : naechst(d.xs, q.x)), q.ab * 0.6, 0.4 + q.ab * 0.6) * (0.55 + 0.45 * s4);
      let fort;
      if (q.ende) fort = teil(s5, 0.38 + (0.5 + q.y / w) * 0.45, 0.45 + (0.5 + q.y / w) * 0.45);
      else {
        const i = naechst(XF, q.x);
        fort = i < fi ? 1 : i > fi ? 0 : teil(ff, 0.25, 0.75);
      }
      return kommt * (1 - fort);
    });
    d.pl.stelle(auf, max(0, n - auf - (inHand ? 1 : 0)), inHand, R < 4 ? dick : mix(mix(0.5, 1, s4), 0.3, s5));
    const LO = [
      [-0.44, 0.16, ZB],
      [0.44, -0.16, ZB],
    ]; // (on the free ends of the table)
    for (const [i, L] of d.lappen.entries()) Z.hin(L, ...LO[i], 80);
    if (R === 5) {
      // in front: up and down between two rods, then the next field
      {
        const her = teil(u, 0.09, 0.18),
          xf = mix(XF[max(0, fi - 1)], XF[fi], teil(ff, 0, 0.2)),
          raus = fi ? sin(PI * clamp(ff / 0.22, 0, 1)) * 0.1 : 0,
          h = 0.5 + 0.5 * cos(PI * 2 * clamp((ff - 0.2) / 0.8, 0, 1)),
          vorn = u < 0.18,
          wx = vorn ? mix(LO[0][0], XF[0], her) : xf,
          wy = vorn ? mix(LO[0][1], w / 2 + 0.03, teil(u, 0.07, 0.14)) + 0.12 * sin(PI * her) : w / 2 + 0.03 + raus,
          wz = vorn ? mix(ZB, zo - 0.03, her) : ZP + 0.03 + h * (t - 0.06);
        Object.assign(ich, { x: mix(d.xs[4] - 0.17, clamp(wx + 0.2, -0.3, 0.42), teil(u, 0.02, 0.2)), y: mix(0.795, 0.62, teil(u, 0, 0.08)), an: [wx, wy, wz], oben: true }); // prettier-ignore
        if (u > 0.08) Z.hin(d.lappen[0], wx, wy, wz, 80 * (1 - her), her * 90);
        ich.r = [wx, wy + 0.022 * her, wz + 0.03 * (1 - her)];
        if (u > 0.16) ich.l = [clamp(wx + 0.3, -0.1, 0.36), M.bl / 2 - 0.03, zT + 0.012];
      }
      // … and behind he comes round to the open end
      {
        const hin = teil(u, 0, 0.2),
          g = teil(u, 0.28, 0.38),
          k = clamp((u - 0.38) / 0.5, 0, 1),
          wx = mix(LO[1][0], l / 2 + 0.03, g),
          wy = u < 0.38 ? mix(LO[1][1], -w / 2 + 0.05, g) : mix(-w / 2 + 0.05, w / 2 - 0.03, k),
          wz = u < 0.38 ? mix(ZB, zo - 0.03, g) : ZP + 0.03 + (0.5 + 0.5 * cos(PI * 10 * k)) * (t - 0.06);
        Object.assign(du, { x: mix(d.xs[4] + 0.17, 0.86, hin), y: mix(-0.795, -0.42, hin), az: hin > 0.02 && hin < 0.9 ? undefined : hin ? 310 : 0, an: [wx, wy, wz] }); // prettier-ignore
        if (u > 0.2) {
          Z.hin(d.lappen[1], wx, wy, wz, 90, g * 90);
          du.r = [wx + 0.022 * g, wy, wz + 0.03 * (1 - g) + 0.01];
          du.oben = true;
        }
      }
    }
    if (R === 6) {
      Z.hin(d.uhr, 0, 0.12, zT + 0.0002, mix(-85, -42, teil(u, 0.09, 0.18)));
      d.uhr.userData.geht(teil(u, 0.3, 0.98) * 240);
      if (u < 0.6) Object.assign(ich, Z.weg([[0.05, 0.72], [0.4, 1.35], [2.5, 1.55]], teil(u, 0.22, 0.62)), { az: u > 0.23 ? undefined : 180, an: [0, 0.12, zT + 0.07], e: u < 0.21 ? d.uhr : null }); // prettier-ignore
      return { leute: [u < 0.6 ? ich : null, null] };
    }
    return { leute: [ich, du] };
  },
  blick(Z, was, u) {
    const vomEnde = [[1.95, -0.28, 1.95], [0.06, 0.1, 0.86], 44, 'ende']; // prettier-ignore
    if (was === 'walze') return vomEnde;
    if (was === 'auflegen') return [[1.95, mix(-0.28, -0.05, u), mix(1.95, 1.82, u)], [0.06, mix(0.1, 0, u), mix(0.86, 0.92, u)], 44, 'ende']; // prettier-ignore
    if (was === 'stapeln') return u < 0.42 ? vomEnde : [[2.0, 0.05, 1.75], [0.05, 0, 0.98], 44, 'auf'];
    if (was === 'rahmen') return u < 0.52 ? [[1.75, 0.35, 1.95], [-0.5, 0, 0.95], 46, 'platte'] : [[-1.8, 0.62, 1.8], [-0.08, 0.02, 1.05], 44, 'stange']; // prettier-ignore
    if (was === 'pressen') return [[-2.15, 0.75 + 0.25 * u, 1.92], [0.02, 0.05, 1.03], 44, 'presse'];
    if (was === 'wischen') return u < 0.17 ? [[-2.15, 1, 1.92], [0.02, 0.05, 1.03], 44, 'presse'] : [[-1.5, 1.35, 1.5], [0.02, 0.1, 0.94], 42, 'wischen']; // prettier-ignore
    return [[-1.35 + 0.25 * u, 1.5, 1.62], [0, 0.05, 1.02], 40, 'ruhe'];
  },
});
// ---------------------------------------------------------------- with the device and an open press ----------------------------------------------------------------
// A frame that is open in front: two beams on four posts below and above, three cylinders push a third one down. Beside it the hand pump, a cart as high as its table. The
// press of the workshop (MODMOEBEL.presse) holds boards upright and only as thick as a hand, so this one is drawn here
const PRESSE = { x: 0.6, y: 0.17, tisch: 0.74, auf: 1.4, joch: 1.56, oben: 1.68 }; // posts at ±x, ±y; heights: its table, the beam at rest (underside), the upper beams
const LACK = '#3f464b',
  DUNKEL = '#2b2f33',
  GELB = '#d8a816',
  FILMP = '#4b3527'; // plywood with a film on it
function rahmenpresse(N, w, l) {
  const Q = PRESSE,
    { quader, zyl, rohr, schraube } = N;
  N.teil('fest').stoff('lack');
  for (const x of [-Q.x, Q.x]) {
    quader(x - 0.05, x + 0.05, -0.42, 0.42, 0.012, 0.08, DUNKEL, { f: 0.004 });
    for (const y of [-Q.y, Q.y]) quader(x - 0.04, x + 0.04, y - 0.04, y + 0.04, 0.08, Q.oben, LACK, { f: 0.004 });
    for (const z of [0.6, 1.6]) quader(x - 0.03, x + 0.03, -Q.y + 0.04, Q.y - 0.04, z, z + 0.07, LACK, { f: 0.003 });
  }
  for (const y of [-Q.y, Q.y])
    for (const [z0, z1] of [
      [Q.tisch - 0.18, Q.tisch - 0.06],
      [Q.joch, Q.oben],
    ])
      // prettier-ignore
      quader(-Q.x + 0.04, Q.x - 0.04, y - 0.035, y + 0.035, z0, z1, LACK, { f: 0.004 });
  // what the cylinders hang on, the cylinders, the hose from the pump
  for (const x of [-0.3, 0, 0.3]) {
    quader(x - 0.07, x + 0.07, -Q.y + 0.035, Q.y - 0.035, Q.oben - 0.05, Q.oben - 0.01, LACK, { f: 0.003 });
    zyl('z', [x, 0, 0], 0.046, Q.oben - 0.01, 2.06, LACK, { seg: 20, f: 0.006 });
    zyl('z', [x, 0, 0], 0.03, Q.oben - 0.075, Q.oben - 0.05, '#8f9599', { seg: 16 });
    N.stoff('metall');
    zyl('y', [x, 0, 1.76], 0.009, 0.044, 0.075, '#b08d3e', { seg: 8 });
    N.stoff('lack');
  }
  N.stoff('matt');
  rohr(FNETZ.linie([[0.3, 0.078, 1.76], [0.15, 0.1, 1.71], [0, 0.078, 1.76], [-0.15, 0.1, 1.71], [-0.3, 0.078, 1.76], [-0.5, 0.12, 1.74], [-0.67, 0.16, 1.55], [-0.72, 0.17, 1.1], [-0.8, 0.12, 0.72], [-0.86, 0.06, 0.6]], 4), 0.0065, '#17191a', { seg: 6 }); // prettier-ignore
  for (const x of [-Q.x, Q.x])
    for (const y of [-0.36, 0.36]) zyl('z', [x, y, 0], 0.035, 0, 0.014, '#1d1e20', { seg: 12 });
  // its table: a thick plate glue does not stick to; two brackets in front for the timbers
  quader(-0.52, 0.52, -0.3, 0.3, Q.tisch - 0.06, Q.tisch, FILMP, { f: 0.002 });
  quader(-0.5206, 0.5206, -0.3006, 0.3006, Q.tisch - 0.05, Q.tisch - 0.012, '#b99a6b', { f: 0 });
  N.stoff('lack');
  for (const x of [-0.3, 0.3]) {
    quader(x - 0.02, x + 0.02, 0.2, 0.45, 0.445, 0.46, DUNKEL, { f: 0.002 });
    quader(x - 0.02, x + 0.02, 0.436, 0.45, 0.46, 0.475, DUNKEL, { f: 0 });
    quader(x - 0.02, x + 0.02, 0.2, 0.215, 0.46, 0.56, DUNKEL, { f: 0 });
  }
  // the corner: two strips behind, one at his right
  N.stoff('metall');
  for (const x of [-0.24, 0.24]) quader(x - 0.03, x + 0.03, -w / 2 - 0.015, -w / 2 - 0.003, Q.tisch, Q.tisch + 0.33, STAHL, { f: 0.001 }); // prettier-ignore
  quader(-l / 2 - 0.015, -l / 2 - 0.003, -0.05, 0.05, Q.tisch, Q.tisch + 0.33, STAHL, { f: 0.001 });
  // the pump on its foot: tank, cylinder, gauge, the wheel of the valve
  N.stoff('lack');
  quader(-0.95, -0.77, -0.02, 0.3, 0, 0.03, DUNKEL, { f: 0.004 });
  quader(-0.9, -0.82, 0.03, 0.25, 0.03, 0.44, LACK, { f: 0.004 });
  quader(-0.94, -0.78, -0.01, 0.29, 0.44, 0.57, GELB, { f: 0.012 });
  quader(-0.9, -0.88, 0.2, 0.27, 0.57, 0.65, DUNKEL, { f: 0.002 });
  quader(-0.84, -0.82, 0.2, 0.27, 0.57, 0.65, DUNKEL, { f: 0.002 });
  zyl('z', [-0.86, 0.14, 0], 0.024, 0.57, 0.66, '#8f9599', { seg: 14 });
  N.stoff('metall');
  zyl('z', [-0.86, 0.05, 0], 0.011, 0.57, 0.8, '#b08d3e', { seg: 8 });
  N.stoff('lack');
  zyl('y', [-0.86, 0, 0.86], 0.062, 0.02, 0.056, DUNKEL, { seg: 24, f: 0.004 });
  N.stoff('matt');
  N.scheibe('y', [-0.86, 0.0578, 0.86], 0.054, 0, '#f4f1e6', '#fbfaf4', 1);
  for (let i = 0; i <= 8; i++) {
    const a = ((-130 + i * 32.5) * PI) / 180;
    rohr([[-0.86 - 0.04 * sin(a), 0.0592, 0.86 + 0.04 * cos(a)], [-0.86 - 0.048 * sin(a), 0.0592, 0.86 + 0.048 * cos(a)]], 0.0012, i > 5 ? '#b3261e' : '#23272a', { seg: 4 }); // prettier-ignore
  }
  schraube('y', -0.86, 0.058, 0.86, 0.005, 0.0045);
  // the beam: its zero is its underside, the pistons go up into the cylinders
  N.teil('balken').stoff('lack');
  for (const y of [-0.1, 0.1]) quader(-0.5, 0.5, y - 0.04, y + 0.04, 0, 0.09, '#54636c', { f: 0.004 });
  for (const x of [-0.3, 0, 0.3]) quader(x - 0.06, x + 0.06, -0.15, 0.15, 0.09, 0.11, '#54636c', { f: 0.003 });
  for (const x of [-0.5, 0.5]) quader(min(x, x * 1.105), max(x, x * 1.105), -0.12, 0.12, 0.02, 0.08, DUNKEL, { f: 0.003 }); // prettier-ignore
  N.stoff('metall');
  for (const x of [-0.3, 0, 0.3]) zyl('z', [x, 0, 0], 0.021, 0.11, 0.55, '#d6dadd', { seg: 18 });
  // the lever: its zero is the pin, it points to him
  N.teil('hebel').stoff('metall');
  quader(-0.018, 0.018, -0.09, 0.05, -0.012, 0.012, '#8f9599', { f: 0.002 });
  zyl('y', [0, 0, 0], 0.0115, 0.05, 0.6, '#8f9599', { seg: 10 });
  N.stoff('matt');
  zyl('y', [0, 0, 0], 0.0165, 0.4, 0.61, '#1d1e20', { seg: 12, f: 0.004 });
  N.teil('zeiger').stoff('matt');
  quader(-0.0016, 0.0016, 0, 0.0012, -0.012, 0.043, '#b3261e', { f: 0 });
  N.teil('ventil').stoff('lack');
  zyl('z', [0, 0, 0], 0.026, 0.02, 0.034, '#b3261e', { seg: 16, f: 0.004 });
  quader(-0.024, 0.024, -0.004, 0.004, 0.034, 0.038, '#7d1a14', { f: 0 });
  zyl('z', [0, 0, 0], 0.006, 0, 0.02, '#8f9599', { seg: 8 });
  // a timber as long as the panels
  N.teil('kantholz').stoff('matt');
  quader(-0.4, 0.4, -0.05, 0.05, 0, 0.08, '#cfae7a', { f: 0.004 });
}
// a cart for the block: castors, a top it slides on, as high as h; its zero on the ground
function blockwagen(N, h) {
  N.teil('wagen').stoff('lack');
  for (const x of [-0.4, 0.4])
    for (const y of [-0.2, 0.2]) {
      N.quader(x - 0.02, x + 0.02, y - 0.02, y + 0.02, 0.13, h - 0.05, LACK, { f: 0.003 });
      N.stoff('matt');
      N.zyl('x', [0, y + 0.012, 0.05], 0.05, x - 0.013, x + 0.013, '#2b2d2f', { seg: 18, f: 0.004 });
      N.stoff('metall');
      for (const v of [-1, 1]) N.quader(x + v * 0.018 - 0.002, x + v * 0.018 + 0.002, y - 0.014, y + 0.022, 0.05, 0.125, STAHL, { f: 0 }); // prettier-ignore
      N.quader(x - 0.03, x + 0.03, y - 0.03, y + 0.03, 0.122, 0.132, STAHL, { f: 0 });
      N.stoff('lack');
    }
  for (const z of [0.2, h - 0.07]) {
    for (const y of [-0.2, 0.2]) N.quader(-0.38, 0.38, y - 0.015, y + 0.015, z, z + 0.035, LACK, { f: 0.002 });
    for (const x of [-0.4, 0.4]) N.quader(x - 0.015, x + 0.015, -0.18, 0.18, z, z + 0.035, LACK, { f: 0.002 });
  }
  N.stoff('matt');
  N.quader(-0.46, 0.46, -0.245, 0.245, h - 0.035, h, FILMP, { f: 0.003 });
  N.quader(-0.4606, 0.4606, -0.2456, 0.2456, h - 0.03, h - 0.006, '#b99a6b', { f: 0 });
}
{
  const PX = -0.55, // the press
    TX = 1.2, // the table where the glue goes on, there lies the panel, there the device waits
    TP = 1.09,
    TH = 0.86,
    TD = 0.62,
    TG = [1.69, 0.02],
    PU = [PX - 0.86, 0.235, 0.63], // the pin of the lever
    WP = [1.62, 1.35]; // the cart waits
  GGFSTAT.zeichne('rahmenpresse', {
    sperr: [
      [PX - 0.55, PX + 0.55, -0.24, 0.26],
      [TX - 0.55, TX + 0.55, -0.22, 0.22],
      [PX - 0.9, PX - 0.8, 0.05, 0.25],
    ],
    bau(Z) {
      const d = masse(Z, Z.d),
        { P, w, l } = d,
        N = Z.neu();
      Z.dazu(Z.tisch({ w: 1.35, d: TD, h: TH, matte: false }), TX, 0, 0);
      rahmenpresse(N, w, l);
      blockwagen(N, PRESSE.tisch);
      N.teil('schale');
      schaleZ(N, 0, 0, 0, 0.19, 0.3);
      const Q = N.fertig(),
        g = k => Z.netz(Q, k);
      Z.dazu(g('fest'), PX, 0, 0);
      Z.dazu(g('schale'), ...TG, TH);
      d.balken = Z.dazu(g('balken'));
      d.hebel = Z.dazu(g('hebel'), ...PU);
      Z.griff(d.hebel, {
        l: [0, 0.54, 0],
        r: [0, 0.445, 0],
        oben: true,
        kasten: [0.033, 0.24, 0.033],
        mitte: [0, 0.5, 0],
      });
      d.zeiger = Z.dazu(g('zeiger'), PX - 0.86, 0.0608, 0.86);
      d.ventil = Z.dazu(g('ventil'), PX - 0.81, 0.2, 0.57);
      d.wagen = Z.dazu(g('wagen'));
      d.holz = [0, 1].map(() => {
        const k = Z.dazu(g('kantholz'));
        return Z.griff(k, { kasten: [0.8, 0.1, 0.08], mitte: [0, 0, 0.04] });
      });
      Z.dazu(FSTOFF.gruppe(FMBLOCK.bock(M.lang, w, 0.5), 'bock'), 2.3, 0, 0);
      Z.dazu(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), 1.62, 0.05, 0);
      d.pl = platten(Z, P, { x: PX, y: 0, z: PRESSE.tisch, px: 2.3, py: 0, pz: 0.5, paz: 90 });
      d.perl = perlen(Z, P, d.pl.o);
      d.film = film(Z);
      d.ger = geraet(Z, d.wr);
      d.uhr = uhr(Z);
      Z.hin(d.uhr, 0.6, 0.21, TH, 32);
    },
    bild(Z, was, u) {
      const { d } = Z,
        { n, w, l, t } = d,
        R = ['walze', 'einlegen', 'voll', 'pumpen', 'druck', 'trocknen', 'heraus'].indexOf(was),
        ist = k => (R > k ? 1 : R < k ? 0 : u),
        ZT = PRESSE.tisch,
        zo = ZT + t,
        hand = d.pl.hand,
        ich = { x: TP, y: 0.64, az: 180, an: [TP, 0, TH] },
        f = 0.24 + w / 2,
        A = [TP, 0.64], // before the table, before the press, at the pump
        E = [PX + 0.02, 0.66],
        PP = [PX - 0.86, 1.06];
      let du = null,
        auf = 0,
        inHand = true;
      d.pl.o.y = 0;
      // ---------------- the panel on the table: there and back with the device ----------------
      const s0 = ist(0),
        x0 = l / 2 - 0.035,
        g0 = teil(s0, 0.08, 0.2) - teil(s0, 0.82, 0.94),
        b1 = teil(s0, 0.24, 0.5),
        b2 = teil(s0, 0.54, 0.8),
        xg = x0 - 2 * x0 * (b1 - b2),
        gx = mix(TG[0], TP + xg, g0),
        gy = mix(TG[1], mix(...d.bahn, teil(s0, 0.5, 0.54)), g0),
        gz = mix(TH + 0.005, TH + DP + LUFT, g0) + 0.11 * sin(PI * g0) + 0.012 * sin(PI * teil(s0, 0.5, 0.54));
      Z.hin(d.ger, gx, gy, gz, 0);
      d.ger.userData.walze.rotation.z = -(b2 - b1) * ((2 * x0) / RW);
      if (R === 0) {
        Z.hin(hand, TP, 0, TH + DP / 2, 0);
        Object.assign(ich, { x: clamp(gx * 0.9 + 0.1, 0.9, 1.5), an: [gx, gy, gz + 0.1], e: u > 0.02 && u < 0.98 ? d.ger : null }); // prettier-ignore
      }
      // ---------------- over to the press, into it, into the corner ----------------
      // k: from the table (0) into the corner (1); z: where the panel comes to lie
      const hinein = (k, z) => {
        const g = teil(k, 0.14, 0.56),
          az = 180 + 90 * (teil(k, 0.12, 0.27) - teil(k, 0.42, 0.56)),
          px = mix(A[0], E[0], g),
          py = mix(A[1], 1.02, teil(k, 0.1, 0.24)) - (1.02 - E[1]) * teil(k, 0.54, 0.7),
          vor = mix(mix(A[1], f, teil(k, 0.06, 0.2)), E[1] - 0.045, teil(k, 0.54, 0.7)),
          a = az * D2R,
          x = px + vor * sin(a) + mix(0, 0.03, g),
          y = py + vor * cos(a),
          hz = mix(mix(TH, 1.16, teil(k, 0.04, 0.2)), z, teil(k, 0.68, 0.8)) + DP / 2,
          r1 = teil(k, 0.86, 0.94),
          r2 = teil(k, 0.88, 0.96),
          hx = mix(x, PX, r1),
          hy = mix(y, 0, r2);
        Z.hin(hand, hx, hy, hz, az - 180);
        Object.assign(ich, { x: px, y: py, az, an: [hx, hy, hz], e: k > 0.01 && k < 0.82 ? hand : null });
        if (k >= 0.82 && k < 0.985) {
          // the left hand pushes the open end to the right, the right one the front edge back
          const hoch = z > ZT + 0.12;
          ich.l = [hx + l / 2 + (hoch ? 0.004 : 0.012), hy + 0.08, hoch ? z - 0.01 : z + DP * 0.6];
          ich.r = [hx - 0.1, hy + w / 2 + (hoch ? 0.004 : 0.012), hoch ? z - FI : z + DP * 0.7];
          ich.lh = schiebt([1, 0, 0], hoch);
          ich.rh = schiebt([0, 1, 0], hoch);
        }
      };
      if (R === 1) {
        hinein(min(1, u / 0.88), ZT);
        // (more than a metre away when it cuts: then the next panel is in his hands at once)
        const k = teil(u, 0.88, 1);
        if (k > 0) Object.assign(ich, { x: mix(E[0], 0.68, k), y: mix(E[1], 0.62, k) + 0.12 * sin(PI * k), az: k > 0.04 ? undefined : 180, an: [TP, 0, TH], l: null, r: null }); // prettier-ignore
      }
      // ---------------- cut: the last one, then the two timbers ----------------
      const s2 = ist(2),
        HZ = [0, 1].map(i => teil(s2, i ? 0.7 : 0.43, i ? 0.9 : 0.63)), // from their brackets onto the stack
        zH = zo + 0.0006;
      for (const [i, k] of HZ.entries()) {
        const v = i ? 1 : -1, // (the rear one first; it lies behind on the brackets)
          y0 = i ? 0.385 : 0.27;
        Z.hin(d.holz[i], PX, mix(y0, v * w * 0.28, teil(k, 0.42, 1)) + (0.5 - y0) * sin(PI * min(1, k * 1.25)) + 0.57 * teil(ist(6), 0.5, 0.86), mix(0.46, zH, teil(k, 0, 0.62)) + 0.07 * sin(PI * teil(k, 0.3, 1)), 0); // prettier-ignore
      }
      if (R === 2) {
        auf = n - 1;
        if (u < 0.36) hinein(mix(0.5, 1, u / 0.36), ZT + (n - 1) * DP);
        else {
          Z.hin(hand, PX, 0, ZT + (n - 0.5) * DP, 0);
          const i = u < 0.67 ? 0 : 1,
            K = d.holz[i],
            q = K.position;
          Object.assign(ich, { x: E[0], y: mix(E[1], 0.76, teil(u, 0.35, 0.4)), an: [q.x, -q.z, q.y], e: (i ? u < 0.92 : u < 0.645) && u > 0.37 ? K : null }); // prettier-ignore
        }
      }
      if (R > 2) {
        auf = n;
        inHand = false;
      }
      nass(d, R > 1 ? 1 : b1, R > 1 ? 1 : b2, ...(R < 2 ? [hand.position.x, -hand.position.z, hand.position.y + DP / 2, R ? -hand.rotation.y / D2R : 0] : [PX, 0, R > 2 ? -1 : ZT + (n - 1) * DP])); // prettier-ignore
      // ---------------- the pump ----------------
      const s3 = ist(3),
        s4 = ist(4),
        s6 = ist(6),
        H3 = clamp((s3 - 0.2) / 0.8, 0, 1) * 5, // five strokes until it lies on
        H4 = clamp((s4 - 0.02) / 0.9, 0, 1) * 3, // three more for the pressure
        hub = (H, weich) => floor(H) + teil(H % 1, 0.4, weich), // (up without a load, then down)
        zu = hub(min(H3, 4.9999), 0.96) / 5 >= 0.98 ? 1 : hub(min(H3, 4.9999), 0.96) / 5,
        druck = s4 > 0 ? hub(min(H4, 2.9999), 0.98) / 3 : 0,
        offen = teil(s6, 0.1, 0.32),
        zB = mix(mix(PRESSE.auf, zH + 0.08, zu), PRESSE.auf, offen);
      Z.hin(d.balken, PX, 0, zB);
      d.zeiger.rotation.z = ((-130 + 200 * druck * (1 - teil(s6, 0.08, 0.13)) + (R === 4 ? 2.5 * sin(u * 60) * (1 - u) : 0)) * PI) / 180; // prettier-ignore
      d.ventil.rotation.y = 2.4 * teil(s6, 0.05, 0.14);
      const H = R === 3 ? H3 : R === 4 ? H4 : 0,
        hebt = H % 1 < 0.4 ? glatt((H % 1) / 0.4) : 1 - glatt(((H % 1) - 0.4) / 0.56);
      Z.hin(d.hebel, ...PU, 0, 12 + (R === 4 ? 34 : 48) * hebt + 66 * teil(ist(5), 0.02, 0.14));
      if (R === 3 || R === 4) {
        const k = R === 3 ? teil(u, 0, 0.15) : 1;
        Object.assign(ich, { x: mix(E[0], PP[0], k), y: mix(0.76, PP[1], k), az: k > 0.03 && k < 0.8 ? undefined : 180, an: R === 4 ? [PX - 0.86, 0.06, 0.86] : [PX - 0.3, 0.1, zB], e: k > 0.9 ? d.hebel : null }); // prettier-ignore
      }
      if (R === 5) {
        // the lever out of the way, a last look at the gauge, then he goes
        const k = teil(u, 0.17, 0.5);
        Object.assign(ich, Z.weg([PP, [PX - 0.5, 1.5], [1.3, 2.1]], k), { az: k > 0.01 ? undefined : 180, an: [PX - 0.86, 0.06, 0.86], e: u < 0.15 ? d.hebel : null }); // prettier-ignore
        if (u > 0.5) ich.weg = true;
      }
      d.uhr.userData.geht(teil(ist(5), 0.2, 0.98) * 240);
      // ---------------- out with it: one opens the valve, the other brings the cart, both pull ----------------
      const zieht = teil(s6, 0.5, 0.86),
        faehrt = teil(s6, 0.01, 0.35),
        W2 = Z.weg([WP, [0.35, 1.2], [PX, 0.57]], faehrt);
      Z.hin(d.wagen, W2.x, W2.y, 0, 0);
      if (R === 6) {
        d.pl.o.y = 0.57 * zieht;
        const an = teil(u, 0.34, 0.42),
          ab = teil(u, 0.87, 0.93),
          y = d.pl.o.y,
          zz = ZT + t * 0.5,
          yy = 0.62 + 0.2 * zieht + 0.3 * ab;
        // (each at his end of the block, one hand behind its corner, one on its side)
        du = { x: mix(W2.x + 0.46 + 0.36, PX + 0.8, an), y: mix(W2.y, yy, an), az: mix(270, 212, an), an: [mix(W2.x, PX + l / 2, an), mix(W2.y, y, an), zz] }; // prettier-ignore
        Object.assign(ich, { x: mix(PP[0] + 0.12, PX - 0.82, an), y: mix(0.82, yy, an), az: mix(180, 148, an), an: u < 0.34 ? [PX - 0.3, 0, zB] : [PX - l / 2, y, zz] }); // prettier-ignore
        if (u < 0.015) {
          // (whoever comes into a scene takes hold a moment later)
        } else if (u < 0.34) {
          ich.r = [PX - 0.81, 0.2, 0.612];
          ich.l = [PX - 0.56, 0.2, 1.12];
          ich.rh = { art: 'greif', r: 0.02, f: [0.5 * sin(3 * teil(u, 0.05, 0.14)), -1, -0.6], n: [0, -0.4, -1] };
          ich.lh = { art: 'greif', r: 0.04 };
          if (u < 0.32) {
            du.l = [W2.x + 0.46, W2.y - 0.17, ZT - 0.012];
            du.r = [W2.x + 0.46, W2.y + 0.17, ZT - 0.012];
            du.lh = du.rh = { art: 'kante' };
          }
        } else if (u > 0.4 && u < 0.88)
          for (const [q, v] of [
            [ich, -1],
            [du, 1],
          ]) {
            // prettier-ignore
            const x = PX + v * (l / 2),
              hinten = [x - v * 0.045, y - w / 2 - 0.004, zz],
              seite = [x + v * 0.004, y + w / 2 - 0.09, zz],
              H1 = { art: 'flach', n: [0, 1, 0], f: [-v, 0, 0.1] },
              H2 = { art: 'flach', n: [-v, 0, 0], f: [0, -1, 0.3] };
            // (his right hand is the one behind it at the left end, the left one at the other)
            Object.assign(q, v > 0 ? { l: seite, r: hinten, lh: H2, rh: H1 } : { l: hinten, r: seite, lh: H1, rh: H2 }); // prettier-ignore
          }
      }
      d.perl.stelle(q => teil(druck * (R > 5 ? 0.6 : 1), q.ab * 0.8, 0.3 + q.ab * 0.8));
      const warten = n - auf - (inHand ? 1 : 0);
      d.pl.stelle(auf, max(0, warten), inHand, R < 4 ? 0.5 : mix(0.5, 1, druck));
      return { leute: [ich.weg ? null : ich, du] };
    },
    blick(Z, was, u) {
      if (was === 'walze') return [[0.15, -1.4, 1.78], [1.1, 0.14, 0.97], 45, 'tisch'];
      // (he comes towards the eye at last: it gives way)
      const k = was === 'einlegen' ? teil(u, 0.84, 1) : 0;
      if (was === 'einlegen')
        return u < 0.46
          ? [[-1.75, 2.2, 1.85], [0.32, 0.45, 0.95], 46, 'weg'] // prettier-ignore
          : [[mix(0.82, 1.25, k), mix(1.3, 1.85, k), 1.78], [PX + 0.04, 0.13, 0.93], 46, 'ein'];
      if (was === 'voll') return [[0.95, 1.42, 1.7], [PX + 0.02, 0.12, 0.98], 45, 'voll'];
      if (was === 'pumpen') return [[0.6, 1.95, 1.5], [PX - 0.42, 0.25, 1.02], 48, 'pumpe'];
      if (was === 'druck') return [[PX + 0.62, 1.7, 1.42], [PX - 0.5, 0.24, 1.0], 46, 'druck'];
      if (was === 'trocknen') return [[1.42 - 0.1 * u, 1.62, 1.35], [-0.12, 0.08, 0.98], 42, 'ruhe'];
      return [[-0.3, 2.95, 1.9], [-0.52, 0.3, 0.98], 45, 'heraus'];
    },
  });
}
// ---------------------------------------------------------------- before the glue: panels to the table ----------------------------------------------------------------
function palette(N) {
  N.teil('palette').stoff('matt');
  for (const x of [-0.35, 0, 0.35]) {
    N.quader(x - 0.05, x + 0.05, -0.6, 0.6, 0, 0.022, '#a9824f', { f: 0 });
    for (const y of [-0.53, 0, 0.53]) N.quader(x - 0.05, x + 0.05, y - 0.07, y + 0.07, 0.022, 0.1, '#9a7546', { f: 0.002 }); // prettier-ignore
  }
  for (const y of [-0.53, 0, 0.53]) N.quader(-0.4, 0.4, y - 0.07, y + 0.07, 0.1, 0.122, '#a9824f', { f: 0 });
  for (let i = 0; i < 5; i++) N.quader(-0.4 + i * 0.17, -0.28 + i * 0.17, -0.6, 0.6, 0.122, 0.144, i % 2 ? '#b98f5e' : '#ad8453', { f: 0 }); // prettier-ignore
}
{
  const TX = -0.35, // the glue table, its end is at 0.55
    HT = 0.86,
    XE = 0.52, // … and there ends the pile
    PX = 1.75, // the pallet
    PZ = 0.144,
    WX = 1.8, // the cart
    GA = 1.02, // between it and the table one stands
    NEIG = 8.6, // so many degrees the panels lean on it
    AUGE = 0.16, // where the end of a panel is that he looks along (from GA, he stands 0.14 behind that)
    FLACH = [0.08, 1.36]; // one that lies flat in his hands meanwhile: so much further away, and so high
  GGFSTAT.zeichne('plattenwagen', {
    sperr: [[TX - 0.8, TX + 0.8, -0.3, 0.3]], // prettier-ignore
    bau(Z) {
      const d = masse(Z, Z.d),
        { P, w, l, n } = d,
        N = Z.neu();
      d.rollt = Z.wege.platten === 'wagen';
      Z.dazu(Z.masch(S => MODMOEBEL.leimtisch(S, { zw: 9 }, { w: 1.8, d: 0.8 }), q => q.name !== 'Rohlinge'), TX, 0, 0); // prettier-ignore
      d.pl = platten(Z, P, { x: XE - l / 2, y: 0, z: HT, px: PX, py: 0, pz: PZ, paz: 90 });
      d.lappen = Z.dazu(FSTOFF.gruppe(FMBLOCK.lappen(), 'lappen'));
      if (!d.rollt) {
        palette(N);
        Z.dazu(Z.netz(N.fertig(), 'palette'), PX, 0, 0);
        return;
      }
      d.wagen = Z.dazu(Z.masch(S => MODMOEBEL.plattenwagen(S, { w: 1.25, d: 0.75, h: 1.25 }), q => q.name !== 'Platten')); // prettier-ignore
      // where they stand on it, upright, side by side in rows; the first ones on the far side, the last one before the middle of the side at the table
      const reihe = max(1, floor(1.22 / (w + 0.015))),
        fern = min(n - reihe, reihe * floor((n * 0.45) / reihe)),
        c = cos(NEIG * D2R),
        s8 = sin(NEIG * D2R);
      d.stand = Array.from({ length: n }, (_, i) => {
        const nah = i >= fern,
          j = nah ? i - fern : i,
          rest = nah ? (n - fern) % reihe : 0, // (the innermost row is the one that is not full)
          q = rest && j < rest ? 0 : floor((j - rest) / reihe) + (rest ? 1 : 0),
          m = rest && j < rest ? j : (j - rest) % reihe,
          // (from the ends to the middle)
          platz = Array.from({ length: reihe }, (_, a) => (a - (reihe - 1) / 2) * (w + 0.015)).sort((a, b) => Math.abs(b) - Math.abs(a) || a - b), // prettier-ignore
          aus = 0.012 + (q + 0.5) * 0.0195,
          v = nah ? -1 : 1;
        return [v * (0.185 + aus * c - (l / 2) * s8), platz[m], 0.192 + (l / 2) * c + aus * s8, nah ? 0 : 180, 0, 90 - NEIG]; // prettier-ignore
      });
      d.letzte = fern + ((n - fern) % reihe || reihe) - 1; // the last one he can still reach
      d.cy = 0;
      d.pl.o.platz = i => {
        const q = d.stand[i];
        return [WX + q[0], d.cy + q[1], q[2], q[3], q[4], q[5]];
      };
    },
    bild(Z, was, u) {
      const { d } = Z,
        { n, w, l, t, rollt } = d,
        xp = XE - l / 2,
        hand = d.pl.hand,
        hand2 = d.pl.hand2,
        f = 0.24 + w / 2,
        LO = rollt ? [0.3, w / 2 + 0.085, HT] : [-0.66, -0.12, HT], // the cloth
        L = [],
        ich = { x: GA, y: 0, az: 270, an: [xp, 0, HT] };
      let du = rollt ? null : { x: xp - 0.1, y: -0.72, az: 0, an: [xp, 0, HT] },
        auf = n,
        wartet = 0;
      d.pl.o.wirr = 1;
      Z.hin(d.lappen, ...LO, 25);
      if (was === 'tragen') {
        // ---- from the pallet round the end of the table, one in front (v 1), one behind (v -1). k: 0 at the pallet … 1 it lies; m: the how manieth it is on the table, p: on the pallet
        const trage = (q, H, v, k, m, p) => {
            const g = teil(k, 0.16, 0.86),
              A = [PX - 0.55, 0],
              B = [1.0, 0.95],
              C = [xp, 0.72],
              x = (1 - g) ** 2 * A[0] + 2 * g * (1 - g) * B[0] + g * g * C[0],
              y = (1 - g) ** 2 * A[1] + 2 * g * (1 - g) * B[1] + g * g * C[1],
              dx = (1 - g) * (B[0] - A[0]) + g * (C[0] - B[0]),
              dy = (1 - g) * (B[1] - A[1]) + g * (C[1] - B[1]),
              a0 = Math.atan2(dx, dy) / D2R, // (he looks where he goes; first and last at the pile)
              a1 = mix(mix(90, a0, teil(k, 0.12, 0.34)), -180, teil(k, 0.68, 0.88)),
              az = v > 0 ? a1 : 180 - a1,
              vor = mix(mix(0.55, f, teil(k, 0.1, 0.24)), 0.72, teil(k, 0.74, 0.9)),
              hoch = max(1.1, HT + m * DP + 0.1);
            Z.hin(H, x + vor * sin(az * D2R), v * y + vor * cos(az * D2R), mix(mix(PZ + (p + 0.5) * DP, hoch, teil(k, 0.09, 0.26)), HT + (m + 0.5) * DP, teil(k, 0.88, 0.98)), az); // prettier-ignore
            Object.assign(q, { x, y: v * y, az, an: [H.position.x, -H.position.z, H.position.y], e: k < 0.985 ? H : null }); // prettier-ignore
            L.push(H);
          },
          zurueck = (q, v, k) => {
            const g = 1 - teil(k, 0, 1),
              x = (1 - g) ** 2 * (PX - 0.55) + 2 * g * (1 - g) + g * g * xp,
              y = 2 * g * (1 - g) * 0.95 + g * g * 0.72;
            Object.assign(q, { x, y: v * y, az: k > 0.02 && k < 0.9 ? undefined : k < 0.5 ? (v > 0 ? 180 : 0) : 90, an: [PX, 0, 0.4], e: null }); // prettier-ignore
          };
        if (u < 0.72) {
          // each comes and goes: one takes while the other lays down
          const eins = u < 0.1 ? 0 : 1,
            zwei = u < 0.46 ? 0 : 1;
          auf = 3 + eins + zwei;
          if (u < 0.46) trage(ich, hand, 1, 0.03 + (u / 0.46) * 0.97, 4, n - 5);
          else zurueck(ich, 1, (u - 0.46) / 0.24);
          if (u < 0.1) trage(du, hand2, -1, 0.8 + u * 2, 3, 0);
          else if (u < 0.33) zurueck(du, -1, (u - 0.1) / 0.23);
          else trage(du, hand2, -1, ((u - 0.33) / 0.46) * 0.97, 5, n - 6);
          wartet = n - auf - L.length;
        } else {
          // (cut: the last one)
          const k = (u - 0.72) / 0.28;
          auf = n - 1;
          if (k < 0.7) trage(ich, hand, 1, 0.74 + 0.26 * (k / 0.7), n - 1, 0);
          else {
            Object.assign(ich, { x: xp, y: 0.72, az: 180, an: [xp, 0, HT + t] });
            auf = n;
          }
          du.x = xp + 0.05;
          if (k > 0.06) {
            // (he keeps the pile together meanwhile)
            const zz = HT + t * 0.55;
            du.l = [xp - 0.17, -w / 2 - 0.006, zz];
            du.r = [xp + 0.22, -w / 2 - 0.006, zz];
            du.lh = du.rh = schiebt([0, -1, 0], true);
          }
        }
      }
      if (rollt) {
        const s0 = was === 'schieben' ? u : 1;
        d.cy = mix(1.1, 0, teil(s0, 0.06, 0.62));
        Z.hin(d.wagen, WX, d.cy, 0, 90);
      }
      if (was === 'schieben') {
        auf = 0;
        wartet = n;
        const k = teil(u, 0.66, 0.98);
        Object.assign(
          ich,
          Z.weg(
            [
              [WX, d.cy + 1.0],
              [1.15, 0.9],
              [GA, 0],
            ],
            k
          ),
          { an: [WX, d.cy, 0.9] }
        );
        if (k < 0.01) ich.az = 180;
        else if (k > 0.86) ich.az = 90;
        if (u > 0.02 && u < 0.64) {
          ich.l = [WX + 0.068, d.cy + 0.603, 1.0];
          ich.r = [WX - 0.068, d.cy + 0.603, 1.0];
          ich.lh = { art: 'greif', r: 0.018, f: [-0.4, -1, 0.1], n: [-1, 0.2, 0] };
          ich.rh = { art: 'greif', r: 0.018, f: [0.4, -1, 0.1], n: [1, 0.2, 0] };
        }
      } else if (was === 'ziehen') {
        // ---- k: 0 it stands on the cart (its place i) … 1 he is back; m: the how manieth it is on the table
        const zieh = (k, i, m) => {
          const q = d.stand[i],
            g = teil(k, 0.24, 0.52),
            az = 90 + 180 * g,
            a = az * D2R,
            zl = HT + m * DP + DP / 2,
            // its lower end: before his knees, up to the table's edge, then over it
            vor = mix(0.55, 0.34, teil(k, 0.13, 0.26)),
            heb = teil(k, 0.44, 0.64),
            ex = mix(GA + vor * sin(a), XE, teil(k, 0.6, 0.8)),
            ey = q[1] * (1 - teil(k, 0.13, 0.3)) + vor * cos(a) * (k < 0.58 ? 1 : 0),
            ez = mix(mix(q[2] - (l / 2) * cos(NEIG * D2R), 0.42, teil(k, 0.12, 0.26)), zl + 0.05, heb) - 0.05 * teil(k, 0.7, 0.82), // prettier-ignore
            // it tips while it comes up, so it need not go higher than his shoulders – as far as the edge of the table and the pile lets it
            vorn = Math.max(0.02, ex - XE - 0.035),
            frei = Math.atan2(zl + 0.03 * Math.min(1, (vorn - 0.02) / 0.08) - ez, vorn) / D2R,
            ky = k < 0.45 ? mix(90 - NEIG, 90, teil(k, 0.12, 0.2)) : Math.max(90 * (1 - teil(k, 0.45, 0.78)), Math.min(90, frei)), // prettier-ignore
            w0 = ky * D2R,
            // (from the leaning place into his hands without a jump)
            los = 1 - teil(k, 0.12, 0.26),
            cx = ex + (l / 2) * cos(w0) * sin(a),
            cy = ey + (l / 2) * cos(w0) * cos(a);
          Z.hin(hand, mix(cx, WX + q[0], los), cy, mix(ez + (l / 2) * sin(w0), q[2], los), az - 90, 0, ky);
          Object.assign(ich, { x: GA - 0.05 * teil(k, 0.56, 0.7) + 0.05 * teil(k, 0.82, 0.9), az, an: [hand.position.x, 0, hand.position.y], e: k > 0.02 && k < 0.82 ? hand : null }); // prettier-ignore
          L.push(hand);
        };
        const spaet = u > 0.55, // (cut: it is the last one)
          k = spaet ? (u - 0.55) / 0.45 : u / 0.55;
        auf = spaet ? n - 1 : 0;
        wartet = spaet ? 0 : n - 1;
        if (k < 0.84) zieh(k, spaet ? d.letzte : n - 1, auf);
        else {
          auf++;
          // (and round again for the next one)
          Object.assign(ich, { az: 270 - 180 * (spaet ? 0 : teil(k, 0.84, 1)), an: [spaet || k < 0.92 ? xp : WX, 0, 0.9] }); // prettier-ignore
        }
      } else if (was === 'ansehen') {
        // ---- along one edge, then along the other ----
        const an = rollt ? 1 : teil(u, 0, 0.14),
          nimmt = teil(u, 0.24, 0.4),
          // no further up than his wrists follow both ways, and no corner of it in the pile below (its far end hangs a little)
          hoch = Math.min(48, Math.asin(clamp((1.51 - HT - (n - 1) * DP) / w, 0.3, 1)) / D2R),
          rolle = hoch * (teil(u, 0.36, 0.47) - 2 * teil(u, 0.58, 0.76) + teil(u, 0.89, 0.99)),
          zurueck = teil(u, 0.26, 0.42);
        auf = n - 1;
        Object.assign(ich, { x: mix(xp, GA - 0.08, an) + 0.22 * zurueck, y: 0.72 * (1 - teil(u, 0.04, 0.16)) * (rollt ? 0 : 1), az: an > 0.03 && an < 0.9 && !rollt ? undefined : an > 0.5 ? 270 : 180 }); // prettier-ignore
        // on edge it is before his eye; to be turned it goes down and away from him, else its end would sweep through his face
        const kx = rolle * D2R,
          flach = (cos(kx) - cos(hoch * D2R)) / (1 - cos(hoch * D2R)),
          oben = mix(1.58 - (w / 2) * sin(hoch * D2R), FLACH[1], flach);
        Z.hin(hand, mix(xp, GA - AUGE - FLACH[0] * flach - l / 2, zurueck), 0, mix(HT + (n - 0.5) * DP, oben, nimmt), 180, rolle, -5 * nimmt); // prettier-ignore
        L.push(hand);
        ich.e = u > 0.17 ? hand : null;
        ich.an = [GA - 0.9, -0.1 * sin(kx), 1.52];
        if (du) {
          // the other one wipes the next one meanwhile
          const da = teil(u, 0.06, 0.2),
            k = clamp((u - 0.2) / 0.72, 0, 1),
            wx = u < 0.2 ? mix(LO[0], -0.24, da) : -0.1 - 0.14 * cos(k * PI * 7),
            wy = u < 0.2 ? mix(LO[1], -w * 0.3, da) : mix(-w * 0.32, w * 0.34, k),
            zz = HT + (n - 1) * DP;
          Object.assign(du, { x: mix(xp - 0.1, mix(-0.42, clamp(wx - 0.14, -0.36, -0.12), da), teil(u, 0, 0.07)), an: [wx, wy, zz] }); // prettier-ignore
          if (u > 0.05) {
            Z.hin(d.lappen, wx, wy, mix(HT, zz + 0.001, da) + 0.05 * sin(PI * da), 25 * (1 - da));
            du.r = [wx, wy, mix(HT, zz, da) + 0.05 * sin(PI * da) + 0.026];
            du.oben = true;
            if (u > 0.2) du.l = [xp - l / 2 + 0.06, -w / 2 + 0.05, zz + 0.004];
          }
        }
      } else if (was === 'stapel') {
        // ---- back onto the pile, and all of it flush ----
        const ab = teil(u, 0.02, 0.2),
          s = rollt ? clamp((u - 0.56) / 0.4, 0, 1) : clamp((u - 0.28) / 0.6, 0, 1), // straightening
          stoss = Math.abs(sin(s * PI * 4)),
          zz = HT + t * 0.55;
        d.pl.o.wirr = 1 - glatt(s);
        ich.x = GA + 0.14 - 0.22 * ab;
        if (u < 0.22) {
          auf = n - 1;
          Z.hin(
            hand,
            mix(GA - AUGE - FLACH[0] - l / 2, xp, ab),
            0,
            mix(FLACH[1], HT + (n - 0.5) * DP, ab),
            180,
            0,
            -5 * (1 - ab)
          );
          L.push(hand);
          if (u < 0.205) ich.e = hand;
        }
        ich.an = [xp, 0, HT + t];
        const m = 1 + 14 * d.pl.o.wirr;
        if (rollt && u > 0.24 && u < 0.56) {
          // the cloth first, from side to side
          const holt = teil(u, 0.28, 0.35),
            k = clamp((u - 0.35) / 0.19, 0, 1),
            wx = mix(mix(LO[0], 0.45, holt), 0.02, k),
            wy = mix(LO[1], w * 0.34 * cos(k * PI * 5), holt),
            top = mix(HT, HT + t + 0.001, teil(u, 0.26, 0.32));
          Z.hin(d.lappen, wx, wy, top, 25 * (1 - holt));
          Object.assign(ich, { an: [wx, wy, top], r: [wx, wy, top + 0.026], l: [XE - 0.05, -w / 2 + 0.05, HT + t + 0.004], oben: true }); // prettier-ignore
        } else if (rollt && u >= 0.56) Z.hin(d.lappen, 0.0, -w / 2 - 0.1, HT, 100);
        if (s > 0 && s < 1) {
          const xx = XE + 0.0008 * m + 0.012 * (1 - stoss);
          ich.l = [xx, -w * 0.3, zz];
          ich.r = [xx, w * 0.3, zz];
          ich.lh = ich.rh = schiebt([1, 0, 0], true);
          if (du) {
            const yy = -w / 2 - 0.0008 * m - 0.012 * stoss;
            du.l = [xp - 0.2, yy, zz];
            du.r = [xp + 0.2, yy, zz];
            du.lh = du.rh = schiebt([0, -1, 0], true);
          }
        }
        if (du) du.x = xp;
      }
      d.pl.stelle(auf, wartet, L, 0);
      return { leute: [ich, du] };
    },
    blick(Z, was, u) {
      const v = Z.d.rollt ? -1 : 1;
      if (was === 'tragen') return u < 0.72 ? [[-1.95, 0.75, 1.95], [0.75, 0.0, 0.8], 46, 'tragen'] : [[-1.35, 1.25, 1.8], [0.15, 0, 0.98], 42, 'letzte']; // prettier-ignore
      if (was === 'schieben') return [[-0.55, -2.1, 1.8], [1.3, 0.35, 0.8], 46, 'wagen'];
      if (was === 'ziehen') return u < 0.55 ? [[-0.4, -2.05, 1.8], [0.88, 0.05, 1.04], 48, 'ziehen'] : [[0.35, -2.1, 1.85], [0.92, 0.05, 1.06], 48, 'letzte']; // prettier-ignore
      if (was === 'ansehen') return [[-1.3, v * 1.2, 1.72], [0.42, 0, 1.22], 42, 'peilen'];
      return [[-1.25, v * 1.35, 1.78], [0.25, 0, 0.98], 42, 'stapel'];
    },
  });
}
// ---------------------------------------------------------------- the glue station ----------------------------------------------------------------
{
  const XV = 1.53, // the pile on its lifting table, before the rollers
    XR = -1.64, // the table with rollers behind the press
    XA = 0.36; // there a panel lies when it is through
  GGFSTAT.zeichne('leimstation', {
    sperr: [
      [-1.0, 1.0, -0.3, 0.3],
      [XV - 0.35, XV + 0.35, -0.2, 0.2],
      [XR - 0.4, XR + 0.4, -0.2, 0.2],
    ],
    bau(Z) {
      const d = masse(Z, Z.d),
        { P, w, l, t } = d,
        Q = (d.Q = FZELLE.LEIM({ w, l, t })),
        S = FZELLE.leimstation({ block: { w, l } }),
        g = k => FSTOFF.gruppe(S, k),
        N = Z.neu(),
        zr = Q.tisch;
      d.xb = XR + 0.02; // there the block ends up
      Z.dazu(g('fest'));
      d.walze = Z.dazu(g('walze'), Q.walze[0], 0, Q.walze[1]);
      d.rolle = Z.dazu(g('rolle'), Q.rolle[0], 0, Q.rolle[1]);
      d.platte = Z.dazu(g('platte'));
      d.kolben = Z.dazu(g('kolben'));
      d.schieber = Z.dazu(g('schieber'));
      // a table with rollers: two sides, eleven rollers, four legs
      N.teil('fest').stoff('lack');
      const b = max(w / 2, 0.2) + 0.05;
      for (const v of [-1, 1]) {
        N.quader(XR - 0.47, XR + 0.47, v * b - 0.012, v * b + 0.012, zr - 0.09, zr - 0.012, LACK, { f: 0.002 });
        for (const x of [-0.42, 0.42]) {
          N.quader(XR + x - 0.02, XR + x + 0.02, v * (b - 0.005) - 0.02, v * (b - 0.005) + 0.02, 0.02, zr - 0.09, LACK, { f: 0.003 }); // prettier-ignore
          N.stoff('matt');
          N.zyl('z', [XR + x, v * (b - 0.005), 0], 0.03, 0, 0.022, '#1d1e20', { seg: 12 });
          N.stoff('lack');
        }
        N.quader(XR - 0.4, XR + 0.4, v * (b - 0.005) - 0.012, v * (b - 0.005) + 0.012, 0.22, 0.25, LACK, { f: 0.002 });
      }
      // the lifting table under the pile: foot, bellows, top
      N.quader(XV - 0.4, XV + 0.4, -b, b, 0.012, 0.09, DUNKEL, { f: 0.006 });
      N.teil('hub').stoff('lack');
      N.quader(XV - 0.41, XV + 0.41, -b, b, -0.035, 0, LACK, { f: 0.004 });
      N.teil('balg').stoff('matt');
      for (let i = 0; i < 9; i++) {
        N.quader(XV - 0.37, XV + 0.37, -b + 0.03, b - 0.03, (i + 0.1) / 9, (i + 0.55) / 9, '#23272a', { f: 0 });
        N.quader(XV - 0.355, XV + 0.355, -b + 0.045, b - 0.045, (i + 0.55) / 9, (i + 1.1) / 9, '#15181a', { f: 0 });
      }
      N.teil('rolle').stoff('metall');
      N.zyl('y', [0, 0, 0], 0.024, -b + 0.013, b - 0.013, '#aab0b3', { seg: 12 });
      N.stoff('matt');
      N.quader(0.0225, 0.0245, -b + 0.03, b - 0.03, -0.003, 0.003, '#5d6366', { f: 0 });
      // how far it is, on the screen of the desk
      N.teil('balken').stoff('matt');
      N.quader(0, 0.16, 0, 0.0012, 0, 0.02, '#23272a', { f: 0 });
      const F = N.fertig();
      Z.dazu(Z.netz(F, 'fest'));
      d.hub = Z.dazu(Z.netz(F, 'hub'));
      d.balg = Z.dazu(Z.netz(F, 'balg'));
      d.rollen = viele(Z, GGFKIT.ausNetz(F, 'rolle'), 10);
      d.zeit = Z.dazu(Z.netz(F, 'balken'), Q.pult[0] + 0.08, Q.pult[1] + 0.0025, 1.25);
      d.zeit.rotation.y = PI;
      d.pl = platten(Z, P, { x: Q.presse, y: 0, z: zr, px: XV, py: 0, pz: 0, paz: 0 });
      d.perl = perlen(Z, P, d.pl.o);
      d.film = film(Z);
      d.uhr = uhr(Z);
      Z.hin(d.uhr, Q.pult[0], Q.pult[1] - 0.04, 1.4, 0);
      d.zo = zr + t;
    },
    bild(Z, was, u) {
      const { d } = Z,
        { n, w, l, t, Q, zo } = d,
        R = ['walze', 'stapeln', 'zu', 'warm', 'heraus'].indexOf(was),
        ist = k => (R > k ? 1 : R < k ? 0 : u),
        hand = d.pl.hand,
        zb = Q.band + DP / 2,
        xp = Q.presse,
        zt = Q.tisch,
        ich = { x: XV - 0.03, y: 0.7, az: 180, an: [XV, 0, Q.band] },
        L = [];
      let auf = 0,
        wartet = n - 1,
        lauf = 0, // how far the rollers have turned (metres), the panel under way
        nassBis = 0;
      // ---------------- a panel through the rollers: k 0 on the pile … 1 it lies behind them ----------------
      const durch = k => {
        const s = 0.26 * teil(k, 0.14, 0.32) + (XV - XA - 0.26) * clamp((k - 0.3) / 0.62, 0, 1);
        Z.hin(hand, XV - s, 0, zb, 0);
        lauf = s;
        nassBis = clamp(Q.walze[0] - (XV - s - l / 2), 0, l);
        L.push(hand);
      };
      // ---------------- from there into the press: k; m: the how manieth ----------------
      const legt = (k, m) => {
        const g = teil(k, 0.2, 0.55),
          z = zt + (m + 0.5) * DP,
          hoch = max(1.0, z + 0.06),
          r1 = teil(k, 0.8, 0.9),
          x = mix(XA, xp - 0.022 * (1 - r1), g);
        Z.hin(hand, x, 0.02 * g * (1 - r1), mix(mix(zb, hoch, teil(k, 0.1, 0.24)), z, teil(k, 0.55, 0.7)), 0);
        L.push(hand);
        nassBis = l;
        Object.assign(ich, { x: mix(XA + 0.09, xp, g), an: [x, 0, z], e: k < 0.72 ? hand : null });
        if (k > 0.72 && k < 0.95) {
          // against the pusher and the strip behind
          const h = m > 6,
            y = 0.02 * (1 - r1);
          ich.r = [x - l / 2 - (h ? 0.004 : 0.012), 0.08, h ? z - 0.012 : z + 0.004];
          ich.l = [x + 0.12, y + w / 2 + (h ? 0.004 : 0.012), h ? z - FI : z + 0.004];
          ich.rh = schiebt([-1, 0, 0], h);
          ich.lh = schiebt([0, 1, 0], h);
        }
      };
      if (R === 0) {
        durch(u);
        // he pushes until the rollers have it, then he goes along
        const geht = teil(u, 0.37, 0.7),
          x = hand.position.x;
        ich.x = mix(XV - 0.03, XA + 0.09, geht);
        ich.an = [mix(x, Q.walze[0] - 0.2, teil(u, 0.3, 0.5)), 0, Q.band];
        if (u > 0.03 && u < 0.36) {
          ich.l = [x + l / 2 + 0.01, 0.05, zb + 0.004];
          ich.r = [x + 0.06, w / 2 - 0.05, zb + DP / 2 + 0.004];
          ich.lh = schiebt([1, 0, 0], false);
          ich.rh = { art: 'flach', oben: true };
        } else if (u > 0.58 && u < 0.92) {
          // (then both hands along its dry edge: it runs straight)
          ich.l = [min(x + 0.13, Q.walze[0] - 0.12), w / 2 + 0.006, zb + 0.004]; // (not between the rollers)
          ich.r = [x - 0.2, w / 2 + 0.006, zb + 0.004];
          ich.lh = { art: 'flach', n: [0, -1, 0], f: [-1, 0, 0.12] };
          ich.rh = { art: 'flach', n: [0, -1, 0], f: [1, 0, 0.12] };
        } else if (u >= 0.92) ich.e = hand;
      } else if (R === 1) {
        if (u < 0.56) {
          const k = u / 0.56;
          // (he puts it onto those that lie there already)
          legt(k, 0);
        } else {
          // (cut: the last one, no glue on it)
          auf = n - 1;
          wartet = 0;
          legt((u - 0.56) / 0.44, n - 1);
        }
      } else {
        auf = n;
        wartet = 0;
      }
      // ---------------- the film: grows under the roller, comes along on the panel ----------------
      {
        const x = hand.position.x,
          z = hand.position.y + DP / 2 + LUFT,
          y = -hand.position.z,
          Lm = R === 0 ? nassBis : R === 1 ? l : 0,
          letzte = R === 1 && u >= 0.56,
          zl = zt + (n - 1) * DP + LUFT;
        if (letzte) d.film.setz(0, xp, 0, zl, 0, 0, 0, gr(l - 0.008, w - 0.008, 1));
        else if (Lm > 0.012) d.film.setz(0, x - l / 2 + Lm / 2, y, z, 0, 0, 0, gr(Lm - 0.008, w - 0.008, 1));
        else d.film.setz(0, 0, 0, -1, 0, 0, 0, 0.0001);
        d.film.setz(1, 0, 0, -1, 0, 0, 0, 0.0001);
      }
      d.walze.rotation.z = -lauf / 0.03;
      d.rolle.rotation.z = lauf / 0.03;
      // the pile keeps its height
      const top = Q.band - wartet * DP;
      d.pl.o.pz = top;
      Z.hin(d.hub, 0, 0, top);
      Z.hin(d.balg, 0, 0, 0.09);
      d.balg.scale.y = top - 0.125;
      // ---------------- the press ----------------
      const s2 = ist(2),
        s4 = ist(4),
        zu = teil(s2, 0.3, 0.72),
        druck = teil(s2, 0.7, 0.98),
        offen = teil(s4, 0.1, 0.34),
        zP = mix(mix(Q.auf, zo + 0.0004, zu), Q.auf, offen),
        raus = teil(s4, 0.4, 0.86),
        xb = mix(xp, d.xb, raus);
      Z.hin(d.platte, 0, 0, zP);
      Z.hin(d.kolben, 0, 0, Q.joch);
      d.kolben.scale.y = max(0.02, Q.joch - zP - 0.085);
      Z.hin(d.schieber, xb + l / 2 + 0.0006, 0, zt);
      d.pl.o.x = xb;
      // (each roller turns once the block is on it)
      for (let i = 0; i < 10; i++) {
        const x = XR - 0.405 + i * 0.09;
        d.rollen.setz(i, x, 0, zt - 0.024, 0, 0, max(0, x - xb + l / 2) / 0.024 / D2R);
      }
      if (R === 2) {
        const k = teil(u, 0.02, 0.2);
        Object.assign(ich, { x: mix(xp, Q.pult[0], k), y: mix(0.7, 1.0, k), an: u < 0.3 ? [Q.pult[0], Q.pult[1], 1.05] : [xp, 0, zP] }); // prettier-ignore
        if (u > 0.18 && u < 0.84) {
          const tief = 0.008 * teil(u, 0.26, 0.3);
          for (const [h, v] of [['l', 1], ['r', -1]]) ich[h] = [Q.pult[0] + v * Q.knoepfe, Q.pult[1] + 0.055, Q.ph + 0.006 - tief]; // prettier-ignore
          ich.lh = ich.rh = { art: 'flach', oben: true };
        }
      } else if (R === 3) {
        const k = teil(u, 0.02, 0.42);
        Object.assign(ich, Z.weg([[Q.pult[0], 1.0], [-1.7, 1.2], [-2.65, 2.0]], k), { az: k > 0.01 ? undefined : 180, an: [xp, 0, zo] }); // prettier-ignore
        if (u > 0.42) ich.weg = true;
      } else if (R === 4) {
        const k = teil(u, 0.32, 0.46),
          vorn = xb - l / 2;
        Object.assign(ich, { x: mix(Q.pult[0], XR - 0.1, k), y: mix(1.0, 0.74, k), an: k < 0.4 ? [xp, 0, zP] : [xb - 0.1, 0, zo] }); // prettier-ignore
        if (u > 0.015 && u < 0.12) {
          for (const [h, v] of [['l', 1], ['r', -1]]) ich[h] = [Q.pult[0] + v * Q.knoepfe, Q.pult[1] + 0.055, Q.ph + 0.002]; // prettier-ignore
          ich.lh = ich.rh = { art: 'flach', oben: true };
        } else if (u > 0.5 && u < 0.95) {
          // it comes by itself: he keeps it straight with both hands
          ich.r = [vorn + 0.05, w / 2 + 0.004, zo - t * 0.35];
          ich.l = [max(vorn + 0.38, XR + 0.0), w / 2 - 0.05, zo + 0.004];
          ich.rh = { art: 'flach', n: [0, -1, 0], f: [-0.3, 0, 1] };
          ich.lh = { art: 'flach', oben: true };
        }
      }
      d.perl.stelle(q => teil(druck * (R > 3 ? 0.7 : 1), q.ab * 0.7, 0.3 + q.ab * 0.7));
      const min_ = teil(ist(3), 0.1, 0.98);
      d.uhr.userData.geht(min_ * 30);
      d.zeit.scale.x = max(0.001, min_);
      d.pl.stelle(auf, wartet, L, R < 2 ? 0.5 : mix(0.5, 1, druck));
      return { leute: [ich.weg ? null : ich, null] };
    },
    blick(Z, was, u) {
      if (was === 'walze') return [[mix(1.05, 0.35, glatt(u)), -1.95, 1.72], [mix(1.12, 0.5, glatt(u)), 0.12, 0.98], 45, 'hinten']; // prettier-ignore
      if (was === 'stapeln') return u < 0.56 ? [[mix(0.35, -0.42, teil(u, 0, 0.3)), -2.0, mix(1.72, 2.05, teil(u, 0, 0.3))], [mix(0.5, -0.36, teil(u, 0, 0.3)), 0.12, 1.04], 46, 'hinten'] : [[0.88, 1.8, 1.76], [-0.34, 0.06, 0.98], 46, 'vorn']; // prettier-ignore
      if (was === 'zu') return [[0.3, 2.0, 1.6], [-1.0, 0.18, 1.05], 48, 'zu'];
      if (was === 'warm') return [[-0.72 - 0.15 * u, 2.1, 1.5], [-0.98, 0.1, 1.06], 43, 'warm'];
      return [[-2.0, -2.0, 1.78], [-1.36, 0.12, 0.98], 48, 'heraus'];
    },
  });
}
// ---------------------------------------------------------------- into the saw with a lifting table ----------------------------------------------------------------
// What free hands cannot do (gg/gg_hand.js): a foot on a pedal while both hands hold the bar, and down on one knee, a hand at either clamp. Where hands and foot are the scene says
// picture by picture (its own frame); so this joins the grips of gg/gg_hand_griffe.js
const HUB = { G: null, kniet: false, l: [0, 0, 0], r: [0, 0, 0], links: false, fuss: [0, 0, 0], auf: 0, dreh: 0, an: [0, 0, 0] }; // prettier-ignore
{
  const _a = v3(),
    _f = v3(),
    _t = v3();
  // a place of the scene in the figure's frame: x left, y up, z ahead
  const inIhm = (K, p) => {
    HUB.G.localToWorld(GGFKIT.ort(...p, _a));
    const a = K.fr.az * D2R,
      x = _a.x - K.fr.x,
      y = -_a.z - K.fr.y;
    return _a.set(y * sin(a) - x * cos(a), _a.y - K.fr.z, x * sin(a) + y * cos(a));
  };
  GGGRIFFE.ART.hubtisch = {
    weich: true,
    abstand: 0.55,
    stand(K) {
      K.ab = 0.55;
      K.kniet = HUB.kniet;
    },
    bewege(K, t, H, G) {
      const kn = HUB.kniet;
      if (kn) G.knien(H, K, 0, 0.53, 0.36);
      else {
        // the weight on one leg, the ball of the other foot on the pedal
        const F = HUB.links ? H.fL : H.fR,
          k = HUB.auf;
        G.steh(H, 0.32, 0.04, 0.015, 0.14);
        inIhm(K, HUB.fuss);
        H.hx = (HUB.links ? -0.07 : 0.07) * k;
        F.x = mix(F.x, _a.x, k);
        F.z = mix(F.z, _a.z - 0.13, k);
        F.y = _a.y * k;
        F.yaw = mix(F.yaw, 0, k);
      }
      for (const [Z, p, s] of [
        [H.L, HUB.l, 1],
        [H.R, HUB.r, -1],
      ]) {
        // prettier-ignore
        const a = 0.75 + s * HUB.dreh;
        inIhm(K, p);
        if (kn) G.hand(Z, _a, _f.set(-s * cos(a), -sin(a), 0.42), _t.set(s * 0.12, 0.34, 0.93), 'haken', 0.017);
        else G.hand(Z, _a, _f.set(0, -0.36, 0.93), _t.set(-s, 0, 0), 'greif', 0.0165);
      }
      G.blick(H, inIhm(K, HUB.an), 0.9);
    },
  };
}
// The table on four castors: platform 45 × 70 cm, a pair of scissors, a pump for the foot, the lever that lets it down at the handle. Its zero lies on the floor in the middle, the
// handle is at its −y end. On the platform two round pieces of wood in notches: over them the block rolls
const HUBTISCH = { tief: 0.22, bein: 0.6, z0: 0.16, y0: 0.3, rund: 0.195, ueber: 0.045, bar: [-0.46, 0.95], mann: -0.83, last: 0.17, pedal: [-0.34, 0.17], bremse: [-0.35, 0.115], haken: [0.215, -0.45, 0.83] }; // prettier-ignore
function hubwagen(N) {
  const { quader, zyl, rohr } = N,
    blau = '#2f5d7c',
    Q = HUBTISCH;
  N.teil('fest').stoff('lack');
  for (const v of [-1, 1]) {
    quader(v * 0.185 - 0.02, v * 0.185 + 0.02, -0.365, 0.335, 0.108, 0.148, LACK, { f: 0.003, k: 1 });
    quader(-0.165, 0.165, v > 0 ? 0.3 : -0.36, v > 0 ? 0.335 : -0.325, 0.108, 0.148, LACK, { f: 0.003, k: 1 });
  }
  // the pump between the beams, its tank, the hose to the cylinder
  quader(-0.05, 0.05, -0.33, -0.2, 0.112, 0.185, DUNKEL, { f: 0.006 });
  zyl('y', [0.09, 0, 0.15], 0.03, -0.32, -0.12, DUNKEL, { seg: 16, f: 0.004 });
  // the handle: one tube, bent twice; rubber where the hands are, a hook on either side
  rohr(FNETZ.linie([[-0.185, -0.345, 0.14], [-0.185, -0.36, 0.45], [-0.185, Q.bar[0] + 0.015, 0.86], [-0.165, Q.bar[0], 0.94], [-0.12, ...Q.bar], [0.12, ...Q.bar], [0.165, Q.bar[0], 0.94], [0.185, Q.bar[0] + 0.015, 0.86], [0.185, -0.36, 0.45], [0.185, -0.345, 0.14]], 3), 0.0145, blau, { seg: 9 }); // prettier-ignore
  N.stoff('matt');
  for (const v of [-1, 1]) zyl('x', [0, ...Q.bar], 0.0175, v > 0 ? 0.06 : -0.15, v > 0 ? 0.15 : -0.06, '#1d1e20', { seg: 12, f: 0.003 }); // prettier-ignore
  N.stoff('metall');
  for (const v of [-1, 1])
    rohr([[v * 0.19, Q.haken[1] + 0.012, 0.8], [v * 0.225, Q.haken[1] + 0.012, 0.8], [v * 0.235, Q.haken[1] + 0.012, 0.825]], 0.004, STAHL, { seg: 6 }); // prettier-ignore
  // the lever under the bar, at his right hand
  N.teil('hebel').stoff('lack');
  rohr([[0, 0, 0], [0.03, 0.012, -0.012], [0.12, 0.012, -0.018]], 0.0055, '#b3261e', { seg: 7 }); // prettier-ignore
  // pedal and brake: each turns about its axle
  N.teil('pedal').stoff('lack');
  rohr([[0, 0, 0], [0, -0.09, 0.028], [0, -0.17, 0.042]], 0.0105, LACK, { seg: 8 }); // prettier-ignore
  N.stoff('matt');
  quader(-0.045, 0.045, -0.24, -0.155, 0.04, 0.053, '#1d1e20', { f: 0.003, k: 1 });
  N.teil('bremse').stoff('lack');
  zyl('x', [0, -0.05, 0], 0.0085, -0.2, 0.2, '#b3261e', { seg: 10 });
  for (const v of [-1, 1]) {
    quader(v * 0.19 - 0.012, v * 0.19 + 0.012, -0.055, 0.01, -0.005, 0.005, '#b3261e', { f: 0 });
    quader(v * 0.115 - 0.035, v * 0.115 + 0.035, -0.085, -0.045, -0.002, 0.008, '#b3261e', { f: 0.003, k: 1 });
  }
  // the platform: its zero is the middle of its upper face
  N.teil('platte').stoff('lack');
  quader(-0.225, 0.225, -0.35, 0.35, -0.045, -0.002, blau, { f: 0.004, k: 1 });
  N.stoff('matt');
  quader(-0.216, 0.216, -0.341, 0.341, -0.002, 0, '#26292c', { f: 0 });
  for (const u of [-1, 1])
    for (const v of [-1, 1])
      for (const e of [-1, 1]) N.platte('y', [[u * Q.rund + e * 0.034, 0], [u * Q.rund + e * 0.034, 0.018], [u * Q.rund + e * 0.017, 0.03], [u * Q.rund + e * 0.006, 0.011], [u * Q.rund, 0.009], [u * Q.rund, 0]], v * 0.29 - 0.02, v * 0.29 + 0.02, '#b98f5e'); // prettier-ignore
  N.teil('rund').stoff('matt');
  zyl('y', [0, 0, 0], 0.018, -0.325, 0.325, '#cfae7a', { seg: 14, f: 0.002 });
  for (const v of [-1, 1]) quader(0.0165, 0.0184, -0.3, 0.3, v * 0.004 - 0.0008, v * 0.004 + 0.0008, '#94744a', { f: 0 }); // prettier-ignore
  // one leg of the scissors along +y, an axle across, the two halves of the cylinder
  N.teil('bein').stoff('metall');
  quader(-0.005, 0.005, -0.014, Q.bein + 0.014, -0.016, 0.016, '#8f9599', { f: 0.002, k: 1 });
  N.teil('achse').stoff('metall');
  zyl('x', [0, 0, 0], 0.0085, -0.172, 0.172, '#b9bfc2', { seg: 10 });
  N.teil('rohr').stoff('lack');
  zyl('y', [0, 0, 0], 0.026, 0, 0.27, DUNKEL, { seg: 16, f: 0.004 });
  N.teil('stange').stoff('metall');
  zyl('y', [0, 0, 0], 0.013, -0.26, 0, '#d6dadd', { seg: 12 });
  // a castor: its zero on the floor under the pin, it goes +y
  N.teil('rad').stoff('matt');
  zyl('x', [0, -0.028, 0.05], 0.05, -0.014, 0.014, '#2b2d2f', { seg: 20, f: 0.005 });
  N.stoff('metall');
  zyl('x', [0, -0.028, 0.05], 0.016, -0.018, 0.018, '#b9bfc2', { seg: 12 });
  for (const v of [-1, 1]) N.platte('x', [[-0.04, 0.045], [-0.016, 0.045], [0.022, 0.1], [-0.03, 0.1]], v * 0.019 - 0.0015, v * 0.019 + 0.0015, STAHL); // prettier-ignore
  quader(-0.024, 0.024, -0.032, 0.026, 0.098, 0.108, STAHL, { f: 0 });
}
{
  // the frame of the film, that of the saw (gg/gg_fertigung_block.js: AUSSEN, INNEN, XT, ZZ, BUEHNE), and where the floor of this scene lies in it
  const BX = 3.35,
    BY = 0.2,
    MS = KSAEGE.M,
    AUSSEN = -MS.l / 2 + MS.strebe - 0.0025,
    INNEN = AUSSEN + 0.005,
    XT = -2.65,
    AUFL = 0.67, // so high the block lies on the gluing table
    ZA = MS.ok + 0.01, // just over the strut: over its edge he tips the block
    ZZ = 0.415; // the clamps' bars
  const q4 = GGFKIT.q4,
    // as the block lies on the table, on its narrow side, in the saw; the clamps drawn tight (all as in gg/gg_fertigung_block.js)
    LIEGT = q4(v3(0, 0, 1), v3(-1, 0, 0), v3(0, -1, 0)),
    ROLLT = q4(v3(0, 1, 0), v3(-1, 0, 0), v3(0, 0, 1)),
    ZWINGE = [1, -1].map(v => q4(v3(0, v * Math.SQRT1_2, Math.SQRT1_2), v3(-1, 0, 0), v3(0, -Math.SQRT1_2, v * Math.SQRT1_2))), // prettier-ignore
    // … hanging at the handle by the fixed jaw
    HAENGT = q4(v3(1, 0, 0), v3(0, -1, 0), v3(0, 0, -1)),
    // … in his hand, the fixed jaw ahead (to +y), both jaws down
    TRAEGT = q4(v3(1, 0, 0), v3(0, 0, 1), v3(0, -1, 0)),
    HOCH = v3(0, 1, 0),
    VOR = v3(1, 0, 0),
    p1 = v3(),
    p2 = v3(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    q3 = new THREE.Quaternion();
  // a curve through four points: [x, y, its way there]
  const bezier = (P, k) => {
    const a = 1 - k,
      f = [a * a * a, 3 * a * a * k, 3 * a * k * k, k * k * k],
      g = [-a * a, a * a - 2 * a * k, 2 * a * k - k * k, k * k];
    return [0, 1].map(i => P.reduce((s, q, j) => s + q[i] * f[j], 0)).concat([0, 1].map(i => P.reduce((s, q, j) => s + q[i] * g[j], 0))); // prettier-ignore
  };
  // even walking: 0 before a, 1 after b, with a soft start and a soft end (or without: he comes from the step before, he goes on in the next)
  const gang = (t, a, b, s0 = 1, s1 = 1) => {
    const u = clamp((t - a) / (b - a), 0, 1),
      q = 0.2,
      f = u - (s0 ? (u < q ? u - (u * u) / (2 * q) : q / 2) : 0) - (s1 && u > 1 - q ? (u - 1 + q) ** 2 / (2 * q) : 0);
    return f / (1 - ((s0 + s1) * q) / 2);
  };
  GGFSTAT.zeichne('hubtisch', {
    sperr: [
      [XT - 0.58 + BX, XT + 0.58 + BX, -0.32 + BY, 0.32 + BY],
      [-0.8 + BX, 2.9, -0.36 + BY, 0.36 + BY],
    ],
    bau(Z) {
      // the film counts its own lifting from the last step of this scene, and `gerade` would find the block still on its way down: it is over by then
      if (Z.r && Z.r.tEins) Z.r.tHeben = Z.r.tEins - FHEBEN.ZEIT.block.fort;
      const d = masse(Z, Z.d),
        { P, w, l, t, n } = d,
        zw = (Z.r && Z.r.pr ? Z.r.pr.art : 'zwingen') === 'zwingen',
        halt = t - 0.02,
        N = Z.neu(),
        // (what belongs to the film stands in its frame)
        F = (d.F = Z.dazu(gruppe())),
        rein = (o, x = 0, y = 0, z = 0, az) => (F.add(o), Z.hin(o, x, y, z, az)),
        inF = V => (F.add(V.G), V);
      // ---- the gluing table as the step before has left it ----
      if (zw) {
        rein(FSTOFF.gruppe(FMBLOCK.tisch(w), 'tisch'), XT);
        const V = inF(viele(Z, GGFKIT.ausNetz(FMBLOCK.klein(w), 'klein'), 5));
        FPRESSE.wo('zwingen', P.l).forEach((x, i) => V.setz(i, XT + x, 0, FMBLOCK.ZW.h + FMBLOCK.ZW.lauf));
      } else {
        rein(FSTOFF.gruppe(FMBLOCK.unten(w, P.l), 'unten'), XT);
        const O = FMBLOCK.oben(),
          ab = [-3.86, -0.98],
          LV = inF(viele(Z, GGFKIT.ausNetz(O, 'laengs'), 2)),
          BV = inF(viele(Z, GGFKIT.ausNetz(O, 'balken'), 5));
        rein(FSTOFF.gruppe(FMBLOCK.bock(M.lang, M.breit), 'bock'), ...ab, 0, 90);
        rein(FSTOFF.gruppe(O, 'platte'), ...ab, 0.09 + M.balken + M.laengs[1]);
        for (const i of [0, 1]) LV.setz(i, ab[0], ab[1] + (i ? -1 : 1) * w * M.q, 0.09 + M.balken);
        FPRESSE.wo('rahmen', P.l).forEach((x, i) => BV.setz(i, ab[0] + x, ab[1], 0.09));
      }
      rein(FSTOFF.gruppe(FMBLOCK.bock(0.8, w, 0.5), 'bock'), XT, -1.36, 0, 90);
      rein(FSTOFF.gruppe(zw ? FMBLOCK.anschlagZ(w, halt) : FMBLOCK.anschlag(w, halt), 'anschlag'), XT, -1.36, 0.5);
      rein(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), XT - 0.8, 0.22, 0);
      // ---- the block: the film's own, whole again ----
      d.block = rein(gruppe());
      if (Z.r && Z.r.ganz) {
        const m = Z.r.ganz,
          g = m.geometry.clone();
        for (const i of m.userData.oben) {
          g.attributes.position.setY(i, l);
          if (i > 7) g.attributes.uv.setY(i, P.l / FBLOCK.PLATTE.l);
        }
        d.block.add(GGFKIT.netz(g, m.material, 'block'));
      } else {
        const z = FNETZ.zufall(23),
          c0 = FNETZ.lin('#b98c57');
        N.teil('block').stoff('matt');
        for (let i = 0; i < n; i++) N.quader(-w / 2, w / 2, i * DP - t / 2, (i + 1) * DP - t / 2, 0, l, FNETZ.hell(c0, 0.8 + 0.34 * z()), { f: 0 }); // prettier-ignore
      }
      hubwagen(N);
      const Q = N.fertig(),
        g = k => Z.netz(Q, k),
        inst = (k, m) => {
          const V = viele(Z, GGFKIT.ausNetz(Q, k), m);
          d.hub.add(V.G);
          return V;
        };
      if (Q['block:matt']) d.block.add(g('block'));
      // ---- the lifting table ----
      d.hub = rein(gruppe(g('fest')));
      for (const k of ['hebel', 'pedal', 'bremse', 'platte', 'rohr', 'stange']) d.hub.add((d[k] = g(k)));
      d.rund = [-1, 1].map(v => {
        const m = g('rund');
        d.platte.add(GGFKIT.setz(m, v * HUBTISCH.rund, 0, 0.027));
        return m;
      });
      d.bein = inst('bein', 4);
      d.achse = inst('achse', 5);
      d.rad = inst('rad', 4);
      // ---- two long clamps, on their hooks ----
      const K = FMBLOCK.zwinge(w + 0.005);
      d.zu = inF(viele(Z, GGFKIT.ausNetz(K, 'zwinge'), 2));
      d.zo = inF(viele(Z, GGFKIT.ausNetz(K, 'zwoben'), 2));
      // ---- how it goes: he draws the block towards him by c1, over its edge at ye it rolls, then it lies at c2 ----
      const halb = zw ? w / 2 + 0.075 : 0.25;
      d.c1 = -0.8 * halb;
      d.ye = w / 2 + d.c1;
      d.c2 = d.ye + t / 2;
      d.ende = XT + (zw ? 0.58 : 0.5); // of the gluing table
      const C1 = [d.ende + 0.24, d.c2 - HUBTISCH.last],
        C2 = [-MS.l / 2 - 0.04 - 0.225, -HUBTISCH.last],
        C3 = [-1.2, -0.95];
      d.weg = [
        [[-1.27, -0.42], [-1.5, -0.45], [C1[0], C1[1] - 0.36], C1],
        [C1, [-1.62, -0.5], [C2[0] - 0.035, -0.62], C2],
        [C2, [C2[0] - 0.015, -0.55], [-1.12, -0.9], C3],
      ]; // prettier-ignore
    },
    bild(Z, was, u) {
      const { d } = Z,
        { w, l, t, ye, c1, c2 } = d,
        Q = HUBTISCH,
        h0 = Z.G.parent ? Z.G.parent.position.y : 0, // the floor of slabs lies so high over the lawn the saw stands on
        S = (x, y, z) => [x + BX, y + BY, z - h0],
        R = ['kanten', 'rollen', 'hinueber', 'fahren', 'kippen', 'zwingen'].indexOf(was),
        ist = k => (R > k ? 1 : R < k ? 0 : u);
      GGFKIT.setz(d.F, BX, BY, -h0);
      const [s0, s1, s2, s3, s4, s5] = [0, 1, 2, 3, 4, 5].map(ist);
      // ---------------- the lifting table: where it is, how high ----------------
      const k1 = teil(s1, 0.06, 0.3),
        k2 = teil(s3, 0.13, 0.56),
        k3 = teil(s5, 0.215, 0.385),
        weg = k3 > 0 ? 2 : k2 > 0 ? 1 : 0,
        kw = [k1, k2, k3][weg],
        [cx, cy, vx, vy] = bezier(d.weg[weg], kw),
        phi = weg === 0 ? 48 * (1 - k1) : weg === 1 ? 15 * sin(PI * k2) : 80 * teil(k3, 0.3, 1),
        [sp, cp] = [sin(phi * D2R), cos(phi * D2R)],
        am = (x, y, z) => [cx + x * cp + y * sp, cy - x * sp + y * cp, h0 + z], // a place on it, in the film's frame
        H1 = AUFL - h0 - Q.ueber,
        H2 = ZA - h0 - Q.ueber,
        hub = clamp((s1 - 0.335) / 0.41, 0, 1) * 4, // four strokes of the foot
        tritt = hub >= 4 ? 0 : hub % 1,
        runter = teil(tritt, 0.12, 0.6),
        ganz = (min(floor(hub), 4) + (hub < 4 ? runter : 0)) / 4,
        sinkt = teil(s3, 0.6, 0.8),
        Hp = mix(mix(Q.tief, H1, ganz), H2, sinkt),
        fest = max(teil(s1, 0.82, 0.86) - teil(s3, 0.04, 0.08), teil(s3, 0.86, 0.9) - teil(s5, 0.16, 0.185)); // the brake
      Z.hin(d.hub, cx, cy, h0, phi);
      Z.hin(d.platte, 0, 0, Hp);
      Z.hin(d.hebel, 0.045, Q.bar[0] + 0.012, Q.bar[1] - 0.016);
      d.hebel.rotation.z = 0.2 * (teil(s3, 0.585, 0.61) - teil(s3, 0.79, 0.81));
      const pw = 20 - 46 * (hub > 0 && hub < 4 ? runter * (1 - teil(tritt, 0.64, 1)) : 0);
      Z.hin(d.pedal, 0, ...Q.pedal, 0, -(pw - 14));
      Z.hin(d.bremse, 0, ...Q.bremse, 0, 20 * fest);
      // the scissors: fixed at the far end, there lies the load; the near ends slide
      {
        const h = Hp - 0.06 - Q.z0,
          a = Math.asin(clamp(h / Q.bein, 0, 0.99)),
          c = Q.bein * cos(a),
          kx = a / D2R;
        for (const [i, v] of [-1, 1].entries()) {
          d.bein.setz(i, v * 0.162, Q.y0, Q.z0, 0, 180 - kx);
          d.bein.setz(2 + i, v * 0.148, Q.y0 - c, Q.z0, 0, kx);
        }
        [[Q.y0, 0], [Q.y0 - c, 0], [Q.y0 - c / 2, 0.5], [Q.y0, 1], [Q.y0 - c, 1]].forEach(([y, f], i) => d.achse.setz(i, 0, y, Q.z0 + f * h)); // prettier-ignore
        const e = [Q.y0 - c * 0.36, Q.z0 + h * 0.64 - 0.004], // the rod takes hold of the scissors there
          o = [-0.16, 0.135],
          b = Math.atan2(e[1] - o[1], e[0] - o[0]) / D2R;
        Z.hin(d.rohr, 0, ...o, 0, b);
        Z.hin(d.stange, 0, ...e, 0, b);
      }
      // the castors turn into the way it goes
      {
        const da = Math.atan2(vx, vy) / D2R - phi,
          a = weg ? mix(0, da, teil(kw, 0, 0.12)) : mix(-20, da, teil(kw, 0, 0.12));
        for (let i = 0; i < 4; i++) d.rad.setz(i, (i % 2 ? 1 : -1) * 0.185, i < 2 ? -0.29 : 0.29, 0, kw >= 1 ? 0 : a);
      }
      // ---------------- the block ----------------
      const zieht = teil(s0, 0.17, 0.32),
        rk = clamp((s0 - 0.385) / 0.435, 0, 1),
        rw = 90 * (rk < 0.62 ? 0.64 * glatt(rk / 0.62) ** 1.1 : 0.64 + 0.36 * glatt((rk - 0.62) / 0.38)), // (over the middle it wants to go by itself: he holds it back)
        schub = teil(s2, 0.155, 0.77),
        vorn = teil(s4, 0.21, 0.38),
        kp = clamp((s4 - 0.42) / 0.41, 0, 1),
        a = 90 * D2R * (kp < 0.5 ? 2 * kp * kp * (1.5 - kp) : 1 - 2 * (1 - kp) ** 2 * (0.5 + kp)), // how far it is tipped up
        C2 = d.weg[1][3],
        x1 = INNEN + ZA - l / 2; // its middle when it lies over the strut, ready to go
      let bx = XT,
        by = c1 * zieht,
        bz = AUFL + t / 2,
        baz = 0;
      if (rk > 0) {
        const r = rw * D2R;
        by = ye - (w / 2) * cos(r) + (t / 2) * sin(r);
        bz = AUFL + (w / 2) * sin(r) + (t / 2) * cos(r);
      }
      if (R > 1 || schub > 0) bx = mix(XT, d.weg[0][3][0], schub);
      if (R > 2 || (R === 2 && schub >= 1)) [bx, by, bz, baz] = [...am(0, Q.last, Hp + Q.ueber + w / 2), phi];
      if (R > 3) {
        [bx, by, bz, baz] = [mix(C2[0], x1, vorn), 0, ZA + w / 2, 0];
        // about the edge of the strut: its lower face stays on it, its foot comes down between the rails
        bx = INNEN + (ZA - l / 2) * cos(a) + (w / 2) * sin(a);
        bz = ZA - (ZA - l / 2) * sin(a) + (w / 2) * cos(a);
        if (kp <= 0) bx = mix(C2[0], x1, vorn);
      }
      q1.copy(LIEGT).slerp(ROLLT, rk > 0 ? rw / 90 : 0);
      if (a > 0) q1.copy(ROLLT).slerp(GGFKIT.AUFRECHT, a / (90 * D2R));
      if (baz) q1.premultiply(q2.setFromAxisAngle(HOCH, -baz * D2R));
      d.block.quaternion.copy(q1);
      GGFKIT.ort(bx, by, bz, d.block.position).add(p2.set(0, -l / 2, 0).applyQuaternion(q1));
      // the round woods turn as soon as it lies on them
      for (const [i, m] of d.rund.entries()) {
        const x = d.weg[0][3][0] + (i ? 1 : -1) * Q.rund,
          auf1 = max(0, mix(XT, d.weg[0][3][0], schub) + l / 2 - x),
          auf2 = R > 3 ? (x1 - C2[0]) * vorn : 0;
        m.rotation.z = -(auf1 + auf2) / 0.018;
      }
      // ---------------- the two clamps ----------------
      const nimmt = teil(s5, 0.4, 0.455),
        legt = teil(s5, 0.57, 0.65),
        rein = teil(s5, 0.725, 0.77),
        um = teil(s5, 0.765, 0.815),
        zuZ = clamp((s5 - 0.825) / 0.145, 0, 1),
        lang = w + 0.005,
        hd = [null, null], // where his hands hold them
        // his way with them: from the handle to the end of the rails
        M3 = am(0, Q.mann, 0),
        W5 = Z.weg([[M3[0], M3[1]], [-1.78, -0.55], [-1.38, 0]], gang(s5, 0.45, 0.575)), // prettier-ignore
        az5 = s5 < 0.46 ? phi : s5 > 0.555 ? 90 : W5.az;
      for (const [i, v] of [
        [0, 1],
        [1, -1],
      ]) {
        // (the first one is the one in front: his left hand) hanging at its hook …
        const [hx, hy, hz] = am(-v * Q.haken[0], Q.haken[1], Q.haken[2]);
        GGFKIT.ort(hx, hy, hz, p1);
        q1.copy(HAENGT).premultiply(q2.setFromAxisAngle(HOCH, -phi * D2R));
        const griffZ = lang * mix(0.62, 1.05, legt); // so far from the fixed jaw he carries it; over the strut the rail slides on through his hand
        if (nimmt > 0) {
          // … carried at his side, the fixed jaw ahead
          const b = az5 * D2R,
            tx = W5.x + sin(b) * 0.12 - v * cos(b) * 0.27,
            ty = W5.y + cos(b) * 0.12 + v * sin(b) * 0.27;
          q2.copy(TRAEGT).premultiply(q3.setFromAxisAngle(HOCH, -b));
          p2.set(0, griffZ, 0).applyQuaternion(q2);
          p1.lerp(_p.set(tx, h0 + 0.8, -ty).sub(p2), nimmt);
          q1.slerp(q2, nimmt);
        }
        // … over the strut beside the block, its jaws up; pushed on, turned in behind the block, drawn tight
        if (legt > 0) {
          const y = v * (t / 2 + 0.02);
          q2.setFromAxisAngle(VOR, -v * 155 * D2R * (1 - um)).multiply(ZWINGE[i]);
          _p.set(INNEN + w - 0.1 * (1 - rein), ZZ, -y);
          p1.lerp(_p, legt);
          p1.y += 0.1 * sin(PI * legt);
          q1.slerp(q2, legt);
        }
        d.zu.roh(i, p1, q1);
        // (the handle, the rail where he carries it)
        const am2 = z => {
          p2.set(0, z, z > lang ? 0.055 : 0)
            .applyQuaternion(q1)
            .add(p1);
          return S(p2.x, -p2.z, p2.y);
        };
        hd[i] = s5 > 0.66 ? am2(lang + 0.18 + 0.05 * (1 - teil(zuZ, 0, 1))) : am2(griffZ);
        d.zo.roh(i, p1.add(p2.set(0, 0.05 * (1 - teil(zuZ, 0, 1)), 0).applyQuaternion(q1)), q1);
      }
      // ---------------- he ----------------
      const ich = { x: 0, y: 0, az: 0, an: null },
        steht = (x, y, az, an) => Object.assign(ich, { x: x + BX, y: y + BY, az, an }),
        geht = (P, k, az0, az1, an) => {
          const q = Z.weg(P, k);
          steht(q.x, q.y, k < 0.015 ? az0 : k > 0.93 ? az1 : undefined, an);
        },
        M0 = am(0, Q.mann, 0).slice(0, 2), // at the handle, wherever it is now
        bar = v => S(...am(v * 0.105, ...Q.bar)),
        stange = () => {
          // both hands on the bar
          ich.l = bar(-1);
          ich.r = bar(1);
          ich.lh = ich.rh = { art: 'greif', r: 0.0165, f: [sp * 0.93, cp * 0.93, -0.36], n: [sp * 0.3, cp * 0.3, -1] };
        },
        mitFuss = (links, p, k, an) => {
          Object.assign(ich, { tut: 'hubtisch' });
          Object.assign(HUB, { kniet: false, links, auf: k, fuss: S(...p), l: bar(-1), r: bar(1), an });
        },
        pedal = () => {
          const b = pw * D2R;
          return am(0, Q.pedal[0] - 0.2 * cos(b), Q.pedal[1] + 0.2 * sin(b) + 0.012);
        },
        bremst = (von, bis) => mitFuss(true, am(-0.115, Q.bremse[0] - 0.065, Q.bremse[1] + 0.012 - 0.022 * fest), teil(u, von, von + (bis - von) * 0.4) * (1 - teil(u, bis - (bis - von) * 0.3, bis)), S(...am(-0.1, -0.35, 0.1))); // prettier-ignore
      HUB.G = Z.G;
      const yT = c1 - w / 2 - 0.33,
        W0 = d.weg[0][0],
        // where he takes the handle of the waiting table
        A0 = [W0[0] + Q.mann * sin(48 * D2R), W0[1] + Q.mann * cos(48 * D2R)],
        C1 = d.weg[0][3],
        A1 = [C1[0], C1[1] + Q.mann],
        T1 = [XT - 0.07, max(-0.72, c2 - t / 2 - 0.66)], // … and stands when he begins to push the block
        A2 = [C2[0], C2[1] + Q.mann],
        V1 = [C2[0] - 0.24, 0.56], // … and in front of the rails
        zb = AUFL, // the block's lower face on the table
        zumHub = [[XT, yT + 0.12], [-2.2, -0.86], A0], // from the table to the handle of the waiting one, from there back to the block, round the lifting table to its front …
        zumBlock = [A1, [-2.25, -0.8], T1],
        herum = [A2, [C2[0] - 0.46, -0.78], [C2[0] - 0.53, 0.05], V1];
      if (R === 0) {
        const an = teil(u, 0, 0.12),
          fort = 0.75 * gang(u, 0.85, 1, 1, 0);
        steht(mix(XT - 0.32, XT, an), mix(-0.72, yT + 0.12 * teil(u, 0.6, 0.84), teil(u, 0.04, 0.3)), 0, S(bx, by, bz));
        if (u > 0.05 && u < 0.33) {
          // over it to its far edge: he draws it towards him until its near one stands out
          const y = by + w / 2 - 0.05;
          for (const [h, v] of [['l', -1], ['r', 1]]) ich[h] = S(bx + v * 0.17, y, zb + t + 0.004); // prettier-ignore
          ich.lh = ich.rh = { art: 'flach', f: [0, 1, -0.2], n: [0, 0, -1] };
        } else if (u < 0.845 && u > 0.33) {
          // under that edge, up with it; when it hangs over the other one he holds it back
          const r = rw * D2R,
            tief = w - 0.055,
            f = teil(rw, 20, 75);
          for (const [h, v] of [['l', -1], ['r', 1]]) ich[h] = S(bx + v * 0.2, ye - tief * cos(r) - 0.004 * sin(r), zb + tief * sin(r) - 0.004 * cos(r)); // prettier-ignore
          if (w < 0.3 && rw > 50) {
            // (a low one: over its upper edge)
            for (const [h, v] of [['l', -1], ['r', 1]]) ich[h] = S(bx + v * 0.2, ye - (w + 0.004) * cos(r) + 0.05 * sin(r), zb + (w + 0.004) * sin(r) + 0.05 * cos(r)); // prettier-ignore
            ich.lh = ich.rh = { art: 'flach', n: [0, cos(r), -sin(r)], f: [0, sin(r), cos(r)] };
          } else {
            ich.lh = {
              art: 'flach',
              n: [0, sin(r), cos(r)],
              f: [0.7 * sin(PI * f), cos(PI * f * 0.5) * cos(r), sin(r) * f],
            };
            ich.rh = { art: 'flach', n: [0, sin(r), cos(r)], f: [-0.7 * sin(PI * f), cos(PI * f * 0.5) * cos(r), sin(r) * f] }; // prettier-ignore
          }
        }
        if (fort > 0) geht(zumHub, fort, 0, 48, S(W0[0], W0[1], 0.6));
      } else if (R === 1) {
        if (u < 0.05) geht(zumHub, 0.75 + 0.25 * gang(u, 0, 0.05, 0, 1), 48, 48, S(cx, cy, 0.5));
        else if (u < 0.305) {
          steht(...M0, phi, S(cx, cy + 0.2, 0.5));
          stange();
        } else if (u < 0.765) {
          steht(...A1, 0, null);
          mitFuss(false, pedal(), teil(u, 0.305, 0.355) * (1 - teil(u, 0.735, 0.765)), S(...am(0, 0.1, Hp)));
        } else if (u < 0.89) {
          steht(...A1, 0, null);
          bremst(0.77, 0.89);
        } else geht(zumBlock, 0.72 * gang(u, 0.89, 1, 1, 0), 0, 30, S(XT + 0.3, c2, 0.9));
      } else if (R === 2) {
        const hin = gang(u, 0.79, 0.95),
          xe = bx - l / 2,
          zz = zb + w * 0.55;
        steht(mix(T1[0], C1[0] - 0.36, schub), T1[1], mix(30, 12, schub), S(bx, by, bz));
        if (u < 0.06) geht(zumBlock, 0.72 + 0.28 * gang(u, 0, 0.06, 0, 1), 30, 30, S(bx, by, bz));
        else if (u < 0.785) {
          // the left hand behind its end, the right one keeps it straight
          ich.l = S(xe - 0.004, c2 - 0.02, zz);
          ich.r = S(xe + mix(0.42, 0.34, schub), c2 - t / 2 - 0.004, zz + 0.06);
          ich.lh = { art: 'flach', n: [1, 0, 0], f: [0, 1, 0.3] };
          ich.rh = { art: 'flach', n: [0, 1, 0], f: [0.6, 0, 0.8] };
        }
        if (hin > 0) geht([[C1[0] - 0.36, T1[1]], [C1[0] - 0.3, A1[1] + 0.02], A1], hin, 12, 0, S(...am(0, 0, 0.8))); // prettier-ignore
        if (u > 0.95) stange();
      } else if (R === 3) {
        if (u < 0.11) {
          steht(...A1, 0, null);
          bremst(0, 0.11);
        } else if (u < 0.825) {
          steht(...M0, phi, u < 0.57 ? S(-0.9, 0, 0.5) : S(...am(0, 0.35, Hp)));
          stange();
        } else if (u < 0.925) {
          steht(...A2, 0, null);
          bremst(0.825, 0.925);
        }
        if (u >= 0.925) geht(herum, 0.26 * gang(u, 0.925, 1, 1, 0), 0, 180, S(-0.9, 0, 0.6));
      } else if (R === 4) {
        const xe = bx - l / 2;
        if (u < 0.15) {
          geht(herum, 0.26 + 0.74 * gang(u, 0, 0.15, 0, 1), 0, 180, S(-0.9, 0, 0.6));
        } else if (u < 0.86) {
          steht(mix(mix(V1[0], V1[0] + 0.27, vorn), -0.79, teil(a, 0.2, 1.4)), mix(0.56, 0.51, vorn), mix(180, 164, teil(a, 0.3, 1.3)), S(bx - 0.2 * cos(a), by, bz)); // prettier-ignore
          const c = cos(a),
            s = sin(a);
          if (u < 0.395) {
            // the right hand behind its end, the left one on it
            ich.r = S(xe - 0.004, 0.02, ZA + w * 0.62);
            ich.l = S(xe + 0.36, 0.03, ZA + w + 0.004);
            ich.rh = { art: 'flach', n: [1, 0, 0], f: [0, -1, 0.15] };
            ich.lh = { art: 'flach', n: [0, 0, -1], f: [0, -1, 0] };
          } else {
            // its upper end between both: the right one goes along with it, behind the end and, once that has come up, below it; the left one holds it back
            const U = [INNEN - (l - ZA) * c, ZA + (l - ZA) * s], // the lower edge of that end
              von = 0.07,
              vl = mix(0.2, 0.1, teil(a, 0, 1.2));
            const hoch = a > 0.52,
              m = w * mix(0.62, 0.42, teil(a, 0, 0.5));
            ich.r = hoch ? S(U[0] + von * c - 0.004 * s, 0.03, U[1] - von * s - 0.004 * c) : S(U[0] + m * s - 0.004 * c, 0.03, U[1] + m * c + 0.004 * s); // prettier-ignore
            ich.l = S(U[0] + (w + 0.004) * s + vl * c, 0.05, U[1] + (w + 0.004) * c - vl * s);
            ich.rh = { art: 'flach', n: hoch ? [s, 0, c] : [c, 0, -s], f: [0, -1, 0.1] };
            ich.lh = { art: 'flach', n: [-s, 0, -c], f: [0, -1, 0] };
          }
          if (u > 0.845) ich.l = ich.r = null;
        } else geht([[-0.79, 0.51], [-1.3, 0.52], [-1.5, 0.02]], gang(u, 0.86, 1, 1, 0), 164, undefined, S(-1, -0.4, 0.6)); // prettier-ignore
      } else {
        if (u < 0.135)
          geht([[-1.5, 0.02], [-1.5, -0.72], A2], gang(u, 0, 0.135, 0, 1), undefined, 0, S(cx, cy, 0.6)); // prettier-ignore
        else if (u < 0.21) {
          steht(...A2, 0, null);
          bremst(0.135, 0.21);
        } else if (u < 0.4) {
          steht(...M0, phi, S(...am(0, 0.2, 0.6)));
          if (u < 0.388) stange();
        } else if (u < 0.665) {
          steht(
            W5.x,
            W5.y,
            u < 0.46 ? phi : u > 0.555 ? 90 : undefined,
            u < 0.56 ? S(-0.9, 0, 0.5) : S(-0.72, 0, 0.45)
          );
          if (u < 0.652) {
            [ich.l, ich.r] = hd;
            const b = az5 * D2R,
              f = [sin(b) * 0.25, cos(b) * 0.25, -1];
            ich.lh = { art: 'greif', r: 0.012, f, n: [cos(b), -sin(b), 0] };
            ich.rh = { art: 'greif', r: 0.012, f, n: [-cos(b), sin(b), 0] };
          }
        } else {
          // on his knees at the end of the rails, a handle in either hand
          steht(-1.42, 0, 90, null);
          ich.tut = 'hubtisch';
          const p = (zuZ * 3) % 1,
            hin = (p < 0.55 ? -1 + 2 * glatt(p / 0.55) : 1 - 2 * glatt((p - 0.55) / 0.45)) * (0.55 - 0.3 * zuZ);
          Object.assign(HUB, { kniet: true, l: hd[0], r: hd[1], an: S(-0.8, 0, 0.42), dreh: zuZ > 0 && zuZ < 1 ? hin : 0 }); // prettier-ignore
        }
      }
      return { leute: [null, ich] };
    },
    blick(Z, was, u) {
      const h0 = Z.G.parent ? Z.G.parent.position.y : 0,
        S = (x, y, z) => [x + BX, y + BY, z - h0],
        B = (p, z, f, n) => [S(...p), S(...z), f, n];
      if (was === 'kanten') return B([XT + 1.8, 1.08, 1.88], [XT - 0.08, -0.08, 0.92], 48, 'kanten');
      if (was === 'rollen') return B([0.1, -0.2, 1.55], [-1.9, -0.5, 0.97], 51, 'pumpen');
      if (was === 'hinueber') return B([-0.9, 1.7, 1.76], [-2.12, -0.12, 0.9], 48, 'hinueber');
      if (was === 'fahren' || (was === 'kippen' && u < 0.14)) return B([-0.35, 2.0, 1.76], [-1.4, -0.25, 0.84], 49, 'fahren'); // prettier-ignore
      if (was === 'kippen' && u < 0.86) return B([-2.72, -1.12, 1.74], [-0.88, 0.14, 0.74], 45, 'kippen');
      return was === 'kippen' || u < 0.57 ? B([0.1, 2.2, 1.74], [-1.1, -0.2, 0.78], 48, 'weg') : B([-0.28, 1.72, 1.36], [-1.0, 0, 0.5], 46, 'zwingen'); // prettier-ignore
    },
  });
}
