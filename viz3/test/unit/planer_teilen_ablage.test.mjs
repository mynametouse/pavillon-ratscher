// planer: „Meine Gärten“ as they are kept in the browser (src/grund/ablage/ablage.js): the list, the last five states of each, the bin, a full or absent store.
// Pure, in node: the store in memory that a private window gets, too. The browser's own database: viz3/test/planer_teilen.py
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';

const bsp = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  garten = (o = {}) => ({ ...bsp('eben'), id: 'g-eins', ...o }),
  MIN = 60e3,
  STD = 60 * MIN,
  TAG = 24 * STD;
// a shelf with a clock one can turn, and a store that can be full or shut
function regal({ lager = ABLAGE.imSpeicher(), t = Date.UTC(2026, 11, 27, 18) } = {}) {
  const U = { t, platz: Infinity };
  const eng = {
    ...lager,
    art: 'browser',
    tue: fn =>
      lager.tue(async T => {
        const raus = await fn(T);
        let n = 0;
        for (const s of ['karten', 'pakete', 'staende']) n += JSON.stringify(await T.alle(s)).length;
        if (n > U.platz) throw Object.assign(new Error('voll'), { name: 'QuotaExceededError' });
        return raus;
      }),
  };
  return { U, lager: eng, A: ABLAGE.mach({ lager: eng, jetzt: () => U.t }) };
}

test('a garden is kept and comes back as it was; the list says what it is', async () => {
  const { A } = regal(),
    p = garten(),
    r = await A.schreib(p);
  assert.deepEqual([r.ok, r.id, r.grund, r.text], [true, 'g-eins', '', '']);
  assert.deepEqual(await A.lies('g-eins'), p);
  const L = await A.liste();
  assert.equal(L.length, 1);
  assert.deepEqual(
    [L[0].id, L[0].name, L[0].flaeche, L[0].umfang, L[0].angelegt === L[0].geaendert],
    ['g-eins', 'Garten auf ebenem Land', 974, 129, true]
  );
  assert.match(L[0].bild, /^<svg /);
  assert.equal(await A.lies('gibt-es-nicht'), null);
});

test('what one gets is a copy: planning on in it changes nothing on the shelf until it is written', async () => {
  const { A } = regal(),
    p = garten();
  await A.schreib(p);
  p.name = 'danach';
  (await A.lies('g-eins')).bestand.length = 0;
  const q = await A.lies('g-eins');
  assert.deepEqual([q.name, q.bestand.length > 5], ['Garten auf ebenem Land', true]);
});

test('written again it stays one garden, the newest on top; without a change nothing is new', async () => {
  const { A, U } = regal();
  await A.schreib(garten());
  U.t += MIN;
  await A.schreib(garten({ id: 'g-zwei', name: 'Zwei' }));
  U.t += MIN;
  await A.schreib(garten({ name: 'Eins, neu' }));
  let L = await A.liste();
  assert.deepEqual(
    L.map(k => [k.id, k.name, k.geaendert - k.angelegt]),
    [
      ['g-eins', 'Eins, neu', 2 * MIN],
      ['g-zwei', 'Zwei', 0],
    ]
  );
  U.t += MIN;
  await A.schreib(garten({ id: 'g-zwei', name: 'Zwei' })); // the same once more
  L = await A.liste();
  assert.deepEqual([L[0].id, L[1].geaendert - L[1].angelegt], ['g-eins', 0]);
});

test('a garden without a name of its own gets one and keeps it, also when the planner sends a new object every time', async () => {
  const { A } = regal(),
    a = garten({ id: 'garten' }),
    b = { ...garten({ id: 'beispiel-hang' }), ort: { ...garten().ort, lat: 51 } };
  const r = await A.schreib(a);
  assert.match(r.id, /^g-/);
  assert.equal(a.id, r.id, 'the packet carries its new name on');
  const r2 = await A.schreib(b);
  assert.notEqual(r2.id, r.id);
  assert.equal((await A.schreib(garten({ id: 'garten', name: 'weiter geplant' }))).id, r.id);
  assert.deepEqual((await A.liste()).map(k => k.name).sort(), ['Garten auf ebenem Land', 'weiter geplant']);
  assert.notEqual(ABLAGE.neueId(), ABLAGE.neueId());
});

