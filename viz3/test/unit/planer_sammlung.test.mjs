// Gathered pictures (src/grund/ideen/id_finden.js, id_reihen.js): which piece of a picture is taken for its thing, how good a body is, and how several of them stand side by side. The
// small networks are played here: a picture is a plan of rectangles, each with what the model would say of it alone. With real pictures: test/planer_ideen.py, part 'sammlung'.
//   node --test viz3/test/unit/planer_sammlung.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import './hilfe_fenster.mjs';
import { IDFINDEN } from '../../src/grund/ideen/id_finden.js';
import { IDREIHEN } from '../../src/grund/ideen/id_reihen.js';
import { GBSZENEN } from '../../src/gbau/gb_szenen.js';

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

test('of the best piece the whole is cut out at the end, and of the two names the surer one counts', async () => {
  const haus = { o: [0.15, 0.15, 0.85, 0.85], sieht: { gartenhaus: 0.85 } },
    wand = { o: [0.35, 0.4, 0.65, 0.75], sieht: { gartentor: 0.7, gartenhaus: 0.3 } },
    mit = (sieht, q = {}) => {
      const A = augen([wiese, haus, wand]);
      A.ganz = async (c, bild, p) => {
        A.frage.push(['ganz', bild, ...p]);
        A.blick({ sieht });
        // (all of the house, the piece in front of its wall too)
        const [M, W] = [haus, wand].map(A.maske);
        return { ...M, m: M.m.map((v, i) => v | W.m[i]), ganz: 0.9, bau: true, ...q };
      };
      return A;
    },
    b = { gartenhaus: 0.7, gartentor: 0.9 };
  const A = mit({ gartenhaus: 0.9 }),
    L = await IDFINDEN.finde(C, b, A, { bild: 'k1' });
  assert.equal(L[0].was, 'gartenhaus', 'the wall looked like a gate, the whole is a house');
  assert.ok(L[0].teil > 0.45 && L[0].bau && L[0].ganz === 0.9, `all of it: ${L[0].teil}`);
  const wo = A.frage.find(f => f[0] === 'ganz');
  assert.deepEqual(wo.slice(1), ['k1', 0.5, 0.56], 'at the point where the piece was found');
  assert.equal(A.frage.filter(f => f[0] === 'ganz').length, 1, 'once: that takes seconds');
  const schief = await IDFINDEN.finde(C, b, mit({ bruecke: 0.2 }), { bild: 'k1' });
  assert.equal(schief[0].was, 'gartentor', 'what the whole looks like is less sure than what the piece looked like');
  assert.ok(schief[0].teil > 0.45, 'its outline is the whole one all the same');
  // without a name for the picture, where the scissors do not come, and where they take too long: the piece as it is
  for (const [A, q] of [
    [mit({ gartenhaus: 0.9 }), {}],
    [mit({ gartenhaus: 0.9 }, { m: null }), { bild: 'k1' }],
    [Object.assign(mit({ gartenhaus: 0.9 }), { S: { msGanz: 2e4 } }), { bild: 'k1' }],
  ]) {
    // prettier-ignore
    const [D] = await IDFINDEN.finde(C, b, A, q);
    assert.ok(D.teil < 0.12 && D.was === 'gartentor' && !D.bau, `${D.was} ${D.teil}`);
  }
});

