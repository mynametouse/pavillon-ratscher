// v27-fenster: what the window „Waldgarten“ says and draws, without a page – lines, groups, numbers in words, plates, the section, the little pictures.
// Run: node --test viz3/test/unit/v27_waldgarten.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GGWALDREIN as R } from '../../src/gg/gg_waldgarten_rein.js';
import { GGWALDSCHNITT as S } from '../../src/gg/gg_waldgarten_schnitt.js';

const paar = (a, b, wirkung, staerke, satz, o = {}) => ({ a, b, wirkung, staerke, satz, wodurch: 'stickstoff', beleg: 'gut', ...o }),
  P = [
    paar('p:1', 'p:0', 'hilft', 0.8, 'Der Goumi gibt dem Apfel Stickstoff.'),
    paar('p:2', 'p:0', 'hilft', 0.4, 'Der Mulch vom Beinwell nährt den Apfel.'),
    paar('p:0', 'p:3', 'hilft', 0.3, 'Der Apfel gibt dem Bärlauch Schatten.'),
    paar('p:4', 'p:0', 'stoert', 0.9, 'Unter der Walnuss wächst der Apfel schlecht.'),
    paar('p:0', 'p:5', 'stoert', 0.2, 'Der Apfel nimmt der Kartoffel Licht.'),
    paar('p:0', 'p:6', 'hilft', 0.7, 'Beide Äpfel befruchten sich.', { beide: true }),
    paar('p:6', 'p:0', 'hilft', 0.7, 'Beide Äpfel befruchten sich.', { beide: true }),
    paar('p:7', 'p:0', 'neutral', 0.5, 'Tomate und Apfel kümmern sich nicht umeinander.'),
  ];

test('the lines: what is neutral has none, there and back between two is one, the strongest first, of the chosen one all', () => {
  const L = R.linien(P);
  assert.equal(L.length, 6);
  assert.ok(L.every((q, i) => !i || L[i - 1].kraft >= q.kraft));
  assert.equal(L.filter(q => q.k.includes('p:6')).length, 1);
  assert.ok(L.find(q => q.k.includes('p:6')).beide);
  assert.deepEqual(R.linien(P, 'p:3').map(q => q.paare[0].satz), ['Der Apfel gibt dem Bärlauch Schatten.']);
  assert.equal(R.linien(P, '', 2).length, 2);
  assert.deepEqual(R.linien(null), []);
  // a comfrey that is good for nine berries does not fill the picture alone, and what hardly matters is no line
  const V = Array.from({ length: 9 }, (_, i) => paar('b:' + (i % 2), 'x:' + i, 'hilft', 0.5, 'Hummeln', { wodurch: 'bestaeubung' })).concat(paar('g:1', 'x:1', 'hilft', 0.3, 'N'), paar('g:1', 'x:2', 'hilft', 0.02, 'fast nichts')), // prettier-ignore
    art = k => (k[0] === 'b' ? 'beinwell' : k);
  assert.deepEqual(R.linien(V, '', 22, art).map(q => q.a[0]), ['b', 'b', 'b', 'b', 'g']); // prettier-ignore
});

test('the chosen one: what it gets, what it gives, what takes something away – nothing told twice', () => {
  const G = R.gruppen(P, 'p:0');
  assert.deepEqual(G.bekommt.map(p => p.staerke), [0.8, 0.7, 0.4]);
  assert.deepEqual(G.gibt.map(p => p.b), ['p:3']);
  assert.deepEqual(G.leidet.map(p => p.a), ['p:4']);
  assert.deepEqual(G.stoert.map(p => p.b), ['p:5']);
  assert.deepEqual(R.gruppen(P, 'p:99'), { bekommt: [], gibt: [], leidet: [], stoert: [] });
});

test('what is said of several neighbours the same way is one sentence, the others by name', () => {
  const L = [paar('p:0', 'p:1', 'hilft', 0.5, 'Laub für den Beinwell', { wodurch: 'boden' }), paar('p:0', 'p:2', 'hilft', 0.4, 'Laub für den Klee', { wodurch: 'boden' }), paar('p:0', 'p:3', 'hilft', 0.3, 'Befruchtet', { wodurch: 'befruchter' }), paar('p:0', 'p:4', 'hilft', 0.3, 'Befruchtet auch', { wodurch: 'befruchter' })], // prettier-ignore
    G = R.gebuendelt(L);
  assert.deepEqual(G.map(q => q.map(p => p.b)), [['p:1', 'p:2'], ['p:3'], ['p:4']]); // prettier-ignore
});

