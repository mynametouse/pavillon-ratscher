// natur-ordnung: seven shelves, every card of the catalogue has its place on one of them, nothing twice; the search understands everyday words, plurals and a
// slip of the finger; every tool has a sign and a sentence (gg/gg_ordnung.js – pure).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { GGORD } from '../../src/gg/gg_ordnung.js';
import { GGFAM } from '../../src/gg/gg_familie.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gg/gg_szenen_dinge.js';
import '../../src/gg/gg_alltag_dinge.js';

// the cards as the shelves hand them in (gg/gg_bibliothek.js, gg_zeichnen.js, gg_einrichten.js)
const VON = {
  bauten: ['Häuser', 'Anbauten', 'Sauna', 'Glashäuser', 'Offene Bauten'],
  ausstattung: ['Garten und Ausstattung'],
  gelaende: ['Gelände'],
  flaechen: ['Flächen und Beete'],
  hecken: ['Hecken und Zäune'],
  bach: ['Am Bach'],
  spass: ['Verrücktes'],
  stamm: ['Aus dem eigenen Stamm'],
  versorgung: ['Strom', 'Wasser', 'Wärme', 'Leitungen'],
};
const REGAL_VON = new Map(Object.entries(VON).flatMap(([r, G]) => G.map(g => [g, r])));
function karten() {
  const L = [];
  for (const T of GBKAT.TYPEN) {
    const regal = REGAL_VON.get(T.gruppe) || 'ausstattung',
      K =
        T.karten && T.karten.length ? T.karten.map(k => ({ id: T.id + ':' + k.id, name: k.name, text: k.text })) : [T];
    for (const k of K) L.push({ regal, id: k.id, art: 'bau', name: k.name, text: k.text || '', gruppe: '', typ: T });
  }
  for (const V of GBKAT.VORLAGEN)
    L.push({ regal: 'ecken', id: 'v:' + V.id, art: 'bau', name: V.name, text: V.text, such: V.such, gruppe: '' });
  for (const d of GGDATEN.DINGE)
    L.push({
      regal: 'einrichtung',
      id: d.id,
      art: 'moebel',
      name: d.name,
      text: d.text,
      such: d.such,
      gruppe: '',
      ding: d,
    });
  for (const e of L) e.platz = GGORD.platz(e);
  return L;
}
const pflanzen = () => {
  const f = new URL('../../dist/gartenplaner/pflanzen.json', import.meta.url);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).arten : [];
};

test('seven shelves at most, each with a sign, one short word and a longer name', () => {
  assert.ok(GGORD.FACH.length <= 8); // (V24: „Technik“)
  for (const f of GGORD.FACH) {
    assert.ok(f.name.length <= 8 && !/[ &]/.test(f.name), f.name);
    assert.ok(GGORD.ZEICHEN[f.id].includes('<'), f.id);
    assert.equal(GGORD.fachVon(f.regal), f.id);
  }
});

test('every card of the catalogue and every loose thing stands on a shelf in a named group', () => {
  const L = karten(),
    F = new Set(GGORD.FACH.map(f => f.id));
  assert.ok(L.length > 250, String(L.length));
  for (const e of L) {
    assert.ok(F.has(e.platz.fach), e.id);
    assert.ok(e.platz.gruppe, e.id);
  }
  // nothing falls into a group that only bears the catalogue's own words
  const NAMEN = new Set(Object.values(GGORD.GRUPPE).flatMap(G => Object.values(G)));
  const fremd = L.filter(e => e.regal !== 'ecken' && !NAMEN.has(e.platz.gruppe)).map(
    e => e.id + ' → ' + e.platz.gruppe
  );
  assert.deepEqual(fremd, []);
});