test('what is hardly known and only half there gives the next piece its turn, and a cut of something else is none of it', async () => {
  // a shrub in the middle, a bench to its left, a pot to its right; what the scissors say of the whole: by where they are asked
  const busch = { o: [0.4, 0.3, 0.6, 0.8], sieht: { skulptur: 0.2 } },
    bank = { o: [0.05, 0.45, 0.35, 0.8], sieht: { bank: 0.14 } },
    ganz = (...L) => {
      const A = augen([wiese, busch, bank], { karten: { bank: karte(0.05, 0.45, 0.35, 0.8) } });
      let n = 0;
      A.ganz = async (c, bild, p) => {
        A.frage.push(['ganz', ...p]);
        const [d, q] = L[Math.min(n++, L.length - 1)];
        A.blick(d);
        return { ...A.maske(d), ...q };
      };
      return A;
    },
    b = { skulptur: 0.5, bank: 0.4 },
    fragt = A => A.frage.filter(f => f[0] === 'ganz').length;
  // the first is neither sure nor whole, the second is whole
  let A = ganz([{ ...busch, sieht: { skulptur: 0.05 } }, { ganz: 0.3 }], [bank, { ganz: 0.8 }]),
    L = await IDFINDEN.finde(C, b, A, { bild: 'k1' });
  assert.deepEqual([fragt(A), L[0].was, L[0].ganz], [2, 'bank', 0.8], 'the one that is there as a whole');
  // the scissors slipped onto the lawn: then the piece stays what it was
  A = ganz([wiese, { ganz: 0.9 }]);
  L = await IDFINDEN.finde(C, b, A, { bild: 'k1' });
  assert.deepEqual([L[0].was, L[0].ganz], ['skulptur', undefined]);
  assert.ok(L[0].teil < 0.3, `not the lawn: ${L[0].teil}`);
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

test('how large its body came out has a say in what it is', () => {
  const D = { was: 'bank', s: { bank: 0.7, holzsessel: 0.4, hecke: 0.3 } };
  assert.equal(IDFINDEN.mitMass(D, [1.6, 0.85, 0.6]), 'bank');
  assert.equal(IDFINDEN.mitMass(D, [0.8, 0.9, 0.85]), 'holzsessel', 'where only one can sit is no bench');
  assert.equal(IDFINDEN.mitMass({ was: '', s: { ding: 0.5 } }, [1, 1, 1]), '');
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

// ---------------- in the garden ----------------
test('the front of a thing looks to the house, its back to the border', () => {
  const U = {
      grenze: [[0, 0], [20, 0], [20, 30], [0, 30]], // prettier-ignore
      bauten: [
        { name: 'Haus', h: 7, P: [[5, 3], [15, 3], [15, 11], [5, 11]] }, // prettier-ignore
        { name: 'Schuppen', h: 2.4, P: [[16, 26], [19, 26], [19, 29], [16, 29]] }, // prettier-ignore
        { name: 'Nachbar', h: 7, P: [[2, 34], [18, 34], [18, 44], [2, 44]] }, // prettier-ignore
      ],
      baeume: [],
      straeucher: [],
    },
    Z = GBSZENEN.dazu({ id: 'test-haus', name: 'Test', sucht: 'haus', baue() {} }),
    // the heading its front has: 0 to y, 90 to x
    vorn = (x, y, u = U) => GBSZENEN.blickVon(GBSZENEN.richtung(Z.id, x, y, u).az);
  assert.equal(
    vorn(10, 26),
    180,
    'at the far end, towards the house and not over the border, where one would see furthest'
  );
  assert.equal(vorn(10, 14), 180, 'before the terrace too');
  assert.equal(vorn(10, 12), 0, 'close to the wall: its back to it');
  const links = vorn(1.5, 20);
  assert.ok(links > 90 && links < 180, `at the left border, into the garden and towards the house (${links})`);
  // (an empty plot)
  assert.equal(vorn(10, 26, { ...U, bauten: [] }), 180);
});

test('from where one sees all that has just been put there', () => {
  const V = { t: Math.tan((60 * Math.PI) / 360), breit: 390 / 760, frei: 1, neben: 0 },
    LEER = { bauten: [], baeume: [], straeucher: [], boden: () => 0 },
    D = [{ x: -3, y: 0, b: 0.5, h: 1 }, { x: 0, y: 0, b: 1.5, h: 2.6 }, { x: 3.2, y: 0, b: 0.6, h: 0.8 }], // prettier-ignore
    // where in the picture a thing is: −1 … 1 from its left to its right edge
    wo = (q, B, W = V) => {
      const a = (B.az * Math.PI) / 180,
        e = (B.el * Math.PI) / 180,
        u = (q.y - B.y) * Math.sin(a) - (q.x - B.x) * Math.cos(a),
        v = (q.x - B.x) * Math.sin(a) + (q.y - B.y) * Math.cos(a);
      return u / ((B.r - v * Math.cos(e)) * W.t * W.breit);
    };
  const frei = IDREIHEN.blick(D, 0, V, LEER);
  assert.equal(frei.az, 0, 'from their front');
  assert.equal(frei.el, 21);
  for (const q of D) assert.ok(Math.abs(wo(q, frei)) < 0.95, `in the picture (${wo(q, frei).toFixed(2)})`);
  // a house close to them: past it, or over it
  const haus = { ...LEER, bauten: [{ h: 8, P: [[-6, 5], [6, 5], [6, 14], [-6, 14]] }] }, // prettier-ignore
    an = IDREIHEN.blick(D, 0, V, haus);
  assert.ok(an.az !== 0 || an.el > 21, `not through the house (${an.az}°, ${an.el}° up)`);
  // (and where a tall one would hide a small one from the side, the front is the better place)
  const eng = { ...LEER, bauten: [{ h: 8, P: [[-9, 4], [-1, 4], [-1, 14], [-9, 14]] }] }, // prettier-ignore
    d = IDREIHEN.blick(D, 0, V, eng);
  assert.ok(d.el > 21 || Math.abs(((d.az + 180) % 360) - 180) < 40, `${d.az}°, ${d.el}° up`);
  // a window over the left part: all of them beside it
  const W = { ...V, breit: 1.6, frei: 0.7, neben: 0.48 },
    neben = IDREIHEN.blick(D, 0, W, LEER);
  for (const q of D) assert.ok(wo(q, neben, W) > -0.45 && wo(q, neben, W) < 0.98, `beside the window (${wo(q, neben, W).toFixed(2)})`); // prettier-ignore
});
