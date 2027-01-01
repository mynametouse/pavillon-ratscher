// planer: accounts, gardens on several devices, and who has which function (docs/planer/konten.md): the service that runs on Cloudflare, word for word, over the sqlite of Node; the shelf
// of each device is the planner's own (ablage.js), in memory. In a real browser: viz3/test/planer_konto.py; in Cloudflare's own runtime: tools/erprobung/laufzeit.sh
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { GRENZEN } from '../../planer/konto/dienst/konten.js';
import { adresse, schluessel, zuEinfach } from '../../planer/konto/schluessel.js';
import { ABGLEICH, PACK, WEGE } from '../../planer/konto/abgleich.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { RAUM } from '../../src/grund/ablage/raum.js';
import { FUNKTIONEN } from '../../src/grund/funktionen.js';
import { GRUND } from '../../src/grund/grund_schema.js';

const T0 = Date.UTC(2027, 0, 4, 18),
  MIN = 6e4,
  TAG = 864e5,
  IMP = 'Erika Muster\nMusterweg 1\n12345 Musterstadt\nerika@example.org',
  EBEN = GRUND.lies(fs.readFileSync(new URL('../../planer/beispiele/eben.json', import.meta.url), 'utf8')).paket;
// (few rounds: here it is not the slowness that is looked at)
const key = (mail, wort) => schluessel(mail, wort, 1);
// a machine room: both databases, a clock, and the two sites
function haus() {
  const H = { t: T0, DB: d1(), KONTEN: d1() };
  H.env = seite => ({ DB: seite === 'offen' ? undefined : H.DB, KONTEN: H.KONTEN, SEITE: seite, FASSUNG: 'stand-1' });
  return H;
}
// somebody's browser on one of the sites: keeps its cookie
function browser(H, seite = 'test') {
  const B = {
    keks: '',
    async frage(art, weg, d, kopf = {}) {
      const r = await weiche(
        new Request(`https://${seite}.example/api/${weg}`, { method: art, headers: { ...(B.keks ? { cookie: B.keks } : {}), ...(d ? { 'content-type': 'application/json' } : {}), ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) }),
        H.env(seite),
        H.t
      );
      const k = r.headers.get('set-cookie');
      if (k) {
        B.setz = k;
        B.keks = k.split(';')[0];
      }
      return { s: r.status, j: await r.json() };
    },
    neu: async (mail, wort, o) => B.frage('POST', 'konto/neu', { mail, schluessel: await key(mail, wort), ...o }),
    an: async (mail, wort, o) => B.frage('POST', 'konto/an', { mail, schluessel: await key(mail, wort), ...o }),
    ich: async () => (await B.frage('GET', 'ich')).j,
  };
  return B;
}
// … with a shelf of its own, and the small store in which the program keeps what is planned right now (raum.js)
const klein = (M = new Map()) => ({ get length() { return M.size; }, key: i => [...M.keys()][i] ?? null, getItem: k => M.get(k) ?? null, setItem: (k, v) => void M.set(k, String(v)), removeItem: k => void M.delete(k) }); // prettier-ignore
function geraet(H, seite) {
  const B = browser(H, seite),
    A = ABLAGE.mach({ lager: { ...ABLAGE.imSpeicher(), art: 'browser' }, jetzt: () => H.t }),
    S = { M: {}, offen: '', gesagt: [] },
    merk = { lies: () => JSON.parse(JSON.stringify(S.M)), schreib: M => (S.M = M) };
  const G = ABGLEICH.mach({ ablage: A, dienst: WEGE(B.frage), merk, offen: () => S.offen, melde: (...a) => S.gesagt.push(a), jetzt: () => H.t }),
    lager = klein();
  return { ...B, B, A, S, lager, R: RAUM.mach({ speicher: () => lager, ablage: A, jetzt: () => H.t, schloss: null }), gleiche: G.gleiche, nimm: G.nimm };
}
const garten = (id, name, dinge = 0) => ({ ...EBEN, id, name, entwurf: { v: 1, stand: T0 + dinge, lager: { 'gbau-v1': JSON.stringify({ v: 1, items: Array.from({ length: dinge }, (_, i) => ({ id: i + 1, typ: 'gartenbank', x: i, y: 2 })) }) } } });
const dinge = p => JSON.parse(p.entwurf.lager['gbau-v1']).items.length;
const namen = async g => (await g.A.liste()).map(k => k.name).sort();

