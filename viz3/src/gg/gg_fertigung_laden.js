// ===================== V65: the trolley is loaded and unloaded by hand – to watch (GGFLADEN) =====================
// What is shown when: fert/fert_laden.js (FLADEN); how boards lie on the trolley: fert/fert_wagen.js (FWAGEN.brett, .leisten). Everything here in the frame of the saw (x, y on the ground, z up).
//   GGFLADEN.bau(GR, { r, B, P, W, S }) → H     r: the rig of the film, W: its carts (GGFWAGEN)        .stelle(H, s, u)   the moment u of the step s
//   S.woLiegt(step, u) → { P: the pose of its board, leute: [[x, y, heading] | null, …], hat: [he holds it …] } (gg/gg_fertigung_block.js), S.brett(state) → a board      .vor(H, s)   worked out before it is needed
//   GGFLADEN.leute(H, dt, person)      .blick(H, u, frei, weg) → [eye, aim, angle, name] (weg(eye, aims): so many machines would have to step aside)      .ruht(H)      .frei(H)      .stapel(H)  so many blanks still lie on the pile at the mill, or null
import * as THREE from 'three';
import { FLADEN } from '../fert/fert_laden.js';
import { FHALLE } from '../fert/fert_halle.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FWAGEN } from '../fert/fert_wagen.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFWAGEN } from './gg_fertigung_wagen.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
export const GGFLADEN = (() => {
  const { teil, mix, v3, ort, fahrt } = GGFKIT,
    { sin, cos, atan2, hypot, min, max } = Math,
    D2R = Math.PI / 180;
  const _e = new THREE.Euler(0, 0, 0, 'YXZ'),
    _w = v3();
  // P = [x, y, z, az, kx, ky], turned as Z.hin of the scenes does it
  const hin = (o, P) => {
    ort(P[0], P[1], P[2], o.position);
    o.quaternion.setFromEuler(_e.set((P[4] || 0) * D2R, -(P[3] || 0) * D2R, (P[5] || 0) * D2R, 'YXZ'));
    return o;
  };
  function bau(GR, { r, B, P, W, S }) {
    const G = new THREE.Group();
    G.name = 'fert-laden';
    G.userData.noMerge = true;
    G.visible = false;
    GR.add(G);
    const H = { G, r, B, P, W, S, leute: [null, null], kam: null, s: null, pile: null };
    // the blank in his hands: as it lies on the pile
    H.stueck = new THREE.Group();
    const m = GGFKIT.netz(r.scheibe.geometry, r.scheibe.material, 'scheibe');
    m.position.y = -(400 + P.dicke / 2) / 1000;
    H.stueck.add(m);
    H.stueck.userData.kasten = { a: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], l: [P.w / 1000, P.t / 1000, P.dicke / 1000] }; // prettier-ignore
    G.add(H.stueck);
    // a bundle of strips in his brother's hand, two on their way
    const N = FNETZ.neu(),
      l = B.b / 1000 + 0.012,
      [b, h] = FWAGEN.ROLL.leiste;
    N.teil('bund').stoff('matt');
    for (let i = 0; i < 9; i++) {
      const [x, z] = [(i % 3) - 1, Math.floor(i / 3) - 1];
      N.quader(x * (b + 0.0008) - b / 2, x * (b + 0.0008) + b / 2, -l / 2 + 0.004 * ((i * 7) % 5), l / 2 - 0.003 * ((i * 5) % 4), z * (h + 0.0006) - h / 2, z * (h + 0.0006) + h / 2, FNETZ.hell(FNETZ.lin('#d9c092'), 0.9 + 0.03 * ((i * 4) % 6)), { f: 0 }); // prettier-ignore
    }
    N.teil('paar');
    N.quader(-b / 2, b / 2, -l / 2, l / 2, -h / 2, h / 2, '#d9c092', { f: 0 });
    const NN = N.fertig();
    H.bund = FSTOFF.gruppe(NN, 'bund');
    H.leiste = [0, 1].map(() => FSTOFF.gruppe(NN, 'paar'));
    G.add(H.bund, ...H.leiste);
    G.traverse(o => {
      o.userData.noMerge = true;
      o.frustumCulled = false;
    });
    return H;
  }
  // board i of n on the trolley that waits at W0 = [x, y, az]
  function aufWagen(H, W0, i, n, d = 0, nass = false) {
    const [x, y, z, az, kx, ky] = FWAGEN.brett(i, n, H.B, nass),
      a = W0[2] * D2R;
    return [W0[0] + x * cos(a) + y * sin(a), W0[1] - x * sin(a) + y * cos(a), z + d, az + W0[2], kx || 0, ky || 0];
  }
  // a turn that looks the same after half a one: the nearer
  const nah = (w, z) => ((((w - z) % 180) + 270) % 180) - 90 + z;
  // ---------------------------------------------------------------- the pile at the mill ----------------------------------------------------------------
  // One stands between pile and trolley, 58 cm wide, and turns from the one to the other; the other one stands at the trolley's far side with a bundle of strips in his left hand
  function stapel(H, s, t) {
    const { n, zu } = s.laden,
      { S, P, r } = H,
      T = (s.laden.T ||= FLADEN.takt(n)),
      q = FLADEN.lage(T, t),
      wg = S.halle.plan.ort.saege.wagen,
      W0 = [wg[0], wg[1], wg[2]],
      hoch = S.hoch(W0[0], W0[1]),
      dick = P.dicke / 1000;
    GGFWAGEN.steht(
      H.W,
      { x: W0[0], y: W0[1], az: W0[2], z: S.hoch },
      { was: 'bretter', zu, n: q.liegt, voll: n },
      S.hoch
    );
    H.pile = n - q.weg;
    // from the top of the pile, round before his body as he turns, in from the side under the upper shelf
    const oben = [r.xp, H.yp, H.hp + (n - q.i - 0.5) * dick, 0, 0, 0],
      Z = aufWagen(H, W0, q.i, n, hoch),
      x0 = W0[0] + FWAGEN.ROLL.w / 2, // the edge of the shelf
      sx = x0 + 0.27,
      az1 = nah(Z[3], 180),
      u = q.u,
      vor = q.k ? aufWagen(H, W0, q.i - 1, n, hoch) : null,
      dreh = teil(u, 0.38, 0.66),
      zurueck = vor ? 1 - teil(u, 0, 0.2) : 0,
      // (he faces the pile, then the trolley: round by the side one looks from)
      az = 90 + 180 * max(dreh, zurueck),
      y = mix(mix(oben[1] - 0.02, Z[1], dreh), vor ? vor[1] : oben[1] - 0.02, zurueck),
      // before his chest, its long axis away from him
      brust = (w, z) => [sx + 0.5 * sin(w * D2R), y + 0.5 * cos(w * D2R), z, w - 90, 0, 0],
      hz = max(1.12, oben[2] + 0.11);
    let A;
    if (u < 0.38) A = fahrt([[0.26, oben], [0.38, brust(90, hz)]], u);
    else if (u < 0.66) A = brust(az, mix(hz, max(1.0, Z[2] + 0.12), dreh));
    else A = fahrt([[0.66, brust(270, max(1.0, Z[2] + 0.12))], [0.77, [x0 + 0.14, Z[1], Z[2] + 0.07, az1, 0, 0]], [0.86, [Z[0], Z[1], Z[2], az1, 0, 0]]], u); // prettier-ignore
    H.stueck.visible = q.hat;
    if (q.hat) hin(H.stueck, A);
    const C = (H.C ||= {});
    Object.assign(C, { x: sx, y, az, e: q.hat ? H.stueck : null, pkt: null, l: null, r: null, lh: null, rh: null, eilt: q.schnell }); // prettier-ignore
    C.an = q.hat ? A.slice(0, 3) : dreh > 0.5 ? [Z[0], Z[1], Z[2]] : [oben[0], oben[1], oben[2]];
    if (!q.hat) {
      // empty hands on their way to the next one, or just off the one before
      const an = u < 0.26,
        Q = an ? oben : Z,
        v = an ? teil(u, 0.02, 0.24) : 1 - teil(u, 0.88, 1),
        seit = an ? 1 : -1;
      if (v > 0.05) {
        // (facing +x his left is +y: he holds it by its two long sides)
        const b = P.t / 2000 + 0.004;
        C.l = [Q[0], Q[1] + seit * b, Q[2]];
        C.r = [Q[0], Q[1] - seit * b, Q[2]];
        C.lh = { art: 'brett', f: [0, -seit, 0], n: [0, 0, 1], r: dick / 2 };
        C.rh = { art: 'brett', f: [0, seit, 0], n: [0, 0, 1], r: dick / 2 };
        if (v < 0.5) C.l = C.r = C.lh = C.rh = null;
      }
    }
    // ---- his brother with the strips ----
    const F = (H.F ||= {}),
      wx = W0[0] - FWAGEN.ROLL.w / 2 - 0.36,
      wy = H.platzF ??= [0, -0.15, -0.28, 0.15].map(d => W0[1] + d).find(v => freiBei(S.halle.plan, wx, v)) ?? null; // prettier-ignore
    if (wy === null) {
      H.leute = [null, C];
      H.bund.visible = H.leiste[0].visible = H.leiste[1].visible = false;
      return;
    }
    // the next board needs its two strips before it comes: laid while the other one turns to the pile
    const naechst = min(n - 1, q.i + (q.u > 0.86 ? 1 : 0)),
      L = FWAGEN.leisten(naechst, n, H.B),
      Y = aufWagen(H, W0, naechst, n, hoch),
      lw = L.length ? teil(u, 0.0, 0.2) * (1 - teil(u, 0.3, 0.5)) : 0,
      bund = [wx + 0.17, wy + 0.2, 1.0],
      liegtL = [W0[0] - 0.12, Y[1], Y[2] - dick / 2 + 0.01],
      hand = [mix(bund[0], liegtL[0], lw), mix(bund[1] - 0.22, liegtL[1], lw), mix(1.04, liegtL[2] + 0.02, lw)];
    Object.assign(F, { x: wx, y: wy, az: 90, an: lw > 0.1 ? liegtL : [W0[0], W0[1], 0.75], eilt: q.schnell, l: bund, lh: { art: 'greif', r: 0.026, f: [0.7, 0, 0.35], n: [0, -1, 0] }, r: hand, rh: { art: lw > 0.2 ? 'kante' : 'locker', f: [0.8, 0.1, -0.5], n: [0, 0.2, -1] } }); // prettier-ignore
    H.bund.visible = true;
    hin(H.bund, [bund[0] + 0.012, bund[1] - 0.03, bund[2] + 0.012, 90, 0, 0]);
    const zeigt = L.length > 0 && lw > 0.03 && u < 0.45;
    H.leiste.forEach((o, i) => {
      o.visible = zeigt;
      if (zeigt) hin(o, [hand[0] + 0.05, hand[1] + (i ? 0.012 : -0.012), hand[2] - 0.006, 90, 0, 0]);
    });
    H.leute = [F, C];
  }
  const freiBei = (plan, x, y, r = 0.23) => !FHALLE.hindernisse(plan).some(q => !(q[4] < 0.15) && x > q[0] - r && x < q[1] + r && y > q[2] - r && y < q[3] + r); // prettier-ignore
  // ---------------------------------------------------------------- one board ----------------------------------------------------------------
  // From the trolley to where the step has it, or back. A: as it lies on the trolley, T: as it lies on the table (what the step itself says, S.woLiegt); he takes it at its long sides, turns it
  // before his chest on the way and lays it down by its ends, or the other way round
  const wrap = w => ((((w + 180) % 360) + 360) % 360) - 180,
    vorn = w => [sin(w * D2R), cos(w * D2R)];
  function einzelnVor(H, s) {
    const { S } = H,
      q = s.laden,
      e = S.halle.plan.ort[q.ort],
      wg = e.wagen,
      hz = S.hoch(wg[0], wg[1]),
      T = S.woLiegt(S.A.von.get(q.bei), q.art === 'holt' ? 0.002 : 0.998);
    if (!T) return null;
    // (whoever is nearer to the board: at the drum sander it comes out on the other one's side)
    const naehe = T.leute.map(w => (w ? hypot(w[0] - T.P[0], w[1] - T.P[1]) : 99)),
      i = naehe[1] < naehe[0] - 0.2 ? 1 : 0;
    T.wer = T.leute[i];
    GGFWAGEN.steht(H.W, { x: wg[0], y: wg[1], az: wg[2], z: S.hoch }, { was: 'bretter', zu: q.zu, n: q.n }, S.hoch);
    const W0 = [wg[0], wg[1], GGFWAGEN.schaut(H.W, 'bretter', wg)],
      nass = /^(nass|oel)$/.test(q.zu),
      A = aufWagen(H, W0, q.n - 1, q.n, hz, nass),
      // (it may lie with its underside up there: so he carries it, so he lays it down)
      um = Math.abs(T.P[4]) < 45 ? 180 * Math.round(T.P[5] / 180) : 0,
      // the side of the trolley that is nearer to his work and free
      [ux, uy] = vorn(W0[2]),
      auf = (A[0] - W0[0]) * ux + (A[1] - W0[1]) * uy,
      seite = [1, -1].map(v => {
        const r = FWAGEN.ROLL.w / 2 + 0.33,
          x = W0[0] + v * uy * r + ux * auf * 0.9,
          y = W0[1] - v * ux * r + uy * auf * 0.9;
        return { x, y, az: atan2(-v * uy, v * ux) / D2R, c: hypot(x - T.wer[0], y - T.wer[1]) + (freiBei(S.halle.plan, x, y, 0.18) ? 0 : 3) };
      }).sort((a, b) => a.c - b.c)[0], // prettier-ignore
      // (a step back from the trolley, a step up to the table)
      ruck = ([x, y, w], d) => (v => [x - v[0] * d, y - v[1] * d])(vorn(w)),
      nahe = hypot(seite.x - T.wer[0], seite.y - T.wer[1]) < 0.75,
      P = nahe ? [[seite.x, seite.y], [T.wer[0], T.wer[1]]] : [[seite.x, seite.y], ...zuFuss(S.halle.plan, ruck([seite.x, seite.y, seite.az], 0.18), ruck(T.wer, 0.28)), [T.wer[0], T.wer[1]]], // prettier-ignore
      // where he stands with his hands at the bar: as the trip before has left him, as the next one needs him
      f = (q.art === 'holt' ? S.A.schritte.slice(0, S.A.schritte.indexOf(s)).findLast(z => z.fahrt && z.fahrt.was === 'bretter') : S.A.schritte.slice(S.A.schritte.indexOf(s)).find(z => z.fahrt && z.fahrt.was === 'bretter')).fahrt, // prettier-ignore
      E = q.art === 'holt' ? f.nach : f.von,
      m = vorn(E.az),
      M = [E.x - m[0] * 0.99, E.y - m[1] * 0.99, E.az];
    // where he looks to in the middle of it: from there one sees his face and the board
    const lz = FLADEN.lang(P) > 0.6,
      gz = q.art === 'holt' ? P : [...P].reverse(),
      [w0, w1] = q.art === 'holt' ? [seite.az, T.wer[2]] : [T.wer[2], seite.az],
      mitte = lz ? entlang(gz, 0.5)[2] : w0 + wrap(w1 - w0) / 2;
    if (!nass) A[5] += um;
    return { i, A, um: nass ? 0 : um, T: T.P, wer: T.wer, da: T.leute[1 - i], hat: T.hat[i], mitte, S0: [seite.x, seite.y, seite.az], P, M, l: FLADEN.lang(P) }; // prettier-ignore
  }
  // On foot with a board before him
  const zuFuss = (plan, a, b) => FLADEN.weg(FHALLE.hindernisse(plan), a, b) || [a, b];
  // k of a way through the places P, and which way it goes there
  function entlang(P, k) {
    const L = P.slice(1).map((p, i) => hypot(p[0] - P[i][0], p[1] - P[i][1]));
    let r = min(1, max(0, k)) * L.reduce((a, b) => a + b, 0),
      i = 0;
    while (i < L.length - 1 && r > L[i]) r -= L[i++];
    const f = L[i] ? r / L[i] : 0,
      [a, b] = [P[i], P[i + 1] || P[i]];
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, atan2(b[0] - a[0], b[1] - a[1]) / D2R];
  }
  const _q = new THREE.Quaternion(),
    lage = P => _q.setFromEuler(_e.set((P[4] || 0) * D2R, -(P[3] || 0) * D2R, (P[5] || 0) * D2R, 'YXZ')),
    am = (P, x, y, z) => (ort(x, y, z, _w).applyQuaternion(lage(P)), [P[0] + _w.x, P[1] - _w.z, P[2] + _w.y]),
    zu = (P, x, y, z) => (ort(x, y, z, _w).applyQuaternion(lage(P)), [_w.x, -_w.z, _w.y]);
  // his hand v (1 left, −1 right) at the edge of the board P while he looks to w: quer – at its long sides, near him; else at its two ends
  function griff(H, P, w, v, quer) {
    const { B } = H,
      d = B.h / 2000,
      links = [-cos(w * D2R), sin(w * D2R)],
      ich = vorn(w),
      X = zu(P, 1, 0, 0),
      Y = zu(P, 0, 1, 0),
      // (the thumb on top, whichever of its faces that is)
      hoch = zu(P, 0, 0, zu(P, 0, 0, 1)[2] < 0 ? -1 : 1);
    if (quer) {
      const s = (Y[0] * links[0] + Y[1] * links[1] > 0 ? 1 : -1) * v,
        nahe = -(X[0] * ich[0] + X[1] * ich[1]) > 0 ? 1 : -1;
      return { p: am(P, nahe * B.l * 0.00016, (s * B.b) / 2000, 0), art: 'brett', r: d, f: zu(P, 0, -s, 0), n: hoch };
    }
    const s = (X[0] * links[0] + X[1] * links[1] > 0 ? 1 : -1) * v;
    return { p: am(P, (s * B.l) / 2000, 0, 0), art: 'brett', r: d, f: zu(P, -s, 0, 0), n: hoch };
  }
  // a board that stands on its edge like a book: one hand on top of it, the other one at the end towards him
  function griffSteht(H, P, w, v) {
    const { B } = H,
      ich = vorn(w),
      X = zu(P, 1, 0, 0),
      oben = zu(P, 0, 1, 0)[2] > 0 ? 1 : -1,
      nahe = -(X[0] * ich[0] + X[1] * ich[1]) > 0 ? 1 : -1,
      // (the thumb of either hand at the side of the other hand)
      links = [-cos(w * D2R), sin(w * D2R)],
      N = zu(P, 0, 0, 1),
      n = zu(P, 0, 0, (N[0] * links[0] + N[1] * links[1] > 0 ? -1 : 1) * v);
    return v < 0 ? { p: am(P, nahe * B.l * 0.00012, (oben * B.b) / 2000, 0), art: 'brett', r: B.h / 2000, f: zu(P, 0, -oben, 0), n } : { p: am(P, (nahe * B.l) / 2000, -oben * B.b * 0.00012, 0), art: 'brett', r: B.h / 2000, f: zu(P, -nahe, 0, 0), n }; // prettier-ignore
  }
  const misch = (a, b, k) => {
    if (!a || k >= 1) return b;
    if (k <= 0 || !b) return a;
    const m = (u, v) => u.map((x, i) => mix(x, v[i], k)),
      p = m(a.p, b.p);
    p[2] -= 0.05 * sin(Math.PI * k); // (round under the corner of the board)
    return { p, art: 'brett', r: a.r, f: m(a.f, b.f), n: m(a.n, b.n) };
  };
  function einzeln(H, s, t) {
    const { S, B } = H,
      q = s.laden,
      hin1 = q.art === 'holt',
      X = q.X === undefined ? (q.X = einzelnVor(H, s)) : q.X,
      wg = S.halle.plan.ort[q.ort].wagen;
    if (!X) return;
    // ---- the time: to the trolley, take, carry, lay down; or take, carry, lay down, to the bar ----
    const zumGriff = X.i === 0,
      zurStange = hypot(X.M[0] - X.S0[0], X.M[1] - X.S0[1]) / 1.7,
      Z = [hin1 && zumGriff ? max(0.4, 0.65 * zurStange) : 0.04, hin1 ? 0.34 : 0.55, max(0.6, X.l / FLADEN.GEHT), 0.42, hin1 || !zumGriff ? 0.06 : max(0.5, zurStange)], // prettier-ignore
      f = s.d / Z.reduce((a, b) => a + b, 0),
      E = Z.reduce((L, z) => [...L, L[L.length - 1] + z * f], [0]),
      k = i => min(1, max(0, (t - E[i]) / (E[i + 1] - E[i] || 1))),
      glatt = v => v * v * (3 - 2 * v),
      von = hin1 ? { P: X.A, p: X.S0 } : { P: X.T, p: X.wer },
      nach = hin1 ? { P: X.T, p: X.wer } : { P: X.A, p: X.S0 },
      weg = hin1 ? X.P : [...X.P].reverse(),
      kg = glatt(k(2));
    // ---- he ----
    let ich;
    if (hin1 && zumGriff && t < E[1]) {
      const a = glatt(0.35 + 0.65 * k(0)),
        ecke = [mix(X.M[0], X.S0[0], 0.75), mix(X.M[1], X.S0[1], 0.3)],
        p = entlang([X.M, ecke, X.S0], a);
      ich = [p[0], p[1], X.M[2] + wrap(X.S0[2] - X.M[2]) * a];
    } else if (!hin1 && zumGriff && t > E[4]) {
      const a = glatt(k(4)),
        p = entlang([X.S0, X.M], a);
      ich = [p[0], p[1], X.S0[2] + wrap(X.M[2] - X.S0[2]) * a];
    } else {
      const p = entlang(weg, kg),
        lang = X.l > 0.6,
        // (he turns out of his place, looks where he goes, turns to the next one)
        a = lang
          ? von.p[2] + wrap(p[2] - von.p[2]) * glatt(min(1, kg / 0.35))
          : von.p[2] + wrap(nach.p[2] - von.p[2]) * kg,
        z = lang ? a + wrap(nach.p[2] - a) * glatt(max(0, (kg - 0.6) / 0.4)) : a;
      ich = [
        mix(p[0], nach.p[0], glatt(max(0, kg - 0.85) / 0.15)),
        mix(p[1], nach.p[1], glatt(max(0, kg - 0.85) / 0.15)),
        z,
      ];
    }
    // ---- the board: before his chest it turns from the one way of holding it to the other ----
    const r0 = von.P[3] - von.p[2],
      r1 = nah(nach.P[3] - nach.p[2], r0),
      rel = mix(r0, r1, teil(kg, 0.2, 0.75)),
      halb = (B.l / 2000) * Math.abs(sin(rel * D2R)) + (B.b / 2000) * Math.abs(cos(rel * D2R)),
      brust = (w, h) => {
        const v = vorn(w);
        return [ich[0] + v[0] * (0.27 + halb), ich[1] + v[1] * (0.27 + halb), h, w + rel, 0, X.um];
      },
      hb = max(1.04, min(1.2, max(von.P[2], nach.P[2]) + 0.1)),
      auf = P => [P[0], P[1], P[2] + 0.1, P[3], P[4] || 0, P[5] || 0],
      eng = (P, w) => P.map((v, i) => (i === 3 ? nah(v, w) : v));
    let P;
    const ab = glatt(k(3)),
      an = k(1);
    // (he has it in his hands already: to his chest with it, then he goes)
    const schon = !hin1 && X.hat;
    if (t < E[1]) P = von.P;
    else if (t < E[2]) {
      const b = brust(ich[2], hb);
      const v = eng(von.P, b[3]);
      P = schon ? fahrt(v[2] < 1.06 ? [[0, v], [0.35, auf(v)], [1, b]] : [[0, v], [1, b]], an) : fahrt([[0.45, von.P], [1, auf(von.P)]], an); // prettier-ignore
    }
    else if (t < E[3]) {
      const v = schon ? 1 : teil(kg, 0, Math.abs(von.P[4] || 0) > 45 ? 0.5 : 0.25),
        z = teil(kg, 0.8, 1),
        b = brust(ich[2], hb),
        a = eng(auf(von.P), b[3]),
        c = eng(auf(nach.P), b[3]);
      P = b.map((x, i) => mix(mix(a[i], x, v), c[i], z));
    } else P = t < E[4] ? fahrt([[0, auf(nach.P)], [0.85, nach.P]], ab) : nach.P; // prettier-ignore
    H.eins.visible = true;
    hin(H.eins, P);
    // ---- his hands ----
    const quer0 = Math.abs(sin(r0 * D2R)) > 0.5,
      quer1 = Math.abs(sin(r1 * D2R)) > 0.5,
      steht = Math.abs(zu(P, 0, 1, 0)[2]),
      flach = v => misch(griff(H, P, ich[2], v, quer0), griff(H, P, ich[2], v, quer1), quer0 === quer1 ? 0 : v > 0 ? teil(kg, 0.3, 0.52) : teil(kg, 0.5, 0.72)), // prettier-ignore
      g = v => (steht < 0.3 ? flach(v) : misch(flach(v), griffSteht(H, P, ich[2], v), teil(steht, 0.3, 0.85)));
    const F = (H.E ||= {}),
      hat = (t > E[1] - 0.1 || (!hin1 && X.hat)) && (t < E[4] - 0.03 || (hin1 && X.hat)); // prettier-ignore
    Object.assign(F, { x: ich[0], y: ich[1], az: ich[2], an: hat ? P.slice(0, 3) : hin1 ? von.P.slice(0, 3) : [wg[0], wg[1], 0.9], l: null, r: null, lh: null, rh: null }); // prettier-ignore
    if (hat) {
      F.lh = g(1);
      F.rh = g(-1);
      F.l = F.lh.p;
      F.r = F.rh.p;
    }
    // ---- the other one: at his place there; or, if he does not carry, on his way to the bar of the trolley ----
    let D = null;
    if (X.da) {
      D = H.D ||= {};
      const los = X.i === 1 && !hin1,
        a = los ? glatt(min(1, max(0, (t / s.d - 0.1) / 0.8))) : 0,
        p = los ? entlang(zuFuss(S.halle.plan, X.da, X.M), a) : X.da;
      Object.assign(D, { x: p[0], y: p[1], az: los ? (a > 0.8 ? p[2] + wrap(X.M[2] - p[2]) * ((a - 0.8) / 0.2) : X.da[2] + wrap(p[2] - X.da[2]) * min(1, a * 5)) : X.da[2], an: los ? null : P.slice(0, 3) }); // prettier-ignore
    }
    H.leute = X.i ? [D, F] : [F, D];
    // (it is in his hands, or on the table: the trolley has one less)
    GGFWAGEN.steht(H.W, { x: wg[0], y: wg[1], az: wg[2], z: S.hoch }, { was: 'bretter', zu: q.zu, n: q.n - 1, voll: q.n }, S.hoch); // prettier-ignore
  }
  // ---------------------------------------------------------------- the story's side ----------------------------------------------------------------
  function stelle(H, s, u) {
    H.s = s;
    H.G.visible = true;
    H.leute = [null, null];
    const pile = s.laden.art === 'stapel';
    for (const o of [H.stueck, H.bund, ...H.leiste]) o.visible = false;
    if (H.eins) H.eins.visible = false;
    if (pile) return stapel(H, s, u * s.d);
    H.pile = null;
    // (the board as it is on the trolley: in the state it has just now)
    if (H.einsZu !== s.laden.zu) {
      if (H.eins) H.eins.removeFromParent();
      H.G.add((H.eins = H.S.brett(s.laden.zu)));
      H.einsZu = s.laden.zu;
    }
    einzeln(H, s, u * s.d);
  }
  function ruht(H) {
    H.G.visible = false;
    H.pile = null;
    H.s = null;
  }
  const leute = (H, dt, person) => GGFZWEI.arbeit(H.G, [person(H.leute[0], 0), person(H.leute[1], 1)], dt);
  // Both of them from the side, the trolley between them, the pile at the right: from there, if nothing stands before it, else from one place after the other round them
  const WINKEL = [186, 202, 168, 218, 150, 236, 4, 24, 340, 262];
  function blick(H, u, frei, weg) {
    const { S, s } = H,
      pile = s.laden.art === 'stapel',
      X = s.laden.X,
      W0 = S.halle.plan.ort[s.laden.ort].wagen;
    if (!H.kam || H.kam.id !== s.id || H.kam.f !== !!frei) {
      // what must be seen: heads, hands, the trolley, the table; the picture's middle between them
      const Z = pile
          ? [[W0[0] + 0.5, W0[1] + 0.1, 1.6], [W0[0], W0[1], 0.8], [W0[0] - 0.6, W0[1], 1.55], [H.r.xp, H.yp, 0.9]] // prettier-ignore
          : X
            ? [[X.S0[0], X.S0[1], 1.6], [X.wer[0], X.wer[1], 1.6], [X.A[0], X.A[1], X.A[2] + 0.05], [X.T[0], X.T[1], X.T[2] + 0.05]] // prettier-ignore
            : [[W0[0], W0[1], 1]],
        m = pile ? [(W0[0] + H.r.xp) / 2 - 0.05, (W0[1] + H.yp) / 2, 0.82] : [0, 1].map(i => (min(...Z.map(z => z[i])) + max(...Z.map(z => z[i]))) / 2).concat(1.02), // prettier-ignore
        weit = pile
          ? 2.75
          : 2.35 + 0.45 * hypot(...[0, 1].map(i => max(...Z.map(z => z[i])) - min(...Z.map(z => z[i])))),
        // (… and he on his way between the two, head and hands)
        UNTERWEGS = X ? [0.35, 0.7].flatMap(k => (p => [[p[0], p[1], 1.5], [p[0], p[1], 1.05]])(entlang(X.P, k))) : [], // prettier-ignore
        // (not behind his back while he lays it down)
        ruecken = X ? X.wer[2] + 180 : null,
        L = pile ? WINKEL : Array.from({ length: 12 }, (_, i) => i * 30 + 15);
      let best = null;
      for (const h of [1.9, 2.45])
        for (const [i, g] of L.entries()) {
          const E = [m[0] + weit * sin(g * D2R), m[1] + weit * cos(g * D2R), h],
            zu = frei ? Z.reduce((n, z, j) => n + (frei(E, z) ? 0 : j ? 1 : 1.5), 0) + UNTERWEGS.reduce((n, z) => n + (frei(E, z) ? 0 : 0.5), 0) : 0, // prettier-ignore
            // (nor one of the two right before the eye or in the line of sight, wherever they come to stand)
            davor = X
              ? [X.da, X.M, X.S0].filter(Boolean).reduce((n, q) => {
                  const d = hypot(q[0] - E[0], q[1] - E[1]),
                    im = [X.S0, X.wer].some(z => {
                      const l = hypot(z[0] - E[0], z[1] - E[1]) || 1,
                        s = ((q[0] - E[0]) * (z[0] - E[0]) + (q[1] - E[1]) * (z[1] - E[1])) / l;
                      return s > 0 && s < l - 0.4 && Math.abs((q[0] - E[0]) * (z[1] - E[1]) - (q[1] - E[1]) * (z[0] - E[0])) / l < 0.4; // prettier-ignore
                    });
                  return n + (d < 1.7 ? 1.7 - d + 0.5 : 0) + (im ? 0.7 : 0);
                }, 0)
              : 0,
            // (a machine between the eye and the work would have to go: not the one he works at)
            c = zu + davor + (weg && !pile ? 1.4 * weg(E, Z) : 0) + (pile || !X ? 0.12 * i : 0.9 * max(0, cos((g - ruecken) * D2R)) + 0.25 * Math.abs(cos((g - ruecken) * D2R)) + 0.45 * (1 - cos((g - X.mitte) * D2R))) + (h > 2 ? 0.5 : 0); // prettier-ignore
          if (!best || c < best.c - 1e-9) best = { c, E };
        }
      H.kam = { id: s.id, f: !!frei, E: best.E, m };
    }
    // (the camera turns a little with whoever carries)
    const w = !pile && X && H.leute[X.i],
      m = H.kam.m;
    return [H.kam.E, w ? [mix(m[0], w.x, 0.45), mix(m[1], w.y, 0.45), m[2]] : m, 44, s.id];
  }
  function frei(H) {
    H.G.removeFromParent();
    for (const o of [H.bund, ...H.leiste]) FSTOFF.frei(o);
  }
  return {
    bau,
    stelle,
    ruht,
    leute,
    blick,
    frei,
    vor: (H, s) => s.laden.art === 'stapel' || s.laden.X !== undefined || (s.laden.X = einzelnVor(H, s)),
  };
})();
if (typeof window !== 'undefined') window.GGFLADEN = GGFLADEN;
