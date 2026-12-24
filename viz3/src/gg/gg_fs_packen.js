// V39: the last board of the day is checked and packed (scenes `pruefen` and `packen` of fert/fert_st_packen.js) – see gg/gg_fertigung_station.js
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
const { teil, mix, clamp } = GGFKIT,
  { sin, cos, max, floor, atan2, PI } = Math,
  D2R = PI / 180,
  TW = 1.8, // the packing table
  TD = 0.8,
  ZT = 0.9045, // on its mat
  VORN = TD / 2 + 0.27; // there one stands
const gruppe = () => new THREE.Group();
// the packing table with its shelf and light (turned over so that its roll of paper hangs at his right), or a plain one on trestles
function tisch(Z, schlicht) {
  if (!schlicht)
    return Z.dazu(Z.masch(S => S.spiegel(() => MODMOEBEL.packtisch(S, { l: 180 }, { w: TW, d: TD, h: 1.95 })), q => !/^(Brett und Kartons|Kleinzeug)$/.test(q.name))); // prettier-ignore
  const N = Z.neu();
  N.teil('fest').stoff('matt');
  N.quader(-TW / 2, TW / 2, -TD / 2, TD / 2, 0.862, 0.9, '#c39a68', { f: 0.004 });
  for (const x of [-0.62, 0.62]) {
    N.quader(x - 0.03, x + 0.03, -0.36, 0.36, 0.8, 0.862, '#a9824f', { f: 0.003 });
    for (const y of [-0.32, 0.32]) N.quader(x - 0.03, x + 0.03, y - 0.025, y + 0.025, 0, 0.8, '#a9824f', { f: 0.003 });
    N.quader(x - 0.02, x + 0.02, -0.3, 0.3, 0.22, 0.27, '#a9824f', { f: 0.002 });
  }
  N.quader(-0.6, 0.38, -0.16, 0.35, 0.9, 0.9045, '#33463f', { f: 0.001 });
  return Z.dazu(Z.netz(N.fertig()));
}
const _v = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion();
// a point of the thing o, a way seen from it, in the frame of the scene
const ortVon = (Z, o, x, y, z) => {
  o.updateWorldMatrix(true, false);
  Z.G.worldToLocal(_v.set(x, z, -y).applyMatrix4(o.matrixWorld));
  return [_v.x, -_v.z, _v.y];
};
const wegVon = (Z, o, x, y, z) => {
  o.updateWorldMatrix(true, false);
  _v.set(x, z, -y).transformDirection(o.matrixWorld).transformDirection(_m.copy(Z.G.matrixWorld).invert());
  return [_v.x, -_v.z, _v.y];
};
// a palm against a wall at his left (1) or right (-1): the finger tips a little off it
const flanke = (s, tief = -0.2) => ({ art: 'flach', n: [-s, -0.16, 0], f: [0.16 * s, -1, tief] });
// where his hands take hold of a thing l × b × h: at its front edge or its ends (the box behind it is thought deep
// enough that they take it for a plate, and a little lower: the fingers lie under it, not in it)
const fass = (Z, o, [l, b, h], g) => {
  const t = max(b, 0.244);
  return Z.griff(o, Object.assign({ kasten: [l, t, h], mitte: [0, (b - t) / 2, -0.011] }, g));
};
// ---------------------------------------------------------------- checking ----------------------------------------------------------------
const LL = 0.42; // the rule
GGFSTAT.zeichne('pruefen', {
  bau(Z) {
    const { B, d } = Z,
      lehre = Z.wege.kontrolle === 'lehre',
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      N = Z.neu();
    tisch(Z, true);
    // where the board lies: beside the gauge first, behind it at last
    Object.assign(d, { lehre, l, b, h, y0: 0.08, x0: lehre ? -0.09 - l / 2 : 0, xg: 0.02 });
    d.x1 = lehre ? d.xg + 0.07 + l / 2 : 0;
    d.brett = Z.dazu(Z.brett('oel'));
    fass(Z, d.brett, [l, b, h], { l: [l / 2, 0.02, 0], r: [-l / 2, 0.02, 0] });
    // a steel rule with a bevelled edge, longer than the board is broad
    N.teil('lineal').stoff('metall');
    N.platte('x', [[-0.0015, 0], [0.0015, 0], [0.006, 0.012], [0.006, 0.036], [-0.006, 0.036], [-0.006, 0.012]], -LL / 2, LL / 2, '#c3c9cc'); // prettier-ignore
    N.stoff('matt');
    for (const s of [-1, 1]) N.quader(-LL / 2 + 0.05, LL / 2 - 0.05, s > 0 ? 0.006 : -0.008, s > 0 ? 0.008 : -0.006, 0.015, 0.032, '#2b2f32', { f: 0 }); // prettier-ignore
    // a caliper: beam with its scale, the jaw that stands, the jaw that slides with its thumb wheel
    N.teil('schieber').stoff('metall');
    N.quader(-0.05, 0.17, -0.008, 0.008, -0.002, 0.002, '#b9c0c4', { f: 0 });
    N.platte('z', [[-0.05, 0.03], [-0.03, 0.008], [-0.026, -0.008], [-0.026, -0.05], [-0.034, -0.064], [-0.05, -0.05]], -0.0021, 0.0021, '#aab1b5'); // prettier-ignore
    N.stoff('matt');
    for (let i = 0; i < 15; i++) N.quader(i * 0.01, i * 0.01 + 0.0008, -0.0075, i % 5 ? -0.003 : 0.001, 0.0021, 0.0037, '#23272a', { f: 0 }); // prettier-ignore
    N.teil('backe').stoff('metall');
    N.quader(-0.002, 0.058, -0.014, 0.013, -0.0045, 0.0045, '#9aa1a6', { f: 0 });
    N.platte('z', [[0.02, 0.013], [0, 0.026], [0, -0.05], [0.008, -0.064], [0.026, -0.04], [0.03, -0.012]], -0.0023, 0.0023, '#aab1b5'); // prettier-ignore
    N.zyl('z', [0.036, -0.016, 0], 0.0085, -0.005, 0.005, '#5b6165', { seg: 12 });
    const F = N.fertig(),
      { q4, ort } = GGFKIT;
    d.lineal = Z.dazu(Z.netz(F, 'lineal'));
    d.schieber = Z.dazu(Z.netz(F, 'schieber'));
    d.schieber.add((d.backe = Z.netz(F, 'backe')));
    // lying on the table; over the edge of a board that stands: its beam level towards him, the jaws down
    d.liegt = q4(ort(-0.94, 0.34, 0), ort(0, 0, 1), ort(-0.34, -0.94, 0).negate());
    d.misst = q4(ort(0, 1, 0), ort(1, 0, 0), ort(0, 0, -1));
    if (lehre) {
      // the gauge: two rails, over them a bridge just as high as the board may be; a lamp that lies low
      const Q = Z.neu(),
        t = b / 2 + 0.022;
      Q.teil('fest').stoff('matt');
      for (const s of [-1, 1]) Q.quader(d.xg - 0.035, d.xg + 0.035, d.y0 + s * t - 0.02, d.y0 + s * t + 0.02, 0, h + 0.0008, '#b98f5e', { f: 0.002, k: true }); // prettier-ignore
      Q.stoff('lack');
      Q.quader(d.xg - 0.03, d.xg + 0.03, d.y0 - t - 0.02, d.y0 + t + 0.02, h + 0.0008, h + 0.027, '#b3261e', { f: 0.003, k: true }); // prettier-ignore
      Q.quader(-0.895, -0.875, -0.32, 0.32, 0, 0.07, '#2b2f32', { f: 0.002, k: true });
      Q.stoff('licht');
      Q.quader(-0.875, -0.872, -0.3, 0.3, 0.035, 0.055, '#ffffff', { f: 0 });
      Z.dazu(Z.netz(Q.fertig()), 0, 0, ZT);
    }
    this.sperr = [[-TW / 2, TW / 2, -TD / 2, TD / 2]];
  },
  bild(Z, was, u) {
    const { d } = Z,
      { l, b, h, lehre, y0, x0, x1, xg } = d,
      ich = { x: x0, y: VORN, az: 180, an: [x0, y0, ZT + h] },
      stufe = ['lineal', 'dicke', 'kante'].indexOf(was);
    let bx = stufe > 1 || (stufe === 1 && !lehre) ? x1 : x0,
      steht = 0, // how far the board stands on its front edge (0 … 1)
      by = y0,
      bz = ZT + h / 2;
    // the rule lies at the back, the caliper at his right
    let rl = [x0 - 0.02, -0.18, ZT + 0.0065, -90];
    const LS = [-0.44, 0.22, ZT + 0.0045];
    d.schieber.visible = !lehre;
    Z.hin(d.schieber, ...LS);
    d.schieber.quaternion.copy(d.liegt);
    d.backe.position.x = -0.026 + 0.004;
    if (was === 'lineal') {
      const ab = teil(u, 0.01, 0.14);
      if (ab < 1) {
        // the board is laid down first
        bx = mix(x0 + 0.3, x0, ab);
        by = mix(0.36, y0, ab);
        bz = mix(ZT + 0.24, ZT + h / 2, ab);
        Object.assign(ich, { e: d.brett, x: mix(x0 + 0.24, x0, ab), an: [bx, by, bz] });
      } else {
        // the rule stands on it three times across, once from corner to corner, and goes back
        const O = [[-0.3 * l, y0, 90], [0, y0, 90], [0.3 * l, y0, 90], [0, y0, 128]], // prettier-ignore
          k = clamp((u - 0.2) / 0.7, 0, 0.99999) * 4,
          i = floor(k),
          f = k - i,
          auf = ZT + h + 0.0006,
          weg = teil(u, 0.9, 0.99),
          P = i ? O[i - 1] : [0, -0.18, 0],
          g = teil(f, 0, 0.42),
          hoch = 0.055 * sin(PI * g);
        rl = [x0 + mix(P[0], O[i][0], g), mix(P[1], O[i][1], g), i ? auf + hoch : mix(ZT + 0.0065, auf, g) + hoch, mix(P[2], O[i][2], g)]; // prettier-ignore
        let kipp = i ? 0 : -90 * (1 - teil(f, 0.05, 0.3));
        if (weg > 0) {
          rl = [
            x0 - 0.02 * weg,
            mix(y0, -0.18, weg),
            mix(auf, ZT + 0.0065, weg) + 0.07 * sin(PI * weg),
            mix(128, 0, weg),
          ];
          kipp = -90 * teil(weg, 0.6, 1);
        }
        d.linealK = kipp;
        Z.hin(d.lineal, rl[0], rl[1], rl[2], rl[3], kipp);
        ich.x = x0 + 0.03 + (rl[0] - x0) * 0.4;
        // (he stands off a little: to look along under it he has to bend down)
        ich.y = VORN + 0.13 * teil(u, 0.2, 0.3) * (1 - teil(u, 0.88, 0.98));
        ich.r = ortVon(Z, d.lineal, rl[3] > 45 ? -0.05 : 0.02, 0, 0.036);
        const q = rl[3] > 45 ? wegVon(Z, d.lineal, 0, 1, 0) : [0.5, -0.6, 0];
        ich.rh = { art: 'kante', f: [0.1, -0.7, -1], n: q[0] < 0 ? q.map(v => -v) : q };
        ich.l = [x0 + l / 2 + 0.01, y0 + 0.04, ZT + h * 0.6];
        ich.lh = flanke(1, -0.35);
        ich.an = [rl[0], rl[1], auf];
        rl = null;
      }
    } else if (was === 'dicke' && lehre) {
      // through the gauge: his right hand pushes, the left one holds the bridge; the last bit is pulled out at the other side
      const xa = xg - 0.075 + l / 2,
        k1 = teil(u, 0.14, 0.6),
        k2 = teil(u, 0.72, 0.92);
      bx = mix(mix(x0, xa, k1), x1, k2);
      ich.x = mix(x0 + 0.022, 0.16, teil(u, 0.1, 0.66));
      ich.an = [xg, y0, ZT + h];
      const griffR = [bx - l / 2 - 0.008, y0 + 0.02, ZT + h * 0.55],
        steg = s => [xg, y0 + b / 2 + 0.005 * s, ZT + h + 0.029];
      if (u < 0.64) {
        ich.r = griffR;
        ich.rh = flanke(-1, -0.3);
        ich.l = steg(1);
        ich.lh = { art: 'rund', r: 0.02, f: [0.05, -1, -0.5], n: [0, 0, -1] };
      } else {
        ich.r = u < 0.95 ? steg(1) : null;
        ich.rh = { art: 'rund', r: 0.02, f: [0.05, -1, -0.5], n: [0, 0, -1] };
        ich.l = [bx + l / 2 + 0.008, y0 + 0.03, ZT + h * 0.6 + 0.008];
        ich.lh = { art: 'kante', f: [-1, -0.6, -0.1], n: [0, 0, -1] };
      }
    } else if (was === 'dicke') {
      // it stands on its long edge, the caliper goes over the upper one at three places
      steht = teil(u, 0.02, 0.16) - teil(u, 0.88, 0.99);
      const k = clamp((u - 0.25) / 0.56, 0, 0.99999) * 3,
        i = floor(k),
        f = k - i,
        O = [-0.36 * l, -0.02 * l, 0.22 * l],
        her = teil(u, 0.19, 0.27),
        hin = teil(u, 0.8, 0.88),
        ab = u < 0.25 ? 0 : teil(f, 0.24, 0.42) - teil(f, 0.84, 1),
        zu = u < 0.25 ? 0 : teil(f, 0.4, 0.52) - teil(f, 0.76, 0.86),
        x = i ? mix(O[i - 1], O[i], teil(f, 0, 0.26)) : O[0],
        q = her * (1 - hin),
        yb = y0 + b / 2 - h / 2; // (there it stands)
      Z.hin(d.schieber, mix(LS[0], x, q), mix(LS[1], yb - h / 2 + 0.026, q), mix(LS[2], ZT + b + 0.0125 + 0.075 * (1 - ab), q) + 0.1 * sin(PI * q) * (q < 1 ? 1 : 0)); // prettier-ignore
      d.schieber.quaternion.slerpQuaternions(d.liegt, d.misst, q);
      d.backe.position.x = mix(-0.022, -0.026 + h + 0.014 * (1 - zu), teil(q, 0.3, 0.9));
      ich.an = q > 0.5 ? [x, yb, ZT + b] : [0, y0, ZT + b / 2];
      ich.x = mix(x0 + 0.022, -0.04, teil(u, 0, 0.08));
      if (u < 0.17 || u > 0.895) {
        ich.e = d.brett;
        if (u > 0.17) ich.an = [0, y0, ZT + h];
      } else {
        ich.l = [0.4 * l, yb - 0.01, ZT + b + 0.004];
        ich.lh = { art: 'kante', f: [-0.1, -0.62, -1], n: [0, 1, -0.62] };
        ich.r = ortVon(Z, d.schieber, d.backe.position.x + 0.045, 0.002, 0);
        ich.rh =
          q < 0.5
            ? { art: 'greif', r: 0.008, oben: true }
            : { art: 'greif', r: 0.009, f: [0.75, -0.55, -0.35], n: [0.3, 0.1, -1] };
      }
    } else {
      // the palm over the face; then it stands on edge and thumb and fingers run along the upper one, there and back
      steht = teil(u, 0.42, 0.53) - teil(u, 0.87, 0.98);
      const yb = y0 + b / 2 - h / 2;
      ich.x = mix(lehre ? 0.16 : -0.04, x1 - 0.03, teil(u, 0, 0.1));
      ich.an = [x1, y0, ZT + h];
      if (u < 0.4) {
        const w = u / 0.4,
          x = -l * 0.31 * cos(w * PI * 3),
          y = y0 + mix(-b * 0.3, b * 0.26, w);
        ich.r = [x1 + x, y, ZT + h + 0.005];
        ich.rh = { art: 'flach', f: [0.35, -1, 0] };
        ich.l = [x1 + l / 2 + 0.01, y0 + b * 0.3, ZT + h * 0.6];
        ich.lh = flanke(1, -0.35);
        ich.an = [x1 + x, y, ZT + h];
      } else if (u < 0.545 || u > 0.88) ich.e = d.brett;
      else {
        const g = teil(u, 0.55, 0.7) - teil(u, 0.71, 0.86),
          x = mix(-0.42 * l, 0.2 * l, g);
        ich.l = [x1 + 0.42 * l, yb - 0.01, ZT + b + 0.004];
        ich.lh = { art: 'kante', f: [-0.1, -0.62, -1], n: [0, 1, -0.62] };
        ich.r = [x1 + x, yb - 0.01, ZT + b + 0.003];
        ich.rh = { art: 'kante', f: [0.2, -0.62, -1], n: [0.1, 1, -0.6] };
        ich.an = [x1 + x, yb, ZT + b];
      }
    }
    if (steht) {
      // (its front edge stays where it is; the face that was above looks at him)
      const w = 90 * steht,
        c = cos(w * D2R),
        s = sin(w * D2R);
      by = y0 + b / 2 - (b / 2) * c - (h / 2) * s;
      bz = ZT + (b / 2) * s + (h / 2) * c;
      Z.hin(d.brett, bx, by, bz, 0, -w);
    } else Z.hin(d.brett, bx, by, bz, 0);
    if (rl) Z.hin(d.lineal, rl[0], rl[1], rl[2], 0, -90);
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    const { d } = Z,
      x = d.x0;
    if (was === 'lineal') return u < 0.2 ? [[x - 1.3, -0.95, 1.65], [x + 0.08, 0.25, 1.02], 42, 'an'] : [[x - 0.85, -0.72, 1.2], [x + 0.02, 0.16, 1.02], 42, 'nah']; // prettier-ignore
    if (was === 'dicke') return d.lehre ? [[0.35, -1.3, 1.55], [0.0, 0.2, 1.0], 44, 'lehre'] : [[-1.05, -0.35, 1.5], [0.0, 0.2, 1.1], 40, 'dicke']; // prettier-ignore
    return [[d.x1 - 1.1, -1.05, 1.6], [d.x1 + 0.02, 0.22, 1.06], 42, 'kante'];
  },
});
// ---------------------------------------------------------------- packing ----------------------------------------------------------------
const PAPPE = '#b58a5a',
  INNEN = '#a67d50',
  PAPIER = '#c9a877',
  LAGE = 0.002, // paper, tape and labels lie so far over what is under them: nearer they flicker from afar
  WAND = 0.004,
  N_ST = 12; // a flap of paper bends in so many strips
