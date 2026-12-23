// natur-tagebuch: entries, days, the photos of one standpoint through the months, sums beside the plan, what is read from a photo – and what is
// not (the place) –, the diary as one file and back, the browser's store when it is full or not there
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GGTBREIN as R } from '../../src/gg/gg_tagebuch_rein.js';
import { GGTBDATEI as D } from '../../src/gg/gg_tagebuch_datei.js';
import { GGTBSPEICHER } from '../../src/gg/gg_tagebuch_speicher.js';
import { GGTBHEFT as H } from '../../src/gg/gg_tagebuch_heft.js';

const KAM = { x: 3, y: -12, z: 1.6, yaw: 320, pitch: -3, roll: 0.5, fov: 53 };
const foto = (id, sp, o = {}) => ({ id, w: 1600, h: 1200, b35: 26, sp, kam: sp ? KAM : null, zeit: '', ...o });
const e = (id, tag, o = {}) =>
  R.eintrag({
    id,
    tag,
    titel: 'Tag ' + tag,
    text: '',
    stunden: 0,
    kosten: 0,
    fotos: [],
    angelegt: 1,
    geaendert: 1,
    ...o,
  });

test('an entry is cleaned on reading, broken ones are left out', () => {
  const a = R.eintrag({
    id: 'e123',
    tag: '2026-05-09',
    zeit: '10:42',
    titel: '  Fundament gegossen  ',
    text: 'Zeile 1\r\nZeile 2\u0007\n\n',
    wetter: 'sonne',
    grad: 14.4,
    stunden: 6.5,
    kosten: 84.009,
    bau: { art: 'bau', id: 3, typ: 'laube', name: 'Gartenlaube', x: 1.23456, y: 2, entw: 'A', boese: 1 },
    fotos: [foto('f111', 's111'), { id: 'x' }, null],
    ort: [50.1, 10.7],
  });
  assert.equal(a.titel, 'Fundament gegossen');
  assert.equal(a.text, 'Zeile 1\nZeile 2');
  assert.equal(a.grad, 14);
  assert.equal(a.kosten, 84.01);
  assert.equal(a.fotos.length, 1);
  assert.deepEqual(a.bau, { art: 'bau', name: 'Gartenlaube', id: 3, typ: 'laube', x: 1.2346, y: 2, entw: 'A' });
  assert.ok(!('ort' in a));
  const q = R.foto(
    foto('f111', 's111', { paare: [{ u: 0.123456, v: 2, p: [1, 2, 3.00001] }, { u: 0.5, v: 0.5, p: [1, 2] }, null] })
  );
  assert.deepEqual(q.paare, [{ u: 0.1235, v: 1, p: [1, 2, 3] }]);
  assert.ok(!('paare' in R.foto(foto('f111', null))));
  assert.equal(R.eintrag({ id: 'e123', tag: '2026-02-30' }), null);
  assert.equal(R.eintrag({ id: '<b>', tag: '2026-02-03' }), null);
  assert.equal(R.eintrag(null), null);
  assert.equal(
    R.eintrag({ id: 'e123', tag: '2026-05-09', wetter: 'constructor', stunden: -3, kosten: NaN }).stunden,
    0
  );
  assert.equal(R.standpunkt({ id: 's111', kam: { ...KAM, fov: 900 } }), null);
  assert.equal(R.standpunkt({ id: 's111', kam: KAM }).name, 'Standpunkt');
  const ids = new Set(Array.from({ length: 500 }, () => R.neueId('e', 1, 0.5)));
  assert.equal(ids.size, 500);
});

test('days in words', () => {
  assert.equal(R.lang('2026-05-09'), 'Samstag, 9. Mai 2026');
  assert.equal(R.kurz('2026-10-03'), '3. Okt.');
  assert.equal(R.kurz('2026-05-03'), '3. Mai');
  assert.equal(R.tageZwischen('2026-03-28', '2026-03-30'), 2); // (over the change to summer time)
  assert.equal(R.okTag('2028-02-29'), true);
  assert.equal(R.okTag('2026-02-29'), false);
  assert.equal(R.okZeit('24:00'), false);
});

