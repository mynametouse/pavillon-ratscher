// planer: what the planning program keeps, garden by garden (src/grund/ablage/raum.js): from the packet into the browser's store before it starts, and back again. Pure, in node
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { RAUM } from '../../src/grund/ablage/raum.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';

const TAG = 864e5,
  eben = () => GRUND.lies(fs.readFileSync(new URL('../../planer/beispiele/eben.json', import.meta.url), 'utf8')).paket,
  LAGER = { 'gbau-v1': '{"v":2, "items":[{"typ":"laube","x":1.5}]}', 'gplan-v1': '{"v":2,"items":[]}', view: '3' },
  garten = (id, lager, stand) => ({ ...eben(), id, ...(lager ? { entwurf: { v: 1, stand, lager } } : {}) });
class Speicher {
  constructor(o = {}, platz = Infinity) {
    this.m = new Map(Object.entries(o));
    this.platz = platz;
  }
  get length() {
    return this.m.size;
  }
  key(i) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k) {
    return this.m.get(k) ?? null;
  }
  setItem(k, v) {
    const n = [...this.m].reduce((s, [a, b]) => s + (a === k ? 0 : a.length + b.length), k.length + v.length);
    if (n > this.platz) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
    this.m.set(k, v);
  }
  removeItem(k) {
    this.m.delete(k);
  }
}
const FREMD = { 'pav-gbau-v1': 'Ratscher', 'pav-gh-token': 'geheim', 'gp-g-zwei-gbau-v1': 'zwei', anderes: 'x' };
function haus(o = {}) {
  const U = { t: Date.UTC(2026, 11, 27, 18), offen: [] },
    S = o.S || new Speicher(FREMD),
    A = ABLAGE.mach({ lager: { ...ABLAGE.imSpeicher(), art: o.art || 'browser' }, jetzt: () => U.t });
  const schloss = { request: (n, _, f) => (U.offen.push(n), f()), query: async () => ({ held: U.offen.map(name => ({ name })) }) }; // prettier-ignore
  return { U, S, A, R: RAUM.mach({ speicher: () => S, ablage: A, jetzt: () => U.t, schloss: o.ohneSchloss ? null : schloss }) }; // prettier-ignore
}
const raum = (S, id) => Object.fromEntries([...S.m].filter(([k]) => k.startsWith(`gp-${id}-`)).map(([k, v]) => [k.slice(id.length + 4), v])); // prettier-ignore

test('before the program starts its things lie in the room of this garden; nobody else’s are touched', () => {
  const { S, R } = haus();
  assert.deepEqual(R.vor(garten('g-eins', LAGER, 1000)), { ok: true, neu: true, grund: '' });
  assert.deepEqual(raum(S, 'g-eins'), LAGER);
  for (const [k, v] of Object.entries(FREMD)) assert.equal(S.m.get(k), v, k);
  assert.ok([...S.m.keys()].every(k => k in FREMD || k.startsWith('gp-')));
});

test('back again word for word; the time is a new one only when something is different', () => {
  const { S, R, U } = haus();
  R.vor(garten('g-eins', LAGER, 1000));
  assert.deepEqual(R.nach('g-eins'), { v: 1, stand: 1000, lager: LAGER });
  S.setItem('gp-g-eins-gplan-v1', '{"v":2,"items":[1]}');
  const e = R.nach('g-eins');
  assert.deepEqual([e.stand, e.lager['gplan-v1']], [U.t, '{"v":2,"items":[1]}']);
  U.t += 5000;
  assert.equal(R.nach('g-eins').stand, e.stand);
  assert.equal(R.nach('g-gibt-es-nicht'), null);
});

test('keys to other services never get into a packet', () => {
  const { S, R } = haus();
  R.vor(garten('g-eins', LAGER, 1000));
  for (const k of ['gh-token', 'ki-key', 'ki-el', 'ms-key', 'neuer-api-key', 'mein-token-v2', 'passwort', 'modus-garten-v1']) S.setItem('gp-g-eins-' + k, 'geheim'); // prettier-ignore
  assert.deepEqual(R.nach('g-eins').lager, LAGER);
});

