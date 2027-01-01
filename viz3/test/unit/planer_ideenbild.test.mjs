// Ideas out of Pinterest, Instagram or a photo (src/grund/ideen/): what somebody brings, what its words say, what of it is offered, the corner that is built from it, and the
// body made of one thing in a picture. Only the pure parts; the window and the small networks are tried in the browser (test/planer_ideenbild.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import './hilfe_fenster.mjs';
import { IDQUELLE } from '../../src/grund/ideen/id_quelle.js';
import { IDTEXT } from '../../src/grund/ideen/id_text.js';
import { IDWORTE } from '../../src/grund/ideen/id_worte.js';
import { IDSICHT } from '../../src/grund/ideen/id_sicht.js';
import { IDFARBE } from '../../src/grund/ideen/id_farbe.js';
import { IDECKE } from '../../src/grund/ideen/id_ecke.js';
import { IDBILD } from '../../src/grund/ideen/id_bild.js';
import { IDFORM } from '../../src/grund/ideen/id_form.js';
import { IDTEILE } from '../../src/grund/ideen/id_teile.js';
import { MASS, altglas } from '../../src/grund/ideen/id_altglas.js';
import { IDSCHNITT } from '../../src/grund/ideen/id_schnitt.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';

const kurz = q => q && [q.art, q.pin || q.brett || q.code || '', q.url];

// ---------------- what somebody brings ----------------
test('a link says what it is, in a sentence, from any country, with whatever hangs behind it', () => {
  const FAELLE = {
    'https://www.pinterest.de/pin/123456789012/': [
      'pin',
      '123456789012',
      'https://www.pinterest.com/pin/123456789012/',
    ],
    'https://de.pinterest.com/pin/kleiner-garten--987654321098765/?lp=true': ['pin', '987654321098765', 'https://www.pinterest.com/pin/987654321098765/'], // prettier-ignore
    'schau mal https://pin.it/abC12dE.': ['kurz', '', 'https://pin.it/abC12dE'],
    'https://www.pinterest.co.uk/lena/garten-ideen/': [
      'brett',
      'garten-ideen',
      'https://www.pinterest.com/lena/garten-ideen/',
    ],
    'https://www.pinterest.de/lena/_saved/': ['profil', '', 'https://www.pinterest.com/lena/'],
    'https://www.pinterest.de/search/pins/?q=garten': ['seite', '', 'https://www.pinterest.de/search/pins/?q=garten'],
    'https://www.instagram.com/p/DAbc_12-x/?img_index=2': [
      'insta',
      'DAbc_12-x',
      'https://www.instagram.com/p/DAbc_12-x/',
    ],
    'https://www.instagram.com/gartenfreude/reel/DAbc12345/?igsh=xx': ['insta', 'DAbc12345', 'https://www.instagram.com/p/DAbc12345/'], // prettier-ignore
    'https://example.org/a.webp?x=1': ['bild', '', 'https://example.org/a.webp?x=1'],
    'pinterest.de/lena/terrasse': ['brett', 'terrasse', 'https://www.pinterest.com/lena/terrasse/'],
  };
  for (const [s, soll] of Object.entries(FAELLE)) assert.deepEqual(kurz(IDQUELLE.link(s)), soll, s);
  assert.equal(IDQUELLE.link('https://www.pinterest.com/lena/garten/pergola/').teil, 'pergola');
  for (const s of ['', 'nur ein Satz', 'javascript:alert(1)', 'ftp://pinterest.de/a/b'])
    assert.equal(IDQUELLE.link(s), null, s);
  // a page about something, a search: no picture comes from there, but its address says what it is about
  const thema = IDQUELLE.link('https://de.pinterest.com/ideas/feuerstelle-garten-pergola/957548106631/');
  assert.deepEqual(
    [thema.art, IDQUELLE.worte(thema.url), IDQUELLE.name(thema)],
    ['seite', 'ideas feuerstelle garten pergola', 'Pinterest']
  );
  assert.equal(
    IDQUELLE.worte('https://www.pinterest.de/search/pins/?q=rosenbogen%20mit%20bank&rs=typed'),
    'rosenbogen mit bank'
  );
});
test('a picture dragged over from Pinterest: its largest size, the pin it belongs to, what the page says about it', () => {
  const q = IDQUELLE.bringt({
    uri: 'https://de.pinterest.com/pin/55555555555/',
    html: '<a href="https://de.pinterest.com/pin/55555555555/"><img alt="Dies k&#246;nnte enthalten: eine Pergola mit Glyzinien &amp; Laternen" src="https://i.pinimg.com/236x/aa/1.jpg" srcset="https://i.pinimg.com/236x/aa/1.jpg 1x, https://i.pinimg.com/474x/aa/1.jpg 2x"></a>', // prettier-ignore
  });
  assert.equal(q.link.art, 'pin');
  assert.equal(q.bild, 'https://i.pinimg.com/736x/aa/1.jpg');
  assert.equal(q.alt, 'eine Pergola mit Glyzinien & Laternen');
  assert.equal(IDQUELLE.name(q.link), 'Pinterest');
  // a file of one's own, and nothing at all
  assert.equal(IDQUELLE.bringt({ dateien: [{ name: 'x.png', type: 'image/png' }] }).eigen, true);
  assert.equal(IDQUELLE.bringt({ dateien: [{ name: 'x.pdf', type: 'application/pdf' }] }), null);
  // (a photo of an iPhone on a Windows laptop has no type there)
  assert.equal(IDQUELLE.bringt({ dateien: [{ name: 'IMG_4711.HEIC', type: '' }] }).eigen, true);
  assert.equal(IDQUELLE.bringt({ text: 'nur Text' }), null);
});

