// The finder of trees and hedges (viz3/src/grund/baeume/baeume_finde.js) on invented aerial photos whose truth is known, and the invented photos themselves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BAEUME } from '../../src/grund/baeume/baeume_finde.js';
import { HECKEN } from '../../src/grund/baeume/baeume_hecken.js';
import { MUSTER } from '../../src/grund/baeume/baeume_muster.js';
import { RASTER } from '../../src/grund/baeume/baeume_raster.js';

const haeuser = g => [...g.paket.bestand.filter(d => d.typ === 'haus'), ...g.paket.umgebung.haeuser];
const GAERTEN = new Map();
const garten = nr => {
  if (!GAERTEN.has(nr)) {
    const g = MUSTER.garten(nr);
    g.finds = BAEUME.finde(g.bild, { haeuser: haeuser(g), grenze: g.paket.grenze, monat: 6 });
    GAERTEN.set(nr, g);
  }
  return GAERTEN.get(nr);
};
const imBild = (g, d) => {
  const { bild: b } = g,
    x1 = b.x0 + b.data.width * b.mProPx,
    y0 = b.y0 - b.data.height * b.mProPx;
  return d.x > b.x0 && d.x < x1 && d.y > y0 && d.y < b.y0;
};
const zurLinie = (L, x, y) => Math.min(...L.slice(1).map((q, i) => HECKEN.abst(L[i], q, x, y)));
const punkte = (L, n = 20) =>
  L.slice(1).flatMap((q, i) =>
    Array.from({ length: n }, (_, k) => [
      L[i][0] + ((q[0] - L[i][0]) * (k + 0.5)) / n,
      L[i][1] + ((q[1] - L[i][1]) * (k + 0.5)) / n,
    ])
  );

test('the same number gives the same garden, another number another one', () => {
  const a = MUSTER.garten(5),
    b = MUSTER.garten(5),
    c = MUSTER.garten(6);
  assert.deepEqual(a.wahrheit, b.wahrheit);
  assert.deepEqual(a.bild.data.data.subarray(0, 4000), b.bild.data.data.subarray(0, 4000));
  assert.notDeepEqual(a.wahrheit, c.wahrheit);
});

test('garden 1: every tree but the smallest is found, where it stands and as wide as it is', () => {
  const g = garten(1),
    B = g.wahrheit.filter(d => d.typ === 'baum' && imBild(g, d));
  assert.ok(B.length >= 9);
  let gefunden = 0;
  for (const t of B) {
    const f = g.finds.find(d => d.typ !== 'hecke' && Math.hypot(d.x - t.x, d.y - t.y) < 0.3 * t.krone);
    if (!f) continue;
    gefunden++;
    assert.ok(f.krone > 0.7 * t.krone && f.krone < 1.35 * t.krone, `${t.art}: ${f.krone} m found, ${t.krone} m true`);
  }
  assert.ok(gefunden >= B.length - 1, `${gefunden} of ${B.length}`);
});

test('garden 1: the hedges are there, and nothing that says it is sure is wrong', () => {
  const g = garten(1),
    H = g.wahrheit.filter(d => d.typ === 'hecke'),
    F = g.finds.filter(d => d.typ === 'hecke');
  for (const h of H) {
    const P = punkte(h.linie),
      n = P.filter(p => F.some(f => zurLinie(f.linie, ...p) < 1.2)).length;
    assert.ok(n > 0.8 * P.length, `hedge ${JSON.stringify(h.linie)}: ${n} of ${P.length}`);
  }
  for (const f of g.finds.filter(d => d.sicher >= 0.5)) {
    const wahr =
      f.typ === 'hecke'
        ? punkte(f.linie).filter(p => H.some(h => zurLinie(h.linie, ...p) < 1.6)).length > 14
        : g.wahrheit.some(t => t.typ !== 'hecke' && Math.hypot(f.x - t.x, f.y - t.y) < 0.5 * t.krone);
    assert.ok(wahr, 'sure but wrong: ' + JSON.stringify(f));
  }
});

test('eight drawn gardens: seven of ten trees, nineteen of twenty sure ones right', () => {
  let da = 0,
    alle = 0,
    sicher = 0,
    falsch = 0;
  for (let nr = 21; nr < 29; nr++) {
    const g = garten(nr);
    for (const t of g.wahrheit)
      if (t.typ === 'baum' && imBild(g, t)) {
        alle++;
        if (g.finds.some(d => d.typ !== 'hecke' && Math.hypot(d.x - t.x, d.y - t.y) < 0.4 * t.krone)) da++;
      }
    for (const f of g.finds)
      if (f.typ !== 'hecke' && f.sicher >= 0.5) {
        sicher++;
        if (!g.wahrheit.some(t => t.typ !== 'hecke' && Math.hypot(f.x - t.x, f.y - t.y) < 0.55 * t.krone)) falsch++;
      }
  }
  console.log(`# trees found ${da} of ${alle}, sure ${sicher}, of these wrong ${falsch}`);
  assert.ok(da > 0.7 * alle, `${da} of ${alle}`);
  assert.ok(falsch <= 0.05 * sicher, `${falsch} of ${sicher}`);
});