test('the section: plants of one storey that stand behind each other are pulled apart, in their order, inside the picture', () => {
  const D = [0.5, 0.51, 0.5, 0.9].map((q, i) => ({ key: 'p:' + i, schicht: 'strauch', q })).concat({ key: 'b:1', schicht: 'krone', q: 0.5, heute: true }), // prettier-ignore
    V = R.verteilt(D.map(d => ({ ...d }))),
    q = V.filter(d => !d.heute).map(d => d.q).sort((a, b) => a - b); // prettier-ignore
  assert.ok(q.every((v, i) => v >= 0 && v <= 1 && (!i || v - q[i - 1] > 0.1)), q.join(' '));
  assert.equal(V.find(d => d.heute).q, 0.5);
});

test('the section: of ten trees in a row three are drawn, apart from each other; what is planned stays', () => {
  const D = Array.from({ length: 10 }, (_, i) => ({ key: 'b:' + i, schicht: 'krone', q: 0.1 + i * 0.03, h: 9 + i, heute: true })).concat({ key: 'b:x', schicht: 'krone', q: 0.9, h: 6, heute: true }, { key: 'p:1', schicht: 'krone', q: 0.2, h: 4 }, { key: 'p:2', schicht: 'krone', q: 0.21, h: 4 }), // prettier-ignore
    W = R.wenige(D),
    T = W.filter(d => d.heute).map(d => d.q).sort(); // prettier-ignore
  assert.ok(T.length <= 3 && T.length >= 2 && T.every((q, i) => !i || q - T[i - 1] >= 0.2), T.join(' '));
  assert.equal(W.filter(d => !d.heute).length, 2);
  assert.deepEqual([1, 2, 9, 14].map(R.zahl), ['ein', 'zwei', 'neun', '14']);
});

test('a line bends: it begins and ends at its plants, rises between them, and the way back lies on the other side', () => {
  const a = { x: 0, y: 0, z: 1 },
    b = { x: 10, y: 0, z: 3 },
    H = R.bogen(a, b),
    Z = R.bogen(b, a),
    m = H[H.length >> 1];
  assert.deepEqual([H[0], H[H.length - 1]].map(p => [p.x, +p.y.toFixed(6), +p.z.toFixed(6)]), [[0, 0, 1], [10, 0, 3]]); // prettier-ignore
  assert.ok(m.z > 2.5 && Math.abs(m.y) > 0.5);
  assert.ok(Math.sign(m.y) !== Math.sign(Z[Z.length >> 1].y));
  assert.ok(/^M[\d.-]+ [\d.-]+C/.test(R.weich(H.map(p => [p.x, p.z]))));
});

test('numbers in words, honest where it is little', () => {
  assert.deepEqual([0, 0.002, 0.03, 0.08, 0.42, 0.98, 1.4].map(R.anteil), ['fast nichts', 'fast nichts', '3 %', '8 %', '40 %', '98 %', 'alles']);
  assert.deepEqual([0, 0.4, 2.3, 14.2, 143].map(R.kilo), ['nichts', '400 g', '2,5 kg', '14 kg', '140 kg']);
  assert.deepEqual([1, 2, 5, 12, 20].map(R.jahre), ['Im ersten Jahr', 'In zwei Jahren', 'In fünf Jahren', 'In zwölf Jahren', 'In 20 Jahren']);
  assert.equal(R.liste(['Apfel', 'Birne', 'Quitte']), 'Apfel, Birne und Quitte');
});

test('a plate: the most of what is fresh first, then the store, each kind once; the rim says how far it goes', () => {
  const m = { frisch: [{ id: 'a', name: 'Salat', kg: 1 }, { id: 'b', name: 'Erdbeeren', kg: 3 }, { id: 'c', name: 'Salat', kg: 0.5 }], lager: [{ id: 'd', name: 'Äpfel', kg: 9 }] }; // prettier-ignore
  assert.deepEqual(R.belegt(m).map(q => [q.name, q.frisch]), [['Erdbeeren', true], ['Salat', true], ['Äpfel', false]]); // prettier-ignore
  assert.equal(R.monatSatz(m, 5), 'Juni: Erdbeeren und Salat, aus dem Vorrat Äpfel.');
  assert.equal(R.monatSatz({ frisch: m.frisch, lager: [] }, 5), 'Juni: Erdbeeren und Salat frisch.');
  assert.equal(R.monatSatz({ ...m, kg: 13.4, teller: 62 }, 5, true), 'Juni, 13 kg für 60 Portionen: Erdbeeren und Salat, aus dem Vorrat Äpfel.');
  assert.equal(R.monatSatz({ frisch: [], lager: [] }, 0), 'Januar: noch nichts.');
  for (let n = 0; n <= 6; n++) {
    const s = R.teller(Array.from({ length: n }, () => ({ bild: 'x.png' })), { anteil: n / 6, id: 't' });
    assert.equal((s.match(/<image /g) || []).length, n);
    assert.ok(!s.includes('NaN'));
  }
});

