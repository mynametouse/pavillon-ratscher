// A plot in a colony of allotments: found on the federal map (viz3/src/grund/karte/kleingartenkarte.js, made-up tiles, no network), and what the adviser says there instead of the state's
// building and neighbour law (gbau/gb_kleingarten.js, grund/klima/ortsrecht.js, gbau/gb_regeln.js).   node --test viz3/test/unit/kleingarten.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBREGELN } from '../../src/gbau/gb_regeln.js';
import { KLEINGARTEN } from '../../src/gbau/gb_kleingarten.js';
import { MVT } from '../../src/grund/daten/mvt.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { ideenOrt } from '../../src/grund/grund_ideen.js';
import { ortVon } from '../../src/grund/grund_ort.js';
import { GRUND } from '../../src/grund/grund_schema.js';
import { KLEINKARTE } from '../../src/grund/karte/kleingartenkarte.js';
import { ORTSRECHT } from '../../src/grund/klima/ortsrecht.js';
import { RECHTECK } from './planer_karte_bfg.mjs';

const ORT = { lat: 50.973, lon: 11.3345, land: 'DE', bundesland: 'TH' }, // (a public park, as in the other tests)
  PARZELLE = RECHTECK(-8, -12, 8, 12), // 384 m²
  AMTLICH = { was: 'Grenze, amtliche Flurstücke (ALKIS)', von: 'TH', lizenz: 'dl-de/by-2-0' },
  GEZEICHNET = { was: 'Grenze', von: 'von Hand gezeichnet', lizenz: '' };
function dienst(gebiete, aus = false) {
  return async url => {
    if (aus) throw new TypeError('Failed to fetch');
    const [x, y] = url.match(/15\/(\d+)\/(\d+)\.pbf$/).slice(1).map(Number); // prettier-ignore
    const zu = R =>
      R.map(([a, b]) => {
        const [u, v] = GRUNDGEO.kachel(15, ...GRUNDGEO.grad(ORT, a, b));
        return [Math.round((u - x) * 4096), Math.round((v - y) * 4096)].map(q => Math.min(4096 + 64, Math.max(-64, q)));
      });
    const dinge = gebiete
      .map(({ ring, loecher = [], ...werte }) => ({ art: 'flaeche', geo: [{ aussen: zu(ring), loecher: loecher.map(zu) }], werte })) // prettier-ignore
      .filter(d => GBFORM.inhalt(d.geo[0].aussen) > 0);
    return new Response(MVT.schreib({ Siedlungsflaeche: { umfang: 4096, dinge } }));
  };
}
const ANLAGE = { klasse: 'Kleingarten', name: 'KGA Am Bach II', ring: RECHTECK(-150, -100, 150, 100) },
  frage = (L, grenze = PARZELLE, aus) => KLEINKARTE.fuer({ ort: ORT, grenze }, { holen: dienst(L, aus) });

test('the map knows the colony, by name where it has one', async () => {
  const k = await frage([ANLAGE]);
  assert.equal(k.name, 'KGA Am Bach II');
  assert.match(k.stand, /^\d{4}-\d\d-\d\d$/);
  assert.equal((await frage([{ klasse: 'Kleingarten', ring: ANLAGE.ring }])).name, '');
  assert.equal(await frage([{ klasse: 'Wohnbaufläche', ring: ANLAGE.ring }]), null);
  assert.equal(await frage([]), null);
  assert.equal(await frage([ANLAGE], PARZELLE, true), null); // (no answer is no colony)
});

test('a garden beside a colony is none of it; one that lies in a hole of it neither', async () => {
  assert.equal(await frage([ANLAGE], RECHTECK(147, -10, 180, 10)), null);
  assert.equal(await frage([{ ...ANLAGE, loecher: [RECHTECK(-20, -20, 20, 20)] }]), null);
  // two colonies side by side: the one most of the garden lies in
  const L = [{ ...ANLAGE, ring: RECHTECK(-150, -100, -5, 100), name: 'KGA West' }, { ...ANLAGE, ring: RECHTECK(-5, -100, 150, 100), name: 'KGA Ost' }]; // prettier-ignore
  assert.equal((await frage(L)).name, 'KGA Ost');
});

