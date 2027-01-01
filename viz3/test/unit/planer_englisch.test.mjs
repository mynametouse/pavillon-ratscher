// src/grund/sprache/uebersetzer.js (pure): what the program says in German becomes English on its way to the screen, by a table German sentence → English sentence
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { UEBERSETZER } from '../../src/grund/sprache/uebersetzer.js';
import { STANDORT } from '../../src/grund/klima/standort.js';
import { BPLAN } from '../../src/grund/karte/bplan.js';
import { BUNDNATUR } from '../../src/grund/karte/bundnatur.js';
import { BUNDWASSER } from '../../src/grund/karte/bundwasser.js';
import { saetzeAus } from '../../extra/planer-englisch/saetze.mjs';
import { pflanzensaetze } from '../../extra/planer-englisch/sammeln.mjs';

const mit = (tabelle, o) => UEBERSETZER.baue(tabelle, o);

test('a sentence of the table; the spaces around it stay, hard spaces do not matter', () => {
  const u = mit({ 'Ort suchen': 'Find a place', 'bis 3 m': 'up to 3 m' });
  assert.equal(u('Ort suchen'), 'Find a place');
  assert.equal(u('  Ort\n  suchen '), '  Find a place ');
  assert.equal(u('bis 3\u00a0m'), 'up to 3 m');
});
test('a sentence with gaps: what stands in them goes to its place in the English one', () => {
  const u = mit({
    'Fläche {f} m²': 'Area {f} m²',
    '{n} Bäume gefunden': 'Found {n} trees',
    'Garten in {ort}': 'Garden in {ort}',
  });
  assert.equal(u('Fläche 24 m²'), 'Area 24 m²');
  assert.equal(u('12 Bäume gefunden'), 'Found 12 trees');
  assert.equal(u('Garten in Weimar'), 'Garden in Weimar');
});
test('what stands in a gap is translated too', () => {
  const u = mit({ '{0} steht zu nah am {1}.': 'The {0} is too close to the {1}.', Terrasse: 'terrace', Zaun: 'fence' });
  assert.equal(u('Terrasse steht zu nah am Zaun.'), 'The terrace is too close to the fence.');
});
test('of several sentences with gaps the one that says most wins', () => {
  const u = mit({ '{0} Bäume': '{0} trees', '{0} alte Bäume': '{0} old trees', '{0} {1}': '{1} of {0}' });
  assert.equal(u('3 alte Bäume'), '3 old trees');
});
test('a gap may be empty', () => {
  const u = mit({ 'Weiter{0} planen': 'Go on planning{0}' });
  assert.equal(u('Weiter planen'), 'Go on planning');
});

test('numbers, money, days and times the English way, also where the table says nothing', () => {
  const u = mit({ 'Kosten {0}': 'Cost {0}', rund: 'about' });
  assert.equal(u('1.234,5 m²'), '1,234.5 m²');
  assert.equal(u('2,5 × 3,0 m'), '2.5 × 3.0 m');
  assert.equal(u('Kosten 1.200 €'), 'Cost €1,200');
  assert.equal(u('15 bis 40 €'), '€15 to 40');
  assert.equal(u('15–40 €'), '€15–40');
  assert.equal(u('27.12.2026'), '27 Dec 2026');
  assert.equal(u('3.12., 21:14'), '3 Dec, 21:14');
  assert.equal(u('27. Dezember 2026'), '27 December 2026');
  assert.equal(u('14:30 Uhr'), '14:30');
  assert.equal(u('8 Uhr'), '8:00');
  assert.equal(u('0,5 %'), '0.5%');
});
test('numbers of the table itself are written as they are there', () => {
  const u = mit({ 'ab 1.200 €': 'from €1,200', 'etwa {0} von 1.000': 'about {0} of 1,000' });
  assert.equal(u('ab 1.200 €'), 'from €1,200');
  assert.equal(u('etwa 1.500 von 1.000'), 'about 1,500 of 1,000');
});

