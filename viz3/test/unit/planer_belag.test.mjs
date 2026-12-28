// The ways, yards and terraces of today as what they are (src/grund/welt/belag_rein.js) on the triangles of the ground (BAUGITTER.fremd, src/grund/bau/bau_boden_gitter.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRUND } from '../../src/grund/grund_schema.js';
import { GELAENDEREIN } from '../../src/grund/welt/gelaende_rein.js';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { BAUGITTER } from '../../src/grund/bau/bau_boden_gitter.js';
import { BELAGREIN as B } from '../../src/grund/welt/belag_rein.js';
const lade = n => GRUND.lies(fs.readFileSync(new URL(`../../planer/beispiele/${n}.json`, import.meta.url), 'utf8')).paket, // prettier-ignore
  boden = (p, schritt = 1.5) => GELAENDEREIN.netz(GRUND.hoehe(p), 240, schritt),
  baue = (p, L = B.dinge(p), N = boden(p)) => B.netz(p, L, { gitter: BAUGITTER.fremd(N), hoehe: N.hoehe, BODEN: BAUBODEN }), // prettier-ignore
  // the triangles of a net: corners as [x east, y north, height], their kind
  dreiecke = N => Array.from({ length: N.index.length / 3 }, (_, t) => ({ P: [0, 1, 2].map(i => { const k = 3 * N.index[3 * t + i]; return [N.position[k], -N.position[k + 2], N.position[k + 1]]; }), art: N.aBe[4 * N.index[3 * t] + 2] })), // prettier-ignore
  flaeche = ([a, b, c]) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;

test('what is laid: ways, yards, terraces, beds; of the neighbours only where no aerial photo lies on the land', () => {
  const p = lade('eben'),
    L = B.dinge(p),
    eigen = L.filter(q => !q.fern);
  assert.equal(eigen.length, p.bestand.filter(d => d.typ === 'weg' || d.typ === 'flaeche').length);
  assert.ok(L.length > eigen.length + 20, 'the neighbours');
  assert.ok(L.every(q => [...p.bestand, ...p.umgebung.wege, ...p.umgebung.flaechen].includes(q.von)));
  const echt = { ...p, quellen: [{ was: 'Luftbild', von: 'ein Land' }] };
  assert.deepEqual(B.dinge(echt).map(q => q.fern), eigen.map(() => false)); // prettier-ignore
  const gruen = { ...p, bestand: [{ typ: 'flaeche', art: 'wiese', umriss: [[0, 0], [4, 0], [4, 4]] }, { typ: 'flaeche', art: 'terrasse', umriss: [[0, 0], [4, 0], [4, 4]] }], umgebung: {} }; // prettier-ignore
  assert.deepEqual(
    B.dinge(gruen).map(q => q.d.belag),
    ['platten']
  );
});

test('everything lies on the ground that is drawn: above it, by centimetres, and never through it', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = lade(n),
      N = boden(p),
      D = dreiecke(baue(p, undefined, N));
    let hoch = 0;
    for (const { P, art } of D) {
      if (B.ARTEN[art] === 'bord') continue; // (kerbs have sides)
      assert.ok(flaeche(P) > -1e-6, `${n}: looks up`);
      for (const [u, v] of [
        [1 / 3, 1 / 3],
        [0.02, 0.49],
        [0.49, 0.49],
        [0.49, 0.02],
      ]) {
        // prettier-ignore
        const q = [0, 1, 2].map(i => P[0][i] * (1 - u - v) + P[1][i] * u + P[2][i] * v),
          ab = q[2] - N.hoehe(q[0], q[1]);
        assert.ok(ab > 0.01 && ab < 0.07, `${n}: ${ab.toFixed(4)} m above the ground at ${q.map(z => z.toFixed(2))}`);
        hoch = Math.max(hoch, ab);
      }
    }
    assert.ok(hoch > 0.02);
  }
});

test('a terrace is as large as in the packet, on level cells of any size and on finer ones', () => {
  const p = lade('eben'),
    d = p.bestand.find(q => q.art === 'terrasse'),
    soll = BAUGITTER.flaeche(d.umriss),
    L = B.dinge(p).filter(q => q.von === d);
  for (const [schritt, teile] of [
    [30, 1],
    [1.5, 1],
    [1.5, 5],
  ]) {
    // prettier-ignore
    const N = boden(p, schritt),
      R = B.netz(p, L, { gitter: BAUGITTER.fremd(N, () => teile), hoehe: N.hoehe, BODEN: BAUBODEN }),
      ist = dreiecke(R).filter(q => B.ARTEN[q.art] === 'platten').reduce((s, q) => s + flaeche(q.P), 0); // prettier-ignore
    assert.ok(Math.abs(ist - Math.abs(soll)) < 0.01, `${schritt}/${teile}: ${ist} of ${soll}`);
  }
});

test('cheap: one net, few triangles, quickly made; laid again only where the ground changed', () => {
  for (const n of ['eben', 'hang', 'l-form']) {
    const p = lade(n),
      t0 = performance.now(),
      N = baue(p),
      ms = performance.now() - t0;
    assert.ok(N.index.length / 3 < 45000, `${n}: ${N.index.length / 3} triangles`);
    assert.ok(ms < 1500, `${n}: ${ms} ms`);
    for (const k of ['position', 'normal', 'aBe', 'aBeT']) assert.ok(N[k].every(Number.isFinite), `${n}: ${k}`);
  }
  const q = { d: { linie: [[0, 0], [10, 0]], breite: 2 } }; // prettier-ignore
  assert.equal(B.trifft(q, [[4, 5, 1, 9]]), true);
  assert.equal(B.trifft(q, [[4, 5, 3, 9], [20, 30, -1, 1]]), false); // prettier-ignore
});

test('nothing to lay: no net', () => {
  assert.equal(baue(lade('eben'), []), null);
});