test('the section: the same garden the same picture, every storey named, what is missing as an outline, no plant twice', () => {
  const D = [
      { key: 'p:0', schicht: 'krone', q: 0.4, h: 8, r: 3, laub: '#5f8a3a', frucht: '#c8463a' },
      { key: 'p:1', schicht: 'strauch', q: 0.5, h: 1.5, r: 0.7, laub: '#5f8a3a' },
      { key: 'p:2', schicht: 'staude', q: 0.6, h: 0.5, r: 0.3, bluete: '#a66ab8' },
      { key: 'p:3', schicht: 'wurzel', q: 0.7, h: 0.4, r: 0.2, form: 'knolle' },
      { key: 'b:4', schicht: 'krone', q: 0.1, h: 13, r: 3, heute: true },
      { key: 'p:5', schicht: 'krone', q: 0.9, h: 9, r: 2, form: 'nadel' },
    ],
    F = S.FOLGE.map(id => ({ id, stand: D.some(d => d.schicht === id) ? 'da' : 'fehlt' })),
    a = S.bild({ dinge: D, schichten: F });
  assert.equal(a, S.bild({ dinge: D, schichten: F }));
  assert.ok(!/NaN|undefined|Infinity/.test(a));
  for (const d of D) assert.equal(a.split(`data-k="${d.key}"`).length - 1, 1, d.key);
  for (const id of S.FOLGE) assert.ok(a.includes(`<text x="17" y="4">${S.SCHICHT[id].name}</text>`), id);
  assert.equal((a.match(/class="gg-wald-leer"/g) || []).length, F.filter(f => f.stand === 'fehlt').length);
  // forty chives are a row, not a wall
  const V = S.bild({ dinge: Array.from({ length: 80 }, (_, i) => ({ key: 'p:' + i, schicht: 'staude', q: i / 80, h: 0.3, r: 0.2 })), schichten: [] });
  assert.ok((V.match(/data-k=/g) || []).length <= 16);
  assert.ok(a.length < 60000, 'length ' + a.length);
});

test('missing storeys stand side by side, each in the widest gap', () => {
  assert.equal(S.platzQ([]), 0.5);
  assert.ok(Math.abs(S.platzQ([{ q: 0.5 }]) - 0.265) < 0.01 || Math.abs(S.platzQ([{ q: 0.5 }]) - 0.735) < 0.01);
});

test('what would bring more, in two short lines: the amount and the days stay', () => {
  assert.equal(R.knapp('Drei Sträucher Haselnuss bringen ausgewachsen rund 9 kg Haselnüsse im Jahr: Energie für zwei Menschen für 5 Tage, bei wenig Arbeit.'), 'Drei Sträucher Haselnuss: 9 kg im Jahr, Energie für 5 Tage zu zweit.'); // prettier-ignore
  assert.equal(R.knapp('Eine Walnuss bringt rund 12,5 kg Nüsse im Jahr: Energie für zwei Menschen für 1,7 Tage – und sie macht kaum Arbeit.'), 'Eine Walnuss: 12,5 kg im Jahr, Energie für 1,7 Tage zu zweit.'); // prettier-ignore
  assert.equal(R.knapp('Vier Hühner legen rund 950 Eier im Jahr: 16 % des Eiweißes für zwei Menschen. Rund 180 kg Futter muss man zukaufen.'), 'Vier Hühner legen rund 950 Eier im Jahr: 16 % des Eiweißes für zwei Menschen.'); // prettier-ignore
});

test('a gap in two whole lines: nothing ends in dots, and the point is not cut away', () => {
  assert.equal(R.kurzSatz('Ein beimpfter Stamm im Schatten trägt drei bis fünf Jahre Pilze, danach leben Käfer darin.'), 'Ein beimpfter Stamm im Schatten trägt drei bis fünf Jahre Pilze.'); // prettier-ignore
  assert.equal(R.kurzSatz('An Wänden, Zäunen und alten Bäumen ist noch Platz nach oben: Trauben oder Kiwibeeren brauchen dort kaum Boden.'), 'An Wänden, Zäunen und alten Bäumen ist noch Platz nach oben.'); // prettier-ignore
  assert.match(R.kurzSatz('Meisen holen im Mai viele tausend Raupen aus den Obstbäumen, finden hier aber keine Höhle.'), /keine Höhle\.$/); // prettier-ignore
  assert.equal(R.kurzSatz('Es fehlt altes Holz: Käfer leben darin. Und noch etwas.'), 'Es fehlt altes Holz: Käfer leben darin.');
  assert.equal(R.erster('Ab dem 5. Mai blüht der Apfel. Dann die Quitte.'), 'Ab dem 5. Mai blüht der Apfel.');
});

