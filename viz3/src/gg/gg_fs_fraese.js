// ===================== V39: the one who works at the router (GGFSFRAESE) =====================
// Falko, 24.12.2026, 21:36: „… ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende Bretter bauen …“ The router (gg/gg_fertigung_fraese.js) knows its program second by
// second; what a man does at it follows from that alone: he lays the blank into the corner, draws the clamps tight with a key, types in the measures, starts, steps back and
// watches, sucks the chips away, turns the board over, takes it out and looks at it. Everything from the moment t: one jumps to and fro in it.
// The machine's frame: metres, +x the left of the one who stands before it, +y the front, z up; a heading az: 0 to +y, 90 to +x, 180 to the machine.
//   const H = GGFSFRAESE.neu(prog, { arm, tisch: [x, y, z] })     once per program: where everything lies
//      .stelle(H, t, schau, board)   the moment t (schau: seconds since it is done, else -1; board: the object in his hands) → H.b0 { p: its middle, q: its turn, liegt: which side
//                             lies in the machine, 0 | 1 | null }, H.zu [right, rear clamps] 0 … 1, H.key, H.duese (where key and nozzle are), H.leute (as for GGFZWEI.arbeit),
//                             H.traegt (the board is in his hands), H.saugt; H.w beforehand: where the machine is (FBAHN.stelle)
//      .klemmt(H, i, t)       how far the right (0) or the rear (1) clamps are closed
//      .sekunden(s, arm)      so many seconds of the film a step wants at least, for a man to do it (0: no matter)      .film(s, prog)   and as a chapter of a longer one
//      H.neben                V52: he has other work meanwhile: { P: [[x, y] …] the way over there or back, az } – while the machine cuts H.leute[0] is null then, he is over there
//      .nocke(H)              the cam he turns just now { i, p, t: how far }, or null
//      .blick(H)              how one sees him at it just now: a name of .BLICKE, or null (nothing of his to be seen: the machine's own views, fert/fert_blick.js)
//      .BLICKE[name]          [[eye, aim, angle of view], others to fall back on …]
//   const Q = GGFSFRAESE.teile(G)      key, its block, the nozzle with its hose, in the rig G          Q.stelle(H)   Q.frei()
import * as THREE from 'three';
import { FMASS } from '../fert/fert_mass.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FTEILE } from '../fert/fert_mod_fraese_teile.js';
import { GGFKIT } from './gg_fertigung_kit.js';
export const GGFSFRAESE = (() => {
  const { clamp, teil, mix, v3 } = GGFKIT,
    { sin, cos, PI, min, max, hypot } = Math,
    D2R = PI / 180,
    { Z0, HB } = FMASS,
    X = v3(1, 0, 0),
    Y = v3(0, 1, 0);
  // ---------------------------------------------------------------- where he stands, where things wait ----------------------------------------------------------------
  const FRONT = 0.48, // the stand's front edge
    BILD = FTEILE.SCHIRM,
    // the keyboard under the screen (fert/fert_mod_fraese_gestell.js): its middle, its turn
    TAST = { p: [BILD.c[0] - sin(BILD.dreh) * 0.012, BILD.c[1] + cos(BILD.dreh) * 0.012, 0.9325], a: BILD.dreh, k: -0.1 }, // prettier-ignore
    BLOCK = [-0.13, 0.456], // the wooden block in front where the key stands
    HAKEN = [-0.437, 0.36, 0.735], // there hangs the nozzle, its mouth down
    HOSE = [-0.42, 0.22, 0.3], // its hose comes out of the stand here …
    BOGEN = [-0.7, 0.3, 0.3]; // … to this side: so it never lies across the table
  // a place on the keys (row j from the front, i from the left) in the machine's frame
  function taste(i, j, hoch = 0) {
    const x = 0.1235 - i * 0.0198 - (j % 2) * 0.002,
      y = 0.036 - j * 0.0176,
      z = 0.0092 + hoch,
      y1 = y * cos(TAST.k) - z * sin(TAST.k),
      z1 = y * sin(TAST.k) + z * cos(TAST.k),
      c = cos(TAST.a),
      s = sin(TAST.a);
    return [TAST.p[0] + x * c - y1 * s, TAST.p[1] + x * s + y1 * c, TAST.p[2] + z1];
  }
  // a place on the picture: u to the right, v up from its middle (metres), d before it
  const schirm = (u, v, d = 0) => [0, 1, 2].map(i => BILD.p[i] + BILD.r[i] * u + BILD.o[i] * v + BILD.n[i] * d);
  const START = [(430 / 512 - 0.5) * BILD.w, (0.5 - 222 / 320) * BILD.h]; // „Start“ (gg_fertigung_schirm.js)
  const nah = v => ((v % 360) + 360) % 360;
  function neu(prog, { arm = false, tisch = [-0.86, 0.3, FTEILE.TISCH.h] } = {}) {
    // (where an arm serves it: .stapel and .ablage { c, th } – the uppermost blank, the finished board on the little table – as gg_fertigung_arm.js knows them)
    const R = prog.R,
      [A, B] = prog.platz,
      q = FTEILE.klemmen(R.l, R.b).nocken,
      // the cams: from the front to the back at the right, then behind, the nearer one first
      rechts = q.x.map(e => [A[0] + e[0], A[1] + e[1]]).sort((a, b) => b[1] - a[1]),
      hinten = q.y.map(e => [A[0] + e[0], A[1] + e[1]]).sort((a, b) => a[0] - b[0]);
    const m = R.dicke / 2000,
      x = clamp(A[0] - 0.02, -0.02, 0.1);
    return {
      prog,
      arm,
      m,
      l: R.l / 1000,
      b: R.b / 1000,
      A: [A[0], A[1], Z0 + m],
      B: [B[0], B[1], Z0 + m],
      T: [tisch[0], tisch[1], tisch[2] + m],
      nocken: [...rechts, ...hinten],
      nr: rechts.length,
      // his places: before the little table, before the board, at the screen, a step back, out in the light
      O: {
        tisch: [tisch[0], tisch[1] + 0.22 + 0.27, 180],
        brett: [x, FRONT + 0.225, 180],
        schirm: [TAST.p[0] - sin(TAST.a) * 0.47, TAST.p[1] + cos(TAST.a) * 0.47, 180 - TAST.a / D2R],
        weg: [-0.38, FRONT + 0.98, 176],
        licht: [-0.42, FRONT + 0.92, 352],
      },
      b0: { p: [0, 0, 0], q: new THREE.Quaternion(), liegt: null },
      key: { p: [0, 0, 0], w: 0 },
      duese: { p: [0, 0, 0], d: [0, 0, 1], hand: false },
      zu: [0, 0],
      leute: [null, null],
      saugt: 0,
      stapel: null,
      ablage: null,
    };
  }
  // ---------------------------------------------------------------- the film's seconds ----------------------------------------------------------------
  const SEK = {
    start: 6,
    einlegen: 7.5,
    spannen: 7.5,
    eingeben: 7.5,
    loesen: 8,
    wenden: 9.5,
    entnehmen: 7.5,
    heim: 2.2,
  };
  const sekunden = (s, arm) => (arm ? (s.art === 'start' ? 8 : 0) : SEK[s.id] || SEK[s.art] || 0);
  // as a chapter of a longer film: all of it in a good minute, his hands briskly, the cutter in a time lapse
  const FILM = { start: 2.5, einlegen: 5.8, 'spannen-A': 6.4, eingeben: 5.6, 'loesen-A': 7, wenden: 7.6, 'spannen-B': 6.6, 'loesen-B': 5.2, entnehmen: 5.4, 'heim-A': 1.7, heim: 1.7 }; // prettier-ignore
  const kommtVon = (P, s) => {
    const v = P.schritte[P.schritte.indexOf(s) - 1]; // (his hands were at it just before)
    return !!v && !!v.hand;
  };
  function film(s, prog) {
    if (prog.arm && s.art !== 'bahn' && s.art !== 'wechsel') return s.arm ? (s.art === 'mensch' ? 7 : 0.8) : s.art === 'start' ? 6 : 1.2; // prettier-ignore
    // (V52: he comes back from the bench)
    if (s.art === 'heim' && prog.nebenan) return max(1.7, prog.nebenan / 1.7 + 0.3);
    if (FILM[s.id]) return FILM[s.id];
    // (what takes longer in the shop does so here too, but not as much; right after „Start“ one sees him step back)
    if (s.art === 'wechsel') return kommtVon(prog, s) ? max(1.9, (prog.nebenan || 0) / 1.7 + 0.5) : 0.7;
    // (V52: somebody works beside it: long enough to see what he does)
    return (0.8 + 0.085 * Math.sqrt(s.t)) * (prog.nebenan ? 1.5 : 1);
  }
  // ---------------------------------------------------------------- the clamps ----------------------------------------------------------------
  // the windows of the cams in a step: [from, to] of its time; what comes after them in it
  const folgt = (P, s) => P.schritte[P.schritte.indexOf(s) + 1];
  const startet = (P, s) => s.art === 'spannen' && folgt(P, s) && folgt(P, s).art !== 'eingeben';
  const fenster = (P, s) => (s.art === 'loesen' ? [0.07, 0.46] : startet(P, s) ? [0.07, 0.62] : [0.08, 0.84]);
  // how far cam i is turned in its step at u
  function gedreht(H, s, u, i) {
    const [a, b] = fenster(H.prog, s),
      n = H.nocken.length,
      v = ((u - a) / (b - a)) * n - i;
    return teil(v, 0.42, 0.78);
  }
  const schritt = (H, id) => H.prog.schritte.find(q => q.id === id);
  function klemmt(H, seite, t) {
    let k = 0;
    for (const [id, v] of [
      ['spannen-A', 1],
      ['loesen-A', -1],
      ['spannen-B', 1],
      ['loesen-B', -1],
    ]) {
      // prettier-ignore
      const s = schritt(H, id);
      if (!s) continue;
      const u = clamp((t - s.t0) / s.t, 0, 1);
      if (u <= 0) break;
      const [a, b] = seite ? [H.nr, H.nocken.length] : [0, H.nr];
      let g = 0;
      for (let i = a; i < b; i++) g += gedreht(H, s, u, i) / (b - a);
      k += v * g;
    }
    return k;
  }
  // ---------------------------------------------------------------- the board ----------------------------------------------------------------
  const _q = new THREE.Quaternion();
  // lying it looks as in the machine: its length to him; psi: turned with him (degrees), kipp: its far end up (rad), roll: about its own length
  function lage(b, x, y, z, { psi = 0, kipp = 0, roll = 0 } = {}, liegt = null) {
    b.p[0] = x;
    b.p[1] = y;
    b.p[2] = z;
    b.liegt = liegt;
    b.q
      .setFromAxisAngle(Y, -psi * D2R)
      .multiply(_q.setFromAxisAngle(X, -kipp))
      .multiply(_q.setFromAxisAngle(Y, PI / 2))
      .multiply(_q.setFromAxisAngle(X, -roll));
    return b;
  }
  // before his chest: d ahead, z high
  function trage(H, w, d, z, o = {}) {
    const a = w.az * D2R;
    return lage(H.b0, w.x + sin(a) * d, w.y + cos(a) * d, z, Object.assign({ psi: w.az - 180 }, o));
  }
  const zwischen = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
  // from place to place, turning a little into the way he goes
  function gehe(w, a, b, k, dreh = 0) {
    w.x = mix(a[0], b[0], k);
    w.y = mix(a[1], b[1], k);
    w.az = nah(mix(a[2], b[2], k) + dreh * sin(PI * k));
    return w;
  }
  // ---------------------------------------------------------------- his hands ----------------------------------------------------------------
  // round the key's cross handle from above, turned with it
  function amSchluessel(p, w) {
    const c = cos(w),
      s = sin(w),
      um = (x, y, z) => [x * c - y * s, x * s + y * c, z];
    return { p: [p[0], p[1], p[2] + 0.083], art: 'greif', r: 0.0085, f: um(0.1, -0.8, -0.6), n: um(0, 0.6, -0.8) };
  }
  const flach = (x, y, z, f = [-0.3, -0.95, 0]) => ({ p: [x, y, z], art: 'flach', f, n: [0, 0, -1] });
  // the key goes from cam to cam; before and after it stands in its block
  function schluessel(H, s, u) {
    const [a, b] = fenster(H.prog, s),
      n = H.nocken.length,
      K = H.key,
      ruht = [BLOCK[0], BLOCK[1], HB + 0.014],
      ort = i => (i < 0 || i >= n ? ruht : [H.nocken[i][0], H.nocken[i][1], Z0 + 0.012]),
      lose = s.art === 'loesen' ? -1 : 1;
    // up out of the block, over, down into the first cam …
    const v = ((u - a) / (b - a)) * n,
      i = clamp(Math.floor(v), 0, n - 1),
      f = clamp(v - i, 0, 1);
    let p, w, h;
    if (v < 0) {
      p = ruht;
      w = 0;
      h = 0.05 * teil(u, a * 0.55, a);
    } else if (v < n) {
      const von = ort(i - 1),
        k = teil(f, 0, 0.34);
      p = zwischen(von, ort(i), k);
      h = 0.05 + 0.05 * sin(PI * k) - 0.05 * teil(f, 0.3, 0.42) + 0.05 * teil(f, 0.8, 1);
      w = lose * (0.55 * teil(f, 0, 0.3) - 1.25 * teil(f, 0.42, 0.78) + 0.7 * teil(f, 0.82, 1));
    } else {
      const k = teil(u, b, b + 0.07);
      p = zwischen(ort(n - 1), ruht, k);
      h = 0.05 + 0.05 * sin(PI * k) - 0.05 * teil(u, b + 0.06, b + 0.09);
      w = 0;
    }
    K.p = [p[0], p[1], p[2] + h];
    K.w = w;
    return { haelt: u < b + 0.1, i, v, n, fertig: b + 0.1 };
  }
  // the cam under the key just now, how far he is with it (for the hands of one who looks through his eyes), or null
  function nocke(H) {
    const { s, u, prog } = H;
    if (!s || (s.art !== 'spannen' && s.art !== 'loesen')) return null;
    const [a, b] = fenster(prog, s),
      v = ((u - a) / (b - a)) * H.nocken.length,
      i = Math.floor(v);
    return v < 0 || i >= H.nocken.length ? null : { i, p: [...H.nocken[i], Z0 + 0.012], t: v - i };
  }
  // ---- one's own two hands on the board: its left and right long edge (its own frame), and what of it a hand can go round ----
  const griffe = (H, um = 0, vor = 0.05) => {
    const e = um ? -1 : 1;
    return { l: [vor, 0, (e * H.b) / 2], r: [vor, 0, (-e * H.b) / 2], lokal: true };
  };
  const PKT = { H: null }; // (kept: a new object would make the hands take hold anew)
  // lying on something it has no room below for fingers: flat hands press it from both sides, until it is a hand's breadth up; z: what it lies on
  function seite(H, v, z) {
    const p = H.b0.p;
    return {
      p: [p[0] + v * (H.b / 2 + 0.004), p[1] + 0.05, max(p[2], z + 0.043)],
      art: 'flach',
      f: [-0.06 * v, -0.98, -0.18],
      n: [-v, 0, 0],
    };
  }
  function fasse(H, w, z, brett, nr) {
    H.traegt = true;
    if (H.b0.p[2] - H.m > z + 0.05) {
      w.e = brett;
      w.pkt = PKT[nr];
      return;
    }
    w.hand.L = seite(H, 1, z);
    w.hand.R = seite(H, -1, z);
  }
  // ---------------------------------------------------------------- the moment ----------------------------------------------------------------
  const W = { x: 0, y: 0, az: 180, an: null, e: null, pkt: null, hand: { L: null, R: null }, tut: null };
  function stelle(H, t, schau = -1, brett = null) {
    H.traegt = false;
    moment(H, t, schau, brett);
    return H;
  }
  function moment(H, t, schau, brett) {
    const P = H.prog,
      w = W,
      { O, A, B, T, m } = H,
      b = H.b0,
      top = Z0 + 2 * m;
    let s = P.schritte[P.schritte.length - 1];
    for (const q of P.schritte) if (q.t0 <= t) s = q; // prettier-ignore
    const u = schau >= 0 ? 1 : clamp((t - s.t0) / s.t, 0, 1);
    H.s = s;
    H.u = u;
    H.schau = schau;
    H.zu[0] = klemmt(H, 0, t);
    H.zu[1] = klemmt(H, 1, t);
    H.saugt = 0;
    H.key.p = [BLOCK[0], BLOCK[1], HB + 0.014];
    H.key.w = 0;
    ruhtDuese(H);
    w.e = w.pkt = w.tut = null;
    w.hand.L = w.hand.R = null;
    w.eilt = false;
    if (PKT.H !== H) Object.assign(PKT, { H, a: griffe(H), b: griffe(H, 1), nurL: null, q: null, q2: null });
    // where the board lies when nobody has it in his hands
    const war = id => {
      const q = schritt(H, id);
      return !!q && t >= q.t0 + q.t;
    };
    if (war('wenden')) lage(b, ...B, { roll: PI }, 1);
    else if (war('einlegen')) lage(b, ...A, {}, 0);
    else lage(b, ...T, {});
    // it lies on something z high, or it is in the air
    const halt = (nr, z) => fasse(H, w, z, brett, nr);
    H.leute[0] = w;
    if (H.arm) return amMagazin(H, w, s, u, brett);
    if (schau >= 0) return ansehen(H, w, schau, halt);
    if (s.id === 'start') {
      // the button on the screen: the axes look for their zero; meanwhile over to the blank
      const k = teil(u, 0.42, 0.86);
      gehe(w, O.schirm, O.tisch, k, 40);
      w.az = nah(mix(O.schirm[2], 180, teil(u, 0.42, 0.6)) + 62 * sin(PI * k));
      if (u < 0.3) tippt(w, START, u < 0.06 ? 0.03 : 0.03 * teil(u, 0.14, 0.2) + 0.03 * (1 - teil(u, 0.06, 0.11)));
      w.an = u < 0.2 ? schirm(...START) : u < 0.45 ? [0, -0.2, 1.05] : [T[0], T[1], T[2]];
    } else if (s.id === 'einlegen') einlegen(H, w, u, halt);
    else if (s.art === 'spannen' || s.art === 'loesen') {
      const seite = s.id.endsWith('A') ? A : B,
        q = schluessel(H, s, u);
      gehe(w, O.brett, O.brett, 0);
      const K = H.key.p;
      if (q.haelt) w.hand.R = amSchluessel(K, H.key.w);
      // the left one presses the board into its corner, and bears him when he reaches far
      if (u < q.fertig) w.hand.L = flach(seite[0] + H.b * 0.24, seite[1] + H.l * 0.2, top + 0.001);
      w.an = [K[0], K[1], K[2]];
      if (u >= q.fertig) {
        if (s.art === 'loesen') saugen(H, w, clamp((u - q.fertig) / (1 - q.fertig), 0, 1), seite, top);
        else if (startet(P, s)) starten(H, w, clamp((u - q.fertig) / (1 - q.fertig), 0, 1));
        else {
          w.an = [seite[0], seite[1], top];
        }
      }
    } else if (s.art === 'eingeben') eingeben(H, w, u);
    else if (s.id === 'wenden') wenden(H, w, u, halt);
    else if (s.id === 'entnehmen') entnehmen(H, w, u, halt);
    else zuschauen(H, w, s, u);
  }
  // ---- the blank: from the little table into the corner ----
  function einlegen(H, w, u, halt) {
    const { O, A, T } = H,
      hoch = teil(u, 0.09, 0.24),
      k = teil(u, 0.2, 0.55),
      ab = teil(u, 0.55, 0.78),
      schub = teil(u, 0.81, 0.9),
      N = [A[0] - 0.022, A[1] - 0.022, A[2]];
    gehe(w, O.tisch, [O.brett[0], O.brett[1] + 0.12, 180], k);
    w.az = nah(180 - 58 * sin(PI * min(1, k * 1.12)));
    w.y += (0.2 + 0.7 * max(0, H.l - 0.36)) * sin(PI * k) + 0.7 * max(0, H.l - 0.36) * k * (1 - ab) - 0.12 * ab;
    // before his chest while he walks
    const c = trage(H, w, 0.4, 1.03, { kipp: 0.14 * hoch * (1 - ab) }).p.slice();
    let p = zwischen(T, c, hoch);
    if (ab > 0) p = zwischen(c, N, ab);
    p[2] += 0.05 * sin(PI * hoch) * (hoch < 1 ? 1 : 0);
    if (u > 0.8) p = zwischen(N, A, schub);
    lage(H.b0, p[0], p[1], p[2], { psi: w.az - 180, kipp: 0.14 * hoch * (1 - ab) }, u > 0.79 ? 0 : null);
    if (u < 0.93) halt('a', u < 0.4 ? T[2] - H.m : Z0);
    else {
      // once more pressed home, flat hands
      w.hand.R = flach(A[0] - H.b * 0.2, A[1] + H.l * 0.1, A[2] + H.m + 0.001, [0.25, -0.95, 0]);
      w.hand.L = flach(A[0] + H.b * 0.24, A[1] + H.l * 0.2, A[2] + H.m + 0.001);
    }
    w.an = p;
  }
  // a finger of the right hand on the picture, h before it
  function tippt(w, [u, v], h) {
    w.hand.R = { p: schirm(u, v, h), art: 'spitz', f: [-BILD.n[0], -BILD.n[1], 0.12], n: [0.1, 0.15, -1] };
    return w;
  }
  // ---- to the screen, „Start“ ----
  function starten(H, w, k) {
    const { O } = H;
    gehe(w, O.brett, O.schirm, teil(k, 0.0, 0.5));
    if (k > 0.12) tippt(w, START, 0.05 * (1 - teil(k, 0.55, 0.74)) + 0.05 * teil(k, 0.82, 0.95));
    w.an = schirm(...START);
  }
  // ---- the measures ----
  const REIHE = d => (d === 0 ? 10 : d);
  function eingeben(H, w, u) {
    const { O, prog } = H,
      R = prog.R;
    gehe(w, O.brett, O.schirm, teil(u, 0, 0.13));
    w.an = u < 0.84 ? [TAST.p[0], TAST.p[1], TAST.p[2] + 0.08] : schirm(...START);
    // key after key, as the fields fill on the screen (gg_fertigung_schirm.js): field i from i / 3.6 to (i + 1) / 3.6 of the time
    const L = [R.l, R.b, R.h].flatMap((v, i) => {
      const z = String(v).replace('.', ',');
      return [
        ...[...z].map((c, j) => [(i + (j + 0.5) / z.length) / 3.6, c === ',' ? [8, 1] : [REIHE(+c), 4]]),
        [(i + 0.98) / 3.6, [12, 2]],
      ];
    });
    if (u < 0.85) {
      const n = L.findIndex(q => q[0] > u),
        j = n < 0 ? L.length - 1 : n,
        b = L[j],
        a = L[j - 1] || [0.03, [7, 3]],
        k = clamp((u - a[0]) / max(1e-3, b[0] - a[0]), 0, 1),
        g = teil(k, 0.15, 0.7),
        A = taste(...a[1]),
        B = taste(...b[1]),
        p = n < 0 ? taste(...b[1], 0.03) : zwischen(A, B, g);
      p[2] += n < 0 ? 0 : 0.022 * min(teil(k, 0, 0.25), 1 - teil(k, 0.78, 1));
      w.hand.R = { p, art: 'spitz', f: [0.42, -0.72, -0.5], n: [-0.1, -0.2, -0.9] };
    } else tippt(w, START, 0.05 * (1 - teil(u, 0.86, 0.9)) + 0.05 * teil(u, 0.93, 0.97));
    // the left hand rests at the tray's edge
    const l = taste(1.2, -0.6, 0.012);
    w.hand.L = { p: l, art: 'locker', f: [0.2, -0.95, -0.15], n: [0, 0, -1] };
  }
  // ---- a step back, hands off: it works alone ----
  // V52: along a way with corners, k of it; he looks where he goes, at its end where he shall look
  function entlang(w, N, k) {
    const P = N.P;
    let m = P.reduce((n, p, i) => n + (i ? hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0) * k,
      i = 1;
    for (; i < P.length - 1; i++) {
      const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      if (m <= l) break;
      m -= l;
    }
    const a = P[i - 1],
      b = P[i] || a,
      l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    w.x = mix(a[0], b[0], min(1, m / l));
    w.y = mix(a[1], b[1], min(1, m / l));
    w.az = k > 0.985 ? N.az : undefined;
  }
  function zuschauen(H, w, s, u) {
    const { O, prog } = H,
      N = H.neben;
    // V52 (Falko, 27.12.2026: „Er muss ja nicht bloß zuschauen.“): over to the board before, back when the spindle is home
    if (N) {
      if (s.art !== 'heim' && !kommtVon(prog, s)) H.leute[0] = null;
      else {
        entlang(w, N, clamp((u - 0.05) / 0.93, 0, 1));
        w.an = u > 0.75 ? N.an : null;
      }
      return;
    }
    if (s.art === 'heim') gehe(w, O.weg, O.brett, teil(u, 0.1, 1), 0);
    else if (kommtVon(prog, s)) gehe(w, O.schirm, O.weg, teil(u, 0.04, 0.8), 14);
    else gehe(w, O.weg, O.weg, 0);
    w.an = [H.w ? H.w.x : 0, H.w ? H.w.y : -0.2, Z0 + 0.08];
  }
  // ---- the chips: table, stop and clamps ----
  function ruhtDuese(H) {
    const D = H.duese;
    D.p = [HAKEN[0], HAKEN[1], HAKEN[2] - 0.3];
    D.d = [0, 0, 1];
    D.hand = false;
  }
  function saugen(H, w, k, platz, top) {
    const { O } = H,
      D = H.duese,
      x0 = platz[0] - H.b / 2,
      y0 = platz[1] - H.l / 2,
      y1 = platz[1] + H.l / 2,
      R = [HAKEN[0], HAKEN[1], HAKEN[2] - 0.3],
      // along the right edge to the back, over the board to its front, to the corner
      L = [[x0 - 0.13, y1 - 0.02, Z0 + 0.006], [x0 - 0.09, y0 + 0.02, Z0 + 0.006], [x0 + 0.05, y0 - 0.05, Z0 + 0.006], [x0 + H.b * 0.7, y0 + H.l * 0.35, top + 0.004], [x0 + 0.03, y1 - 0.09, top + 0.004], [x0 + H.b * 0.8, y1 + 0.045, Z0 + 0.014], [x0 - 0.12, y1 + 0.02, Z0 + 0.006]], // prettier-ignore
      hin = teil(k, 0.06, 0.24),
      zur = teil(k, 0.84, 0.97),
      f = clamp((k - 0.24) / 0.6, 0, 1) * (L.length - 1),
      i = min(L.length - 2, Math.floor(f)),
      p = zwischen(L[i], L[i + 1], teil(f - i, 0, 1));
    gehe(w, O.brett, [O.brett[0] - 0.14, O.brett[1] + 0.02, 180], min(teil(k, 0, 0.12), 1 - teil(k, 0.9, 1)));
    const q = hin < 1 ? zwischen(R, L[0], hin) : zur > 0 ? zwischen(L[L.length - 1], R, zur) : p,
      a = min(hin, 1 - zur);
    q[2] += 0.3 * sin(PI * (hin < 1 ? hin : zur));
    D.p = q;
    // the tube leans towards him, a little to the right
    const d = [-0.42 * a, 0.62 * a, mix(1, 0.7, a)],
      n = hypot(...d);
    D.d = d.map(v => v / n);
    D.hand = k > 0.04 && k < 0.985;
    if (D.hand) {
      const g = 0.27;
      H.griff = q.map((v, j) => v + D.d[j] * g);
      w.hand.R = { p: H.griff, art: 'greif', r: 0.017, f: [0.35, -0.8, -0.45], n: [0.8, 0.25, -0.35] }; // prettier-ignore
      H.saugt = k > 0.2 && k < 0.88 ? 1 : 0;
    }
    // (the nozzle hangs again: on to the board)
    else if (k > 0.5) w.hand.R = seite(H, -1, Z0);
    w.hand.L = flach(platz[0] + H.b * 0.3, platz[1] + H.l * 0.36, top + 0.001);
    w.an = q;
  }
  // ---- over with it: up before his chest, round about its own length between bottom hand and top hand, down again ----
  function wenden(H, w, u, halt) {
    const { O, A, B } = H,
      zurueck = teil(u, 0.1, 0.3) - teil(u, 0.7, 0.88),
      auf = teil(u, 0.07, 0.3),
      kipp = (PI / 2) * (teil(u, 0.12, 0.32) - teil(u, 0.68, 0.86)),
      roll = PI * teil(u, 0.44, 0.6),
      ab = teil(u, 0.68, 0.89),
      N = [B[0] - 0.022, B[1] - 0.022, B[2]];
    gehe(w, O.brett, [O.brett[0], O.brett[1] + 0.2, 180], zurueck);
    const hoch = max(1.17, 0.94 + H.l / 2),
      C = [w.x, w.y - 0.37, hoch];
    let p = ab > 0 ? zwischen(C, N, ab) : zwischen(A, C, auf);
    if (u > 0.9) p = zwischen(N, B, teil(u, 0.905, 0.955));
    lage(H.b0, p[0], p[1], p[2], { kipp, roll }, u > 0.895 ? 1 : null);
    w.an = p;
    // the side edges – below and above – the side edges again (they have changed sides)
    const unten = u > 0.34 && u < 0.64,
      oben = u > 0.39 && u < 0.61;
    if (u < 0.965) halt(u < 0.5 ? 'a' : 'b', Z0);
    if (unten)
      w.hand.R = { p: [p[0], p[1], p[2] - H.l / 2 - 0.004], art: 'flach', f: [0.25, -0.95, 0.1], n: [0, 0, 1] };
    if (oben) {
      // the upper hand turns it, half a turn in two goes
      const d = roll < PI / 2 ? roll - 0.7 : roll - PI + 0.7;
      w.hand.L = { p: [p[0], p[1], p[2] + H.l / 2 + 0.012], art: 'locker', f: [-0.6 * cos(d) - 0.8 * sin(d) * 0.6, -0.8 * cos(d) * 0.9 + 0.5 * sin(d), -0.25], n: [0, 0, -1] }; // prettier-ignore
    }
    if (unten && oben) w.e = null;
    else if (unten) w.pkt = Object.assign(PKT.nurL || (PKT.nurL = { lokal: true }), { l: (u < 0.5 ? PKT.a : PKT.b).l });
    if (u >= 0.965) {
      w.hand.R = flach(B[0] - H.b * 0.2, B[1] + H.l * 0.1, B[2] + H.m + 0.001, [0.25, -0.95, 0]);
      w.hand.L = flach(B[0] + H.b * 0.24, B[1] + H.l * 0.2, B[2] + H.m + 0.001);
    }
  }
  // ---- out with it, round into the light ----
  function entnehmen(H, w, u, halt) {
    const { O, B } = H,
      auf = teil(u, 0.1, 0.32),
      k = teil(u, 0.26, 0.72);
    w.x = mix(O.brett[0], O.licht[0], k);
    w.y = mix(O.brett[1], O.licht[1], teil(u, 0.2, 0.6)) + 0.08 * sin(PI * k);
    w.az = nah(mix(180, O.licht[2], teil(u, 0.34, 0.74)));
    const c = trage(H, w, mix(0.4, HOCH[1], teil(u, 0.7, 1)), mix(1.06, HOCH[0], teil(u, 0.7, 1))).p.slice(),
      p = zwischen(B, c, auf);
    lage(H.b0, p[0], p[1], p[2], { psi: w.az - 180, roll: PI, kipp: mix(0.2 * auf, HOCH[2], teil(u, 0.7, 1)) });
    halt('b', Z0);
    w.an = p;
  }
  // done: he holds it up into the light – the groove looks to the one who watches –, then tips it over to see the edge all round
  const HOCH = [1.24, 0.43, 1.18]; // so high, so far before him, so far upright
  function ansehen(H, w, schau, halt) {
    const { O } = H,
      r = max(0, schau - 3) % 15,
      um = teil(r, 0.6, 3.4) - teil(r, 8.5, 11.5),
      wiegt = sin(schau * 0.9) * teil(schau, 0.4, 1.6);
    gehe(w, O.licht, O.licht, 0);
    trage(H, w, HOCH[1] + 0.02 * um, HOCH[0] - 0.05 * um, {
      roll: PI + 0.1 * wiegt,
      kipp: HOCH[2] + 0.09 * wiegt - 1.75 * um,
    });
    halt('b', Z0);
    w.an = H.b0.p;
  }
  // ---------------------------------------------------------------- where an arm serves it ----------------------------------------------------------------
  // The magazine stands at the wall, the arm before it: he comes to the stack from behind, lays the last blank on it, goes round (what is dull of the way is cut out),
  // starts it at the screen, steps back out of the arm's reach and watches. At the end he takes the board from the little table.
  const ARM_ = { hinten: -0.8, weg: [1.02, 0.7, 252], ab: [-2.05, -0.82], an: [-0.95, 1.5] };
  // across before him, its long way from hand to hand: z high, d before him; kipp: its far edge up
  function quer(b, x, y, z, { az = 0, kipp = 0, roll = 0, th = 0 } = {}) {
    b.p[0] = x;
    b.p[1] = y;
    b.p[2] = z;
    b.liegt = null;
    b.q
      .setFromAxisAngle(Y, -az * D2R)
      .multiply(_q.setFromAxisAngle(X, kipp))
      .multiply(_q.setFromAxisAngle(Y, th))
      .multiply(_q.setFromAxisAngle(X, -roll));
    return b;
  }
  // hands at its two short ends; which of them is at his left
  const enden = (H, links) => ({ l: [(links * H.l) / 2, 0, 0], r: [(-links * H.l) / 2, 0, 0], lokal: true });
  function amMagazin(H, w, s, u, brett) {
    const { O, stapel } = H;
    if (H.schau >= 0) return abholen(H, w, H.schau, brett);
    if (s.id !== 'start') {
      gehe(w, ARM_.weg, ARM_.weg, 0);
      w.an = s.arm || s.art === 'heim' ? [-0.75, 0.15, 1.05] : [0, -0.05, 0.95];
      return;
    }
    const c = stapel ? stapel.c : null;
    if (c && u < 0.44) {
      // the last one onto the stack, pushed even with both hands
      const ab = teil(u, 0.05, 0.2),
        k = teil(u, 0.31, 0.44),
        th = stapel.th,
        links = cos(th) > 0 ? -1 : 1;
      gehe(w, [c[0], ARM_.hinten, 0], [...ARM_.ab, -90], k);
      w.az = nah(-90 * teil(u, 0.29, 0.35));
      quer(H.b0, c[0], mix(c[1] - 0.12, c[1], ab), mix(c[2] + 0.15, c[2], ab), { kipp: -0.12 * (1 - ab), th });
      if (u < 0.22) {
        H.traegt = true;
        w.e = brett;
        w.pkt = PKT.q || (PKT.q = enden(H, links));
      } else if (u < 0.31) {
        const o = c[2] + H.m + 0.001;
        w.hand.L = { p: [c[0] - H.l * 0.3, c[1] - H.b * 0.2, o], art: 'flach', f: [0.25, 0.95, 0], n: [0, 0, -1] };
        w.hand.R = { p: [c[0] + H.l * 0.3, c[1] - H.b * 0.2, o], art: 'flach', f: [-0.25, 0.95, 0], n: [0, 0, -1] };
      }
      w.an = u < 0.33 ? c : null;
      return;
    }
    if (c) quer(H.b0, c[0], c[1], c[2], { th: stapel.th });
    // over to the screen, „Start“, back
    const hin = c ? teil(u, 0.42, 0.6) : 1;
    if (u < 0.78) gehe(w, [...ARM_.an, 130], O.schirm, hin);
    else gehe(w, O.schirm, ARM_.weg, teil(u, 0.78, 1), -20);
    if (u > 0.58 && u < 0.77) tippt(w, START, 0.05 * (1 - teil(u, 0.63, 0.68)) + 0.05 * teil(u, 0.72, 0.76));
    w.an = u < 0.78 ? schirm(...START) : [-0.75, 0.1, 1.05];
  }
  // it is done: round the arm to the little table, up with the board, out into the light
  function abholen(H, w, t, brett) {
    const a = H.ablage,
      [x, y, z] = a ? a.c : H.T,
      th = a ? a.th : 0,
      links = cos(th) > 0 ? 1 : -1,
      hin = teil(t, 0, 2.3),
      auf = teil(t, 2.9, 4),
      um = teil(t, 3.6, 5.2),
      r = max(0, t - 7) % 15,
      kipp = teil(r, 0.6, 3.4) - teil(r, 8.5, 11.5),
      vor = [x, y + 0.5, 180];
    if (t < 2.3) {
      gehe(w, ARM_.weg, vor, hin);
      w.az = nah(mix(270, 180, teil(t, 1.8, 2.4)));
      w.y += 0.42 * sin(PI * hin);
    } else gehe(w, vor, [x + 0.12, y + 0.98, 350], um);
    const d = w.az * D2R,
      hoch = mix(1.05, 1.22, teil(t, 4.6, 5.8)),
      p = zwischen([x, y, z], [w.x + sin(d) * 0.4, w.y + cos(d) * 0.4, hoch], auf);
    // (lying there its lower side looks up; upright the groove looks out)
    quer(H.b0, p[0], p[1], p[2], {
      az: w.az - 180,
      kipp: -(teil(t, 4.6, 5.8) * 1.15 - 1.7 * kipp) * auf,
      th,
      roll: PI,
    });
    if (t > 2.4) {
      w.e = brett;
      w.pkt = PKT.q2 || (PKT.q2 = enden(H, links));
      H.traegt = true;
    }
    w.an = p;
  }
  // ---------------------------------------------------------------- from where one sees him ----------------------------------------------------------------
  // from the right, a little from behind: his face, his hands and the board between them, the gantry at the edge. Every one has others to fall back on where a wall or a
  // post of the garden is in the way (gg_fertigung_fraese.js asks). [eye, aim, angle of view]
  const BLICKE = {
    stapel: [[[-0.05, 0.72, 1.86], [-0.9, -0.52, 1.1], 44], [[-2.15, 1.05, 1.72], [-0.98, -0.42, 1.06], 44]],
    zelle: [[[1.35, 2.75, 1.95], [-0.55, 0.2, 0.98], 46], [[-0.42, 2.35, 1.95], [-0.66, 0.1, 0.96], 46]],
    schauA: [[[-2.35, 2.95, 1.55], [-1.6, 1.75, 1.2], 42], [[-0.5, 2.95, 1.55], [-1.58, 1.75, 1.2], 42]],
    ganz: [[[-2.6, -0.85, 2.0], [-0.22, 0.5, 0.86], 46], [[2.5, -0.7, 2.0], [-0.1, 0.5, 0.86], 46], [[-2.7, 1.5, 1.95], [-0.15, 0.4, 0.86], 48], [[1.9, 2.3, 1.95], [-0.2, 0.4, 0.86], 48]],
    weit: [[[-2.4, -0.55, 1.84], [-0.42, 0.52, 0.99], 45], [[1.75, -0.6, 1.95], [-0.35, 0.5, 0.95], 48], [[-2.2, 1.95, 1.8], [-0.4, 0.45, 0.92], 46], [[1.3, 2.2, 1.85], [-0.4, 0.4, 0.95], 48]],
    legt: [[[-1.66, -0.56, 1.74], [-0.05, 0.46, 1.1], 47], [[1.45, -0.62, 1.78], [0.08, 0.46, 1.08], 47], [[-1.45, 1.3, 1.85], [0.02, 0.32, 0.95], 48]],
    spannt: [[[-1.3, -0.5, 1.57], [-0.03, 0.33, 1.1], 48], [[1.2, -0.6, 1.66], [0.05, 0.33, 1.06], 48], [[-1.2, 1.1, 1.75], [0.0, 0.18, 0.92], 48]],
    tippt: [[[-0.74, 0.6, 1.55], [0.33, 0.66, 1.12], 45], [[-0.3, 0.63, 1.54], [0.44, 0.52, 1.1], 46], [[-0.6, 1.15, 1.7], [0.36, 0.5, 1.1], 46]],
    saugt: [[[-1.66, -0.42, 1.66], [-0.08, 0.42, 1.06], 47], [[1.35, -0.62, 1.74], [-0.05, 0.42, 1.04], 48], [[-1.45, 1.25, 1.8], [-0.05, 0.25, 0.95], 48]],
    wendet: [[[-1.5, -0.38, 1.62], [0.02, 0.55, 1.17], 47], [[1.4, -0.55, 1.72], [0.05, 0.55, 1.15], 47], [[-1.4, 1.5, 1.75], [0.02, 0.5, 1.08], 48]],
    geht: [[[-2.1, -0.5, 1.75], [-0.1, 0.72, 0.98], 46], [[1.8, -0.6, 1.9], [-0.05, 0.7, 0.98], 48], [[-2.0, 2.0, 1.8], [-0.1, 0.5, 0.95], 46]],
    schau: [[[-1.12, 2.78, 1.52], [-0.45, 1.62, 1.22], 42], [[0.35, 2.75, 1.55], [-0.45, 1.6, 1.22], 42], [[-1.9, 2.1, 1.6], [-0.47, 1.6, 1.22], 42]],
  }; // prettier-ignore
  // which of them: a name, or null while the machine works alone
  function blick(H) {
    const { s, u, prog } = H;
    if (H.arm) {
      if (H.schau >= 0) return H.schau < 4.4 ? 'zelle' : 'schauA';
      if (s.id === 'start') return u < 0.44 && H.stapel ? 'stapel' : u < 0.78 ? 'tippt' : 'zelle';
      return s.art === 'bahn' || s.art === 'wechsel' ? null : 'zelle';
    }
    if (H.schau >= 0) return 'schau';
    if (s.id === 'start') return u < 0.34 ? 'tippt' : 'weit';
    if (s.id === 'einlegen') return u < 0.42 ? 'weit' : 'legt';
    if (s.id === 'wenden') return 'wendet';
    if (s.id === 'entnehmen') return u < 0.34 ? 'legt' : u < 0.62 ? 'geht' : 'schau';
    // (while he goes over to the screen one still looks from where one was)
    if (s.art === 'eingeben') return u < 0.11 ? 'spannt' : 'tippt';
    if (s.art === 'spannen' || s.art === 'loesen') {
      const b = fenster(prog, s)[1] + 0.1;
      if (s.art === 'loesen') return u < b ? 'spannt' : 'saugt';
      return startet(prog, s) && u > b + 0.35 * (1 - b) ? 'tippt' : 'spannt';
    }
    // he steps back when it has started, and comes again when it is done
    if (H.neben) return s.art === 'heim' || (s.art === 'wechsel' && kommtVon(prog, s)) ? 'hinueber' : null;
    if (s.art === 'heim' || (s.art === 'wechsel' && kommtVon(prog, s))) return 'geht';
    return null;
  }
  // ---------------------------------------------------------------- key, block, nozzle, hose ----------------------------------------------------------------
  function teile(G) {
    const N = FNETZ.neu();
    N.teil('key').stoff('metall');
    N.zyl('z', [0, 0, 0], 0.0028, -0.004, 0.078, '#c9cdcf', { seg: 6 });
    N.stoff('matt');
    N.zyl('x', [0, 0, 0.083], 0.0085, -0.042, 0.042, '#25292c', { seg: 14, f: 0.002 });
    N.teil('block');
    N.quader(BLOCK[0] - 0.026, BLOCK[0] + 0.026, BLOCK[1] - 0.019, BLOCK[1] + 0.019, HB, HB + 0.046, '#b98f5e', { f: 0.002 }); // prettier-ignore
    N.stoff('lack');
    // the pipe from the vacuum under the table to where the hose begins, a hook for the nozzle at the stand's right side
    N.zyl('x', [0, HOSE[1], HOSE[2]], 0.023, HOSE[0], -0.1, '#33383c', { seg: 14, f: 0.002 });
    N.quader(-0.437, -0.4, HAKEN[1] - 0.012, HAKEN[1] + 0.012, HAKEN[2] - 0.075, HAKEN[2] - 0.063, '#33383c', {
      f: 0.001,
    });
    N.quader(-0.402, -0.396, HAKEN[1] - 0.02, HAKEN[1] + 0.02, HAKEN[2] - 0.1, HAKEN[2] - 0.04, '#33383c', {
      f: 0.001,
    });
    // the nozzle: a flat mouth, the tube, a sleeve where the hose begins
    N.teil('duese').stoff('matt');
    N.platte('y', [[-0.034, 0], [0.034, 0], [0.018, 0.06], [-0.018, 0.06]], -0.012, 0.012, '#23272a'); // prettier-ignore
    N.stoff('metall');
    N.zyl('z', [0, 0, 0], 0.0165, 0.05, 0.3, '#b9bfc2', { seg: 16 });
    N.stoff('matt');
    N.zyl('z', [0, 0, 0], 0.021, 0.285, 0.36, '#1c1e20', { seg: 16, f: 0.002 });
    N.teil('ring');
    N.zyl('z', [0, 0, 0], 0.0185, -0.5, 0.5, '#2c3134', { seg: 10, f: 0 });
    const F = N.fertig(),
      key = FSTOFF.gruppe(F, 'key'),
      duese = FSTOFF.gruppe(F, 'duese'),
      block = FSTOFF.gruppe(F, 'block'),
      NR = 26,
      ring = GGFKIT.viele(GGFKIT.ausNetz(F, 'ring'), NR),
      _a = v3(),
      _b = v3(),
      _c = v3(),
      _d = v3(),
      _p = v3(),
      _r = v3(),
      _s = v3(1, 1, 1),
      _v = v3(),
      qr = new THREE.Quaternion();
    G.add(block, key, duese, ring.G);
    for (const o of [block, key, duese, ring.G]) o.traverse(q => (q.frustumCulled = false));
    const kurve = (t, w) => {
      const k = 1 - t;
      return w
        .set(0, 0, 0)
        .addScaledVector(_a, k * k * k)
        .addScaledVector(_b, 3 * k * k * t)
        .addScaledVector(_c, 3 * k * t * t)
        .addScaledVector(_d, t * t * t);
    };
    return {
      key,
      duese,
      stelle(H) {
        GGFKIT.setz(key, ...H.key.p);
        key.rotation.y = H.key.w;
        const D = H.duese;
        GGFKIT.setz(duese, ...D.p);
        GGFKIT.ort(...D.d, _r);
        duese.quaternion.setFromUnitVectors(Y, _r);
        // the hose: from the sleeve on, a bow down to where it comes out of the stand
        _a.copy(duese.position).addScaledVector(_r, 0.35);
        _b.copy(_a).addScaledVector(_r, 0.2);
        _b.x -= 0.2 * hypot(_r.x, _r.z);
        GGFKIT.ort(...BOGEN, _c);
        GGFKIT.ort(...HOSE, _d);
        kurve(0, _p);
        for (let i = 0; i < NR; i++) {
          kurve((i + 1) / NR, _v);
          _r.subVectors(_v, _p);
          const l = _r.length();
          qr.setFromUnitVectors(Y, _r.multiplyScalar(1 / max(1e-5, l)));
          ring.setz(i, _p.lerp(_v, 0.5), qr, _s.set(1, l * 1.06, 1));
          _p.copy(_v);
        }
        ring.zahl(NR);
      },
      frei() {
        for (const o of [block, key, duese, ring.G]) {
          o.removeFromParent();
          FSTOFF.frei(o);
        }
      },
    };
  }
  return { neu, stelle, klemmt, sekunden, film, nocke, blick, BLICKE, teile, taste, schirm, SEK, START };
})();
if (typeof window !== 'undefined') window.GGFSFRAESE = GGFSFRAESE;