test('the key: the same for the same address however it is typed, another one for everything else; weak passwords are named', async () => {
  assert.equal(await key(' Erika@Example.org ', 'Möhre'), await key('erika@example.org', 'Möhre'));
  assert.equal(await key('a@b.de', 'Mo\u0308hre'), await key('a@b.de', 'Möhre'), 'an umlaut typed on a Mac');
  assert.notEqual(await key('a@b.de', 'Möhre'), await key('a@b.de', 'möhre'));
  assert.notEqual(await key('a@b.de', 'Möhre'), await key('c@b.de', 'Möhre'));
  assert.deepEqual(['a@b.de', 'A.B+c@d-e.co.uk', 'a@b', 'a b@c.de', '@c.de', 'a@.de', '<x>@c.de'].map(m => !!adresse(m)), [true, true, false, false, false, false, false]);
  for (const w of ['kurz', 'passwort1', '12345678', '11111111', 'qwertzuiop', 'garten2027', 'erikamuster99']) assert.ok(zuEinfach(w, 'erikamuster@example.org'), w);
  for (const w of ['Amsel Regen Spaten', 'x7!kLp9q', 'zwei blaue Kannen']) assert.equal(zuEinfach(w, 'erikamuster@example.org'), '', w);
});

test('an account: made, logged out, logged in; the wrong password, the address twice', async () => {
  const H = haus(), B = browser(H);
  assert.deepEqual(await B.ich(), { seite: 'test', an: FUNKTIONEN.LISTE.map(f => f.id), konto: null });
  assert.equal((await B.neu('kaputt', 'Amsel Regen')).s, 400);
  assert.equal((await B.neu('Erika@Example.org', 'Amsel Regen')).s, 200);
  assert.match(B.setz, /^__Host-sitzung=[0-9a-f]{48}; Path=\/; HttpOnly; SameSite=Lax; Secure; Max-Age=15552000$/);
  let i = await B.ich();
  assert.deepEqual([i.konto.mail, i.konto.test, i.konto.zusatz], ['erika@example.org', true, []]);
  assert.equal((await browser(H).neu('erika@example.org', 'etwas anderes')).s, 409);
  const C = browser(H);
  assert.equal((await C.an('erika@example.org', 'falsch')).s, 401);
  assert.equal((await C.an('niemand@example.org', 'falsch')).s, 401, 'an address nobody has is answered the same way');
  assert.equal((await C.an('ERIKA@example.org', 'Amsel Regen', { lang: false })).s, 200);
  assert.doesNotMatch(C.setz, /Max-Age/, 'not to stay: until the browser is closed');
  assert.equal((await C.frage('POST', 'konto/ab', {})).s, 200);
  assert.match(C.setz, /Max-Age=0/);
  assert.equal((await C.ich()).konto, null);
  assert.ok((await B.ich()).konto, 'the other browser stays logged in');
  // half a day for who does not want to stay, half a year for who does – counted from the last visit
  await C.an('erika@example.org', 'Amsel Regen', { lang: false });
  H.t += TAG;
  assert.equal((await C.ich()).konto, null);
  for (let n = 0; n < 3; n++) {
    H.t += 100 * TAG;
    assert.ok((await B.ich()).konto, 'day ' + (H.t - T0) / TAG);
  }
  H.t += 181 * TAG;
  assert.equal((await B.ich()).konto, null);
  // the password itself lies nowhere, neither does the key
  const roh = JSON.stringify(H.KONTEN.roh.prepare('SELECT * FROM konto').all());
  assert.ok(!roh.includes('Amsel') && !roh.includes(await key('erika@example.org', 'Amsel Regen')));
});

test('guessing: ten wrong ones, then a quarter of an hour to wait, for this account only', async () => {
  const H = haus(), B = browser(H);
  await B.neu('a@example.org', 'Amsel Regen');
  await browser(H).neu('b@example.org', 'Amsel Regen');
  const F = browser(H);
  for (let i = 0; i < GRENZEN.falsch; i++) assert.equal((await F.an('a@example.org', 'falsch' + i)).s, 401);
  assert.equal((await F.an('a@example.org', 'Amsel Regen')).s, 429);
  assert.equal((await F.an('b@example.org', 'Amsel Regen')).s, 200);
  H.t += 16 * MIN;
  assert.equal((await F.an('a@example.org', 'Amsel Regen')).s, 200);
});

test('another address and another password: the old ones are asked for, everybody else is logged out', async () => {
  const H = haus(), B = browser(H), C = browser(H);
  await B.neu('a@example.org', 'Amsel Regen');
  await C.an('a@example.org', 'Amsel Regen');
  await browser(H).neu('besetzt@example.org', 'Amsel Regen');
  const aendere = async (alt, mail, neu) => (await B.frage('POST', 'konto/aendere', { schluessel: await key('a@example.org', alt), mail, neu: await key(mail, neu) })).s;
  assert.equal(await aendere('falsch', 'c@example.org', 'Neues Wort'), 403);
  assert.equal(await aendere('Amsel Regen', 'besetzt@example.org', 'Neues Wort'), 409);
  assert.equal(await aendere('Amsel Regen', 'c@example.org', 'Neues Wort'), 200);
  assert.equal((await B.ich()).konto.mail, 'c@example.org');
  assert.equal((await C.ich()).konto, null);
  assert.equal((await C.an('a@example.org', 'Amsel Regen')).s, 401);
  assert.equal((await C.an('c@example.org', 'Neues Wort')).s, 200);
});