test('where one looks for it: some things by name', () => {
  const L = karten(),
    wo = name => L.filter(e => e.name === name).map(e => e.platz.fach + '/' + e.platz.gruppe);
  assert.deepEqual(wo('Badezuber'), ['bauten/Sauna und Baden']);
  // (v26-menue: fewer, larger groups; the rain barrel stands with the tanks it belongs to)
  assert.deepEqual(wo('Hochbeet'), ['wege/Beete und Wiesen']);
  assert.deepEqual(wo('Kiesweg'), ['wege/Wege und Plätze']);
  assert.deepEqual(wo('Sanfter Hügel').concat(wo('Rasenhügel')), ['wege/Zaun, Hecke, Mauer']);
  assert.deepEqual(wo('Gartentor'), ['wege/Zaun, Hecke, Mauer']);
  assert.deepEqual(wo('Naturteich'), ['wege/Teich und Bach']);
  assert.deepEqual(wo('Lagerfeuer'), ['dinge/Feuer und Küche']);
  assert.deepEqual(wo('Hängematte im Gestell'), ['dinge/Sitzen und Tische']);
  assert.deepEqual(wo('Schaukel'), ['dinge/Spiel und Spaß']);
  assert.deepEqual(wo('Tipi für Kinder'), ['dinge/Spiel und Spaß']);
  assert.deepEqual(wo('Regentonne'), ['technik/Wasser']);
  assert.deepEqual(wo('Insektenhotel'), ['dinge/Für Tiere']);
});

test('new topics are taken up without a change here: brook, fun, the own trunk, supply – and what nobody knows under its own name', () => {
  const p = e => GGORD.platz(e);
  assert.equal(
    p({ regal: 'bach', id: 'ufer-rad', art: 'bau', typ: { gruppe: 'Am Bach' }, gruppe: 'Einzelne Dinge' }).gruppe,
    'Teich und Bach'
  );
  assert.deepEqual(p({ regal: 'bach', id: 'v:bachplatz', art: 'bau', gruppe: 'Fertige Ecken am Bach' }).fach, 'ecken');
  assert.equal(
    p({ regal: 'spass', id: 'seilbahn', art: 'bau', typ: { gruppe: 'Verrücktes' } }).gruppe,
    'Spiel und Spaß'
  );
  // (v26-menue: what is made of one's own trunk stands with its kind – a table with the tables)
  assert.equal(
    p({ regal: 'stamm', id: 'baumtisch', art: 'bau', typ: { gruppe: 'Aus dem eigenen Stamm' } }).gruppe,
    'Sitzen und Tische'
  );
  assert.equal(p({ regal: 'versorgung', id: 'vs-modul', art: 'bau', typ: { gruppe: 'Strom' } }).gruppe, 'Strom');
  // (strings of lights from point to point come with the furniture, as cards of a type of the catalogue: gg/gg_dinge_kette.js)
  const kette = k => ({
    regal: 'einrichtung',
    id: 'lichterkette-frei:' + k,
    art: 'bau',
    typ: { gruppe: 'Garten und Ausstattung' },
    gruppe: 'Licht',
  });
  assert.equal(p(kette('birnen')).gruppe, 'Licht');
  assert.equal(p(kette('wimpel')).gruppe, 'Deko');
  assert.equal(p({ regal: 'bauten', id: 'jurte', art: 'bau', typ: { gruppe: 'Häuser' } }).gruppe, 'Häuser');
  assert.deepEqual(p({ regal: 'probe', regalName: 'Probe', id: 'x1' }), { fach: 'dinge', gruppe: 'Probe', rang: 80 });
});

// v26-menue: one card per kind; its variants are on the card (test/unit/v26_familie.test.mjs has the rest)
test('the same thing once: the straight pieces of the first time are gone from the shelf, what is drawn is one card per kind', () => {
  const L = karten().filter(e => e.platz.fach === 'wege'),
    G = GGORD.ordne(L),
    alle = G.flatMap(g => g.karten);
  assert.ok(alle.length <= 30, String(alle.length));
  assert.ok(!alle.some(e => GGFAM.alt(e)));
  for (const n of ['Weg', 'Beet', 'Zaun', 'Hecke', 'Mauer', 'Teich'])
    assert.equal(alle.filter(e => e.name === n).length, 1, n);
  assert.deepEqual(
    G.map(g => g.name),
    ['Wege und Plätze', 'Beete und Wiesen', 'Teich und Bach', 'Zaun, Hecke, Mauer']
  );
});

