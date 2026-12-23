// ===================== v25-roboter 21: the picking arm at work (ROBARMLEBEN) =====================
// From July to October something ripens on the five plants every day. The arm drives to the nearest red one, looks at it, reaches in, closes its fingers, turns the fruit off and
// lays it into the crate that rides along; ten seconds a tomato. It stops when somebody stands in its way or presses the red button, and folds itself when nothing is ripe,
// at night and in winter. Only on foot and near does it move.
//   ROBARMLEBEN.DA   id → { q: its pose, reif: what hangs there, korb: how many lie in the crate, tut }     .schritt(dt)     .halt(id, on)     .bild(id)  as on its card
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { PLAY } from '../game/play.js';
import { CLOCK } from '../time/clock.js';
import { GB3D } from '../gbau/gb_3d.js';
import { PFPLAN } from './pf_plan.js';
import { ROBFORM } from './rob_form.js';
import { ROBARM } from './rob_arm.js';
import { ROBKLANG } from './rob_klang.js';
import { ROBSCHATTEN } from './rob_schatten.js';
export const ROBARMLEBEN = (() => {
  const DA = new Map(),
    NAH = 24,
    M = ROBARM.masse(),
    F = ROBARM.fruechte(),
    HEIM = ROBARM.HEIM,
    { sin, cos, PI, hypot, min, max, abs } = Math;
  let t = 0;

  // ---------------- where every part is ----------------
  const E = new THREE.Euler(),
    A = new THREE.Matrix4(),
    B = new THREE.Matrix4(),
    V = new THREE.Vector3();
  // a frame of the arm: its joint p of the thing's frame, turned by w, raised by e, rolled by d
  const rahmen = (p, w, e, d = 0) =>
    new THREE.Matrix4().makeRotationFromEuler(E.set(-e, w, d, 'YXZ')).setPosition(p[0], p[2], -p[1]);
  // a finger opened by o about its root
  function finger(k, o) {
    const a = PI / 2 + (k * 2 * PI) / 3,
      h = [cos(a) * 0.024, sin(a) * 0.024, 0.062];
    return new THREE.Matrix4()
      .makeTranslation(h[0], h[1], h[2])
      .multiply(A.makeRotationAxis(V.set(-sin(a), cos(a), 0), o))
      .multiply(B.makeTranslation(-h[0], -h[1], -h[2]));
  }
  function glieder(q) {
    const G = ROBARM.gelenke(q);
    if (!G) return null;
    const hand = rahmen(G.p3, q.w, q.p, q.d),
      L = {
        wagen: new THREE.Matrix4().makeTranslation(q.x, 0, 0),
        turm: rahmen([G.p1[0], G.p1[1], 0], q.w, 0),
        ober: rahmen(G.p1, q.w, G.e1),
        unter: rahmen(G.p2, q.w, G.e2),
        hand,
      };
    L.korb = L.wagen;
    L.fang = hand;
    for (let k = 0; k < 3; k++) L['finger' + k] = hand.clone().multiply(finger(k, q.auf * 0.42));
    return L;
  }
  // (as it was built: folded, its fingers shut)
  const zurueck = Object.fromEntries(
    Object.entries(glieder(Object.assign({}, HEIM, { auf: 0, d: 0 }))).map(([k, m]) => [k, m.clone().invert()])
  );
  const Z = new THREE.Matrix4();
  function stelle(T) {
    const L = glieder(T.q);
    if (!L) return;
    for (const [k, m] of Object.entries(L)) {
      Z.multiplyMatrices(m, zurueck[k]);
      for (const e of T.m[k] || []) Z.decompose(e.position, e.quaternion, e.scale);
    }
    for (const e of T.m.fang || []) e.visible = T.hat;
    markDirty();
  }

  // ---------------- what hangs there and what lies in the crate ----------------
  const zeit = T => {
    const e = PFPLAN.fuer(T.id);
    return !!e && (e.an || !/Winterpause/.test(e.warum));
  };
  function haengen(T) {
    const g = T.m.reif && T.m.reif[0] && T.m.reif[0].geometry;
    if (!g) return;
    const p = g.attributes.position,
      n = ROBFORM.TOMATE * 3,
      da = T.da && (T.immer || zeit(T));
    F.forEach((f, i) => {
      const an = da && T.reif[i];
      for (let k = i * n; k < (i + 1) * n; k += 3) {
        p.array[k] = an ? T.war[k] : f[0];
        p.array[k + 1] = an ? T.war[k + 1] : f[2];
        p.array[k + 2] = an ? T.war[k + 2] : -f[1];
      }
    });
    p.needsUpdate = true;
    for (const e of T.m.korb || []) {
      e.visible = da && T.korb > 0;
      e.geometry.setDrawRange(0, T.korb * ROBFORM.TOMATE);
    }
    markDirty();
  }
  const stunde = () => (CLOCK.t / 60) % 24;
  function aufstellen(id, L, alt) {
    const m = {};
    for (const q of L.group.children) if (q.userData.vsb) (m[q.userData.vsb] = m[q.userData.vsb] || []).push(q);
    const T = { id, L, m, q: Object.assign({}, HEIM), reif: F.map(() => 1), wann: F.map(() => 0), korb: 0, hat: false, weg: null, t: 0, k: 0, i: -1, tut: 'ruht', halt: false }; // prettier-ignore
    // (equal things share their triangles; what hangs on this one is its own)
    for (const n of ['reif', 'korb']) for (const e of m[n] || []) e.geometry = e.geometry.clone();
    T.war = m.reif && m.reif[0] ? m.reif[0].geometry.attributes.position.array.slice() : new Float32Array(0);
    if (alt) Object.assign(T, { reif: alt.reif, wann: alt.wann, korb: alt.korb, halt: alt.halt });
    else {
      // some of the morning's work is done
      const n = max(0, min(5, Math.floor((stunde() - 9) * 1.2)));
      for (let i = 0; i < n; i++) nimm(T, (i * 7 + 2) % F.length);
      T.korb = n;
    }
    DA.set(id, T);
    T.S = ROBSCHATTEN.neu(
      L,
      ['wagen', 'korb', 'turm', 'ober', 'unter', 'hand', 'finger0', 'finger1', 'finger2', 'fang'].flatMap(
        n => m[n] || []
      ),
      0.95,
      0.9,
      () => {
        // prettier-ignore
        const [x, y] = GB3D.toSite(L.r, T.q.x, M.yr);
        return [x, L.gz, -y];
      }
    );
    haengen(T);
    stelle(T);
    griff(T);
    // (the plants' models come from a worker: no tomato hangs in the air before its plant stands there)
    const da = () => {
      T.da = true;
      if (DA.get(id) === T) haengen(T);
    };
    if (window.GBSTAUDE && window.GBSTAUDE.fertig) window.GBSTAUDE.fertig().then(da, da);
    else da();
  }
  const nimm = (T, i) => {
    T.reif[i] = 0;
    T.wann[i] = CLOCK.t;
  };
  function weg(T) {
    KERN.unact('rob:' + T.id);
    ROBKLANG.still('rob:' + T.id);
    ROBSCHATTEN.weg(T.S);
    for (const n of ['reif', 'korb']) for (const e of T.m[n] || []) e.geometry.dispose();
    DA.delete(T.id);
  }
  function sammeln() {
    for (const [id, T] of DA) if (!GB3D.LIVE.has(id)) weg(T);
    for (const [id, L] of GB3D.LIVE)
      if (L.it.typ === 'pf-erntearm') {
        const T = DA.get(id);
        if (T && T.L === L) continue;
        if (T) weg(T);
        aufstellen(id, L, T);
      }
  }

  // ---------------- the crate and the red button ----------------
  const ort = {
    kiste: T => GB3D.toSite(T.L.r, T.q.x + M.korb, M.yr + 0.15),
    knopf: T => GB3D.toSite(T.L.r, 1.13, M.yr + 0.12),
  };
  const amKnopf = T => {
    const k = ort.kiste(T),
      s = ort.knopf(T);
    return T.korb < 1 || hypot(P.x - s[0], P.y - s[1]) < hypot(P.x - k[0], P.y - k[1]) - 0.15;
  };
  function griff(T) {
    KERN.act({
      id: 'rob:' + T.id,
      r: 1.6,
      prio: 2.3, // (before „anfassen“: gg/gg_griff.js)
      label: () => {
        if (PLAY.seat || P.mode !== 'walk' || (window.GGSCHAU && window.GGSCHAU.an) || !zeit(T)) return null;
        if (!amKnopf(T)) return T.korb === 1 ? 'Eine Tomate mitnehmen' : `${T.korb} Tomaten mitnehmen`;
        return T.halt ? 'Weiterarbeiten lassen' : 'Roten Knopf drücken';
      },
      pos: () => (amKnopf(T) ? ort.knopf(T) : ort.kiste(T)),
      run: () => {
        if (amKnopf(T)) return void halt(T.id, !T.halt);
        const n = T.korb;
        T.korb = 0;
        haengen(T);
        PLAY.think(
          n > 6 ? 'Noch warm von der Sonne. Das gibt heute Tomatensalat.' : 'Eine Handvoll für zwischendurch.',
          3800
        );
      },
    });
  }
  function halt(id, an) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.halt = !!an;
    ROBKLANG.einmal('klock', T.L.it.x, T.L.it.y, 0.3, 1.9);
  }

  // ---------------- its day ----------------
  function naechste(T) {
    let b = -1,
      d = 1e9;
    F.forEach((f, i) => {
      if (!T.reif[i]) return;
      const c = abs(f[0] - T.q.x) + 0.12 * abs(f[2] - 1);
      if (c < d) [b, d] = [i, c];
    });
    return b;
  }
  function gehe(T, L, tut, i = -1) {
    Object.assign(T, { weg: L, t: 0, k: 0, i, tut });
  }
  function arbeite(T, dt) {
    if (!T.weg) {
      const e = PFPLAN.fuer(T.id),
        i = e && e.an && T.korb < 15 ? naechste(T) : -1;
      if (i >= 0) gehe(T, ROBARM.runde(F[i], T.q), 'erntet', i);
      else if (T.tut !== 'ruht') gehe(T, ROBARM.heim(T.q), 'ruht');
      else return false;
    }
    const L = T.weg,
      vor = T.q;
    T.t += dt;
    T.q = ROBARM.wo(L, T.t).q;
    // what happens on the way
    while (T.k + 1 < L.length && L[T.k + 1][0] <= T.t) {
      const m = L[++T.k][2],
        [x, y] = GB3D.toSite(T.L.r, T.q.x, M.yr);
      if (m === 'greift') {
        nimm(T, T.i);
        T.hat = true;
        haengen(T);
        ROBKLANG.einmal('klock', x, y, 0.1, 2.4);
      } else if (m === 'legt') {
        T.hat = false;
        T.korb = min(15, T.korb + 1);
        haengen(T);
        ROBKLANG.einmal('plumps', x, y, 0.22, 1.7);
      }
    }
    if (T.t >= L[L.length - 1][0]) T.weg = null;
    // how fast its motors turn
    T.v = (hypot(T.q.x - vor.x, T.q.r - vor.r, T.q.z - vor.z) + 0.35 * abs(T.q.w - vor.w) + 0.2 * abs(T.q.p - vor.p)) / max(dt, 1e-3); // prettier-ignore
    stelle(T);
    return true;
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
    const neu = t > takt;
    if (neu) takt = t + 1;
    for (const T of DA.values()) {
      if (T.immer) continue;
      if (neu) {
        // eight hours later another one has turned red
        let n = false;
        F.forEach((f, i) => {
          if (!T.reif[i] && abs(CLOCK.t - T.wann[i]) > 480) n = T.reif[i] = 1;
        });
        const z = zeit(T);
        if (n || z !== T.zeit) {
          T.zeit = z;
          haengen(T);
        }
      }
      const it = T.L.it,
        d = hypot(P.x - it.x, P.y - it.y),
        nah = P.mode === 'walk' && d < NAH && T.L.group.visible;
      let an = false;
      if (nah && !T.halt) {
        // nobody is touched: it waits while somebody stands where it moves
        const [x, y] = GB3D.toSite(T.L.r, T.q.x, M.yr);
        T.wartet = hypot(P.x - x, P.y - y) < 0.5;
        if (!T.wartet) an = arbeite(T, min(dt, 0.1));
      }
      ROBSCHATTEN.an(T.S, an || (nah && !!T.weg));
      if (an && d < 12) {
        ROBKLANG.lauf(
          'rob:' + T.id,
          'motor',
          it.x,
          it.y,
          0.02 + 0.16 * min(1, T.v * 1.6),
          0.9 + 0.9 * min(1, T.v * 1.5)
        );
        T.laut = true;
      } else if (T.laut) {
        T.laut = false;
        ROBKLANG.still('rob:' + T.id);
      }
    }
  }
  // for its card (tools/garten/bilder.py): its fingers round a tomato, some in the crate
  function bild(id) {
    const T = DA.get(+id) || DA.get(id);
    if (!T) return;
    T.immer = T.da = true;
    const L = ROBARM.runde(F[7], HEIM);
    T.q = L.find(e => e[2] === 'greift')[1];
    T.reif = F.map((f, i) => (i === 3 || i === 9 ? 0 : 1));
    T.korb = 7;
    haengen(T);
    stelle(T);
  }
  KERN.on('gbau:geaendert', () => {
    if (DA.size || [...GB3D.LIVE.values()].some(L => L.it.typ === 'pf-erntearm')) sammeln();
  });
  KERN.tick(dt => {
    if (DA.size) schritt(dt);
  }, 'pflege/rob_leben_arm');
  return { DA, schritt, sammeln, halt, bild, glieder };
})();
window.ROBARMLEBEN = ROBARMLEBEN;