test('every name the program itself calls secret is on the list', () => {
  const src = new URL('../../src/', import.meta.url);
  let n = 0;
  for (const f of fs.readdirSync(src, { recursive: true }).filter(f => f.endsWith('.js') && f !== '_main.js')) {
    const t = fs.readFileSync(new URL(f, src), 'utf8');
    for (const m of t.matchAll(/(?:SAVE\.key|\bK)\(\s*'pav-([^']+)'(?:(?!SAVE\.key\(|\bK\().)*?secret: true/gs)) {
      n++;
      assert.ok(RAUM.nie(m[1]), `${f}: ${m[1]}`);
    }
  }
  assert.ok(n >= 4, n + ' found');
  for (const k of ABLAGE.WICHTIG) assert.ok(!RAUM.nie(k), k);
});

test('what was planned here last wins over an older packet, a newer packet over the room – and then nothing old stays', () => {
  const { S, R } = haus();
  R.vor(garten('g-eins', LAGER, 1000));
  S.setItem('gp-g-eins-gbau-v1', 'noch nicht im Paket'); // the window was closed before it was kept
  assert.deepEqual(R.vor(garten('g-eins', LAGER, 1000)), { ok: true, neu: false, grund: '' });
  assert.equal(raum(S, 'g-eins')['gbau-v1'], 'noch nicht im Paket');
  assert.equal(R.vor(garten('g-eins', { 'gbau-v1': 'neu' }, 2000)).neu, true);
  assert.deepEqual(raum(S, 'g-eins'), { 'gbau-v1': 'neu' });
  assert.equal(R.vor(garten('g-eins')).neu, false, 'a packet without a plan takes nothing away');
  assert.deepEqual(raum(S, 'g-eins'), { 'gbau-v1': 'neu' });
});

test('a version without any plan, taken from elsewhere: what was planned here stays, and goes on being kept', () => {
  const { S, R, U } = haus();
  R.vor(garten('g-eins', LAGER, 1000));
  R.gilt('g-eins');
  assert.equal(R.nach('g-eins'), null);
  assert.equal(R.vor(garten('g-eins')).neu, false);
  assert.deepEqual(R.nach('g-eins'), { v: 1, stand: U.t, lager: LAGER });
});

test('an earlier state taken back is newer than the room', async () => {
  const { S, R, A, U } = haus(),
    p = garten('g-eins', { 'gbau-v1': 'gestern' }, U.t);
  await A.schreib(p);
  R.vor(p);
  U.t += TAG;
  S.setItem('gp-g-eins-gbau-v1', 'heute');
  await A.schreib({ ...p, entwurf: R.nach('g-eins') });
  const [s] = await A.staende('g-eins');
  U.t += 1000;
  await A.stand('g-eins', s.t);
  assert.equal(R.vor(await A.lies('g-eins')).neu, true);
  assert.equal(raum(S, 'g-eins')['gbau-v1'], 'gestern');
});

test('back to a state from before there was a plan: the room is empty then', async () => {
  const { S, R, A, U } = haus(),
    p = garten('g-eins');
  await A.schreib(p);
  R.vor(p);
  U.t += TAG;
  S.setItem('gp-g-eins-gbau-v1', 'heute');
  await A.schreib({ ...p, entwurf: R.nach('g-eins') });
  U.t += 1000;
  await A.stand('g-eins', (await A.staende('g-eins'))[0].t);
  assert.equal(R.vor(await A.lies('g-eins')).neu, true);
  assert.deepEqual(raum(S, 'g-eins'), {});
});

test('no room in the store: all of it or nothing, and it is said', () => {
  const S = new Speicher(FREMD, 400),
    { R } = haus({ S });
  assert.equal(R.vor(garten('g-eins', { a: 'klein' }, 1000)).ok, true);
  assert.deepEqual(R.vor(garten('g-eins', { a: 'x', b: 'y'.repeat(500) }, 2000)), { ok: false, neu: false, grund: 'voll' }); // prettier-ignore
  assert.deepEqual(raum(S, 'g-eins'), { a: 'klein' });
  const zu = RAUM.mach({ speicher: () => { throw new Error('verboten'); } }); // prettier-ignore
  assert.deepEqual(zu.vor(garten('g-eins', LAGER, 1)), { ok: false, neu: false, grund: 'weg' });
  assert.equal(zu.nach('g-eins'), null);
});

