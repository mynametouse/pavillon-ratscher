// ===================== V42: somebody brings the wood to the next place – to watch (GGFWAGEN) =====================
// Between two steps of „Vom Block zum Brett“ nothing jumps from machine to machine any more: the boards lie on a trolley, the block on a low lifting table, the panels on their cart, and
// one of the two takes hold of the bar, lets the brake go with his foot, pushes it along the way to the next place, brakes, lets go. To a neighbour he carries four or five boards in his
// arms. Measures, nets and the way itself: fert/fert_wagen.js (FWAGEN); how people walk and hold: gg/gg_hand.js. All in the frame of the saw (x, y on the ground, z up, metres).
//   GGFWAGEN.bau(GR, { B, P, bretter, r }, S) → H    P: FBLOCK.plan(B); bretter(n, state) as Z.bretter of GGFSTAT; r: the rig of the film, if there is one (its pictures of grain for the
//                                                    panels and the block, as gg/gg_fs_leim.js takes them). A cart is there as soon as it has been put somewhere
//   GGFWAGEN.richte(L) → L       once, with all trips of the film in their order: says how each cart really stands at both ends (von.az, nach.az), so that it leaves as it came
//   GGFWAGEN.dauer(f)            seconds of this trip, 2.4 … 7: what it takes to turn into its place counts, too      .dauer(m, was)  a guess from the metres alone
//   GGFWAGEN.steht(H, { x, y, az, z }, last)    a cart at rest with what lies on it: { was: which cart, zu, n }; n 0 or left out: empty; none at all: the trolley, empty
//   GGFWAGEN.parke(H, park, z, not)    empty carts stand where the ground plan has a place for them: park { bretter, block, platten: [x, y, az] | { x, y, az } } (plan.park of
//                                fert/fert_halle.js), not: ['block', …] those that are needed elsewhere just now. A trip with n: 0 brings an empty one there
//   GGFWAGEN.ruht(H)             nobody carries anything (the armful and what it is put down on vanish; the carts stay)
//   GGFWAGEN.stelle(H, f, u)     the trip f at u 0 … 1, from u alone:
//       f = { was: 'bretter' | 'block' | 'platten' | 'arm', zu: state of the boards (arm: 'platten', too), n: how many (arm: 5, panels 4), P: [[x, y] …], m, z, von: { x, y, az }, nach: { x, y, az } }
//       more, if wished: d: its seconds (else dauer(f)), wer: 0 | 1 who goes, quer: the block on edge across the table, as the scene „hubtisch“ has it; for an armful von.auf, nach.auf:
//       [x, y, z, az] where the boards lie before and after (else he has them in his arms all the time). z: how high the floor is, a number or a function (x, y) → z
//       A cart with a bar at both ends (all but the block's) is taken by the end that lies behind: az or az + 180, it looks the same
//   GGFWAGEN.leute(H, dt, auch)  the one who pushes (auch: the other one, a w as in GGFSTAT)      .frei(H)
//   GGFWAGEN.ton(H)              a soft rolling, for FTON.lauf; its klang, if there is one: a single sound that is due just now, once, for FTON.klang (the brake, the wood put down)
//   GGFWAGEN.blick(H, u, frei) → [eye, aim, angle, name]   beside him and a little ahead; on longer ways a second one that sees him come. frei([x, y, z], [x, y, z]) → true: nothing between
import * as THREE from 'three';
import { FBLOCK } from '../fert/fert_block.js';
import { FHALLE } from '../fert/fert_halle.js';
import { FSTOFF } from '../fert/fert_stoff.js';
import { FNETZ } from '../fert/fert_netz.js';
import { FWAGEN } from '../fert/fert_wagen.js';
import { MODFORM } from '../werk/mod_form.js';
import { MODMOEBEL } from '../werk/mod_moebel.js';
import { MODSTOFF } from '../werk/mod_stoff.js';
import { GGFKIT } from './gg_fertigung_kit.js';
import { GGFPRESSE } from './gg_fertigung_presse.js';
import { GGFSTAT } from './gg_fertigung_station.js';
import { GGFZWEI } from './gg_fertigung_zwei.js';
import { GGGRIFFE } from './gg_hand_griffe.js';
export const GGFWAGEN = (() => {
  const { clamp, teil, mix, v3, ort, viele, ausNetz } = GGFKIT,
    { sin, cos, max, min, hypot, atan2, abs, round, ceil, floor, PI } = Math,
    D2R = PI / 180,
    { MASS, wrap } = FWAGEN;
  const STAPEL = 5; // so many boards are an armful
  // ---------------------------------------------------------------- hands at the bar, a foot at the brake ----------------------------------------------------------------
  // What free hands cannot do (gg/gg_hand.js): a foot on the pedal while both hands go to the bar. It joins the grips of gg/gg_hand_griffe.js; where all of it is says stelle, picture by
  // picture, in the frame of G. halt: 0 his arms hang … 1 they are at the bar; auf: how far the foot is at the pedal; steil: posts instead of a bar
  const BR = { G: null, l: [0, 0, 0], r: [0, 0, 0], halt: 0, auf: 0, tritt: 0, fuss: [0, 0, 0], an: [0, 0, 0], steil: false, faust: 0.0165 }; // prettier-ignore
  const _a = v3(),
    _f = v3(),
    _t = v3(),
    _b = v3();
  const inIhm = (K, p) => {
    BR.G.localToWorld(ort(...p, _a));
    const a = K.fr.az * D2R,
      x = _a.x - K.fr.x,
      y = -_a.z - K.fr.y;
    return _a.set(y * sin(a) - x * cos(a), _a.y - K.fr.z, x * sin(a) + y * cos(a));
  };
  GGGRIFFE.ART.rollwagen = {
    weich: true,
    abstand: 0.55,
    stand(K) {
      K.ab = 0.55;
    },
    bewege(K, t, H, G) {
      const k = BR.auf,
        g = BR.halt,
        sk = K.sk;
      // (his weight goes over the left leg while the right foot is ahead)
      G.steh(H, 0.3, 0.05, 0.01 + 0.012 * k, 0.05 + 0.11 * g);
      inIhm(K, BR.fuss);
      H.hx = 0.05 * k;
      H.fR.x = mix(H.fR.x, _a.x, k);
      H.fR.z = mix(H.fR.z, _a.z - 0.17, k); // (the toes on the pedal)
      H.fR.y = max(0, _a.y * k + 0.05 * sin(PI * k) * (1 - BR.tritt));
      H.fR.yaw = mix(H.fR.yaw, 0.06, k);
      for (const [Z, p, s] of [
        [H.L, BR.l, 1],
        [H.R, BR.r, -1],
      ]) {
        inIhm(K, p);
        // from beside his leg to the bar, over it from above
        _b.set(s * 0.255 * sk, 0.81 * sk, 0.07);
        _a.lerpVectors(_b, _a, g);
        _a.y += 0.07 * sin(PI * g);
        if (BR.steil) _f.set(-s * 0.4 * g, mix(-1, 0.08, g), mix(0.16, 0.92, g));
        else _f.set(-s * 0.05 * (1 - g), mix(-1, -0.36, g), mix(0.16, 0.93, g));
        if (BR.steil) _t.set(-s * 0.25 * (1 - g), mix(0.15, 1, g), 1 - g);
        else _t.set(-s * mix(0.25, 1, g), 0.15 * (1 - g), 1 - g);
        G.hand(Z, _a, _f, _t, g > 0.6 ? (BR.steil ? 'rund' : 'greif') : 'locker', g > 0.6 ? BR.faust : 0.004);
      }
      G.blick(H, inIhm(K, BR.an), 0.85);
    },
  };
  // ---------------------------------------------------------------- the carts ----------------------------------------------------------------
  const _e = new THREE.Euler(),
    _q = new THREE.Quaternion(),
    _q2 = new THREE.Quaternion(),
    _p = v3(),
    _s = v3(1, 1, 1),
    X = v3(1, 0, 0);
  const dreh = (q, az = 0, kx = 0, ky = 0) => q.setFromEuler(_e.set(kx * D2R, -az * D2R, ky * D2R, 'YXZ'));
  const gruppe = (...L) => {
    const g = new THREE.Group();
    g.userData.noMerge = true;
    for (const o of L) g.add(o);
    return g;
  };
  const still = g => {
    g.traverse(m => {
      m.userData.noMerge = true;
      m.frustumCulled = false;
    });
    return g;
  };
  // one panel, its length along x: with the picture of its grain in the page, in strips of colour on the workbench (as platteL of gg/gg_fs_leim.js)
  function platteL(r, P) {
    const w = P.w / 1000,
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
    for (let i = 0; i < k; i++)
      N.quader(-l / 2, l / 2, -w / 2 + (i * w) / k, -w / 2 + ((i + 1) * w) / k, -0.009, 0.009, FNETZ.hell(c0, 0.82 + 0.34 * z()), { f: 0 }); // prettier-ignore
    return ausNetz(N.fertig(), 'platte');
  }
  // the block: the film's own, whole again, or panels in shades; .userData.setz(quer) lays it down
  function blockVon(r, P) {
    const L = FWAGEN.blockLage(P),
      g = gruppe();
    if (r && r.ganz && r.ganz.userData.oben) {
      const m = r.ganz,
        k = m.geometry.clone(),
        l = P.l / 1000;
      for (const i of m.userData.oben) {
        k.attributes.position.setY(i, l);
        if (i > 7) k.attributes.uv.setY(i, P.l / 800);
      }
      // (its frame: x the panels' breadth, y down the grain, z from panel to panel)
      k.translate(0, -l / 2, 0);
      k.applyMatrix4(new THREE.Matrix4().makeBasis(L.stehend ? v3(0, 1, 0) : v3(1, 0, 0), v3(0, 0, -1), L.stehend ? v3(1, 0, 0) : v3(0, 1, 0))); // prettier-ignore
      if (L.stehend) k.index && k.index.array.reverse(); // (mirrored: its faces look outwards again)
      g.add(GGFKIT.netz(k, m.material, 'block'));
    } else g.add(FSTOFF.gruppe(FWAGEN.block(L.b, L.h, L.l, P.platten, L.stehend), 'block'));
    return g;
  }
  function bau(GR, { B, P, bretter, r = null }, S = null) {
    const G = gruppe();
    G.name = 'fert-wagen';
    GR.add(G);
    const H = { G, F: gruppe(), B, P, S, r, bretter, W: {}, arm: null, T: new Map(), um: new Map(), f: null, t: 0, w: {}, w2: {}, ich: null, wer: 0, klang: null }; // prettier-ignore
    G.add(H.F);
    // (his own frame: the floor under his feet is its zero)
    for (const was of ['bretter', 'block', 'platten']) {
      const M = MASS[was],
        g = gruppe(),
        W = { was, M, G: g, V: {}, key: '', ort: '' };
      g.visible = false;
      G.add(g);
      if (was === 'platten') {
        const s = MODFORM.sammler();
        s.spiegel(() => MODMOEBEL.plattenwagen(s, { w: M.l, d: M.w, h: M.h }));
        const k = MODSTOFF.gruppe({
          fertig: () => s.fertig().filter(q => q.name !== 'Platten' && q.name !== 'Rollen'),
        });
        k.rotation.y = -PI / 2; // (there its length is x)
        g.add(k);
        W.pl = viele(platteL(r, P), P.platten);
        W.pl.G.userData.lose = true;
        g.add(W.pl.G);
      } else {
        const N = was === 'block' ? FWAGEN.hubwagen() : FWAGEN.rollwagen({ faecher: FWAGEN.faecher(LADUNG(P, B)) });
        g.add(FSTOFF.gruppe(N, 'fest'));
        if (was === 'block') {
          g.add((W.bremse = FSTOFF.gruppe(N, 'bremse')));
          GGFKIT.setz(W.bremse, 0, ...FWAGEN.HUB.bremse);
          g.add((W.quer = FSTOFF.gruppe(N, 'quer')), (W.block = blockVon(r, P)));
          W.block.userData.lose = true;
        } else {
          g.add((W.rechen = FSTOFF.gruppe(N, 'rechen')));
          const n = FNETZ.neu();
          n.teil('leiste').stoff('matt');
          n.quader(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, '#d9c092', { f: 0 });
          W.leisten = viele(ausNetz(n.fertig(), 'leiste'), 2 * max(P.scheiben || 0, LADUNG(P, B)) + 8);
          W.leisten.G.userData.lose = true;
          g.add(W.leisten.G);
        }
      }
      // the castors
      const C = FWAGEN.rolle(was).fertig();
      for (const [k, n] of [
        ['gabel', M.rollen.length],
        ['rad', M.rollen.length],
        ['hebel', M.stopp],
      ])
        if (n) {
          g.add((W[k] = viele(ausNetz(C, k), n)).G);
          W[k].zahl(n);
        }
      still(g);
      H.W[was] = W;
    }
    return H;
  }
  // boards in one state, made when they are first needed (richte asks for all of them at once)
  function satz(H, W, zu, n) {
    let V = W.V[zu];
    if (!V || V.n < n) {
      if (V) V.G.removeFromParent();
      V = W.V[zu] = H.bretter(n, zu);
      V.n = n;
      still(V.G);
      V.G.userData.lose = V.G.userData.fremd = true;
      W.G.add(V.G);
    }
    return V;
  }
  const NASS = /^(nass|oel)$/;
  // V58: out of a block of whole panels come more small boards than go on it at once: two trips
  const LADUNG = (P, B) => ceil(P.n / max(1, ceil(P.n / FBLOCK.PASST(B))));
  // … and the strips, as many side by side as the board is long, on top of the two piles
  function streifen(H, W, n, mit) {
    const T = H.P.teil,
      V = W.V.streifen;
    if (!mit || !T || !T.je) return;
    const S9 = V || (W.V.streifen = H.bretter(H.P.scheiben, 'streifen'));
    if (!V) {
      S9.n = H.P.scheiben;
      still(S9.G);
      S9.G.userData.lose = S9.G.userData.fremd = true;
      W.G.add(S9.G);
    }
    const [, , z0] = FWAGEN.brett(n - 1, n, H.B),
      h = H.P.dicke / 1000,
      s = T.streif / 1000;
    for (let i = 0; i < mit; i++) {
      const j = floor(i / 2),
        q = j % T.je;
      S9.setz(i, (q - (T.je - 1) / 2) * (s + 0.002), (i % 2 ? 1 : -1) * FWAGEN.ROLL.stapel, z0 + (H.B.h / 1000 + h) / 2 + 0.002 + floor(j / T.je) * (h + 0.001), 0.6 * sin(i * 3.1), 0, 0); // prettier-ignore
    }
    S9.zahl(mit);
  }
  // (voll: so many come onto it in all – their places are those of the full load)
  function lade(H, W, zu, n, quer, mit = 0, voll = 0) {
    const key = `${zu} ${n} ${!!quer} ${mit} ${voll}`;
    if (W.key === key) return;
    W.key = key;
    if (W.was === 'platten') {
      const k = min(n || 0, H.P.platten);
      for (let i = 0; i < k; i++) {
        const [x, y, z, az, kx, ky] = FWAGEN.platte(i, H.P);
        W.pl.setz(i, ort(x, y, z, _p), dreh(_q, az, kx, ky));
      }
      W.pl.zahl(k);
    } else if (W.was === 'block') {
      const L = FWAGEN.blockLage(H.P);
      W.block.visible = !!n;
      W.quer.visible = !!quer;
      if (quer) {
        // (as at the end of „hubtisch“: on its narrow side across the platform, on two round woods)
        W.block.rotation.set(0, PI / 2, L.stehend ? 0 : PI / 2, 'YXZ');
        GGFKIT.setz(W.block, 0, 0.17, FWAGEN.HUB.tief + FWAGEN.HUB.ueber + H.P.w / 2000);
      } else {
        W.block.rotation.set(0, 0, 0);
        GGFKIT.setz(W.block, 0, L.y, FWAGEN.HUB.tief + L.h / 2);
      }
    } else {
      const nass = NASS.test(zu),
        N = voll || max(zu === 'scheibe' ? 0 : LADUNG(H.P, H.B), n || 0);
      for (const k in W.V) W.V[k].zahl(0);
      let k = 0;
      W.rechen.visible = nass;
      W.leisten.zahl(0);
      if (!n) return;
      const V = satz(H, W, zu, N);
      for (let i = 0; i < n; i++) {
        V.setz(i, ...FWAGEN.brett(i, N, H.B, nass));
        if (!nass) for (const [x, y, z, l] of FWAGEN.leisten(i, N, H.B)) W.leisten.setz(k++, ort(x, y, z, _p), GGFKIT.AUFRECHT, _s.set(FWAGEN.ROLL.leiste[0], FWAGEN.ROLL.leiste[1], l)); // prettier-ignore
      }
      V.zahl(n);
      W.leisten.zahl(k);
      streifen(H, W, n, mit);
    }
  }
  const boden = (z, x, y) => (typeof z === 'function' ? z(x, y) : z || 0);
  // a cart at its place, its castors turned as they are, its brake (0 off … 1 on)
  function setzWagen(W, x, y, az, z, rollen, stopp) {
    const M = W.M,
      g = W.G,
      s = sin(az * D2R),
      c = cos(az * D2R);
    g.visible = true;
    if (typeof z === 'function') {
      // the ground is not level: it stands on all four wheels
      const e = M.rollen.map(([a, b]) => z(x + a * c + b * s, y - a * s + b * c)),
        ya = abs(M.rollen[0][1]),
        xa = abs(M.rollen[0][0]);
      let v = 0,
        q = 0;
      M.rollen.forEach(([a, b], i) => ((v += (Math.sign(b) * e[i]) / 2), (q += (Math.sign(a) * e[i]) / 2)));
      ort(x, y, e.reduce((a, b) => a + b, 0) / 4, g.position);
      dreh(g.quaternion, az, atan2(v, 2 * ya) / D2R, atan2(q, 2 * xa) / D2R);
    } else {
      ort(x, y, z || 0, g.position);
      dreh(g.quaternion, az);
    }
    g.updateMatrix();
    const [, hy, hz] = FWAGEN.hebelOrt(M);
    M.rollen.forEach(([a, b], i) => {
      const [w, r] = rollen ? rollen[i] : [0, 0];
      dreh(_q, w);
      W.gabel.setz(i, ort(a, b, 0, _p), _q);
      const sw = sin(w * D2R),
        cw = cos(w * D2R);
      if (i < M.stopp) {
        _q2.setFromAxisAngle(X, (4 + 17 * stopp) * D2R).premultiply(_q);
        W.hebel.setz(i, ort(a + hy * sw, b + hy * cw, hz, _p), _q2);
      }
      W.rad.setz(i, ort(a - M.nach * sw, b - M.nach * cw, M.rad, _p), _q.multiply(_q2.setFromAxisAngle(X, -r)));
    });
    if (W.bremse) W.bremse.rotation.x = 20 * D2R * stopp;
    W.ort = '';
  }
  // (wo: an object, or [x, y, az] as the ground plan has it)
  function steht(H, ort0, last, hoch) {
    const wo = Array.isArray(ort0) ? { x: ort0[0], y: ort0[1], az: ort0[2], z: hoch } : ort0.z === undefined ? Object.assign({}, ort0, { z: hoch }) : ort0; // prettier-ignore
    const W = H.W[(last && last.was) || 'bretter'];
    if (!W) return;
    lade(H, W, (last && last.zu) || 'roh', last ? (last.n ?? 0) : 0, last && last.quer, (last && last.mit) || 0, (last && last.voll) || 0); // prettier-ignore
    const o = `${wo.x} ${wo.y} ${wo.az} ${typeof wo.z === 'function' ? 'f' : wo.z || 0}`;
    if (W.ort === o && W.G.visible) return;
    setzWagen(W, wo.x, wo.y, H.um.get(platz(W.was, wo)) ?? wo.az, wo.z, null, 1);
    W.ort = o;
  }
  // the empty ones, each where the ground plan has a place for it; nicht: those that are needed just now
  function parke(H, park, hoch, nicht = []) {
    for (const was in H.W) if (park && park[was] && !nicht.includes(was)) steht(H, park[was], { was, n: 0 }, hoch);
  }
  // ---------------------------------------------------------------- a trip ----------------------------------------------------------------
  const platz = (was, o) => `${was} ${o.x} ${o.y} ${o.az}`;
  const dauer = (m, was) => (typeof m === 'object' ? FWAGEN.bahn(m, m.d).d : FWAGEN.dauer(m, was));
  // (reckoned once: the story asks again and again, sometimes with a new object that says the same)
  function fahrt(H, f) {
    const key = JSON.stringify([f.was, f.was === 'arm' && f.zu === 'platten', f.P, f.von, f.nach, f.d]);
    let T = H.T.get(key);
    if (!T) {
      if (H.T.size > 200) H.T.clear();
      H.T.set(key, (T = FWAGEN.bahn(f, f.d)));
      if (T.M.griff && !T.M.beide) {
        // (which way it looks at both ends: so it stands there afterwards, too)
        H.um.set(platz(T.was, f.von), T.e0);
        H.um.set(platz(T.was, f.nach), T.e1);
      }
    }
    return T;
  }
  function richte(L) {
    const wo = {},
      grad = a => round(wrap(a) * 1e6) / 1e6;
    for (const f of L) {
      const was = f.was || 'bretter';
      if (was === 'arm') continue;
      if (wo[was] !== undefined && MASS[was].beide) f.von = Object.assign({}, f.von, { az: wo[was] });
      const T = FWAGEN.bahn(f, f.d);
      f.von = Object.assign({}, f.von, { az: grad(T.e0) });
      f.nach = Object.assign({}, f.nach, { az: grad(T.e1) });
      wo[was] = f.nach.az;
    }
    return L;
  }
  const _m = v3();
  function stelle(H, f0, u) {
    const f = vonHand(H, f0),
      T = fahrt(H, f),
      t = clamp(u, 0, 1) * T.d,
      w = FWAGEN.bei(T, t, H.w);
    // (what one hears once: only when the story runs over it, not when one jumps)
    if (H.bahn !== T) H.klang = null;
    if (H.bahn === T && t > H.t && t - H.t < 0.4)
      for (const [s, k] of T.M.griff ? [[0.34, 'klack'], [T.d - T.ab + 0.36, 'klack']] : f.nach.auf ? [[T.d - 0.14, 'holz']] : []) if (H.t < s && t >= s) H.klang = k; // prettier-ignore
    H.f = f;
    H.bahn = T;
    H.t = t;
    H.u = u;
    H.wer = f.wer || 0;
    const [mx, my, ma] = w.mann,
      zm = boden(f.z, mx, my);
    // (his frame)
    H.F.position.y = zm;
    H.F.updateMatrix();
    ruht(H);
    return (H.ich = T.was === 'arm' ? traegt(H, f, T, w, t) : schiebt(H, f, T, w, t, mx, my, ma, zm));
  }
  function schiebt(H, f, T, w, t, mx, my, ma, zm) {
    const W = H.W[T.was],
      M = T.M;
    lade(H, W, f.zu || 'roh', f.n ?? (T.was === 'block' ? 1 : T.was === 'platten' ? H.P.platten : LADUNG(H.P, H.B)), f.quer, f.mit); // prettier-ignore
    // ---- the brake: off before it rolls, on when it stands ----
    const ab = w.teil === 'ab',
      e = t - T.d + T.ab, // seconds since it stands
      stopp = w.teil === 'an' ? 1 - teil(t, 0.3, 0.38) : ab ? teil(e, 0.3, 0.4) : 0;
    setzWagen(W, w.x, w.y, w.az, f.z, w.rollen, stopp);
    // a place of the cart in his frame
    const am = (x, y, z) => {
        ort(x, y, z, _m).applyMatrix4(W.G.matrix);
        return [_m.x, -_m.z, _m.y - zm];
      },
      a = w.az * D2R,
      // (he leans into it as long as it gets faster, and comes closer when it stops)
      v1 = FWAGEN.bei(T, min(T.d, t + 0.14), H.w2).v,
      v0 = FWAGEN.bei(T, max(0, t - 0.14), H.w2).v,
      lehnt = w.teil === 'rollt' ? clamp((v1 - v0) / 0.28, -0.4, 1.5) * 0.036 * teil(t, T.an, T.an + 0.25) * (1 - teil(t, T.d - T.ab - 0.25, T.d - T.ab)) : 0, // prettier-ignore
      ich = { x: mx - lehnt * sin(a), y: my - lehnt * cos(a), az: ma, an: null, l: am(...M.griff[0]), r: am(...M.griff[1]) }; // prettier-ignore
    if (w.teil === 'rollt') {
      const s = sin(a),
        c = cos(a),
        // so far ahead he looks, at last to the place itself
        n = FWAGEN.bei(T, min(T.d - T.ab, t + 1.5), H.w2),
        q = n.schnitt === w.schnitt ? n : w;
      ich.an = [q.x + 1.4 * sin(q.az * D2R), q.y + 1.4 * cos(q.az * D2R), 1.1];
      if (T.was === 'platten') {
        // round the two posts at its end
        ich.lh = { art: 'rund', r: M.faust, f: [0.4 * c + s, -0.4 * s + c, 0.1], n: [c - 0.2 * s, -s - 0.2 * c, 0] };
        ich.rh = { art: 'rund', r: M.faust, f: [-0.4 * c + s, 0.4 * s + c, 0.1], n: [-c - 0.2 * s, s - 0.2 * c, 0] };
      } else ich.lh = ich.rh = { art: 'greif', r: M.faust, f: [0.93 * s, 0.93 * c, -0.36], n: [0.3 * s, 0.3 * c, -1] };
      return ich;
    }
    // ---- he stands: hands to the bar and off it, the foot at the pedal ----
    const [, hy] = FWAGEN.hebelOrt(M),
      i = 0,
      wr = (w.rollen[i] ? w.rollen[i][0] : 0) * D2R,
      pedal = M.stopp ? [M.rollen[i][0] + (hy - 0.082) * sin(wr), M.rollen[i][1] + (hy - 0.082) * cos(wr), M.fuss[2] - 0.02 * stopp] : [M.fuss[0], M.fuss[1], M.fuss[2] - 0.022 * stopp]; // prettier-ignore
    Object.assign(BR, {
      G: H.F,
      l: ich.l,
      r: ich.r,
      halt: ab ? 1 - teil(e, 0.5, T.ab) : teil(t, 0, 0.3),
      auf: ab ? teil(e, 0.02, 0.27) * (1 - teil(e, 0.45, 0.72)) : teil(t, 0.03, 0.27) * (1 - teil(t, 0.4, 0.6)),
      tritt: ab ? teil(e, 0.2, 0.3) * (1 - teil(e, 0.42, 0.5)) : teil(t, 0.2, 0.28) * (1 - teil(t, 0.38, 0.44)),
      fuss: am(...pedal),
      an: am(0.1, 0.1, ab ? mix(0.4, 0.9, teil(e, 0.4, 0.8)) : mix(0.4, 0.9, teil(t, 0.35, 0.6))),
      steil: T.was === 'platten',
      faust: M.faust,
    });
    return Object.assign(ich, { l: null, r: null, tut: 'rollwagen', eilt: true, an: BR.an });
  }
  // ---- the panels without a cart, four at a time: from the end of the table where they were looked over (the scene „plattenwagen“, gg/gg_fs_leim.js) to the stand behind the gluing table. The
  // film says where a cart would stand there; where the piles are, and the way between them, says the ground plan ----
  const PILE = { ende: 0.52, hoch: 0.86, ab: 0.62 }; // (the pile's end and the table's top in the frame of that place, and so far from its middle he stands)
  function vonHand(H, f) {
    const p = f.was === 'arm' && f.zu === 'platten' && !f.von.auf && H.S && H.S.halle && H.S.halle.plan;
    if (!p || !p.ort[f.a] || !p.ort[f.b]) return f;
    if (H.hand && H.hand.f === f && H.hand.p === p) return H.hand.g;
    const A = p.ort[f.a],
      B = p.ort[f.b],
      am = (o, x, y, az) => {
        const s = sin((o.az || 0) * D2R),
          c = cos((o.az || 0) * D2R);
        return [o.x + x * c + y * s, o.y - x * s + y * c, (o.az || 0) + az];
      },
      n = min(f.n || PLATTEN, H.P.platten),
      x0 = PILE.ende - H.P.l / 2000,
      dran = 0.225 + H.P.w / 2000,
      bock = !B.szene, // (the film's own table: the stand is there)
      von = [am(A, x0, -PILE.ab, 0), am(A, x0, PILE.ab, 180)],
      nach = bock
        ? [am(B, 0, -GGFPRESSE.YV - dran, 0), am(B, 0, -GGFPRESSE.YV + dran, 180)]
        : [[f.nach.x, f.nach.y, f.nach.az]],
      // (looked for between two places a step behind him, clear of the furniture)
      ab = ([x, y, az]) => ({ wagen: [x - 0.33 * sin(az * D2R), y - 0.33 * cos(az * D2R), az] }),
      Q = Object.assign({}, p, { ort: Object.assign({}, p.ort) });
    let best = null;
    for (const [i, a] of von.entries())
      for (const [j, b] of nach.entries()) {
        Q.ort.von = ab(a);
        Q.ort.hin = ab(b);
        const w = FHALLE.weg(Q, 'von', 'hin', { was: 'arm', r: 0.5, grob: true }),
          // (between the table and the stand it is narrow: only where he cannot come from behind)
          k = w && w.m + (w.frei ? 0 : 6) + 0.4 * max(0, w.stoesst) + 0.2 * i + 2 * j;
        if (w && (!best || k < best.k)) best = { k, a, b, P: w.P };
      }
    let g = f;
    if (best) {
      const { a, b } = best,
        [ax, ay] = am(A, x0, 0, 0),
        [bx, by] = am(B, 0, -GGFPRESSE.YV, 0);
      g = Object.assign({}, f, {
        // (no corner a step before he is there)
        P: [a.slice(0, 2), ...best.P.slice(1, -1).filter(q => [a, b].every(e => hypot(q[0] - e[0], q[1] - e[1]) > 0.75)), b.slice(0, 2)], // prettier-ignore
        von: { x: a[0], y: a[1], az: a[2], auf: [ax, ay, boden(f.z, ax, ay) + PILE.hoch, a[2]] },
        nach: { x: b[0], y: b[1], az: b[2] },
      });
      // (the last of the ways: the others lie there already)
      if (bock) g.nach.auf = [bx, by, boden(f.z, bx, by) + GGFPRESSE.HV + (H.P.platten - n) * DICK, b[2]];
    }
    H.hand = { f, p, g };
    return g;
  }
  // nobody has anything in his arms
  function ruht(H) {
    if (!H.arm) return;
    H.arm.G.visible = false;
    if (H.arm.rest) H.arm.rest.G.visible = false;
  }
  const PLATTEN = 4, // so many panels he carries
    DICK = 0.0181; // one of them, and the air to the next
  // panels lying flat, set like boards
  function flach(H, G) {
    const v = viele(platteL(H.r, H.P), H.P.platten);
    v.G.userData.lose = true;
    still(v.G);
    G.add(v.G);
    return { G: v.G, setz: (i, x, y, z, az) => v.setz(i, ort(x, y, z, _p), dreh(_q, az)), zahl: k => v.zahl(k) };
  }
  // ---- an armful to the neighbour ----
  function traegt(H, f, T, w, t) {
    const last = f.zu === 'platten',
      B = last ? { l: H.P.l, b: H.P.w, h: 18 } : H.B,
      n = last ? min(f.n || PLATTEN, H.P.platten) : min(f.n || STAPEL, 6),
      h = B.h / 1000,
      zu = f.zu || 'roh',
      // the panels: a little lower, his hands under them near his belly
      hoch = last ? 0.95 : 1.0,
      yh = last ? 0.13 - B.b / 2000 : -0.01;
    if (!H.arm) {
      H.arm = { was: 'arm', G: gruppe(), V: {}, key: '' };
      H.G.add(H.arm.G);
    }
    const A = H.arm;
    A.G.visible = true;
    if (A.key !== zu + n) {
      A.key = zu + n;
      for (const k in A.V) A.V[k].zahl(0);
      const V = last ? (A.V.platten ||= flach(H, A.G)) : satz(H, A, zu, 6);
      for (let i = 0; i < n; i++) V.setz(i, 0.004 * sin(i * 2.4), 0.004 * sin(i * 1.7), (i + 0.5) * (h + 0.0004), 1.1 * sin(i * 4.1), 0, 0); // prettier-ignore
      V.zahl(n);
    }
    const [mx, my] = w.mann,
      az = w.az,
      a = az * D2R,
      vor = 0.225 + B.b / 2000,
      zm = H.F.position.y,
      // it goes a little with his steps
      wippt = w.teil === 'rollt' ? 0.006 * sin((w.s / 0.72) * 2 * PI) * min(1, w.v) : 0;
    let P = [mx + vor * sin(a), my + vor * cos(a), hoch + wippt, az],
      k = 1;
    // from where they lie and to where they will lie, if that is known
    const von = f.von.auf,
      nach = f.nach.auf,
      e = T.d - t;
    if (last && nach) {
      const q = JSON.stringify([nach, n]),
        m = H.P.platten - n;
      A.rest ||= flach(H, H.G);
      A.rest.G.visible = true;
      if (A.liegt !== q) {
        A.liegt = q;
        for (let i = 0; i < m; i++) A.rest.setz(i, nach[0] + 0.004 * sin(i * 2.9), nach[1] + 0.004 * sin(i * 1.3), nach[2] + (i + 0.5 - m) * DICK, nach[3] + 0.5 * sin(i * 3.7)); // prettier-ignore
        A.rest.zahl(m);
      }
    }
    if (von) {
      k = teil(t, 0.14, T.an + 0.1);
      if (k < 1) P = zwischen([von[0], von[1], von[2] - zm, von[3] ?? f.von.az], P, k);
    }
    if (nach) {
      const q = teil(e, 0.14, T.ab + 0.1);
      if (q < 1) P = zwischen([nach[0], nach[1], nach[2] - zm, nach[3] ?? f.nach.az], P, q);
      k = min(k, q);
    }
    ort(P[0], P[1], P[2] + zm, A.G.position);
    dreh(A.G.quaternion, P[3]);
    A.G.updateMatrix();
    const b = P[3] * D2R,
      s = sin(b),
      c = cos(b),
      am = (x, y, z) => [P[0] + x * c + y * s, P[1] - x * s + y * c, P[2] + z],
      xh = B.l / 2000,
      ich = { x: mx, y: my, az, an: w.teil === 'rollt' ? [mx + 2 * sin(a), my + 2 * cos(a), 1.0] : am(0, 0, 0.1) };
    {
      const am1 = q => ((ich.l = am(-q[0], q[1], q[2])), (ich.r = am(...q)));
      if ((von && t < 0.05) || (nach && e < 0.12)) {
        // his arms hang: from there they go to the wood, to there they come back
        const H0 = v => [mx + v * 0.25 * cos(a) + 0.07 * sin(a), my - v * 0.25 * sin(a) + 0.07 * cos(a), 0.8];
        ich.l = H0(-1);
        ich.r = H0(1);
        ich.lh = ich.rh = { art: 'locker', f: [0.16 * sin(a), 0.16 * cos(a), -1] };
      } else if (k < 0.3) {
        // where it lies he takes it by its ends, the palms against each other
        am1([xh + 0.003, last ? yh : -0.02, n * h * 0.5]);
        const F = v => [v * 0.1 * c + 0.8 * s, -v * 0.1 * s + 0.8 * c, -0.55];
        ich.lh = { art: 'flach', n: [c, -s, 0], f: F(1) };
        ich.rh = { art: 'flach', n: [-c, s, 0], f: F(-1) };
      } else {
        // under both ends, the palms up, the wrists below the edge
        am1([xh - 0.05, yh, -0.006]);
        const F = v => [v * 0.72 * c + 0.62 * s, -v * 0.72 * s + 0.62 * c, 0.3],
          N = v => [-v * 0.21 * c - 0.18 * s, v * 0.21 * s - 0.18 * c, 0.96];
        ich.lh = { art: 'flach', n: N(1), f: F(1) };
        ich.rh = { art: 'flach', n: N(-1), f: F(-1) };
      }
    }
    return ich;
  }
  // from place to place, [x, y, z, az]
  const zwischen = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k) + 0.05 * sin(PI * k), a[3] + wrap(b[3] - a[3]) * k]; // prettier-ignore
  // ---------------------------------------------------------------- the camera ----------------------------------------------------------------
  // Beside him and a little ahead, as high as an eye: his face, his hands, what lies there and the way before it. Where from is chosen once for a trip, among places from which nothing
  // stands between; it goes along with him, slower than he, so that he passes. On longer ways (always behind a cut) a second eye waits near the place he comes to.
  const _k = {};
  // the mill itself, always there in this frame: its head and what hangs on it, its rails [x0, x1, y0, y1, height]
  const SAEGE = [
    [0.12, 1.0, -0.85, 0.9, 1.75],
    [-0.9, 0.9, -0.5, 0.5, 0.65],
  ];
  const trifft = ([x0, x1, y0, y1, h], a, b) => {
    let t0 = 0,
      t1 = 1;
    for (const [u, v, lo, hi] of [
      [a[0], b[0], x0, x1],
      [a[1], b[1], y0, y1],
      [a[2], b[2], 0, h],
    ]) {
      const d = v - u;
      if (abs(d) < 1e-9) {
        if (u < lo || u > hi) return false;
        continue;
      }
      t0 = max(t0, min((lo - u) / d, (hi - u) / d));
      t1 = min(t1, max((lo - u) / d, (hi - u) / d));
    }
    return t0 < t1;
  };
  function wahl(H, T, sieht) {
    const frei = sieht && ((a, b) => !SAEGE.some(k => trifft(k, a, b)) && sieht(a, b));
    const zwei = T.schnitt > 0 || T.L > 4.2,
      tq = T.tq || (zwei ? T.an + (T.d - T.an - T.ab) * 0.56 : T.d),
      R = [];
    for (const [i, [a, b]] of (zwei
      ? [
          [0, tq],
          [tq, T.d],
        ]
      : [[0, T.d]]
    ).entries()) {
      // the way of this shot: where it begins and ends, which way it goes on the whole
      const bild = t => Object.assign({}, FWAGEN.bei(T, t, {})),
        p = bild(a + 0.001),
        q = bild(b - 0.001),
        lang = hypot(q.x - p.x, q.y - p.y),
        az = lang > 0.4 ? atan2(q.x - p.x, q.y - p.y) / D2R : p.az,
        W = [0.03, 0.2, 0.4, 0.6, 0.8, 0.97].map(k => bild(mix(a, b, k)));
      const L = [];
      for (const v of [1, -1])
        for (const w of i ? [40, 58, 76, 30, 92] : [58, 74, 42, 92])
          for (const h of frei ? [1.66, 2.1, 2.55, 3] : [1.66])
            for (const eng of frei ? [0, 0.45] : [0]) {
              const K = { a, b, i, az, v, w, r: 2.8, h, p, q };
              // (over the machines, or nearer than one likes: only where it has to be)
              let note = (h - 1.66) * 1.3 + eng * 0.8 + abs(w - (i ? 40 : 58)) / 60,
                nah = 9;
              for (const m of W) {
                const [auge] = ansicht(H, T, K, m);
                nah = min(nah, hypot(auge[0] - m.x, auge[1] - m.y));
                // his face, not his back; and not straight from ahead either: the load would hide his hands
                note += max(0, abs(wrap(atan2(auge[0] - m.mann[0], auge[1] - m.mann[1]) / D2R - m.mann[2])) - 72) / 60;
                note += max(0, 26 - abs(wrap(atan2(auge[0] - m.x, auge[1] - m.y) / D2R - m.az))) / 60;
              }
              // (far enough that the cart fits into the picture, too, where it turns towards the eye)
              K.r += max(0, 2.32 + T.M.l * 0.42 - nah) - eng;
              // (else from the side from which one watches the saw; and not across the line of the shot before)
              if (cos((az + v * w) * D2R) < 0) note += 0.5;
              if (i && R[0].v !== v) note += 0.4;
              // (a cut to nearly the same place looks like a stumble)
              if (i) {
                const vor = ansicht(H, T, R[0], R[0].q)[0],
                  nun = ansicht(H, T, K, p)[0];
                note += max(0, 32 - abs(wrap((atan2(vor[0] - R[0].q.x, vor[1] - R[0].q.y) - atan2(nun[0] - p.x, nun[1] - p.y)) / D2R))) / 20; // prettier-ignore
              }
              L.push(Object.assign(K, { note }));
            }
      L.sort((a, b) => a.note - b.note);
      // … nothing between: neither before his head nor before his hands nor before what he brings
      let best = L[0],
        gut = frei ? 99 : 0;
      for (const K of L) {
        if (K.note >= gut) break;
        let zu = K.note;
        for (const m of W) {
          if (zu >= gut) break;
          const [auge] = ansicht(H, T, K, m),
            zb = boden(H.f.z, m.x, m.y),
            k = T.was === 'arm' ? 0.4 : 0.5; // (from him to the bar)
          if (!frei(auge, [m.mann[0], m.mann[1], zb + 1.55])) zu += 1.2;
          if (!frei(auge, [mix(m.mann[0], m.x, k), mix(m.mann[1], m.y, k), zb + 0.98])) zu++;
          if (!frei(auge, [m.x, m.y, zb + 0.6])) zu++;
        }
        if (zu < gut) ((gut = zu), (best = K));
      }
      R.push(best);
    }
    return R;
  }
  // … at the moment w of the trip
  function ansicht(H, T, K, w) {
    const zb = boden(H.f.z, w.x, w.y),
      b = (K.az + K.v * K.w) * D2R,
      // it looks between the cart and him, so that both fit in: the front of the cart is nearer
      cx = mix(w.x, w.mann[0], 0.29),
      cy = mix(w.y, w.mann[1], 0.29),
      m = K.i ? 0.52 : 0.66,
      mx = mix((K.p.x + K.q.x) / 2, cx, m),
      my = mix((K.p.y + K.q.y) / 2, cy, m);
    return [
      [mx + K.r * sin(b), my + K.r * cos(b), zb + K.h],
      [cx, cy, zb + (T.was === 'arm' ? 0.96 : 0.8)],
    ];
  }
  function blick(H, u, frei) {
    const T = H.bahn,
      t = clamp(u, 0, 1) * T.d;
    if (!T.kam || T.kamVon !== !!frei) {
      T.kam = wahl(H, T, frei);
      T.kamVon = !!frei;
    }
    const K = T.kam.length > 1 && t >= T.kam[1].a ? T.kam[1] : T.kam[0],
      [auge, ziel] = ansicht(H, T, K, FWAGEN.bei(T, clamp(t, K.a + 0.001, K.b - 0.001), _k));
    return [auge, ziel, 44, 'weg' + (K.i + 1)];
  }
  // ---------------------------------------------------------------- the story's side ----------------------------------------------------------------
  function leute(H, dt, auch) {
    H.G.updateMatrixWorld(true);
    const L = [null, null];
    L[H.wer] = GGFSTAT.person(H.ich, H.wer, H.F);
    if (auch) L[1 - H.wer] = GGFSTAT.person(auch, 1 - H.wer, H.F);
    return GGFZWEI.arbeit(H.F, L, dt);
  }
  const TON = {};
  // rubber on slabs: a low, quiet rush that grows with the pace (the voices of a cut, no motor)
  function ton(H) {
    const v = H.bahn && H.bahn.was !== 'arm' ? H.w.v || 0 : 0;
    Object.assign(TON, { an: v > 0.1, rpm: 0, schneiden: 1, last: 0.11 * min(1, v / 1.2), v: 0, sauger: false, pumpe: false, nah: 0.5, agg: 0, klang: H.klang }); // prettier-ignore
    H.klang = null;
    return TON;
  }
  function frei(H) {
    const weg = o => {
      if (o.userData.fremd) return; // (the boards belong to the story)
      if (o.isMesh) o.geometry.dispose();
      o.children.forEach(weg);
    };
    weg(H.G);
    H.G.removeFromParent();
    H.T.clear();
  }
  // which way a cart at rest really looks (it stands as its last trip has left it)
  const schaut = (H, was, [x, y, az]) => H.um.get(platz(was, { x, y, az })) ?? az;
  return { bau, richte, steht, schaut, parke, ruht, stelle, leute, blick, ton, dauer, frei, fahrt, MASS, STAPEL };
})();
if (typeof window !== 'undefined') window.GGFWAGEN = GGFWAGEN;
