// V64: the smaller pictures of a sheet with holes keep their cover (gbau/gb_deckung.js): a grass head is as airy in the distance as before the eyes, no blot, and it does not vanish either
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.window = globalThis;
const { GBDECKUNG: D } = await import('../../src/gbau/gb_deckung.js'),
  { GBWIESENBILD: W } = await import('../../src/gbau/gb_wiesenbild.js');

const B = W.bild(),
  T = W.T,
  S = 0.4,
  M = D.stufen(B.px, B.n, T, S);

test('every size is there, down to one pixel, the full one untouched', () => {
  assert.deepEqual(
    M.map(m => m.width),
    [512, 256, 128, 64, 32, 16, 8, 4, 2, 1]
  );
  assert.equal(M[0].data, B.px);
  for (const m of M) assert.equal(m.data.length, m.width * m.height * 4);
});
test('each head covers as much in the small pictures as in the full one', () => {
  for (const [name, ort] of Object.entries(W.ORT))
    for (let l = 1; l <= 4; l++) {
      const z = T >> l,
        n = B.n >> l,
        x = (ort % 4) * z,
        y = Math.floor(ort / 4) * z,
        soll = D.anteil(B.px, B.n, (ort % 4) * T, Math.floor(ort / 4) * T, T, S),
        ist = D.anteil(M[l].data, n, x, y, z, S);
      assert.ok(
        Math.abs(ist - soll) <= 1.5 / z + 0.02,
        `${name} at 1/${2 ** l}: ${ist.toFixed(3)} instead of ${soll.toFixed(3)}`
      );
    }
});
test('a panicle stays open: it was a blot when the alpha was simply raised', () => {
  // as the shader did it: 1 + 0.4 a level, on the graphics card's own smaller picture
  const l = 3,
    z = T >> l,
    n = B.n >> l,
    x = (W.ORT.rispe % 4) * z,
    y = Math.floor(W.ORT.rispe / 4) * z,
    neu = D.anteil(M[l].data, n, x, y, z, S);
  let q = B.px,
    m = B.n;
  for (let k = 0; k < l; k++) {
    const h = m >> 1,
      o = new Uint8Array(h * h * 4);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < h; i++)
        o[(j * h + i) * 4 + 3] = [0, 1, m, m + 1].reduce((s, d) => s + q[(j * 2 * m + i * 2 + d) * 4 + 3], 0) / 4;
    q = o;
    m = h;
  }
  const alt = D.anteil(q, n, x, y, z, S / (1 + 0.4 * l));
  assert.ok(neu < 0.7 * alt, `${neu} against ${alt}`);
});
