// natur-sinn: the parts of a planned thing as bodies (tools/pruef/form.mjs) – by the program's own drawing (gbau/gb_3d.js geoOf), z up, in the thing's own frame
import { kasten, koerper } from "./form.mjs";
// what is drawn as leaves, blades, cards: soft, and never part of what carries
export const GRUEN = new Set([
  "pflanze",
  "gruen",
  "halme",
  "bausatz",
  "huelle",
  "seerosen",
  "stauden",
  "haut",
]);
const konvexPoly = (P) => {
  let s = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i],
      b = P[(i + 1) % P.length],
      c = P[(i + 2) % P.length],
      k = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(k) < 1e-9) continue;
    if (s && Math.sign(k) !== s) return false;
    s = Math.sign(k);
  }
  return true;
};
const einStueck = (p) =>
  !p.vsw &&
  !p.u &&
  !p.fase &&
  (p.t === "box" ||
    p.t === "stab" ||
    (p.t === "pipe" && !p.half) ||
    (p.t === "ball" && p.knorrig == null) ||
    (p.t === "prism" && konvexPoly(p.poly)));
// three points a triangle, z up
export function dreiecke(g) {
  if (!g || !g.attributes || !g.attributes.position) return new Float64Array(0);
  const a = g.attributes.position.array,
    I = g.index && g.index.array,
    n = I ? I.length : a.length / 3,
    out = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    const k = 3 * (I ? I[i] : i);
    out[3 * i] = a[k];
    out[3 * i + 1] = -a[k + 2];
    out[3 * i + 2] = a[k + 1];
  }
  return out;
}
// [{ …body, p: the part, i: its number }]
export function koerperVon(teile, geoOf, { gruen = false } = {}) {
  const K = [];
  teile.forEach((p, i) => {
    if (!gruen && GRUEN.has(p.t)) return;
    const T = dreiecke(geoOf(p));
    if (!T.length) return;
    for (const k of koerper(T, { konvex: einStueck(p) })) {
      k.p = p;
      k.i = i;
      K.push(k);
    }
  });
  return K;
}
export const huelle = (L) => {
  const b = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const k of L)
    for (let j = 0; j < 6; j++)
      b[j] = j % 2 ? Math.max(b[j], k.box[j]) : Math.min(b[j], k.box[j]);
  return b;
};
export const groesse = (b) => Math.max(b[1] - b[0], b[3] - b[2], b[5] - b[4]);
export { kasten };