test('left before the shelf had it: the first page brings home what was planned last; the room stays', async () => {
  const { S, R, U, A } = haus();
  await A.schreib(garten('g-eins', LAGER, 1000));
  await A.schreib(garten('g-drei', LAGER, 1000));
  await A.schreib(garten('g-weg', LAGER, 1000));
  for (const id of ['g-eins', 'g-drei', 'g-weg']) R.vor(await A.lies(id)); // (all three open in some window: nothing is taken away from them)
  assert.equal(await R.heim(), 0);
  S.setItem('gp-g-eins-gbau-v1', '"zuletzt"');
  S.setItem('gp-g-weg-gbau-v1', '"zuletzt"');
  await A.weg('g-weg');
  U.t += 5000;
  assert.equal(await R.heim(), 1);
  assert.equal((await A.lies('g-eins')).entwurf.lager['gbau-v1'], '"zuletzt"');
  assert.deepEqual((await A.liste()).map(k => [k.id, k.geaendert - Date.UTC(2026, 11, 27, 18)]), [['g-eins', 5000], ['g-drei', 0]]); // prettier-ignore
  assert.deepEqual(raum(S, 'g-eins'), { ...LAGER, 'gbau-v1': '"zuletzt"' });
  assert.equal(await A.lies('g-weg'), null, 'thrown away stays thrown away');
  U.t += 5000;
  assert.equal(await R.heim(), 0);
});

test('… but an earlier state one has just taken back is not covered up again', async () => {
  const { S, R, U, A } = haus();
  await A.schreib(garten('g-eins', LAGER, 1000));
  R.vor(await A.lies('g-eins'));
  U.t += 11 * 60e3;
  S.setItem('gp-g-eins-gbau-v1', '"verplant"');
  await R.heim();
  U.t += 5000;
  const [s] = await A.staende('g-eins');
  assert.ok((await A.stand('g-eins', s.t)).ok);
  U.t += 5000;
  assert.equal(await R.heim(), 0);
  assert.equal((await A.lies('g-eins')).entwurf.lager['gbau-v1'], LAGER['gbau-v1']);
});

test('nothing to bring home, no store at all: quiet', async () => {
  const { R } = haus();
  assert.equal(await R.heim(), 0);
  const zu = RAUM.mach({ speicher: () => { throw new Error('zu'); }, ablage: ABLAGE.mach({ lager: ABLAGE.imSpeicher() }) }); // prettier-ignore
  assert.equal(await zu.heim(), 0);
});

test('making room: other gardens’ rooms go when the shelf has everything; what it has not yet is kept there first', async () => {
  const { S, R, A, U } = haus();
  for (const id of ['g-a', 'g-b', 'g-c', 'g-hier']) {
    const p = garten(id, { 'gbau-v1': id }, U.t);
    await A.schreib(p);
    R.vor(p);
  }
  R.vor(garten('g-nie-gespeichert', { 'gbau-v1': 'x' }, U.t));
  S.setItem('gp-g-b-gbau-v1', 'b, ungesichert');
  U.offen = ['gp-raum:g-c']; // open in another window
  U.t += 1000;
  assert.equal(await R.raeum('g-hier'), 0, 'somebody may just have entered them');
  U.t += 2 * 60e3;
  assert.equal(await R.raeum('g-hier'), 2);
  assert.deepEqual([raum(S, 'g-a'), raum(S, 'g-b')], [{}, {}]);
  assert.equal((await A.lies('g-b')).entwurf.lager['gbau-v1'], 'b, ungesichert');
  for (const id of ['g-c', 'g-hier', 'g-nie-gespeichert']) assert.equal(Object.keys(raum(S, id)).length, 1, id);
  for (const [k, v] of Object.entries(FREMD)) assert.equal(S.m.get(k), v, k);
  // it opens again as it was
  assert.equal(R.vor(await A.lies('g-b')).neu, true);
  assert.equal(raum(S, 'g-b')['gbau-v1'], 'b, ungesichert');
  // a room no garden belongs to: after thirty days
  U.offen = [];
  U.t += 31 * TAG;
  await R.raeum('g-hier');
  assert.deepEqual(raum(S, 'g-nie-gespeichert'), {});
});

