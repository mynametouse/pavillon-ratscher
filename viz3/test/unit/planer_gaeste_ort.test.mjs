// how the guests get to a property a map knows: street, side, parking, gate, through the house, over a bank (gbau/gb_gaeste_ort.js, grund/welt/gaeste_rein.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GBGANETZ as NZ } from '../../src/gbau/gb_gaeste_netz.js';
import { GBGAORT as ORT } from '../../src/gbau/gb_gaeste_ort.js';
import { GBGAANREISE as AN } from '../../src/gbau/gb_gaeste_anreise.js';
import { befunde, lade, paket, schau, welt } from './planer_gaeste_hilfe.mjs';
const neu = (name, f) => {
  const p = JSON.parse(JSON.stringify(paket(name)));
  f(p);
  return p;
};
test('they park at the right-hand edge, in Britain and Australia at the left one; a lorry still gets past', () => {
  const o = land => {
    const { W } = welt(neu('eben', p => (p.ort.land = land)));
    assert.ok(W.strasse.plaetze.length >= 3, land);
    assert.ok(W.strasse.neben >= 3.05, land); // (§ 12 StVO, a lorry of 2.55 m and half a metre)
    assert.equal(W.strasse.links, W.links);
    return W.strasse.plaetze.map(q => Math.sign(q.o));
  };
  assert.ok(o('DE').every(v => v === 1));
  for (const land of ['GB', 'AU', 'JP', 'CY'])
    assert.ok(
      o(land).every(v => v === -1),
      land
    );
});
test('no car before a neighbour’s drive, none on the pavement of the house', () => {
  for (const name of ['eben', 'l-form', 'hof', 3, 7, 12]) {
    const { W, p } = welt(name),
      St = W.strasse;
    if (!St || !St.plaetze.length) continue;
    const L = AN.linie(St.L);
    for (const q of St.plaetze) {
      const P = AN.kasten(L, q);
      for (const w of p.umgebung.wege.concat(p.bestand.filter(d => d.typ === 'weg')))
        if ((w.breite || 9) < 3.5 && w.linie)
          for (const e of [w.linie[0], w.linie[w.linie.length - 1]])
            assert.ok(!NZ.inP(P, e[0], e[1]), `${name}: vor ${e}`);
    }
  }
});
test('the way in: from the street to the gate, and to where one meets', () => {
  for (const name of ['eben', 'hang', 'l-form', 'reihe', 'hof', 'teich', 5, 9, 21]) {
    const { W } = welt(name),
      N = NZ.netz(W, ORT.verbinde),
      c = N.zelle(...W.treff);
    // (a table may stand on the terrace: a step beside it will do)
    assert.ok(N.gut[c] || NZ.nahe(N, W.treff[0], W.treff[1], 2), `${name}: zur Terrasse`);
  }
});
test('behind a row house one gets only through its hall, and the party says so', () => {
  const { W } = welt('reihe'),
    L = lade(W, 'geburtstag', 8);
  assert.deepEqual(
    L.N.durch.map(q => q.art),
    ['flur']
  );
  assert.deepEqual(schau(L), []);
  assert.ok(befunde(L).some(q => q.titel === 'Nur durchs Haus in den Garten'));
});
test('a bank across the garden: one crossing, near the terrace, and „Stufen anlegen“ knows where', () => {
  const { W } = welt(
      neu('eben', p => (p.bestand = p.bestand.filter(d => d.typ !== 'weg'))),
      {
        hoehe: (x, y) => -1.8 * Math.min(1, Math.max(0, (-6.8 - y) / 2.4)),
      }
    ),
    L = lade(W, 'grill', 8),
    q = L.N.durch.find(e => e.art === 'hang');
  assert.equal(L.N.durch.length, 1);
  assert.ok(Math.abs(q.x - W.treff[0]) < 5, `bei ${q.x.toFixed(1)}`);
  assert.deepEqual(schau(L), []);
  const b = befunde(L).find(e => e.titel === 'Hier fehlen Stufen');
  assert.equal(b.abhilfe.art, 'stufen');
  const [c, d] = b.abhilfe.L;
  assert.ok(Math.abs(c[1] - d[1]) > 1 && Math.abs(c[1] - d[1]) < 4);
  // (where the ground cannot be shaped nothing is offered)
  assert.equal(befunde(L, { boden: false }).find(e => e.titel === 'Hier fehlen Stufen').abhilfe, null);
});
test('two levels, the seat below: whatever the afternoon is like, everybody gets down there, over the one place', () => {
  const seite = [-0.7, 0.7].flatMap(x => [-13.4, -12.6].map(y => ({ x, y, yaw: x < 0 ? 90 : 270, gr: 'unten' })));
  for (let k = 1; k <= 12; k++) {
    const { W } = welt(
        neu('eben', p => (p.bestand = p.bestand.filter(d => d.typ !== 'weg'))),
        { hoehe: (x, y) => -1.8 * Math.min(1, Math.max(0, (-6.8 - y) / 2.4)), sitze: seite }
      ),
      { N, F } = lade(W, 'kaffee', 4, { k }),
      q = N.durch.find(e => e.art === 'hang'),
      [unten, dort] = [new Set(), new Set()];
    for (let i = 0; !F.ende && i < 40000; i++) {
      F.takt(0.1);
      for (const a of F.G) {
        if (a.drin || ['draussen', 'weg', 'faehrt'].includes(a.zust)) continue;
        if (a.y < -9.2) unten.add(a.i);
        if (Math.hypot(a.x - q.x, a.y - q.y) < 1.2) dort.add(a.i);
      }
    }
    assert.ok(F.ende && F.mess.geht === 4, `${k}: all go home again`);
    assert.deepEqual([unten.size, dort.size], [4, 4], `afternoon ${k}`);
  }
});
