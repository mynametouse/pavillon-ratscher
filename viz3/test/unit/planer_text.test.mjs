// src/grund/grund_text.js (pure): the planner speaks German; the German sentence is the key, so English can come later without touching the places that speak
import test from 'node:test';
import assert from 'node:assert/strict';
import { T } from '../../src/grund/grund_text.js';

test('German as it is written, with values put in the way Germans write them', () => {
  assert.equal(T('Ort suchen'), 'Ort suchen');
  assert.equal(T('{n} Bäume gefunden', { n: 3 }), '3 Bäume gefunden');
  assert.equal(T('Fläche {f} m²', { f: 1234.5 }), 'Fläche 1.234,5 m²');
  assert.equal(T('{a} und {a}', { a: 'x' }), 'x und x');
  assert.equal(T('{fehlt} bleibt', {}), '{fehlt} bleibt');
});
test('another language: what has a translation is translated, the rest stays German', () => {
  T.woerter('en', { 'Ort suchen': 'Find a place', 'Fläche {f} m²': 'Area {f} m²' });
  T.sprache = 'en';
  assert.equal(T('Ort suchen'), 'Find a place');
  assert.equal(T('Fläche {f} m²', { f: 1234.5 }), 'Area 1,234.5 m²');
  assert.equal(T('Noch nicht übersetzt'), 'Noch nicht übersetzt');
  assert.deepEqual([...T.offen], ['Noch nicht übersetzt']);
  T.sprache = 'de';
  assert.equal(T('Ort suchen'), 'Ort suchen');
});