// ---------------- one screenshot of many pictures ----------------
// paper of one colour with pictures on it (each point of them another colour), lines of text, plain buttons
function schirm(b, h, grund, { bilder = [], text = [], flach = [] }) {
  const px = new Uint8ClampedArray(b * h * 4);
  for (let i = 0; i < b * h; i++) px.set([...grund, 255], i * 4);
  const mal = ([x, y, w, k], f) => {
    for (let j = y; j < y + k; j++) for (let i = x; i < x + w; i++) px.set(f(i, j), (j * b + i) * 4);
  };
  for (const q of bilder)
    mal(q, (i, j) => [60 + ((i * 7 + j * 3) % 140), 70 + ((i * 3 + j * 11) % 120), 40 + ((i * j) % 90)]);
  for (const q of text) mal(q, (i, j) => ((i + j) % 5 ? grund : [120, 120, 120]));
  for (const q of flach) mal(q, () => [230, 0, 35]);
  return IDSCHNITT.teile(px, b, h).map(q => [q.x, q.y, q.b, q.h]);
}
test('a screenshot of a board is cut into its pictures: columns of different heights, text and buttons left out', () => {
  // Pinterest: a line above, three columns that are not aligned, words below some pictures
  const bilder = [[20, 90, 200, 260], [240, 90, 200, 150], [460, 90, 200, 300], [240, 300, 200, 220], [20, 400, 200, 140], [460, 430, 200, 110]], // prettier-ignore
    da = schirm(680, 560, [255, 255, 255], { bilder, text: [[200, 20, 260, 30], [240, 250, 150, 16], [20, 360, 120, 16]], flach: [[590, 14, 80, 40]] }); // prettier-ignore
  assert.deepEqual(
    da,
    bilder.slice().sort((p, q) => p[1] - q[1] || p[0] - q[0])
  );
  // Instagram: squares with four points between them, up to the edge, on black too
  const quadrate = [0, 1, 2, 3, 4, 5].map(i => [(i % 3) * 154, ((i / 3) | 0) * 154, 150, 150]);
  for (const f of [
    [255, 255, 255],
    [0, 0, 0],
  ])
    assert.deepEqual(schirm(458, 304, f, { bilder: quadrate }), quadrate);
  // one picture, two of them, nothing but text: no board
  assert.deepEqual(schirm(400, 300, [255, 255, 255], { bilder: [[0, 0, 400, 300]] }), []);
  assert.deepEqual(
    schirm(400, 300, [255, 255, 255], {
      bilder: [
        [10, 10, 180, 280],
        [210, 10, 180, 280],
      ],
    }),
    []
  );
  assert.deepEqual(
    schirm(600, 300, [255, 255, 255], {
      text: [
        [0, 0, 180, 300],
        [200, 0, 180, 300],
        [400, 0, 180, 300],
      ],
    }),
    []
  );
});

// ---------------- the words ----------------
test('the words under a picture, German and English, and no word inside another one', () => {
  const da = s => [...IDTEXT.finde(s)].filter(([, v]) => v >= 0.7).map(([k]) => k);
  const hat = (s, ...L) => L.forEach(k => assert.ok(da(s).includes(k), `${s}: ${k} fehlt in ${da(s)}`));
  hat(
    'Kleiner Reihenhausgarten: Holzterrasse mit Lounge, Hochbeete und Kiesweg',
    'holzdeck',
    'lounge',
    'hochbeet',
    'kies'
  );
  hat('Cozy backyard fire pit with string lights and adirondack chairs', 'feuerstelle', 'lichterkette', 'holzsessel');
  hat('Gartenbank unter der Kletterrose', 'bank', 'kletterrose');
  assert.deepEqual(da('Datenbank Prosecco Autobahn'), []);
  // words that only say what a place is for count where nothing more particular is named
  const alles = s => [...IDTEXT.finde(s).keys()].sort();
  assert.deepEqual(alles('Sitzplatz im Garten überdacht'), ['lounge', 'pergola']);
  assert.deepEqual(alles('Sitzplatz mit Hängematte unter dem Pavillon'), ['haengematte', 'pavillon']);
  assert.ok(!da('modern fire pit').includes('teich'));
  assert.deepEqual(IDTEXT.farben('weiße Hortensien, Lavendel in Violett'), ['weiss', 'violett']);
});
test('every concept has a name, something to be found by, and stands for something the planner has', () => {
  const ids = IDWORTE.LISTE.map(c => c.id),
    J = f =>
      JSON.parse(fs.readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + f, import.meta.url), 'utf8')),
    arten = new Set([...J('pflanzen.json').arten, ...ARTENNEU.arten].map(p => p.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const c of IDWORTE.LISTE) {
    assert.ok(c.name && c.en.length && c.en.every(Boolean), c.id);
    for (const p of c.was.pflanze || []) assert.ok(arten.has(p), `${c.id}: keine Pflanze ${p}`);
  }
  for (const [k, v] of Object.entries(IDSICHT.STATT))
    for (const x of [k, ...v.split(' ')]) assert.ok(IDWORTE.von(x), 'kein Begriff ' + x);
});
test('the sentences of the small model are those of the list', () => {
  const ort = new URL('../../planer/blick/', import.meta.url),
    L = JSON.parse(fs.readFileSync(new URL('liste.json', ort), 'utf8')),
    B = fs.readFileSync(new URL(L.worte.datei, ort)),
    n = B.readUInt32LE(0),
    K = JSON.parse(B.subarray(4, 4 + n).toString('utf8'));
  // (the concepts first; behind them how our own building patterns look, m:bank, and what there is none of, m:-auto: planer_muster.test.mjs)
  const begriffe = K.id.filter(k => !k.startsWith('m:'));
  assert.deepEqual(K.id.slice(0, begriffe.length), begriffe);
  assert.deepEqual([...begriffe].sort(), IDWORTE.LISTE.map(c => c.id).sort());
  assert.equal(B.length, 4 + n + K.von.length * 768);
  assert.equal(K.f.length, K.von.length);
  assert.equal(K.mehr.length, begriffe.length);
  for (const q of Object.values(L)) assert.ok(fs.statSync(new URL(q.datei, ort)).size > 0.9e6 * q.mb && /-[0-9a-f]{8}\./.test(q.datei), q.datei); // prettier-ignore
});

