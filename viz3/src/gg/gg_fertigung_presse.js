// ===================== V29b: the block under pressure – with today's clamps or in the frame (GGFPRESSE) =====================
// Falko, 24.12.2026, 12:15: „Wir nutzen nur Schraubzwingen bisher und eben sowas wie seitliche kleine Mini-Balken, die wir von allen Seiten aufpressen … wenn dir was anderes
// einfällt, was sehr kostengünstig und einfach ist und praktisch, dann gib das gerne als Option mit“. So the story of gg/gg_fertigung_block.js can do both: five small beams with
// ten clamps on a low table, or the frame of plates, timbers and ten threaded rods (V29a, fert/fert_presse.js). In either the panels lie in a fixed corner and two battens in front
// keep them from sliding on the wet glue. The parts: fert/fert_mod_block.js.
//   GGFPRESSE.bau(G, P, art, ort)          builds it into G: art 'zwingen' | 'rahmen', ort = { XT, YT the table, XA, YA the pile beside it } → R with
//                                          auflage: how high the panels lie, oben: their upper face, halt: how high the corner reaches
//   GGFPRESSE.stelle(R, S, nach, griff)    this moment; sets S.traegt, .mass, .key, .zwei (who holds what: gg/gg_fertigung_block.js) and S.kraft: how tight each beam is
//                                          n: V58, so many panels lie just now (the first half of a high block): beams and clamps come down to them, corner and battens are lower ones,
//                                          tausch: 0 … 1 the high corner takes the place of the low one
//   GGFPRESSE.blick(R, s, u)               from where one looks: [eye, aim, angle, shot], or null when the step is not here
import * as THREE from 'three';
import { FMBLOCK } from '../fert/fert_mod_block.js';
import { FPRESSE } from '../fert/fert_presse.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFPRESSE = (() => {
  const { min, max, PI } = Math,
    { clamp, glatt, teil, mix, v3, ort, q4, AUFRECHT, setz, bogen, viele, ausNetz } = GGFKIT,
    Q = FPRESSE.M,
    HV = 0.66, // the stand behind the table: there the panels wait, later the corner lies on it. So high, and so far behind that somebody has room between them
    YV = 1.36,
    ZW = FMBLOCK.ZW,
    p1 = v3(),
    p2 = v3(),
    _q = new THREE.Quaternion(),
    _qm = new THREE.Quaternion(),
    _hl = v3(1, 1, 1),
    HOCH = v3(0, 1, 0),
    // a clamp that lies across the stack: its rail to the front, the jaws down
    QUER = q4(v3(-1, 0, 0), v3(0, 0, -1), v3(0, -1, 0));
  // beam after beam from the middle outwards, in front and behind at the same time: so nothing tilts. When it is beam b's turn, in shares of the step:
  // in the frame the first nut with one's own hands, then both from outside
  const MUTTER = Array.from({ length: 10 }, (_, j) => [j >> 1, j % 2 ? -1 : 1]),
    AN = [0.01, 0.18, 0.38, 0.58, 0.78],
    AB = [0.165, 0.37, 0.57, 0.77, 0.97],
    GANG = 0.045; // so long they are on their way to it (not to the first)
  function bau(G, P, art, o) {
    const w = P.w / 1000,
      t = P.t / 1000,
      r = Object.assign({ G, P, art, halt: t - 0.02, x: FPRESSE.wo(art, P.l) }, o), // (halt: the press is to press the panels, not the corner)
      { XT, YT, XA, YA } = o,
      dazu = L => L.forEach(v => G.add(v.G || v));
    r.leisten = viele(ausNetz(FMBLOCK.leiste(r.halt), 'leiste'), 2);
    if (art === 'zwingen') {
      G.add(setz(FSTOFF.gruppe(FMBLOCK.tisch(w), 'tisch'), XT, YT, 0));
      r.auflage = ZW.h + ZW.lauf + ZW.balken;
      r.oben = r.auflage + t;
      r.hoch = r.oben + ZW.balken;
      r.anschlag = FSTOFF.gruppe(FMBLOCK.anschlagZ(w, r.halt), 'anschlag');
      const B = FMBLOCK.klein(w),
        K = FMBLOCK.zwinge(t + 2 * ZW.balken),
        H = FMBLOCK.HALT,
        L = FMBLOCK.zwinge(w + 2 * (H.luft + H.leiste) + H.dick);
      r.balken = viele(ausNetz(B, 'klein'), 10);
      r.zwUnten = viele(ausNetz(K, 'zwinge'), 10);
      r.zwOben = viele(ausNetz(K, 'zwoben'), 10);
      r.quUnten = viele(ausNetz(L, 'zwinge'), 2);
      r.quOben = viele(ausNetz(L, 'zwoben'), 2);
      // where their hands go: the wooden handle of the spindle, and the jaw below it
      r.keys = [0, 1].map(() => {
        const k = new THREE.Object3D();
        GGFZWEI.zwinge(k);
        return k;
      });
      dazu([r.anschlag, r.leisten, r.balken, r.zwUnten, r.zwOben, r.quUnten, r.quOben, ...r.keys]);
      return r;
    }
    // ---- the frame: the table with its lower half, and its upper half in parts ----
    G.add(setz(FSTOFF.gruppe(FMBLOCK.unten(w, P.l), 'unten'), XT, YT, 0));
    r.auflage = FMBLOCK.TISCH.h + FMBLOCK.AUFBAU;
    r.oben = r.auflage + t; // the stack's upper face: there the upper plate comes to lie
    r.hoch = r.oben + FMBLOCK.AUFBAU;
    r.anschlag = FSTOFF.gruppe(FMBLOCK.anschlag(w, r.halt), 'anschlag');
    const O = FMBLOCK.oben(),
      ST = FMBLOCK.stange(2 * FMBLOCK.AUFBAU + t),
      KL = FMBLOCK.klemme();
    r.platteO = FSTOFF.gruppe(O, 'platte');
    r.laengsO = viele(ausNetz(O, 'laengs'), 2);
    r.balkenO = viele(ausNetz(O, 'balken'), 5);
    r.stangen = viele(ausNetz(ST, 'stange'), 10);
    r.scheiben = viele(ausNetz(ST, 'scheibe'), 10);
    r.muttern = viele(ausNetz(ST, 'mutter'), 10);
    r.klotz = viele(ausNetz(KL, 'klotz'), 2);
    r.keil = viele(ausNetz(KL, 'keil'), 2);
    r.keys = [0, 1].map(() => {
      const k = FSTOFF.gruppe(FMBLOCK.schluessel(), 'key');
      GGFZWEI.schluessel(k, FMBLOCK.GRIFF.l, FMBLOCK.GRIFF.h);
      return k;
    });
    const ab = setz(FSTOFF.gruppe(FMBLOCK.bock(Q.lang, Q.breit), 'bock'), XA, YA, 0);
    ab.rotation.y = PI / 2;
    dazu([
      r.anschlag,
      r.leisten,
      r.laengsO,
      r.balkenO,
      r.stangen,
      r.scheiben,
      r.muttern,
      r.klotz,
      r.keil,
      r.platteO,
      ...r.keys,
      ab,
    ]);
    return r;
  }
  // ---- which beam is under the hands: { b, x: where along the stack, k: how far with it, gang: 0 … 1 on the way to it }
  function dran(r, zu, X) {
    let b = 0;
    while (b < 4 && zu >= AN[b + 1]) b++;
    const gang = b ? clamp((zu - AN[b]) / GANG, 0, 1) : 1,
      a = AN[b] + (b ? GANG : 0);
    return { b, gang, k: clamp((zu - a) / (AB[b] - a), 0, 1), x: r.XT + mix(b ? X[b - 1] : 0, X[b], glatt(gang)) };
  }
  // how tight the end of beam b is: 0 … 1
  const zug = (b, j, nach) =>
    teil(nach('pressen'), AN[b] + (b ? GANG + 0.01 : 0.02), AB[b] - 0.012) * (1 - teil(nach('loesen'), 0.004 * j, 0.06 + 0.004 * j)); // prettier-ignore
  function stelle(r, S, nach, griff, n = r.P.platten, tausch = 0) {
    S.key = null;
    S.zwei = null;
    // (the panels that lie; the upper half of the clamps hangs so much lower)
    const t = (n * 18) / 1000;
    r.tief = r.P.t / 1000 - t;
    r.oben = r.auflage + t;
    r.hoch = r.oben + (r.art === 'zwingen' ? ZW.balken : FMBLOCK.AUFBAU);
    r.tausch = tausch;
    // how high corner and battens are, against the ones for the whole stack: V58, low ones for the first half – a beam would lie on the high ones
    r.maass = tausch > 0 ? 1 : (t - 0.02) / r.halt;
    r.anschlag.scale.y = r.maass;
    if (r.art === 'zwingen') zwingen(r, S, nach, griff);
    else rahmen(r, S, nach, griff);
  }
  // the corner goes to the stand behind the table (tausch: the high one comes from there in his arms, gg_fertigung_heute.js)
  const eckeStelle = (r, fort) => {
    r.anschlag.rotation.y = 0;
    bogen(ort(r.XT - 0.4 + r.P.l / 2000, r.YT, r.auflage, p1), ort(r.XT, r.YT - YV, HV, p2), fort, 0.3, r.anschlag.position); // prettier-ignore
  };
  // ---------------------------------------------------------------- today: small beams and clamps ----------------------------------------------------------------
  function zwingen(r, S, nach, griff) {
    const { XT, YT } = r,
      w = r.P.w / 1000,
      H = FMBLOCK.HALT,
      rt = nach('ausrichten'),
      um = nach('auflegen'),
      zu = nach('pressen'),
      los = nach('loesen'),
      fort = teil(los, 0.66, 1),
      hin = YT - w / 2 - H.luft - H.dick - H.leiste, // where the fixed jaws of the clamps across lie: at the ribs of the corner
      unten = ZW.h + ZW.lauf;
    // the corner stands there from the beginning; when all lie in it the battens come in front, a clamp across for each, only lightly. All of it goes with the clamps
    eckeStelle(r, fort);
    for (const [i, v] of [
      [0, 1],
      [1, -1],
    ]) {
      const da = teil(rt, i * 0.1, 0.36 + i * 0.1),
        zw = teil(rt, 0.44 + i * 0.12, 0.66 + i * 0.12) - teil(los, 0.44 + i * 0.05, 0.6 + i * 0.05),
        fest = teil(rt, 0.66 + i * 0.14, 0.84 + i * 0.14) - teil(los, 0.36, 0.46),
        x = XT + v * H.xz;
      ort(x, YT + w / 2 + 0.0006 + 0.42 * (1 - da), r.auflage - 0.25 * (1 - da), p1);
      bogen(p1, ort(x, YT - 0.7 + 0.06 * i, 0.1, p2), fort, 0.34, p1);
      r.leisten.setz(i, p1, AUFRECHT, da > 0.01 ? _hl.set(1, r.maass, 1) : 0.0001);
      ort(x, hin, r.oben + 0.017 + 0.36 * (1 - zw), p1);
      r.quUnten.setz(i, p1, QUER, zw > 0.01 ? 1 : 0.0001);
      p1.z -= 0.04 * (1 - fest); // (open: further to the front)
      r.quOben.setz(i, p1, QUER, zw > 0.01 ? 1 : 0.0001);
      if (da > 0.02 && da < 0.98 && fort === 0) {
        S.traegt = griff;
        ort(
          XT,
          YT + w / 2 + 0.015 + 0.42 * (1 - da),
          r.auflage - 0.25 * (1 - da) + (r.halt * r.maass) / 2,
          griff.position
        );
        griff.quaternion.copy(AUFRECHT);
        S.mass = { l: H.xz + 0.02, b: 0.015, m: (r.halt * r.maass) / 2, u: da };
      }
    }
    for (const v of [r.leisten, r.quUnten, r.quOben]) v.zahl(2);
    // five beams lie below from the beginning, five come on top, from the middle outwards; then a clamp at either end of each
    for (const [i, x] of r.x.entries()) {
      const an = teil(um, i * 0.13, i * 0.13 + 0.42) - teil(los, 0.34 + i * 0.05, 0.54 + i * 0.05);
      r.balken.setz(i, ort(XT + x, YT, unten, p1));
      bogen(ort(XT + x * 0.5, YT + 0.62, r.oben - 0.1, p1), ort(XT + x, YT, r.oben + 0.0002, p2), an, 0.2, p1);
      r.balken.setz(5 + i, p1, AUFRECHT, an > 0.01 ? 1 : 0.0001);
      if (i < 2 && an > 0.02 && an < 0.98 && los === 0) {
        S.traegt = griff;
        griff.position.copy(p1);
        griff.position.y += ZW.balken / 2;
        griff.quaternion.setFromAxisAngle(HOCH, PI / 2);
        S.mass = { l: w / 2 + 0.05, b: ZW.balken / 2, m: ZW.balken / 2, u: an };
      }
    }
    r.balken.zahl(10);
    for (const [j, [b, v]] of MUTTER.entries()) {
      const da = teil(zu, AN[b] - 0.005, AN[b] + 0.055) - teil(los, b * 0.06, 0.2 + b * 0.06),
        fest = zug(b, j, nach),
        q = v > 0 ? AUFRECHT : _q.set(0, 1, 0, 0);
      ort(XT + r.x[b], YT + v * (w / 2 + ZW.luft + 0.3 * (1 - da)), unten, p1);
      r.zwUnten.setz(j, p1, q, da > 0.02 ? 1 : 0.0001);
      p1.y += 0.03 * (1 - fest) - r.tief;
      r.zwOben.setz(j, p1, q, da > 0.02 ? 1 : 0.0001);
    }
    r.zwUnten.zahl(10);
    r.zwOben.zahl(10);
    if (zu > 0.001 && zu < 0.995 && los === 0) {
      const D = dran(r, zu, r.x),
        h = r.hoch + 0.18, // the middle of the handle
        y = w / 2 + ZW.luft - 0.055;
      for (const [i, k] of r.keys.entries()) {
        const v = i ? -1 : 1;
        ort(D.x, YT + v * y, h + 0.03 * (1 - D.k) + 0.05 * (1 - D.gang), k.position);
        k.rotation.y = i ? PI : 0;
      }
      S.zwei = { x: D.x, y, z: h, keys: r.keys, da: [true, true], geht: D.gang < 1 };
    }
    S.kraft = r.x.map((_, b) => (zug(b, 2 * b, nach) + zug(b, 2 * b + 1, nach)) / 2);
  }
  // ---------------------------------------------------------------- the frame ----------------------------------------------------------------
  const _sk = v3(1, 1, 1);
  function rahmen(r, S, nach, griff) {
    const { XT, YT, XA, YA } = r,
      los = nach('loesen'),
      w = r.P.w / 1000,
      H = FMBLOCK.HALT,
      um = nach('auflegen'),
      rt = nach('ausrichten'),
      zu = nach('pressen'),
      fort = teil(los, 0.7, 1),
      // piece by piece from the pile beside the table onto the stack, and the other way round back there: the plate lies on top of the pile, the beams lowest.
      // u: how high in the pile, h: how high above the upper face of the panels
      lage = (x, y, u, h, k, hub) =>
        bogen(ort(XA + x, YA + y, 0.09 + u, p1), ort(XT + x, YT + y, r.oben + h + 0.0002, p2), k, hub, p1);
    lage(0, 0, Q.balken + Q.laengs[1], 0, teil(um, 0.02, 0.26) - teil(los, 0.66, 0.84), 0.3);
    r.platteO.position.copy(p1);
    for (const [i, v] of [
      [0, 1],
      [1, -1],
    ]) {
      const k = teil(um, 0.2 + i * 0.05, 0.38 + i * 0.05) - teil(los, 0.54 + i * 0.04, 0.7 + i * 0.04);
      r.laengsO.setz(i, lage(0, v * w * Q.q, Q.balken, Q.platte, k, 0.26));
    }
    r.laengsO.zahl(2);
    const bz = Q.platte + Q.laengs[1],
      unten = FMBLOCK.TISCH.h,
      oben = r.oben + bz + Q.balken;
    for (let i = 0; i < 5; i++) {
      const k = teil(um, 0.36 + i * 0.055, 0.54 + i * 0.055) - teil(los, 0.34 + i * 0.05, 0.5 + i * 0.05);
      r.balkenO.setz(i, lage(r.x[i], 0, 0, bz, k, 0.24));
    }
    r.balkenO.zahl(5);
    for (const [j, [b, v]] of MUTTER.entries()) {
      const k = teil(um, 0.74 + j * 0.014, 0.87 + j * 0.014) - teil(los, 0.12 + j * 0.012, 0.28 + j * 0.012),
        da = k > 0.02 ? 1 : 0.0001,
        y = YT + v * (Q.y + 0.5 * (1 - k)),
        q = v > 0 ? AUFRECHT : _q.set(0, 1, 0, 0),
        // the nut: by hand down onto its steel while the rod is there, and a last bit with the key
        auf = 0.012 * (1 - teil(um, 0.86 + j * 0.01, 0.94 + j * 0.006)) + 0.012 * teil(los, 0.04, 0.12);
      r.stangen.setz(j, ort(XT + r.x[b], y, unten, p1), q, da);
      r.scheiben.setz(j, ort(XT + r.x[b], y, oben, p1), q, da);
      ort(XT + r.x[b], y, oben + auf, p1);
      r.muttern.setz(j, p1, _qm.setFromAxisAngle(HOCH, -(zug(b, j, nach) * 5 + auf * 400)), da);
    }
    for (const v of [r.stangen, r.scheiben, r.muttern]) v.zahl(10);
    // ---- so that nothing swims away: the corner from the beginning, now two battens in front, each with a wedge against its rod ----
    eckeStelle(r, fort);
    const y0 = YT + w / 2 + 0.0006 + H.leiste,
      luecke = YT + Q.y - Q.stange / 2 - y0, // between batten and rod
      block = max(0, luecke - FMBLOCK.KEIL),
      mitte = r.auflage + r.halt * r.maass * 0.5;
    for (const [i, v] of [
      [0, 1],
      [1, -1],
    ]) {
      const da = teil(rt, i * 0.1, 0.32 + i * 0.1),
        kl = teil(rt, 0.42 + i * 0.1, 0.62 + i * 0.1) - teil(los, 0.16 + i * 0.03, 0.3 + i * 0.03),
        ke = teil(rt, 0.6 + i * 0.12, 0.8 + i * 0.12) - teil(los, 0.1 + i * 0.03, 0.18 + i * 0.03),
        x = XT + v * H.x;
      // (between the rods it goes in from the end of the stack, there is room)
      ort(x + v * 0.3 * (1 - da), y0 - H.leiste + 0.12 * (1 - da), r.auflage - 0.12 * (1 - da), p1);
      bogen(p1, ort(x, YT - 0.7 + 0.06 * i, 0.1, p2), fort, 0.34, p1);
      r.leisten.setz(i, p1, AUFRECHT, da > 0.01 ? _hl.set(1, r.maass, 1) : 0.0001);
      ort(x + v * 0.26 * (1 - kl), y0, mitte + 0.04 * (1 - kl), p1);
      _sk.set(1, 1, block * 10);
      r.klotz.setz(i, p1, AUFRECHT, kl > 0.01 && block > 0.002 ? _sk : 0.0001);
      ort(x, y0 + block, mitte + 0.16 * (1 - ke), p1);
      _sk.set(1, 1, min(1, luecke / FMBLOCK.KEIL));
      r.keil.setz(i, p1, AUFRECHT, ke > 0.01 ? _sk : 0.0001);
      if (da > 0.02 && da < 0.98 && fort === 0) {
        S.traegt = griff;
        ort(
          x + v * 0.3 * (1 - da),
          y0 + 0.12 * (1 - da),
          r.auflage + r.halt * r.maass * 0.5 - 0.12 * (1 - da),
          griff.position
        );
        griff.quaternion.copy(AUFRECHT);
        S.mass = { l: 0.026, b: 0.015, m: (r.halt * r.maass) / 2, u: da };
      }
    }
    for (const v of [r.leisten, r.klotz, r.keil]) v.zahl(2);
    // ---- two keys go from beam to beam, two pulls at each ----
    const zeigt = zu > 0.001 && zu < 0.995 && los === 0;
    for (const k of r.keys) k.visible = zeigt;
    if (zeigt) {
      const { b, x, k, gang } = dran(r, zu, r.x),
        auf = (b ? 1 - teil(gang, 0.55, 1) : 1 - teil(k, 0, 0.1)) + (b < 4 ? teil(k, 0.93, 1) : 0),
        // back and forth: it ratchets on the way back
        hub = k * 2.6,
        zieht = hub % 1 < 0.64 ? glatt((hub % 1) / 0.64) : 1 - glatt(((hub % 1) - 0.64) / 0.36);
      for (const [i, q] of r.keys.entries()) {
        const v = i ? -1 : 1;
        ort(x, YT + v * Q.y, oben + 0.05 * auf, q.position);
        q.rotation.y = (i ? PI : 0) - 0.4 + 0.72 * zieht;
      }
      const selbst = b === 0 && S.kam === 'augen'; // (then one is the one in front)
      S.key = selbst ? r.keys[0] : null;
      S.zwei = { x, y: Q.y, z: oben + FMBLOCK.GRIFF.h, keys: r.keys, da: [!selbst, true], geht: gang < 1 };
    }
    S.kraft = r.x.map((_, b) => (zug(b, 2 * b, nach) + zug(b, 2 * b + 1, nach)) / 2);
  }
  // ---------------------------------------------------------------- the eye ----------------------------------------------------------------
  function blick(r, s0, u) {
    const s = { id: s0.id === 'ruhen' ? 'trocknen' : s0.id.replace(/-u$/, '') },
      { XT, YT, art, auflage, hoch } = r,
      t = r.P.t / 1000,
      zw = art === 'zwingen';
    if (s.id === 'auflegen')
      return zw
        ? [[XT - 0.85 + 0.25 * u, YT + 1.5, 1.6], [XT, YT + 0.05, r.oben - 0.05], 46, 'auf']
        : [[XT - 0.95 + 0.35 * u, YT + 1.95, 1.95], [mix(XT - 0.45, XT - 0.05, u), YT - 0.2, 0.82], 50, 'auf'];
    if (s.id === 'ausrichten')
      return [[XT - 1.0 + 0.3 * u, YT + 1.42, 1.3], [XT, YT + 0.1, auflage + t / 2], 46, 'recht'];
    if (s.id === 'pressen') {
      // the first nut with one's own hands, then from the end of the stack: one in front, one behind
      const nah = !zw && u < 0.175;
      return nah
        ? [[XT - 0.2, YT + Q.y + 0.5, hoch + 0.47], [XT - 0.13, YT + Q.y - 0.06, hoch - 0.02], 58, 'mutter']
        : [[XT + 2.35 - 0.25 * u, YT + 0.95 + 0.25 * u, 1.92], [XT - 0.1, YT + 0.12, zw ? 0.95 : 1.0], 48, 'presse'];
    }
    if (s.id === 'loesen') return [[XT - 1.15 + 0.25 * u, YT + 1.95, 1.85], [XT - 0.25, YT - 0.1, 0.78], 48, 'los'];
    if (s.id === 'trocknen')
      return [[XT - 0.85 + 1.2 * u, YT + 1.95, 1.62 + 0.1 * u], [XT, YT, auflage + t / 2.4], 44, 'trocken'];
    return null;
  }
  return { bau, stelle, blick, HV, YV };
})();
