// V39: trimming on the sliding table saw or along a rail, the wide belt sander, the joiner's one (scenes of fert/fert_st_saege.js) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FBRETT } from '../fert/fert_brett.js';
import { FFORM } from '../fert/fert_form.js';
import { FKABEL } from '../fert/fert_kabel.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { FSTATION } from '../fert/fert_station.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FWERDEN } from '../fert/fert_werden.js';
import { MODGROSS } from '../werk/mod_gross.js';
import { MODSCHLEIF } from '../werk/mod_schleif.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp, v3, ort, setz } = GGFKIT,
  { sin, cos, atan2, hypot, min, max, floor, PI } = Math,
  D2R = PI / 180,
  gruppe = () => new THREE.Group(),
  lauf = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// ---------------------------------------------------------------- what the scenes share ----------------------------------------------------------------
// the same oak once more, to give it a colour of its own (a clone would lose what the page adds to its materials: core/assets.js patchSV)
function wie(M) {
  const m = FSTOFF.holz(M.map);
  m.color.copy(M.color);
  m.roughness = M.roughness;
  if (M.userData.tex) m.userData.tex = M.userData.tex;
  return m;
}
// the oak of a blank: the page's picture of its grain; on the workbench, which has none, the same reckoned here
function holz(Z, zu) {
  if (Z.r) return wie(Z.brett('roh').children[0].material);
  const P = FBRETT.bild(Z.B, 1),
    d = new Uint8Array(P.W * P.H * 4),
    m = FSTOFF.holz(null);
  for (let j = 0; j < P.H; j++) P.zeile(j, d, j * P.W * 4);
  m.userData.tex = { w: P.W, h: P.H, d };
  m.color.setRGB(...GGFSTAT.ZUSTAND[zu][0]);
  return m;
}
// what the band saw leaves on a face: lines across the board, some deeper; in a plane that looks up
function riefen(Z, saat = 3) {
  const N = Z.neu(),
    R = FBRETT.roh(Z.B),
    z = FBRETT.h01,
    l = R.l / 1000,
    b = R.b / 2000 - 0.0012;
  N.teil('fest').stoff('matt');
  for (let i = 0, x = -l / 2 + 0.004; x < l / 2 - 0.004; i++) {
    const w = 0.0005 + 0.0012 * z(saat, i, 1) ** 2,
      a = z(saat, i, 2) < 0.24 ? z(saat, i, 3) * b * 1.4 : 0; // (not every one goes all the way)
    N.strich(x, x + w, -b + (i % 2 ? a : 0), b - (i % 2 ? 0 : a), 0, z(saat, i, 4) < 0.36 ? '#c09a66' : z(saat, i, 5) < 0.5 ? '#8c6439' : '#9b7244'); // prettier-ignore
    x += w + 0.0014 + 0.0052 * z(saat, i, 6);
  }
  return Z.netz(N.fertig());
}
// a blank that becomes a board (fert/fert_werden.js): its rim stands over and has beads of glue at the joints, behind the saw it is clean. Its zero is its middle
//   folge: the order its sides are sawn in, spur: with the lines of the band saw
//   .setz({ saum: [4] how far the saw is along each side, dick: mm, oben, unten: 0 as the band saw left it … 1 sanded })      .g   the board
function rohling(Z, M, { folge = FOLGE, spur = false } = {}) {
  const { B } = Z,
    R = FBRETT.roh(B),
    h = B.h / 1000,
    W = FWERDEN.neu(B),
    S = { dick: B.h, raus: [R.rb, R.rl, R.rb, R.rl], saum: [0, 0, 0, 0], bevel: [0, 0, 0, 0], fase: 0, rille: 0 },
    g = gruppe();
  W.setz(S);
  const geo = FSTOFF.geo(W),
    m = GGFKIT.netz(geo, M, 'werkstueck'),
    farbe = W.col.slice(),
    hell = GGFSTAT.ZUSTAND.roh[0].map(v => 1 / v), // (its stuff has the colour of the raw wood)
    linien = spur ? [riefen(Z, 3), riefen(Z, 8)] : [];
  for (const a of ['position', 'normal', 'uv', 'color']) geo.attributes[a].setUsage(THREE.DynamicDrawUsage);
  g.add(m, ...linien);
  if (spur) linien[1].rotation.x = PI;
  // the beads: at every joint where a panel ends, sorted so that what the saw takes first stands last
  const N = Z.neu(),
    { quer, L } = FBRETT.lagen(B);
  N.teil('leim').stoff('lack');
  N.quader(-0.0012, 0.0012, -0.0015, 0.0011, -0.5, 0.5, '#c9a660', { f: 0 });
  const seiten = (quer ? [0, 2] : [1, 3]).sort((a, b) => folge.indexOf(b) - folge.indexOf(a)),
    F = L.slice(1).map(e => e.v0),
    P = GGFKIT.viele(GGFKIT.ausNetz(N.fertig(), 'leim'), 2 * F.length),
    q = new THREE.Quaternion(),
    ps = v3(),
    T = seiten.map(() => []),
    z = FBRETT.h01;
  let i = 0;
  for (const [k, s] of seiten.entries()) {
    const l = quer ? B.l : B.b,
      zeichen = s === 0 || s === 3 ? 1 : -1, // which end of the board
      // (as FWERDEN reckons it: 0 where the saw comes in)
      weit = v => (s === 0 || s === 1 ? 0.5 - v / l : 0.5 + v / l);
    for (const v of F.slice().sort((a, b) => weit(b) - weit(a))) {
      const n = floor(v),
        hoch = 0.35 + 0.6 * z(s, n, 3),
        raus = (zeichen * ((quer ? B.b + 2 * R.rb : B.l + 2 * R.rl) / 2)) / 1000,
        mitte = (0.5 - hoch / 2) * (z(s, n, 5) - 0.5) * 2;
      T[k].push(weit(v));
      ort(quer ? v / 1000 : raus, quer ? raus : v / 1000, mitte * h, ps);
      q.setFromAxisAngle(v3(0, 1, 0), quer ? (zeichen > 0 ? 0 : PI) : (-zeichen * PI) / 2);
      P.setz(i++, ps, q, v3(0.8 + 0.7 * z(s, n, 7), hoch * h, 0.7 + 0.9 * z(s, n, 9)));
    }
  }
  g.add(P.G);
  let alt = '';
  function stelle({ saum = [0, 0, 0, 0], dick = B.h, oben = 0, unten = 0 }) {
    for (let j = 0; j < 4; j++) S.saum[j] = saum[j];
    S.dick = dick;
    const neu = W.setz(S),
      ton = oben + ' ' + unten;
    if (neu) farbe.set(W.col);
    if (neu || ton !== alt) {
      alt = ton;
      for (let v = 0; v < farbe.length; v += 3) {
        const n = W.nor[v + 1],
          k = n > 0.9 ? oben : n < -0.9 ? unten : 0;
        for (let j = 0; j < 3; j++) W.col[v + j] = farbe[v + j] * mix(1, hell[j], k);
      }
      for (const a of ['position', 'normal', 'uv', 'color']) geo.attributes[a].needsUpdate = true;
    }
    m.position.y = -dick / 2000;
    if (spur)
      for (const j of [0, 1]) {
        linien[j].visible = !(j ? unten : oben);
        linien[j].position.y = ((j ? -1 : 1) * (dick + 0.4)) / 2000;
      }
    // (the side of the first list is cut last)
    P.zahl(T.reduce((n, L, k) => n + L.filter(t => t > saum[seiten[k]] * 1.02).length, 0));
  }
  stelle({});
  return { g, geo, setz: stelle };
}
// a pile of blanks, as large as they come from the saw mill or (fertig) as large as the board will be: .setz(i, x, y, z, az)
function stapel(Z, M, n, fertig) {
  const { B } = Z,
    R = FBRETT.roh(B),
    geo = FSTOFF.geo(FFORM.netz(Object.assign({}, B, { rille: false, unten: 'gerade', kante: 'gerade' }))),
    V = GGFKIT.viele([[geo, M]], n),
    p = v3(),
    q = new THREE.Quaternion(),
    X = v3(0, 1, 0),
    gr = v3(1, 1, 1);
  geo.translate(0, -B.h / 2000, 0);
  if (!fertig) gr.set(R.l / B.l, 1, R.b / B.b);
  Z.dazu(V.G);
  return { zahl: V.zahl, setz: (i, x, y, z, az) => V.setz(i, ort(x, y, z, p), q.setFromAxisAngle(X, -az * D2R), gr) };
}
// what the hands take hold of: two frames that go with the board (from one to the other: they let go and take hold anew). What is less than a hand's stretch broad gg_hand.js
// would hold like a bar – so the frame is that broad and drawn in
function greifer(Z) {
  const { B } = Z,
    b = max(B.b / 2000, 0.1205);
  return [0, 1].map(() => {
    const e = Z.dazu(new THREE.Object3D());
    e.userData.ghBox = { c: v3(), a: [v3(1, 0, 0), v3(0, 0, -1), v3(0, 1, 0)], h: [B.l / 2000, b, B.h / 2000] };
    e.scale.set(1, 1, B.b / 2000 / b);
    return e;
  });
}
const mit = (L, o) => {
  for (const e of L) {
    e.position.copy(o.position);
    e.quaternion.copy(o.quaternion);
  }
};
// a trolley: a plate on four posts with castors, a shelf below; its top at h; griff: with a bar to push it at its +x end
function rollwagen(Z, w, d, h, griff) {
  const N = Z.neu(),
    st = '#3f5a63';
  N.teil('fest').stoff('matt');
  N.quader(-w / 2, w / 2, -d / 2, d / 2, h - 0.022, h, '#b98f5e', { f: 0.003 });
  N.quader(-w / 2 + 0.03, w / 2 - 0.03, -d / 2 + 0.03, d / 2 - 0.03, 0.2, 0.216, '#a9824f', { f: 0.002 });
  N.stoff('lack');
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03])
    for (const y of [-d / 2 + 0.03, d / 2 - 0.03]) N.quader(x - 0.018, x + 0.018, y - 0.018, y + 0.018, 0.12, h - 0.022, st, { f: 0.002 }); // prettier-ignore
  for (const y of [-d / 2 + 0.03, d / 2 - 0.03]) for (const z of [0.17, h - 0.06]) N.quader(-w / 2 + 0.05, w / 2 - 0.05, y - 0.014, y + 0.014, z, z + 0.036, st, { f: 0 }); // prettier-ignore
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03]) for (const z of [0.17, h - 0.06]) N.quader(x - 0.014, x + 0.014, -d / 2 + 0.05, d / 2 - 0.05, z, z + 0.036, st, { f: 0 }); // prettier-ignore
  for (const x of [-w / 2 + 0.03, w / 2 - 0.03])
    for (const y of [-d / 2 + 0.03, d / 2 - 0.03]) {
      N.stoff('metall');
      N.quader(x - 0.024, x + 0.024, y - 0.024, y + 0.024, 0.112, 0.12, '#8f9599', { f: 0 });
      for (const s of [-1, 1]) N.quader(x + s * 0.017 - 0.0015, x + s * 0.017 + 0.0015, y - 0.014, y + 0.03, 0.04, 0.113, '#8f9599', { f: 0 }); // prettier-ignore
      N.stoff('matt');
      N.zyl('x', [0, y + 0.012, 0.045], 0.045, x - 0.013, x + 0.013, '#26282a', { seg: 18, f: 0.004 });
    }
  if (griff) {
    N.stoff('metall');
    const y = d / 2 - 0.05;
    N.rohr([[w / 2 + 0.008, -y, h - 0.12], [w / 2 + 0.02, -y, 0.9], [w / 2 + 0.05, -y + 0.03, 0.97], [w / 2 + 0.05, y - 0.03, 0.97], [w / 2 + 0.02, y, 0.9], [w / 2 + 0.008, y, h - 0.12]], 0.0135, '#a9b0b3', { seg: 10 }); // prettier-ignore
  }
  return Z.netz(N.fertig());
}
// how a hand lies there, for one who looks to −y (the left one: the same, changed over): flat on something, round a ball or a bar from above, the finger on a button
const FLACH = { art: 'flach', f: [0.3, -1, -0.05], n: [0, 0, -1] },
  KUGEL = { art: 'rund', f: [0.3, -1, -0.3], n: [0, -0.3, -1], r: 0.019 },
  STANGE = { art: 'rund', f: [0.1, -1, -0.25], n: [0, -0.2, -1], r: 0.02 },
  FINGER = { art: 'spitz', f: [0.1, -1, -0.5], n: [0, -0.5, -1], r: 0 },
  ANDERS = new Map(),
  links = q => {
    if (!ANDERS.has(q)) ANDERS.set(q, Object.assign({}, q, { f: [-q.f[0], q.f[1], q.f[2]], n: [-q.n[0], q.n[1], q.n[2]] })); // prettier-ignore
    return ANDERS.get(q);
  };
// … for one who looks elsewhere
const mitAz = (q, az = 180) => {
  if (az === 180) return q;
  const c = cos((az - 180) * D2R),
    s = sin((az - 180) * D2R),
    um = v => [v[0] * c + v[1] * s, v[1] * c - v[0] * s, v[2]];
  return { art: q.art, r: q.r, f: um(q.f), n: um(q.n) };
};
// a hand from place to place: L = [[from, to, [x, y, z], how it lies there] …], there as long as it says, in between on its way over a small hump; into w.r or w.l
function hand(w, sd, t, L, hoch = 0.05) {
  let i = 0;
  while (i < L.length - 1 && t > L[i][1]) i++;
  const [a, , p, x = FLACH] = L[i],
    um = sd === 'l' ? q => mitAz(links(q), w.az) : q => mitAz(q, w.az);
  if (t >= a || !i) {
    w[sd] = p;
    w[sd + 'h'] = um(x);
    return;
  }
  const [, e, q, y = FLACH] = L[i - 1],
    k = teil(t, e, a),
    l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]),
    dazu = v => [0, 1, 2].map(j => mix(um(y)[v][j], um(x)[v][j], k));
  w[sd] = [mix(q[0], p[0], k), mix(q[1], p[1], k), mix(q[2], p[2], k) + min(hoch, l * 0.4) * sin(PI * k)];
  w[sd + 'h'] = { art: k < 0.3 ? y.art : x.art, f: dazu('f'), n: dazu('n'), r: mix(y.r || 0, x.r || 0, k) };
}
// the seconds of a scene from its first step on: { step: its beginning }
const uhr = (id, B, weg) => {
  let t = 0;
  return Object.fromEntries(FSTATION.L.find(q => q.id === id).schritte0(B, weg, {}).map(([k, d]) => [k, (t += d) - d])); // prettier-ignore
};
// where a thing is and how it lies: [x, y, z, az, kx, ky], between two of them; what one holds before himself while he looks to az
const zwischen = (A, C, k) => A.map((v, i) => mix(v, C[i], k)),
  vorn = (w, weit, z, az, ky = 0) => [w.x + weit * sin(w.az * D2R), w.y + weit * cos(w.az * D2R), z, w.az + az, 0, ky];
