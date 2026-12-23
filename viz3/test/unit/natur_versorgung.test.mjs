// natur versorgung: the weather, who is there, the graph, the year, laying lines (vs/*.js, gbau/gb_mehr_versorgung.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { VSWETTER } from '../../src/vs/vs_wetter.js';
import { VSNUTZ } from '../../src/vs/vs_nutzung.js';
import { VSKERN } from '../../src/vs/vs_kern.js';
import { VSPROD } from '../../src/vs/vs_produkte.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBLISTE } from '../../src/gbau/gb_liste.js';

const R = (x0, x1, y0, y1) => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
export const ORT = {
  boundary: R(-30, 30, -30, 30),
  buildings: [
    { key: 'bungalow', name: 'Bungalow', h: 3.3, foot: R(-20, -13, 5, 10) },
    { key: 'holzhaus', name: 'Holzhaus', h: 2.8, foot: R(5, 8, -12, -8) },
    { key: 'werkstatt', name: 'Werkstatt', h: 4.2, foot: R(14, 22, 8, 16) },
    { key: 'washhouse', name: 'Waschhaus', h: 2.6, foot: R(-4, -1, 14, 17) },
  ],
  paths: [],
  trees: [[-3, 0, 3, 8]],
};

test('Wetter: jeder Monat trifft die Strahlung des Wetterdiensts', () => {
  VSWETTER.M.forEach((e, m) => {
    const t = VSWETTER.tage(m);
    assert.ok(Math.abs(t.sonne + t.misch + t.trueb - 1) < 1e-9);
    let g = 0;
    for (const a of VSWETTER.ARTEN) for (let h = 0; h < 24; h++) g += (VSWETTER.stunde(m, a, h).G * t[a]) / 1000;
    assert.ok(Math.abs(g * e.tage - e.G) < 0.3, e.name);
    assert.equal(VSWETTER.folge(m).length, 30);
  });
  const j = VSWETTER.ertrag(35, 180);
  assert.ok(j.jahr > 850 && j.jahr < 1050, 'kWh je kWp ' + j.jahr);
  assert.ok(VSWETTER.ertrag(65, 180).monat[11] >= j.monat[11] - 0.5, 'steil ist im Dezember nicht schlechter');
  assert.ok(VSWETTER.ertrag(35, 0).jahr < j.jahr * 0.7, 'nach Norden viel weniger');
});

test('Nutzung: Anteile eines Bedarfs summieren sich über den Tag', () => {
  const N = VSNUTZ.ok({ wie: 'jahr', leute: 3 });
  for (const e of VSNUTZ.menschen(N)) {
    let s = 0;
    for (let h = 0; h < 24; h++) s += VSNUTZ.anteil(e, N, 0, 3, h);
    assert.ok(Math.abs(s - 3) < 1e-6, e.id);
  }
  assert.equal(VSNUTZ.da({ wie: 'wochenende', leute: 2 }, 0, 0, 12), 0);
  assert.equal(VSNUTZ.da({ wie: 'wochenende', leute: 2 }, 0, 5, 12), 2);
});

test('Leitung: Optionen, Bau und Preis', () => {
  const o = GBKAT.opts('leitung', {
    f: {
      p: [
        [-5, 0],
        [5, 0],
      ],
      b: 0.1,
    },
    netz: 'kalt',
    q: 7,
    von: [3, 'ab'],
    nach: ['b:bungalow', 'wasser'],
  });
  assert.deepEqual([o.netz, o.q, o.weg, o.tief], ['kalt', 25, 'erde', 1]);
  assert.deepEqual(o.nach, ['b:bungalow', 'wasser']);
  assert.equal(GBKAT.opts('leitung', { von: ['<x>', 'a'] }).von, undefined);
  const B = GBBAU.build('leitung', o);
  assert.ok(B.parts.length > 0);
  assert.ok(GBLISTE.summe(B).alles >= 20);
  assert.ok(VSPROD.preis('Leitung Erdkabel 3 × 2,5 mm²') > 0);
});

test('Graph und Jahr: der Garten von heute', () => {
  const N = VSKERN.netz([], ORT);
  assert.ok(N.knoten.get('h:station') && N.knoten.get('b:bungalow').haus);
  const J = VSKERN.jahr(N, { wie: 'wochenende', leute: 2 });
  assert.equal(J.monat.length, 12);
  for (const e of J.monat)
    for (const g of ['strom', 'wasser', 'waerme']) assert.ok(e[g].deckung >= 0 && e[g].deckung <= 1);
  assert.ok(J.monat[5].strom.deckung > J.monat[11].strom.deckung, 'im Juni mehr Strom als im Dezember');
  assert.ok(J.monat[0].waerme.kWh > J.monat[6].waerme.kWh);
  assert.ok(['gut', 'teil', 'fehlt'].includes(J.antwort.strom.lv));
  const leer = VSKERN.jahr(
    VSKERN.netz([], ORT, { heute: { module: 0, akku: 0, pumpe: 'keine', filter: false, ofen: false } }),
    { wie: 'jahr', leute: 2 }
  );
  for (const g of ['strom', 'wasser', 'waerme']) assert.equal(leer.antwort[g].lv, 'fehlt', g);
  const T = VSKERN.tag(N, { wie: 'jahr', leute: 2 }, 0, 'trueb');
  assert.equal(T.stunden.length, 24);
  assert.equal(T.art, 'trueb');
});