test('no tree stands on a roof, and every find says where it comes from', () => {
  for (const nr of [1, 21, 22, 23]) {
    const g = garten(nr);
    for (const f of g.finds) {
      assert.equal(f.quelle, 'luftbild');
      assert.ok(f.sicher >= 0.05 && f.sicher <= 0.95 && f.hoehe > 0);
      if (f.typ !== 'hecke' && f.sicher >= 0.5)
        assert.ok(!haeuser(g).some(h => BAEUME.GBFORM.drin(h.grundriss, f.x, f.y)), JSON.stringify(f));
    }
  }
});

test('an empty lawn and a grey square give nothing that is sure', () => {
  for (const farbe of [
    [104, 128, 76],
    [128, 128, 126],
  ]) {
    const n = 250,
      data = new Uint8ClampedArray(n * n * 4);
    let s = 7;
    for (let i = 0; i < n * n; i++) {
      s = (s * 48271) % 2147483647;
      const v = ((s % 1000) / 1000 - 0.5) * 9;
      data.set([farbe[0] + v, farbe[1] + v, farbe[2] + v, 255], i * 4);
    }
    const D = BAEUME.finde({ data: { width: n, height: n, data }, x0: -25, y0: 25, mProPx: 0.2 }, {});
    assert.deepEqual(
      D.filter(d => d.sicher >= 0.5),
      []
    );
  }
});

test('the direction of the shadows is read from the photo', () => {
  for (const nr of [1, 2, 3, 4, 6, 7]) {
    const g = MUSTER.garten(nr),
      F = BAEUME.felder(g.bild, { haeuser: haeuser(g) });
    let d = BAEUME.schatten(F, [0, 0]).grad - (g.sonne.az - 180);
    d = Math.abs(((d + 540) % 360) - 180);
    assert.ok(d < 25, `garden ${nr}: ${Math.round(d)}° off`);
  }
});

test('the crown under a click: right after the finds and on a photo nobody has looked at yet', () => {
  const g = garten(1),
    frisch = MUSTER.garten(1);
  for (const b of [g.bild, frisch.bild])
    for (const t of g.wahrheit.filter(d => d.typ === 'baum' && d.krone > 3).slice(0, 4)) {
      const k = BAEUME.krone(b, t.x + 0.4, t.y - 0.3, { typ: 'baum' });
      assert.ok(k, t.art);
      assert.ok(Math.hypot(k.x - t.x, k.y - t.y) < 0.3 * t.krone, `${t.art}: ${JSON.stringify(k)}`);
      assert.ok(k.krone > 0.65 * t.krone && k.krone < 1.4 * t.krone, `${t.art}: ${k.krone} for ${t.krone}`);
    }
  assert.equal(BAEUME.krone(g.bild, 2, -8, { typ: 'baum' }), null, 'on the lawn there is none');
  assert.equal(BAEUME.krone(g.bild, 500, 0, {}), null, 'outside the photo');
});

test('150 × 150 m at 20 cm in two seconds, a crown in ten milliseconds', () => {
  const g = MUSTER.garten(4).bild.data,
    n = 750,
    data = new Uint8ClampedArray(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = ((j % g.height) * g.width + (i % g.width)) * 4;
      for (let q = 0; q < 4; q++) data[(j * n + i) * 4 + q] = g.data[k + q];
    }
  const bild = { data: { width: n, height: n, data }, x0: -75, y0: 75, mProPx: 0.2 },
    zeit = f => {
      const t = performance.now();
      f();
      return performance.now() - t;
    },
    a = Math.min(...[0, 1].map(() => zeit(() => BAEUME.finde(bild, {})))),
    b = Math.min(
      ...Array.from({ length: 9 }, (_, i) => zeit(() => BAEUME.krone(bild, i * 5 - 20, 3, { typ: 'baum' })))
    );
  console.log(`# finde ${Math.round(a)} ms, krone ${b.toFixed(1)} ms`);
  // (a busy machine is up to three times slower)
  assert.ok(a < 6000, `${Math.round(a)} ms`);
  assert.ok(b < 30, `${b} ms`);
});

test('RASTER: means keep a constant, smoothing keeps the sum, halving averages', () => {
  const w = 40,
    h = 30,
    eins = new Float32Array(w * h).fill(3);
  for (const s of [0.3, 0.6, 1, 2.5, 6]) for (const v of RASTER.weich(eins, w, h, s)) assert.ok(Math.abs(v - 3) < 1e-4);
  const p = new Float32Array(w * h);
  p[15 * w + 20] = 1;
  const q = RASTER.weich(p, w, h, 2);
  assert.ok(Math.abs(q.reduce((a, b) => a + b, 0) - 1) < 0.02);
  let v = 0;
  q.forEach((x, i) => (v += x * ((i % w) - 20) ** 2));
  assert.ok(Math.abs(v - 4) < 0.7, 'variance ' + v);
  const k = RASTER.halb(Float32Array.from([1, 2, 3, 4, 5, 6, 7, 8]), 4, 2);
  assert.deepEqual([...k.a], [3.5, 5.5]);
  assert.equal(RASTER.wert(Float32Array.from([0, 1, 2, 3]), 2, 2, 0.5, 0.5), 1.5);
});
