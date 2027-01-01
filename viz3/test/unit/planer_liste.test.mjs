// planer: the list of those who want to test (docs/planer/landingpage.md): the service behind the field of the landing page, who may read it, and the door of the public site with its three
// positions – the service that runs on Cloudflare, word for word, over the sqlite of Node. The page itself: planer_landung.test.mjs; in a real browser: viz3/test/planer_landung.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { konten } from '../../planer/konto/dienst/konten.js';
import { JE_TAG } from '../../planer/konto/dienst/liste.js';
import { tor } from '../../planer/konto/dienst/tor.js';
import { ENDE } from '../../planer/erprobung/dienst/schema.js';

const TAG = 864e5,
  T0 = Date.UTC(2027, 0, 8, 18),
  IMP = 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org';
function haus() {
  const H = { t: T0, DB: d1(), KONTEN: d1() };
  H.env = seite => ({ DB: seite === 'offen' ? undefined : H.DB, KONTEN: H.KONTEN, SEITE: seite, FASSUNG: 'stand-1' });
  H.frage = async (art, weg, d, kopf = {}, seite = 'offen') => {
    const r = await weiche(new Request(`https://${seite}.example/api/${weg}`, { method: art, headers: { ...(d ? { 'content-type': 'application/json' } : {}), ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) }), H.env(seite), H.t);
    return { s: r.status, j: await r.json() };
  };
  H.dabei = (mail, mehr, kopf) => H.frage('POST', 'dabei', { mail, ...mehr }, kopf);
  return H;
}
// Falko, logged in to the evaluation; with offen: the imprint is there, and the landing page with its list is open
async function falko(H, offen = true) {
  const { marke } = (await H.frage('POST', 'passwort', { neu: 'Möhre und Zwiebel', lang: true }, {}, 'test')).j,
    F = (art, weg, d) => H.frage(art, weg, d, { authorization: 'Bearer ' + marke }, 'test');
  F.liste = async () => (await F('GET', 'verwaltung')).j.liste;
  if (offen) {
    await F('POST', 'einstellung', { impressum: IMP });
    assert.equal((await F('POST', 'verwaltung', { tu: 'einstellung', offen: 'liste' })).s, 200);
  }
  return F;
}

test('closed until Falko opens it: nobody is put on the list', async () => {
  const H = haus(), F = await falko(H, false);
  assert.deepEqual(await H.dabei('a@example.org'), { s: 403, j: { ok: false, grund: 'zu' } });
  assert.equal((await F('POST', 'verwaltung', { tu: 'einstellung', offen: 'liste' })).s, 400, 'first the imprint');
  await F('POST', 'einstellung', { impressum: IMP });
  assert.equal((await F('POST', 'verwaltung', { tu: 'einstellung', offen: 'liste' })).s, 200);
  assert.equal((await F('GET', 'verwaltung')).j.einstellung.offen, 'liste');
  assert.equal((await H.dabei('b@example.org')).s, 200);
  for (const zu of ['nein', 'ja']) {
    await F('POST', 'verwaltung', { tu: 'einstellung', offen: zu });
    assert.equal((await H.dabei('c@example.org')).j.grund, 'zu', zu);
  }
  assert.deepEqual((await F.liste()).map(l => l.mail), ['b@example.org']); // prettier-ignore
});

test('an address, once; whoever asks again hears the same; nothing else is taken', async () => {
  const H = haus(), F = await falko(H);
  const eins = await H.dabei(' Anna@Example.org ', { von: 'verein', ip: 'x' }),
    zwei = await H.dabei('anna@example.org', { von: 'freunde' });
  for (const r of [eins, zwei]) assert.ok(r.s === 200 && r.j.ok && /^[0-9a-f]{32}$/.test(r.j.token) && Object.keys(r.j).length === 2);
  assert.notEqual(eins.j.token, zwei.j.token);
  assert.equal((await H.dabei('anna@example')).j.grund, 'mail');
  assert.equal((await H.dabei('b@example.org', { von: '<b>' })).s, 200);
  assert.equal((await H.dabei('c@example.org', {}, { origin: 'https://fremd.example' })).s, 403);
  const L = await F.liste();
  assert.deepEqual(L.map(l => [l.mail, l.von, l.seit, l.geladen]), [['anna@example.org', 'verein', T0, 0], ['b@example.org', '', T0, 0]]); // prettier-ignore
  assert.deepEqual(Object.keys(L[0]).sort(), ['garten', 'geladen', 'geraet', 'id', 'mail', 'seit', 'von', 'vor'], 'neither where somebody came from on the net nor his key');
});

