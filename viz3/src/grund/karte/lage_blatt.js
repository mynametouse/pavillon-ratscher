// ===================== planer: all that the sheet „Das Grundstück“ is made of (LAGEBLATT, pure) =====================
// The printed garden plan asks for it when somebody prints, never before: sun and way in take up to a second on a large property.
//   LAGEBLATT.aus(paket, { klima, boden }) → D.grund of gg/gg_papier_grund.js: { plan, sonne, himmel, weg, strasse, nass, worte }        klima, boden: STANDORT.klima(), .boden()
import { ideenOrt } from '../grund_ideen.js';
import { T } from '../grund_text.js';
import { ANTEIL } from './anteil.js';
import { LAGEPLAN } from './lageplan.js';
import { LAGESONNE } from './lage_sonne.js';
import { LAGEWORTE } from './lage_worte.js';
import { LAGEZUGANG } from './lage_zugang.js';
export const LAGEBLATT = (() => {
  const MONAT = { 6: () => T('Juni'), 12: () => T('Dez.') };
  // (what fails takes nothing else along: the sheet does without it)
  const ohne = f => {
    try {
      return f();
    } catch (e) {
      console.warn('lage_blatt:', e);
      return null;
    }
  };
  function aus(paket, { klima = null, boden = null } = {}) {
    const tuer = ohne(() => ideenOrt(paket).doors[0]),
      plan = LAGEPLAN.aus(paket, d => (d.linie ? LAGEWORTE.linie(d) : LAGEWORTE.baum(d))),
      sonne = ohne(() => LAGESONNE.karte(paket)),
      weg = ohne(() => LAGEZUGANG.weg(paket, tuer ? [tuer.ax, tuer.ay] : null)),
      [strasse] = ohne(() => LAGEZUGANG.strassen(paket)) || [],
      himmel = LAGESONNE.rand(paket.ort.lat).map(q => ({ az: q.az, was: MONAT[q.monat]() })),
      nass = ANTEIL.lies([(paket.nass || {}).flaechen].flat().filter(q => q && q.ab === 0.1)),
      worte = LAGEWORTE.blatt(paket, { klima, boden, sonne, weg, plan, himmel, nass });
    return { plan, sonne, himmel, weg, strasse: strasse || null, nass, worte };
  }
  return { aus };
})();