// ---------------- what is offered ----------------
test('what of it goes into the garden: the particular one instead of the general, one roof, what somebody says wins', () => {
  const an = (b, wille) => IDSICHT.marken(b, wille).filter(m => m.an).map(m => m.id); // prettier-ignore
  assert.deepEqual(an({ kletterrose: 0.9, rose: 0.95 }), ['kletterrose']);
  assert.deepEqual(an({ pergola: 0.9, pavillon: 0.8, lounge: 0.7 }), ['pergola', 'lounge']);
  assert.ok(!an({ pergola: 0.9, lounge: 0.7 }, { pergola: false }).includes('pergola'));
  assert.ok(an({ lounge: 0.7 }, { teich: true }).includes('teich'));
  // nothing sure: the likeliest alone
  assert.deepEqual(an({ bank: 0.4, teich: 0.3 }), ['bank']);
  assert.deepEqual(an({ bank: 0.1 }), []);
  // never more than one can take in
  assert.ok(an(Object.fromEntries(IDWORTE.LISTE.map(c => [c.id, 0.9]))).length <= 9);
});
test('two that stand for each other never throw each other out: a small greenhouse full of pots is a greenhouse', () => {
  const an = b => IDSICHT.marken(b).filter(m => m.an).map(m => m.id), // prettier-ignore
    // (what the small model said about the photo of a greenhouse made of old windows, 31 Dec 2026: the house three times, and none of the three was on)
    b = IDSICHT.zusammen({ blick: { kuebel: 0.94, orangerie: 0.83, rustikal: 0.74, steingarten: 0.73, sukkulente: 0.72, kraeuter: 0.67, gartenhaus: 0.65, gewaechshaus: 0.62, kies: 0.6, mediterran: 0.45 } }).b, // prettier-ignore
    A = an(b);
  assert.equal(A[0], 'gewaechshaus', A.join(' '));
  assert.ok(!A.includes('orangerie') && !A.includes('gartenhaus') && A.includes('sukkulente') && A.includes('kuebel'), A.join(' ')); // prettier-ignore
  assert.ok(!A.includes('steingarten'), 'succulents in pots are no rock garden');
  assert.match(IDECKE.name(IDSICHT.wahl(IDSICHT.marken(b), b)), /^Gewächshaus mit .*Sukkulenten/);
  assert.deepEqual(an({ orangerie: 0.8, gewaechshaus: 0.7 }), ['orangerie']);
  assert.deepEqual(an({ orangerie: 0.55, gewaechshaus: 0.83 }), ['gewaechshaus']);
  // chairs in it: a room of glass to sit in
  assert.ok(
    an(IDSICHT.zusammen({ blick: { orangerie: 0.8, gewaechshaus: 0.6, bistro: 0.7 } }).b).includes('orangerie')
  );
  // one that is not sure of itself throws nobody out
  assert.deepEqual(an({ rose: 0.7, kletterrose: 0.45 }), ['rose']);
  assert.deepEqual(an({ gewaechshaus: 0.69, orangerie: 0.45, rasen: 0.6 }), ['gewaechshaus', 'rasen']);
});
test('a greenhouse of old windows is one of its own: seen where it is, and no other house of glass or timber becomes one', () => {
  const an = blick => {
    const b = IDSICHT.zusammen({ blick }).b,
      M = IDSICHT.marken(b);
    return [M.filter(m => m.an).map(m => m.id), IDECKE.name(IDSICHT.wahl(M, b))];
  };
  // (as the small model sees the photo it was built after, whole and cut out of a page)
  for (const blick of [
    {
      altglas: 0.84,
      rustikal: 0.84,
      sukkulente: 0.69,
      steingarten: 0.65,
      kies: 0.66,
      kuebel: 0.57,
      gewaechshaus: 0.44,
      orangerie: 0.5,
      gartenhaus: 0.4,
    },
    {
      kuebel: 0.94,
      altglas: 0.83,
      orangerie: 0.84,
      rustikal: 0.73,
      sukkulente: 0.71,
      kraeuter: 0.65,
      gartenhaus: 0.63,
      gewaechshaus: 0.6,
    },
  ]) {
    // prettier-ignore
    const [A, name] = an(blick);
    assert.ok(A.includes('altglas') && !A.some(c => ['gewaechshaus', 'orangerie', 'gartenhaus', 'steingarten'].includes(c)), A.join(' ')); // prettier-ignore
    assert.match(name, /^Gewächshaus aus alten Fenstern mit .*(Sukkulenten|Kübelpflanzen)/);
  }
  // (a hall of glass, a shed with a red door, of the photos it was tried with)
  assert.deepEqual(an({ altglas: 0.81, gewaechshaus: 0.89, orangerie: 0.83 })[0], ['gewaechshaus']);
  assert.deepEqual(an({ altglas: 0.69, gartenhaus: 0.76 })[0], ['gartenhaus']);
  // (a small hut of shingles with one old window in it: nearly as much a shed, a waggon, a playhouse)
  assert.ok(!an({ altglas: 0.84, gartenhaus: 0.79, wagen: 0.78, holzlager: 0.69, spielhaus: 0.66 })[0].includes('altglas')); // prettier-ignore
  // (a glass case of old windows is one all the same)
  assert.equal(an({ altglas: 0.82, gartenhaus: 0.56, gewaechshaus: 0.19, wagen: 0.18 })[0][0], 'altglas');
  // described in words
  const w = IDSICHT.zusammen({ worte: IDTEXT.finde('Gewächshaus aus alten Fenstern, selbst gebaut') }).b;
  assert.equal(IDSICHT.marken(w).filter(m => m.an)[0].id, 'altglas');
  assert.ok(!IDSICHT.marken(IDSICHT.zusammen({ worte: IDTEXT.finde('Gewächshaus im Garten') }).b).some(m => m.id === 'altglas' && m.an)); // prettier-ignore
});
test('the greenhouse of old windows: as large as asked for, on the ground, its middle in the middle, light enough, and its name says all of it', () => {
  for (const q of [
    {},
    { w: 2.76, h: 2.98, d: 2.41 },
    { inhalt: 'k', holz: '5a3a22', lack: 'f2f2ee' },
    { inhalt: '0', w: 1.8, h: 1.95, d: 1.57 },
  ]) {
    // prettier-ignore
    const L = altglas(q),
      soll = ['w', 'h', 'd'].map((k, i) => q[k] || MASS[i]),
      u = [9, 9, 9],
      o = [-9, -9, -9];
    let n = 0;
    for (const t of L) {
      n += t.idx.length / 3;
      assert.ok(
        [t.pos, t.nor, t.uv, t.far].every(F => F.every(Number.isFinite)),
        t.name
      );
      assert.ok(t.far.every(v => v >= 0 && v <= 1) && t.idx.every(i => i < t.pos.length / 3), t.name);
      t.pos.forEach((v, i) => ((u[i % 3] = Math.min(u[i % 3], v)), (o[i % 3] = Math.max(o[i % 3], v))));
    }
    assert.ok(n > 4000 && n < 45000, 'triangles: ' + n);
    assert.ok(Math.abs(u[1]) < 0.02 && Math.abs(u[0] + o[0]) < 0.03 && Math.abs(u[2] + o[2]) < 0.01, [u, o].join(' '));
    soll.forEach((v, i) => assert.ok(Math.abs(o[i] - u[i] - v) < 0.09, `${'whd'[i]}: ${o[i] - u[i]} statt ${v}`));
  }
  assert.deepEqual(altglas({}), altglas({}), 'the same house each time');
  const id = IDFORM.kurz({ art: 'haus', mass: MASS, farbe: '8c7b64', mehr: 'f2f2ee01k000', nr: 'glas' }),
    q = IDFORM.lies(id);
  assert.deepEqual([q.art, q.mass, q.farbe, q.mehr, q.radien, q.nr], ['haus', MASS, '8c7b64', 'f2f2ee01k000', null, 'glas']); // prettier-ignore
});
test('a picture that shows no garden says so, words and look together are surer than one of them', () => {
  const k = IDWORTE.LISTE.find(c => c.g === 'sonst').id;
  assert.ok(IDSICHT.zusammen({ blick: { [k]: 0.95 } }).garten < 0.5);
  assert.equal(IDSICHT.zusammen({ blick: { pergola: 0.9, [k]: 0.6 } }).garten, 1);
  const w = new Map([['pergola', 0.9]]),
    z = q => IDSICHT.zusammen(q).b.pergola;
  assert.ok(z({ worte: w, blick: { pergola: 0.6 } }) > Math.max(z({ worte: w }), z({ blick: { pergola: 0.6 } })));
  assert.ok(z({ worte: w, blick: {} }) < z({ worte: w }));
  // (the words beside a pin speak of a wheelbarrow, its picture shows none)
  assert.ok(!IDSICHT.marken(IDSICHT.zusammen({ worte: new Map([['kraeuter', 1]]), blick: { gewaechshaus: 0.8 } }).b).some(m => m.id === 'kraeuter' && m.an)); // prettier-ignore
});
test('a board: what most of its pictures have in common comes first', () => {
  const V = IDSICHT.viele([
    { pergola: 0.9, lounge: 0.8 },
    { pergola: 0.7, teich: 0.9 },
    { pergola: 0.9, lounge: 0.6 },
    null,
  ]);
  assert.deepEqual(V.map(v => [v.id, v.n]), [['pergola', 3], ['lounge', 2], ['teich', 1]]); // prettier-ignore
  assert.ok(Math.abs(V[0].teil - 1) < 1e-9);
});

