// v26-fluss: draws a garden beside the page – the one a click on a card lays out (gbau/gb_entwurf.js asks; built by viz3/build.py into dist/lazy/entwurf.js,
// loaded as a module worker). It is the page's own generator (gbau/gb_ideen.js) with the page's own plants and plot, so the same garden comes out, down to the
// last shrub (viz3/test/unit/v26_fluss.test.mjs) – the picture just goes on meanwhile.
// In: { nr, daten } the plants, once · { nr, site } the plot, when it changed · { nr, opt, zeig, vorab, nebenbei, sagt, karte } a garden; out: { nr, idee, blicke, karte, ms } (karte: its
// plan in that size, for the card – drawn on the page all things of the garden would have to be built once more for it), { nr, weg: true }
// (drawn ahead, and given up because one is waited for) or { nr, fehler }; sagt: { nr, mehr: true, anteil } after every step, how far it is (0 … 1). Several at a time: the one a click
// waits for goes first, nebenbei (for its picture on the shelf) last. In: { nr, eilig: the number of such a one } somebody clicked on it: it goes first from now on.
// In: { nr, bauten: [{ typ, o }], tag } the things of that garden (gb_bau.js: a mown path of fifty metres, a house with all that is in it – up to half a second
// each); out, one after the other: { nr, mehr: true, i, k, B } twice (k 0 for the garden, with the stalks of its meadows for that day, k 1 for the plan; null: this
// one is built on the page), then { nr, ende: true }. In: { nr, halt } the number of such a list: nobody waits for the rest of it. In: { nr, bilder: true }, out: { nr, blatt, wiese } the painted leaves and meadow flowers (gb_gruen.js atlas,
// gb_wiesenbild.js bild). In: { nr, preise: [{ typ, o, solide }] } what the cards of the library say (gg/gg_bibliothek.js); out, one after the other: { nr, mehr: true,
// i, r: [eur, length, width, area] } (r null: built on the page), then { nr, ende: true }.
// In: { nr, vorschlaege: { antworten, info, klima, boden, … } } the gardens of the library (below); with lager: true in it they are put away at the end, and { nr, vorrat: the same question } gives
// { nr, karten, reihe, preise } at the next visit, { nr } when it has not been drawn yet (grund/entwuerfe/entw_lager.js).
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBIDEEN } from '../gbau/gb_ideen.js';
import { GBIDBLICK } from '../gbau/gb_ideen_blick.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBGRUEN } from '../gbau/gb_gruen.js';
import { GBWEGGRUEN } from '../gbau/gb_weg_gruen.js';
import { GBBAUSATZ } from '../gbau/gb_bausatz.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
import { GBWIESENBILD } from '../gbau/gb_wiesenbild.js';
import { GGDATEN } from '../gg/gg_dinge_daten.js';
import '../gbau/gb_innen.js';
import { ENTWLAGER } from '../grund/entwuerfe/entw_lager.js';
import { ENTWMOTOR } from '../grund/entwuerfe/entw_motor.js';
GBIDEEN.dinge = GGDATEN;
Object.assign(GBGRUEN.ARTEN, GBWEGGRUEN.ARTEN); // the plants of the ways, as gbau/gb_weg3d.js enters them on the page
let db = null,
  site = null,
  pflanzen = null; // their mark, as they came (ENTWLAGER.marke)
const LAUF = new Map(), // nr → rank: 3 a click waits for it, 2 drawn ahead (the pointer is on its card), 1 … a picture for the shelf
  luft = ms => new Promise(r => setTimeout(r, ms));
