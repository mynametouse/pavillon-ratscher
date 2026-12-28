// planer: a garden in a link (src/grund/ablage/teilen_schlank.js, TEILEN.alsLink / .ausLink): short enough to send, true enough to plan in, harmless whoever sends it. In node
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { ABLAGE } from '../../src/grund/ablage/ablage.js';
import { MUSTER } from '../../src/grund/ablage/ablage_muster.js';
import { PACKEN } from '../../src/grund/ablage/teilen_packen.js';
import { SCHLANK } from '../../src/grund/ablage/teilen_schlank.js';
import { TEILEN } from '../../src/grund/ablage/teilen.js';

const bsp = n =>
    GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket,
  BASIS = 'https://example.org/planer/',
  kopf = t => t.slice(t.indexOf('#')),
  hin = p => TEILEN.ausLink(TEILEN.alsLink(p, { basis: BASIS }).link),
  weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  // how far a line is from the points of another one
  neben = (L, M) => Math.max(...L.map(q => Math.min(...M.slice(1).map((b, i) => { const a = M[i], d = weit(a, b) ** 2, t = d ? Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / d)) : 0; return weit(q, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]); })))); // prettier-ignore
const GROSS = MUSTER.garten();

test('a link carries everything behind the #, in letters every program leaves alone', () => {
  const { link, laenge, passt, weggelassen } = TEILEN.alsLink(bsp('eben'), { basis: BASIS });
  assert.match(link, /^https:\/\/example\.org\/planer\/#garten=1\.[A-Za-z0-9_-]+$/);
  assert.deepEqual([laenge, passt, weggelassen], [link.length, true, []]);
});

test('short: the examples in a message, a garden with ninety houses around it and a big plan under 8 000 letters', () => {
  for (const [n, p, most] of [
    ['eben', bsp('eben'), 1750], // (with the gardens of eight neighbours around it, their lawns, fruit trees and shrubs)
    ['hang', bsp('hang'), 3000],
    ['l-form', bsp('l-form'), 1850],
    ['voll', GROSS, 7500],
    ['voll, am Berg', MUSTER.garten({ saat: 4, huegel: 3 }), 8000],
  ]) {
    const r = TEILEN.alsLink(p, { basis: BASIS });
    assert.ok(r.passt && r.laenge <= most, `${n}: ${r.laenge}`);
  }
});

test('what stands on the property is there to the centimetre, the ground to within some centimetres', () => {
  for (const p of [bsp('hang'), bsp('l-form'), GROSS]) {
    const { paket: q, fehler, hinweise } = hin(p);
    assert.deepEqual([fehler, hinweise], [[], []]);
    assert.equal(q.name, p.name);
    assert.ok(Math.abs(q.ort.lat - p.ort.lat) < 1e-6 && Math.abs(q.ort.lon - p.ort.lon) < 1e-6);
    p.grenze.forEach((a, i) => assert.ok(weit(a, q.grenze[i]) < 0.01));
    assert.deepEqual(
      q.bestand.map(d => [d.id, d.typ, d.art, d.dach, d.funktion, d.quelle]),
      p.bestand.map(d => [d.id, d.typ, d.art, d.dach, d.funktion, d.quelle])
    );
    p.bestand.forEach((d, i) => {
      const e = q.bestand[i];
      for (const k of ['grundriss', 'umriss', 'linie'])
        (d[k] || []).forEach((a, j) => assert.ok(weit(a, e[k][j]) < 0.01));
      if ('x' in d) assert.ok(weit([d.x, d.y], [e.x, e.y]) < 0.01);
      for (const k of ['hoehe', 'traufe', 'first', 'krone']) if (k in d) assert.ok(Math.abs(d[k] - e[k]) <= 0.051, k);
    });
    const g = p.gelaende,
      h = q.gelaende;
    assert.deepEqual([h.nx, h.ny, h.x0, h.y0, h.schritt], [g.nx, g.ny, g.x0, g.y0, g.schritt]);
    assert.ok(h.genau <= 8 && g.z.every((v, i) => Math.abs(v - h.z[i]) <= h.genau));
    assert.deepEqual(q.quellen, p.quellen, 'whose data it is goes with it');
    assert.deepEqual(q.boden, p.boden);
  }
});

test('the neighbourhood: every house and tree, their outlines to within some decimetres', () => {
  const p = GROSS,
    { kurz, weg } = SCHLANK.mach(p, 2),
    q = SCHLANK.zurueck(PACKEN.gross(PACKEN.klein(kurz)));
  assert.deepEqual(weg, []);
  const U = p.umgebung,
    V = GRUND.lies(q).paket.umgebung;
  for (const k of ['haeuser', 'baeume', 'wege', 'wasser', 'flaechen', 'linien']) assert.equal(V[k].length, U[k].length, k); // prettier-ignore
  for (const h of U.haeuser) {
    const m = GBFORM.mitte(h.grundriss),
      e = V.haeuser.reduce((a, b) => (weit(GBFORM.mitte(b.grundriss), m) < weit(GBFORM.mitte(a.grundriss), m) ? b : a));
    assert.ok(neben([...h.grundriss, h.grundriss[0]], [...e.grundriss, e.grundriss[0]]) < 0.3);
    assert.ok(Math.abs(e.first - h.first) <= 0.11 && Math.abs(e.traufe - h.traufe) <= 0.11);
    assert.deepEqual([e.dach, e.az, e.funktion], [h.dach, h.az, h.funktion]);
    assert.ok(GRUND.inhalt(e.grundriss) > 0);
  }
  for (const b of U.baeume) assert.ok(V.baeume.some(c => weit(b, c) < 0.15 && Math.abs(b[2] - c[2]) <= 0.26 && Math.abs(b[3] - c[3]) <= 0.26)); // prettier-ignore
});

test('the plan comes back word for word, without what does not belong to the garden', () => {
  const { paket: q } = hin(GROSS),
    L = GROSS.entwurf.lager;
  assert.deepEqual(q.entwurf.lager, Object.fromEntries(ABLAGE.WICHTIG.filter(n => n in L).map(n => [n, L[n]])));
  assert.ok(!('tier' in q.entwurf.lager) && !('sound' in q.entwurf.lager));
  // worn paths are drawn by walking and may be many
  const p = { ...bsp('eben'), entwurf: { v: 1, stand: 5, lager: { 'pfade-v1': JSON.stringify({ v: 1, d: Array.from({ length: 9000 }, (_, i) => 'abcdefgh'[(i * i * 7 + (i >> 3)) % 8]).join('') }), 'gg-geld-v1': '{"v":1,"e":900}' } } }; // prettier-ignore
  const r = TEILEN.alsLink(p, { basis: BASIS });
  assert.ok(r.passt && r.laenge < 1800, r.laenge);
  assert.deepEqual(r.weggelassen, ['Trampelpfade fehlen im Link.']);
  assert.deepEqual(TEILEN.ausLink(r.link).paket.entwurf.lager, { 'gg-geld-v1': '{"v":1,"e":900}' });
});

test('told once it stays the same: whoever passes on a garden he was sent sends the same link', () => {
  for (const p of [bsp('hang'), GROSS, MUSTER.garten({ saat: 9, huegel: 4, dinge: 90 })]) {
    const a = TEILEN.alsLink(p, { basis: BASIS }),
      b = TEILEN.alsLink(TEILEN.ausLink(a.link).paket, { basis: BASIS });
    assert.ok(b.link === a.link, `${p.name}: ${a.laenge}, ${b.laenge}`);
  }
});

test('too much for a link: first what lies far away goes, and it is said; in the end there is the file', () => {
  const viel = MUSTER.garten({ saat: 6, haeuser: 200, dinge: 90, pflanzen: 200 }),
    r = TEILEN.alsLink(viel, { basis: BASIS });
  assert.ok(r.passt && r.laenge <= 8000, r.laenge);
  assert.ok(r.weggelassen.length > 0 && r.weggelassen.every(t => /^[A-ZÄÖÜ].*\.$/.test(t)), r.weggelassen.join('|'));
  const q = TEILEN.ausLink(r.link).paket;
  assert.equal(q.bestand.length, viel.bestand.length);
  assert.deepEqual(q.entwurf.lager['gbau-v1'], viel.entwurf.lager['gbau-v1']);
  const zuviel = TEILEN.alsLink(MUSTER.garten({ saat: 7, dinge: 900, pflanzen: 900 }), { basis: BASIS });
  assert.equal(zuviel.passt, false);
  assert.ok(zuviel.laenge > 8000);
});

test('what mail and messengers do to a link does no harm', () => {
  const { link } = TEILEN.alsLink(bsp('eben'), { basis: BASIS }),
    soll = TEILEN.ausLink(link).paket,
    ohne = p => ({ ...p, id: '' });
  for (const l of [
    kopf(link),
    'Schau mal: ' + link + ' Gruß',
    '<' + link + '>',
    link + '.',
    link + ')',
    link.replace(/(.{70})/g, '$1\r\n'),
    link.replace('#garten=1.', '#garten%3D1.'),
  ])
    assert.deepEqual(ohne(TEILEN.ausLink(l).paket), ohne(soll), JSON.stringify(l.slice(0, 60)));
  assert.match(soll.id, /^g-/);
});

test('cut off or damaged: said in a sentence; no garden in it at all: nothing said', () => {
  const { link } = TEILEN.alsLink(bsp('eben'), { basis: BASIS });
  for (const l of [
    link.slice(0, -1),
    link.slice(0, 200),
    link.slice(0, 90) + 'x' + link.slice(91),
    kopf(link).slice(0, 11),
  ]) {
    const r = TEILEN.ausLink(l);
    assert.equal(r.paket, null);
    assert.match(r.fehler.join(' '), /nicht vollständig/);
  }
  assert.match(TEILEN.ausLink('#garten=7.abc').fehler.join(' '), /neueren Fassung/);
  for (const l of ['', '#', '#anderes', BASIS, '#garten=']) assert.equal(TEILEN.ausLink(l), null, l);
});

test('a link made by somebody who means harm: only words, no keys, no other garden overwritten', () => {
  const p = bsp('eben');
  p.id = 'g-deiner';
  p.name = 'Schön <img src=x onerror=alert(1)>';
  p.bestand[0].art = '\u202e<script>';
  p.quellen = [{ was: 'x', von: 'y', lizenz: 'z', link: 'javascript:alert(1)' }];
  p.entwurf = { v: 1, lager: { 'gbau-v1': '{"v":1,"items":[],"n":"\\" onclick=\\"x"}', 'gh-token': 'x' } };
  const b = PACKEN.klein(p),
    { paket: q } = TEILEN.ausLink('#garten=1.' + PACKEN.buchstaben(b));
  assert.match(q.id, /^g-/);
  assert.notEqual(q.id, 'g-deiner');
  assert.ok(!/[<>\u202e]/.test(JSON.stringify(q)));
  assert.equal(q.quellen[0].link, '');
  assert.deepEqual(q.entwurf.lager, { 'gbau-v1': '{"v":1,"items":[],"n":"” onclick=”x"}' });
  for (const v of [
    null,
    5,
    'x',
    [],
    {},
    { v: 1 },
    { v: 1, umgebung: { baeume: { p: 1, m: 2 } } },
    { v: 1, gelaende: 5, umgebung: 5 },
  ]) {
    const r = TEILEN.ausLink('#garten=1.' + PACKEN.buchstaben(PACKEN.klein(v)));
    assert.equal(r.paket, null);
    assert.ok(r.fehler.length > 0);
  }
});

test('doors somebody has set go along in the link', () => {
  const p = bsp('hang'),
    h = p.bestand.find(d => d.typ === 'haus');
  h.tueren = [{ x: 1.2, y: -3.5, art: 'terrasse' }, { x: 4, y: 2, art: 'haustuer' }]; // prettier-ignore
  const q = hin(p).paket;
  assert.deepEqual(q.bestand.find(d => d.typ === 'haus').tueren.map(t => [t.x, t.y, t.art]), h.tueren.map(t => [t.x, t.y, t.art])); // prettier-ignore
});
