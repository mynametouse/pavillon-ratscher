// ===================== planer-pruefer: the garden's list as one orders it: every stuff once, by the shop that has it (GBEINKAUF, pure) =====================
// gbau/gb_liste.js goes thing by thing, as one builds. Who orders wants it the other way round: the gravel of forty beds and paths is one lorry, eighty perennials are twelve of these and
// nine of those. The sum is the list's own (GBLISTE.summe): what stands only in the steps of the building plans (screws, fittings, underlay, paint: GBKAUF.anteil) is the last group.
//   GBEINKAUF.zusammen(L, o)   L: [built things]   o: { pflanzen: [{ name, n, eur }]  trees and shrubs of the plan,   mehr: [{ name, eur }]  work on what stands today }
//        → { eur, kg, fracht: 'Zusammen etwa 62 t. …', gruppen: [{ id, name, wo, eur, kg, zeilen: [{ was, menge, einheit, dazu, kg, eur, fuer: [[name, how many]], laengen: [[m, how many]] of timber }] }] }
//   GBEINKAUF.stauden(L)       → [{ name, n }]   the perennials of all beds, kind by kind         GBEINKAUF.bett(L)  those of one bed (or several) as a line, '' when it does not know them
//   GBEINKAUF.viel(z) · .schwer(kg) · .wofuer(fuer)   an amount („5,3 m³“), a weight ('' below 50 kg) and what a row is for, as one writes them
//   GBEINKAUF.text(E)          lines to copy         GBEINKAUF.tabelle(E)  the same as a table to print (class gb-ek)
//   GBEINKAUF.pflanzen(L)      lines for the nursery: perennials, hedges, seed of beds, lawns and walls ('' without any)
import { GPBLDATEN } from '../gplan/gp_bluete_daten.js';
import { GBBDAT } from './gb_budget_daten.js';
import { GBKAUF } from './gb_kauf.js';
import { GBLISTE } from './gb_liste.js';
import { GBDA } from './gb_vorhanden.js';
export const GBEINKAUF = (() => {
  const GRUPPEN = [
    ['erd', 'Erdarbeiten', 'im eigenen Garten, mit Spaten oder Bagger'],
    ['lose', 'Erde, Kies und Steine', 'Kieswerk, Steinbruch, Baustoffhandel'],
    ['holz', 'Holz', 'Sägewerk, Holzhandel'],
    ['pflanzen', 'Pflanzen und Saatgut', 'Baumschule, Gärtnerei'],
    ['bau', 'Bauteile', 'Baustoffhandel, Baumarkt'],
    ['technik', 'Strom, Wasser und Wärme', 'Fachhandel'],
    ['fertig', 'Fertig zu kaufen', 'Möbel, Geräte, Ausstattung'],
    ['umbau', 'Umbau am Bestand', 'steht einzeln weiter unten'],
    ['klein', 'Kleinteile und Unterbau', 'Schrauben, Beschläge, Vlies, Farbe: stehen im Bauplan der einzelnen Dinge'],
  ];
  // which shop a row belongs to; the first that fits
  const WO = [
    ['erd', /^(Boden (abtragen|in Lagen|abfahren)|Füllboden|Mutterboden)/],
    [
      'pflanzen',
      /^(Stauden|Pflanze |Heckenpflanzen|Wildsträucher|Kletterrosen|Wasserpflanzen|Polsterstauden|Kräuter und Stauden|Saatgut|Rasensaat|Blumenwiesen|Sandthymian|Thymian|Lavendel|Clematis|Efeu|Farne|Tomatenpflanze|Jungpflanzen|Schilfpflanzen|Kübelpflanzen|Fetthenne)/,
    ],
    [
      'lose',
      /^(Kies|Wegekies|Dränagekies|Splitt|Wegesplitt|Schotter |Sand\b|Spielsand|Fugensand|Filtersand|Kabelsand|Erde\b|Kompost\b|Hügelerde|Kräutererde|Pflanzerde|Mulch|Rindenmulch|Feldsteine|Findlinge|Naturstein|Mauersteine|Decksteine|Hintermauerung|Blockstufen|Trittplatten|Trittstein|Uferstein|Sitzstein|Quellstein \d|Lesesteine|Gabionensteine|Bodenplatten|Gehwegplatten|Betonplatten|Antrittsplatte|Vogeltränke|Blähton|Lehm mit)/,
    ],
  ];
  // Loose goods come by the cubic metre, whatever they are for: [what the row begins with, its name on the order, cm where the row names no thickness]
  const LOSE = [
    [/^(?:Kies|Wegekies|Dränagekies) (\d+)[/–](\d+)/, 'Kies', 5],
    [/^(?:Splittbett|Wegesplitt|Splitt) (\d+)[/–](\d+)/, 'Splitt', 5],
    [/^Schotter (\d+)[/–](\d+)/, 'Schotter', 15],
    [/^(?:Rindenmulch|Mulch) oder Häcksel/, 'Rindenmulch oder Häcksel', 5],
    [/^Erde(?:,| und)/, 'Erde und Kompost', 5],
    [/^Kompost\b/, 'Kompost', 3],
  ];
  // „…, darunter Schotter“: 15 cm of it, as the building plan of the place says (gbau/gb_gelaende_werk.js)
  const UNTER = 15;
  const eins = v => Math.round(v * 10) / 10,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    euro = GBLISTE.geld,
    cm = v => String(eins(v)).replace('.', ',');
  const zahl = (v, einheit) =>
    /^(Stück|Satz|Paar|Bund)$/.test(einheit)
      ? String(Math.ceil(v - 1e-6))
      : v < 0.1
        ? GBLISTE.de(v, 2)
        : v < 100
          ? GBLISTE.de(v, 1)
          : String(Math.round(v));
  const schwer = kg => (kg >= 50 ? GBKAUF.kgText(kg) : ''),
    gramm = g => (g < 1000 ? Math.max(10, Math.round(g / 10) * 10) + ' g' : GBLISTE.de(g / 1000, 1) + ' kg');

  // ---------------- the perennials ----------------
  const GRAS = {
    chinaschilf: 'Chinaschilf',
    reitgras: 'Reitgras',
    lampenputzer: 'Lampenputzergras',
    federgras: 'Federgras',
    blauschwingel: 'Blauschwingel',
    farn: 'Farn',
  };
  const name = art => (GPBLDATEN.BEETE[art] || [])[0] || (GPBLDATEN.HEUTE[art] || {}).name || GRAS[art] || '';
  // the kinds of one bed, when it knows them: { kind: how many }
  const arten = B => {
    const A = B && B.extra && B.extra.arten;
    return A && typeof A === 'object' && Object.keys(A).length && Object.keys(A).every(name) ? A : null;
  };
  function stauden(L) {
    const M = new Map();
    for (const B of L) for (const [a, n] of Object.entries(arten(B) || {})) M.set(name(a), (M.get(name(a)) || 0) + n);
    return [...M].map(([k, n]) => ({ name: k, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'de'));
  }

  const bett = L =>
    stauden([].concat(L))
      .map(q => `${q.n} ${q.name}`)
      .join(', ');

  // ---------------- one row of the list → what goes on the order: [{ g, key, was, voll, menge, einheit, eur, kg, stueck, lang }] ----------------
  function balken(r, B, eur) {
    const [a, b] = [...r.q].sort((x, y) => x - y),
      holz = (/Eiche|Lärche|Robinie|Espe|Esche|Buche|Kastanie/.exec(r.bez) || [])[0] || (r.kat === 'Garten' || GBBDAT.balken(B.o) > 1 ? 'Lärche' : 'Fichte'), // prettier-ignore
      art = /rund|Ø|äste/i.test(r.bez) ? '' : a > 4 ? (b > 3 * a ? 'Bohle' : 'Kantholz') : b < 8 ? 'Latte' : 'Brett',
      was = `${art ? `${art} ${cm(a)} × ${cm(b)} cm` : `Rundholz Ø ${cm(b)} cm`}, ${holz}`;
    return [{ g: 'holz', was, menge: r.lfm, einheit: 'm', eur, kg: 0, stueck: r.n, lang: r.len }];
  }
  function lose(r, eur) {
    const e = LOSE.find(q => q[0].test(r.bez));
    if (!e || !/^(m²|m³|t)$/.test(r.einheit)) return null;
    const m = e[0].exec(r.bez),
      was = e[1] + (m[2] ? ` ${m[1]}/${m[2]}` : ''),
      dick = +((/(\d+(?:,\d+)?) cm(?! breit)/.exec(r.bez) || [])[1] || String(e[2])).replace(',', '.') / 100,
      t = GBKAUF.gewicht({ was: r.bez, menge: 1, einheit: 'm³' }),
      m3 = r.einheit === 'm³' ? r.m2 : r.einheit === 't' ? (r.m2 * 1000) / (t || 1700) : r.m2 * dick,
      L = [{ g: 'lose', was, menge: m3, einheit: 'm³', eur, kg: m3 * t, lose: true }];
    if (/darunter Schotter/.test(r.bez)) {
      // two stuffs in one row: its price goes by what each of them takes
      const u = (r.m2 * UNTER) / 100;
      L[0].eur = (eur * m3) / (m3 + u);
      L.push({
        ...L[0],
        was: 'Schotter 0/32',
        menge: u,
        eur: eur - L[0].eur,
        kg: u * GBKAUF.gewicht({ was: 'Schotter 0/32', menge: 1, einheit: 'm³' }),
      });
    }
    return L;
  }
  const ZWECK = / (?:für|zum|zur|unter|als|hinter|auf|an) .*$/;
  function sonst(r, B, eur, holz) {
    const g = (WO.find(q => q[1].test(r.bez)) || [])[0] || (holz ? 'holz' : r.kat === 'Versorgung' ? 'technik' : /^(Werkstatt|Ausstattung)$/.test(r.kat) ? 'fertig' : 'bau'), // prettier-ignore
      A = g === 'pflanzen' && /^Stauden im/.test(r.bez) && arten(B);
    // a bed that knows its kinds: each of them for itself
    if (A) {
      const n = Object.values(A).reduce((s, v) => s + v, 0) || 1;
      return Object.entries(A).map(([a, v]) => ({ g, was: name(a), topf: true, menge: v, einheit: 'Stück', eur: (eur * v) / n, kg: 0 })); // prettier-ignore
    }
    const topf = /^(?:Pflanze (.+)|(.+?)(?: im|,) 9-cm-Topf(?: \(.*\))?)$/.exec(r.bez),
      saat = /^(Rasensaat|Blumenwiesen-Saatgut).*?(\d+) g je m²/.exec(r.bez),
      was = topf ? topf[1] || topf[2] : r.bez;
    return [
      {
        g,
        was,
        topf: !!topf,
        basis: was.replace(ZWECK, ''),
        menge: r.m2,
        einheit: r.einheit,
        eur,
        kg: GBKAUF.gewicht({ was: r.bez, menge: r.m2, einheit: r.einheit }),
        gramm: saat ? +saat[2] * r.m2 : 0,
      },
    ];
  }

  // ---------------- all of them together ----------------
  function zusammen(L, o = {}) {
    const M = new Map();
    let alles = 0;
    const dazu = (q, wofuer, B) => {
      const k = [q.g, q.basis || q.was, q.einheit, q.topf ? 1 : 0].join('|'),
        z = M.get(k) || { g: q.g, basis: q.basis || q.was, voll: new Set(), menge: 0, einheit: q.einheit, eur: 0, kg: 0, stueck: 0, lang: 0, gramm: 0, lose: q.lose, topf: q.topf, fuer: new Map(), laengen: new Map() }; // prettier-ignore
      z.voll.add(q.was);
      for (const f of ['menge', 'eur', 'kg', 'stueck', 'gramm']) z[f] += q[f] || 0;
      z.lang = Math.max(z.lang, q.lang || 0);
      if (q.stueck) z.laengen.set(q.lang, (z.laengen.get(q.lang) || 0) + q.stueck);
      // (a raised bed takes the same board twice: one bed)
      if (wofuer && z.zuletzt !== B) z.fuer.set(wofuer, (z.fuer.get(wofuer) || 0) + 1);
      z.zuletzt = B;
      M.set(k, z);
    };
    for (const B of L) {
      if (!B || !B.list || GBDA.da(B)) continue; // (what stands there already is not bought)
      const R = GBLISTE.rows(B),
        n = B.facts.name;
      alles += GBLISTE.summe(B).alles;
      for (const r of [...R.holz, ...R.fl]) {
        const [eur, holz] = GBLISTE.preis(r, B.o);
        if (/^Mähen/.test(r.bez)) continue; // (work, nothing to buy)
        for (const q of r.q ? balken(r, B, eur) : lose(r, eur) || sonst(r, B, eur, holz)) dazu(q, n, B);
      }
      if (B.innen && B.innen.preis) dazu({ g: 'fertig', was: n, menge: 1, einheit: 'Stück', eur: B.innen.preis });
    }
    for (const q of o.pflanzen || []) {
      alles += q.eur;
      dazu({ g: 'pflanzen', was: q.name, menge: q.n, einheit: 'Stück', eur: q.eur });
    }
    for (const q of o.mehr || []) {
      alles += q.eur;
      dazu({ g: 'umbau', was: q.name, menge: 0, einheit: '', eur: q.eur });
    }
    const zeilen = [...M.values()].map(z => ({
        g: z.g,
        was: z.voll.size === 1 ? [...z.voll][0] : z.basis,
        menge: z.menge,
        einheit: z.einheit,
        dazu: z.stueck ? `${z.stueck} Stück, bis ${GBLISTE.de(z.lang, 2)} m` : z.gramm ? gramm(z.gramm) : z.topf ? '9-cm-Topf' : '', // prettier-ignore
        topf: z.topf,
        kg: z.kg,
        eur: Math.round(z.eur),
        lose: z.lose,
        fuer: [...z.fuer].sort((a, b) => b[1] - a[1]),
        laengen: [...z.laengen].sort((a, b) => b[0] - a[0]),
      })),
      gruppen = GRUPPEN.map(([id, nm, wo]) => {
        const Z = zeilen.filter(z => z.g === id).sort((a, b) => b.eur - a.eur || a.was.localeCompare(b.was, 'de'));
        return { id, name: nm, wo, zeilen: Z, eur: Z.reduce((s, z) => s + z.eur, 0), kg: Z.reduce((s, z) => s + z.kg, 0) }; // prettier-ignore
      }).filter(g => g.zeilen.length);
    // what the list counts and no row names
    const rest = Math.round(alles) - gruppen.reduce((s, g) => s + g.eur, 0);
    if (rest > 0) {
      const [id, nm, wo] = GRUPPEN.find(q => q[0] === 'klein');
      gruppen.push({ id, name: nm, wo, zeilen: [], eur: rest, kg: 0 });
    }
    // (a car trailer takes half a tonne: gbau/gb_kauf.js – what a whole garden needs comes by lorry)
    const F = GBKAUF.fracht(zeilen.filter(z => z.g === 'lose').map(z => ({ was: z.was.split(' (')[0], kg: z.kg, lose: z.lose }))); // prettier-ignore
    return {
      eur: Math.round(alles),
      kg: F.kg,
      fracht: F.fahrten > 4 ? `Erde, Kies und Steine wiegen zusammen etwa ${GBKAUF.kgText(F.kg)}: mit dem Lastwagen liefern lassen, was mehr als eine Tonne wiegt lose, den Rest in Säcken.` : F.text, // prettier-ignore
      gruppen,
    };
  }

  // ---------------- to read ----------------
  const wofuer = L => L.slice(0, 3).map(([n, k]) => (k > 1 ? `${n} (${k})` : n)).join(', ') + (L.length > 3 ? ` und ${L.length - 3} weitere` : ''), // prettier-ignore
    viel = z => (z.menge ? zahl(z.menge, z.einheit) + ' ' + z.einheit : '');
  function text(E) {
    const L = [`Alles zusammen, nach Händler: etwa ${euro(E.eur)}`];
    for (const g of E.gruppen) {
      L.push('', `  ${g.name}${g.eur ? ` – etwa ${euro(g.eur)}` : ''} (${g.wo})`);
      for (const z of g.zeilen) {
        const klammer = [z.dazu, schwer(z.kg)].filter(Boolean).join(', ');
        L.push(`    ${viel(z).padStart(10)}  ${z.was}${klammer ? ` (${klammer})` : ''}${z.eur ? ` – ${euro(z.eur)}` : g.id === 'fertig' ? ' – nicht mitgerechnet' : ''}`); // prettier-ignore
      }
    }
    if (E.fracht) L.push('', '  Anfahren: ' + E.fracht);
    return L.join('\n');
  }
  function tabelle(E) {
    const wiegt = E.gruppen.some(g => g.zeilen.some(z => schwer(z.kg))),
      n = wiegt ? 5 : 4;
    let h = `<table class="gb-ek"><thead><tr><th>Was</th><th class="z">Menge</th>${wiegt ? '<th class="z">Gewicht</th>' : ''}<th class="z">etwa</th><th>Wofür</th></tr></thead>`;
    for (const g of E.gruppen) {
      h += `<tbody><tr class="gb-ek-g"><td colspan="${n - 2}"><b>${g.name}</b> <span>${g.wo}</span></td><td class="z">${g.eur ? euro(g.eur) : '–'}</td><td></td></tr>`;
      // the perennials of many beds: one row with their sum, the kinds in columns below, the many first
      const T = g.zeilen.filter(z => z.topf).sort((a, b) => b.menge - a.menge),
        viele = T.length > 8,
        stk = z => Math.ceil(z.menge - 1e-6);
      if (viele)
        h +=
          `<tr class="gb-ek-t"><td>Stauden im 9-cm-Topf, ${T.length} Arten</td><td class="z">${T.reduce((s, z) => s + stk(z), 0)} Stück</td>${wiegt ? '<td></td>' : ''}<td class="z">${euro(T.reduce((s, z) => s + z.eur, 0))}</td><td class="gb-ek-f">Beete und Mauern</td></tr>` +
          `<tr><td colspan="${n}"><div class="gb-sorten">${T.map(z => `<span><b>${stk(z)}</b> ${esc(z.was)}</span>`).join('')}</div></td></tr>`;
      for (const z of viele ? g.zeilen.filter(z => !z.topf) : g.zeilen)
        h += `<tr><td>${esc(z.was)}</td><td class="z">${viel(z)}${z.dazu ? `<small>${esc(z.dazu)}</small>` : ''}</td>${wiegt ? `<td class="z">${schwer(z.kg)}</td>` : ''}<td class="z">${z.eur ? euro(z.eur) : '–'}</td><td class="gb-ek-f">${esc(wofuer(z.fuer))}</td></tr>`;
      h += '</tbody>';
    }
    return `${E.fracht ? `<p class="gb-ek-w">${esc(E.fracht)}</p>` : ''}${h}<tbody><tr class="gb-ek-s"><td colspan="${n - 2}">Zusammen</td><td class="z">${euro(E.eur)}</td><td></td></tr></tbody></table>`;
  }
  function pflanzen(L) {
    const E = zusammen(L).gruppen.find(g => g.id === 'pflanzen');
    if (!E) return '';
    const T = E.zeilen.filter(z => z.topf).sort((a, b) => b.menge - a.menge),
      R = E.zeilen.filter(z => !T.includes(z)),
      Z = [];
    if (T.length) Z.push(`Stauden für Beete und Mauern im 9-cm-Topf (${T.reduce((s, z) => s + Math.ceil(z.menge - 1e-6), 0)})`, ...T.map(z => `- ${zahl(z.menge, z.einheit)} × ${z.was}`)); // prettier-ignore
    if (R.length) Z.push(...(T.length ? [''] : []), 'Hecken, Saat und was sonst zu pflanzen ist', ...R.map(z => `- ${viel(z)}${z.dazu ? ` (${z.dazu})` : ''} ${z.was}`)); // prettier-ignore
    return Z.join('\n');
  }
  return { zusammen, stauden, bett, text, tabelle, pflanzen, euro, viel, schwer, wofuer, GRUPPEN };
})();