test('two sentences in one text: each by itself', () => {
  const u = mit({
    'Der Garten ist gesichert.': 'The garden is saved.',
    '{n} Pflanzen fehlen noch.': '{n} plants are still missing.',
  });
  assert.equal(
    u('Der Garten ist gesichert. 3 Pflanzen fehlen noch.'),
    'The garden is saved. 3 plants are still missing.'
  );
});
test('parts side by side: dots, colons, commas, brackets, „und“', () => {
  const u = mit({
    Rasen: 'Lawn',
    Hecke: 'Hedge',
    Kosten: 'Cost',
    geschätzt: 'estimated',
    'im Schatten': 'in the shade',
  });
  assert.equal(u('Rasen · 24,5 m²'), 'Lawn · 24.5 m²');
  assert.equal(u('Kosten: 1.200 €'), 'Cost: €1,200');
  assert.equal(u('Rasen (geschätzt)'), 'Lawn (estimated)');
  assert.equal(u('Rasen, im Schatten'), 'Lawn, in the shade');
  assert.equal(u('Rasen und Hecke'), 'Lawn and hedge');
  assert.equal(u('3 × Hecke'), '3 × hedge');
});
test('a word at the beginning of a sentence or within it', () => {
  const u = mit({ 'im Schatten': 'in the shade', Terrasse: 'Terrace' });
  assert.equal(u('Im Schatten'), 'In the shade');
  assert.equal(u('die Terrasse'), 'the terrace');
  assert.equal(u('Die Terrasse'), 'The terrace');
});

test('marks inside a sentence (<b>, <kbd> …) belong to it', () => {
  const u = mit({
    'Klick auf <b>{0}</b>, dann in den Garten.': 'Click <b>{0}</b>, then into the garden.',
    Terrasse: 'Terrace',
    Rasen: 'Lawn',
  });
  assert.equal(u('Klick auf <b>Terrasse</b>, dann in den Garten.'), 'Click <b>Terrace</b>, then into the garden.');
  assert.equal(u('<b>Rasen</b>'), '<b>Lawn</b>');
});