test('long names of animals break where one would break them', () => {
  assert.deepEqual(['Zwergfledermaus', 'Schwalbenschwanz', 'Eichhörnchen', 'Amsel', 'Rote Mauerbiene'].map(n => R.silben(n).split('\u00ad')), [['Zwergfleder', 'maus'], ['Schwalben', 'schwanz'], ['Eich', 'hörnchen'], ['Amsel'], ['Rote Mauer', 'biene']]); // prettier-ignore
});

test('every animal of the plant data has a picture of its own', async () => {
  const W = JSON.parse(fs.readFileSync(new URL('../../extra/waldgarten/dist/gartenplaner/waldgarten.json', import.meta.url), 'utf8')), // prettier-ignore
    q = fs.readFileSync(new URL('../../src/gg/gg_waldgarten_bild.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').replace(/^window\..*$/gm, ''), // prettier-ignore
    B = (await import('data:text/javascript,' + encodeURIComponent(q))).GGWALDBILD;
  for (const [id, t] of Object.entries(W.tiere)) assert.ok(!['blatt', 'vogel'].includes(B.wer(id, t.name)), t.name);
});

test('every animal has a picture: a body of the garden’s own, or drawn; an unknown one gets a leaf', async () => {
  const q = fs.readFileSync(new URL('../../src/gg/gg_waldgarten_bild.js', import.meta.url), 'utf8').replace(/^import .*$/gm, '').replace(/^window\..*$/gm, ''),
    B = (await import('data:text/javascript,' + encodeURIComponent(q))).GGWALDBILD,
    A = fs.readFileSync(new URL('../../src/tiere/garten_tierchen_koerper.js', import.meta.url), 'utf8');
  for (const [k, [art]] of Object.entries(B.KOERPER)) assert.ok(new RegExp(`^    ${art}: \\{`, 'm').test(A), k);
  for (const k of Object.keys(B.KLEIN)) assert.ok(/^<svg .*<\/svg>$/.test(B.insekt(k)) && !B.insekt(k).includes('NaN'), k);
  for (const [id, name, soll] of [
    ['igel', 'Igel', 'igel'],
    ['', 'Zauneidechse', 'eidechse'],
    ['hummeln', '', 'hummel'],
    ['rote-mauerbiene', 'Rote Mauerbiene', 'mauerbiene'],
    ['', 'Zwergfledermaus', 'fledermaus'],
    ['', 'Waldmaus', 'maus'],
    ['', 'Buntspecht', 'vogel'],
    ['', 'Regenwürmer', 'regenwurm'],
    ['biene', 'Honigbiene', 'honigbiene'],
    ['schwalbenschwanz', 'Schwalbenschwanz', 'schwalbenschwanz'],
    ['blaeuling', 'Hauhechel-Bläuling', 'blaeuling'],
    ['leucht', 'Glühwürmchen', 'gluehwuermchen'],
    ['ohrwurm', 'Ohrwurm', 'ohrwurm'],
    ['schlupfwespe', 'Schlupfwespen', 'schlupfwespe'],
    ['cfalter', 'C-Falter', 'cfalter'],
    ['aurorafalter', 'Aurorafalter', 'aurorafalter'],
    ['gartenrotschwanz', 'Gartenrotschwanz', 'rotschwanz'],
    ['stieglitz', 'Stieglitz', 'stieglitz'],
    ['pelzbiene', 'Frühlings-Pelzbiene', 'pelzbiene'],
    ['einhorn', 'Einhorn', 'blatt'],
  ])
    assert.equal(B.wer(id, name), soll, id + name);
});

test('no sentence of the window has a word of the trade or a dash in it', () => {
  const s = fs.readFileSync(new URL('../../src/gg/gg_waldgarten.js', import.meta.url), 'utf8'),
    T = [...s.matchAll(/'<(?:p|h5)[^>]*>([^<']{12,})/g), ...s.matchAll(/`<(?:p|h5)[^>]*>([^<`$]{12,})/g)].map(m => m[1]);
  assert.ok(T.length >= 8, T.join(' | '));
  for (const t of T) assert.ok(!/ – |Biodivers|Synerg|Sukzession|Guild|Mykorrh|Allelo/.test(t), t);
});