test('the questions afterwards: with the key of this sign-up, once, and only the answers the page offers', async () => {
  const H = haus(), F = await falko(H),
    { token } = (await H.dabei('a@example.org')).j,
    fremd = (await H.dabei('a@example.org')).j.token,
    mehr = d => H.frage('POST', 'dabei/mehr', d);
  assert.equal((await mehr({ token: fremd, garten: 'hof' })).s, 200, 'says nothing about who is on the list');
  assert.equal((await mehr({ token: 'x', garten: 'hof' })).s, 400);
  assert.equal((await mehr({ token, garten: 'schreber', geraet: 'toaster', vor: '  ' + 'x'.repeat(300) })).s, 200);
  assert.equal((await mehr({ token, garten: 'haus' })).s, 200);
  const [l] = await F.liste();
  assert.deepEqual([l.garten, l.geraet, l.vor.length], ['schreber', '', 200]);
});

test('only Falko reads it: not Claude, not the public site, not a stranger', async () => {
  const H = haus(), F = await falko(H);
  await H.dabei('a@example.org');
  const alsClaude = (art, d) => konten(new Request('https://test.example/api/verwaltung', { method: art, ...(d ? { body: JSON.stringify(d) } : {}) }), H.env('test'), H.t, async () => ({ wer: 'claude' }));
  const r = await alsClaude('GET'), j = await r.json();
  assert.ok(r.status === 200 && !('liste' in j) && !JSON.stringify(j).includes('@'));
  assert.equal(j.zahlen.liste, 1, 'how many, that is no secret');
  const [{ id }] = await F.liste();
  assert.equal((await alsClaude('POST', { tu: 'liste', id, was: 'weg' })).status, 403);
  for (const [art, weg] of [['GET', 'dabei'], ['GET', 'dabei/mehr'], ['GET', 'dabei/alle'], ['POST', 'dabei/alle']]) assert.equal((await H.frage(art, weg, art === 'POST' ? {} : undefined)).s, 404, weg);
  assert.equal((await F.liste()).length, 1);
});

test('invited: the day is kept, one or several at once, and taken back; somebody who wants to be gone is gone', async () => {
  const H = haus(), F = await falko(H), tu = async d => (await F('POST', 'verwaltung', { tu: 'liste', ...d })).s;
  for (const m of ['a', 'b', 'c']) (await H.dabei(m + '@example.org'), (H.t += 1000));
  const [a, b, c] = (await F.liste()).map(l => l.id);
  assert.equal(await tu({ id: [a, b], was: 'geladen' }), 200);
  assert.equal(await tu({ id: b, was: 'nicht' }), 200);
  assert.deepEqual((await F.liste()).map(l => l.geladen > 0), [true, false, false]); // prettier-ignore
  assert.equal(await tu({ id: c, was: 'weg' }), 200);
  assert.deepEqual((await F.liste()).map(l => l.id), [a, b]); // prettier-ignore
  for (const d of [{ id: a }, { was: 'weg' }, { id: 'knie', was: 'weg' }, { id: [], was: 'geladen' }]) assert.ok([400, 404].includes(await tu(d)), JSON.stringify(d));
  const buch = JSON.stringify((await F('GET', 'verwaltung')).j.buch);
  assert.ok(/Landingpage/.test(buch) && !buch.includes('@example'));
});

test('a day takes only so many, the next one goes on', async () => {
  const H = haus(), F = await falko(H);
  for (let i = 0; i < JE_TAG; i++) assert.equal((await H.dabei(`a${i}@example.org`)).s, 200);
  assert.deepEqual(await H.dabei('zuviel@example.org'), { s: 429, j: { ok: false, grund: 'voll' } });
  assert.equal((await H.dabei('a0@example.org')).s, 200, 'who is on it already');
  H.t += TAG;
  assert.equal((await H.dabei('morgen@example.org')).s, 200);
  assert.equal((await F.liste()).length, JE_TAG + 1);
});

test('on the day after the test it is empty, whoever comes first, and nobody is put on it any more', async () => {
  const H = haus(), F = await falko(H), danach = Date.parse(ENDE) + TAG;
  await H.dabei('a@example.org');
  H.t = danach - 1;
  await H.frage('GET', 'ich');
  const zahl = async () => (await H.KONTEN.prepare('SELECT COUNT(*) AS n FROM liste').first()).n;
  assert.equal(await zahl(), 1);
  H.t = danach + 1;
  await H.frage('GET', 'ich');
  assert.equal(await zahl(), 0);
  assert.equal((await H.dabei('b@example.org')).j.grund, 'zu');
  assert.equal(await zahl(), 0);
  assert.ok(F);
});

