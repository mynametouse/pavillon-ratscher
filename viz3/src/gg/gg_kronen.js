// ===================== V48: no bough in a house (GGKRONEN) =====================
// Which houses stand in a crown now – of today, moved, planned – said to the trees (garden/baum_licht.js RAUM, garden/baum_raum_rein.js). Worked out when something was built, moved, felled
// or planted; no work per frame. A tree planned right beside a wall stays the adviser's matter: only its boughs keep out of the rooms, as the first saw would see to.
//   GGKRONEN.neu()   work it out now        GGKRONEN.L   the boxes that count        GGKRONEN.RAUM   the leaves' numbers (tests: RAUM.n.value = 0 shows it without)
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { BAUMRAUMREIN as R } from '../garden/baum_raum_rein.js';
import { GGANSICHT } from './gg_ansicht.js';
export const GGKRONEN = (() => {
  const { RAUM } = BAUMLICHT,
    UEBER = 0.3, // clear of the roof
    AB = 1.35; // (hindernisse: a metre below the ground) – what lies on the ground at a wall may lie there
  const S = { L: [], T: 1, sig: '' };
  function neu() {
    S.T = 0;
    const H = GGANSICHT.hindernisse(),
      K = H.koerper.filter(k => k.haus).map(k => R.kasten(k.poly, k.z0 + AB, k.z1 + UEBER, RAUM.rand)),
      L = R.wahl(K, H.kronen, RAUM.max),
      Z = R.zahlen(L),
      sig = Z.map(v => v.toFixed(2)).join();
    if (sig === S.sig) return;
    S.sig = sig;
    S.L = L;
    RAUM.k.value.fill(0);
    RAUM.k.value.set(Z);
    RAUM.n.value = L.length;
    markDirty(true);
  }
  for (const e of ['gbau:geaendert', 'gbau:entwurf', 'gbbest:geaendert', 'gplan:geaendert', 'gg:vorher', 'phase'])
    KERN.on(e, () => (S.T = 0.12));
  KERN.tick(dt => {
    if (S.T > 0 && (S.T -= dt) <= 0) neu();
  }, 'gg/gg_kronen');
  return {
    neu,
    RAUM,
    get L() {
      return S.L;
    },
  };
})();
window.GGKRONEN = GGKRONEN;
