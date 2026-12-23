// ===================== v25-roboter 10: the bed robot at work (ROBBEETLEBEN) =====================
// One round after the other through the day, as the week's plan lets it (pflege/pf_plan.js): it fetches the sensor and feels the soil, takes the rose and gives
// every plant its water – the earth round it gets dark and dries again over the hours –, chops the weeds with its blades (they are gone and come up again
// after days), takes pictures with a short flash of its lamp, sows. When it rains it puts its tool back and waits at its place. Only on foot and near;
// where nobody is it stands still and has done its work by the clock.
//   ROBBEETLEBEN.DA  id → { was, F, t, q (where its hand is) … }        .schritt(dt)        .runde(id, was)  begins a round (tests, the button on its box)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { CLOCK } from '../time/clock.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { VSWFORM } from '../vs/vs_wasser_form.js';
import { PFPLAN } from './pf_plan.js';
import { ROBFORM } from './rob_form.js';
import { ROBBEET } from './rob_beet.js';
import { ROBBILD } from './rob_bild.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBBEETLEBEN = (() => {
  const DA = new Map(),
    FOLGE = ['messen', 'giessen', 'bilder', 'hacken', 'saeen'],
    PAUSE = 14, // s between two rounds
    NAH = 24, // m: farther away it stands still
    FEIN = 13, // m: farther away the small things are not drawn
    TROCKEN = 210; // minutes of the clock until a wet spot has half dried
  let t = 0;
  const h01 = (...v) => ROBFORM.wurf(...v);

  function aufstellen(id, L, alt) {
    const o = GBKAT.opts(L.it.typ, L.it.o),
      M = ROBBEET.masse(o),
      m = {};
    for (const q of L.group.children) if (q.userData.vsb) (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
    const T = { id, L, o, M, m, F: null, t: 0, q: null, was: '', nr: +id % 2 ? 1 : 3, pause: 2, eigen: [], kx: 1e9, ky: 1e9, uhr: CLOCK.t }; // prettier-ignore
    // what changes its shape or colour is its own: the geometries of two like beds are shared otherwise
    for (const n of ['erde', 'kraut', 'ketteX', 'ketteY'])
      for (const q of m[n] || []) {
        q.geometry = q.geometry.clone();
        T.eigen.push(q.geometry);
      }
    const erde = (m.erde || [])[0];
    if (erde) {
      const p = erde.geometry.attributes.position;
      T.nass = new Float32Array(p.count);
      T.farbe = new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3);
      erde.geometry.setAttribute('color', T.farbe);
      erde.material = ROBBILD.erde();
    }
    T.pflanzen = ROBBEET.pflanzen(M);
    T.unkraut = ROBBEET.unkraut(M);
    const kr = (m.kraut || [])[0];
    if (kr) T.krautWar = kr.geometry.attributes.position.array.slice();
    // each weed has its own age: the day it came up
    T.kraut = alt && alt.kraut && alt.kraut.length === T.unkraut.length ? alt.kraut : T.unkraut.map((_, i) => CLOCK.t - 1440 * (0.4 + 4.5 * h01(i, id, 7))); // prettier-ignore
    for (const q of m.strahl || []) q.visible = false;
    T.S = ROBSCHATTEN.neu(
      L,
      ['portal', 'schlitten', 'achse', 'ketteX', 'ketteY', 'wz0', 'wz1', 'wz2', 'wz3'].flatMap(n => m[n] || []),
      1.15,
      1,
      () => {
        // prettier-ignore
        const [x, y] = GB3D.toSite(L.r, T.q ? T.q.x : 0, 0);
        return [x, L.gz, -y];
      }
    );
    T.lampe = null;
    for (const q of m.portal || [])
      if (q.material.emissive && q.material.emissive.getHex()) {
        T.lampe = q.material = q.material.clone();
        T.lampe.userData.leak = true;
      }
    if (alt && alt.o.w === o.w && alt.o.bett === o.bett) {
      Object.assign(T, { F: alt.F, t: alt.t, was: alt.was, nr: alt.nr, pause: alt.pause, q: alt.q });
      if (T.nass && alt.nass && alt.nass.length === T.nass.length) T.nass.set(alt.nass);
    } else morgens(T);
    if (alt) weg(alt);
    DA.set(id, T);
    kraeuter(T);
    faerben(T);
    stellen(T, T.q || { x: M.start[0], y: M.start[1], z: M.start[2], werk: '', tut: '' }, 0);
    return T;
  }
  const stumm = T => {
    T.laut = false;
    for (const k of ['m', 'w']) ROBKLANG.still('rob:' + k + T.id);
  };
  const weg = T => {
    stumm(T);
    ROBSCHATTEN.weg(T.S);
    for (const g of T.eigen) g.dispose();
    if (T.lampe) T.lampe.dispose();
  };
  // it watered in the morning: what is left of it by now
  function morgens(T) {
    if (!T.nass) return;
    T.nass.fill(0);
    const e = PFPLAN.fuer(T.id),
      h = (CLOCK.t / 60) % 24;
    if (!e || e.von === null || h < e.von) return;
    const rest = 0.85 * Math.pow(0.5, ((h - e.von) * 60) / TROCKEN / 1.6);
    T.pflanzen.forEach((p, i) =>
      naessen(T, p.x + 0.04, p.y + 0.02, 0.07 + 0.03 * h01(i, 2), rest * (0.7 + 0.5 * h01(i, 3)))
    );
  }

  // ---------------- the soil ----------------
  // a wet spot: its middle full, its edge frayed
  function naessen(T, x, y, r, menge) {
    const p = T.m.erde[0].geometry.attributes.position.array,
      n = T.nass;
    let neu = false;
    for (let i = 0, k = 0; k < n.length; i += 3, k++) {
      const dx = p[i] - x;
      if (dx > r || dx < -r) continue;
      const d = Math.hypot(dx, -p[i + 2] - y) / (r * (0.8 + 0.35 * h01(p[i], p[i + 2])));
      if (d >= 1) continue;
      const v = menge * (1 - d * d * (0.4 + 0.6 * d));
      if (v > n[k]) {
        n[k] = v;
        neu = true;
      }
    }
    if (neu) T.farbeNeu = true;
  }
  function faerben(T) {
    if (!T.nass) return;
    const a = T.farbe.array,
      n = T.nass;
    for (let k = 0, i = 0; k < n.length; k++, i += 3) {
      const v = Math.min(1, n[k]);
      a[i] = 1 - 0.56 * v;
      a[i + 1] = 1 - 0.59 * v;
      a[i + 2] = 1 - 0.6 * v;
    }
    T.farbe.needsUpdate = true;
    T.farbeNeu = false;
    markDirty();
  }
  function trocknen(T, regen) {
    const min = CLOCK.t - T.uhr;
    if (Math.abs(min) < 4) return;
    T.uhr = CLOCK.t;
    if (!T.nass) return;
    if (min < 0 || min > 900) return (morgens(T), faerben(T));
    const f = Math.pow(0.5, min / TROCKEN);
    for (let k = 0; k < T.nass.length; k++)
      T.nass[k] = regen > 0.05 ? Math.min(0.9, T.nass[k] + min * 0.02) : T.nass[k] * f;
    faerben(T);
  }

  // ---------------- the weeds ----------------
  // how large each is: three days from a seedling to what the robot does not want to see
  const wuchs = (T, i) => Math.max(0, Math.min(1.25, (CLOCK.t - T.kraut[i]) / 4320));
  function kraeuter(T, nur = -1) {
    const m = (T.m.kraut || [])[0];
    if (!m || !T.krautWar) return;
    const p = m.geometry.attributes.position,
      a = p.array,
      w = T.krautWar,
      n = ROBFORM.KRAUT * 3;
    for (let i = nur < 0 ? 0 : nur; i < (nur < 0 ? T.unkraut.length : nur + 1); i++) {
      const [x, y, z] = T.unkraut[i],
        g = wuchs(T, i),
        s = g < 0.04 ? 0 : g;
      for (let k = i * n; k < (i + 1) * n; k += 3) {
        a[k] = x + (w[k] - x) * s;
        a[k + 1] = z - 0.004 + (w[k + 1] - z + 0.004) * s;
        a[k + 2] = -y + (w[k + 2] + y) * s;
      }
    }
    p.needsUpdate = true;
    T.krautUhr = CLOCK.t;
    markDirty();
  }

  // ---------------- where everything is ----------------
  const Q = new THREE.Quaternion(),
    OBEN = new THREE.Vector3(0, 1, 0),
    C = new THREE.Vector3(),
    D = new THREE.Vector3();
  function kette(T, name, v) {
    for (const m of T.m[name] || []) {
      const g = m.geometry,
        B = VSWFORM.dreiecke(v),
        p = g.attributes.position.array,
        n = g.attributes.normal.array;
      if (B.pos.length !== p.length) return;
      for (let i = 0; i < p.length; i += 3) {
        p[i] = B.pos[i];
        p[i + 1] = B.pos[i + 2];
        p[i + 2] = -B.pos[i + 1];
        n[i] = B.nor[i];
        n[i + 1] = B.nor[i + 2];
        n[i + 2] = -B.nor[i + 1];
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }
  }
  function stellen(T, q, dt) {
    const { M, m } = T,
      [sx, sy, sz] = M.start,
      dx = q.x - sx,
      dy = q.y - sy,
      dz = q.z - sz;
    T.q = q;
    for (const e of m.portal || []) e.position.x = dx;
    for (const e of m.schlitten || []) e.position.set(dx, 0, -dy);
    for (const e of m.achse || []) e.position.set(dx, dz, -dy);
    // the tool in its hand, the others in their forks; the blades turn while they chop
    ROBBEET.WERKZEUG.forEach((w, i) => {
      const R = M.regal;
      for (const e of m['wz' + i] || []) {
        if (q.werk !== w) {
          e.position.set(0, 0, 0);
          e.quaternion.identity();
          continue;
        }
        const a = q.tut === 'hackt' ? q.seit * 7 : 0,
          kreis = q.tut === 'hackt' ? 0.012 : 0;
        Q.setFromAxisAngle(OBEN, a);
        C.set(R.x, R.z, -R.y[i]);
        D.copy(C).applyQuaternion(Q);
        e.quaternion.copy(Q);
        e.position.set(q.x - D.x + kreis * Math.sin(q.seit * 3.1), q.z - D.y, -q.y - D.z + kreis * Math.cos(q.seit * 3.1)); // prettier-ignore
      }
    });
    // the chains bend anew when the portal or the slide has moved
    const E = T.kette || (T.kette = ROBBEET.ketten(M));
    if (Math.abs(q.x - T.kx) > 0.002) {
      T.kx = q.x;
      kette(T, 'ketteX', Object.assign(E.x, { port: q.x - M.vor - 0.02 }));
    }
    if (Math.abs(q.y - T.ky) > 0.002) {
      T.ky = q.y;
      kette(T, 'ketteY', Object.assign(E.y, { port: q.y + 0.02 }));
    }
    for (const e of m.ketteY || []) e.position.x = dx;
    // water: from the rose to the soil, a little alive
    const giesst = q.tut === 'giesst' && q.seit > 0.12;
    for (const e of m.strahl || []) {
      e.visible = giesst;
      if (!giesst) continue;
      const oben = q.z - ROBBEET.LANG.brause,
        unten = ROBFORM.erdhoehe(M.bettform, q.x, q.y),
        s = (oben - unten) / ROBBEET.STRAHL,
        z0 = M.erde - 0.03;
      Q.setFromAxisAngle(OBEN, Math.floor(t * 24) * 0.7);
      C.set(sx, 0, -sy).applyQuaternion(Q);
      e.quaternion.copy(Q);
      e.scale.set(1, s, 1);
      e.position.set(q.x - C.x, oben - z0 * s, -q.y - C.z);
    }
    if (T.lampe) {
      const blitz = q.tut === 'fotografiert' && q.seit > 0.45 && q.seit < 0.56;
      T.lampe.emissiveIntensity = blitz ? 3.2 : 0.04;
    }
    if (dt !== undefined) markDirty();
  }

  // ---------------- its day ----------------
  function runde(id, was) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return false;
    const q = T.q,
      M = T.M,
      p0 = q ? [q.x, q.y, q.z] : M.start,
      L = [];
    // what it still holds goes back first
    if (q && q.werk) L.push({ nach: [q.x, q.y, M.oben] }, ...ROBBEET.weg(M, q.werk));
    else if (q && q.z < M.oben) L.push({ nach: [q.x, q.y, M.oben] });
    T.F = ROBBEET.fahrplan(
      [...L, ...(was ? ROBBEET.programm(M, was, T.nr) : [{ nach: M.start }])],
      p0,
      (q && q.werk) || ''
    );
    T.t = 0;
    T.was = was;
    T.heim = !was;
    return true;
  }
  function arbeiten(T, dt) {
    const e = PFPLAN.fuer(T.id),
      an = !!e && e.an;
    if (!an && T.F && !T.heim) runde(T.id, '');
    if (!T.F) {
      if (!an) return;
      if ((T.pause -= dt) > 0) return;
      runde(T.id, FOLGE[T.nr++ % FOLGE.length]);
    }
    T.t += dt;
    const vor = T.q,
      q = ROBBEET.wo(T.F, T.t),
      it = T.L.it,
      [mx, my] = GB3D.toSite(T.L.r, q.x, q.y),
      v = vor && dt > 0 ? Math.hypot(q.x - vor.x, q.y - vor.y, (q.z - vor.z) * 1.6) / dt : 0,
      nah = Math.hypot(P.x - it.x, P.y - it.y) < 12;
    // the motors sing as fast as they turn; water patters
    if (nah && v > 0.01)
      ROBKLANG.lauf('rob:m' + T.id, 'motor', mx, my, 0.07 + 0.09 * Math.min(1, v / 0.3), 0.55 + 1.9 * v);
    else if (nah && q.tut === 'hackt')
      ROBKLANG.lauf('rob:m' + T.id, 'motor', mx, my, 0.12, 1.5 + 0.2 * Math.sin(t * 9));
    else ROBKLANG.still('rob:m' + T.id);
    if (nah && q.tut === 'giesst') ROBKLANG.lauf('rob:w' + T.id, 'wasser', mx, my, 0.22);
    else ROBKLANG.still('rob:w' + T.id);
    if (vor && vor.x === q.x && vor.y === q.y && vor.z === q.z && vor.tut === q.tut && !/giesst|hackt|foto/.test(q.tut))
      T.q = q;
    else stellen(T, q, dt);
    const l = T.F.L[q.nr];
    if (q.tut === 'giesst' && l.ziel) {
      if ((T.guss = (T.guss || 0) + dt) > 0.12) {
        T.guss = 0;
        naessen(T, l.ziel[0], l.ziel[1], 0.03 + 0.075 * Math.min(1, q.seit / 2.6), Math.min(1, 0.45 + q.seit * 0.35));
      }
    } else if (q.tut === 'hackt' && l.ziel && q.seit > 0.5 && T.kraut[q.i] < CLOCK.t - 5) {
      T.kraut[q.i] = CLOCK.t;
      kraeuter(T, q.i);
      naessen(T, l.ziel[0], l.ziel[1], 0.045, 0.3); // (what lay below is darker)
    } else if (q.tut === 'sät' && l.ziel && q.seit > 0.6 && T.gesaet !== q.nr) {
      T.gesaet = q.nr;
      naessen(T, l.ziel[0], l.ziel[1], 0.022, 0.4);
    }
    if (T.farbeNeu) faerben(T);
    if (q.ende) {
      T.F = null;
      T.pause = PAUSE * (0.6 + 0.8 * h01(T.nr, T.id));
    }
  }

  function sammeln() {
    for (const [id, T] of DA)
      if (!GB3D.LIVE.has(id)) {
        weg(T);
        DA.delete(id);
      }
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-beetroboter') {
        const T = DA.get(id);
        if (!T || T.L !== L) aufstellen(id, L, T);
      }
  }
  let takt = 0;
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
    const zuFuss = P.mode === 'walk',
      neu = t > takt;
    if (neu) takt = t + 0.7;
    for (const T of DA.values()) {
      const it = T.L.it,
        d = Math.hypot(P.x - it.x, P.y - it.y);
      if (neu) {
        trocknen(T, (PFPLAN.quelle.wetter() || {}).regen || 0);
        if (Math.abs(CLOCK.t - (T.krautUhr || 0)) > 120) kraeuter(T);
        const fein = !zuFuss || d < FEIN;
        if (T.fein !== fein) {
          T.fein = fein;
          for (const n of ['kraut', 'saat', 'ketteY', 'wz0', 'wz1', 'wz2', 'wz3'])
            for (const m of T.m[n] || []) m.visible = fein;
          markDirty();
        }
      }
      if (!zuFuss || d > NAH || !T.L.group.visible) {
        if (T.laut) stumm(T);
        ROBSCHATTEN.an(T.S, false);
        continue;
      }
      T.laut = true;
      arbeiten(T, Math.min(dt, 0.1));
      ROBSCHATTEN.an(T.S, !!T.F);
    }
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-beetroboter')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_beet');
  return { DA, schritt, runde, sammeln, FOLGE };
})();
window.ROBBEETLEBEN = ROBBEETLEBEN;
