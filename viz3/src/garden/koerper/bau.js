// ===================== a building made by hand as a building block (KOERPER) =====================
// Falko, 28.12.2026: his garden is „einer von vielen allgemeinen Gärten“ (docs/BASIS.md). The buildings of today were built by their modules while the page loads, each at the one place where it
// stands. As a block such a building is a function: whoever names it says where it is to stand, which way it is turned and how high the ground is there (a garden's packet: haus.modell and
// haus.stellung, docs/planer/paket.md). A block knows no place of its own and imports nothing of a garden.
//   KOERPER.da            Map: name → block { key, name, L, W, pad, haus, baue }     every module in garden/koerper/ enters its own
//   KOERPER.nenne({ key, name, L, W, pad, haus: (b, key) => … })                    a block: haus builds with the descriptor b = { c: [x, y], L, W, az } (garden/site_base.js: worldOf, siteGroup …)
//   block.baue({ x, y, az, z = 0, key })                                              builds it, all of a piece: x, y its middle, az the compass heading of its own x axis (the side L), z the
//        height of the ground there, key: a name of its own for a second one of the kind. Or baue({ b }) with a descriptor others hold as well (garden/washhouse.js)
//     → { key, name, b, z, bau: BUILD[key], gruppe, stoss, boeden, tueren, lampen, raeume, fuss,   what it has put into the garden: the very entries of COL, WALK, DOORS, GLAMPS, INSIDE, FOOT
//         setze(dx, dy, da) }                                                                   moved and turned from where it was built, like every building of today (core/geo.js bldSet)
import { LATE } from '../../core/late.js';
import { bldBegin, bldEnd, bldSet, COL, DOORS, WALK } from '../../core/geo.js';
import { FOOT, INSIDE } from '../site_base.js';
import { GLAMPS } from '../garten_kit.js';
export const KOERPER = (() => {
  const da = new Map(),
    LISTEN = [COL, WALK, GLAMPS, INSIDE, FOOT];
  // the blocks are made for a floor at 0: on other ground everything goes up with it
  function hebe(K, z) {
    K.z = K.bau.z = z;
    K.gruppe.position.y = z;
    for (const c of K.stoss) {
      c[4] += z;
      c[5] += z;
    }
    for (const w of K.boeden) w[4] += z;
    for (const d of K.tueren) {
      d.z += z;
      d.z1 += z;
      d.group.position.y += z;
    }
    for (const l of K.lampen) {
      const drin = l.room;
      l.z += z;
      if (l.sw) l.sw[2] += z;
      l.room = (x, y, h) => drin(x, y, h - z);
    }
    for (const r of K.raeume) {
      r.z0 += z;
      r.z1 += z;
    }
  }
  function baue(B, { b, x, y, az, z = 0, key = B.key }) {
    const ort = b || { c: [x, y], L: B.L, W: B.W, az },
      vor = LISTEN.map(L => L.length),
      tuer = new Set(Object.keys(DOORS));
    bldBegin(key, B.name, ort.c, { short: B.kurz || B.name, pad: B.pad });
    B.haus(ort, key);
    const bau = bldEnd(ort),
      [stoss, boeden, lampen, raeume, fuss] = LISTEN.map((L, i) => L.slice(vor[i])),
      tueren = Object.keys(DOORS)
        .filter(k => !tuer.has(k))
        .map(k => DOORS[k]),
      K = { key, name: B.name, b: ort, z: 0, bau, gruppe: bau.root, stoss, boeden, tueren, lampen, raeume, fuss };
    K.setze = (dx, dy, da) => {
      bldSet(key, dx, dy, da);
      if (LATE.rebuildGrids) LATE.rebuildGrids();
    };
    if (z) hebe(K, z);
    if (LATE.rebuildGrids) LATE.rebuildGrids(); // (while the page loads the walker's grids are made at the end)
    return K;
  }
  function nenne(o) {
    const B = Object.assign({}, o, { baue: ort => baue(B, ort) });
    da.set(o.key, B);
    return B;
  }
  return { da, nenne };
})();
window.KOERPER = KOERPER;
