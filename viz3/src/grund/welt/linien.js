// ===================== planer: the fences and hedges of the packet in the 3D garden (LINIEN) =====================
// Built by grund/bau/ (BAUFEST: posts at real distances, hedges sheared leaf by leaf) along the lines of the packet and on its ground, in the materials of the houses; those
// round about together in a few nets. They are open where a way crosses them and where the visitor comes in; elsewhere a walker stops at them. The leaves follow the day of the
// year as those of the trees do (garden/laub_jahr.js).
// A fence is also one of the garden's list (garden/fences.js FENCES, made from the packet): the plan, the ideas and the photo work with that list – what is moved, drawn or taken
// away there is built again here.
//   LINIEN.dinge     Map(id → group), userData { id, typ }        LINIEN.umgebung   the neighbours'        LINIEN.zaun(f) / .zaunWeg(f)   a fence of the list stands / is gone
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { COL } from '../../core/geo.js';
import { rebuildGrids } from '../../game/walkable.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { FENCES } from '../../garden/fences.js';
import { BAUFEST } from '../bau/bau_fest.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { HAUSREIN } from './haus_rein.js';
export const LINIEN = (() => {
  const P = window.GRUNDSTUECK,
    S = HAEUSER.S,
    tor = window.SITE.ankunft && window.SITE.ankunft.tor,
    eigen = new Map(P.bestand.filter(d => d.typ === 'zaun').map(d => [d.id, d])),
    rest = { ...P, bestand: P.bestand.filter(d => d.typ !== 'zaun') }, // (the fences follow from the list)
    B = BAUFEST.baue(rest, { THREE, S, hoehe: GELAENDE.hoehe, nur: ['zaun', 'hecke'], oeffnungen: tor ? [[...tor, 1.2]] : [] }), // prettier-ignore
    boden = q => GELAENDE.hoehe(q[0], q[1]);
  scene.add(B.gruppe);
  S.fertig().then(() => markDirty(true));
  // what stops a walker: the pieces that stand
  const halt = (d, dick, was) => B.stuecke(d).flatMap(L => HAUSREIN.mauer(L, dick, boden, d.hoehe || 1.2, was));
  for (const d of [...rest.bestand, ...((P.umgebung && P.umgebung.linien) || [])])
    if (d.typ === 'hecke') COL.push(...halt(d, (d.breite || 0.8) * 0.7, 'hecke'));
    else if (d.typ === 'zaun') COL.push(...halt(d, 0.12, 'fence'));
  // a fence of the list: what the packet says about it, along the line it has now; turned from wire into wood (or drawn by hand) it is a plain one of that kind
  const holz = d => /latte|holz|bretter|staket|jaeger/i.test(d.art || ''),
    staebe = new Map(); // id → its colliders
  function zaun(f) {
    const d0 = eigen.get(f.id),
      d = { ...d0, id: f.id, typ: 'zaun', linie: f.pts, tor: f.gate ?? undefined };
    if (!d0 || holz(d0) !== (f.kind === 'wood')) d.art = f.kind === 'wood' ? 'latten' : 'maschendraht';
    zaunWeg(f);
    B.neu(f.id, d);
    const L = halt(d, 0.12, 'fence');
    staebe.set(f.id, L);
    COL.push(...L);
    rebuildGrids();
    markDirty(true);
  }
  function zaunWeg(f) {
    B.neu(f.id, null);
    for (const c of staebe.get(f.id) || []) c[5] = c[4] - 1; // (the list of colliders keeps its places)
    staebe.delete(f.id);
  }
  for (const f of FENCES) zaun(f);
  rebuildGrids();
  const jahr = tag => {
    if (tag) S.zeit({ tag });
    return !!tag; // (something looks different now)
  };
  jahr(LAUBJAHR.tag());
  LAUBJAHR.folge(jahr);
  return { dinge: B.dinge, umgebung: B.umgebung, zaun, zaunWeg };
})();
window.LINIEN = LINIEN;
