// ===================== v27-ferne: every tree and shrub of today one sees can be put right (GBFERN) =====================
// The measured trees round the garden (world/ratscher.js treeRecs: real crowns within 100 m, cards beyond) and today's shrubs (garden/trees.js STRAUCHREG: the
// hedge along the border, the bushes on the brook's banks) are moved, made larger or smaller, or taken out – as the trees of the garden are
// (gbau/gb_bestand.js, which everybody asks: GBBEST.baum, baumOrt, baumGroesse, baumFehlt, baumProbe … take their numbers, too; the numbers, the stored
// entries and the geometry: gbau/gb_fernbaum_rein.js). Nothing is built anew: a tree is one instance, bark and crown of every level share its matrix – that is
// written, with it go its collider (COL, world/worldcol.js), its record (x, y, h, r: whoever reads treeRecs finds it where it stands), the list of trunks
// (RATSCHER.treeXY) and what vehicles know of it (world/treehit.js). No mesh, no draw call more. Until the plan of the site names such a tree or somebody
// chooses one, nothing here is looked up or kept.
//   GBFERN.da(idx)                  is there such a tree (not one the village's builders took out)
//   GBFERN.baum(idx)                its state, as GBBEST.baum gives it, with wo and woher
//   GBFERN.setze(L)                 the entries of a stored list laid on (the rest of the list is not looked at)     GBFERN.liste()   … what is kept, to store
//   GBFERN.mit(idx, { … })          the list to store with one tree changed: { dx, dy } | { h, r } | { weg }
//   GBFERN.probe(idx, [dx, dy])     shown away from where it is kept (a drag on its way); null: where it is kept
//   GBFERN.treffer(o, d, weit)      the nearest one a ray meets → { idx, t } | null (site metres, z up; weit: how far round o it looks)
//   GBFERN.nah(x, y, m)             the one whose trunk is near a point of the plan → { idx, d } | null
//   GBFERN.amGarten()               the measured trees put right that stand in or at the garden now, as the site's list has its trees
//   GBFERN.imBild(x0, y0, x1, y1)   those that stand in a rectangle [{ idx, x, y, r, h, wo }]
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { COL } from '../core/geo.js';
import { rebuildGrids } from '../game/walkable.js';
import { STRAUCHREG, TREEG } from '../garden/trees.js';
import { GBLAGE } from './gb_lage.js';
import { GBSTRAUCH } from './gb_strauch.js';
import { GBFERNREIN as R } from './gb_fernbaum_rein.js';
export const GBFERN = (() => {
  const { FERN, STRAUCH, WILD, art, r2 } = R,
    NIE = 1e9, // a collider that never counts (core/geo.js: the phase it is there from)
    E = new Map(), // the measured place ('fern:12.3:-45.6') → the entry kept in the plan of the site
    U = new Map(), // idx → the tree as measured and built (kept at the first touch)
    Z = new Map(), // idx → what it shows now, if not that
    NEU = new Set(), // meshes whose instances changed: their bounding spheres are due
    M4 = new THREE.Matrix4();
  let ORT = null, // the measured places → [idx …], worked out when an entry is looked for the first time
    da0 = false; // the trees stand (nothing is applied before)
  const S = { n: 0, ms: 0 };
  // (the world round the garden is asked for when it is needed – a test that builds the garden alone has none)
  const welt = () => window.RATSCHER || {};
  // ---------------- the shrubs the map's growth has strewn (bewuchs/bw_strauch.js): one gets its number when somebody asks for it; it can only be taken out ----------------
  const WL = [], // its record { x, y, h, r }
    WI = new Map(); // 'x:y' → its number
  const bw = () => (window.BWSTRAUCH && window.BWSTRAUCH.umkreis ? window.BWSTRAUCH : null);
  function wild(x, y, h, r) {
    const k = r2(x) + ':' + r2(y);
    if (!WI.has(k)) {
      WI.set(k, WILD + WL.length);
      WL.push({ x: r2(x), y: r2(y), h: r2(h), r: r2(r), inst: [] });
    }
    return WI.get(k);
  }
  let WALT = '';
  function wildWeg() {
    const L = [...E.values()].filter(e => e.t === 'wild').map(e => [e.x0, e.y0, 0.25]),
      k = JSON.stringify(L);
    if (k === WALT || !bw()) return false;
    WALT = k;
    bw().ohne(L);
    return true;
  }
  // ---------------- a tree's record ----------------
  const satz = idx => {
    const a = art(idx);
    if (a === 'wild') return WL[idx - WILD] || null;
    return a === 'fern'
      ? (welt().treeRecs || [])[idx - FERN] || null
      : a === 'strauch'
        ? STRAUCHREG[idx - STRAUCH] || null
        : null;
  };
  const leereM = m => m.elements[0] === 0 && m.elements[1] === 0 && m.elements[2] === 0 && m.elements[5] === 0;
  // one the village's builders took out (gebaeude/gebaeude.js, world/dorfkern.js) or that is not drawn is none
  function da(idx) {
    const q = satz(idx);
    if (art(idx) === 'wild') return !!q;
    if (!q || q.gone || !q.inst.length) return false;
    if (U.has(idx)) return true;
    // (a shrub that makes room for something planned is hidden for as long – it is there)
    if (art(idx) === 'strauch') return true;
    q.inst[0][0].getMatrixAt(q.inst[0][1], M4);
    return !leereM(M4);
  }
  const boden = (idx, x, y) => {
    if (art(idx) === 'fern') return welt().hAt ? welt().hAt(x, y) || 0 : 0;
    const h = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(h) ? h : 0;
  };
  function ur(idx) {
    let u = U.get(idx);
    if (u) return u;
    const q = satz(idx),
      // (one a vehicle leans on or knocked over: its upright matrices)
      M = q.m0 || (art(idx) === 'strauch' && GBSTRAUCH.wie(q)),
      c = q.col != null && q.col >= 0 ? COL[q.col] : null;
    u = {
      x: q.x,
      y: q.y,
      h: q.h,
      r: q.r,
      z: q.z || 0,
      b: art(idx) === 'fern' ? boden(idx, q.x, q.y) : 0, // (a shrub was set at the lawn's height, wherever it stands)
      M: M
        ? M.map(m => m.clone())
        : q.inst.map(([im, i]) => {
            const m = new THREE.Matrix4();
            im.getMatrixAt(i, m);
            return m;
          }),
      // (a shrub that makes room for something planned: what its collider was before)
      c: c ? [...c.slice(0, 7), art(idx) === 'strauch' && GBSTRAUCH.AUS.has(q) ? (q.phase ?? undefined) : c[7]] : null,
      st: [q.x, q.y], // where its trunk is for walkers and vehicles
    };
    U.set(idx, u);
    return u;
  }
  // ---------------- shown: its instance, its record ----------------
  const NULL = { dx: 0, dy: 0, h: 0, r: 0, weg: false };
  const wie = idx => Z.get(idx) || NULL;
  function zeigen(idx, e) {
    const q = satz(idx),
      u = ur(idx),
      h = e.h || u.h,
      r = e.r || u.r,
      // (where it was built is kept to the last digit: taken back is as before)
      x = e.dx ? r2(u.x + e.dx) : u.x,
      y = e.dy ? r2(u.y + e.dy) : u.y,
      fh = h / u.h,
      fw = THREE.MathUtils.clamp(r / u.r, fh * 0.75, fh * 1.3),
      gleich = Math.abs(fh - 1) < 1e-4 && Math.abs(fw - 1) < 1e-4,
      // it stands on the ground there
      dz = e.dx || e.dy ? boden(idx, x, y) - u.b : 0;
    q.inst.forEach(([im, i], k) => {
      M4.copy(u.M[k]);
      const m = M4.elements;
      if (!gleich)
        for (const j of [0, 4, 8]) {
          m[j] *= fw;
          m[j + 1] *= fh;
          m[j + 2] *= fw;
        }
      m[12] += x - u.x;
      m[13] += dz;
      m[14] -= y - u.y;
      // not there: no size, where it stands – the mesh's sphere keeps its place
      if (e.weg) for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) m[j] = 0;
      im.setMatrixAt(i, M4);
      im.instanceMatrix.needsUpdate = true;
      NEU.add(im);
    });
    q.x = x;
    q.y = y;
    q.h = h;
    q.r = r;
    if (art(idx) === 'fern') q.z = u.z + dz;
    if (R.leer(e)) Z.delete(idx);
    else Z.set(idx, { dx: e.dx, dy: e.dy, h: e.h, r: e.r, weg: e.weg });
  }
  // the bounding spheres of the meshes that draw a changed instance: the camera's cut and the levels by distance go by them
  // (a shrub's mesh of twigs alone is not in the picture – bark and leaves are one there: those that share its matrices stand in the garden's tree group)
  function kugeln() {
    for (const im of NEU)
      for (const m of im.parent ? im.parent.children : [im, ...TREEG.children, ...scene.children])
        if (m.isInstancedMesh && m.instanceMatrix === im.instanceMatrix) {
          m.computeBoundingSphere();
          if (m.boundingBox) m.computeBoundingBox();
        }
    NEU.clear();
  }
  // ---------------- … and solid: colliders, the list of trunks, what vehicles know (once it stays where it is shown) ----------------
  function festigen(idx) {
    const q = satz(idx),
      u = ur(idx),
      e = wie(idx);
    if (art(idx) === 'strauch') {
      const c = q.col != null ? COL[q.col] : null;
      q.fehlt = e.weg;
      if (c && u.c) {
        const rad = (u.c[1] - u.c[0]) / 2;
        [c[0], c[1], c[2], c[3]] = [q.x - rad, q.x + rad, q.y - rad, q.y + rad];
        c[7] = e.weg ? NIE : u.c[7];
      }
      GBSTRAUCH.versetzt(q);
    } else {
      const [x0, y0] = u.st;
      // (within a walk of the garden a trunk has a collider there: the same reach as when it was built)
      let c = q.col >= 0 ? COL[q.col] : null;
      if (!c && !e.weg && Math.hypot(q.x - 2, q.y - 2) < 90) {
        COL.push((c = [0, 0, 0, 0, 0, 4, 'tree', undefined]));
        q.col = COL.length - 1;
      }
      if (c) {
        [c[0], c[1], c[2], c[3]] = [q.x - 0.3, q.x + 0.3, q.y - 0.3, q.y + 0.3];
        c[7] = e.weg ? NIE : undefined;
      }
      const T = welt().treeXY || [];
      let i = 0;
      while (i + 2 < T.length && !(Math.abs(T[i] - x0) < 1e-6 && Math.abs(T[i + 1] - y0) < 1e-6)) i += 3;
      if (i + 2 < T.length) {
        if (e.weg) T.splice(i, 3);
        else [T[i], T[i + 1], T[i + 2]] = [q.x, q.y, q.h];
      } else if (!e.weg) T.push(q.x, q.y, q.h);
      const n = window.WCOL && window.WCOL.versetze ? window.WCOL.versetze(x0, y0, q.x, q.y, e.weg ? 0 : q.h) : -1;
      if (window.TREEHIT && window.TREEHIT.versetzt) window.TREEHIT.versetzt(q, n);
    }
    u.st = [q.x, q.y];
  }
  // ---------------- the entries of the plan of the site ----------------
  // the measured places of all of them, once somebody looks for one: 'fern:12.3:-45.6' → idx, two at one place one after the other
  function orte() {
    if (ORT) return ORT;
    ORT = new Map();
    const nimm = (t, L, n0) =>
      L.forEach((q, i) => {
        const u = U.get(n0 + i) || q,
          k = t + ':' + Math.round(u.x) + ':' + Math.round(u.y);
        if (!ORT.has(k)) ORT.set(k, []);
        ORT.get(k).push(n0 + i);
      });
    nimm('fern', welt().treeRecs || [], FERN);
    nimm('strauch', STRAUCHREG, STRAUCH);
    return ORT;
  }
  const IDX = new Map(); // an entry's name → the tree it means (-1: none stands there)
  function idxVon(e) {
    const k = R.name(e);
    if (e.t === 'wild') return wild(e.x0, e.y0, e.h || 1.5, e.r || 0.8);
    if (IDX.has(k)) return IDX.get(k);
    const O = orte(),
      x = Math.round(e.x0),
      y = Math.round(e.y0);
    let best = -1,
      bd = 0.3;
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++)
        for (const idx of O.get(e.t + ':' + i + ':' + j) || []) {
          const u = U.get(idx) || satz(idx),
            d = Math.hypot(u.x - e.x0, u.y - e.y0);
          if (d < bd && da(idx) && ![...IDX.values()].includes(idx)) {
            bd = d;
            best = idx;
          }
        }
    IDX.set(k, best);
    return best;
  }
  const eintrag = idx => {
    const u = U.get(idx) || satz(idx);
    return { t: art(idx), x0: r2(u.x), y0: r2(u.y) };
  };
  const kept = idx => (U.has(idx) || art(idx) === 'wild' ? E.get(R.name(eintrag(idx))) || null : null);
  const anders = (a, b) => a.dx !== b.dx || a.dy !== b.dy || a.h !== b.h || a.r !== b.r || a.weg !== b.weg;
  // what is kept is what is shown and solid – true when something changed
  function anwenden() {
    if (!da0) return false;
    AM = null;
    const t0 = performance.now(),
      soll = new Map();
    const wildNeu = wildWeg();
    for (const e of E.values()) {
      const idx = e.t === 'wild' ? -1 : idxVon(e);
      if (idx >= 0) soll.set(idx, e);
    }
    const L = [];
    for (const idx of new Set([...Z.keys(), ...soll.keys()])) {
      const e = soll.get(idx) || NULL,
        q = satz(idx),
        u = ur(idx);
      if (!anders(e, wie(idx)) && u.st[0] === q.x && u.st[1] === q.y && !!u.weg === e.weg && u.hs === q.h) continue;
      zeigen(idx, e);
      festigen(idx);
      u.weg = e.weg;
      u.hs = q.h;
      L.push(idx);
    }
    if (!L.length) return wildNeu;
    kugeln();
    S.n++;
    S.ms = r2(performance.now() - t0);
    return true;
  }
  // (what the plan of the site says of them; without a list: none was put right)
  function setze(L) {
    E.clear();
    AM = null;
    for (const e of R.lies(L)) E.set(R.name(e), e);
    return anwenden();
  }
  const liste = () => R.liste(E.values());
  function mit(idx, c) {
    if (art(idx) === 'wild') {
      const q = satz(idx),
        e = { t: 'wild', x0: q.x, y0: q.y, dx: 0, dy: 0, h: q.h, r: q.r, weg: !!c.weg };
      return R.liste([...[...E.values()].filter(q => R.name(q) !== R.name(e)), e]);
    }
    const e = Object.assign({ dx: 0, dy: 0, h: 0, r: 0, weg: false }, eintrag(idx), kept(idx), c),
      u = ur(idx);
    e.dx = r2(e.dx);
    e.dy = r2(e.dy);
    // (as measured is no change; the crown stays in the band of its height)
    e.h = e.h ? R.hoehe(e.t, e.h) : 0;
    e.r = e.r || e.h ? R.krone(e.t, e.r || u.r, e.h || u.h, u.r / u.h) : 0;
    if (Math.abs(e.h - u.h) < 0.005) e.h = 0;
    if (!e.h && Math.abs(e.r - u.r) < 0.005) e.r = 0;
    if (Math.hypot(e.dx, e.dy) > R.WEIT) return liste();
    return R.liste([...[...E.values()].filter(q => R.name(q) !== R.name(e)), e]);
  }
  // ---------------- asked for ----------------
  const NAH = 60; // m round the garden: the neighbours' – beyond: the surroundings
  function wo(x, y) {
    const P = GBLAGE.garten;
    if (!P) return 'umgebung';
    return R.innen(P, x, y, 1.5) ? 'garten' : R.innen(P, x, y, NAH) ? 'nachbar' : 'umgebung';
  }
  const de = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
  function baum(idx) {
    if (!da(idx)) return null;
    const q = satz(idx),
      u = U.get(idx) || q,
      e = wie(idx),
      k = kept(idx),
      t = art(idx);
    return {
      idx,
      x: q.x,
      y: q.y,
      z: t === 'fern' ? q.z || 0 : boden(idx, q.x, q.y),
      xs: u.x,
      ys: u.y,
      r: q.r,
      h: q.h,
      name: t === 'wild' ? 'Wilder Strauch' : t === 'strauch' ? 'Strauch' : q.con ? 'Nadelbaum' : 'Laubbaum',
      weg: false, // (felled in a draft are only the garden's own)
      richtig: !!(k && (k.dx || k.dy)),
      h0: u.h,
      r0: u.r,
      gross: !!(k && (k.h || k.r)),
      fehlt: t === 'wild' ? !!k : !!e.weg,
      neu: false,
      t,
      con: !!q.con,
      get wo() {
        return wo(q.x, q.y);
      },
      // the shrubs are set as the photos of today show them (garden/trees.js hedges)
      woher:
        t === 'fern'
          ? `Gemessen 2024 aus der Luft, ${de(u.h)} m hoch`
          : t === 'wild'
            ? 'Vom Modell dort gestreut, wo die Karte Gebüsch hat – er lässt sich nur wegnehmen'
            : 'Nach den Fotos vom Oktober 2026 gesetzt',
    };
  }
  const ort = idx => {
    const k = kept(idx);
    return k && (k.dx || k.dy) ? { dx: k.dx, dy: k.dy } : null;
  };
  // a drag on its way: shown, nothing else; null: where it is kept
  function probe(idx, d) {
    if (!da(idx) || art(idx) === 'wild') return false;
    const k = kept(idx) || NULL,
      e = d ? Object.assign({}, k, { dx: r2(d[0]), dy: r2(d[1]) }) : k;
    if (!anders(e, wie(idx)) || Math.hypot(e.dx, e.dy) > R.WEIT) return false;
    zeigen(idx, e);
    kugeln();
    return true;
  }
  // everything put right: [{ idx, lage, gross, fehlt }]
  function korrekturen() {
    const out = [];
    for (const e of E.values()) {
      const idx = da0 ? idxVon(e) : -1;
      if (idx < 0) continue;
      out.push({
        idx,
        lage: e.dx || e.dy ? { dx: e.dx, dy: e.dy, da: 0 } : null,
        gross: e.t !== 'wild' && !!(e.h || e.r),
        fehlt: e.weg,
      });
    }
    return out.sort((a, b) => a.idx - b.idx);
  }
  // those put right that stand in the garden or within eight metres of it now, as the site's list has its trees [[x, y, crown radius, height, 'tree'] …] –
  // the advisers and the sun map count them with the garden's own (gplan/gplan.js site)
  // (asked with every look at the site's picture: worked out anew only when something was put right or the border is another)
  let AM = null;
  function amGarten() {
    const P = GBLAGE.garten;
    if (!da0 || !P) return [];
    if (AM && AM.k === GBLAGE.grenzeKey) return AM.L;
    const out = [];
    AM = { k: GBLAGE.grenzeKey, L: out };
    for (const e of E.values()) {
      const idx = e.weg ? -1 : idxVon(e),
        q = idx >= 0 ? satz(idx) : null;
      if (q && e.t === 'fern' && R.innen(P, q.x, q.y, 8)) out.push([q.x, q.y, q.r, q.h, 'tree']);
    }
    return out;
  }
  // ---------------- what a ray meets, what is near a point ----------------
  const ALLE = () => [
    [welt().treeRecs || [], FERN],
    [STRAUCHREG, STRAUCH],
  ];
  function treffer(o, d, weit = 300) {
    const h2 = d[0] * d[0] + d[1] * d[1],
      w2 = weit * weit,
      HIT = [];
    for (const [L, n0] of ALLE()) {
      const strauch = n0 === STRAUCH;
      for (let i = 0; i < L.length; i++) {
        const q = L[i],
          ex = q.x - o[0],
          ey = q.y - o[1],
          e2 = ex * ex + ey * ey;
        if (e2 > w2) continue;
        // past it, or behind: nothing to work out
        const s = h2 > 1e-9 ? (ex * d[0] + ey * d[1]) / h2 : 0,
          g = (q.r + 0.5) * (q.r + 0.5);
        if (s < 0 && e2 > g) continue;
        const px = ex - d[0] * s,
          py = ey - d[1] * s;
        if (px * px + py * py > g) continue;
        const t = R.strahl(o, d, {
          x: q.x,
          y: q.y,
          z: strauch ? 0 : q.z || 0,
          h: q.h,
          r: q.r,
          con: q.con,
          strauch,
        });
        if (t >= 0) HIT.push([t, n0 + i]);
      }
    }
    if (bw())
      bw().umkreis(o[0], o[1], Math.min(weit, 140), (x, y, h, w) => {
        const t = R.strahl(o, d, {
          x,
          y,
          z: KERN.ground ? KERN.ground(x, y, -100) || 0 : 0,
          h,
          r: w / 2,
          strauch: true,
        });
        if (t >= 0) HIT.push([t, -1, x, y, h, w / 2]);
      });
    HIT.sort((a, b) => a[0] - b[0]);
    for (const [t, n, ...w] of HIT) {
      const idx = n < 0 ? wild(...w) : n;
      if (n < 0) return { idx, t };
      if (!wie(idx).weg && da(idx) && !(art(idx) === 'strauch' && GBSTRAUCH.AUS.has(satz(idx)))) return { idx, t };
    }
    return null;
  }
  function nah(x, y, m = 0) {
    let best = null;
    for (const [L, n0] of ALLE())
      for (let i = 0; i < L.length; i++) {
        const q = L[i],
          ex = q.x - x,
          ey = q.y - y;
        if (Math.abs(ex) > 8 + m || Math.abs(ey) > 8 + m) continue;
        const d = Math.hypot(ex, ey);
        if (d > Math.max(0.8, q.r * 0.35, m) || (best && d >= best.d)) continue;
        if (wie(n0 + i).weg || !da(n0 + i)) continue;
        best = { idx: n0 + i, d };
      }
    return best;
  }
  function imBild(x0, y0, x1, y1) {
    const out = [];
    for (const [L, n0] of ALLE())
      for (let i = 0; i < L.length; i++) {
        const q = L[i];
        if (q.x + q.r < x0 || q.x - q.r > x1 || q.y + q.r < y0 || q.y - q.r > y1) continue;
        if (wie(n0 + i).weg || q.gone || !q.inst.length) continue;
        out.push({ idx: n0 + i, x: q.x, y: q.y, r: q.r, h: q.h, wo: wo(q.x, q.y) });
      }
    return out;
  }
  // the trees stand once everything is loaded (this module comes after world/worldcol.js and world/treehit.js: their lists are there)
  whenLoaded(() => {
    da0 = true;
    if (!E.size) return;
    try {
      if (anwenden()) {
        rebuildGrids();
        markDirty(true);
      }
    } catch (e) {
      console.warn('gb_fernbaum', e);
    }
  });
  return {
    S,
    art,
    da,
    baum,
    ort,
    wo,
    setze,
    liste,
    mit,
    probe,
    fehlt: idx => (art(idx) === 'wild' ? !!kept(idx) : !!wie(idx).weg),
    nurWeg: idx => art(idx) === 'wild', // it can only be taken out
    band: idx =>
      (b => (b && b.t !== 'wild' ? Object.assign(R.band(b.t, b.h, b.r0 / b.h0), { q: b.r0 / b.h0 }) : null))(baum(idx)),
    korrekturen,
    treffer,
    nah,
    imBild,
    amGarten,
    // … as a text (GBBEST.baumKey: the sun map and the ground's shade are worked out anew when it changes – not for a tree far away)
    get key() {
      const L = amGarten();
      return L.length ? JSON.stringify(L) : '';
    },
  };
})();
window.GBFERN = GBFERN;
