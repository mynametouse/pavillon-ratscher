// The federal soil map 1 : 200,000 (src/grund/karte/bodenkarte.js): its code read as a garden soil, and its place in front of SoilGrids. The legends are real ones, of public parks
// and of open country; the service's answers are made up round them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BODENKARTE } from '../../src/grund/karte/bodenkarte.js';
import { BODEN } from '../../src/grund/klima/boden.js';
import { KLIMA } from '../../src/grund/klima/klima.js';
import { PASST } from '../../src/grund/klima/passt.js';
import { STANDORT } from '../../src/grund/klima/standort.js';

const antwort = L => ({
  results: [
    { layerId: 0, layerName: 'Blattschnitt', attributes: { Blattnummer: 'CC 5534', Blattname: 'Zwickau' } },
    { layerId: 1, layerName: 'Blattübersicht', attributes: { 'RGB.Red': '77' } },
    ...(L
      ? [
          {
            layerId: 40,
            layerName: 'CC5534 ZWICKAU',
            attributes: { NRKART: '1', TKLE_NR: '553401', Legendentext: '…', Legende: L },
          },
        ]
      : []),
  ],
});
// the map says L, SoilGrids a silt with pH 6.8; urls: who was asked
const netz =
  (L, urls = []) =>
  async u => {
    urls.push(new URL(u));
    if (/bgr/.test(u))
      return L instanceof Error
        ? Promise.reject(L)
        : new Response(JSON.stringify(typeof L === 'number' ? {} : antwort(L)), {
            status: typeof L === 'number' ? L : 200,
          });
    const w = { clay: 180, sand: 120, silt: 700, phh2o: 68 };
    return new Response(
      JSON.stringify({
        properties: {
          layers: Object.entries(w).map(([name, mean]) => ({
            name,
            unit_measure: { d_factor: 10 },
            depths: [{ range: { top_depth: 0, bottom_depth: 30 }, values: { mean } }],
          })),
        },
      })
    );
  };
const ORT = { lat: 50.97634, lon: 11.33487 };

test('the code of the map: the topsoil of the most common soil there', () => {
  for (const [legende, soll] of [
    // sand, over sand; loamy sand is a sand, sandy loam is a loam: the noun stands last
    ['16 SS-LL, LLn: p-s/g-l', { art: 'sand' }],
    ['56 GG-BB, BB-GG, lBB: p-ls,p-s(Sp)/fg-s,g-els', { art: 'sand' }],
    ['12 BBn: p-sl/p-l', { art: 'lehm' }],
    // loess, loess loam: silt. With sand in it a loam, more sand than loess a sand
    ['13A LLn, TT-LL: a-ö', { art: 'schluff' }],
    ['27 BBn: p-(k)öl/p-lk,c-lk', { art: 'schluff' }],
    ['07A SS-BB, BBn: a-sö; a-sö//g-(w)l', { art: 'lehm' }],
    ['72 BBn, pBBn, SS-LL: p-ös/c-ln(+Pla,+Pli)', { art: 'sand' }],
    // what stands in brackets is only a little of it, or the rock it came from
    ['41 RQn, BBn: p-(z)l\\p-zl(^b); BBn: p-(z)u/p-(z)l(^b)', { art: 'lehm' }],
    ['57 BBn, SS-BB: pfl-(z)u(^fe,Lol)/p-nl,wl//n-^t,^mk,^c,^s; pfl-(z)u(^fe,Lol)/c-s,t', { art: 'schluff' }],
    // … without them it is full of stones
    ['63 BBn, BBp: p-ns,nl//p-sn(+Kr)', { art: 'sand', stein: true }],
    ['14A BBn: ff-sw,lw/ff-sw', { art: 'sand', stein: true }],
    // lime: said of the ground, or of the kind of soil
    ['05A ABn, GG-AB: fo-eu,et//ff-eks', { art: 'schluff', kalk: true }],
    ['16 BBd, BBn, LLd: ff-(k)es', { art: 'sand', kalk: true }],
    ['15 RZn, BBn: a-ö; YKn: uk-ö,öl', { art: 'schluff', kalk: true }],
    ['45 RRn: u-nu\\u-n(^k)', { art: 'schluff', kalk: true, stein: true }],
    ['55 BBn, RRn, RZn: fgl-keu,euk,esz,kw; SSn, GGn: p-(z,k)l,t/fgl-keu', { art: 'schluff', kalk: true, stein: true }],
    // two ways to form it
    ['60 RZn, RRn, BB-RZ: p,c-(z,n)l(^k,^mk,t,^d)', { art: 'lehm', kalk: true }],
    // water from below, water that cannot drain
    ['02 GGn: f-l', { art: 'lehm', nass: 'grund' }],
    ['49 GGh, GGn, GMn: ff-s; GH: og-Hn\\ff-s', { art: 'sand', nass: 'grund' }],
    ['05 MNf: mp-t/og-Hn; MO/HN: mp-t/og-Hn', { art: 'ton', nass: 'grund' }],
    ['60 SSn: p-ö,p-sö/c-(z)t(^to)', { art: 'schluff', nass: 'stau' }],
    ['73 LL-SS, LLn: g-l/g-el', { art: 'lehm', nass: 'stau' }],
    // … a trace of it is none: „Gley-Braunerde“, „vergleyte Braunerde“
    ['43 gBB, GG-BB, gpBB: p-s/f-s; BB-GG: ff,f-s', { art: 'sand' }],
    // peat
    ['18 HNn: og-Hn; og-Hn/F,s,u,l,t', { art: 'moor', nass: 'grund' }],
    // garden soil on filled ground is soil
    ['81 YOn: oj-l; RQn: oj-s', { art: 'lehm' }],
  ])
    assert.deepEqual(BODENKARTE.lies(legende), soll, legende);
});