// natur-insekten
test('one insect hotel on the shelf: the finely made one; the one to build oneself is its other variant', () => {
  const alle = GGORD.ordne(karten().filter(e => e.platz.fach === 'dinge')).flatMap(g => g.karten),
    haus = alle.filter(e => /^insekten/.test(String(e.id)));
  assert.equal(haus.length, 1);
  assert.equal(String(haus[0].id), 'insektenhaus');
  assert.ok(haus[0].arten.some(e => String(e.id) === 'insektenhotel'));
});

test('outside a garden bench stands once, inside both kinds may come', () => {
  const D = karten().filter(e => e.platz.fach === 'dinge' && (!e.ding || e.ding.passt.includes('draussen')));
  const sitz = GGORD.ordne(D, 'draussen').find(g => g.name === 'Sitzen und Tische'),
    bank = sitz.karten.filter(e => e.name === 'Bank');
  assert.equal(bank.length, 1);
  assert.equal(bank[0].arten.filter(e => e.eigen === 'Gartenbank' || e.name === 'Gartenbank').length, 1);
});

test('the groups of a long shelf fit into its table of contents: at most nine', () => {
  const L = karten();
  for (const f of GGORD.FACH) {
    const D = L.filter(e => e.platz.fach === f.id);
    for (const ort of ['draussen', 'drinnen']) {
      const G = GGORD.ordne(
        D.filter(e => f.id !== 'dinge' || !e.ding || (ort === 'draussen') === e.ding.passt.includes('draussen')),
        ort
      );
      assert.ok(G.length <= 9, f.id + ' ' + G.length);
    }
  }
});

test('plants by what they are for', t => {
  const P = pflanzen();
  if (!P.length) return t.skip('no data in this checkout');
  const g = id => GGORD.pflanze(P.find(p => p.id === id));
  assert.equal(g('apfel-topaz'), 'obst');
  assert.equal(g('johannisbeere-rot'), 'beeren');
  assert.equal(g('gartenerdbeere'), 'beeren');
  assert.equal(g('tomate'), 'gemuese');
  assert.equal(g('kartoffel'), 'gemuese');
  assert.equal(g('thymian'), 'kraeuter');
  assert.equal(g('akelei'), 'blumen');
  assert.equal(g('winterlinde'), 'baeume');
  assert.equal(g('schlehe'), 'straeucher');
  assert.equal(g('wein-regent'), 'beeren'); // (v26-menue: grapes stand with the berries, a tile for two climbers is none)
  const n = {};
  for (const p of P) n[GGORD.pflanze(p)] = (n[GGORD.pflanze(p)] || 0) + 1;
  assert.ok(
    Object.values(n).every(v => v >= 3 && v <= 40),
    JSON.stringify(n)
  );
});

test('the picture on a tile is a card of that very group', () => {
  const L = karten(),
    P = pflanzen(),
    G = GGORD.GRUPPE.pflanzen;
  for (const [g, id] of Object.entries(GGORD.TITEL)) {
    // (natur-menue: „Bäume von heute“ have no picture of their own, their tile borrows one: 'art/id' – a plant of the data)
    if (id.includes('/')) {
      const [art, p] = id.split('/');
      assert.ok(art === 'pflanze' && (!P.length || P.some(q => q.id === p)), g + ': ' + id);
      continue;
    }
    const p = P.find(q => q.id === id);
    if (Object.values(G).includes(g)) assert.ok(!P.length || (p && G[GGORD.pflanze(p)] === g), g + ' ' + id);
    else
      assert.ok(
        L.some(e => e.id === id && e.platz.gruppe === g),
        g + ' ' + id
      );
  }
});

