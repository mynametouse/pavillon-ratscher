// ===================== natur-sinn: today's shrubs make room for what is planned (GBSTRAUCH) =====================
// The hedge along the fences and the bushes on the brook's banks (garden/trees.js STRAUCHREG) stand where a shed, a sauna, a seat is wanted. gb_3d.js says here
// whenever a planned thing comes, moves, goes or is hidden („Vorher“) – at the same place where it takes the lawn away. A shrub that is in its way is not drawn
// and not solid as long as the thing stands there; nothing of it is saved. Cost: a few matrices once, no work per frame, no draw call more.
//   GBSTRAUCH.setze(id, typ, P, o)    the thing id with its outline P in site metres (null: gone)
//   GBSTRAUCH.weg(id)                 the shrubs that went for it [{ x, y, r, kind }]
import * as THREE from 'three';
import { markDirty } from '../core/assets.js';
import { COL } from '../core/geo.js';
import { STRAUCHREG } from '../garden/trees.js';
import { GBKAT } from './gb_katalog.js';
import { GBSTRAUCHREIN as R } from './gb_strauch_rein.js';
export const GBSTRAUCH = (() => {
  const DA = new Map(), // the thing's id → the shrubs in its way
    AUS = new Set(), // the shrubs that are out of the picture now
    M0 = new Map(), // a shrub → its matrices as planted
    NULL = new THREE.Matrix4(),
    NIE = 1e9;
  function zeig(s, an) {
    let M = M0.get(s);
    if (!M) M0.set(s, (M = s.inst.map(([im, i]) => (im.getMatrixAt(i, NULL), NULL.clone()))));
    s.inst.forEach(([im, i], k) => {
      NULL.copy(M[k]);
      if (!an) for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) NULL.elements[j] = 0; // (no size, where it stands: the mesh's sphere keeps its place)
      im.setMatrixAt(i, NULL);
      im.instanceMatrix.needsUpdate = true;
    });
    const c = s.col != null ? COL[s.col] : null;
    if (c) {
      if (s.phase === undefined) s.phase = c[7] ?? null;
      c[7] = an ? (s.phase ?? undefined) : NIE;
    }
  }
  function setze(id, typ, P, o) {
    const a = P ? R.art(typ, GBKAT.typ(typ), o) : null,
      L = a ? STRAUCHREG.filter(s => R.weicht(a, P, s)) : [];
    if (!L.length && !DA.has(id)) return;
    if (L.length) DA.set(id, L);
    else DA.delete(id);
    const soll = new Set([...DA.values()].flat());
    let neu = false;
    for (const s of soll)
      if (!AUS.has(s)) {
        AUS.add(s);
        zeig(s, false);
        neu = true;
      }
    for (const s of [...AUS])
      if (!soll.has(s)) {
        AUS.delete(s);
        zeig(s, true);
        neu = true;
      }
    if (neu) markDirty(true);
  }
  return { setze, weg: id => DA.get(id) || [], AUS };
})();
window.GBSTRAUCH = GBSTRAUCH;
