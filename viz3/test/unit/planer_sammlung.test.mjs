// Gathered pictures (src/grund/ideen/id_finden.js, id_reihen.js): which piece of a picture is taken for its thing, how good a body is, and how several of them stand side by side. The
// small networks are played here: a picture is a plan of rectangles, each with what the model would say of it alone. With real pictures: test/planer_ideen.py, part 'sammlung'.
//   node --test viz3/test/unit/planer_sammlung.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { IDFINDEN } from '../../src/grund/ideen/id_finden.js';
import { IDREIHEN } from '../../src/grund/ideen/id_reihen.js';

// (a canvas that forgets everything: what is looked at is known without it)
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      createImageData: (b, h) => ({ data: new Uint8ClampedArray(b * h * 4) }),
      putImageData() {},
      drawImage() {},
      fillRect() {},
    }),
  }),
};

// ---------------- a picture ----------------
// things: [{ o: [x0, y0, x1, y1], sieht: { concept: 0 … 1 } }], the last one on top; → the eyes of id_auge.js for it, and a list of everything they were asked
function augen(dinge, { karten = {} } = {}) {
  const N = 112,
    frage = [];
  let hier = null;
  const maske = d => {
    const m = new Uint8Array(N * N);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const oben = dinge.findLast(q => (x + 0.5) / N >= q.o[0] && (x + 0.5) / N < q.o[2] && (y + 0.5) / N >= q.o[1] && (y + 0.5) / N < q.o[3]); // prettier-ignore
        if (oben === d) m[y * N + x] = 255;
      }
    return { b: N, h: N, m };
  };
  return {
    frage,
    maske,
    blick: d => (hier = d),
    async tipp(c, x, y) {
      frage.push(['tipp', x, y]);
      hier = dinge.findLast(d => x >= d.o[0] && x < d.o[2] && y >= d.o[1] && y < d.o[3]) || null;
      return hier && maske(hier);
    },
    async schau() {
      frage.push(['schau']);
      return { w: hier ? hier.sieht : {} };
    },
    async wo(c, ids) {
      frage.push(['wo', ...ids]);
      const K = Object.fromEntries(ids.map(id => [id, karten[id] || new Uint8Array(28 * 28)])),
        ort = k => {
          const i = k.indexOf(Math.max(...k));
          return [((i % 28) + 0.5) / 28, (((i / 28) | 0) + 0.5) / 28];
        };
      return { karten: K, orte: Object.fromEntries(ids.map(id => [id, ort(K[id])])) };
    },
  };
}
const C = { width: 400, height: 400 },
  karte = (x0, y0, x1, y1) => Uint8Array.from({ length: 784 }, (_, i) => ((i % 28) / 28 >= x0 && (i % 28) / 28 < x1 && ((i / 28) | 0) / 28 >= y0 && ((i / 28) | 0) / 28 < y1 ? 250 : 0)), // prettier-ignore
  wiese = { o: [0, 0, 1, 1], sieht: { rasen: 0.9, wildhecke: 0.6 } };

test('the thing in the middle is found with the first look, and nobody looks any further', async () => {
  const A = augen([wiese, { o: [0.3, 0.3, 0.7, 0.8], sieht: { bank: 0.9 } }]),
    L = await IDFINDEN.finde(C, { bank: 0.9, rasen: 0.9 }, A);
  assert.equal(L[0].was, 'bank');
  assert.ok(L[0].sicher > 0.7);
  assert.deepEqual(A.frage.map(f => f[0]), ['tipp', 'schau']); // prettier-ignore
});

test('where the middle is a hedge, the model says where it sees the bench, and that is the thing', async () => {
  const A = augen([wiese, { o: [0.05, 0.55, 0.3, 0.9], sieht: { bank: 0.9 } }], {
      karten: { bank: karte(0.05, 0.55, 0.3, 0.9) },
    }),
    L = await IDFINDEN.finde(C, { bank: 0.9, rasen: 0.9 }, A);
  assert.equal(L[0].was, 'bank');
  assert.ok(
    L.every(q => q.was === 'bank'),
    'the lawn is no second choice'
  );
});

