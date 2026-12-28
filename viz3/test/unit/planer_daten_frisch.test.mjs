// The true roofs come anew each time a garden is opened and are never kept (src/grund/daten/frisch.js), against the made-up services of daten/muster.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRUND } from '../../src/grund/grund_schema.js';
import { DATEN } from '../../src/grund/daten/daten.js';
import { FRISCH } from '../../src/grund/daten/frisch.js';
import { MUSTER } from '../../src/grund/daten/muster.js';
import { FUNDEREIN } from '../../src/grund/baeume/funde_rein.js';

const ORT = { lat: 52.4042, lon: 13.0385 };
const haeuser = p => p.bestand.filter(d => d.typ === 'haus');
async function lage() {
  const m = MUSTER.ort(ORT),
    netz = { holen: m.holen, entziffere: MUSTER.entziffere, pause: async () => {} },
    hier = { ort: m.ort, grenze: m.grenze },
    mach = async daecher => GRUND.lies(DATEN.paket({ id: 'probe', name: 'Probe', ...hier }, await DATEN.hole(hier, { ...netz, daecher }))).paket; // prettier-ignore
  return { m, netz, behalten: await mach(false), echt: await mach(true) };
}

test('opened again, the houses have their true roofs, under their old names', async () => {
  const { netz, behalten, echt } = await lage(),
    vorher = JSON.stringify(behalten),
    p = await FRISCH.hole(behalten, netz);
  assert.deepEqual(haeuser(p).map(h => h.id), haeuser(behalten).map(h => h.id)); // prettier-ignore
  assert.ok(haeuser(echt).some(h => h.quelle === 'lod2'));
  for (const e of haeuser(echt).filter(h => h.quelle === 'lod2')) {
    const h = haeuser(p).find(q => q.quelle === 'lod2' && Math.abs(q.first - e.first) < 0.02 && q.dach === e.dach);
    assert.ok(h, JSON.stringify([e, haeuser(p)]).slice(0, 600));
    assert.deepEqual(h.grundriss, e.grundriss);
    assert.ok(!h.hoeheGeschaetzt && !h.dachGeschaetzt);
  }
  const gut = q => q.umgebung.haeuser.filter(h => h.quelle === 'lod2').length;
  assert.ok(gut(p) >= gut(echt) - 1 && gut(p) > 0, `${gut(p)} von ${gut(echt)}`);
  assert.ok(
    p.quellen.some(q => /3D/.test(q.was + q.von + q.link)),
    JSON.stringify(p.quellen)
  );
  assert.deepEqual(GRUND.lies(p).fehler, []);
  // what is kept knows nothing of it
  assert.equal(JSON.stringify(behalten), vorher);
  assert.ok(!/lod2/.test(vorher));
});

test('a house somebody corrected stays as it is, one that was taken away does not come back', async () => {
  const { m, netz, behalten } = await lage(),
    Z = FUNDEREIN.neu(behalten),
    [a, b] = haeuser(behalten);
  Z.aendere(a.id, { dach: 'flach', first: 3 });
  Z.weg(b.id);
  const p = await FRISCH.hole(GRUND.lies(Z.paket()).paket, netz);
  assert.equal(haeuser(p).length, 1);
  assert.equal(haeuser(p)[0].dach, 'flach');
  assert.notEqual(haeuser(p)[0].quelle, 'lod2');
  assert.ok(m);
});

test('the service is silent, slow, or the garden lies abroad: the garden as it is kept', async () => {
  const { netz, behalten } = await lage();
  const stumm = async () => {
    throw new TypeError('Failed to fetch');
  };
  assert.equal(await FRISCH.hole(behalten, { ...netz, holen: stumm }), behalten);
  const t = performance.now();
  assert.equal(await FRISCH.hole(behalten, { ...netz, holen: (u, o) => new Promise((ja, nein) => o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError')))), zeit: 60 }), behalten); // prettier-ignore
  assert.ok(performance.now() - t < 1500);
  const rom = { ...behalten, ort: { ...behalten.ort, lat: 41.9, lon: 12.49 } };
  assert.equal(await FRISCH.hole(rom, { ...netz, holen: () => assert.fail('asked') }), rom);
});

// ---------------- fetched ahead, in step 3 (planer/weiter.js) ----------------
const zaehlt = netz => {
  const L = [];
  return { L, netz: { ...netz, holen: (u, o) => (L.push([String(u), o]), netz.holen(u, o)) } };
};
test('ahead of time the very same files are asked for as when the garden opens: so the browser has them then', async () => {
  const { netz, behalten } = await lage(),
    [vorher, spaeter] = [zaehlt(netz), zaehlt(netz)],
    wie = JSON.stringify(behalten);
  assert.equal(await FRISCH.voraus(behalten, vorher.netz), true);
  await FRISCH.hole(behalten, spaeter.netz);
  const U = Z => Z.L.map(([u]) => u).sort();
  assert.ok(U(vorher).some(u => /b3dm$/.test(u)));
  assert.deepEqual(U(vorher), U(spaeter));
  // … behind everything else that is under way
  assert.ok(vorher.L.every(([, o]) => o.priority === 'low'));
  assert.ok(spaeter.L.every(([, o]) => o.priority === undefined));
  assert.equal(JSON.stringify(behalten), wie);
});

test('… it says when they did not come, can be given up, and asks nobody where there is nothing to have', async () => {
  const { netz, behalten } = await lage();
  assert.equal(await FRISCH.voraus(behalten, { ...netz, holen: async () => { throw new TypeError('Failed to fetch'); } }), false); // prettier-ignore
  // one tile of several is missing: that is not all of them
  const ohne = u => (/b3dm$/.test(u) ? { ok: false, status: 503 } : null);
  assert.equal(await FRISCH.voraus(behalten, { ...netz, holen: async (u, o) => ohne(String(u)) || netz.holen(u, o) }), false); // prettier-ignore
  const stopp = new AbortController(),
    G = [];
  const laeuft = FRISCH.voraus(behalten, { ...netz, abbruch: stopp.signal, holen: (u, o) => (G.push(u), new Promise((ja, nein) => o.signal.addEventListener('abort', () => nein(new DOMException('x', 'AbortError'))))) }); // prettier-ignore
  stopp.abort();
  assert.equal(await laeuft, false);
  assert.equal(G.length, 1);
  const nie = { ...netz, holen: () => assert.fail('asked') };
  assert.equal(await FRISCH.voraus({ ...behalten, ort: { ...behalten.ort, lat: 41.9, lon: 12.49 } }, nie), false);
  assert.equal(await FRISCH.voraus({ ...behalten, bestand: [], umgebung: { radius: 120, haeuser: [] } }, nie), false);
});
