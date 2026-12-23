// ===================== natur-stauden 8a: places on a sheet for pictures of many sizes that come and go (GBSTAUDEPLATZ, pure) =====================
// The pictures of all kinds of plants lie side by side on one sheet. While a garden is planned kinds come and go for hours; what a kind gives back must be
// good for any other size again, or one day a plant would find no place and be missing in the bed. So: the sheet is cut into rows, a row into pieces;
// free pieces beside each other grow together, an empty row becomes a free band, free bands beside each other grow together.
//   GBSTAUDEPLATZ(B, H, rand)     a sheet B × H with a clear rim round every picture →
//     .platz(w, h)                { x, y, w, h } or null          .gib(p)   given back
//     .anteil()                   how much of the sheet is taken (0 … 1)
//     .art(rahmen, bunt, Q)       the pictures of a kind: [{ s: from the side, o: from above } × 3] or null (then nothing is taken); rahmen: half its width,
//                                 its height (m); bunt: every variant has a look from above of its own; Q: one of SCHAERFE
const { max, min, round } = Math;
// pixels a metre at most, the widest and the tallest picture, and the steps: up to this share of the sheet taken a new kind is this sharp. The fuller, the
// smaller – all 84 kinds find room at once, in any order, the first two dozen at full or nearly full size (natur_stauden.test.mjs).
//   modelle: near the eye stand models, the cards begin at 7 or 8 m, where a metre is about a hundred pixels · karten: „schnell“, cards from close by, too
/* prettier-ignore */
export const SCHAERFE = {
  modelle: { m: 170, b: 208, h: 256, stufen: [[0.45, 1], [0.6, 0.75], [0.72, 0.5], [0.84, 0.28], [9, 0.15]] },
  karten: { m: 240, b: 232, h: 280, stufen: [[0.4, 1], [0.54, 0.7], [0.64, 0.46], [0.75, 0.22], [9, 0.12]] },
};
const acht = v => max(16, round(v / 8) * 8);
export function GBSTAUDEPLATZ(B = 2048, H = 2048, rand = 8) {
  const BAENDER = [{ y: 0, h: H }],
    REIHEN = [];
  let belegt = 0;
  // the narrowest gap of a row that is wide enough
  const luecke = (r, w) => r.F.reduce((b, f) => (f.w >= w && (!b || f.w < b.w) ? f : b), null);
  // the lowest row that fits (at most eng times as high as needed)
  function reihe(w, h, eng) {
    let b = null;
    for (const r of REIHEN) if (r.h >= h && r.h <= h * eng && (!b || r.h < b.h) && luecke(r, w)) b = r;
    return b;
  }
  function neueReihe(h) {
    let b = null;
    for (const q of BAENDER) if (q.h >= h && (!b || q.h < b.h)) b = q;
    if (!b) return null;
    const r = { y: b.y, h, F: [{ x: 0, w: B }] };
    b.y += h;
    b.h -= h;
    if (!b.h) BAENDER.splice(BAENDER.indexOf(b), 1);
    REIHEN.push(r);
    return r;
  }
  // pieces along a line: put one back, neighbours grow together (a: where it starts, l: how long)
  function zurueck(L, p, a, l) {
    L.push(p);
    L.sort((q, s) => q[a] - s[a]);
    for (let i = L.length - 2; i >= 0; i--)
      if (L[i][a] + L[i][l] === L[i + 1][a]) {
        L[i][l] += L[i + 1][l];
        L.splice(i + 1, 1);
      }
  }
  function platz(w0, h0) {
    const w = w0 + 2 * rand,
      h = h0 + 2 * rand;
    if (w > B || h > H) return null;
    const r = reihe(w, h, 1.25) || neueReihe(h) || reihe(w, h, Infinity);
    if (!r) return null;
    const f = luecke(r, w),
      p = { x: f.x + rand, y: r.y + rand, w: w0, h: h0, r };
    f.x += w;
    f.w -= w;
    if (!f.w) r.F.splice(r.F.indexOf(f), 1);
    belegt += w * r.h;
    return p;
  }
  function gib(p) {
    const r = p && p.r;
    if (!r) return false; // (given back already)
    p.r = null;
    belegt -= (p.w + 2 * rand) * r.h;
    zurueck(r.F, { x: p.x - rand, w: p.w + 2 * rand }, 'x', 'w');
    if (r.F.length === 1 && r.F[0].w === B) {
      REIHEN.splice(REIHEN.indexOf(r), 1);
      zurueck(BAENDER, { y: r.y, h: r.h }, 'y', 'h');
    }
    return true;
  }
  const anteil = () => belegt / (B * H);
  function art([mx, my], bunt, Q) {
    const voll = anteil(),
      k = min(Q.b / (2 * mx), Q.h / my, Q.m);
    for (const [bis, d] of Q.stufen) {
      if (voll >= bis) continue;
      const o = max(24, min(144, acht(2 * mx * k * d * 0.7))),
        A = [],
        P = [];
      const hole = (w, h) => {
        const p = platz(w, h);
        if (p) A.push(p);
        return p;
      };
      let ob = null;
      for (let v = 0; v < 3; v++) {
        const q = hole(acht(2 * mx * k * d), acht(my * k * d));
        // (from above the variants differ only where their flowers differ in colour)
        if (!ob || bunt) ob = hole(o, o);
        if (!q || !ob) break;
        P.push({ s: q, o: ob });
      }
      if (P.length === 3) return P;
      A.forEach(gib);
    }
    return null;
  }
  return { platz, gib, anteil, art };
}