test('the search: everyday words, plurals, umlauts typed without, a slip of the finger', () => {
  const L = karten(),
    f = q => GGORD.finde(q, L).treffer.map(i => L[i].name);
  assert.equal(f('laube')[0], 'Laube mit Veranda');
  assert.ok(f('laube').includes('Gartenlaube'));
  // (among the first: a group shows no more than its first few cards)
  for (const w of ['Hütte', 'huette']) assert.ok(f(w).slice(0, 4).includes('Gartenlaube') && !f(w).includes('Laubhaufen'), f(w).slice(0, 6).join()); // prettier-ignore
  assert.ok(f('Stühle').includes('Holzstuhl') && f('stuehle').includes('Holzstuhl'));
  assert.ok(f('Zäune').includes('Lattenzaun'));
  assert.ok(f('weg').includes('Kiesweg') && f('Wege').includes('Kiesweg'));
  assert.ok(f('pool').includes('Badezuber'));
  assert.ok(f('Sofa').includes('Sofa aus Strohballen'));
  assert.ok(f('grillen').includes('Grillplatz'));
  assert.ok(f('mauer').includes('Trockenmauer') && f('Mauern').includes('Trockenmauer'));
  assert.ok(f('rosen').includes('Rosenbogen'));
  assert.ok(f('gemütlich abend').includes('Laterne am Schäferhaken'));
  assert.ok(f('Sitzgelegenheit').includes('Gartenbank') && f('Swimmingpool').includes('Badezuber'));
  assert.ok(f('Pflastersteine').includes('Natursteinweg') && f('Blumenbeet').includes('Staudenbeet'));
  // a short everyday word is not met inside another one („Klo“ in „Klotz“)
  assert.ok(!f('Klo').some(n => /klotz|klötz/i.test(n)), f('Klo').join());
  const t = GGORD.finde('Gewachshuas', L);
  assert.ok(t.treffer.map(i => L[i].name).includes('Gewächshaus') && t.statt === 'Gewächshaus', t.statt);
  assert.deepEqual(GGORD.finde('xqzzw', L), { treffer: [], statt: '' });
  assert.deepEqual(GGORD.finde('  ', L), { treffer: [], statt: '' });
});