test('one corner out of a board: what is in many pictures, the most frequent thing to sit on, and nothing that turned up twice by chance', () => {
  const L = Array.from({ length: 12 }, (_, i) => ({
    ...(i < 6 ? { rasen: 0.9 } : {}),
    ...(i % 6 === 0 ? { trampolin: 0.7 } : {}),
    ...(i % 6 === 1 ? { lounge: 0.8 } : {}),
    ...(i === 2 ? { bank: 0.8 } : {}),
    ...(i % 3 === 0 ? { naturnah: 0.8 } : {}),
    ...(i % 2 ? { holzdunkel: 0.7 } : {}),
  }));
  const { b, stil } = IDSICHT.gemeinsam(L),
    an = IDSICHT.marken(b).filter(m => m.an).map(m => m.id); // prettier-ignore
  assert.deepEqual(an.sort(), ['lounge', 'rasen']);
  assert.ok(b.trampolin > 0.18 && b.trampolin < 0.5, 'angeboten, nicht gewählt: ' + b.trampolin);
  assert.equal(stil, 'naturnah');
  assert.ok(b.holzdunkel >= 0.5);
  // a board where every pin says something else, and most say nothing
  const W = [{ pergola: 0.9 }, { hochbeet: 0.9 }, {}, {}, {}, {}, null];
  assert.deepEqual(IDSICHT.marken(IDSICHT.gemeinsam(W).b).filter(m => m.an).map(m => m.id).sort(), ['hochbeet', 'pergola']); // prettier-ignore
});
test('from the pictures to a whole garden: the answers they give to its questions, and the ready-made one of the same spirit', () => {
  const W = IDSICHT.wuensche([{ hochbeet: 0.9, sandkasten: 0.8, feuerstelle: 0.9, sauna: 0.7, laendlich: 0.8 }]);
  assert.deepEqual(W.antworten, { wer: ['kinder'], wofuer: ['gemuese', 'feuer', 'spiel'], haus: 'sauna' });
  assert.equal(W.stil, 'laendlich');
  // (one pond on a board of ten asks for nothing yet, one in every second picture does)
  const brett = n => Array.from({ length: 10 }, (_, i) => (i < n ? { teich: 0.9, lounge: 0.8 } : { lounge: 0.8 }));
  assert.ok(!IDSICHT.wuensche(brett(1)).antworten.wofuer.includes('wasser'));
  assert.ok(IDSICHT.wuensche(brett(5)).antworten.wofuer.includes('wasser'));
  assert.deepEqual(IDSICHT.wuensche([null, {}]).antworten, { wer: [], wofuer: [] });
  const K = Object.entries({
      japan: 'Japanischer Garten mit Kies, Steinlaterne, Bambus und Fächerahorn',
      rosen: 'Rosengarten mit Rosenbogen, Kletterrosen, Lavendel und Bank',
      beete: 'Selbstversorger mit Hochbeeten, Gewächshaus, Beeren und Kräutern',
    }).map(([id, s]) => ({ id, worte: IDTEXT.finde(s) })),
    erste = b => (IDSICHT.gaerten([b], K)[0] || {}).id;
  assert.equal(erste({ japanisch: 0.8, ahorn: 0.7, kies: 0.6 }), 'japan');
  assert.equal(erste({ kletterrose: 0.9, lavendel: 0.5 }), 'rosen');
  assert.equal(erste({ hochbeet: 0.8, kies: 0.6 }), 'beete');
  assert.equal(erste({ trampolin: 0.9 }), undefined);
  assert.ok(IDSICHT.gaerten([{ kletterrose: 0.9 }], K)[0].wegen.includes('kletterrose'));
});

