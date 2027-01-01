// What offices, maps and laws say about a property, as lines for the printed sheet (viz3/src/grund/karte/steckbrief.js). Invented packets, no network.
//   node --test viz3/test/unit/planer_karte_steckbrief.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { KLIMA } from '../../src/grund/klima/klima.js';
import { RECHT } from '../../src/grund/klima/recht.js';
import { LAND } from '../../src/grund/karte/laender.js';
import { STECKBRIEF } from '../../src/grund/karte/steckbrief.js';

const RECHTECK = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], // prettier-ignore
  WEIMAR = { lat: 50.976, lon: 11.334, land: 'DE', bundesland: 'TH', hoehe: 214 },
  ALKIS = { was: 'Grenze, amtliche Flurstücke (ALKIS)', von: '© GDI-Th (Daten bearbeitet)', lizenz: 'dl-de/by-2-0', stand: '2026-12-28', link: '' }, // prettier-ignore
  HOEHEN = { was: 'Gelände', von: '© Mapterhorn, offene Geländemodelle der Länder', lizenz: 'offene Daten', stand: '', link: 'https://mapterhorn.com/attribution' }, // prettier-ignore
  garten = (o = {}) => ({ v: 1, id: 'g', name: 'Probe', ort: WEIMAR, grenze: RECHTECK(-20, -12.5, 20, 12.5), bestand: [], quellen: [ALKIS], ...o }), // prettier-ignore
  // the ground as a grid of metres round the property: z in centimetres
  boden = f => ({ x0: -30, y0: -30, schritt: 2, nx: 31, ny: 31, z: Array.from({ length: 961 }, (_, k) => Math.round(100 * f(-30 + 2 * (k % 31), -30 + 2 * Math.floor(k / 31)))) }), // prettier-ignore
  blatt = (o, mehr) => STECKBRIEF.blatt(garten(o), mehr),
  teil = (B, id) => (B.find(t => t.id === id) || { zeilen: [] }).zeilen,
  // the text of the line with that name in that part, '' when there is none
  zeile = (B, id, was) => teil(B, id).find(z => z.was === was),
  sagt = (B, id, was) => (zeile(B, id, was) || { text: '' }).text;

// ---------------- the form of every line ----------------
const LEHM = { art: 'lehm', ph: 6.5, quelle: 'Bodenkarte', kalk: true, nass: 'stau' },
  PLAN = { art: 'voll', nr: 'IX-45', name: 'Am Ufer', jahr: 1968, anteil: 1, plan: 'https://www.berlin.de/plan.pdf' },
  ALLES = {
    bestand: [
      { id: 'h', typ: 'haus', grundriss: RECHTECK(-5, -5, 5, 5), funktion: 'wohnhaus', tueren: [{ x: 0, y: -5, art: 'terrasse', geschaetzt: true }] }, // prettier-ignore
      { id: 'b1', typ: 'baum', x: 12, y: 8, krone: 6, hoehe: 9, gemessen: 2023 },
      { id: 'b2', typ: 'baum', x: -12, y: 8, krone: 4, hoehe: 5 },
      { id: 'k', typ: 'hecke', linie: [[-20, 12], [20, 12]], breite: 1, hoehe: 1.8 }, // prettier-ignore
      { id: 'z', typ: 'zaun', linie: [[-20, -12], [20, -12]], hoehe: 1.2 }, // prettier-ignore
      { id: 'w', typ: 'wasser', art: 'bach', linie: [[-30, -14], [30, -14]], breite: 1 }, // prettier-ignore
    ],
    umgebung: { flaechen: [{ typ: 'flaeche', art: 'acker', umriss: RECHTECK(21, -50, 90, 50) }] },
    gelaende: boden((x, y) => 0.1 * y),
    nass: { jahre: 100, stand: '2026-12-28', flaechen: [{ ab: 0.1, umriss: RECHTECK(-20, -12, -10, -6) }] },
    schutz: { stand: '2026-12-28', fehlt: [], gebiete: [{ art: 'lsg', name: 'Ilmaue', anteil: 1 }, { art: 'usg', name: '', anteil: 1 }, { art: 'wsg', name: '', zone: 'III', anteil: 1 }] }, // prettier-ignore
    bplan: { stand: '2026-12-28', plaene: [PLAN] },
    quellen: [ALKIS, HOEHEN],
  };
const KARTE = KLIMA.schaetze(WEIMAR);

