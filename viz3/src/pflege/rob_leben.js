// ===================== v25-roboter 7: the garden's helpers at work (ROBLEBEN) =====================
// The mower: its lawn is looked at once after every change of the draft (in slices of three milliseconds), then it lies in lanes – yesterday's in one direction,
// today's across them as far as it has come. On foot one sees it drive them at the pace of a real one, wheels rolling, over the bumps of the garden; it
// stops for feet and for animals, and when the week's plan says so (pflege/pf_plan.js: rain, dusk, Sunday) it finds its way home, nose first to the
// tower. Nobody looks: then it is where the clock says it should be by now.
//   ROBLEBEN.S          { maeher: { id: its state (rob_plan.js) }, ms }        (tests)
//   ROBLEBEN.schritt(dt) .gebiet(id) → { m2, w, bahnen, anteil } | null          .halt(id, on)   the stop button
import * as THREE from 'three';
import { cam } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { GRASS } from '../garden/grass.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GPLAN } from '../gplan/gplan.js';
import { VSPLATZ } from '../vs/vs_strom_platz.js';
import { PFPLAN } from './pf_plan.js';
import { ROBMAEHER } from './rob_maeher.js';
import { ROBPLAN } from './rob_plan.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBLEBEN = (() => {
  const S = { maeher: {}, ms: 0, schritte: 0 },
    NAH = 45, // m: farther away nothing moves
    { ACHSE, RAD } = ROBMAEHER,
    PLATTE = 0.017; // m its wheels stand higher on the plate
  const DA = new Map(); // id → everything about one of them
  let t = 0,
    neuAb = 0; // when the drafts have been quiet for a while the lawns are looked at again

  // ---------------- its lawn ----------------
  const WEGE = /^(weg|kies|platten|mulchweg|trittsteine|platz|hirnplatz|holzsteg|einfahrt)/, // one drives across it, there is nothing to mow
    RASEN = /^rasen/,
    BEETE = new Set([5, 7, 8, 9, 10, 12, 13, 14]); // classes of the ground (bewuchs/bw_phaeno.js): pasture, fringe, bank, field, shrubs, beds
  function* sehen(T) {
    const M = GRASS.MOW,
      R = ROBPLAN.raster(M.x0, M.y0, M.nx, M.ny, M.c),
      site = GPLAN.site(),
      it = T.L.it,
      m2 = GBKAT.opts(it.typ, it.o).produkt === 'frei' ? 500 : 250,
      reich = 6 + Math.sqrt(m2) * 1.5;
    // what no tyre has any business on: beyond the border, by the brook, among the flowers of a bed; gravel and bare ground may be crossed
    const n = R.s.length,
      K = window.BWKARTE && window.BWKARTE.loaded > 0 ? window.BWKARTE : null,
      beete = [];
    for (let k = 0; k < n; k++) {
      const [x, y] = ROBPLAN.ort(R, k);
      if (
        Math.hypot(x - it.x, y - it.y) > reich ||
        !GBREGELN.inP([x, y], site.boundary) ||
        GBREGELN.polyDist([[x, y]], site.boundary) < 0.4 ||
        (site.brook && site.brook(x, y) < (site.ditch || 2) + 0.9)
      )
        R.s[k] = 1;
      else {
        const c = K ? K.codeAt(x, y) & 31 : 18;
        if (BEETE.has(c)) beete.push(k);
        else if (!c || !GRASS.rasenAt(x, y)) R.s[k] = 2;
      }
      if (k % 400 === 399) yield;
    }
    for (const k of beete) for (const a of [0, 1, -1, R.nx, -R.nx]) if (k + a >= 0 && k + a < n) R.s[k + a] = 1;
    for (const b of site.buildings) ROBPLAN.sperre(R, b.foot, 0.34);
    for (const q of site.trees) ROBPLAN.kreis(R, q[0], q[1], 0.5);
    yield;
    for (const k of VSPLATZ.kaesten(it.x, it.y, reich)) if (k.z0 < 0.35 && k.z1 > 0.05) ROBPLAN.sperre(R, k.P, 0.28);
    for (const p of VSPLATZ.klein(0, true)) ROBPLAN.sperre(R, p, 0.28);
    yield;
    for (const K of GB3D.LIVE.values()) {
      const typ = K.it.typ;
      if (typ === 'leitung' || RASEN.test(typ) || Math.hypot(K.it.x - it.x, K.it.y - it.y) > reich + 12) continue;
      if (K.B.extra && K.B.extra.vs && K.B.extra.vs.oben) continue; // (on a roof)
      const g = GBREGELN.grundriss(K.it, K.B);
      if (WEGE.test(typ)) ROBPLAN.sperre(R, g, 0, 2);
      else ROBPLAN.sperre(R, g, K === T.L ? 0.22 : /^wiese/.test(typ) ? 0.12 : 0.28);
      yield;
    }
    const tor = ROBPLAN.tor(T.Z),
      G = yield* ROBPLAN.gebiet(R, tor, m2);
    return { R, G, tor, laengs: ROBPLAN.laengs(R, G) };
  }
  // the lanes of a day: today along, tomorrow across
  const tagNr = () => Math.floor(CLOCK.t / 1440),
    frei = T => GBKAT.opts(T.L.it.typ, T.L.it.o).produkt === 'frei',
    kurs = (T, tag) => (T.F.laengs + (((tag % 2) + 2) % 2) * 90) % 180,
    farbe = (T, tag) => (frei(T) ? kurs(T, tag) + 1 : 255);
  const zufall = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  function* arbeiten(T) {
    if (!T.F) {
      T.F = yield* sehen(T);
      if (T.alt) zurueck(T);
    }
    const tag = tagNr(),
      { R, G, tor } = T.F,
      q = PFPLAN.fuer(T.id);
    T.Z.P = G.z.length
      ? yield* ROBPLAN.tagwerk({
          R,
          G,
          tor,
          art: frei(T) ? 'frei' : 'draht',
          w: kurs(T, tag),
          az: T.Z.az0,
          zufall: zufall(T.id * 977 + tag * 7919 + 11),
        })
      : null;
    T.tag = tag;
    T.alt = G.z;
    T.ruht = !!q && !q.an && /Winterpause/.test(q.warum);
    alles(T);
    if (!T.Z.F) ROBPLAN.versetzen(T.Z, q && q.an ? soll(T, q) : null);
    zeigen(T, 1);
  }
  // seconds of its work that the clock says are behind it
  function soll(T, q) {
    if (!T.Z.P) return 0;
    const h = (CLOCK.t / 60) % 24;
    if (!q || q.von === null) return 0;
    return T.Z.P.F.T * Math.max(0, Math.min(1, (h - q.von) / Math.max(0.5, q.bis - q.von)));
  }
  // ---------------- the lanes on the lawn ----------------
  const bis = (T, s) => {
    const W = T.Z.P,
      L = W.reihe;
    let a = 0,
      b = L.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (W.wann[L[m]] <= s) a = m + 1;
      else b = m;
    }
    return a;
  };
  function alles(T) {
    const W = T.Z.P;
    if (!W || T.ruht) return;
    const q = PFPLAN.fuer(T.id),
      h = (CLOCK.t / 60) % 24,
      heute = q && q.von !== null && h > q.von ? soll(T, q) : 0,
      n = (T.gemaeht = heute ? bis(T, heute) : 0);
    GRASS.robot(
      [
        { z: W.reihe, bis: n, t: CLOCK.t, w: farbe(T, T.tag) },
        { z: W.reihe, von: n, t: Math.max(0, CLOCK.t - 1440), w: farbe(T, T.tag - 1) }, // (before the first day there is no time)
      ],
      CLOCK.t
    );
  }
  function maehen(T) {
    const n = bis(T, T.Z.t);
    if (n <= T.gemaeht) return;
    GRASS.robot([{ z: T.Z.P.reihe, von: T.gemaeht, bis: n, t: CLOCK.t, w: farbe(T, T.tag) }], CLOCK.t);
    T.gemaeht = n;
  }
  // a lawn it no longer looks after grows again
  function zurueck(T) {
    if (!T.alt) return;
    GRASS.robot([{ z: T.alt, t: -1e9, w: 0 }], CLOCK.t);
    GRASS.grow(CLOCK.t);
    T.alt = null;
  }

  // ---------------- what stands there ----------------
  function sammeln() {
    for (const [id, T] of DA)
      if (GB3D.LIVE.get(id) !== T.L) {
        const L = GB3D.LIVE.get(id);
        if (L && L.it.typ === 'vs-maeher') {
          aufstellen(T, L);
          continue;
        }
        zurueck(T);
        ROBKLANG.still('rob:' + id);
        DA.delete(id);
        delete S.maeher[id];
      }
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'vs-maeher' && !DA.has(id)) {
        const T = { id };
        DA.set(id, T);
        aufstellen(T, L);
      }
  }
  function aufstellen(T, L) {
    const v = L.B.extra.vs.dreh,
      M = { maeher: [], radL: [], radR: [] };
    for (const m of L.group.children) if (M[m.userData.vsb]) M[m.userData.vsb].push(m);
    ROBSCHATTEN.weg(T.S);
    Object.assign(T, { L, M, v, licht: null });
    T.S = ROBSCHATTEN.neu(L, [...M.maeher, ...M.radL, ...M.radR], 0.5, 0.12, () => [T.Z.x, L.gz + (T.lage ? T.lage[0] : 0), -T.Z.y]); // prettier-ignore
    // its light is its own: it breathes while it charges
    for (const m of M.maeher)
      if (m.material.emissive && m.material.emissive.getHex()) {
        T.licht = m.material = m.material.clone();
        T.licht.userData.leak = true;
      }
    const [x, y] = GB3D.toSite(L.r, 0, ACHSE),
      alt = T.Z;
    T.Z = S.maeher[T.id] = ROBPLAN.neu({ x, y, az: (L.it.az + 270) % 360 });
    if (alt && alt.x0 === T.Z.x0 && alt.y0 === T.Z.y0 && alt.az0 === T.Z.az0) Object.assign(T.Z, alt);
    else T.F = null;
    zeigen(T, 1);
  }

  // ---------------- on its wheels ----------------
  const Q = new THREE.Quaternion(),
    Q1 = new THREE.Quaternion(),
    Q2 = new THREE.Quaternion(),
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    U = new THREE.Vector3(),
    OBEN = new THREE.Vector3(0, 1, 0),
    X1 = new THREE.Vector3(1, 0, 0),
    Z1 = new THREE.Vector3(0, 0, 1);
  function zeigen(T, dt) {
    const { L, Z } = T,
      r = L.r,
      dx = Z.x - r.cx,
      dy = Z.y - r.cy,
      lx = dx * r.c + dy * r.s,
      ly = -dx * r.s + dy * r.c,
      zuHause = Math.hypot(Z.x - Z.x0, Z.y - Z.y0);
    // the ground under it: how high, how it leans (every fourth picture)
    T.zaehl = ((T.zaehl || 0) + 1) % 4;
    if (!T.boden || T.zaehl === 0 || dt === 1) {
      const f = [Math.sin((Z.az * Math.PI) / 180), Math.cos((Z.az * Math.PI) / 180)],
        g = (s, q) => KERN.ground(Z.x + f[0] * s + f[1] * q, Z.y + f[1] * s - f[0] * q) - L.gz,
        a = g(-0.05, 0),
        v = g(0.33, 0),
        l = g(0, -0.17),
        k = g(0, 0.17);
      T.boden = zuHause < 0.02 ? [0, 0, 0] : [Math.min(a, (l + k) / 2) - (zuHause > 0.62 ? PLATTE : 0), Math.atan2(v - a, 0.38), Math.atan2(l - k, 0.34)]; // prettier-ignore
      if (zuHause < 0.62) T.boden[1] = T.boden[2] = 0;
    }
    T.lage = T.lage || [0, 0, 0];
    const e = dt === 1 ? 1 : Math.min(1, dt * 9);
    for (let i = 0; i < 3; i++) T.lage[i] += (T.boden[i] - T.lage[i]) * e;
    // docked it looks to −y of its thing (three: +z); lean forward and sideways, then turn
    const w = -((Z.az - Z.az0 - 180) * Math.PI) / 180;
    Q.setFromAxisAngle(OBEN, w)
      .multiply(Q1.setFromAxisAngle(X1, -T.lage[1]))
      .multiply(Q2.setFromAxisAngle(Z1, T.lage[2]));
    A.set(lx, T.lage[0], -ly);
    B.set(0, 0, -ACHSE).applyQuaternion(Q);
    for (const m of T.M.maeher) {
      m.quaternion.copy(Q);
      m.position.copy(A).sub(B);
    }
    for (const [n, s] of [
      ['radL', Z.links],
      ['radR', Z.rechts],
    ]) {
      // prettier-ignore
      const u = T.v[n].um;
      U.set(u[0], u[2], -u[1]);
      B.set(u[0], u[2], -u[1] + ACHSE).applyQuaternion(Q).add(A); // prettier-ignore
      Q1.setFromAxisAngle(X1, (s / RAD) % (2 * Math.PI)).premultiply(Q);
      U.applyQuaternion(Q1);
      for (const m of T.M[n]) {
        m.quaternion.copy(Q1);
        m.position.copy(B).sub(U);
      }
    }
    if (T.licht) {
      const warten = Z.wartet > 0.4;
      T.licht.emissive.setHex(T.steht ? 0xff3b28 : warten ? 0xffb02e : 0x37ff6a);
      T.licht.emissiveIntensity =
        Z.tut === 'laden' ? 0.55 + 0.45 * Math.sin(t * 2.1) : warten ? (t % 1 < 0.5 ? 1.3 : 0.1) : 0.9;
    }
    markDirty();
  }
  // somebody in front of it: feet, a cat, a hedgehog
  function imWeg(T) {
    const Z = T.Z,
      f = [Math.sin((Z.az * Math.PI) / 180), Math.cos((Z.az * Math.PI) / 180)],
      nah = (x, y, vor) => {
        const dx = x - Z.x,
          dy = y - Z.y,
          l = dx * f[0] + dy * f[1],
          q = Math.abs(dx * f[1] - dy * f[0]);
        return l > -0.25 && l < vor && q < 0.42;
      };
    if (nah(P.x, P.y, 0.95)) return true;
    const TT = window.GTIERCHEN;
    if (TT && TT.list) for (const a of TT.list()) if (Number.isFinite(a.x) && nah(a.x, a.y, 0.9)) return true;
    return false;
  }
  const gesehen = T => {
    const Z = T.Z,
      d = Math.hypot(P.x - Z.x, P.y - Z.y);
    if (d > 32) return false;
    if (d < 3) return true;
    cam.getWorldDirection(U);
    const dx = Z.x - cam.position.x,
      dy = -Z.y - cam.position.z,
      l = Math.hypot(dx, dy) || 1;
    return (dx * U.x + dy * U.z) / l > 0.45 * Math.hypot(U.x, U.z);
  };
  function halt(id, an) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return false;
    T.steht = an === undefined ? !T.steht : !!an;
    zeigen(T, 1);
    return T.steht;
  }

  // ---------------- the frame ----------------
  let pruef = 0;
  function schritt(dt) {
    for (const T of DA.values()) {
      // (a thing with plants is built anew every week, without a word: gbau/gb_3d.js)
      const L = GB3D.LIVE.get(T.id);
      if (L && L !== T.L) {
        sammeln();
        break;
      }
    }
    t += dt;
    if (neuAb && t > neuAb) {
      neuAb = 0;
      sammeln();
      for (const T of DA.values()) T.F = T.arbeit = null;
    }
    const zuFuss = P.mode === 'walk';
    let rechnet = false;
    for (const T of DA.values()) {
      // a new day, or the lawn has to be looked at: a little in every picture
      // (what grows where is loaded at the start: a moment of patience)
      if (
        !T.arbeit &&
        !neuAb &&
        (!T.F || T.tag !== tagNr()) &&
        (t > 25 || !window.BWKARTE || window.BWKARTE.loaded > 0)
      )
        T.arbeit = arbeiten(T);
      if (T.arbeit && !rechnet) {
        rechnet = true;
        const t0 = performance.now();
        while (performance.now() - t0 < 3)
          if (T.arbeit.next().done) {
            T.arbeit = null;
            break;
          }
        const ms = performance.now() - t0;
        S.ms = Math.max(S.ms, ms);
        S.schritte++;
        continue;
      }
      if (!T.Z.P || T.arbeit) continue;
      const q = PFPLAN.fuer(T.id),
        an = !!q && q.an && !T.steht;
      T.Z.ruht = !an;
      if (t > pruef || !zuFuss) {
        // where nobody looks it is where it should be by now
        const s = soll(T, q),
          Z = T.Z;
        if ((!zuFuss || !gesehen(T)) && !T.steht) {
          if (an ? Z.tut !== 'maehen' || Math.abs(s - Z.t) > (zuFuss ? 45 : 240) : Z.tut !== 'laden') {
            ROBPLAN.versetzen(Z, an ? s : null);
            if (an) maehen(T);
            zeigen(T, 1);
          }
        }
        if (Math.abs(CLOCK.t - (T.uhr || 0)) > 90) {
          T.uhr = CLOCK.t;
          alles(T);
        }
      }
      const weit = Math.hypot(P.x - T.Z.x, P.y - T.Z.y);
      ROBSCHATTEN.an(T.S, zuFuss && weit < NAH && T.Z.tut !== 'laden' && !T.steht);
      if (!zuFuss || weit > 14 || T.steht || T.Z.tut === 'laden' || T.Z.wartet > 0.5) ROBKLANG.still('rob:' + T.id);
      else ROBKLANG.lauf('rob:' + T.id, 'maeher', T.Z.x, T.Z.y, T.Z.wendet ? 0.13 : 0.16, T.Z.wendet ? 0.86 : 1);
      if (!zuFuss || weit > NAH || !T.L.group.visible) continue;
      const Z = T.Z,
        tut = Z.tut;
      if (T.steht) continue;
      ROBPLAN.schritt(Z, Math.min(dt, 0.1), { an, halt: Z.tut !== 'laden' && imWeg(T), R: T.F.R, G: T.F.G });
      if (Z.tut === 'maehen' && (T.takt = (T.takt || 0) + dt) > 0.9) {
        T.takt = 0;
        maehen(T);
      }
      if (Z.tut !== 'laden' || tut !== 'laden' || T.licht) zeigen(T, dt);
    }
    if (t > pruef) pruef = t + 1;
  }
  const gebiet = id => {
    const T = DA.get(+id) || DA.get(id);
    if (!T || !T.F || !T.Z.P) return null;
    return { m2: T.F.G.m2, w: T.Z.P.w, bahnen: T.Z.P.m, dauer: T.Z.P.F.T, anteil: T.gemaeht / T.Z.P.reihe.length, rechnet: !!T.arbeit }; // prettier-ignore
  };
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'vs-maeher')) neuAb = t + (DA.size ? 1.2 : 0.2);
  });
  KERN.tick(dt => {
    if (DA.size || neuAb) schritt(dt);
  }, 'pflege/rob_leben');
  return { S, DA, schritt, sammeln, gebiet, halt };
})();
window.ROBLEBEN = ROBLEBEN;