// ---------------- the corner ----------------
const IDEE = {
  lounge: { pergola: 0.9, lounge: 0.8, lichterkette: 0.7, holzdeck: 0.6, modern: 0.5, kuebel: 0.4 },
  essen: { esstisch: 0.9, pergola: 0.8, lichterkette: 0.7, mediterran: 0.6, lavendel: 0.7, kies: 0.6 },
  feuer: { feuerstelle: 0.9, holzsessel: 0.8, kies: 0.7, graeser: 0.5 },
  liege: { liege: 0.9, pool: 0.8, modern: 0.6, palme: 0.6 },
  teich: { teich: 0.9, bruecke: 0.5, findling: 0.5, japanisch: 0.7, ahorn: 0.6 },
  haus: { gartenhaus: 0.9, laendlich: 0.8, hortensie: 0.7, staudenbeet: 0.6 },
  beet: { hochbeet: 0.9, kies: 0.8, kraeuter: 0.6, erdbeere: 0.5 },
  kind: { sandkasten: 0.8, spielturm: 0.8, tipi: 0.5 },
  tor: { rosenbogen: 0.9, holzzaun: 0.7, laendlich: 0.8, rose: 0.8 },
  mauer: { steinmauer: 0.9, steingarten: 0.7, sukkulente: 0.5, bank: 0.4 },
  kueche: { aussenkueche: 0.9, pizzaofen: 0.7, esstisch: 0.6, naturstein: 0.6 },
};
test('typical ideas become corners in all three sizes: something stands in each, larger is not smaller, nothing is a hole in the list', () => {
  for (const [n, b] of Object.entries(IDEE)) {
    const Z = GBSZENEN.dazu(IDECKE.rezept({ id: 'idee-' + n, b, pflanzen: [] })),
      R = [];
    assert.ok(Z && Z.name, n);
    for (const g of [0, 1, 2]) {
      const L = GBSZENEN.baue(Z.id, { g, k: 0 });
      assert.ok(L.teile.length >= 1, `${n} ${g}`);
      assert.ok(
        [L.r, ...L.teile.flatMap(t => [t.x, t.y])].every(v => v == null || Number.isFinite(v)),
        `${n} ${g}`
      );
      assert.ok(GBSZENEN.kosten(L).eur >= 0);
      R.push(L.r);
    }
    assert.ok(R[2] >= R[0], `${n}: ${R}`);
  }
});
test('one thing alone is a corner without anything round it', () => {
  const Z = GBSZENEN.dazu(IDECKE.einzeln({ id: 'idee-ding-x', name: 'Laterne', ding: 'laterne', o: { ts: 'aa8866' } })),
    L = GBSZENEN.baue(Z.id, { g: 1, k: 0 });
  assert.equal(L.teile.length, 1);
  assert.equal(L.teile[0].d, 'laterne');
  assert.ok(Z.allein);
});

test('what is large, costly or alive goes into the garden by itself only when it is quite sure, or the surest thing of all', () => {
  const an = b => IDSICHT.marken(b).filter(m => m.an).map(m => m.id); // prettier-ignore
  assert.ok(
    !an({ gewaechshaus: 0.82, kraeuter: 0.86, huehner: 0.59 }).includes('huehner'),
    'a real photo of a greenhouse: no hens'
  );
  assert.ok(
    IDSICHT.marken({ gewaechshaus: 0.82, huehner: 0.59 }).some(m => m.id === 'huehner'),
    'they are offered'
  );
  assert.ok(an({ huehner: 0.59, kies: 0.4 }).includes('huehner'));
  assert.ok(an({ gewaechshaus: 0.82, huehner: 0.75 }).includes('huehner'));
});