// it looks up for what else is asked every sixteen ms (a timer that sets the next one waits four ms each time: with one at every step half the time was waiting)
let auf = 0;
async function schau() {
  if (performance.now() - auf < 16) return;
  await luft(0);
  auf = performance.now();
}
let zeiger = 0; // the last one drawn ahead: where the pointer has moved on, the one before is given up
// a sentence that is asked for comes along as it is; anything else that cannot be sent stays on the page
function packe(B) {
  for (const q of [B, B.extra])
    for (const k of q ? Object.keys(q) : []) if (typeof q[k] === 'function' && !q[k].length) q[k] = { sagt: q[k]() };
  return B;
}
// (what stands at the brook asks the page for the brook: gb_bachufer.js; a loose thing for what its model leaves free: gg_dinge.js – it is built in no time)
const geht = typ => {
  const T = GBKAT.typ(typ);
  return T && !T.ufer && typ !== 'ding' && !/^ufer/.test(typ);
};
// the triangles of a meadow's stalks, of the tufts along a way as gb_wiese_3d.js makes them, → what can be handed over without a copy
function halme(B, tag) {
  const weg = [];
  for (const p of B.parts) {
    if (p.t !== 'halme' && p.t !== 'bausatz' && p.t !== 'gruen') continue;
    // (a kind only the page knows: it makes them itself)
    if (p.t !== 'halme' && p.liste.some(e => !GBGRUEN.ARTEN[e.art])) continue;
    const n =
      p.t === 'halme'
        ? GBWIESENBILD.netz(p, { tag: p.tag ?? tag, schnitt: p.schnitt })
        : GBBAUSATZ.netz(p.liste, { tag: p.tag ?? tag, fein: p.fein ?? 1, schnitt: p.schnitt });
    p.vorab = { tag: p.tag ?? tag, n };
    for (const a of Object.values(n)) if (ArrayBuffer.isView(a) && !weg.includes(a.buffer)) weg.push(a.buffer);
  }
  return weg;
}
async function bauten(o, sende) {
  LAUF.set(o.nr, 3);
  try {
    for (const [i, q] of o.bauten.entries()) {
      if (!LAUF.has(o.nr)) break; // stopped
      let B = null;
      try {
        B = geht(q.typ) ? GBBAU.build(q.typ, q.o) : null;
        if (B) sende({ nr: o.nr, mehr: true, i, k: 1, B: packe(B) });
      } catch (e) {
        B = null;
      }
      if (!B) sende({ nr: o.nr, mehr: true, i, k: 1, B: null });
      try {
        const weg = B ? halme(B, o.tag) : [];
        sende({ nr: o.nr, mehr: true, i, k: 0, B }, weg);
      } catch (e) {
        sende({ nr: o.nr, mehr: true, i, k: 0, B: null });
      }
      await schau();
    }
  } finally {
    LAUF.delete(o.nr);
  }
  return { nr: o.nr, ende: true };
}
// v26-zusammen: to say what a thing costs it has to be built – all of a long shelf at its first opening held the page up for a second. A garden goes first
async function preise(o, sende) {
  for (const [i, q] of o.preise.entries()) {
    while (LAUF.size) await luft(15);
    let r = null;
    try {
      if (geht(q.typ)) {
        const B = GBBAU.build(q.typ, q.solide ? GBBUDGET.solide(q.typ, q.o) : q.o),
          f = B.facts;
        r = [GBLISTE.summe(B).alles, f.lang || 0, f.breit || 0, f.grund || 0];
      }
    } catch (e) {}
    sende({ nr: o.nr, mehr: true, i, r });
    await schau();
  }
  return { nr: o.nr, ende: true };
}
let gefragt = 0, // (a newer question ends the one before; the parts of one shelf, lauf, belong together)
  einzeln = 0; // … and so with one garden alone (nur): somebody has clicked it, it goes before all the others and does not end them
const WAHL = new Map(); // nr → this part of a shelf is drawn and waits for who stays of all. In: { nr, noten: of all parts, zu: its nr }
function neu(lauf) {
  if (gefragt !== lauf) for (const f of WAHL.values()) f(null);
  gefragt = lauf;
}
let sucht = null; // what is being looked for in the store
// what a shelf depends on: the plants, this program (its name carries its mark), the plot, the question. Taken before anything is drawn
const PROGRAMM = ((globalThis.location && location.pathname) || '').split('/').pop(),
  marke = ({ antworten, info, klima, boden }) =>
    Promise.all([pflanzen, ENTWLAGER.marke(PROGRAMM, site, antworten, info, klima, boden)]).then(M => M.join(''));
