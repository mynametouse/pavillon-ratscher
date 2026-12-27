// ===================== bau3d: houses (BAUHAUS, pure) =====================
import { BAUNETZ } from './bau_netz.js';
export const BAUHAUS = (() => {
  const STOFFE = { putz: { tex: 'plaster_ext', kachel: [2, 2], farbe: '#ffffff' } };
  function netz(d, H) {
    const N = BAUNETZ.neu(),
      P = d.grundriss,
      z = H.hoehe(P[0][0], P[0][1]),
      t = d.traufe || 3;
    for (let i = 0; i < P.length; i++) {
      const a = P[i],
        b = P[(i + 1) % P.length];
      N.viereck('putz', [...a, z - 1], [...b, z - 1], [...b, z + t], [...a, z + t]);
    }
    N.vieleck(
      'putz',
      P.map(p => [...p, z + t])
    );
    return N;
  }
  return { netz, STOFFE };
})();
