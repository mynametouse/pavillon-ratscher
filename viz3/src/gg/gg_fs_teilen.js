// V58: whole panels to watch (scenes `scheibeteilen`, `streifenkleben` of fert/fert_st_teilen.js) – see gg/gg_fertigung_station.js
// Falko, 29.12.2026, 11:11: „… schneiden immer 10 cm Stirnholz dann ab und kleben die 10 cm dann zum Beispiel zu 5 zu einem 50 x 30 Brett“. A slice of the block goes over the table saw
// against a stop: a board and a strip, or two boards. And on the gluing table five strips become one more board: turned about, on their edges for the glue, drawn together with three clamps.
import * as THREE from 'three';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FHANDW } from '../fert/fert_hand.js';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FMWERK } from '../fert/fert_mod_handwerk.js';
import { MODZUSCHNITT } from '../werk/mod_zuschnitt.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFSGERAET } from './gg_fs_tisch.js';
import { GGFSBLOCK } from './gg_fs_idee.js';
const { teil, mix, clamp, v3, q4 } = GGFKIT,
  { gruppe, lauf, an, nach, FLACH } = GGFSGERAET,
  { sin, cos, PI, max, min } = Math,
  { KS } = FHANDW,
  _p = v3(),
  _q = new THREE.Quaternion(),
  RUHIG = new THREE.Quaternion(),
  KERBE = 0.003; // what the blade takes
// the plan of the block the wood comes from: the film's, on the workbench one of its own
const planVon = (Z, streifen) => {
  const P = Z.r && Z.r.P;
  return P && P.teil && (!streifen || P.teil.je) ? P : FBLOCK.geteilt(Z.B, {}, streifen);
};
// a piece of a slice, x0 … x1 along the panels (mm from the slice's middle), its own middle at its zero; hands take it at its ends
function holzstueck(Z, P, x0, x1) {
  const M = Z.r && Z.r.mHirn ? [Z.r.mHirn, Z.r.mLang] : [FSTOFF.mat('matt'), FSTOFF.mat('matt')],
    g = gruppe(),
    m = GGFKIT.netz(GGFKIT.stueck(P, x0, x1, -P.t / 2, P.t / 2, 400, 400 + P.dicke), M, 'stueck');
  m.position.set(-(x0 + x1) / 2000, -(400 + P.dicke / 2) / 1000, 0);
  g.add(m);
  g.userData.lose = true;
  const l = (x1 - x0) / 1000,
    t = P.t / 1000,
    h = P.dicke / 1000;
  // (a strip is held at its long sides, a board or a slice at its ends)
  Z.griff(g, l > t * 0.6 ? { kasten: [l, max(t, 0.25), h], l: [l / 2, 0, 0], r: [-l / 2, 0, 0] } : { kasten: [max(l, 0.1), t, h], l: [0.02, t / 2 - 0.03, h / 2], r: [-0.02, t / 2 - 0.03, h / 2], oben: true }); // prettier-ignore
  return g;
}
const freiLassen = Z => {
  Z.d.frei = () => Z.G.traverse(o => o.isMesh && o.name === 'fert:stueck' && o.geometry.dispose());
};
// ================================================================ a slice over the table saw ================================================================
const S0 = 0.3,
  S1 = -0.36; // the sled before the cut and behind it, as in fert/fert_hand.js
