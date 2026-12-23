// ===================== natur-insekten: water, stalks, compost, lamps, high grass – where the others live (INSORTE) =====================
// The blossoms are read by tiere/insekten.js itself. Here is what draws the kinds that do not come for flowers: the brook (garden/stream_geo.js)
// and planned ponds, the tips of the very grasses and reeds that are drawn on their banks (a damselfly sits on a stalk, not in the air), what
// smells (compost, the goats, a table with something on it, the grill), the lamps that burn, the high grass, and the foot of a house wall where
// ants run. Everything is looked up when asked for (insekten.js asks every few metres one walks, and only in the season of whoever wants it).
//   INSORTE.wasser(x, y, r)        [{ art: 'bach' | 'teich', x, y, z, hx, hy, c, s, d }] water within r, d its distance
//   INSORTE.punkt(w, x, y, R)      a random place over that water, the brook's near (x, y): { x, y, z }
//   INSORTE.halme(ws, x, y, r)     [{ x, y, z, w, art }] tips of stalks at these waters (w: the water's height): a pond's reeds
//   INSORTE.amWasser(ws, H, x, y, r)   of the plants H the ones beside these waters
//   INSORTE.dung(x, y, r)          [{ x, y, z, n, r, art, g }] what draws flies (g: how much)
//   INSORTE.lampen(x, y, r, H)     [{ x, y, z, feuer, hell, tief }] lamps, candles and fires that burn; .innen: those behind the walls H
//   INSORTE.schnitt(x, y, z, r)    what is drawn within r of a point, to be asked by rays: { weiter(ms), strahl(…) } (INSREIN.schnitt)
//   INSORTE.rast(l, schnitt, R)    where a moth may sit down beside the lamp l: one ray, { x, y, z, n } or null
//   INSORTE.wiese(x, y, r0, r1, R) a random place in grass that is not mown short, or null
//   INSORTE.gras(x, y)             does it stand there?
//   INSORTE.busch(x, y)            0–1: is this a place with bushes, a hedge or tall herbs?
//   INSORTE.blueten(key, im, sp, ze, c, r, farbe)   where the heads of a flower are in its picture (column c, row r of an atlas of sp × ze cells):
//                                  [{ u, v (0–1, up), b (how wide, share of the cell), oben: 1 the upper edge of a head · 0 its side }]
//   INSORTE.nisthilfen(x, y, r)    insect hotels, hives and bird baths near by: [{ key, art: 'nest' | 'stock' | 'traenke', x, y, g, c, s, hx, hy }]
//   INSORTE.scheiben(x, y, r)      the panes that shine in the evening: [{ key, x, y, z, n, hell }], as lamps before the window
//   INSORTE.fenster(l, schnitt, i, H, drin)   where a lamp inside shines out: before a pane, or null (one ray)
//   INSORTE.front(q, schnitt)      where on one of these (or on a table, art 'tisch') somebody lands: [{ x, y, z, n, r, art }] – a ray a step (yield)
//   INSORTE.neben(x, y, z, schnitt)  what one who sits there can look down on, an arm's length away: [{ x, y, z, n }], a ray a step
//   INSORTE.baeume(x, y, r)        places on the crowns of today's trees and shrubs that are in blossom now (garden/laub_jahr.js says which)
//   INSORTE.ameisen(H, x, y)       a road along the foot of a wall near by: [[x, y], …], or null
import * as THREE from 'three';
import { scene } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GLAMPS } from '../garden/garten_kit.js';
import { GARTEN } from '../garden/garten_in.js';
import { HEUTE } from '../garden/heute_reg.js';
import { worldOf } from '../garden/site_base.js';
import { STREAM } from '../garden/stream_geo.js';
import { GOATS } from '../npc/npc.js';
import { BWKARTE } from '../bewuchs/bw_karte.js';
import { INSREIN } from './insekten_rein.js';
export const INSORTE = (() => {
  const hyp = Math.hypot,
    grund = (x, y) => {
      const z = KERN.ground(x, y);
      return Number.isFinite(z) ? z : 0;
    },
    h01 = (a, b, c = 0) => {
      const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
      return s - Math.floor(s);
    },
    live = () =>
      window.GB3D && window.GB3D.LIVE ? [...window.GB3D.LIVE.values()].filter(e => e.group && e.group.visible) : [],
    // what it is: a planned thing by its type, a thing of the furnishing that stands in the garden on its own ('ding') by its own name
    was = e =>
      e.it.typ === 'ding'
        ? String((((e.it.o && e.it.o.moebel) || (e.B && e.B.innen && e.B.innen.liste) || [])[0] || {}).d || '')
        : String(e.it.typ);

  // how many nets a thing has: its model may still be on the way, then it is looked at again
  const netze = e => {
    let n = 0;
    e.group.traverse(o => {
      if (o.isMesh) n++;
    });
    return n;
  };

  // ---------------- water ----------------
  const TEICH = /^(teich|tuempel|wasserlauf|bachlauf|schwimmteich|badeteich)/,
    nass = t => (window.GBKAT && window.GBKAT.wasser ? !!window.GBKAT.wasser(t) : false) || TEICH.test(t);
  function wasser(x, y, r) {
    const L = [];
    try {
      const [t] = STREAM.loc(x, y);
      if (t < STREAM.tLim[1] + r && t > STREAM.tLim[0] - r) {
        const tt = Math.min(STREAM.tLim[1], Math.max(STREAM.tLim[0], t)),
          p = STREAM.wpt(tt, STREAM.cOff(tt)),
          d = hyp(p[0] - x, p[1] - y);
        if (d < r) L.push({ art: 'bach', x: p[0], y: p[1], z: STREAM.WZ * STREAM.kD(tt), t: tt, d });
      }
    } catch (e) {}
    for (const e of live()) {
      if (!nass(e.it.typ) || !e.B || !e.B.foot) continue;
      const f = e.B.foot,
        d = Math.max(0, hyp(e.it.x - x, e.it.y - y) - Math.max(f.hx, f.hy));
      if (d > r) continue;
      const a = (e.it.az * Math.PI) / 180;
      L.push({
        art: 'teich',
        x: e.it.x,
        y: e.it.y,
        z: grund(e.it.x, e.it.y) - 0.04,
        hx: f.hx,
        hy: f.hy,
        c: Math.sin(a),
        s: Math.cos(a),
        d,
        e,
      });
    }
    return L.sort((a, b) => a.d - b.d);
  }
  function punkt(w, x, y, R) {
    if (w.art === 'bach') {
      const [t0] = STREAM.loc(x, y),
        t = Math.min(STREAM.tLim[1], Math.max(STREAM.tLim[0], t0 + (R() - 0.5) * 15)),
        p = STREAM.wpt(t, STREAM.cOff(t) + (R() - 0.5) * 1.1);
      return { x: p[0], y: p[1], z: STREAM.WZ * STREAM.kD(t) };
    }
    const a = R() * 6.283,
      q = Math.sqrt(R()) * 0.72,
      lx = Math.cos(a) * w.hx * q,
      ly = Math.sin(a) * w.hy * q;
    return { x: w.x + lx * w.c - ly * w.s, y: w.y + lx * w.s + ly * w.c, z: w.z };
  }

  // ---------------- the tips of the stalks that are drawn there ----------------
  const _v = new THREE.Vector3(),
    _m = new THREE.Matrix4(),
    SPITZ = new WeakMap();
  // the highest corners of a mesh, no two closer than a hand: [[x, y, z] …] in its own frame
  function spitzen(g, n) {
    let L = SPITZ.get(g);
    if (L) return L;
    L = [];
    const p = g.attributes.position;
    if (p) {
      const K = [];
      let top = -1e9,
        unten = 1e9;
      for (let i = 0; i < p.count; i++) {
        const z = p.getY(i);
        if (z > top) top = z;
        if (z < unten) unten = z;
      }
      const ab = unten + (top - unten) * 0.62;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > ab) K.push(i);
      K.sort((a, b) => p.getY(b) - p.getY(a));
      const weit = Math.max(0.02, (top - unten) * 0.09);
      for (const i of K) {
        const q = [p.getX(i), p.getY(i), p.getZ(i)];
        if (L.every(o => hyp(o[0] - q[0], o[2] - q[2]) > weit)) L.push(q);
        if (L.length >= n) break;
      }
    }
    SPITZ.set(g, L);
    return L;
  }
  // the same where the blades are pictures on strips: D says what of the picture is to be seen (tiere/insekten_wiese.js deckung)
  const BILDSP = new WeakMap();
  function bildspitzen(g, D) {
    let L = BILDSP.get(g);
    if (!L) {
      const q = g.attributes;
      BILDSP.set(g, (L = q.position && q.uv ? INSREIN.spitzen(q.position, q.uv, g.index, D, 6) : []));
    }
    return L;
  }
  // the tufts of grass and the ferns on the brook's banks (garden/grass.js buildDetailPlants, instanced; each looked at once, they are loaded one by one)
  const KENN = new WeakMap();
  let BUSCH = [],
    kinder = -1;
  function buesche() {
    if (kinder === scene.children.length) return BUSCH;
    kinder = scene.children.length;
    BUSCH = scene.children.filter(o => {
      if (!o.isInstancedMesh || !o.geometry || !o.material || o.count < 4 || o.count > 6000) return false;
      if (KENN.has(o)) return KENN.get(o);
      const m = Array.isArray(o.material) ? o.material[0] : o.material,
        a = o.instanceMatrix.array,
        n = m.alphaTest > 0 || m.transparent ? Math.min(o.count, 150) : 0;
      let am = 0,
        gr = 0;
      for (let i = 0; i < n; i++) {
        const j = Math.floor((i * o.count) / n) * 16;
        if (STREAM.inDitch(a[j + 12], -a[j + 14], 0.3)) am++;
        // (hidden ones are scaled away)
        gr = Math.max(gr, hyp(a[j + 4], a[j + 5], a[j + 6]));
      }
      // (at least a fifth of them stand on the banks)
      let gut = n > 0 && am >= n * 0.2;
      if (gut) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const h = o.geometry.boundingBox.max.y * gr;
        gut = h > 0.12 && h < 1.6;
      }
      KENN.set(o, gut);
      return gut;
    });
    return BUSCH;
  }
  // deck(map): what of a picture is to be seen, null: not known yet (then these tufts are left out for now), undefined: nobody can tell (then the highest
  // corners of the strips have to do). The list says .mehr where not all of them have been looked at yet
  function halme(ws, x, y, r, deck) {
    const L = [];
    let neu = 0;
    for (const w of ws) {
      if (w.art === 'bach') {
        for (const o of buesche()) {
          const a = o.instanceMatrix.array,
            n = (o.userData.n0 ?? o.count) | 0,
            map = (Array.isArray(o.material) ? o.material[0] : o.material).map,
            D = map && deck ? deck(map) : undefined;
          if (D === null) continue;
          let S = null;
          for (let i = 0; i < n && L.length < 160; i++) {
            const j = i * 16,
              X = a[j + 12],
              Y = -a[j + 14];
            if (hyp(X - x, Y - y) > r || !STREAM.inDitch(X, Y, 0.1)) continue;
            // (hidden under a building or cut: scaled away)
            if (hyp(a[j + 4], a[j + 5], a[j + 6]) < 1e-4 || Math.abs(STREAM.across(X, Y)) > 1.5) continue;
            // (a new kind of tuft takes a millisecond: three at a time, the others in the next breath)
            if (!S && D && !BILDSP.has(o.geometry) && ++neu > 3) {
              L.mehr = true;
              break;
            }
            if (!S) S = D ? bildspitzen(o.geometry, D) : spitzen(o.geometry, 5);
            // (of its tips the one furthest out over the water, well above it)
            let b = null;
            _m.fromArray(a, j).premultiply(o.matrixWorld);
            for (const q of S) {
              _v.set(q[0], q[1], q[2]).applyMatrix4(_m);
              const am = Math.abs(STREAM.across(_v.x, -_v.z));
              if (_v.y > w.z + 0.12 && (!b || am < b.am)) b = { am, x: _v.x, y: -_v.z, z: _v.y };
            }
            if (b) L.push({ x: b.x, y: b.y, z: b.z, n: [0, 0, 1], w: w.z, art: 'bach', frei: 0 });
          }
        }
      } else if (w.e) {
        // a pond's reeds
        const M = window.GB3D && window.GB3D.mat;
        let mat = null;
        try {
          mat = M && M('w_halm', w.e.B.o || {});
        } catch (e) {}
        w.e.group.traverse(o => {
          if (!mat || !o.isMesh || o.material !== mat) return;
          for (const q of spitzen(o.geometry, 26)) {
            _v.set(q[0], q[1], q[2]).applyMatrix4(o.matrixWorld);
            L.push({ x: _v.x, y: -_v.z, z: _v.y, n: [0, 0, 1], w: w.z, art: 'teich', frei: 0 });
          }
        });
      }
    }
    return L;
  }

  // the tall plants of bank and meadow that are drawn (tiere/insekten_wiese.js halme) beside these waters: the nearer, the rather
  function amWasser(ws, H, x, y, r) {
    const L = [];
    for (const h of H || []) {
      if (hyp(h.x - x, h.y - y) > r) continue;
      for (const w of ws) {
        let d = 99;
        if (w.art === 'bach') {
          const [t] = STREAM.loc(h.x, h.y);
          if (t > STREAM.tLim[0] && t < STREAM.tLim[1]) d = Math.abs(STREAM.across(h.x, h.y)) - 0.5;
        } else {
          const lx = (h.x - w.x) * w.c + (h.y - w.y) * w.s,
            ly = -(h.x - w.x) * w.s + (h.y - w.y) * w.c;
          d = Math.max(Math.abs(lx) - w.hx, Math.abs(ly) - w.hy);
        }
        if (d > 4) continue;
        h.art = w.art;
        h.w = w.z;
        h.g = 1 / (0.4 + Math.max(0, d));
        L.push(h);
        break;
      }
    }
    return L;
  }

  // ---------------- what smells ----------------
  function dung(x, y, r) {
    const L = [],
      ab = (px, py, z, rr, art, g, n, netz = 0) => {
        if (hyp(px - x, py - y) < r) L.push({ x: px, y: py, z, n: n || [0, 0, 1], r: rr, art, g, netz, frei: 0 });
      };
    for (const e of live()) {
      const t = was(e),
        a = (e.it.az * Math.PI) / 180,
        c = Math.sin(a),
        s = Math.cos(a),
        an = (lx, ly) => [e.it.x + lx * c - ly * s, e.it.y + lx * s + ly * c],
        f = e.B.foot;
      if (hyp(e.it.x - x, e.it.y - y) > r + 3) continue;
      const g = grund(e.it.x, e.it.y);
      if (/kompost/.test(t)) {
        // on the heap and on the slats round it
        const h = (e.B.o && e.B.o.h) || 0.9,
          n = Math.max(1, Math.round((e.B.o && e.B.o.w) || 1));
        for (let i = 0; i < n * 4; i++) {
          const q = an((h01(i, 1) * 1.6 - 0.8) * f.hx, (h01(i, 2) * 1.4 - 0.7) * f.hy);
          ab(q[0], q[1], g + h * 0.55, 0.12, 'kompost', 1);
        }
      } else if (/huehner|ziegen|stall|hundehuette/.test(t)) {
        for (let i = 0; i < 4; i++) {
          const q = an((h01(i, 3) - 0.5) * f.hx, f.hy + 0.4 + h01(i, 4));
          ab(q[0], q[1], grund(q[0], q[1]) + 0.02, 0.1, 'stall', 0.8);
        }
      } else if (/^(grill|sitzplatz|picknick|essplatz|tisch)/.test(t)) {
        // the table (things of the furnishing: a cup, a plate)
        const q = an((h01(1, 5) - 0.5) * 0.5, (h01(2, 6) - 0.5) * 0.4);
        ab(q[0], q[1], g + 0.755, 0.2, 'tisch', 0.35, null, netze(e));
      }
    }
    // the white table on the lawn of today
    const T = HEUTE.get && HEUTE.get('tisch');
    if (T && T.c && !(T.root && !T.root.visible)) ab(T.c[0], T.c[1], grund(T.c[0], T.c[1]) + 0.735, 0.22, 'tisch', 0.3);
    // the goats: on their backs and round their feet
    for (const q of GOATS || []) {
      if (!Number.isFinite(q.x)) continue;
      ab(q.x, q.y, grund(q.x, q.y) + 0.62, 0.09, 'ziege', 1);
      ab(q.x + 0.4, q.y + 0.3, grund(q.x, q.y) + 0.02, 0.12, 'ziege', 0.7);
    }
    return L;
  }

  // ---------------- lamps that burn ----------------
  function lampen(x, y, r, H, drin) {
    const L = [];
    L.innen = [];
    for (const l of GLAMPS || []) {
      try {
        if (!GARTEN.isOn(l.key) || (l.b && l.b.weg)) continue;
        const p = worldOf(l.b, l.lx, l.ly);
        if (hyp(p[0] - x, p[1] - y) > r) continue;
        (drin(p[0], p[1], l.z, H) ? L.innen : L).push({
          key: l.key,
          x: p[0],
          y: p[1],
          z: l.z,
          feuer: /feuer|ofen/i.test(l.key + ' ' + (l.label || '')) ? 1 : 0,
          hell: Math.min(4.5, Math.max(0.4, l.inten || 2)),
          // (a candle, a lantern on a table or on the ground)
          tief: l.z - grund(p[0], p[1]) < 1.25 ? 1 : 0,
        });
      } catch (e) {}
    }
    return L;
  }
  // ---------------- what stands there ----------------
  // (a moth sits on the wall, the door, the table that is really drawn, the ants walk on the plates and not below them.) The triangles within r of a point, of
  // everything drawn there that one cannot look through; cut out in slices and asked by rays: INSREIN.schnitt
  function schnitt(x, y, z, r) {
    const L = [],
      c = new THREE.Vector3(x, z, -y),
      k = new THREE.Sphere(),
      M = new THREE.Matrix4(),
      um = new THREE.Matrix4(),
      v = new THREE.Vector3();
    let uebrig = 5000;
    // (a thing that was set down or whose model came just now has its place in the world only from the next picture on: worked out here)
    for (const e of live()) if (hyp(e.it.x - x, e.it.y - y) < r + 6) e.group.updateWorldMatrix(true, true);
    const dazu = (g, P, m, beide) => {
      if (k.copy(g.boundingSphere).applyMatrix4(m).center.distanceTo(c) > k.radius + r) return;
      const X = g.index,
        n = X ? X.count : P.count,
        d = g.drawRange,
        von = Math.max(0, d.start || 0),
        bis = Math.min(n, von + (Number.isFinite(d.count) ? d.count : n));
      um.copy(m).invert();
      v.copy(c).applyMatrix4(um);
      L.push({ P, X, m: m.elements.slice(), c: [v.x, v.y, v.z], r: r * um.getMaxScaleOnAxis(), von, bis, beide });
    };
    scene.traverseVisible(o => {
      // (the nets that draw many things together hold copies of what is found here anyway: gbau/gb_buendel.js, render/farb_buendel.js)
      if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !(o.layers.mask & 1)) return;
      if (/^(insekten|bewuchs|buendel|farb:)/.test(o.name)) return;
      const g = o.geometry,
        P = g && g.attributes.position,
        m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!P || g.isInstancedBufferGeometry || !m) return;
      if (m.transparent || m.alphaTest > 0 || m.visible === false || m.colorWrite === false) return;
      if (!g.boundingSphere) g.computeBoundingSphere();
      if (!o.isInstancedMesh) return dazu(g, P, o.matrixWorld, m.side === THREE.DoubleSide ? 1 : 0);
      // (boards, plates, stones of one kind; at most five thousand copies are looked at, only of what lies round here)
      if (o.count > 1500 || P.count > 3000 || o.count > uebrig) return;
      if (!o.boundingSphere) o.computeBoundingSphere();
      if (k.copy(o.boundingSphere).applyMatrix4(o.matrixWorld).center.distanceTo(c) > k.radius + r) return;
      uebrig -= o.count;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M);
        dazu(g, P, M.premultiply(o.matrixWorld), m.side === THREE.DoubleSide ? 1 : 0);
      }
    });
    L.sort((p, q) => p.bis - p.von - (q.bis - q.von));
    return INSREIN.schnitt(L);
  }
  // a place beside the lamp l where a moth may sit down, by one ray against what was cut out round it; null when this one met nothing
  function rast(l, S, R) {
    // (light from a window: looked for from half a metre before the pane, towards the house)
    const w = l.n ? Math.atan2(-l.n[1], -l.n[0]) + (R() - 0.5) * 2.9 : R() * 6.283,
      h = -1.2 + R() * 1.5,
      f = 1 / hyp(1, h),
      c = Math.cos(w),
      s = Math.sin(w),
      weit = l.feuer ? 2.2 : 1.35,
      ab = l.feuer ? 0.9 : 0.16,
      x = l.x + (l.n ? l.n[0] * 0.5 : 0),
      y = l.y + (l.n ? l.n[1] * 0.5 : 0),
      o = S.strahl(x, y, l.z, c, s, h, weit, ab),
      // the ground (not a mesh one could cut)
      g = grund(x + c * f, y + s * f),
      t = h < 0 ? (g - l.z) / (h * f) : 1e9;
    // (one that is only grazed is no place)
    if (o && o.d < t + 0.02) return o.n[0] * c * f + o.n[1] * s * f + o.n[2] * h * f < -0.15 ? o : null;
    if (t < ab || t > weit) return null;
    return { x: x + c * f * t, y: y + s * f * t, z: g + 0.004, n: [0, 0, 1] };
  }
  // a lamp in a room shines out of the window: its ray no. i, { x, y, z, n } just before the pane or the open door, null where a wall is (what one can look
  // through was not cut out)
  function fenster(l, S, i, H, drin) {
    const w = i * 2.39996,
      h = -0.34 + 0.32 * h01(i, 9),
      f = 1 / hyp(1, h),
      c = Math.cos(w),
      s = Math.sin(w),
      o = S.strahl(l.x, l.y, l.z, c, s, h, 3.4, 0.12);
    for (let d = 0.3; d < (o ? o.d : 3.4); d += 0.06) {
      const x = l.x + c * f * d,
        y = l.y + s * f * d,
        z = l.z + h * f * d;
      if (drin(x, y, z, H)) continue;
      return z > grund(x, y) + 0.4 ? { x: x + c * 0.05, y: y + s * 0.05, z, n: [c, s, 0] } : null;
    }
    return null;
  }

  // the panes that shine: garden/details_haus1_licht.js ('fensterlicht') and garden/details_haus2.js ('haus2:schein') draw a glow in the windows of a lit
  // room – to be seen only while a lamp burns there, it is dark outside and no curtain is drawn. Which nets there are is looked up every ten seconds
  let SN = null;
  function scheiben(x, y, r) {
    const t = performance.now();
    if (!SN || t - SN.t > 10000) {
      SN = { t, L: [] };
      scene.traverse(o => {
        if (o.isMesh && (o.name === 'fensterlicht' || o.name === 'haus2:schein')) SN.L.push(o);
      });
    }
    const L = [];
    SN.L.forEach((o, i) => {
      const m = o.material;
      if (!m || m.visible === false) return;
      let a = o;
      while (a && a.visible && a !== scene) a = a.parent;
      if (a !== scene) return;
      o.updateWorldMatrix(true, false);
      INSREIN.scheiben(o.geometry.attributes.position, o.geometry.index, o.matrixWorld.elements).forEach((q, k) => {
        if (hyp(q.x - x, q.y - y) > r) return;
        // (just before the glass; a large one draws more of them)
        L.push({
          key: 'scheibe' + i + '#' + k,
          x: q.x + q.n[0] * 0.05,
          y: q.y + q.n[1] * 0.05,
          z: q.z,
          n: q.n,
          feuer: 0,
          tief: 0,
          hell: Math.min(1.6, 0.5 + q.b * q.h),
        });
      });
    });
    return L;
  }

  // what somebody who sits at (x, y, z) can look down on, an arm's length away: the table, the arm of the bench, a railing – not the ground
  function* neben(x, y, z, S) {
    const L = [];
    for (let i = 0; i < 90 && L.length < 16; i++) {
      const w = i * 2.39996,
        o = S.strahl(x, y, z, Math.cos(w), Math.sin(w), -0.3 - 1.5 * h01(i, 5), 1.3, 0.3);
      yield;
      if (o && o.n[2] > 0.8 && o.z > grund(o.x, o.y) + 0.25) L.push({ x: o.x, y: o.y, z: o.z, n: o.n });
    }
    return L;
  }

  // ---------------- the heads of a flower in its picture ----------------
  const KOPF = new Map();
  let probe = null;
  const NP = 64;
  function blueten(key, im, sp, ze, c, r, farbe) {
    if (KOPF.has(key)) return KOPF.get(key);
    if (!im || !im.width || !farbe) return null;
    const out = [];
    try {
      const n = NP,
        w = im.width / sp,
        h = im.height / ze;
      if (!probe) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = n;
        probe = cv.getContext('2d', { willReadFrequently: true });
      }
      probe.clearRect(0, 0, n, n);
      probe.drawImage(im, c * w, r * h, w, h, 0, 0, n, n);
      const d = probe.getImageData(0, 0, n, n).data,
        f = [1, 3, 5].map(i => parseInt(farbe.slice(i, i + 2), 16)),
        fs = f[0] + f[1] + f[2],
        voll = (x, y) => x >= 0 && y >= 0 && x < n && y < n && d[(y * n + x) * 4 + 3] > 130,
        // like the flower's colour, whatever its light
        gut = (x, y) => {
          if (!voll(x, y)) return 0;
          const o = (y * n + x) * 4,
            a = Math.max(40, d[o] + d[o + 1] + d[o + 2]),
            e =
              Math.abs(d[o] / a - f[0] / fs) + Math.abs(d[o + 1] / a - f[1] / fs) + Math.abs(d[o + 2] / a - f[2] / fs);
          return e < 0.2 && a > fs * 0.42 ? 1 - e * 3 : 0;
        },
        G = new Float32Array(n * n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) G[y * n + x] = gut(x, y);
      const g = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? 0 : G[y * n + x]),
        // how wide the head is here
        breit = (x, y) => {
          let a = x,
            b = x;
          while (g(a - 1, y) > 0.2) a--;
          while (g(b + 1, y) > 0.2) b++;
          return b - a + 1;
        },
        P0 = [],
        P1 = [];
      for (let y = 1; y < n - 2; y++)
        for (let x = 1; x < n - 1; x++) {
          if (!(g(x, y) > 0.3)) continue;
          // (the upper edge: nothing of the plant above it, some of the flower below it)
          if (!voll(x, y - 1) && !voll(x, y - 2) && !voll(x, y - 4) && g(x, y + 1) > 0.2 && g(x, y + 2) > 0.1) {
            const b = breit(x, y + 2);
            if (b >= 3) P0.push([x, y, Math.min(b, 14) * 0.12 + h01(x, y, c + r * 8) * 0.5 - (y / n) * 0.8, b]);
          } else if (g(x - 1, y) + g(x + 1, y) + g(x, y - 1) + g(x, y + 1) > 1.4)
            P1.push([x, y, g(x, y) + h01(x, y, c + r * 8) * 0.9, breit(x, y)]);
        }
      const nimm = (L, wie, oben, weit) => {
        L.sort((a, b) => b[2] - a[2]);
        for (const [x, y, , b] of L) {
          if (out.length >= wie) break;
          if (out.every(p => hyp(p.u * n - x, (1 - p.v) * n - y) > weit))
            out.push({ u: (x + 0.5) / n, v: 1 - (oben ? y + 0.6 : y + 0.5) / n, b: b / n, oben });
        }
      };
      nimm(P0, 9, 1, 5);
      nimm(P1, 18, 0, 6);
    } catch (e) {}
    KOPF.set(key, out);
    return out;
  }

  // the highest points of a plant in its picture, whatever colour: [{ u, v }] – where a dragonfly sits down
  function spitze(key, im, sp, ze, c, r) {
    const k0 = 'h' + key;
    if (KOPF.has(k0)) return KOPF.get(k0);
    if (!im || !im.width) return null;
    const out = [];
    try {
      const n = NP,
        w = im.width / sp,
        h = im.height / ze;
      if (!probe) {
        const cv = document.createElement('canvas');
        cv.width = cv.height = n;
        probe = cv.getContext('2d', { willReadFrequently: true });
      }
      probe.clearRect(0, 0, n, n);
      probe.drawImage(im, c * w, r * h, w, h, 0, 0, n, n);
      const d = probe.getImageData(0, 0, n, n).data;
      for (let y = 0; y < n * 0.5 && out.length < 4; y++)
        for (let x = 0; x < n; x++)
          if (d[(y * n + x) * 4 + 3] > 150 && out.every(p => Math.abs(p.u * n - x) > 9)) {
            out.push({ u: (x + 0.5) / n, v: 1 - (y + 0.5) / n });
            if (out.length >= 4) break;
          }
    } catch (e) {}
    KOPF.set(k0, out);
    return out;
  }

  // ---------------- grass that stands high enough ----------------
  const HOCH = new Set([3, 4, 5, 6, 7, 8, 10, 12, 18]);
  function wiese(x, y, r0, r1, R) {
    for (let i = 0; i < 7; i++) {
      const a = R() * 6.283,
        d = r0 + Math.sqrt(R()) * (r1 - r0),
        px = x + Math.cos(a) * d,
        py = y + Math.sin(a) * d;
      if (HOCH.has(BWKARTE.codeAt(px, py) & 31)) return [px, py];
    }
    return null;
  }

  // does grass stand there that is not mown short?
  const gras = (x, y) => HOCH.has(BWKARTE.codeAt(x, y) & 31);

  // bushes, hedges, banks and wood edges by the vegetation's map, and the planned hedges
  const DICHT = new Set([7, 8, 11, 12]);
  function busch(x, y) {
    let k = DICHT.has(BWKARTE.codeAt(x, y) & 31) ? 0.8 : 0;
    if (!k)
      for (const e of live()) {
        if (!/hecke|strauch|busch|benjes/.test(e.it.typ) || !e.B || !e.B.foot) continue;
        const f = e.B.foot;
        if (hyp(e.it.x - x, e.it.y - y) > Math.max(f.hx, f.hy) + 1.2) continue;
        const a = (e.it.az * Math.PI) / 180,
          c = Math.sin(a),
          s = Math.cos(a),
          lx = (x - e.it.x) * c + (y - e.it.y) * s,
          ly = -(x - e.it.x) * s + (y - e.it.y) * c;
        if (Math.abs(lx) < f.hx + 0.9 && Math.abs(ly) < f.hy + 0.9) k = 1;
      }
    return k;
  }

  // ---------------- nesting places ----------------
  function nisthilfen(x, y, r) {
    const L = [];
    for (const e of live()) {
      const t = was(e),
        art = /insektenh|nisthilf|wildbienen/.test(t)
          ? 'nest'
          : /vogel(bad|tr)|traenke/.test(t)
            ? 'traenke'
            : /bienen|beute/.test(t)
              ? 'stock'
              : '';
      if (!art || hyp(e.it.x - x, e.it.y - y) > r) continue;
      const a = (e.it.az * Math.PI) / 180,
        f = e.B.foot;
      L.push({
        key: [t, e.it.x.toFixed(2), e.it.y.toFixed(2), Math.round(e.it.az), netze(e)].join(),
        art,
        x: e.it.x,
        y: e.it.y,
        g: grund(e.it.x, e.it.y),
        c: Math.sin(a),
        s: Math.cos(a),
        hx: f.hx,
        hy: f.hy,
      });
    }
    return L;
  }
  // the places themselves, by rays against what was cut out round it (S: INSREIN.schnitt): holes in the front (the local +y side), the flight board of a
  // hive, the rim of a bird bath and the stone in it – whatever the model looks like
  function* front(q, S) {
    const L = [],
      an = (lx, ly) => [q.x + lx * q.c - ly * q.s, q.y + lx * q.s + ly * q.c],
      n = [-q.s, q.c, 0];
    if (q.art === 'traenke') {
      let zm = -1e9;
      for (let i = 0; i < 90; i++) {
        const w = h01(i, 3) * 6.283,
          d = Math.min(q.hx, q.hy) * Math.sqrt(h01(i, 4)) * 0.98,
          p = an(Math.cos(w) * d, Math.sin(w) * d),
          o = S.strahl(p[0], p[1], q.g + 2.2, 0, 0, -1, 2.15);
        yield;
        if (!o || o.n[2] < 0.7) continue;
        zm = Math.max(zm, o.z);
        L.push({ x: o.x, y: o.y, z: o.z, n: o.n, r: 0.004, art: 'traenke', frei: 0 });
      }
      // (what sticks out of the water: its rim, the stone in it)
      const M = L.filter(o => o.z > zm - 0.014);
      return (M.length > 2 ? M : L.filter(o => o.z > zm - 0.03)).slice(0, 8);
    }
    if (q.art === 'tisch') {
      // its top, the plates and cups on it
      for (let i = 0; i < 30 && L.length < 10; i++) {
        const w = h01(i, 3) * 6.283,
          d = 0.32 * Math.sqrt(h01(i, 4)),
          o = S.strahl(q.x + Math.cos(w) * d, q.y + Math.sin(w) * d, q.g + 1.25, 0, 0, -1, 0.85);
        yield;
        if (o && o.n[2] > 0.8) L.push({ x: o.x, y: o.y, z: o.z, n: o.n, r: 0.012, art: 'tisch', frei: 0 });
      }
      return L;
    }
    const top = S.strahl(q.x, q.y, q.g + 3, 0, 0, -1, 2.9),
      h = top ? top.z - q.g : 1,
      hotel = q.art === 'nest';
    for (let i = 0; i < 70 && L.length < (hotel ? 26 : 8); i++) {
      const p = an((h01(i, 7) - 0.5) * (hotel ? 1.7 * q.hx : 0.3), q.hy + 0.5),
        z = q.g + (hotel ? h * (0.4 + 0.44 * h01(i, 8)) : Math.min(0.55, h * 0.45) * (0.8 + 0.3 * h01(i, 8))),
        o = S.strahl(p[0], p[1], z, -n[0], -n[1], 0, 0.52 + 2 * q.hy);
      yield;
      if (o && o.n[0] * n[0] + o.n[1] * n[1] > 0.85)
        L.push({ x: o.x, y: o.y, z: o.z, n, r: 0.004, art: q.art, frei: 0 });
    }
    // (the box and not the post it stands on)
    const vorn = o => o.x * n[0] + o.y * n[1],
      v = Math.max(...L.map(vorn));
    return L.filter(o => vorn(o) > v - 0.05);
  }

  // ---------------- a tree in blossom ----------------
  // (window.BAUMLISTE: { kind, x, y, h, r, phEnd } as planted, garden/trees.js; LAUBJAHR.jetzt().traegt: what each kind wears today)
  const BLUETE = { kirsche: 'kirsche', apple: 'apfel', bushB: 'weissdorn', bushC: 'schlehe', bushD: 'liguster' };
  function baeume(x, y, r) {
    const L = [],
      T = window.BAUMLISTE,
      J = T && window.LAUBJAHR && window.LAUBJAHR.jetzt ? window.LAUBJAHR.jetzt().traegt : null;
    if (!J) return L;
    for (const t of T) {
      if (J[t.kind] !== 'bluete' || (t.phEnd != null && (window.PHASE | 0) >= t.phEnd)) continue;
      if (hyp(t.x - x, t.y - y) > r + t.r) continue;
      const g = grund(t.x, t.y),
        n = t.h > 2.5 ? 42 : 18;
      for (let i = 0; i < n; i++) {
        const [px, py, z, nn] = INSREIN.krone(t, i);
        L.push({ x: px, y: py, z: g + z, n: nn, r: 0.008, art: BLUETE[t.kind] || 'apfel', frei: 0 });
      }
      if (L.length > 160) break;
    }
    return L;
  }

  // ---------------- the foot of a wall ----------------
  function ameisen(H, x, y) {
    let best = null,
      bd = 1e9;
    for (const b of H) {
      const d = hyp(b.x - x, b.y - y);
      if (d < bd && b.hx > 0.9) {
        bd = d;
        best = b;
      }
    }
    if (!best || bd > 14) return null;
    // always the same place at the same house: along the long side that gets the sun, from a crack at the corner to the grass
    const b = best,
      seite = -b.s * 0 + b.c >= 0 ? -1 : 1, // the side towards the south
      von = -b.hx * (0.75 + 0.2 * h01(b.x, 1)),
      weit = Math.min(b.hx * 1.3, 2.6),
      P = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14,
        lx = von + weit * u,
        aus = b.hy + 0.05 + 0.03 * h01(i, b.y) + (u > 0.72 ? (u - 0.72) * 2.4 : 0);
      P.push([b.x + lx * b.c - aus * seite * b.s, b.y + lx * b.s + aus * seite * b.c]);
    }
    return P;
  }
  return {
    wasser,
    punkt,
    halme,
    amWasser,
    spitze,
    dung,
    lampen,
    schnitt,
    rast,
    fenster,
    scheiben,
    wiese,
    gras,
    busch,
    blueten,
    nisthilfen,
    front,
    neben,
    baeume,
    ameisen,
    spitzen,
    buesche,
  };
})();
if (typeof window !== 'undefined') window.INSORTE = INSORTE;
