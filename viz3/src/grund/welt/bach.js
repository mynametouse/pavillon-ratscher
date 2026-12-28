// ===================== planer: brooks, ditches and ponds of the packet in the 3D garden (BACH) =====================
// The land has their beds (GELAENDE, cut by grund/bau/bau_bett.js); here comes what lies and stands in them, built by grund/bau/ (BAUBODEN): the water, stones, sedge on the
// banks, the mouths of the pipe where a way crosses. One steps down into it as into any hollow.
//   BACH.dinge   Map(id → group), userData { id, typ }        BACH.umgebung   the waters round about
import * as THREE from 'three';
import { BASE, cam, QS, scene } from '../../core/head.js';
import { markDirty, patchSV } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { BAUBETT } from '../bau/bau_bett.js';
import { BAUBODEN } from '../bau/bau_boden.js';
import { BAUSCHICHT } from '../bau/bau_schicht.js';
import { GELAENDE } from './gelaende.js';
export const BACH = (() => {
  const P = window.GRUNDSTUECK;
  // (no water in the packet: nothing to lay into the land)
  if (!GELAENDE.roh || !BAUBETT.da(P)) return { dinge: new Map(), umgebung: null };
  const BAU = BAUSCHICHT.neu({ boden: BAUBODEN }),
    S = BAU.stoffe({ THREE, basis: BASE, nachher: m => patchSV(m) }),
    B = BAU.baue(P, { THREE, S, hoehe: GELAENDE.roh, nur: ['wasser'], bett: 'fremd' }),
    K = new THREE.Box3().setFromObject(B.gruppe);
  scene.add(B.gruppe);
  // (where the packet ends the waters go on in the far land, grund/ferne/: no edge across a lake)
  const weit = (P.umgebung && P.umgebung.radius) || 195;
  if (!QS.has('noferne') && weit > 140) S.zeit({ aus: [125, weit - 3] });
  S.fertig().then(() => markDirty(true));
  // the sedge follows the year; the water runs while somebody is near enough to see its ripples
  const jahr = tag => {
    if (tag) S.zeit({ tag });
    return !!tag;
  };
  jahr(LAUBJAHR.tag());
  LAUBJAHR.folge(jahr);
  let uhr = 0;
  KERN.tick(dt => {
    uhr = (uhr + Math.min(dt, 0.1)) % 3600;
    if (K.distanceToPoint(cam.position) < 60) S.zeit({ uhr });
  }, 'grund/bach');
  return { dinge: B.dinge, umgebung: B.umgebung };
})();
window.BACH = BACH;