test('a garden goes from one device to the other, changes come after it, and what is thrown away is gone there, too', async () => {
  const H = haus(), A = geraet(H), B = geraet(H);
  await A.A.schreib(garten('g-eins', 'Garten eins', 3));
  await A.neu('a@example.org', 'Amsel Regen');
  assert.deepEqual(await A.gleiche(), { hoch: 1, runter: 0, weg: 0, streit: [], neuer: false });
  assert.deepEqual(await A.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: false }, 'nothing twice');
  await B.an('a@example.org', 'Amsel Regen');
  assert.equal((await B.gleiche()).runter, 1);
  assert.deepEqual(await B.A.lies('g-eins'), await A.A.lies('g-eins'));
  assert.equal((await B.A.liste())[0].geaendert, T0, 'changed when it was changed, not when it came');
  // changed on the second one
  H.t += 20 * MIN;
  await B.A.schreib(garten('g-eins', 'Garten eins', 5));
  assert.equal((await B.gleiche()).hoch, 1);
  assert.equal((await A.gleiche()).runter, 1);
  assert.equal(dinge(await A.A.lies('g-eins')), 5);
  assert.deepEqual([(await A.gleiche()).hoch, (await B.gleiche()).runter], [0, 0]);
  // thrown away on the first one: there it lies in the bin, on both
  await A.A.weg('g-eins');
  assert.equal((await A.gleiche()).weg, 1);
  assert.equal((await B.gleiche()).weg, 1);
  assert.deepEqual([await namen(A), await namen(B), (await B.A.geloescht()).length], [[], [], 1]);
  // … and taken out again on the second one
  await B.A.hole('g-eins');
  assert.equal((await B.gleiche()).hoch, 1);
  assert.equal((await A.gleiche()).runter, 1);
  assert.deepEqual(await namen(A), ['Garten eins']);
});

test('changed on both before they met: the later one holds, the other is among its earlier states', async () => {
  for (const spaeter of ['A', 'B']) {
    const H = haus(), A = geraet(H), B = geraet(H);
    await A.A.schreib(garten('g-eins', 'Anfang', 1));
    await A.neu('a@example.org', 'Amsel Regen');
    await A.gleiche();
    await B.an('a@example.org', 'Amsel Regen');
    await B.gleiche();
    H.t += 20 * MIN;
    await (spaeter === 'A' ? B : A).A.schreib(garten('g-eins', 'früher', 4));
    H.t += 20 * MIN;
    await (spaeter === 'A' ? A : B).A.schreib(garten('g-eins', 'später', 7));
    await A.gleiche();
    const r = await B.gleiche();
    assert.deepEqual(r.streit, ['später'], spaeter);
    await A.gleiche();
    for (const g of [A, B]) assert.deepEqual([await namen(g), dinge(await g.A.lies('g-eins'))], [['später'], 7], spaeter);
    assert.ok((await B.A.staende('g-eins')).some(s => s.name === 'früher'), 'the other one can be taken back');
    assert.deepEqual([(await A.gleiche()).hoch, (await B.gleiche()).hoch, (await B.gleiche()).streit], [0, 0, []]);
  }
});

test('the garden somebody is planning in is left alone: he is told, and gets it when he asks for it', async () => {
  const H = haus(), A = geraet(H), B = geraet(H);
  await A.A.schreib(garten('g-eins', 'Garten', 1));
  await A.neu('a@example.org', 'Amsel Regen');
  await A.gleiche();
  await B.an('a@example.org', 'Amsel Regen');
  await B.gleiche();
  B.S.offen = 'g-eins';
  H.t += MIN;
  await A.A.schreib(garten('g-eins', 'Garten', 6));
  await A.gleiche();
  assert.deepEqual(await B.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: true });
  assert.deepEqual([dinge(await B.A.lies('g-eins')), B.S.gesagt], [1, [['neuer', 'g-eins']]]);
  await B.nimm('g-eins');
  assert.equal(dinge(await B.A.lies('g-eins')), 6);
  assert.equal((await B.gleiche()).neuer, false);
  // thrown away elsewhere meanwhile: what somebody is planning in stays
  await A.A.weg('g-eins');
  await A.gleiche();
  assert.equal((await B.gleiche()).weg, 0);
  assert.deepEqual(await namen(B), ['Garten']);
  assert.equal((await A.gleiche()).runter, 1);
});

