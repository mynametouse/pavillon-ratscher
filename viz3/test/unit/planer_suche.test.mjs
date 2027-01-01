// The search for pictures inside the planner (src/grund/ideen/id_suche.js, F20): German words of the garden as two free collections know them, what comes first, and what happens when one of
// them is silent. Nobody is asked here: both services are played.
//      node --test viz3/test/unit/planer_suche.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDSUCHE } from '../../src/grund/ideen/id_suche.js';
import { IDWORTE } from '../../src/grund/ideen/id_worte.js';

const { frage, anfragen, lies, wert, waehle } = IDSUCHE,
  kurz = w => (F => [F.en, F.erst, F.de])(frage(w));

// ---------------- the words ----------------
test('German words of the garden are asked in English, with their colour and their material, and as they were typed', () => {
  for (const [w, ...soll] of [
    ['Orangerie', 'orangery', 'orangery', 'Orangerie'],
    ['Pergola aus Holz', 'wooden pergola', 'pergola', 'Pergola'],
    ['rote Bank im Garten', 'red garden bench', 'garden bench', 'Bank'],
    [
      'Gewächshaus aus alten Fenstern',
      'greenhouse old windows',
      'greenhouse old windows',
      'Gewächshaus aus alten Fenstern',
    ],
    ['GARTENHÄUSER', 'garden shed', 'garden shed', 'GARTENHÄUSER'],
    ['japanischer Garten', 'japanese garden', 'japanese garden', 'japanischer Garten'],
    ['Feuerstelle mit Bänken', 'fire pit bench', 'fire pit', 'Feuerstelle'],
    // (a compound nobody wrote down: the last part says what it is, the first one which)
    ['Metallpavillon', 'metal gazebo', 'gazebo', 'Metallpavillon'],
    ['Bambuszaun', 'bamboo garden fence', 'garden fence', 'Bambuszaun'],
    ['rot', 'red garden', 'red garden', 'rot'],
  ])
    assert.deepEqual(kurz(w), soll, w);
});
test('what the list does not know is asked as it was typed, and no word is found inside another that has nothing to do with it', () => {
  for (const w of ['Xylophon', 'garden bench', 'Traktor', 'Datenbank', 'aus mit'])
    assert.deepEqual(kurz(w), ['', '', w], w);
  assert.equal(frage(' … ').wort, '');
});
test('everything the planner has a German name for is known in English', () => {
  const ohne = IDWORTE.LISTE.filter(b => !['stil', 'zeit', 'stoff', 'sonst'].includes(b.g) && !frage(b.name).en).map(
    b => b.name
  );
  assert.deepEqual(ohne, []);
});

// ---------------- what is asked ----------------
test('two short questions at most for each service and one for the drawers of Commons, and nothing but the words goes there', () => {
  for (const w of ['Gartenhaus', 'Gartenbank aus Holz, weiß', 'Xylophon', 'Orangerie Potsdam', 'garden bench']) {
    const Q = anfragen(frage(w));
    for (const bei of ['openverse', 'commons'])
      assert.ok([1, 2].includes(Q.filter(q => q.bei === bei && !q.fach).length), `${w}: ${bei}`);
    assert.ok(Q.filter(q => q.fach).length <= 1 && Q.filter(q => q.fach).every(q => q.bei === 'commons'), w);
    assert.equal(new Set(Q.map(q => q.adr)).size, Q.length, w);
  }
  const [o, , c, d, f] = anfragen(frage('Gartenhaus'), 3).map(q => new URL(q.adr));
  assert.equal(o.origin + o.pathname, 'https://api.openverse.org/v1/images/');
  const { source, ...rest } = Object.fromEntries(o.searchParams);
  assert.deepEqual(rest, { q: 'garden shed', page: '3', page_size: '20', license_type: 'commercial,modification' });
  assert.ok(source.startsWith('flickr') && !/museum|met\b|smithsonian|europeana|wikimedia/.test(source));
  assert.equal(c.origin + c.pathname, 'https://commons.wikimedia.org/w/api.php');
  assert.deepEqual(
    ['gsrsearch', 'gsroffset', 'origin', 'iiurlwidth', 'gsrnamespace'].map(k => c.searchParams.get(k)),
    ['garden shed filetype:bitmap', '48', '*', '330', '6']
  );
  assert.equal(d.searchParams.get('gsrsearch'), 'Gartenhaus filetype:bitmap');
  // (the drawers bear the plural: „Garden sheds“, „Aviaries“, „Park benches“)
  assert.equal(f.searchParams.get('gsrsearch'), 'incategory:"Garden sheds|Garden shed|Wooden sheds|Wooden shed" filetype:bitmap'); // prettier-ignore
  const fach = w => frage(w).fach.filter((_, i) => !(i % 2));
  assert.deepEqual([fach('Voliere'), fach('Gartenbank')], [['Aviaries', 'Garden aviaries'], ['Garden benches', 'Park benches']]); // prettier-ignore
  assert.deepEqual([frage('Xylophon').fach, frage('japanischer Garten').fach], [[], []], 'no thing, no drawer');
});

