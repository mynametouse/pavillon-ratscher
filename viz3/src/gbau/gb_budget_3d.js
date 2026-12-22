// ===================== natur-budget 3: the materials and the door furniture of better buildings (GBB3D) =====================
// Called by gbau/gb_3d.js: GBB3D.mat(key, o, F, MC) gives the materials that depend on what was bought – the cladding by its wood (rough spruce, planed
// larch), shutters in a colour that suits the walls, copper – or null: then the material is the usual one. All of them are the garden's own kinds (boards
// from the photo of painted wood, plain colours): no new shader program. GBB3D.tuer(leaf, d, h, o, mat) puts strap hinges, a ring handle and glazing bars
// on a door leaf – they turn with it.
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { plain } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { boardMat } from '../garden/site_base.js';
import { GBBDAT } from './gb_budget_daten.js';
export const GBB3D = (() => {
  // the shutters' colour by the walls': what one sees on old houses
  const LADEN = {
    natur: 0x4a6650,
    honig: 0x3f5f47,
    grau: 0x49687a,
    schwarz: 0xb98a52,
    rot: 0x2f4c3a,
    ocker: 0x6b3a2a,
    gruen: 0xe9e4d4,
    blau: 0xf0ece0,
    weiss: 0x4d6f5e,
  };
  function mat(key, o, F, MC) {
    if ((key === 'fassV' || key === 'fassH') && o && o.qHolz) {
      const k = key + ':' + F.id + ':' + o.qHolz;
      if (!MC[k]) {
        const q = GBBDAT.brett(F, o.qHolz);
        MC[k] = boardMat(q.hex, 0.14, key === 'fassV', { wear: q.wear, rough: q.rauh });
      }
      return MC[k];
    }
    if (key === 'laden') {
      const k = 'laden:' + F.id;
      return MC[k] || (MC[k] = plain({ color: LADEN[F.id] ?? 0x4a6650, roughness: 0.72 }));
    }
    if (key === 'kupfer')
      return (
        MC.kupfer || (MC.kupfer = plain({ color: 0xa8623c, metalness: 0.7, roughness: 0.38, side: THREE.DoubleSide }))
      );
    return null;
  }
  // a leaf's frame (core/geo.js): x from the hinge to the latch, y up, z across; its outer face looks to −z when d.sign > 0
  function tuer(leaf, d, h, o, mat) {
    const aus = d.sign > 0 ? -1 : 1,
      w = d.w,
      eisen = [],
      holz = [],
      box = (L, x0, x1, y0, y1, z0, z1, rot) => {
        const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
        if (rot) g.rotateZ(rot);
        g.translate((x0 + x1) / 2, (y0 + y1) / 2, ((z0 + z1) / 2) * aus);
        L.push(g);
      };
    // a door of boards on two ledges with a brace that carries the leaf's weight down to its lower hinge, in the colour of the frames; at eye
    // level a small pane set on its corner
    if (!d.glass) {
      // upright boards whatever the walls have; the lines core/geo.js draws between them are thinner than a pixel from afar (they flicker) and
      // the boards' picture has its own
      for (const c of [...leaf.children])
        if (c.material === MAT.black) {
          leaf.remove(c);
          c.geometry.dispose();
        }
      if (leaf.children[0]) leaf.children[0].material = mat('fassV');
      const x0 = 0.05,
        x1 = w - 0.05,
        yu = 0.26,
        yo = h - 0.26;
      for (const y of [yu, yo]) box(holz, x0, x1, y - 0.05, y + 0.05, 0.03, 0.05);
      const dx = x1 - x0 - 0.06,
        dy = yo - yu - 0.1,
        g = new THREE.BoxGeometry(Math.hypot(dx, dy) - 0.02, 0.085, 0.018);
      g.rotateZ(Math.atan2(dy, dx));
      g.translate(w / 2, (yu + yo) / 2, 0.039 * aus);
      holz.push(g);
      if (w > 0.6)
        for (const [q, t, L] of [
          [0.15, 0.022, holz],
          [0.105, 0.026, eisen],
        ]) {
          const r = new THREE.BoxGeometry(q, q, t);
          r.rotateZ(Math.PI / 4);
          r.translate(w / 2 - 0.13, 1.6, 0.041 * aus);
          L.push(r);
        }
    }
    if (o.qEisen === 'schmied') {
      const l = d.glass ? 0.075 : Math.min(0.62, w * 0.68),
        s = d.glass ? 0.036 : 0.051;
      for (const y of d.glass ? [0.2, h * 0.5, h - 0.2] : [0.26, h - 0.26]) {
        // a strap that narrows towards its tip, with a leaf at the end and three nails
        box(eisen, -0.012, l * 0.5, y - 0.024, y + 0.024, s, s + 0.006);
        if (!d.glass) {
          box(eisen, l * 0.5, l - 0.03, y - 0.017, y + 0.017, s, s + 0.006);
          box(eisen, l - 0.055, l - 0.005, y - 0.025, y + 0.025, s, s + 0.006, Math.PI / 4);
          for (const x of [0.05, l * 0.4, l * 0.75])
            box(eisen, x - 0.007, x + 0.007, y - 0.007, y + 0.007, s, s + 0.013);
        }
        box(eisen, -0.024, 0.004, y - 0.034, y + 0.034, s - 0.004, s + 0.016);
      }
      // lock plate and ring
      const x = w - 0.09;
      box(eisen, x - 0.03, x + 0.03, 0.94, 1.18, s, s + 0.005);
      const ring = new THREE.TorusGeometry(0.036, 0.006, 6, 14);
      ring.translate(x, 1.07, (s + 0.022) * aus);
      eisen.push(ring.toNonIndexed());
    }
    if (o.qSprossen && d.glass) {
      const fw = 0.08,
        n = Math.max(2, Math.round((h - 0.2) / 0.45)),
        y0 = 0.12,
        y1 = h - fw;
      // one bar through the whole pane: two thin ones with a gap between them showed a row of dots
      for (let i = 1; i < n; i++) {
        const y = y0 + ((y1 - y0) * i) / n;
        box(holz, fw, w - fw, y - 0.012, y + 0.012, -0.019, 0.019);
      }
      if (w > 0.6) box(holz, w / 2 - 0.012, w / 2 + 0.012, y0, y1, -0.0185, 0.0185);
    }
    for (const [L, m] of [
      [eisen, MAT.blacksteel],
      [holz, mat('trim')],
    ]) {
      if (!L.length) continue;
      const g = BufferGeometryUtils.mergeGeometries(
        L.map(q => (q.index ? q.toNonIndexed() : q)),
        false
      );
      for (const q of L) q.dispose();
      if (!g) continue;
      const me = new THREE.Mesh(g, m);
      me.castShadow = false;
      me.receiveShadow = true;
      leaf.add(me);
    }
    return leaf;
  }
  return { mat, tuer, LADEN };
})();