function pruefe(B, wo) {
  assert.ok(Array.isArray(B), wo);
  const ids = B.map(t => t.id);
  assert.deepEqual(ids, STECKBRIEF.TEILE.filter(id => ids.includes(id)), `${wo}: the parts in their order, each once`); // prettier-ignore
  for (const t of B) {
    assert.ok(t.titel && t.zeilen.length, `${wo} ${t.id}: an empty part is left out`);
    assert.equal(new Set(t.zeilen.map(z => z.was)).size, t.zeilen.length, `${wo} ${t.id}: one name, one line`);
    for (const z of t.zeilen) {
      const hier = `${wo} ${t.id} „${z.was}“: ${z.text}`;
      assert.ok(z.was.length > 1 && z.was.length <= 24 && !/[:.]/.test(z.was), hier);
      assert.match(z.text, /^[\p{Lu}\d„−].*[.!?]$/su, hier);
      assert.doesNotMatch(z.text, /[<>{}]|undefined|NaN|null|\s\s|schraffiert|Zeig in der Liste|\b(euch|euer|eure)\b/, hier); // prettier-ignore
      assert.ok(Object.hasOwn(STECKBRIEF.ART, z.art), hier);
      if (z.quelle !== undefined) assert.ok(z.quelle && !/[<>{}]/.test(z.quelle), hier);
      for (const l of z.links || []) assert.ok(l.wort && /^https?:\/\/[^/]+\./.test(l.link) && /^[^/\s]+\.[^/\s]+$/.test(l.wo), `${hier} ${JSON.stringify(l)}`); // prettier-ignore
    }
  }
}

test('every line in every state: a short name, a sentence, where it comes from, and where to look on paper', () => {
  for (const land of Object.keys(LAND.NAME)) {
    const ort = { ...WEIMAR, bundesland: land };
    pruefe(STECKBRIEF.blatt(garten({ ...ALLES, ort }), { klima: KARTE, boden: LEHM }), land);
    pruefe(STECKBRIEF.blatt(garten({ ort })), land + ' bare');
  }
  // and most of the sentences are no longer than somebody likes to read
  const L = STECKBRIEF.blatt(garten(ALLES), { klima: KARTE, boden: LEHM }).flatMap(t => t.zeilen);
  assert.ok(L.length > 20 && L.length < 45, `${L.length} lines`);
  assert.ok(L.filter(z => z.text.length <= 200).length >= 0.8 * L.length, L.filter(z => z.text.length > 200).map(z => `${z.was} ${z.text.length}`).join(', ')); // prettier-ignore
});

test('an invented garden, one from abroad, one with nothing known: fewer lines, no trouble', () => {
  const ORDNER = new URL('../../planer/beispiele/', import.meta.url);
  for (const f of readdirSync(ORDNER).filter(f => f.endsWith('.json')))
    pruefe(STECKBRIEF.blatt(GRUND.lies(readFileSync(new URL(f, ORDNER), 'utf8')).paket), f);
  const nackt = { v: 1, ort: { lat: 50, lon: 11, hoehe: 0 }, grenze: RECHTECK(0, 0, 10, 10) };
  pruefe(STECKBRIEF.blatt(nackt), 'bare');
  const wien = STECKBRIEF.blatt({ ...nackt, ort: { lat: 48.2, lon: 16.37, land: 'AT', hoehe: 170 } });
  pruefe(wien, 'Vienna');
  assert.deepEqual([teil(wien, 'abstand'), teil(wien, 'gilt')], [[], []]);
  assert.match(sagt(wien, 'offen', 'Regeln vor Ort'), /nur für Deutschland.*Gemeinde/);
  for (const nichts of [null, undefined, {}, { ort: {}, grenze: [] }]) assert.deepEqual(STECKBRIEF.blatt(nichts), []);
});

// ---------------- the ground ----------------
test('how large, how long the border, and who says so', () => {
  const B = blatt();
  assert.equal(sagt(B, 'grund', 'Größe'), '1.000 m², an den weitesten Stellen 40 × 25 m. Die Grenze ist 130 m lang.');
  assert.equal(zeile(B, 'grund', 'Größe').art, 'gemessen'); // (reckoned from the outline: the register's own figure may differ by a little)
  assert.match(sagt(B, 'grund', 'Grenze'), /^Amtlich, .*Grenzsteine/);
  assert.equal(zeile(B, 'grund', 'Grenze').quelle, '© GDI-Th');
  // (turned by 30 degrees it is as long and as wide)
  const dreh = ([x, y]) => [x * 0.866 - y * 0.5, x * 0.5 + y * 0.866];
  assert.match(sagt(blatt({ grenze: RECHTECK(-20, -12.5, 20, 12.5).map(dreh) }), 'grund', 'Größe'), /40 × 25 m/);
  const hand = blatt({ quellen: [{ was: 'Grenze', von: 'von Hand gezeichnet', lizenz: '', stand: '', link: '' }] });
  assert.match(sagt(hand, 'grund', 'Grenze'), /^Von Hand gezeichnet, also nur ungefähr\./);
  assert.deepEqual([zeile(hand, 'grund', 'Größe').art, zeile(hand, 'grund', 'Grenze').art], ['geschaetzt', 'geschaetzt']); // prettier-ignore
  const gezogen = blatt({ quellen: [{ ...ALKIS, was: ALKIS.was + ', von Hand geändert' }] });
  assert.match(sagt(gezogen, 'grund', 'Grenze'), /^Amtlich, .*von Hand geändert/);
  const bild = blatt({ quellen: [{ ...ALKIS, was: 'Grenze, abgelesen von der Parzellarkarte' }] });
  assert.match(sagt(bild, 'grund', 'Grenze'), /^Vom amtlichen Kartenbild abgelesen, auf etwa 20 cm genau\./);
  assert.equal(zeile(blatt({ quellen: [] }), 'grund', 'Grenze'), undefined);
});