test('into the packet, with its source; a small parcel of its own is hardly one that is let', () => {
  const feld = { name: 'KGA Am Bach II', stand: '2026-12-28' },
    P = (grenze, ...quellen) => KLEINKARTE.trageEin({ ...GRUND.leer({ id: 'a', name: 'A', ort: ORT, grenze }), quellen }, feld); // prettier-ignore
  const p = P(PARZELLE, GEZEICHNET);
  assert.deepEqual(p.kleingarten, feld);
  assert.deepEqual(p.quellen.map(q => q.was), ['Grenze', 'Kleingartenanlage']); // prettier-ignore
  assert.equal(P(PARZELLE, AMTLICH).kleingarten.eigen, true);
  assert.equal(P(PARZELLE, { ...AMTLICH, was: AMTLICH.was + ', von Hand geändert' }).kleingarten.eigen, undefined);
  assert.equal(P(ANLAGE.ring, AMTLICH).kleingarten.eigen, undefined);
  // it goes through the check of packets and is not taken twice
  const { paket } = GRUND.lies(KLEINKARTE.trageEin(p, feld));
  assert.deepEqual([paket.kleingarten.name, paket.quellen.length], ['KGA Am Bach II', 2]);
  assert.equal(KLEINKARTE.trageEin(p, null), p);
});

test('what the panels say', () => {
  assert.deepEqual([384, 1000, 1001, 33000].map(KLEINKARTE.gross), [false, false, true, true]);
  assert.match(KLEINKARTE.ganz({ name: 'KGA Am Bach II' }).join(' '), /mehrere Gärten der Schrebergartenanlage „Am Bach II“\. .* auf dem Luftbild\.$/); // prettier-ignore
  assert.match(KLEINKARTE.ganz({ name: '' }).join(' '), /^Das sind mehrere Gärten einer Schrebergartenanlage\./);
  const [s] = KLEINKARTE.saetze({ name: 'KGA Am Bach II' });
  assert.equal(s.satz, 'Schrebergarten in der Anlage „Am Bach II“');
  assert.match(s.rat, /24 m².*Drittel.*Gartenordnung/);
  assert.equal(new URL(s.link).hostname, 'www.gesetze-im-internet.de');
  assert.match(KLEINKARTE.saetze({ eigen: true })[0].rat, /Gehört dir das Flurstück, gilt das übliche Baurecht/);
  assert.deepEqual(KLEINKARTE.saetze(null), []);
  // a file from somebody else brings anything
  assert.deepEqual(KLEINGARTEN.lies({ name: '<b>Kolonie "Ruh"</b>' }), { name: 'bKolonie Ruh/b', eigen: false });
  for (const q of [7, 'x', undefined, null]) assert.equal(KLEINGARTEN.lies(q), null);
  assert.equal(KLEINGARTEN.lies({ name: { a: 1 } }).name, '');
});

// ---------------- the adviser ----------------
const setz = (id, typ, x, y, o = {}, az = 0) => {
    const q = GBKAT.opts(typ, o);
    return { id, typ, x, y, az, o: q, B: GBBAU.build(typ, q) };
  },
  mit = (kleingarten, tu) => {
    globalThis.GRUNDSTUECK = { ort: ORT, grenze: PARZELLE, kleingarten };
    try {
      return tu();
    } finally {
      delete globalThis.GRUNDSTUECK;
    }
  },
  K = { name: 'KGA Am Bach II' },
  rat = (L, plants = [], buildings = []) => mit(K, () => GBREGELN.check(L, { buildings, boundary: PARZELLE, kleingarten: K }, { plants })), // prettier-ignore
  wort = (R, k) => R.filter(w => w.k === 'kleingarten-' + k);

test('one hut of 24 m², the roofed seat counts, glass houses are the club’s business', () => {
  const eins = (...a) => wort(rat(...a), 'laube');
  assert.deepEqual(eins([]), []);
  const [gut] = eins([setz(1, 'laube', 0, 0)]);
  assert.deepEqual([gut.lvl, gut.id], ['gut', null]);
  assert.match(gut.text, /^Gartenlaube, 7,2 m²: Bis 24 m² ist im Schrebergarten eine Laube erlaubt\.$/);
  assert.match(gut.grund, /§ 3 Abs\. 2.*Gartenordnung/);
  const [gross] = eins([setz(1, 'laube', 0, 0, { w: 6, d: 5 })]);
  assert.equal(gross.lvl, 'warn');
  assert.match(gross.text, /30 m²: Im Schrebergarten sind höchstens 24 m² erlaubt/);
  assert.match(eins([setz(1, 'laube', 0, 0), setz(2, 'laube', 0, 8)])[0].text, /^Zusammen 14,4 m² unter Dach: .* nur eine Laube\.$/);
  assert.match(eins([setz(1, 'gewaechshaus', 0, 0)])[0].text, /^Gewächshaus im Schrebergarten: /);
  assert.equal(eins([setz(1, 'laube', 0, 0), setz(2, 'gewaechshaus', 0, 8)])[0].lvl, 'gut'); // (glass does not count)
  assert.deepEqual(eins([setz(1, 'sandkasten', 0, 0)]), []);
  // with the hut that stands there today; the neighbour's does not count
  const HUETTE = { key: 'a', name: 'Laube', foot: RECHTECK(-3, 4, 3, 7.5) };
  assert.match(eins([setz(1, 'laube', 0, -6)], [], [HUETTE])[0].text, /^Mit dem, was schon steht, sind es 28,2 m² unter Dach\./);
  assert.equal(eins([setz(1, 'laube', 0, -6)], [], [{ ...HUETTE, nachbar: true }])[0].lvl, 'gut');
  // a roof built on to the hut of today is no second hut
  const dran = m2 => KLEINGARTEN.laube([{ typ: 'anbau-veranda', name: 'Veranda', grund: m2, an: true }], 16);
  assert.deepEqual(dran(6).slice(0, 3), ['gut', 'kleingarten-laube', 'Zusammen 22 m² unter Dach: Im Schrebergarten sind bis 24 m² erlaubt.']);
  assert.equal(dran(9)[0], 'warn');
});

