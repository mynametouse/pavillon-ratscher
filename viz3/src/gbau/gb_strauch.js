// ===================== natur-sinn: today's shrubs make room for what is planned (GBSTRAUCH) =====================
// The hedge along the fences and the bushes on the brook's banks (garden/trees.js STRAUCHREG) stand where a shed, a sauna, a seat is wanted. gb_3d.js says here
// whenever a planned thing comes, moves, goes or is hidden („Vorher“) – at the same place where it takes the lawn away. A shrub that is in its way is not drawn
// and not solid as long as the thing stands there; nothing of it is saved. Cost: a few matrices once, no work per frame, no draw call more.
//   GBSTRAUCH.setze(id, typ, P, o)    the thing id with its outline P in site metres (null: gone)
//   GBSTRAUCH.erde(id, P)             V48: the ground inside P is laid or built over (null: open again): the holes and heaps of today there are filled
//   GBSTRAUCH.weg(id)                 the shrubs that went for it [{ x, y, r, kind }]
//   GBSTRAUCH.versetzt(s)             v27-ferne: the shrub s was put right (gbau/gb_fernbaum.js wrote its matrices, x, y, r): is it in the way there?
//   GBSTRAUCH.wie(s)                  its matrices while it is out of the picture (null: it is in it)
import * as THREE from 'three';
import { markDirty } from '../core/assets.js';
import { COL } from '../core/geo.js';
import { KERN } from '../core/kern.js';
import { GRABEN } from '../garden/heute_reg.js'; // V48
import { STRAUCHREG } from '../garden/trees.js';
import { GBKAT } from './gb_katalog.js';
import { GBSTRAUCHREIN as R } from './gb_strauch_rein.js';
export const GBSTRAUCH = (() => {
  const DA = new Map(), // the thing's id → the shrubs in its way
    AUS = new Set(), // the shrubs that are out of the picture now
    M0 = new Map(), // a shrub → its matrices as planted
    WO = new Map(), // v27-ferne: the thing's id → { a, P } what it asks of the shrubs, for one that is put elsewhere later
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
  // V48: … and the earth somebody dug there: two planting holes and the heap beside them stood out of a boules court, a terrace, a floor
  const ERDE = new Map(), // the thing's id → the nets under it
    V = new THREE.Vector3();
  function erde(id, P) {
    const L = P ? GRABEN.L.filter(q => (q.m.getWorldPosition(V), R.abstand([V.x, -V.z], P) < q.r * 0.7)) : [];
    if (!L.length && !ERDE.has(id)) return;
    if (L.length) ERDE.set(id, L);
    else ERDE.delete(id);
    const zu = new Set([...ERDE.values()].flat());
    for (const q of GRABEN.L) q.m.scale.setScalar(zu.has(q) ? 1e-4 : 1);
    markDirty(true);
  }
  function setze(id, typ, P, o) {
    const a = P ? R.art(typ, GBKAT.typ(typ), o) : null,
      L = a ? STRAUCHREG.filter(s => !s.fehlt && R.weicht(a, P, s)) : [];
    if (a) WO.set(id, { a, P });
    else WO.delete(id);
    if (!L.length && !DA.has(id)) return;
    if (L.length) DA.set(id, L);
    else DA.delete(id);
    ordne();
    // (V64: the adviser tells of them. A whole garden is laid bit by bit, he had looked before the first thing stood – three of his hints came only when the page was opened again)
    KERN.emit('gbau:strauch', { id });
  }
  function versetzt(s) {
    M0.delete(s);
    AUS.delete(s);
    s.phase = undefined;
    for (const [id, { a, P }] of WO) {
      const L = (DA.get(id) || []).filter(q => q !== s);
      if (!s.fehlt && R.weicht(a, P, s)) L.push(s);
      if (L.length) DA.set(id, L);
      else DA.delete(id);
    }
    ordne();
  }
  function ordne() {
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
  return { setze, erde, weg: id => DA.get(id) || [], AUS, versetzt, wie: s => (AUS.has(s) ? M0.get(s) || null : null) };
})();
window.GBSTRAUCH = GBSTRAUCH;