test('which way the ground falls', () => {
  const hang = f => zeile(blatt({ gelaende: boden(f), quellen: [ALKIS, HOEHEN] }), 'grund', 'Gefälle');
  assert.equal(hang((x, y) => 0.1 * y).text, 'Fällt nach Süden, etwa 10 %. Zwischen dem höchsten und dem tiefsten Punkt liegen 2,5 m. Das Grundstück liegt 214 m über dem Meeresspiegel.'); // prettier-ignore
  assert.match(hang((x, y) => 0.05 * (x - y)).text, /^Fällt nach Nordwesten, etwa 7 %/);
  assert.match(hang(x => 0.002 * x).text, /^Fast eben, nur 0,1 m Unterschied\./);
  // a dip in the middle falls nowhere
  assert.match(hang((x, y) => 0.004 * (x * x + y * y)).text, /^Uneben, /);
  assert.deepEqual([hang(() => 0).art, hang(() => 0).quelle], ['gemessen', HOEHEN.von]);
  assert.equal(zeile(blatt({ gelaende: boden(() => 0), quellen: [ALKIS, { ...HOEHEN, von: 'Terrain Tiles (Mapzen, AWS), EU-DEM' }] }), 'grund', 'Gefälle').art, 'geschaetzt'); // prettier-ignore
  assert.equal(zeile(blatt(), 'grund', 'Gefälle'), undefined);
  // (in the marshes one lives below it)
  const tief = h => sagt(blatt({ gelaende: boden(() => 0), ort: { ...WEIMAR, hoehe: h } }), 'grund', 'Gefälle');
  assert.deepEqual([tief(-2.4), tief(0)], ['Eben. Das Grundstück liegt 2 m unter dem Meeresspiegel.', 'Eben.']);
});

test('how much of it is built over: what lies across the border or twice counts once', () => {
  const haus = (id, g) => ({ id, typ: 'haus', grundriss: g }),
    B = blatt({ bestand: [haus('a', RECHTECK(-20, -5, -10, 5)), haus('b', RECHTECK(-15, -5, -5, 5)), haus('c', RECHTECK(15, 0, 25, 10))] }); // prettier-ignore
  assert.equal(sagt(B, 'grund', 'Bebaut'), '200 m² (20 %), Gebäude: 3. Für Garten und Wege bleiben 800 m².');
  assert.equal(sagt(blatt(), 'grund', 'Bebaut'), 'Nichts, das ganze Grundstück ist frei.');
});

test('where the door to the garden looks, and that it is guessed as long as nobody has set it', () => {
  const tuer = (x, y, mehr) => zeile(blatt({ bestand: [{ id: 'h', typ: 'haus', grundriss: RECHTECK(-5, -5, 5, 5), tueren: [{ x: 9, y: 9, art: 'haustuer' }, { x, y, art: 'terrasse', ...mehr }] }] }), 'grund', 'Terrassentür'); // prettier-ignore
  assert.match(tuer(1, -5).text, /^Nach Süden\. .*Sonne/);
  assert.match(tuer(-5, 1).text, /^Nach Westen\. .*(Nachmittag|abends)/);
  assert.match(tuer(1, 5).text, /^Nach Norden\. /);
  assert.deepEqual([tuer(5, 0).art, tuer(5, 0, { geschaetzt: true }).art], ['gemessen', 'geschaetzt']);
  assert.equal(tuer(5, 0, { weg: true }), undefined);
  // (clockwise outlines come from files)
  const rueck = blatt({ bestand: [{ id: 'h', typ: 'haus', grundriss: RECHTECK(-5, -5, 5, 5).reverse(), tueren: [{ x: 1, y: -5, art: 'terrasse' }] }] }); // prettier-ignore
  assert.match(sagt(rueck, 'grund', 'Terrassentür'), /^Nach Süden\./);
});