test('what nobody has translated stays as it is and is noted, names and numbers are not', () => {
  const offen = new Set(),
    u = mit({ Rasen: 'Lawn', 'Garten in {ort}': 'Garden in {ort}' }, { offen });
  assert.equal(u('Hier fehlt noch etwas'), 'Hier fehlt noch etwas');
  assert.equal(u('Garten in Oberweißbach'), 'Garden in Oberweißbach');
  assert.equal(u('24 m²'), '24 m²');
  assert.equal(u('Lawn'), 'Lawn');
  assert.deepEqual([...offen], ['Hier fehlt noch etwas']);
});
test('English that comes back is left alone', () => {
  const u = mit({ Rasen: 'Lawn', '{0} m² Rasen': '{0} m² of lawn' });
  assert.equal(u(u('1.234,5 m² Rasen')), '1,234.5 m² of lawn');
});
test('sixteen thousand sentences: ten thousand texts in well under a second', () => {
  const T = {};
  for (let i = 0; i < 16000; i++)
    T[`Satz ${i} mit Wort${i % 700} und {0} im Garten${i % 90}`] = `Sentence ${i} with {0}`;
  const u = mit(T);
  u('x');
  const t0 = performance.now();
  for (let i = 0; i < 10000; i++) u(`Satz ${i} mit Wort${i % 700} und 3,5 im Garten${i % 90}`);
  assert.ok(performance.now() - t0 < 1500, `${performance.now() - t0} ms`);
  assert.equal(u('Satz 17 mit Wort17 und 3,5 im Garten17'), 'Sentence 17 with 3.5');
});
test('a sentence nobody has translated stays German as a whole', () => {
  const u = mit({ Terrasse: 'terrace' });
  assert.equal(u('Der Schuppen ist neu'), 'Der Schuppen ist neu');
  assert.equal(u('Die Terrasse'), 'The terrace');
});
test('a day without a year at the end of a text, an hour in a gap', () => {
  const u = mit({
    Mo: 'Mon',
    '{0}, {1} Uhr': '{0}, {1}',
    'Um {0} Uhr gingen die letzten.': 'The last ones left at {0}:00.',
  });
  assert.equal(u('Mo 1.6. · 17:10'), 'Mon 1 Jun · 17:10');
  assert.equal(u('Mo, 8 Uhr'), 'Mon, 8:00');
  assert.equal(u('Mo, 8:30 Uhr'), 'Mon, 8:30');
  assert.equal(u('Um 23 Uhr gingen die letzten.'), 'The last ones left at 23:00.');
  assert.equal(u('Um 23:15 Uhr gingen die letzten.'), 'The last ones left at 23:15.');
});
test('the name of a variety stays, words with a stroke between them are single ones', () => {
  const u = mit({ Apfel: 'Apple', Sonne: 'sun', Halbschatten: 'part shade', essbar: 'edible' });
  assert.equal(u('Apfel ‚Rebella‘'), 'Apple ‘Rebella’');
  assert.equal(u('Apfel ‚Große Grüne‘ · 2,5 m'), 'Apple ‘Große Grüne’ · 2.5 m');
  assert.equal(u('20,0 m · Sonne/Halbschatten · essbar'), '20.0 m · sun/part shade · edible');
  assert.equal(u('und/oder sonst'), 'und/oder sonst');
});
test('a name in quotation marks behind words the table knows', () => {
  const offen = new Set(),
    u = mit({ 'Zum Teil {im}': 'Partly {im}', 'im Schutzgebiet': 'in the protected area', '„{name}“': '“{name}”', 'Zone {z}': 'zone {z}', Teich: 'pond' }, { offen }); // prettier-ignore
  assert.equal(u('Zum Teil im Schutzgebiet „Musteraue“'), 'Partly in the protected area “Musteraue”');
  assert.equal(u('Zum Teil im Schutzgebiet „Lange Aue“, Zone III A'), 'Partly in the protected area “Lange Aue”, zone III A'); // prettier-ignore
  assert.equal(u('im Schutzgebiet „Teich“'), 'in the protected area “pond”');
  assert.equal(offen.size, 0, [...offen].join());
});

test('months and what goes with them: early, mid-, late, from … to', () => {
  const u = mit({ 'Blüte: {0}.': 'Flowering: {0}.', 'blüht {0}': 'flowers {0}', Zaun: 'fence' });
  assert.equal(u('Blüte: März–Mai.'), 'Flowering: March–May.');
  assert.equal(u('blüht Anfang März bis Mitte Oktober'), 'flowers early March to mid-October');
  assert.equal(u('Juni bis Oktober'), 'June to October');
  assert.equal(u('Von Juni bis Ende August'), 'From June to late August');
  assert.equal(u('Ende Mai bis Mitte Juli und Ende August 2027'), 'Late May to mid-July and late August 2027');
  assert.equal(u('ab Mitte Mai, Dezember'), 'from mid-May, December');
  assert.equal(u('Mai'), 'May');
  assert.equal(u('Maier'), 'Maier');
});
test('a sentence with a dash or a colon of its own behind another one', () => {
  const u = mit({
    Kiesweg: 'Gravel path',
    'Kies, der weich ausläuft – hell, trocken.': 'Gravel that fades out softly – pale and dry.',
    hell: 'bright',
    'Gas ist schwer: unten lüften': 'Gas is heavy: air it at the bottom',
  });
  assert.equal(
    u('Kiesweg – Kies, der weich ausläuft – hell, trocken.'),
    'Gravel path – Gravel that fades out softly – pale and dry.'
  );
  assert.equal(
    u('Kies, der weich ausläuft – hell, trocken. – Kiesweg'),
    'Gravel that fades out softly – pale and dry. – Gravel path'
  );
  assert.equal(u('Kiesweg: Gas ist schwer: unten lüften'), 'Gravel path: Gas is heavy: air it at the bottom');
});
test('a heading with its sum right behind it stays the heading', () => {
  const u = mit({ 'Teich und Bach': 'Pond and stream', Teich: 'Pond', 'Zaun, Hecke, Mauer': 'Fence, hedge, wall', Zaun: 'Fence', Hecke: 'Hedge' }); // prettier-ignore
  assert.equal(u('Teich und Bach<span>930 €</span>'), 'Pond and stream<span>€930</span>');
  assert.equal(u('Zaun, Hecke, Mauer<span>1.160 €</span>'), 'Fence, hedge, wall<span>€1,160</span>');
  assert.equal(u('Teich und Bach'), 'Pond and stream');
});

