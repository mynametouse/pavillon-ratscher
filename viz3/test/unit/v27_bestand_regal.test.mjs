// v27-menue: the shelf „Heute“ – one card for a tree that stands already, its kinds in parts, the neighbours a group of their own, words that lead there
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GGFAM } from '../../src/gg/gg_familie.js';
import { GGORD } from '../../src/gg/gg_ordnung.js';
import { GBBESTREIN } from '../../src/gbau/gb_bestand_rein.js';

const ARTEN = Object.entries(GBBESTREIN.ARTEN);
const karte = id => ({ art: 'heutebaum', id, name: GBBESTREIN.ARTEN[id].name, gruppe: 'Hier steht ein Baum' });

test('every kind of a tree that stands already belongs to the one card, whatever kinds there will be', () => {
  const f = GGFAM.familie('bestandsbaum');
  assert.ok(f && f.breit && f.alle === 'heutebaum');
  for (const [id] of ARTEN) {
    const e = karte(id);
    assert.equal(GGFAM.von(e), f, id);
    assert.deepEqual(GGFAM.lies(GGFAM.key(e)), { art: 'heutebaum', id });
  }
  // … and a plant of the same name stays a plant
  assert.notEqual(GGFAM.von({ art: 'pflanze', id: 'apple', name: 'Apfel' }), f);
  assert.equal(GGFAM.von({ art: 'heutebaum', id: 'gibts-noch-nicht', name: 'Zirbe' }), f);
});

test('its strip has parts: every kind is in one of them, none is empty, none holds more than one can look through', () => {
  const n = {};
  for (const [id, A] of ARTEN) {
    assert.ok(GGFAM.TEILE[A.gruppe], id + ': ' + A.gruppe);
    n[A.gruppe] = (n[A.gruppe] || 0) + 1;
  }
  assert.deepEqual(Object.keys(GGFAM.TEILE), ['laub', 'nadel', 'obst', 'strauch']);
  for (const t of Object.keys(GGFAM.TEILE)) assert.ok(n[t] > 0 && n[t] <= 24, t + ': ' + n[t]);
  // under a picture of a third of the strip: at most two lines, no word wider than the picture unless the browser can part it
  for (const [id, A] of ARTEN) assert.ok(A.name && A.name.length <= 26, id + ': ' + A.name);
});

test('the shelf „Heute“: trees first, then the buildings, border and fences, small things, the neighbours, what was put right', () => {
  const wo = e => GGORD.platz(Object.assign({ regal: 'bestand', regalName: 'Bestand' }, e)),
    G = Object.values(GGORD.GRUPPE.heute);
  assert.deepEqual(G, ['Bäume von heute', 'Gebäude', 'Grenze und Zäune', 'Kleines von heute', 'Nachbarn', 'Richtiggestellt']);
  assert.equal(wo(karte('birch')).gruppe, 'Bäume von heute');
  assert.equal(wo({ id: 'garage', name: 'Garage' }).gruppe, 'Gebäude');
  assert.equal(wo({ id: 'grenze-luft', art: 'weg', name: 'Grenze verschieben', gruppe: 'Grenze und Zäune' }).gruppe, 'Grenze und Zäune');
  assert.equal(wo({ id: 'h:tisch', name: 'Tisch', gruppe: 'Kleines von heute' }).gruppe, 'Kleines von heute');
  assert.equal(wo({ id: 'h:nb-werk', name: 'Huberts Werkstatt', gruppe: 'Nachbarn' }).gruppe, 'Nachbarn');
  assert.equal(wo({ id: 'r:1', art: 'richtig', name: 'Birke', gruppe: 'Richtiggestellt' }).gruppe, 'Richtiggestellt');
  // the name of before still opens the right one (stored places, links in texts)
  assert.equal(GGORD.gruppe('heute', 'Hier steht ein Baum'), 'Bäume von heute');
});

test('the search: asked for in so many words the card itself comes first; a tool is meant by a word that begins or ends one of its own', () => {
  const L = [
      { name: 'Apfel ‚Topaz‘', such: 'baum obst', text: 'zum Setzen im Herbst' },
      { name: 'Baum, der schon da steht', such: 'laubbaum birke', frage: ['baum setz', 'bestand'] },
      { name: 'Huberts Werkstatt', frage: ['nachbar', 'nebenan'] },
      { name: 'Nachbarschaftsbank' },
    ],
    f = q => GGORD.finde(q, L).treffer.map(i => L[i].name);
  assert.equal(f('Baum setzen')[0], 'Baum, der schon da steht');
  assert.equal(f('Bestandsbaum')[0], 'Baum, der schon da steht');
  assert.equal(GGORD.finde('Baum setzen', L).genau, true);
  assert.equal(f('Nachbarn')[0], 'Huberts Werkstatt');
  assert.equal(f('Hubert')[0], 'Huberts Werkstatt');
  // (half a word is not yet a question)
  assert.equal(GGORD.finde('Bau', L).genau, undefined);
  const T = Object.entries(GGORD.REITER)
      .concat(Object.entries(GGORD.WERKZEUG))
      .map(([id, w]) => ({ id, name: w.name, such: w.such, text: w.satz })),
    t = q => GGORD.finde(q, T, { werk: true }).treffer.map(i => T[i].name);
  // (oak is a wood of the workshop as well, but no word inside „Vergleichen“)
  assert.ok(!t('Eiche').some(n => /vergleich/i.test(n)));
  assert.ok(t('Luftbild').length >= 1 && t('Messen').length >= 1);
});