test('nothing goes when the shelf itself keeps nothing', async () => {
  const { S, R, A, U } = haus({ art: 'fluechtig' }),
    p = garten('g-a', LAGER, U.t);
  await A.schreib(p);
  R.vor(p);
  U.offen = [];
  U.t += 40 * TAG;
  assert.equal(await R.raeum('g-hier'), 0);
  assert.deepEqual(raum(S, 'g-a'), LAGER);
});

test('a key somebody typed into the program stays in this browser, whatever happens to the plan', async () => {
  const { S, R, A, U } = haus(),
    p = garten('g-a', LAGER, U.t);
  await A.schreib(p);
  R.vor(p);
  S.setItem('gp-g-a-ki-key', 'meiner');
  S.setItem('gp-g-a-modus-garten-v1', 'ein Bild, das von selbst wiederkommt');
  R.vor(garten('g-a', { view: 'neu' }, U.t + 1));
  assert.deepEqual(raum(S, 'g-a'), { view: 'neu', 'ki-key': 'meiner', 'modus-garten-v1': 'ein Bild, das von selbst wiederkommt' }); // prettier-ignore
  U.offen = [];
  U.t += TAG;
  await R.raeum('');
  assert.deepEqual(raum(S, 'g-a'), { 'ki-key': 'meiner' });
});

test('what belongs to the device stays there: a garden planned on a phone does not bring its simple pictures along, and a heartbeat is no change', async () => {
  const { S, R, A, U } = haus(),
    p = garten('g-a', { ...LAGER, tier: 'schnell', 'einfach-v1': '{"v":1}' }, U.t);
  await A.schreib(p);
  S.setItem('gp-g-a-tier', 'hoch');
  R.vor(p);
  assert.deepEqual(raum(S, 'g-a'), { ...LAGER, tier: 'hoch' });
  const stand = R.nach('g-a').stand;
  for (const [k, v] of [['puls', '{"t":1}'], ['sound', '0'], ['tier', 'mittel']]) S.setItem('gp-g-a-' + k, v); // prettier-ignore
  U.t += 5000;
  assert.deepEqual(R.nach('g-a'), { v: 1, stand, lager: LAGER });
  // the room goes, the choice stays – until the garden goes, too
  U.offen = [];
  U.t += TAG;
  await R.raeum('');
  assert.deepEqual(raum(S, 'g-a'), { sound: '0', tier: 'mittel' });
  R.vergiss(['g-a']);
  assert.deepEqual(raum(S, 'g-a'), {});
});

test('a browser that cannot say what is open elsewhere: only rooms nobody has touched for a day go', async () => {
  const { S, R, A, U } = haus({ ohneSchloss: true }),
    p = garten('g-a', LAGER, U.t);
  await A.schreib(p);
  R.vor(p);
  assert.equal(await R.raeum('g-hier'), 0);
  U.t += 2 * TAG;
  assert.equal(await R.raeum('g-hier'), 1);
  assert.deepEqual(raum(S, 'g-a'), {});
});

test('a plan from a stranger: only text under plain names, without markup – also not hidden in it – and without keys', async () => {
  const p = garten('g-x', {
    'gbau-v1': '{"v":2,"name":"\\u003cimg src=x onerror=alert(1)\\u003e \\" onclick=\\"x","n":1.5}',
    view: 'ho<b>ch',
    'gh-token': 'ghp_x',
    '../x y': 'a',
    liste: ['kein Text'],
  }, 5); // prettier-ignore
  const { paket } = await TEILEN.ausDatei(JSON.stringify(p)),
    L = paket.entwurf.lager;
  assert.deepEqual(Object.keys(L).sort(), ['gbau-v1', 'view']);
  assert.deepEqual(JSON.parse(L['gbau-v1']), { v: 2, name: '‹img src=x onerror=alert(1)› ” onclick=”x', n: 1.5 });
  assert.equal(L.view, 'ho‹b›ch');
  // one's own comes back word for word
  const q = (await TEILEN.ausDatei(TEILEN.alsDatei(garten('g-x', { 'gplan-v1': '{"v":2,"items":[{"id":"rose","x":1.25}]}', view: '3' }, 5)).text)).paket; // prettier-ignore
  assert.deepEqual(q.entwurf, { v: 1, stand: 5, lager: { 'gplan-v1': '{"v":2,"items":[{"id":"rose","x":1.25}]}', view: '3' } }); // prettier-ignore
});
