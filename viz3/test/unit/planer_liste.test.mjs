// planer: the list of those who want to test (docs/planer/landingpage.md): the service behind the field of the landing page, who may read it, and the door of the public site with its three
// positions – the service that runs on Cloudflare, word for word, over the sqlite of Node. The page itself: planer_landung.test.mjs; in a real browser: viz3/test/planer_landung.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { konten } from '../../planer/konto/dienst/konten.js';
import { BEGINN, JE_TAG as POST } from '../../planer/konto/dienst/briefe.js';
import { ABSENDER, brief } from '../../planer/konto/briefe_text.js';
import { JE_TAG } from '../../planer/konto/dienst/liste.js';
import { tor } from '../../planer/konto/dienst/tor.js';
import { ENDE } from '../../planer/erprobung/dienst/schema.js';

const TAG = 864e5,
  T0 = Date.UTC(2027, 0, 8, 18),
  IMP = 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org';
function haus() {
  const H = { t: T0, DB: d1(), KONTEN: d1() };
  H.env = seite => ({ DB: seite === 'offen' ? undefined : H.DB, KONTEN: H.KONTEN, SEITE: seite, FASSUNG: 'stand-1', ...(H.post ? { BREVO_API_KEY: 'xkeysib-gespielt', briefkasten: H.post } : {}) });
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
  assert.deepEqual(Object.keys(j.briefe).sort(), ['ab', 'bis', 'da', 'grund', 'heute'], 'whether the mails go out, and not to whom');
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

// ---- the mails (konto/dienst/briefe.js): a played Brevo ----
function mitPost(H) {
  H.briefe = [];
  H.zu = null;
  H.post = async (adr, o) => {
    const d = JSON.parse(o.body);
    assert.equal(adr, 'https://api.brevo.com/v3/smtp/email');
    assert.equal(o.headers['api-key'], 'xkeysib-gespielt');
    if (H.zu && H.zu(d)) return new Response(JSON.stringify(H.zu(d)[1]), { status: H.zu(d)[0] });
    H.briefe.push(d);
    return new Response('{"messageId":"<1>"}', { status: 201 });
  };
  H.an = () => H.briefe.map(d => `${d.tags[0]} ${d.to.map(t => t.email)}`);
  return H;
}

test('a mail at once to who signs up: the same as text and as a page with a button, nothing fetched from anywhere, and answers go to Falko', async () => {
  const H = mitPost(haus()), F = await falko(H);
  H.t = BEGINN - 2 * TAG;
  const r = await H.dabei('anna@example.org', { von: 'verein' });
  assert.ok(r.j.ok && r.j.brief === true);
  assert.deepEqual(H.an(), ['eintrag anna@example.org']);
  const [d] = H.briefe;
  assert.deepEqual(Object.keys(d).sort(), ['htmlContent', 'replyTo', 'sender', 'subject', 'tags', 'textContent', 'to']);
  assert.match(d.htmlContent, /<a href="https:\/\/[^"]+\/video"[^>]*>Film ansehen</);
  assert.deepEqual([d.sender.email, d.replyTo.email, d.to.length], [ABSENDER, 'erika@example.org', 1]);
  assert.match(d.textContent, /Am Montag, 4\. Januar geht es los/);
  assert.match(d.textContent, /automatisch/);
  assert.match(d.textContent, /\/impressum/);
  for (const B of [brief('eintrag', { ab: 0 }), brief('link', { von: 'verein' })]) {
    assert.doesNotMatch(B.text, /https?:|<|\{|undefined/);
    assert.doesNotMatch(B.text, /(^|\n\n)Ich\b/);
    assert.doesNotMatch(B.html, /<img|<script|<link|url\(|undefined|\{/);
    for (const [, u] of B.html.matchAll(/(?:href|src)="([^"]*)"/g)) assert.match(u, /^https:\/\/[a-z.]+\/(video|los\/verein|impressum|datenschutz)$/);
    assert.ok(B.text.length < 1100 && B.betreff.length < 60);
  }
  // once more the same address: the same answer, and no second mail on the same day; on the next one it may have got lost
  assert.equal((await H.dabei('anna@example.org')).j.brief, true);
  assert.equal(H.briefe.length, 1);
  H.t += TAG;
  for (let i = 0; i < 3; i++) await H.dabei('anna@example.org');
  assert.deepEqual(H.an().splice(1), ['eintrag anna@example.org']);
  H.briefe.length = 1;
  H.t = BEGINN + TAG;
  await H.dabei('bea@example.org');
  assert.match(H.briefe[1].textContent, /Sobald ein Platz frei ist/);
  assert.equal((await F('GET', 'verwaltung')).j.briefe.heute, 1);
});

test('without a key everything is as it was: nobody is written to, and the page does not say so', async () => {
  const H = haus(), F = await falko(H);
  assert.equal((await H.dabei('anna@example.org')).j.brief, undefined);
  const { briefe, liste } = (await F('GET', 'verwaltung')).j;
  assert.equal(briefe.da, false);
  assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', bis: 50, ab: T0 })).s, 400);
  assert.equal((await F('POST', 'verwaltung', { tu: 'liste', id: liste[0].id, was: 'schick' })).s, 502);
  assert.equal((await F.liste())[0].geladen, 0);
});

test('one click sends the link, and the day is remembered; what does not go out is not remembered, and he reads why', async () => {
  const H = mitPost(haus()), F = await falko(H);
  for (const n of ['a', 'kaputt', 'c']) await H.dabei(n + '@example.org', { von: n === 'a' ? 'verein' : '' });
  H.briefe.length = 0;
  const L = await F.liste();
  assert.equal((await F('POST', 'verwaltung', { tu: 'liste', id: L[0].id, was: 'schick' })).j.n, 1);
  assert.deepEqual(H.an(), ['link a@example.org']);
  assert.match(H.briefe[0].textContent, /\/los\/verein\n/);
  assert.match(H.briefe[0].htmlContent, /\/los\/verein"[^>]*>Meinen Garten öffnen</);
  H.zu = d => d.to[0].email.startsWith('kaputt') && [400, { code: 'invalid_parameter', message: 'email is not valid: kaputt@example.org' }];
  let r = await F('POST', 'verwaltung', { tu: 'liste', id: [L[2].id, L[1].id], was: 'schick' });
  assert.equal(r.s, 502);
  assert.doesNotMatch(r.j.grund, /kaputt@/);
  assert.deepEqual((await F.liste()).map(l => !!l.geladen), [true, false, false]); // (the first of them failed: the others are not tried)
  assert.match((await F('GET', 'verwaltung')).j.briefe.grund.was, /Brevo sagt: 400/);
  r = await F('POST', 'verwaltung', { tu: 'liste', id: L[2].id, was: 'schick' });
  assert.equal(r.s, 200);
  assert.equal((await F('GET', 'verwaltung')).j.briefe.grund, null);
  // once more to somebody who has it
  H.t += TAG;
  assert.equal((await F('POST', 'verwaltung', { tu: 'liste', id: L[0].id, was: 'schick' })).s, 200);
  assert.equal((await F.liste())[0].geladen, H.t);
  for (const [antwort, sagt] of [[[401, { code: 'unauthorized', message: 'We have detected you are using an unrecognised IP address 1.2.3.4' }], /Autorisierte IPs/], [[401, { code: 'unauthorized', message: 'Key not found' }], /xkeysib-/], [[400, { code: 'invalid_parameter', message: 'Sender is not valid' }], /authentifiziert/]]) { // prettier-ignore
    H.zu = () => antwort;
    assert.match((await F('POST', 'verwaltung', { tu: 'liste', id: L[1].id, was: 'schick' })).j.grund, sagt);
  }
  // nobody but Falko
  assert.equal((await H.frage('POST', 'verwaltung', { tu: 'liste', id: L[1].id, was: 'schick' }, {}, 'test')).s, 401);
});

test('by itself: from the day he has set, as many as he has set, who came first comes first', async () => {
  const H = mitPost(haus()), F = await falko(H);
  H.t = BEGINN - TAG;
  for (const n of 'abc') await H.dabei(n + '@example.org');
  H.briefe.length = 0;
  for (const falsch of [{ bis: -1, ab: BEGINN }, { bis: 5 }, { bis: 5, ab: 'morgen' }, { bis: 9999, ab: BEGINN }]) assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', ...falsch })).s, 400);
  assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', bis: 4, ab: BEGINN })).j.n, 0);
  await H.dabei('d@example.org');
  assert.deepEqual(H.an(), ['eintrag d@example.org'], 'not before the day');
  H.t = BEGINN + 1000;
  H.briefe.length = 0;
  // somebody visits the page: it is Monday, and those who waited get their link
  const offen = { ...H.env('offen'), ASSETS: { fetch: async () => new Response('da') } }, echt = Date.now;
  Date.now = () => H.t;
  try {
    for (let i = 0; i < 2; i++) assert.equal((await tor({ request: new Request('https://offen.example/'), env: offen, next: async () => new Response('da') })).status, 200);
  } finally {
    Date.now = echt;
  }
  assert.deepEqual(H.an(), ['a', 'b', 'c', 'd'].map(n => `link ${n}@example.org`));
  await H.dabei('e@example.org');
  assert.deepEqual(H.an().slice(4), ['eintrag e@example.org'], 'four are enough');
  await F('POST', 'verwaltung', { tu: 'briefe', bis: 6, ab: BEGINN });
  assert.deepEqual(H.an().slice(5), ['link e@example.org']);
  await H.dabei('f@example.org');
  assert.deepEqual(H.an().slice(6), ['link f@example.org'], 'there is room: his link at once, and no second mail');
  H.t += TAG;
  for (let i = 0; i < 2; i++) await H.dabei('f@example.org');
  assert.deepEqual(H.an().slice(7), ['link f@example.org'], 'who asks again, because nothing came, gets it once more');
  assert.match((await F('GET', 'verwaltung')).j.buch.map(b => b.was).join(), /Einladungen gehen von selbst hinaus, bis 6 Leute/);
});

test('not more in a day than cost nothing; both mails to himself to look at; the short address leads to the test', async () => {
  const H = mitPost(haus()), F = await falko(H);
  for (const art of ['eintrag', 'link']) assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', probe: art })).s, 200);
  assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', probe: 'quatsch' })).s, 400);
  assert.deepEqual(H.an(), ['eintrag erika@example.org', 'link erika@example.org']);
  assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', probe: 'link', an: 'halb@' })).s, 400);
  assert.equal((await F('POST', 'verwaltung', { tu: 'briefe', probe: 'link', an: 'Ich@Example.org' })).s, 200);
  assert.deepEqual(H.an().splice(2), ['link ich@example.org']);
  H.briefe.length = 2;
  await H.KONTEN.prepare("UPDATE zaehler SET wert = ?1 WHERE name LIKE 'brief-%'").bind(POST - 1).run();
  await H.dabei('a@example.org');
  await H.dabei('b@example.org');
  assert.deepEqual(H.an().slice(2), ['eintrag a@example.org']);
  assert.match((await F('GET', 'verwaltung')).j.briefe.grund.was, /kostenlosen E-Mails/);
  for (const [weg, von] of [['/los', 'landung'], ['/los/verein', 'verein']]) {
    const r = await tor({ request: new Request('https://offen.example' + weg), env: H.env('offen'), next: async () => new Response('zu') });
    assert.deepEqual([r.status, r.headers.get('location')], [302, 'https://gartenprobe.pages.dev/?von=' + von]);
  }
  assert.equal(await (await tor({ request: new Request('https://offen.example/los/../x'), env: { ...H.env('offen'), ASSETS: { fetch: async () => new Response('bald') } }, next: async () => new Response('x') })).text(), 'bald');
});