// ---------------- its colours ----------------
test('the colours of a picture: how much of it they are, their names, and what they are painted with', () => {
  const b = 60,
    h = 40,
    px = new Uint8ClampedArray(b * h * 4);
  for (let i = 0; i < b * h; i++)
    px.set(i % b < 30 ? [232, 228, 220, 255] : i % b < 48 ? [122, 84, 52, 255] : [60, 110, 50, 255], i * 4);
  const P = IDFARBE.palette(px, b, h, { n: 6 });
  assert.ok(P.length >= 3);
  assert.ok(Math.abs(P.reduce((s, f) => s + f.teil, 0) - 1) < 0.05);
  for (const f of P) assert.match(f.hex, /^#[0-9a-f]{6}$/);
  const t = IDFARBE.toene(P, { weiss: false });
  for (const v of Object.values(t)) assert.match(v, /^([0-9a-f]{6})?$/);
});

// the palettes of three real photos: a red-brown pergola in front of a dark door, a white terrace whose roof lies in the shade, flagstones without any wood
test('the timber of a picture is its brown, not the shade under it; where nothing says how it looks, it stays as the catalogue has it', () => {
  const P = s => s.split(' ').map(e => (([h, t]) => ({ hex: '#' + h, teil: t / 100, lab: IDFARBE.vonHex(h), art: IDFARBE.art(IDFARBE.vonHex(h)) }))(e.split(':'))); // prettier-ignore
  const pergola = P('201a27:23 c9c6bb:13 fbfcfb:11 522a32:11 c49175:9 95a187:8 904c3e:6 87716e:6'),
    terrasse = P('2a2a1c:47 d5d4cf:16 606053:11 91918b:10 334614:8 537121:5'),
    platten = P('171818:24 848595:19 cae4d5:13 355032:13 4b4c52:12 82a382:7 cb648d:3');
  assert.equal(IDFARBE.toene(pergola, { dunkel: true }).th, '904c3e', 'dark wood is the dark brown in it');
  assert.equal(IDFARBE.holz(pergola, { dunkel: true }).hex, '#904c3e');
  for (const [n, q] of Object.entries({ terrasse, platten })) {
    assert.equal(IDFARBE.toene(q).th, '', n);
    assert.equal(IDFARBE.holz(q), null, n);
  }
  assert.equal(
    IDFARBE.toene(terrasse, { dunkel: true }).th,
    '2a2a1c',
    'black where the model says so and nothing brown is there'
  );
  assert.equal(IDFARBE.holz(terrasse, { dunkel: true }).farbe, 'schwarz');
  assert.equal(IDFARBE.toene(pergola, { weiss: true }).th, 'eeebe3');
  assert.equal(
    IDFARBE.toene(P('1c1c1d:62 555556:20 e8e4da:12 b98a4a:5'), { dunkel: true }).th,
    '1c1c1d',
    'a black lantern with a little brass on it is black'
  );
  assert.equal(IDFARBE.holz(pergola, { weiss: true }).farbe, 'weiss');
});

// ---------------- a body out of a cut-out ----------------
// a mask of 512 × 512 as the scissors give it, and the picture's size
const maske = fn => ({ b: 512, h: 512, m: Uint8Array.from({ length: 512 * 512 }, (_, i) => (fn((i % 512) + 0.5, ((i / 512) | 0) + 0.5) ? 255 : 0)) }); // prettier-ignore
const MASKEN = {
  topf: [
    maske((x, y) => y > 120 && y < 400 && Math.abs(x - 256) < 120 - (y - 120) * 0.15),
    [0.5, 0.5],
    'kuebel',
    'rund',
  ],
  kugel: [maske((x, y) => Math.hypot(x - 256, y - 256) < 130), [0.5, 0.5], 'buchs', 'rund'],
  figur: [maske((x, y) => Math.hypot(x - 256, y - 150) < 50 || (y > 180 && y < 420 && Math.abs(x - 256) < 60 + (y - 180) * 0.35)), [0.5, 0.5], 'skulptur', 'figur'], // prettier-ignore
  gitter: [
    maske((x, y) => x > 120 && x < 392 && y > 90 && y < 420 && (x % 45 < 12 || y % 45 < 12)),
    [0.5, 0.5],
    'rankgitter',
    'flach',
  ],
};
// every edge of a closed body is walked once in each direction
function offen({ pos, idx }) {
  const N = new Map(),
    k = i => [0, 1, 2].map(j => Math.round(pos[i * 3 + j] * 1e5) + 0).join();
  for (let i = 0; i < idx.length; i += 3) {
    const T = [idx[i], idx[i + 1], idx[i + 2]].map(k);
    if (new Set(T).size === 3) for (let j = 0; j < 3; j++) N.set(T[j] + '|' + T[(j + 1) % 3], (N.get(T[j] + '|' + T[(j + 1) % 3]) || 0) + 1); // prettier-ignore
  }
  return [...N].filter(([e, n]) => (N.get(e.split('|').reverse().join('|')) || 0) !== n).length;
}
const inhalt = ({ pos: P, idx: I }) => {
  let v = 0;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i], I[i + 1], I[i + 2]].map(k => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]]);
    v +=
      (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) /
      6;
  }
  return v;
};
test('a thing of a picture becomes a closed body of the height one says, turned, rounded or flat as suits it', () => {
  for (const [n, [m, p, was, soll]] of Object.entries(MASKEN)) {
    const M = IDFORM.schneide(m, p, 1024, 1024);
    assert.ok(M, n);
    assert.equal(IDFORM.art(M, was), soll, n);
    for (const art of ['rund', 'figur', 'flach']) {
      const N = IDFORM.netz(M, art, 0.8, null);
      assert.ok(N.pos.every(Number.isFinite), `${n} ${art}`);
      // (a panel is two pictures of itself with an edge between them: what is cut away in them is clear, not open)
      if (art !== 'flach') assert.equal(offen(N), 0, `${n} ${art}: offene Kanten`);
      if (art !== 'flach') assert.ok(inhalt(N) > 0, `${n} ${art}: außen ist außen`);
      assert.ok(Math.abs(N.mass[1] - 0.8) < 0.09, `${n} ${art}: ${N.mass}`);
      assert.ok(N.pos.length / 3 < 12200, `${n} ${art}: ${N.pos.length / 3} Punkte`);
      const ys = N.pos.filter((_, i) => i % 3 === 1);
      assert.ok(Math.abs(ys.reduce((a, b) => Math.min(a, b))) < 0.02, `${n} ${art} steht auf dem Boden`);
    }
  }
});
test('a house behind the trunk of a tree is two pieces, and crumbs beside it are none', () => {
  const [b, h] = [200, 120],
    m = new Uint8Array(b * h),
    voll = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) m.fill(255, y * b + x0, y * b + x1); }; // prettier-ignore
  voll(40, 30, 90, 100); // its left part
  voll(100, 30, 150, 100); // its right part, the trunk between them
  voll(180, 10, 186, 16); // a crumb
  const eins = IDFORM.schneide({ b, h, m }, [[0.3, 0.5]], 1000, 600),
    alle = IDFORM.schneide({ b, h, m }, [[0.3, 0.5]], 1000, 600, 300, 0.04);
  assert.deepEqual([eins.x0, eins.x1], [0.2, 0.45]);
  assert.deepEqual([alle.x0, alle.x1], [0.2, 0.75]);
  assert.ok(alle.a[Math.floor(alle.h / 2) * alle.b + Math.floor(alle.b * 0.49)] < 128, 'between them nothing');
  assert.ok(alle.a[Math.floor(alle.h / 2) * alle.b + Math.floor(alle.b * 0.9)] > 200);
});
test('a canvas that cannot be read is read by way of a copy', () => {
  const war = globalThis.document,
    leser = (b, h, geht) => ({ width: b, height: h, getContext: () => ({ drawImage() {}, getImageData: (x, y, u, v) => { if (!geht) throw new Error('nein'); return { data: new Uint8ClampedArray(u * v * 4).fill(7) }; } }) }); // prettier-ignore
  try {
    globalThis.document = { createElement: () => leser(0, 0, true) };
    assert.equal(IDBILD.px(leser(3, 2, false)).length, 24);
    globalThis.document = { createElement: () => leser(0, 0, false) };
    assert.throws(() => IDBILD.px(leser(3, 2, false)), /nein/);
  } finally {
    globalThis.document = war;
  }
});
test('beside the thing there is nothing to cut out', () => {
  assert.equal(IDFORM.schneide(MASKEN.kugel[0], [0.02, 0.02], 1024, 1024), null);
});
test('the name of such a thing says enough for a plain stand-in elsewhere, and nothing about the picture', () => {
  for (const art of ['rund', 'figur', 'flach']) {
    const M = IDFORM.schneide(MASKEN.topf[0], [0.5, 0.5], 1024, 1024),
      N = IDFORM.netz(M, art, 0.45, null),
      id = IDFORM.kurz({ art, mass: N.mass, radien: art === 'flach' ? null : IDFORM.kontur(M).radien, farbe: 'a1b2c3', nr: 'abc12' }), // prettier-ignore
      q = IDFORM.lies(id);
    assert.match(id, /^eigen-[a-z0-9-]{8,40}$/);
    assert.equal(q.art, art);
    assert.equal(q.nr, 'abc12');
    q.mass.forEach((v, i) => assert.ok(Math.abs(v - N.mass[i]) < 0.011, `${art} ${q.mass} ${N.mass}`));
  }
  for (const s of ['', 'eigen-', 'bank', 'eigen-x99', 'eigen-r1', 'eigen-r0a0b0c12345-x'])
    assert.doesNotThrow(() => IDFORM.lies(s), s);
});