// ---------------- what is there ----------------
test('trees, shrubs and hedges, fences: how many, how high, and what of it was measured', () => {
  const B = blatt(ALLES);
  assert.equal(sagt(B, 'bestand', 'Bäume'), '2, der höchste ist 9 m hoch. Ihre Kronen reichen über 4 % der Fläche. Vom Flugzeug aus gemessen: 1.'); // prettier-ignore
  assert.equal(zeile(B, 'bestand', 'Bäume').art, 'geschaetzt');
  assert.equal(sagt(B, 'bestand', 'Hecke'), '40 m, bis 1,8 m hoch.');
  const hecke = (y, hoehe) => ({ typ: 'hecke', linie: [[-9, y], [9, y]], breite: 1, hoehe }); // prettier-ignore
  assert.equal(sagt(blatt({ bestand: [hecke(1, 1.2), hecke(4, 2)] }), 'bestand', 'Hecken zusammen'), '36 m, bis 2 m hoch.'); // prettier-ignore
  assert.match(sagt(B, 'bestand', 'Zäune und Mauern'), /^Zaun: 40 m\./);
  const einer = blatt({ bestand: [ALLES.bestand[1]] });
  assert.match(sagt(einer, 'bestand', 'Bäume'), /^Einer, 9 m hoch\./);
  assert.equal(zeile(einer, 'bestand', 'Bäume').art, 'gemessen');
  assert.deepEqual(teil(blatt(), 'bestand'), []);
});

// ---------------- the weather ----------------
test('climate: the sentences of the planner, one matter to a line, and the height of the sun', () => {
  const B = blatt({}, { klima: KARTE }),
    S = KLIMA.saetze(KARTE);
  assert.equal(sagt(B, 'wetter', 'Winter'), S[0]);
  assert.equal(sagt(B, 'wetter', 'Frost'), S.slice(1, 3).join(' '));
  assert.equal(sagt(B, 'wetter', 'Regen'), S[3]);
  assert.equal(zeile(B, 'wetter', 'Winter').art, 'geschaetzt');
  // at 51 degrees north: 90 − 51 + 23.4 and 90 − 51 − 23.4 degrees; a fence of 2 m then throws a shadow of 2 / tan 15.6
  assert.equal(sagt(B, 'wetter', 'Sonne'), 'Mittags steht sie im Sommer 62° hoch, im Winter nur 16°: Dann wirft ein 2 m hoher Zaun 7,2 m Schatten.'); // prettier-ignore
  const sued = STECKBRIEF.blatt({ ...garten(), ort: { lat: -33.9, lon: 18.4, land: 'ZA', hoehe: 20 } });
  assert.match(sagt(sued, 'wetter', 'Sonne'), /im Sommer 80° hoch, im Winter nur 33°/);
  assert.equal(teil(blatt(), 'wetter').length, 1); // (no climate: only the sun, which nobody has to measure)
});

// ---------------- soil and water ----------------
test('the soil, whose word it is, and what it wants', () => {
  const s = b => zeile(blatt({}, { boden: b }), 'boden', 'Bodenart');
  assert.match(s(LEHM).text, /^Lehmboden, kalkhaltig, pH 6,5: Hält Wasser und Nährstoffe gut\./);
  assert.match(s(LEHM).text, /Die Karte kennt nur die Gegend/);
  assert.deepEqual([s(LEHM).art, s({ art: 'sand', quelle: 'Fingerprobe' }).art, s({ art: 'ton', quelle: 'SoilGrids' }).art, s({ art: 'ton' }).art], ['amtlich', 'gemessen', 'geschaetzt', 'geschaetzt']); // prettier-ignore
  assert.doesNotMatch(s({ art: 'sand', quelle: 'Fingerprobe' }).text, /Die Karte/);
  assert.match(sagt(blatt({}, { boden: LEHM }), 'boden', 'Nässe'), /Nach langem Regen steht hier oft Wasser/);
  assert.match(sagt(blatt(), 'offen', 'Bodenart'), /drei Handgriffen/);
  assert.equal(zeile(blatt({}, { boden: LEHM }), 'offen', 'Bodenart'), undefined);
});

test('heavy rain: how much of the property, and on which side; where there is no map it is asked for', () => {
  const B = blatt(ALLES);
  assert.match(sagt(B, 'boden', 'Starkregen'), /^Auf 60 m² deines Grundstücks \(6 %\) steht Wasser, 10 bis 30 cm hoch\. .*im Südwesten.*in 100 Jahren/); // prettier-ignore
  assert.equal(zeile(B, 'boden', 'Starkregen').art, 'amtlich');
  assert.match(sagt(blatt({ nass: { jahre: 100, flaechen: [] } }), 'boden', 'Starkregen'), /^Auf deinem Grundstück steht nirgends mehr als 10 cm Wasser\./); // prettier-ignore
  assert.match(sagt(blatt(), 'offen', 'Starkregen'), /Gemeinde/);
  const by = blatt({ ort: { ...WEIMAR, bundesland: 'BY' } });
  assert.match(sagt(by, 'offen', 'Starkregen'), /^Für Bayern gibt es diese Karte noch nicht/);
  assert.equal(zeile(by, 'offen', 'Starkregen').links[0].wo, 'lfu.bayern.de');
  assert.equal(zeile(by, 'boden', 'Starkregen'), undefined);
});

