// v27-arten: how each kind of tree that already stands looks (gbau/gb_baumart_rein.js) and the nets of its blossom and fruit (gbau/gb_baumschmuck_rein.js) – pure, no browser
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis.window || globalThis;
const { GBBESTREIN } = await import('../../src/gbau/gb_bestand_rein.js');
const { GBBAUMREIN } = await import('../../src/gbau/gb_baumart_rein.js');
const { GBSCHMUCK } = await import('../../src/gbau/gb_baumschmuck_rein.js');
const { LOOK, BAU, MITTEL, stofffarbe } = GBBAUMREIN,
  ARTEN = Object.entries(GBBESTREIN.ARTEN);

test('every kind has a look: a shape, a colour, its year; what blooms or bears does so on days of the year and in a shape there is', () => {
  assert.deepEqual(Object.keys(LOOK).sort(), Object.keys(GBBESTREIN.ARTEN).sort());
  for (const [id, A] of ARTEN) {
    const L = LOOK[id];
    assert.ok(typeof L.form === 'string' && /^#[0-9a-f]{6}$/.test(L.laub) && L.jahr, id);
    assert.equal(!!L.jahr.immer, A.gruppe === 'nadel' && id !== 'laerche', id);
    if (L.bild) assert.ok(MITTEL[L.bild], id + ' ' + L.bild);
    for (const q of [L.bl, L.frucht]) {
      if (!q) continue;
      assert.ok(/^#[0-9a-f]{6}$/.test(q.hex) && q.von >= 1 && q.bis <= 365 && q.bis - q.von >= 10, id);
    }
    if (L.bl && !L.bl.voll) assert.ok(GBSCHMUCK.BL[L.bl.id], id + ' ' + L.bl.id);
    if (L.frucht) assert.ok(GBSCHMUCK.ECKEN[L.frucht.form] && L.frucht.w > 0 && L.frucht.t > 0 && L.frucht.n > 0, id);
  }
  // no two kinds look the same: shape, picture, colour and blossom together
  const K = ARTEN.map(([id]) => JSON.stringify([LOOK[id].form, LOOK[id].bild, LOOK[id].laub, LOOK[id].bl]));
  assert.equal(new Set(K).size, K.length);
  assert.ok(Object.keys(BAU).length >= 15);
});

test('the colour of a crown is the one wanted, whatever picture its leaves wear', () => {
  // (the picture a shape of the garden wears by itself: gbau/gb_baumart.js kleide)
  const VON = {
    oakA: 'laub_eiche',
    oakB: 'laub_eiche',
    ash: 'laub_esche',
    birke: 'laub_birke',
    weide: 'laub_weide',
    pine: 'pine',
  };
  for (const [id, A] of ARTEN) {
    const L = LOOK[id],
      F = stofffarbe(L.bild || VON[L.form] || (A.gruppe === 'strauch' ? 'laub_hecke' : 'laub_rund'), L.laub);
    assert.ok(F.length === 3 && F.every(v => v > 0.05 && v < 9), id + ' ' + F);
  }
});

// a crown of three hundred tips on a ball, four times as large as in metres
const TIPS = new Float32Array(
  Array.from({ length: 300 }, (_, i) => {
    const y = 1 - (i + 0.5) / 150,
      r = Math.sqrt(1 - y * y);
    return [Math.cos(i * 2.4) * r * 8, 12 + y * 8, Math.sin(i * 2.4) * r * 8];
  }).flat()
);

test('a crown’s bunches: as many as asked for, no broken number, each near the crown and as large as it is in reality, normals of length one, never in the grass', () => {
  for (const [id, [form, w, t, je]] of Object.entries(GBSCHMUCK.BL).concat([
    ['apfel', ['kugel', 0.085, 0.08, 4]],
    ['eberesche', ['beeren', 0.18, 0.11, 5]],
  ])) {
    const n = GBSCHMUCK.zahl(je, 2, 5),
      o = { form, w, t, n, ux: 4, uy: 4, hex: '#a583c6', uv: [2.02, 0.25], farbe: [1, 1, 1], los: 3 },
      N = GBSCHMUCK.netz(TIPS, o);
    assert.ok(n >= 24 && n <= GBSCHMUCK.MEHR, id);
    assert.equal(N.pos.length, n * N.je * 3, id);
    assert.equal(N.je, GBSCHMUCK.ECKEN[form]);
    for (const A of [N.pos, N.nor, N.uv, N.col]) assert.ok(A.every(Number.isFinite), id);
    assert.ok(
      N.col.every(v => v >= 0),
      id
    );
    for (let i = 0; i < n; i++) {
      const B = [
        [1e9, -1e9],
        [1e9, -1e9],
        [1e9, -1e9],
      ];
      for (let k = 0; k < N.je; k++) {
        const v = (i * N.je + k) * 3;
        for (let d = 0; d < 3; d++) {
          B[d][0] = Math.min(B[d][0], N.pos[v + d] / 4);
          B[d][1] = Math.max(B[d][1], N.pos[v + d] / 4);
        }
        assert.ok(Math.abs(Math.hypot(N.nor[v], N.nor[v + 1], N.nor[v + 2]) - 1) < 1e-4, id);
      }
      // (metres) no wider than two and a half times what it is, no taller than twice
      assert.ok(
        B[0][1] - B[0][0] < w * 2.5 && B[2][1] - B[2][0] < w * 2.5 && B[1][1] - B[1][0] < Math.max(t, w) * 2.2,
        `${id} ${JSON.stringify(B)}`
      );
      const m = B.map(q => (q[0] + q[1]) / 2),
        d = Math.hypot(m[0], m[1] - 3, m[2]);
      assert.ok(d > 1.3 && d < 2.9, `${id}: ${d}`);
      assert.ok(m[1] > 0.05, id);
    }
    // the same crown twice is the same net
    assert.deepEqual(GBSCHMUCK.netz(TIPS, o).pos, N.pos);
  }
  assert.equal(
    GBSCHMUCK.netz(new Float32Array(0), {
      form: 'wolke',
      w: 0.1,
      t: 0.1,
      n: 50,
      ux: 1,
      uy: 1,
      hex: '#ffffff',
      uv: [0, 0],
      farbe: [1, 1, 1],
    }).n,
    0
  );
});