test('… and when he goes on planning there, his is the later one: it goes up while the garden is open, the other is kept', async () => {
  const H = haus(), A = geraet(H), B = geraet(H);
  await A.A.schreib(garten('g-eins', 'Garten', 1));
  await A.neu('a@example.org', 'Amsel Regen');
  await A.gleiche();
  await B.an('a@example.org', 'Amsel Regen');
  await B.gleiche();
  B.S.offen = 'g-eins';
  // he had planned something, too, but before the other one did
  H.t += MIN;
  await B.A.schreib(garten('g-eins', 'Garten', 2));
  H.t += MIN;
  await A.A.schreib(garten('g-eins', 'Garten', 6));
  await A.gleiche();
  assert.deepEqual(await B.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: true });
  assert.equal(dinge(await B.A.lies('g-eins')), 2, 'nothing changes under his hands');
  H.t += MIN;
  await B.A.schreib(garten('g-eins', 'Garten', 3));
  assert.deepEqual(await B.gleiche(), { hoch: 1, runter: 0, weg: 0, streit: ['Garten'], neuer: false });
  assert.deepEqual([dinge(await B.A.lies('g-eins')), (await B.A.staende('g-eins')).map(s => s.t)], [3, [T0 + 2 * MIN]], 'the other one lies among the earlier states, as old as it is');
  assert.equal(dinge((await B.A.stand('g-eins', T0 + 2 * MIN)).paket), 6);
  assert.deepEqual([(await A.gleiche()).runter, dinge(await A.A.lies('g-eins'))], [1, 3]);
});

test('what comes from the account is what the program opens, whatever was looked at here since', async () => {
  const H = haus(), A = geraet(H), B = geraet(H), gbau = 'gp-g-eins-gbau-v1';
  await A.A.schreib(garten('g-eins', 'Garten', 1));
  await A.neu('a@example.org', 'Amsel Regen');
  await A.gleiche();
  await B.an('a@example.org', 'Amsel Regen');
  await B.gleiche();
  const auf = async () => (B.R.vor(await B.A.lies('g-eins')), JSON.parse(B.lager.getItem(gbau)).items.length);
  assert.equal(await auf(), 1);
  for (const wie of ['closed', 'open']) {
    // changed over there … and here somebody only turned the sound off, later than that
    const n = wie === 'open' ? 9 : 5;
    H.t += MIN;
    await A.A.schreib({ ...garten('g-eins', 'Garten', n), entwurf: { ...garten('g-eins', 'Garten', n).entwurf, stand: H.t } });
    await A.gleiche();
    H.t += MIN;
    B.lager.setItem('gp-g-eins-ton', wie);
    const e = B.R.nach('g-eins');
    assert.equal(e.stand, H.t);
    if (wie === 'closed') await B.R.heim();
    else {
      B.S.offen = 'g-eins';
      await B.A.schreib({ ...(await B.A.lies('g-eins')), entwurf: e });
    }
    const r = await B.gleiche();
    assert.deepEqual([r.runter, r.neuer, r.streit], wie === 'open' ? [0, true, []] : [1, false, []]);
    H.t += 1000;
    if (wie === 'open') {
      await B.nimm('g-eins');
      B.R.gilt('g-eins');
      // (the page that is being left writes once more what it has)
      B.lager.setItem(gbau, garten('g-eins', '', 2).entwurf.lager['gbau-v1']);
      B.lager.setItem('gp-g-eins-view', '1');
      H.t += 1000;
      assert.equal(B.R.nach('g-eins'), null);
    }
    assert.equal(await B.R.heim(), 0, 'the old one does not come back');
    assert.equal(await auf(), n, wie);
    assert.equal(await B.R.heim(), 0);
    assert.deepEqual(await B.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: false });
  }
});

test('two gardens planned before anybody had an account, on two devices: both end up in it; logged in again nothing doubles', async () => {
  const H = haus(), A = geraet(H), B = geraet(H);
  await A.A.schreib(garten('g-laptop', 'Am Laptop', 2));
  await B.A.schreib(garten('g-handy', 'Am Handy', 1));
  await A.neu('a@example.org', 'Amsel Regen');
  await A.gleiche();
  await B.an('a@example.org', 'Amsel Regen');
  assert.deepEqual((({ hoch, runter }) => ({ hoch, runter }))(await B.gleiche()), { hoch: 1, runter: 1 });
  await A.gleiche();
  for (const g of [A, B]) assert.deepEqual(await namen(g), ['Am Handy', 'Am Laptop']);
  // (the browser has forgotten what it had in common with the account: the same gardens, no quarrel)
  A.S.M = {};
  assert.deepEqual(await A.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: false });
  assert.equal((await A.A.staende('g-laptop')).length, 0);
});