test('water that runs by, and how far off it is', () => {
  const fern = y => blatt({ umgebung: { wasser: [{ typ: 'wasser', art: 'graben', linie: [[-50, y], [50, y]] }] } }); // prettier-ignore
  assert.equal(sagt(blatt(ALLES), 'boden', 'Gewässer'), 'Ein Bach, direkt an der Grenze.');
  assert.equal(sagt(fern(-20), 'boden', 'Gewässer'), 'Ein Graben, etwa 8 m neben dem Grundstück.');
  assert.equal(zeile(fern(-90), 'boden', 'Gewässer'), undefined);
  assert.match(sagt(blatt(ALLES), 'gilt', 'Gewässerrand'), /5 m breiter Randstreifen.*§ 38/);
  assert.equal(zeile(fern(-40), 'gilt', 'Gewässerrand'), undefined);
  // a pond of one's own hides no brook, and has no such strip itself
  const teich = { typ: 'wasser', art: 'teich', umriss: RECHTECK(0, 0, 4, 3) },
    beides = blatt({ bestand: [teich, ALLES.bestand[5]] });
  assert.equal(sagt(beides, 'boden', 'Gewässer'), 'Ein Teich, auf dem Grundstück. Ein Bach, direkt an der Grenze.');
  assert.deepEqual([!!zeile(beides, 'gilt', 'Gewässerrand'), !!zeile(blatt({ bestand: [teich] }), 'gilt', 'Gewässerrand')], [true, false]); // prettier-ignore
});

// ---------------- what holds here ----------------
test('protected areas: in, half in, none, and nobody could tell', () => {
  const B = blatt(ALLES);
  assert.match(
    sagt(B, 'gilt', 'Naturschutz'),
    /^Liegt im Landschaftsschutzgebiet „Ilmaue“: Für Bauten.*Naturschutzbehörde/
  );
  assert.equal(zeile(B, 'gilt', 'Naturschutz').links[0].wo, 'gesetze-im-internet.de');
  assert.match(sagt(B, 'boden', 'Hochwasser'), /^Liegt im Überschwemmungsgebiet: /);
  assert.match(sagt(B, 'gilt', 'Wasserschutz'), /^Liegt im Wasserschutzgebiet, Zone III: /);
  const halb = blatt({ schutz: { fehlt: [], gebiete: [{ art: 'lsg', name: 'Ilmaue', anteil: 0.4, flaechen: [{ umriss: RECHTECK(4, -20, 40, 20) }] }] } }); // prettier-ignore
  assert.match(sagt(halb, 'gilt', 'Naturschutz'), /^Zum Teil im Landschaftsschutzgebiet „Ilmaue“: Etwa 40 % deines Grundstücks gehören dazu, vor allem der Osten\./); // prettier-ignore
  const frei = blatt({ schutz: { fehlt: [], gebiete: [] } });
  for (const [id, was] of [['gilt', 'Naturschutz'], ['gilt', 'Wasserschutz'], ['boden', 'Hochwasser']]) assert.match(sagt(frei, id, was), /^Nein, /); // prettier-ignore
  assert.equal(zeile(frei, 'offen', 'Naturschutz'), undefined);
  // one kind that no map could tell is asked for, the others are told
  const offen = blatt({ schutz: { fehlt: ['lsg', 'usg'], gebiete: [] } });
  assert.match(sagt(offen, 'gilt', 'Naturschutz'), /^Nein, /);
  assert.match(sagt(offen, 'offen', 'Landschaftsschutz'), /Naturschutzbehörde/);
  assert.match(sagt(offen, 'offen', 'Hochwasser'), /Wasserbehörde/);
  assert.equal(zeile(offen, 'boden', 'Hochwasser'), undefined);
  // … and without any answer all of it
  for (const was of ['Naturschutz', 'Hochwasser', 'Wasserschutz']) assert.ok(sagt(blatt(), 'offen', was), was);
  assert.deepEqual(teil(blatt(), 'gilt').map(z => z.was), ['Gartenhaus', 'Zaun', 'Pool', 'Erdarbeiten', 'Hecken schneiden']); // prettier-ignore
});

