// ===================== v25-blick: a real tree on a planned building (GBKRONE) =====================
// The oak that carries the look of the tree house wore 48 boxes of hedge leaves: one lump dark, the next pale, leaves as large as plates – beside the
// garden's own trees it said „Computer“ at once (Falko's rule: the trees shall look beautiful). Now the tree kit's oak (garden/trees.js: its boughs, its
// leaves, its light in the crown) grows out of the building's trunk. The boxes stay in the list of parts – the booklet draws them, the weights are
// theirs –, in 3D the first of them brings the crown, the others nothing: p.krone = { was, art, c, sx, sy, dreh } or 0 (gb_haus_baum.js).
// The same materials as the garden's trees, drawn as they are (instances of one, with a colour of their own): no shader program more. The leaves follow
// the season with the trees added to the garden (garden/laub_jahr.js; gbau/gb_bestand.js laub).
//   GBKRONE.geo(p)          the geometry of such a part in the building's frame (three: x, up, −y); 'laub' the leaves, 'rinde' boughs and upper trunk
//   GBKRONE.borke(g)        a part of the trunk built by hand made to fit the kit's bark (its colours, the size of its picture)
//   GBKRONE.stoff(m)        the material of 'eichenlaub' and 'eichenrinde'
//   GBKRONE.netz(g, m)      the mesh of either, null: no kit, an ordinary mesh does
import * as THREE from 'three';
import { TREES } from '../garden/trees.js';
import { LAUBJAHR } from '../garden/laub_jahr.js';
import { LAUBREIN } from '../garden/laub_jahr_rein.js';
import { markDirty } from '../core/assets.js';
import { GBKARTEN } from './gb_karten.js';
export const GBKRONE = (() => {
  const ART = 'oakA',
    HELL = 0.96,
    LEBT = new Set(); // the leaves that stand
  const kit = art => TREES[art] || TREES.oakA || null;
  function geo(p) {
    const k = p.krone,
      K = k && kit(k.art);
    if (!K) return GBKARTEN.leer();
    const laub = k.was === 'laub',
      q = laub ? K.lg : K.bg.index ? K.bg.toNonIndexed() : K.bg.clone(),
      n = q.attributes.position.count,
      P = q.attributes.position,
      N = q.attributes.normal,
      a = (k.dreh * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a),
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) {
      const x = P.getX(i),
        z = P.getZ(i);
      pos[i * 3] = k.c[0] + k.sx * (c * x + s * z);
      pos[i * 3 + 1] = k.c[2] + k.sy * P.getY(i);
      pos[i * 3 + 2] = -k.c[1] + k.sx * (c * z - s * x);
      // (squeezed upright: the normals lean the other way)
      const u = N.getX(i),
        w = N.getZ(i),
        v = (N.getY(i) * k.sx) / k.sy,
        l = Math.hypot(u, v, w) || 1;
      nor[i * 3] = (c * u + s * w) / l;
      nor[i * 3 + 1] = v / l;
      nor[i * 3 + 2] = (c * w - s * u) / l;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(q.attributes.uv.array), 2));
    g.setAttribute('color', new THREE.BufferAttribute(Float32Array.from(q.attributes.color.array), 3));
    if (laub && q.index) {
      // the cards in a shuffled order: the season draws the first share of them
      const I = q.index.array.slice(),
        m = Math.floor(I.length / 6);
      let z = 20261223;
      const w = () => (z = (Math.imul(z, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = m - 1; i > 0; i--) {
        const j = Math.floor(w() * (i + 1));
        for (let e = 0; e < 6; e++) [I[i * 6 + e], I[j * 6 + e]] = [I[j * 6 + e], I[i * 6 + e]];
      }
      g.setIndex(new THREE.BufferAttribute(I, 1));
      g.userData.karten = m;
    }
    if (!laub && q !== K.bg) q.dispose();
    return g;
  }
  function borke(g) {
    const n = g.attributes.position.count,
      F = new Float32Array(n * 3).fill(0.92),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5);
    g.setAttribute('color', new THREE.BufferAttribute(F, 3));
    return g;
  }
  const stoff = m => {
    const K = kit(ART);
    return K ? (m === 'eichenlaub' ? K.leaf : K.bark) : null;
  };
  function netz(g, m) {
    const K = kit(ART);
    if (!K) return null;
    const me = new THREE.InstancedMesh(g, stoff(m), 1);
    me.setMatrixAt(0, new THREE.Matrix4());
    me.userData.noMerge = true;
    if (m === 'eichenlaub') {
      me.setColorAt(0, new THREE.Color(HELL, HELL, HELL));
      me.customDepthMaterial = K.depth;
      LEBT.add(me);
      jahr();
      setTimeout(jahr, 0); // (whoever asked for it settles its shadow first)
    }
    return me;
  }
  // how many of the leaves hang, and their colour today
  function jahr() {
    let J = null,
      B = null;
    try {
      J = LAUBJAHR.jetzt();
      B = LAUBJAHR.blatt(ART);
    } catch (e) {}
    // (bare: a share of the cards shows the twigs' picture the kit wears then – without them the boughs ended in spikes)
    const Z = J && !J.aus && J.arten && J.arten[ART],
      zweige = !!(Z && !Z.sichtbar && B && B.reisig),
      f = (B && (zweige ? B.zeigt : B.faktor)) || [1, 1, 1],
      // the material the garden's own oaks wear: it changes its picture with the season, the kit's never does (in January the crown stood there in summer leaves)
      M = kit(ART) && ((LAUBJAHR.stoff && LAUBJAHR.stoff(ART)) || kit(ART).leaf),
      anteil = !Z ? 1 : zweige ? LAUBREIN.KAHLREIS.anteil : Z.sichtbar ? Z.anteil : 0;
    for (const me of LEBT) {
      if (me.parent && !me.parent.parent) {
        LEBT.delete(me); // (its building was taken down)
        continue;
      }
      if (M && me.material !== M) me.material = M;
      me.castShadow = !zweige; // (bare twigs throw none worth drawing, as in the garden)
      const n = me.geometry.userData.karten | 0;
      if (Z && n)
        me.geometry.setDrawRange(0, !anteil ? 0 : anteil >= 1 ? Infinity : Math.max(1, Math.round(n * anteil)) * 6);
      me.instanceColor.setXYZ(0, HELL * f[0], HELL * f[1], HELL * f[2]);
      me.instanceColor.needsUpdate = true;
    }
    if (LEBT.size) markDirty(true);
  }
  if (LAUBJAHR && LAUBJAHR.folge) LAUBJAHR.folge(() => setTimeout(jahr, 0)); // (after the trees of the garden have taken the day)
  return { geo, borke, stoff, netz, jahr };
})();
window.GBKRONE = GBKRONE;
