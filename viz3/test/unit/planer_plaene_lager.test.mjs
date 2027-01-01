// A shelf that has been drawn stays in the browser (grund/entwuerfe/entw_lager.js; docs/planer/tempo.md, „Die Pläne in der Bibliothek“): at the next visit the worker hands out the same
// gardens, in the same order and with the same prices, and draws nothing. Run: node --test viz3/test/unit/planer_plaene_lager.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROH, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWLAGER } = await hol('grund/entwuerfe/entw_lager.js'),
  { ENTWURF } = await hol('entwurf/entwurf.js'),
  { STANDORT } = await hol('grund/klima/standort.js'),
  { mach } = await hol('lazy/entwurf.js');

// the browser's store, as far as it is used here; mehr: what one of them does otherwise
function schrank(mehr = {}) {
  const S = new Map();
  return {
    S,
    open: async name => {
      if (!S.has(name)) S.set(name, new Map());
      const M = S.get(name),
        k = u => String(u.url || u);
      return {
        match: async u => M.get(k(u))?.clone(),
        // (as the browser does: the answer is read to its end before it is in)
        put: async (u, r) => void M.set(k(u), new Response(await r.arrayBuffer())),
        keys: async () => [...M.keys()].map(url => ({ url })),
        delete: async u => M.delete(k(u)),
        ...mehr,
      };
    },
  };
}
const mit = async (kisten, tu) => {
    const alt = Object.getOwnPropertyDescriptor(globalThis, 'caches');
    Object.defineProperty(globalThis, 'caches', { value: kisten, configurable: true });
    try {
      return await tu(kisten);
    } finally {
      if (alt) Object.defineProperty(globalThis, 'caches', alt);
      else delete globalThis.caches;
    }
  },
  alles = K => K.S.get(ENTWLAGER.NAME) || new Map(),
  karte = id => ({ id, name: 'Garten ' + id, bild: '<svg>' + 'Blatt '.repeat(300) + '</svg>', idee: { items: [{ typ: 'bank', o: { b: 1.5 }, x: -0.25 }] } }); // prettier-ignore

test('what was put away in parts is there as a whole', () =>
  mit(schrank(), async K => {
    const k = await ENTWLAGER.marke('a', { ort: 1 }),
      reihe = ['wald', 'hof', 'abend'];
    assert.equal(await ENTWLAGER.hole(k), null);
    assert.equal(await ENTWLAGER.leg(k, [0, 2], { reihe, karten: [karte('abend'), karte('wald')], preise: { abend: 900, wald: 1200 } }), true); // prettier-ignore
    assert.equal(await ENTWLAGER.hole(k), null, 'half a shelf is none');
    assert.equal(await ENTWLAGER.leg(k, [1, 2], { reihe, karten: [karte('hof')], preise: { hof: 700 } }), true);
    assert.deepEqual(await ENTWLAGER.hole(k), {
      reihe,
      karten: [karte('abend'), karte('wald'), karte('hof')],
      preise: { abend: 900, wald: 1200, hof: 700 },
    });
    assert.equal(await ENTWLAGER.hole(await ENTWLAGER.marke('a', { ort: 2 })), null, 'another question');
    // (packed: a plan has some thousand leaves that are alike)
    for (const r of alles(K).values()) assert.ok((await r.clone().arrayBuffer()).byteLength < 400);
  }));

test('the newest shelves stay, the oldest go', () =>
  mit(schrank(), async K => {
    const M = [];
    for (let i = 0; i < ENTWLAGER.VIELE + 3; i++) {
      M.push(await ENTWLAGER.marke(i));
      for (const t of [0, 1, 2]) await ENTWLAGER.leg(M[i], [t, 3], { reihe: ['a' + t], karten: [karte('a' + t)], preise: {} }); // prettier-ignore
    }
    const da = [];
    for (const k of M) da.push(!!(await ENTWLAGER.hole(k)));
    assert.deepEqual(da, M.map((_, i) => i >= 3)); // prettier-ignore
    assert.equal(alles(K).size, ENTWLAGER.VIELE * 3);
  }));

test('no store, a full one, a torn one: nothing is kept, and nothing breaks', async () => {
  const k = await ENTWLAGER.marke('a'),
    T = { reihe: ['hof'], karten: [karte('hof')], preise: {} };
  for (const kisten of [
    undefined,
    {
      open: async () => {
        throw new Error('private window');
      },
    },
    schrank({
      put: async () => {
        throw new Error('QuotaExceededError');
      },
    }),
  ])
    // prettier-ignore
    await mit(kisten, async () => {
      assert.equal(await ENTWLAGER.leg(k, [0, 1], T), false);
      assert.equal(await ENTWLAGER.hole(k), null);
    });
  await mit(schrank(), async K => {
    await ENTWLAGER.leg(k, [0, 1], T);
    for (const u of alles(K).keys()) alles(K).set(u, new Response('torn'));
    assert.equal(await ENTWLAGER.hole(k), null);
  });
});