test('a third for fruit and vegetables: beds and crowns, none counted twice', () => {
  const [w] = wort(rat([setz(1, 'laube', 0, 0)]), 'drittel');
  assert.equal(w.lvl, 'hint');
  assert.match(w.text, /^Obst und Gemüse: noch nichts im Plan\. .* ein Drittel sein, hier 128 m²\.$/);
  const beet = (id, x, y, w, d) => setz(id, 'gemuese', x, y, { w, d }),
    L = [beet(1, 0, 0, 7, 9), beet(2, 0, 10, 7, 9)];
  const [g] = wort(rat(L), 'drittel');
  assert.equal(g.lvl, L.reduce((s, it) => s + it.B.facts.grund, 0) >= 128 ? 'gut' : 'hint');
  const apfel = { id: 'apfel-topaz', x: -6, y: -10, r: 2, tree: true, name: 'Apfel', ertrag: true };
  const m2 = (...a) => Math.round(KLEINGARTEN.anbau(...a));
  assert.equal(m2([], [apfel, { ...apfel, id: 'hasel', ertrag: false }]), 13);
  assert.equal(m2([beet(1, 0, 0, 7, 9)], [{ ...apfel, x: 0, y: 0 }]), m2([beet(1, 0, 0, 7, 9)]));
  assert.equal(m2([setz(1, 'beet-frei', 0, 0, { pflanzung: 'stauden' })]), 0);
  assert.ok(m2([setz(1, 'beet-frei', 0, 0, { pflanzung: 'gemuese' })]) > 1);
  // an empty plan is left in peace
  assert.deepEqual(rat([]), []);
});

test('the state’s distances and permits are not said there, the club’s rules are', () => {
  const nah = { name: 'Gartenlaube', d: 1, f: setz(1, 'laube', 0, 0).B.facts, dach: true };
  assert.equal(mit(null, () => ORTSRECHT.land()), 'TH');
  mit(K, () => {
    assert.deepEqual([ORTSRECHT.land(), ORTSRECHT.wo()], ['', '']);
    assert.equal(ORTSRECHT.genehmigung([{ typ: 'laube', name: 'Gartenlaube', f: nah.f }]), null);
    assert.equal(ORTSRECHT.pergola(), null);
    assert.equal(ORTSRECHT.heckenrat({ name: 'Hecke', h: 2, mitte: 0.2, tiefe: 0.5 }), null);
    assert.equal(ORTSRECHT.grenzsumme(12, 12), null);
    const { rat: r, anGrenze } = ORTSRECHT.baurat(nah);
    assert.deepEqual([r[0], anGrenze], ['hint', 0]);
    assert.match(r[2] + r[3], /1 m vom Rand deines Gartens\..*Gartenordnung/);
  });
  // a parcel of one's own in the colony, and any other garden: as ever
  for (const k of [{ ...K, eigen: true }, null]) {
    assert.equal(mit(k, () => ORTSRECHT.land()), 'TH');
    assert.deepEqual(KLEINGARTEN.rat([setz(1, 'laube', 0, 0)], { buildings: [], boundary: PARZELLE, kleingarten: k }, []), []); // prettier-ignore
  }
  assert.deepEqual(KLEINGARTEN.rat([setz(1, 'laube', 0, 0)], null, []), []); // (no garden at all)
});

test('the garden’s packet reaches the adviser and those who design', () => {
  const p = { ...GRUND.leer({ id: 'a', name: 'A', ort: ORT, grenze: PARZELLE }), kleingarten: K };
  assert.deepEqual(ortVon(p).kleingarten, K);
  assert.deepEqual(ideenOrt(p).kleingarten, K);
  const q = { ...p, kleingarten: undefined };
  assert.equal(ortVon(q).kleingarten, null);
  assert.ok(!('kleingarten' in ideenOrt(q)));
});