test('nobody knows: town centres, rubble, mudflats, bare rock, anything unread', () => {
  for (const s of [
    '66 Böden der Stadtkernbereiche',
    '85 Fast ausschließlich besiedelte Flächen (Stadtkerngebiete)',
    '90 YV: n-Yn/oj-s; OL, RZ: oj-(s)Yb/g-el',
    '03 IWn: ms-s,u',
    '7 RRn: n-^k',
    '7 BBn',
    'Null',
    '',
    undefined,
    7,
    { a: 1 },
  ])
    // prettier-ignore
    assert.equal(BODENKARTE.lies(s), null, String(s));
});

test('one question about the neighbourhood, one source to name', async () => {
  const urls = [],
    b = await BODEN.vorschlag(ORT, { holen: netz('05A ABn, GG-AB: fo-eu,et//ff-eks', urls) });
  assert.deepEqual([b.art, b.kalk, b.ph, b.quelle], ['schluff', true, null, 'Bodenkarte']);
  assert.match(b.hinweis, /Gegend.*drei Fragen/);
  assert.equal(urls.length, 1);
  assert.equal(urls[0].host, 'services.bgr.de');
  assert.equal(urls[0].searchParams.get('geometry'), '11.335,50.976', 'to a hundred metres, not to the house');
  assert.deepEqual(b.quellen.map(q => [q.was, /BGR/.test(q.von), q.lizenz, q.stand, /^https:/.test(q.link)]), [['Boden', true, 'GeoNutzV', '2018', true]]); // prettier-ignore
});

test('where the map knows nothing, is down or ends, SoilGrids is asked; abroad SoilGrids alone', async () => {
  for (const L of ['66 Böden der Stadtkernbereiche', '', 404, 500, new TypeError('offline')]) {
    const urls = [],
      b = await BODEN.vorschlag(ORT, { holen: netz(L, urls), versuche: 1 });
    assert.deepEqual([b.quelle, b.art, b.ph], ['SoilGrids', 'schluff', 6.8], String(L));
    assert.deepEqual(urls.map(u => u.host), ['services.bgr.de', 'rest.isric.org']); // prettier-ignore
  }
  const urls = [];
  assert.equal(
    (await BODEN.vorschlag({ ...ORT, land: 'AT' }, { holen: netz('2 GGn: f-l', urls) })).quelle,
    'SoilGrids'
  );
  assert.deepEqual(urls.map(u => u.host), ['rest.isric.org']); // prettier-ignore
});

