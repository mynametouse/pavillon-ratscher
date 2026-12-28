// what the tests of the shaped ground ask of a drawn net (planer_formen.test.mjs, planer_formen_stufen.test.mjs)
import assert from 'node:assert/strict';
// the height of a triangle of a net under a point, the highest where several lie there
export function gezeichnet({ pos, ix }, x, y) {
  let z = NaN;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]].map(i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]),
      d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]),
      u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d,
      v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6)
      z = Number.isNaN(z)
        ? u * a[2] + v * b[2] + (1 - u - v) * c[2]
        : Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return z;
}
export const flaeche = ({ pos, ix }) => {
  let A = 0;
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3],
      q = ((pos[b] - pos[a]) * (pos[c + 1] - pos[a + 1]) - (pos[b + 1] - pos[a + 1]) * (pos[c] - pos[a])) / 2;
    if (Math.abs(q) < 1e-7) continue; // a ledge, upright
    assert.ok(q > 0, 'every triangle looks up');
    A += q;
  }
  return A;
};
