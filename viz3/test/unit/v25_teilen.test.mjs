// v25-praxis: a draft as a link (gg/gg_teilen_rein.js) – there and back it is the same draft, for every ready-made garden and one of everything the catalogue has;
// what is broken, foreign or meant badly does no harm. Pure, no browser (node has the same CompressionStream).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { GBKAT } from '../../src/gbau/gb_katalog.js';
import { GBBAU } from '../../src/gbau/gb_bau.js';
import { GBIDEEN as G } from '../../src/gbau/gb_ideen.js';
import { GBRAHMEN } from '../../src/gbau/gb_rahmen.js';
import { GPMODEL } from '../../src/gplan/gplan_model.js';
import { GGDATEN } from '../../src/gg/gg_dinge_daten.js';
import '../../src/gbau/gb_innen.js';
import { GGTEILREIN as T } from '../../src/gg/gg_teilen_rein.js';
G.dinge = GGDATEN;
const lies = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')),
  PF = '../../extra/pflanzen/dist/gartenplaner/',
  ECHT = lies('./fixtures/garten_site_echt.json'),
  DB = GPMODEL.index({
    pflanzen: lies(PF + 'pflanzen.json'),
    regeln: lies(PF + 'regeln.json'),
    gilden: lies(PF + 'gilden.json'),
  });
const LAGE = { an: true, PHI: 43.7, D: [0, 0], C: [12.5, -3.25] };
// a draft as GGDATEI.paket writes it
const paket = (name, items, pflanzen = [], best = {}) => ({
  art: T.ART,
  v: 1,
  ...GBRAHMEN.marke(LAGE),
  ts: 1,
  entwuerfe: [{ k: 'A', name, items, pflanzen, best }],
});
// (as the browser keeps it: JSON knows no minus nought)
const ding = (it, i) =>
  JSON.parse(
    JSON.stringify({ id: i + 1, typ: it.typ, x: it.x, y: it.y, az: it.az, o: GBKAT.opts(it.typ, it.o || {}) })
  );
// the way of a link, as gg/gg_teilen.js goes it
async function hin(p) {
  return T.klein(JSON.stringify(p));
}
async function her(t) {
  const q = T.lies(await T.gross(t));
  if (!q) return null;
  return T.fein(GBRAHMEN.datei(q.j, LAGE).entwuerfe[0], GBKAT, DB.byId);
}
const gleich = (a, b, was) => {
  assert.equal(a.items.length, b.items.length, was);
  a.items.forEach((it, i) => assert.deepEqual(b.items[i], it, `${was}: ${it.typ}`));
  assert.deepEqual(b.pflanzen, a.pflanzen, was);
  assert.deepEqual(b.best, a.best, was);
  assert.equal(b.name, a.name, was);
};