// Words a family with a small garden types, collected 28.12.2026 (a homeowner, parents, a keeper of rabbits, a cyclist …). Before, the search found nothing or the
// wrong thing for a hundred of them („Gartenmauer“ → Gartenhaus, „Fische“ → Tisch). What each has to bring, not by a slip of the finger:
const WORT = {
  'Trampolin mit Netz': 'Trampolin Hüpfburg',
  Rutsche: 'Rutsche',
  Schaukel: 'Schaukel Kinderschaukel Nestschaukel',
  Sandkasten: 'Sandkasten Buddelkiste Sandkiste',
  Kletterkuppel: 'Klettergerüst Klettern',
  'Spielturm mit Rutsche': 'Spielturm Klettergerüst Spielplatz',
  Spielhaus: 'Spielhaus Kinderhaus',
  Wippe: 'Wippe',
  Planschbecken: 'Planschbecken',
  Aufstellpool: 'Pool Swimmingpool Schwimmbad Poolleiter',
  Badezuber: 'Whirlpool Jacuzzi',
  'Fußballtor mit Ball': 'Fußballtor Bolzplatz',
  Tischtennisplatte: 'Tischtennis Tischtennisplatte',
  Basketballkorb: 'Basketball Basketballkorb',
  Carport: 'Carport Garage Stellplatz Parkplatz',
  Kiesplatz: 'Zufahrt Hof Stellplatz',
  'Fahrradständer mit zwei Rädern': 'Fahrradständer Fahrrad Fahrradgarage Fahrradschuppen',
  'Mülltonnenbox für zwei': 'Mülltonne Mülltonnenbox Mülleimer Müll Vorgarten',
  Wäschespinne: 'Wäschespinne Wäscheleine',
  'Briefkasten mit Hausnummer': 'Briefkasten Hausnummer Klingel Vorgarten',
  Geräteschuppen: 'Gerätehaus Geräteschuppen Schuppen',
  Gartenlaube: 'Gartenhäuschen Gartenhütte',
  Blockbohlenhaus: 'Blockhaus Gartenhaus',
  Holzlager: 'Kaminholzregal Holzunterstand Brennholz',
  'Vordach am Haus': 'Terrassenüberdachung Terrassendach Überdachung',
  'Markise, ausgefahren': 'Markise Sonnenschutz',
  Sonnensegel: 'Sonnensegel Schatten',
  Strandkorb: 'Strandkorb',
  Hollywoodschaukel: 'Hollywoodschaukel Gartenschaukel',
  'Loungeecke mit Tisch': 'Loungemöbel Ecksofa Sofa',
  Liegestuhl: 'Sonnenliege Gartenliege',
  Holzstuhl: 'Gartenstuhl Metallstuhl Klappstuhl',
  Holztisch: 'Esstisch Gartentisch',
  Picknicktisch: 'Bierbank Biertisch',
  Gartenbank: 'Parkbank Gartenbank',
  Gasgrill: 'Grill Gasgrill Smoker',
  'Lehmofen für Brot und Pizza': 'Pizzaofen Gartenkamin',
  Außenküche: 'Outdoorküche Kühlschrank Theke',
  Feuerschale: 'Feuerschale Heizstrahler',
  Naturteich: 'Teich Schwimmteich Fische Gartenteich',
  Quellstein: 'Springbrunnen Wasserspiel Wasserfall',
  'Tank in der Erde': 'Zisterne Regenwasser',
  Regentonne: 'Regentonne Wassertonne Regenfass Dachrinne',
  Kiesfläche: 'Kiesstreifen Traufstreifen',
  Rasenhügel: 'Erdaushub',
  'Zapfstelle im Garten': 'Wasserhahn',
  Gartenschlauch: 'Gartenschlauch Schlauchwagen',
  Rasensprenger: 'Rasensprenger Sprinkler Bewässerung',
  'Tropfrohr im Beet': 'Tropfschlauch Bewässerung',
  Solarmodule: 'Solaranlage Balkonkraftwerk Photovoltaik',
  'Steckdose im Garten': 'Steckdose Wallbox',
  Stromerzeuger: 'Generator',
  Gartenlicht: 'Gartenbeleuchtung Solarleuchte Außenleuchte',
  'Wandleuchte, auf und ab': 'Bewegungsmelder Außenlampe',
  Trockenmauer: 'Gartenmauer Natursteinmauer Gabionen Palisaden Hangsicherung',
  'Stufen aus Schwellen': 'Gartentreppe Treppe',
  Kiesweg: 'Gartenweg Weg',
  Natursteinweg: 'Pflaster Rampe Rollstuhl',
  'Rasen mit Stahlkante': 'Rollrasen Rasenkante Beeteinfassung Kunstrasen',
  Blumenrasen: 'Liegewiese',
  Holzterrasse: 'WPC Dachterrasse Terrasse',
  Stabmattenzaun: 'Metallzaun Doppelstabmattenzaun Gartenzaun',
  'Sichtschutz aus Leisten': 'Sichtschutz Sichtschutzzaun Windschutz',
  Gartentor: 'Gartentor Hoftor',
  Schnitthecke: 'Hecke Thuja Kirschlorbeer Ligusterhecke',
  Blütenhecke: 'Rhododendron Flieder',
  Benjeshecke: 'Totholzhecke',
  'Buchs-Einfassung': 'Buchsbaum',
  'Rankgitter mit Clematis': 'Rankgitter Spalier Kletterpflanze Hopfen Fassadengrün',
  'Pflanzkübel mit Gräsern': 'Blumenkübel Pflanzkübel',
  Gewächshaus: 'Gewächshaus Folientunnel Tomatenhaus',
  'Bienenstock, zwei Zargen': 'Bienenkasten Imker',
  Nistkasten: 'Vogelhaus Fledermauskasten',
  Kaninchenstall: 'Kaninchenstall Hasenstall',
  Hundehütte: 'Hundehütte Zwinger',
  'Hühnerstall mit Sonnenklappe': 'Auslauf',
  Gartenzwerg: 'Statue Deko',
  Schubkarre: 'Bollerwagen',
  'Wärmepumpe, Außengerät': 'Wärmepumpe Luftwärmepumpe Klimaanlage Klimagerät Außengerät',
  Schäferwagen: 'Tiny',
  // v65-dinge: what stood on no shelf before, and words made of two
  'Einfahrt aus Betonpflaster': 'Einfahrt Pflaster Betonpflaster Garagenzufahrt Auffahrt Betonsteine Verbundpflaster',
  'Einfahrt aus Rasengittersteinen': 'Rasengittersteine Rasengitter Einfahrt',
  Klinkerweg: 'Klinker Klinkerpflaster Ziegelweg',
  'Gepflasterter Platz': 'Stellplatz Pflastersteine Hofpflaster',
  'Auto, geparkt': 'Auto PKW Parkplatz Stellplatz',
  Matschküche: 'Matschküche Spielküche Kinderküche',
  Sonnenuhr: 'Sonnenuhr Uhr',
  Vogelscheuche: 'Vogelscheuche',
  Slackline: 'Slackline Balancieren',
  Gartenschach: 'Gartenschach Schach Schachbrett',
  'Reck in drei Höhen': 'Reck Turnstange Klimmzugstange',
  Ampelschirm: 'Ampelschirm Schirmständer Sonnenschirm',
  Fahnenmast: 'Fahnenmast Fahne Flagge',
  Kreidetafel: 'Kreidetafel Tafel',
  'Hühnerstall mit Sonnenklappe': 'Hühnerhaus Hühnerstall',
  Schmetterlingsbeet: 'Schmetterlingshaus',
  'Thermometer und Hygrometer': 'Wetterstation Thermometer',
  Laubhaufen: 'Laubsauger Laubbläser',
  'Zwei Strahler für Baum und Hecke': 'Bodenleuchte Bodenstrahler',
  'Gartenbrunnen mit Pumpe': 'Trinkwasserbrunnen Brunnen',
  Freiluftkino: 'Bühne',
  Lattenzaun: 'Holzzaun',
};
test('what a family with a small garden asks for is found, and it is the thing that is meant', () => {
  const L = karten(),
    schlecht = [];
  let n = 0;
  for (const [name, W] of Object.entries(WORT))
    for (const w of W.split(' ')) {
      const r = GGORD.finde(w, L);
      n++;
      if (r.statt || !r.treffer.some(i => L[i].name === name))
        schlecht.push(`${w} → ${name}: ${r.statt} ${r.treffer.slice(0, 4).map(i => L[i].name).join(', ')}`);
    }
  assert.deepEqual(schlecht, []);
  assert.ok(n > 150, String(n));
  // of a plant the first half says which one: „Kirschbaum“, „Himbeersträucher“
  const P = pflanzen();
  if (!P.length) return;
  // (with the sentence that stands on the card, as in gg_bibliothek.js: the one of the chives names the „Apfelbäume“ it grows beneath)
  for (const p of P)
    L.push({
      regal: 'pflanzen',
      id: p.id,
      art: 'pflanze',
      name: p.name,
      text: [p.art, p.text].filter(Boolean).join(' – '),
      such: [p.art, p.sorte, (p.funktionen || []).join(' ')].join(' '),
      gruppe: '',
    });
  for (const [w, name] of [
    ['Apfelbaum', 'Apfel'],
    ['Kirschbäume', 'Süßkirsche'],
    ['Birnbaum', 'Birne'],
    ['Zwetschgenbaum', 'Zwetsche'],
    ['Himbeersträucher', 'Herbsthimbeere'],
    ['Johannisbeerstrauch', 'Rote Johannisbeere'],
    ['Obstbaum', 'Birne'],
    ['Laubbaum', 'Winterlinde'],
  ]) {
    const r = GGORD.finde(w, L);
    assert.ok(r.treffer.some(i => L[i].name === name), w + ': ' + r.treffer.map(i => L[i].name).join(', '));
  }
  // (the plant that is named comes first, what only speaks of it after that)
  for (const [w, name] of [
    ['Apfelbaum', 'Apfel'],
    ['Nussbaum', 'Walnuss'],
  ])
    assert.equal(L[GGORD.finde(w, L).treffer[0]].name, name, w);
  // „Leiter“ is no „Leitung“, though both begin alike
  assert.ok(!GGORD.finde('Leiter', L).treffer.some(i => L[i].name.startsWith('Leitung')));
});

