// ===================== planer: does a property lie in a colony of allotments? (KLEINKARTE; pure but for the request) =====================
// The register has a colony as one or a few large parcels, its plots stand in no map. The vector map of Germany (basemap.de) knows where the colonies are, those of Berlin by name. It is asked
// once, when the property is made; what it says goes into the packet and so into a file or a link (docs/features/kleingarten.md). What follows from it: gbau/gb_kleingarten.js
//   await KLEINKARTE.fuer({ ort, grenze }, { holen }) → { name, stand } | null      null: none, abroad, or no answer
//   await KLEINKARTE.bei(lon, lat, { holen }) → { name, stand } | null | undefined     … does this one place lie in a colony? undefined: no answer
//   KLEINKARTE.trageEin(paket, feld) → the packet with it (kleingarten) and its source. eigen: a parcel of its own, no larger than a plot, so it is hardly one that is let
//   KLEINKARTE.gross(m2) → is a parcel larger than a plot can be?      KLEINKARTE.ganz(feld) → [sentences] when such a parcel was clicked
//   KLEINKARTE.saetze(feld) → [{ satz, rat, wort, link, offen, quellen }] for step 3, as SCHUTZ.saetze
import { GBFORM } from '../../gbau/gb_form.js';
import { KLEINGARTEN } from '../../gbau/gb_kleingarten.js';
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { BUNDKACHEL } from './bundkachel.js';
import { LAND } from './laender.js';
export const KLEINKARTE = (() => {
  const { floor } = Math,
    QUELLE = { was: 'Kleingartenanlage', von: '© GeoBasis-DE / BKG', lizenz: 'CC BY 4.0', link: 'https://basemap.de' },
    // (some colonies only OpenStreetMap knows: schreber.js)
    AUCH = { ...QUELLE, von: '© OpenStreetMap-Mitwirkende', lizenz: 'ODbL 1.0', link: 'https://www.openstreetmap.org/copyright' }, // prettier-ignore
    GROSS = 1000, // m²: more than two plots of the most the law wants (400 m², § 3 Abs. 1)
    N = 7; // so many places along each side are asked
  const gross = m2 => m2 > GROSS;
  // (its map ends at the border)
  const daheim = (lon, lat) => LAND.bei(lon, lat, 2).length > 0;
  async function fuer({ ort, grenze }, { holen = (...a) => fetch(...a) } = {}) {
    if (!daheim(ort.lon, ort.lat)) return null;
    const [w, o, s, n] = GBFORM.kasten(grenze),
      P = [];
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++) {
        const p = [w + ((i + 0.5) / N) * (o - w), s + ((j + 0.5) / N) * (n - s)];
        if (GBFORM.drin(grenze, ...p)) P.push(GRUNDGEO.kachel(BUNDKACHEL.Z, ...GRUNDGEO.grad(ort, ...p)));
      }
    if (!P.length) P.push(GRUNDGEO.kachel(BUNDKACHEL.Z, ...GRUNDGEO.grad(ort, ...GBFORM.mitte(grenze))));
    const je = new Map(); // name → how many of the places lie in the colony of that name
    try {
      await Promise.all(
        BUNDKACHEL.kacheln(ort, [w, o, s, n]).map(async ([a, b]) => {
          const hier = P.filter(p => floor(p[0]) === a && floor(p[1]) === b);
          if (!hier.length) return;
          const { umfang, dinge } = await BUNDKACHEL.lies(a, b, 'Siedlungsflaeche', holen),
            G = dinge.filter(q => q.art === 'flaeche' && q.werte.klasse === 'Kleingarten');
          for (const p of hier) {
            const [u, v] = [(p[0] - a) * umfang, (p[1] - b) * umfang],
              g = G.find(q => q.geo.some(f => GBFORM.drin(f.aussen, u, v) && !(f.loecher || []).some(L => GBFORM.drin(L, u, v)))); // prettier-ignore
            if (g) je.set(g.werte.name || '', (je.get(g.werte.name || '') || 0) + 1);
          }
        })
      );
    } catch (e) {
      return null; // (half an answer would be a wrong one)
    }
    const L = [...je].sort((a, b) => b[1] - a[1]);
    if (L.reduce((q, [, k]) => q + k, 0) < P.length / 2) return null;
    return { name: String(L[0][0]).slice(0, 80), stand: new Date().toISOString().slice(0, 10) };
  }
  async function bei(lon, lat, { holen } = {}) {
    if (!daheim(lon, lat)) return null;
    const p = GRUNDGEO.kachel(BUNDKACHEL.Z, lon, lat),
      [a, b] = p.map(floor);
    try {
      const { umfang, dinge } = await BUNDKACHEL.lies(a, b, 'Siedlungsflaeche', holen),
        [u, v] = [(p[0] - a) * umfang, (p[1] - b) * umfang],
        g = dinge.find(q => q.art === 'flaeche' && q.werte.klasse === 'Kleingarten' && q.geo.some(f => GBFORM.drin(f.aussen, u, v) && !(f.loecher || []).some(L => GBFORM.drin(L, u, v)))); // prettier-ignore
      return g ? { name: String(g.werte.name || '').slice(0, 80), stand: new Date().toISOString().slice(0, 10) } : null;
    } catch (e) {
      return undefined;
    }
  }
  function trageEin(paket, feld) {
    if (!feld) return paket;
    const alt = paket.quellen || [],
      eigen =
        !gross(GBFORM.inhalt(paket.grenze)) &&
        alt.some(q => /^(Grenze, |Flurst)/.test(q.was) && !/von Hand|Luftbild|Schrebergarten/.test(q.was));
    return {
      ...paket,
      kleingarten: { name: feld.name, stand: feld.stand, ...(feld.osm && { osm: true }), ...(eigen && { eigen }) }, // prettier-ignore
      quellen: [...alt.filter(q => q.was !== QUELLE.was), { ...(feld.osm ? AUCH : QUELLE), stand: feld.stand }],
    };
  }
  function ganz(feld) {
    const K = KLEINGARTEN.lies(feld);
    return [
      K.name
        ? T('Das sind mehrere Gärten der Schrebergartenanlage „{name}“.', { name: K.name })
        : T('Das sind mehrere Gärten einer Schrebergartenanlage.'),
      T(
        'Die einzelnen Gärten kennt das Amt nicht. Klick mitten in deinen, dann suche ich seine Grenze auf dem Luftbild.'
      ),
    ];
  }
  function saetze(feld) {
    const K = KLEINGARTEN.lies(feld);
    if (!K) return [];
    return [
      {
        satz: K.name ? T('Schrebergarten in der Anlage „{name}“', { name: K.name }) : T('Garten in einer Schrebergartenanlage'), // prettier-ignore
        rat: K.eigen
          ? T('Ist der Garten gepachtet, gelten das Bundeskleingartengesetz und die Gartenordnung des Vereins. Gehört dir das Flurstück, gilt das übliche Baurecht. Danach richtet sich hier auch der Berater im 3D-Garten.') // prettier-ignore
          : T('Erlaubt ist eine Laube bis 24 m², der überdachte Sitzplatz zählt mit. Etwa ein Drittel der Fläche soll Obst und Gemüse tragen. Dazu gilt die Gartenordnung des Vereins. Der Berater im 3D-Garten rechnet damit.'), // prettier-ignore
        wort: '§ 3 BKleingG',
        link: 'https://www.gesetze-im-internet.de/bkleingg/__3.html',
        offen: !K.eigen,
        quellen: [QUELLE],
      },
    ];
  }
  return { fuer, bei, trageEin, gross, ganz, saetze };
})();