test('the door of the public site: closed, the landing page alone, or everything', async () => {
  const H = haus(), F = await falko(H, false),
    env = { ...H.env('offen'), ASSETS: { fetch: async u => new Response('> ' + new URL(u.url || u).pathname) } },
    geh = async (weg, keks) => {
      const r = await tor({ request: new Request('https://offen.example' + weg, { redirect: 'manual', headers: keks ? { cookie: 'ansehen=1' } : {} }), env, next: async () => new Response('= ' + new URL('https://offen.example' + weg).pathname) });
      return r.status === 302 ? '→ ' + r.headers.get('location') : r.text();
    },
    stell = offen => F('POST', 'verwaltung', { tu: 'einstellung', offen });
  await F('POST', 'einstellung', { impressum: IMP });
  const immer = async () => assert.deepEqual([await geh('/impressum'), await geh('/datenschutz'), await geh('/api/ich')], ['= /impressum', '= /datenschutz', '= /api/ich']);
  assert.deepEqual([await geh('/'), await geh('/mittesten'), await geh('/planer/neu'), await geh('/mittesten', true)], ['> /bald', '> /bald', '> /bald', '= /mittesten']);
  await immer();
  await stell('liste');
  assert.deepEqual([await geh('/'), await geh('/?von=verein'), await geh('/mittesten'), await geh('/hilfe'), await geh('/planer/neu'), await geh('/planer/')], ['> /mittesten', '> /mittesten', '> /mittesten', '= /hilfe', '> /bald', '> /bald']);
  assert.equal(await geh('/planer/neu', true), '= /planer/neu', 'whoever is let in to look sees everything');
  await immer();
  await stell('ja');
  assert.deepEqual([await geh('/'), await geh('/planer/neu'), await geh('/mittesten')], ['= /', '= /planer/neu', '→ https://offen.example/']);
  await immer();
});

test('one address for everybody: once the site has been seen under its own name, every other name leads there', async () => {
  const H = haus(), F = await falko(H),
    geh = async (adr, { eigen = 'https://garten.example', method = 'GET' } = {}) => {
      const u = new URL(adr), env = { ...H.env('offen'), ADRESSE: eigen, ASSETS: { fetch: async v => new Response('> ' + new URL(v.url || v).pathname) } };
      const r = await tor({ request: new Request(u, { method }), env, next: async () => new Response('= ' + u.pathname) });
      return r.status === 302 ? '→ ' + r.headers.get('location') : r.text();
    },
    ich = (fassung, adr) => konten(new Request(adr + '/api/ich'), { ...H.env('offen'), ADRESSE: 'https://garten.example', FASSUNG: fassung }, H.t),
    zeigt = async () => (await F('GET', 'verwaltung')).j.adresse;
  // the name is bought and entered, but it does not lead here yet: nobody is sent into nowhere
  await ich('stand-1', 'https://offen.example');
  assert.deepEqual([await geh('https://offen.example/'), await zeigt()], ['> /mittesten', 'https://offen.example']);
  assert.equal(await geh('https://garten.example/'), '> /mittesten', 'the first visitor under the new name');
  assert.equal(await geh('https://offen.example/?von=verein'), '→ https://garten.example/?von=verein', 'where somebody comes from goes along');
  assert.deepEqual([await geh('https://www.garten.example/impressum'), await geh('https://garten.example/hilfe')], ['→ https://garten.example/impressum', '= /hilfe']);
  assert.equal(await geh('http://garten.example/hilfe'), '→ https://garten.example/hilfe', 'typed without the s: signing in needs the encrypted page');
  // the script that brings a new version asks the service under Cloudflare's name, and what is being sent is not lost on the way
  assert.deepEqual([await geh('https://offen.example/api/ich'), await geh('https://offen.example/', { method: 'POST' })], ['= /api/ich', '= /']);
  await ich('stand-2', 'https://offen.example');
  assert.deepEqual([await zeigt(), await geh('https://offen.example/hilfe')], ['https://garten.example', '→ https://garten.example/hilfe'], 'a new version does not forget it');
  // no name of our own, or another one: as before
  assert.deepEqual([await geh('https://offen.example/', { eigen: '' }), await geh('https://offen.example/', { eigen: 'https://anders.example' })], ['> /mittesten', '> /mittesten']);
  // moving from one name of ours to another (.com first, .de a day later): the old one goes on until the new one has been seen, then it leads there as well
  const de = { eigen: 'https://garten-de.example' };
  assert.equal(await geh('https://garten.example/', de), '> /mittesten', 'the new one does not lead here yet');
  assert.equal(await geh('https://garten-de.example/', de), '> /mittesten');
  assert.deepEqual([await geh('https://garten.example/hilfe', de), await geh('https://www.garten-de.example/', de)], ['→ https://garten-de.example/hilfe', '→ https://garten-de.example/']);
});
