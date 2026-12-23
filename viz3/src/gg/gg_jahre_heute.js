// ===================== natur-jahre 4: what stands in the garden today grows older with „Jahre“ (GGJAHREHEUTE) =====================
// The trees of today (garden/trees.js BAUMREG) and the bushes along the border: their instances get larger about their foot – matrices only, once a
// month of the time shown. With little time the bushes are not cut and the lawn is not mown: it becomes a meadow, after four years a wild margin
// (window.SITE_KLASSE, the vegetation template draws it). Everything is put back when „Jahre“ closes. gg/gg_jahre.js calls it.
//   GGJAHREHEUTE.nimm()          remember what stands · .zeige(t, stufe) as it is after t years · .gib() as before
//   GGJAHREHEUTE.zahlen()        { gras, obst, hecke, laub } what of it wants care (gplan/gp_jahre.js pflegeHeute)
import * as THREE from 'three';
import { KERN } from '../core/kern.js';
import { TREEG, TREES } from '../garden/trees.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPJAHRE as J } from '../gplan/gp_jahre.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GB3D } from '../gbau/gb_3d.js';
export const GGJAHREHEUTE = (() => {
  const L = [], // { im, i, base, last, art, h, z0 }
    M = new THREE.Matrix4(),
    NETZE = new Set();
  let was = '';
  const lies = (im, i) => {
    im.getMatrixAt(i, M);
    return Float32Array.from(M.elements);
  };
  const gleich = (a, b) => {
    for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-6) return false;
    return true;
  };
  // meshes that draw the same matrices (the crown, the further levels) are cut off by a sphere of their own: room for ten years of growth
  function kugeln(weit) {
    for (const im of NETZE)
      for (const m of im.parent ? im.parent.children : [im])
        if (m.isInstancedMesh && m.instanceMatrix === im.instanceMatrix) {
          m.computeBoundingSphere();
          if (weit) m.boundingSphere.radius += 6;
          if (m.boundingBox) m.computeBoundingBox();
        }
  }
  function nimm() {
    if (L.length) gib();
    const reg = window.BAUMREG || new Map(),
      schon = new Map();
    const dazu = (im, i, art, h) => {
      const b = lies(im, i);
      // felled in the draft: nothing to grow
      if (!b[0] && !b[5] && !b[10]) return;
      NETZE.add(im);
      L.push({ im, i, base: b, last: null, art, h, z0: KERN.ground(b[12], -b[14]) });
    };
    for (const [idx, R] of reg) {
      const t = window.GBBEST && GBBEST.baum(idx),
        s = window.SITE && window.SITE.trees[idx],
        art = (s && s[4]) || 'tree';
      for (const [im, i] of R.inst) {
        if (!schon.has(im)) schon.set(im, new Set());
        schon.get(im).add(i);
        dazu(im, i, art, (t && t.h) || (s && s[3]) || 8);
      }
    }
    // the bushes along the border: the kit's two bush kinds, their bark meshes (crown and levels share the matrices), but the registered trees
    for (const k of ['bushA', 'bushB']) {
      const K = TREES[k];
      if (!K) continue;
      TREEG.traverse(o => {
        if (!o.isInstancedMesh || o.material !== K.bark || (NETZE.has(o) && !schon.has(o))) return;
        if ([...NETZE].some(q => q !== o && q.instanceMatrix === o.instanceMatrix)) return;
        for (let i = 0; i < o.count; i++)
          if (!(schon.get(o) && schon.get(o).has(i))) {
            o.getMatrixAt(i, M);
            const h = Math.hypot(M.elements[4], M.elements[5], M.elements[6]) * (K.H || 3);
            dazu(o, i, 'hecke', Math.max(1, h));
          }
      });
    }
    if (L.length) kugeln(true);
    was = '';
  }
  function zeige(t, stufe) {
    const key = Math.round(t * 12) + stufe;
    if (key === was) return false;
    was = key;
    const fak = new Map();
    for (const e of L) {
      // somebody else moved, felled or enlarged it meanwhile (gbau/gb_bestand.js): that is what stands now
      const nun = lies(e.im, e.i);
      if (!gleich(nun, e.last || e.base)) e.base = nun;
      const k = e.art + '|' + e.h.toFixed(1);
      if (!fak.has(k)) fak.set(k, J.baumHeute(e.art, e.h, t, stufe));
      const f = fak.get(k),
        m = Float32Array.from(e.base);
      for (const j of [0, 4, 8]) {
        m[j] *= f.b;
        m[j + 1] *= f.h;
        m[j + 2] *= f.b;
      }
      m[13] = e.z0 + (m[13] - e.z0) * f.h;
      e.last = m;
      e.im.setMatrixAt(e.i, M.fromArray(m));
    }
    for (const im of NETZE) im.instanceMatrix.needsUpdate = true;
    gras(stufe === 'wenig' ? (t > 4 ? 7 : t > 0.7 ? 4 : 0) : 0);
    return true;
  }
  // the lawn of today: 0 as it is, 4 a hay meadow, 7 a wild margin – only where grass is mown today
  let grasNun = 0;
  function gras(k) {
    if (k === grasNun) return;
    grasNun = k;
    const KL = (window.SITE_KLASSE = window.SITE_KLASSE || []),
      i = KL.findIndex(q => q.id === 'jahre:heute');
    if (i >= 0) KL.splice(i, 1);
    const S = GPLAN.site && GPLAN.site();
    if (k && S && S.boundary && S.boundary.length > 2) {
      const [x0, x1, y0, y1] = GBFORM.kasten(S.boundary),
        c = [(x0 + x1) / 2, (y0 + y1) / 2];
      KL.unshift({
        id: 'jahre:heute',
        rang: -1,
        nur: [1, 18],
        k,
        x0,
        x1,
        y0,
        y1,
        r: { c, az: 90, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, P: S.boundary },
      });
    }
    if (window.GRASS && GRASS.onFoot) GRASS.onFoot();
  }
  function gib() {
    for (const e of L) {
      const nun = lies(e.im, e.i);
      if (e.last && gleich(nun, e.last)) e.im.setMatrixAt(e.i, M.fromArray(e.base));
    }
    for (const im of NETZE) im.instanceMatrix.needsUpdate = true;
    kugeln(false);
    L.length = 0;
    NETZE.clear();
    gras(0);
    was = '';
  }
  function zahlen() {
    const S = GPLAN.site && GPLAN.site();
    if (!S || !S.boundary) return { gras: 0, obst: 0, hecke: 0, laub: 0 };
    const B = S.boundary;
    let g = Math.abs(GBFORM.inhalt(B));
    for (const b of S.buildings) if (GBFORM.drin(B, ...GBFORM.mitte(b.foot))) g -= Math.abs(GBFORM.inhalt(b.foot));
    // what is planned takes its share of it
    for (const Q of GB3D.LIVE.values()) {
      const f = J.flaeche(Q.it);
      g -= f ? f.m2 : 4 * (Q.B.foot.hx || 0) * (Q.B.foot.hy || 0);
    }
    let obst = 0,
      laub = 0;
    for (const [idx] of window.BAUMREG || []) {
      const t = window.GBBEST && GBBEST.baum(idx),
        s = window.SITE.trees[idx];
      if (!t || t.weg || t.fehlt || !GBFORM.drin(B, t.x, t.y)) continue;
      if (s && ['apple', 'cherry', 'birne', 'pflaume'].includes(s[4])) obst++; // (v27-arten: the last two)
      laub += Math.PI * t.r * t.r;
    }
    return { gras: Math.max(0, g), obst, hecke: hecken(B), laub };
  }
  // metres of bushes along the border: one about every 1.7 m
  function hecken(B) {
    let n = 0;
    for (const k of ['bushA', 'bushB'])
      for (const a of (TREES[k] && TREES[k].items) || [])
        if (a[5] == null && a[2] > 2.5 && GBFORM.drin(B, a[0], a[1])) n++;
    return n * 1.7;
  }
  return {
    nimm,
    zeige,
    gib,
    zahlen,
    get n() {
      return L.length;
    },
    get gras() {
      return grasNun;
    },
  };
})();
window.GGJAHREHEUTE = GGJAHREHEUTE;