// (v65-dinge) A word made of two that no card bears: the thing that is meant comes first, and what only sounds like its last half stays away
test('a word made of two: the thing meant first, not what only sounds like it', () => {
  const L = karten(),
    P = pflanzen(),
    schlecht = [];
  for (const p of P)
    L.push({ regal: 'pflanzen', id: p.id, art: 'pflanze', name: p.name, text: p.satz, such: p.botanisch, gruppe: '' });
  for (const [w, erst, nie, hoechstens] of [
    ['Hühnerhaus', /^Hühnerstall/, /Holzhausen|Gartenhaus/, 3],
    ['Schmetterlingshaus', /^Schmetterlingsbeet/, /Holzhausen|Saunahaus/, 5],
    ['Wetterstation', /^Thermometer/, /Powerstation|Druckstation|Leimstation/, 3],
    ['Laubsauger', /Laubhaufen|Rechen|Besen/, /Schleifbank|Hocker/, 6],
    ['Federball', /Rasenfläche|Fußballtor|Tischtennis|Basketball/, /Schneeball|Stroh/, 6],
    ['Volleyball', /Rasenfläche|Fußballtor|Tischtennis|Basketball/, /Schneeball|Stroh/, 6],
    ['Bodenleuchte', /^Zwei Strahler/, /Bodenkissen|Matratze/, 12],
    ['Trinkwasserbrunnen', /^Trinkwasser|brunnen/, /Trittsteine|Bank/, 6],
    ['Boot', /steg|teich/i, /Brot/, 6],
    ['Bühne', /Freiluftkino|terrasse|deck/i, /bahn/i, 6],
    ['Schirmständer', /schirm$/, /./, 0],
    ['Metallzaun', /zaun/, /tor$/, 20],
    ['Parkbank', /Bank|bank/, /Auto|Carport/, 20],
    ...(P.length ? [['Zwergkirsche', /kirsche/, /Gartenzwerg/, 12], ['Buchenhecke', /hecke/i, /Buche$/, 12]] : []), // prettier-ignore
  ]) {
    const r = GGORD.finde(w, L),
      N = r.treffer.map(i => L[i].name);
    if (r.statt || !N.length || !erst.test(N[0]) || (hoechstens && (N.some(n => nie.test(n)) || N.length > hoechstens)))
      schlecht.push(`${w}${r.statt ? ' ~' + r.statt : ''}: ${N.slice(0, 6).join(', ')}`);
  }
  assert.deepEqual(schlecht, []);
});

