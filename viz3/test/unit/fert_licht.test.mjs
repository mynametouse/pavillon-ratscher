// V53: the lamps of a workshop (fert/fert_licht.js) – every place somebody works at gets its light, as bright as the German rule for workplaces asks (ASR A3.4, wood), none hangs in the
// way, the one outside is beside the gate, never behind the leaf that slides
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const SRC = new URL('../../src/fert/', import.meta.url);
for (const f of fs.readdirSync(SRC)) if (/^fert_st_\w+\.js$/.test(f)) await import(new URL(f, SRC));
const { FABLAUF } = await import(new URL('fert_ablauf.js', SRC)),
  { FBRETT } = await import(new URL('fert_brett.js', SRC)),
  { FVORSCHLAG } = await import(new URL('fert_vorschlag.js', SRC)),
  { FWERKST } = await import(new URL('fert_werkstatt.js', SRC)),
  { FWBAU } = await import(new URL('fert_werkstatt_bau.js', SRC)),
  { FWBILD } = await import(new URL('fert_werkstatt_bild.js', SRC)),
  { FLICHT } = await import(new URL('fert_licht.js', SRC));
const B = FBRETT.ok({ l: 398, b: 250, h: 30, holz: 'raeucher', gravur: 'Ratscher', rille: true, unten: 'schweizer' });
const ALLE = [];
for (const W of FWERKST.LISTE)
  for (const s of FWERKST.STUFEN) {
    if (!FWERKST.geht(W, s.id)) continue;
    const wege = FABLAUF.stufeVon(s.id).wege,
      F = FVORSCHLAG.folge(B, wege, { E: { B, wege } }),
      L = FWERKST.lageVon(W, s.id);
    ALLE.push({ W, st: s.id, F, L, Q: FLICHT.leisten(W, L, F, FWERKST.szenen, FWERKST.torFeld) });
  }

test('every place under a roof is bright enough for what is done there', () => {
  assert.ok(ALLE.length > 20);
  for (const c of ALLE)
    for (const h of FLICHT.hell(c.W, c.L, c.F, FWERKST.szenen, c.Q))
      assert.ok(h.lux > h.soll * 0.99, `${c.W.id} ${c.st} ${h.ort}: ${Math.round(h.lux)} of ${h.soll} lux`);
});
test('they hang over one’s head, apart from each other, in the hall or the garage', () => {
  for (const c of ALLE) {
    const L = c.Q.filter(q => q.art === 'leiste');
    assert.ok(L.length >= 1 && L.length <= 10, `${c.W.id} ${c.st}: ${L.length}`);
    for (const [i, q] of L.entries()) {
      assert.ok(q.z >= 1.95 && q.z <= 2.45, `${c.W.id} ${c.st} ${q.ort}: ${q.z} m`);
      for (const p of L.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 1.35, `${c.W.id} ${c.st}: ${p.ort} and ${q.ort}`);
      const drin = [...c.W.bau.map(b => FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w)), FWERKST.lege([-2, 2, -2, 2], c.W.garage, c.W.garage[2] || 0)];
      assert.ok(drin.some(r => q.x > r[0] && q.x < r[1] && q.y > r[2] && q.y < r[3]), `${c.W.id} ${c.st} ${q.ort} hangs outside`);
    }
  }
});
test('one outside: beside the gate, on the side its leaf does not slide to', () => {
  for (const c of ALLE) {
    const A = c.Q.filter(q => q.art === 'aussen');
    if (c.W.alt) {
      assert.equal(A.length, 0);
      continue;
    }
    assert.equal(A.length, 1, `${c.W.id} ${c.st}`);
    const b = c.W.bau.find(q => q.o.sv === 'tor');
    if (!b || b.w) continue;
    const [p, q] = FWERKST.torFeld(b.o),
      x = A[0].x - b.m[0];
    assert.ok(x > q + 0.1 && x < b.o.w / 2, `${c.W.id}: ${x} beside ${p} … ${q}`);
    assert.ok(A[0].y > b.m[1] + b.o.d / 2, 'on the outer face');
  }
});
test('light falls off with the square of the distance and adds up', () => {
  const eine = [{ art: 'leiste', x: 0, y: 0, z: 2.4, w: 0 }],
    e = (x, y, z) => FLICHT.lux(eine, x, y, z);
  // far under a small lamp: a quarter at twice the height
  assert.ok(Math.abs(e(0, 0, 2.4 - 6) / e(0, 0, 2.4 - 12) - 4) < 0.05);
  assert.ok(e(0, 0, 0.9) > 450 && e(0, 0, 0.9) < 620, `${e(0, 0, 0.9)} lux under one at a metre and a half`);
  assert.ok(e(2, 0, 0.9) < e(1, 0, 0.9) && e(1, 0, 0.9) < e(0, 0, 0.9));
  assert.ok(Math.abs(FLICHT.lux([...eine, ...eine], 1, 1) - 2 * FLICHT.lux(eine, 1, 1)) < 1e-9);
  assert.equal(FLICHT.lux(eine, 0, 0, 2.6), 0);
  assert.equal(FLICHT.watt([...eine, { art: 'aussen' }]), FLICHT.LEISTE.w + FLICHT.AUSSEN.w);
});
test('they come with power and stove, before the furnishing: and the plan names them', () => {
  const it = { typ: 'ding', was: 'Licht', o: { moebel: [{ d: 'ledleiste' }] } };
  assert.equal(FWBAU.stand('halle').teil(it), false);
  assert.equal(FWBAU.stand('strom').teil(it), true);
  assert.equal(FWBAU.stand('strom').teil({ typ: 'ding', was: 'Einrichtung', o: { moebel: [{ d: 'werkzeugwand' }] } }), false);
  for (const c of ALLE) {
    const n = c.Q.filter(q => q.art === 'leiste').length,
      z = FWBILD.liste(c.W, c.st, c.F, [], 'strom', c.Q).find(q => q.name === 'Leuchten'),
      s = FWBILD.svg(c.W, c.st, { F: c.F, wege: [] }, [], { ebene: 'strom', licht: c.Q });
    assert.match(z.text, /Lux, verlangt werden \d+\.$/);
    assert.equal((s.match(/class="wb-leuchte"/g) || []).length, c.Q.length, `${c.W.id} ${c.st}`);
    assert.ok(n === 1 || z.text.includes(` ${n} `), z.text);
  }
});