test('the photos of one standpoint in the order of the days, and their words', () => {
  const L = [
    e('e003', '2026-10-04', { fotos: [foto('f003', 's001')] }),
    e('e001', '2026-05-09', {
      zeit: '16:00',
      fotos: [foto('f001', 's001'), foto('f0b1', 's002'), foto('f0c1', 's001')],
    }),
    e('e002', '2026-07-18', { fotos: [foto('f002', 's001')] }),
    e('e004', '2026-08-01', { fotos: [foto('f004', 's001')], weg: 5 }),
    e('e005', '2026-05-09', { zeit: '09:00', fotos: [foto('f005', 's002')] }),
  ];
  const r = R.reihe(L, 's001');
  assert.deepEqual(
    r.map(q => q.f.id),
    ['f001', 'f0c1', 'f002', 'f003']
  );
  assert.deepEqual(R.reihenWorte(r), ['Mai', 'Mai', 'Juli', 'Oktober']);
  assert.deepEqual(R.reihenWorte(['2026-05-03', '2026-05-17', '2026-10-01']), ['3. Mai', '17. Mai', 'Oktober']);
  assert.deepEqual(R.reihenWorte(['2026-05-03', '2027-05-17']), ['Mai 2026', 'Mai 2027']);
  assert.deepEqual(R.reihe(L, null), []);
  assert.deepEqual(
    R.ordne(L).map(q => q.id),
    ['e005', 'e001', 'e002', 'e003']
  );
  const S = [
    { id: 's001', name: 'Tor' },
    { id: 's002', name: 'Bach' },
    { id: 's003', name: 'neu' },
  ];
  assert.deepEqual(
    R.reihen(L, S).map(q => [q.s.id, q.R.length]),
    [
      ['s001', 4],
      ['s002', 2],
      ['s003', 0],
    ]
  );
});

test('the time-lapse: every picture stands, then fades into the next, the last stays longer', () => {
  const o = { steh: 2, blende: 1, ende: 4 };
  assert.equal(R.film(3, 0, o).ganz, 10);
  assert.deepEqual([R.film(3, 1.9, o).a, R.film(3, 1.9, o).k], [0, 0]);
  const m = R.film(3, 2.5, o);
  assert.deepEqual([m.a, m.b, m.k], [0, 1, 0.5]);
  assert.deepEqual([R.film(3, 3.2, o).a, R.film(3, 3.2, o).k], [1, 0]);
  assert.deepEqual([R.film(3, 9.9, o).a, R.film(3, 99, o).a, R.film(3, 99, o).k], [2, 2, 0]);
  assert.equal(R.film(0, 1).ganz, 0);
  let vor = 0;
  for (let t = 0; t <= 10; t += 0.05) {
    const q = R.film(3, t, o),
      s = q.a + q.k;
    assert.ok(s >= vor - 1e-9);
    vor = s;
  }
});

test('hours and costs per building beside what the plan estimates', () => {
  const plan = [
    { art: 'bau', id: 3, typ: 'laube', name: 'Gartenlaube', x: 5, y: -20, entw: 'A', std: 96, alles: 1840, eigen: 960 },
    {
      art: 'bau',
      id: 7,
      typ: 'laube',
      name: 'Gartenlaube',
      x: 12,
      y: -30,
      entw: 'A',
      std: 60,
      alles: 1000,
      eigen: 500,
    },
    { art: 'umbau', id: 'bungalow:dach', name: 'Bungalow neu decken', std: 40, alles: 700, eigen: 700 },
  ];
  const b = (o = {}) => ({ art: 'bau', id: 3, typ: 'laube', name: 'Gartenlaube', x: 5, y: -20, entw: 'A', ...o });
  const L = [
    e('e001', '2026-05-09', { stunden: 6.5, kosten: 84.5, bau: b() }),
    e('e002', '2026-05-10', { stunden: 3.25, kosten: 0, bau: b({ id: 99 }) }), // the draft copied: another number, the same place
    e('e003', '2026-05-16', { stunden: 4, kosten: 20, bau: b({ id: 7, x: 12, y: -30 }) }),
    e('e004', '2026-06-01', {
      stunden: 5,
      kosten: 310,
      bau: { art: 'umbau', id: 'bungalow:dach', name: 'Bungalow neu decken' },
    }),
    e('e005', '2026-06-02', { stunden: 1 }),
    e('e006', '2026-06-03', { stunden: 50, bau: b(), weg: 9 }), // thrown away
    e('e007', '2026-06-04', { stunden: 2, kosten: 5, bau: b({ id: 4, x: 60, y: 60 }) }), // no longer in the draft
    e('e008', '2026-06-05', { stunden: 1.1, kosten: 0.1, bau: { art: 'frei', name: 'Zaun am Weg' } }),
    e('e009', '2026-06-05', { stunden: 1.2, kosten: 0.2, bau: { art: 'frei', name: 'zaun am weg' } }),
  ];
  const S = R.summen(L, plan),
    von = k => S.je.find(q => q.key === k);
  assert.equal(von('bau:3').stunden, 9.75);
  assert.equal(von('bau:3').kosten, 84.5);
  assert.equal(von('bau:3').plan.std, 96);
  assert.equal(von('bau:7').n, 1);
  assert.equal(von('umbau:bungalow:dach').plan.alles, 700);
  assert.equal(von('frei::zaun am weg').stunden, 2.3);
  assert.equal(von('frei::zaun am weg').kosten, 0.3);
  assert.equal(von('bau:laube:gartenlaube').plan, null);
  assert.equal(S.je[S.je.length - 1].name, 'Garten allgemein');
  assert.equal(S.ges.n, 8);
  assert.equal(S.ges.stunden, 24.05);
  assert.equal(S.ges.kosten, 419.8);
  assert.equal(S.ges.tage, 7);
  // the sum of the rows is the sum of all
  assert.equal(+S.je.reduce((s, q) => s + q.stunden, 0).toFixed(2), S.ges.stunden);
  assert.deepEqual(R.summen([], plan).je, []);
});

