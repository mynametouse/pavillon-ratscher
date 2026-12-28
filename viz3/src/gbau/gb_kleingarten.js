// ===================== planer-pruefer: a plot in a colony of allotments (KLEINGARTEN, pure) =====================
// Another law holds there: the Bundeskleingartengesetz (one hut, at most 24 m² with its covered seat, § 3 Abs. 2), the Federal Court (as a rule a third of the ground for fruit and
// vegetables, 17 June 2004, III ZR 281/03) and the rules of the club. What a state says of distances holds between parcels, not between two plots of one colony.
// The packet of a garden says that it is one: GRUNDSTUECK.kleingarten = { name, stand, eigen } (grund/karte/kleingartenkarte.js finds it); without it nothing here speaks.
//   KLEINGARTEN.lies(field) → { name, eigen } | null    as it may be used: a file brings anything      KLEINGARTEN.wo(K) → 'in der Kleingartenanlage „…“'
//   KLEINGARTEN.da() → the same for the open garden; null where the parcel is one's own, there the usual law holds (§ 1 Abs. 2 Nr. 1)
//   advice, [level, key, text, why] as in gb_regeln.js:
//     KLEINGARTEN.rat(items, site, plants) → [advice …] for the whole plan        KLEINGARTEN.grenze({ name, d }) for a building near the edge
//     KLEINGARTEN.laube([{ typ, name, grund, an }], m² that stand there already)    KLEINGARTEN.anbau(items, plants) → m² of fruit and vegetables    KLEINGARTEN.drittel(m², of the plot)
import { T } from '../grund/grund_text.js';
import { GBFORM } from './gb_form.js';
export const KLEINGARTEN = (() => {
  const LAUBE = 24, // m², § 3 Abs. 2
    GLAS = /^(gewaechshaus|orangerie|fruehbeet)/,
    BEET = new Set(['gemuese', 'hochbeet', 'fruehbeet', 'gewaechshaus', 'wildhecke', 'pf-beetroboter']),
    PFLANZUNG = new Set(['gemuese', 'essbar', 'kraeuter']),
    m2 = v => String(Math.round(v * 10) / 10).replace('.', ','),
    typ = it => it.typ || (it.B && it.B.facts.typ) || '';
  const sauber = n =>
    String(typeof n === 'string' ? n : '')
      .replace(/[<>&"„“]/g, '')
      .replace(/^(KGA|KGV|KG|Klein(garten|gärtner)(anlage|verein|kolonie)?|Kolonie|Gartenanlage)\b[\s.:-]*/i, '')
      .trim()
      .slice(0, 60);
  const lies = q => (q && typeof q === 'object' ? { name: sauber(q.name), eigen: !!q.eigen } : null);
  const da = () => {
    const K = lies((globalThis.GRUNDSTUECK || {}).kleingarten);
    return K && !K.eigen ? K : null;
  };
  const wo = K => (K.name ? T('in der Kleingartenanlage „{name}“', { name: K.name }) : T('in einer Kleingartenanlage')); // prettier-ignore
  const VEREIN = () => T('Frag vor dem Bauen den Verein: Seine Gartenordnung kann weniger erlauben.');

  function grenze({ name, d }) {
    return ['hint', 'grenze-offen', T('{name}: {d} m vom Rand deines Gartens.', { name, d }), T('Wie viel Abstand nötig ist, steht in der Gartenordnung des Vereins.')]; // prettier-ignore
  }
  // B: what is planned with a roof, glass houses too (an: built on to another one); heute: m² of the huts of today
  function laube(B, heute = 0) {
    const L = B.filter(b => !GLAS.test(b.typ)),
      neu = L.reduce((s, b) => s + b.grund, 0),
      w = { m: m2(neu + heute), h: m2(heute), n: m2(neu), name: L.length ? L[0].name : '' },
      sag = (stufe, text) => [stufe, 'kleingarten-laube', T(text, w), T('Bundeskleingartengesetz § 3 Abs. 2: eine einfache Laube bis 24 m², der überdachte Sitzplatz zählt mit, wohnen darf man darin nicht. Eine größere von früher darf meist bleiben (§§ 18, 20a).') + ' ' + VEREIN()]; // prettier-ignore
    if (!L.length) return B.length ? ['hint', 'kleingarten-laube', T('Gewächshaus im Kleingarten: Ob und wie groß, sagt die Gartenordnung.'), VEREIN()] : null; // prettier-ignore
    if (neu + heute > LAUBE + 0.05)
      return sag('warn', heute ? 'Mit dem, was schon steht, sind es {m} m² unter Dach. Im Kleingarten sind höchstens 24 m² erlaubt.' : L.length > 1 ? 'Zusammen {m} m² unter Dach: Im Kleingarten sind höchstens 24 m² erlaubt.' : '{name}, {m} m²: Im Kleingarten sind höchstens 24 m² erlaubt.'); // prettier-ignore
    if (L.filter(b => !b.an).length + (heute ? 1 : 0) > 1)
      return sag('hint', 'Zusammen {m} m² unter Dach: Die Größe passt, erlaubt ist im Kleingarten aber nur eine Laube.'); // prettier-ignore
    return sag('gut', heute || L.length > 1 ? 'Zusammen {m} m² unter Dach: Im Kleingarten sind bis 24 m² erlaubt.' : '{name}, {m} m²: Bis 24 m² ist im Kleingarten eine Laube erlaubt.'); // prettier-ignore
  }
  const zaehlt = it => BEET.has(typ(it)) || (typ(it) === 'beet-frei' && PFLANZUNG.has(((it.B && it.B.o) || it.o || {}).pflanzung)); // prettier-ignore
  // beds by their ground, trees and bushes by their crown where it does not stand in such a bed already
  function anbau(items, plants = []) {
    const L = items.filter(zaehlt),
      im = p => L.some(it => Math.hypot(p.x - it.x, p.y - it.y) < Math.sqrt(it.B.facts.grund) / 2);
    return L.reduce((s, it) => s + it.B.facts.grund, 0) + plants.filter(p => p.ertrag && !im(p)).reduce((s, p) => s + Math.PI * p.r * p.r, 0); // prettier-ignore
  }
  function drittel(ess, flaeche) {
    if (!(flaeche > 0)) return null;
    const soll = flaeche / 3,
      w = { n: Math.round(ess), p: Math.min(100, Math.round((ess / flaeche) * 100)), s: Math.round(soll) },
      warum = T('So hat es der Bundesgerichtshof entschieden (17.6.2004, III ZR 281/03), gemeint ist die Anlage im Ganzen. Was heute schon wächst, kommt dazu. Baumkronen zählen hier mit, viele Vereine rechnen anders.'); // prettier-ignore
    return ess >= soll
      ? ['gut', 'kleingarten-drittel', T('Obst und Gemüse auf etwa {n} m², das sind {p} % deines Gartens. Im Kleingarten soll es ein Drittel sein.', w), warum] // prettier-ignore
      : ['hint', 'kleingarten-drittel', T(ess < 1 ? 'Obst und Gemüse: noch nichts im Plan. Im Kleingarten soll es ein Drittel sein, hier {s} m².' : 'Obst und Gemüse: bisher etwa {n} m² im Plan. Im Kleingarten soll es ein Drittel sein, hier {s} m².', w), warum]; // prettier-ignore
  }
  function rat(items, site, plants = []) {
    if (!da() || !(items.length || plants.length)) return [];
    const dach = items
        .filter(it => it.B.facts.geschlossen || (it.B.facts.dach > 0 && !it.B.facts.klein))
        .map(it => ({ typ: typ(it), name: it.B.facts.name, grund: it.B.facts.grund, an: /^anbau/.test(typ(it)) })),
      heute = ((site && site.buildings) || [])
        .filter(b => !b.nachbar && b.foot && !/gewächshaus/i.test(b.name))
        .reduce((s, b) => s + GBFORM.inhalt(b.foot), 0),
      R = (site && site.boundary) || globalThis.GRUNDSTUECK.grenze;
    return [laube(dach, heute), drittel(anbau(items, plants), R ? GBFORM.inhalt(R) : 0)].filter(Boolean);
  }
  return { LAUBE, lies, da, wo, grenze, laube, anbau, drittel, rat };
})();