test('at random: three devices, sometimes without a net, plan, throw away and take back – in the end they agree, and no garden anybody has worked on is lost', async () => {
  for (let lauf = 0; lauf < 25; lauf++) {
    let z = 7919 * (lauf + 1);
    const w = n => ((z = (z * 48271) % 2147483647), z % n);
    const H = haus(), G = [geraet(H), geraet(H), geraet(H, 'offen')], letzter = new Map();
    await G[0].neu('a@example.org', 'Amsel Regen');
    for (const g of G.slice(1)) await g.an('a@example.org', 'Amsel Regen');
    for (let k = 0; k < 40; k++) {
      H.t += (1 + w(30)) * MIN;
      const g = G[w(3)], id = 'g-nr-' + w(4), da = await g.A.lies(id), was = w(10);
      if (was < 5) {
        const n = 1 + k;
        await g.A.schreib(garten(id, 'Garten ' + id, n));
        letzter.set(id, n);
      } else if (was === 5 && da) {
        await g.A.weg(id);
        letzter.delete(id);
      } else if (was < 9) await g.gleiche();
      // (somebody has this very garden open: told, or later than the others – never overwritten)
      else {
        const vorher = da && dinge(da);
        g.S.offen = da ? id : '';
        await g.gleiche();
        if (da) assert.equal(dinge(await g.A.lies(id)), vorher, 'under his hands');
        g.S.offen = '';
      }
    }
    for (let r = 0; r < 3; r++) for (const g of G) await g.gleiche();
    const bild = async g => (await Promise.all((await g.A.liste()).map(async k => [k.id, dinge(await g.A.lies(k.id))]))).sort();
    const S = await Promise.all(G.map(bild));
    assert.deepEqual(S[1], S[0], 'run ' + lauf);
    assert.deepEqual(S[2], S[0], 'run ' + lauf);
    for (const [id, n] of letzter) assert.equal((S[0].find(q => q[0] === id) || [])[1], n, `run ${lauf}: ${id} as it was changed last`);
    for (const g of G) assert.deepEqual(await g.gleiche(), { hoch: 0, runter: 0, weg: 0, streit: [], neuer: false }, 'and then it is quiet');
  }
});

test('the account keeps how the last seven days of work ended; bin and limits hold', async () => {
  const H = haus(), B = browser(H), d = async n => ({ daten: await PACK.ein(garten('g-eins', 'x', n)), t: H.t });
  await B.neu('a@example.org', 'Amsel Regen');
  assert.equal((await B.frage('PUT', 'garten/g-eins', { auf: 0, ...(await d(1)) })).j.v, 1);
  assert.equal((await B.frage('PUT', 'garten/g-eins', { auf: 0, ...(await d(2)) })).s, 409);
  for (let v = 1, tag = 0; tag < 10; tag++)
    for (let mal = 0; mal < 3; mal++) {
      H.t += tag && !mal ? TAG : 10 * MIN;
      const r = await B.frage('PUT', 'garten/g-eins', { auf: v, ...(await d(10 * tag + mal)) });
      assert.deepEqual([r.s, r.j.v], [200, ++v]);
    }
  const { L } = (await B.frage('GET', 'garten/g-eins?alt')).j;
  assert.equal(L.length, GRENZEN.alte);
  assert.ok(L.every((s, i) => !i || Math.abs(L[i - 1].da - s.da - TAG - 20 * MIN) < MIN), JSON.stringify(L.map(s => (s.da - T0) / TAG)));
  assert.equal(dinge(await PACK.aus((await B.frage('GET', 'garten/g-eins?v=' + L[0].v)).j.daten)) % 10, 2, 'the state a day ended with');
  // forms that do not fit
  for (const [art, weg, q, s] of [['PUT', 'garten/kein-garten', { auf: 0, daten: 'x' }, 400], ['PUT', 'garten/g-zwei', { auf: 0, daten: 'x'.repeat(GRENZEN.garten + 1) }, 413], ['PUT', 'garten/g-zwei', { daten: 'x' }, 400], ['GET', 'garten/g-zwei', null, 404], ['PUT', 'garten/g-eins', { auf: 3, daten: 'x' }, 409], ['GET', 'garten/g-eins/x', null, 404]])
    assert.equal((await B.frage(art, weg, q)).s, s, weg + ' ' + s);
  assert.equal((await browser(H).frage('GET', 'garten')).s, 401);
  assert.equal((await browser(H).frage('PUT', 'garten/g-eins', { auf: 31, daten: 'x' })).s, 401);
  // another website cannot write in a visitor's name
  assert.equal((await B.frage('PUT', 'garten/g-eins', { auf: 31, daten: 'x' }, { origin: 'https://boese.example' })).s, 403);
  // thirty days in the bin, then it is gone for good
  assert.equal((await B.frage('DELETE', 'garten/g-eins', { auf: 31 })).j.v, 32);
  assert.equal((await B.frage('GET', 'garten')).j.L.length, 1);
  H.t += 31 * TAG;
  assert.equal((await B.frage('GET', 'garten')).j.L.length, 0);
  assert.equal(H.KONTEN.roh.prepare('SELECT COUNT(*) AS n FROM garten_alt').get().n, 0);
  for (let i = 0; i < GRENZEN.gaerten; i++) assert.equal((await B.frage('PUT', 'garten/g-viel-' + i, { auf: 0, daten: 'x' })).s, 200);
  assert.equal((await B.frage('PUT', 'garten/g-viel-zuviel', { auf: 0, daten: 'x' })).s, 507);
});

