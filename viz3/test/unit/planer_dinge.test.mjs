// The library of rebuilt things (planer/erprobung/dienst/dinge.js): who may lay something down, what comes in, what is the same thing once more, what everybody gets, and what Falko does with it.
//   node --test viz3/test/unit/planer_dinge.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { d1 } from '../../../tools/erprobung/d1.mjs';
import { weiche } from '../../planer/konto/dienst/weiche.js';
import { dingbild } from '../../planer/erprobung/dingbild.js';
import { DINGE } from '../../planer/erprobung/dienst/dinge.js';
import { BAUPLAN } from '../../src/grund/ideen/bau_plan.js';
import { REGALREIN } from '../../src/grund/ideen/regal_rein.js';

const T0 = Date.UTC(2027, 0, 11, 9),
  W = 'https://gartenprobe.example.com',
  HAUS = 'https://mynametouse.github.io',
  ID = n => String(n).padStart(24, 'a'),
  plan = (mehr = {}) => BAUPLAN.kurz(BAUPLAN.lies({ v: 1, name: 'Gartenbank', size: [1.5, 0.9, 0.6], view: { turn: 20, tilt: 10 }, guess: 'Erna sitzt gern darauf.', price: [120, 260], mats: { h: { kind: 'wood', color: '#a9794e' } }, groups: {}, parts: [{ is: 'box', at: [0, 0.45, 0], size: [1.5, 0.05, 0.5], mat: 'h' }, { is: 'bar', from: [0.7, 0, 0.2], to: [0.7, 0.45, 0.2], thick: 0.06, mat: 'h', mirror: 'xz' }], ...mehr }).plan), // prettier-ignore
  ding = (mehr = {}) => ({ plan: plan(), name: 'Gartenbank', kat: 'dinge/sitzen', was: 'bank', mass: [1.5, 0.9, 0.6], farbe: 'a9794e', view: { turn: 20, tilt: 10 }, sprache: 'de', ...mehr }); // prettier-ignore
const neu = (mehr = {}) => ({ DB: d1(), DINGE: d1(), SEITE: 'test', ...mehr });
const ruf = (env, weg, { kopf = {}, t = T0, art = 'GET', d } = {}) => weiche(new Request(W + '/api/' + weg, { method: art, headers: { ...kopf }, ...(d ? { body: JSON.stringify(d) } : {}) }), env, t); // prettier-ignore
const tester = (env, n, t = T0) => ruf(env, 'post', { kopf: { origin: W }, t, art: 'POST', d: { id: ID(n), von: 'freunde', L: [{ nr: 1, art: 'schritt', t, d: { id: 'garten' } }] } }); // prettier-ignore
const leg = async (env, n, d, o = {}) => (await ruf(env, 'ding?id=' + ID(n), { kopf: { origin: W }, art: 'POST', d, ...o })).json(); // prettier-ignore
const liste = async env => (await (await ruf(env, 'dinge')).json()).L.map(REGALREIN.aus);

test('a tester lays down what he has had built, and everybody gets it: its list at once, its plan when it is wanted', async () => {
  const env = neu();
  await tester(env, 1);
  const a = await leg(env, 1, ding());
  assert.ok(a.ok && a.neu && REGALREIN.NR.test(a.nr) && a.key.length === 32);
  const r = await ruf(env, 'dinge'),
    L = (await r.json()).L;
  assert.equal(r.headers.get('access-control-allow-origin'), '*');
  assert.match(r.headers.get('cache-control'), /max-age=60/);
  assert.deepEqual(REGALREIN.aus(L[0]), { nr: a.nr, name: 'Gartenbank', kat: 'dinge/sitzen', was: 'bank', mass: [1.5, 0.9, 0.6], farbe: 'a9794e', view: { turn: 20, tilt: 10 }, preis: [120, 260], sprache: 'de', kenn: REGALREIN.kenn(REGALREIN.plan(plan()).text) }); // prettier-ignore
  assert.deepEqual(a.z, L[0]);
  const { P } = await (await ruf(env, `dinge?nr=${a.nr},zzzzz,..`)).json();
  assert.deepEqual(Object.keys(P), [a.nr]);
  assert.equal(BAUPLAN.lies(P[a.nr].plan).plan.parts.length, 2);
});

test('nothing of the person is in it: not his number, not the hour, not what was written in the plan', async () => {
  const env = neu();
  await tester(env, 1);
  await leg(env, 1, ding({ name: 'Ernas Gartenbank' }), { t: T0 + 4567 });
  const alles = JSON.stringify(env.DINGE.roh.prepare('SELECT * FROM ding').all());
  for (const w of [ID(1), 'Erna', 'freunde', String(T0 + 4567), 'guess']) assert.ok(!alles.includes(w), w);
  assert.equal(env.DINGE.roh.prepare('SELECT tag FROM ding').get().tag, Math.floor(T0 / 864e5));
  // (in the other database stands how many it were today, as with everything else)
  assert.equal(env.DB.roh.prepare("SELECT wert FROM zaehler WHERE name LIKE 'ding-%' || ?").get(ID(1)).wert, 1);
});

