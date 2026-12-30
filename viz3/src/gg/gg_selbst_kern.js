// ===================== natur-hand: the workplace where one does it oneself (GGSKERN) =====================
// A timber on two trestles: laying the rule on, marking, squaring the line over, sawing – seen through one's own eyes, with the mouse and one
// button. Everything it needs is handed in, so that it runs in the app (gg/gg_selbst.js) and on the workbench page (tools/werkbank/selbst.js).
//   K = GGSKERN.bank(U, { ort: { x, y, z, az }, b, h, l, name, seed })      metres; ort as for a building: x runs to compass az, y ahead of the worker
//   U: { scene, mat(o), holz?, figur → the builder's figure | null, boden(x, y), dirty(shadow), ton(name, [x, y, z], { laut, rate, zug }),
//        lauf(name, [x, y, z]) → { vol(v), tempo(v), aus() }, seite() → width : height of the picture }
//   K.beginne('anzeichnen' | 'saegen')   K.zeiger(u, v)  −1 … 1 of the picture   K.taste(down)   K.takt(dt)   K.ende()
//   K.kam → { p, z, fov } for the camera (site metres)   K.hilfe → { kopf, text, taste, zahl }   K.fertig → null | { art, e }   K.S (tests)
// Rules: gg/gg_selbst_rein.js; pictures: gg/gg_selbst_bild.js; hands: gg/gg_selbst_griffe.js. Bench frame: x right, y ahead, z up; the line to be
// marked lies at x = 0, the part one keeps to the left (its end at −l), the offcut to the right.
import * as THREE from 'three';
import { GGSREIN as R } from './gg_selbst_rein.js';
import { GGSBILD as B } from './gg_selbst_bild.js';
import { GGSGRIFFE } from './gg_selbst_griffe.js';
import { GGFINGER } from './gg_finger.js';
export const GGSKERN = (() => {
  const { clamp, glatt, misch } = R,
    RAD = Math.PI / 180,
    Z = GGSGRIFFE.Z;
  const BOCK = 0.7; // the height of the trestles
  // ---------------------------------------------------------------- what every workplace has: a frame, a camera, a pointer, a figure ----------------------------------------------------------------
  function platz(U, ort) {
    const a = ort.az * RAD,
      c = Math.sin(a),
      s = Math.cos(a),
      G = new THREE.Group();
    G.name = 'selbst';
    G.position.set(ort.x, ort.z, -ort.y);
    G.rotation.y = -(ort.az - 90) * RAD;
    U.scene.add(G);
    G.updateMatrixWorld(true);
    const P = {
      G,
      ort,
      welt: p => [ort.x + p[0] * c - p[1] * s, ort.y + p[0] * s + p[1] * c, ort.z + p[2]],
      zurueck(p) {
        const dx = p[0] - ort.x,
          dy = p[1] - ort.y;
        return [dx * c + dy * s, -dx * s + dy * c, p[2] - ort.z];
      },
      nurGruppe: () => U.scene.remove(G),
      blickAz: ort.az - 90, // the compass way the worker looks
    };
    // ---- the camera: glides to where it should be; its place in the bench's frame ----
    const K = { p: [0, -1, 1.6], z: [0, 0, 0.8], fov: 50, da: false },
      SOLL = { p: [0, -1, 1.6], z: [0, 0, 0.8], fov: 50, zeit: 0.45 };
    P.K = K;
    P.kamera = (p, z, fov, zeit = 0.45, sofort) => {
      SOLL.p = p;
      SOLL.z = z;
      SOLL.fov = fov;
      SOLL.zeit = zeit;
      if (sofort || !K.da) {
        K.p = p.slice();
        K.z = z.slice();
        K.fov = fov;
        K.da = true;
        P.vk = [0, 0, 0, 0, 0, 0, 0];
      }
    };
    P.vk = [0, 0, 0, 0, 0, 0, 0];
    P.kamTakt = dt => {
      const om = 2.2 / SOLL.zeit;
      for (let r = Math.min(dt, 0.2); r > 1e-5;) {
        const d = Math.min(r, 0.02);
        r -= d;
        for (let i = 0; i < 7; i++) {
          const ist = i < 3 ? K.p[i] : i < 6 ? K.z[i - 3] : K.fov,
            so = i < 3 ? SOLL.p[i] : i < 6 ? SOLL.z[i - 3] : SOLL.fov;
          P.vk[i] += (om * om * (so - ist) - 2 * om * P.vk[i]) * d;
          const n = ist + P.vk[i] * d;
          if (i < 3) K.p[i] = n;
          else if (i < 6) K.z[i - 3] = n;
          else K.fov = n;
        }
      }
    };
    P.kam = { p: [0, 0, 0], z: [0, 0, 0], fov: 50 };
    P.kamWelt = () => {
      P.kam.p = P.welt(K.p);
      P.kam.z = P.welt(K.z);
      P.kam.fov = K.fov;
      return P.kam;
    };
    // ---- the pointer: a ray from the camera through the picture, met with the level z (bench) → [x, y] ----
    P.zeig = [0, 0];
    P.auf = z => {
      const k = Math.tan((K.fov * RAD) / 2),
        as = U.seite ? U.seite() : 16 / 9,
        f = [K.z[0] - K.p[0], K.z[1] - K.p[1], K.z[2] - K.p[2]],
        l = Math.hypot(...f) || 1;
      for (let i = 0; i < 3; i++) f[i] /= l;
      const h = Math.hypot(f[0], f[1]) || 1e-6,
        re = [f[1] / h, -f[0] / h, 0],
        ho = [-f[2] * (f[0] / h), -f[2] * (f[1] / h), h],
        u = P.zeig[0] * k * as,
        v = P.zeig[1] * k,
        d = [f[0] + re[0] * u + ho[0] * v, f[1] + re[1] * u + ho[1] * v, f[2] + re[2] * u + ho[2] * v],
        t = Math.abs(d[2]) > 1e-4 ? (z - K.p[2]) / d[2] : 5,
        q = t > 0 ? Math.min(t, 8) : 8;
      return [K.p[0] + d[0] * q, K.p[1] + d[1] * q];
    };
    // … and back: where a point of the bench lies in the picture (−1 … 1)
    P.bild = p => {
      const k = Math.tan((K.fov * RAD) / 2),
        as = U.seite ? U.seite() : 16 / 9,
        f = [K.z[0] - K.p[0], K.z[1] - K.p[1], K.z[2] - K.p[2]],
        l = Math.hypot(...f) || 1,
        h = Math.hypot(f[0], f[1]) || 1e-6,
        d = [p[0] - K.p[0], p[1] - K.p[1], p[2] - K.p[2]],
        t = Math.max(0.02, (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l),
        u = (d[0] * f[1] - d[1] * f[0]) / h,
        v = (-f[2] * ((d[0] * f[0] + d[1] * f[1]) / h) + d[2] * h) / l;
      return [u / (t * k * as), v / (t * k), t];
    };
    // ---- the figure: stands before the place an (bench), its grip follows GGSGRIFFE.Z ----
    const GR = { an: [0, 0, 0], n: [0, 0], teil: null, dauer: 4, boden: 0, frei: true, seite: 'oben' };
    P.figur = (art, an, dt, da = true) => {
      const F = U.figur && U.figur();
      if (!F || !F.da()) return null;
      if (!P.steht) {
        // at a new place the person stands at once; else arms and tool would glide there through the air from the last one
        P.steht = true;
        F.g.visible = false;
        F.takt(0);
      }
      F.g.visible = da;
      if (!da) return F;
      const w = P.welt(an),
        az = P.blickAz * RAD;
      GR.an[0] = w[0];
      GR.an[1] = w[1];
      GR.an[2] = w[2];
      GR.n[0] = -Math.sin(az);
      GR.n[1] = -Math.cos(az);
      const f = P.welt([an[0] + Z.quer, an[1] - Z.ab, 0]);
      GR.boden = P.fuss ? P.fuss(f[0], f[1]) : U.boden ? U.boden(f[0], f[1]) : ort.z;
      GR.seite = Z.seite;
      F.stelle(f[0], f[1], GR.boden, P.blickAz);
      F.traegt(null);
      F.griff(art, GR, (P.t = (P.t || 0) + dt));
      F.takt(dt);
      return F;
    };
    P.weg = () => {
      U.scene.remove(G);
      const F = U.figur && U.figur();
      if (F) F.g.visible = false;
    };
    return P;
  }
  // ---------------------------------------------------------------- the trestles with the timber ----------------------------------------------------------------
  function bank(U, o) {
    const { b, h } = o,
      l = o.l,
      top = BOCK + h,
      P = platz(U, o.ort),
      ueber = o.ueber || clamp(0.2 + 0.1 * R.zufall((o.seed || 5) + 40)(), 0.2, 0.3),
      H = B.balken(U, { b, h, l, ueber, seed: o.seed || 5 }),
      seite = U.seite || (() => 16 / 9);
    GGSGRIFFE.anmelden(U);
    Z.seite = 'oben';
    H.g.position.y = BOCK;
    P.G.add(H.g);
    const BO = [B.bock(U, BOCK), B.bock(U, BOCK)];
    BO[0].position.x = -Math.min(0.34, l * 0.4);
    BO[1].position.x = l > 0.95 ? -Math.min(l - 0.18, 1.75) : -Math.max(l - 0.05, BO[0].position.x * -1 + 0.25);
    P.G.add(...BO);
    const SP = B.spaene(U);
    P.G.add(SP.g);
    // the rule: a print that one can read near the zero and near the measure, a plain one between them
    const soll = l * 100, // cm
      art = soll > 195 ? 'band' : 'zollstock',
      RG = new THREE.Group(),
      MS = [];
    const nah = [0, Math.min(26, soll + 14)],
      bei = [Math.max(0, soll - 24), soll + 14];
    if (bei[0] < nah[1] + 2) MS.push(B.massstab(U, { art, von: 0, bis: bei[1], k: 4 }));
    else {
      MS.push(B.massstab(U, { art, von: nah[0], bis: nah[1], k: 4 }));
      MS.push(B.massstab(U, { art, von: nah[1], bis: bei[0], k: Math.min(1.2, 3600 / ((bei[0] - nah[1]) * 10)) }));
      MS.push(B.massstab(U, { art, von: bei[0], bis: bei[1], k: 4 }));
    }
    for (const m of MS) RG.add(m.g);
    const yr = clamp(b - MS[0].B - 0.006, 0.012, 0.05);
    P.G.add(RG);
    const W = B.winkel(U);
    W.g.visible = false;
    P.G.add(W.g);
    const LI = []; // the pencil lines: { me, wo: 'rest' | 'abfall' }
    const S = {
      art: '',
      ph: '',
      t: 0,
      an: false, // the button is down
      frisch: false, // … and was just pressed
      null: 0, // m: how far the rule's zero stands over the timber's end
      strich: 0, // m: where the tick is (+ too long)
      linie: 0, // m: where the squared line is
      K: null, // the cut (GGSREIN.saege)
      fertig: null,
      s: 0, // the saw's stroke
      sz: 0,
      xs: 0,
      tast: 0, // seconds since the button was used for a stroke
      maus: 0, // … since the mouse was
      fall: null,
      hinweis: '',
      runde: 0,
    };
    const lay = (me, zu) => {
      LI.push({ me, zu });
      (zu === 'abfall' ? H.abfall : H.g).add(me);
      return me;
    };
    const rad = zu => {
      for (let i = LI.length - 1; i >= 0; i--)
        if (!zu || LI[i].zu === zu) {
          LI[i].me.removeFromParent();
          LI[i].me.geometry.dispose();
          LI.splice(i, 1);
        }
    };
    const ph = p => {
      S.ph = p;
      S.t = 0;
      S.frisch = false;
    };
    const an3 = p => P.welt(p),
      ton = (n, p, q) => U.ton && U.ton(n, an3(p), q || {});
    let lauf = null; // the sound of the saw, follows the blade
    // ---------------- the beginning of a task ----------------
    function beginne(was) {
      S.art = was;
      S.fertig = null;
      S.hinweis = '';
      if (was === 'anzeichnen') {
        rad();
        S.null =
          (R.zufall((o.seed || 5) + S.runde * 7)() > 0.5 ? 1 : -1) *
          (0.009 + 0.012 * R.zufall((o.seed || 5) + S.runde)());
        S.strich = S.linie = 0;
        S.runde++;
        RG.visible = true;
        W.g.visible = false;
        ph(art === 'band' ? 'haken' : 'null');
      } else {
        if (!LI.length) legLinie(0);
        S.K = R.saege({ b, h, seed: (o.seed || 5) + 3 + S.runde });
        S.s = S.sz = -0.15;
        S.xs = 0.03;
        RG.visible = W.g.visible = false;
        S.fall = null;
        S.maus = S.tast = 9;
        ph('ansetzen');
      }
      P.t = 0;
      stelle(0, true);
    }
    // the squared line at x, over the upper side and down the front, and the cross on the offcut
    function legLinie(x) {
      S.linie = x;
      const o1 = lay(B.linie(U, [x, b, h], [x, 0, h], [0, 0, 1]), 'rest'),
        o2 = lay(B.linie(U, [x, 0, h], [x, 0, 0], [0, -1, 0]), 'rest'),
        q = Math.min(0.018, b * 0.3),
        m = [x + Math.min(0.07, ueber * 0.4), b / 2],
        o3 = lay(B.linie(U, [m[0] - q, m[1] + q, h], [m[0] + q, m[1] - q, h], [0, 0, 1], 0.0013), 'abfall'),
        o4 = lay(B.linie(U, [m[0] - q, m[1] - q, h], [m[0] + q, m[1] + q, h], [0, 0, 1], 0.0013), 'abfall');
      return [o1, o2, o3, o4];
    }
    // ---------------- where the camera is, where the figure stands ----------------
    function stelle(dt, sofort) {
      const w = S.ph;
      if (w === 'null' || w === 'haken')
        P.kamera([-l + 0.055, -0.2, top + 0.27], [-l + 0.045, yr - 0.004, top], 40, 0.5, sofort && !P.K.da);
      else if (w === 'gleiten') {
        const k = glatt(S.t / S.dauer),
          x = misch(-l + 0.05, 0.0, k),
          ho = 0.27 + 0.16 * Math.sin(Math.PI * k) * Math.min(1, l);
        P.kamera([x, -0.2 - 0.05 * Math.sin(Math.PI * k), top + ho], [x, yr, top], 40, 0.16);
      } else if (w === 'strich') P.kamera([0.012, -0.17, top + 0.255], [0.004, yr - 0.004, top], 40, 0.45);
      else if (w === 'winkel' || w === 'ziehen' || w === 'kreuz')
        P.kamera([0.035, -0.27, top + 0.36], [0.012, b * 0.42, top - 0.01], 42, 0.55);
      else if (w === 'ansetzen')
        P.kamera([-0.075, -0.17, top + 0.43], [0.02, b * 0.5, top], 48, 0.6, sofort && !P.K.da);
      else if (w === 'saegen')
        P.kamera([-0.1, -0.2, top + 0.45], [0.0, b * 0.45, top - 0.03], 50, 0.7, sofort && !P.K.da);
      else if (w === 'faellt') P.kamera([-0.02, -0.24, top + 0.42], [0.06, b * 0.45, top - 0.12], 52, 0.7);
      else if (w === 'schau') P.kamera([0.27, -0.17, top + 0.08], [0, b * 0.52, top - h * 0.5], 36, 0.8);
      P.kamTakt(dt);
    }
    const flach = () => ({ p: [0, 0, 0], f: [1, 0, 0], fl: [0, 0, -1] }),
      LINKS_LINEAL = flach(),
      RECHTS_LINEAL = flach(),
      LINKS_HOLZ = flach(),
      RUNTER = [0, 0, -1],
      LINKS_WINKEL = flach();
    function haende(dt) {
      const w = S.ph;
      // places against the grip's own place an = (x0, b / 2, top)
      if (S.art === 'anzeichnen') {
        const x0 = w === 'null' || w === 'haken' ? -l + 0.05 : 0;
        Z.ab = 0.4 + b / 2;
        Z.quer = w === 'null' || w === 'haken' ? 0.05 : 0.02;
        Z.beuge = 0.36;
        if (w === 'null' || w === 'haken') {
          // the right hand pushes the rule, its fingers towards the zero; the left arm stays out of the picture
          Z.links = null;
          Z.rechts = RECHTS_LINEAL;
          GGSGRIFFE.flachAuf(RECHTS_LINEAL, [0.15 + S.null, yr + 0.006 - b / 2, 0.003], RUNTER, [-0.95, 0.3, 0]);
          Z.schau = [0, 0, 0];
          P.figur('selbst-hand', [x0, b / 2, top], dt);
          return;
        } else if (w === 'strich') {
          Z.links = LINKS_LINEAL;
          GGSGRIFFE.flachAuf(LINKS_LINEAL, [-0.15, yr + 0.006 - b / 2, 0.003], RUNTER, [0.95, 0.3, 0]);
          const q = S.tz || [0, 0, 0];
          Z.spitze = [q[0], q[1] - b / 2, q[2]];
          Z.schau = [q[0], q[1] - b / 2, 0];
        } else {
          Z.links = LINKS_WINKEL;
          GGSGRIFFE.flachAuf(LINKS_WINKEL, [S.xw - 0.105, -b / 2 - 0.004, 0.002], RUNTER, [0.12, 0.99, 0], 'kantig');
          const q = S.tz || [0.06, b * 0.8, 0.02];
          Z.spitze = [q[0], q[1] - b / 2, q[2]];
          Z.schau = [q[0], q[1] - b / 2, 0];
        }
        P.figur('selbst-stift', [x0, b / 2, top], dt, w !== 'gleiten');
        return;
      }
      if (S.art === 'saegen') {
        const K = S.K;
        Z.ab = 0.62 + b / 2;
        Z.quer = -0.2;
        Z.neig = K.NEIG;
        Z.links = LINKS_HOLZ;
        GGSGRIFFE.flachAuf(
          LINKS_HOLZ,
          [w === 'ansetzen' ? -0.13 : -0.17, b / 2 - 0.035, 0],
          RUNTER,
          [0.3, 0.95, 0],
          'greifend'
        );
        if (w === 'schau' || w === 'faellt') Z.schau = [0.1, 0, -0.2];
        else Z.schau = [0, 0, 0];
        // the point of the line of teeth over the timber's middle; the stroke along its slope
        const x = S.linie + R.FUGE / 2 + (w === 'ansetzen' ? S.xs : K.S.x),
          tief = (K.S.d * K.D - (b / 2) * Math.sin(K.NEIG)) / Math.cos(K.NEIG),
          hoch = w === 'ansetzen' ? 0.02 : w === 'schau' || w === 'faellt' ? 0.05 * glatt(S.t * 2) : 0,
          c = Math.cos(K.NEIG),
          n = Math.sin(K.NEIG),
          dr = K.S.w * RAD * (w === 'saegen' ? 1 : 0),
          sw = S.s + (w === 'ansetzen' ? 0.02 : 0);
        Z.zug = sw;
        Z.dreh = dr;
        Z.spitze = [x + Math.sin(dr) * c * sw, c * sw, -tief - n * sw + hoch];
        P.figur('selbst-saege', [0, b / 2, top], dt, w !== 'schau');
      }
    }
    // ---------------- one picture on ----------------
    const T = {
      // laying the rule on: its zero follows the pointer, near the edge the thumb feels it
      null(dt) {
        const x = P.auf(top + 0.003)[0] + l,
          will = clamp(x - 0.0, -0.028, 0.034);
        S.null += (will - S.null) * Math.min(1, dt * 11);
        if (Math.abs(S.null) < 0.0009) S.null += (0 - S.null) * Math.min(1, dt * 16);
        RG.position.set(-l + S.null, top, -yr);
        if (S.frisch) {
          ton('klack', [-l, yr, top], { laut: 0.7 });
          geh();
        }
      },
      // the tape hooks itself over the end: only drawn out
      haken() {
        S.null = 0;
        RG.position.set(-l, top, -yr);
        if (S.frisch || S.t > 6) {
          ton('band', [-l, yr, top], { laut: 0.9 });
          geh();
        }
      },
      gleiten() {
        if (S.t >= S.dauer) ph('strich');
      },
      // the pencil at the rule's near edge; pressed: a small V, its tip exactly at the place
      strich(dt) {
        const x = clamp(P.auf(top + 0.003)[0], -0.14, 0.12);
        if (!S.zeich) {
          S.xt = S.xt === undefined ? x : S.xt + (x - S.xt) * Math.min(1, dt * 16);
          S.tz = [S.xt, yr - 0.0035, 0.006];
          if (S.frisch) {
            S.zeich = { t: 0, x: S.xt, L: [] };
            S.zeich.L.push(
              lay(B.linie(U, [S.xt - 0.0042, yr - 0.0135, h], [S.xt, yr - 0.0008, h], [0, 0, 1], 0.0007), 'marke'),
              lay(B.linie(U, [S.xt, yr - 0.0008, h], [S.xt + 0.0042, yr - 0.0135, h], [0, 0, 1], 0.0007), 'marke')
            );
            ton('stift', [S.xt, yr, top], { laut: 0.8 });
          }
        }
        if (S.zeich) {
          const q = S.zeich;
          q.t += dt;
          const k = clamp(q.t / 0.42, 0, 1);
          q.L[0].anteil(clamp(k * 2, 0, 1));
          q.L[1].anteil(clamp(k * 2 - 1, 0, 1));
          const m = k < 0.5 ? misch(-1, 0, k * 2) : misch(0, 1, k * 2 - 1);
          S.tz = [q.x + 0.0042 * m, yr - 0.0008 - 0.0127 * Math.abs(m), k < 1 ? 0.0004 : 0.004];
          if (q.t > 0.75) {
            S.strich = q.x;
            S.zeich = null;
            S.xw = q.x + 0.05;
            ph('winkel');
          }
        }
      },
      // the square: its blade follows the pointer, at the tick the pencil holds it; pressed: the stock clamps, the line is drawn
      winkel(dt) {
        const k = glatt(S.t / 0.6);
        RG.position.y = top + 0.04 * k;
        RG.position.z = -yr - 0.25 * k;
        RG.visible = k < 0.98;
        W.g.visible = true;
        const x = clamp(P.auf(top + 0.002)[0], -0.1, 0.12);
        S.xw += (x - S.xw) * Math.min(1, dt * 14);
        if (Math.abs(S.xw - S.strich) < 0.0011) S.xw += (S.strich - S.xw) * Math.min(1, dt * 20);
        W.g.position.set(S.xw, top, 0.012 * (1 - k) + 0.0015);
        W.g.rotation.y = 0.02;
        S.tz = [S.xw + 0.002, b * 0.86, 0.012];
        if (S.frisch && S.t > 0.35) {
          ton('klack', [S.xw, 0, top], { laut: 1 });
          S.l4 = legLinie(S.xw);
          for (const e of S.l4) e.anteil(0);
          W.g.position.z = 0;
          W.g.rotation.y = 0;
          ph('ziehen');
        }
      },
      // the pencil along the blade towards oneself and down the front
      ziehen() {
        const d1 = 0.25 + b * 3.4,
          d2 = 0.12 + h * 3,
          k1 = clamp(S.t / d1, 0, 1),
          k2 = clamp((S.t - d1) / d2, 0, 1);
        S.l4[0].anteil(k1);
        S.l4[1].anteil(k2);
        S.tz = k1 < 1 ? [S.xw + 0.0006, misch(b, 0, k1), 0.0004] : [S.xw + 0.0006, -0.0006, misch(0, -h, k2)];
        if (!S.ton1) S.ton1 = ton('stift', [S.xw, b / 2, top], { laut: 1, lang: d1 }) || true;
        if (S.t >= d1 + d2 + 0.15) {
          S.ton1 = null;
          ph('kreuz');
        }
      },
      // a cross on the offcut
      kreuz() {
        const k = S.t / 0.7,
          q = Math.min(0.018, b * 0.3),
          m = [S.linie + Math.min(0.07, ueber * 0.4), b / 2],
          a = clamp(k * 2, 0, 1),
          c = clamp(k * 2 - 1.1, 0, 1);
        S.l4[2].anteil(a);
        S.l4[3].anteil(c);
        if (!S.ton1) S.ton1 = ton('stift', [m[0], m[1], top], { laut: 0.8 }) || true;
        S.tz =
          k < 0.52
            ? [m[0] - q + 2 * q * a, m[1] + q - 2 * q * a, 0.0005]
            : [m[0] - q + 2 * q * c, m[1] - q + 2 * q * c, k > 1.05 ? 0.02 : 0.0005];
        W.g.position.z = 0.03 * glatt(k);
        W.g.position.x = S.xw - 0.05 * glatt(k);
        if (k > 1.35 && !S.fertig) {
          S.ton1 = null;
          rad('marke');
          S.fertig = { art: 'anzeichnen', e: { ab: Math.round(S.linie * 10000) / 10 } };
        }
      },
      // the saw over the line: it follows the pointer, beside the line it holds itself (the thumb leads the blade)
      ansetzen(dt) {
        const x = clamp(P.auf(top)[0] - S.linie - R.FUGE / 2, -0.05, 0.06);
        S.xs += (x - S.xs) * Math.min(1, dt * 14);
        if (Math.abs(S.xs) < 0.0012) S.xs += (0 - S.xs) * Math.min(1, dt * 20);
        S.s = S.sz = -0.13;
        if (S.frisch) {
          S.K.setze(S.xs);
          ton('klack', [S.linie, b, top], { laut: 0.5 });
          if (U.lauf) lauf = U.lauf('saege', an3([S.linie, b / 2, top]));
          S.tast = 9;
          S.maus = 9;
          S.v0 = S.u0 = null;
          ph('saegen');
        }
      },
      saegen(dt) {
        const K = S.K,
          Q = K.S;
        // whoever moves the mouse along the line saws straight, and whoever moves it straight up and down too: the smaller error counts
        const m = P.bild([S.linie + R.FUGE / 2, b / 2, top]),
          br = m[2] * Math.tan((P.K.fov * RAD) / 2) * seite();
        if (S.u0 === null) S.u0 = (P.zeig[0] - m[0]) * br - S.xs;
        const xa = P.auf(top)[0] - S.linie - R.FUGE / 2,
          xb = (P.zeig[0] - m[0]) * br - S.u0,
          x = Math.abs(xa) < Math.abs(xb) ? xa : xb;
        // the stroke: up in the picture pushes, down pulls; or the button, held and let go
        if (S.v0 === null) S.v0 = P.zeig[1];
        S.tast += dt;
        S.maus += dt;
        const v = P.zeig[1];
        if (Math.abs(v - S.va || 0) > 0.004) S.maus = 0;
        S.va = v;
        if (S.an) S.tast = 0;
        if (S.tast < 0.9 && S.maus > 0.12) S.sz = clamp(S.sz + (S.an ? 0.66 : -0.8) * dt, -0.17, 0.17);
        else S.sz = clamp((v - S.v0) * 0.56 - 0.13, -0.17, 0.17);
        // the arm has its mass: it follows, it does not jump
        const ds = clamp((S.sz - S.s) * Math.min(1, dt * 26), -2.6 * dt, 2.6 * dt);
        S.s += ds;
        const zd = Q.d,
          hand = S.maus < 1.2 || S.tast > 1.2 ? clamp(x, -0.04, 0.04) : Q.x * 0.6;
        K.zug(S.s, hand, dt);
        const vv = Math.abs(ds) / Math.max(dt, 1e-3);
        if (lauf) {
          lauf.vol(clamp(vv * 1.5, 0, 1) * (ds > 0 ? 1 : 0.42) * (Q.d < 0.02 && Q.zuege < 2 ? 0.6 : 1));
          lauf.tempo(0.55 + vv * 0.75 + 0.5 * Q.klemmt);
        }
        // sawdust falls where the teeth leave the wood: below and ahead
        S.staub = (S.staub || 0) + (Q.d - zd) * K.D * 2600;
        if (S.staub > 1) {
          const n = Math.floor(S.staub),
            gx = S.linie + R.FUGE / 2 + Q.x;
          S.staub -= n;
          SP.wirf([gx, Math.min(b, b * 0.5 + 0.02), BOCK + K.grund(b) - 0.004], [0, 0.12 + 0.25 * vv, -0.1], n);
          SP.wirf([gx, 0.004, BOCK + Math.max(K.grund(0), h - 0.002)], [0, -0.05, 0.02], Math.ceil(n * 0.3));
        }
        schnittBild();
        S.hinweis =
          Q.klemmt > 0.45
            ? 'Die Säge klemmt: langsam, die Hand zurück auf den Strich.'
            : Q.hast > 0.4
              ? 'Zu hastig. Ruhige, lange Züge schneiden schneller.'
              : Q.d > 0.84
                ? 'Gleich durch: jetzt sachte.'
                : '';
        if (Q.ab) {
          if (lauf) lauf.aus();
          lauf = null;
          H.spuren(K);
          S.fall = { x: 0, z: 0, w: 0, vz: 0, vw: 0.5, lag: false };
          ph('faellt');
        }
      },
      // the offcut breaks off, falls, lies on the ground
      faellt(dt) {
        const F = S.fall;
        for (let r = dt; r > 1e-5 && !F.lag;) {
          const d = Math.min(r, 0.01);
          r -= d;
          F.vz -= 9.8 * d;
          F.vw += 7 * d * (F.z > -0.05 ? 1 : 0);
          F.z += F.vz * d;
          F.w += F.vw * d;
          F.x += 0.16 * d;
          // its lowest corner meets the ground
          const c = Math.cos(F.w),
            s = Math.sin(F.w),
            tief = BOCK + F.z - ueber * s;
          if (tief <= 0) {
            F.lag = true;
            F.z = -BOCK;
            F.w = 0;
            F.ruhe = 0;
            ton('abschnitt', [0.1, 0.05, 0], { laut: 1, kg: 1 });
          } else if (c < 0) F.vw = 0;
        }
        H.abfall.position.set(F.x, F.z, 0);
        H.abfall.rotation.z = -F.w;
        if (S.t > 0.95) ph('schau');
      },
      schau() {
        if (S.t > 1.1 && !S.fertig) {
          const e = S.K.ergebnis();
          e.gesamt = Math.round((S.linie * 1000 + e.ab) * 10) / 10;
          S.fertig = { art: 'saegen', e };
        }
      },
    };
    let gs = -1;
    function schnittBild(sofort) {
      const K = S.K,
        q = Math.round(K.S.d * 400) + K.S.x * 1e4;
      if (!sofort && Math.abs(q - gs) < 0.3) return;
      gs = q;
      const x0 = S.linie + R.FUGE / 2;
      H.schnitt({
        mitte: (y, z) => x0 + K.flaeche(clamp(y, 0, b), clamp(z, 0, h)),
        grund: K.grund,
        fuge: K.S.d > 0 ? R.FUGE : 0,
        zu: K.S.ab,
      });
      U.dirty(false);
    }
    function geh() {
      S.dauer = clamp(0.5 + l * 0.42, 0.6, 1.9);
      ph('gleiten');
    }
    // (V60: a finger is the click when it lets go, gg/gg_selbst.js)
    const F = GGFINGER.an();
    const HILFE = {
      null: [
        'Zollstock anlegen',
        'Schieb die Null genau an die Kante',
        F ? 'Loslassen, wenn sie bündig ist' : 'Klick, wenn sie bündig ist',
      ],
      haken: [
        'Maßband einhängen',
        'Der Haken hält sich selbst am Ende',
        F ? 'Tippen zieht es aus' : 'Klick zum Ausziehen',
      ],
      gleiten: ['', '', ''],
      strich: ['Anzeichnen', 'Mit dem Stift zum Maß', F ? 'Loslassen macht den Strich' : 'Klick macht den Strich'],
      winkel: [
        'Winkel anlegen',
        'Schieb den Winkel an den Strich',
        F ? 'Loslassen zieht die Linie' : 'Klick zieht die Linie',
      ],
      ziehen: ['', '', ''],
      kreuz: ['', '', ''],
      ansetzen: [
        'Säge ansetzen',
        'Rechts neben den Strich, auf die Seite mit dem Kreuz',
        F ? 'Loslassen setzt sie auf' : 'Klick setzt sie auf',
      ],
      saegen: F
        ? ['Sägen', 'Finger vor und zurück, ruhig und lang. Bleib auf dem Strich', '']
        : ['Sägen', 'Maus vor und zurück, ruhig und lang. Bleib auf dem Strich', 'oder Taste E im Takt'],
      faellt: ['', '', ''],
      schau: ['', '', ''],
    };
    const HI = { kopf: '', text: '', taste: '', zahl: '', warn: '' };
    const K = {
      P,
      S,
      H,
      SP,
      art: 'bank',
      name: o.name || '',
      soll,
      top,
      get fertig() {
        return S.fertig;
      },
      get hilfe() {
        const q = HILFE[S.ph] || HILFE.gleiten;
        HI.kopf = q[0];
        HI.text = q[1];
        HI.taste = q[2];
        HI.zahl = S.art === 'anzeichnen' ? `${R.de(soll, 1)} cm` : '';
        HI.warn = S.hinweis;
        return HI;
      },
      // how far one is, 0 … 1 (for the figure of the others, the bar)
      get weit() {
        if (S.fertig) return 1;
        const L = ['null', 'gleiten', 'strich', 'winkel', 'ziehen', 'kreuz'];
        return S.art === 'saegen'
          ? S.ph === 'saegen'
            ? S.K.S.d
            : S.ph === 'ansetzen'
              ? 0
              : 1
          : Math.max(0, L.indexOf(S.ph)) / L.length;
      },
      beginne,
      zeiger(u, v) {
        P.zeig[0] = u;
        P.zeig[1] = v;
      },
      taste(unten) {
        if (unten && !S.an) S.frisch = true;
        S.an = !!unten;
      },
      takt(dt) {
        dt = Math.min(Math.max(dt, 0), 0.1);
        S.t += dt;
        const p0 = S.ph;
        if (T[S.ph] && !(S.fertig && S.ph !== 'schau')) T[S.ph](dt);
        if (S.ph === p0) S.frisch = false;
        stelle(dt);
        haende(dt);
        const fliegt = SP.takt(dt, 0);
        if (S.K) SP.haufen(S.linie - 0.012, b * 0.5 + 0.075, 0);
        P.G.updateMatrixWorld(true);
        U.dirty(false);
        return fliegt;
      },
      // cut a thin slice off again: the line stays, what stands over goes (repair)
      nach() {
        S.runde++;
        S.linie = 0;
        rad();
        legLinie(0);
        H.abfall.position.set(0, 0, 0);
        H.abfall.rotation.z = 0;
        beginne('saegen');
        schnittBild(true);
      },
      get kam() {
        return P.kamWelt();
      },
      // the sound of what moves stops (one leaves in the middle of it)
      still() {
        if (lauf) lauf.aus();
        lauf = null;
      },
      ende() {
        K.still();
        rad();
        for (const e of [H, W, SP, ...MS]) e.weg();
        for (const e of BO) e.geometry.dispose();
        P.weg();
        U.dirty(true);
      },
    };
    RG.position.set(-l + 0.01, top, -yr);
    U.dirty(true);
    return K;
  }
  return { bank, platz, BOCK };
})();
if (typeof window !== 'undefined') window.GGSKERN = GGSKERN;
