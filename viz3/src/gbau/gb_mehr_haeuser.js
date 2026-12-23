// ===================== natur: more buildings for the library (HAEUSER2, pure – gathered by gb_mehr.js) =====================
// Falko, 22.12.2026: „mehr Gebäude, Optionen in der Bibliothek … möglichst sehr realistisch“ – and not all of them straight boxes. Each
// building has a file of its own (gb_haus_*.js): its entry in the catalogue (typ) and how it is built (baue: everything GBBAU.build hands back).
// Common to all of them: T.ganz (not the framed house of gb_bau.js: no windows by hand, no styles for a roof it does not have), T.wahl (its own
// choices), T.passe (what follows from them).
import { HSCHAEFER } from './gb_haus_schaefer.js';
import { HJURTE } from './gb_haus_jurte.js';
import { HRUNDHAUS } from './gb_haus_rundhaus.js';
import { HTEE } from './gb_haus_tee.js';
import { HBAUM } from './gb_haus_baum.js';
import { HFASS } from './gb_haus_fass.js';
const HAEUSER = [HSCHAEFER, HJURTE, HRUNDHAUS, HTEE, HBAUM, HFASS];
// the last few houses stay as they were built: list, adviser, plan and picture ask for the same one one after the other
const LAGER = new Map();
function ausLager(id, baue) {
  return (K, T0, o) => {
    const k = id + JSON.stringify(o);
    let G = LAGER.get(k);
    if (G) LAGER.delete(k);
    else G = baue(K, T0, o);
    LAGER.set(k, G);
    if (LAGER.size > 6) LAGER.delete(LAGER.keys().next().value);
    // (its parts are shared, what others write into is a copy)
    return Object.assign({}, G, {
      o,
      cols: G.cols.map(c => c.slice()),
      walks: G.walks.map(w => w.slice()),
      doors: G.doors.map(d => Object.assign({}, d)),
      // (hs: priced by the table below – „Feldsteine“, „Terrassendielen“, „Segeltuch“ have other prices in other buildings)
      list: G.list.map(e => Object.assign({ hs: 1 }, e)),
      foot: Object.assign({}, G.foot),
      facts: Object.assign({}, G.facts),
      extra: Object.assign({}, G.extra),
    });
  };
}
export const HAEUSER2 = {
  typen: H => HAEUSER.map(m => m.typ(H)),
  klein: {},
  ganz: Object.fromEntries(HAEUSER.map(m => [m.typ(o => o).id, ausLager(m.typ(o => o).id, m.baue)])),
};
// what is bought for them beside timber, boards, roofing: [the row's beginning, € per unit, is it wood one can saw oneself] – rough prices of
// 2026, assumed; gb_liste.js asks here first
const PREISE = [
  // wagon
  ['Speichenräder', 230, false],
  ['Eisenräder', 90, false],
  ['Gummibereifte Räder', 110, false],
  ['Achsen mit Drehschemel', 240, false],
  ['Kurbelstützen', 32, false],
  ['Bogenspanten', 38, true],
  ['Bogenblenden', 60, true],
  ['Dachdämmung', 14, false],
  ['Wanddämmung', 13, false],
  ['Bodendämmung', 15, false],
  ['Innenschalung', 17, true],
  ['Wellblech, rund gebogen', 34, false],
  ['Klappläden', 85, true],
  ['Geländer', 42, true],
  ['Kleiner Holzofen', 780, false],
  ['Koje mit Matratze', 420, false],
  ['Textilien, Geschirr', 690, false],
  // round house
  ['Schottergraben', 24, false],
  ['Feldsteine', 38, false],
  ['Trittstein', 120, false],
  ['Blähton', 14, false],
  ['Rundholzstützen', 46, true],
  ['Ringbalken', 19, true],
  ['Lichtring', 190, true],
  ['Rundholzsparren', 34, true],
  ['Dachschalung 22 mm', 19, true],
  ['Wurzelfeste Dachbahn', 21, false],
  ['Traufring', 16, true],
  ['Gründach:', 32, false],
  ['Lehm mit Stroh', 36, false],
  ['Holzscheite', 1.2, true],
  ['Rundfenster', 340, false],
  ['Bogenfenster', 620, false],
  ['Bogentür', 890, false],
  ['Lehmofen', 1450, false],
  ['Lehmbank', 140, true],
  ['Hängesessel', 260, false],
  ['Rundregal', 380, true],
  // tea house
  ['Findlinge', 45, false],
  ['Trittsteine, groß', 60, false],
  ['Terrassendielen Lärche', 48, true],
  ['Sparren 6 × 9 cm, leicht geschwungen', 17, true],
  ['Gratsparren', 42, true],
  ['Lärchenschindeln', 62, false],
  ['Grat- und Firstabdeckung', 14, true],
  ['Lehmputz auf Schilfrohr', 38, false],
  ['Sockelschalung', 24, true],
  ['Schiebewände', 185, true],
  ['Schiebeläden', 160, true],
  ['Deckenbretter', 28, true],
  ['Matten aus Binsen', 75, false],
  ['Bildnische', 120, true],
  ['Stufenregal', 90, true],
  ['Niedriger Tisch', 140, true],
  // tree house
  ['Punktfundamente, frostfrei', 58, false],
  ['Rundholzpfosten Robinie', 64, true],
  ['Dielen Lärche 32 mm', 46, true],
  ['Schwartenbretter', 19, true],
  ['Eckpfosten aus Ästen', 8, true],
  ['Brettertür', 190, true],
  ['Hängesteg', 65, true],
  ['Tragseile', 95, false],
  ['Geländer 1 m hoch', 36, true],
  ['Kojenbett', 260, true],
  ['Truhenbank', 150, true],
  ['Klapptisch und Wandbord', 110, true],
  ['Textilien, Lampen', 480, false],
  ['Schaukel, Flaschenzug', 210, false],
  // barrel sauna
  ['Auflager, nach dem Fass', 48, true],
  ['Dauben Lärche', 78, true],
  ['Stirnwände', 74, true],
  ['Spannreifen', 34, false],
  ['Blech, rund gebogen', 32, false],
  ['Saunatür', 390, false],
  ['Sitzbretter', 40, true],
  ['Trittstein', 60, false],
  ['Schwalleimer', 190, false],
  ['Saunabänke', 95, false],
  ['Saunaofen für Holz', 1250, false],
  ['Tücher, Kübel', 220, false],
  // yurt
  ['Wandbank mit Polster', 760, true],
  ['Blendbretter, gebogen', 9, true],
  ['Scherengitter', 1.6, true],
  ['Gewebte Spannbänder', 3.5, false],
  ['Dachkranz', 380, false],
  ['Dachstangen', 9, true],
  ['Segeltuch', 26, false],
  ['Wollfilz', 24, false],
  ['Innentuch', 6, false],
  ['Spanngurte', 95, false],
  ['Lichtkuppel', 260, false],
];
export const hausPreis = bez => {
  const e = PREISE.find(q => bez.startsWith(q[0]));
  return e ? [e[1], e[2]] : null;
};
