// ===================== planer: the design engine on a real property (ENTWMOTOR, pure) =====================
// Between the engine (viz3/src/entwurf/, docs/features/entwurf.md) and the program, the same on the page (grund/entwurf_ein.js) and in the worker beside it (lazy/entwurf.js, by
// planer/naht_entwurf.py): the law of the state, the climate and the soil of the place go in, a garden the program can lay comes out.
//   ENTWMOTOR.haken(site, db)      { art, abstand, licht, darf, nachsehen } for ENTWURF.zeichne       db: the plants (gplan/gplan_model.js)       climate and soil: klima/standort.js reads the packet
//   ENTWMOTOR.idee(D, site)        a design as an idea of the garden planner: { name, worte, items, pflanzen, … }, for GGIDEEN.zeigeKarte
//   ENTWMOTOR.karte(D, site)       … as a card of the shelf: { id, name, satz, warum, wunsch (what was asked for: there or no room), m2 (of lawn or meadow), wiese, stunden (a week), punkte, bild: the plan, idee }
//   ENTWMOTOR.vorab(site, { antworten, info })     before anything is drawn → { ideen: [{ id, name }] the gardens that will come, what suits the plot best first, bild: the plot of today }
//   ENTWMOTOR.lauf(site, { antworten, info, db, nur }, zeig, atem)     all of them (nur: the id of one, only that), then what they cost → true, or false when given up
//     zeig({ karten: the new and the bettered ones, rest: how many are still to come, reihe?: at the end the ids of those that stay, in the order of vorab() }), then zeig({ preise: { id: € } }) one by one
//     atem(): a pause after each step; false: stop
import { ENTBILD } from '../../entwurf/entwurf_bild.js';
import { ENTDINGE } from '../../entwurf/entwurf_dinge.js';
import { ENTFRAGEN } from '../../entwurf/entwurf_fragen.js';
import { ENTHIER } from '../../entwurf/entwurf_hier.js';
import { ENTPFLANZ } from '../../entwurf/entwurf_pflanzung.js';
import { ENTWORTE } from '../../entwurf/entwurf_worte.js';
import { ENTWURF } from '../../entwurf/entwurf.js';
import { GBBAU } from '../../gbau/gb_bau.js';
import { GBIDEEN } from '../../gbau/gb_ideen.js';
import { GBKAT } from '../../gbau/gb_katalog.js';
import { GBLASTHILF } from '../../gbau/gb_last_hilf.js';
import { GBLISTE } from '../../gbau/gb_liste.js';
import { GBPROJ } from '../../gbau/gb_projekte.js';
import { GBSZENEN } from '../../gbau/gb_szenen.js';
import { FORMENGELAENDER } from '../formen/formen_gelaender.js';
import { FORMENREIN } from '../formen/formen_rein.js';
import { ERDE } from '../formen/formen_typen.js';
import { RECHT } from '../klima/recht.js';
import { STANDORT } from '../klima/standort.js';
import { ENTWHANG } from './entw_hang.js';
import { ENTWLAGE } from './entw_lage.js';
import { ENTWSTUFEN } from './entw_stufen.js';
export const ENTWMOTOR = (() => {
  function haken(site, db) {
    const art = id => (db && db.byId.get(id)) || null,
      // (the plant adviser of the garden counts with one distance for each kind, however high it is drawn)
      recht = db && ENTWLAGE.recht(db, site.land),
      berater = (recht && recht.legal) || new Map();
    return {
      art,
      // how far from the border: the state's law for the plant's own kind (a hedge: from its side, where the law measures there), a careful rule where it says nothing
      abstand(hoehe, was, id, breit) {
        const p = art(id),
          q =
            was === 'hecke'
              ? RECHT.hecke(site.land, hoehe)
              : p
                ? RECHT.abstand(site.land, p.nachbarrecht, { hoehe })
                : null,
          g = p && berater.get(p.nachbarrecht);
        return q
          ? Math.max(
              q.m * (was === 'hecke' && q.doppelt && site.feld ? 2 : 1) + (q.seite ? (breit || 0) / 2 : 0),
              (g && g.abstand_m) || 0
            )
          : ENTPFLANZ.abstandAllgemein(hoehe);
      },
      // hours of sun it asks for, as the engine counts them (some fourteen in May): the plant adviser wants half the day for what needs full sun, a fifth for all that bears no deep shade
      licht(id) {
        const l = (art(id) || {}).licht || [];
        return !l.length || l.includes('schatten') ? 0 : l.length === 1 && l[0] === 'sonne' ? 8 : 3.5;
      },
      // the plant adviser itself looks at a planting
      // (alles: also that a fruit tree finds nobody to pollinate it – the engine's own orchard sees to that itself. V59: the garden that is laid out measures its trees a little larger than
      // the plot the engine was given: in Falko's forest garden two shrubs stood in 83 % shade where 80 are allowed, V65: in Schiller's garden an apple in 54 where 50 are)
      nachsehen: (P, alles) =>
        recht
          ? GBIDEEN.pruefe({ items: [], pflanzen: P }, site, recht, { dunkel: 0.72, sonne: 0.44 }).filter(w => !w.ok && w.art === 'pflanze' && (alles || w.k !== 'befruchter')).map(w => ({ k: w.k, i: w.i })) // prettier-ignore
          : [],
      // does it suit climate and soil?
      darf(id) {
        const p = art(id),
          u = p && STANDORT.urteil(p);
        return !u || u.passt !== 'nein';
      },
      // … and does it feel at home here? null: nobody knows
      gern(id) {
        const p = art(id),
          u = p && STANDORT.urteil(p);
        return u ? u.passt === 'ja' : null;
      },
    };
  }
  // level ground knows what it moves and which walls it needs: measured as in the draft (grund/formen/formen_boden.js), so its price is the right one from the start
  function erde(E, site, dinge, land = ENTWLAGE.hoehe(site), merke) {
    if (!E.length) return E;
    const K = FORMENREIN.aus(
      E.map((it, i) => ({ ...it, id: i + 1, o: GBKAT.opts(it.typ, it.o) || it.o })),
      land,
      { bleibt: site.buildings.map(b => b.foot), wege: FORMENREIN.seitwege([...E, ...dinge]), merke }
    );
    const wehren = FORMENGELAENDER.wehren(dinge),
      gehbar = FORMENGELAENDER.gehbar(dinge);
    E.forEach((it, i) => (it.o.erd = ERDE.miss(K, i, it, wehren, gehbar)));
    return E;
  }
  // what one is offered takes the snow and the storm: a hut comes with the anchors and the timbers the test of the building kit asks for (they are in its price)
  // (V65: and the pergola on a slab)
  const HUETTE = /^(schuppen|laube|sauna|pulthaus|gewaechshaus|pergola)$/,
    FEST = new Map(); // kind and measures → what it lacks as it is
  function fest(it) {
    if (!HUETTE.test(it.typ)) return it;
    const o = GBKAT.opts(it.typ, it.o) || it.o,
      k = JSON.stringify([it.typ, it.o]);
    if (!FEST.has(k)) {
      const P = GBLASTHILF.plan(it.typ, o);
      FEST.set(k, (P && P.patch && P.patch.stark) || null);
    }
    const stark = FEST.get(k);
    return stark ? { ...it, o: { ...it.o, stark: { ...(it.o.stark || {}), ...stark } } } : it;
  }
  // the plants of a ready-made corner meet those of the garden here for the first time: what would stand in their shade or grow into them stays away, and an apple that is left without
  // a second one becomes a tree that needs none. A fruit tree of the garden that has lost its sun to a corner becomes one that bears with less
  function vertraegt(P, sieh, art) {
    for (let r = 0; sieh && r < 3; r++) {
      const weg = new Set(),
        statt = new Map();
      for (const w of sieh(P, true)) {
        if (w.k === 'weg') continue;
        const I = (w.i || []).filter(i => P[i]),
          E = I.filter(i => /^ent-ecke/.test(P[i].st));
        // (… wherever it stands: its partner may have been the one that gave way)
        if (w.k === 'befruchter') for (const i of E.length ? E : I.filter(i => /baum/.test((art(P[i].id) || {}).schicht || ''))) statt.set(i, 'quitte'); // prettier-ignore
        else if (E.length) for (const i of E) weg.add(i);
        else if (w.k === 'licht') for (const i of I) /baum/.test((art(P[i].id) || {}).schicht || '') ? statt.set(i, 'kornelkirsche') : weg.add(i); // prettier-ignore
      }
      if (!weg.size && !statt.size) break;
      P = P.flatMap((p, i) => (weg.has(i) ? [] : [statt.has(i) ? { ...p, id: statt.get(i) } : p]));
    }
    return P;
  }
  // the ready-made corners with all that belongs to them; level ground where the plot falls, steps in its ways (they come before what stands on them)
  function idee(D, site) {
    const I = ENTDINGE.idee(D, { kat: GBKAT.typ, szenen: GBSZENEN });
    const o = (D.wunsch && D.wunsch.o) || {};
    I.pflanzen = vertraegt(I.pflanzen, o.nachsehen, o.art || (() => null));
    // (a page that cannot shape its ground yet – Falko's own garden – gets the garden as the land lies)
    if (!GBKAT.typ('boden-eben')) return { ...I, eben: [], items: I.items.map(fest) };
    const eben = ENTWHANG.ebenen(
        I.items,
        site,
        GBIDEEN.bau,
        D.flaechen.filter(f => f.eben && f.P)
      ).map(q => (D.K.mauer && q.typ === 'boden-eben' ? { ...q, o: { ...q.o, mauer: D.K.mauer } } : q)),
      gel = !D.W.stufenlos ? 'aus' : /^(ernte|wild)$/.test(D.K.form || D.K.id) ? 'holz' : 'stahl',
      land = ENTWLAGE.hoehe(site),
      merke = FORMENREIN.merke(),
      boden = erde([...eben, ...ENTWSTUFEN.lege(I.items, eben, site, land, gel, D.K.mauer, merke)], site, I.items, land, merke); // prettier-ignore
    return { ...I, eben: boden, items: [...boden, ...ENTWHANG.anMauern(I.items, boden).map(q => fest(ofen(q, site)))] };
  }
  // in seven states a small building is free of a permit only without a fireplace (klima/recht_bauten.js): there the sauna one is offered runs on current (gbau/gb_sauna.js)
  const ofen = (it, site) =>
    /^sauna/.test(it.typ) && !it.o.ofen && (site.formen || site.ring) && RECHT.frei(site.land, 'schuppen', { feuer: true }).gruende.length // prettier-ignore
      ? { ...it, o: { ...it.o, ofen: 'strom' } }
      : it;
  function karte(D, site) {
    const I = idee(D, site),
      z = D.guete.zahlen;
    return {
      id: D.K.id,
      name: I.name,
      satz: D.text.idee,
      warum: ENTHIER.satz(D), // what is special about it on this plot
      gruende: D.text.warum, // why everything lies where it lies: for the window and for the garden on paper
      wunsch: D.guete.wuensche,
      m2: Math.round(z.offen),
      wiese: !!(D.raum.mitte && D.raum.mitte.art === 'wiese'),
      stunden: z.stundenWoche,
      punkte: D.guete.punkte,
      bild: ENTBILD.plan(D, { ...KARTE, fragment: 'r-' + D.K.id }),
      idee: I,
    };
  }
  // the picture on a card
  const KARTE = { b: 300, namen: false, umfeld: 1.2, form: 4 / 3 };
  function vorab(site, { antworten, info } = {}) {
    const L = ENTWURF.lies(site, info || {});
    return {
      ideen: ENTWURF.liste(L, antworten || {}).map(a => ({ id: a.K.id, name: ENTWORTE.T(a.K.name) })),
      bild: ENTBILD.heute(L, { ...KARTE, fragment: 'r-heute' }),
      wo: ENTFRAGEN.fuer(L).some(f => f.id === 'wo'), // a house parts garden and street: „Nur der Garten“ makes sense
    };
  }
  // teil [i, n]: this part of the shelf alone. It says first how much there is to do ({ rest, von }), at the end what its gardens are worth ({ noten }), and waits for who stays: wahl() →
  // ids of the whole shelf, null: nobody wants to know any more
  async function lauf(site, { antworten, info, db, nur, teil } = {}, zeig, atem = async () => true, wahl = null) {
    const g = ENTWURF.alle(ENTWURF.lies(site, info || {}), antworten || {}, { ...haken(site, db), nur, teil }),
      DA = new Map(), // design → its card is out
      KARTEN = new Map();
    let reihe = null;
    while (!reihe) {
      if ((await atem()) === false) return false;
      const s = g.next(),
        L = s.done ? s.value : s.value.D;
      if (!L) {
        if (s.value.von) zeig(s.value);
        continue;
      }
      const neu = L.filter(D => DA.get(D.K.id) !== D);
      for (const D of neu) DA.set(D.K.id, D);
      const karten = neu.map(D => karte(D, site));
      for (const k of karten) KARTEN.set(k.id, k);
      if (!s.done) {
        if (karten.length || teil) zeig({ karten, rest: s.value.rest });
      } else if (teil) {
        zeig({ karten, rest: 0, noten: L.map(D => ({ id: D.K.id, platz: D.eignungPlatz, punkte: D.guete.punkte, eignung: D.eignung })) }); // prettier-ignore
        if (!(reihe = await wahl())) return false;
        zeig({ reihe });
      } else zeig({ karten, rest: 0, reihe: (reihe = L.map(D => D.K.id)) });
    }
    // what they cost: each thing has to be built for that (half a second for a garden), so it comes when all plans are there. What stands in several gardens is built once
    const EUR = new Map();
    for (const id of reihe) {
      if (!KARTEN.has(id)) continue; // (drawn in another part)
      let eur = 0;
      for (const it of KARTEN.get(id).idee.items) {
        const k = it.typ + JSON.stringify(it.o);
        if (!EUR.has(k)) {
          if ((await atem()) === false) return false;
          EUR.set(k, GBLISTE.summe(GBBAU.build(it.typ, it.o)).alles);
        }
        eur += EUR.get(k);
      }
      eur += GBPROJ.pflanzSumme(KARTEN.get(id).idee.pflanzen, db).eur; // (V64: its trees and shrubs)
      zeig({ preise: { [id]: Math.round(eur) } });
    }
    return true;
  }
  // the marks of all parts of a shelf → who stays, in their order: the same as ENTWURF.alle chooses from one
  function bleiben(noten) {
    const A = noten.slice().sort((a, b) => a.platz - b.platz).map(q => ({ ...q, guete: { punkte: q.punkte } })), // prettier-ignore
      gut = ENTWURF.auswahl(A);
    return A.filter(q => gut.includes(q)).map(q => q.id);
  }
  return { haken, idee, karte, vorab, lauf, bleiben };
})();