test('does one have this very garden already – whatever it is called by the shelf', async () => {
  const { A } = regal();
  await A.schreib(garten());
  assert.equal(await A.habe(garten({ id: 'g-von-woanders' })), 'g-eins');
  assert.equal(await A.habe(garten({ id: 'g-von-woanders', name: 'anders' })), null);
  await A.weg('g-eins');
  assert.equal(await A.habe(garten()), null);
});

test('what is no garden is not kept, and it is said why', async () => {
  const { A } = regal(),
    r = await A.schreib({ v: 1, name: 'x' });
  assert.deepEqual([r.ok, r.grund], [false, 'paket']);
  assert.match(r.text, /Ort|Grenze/);
  assert.equal((await A.liste()).length, 0);
});

test('states: one before each stretch of planning, five at most, and they reach back over the days', async () => {
  const { A, U } = regal();
  let n = 0;
  const plane = async () => {
    n++;
    await A.schreib(garten({ name: 'Stand ' + n }));
  };
  await plane();
  assert.deepEqual(await A.staende('g-eins'), []);
  // a minute of planning is no new state
  for (let i = 0; i < 5; i++) {
    U.t += 5e3;
    await plane();
  }
  assert.equal((await A.staende('g-eins')).length, 0);
  // three evenings of two hours each, a change every minute
  for (let tag = 0; tag < 3; tag++) {
    for (let i = 0; i < 120; i++) {
      U.t += MIN;
      await plane();
    }
    U.t += TAG - 2 * STD;
  }
  await plane();
  const S = await A.staende('g-eins');
  assert.equal(S.length, 5);
  assert.ok(
    S.every((s, i) => !i || s.t < S[i - 1].t),
    'the youngest first'
  );
  const vor = S.map(s => (U.t - s.t) / STD);
  assert.ok(vor[0] <= 23 && vor[4] >= 40, 'from the last evening back to the first: ' + vor.map(v => v.toFixed(1)));
  assert.equal(new Set(S.map(s => Math.floor(s.t / TAG))).size >= 2, true);
  assert.match(S[0].name, /^Stand \d+$/);
  assert.match(S[0].bild, /^<svg /);
  assert.equal((await A.liste())[0].staende, 5);
});

test('before a change of the property itself the state of before is kept, however young it is; not when nothing changed', async () => {
  const { A, U } = regal();
  await A.schreib(garten({ name: 'eins' }));
  U.t += 5e3;
  await A.schreib(garten({ name: 'zwei' }), { merken: true });
  assert.deepEqual(
    (await A.staende('g-eins')).map(s => s.name),
    ['eins']
  );
  U.t += 5e3;
  await A.schreib(garten({ name: 'zwei' }), { merken: true });
  assert.equal((await A.staende('g-eins')).length, 1);
  assert.equal((await A.liste())[0].erfunden, true, 'one of the examples: the card knows it');
});

test('an earlier state comes back, and what was there is kept instead of it', async () => {
  const { A, U } = regal();
  await A.schreib(garten({ name: 'gestern' }));
  U.t += TAG;
  await A.schreib(garten({ name: 'heute' }));
  const [s] = await A.staende('g-eins');
  assert.equal(s.name, 'gestern');
  U.t += MIN;
  const r = await A.stand('g-eins', s.t);
  assert.deepEqual([r.ok, r.paket.name, (await A.lies('g-eins')).name], [true, 'gestern', 'gestern']);
  assert.deepEqual(
    (await A.staende('g-eins')).map(q => q.name),
    ['heute']
  );
  assert.equal((await A.stand('g-eins', 12345)).ok, false);
});