// ---------------- a 3D model out of a file ----------------
// a box from a to b, every side with corners of its own
function kiste([x0, y0, z0], [x1, y1, z1], stoff) {
  const pos = [],
    nor = [],
    idx = [];
  for (const [a, s] of [
    [0, -1],
    [0, 1],
    [1, -1],
    [1, 1],
    [2, -1],
    [2, 1],
  ]) {
    // prettier-ignore
    const o = pos.length / 3,
      [u, v] = [(a + 1) % 3, (a + 2) % 3],
      A = [x0, y0, z0],
      B = [x1, y1, z1];
    for (const [p, q] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      // prettier-ignore
      const e = [0, 0, 0],
        n = [0, 0, 0];
      e[a] = s > 0 ? B[a] : A[a];
      e[u] = p ? B[u] : A[u];
      e[v] = q ? B[v] : A[v];
      n[a] = s;
      pos.push(...e);
      nor.push(...n);
    }
    idx.push(...(s > 0 ? [o, o + 1, o + 2, o, o + 2, o + 3] : [o, o + 2, o + 1, o, o + 3, o + 2]));
  }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: null, idx: new Uint32Array(idx), far: null, stoff: { r: 0.8, m: 0, ...stoff } }; // prettier-ignore
}
test('a model out of a file stands on the ground, as tall as one says, with its front where ours is', () => {
  // (something red sticks out at the front, +z in a file)
  const L = [
      kiste([4, 2, -1], [6, 4, 1], { farbe: [0.2, 0.2, 0.2] }),
      kiste([4.8, 2.8, 1], [5.2, 3.2, 1.6], { farbe: [0.8, 0, 0] }),
    ],
    mass = IDTEILE.stelle(L, 1);
  mass.forEach((v, i) => assert.ok(Math.abs(v - [1, 1, 1.3][i]) < 1e-5, String(mass)));
  const [a, b] = IDTEILE.kasten(L);
  assert.ok(Math.abs(a[1]) < 1e-6 && Math.abs(b[1] - 1) < 1e-5);
  assert.ok(Math.abs(a[0] + b[0]) < 1e-5 && Math.abs(a[2] + b[2]) < 1e-5, 'in der Mitte');
  assert.ok(Math.abs(IDTEILE.kasten([L[1]])[0][2] - a[2]) < 1e-5, 'das Vordere zeigt nach −z');
  assert.ok(inhalt(L[0]) > 0, 'außen bleibt außen');
  // plain parts become one, with their colours at the points
  const F = IDTEILE.fasse(L);
  assert.equal(F.length, 1);
  assert.equal(IDTEILE.dreiecke(F), 24);
  assert.deepEqual(
    [...F[0].far.slice(-3)].map(v => Math.round(v * 10)),
    [8, 0, 0]
  );
  // its picture: from the front, the red one is in sight, clear around it
  const B = IDTEILE.skizze(F, 120),
    rot = Array.from({ length: B.b * B.h }, (_, i) => B.px.slice(i * 4, i * 4 + 4)).filter(
      p => p[3] > 200 && p[0] > 90 && p[1] < 30
    ).length;
  assert.ok(Math.max(B.b, B.h) <= 122 && Math.max(B.b, B.h) > 100, `${B.b} × ${B.h}`);
  assert.ok(rot > 60, rot + ' rote Punkte');
  assert.equal(B.px[3], 0);
  assert.match(B.farbe, /^[0-9a-f]{6}$/);
});