GGFSTAT.zeichne('scheibeteilen', {
  sperr: [[-0.42, 0.42, -0.44, 0.44]],
  bau(Z) {
    const { d } = Z,
      P = (d.P = planVon(Z)),
      T = P.teil,
      saege = S => MODZUSCHNITT.tischsaege(S, { klapp: true }, {});
    // the saw as it stands in the workshop, without fence and push stick; the blade turns, the guard rides on the wood
    Z.dazu(Z.masch(saege, q => !/^(Sägeblatt|Haube|Parallelanschlag|Schiebestock)$/.test(q.name)));
    Z.dazu(Z.masch(saege, q => q.name === 'Haube' && q.stoff === 'stahl'));
    d.haube = Z.dazu(Z.masch(saege, q => q.name === 'Haube' && q.stoff !== 'stahl'));
    d.blatt = Z.dazu(Z.masch(saege, q => q.name === 'Sägeblatt'));
    d.blatt.traverse(m => {
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      const c = m.geometry.boundingBox.getCenter(v3());
      m.geometry.translate(-c.x, -c.y, -c.z);
      m.position.copy(c);
    });
    // ---- the sled, on its fence the stop ----
    const L = (d.L = T.saege / 1000); // so long a board is
    d.lade = Z.dazu(gruppe());
    d.lade.add(FSTOFF.gruppe(FMWERK.schlitten(L + 0.05), 'schlitten'));
    d.lade.userData.lose = true;
    const N = Z.neu();
    N.teil('klotz').stoff('matt');
    N.quader(-L - 0.0015 - 0.05, -L - 0.0015, 0.2, 0.2648, KS.lade, 0.07, '#a8672f', { f: 0.002 });
    N.stoff('lack');
    N.zyl('z', [-L - 0.027, 0.232, 0], 0.011, 0.07, 0.082, '#2b2f33', { seg: 6 });
    d.lade.add(Z.netz(N.fertig(), 'klotz'));
    // ---- the slice: whole, and as the two that it becomes ----
    const w = P.w / 2,
      schnitt = -w + 1 + T.saege; // where the blade comes, seen from the slice's middle
    d.ganz = Z.dazu(holzstueck(Z, P, -w, w));
    d.brett = Z.dazu(holzstueck(Z, P, -w + 1, schnitt));
    d.rest = Z.dazu(holzstueck(Z, P, schnitt + 3, w - 1));
    d.xg = -(schnitt + 1.5) / 1000; // the middle of each when the cut lies over the blade
    d.xb = -KERBE / 2 - T.saege / 2000;
    d.xr = KERBE / 2 + (w - 1 - schnitt - 3) / 2000;
    d.t = P.t / 2000;
    d.h = P.dicke / 1000;
    d.zo = KS.z + KS.lade + d.h / 2;
    const F = FNETZ.neu();
    F.teil('fuge').stoff('matt');
    F.quader(-0.0016, 0.0016, -0.5, 0.5, d.h / 2 - 0.004, d.h / 2 + 0.0003, '#3a2716', { f: 0 });
    d.fuge = Z.dazu(Z.netz(F.fertig(), 'fuge'));
    d.fuge.userData.lose = true;
    d.span = Z.fahne({ n: 90, farbe: '#c79a62', mass: [0.0035, 0.0025, 0.0015], leben: 0.6, g: 9, streu: 0.7 });
    Z.dazu(d.span.G);
    freiLassen(Z);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      R = ['anlegen', 'schneiden', 'abnehmen'].indexOf(was),
      // the sled: before the blade, through, back again
      y = R === 1 ? mix(S0, S1, teil(u, 0.18, 0.68)) + (S0 - S1) * teil(u, 0.76, 0.98) : S0,
      hinten = KS.hinten - d.t, // the middle of what lies at the fence
      ich = { x: -0.23, y: max(0.6, y + 0.69), az: 180, an: [0, y + hinten, KS.z] },
      // how far the teeth are through
      q = R > 1 ? 1 : R < 1 ? 0 : u > 0.7 ? 1 : clamp((0.075 - (y + hinten - d.t)) / (2 * d.t), 0, 1),
      durch = q >= 1;
    GGFKIT.setz(d.lade, 0, y, KS.z);
    d.haube.position.y = KS.lade + d.h - 0.012;
    const dreht = R === 1 || (R === 0 && u > 0.86);
    d.blatt.traverse(m => m.isMesh && (m.rotation.x = dreht ? -t * 60 : 0));
    d.ganz.visible = !durch;
    d.brett.visible = d.rest.visible = durch;
    // ---- laid in: over the sled, down, along the fence to the stop ----
    if (!durch) {
      const k = R ? 1 : teil(u, 0.08, 0.5),
        s = R ? 1 : teil(u, 0.56, 0.74);
      Z.hin(d.ganz, d.xg + 0.07 * (1 - s) + 0.02 * (1 - k), y + mix(0.36, hinten, k), d.zo + 0.2 * (1 - teil(k, 0.2, 1)), 0, 14 * (1 - k)); // prettier-ignore
    }
    if (R === 0) {
      ich.x = -0.1;
      ich.y = 0.99;
      if (u < 0.54) ich.e = d.ganz;
      else if (u < 0.8) {
        // both palms push it to the stop
        ich.l = [d.xg + 0.24 + 0.07 * (1 - teil(u, 0.56, 0.74)), y + hinten + 0.06, d.zo + d.h / 2 + 0.002];
        ich.r = [d.xg - 0.1 + 0.07 * (1 - teil(u, 0.56, 0.74)), y + hinten + 0.08, d.zo + d.h / 2 + 0.002];
        ich.lh = ich.rh = FLACH;
      }
      ich.an = u < 0.54 ? [d.xg, y + hinten, d.zo] : [-d.L, y + 0.23, d.zo];
    }
    // the groove the blade leaves, while it is not yet through
    d.fuge.visible = q > 0.01 && !durch;
    if (d.fuge.visible) {
      const l = 2 * d.t * q;
      d.fuge.scale.set(1, 1, l);
      GGFKIT.setz(d.fuge, 0, y + hinten - d.t + l / 2, d.zo);
    }
    // ---- cut through: the board comes back with the sled, the strip stays where nothing pushes it any more ----
    if (durch) {
      const yr = 0.075 - d.t - 0.004, // there it lies when the last fibre is through
        zr = KS.z + d.h / 2;
      Z.hin(d.brett, d.xb, y + hinten, d.zo);
      if (R < 2) Z.hin(d.rest, d.xr + 0.004 * lauf(u, 0.6, 0.7), yr, mix(d.zo, zr, teil(u, 0.7, 0.72)));
      else {
        // he lifts it off, looks at the cut, lays it before the board
        const k = teil(u, 0.16, 0.42),
          a = teil(u, 0.72, 0.94);
        Z.hin(d.rest, mix(d.xr + 0.004, 0.09, k), mix(yr, 0.5, k), mix(mix(zr, 1.2, k), KS.z + d.h / 2, a) - 0.0 * k, 12 * k * (1 - a), 34 * k * (1 - a)); // prettier-ignore
        if (a > 0) GGFKIT.setz(d.rest, mix(0.09, d.xr + 0.03, a), mix(0.5, 0.28, a), mix(1.2, KS.z + d.h / 2, teil(a, 0.2, 1))); // prettier-ignore
        ich.x = 0.06;
        ich.y = 0.93;
        ich.an = [d.rest.position.x, -d.rest.position.z, d.rest.position.y];
        if (u > 0.14 && u < 0.95) ich.e = d.rest;
      }
    }
    if (R === 1) {
      // both hands on the sled, well away from the blade
      ich.r = an(d.lade, -d.L + 0.0, 0.288, 0.112);
      ich.l = an(d.lade, -0.12, 0.288, 0.112);
      ich.lh = ich.rh = { art: 'rund', r: 0.017, f: [0.2, -1, -0.35], n: [0, -0.3, -1] };
      ich.an = [0, 0, KS.z];
    }
    const saegt = R === 1 && q > 0.001 && q < 0.999;
    d.span.stelle(t, [0, 0.06, KS.z + 0.03], [0, 1.3, 0.35], saegt ? 1 : 0);
    return { leute: [ich, null], ton: { rpm: dreht ? 4200 : 0, last: saegt ? 0.6 : 0.05, v: saegt ? 700 : 0, sauger: false }, span: saegt ? [0, 0.05, KS.z + 0.03, 0.8] : null }; // prettier-ignore
  },
  blick(Z, was, u) {
    const z = KS.z;
    if (was === 'anlegen') return u < 0.55 ? [[1.0, -0.74, z + 0.8], [-0.14, 0.32, z + 0.1], 50, 'anlegen'] : [[-0.98, -0.42, z + 0.6], [-0.26, 0.4, z + 0.03], 44, 'anschlag']; // prettier-ignore
    if (was === 'schneiden') return u < 0.72 ? [[0.86, 0.66, z + 0.68], [-0.06, 0.08, z + 0.02], 46, 'schnitt'] : [[0.72, 0.98, z + 0.72], [-0.1, 0.18, z], 48, 'zurueck']; // prettier-ignore
    return [[1.04, -0.62, z + 0.66], [-0.08, 0.36, z + 0.08], 48, 'zwei'];
  },
});
// ================================================================ strips side by side ================================================================
const ZWISCHEN = 0.012, // so far apart they lie before the glue
  LATTE = 0.03, // the slats under the jaws
  // a clamp lying across: its rail to the left (+x), the jaws down
  QUER = q4(v3(0, 0, -1), v3(1, 0, 0), v3(0, -1, 0));