test('there and back: every ready-made garden is the same draft again, and its link is short enough to send', async () => {
  for (const S of G.D.GAERTEN) {
    const g = G.erzeuge({ site: ECHT, db: DB, gestalt: S.id, seed: S.beste[0], zeit: 1e9 }),
      p = paket(
        S.name,
        g.items.map(ding),
        g.pflanzen.map(q => ({ id: q.id, x: q.x, y: q.y, jahr: q.jahr | 0 }))
      ),
      t = await hin(p),
      l = T.adresse('https://beispiel.de/garten/?modus=garten', t);
    assert.ok(l.length < T.MAXLINK, `${S.id}: ${l.length} letters`);
    assert.ok(/^https:\/\/beispiel\.de\/garten\/\?modus=garten#entwurf=1\.[A-Za-z0-9_-]+$/.test(l), l.slice(0, 90));
    assert.equal(T.ausAdresse(new URL(l).hash), t);
    const e = await her(T.ausAdresse(new URL(l).hash));
    gleich(p.entwuerfe[0], e, S.id);
    assert.equal(e.weg, 0);
    // as it lies in the draft: only the choices that were made, none added
    const roh = paket(
        S.name,
        g.items.map((it, i) =>
          JSON.parse(JSON.stringify({ id: i + 1, typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o || {} }))
        )
      ),
      r = await her(await hin(roh));
    roh.entwuerfe[0].items.forEach((it, i) => {
      assert.deepEqual(Object.keys(r.items[i].o).sort(), Object.keys(it.o).sort(), `${S.id}: ${it.typ}`);
      assert.deepEqual(GBKAT.opts(it.typ, r.items[i].o), GBKAT.opts(it.typ, it.o), `${S.id}: ${it.typ}`);
    });
  }
});

test('one of everything: no kind of thing loses a choice on the way', async () => {
  const items = GBKAT.TYPEN.filter(q => GBBAU.build(q.id, {})).map((q, i) =>
    ding({ typ: q.id, x: (i % 40) - 20, y: Math.floor(i / 40), az: (i * 37) % 360, o: {} }, i)
  );
  assert.ok(items.length > 150, items.length + ' kinds');
  for (let k = 0; k < items.length; k += 200) {
    const p = paket('Öl & „Kerze“', items.slice(k, k + 200));
    gleich(p.entwuerfe[0], await her(await hin(p)), 'from ' + k);
  }
});

test('a garden moved to its real place since: the numbers are turned as those of a file are', async () => {
  const p = paket('Alt', [ding({ typ: 'laube', x: 4, y: -30, az: 180 }, 0)]);
  delete p.rahmen;
  delete p.lage;
  const e = await her(await hin(p)),
    d = GBRAHMEN.datei(JSON.parse(JSON.stringify(p)), LAGE).entwuerfe[0].items[0];
  assert.ok(Math.abs(e.items[0].x - d.x) < 1e-9 && Math.abs(e.items[0].x - 4) > 0.5, 'turned');
});

test('the address: other words behind the # are none of ours, what a mail program puts behind it is cut off', () => {
  for (const h of [
    '',
    '#',
    '#turm',
    '#leiter',
    '#entwurf',
    '#entwurf=',
    '#entwurf=1.',
    '#entwurf=2.abcdefghijklmnopqrstuvw',
    '#entwurf=1.kurz',
    null,
    undefined,
  ])
    assert.equal(T.ausAdresse(h), null, String(h));
  assert.equal(T.ausAdresse('#entwurf=1.abcdefghijklmnopqrstu).'), 'abcdefghijklmnopqrstu');
});

test('broken links do no harm: cut off, letters changed, other files, nothing at all', async () => {
  const p = paket('Garten', [
      ding({ typ: 'laube', x: 4, y: -30, az: 180 }, 0),
      ding({ typ: 'hochbeet', x: 1, y: -20, az: 90 }, 1),
    ]),
    t = await hin(p),
    los = async s => {
      try {
        return await her(s);
      } catch (e) {
        return e instanceof Error ? 'kaputt' : 'was?';
      }
    };
  for (let i = 1; i < t.length; i += 7) assert.equal(await los(t.slice(0, i)), 'kaputt', 'cut at ' + i);
  let heil = 0;
  for (let i = 0; i < t.length; i += 3) {
    const s = t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1),
      e = await los(s);
    if (e === 'kaputt' || e === null) continue;
    heil++;
    // a letter that changes a number or a name inside: what comes out is still a clean draft (v51: a choice whose name it hit is gone, the rest is as the catalogue has it)
    for (const it of e.items) {
      const o = GBKAT.opts(it.typ, it.o);
      for (const [k, v] of Object.entries(it.o)) assert.deepEqual(o[k], v, `${it.typ}.${k}`);
    }
  }
  assert.ok(heil < t.length / 3);
  const pack = s => zlib.deflateRawSync(s).toString('base64url');
  for (const s of [
    '',
    '{}',
    '[]',
    'null',
    '7',
    '"x"',
    '{"art":"etwas anderes","v":1}',
    JSON.stringify({ ...p, v: 2 }),
    JSON.stringify({ ...p, entwuerfe: [] }),
    JSON.stringify({ ...p, entwuerfe: [null] }),
    JSON.stringify(paket('leer', [])),
    'kein JSON',
  ])
    assert.equal(await los(pack(s)), null, s.slice(0, 40));
  for (const s of ['ä', 'abc def', '%%%', 'A', '-', '='.repeat(40)]) assert.equal(await los(s), 'kaputt', s);
});