// A carton of four walls with four flaps above and four below, flat as it comes (phi 0) or square (90). Its zero: the middle of its floor; the walls turn about their edges.
// Flaps: degrees from shut (0) over upright (90) to laid outwards (120)
function kartonBau(Z, Q, { L, W, K }) {
  const n = k => Z.netz(Q, k),
    G = Z.dazu(gruppe()),
    W4 = ['l', 'k', 'l', 'k'].map(a => {
      const w = gruppe(),
        o = n('klappe-' + a + 'o'),
        u = n('klappe-' + a + 'u');
      w.add(n('wand-' + a), o, u);
      G.add(w);
      return { w, o, u, lang: a === 'l' };
    });
  const q0 = new THREE.Quaternion(),
    c = new THREE.Vector3();
  return {
    G,
    W4,
    // the four walls for this angle, the flaps: [short, long] above and below; nah, nahU: the long one that is next to him, above and (as it stands on its head) below
    form(phi, oben, unten, nah = oben[1], nahU = unten[1]) {
      const cp = cos(phi * D2R),
        sp = sin(phi * D2R),
        // (flat, the short walls lie in the planes of the long ones: two layers, one behind the other)
        kurz = phi * teil(phi, 2, 14),
        ck = (W / 2) * cos(kurz * D2R),
        sk = (W / 2) * sin(kurz * D2R),
        P = [
          [0, W / 2, 0],
          [L / 2 + ck, W / 2 - sk, kurz],
          [W * cp, W / 2 - W * sp, 180],
          [-L / 2 + W * cp - ck, W / 2 - W * sp + sk, kurz + 180],
        ];
      W4.forEach((e, i) => {
        const j = e.lang ? 1 : 0;
        Z.hin(e.w, P[i][0], P[i][1], 0, P[i][2]);
        Z.hin(e.o, 0, 0, K - (j ? 0 : WAND + 0.0006), 0, -(i === 2 ? nah : oben[j]));
        Z.hin(e.u, 0, 0, j ? 0 : WAND + 0.0006, 0, i ? unten[j] : nahU);
      });
      c.set((W / 2) * cp, K / 2, -(W / 2 - (W / 2) * sp)); // its middle
      G.userData.nah = nah;
      G.userData.nahU = nahU;
    },
    // its middle at x, y, z, turned as q says
    mitte(x, y, z, q) {
      G.quaternion.copy(q);
      GGFKIT.ort(x, y, z, G.position).sub(_v.copy(c).applyQuaternion(q0.copy(q)));
    },
  };
}
GGFSTAT.zeichne('packen', {
  bau(Z) {
    const { B, d } = Z,
      hand = Z.wege.verpacken === 'hand',
      l = B.l / 1000,
      b = B.b / 1000,
      h = B.h / 1000,
      L = l + 0.035,
      W = b + 0.055,
      K = 0.13,
      F = 0.6 * b, // how far a flap of the paper reaches over the board
      pl = L + 0.06;
    Object.assign(d, { hand, l, b, h, L, W, K, F, x0: 0, y0: 0.385 - F - b / 2 - 0.012, xk: 0.6, yk: 0.1 });
    tisch(Z, hand);
    d.brett = Z.dazu(Z.brett('oel'));
    fass(Z, d.brett, [l, b, h], { l: [l / 2, 0.02, 0], r: [-l / 2, 0.02, 0] });
    const N = Z.neu(),
      S = F / N_ST;
    // the sheet: its middle under the board, a flap in front and one behind in strips
    N.teil('bogen').stoff('matt');
    N.quader(-pl / 2, pl / 2, -b / 2 - 0.012, b / 2 + 0.012, 0, 0.0006, PAPIER, { f: 0 });
    N.teil('streif');
    N.quader(-pl / 2, pl / 2, -S * 0.52, S * 0.52, 0, 0.0006, PAPIER, { f: 0 });
    // the wrapped board: folded ends, the free edge along the middle under a strip of paper tape
    N.teil('paket');
    N.quader(-l / 2 - 0.006, l / 2 + 0.006, -b / 2 - 0.006, b / 2 + 0.006, -h / 2 - 0.002, h / 2 + 0.003, PAPIER, { f: 0.004, k: true }); // prettier-ignore
    N.quader(-l / 2 - 0.004, l / 2 + 0.004, -0.03, b / 2 + 0.002, h / 2 + 0.003, h / 2 + 0.003 + LAGE, '#bf9d6b', { f: 0 }); // prettier-ignore
    N.quader(-0.03, 0.03, -0.055, 0.012, h / 2 + 0.003 + LAGE, h / 2 + 0.003 + 2 * LAGE, '#d9d2bf', { f: 0 });
    // the carton
    const e = 0.0015;
    N.teil('wand-l');
    N.quader(-L / 2, L / 2, -WAND, 0, 0, K - 0.0016, PAPPE, { f: 0 }); // (a hair lower than the flaps that close it)
    N.teil('wand-k');
    N.quader(-W / 2 + WAND, W / 2 - WAND, -WAND, 0, 0, K - 0.0016, '#b08657', { f: 0 });
    for (const [a, w2, f0, f1] of [['l', L / 2 - 0.002, '#b28858', INNEN], ['k', W / 2 - 0.006, INNEN, '#a27a4e']]) {
      N.teil('klappe-' + a + 'o');
      N.quader(-w2, w2, -W / 2 + e, 0, -WAND, 0, f0, { f: 0 });
      N.teil('klappe-' + a + 'u');
      N.quader(-w2, w2, -W / 2 + e, 0, 0, WAND, f1, { f: 0 });
    } // prettier-ignore
    // tape: a strip one unit long, the bit that goes down at an end
    N.teil('band').stoff('lack');
    N.quader(0, 1, -0.025, 0.025, 0, 0.0004, '#c79a55', { f: 0 });
    N.teil('bandende');
    N.quader(-0.0002, 0.0002, -0.025, 0.025, 0, 0.045, '#c79a55', { f: 0 });
    // the dispenser: its zero where the tape meets the carton, the grip ahead of it at +x
    N.teil('abroller');
    N.zyl('y', [0, 0, 0.077], 0.052, -0.026, 0.026, '#c79a55', { seg: 22, f: 0.002 });
    N.zyl('y', [0, 0, 0.077], 0.03, -0.028, 0.028, '#2c3a63', { seg: 16 });
    N.quader(-0.052, -0.044, -0.028, 0.028, 0.0, 0.075, '#b3261e', { f: 0.002 });
    N.quader(-0.048, 0.07, -0.031, -0.028, 0.06, 0.094, '#b3261e', { f: 0 });
    N.quader(0.02, 0.085, -0.031, 0.012, 0.026, 0.046, '#b3261e', { f: 0.002, k: true });
    N.stoff('matt');
    N.zyl('z', [0.08, 0, 0], 0.016, 0.012, 0.135, '#23272a', { seg: 14, f: 0.004 });
    N.teil('zettel');
    N.quader(-0.075, 0.075, -0.05, 0.05, 0, 0.0005, '#f1f1ec', { f: 0 });
    for (let i = 0; i < 4; i++) N.strich(-0.02 - 0.02 * (i % 2), 0.055, 0.02 - i * 0.017, 0.026 - i * 0.017, 0.0022, '#33363a'); // prettier-ignore
    N.strich(-0.066, -0.045, -0.04, 0.04, 0.0022, '#1d1f21');
    N.teil('karte');
    N.quader(-0.074, 0.074, -0.05, 0.05, 0, 0.0006, '#efe9da', { f: 0 });
    for (let i = 0; i < 6; i++) N.strich(-0.045 + 0.012 * (i % 3), 0.058, 0.03 - i * 0.011, 0.033 - i * 0.011, 0.0022, '#6b6558'); // prettier-ignore
    // the care set: a bottle of brown glass, a sanding sponge on a folded cloth
    N.teil('flasche').stoff('lack');
    N.zyl('z', [0, 0, 0], 0.019, 0, 0.068, '#5a3312', { seg: 18, f: 0.004 });
    N.zyl('z', [0, 0, 0], 0.008, 0.068, 0.08, '#4a2a10', { seg: 12 });
    N.zyl('z', [0, 0, 0], 0.011, 0.078, 0.098, '#1d1f21', { seg: 14, f: 0.002 });
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.0205, 0.018, 0.05, '#e9e1cc', { seg: 18, f: 0 });
    N.teil('schwamm');
    N.quader(-0.05, 0.05, -0.035, 0.035, 0.012, 0.032, '#c8a13a', { f: 0.003, k: true });
    N.quader(-0.05, 0.05, -0.035, 0.035, 0.032, 0.038, '#4c4a45', { f: 0 });
    N.quader(-0.06, 0.06, -0.045, 0.045, 0, 0.012, '#e8e3d6', { f: 0.003, k: true });
    // parcels that are done, on a pallet
    N.teil('palette');
    for (const y of [-0.3, 0, 0.3]) N.quader(-0.42, 0.42, y - 0.05, y + 0.05, 0, 0.1, '#a9824f', { f: 0.002 });
    for (let i = 0; i < 5; i++) N.quader(-0.42 + i * 0.185, -0.32 + i * 0.185, -0.38, 0.38, 0.1, 0.12, '#b98f5e', { f: 0 }); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const z = 0.121 + i * (K + 0.002),
        s = i % 2 ? 0.006 : -0.004;
      N.quader(-L / 2 + s, L / 2 + s, -W / 2, W / 2, z, z + K, i % 2 ? PAPPE : '#ae8455', { f: 0.002 });
      N.stoff('lack');
      for (const x of [-L / 2 + s, L / 2 + s]) N.quader(x - LAGE, x + LAGE, -0.025, 0.025, z + K - 0.045, z + K - 0.001, '#c79a55', { f: 0 }); // prettier-ignore
      if (i === 3) N.quader(-L / 2 + s, L / 2 + s, -0.025, 0.025, z + K, z + K + 0.0016, '#c79a55', { f: 0 });
      N.stoff('matt');
    }
    d.px = hand ? 1.75 : 2.06;
    d.hoch = 0.121 + 4 * (K + 0.002) + 0.001;
    // cartons as they come, flat, on end at the left end of the table, on a stand: their upper edge a hand above the table
    d.lehnt = 4.5;
    d.bx = TW / 2 + 0.012;
    d.bz = max(0.06, 0.99 - L - W);
    if (hand) {
      N.teil('fest');
      const H = L + W;
      for (let i = 0; i < 6; i++)
        N.mit(FNETZ.reihe(FNETZ.an(d.bx + 0.062 + i * 0.0105, 0.1, d.bz), FNETZ.um.y(-d.lehnt * D2R)), () => {
          N.quader(-0.0045, 0.0045, -(K + W) / 2, (K + W) / 2, 0, H, i % 2 ? PAPPE : '#ae8455', { f: 0 });
        });
      const w = (K + W) / 2 + 0.02;
      N.quader(d.bx, d.bx + 0.17, 0.1 - w, 0.1 + w, d.bz - 0.02, d.bz - 0.001, '#a9824f', { f: 0.002 });
      for (const y of [0.1 - w, 0.1 + w - 0.02]) N.quader(d.bx, d.bx + 0.17, y, y + 0.02, 0, d.bz - 0.02, '#b98f5e', { f: 0.002 }); // prettier-ignore
    }
    const Q = N.fertig(),
      n = k => Z.netz(Q, k);
    if (hand) Z.dazu(n('fest'));
    else {
      // the carton that fits stands ready on a low table at his left, other sizes under it
      d.ab = [1.26, 0.04, 0.56];
      Z.dazu(Z.tisch({ w: 0.62, d: 0.5, h: 0.56, matte: false }), d.ab[0], d.ab[1], 0);
      const V = Z.neu();
      V.teil('fest').stoff('matt');
      V.quader(-0.2, 0.21, -0.17, 0.16, 0.27, 0.36, '#ae8455', { f: 0.002, k: true });
      V.quader(-0.17, 0.17, -0.13, 0.14, 0.361, 0.44, PAPPE, { f: 0.002, k: true });
      Z.dazu(Z.netz(V.fertig()), d.ab[0], d.ab[1], 0);
    }
    d.bogen = Z.dazu(n('bogen'));
    d.streif = GGFKIT.viele(GGFKIT.ausNetz(Q, 'streif'), 2 * N_ST);
    Z.dazu(d.streif.G);
    d.streif.zahl(2 * N_ST);
    d.paket = Z.dazu(n('paket'));
    d.karton = kartonBau(Z, Q, { L, W, K });
    // both bands: above and below
    d.band = [1, -1].map(s => {
      const g = gruppe(),
        t = [n('bandende'), n('band'), n('bandende')];
      g.add(...t);
      d.karton.G.add(g);
      return { s, t };
    });
    d.zettel = Z.dazu(n('zettel'));
    d.karte = Z.dazu(n('karte'));
    d.abroller = Z.dazu(n('abroller'));
    d.flasche = Z.dazu(n('flasche'));
    d.schwamm = Z.dazu(n('schwamm'));
    Z.dazu(n('palette'), d.px, 0.1, 0);
    // how a flat carton stands at the table, and how it is held: upside down before him
    const { q4, ort } = GGFKIT;
    d.q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), d.lehnt * D2R).multiply(q4(ort(0, 0, 1), ort(0, 1, 0), ort(-1, 0, 0))); // prettier-ignore
    d.q1 = q4(ort(-1, 0, 0), ort(0, 0, -1), ort(0, -1, 0));
    d.q2 = q4(ort(-1, 0, 0), ort(0, 0, 1), ort(0, 1, 0)); // (turned over: it stands)
    d.sperr = 0;
    this.sperr = [
      [-TW / 2, TW / 2, -TD / 2, TD / 2],
      [d.px - 0.42, d.px + 0.42, -0.28, 0.48],
    ];
  },
  // a flap of the paper: how it lies when it is folded so far (0 … 1); s: +1 in front, −1 behind; lage: over how many others → { y, z, a } of its free edge
  falte(Z, s, k, lage) {
    const { d } = Z,
      { b, h, F, x0, y0 } = d,
      S = F / N_ST,
      oben = h + 0.003 + lage * LAGE;
    let y = 0,
      z = 0,
      a = 0;
    for (let i = 0; i < N_ST; i++) {
      const t = (i + 0.5) * S,
        e = teil(k * 1.5 - 0.5 * (1 - t / F), 0, 1); // the free edge goes ahead
      a = (t < h ? 90 : 180) * e;
      const dy = cos(a * D2R) * S,
        dz = sin(a * D2R) * S;
      const z1 = z + dz,
        y1 = y + dy;
      const zz = y1 < 0.002 ? max(z1, oben) : z1;
      Z.streifen(s > 0 ? i : N_ST + i, x0, y0 + s * (b / 2 + 0.012 + (y + y1) / 2), ZT + LAGE + (z + zz) / 2, s > 0 ? 0 : 180, atan2(zz - z, dy) / D2R); // prettier-ignore
      y = y1;
      z = zz;
    }
    return { y: y0 + s * (b / 2 + 0.012 + y), z: ZT + LAGE + z, a };
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { b, h, l, L, W, K, x0, y0, xk, yk, hand } = d,
      REIHE = hand ? ['papier', 'falten', 'karton', 'set', 'zu', 'weg'] : ['papier', 'karton', 'set', 'zu', 'weg'],
      R = REIHE.indexOf(was),
      ist = k => (R > REIHE.indexOf(k) ? 1 : R < REIHE.indexOf(k) ? 0 : u),
      ich = { x: x0, y: VORN, az: 180, an: [x0, y0, ZT] };
    if (!Z.streifen) {
      const p = new THREE.Vector3(),
        e = new THREE.Euler();
      Z.streifen = (i, x, y, z, az, kx) => d.streif.setz(i, GGFKIT.ort(x, y, z, p), _q.setFromEuler(e.set(kx * D2R, -az * D2R, 0, 'YXZ'))); // prettier-ignore
    }
    // ---------------- the paper ----------------
    const pa = ist('papier'),
      legt = teil(pa, 0.02, 0.18),
      v = teil(pa, 0.28, 0.46),
      r = teil(pa, 0.6, 0.78),
      um = pa > 0.9;
    d.bogen.visible = d.streif.G.visible = d.brett.visible = !um;
    d.paket.visible = um;
    if (!um) {
      const bx = mix(x0 + 0.34, x0, legt),
        by = mix(0.36, y0, legt);
      Z.hin(d.brett, bx, by, ZT + LAGE + 0.001 + h / 2 + 0.2 * (1 - legt), 0);
      Z.hin(d.bogen, x0, y0, ZT + LAGE);
      const E1 = this.falte(Z, 1, v, 0),
        E2 = this.falte(Z, -1, r, 1);
      if (legt < 1) Object.assign(ich, { e: d.brett, x: mix(x0 + 0.24, x0, legt), an: [bx, by, ZT] });
      else {
        const vorn = pa < 0.52,
          E = vorn ? E1 : E2,
          k = vorn ? v : r,
          w = 0.36 * l,
          glatt = vorn ? teil(pa, 0.44, 0.52) : teil(pa, 0.78, 0.88);
        if (k < 0.97) {
          // the free edge between thumb and fingers
          ich.l = [x0 + w, E.y, E.z + 0.004];
          ich.r = [x0 - w, E.y, E.z + 0.004];
          ich.lh = ich.rh = vorn ? { art: 'kante', f: [0, -1, -0.25 - 0.5 * k], n: [0, -0.25, -1] } : { art: 'kante', f: [0, -1, -0.5], n: [0, 0.3 * (1 - k), -1] }; // prettier-ignore
          ich.an = [x0, E.y, E.z];
        } else if (vorn || pa < 0.86) {
          // smooth it, from the middle outwards
          const x = mix(0.05, 0.42 * l, glatt),
            y = vorn ? y0 + 0.02 : y0 - 0.02;
          ich.l = [x0 + x, y, ZT + LAGE + h + 0.006];
          ich.r = [x0 - x, y, ZT + LAGE + h + 0.006];
          ich.lh = ich.rh = { art: 'flach' };
          ich.an = [x0, y, ZT + h];
        }
      }
      if (pa > 0.86) {
        // the ends, both at once
        ich.l = [x0 + l / 2 + 0.012, y0 + 0.01, ZT + h * 0.7];
        ich.r = [x0 - l / 2 - 0.012, y0 + 0.01, ZT + h * 0.7];
        ich.lh = flanke(1);
        ich.rh = flanke(-1);
      }
    } else if (was === 'papier') {
      ich.l = [x0 + l / 2 + 0.012, y0 + 0.01, ZT + h * 0.7];
      ich.r = [x0 - l / 2 - 0.012, y0 + 0.01, ZT + h * 0.7];
      ich.lh = flanke(1);
      ich.rh = flanke(-1);
    }
    // ---------------- the carton ----------------
    const fa = hand ? ist('falten') : 1,
      ka = ist('karton'),
      zu = ist('zu'),
      we = ist('weg'),
      T = d.karton;
    let phi = 90,
      unten = [0, 0],
      oben = [90, 90],
      kx = xk,
      ky = yk,
      kz = ZT;
    const mitteZ = ZT + W / 2 + K / 2, // upside down on its flaps
      tun = hand && was === 'falten';
    if (hand && fa < 1) {
      const hebt = teil(fa, 0.13, 0.22),
        dreht = teil(fa, 0.17, 0.31),
        auf = teil(fa, 0.3, 0.42),
        ab = teil(fa, 0.38, 0.47),
        dreh = teil(fa, 0.86, 0.97);
      phi = mix(2, 90, auf);
      unten = [mix(90, 0, teil(fa, 0.48, 0.54)), mix(90, 0, teil(fa, 0.55, 0.62))];
      const H = (L + W) / 2,
        s = sin(d.lehnt * D2R);
      T.form(phi, [90, 90], unten, 90, mix(unten[1], 200, teil(fa, 0.44, 0.49) * (1 - teil(fa, 0.565, 0.605))));
      _q.slerpQuaternions(d.q0, d.q1, dreht);
      if (dreh > 0) _q.slerpQuaternions(d.q1, d.q2, dreh);
      const cx = mix(mix(d.bx + 0.052 - s * H, 0.42, dreht), xk, ab),
        cy = mix(mix(0.1, 0.3, dreht), yk, ab),
        cz = mix(mix(H + d.bz + 0.36 * hebt, 1.25, dreht), mitteZ, ab);
      T.mitte(cx, cy, dreh > 0 ? mix(mitteZ, ZT + K / 2, dreh) + 0.13 * sin(PI * dreh) : cz, _q);
      if (dreh > 0 && dreh < 1) T.G.updateMatrixWorld(true);
    } else {
      // it stands: ready made it is fetched first
      const raus = hand ? teil(ka, 0.0, 0.1) : teil(ka, 0.43, 0.49);
      if (!hand) {
        const hol = teil(ka, 0.22, 0.41);
        kx = mix(d.ab[0], xk, hol);
        ky = mix(d.ab[1], yk, hol);
        kz = mix(mix(d.ab[2], ZT + 0.09, teil(ka, 0.17, 0.26)), ZT, teil(ka, 0.37, 0.43));
      }
      oben = [mix(90, 118, raus), mix(90, 122, raus)];
      if (R >= REIHE.indexOf('zu')) oben = [mix(118, 0, teil(zu, 0.03, 0.14)), mix(122, 0, teil(zu, 0.17, 0.31))];
      // (the near flap goes down outside: his arms come over it)
      T.form(90, oben, [0, 0], mix(oben[1], 206, raus * (1 - teil(zu, 0.17, 0.27))));
      if (was === 'weg') {
        const g = teil(u, 0.38, 0.48),
          q = teil(u, 0.46, 0.8),
          s = teil(u, 0.78, 0.94);
        kx = mix(xk, d.px, q);
        ky = mix(mix(yk, 0.52, g), 0.1, s);
        kz = mix(ZT + 0.12 * g, d.hoch, s) + 0.05 * sin(PI * s);
      }
      T.mitte(kx, ky, kz + K / 2, d.q2);
    }
    // the tape: over the floor (still upside down), later over the lid
    const klebt = [teil(zu, 0.46, 0.84), hand ? teil(fa, 0.7, 0.8) : 1],
      GL = L + 0.09,
      band = (i, k) => {
        const { s, t } = d.band[i],
          z = s > 0 ? K + LAGE : -LAGE,
          w = k * GL,
          m = clamp(w - 0.045, 0, L);
        t[0].visible = w > 0;
        t[1].visible = m > 0;
        t[2].visible = w > L + 0.045;
        // (turned as it stands, its −x is at his left: there he begins)
        Z.hin(t[0], -L / 2 - LAGE, 0, s > 0 ? K - 0.045 : 0);
        Z.hin(t[1], -L / 2, 0, z);
        t[1].scale.x = max(0.001, m);
        Z.hin(t[2], L / 2 + LAGE, 0, s > 0 ? K - 0.045 : 0);
      };
    band(0, klebt[0]);
    band(1, klebt[1]);
    // the dispenser along the band: up at his left end, across, down at the other; the tape stays behind it
    const RUHE = [0.385, 0.336, ZT + LAGE],
      FORT = [0.08, 0.31, ZT + LAGE], // (after the last strip: not where he takes the parcel)
      rolle = (k, z, von, bis) => {
        // von: on its way there, bis: on its way back (0 … 1)
        const w = k * GL,
          x = xk + L / 2 + 0.004 - clamp(w - 0.045, 0, L + 0.004),
          hoch = w < 0.045 ? w - 0.045 : w > L + 0.045 ? L + 0.045 - w : 0,
          kipp = 90 * (1 - teil(w, 0.005, 0.125)) - 70 * teil(w, L, L + 0.09),
          an = [x, yk, z + LAGE + hoch],
          weg = von < 1 ? 1 - von : bis,
          O = was === 'zu' && bis > 0 ? FORT : RUHE,
          p = [mix(an[0], O[0], weg), mix(an[1], O[1], weg), mix(an[2], O[2], weg) + 0.12 * sin(PI * weg)];
        Z.hin(d.abroller, ...p, 180, 0, kipp * (1 - weg));
        ich.r = ortVon(Z, d.abroller, 0.08, 0, 0.075);
        ich.rh = { art: 'greif', r: 0.016, f: wegVon(Z, d.abroller, 0, 1, 0), n: wegVon(Z, d.abroller, -1, 0, 0) };
        ich.an = p;
        return p;
      };
    Z.hin(d.abroller, ...(was === 'weg' || zu > 0.94 ? FORT : RUHE), 180);
    // a place on a short flap, at the end that is next to him
    const nahbei = o => {
      const [a, e] = [1, -1].map(k => ortVon(Z, o, k * W * 0.3, -W * 0.42, -0.01));
      return a[1] > e[1] ? a : e;
    };
    // both hands shut the flaps: the short ones from the sides, the far long one is pulled over, the near one pushed
    const schliesst = (unterseite, kurz, lang) => {
      const F4 = T.W4.map(e => (unterseite ? e.u : e.o)),
        aus = unterseite ? -1 : 1,
        an = (o, tief) => ortVon(Z, o, 0, -tief, aus * 0.036), // (it is the finger tips that push)
        n = o => wegVon(Z, o, 0, 0, -aus);
      if (kurz) {
        // (W4: 1 lies at his right, 3 at his left – the carton stands turned)
        ich.r = an(F4[1], W * 0.34);
        ich.l = an(F4[3], W * 0.34);
        for (const [k, o] of [
          ['rh', F4[1]],
          ['lh', F4[3]],
        ]) {
          // (the fingers towards the free edge: so the arms come from the sides, not across the long flap)
          const f = wegVon(Z, o, 0, -1, 0);
          f[1] -= 0.45;
          ich[k] = { art: 'flach', n: n(o), f };
        }
      } else {
        const nah = unterseite ? 0 : 2,
          fern = 2 - nah;
        ich.r = ortVon(Z, F4[nah], unterseite ? L * 0.2 : -L * 0.2, -W * 0.18, aus * 0.024);
        ich.l = ortVon(Z, F4[fern], unterseite ? L * 0.2 : -L * 0.2, -W / 2 + 0.004, 0);
        ich.rh = { art: 'flach', n: n(F4[nah]), f: wegVon(Z, F4[nah], 0, -1, aus * 0.12) };
        if (T.G.userData[unterseite ? 'nahU' : 'nah'] > 104) {
          // it hangs outside: fingers under its free edge first
          ich.r = ortVon(Z, F4[nah], unterseite ? L * 0.2 : -L * 0.2, -W / 2 + 0.006, 0);
          ich.rh = { art: 'kante', f: [0.1, -1, -0.3], n: [0, -0.3, 1] };
        }
        ich.lh = { art: 'haken', n: [0, 0.6, -0.8], f: [0, -1, -0.45] };
      }
      ich.an = [xk, yk, (unterseite ? mitteZ : ZT + K) + 0.05];
    };
    if (tun) {
      const zt = ZT + W / 2 + K; // the floor, as it is above now
      // (round the end of the table: the flat ones lean there)
      if (u < 0.14) ich.x = mix(x0, 1.0, teil(u, 0, 0.13));
      else ich.x = mix(1.0, xk - 0.02, teil(u, 0.18, 0.4)) + L * 0.3 * (teil(u, 0.62, 0.69) - teil(u, 0.74, 0.82));
      ich.az = 180 + 6 * (teil(u, 0.06, 0.13) - teil(u, 0.18, 0.28));
      ich.an = ortVon(Z, T.G, 0, 0, K / 2);
      if (u > 0.09 && u < 0.475) {
        // one hand at either end; pushed towards each other the flat thing opens
        const cp = cos(phi * D2R),
          sp = sin(phi * D2R);
        ich.r = ortVon(Z, T.G, L / 2 + W * cp - 0.004, W / 2 - W * sp + 0.003, K / 2);
        ich.l =
          u < 0.19
            ? ortVon(Z, T.G, L / 2 + W * 0.7, W / 2, K + W / 2 - 0.004)
            : ortVon(Z, T.G, -L / 2 + 0.004, W / 2 - 0.003, K / 2);
        ich.rh =
          u < 0.16
            ? { art: 'kante', f: [0.4, -0.5, -1], n: [0.3, -1, 0] }
            : { art: 'kante', f: [0.15, -1, 0], n: [1, 0, 0] };
        ich.lh =
          u < 0.16
            ? { art: 'kante', f: [0.6, -1, 0], n: [-0.5, -0.6, 0] }
            : { art: 'kante', f: [-0.15, -1, 0], n: [-1, 0, 0] };
      } else if (u >= 0.475 && u < 0.545) schliesst(true, true);
      else if (u >= 0.545 && u < 0.62) schliesst(true, false);
      else if (u >= 0.62 && u < 0.835) {
        rolle(klebt[1], zt, teil(u, 0.65, 0.7), teil(u, 0.8, 0.84));
        ich.l = [xk + 0.05, yk + W * 0.3, zt + 0.006];
        ich.lh = { art: 'flach', f: [-0.5, -1, 0] };
      } else if (u >= 0.835) {
        ich.r = [xk - L / 2 - 0.012, yk, ortVon(Z, T.G, 0, 0, K / 2)[2]];
        ich.l = [xk + L / 2 + 0.012, yk, ich.r[2]];
        ich.rh = flanke(-1);
        ich.lh = flanke(1);
        ich.an = [xk, yk, ich.r[2]];
      }
    }
    // ---------------- the wrapped board, into the carton: the far edge first ----------------
    const drin = [kx, ky, kz + 2 * WAND + 0.003 + h / 2];
    if (um) {
      if (R < REIHE.indexOf('karton')) Z.hin(d.paket, x0, y0, ZT + 0.003 + h / 2, 0);
      else if (was === 'karton') {
        const a = hand ? 0.12 : 0.49,
          q = clamp((u - a) / (0.98 - a), 0, 1),
          hoch = teil(q, 0.16, 0.42),
          hin = teil(q, 0.3, 0.6),
          ab = teil(q, 0.6, 0.86),
          flach = teil(q, 0.84, 0.92),
          kipp = 24 * (teil(q, 0.2, 0.4) - flach),
          z0 = ZT + 0.003 + h / 2,
          fern = -(b / 2) * sin(kipp * D2R), // (the far edge hangs lower than the middle)
          z1 = ZT + K + 0.15 + h / 2 - fern;
        Z.hin(d.paket, mix(x0, xk, hin), mix(y0, yk, hin), mix(mix(z0, z1, hoch), drin[2] - fern * 0.98, ab), 0, kipp);
        ich.x = mix(mix(hand ? xk - 0.02 : xk - 0.1, x0 + 0.04, teil(q, 0, 0.14)), xk - 0.04, hin);
        ich.an = [mix(x0, xk, hin), yk, ZT + 0.1];
        if (q > 0.08 && q < 0.83) {
          // (both hands at the near edge; the last bit it drops by itself)
          for (const [k, s] of [['l', 1], ['r', -1]]) ich[k] = ortVon(Z, d.paket, s * 0.3 * l, b / 2 + 0.003, -0.021); // prettier-ignore
          ich.lh = ich.rh = { art: 'kante', f: wegVon(Z, d.paket, 0, -1, -0.85), n: wegVon(Z, d.paket, 0, -0.85, 1) };
        } else if (q >= 0.83) {
          ich.l = [xk + 0.13, yk + 0.06, ZT + K + 0.12];
          ich.r = [xk - 0.13, yk + 0.06, ZT + K + 0.12];
          ich.lh = ich.rh = { art: 'locker', n: [0, 0, -1], f: [0, -1, -0.5] };
        } else if (!hand && u < 0.49) {
          ich.x = mix(mix(x0, d.ab[0] - 0.14, teil(u, 0, 0.16)), xk - 0.1, teil(u, 0.23, 0.42));
          ich.an = [kx, ky, kz + K];
          if (u > 0.08 && u < 0.435) {
            ich.l = [kx + L / 2 + 0.012, ky + W * 0.33, kz + K * 0.6];
            ich.r = [kx - L / 2 - 0.012, ky + W * 0.33, kz + K * 0.6];
            ich.rh = flanke(-1);
            ich.lh = flanke(1);
          } else if (u >= 0.435) {
            ich.r = nahbei(T.W4[1].o);
            ich.l = nahbei(T.W4[3].o);
            ich.rh = { art: 'flach', n: [-1, 0, -0.3], f: [0, -1, -0.2] };
            ich.lh = { art: 'flach', n: [1, 0, -0.3], f: [0, -1, -0.2] };
          }
        } else if (hand && u < 0.12) {
          // the four flaps out of the way
          ich.x = xk - 0.02;
          ich.r = nahbei(T.W4[1].o);
          ich.l = nahbei(T.W4[3].o);
          ich.rh = { art: 'flach', n: [-1, 0, -0.3], f: [0, -1, -0.2] };
          ich.lh = { art: 'flach', n: [1, 0, -0.3], f: [0, -1, -0.2] };
          ich.an = [xk, yk, ZT + K];
        }
      } else Z.hin(d.paket, ...drin, 0);
      d.paket.visible = !(R === REIHE.length - 1 || (was === 'zu' && zu > 0.34));
    }
    // ---------------- bottle, sponge and cloth, the card ----------------
    const se = ist('set'),
      auf = h + 2 * WAND + 0.006 + LAGE * 2, // on the wrapped board, over the floor of the carton
      D = [
        [d.flasche, -0.6, 0.02, 0.0, 0.31, [-0.1, -0.02, auf + 0.0195]],
        [d.schwamm, -0.6, 0.2, 0.31, 0.63, [0.07, 0.0, auf]],
        [d.karte, -0.75, 0.25, 0.63, 0.96, [-0.02, 0.02, auf + 0.045]],
      ];
    D.forEach(([o, ax, ay, a, e, P], i) => {
      const q = clamp((se - a) / (e - a), 0, 1),
        g = teil(q, 0.42, 0.78),
        s = teil(q, 0.76, 0.92),
        hebt = teil(q, 0.36, 0.58),
        x = mix(ax, kx + P[0], g),
        y = mix(ay, ky + P[1], g),
        z = mix(ZT + LAGE + 0.29 * hebt, kz + P[2], s),
        w = i ? 0 : -90 * teil(q, 0.46, 0.76);
      Z.hin(o, x, y, z, 0, 0, w);
      o.visible = !(was === 'zu' && zu > 0.34) && was !== 'weg';
      if (was !== 'set' || u < a || (u >= e && i < 2)) return;
      ich.x = mix(mix(i ? xk - 0.2 : xk - 0.04, i === 2 ? -0.4 : -0.28, teil(q, 0, 0.36)), xk - 0.2, g);
      ich.an = [x, y, z];
      if (q > 0.95) {
        ich.r = [ich.x - 0.12, 0.34, ZT + 0.24];
        ich.rh = { art: 'locker', f: [0, -1, -0.5], n: [0, 0, -1] };
        return;
      }
      // (the bottle as it stands in the fist: turning it over the palm goes down)
      const c = cos(w * D2R),
        si = -sin(w * D2R);
      ich.r = i === 0 ? ortVon(Z, o, 0, 0, 0.045) : i === 1 ? [x, y, z + 0.03] : [x + 0.015, y + 0.042, z + 0.012];
      // (down into the carton his hand comes from above, over the wall)
      const ca = cos(0.95 * s),
        sa = sin(0.95 * s);
      ich.rh = i === 0 ? { art: 'greif', r: 0.02, n: [c, si * sa, -si * ca], f: [0.15, -ca, -0.15 - sa] } : i === 1 ? { art: 'rund', r: 0.028, n: [0, sa, -ca], f: [0.2, -ca, -0.35 - sa] } : { art: 'kante', f: [0.15, -ca, 0.22 * ca - sa], n: [0, sa, -ca] }; // prettier-ignore
      if (g > 0.3) {
        // the other one keeps the near flap down
        ich.l = ortVon(Z, T.W4[2].o, -L * 0.24, -W * 0.3, -WAND - 0.003);
        ich.lh = { art: 'flach', f: [-1, -0.5, 0], n: wegVon(Z, T.W4[2].o, 0, 0, 1) };
      }
    });
    // ---------------- shut, taped ----------------
    if (was === 'zu') {
      ich.x = mix(xk - 0.2, xk - 0.06, teil(u, 0, 0.08));
      if (u < 0.155) schliesst(false, true);
      else if (u < 0.33) schliesst(false, false);
      else if (u < 0.97) {
        // (first his hand goes to it, then it goes with the hand)
        const von = teil(u, 0.385, 0.46),
          bis = teil(u, 0.85, 0.95),
          p = rolle(klebt[0], ZT + K, von, bis);
        // (a step to his left where the strip begins)
        ich.x = mix(xk - 0.06 + L * 0.42 * (teil(u, 0.35, 0.45) - teil(u, 0.56, 0.76)), 0.3, bis);
        if (bis < 0.4) {
          ich.l = [xk + 0.05, yk + W * 0.3, ZT + K + 0.008];
          ich.lh = { art: 'flach', f: [-0.5, -1, 0] };
        }
        ich.an = p;
      } else ich.x = 0.3;
    }
    // ---------------- the address, and onto the pile ----------------
    const ZR = [-0.36, 0.3, ZT + LAGE],
      zk = teil(we, 0.12, 0.25),
      za = teil(we, 0.22, 0.28),
      top = kz + K + 2 * LAGE + 0.0006;
    Z.hin(d.zettel, mix(ZR[0], kx + 0.02, zk), mix(ZR[1], ky, zk), we > 0.28 ? top : mix(ZR[2] + 0.3 * teil(we, 0.05, 0.14), top, za), 0); // prettier-ignore
    if (was === 'weg') {
      const z = d.zettel.position;
      if (u < 0.36) {
        ich.x = mix(mix(0.3, 0.02, teil(u, 0, 0.07)), xk - 0.12, teil(u, 0.09, 0.25));
        ich.an = [z.x, -z.z, z.y];
        if (u < 0.26) {
          ich.r = [z.x - 0.05, -z.z + 0.035, z.y + 0.004];
          ich.rh = { art: 'kante', f: [0.8, -0.8, 0.1], n: [0, 0, 1] };
        } else {
          // pressed on with the flat hand
          ich.r = [xk + 0.02 + 0.05 * sin(PI * 2 * teil(u, 0.27, 0.36)), yk, top + 0.006];
          ich.rh = { art: 'flach' };
        }
        if (u > 0.2) {
          ich.l = [xk + L / 2 - 0.05, yk + 0.06, ZT + K + 0.006];
          ich.lh = { art: 'flach', f: [-0.4, -1, 0] };
        }
      } else if (u < 0.955) {
        const vor = teil(u, 0.37, 0.48) - 0.75 * teil(u, 0.8, 0.94);
        ich.x = u < 0.46 ? mix(xk - 0.12, kx, teil(u, 0.36, 0.4)) : kx;
        ich.y = mix(VORN, 0.98, teil(u, 0.38, 0.48)) - 0.2 * teil(u, 0.8, 0.94);
        ich.an = [kx, ky, kz];
        if (vor >= 0) {
          ich.r = [kx - L / 2 - 0.01, ky + 0.01, kz + K * 0.42];
          ich.l = [kx + L / 2 + 0.01, ky + 0.01, kz + K * 0.42];
          ich.rh = flanke(-1);
          ich.lh = flanke(1);
        }
      } else {
        ich.x = d.px;
        ich.y = 0.78;
        ich.an = [d.px, 0.1, d.hoch + K];
      }
    }
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    const { d } = Z;
    if (!d.hand) {
      // (the table has a shelf at the back: one looks past its end, from his left)
      if (was === 'weg' && u > 0.36) return [[-0.6, 2.75, 1.7], [1.05, 0.25, 0.85], 48, 'weg'];
      if (was === 'papier') return [[1.38, 0.16, 1.72], [0.0, 0.2, 1.0], 42, 'papier'];
      if (was === 'weg') return [[1.65, 0.0, 1.85], [0.2, 0.2, 1.0], 44, 'karton'];
      if (was === 'karton' && u < 0.44) return [[-0.55, 1.95, 1.75], [0.75, 0.15, 0.88], 46, 'holt'];
      return [[1.65, -0.1, 1.85], [0.4, 0.18, 1.0], 42, 'karton'];
    }
    if (was === 'papier') return [[-1.2, -1.0, 1.62], [0.02, 0.2, 1.0], 42, 'papier'];
    if (was === 'falten') return [[-0.75, -1.25, 1.75], [0.6, 0.25, 1.08], 46, 'falten'];
    if (was === 'karton') return [[-0.75, -1.25, 1.75], [0.45, 0.2, 1.05], 46, 'karton'];
    if (was === 'set') return [[-1.0, -1.2, 1.8], [0.02, 0.2, 1.02], 52, 'set'];
    if (was === 'zu') return [[-0.55, -1.15, 1.65], [0.45, 0.2, 1.02], 44, 'zu'];
    return u < 0.36 ? [[-0.85, -1.1, 1.75], [0.2, 0.2, 1.0], 46, 'adresse'] : [[-0.6, 2.75, 1.7], [1.05, 0.25, 0.85], 48, 'weg']; // prettier-ignore
  },
});