test('nobody sees the garden of another account, and an account thrown away leaves nothing behind', async () => {
  const H = haus(), A = browser(H), B = browser(H);
  await A.neu('a@example.org', 'Amsel Regen');
  await B.neu('b@example.org', 'Amsel Regen');
  await A.frage('PUT', 'garten/g-eins', { auf: 0, daten: 'A' });
  assert.equal((await B.frage('GET', 'garten/g-eins')).s, 404);
  await B.frage('PUT', 'garten/g-eins', { auf: 0, daten: 'B' });
  assert.equal((await A.frage('GET', 'garten/g-eins')).j.daten, 'A');
  await A.frage('PUT', 'garten/g-eins', { auf: 1, daten: 'A2' });
  assert.equal((await A.frage('POST', 'konto/weg', { schluessel: await key('a@example.org', 'falsch') })).s, 403);
  assert.equal((await A.frage('POST', 'konto/weg', { schluessel: await key('a@example.org', 'Amsel Regen') })).s, 200);
  assert.equal((await A.ich()).konto, null);
  assert.equal((await A.an('a@example.org', 'Amsel Regen')).s, 401);
  for (const t of ['konto', 'garten', 'garten_alt', 'sitzung']) assert.ok(H.KONTEN.roh.prepare(`SELECT * FROM ${t}`).all().length <= 1, t);
  assert.equal((await B.frage('GET', 'garten/g-eins')).j.daten, 'B');
});

test('another device logs in with a code, once, within ten minutes', async () => {
  const H = haus(), A = browser(H), B = browser(H);
  await A.neu('a@example.org', 'Amsel Regen');
  const { code } = (await A.frage('POST', 'konto/geraet', {})).j;
  assert.match(code, /^[A-Z2-9]{10}$/);
  assert.equal((await B.frage('POST', 'konto/einmal', { code: 'AAAAAAAAAA' })).s, 410);
  assert.deepEqual((await B.frage('POST', 'konto/einmal', { code, schau: true })).j, { ok: true, art: 'geraet', mail: 'a@example.org' });
  assert.equal((await B.frage('POST', 'konto/einmal', { code: code.slice(0, 5).toLowerCase() + '-' + code.slice(5) })).s, 200, 'as somebody types it');
  assert.equal((await B.ich()).konto.mail, 'a@example.org');
  assert.equal((await browser(H).frage('POST', 'konto/einmal', { code })).s, 410, 'not a second time');
  const zwei = (await A.frage('POST', 'konto/geraet', {})).j.code;
  H.t += 11 * MIN;
  assert.equal((await browser(H).frage('POST', 'konto/einmal', { code: zwei })).s, 410);
  assert.equal((await browser(H).frage('POST', 'konto/geraet', {})).s, 401);
  for (let i = 0; i < GRENZEN.falscheCodes; i++) await B.frage('POST', 'konto/einmal', { code: 'FALSCH' + i });
  assert.equal((await B.frage('POST', 'konto/einmal', { code: 'FALSCH' })).s, 429);
});

