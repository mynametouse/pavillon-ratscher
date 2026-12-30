import { readFileSync } from 'node:fs';
import { DB, GBFORM, GRUND, grundstueck, hol, ideenOrt } from './planer_entwuerfe_hilfe.mjs';
const { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'), { ENTVORLAGEN } = await hol('entwurf/entwurf_vorlagen.js'), { GBIDBLICK } = await hol('gbau/gb_ideen_blick.js');
const beispiel = b => GRUND.lies(readFileSync(new URL(`../../planer/beispiele/${b}.json`, import.meta.url), 'utf8')).paket;
globalThis.AUSW = +(process.env.AUSW ?? 14);
const orte = process.argv.slice(2).length ? process.argv.slice(2) : ['hang', 'eben', 'l-form'];
for (const o of orte) {
  const p = ['hang', 'eben', 'l-form'].includes(o) ? beispiel(o) : grundstueck(o); globalThis.GRUNDSTUECK = p;
  const site = ideenOrt(p), K = [];
  await ENTWMOTOR.lauf(site, { db: DB }, z => { for (const k of z.karten || []) { const i = K.findIndex(q => q.id === k.id); i < 0 ? K.push(k) : (K[i] = k); } });
  for (const k of K) {
    const T = ENTVORLAGEN.finde(k.id) || {}, I = k.idee, da = st => I.items.some(it => it.st === st);
    const zeig = [...(T.blick || []), ...(T.ecken || []).map(q => 'ent-ecke-' + q[0]), 'ent-ziel', 'terrasse'].filter(da);
    const t0 = performance.now(), L = [...new Set(zeig)].map(z => [z, GBIDBLICK.platz(I, { site, db: DB, zeig: z, sicht: (T.sicht && T.sicht[z]) || '' })]);
    console.log(o.padEnd(7), k.id.padEnd(16), L.map(([z, b]) => `${z.replace('ent-', '')}:${b ? b.w.toFixed(1) + (b.aus !== undefined ? '/' + b.aus.toFixed(2) : '') : '–'}`).join('  '), Math.round(performance.now() - t0) + 'ms');
  }
}
