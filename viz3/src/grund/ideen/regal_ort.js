// ===================== planer: on which shelf a rebuilt thing belongs (REGALORT, pure) =====================
// Falko, 1.1.2027: „natürlich unter der richtigen Kategorie. Wenn es dafür absolut keine passende Kategorie gibt, dann leg sie gegebenenfalls an, aber versuch eine passende zu finden.“ The
// library knows already where such things stand: a sauna out of a picture goes where its own saunas are, a lantern to the lanterns. So it is asked, and only then guessed:
//   REGALORT.wohin({ was, name, mass }) → 'bauten/sauna' … (regal_rein.js PLATZ)      was: the concept (id_worte.js) or ''
//     1. the thing or building that stands for this concept in the planner      2. what the library's search finds under its name
//     3. the kind of concept, or a word in its name      4. how large it is
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GGDATEN } from '../../gg/gg_dinge_daten.js';
import { GGORD } from '../../gg/gg_ordnung.js';
import { IDTEXT } from './id_text.js';
import { IDWORTE } from './id_worte.js';
import { REGALREIN } from './regal_rein.js';
export const REGALORT = (() => {
  // (what is set up as a shelf of its own in the library is nothing one sits in the garden like a thing: gg/gg_bibliothek.js)
  const REGAL = { Häuser: 'bauten', Anbauten: 'bauten', Sauna: 'bauten', Glashäuser: 'bauten', 'Offene Bauten': 'bauten', Gelände: 'gelaende', 'Flächen und Beete': 'flaechen', 'Hecken und Zäune': 'hecken', Strom: 'versorgung', Wasser: 'versorgung', Wärme: 'versorgung', Pflege: 'versorgung', Werkstatt: 'versorgung' }, // prettier-ignore
    wort = { bauten: GGORD.GRUPPE.bauten, wege: GGORD.GRUPPE.wege, dinge: GGORD.GRUPPE.dinge, technik: GGORD.GRUPPE.technik }; // prettier-ignore
  const ding = id => {
      const d = GGDATEN.byId.get(id);
      return d && { regal: 'einrichtung', id, art: 'moebel', ding: d, name: d.name, such: d.such || '' };
    },
    bau = id => {
      const t = GBKAT.typ(id);
      return t && !t.ohneKarte && { regal: REGAL[t.gruppe] || 'ausstattung', id, art: 'bau', typ: t, name: t.name, such: t.such || '' }; // prettier-ignore
    },
    // a card of the library → the place it has there, as regal_rein.js calls it
    stelle = k => {
      if (!k) return '';
      const p = GGORD.platz(k),
        g = wort[p.fach] && Object.keys(wort[p.fach]).find(q => wort[p.fach][q] === p.gruppe);
      return REGALREIN.platz(p.fach + '/' + (g === 'selbst' ? 'offen' : g === 'fertigung' ? 'werkstatt' : g));
    };
  // what moves on wheels or water has no place of its own in the library, and beside vases nobody looks for it
  const FAHRT = /(?<!\p{L})(auto|pkw|wohnmobil|wohnwagen|camper|campingbus|anhänger|bootsanhänger|traktor|trecker|aufsitzmäher|rasentraktor|motorrad|moped|mofa|roller|quad|fahrrad|lastenrad|dreirad|boot|ruderboot|schlauchboot|segelboot|kanu|kajak|paddelboot|floß|tretboot|kutsche|lkw|lastwagen|feuerwehrauto|car|van|trailer|tractor|motorbike|bicycle|bike|boat|canoe|kayak|rowing boat)(?!\p{L})/iu, // prettier-ignore
    // the kind of concept (id_worte.js g), where nothing of the library stands for it
    ART = { bau: 'bauten/offen', sitzen: 'dinge/sitzen', licht: 'dinge/licht', wasser: 'wege/wasser', boden: 'wege/wege', grenze: 'wege/grenzen', beet: 'wege/beete', kind: 'dinge/spiel', deko: 'dinge/deko', pflanze: 'dinge/toepfe' }; // prettier-ignore
  // a German word says at its end what it is: a „Solarleuchte“ is a lamp, a „Stehtisch“ a table. Large ones first: a hut for grilling is a hut
  const GROSS = [
      [/(pavillon|pergola|carport|dach|überdachung|unterstand|segel|gazebo|canopy)$/, 'bauten/offen'],
      [/(haus|häuschen|hütte|laube|schuppen|kota|wagen|jurte|bude|remise|shed|hut|house|cabin|wagon)$/, 'bauten/haeuser'],
    ],
    KLEIN = [
      [/^((werk|hobel|dreh)bank|werktisch)$/, 'technik/werkstatt'],
      [/(hunde|katzen|hühner|kaninchen|hasen|igel|vogel|vögel|insekten|bienen|fledermaus|eichhörnchen)/, 'dinge/tiere'],
      [/^(regen|wasser)(tonne|fass|tank|speicher|säule)$/, 'technik/wasser'],
      [/(leuchte|leuchten|lampe|laterne|lichter|licht|kerze|fackel|strahler|lamp|lantern|light|lights)$/, 'dinge/licht'],
      [/(bank|bänke|stuhl|stühle|sessel|sofa|hocker|liege|tisch|garnitur|tafel|schirm|sitz|bench|chair|stool|table|sofa|lounger)$/, 'dinge/sitzen'],
      [/(ofen|grill|feuerstelle|feuerkorb|feuerschale|küche|räucherschrank|smoker|oven|stove|kitchen)$/, 'dinge/kueche'],
      [/(kübel|topf|töpfe|blumenkasten|pflanzkasten|ampel|spalier|rankgitter|rankhilfe|rosenbogen|pot|planter|trellis)$/, 'dinge/toepfe'],
      [/(rutsche|schaukel|trampolin|turm|sandkasten|wippe|klettergerüst|tischtennisplatte|tor zum spielen|slide|swing|sandpit)$/, 'dinge/spiel'],
      [/(zaun|tor|pforte|mauer|wand|hecke|geländer|gabione|fence|gate|wall)$/, 'wege/grenzen'],
      [/(teich|brunnen|becken|wasserfall|wasserspiel|pond|fountain)$/, 'wege/wasser'],
      [/(beet|hochbeet|bed)$/, 'wege/beete'],
      [/(regal|schrank|kiste|truhe|box|kasten|leiter|karre|ständer|werkzeug|shelf|cupboard|chest)$/, 'dinge/geraet'],
      [/(statue|figur|skulptur|büste|zwerg|buddha|kugel|vase|uhr|schild|wegweiser|statue|sculpture)$/, 'dinge/deko'],
    ]; // prettier-ignore
  let KARTEN = null;
  const karten = () =>
      (KARTEN =
        KARTEN ||
        [...GGDATEN.DINGE.map(d => ding(d.id)), ...GBKAT.TYPEN.map(t => bau(t.id))].filter(Boolean).map(k => ({ ...k, zeile: '', text: '', n: GGORD.norm(k.name) }))), // prettier-ignore
    nach = (L, w) => (L.find(([q]) => q.test(w)) || [])[1] || '';
  function wohin({ was = '', name = '', mass = [1, 1, 1] }) {
    const e = IDWORTE.von(was),
      w = (e && e.was) || {},
      [b, h, t] = mass,
      gross = b * t > 3 && h > 1.9,
      // („Insektenhotel aus Paletten“: what stands first is the thing)
      kopf = String(name).replace(/ (?:aus|mit|auf|an|im|in|unter|für|of|with|from|made|for) .*/i, '').trim(), // prettier-ignore
      wort = kopf.toLowerCase().split(/[\s-]+/).pop() || ''; // prettier-ignore
    if (FAHRT.test(name)) return 'dinge/fahrzeuge';
    const genau = kopf.length > 3 && karten().find(k => k.n === GGORD.norm(kopf));
    if (genau && stelle(genau)) return stelle(genau);
    if (gross && nach(GROSS, wort)) return nach(GROSS, wort);
    for (const k of [...[w.ding].flat().filter(Boolean).map(ding), ...[w.bau].flat().filter(Boolean).map(bau)])
      if (stelle(k)) return stelle(k);
    if (nach(KLEIN, wort)) return nach(KLEIN, wort);
    if (kopf.length > 2) {
      const q = GGORD.finde(kopf, karten()),
        k = q.treffer.length && !q.statt ? karten()[q.treffer[0]] : null;
      if (k && traegt(kopf, k) && stelle(k)) return stelle(k);
      const [c] = [...IDTEXT.finde(kopf)].sort((x, y) => y[1] - x[1])[0] || [];
      if (c && c !== was && (IDWORTE.von(c) || {}).was) return wohin({ was: c, mass });
    }
    if (e && ART[e.g]) return ART[e.g];
    return gross ? 'bauten/offen' : 'dinge/deko';
  }
  // (a card only says where such things stand if it is called so itself, not if the word is somewhere in its sentence)
  const traegt = (kopf, k) => {
    const W = s => GGORD.norm(s).split(/[^a-z0-9]+/).filter(q => q.length > 3), // prettier-ignore
      N = W(k.name);
    return W(kopf).some(q => N.some(n => n.includes(GGORD.stamm(q)) || q.includes(GGORD.stamm(n))));
  };
  return { wohin, stelle, karten };
})();