test('development plans: which, since when, where to read them; the states without a service ask the office', () => {
  const be = (...plaene) => blatt({ ort: { ...WEIMAR, bundesland: 'BE' }, bplan: { stand: '2026-12-28', plaene } }),
    z = zeile(be(PLAN), 'gilt', 'Bebauungsplan');
  assert.match(z.text, /^Bebauungsplan IX-45 „Am Ufer“, gilt seit 1968: Er kann festlegen, .*steht im Plan\.$/);
  assert.deepEqual(z.links, [{ wort: 'Plan ansehen', link: PLAN.plan, wo: 'berlin.de' }]);
  assert.match(z.quelle, /Geoportal Berlin/);
  const zwei = be(PLAN, { ...PLAN, nr: '4-61', name: '', neu: true, jahr: 2024 });
  assert.match(sagt(zwei, 'gilt', 'Zweiter Plan'), /^Bebauungsplan 4-61, in Arbeit seit 2024: .*zurückstellen/);
  const drei = teil(be(PLAN, { ...PLAN, nr: 'IX-A', name: '' }), 'gilt').filter(z => /plan/i.test(z.was));
  assert.deepEqual(drei.map(z => z.was), ['Bebauungsplan', 'Zweiter Plan']); // prettier-ignore
  assert.match(drei[1].text, /^Bebauungsplan IX-A, gilt seit 1968\.$/); // (what a plan is stands with the first)
  assert.match(sagt(be(), 'gilt', 'Bebauungsplan'), /^Keiner in der Karte des Landes\. .*§ 34 Baugesetzbuch/);
  assert.match(sagt(blatt(), 'offen', 'Bebauungsplan'), /Bauamt/);
  assert.equal(zeile(be(PLAN), 'offen', 'Bebauungsplan'), undefined);
});

test('when hedges may be cut', () => {
  assert.match(sagt(blatt(), 'gilt', 'Hecken schneiden'), /^Vom 1\. März bis 30\. September nur in Form/);
  assert.equal(zeile(blatt(), 'gilt', 'Hecken schneiden').quelle, '§ 39 Abs. 5 BNatSchG');
});

test('what needs no permit, and what the tables do not know', () => {
  assert.match(sagt(blatt(), 'gilt', 'Gartenhaus'), /bis 30 m² Grundfläche/);
  assert.match(sagt(blatt(), 'gilt', 'Zaun'), /bis 2 m Höhe ohne Genehmigung/);
  assert.equal(zeile(blatt(), 'offen', 'Genehmigung'), undefined);
  const hh = blatt({ ort: { ...WEIMAR, bundesland: 'HH' } });
  assert.equal(zeile(hh, 'gilt', 'Zaun'), undefined);
  assert.equal(sagt(hh, 'offen', 'Genehmigung'), 'Ob du für Zaun, Pool und Erdarbeiten eine Genehmigung brauchst, sagt das Bauamt.'); // prettier-ignore
});

