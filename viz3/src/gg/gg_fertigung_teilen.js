// ===================== V33: a long panel becomes three pieces (GGFTEIL) =====================
// Falko, 24.12.2026, 16:22: for the large boards the panels come „50 mal … 2,20 Meter … Die müssen wir halt dann nochmal teilen“. The first step of „Vom Block zum Brett“ for them: six
// panels on two trestles, two battens under them that the blade may scratch; a rail across, the circular saw along it, through the upper three, then through the lower ones.
// One saws, one holds the end. When the picture changes the pieces lie beside the gluing table, as the short panels do for the other sizes.
//   GGFTEIL.bau(G, r, o)      o = { XT }: once per story, into its frame G (x along the rails of the saw, y towards the one who looks, z up)
//   GGFTEIL.stelle(T, r, u)   this moment, 0 … 1 through the step, null: it is over; puts the first pieces where they are cut → true: it is on
//   GGFTEIL.leute(T, dt)      the two at it        .blick(T, u)  [eye, aim, angle, shot]        .ton(T)  for FTON.lauf        .span(T)  [x, y, z] where chips fly, or null
import * as THREE from 'three';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFTEIL = (() => {
  const { v3, ort, q4, setz, clamp, mix, glatt, teil } = GGFKIT,
    { sin, PI } = Math;
  const lauf = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const YC = 1.04, // the panels' middle line
    ZT = 0.74, // the trestles
    LATTE = 0.045,
    SP = 0.003, // the kerf
    D = 0.018;
  // flat: down the grain runs +x, up goes from panel to panel (as in gg/gg_fertigung_block.js)
  const LIEGT = q4(v3(0, 0, 1), v3(-1, 0, 0), v3(0, -1, 0));
  function bau(G, r, { XT }) {
    const P = r.P,
      K = P.kauf;
    if (!(K.teile > 1)) return null;
    const T = {
      XC: XT,
      n: K.teile,
      l: P.l / 1000,
      b: P.w / 1000,
      schicht: Math.ceil(P.platten / K.stueck), // so many panels lie on one another
      zahl: P.platten,
      halb: P.t / 2000,
      o: {},
    };
    T.g = new THREE.Group();
    T.g.userData.noMerge = true;
    for (const v of [-1, 1]) {
      const b = FSTOFF.gruppe(FMBLOCK.bock(0.62, 0.62, ZT), 'bock');
      setz(b, T.XC + v * 0.68, YC, 0);
      T.g.add(b);
    }
    T.g.add(setz(FSTOFF.gruppe(FMBLOCK.latten(T.n * T.l - 0.1, T.b * 0.56, LATTE), 'latten'), T.XC, YC, ZT));
    const S = FMBLOCK.kreissaege();
    T.schiene = FSTOFF.gruppe(FMBLOCK.schiene(T.b + 0.42), 'schiene');
    T.saege = FSTOFF.gruppe(S, 'saege');
    T.blatt = FSTOFF.gruppe(S, 'blatt');
    T.saege.add(T.blatt);
    T.blatt.position.set(0, FMBLOCK.ACHSE, 0);
    // both hands: one at the handle behind, one at the knob in front
    T.saege.userData.ghBox = {
      c: v3(0.03, 0.2, 0.02),
      a: [v3(0, 0, -1), v3(1, 0, 0), v3(0, 1, 0)],
      h: [0.16, 0.02, 0.018],
    };
    T.saege.userData.pkt = { lokal: true, oben: true, l: [0.03, 0.155, -0.1], r: [0.03, 0.2, 0.11] };
    // the panels' end: there the other one holds
    T.ende = new THREE.Object3D();
    T.ende.userData.ghBox = {
      c: v3(0, 0, 0),
      a: [v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0)],
      h: [T.b / 2 - 0.03, 0.05, 0.03],
    };
    T.ende.userData.pkt = { lokal: true, l: [0, 0, -0.15], r: [0, 0, 0.15] };
    // what is left over: pieces nobody needs for this block
    T.rest = Array.from({ length: T.schicht * T.n - P.platten }, () => {
      const m = r.platten[0].children[0].clone(),
        h = new THREE.Group();
      h.userData.noMerge = true;
      h.add(m);
      T.g.add(h);
      return h;
    });
    T.g.add(T.schiene, T.saege, T.ende);
    G.add(T.g);
    return T;
  }
  // two rounds of 1: the upper three panels, then the lower ones. In each: rail down, first cut, over to the next, second cut
  const RUNDE = [0.07, 0.1, 0.4, 0.5, 0.56, 0.88]; // rail lies, cut 1 from, to, rail lies again, cut 2 from, to
  function stelle(T, r, u) {
    if (!T) return false;
    T.g.visible = u !== null;
    if (u === null) return false;
    const O = T.o,
      runde = u < 0.5 ? 0 : 1,
      v = clamp(u * 2 - runde, 0, 1),
      unten = Math.max(0, T.schicht - 3), // the lower ones wait for the second round
      z0 = ZT + LATTE,
      // a joint is no gap before the saw was there
      spalt = (s, j) => (!runde && s < unten ? 0 : v > RUNDE[j ? 5 : 2] - 0.01 ? SP : 0),
      // where the pieces lie: column by column, layer on layer – and a layer never lies quite on the one below
      platz = (j, im, h) => {
        const s = T.schicht - 1 - Math.floor(j / T.n),
          c = j % T.n,
          e = (((s * 7 + 3) % 5) - 2) * 0.0013;
        let x = T.XC - (T.n * T.l) / 2 + (c + 1) * T.l;
        for (let q = 0; q < T.n - 1; q++) x += (spalt(s, q) * (c > q ? 1 : -1)) / 2;
        ort(x + e * 0.6, YC + e, z0 + s * D - im, h.position);
        h.quaternion.copy(LIEGT);
      };
    // (the later pile grows from below: what was cut first lies there already while the rest is sawn; gg_fertigung_block.js has put it there)
    for (const [i, h] of r.platten.entries()) {
      const j = T.zahl - 1 - i;
      if (runde && T.schicht - 1 - Math.floor(j / T.n) >= unten) continue;
      h.visible = true;
      platz(j, i * D - T.halb, h);
    }
    for (const [i, h] of T.rest.entries()) platz(T.zahl + i, -T.halb, h);
    const lagen = runde ? unten : T.schicht,
      top = z0 + lagen * D,
      zwei = v > RUNDE[2] + 0.02,
      k = lauf(v, ...(zwei ? [RUNDE[4], RUNDE[5]] : [RUNDE[1], RUNDE[2]])),
      x = T.XC + ((zwei ? teil(v, RUNDE[2] + 0.02, RUNDE[3]) : 0) * (T.n - 2) - (T.n / 2 - 1)) * T.l, // the joint it stands on
      hub = 0.12 * sin(PI * lauf(v, RUNDE[2] + 0.01, RUNDE[3])) + 0.14 * (1 - teil(v, 0, RUNDE[0])) + 0.12 * teil(v, 0.92, 1); // prettier-ignore
    Object.assign(O, { x, k, runde, z: top, saegt: k > 0.03 && k < 0.95 && hub < 0.002, an: v > 0.05 && v < 0.93 });
    // away from the one who stands between the table and the trestles
    O.y = mix(YC - T.b / 2 - 0.13, YC + T.b / 2 + 0.05, k);
    ort(x, YC, top + hub, T.schiene.position);
    ort(x, O.y, top + hub + 0.0045, T.saege.position);
    if (O.saegt) T.blatt.rotation.x -= 0.9;
    ort(T.XC - (T.n * T.l) / 2, YC, z0 + (lagen * D) / 2, T.ende.position);
    return true;
  }
  const WER = [{}, {}];
  function leute(T, dt) {
    const O = T.o,
      [F, C] = WER;
    Object.assign(F, { x: O.x + 0.02, y: Math.min(YC - T.b / 2 - 0.3, O.y - 0.5), az: 0, an: [O.x, YC, O.z], e: T.saege, pkt: T.saege.userData.pkt }); // prettier-ignore
    Object.assign(C, { x: T.XC - (T.n * T.l) / 2 - 0.36, y: YC, az: 90, an: [O.x, O.y, O.z], e: T.ende, pkt: T.ende.userData.pkt }); // prettier-ignore
    return GGFZWEI.arbeit(T.g.parent, WER, dt);
  }
  function blick(T, u) {
    const O = T.o;
    return O.runde
      ? [[T.XC + 1.75 - 0.2 * u, YC + 1.35, 1.75], [T.XC + 0.1, YC - 0.1, O.z - 0.02], 48, 'teil2']
      : [
          [T.XC - 0.95 + 0.35 * glatt(u * 2), YC + 1.45, 1.55],
          [T.XC - 0.12 + 0.2 * glatt(u * 2), YC - 0.05, O.z],
          48,
          'teil1',
        ];
  }
  const TON = {};
  const ton = T => Object.assign(TON, { an: T.o.an, rpm: T.o.an ? 4600 : 0, schneiden: 24, last: T.o.saegt ? 0.6 : 0.05, v: 700, sauger: false, pumpe: false, nah: 0.8 }); // prettier-ignore
  const _s = [0, 0, 0];
  const span = T => {
    if (!T || !T.o.saegt || !T.g.visible) return null;
    _s[0] = T.o.x + 0.03;
    _s[1] = T.o.y - 0.1;
    _s[2] = T.o.z + 0.03;
    return _s;
  };
  const wo = T => (T ? { runde: T.o.runde, k: T.o.k, saegt: !!T.o.saegt } : null);
  return { bau, stelle, leute, blick, ton, span, wo };
})();
window.GGFTEIL = GGFTEIL;