test('who may not, and what is no thing', async () => {
  const env = neu();
  await tester(env, 1);
  assert.deepEqual(await leg(env, 2, ding()), { ok: false, grund: 'wer' });
  assert.equal((await ruf(env, 'ding?id=' + ID(1), { kopf: { origin: 'https://boese.example.com' }, art: 'POST', d: ding() })).status, 403); // prettier-ignore
  assert.equal((await ruf(env, 'ding?id=' + ID(1))).status, 405);
  for (const d of [{}, ding({ plan: 'kein Plan' }), ding({ plan: plan({ kind: 'bank' }) }), ding({ kat: 'heute/baeume' }), ding({ mass: [1, 2] }), ding({ farbe: 'rot' }), ding({ name: 'IKEA' })]) assert.deepEqual(await leg(env, 1, d), { ok: false, grund: 'plan' }); // prettier-ignore
  assert.equal((await liste(env)).length, 0);
  // from his own garden on GitHub it goes as well, and the answer may be read there
  const r = await ruf(env, 'ding?id=' + ID(1), { kopf: { origin: HAUS }, art: 'POST', d: ding() });
  assert.deepEqual([r.status, r.headers.get('access-control-allow-origin')], [200, HAUS]);
});

test('the same plan once, the same thing once more takes its place, another thing stands beside it', async () => {
  const env = neu();
  await tester(env, 1);
  await tester(env, 2);
  const a = await leg(env, 1, ding()),
    b = await leg(env, 2, ding());
  assert.deepEqual([b.neu, b.nr, b.key], [false, a.nr, undefined]);
  const c = await leg(
    env,
    2,
    ding({ plan: plan({ size: [1.54, 0.9, 0.6] }), mass: [1.54, 0.91, 0.6], farbe: 'a5754d' })
  );
  // (one number, one plan: the old one has gone with its plan)
  assert.deepEqual([c.neu, c.statt, c.nr === a.nr, (await liste(env)).map(e => [e.nr, e.mass])], [false, a.nr, false, [[c.nr, [1.54, 0.91, 0.6]]]]); // prettier-ignore
  assert.deepEqual(Object.keys((await (await ruf(env, `dinge?nr=${a.nr},${c.nr}`)).json()).P), [c.nr]);
  const d = await leg(env, 1, ding({ plan: plan({ mats: { h: { kind: 'wood', color: '#2f6b34' } } }), farbe: '2f6b34', name: 'Grüne Bank' })); // prettier-ignore
  assert.ok(d.neu);
  assert.deepEqual((await liste(env)).map(e => e.name), ['Grüne Bank', 'Gartenbank']); // prettier-ignore
});

test('who has built it can put a better one in its place, nobody else', async () => {
  const env = neu();
  await tester(env, 1);
  await tester(env, 2);
  const a = await leg(env, 1, ding()),
    besser = ding({ plan: plan({ size: [2, 1, 0.8] }), mass: [2, 1, 0.8], farbe: '705030' });
  const fremd = await leg(env, 2, { ...besser, statt: [a.nr, 'f'.repeat(32)] });
  assert.ok(fremd.neu && fremd.nr !== a.nr);
  const s = await leg(env, 1, { ...besser, plan: plan({ size: [2.1, 1, 0.8] }), mass: [2.6, 1, 0.8], statt: [a.nr, a.key] }); // prettier-ignore
  assert.deepEqual([s.neu, s.statt], [false, a.nr]);
  assert.deepEqual((await liste(env)).find(e => e.nr === s.nr).mass, [2.6, 1, 0.8]);
  // … and once more, with the same key
  const t = await leg(env, 1, { ...besser, plan: plan({ size: [3, 1, 0.8] }), mass: [3.4, 1.2, 0.8], statt: [s.nr, a.key] }); // prettier-ignore
  assert.deepEqual([t.neu, t.statt, (await liste(env)).length], [false, s.nr, 2]);
});