test('hours month by month: the empty ones between stay, over the turn of the year too', () => {
  const L = [
    e('e001', '2025-11-08', { stunden: 4 }),
    e('e002', '2025-11-29', { stunden: 2.5 }),
    e('e003', '2026-02-14', { stunden: 1.1 }),
    e('e004', '2026-02-15', { stunden: 1.2 }),
    e('e005', '2026-06-01', { kosten: 80 }), // costs only: no month of work
    e('e006', '2026-07-01', { stunden: 9, weg: 5 }), // thrown away
  ];
  assert.deepEqual(R.monate(L), [
    { m: '2025-11', stunden: 6.5, n: 2 },
    { m: '2025-12', stunden: 0, n: 0 },
    { m: '2026-01', stunden: 0, n: 0 },
    { m: '2026-02', stunden: 2.3, n: 2 },
  ]);
  assert.deepEqual(R.monate([]), []);
  assert.deepEqual(R.monate([e('e001', '2026-05-09', { kosten: 3 })]), []);
});

test('numbers as one writes them, and read again', () => {
  assert.equal(R.eur(1240), '1.240 €');
  assert.equal(R.eur(84.5), '84,50 €');
  assert.equal(R.eur(-12), '−12 €');
  assert.equal(R.std(6.5), '6,5 Stunden');
  assert.equal(R.std(1), '1 Stunde');
  for (const [s, v] of [
    ['1.240,50 €', 1240.5],
    ['1.240', 1240],
    ['12.5', 12.5],
    ['84', 84],
    ['−3', -3],
    ['', null],
    ['zwölf', null],
    ['1,2,3', null],
  ])
    assert.equal(R.lies(s), v, s);
  for (const [s, v] of [
    ['6,5', 6.5],
    ['2:30', 2.5],
    ['2 h 15', 2.25],
    ['90 min', 1.5],
    ['3 Std.', 3],
    ['1:75', null],
    ['-2', null],
  ])
    assert.equal(R.liesStunden(s), v, s);
});

// ---------------- a photo's own data, made by hand ----------------
const utf = t => new TextEncoder().encode(t);
function exif({ le = true, zeit = '2026:05:09 10:42:31', b35 = 26, ort = true, orientierung = 1 } = {}) {
  // TIFF: IFD0 { orientation, DateTime, Exif, GPS }, the Exif block { DateTimeOriginal, focal length }, the GPS block { latitude 50.49° N }
  const B = new Uint8Array(400),
    V = new DataView(B.buffer);
  B.set(utf(le ? 'II' : 'MM'), 0);
  V.setUint16(2, 42, le);
  V.setUint32(4, 8, le);
  const ein = (o, tag, typ, n, wert) => {
    V.setUint16(o, tag, le);
    V.setUint16(o + 2, typ, le);
    V.setUint32(o + 4, n, le);
    if (typ === 3) V.setUint16(o + 8, wert, le);
    else V.setUint32(o + 8, wert, le);
  };
  V.setUint16(8, ort ? 4 : 3, le);
  ein(10, 0x0112, 3, 1, orientierung);
  ein(22, 0x0132, 2, 20, 200);
  ein(34, 0x8769, 4, 1, 80);
  if (ort) ein(46, 0x8825, 4, 1, 120);
  V.setUint16(80, 2, le);
  ein(82, 0x9003, 2, 20, 220);
  ein(94, 0xa405, 3, 1, b35);
  V.setUint16(120, 1, le);
  ein(122, 0x0002, 5, 3, 260);
  B.set(utf('2030:01:01 00:00:00\0'), 200);
  B.set(utf(zeit + '\0'), 220);
  [50, 1, 29, 1, 24, 1].forEach((v, i) => V.setUint32(260 + i * 4, v, le));
  return B;
}
const kette = (...L) => {
  const B = new Uint8Array(L.reduce((s, q) => s + q.length, 0));
  let o = 0;
  for (const q of L) {
    B.set(q, o);
    o += q.length;
  }
  return B;
};
const jpeg = x =>
  kette(
    Uint8Array.of(0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2),
    Uint8Array.of(0xff, 0xe1, (x.length + 8) >> 8, (x.length + 8) & 255),
    utf('Exif\0\0'),
    x,
    Uint8Array.of(0xff, 0xda, 0, 2, 1, 2, 3, 4, 0xff, 0xd9)
  );