// ---- the worker ----
const P = grundstueck('reihe'),
  site = ideenOrt(P);
globalThis.GRUNDSTUECK = P;
const was = { antworten: {}, info: {}, klima: STANDORT.klima(), boden: STANDORT.boden() };
// a visit: a worker with the plants and the plot, and what the page does with it
async function besuch(frage, ort = site, pflanzen = ROH, lager = true) {
  let gezeichnet = 0,
    nr = 0;
  const alle = ENTWURF.alle;
  ENTWURF.alle = (...a) => (gezeichnet++, alle(...a));
  try {
    // (copies, as a worker gets them)
    await mach({ nr: ++nr, daten: structuredClone(pflanzen) }, () => {});
    await mach({ nr: ++nr, site: structuredClone(ort) }, () => {});
    const v = await mach({ nr: ++nr, vorrat: frage }, () => {});
    if (v.karten) return { K: Object.fromEntries(v.karten.map(k => [k.id, k])), reihe: v.reihe, E: v.preise, gezeichnet }; // prettier-ignore
    const K = {},
      E = {};
    let reihe;
    const m = await mach({ nr: ++nr, vorschlaege: { ...frage, lager } }, z => {
      for (const k of z.karten || []) K[k.id] = k;
      reihe = z.reihe || reihe;
      Object.assign(E, z.preise || {});
    });
    assert.equal(m.ende, true);
    for (const id of Object.keys(K)) if (!reihe.includes(id)) delete K[id];
    return { K, reihe, E, gezeichnet };
  } finally {
    ENTWURF.alle = alle;
  }
}
// (the sign of a zero is lost on the way, and nobody sees it)
const gleich = v => JSON.parse(JSON.stringify(v));

test('the second visit gets the same gardens and draws nothing', () =>
  mit(schrank(), async K => {
    const eins = await besuch(was),
      zwei = await besuch(was);
    assert.deepEqual([eins.gezeichnet, zwei.gezeichnet], [1, 0]);
    assert.ok(eins.reihe.length >= 3);
    for (const q of ['reihe', 'K', 'E']) assert.deepEqual(zwei[q], gleich(eins[q]), q);
    const voll = [...alles(K).values()];
    assert.equal(voll.length, 1);
    assert.ok((await voll[0].clone().arrayBuffer()).byteLength < 400e3, 'a few hundred kilobytes at most');
  }));

test('another wish, another plot, other plants, another climate: it is drawn', () =>
  mit(schrank(), async () => {
    await besuch(was);
    const anders = { ...ROH, pflanzen: { ...ROH.pflanzen, arten: ROH.pflanzen.arten.slice(1) } };
    for (const [a, name] of [
      [[{ ...was, antworten: { wer: ['kinder'] } }], 'wish'],
      [[{ ...was, klima: { ...was.klima, zone: '7b', tmin: -13 } }], 'climate'],
      [[was, { ...site, land: 'BY' }], 'plot'],
      [[was, site, anders], 'plants'],
    ])
      assert.equal((await besuch(...a)).gezeichnet, 1, name);
    assert.equal((await besuch(was)).gezeichnet, 0, 'and the first one is still there');
  }));

test('the leaves are painted once the shelf has been handed out', () =>
  mit(schrank(), async () => {
    await besuch(was);
    const L = [],
      { GBGRUEN } = await hol('gbau/gb_gruen.js'),
      atlas = GBGRUEN.atlas;
    GBGRUEN.atlas = () => (L.push('leaves'), null);
    try {
      // (as they are asked one after the other when a page opens)
      const regal = mach({ nr: 8, vorrat: was }, () => {}).then(r => L.push(r.karten.length > 2 && 'shelf'));
      await Promise.all([regal, mach({ nr: 9, bilder: true }, () => {})]);
    } finally {
      GBGRUEN.atlas = atlas;
    }
    assert.deepEqual(L, ['shelf', 'leaves']);
  }));

test('a question whose gardens lie ready ends the one before it, too', () =>
  mit(schrank(), async () => {
    await besuch(was);
    const alt = mach({ nr: 8, vorschlaege: { ...was, antworten: { wer: ['kinder'] }, lager: true } }, () => {}),
      da = await mach({ nr: 9, vorrat: was }, () => {});
    assert.ok(da.karten.length >= 3);
    assert.deepEqual(await alt, { nr: 8, weg: true });
  }));

test('a shelf nobody asked to keep is not kept, and neither is one that was given up', () =>
  mit(schrank(), async K => {
    await besuch(was, site, ROH, false);
    assert.equal(alles(K).size, 0);
    const alt = mach({ nr: 8, vorschlaege: { ...was, lager: true } }, () => {}),
      neu = mach({ nr: 9, vorschlaege: { ...was, antworten: { wer: ['kinder'] }, lager: false } }, () => {});
    assert.deepEqual([(await alt).weg, (await neu).ende], [true, true]);
    assert.equal(alles(K).size, 0);
  }));