test('two gaps side by side: a number takes its unit along', () => {
  const u = mit({
    'bringt rund {0} {1} im Jahr': 'gives around {0} of {1} a year',
    Haselnüsse: 'hazelnuts',
    Äpfel: 'apples',
  });
  assert.equal(u('bringt rund 9 kg Haselnüsse im Jahr'), 'gives around 9 kg of hazelnuts a year');
  assert.equal(u('bringt rund 1,5 Äpfel im Jahr'), 'gives around 1.5 of apples a year');
});
test('a time behind a word', () => {
  const u = mit({ Tomaten: 'Tomatoes', Lavendel: 'Lavender', 'Bald: {0}': 'Soon: {0}' });
  assert.equal(u('Bald: Lavendel Anfang Juli, Tomaten Ende Juli'), 'Soon: Lavender early July, tomatoes late July');
});
test('a text of several lines (a list in <pre>): line by line, if the whole of it has no English', () => {
  const u = mit({ 'Dach und Wand': 'Roof and wall', Pfosten: 'Post', Holz: 'Timber' });
  assert.equal(u('Dach\n   und Wand'), 'Roof and wall');
  assert.equal(
    u('Holz\n  4 × Pfosten 7/7, 2,40 m\n\nMaier & Sohn\n'),
    'Timber\n  4 × post 7/7, 2.40 m\n\nMaier & Sohn\n'
  );
});
test('a very long list is translated as well', () => {
  const u = mit({ Kiefer: 'pine', Buche: 'beech', Weg: 'path', '{0} am {1}.': 'The {0} by the {1}.' }),
    L = n => Array.from({ length: n }, (_, i) => (i % 2 ? 'Kiefer ' : 'Buche ') + i).join(', ');
  assert.equal(u(L(300)).match(/[KB]\w+/g), null);
  const s = Array.from({ length: 700 }, (_, i) => (i % 2 ? 'Kiefer am Weg.' : 'Buche am Weg.')).join(' · ');
  assert.equal(u(s).slice(0, 47), 'The beech by the path. · The pine by the path. ');
  assert.equal(u(s).includes('Weg'), false);
});
test('an abbreviation ends no sentence, a dash in front of a line belongs to no word', () => {
  assert.deepEqual(
    UEBERSETZER.saetze('Stark: Sämling (z. B. ‘Bittenfelder’) oder so. Walnuss ‚Nr. 26 (Geisenheim)‘ trägt. Gut.'),
    ['Stark: Sämling (z. B. ‘Bittenfelder’) oder so.', 'Walnuss ‚Nr. 26 (Geisenheim)‘ trägt.', 'Gut.']
  );
  const u = mit({ Apfel: 'apple', Halbstamm: 'half-standard', 'Etwas dazunehmen': 'Add something' });
  assert.equal(u('- 2 × Apfel ‚Topaz‘, Halbstamm'), '- 2 × apple ‘Topaz’, half-standard');
  assert.equal(u('+ Etwas dazunehmen'), '+ Add something');
});
test('a year or a number with a decimal ends a sentence', () => {
  assert.deepEqual(
    UEBERSETZER.saetze('Schützt ab etwa 2029. Unter Bäumen liegt Schatten von 2,5. Gut. Am 3. Oktober.'),
    ['Schützt ab etwa 2029.', 'Unter Bäumen liegt Schatten von 2,5.', 'Gut.', 'Am 3. Oktober.']
  );
});
test('an area, a share or a price ends a sentence, too, unless the table knows both as one', () => {
  const u = mit({
    'Ganz zu sehen, {0} m².': 'All in view, {0} m².',
    'Rund {0} Stunden Pflege je Woche.': 'About {0} hours of care a week.',
    'Davon {0} %. Den Rest später.': '{0}% of it. The rest later.',
  });
  assert.equal(
    u('Ganz zu sehen, 43 m². Rund 2,5 Stunden Pflege je Woche.'),
    'All in view, 43 m². About 2.5 hours of care a week.'
  );
  assert.equal(u('Davon 80 %. Den Rest später.'), '80% of it. The rest later.');
});
test('a long list of pairs is translated to its end', () => {
  const u = mit({ Apfel: 'Apple', Buche: 'Beech', Kiefer: 'Pine', 'Zu eng ({0} m): {1}': 'Too close ({0} m): {1}' }),
    P = Array.from({ length: 40 }, (_, i) => `Apfel ‚A${i % 7}‘ und ${i % 2 ? 'Buche' : `Kiefer ‚K${i % 5}‘`}`);
  const t = u(`Zu eng (2,5 m): ${P.join(', ')}`);
  assert.equal(t.slice(0, 70), 'Too close (2.5 m): Apple ‘A0’ and pine ‘K0’, apple ‘A1’ and beech, app');
  assert.equal(t.match(/Apfel|Buche|Kiefer|‚|und/g), null);
});
test('the bracket at the end counts, not only the first one', () => {
  const u = mit({
    'Bäume (außer Obst), z. B. Linden': 'Trees (except fruit), e.g. limes',
    '§ 44 BGB': 'BGB, section 44',
  });
  assert.equal(
    u('Bäume (außer Obst), z. B. Linden (§ 44 BGB).'),
    'Trees (except fruit), e.g. limes (BGB, section 44).'
  );
});
test('one piece is no plural', () => {
  const u = mit({
    '{0} Stück': '{0} pieces',
    '{0} Pfosten mit {1}': '{0} posts with {1}',
    '{0} Liter': '{0} litres',
    Kies: 'gravel',
  });
  assert.deepEqual(['1 Stück', '11 Stück', '1 Pfosten mit Kies', '1,5 Liter', '1 Liter'].map(u), ['1 piece', '11 pieces', '1 post with gravel', '1.5 litres', '1 litre']); // prettier-ignore
});
test('a state keeps its capital in the middle of a sentence', () => {
  const u = mit({ Niedersachsen: 'Lower Saxony', 'Nordrhein-Westfalen': 'North Rhine-Westphalia', 'Rheinland-Pfalz': 'Rhineland-Palatinate', 'Mecklenburg-Vorpommern': 'Mecklenburg-Western Pomerania' }); // prettier-ignore
  assert.deepEqual(
    ['in Niedersachsen', 'in Nordrhein-Westfalen', 'in Rheinland-Pfalz', 'in Mecklenburg-Vorpommern'].map(u),
    ['in Lower Saxony', 'in North Rhine-Westphalia', 'in Rhineland-Palatinate', 'in Mecklenburg-Western Pomerania']
  );
});
test('a sentence of the table without its full stop, because something follows', () => {
  const u = mit({ 'Am Zaun reichen {0} m.': 'By the fence {0} m are enough.', 'Gebäude halten Abstand.': 'Buildings keep their distance.', '§ 6 BO': 'section 6 BO' }); // prettier-ignore
  assert.equal(u('Gebäude halten Abstand (§ 6 BO).'), 'Buildings keep their distance (section 6 BO).');
  assert.equal(u('Am Zaun reichen 0,5 m (§ 6 BO).'), 'By the fence 0.5 m are enough (section 6 BO).');
});
test('a month with its year, whatever stands around it', () => {
  const offen = new Set(), u = mit({ 'Luftbild {von}': 'Aerial photo {von}' }, { offen }); // prettier-ignore
  assert.equal(u('Luftbild März 2024 © GDI-Th, CC BY 4.0'), 'Aerial photo March 2024 © GDI-Th, CC BY 4.0');
  assert.deepEqual([...offen], []);
});
test('no space in front of the per cent sign, wherever the sentence comes from', () => {
  assert.equal(mit({ 'Verlust {0} % im Jahr': 'Loss {0} % a year' })('Verlust 2,4 % im Jahr'), 'Loss 2.4% a year');
});