// Falko, logged in to the evaluation of the test
async function falko(H) {
  const B = browser(H),
    { marke } = (await B.frage('POST', 'passwort', { neu: 'Möhre und Zwiebel', lang: true })).j;
  return (art, weg, d) => B.frage(art, weg, d, { authorization: 'Bearer ' + marke });
}
test('who has what: the test site everything, the public one what is released; given to one account, to all testers, for a while', async () => {
  const H = haus(), F = await falko(H), alle = FUNKTIONEN.LISTE.map(f => f.id), frei = FUNKTIONEN.LISTE.filter(f => f.stand === 'frei').map(f => f.id);
  const test = browser(H), offen = browser(H, 'offen'), tu = async d => (await F('POST', 'verwaltung', d)).s;
  assert.deepEqual([(await test.ich()).an, (await offen.ich()).an], [alle, frei]);
  assert.ok(alle.includes('konto') && !frei.includes('konto'));
  // released, and taken back
  assert.equal(await tu({ tu: 'funktion', id: 'konto', stand: 'frei' }), 200);
  assert.ok((await offen.ich()).an.includes('konto'));
  // only for some: whoever has it on the public site, on the test site still everybody …
  assert.equal(await tu({ tu: 'funktion', id: 'mappe', stand: 'zusatz' }), 200);
  assert.deepEqual([(await test.ich()).an.includes('mappe'), (await offen.ich()).an.includes('mappe')], [true, false]);
  await test.neu('tester@example.org', 'Amsel Regen');
  await offen.neu('kunde@example.org', 'Amsel Regen');
  const V = (await F('GET', 'verwaltung')).j,
    id = m => V.konten.find(k => k.mail === m).id;
  assert.deepEqual(V.konten.map(k => [k.mail, k.test, k.gaerten]).sort(), [['kunde@example.org', false, 0], ['tester@example.org', true, 0]]);
  assert.equal(await tu({ tu: 'recht', konto: id('kunde@example.org'), funktion: 'mappe', an: true, bis: H.t + 30 * TAG }), 200);
  assert.deepEqual([(await offen.ich()).an.includes('mappe'), (await offen.ich()).konto.zusatz], [true, ['mappe']]);
  assert.ok(!(await browser(H, 'offen').ich()).an.includes('mappe'));
  H.t += 31 * TAG;
  assert.ok(!(await offen.ich()).an.includes('mappe'), 'its month is over');
  // a thank-you for all testers: they have it on the public site, too
  assert.equal(await tu({ tu: 'recht', konto: 'tester', funktion: 'mappe', an: true }), 200);
  const dort = browser(H, 'offen');
  await dort.an('tester@example.org', 'Amsel Regen');
  assert.ok((await dort.ich()).an.includes('mappe'));
  const U = (await F('GET', 'verwaltung')).j;
  assert.deepEqual([U.konten.find(k => k.test).rechte, U.konten.find(k => !k.test).rechte, U.funktionen.find(f => f.id === 'mappe').haben], [[{ funktion: 'mappe', woher: 'geschenkt', bis: null }], [], 1], 'what has run out is not listed');
  assert.equal(await tu({ tu: 'recht', konto: 'tester', funktion: 'mappe', an: false }), 200);
  assert.ok(!(await dort.ich()).an.includes('mappe'));
  // on the test site for some only; nowhere at all, whoever has it
  assert.equal(await tu({ tu: 'funktion', id: 'mappe', probe: 'einige' }), 200);
  assert.ok(!(await test.ich()).an.includes('mappe'));
  await tu({ tu: 'recht', konto: id('tester@example.org'), funktion: 'mappe', an: true });
  assert.ok((await test.ich()).an.includes('mappe'));
  await tu({ tu: 'funktion', id: 'mappe', stand: 'aus' });
  assert.ok(!(await test.ich()).an.includes('mappe') && !(await dort.ich()).an.includes('mappe'));
  for (const d of [{ tu: 'funktion', id: 'gibtsnicht', stand: 'frei' }, { tu: 'funktion', id: 'mappe', stand: 'bunt' }, { tu: 'recht', konto: 'knie', funktion: 'mappe', an: true }, { tu: 'recht', konto: 'tester', funktion: 'x', an: true }, {}]) assert.ok([400, 404].includes(await tu(d)), JSON.stringify(d));
  const W = (await F('GET', 'verwaltung')).j;
  assert.match(W.buch[0].was, /Gartenplan drucken: .* → Aus/);
  assert.ok(!JSON.stringify(W.buch).includes('@'), 'no address in the log');
  assert.deepEqual(W.fassung, { test: 'stand-1', offen: 'stand-1' });
});

test('whoever has forgotten his password gets a link from Falko; a stranger, and the public site, administer nothing', async () => {
  const H = haus(), F = await falko(H), A = browser(H);
  await A.neu('a@example.org', 'Amsel Regen');
  await A.frage('PUT', 'garten/g-eins', { auf: 0, daten: 'A' });
  const { id } = (await F('GET', 'verwaltung')).j.konten[0],
    { code } = (await F('POST', 'verwaltung', { tu: 'konto', id, was: 'passwort' })).j,
    B = browser(H);
  assert.equal((await B.frage('POST', 'konto/einmal', { code })).s, 400, 'it needs a new password');
  assert.equal((await B.frage('POST', 'konto/einmal', { code, neu: await key('a@example.org', 'Neues Wort') })).s, 200);
  assert.equal((await B.frage('GET', 'garten/g-eins')).j.daten, 'A');
  assert.equal((await A.ich()).konto, null, 'whoever was logged in is so no longer');
  assert.equal((await browser(H).an('a@example.org', 'Neues Wort')).s, 200);
  assert.equal((await browser(H).frage('GET', 'verwaltung')).s, 401);
  assert.equal((await browser(H, 'offen').frage('GET', 'verwaltung')).s, 404);
  assert.equal((await browser(H, 'offen').frage('GET', 'auswertung')).s, 404);
  assert.equal((await F('POST', 'verwaltung', { tu: 'konto', id, was: 'weg' })).s, 200);
  assert.equal((await F('GET', 'verwaltung')).j.konten.length, 0);
});

