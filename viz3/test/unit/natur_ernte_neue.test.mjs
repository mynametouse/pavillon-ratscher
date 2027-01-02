// The plants the general planner brought (grund/klima/arten_neu.js) and that one can eat: they are harvested like the others, each with a fruit of its own (gplan/gp_ernte_daten.js,
// gp_ernte_form.js, gplan_model.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GPERNTE as E } from '../../src/gplan/gp_ernte.js';
import { GPEFORM as F } from '../../src/gplan/gp_ernte_form.js';
import { GPMODEL as M } from '../../src/gplan/gplan_model.js';
import { GPBLUETE } from '../../src/gplan/gp_bluete.js';
import { ARTENNEU } from '../../src/grund/klima/arten_neu.js';
const J = n => JSON.parse(readFileSync(new URL('../../extra/pflanzen/dist/gartenplaner/' + n, import.meta.url)));
const ALT = J('pflanzen.json'),
  db = M.index({ pflanzen: { ...ALT, arten: [...ALT.arten, ...ARTENNEU.arten] }, regeln: J('regeln.json'), gilden: J('gilden.json') }), // prettier-ignore
  NEU = ARTENNEU.arten.filter(p => p.ernte),
  tag = (m, d, y = 2027) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
const mass = g => {
  const a = [Infinity, Infinity, Infinity],
    b = [-Infinity, -Infinity, -Infinity];
  g.pos.forEach((v, i) => ((a[i % 3] = Math.min(a[i % 3], v)), (b[i % 3] = Math.max(b[i % 3], v))));
  return [a, b];
};

test('every new plant with something to eat has its kind of harvest, and a fruit that is not borrowed', () => {
  assert.ok(NEU.length >= 16, String(NEU.length));
  const alt = new Set(ALT.arten.map(p => E.sorte(p)).filter(Boolean).map(s => E.SORTEN[s].ding)); // prettier-ignore
  for (const p of NEU) {
    const s = E.sorte(p);
    assert.ok(s, p.id);
    const q = E.SORTEN[s];
    assert.ok(F.NAMEN.includes(q.ding), p.id + ' ' + q.ding);
    assert.ok(!alt.has(q.ding), `${p.id}: ${q.ding} is the fruit of another plant`);
    assert.ok(!/[.!?]$/.test(q.reif) && /[.!?]$/.test(q.tipp), p.id);
  }
});

test('they are ripe in the months of the plant data, and give what a garden gives, not a kilo and a half of radishes', () => {
  for (const p of NEU) {
    const f = E.fenster(p);
    assert.deepEqual(f, GPBLUETE.erntetage(p), p.id);
    // (lemons and oranges are picked over the turn of the year)
    const mitte = tag(1, 1) + (Math.round((f[0] + f[1] + (f[0] > f[1] ? 365 : 0)) / 2) % 365) - 1;
    assert.ok(E.stand({ s: E.sorte(p), p, tag: mitte, alter: 12, seed: 'x', m: null }).reif, p.id);
  }
  const kg = id => M.kgFull(db.byId.get(id));
  for (const [id, a, b] of [
    ['radieschen', 0.05, 0.3],
    ['spinat', 0.1, 0.5],
    ['basilikum', 0.1, 0.4],
    ['oregano', 0.05, 0.4],
    ['kohlrabi', 0.2, 0.6],
    ['rote-bete', 0.15, 0.6],
    ['paprika', 0.5, 2],
    ['gurke', 2, 6],
    ['blutpflaume', 0.5, 5],
  ])
    // prettier-ignore
    assert.ok(kg(id) >= a && kg(id) <= b, `${id}: ${kg(id)} kg`);
});

test('sizes as in the kitchen (m)', () => {
  for (const [n, a, b] of [
    ['gurke', 0.24, 0.32],
    ['paprika', 0.09, 0.13],
    ['radieschen', 0.13, 0.24],
    ['kohlrabi', 0.08, 0.2],
    ['rote-bete', 0.09, 0.18],
    ['spinat', 0.12, 0.24],
    ['feige', 0.045, 0.08],
    ['kastanie', 0.04, 0.09],
    ['blutpflaume', 0.022, 0.045],
    ['zitrone', 0.07, 0.11],
    ['orange', 0.065, 0.1],
    ['olive', 0.02, 0.045],
    ['mandel', 0.03, 0.05],
    ['kaktusfeige', 0.06, 0.09],
    ['bund-basilikum', 0.15, 0.3],
    ['bund-oregano', 0.15, 0.32],
  ]) {
    // prettier-ignore
    const [p, q] = mass(F.ding(n, { k: 1 })),
      m = Math.max(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    assert.ok(m > a && m < b, `${n}: ${m.toFixed(3)}`);
  }
});

test('basil and oregano hang up to dry, figs and red plums go into a jar, the vegetables into pot and pan', () => {
  const D = E.DATEN,
    R = id => D.REZEPTE.find(r => r.id === id);
  for (const s of ['basilikum', 'oregano']) assert.ok(D.TROCKNEN[s] > 0, s);
  assert.ok(D.LIEBER_FRISCH.includes('basilikum') && !D.LIEBER_FRISCH.includes('oregano'));
  for (const s of ['feige', 'blutpflaume']) assert.ok(D.MUS[s] && R('marmelade').eins.aus.includes(s), s);
  for (const [id, L] of [
    ['eintopf', ['kohlrabi', 'spinat', 'paprika']],
    ['pfanne', ['paprika', 'spinat', 'oregano']],
    ['sosse', ['basilikum', 'oregano']],
    ['tomatensuppe', ['basilikum']],
  ])
    // prettier-ignore
    for (const s of L) assert.ok(R(id).wahl.aus.includes(s), id + ' ' + s);
});
