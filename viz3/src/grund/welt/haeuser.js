// ===================== planer: the houses and walls of the packet in the 3D garden (HAEUSER) =====================
// Built by grund/bau/ (BAUFEST: roofs, walls, windows, doors): each house of the property as a group of its own, those round about together in a few nets. The lamps behind
// their windows come on with the lights of the evening (time/abend.js); a walker stops at every wall.
//   HAEUSER.dinge     Map(id → group), userData { id, typ, fuss, tueren: [{ x, y, z, az, breite, art }] }        HAEUSER.umgebung   the neighbours'
//   HAEUSER.neu(id, thing | null)   one thing again after a change        HAEUSER.mitTueren()   the packet with the doors the houses have
import * as THREE from 'three';
import { BASE, scene } from '../../core/head.js';
import { markDirty, patchSV } from '../../core/assets.js';
import { COL } from '../../core/geo.js';
import { KERN } from '../../core/kern.js';
import { rebuildGrids } from '../../game/walkable.js';
import { ABEND } from '../../time/abend.js';
import { BAUFEST } from '../bau/bau_fest.js';
import { GELAENDE } from './gelaende.js';
import { HAUSREIN } from './haus_rein.js';
export const HAEUSER = (() => {
  const P = window.GRUNDSTUECK,
    S = BAUFEST.stoffe({ THREE, basis: BASE, nachher: m => patchSV(m) }),
    tor = window.SITE.ankunft && window.SITE.ankunft.tor,
    B = BAUFEST.baue(P, { THREE, S, hoehe: GELAENDE.hoehe, nur: ['haus', 'mauer'], oeffnungen: tor ? [[...tor, 1.2]] : [] }), // prettier-ignore
    boden = q => GELAENDE.hoehe(q[0], q[1]);
  scene.add(B.gruppe);
  S.fertig().then(() => markDirty(true));
  // the walls one cannot walk through
  for (const d of [...P.bestand.filter(d => d.typ === 'haus'), ...((P.umgebung && P.umgebung.haeuser) || [])]) {
    const Z = d.grundriss.map(boden);
    COL.push(...HAUSREIN.waende(d.grundriss, Math.min(...Z) - 0.5, Math.max(...Z) + (d.traufe || 3)));
  }
  for (const d of P.bestand)
    if (d.typ === 'mauer')
      for (const L of B.stuecke(d)) COL.push(...HAUSREIN.mauer(L, d.breite || 0.3, boden, d.hoehe || 1));
  rebuildGrids();
  // in the evening the lamps behind the windows
  let alt = -1,
    acc = 9;
  KERN.tick(dt => {
    if ((acc += dt) < 0.2 && !ABEND.laeuft) return;
    acc = 0;
    const n = Math.round(ABEND.haus * 50) / 50;
    if (n === alt) return;
    S.zeit({ nacht: (alt = n) });
    markDirty();
  }, 'grund/haeuser');
  // the packet with the doors the houses were built with, where it does not name any itself: gardens are planned from them (grund_ideen.js) – first the one to the terrace
  const mitTueren = () => ({
    ...P,
    bestand: P.bestand.map(d => {
      const G = d.typ === 'haus' && !d.tueren && B.dinge.get(d.id),
        T = (G && G.userData.tueren) || [];
      return T.length ? { ...d, tueren: [...T].sort((a, b) => (b.art === 'terrasse') - (a.art === 'terrasse')) } : d;
    }),
  });
  return { S, dinge: B.dinge, umgebung: B.umgebung, neu: B.neu, mitTueren };
})();
window.HAEUSER = HAEUSER;
