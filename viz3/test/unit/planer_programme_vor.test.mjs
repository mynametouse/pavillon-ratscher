// planer: the drawing programs of a garden, made while somebody is still on the map (planer/programme_vor.js, docs/planer/tempo.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMMEVOR } from '../../planer/programme_vor.js';
const { lies, mache, darf } = PROGRAMMEVOR;

// a graphics driver that needs some looks until a program is there
function karte({ dauer = 3, kaputt = [], verloren = Infinity } = {}) {
  const K = { rufe: [], offen: 0, hoch: 0, gefragt: [], angesehen: 0, weg: 0 },
    LINK = 1,
    COMPLETION = 0x91b1;
  return Object.assign(K, {
    VERTEX_SHADER: 'v',
    FRAGMENT_SHADER: 'f',
    LINK_STATUS: LINK,
    getExtension: n => (K.rufe.push(n), {}),
    isContextLost: () => K.gefragt.length >= verloren,
    createProgram: () => ({ t: {}, b: [], n: dauer }),
    createShader: art => ({ art }),
    shaderSource: (s, t) => (s.t = t),
    compileShader: () => {},
    attachShader: (p, s) => (p.t[s.art] = s.t),
    deleteShader: () => {},
    bindAttribLocation: (p, i, n) => p.b.push([i, n]),
    linkProgram(p) {
      K.rufe.push('link');
      K.gefragt.push([p.t.v, p.t.f, p.b]);
      K.hoch = Math.max(K.hoch, ++K.offen);
    },
    flush: () => {},
    getProgramParameter(p, was) {
      if (was === COMPLETION) return --p.n <= 0;
      assert.ok(p.n <= 0, 'looked at before it was there: that would hold up the page');
      K.offen--;
      K.angesehen++;
      return !kaputt.includes(p.t.f);
    },
    deleteProgram: () => K.weg++,
  });
}
const P = [1, 2, 3, 4, 5].map(n => ['v' + n, 'f' + n, n === 2 ? [[0, 'position']] : []]);

test('a list comes back letter for letter: every line is written down once, a text is made of pieces of them', () => {
  const J = { e: ['EINS'], z: ['a', '', 'b', '}', 'c'], p: [[[0, 4], [4, 1, 1, 3], []], [[0, 1, 0, 1], [2, 2], [[0, 'position']]]] }; // prettier-ignore
  assert.deepEqual(lies(J), { E: ['EINS'], L: [['a\n\nb\n}', 'c\n\nb\n}', []], ['a\na', 'b\n}', [[0, 'position']]]] }); // prettier-ignore
});

test('the programs are asked for in their order, never more than a few at once, in a context like that of the garden', async () => {
  for (const zugleich of [1, 2, 3]) {
    const K = karte(),
      r = await mache(K, P, ['EINS', 'ZWEI'], zugleich, 0);
    assert.deepEqual(K.gefragt, P);
    assert.equal(K.hoch, zugleich);
    assert.deepEqual(
      K.rufe.slice(0, 3),
      ['EINS', 'ZWEI', 'link'],
      'extensions first: a program is only found again with the same ones'
    );
    assert.deepEqual(r, { da: 5, gut: 5 });
  }
});

test('each is looked at once when it is there – that is what makes the browser keep it – and thrown away', async () => {
  const K = karte({ kaputt: ['f3'] });
  assert.deepEqual(await mache(K, P, [], 2, 0), { da: 5, gut: 4 });
  assert.equal(K.angesehen, 5);
  assert.equal(K.weg, 5);
});

test('a graphics context that was taken away ends it', async () => {
  const K = karte({ verloren: 2 }),
    r = await mache(K, P, [], 1, 0);
  assert.ok(r.da < 5 && K.gefragt.length <= 3, JSON.stringify(r));
});

test('only where it was measured to help: a desktop browser of the Chromium family with a graphics card, nobody who saves data', () => {
  const W = { marken: [{ brand: 'Chromium' }], mobil: false, finger: false, kerne: 8, sparen: false, suche: '' };
  assert.equal(darf(W), 2);
  assert.equal(darf({ ...W, kerne: 4 }), 1);
  assert.equal(darf({ ...W, kerne: 16 }), 3);
  for (const [q, warum] of [
    [{ marken: null }, 'browser'],
    [{ mobil: true }, 'mobile'],
    [{ finger: true }, 'touch'],
    [{ kerne: 2 }, 'cores'],
    [{ sparen: true }, 'data saver'],
    [{ einfach: true }, 'the simple view has other programs'],
    [{ suche: '?ohneprogramme' }, 'switched off'],
  ])
    // prettier-ignore
    assert.equal(darf({ ...W, ...q }), 0, warum);
});