test('another window has planned on in the same garden: its version is not lost when this one writes', async () => {
  const { A, U, lager } = regal(),
    B = ABLAGE.mach({ lager, jetzt: () => U.t });
  await A.schreib(garten({ name: 'Anfang' }));
  await B.lies('g-eins');
  U.t += MIN;
  await B.schreib(garten({ name: 'im anderen Fenster' }));
  U.t += MIN;
  await A.schreib(garten({ name: 'in diesem Fenster' }));
  assert.equal((await A.lies('g-eins')).name, 'in diesem Fenster');
  assert.deepEqual(
    (await A.staende('g-eins')).map(q => q.name),
    ['im anderen Fenster']
  );
});

test('thrown away, taken back; after thirty days it is gone for good', async () => {
  const { A, U, lager } = regal();
  await A.schreib(garten());
  assert.equal((await A.weg('g-eins')).ok, true);
  assert.deepEqual([(await A.liste()).length, await A.lies('g-eins')], [0, null]);
  assert.deepEqual(
    (await A.geloescht()).map(k => [k.id, k.weg]),
    [['g-eins', U.t]]
  );
  await A.hole('g-eins');
  assert.deepEqual([(await A.liste()).length, (await A.geloescht()).length], [1, 0]);
  assert.equal((await A.lies('g-eins')).name, 'Garten auf ebenem Land');
  await A.weg('g-eins');
  U.t += 29 * TAG;
  assert.equal((await ABLAGE.mach({ lager, jetzt: () => U.t }).geloescht()).length, 1);
  U.t += 2 * TAG;
  const B = ABLAGE.mach({ lager, jetzt: () => U.t });
  assert.equal((await B.geloescht()).length, 0);
  assert.deepEqual([(await lager.alle('pakete')).length, (await lager.alle('staende')).length], [0, 0]);
});

test('off this device for good (signing out at a strange computer): no photo, no plan, no far land of it stays either', async () => {
  const { A } = regal(),
    alt = Object.getOwnPropertyDescriptor(globalThis, 'caches'),
    KISTEN = new Set(['gp-dienste', 'gp-plaene', 'gp-vorrat', 'gp-ideen-v1', 'pav-stimmen']),
    FERN = [],
    { FERNELAGER } = await import('../../src/grund/ferne/ferne_lager.js'),
    { weg } = FERNELAGER;
  await A.schreib(garten());
  await A.schreib({ ...garten(), id: 'g-zwei' });
  Object.defineProperty(globalThis, 'caches', { value: { delete: async n => KISTEN.delete(n) }, configurable: true });
  FERNELAGER.weg = async ids => void FERN.push(...ids);
  try {
    assert.equal((await A.vergiss(['g-eins'])).ok, true);
  } finally {
    FERNELAGER.weg = weg;
    if (alt) Object.defineProperty(globalThis, 'caches', alt);
    else delete globalThis.caches;
  }
  assert.deepEqual([(await A.liste()).map(k => k.id), (await A.geloescht()).length], [['g-zwei'], 0]);
  // (what belongs to no garden, and what belongs to the other planner, is left alone)
  assert.deepEqual([...KISTEN], ['gp-ideen-v1', 'pav-stimmen']);
  assert.deepEqual(FERN, ['g-eins']);
  // no store for any of this: the garden goes all the same
  assert.equal((await A.vergiss(['g-zwei'])).ok, true);
  assert.equal((await A.liste()).length, 0);
});

test('a new name, a copy', async () => {
  const { A, U } = regal();
  await A.schreib(garten());
  U.t += MIN;
  assert.equal((await A.nenne('g-eins', '  Omas Garten ')).ok, true);
  assert.equal((await A.lies('g-eins')).name, 'Omas Garten');
  await A.nenne('g-eins', '   ');
  assert.equal((await A.lies('g-eins')).name, 'Omas Garten', 'an empty name changes nothing');
  U.t += MIN;
  const k = await A.kopiere('g-eins'),
    k2 = await A.kopiere('g-eins');
  assert.deepEqual(
    [(await A.lies(k.id)).name, (await A.lies(k2.id)).name],
    ['Omas Garten (Kopie)', 'Omas Garten (Kopie 2)']
  );
  assert.equal((await A.kopiere(k.id)).ok, true);
  assert.equal((await A.liste()).filter(q => q.name === 'Omas Garten (Kopie 3)').length, 1);
  assert.equal((await A.kopiere('weg')).ok, false);
});