async function vorschlaege(o, sende) {
  const { klima, boden, lager, lauf = o.nr, ...q } = o.vorschlaege,
    // (what is put away in the end, and where)
    DA = { karten: new Map(), reihe: null, preise: {} },
    platz = lager && !q.nur ? marke(o.vorschlaege) : null,
    // (somebody waits for the one alone: it says after every step that it goes on. What they cost comes after everything else that is drawn or built)
    allein = !!q.nur;
  let rang = allein ? 3 : 1.5,
    schritt = 0;
  if (allein) einzeln = o.nr;
  else neu(lauf);
  globalThis.GRUNDSTUECK = { ort: site.ort, klima, boden };
  LAUF.set(o.nr, rang);
  try {
    const alle = await ENTWMOTOR.lauf(
      site,
      { ...q, db },
      z => {
        if (z.reihe) LAUF.set(o.nr, (rang = allein ? 1.4 : 1.1));
        for (const k of z.karten || []) DA.karten.set(k.id, k);
        DA.reihe = z.reihe || DA.reihe;
        Object.assign(DA.preise, z.preise);
        sende({ nr: o.nr, mehr: true, ...z });
      },
      async () => {
        if (rang === 3) sende({ nr: o.nr, mehr: true, schritt: ++schritt });
        await schau();
        while (Math.max(...LAUF.values()) > rang) await luft(15);
        return allein ? einzeln === o.nr : gefragt === lauf;
      },
      // (whatever else is asked here goes on while the others are waited for)
      async () => {
        LAUF.delete(o.nr);
        const N = await new Promise(f => WAHL.set(o.nr, f));
        WAHL.delete(o.nr);
        LAUF.set(o.nr, (rang = 1.1));
        return N && ENTWMOTOR.bleiben(N);
      }
    );
    if (!alle) return { nr: o.nr, weg: true };
    LAUF.delete(o.nr); // (all is drawn: nobody waits while it is put away)
    if (platz) {
      const karten = DA.reihe.map(id => DA.karten.get(id)).filter(Boolean);
      await ENTWLAGER.leg(await platz, q.teil || [0, 1], { ...DA, karten });
    }
    return { nr: o.nr, ende: true };
  } finally {
    LAUF.delete(o.nr);
  }
}
export async function mach(o, sende) {
  const t = performance.now();
  if (o.halt) return (LAUF.delete(o.halt), { nr: o.nr, ende: true });
  if (o.eilig) return (LAUF.has(o.eilig) && LAUF.set(o.eilig, 3), { nr: o.nr, ende: true });
  if (o.bauten) return bauten(o, sende);
  if (o.preise) return preise(o, sende);
  if (o.vorschlaege) return vorschlaege(o, sende);
  if (o.vorrat) {
    neu(o.nr);
    sucht = marke(o.vorrat).then(ENTWLAGER.hole);
    return { nr: o.nr, ...(await sucht) };
  }
  if (o.noten) return (WAHL.has(o.zu) && WAHL.get(o.zu)(o.noten), { nr: o.nr, ende: true });
  if (o.bilder) {
    // (painted in one go, a tenth of a second: a shelf that is being fetched is handed out before)
    await Promise.resolve(sucht).then(() => luft(0));
    return { nr: o.nr, blatt: GBGRUEN.atlas(), wiese: GBWIESENBILD.bild() };
  }
  if (o.daten) {
    pflanzen = globalThis.caches ? ENTWLAGER.marke(o.daten) : null;
    db = GPMODEL.index(o.daten);
  }
  if (o.site) site = o.site;
  if (!o.opt) return { nr: o.nr, ms: performance.now() - t };
  LAUF.set(o.nr, o.vorab ? 2 : !o.nebenbei ? 3 : o.zeig ? 1.2 : 1);
  if (o.vorab) zeiger = o.nr;
  try {
    const S = o.opt.site || site,
      D = db;
    let weg = false,
      gewartet = 0;
    // (nobody is held up here: a garden is always drawn to its end, however slow the machine is; an idea may take its time – its clock stands while another one
    // goes first)
    const uhr = () => performance.now() - gewartet,
      sagt = o.sagt ? anteil => sende({ nr: o.nr, mehr: true, anteil }) : null,
      opt = Object.assign({ zeit: o.opt.gestalt ? 1e9 : 8000 }, o.opt, { site: S, db: D, uhr, sagt });
    const idee = await GBIDEEN.erzeugeLangsam(opt, async () => {
      const w = performance.now();
      await schau();
      if (o.vorab && zeiger !== o.nr) throw (weg = true);
      while (Math.max(...LAUF.values()) > LAUF.get(o.nr)) {
        if (o.vorab) throw (weg = true);
        await luft(15);
      }
      gewartet += performance.now() - w;
    }).catch(e => {
      if (weg) return null;
      throw e;
    });
    if (weg) return { nr: o.nr, weg: true };
    // (the places to stand of a ready-made garden: one picture by day, one in the evening)
    const blicke =
      idee && o.zeig ? o.zeig.map(z => GBIDBLICK.platz(idee, { site: S, db: D, zeig: z.zeig, sicht: z.sicht })) : null;
    const karte = idee && o.karte ? GBIDEEN.skizze(idee, S, { ...o.karte, db: D }) : undefined;
    return { nr: o.nr, idee, blicke, karte, ms: performance.now() - t };
  } finally {
    LAUF.delete(o.nr);
  }
}
if (typeof document === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function')
  self.onmessage = async e => {
    let r;
    try {
      r = await mach(e.data, (m, weg) => self.postMessage(m, weg || []));
    } catch (x) {
      r = { nr: e.data.nr, fehler: String((x && x.stack) || x) };
    }
    self.postMessage(r);
  };
