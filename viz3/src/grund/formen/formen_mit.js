// ===================== planer: what stood on the ground goes along when it is shaped (FORMENMIT) =====================
// formen_boden.js says where the ground changed. Planned things follow by themselves (gbau/gb_3d.js); here the rest: the trees and shrubs of the packet, its fences, hedges
// and walls, the plinth of a house beside which is dug, the plants of the plan, the blades of the lawn, the leaves under the trees.
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { COL } from '../../core/geo.js';
import { KERN } from '../../core/kern.js';
import { FENCES } from '../../garden/fences.js';
import { rebuildGrids } from '../../game/walkable.js';
import { HAEUSER } from '../welt/haeuser.js';
import { LINIEN } from '../welt/linien.js';
import { FORMEN } from './formen_boden.js';
import { FORMENREIN } from './formen_rein.js';
export const FORMENMIT = (() => {
  const P = window.GRUNDSTUECK,
    NAH = 0.6, // so near to a change a thing is looked after as well
    LINIE = new Set(['mauer', 'hecke', 'fence']);
  const drin = (K, x, y, r = NAH) => K.some(k => x > k[0] - r && x < k[1] + r && y > k[2] - r && y < k[3] + r),
    trifft = (L, K) => {
      let k = [1e9, -1e9, 1e9, -1e9];
      for (const [x, y] of L) k = [Math.min(k[0], x), Math.max(k[1], x), Math.min(k[2], y), Math.max(k[3], y)];
      return K.some(b => k[0] < b[1] + NAH && k[1] > b[0] - NAH && k[2] < b[3] + NAH && k[3] > b[2] - NAH);
    };
  // what stops a walker along a line: each piece reaches from the lower of its two ends to its height over the higher one (grund/welt/haus_rein.js mauer);
  // where somebody digs before a wall its crown stays where it was (grund/bau/bau_linie.js mauer)
  function halt(K, vor) {
    for (const c of COL) {
      const d = c[9];
      if (!d || !LINIE.has(c[6]) || c[5] <= c[4]) continue;
      const E = [c[0], c[1]].map(u => [d.cx + d.c * u, d.cy + d.s * u]);
      if (!E.some(q => drin(K, q[0], q[1]))) continue;
      const z0 = E.map(q => vor(q[0], q[1])),
        z1 = E.map(q => FORMEN.hoehe(q[0], q[1])),
        g = E.map(q => (c[6] === 'mauer' ? FORMEN.grund(q[0], q[1]) : -1e9)),
        oben = Z => Math.max(...Z.map((z, i) => Math.max(z, g[i])));
      c[4] += Math.min(...z1) - Math.min(...z0);
      c[5] += oben(z1) - oben(z0);
    }
  }
  // the plinth of a house where the ground beside it lies lower than the land it was built on
  let SOCKEL = null,
    PUTZ = null;
  function sockel() {
    if (SOCKEL) {
      SOCKEL.removeFromParent();
      SOCKEL.geometry.dispose();
      SOCKEL = null;
    }
    if (!FORMEN.K) return;
    const pos = [],
      nor = [],
      uv = [],
      KA = FORMEN.K.werke.map(W => W.kasten);
    for (const F of FORMEN.haeuser().filter(F => trifft(F, KA))) {
      const Q = FORMENREIN.dicht(F, 0.25),
        R = FORMENREIN.rand(F);
      Q.forEach((a, i) => {
        const b = Q[(i + 1) % Q.length],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
        if (R.an((a[0] + b[0]) / 2 + n[0] * 0.05, (a[1] + b[1]) / 2 + n[1] * 0.05) > 0) n = [-n[0], -n[1]];
        // from the land under the wall down to the ground beside it
        const [oa, ob] = [a, b].map(q => FORMEN.grund(q[0], q[1]) + 0.03),
          [ua, ub] = [a, b].map(q => FORMEN.hoehe(q[0] + n[0] * 0.08, q[1] + n[1] * 0.08) - 0.05);
        if (oa - ua < 0.1 && ob - ub < 0.1) return;
        const p = [a, b, b, a].map((q, k) => [
            q[0] + n[0] * 0.015,
            q[1] + n[1] * 0.015,
            [Math.min(oa, ua), Math.min(ob, ub), ob, oa][k],
          ]),
          vorn = (p[1][0] - p[0][0]) * -n[1] + (p[1][1] - p[0][1]) * n[0] > 0;
        for (const k of vorn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
          pos.push(p[k][0], p[k][2], -p[k][1]);
          nor.push(n[0], 0, -n[1]);
          uv.push((i + (k === 1 || k === 2 ? 1 : 0)) * 0.25, p[k][2]);
        }
      });
    }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    PUTZ = PUTZ || new THREE.MeshStandardMaterial({ color: 0xa29d94, roughness: 0.95 }); // (plain, like the foot of the houses)
    SOCKEL = new THREE.Mesh(g, PUTZ);
    SOCKEL.name = 'gelaende-sockel';
    SOCKEL.receiveShadow = true;
    SOCKEL.userData.noMerge = true;
    scene.add(SOCKEL);
  }
  // what is laid on the land once and in one piece – the wet patch of a drip hose, a barrow on its wheels – is built anew: this happens at the start of gbau/gb_3d.js sync,
  // and a thing without its key is taken down and set up again there
  function geraete(K) {
    for (const M of [window.ROBWASSERLEBEN, window.ROBKARRELEBEN])
      for (const id of M ? M.DA.keys() : []) {
        const L = window.GB3D.LIVE.get(id);
        if (!L || !L.key || !drin(K, L.it.x, L.it.y, 1.6)) continue;
        if (!L.own) window.GB3D.release(L.key);
        L.key = '';
      }
  }
  function folge({ kasten, vor }) {
    for (const d of P.bestand) {
      if (d.typ === 'mauer' && trifft(d.linie, kasten)) HAEUSER.neu(d.id, d);
      else if (d.typ === 'hecke' && trifft(d.linie, kasten)) LINIEN.neu(d.id, d);
    }
    for (const f of FENCES) if (trifft(f.pts, kasten)) LINIEN.zaun(f, true);
    halt(kasten, vor);
    sockel();
    if (window.GBBEST && window.GBBEST.nachForm) window.GBBEST.nachForm(kasten);
    if (window.GBSTRAUCH && window.GBSTRAUCH.nachForm) window.GBSTRAUCH.nachForm(kasten);
    if (window.BAUMBODEN && window.BAUMBODEN.neu) window.BAUMBODEN.neu();
    // the plants of the plan are set again where the ground is now, and the shade at the foot of houses and trees is laid again
    if (window.GPLAN && window.GPLAN.plannedGet().length) window.GPLAN.view3d();
    if (window.GBECHT) {
      window.GBECHT.heute();
      window.GBECHT.pflanzen();
    }
    geraete(kasten);
    // the blades remember the heights of their corners
    const H = window.BWHALM;
    if (H && H.z && H.z.clear) {
      H.z.clear();
      if (H.update) H.update(true);
    }
    if (window.SITE_STRAEUCHER) window.SITE_STRAEUCHER.v++;
    rebuildGrids();
    markDirty(true);
  }
  KERN.on('boden:geformt', folge);
  return {
    folge,
    get sockel() {
      return SOCKEL;
    },
  };
})();
window.FORMENMIT = FORMENMIT;