const png = x => {
  const n = new Uint8Array(4);
  new DataView(n.buffer).setUint32(0, x.length);
  return kette(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10), n, utf('eXIf'), x, new Uint8Array(4));
};
const webp = x => {
  const n = new Uint8Array(4);
  new DataView(n.buffer).setUint32(0, x.length, true);
  return kette(utf('RIFF'), new Uint8Array(4), utf('WEBP'), utf('EXIF'), n, x);
};

test('when a photo was taken and its lens – in every order of bytes and three kinds of file; never where', () => {
  for (const le of [true, false])
    for (const [art, f] of [
      ['jpeg', jpeg],
      ['png', png],
      ['webp', webp],
    ]) {
      const b = R.bilddaten(f(exif({ le })));
      assert.equal(b.art, art);
      assert.equal(b.tag, '2026-05-09');
      assert.equal(b.zeit, '10:42');
      assert.equal(b.von, 'aufnahme');
      assert.equal(b.b35, 26);
      assert.deepEqual(Object.keys(b).sort(), ['art', 'b35', 'tag', 'von', 'zeit']);
      assert.ok(!/50|29|ort|gps|lat/i.test(JSON.stringify({ ...b, art: '' })));
    }
  // without the camera's own time: the file's
  assert.equal(R.bilddaten(jpeg(exif({ zeit: '0000:00:00 00:00:00' }))).von, 'datei');
});

test('broken or strange files say nothing and break nothing', () => {
  const g = jpeg(exif());
  for (let n = 0; n < g.length; n += 7) assert.doesNotThrow(() => R.bilddaten(g.slice(0, n)));
  let s = 7;
  for (let i = 0; i < 300; i++) {
    const h = g.slice();
    for (let k = 0; k < 12; k++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      h[s % h.length] = (s >> 8) & 255;
    }
    assert.doesNotThrow(() => R.bilddaten(h));
  }
  assert.equal(R.bilddaten(kette(new Uint8Array(4), utf('ftypheic'), new Uint8Array(20))).art, 'heic');
  assert.equal(R.bilddaten(utf('irgendein Text, kein Bild')).art, '');
  assert.deepEqual(R.mass(4032, 3024, 1600), { w: 1600, h: 1200 });
  assert.deepEqual(R.mass(800, 600, 1600), { w: 800, h: 600 });
  assert.deepEqual(R.mass(3024, 4032, 1600), { w: 1200, h: 1600 });
});

// ---------------- the file ----------------
const bild = n =>
  new Blob([Uint8Array.from({ length: 900 + n }, (_, i) => (i * 7 + n * 13) & 255)], { type: 'image/jpeg' });