// ---------------- what they answer ----------------
const o = (id, title, mehr = {}) => ({ id, title, creator: 'Erna Erfunden', license: 'by', license_version: '2.0', foreign_landing_url: `https://www.flickr.com/photos/erna/${id}`, url: `https://live.staticflickr.com/1/${id}_abc1_b.jpg`, thumbnail: `https://api.openverse.org/v1/images/${id}/thumb/`, width: 1024, height: 683, tags: [], ...mehr }), // prettier-ignore
  c = (pageid, title, mehr = {}, meta = {}) => ({ pageid, index: pageid, title: `File:${title}.jpg`, imageinfo: [{ url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${pageid}.jpg`, thumburl: `https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/${pageid}.jpg/330px-${pageid}.jpg?utm_source=commons.wikimedia.org&utm_content=thumbnail`, descriptionurl: `https://commons.wikimedia.org/wiki/File:${pageid}.jpg`, width: 4000, height: 3000, mime: 'image/jpeg', extmetadata: Object.fromEntries(Object.entries({ Artist: 'Otto Ohne', LicenseShortName: 'CC BY-SA 4.0', ...meta }).map(([k, value]) => [k, { value }])), ...mehr }] }); // prettier-ignore
const feld = (e, ...k) => k.map(x => e[x]);

test('Openverse: Flickr in two sizes, everything else through Openverse itself, with name, licence and page', () => {
  const [a, b, d, s] = lies.openverse({ results: [
    o('11', 'Garden shed &amp; bench <b>new</b>'),
    o('12', 'DSC_0123.JPG', { url: 'https://cdn.stocksnap.io/img-thumbs/960w/X.jpg', license: 'cc0', license_version: '1.0' }),
    o('13', 'x', { foreign_landing_url: 'javascript:alert(1)', url: 'https://live.staticflickr.com.boese.example/1/2_a_b.jpg', thumbnail: 'https://boese.example/thumb/' }),
    o('14', 'small one', { url: 'https://live.staticflickr.com/1/14_abc1.jpg', license: 'pdm' }),
  ] }); // prettier-ignore
  assert.deepEqual(feld(a, 'klein', 'gross', 'titel', 'von', 'lizenz', 'url'), ['https://live.staticflickr.com/1/11_abc1_n.jpg', 'https://live.staticflickr.com/1/11_abc1_b.jpg', 'Garden shed & bench new', 'Erna Erfunden', 'CC BY 2.0', 'https://www.flickr.com/photos/erna/11']); // prettier-ignore
  assert.deepEqual(feld(b, 'klein', 'gross', 'titel', 'lizenz'), ['https://api.openverse.org/v1/images/12/thumb/', 'https://api.openverse.org/v1/images/12/thumb/?full_size=true', '', 'CC0']); // prettier-ignore
  assert.deepEqual(feld(d, 'klein', 'gross', 'url'), ['', '', '']);
  assert.deepEqual(feld(s, 'klein', 'gross', 'lizenz'), ['https://live.staticflickr.com/1/14_abc1_n.jpg', 'https://live.staticflickr.com/1/14_abc1.jpg', 'Public Domain']); // prettier-ignore
  for (const j of [null, {}, { results: [] }]) assert.deepEqual(lies.openverse(j), []);
});
test('Commons: only the widths that lie ready, the picture itself where it is no larger, and markup is no name', () => {
  const [b, a, x] = lies.commons({ query: { pages: [
    c(7, 'Laube_im_Garten', {}, { Artist: '<a href="//commons.wikimedia.org/wiki/User:Otto" title="User:Otto">Otto</a><script>alert(1)</script>', ObjectName: 'Laube', Categories: 'Garden sheds|Berlin' }),
    c(3, 'Alte_Bank', { width: 1200, height: 900 }),
    c(9, 'Plan', { mime: 'image/svg+xml' }),
  ] } }); // prettier-ignore
  assert.deepEqual(feld(a, 'klein', 'gross', 'titel', 'von', 'lizenz'), ['https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/7.jpg/330px-7.jpg', 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/7.jpg/1280px-7.jpg', 'Laube', 'Otto', 'CC BY-SA 4.0']); // prettier-ignore
  assert.deepEqual(feld(b, 'gross', 'titel'), [
    'https://upload.wikimedia.org/wikipedia/commons/a/ab/3.jpg',
    'Alte Bank',
  ]);
  assert.equal(x, null);
  for (const j of [null, {}, { batchcomplete: true }]) assert.deepEqual(lies.commons(j), []);
});

// ---------------- what comes first ----------------
const w = (F, titel, schlag = '', mehr = {}) => wert({ titel, schlag, b: 1024, h: 768, ...mehr }, F);
test('the thing by its name comes first, what only looks like an answer goes back', () => {
  const F = frage('Gartenhaus'),
    gut = w(F, 'Garden shed'),
    tag = w(F, 'Sunday morning', 'garden | shed | wood');
  assert.ok(gut > tag && tag > w(F, 'Sunday morning', 'flowers'), 'title, keyword, nothing');
  assert.ok(Math.abs(gut - w(F, 'Unser Gartenhaus')) < 1, 'German as well');
  assert.ok(w(F, 'Sunday', 'gardenshed') > 1, 'one keyword without a space');
  for (const t of [
    'Garden shed, map of the estate',
    'Garden shed (museum)',
    'Landscape with garden shed',
    'Garden shed interior',
    'Wedding at the garden shed',
    'Robin on the garden shed',
    'Gartenhaus, Zeichnung',
    'Feier am Gartenhaus',
    'Garden shed 1912',
  ])
    // prettier-ignore
    assert.ok(w(F, t) < gut - 0.8, t);
  assert.ok(w(F, 'Garden shed', '', { b: 4000, h: 1000 }) < gut - 1, 'a strip');
  // (who asks for it gets it)
  assert.ok(w(frage('Vogelhaus'), 'Bird house') > 2.5 && w(frage('Partyzelt'), 'Party tent in the garden') > 2.5);
  const R = frage('rote Gartenbank');
  assert.ok(w(R, 'Red garden bench') > w(R, 'Garden bench') + 0.5);
});
test('what somebody sorted by hand comes before a word in the text; old photographs and pictures of pictures go back', () => {
  const F = frage('Gartenhaus');
  assert.ok(w(F, 'Sunday', 'Garden sheds', { fach: true }) > w(F, 'Sunday', 'Garden sheds') + 1);
  assert.ok(
    w(F, 'Garden shed', 'Garden sheds') > w(F, 'Sunday', 'Garden sheds', { fach: true }),
    'its title still says more'
  );
  for (const s of ['Black and white photographs of gardens', 'Historical images of Berlin', 'Postcards of Weimar', 'Paintings of gardens']) assert.ok(w(F, 'Garden shed', s) < w(F, 'Garden shed', 'Weimar') - 0.4, s); // prettier-ignore
});
test('what nobody wants to see in a garden planner never comes', () => {
  const F = frage('Sauna');
  for (const [t, s] of [['Outdoor sauna', 'Nude women in saunas'], ['Nackt in der Sauna', ''], ['Topless sauna', ''], ['Sauna', 'Naturism | Saunas']]) assert.equal(w(F, t, s), -99, t); // prettier-ignore
});
test('two of one person at most among the first, the rest waits', () => {
  const L = Array.from({ length: 30 }, (_, i) => ({ nr: i, von: i < 20 ? 'Viel' : `P${i}`, wert: 30 - i })),
    A = waehle(L, 10);
  assert.deepEqual(A.map(e => e.nr), [0, 1, 20, 21, 22, 23, 24, 25, 26, 27]); // prettier-ignore
  assert.equal(L.length, 20);
  assert.equal(
    waehle(
      Array.from({ length: 6 }, (_, i) => ({ nr: i, von: 'Viel', wert: -i })),
      5
    ).length,
    5,
    'rather a third one than a page half empty'
  );
});

// ---------------- asking ----------------
const spiel = (t, antwort) => {
  const R = [];
  t.mock.method(globalThis, 'fetch', (adr, { signal }) => {
    const u = new URL(adr);
    R.push(u);
    return new Promise((gut, nein) => {
      signal.addEventListener('abort', () => nein(new Error('weg')));
      const a = antwort(u.hostname === 'api.openverse.org' ? 'o' : 'c', u.searchParams);
      if (a) gut({ ok: !a.status, status: a.status || 200, json: async () => a });
    });
  });
  return R;
};
const viele = (n, von, art, titel = 'Garden gate') => Array.from({ length: n }, (_, i) => art(von + i, `${titel} ${von + i}`, art === o ? { creator: `F${von + i}` } : {}, { Artist: `W${von + i}` })); // prettier-ignore

test('Commons is asked first, and where that is enough nobody else; no picture comes twice, and more of them without asking again while there are some', async t => {
  const R = spiel(t, (wer, p) => (wer === 'o' ? { results: viele(20, 100 * p.get('page'), o) } : { query: { pages: viele(24, 1000 + +p.get('gsroffset'), c) } })); // prettier-ignore
  const A = await IDSUCHE.suche('Gartentor');
  assert.deepEqual(
    R.map(u => u.hostname),
    ['commons.wikimedia.org', 'commons.wikimedia.org', 'commons.wikimedia.org']
  );
  assert.equal(A.length, 20);
  // (the two questions bring the same pictures here: four are left, so it goes on)
  const B = await IDSUCHE.suche('Gartentor', { seite: 2 });
  assert.deepEqual([...new Set(R.slice(3).map(u => u.searchParams.get('gsroffset')))], ['24']);
  assert.equal(B.length, 20);
  const alle = [...A, ...B].map(e => e.url);
  assert.equal(new Set(alle).size, alle.length);
  const n = R.length;
  await IDSUCHE.suche('Gartentor');
  assert.equal(R.length, n, 'the same word again: nobody is asked');
});
test('Openverse helps where Commons has too little: one question at a time, and after a no not before the time it names', async t => {
  let voll = true;
  const R = spiel(t, (wer, p) => (wer === 'c' ? { query: { pages: viele(3, 1, c, p.get('gsrsearch')) } } : voll ? { results: viele(20, 50, o, p.get('q')) } : { status: 429, detail: 'Request was throttled. Expected available in 86271 seconds.' })), // prettier-ignore
    o_ = () => R.filter(u => u.hostname === 'api.openverse.org').length;
  assert.equal((await IDSUCHE.suche('Strandkorb')).length, 20);
  assert.equal(o_(), 1, 'the first answer was enough');
  voll = false;
  assert.equal((await IDSUCHE.suche('Sonnensegel')).length > 2, true, 'what Commons has comes all the same');
  assert.equal(o_(), 2, 'a no is a no');
  await IDSUCHE.suche('Blumentopf');
  assert.equal(o_(), 2, 'not asked again the same day');
  t.mock.method(Date, 'now', () => +new Date() + 86300e3);
  voll = true;
  await IDSUCHE.suche('Vogeltränke');
  assert.equal(o_(), 3, 'the next day it is');
});
test('one of the questions silent: the other one is enough; nobody: it is said; nothing there: an empty list', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const eilt = async (p, ...ms) => {
    p.catch(() => 0);
    for (const m of ms) {
      for (let i = 0; i < 20; i++) await null;
      await new Promise(setImmediate);
      t.mock.timers.tick(m);
    }
    return p;
  };
  const en = p => /hammock/.test(p.get('gsrsearch'));
  const R = spiel(t, (wer, p) => (wer === 'c' && en(p) ? { query: { pages: viele(24, 1, c, 'Hammock') } } : null));
  const A = await eilt(IDSUCHE.suche('Hängematte'), 1300);
  assert.equal(A.length, 20, 'there are enough: not waited for longer than a moment');
  assert.ok(R.every(u => u.hostname === 'commons.wikimedia.org'));
  globalThis.fetch.mock.restore();
  spiel(t, wer => (wer === 'c' ? { query: { pages: viele(3, 1, c) } } : null));
  assert.equal((await eilt(IDSUCHE.suche('Liegestuhl'), 6100, 6100)).length, 3, 'few: waited for, but not for ever');
  globalThis.fetch.mock.restore();
  spiel(t, wer => (wer === 'o' ? { status: 429 } : null));
  await assert.rejects(eilt(IDSUCHE.suche('Pizzaofen'), 6100, 6100));
  globalThis.fetch.mock.restore();
  spiel(t, wer => (wer === 'o' ? { results: [] } : { batchcomplete: true }));
  assert.deepEqual(await IDSUCHE.suche('Xylophon'), []);
  // (one question without an answer, the other without a picture: nobody knows whether there is one – seen on 1.1.2027 from an address many share)
  globalThis.fetch.mock.restore();
  spiel(t, (wer, p) =>
    wer === 'c' && /Gartensauna/.test(p.get('gsrsearch')) ? { batchcomplete: true } : { status: 429 }
  );
  await assert.rejects(IDSUCHE.suche('Gartensauna'));
  assert.deepEqual(await IDSUCHE.suche(' , '), []);
});

// ---------------- the door to Pixabay and Pexels (erprobung/dienst/bildsuche.js) ----------------
test('where there is a door it is asked first, as it was typed; where too few show the thing, in English and the free collections beside it; shut it is not knocked at again', async t => {
  const TUER = 'https://gartenprobe.example.com/api/bildsuche?id=abc';
  IDSUCHE.EIGEN.von = () => TUER;
  const pix = (n, von, mehr = {}) => ({ ok: true, alle: n, L: Array.from({ length: n }, (_, i) => ({ nr: von + i, klein: `https://cdn.pixabay.com/photo/${von + i}__340.jpg`, winzig: `https://cdn.pixabay.com/photo/${von + i}_150.jpg`, gross: `https://pixabay.com/get/g${von + i}_1280.jpg`, b: 4000, h: 3000, worte: 'rosenbogen, garten, rosen', von: `P${i % 15}`, url: `https://pixabay.com/photos/x-${von + i}/`, ...mehr })) }); // prettier-ignore
  let R = [];
  t.mock.method(globalThis, 'fetch', async adr => {
    const u = new URL(adr),
      q = u.searchParams.get('q');
    R.push(u);
    if (u.pathname !== '/api/bildsuche') return { ok: true, status: 200, json: async () => ({ query: { pages: viele(24, 9000, c, 'Hydrangea') } }) }; // prettier-ignore
    if (q === 'hydrangea' || /Hortensie/.test(q)) return { ok: false, status: 503, json: async () => ({}) };
    const de = u.searchParams.get('sprache') === 'de';
    return { ok: true, status: 200, json: async () => pix(de && /Rosen/.test(q) ? 12 : 24, de ? 100 : 106, /Schaukel|schaukel/.test(q) ? { worte: 'schaukel, garten' } : {}) }; // prettier-ignore
  });
  const A = await IDSUCHE.suche('Rosenbogen aus Metall'),
    an = R.filter(u => u.pathname === '/api/bildsuche');
  assert.deepEqual(an.map(u => [u.searchParams.get('q'), u.searchParams.get('sprache'), u.searchParams.get('en')]), [['Rosenbogen Metall', 'de', 'metal rose arch'], ['metal rose arch', 'en', null]], 'Pexels is asked in English at once'); // prettier-ignore
  assert.ok(
    R.some(u => u.hostname === 'commons.wikimedia.org'),
    'twelve are not enough: the free collections too'
  );
  assert.equal(A.length, 20);
  assert.ok(
    A.every(
      e =>
        e.lizenz === 'Pixabay' &&
        e.url.startsWith('https://pixabay.com/') &&
        e.name === 'rosenbogen, garten' &&
        e.winzig.endsWith('_150.jpg')
    ),
    'what shows the thing stands before what does not'
  );
  assert.equal(
    new Set(A.map(e => e.nr)).size,
    20,
    'both languages bring the same ones: each once, also without a title'
  );
  assert.deepEqual([...IDSUCHE.EIGEN.haus], ['Pixabay']);
  R = [];
  await IDSUCHE.suche('Hollywoodschaukel');
  assert.deepEqual(R.map(u => u.searchParams.get('sprache')), ['de'], 'enough of them: one question'); // prettier-ignore
  R = [];
  const B = await IDSUCHE.suche('Hortensie');
  assert.ok(B.length > 10 && B.every(e => e.lizenz !== 'Pixabay') && R.some(u => u.hostname === 'commons.wikimedia.org'), 'shut: the free collections'); // prettier-ignore
  R = [];
  await IDSUCHE.suche('Blumenampel');
  assert.ok(R.length && R.every(u => u.hostname !== 'gartenprobe.example.com'), 'not knocked at again');
  Object.assign(IDSUCHE.EIGEN, { von: () => '', zu: false });
  IDSUCHE.EIGEN.haus.clear();
});
test('words nobody here knows go out in the language of the screen', () => {
  IDSUCHE.EIGEN.von = () => 'https://gartenprobe.example.com/api/bildsuche?id=abc';
  const an = w => anfragen(frage(w)).filter(q => q.bei === 'tuer').map(q => new URL(q.adr).searchParams).map(p => [p.get('q'), p.get('sprache'), p.get('en')]); // prettier-ignore
  assert.deepEqual(an('Hobbithöhle'), [['Hobbithöhle', 'de', null]]);
  globalThis.document = { documentElement: { lang: 'en' } };
  assert.deepEqual(an('potting shed'), [['potting shed', 'en', null]]);
  assert.deepEqual(an('Gartenbank'), [['Gartenbank', 'de', 'garden bench'], ['garden bench', 'en', null]]); // prettier-ignore
  delete globalThis.document;
  IDSUCHE.EIGEN.von = () => '';
});
test('a picture of another address than the two houses’ own never gets in; Pexels has a sentence instead of keywords', () => {
  const [a] = lies.tuer({ L: [{ nr: 1, klein: 'https://boese.example.com/a.jpg', gross: 'https://pixabay.com/get/a.jpg', worte: '<b>x</b>', von: 'P', url: 'https://pixabay.com/' }] }); // prettier-ignore
  assert.deepEqual([a.klein, a.winzig, a.name], ['', '', 'x']);
  const px = (nr, worte, mehr) => ({ bei: 'pexels', nr, klein: `https://images.pexels.com/photos/${nr}/a.jpeg?h=350`, winzig: '', gross: `https://images.pexels.com/photos/${nr}/a.jpeg?w=940`, worte, von: 'Erna', url: `https://www.pexels.com/photo/x-${nr}/`, ...mehr }), // prettier-ignore
    L = lies.tuer({ L: [px(1, 'Brown wooden garden bench near green plants'), { ...px(2, 'x'), klein: 'https://cdn.pixabay.com/a.jpg' }, px(3, 'A woman with a dog sits on a bench')] }); // prettier-ignore
  assert.deepEqual([L[0].lizenz, L[0].nr, L[0].name, L[0].rang, L[1].klein, L[2].rang], ['Pexels', 'x1', 'Brown wooden garden bench near green plants', 0, '', 2]); // prettier-ignore
  const F = frage('Gartenbank');
  assert.ok(wert(L[0], F) > wert(L[2], F) + 1.5, 'the bench before the woman with the dog');
});
