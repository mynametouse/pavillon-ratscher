// ===================== planer: what stood on the ground goes along when it is shaped (FORMENMIT) =====================
// formen_boden.js says where the ground changed. Planned things follow by themselves (gbau/gb_3d.js); here the rest: the trees and shrubs of the packet, its fences, hedges
// and walls, the foot of its houses, the plants of the plan, the blades of the lawn, the leaves under the trees.
import { markDirty } from '../../core/assets.js';
import { KERN } from '../../core/kern.js';
import { FENCES } from '../../garden/fences.js';
import { HAEUSER } from '../welt/haeuser.js';
import { LINIEN } from '../welt/linien.js';
export const FORMENMIT = (() => {
  const P = window.GRUNDSTUECK,
    NAH = 0.6; // so near to a change a thing is looked after as well
  const trifft = (L, K) => {
    let k = [1e9, -1e9, 1e9, -1e9];
    for (const [x, y] of L) k = [Math.min(k[0], x), Math.max(k[1], x), Math.min(k[2], y), Math.max(k[3], y)];
    return K.some(b => k[0] < b[1] + NAH && k[1] > b[0] - NAH && k[2] < b[3] + NAH && k[3] > b[2] - NAH);
  };
  function folge({ kasten }) {
    for (const d of P.bestand) {
      if (d.typ === 'haus' && trifft(d.grundriss, kasten)) HAEUSER.neu(d.id, d);
      else if (d.typ === 'mauer' && trifft(d.linie, kasten)) HAEUSER.neu(d.id, d);
      else if (d.typ === 'hecke' && trifft(d.linie, kasten)) LINIEN.neu(d.id, d);
    }
    for (const f of FENCES) if (trifft(f.pts, kasten)) LINIEN.zaun(f);
    if (window.GBBEST && window.GBBEST.nachForm) window.GBBEST.nachForm(kasten);
    if (window.GBSTRAUCH && window.GBSTRAUCH.nachForm) window.GBSTRAUCH.nachForm(kasten);
    if (window.BAUMBODEN && window.BAUMBODEN.neu) window.BAUMBODEN.neu();
    if (window.GP3D && window.GP3D.neu && window.GPLAN && window.GPLAN.plannedGet && window.GPLAN.plannedGet().length) window.GP3D.neu();
    // the blades remember the heights of their corners
    const H = window.BWHALM;
    if (H && H.z && H.z.clear) {
      H.z.clear();
      if (H.update) H.update(true);
    }
    if (window.SITE_STRAEUCHER) window.SITE_STRAEUCHER.v++;
    markDirty(true);
  }
  KERN.on('boden:geformt', folge);
  return { folge };
})();
window.FORMENMIT = FORMENMIT;
