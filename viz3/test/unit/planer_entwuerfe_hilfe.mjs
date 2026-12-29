// what the calculation tests of the ready-made gardens share (planer_entwuerfe*.test.mjs): the generator as the planner's page has it (test/planer_entwuerfe_kopie.py copies the
// modules and applies the seam's lists), the invented properties of src/grund/entwuerfe/entw_muster.js with the doors their 3D houses get, and one garden drawn and judged
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const VIZ = fileURLToPath(new URL('../../', import.meta.url)),
  ZIEL = process.env.ENTW_KOPIE || fs.mkdtempSync(path.join(os.tmpdir(), 'entwuerfe-'));
if (!process.env.ENTW_KOPIE) {
  execFileSync('python3', [path.join(VIZ, 'test/planer_entwuerfe_kopie.py'), ZIEL]);
  fs.writeFileSync(path.join(ZIEL, 'package.json'), '{"type":"module"}');
  // (gbau/ and gg/ ask for three here and there)
  fs.symlinkSync(path.join(VIZ, 'node_modules'), path.join(ZIEL, 'node_modules'));
  process.on('exit', () => fs.rmSync(ZIEL, { recursive: true, force: true }));
}
export const hol = f => import(pathToFileURL(path.join(ZIEL, 'src', f)).href);
export const { GRUND } = await hol('grund/grund_schema.js'),
  { ideenOrt } = await hol('grund/grund_ideen.js'),
  { GBIDEEN } = await hol('gbau/gb_ideen.js'),
  { GBREGELN } = await hol('gbau/gb_regeln.js'),
  { GBFORM } = await hol('gbau/gb_form.js'),
  { GPMODEL } = await hol('gplan/gplan_model.js'),
  { GBIDAT } = await hol('gbau/gb_ideen_daten.js'),
  { GGDATEN } = await hol('gg/gg_dinge_daten.js'),
  { BAUHAUS } = await hol('grund/bau/bau_haus.js'),
  { ENTWMUSTER } = await hol('grund/entwuerfe/entw_muster.js'),
  { ENTWPRUEF } = await hol('grund/entwuerfe/entw_pruef.js'),
  { ENTWHANG } = await hol('grund/entwuerfe/entw_hang.js'),
  { ENTWSTUFEN } = await hol('grund/entwuerfe/entw_stufen.js'),
  { ENTWLAGE } = await hol('grund/entwuerfe/entw_lage.js'),
  { ARTENNEU } = await hol('grund/klima/arten_neu.js');
const J = f => JSON.parse(fs.readFileSync(path.join(VIZ, 'extra/pflanzen/dist/gartenplaner', f), 'utf8'));
// (the plants as the page has them: with the sixty of grund/klima/arten_neu.js, gplan/gplan.js; ROH: as they are sent to the worker)
const PFL = J('pflanzen.json');
export const ROH = {
  pflanzen: { ...PFL, arten: [...PFL.arten, ...ARTENNEU.arten.filter(a => !PFL.arten.some(b => b.id === a.id))] },
  regeln: J('regeln.json'),
  gilden: J('gilden.json'),
};
export const DB = GPMODEL.index(ROH);
GBIDEEN.dinge = GGDATEN;
// the nineteen gardens of the shelf „Gärten“, with the seed each is known by
export const GAERTEN = [...GBIDAT.GAERTEN, ...GBIDAT.GESTALT].map(g => ({
  id: g.id,
  name: g.name,
  seed: (g.beste || [1])[0],
}));
// a property as the page has it: checked, its houses with the doors they get in 3D (grund/welt/haeuser.js mitTueren); name: one of ENTWMUSTER, a seed, or a packet
export function grundstueck(name) {
  const o =
      typeof name === 'object'
        ? name
        : typeof name === 'number'
          ? ENTWMUSTER.zufall(name)
          : (ENTWMUSTER.ORTE[name] || ENTWMUSTER.KLEIN[name]).paket(),
    l = GRUND.lies(o);
  if (!l.paket) throw new Error(name + ': ' + l.fehler.join(' '));
  const p = l.paket,
    hoehe = GRUND.hoehe(p);
  return {
    ...p,
    bestand: p.bestand.map(d => {
      if (d.typ !== 'haus') return d;
      const T = BAUHAUS.netz(d, { hoehe, paket: p, land: p.ort.land, fein: false }).daten.tueren || [];
      return T.length ? { ...d, tueren: [...T].sort((a, b) => (b.art === 'terrasse') - (a.art === 'terrasse')) } : d;
    }),
  };
}
// what is wrong with a garden on its property: nothing, as it should be
export function urteil(idee, site) {
  const db = ENTWLAGE.recht(DB, site.land);
  return ENTWPRUEF.pruefe(idee, site, {
    bau: GBIDEEN.bau,
    db,
    dinge: GGDATEN,
    L: GBIDEEN.lies(site),
    hoehe: ENTWSTUFEN.boden(idee.eben || [], site, idee.items),
    berater: GBIDEEN.pruefe(idee, site, db, {}),
  });
}
// a whole garden of the engine (src/entwurf/) with the lines somebody asks for: a template that suits them, drawn as the shelf draws it
export const VORLAGE = { klar: 'modern', ernte: 'selbstversorger', wild: 'waldgarten', fluss: 'naturgarten', achse: 'bauerngarten', kreise: 'abendgarten', diagonal: 'tafelgarten' }; // prettier-ignore
export async function motor() {
  const { ENTWURF } = await hol('entwurf/entwurf.js'),
    { ENTVORLAGEN } = await hol('entwurf/entwurf_vorlagen.js'),
    { ENTWMOTOR } = await hol('grund/entwuerfe/entw_motor.js'),
    vorlage = form => ENTVORLAGEN.mitForm(ENTVORLAGEN.finde(VORLAGE[form]), form);
  return {
    ENTWURF,
    ENTVORLAGEN,
    ENTWMOTOR,
    vorlage,
    entwurf: (site, form, antworten = {}, o = {}) => ENTWURF.zeichne(ENTWURF.lies(site, {}), vorlage(form), antworten, { ...ENTWMOTOR.haken(site, DB), versuche: 2, ...o }), // prettier-ignore
  };
}
