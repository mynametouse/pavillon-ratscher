// How sure a line is that the net shows (GEWICHT in viz3/src/grund/baeume/hecken_spur.js): sixteen numbers, fitted to what Saxony's laser says is a hedge.
//   node eichen.mjs FOLDER [strictness]        after lernen.py gaerten; strictness 1.05: so much less sure than the laser's truth asks for, fewer wrong ones and fewer found
// Prints the numbers to put there and what each says. Every new net wants new ones: how it hesitates is its own.
import fs from 'node:fs';
const S = new URL('../../../viz3/src/grund/', import.meta.url),
  NETZ = new URL('../../../viz3/planer/', import.meta.url),
  { HECKENNETZ } = await import(new URL('baeume/hecken_netz.js', S)),
  { HECKENSPUR } = await import(new URL('baeume/hecken_spur.js', S)),
  [ort, streng = 1.05] = process.argv.slice(2),
  NAMEN = 'along_a_border length_ln best_half_metre width unevenness woody woody_beside house_away near_1.5_m near_4_m light contrast_less contrast_more green light_uneven'.split(' '),
  OHNE = ['green'], // how green a hedge is hangs on the month and the camera of the state: good in Saxony, five points worse in the eight others
  ZEILEN = [];
for (const f of JSON.parse(fs.readFileSync(`${ort}/gaerten_SN.json`))) {
  const p = `${ort}/SN${String(f.i).padStart(3, '0')}`,
    bild = { data: { data: new Uint8ClampedArray(fs.readFileSync(p + '.rgba')), width: 480, height: 480 }, x0: -48, y0: 48, mProPx: 0.2 },
    w = fs.readFileSync(p + '.w'), // half metres, the first row in the north: 0 none, 1 hedge, 2 nobody knows
    haeuser = f.h.map(grundriss => ({ grundriss })),
    K = await HECKENNETZ.karte(bild, { holen: async q => new Response(fs.readFileSync(new URL(q, NETZ))), geduld: 1e6 }),
    L = HECKENSPUR.suche(HECKENSPUR.ohne(K, haeuser), { haeuser }),
    am = new Set(),
    an = (x, y) => {
      const V = [];
      for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (a * a + c * c <= 5) V.push(w[(Math.floor((48 - y) * 2) + c) * 192 + Math.floor((x + 48) * 2) + a]);
      return V.includes(1) ? 1 : V.includes(2) ? 2 : 0;
    };
  for (const g of f.g) HECKENSPUR.anGrenze(L, g.slice(0, String(g[0]) === String(g.at(-1)) ? -1 : undefined)).forEach(q => q.ganz && am.add(L.findIndex(h => h.z === q.z))); // (its piece of a line carries the line's signs)
  L.forEach((q, k) => {
    const V = Array.from({ length: Math.round(q.l * 2) }, (_, i) => (i + 0.5) / 2 / q.l).map(t => an(q.a[0] + (q.b[0] - q.a[0]) * t, q.a[1] + (q.b[1] - q.a[1]) * t)),
      teil = v => V.filter(x => x === v).length / V.length;
    if (teil(2) < 0.4) ZEILEN.push({ q: { ...q, grenze: am.has(k) }, half: f.i % 2, l: q.l, y: +(teil(1) >= 0.5), x: [+am.has(k), ...q.z].map((v, i) => (OHNE.includes(NAMEN[i]) ? 0 : v)) });
  });
}
// logistic regression, every line as heavy as it is long, by Newton's steps
function passe(Z, lam = 0.02) {
  const n = Z.length, d = NAMEN.length, schwer = Z.reduce((s, q) => s + q.l, 0) / n,
    m = NAMEN.map((_, i) => Z.reduce((s, q) => s + q.x[i], 0) / n),
    s = NAMEN.map((_, i) => Math.sqrt(Z.reduce((a, q) => a + (q.x[i] - m[i]) ** 2, 0) / n) + 1e-9),
    X = Z.map(q => [1, ...q.x.map((v, i) => (v - m[i]) / s[i])]),
    c = Array(d + 1).fill(0);
  for (let r = 0; r < 40; r++) {
    const g = c.map((v, i) => (i ? lam * n * v : 0)), H = c.map((_, i) => c.map((_, j) => (i === j ? 1e-6 + (i ? lam * n : 0) : 0))); // prettier-ignore
    X.forEach((x, k) => {
      const p = 1 / (1 + Math.exp(-x.reduce((a, v, i) => a + v * c[i], 0))), w = Z[k].l / schwer; // prettier-ignore
      for (let i = 0; i <= d; i++) { g[i] += w * (p - Z[k].y) * x[i]; for (let j = 0; j <= d; j++) H[i][j] += w * p * (1 - p) * x[i] * x[j]; } // prettier-ignore
    });
    for (let i = 0; i <= d; i++) for (let k = i + 1; k <= d; k++) { const f = H[k][i] / H[i][i]; for (let j = i; j <= d; j++) H[k][j] -= f * H[i][j]; g[k] -= f * g[i]; } // prettier-ignore
    for (let i = d; i >= 0; i--) { for (let j = i + 1; j <= d; j++) g[i] -= H[i][j] * g[j]; g[i] /= H[i][i]; } // prettier-ignore
    g.forEach((v, i) => (c[i] -= v));
  }
  const w = c.slice(1).map((v, i) => v / s[i]);
  return { w: [c[0] - w.reduce((a, v, i) => a + v * m[i], 0), ...w], sagt: c.slice(1) };
}
const wert = (w, q) => (HECKENSPUR.setze([w[0] - streng, ...w.slice(1)]), HECKENSPUR.sicher(q.q)), // (as the planner does it)
  meter = L => L.reduce((s, q) => s + q.l, 0),
  halb = [1, 0].map(h => passe(ZEILEN.filter(q => q.half === h)).w), // each half is judged by what the other has taught
  sicher = ZEILEN.filter(q => wert(halb[q.half], q) >= 0.5),
  { w, sagt } = passe(ZEILEN);
console.log(`${ZEILEN.length} lines, ${ZEILEN.filter(q => q.y).length} of them hedges. Crossed between two halves: ${((100 * meter(sicher.filter(q => q.y))) / meter(ZEILEN.filter(q => q.y))).toFixed(0)} % of the metres sure, ${((100 * meter(sicher.filter(q => !q.y))) / meter(sicher)).toFixed(1)} % of the sure ones wrong`); // prettier-ignore
NAMEN.forEach((n, i) => console.log(n.padEnd(16), sagt[i].toFixed(2).padStart(6)));
console.log('GEWICHT', JSON.stringify([w[0] - streng, ...w.slice(1)].map(v => +v.toFixed(3))));