// k of a way round corners: P = [[x, y] …], az: how he stands at both ends; he turns within a step of every corner
function gang(P, k, [az0, az1]) {
  const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1])),
    s = L.reduce((a, b) => a + b, 0),
    r = sanft(clamp(k, 0, 1)) * s,
    halb = i => min(0.4, 0.55 * L[i]),
    um = (w, vor) => ((((w - vor) % 360) + 540) % 360) - 180; // (never more than half round)
  let bei = 0,
    vor = az0,
    az = az0,
    [x, y] = P[0];
  for (const [i, l] of L.entries()) {
    const [a, b] = [P[i], P[i + 1]],
      dreh = um(atan2(b[0] - a[0], b[1] - a[1]) / D2R, vor);
    az += dreh * (i ? teil(r, bei - halb(i - 1), bei + halb(i)) : teil(r, 0, 0.5));
    vor += dreh;
    if (r >= bei) [x, y] = [0, 1].map(j => mix(a[j], b[j], min(1, (r - bei) / l)));
    bei += l;
  }
  az += um(az1, vor) * teil(r, s - min(0.65, 0.95 * L[L.length - 1]), s);
  return { x, y, az };
}
// 0 … 1, evenly but for a soft start and a soft end
const sanft = v => (v < 0.12 ? (v * v) / 0.24 : v < 0.88 ? v - 0.06 : 0.88 - (1 - v) ** 2 / 0.24) / 0.88;
const _q = new THREE.Quaternion(),
  _p = v3(),
  _e = new THREE.Euler();