test('in the packet: what the map knows of lime, stones and water stays, also after the three questions', async () => {
  const b = await BODEN.vorschlag(ORT, { holen: netz('45 GG-RR, RRn: u-nl/u-n(^k)') }),
    P = BODEN.trageEin({ quellen: [{ was: 'Häuser' }] }, b);
  assert.deepEqual(P.boden, { art: 'lehm', ph: null, quelle: 'Bodenkarte', kalk: true, stein: true });
  assert.deepEqual(P.quellen.map(q => q.was), ['Häuser', 'Boden']); // prettier-ignore
  const Q = BODEN.trageEin(
    { boden: { ...P.boden, nass: 'stau' } },
    BODEN.ausAntworten({ kneten: 'haelt', rollen: 'immer', reiben: 'klebrig' })
  );
  assert.deepEqual(
    [Q.boden.art, Q.boden.kalk, Q.boden.stein, Q.boden.nass, Q.boden.quelle],
    ['ton', true, true, 'stau', 'Fingerprobe']
  );
  // (without them nothing new stands there)
  assert.deepEqual(BODEN.trageEin({}, { ...b, kalk: undefined, stein: undefined }).boden, {
    art: 'lehm',
    ph: null,
    quelle: 'Bodenkarte',
  });
});

test('a garden nobody asked for: its shelf does, once, in Germany alone; what was answered is not asked again', async () => {
  const alt = [globalThis.fetch, globalThis.document, globalThis.window];
  globalThis.document = { getElementById: () => ({}) };
  globalThis.window = {};
  const shelf = async (n, paket) => {
    const urls = [];
    let neu = 0;
    globalThis.fetch = netz('12 GGn: fo-el/ff-s', urls);
    globalThis.GRUNDSTUECK = { klima: KLIMA.schaetze(paket.ort), ...paket };
    const { STANDORTREGAL } = await import('../../src/grund/klima/standort_regal.js?' + n);
    STANDORTREGAL.kopf(() => neu++);
    STANDORTREGAL.kopf(() => neu++);
    await new Promise(ok => setTimeout(ok, 30));
    return [urls.map(u => u.host), neu, STANDORTREGAL.kopf()];
  };
  try {
    const [hosts, neu, text] = await shelf(1, { ort: { ...ORT, land: 'DE' } });
    assert.deepEqual([hosts, neu], [['services.bgr.de'], 1]);
    assert.match(text, /Dein Boden laut Bodenkarte: Lehmboden, kalkhaltig\. Das Grundwasser steht hier oft hoch\./);
    // (abroad there is only SoilGrids, which was asked when the garden was made)
    const [fern] = await shelf(2, { ort: { lat: -43.53, lon: 172.63, land: 'NZ' } });
    assert.deepEqual(fern, ['archive-api.open-meteo.com'], 'only its climate');
    const eigen = { ort: { ...ORT, land: 'DE' }, boden: { art: 'ton', ph: null, quelle: 'Fingerprobe' } };
    assert.deepEqual((await shelf(3, eigen))[0], []);
  } finally {
    [globalThis.fetch, globalThis.document, globalThis.window] = alt;
    delete globalThis.GRUNDSTUECK;
  }
});

// ---------------- what the plants make of it ----------------
const klima = KLIMA.schaetze({ lat: 52.4, lon: 13.04, hoehe: 35, land: 'DE' }),
  art = (feuchte, staunaesse, ph = [5.5, 7.5]) => ({
    id: 'x',
    name: 'Muster',
    boden: { art: ['sand', 'lehm'], feuchte, staunaesse, ph },
  }),
  urteil = (p, boden) => PASST.pflanze(p, { klima, boden }),
  wegen = (u, was) => u.gruende.find(g => g.was === was) || {};