test('what is collected for translating: the labels of a packed list, also with a family in front of the kind', () => {
  const L = saetzeAus("x('boden-eben:boeschung=Mit Böschung|boden-eben:mauer=Mauer rundum');", 'x.js').map(q => q.de);
  assert.deepEqual(L, ['Mit Böschung', 'Mauer rundum']);
});

test('what is collected for translating: the plants’ sentences as the planner shows them (STANDORT.WORTE makes them general)', () => {
  const L = pflanzensaetze().map(q => q.de);
  assert.ok(L.length > 2000, String(L.length));
  assert.deepEqual(
    L.filter(t => STANDORT.WORTE.some(([a]) => t.includes(a.trim()))),
    []
  );
  assert.ok(L.some(t => t.includes('Wo es spät noch friert, erfriert')));
});

test('a sentence with gaps that begins with a small letter in the table and with a capital on the page', () => {
  const offen = new Set(), u = mit({ 'winterhart bis {hart}': 'hardy to {hart}', 'passt zu {was}': 'suits {was}', Lehmboden: 'Loam soil', 'Passt hierher': 'Suits this place' }, { offen }); // prettier-ignore
  assert.equal(u('Winterhart bis −20 °C'), 'Hardy to −20 °C');
  assert.equal(
    u('Passt hierher: Winterhart bis −20 °C, passt zu Lehmboden.'),
    'Suits this place: Hardy to −20 °C, suits loam soil.'
  );
  assert.deepEqual([...offen], []);
});

