// areas of outlines, for the tools beside this file
export const inhalt = (P) => {
  let s = 0;
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      q = P[(i + 1) % P.length];
    s += p[0] * q[1] - q[0] * p[1];
  }
  return s / 2;
};
// what a convex outline A and any simple one B have in common, of what they cover together
export function iou(A, B) {
  const s = Math.sign(inhalt(A));
  let R = B;
  for (let i = 0; i < A.length && R.length; i++) {
    const a = A[i],
      b = A[(i + 1) % A.length],
      f = (p) =>
        s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    R = R.flatMap((p, k) => {
      const q = R[(k + 1) % R.length],
        u = f(p),
        v = f(q),
        t = u / (u - v);
      return [
        ...(u >= 0 ? [p] : []),
        ...(u >= 0 !== v >= 0
          ? [[p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]]
          : []),
      ];
    });
  }
  const g = R.length > 2 ? Math.abs(inhalt(R)) : 0;
  return g / (Math.abs(inhalt(A)) + Math.abs(inhalt(B)) - g);
}
