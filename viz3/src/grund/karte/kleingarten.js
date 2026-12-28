// ===================== planer: a plot in a colony of allotments (KLEINGARTEN; pure but for the request) =====================
// The register knows the colony as one parcel, not the plots in it, and the law there is another one: the Bundeskleingartengesetz (one hut, at most 24 m² with its covered seat, § 3), the
// Federal Court (as a rule a third of the ground for fruit and vegetables, 17 June 2004, III ZR 281/03) and the rules of the club. The vector map of Germany (basemap.de) knows every colony,
// most of them by name. It is asked once, when the property is made; what it says goes into the packet and so into a file or a link.
//   await KLEINGARTEN.bei({ lat, lon }, { holen }) → { name, stand } | null      the colony at a place; null: none, abroad, or no answer
//   KLEINGARTEN.trageEin(paket, feld) → the packet with it (paket.kleingarten) and its source        KLEINGARTEN.lies(feld) → { name } | null, as it may be used: a file brings anything
//   KLEINGARTEN.ganz(feld, m2) → sentences for a parcel of the register that is the colony itself, or null
//   KLEINGARTEN.saetze(feld) → [{ satz, rat, wort, link, offen }] for step 3, as SCHUTZ.saetze
//   advice, [level, key, text, why] as in gbau/gb_regeln.js:
//     KLEINGARTEN.laube([{ typ, name, f: facts }], heute)     the planned buildings, heute: m² of the huts that stand there already
//     KLEINGARTEN.drittel(anbau, flaeche)                     m² of fruit and vegetables in the plan, of the plot
//     KLEINGARTEN.anbau([{ typ, o, m2 }], [{ x, y, r, ertrag, drin }]) → m²
import { GRUNDGEO } from '../grund_geo.js';
import { T } from '../grund_text.js';
import { BUNDKACHEL } from './bundkachel.js';
export const KLEINGARTEN = (() => {
  const { floor, round, min } = Math,
    LAUBE = 24, // m², § 3 Abs. 2 BKleingG
    TEIL = 1 / 3,
    GROSS = 1000, // m²: more than two plots of the most the law wants (400 m², § 3 Abs. 1)
    GESETZ = { wort: '§ 3 BKleingG', link: 'https://www.gesetze-im-internet.de/bkleingg/__3.html' },
    GLAS = /^(gewaechshaus|orangerie|fruehbeet)/,
    BEET = new Set(['gemuese', 'hochbeet', 'fruehbeet', 'gewaechshaus', 'wildhecke', 'pf-beetroboter']),
    PFLANZUNG = new Set(['gemuese', 'essbar', 'kraeuter']);
  const drin = (R, u, v) => {
    let d = false;
    for (let i = 0, j = R.length - 1; i < R.length; j = i++)
      if (R[i][1] > v !== R[j][1] > v && u < ((R[j][0] - R[i][0]) * (v - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0])
        d = !d;
    return d;
  };
  async function bei({ lat, lon }, { holen = (...a) => fetch(...a) } = {}) {
    try {
      const [a, b] = GRUNDGEO.kachel(BUNDKACHEL.Z, lon, lat),
        { umfang, dinge } = await BUNDKACHEL.lies(floor(a), floor(b), 'Siedlungsflaeche', holen),
        [u, v] = [(a - floor(a)) * umfang, (b - floor(b)) * umfang],
        g = dinge.find(
          q =>
            q.art === 'flaeche' &&
            q.werte.klasse === 'Kleingarten' &&
            q.geo.some(f => drin(f.aussen, u, v) && !(f.loecher || []).some(L => drin(L, u, v)))
        );
      return g ? { name: sauber(g.werte.name), stand: new Date().toISOString().slice(0, 10) } : null;
    } catch (e) {
      return null;
    }
  }
  // („KGA Bornholm II“: what it is stands before the name already)
  const sauber = n =>
    String(n || '')
      .replace(/[<>&"„“]/g, '')
      .replace(/^(KGA|KGV|KG|Kleingarten(anlage|verein|kolonie)?|Kolonie|Gartenanlage)\b[\s.:-]*/i, '')
      .trim()
      .slice(0, 60);
  function trageEin(paket, feld) {
    if (!feld) return paket;
    const q = { was: 'Kleingartenanlage', von: '© GeoBasis-DE / BKG', lizenz: 'CC BY 4.0', stand: feld.stand, link: 'https://basemap.de' }; // prettier-ignore
    return { ...paket, kleingarten: feld, quellen: [...(paket.quellen || []).filter(k => k.was !== q.was), q] };
  }
  const lies = feld => (feld && typeof feld === 'object' ? { name: sauber(feld.name) } : null);
  const wo = K => (K.name ? T('in der Kleingartenanlage „{name}“', { name: K.name }) : T('in einer Kleingartenanlage'));
  function ganz(feld, m2) {
    const K = lies(feld);
    if (!K || !(m2 > GROSS)) return null;
    return [
      K.name
        ? T('Das ist die ganze Kleingartenanlage „{name}“.', { name: K.name })
        : T('Das ist die ganze Kleingartenanlage.'),
      T('Die einzelnen Gärten kennt das Amt nicht. Zeichne deinen selbst.'),
    ];
  }
  function saetze(feld) {
    const K = lies(feld);
    if (!K) return [];
    return [
      {
        satz: T('Liegt {wo}', { wo: wo(K) }),
        rat: T('Erlaubt ist eine Laube bis 24 m², der überdachte Sitzplatz zählt mit. Etwa ein Drittel der Fläche soll Obst und Gemüse tragen. Dazu gilt die Gartenordnung des Vereins.'), // prettier-ignore
        offen: false,
        ...GESETZ,
      },
    ];
  }
  // ---------------- the adviser ----------------
  const de = (v, n = 0) => v.toFixed(n).replace('.', ',').replace(/,0$/, '');
  const VEREIN = () => T('Frag vor dem Bauen den Verein: Seine Gartenordnung kann weniger erlauben.');
  function laube(B, heute = 0) {
    const L = B.filter(b => !GLAS.test(b.typ)),
      m2 = heute + L.reduce((s, b) => s + b.f.grund, 0),
      warum = T('§ 3 Abs. 2 Bundeskleingartengesetz. Wohnen darf man darin nicht. Eine größere Laube von früher darf meist bleiben (§§ 18, 20a).'); // prettier-ignore
    if (!L.length)
      return [
        'hint',
        'kleingarten-laube',
        T('Gewächshaus im Kleingarten: Ob und wie groß, sagt die Gartenordnung.'),
        VEREIN(),
      ];
    if (m2 > LAUBE + 0.05)
      return ['warn', 'kleingarten-laube', T('Zusammen {m} m² Laube: Im Kleingarten sind höchstens 24 m² erlaubt, der überdachte Sitzplatz zählt mit.', { m: de(m2, 1) }), `${warum} ${VEREIN()}`]; // prettier-ignore
    if (L.length + (heute > 0 ? 1 : 0) > 1)
      return ['hint', 'kleingarten-laube', T('Zusammen {m} m²: Die Größe passt, erlaubt ist aber nur eine Laube.', { m: de(m2, 1) }), `${warum} ${VEREIN()}`]; // prettier-ignore
    return ['gut', 'kleingarten-laube', T('{name}, {m} m²: Bis 24 m² ist eine Laube im Kleingarten erlaubt, der überdachte Sitzplatz zählt mit.', { name: L[0].name, m: de(m2, 1) }), `${warum} ${VEREIN()}`]; // prettier-ignore
  }
  const zaehlt = ({ typ, o = {} }) => BEET.has(typ) || (typ === 'beet-frei' && PFLANZUNG.has(o.pflanzung));
  const anbau = (dinge, pflanzen = []) =>
    dinge.reduce((s, q) => s + (zaehlt(q) ? q.m2 : 0), 0) +
    pflanzen.reduce((s, p) => s + (p.ertrag && !p.drin ? Math.PI * p.r * p.r : 0), 0);
  function drittel(m2, flaeche) {
    if (!(flaeche > 0)) return null;
    const p = min(100, round((m2 / flaeche) * 100)),
      w = { n: de(m2), p, soll: de(flaeche * TEIL) },
      warum = T('So hat es der Bundesgerichtshof entschieden (17.6.2004, III ZR 281/03), gemeint ist die Anlage im Ganzen. Was schon im Garten steht, zählt mit. Hecken, Bäume, Pools und Teiche regelt meist die Gartenordnung.'); // prettier-ignore
    return m2 >= flaeche * TEIL
      ? ['gut', 'kleingarten-drittel', T('Obst und Gemüse: {n} m², das sind {p} % der Fläche. Im Kleingarten soll es ein Drittel sein.', w), warum] // prettier-ignore
      : ['hint', 'kleingarten-drittel', T('Obst und Gemüse: bisher {n} m² im Plan. Im Kleingarten soll es ein Drittel sein, hier {soll} m².', w), warum]; // prettier-ignore
  }
  return { bei, trageEin, lies, ganz, saetze, laube, anbau, drittel, zaehlt, LAUBE, GROSS };
})();