// ---------------- distances ----------------
test('how far from the border: the same distances stand together, each with its paragraph', () => {
  const land = l => blatt({ ort: { ...WEIMAR, bundesland: l } }),
    th = land('TH');
  assert.equal(th.find(t => t.id === 'abstand').titel, 'Abstand zur Grenze in Thüringen');
  // every state as its law table has it, step by step (the numbers read once more against recht_pflanzen.js, not taken from the program)
  const OFFEN = ' Das ist noch nicht ganz am Gesetzestext geprüft.',
    INNEN = ' Innerorts genügt oft weniger.',
    MEHR = 'Bis 1 m Höhe: 0,25 m. Bis 1,5 m: 0,5 m. Bis 2 m: 0,75 m. Darüber: 0,75 m und dazu, was sie höher als 2 m ist.', // prettier-ignore
    [FLIEDER, HOCH] = ['0,5 m. Große wie Flieder und Forsythie: 1 m.', '1,5 m. Hochstämme und stark wachsende: 2 m.'],
    LINDE = '1,5 m. Stark wachsende wie die Birke: 2 m. Sehr große wie Linde und Eiche: 4 m.',
    SOLL = {
      BW: {
        Hecke: ['Bis 1,8 m Höhe: 0,5 m. Darüber: 0,5 m und dazu, was sie höher als 1,8 m ist. Innerorts bis 1,8 m Höhe: kein Abstand.', '§ 12 NRG'], // prettier-ignore
        Sträucher: ['Bis 1,8 m Höhe: 0,5 m. Bis 4 m: 2 m. Darüber: 3 m.' + INNEN + OFFEN, '§ 16 NRG'],
        Obstbäume: ['Bis 4 m Höhe: 2 m. Darüber: 3 m. Hochstämme und stark wachsende: 4 m.' + INNEN, '§ 16 NRG'],
        Bäume: ['Bis 4 m Höhe: 2 m. Darüber: 3 m. Stark wachsende wie die Birke: 4 m. Sehr große wie Linde und Eiche: 8 m.' + INNEN, '§ 16 NRG'], // prettier-ignore
      },
      BY: { 'Bäume, Sträucher, Hecken': ['Bis 2 m Höhe: 0,5 m. Darüber: 2 m.', 'Art. 47 AGBGB'] },
      BE: {
        Hecke: ['Bis 2 m Höhe: 0,5 m. Darüber: 1 m.', '§ 28 NachbG Bln'],
        Sträucher: ['0,5 m.', '§ 27 NachbG Bln'],
        Obstbäume: ['1 m. Hochstämme und stark wachsende: 1,5 m.' + OFFEN, '§ 27 NachbG Bln'],
        Bäume: ['1,5 m. Sehr große wie Linde und Eiche: 3 m.' + OFFEN, '§ 27 NachbG Bln'],
      },
      // (there the height counts that a plant usually reaches: a small apple tree is not free)
      BB: {
        'Sträucher und Hecken': ['Bis 2 m üblicher Wuchshöhe: kein Abstand. Darüber: ein Drittel der Höhe.', '§ 37 BbgNRG'], // prettier-ignore
        Obstbäume: ['Bis 2 m üblicher Wuchshöhe: kein Abstand. Darüber: 2 m.', '§ 37 BbgNRG'],
        Bäume: ['Bis 2 m üblicher Wuchshöhe: kein Abstand. Darüber: 4 m.', '§ 37 BbgNRG'],
      },
      HE: {
        Hecke: ['Bis 1,2 m Höhe: 0,25 m. Bis 2 m: 0,5 m. Darüber: 0,75 m.', '§ 39 HNRG'],
        Sträucher: [FLIEDER, '§ 38 HNRG'],
        Obstbäume: [HOCH, '§ 38 HNRG'],
        Bäume: [LINDE, '§ 38 HNRG'],
      },
      NI: { 'Bäume, Sträucher, Hecken': ['Bis 1,2 m Höhe: 0,25 m. Bis 2 m: 0,5 m. Bis 3 m: 0,75 m. Bis 5 m: 1,25 m. Bis 15 m: 3 m. Darüber: 8 m.', '§ 50 NNachbG'] }, // prettier-ignore
      NW: {
        Hecke: ['Bis 2 m Höhe: 0,5 m. Darüber: 1 m.', '§ 42 NachbG NRW'],
        Sträucher: [FLIEDER, '§ 41 NachbG NRW'],
        Obstbäume: [HOCH, '§ 41 NachbG NRW'],
        Bäume: ['2 m. Sehr große wie Linde und Eiche: 4 m.', '§ 41 NachbG NRW'],
      },
      RP: { Hecke: [MEHR, '§ 45 LNRG'], Sträucher: [FLIEDER, '§ 44 LNRG'], Obstbäume: [HOCH, '§ 44 LNRG'], Bäume: [LINDE, '§ 44 LNRG'] }, // prettier-ignore
      SL: {
        Hecke: [
          'Bis 1 m Höhe: 0,25 m. Bis 1,5 m: 0,5 m. Darüber: 0,75 m.' + OFFEN,
          '§§ 48 ff. Saarl. Nachbarrechtsgesetz',
        ],
        Sträucher: [FLIEDER, '§§ 48 ff. Saarl. Nachbarrechtsgesetz'],
        Obstbäume: [HOCH + OFFEN, '§§ 48 ff. Saarl. Nachbarrechtsgesetz'],
        Bäume: [LINDE, '§§ 48 ff. Saarl. Nachbarrechtsgesetz'],
      },
      SN: { 'Bäume, Sträucher, Hecken': ['Bis 2 m Höhe: 0,5 m. Darüber: 2 m.', '§ 8 SächsNRG'] },
      ST: { 'Bäume, Sträucher, Hecken': ['Bis 1,5 m Höhe: 0,5 m. Bis 3 m: 1 m. Bis 5 m: 1,25 m. Bis 15 m: 3 m. Darüber: 6 m.', '§ 34 NbG'] }, // prettier-ignore
      SH: { 'Bäume, Sträucher, Hecken': ['Bis 1,2 m Höhe: kein Abstand. Darüber: ein Drittel der Höhe, für jeden Teil der Pflanze.', '§ 37 NachbG Schl.-H.'] }, // prettier-ignore
      TH: { Hecke: [MEHR, '§ 45 ThürNRG'], Sträucher: [FLIEDER, '§ 44 ThürNRG'], Obstbäume: [HOCH, '§ 44 ThürNRG'], Bäume: [LINDE, '§ 44 ThürNRG'] }, // prettier-ignore
    };
  for (const [l, soll] of Object.entries(SOLL)) {
    const ist = teil(land(l), 'abstand').filter(z => /Hecke|Sträucher|Obstbäume|Bäume|Pflanzen/.test(z.was));
    assert.deepEqual(Object.fromEntries(ist.map(z => [z.was, [z.text, z.quelle]])), soll, l);
  }
  // („ein Drittel“ is written out: true as long as the tables say so)
  for (const l of RECHT.LAENDER) for (const e of RECHT.regeln(l).grenzabstand) if (e.anteil) assert.equal(Math.round(300 * e.anteil.faktor), 100, l); // prettier-ignore
  // (inside a village Baden-Württemberg wants less, and some things nobody could check)
  assert.match(sagt(land('SN'), 'abstand', 'Außerdem'), /1 m für alle Anpflanzungen/);
  assert.match(sagt(th, 'abstand', 'Garage, Gartenhaus'), /3 m mittlere Wandhöhe/);
  assert.match(sagt(th, 'abstand', 'So wird gemessen'), /Mitte des Stammes/);
  assert.match(sagt(th, 'abstand', 'Wichtig'), /keine Zusage/);
  // three states have no such law
  for (const l of ['HB', 'HH', 'MV']) assert.match(sagt(land(l), 'abstand', 'Pflanzen'), /kein Nachbarrechtsgesetz/);
});

