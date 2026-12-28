// The soil of a place (src/grund/klima/boden.js): what SoilGrids suggests, and the three questions that tell one's own soil. Made-up answers of the service.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BODEN } from '../../src/grund/klima/boden.js';

// an answer in the form of SoilGrids 2.0: g/kg for the grains, pH × 10; null where nobody knows (towns, water)
const schichten = (ton, sand, schluff, ph) => ({
  type: 'Feature',
  properties: {
    layers: [
      ['clay', ton, 10],
      ['sand', sand, 10],
      ['silt', schluff, 10],
      ['phh2o', ph, 10],
    ].map(([name, v, d_factor]) => ({
      name,
      unit_measure: { d_factor },
      depths: [
        { label: '0-5cm', range: { top_depth: 0, bottom_depth: 5 }, values: { mean: v } },
        { label: '5-15cm', range: { top_depth: 5, bottom_depth: 15 }, values: { mean: v } },
        { label: '15-30cm', range: { top_depth: 15, bottom_depth: 30 }, values: { mean: v } },
      ],
    })),
  },
});
const gibt = (j, status = 200) => async () => new Response(JSON.stringify(j), { status });

test('grains make a soil', () => {
  for (const [sand, schluff, ton, art, fein] of [
    [88, 7, 5, 'sand', 'Sand'],
    [70, 20, 10, 'sand', 'lehmiger Sand'],
    [45, 35, 20, 'lehm', 'sandiger Lehm'],
    [25, 50, 25, 'lehm', 'Lehm'],
    [15, 55, 30, 'lehm', 'toniger Lehm'],
    [8, 75, 17, 'schluff', 'lehmiger Schluff'],
    [15, 35, 50, 'ton', 'schwerer Ton'],
  ]) {
    const b = BODEN.ausKorn({ sand, schluff, ton });
    assert.equal(b.art, art, `${sand}/${schluff}/${ton}`);
    assert.equal(b.fein, fein, `${sand}/${schluff}/${ton}`);
  }
});

test('the suggestion: soil and pH of the upper 30 cm, marked as rough', async () => {
  const urls = [],
    b = await BODEN.vorschlag(
      { lat: 50.97634, lon: 11.33487 },
      { holen: async u => (urls.push(String(u)), new Response(JSON.stringify(schichten(180, 120, 700, 68)))) },
    );
  assert.equal(b.art, 'schluff');
  assert.equal(b.ph, 6.8);
  assert.match(b.quelle, /SoilGrids/);
  assert.match(b.hinweis, /grob|ungefähr/);
  assert.ok(b.quellen[0].was === 'Boden' && b.quellen[0].lizenz === 'CC BY 4.0');
  const isric = urls.filter(u => /isric/.test(u)); // (the federal map comes first: planer_karte_bodenkarte.test.mjs)
  assert.equal(isric.length, 1);
  const u = new URL(isric[0]);
  assert.equal(u.searchParams.get('lat'), '50.98', 'only the neighbourhood is told, not the property');
  assert.equal(u.searchParams.get('lon'), '11.33');
});

test('in a town SoilGrids is silent: it asks beside it, but only twice more', async () => {
  let n = 0;
  const b = await BODEN.vorschlag({ lat: 52.5, lon: 13.4 }, { holen: async () => new Response(JSON.stringify(++n < 3 ? schichten(null, null, null, null) : schichten(60, 860, 80, 55))) });
  assert.equal(n, 3);
  assert.equal(b.art, 'sand');
  assert.equal(b.ph, 5.5);
  n = -99;
  assert.equal(await BODEN.vorschlag({ lat: 52.5, lon: 13.4 }, { holen: async () => new Response(JSON.stringify(schichten(null, null, null, null))) }), null);
});

test('no network: nothing suggested, nothing thrown; giving up is passed on', async () => {
  const o = { lat: 50, lon: 10 };
  assert.equal(await BODEN.vorschlag(o, { holen: gibt({}, 500), versuche: 1 }), null);
  assert.equal(await BODEN.vorschlag(o, { holen: gibt({ properties: {} }) }), null);
  assert.equal(await BODEN.vorschlag(o, { holen: () => Promise.reject(new TypeError('x')), versuche: 1 }), null);
  const ac = new AbortController();
  ac.abort();
  await assert.rejects(BODEN.vorschlag(o, { holen: gibt({}), abbruch: ac.signal }), e => e.art === 'abbruch');
});

test('three questions, each with a few plain answers', () => {
  assert.equal(BODEN.FRAGEN.length, 3);
  for (const f of BODEN.FRAGEN) {
    assert.ok(f.id && f.frage && f.tun, JSON.stringify(f));
    assert.ok(f.antworten.length >= 3 && f.antworten.length <= 4);
    for (const a of f.antworten) assert.ok(a.id && a.text.length < 70, a.text);
  }
});

test('the answers tell the soil', () => {
  for (const [kneten, rollen, reiben, art] of [
    ['zerfaellt', 'nein', 'koernig', 'sand'],
    ['zerfaellt', 'nein', 'mehlig', 'schluff'],
    ['broeckelt', 'nein', 'koernig', 'sand'],
    ['broeckelt', 'einmal', 'mehlig', 'schluff'],
    ['broeckelt', 'einmal', 'gemischt', 'lehm'],
    ['haelt', 'immer', 'gemischt', 'lehm'],
    ['haelt', 'immer', 'klebrig', 'ton'],
    ['broeckelt', 'einmal', 'klebrig', 'lehm'],
    ['haelt', 'immer', 'mehlig', 'lehm'],
  ]) {
    const b = BODEN.ausAntworten({ kneten, rollen, reiben });
    assert.equal(b.art, art, [kneten, rollen, reiben].join(' '));
    assert.ok(b.name && b.text, 'says what that means for the garden');
    assert.match(b.quelle, /Fingerprobe/);
  }
  assert.equal(BODEN.ausAntworten({ kneten: 'haelt' }), null, 'not all three answered');
});

test('every combination of answers gives one of the four soils', () => {
  const [a, b, c] = BODEN.FRAGEN.map(f => f.antworten.map(x => x.id));
  for (const kneten of a) for (const rollen of b) for (const reiben of c) assert.ok(['sand', 'lehm', 'ton', 'schluff'].includes(BODEN.ausAntworten({ kneten, rollen, reiben }).art)); // prettier-ignore
});

test('what a soil means for the garden', () => {
  for (const art of ['sand', 'lehm', 'ton', 'schluff']) {
    const b = BODEN.ART[art];
    assert.ok(b.name && b.text && b.tun, art);
  }
});

test('into the packet: one’s own test wins over the suggestion', () => {
  const p = { v: 1, quellen: [{ was: 'Boden', von: 'alt' }, { was: 'Klima', von: 'x' }] },
    a = BODEN.trageEin(p, BODEN.ausAntworten({ kneten: 'haelt', rollen: 'immer', reiben: 'klebrig' }));
  assert.equal(p.boden, undefined);
  assert.equal(a.boden.art, 'ton');
  assert.equal(a.boden.ph, null, 'the fingers know nothing of the pH');
  assert.equal(a.quellen.filter(q => q.was === 'Boden').length, 1);
  assert.notEqual(a.quellen.find(q => q.was === 'Boden').von, 'alt');
  const b = BODEN.trageEin({ ...p, boden: { art: 'lehm', ph: 6.4 } }, BODEN.ausAntworten({ kneten: 'haelt', rollen: 'immer', reiben: 'klebrig' }));
  assert.equal(b.boden.ph, 6.4, 'a pH known before stays');
});