test('what was built before anybody was told goes up only if it is Falko’s: by his own number, or from a browser that is let into the evaluation', async () => {
  const env = neu();
  await tester(env, 1);
  const { marke } = await (await ruf(env, 'passwort', { kopf: { origin: W }, art: 'POST', d: { neu: 'Amsel Regen Spaten' } })).json(), // prettier-ignore
    er = { authorization: 'Bearer ' + marke, origin: W };
  assert.deepEqual(await leg(env, 1, ding({ frueher: true })), { ok: false, grund: 'frueher' });
  assert.deepEqual(await leg(env, 1, ding({ frueher: true }), { kopf: { ...er, authorization: 'Bearer ' + 'f'.repeat(48) } }), { ok: false, grund: 'frueher' }); // prettier-ignore
  assert.ok((await leg(env, 1, ding({ frueher: true }), { kopf: er })).neu);
  const { id } = await (await ruf(env, 'tuer', { kopf: er, art: 'POST', d: { neu: false } })).json(),
    r = await ruf(env, 'ding?id=' + id, { kopf: { origin: HAUS }, art: 'POST', d: ding({ frueher: true, plan: plan({ size: [3, 1, 1] }), mass: [3, 1, 1] }) }); // prettier-ignore
  assert.ok((await r.json()).neu);
});

test('enough for one day', async () => {
  const env = neu();
  await tester(env, 1);
  const je = DINGE.jeTag;
  DINGE.jeTag = 2;
  const A = [];
  for (let i = 0; i < 4; i++)
    A.push(await leg(env, 1, ding({ plan: plan({ size: [1 + i, 1, 1] }), mass: [1 + i, 1, 1] })));
  DINGE.jeTag = je;
  assert.deepEqual(A.map(r => r.grund || 'da'), ['da', 'da', 'heute', 'heute']); // prettier-ignore
  // the next day it goes on; what lies there already does not count
  assert.ok((await leg(env, 1, ding({ plan: plan({ size: [9, 1, 1] }), mass: [9, 1, 1] }), { t: T0 + 864e5 })).neu);
});

test('Falko names, places, hides and deletes; what he has said himself stays when a newer one is built', async () => {
  const env = neu();
  await tester(env, 1);
  const a = await leg(env, 1, ding()),
    { marke } = await (await ruf(env, 'passwort', { kopf: { origin: W }, art: 'POST', d: { neu: 'Amsel Regen Spaten' } })).json(), // prettier-ignore
    kopf = { authorization: 'Bearer ' + marke, origin: W },
    tu = async d => (await ruf(env, 'dinge', { kopf, art: 'POST', d })).status;
  assert.equal((await ruf(env, 'dinge?alle=1')).status, 401);
  assert.equal((await ruf(env, 'dinge', { art: 'POST', d: { nr: a.nr, stand: 'weg' } })).status, 401);
  assert.equal(await tu({ nr: a.nr, name: 'Bank am Haus', kat: 'dinge/deko' }), 200);
  assert.equal(await tu({ nr: a.nr, name: 'Bosch' }), 400);
  assert.equal(await tu({ nr: a.nr, kat: 'sonst/wo' }), 400);
  assert.equal(await tu({ nr: 'zzzzz', stand: 'weg' }), 404);
  const { nr } = await leg(env, 1, ding({ plan: plan({ size: [1.52, 0.9, 0.6] }), name: 'Holzbank' }));
  assert.deepEqual(
    (await liste(env)).map(e => [e.nr, e.name, e.kat]),
    [[nr, 'Bank am Haus', 'dinge/deko']]
  );
  assert.equal(await tu({ nr, stand: 'weg' }), 200);
  assert.deepEqual([await liste(env), (await (await ruf(env, 'dinge?nr=' + nr)).json()).P], [[], {}]);
  // (he still sees what it looks like)
  assert.equal((await ruf(env, 'dinge?alle=1&nr=' + nr)).status, 401);
  const P = (await (await ruf(env, 'dinge?alle=1&nr=' + nr, { kopf })).json()).P;
  assert.ok(dingbild(P[nr].plan, P[nr].view, 60, 45).px.some(v => v > 0));
  const { L } = await (await ruf(env, 'dinge?alle=1', { kopf })).json();
  assert.deepEqual([L.length, L[0].stand, L[0].tag, Object.keys(L[0]).includes('plan')], [1, 'weg', T0 - (T0 % 864e5), false]); // prettier-ignore
  // (hidden stays hidden when the same plan comes once more)
  assert.deepEqual(await leg(env, 1, ding({ plan: plan({ size: [1.52, 0.9, 0.6] }), name: 'Holzbank' })), { ok: true, neu: false, nr }); // prettier-ignore
  assert.equal(await tu({ nr, loeschen: true }), 200);
  assert.equal((await (await ruf(env, 'dinge?alle=1', { kopf })).json()).L.length, 0);
});

test('without its database it says so, and on the public site there is no such thing', async () => {
  const env = neu({ DINGE: undefined });
  await tester(env, 1);
  assert.deepEqual([(await ruf(env, 'dinge')).status, await leg(env, 1, ding())], [503, { ok: false, grund: 'zu' }]);
  for (const weg of ['dinge', 'ding']) assert.equal((await ruf({ KONTEN: d1(), SEITE: 'offen' }, weg)).status, 404);
});
