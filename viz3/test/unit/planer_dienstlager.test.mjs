// What the open services sent for a garden stays in the browser (src/grund/daten/dienstlager.js): fetched in step 3, there when the garden opens, and the next day too
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GRUNDGEO } from '../../src/grund/grund_geo.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { DIENSTLAGER } from '../../src/grund/daten/dienstlager.js';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { VORAB } from '../../src/grund/daten/frisch_vorab.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { DACHFARBE } from '../../src/grund/welt/dachfarbe.js';
import { LUFTBILD } from '../../src/grund/karte/luftbild.js';
import { FOTO } from './planer_daten_foto.mjs';

// the browser's store of answers, as far as it is used here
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
        put: async (u, r) => (M.delete(k(u)), M.set(k(u), r), undefined),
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
  foto = (text = 'photo', o = {}) => new Response(text, { headers: { 'content-type': 'image/jpeg' }, ...o }),
  // a service that counts
  dienst = wie => {
    const L = [];
    return Object.assign(async (u, o) => (L.push([u, o]), wie(u, L.length)), { L });
  },
  ruhe = () => new Promise(ok => setTimeout(ok, 15));

test('what a service sent is there the next time, and nobody asks again', () =>
  mit(schrank(), async K => {
    const netz = dienst(() => foto()),
      hole = DIENSTLAGER.ueber(netz);
    assert.equal(await (await hole('https://a.de/1', { signal: null })).text(), 'photo');
    await ruhe();
    const r = await hole('https://a.de/1');
    assert.deepEqual([r.ok, r.headers.get('content-type'), (await r.blob()).type], [true, 'image/jpeg', 'image/jpeg']);
    assert.equal(netz.L.length, 1);
    assert.deepEqual(netz.L[0][1], { signal: null }, 'the service is asked as ever');
    await hole('https://a.de/2');
    assert.equal(netz.L.length, 2, 'another address is another picture');
    assert.deepEqual([...K.S.keys()], ['gp-dienste'], 'a store of our own');
  }));

test('a complaint is not kept, neither is what has no picture in it', () =>
  mit(schrank(), async () => {
    for (const r of [
      () => foto('x', { status: 503 }),
      () => new Response('<ServiceException/>', { headers: { 'content-type': 'text/xml' } }),
    ]) {
      // prettier-ignore
      const netz = dienst(r),
        hole = DIENSTLAGER.ueber(netz);
      for (let i = 0; i < 2; i++) await hole('https://b.de/1');
      await ruhe();
      await hole('https://b.de/1');
      assert.equal(netz.L.length, 3);
    }
  }));

test('after a month it is asked for anew; should the service be silent then, the old one is better than none', () =>
  mit(schrank(), async () => {
    const jetzt = Date.now;
    let [stumm, klagt] = [false, false];
    const netz = dienst((u, n) => {
        if (stumm) throw new TypeError('Failed to fetch');
        if (klagt) return foto('busy', { status: 503 });
        return foto('photo ' + n);
      }),
      hole = DIENSTLAGER.ueber(netz),
      was = async () => (await hole('https://c.de/1')).text();
    assert.equal(await was(), 'photo 1');
    await ruhe();
    try {
      Date.now = () => jetzt() + 29 * 864e5;
      assert.equal(await was(), 'photo 1');
      Date.now = () => jetzt() + 31 * 864e5;
      stumm = true;
      assert.equal(await was(), 'photo 1');
      [stumm, klagt] = [false, true];
      assert.equal(await was(), 'photo 1');
      klagt = false;
      assert.equal(await was(), 'photo 4');
      await ruhe();
      assert.equal(await was(), 'photo 4');
      assert.equal(netz.L.length, 4);
    } finally {
      Date.now = jetzt;
    }
    stumm = true;
    await assert.rejects(hole('https://c.de/2'), /Failed to fetch/);
  }));

