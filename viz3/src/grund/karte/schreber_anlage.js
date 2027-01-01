// ===================== planer, map: the colony round an allotment (SCHREBERANLAGE) =====================
// An allotment lies among a hundred others, and what one sees over its hedge are their huts. The federal map knows where the colony lies. Of what stands in it, it knows nothing, or a few small houses it
// takes for dwellings. Here those become what they are, and the photo of everything round the garden is looked at, piece by piece, with the small net that finds the borders (schreber_netz.js).
//   await SCHREBERANLAGE.wo({ ort, grenze }, { holen }) → (x, y) → does this place (metres round `ort`) lie in a colony?        null: the map has none at this garden, or says nothing
//   SCHREBERANLAGE.huetten(paket, wo) → the packet, its small houses in the colony are huts, by name and as high as one builds them; the very same where there is nothing to change
//   await SCHREBERANLAGE.karten({ ort, grenze }, { wo, bild, netz, abbruch }) → { laube, innen, n, z, x0, y0, quelle } | null        how much each of n × n cells of z metres looks like the roof of a hut and
//       like garden, from the north west corner x0, y0 on; 120 m far on every side, 0 where no colony is. null: no photo, or it was called off
import { GBFORM } from '../../gbau/gb_form.js';
import { GRUNDGEO } from '../grund_geo.js';
import { BUNDKACHEL } from './bundkachel.js';
import { LUFTBILD } from './luftbild.js';
import { SCHREBERBILD } from './schreber_bild.js';
import { SCHREBERHAUS } from './schreber_haus.js';
import { SCHREBERNETZ } from './schreber_netz.js';
export const SCHREBERANLAGE = (() => {
  const { floor, round, ceil, min, hypot } = Math,
    { WEITE, MPX } = SCHREBERBILD,
    HALB = 120, // m: so far the surroundings of a garden go (paket.umgebung.radius), and the photo on its ground
    // what the maps call a hut that they do not know as one (a roof on posts, a greenhouse, a transformer are what they say)
    NAMEN = /^(|haus|wohnhaus|wochenendhaus|ferienhaus|gewerbe|gartenhaus|schuppen|huette|laube)$/;

  async function wo({ ort, grenze }, { holen } = {}) {
    try {
      const [mx, my] = GBFORM.mitte(grenze),
        K = new Map();
      await Promise.all(
        BUNDKACHEL.kacheln(ort, [mx - HALB, mx + HALB, my - HALB, my + HALB]).map(async ([a, b]) => {
          const { umfang, dinge } = await BUNDKACHEL.lies(a, b, 'Siedlungsflaeche', holen);
          K.set(a + '/' + b, { a, b, umfang, F: dinge.filter(q => q.art === 'flaeche' && q.werte.klasse === 'Kleingarten').flatMap(q => q.geo) }); // prettier-ignore
        })
      );
      const drin = (x, y) => {
        const [u, v] = GRUNDGEO.kachel(BUNDKACHEL.Z, ...GRUNDGEO.grad(ort, x, y)),
          k = K.get(floor(u) + '/' + floor(v));
        if (!k) return false;
        const p = [(u - k.a) * k.umfang, (v - k.b) * k.umfang];
        return k.F.some(f => GBFORM.drin(f.aussen, ...p) && !(f.loecher || []).some(L => GBFORM.drin(L, ...p)));
      };
      return drin(mx, my) ? drin : null;
    } catch (e) {
      return null; // (half a map would be a wrong one)
    }
  }

  function huetten(paket, drin) {
    if (!drin) return paket;
    let neu = 0;
    const U = paket.umgebung,
      wird = h => {
        if (h.geaendert || h.quelle === 'hand' || h.quelle === 'luftbild' || !h.grundriss) return h;
        if (!NAMEN.test(h.funktion || '') && !h.funktionGeschaetzt) return h;
        if (!drin(...GBFORM.mitte(h.grundriss))) return h;
        const o = SCHREBERHAUS.huette(h);
        if (JSON.stringify(o) === JSON.stringify(h)) return h;
        return (neu++, o);
      },
      bestand = (paket.bestand || []).map(d => (d.typ === 'haus' ? wird(d) : d)),
      haeuser = U && U.haeuser && U.haeuser.map(wird);
    if (!neu) return paket;
    return { ...paket, bestand, ...(haeuser && { umgebung: { ...U, haeuser } }) };
  }

  async function karten({ ort, grenze }, { wo: drin, bild = LUFTBILD.bild, netz = SCHREBERNETZ.frag, abbruch } = {}) {
    // prettier-ignore
    const [mx, my] = GBFORM.mitte(grenze),
      [x0, y0] = [mx - HALB, my + HALB],
      weg = () => !!abbruch && abbruch.aborted,
      // pieces as large as the net is used to, with room enough on both sides to fade from one into the next
      je = ceil((2 * HALB - 16) / (2 * WEITE - 16)),
      lage = k => WEITE + (k * (2 * HALB - 2 * WEITE)) / (je - 1),
      S = [];
    for (let j = 0; j < je; j++)
      for (let i = 0; i < je; i++) {
        const [u, v] = [lage(i), lage(j)];
        // (a look takes the net a fifth of a second: where no colony is there is nothing to see)
        let da = false;
        for (let b = -WEITE + 4; b < WEITE && !da; b += 8) for (let a = -WEITE + 4; a < WEITE && !da; a += 8) da = drin(x0 + u + a, y0 - v - b); // prettier-ignore
        if (da) S.push([u, v]);
      }
    if (!S.length) return null;
    const F = await bild({ ort, kasten: [x0, y0 - 2 * HALB, x0 + 2 * HALB, y0], mProPx: MPX });
    if (!F || weg()) return null;
    const { data, width, height } = F.data,
      m = F.mProPx,
      px = (2 * WEITE) / MPX;
    let n = 0,
      z = 0,
      L,
      I,
      G;
    for (const [u, v] of S.sort((p, q) => hypot(p[0] - HALB, p[1] - HALB) - hypot(q[0] - HALB, q[1] - HALB))) {
      const r = await netz(
        SCHREBERBILD.stueck(data, width, height, m, (x0 + u - F.x0) / m, (F.y0 - y0 + v) / m, px),
        px
      );
      if (weg()) return null;
      if (!r.laube) return null;
      if (!L) ((z = (2 * WEITE) / r.n), (n = round((2 * HALB) / z)), ([L, I, G] = [0, 0, 0].map(() => new Float32Array(n * n)))); // prettier-ignore
      const [a, b] = [u, v].map(w => round((w - WEITE) / z));
      for (let j = 0; j < r.n; j++)
        for (let i = 0; i < r.n; i++) {
          const q = (b + j) * n + a + i,
            w = min(i, j, r.n - 1 - i, r.n - 1 - j) + 1; // (at the rim of a piece it knows less)
          L[q] += w * r.laube[j * r.n + i];
          I[q] += w * r.innen[j * r.n + i];
          G[q] += w;
        }
    }
    for (let q = 0; q < L.length; q++) if (G[q]) ((L[q] /= G[q]), (I[q] /= G[q]));
    return { laube: L, innen: I, n, z, x0, y0, foto: F, quelle: F.quelle };
  }
  return { wo, huetten, karten };
})();
