// Lessons of the net that knows what lies on the ground (docs/planer/auge.md), step 1: homes at random in seven states and what the official map has round them.
//   AUGE=/tmp/auge/ NODE_USE_ENV_PROXY=1 node tools/planer/auge/orte.mjs → orte.json.   NICHT=places.json: none within 400 m of these, they are for measuring.
// Real gardens: the folder stays on the machine that teaches, nothing of it goes into the repo.
import { readFileSync, writeFileSync } from 'node:fs';
const S = new URL('../../../viz3/src/grund/', import.meta.url).href, ORDNER = process.env.AUGE || '/tmp/auge/', { BASEMAP } = await import(S + 'daten/basemap.js'), { NETZ } = await import(S + 'daten/netz.js');
const ZAHL = { SN: 1200, BY: 600, TH: 500, MV: 350, SL: 300, BB: 300, BE: 200 }, TEST = process.env.NICHT ? JSON.parse(readFileSync(process.env.NICHT)) : [];
const { LAND } = await import(S + 'karte/laender.js');
let s1 = 987654321; const z1 = () => ((s1 = (s1 * 48271) % 2147483647) / 2147483647);
const K = {};
for (const { code, ringe } of LAND.alle().filter(l => ['SN','BY','TH','MV','SL','BB','BE'].includes(l.code))) {
  const P = ringe.flatMap(r => r.P), [w, o] = [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0]))], [u, n] = [Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))], L = [];
  for (let i = 0; i < 40000 && L.length < 700; i++) { const p = [w + z1() * (o - w), u + z1() * (n - u)]; if (LAND.bei(p[0], p[1], 0)[0] === code) L.push(p.map(v => +v.toFixed(5))); }
  K[code] = L;
}
const aus = [], je = {}, t0 = performance.now(); let s = 4711; const z = () => ((s = (s * 48271) % 2147483647) / 2147483647), r1 = v => Math.round(v * 100) / 100;
const weit = (a, b) => Math.hypot((a.lat - b.lat) * 110574, (a.lon - b.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180));
async function punkt(land, [lon, lat]) {
  if ((je[land] || 0) >= ZAHL[land]) return;
  const ort = { lat, lon }, netz = NETZ.mach({ holen: (u, o = {}) => fetch(u, { ...o, headers: { 'User-Agent': 'garden-planner-test/1.0' } }) }), R = land === 'BE' ? 350 : 650;
  let E; try { E = await BASEMAP.hole({ ort }, { netz, radius: R }); } catch (e) { return; }
  const A = E.adressen.filter(a => Math.hypot(a.x, a.y) < R - 60).map(a => [z(), a]).sort((a, b) => a[0] - b[0]).map(a => a[1]), gut = [];
  for (const a of A) {
    if (gut.length >= (land === 'BE' ? 3 : 4) || (je[land] || 0) >= ZAHL[land]) break;
    const x = a.x + (z() - 0.5) * 30, y = a.y + (z() - 0.5) * 30, o = { lat: lat + y / 110574, lon: lon + x / (111320 * Math.cos((lat * Math.PI) / 180)) };
    if (gut.some(g => weit(g, o) < 140) || TEST.some(q => weit(q, o) < 400)) continue;
    const nah = P => P.some(p => Math.abs(p[0] - x) < 53 && Math.abs(p[1] - y) < 53), hin = P => P.map(p => [r1(p[0] - x), r1(p[1] - y)]);
    gut.push(o); je[land] = (je[land] || 0) + 1;
    aus.push({ land, id: `${land}_${String(je[land]).padStart(4, '0')}`, lat: +o.lat.toFixed(6), lon: +o.lon.toFixed(6), haus: E.umrisse.filter(h => nah(h.grundriss)).map(h => ({ f: h.funktion, P: hin(h.grundriss) })),
      weg: E.dinge.filter(d => (d.typ === 'weg' || d.typ === 'flaeche' || d.typ === 'wasser') && nah(d.linie || d.umriss)).map(d => ({ t: d.typ, a: d.art, b: d.breite, s: d.belag, g: d.belagGeschaetzt ? 1 : 0, ...(d.umriss ? { P: hin(d.umriss) } : { L: hin(d.linie) }) })) });
  }
}
await Promise.all(Object.keys(ZAHL).map(async land => { const P = K[land].slice(); await Promise.all([1, 2].map(async () => { while (P.length && (je[land] || 0) < ZAHL[land]) await punkt(land, P.pop()); })); console.log(land, je[land], Math.round((performance.now() - t0) / 1000), 's'); }));
writeFileSync(ORDNER + 'orte.json', JSON.stringify(aus)); console.log('fertig', aus.length);