test('beside a field one plants further off', () => {
  assert.match(sagt(blatt(ALLES), 'abstand', 'Neben Feld und Wiese'), /doppelten Abstände/);
  assert.equal(zeile(blatt(), 'abstand', 'Neben Feld und Wiese'), undefined);
});

// ---------------- what no map knows ----------------
test('what no map knows stands there with the office to ask', () => {
  const o = l => blatt({ ort: { ...WEIMAR, bundesland: l } });
  for (const [was, amt] of [
    ['Leitungen im Boden', /Netzbetreiber/],
    ['Baumschutz', /Gemeinde/],
    ['Denkmalschutz', /Denkmalschutzbehörde/],
    ['Altlasten', /Bodenschutzbehörde/],
    ['Rechte anderer', /Grundbuch/],
    ['Grenzsteine', /Vermessungsamt/],
  ]) {
    // prettier-ignore
    assert.match(sagt(o('TH'), 'offen', was), amt);
    assert.equal(zeile(o('TH'), 'offen', was).art, 'fragen');
  }
  assert.match(sagt(o('TH'), 'offen', 'Rechte anderer'), /Baulastenverzeichnis/);
  assert.doesNotMatch(sagt(o('BY'), 'offen', 'Rechte anderer'), /Baulast/); // (Bavaria has none)
});

test('what a file brings along is no text of ours: no markup, no foreign links', () => {
  const B = blatt({
    quellen: [{ ...ALKIS, von: '<img src=x onerror=alert(1)>' }, HOEHEN],
    ort: { ...WEIMAR, bundesland: 'BE' },
    schutz: { fehlt: [], gebiete: [{ art: 'nsg', name: '<b>Moor</b>', anteil: 1 }] },
    bplan: { plaene: [{ art: 'voll', nr: '<i>1</i>', anteil: 1, plan: 'javascript:alert(1)' }] },
  });
  pruefe(B, 'foreign');
  assert.equal(zeile(B, 'gilt', 'Bebauungsplan').links, undefined);
});

// (the sources as a real packet names them, 28 December 2026, a public park)
test('who says so: only those who said that, and no longer than a line', () => {
  const Q = (was, von) => ({ was, von, lizenz: '', stand: '2026-12-28', link: '' }),
    B = STECKBRIEF.blatt(
      garten({
        bestand: [{ typ: 'strauch', x: 1, y: 1, krone: 2, hoehe: 3, gemessen: 2023 }],
        schutz: { stand: '2026-12-28', fehlt: [], gebiete: [] },
        quellen: [
          ALKIS,
          Q('Höhe von Bäumen (aus Luftbildern berechnet)', '© GeoBasis-DE/LGB, © Geoportal Berlin'),
          Q('Klima', 'Deutscher Wetterdienst und Nachbarn, Tageswerte der Wetterstationen (über NOAA GHCN-Daily), eigene Auswertung'), // prettier-ignore
          Q('Klima', 'Deutscher Wetterdienst, vieljährige Mittelwerte der Sonnenscheindauer'),
          Q('Schutzgebiete', '© GeoBasis-DE / BKG'),
          Q('Überschwemmungs- und Wasserschutzgebiete', 'WasserBLIcK/BfG und zuständige Behörden der Länder'),
        ],
      }),
      { klima: { ...KARTE, quelle: undefined } }
    );
  assert.equal(zeile(B, 'wetter', 'Winter').quelle, 'Deutscher Wetterdienst und Nachbarn');
  assert.equal(zeile(B, 'bestand', 'Sträucher').quelle, '© GeoBasis-DE/LGB, © Geoportal Berlin');
  assert.equal(zeile(B, 'gilt', 'Naturschutz').quelle, '© GeoBasis-DE / BKG');
  const bfg = 'WasserBLIcK/BfG und zuständige Behörden der Länder';
  assert.deepEqual([zeile(B, 'gilt', 'Wasserschutz').quelle, zeile(B, 'boden', 'Hochwasser').quelle], [bfg, bfg]);
});

test('a large estate takes no time', () => {
  const G = RECHTECK(-250, -200, 250, 200),
    bestand = Array.from({ length: 300 }, (_, i) => ({ id: 'b' + i, typ: 'baum', x: -240 + 24 * (i % 20), y: -180 + 24 * Math.floor(i / 20), krone: 9, hoehe: 12 })); // prettier-ignore
  const vor = performance.now();
  pruefe(blatt({ ...ALLES, grenze: G, bestand: [...ALLES.bestand, ...bestand] }), 'estate');
  assert.ok(performance.now() - vor < 1500, `${Math.round(performance.now() - vor)} ms`);
});