test('the search is not a flood: one word brings the things that are meant first and few others', () => {
  const L = karten(),
    f = q => GGORD.finde(q, L).treffer.map(i => L[i].name);
  const S = f('sauna');
  assert.ok(
    ['Saunahaus', 'Sauna mit Ruheveranda', 'Saunaplatz'].every(n => S.slice(0, 8).includes(n)),
    S.join()
  );
  assert.ok(S.length <= 16, String(S.length));
  for (const q of ['kies', 'bank', 'licht', 'teich', 'zaun', 'feuer'])
    assert.ok(f(q).length >= 3 && f(q).length <= 70, q + ' ' + f(q).length);
});

test('asked for by an old name a shelf opens at the right place', () => {
  for (const [id, z] of Object.entries(GGORD.ZIEL)) {
    assert.ok(GGORD.REGAL[id], id);
    const G = Object.values(GGORD.GRUPPE[GGORD.fachVon(id)] || {});
    if (z.gruppe) assert.ok(G.includes(z.gruppe), id + ' ' + z.gruppe);
  }
  for (const id of Object.keys(GGORD.REGAL)) assert.ok((GGORD.SPEIST[id] || ['dinge']).includes(GGORD.fachVon(id)), id);
});

test('every tool has a column, a sign, a name and one short sentence; an unknown one stands under its own name', () => {
  const S = new Set(GGORD.SPALTEN.map(s => s[0]));
  assert.equal(S.size, 3);
  for (const [id, w] of Object.entries(GGORD.WERKZEUG)) {
    // (v26-praxis: the sentence of a tool with parts is its title only – the parts stand below its name)
    assert.ok(S.has(w.s) && w.bild.includes('<') && w.name && w.satz.length > 8 && w.satz.length <= (w.teile ? 60 : 38), id);
  }
  assert.equal(GGORD.werkzeug('probe', 'Probe').name, 'Probe');
  assert.equal(GGORD.werkzeug('messen').name, 'Messen');
});

