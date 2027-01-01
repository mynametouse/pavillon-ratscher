// ===================== feat/garten-listen: year and state of every planned thing, the project list by year (GBPROJ, pure) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Projektliste mit Jahr und Stand (Idee – geplant – gebaut) und ein Jahres-Regler 2026 → 2040:
// Bauten erscheinen in ihrem Jahr, Bäume wachsen, Holz vergraut.“ The garden is built over years, with own wood and own hands – the list
// says what comes when and what it costs per year.
// A planned thing keeps its year and state in its options (gbau/gb_katalog.js opts() lets both through, so they survive every change,
// undo, the drafts and the saved plan pav-gbau-v1): o.jahr – an integer year, missing: the current year; o.stand – 'idee' | 'geplant' |
// 'gebaut', missing: 'geplant'. Plants have their planting year already (gplan: it.jahr) and are in the ground or planned.
//   GBPROJ.jahrOf(it, heute), standOf(it), weiter(stand)   year, state, the state after a click (Idee → geplant → gebaut → Idee)
//   GBPROJ.arbeit(B)                                        hours of work for one thing – an estimate, rules of thumb in STD below
//   GBPROJ.pflanzSumme(L, db)                               { n, eur } of a list of them ([{ id }])
//   GBPROJ.pflanzEur(p)                                     rough price of one plant with its protection – an estimate, PFLANZE below
//   GBPROJ.jahre(items, plants, { heute, von, bis })        the project list by year with sums (shape at the function)
//   GBPROJ.text(L, o)                                       the project list as text (copy, print)
//   GBPROJ.gleiche(rows), malName(row)                      the same thing several times over as one row (v25-stimmig), „8 × Gemähter Pfad“
//   GBPROJ.raeumen(best)                                    { min, satz } what is to be cleared away first (v25-stimmig), or null
//   GBPROJ.etappen(items, id)                               [[ids], [ids], [ids]] a good order over three years (v25-stimmig); id: a thing at the first place
// garten-umbau2 (night of 15./16.12.2026): the jobs of a draft's rebuilding of buildings of today – „Bungalow neu decken“ – stand in
// the list like the planned things, with year, state, cost and hours (o.umbau of jahre: gbau/gb_umbau_rein.js jobs).
import { GBBDAT } from './gb_budget_daten.js'; // natur-budget
import { TIERE2 } from './gb_mehr_tierchen.js'; // natur-tierchen
import { GBBAU } from './gb_bau.js';
import { GBLISTE } from './gb_liste.js';
import { GBUFER } from './gb_bachufer.js'; // natur-bach
import { GBFORM } from './gb_form.js'; // v25-stimmig
export const GBPROJ = (() => {
  const VON = 2026,
    BIS = 2040;
  const STAND = ['idee', 'geplant', 'gebaut'];
  const NAME = { idee: 'Idee', geplant: 'geplant', gebaut: 'gebaut' };
  const okJahr = v => Number.isInteger(v) && v >= 2000 && v <= 2100;
  const jahrOf = (it, heute) => (it && it.o && okJahr(it.o.jahr) ? it.o.jahr : heute);
  const standOf = it => (it && it.o && STAND.includes(it.o.stand) ? it.o.stand : 'geplant');
  const weiter = s => STAND[(STAND.indexOf(STAND.includes(s) ? s : 'geplant') + 1) % 3];
  const de = GBLISTE.de;
  // ---------------- work: hours (person-hours) to build it oneself – an estimate ----------------
  // Rules of thumb (our estimate, not a measurement): makers of garden-house kits give two people 2–4 days for 7–9 m² from prepared parts;
  // sawn from one's own wood, cut and joined by hand it takes two to three times as long – about 12 hours per m² of floor (porch
  // included); a glass house less (no cladding, no lining), a sauna more (lining, insulation, stove). Open buildings on posts about 5 h per
  // m² of roof. Small things a fixed time each; areas per m² (lawn: dig, level, sow; paving with its bed about 1,5 h/m²); hedges and fences
  // per metre. A first idea of the effort per year, not a schedule.
  const STD = {
    haus: 12,
    glas: 9,
    sauna: 14,
    offen: 5,
    hochbeet: 8,
    kompost: 6,
    feuerstelle: 6,
    badezuber: 5,
    sitzplatz: 10,
    dusche: 8,
    wassertank: 3,
    gartenbank: 6,
    schaukel: 12,
    sandkasten: 6,
    rosenbogen: 3,
    fruehbeet: 5,
    grill: 14,
    insektenhotel: 4,
    ...TIERE2.STUNDEN, // natur-tierchen
    // per m²
    holzdeck: 2.5,
    rasen: 0.15,
    wiese: 0.12,
    gemuese: 0.4,
    stauden: 0.5,
    kies: 0.6,
    platten: 1.5,
    teich: 2.5,
    // garten-wasser (V21f)
    'teich-rund': 2.5,
    'teich-lang': 2.5,
    teichfrei: 2.5,
    wasserlauf: 3,
    'wasserlauf-frei': 3.5, // planer-gutachten: a third of a ton of stone for every metre, and each basin level
    quellstein: 3.5, // garten-wasser2: dig in the basin, set the stone with two people, hose, pebbles
    // garten-wasser2, per m² of their place: a weir step about 3 h, a footbridge of 2 m about 10 h, a stepping stone half an hour
    staustufe: 4,
    holzsteg: 6,
    trittsteine: 1.4,
    mulchweg: 0.3,
    // natur-flaechen, per m² of their real area
    'beet-frei': 0.7,
    'wiese-frei': 0.15,
    'huegel-frei': 0.35,
    'teich-frei': 2.8,
    'platz-frei': 1.6,
    'rasen-frei': 0.2,
    ...GBUFER.STUNDEN, // natur-bach, per m² of their place
    // per metre
    hecke: 0.6,
    wildhecke: 0.8,
    zaun: 1.2,
    sichtschutz: 1.8,
    // garten-zaeune (V21e), per metre – the gates: a day for the single one, two for the pair (o.w × this)
    maschendraht: 0.5,
    stabmatte: 0.6,
    jaegerzaun: 0.7,
    lattenzaun: 1.5,
    koppelzaun: 0.6,
    weidenzaun: 2.5,
    gartentor: 6,
    einfahrtstor: 5,
  };
  // v25-praxis: the list said „etwa 43 Std.“ for the shed for which the crew's timetable says „allein 15 Tage“. Both now speak of the same work, that of the work
  // plan step by step (gbau/gb_werk.js, GBTRUPP.arbeit: the hours of one person). For the buildings it runs along a straight line over the floor area
  // [hours, hours per m²] – worked out for four sizes of every type, within 6 % of the plan; the unit test v25_praxis checks it. Small things ask their plan.
  const PLAN = {
    laube: [119, 7.1],
    'laube-veranda': [136, 5.6],
    pulthaus: [111, 6.2],
    kubus: [116, 6],
    blockhaus: [97, 6.2],
    schuppen: [89, 8.8],
    sauna: [138, 9],
    'sauna-veranda': [150, 6.9],
    gewaechshaus: [107, 3.9],
    orangerie: [118, 4.4],
    pergola: [52, 0.6],
    sitzpavillon: [76, 2.9],
    'anbau-vordach': [47, 4.4],
    'anbau-veranda': [80, 3.9],
    'anbau-raum': [102, 6.6],
    'anbau-wintergarten': [93, 4.2],
    holzlager: [58, 4.6],
    schaeferwagen: [159, 0],
    jurte: [81, 0],
    rundhaus: [359, 0],
    teehaus: [262, 0],
    baumhaus: [261, 0],
    'fass-sauna': [83, 0],
  };
  // v25-praxis: a path or a place by its surface, hours of one person per m² with spade and barrow (assumed). 20 cm dug out and wheeled away, gravel wheeled in and tamped
  // is two thirds of an hour; bark on fleece half of that, slabs, planks and slices of wood laid one by one a good hour more. It was the same for grass and for stone
  // (v65-dinge: paving says its hours itself, they hang on what it has to carry – B.extra.std, gbau/gb_pflaster.js bau)
  const BELAG = {
    'weg-frei': { kies: 0.7, splitt: 0.7, mulch: 0.3, platten: 1.6, tritt: 0.5, gras: 0.1, bohlen: 2, hirnholz: 2.2 },
    'platz-frei': { kies: 0.75, splitt: 0.75, platten: 1.7, holz: 2.2 },
  };
  const PLANSTD = new Map(),
    EXT = { std: null }; // std(B): the hours of its work plan – handed in by gbau/gb_werk.js
  function arbeit(B) {
    if (!B || !B.facts) return 0;
    const f = B.facts,
      o = B.o,
      typ = B.typ;
    let h;
    // v25-praxis
    if (PLAN[typ]) {
      h = PLAN[typ][0] + PLAN[typ][1] * (f.grund || o.w * o.d);
      return Math.max(1, Math.round(h + (B.list ? GBBDAT.stunden(B.list) : 0)));
    }
    if (EXT.std && !f.linie && !(B.extra && B.extra.std)) {
      const k = typ + JSON.stringify(o);
      if (!PLANSTD.has(k)) {
        if (PLANSTD.size > 2000) PLANSTD.clear(); // (v26-haerte: more than a plan holds)
        PLANSTD.set(k, EXT.std(B) || 0);
      }
      if (PLANSTD.get(k) > 0) return Math.max(1, Math.round(PLANSTD.get(k)));
    }
    // echt-bauen gelaende: the hours of its own work plan (kept: the plan is not worked out twice for the same thing) – natur-spass: too
    if ((f.gel || f.spass) && B.werk) {
      const k = typ + JSON.stringify(o);
      if (!PLANSTD.has(k)) {
        if (PLANSTD.size > 2000) PLANSTD.clear();
        const W = B.werk(); // (natur-spass: null where the kit's crew module is not loaded)
        PLANSTD.set(k, W ? W.schritte.reduce((s, q) => s + (q.minuten * q.leute) / 60, 0) : STD[typ] || 12);
      }
      h = PLANSTD.get(k);
    } else if (f.geschlossen)
      h = f.grund * (f.feuer ? STD.sauna : f.glas ? STD.glas : STD.haus) + (f.feuer ? 10 : 0) + (o.veranda > 0 ? 6 : 0);
    else if (f.kind === 'offen') h = Math.max(12, f.grund * STD.offen);
    else if (B.extra && B.extra.std)
      h = B.extra.std; // natur-linien: a hedge, a fence, a wall along a curve says it itself
    else if (f.linie) h = o.w * (STD[typ] || 1);
    else if (f.flaeche || typ === 'holzdeck')
      h = (B.foot.form ? f.grund : o.w * o.d) * ((BELAG[typ] && BELAG[typ][o.belag]) || STD[typ] || 0.3); // natur-flaechen: a free form's area
    else h = STD[typ] || 6;
    if (B.list) h += GBBDAT.stunden(B.list); // natur-budget: base, shutters, insulation … take their time
    return Math.max(1, Math.round(h));
  }
  // v25-stimmig: small things of today that give way in the draft leave a little work before anything else (guide values in minutes): one sentence, or null
  const RAEUM = {
    'h:pflanzloecher': ['die zwei Pflanzlöcher verfüllen', 20],
    'h:kram': ['Planen, Säcke und Baureste wegräumen', 150], // (v26-stimmig: werk/platz_kram.js)
    'h:feuerstelle': ['die alte Feuerstelle einebnen und einsäen', 60],
    'h:waesche': ['die Wäschestange herausnehmen', 30],
    'h:tank': ['den Wassertank umsetzen', 30],
    'h:bretter': ['den Bretterstapel unters Dach räumen', 60],
    'h:liegestuhl': ['den Liegestuhl wegräumen', 5],
  };
  function raeumen(best) {
    const L = Object.keys(RAEUM)
      .filter(k => best && best[k] && best[k].weg)
      .map(k => RAEUM[k]);
    if (!L.length) return null;
    const min = L.reduce((s, v) => s + v[1], 0),
      std = Math.round(min / 30) / 2,
      n = L.map(v => v[0]),
      was = n.length > 1 ? n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] : n[0];
    return {
      min,
      satz: `Zuerst aufräumen: ${was}, etwa ${min < 50 ? min + ' Minuten' : std === 1 ? 'eine Stunde' : de(std, std % 1 ? 1 : 0) + ' Stunden'}.`,
    };
  }
  // v25-stimmig: nobody builds a garden in one summer. A good order: first what needs time and what moves earth – hedges, water, mounds, walls – with the main path
  // and one place to sit, so that there is something to enjoy; then the other ways, places and houses; at last beds, meadows and lights, when no barrow rolls over
  // them any more. (Trees are planted in the first year anyway, they need the longest.)   items: [{ it, B }] as jahre() takes them
  const ZUERST = /^(hecke|wildhecke|teich|huegel|mauer|trockenmauer|hangterrasse|wasserlauf|staustufe|quellstein)/,
    ZULETZT = /^(beet|stauden|wiese|rasen|gemuese|rosenbogen|insektenhotel|ding$)/;
  function etappen(items, id = 0) {
    const L = items.filter(e => e && e.it && e.B),
      um = e => GBFORM.welt(e.it, e.B.foot.form),
      platz = L.filter(e => /^platz/.test(e.it.typ) && e.B.foot && e.B.foot.form).map(e => ({ e, U: um(e), auf: [] })),
      wo = new Map(platz.map(p => [p.e.it.id, p]));
    for (const e of L) {
      if (e.B.foot && e.B.foot.form) continue;
      const p = platz.find(q => GBFORM.abstand(q.U, e.it.x, e.it.y) > -0.8);
      if (p) {
        p.auf.push(e);
        wo.set(e.it.id, p);
      }
    }
    // the place a ready-made garden is about (its seat: id), else the first one with things on it
    let erster = wo.get(id) || platz.find(p => p.auf.length > 1) || platz[0] || null;
    if (!erster) {
      // (a hammock between two trees needs no paving: the first loose thing and what stands beside it)
      const d = L.find(e => e.it.typ === 'ding');
      erster = { auf: d ? L.filter(e => e.it.typ === 'ding' && Math.hypot(e.it.x - d.it.x, e.it.y - d.it.y) < 3) : [] };
      for (const e of erster.auf) wo.set(e.it.id, erster);
    }
    const weg = L.filter(e => e.it.typ === 'weg-frei' && e.it.o.f).sort(
        (a, b) => (b.it.o.f.b || 0) - (a.it.o.f.b || 0) || b.B.facts.grund - a.B.facts.grund
      )[0],
      J = [[], [], []];
    for (const e of L) {
      const p = wo.get(e.it.id);
      J[ZUERST.test(e.it.typ) || e === weg || (p && p === erster) ? 0 : !p && ZULETZT.test(e.it.typ) ? 2 : 1].push(
        e.it.id
      );
    }
    return J;
  }
  // ---------------- plants: a rough price at the nursery with what protects them – an estimate ----------------
  // Guide values 2026 (our estimate from nursery price lists): fruit tree half or full standard about 45 €, small tree 30 €, shrub and
  // climber 14 €, perennial 4 €, ground cover 3 €, bulb or root 2 €; vole basket 6 €, stake with tie 6 €, browse guard and trunk guard
  // 4 € each, frost fleece 5 €.
  const PFLANZE = { baum: 45, kleinbaum: 30, strauch: 14, kletter: 14, kraut: 4, boden: 3, wurzel: 2 };
  const SCHUTZ = { wuehlmauskorb: 6, pfahl: 6, verbissschutz: 4, stammschutz: 4, frostschutz: 5 };
  function pflanzEur(p) {
    if (!p) return 0;
    let e = PFLANZE[p.schicht] || 10;
    for (const s of p.schutz || []) e += SCHUTZ[s] || 0;
    return e;
  }
  // V64: what a list of plants comes to, [{ id }] with the planner's plants (gplan/gplan_model.js) → { n, eur }. The bar, the comparison of the drafts, the cards and „Dein Geld“ ask here; the paper
  // and „Projekte“ had counted the trees, these had not
  function pflanzSumme(L, db) {
    const S = { n: 0, eur: 0 };
    for (const q of L || []) {
      const p = db && db.byId ? db.byId.get(q.id) : null;
      if (!p) continue;
      S.n++;
      S.eur += pflanzEur(p);
    }
    return S;
  }
  const leer = () => ({ n: 0, alles: 0, eigen: 0, holzEur: 0, m3: 0, std: 0 });
  const plus = (S, d) => {
    S.n++;
    S.alles += d.alles;
    S.eigen += d.eigen;
    S.holzEur += d.holzEur;
    S.m3 += d.m3;
    S.std += d.std;
  };
  // items: [{ id, typ, o, B? }] (B: the construction – built here when missing); plants: [{ i, jahr, fest, p, name? }] (fest: in the
  // ground or being planted; p: the plant's record with schicht, schutz). o: { heute (the current year), von, bis (the years listed),
  // umbau (garten-umbau2: the jobs of the draft's rebuilding [{ key, was, name, zusatz, jahr, stand, eur, std }]) }.
  //   row of a job: { art: 'umbau', key, was, name, jahr, stand, alles, eigen (= alles: bought), holzEur: 0, m3: 0, std } – among the
  //   things of its year and in their sums; umbauN counts them (per year and in gesamt)
  // → { heute, von, bis,
  //     jahre: [{ jahr, dinge: [row], pflanzen: [plant row], summe, offen, ideen, gebaut, pflanzEur, pflanzN }] for every year von … bis,
  //     frueher, spaeter: the same for things before von and after bis (null when there are none),
  //     gesamt: { summe, offen, ideen, gebaut, pflanzEur, pflanzN },
  //     ansteht: [row | plant row] – what this year asks for: things of this year or overdue ones not yet built, plants of this year or
  //              overdue ones not yet in the ground }
  //   row: { art: 'bau', id, typ, name, jahr, stand, alles, eigen, holzEur, m3, std }   (alles, eigen, holzEur, m3: GBLISTE.summe)
  //   plant row: { art: 'pflanze', i, id, name, jahr, fest, eur }
  // summe: every thing of the year; offen: those still to build ('geplant'); ideen; gebaut – each { n, alles, eigen, holzEur, m3, std }.
  function jahre(items, plants, o = {}) {
    const heute = okJahr(o.heute) ? o.heute : VON,
      von = okJahr(o.von) ? o.von : VON,
      bis = okJahr(o.bis) && o.bis >= von ? o.bis : BIS;
    const neu = jahr => ({
      jahr,
      dinge: [],
      pflanzen: [],
      summe: leer(),
      offen: leer(),
      ideen: leer(),
      gebaut: leer(),
      pflanzEur: 0,
      pflanzN: 0,
      umbauN: 0,
    });
    const J = [];
    for (let y = von; y <= bis; y++) J.push(neu(y));
    const R = { heute, von, bis, jahre: J, frueher: null, spaeter: null, gesamt: neu(0), ansteht: [] };
    const fach = y =>
      y < von
        ? R.frueher || (R.frueher = neu(von - 1))
        : y > bis
          ? R.spaeter || (R.spaeter = neu(bis + 1))
          : J[y - von];
    for (const it of items || []) {
      const B = it.B || GBBAU.build(it.typ, it.o || {});
      if (!B) continue;
      const S = GBLISTE.summe(B),
        jahr = jahrOf(it, heute),
        stand = standOf(it),
        row = {
          art: 'bau',
          id: it.id,
          typ: it.typ,
          name: B.facts.name,
          jahr,
          stand,
          alles: S.alles,
          eigen: S.eigen,
          holzEur: S.holzEur,
          m3: S.m3,
          std: arbeit(B),
        },
        F = fach(jahr),
        teil = stand === 'idee' ? 'ideen' : stand === 'gebaut' ? 'gebaut' : 'offen';
      F.dinge.push(row);
      for (const T of [F, R.gesamt]) {
        plus(T.summe, row);
        plus(T[teil], row);
      }
      if (stand === 'geplant' && jahr <= heute) R.ansteht.push(row);
    }
    // garten-umbau2: the jobs of the draft's rebuilding
    for (const j of o.umbau || []) {
      if (!j || !j.key) continue;
      const jahr = okJahr(j.jahr) ? j.jahr : heute,
        stand = STAND.includes(j.stand) ? j.stand : 'geplant',
        eu = Number.isFinite(j.eur) ? j.eur : 0,
        row = {
          art: 'umbau',
          key: j.key,
          was: j.was,
          name: j.name + (j.zusatz ? ' (' + j.zusatz + ')' : ''),
          jahr,
          stand,
          alles: eu,
          eigen: eu,
          holzEur: 0,
          m3: 0,
          std: Number.isFinite(j.std) ? j.std : 0,
        },
        F = fach(jahr),
        teil = stand === 'idee' ? 'ideen' : stand === 'gebaut' ? 'gebaut' : 'offen';
      F.dinge.push(row);
      for (const T of [F, R.gesamt]) {
        plus(T.summe, row);
        plus(T[teil], row);
        T.umbauN++;
      }
      if (stand === 'geplant' && jahr <= heute) R.ansteht.push(row);
    }
    for (const q of plants || []) {
      if (!q || !q.p) continue;
      const jahr = okJahr(q.jahr) ? q.jahr : heute,
        row = {
          art: 'pflanze',
          i: q.i,
          id: q.p.id,
          name: q.name || q.p.name,
          jahr,
          fest: !!q.fest,
          eur: pflanzEur(q.p),
        },
        F = fach(jahr);
      F.pflanzen.push(row);
      for (const T of [F, R.gesamt]) {
        T.pflanzN++;
        T.pflanzEur += row.eur;
      }
      if (!row.fest && jahr <= heute) R.ansteht.push(row);
    }
    const ord = { idee: 2, geplant: 0, gebaut: 1 };
    for (const F of [...J, R.frueher, R.spaeter])
      if (F) {
        F.dinge.sort((a, b) => ord[a.stand] - ord[b.stand] || b.alles - a.alles || (a.id || 0) - (b.id || 0));
        F.pflanzen.sort((a, b) => a.name.localeCompare(b.name, 'de') || a.i - b.i);
      }
    // (things first, then the rebuild's jobs, then the plants)
    const rang = { bau: 0, umbau: 1, pflanze: 2 };
    R.ansteht.sort((a, b) => a.jahr - b.jahr || rang[a.art] - rang[b.art]);
    return R;
  }
  // v25-stimmig: the same thing several times over is one line – eight mown paths are one job, four hazels one planting. rows as jahre()
  // makes them → one row per kind, name, year and state, with the sums and mehr: [the rows], where the first of them stood
  function gleiche(rows) {
    const M = new Map(),
      A = [];
    for (const r of rows) {
      const k = r.art === 'umbau' ? A.length : [r.art, r.name, r.jahr, r.stand || !!r.fest].join('|'),
        g = M.get(k);
      if (g) {
        g.mehr.push(r);
        for (const q of ['alles', 'eigen', 'holzEur', 'm3', 'std', 'eur']) if (q in g) g[q] += r[q];
      } else {
        A.push({ ...r, mehr: [r] });
        M.set(k, A[A.length - 1]);
      }
    }
    return A;
  }
  // „8 × Gemähter Pfad“
  const malName = r => (r.mehr && r.mehr.length > 1 ? r.mehr.length + ' × ' : '') + r.name;
  // the years that have something (with the current one always), in order – what a list shows
  const belegt = R =>
    [R.frueher, ...R.jahre, R.spaeter].filter(F => F && (F.dinge.length || F.pflanzen.length || F.jahr === R.heute));
  const eur = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, '.') + ' €';
  // one line of sums: „1.230 € gekauft · 640 € mit eigenem Holz · 0,8 m³ Holz · etwa 40 Std.“
  const summeText = S =>
    S.n
      ? `${GBLISTE.eigenes(S) ? `${eur(S.alles)} gekauft · ${eur(S.eigen)} mit eigenem Holz` : eur(S.alles)} · ${de(S.m3, 2)} m³ Holz · etwa ${Math.round(S.std)} Std.`
      : 'nichts';
  const fachName = (R, F) =>
    F === R.frueher
      ? 'vor ' + R.von
      : F === R.spaeter
        ? 'nach ' + R.bis
        : String(F.jahr) + (F.jahr === R.heute ? ' (dieses Jahr)' : '');
  // the project list as text: per year the things with state and cost, the plants, the sums; o: { datum, titel }
  function text(R, o = {}) {
    const L = [(o.titel || 'Projekte nach Jahren – Garten bei Ratscher') + (o.datum ? ', ' + o.datum : ''), ''];
    for (const F of belegt(R)) {
      L.push(fachName(R, F));
      for (const r of gleiche(F.dinge))
        L.push(
          `  ${NAME[r.stand].padEnd(8)} ${malName(r)} – ${GBLISTE.eigenes(r) ? `${eur(r.alles)} gekauft, ${eur(r.eigen)} mit eigenem Holz` : eur(r.alles)}, etwa ${r.std} Std.`
        );
      for (const r of gleiche(F.pflanzen))
        L.push(`  ${(r.fest ? 'gepflanzt' : 'pflanzen').padEnd(8)} ${malName(r)} – etwa ${eur(r.eur)}`);
      if (!F.dinge.length && !F.pflanzen.length) L.push('  nichts geplant');
      if (F.summe.n)
        L.push(
          (F.umbauN ? (F.umbauN < F.summe.n ? '  Bauten und Umbau: ' : '  Umbau: ') : '  Bauten: ') +
            summeText(F.summe) +
            (F.ideen.n ? ` (davon Ideen ${eur(F.ideen.alles)})` : '')
        );
      if (F.pflanzN) L.push(`  Pflanzen: ${F.pflanzN}, etwa ${eur(F.pflanzEur)}`);
      L.push('');
    }
    const G = R.gesamt;
    L.push(
      'Zusammen: ' +
        summeText(G.summe) +
        (G.pflanzN ? `; ${G.pflanzN} ${G.pflanzN === 1 ? 'Pflanze' : 'Pflanzen'}, etwa ${eur(G.pflanzEur)}` : '')
    );
    L.push(
      'Kosten: grobe Richtwerte 2026 für Material ohne Arbeit (Holz- und Materialliste); Pflanzen mit Schutz nach Baumschul-Preislisten geschätzt. Arbeitsstunden: geschätzte Faustwerte für den Selbstbau – kein Zeitplan.'
    );
    return L.join('\n');
  }
  return {
    EXT, // v25-praxis
    eigenes: GBLISTE.eigenes, // is „mit eigenem Holz“ worth a word?
    VON,
    BIS,
    STAND,
    NAME,
    STD,
    PFLANZE,
    SCHUTZ,
    okJahr,
    jahrOf,
    standOf,
    weiter,
    arbeit,
    pflanzEur,
    pflanzSumme,
    jahre,
    belegt,
    gleiche,
    malName,
    de,
    eur,
    summeText,
    fachName,
    text,
    raeumen,
    etappen,
  };
})();
if (typeof window !== 'undefined') window.GBPROJ = GBPROJ;
