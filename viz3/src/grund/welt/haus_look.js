// ===================== planer: how the houses of the property look, as somebody says who knows them (HAUSLOOK) =====================
// The packet may bring it (haus.aussehen, docs/planer/paket.md). What is chosen by a click in the garden (haus_wahl.js) goes before it and is kept with the garden, under the name
// haus-aussehen-v1 in its store: { [id of the house]: aussehen } – so it goes along in a link, in a file and into „Frühere Stände“ (ablage/ablage.js WICHTIG).
//   HAUSLOOK.von(d) → the thing d of the packet with the look that holds now        HAUSLOOK.setze(id, aussehen | null: as the packet has it) → what is kept of all houses
import { SAVE } from '../../core/save.js';
import { AUSSEHEN } from '../bau/bau_aussehen.js';
export const HAUSLOOK = (() => {
  // (a garden somebody sent may hold anything: only what is sound gets through)
  const rein = o => {
    const S = {};
    for (const [id, a] of Object.entries(o && typeof o === 'object' ? o : {})) {
      const q = AUSSEHEN.pruef(a);
      if (q) S[id] = q;
    }
    return S;
  };
  const K = SAVE.key('pav-haus-aussehen-v1', { owner: 'planer', kind: 'json', def: {}, migrate: rein });
  let S = rein(SAVE.get(K));
  return {
    von: d => (d && d.typ === 'haus' && S[d.id] ? { ...d, aussehen: S[d.id] } : d),
    gewaehlt: id => !!S[id],
    setze(id, a) {
      const neu = { ...S },
        q = AUSSEHEN.pruef(a);
      if (q) neu[id] = q;
      else delete neu[id];
      S = neu;
      if (Object.keys(S).length) SAVE.set(K, S);
      else SAVE.del(K);
      return S;
    },
  };
})();