test('a house is taken whole, not its door; people, lawns and hedges are never taken', async () => {
  const haus = { o: [0.15, 0.15, 0.85, 0.85], sieht: { gartenhaus: 0.85 } },
    tuer = { o: [0.44, 0.5, 0.56, 0.66], sieht: { gartenhaus: 0.55 } },
    L = await IDFINDEN.finde(C, { gartenhaus: 0.9 }, augen([wiese, haus, tuer]));
  assert.equal(L[0].was, 'gartenhaus');
  assert.ok(L[0].teil > 0.4, `the whole of it: ${L[0].teil}`);
  const M = await IDFINDEN.finde(C, { bank: 0.5, rasen: 0.9 }, augen([wiese, { o: [0.3, 0.2, 0.7, 0.9], sieht: { mensch: 0.8, bank: 0.3 } }])); // prettier-ignore
  assert.ok(!M.length || !M[0].was, 'somebody on a bench is somebody');
});

test('its final outline: what it is now, or nothing; of two names the one that goes with how tall it is', async () => {
  const d = { o: [0.25, 0.3, 0.75, 0.8], sieht: { kamin: 0.54, feuerstelle: 0.46 } },
    A = augen([wiese, d]),
    M = hoch => ({ a: new Uint8Array(100).fill(255), b: 10, h: 10, x0: 0.25, y0: 0.3, x1: 0.75, y1: 0.8, hoch }),
    k = { punkte: [[0.5, 0.5]], maske: A.maske(d) };
  A.blick(d);
  const klein = await IDFINDEN.wie(C, { kamin: 0.7, feuerstelle: 0.7 }, M(0.45), k, A),
    gross = await IDFINDEN.wie(C, { kamin: 0.7, feuerstelle: 0.7 }, M(1.4), k, A),
    ohne = await IDFINDEN.wie(C, { kamin: 0.7, feuerstelle: 0.7 }, M(0), k, A);
  assert.equal(klein.was, 'feuerstelle', 'as tall as half a camera is high: no chimney');
  assert.ok(klein.hoehe > 0.4 && klein.hoehe < 0.65, `${klein.hoehe} m`);
  assert.equal(gross.was, 'kamin');
  assert.equal(ohne.was, 'kamin', 'no ground in the picture: the surer name');
  assert.equal(ohne.hoehe, 2);
  d.sieht = { wildhecke: 0.7, bank: 0.05 };
  assert.equal(await IDFINDEN.wie(C, { bank: 0.9 }, M(0), k, A), null, 'a hedge is nothing');
});

test('good, in doubt, or nothing one would want to see', () => {
  assert.equal(IDREIHEN.guete(0.55, 0.42), 2);
  assert.equal(IDREIHEN.guete(0.7, 0.06), 1, 'a mere front is in doubt however sure its name');
  assert.equal(IDREIHEN.guete(0.4, 0.15), 1);
  assert.equal(IDREIHEN.guete(0.25, 0), 0);
});

test('several things stand side by side: room between any two, the tall ones behind, all of it round one middle', () => {
  const VIELE = [
    [{ w: 1.6, h: 0.85, d: 0.7 }],
    [{ w: 2.7, h: 2.5, d: 2.4 }, { w: 0.7, h: 0.8, d: 0.6 }, { w: 1, h: 0.5, d: 1.1 }, { w: 1.4, h: 2.5, d: 1.1 }, { w: 1.4, h: 1.2, d: 0.2 }, { w: 0.7, h: 0.7, d: 0.7 }, { w: 2.4, h: 3, d: 2.2 }, { w: 1.1, h: 1.1, d: 0.7 }, { w: 1, h: 0.9, d: 1.2 }], // prettier-ignore
    Array.from({ length: 30 }, (_, i) => ({ w: 0.3 + (i % 7) * 0.4, h: 0.3 + (i % 5) * 0.6, d: 0.2 + (i % 4) * 0.5 })),
  ];
  for (const L of VIELE) {
    const P = IDREIHEN.reihen(L);
    for (let i = 0; i < L.length; i++)
      for (let j = 0; j < i; j++) {
        const x = Math.abs(P[i].x - P[j].x) - (L[i].w + L[j].w) / 2,
          y = Math.abs(P[i].y - P[j].y) - (L[i].d + L[j].d) / 2;
        assert.ok(Math.max(x, y) > 0.7, `${i} and ${j} of ${L.length}: ${x.toFixed(2)}, ${y.toFixed(2)}`);
      }
    const B = [Math.max(...P.map((p, i) => p.x + L[i].w / 2)), Math.min(...P.map((p, i) => p.x - L[i].w / 2))];
    assert.ok(Math.abs(B[0] + B[1]) < 0.02, 'its middle is the middle');
    const hoch = L.map((e, i) => i).sort((p, q) => L[q].h * L[q].w - L[p].h * L[p].w);
    assert.ok(P[hoch[0]].y <= P[hoch[hoch.length - 1]].y, 'the largest behind the smallest');
  }
});