test('a picture out of a search brings its own address, a profile the name of whoever it belongs to (F20)', () => {
  const B = 'https://www.garten-beispiel.de/bilder/orangerie.jpg?w=1600',
    g = `https://www.google.com/imgres?q=orangerie&imgurl=${encodeURIComponent(B)}&imgrefurl=https%3A%2F%2Fwww.garten-beispiel.de%2F&docid=x`;
  assert.deepEqual(kurz(IDQUELLE.link(g)), ['bild', '', B]);
  assert.equal(IDQUELLE.link(g.replace('google.com', 'google.de')).url, B);
  assert.equal(IDQUELLE.link('https://www.bing.com/images/search?view=detailV2&mediaurl=' + encodeURIComponent(B)).url, B); // prettier-ignore
  // (dragged out of Google's results: a small picture drawn into the page, and round it the link that knows the large one)
  const q = IDQUELLE.bringt({ html: `<a href="${g.replace(/&/g, '&amp;')}"><img src="data:image/jpeg;base64,/9j/4AAQ" alt="Orangerie im Park"></a>`, uri: g }); // prettier-ignore
  assert.equal(q.bild, B);
  assert.equal(q.alt, 'Orangerie im Park');
  assert.equal(IDQUELLE.link('https://www.google.com/imgres?imgurl=javascript:alert(1)').art, 'seite');
  assert.equal(IDQUELLE.link('https://www.pinterest.de/gartenfee_erfunden/').nutzer, 'gartenfee_erfunden');
});

test('a photo as the iPhone stores it is known by its first bytes, whatever it is called', async () => {
  const f = (...w) => new Blob([new Uint8Array([0, 0, 0, 36]), ...w, new Uint8Array(60)]);
  assert.equal(await IDBILD.heic(f('ftypheic')), true);
  assert.equal(await IDBILD.heic(f('ftypmif1')), true);
  assert.equal(await IDBILD.heic(f('ftypavif')), false);
  assert.equal(await IDBILD.heic(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1])])), false); // prettier-ignore
  assert.equal(await IDBILD.heic(new Blob([])), false);
});

// ---------------- its size (F20, 1.1.2027) ----------------
test('the name of a thing out of a picture can say another size, and nothing else of it changes', () => {
  for (const q of [
    { art: 'bau', mass: [2.5, 2.4, 3.1], farbe: '3c3f42', nr: 'ab12c' },
    { art: 'rund', mass: [0.3, 0.4, 0.3], radien: [0.1, 0.3, 0.2], farbe: '885522', nr: 'zz9q' },
  ]) {
    const a = IDFORM.kurz(q),
      b = IDFORM.anders(a, [5, 4.8, 6.2]);
    assert.deepEqual(IDFORM.lies(b), { ...IDFORM.lies(a), mass: [5, 4.8, 6.2] });
    assert.equal(IDFORM.anders(b, q.mass), a);
  }
  // (two signs for a measure: 12,95 m, and never nothing)
  const g = IDFORM.lies(IDFORM.anders(IDFORM.kurz({ art: 'bau', mass: [1, 1, 1], farbe: 'ffffff', nr: 'aaaa' }), [40, 0, 2])).mass; // prettier-ignore
  assert.deepEqual(g, [12.95, 0.01, 2]);
  assert.equal(IDFORM.anders('bank', [1, 1, 1]), 'bank');
});

// ---------------- pictures without colour (the search, 1.1.2027) ----------------
test('a photograph of before there was colour is known by its points, and nothing else is taken for one', () => {
  const bild = (n, fn) => Uint8ClampedArray.from({ length: n * 4 }, (_, i) => (i % 4 === 3 ? 255 : fn(i >> 2)[i % 4])),
    zufall = i => ((i * 7919) % 101) / 101;
  const grau = i => Array(3).fill(20 + 200 * zufall(i)),
    sepia = i => { const h = 60 + 150 * zufall(i); return [h + 18, h, h - 26]; }, // prettier-ignore
    wiese = i => (i % 3 ? [70 + 60 * zufall(i), 120 + 50 * zufall(i + 5), 40 + 30 * zufall(i + 9)] : [150 + 40 * zufall(i), 160 + 40 * zufall(i), 190 + 50 * zufall(i)]); // prettier-ignore
  assert.equal(IDBILD.einfarbig(bild(144, grau)), true);
  assert.equal(IDBILD.einfarbig(bild(144, sepia)), true);
  assert.equal(IDBILD.einfarbig(bild(144, i => (i % 12 === 11 ? [[200, 30, 40], [30, 160, 60], [40, 60, 200]][i % 3] : grau(i)))), true, 'a strip of colours beside it'); // prettier-ignore
  assert.equal(IDBILD.einfarbig(bild(144, wiese)), false);
  assert.equal(
    IDBILD.einfarbig(bild(144, i => (i % 5 ? grau(i) : [90, 140, 60]))),
    false,
    'a grey wall with green before it'
  );
  assert.equal(IDBILD.einfarbig(bild(144, () => [90, 130, 80])), false, 'a plain area is no photograph');
});