test('no more than the last gardens have: the oldest answers go first', () =>
  mit(schrank(), async K => {
    const netz = dienst(() => foto());
    for (let i = 0; i < 40; i++) assert.equal(await DIENSTLAGER.voraus('https://d.de/' + i, {}, netz), true);
    const U = [...K.S.get('gp-dienste').keys()];
    assert.equal(U.length, DIENSTLAGER.VIELE);
    assert.equal(U.at(-1), 'https://d.de/39');
    assert.equal(await DIENSTLAGER.voraus('https://d.de/39', {}, netz), true);
    assert.equal(netz.L.length, 40, 'what is there is not fetched ahead once more');
  }));

test('without a store, or with one that is full or closed, everything comes from the service as before', async () => {
  const voll = async () => {
    throw new DOMException('full', 'QuotaExceededError');
  };
  for (const K of [undefined, { open: voll }, schrank({ put: voll }), schrank({ match: voll })])
    await mit(K, async () => {
      const netz = dienst(() => foto()),
        hole = DIENSTLAGER.ueber(netz);
      for (let i = 0; i < 2; i++) assert.equal(await (await hole('https://e.de/1')).text(), 'photo');
      await ruhe();
    });
});

// ---------------- the way from step 3 into the garden ----------------
const ORT = { lat: 52.4042, lon: 13.0385 };
async function lage() {
  const m = MUSTER.ort(ORT),
    netz = { holen: m.holen, entziffere: MUSTER.entziffere, pause: async () => {} },
    hier = { ort: m.ort, grenze: m.grenze };
  return { netz, paket: GRUND.lies(DATEN.paket({ id: 'probe', name: 'Probe', ...hier }, await DATEN.hole(hier, { ...netz, daecher: false }))).paket }; // prettier-ignore
}
// all the services of a garden in Potsdam, counting
const alle = netz => {
  const L = [],
    hoehe = u => {
      const [, b, h] = /SCALESIZE=x\((\d+)\),y\((\d+)\)/.exec(u).map(Number);
      return new Response(FOTO.tiff(b, h, () => (/dgm/.test(u) ? 30 : 34)), { headers: { 'content-type': 'image/tiff', 'cache-control': 'no-cache' } }); // prettier-ignore
    },
    holen = async (u, o) => {
      L.push([String(u), o]);
      return /_wcs/.test(u) ? hoehe(u) : /REQUEST=GetMap/i.test(u) ? foto() : netz.holen(u, o);
    };
  return { netz: { ...netz, holen }, L, fragt: was => L.filter(([u]) => was.test(u)).map(([u]) => u) };
};
const LUFT = /REQUEST=GetMap|_wcs/i;

test('photo and heights are fetched in step 3 at the very addresses the garden asks: it waits for no service then', () =>
  mit(schrank(), async K => {
    const { netz, paket } = await lage(),
      [vorher, spaeter] = [alle(netz), alle(netz)],
      wie = JSON.stringify(paket);
    assert.equal(await VORAB.voraus(paket, vorher.netz), true);
    await ruhe();
    assert.equal(vorher.fragt(/REQUEST=GetMap/i).length, 1);
    assert.equal(vorher.fragt(/_wcs/).length, 2);
    assert.ok(
      vorher.L.every(([, o]) => o.priority === 'low'),
      'behind everything else that is under way'
    );
    // the garden: the photo of the land round it (planer/laden.js), then the roofs
    const wo = await DACHFARBE.hole(paket, { bild: async w => LUFTBILD.ausschnitt(w)[0].url });
    assert.deepEqual(vorher.fragt(/REQUEST=GetMap/i), [wo]);
    const p = await FRISCH.hole(paket, spaeter.netz);
    assert.deepEqual(spaeter.fragt(LUFT), []);
    assert.ok(p.quellen.some(q => /LGB/.test(q.von) && /Dächer/.test(q.was)), 'the heights were read: ' + JSON.stringify(p.quellen)); // prettier-ignore
    assert.equal(JSON.stringify(paket), wie);
    // (the official 3D houses may be shown, but not kept)
    const U = [...K.S.get('gp-dienste').keys()];
    assert.equal(U.length, 3);
    assert.ok(U.every(u => LUFT.test(u)) && spaeter.fragt(/b3dm$/).length > 0);
  }));