const TAGEBUCH = () => {
  const L = [
    e('e001', '2026-05-09', {
      titel: 'Fundament für die Laube – Größe geprüft',
      text: 'Erste Zeile.\nZweite Zeile mit „Anführung“.',
      stunden: 6.5,
      kosten: 84.5,
      wetter: 'sonne',
      grad: 14,
      bau: { art: 'bau', id: 3, typ: 'laube', name: 'Gartenlaube', x: 5, y: -20, entw: 'A' },
      fotos: [foto('f001', 's001'), foto('f0b1', null)],
    }),
    e('e002', '2026-07-18', { fotos: [foto('f002', 's001')] }),
    e('e009', '2026-08-01', { weg: 7, fotos: [foto('f009', 's009')] }),
  ];
  const S = [
    R.standpunkt({ id: 's001', name: 'Am Tor', kam: KAM, angelegt: 1, geaendert: 1 }),
    R.standpunkt({ id: 's009', name: 'ungenutzt', kam: KAM, angelegt: 1, geaendert: 1 }),
  ];
  const B = new Map([
    ['f001', bild(1)],
    ['f0b1', bild(2)],
    ['f002', bild(3)],
  ]);
  return { L, S, B };
};
const gleich = async (a, b) =>
  assert.deepEqual(new Uint8Array(await a.arrayBuffer()), new Uint8Array(await b.arrayBuffer()));

test('the diary as one file and back: every entry, every photo, every standpoint in use', async () => {
  const { L, S, B } = TAGEBUCH(),
    P = await D.packe({ eintraege: L, standpunkte: S, ts: Date.UTC(2026, 11, 23, 11) }, async id => B.get(id) || null);
  assert.equal(P.name, 'Bautagebuch-2026-12-23.zip');
  assert.deepEqual([P.bilder, P.eintraege, P.fehlen.length], [3, 2, 0]);
  const Z = await D.lies(P.blob);
  assert.equal(Z.ok, true);
  assert.deepEqual(Z.eintraege, L.slice(0, 2));
  assert.deepEqual(
    Z.standpunkte.map(s => s.id),
    ['s001']
  );
  for (const [id, b] of B) {
    const q = await Z.bild(id);
    assert.equal(q.type, 'image/jpeg');
    await gleich(q, b);
  }
  assert.equal(await Z.bild('f999'), null);
  // readable without the garden: names one understands, the text
  const M = await D.auspacken(P.blob);
  assert.ok([...M.keys()].includes('bilder/2026-05-09_Fundament-fuer-die-Laube-Groesse-geprueft_f001.jpg'));
  const t = await (await M.get('Bautagebuch.txt')()).text();
  assert.ok(
    t.includes('Samstag, 9. Mai 2026') && t.includes('Zweite Zeile mit „Anführung“.') && t.includes('6,5 Stunden')
  );
});

test('the file as the world expects it: the check sums and the list at the end', async () => {
  assert.equal(D.crc32(utf('123456789')), 0xcbf43926);
  const z = await D.zip([
      { name: 'ä.txt', blob: new Blob(['Hallo']) },
      { name: 'leer.txt', blob: new Blob([]) },
    ]),
    V = new DataView(await z.arrayBuffer());
  assert.equal(V.getUint32(0, true), 0x04034b50);
  assert.equal(V.getUint32(z.size - 22, true), 0x06054b50);
  assert.equal(V.getUint16(z.size - 12, true), 2);
  const M = await D.auspacken(z);
  assert.deepEqual([...M.keys()], ['ä.txt', 'leer.txt']);
  assert.equal(await (await M.get('ä.txt')()).text(), 'Hallo');
});

test('a wrong or broken file is refused in words', async () => {
  const { L, S, B } = TAGEBUCH(),
    P = await D.packe({ eintraege: L, standpunkte: S }, async id => B.get(id)),
    b = new Uint8Array(await P.blob.arrayBuffer());
  for (const x of [
    new Blob(['{}']),
    new Blob([]),
    new Blob([b.slice(0, 3000)]),
    await D.zip([{ name: 'a.txt', blob: new Blob(['a']) }]),
  ]) {
    const r = await D.lies(x);
    assert.equal(r.ok, false);
    assert.ok(r.grund.length > 10);
  }
  // one byte of a photo changed: the entry comes, the broken picture does not
  const c = b.slice(),
    M = await D.auspacken(P.blob),
    name = [...M.keys()].find(n => n.includes('f001'));
  // (the name stands in tagebuch.json first, then before the picture itself)
  const N = Buffer.from(name),
    wo = Buffer.from(c).indexOf(N, Buffer.from(c).indexOf(N) + 9) + N.length + 40;
  c[wo] ^= 255;
  const r = await D.lies(new Blob([c]));
  assert.equal(r.ok, true);
  assert.equal(await r.bild('f001'), null);
  assert.ok(await r.bild('f002'));
});

