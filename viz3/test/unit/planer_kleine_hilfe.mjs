// what the tests of the small plots share (planer_kleine_gaerten, planer_vorgaerten, planer_schrebergaerten): every garden of one plot, each drawn once
import assert from 'node:assert/strict';
import { DB, grundstueck, ideenOrt, motor } from './planer_entwuerfe_hilfe.mjs';
import { KLEIN, kolonie } from '../../extra/entwurf/klein.mjs';
export const { ENTWURF, ENTVORLAGEN, ENTWMOTOR } = await motor();
const GEMALT = {};
// ort: one of extra/entwurf/klein.mjs, kolonie:<number>, a made-up allotment, or beispiel:<a sample of the planner itself, just as its page hands it over>     o: { dazu } what the plot has besides
export function alle(ort, antworten = {}, o = {}) {
  const wer = ort + JSON.stringify([antworten, o]);
  if (GEMALT[wer]) return GEMALT[wer];
  const eigen = !ort.startsWith('beispiel:'),
    site = eigen ? { ...(KLEIN[ort] || (() => kolonie(+ort.slice(8))))(), land: 'BY', formen: true, ...o.dazu } : ideenOrt((globalThis.GRUNDSTUECK = grundstueck(ort.slice(9)))); // prettier-ignore
  if (eigen) {
    site.ort = { ...site.ort, bundesland: 'BY', boden: { art: 'lehm' } };
    globalThis.GRUNDSTUECK = { id: 'pruef-' + ort, ort: { land: 'DE', bundesland: 'BY' }, grenze: site.boundary };
  }
  const L = ENTWURF.lies(site, antworten);
  return (GEMALT[wer] = ENTVORLAGEN.fuer(L, antworten)
    .filter(({ K }) => !o.nur || o.nur.includes(K.id))
    .map(({ K }) => {
      const D = ENTWURF.zeichne(L, K, antworten, { ...ENTWMOTOR.haken(site, DB), versuche: 1 });
      assert.ok(D, `${ort}/${K.id}: a garden`);
      return { id: K.id, wo: `${ort}/${K.id}`, D, site, I: ENTWMOTOR.idee(D, site) };
    }));
}
export const einer = (ort, id, antworten) => alle(ort, antworten).find(g => g.id === id),
  dinge = D => D.klein.sachen.map(q => q.ding || q.typ),
  // hours of sun in the middle of an area
  sonne = (D, f) => D.L.sonne[Math.max(0, D.L.R.zelle(...f.m))],
  // which part of the plot a place of the site lies in (L.gebiet: 1 the garden, L.vorn the front garden …)
  gebiet = (D, x, y) => D.L.gebiet[Math.max(0, D.L.R.zelle(...D.L.R.lok(x, y)))],
  imGarten = (D, p) => gebiet(D, p.x, p.y) !== D.L.vorn;