test('Leitungen: der Weg meidet Häuser und Stämme, folgt dem Gerät, endet mit ihm', () => {
  const items = [
    { id: 1, typ: 'vs-modul', x: 0, y: -20, az: 270, o: {} },
    { id: 2, typ: 'vs-station', x: -16, y: 7, az: 270, o: {} },
  ];
  const N = VSKERN.netz(items, ORT),
    d = VSKERN.leitung(N, 'pv', [1, 'pv'], [2, 'pv']);
  assert.equal(d.typ, 'leitung');
  assert.equal(N.knoten.get(2).im, 'b:bungalow');
  const L = GBFORM.welt(d, d.o.f.p);
  for (let i = 0; i < L.length - 1; i++)
    assert.ok(GBFORM.fuss([-3, 0], L[i], L[i + 1]).d > 0.8, 'nicht durch den Stamm');
  items.push(Object.assign({ id: 3 }, d));
  assert.equal(VSKERN.netz(items, ORT).kanten.length, 1);
  assert.deepEqual(VSKERN.folge(items, ORT), { weg: [], neu: 0 });
  items[0].x = 4;
  assert.equal(VSKERN.folge(items, ORT).neu, 1);
  const a = GBFORM.welt(items[2], items[2].o.f.p)[0];
  assert.ok(Math.hypot(a[0] - 4, a[1] + 20) < 1.2, 'das Ende sitzt wieder am Modul');
  assert.deepEqual(VSKERN.folge(items.slice(1), ORT).weg, [3]);
});

test('Stufen: von heute bis zum ganzen Jahr – jede bringt, was sie verspricht', async () => {
  const { VSSTUFEN } = await import('../../src/vs/vs_stufen.js');
  const nutz = { wie: 'jahr', leute: 2 };
  let items = [],
    id = 1;
  const N0 = VSKERN.netz(items, ORT);
  assert.equal(VSSTUFEN.lage(N0, nutz).length, VSSTUFEN.LISTE.length);
  for (const s of VSSTUFEN.LISTE) {
    const N = VSKERN.netz(items, ORT);
    if (VSSTUFEN.lage(N, nutz).find(q => q.id === s.id).steht) continue;
    const P = VSSTUFEN.plan(N, s.id, nutz),
      wer = new Map();
    assert.ok(P.eur > 0, s.id + ' kostet etwas');
    for (const d of P.dinge) {
      if (d.aendern) {
        const it = items.find(q => q.id === d.aendern);
        it.o = Object.assign({}, it.o, d.o);
        wer.set(d, d.aendern);
        continue;
      }
      const p = d.wo === 'haus' ? [-17.5 + (id % 5) * 0.9, 7] : [-10 + (id % 5) * 5, -14 - Math.floor(id / 5) * 2];
      items.push({ id, typ: d.typ, x: p[0], y: p[1], az: 270, o: d.o });
      wer.set(d, id++);
    }
    const M = VSKERN.netz(items, ORT),
      ende = e =>
        typeof e === 'number'
          ? e
          : typeof e === 'object'
            ? wer.get(e)
            : e
                .split('|')
                .map(a =>
                  a.startsWith('b:')
                    ? a
                    : a === 'haus'
                      ? 'b:bungalow'
                      : a === 'werkstatt'
                        ? 'b:werkstatt'
                        : ([...M.knoten.values()].find(k => k.art === a && !k.heute) || {}).id
                )
                .find(q => q != null);
    for (const l of P.linien) {
      const a = ende(l.von),
        b = ende(l.nach);
      assert.ok(a != null && b != null, s.id + ' ' + l.netz + ' findet beide Enden');
      const netz = l.netz === 'strom' ? 'ac230' : l.netz,
        an = (q, ein) => [
          q,
          ((M.knoten.get(q).anschl || []).find(c => c.netz === netz && c.ein === ein) || { id: 'x' }).id,
        ];
      items.push(Object.assign({ id: id++ }, VSKERN.leitung(M, netz, an(a, false), an(b, true))));
    }
    const nach = VSSTUFEN.lage(VSKERN.netz(items, ORT), nutz).find(q => q.id === s.id);
    assert.ok(nach.steht, `${s.id} steht nach dem Einbauen (${nach.teil})`);
  }
  const N = VSKERN.netz(items, ORT),
    J = VSKERN.jahr(N, nutz);
  console.log(
    JSON.stringify(J.antwort),
    items.length,
    J.monat
      .map(e => [e.strom.deckung, e.wasser.deckung, e.waerme.deckung].map(v => Math.round(v * 100)).join('/'))
      .join(' ')
  );
  for (const g of ['strom', 'wasser', 'waerme']) {
    assert.equal(J.antwort[g].lv, 'gut', g);
    assert.ok(VSSTUFEN.satz(J, g, N).length > 10);
  }
});

test('Graben: der Bauablauf einer Leitung hält die Regeln jedes Werkplans', async () => {
  const { GBWERK } = await import('../../src/gbau/gb_werk.js');
  const N = VSKERN.netz([], ORT);
  for (const [netz, von, nach] of [
    ['ac230', ['b:bungalow', 'x'], ['b:werkstatt', 'x']],
    ['kalt', ['b:washhouse', 'x'], ['b:bungalow', 'x']],
  ]) {
    const d = VSKERN.leitung(N, netz, von, nach),
      B = GBBAU.build('leitung', d.o),
      W = GBWERK.planVon(B);
    assert.ok(W.schritte.length === 6 && W.teile.some(t => t.tief > 0.6));
    assert.deepEqual(GBWERK.pruefe(B, W, { streng: false }), []);
  }
});