GGFSTAT.zeichne('streifenkleben', {
  sperr: [[-0.6, 0.6, -0.45, 0.45]],
  bau(Z) {
    const { d } = Z,
      P = (d.P = planVon(Z, true)),
      T = P.teil,
      n = (d.n = T.je),
      s = (d.s = T.streif / 1000),
      h = (d.h = P.dicke / 1000);
    d.t = P.t / 1000;
    d.b = n * s;
    const [X, Y] = GGFSBLOCK.leimtisch(Z, P),
      auf = Z.r && Z.r.pr ? Z.r.pr.auflage : GGFSBLOCK.AUF;
    d.X = X;
    d.vorn = Y + 0.23;
    // a level board on the beams, on it baking paper: glue does not stick to it
    const N = Z.neu();
    N.teil('platte').stoff('matt');
    N.quader(-d.b / 2 - 0.004, d.b / 2 + 0.004, -d.t / 2 - 0.05, d.t / 2 + 0.05, 0, 0.018, '#b98f5e', { f: 0.002 });
    N.quader(-d.b / 2 - 0.002, d.b / 2 + 0.002, -d.t / 2 - 0.044, d.t / 2 + 0.047, 0.018, 0.0186, '#efe6d2', { f: 0 });
    // the bucket stands on a stool beside him: on the table the clamps need the room
    const [HX, HY, HZ] = [X + 0.18, Y - 0.1, 0.42];
    N.teil('hocker').stoff('matt');
    N.quader(-0.15, 0.15, -0.15, 0.15, HZ - 0.03, HZ, '#b9986a', { f: 0.004 });
    for (const u of [-1, 1]) for (const v of [-1, 1]) N.quader(u * 0.12 - 0.02, u * 0.12 + 0.02, v * 0.12 - 0.02, v * 0.12 + 0.02, 0, HZ - 0.03, '#a9824f', { f: 0.003 }); // prettier-ignore
    for (const u of [-1, 1]) N.quader(-0.1, 0.1, u * 0.12 - 0.01, u * 0.12 + 0.01, 0.12, 0.17, '#a9824f', { f: 0.002 });
    const NF = N.fertig();
    Z.dazu(Z.netz(NF, 'platte'), 0, 0, auf);
    Z.dazu(Z.netz(NF, 'hocker'), HX, HY, 0);
    d.zb = auf + 0.0186; // the lower face of the strips
    // the pile: on the ends of the two long beams, or beside the paper on the plate of the press
    const rahmen = !!(Z.r && Z.r.pr) && Z.r.pr.art !== 'zwingen';
    d.xs = rahmen ? -d.b / 2 - 0.012 - s / 2 : -X + 0.1 + s / 2;
    d.zs = rahmen ? auf : FMBLOCK.ZW.h + FMBLOCK.ZW.lauf;
    // … where slats, clamps and mallet lie till they are needed: on the table round the beams, or on that plate
    d.ruht = rahmen ? { z: auf, latte: 0.384, zw: d.t / 2 + 0.077, ha: [0.31, 0.262, -90] } : { z: FMBLOCK.ZW.h, latte: X - 0.06, zw: d.t / 2 + 0.17, ha: [-X + 0.105, 0.16, 0] }; // prettier-ignore
    // ---- the strips, all in one frame: in the end they are a board ----
    d.gr = Z.dazu(gruppe());
    d.gr.userData.lose = true;
    const w = P.w / 2;
    d.st = Array.from({ length: n }, () => {
      const q = holzstueck(Z, P, w - 1 - T.streif, w - 1);
      d.gr.add(q);
      return q;
    });
    // (as one thing in his hands)
    d.brett = Z.dazu(gruppe());
    d.brett.userData.lose = true;
    Z.griff(d.brett, { kasten: [d.b, d.t, h], l: [d.b / 2, 0, 0], r: [-d.b / 2, 0, 0] });
    // ---- glue, roller, bucket ----
    d.leim = GGFKIT.netz(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), Z.r && Z.r.leim ? Z.r.leim.material : FSTOFF.mat('matt'), 'leim'); // prettier-ignore
    d.leim.castShadow = false;
    d.leim.userData.lose = true;
    Z.dazu(d.leim);
    d.rolle = Z.dazu(FSTOFF.gruppe(FMBLOCK.rolle(), 'rolle'));
    d.rolle.userData.lose = true;
    Z.dazu(FSTOFF.gruppe(FMBLOCK.eimer(), 'eimer'), HX, HY, HZ);
    d.rohe = [HX, HY - 0.02, HZ + 0.2];
    const pe = new THREE.SphereGeometry(0.0028, 6, 5);
    pe.setAttribute('color', new THREE.BufferAttribute(new Float32Array(pe.attributes.position.count * 3).fill(1), 3));
    d.np = 26 * (n - 1);
    d.perlen = GGFKIT.viele([[pe, d.leim.material]], d.np);
    d.perlen.G.userData.lose = true;
    Z.dazu(d.perlen.G);
    d.wo = Array.from({ length: d.np }, (_, i) => [i % (n - 1), Math.abs(sin(i * 12.99) * 43758.5) % 1, 0.5 + (Math.abs(sin(i * 78.2) * 15731.7) % 1)]); // prettier-ignore
    // ---- two slats, three clamps, the mallet ----
    const K = Z.neu();
    K.teil('latte').stoff('matt');
    K.quader(-LATTE / 2, LATTE / 2, -d.t / 2 - 0.01, d.t / 2 + 0.01, 0.002, h - 0.001, '#c7a068', { f: 0.002 });
    K.teil('hammer').stoff('matt');
    K.zyl('x', [0, 0, 0.045], 0.03, -0.055, 0.055, '#1f2224', { seg: 18, f: 0.004 });
    K.stoff('lack');
    K.zyl('y', [0, 0, 0.045], 0.0125, 0.02, 0.3, '#b9824a', { seg: 12, f: 0.003 });
    const KN = K.fertig();
    d.latten = [0, 1].map(() => {
      const g = Z.dazu(Z.netz(KN, 'latte'));
      g.userData.lose = true;
      return g;
    });
    d.hammer = Z.dazu(Z.netz(KN, 'hammer'));
    d.hammer.userData.lose = true;
    d.weit = d.b + 2 * LATTE;
    const ZN = FMBLOCK.zwinge(d.weit);
    d.zu = GGFKIT.viele(GGFKIT.ausNetz(ZN, 'zwinge'), 3);
    d.zo = GGFKIT.viele(GGFKIT.ausNetz(ZN, 'zwoben'), 3);
    d.zu.G.userData.lose = d.zo.G.userData.lose = true;
    Z.dazu(d.zu.G);
    Z.dazu(d.zo.G);
    d.yz = [-d.t * 0.34, 0, d.t * 0.34];
    freiLassen(Z);
  },
  bild(Z, was, u, t) {
    const { d } = Z,
      { n, s, h, zb } = d,
      R = ['legen', 'leimen', 'spannen', 'trocknen', 'fertig'].indexOf(was),
      nach1 = i => (R > i ? 1 : R < i ? 0 : u),
      ich = { x: 0, y: d.vorn, az: 180, an: [0, 0, zb] },
      zm = zb + h / 2,
      // on their edges, close together, for the glue
      hoch = R === 1 ? teil(u, 0.06, 0.22) - teil(u, 0.72, 0.92) : 0,
      enger = R > 2 ? 1 : R === 2 ? teil(u, 0.02, 0.12) * 0.75 + teil(u, 0.76, 0.96) * 0.25 : 0,
      luft = ZWISCHEN * (1 - enger);
    // ---- the strips: from the pile, every other one turned end for end ----
    let hat = null;
    for (const [i, q] of d.st.entries()) {
      const a = 0.05 + (i * 0.88) / n,
        k = R ? 1 : teil(u, a, a + 0.74 / n),
        x = (i - (n - 1) / 2) * (s + luft),
        zs = d.zs + h / 2 + (n - 1 - i) * (h + 0.0005),
        auf = 0.13 * sin(PI * k),
        xh = (i - (n - 1) / 2) * (h + 0.0015),
        dreh = i % 2 ? 180 * k : 0;
      Z.hin(q, mix(mix(d.xs, x, k), xh, hoch), 0.03 * sin(PI * k), mix(mix(zs, zm, teil(k, 0.45, 1)) + auf, zb + s / 2 + 0.03 * sin(PI * hoch), hoch), dreh, 0, (i % 2 ? -90 : 90) * hoch); // prettier-ignore
      if (k > 0.02 && k < 0.98) hat = q;
    }
    if (R === 0) {
      const q = hat;
      ich.x = q ? clamp(q.position.x * 0.8, -0.38, 0.3) : u < 0.1 ? -0.3 : 0.1;
      if (q) {
        ich.e = q;
        ich.an = [q.position.x, 0, q.position.y];
      }
    }
    // ---- one stroke of the roller over all the edges ----
    const rollt = R === 1 ? lauf(u, 0.26, 0.66) : 0,
      kanten = (n - 1) * (h + 0.0015),
      zk = zb + s;
    d.leim.visible = R === 1 && rollt > 0 && hoch > 0.98;
    if (d.leim.visible) {
      const l = d.t * min(1, rollt * 1.03);
      d.leim.scale.set(kanten, 1, max(0.001, l));
      GGFKIT.setz(d.leim, (h + 0.0015) / 2, -d.t / 2 + l / 2, zk + 0.0006);
    }
    {
      const da = R === 1 ? teil(u, 0.2, 0.26) - teil(u, 0.66, 0.73) : 0,
        x = 0.03 * sin(rollt * PI * 6) + 0.02,
        y = -d.t / 2 + d.t * rollt;
      Z.hin(d.rolle, mix(d.rohe[0], x, da), mix(d.rohe[1], y, da), mix(d.rohe[2], zk, da) + 0.14 * sin(PI * da), 0, 0);
      if (R === 1) {
        ich.x = 0.05;
        if (u < 0.2 || u > 0.74) {
          // both hands tip the whole row up, and down again
          const b = mix(d.b / 2, ((h + 0.0015) * n) / 2, hoch);
          ich.l = [b + 0.006, 0.06, zb + mix(h / 2, s * 0.6, hoch)];
          ich.r = [-b - 0.006, 0.06, zb + mix(h / 2, s * 0.6, hoch)];
          ich.lh = { art: 'flach', n: [-1, 0, 0], f: [0, -0.8, -0.6] };
          ich.rh = { art: 'flach', n: [1, 0, 0], f: [0, -0.8, -0.6] };
          ich.an = [0, 0, zb];
        } else {
          const g = an(d.rolle, 0, 0.18, 0.112);
          ich.r = g;
          ich.rh = { art: 'rund', r: 0.014, f: [0.9, -0.3, -0.3], n: [0, -0.3, -1] };
          ich.l = [((h + 0.0015) * n) / 2 + 0.006, 0.1, zb + s * 0.55];
          ich.lh = { art: 'flach', n: [-1, 0, 0], f: [0, -0.8, -0.6] };
          ich.an = [x, y, zk];
        }
      }
    }
    // ---- slats, clamps, a few taps, tight ----
    const L0 = R === 2 ? teil(u, 0.04, 0.16) : R > 2 ? 1 : 0,
      ab = R === 4 ? u : 0,
      an1 = i => (R === 2 ? teil(u, 0.16 + i * 0.1, 0.3 + i * 0.1) : R > 2 ? 1 : 0) - teil(ab, 0.04 + i * 0.07, 0.18 + i * 0.07), // prettier-ignore
      zug = i => (R === 2 ? teil(u, 0.76 + i * 0.05, 0.86 + i * 0.05) : R > 2 ? 1 : 0) - teil(ab, 0.0 + i * 0.07, 0.05 + i * 0.07); // prettier-ignore
    for (const [i, v] of [-1, 1].entries()) {
      const k = L0 - teil(ab, 0.24, 0.4),
        x = v * ((n * (s + luft) - luft) / 2 + LATTE / 2 + 0.0006);
      Z.hin(d.latten[i], mix(v * d.ruht.latte, x, k), 0, mix(d.ruht.z, zb, k) + 0.08 * sin(PI * k));
    }
    let dran = -1;
    for (let i = 0; i < 3; i++) {
      const k = an1(i),
        z = zm + 0.055,
        // they hang at the end of the table until they are needed, there they go again
        px = mix(-0.2, -d.weit / 2 - (n - 1) * luft * 0.5, k),
        py = mix(-d.ruht.zw - 0.03 * i, d.yz[i], k),
        pz = mix(d.ruht.z + 0.05, z, k) + 0.2 * sin(PI * k);
      GGFKIT.ort(px, py, pz, _p);
      d.zu.setz(i, _p, QUER);
      _p.x += (n - 1) * luft * k + 0.02 * (1 - zug(i));
      d.zo.setz(i, _p, QUER);
      if (R === 2 && ((k > 0.02 && k < 0.98) || (zug(i) > 0.02 && zug(i) < 0.98))) dran = i;
      if (R === 4 && k > 0.02 && k < 0.98) dran = i;
    }
    d.zu.zahl(3);
    d.zo.zahl(3);
    const griff = d.weit / 2 + 0.18;
    if (R === 2) {
      if (u < 0.16) {
        ich.l = an(d.latten[1], 0, 0.02, h);
        ich.r = an(d.latten[0], 0, 0.02, h);
        ich.an = [0, 0, zb];
      } else if (dran >= 0) {
        const fest = u > 0.7;
        ich.x = 0.2;
        ich.l = [griff + (fest ? 0 : 0.04), d.yz[dran], zm + 0.0];
        ich.lh = { art: 'rund', r: 0.016, f: [-0.2, -0.4, -1], n: [-1, 0, 0] };
        ich.r = fest ? [0.05, d.yz[dran] + 0.05, zm + h / 2 + 0.002] : [-0.06, d.yz[dran], zm + 0.06];
        ich.rh = fest ? FLACH : { art: 'rund', r: 0.013, f: [0, -0.6, -1], n: [0, -0.4, -1] };
        ich.an = [griff - 0.2, d.yz[dran], zm];
      }
    }
    // the mallet: strip after strip onto one height
    {
      const k = R === 2 ? teil(u, 0.5, 0.56) - teil(u, 0.7, 0.75) : 0,
        v = R === 2 ? lauf(u, 0.56, 0.7) : 0,
        x = mix(-0.36, 0.36, v) * d.b,
        schlag = Math.abs(sin(v * PI * n));
      const [hx, hy, ha] = d.ruht.ha;
      Z.hin(d.hammer, mix(hx, x, k), mix(hy, 0.05, k), mix(d.ruht.z, zm + h / 2 - 0.013 + 0.06 * schlag, k) + 0.1 * sin(PI * k), ha * (1 - k), 0); // prettier-ignore
      if (k > 0.02) {
        ich.x = x * 0.7;
        ich.l = ich.lh = null;
        ich.r = an(d.hammer, 0, 0.25, 0.045);
        ich.rh = { art: 'rund', r: 0.0135, f: [0.9, -0.2, -0.3], n: [0, -0.2, -1] };
        ich.an = [x, 0, zm];
      }
    }
    // ---- what is pressed out of the joints; scraped off when it is dry ----
    const aus = (R === 2 ? teil(u, 0.78, 0.98) : R > 2 ? 1 : 0) - teil(ab, 0.42, 0.56);
    d.perlen.G.visible = aus > 0.01;
    if (d.perlen.G.visible) {
      for (const [i, [f, y, g]] of d.wo.entries()) {
        GGFKIT.ort((f - n / 2 + 1) * s, (y - 0.5) * d.t * 0.97, zm + h / 2, _p);
        d.perlen.setz(i, _p, RUHIG, max(0.001, aus * g));
      }
      d.perlen.zahl(d.np);
    }
    if (R === 3) {
      // four hours: he goes
      const k = lauf(u, 0.04, 0.6);
      if (k >= 1) return { leute: [null, null] };
      return {
        leute: [
          { x: 2.2 * max(0, k - 0.2) * 1.25, y: d.vorn + 0.75 * min(1, k * 3), az: k > 0 ? undefined : 180 },
          null,
        ],
      };
    }
    if (R === 4) {
      if (dran >= 0 && ab < 0.4) {
        ich.x = 0.16;
        ich.l = [griff + 0.03, d.yz[dran], zm];
        ich.lh = { art: 'rund', r: 0.016, f: [-0.2, -0.4, -1], n: [-1, 0, 0] };
        ich.an = [0.1, d.yz[dran], zm];
      }
      // up with it, its face to the light
      const k = teil(ab, 0.58, 0.78);
      d.brett.visible = true;
      Z.hin(d.brett, 0.02 * k, 0.24 * k, zm + 0.3 * k, 0, 58 * teil(ab, 0.68, 0.88));
      if (ab > 0.54) {
        const nb = nach(d.brett, 0, 0, -1);
        ich.x = 0.02;
        ich.beugt = k < 0.3;
        ich.l = an(d.brett, d.b / 2, 0, 0);
        ich.r = an(d.brett, -d.b / 2, 0, 0);
        ich.lh = { art: 'brett', f: nach(d.brett, -1, 0, 0), n: nb, r: h / 2 };
        ich.rh = { art: 'brett', f: nach(d.brett, 1, 0, 0), n: nb, r: h / 2 };
        ich.an = [d.brett.position.x, -d.brett.position.z, d.brett.position.y];
      }
    } else Z.hin(d.brett, 0, 0, zm, 0, 0);
    // (glued they go with the board)
    if (R === 4) {
      d.brett.updateMatrix();
      for (const q of d.st) {
        _p.copy(q.position);
        _p.y -= zm;
        q.position.copy(_p.applyQuaternion(d.brett.quaternion).add(d.brett.position));
        q.quaternion.premultiply(_q.copy(d.brett.quaternion));
      }
    }
    void nach1;
    void cos;
    void t;
    return { leute: [ich, null] };
  },
  blick(Z, was, u) {
    const z = Z.d.zb;
    if (was === 'legen') return [[0.94, -0.86, z + 0.92], [-0.1, 0.04, z], 46, 'legen'];
    if (was === 'leimen') return [[-0.84, -0.72, z + 0.66], [0.02, 0.04, z + 0.04], 44, 'leimen'];
    if (was === 'spannen') return u < 0.76 ? [[-0.66, -1.0, z + 0.86], [0.06, 0.02, z], 46, 'spannen'] : [[0.66, -0.78, z + 0.62], [0.08, 0.02, z], 44, 'fest']; // prettier-ignore
    if (was === 'trocknen') return [[-0.95 + 0.7 * u, 1.35, z + 0.86], [0, 0, z], 44, 'trocken'];
    return u < 0.52 ? [[0.94, -0.86, z + 0.92], [0.02, 0.04, z], 46, 'ab'] : [[0.5, -1.0, z + 0.62], [0.01, 0.2, z + 0.24], 42, 'brett']; // prettier-ignore
  },
});
