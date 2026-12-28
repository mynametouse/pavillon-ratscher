// ===================== the page's random numbers: one sequence, the same at every start =====================
// A tree takes its turn from it, a stone its place, a tuft its height, in the order in which the garden is built.
//   rnd()        the next number, 0 … 1        rr(a, b)   the next one, a … b
//   rnd.vor(n)   goes on as if n numbers had been taken: whoever takes fewer than before says so, else everything built after stands turned another way
//   rnd.stand()  where the sequence is; rnd.stand(v) goes there (tests)
const M = 2147483647;
let _s = 12345;
export const rnd = () => {
  _s = (_s * 16807) % M;
  return (_s - 1) / (M - 1);
};
rnd.vor = n => {
  // 16807 to the power of n, by squaring; the products pass what a number holds exactly
  const m = BigInt(M);
  let a = 16807n,
    s = BigInt(_s);
  for (let k = n; k > 0; k = Math.floor(k / 2)) {
    if (k % 2) s = (s * a) % m;
    a = (a * a) % m;
  }
  _s = Number(s);
};
rnd.stand = v => (v === undefined ? _s : (_s = v));
export const rr = (a, b) => a + (b - a) * rnd();