test('two diaries joined: the newer one of the same entry, nothing lost, what was thrown away comes back from the file', () => {
  const A = {
      eintraege: [e('e001', '2026-05-09', { geaendert: 5 }), e('e002', '2026-05-10', { geaendert: 5, weg: 6 })],
      standpunkte: [],
    },
    N = {
      eintraege: [
        e('e001', '2026-05-09', { geaendert: 9, titel: 'neuer' }),
        e('e002', '2026-05-10', { geaendert: 5 }),
        e('e003', '2026-05-11', {}),
      ],
      standpunkte: [R.standpunkt({ id: 's001', name: 'Tor', kam: KAM })],
    };
  const r = R.vereine(A, N);
  assert.deepEqual([r.neu, r.erneuert, r.gleich, r.standpunkte.length], [2, 1, 0, 1]);
  const n = R.vereine(N, A);
  assert.deepEqual([n.neu, n.erneuert, n.gleich], [0, 0, 2]);
});

// ---------------- the browser's store ----------------
// a small IndexedDB: stores with keys, transactions that hold all or nothing, a store that is full
function falscheIDB({ platz = 1e9, weg = false } = {}) {
  const lager = { eintraege: new Map(), standpunkte: new Map(), bilder: new Map() };
  const spaeter = f => setTimeout(f, 0);
  const Q = { lager, platz, benutzt: () => [...lager.bilder.values()].reduce((s, b) => s + b.blob.size, 0) };
  Q.open = () => {
    const r = {};
    spaeter(() => {
      if (weg) {
        r.error = Object.assign(new Error('nein'), { name: 'SecurityError' });
        return r.onerror && r.onerror({ preventDefault() {} });
      }
      const db = {
        objectStoreNames: { contains: () => true },
        createObjectStore: () => ({}),
        close() {},
        transaction(namen) {
          const neu = [],
            t = { error: null, abort() {} };
          const anfrage = (f, schreibt) => {
            const a = {};
            if (schreibt) neu.push(f);
            else
              spaeter(() => {
                a.result = f();
                if (a.onsuccess) a.onsuccess({ target: a });
              });
            return a;
          };
          t.objectStore = n => ({
            getAll: () => anfrage(() => [...lager[n].values()]),
            getAllKeys: () => anfrage(() => [...lager[n].keys()]),
            get: k => anfrage(() => lager[n].get(k)),
            put: v => anfrage(() => lager[n].set(v.id, v), true),
            delete: k => anfrage(() => lager[n].delete(k), true),
          });
          spaeter(() =>
            spaeter(() => {
              const alt = Object.fromEntries([].concat(namen).map(n => [n, new Map(lager[n])]));
              neu.forEach(f => f());
              if (Q.benutzt() > Q.platz) {
                for (const n of Object.keys(alt)) {
                  lager[n].clear();
                  for (const [k, v] of alt[n]) lager[n].set(k, v);
                }
                t.error = Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
                if (t.onabort) t.onabort();
              } else if (t.oncomplete) t.oncomplete();
            })
          );
          return t;
        },
      };
      r.result = db;
      if (r.onupgradeneeded) r.onupgradeneeded();
      if (r.onsuccess) r.onsuccess();
    });
    return r;
  };
  return Q;
}

test('kept in the browser and there again after a new start', async () => {
  const idb = falscheIDB(),
    A = GGTBSPEICHER.mach({ idb });
  assert.deepEqual(await A.oeffne(), { art: 'browser', grund: '' });
  const x = e('e001', '2026-05-09', { fotos: [foto('f001', null)] });
  assert.deepEqual(await A.schreibe({ eintraege: [x], bilder: [{ id: 'f001', blob: bild(1), klein: bild(2) }] }), {
    ok: true,
    grund: '',
  });
  const B = GGTBSPEICHER.mach({ idb });
  await B.oeffne();
  assert.deepEqual(B.eintraege(), [x]);
  await gleich(await B.bild('f001'), bild(1));
  await gleich(await B.bild('f001', true), bild(2));
  assert.equal(B.offen(), 0);
});

test('the store is full: said, and nothing is lost – the entry stays for this visit and is written as soon as there is room', async () => {
  const idb = falscheIDB({ platz: 1500 }),
    A = GGTBSPEICHER.mach({ idb });
  await A.oeffne();
  const x = e('e001', '2026-05-09', { fotos: [foto('f001', null)] }),
    y = e('e002', '2026-05-10', { fotos: [foto('f002', null)] });
  assert.equal((await A.schreibe({ eintraege: [x], bilder: [{ id: 'f001', blob: bild(1), klein: null }] })).ok, true);
  const r = await A.schreibe({ eintraege: [y], bilder: [{ id: 'f002', blob: bild(2), klein: null }] });
  assert.deepEqual([r.ok, r.grund], [false, 'voll']);
  assert.equal(A.offen(), 1);
  assert.equal(A.eintraege().length, 2);
  await gleich(await A.bild('f002'), bild(2));
  assert.equal(idb.lager.eintraege.size, 1); // all or nothing: no entry without its photo
  idb.platz = 1e6;
  assert.equal((await A.nachholen()).ok, true);
  assert.equal(A.offen(), 0);
  assert.equal(idb.lager.eintraege.size, 2);
});

