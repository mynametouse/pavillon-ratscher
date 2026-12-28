// the work behind the far land as the worker does it (src/grund/ferne/ferne_werk.js): what it sends and when, out of the store without a question, another day, no service. docs/planer/ferne.md
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BAUBODEN } from '../../src/grund/bau/bau_boden.js';
import { GBFORM } from '../../src/gbau/gb_form.js';
import { FERNEDATEN as D } from '../../src/grund/ferne/ferne_daten.js';
import { FERNEREIN as F } from '../../src/grund/ferne/ferne_rein.js';
import { FERNEWERK as W } from '../../src/grund/ferne/ferne_werk.js';

const { K } = F,
  [N, HALB] = W.STUFEN[0],
  nach = async g => {
    for (let r = g.next(); ; r = g.next()) if (r.done) return r.value;
  },
  paket = name => JSON.parse(readFileSync(new URL(`../../planer/beispiele/${name}.json`, import.meta.url))),
  // a place that is real for the planner, with a lake east of it up to the end of what the packet knows
  see = (bis = 147) => {
    const P = paket('eben');
    P.quellen = [{ was: 'Test', von: 'Test' }];
    P.umgebung = { ...P.umgebung, wasser: [{ id: 's', art: 'teich', umriss: [[90, -80], [bis, -80], [bis, 60], [90, 60]] }] }; // prettier-ignore
    return P;
  },
  // a level land: meadow to the horizon, one wood
  land = () => {
    const eben = (halb, schritt) => {
        const n = (2 * halb) / schritt + 1;
        return { x0: -halb, y0: -halb, schritt, nx: n, ny: n, z: new Int16Array(n * n) };
      },
      R = (id, a, b, c, d) => ({ id, R: [[[a, c], [b, c], [b, d], [a, d]]] }); // prettier-ignore
    return {
      v: D.V, hoehen: [eben(2400, 60), eben(15600, 600)], grob: D.packe([R(K.wiese, -16000, 16000, -16000, 16000), R(K.laubwald, -900, -300, -300, 300)], 1.6),
      fein: null, nah: D.packe([{ ...R(K.dach, 300, 312, 0, 10), hoch: 8 }], 0.15), kiste: null, reihen: [], wiesen: 0.2, quellen: [{ was: 'Karte' }], ganz: true,
    }; // prettier-ignore
  },
  lauf = async (P, { liegt = null, netz, tag = 152 } = {}) => {
    const A = [],
      ab = { gelesen: 0, geschrieben: [] },
      w = W.mach({
        paket: P,
        tag,
        nach,
        sende: (o, puffer) => A.push({ ...o, puffer }),
        netz: netz || (() => assert.fail('nobody is to be asked')),
        lager: { lies: async () => (ab.gelesen++, liegt), schreib: async (id, L) => (ab.geschrieben.push(id), true) },
      });
    await w.los();
    return { A, w, ab };
  },
  tot = () => ({ zahl: { anfragen: 3, bytes: 0 }, hole: () => new Promise((_, weg) => setTimeout(() => weg(Error('no service')), 400)) }), // prettier-ignore
  bei = (T, x, y) => {
    const o = 4 * (Math.floor(((y + HALB) * N) / 2 / HALB) * N + Math.floor(((x + HALB) * N) / 2 / HALB));
    return [...T.subarray(o, o + 4)];
  };

