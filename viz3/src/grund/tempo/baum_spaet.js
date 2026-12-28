// ===================== tempo: a kind of tree is grown when the garden has one of it (BAUMSPAET) =====================
// Fourteen kinds were grown at every start, about 40 ms each (twice that on a laptop) and a photo or two, and most gardens have four of them.
//   BAUMSPAET.huelle(kind, baue)   what baue(kind) gives (garden/trees.js buildTreeKind), grown when somebody first asks for one of its parts; items, hoch and strauch are there
//        at once. spaeter: nobody has asked yet – whoever only walks through all kinds looks at that first. A garden without SITE.tempo has every kind grown at the start
//   BAUMSPAET.folge(f)   f(key) for every kind grown from now on
import { TEMPO } from './an.js';
export const BAUMSPAET = (() => {
  const TEILE = ['bg', 'bgMid', 'bgFar', 'lg', 'bark', 'leaf', 'depth', 'H', 'R', 'eigen'],
    FOLGE = [];
  function huelle(k, baue) {
    if (!TEMPO.an) return baue(k);
    const K = { items: [], hoch: k.hoch, strauch: k.viertel != null, spaeter: true };
    const da = () => {
      if (!K.spaeter) return;
      K.spaeter = false;
      let q = {};
      try {
        q = baue(k);
      } catch (e) {
        console.warn('tree', k.key, e);
      }
      for (const n of TEILE)
        Object.defineProperty(K, n, { value: q[n], writable: true, enumerable: true, configurable: true });
      for (const f of FOLGE) f(k.key);
    };
    for (const n of TEILE)
      Object.defineProperty(K, n, {
        get: () => (da(), K[n]),
        set: v => {
          da();
          K[n] = v;
        },
        enumerable: true,
        configurable: true,
      });
    return K;
  }
  return { huelle, folge: f => FOLGE.push(f) };
})();
