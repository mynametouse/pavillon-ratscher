// Is every pattern found again, and every variant of it? Each one is built, seen from where its picture usually shows it, and laid before the chooser (bau_wahl.js) as nothing but an outline in
// its own colours, together with all patterns of its family, as if the eye could not tell them apart.
//   node --no-warnings spielarten.mjs [book.json] [part/parts] [id,id …]      one line of JSON each: id, k, w (which detail, which value), r (what was chosen), gut (the right pattern), falsch
//     (details taken for others), deckt, liste (the three best), ms      about 2 s each; three parts side by side: 0/3, 1/3, 2/3
//   node spielarten.mjs --zeige log log …      the sums, and what was not recognised
// (a variant that differs in colour or in a detail two centimetres small may well be missed. One that covers itself by less than .7 has not found its place: that is a fault)
import fs from 'node:fs';
const [, , eins, zwei, drei] = process.argv;
if (eins === '--zeige') {
  const L = process.argv.slice(3).flatMap(f => fs.readFileSync(f, 'utf8').split('\n').filter(z => z[0] === '{').map(z => JSON.parse(z))), // prettier-ignore
    ganz = q => q.gut && (q.k ? !q.falsch.some(f => f.startsWith(q.k + ':')) : !q.falsch.length),
    mittel = f => L.reduce((s, q) => s + f(q), 0) / L.length;
  console.log(`${L.length} variants: the right pattern ${L.filter(q => q.gut).length}, with the detail ${L.filter(ganz).length}, covered ${mittel(q => q.deckt || 0).toFixed(3)}, ${Math.round(mittel(q => q.ms))} ms`); // prettier-ignore
  for (const q of L.filter(q => !ganz(q) || q.deckt < 0.7)) console.log(`${q.id}${q.k ? ` ${q.k}=${q.w}` : ''}: ${q.gut ? '' : `taken for ${q.r} (${q.liste.join(', ')})`}${q.falsch.join(' ')} ${q.deckt}`); // prettier-ignore
  process.exit(0);
}
const HIER = new URL('.', import.meta.url),
  hole = f => import(new URL(`../../../src/grund/ideen/${f}.js`, HIER)),
  [{ BAUFORM }, { BAUMUSTER }, { BAUPASST }, { BAUPLAN }, { BAUWAHL }] = await Promise.all(['bau_form', 'bau_muster', 'bau_passt', 'bau_plan', 'bau_wahl'].map(hole)), // prettier-ignore
  BUCH = JSON.parse(fs.readFileSync(eins || new URL('../../../planer/blick/muster.json', HIER))),
  [teil, von] = (zwei || '0/1').split('/').map(Number),
  nur = drei && drei.split(','),
  BILD = { breit: 1024, hoch: 768 },
  { max, min } = Math;
function foto(m, wahl) {
  const { plan } = BAUPLAN.lies(BAUMUSTER.plan(m, wahl)),
    E = BAUFORM.baue(plan, { schatten: false }),
    [w, h, t] = [0, 1, 2].map(e => E.box[e + 3] - E.box[e]),
    lage = { turn: (m.view && m.view.turn) || 28, tilt: 9, f: 1.2, s: 0.5 / max(1, Math.hypot(w, t) / h / 1.25), u: 0.02, v: 0.02 }, // prettier-ignore
    B = BAUPASST.bild(E, lage, BILD, 420),
    farbe = k => [0, 2, 4].map(i => parseInt(((plan.mats[k] || {}).color || '5c7c46').slice(i, i + 2), 16) * 0.8);
  let [x0, y0, x1, y1] = [B.b, B.h, 0, 0];
  B.nr.forEach((v, i) => {
    if (v < 0) return;
    const [x, y] = [i % B.b, (i / B.b) | 0];
    ((x0 = min(x0, x)), (x1 = max(x1, x + 1)), (y0 = min(y0, y)), (y1 = max(y1, y + 1)));
  });
  const [b, hoch] = [x1 - x0, y1 - y0],
    M = { b, h: hoch, a: new Uint8Array(b * hoch), x0: x0 / B.b, y0: y0 / B.h, x1: x1 / B.b, y1: y1 / B.h },
    px = new Uint8ClampedArray(b * hoch * 4);
  for (let j = 0; j < hoch; j++)
    for (let i = 0; i < b; i++) {
      const v = B.nr[(j + y0) * B.b + i + x0],
        o = j * b + i;
      M.a[o] = v < 0 ? 0 : 255;
      px.set(v < 0 ? [70, 110, 50, 255] : [...farbe(E.L[v].mat), 255], o * 4);
    }
  return { F: { ...BILD, M, px }, lage };
}
let n = 0;
for (const m of BUCH) {
  if (nur && !nur.includes(m.id)) continue;
  const usual = BAUMUSTER.vorgabe(m),
    V = [['', usual], ...Object.keys(m.vary || {}).flatMap(k => BAUMUSTER.andere(m, usual, k).map(w => [k, w]))],
    familie = BUCH.filter(q => q.id !== m.id && Object.entries(q.kinds).some(([k, v]) => v > 0.4 && (m.kinds[k] || 0) > 0.4)); // prettier-ignore
  for (const [k, wahl] of V) {
    if (n++ % von !== teil) continue;
    const t = performance.now(),
      { F, lage } = foto(m, wahl),
      r = BAUWAHL.waehle(BUCH, Object.fromEntries([m, ...familie].map(q => [q.id, -2.5])), F),
      gut = !!r && r.m.id === m.id,
      falsch = gut ? Object.keys(wahl).filter(a => r.wahl[a] !== wahl[a]).map(a => `${a}:${wahl[a]}→${r.wahl[a]}`) : []; // prettier-ignore
    console.log(JSON.stringify({ id: m.id, k, w: k ? wahl[k] : '', r: r && r.m.id, gut, falsch, deckt: r && +r.deckt.toFixed(2), turn: r && [lage.turn, Math.round(r.q.turn)], liste: r && r.liste.slice(0, 3).map(e => e.slice(0, 2).join(' ')), ms: Math.round(performance.now() - t) })); // prettier-ignore
  }
}