test('out of the store: the land at once, then its houses; nobody is asked, no plain before it', async () => {
  const { A, ab } = await lauf(see(), { liegt: land() });
  assert.deepEqual(A.map(a => a.art), ['land', 'haeuser']); // prettier-ignore
  assert.equal(A[0].was, 'echt');
  assert.ok(A[0].dorf && A[0].baeume.n > 100 && A[1].zahl === 1);
  assert.deepEqual(ab, { gelesen: 1, geschrieben: [] });
});
test('its arrays are handed over, not copied: each once', async () => {
  const { A } = await lauf(see(), { liegt: land() });
  for (const a of A) assert.equal(new Set(a.puffer).size, a.puffer.length);
  assert.equal(A[0].puffer.length, 3 + 8 * 4 + 3);
});
test('while the maps are on their way: a green plain, the lake of the packet fades away in it', async () => {
  const { A } = await lauf(see(), { netz: tot });
  assert.deepEqual(A.map(a => a.art), ['vorab', 'land']); // prettier-ignore
  assert.equal(A[1].was, 'leer');
  for (const [n, T] of [
    ['vorab', A[0].bild.farben[0]],
    ['leer', A[1].bild.farben[0]],
  ]) {
    // prettier-ignore
    const a = r => bei(T, r, -8)[3];
    assert.equal(a(119), 0, `${n}: water at the edge of the near ground`);
    assert.equal(a(132), 0, `${n}: … and a little beyond it`);
    assert.equal(a(290), 118, `${n}: land further out`);
    let sprung = 0;
    for (let r = 119; r < 290; r++) sprung = Math.max(sprung, Math.abs(a(r + 1) - a(r)));
    assert.ok(sprung < 14, `${n}: a step of ${sprung} on the way`);
    assert.equal(bei(T, -130, 0)[3], 118, `${n}: no water where the packet has none`);
  }
});
test('the plain begins at the near ground’s edge and is as green far out as near by', async () => {
  const { A } = await lauf(see(), { netz: tot }),
    { netze, farben } = A[0].bild,
    h = W.boden(see());
  let da = 0;
  for (const { pos } of netze)
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.subarray(i, i + 3);
      if (Math.abs(Math.max(Math.abs(x), Math.abs(y)) - 120) > 0.001) continue;
      da++;
      assert.ok(Math.abs(z - h(x, y)) < 0.04, `${x}, ${y}: ${z} instead of ${h(x, y)}`);
    }
  assert.ok(da >= 640);
  const m = [0, 0, 0];
  for (let i = 0; i < farben[0].length; i += 4) for (let k = 0; k < 3; k++) m[k] += (4 * farben[0][i + k]) / farben[0].length; // prettier-ignore
  for (const T of farben.slice(1)) for (let k = 0; k < 3; k++) assert.ok(Math.abs(T[k] - m[k]) < 3);
});
test('over the lake’s last metres the net lies as water, elsewhere it has its skirt', async () => {
  const { A } = await lauf(see(), { liegt: land() }),
    innen = [],
    h = W.boden(see());
  for (const { pos } of A[0].bild.netze)
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.subarray(i, i + 3),
        r = Math.max(Math.abs(x), Math.abs(y));
      if (r < 119.9) innen.push([x, y, z, r]);
    }
  const am = innen.filter(([x, y]) => x > 110 && y > -70 && y < 50),
    sonst = innen.filter(([x]) => x < 0);
  assert.ok(am.length > 50 && am.every(([, y, z, r]) => r < 115 && z > h(120, y) && z < h(120, y) + 0.05));
  assert.ok(sonst.every(([x, y, z, r]) => r > 118 && z < h(x, y) - 0.4));
});
test('the bed of a lake goes on beyond the edge a hand under the water, and comes up to the land’s own height far out', async () => {
  const P = see(200);
  P.umgebung.radius = 195;
  const h = W.see(
      () => 2,
      P,
      () => 2
    ),
    wl = 2 - 0.14;
  for (let x = 121; x < 146; x += 3) assert.ok(Math.abs(h(x, 0) - (wl - 0.25)) < 0.02, `${x}: ${h(x, 0)}`);
  assert.equal(h(130, 112), 2, 'beside the lake');
  assert.equal(h(-130, 0), 2);
  assert.equal(h(600, 0), 2);
  let sprung = 0;
  for (let x = 150; x < 600; x++) sprung = Math.max(sprung, Math.abs(h(x + 1, 0) - h(x, 0)));
  assert.ok(sprung < 0.02, `a step of ${sprung}`);
  // the bank rises on the land, not in the picture's water: the net is coarse out there
  const [{ P: U }] = BAUBODEN.laeufe(BAUBODEN.ganz(P), () => 2).T,
    ufer = x => {
      let y = 0;
      while (GBFORM.abstand(U, x, y) > 0) y += 0.5;
      return y;
    };
  for (const d of [1, 4])
    assert.ok(Math.abs(h(150, ufer(150) + d) - wl - 0.02) < 0.01, `${d}: ${h(150, ufer(150) + d)}`);
  assert.equal(h(150, ufer(150) + 25), 2);
  assert.ok(
    Math.abs(h(120.1, ufer(120) + 1) - 2) < 0.01,
    'at the edge of the near ground the land is as high as there'
  );
  const { A } = await lauf(P, { liegt: land() }),
    g = W.boden(P);
  for (const { pos } of A[0].bild.netze)
    for (let i = 0; i < pos.length; i += 3) {
      const [x, y, z] = pos.subarray(i, i + 3);
      if (x > 121 && x < 144 && y > -76 && y < 56)
        assert.ok(z < g(120, 0) + 0.01 && z > g(120, 0) - 0.05, `${x}, ${y}: ${z}`);
    }
});
test('another day: only its colours, for the last day asked for', async () => {
  const { A, w } = await lauf(see(), { liegt: land() });
  A.length = 0;
  await Promise.all([w.tag(20), w.tag(200), w.tag(290)]);
  assert.deepEqual([A.at(-1).art, A.at(-1).tag, A.at(-1).farben.length], ['tag', 290, 3]);
  assert.ok(A.length <= 2);
});
test('an invented garden: nobody is asked, nothing looked up or kept', async () => {
  const { A, ab } = await lauf(paket('hang'));
  assert.deepEqual([A[0].art, A[0].was, ab.gelesen, ab.geschrieben.length], ['land', 'erfunden', 0, 0]);
});