test('a garden opened again waits for neither: what came the first time is still there', () =>
  mit(schrank(), async () => {
    const { netz, paket } = await lage(),
      Z = alle(netz);
    await FRISCH.hole(paket, Z.netz);
    await ruhe();
    assert.equal(Z.fragt(/_wcs/).length, 2);
    await FRISCH.hole(paket, Z.netz);
    assert.equal(Z.fragt(/_wcs/).length, 2);
    // the photo, as the page asks for it
    const da = [globalThis.createImageBitmap, globalThis.OffscreenCanvas, globalThis.fetch];
    let n = 0;
    globalThis.createImageBitmap = async () => ({ close() {} });
    globalThis.OffscreenCanvas = class {
      getContext() {
        return { drawImage() {}, getImageData: (x, y, width, height) => ({ width, height, data: Uint8ClampedArray.from({ length: 40000 }, (_, i) => i % 251) }) }; // prettier-ignore
      }
    };
    globalThis.fetch = async () => (n++, foto());
    try {
      for (let i = 0; i < 2; i++) {
        assert.equal((await DACHFARBE.hole(paket)).land, 'BB');
        await ruhe();
      }
    } finally {
      [globalThis.createImageBitmap, globalThis.OffscreenCanvas, globalThis.fetch] = da;
    }
    assert.equal(n, 1);
  }));

test('heights that come too late for this time are there the next time', () =>
  mit(schrank(), async () => {
    const { netz, paket } = await lage(),
      Z = alle(netz);
    let gefragt = 0;
    const langsam = async (u, o) => {
        if (LUFT.test(u)) gefragt++;
        if (LUFT.test(u)) await new Promise((ja, nein) => (setTimeout(ja, 250), o.signal && o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError'))))); // prettier-ignore
        return Z.netz.holen(u, o);
      },
      gemessen = p => p.quellen.some(q => /LGB/.test(q.von) && /Dächer/.test(q.was)),
      t = performance.now();
    assert.equal(gemessen(await FRISCH.hole(paket, { ...Z.netz, holen: langsam, zeit: 100 })), false);
    assert.ok(performance.now() - t < 240, 'nobody waits for them');
    await new Promise(ok => setTimeout(ok, 300));
    assert.equal(gemessen(await FRISCH.hole(paket, { ...Z.netz, holen: langsam })), true);
    assert.equal(gefragt, 2);
  }));

test('nothing is fetched ahead where it could not be kept, abroad, or once the step is left', async () => {
  const { netz, paket } = await lage(),
    ohne = alle(netz);
  await VORAB.voraus(paket, ohne.netz);
  assert.deepEqual(ohne.fragt(LUFT), [], 'no store: the garden would ask once more');
  await mit(schrank(), async () => {
    const rom = alle(netz);
    await VORAB.voraus({ ...paket, ort: { lat: 41.9, lon: 12.49 } }, rom.netz);
    assert.deepEqual(rom.L, []);
    // (a plot without a house needs no roofs, but its photo)
    const leer = alle(netz);
    await VORAB.voraus({ ...paket, bestand: [], umgebung: { radius: 120, haeuser: [] } }, leer.netz);
    assert.equal(leer.fragt(/REQUEST=GetMap/i).length, 1);
    const stopp = new AbortController(),
      S = [];
    const laeuft = VORAB.voraus({ ...paket, grenze: paket.grenze.map(q => [q[0] + 40, q[1]]) }, { ...netz, abbruch: stopp.signal, holen: (u, o) => (S.push(o.signal), new Promise((ja, nein) => o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError'))))) }); // prettier-ignore
    await ruhe();
    assert.ok(S.length >= 2, S.length + ' under way');
    stopp.abort();
    assert.equal(await laeuft, false);
    assert.ok(S.every(s => s.aborted));
  });
});