test('Claude sees numbers, not people, and releases only when Falko lets him and it has been tried out', async () => {
  const H = haus(), F = await falko(H), B = browser(H);
  await B.neu('a@example.org', 'Amsel Regen');
  const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']),
    { x, y } = await crypto.subtle.exportKey('jwk', publicKey),
    env = H.env,
    { satz } = await import('../../planer/erprobung/dienst/zugang.js');
  H.env = s => ({ ...env(s), ZUGANG: async () => ({ konto: 'konto-1', bis: new Date(H.t + 5 * TAG).toISOString(), schluessel: { x, y } }) });
  const claude = async (art, weg, d) => {
    const zeit = String(H.t),
      u = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, await satz(art, '/api/' + weg, zeit, d ? JSON.stringify(d) : ''));
    return B.frage(art, weg, d, { authorization: `Claude probe-konto ${zeit} ${Buffer.from(u).toString('base64url')}` });
  };
  const v = await claude('GET', 'verwaltung');
  assert.deepEqual([v.s, v.j.konten, v.j.zahlen], [200, undefined, { konten: 1, tester: 1, gaerten: 0, liste: 0 }]);
  assert.ok(!JSON.stringify(v.j).includes('@'));
  const gib = stand => claude('POST', 'verwaltung', { tu: 'funktion', id: 'konto', stand });
  assert.equal((await gib('frei')).s, 403, 'not without leave');
  await F('POST', 'verwaltung', { tu: 'einstellung', freigabe: 'claude' });
  await F('POST', 'verwaltung', { tu: 'funktion', id: 'konto', stand: 'aus' });
  assert.equal((await gib('frei')).s, 403, 'what Falko has switched off stays off');
  await F('POST', 'verwaltung', { tu: 'funktion', id: 'konto', stand: 'test' });
  assert.equal((await gib('frei')).s, 403, 'not on the first day');
  H.t += (GRENZEN.reif + 1) * TAG;
  assert.equal((await gib('frei')).s, 200);
  assert.equal((await gib('zusatz')).s, 403);
  assert.equal((await gib('test')).s, 200, 'and back');
  assert.equal((await claude('POST', 'verwaltung', { tu: 'recht', konto: 'tester', funktion: 'mappe', an: true })).s, 403);
});

test('the public site opens with a name in the imprint only; the imprint of the test is its own; what lies unused for two years goes', async () => {
  const H = haus(), F = await falko(H), B = browser(H);
  assert.equal((await F('POST', 'verwaltung', { tu: 'einstellung', offen: 'ja' })).s, 400);
  assert.equal((await F('POST', 'einstellung', { impressum: IMP })).s, 200);
  assert.equal((await F('POST', 'verwaltung', { tu: 'einstellung', offen: 'ja' })).s, 200);
  assert.equal((await F('GET', 'verwaltung')).j.einstellung.offen, 'ja');
  assert.equal(H.KONTEN.roh.prepare("SELECT wert FROM einstellung WHERE name = 'impressum'").get().wert, IMP);
  await B.neu('a@example.org', 'Amsel Regen');
  H.t += 731 * TAG;
  await browser(H).ich();
  assert.equal(H.KONTEN.roh.prepare('SELECT COUNT(*) AS n FROM konto').get().n, 0);
  assert.equal(H.KONTEN.roh.prepare("SELECT COUNT(*) AS n FROM zaehler WHERE name <> 'suche'").get().n, 0);
});

test('a tester who takes his answers back is still understood beside the accounts', async () => {
  const H = haus(), F = await falko(H), B = browser(H), id = 'probe000000000000000000a';
  assert.equal((await F('POST', 'einstellung', { impressum: IMP, frei: 'ja' })).s, 200);
  assert.equal((await B.frage('POST', 'post', { id, von: 'offen', L: [{ nr: 1, art: 'start', t: H.t, d: {} }] })).s, 200);
  assert.deepEqual((await B.frage('DELETE', 'ich', { id })).j, { ok: true, weg: 1 });
});

test('without a database for accounts everything else goes on; the search takes turns over both sites', async () => {
  const H = haus(), alt = H.env;
  H.env = s => ({ ...alt(s), KONTEN: undefined });
  const i = await browser(H).ich();
  assert.ok(!i.an.includes('konto') && i.an.includes('mappe') && i.konto === null);
  assert.equal((await browser(H).frage('GET', 'platz')).j.warte, 0);
  assert.equal((await browser(H).frage('POST', 'konto/neu', {})).s, 404);
  H.env = alt;
  const W = [];
  for (const s of ['test', 'offen', 'test', 'offen']) W.push((await browser(H, s).frage('GET', 'platz')).j.warte);
  assert.deepEqual(W, [0, 1100, 2200, 3300]);
});