test('no store at all (a private window): the diary works for this visit and says so', async () => {
  for (const idb of [falscheIDB({ weg: true }), null]) {
    const A = GGTBSPEICHER.mach({ idb });
    assert.equal((await A.oeffne()).art, 'fluechtig');
    const r = await A.schreibe({
      eintraege: [e('e001', '2026-05-09', { fotos: [foto('f001', null)] })],
      bilder: [{ id: 'f001', blob: bild(1), klein: null }],
    });
    assert.deepEqual([r.ok, r.grund], [false, 'weg']);
    assert.equal(A.eintraege().length, 1);
    assert.equal(A.offen(), 1);
    await gleich(await A.bild('f001'), bild(1));
  }
});

test('thrown away: it is kept for 30 days, then its photos go too', async () => {
  const idb = falscheIDB(),
    T = 1.8e12,
    A = GGTBSPEICHER.mach({ idb });
  await A.oeffne(T);
  const x = e('e001', '2026-05-09', { fotos: [foto('f001', null)] });
  await A.schreibe({ eintraege: [x], bilder: [{ id: 'f001', blob: bild(1), klein: null }] });
  await A.schreibe({ eintraege: [{ ...x, weg: T }] });
  const B = GGTBSPEICHER.mach({ idb });
  await B.oeffne(T + 29 * 864e5);
  assert.equal(B.eintraege().length, 1);
  assert.equal(R.ordne(B.eintraege()).length, 0);
  const C = GGTBSPEICHER.mach({ idb });
  await C.oeffne(T + 31 * 864e5);
  assert.equal(C.eintraege().length, 0);
  await C.geleert();
  assert.equal(idb.lager.eintraege.size + idb.lager.bilder.size, 0);
});

test('a photo that belongs to no page any more goes after two days, not before', async () => {
  const idb = falscheIDB(),
    T = 1.8e12,
    alt = R.neueId('f', T - 3 * 864e5, 0.5),
    neu = R.neueId('f', T - 3600e3, 0.5),
    da = R.neueId('f', T - 90 * 864e5, 0.5);
  for (const id of [alt, neu, da]) idb.lager.bilder.set(id, { id, blob: bild(1), klein: null });
  const x = e('e001', '2026-05-09', { fotos: [foto(da, null)] });
  idb.lager.eintraege.set(x.id, x);
  const A = GGTBSPEICHER.mach({ idb });
  await A.oeffne(T);
  await A.geleert();
  assert.deepEqual([...idb.lager.bilder.keys()].sort(), [neu, da].sort());
  // a page written by a later version, which this one cannot read: its photo is nobody's to throw away
  const fremd = R.neueId('f', T - 40 * 864e5, 0.5);
  idb.lager.bilder.set(fremd, { id: fremd, blob: bild(1), klein: null });
  idb.lager.eintraege.set('x9', { id: 'x9', v: 9, wann: 'später', fotos: [{ id: fremd }] });
  const B = GGTBSPEICHER.mach({ idb });
  await B.oeffne(T);
  await B.geleert();
  assert.equal(B.eintraege().length, 1);
  assert.ok(idb.lager.bilder.has(fremd));
});

// ---------------- the booklet ----------------
test('a long text goes on to the next sheet: nothing lost, nothing over the edge', () => {
  const satz = 'Heute haben wir die Balken aufgelegt und jeden einzeln mit der Wasserwaage geprüft. ',
    t = (satz.repeat(30) + '\n\n' + satz.repeat(9) + '\nEnde ohne Punkt').trim();
  for (const [h0, h] of [
    [12, 41],
    [3, 20],
    [41, 41],
    [1, 10],
  ]) {
    const L = H.umbrich(t, 80, h0, h);
    L.forEach((q, i) => assert.ok(H.zeilen(q, 80) <= (i ? h : h0), `${i}: ${H.zeilen(q, 80)}`));
    assert.equal(L.join(' ').replace(/\s+/g, ' ').trim(), t.replace(/\s+/g, ' '));
  }
  assert.deepEqual(H.umbrich('', 80, 5, 40), []);
  assert.equal(H.umbrich('x'.repeat(9000), 80, 5, 40).join('').length, 9000); // one endless word
});