test('„Was ist neu?“: every picture a card names is in the library’s pictures (a card without one stands there empty)', async () => {
  const { readFileSync } = await import('node:fs'),
    lies = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8'),
    da = JSON.parse(lies('extra/garten-bilder/dist/gbau/bilder/index.json')),
    L = [...lies('src/gg/gg_neu.js').matchAll(/karte\('(\w+)', '([^']+)'\)/g)].map(m => m[1] + '-' + m[2]);
  assert.ok(L.length >= 2, 'cards with a picture of the library: ' + L.length);
  assert.deepEqual(
    L.filter(k => !da[k]),
    []
  );
});

// The planner's page in English: every card is called by its English name too (viz3/planer/naht_englisch.py puts it in front), and words that name the thing otherwise find it as well
test('the search in English: letterbox, rain barrel, climbing frame … bring the thing; in German those words mean nothing', async () => {
  const { UEBERSETZER } = await import('../../src/grund/sprache/uebersetzer.js'),
    EN = new URL('../../src/grund/sprache/en/', import.meta.url),
    tafel = Object.assign({}, ...readdirSync(EN).filter(f => f !== 'ohne.json').map(f => JSON.parse(readFileSync(new URL(f, EN), 'utf8')))),
    en = UEBERSETZER.baue(tafel, { offen: new Set() }),
    L = karten().map(e => ({ ...e, de: e.name, name: `${en(e.name)} ${e.name}`, text: [e.text, e.text && en(e.text)].filter(Boolean).join(' ') })),
    f = q => GGORD.finde(q, L).treffer.map(i => L[i].de);
  assert.ok(!f('letterbox').length && !f('trash can').length, 'a German page does not know them');
  globalThis.SPRACHE = { an: true };
  try {
    for (const [ding, worte] of Object.entries({
      'Briefkasten mit Hausnummer': 'letterbox|letter box|mailbox|postbox|house number',
      'Mülltonnenbox für zwei': 'bin|dustbin|rubbish bin|trash can',
      Kletterkuppel: 'climbing frame|climber',
      Sandkasten: 'sandpit|sandbox',
      'Fahrradständer mit zwei Rädern': 'bike rack|bike shed|bicycle',
      Wäschespinne: 'washing line|clothes line|rotary dryer',
      Regentonne: 'water butt|rain barrel',
      Hundehütte: 'dog kennel|doghouse',
      Geräteschuppen: 'shed|garden shed|tool shed',
      Kiesweg: 'path|garden path|gravel path',
      Natursteinweg: 'paving|paving slabs',
      Hochbeet: 'raised bed|vegetable patch',
      Rankgitter: 'trellis|climbing plant',
      Sonnenschirm: 'parasol|umbrella',
      Gartenbank: 'bench|garden bench',
      Rutsche: 'slide',
      Wippe: 'seesaw',
      Carport: 'carport',
    }))
      for (const w of worte.split('|')) {
        const n = f(w);
        assert.ok(n.some(q => q.startsWith(ding)), `${w}: ${ding} missing – ${n.slice(0, 5).join(', ')}`);
      }
  } finally {
    delete globalThis.SPRACHE;
  }
});