test('the store is full: the bin and old states go first, then it is said – and nothing is lost for this visit', async () => {
  const { A, U, lager } = regal(),
    gross = () => JSON.stringify([...U.alles]).length;
  await A.schreib(garten({ id: 'g-alt', name: 'Alt' }));
  await A.weg('g-alt');
  await A.schreib(garten({ name: 'Eins' }));
  U.alles = [await lager.alle('karten'), await lager.alle('pakete'), await lager.alle('staende')];
  U.platz = gross() + 2000; // room for no further garden – unless the bin is emptied
  U.t += MIN;
  assert.equal((await A.schreib(garten({ id: 'g-zwei', name: 'Zwei' }))).ok, true);
  assert.equal((await A.geloescht()).length, 0);
  // now it is full for good
  const r = await A.schreib(garten({ id: 'g-drei', name: 'Drei' }));
  assert.deepEqual([r.ok, r.grund], [false, 'voll']);
  assert.match(r.text, /voll/);
  assert.match(r.text, /Datei/);
  assert.equal((await lager.alle('karten')).length, 2, 'all of it or nothing');
  assert.equal((await A.lies('g-drei')).name, 'Drei');
  assert.deepEqual((await A.liste()).map(k => [k.name, !!k.nurHier]).sort(), [
    ['Drei', true],
    ['Eins', false],
    ['Zwei', false],
  ]);
  assert.match((await A.zustand()).text, /voll/);
  // room again: it is written with the next chance
  U.platz = Infinity;
  assert.equal((await A.nachholen()).ok, true);
  assert.equal((await lager.alle('karten')).length, 3);
  assert.equal((await A.zustand()).text, '');
});

test('a browser that keeps nothing: everything works for this visit, and it is said', async () => {
  const zu = { art: 'browser', bereit: async () => Promise.reject(new Error('gesperrt')) },
    A = ABLAGE.mach({ lager: zu });
  assert.equal((await A.schreib(garten())).ok, true);
  assert.equal((await A.lies('g-eins')).name, 'Garten auf ebenem Land');
  const z = await A.zustand();
  assert.equal(z.art, 'fluechtig');
  assert.match(z.text, /privat/i);
  assert.match(z.text, /Datei/);
});

test('whoever shows the list hears of every change', async () => {
  const { A } = regal();
  let n = 0;
  const aus = A.hoer(() => n++);
  await A.schreib(garten());
  await A.nenne('g-eins', 'Neu');
  await A.weg('g-eins');
  assert.equal(n, 3);
  aus();
  await A.hole('g-eins');
  assert.equal(n, 3);
});

test('many changes in one go: only the last one is worked off, all of them hear that it is kept', async () => {
  const { A, lager } = regal();
  let mal = 0;
  const alt = lager.tue;
  lager.tue = fn => (mal++, alt(fn));
  const L = await Promise.all(Array.from({ length: 30 }, (_, i) => A.schreib(garten({ name: 'Zug ' + i }))));
  assert.ok(L.every(r => r.ok));
  assert.equal((await A.lies('g-eins')).name, 'Zug 29');
  assert.ok(mal <= 3, mal + ' mal geschrieben');
});

test('a garden that came by a link and was planned in since: one has it, but not as it came', async () => {
  const { A, U } = regal(),
    kam = garten({ id: 'g-kam' });
  await A.schreib({ ...kam });
  U.t += STD;
  await A.schreib({ ...kam, name: 'Jetzt meiner' });
  await A.schreib({ ...kam, name: 'Noch einmal' });
  assert.equal(await A.habe({ ...kam, id: 'g-neu' }), 'g-kam');
  assert.equal(await A.habe({ ...kam, id: 'g-neu' }, true), null);
  assert.equal(await A.habe({ ...kam, id: 'g-neu', name: 'Noch einmal' }, true), 'g-kam');
  const { id } = await A.kopiere('g-kam');
  assert.equal(await A.habe({ ...kam }), 'g-kam', 'not the copy ' + id);
});

