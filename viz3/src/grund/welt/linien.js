// ===================== planer: the fences and hedges of the packet in the 3D garden (LINIEN) =====================
// Built by grund/bau/ (BAUFEST: posts at real distances, hedges sheared leaf by leaf) along the lines of the packet and on its ground, in the materials of the houses; those
// round about together in a few nets. They are open where a way crosses them and where the visitor comes in; elsewhere a walker stops at them. The leaves follow the day of the
// year as those of the trees do (garden/laub_jahr.js).
//   LINIEN.dinge     Map(id → group), userData { id, typ }        LINIEN.umgebung   the neighbours'        LINIEN.neu(id, thing | null)   one thing again after a change
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { COL } from '../../core/geo.js';
import { rebuildGrids } from '../../game/walkable.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { BAUFEST } from '../bau/bau_fest.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { HAUSREIN } from './haus_rein.js';
export const LINIEN = (() => {
  const P = window.GRUNDSTUECK,
    S = HAEUSER.S,
    tor = window.SITE.ankunft && window.SITE.ankunft.tor,
    B = BAUFEST.baue(P, { THREE, S, hoehe: GELAENDE.hoehe, nur: ['zaun', 'hecke'], oeffnungen: tor ? [[...tor, 1.2]] : [] }); // prettier-ignore
  scene.add(B.gruppe);
  S.fertig().then(() => markDirty(true));
  for (const d of [...P.bestand, ...((P.umgebung && P.umgebung.linien) || [])]) {
    const dick = d.typ === 'zaun' ? 0.12 : d.typ === 'hecke' ? (d.breite || 0.8) * 0.7 : 0;
    if (dick)
      for (const L of B.stuecke(d))
        COL.push(...HAUSREIN.mauer(L, dick, q => GELAENDE.hoehe(q[0], q[1]), d.hoehe || 1.2));
  }
  rebuildGrids();
  const jahr = tag => {
    if (tag) S.zeit({ tag });
    return !!tag; // (something looks different now)
  };
  jahr(LAUBJAHR.tag());
  LAUBJAHR.folge(jahr);
  return { dinge: B.dinge, umgebung: B.umgebung, neu: B.neu };
})();
window.LINIEN = LINIEN;