// a place in the scene's axes (from the middle of a thing) → in the thing's own, as it lies turned to az, rolled over by kx, ky: for gg_hand.js' `pkt`. To the micrometre:
// it takes the hand that is a hair's breadth farther off for the other one
const lokal = (az, x, y, kx = 0, ky = 0) =>
  ort(x, y, 0, _p)
    .applyQuaternion(_q.setFromEuler(_e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ')).invert())
    .toArray()
    .map(v => Math.round(v * 1e6) / 1e6);
// ---------------------------------------------------------------- the sliding table saw ----------------------------------------------------------------
const FO = {
    x: -0.05, // the blade
    kante: -0.0484, // … and the side of its kerf where the board is
    zaun: 0.6, // the fence's face, while the slide is in its middle
    z: 0.9006,
    s0: 0.12, // the slide before the cut and behind it
    s1: -0.545,
    zahn: 0.112, // there the teeth meet the wood
    wagen: [1.52, 1.4],
  },
  // the sides in the order they are sawn: first a short one, so that the clean edge comes to the fence every time (FWERDEN.SEITE)
  FOLGE = [3, 2, 1, 0],
  SEITEN = { seite1: 0, seite2: 1, seite3: 2, seite4: 3 },
  POST = [0.2, 0.674], // the clamp's post on the slide, its arm to the pad …
  PAD = [0.06, 0.5],
  KH = 1.13, // … so high
  ARM = hypot(PAD[0] - POST[0], PAD[1] - POST[1]),
  ARM0 = atan2(PAD[1] - POST[1], PAD[0] - POST[0]),
  HEBEL = 0.115,
  // a board goes so far to his left along the fence before it is lifted, out from under the clamp and past the second stop: there his hands take hold of it, never near the line of the blade
  RAUS = B => max(0.275, B.b / 1000 + 0.014),
  STAPEL = 5;
GGFSTAT.zeichne('formatsaege', {
  bau(Z) {
    const { B, d } = Z,
      m = { w: 2.2, d: 1.7, h: 1.5 },
      z = 0.9,
      yf = FO.zaun;
    // the machine as it stands in the workshop, the fence of its slide on the bar in front, the stops one can move, a clamp and a switch at the slide's end (x as in the model: changed over)
    const maschine = S => {
      const H = Object.create(S);
      H.kasten = (st, x0, x1, y0, y1, z0, z1, o) =>
        (y0 > 0.3 && z0 > z + 0.003 && x0 < 0.05 && z1 < z + 0.12) || (z0 === z && z1 === z + 0.05)
          ? S
          : S.kasten(st, x0, x1, y0, y1, z0, z1, o);
      H.bild = (n, c, w, h, o) => (n === 'massband' && c[2] > z + 0.05 ? S : S.bild(n, c, w, h, o));
      MODGROSS.format(H, { s: 1.6, bl: 1 }, m);
      S.los('schlitten', () => {
        S.kasten('alu', -1.08, 0, yf, yf + 0.04, z + 0.004, z + 0.09, { k: 0.003, lang: 'x' });
        for (let i = 0; i < 2; i++) S.bild('massband', [-0.81 + 0.54 * i, yf - 0.0005, z + 0.07], 0.54, 0.02, { n: 'h', staub: 0 }); // prettier-ignore
        // the clamp's post
        S.zyl('dunkel', [-POST[0], POST[1], z], 0.026, 0.012, { seg: 16 });
        S.zyl('blank', [-POST[0], POST[1], z], 0.0105, 0.345, { seg: 14 });
        // on and off at the end of the slide
        S.kasten('dunkel', -0.31, -0.2, 0.812, 0.845, z - 0.076, z - 0.008, { k: 0.004 });
        S.zyl('lampegruen', [-0.23, 0.845, z - 0.042], 0.013, 0.006, { ax: 'y', seg: 14 });
        S.zyl('kunstrot', [-0.28, 0.845, z - 0.042], 0.015, 0.012, { ax: 'y', seg: 14 });
      });
    };
    d.fest = Z.dazu(Z.masch(maschine, q => !/^(Platte|Haube)$/.test(q.name)));
    d.haube = Z.dazu(
      Z.masch(maschine, q => q.name === 'Haube'),
      0,
      0,
      0.0155
    );
    d.schlitten = Z.dazu(gruppe());
    for (const q of d.fest.children.slice()) {
      if (q.userData.los === 'schlitten') d.schlitten.add(q);
      if (q.userData.los === 'blatt') {
        // (it turns about its axle, two centimetres above the wood)
        q.geometry.translate(-FO.x, -0.8125, 0);
        q.position.set(FO.x, 0.8, 0);
        d.blatt = q;
      }
    }
    const N = Z.neu();
    // a riving knife behind the blade
    N.teil('keil').stoff('metall');
    N.platte('x', [[-0.158, 0.84], [-0.215, 0.84], [-0.222, 0.9], [-0.2, 0.945], [-0.172, 0.945], [-0.152, 0.9]], FO.x - 0.0013, FO.x + 0.0013, '#9aa1a6'); // prettier-ignore
    // the clamp: its arm (along +x here), the plunger with a rubber foot, the lever
    N.teil('arm').stoff('lack');
    N.zyl('z', [0, 0, 0], 0.019, -0.024, 0.03, '#23272a', { seg: 16 });
    N.quader(0, ARM, -0.011, 0.011, -0.012, 0.012, '#8a1f17', { f: 0.002, k: 1 });
    N.zyl('z', [ARM, 0, 0], 0.017, -0.026, 0.03, '#23272a', { seg: 16 });
    N.teil('stempel').stoff('metall');
    N.zyl('z', [0, 0, 0], 0.0075, 0.014, 0.232, '#b9bfc2', { seg: 12 });
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.024, 0, 0.016, '#1c1e20', { seg: 18 });
    N.teil('hebel').stoff('metall');
    N.quader(-HEBEL, 0.012, -0.005, 0.005, -0.004, 0.004, '#8f9599', { f: 0 });
    N.stoff('lack');
    N.dreh('x', [-HEBEL, 0, 0], [[0, -0.019], [0.0095, -0.0165], [0.0165, -0.0095], [0.019, 0], [0.0165, 0.0095], [0.0095, 0.0165], [0, 0.019]], '#1c1e20', { seg: 16, weich: true }); // prettier-ignore
    // a stop on the fence: its rider, and the flag that comes down before it
    N.teil('reiter').stoff('lack');
    N.quader(-0.022, 0.022, -0.008, 0.046, 0.0905, 0.114, '#b3261e', { f: 0.003, k: 1 });
    N.quader(-0.006, 0.016, 0.044, 0.056, 0.095, 0.108, '#1c1e20', { f: 0.002 });
    N.teil('fahne').stoff('metall');
    N.platte('x', [[0.006, 0.004], [-0.012, 0.006], [-0.046, -0.03], [-0.046, -0.092], [-0.02, -0.092], [-0.012, -0.02], [0.006, -0.01]], 0, 0.004, '#aeb5b9'); // prettier-ignore
    const F = N.fertig(),
      n = k => Z.netz(F, k);
    Z.dazu(n('keil'));
    d.klemme = setz(gruppe(), ...POST, KH);
    d.klemme.rotation.y = ARM0;
    d.klemme.add(n('arm'), (d.stempel = n('stempel')), (d.hebel = setz(n('hebel'), ARM, 0, 0.036)));
    d.schlitten.add(d.klemme);
    d.reiter = [B.l, B.b].map(v => {
      const g = setz(gruppe(), FO.kante + v / 1000, yf, z),
        f = setz(n('fahne'), 0, 0.0, 0.098);
      g.add(n('reiter'), f);
      d.schlitten.add(g);
      return f;
    });
    // the board, those that wait and those that are done
    const M = (d.M = holz(Z, 'roh')),
      R = (d.R = rohling(Z, M));
    d.frei = () => (d.M.dispose(), R.geo.dispose());
    d.roh = stapel(Z, M, STAPEL - 1);
    d.fertig = stapel(Z, M, STAPEL - 1, true);
    d.brett = Z.dazu(R.g);
    d.e = greifer(Z);
    Z.dazu(rollwagen(Z, 0.6, 1.3, 0.62), ...FO.wagen, 0);
    const h = B.h / 1000,
      zw = i => 0.6206 + (i + 0.5) * (h + 0.0006);
    for (let i = 0; i < STAPEL - 1; i++) {
      d.roh.setz(i, FO.wagen[0] - 0.01 + 0.012 * sin(i * 2.4), FO.wagen[1] - 0.31, zw(i), 90 + 1.6 * sin(i * 4.1));
      d.fertig.setz(i, FO.wagen[0] + 0.004 * sin(i * 3.1), FO.wagen[1] + 0.31, zw(i), 0.7 * sin(i * 2.3));
    }
    d.zw = zw;
    // where the hands take hold: of its left and its right side, or of the left one and the one before him
    const l = B.l / 2000,
      b = B.b / 2000;
    d.griff = FOLGE.map((_, k) => {
      const az = 180 + 90 * k,
        [q, p] = k % 2 ? [b, l] : [l, b],
        l1 = lokal(az, q, 0, 180);
      return { quer: { l: l1, r: lokal(az, -q, 0, 180), lokal: true }, vorn: { l: l1, r: lokal(az, -0.3 * q, p, 180), lokal: true } }; // prettier-ignore
    });
    d.staub = Z.fahne({ n: 46, farbe: '#cda263', mass: [0.004, 0.0025, 0.0012], leben: 0.55, streu: 0.5, weit: 0.012 });
    Z.dazu(d.staub.G);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      h = B.h / 1000,
      k = SEITEN[was] ?? (was === 'fertig' ? 3 : 0), // which cut
      R0 = FBRETT.roh(B),
      raus = RAUS(B),
      masse = i => (i % 2 ? [B.b, B.l] : [B.l, B.b]).map(v => v / 1000), // across the blade, along it
      platz = i => {
        const [q, p] = masse(i);
        return [FO.kante + q / 2, FO.zaun - p / 2 - (i ? 0 : R0.rb / 1000 + 0.001), FO.z + h / 2];
      };
    // ---- the clock of this step: [the slide leaves, is through, starts back, is back] ----
    const T = k ? [5.2, 7.7, 7.75, 8.5] : [0.35, 3.75, 3.85, 5],
      sagt = was in SEITEN,
      hin = sagt ? lauf(t, T[0], T[1]) : was === 'fertig' ? 1 : 0,
      vor = sagt ? sanft(hin) : 0,
      her = sagt ? teil(t, T[2], T[3]) : was === 'fertig' ? 1 : 0,
      s = mix(FO.s0, FO.s1, vor * (1 - her));
    setz(d.schlitten, 0, s, 0);
    // ---- how far the saw is along the side on the slide ----
    const [, p] = masse(k),
      y0 = platz(k)[1] - p / 2,
      q = hin >= 1 ? 1 : sagt ? clamp((FO.zahn - (y0 + s)) / p, 0, 1) : 0;
    d.R.setz({ saum: [0, 1, 2, 3].map(j => (FOLGE.indexOf(j) < k ? 1 : j === FOLGE[k] ? q : 0)) });
    const schnitt = q > 0.002 && q < 0.998;
    // ---- its motor: up to speed in two seconds, slowly down ----
    const dreht =
      was === 'auflegen' ? 0 : was === 'an' ? teil(t, 1.05, 3) : was === 'fertig' ? 1 - teil(t, 0.5, 4.6) : 1;
    // (the angle as the sum of what it has turned so far, from this step's seconds alone)
    d.blatt.rotation.x =
      was === 'an' ? 26 * max(0, t - 2) * dreht : was === 'fertig' ? 26 * (t - 0.12 * t * t) : 26 * t;
    // ---- the clamp: b: its lever up, the pad off the board ----
    const b =
        was === 'auflegen'
          ? 1 - teil(t, 4.62, 4.92)
          : k && sagt
            ? teil(t, 0.38, 0.64) - teil(t, 4.38, 4.68)
            : was === 'fertig'
              ? teil(t, 0.88, 1.14)
              : 0,
      kipp = mix(0.14, 1.0, b),
      rk = ARM - HEBEL * cos(kipp),
      knauf = [POST[0] + rk * cos(ARM0), POST[1] + s + rk * sin(ARM0), KH + 0.036 + HEBEL * sin(kipp)];
    setz(d.stempel, ARM, 0, FO.z + h - KH + 0.032 * b);
    d.hebel.rotation.z = -kipp;
    // ---- the stops: a finger turns each down when it is its turn ----
    const unten = [k === 2 ? teil(t, 0.42, 0.7) : k === 3 ? 1 : 0, k === 3 ? (sagt ? teil(t, 3.52, 3.74) : 1) : 0],
      fahne = i => {
        const w = 2.25 * (1 - unten[i]);
        return [FO.kante + (i ? B.b : B.l) / 1000 + 0.002, FO.zaun + s - 0.062 * sin(w) - 0.04 * cos(w) + 0.004, FO.z + 0.098 - 0.062 * cos(w) + 0.04 * sin(w) + 0.006]; // prettier-ignore
      };
    for (const i of [0, 1]) d.reiter[i].rotation.x = -2.25 * (1 - unten[i]);
    // ---- the board ----
    const ich = { x: 0.5, y: 0.965 + s, az: 180, an: [0, 0.1, FO.z] },
      liegt = platz(k),
      taster = [was === 'fertig' ? 0.28 : 0.23, 0.853 + s, 0.859],
      vorm = [taster[0], taster[1] + 0.05, taster[2] + 0.02],
      griff = [0.142, 0.888 + s, 0.972], // the handle of the slide
      halt = [0.62, FO.zaun + 0.02 + s, 0.972]; // … and his left hand on the fence
    let [x, y, z] = liegt,
      az = 180 + 90 * k;
    y += s;
    if (was === 'auflegen') {
      // from the pile to the slide: up, round, down before the fence, against it
      const auf = teil(t, 0.55, 1.15),
        um = teil(t, 0.95, 2.6),
        ab = teil(t, 2.55, 3.35),
        rein = teil(t, 3.6, 4.15),
        ran = teil(t, 4.1, 4.36),
        P0 = [FO.wagen[0] - 0.01 + 0.012 * sin((STAPEL - 1) * 2.4), FO.wagen[1] - 0.31, d.zw(STAPEL - 1)],
        P1 = [liegt[0] + raus, y - 0.06, 1.15];
      az = 90 + 90 * um;
      ich.x = mix(0.98, 0.5, um);
      ich.y = mix(1.1, 0.965 + s, um);
      ich.az = 90 + 90 * teil(t, 0.85, 2.3);
      // (on his way he holds it before himself)
      const w2 = ich.az * D2R,
        vor2 = [ich.x + 0.43 * sin(w2), ich.y + 0.43 * cos(w2)],
        tr = teil(t, 0.8, 1.4) * (1 - teil(t, 2.0, 2.75));
      x = mix(mix(P0[0], P1[0], um), vor2[0], tr);
      y = mix(mix(P0[1], P1[1], um), vor2[1], tr);
      z = mix(P0[2] + 0.38 * auf, P1[2], um) - (P1[2] - liegt[2]) * ab;
      x -= raus * rein;
      y += 0.06 * ran;
      ich.x += max(0, FO.kante + raus + B.l / 1000 - 0.66) * (teil(t, 2, 2.7) - teil(t, 3.3, 3.9)) - 0.1 * (teil(t, 3.4, 4) - teil(t, 4.8, 5.4)); // prettier-ignore
      const auf2 = [x - 0.02, y + B.b / 2000 - 0.05, FO.z + h + 0.004],
        lks = [x + B.l / 2000 - 0.05, y + 0.02, FO.z + h + 0.004];
      if (t < 3.45)
        Object.assign(ich, { e: d.e[t < 1.9 ? 0 : 1], pkt: t < 1.9 ? d.griff[0].quer : d.griff[0].vorn, an: [x, y, z], beugt: t > 2.2 || t < 0.8 }); // prettier-ignore
      else {
        hand(ich, 'l', t, [[0, 4.92, lks], [5.36, 9, halt, STANGE]]); // prettier-ignore
        hand(ich, 'r', t, [[0, 3.55, auf2], [4.2, 4.98, knauf, KUGEL], [5.5, 9, vorm, FINGER]]); // prettier-ignore
        ich.an = t < 4.3 ? [x, y, z] : t < 5 ? knauf : vorm;
      }
      if (t < 0.5) ich.an = [x, y, z];
    } else if (was === 'an') {
      hand(ich, 'l', t, [[0, 9, halt, STANGE]]);
      hand(ich, 'r', t, [[0, 0.6, vorm, FINGER], [0.95, 1.15, taster, FINGER], [1.3, 1.4, vorm, FINGER], [1.95, 9, griff, STANGE]]); // prettier-ignore
      ich.an = t < 1.3 ? taster : [FO.x, 0.05, FO.z];
    } else if (k === 0 || !sagt) {
      hand(ich, 'l', t, [[0, 9, halt, STANGE]]);
      hand(ich, 'r', t, [[0, 9, griff, STANGE]]);
      ich.an = [FO.x + 0.1, 0.1, FO.z];
    }
    if (sagt && k) {
      // open the clamp, along the fence to his left and out from under it, up, a quarter turn, down before the fence, back the same way against fence and stop, clamp it
      const alt = platz(k - 1),
        r = hypot(B.l, B.b) / 2000,
        auf = teil(t, 1.82, 2.18),
        um = teil(t, 2.14, 2.86),
        ab = teil(t, 2.92, 3.26),
        // (while he turns it he holds it before himself, over the fence and beside the clamp)
        frei2 = teil(t, 2.09, 2.5) * (1 - teil(t, 2.62, 3.0)),
        C = [0.24 + r, 0.56 + s],
        dort = teil(t, 2.4, 2.7),
        nah = teil(t, 0.55, 1.05) - teil(t, 1.45, 2.05) + teil(t, 3.2, 3.8) - teil(t, 4.5, 5.15);
      az = 90 + 90 * k + 90 * um;
      x = mix(mix(alt[0] + raus * teil(t, 1.23, 1.8), liegt[0] + raus * (1 - teil(t, 3.72, 4.16)), dort), C[0], frei2);
      y = mix(mix(alt[1] - 0.06 * teil(t, 1.05, 1.28), liegt[1] - 0.06 * (1 - teil(t, 4.12, 4.34)), dort) + s, C[1], frei2); // prettier-ignore
      z = FO.z + h / 2 + 0.225 * auf * (1 - ab);
      ich.x += 0.04 * frei2 - 0.15 * nah + max(0, FO.kante + raus + masse(k)[0] - 0.66) * (teil(t, 2.5, 3) - teil(t, 3.25, 3.7)); // prettier-ignore
      ich.y += 0.06 * frei2 - 0.05 * nah;
      const [q1, p1] = masse(k),
        z1 = FO.z + h + 0.004,
        // (his left hand on the board: so far from the fence that the arm passes over it, to the right of the stop)
        flach = i => [
          x + masse(i)[0] / 2 - (i % 2 ? 0.035 : 0.075),
          y + masse(i)[1] / 2 - min(0.185, masse(i)[1] - 0.03),
          z1,
        ];
      if (t > 1.78 && t < 3.32) {
        const erst = um < 0.6;
        Object.assign(ich, { e: d.e[erst ? 0 : 1], pkt: erst ? d.griff[k - 1].quer : d.griff[k].vorn, an: [x, y, z], beugt: true }); // prettier-ignore
      } else if (t < 2) {
        // the left one draws it out, the right one comes after it
        const li = flach(k - 1);
        hand(ich, 'l', t, k === 2 ? [[0, 0.02, halt, STANGE], [0.4, 0.72, fahne(0), FINGER], [1.04, 9, li]] : [[0, 0.5, halt, STANGE], [1.0, 9, li]]); // prettier-ignore
        hand(ich, 'r', t, [[0, 0.02, griff, STANGE], [0.34, 0.72, knauf, KUGEL], [1.66, 9, [FO.kante + raus + 0.05, y, z1 + 0.03]]]); // prettier-ignore
        ich.an = t < 0.8 ? knauf : [x, y, z];
      } else {
        // the left one pushes it in and holds it, the right one turns the stop down and closes the clamp
        const li = flach(k),
          re = [x - q1 / 2 + 0.13, y + p1 / 2 - 0.045, z1];
        hand(ich, 'l', t, [[0, 4.7, li], [5.1, 9, halt, STANGE]]); // prettier-ignore
        hand(ich, 'r', t, k === 3 ? [[0, 3.32, re], [3.52, 3.76, fahne(1), FINGER], [4.26, 4.72, knauf, KUGEL], [5.12, 9, griff, STANGE]] : [[0, 3.5, re], [4.26, 4.72, knauf, KUGEL], [5.12, 9, griff, STANGE]]); // prettier-ignore
        ich.an = t < 4.32 ? [x, y, z] : t < 4.76 ? knauf : [FO.x + 0.1, 0.1, FO.z];
      }
    }
    let kx = 180;
    if (was === 'fertig') {
      // off, clamp open, up with it: he looks along the clean edge, then onto the other pile
      const auf = teil(t, 2.16, 2.62),
        vor3 = teil(t, 2.36, 2.88),
        schau = teil(t, 2.7, 3.14) - teil(t, 3.7, 4.1),
        um = teil(t, 3.9, 5.1),
        ab = teil(t, 5.0, 5.55),
        P1 = [FO.wagen[0], FO.wagen[1] + 0.31, d.zw(STAPEL - 1)];
      ich.az = 180 - 90 * teil(t, 3.8, 4.9);
      ich.x = mix(0.5, 0.98, um) - 0.13 * (teil(t, 0.95, 1.4) - teil(t, 1.8, 2.4));
      ich.y = mix(0.965 + s + 0.1 * auf, 1.68, um);
      const w2 = ich.az * D2R,
        vor2 = [ich.x + 0.45 * sin(w2), ich.y + 0.45 * cos(w2)];
      x = mix(mix(x + raus * teil(t, 1.58, 2.12), vor2[0], vor3), P1[0], teil(t, 4.7, 5.2));
      y = mix(mix(y - 0.06 * teil(t, 1.4, 1.62), vor2[1], vor3), P1[1], teil(t, 4.7, 5.2));
      z = mix(mix(z, 1.2, auf), 0.98, teil(t, 4.2, 5.0)) - (0.98 - P1[2]) * ab;
      az = 450 - 90 * um;
      kx = 180 + 62 * schau;
      ich.an = t < 1.4 ? knauf : [x, y, z];
      if (t > 2.1 && t < 5.7) Object.assign(ich, { e: d.e[0], pkt: d.griff[3].quer, beugt: t < 3.8 || t > 4.6 });
      else if (t <= 2.1) {
        const z1 = FO.z + h + 0.004;
        hand(ich, 'l', t, [[0, 0.95, halt, STANGE], [1.38, 9, [x + B.b / 2000 - 0.035, y + B.l / 2000 - 0.185, z1]]]); // prettier-ignore
        hand(ich, 'r', t, [[0, 0.02, griff, STANGE], [0.35, 0.5, taster, FINGER], [0.84, 1.22, knauf, KUGEL], [2.02, 9, [FO.kante + raus + 0.05, y, z1 + 0.03]]]); // prettier-ignore
      }
    }
    Z.hin(d.brett, x, y, z, az, kx);
    mit(d.e, d.brett);
    d.roh.zahl(STAPEL - 1);
    d.fertig.zahl(STAPEL - 1);
    d.staub.stelle(t, [FO.x, FO.zahn + 0.02, FO.z + h * 0.7], [0.05, 0.75, 0.25], schnitt ? 0.7 : 0);
    return {
      leute: [ich, null],
      ton: { rpm: 4200 * dreht, last: schnitt ? 0.6 : 0.05, v: 0, schneiden: 6, sauger: dreht > 0.05 },
    };
  },
  blick(Z, was, u, t) {
    if (was === 'auflegen') return [[1.55, -1.45, 1.95], [0.62, 0.72, 0.96], 46, 'holen'];
    if (was === 'an') return [[-1.28, 1.5, 1.76], [0.26, 0.74, 1.15], 47, 'an'];
    if (was === 'seite1') return [[-1.42, 0.98, 1.74], [0.1, 0.42, 1.11], 48, 'blatt'];
    if (was === 'seite2') return t < 4.9 ? [[1.35, -1.15, 1.8], [0.3, 0.5, 1.0], 42, 'drehen'] : [[0.95, -1.7, 1.78], [0.12, 0.34, 1.02], 42, 'hinten']; // prettier-ignore
    if (was === 'seite3') return t < 4.9 ? [[1.2, -0.95, 1.76], [0.28, 0.5, 1.07], 43, 'reiter'] : [[-1.42, 0.98, 1.74], [0.1, 0.42, 1.11], 48, 'blatt']; // prettier-ignore
    if (was === 'seite4') return [[1.35, -1.2, 1.8], [0.22, 0.46, 1.06], 45, 'vier'];
    return t < 3.7 ? [[1.7, -1.35, 1.9], [0.72, 0.82, 0.98], 46, 'holen'] : [[2.45, -0.95, 1.95], [0.98, 1.12, 0.93], 48, 'wagen']; // prettier-ignore
  },
  sperr: [[0.0, 0.31, -0.8, 0.8], [-1.08, 0.21, -0.46, 0.46], [1.24, 1.8, 0.78, 2.04]], // prettier-ignore
});
// ---------------------------------------------------------------- the wide belt sander ----------------------------------------------------------------
const BR = {
  x: 0.09, // the middle of its belt
  z: 0.9006,
  ein: 0.57, // so far before its middle the feed belt begins …
  kopf: 0.375, // … and the head
  v: 0.18, // m/s
  knopf: [-0.445, 0.462, 1.234],
  band: 2 * (2 * 0.57 + PI * 0.03) - PI * 0.06 + 2 * PI * 0.03, // once round the feed belt
};
// the machine, on its feed belt seams that go round with it, behind its window the abrasive that runs
function breitschleifer(Z, lack) {
  const { d } = Z;
  Z.dazu(
    Z.masch(
      S => {
        if (lack) S.lack(lack);
        MODSCHLEIF.breitband(S, { breite: 65 }, { w: 1.25, d: 1.5, h: 1.9 });
      },
      q => q.name !== 'Brett'
    )
  );
  const N = Z.neu();
  N.teil('naht').stoff('matt');
  N.quader(-0.32, 0.32, -0.0035, 0.0035, 0.0002, 0.0012, '#3d4043', { f: 0 });
  N.teil('band').stoff('matt');
  N.quader(0.6372, 0.6386, -0.152, 0.152, 1.306, 1.674, '#6f3a29', { f: 0 });
  N.teil('stoss').stoff('matt');
  N.platte('x', [[-0.15, 0], [0.15, 0.11], [0.15, 0.118], [-0.15, 0.008]], 0.6385, 0.6392, '#a5785c'); // prettier-ignore
  const F = N.fertig();
  d.naht = GGFKIT.viele(GGFKIT.ausNetz(F, 'naht'), 7);
  Z.dazu(d.naht.G);
  d.naht.zahl(7);
  Z.dazu(Z.netz(F, 'band'));
  d.stoss = Z.dazu(Z.netz(F, 'stoss'));
}
const _n = new THREE.Quaternion(),
  _np = v3(),
  QUER = v3(1, 0, 0);
// weg: metres the feed belt has run, lauf: seconds the abrasive has
function bandlauf(d, weg, zeit) {
  const l = BR.ein,
    r = 0.03,
    um = PI * r,
    ganz = 4 * l + 2 * um;
  for (let i = 0; i < 7; i++) {
    let s = (((weg + (i * ganz) / 7) % ganz) + ganz) % ganz,
      y,
      z,
      w; // (how far it has turned over)
    if (s < 2 * l) [y, z, w] = [l - s, BR.z - 0.0006, 0];
    else if ((s -= 2 * l) < um) [y, z, w] = [-l - r * sin(s / r), 0.87 + r * cos(s / r), s / r];
    else if ((s -= um) < 2 * l) [y, z, w] = [-l + s, 0.84, PI];
    else ((s -= 2 * l), ([y, z, w] = [l + r * sin(s / r), 0.87 - r * cos(s / r), PI + s / r]));
    d.naht.setz(i, ort(BR.x, y, z, _np), _n.setFromAxisAngle(QUER, -w));
  }
  const k = (zeit * 1.9) % 1;
  d.stoss.position.y = 1.62 - 0.32 * k;
  d.stoss.visible = k < 0.72;
}
// from before the machine to behind it, past its right end, and back
const UM = [[-0.98, 0.6], [-0.94, -0.45], [-0.62, -0.87], [BR.x, -1.2]], // prettier-ignore
  ZURUECK = UM.slice().reverse();
// a board of l × b (mm) held at both long sides, his left and his right hand, so far (u) before or behind its middle; as he looks to −y it lies turned to az, over by ky
const seiten = (B, az, ky, u) => ({ l: lokal(az, B.b / 2000, -u, 0, ky), r: lokal(az, -B.b / 2000, -u, 0, ky), lokal: true }); // prettier-ignore
// a trolley's top board onto the feed belt, which takes hold of it at c, and round the machine without it; l: its length, dick: m, T: where it lies on the trolley.
// → where he is, where it is (d.griff[0]: his holds), and at f it lies free behind the machine
const passt = (c, l) => ({ f: c + (0.99 + l) / BR.v, halb: c + (BR.ein + l / 2) / BR.v, los: c + (l - 0.15) / BR.v });
const aufBand = (g, c, l, dick, az, ky) => [BR.x, BR.ein + l / 2 + 0.07 * (1 - teil(g, c - 0.9, c)) - BR.v * clamp(g - c, 0, (0.99 + l) / BR.v), BR.z + dick / 2, az, 0, ky]; // prettier-ignore
function einlegen(g, c, l, dick, T) {
  const { los } = passt(c, l),
    yv = BR.ein + l + 0.2,
    k = teil(g, c - 1.75, c - 0.7),
    w =
      g < los + 0.25
        ? { x: mix(-0.45, BR.x, k), y: mix(1.34, yv, k), az: mix(270, 180, teil(g, c - 1.85, c - 0.9)) }
        : gang([[BR.x, yv], ...UM], (g - los - 0.25) / 3.2, [180, 0]);
  if (g >= c) return { w, P: aufBand(g, c, l, dick, 90, 0), i: g < los ? 0 : -1, n: 1 };
  const A = [T[0], T[1], T[2] + 0.24 * teil(g, c - 2.55, c - 2.05), 180, 0, 0];
  return {
    w,
    P: zwischen(zwischen(A, vorn(w, 0.42, 1.08, -90), teil(g, c - 2.1, c - 1.6)), aufBand(g, c, l, dick, 90, 0), teil(g, c - 1.1, c - 0.45)), // prettier-ignore
    i: g < c - 3.1 ? -1 : g < c - 1.1 ? 1 : 0,
    n: g < c - 1.1 ? 0 : 1,
  };
}
const BLICKE = {
  seite: [[-3.0, 0.1, 2.0], [-0.3, 0.0, 0.92], 50, 'seite'],
  einzug: [[1.42, 1.5, 1.78], [0.02, 0.8, 1.1], 50, 'einzug'],
};
GGFSTAT.zeichne('breitband', {
  bau(Z) {
    const { d, B } = Z;
    breitschleifer(Z);
    const M = (d.M = holz(Z, 'roh')),
      R = (d.R = rohling(Z, M, { spur: true })),
      G = FBRETT.roh(B),
      l = B.l / 2000;
    d.uhr = uhr('breitband', B, 'breitband');
    d.brett = Z.dazu(R.g);
    d.e = greifer(Z);
    // the blanks wait at his right, the sanded ones behind the machine
    d.vor = [-1.14, 1.36];
    d.nach = [-1.3, -1.14];
    d.n = 5;
    for (const [x, y] of [d.vor, d.nach]) Z.dazu(rollwagen(Z, 0.62, 0.7, 0.62), x, y, 0);
    d.zr = i => 0.6206 + (i + 0.5) * (G.h / 1000 + 0.0006);
    d.zf = i => 0.6206 + (i + 0.5) * (B.h / 1000 + 0.0006);
    const hell = wie(M),
      roh = stapel(Z, M, d.n - 1),
      fertig = stapel(Z, hell, d.n - 1);
    hell.color.setRGB(1, 1, 1);
    d.frei = () => (M.dispose(), hell.dispose(), R.geo.dispose());
    for (let i = 0; i < d.n - 1; i++) {
      roh.setz(i, d.vor[0] + 0.01 * sin(i * 2.3), d.vor[1] + 0.006 * sin(i * 5), d.zr(i), 2 * sin(i * 3.7));
      fertig.setz(i, d.nach[0] + 0.004 * sin(i * 2), d.nach[1] + 0.003 * sin(i * 4), d.zf(i), 0.7 * sin(i * 2.9));
    }
    roh.zahl(d.n - 1);
    fertig.zahl(d.n - 1);
    const o = d.n - 2;
    Z.dazu(riefen(Z, 5), d.vor[0] + 0.01 * sin(o * 2.3), d.vor[1] + 0.006 * sin(o * 5), d.zr(o) + B.h / 2000 + 0.0003, 2 * sin(o * 3.7)); // prettier-ignore
    // before the machine, behind it, turned over, behind it once more: near his end of it, a hand's breadth from its middle, at its middle
    d.griff = [[90, 0], [270, 0], [270, -180], [90, -180]].map(([a, k]) => [l - 0.09, 0.09, 0].map(v => seiten(B, a, k, -v))); // prettier-ignore
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      R = FBRETT.roh(B),
      l = R.l / 1000,
      g = d.uhr[was] + t,
      C = [4.7, 19.3], // the feed belt takes hold of it, the first and the second time
      [{ f: f1, halb: h1 }, { f: f2, halb: h2, los }] = C.map(c => passt(c, l)), // (halb: its middle is under the belt, nobody sees it)
      dick = g < h1 ? R.h : g < h2 ? R.dicke : B.h,
      m = dick / 1000;
    d.R.setz({ dick, oben: g > h1 ? 1 : 0, unten: g > h2 ? 1 : 0 });
    const an = teil(g, 0.55, 1.5);
    bandlauf(d, BR.v * max(0, g - 1) * an, max(0, g - 0.8) * an);
    const yv = BR.ein + l + 0.2,
      heim = f1 + 2.05, // he sets out with it, round the machine
      hoch = 1.08;
    let w,
      P, // where it is
      e, // by which hold, in which of the two frames
      n;
    if (g < f1) {
      const E = einlegen(g, C[0], l, m, [d.vor[0], d.vor[1], d.zr(d.n - 1)]);
      ({ w, P, n } = E);
      if (E.i >= 0) e = d.griff[0][E.i];
      else if (g > f1 - 1.5) [e, n] = [d.griff[1][0], 0];
      if (g < 2.6) {
        // first the switch, then he turns to the trolley
        const k = teil(g, 0.95, 1.7);
        w = { x: mix(-0.36, -0.45, k), y: mix(0.98, 1.34, k), az: mix(180, 270, k) };
      }
    } else if (g < C[1]) {
      // off the belt, over before him – he has a look at the smooth side –, round the machine, on again
      w = g < heim ? { x: BR.x, y: -1.2, az: 0 } : gang([...ZURUECK, [BR.x, yv]], (g - heim) / 3.1, [0, 180]);
      const ky = -72 * teil(g, f1 + 0.5, f1 + 1) - 108 * teil(g, f1 + 1.45, f1 + 1.95),
        q = sin(PI * lauf(g, f1 + 0.4, f1 + 2)),
        H = vorn(w, mix(0.42, 0.36, q), hoch + 0.13 * q, 90, ky);
      P = zwischen(zwischen(aufBand(g, C[0], l, m, 90, 0), H, teil(g, f1, f1 + 0.5)), aufBand(g, C[1], l, m, 270, -180), teil(g, heim + 2.75, heim + 3.35)); // prettier-ignore
      [e, n] = g < f1 + 0.4 ? [d.griff[1][0], 0] : g < f1 + 1.95 ? [d.griff[1][2], 1] : g < heim + 2.8 ? [d.griff[2][1], 0] : [d.griff[2][0], 1]; // prettier-ignore
    } else if (g < f2) {
      w = g < los + 0.25 ? { x: BR.x, y: yv, az: 180 } : gang([[BR.x, yv], ...UM], (g - los - 0.25) / 3.2, [180, 0]);
      P = aufBand(g, C[1], l, m, 270, -180);
      if (g < los) [e, n] = [d.griff[2][0], 1];
      else if (g > f2 - 1.5) [e, n] = [d.griff[3][0], 0];
    } else {
      // onto the pile behind the machine
      const k = teil(g, f2 + 0.4, f2 + 1.6),
        T = [d.nach[0], d.nach[1], d.zf(d.n - 1), 180, 0, -180];
      w = { x: mix(BR.x, -0.62, k), y: mix(-1.2, d.nach[1], k), az: 360 - 90 * teil(g, f2 + 0.35, f2 + 1.4) };
      P = zwischen(zwischen(aufBand(g, C[1], l, m, 270, -180), vorn(w, 0.42, hoch, -90, -180), teil(g, f2, f2 + 0.5)), T, teil(g, f2 + 1.5, f2 + 2.1)); // prettier-ignore
      if (g < f2 + 2.15) [e, n] = g < f2 + 0.4 ? [d.griff[3][0], 0] : [d.griff[3][1], 1];
    }
    Z.hin(d.brett, ...P);
    mit(d.e, d.brett);
    // ---- his hands ----
    const ich = Object.assign(w, { an: P.slice(0, 3) }),
      geht = (g > 2.7 && g < 3.7) || (g > f1 + 0.5 && g < heim + 2.6) || (g > f2 + 0.5 && g < f2 + 1.4);
    if (e) Object.assign(ich, { e: d.e[n], pkt: e, beugt: !geht });
    else if (g < 1.6) {
      const [x, y, z] = (ich.an = BR.knopf);
      if (g < 0.95)
        hand(ich, 'r', g, [[0, 0.1, [x, y + 0.07, z - 0.01], FINGER], [0.42, 0.62, [x, y, z], FINGER], [0.85, 2, [x, y + 0.1, z - 0.04], FINGER]]); // prettier-ignore
      else ich.an = [d.vor[0], d.vor[1], 0.8];
    } else if (g > f2) {
      // the palm over it
      const k = teil(g, f2 + 2.5, f2 + 3.1) - teil(g, f2 + 3.2, f2 + 3.8),
        z = P[2] + B.h / 2000 + 0.003;
      ich.r = [P[0] + 0.12 - 0.22 * k, P[1] + 0.05, z];
      ich.l = [P[0] + 0.15, P[1] - B.b / 2000 + 0.035, z];
      ich.rh = mitAz(FLACH, w.az);
      ich.lh = mitAz(links(FLACH), w.az);
    }
    const drin = (g > C[0] + 1 && g < f1 - 0.4) || (g > C[1] + 1 && g < f2 - 0.4);
    return { leute: [ich, null], ton: { rpm: 1500 * an, last: drin ? 0.35 : 0.05, v: 0, sauger: an > 0.1 } };
  },
  blick(Z, was, u, t) {
    const { seite, einzug } = BLICKE;
    if (was === 'auflegen') return [[-2.35, 0.78, 1.85], [-0.3, 1.08, 0.98], 50, 'vorn'];
    if (was === 'oben') return t < 2.1 ? einzug : seite;
    if (was === 'wenden') return t < 3.9 ? [[-1.75, -0.55, 1.75], [0.0, -0.95, 1.02], 48, 'hinten'] : seite;
    if (was === 'unten') return t < 3.4 ? einzug : seite;
    return [[-2.45, -0.62, 1.85], [-0.45, -1.02, 0.95], 48, 'ab'];
  },
  sperr: [[-0.63, 0.65, -0.47, 0.47], [-0.29, 0.47, -0.75, 0.75], [-1.45, -0.83, 1.01, 1.71], [-1.61, -0.99, -1.49, -0.79]], // prettier-ignore
});
// ---- the finer belt, then the edges and the groove by hand ----
const BANK = [-1.36, -1.14], // the middle of the bench, he stands beside it and looks to −x
  ZB = 0.8845, // on its mat
  hinher = k => -cos(3 * PI * clamp(k, 0, 1)); // −1 → 1 → −1 → 1, softly, while k goes from 0 to 1
GGFSTAT.zeichne('breitbandfein', {
  bau(Z) {
    const { d, B } = Z,
      h = B.h / 1000;
    breitschleifer(Z);
    d.uhr = uhr('breitbandfein', B, 'breitband');
    d.brett = Z.dazu(Z.brett('fein'));
    // (what the coarser belt has left is a shade darker)
    const [m] = d.brett.children,
      M = (d.M = wie(m.material));
    d.brett.children.forEach(q => (q.material = M));
    d.matt = M.color.clone().multiply(new THREE.Color(0.93, 0.89, 0.83));
    d.hell = M.color.clone();
    d.frei = () => M.dispose();
    d.e = greifer(Z);
    d.vor = [-1.14, 1.36];
    d.n = 5;
    Z.dazu(rollwagen(Z, 0.62, 0.7, 0.62), ...d.vor, 0);
    d.z = i => 0.6206 + (i + 0.5) * (h + 0.0006);
    const V = GGFKIT.viele([[m.geometry, M]], d.n - 1);
    for (let i = 0; i < d.n - 1; i++) V.setz(i, ort(d.vor[0] + 0.006 * sin(i * 2.3), d.vor[1], d.z(i), v3()), _n.setFromAxisAngle(v3(0, 1, 0), PI + 0.02 * sin(i * 3.7))); // prettier-ignore
    V.zahl(d.n - 1);
    Z.dazu(V.G);
    Z.dazu(Z.tisch({ w: 0.9, d: 0.6, h: 0.88 }), ...BANK, 0, 90);
    const N = Z.neu();
    // a block of cork with its paper, a round stick with paper round it, a hand brush
    N.teil('klotz').stoff('matt');
    N.quader(-0.055, 0.055, -0.033, 0.033, 0.0015, 0.031, '#b98a55', { f: 0.004, k: 1 });
    N.quader(-0.055, 0.055, -0.0338, 0.0338, 0, 0.0016, '#7a4a35', { f: 0 });
    for (const s of [-1, 1])
      N.quader(-0.055, 0.055, s * 0.0334 - 0.0006, s * 0.0334 + 0.0006, 0, 0.022, '#7a4a35', { f: 0 });
    N.teil('stab').stoff('matt');
    N.zyl('x', [0, 0, 0], B.rr / 1000, -0.065, 0.065, '#8a5a40', { seg: 14, f: 0 });
    N.zyl('x', [0, 0, 0], B.rr / 1000 - 0.0012, -0.08, 0.08, '#c9a874', { seg: 12, f: 0 });
    N.teil('feger').stoff('lack');
    N.quader(-0.14, 0.13, -0.022, 0.022, 0.045, 0.066, '#a8743c', { f: 0.006, k: 1 });
    N.stoff('matt');
    N.quader(-0.02, 0.128, -0.02, 0.02, 0, 0.046, '#3a332c', { f: 0.004, k: 1 });
    const F = N.fertig();
    for (const k of ['klotz', 'stab', 'feger']) d[k] = Z.dazu(Z.netz(F, k));
    d.staub = Z.fahne({ n: 60, farbe: '#d9bd90', mass: [0.0028, 0.002, 0.001], leben: 0.7, g: 4, streu: 0.35, weit: 0.05 }); // prettier-ignore
    Z.dazu(d.staub.G);
    const l = B.l / 2000;
    d.griff = [
      [90, 0],
      [270, 0],
    ].map(([a, k]) => [l - 0.09, 0.09, 0].map(v => seiten(B, a, k, -v)));
    // on the bench it lies across before him: by its two ends
    d.enden = { l: lokal(0, l, 0), r: lokal(0, -l, 0), lokal: true };
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      g = d.uhr[was] + t,
      C = 3,
      { f, halb } = passt(C, l),
      G = d.uhr.kanten,
      da = ['kanten', 'rille', 'stauben'].map(k => d.uhr[k] ?? 1e9), // when each tool is taken up (a board without a groove needs no stick)
      ende = d.uhr.stauben;
    bandlauf(d, BR.v * (20 + g), 40 + g);
    d.M.color.copy(d.matt).lerp(d.hell, g > halb ? 1 : 0);
    let w,
      P,
      e = null,
      n = 0;
    const lage = [BANK[0] + 0.06, BANK[1], ZB + h / 2, 90, 0, 0]; // on the bench
    if (g < f) {
      const E = einlegen(g, C, l, h, [d.vor[0], d.vor[1], d.z(d.n - 1)]);
      ({ w, P, n } = E);
      if (E.i >= 0) e = d.griff[0][E.i];
      else if (g > f - 1.5) [e, n] = [d.griff[1][0], 0];
    } else {
      // from the belt to the bench, a quarter turn on the way
      const k = teil(g, f + 0.4, f + 1.7),
        dreh = teil(g, f + 1.0, f + 1.9);
      w = { x: mix(BR.x, -0.74, k), y: mix(-1.2, BANK[1], k), az: 360 - 90 * teil(g, f + 0.35, f + 1.5) };
      const H = vorn(w, 0.43, 1.1, 90 - 360 + 90 * dreh);
      P = zwischen(zwischen(aufBand(g, C, l, h, 90, 0), H, teil(g, f, f + 0.5)), lage, teil(g, f + 1.7, f + 2.4));
      if (g < f + 2.5) [e, n] = g < f + 0.4 ? [d.griff[1][0], 0] : dreh < 0.6 ? [d.griff[1][1], 1] : [d.enden, 0];
    }
    const ich = Object.assign(w, { an: P.slice(0, 3) });
    if (e) Object.assign(ich, { e: d.e[n], pkt: e, beugt: !(g > 1.1 && g < 2.2) && !(g > f + 0.5 && g < f + 1.6) });
    // ---- on the bench: u to his left, v towards him, both from the board's middle ----
    const ort2 = (a, c, z) => [lage[0] + c, lage[1] - a, z],
      oben = ZB + h,
      NAH = v3(1, 0, 0), // towards him, to his left: three's axes
      LINKS = v3(0, 0, 1),
      HOCH = v3(0, 1, 0);
    const lege = (o, p, X, Y) => {
      setz(o, ...p);
      const A = X.clone().addScaledVector(Y, -X.dot(Y)).normalize();
      o.quaternion.copy(GGFKIT.q4(A, Y, v3().crossVectors(A, Y)));
    };
    const platz = { klotz: [-l / 2 - 0.12, 0.04, ZB], stab: [-l / 2 - 0.11, -0.07, ZB + B.rr / 1000], feger: [-l / 2 - 0.13, 0.13, ZB] }; // prettier-ignore
    for (const [k, q] of Object.entries(platz)) lege(d[k], ort2(...q), k === 'klotz' ? NAH : v3(0.9, 0, 0.3), HOCH);
    const st = mitAz(FLACH, 270),
      sl = mitAz(links(FLACH), 270);
    let staub = 0,
      wo = [0, 0, 0];
    if (g > f + 2.5 && g < ende + (was === 'stauben' ? 9 : 0)) {
      const stufe = da.findLastIndex(q => g >= q),
        name = ['klotz', 'stab', 'feger'][max(0, stufe)],
        t0 = stufe < 0 ? 0 : da[stufe],
        t1 = stufe < 0 ? G : name === 'feger' ? ende + 3.4 : min(da[stufe + 1], ende),
        hol = stufe < 0 ? 0 : teil(g, t0 + 0.25, t0 + 0.75),
        weg = stufe < 0 ? 0 : teil(g, t1 - 0.6, t1 - 0.1),
        k = lauf(g, t0 + 0.75, t1 - 0.6),
        o = d[name],
        ruhe = platz[name];
      // his left hand holds it down where the tool is not; (its fingers do not reach over the far edge)
      const gegen = (u1, v1) => {
        const s1 = clamp(u1 / 0.08, -1, 1);
        ich.l = ort2(clamp(-s1 * 0.1 - u1 * 0.25, -l / 2 + 0.05, l / 2 - 0.05), clamp(-v1 * 0.4, 0.125 - b / 2, b / 2 - 0.045), oben + 0.003); // prettier-ignore
      };
      let p = null,
        X = NAH,
        Y = HOCH,
        griffz = 0.03;
      if (name === 'klotz') {
        // round the four sides, each to and fro and to once more: the block leans on the chamfer
        const a = l / 2 - 0.0012,
          c = b / 2 - 0.0012,
          i = min(3, floor(k * 4)),
          q = k * 4 - i,
          // near side, right end, far side, left end: [middle, the way along it, outwards, half of its length]
          S = [[0, c, 1, 0, 0, 1, a], [-a, 0, 0, -1, -1, 0, c], [0, -c, -1, 0, 0, -1, a], [a, 0, 0, 1, 1, 0, c]], // prettier-ignore
          auf = (n, v) => [0, 1].map(j => S[n][j] + S[n][j + 2] * v * (S[n][6] - 0.05)),
          vor = (i + 3) % 4,
          um = i ? teil(q, 0, 0.24) : 1, // (from one side it slides over to the next one)
          A = auf(i, hinher((q - 0.2) / 0.8)),
          V = auf(vor, 1),
          [u1, v1] = [mix(V[0], A[0], um), mix(V[1], A[1], um)];
        X = v3()
          .addScaledVector(NAH, mix(S[vor][3], S[i][3], um))
          .addScaledVector(LINKS, mix(S[vor][2], S[i][2], um));
        Y = v3().addScaledVector(NAH, mix(S[vor][5], S[i][5], um)).addScaledVector(LINKS, mix(S[vor][4], S[i][4], um)); // prettier-ignore
        Y.normalize().multiplyScalar(0.55).add(HOCH).normalize();
        p = ort2(u1, v1, oben - 0.001);
        gegen(u1, v1);
      } else if (name === 'stab') {
        // the groove, once and a half round, without a stop
        const a = l / 2 - B.ra / 1000,
          c = b / 2 - B.ra / 1000,
          rund = s => {
            // from the middle of the near side to his right
            let q = (((s + a) % (4 * (a + c))) + 4 * (a + c)) % (4 * (a + c));
            for (const [x0, y0, dx, dy, n] of [
              [a, c, -1, 0, 2 * a],
              [-a, c, 0, -1, 2 * c],
              [-a, -c, 1, 0, 2 * a],
              [a, -c, 0, 1, 2 * c],
            ]) {
              // prettier-ignore
              if (q <= n) return [x0 + dx * q, y0 + dy * q];
              q -= n;
            }
            return [a, c];
          },
          s = sanft(k) * 6 * (a + c),
          [A, V, N] = [rund(s), rund(s - 0.045), rund(s + 0.045)];
        X = v3()
          .addScaledVector(NAH, N[1] - V[1])
          .addScaledVector(LINKS, N[0] - V[0])
          .normalize();
        p = ort2((A[0] * 2 + V[0] + N[0]) / 4, (A[1] * 2 + V[1] + N[1]) / 4, oben - B.rt / 1000 + B.rr / 1000 + 0.0005); // prettier-ignore
        griffz = 0.012;
        gegen(A[0], A[1]);
      } else {
        // two strokes over it, from left to right, back through the air
        const i = k < 0.6 ? 0 : 1,
          q = i ? (k - 0.6) / 0.4 : k / 0.6,
          hin = i ? teil(q, 0, 1) : teil(q, 0, 0.66),
          her = i ? 0 : teil(q, 0.66, 1);
        p = ort2(mix(l / 2 - 0.02, -l / 2 - 0.07, hin * (1 - her)), mix(-0.22, 0.2, i ? 1 : her) * b, oben + 0.05 * sin(PI * her)); // prettier-ignore
        X = LINKS;
        griffz = 0.07;
        staub = hin > 0.1 && hin < 0.98 && her <= 0 ? 1 : 0;
        wo = ort2(lage[1] - p[1] - 0.06, p[0] - lage[0], oben);
        ich.l = ort2(l / 2 - 0.03, b / 2 - 0.03, oben + 0.003);
      }
      if (name !== 'feger' && p) [wo, staub] = [p, k > 0 && k < 1 ? 0.4 : 0];
      const p0 = ort2(...ruhe),
        an = hol * (1 - weg);
      if (stufe >= 0) {
        const p1 = p.map((v, j) => mix(p0[j], v, an) + (j === 2 ? 0.07 * sin(PI * an) : 0)),
          Y1 = HOCH.clone().lerp(Y, an).normalize(),
          X1 = (name === 'klotz' ? NAH.clone() : v3(0.9, 0, 0.3)).lerp(X, an);
        if (X1.lengthSq() < 0.01) X1.copy(X);
        lege(o, p1, X1, Y1);
        // his right hand on it (for the brush: behind, round its handle)
        const zur = name === 'feger' ? -0.08 : 0,
          A = v3(1, 0, 0).applyQuaternion(o.quaternion);
        ich.r = [p1[0] + Y1.x * griffz + A.x * zur, p1[1] - Y1.z * griffz - A.z * zur, p1[2] + Y1.y * griffz + A.y * zur]; // prettier-ignore
        ich.rh = { art: name === 'klotz' ? 'rund' : 'greif', f: [-1, 0, -0.35], n: [-Y1.x * 0.7, Y1.z * 0.7, -1], r: name === 'klotz' ? 0.012 : 0.011 }; // prettier-ignore
        if (hol < 0.02 && g < t0 + 0.3) ich.l = ort2(l / 2 - 0.05, b / 2 - 0.05, oben + 0.003);
      } else {
        ich.r = ort2(-l / 2 + 0.06, b / 2 - 0.05, oben + 0.003);
        ich.rh = st;
        ich.l = ort2(l / 2 - 0.05, b / 2 - 0.05, oben + 0.003);
      }
      ich.lh = sl;
      ich.an = p || P.slice(0, 3);
      // ---- and at last he holds it against the light ----
      const hebt = g - ende - 3.45;
      if (hebt > 0) {
        const q = teil(hebt, 0.25, 1.0);
        P = zwischen(lage, [BANK[0] + 0.17, BANK[1], 1.2, 90, -58 + 12 * sin(hebt * 1.6), 5 * sin(hebt * 1.1)], q);
        ich.l = ich.r = ich.lh = ich.rh = undefined;
        Object.assign(ich, { e: d.e[1], pkt: d.enden, beugt: true, an: P.slice(0, 3) });
      }
    }
    Z.hin(d.brett, ...P);
    mit(d.e, d.brett);
    d.staub.stelle(g, wo, was === 'stauben' ? [0.0, 0.7, 0.25] : [0.1, 0, 0.12], staub);
    return { leute: [ich, null], ton: { rpm: g < G ? 1500 : 0, last: g > C + 1 && g < f - 0.4 ? 0.35 : 0.05, v: 0, sauger: g < G } }; // prettier-ignore
  },
  blick(Z, was, u, t) {
    if (was === 'ein') return t < 3.4 ? [[-2.35, 0.78, 1.85], [-0.3, 1.08, 0.98], 50, 'vorn'] : BLICKE.einzug;
    if (was === 'durch') return t < 1 ? BLICKE.einzug : BLICKE.seite;
    if (was === 'heraus') return [[-2.45, -0.45, 1.85], [-0.45, -1.02, 0.98], 48, 'ab'];
    if (was === 'kanten') return [[-2.35, -0.7, 1.66], [-1.06, -1.14, 1.08], 45, 'bank'];
    if (was === 'rille') return [[-2.2, -1.75, 1.82], [-1.08, -1.12, 1.09], 45, 'rille'];
    return t < 3.4 ? [[-2.38, -0.69, 1.68], [-1.05, -1.14, 1.13], 46, 'bank'] : [[-2.45, -0.5, 1.72], [-0.95, -1.12, 1.2], 44, 'licht']; // prettier-ignore
  },
  sperr: [[-0.63, 0.65, -0.47, 0.47], [-0.29, 0.47, -0.75, 0.75], [-1.45, -0.83, 1.01, 1.71], [-1.66, -1.06, -1.59, -0.69]], // prettier-ignore
});
// ---------------------------------------------------------------- the hand-held circular saw on its rail ----------------------------------------------------------------
// He saws from his right to his left, along the far side of the board: the rail lies between him and the blade. Two battens carry the board, so the blade runs free over the table
const SN = {
    tisch: 0.88,
    leiste: 0.028,
    y: -0.12, // the line of the cut
    schiene: 0.0045, // how thick the rail is
    ende: 0.628, // the levers that press it down, at both its ends
    wo: -0.03,
    ruht: -0.4, // there the saw waits on the rail
    R: 0.08, // its blade
    auf: 23, // degrees: so far it swings up, out of the wood
    dreh: [-0.115, 0.03], // … about this
    wagen: [1.3, 0.95],
    n: 4,
  },
  // first a short side; the fresh edge comes to his left every time, there he lays the square against it
  SFOLGE = [1, 0, 3, 2],
  FAUST = { art: 'rund', f: [0.05, -1, -0.45], n: [0, -0.35, -1], r: 0.0165 };
function handsaege(Z, za) {
  const N = Z.neu(),
    dunkel = '#2b3034',
    warn = '#c0692a',
    R = 0.091;
  // (x: the way it goes, y: towards him, z: over the rail, za: how high its axle is while the blade is down)
  N.teil('fuss').stoff('metall');
  N.quader(-0.135, 0.165, -0.013, 0.166, 0, 0.0045, '#b9bfc2', { f: 0.001, k: 1 });
  N.quader(0.132, 0.136, -0.004, 0.02, 0.0045, 0.075, '#8f9599', { f: 0 });
  N.stoff('lack');
  N.quader(-0.128, -0.1, 0.004, 0.034, 0.0045, 0.038, dunkel, { f: 0.003, k: 1 });
  N.quader(0.085, 0.11, 0.09, 0.115, 0.0045, 0.018, warn, { f: 0.002, k: 1 });
  N.teil('kopf').stoff('lack');
  const P = [];
  for (let i = 0; i <= 18; i++) {
    const w = (-12 + (204 * i) / 18) * D2R;
    P.push([R * cos(w), max(0.008, za + R * sin(w))]);
  }
  N.platte('y', P, -0.021, 0.013, dunkel);
  N.zyl('y', [0, 0, za], 0.034, -0.0255, -0.02, '#8d9599', { seg: 22 });
  N.zyl('y', [0, 0, za], 0.009, -0.028, -0.025, '#5b6165', { seg: 6 });
  N.quader(-0.045, 0.06, 0.012, 0.05, za - 0.006, za + 0.06, dunkel, { f: 0.008, k: 1 });
  // the motor lies over the rail
  N.zyl('y', [0.008, 0, za + 0.026], 0.043, 0.048, 0.142, dunkel, { seg: 22, f: 0.004 });
  N.zyl('y', [0.008, 0, za + 0.026], 0.0436, 0.06, 0.068, warn, { seg: 22, f: 0 });
  N.zyl('y', [0.008, 0, za + 0.026], 0.036, 0.142, 0.154, '#1d2022', { seg: 22, f: 0.004 });
  for (let i = 0; i < 5; i++) N.quader(-0.02, 0.036, 0.1542, 0.1547, za + 0.006 + i * 0.01, za + 0.01 + i * 0.01, '#0e1011', { f: 0 }); // prettier-ignore
  // the grip of the right hand with its trigger, the knob of the left one
  const g = za + 0.122;
  N.rohr([[0.058, 0.032, za + 0.045], [0.052, 0.034, g - 0.016], [0.026, 0.036, g], [-0.05, 0.036, g + 0.002], [-0.118, 0.036, g - 0.012], [-0.142, 0.034, g - 0.05], [-0.128, 0.026, za + 0.03], [-0.07, 0.02, za + 0.012]], 0.0148, dunkel, { seg: 12 }); // prettier-ignore
  N.stoff('matt');
  N.rohr([[0.012, 0.036, g + 0.0008], [-0.05, 0.036, g + 0.0025], [-0.11, 0.036, g - 0.009]], 0.0162, '#17191b', { seg: 12 }); // prettier-ignore
  N.stoff('lack');
  N.quader(-0.03, 0.004, 0.03, 0.042, g - 0.026, g - 0.012, warn, { f: 0.002, k: 1 });
  N.rohr(
    [
      [0.05, 0.03, za + 0.04],
      [0.095, 0.036, za + 0.05],
      [0.12, 0.04, za + 0.072],
    ],
    0.0095,
    dunkel,
    { seg: 10 }
  );
  N.stoff('matt');
  N.dreh('z', [0.122, 0.041, za + 0.088], [[0, -0.02], [0.012, -0.017], [0.019, -0.006], [0.019, 0.006], [0.012, 0.016], [0, 0.019]], '#17191b', { seg: 16, weich: true }); // prettier-ignore
  N.rohr([[-0.06, -0.004, za + 0.03], [-0.105, -0.004, za + 0.036], [-0.15, -0.002, za + 0.042]], 0.0185, '#1b1e20', { seg: 14 }); // prettier-ignore
  N.teil('blatt').stoff('metall');
  const T = [];
  for (let i = 0; i < 36; i++) for (const [q, w] of [[SN.R, 0], [SN.R - 0.004, 0.45], [SN.R - 0.0045, 0.8]]) T.push([q * cos(((i + w) * PI) / 18), q * sin(((i + w) * PI) / 18)]); // prettier-ignore
  N.platte('y', T, -0.0009, 0.0009, '#c4c9cd');
  const F = N.fertig(),
    G = gruppe(),
    K = setz(gruppe(), SN.dreh[0], 0, SN.dreh[1]),
    kopf = setz(Z.netz(F, 'kopf'), -SN.dreh[0], 0, -SN.dreh[1]),
    blatt = setz(Z.netz(F, 'blatt'), -SN.dreh[0], 0, za - SN.dreh[1]);
  K.add(kopf, blatt);
  G.add(Z.netz(F, 'fuss'), K);
  return {
    g: G,
    K,
    blatt,
    // a place on its head, swung up by w degrees: from its zero
    ort: (x, y, z, w) => {
      const a = x - SN.dreh[0],
        b = z - SN.dreh[1],
        c = cos(w * D2R),
        s = sin(w * D2R);
      return [SN.dreh[0] + a * c - b * s, y, SN.dreh[1] + a * s + b * c];
    },
    rechts: [-0.052, 0.036, g + 0.002],
    links: [0.122, 0.041, za + 0.088],
    rohr: [-0.15, -0.002, za + 0.042],
    kabel: [-0.143, 0.034, g - 0.055],
  };
}
// a hose or a cord, put anew where it hangs now
function leine(Z, n, seg, farbe, dick) {
  const N = FKABEL.netz(n, seg, farbe),
    m = GGFKIT.netz(FSTOFF.geo(N), FSTOFF.mat('matt'), 'leine'),
    P = new Float64Array(3 * n);
  for (const a of ['position', 'normal']) m.geometry.attributes[a].setUsage(THREE.DynamicDrawUsage);
  Z.dazu(m);
  return {
    P,
    zieh() {
      FKABEL.haut(N, P, dick);
      const { position: p, normal: q } = m.geometry.attributes;
      p.array.set(N.pos);
      q.array.set(N.nor);
      p.needsUpdate = q.needsUpdate = true;
    },
  };
}
GGFSTAT.zeichne('schiene', {
  bau(Z) {
    const { d, B } = Z,
      h = B.h / 1000,
      zt = SN.tisch,
      zr = (d.zr = zt + SN.leiste + h), // the board's upper face, on it lies the rail
      za = SN.R - (SN.schiene + h + 0.005);
    d.uhr = uhr('schiene', B, 'schiene');
    Z.dazu(Z.tisch({ w: 1.32, d: 0.66, h: zt, matte: false }), 0, 0.03, 0);
    const N = Z.neu(),
      holzig = '#d0b080';
    // battens with the marks of many cuts, blocks as high as the board under the ends of the rail, others under the levers
    N.teil('fest').stoff('matt');
    for (const x of [-0.068, 0.068]) {
      N.quader(x - 0.021, x + 0.021, -0.215, 0.34, zt, zt + SN.leiste, holzig, { f: 0.0015 });
      N.quader(x - 0.0212, x + 0.0212, SN.y - 0.001, SN.y + 0.001, zt + SN.leiste - 0.005, zt + SN.leiste + 0.0003, '#5d4a30', { f: 0 }); // prettier-ignore
    }
    for (const v of [-1, 1]) {
      N.stoff('matt');
      N.quader(v * 0.55 - 0.04, v * 0.55 + 0.04, SN.y + 0.015, SN.y + 0.17, zt, zr - 0.0004, '#b98f5e', { f: 0.002 });
      N.quader(v * SN.ende - 0.028, v * SN.ende + 0.028, SN.wo - 0.04, SN.wo + 0.04, zt, zr - 0.006, '#a9824f', { f: 0.002 }); // prettier-ignore
      N.stoff('metall');
      N.quader(v * SN.ende - 0.026, v * SN.ende + 0.026, SN.wo - 0.021, SN.wo + 0.021, zr - 0.006, zr - 0.003, '#8f9599', { f: 0 }); // prettier-ignore
      for (const y of [-0.0105, 0.0085]) N.quader(v * SN.ende - 0.014, v * SN.ende + 0.014, SN.wo + y, SN.wo + y + 0.002, zr - 0.003, zr + 0.03, '#a7adb0', { f: 0 }); // prettier-ignore
    }
    // one lever at his left: it presses to the right, its handle stands up while it is shut
    N.teil('hebel').stoff('metall');
    N.quader(-0.058, 0.008, -0.0075, 0.0075, -0.005, 0.005, '#9aa1a6', { f: 0 });
    N.zyl('y', [0, 0, 0], 0.005, -0.012, 0.012, '#5b6165', { seg: 10 });
    N.quader(-0.006, 0.006, -0.006, 0.006, 0, 0.05, '#9aa1a6', { f: 0 });
    N.stoff('matt');
    N.zyl('z', [-0.052, 0, 0], 0.0075, -0.0168, -0.004, '#17191b', { seg: 12 });
    N.stoff('lack');
    N.zyl('z', [0, 0, 0], 0.0095, 0.042, 0.092, '#b3261e', { seg: 14, f: 0.003 });
    N.dreh('z', [0, 0, 0.1], [[0, -0.016], [0.011, -0.012], [0.0155, 0], [0.011, 0.011], [0, 0.0155]], '#b3261e', { seg: 16, weich: true }); // prettier-ignore
    // the rail: its lip is the line of the cut
    N.teil('schiene').stoff('metall');
    N.quader(-0.6, 0.6, 0.004, 0.18, 0, SN.schiene, '#b7bdc0', { f: 0.0008, k: 1 });
    N.quader(-0.6, 0.6, 0.074, 0.09, SN.schiene, 0.0098, '#c3c9cc', { f: 0.0008, k: 1 });
    N.stoff('matt');
    N.quader(-0.6, 0.6, -0.0004, 0.0052, 0.0002, SN.schiene + 0.0004, '#141617', { f: 0 });
    for (const y of [0.03, 0.142]) N.quader(-0.6, 0.6, y, y + 0.012, SN.schiene, SN.schiene + 0.0004, '#2f5f4f', { f: 0 }); // prettier-ignore
    // the square: its tongue lies on the board along the edge, towards him, its stock against the rail and out to his left
    N.teil('winkel').stoff('metall');
    N.quader(-0.036, 0, 0.004, 0.23, 0, 0.0018, '#c9ced1', { f: 0 });
    for (let i = 1; i < 22; i++) N.quader(-(i % 5 ? 0.006 : 0.012), -0.0004, i * 0.01 + 0.0004, i * 0.01 + 0.0012, 0.0018, 0.002, '#1d2022', { f: 0 }); // prettier-ignore
    N.stoff('lack');
    N.quader(-0.04, 0.12, -0.0015, 0.0215, 0, 0.0145, '#6b3f22', { f: 0.002, k: 1 });
    N.teil('streifen').stoff('matt');
    N.quader(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, '#b98d55', { f: 0 });
    const F = N.fertig(),
      n = k => Z.netz(F, k);
    Z.dazu(n('fest'));
    d.hebel = [1, -1].map(v => {
      const g = setz(gruppe(), v * SN.ende, SN.wo, zr + 0.02),
        q = gruppe();
      g.rotation.y = v < 0 ? PI : 0;
      q.add(n('hebel'));
      g.add(q);
      Z.dazu(g, v * SN.ende, SN.wo, zr + 0.02);
      if (v < 0) g.rotation.y = PI;
      return q;
    });
    d.schiene = Z.dazu(n('schiene'));
    Z.griff(d.schiene, {
      l: [0.27, 0.165, 0],
      r: [-0.27, 0.165, 0],
      kasten: [1.2, 0.03, 0.03],
      mitte: [0, 0.165, 0.0],
    });
    d.winkel = Z.dazu(n('winkel'));
    d.saege = handsaege(Z, za);
    Z.dazu(d.saege.g);
    // a strip falls only where more goes off than the blade is wide
    const R = FBRETT.roh(B);
    d.rest = SFOLGE.map(j => (j % 2 ? R.rl : R.rb) / 1000 - 0.0018);
    d.streifen = SFOLGE.map(() => Z.dazu(n('streifen')));
    // ---- the board and its pile ----
    const M = holz(Z, 'roh'),
      Q = (d.R = rohling(Z, M, { folge: SFOLGE }));
    d.brett = Z.dazu(Q.g);
    d.e = greifer(Z);
    Z.dazu(rollwagen(Z, 0.62, 1.2, 0.62), ...SN.wagen, 0);
    d.z = i => 0.6206 + (i + 0.5) * (h + 0.0006);
    const roh = stapel(Z, M, SN.n),
      fertig = stapel(Z, M, SN.n - 1, true);
    for (let i = 0; i < SN.n; i++) roh.setz(i, SN.wagen[0] + 0.01 * sin(i * 2.3), SN.wagen[1] - 0.28, d.z(i), 90 + 2 * sin(i * 3.7)); // prettier-ignore
    for (let i = 0; i < SN.n - 1; i++) fertig.setz(i, SN.wagen[0] + 0.004 * sin(i * 2), SN.wagen[1] + 0.28, d.z(i), 90 + 0.6 * sin(i * 2.9)); // prettier-ignore
    roh.zahl(SN.n);
    fertig.zahl(SN.n - 1);
    d.frei = () => (M.dispose(), Q.geo.dispose());
    const l = B.l / 2000,
      b = B.b / 2000;
    d.griff = SFOLGE.map((_, k) => {
      const az = -90 * (k + 1),
        [q, p] = k % 2 ? [b, l] : [l, b],
        an = (x, y) => lokal(az, x, y);
      return {
        nah: { l: an(0.09, q), r: an(-0.09, q), lokal: true },
        quer: { l: an(p, 0), r: an(-p, 0), lokal: true },
      };
    });
    // ---- the vacuum on the ground at his right, its hose and the cord along it ----
    Z.dazu(Z.netz(FMWERK.tisch(), 'sauger'), -0.52, -0.5, 0, 180);
    d.rohr = [-1.02, 0.118, 0.34];
    d.schlauch = leine(Z, 54, 12, '#33393c', (i, m) => (i < 3 || i > m - 3 ? 0.0185 : 0.0165 + 0.0007 * (i % 2)));
    d.kabel = leine(Z, 54, 6, '#141617', 0.0036);
    d.tief = FKABEL.kante([-0.66, 0.66, -0.3, 0.36, zt]);
    d.staub = Z.fahne({ n: 34, farbe: '#cda263', mass: [0.0035, 0.0022, 0.001], leben: 0.5, streu: 0.5, weit: 0.01 });
    Z.dazu(d.staub.G);
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      h = B.h / 1000,
      g = d.uhr[was] + t,
      { zr } = d,
      E = [1, 2, 3, 4].map(k => 11.5 + 8 * (k - 1)), // from here on the next side is his, after the fourth the pile
      nr = g < E[0] ? 0 : min(3, 1 + floor((g - E[0]) / 8)),
      masse = k => (k % 2 ? [B.b, B.l] : [B.l, B.b]).map(v => v / 1000), // towards him, along the cut
      // [switched on, down from … to, through from … to, up again, back at its place]
      zug = k => (k ? [5.2, 5.42, 5.64, 5.64, 7.25, 7.46, 8.15].map(v => E[k - 1] + v) : [5.9, 6.75, 7.1, 7.1, 9.9, 10.15, 11.2]); // prettier-ignore
    // ---- how far each side is sawn, where the saw is ----
    const saum = [0, 0, 0, 0];
    let sx = SN.ruht,
      auf = 1,
      rpm = 0,
      schnitt = 0;
    for (let k = 0; k < 4; k++) {
      const [an, t0, t1, von, bis, hoch, zur] = zug(k),
        p = masse(k)[1],
        x0 = -p / 2 - 0.105;
      if (g >= bis) saum[SFOLGE[k]] = 1;
      if (g < an || g > zur) continue;
      const w = sanft(lauf(g, von, bis)),
        x1 = mix(x0, -x0, w);
      sx = g < von ? mix(SN.ruht, x0, teil(g, an + 0.05, t0)) : g < hoch ? x1 : mix(-x0, SN.ruht, teil(g, hoch, zur));
      auf = 1 - teil(g, t0, t1) + teil(g, bis, hoch);
      rpm = teil(g, an, an + 0.5) * (1 - teil(g, bis + 0.1, bis + 1));
      if (g > von && g < bis) {
        saum[SFOLGE[k]] = clamp((x1 + 0.055 + p / 2) / p, 0, 1);
        schnitt = saum[SFOLGE[k]] > 0.01 && saum[SFOLGE[k]] < 0.99 ? 1 : 0;
      }
    }
    d.R.setz({ saum });
    // ---- the rail: laid on, pushed to the line ----
    const legt = teil(g, 0.15, 1.35),
      ran = 1 - teil(g, 1.8, 2.5);
    Z.hin(d.schiene, 0.02 * (1 - legt), SN.y + 0.007 * ran + 0.2 * (1 - legt), zr + 0.34 * (1 - legt), 0.9 * ran, 14 * (1 - legt)); // prettier-ignore
    // ---- the levers: one after the other he presses them down; from side to side he opens only the left one, that frees the board ----
    let zl = teil(g, 3.42, 3.76);
    for (const e of E) zl += (e < E[3] ? teil(g, e + 4.54, e + 4.84) : 0) - teil(g, e + 0.33, e + 0.65);
    const wh = [zl, teil(g, 2.76, 3.1)].map(v => 1.45 * (1 - v)),
      knauf = v => ((w = wh[v > 0 ? 0 : 1]) => [v * (SN.ende + 0.102 * sin(w)), SN.wo, zr + 0.02 + 0.102 * cos(w)])();
    d.hebel.forEach((q, i) => (q.rotation.z = -wh[i]));
    // ---- where he stands ----
    const T = nr && g < E[3] ? g - E[nr - 1] : g >= E[3] ? g - E[3] : -1, // the seconds of this side
      ende = g >= E[3];
    const zurueck = T < 0 ? 0 : teil(T, 1.0, 1.45) - (ende ? 0 : teil(T, 2.4, 2.95)),
      // (his weight goes towards the lever: −1 the right one … 1 the left one)
      neigt = T < 0 ? 2 * teil(g, 3.0, 3.42) - teil(g, 2.25, 2.74) - teil(g, 3.76, 4.3) : teil(T, 0.05, 0.36) - teil(T, 0.62, 1.05) + (ende ? 0 : teil(T, 4.2, 4.54) - teil(T, 4.86, 5.2)); // prettier-ignore
    const ich = { x: 0.16 * neigt, y: 0.66 + 0.24 * zurueck, az: 180, an: [0, SN.y, zr] };
    // ---- the board ----
    const liegt = k => [0, SN.y + 0.0009 + masse(k)[0] / 2, SN.tisch + SN.leiste + h / 2],
      azk = k => -90 * (k + 1);
    let P = [...liegt(nr), azk(nr), 0, 0],
      e = null,
      n = 0;
    if (T >= 0) {
      const k = ende ? 3 : nr - 1, // the side that is done
        frei2 = [0, 0.47, SN.tisch + SN.leiste + h / 2 + 0.075, azk(k), 0, 0],
        L = [...liegt(k), azk(k), 0, 0],
        halb = L.map((v, i) => (i === 1 ? 0.4 : v));
      P = zwischen(zwischen(L, halb, teil(T, 1.04, 1.42)), frei2, teil(T, 1.32, 1.62));
      if (!ende) {
        const dreh = teil(T, 1.55, 2.35),
          neu = [...liegt(nr), azk(nr), 0, 0];
        P[3] -= 90 * dreh;
        // (under the rail once more; with the square he sees that it is not yet quite right)
        const rest = 1 - teil(T, 3.55, 3.95);
        neu[1] += 0.0035 * rest;
        neu[3] += 0.8 * rest;
        // (down onto the battens first, then under it)
        P[2] = mix(P[2], neu[2], teil(T, 2.3, 2.58));
        P = zwischen(P, neu, teil(T, 2.52, 2.98));
        if (T > 0.98 && T < 3.0) [e, n] = T < 1.45 ? [d.griff[k].nah, 0] : dreh < 0.6 ? [d.griff[k].quer, 1] : T < 2.36 ? [d.griff[nr].quer, 0] : [d.griff[nr].nah, 1]; // prettier-ignore
      } else {
        // the last edge against the light, then onto the pile at his left
        const schau = teil(T, 1.7, 2.2) - teil(T, 2.9, 3.3),
          um = teil(T, 3.1, 4.3);
        Object.assign(ich, {
          x: ich.x + 0.6 * um,
          y: mix(ich.y, SN.wagen[1] + 0.28, um),
          az: 180 - 90 * teil(T, 3.05, 4.1),
        });
        const H = vorn(ich, 0.43, 1.12 + 0.1 * schau, azk(3) - 180);
        P = zwischen(P, H, teil(T, 1.45, 1.95));
        P[4] = -58 * schau;
        P = zwischen(P, [SN.wagen[0], SN.wagen[1] + 0.28, d.z(SN.n - 1), azk(3) - 90, 0, 0], teil(T, 4.15, 4.8));
        if (T > 0.98 && T < 4.9) [e, n] = T < 1.45 ? [d.griff[3].nah, 0] : [d.griff[3].quer, 1];
      }
    }
    Z.hin(d.brett, ...P);
    mit(d.e, d.brett);
    // ---- the square: beside the board, then against the rail and along the fresh edge ----
    const ruhe = [0.44, 0.13, SN.tisch, 24],
      hier = [masse(nr)[1] / 2, SN.y + 0.182, zr, 0];
    const wk = T >= 0 && !ende ? teil(T, 3.22, 3.56) - teil(T, 3.92, 4.2) : 0,
      W = ruhe.map((v, i) => mix(v, hier[i], wk));
    W[2] += 0.05 * sin(PI * wk);
    Z.hin(d.winkel, W[0], W[1], W[2], W[3]);
    // ---- the saw: first it stands on the table, then it goes along the rail ----
    const S = d.saege,
      hebt = teil(g, 4.35, 5.25),
      A = [mix(-0.47, sx, hebt), mix(0.13, SN.y, hebt), mix(SN.tisch, zr + SN.schiene, hebt) + 0.09 * sin(PI * hebt)],
      phi = SN.auf * auf;
    setz(S.g, ...A);
    S.K.rotation.z = phi * D2R;
    S.blatt.rotation.z = -34 * g * (rpm > 0 ? 1 : 0);
    const an = p => S.ort(...p, phi).map((v, i) => v + A[i]);
    FKABEL.bogen(d.schlauch.P, an(S.rohr), [-cos(phi * D2R) - 0.13 * sin(phi * D2R), 0.02, 0.13 * cos(phi * D2R) - sin(phi * D2R)], d.rohr, [0, -1, 0.15], 1.82, d.tief, 0.0175); // prettier-ignore
    FKABEL.neben(d.schlauch.P, d.kabel.P, an(S.kabel), 0.0205);
    d.schlauch.zieh();
    d.kabel.zieh();
    // ---- strips, dust ----
    for (const [k, o] of d.streifen.entries()) {
      const bis = zug(k)[4],
        w = d.rest[k];
      o.visible = w > 0.0006 && g > bis - 0.05;
      if (!o.visible) continue;
      const f = lauf(g, bis - 0.05, bis + 0.32) ** 2,
        p = masse(k)[1];
      o.scale.set(p, h, w);
      Z.hin(o, 0.01 * k, SN.y - 0.0009 - w / 2 - (0.045 + 0.011 * k) * f, mix(SN.tisch + SN.leiste + h / 2, SN.tisch + w / 2, f), 2.4 * k * f, 90 * f); // prettier-ignore
    }
    d.staub.stelle(g, [A[0] - 0.05, SN.y - 0.004, zr - h * 0.6], [-0.7, -0.12, 0.05], schnitt * 0.8);
    // ---- his hands ----
    const [rh, lh] = [an(S.rechts), an(S.links)],
      auflage = v => [v * 0.33, SN.y + 0.152 + 0.007 * ran, zr + SN.schiene + 0.003]; // flat on the rail
    if (g < 1.5) Object.assign(ich, { e: d.schiene, beugt: true, an: [0, SN.y, zr] });
    else if (e) Object.assign(ich, { e: d.e[n], pkt: e, beugt: !(ende && T > 3 && T < 4.2), an: P.slice(0, 3) });
    else if (g < E[0]) {
      hand(ich, 'l', g, [[0, 2.95, auflage(1)], [3.4, 3.78, knauf(1), KUGEL], [4.3, 10.3, lh, KUGEL], [11.0, 99, auflage(1)]]); // prettier-ignore
      hand(ich, 'r', g, [[0, 2.35, auflage(-1)], [2.74, 3.12, knauf(-1), KUGEL], [3.46, 3.76, auflage(-0.4)], [4.3, 99, rh, FAUST]]); // prettier-ignore
      ich.an = g < 2.3 ? [0, SN.y, zr] : g < 3.1 ? knauf(-1) : g < 3.8 ? knauf(1) : [A[0], SN.y, zr];
    } else if (T < 1.2) {
      const nah = P[1] + masse(nr - (ende ? 0 : 1))[0] / 2;
      hand(ich, 'l', T, [[0, 0.05, auflage(1)], [0.3, 0.67, knauf(1), KUGEL], [1.0, 9, [0.09, nah, zr + 0.01]]]); // prettier-ignore
      hand(ich, 'r', T, [[0, 0.17, rh, FAUST], [0.66, 9, [-0.09, nah, zr + 0.01]]]); // prettier-ignore
      ich.an = T > 0.1 && T < 0.6 ? knauf(1) : P.slice(0, 3);
    } else if (!ende) {
      const [q, p] = masse(nr),
        stock = [W[0] + 0.075, W[1] + 0.028, W[2] + 0.017];
      hand(ich, 'l', T, [[0, 3.0, [0.09, P[1] + q / 2 - 0.02, zr + 0.005]], [3.2, 4.22, stock], [4.5, 4.86, knauf(1), KUGEL], [5.18, 7.44, lh, KUGEL], [7.92, 9, auflage(1)]]); // prettier-ignore
      hand(ich, 'r', T, [[0, 4.84, [-p / 2 + 0.05, P[1] + min(q / 2 - 0.045, 0.08), zr + 0.004]], [5.18, 9, rh, FAUST]]); // prettier-ignore
      ich.an = T < 4.1 ? [W[0], W[1], zr] : T < 4.85 ? knauf(1) : [A[0], SN.y, zr];
    } else {
      ich.az = 90;
      const z = P[2] + h / 2 + 0.003;
      ich.l = [P[0] - 0.05, P[1] - 0.1, z];
      ich.r = [P[0] - 0.05, P[1] + 0.1, z];
      ich.lh = mitAz(links(FLACH), 90);
      ich.rh = mitAz(FLACH, 90);
      ich.an = P.slice(0, 3);
    }
    return { leute: [ich, null], ton: { rpm: 5200 * rpm, last: schnitt * 0.5, v: 0, schneiden: 4, sauger: rpm > 0.1 } };
  },
  blick(Z, was, u, t) {
    if (was === 'schiene') return [[-0.95, -1.6, 1.8], [0.0, 0.16, 1.02], 46, 'drueben'];
    if (was === 'schnitt') return [[0.66, -1.2, 1.5], [-0.02, 0.0, 1.05], 46, 'blatt'];
    if (was === 'fertig') return t < 2.95 ? [[-0.9, -1.45, 1.8], [0.05, 0.3, 1.08], 46, 'drueben'] : [[2.6, -0.55, 1.95], [0.72, 0.95, 0.96], 48, 'wagen']; // prettier-ignore
    if (t < 5.1) return was === 'seite3' ? [[0.98, -1.1, 1.8], [0.1, 0.16, 1.09], 47, 'winkel'] : [[-1.0, -1.62, 1.92], [0.03, 0.24, 1.07], 46, 'drueben']; // prettier-ignore
    return [[0.7, -1.24, 1.54], [0.0, 0.02, 1.06], 46, 'blatt'];
  },
  sperr: [[-0.76, 0.76, -0.3, 0.36], [0.99, 1.61, 0.35, 1.55], [-1.24, -0.84, 0.13, 0.57]], // prettier-ignore
});
// ---------------------------------------------------------------- at the joiner's ----------------------------------------------------------------
// At home the two load the blanks; there he lays them on one behind the other and the other one takes them off; home again with smooth boards. (Between the places the film cuts)
const LO = {
    je: 3, // seconds from board to board
    v: 0.2,
    c0: 0.8, // the belt takes hold of the first
    vorn: [-0.82, 1.36], // the trolley before the machine, the one behind it
    hinten: [-0.84, -1.22],
    stapel: 0.42, // at home: two piles side by side on the table …
    tisch: -0.34,
    wagen: [0, 1.28], // … and on the trolley
  },
  RUND = [0, 0.35, 0.7, 0.6, 1.6, 1.5, 2.1, 2.2, 3.1]; // one board from pile to pile: held, lifted from … to, turned from … to, laid down from … to, back from … to
// many boards that look alike, each where it is said: [x, y, z, az, kx, ky]; roh: as they come from the band saw, else sanded
function bretter(Z, M, n, roh) {
  const { B } = Z,
    R = FBRETT.roh(B),
    geo = FSTOFF.geo(FFORM.netz(Object.assign({}, B, { rille: false, unten: 'gerade', kante: 'gerade' }))),
    L = [[geo.translate(0, -B.h / 2000, 0).scale(R.l / B.l, roh ? R.h / B.h : 1, R.b / B.b), M]];
  if (roh)
    riefen(Z, 6).traverse(
      m => m.isMesh && L.push([m.geometry.clone().translate(0, R.h / 2000 + 0.0003, 0), m.material])
    );
  const V = GGFKIT.viele(L, n),
    p = v3(),
    q = new THREE.Quaternion();
  Z.dazu(V.G);
  return {
    zahl: V.zahl,
    setz: (i, [x, y, z, az = 0, kx = 0, ky = 0]) => V.setz(i, ort(x, y, z, p), q.setFromEuler(_e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ'))), // prettier-ignore
  };
}
GGFSTAT.zeichne('lohn', {
  bau(Z) {
    const { d, B } = Z,
      R = FBRETT.roh(B),
      da = new Set(Z.G.children);
    // ---- there ----
    breitschleifer(Z, 'gruen');
    for (const [x, y] of [LO.vorn, LO.hinten]) Z.dazu(rollwagen(Z, 0.6, 0.66, 0.62), x, y, 0);
    d.dort = Z.G.children.filter(q => !da.has(q));
    // ---- at home ----
    d.heim = [
      Z.dazu(Z.tisch({ w: 1.5, d: 0.66, h: 0.8, matte: false }), 0, LO.tisch, 0),
      (d.wagen = Z.dazu(rollwagen(Z, 1.3, 0.6, 0.62, true), ...LO.wagen, 0)),
    ];
    const M = holz(Z, 'roh'),
      H = wie(M);
    H.color.setRGB(1, 1, 1);
    d.frei = () => (M.dispose(), H.dispose());
    d.roh = bretter(Z, M, 22, true);
    d.glatt = bretter(Z, H, 16, false);
    d.hr = R.h / 1000 + 0.0006;
    d.hg = B.h / 1000 + 0.0006;
    // each of the two has two frames to take hold of
    d.e = [greifer(Z), greifer(Z)];
    const l = B.l / 2000;
    d.enden = { l: lokal(0, l, 0), r: lokal(0, -l, 0), lokal: true };
    d.griff = [
      [90, 0],
      [270, 0],
    ].map(([a, k]) => [l - 0.09, 0.09].map(v => seiten(B, a, k, -v)));
  },
  bild(Z, was, u, t) {
    const { d, B } = Z,
      l = FBRETT.roh(B).l / 1000,
      heim = was === 'laden' || was === 'zurueck',
      W = [null, null],
      h = d.hr - 0.0006;
    let nr = 0, // raw ones so far
      ng = 0;
    const roh = P => d.roh.setz(nr++, P),
      glatt = P => d.glatt.setz(ng++, P),
      // the board he holds: P, by this hold, in this frame of his
      haelt = (i, w, P, pkt, n, geht) => {
        const e = d.e[i][n];
        Z.hin(e, ...P);
        Object.assign(w, { e, pkt, beugt: !geht, an: P.slice(0, 3) });
      };
    bandlauf(d, LO.v * (30 + t), 30 + t);
    const last = !heim;
    if (was === 'laden') {
      // from the table onto the trolley: each of them turns outwards with his, one a little after the other
      setz(d.wagen, ...LO.wagen, 0);
      const zt = i => 0.8003 + (i + 0.5) * d.hr,
        zw = i => 0.6206 + (i + 0.5) * d.hr;
      for (const [i, v] of [-1, 1].entries()) {
        const xs = v * LO.stapel,
          xw = v * 0.31,
          t0 = i ? [0.9, 4.3] : [0, 3.4]; // when he takes hold of his first and his second one
        for (let k = 0; k < 2; k++) roh([xs, LO.tisch + 0.004 * k, zt(k), 1.5 * sin(k * 3 + i), 0, 0]);
        for (let k = 0; k < 2; k++) roh([xw, LO.wagen[1] + 0.004 * k, zw(k), 1.2 * sin(k * 2 + i), 0, 0]);
        // (he looks to −y at the table, to +y at the trolley)
        const stand = τ => {
          const k = teil(τ, RUND[3], RUND[4]) - teil(τ, RUND[7], RUND[8]),
            zur = τ > 2.15;
          return {
            x: mix(xs, xw, k),
            y: mix(0.34, 0.66, k),
            az: zur ? 180 - 180 * v * -1 * -1 * k : 180 - 180 * v * k,
          };
        };
        const n = t < t0[1] - 0.25 ? 0 : 1,
          τ = t - t0[n],
          w = τ < -0.02 && !n ? { x: xs, y: 0.34, az: 180 } : stand(τ);
        w.an = [xs, LO.tisch, 1];
        for (const j of [0, 1]) {
          // his board j: still on the table, in his hands, on the trolley
          const s = t - t0[j],
            A = [xs, LO.tisch, zt(3 - j), 0, 0, 0],
            E = [xw, LO.wagen[1], zw(2 + j), v > 0 ? -180 : 180, 0, 0];
          let P = s < RUND[1] ? A : E;
          if (s >= RUND[1] && s < RUND[6]) {
            const o = stand(s),
              H = vorn(o, 0.42, 1.08, -180);
            P = zwischen(zwischen([A[0], A[1], A[2] + 0.2 * teil(s, RUND[1], RUND[2]), 0, 0, 0], H, teil(s, RUND[3] - 0.05, RUND[3] + 0.45)), E, teil(s, RUND[5], RUND[6])); // prettier-ignore
          }
          roh(P);
          if (j === n && τ > -0.02 && τ < 2.15) haelt(i, w, P, d.enden, n, τ > 0.65 && τ < 1.55);
        }
        if (!w.e) w.an = [w.x + 0.5 * sin(w.az * D2R), w.y + 0.5 * cos(w.az * D2R), 0.85];
        W[i] = w;
      }
    } else if (!heim) {
      // ---- there: a stream of boards, one after the other ----
      const g = t + (was === 'abnehmen' ? 8 : 0),
        N = 6, // that stand on the trolley or are on their way
        zv = i => 0.6206 + (i + 0.5) * d.hr,
        zh = i => 0.6206 + (i + 0.5) * d.hr,
        c = j => LO.c0 + j * LO.je,
        f = j => c(j) + (0.99 + l) / LO.v,
        yv = BR.ein + l + 0.19;
      // the joiner before the machine
      {
        const j = max(0, Math.ceil((g - LO.c0 - 1.12) / LO.je)), // the one he is at
          s = g - c(j),
          k = teil(s, -1.36, -0.6) - (s > 0 ? teil(s, 0.45, 1.12) : 0),
          w = { x: mix(-0.13, BR.x, k), y: mix(1.38, yv, k), az: mix(270, 180, k) },
          q = j < N ? 1 : 0;
        w.an = k > 0.5 ? [BR.x, 0.6, BR.z] : [LO.vorn[0], LO.vorn[1], 0.8];
        W[1] = w;
        for (let i = 0; i < N; i++) {
          const τ = g - c(i),
            y = BR.ein + l / 2 + 0.05 * (1 - teil(τ, -0.35, 0)) - LO.v * max(0, τ);
          if (y < 0) continue; // (from under the belt on it is one of the others)
          let P = [LO.vorn[0], LO.vorn[1], zv(N - 1 - i), 180, 0, 0];
          if (τ > -1.6) {
            const o = { x: w.x, y: w.y, az: w.az },
              E = [BR.x, y, BR.z + h / 2, 90, 0, 0];
            P[2] += 0.2 * teil(τ, -1.55, -1.22);
            if (i === j || τ > 0.4) P = zwischen(zwischen(P, vorn(o, 0.43, 1.08, -90), i === j && τ < 0.4 ? teil(τ, -1.38, -0.95) : 1), E, teil(τ, -0.8, -0.3)); // prettier-ignore
          }
          roh(P);
          if (i === j && q && τ > -1.95 && τ < 0.4)
            haelt(1, w, P, d.griff[0][τ < -0.78 ? 1 : 0], τ < -0.78 ? 0 : 1, false);
        }
        roh([LO.vorn[0], LO.vorn[1], 0.216 + h / 2, 1, 0, 0]);
        roh([LO.vorn[0], LO.vorn[1], 0.217 + 1.5 * h, -1, 0, 0]);
      }
      // the other one behind it
      {
        const j = max(0, Math.ceil((g - f(0) - 2.15) / LO.je)),
          s = g - f(j),
          k = teil(s, 0.25, 1.05) - teil(s, 1.52, 2.15),
          w = { x: mix(BR.x, -0.12, k), y: mix(-1.2, LO.hinten[1], k), az: 360 - 90 * k };
        w.an = [BR.x, -0.6, BR.z];
        W[0] = w;
        for (let i = 0; i < 2; i++) glatt([LO.hinten[0], LO.hinten[1] + 0.003 * i, zh(i), 0.8 * i, 0, 0]);
        for (let i = 0; i < N; i++) {
          const τ = g - f(i),
            y = BR.ein + l / 2 - LO.v * clamp(g - c(i), 0, (0.99 + l) / LO.v);
          if (y >= 0) continue;
          let P = [BR.x, y, BR.z + h / 2, 90, 0, 0];
          if (τ > 0) {
            const H = vorn(w, 0.43, 1.06, 90 - 360);
            P = i === j ? zwischen(zwischen(P, H, teil(τ, 0, 0.45)), [LO.hinten[0], LO.hinten[1], zh(2 + i), 0, 0, 0], teil(τ, 1.0, 1.5)) : [LO.hinten[0], LO.hinten[1], zh(2 + i), 0, 0, 0]; // prettier-ignore
          }
          glatt(P);
          if (i === j && τ > -1.0 && τ < 1.52)
            haelt(0, w, P, d.griff[1][τ < 0.3 ? 0 : 1], τ < 0.3 ? 0 : 1, τ > 0.35 && τ < 0.95);
        }
      }
    } else {
      // ---- home again: the trolley rolls in, one of them holds a board against the light ----
      const x = LO.wagen[0] + 1.15 * (1 - sanft(lauf(t, 0, 2.3))),
        z = i => 0.6206 + (i + 0.5) * d.hg;
      setz(d.wagen, x, LO.wagen[1], 0);
      for (const v of [-1, 1])
        for (let i = 0; i < (v < 0 ? 3 : 4); i++) glatt([x + v * 0.31, LO.wagen[1] + 0.003 * i, z(i), 0.8 * sin(i * 2 + v), 0, 0]); // prettier-ignore
      // who pushes: his hands at the bar, then he comes round to look, too
      const k = teil(t, 2.9, 4.1),
        A = { x: mix(x + 1.08, 0.72, k), y: mix(LO.wagen[1], 0.52, k), az: 270 + 8 * k, an: [-0.3, 0.9, 1.2] };
      if (t < 2.75) {
        const p = v => [x + 0.7, LO.wagen[1] + v * 0.17, 0.972],
          st = Object.assign({}, STANGE, { r: 0.0135 });
        Object.assign(A, { l: p(-1), r: p(1), lh: mitAz(links(st), 270), rh: mitAz(st, 270), an: [x - 0.6, LO.wagen[1], 0.7] }); // prettier-ignore
      }
      W[0] = A;
      const um = teil(t, 4.75, 5.7),
        C = { x: mix(-0.31, -LO.stapel, um), y: mix(0.66, 0.34, um), az: 360 - 180 * um };
      const oben = [x - 0.31, LO.wagen[1], z(3), 180, 0, 0],
        schau = teil(t, 3.3, 3.8) - teil(t, 4.6, 5.0);
      let P = oben;
      if (t > 2.9) {
        const H = vorn(C, 0.42, 1.1 + 0.12 * schau, -180);
        H[4] = -55 * schau + 9 * sin((t - 3.3) * 2.4) * schau;
        P = zwischen(zwischen(oben, H, teil(t, 2.95, 3.4)), [-LO.stapel, LO.tisch, 0.8003 + d.hg / 2, 0, 0, 0], teil(t, 5.6, 6.2)); // prettier-ignore
      }
      glatt(P);
      C.an = P.slice(0, 3);
      if (t > 2.45 && t < 6.25) haelt(1, C, P, d.enden, 0, t > 4.7 && t < 5.6);
      W[1] = C;
    }
    // (at a cut he is simply there: nobody comes gliding from where he was at the other place)
    if (was !== 'laden' && was !== 'abnehmen' && t < 0.015) W[1] = null;
    d.roh.zahl(nr);
    d.glatt.zahl(ng);
    for (const o of d.dort) o.visible = !heim && (o !== d.stoss || o.visible);
    for (const o of d.heim) o.visible = heim;
    return { leute: W, ton: { rpm: last ? 1500 : 0, last: last ? 0.35 : 0, v: 0, sauger: last } };
  },
  blick(Z, was, u, t) {
    if (was === 'laden') return [[-1.5, -1.6, 2.15], [0.04, 0.46, 0.88], 50, 'heim'];
    if (was === 'auflegen') return t < 4.4 ? [[-2.5, 1.0, 1.9], [-0.25, 0.95, 0.96], 48, 'tischler'] : BLICKE.seite;
    if (was === 'abnehmen') return t < 5.6 ? [[-2.5, -0.62, 1.9], [-0.3, -1.0, 0.95], 48, 'hinten'] : BLICKE.seite;
    return t < 2.75 ? [[-1.75, -1.35, 1.95], [0.1, 0.72, 0.98], 50, 'zurueck'] : [[-1.85, 1.95, 1.8], [-0.12, 0.62, 1.02], 48, 'licht']; // prettier-ignore
  },
  sperr: [],
});
