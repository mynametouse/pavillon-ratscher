// ===================== garden planner 5: the planner – data, panel, plan view, on site, the saved plan (GPLAN) =====================
// Menü → Gestalten → „Garten planen“ (#gplanbtn) opens the plan view with the panel #gplan: plants by layer with search and filters (tap a
// plant, then tap the ground to set it; drag a plant to move it), the age (heute, 5, 10, 20 Jahre), crowns as discs coloured by layer, the
// legal distance ring of the selected plant, shade of a month and an hour, the adviser's warnings with reasons, guild templates, the plant
// list and the shopping list for the nursery Kammbach (copy, download). „Vor Ort“: walk in the garden and set the chosen plant in front of
// you. The planned plants stand in the 3D garden at the chosen age and season (GP3D) – also after closing the panel („im Garten“).
// Data: dist/gartenplaner/pflanzen.json, regeln.json, gilden.json (contract gplan/gplan_schema.js), fetched when the planner opens – never at
// start (only a saved plan shown in the garden loads them once the model stands); testdaten.json when they are missing (badge „Testdaten“).
// Saved: pav-gplan-v1 { v: 2, items: [{ id, x, y, jahr, st, sch, pd, w, cut, mu, h }], show, age, month, hour, off, kuebel, ernte } through
// SAVE (a v1 plan is taken over, all of it planned). Plan view: hooks of world/siteplan.js. Planting, care and harvest in the game:
// gplan/gplan_game.js (GPGAME). Planted plants (st 'gepflanzt', planting day pd of the garden calendar) always stand in the garden; „im
// Garten“ shows or hides the planned ones. The garden calendar is the game's (DN.e0, CLOCK.t) plus the time-lapse offset off (years).
import { SAVE } from '../core/save.js';
import { ARTENNEU } from '../grund/klima/arten_neu.js'; // sixty plants more, found for the general planner: one library for both (docs/BASIS.md)
import { $, BASE, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { LOADLOG, markDirty, whenLoaded } from '../core/assets.js';
import { BUILD, bldRects, rectCorners, PHN } from '../core/geo.js';
import { STREAM } from '../garden/stream_geo.js';
import { PATHS, S0 } from '../garden/env.js';
import { P } from '../game/walkable.js';
import { go } from '../game/player.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from '../gbau/gb_lage.js';
import { GBRAHMEN } from '../gbau/gb_rahmen.js';
import { HUD } from '../game/hud.js';
import { CLOCK } from '../time/clock.js';
import { DN } from '../time/daynight.js';
import { GPSCHEMA } from './gplan_schema.js';
import { GPMODEL as M } from './gplan_model.js';
import { GPSUN } from './gplan_sun.js';
import { GPRULES } from './gplan_rules.js';
import { GP3D } from './gplan_3d.js';
export const GPLAN = (() => {
  const KEY = 'pav-gplan-v1';
  // the game calendar (time/daynight.js: DN.e0 is the epoch day of game day 1) and the garden's own offset in years (time-lapse for the
  // plants only – the game clock stays): ages of planted plants, care and harvest count in garden days
  const gameDay = () => DN.e0 + Math.floor(CLOCK.t / 1440);
  const D = { st: 'none', p: null, test: false, db: M.index(null), errors: [], warnings: [] };
  // lage: with the garden at its real place the sun, the words for directions and a plant's seed know in which coordinates one computes
  GBLAGE.bei(zeichnung => {
    GPSUN.nord = zeichnung ? GBLAGE.NORD - GBLAGE.achse : GBLAGE.NORD;
    M.saat = LAGE.an && !zeichnung ? LAGE.zurueck : null;
  });
  // (lage: a plan saved with the garden in its other place is converted, the text as it was is kept: gbau/gb_lage.js)
  let ST = Object.assign(
    M.sanitize(GBLAGE.aus(KEY, SAVE.get(KEY), GBRAHMEN.pflanzen), null, M.yearOfDay(gameDay())),
    GBLAGE.marke()
  );
  const gday = () => M.gardenDay(gameDay(), ST.off);
  const year = () => M.yearOfDay(gday());
  const U = {
    open: false,
    mode: 'plan',
    tab: 'pflanzen',
    arm: null,
    sel: -1,
    drag: null,
    q: '',
    f: new Set(),
    shade: false,
    warns: [],
    flag: new Map(),
    list: 'shop',
    probe: null,
    el: null,
    // plants come from the Vorrat without buying them (a switch for tests; else only bought plants are planted)
    frei: false,
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = M.de;
  const r2 = v => Math.round(v * 20) / 20;
  // ---------------- data: fetched on first use, checked against the contract, broken entries left out ----------------
  async function getJSON(name) {
    try {
      const r = await fetch(BASE + 'gartenplaner/' + name, { cache: 'no-cache' });
      if (!r.ok) return null;
      return await r.json();
    } catch (e) {
      return null;
    }
  }
  function report(list, kind) {
    for (const e of list.slice(0, 40)) {
      try {
        console.warn('Gartenplaner ' + kind + ': ' + e);
      } catch (_) {}
    }
    if (kind === 'Fehler' && list.length)
      LOADLOG.err('Gartenplaner: ' + list.length + ' Fehler in den Daten – ' + list[0]);
  }
  // drop the entries an error names (arten[3 …], grenzabstand[1 …], gilden[0 …])
  function dropBroken(errors, file, key, arr) {
    const bad = new Set();
    const re = new RegExp('^' + file.replace('.', '\\.') + ' ' + key + '\\[(\\d+)');
    for (const e of errors) {
      const m = re.exec(e);
      if (m) bad.add(+m[1]);
    }
    return bad.size ? arr.filter((_, i) => !bad.has(i)) : arr;
  }
  function loadData() {
    if (D.p && D.st !== 'fail') return D.p;
    D.st = 'loading';
    D.p = (async () => {
      let [pflanzen, regeln, gilden] = await Promise.all(['pflanzen.json', 'regeln.json', 'gilden.json'].map(getJSON));
      D.test = false;
      if (!pflanzen) {
        const t = await getJSON('testdaten.json');
        if (t) {
          pflanzen = t.pflanzen;
          regeln = t.regeln;
          gilden = t.gilden;
          D.test = true;
        }
      }
      if (!pflanzen) {
        D.st = 'fail';
        D.errors = ['keine Pflanzendaten gefunden (gartenplaner/pflanzen.json, testdaten.json)'];
        report(D.errors, 'Fehler');
        return D;
      }
      if (Array.isArray(pflanzen.arten) && !D.test) {
        const da = new Set(pflanzen.arten.map(a => a.id));
        pflanzen = Object.assign({}, pflanzen, {
          arten: [...pflanzen.arten, ...ARTENNEU.arten.filter(a => !da.has(a.id))],
          quellen: Object.assign({}, ARTENNEU.quellen, pflanzen.quellen),
        });
      }
      const r = GPSCHEMA.validateAll({ pflanzen, regeln, gilden });
      D.errors = r.errors;
      D.warnings = r.warnings;
      report(r.errors, 'Fehler');
      // keep the good entries: plants, legal categories and facts, then the guilds against the plants that are left
      if (regeln && Array.isArray(regeln.grenzabstand))
        regeln = Object.assign({}, regeln, {
          grenzabstand: dropBroken(r.errors, 'regeln.json', 'grenzabstand', regeln.grenzabstand),
          fakten: Array.isArray(regeln.fakten) ? dropBroken(r.errors, 'regeln.json', 'fakten', regeln.fakten) : [],
        });
      if (pflanzen && Array.isArray(pflanzen.arten))
        pflanzen = Object.assign({}, pflanzen, {
          arten: dropBroken(r.errors, 'pflanzen.json', 'arten', pflanzen.arten),
        });
      if (gilden && Array.isArray(gilden.gilden)) {
        const g2 = GPSCHEMA.validateGuilds(gilden, pflanzen);
        gilden = Object.assign({}, gilden, { gilden: dropBroken(g2.errors, 'gilden.json', 'gilden', gilden.gilden) });
      }
      D.roh = { pflanzen, regeln, gilden }; // v26-fluss: for the worker that draws gardens (gbau/gb_entwurf.js)
      D.db = M.index(D.roh);
      D.st = 'ok';
      setTimeout(() => KERN.emit('gplan:daten', { n: D.db.list.length, test: D.test }), 0);
      // plants of the saved plan that are not in the data any more are dropped
      const n0 = ST.items.length;
      ST = M.sanitize(ST, new Set(D.db.byId.keys()), year());
      if (ST.items.length !== n0) save();
      return D;
    })();
    return D.p;
  }
  // ---------------- the site for the adviser: boundary, buildings (where they stand now), paths, bridge, brook, standing trees ----------------
  // the pavilion with its cantilevers (as world/siteplan.js), as the design shows it: A with the stair tower in the east, B without
  // (echt-bauen: the tower's place counted as built in B too – an annex to the bungalow was told to stand on the pavilion)
  const PAV = {
      A: GBLAGE.rect({ c: [2.95, 2], az: 90, hx: 3.95, hy: 3.05 }),
      B: GBLAGE.rect({ c: [2, 2], az: 90, hx: 3, hy: 3.05 }),
    },
    pavNow = () => PAV[window.VARIANT === 'A' ? 'A' : 'B'];
  // name, gender (for the adviser's sentences), height (m, for its shadow), genitive (plant list: „3 m nördlich des Bungalows“)
  const BLD = {
    garage: ['Garage', 'f', 2.4, 'der Garage'],
    werkstatt: ['Werkstatt', 'f', 4.2, 'der Werkstatt'],
    holzhaus: ['Holzhaus', 'n', 2.8, 'des Holzhauses'],
    bungalow: ['Bungalow', 'm', 3.3, 'des Bungalows'],
    greenhouse: ['Gewächshaus', 'n', 2.4, 'des Gewächshauses'],
    washhouse: ['Waschhaus', 'n', 2.6, 'des Waschhauses'],
    carport: ['Carport', 'm', 2.9, 'des Carports'],
  };
  // the site changes when a building is moved in the plan view or the construction phase changes: cached by both. What stands is what
  // the phase shows: the pavilion's slab is always taken (the old garage stands on it in phase 0, the pavilion later); the garage at the
  // south end only from phase 1 (garden/garage.js) – in phase 0 its place is free and the two cherry trees there stand (Garten gestalten:
  // the ideas start from the garden of today, Falko 3.12.2026). natur-haus2: 'garage' is the old one in phase 0, 4 × 4 m, on its slab or where a
  // draft put it (core/geo.js bldRects, gbau/gb_bestand.js)
  let siteC = null,
    siteK = '';
  // the large house that may stand on the slab some day (an idea: phase 1 and later) – the style gardens keep its place free (gg/gg_ideen.js)
  const pavillon = () => ({
    key: 'pavillon',
    name: 'Pavillon',
    g: 'm',
    h: 7.2,
    gen: 'des Pavillons',
    foot: rectCorners(pavNow()),
  });
  function site() {
    const ph = window.PHASE | 0,
      k =
        ph +
        (window.VARIANT === 'A' ? 'A' : 'B') +
        ':' +
        Object.keys(BLD)
          .map(b => (BUILD[b] ? BUILD[b].dx + ',' + BUILD[b].dy + ',' + BUILD[b].da + (BUILD[b].weg ? 'w' : '') : ''))
          .concat(window.GBBEST ? ['b' + GBBEST.baumKey] : [])
          .concat(['g' + GBLAGE.grenzeKey]) // luftbild: the border put right
          .concat(window.GBHAUS && GBHAUS.key ? ['n' + GBHAUS.key] : []) // v27-nachbarn: the neighbours' buildings put right
          .join('|');
    if (siteC && k === siteK) return siteC;
    siteK = k;
    // heute (Falko, 23.12.2026: the large pavilion „existiert noch nicht“): in phase 0 it is the old garage that stands on the slab – or
    // nothing, where a draft moved it (it is among the buildings below then) or took it away: the slab may be built on
    const slab = [
        [0, 0],
        [4, 0],
        [4, 4],
        [0, 4],
      ],
      platte = LAGE.an ? GBLAGE.poly(slab) : slab,
      buildings = [];
    if (ph >= PHN.garage) {
      buildings.push(pavillon());
      // lage: the slab where it really lies (gplan/gp_sonnenkarte.js)
      if (LAGE.an) buildings[0].platte = platte;
    } else if (!(BUILD.garage && BUILD.garage.weg) && !(window.GBBEST && GBBEST.aend('garage'))) {
      const [name, g, h, gen] = BLD.garage;
      buildings.push({ key: 'garage', name, g, h, gen, foot: platte });
    }
    // (lage: the site's border and trees are the drawing's – window.SITE –, here they are where they stand)
    const garten = GBLAGE.garten;
    for (const [k, [name, g, h, gen]] of Object.entries(BLD))
      // garten-bestand: one taken away in the draft (gbau/gb_bestand.js) is not there
      // (garten-umbau V21u: a garage that a draft moved off the slab stands at its new place in phase 0 too)
      if (BUILD[k] && !BUILD[k].weg && (k !== 'garage' || ph >= PHN.garage || (window.GBBEST && GBBEST.aend('garage'))))
        for (const r of bldRects(BUILD[k])) buildings.push({ key: k, name, g, h, gen, foot: rectCorners(r) });
    const B = STREAM.BR,
      U0 = STREAM.U,
      N0 = STREAM.N;
    const bridge = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [B.c[0] + U0[0] * B.w * i + N0[0] * B.l * j, B.c[1] + U0[1] * B.w * i + N0[1] * B.l * j]);
    return (siteC = {
      boundary: garten,
      kleingarten: S0.kleingarten, // a plot in a colony of allotments: gbau/gb_kleingarten.js
      achse: GBLAGE.achse, // lage: the heading of the garden's own „up“ (gbau/gb_masse.js: steps of 15° run along it)
      buildings,
      paths: PATHS,
      pathW: 0.6,
      bridge,
      brook: (x, y) => Math.abs(STREAM.across(x, y)),
      ditch: STREAM.WT,
      wet: 6,
      // a tree of today that goes with a construction phase (site.js [5], garden/trees.js) casts no shade from that phase on
      trees: S0.trees
        .map(GBLAGE.baum)
        .filter(
          (t, i) =>
            // garten-bestand: a tree felled in the draft (gbau/gb_bestand.js) is not there
            // (garten-richtig, V20v: one put right stands in this list where it really stands – GBBEST.baumKey above)
            !(window.GBBEST && GBBEST.baumWeg(i)) &&
            (t[5] == null || (window.PHASE | 0) < t[5]) &&
            (GPRULES.inPoly(t[0], t[1], garten) || GPRULES.edgeDist(t[0], t[1], garten) < 8)
        )
        // v27-ferne: a neighbours' tree put right that stands at the garden now
        .concat(window.GBFERN ? window.GBFERN.amGarten() : []),
    });
  }
  // where a plant stands, for the plant list: distance and direction from the nearest building, distance to the boundary
  const DIRS = [
      'nördlich',
      'nordöstlich',
      'östlich',
      'südöstlich',
      'südlich',
      'südwestlich',
      'westlich',
      'nordwestlich',
    ],
    SUNDIR = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
  function where(it, S) {
    let best = null;
    for (const b of S.buildings) {
      const d = GPRULES.edgeDist(it.x, it.y, b.foot);
      if (!best || d < best.d) best = { b, d };
    }
    let t = '';
    if (best && best.d < 25) {
      const c = best.b.foot.reduce(
          (s, p) => [s[0] + p[0] / best.b.foot.length, s[1] + p[1] / best.b.foot.length],
          [0, 0]
        ),
        az = GPSUN.wahr((Math.atan2(it.x - c[0], it.y - c[1]) * 180) / Math.PI);
      t = ' – ' + de(best.d) + ' m ' + DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8] + ' ' + best.b.gen;
    }
    return t + ', ' + de(GPRULES.edgeDist(it.x, it.y, S.boundary)) + ' m zur Grenze';
  }
  // ---------------- state changes ----------------
  let saveT = 0,
    checkT = 0;
  let PR = null; // v43-vor: the plants of the draft while a proposal is tried on (leihe)
  function save() {
    if (PR) return;
    clearTimeout(saveT);
    saveT = setTimeout(() => SAVE.set(KEY, ST), 250);
  }
  // v25-haerte: planted on in another window of the page – the same plants here (core/save.js folge)
  SAVE.folge(KEY, () => {
    PR = null; // v43-vor
    const j = year();
    ST = Object.assign(
      M.sanitize(GBLAGE.aus(KEY, SAVE.get(KEY), GBRAHMEN.pflanzen), D.db ? new Set(D.db.byId.keys()) : null, j),
      GBLAGE.marke()
    );
    U.sel = -1;
    U.drag = null;
    UNDO.length = REDO.length = 0;
    changed();
    renderSel();
    renderUndo();
    clearTimeout(saveT); // (read, not changed: nothing to keep)
  });
  const viewYear = () => year() + ST.age;
  const gameMonth = () => M.monthOfDay(gday());
  // (Garten gestalten, U.still: the planner works in every view without its window – the plants follow the garden's own month)
  // natur-jahre: the garden of another year (gg/gg_jahre.js): { alter(it, p) → years or null, monat, monatF, kraft(i), bluete, flott } or null
  let ZEIT = null;
  const seasonMonth = () => (ZEIT ? ZEIT.monat : U.open && !U.still ? ST.month : gameMonth());
  const planted = it => it.st === 'gepflanzt';
  // a plant being planted stands in the ground from „Einpflanzen“ on
  const inGround = (it, p) => planted(it) || (!!it.sch && it.sch > M.plantSteps(p).indexOf('pflanzen'));
  // the age shown: planted – since planting (plus the preview while the planner is open); being planted – planting size; planned – the
  // preview from its planting year on (null: later)
  function ageNow(it, p = D.db.byId.get(it.id)) {
    if (ZEIT) return ZEIT.alter(it, p); // natur-jahre
    if (planted(it)) return M.itemAge(it, gday(), U.open ? ST.age : 0, viewYear());
    if (p && inGround(it, p)) return 0;
    return M.ageOf(it, viewYear());
  }
  // what stands round a plant in the ground: the hole and its heap while it is open, the vole basket in it, the stake (the first three
  // years), the bare tree disc (two years) or the mulch (four)
  function parts(it, p, age) {
    if (!it.sch && !planted(it)) return null;
    const L = M.plantSteps(p),
      did = k => L.includes(k) && (planted(it) || it.sch > L.indexOf(k)),
      open = did('loch') && !did('pflanzen'),
      young = a => age === null || age < a;
    return {
      w: M.holeW(p),
      hole: open,
      korb: open && did('korb'),
      pfahl: did('pfahl') && young(3),
      disc: did('pflanzen') && !it.mu && young(2),
      mulch: !!it.mu && young(4),
    };
  }
  // the plants as the 3D garden and the plan view take them: vis – the plant stands in the 3D garden (planted and being planted always,
  // planned ones with „im Garten“); picked – harvested this year (no fruit any more)
  let HAELT = null; // V65: { i, x, y } the plant in the hand
  function entries() {
    const out = [],
      y = year();
    ST.items.forEach((it, i) => {
      const p = D.db.byId.get(it.id);
      if (!p) return;
      const age = ageNow(it, p),
        pl = planted(it),
        hand = HAELT && HAELT.i === i ? HAELT : it;
      out.push({
        p,
        x: hand.x,
        y: hand.y,
        age,
        seed: M.seedOf(it),
        it,
        i,
        planted: pl,
        vis: pl || inGround(it, p) || (!it.sch && ST.show),
        picked: it.h === y,
        parts: parts(it, p, age),
        kraft: ZEIT ? ZEIT.kraft(i) : 1, // natur-jahre
        bluete: ZEIT ? ZEIT.bluete : 1,
      });
    });
    return out;
  }
  let v3day = 0;
  function view3d() {
    if (D.st !== 'ok') return;
    v3day = gday();
    GP3D.sync(entries(), { month: seasonMonth(), monatF: ZEIT ? ZEIT.monatF : null, flott: !!(ZEIT && ZEIT.flott) }); // natur-jahre
  }
  // natur-jahre: shows the garden of another year (null: as it is)
  function zeitreise(z) {
    ZEIT = z || null;
    view3d();
    return !!ZEIT;
  }
  GP3D.neu = () => view3d(); // garten-pflanzen: once the bed pictures have come (gplan/gplan_3d.js)
  // another construction phase, another garden of today (site()): the adviser looks again
  KERN.on('phase', () => {
    if (D.st === 'ok' && ST.items.length) recheck();
  });
  function recheck(now) {
    clearTimeout(checkT);
    const run = () => {
      if (D.st !== 'ok') return;
      U.warns = GPRULES.check(ST, D.db, site(), { year: year(), age: ST.age, ageOf: it => ageNow(it) });
      U.flag = new Map();
      for (const w of U.warns)
        if (w.level === 'warn' || !GPRULES.RAT.has(w.key))
          for (const i of w.items)
            if (w.level === 'warn' || !U.flag.has(i)) U.flag.set(i, w.level === 'warn' ? 'bad' : 'hint');
      renderBadge();
      if (U.tab === 'hinweise') renderBody();
      renderSel();
      redraw();
    };
    if (now) run();
    else checkT = setTimeout(run, 120);
  }
  // o: { now – check at once, no3d, game – a change in the game (planting, care): the planner's undo starts afresh }
  function changed(o = {}) {
    U.ver = (U.ver || 0) + 1;
    if (o.game) {
      UNDO.length = 0;
      renderUndo();
      if (U.open) {
        renderSel();
        if (U.tab === 'garten') renderBody();
      }
    }
    save();
    recheck(o.now);
    if (!o.no3d) view3d();
    redraw();
    KERN.emit('gplan:geaendert', { n: ST.items.length, sel: U.sel });
  }
  const redraw = () => {
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty();
  };
  // undo: the plan's items before each change (setting, moving, deleting, a guild, the planting year), at most 80
  const UNDO = [],
    REDO = [];
  // v25-haerte: several changes as one step, as GBAU.alsEins
  let eins = null;
  function alsEins(fn) {
    if (eins) return fn();
    eins = { da: false };
    try {
      return fn();
    } finally {
      eins = null;
    }
  }
  function snap() {
    if (eins && eins.da) return;
    if (eins) eins.da = true;
    UNDO.push(JSON.stringify(ST.items));
    if (UNDO.length > 80) UNDO.shift();
    REDO.length = 0;
    renderUndo();
    KERN.emit('gplan:schritt', {});
  }
  function undo() {
    if (!UNDO.length) return false;
    REDO.push(JSON.stringify(ST.items));
    ST.items = JSON.parse(UNDO.pop());
    U.sel = -1;
    U.drag = null;
    changed();
    renderSel();
    renderUndo();
    return true;
  }
  function redo() {
    if (!REDO.length) return false;
    UNDO.push(JSON.stringify(ST.items));
    ST.items = JSON.parse(REDO.pop());
    U.sel = -1;
    U.drag = null;
    changed();
    renderSel();
    renderUndo();
    return true;
  }
  // Garten gestalten: the planned plants (not those in the ground or being planted) belong to a draft – gbau/gb_modus.js swaps them
  const fest = it => planted(it) || !!it.sch;
  // (v25-haerte: ST.fremd – kinds only a newer version knows, GPMODEL.sanitize; those of the draft go with it, too)
  const plannedGet = () =>
    [...ST.items, ...(ST.fremd || [])]
      .filter(it => !fest(it))
      .map(it => ({ id: it.id, x: it.x, y: it.y, jahr: it.jahr | 0 }));
  function plannedSet(list) {
    if (ST.fremd) ST.fremd = ST.fremd.filter(fest);
    ST.items = ST.items.filter(fest).concat(
      (list || [])
        .filter(e => e && typeof e.id === 'string' && Number.isFinite(e.x) && Number.isFinite(e.y))
        .map(e => {
          const [x, y] = GBLAGE.rund(e.x, e.y, r2); // lage: steps of 5 cm along the garden
          return { id: e.id, x, y, jahr: e.jahr || year(), st: 'geplant' };
        })
    );
    if (D.db && ST.items.some(it => !D.db.byId.has(it.id))) ST = M.sanitize(ST, new Set(D.db.byId.keys()), year()); // v25-haerte
    U.sel = -1;
    U.drag = null;
    UNDO.length = 0;
    REDO.length = 0;
    changed();
    renderSel();
    renderUndo();
  }
  // v43-vor: a proposal's plants in the place of the draft's, for as long as one looks (GBAU.probe): nothing kept, null brings the draft's back
  function leihe(list) {
    if (list) {
      if (!PR) {
        clearTimeout(saveT); // (what was still to be written is written before)
        SAVE.set(KEY, ST);
        PR = { items: ST.items, fremd: ST.fremd, undo: UNDO.slice(), redo: REDO.slice() };
      }
      return plannedSet(list);
    }
    if (!PR) return;
    ST.items = PR.items;
    ST.fremd = PR.fremd;
    U.sel = -1;
    U.drag = null;
    UNDO.splice(0, UNDO.length, ...PR.undo);
    REDO.splice(0, REDO.length, ...PR.redo);
    changed();
    PR = null;
    renderSel();
    renderUndo();
  }
  // all planned plants away in one step (those in the ground stay)
  function plannedClear() {
    if (!ST.items.some(it => !fest(it))) return false;
    snap();
    ST.items = ST.items.filter(fest);
    U.sel = -1;
    U.drag = null;
    changed();
    renderSel();
    return true;
  }
  // what the workplace's properties show about one plant of the plan
  function info(i) {
    const it = ST.items[i],
      p = it && D.db.byId.get(it.id);
    if (!p) return null;
    const age = ageNow(it, p),
      seed = M.seedOf(it);
    return {
      it,
      p,
      name: M.fullName(p),
      farbe: LCOL[p.schicht],
      schicht: M.LAYER[p.schicht],
      zustand: stateText(it, p),
      fest: fest(it),
      alter: age,
      jetzt: M.sizeAt(p, age === null ? 0 : age, seed),
      gross: M.sizeAt(p, 999, seed),
      wo: where(it, site()),
      hinweise: U.warns.filter(w => w.items.includes(i)),
      tipps: GPRULES.tips(p, D.db),
    };
  }
  function setYear(i, d) {
    const it = ST.items[i];
    if (!it || planted(it)) return false;
    snap();
    const y = year();
    it.jahr = Math.max(y - 30, Math.min(y + 30, it.jahr + (d > 0 ? 1 : -1)));
    changed();
    renderSel();
    return true;
  }
  // v26-menue: another sort in the same hole, one step of „Rückgängig“ (gg/gg_familie_tausch.js); what stands already is no plan any more
  function tausche(i, id) {
    const it = ST.items[i];
    if (!it || planted(it) || it.sch || !D.db.byId.get(id) || it.id === id) return false;
    snap();
    it.id = id;
    changed();
    renderSel();
    return true;
  }
  function renderUndo() {
    const b = U.el && q$('[data-gp="undo"]');
    if (b) b.disabled = !UNDO.length;
  }
  function add(id, x, y, o = {}) {
    if (!D.db.byId.get(id)) return -1;
    if (!o.quiet) snap();
    [x, y] = GBLAGE.rund(x, y, r2);
    ST.items.push({ id, x, y, jahr: o.jahr || year(), st: 'geplant' });
    if (!o.quiet) {
      U.sel = ST.items.length - 1;
      changed();
      renderSel();
    }
    return ST.items.length - 1;
  }
  function remove(i) {
    if (i < 0 || i >= ST.items.length) return;
    snap();
    ST.items.splice(i, 1);
    U.sel = -1;
    changed();
    renderSel();
  }
  function select(i) {
    U.sel = i >= 0 && i < ST.items.length ? i : -1;
    renderSel();
    redraw();
    KERN.emit('gplan:auswahl', { i: U.sel });
  }
  function placeGuild(gid, x, y) {
    const g = D.db.guilds.find(q => q.id === gid);
    if (!g) return 0;
    const L = M.guildPlace(g, D.db, x, y);
    snap();
    const i0 = ST.items.length;
    for (const q of L) add(q.id, q.x, q.y, { quiet: true });
    U.sel = i0;
    changed();
    renderSel();
    toast(g.name + ' gesetzt: ' + L.length + ' Pflanzen. Einzelne Pflanzen lassen sich verschieben.', 4200);
    return L.length;
  }
  function setAge(a) {
    if (!M.AGES.includes(a)) return;
    ST.age = a;
    changed();
    renderAges();
    renderSel();
  }
  function setShow(v) {
    ST.show = !!v;
    save();
    view3d();
    renderAges();
  }
  function setShade(month, hour) {
    if (Number.isInteger(month) && month >= 1 && month <= 12) {
      const m0 = ST.month;
      ST.month = month;
      if (m0 !== month) view3d();
    }
    if (Number.isFinite(hour)) ST.hour = Math.max(4, Math.min(22, hour));
    save();
    if (U.tab === 'schatten') renderShadeInfo();
    redraw();
  }
  // ---------------- drawing in the plan view (SVG over the boundary, under the outlines and labels) ----------------
  const LCOL = {
    baum: '#3f8f2f',
    kleinbaum: '#86b83c',
    strauch: '#c9c42b',
    kraut: '#f0a830',
    boden: '#ef7b45',
    wurzel: '#a87b5c',
    kletter: '#b065c6',
  };
  const sunNow = () => GPSUN.sun(year(), ST.month, 15, ST.hour);
  // shadow polygons of the month and hour (cached until the plan, the age, the time or a building changes)
  let shC = null;
  function shadows() {
    const S0k = site(),
      key = [U.ver || 0, ST.age, ST.month, ST.hour, siteK, ST.items.length, Math.floor(gday() / 30)].join('|');
    if (shC && shC.key === key) return shC;
    shC = Object.assign(shadows0(S0k), { key });
    return shC;
  }
  function shadows0(S) {
    const s = sunNow();
    if (s.el <= 0.5) return { s, polys: [] };
    const polys = [];
    for (const e of entries()) {
      if (e.age === null) continue;
      const c = M.crown(e.p, M.sizeAt(e.p, e.age, e.seed)),
        el = GPSUN.crownShadow(e.x, e.y, c, s.az, s.el);
      if (el) polys.push(GPSUN.ellipsePoly(el, 24));
      const t = GPSUN.trunkShadow(e.x, e.y, c.zb, Math.max(0.05, c.tr), s.az, s.el);
      if (t && c.zb > 0.2) polys.push(t);
    }
    for (const b of S.buildings) {
      const p = GPSUN.boxShadow(b.foot, b.h, s.az, s.el);
      if (p) polys.push(p);
    }
    for (const t of S.trees) {
      const c = { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] };
      const el = GPSUN.crownShadow(t[0], t[1], c, s.az, s.el);
      if (el) polys.push(GPSUN.ellipsePoly(el, 20));
    }
    return { s, polys };
  }
  function draw(pr) {
    if (!U.open || U.mode !== 'plan' || D.st !== 'ok') return '';
    const P2 = pts => pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    let h = '';
    if (U.shade) {
      const { polys } = shadows();
      h += '<g class="gp-shade">';
      for (const p of polys) h += `<polygon points="${P2(p.map(q => pr(q[0], q[1], 0.03)))}"/>`;
      h += '</g>';
    }
    const E = entries().map(e => Object.assign(e, { s: M.sizeAt(e.p, e.age === null ? 0 : e.age, e.seed) }));
    // big crowns first, so small plants lie on top
    E.sort((a, b) => b.s.w - a.s.w);
    for (const e of E) {
      const c = pr(e.x, e.y, 0.05),
        q = pr(e.x + e.s.w / 2, e.y, 0.05),
        R = Math.max(2.5, Math.hypot(q[0] - c[0], q[1] - c[1]));
      const cls =
        'gp-c gp-' +
        e.p.schicht +
        (e.planted ? ' pl' : e.it.sch ? ' wip' : '') +
        (e.age === null ? ' later' : '') +
        (U.flag.get(e.i) ? ' ' + U.flag.get(e.i) : '') +
        (e.i === U.sel ? ' on' : '');
      h += `<circle class="${cls}" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${R.toFixed(1)}"/>`;
      if (M.isTree(e.p) || e.p.schicht === 'strauch')
        h += `<circle class="gp-t" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${M.isTree(e.p) ? 2.6 : 1.8}"/>`;
      if (R > 24 && M.isTree(e.p))
        h += `<text class="gp-lb" x="${c[0].toFixed(1)}" y="${(c[1] + 13).toFixed(1)}">${esc(e.p.name)}</text>`;
    }
    // the selected plant: its grown crown and the legal distance to the boundary
    const it = ST.items[U.sel],
      p = it && D.db.byId.get(it.id);
    if (p) {
      const c = pr(it.x, it.y, 0.05),
        G = M.sizeAt(p, 999, M.seedOf(it)),
        q = pr(it.x + G.w / 2, it.y, 0.05);
      h += `<circle class="gp-grown" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${Math.hypot(q[0] - c[0], q[1] - c[1]).toFixed(1)}"/>`;
      const g = D.db.legal.get(p.nachbarrecht);
      if (g && g.abstand_m > 0) {
        const q2 = pr(it.x + g.abstand_m, it.y, 0.05),
          R2 = Math.hypot(q2[0] - c[0], q2[1] - c[1]);
        h += `<circle class="gp-ring" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="${R2.toFixed(1)}"/>`;
        h += `<text class="gp-rl" x="${c[0].toFixed(1)}" y="${(c[1] - R2 - 7).toFixed(1)}">${de(g.abstand_m)} m Grenzabstand</text>`;
      }
    }
    if (U.probe) {
      const c = pr(U.probe.x, U.probe.y, 0.05);
      h += `<circle class="gp-probe" cx="${c[0].toFixed(1)}" cy="${c[1].toFixed(1)}" r="5"/><text class="gp-rl" x="${c[0].toFixed(1)}" y="${(c[1] - 12).toFixed(1)}">${Math.round(U.probe.share * 100)} % Schatten</text>`;
    }
    return h;
  }
  // ---------------- input in the plan view (hooks of world/siteplan.js) ----------------
  const wpp = () => P.th / Math.max(1, stage.clientHeight);
  function hit(gp) {
    const tol = Math.max(0.5, wpp() * 16);
    let best = -1,
      bd = Infinity;
    ST.items.forEach((it, i) => {
      const p = D.db.byId.get(it.id);
      if (!p) return;
      const age = ageNow(it, p),
        s = M.sizeAt(p, age === null ? 0 : age, M.seedOf(it)),
        d = Math.hypot(gp[0] - it.x, gp[1] - it.y),
        r = Math.max(tol, Math.min(s.w / 2, 1.2));
      // near the trunk only (dragging over a big crown still pans the plan); the nearest trunk wins
      if (d < r && d - r * 0.3 < bd) {
        bd = d - r * 0.3;
        best = i;
      }
    });
    return best;
  }
  const HOOK = {
    draw,
    down(e, gp) {
      if (!U.open || U.mode !== 'plan' || D.st !== 'ok') return false;
      if (U.arm) return 'keep';
      const i = hit(gp);
      if (i < 0) return false;
      select(i);
      const it = ST.items[i];
      // a plant in the ground stays where it is
      U.drag = planted(it) || it.sch ? null : { i, dx: it.x - gp[0], dy: it.y - gp[1], moved: false };
      return 'take';
    },
    move(e, gp) {
      const g = U.drag;
      if (!g || !ST.items[g.i]) return;
      const it = ST.items[g.i];
      if (!g.moved) snap();
      [it.x, it.y] = GBLAGE.rund(gp[0] + g.dx, gp[1] + g.dy, r2);
      g.moved = true;
      U.ver = (U.ver || 0) + 1;
      renderSel(true);
      redraw();
    },
    up(e, gp, tap) {
      const g = U.drag;
      U.drag = null;
      if (g && g.moved) changed();
    },
    tap(e, gp) {
      if (!U.open || U.mode !== 'plan' || D.st !== 'ok') return false;
      if (U.arm) {
        if (U.arm.guild) placeGuild(U.arm.guild, gp[0], gp[1]);
        else add(U.arm.id, gp[0], gp[1]);
        if (U.arm && U.arm.guild) disarm();
        return true;
      }
      if (U.shade && U.tab === 'schatten') {
        probe(gp[0], gp[1]);
        return true;
      }
      if (U.sel >= 0) select(-1);
      return false;
    },
  };
  SITEPLAN.hooks.push(HOOK);
  // share of the day in shade at a point (shade tab: tap the plan)
  function probe(x, y) {
    const cs = [];
    for (const e of entries())
      if (e.age !== null) cs.push({ x: e.x, y: e.y, c: M.crown(e.p, M.sizeAt(e.p, e.age, e.seed)) });
    const S = site();
    for (const b of S.buildings) cs.push({ foot: b.foot, h: b.h });
    for (const t of S.trees)
      cs.push({ x: t[0], y: t[1], c: { zb: t[3] * 0.35, zc: t[3] * 0.65, a: t[3] * 0.32, r: t[2] } });
    const r = GPSUN.shadeShare(x, y, 0.3, cs, year(), ST.month, 15, 20);
    U.probe = { x, y, share: r.share };
    renderShadeInfo();
    redraw();
    return r.share;
  }
  // ---------------- the panel ----------------
  function makePanel() {
    if (U.el) return U.el;
    const host = ($('npcpanel') && $('npcpanel').parentNode) || stage;
    const el = document.createElement('aside');
    el.id = 'gplan';
    el.hidden = true;
    el.setAttribute('aria-label', 'Gartenplaner');
    el.innerHTML =
      '<header><h3>Garten planen</h3><span class="gp-badge" hidden title="Die echten Pflanzendaten fehlen noch – Platzhalter, keine echten Werte">Testdaten</span>' +
      '<button type="button" class="gp-mode" data-gp="site" title="Im Garten gehen und die Pflanze vor dir setzen">Vor Ort</button>' +
      '<button type="button" class="gp-undo" data-gp="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig" disabled>↶</button>' +
      '<button type="button" class="gp-fold" data-gp="fold" aria-label="Einklappen" aria-expanded="true">▾</button>' +
      '<button type="button" class="x" data-gp="close" aria-label="Schließen">×</button></header>' +
      '<div class="gp-ages"><span>Alter</span><div class="gp-seg">' +
      M.AGES.map(
        a => `<button type="button" data-age="${a}">${a ? a + (a === 20 ? ' Jahre' : '') : 'heute'}</button>`
      ).join('') +
      '</div><button type="button" class="gp-show" data-gp="show" aria-pressed="true" title="Geplante Pflanzen im 3D-Garten zeigen (bleibt nach dem Schließen; gepflanzte stehen immer)">im Garten</button></div>' +
      '<div class="gp-sel" hidden></div>' +
      '<nav class="gp-tabs" role="tablist">' +
      [
        ['pflanzen', 'Pflanzen'],
        ['hinweise', 'Hinweise'],
        ['gilden', 'Gilden'],
        ['schatten', 'Schatten'],
        ['listen', 'Listen'],
        ['garten', 'Garten'],
      ]
        .map(
          ([k, t]) =>
            `<button type="button" role="tab" data-tab="${k}">${t}${k === 'hinweise' ? '<b></b>' : ''}</button>`
        )
        .join('') +
      '</nav><div class="gp-body"></div>' +
      '<div class="gp-site" hidden><p class="gp-sitehint"></p><div class="gp-row">' +
      '<button type="button" class="acc" data-gp="here">Hier setzen</button><button type="button" data-gp="moveHere">Ausgewählte hierher</button>' +
      '<button type="button" data-gp="plan">Draufsicht</button></div></div>';
    host.appendChild(el);
    U.el = el;
    el.addEventListener('click', onClick);
    el.addEventListener('input', onInput);
    // keys typed into the panel's fields do not walk the figure
    el.addEventListener('keydown', e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) e.stopPropagation();
    });
    return el;
  }
  const q$ = s => U.el && U.el.querySelector(s);
  function renderBadge() {
    if (!U.el) return;
    const b = q$('[data-tab="hinweise"] b'),
      nw = U.warns.filter(w => w.level === 'warn').length;
    if (b) {
      b.textContent = U.warns.length ? String(U.warns.length) : '';
      b.className = nw ? 'bad' : '';
    }
    q$('.gp-badge').hidden = !D.test;
  }
  function renderAges() {
    if (!U.el) return;
    U.el
      .querySelectorAll('[data-age]')
      .forEach(b => b.setAttribute('aria-pressed', +b.dataset.age === ST.age ? 'true' : 'false'));
    const s = q$('[data-gp="show"]');
    s.setAttribute('aria-pressed', ST.show ? 'true' : 'false');
    s.textContent = ST.show ? 'im Garten: an' : 'im Garten: aus';
  }
  // (lage: measured from the slab's corner along the garden's own axes – so one can pace it out beside the slab, whatever way it lies)
  const ortText = it => {
    const q = LAGE.zurueck(it.x, it.y);
    return 'x ' + de(q[0]) + ' / y ' + de(q[1]) + ' m';
  };
  function renderSel(light) {
    if (!U.el) return;
    const box = q$('.gp-sel'),
      it = ST.items[U.sel],
      p = it && D.db.byId.get(it.id);
    if (!p) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    const age = ageNow(it, p),
      s = M.sizeAt(p, age === null ? 0 : age, M.seedOf(it)),
      G = M.sizeAt(p, 999, M.seedOf(it)),
      pl = planted(it);
    const sz =
      age === null
        ? 'erst ab ' + it.jahr + ' gepflanzt'
        : (ST.age ? 'in ' + ST.age + ' Jahren' : pl || it.sch ? 'jetzt' : 'beim Pflanzen') +
          ' ' +
          de(s.h) +
          ' m hoch, ' +
          de(s.w) +
          ' m breit';
    if (light && box.dataset.i === String(U.sel)) {
      const pos = box.querySelector('.gp-pos');
      if (pos) pos.textContent = ortText(it);
      return;
    }
    const W = U.warns.filter(w => w.items.includes(U.sel));
    box.dataset.i = String(U.sel);
    box.innerHTML =
      `<div class="gp-selh"><i style="background:${LCOL[p.schicht]}"></i><b>${esc(M.fullName(p))}</b>` +
      `<button type="button" class="x" data-gp="desel" aria-label="Auswahl aufheben">×</button></div>` +
      `<p class="gp-state${pl ? ' pl' : it.sch ? ' wip' : ''}">${esc(stateText(it, p))}</p>` +
      `<p>${esc(sz)} · ausgewachsen ${de(G.h)} × ${de(G.w)} m · <span class="gp-pos">${ortText(it)}</span></p>` +
      '<div class="gp-row">' +
      (pl || it.sch
        ? ''
        : `<span class="gp-year">Pflanzjahr <button type="button" data-gp="y-" aria-label="ein Jahr früher">−</button><b>${it.jahr}</b><button type="button" data-gp="y+" aria-label="ein Jahr später">+</button></span>`) +
      `<button type="button" data-gp="tips" aria-pressed="${U.tips ? 'true' : 'false'}">Berater</button><button type="button" data-gp="del">${pl || it.sch ? 'Roden' : 'Löschen'}</button></div>` +
      (W.length
        ? '<ul class="gp-w">' + W.map(w => `<li class="${w.level}">${esc(w.text)}</li>`).join('') + '</ul>'
        : '<p class="gp-ok">Keine Hinweise für diese Pflanze.</p>') +
      (U.tips
        ? '<ul class="gp-tips">' +
          GPRULES.tips(p, D.db)
            .map(t => `<li>${esc(t)}</li>`)
            .join('') +
          '</ul>'
        : '');
  }
  const ageWords = a =>
    a < 1 ? Math.max(0, Math.round(a * 12)) + ' Monate alt' : de(a, a < 10 ? 1 : 0) + ' Jahre alt';
  // a plant's state in words: planned, being planted (the next step), planted (when, how old, what it needs now, harvested this year)
  function stateText(it, p) {
    if (planted(it)) {
      const gd = gday(),
        t = ['Gepflanzt am ' + M.dayDe(it.pd) + ', ' + ageWords((gd - it.pd) / M.DAY_YEAR)],
        th = M.thirst(it, gd),
        c = M.careOf(it, p, gd)
          .filter(k => k !== 'giessen')
          .map(k => M.CARE[k].label);
      if (th !== null) t.push(th < 300 ? 'braucht Wasser – seit ' + th + ' Tagen nicht gegossen' : 'braucht Wasser');
      if (c.length) t.push('jetzt: ' + c.join(', '));
      if (it.h === year()) t.push('dieses Jahr geerntet');
      return t.join(' · ');
    }
    const L = M.plantSteps(p);
    if (it.sch)
      return (
        'Wird gepflanzt: ' +
        it.sch +
        ' von ' +
        L.length +
        ' Schritten – als Nächstes „' +
        M.STEP[L[Math.min(it.sch, L.length - 1)]].label +
        '“'
      );
    return 'Geplant – im Garten an der Stelle mit „' + M.STEP.loch.label + '“ anfangen';
  }
  // the garden tab: the garden year and the time-lapse, the plants in the ground, the stock, the harvest per year
  function gardenHTML() {
    const gd = gday(),
      E = entries(),
      P1 = E.filter(e => e.planted),
      W = E.filter(e => !e.planted && e.it.sch),
      row = e => {
        const th = e.planted ? M.thirst(e.it, gd) : null,
          c = e.planted ? M.careOf(e.it, e.p, gd) : [];
        return (
          `<li><button type="button" data-sel="${e.i}"><i style="background:${LCOL[e.p.schicht]}"></i><b>${esc(M.fullName(e.p))}</b>` +
          `<small>${esc(e.planted ? ageWords((gd - e.it.pd) / M.DAY_YEAR) + (th !== null ? ' · durstig' : '') + (c.includes('ernten') ? ' · reif' : '') : stateText(e.it, e.p))}</small></button></li>`
        );
      };
    const off = ST.off ? ' (Zeitraffer: ' + ST.off + (ST.off === 1 ? ' Jahr' : ' Jahre') + ' voraus)' : '';
    const S1 = M.stock(ST.kuebel);
    const H = M.harvestLines(ST.ernte, D.db);
    return (
      `<p class="gp-gy">Gartenjahr <b>${year()}</b> · ${esc(M.dayDe(gd))}${esc(off)}</p>` +
      '<div class="gp-row"><button type="button" data-gp="ff1" title="Die Pflanzen ein Jahr älter – die Uhr bleibt">+1 Jahr</button>' +
      '<button type="button" data-gp="ff5" title="Die Pflanzen fünf Jahre älter – die Uhr bleibt">+5 Jahre</button></div>' +
      `<h4>Gepflanzt (${P1.length})</h4>` +
      (P1.length
        ? '<ul class="gp-list gp-glist">' + P1.map(row).join('') + '</ul>'
        : '<p class="gp-hint">Noch nichts gepflanzt. Im Garten an einer geplanten Pflanze zeigt der Knopf die Schritte: Pflanzloch graben, Einpflanzen, Angießen …</p>') +
      (W.length
        ? `<h4>In Arbeit (${W.length})</h4><ul class="gp-list gp-glist">` + W.map(row).join('') + '</ul>'
        : '') +
      '<h4>Vorrat</h4>' +
      (U.frei || !api.shop
        ? '<p class="gp-hint">Die Pflanzen kommen aus dem Vorrat' +
          (api.shop
            ? ' (Schalter für Tests).'
            : ' – ohne die Welt um Ratscher gibt es keine Baumschule zum Einkaufen.') +
          '</p>'
        : S1.length
          ? '<ul class="gp-stock">' +
            S1.map(
              c =>
                `<li>${c.n} × ${esc(D.db.byId.get(c.id) ? M.fullName(D.db.byId.get(c.id)) : c.id)} – ${esc(M.LOC_TEXT[c.loc])}</li>`
            ).join('') +
            '</ul>'
          : '<p class="gp-hint">Nichts im Vorrat – gekaufte Pflanzen stehen hier, bis sie gepflanzt sind.</p>') +
      '<h4>Ernte</h4>' +
      (H.length
        ? '<ul class="gp-harvest">' + H.map(l => `<li>${esc(l)}</li>`).join('') + '</ul>'
        : '<p class="gp-hint">Noch nichts geerntet.</p>')
    );
  }
  // the time-lapse: the garden (its plants) n years ahead; the game clock stays
  function timeLapse(n) {
    ST.off = n === 0 ? 0 : Math.max(0, Math.min(200, ST.off + n));
    U.ver = (U.ver || 0) + 1;
    save();
    recheck();
    view3d();
    renderSel();
    if (U.tab === 'garten') renderBody();
    redraw();
    KERN.emit('gplan:zeitraffer', { off: ST.off, jahr: year() });
    if (n) toast('Zeitraffer: Gartenjahr ' + year() + '.', 2200);
    return ST.off;
  }
  function plantRow(p) {
    const F = M.finalSize(p),
      L = { sonne: 'Sonne', halbschatten: 'Halbschatten', schatten: 'Schatten' };
    const extra = [];
    if ((p.funktionen || []).includes('ertrag')) extra.push('essbar');
    if ((p.funktionen || []).includes('stickstoff')) extra.push('Stickstoff');
    const on = U.arm && U.arm.id === p.id;
    return (
      `<li><button type="button" data-pid="${esc(p.id)}" aria-pressed="${on ? 'true' : 'false'}"><i style="background:${LCOL[p.schicht]}"></i>` +
      `<b>${esc(M.fullName(p))}</b><small>${de(F.h)} m · ${(p.licht || []).map(l => L[l]).join('/')}${extra.length ? ' · ' + extra.join(' · ') : ''}${p.entwurf ? ' · Entwurf' : ''}</small></button></li>`
    );
  }
  const FILTERS = [
    ['s:baum', 'Baum'],
    ['s:kleinbaum', 'Kleinbaum'],
    ['s:strauch', 'Strauch'],
    ['s:kraut', 'Kraut'],
    ['s:boden', 'Boden'],
    ['s:wurzel', 'Wurzel'],
    ['s:kletter', 'Kletter'],
    ['l:sonne', 'Sonne'],
    ['l:halbschatten', 'Halbschatten'],
    ['l:schatten', 'Schatten'],
    ['f:ertrag', 'essbar'],
    ['f:stickstoff', 'Stickstoff'],
    ['f:insekten', 'Insekten'],
    ['f:mulch', 'Mulch'],
  ];
  function matches(p) {
    const q = U.q.trim().toLowerCase();
    if (q) {
      const hay = [p.name, p.sorte, p.art, p.text, (p.funktionen || []).join(' '), M.LAYER[p.schicht]]
        .join(' ')
        .toLowerCase();
      if (!q.split(/\s+/).every(w => hay.includes(w))) return false;
    }
    const by = { s: [], l: [], f: [] };
    for (const f of U.f) by[f[0]].push(f.slice(2));
    if (by.s.length && !by.s.includes(p.schicht)) return false;
    if (by.l.length && !by.l.some(l => (p.licht || []).includes(l))) return false;
    if (by.f.length && !by.f.every(f => (p.funktionen || []).includes(f))) return false;
    return true;
  }
  function renderList() {
    const ul = q$('.gp-list');
    if (!ul) return;
    let h = '';
    for (const layer of M.LAYERS) {
      const L = D.db.list.filter(p => p.schicht === layer && matches(p));
      if (!L.length) continue;
      h += `<li class="gp-lh">${esc(M.LAYER[layer])}</li>` + L.map(plantRow).join('');
    }
    ul.innerHTML = h || '<li class="gp-none">Nichts gefunden.</li>';
  }
  function renderShadeInfo() {
    const box = q$('.gp-sinfo');
    if (!box) return;
    const s = sunNow(),
      dl = GPSUN.dayLight(year(), ST.month, 15),
      hm = h => Math.floor(h) + ':' + String(Math.round((h % 1) * 60)).padStart(2, '0');
    const az = GPSUN.wahr(s.az), // lage
      dir = SUNDIR[Math.round((((az % 360) + 360) % 360) / 45) % 8];
    q$('.gp-mlab').textContent = M.monthName(ST.month);
    q$('.gp-hlab').textContent = hm(ST.hour) + ' Uhr';
    // the sliders follow a change from elsewhere (not while one drags them)
    for (const [c, v] of [
      ['.gp-month', ST.month],
      ['.gp-hour', ST.hour],
    ]) {
      const el = q$(c);
      if (el && document.activeElement !== el && +el.value !== v) el.value = String(v);
    }
    box.innerHTML =
      (s.el > 0 ? `Sonne im ${dir}, ${de(s.el, 0)}° hoch (Azimut ${de(az, 0)}°).` : 'Die Sonne ist untergegangen.') +
      (dl.rise !== null ? ` Tageslicht am 15. ${M.monthName(ST.month)}: ${hm(dl.rise)}–${hm(dl.set)} Uhr.` : '') +
      (U.probe ? `<br>Angetippte Stelle: ${Math.round(U.probe.share * 100)} % des Tages im Schatten.` : '');
  }
  function renderBody() {
    if (!U.el) return;
    U.el
      .querySelectorAll('[data-tab]')
      .forEach(b => b.setAttribute('aria-selected', b.dataset.tab === U.tab ? 'true' : 'false'));
    const body = q$('.gp-body');
    if (D.st !== 'ok') {
      body.innerHTML =
        D.st === 'fail'
          ? '<p class="gp-msg bad">Die Pflanzendaten ließen sich nicht laden. ' + esc(D.errors[0] || '') + '</p>'
          : '<p class="gp-msg">Pflanzendaten werden geladen …</p>';
      return;
    }
    if (U.tab === 'pflanzen') {
      body.innerHTML =
        `<div class="gp-find"><input type="search" class="gp-q" placeholder="Suchen: Apfel, Stickstoff, Beere …" value="${esc(U.q)}" aria-label="Pflanzen suchen">` +
        `<button type="button" data-gp="filters" aria-expanded="${U.fopen ? 'true' : 'false'}">Filter${U.f.size ? ' (' + U.f.size + ')' : ''}</button></div>` +
        `<div class="gp-chips"${U.fopen ? '' : ' hidden'}>` +
        FILTERS.map(
          ([k, t]) =>
            `<button type="button" data-f="${k}" aria-pressed="${U.f.has(k) ? 'true' : 'false'}">${t}</button>`
        ).join('') +
        '</div><p class="gp-hint">' +
        (U.arm && U.arm.id
          ? '<b>' +
            esc(M.fullName(D.db.byId.get(U.arm.id))) +
            '</b>: in den Plan tippen zum Setzen (mehrmals möglich) – Pflanze noch einmal antippen zum Beenden.'
          : 'Pflanze antippen, dann in den Plan tippen. Gesetzte Pflanzen ziehen zum Verschieben, antippen für Größe, Berater und Löschen.') +
        '</p><ul class="gp-list"></ul>';
      renderList();
    } else if (U.tab === 'hinweise') {
      body.innerHTML = U.warns.length
        ? '<p class="gp-hint">Antippen wählt die Pflanze im Plan. Gerechnet ' +
          (ST.age ? 'für in ' + ST.age + ' Jahren' : 'für heute') +
          ' – Kronen ausgewachsen.</p><ul class="gp-warns">' +
          U.warns
            .map(
              (w, k) =>
                `<li class="${w.level}"><button type="button" data-w="${k}"><b>${w.level === 'warn' ? 'Warnung' : 'Hinweis'}</b> ${esc(w.text)}${w.why ? `<small>${esc(w.why)}</small>` : ''}</button></li>`
            )
            .join('') +
          '</ul>'
        : '<p class="gp-ok">' + (ST.items.length ? 'Keine Warnungen und Hinweise.' : 'Noch nichts geplant.') + '</p>';
    } else if (U.tab === 'gilden') {
      body.innerHTML = D.db.guilds.length
        ? '<p class="gp-hint">' +
          (U.arm && U.arm.guild
            ? 'In den Plan tippen: dort kommt die Mitte hin, die Partner auf ihre Ringe.'
            : 'Vorlage antippen, dann in den Plan tippen, wo der Baum in der Mitte stehen soll.') +
          '</p><ul class="gp-guilds">' +
          D.db.guilds
            .map(g => {
              const mid = D.db.byId.get(g.mitte),
                n = g.ringe.reduce((s, r) => s + r.pflanzen.reduce((a, e) => a + e.anzahl, 0), 0);
              return `<li><button type="button" data-gid="${esc(g.id)}" aria-pressed="${U.arm && U.arm.guild === g.id ? 'true' : 'false'}"><b>${esc(g.name)}</b><small>${esc(mid ? M.fullName(mid) : g.mitte)} und ${n} Partner – ${esc(g.text)}</small></button></li>`;
            })
            .join('') +
          '</ul>'
        : '<p class="gp-ok">Noch keine Gilden-Vorlagen in den Daten.</p>';
    } else if (U.tab === 'schatten') {
      body.innerHTML =
        `<div class="gp-row"><button type="button" data-gp="shade" aria-pressed="${U.shade ? 'true' : 'false'}">Schatten zeigen</button></div>` +
        `<label class="gp-sl">Monat <b class="gp-mlab"></b><input type="range" class="gp-month" min="1" max="12" step="1" value="${ST.month}" aria-label="Monat"></label>` +
        `<label class="gp-sl">Uhrzeit <b class="gp-hlab"></b><input type="range" class="gp-hour" min="5" max="21" step="0.5" value="${ST.hour}" aria-label="Uhrzeit"></label>` +
        '<p class="gp-sinfo"></p><p class="gp-hint">Schatten der geplanten Pflanzen im gewählten Alter, der Gebäude und der Bäume im Garten am 15. des Monats. Mit „Schatten zeigen“ in den Plan tippen: wie viel des Tages die Stelle im Schatten liegt.</p>';
      renderShadeInfo();
    } else if (U.tab === 'garten') {
      body.innerHTML = gardenHTML();
    } else if (U.tab === 'listen') {
      const txt = listText();
      // the shopping list looked at: the task „Pflanzen in der Baumschule Kammbach kaufen“ (gplan/gplan_shop.js)
      if (U.list === 'shop' && toBuy().length) KERN.emit('gplan:einkaufsliste', { n: toBuy().length });
      body.innerHTML =
        `<div class="gp-row"><button type="button" data-list="plan" aria-pressed="${U.list === 'plan' ? 'true' : 'false'}">Pflanzliste</button><button type="button" data-list="shop" aria-pressed="${U.list === 'shop' ? 'true' : 'false'}">Einkaufsliste</button></div>` +
        `<pre class="gp-text">${esc(txt)}</pre>` +
        '<div class="gp-row"><button type="button" data-gp="copy">Kopieren</button><button type="button" data-gp="dl">Herunterladen</button><button type="button" data-gp="print">Drucken</button></div><p class="gp-msg" hidden></p>';
    }
  }
  const today = () => {
    const d = new Date();
    return (
      String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear()
    );
  };
  // the plants still to buy: planned, not in the ground, not bought yet (one container per item)
  function toBuy() {
    const have = new Map();
    for (const c of ST.kuebel) if (c.loc !== 'korb') have.set(c.id, (have.get(c.id) || 0) + 1);
    return ST.items.filter(it => {
      if (planted(it) || inGround(it, D.db.byId.get(it.id) || {})) return false;
      const n = have.get(it.id) || 0;
      if (!n) return true;
      have.set(it.id, n - 1);
      return false;
    });
  }
  function listText(kind = U.list) {
    if (D.st !== 'ok') return '';
    const S = site(),
      o = { date: today(), test: D.test, where: it => where(it, S) };
    return kind === 'plan' ? M.plantList(ST.items, D.db, o) : M.shopList(toBuy(), D.db, o);
  }
  function msg(t, bad) {
    const m = q$('.gp-body .gp-msg');
    if (!m) return toast(t);
    m.hidden = false;
    m.textContent = t;
    m.classList.toggle('bad', !!bad);
  }
  function copy() {
    const t = listText();
    try {
      navigator.clipboard.writeText(t).then(
        () => msg('Kopiert.'),
        () => msg('Kopieren ging nicht – den Text oben markieren und kopieren.', true)
      );
    } catch (e) {
      msg('Kopieren ging nicht – den Text oben markieren und kopieren.', true);
    }
  }
  function download() {
    const t = listText(),
      name = (U.list === 'plan' ? 'pflanzplan' : 'einkaufsliste') + '-garten-ratscher.txt';
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([t + '\n'], { type: 'text/plain;charset=utf-8' }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 1500);
      msg('Als ' + name + ' heruntergeladen.');
    } catch (e) {
      msg('Herunterladen ging nicht – „Kopieren“ nehmen.', true);
    }
  }
  // print-friendly: the list alone in a new window (falls back to copying when pop-ups are blocked)
  function printList() {
    const w = window.open('', '_blank');
    if (!w) return msg('Das Fenster zum Drucken wurde blockiert – „Kopieren“ oder „Herunterladen“ nehmen.', true);
    w.document.write(
      '<!doctype html><meta charset="utf-8"><title>Garten Ratscher</title><pre style="font:13px/1.5 ui-monospace,monospace;white-space:pre-wrap">' +
        esc(listText()) +
        '</pre>'
    );
    w.document.close();
    w.focus();
    w.print();
  }
  function arm(a) {
    U.arm = a;
    if (U.el) renderBody();
    document.body.dataset.gparm = a ? '1' : '';
    KERN.emit('gplan:arm', { id: a && a.id ? a.id : null, gilde: a && a.guild ? a.guild : null });
  }
  const disarm = () => arm(null);
  function onClick(e) {
    const b = e.target.closest('button');
    if (!b || !U.el.contains(b)) return;
    const d = b.dataset;
    if (d.tab) {
      U.tab = d.tab;
      if (U.tab !== 'pflanzen' && U.arm && U.arm.id) U.arm = null;
      if (U.tab !== 'gilden' && U.arm && U.arm.guild) U.arm = null;
      renderBody();
      redraw();
    } else if (d.age !== undefined) setAge(+d.age);
    else if (d.pid) {
      if (U.arm && U.arm.id === d.pid) disarm();
      else {
        arm({ id: d.pid });
        if (U.mode === 'site') renderSite();
      }
    } else if (d.gid) {
      if (U.arm && U.arm.guild === d.gid) disarm();
      else arm({ guild: d.gid });
    } else if (d.f) {
      U.f.has(d.f) ? U.f.delete(d.f) : U.f.add(d.f);
      b.setAttribute('aria-pressed', U.f.has(d.f) ? 'true' : 'false');
      const fb = q$('[data-gp="filters"]');
      if (fb) fb.textContent = 'Filter' + (U.f.size ? ' (' + U.f.size + ')' : '');
      renderList();
    } else if (d.w !== undefined) {
      const w = U.warns[+d.w];
      if (w) focusItem(w.items[0]);
    } else if (d.list) {
      U.list = d.list;
      renderBody();
    } else if (d.sel !== undefined) focusItem(+d.sel);
    else if (d.gp) act(d.gp);
  }
  function act(a) {
    const it = ST.items[U.sel];
    if (a === 'close') close();
    else if (a === 'undo') undo();
    else if (a === 'fold') {
      const f = U.el.classList.toggle('folded');
      q$('[data-gp="fold"]').setAttribute('aria-expanded', f ? 'false' : 'true');
      q$('[data-gp="fold"]').textContent = f ? '▴' : '▾';
    } else if (a === 'show') setShow(!ST.show);
    else if (a === 'desel') select(-1);
    else if (a === 'del' && it) remove(U.sel);
    else if ((a === 'y-' || a === 'y+') && it && !planted(it)) {
      snap();
      const y = year();
      it.jahr = Math.max(y - 30, Math.min(y + 30, it.jahr + (a === 'y+' ? 1 : -1)));
      changed();
      renderSel();
    } else if (a === 'tips') {
      U.tips = !U.tips;
      renderSel();
    } else if (a === 'shade') {
      U.shade = !U.shade;
      if (!U.shade) U.probe = null;
      renderBody();
      redraw();
    } else if (a === 'filters') {
      U.fopen = !U.fopen;
      q$('.gp-chips').hidden = !U.fopen;
      q$('[data-gp="filters"]').setAttribute('aria-expanded', U.fopen ? 'true' : 'false');
    } else if (a === 'copy') copy();
    else if (a === 'dl') download();
    else if (a === 'print') printList();
    else if (a === 'site') siteMode(U.mode !== 'site');
    else if (a === 'plan') siteMode(false);
    else if (a === 'here') placeHere();
    else if (a === 'moveHere') moveHere();
    else if (a === 'ff1') timeLapse(1);
    else if (a === 'ff5') timeLapse(5);
  }
  function onInput(e) {
    const t = e.target;
    if (t.classList.contains('gp-q')) {
      U.q = t.value;
      renderList();
    } else if (t.classList.contains('gp-month')) setShade(+t.value, null);
    else if (t.classList.contains('gp-hour')) setShade(null, +t.value);
  }
  // a warning tapped: select its plant, bring it into view
  function focusItem(i) {
    const it = ST.items[i];
    if (!it) return;
    select(i);
    if (U.mode === 'plan' && P.mode === 'top') centerOn(it.x, it.y);
  }
  // ---------------- open, close, framing the garden ----------------
  const isSheet = () => stage.clientWidth < 640 && stage.clientHeight > stage.clientWidth;
  function panelShare() {
    if (!U.el || U.el.hidden) return 0;
    const r = U.el.getBoundingClientRect(),
      s = stage.getBoundingClientRect();
    return isSheet() ? Math.min(0.7, r.height / Math.max(1, s.height)) : Math.min(0.6, r.width / Math.max(1, s.width));
  }
  function frameGarden() {
    const W = stage.clientWidth,
      H = stage.clientHeight,
      bx = [-14, 18],
      by = [-46, 40];
    const sh = panelShare(),
      sheet = isSheet(),
      top = 70;
    const vw = sheet ? W : W * (1 - sh),
      vh = sheet ? H * (1 - sh) - top : H - top;
    const th = Math.max(((by[1] - by[0]) * H) / Math.max(80, vh), ((bx[1] - bx[0]) * H) / Math.max(80, vw));
    P.th = Math.min(th * 1.04, 168);
    centerOn(...LAGE.nach((bx[0] + bx[1]) / 2, (by[0] + by[1]) / 2));
  }
  // the middle of the free part of the picture (beside or above the panel, under the plan view's bar) shows (x, y)
  function centerOn(x, y) {
    const W = stage.clientWidth,
      H = stage.clientHeight,
      sh = panelShare(),
      sheet = isSheet(),
      top = 70,
      mpp = P.th / Math.max(1, H);
    const offX = sheet ? 0 : (W * sh) / 2,
      offY = sheet ? (H * sh) / 2 - top / 2 : -top / 2;
    const s = SITEPLAN.topWelt(offX * mpp, -offY * mpp); // lage: to the right and down on the screen
    P.tx = x + s[0];
    P.ty = y + s[1];
    markDirty();
  }
  // o.still (Garten gestalten): the planner works without changing the view
  async function open(o = {}) {
    makePanel();
    U.open = true;
    U.still = !!o.still;
    U.el.hidden = false;
    document.body.dataset.gplan = '1';
    const b = $('gplanbtn');
    if (b) b.setAttribute('aria-pressed', 'true');
    renderAges();
    renderUndo();
    renderBody();
    if (o.still) {
      /* the view stays */
    } else if (U.mode === 'plan') {
      if (P.mode !== 'top') go('draufsicht');
      requestAnimationFrame(() => frameGarden());
    } else renderSite();
    await loadData();
    renderBadge();
    renderBody();
    renderSel();
    view3d();
    recheck(true);
    redraw();
    if (D.test && !U.testHinted) {
      U.testHinted = true;
      toast('Gartenplaner mit Testdaten: die echten Pflanzendaten kommen noch.', 4200);
    }
  }
  function close() {
    if (!U.el) return;
    U.open = false;
    U.still = false;
    U.el.hidden = true;
    U.arm = null;
    U.drag = null;
    U.probe = null;
    document.body.dataset.gplan = '';
    document.body.dataset.gparm = '';
    const b = $('gplanbtn');
    if (b) b.setAttribute('aria-pressed', 'false');
    if (U.mode === 'site') siteMode(false, true);
    view3d();
    redraw();
  }
  // ---------------- on site: walking in the garden, setting the chosen plant in front of the player ----------------
  function front(d = 2.2) {
    const a = (P.yaw * Math.PI) / 180;
    return [P.x + Math.sin(a) * d, P.y + Math.cos(a) * d];
  }
  function renderSite() {
    if (!U.el) return;
    const on = U.mode === 'site';
    U.el.classList.toggle('site', on);
    q$('.gp-site').hidden = !on;
    q$('[data-gp="site"]').textContent = on ? 'Draufsicht' : 'Vor Ort';
    const p = U.arm && U.arm.id ? D.db.byId.get(U.arm.id) : null,
      it = ST.items[U.sel];
    q$('.gp-sitehint').textContent = p
      ? M.fullName(p) + ': „Hier setzen“ setzt sie zwei Schritte vor dir.'
      : 'Im Reiter „Pflanzen“ eine Pflanze wählen – oder eine gesetzte antippen in der Draufsicht und hier „hierher“ holen.';
    q$('[data-gp="here"]').disabled = !p;
    q$('[data-gp="moveHere"]').disabled = !it;
  }
  function siteMode(on, quiet) {
    U.mode = on ? 'site' : 'plan';
    if (on) {
      U.tab = 'pflanzen';
      const it = ST.items[U.sel];
      if (P.mode !== 'walk') go('garten');
      // stand a few steps south of the selected plant, looking at it
      if (it) {
        P.x = it.x;
        P.y = it.y - 4.5;
        P.yaw = 0;
        P.pitch = 2;
      }
      document.body.dataset.gpsite = '1';
    } else {
      document.body.dataset.gpsite = '';
      if (!quiet && U.open) {
        go('draufsicht');
        requestAnimationFrame(() => frameGarden());
      }
    }
    renderSite();
    renderBody();
    view3d();
    redraw();
  }
  function placeHere() {
    if (!U.arm || !U.arm.id) return -1;
    const [x, y] = front();
    const i = add(U.arm.id, x, y);
    toast(M.fullName(D.db.byId.get(U.arm.id)) + ' gesetzt.', 2200);
    renderSite();
    return i;
  }
  // V65 zu Fuß (gg/gg_zufuss.js): a planned plant held in the hand is drawn at (x, y); nothing of the plan changes. halte(null): where the plan has it
  function halte(i, x, y) {
    const war = HAELT;
    HAELT = i == null || !ST.items[i] ? null : { i, x, y };
    if ((HAELT || war) && D.st === 'ok')
      GP3D.sync(entries(), { month: seasonMonth(), monatF: ZEIT ? ZEIT.monatF : null, flott: !!HAELT }); // (flott: no fruit is hung, no trunk made a wall under way)
  }
  // … a planned plant moved in one step (one „Rückgängig“); what is in the ground stays
  function moveTo(i, x, y) {
    const it = ST.items[i];
    if (!it || planted(it) || it.sch) return false;
    snap();
    it.x = r2(x);
    it.y = r2(y);
    changed();
    renderSel();
    return true;
  }
  function moveHere() {
    const it = ST.items[U.sel];
    if (!it || planted(it) || it.sch) return false;
    snap();
    const [x, y] = front();
    [it.x, it.y] = GBLAGE.rund(x, y, r2);
    changed();
    renderSel();
    return true;
  }
  // ---------------- on site through the action button (KERN.act): set the chosen plant, fetch the selected one ----------------
  const onSite = () => U.open && U.mode === 'site' && D.st === 'ok' && P.mode === 'walk';
  const frontPos = () => {
    const [x, y] = front();
    return [x, y, P.feet + 0.4];
  };
  KERN.act({
    id: 'gplan:here',
    r: 3,
    prio: 0.6,
    label: () => (onSite() && U.arm && U.arm.id ? M.fullName(D.db.byId.get(U.arm.id)) + ' hier setzen' : null),
    pos: frontPos,
    run: () => placeHere(),
    gest3: 'pickupLow',
  });
  KERN.act({
    id: 'gplan:move',
    r: 3,
    prio: 0.5,
    label: () => {
      const it = ST.items[U.sel];
      return onSite() && !(U.arm && U.arm.id) && it && !planted(it) && !it.sch
        ? M.fullName(D.db.byId.get(it.id)) + ' hierher'
        : null;
    },
    pos: frontPos,
    run: () => moveHere(),
  });
  // on site: a yellow ring round the selected plant, a white one where „hier setzen“ would put the chosen plant (updated when the
  // walker moves or turns, or the choice changes – not every frame)
  let markKey = '';
  function siteMarks() {
    if (!onSite()) {
      if (markKey) {
        markKey = '';
        GP3D.marks([]);
      }
      return;
    }
    const it = ST.items[U.sel],
      f = U.arm && U.arm.id ? front() : null,
      key = [it ? it.x + ',' + it.y : '', f ? f[0].toFixed(2) + ',' + f[1].toFixed(2) : ''].join('|');
    if (key === markKey) return;
    markKey = key;
    const R = [];
    if (it) {
      const p = D.db.byId.get(it.id),
        age = p ? ageNow(it, p) : null,
        s = p ? M.sizeAt(p, age === null ? 0 : age, M.seedOf(it)) : null;
      R.push({ x: it.x, y: it.y, r: s ? Math.max(0.35, Math.min(1.2, s.w / 2)) : 0.5, hex: '#ffd24a' });
    }
    if (f) R.push({ x: f[0], y: f[1], r: 0.3, hex: '#ffffff' });
    GP3D.marks(R);
  }
  // a start situation: ?szenario=gartenplaner opens the planner over the garden (tests, the menu's „Direkt zu …“)
  KERN.scenario('gartenplaner', { label: 'Gartenplaner', order: 14, run: () => open() });
  // ---------------- keys, the menu entry, the frame tick, the start ----------------
  // Strg+Z while the planner is open undoes the planner's last change first (before the plan view's own undo of buildings and fences)
  window.addEventListener(
    'keydown',
    e => {
      if (!U.open || !UNDO.length || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (document.body.dataset.gg) return; // Garten gestalten: one undo for everything (gg/gg_rahmen.js)
      if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey)) {
        undo();
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true
  );
  window.addEventListener('keydown', e => {
    if (!U.open || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (document.body.dataset.gg) return;
    if ((e.key === 'Delete' || e.key === 'Backspace') && U.sel >= 0 && P.mode === 'top') {
      remove(U.sel);
      e.preventDefault();
    } else if (e.key === 'Escape' && U.arm) disarm();
  });
  const mb = $('gplanbtn');
  if (mb)
    mb.addEventListener('click', () => {
      HUD.setMenu(false);
      if (U.open && U.mode === 'plan' && P.mode === 'top') close();
      else open();
    });
  let lastMode = P.mode,
    acc = 0,
    lastMonth = 0;
  const inUse = () => ST.kuebel.length > 0 || ST.items.some(it => planted(it) || it.sch);
  KERN.tick(dt => {
    if (P.mode !== lastMode) {
      lastMode = P.mode;
      // left the plan view (its „Fertig“, a place in the menu): the planner closes; in the plan view again: back to planning
      if (U.open && U.mode === 'plan' && P.mode !== 'top' && !U.still) close();
      else if (U.open && U.mode === 'site' && P.mode === 'top') siteMode(false, true);
      else if (U.open && U.mode === 'site') renderSite();
    }
    siteMarks();
    if ((U.open && !U.still) || D.st !== 'ok' || !ST.items.length) return;
    acc += dt;
    if (acc < 2) return;
    acc = 0;
    // a new month (season) or a new garden day (the planted plants grow): the 3D garden anew
    const m = gameMonth();
    if (m !== lastMonth || (gday() !== v3day && inUse())) {
      lastMonth = m;
      view3d();
    }
  }, 'gplan/gplan');
  // a plan saved with „im Garten: an“ stands in the garden after a reload: its data load once the model stands (not before)
  whenLoaded(() => {
    if ((ST.show && ST.items.length) || inUse())
      setTimeout(() => {
        loadData().then(() => {
          view3d();
          recheck(true);
        });
      }, 1500);
  });
  const api = {
    zeitreise, // natur-jahre
    open,
    close,
    loadData,
    add,
    remove,
    select,
    placeGuild,
    setAge,
    setShow,
    setShade,
    siteMode,
    placeHere,
    moveHere,
    moveTo, // V65 zu Fuß
    halte,
    probe,
    undo,
    redo,
    alsEins, // v25-haerte
    plannedGet,
    plannedSet,
    leihe, // v43-vor
    plannedClear,
    info,
    setYear,
    tausche, // v26-menue
    LCOL,
    listText,
    changed,
    timeLapse,
    entries,
    view3d,
    gday,
    gameDay,
    year,
    seasonMonth,
    ageNow,
    inGround,
    toBuy,
    onSite,
    setFrei(v) {
      U.frei = !!v;
      if (U.open && U.tab === 'garten') renderBody();
      return U.frei;
    },
    get frei() {
      return U.frei;
    },
    get ready() {
      return D.st === 'ok';
    },
    // buying is possible (gplan/gplan_shop.js sets it when the nursery exists)
    shop: false,
    frameGarden,
    site,
    pavillon,
    shadows,
    arm,
    get state() {
      return ST;
    },
    get ui() {
      return U;
    },
    get data() {
      return D;
    },
    get warnings() {
      return U.warns;
    },
    M,
    SUN: GPSUN,
    RULES: GPRULES,
    G3: GP3D,
  };
  return api;
})();
window.GPLAN = GPLAN;