test('too much is stopped: a small link that unpacks to a giant, too many things, too deep', async () => {
  const riese = zlib.deflateRawSync(Buffer.alloc(60e6, 32), { level: 9 }).toString('base64url');
  assert.ok(riese.length < 100000);
  const m0 = process.memoryUsage().arrayBuffers;
  await assert.rejects(T.gross(riese), /zu groß/);
  assert.ok(process.memoryUsage().arrayBuffers - m0 < 40e6, 'it did not fill the memory first');
  const viele = Array.from({ length: 5000 }, (_, i) => ({ id: i + 1, typ: 'kies', x: 0, y: 0, az: 0, o: {} })),
    q = T.lies(JSON.stringify(paket('viele', viele)));
  assert.equal(q.j.entwuerfe[0].items.length, T.MAXDINGE);
  assert.equal(q.weg, 5000 - T.MAXDINGE);
  let tief = '1';
  for (let i = 0; i < 40; i++) tief = `[${tief}]`;
  assert.equal(
    T.lies(
      JSON.stringify(paket('tief', [{ id: 1, typ: 'kies', x: 0, y: 0, az: 0, o: {} }])).replace(
        '"o":{}',
        `"o":{"a":${tief}}`
      )
    ),
    null
  );
});

test('meant badly: no markup, no strange keys, no numbers out of bounds, nothing unknown comes through', async () => {
  const p = paket(
      '<img src=x onerror=alert(1)>\u202e\n Garten',
      [
        {
          id: 1,
          typ: 'laube',
          x: 4,
          y: -30,
          az: 180,
          o: {
            w: 1e9,
            d: -5,
            farbe: '"><script>alert(1)</script>',
            name: '<b>x</b>',
            onclick: 'x',
            moebel: [
              { d: '<img>', x: 0, y: 0 },
              { d: 'stuhl', x: 0.5, y: 0.5 },
            ],
          },
        },
        { id: 2, typ: 'frei', x: 1, y: 1, az: 0, o: { name: '<svg onload=alert(1)>', teile: 'x' } },
        { id: 3, typ: '../../etwas', x: 1, y: 1, az: 0, o: {} },
        { id: 4, typ: 'gibt-es-nicht', x: 1, y: 1, az: 0, o: {} },
        { id: 5, typ: 'kies', x: 1e6, y: 1, az: 0, o: {} },
        { id: 6, typ: 'kies', x: null, y: 'a', az: 0, o: {} },
        { id: 'x', typ: 'kies', x: 2, y: 2, az: 'schief', o: [1, 2] },
      ],
      [
        { id: 'gibt-es-auch-nicht', x: 1, y: 1, jahr: 2027 },
        { id: 'phlox"><script>', x: 1, y: 1, jahr: 2027 },
      ]
    ),
    s = JSON.stringify(p).replace(
      '"best":{}',
      '"best":{"__proto__":{"boese":1},"constructor":{"prototype":{"boese":1}},"bungalow":{"dx":1}}'
    ),
    e = await her(zlib.deflateRawSync(s).toString('base64url')),
    t = JSON.stringify(e);
  assert.ok(!/[<>]/.test(t), t.slice(0, 300));
  assert.ok(!/onclick|boese|constructor|__proto__/.test(t));
  assert.equal({}.boese, undefined);
  assert.deepEqual(
    e.items.map(it => it.typ).filter(q => q !== 'frei'),
    ['laube', 'kies']
  );
  const L = e.items[0].o,
    G0 = GBKAT.typ('laube').lim;
  assert.ok(L.w <= G0.w[1] && L.d >= G0.d[0] && (L.moebel || []).every(q => /^[a-z0-9-]+$/.test(q.d)));
  assert.deepEqual(e.pflanzen, []);
  for (const it of e.items) assert.ok(GBBAU.build(it.typ, it.o), it.typ + ' can be built');
});

test('what was built after a picture has its plan beside the draft (V75), nothing else comes through there', async () => {
  const p = { ...paket('Orangerie', [ding({ typ: 'gartenbank', x: 1, y: 2, az: 0 }, 0)]), bau: { ab12c: { plan: { name: 'Bank', parts: [] }, name: 'Bank' } }, fremdes: { a: 1 } }, // prettier-ignore
    q = T.lies(await T.gross(await hin(p)));
  assert.deepEqual(q.j.bau, p.bau);
  assert.ok(!('fremdes' in q.j));
  for (const bau of [[1], 'x', 7, null]) assert.ok(!('bau' in T.lies(JSON.stringify({ ...p, bau })).j), String(bau));
});
