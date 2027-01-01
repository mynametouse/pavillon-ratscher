// ===================== planer: the houses and walls of the packet in the 3D garden (HAEUSER) =====================
// Built by grund/bau/ (BAUFEST: roofs, walls, windows, doors): each house of the property as a group of its own, those round about together in a few nets. The lamps behind
// their windows come on with the lights of the evening (time/abend.js); a walker stops at every wall.
// Each house of the property is a thing of today (garden/heute_reg.js, 'h:' + its id): gbau/gb_bestand.js moves, turns or takes it away in a draft, or puts it right.
//   HAEUSER.dinge     Map(id → group), userData { id, typ, fuss, tueren: [{ x, y, z, az, breite, art }] }        HAEUSER.umgebung   the neighbours'
//   HAEUSER.neu(id, thing | null)   one thing again after a change        HAEUSER.mitTueren()   the packet with the doors the houses have
//   HAEUSER.tore()   the open gates in its walls (linien.js: those in hedges and fences as well)
//   HAEUSER.anders(id)   a house of the property built again in the look that holds now (haus_look.js), where it stands; then KERN 'haus:anders'
import * as THREE from 'three';
import { BASE, scene } from '../../core/head.js';
import { markDirty, patchSV, texUse } from '../../core/assets.js';
import { BUILD, COL } from '../../core/geo.js';
import { KERN } from '../../core/kern.js';
import { rebuildGrids } from '../../game/walkable.js';
import { heuteAn, heuteAus } from '../../garden/heute_reg.js';
import { ABEND } from '../../time/abend.js';
import { BAUFEST } from '../bau/bau_fest.js';
import { FOTO } from '../tempo/foto.js';
import { DURCHGANG } from './durchgang.js';
import { GELAENDE } from './gelaende.js';
import { HAUSLOOK } from './haus_look.js';
import { HAUSREIN } from './haus_rein.js';
export const HAEUSER = (() => {
  const P = window.GRUNDSTUECK,
    S = BAUFEST.stoffe({
      THREE,
      basis: BASE,
      nachher: m => patchSV(FOTO.auch(THREE, m)),
      aussen: (file, o, k, dreh) => {
        const { t } = texUse(file, !!o.farbe, [1 / k[0], 1 / k[1]], dreh, true);
        t.anisotropy = 4;
        return t;
      },
    }),
    tor = window.SITE.ankunft && window.SITE.ankunft.tor,
    B = BAUFEST.baue({ ...P, bestand: P.bestand.map(HAUSLOOK.von) }, { THREE, S, hoehe: GELAENDE.hoehe, vorher: (x, y) => (GELAENDE.grund || GELAENDE.hoehe)(x, y), nur: ['haus', 'mauer'], oeffnungen: tor ? [[...tor, 1.2]] : [], wege: DURCHGANG.wege, beete: DURCHGANG.beete }), // prettier-ignore
    boden = q => GELAENDE.hoehe(q[0], q[1]);
  scene.add(B.gruppe);
  S.fertig().then(() => markDirty(true));
  // the walls one cannot walk through
  const waende = d => {
    const Z = d.grundriss.map(boden);
    COL.push(...HAUSREIN.waende(d.grundriss, Math.min(...Z) - 0.5, Math.max(...Z) + (d.traufe || 3)));
  };
  for (const d of P.bestand) if (d.typ === 'haus') heute(d);
  for (const d of (P.umgebung && P.umgebung.haeuser) || []) waende(d);
  function heute(d) {
    const G = B.dinge.get(d.id),
      r = HAUSREIN.umfasst(d.grundriss),
      { name } = window.SITE.haeuser.find(h => h.key === d.id) || { name: 'Haus' };
    if (!G) return waende(d);
    heuteAn(d.id, name, { art: 'haus', az: r.az, c: r.c });
    scene.add(G);
    waende(d);
    const H = heuteAus();
    if (!H) return;
    H.r0 = r; // (its walls, not its eaves)
    // where it stands now, for the adviser's picture of the site (gplan/gplan.js site()) – not enumerable: nobody takes it for a building of the other garden
    const R = H.root,
      V = new THREE.Vector3();
    Object.defineProperty(BUILD, d.id, {
      value: {
        root: R, // (its walls and roofs: where a solar panel leans or lies, vs/vs_strom_orte.js)
        get dx() {
          return R.position.x;
        },
        get dy() {
          return R.position.z;
        },
        get da() {
          return R.quaternion.y;
        },
        get weg() {
          return !R.visible;
        },
        tf(x, y) {
          V.set(x, 0, -y).applyMatrix4(R.matrixWorld);
          return [V.x, -V.z];
        },
      },
    });
  }
  // a wall stops a walker where it stands, and so does the leaf of a gate in it; where a new way goes through it is built again, with an opening
  const mauern = P.bestand.filter(d => d.typ === 'mauer');
  for (const d of mauern) {
    let da = null;
    const halt = () => (da = HAUSREIN.tausche(COL, da, [...B.stuecke(d).flatMap(L => HAUSREIN.mauer(L, d.breite || 0.3, boden, d.hoehe || 1)), ...HAUSREIN.fluegel(B.tore(d), boden)])); // prettier-ignore
    halt();
    DURCHGANG.dazu(d, () => {
      B.neu(d.id, d);
      halt();
      rebuildGrids();
      markDirty(true);
    }, () => JSON.stringify(B.tore(d).map(g => g.fluegel.map(f => f.bis)))); // prettier-ignore
  }
  // (in front of a garage's gate hedge, fence and wall are open: linien.js builds its own after this)
  DURCHGANG.tore(P.bestand.flatMap(d => ((G => (G && G.userData.tueren) || [])(d.typ === 'haus' && B.dinge.get(d.id))).filter(t => t.art === 'tor')), P.grenze); // prettier-ignore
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
  // (what a draft did to it is its parent's: moved, turned, taken away – garden/heute_reg.js)
  function anders(id) {
    const d = P.bestand.find(q => q.id === id && q.typ === 'haus'),
      alt = d && B.dinge.get(id),
      wo = alt && alt.parent;
    if (!wo) return false;
    const G = B.neu(id, HAUSLOOK.von(d));
    alt.removeFromParent();
    if (G) wo.add(G);
    markDirty(true);
    S.fertig().then(() => markDirty(true)); // (a material nobody had yet)
    KERN.emit('haus:anders', { id });
    return !!G;
  }
  // the packet with the doors the houses were built with – those it names, on their wall and with the place where their steps end, and the guessed ones: gardens are planned from
  // them (grund_ideen.js) – first the one to the terrace
  const mitTueren = () => ({
    ...P,
    bestand: P.bestand.map(d => {
      const G = d.typ === 'haus' && B.dinge.get(d.id),
        T = (G && G.userData.tueren) || [];
      return T.length ? { ...d, tueren: [...T].sort((a, b) => (b.art === 'terrasse') - (a.art === 'terrasse')) } : d;
    }),
    // (… and those of the houses round it: whoever plans nothing but a front garden has the house itself among them)
    umgebung: { ...P.umgebung, tueren: (B.umgebung && B.umgebung.userData.tueren) || [] },
  });
  return { S, dinge: B.dinge, umgebung: B.umgebung, neu: B.neu, anders, mitTueren, tore: () => mauern.flatMap(B.tore) };
})();
window.HAEUSER = HAEUSER;
