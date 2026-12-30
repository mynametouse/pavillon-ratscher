// ===================== planer-pruefer: a plot in a colony of allotments (KLEINGARTEN, pure) =====================
// Another law holds there: the Bundeskleingartengesetz (one hut, at most 24 m² with its covered seat, § 3 Abs. 2), the Federal Court (as a rule a third of the ground for fruit and
// vegetables, 17 June 2004, III ZR 281/03) and the rules of the club. What a state says of distances holds between parcels, not between two plots of one colony.
// The garden says that it is one: site.kleingarten = { name, stand, eigen } (its packet; grund/karte/kleingartenkarte.js finds it). Without it nothing here speaks.
//   KLEINGARTEN.lies(field) → { name, eigen } | null    as it may be used: a file brings anything
//   KLEINGARTEN.gilt(field) → is it this law that holds? not where the parcel is one's own, there it is the usual one (§ 1 Abs. 2 Nr. 1)
//   KLEINGARTEN.rat(items, site, plants) → [advice …] for the whole plan; advice is [level, key, text, why] as in gb_regeln.js
//   its parts: KLEINGARTEN.laube([{ typ, name, grund, an }], m² that stand there already)    .anbau(items, plants) → m² of fruit and vegetables    .drittel(m², of the plot)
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
  const gilt = q => {
    const K = lies(q);
    return !!K && !K.eigen;
  };
  const VEREIN = 'Frag vor dem Bauen den Verein: Seine Gartenordnung kann weniger erlauben.',
    GESETZ = 'Bundeskleingartengesetz § 3 Abs. 2: eine einfache Laube bis 24 m², der überdachte Sitzplatz zählt mit, wohnen darf man darin nicht. Eine größere von früher darf meist bleiben (§§ 18, 20a). Frag vor dem Bauen den Verein: Seine Gartenordnung kann weniger erlauben.'; // prettier-ignore

  // B: what is planned with a roof, glass houses too (an: built on to another one); heute: m² of the huts of today
  function laube(B, heute = 0) {
    const L = B.filter(b => !GLAS.test(b.typ)),
      m = L.reduce((q, b) => q + b.grund, heute),
      n = `${m2(m)} m²`,
      sag = (stufe, text) => [stufe, 'kleingarten-laube', text, GESETZ];
    if (!L.length) return B.length ? ['hint', 'kleingarten-laube', 'Gewächshaus im Schrebergarten: Ob und wie groß, sagt die Gartenordnung.', VEREIN] : null; // prettier-ignore
    if (m > LAUBE + 0.05)
      return sag('warn', heute ? `Mit dem, was schon steht, sind es ${n} unter Dach. Im Schrebergarten sind höchstens 24 m² erlaubt.` : L.length > 1 ? `Zusammen ${n} unter Dach: Im Schrebergarten sind höchstens 24 m² erlaubt.` : `${L[0].name}, ${n}: Im Schrebergarten sind höchstens 24 m² erlaubt.`); // prettier-ignore
    if (L.filter(b => !b.an).length + (heute ? 1 : 0) > 1)
      return sag('hint', `Zusammen ${n} unter Dach: Die Größe passt, erlaubt ist im Schrebergarten aber nur eine Laube.`); // prettier-ignore
    return sag('gut', heute || L.length > 1 ? `Zusammen ${n} unter Dach: Im Schrebergarten sind bis 24 m² erlaubt.` : `${L[0].name}, ${n}: Bis 24 m² ist im Schrebergarten eine Laube erlaubt.`); // prettier-ignore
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
      n = Math.round(ess),
      s = Math.round(soll),
      warum = 'So hat es der Bundesgerichtshof entschieden (17.6.2004, III ZR 281/03), gemeint ist die Anlage im Ganzen. Was heute schon wächst, kommt dazu. Baumkronen zählen hier mit, viele Vereine rechnen anders.'; // prettier-ignore
    return ess >= soll
      ? ['gut', 'kleingarten-drittel', `Obst und Gemüse auf etwa ${n} m², das sind ${Math.min(100, Math.round((ess / flaeche) * 100))} % deines Gartens. Im Schrebergarten soll es ein Drittel sein.`, warum] // prettier-ignore
      : ['hint', 'kleingarten-drittel', (ess < 1 ? 'Obst und Gemüse: noch nichts im Plan.' : `Obst und Gemüse: bisher etwa ${n} m² im Plan.`) + ` Im Schrebergarten soll es ein Drittel sein, hier ${s} m².`, warum]; // prettier-ignore
  }
  function rat(items, site, plants = []) {
    if (!gilt((site || {}).kleingarten) || !(items.length || plants.length)) return [];
    const dach = items
        .filter(it => it.B.facts.geschlossen || (it.B.facts.dach > 0 && !it.B.facts.klein))
        .map(it => ({ typ: typ(it), name: it.B.facts.name, grund: it.B.facts.grund, an: /^anbau/.test(typ(it)) })),
      heute = (site.buildings || [])
        .filter(b => !b.nachbar && b.foot && !/gewächshaus/i.test(b.name))
        .reduce((s, b) => s + GBFORM.inhalt(b.foot), 0),
      R = site.boundary || [];
    return [laube(dach, heute), drittel(anbau(items, plants), R.length > 2 ? GBFORM.inhalt(R) : 0)].filter(Boolean);
  }
  return { LAUBE, lies, gilt, laube, anbau, drittel, rat };
})();