test('high ground water: who likes it wet is at home, who wants it dry stands higher, the others not in a hollow', () => {
  const lehm = { art: 'lehm' },
    nass = { art: 'lehm', nass: 'grund' };
  // (a marsh marigold, a lavender, an apple tree)
  assert.equal(wegen(urteil(art(['feucht', 'nass'], 'ja'), lehm), 'wasser').passt, 'knapp');
  assert.equal(urteil(art(['feucht', 'nass'], 'ja'), nass).passt, 'ja');
  assert.equal(urteil(art(['trocken', 'frisch'], 'nein'), lehm).passt, 'ja');
  for (const n of ['grund', 'stau'])
    assert.match(
      wegen(urteil(art(['trocken', 'frisch'], 'nein'), { ...lehm, nass: n }), 'wasser').text,
      /keine Nässe.*Hochbeet/
    );
  assert.equal(urteil(art(['frisch'], 'nein'), nass).passt, 'ja');
  assert.match(urteil(art(['frisch'], 'nein'), nass).warum, /Senke/);
  assert.doesNotMatch(urteil(art(['frisch'], 'nein'), lehm).warum, /Senke/);
  assert.doesNotMatch(urteil(art(['frisch', 'feucht'], 'kurz'), nass).warum, /Senke/);
  // where the ground is wet nobody has to water because the summer is dry
  const durstig = { ...art(['frisch', 'feucht'], 'kurz'), trocken: 0 };
  assert.equal(urteil(durstig, { art: 'sand' }).passt, 'knapp');
  assert.equal(urteil(durstig, { art: 'sand', nass: 'grund' }).passt, 'ja');
});

test('lime in the ground: bad for a rhododendron, no matter to a lilac', () => {
  const kalk = { art: 'lehm', kalk: true };
  assert.match(wegen(urteil(art(['frisch'], 'nein', [4, 5.5]), kalk), 'ph').text, /kalkhaltig.*Moorbeet/);
  assert.match(wegen(urteil(art(['frisch'], 'nein', [5, 6.5]), kalk), 'ph').text, /kalkhaltig.*mulchen/);
  assert.equal(urteil(art(['frisch'], 'nein', [6, 7.5]), kalk).passt, 'ja');
  assert.equal(
    urteil(art(['frisch'], 'nein', [5, 6.5]), { art: 'lehm' }).passt,
    'ja',
    'without the word of the map as before'
  );
  // a measured pH is worth more than the map
  assert.equal(urteil(art(['frisch'], 'nein', [5, 6.5]), { ...kalk, ph: 6.2 }).passt, 'ja');
});

test('the shelf says where it knows it from', () => {
  const alt = globalThis.GRUNDSTUECK;
  const satz = boden => (
    (globalThis.GRUNDSTUECK = { ort: { lat: 50, lon: 10, land: 'DE' }, klima, boden }),
    STANDORT.kopf()[1]
  );
  try {
    assert.equal(satz({ art: 'lehm', ph: null, quelle: 'Fingerprobe' }), 'Dein Boden: Lehmboden.');
    assert.equal(satz({ art: 'sand', ph: 6, quelle: 'x' }), 'Dein Boden: Sandboden, pH 6.');
    assert.equal(satz({ art: 'sand', ph: null, quelle: 'Bodenkarte' }), 'Dein Boden laut Bodenkarte: Sandboden.');
    assert.equal(
      satz({ art: 'schluff', quelle: 'Bodenkarte', kalk: true, stein: true }),
      'Dein Boden laut Bodenkarte: Schluffboden, kalkhaltig, steinig.'
    );
    assert.equal(
      satz({ art: 'moor', quelle: 'Bodenkarte', nass: 'grund' }),
      'Dein Boden laut Bodenkarte: Moorboden. Das Grundwasser steht hier oft hoch.'
    );
    assert.equal(
      satz({ art: 'ton', quelle: 'Fingerprobe', kalk: true, nass: 'stau' }),
      'Dein Boden: Tonboden, laut Karte kalkhaltig. Nach langem Regen steht hier oft Wasser.'
    );
    // the adviser: for what is dry-loving the wet ground is the reason, not the rain
    satz({ art: 'lehm', quelle: 'Bodenkarte', nass: 'grund' });
    const [[, , text, warum]] = STANDORT.rat([
      { p: { ...art(['trocken'], 'nein'), id: 'lavendel-muster', name: 'Lavendel' }, items: [1] },
    ]).filter(r => /Nässe/.test(r[2]));
    assert.match(text, /^Lavendel: Verträgt keine Nässe/);
    assert.match(warum, /Grundwasser/);
  } finally {
    globalThis.GRUNDSTUECK = alt;
  }
});