test('a list whose entries have commas and an „und“ of their own: the longest pieces the table knows', () => {
  const offen = new Set(), u = mit({
    'Ein Garten am Wasser': 'A garden by the water',
    'Ein Garten, der vieles allein macht': 'A garden that looks after itself',
    'ein Teich': 'a pond',
    'eine Bank, die übers Wasser schaut': 'a bench that looks across the water',
    'eine Zinkwanne als kleiner Teich': 'a zinc tub as a small pond',
    'Beete mit Iris, Blutweiderich und Taglilien': 'beds of irises, purple loosestrife and daylilies',
    'hohes Gras bis ans Ufer': 'long grass right up to the bank',
    'Beete mit Stauden, die jedes Jahr von selbst wiederkommen': 'beds of perennials that come back by themselves every year',
    'eine Ecke für Igel und Kröten': 'a corner for hedgehogs and toads',
    Iris: 'Iris', Blutweiderich: 'Purple loosestrife', Taglilien: 'Daylilies', Kröten: 'Toads',
  }, { offen }); // prettier-ignore
  assert.equal(
    u(
      'Ein Garten am Wasser: ein Teich, eine Bank, die übers Wasser schaut, eine Zinkwanne als kleiner Teich, Beete mit Iris, Blutweiderich und Taglilien und hohes Gras bis ans Ufer.'
    ),
    'A garden by the water: a pond, a bench that looks across the water, a zinc tub as a small pond, beds of irises, purple loosestrife and daylilies and long grass right up to the bank.'
  );
  assert.equal(
    u(
      'Ein Garten, der vieles allein macht: Beete mit Stauden, die jedes Jahr von selbst wiederkommen und eine Ecke für Igel und Kröten.'
    ),
    'A garden that looks after itself: beds of perennials that come back by themselves every year and a corner for hedgehogs and toads.'
  );
  assert.deepEqual([...offen], []);
});
test('a gap does not reach over a colon, a dot or the next sentence when there is another way', () => {
  const u = mit({
    '{0} Löcher graben': 'Dig {0} holes',
    'weiter mit {0}. {1}': 'carry on with {0}. {1}',
    '{0} steht {1}.': '{0} stands {1}.',
    'Es fehlt {0}.': '{0} missing.',
    'Bei Frost steht die Pumpe.': 'In a frost the pump stands idle.',
    'warmes Wasser': 'warm water',
    Fehler: 'Error',
  });
  assert.equal(u('weiter mit 3. 9 Löcher graben'), 'carry on with 3. Dig 9 holes');
  assert.equal(u('Fehler: 9 Löcher graben'), 'Error: Dig 9 holes');
  assert.equal(u('Es fehlt warmes Wasser. Bei Frost steht die Pumpe.'), 'Warm water missing. In a frost the pump stands idle.'); // prettier-ignore
  assert.equal(u('9 Löcher graben'), 'Dig 9 holes');
});
test('a mark and what follows it without a space are two things: the number of a step, the kind on a card', () => {
  const u = mit({ '{0} Löcher graben': 'Dig {0} holes', Holz: 'Wood', 'Holz Hausen': 'Holz Hausen woodpile' });
  assert.equal(u('<i>3</i>9 Löcher graben'), '<i>3</i>Dig 9 holes');
  assert.equal(u('<i>Holz</i>0,43 × 0,54 m · 45 €'), '<i>Wood</i>0.43 × 0.54 m · €45');
});
test('a word of the table is translated even where an English sentence has it, too', () => {
  const u = mit({ '{0} {1} {2} Stickstoff.': '{0} {1} {2} nitrogen.', Stickstoff: 'Nitrogen', Sonne: 'Sun', essbar: 'edible', 'Essbar – Pilze': 'Mushrooms (essbar)' }); // prettier-ignore
  assert.equal(u('Sonne · essbar · Stickstoff'), 'Sun · edible · Nitrogen');
});
test('garage and pergola are no names; one kind of apostrophe', () => {
  const u = mit({ 'bis zur {0}': 'to the {0}', Garage: 'Garage', Schäferwagen: "Shepherd's hut", 'Bens Bank': "Ben's bench, the boys' hut" }); // prettier-ignore
  assert.equal(u('bis zur Garage'), 'to the garage');
  assert.equal(u('Garage'), 'Garage');
  assert.equal(u('Schäferwagen'), 'Shepherd’s hut');
  assert.equal(u('Bens Bank'), 'Ben’s bench, the boys’ hut');
});
test('whose data it is stands there in English, too, with every service that is asked about a plot', () => {
  // (step 3 is a small page: it loads klein.json and no other table)
  const T = JSON.parse(readFileSync(new URL('../../src/grund/sprache/en/klein.json', import.meta.url), 'utf8')),
    offen = new Set(),
    u = mit(T, { offen }),
    Q = [BUNDNATUR.QUELLE, BPLAN.quelle('BE'), BPLAN.quelle('MV'), ...['usg', 'wsg', 'hqs'].flatMap(art => ['BW', 'BY', 'TH'].map(l => BUNDWASSER.quelle(art, l)))]; // prettier-ignore
  for (const q of Q) {
    const satz = `${q.von}, ${q.lizenz}`; // (as step 3 writes it: planer/weiter.js)
    assert.notEqual(u(satz), satz, satz);
    assert.match(u(satz), new RegExp(q.lizenz.split(' ')[0] === 'Nutzungsvereinbarung' ? 'terms of use' : q.lizenz));
  }
  assert.deepEqual([...offen], []);
});
