// ===================== planer: the fences and hedges of the packet in the 3D garden (LINIEN) =====================
// Built by grund/bau/ (BAUFEST: posts at real distances, hedges sheared leaf by leaf) along the lines of the packet and on its ground, in the materials of the houses; those
// round about together in a few nets. They are open where a way crosses them – one of the draft too (durchgang.js) – and where the visitor comes in; elsewhere a walker stops at them. The leaves follow the day of the
// year as those of the trees do (garden/laub_jahr.js).
// A fence is also one of the garden's list (garden/fences.js FENCES, made from the packet): the plan, the ideas and the photo work with that list – what is moved, drawn or taken
// away there is built again here.
// Where one comes in, where a way or a drive leaves the garden, an open gate stands in the gap (grund/bau/bau_linie_tor.js): one for a passage, in the fence rather than in the hedge.
//   LINIEN.dinge     Map(id → group), userData { id, typ }        LINIEN.umgebung   the neighbours'        LINIEN.zaun(f) / .zaunWeg(f)   a fence of the list stands / is gone
//   LINIEN.tore()    the open gates: [{ id, art, p, q: its posts, fluegel: [{ von, bis, … }] … }]
import * as THREE from 'three';
import { scene } from '../../core/head.js';
import { markDirty } from '../../core/assets.js';
import { COL } from '../../core/geo.js';
import { rebuildGrids } from '../../game/walkable.js';
import { LAUBJAHR } from '../../garden/laub_jahr.js';
import { FENCES } from '../../garden/fences.js';
import { BAUFEST } from '../bau/bau_fest.js';
import { DURCHGANG } from './durchgang.js';
import { GELAENDE } from './gelaende.js';
import { HAEUSER } from './haeuser.js';
import { HAUSREIN } from './haus_rein.js';
export const LINIEN = (() => {
  const P = window.GRUNDSTUECK,
    S = HAEUSER.S,
    tor = window.SITE.ankunft && window.SITE.ankunft.tor,
    eigen = new Map(P.bestand.filter(d => d.typ === 'zaun').map(d => [d.id, d])),
    rest = { ...P, bestand: P.bestand.filter(d => d.typ !== 'zaun') }, // (the fences follow from the list)
    // what stands along the lines of the property now: one of them has the gate of a passage
    alle = new Map([...P.bestand.filter(d => d.typ === 'hecke' || d.typ === 'mauer'), ...FENCES.map(ding)].map(d => [d.id, d])), // prettier-ignore
    B = BAUFEST.baue(rest, { THREE, S, hoehe: GELAENDE.hoehe, nur: ['zaun', 'hecke'], oeffnungen: tor ? [[...tor, 1.2]] : [], wege: DURCHGANG.wege, beete: DURCHGANG.beete, linien: alle }), // prettier-ignore
    boden = q => GELAENDE.hoehe(q[0], q[1]);
  scene.add(B.gruppe);
  S.fertig().then(() => markDirty(true));
  // what stops a walker: the pieces that stand
  const halt = (d, dick, was) => B.stuecke(d).flatMap(L => HAUSREIN.mauer(L, dick, boden, d.hoehe || 1.2, was));
  const staebe = new Map(), // id → its colliders
    tore = new Map(), // id → the gates it was built with
    toreVon = d => JSON.stringify(B.tore(d).map(g => [g.p, g.q, g.fluegel.map(f => f.bis)])),
    haelt = d =>
      staebe.set(d.id, HAUSREIN.tausche(COL, staebe.get(d.id), d.typ === 'hecke' ? halt(d, (d.breite || 0.8) * 0.7, 'hecke') : halt(d, 0.12, 'fence'))); // prettier-ignore
  for (const d of rest.bestand)
    if (d.typ === 'hecke') {
      haelt(d);
      tore.set(d.id, toreVon(d));
      DURCHGANG.dazu(d, () => bau(d), () => toreVon(d)); // prettier-ignore
    }
  for (const d of (P.umgebung && P.umgebung.linien) || [])
    if (d.typ === 'hecke') COL.push(...halt(d, (d.breite || 0.8) * 0.7, 'hecke'));
    else if (d.typ === 'zaun') COL.push(...halt(d, 0.12, 'fence'));
  function bau(d) {
    B.neu(d.id, d);
    tore.set(d.id, toreVon(d));
    haelt(d);
    rebuildGrids();
    markDirty(true);
  }
  // (a fence that comes, goes or moves takes the gate from the hedge behind it, or gives it back; at the beginning every line knows the others already)
  let steht = false;
  const hecken = () => {
    for (const d of alle.values()) if (steht && d.typ === 'hecke' && tore.get(d.id) !== toreVon(d)) bau(d);
  };
  // a fence of the list: what the packet says about it, along the line it has now; turned from wire into wood (or drawn by hand) it is a plain one of that kind
  // (form: only the ground under it was shaped, grund/formen/formen_mit.js takes what stops a walker along)
  function ding(f) {
    const holz = d => /latte|holz|bretter|staket|jaeger/i.test(d.art || ''),
      d0 = eigen.get(f.id),
      d = { ...d0, id: f.id, typ: 'zaun', linie: f.pts, tor: f.gate ?? undefined };
    if (!d0 || holz(d0) !== (f.kind === 'wood')) d.art = f.kind === 'wood' ? 'latten' : 'maschendraht';
    return d;
  }
  function zaun(f, form) {
    const d = ding(f);
    alle.set(f.id, d);
    if (form) return void B.neu(f.id, d);
    bau(d);
    DURCHGANG.dazu(d, () => bau(d), () => toreVon(d)); // prettier-ignore
    hecken();
  }
  function zaunWeg(f) {
    alle.delete(f.id);
    B.neu(f.id, null);
    staebe.set(f.id, HAUSREIN.tausche(COL, staebe.get(f.id), []));
    DURCHGANG.weg(f.id);
    hecken();
  }
  for (const f of FENCES) zaun(f);
  steht = true;
  rebuildGrids();
  const jahr = tag => {
    if (tag) S.zeit({ tag });
    return !!tag; // (something looks different now)
  };
  jahr(LAUBJAHR.tag());
  LAUBJAHR.folge(jahr);
  return { dinge: B.dinge, umgebung: B.umgebung, neu: B.neu, zaun, zaunWeg, tore: () => [...alle.values()].flatMap(B.tore) }; // prettier-ignore
})();
window.LINIEN = LINIEN;