test('the booklet: a cover, a sheet per day with a photo, days without one together, the row of a standpoint, the sums', () => {
  const plan = [
      {
        art: 'bau',
        id: 3,
        typ: 'laube',
        name: 'Gartenlaube',
        x: 5,
        y: -20,
        entw: 'A',
        std: 96,
        alles: 1840,
        eigen: 960,
      },
    ],
    bau = { art: 'bau', id: 3, typ: 'laube', name: 'Laube <alt>', x: 5, y: -20, entw: 'A' },
    L = [
      e('e001', '2026-05-09', {
        titel: 'Fundament & Kies',
        text: 'Kurz.',
        stunden: 6,
        kosten: 80,
        bau,
        fotos: [foto('f001', 's001'), foto('f0b1', null)],
      }),
      e('e002', '2026-05-12', { text: 'Nur Worte.', stunden: 1 }),
      e('e003', '2026-05-13', { text: 'Wieder nur Worte.' }),
      e('e004', '2026-07-18', { text: 'Wort '.repeat(900), fotos: [foto('f004', 's001')] }),
      e('e005', '2026-10-04', { fotos: [foto('f005', null, { w: 1200, h: 1600 })] }),
    ],
    P = H.plane({ eintraege: L, standpunkte: [{ id: 's001', name: 'Am Tor', R: R.reihe(L, 's001') }], plan });
  assert.deepEqual(
    P.blaetter.map(b => b.art),
    ['titel', 'tag', 'worte', 'tag', 'weiter', 'tag', 'reihe', 'summe']
  );
  assert.deepEqual([...P.bilder].sort(), ['f001', 'f004', 'f005', 'f0b1']);
  assert.equal(P.blaetter[0].bild.id, 'f004'); // the newest upright one is left: the cover takes a broad one
  assert.equal(P.blaetter[2].L.length, 2);
  assert.ok(P.blaetter[5].bild.hoch <= 122 && P.blaetter[5].bild.hoch * 0.75 <= 178);
  assert.deepEqual(
    P.blaetter[6].L.map(q => q.wort),
    ['Mai', 'Juli', 'So soll es werden']
  );
  const h = H.html(P, id => 'blob:' + id, { soll: new Map([['s001', 'blob:soll']]), leiste: true });
  assert.ok(h.includes('Fundament &amp; Kies') && h.includes('Gartenlaube') && !h.includes('<alt>'));
  assert.ok(h.includes('blob:soll') && h.includes('Mai bis Oktober 2026') && h.includes('1.840 €'));
  assert.equal((h.match(/<section class="b /g) || []).length, 8);
  assert.deepEqual(H.plane({ eintraege: [], standpunkte: [], plan }).blaetter, []);
  // a short day without a photo stands under the one before; an upright photo has its few words beside it
  const K = H.plane({
      eintraege: [
        e('e001', '2026-05-09', { fotos: [foto('f001', null)], text: 'Kies hinein.' }),
        e('e002', '2026-05-16', { titel: 'Holz geholt', text: 'Zwei Fuhren.' }),
        e('e003', '2026-05-23', { fotos: [foto('f003', null, { w: 1200, h: 1600 })], text: 'Feierabend.' }),
      ],
      standpunkte: [],
      plan,
    }),
    hK = H.html(K, id => 'blob:' + id);
  assert.deepEqual(
    K.blaetter.map(b => [b.art, (b.L || []).length, !!b.neben]),
    [
      ['titel', 0, false],
      ['tag', 1, false],
      ['tag', 0, true],
    ]
  );
  assert.ok(hK.includes('class="danach"') && hK.includes('Zwei Fuhren.') && hK.includes('class="neben"'));
  // a page may hold eight photos: the booklet leaves none of them out
  const acht = Array.from({ length: 8 }, (_, i) => foto('f10' + i, null)),
    V = H.plane({
      eintraege: [e('e009', '2026-06-01', { fotos: acht, text: 'Viel los heute.' })],
      standpunkte: [],
      plan,
    });
  assert.equal(V.bilder.length, 8);
  assert.equal((H.html(V, id => 'blob:' + id).match(/blob:f10[1-7]/g) || []).length, 7);
});
