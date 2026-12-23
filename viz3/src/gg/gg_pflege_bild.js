// ===================== v25-pflege 11: nobody was there for some weeks – seen in the garden (GGPFBILD) =====================
// What pflege/pf_urlaub.js has worked out for a day, shown in the 3D garden: the lawn as high as it stands then – kinds of ground of the vegetation template
// (window.SITE_KLASSE) and, day by day to the centimetre, their row in the table of the blades (bewuchs/bw_halm.js) –, short where the mower goes; beds that hang and turn brown (their plants sink a little and take a tint
// – copies of the materials with the same program, nothing is compiled); the calendar stands on the month one asks about. Leaving puts all of it back.
//   GGPFBILD.zeig(Z, { m, gebiete })   Z = PFURLAUB.zustand(V, d), m: 1 … 12, gebiete: outlines the mower keeps short
//   GGPFBILD.weg()                     as it was · .an
//   GGPFBILD.wachse(ids, ab)           what has just been planted grows in, ab ms from now (two seconds; not with „less motion“)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GRASS } from '../garden/grass.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBKARTEN } from '../gbau/gb_karten.js';
import { GBSTAUDE } from '../gbau/gb_staude.js';
import { GB3D } from '../gbau/gb_3d.js';
export const GGPFBILD = (() => {
  const U = { an: false, alt: null, m: 0, gras: '', cm: 0, mahd: 0, nah: true, beete: null };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_pflege_bild', e);
      return d;
    }
  };
  // ---------------- the calendar: the middle of the month at two in the afternoon ----------------
  function monat(m) {
    if (U.m === m) return;
    if (!U.alt) U.alt = { e0: DN.e0, t: CLOCK.t };
    U.m = m;
    const tag = U.alt.e0 + Math.floor(U.alt.t / 1440),
      j = new Date(tag * 864e5).getUTCFullYear();
    CLOCK.t = Math.floor(U.alt.t / 1440) * 1440 + 14 * 60;
    DN.e0 = Date.UTC(j, m - 1, 15) / 864e5 - Math.floor(CLOCK.t / 1440);
    safe(() => CLOCK.ui());
    // (the beds are built once for this month, not again while the days go by)
    GBKARTEN.halte(null);
    GBKARTEN.jahreszeit(GBKARTEN.doy());
    GBKARTEN.halte(GBKARTEN.doy());
  }
  // ---------------- the lawn ----------------
  const LAWN = [1, 17, 18],
    zeile = () => {
      const t = window.BWHALM && window.BWHALM.U && window.BWHALM.U.tBwK && window.BWHALM.U.tBwK.value;
      return t ? { t, T: t.image.data, w: t.image.data.length / 32 } : null;
    };
  // Falko's own lawn is a kind of its own that nobody mows but the player (18): its row says how high it stands today
  function halm() {
    const Z = zeile();
    if (!Z || !U.an || !(U.cm > 0)) return;
    const o = 18 * Z.w,
      h = U.cm / 100;
    if (Math.abs(Z.T[o + 1] - h) > 1e-4) {
      Z.T[o + 1] = h;
      Z.t.needsUpdate = true;
      markDirty();
    }
    // what has been mown on foot has grown again too
    const M = window.BWHALM.U.uBwM && window.BWHALM.U.uBwM.value;
    if (M && M.z) [U.mahd, M.z] = [M.z, 0];
  }
  function gras(cm, robo, gebiete) {
    U.cm = cm;
    halm();
    const r = robo !== null && robo !== undefined && gebiete && gebiete.length ? 17 : 0,
      key = '18:' + r + ':' + (r ? gebiete.length : 0);
    if (key === U.gras) return;
    U.gras = key;
    const S = GPLAN.site(),
      KL = (window.SITE_KLASSE = window.SITE_KLASSE || []);
    aus(KL);
    const rect = P => {
      const [x0, x1, y0, y1] = GBFORM.kasten(P);
      return {
        x0,
        x1,
        y0,
        y1,
        r: { c: [(x0 + x1) / 2, (y0 + y1) / 2], az: 90, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, P },
      };
    };
    if (S && S.boundary) KL.push(Object.assign({ id: 'pflege:gras', rang: -1, nur: LAWN, k: 18 }, rect(S.boundary)));
    if (r) for (const P of gebiete) KL.push(Object.assign({ id: 'pflege:gras', rang: -0.5, nur: LAWN, k: r }, rect(P)));
    // (what is planned lies over it: a meadow stays a meadow)
    KL.sort((a, b) => (a.rang || 0) - (b.rang || 0));
    if (GRASS.onFoot) GRASS.onFoot();
  }
  function aus(KL) {
    for (let i = KL.length - 1; i >= 0; i--) if (KL[i].id === 'pflege:gras') KL.splice(i, 1);
  }
  // ---------------- beds ----------------
  const TON = [null, [0.95, 0.92, 0.7], [0.9, 0.8, 0.5], [0.78, 0.62, 0.38], [0.6, 0.45, 0.29]],
    SINKT = [1, 0.93, 0.82, 0.68, 0.55],
    STOFF = new Map(), // material + step → its copy
    WELK = new Map(); // id → { L, stufe, M: [{ m, mat, sy, py }] }
  function stoff(m, s) {
    const k = m.uuid + ':' + s;
    if (!STOFF.has(k)) {
      const c = m.clone();
      // (the same words for the program, so none is made)
      c.onBeforeCompile = m.onBeforeCompile;
      c.customProgramCacheKey = m.customProgramCacheKey;
      if (c.color) c.color.multiply(new THREE.Color().setRGB(...TON[s]));
      STOFF.set(k, c);
    }
    return STOFF.get(k);
  }
  const pflanze = m =>
    m &&
    (m === GBKARTEN.material() ||
      m === GBSTAUDE.material() ||
      /^(gruen|pflanze)|laub|pflanz|blatt|karten/.test(m.name || ''));
  // the plants of a thing: their meshes and how high they are. What lies on the ground (own) follows its slope, corner by corner: it is not made flatter,
  // it goes down into the earth as a whole
  function pflanzen(L) {
    const M = [];
    for (const m of L.group.children) {
      if (!m.isMesh) continue;
      const e = L.own && L.own.find(q => q.g === m.geometry);
      if (!(e ? /^(gruen|wiese|heckelaub)$|pflanze$/.test(e.m) : pflanze(m.material))) continue;
      const q = { m, mat: m.material, sy: m.scale.y, py: m.position.y, z0: 0, h: 0, grund: !!e };
      if (e) for (let i = 1; i < e.base.length; i += 3) q.h = Math.max(q.h, e.base[i]);
      else {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const b = m.geometry.boundingBox;
        if (b) [q.z0, q.h] = [Math.max(0, b.min.y), b.max.y - Math.max(0, b.min.y)];
      }
      M.push(q);
    }
    return M;
  }
  // k: 1 as high as they are … 0 nothing to be seen
  function hoch(q, k) {
    if (q.grund) q.m.position.y = q.py - (1 - k) * Math.min(2.4, q.h);
    else {
      q.m.scale.y = q.sy * Math.max(0.02, k);
      q.m.position.y = q.py + q.z0 * q.sy * (1 - k); // (it sinks onto its bed, not into the ground)
    }
  }
  function frisch(id) {
    const W = WELK.get(id);
    if (!W) return;
    for (const e of W.M) {
      e.m.material = e.mat;
      e.m.scale.y = e.sy;
      e.m.position.y = e.py;
    }
    WELK.delete(id);
    if (window.GBBUENDEL) window.GBBUENDEL.steht(id);
  }
  function welk(id, w) {
    const s = w < 0.12 ? 0 : w < 0.4 ? 1 : w < 0.7 ? 2 : w < 0.95 ? 3 : 4,
      L = GB3D.LIVE.get(id);
    let W = WELK.get(id);
    if (W && W.L !== L) {
      WELK.delete(id); // (built anew meanwhile: its old meshes are gone)
      W = null;
    }
    if (!L || (!W && !s)) return;
    if (W && W.stufe === s) return;
    if (!s) return frisch(id);
    if (!W) {
      const M = pflanzen(L);
      if (!M.length) return;
      WELK.set(id, (W = { L, stufe: 0, M }));
      if (window.GBBUENDEL) window.GBBUENDEL.zieht(id);
    }
    W.stufe = s;
    for (const e of W.M) {
      e.m.material = safe(() => stoff(e.mat, s), e.mat);
      hoch(e, SINKT[s]);
    }
  }
  // ---------------- what has just been planted grows in: two seconds, once the camera is there ----------------
  const W2 = { L: [], t0: 0, zeile: null, n: 0 };
  const ruhig = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function wachse(ids, ab = 900) {
    if (W2.L.length) fertig();
    if (ruhig() || U.an || !ids || !ids.length) return 0;
    W2.t0 = performance.now() + ab;
    W2.L = ids.map(id => ({ id, M: null }));
    W2.n = 0;
    // the blades of a new meadow: their kind of ground, unless another meadow shares it
    const KL = window.SITE_KLASSE || [],
      neu = new Set(ids.map(id => 'gbau:' + id));
    W2.zeile = KL.some(q => q.k === 31 && !neu.has(q.id)) ? null : { ids: neu, h: 0 };
    return ids.length;
  }
  function wachsen() {
    const f = (performance.now() - W2.t0) / 2200;
    if (f >= 1) return fertig();
    const k = f <= 0 ? 0.03 : 0.03 + 0.97 * (1 - (1 - f) ** 2.4);
    for (const e of W2.L) {
      if (!e.M) {
        const L = GB3D.LIVE.get(e.id);
        if (!L) continue; // (not built yet: it comes within a few frames)
        e.M = pflanzen(L);
        W2.n += e.M.length;
        if (e.M.length && window.GBBUENDEL) window.GBBUENDEL.zieht(e.id);
      }
      for (const q of e.M) hoch(q, k);
    }
    const Z = W2.zeile && zeile();
    if (Z && (window.SITE_KLASSE || []).some(q => W2.zeile.ids.has(q.id) && q.k === 31)) {
      const o = 31 * Z.w;
      if (!W2.zeile.h) W2.zeile.h = Z.T[o + 1];
      Z.T[o + 1] = Math.max(0.03, W2.zeile.h * k);
      Z.t.needsUpdate = true;
    }
    markDirty();
  }
  function fertig() {
    for (const e of W2.L) {
      for (const q of e.M || []) {
        q.m.scale.y = q.sy;
        q.m.position.y = q.py;
      }
      if (e.M && e.M.length && window.GBBUENDEL) window.GBBUENDEL.steht(e.id);
    }
    if (W2.zeile && W2.zeile.h) safe(() => window.BWHALM.day(window.BWHALM.U.uBwP.value.x));
    W2.L = [];
    W2.zeile = null;
    markDirty(true);
  }
  // the beds as they are on the day shown. Asked for again now and then: the season builds them anew some frames later
  function beete() {
    if (!U.beete) return;
    for (const [id, w] of U.beete) if (typeof id === 'number') welk(id, w);
    for (const id of [...WELK.keys()]) if (!U.beete.has(id)) frisch(id);
  }
  // ---------------- on, off ----------------
  function zeig(Z, o) {
    if (!Z) return weg();
    if (!U.an) {
      if (W2.L.length) safe(fertig);
      U.an = true;
      U.nah = GBSTAUDE.S.an;
      GBSTAUDE.schalte(false); // (the near models know no thirst: from near one sees the same as from far)
    }
    safe(() => monat(o.m));
    safe(() => gras(Z.gras, Z.robo, o.gebiete));
    U.beete = Z.beete;
    safe(beete);
    markDirty();
  }
  function weg() {
    if (!U.an) return false;
    U.an = false;
    U.beete = null;
    for (const id of [...WELK.keys()]) safe(() => frisch(id));
    WELK.clear();
    for (const m of STOFF.values()) m.dispose();
    STOFF.clear();
    aus((window.SITE_KLASSE = window.SITE_KLASSE || []));
    U.gras = '';
    U.cm = 0;
    safe(() => {
      const H = window.BWHALM;
      if (!H) return;
      if (U.mahd) H.U.uBwM.value.z = U.mahd;
      U.mahd = 0;
      H.day(H.U.uBwP.value.x);
    });
    if (GRASS.onFoot) safe(() => GRASS.onFoot());
    GBSTAUDE.schalte(U.nah);
    if (U.alt) {
      DN.e0 = U.alt.e0;
      CLOCK.t = U.alt.t;
      U.alt = null;
      U.m = 0;
      safe(() => CLOCK.ui());
    }
    GBKARTEN.halte(null);
    GBKARTEN.jahreszeit(GBKARTEN.doy());
    markDirty(true);
    return true;
  }
  // (the table is written anew when the calendar turns)
  let bild = 0;
  KERN.tick(() => {
    if (U.an) {
      halm();
      if (++bild % 15 === 0) safe(beete);
    }
    if (W2.L.length) safe(wachsen);
  }, 'gg_pflege_bild');
  window.addEventListener('pagehide', () => {
    // (the game keeps its own day)
    if (U.alt) {
      DN.e0 = U.alt.e0;
      CLOCK.t = U.alt.t;
      U.alt = null;
    }
  });
  KERN.on('gg:modus', d => {
    if (d && !d.on) weg();
  });
  return {
    zeig,
    weg,
    wachse,
    get an() {
      return U.an;
    },
    get stand() {
      return {
        an: U.an,
        m: U.m,
        gras: U.gras,
        cm: U.cm,
        wuchs: [W2.L.length, W2.n],
        welk: [...WELK].map(([id, W]) => [id, W.stufe, W.M.length]),
      };
    },
  };
})();
window.GGPFBILD = GGPFBILD;