test('one’s own garden is known again by what a link tells of it, a little simpler than it is', async () => {
  const { A, U } = regal(),
    p = garten({ id: 'g-mein' }),
    q = { ...garten({ id: 'g-neu' }), grenze: p.grenze.map(e => e.map(Math.round)) };
  await A.schreib({ ...p });
  assert.equal(await A.habe(q), null);
  await A.merke(p, q);
  assert.deepEqual([await A.habe(q), await A.habe(q, true)], ['g-mein', 'g-mein']);
  U.t += STD;
  await A.schreib({ ...p, name: 'Weiter geplant' });
  assert.deepEqual([await A.habe(q), await A.habe(q, true)], ['g-mein', null]);
  // (shared from the 3D page before the last change was on the shelf)
  const neu = { ...p, name: 'Noch weiter' };
  await A.merke(neu, { ...q, name: 'Noch weiter' });
  await A.schreib(neu);
  assert.equal(await A.habe({ ...q, name: 'Noch weiter' }, true), 'g-mein');
  await A.merke(garten({ id: 'g-gibt-es-nicht' }), q);
  assert.ok(Object.keys((await A.liste())[0]).every(k => !/^(von|zeichen|alles|gemerkt)$/.test(k)));
});

test('gardens kept by the first version of the shelf stay what they are', async () => {
  const { A, U, lager } = regal();
  await A.schreib(garten());
  await lager.tue(async t => {
    const { von: _, ...k } = await t.lies('karten', 'g-eins');
    t.setz('karten', k);
  });
  U.t += STD;
  assert.equal((await A.schreib(garten({ name: 'Weiter' }))).ok, true);
  assert.equal(await A.habe(garten({ id: 'g-x', name: 'Weiter' })), 'g-eins');
  await A.merke(garten({ name: 'Weiter' }), garten({ name: 'Einfacher' }));
  assert.equal(await A.habe(garten({ name: 'Einfacher' })), 'g-eins');
});

test('what is planned comes onto the card even when it arrives later than the plan; the garden is no other one because of it', async () => {
  const { A, U } = regal(),
    p = garten(),
    mit = riss => ({ ...p, entwurf: { v: 1, stand: U.t, lager: { 'gbau-v1': '{"v":1,"items":[]}', ...(riss ? { 'riss-v1': riss } : {}) } } }); // prettier-ignore
  await A.schreib(mit(''));
  const vorher = (await A.liste())[0];
  assert.ok(!vorher.bild.includes('neu-beet'));
  U.t += 60000;
  await A.schreib(mit('{"v":1,"L":[["beet",0,0,6,0,6,4,0,4]]}'));
  const nachher = (await A.liste())[0];
  assert.match(nachher.bild, /data-t="neu-beet"/);
  assert.deepEqual([nachher.geaendert, nachher.staende], [vorher.geaendert, vorher.staende]);
});

test('sound, windows and hints are kept, but the garden is no other one because of them', async () => {
  const { A, U } = regal(),
    e = lager => ({ v: 1, stand: U.t, lager }),
    p = garten({ entwurf: e({ 'gbau-v1': 'a', sound: '1' }) });
  await A.schreib(p);
  const [vorher] = await A.liste();
  U.t += STD;
  assert.equal((await A.schreib({ ...p, entwurf: e({ sound: '0', 'gbau-v1': 'a' }) })).ok, true);
  assert.deepEqual(await A.liste(), [vorher]);
  assert.equal((await A.lies('g-eins')).entwurf.lager.sound, '0');
  assert.equal(await A.habe({ ...p, id: 'g-x', entwurf: { v: 1, stand: 5, lager: { 'gbau-v1': 'a' } } }), 'g-eins');
  await A.schreib({ ...p, entwurf: e({ sound: '0', 'gbau-v1': 'b' }) });
  const [k] = await A.liste();
  assert.deepEqual([k.geaendert, k.staende], [U.t, 1]);
});
