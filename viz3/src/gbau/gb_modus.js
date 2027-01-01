// ===================== feat/gartenbau 6: the mode „Garten & Bau planen“ – bar, catalogue, properties, plan view, the saved plan (GBAU) =====================
// Falko, 2.12.2026: a separate mode specialised in planning garden and buildings, „um zu inspirieren und auszuprobieren … nützlich und
// einfach nutzbar und realistisch“. Menü → Gestalten → „Garten & Bau planen“ (?szenario=gartenbau). The mode's bar switches the
// catalogue (Bauten here, Pflanzen = the garden planner gplan/gplan.js in the same place) and the view (Plan, 3D, Begehen). A building
// is chosen in the catalogue and set by a tap in the plan (or „Hier setzen“ on site); dragging moves it, the round handle turns it;
// its options (size, roof, cladding, colour, door, windows, porch, foundation, furnishing) change it at once in plan and 3D garden.
// The adviser (gbau/gb_regeln.js: building law and practice) and the timber and material list with a rough cost (gbau/gb_liste.js)
// follow every change. Saved: pav-gbau-v1 { v: 1, nid, items: [{ id, typ, x, y, az, o }] } – the planned buildings stand in the garden
// also outside the mode.
import { SAVE } from '../core/save.js';
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty, whenLoaded } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { GGIMBILD } from '../gg/gg_im_bild.js';
import { go, besuchEnde } from '../game/player.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { STREAM } from '../garden/stream_geo.js'; // planer-pruefer
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL } from '../gplan/gplan_model.js';
import { GBKAT } from './gb_katalog.js';
import { GBPAV } from './gb_pavillon.js';
import { GBBAU } from './gb_bau.js';
import { GBBEHALTEN } from './gb_behalten.js'; // planer/ladegewicht
import { GERAET } from '../boot/geraet.js';
import { GBOEFFREIN } from './gb_oeffnung_rein.js';
import { GB3D } from './gb_3d.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GBLAGE } from './gb_lage.js';
import { GBRAHMEN } from './gb_rahmen.js';
import { GBFREMD } from './gb_fremd.js'; // v25-haerte
import { GBREGELN } from './gb_regeln.js';
import { GBFORM } from './gb_form.js';
import { GBSPATEN } from './gb_spaten_rein.js'; // v25-sinn
import { GBTRAUFE } from './gb_traufe_rein.js'; // v25-sinn
import { GBSTRAUCHREIN } from './gb_strauch_rein.js'; // v25-sinn
import { VSKERN } from '../vs/vs_kern.js'; // natur-versorgung
import { VSWORT } from '../vs/vs_waerme_ort.js'; // natur-waerme
import { GBLISTE } from './gb_liste.js';
import { GBEINKAUF } from './gb_einkauf.js'; // planer-pruefer
import { GBPROJ } from './gb_projekte.js';
import { GBBLATT } from './gb_blatt.js'; // planer-pruefer
import { GBMASS } from './gb_massblatt.js'; // planer-pruefer
import { GBBUDGET } from './gb_budget.js'; // natur-budget
import { GBBEST } from './gb_bestand.js';
import { GBANBAU } from './gb_anbau.js';
import { GBUFER } from './gb_bachufer.js'; // natur-bach
import { GBHANGBACH } from './gb_hangbach.js'; // planer-gutachten
import { GBSTOSS } from './gb_linie_stoss.js'; // natur-linien
import { GBUMBAUREIN } from './gb_umbau_rein.js';
import { GBHUELLE } from './gb_huelle.js'; // echt-bauen umbau
import { GBLADE } from './gb_lade_rein.js'; // garten-laden: what the saved plan keeps when it is read back
export const GBAU = (() => {
  const KS = SAVE.key('pav-gbau-v1', {
    owner: 'gbau',
    kind: 'json',
    def: null,
    // lage: a plan saved with the garden in its other place is converted (the text as it was is kept beside it)
    migrate: v => GBLAGE.aus('pav-gbau-v1', v, GBRAHMEN.plan),
    // (v25-haerte: single things that are not known do not break the plan: GBFREMD)
    check: v => v === null || (!!v && typeof v === 'object' && v.v === 1 && Array.isArray(v.items)),
  });
  // entw: the drafts – cur is the one in ST.items, the others wait in rest (Falko: „Entwürfe vergleichen“)
  // best: the draft's changes to the buildings of today (gbau/gb_bestand.js – garten-bestand V20s)
  // fremd: what this version does not know of the draft shown (gbau/gb_fremd.js); the waiting drafts have their own
  const ST = { v: 1, nid: 1, items: [], best: {}, fremd: null, entw: { cur: 'A', rest: {} } };
  const SLOTS = ['A', 'B', 'C'];
  // Garten gestalten (gg/gg_rahmen.js): up to eight drafts, each with a name and with its planned plants
  const ALLE = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const okPfl = L =>
    Array.isArray(L) && L.every(e => !!e && typeof e.id === 'string' && Number.isFinite(e.x) && Number.isFinite(e.y));
  // a draft's changes to the buildings of today, cleaned up: only known buildings, only real changes (garten-bestand V20t: the small
  // things of today too, 'h:' + their key)
  function bestOf(b) {
    const out = {};
    if (b && typeof b === 'object' && !Array.isArray(b)) {
      for (const k of GBBEST.schluessel()) {
        const c = GBBEST.norm(b[k], k);
        if (c) out[k] = c;
      }
      // trees of today felled in the draft (their index in the site's list)
      const L = GBBEST.baeumeOf(b.baeume);
      if (L.length) out.baeume = L;
      // garten-umbau (V20z): buildings of today with a new coat of paint or roof covering ({ [key]: { farbe?, dach? } })
      const um = GBUMBAUREIN.norm(b.umbau);
      if (um) out.umbau = um;
      // echt-bauen umbau: openings of buildings of today closed, new ones set ({ [key]: { zu, neu } })
      const oe = GBHUELLE.norm(b.oeff);
      if (oe) out.oeff = oe;
    }
    return out;
  }
  const bestN = b => Object.keys(b || {}).length;
  // v25-haerte: a draft as it was stored, split into what this version knows and what waits (gbau/gb_fremd.js)
  const trenne = d => {
    const K = new Set([...GBBEST.schluessel(), 'baeume', 'umbau', 'oeff']);
    return GBFREMD.trenne(d, GBKAT.typ, k => K.has(k));
  };
  const U = {
    on: false,
    kat: 'bauten',
    tab: 'katalog',
    grp: 'alle',
    focus: null,
    arm: null,
    sel: 0,
    drag: null,
    el: null,
    bar: null,
    warns: [],
    fremdN: 0, // v25-haerte: things of the drafts only a newer version knows
    sagte: false, // v25-haerte: said that nothing is kept
    undo: [],
    redo: [],
    view: 'plan',
    tgt0: null,
    built: new Map(),
    war: GBBEHALTEN.neu(GERAET.finger ? 0 : 90), // planer/ladegewicht: builds of what went (on a phone there is no room for them)
    oeff: new Map(),
  };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const de = (v, n = 1) => (+v).toFixed(n).replace('.', ',');
  const tausend = v => (+v).toLocaleString('de-DE'); // (as on the cards of the library)
  const r1 = v => Math.round(v * 10) / 10;
  function load() {
    const v = SAVE.get(KS);
    if (!v) return;
    // v25-haerte: what is known comes into the plan, the rest is handed on with it
    const T = trenne(v);
    U.fremdN = T.n;
    // garten-laden: a reloaded item keeps what identifies and makes it – no trace of this visit may survive the reload
    ST.items = GBLADE.items(T.items);
    ST.fremd = T.fremd;
    ST.nid = GBFREMD.nid(v.nid, T);
    ST.best = bestOf(T.best);
    const e = v.entw;
    if (e && ALLE.includes(e.cur) && e.rest && typeof e.rest === 'object') {
      ST.entw = { cur: e.cur, rest: {}, namen: {} };
      for (const k of ALLE) {
        if (k !== e.cur && e.rest[k] && Array.isArray(e.rest[k].items)) {
          const q = trenne(e.rest[k]);
          U.fremdN += q.n;
          ST.entw.rest[k] = { items: q.items, nid: GBFREMD.nid(e.rest[k].nid, q), best: bestOf(q.best) };
          if (q.fremd) ST.entw.rest[k].fremd = q.fremd;
          if (okPfl(e.rest[k].pfl)) ST.entw.rest[k].pfl = e.rest[k].pfl.map(GPMODEL.kurz);
        }
        const nm = e.namen && e.namen[k];
        if (typeof nm === 'string' && nm.trim()) ST.entw.namen[k] = nm.trim().slice(0, 40);
      }
    }
  }
  let liest = false; // v25-haerte: the plan is being read again – nothing to keep
  let PR = null; // v43-vor: the draft while a proposal is tried on in its place (probe)
  const schreib = () =>
    SAVE.set(KS, {
      v: 1,
      ...GBLAGE.marke(),
      nid: ST.nid,
      items: ST.items,
      best: ST.best,
      ...(ST.fremd ? { fremd: ST.fremd } : {}),
      entw: ST.entw,
    });
  function save() {
    if (liest || PR || schreib()) return;
    // v25-haerte: the browser keeps nothing – its store is full, or this is a private window. First the earlier states give way (gg/gg_staende.js), and if
    // that does not help it is said, once: an hour of planning would be gone with the window
    if (window.GGSTAENDE && window.GGSTAENDE.weniger() && schreib()) return;
    if (U.sagte || (SAVE.persistent() && !SAVE.problems.some(q => q.key === KS && q.what === 'write'))) return;
    U.sagte = true;
    toast(
      'Dieser Browser hebt den Plan gerade nicht auf (privates Fenster oder Speicher voll). Bitte als Datei sichern: „+“ neben den Entwürfen.',
      9000,
      true // (it is said once: no hint may push it away, core/meldung.js)
    );
  }
  // lage: 10 cm along the garden's own axes, whole degrees from its „up“ (without ?lage=echt: along the site's, as ever)
  const ort1 = (x, y) => GBLAGE.rund(x, y, r1);
  const azVor = T => GBLAGE.lies(T.def.veranda > 0 ? 0 : 270); // a thing's usual heading
  // another draft becomes the plan; the one shown waits. A draft never used starts empty.
  function draft(k) {
    probe(null); // v43-vor
    if (!ALLE.includes(k) || k === ST.entw.cur) return false;
    // the plants planned (not those in the ground) belong to the draft; a draft from before knows none and keeps those shown
    const pfl = GPLAN.plannedGet ? GPLAN.plannedGet() : null;
    ST.entw.rest[ST.entw.cur] = { items: ST.items, nid: ST.nid, best: ST.best };
    if (pfl) ST.entw.rest[ST.entw.cur].pfl = pfl;
    if (ST.fremd) ST.entw.rest[ST.entw.cur].fremd = ST.fremd;
    const n = ST.entw.rest[k] || { items: [], nid: 1, pfl: pfl ? [] : undefined };
    delete ST.entw.rest[k];
    ST.items = n.items;
    ST.nid = n.nid;
    ST.best = bestOf(n.best);
    ST.fremd = n.fremd || null;
    ST.entw.cur = k;
    U.focus = null;
    U.sel = 0;
    U.undo = [];
    U.redo = [];
    wegleg();
    U.oeff.clear();
    if (n.pfl && GPLAN.plannedSet) GPLAN.plannedSet(n.pfl);
    changed();
    KERN.emit('gbau:entwurf', { k });
    return true;
  }
  // ---------------- v43-vor (Falko, 25.12.2026: „Ich brauche eine Möglichkeit, deine Vorschläge umgesetzt im Spiel zu sehen“) ----------------
  // As long as one looks at a proposal (gg/gg_vor.js) another set of things stands in the draft's place. Nothing of it is kept – a page closed in the middle
  // opens with the draft as it was –, and probe(null) puts back the draft with its plants and its steps of „Rückgängig“.
  //   d: { items: [{ id?, typ, x, y, az, o }], best, pflanzen: [{ id, x, y, jahr? }] }
  function probe(d) {
    if (!d) {
      if (!PR) return false;
      const a = PR;
      Object.assign(ST, { items: a.items, nid: a.nid, best: a.best, fremd: a.fremd });
      U.undo = a.undo;
      U.redo = a.redo;
      neuGebaut();
      if (GPLAN.leihe) GPLAN.leihe(null);
      changed();
      PR = null;
      KERN.emit('gbau:probe', { an: false });
      return true;
    }
    if (!PR) {
      PR = { items: ST.items, nid: ST.nid, best: ST.best, fremd: ST.fremd, undo: U.undo, redo: U.redo };
      KERN.emit('gbau:probe', { an: true });
    }
    let nid = 1 + Math.max(0, ...(d.items || []).map(e => e.id | 0));
    ST.items = (d.items || []).map(e => ({
      id: e.id || nid++,
      typ: e.typ,
      x: e.x,
      y: e.y,
      az: e.az,
      o: JSON.parse(JSON.stringify(e.o || {})),
    }));
    ST.nid = nid;
    ST.best = bestOf(d.best);
    ST.fremd = null;
    U.undo = [];
    U.redo = [];
    neuGebaut();
    if (GPLAN.leihe) GPLAN.leihe(d.pflanzen || []);
    changed();
    return true;
  }
  const neuGebaut = () => {
    U.sel = 0;
    U.focus = null;
    wegleg();
    U.oeff.clear();
  };
  const draftName = (k, name) => {
    if (!ST.entw.namen) ST.entw.namen = {};
    if (name !== undefined && ALLE.includes(k)) {
      if (name && String(name).trim()) ST.entw.namen[k] = String(name).trim().slice(0, 40);
      else delete ST.entw.namen[k];
      save();
    }
    return ST.entw.namen[k] || '';
  };
  const draftUsed = k =>
    k === ST.entw.cur ||
    !!(
      ST.entw.rest[k] &&
      (ST.entw.rest[k].items.length ||
        (ST.entw.rest[k].pfl || []).length ||
        bestN(ST.entw.rest[k].best) ||
        ST.entw.rest[k].fremd)
    );
  // a new draft filled with things and plants (an idea, a copy), shown at once; null when all eight are taken
  function draftNew(name, d = {}) {
    const k = ALLE.find(q => !draftUsed(q));
    if (!k) return null;
    let nid = 1;
    const alt = new Map(); // natur-versorgung: old ids → new ones (a line names its two ends)
    // (v25-haerte: what this version does not know – a file from the preview – waits in the draft instead of being left out)
    const items = [...(d.items || []), ...((d.fremd && d.fremd.items) || [])]
      .filter(e => e && typeof e.typ === 'string' && [e.x, e.y].every(Number.isFinite))
      .map(e => {
        // (v25-haerte: where it was, to a tenth of a millimetre – a copy or a file rounded to 10 cm and whole degrees tore the corners of a fence
        // apart that had met exactly)
        const [x, y] = e.typ === 'leitung' ? [e.x, e.y] : [e.x, e.y].map(v => Math.round(v * 1e4) / 1e4);
        if (Number.isInteger(e.id)) alt.set(e.id, nid);
        return {
          id: nid++,
          typ: e.typ,
          x,
          y,
          az: Number.isFinite(e.az) ? Math.round((((e.az % 360) + 360) % 360) * 1e4) / 1e4 : GBLAGE.lies(270),
          // (v25-haerte: a copy of its own, down to the furniture and the points of a line – not the same lists in two drafts)
          o: JSON.parse(JSON.stringify(e.o || {})),
        };
      });
    for (const it of items)
      if (it.typ === 'leitung')
        for (const q of ['von', 'nach'])
          if (Array.isArray(it.o[q]) && typeof it.o[q][0] === 'number')
            it.o[q] = [alt.get(it.o[q][0]) || 0, it.o[q][1]];
    const T = trenne({ items, best: d.best, fremd: { best: d.fremd && d.fremd.best } });
    ST.entw.rest[k] = {
      items: T.items,
      nid,
      pfl: okPfl(d.pflanzen) ? d.pflanzen.map(GPMODEL.kurz) : [],
      best: bestOf(T.best),
      ...(T.fremd ? { fremd: T.fremd } : {}),
    };
    draftName(k, name || '');
    draft(k);
    return k;
  }
  function draftClear(k) {
    if (!ALLE.includes(k) || k === ST.entw.cur) return false;
    delete ST.entw.rest[k];
    if (ST.entw.namen) delete ST.entw.namen[k];
    save();
    KERN.emit('gbau:entwurfweg', { k });
    return true;
  }
  // v61: a draft taken out of the eight, and put back as it was: „Rückgängig“ of a ready-made garden laid over an untouched one (gg/gg_ideen.js zeigeImRahmen)
  function draftRaus(k) {
    const d = { r: ST.entw.rest[k], n: draftName(k) };
    return d.r && draftClear(k) ? d : null;
  }
  function draftRein(k, d) {
    if (!d || !ALLE.includes(k) || draftUsed(k)) return false;
    ST.entw.rest[k] = d.r;
    draftName(k, d.n);
    return true;
  }
  // the plan shown, copied into another draft (which it replaces)
  function draftCopy(k) {
    if (!ALLE.includes(k) || k === ST.entw.cur) return false;
    ST.entw.rest[k] = JSON.parse(schnapp());
    if (GPLAN.plannedGet) ST.entw.rest[k].pfl = GPLAN.plannedGet();
    save();
    KERN.emit('gbau:entwurfweg', { k });
    render();
    return true;
  }
  const draftN = k => (k === ST.entw.cur ? ST.items.length : ST.entw.rest[k] ? ST.entw.rest[k].items.length : 0);
  const item = id => ST.items.find(it => it.id === id) || null;
  const sel = () => item(U.sel);
  // the construction of an item (cached by its options – the plan view asks for it at every redraw)
  // (planer/ladegewicht: what goes is put away for a while, and the garden takes its copy from here: gb_3d.js gebaut)
  function wegleg(bleibt) {
    for (const [id, e] of U.built)
      if (!bleibt || !bleibt(id)) {
        U.war.leg(e.k, e.B);
        U.built.delete(id);
      }
  }
  function built(it) {
    const k = it.typ + '|' + JSON.stringify(it.o);
    let e = U.built.get(it.id);
    if (!e || e.k !== k) U.built.set(it.id, (e = { k, B: GB3D.vorB(k) || U.war.nimm(k) || GBBAU.build(it.typ, it.o) })); // v25-fluss: vorB
    return e.B;
  }
  // the openings as lines on the outer wall (GBOEFFREIN.striche), cached while built(it) stands - the same key as built's
  function oeff(it) {
    const k = it.typ + '|' + JSON.stringify(it.o);
    let e = U.oeff.get(it.id);
    if (!e || e.k !== k) U.oeff.set(it.id, (e = { k, S: GBOEFFREIN.striche(it.o, GBKAT.typ(it.typ)) }));
    return e.S;
  }
  // ---------------- changes ----------------
  const schnapp = () =>
    JSON.stringify({ items: ST.items, nid: ST.nid, best: ST.best, ...(ST.fremd ? { fremd: ST.fremd } : {}) });
  // v25-haerte: several changes as one step (GG.verlauf.gruppe): only the plan before the first of them is kept. Of forty steps three ready-made corners
  // of fourteen things each were more: taking them back one after the other left two of the first standing. As many steps as the workplace's list has.
  // (vor: the plan as it was before an act that turned out to change something)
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
  // v25-werkstatt: what follows from the change before (the machines of a hall that was moved) belongs to its step: taken back with it
  function dazu(fn) {
    if (eins) return fn();
    eins = { da: true };
    try {
      return fn();
    } finally {
      eins = null;
    }
  }
  function snap(vor) {
    if (eins && eins.da) return;
    if (eins) eins.da = true;
    U.undo.push(vor || schnapp());
    if (U.undo.length > 80) U.undo.shift();
    U.redo.length = 0;
    KERN.emit('gbau:schritt', {});
  }
  function undo() {
    if (PR) return false; // v43-vor
    const s = U.undo.pop();
    if (!s) return false;
    U.redo.push(schnapp());
    const v = JSON.parse(s);
    ST.items = v.items;
    ST.nid = v.nid;
    ST.best = bestOf(v.best);
    ST.fremd = v.fremd || null;
    if (!item(U.sel)) U.sel = 0;
    changed();
    return true;
  }
  function redo() {
    const s = U.redo.pop();
    if (!s) return false;
    U.undo.push(schnapp());
    const v = JSON.parse(s);
    ST.items = v.items;
    ST.nid = v.nid;
    ST.best = bestOf(v.best);
    ST.fremd = v.fremd || null;
    if (!item(U.sel)) U.sel = 0;
    changed();
    return true;
  }
  let checkT = 0;
  // the plants of the planner, grown up: [{ x, y, r, tree, name }]
  function plantsNow() {
    const plants = [];
    try {
      if (GPLAN.ready)
        for (const e of GPLAN.entries()) {
          const g = GPMODEL.sizeAt(e.p, 999, e.seed);
          plants.push({
            id: e.p.id,
            x: e.x,
            y: e.y,
            r: g.w / 2,
            tree: GPMODEL.isTree(e.p),
            name: e.p.name,
            ertrag: (e.p.funktionen || []).includes('ertrag'),
          });
        }
    } catch (e) {}
    return plants;
  }
  // what a draft comes to – for the comparison of A, B and C (Falko: „Entwürfe vergleichen“)
  function draftSum(k) {
    const items = k === ST.entw.cur ? ST.items : (ST.entw.rest[k] || { items: [] }).items,
      R = { k, n: items.length, bauten: 0, geb: 0, m3: 0, alles: 0, eigen: 0, warn: 0, hint: 0 },
      L = [];
    if (GHOST.size > 240) GHOST.clear();
    for (const it of items) {
      const B = ghostB(it.typ, it.o);
      if (!B) continue;
      const S = GBLISTE.summe(B);
      R.m3 += S.m3;
      R.alles += S.alles;
      R.eigen += S.eigen;
      if (B.facts.geschlossen) {
        R.bauten++;
        R.geb += B.facts.grund;
      }
      L.push({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B });
    }
    // garten-umbau2: the material of the draft's rebuilding of buildings of today counts – bought; each building one part
    try {
      const um = (k === ST.entw.cur ? ST.best : (ST.entw.rest[k] || {}).best || {}).umbau;
      for (const e of window.GBUMBAU && window.GBUMBAU.liste ? window.GBUMBAU.liste(um) : []) {
        const eur = GBUMBAUREIN.kosten(e.M, e.c).summe;
        if (!eur) continue;
        R.alles += eur;
        R.eigen += eur;
        R.n++;
      }
      // echt-bauen umbau: openings in the walls of buildings of today
      for (const e of GBHUELLE.liste((k === ST.entw.cur ? ST.best : (ST.entw.rest[k] || {}).best || {}).oeff)) {
        R.alles += e.eur;
        R.eigen += e.eur;
        R.n++;
      }
    } catch (e) {} // garten-umbau2
    // V64: its trees and shrubs (gg/gg_rahmen.js summe)
    const pfl = GBPROJ.pflanzSumme(
      k === ST.entw.cur ? (GPLAN.ready && GPLAN.plannedGet ? GPLAN.plannedGet() : []) : (ST.entw.rest[k] || {}).pfl,
      GPLAN.data && GPLAN.data.db
    );
    R.alles += pfl.eur;
    R.eigen += pfl.eur;
    try {
      for (const w of GBREGELN.check(L, GPLAN.site ? GPLAN.site() : null, { plants: plantsNow() })) {
        if (w.lvl === 'warn') R.warn++;
        else if (w.lvl === 'hint' && !GBREGELN.RAT.has(w.k)) R.hint++; // (V65: what is only good to know does not count)
      }
    } catch (e) {}
    return R;
  }
  // (garten-berater-kleines, V21o) the small things of today for the adviser: where they stand in this draft, as polygons
  function dingeNow() {
    try {
      if (!GBBEST || typeof GBBEST.dinge !== 'function') return [];
      return GBBEST.dinge()
        .filter(d => d && !d.weg && !d.fehlt && d.r)
        .map(d => ({
          key: d.key,
          name: d.name,
          P: GBREGELN.corners({ x: d.r.c[0], y: d.r.c[1], az: d.r.az }, [-d.r.hx, d.r.hx, -d.r.hy, d.r.hy]),
        }));
    } catch (e) {
      return [];
    }
  }
  function recheck() {
    const site = GPLAN.site ? GPLAN.site() : null,
      plants = plantsNow(),
      dinge = dingeNow();
    U.warns = GBREGELN.check(
      ST.items.map(it => ({ id: it.id, typ: it.typ, x: it.x, y: it.y, az: it.az, B: built(it) })),
      site,
      { plants, dinge, last: true } // natur-last: last – with snow and storm
    );
    // v25-sinn: a footing, a post or a tree over a cable in the ground
    if (ST.items.some(it => it.typ === 'leitung'))
      U.warns.push(
        ...GBSPATEN.pruefe(
          ST.items.map(it => {
            const B = it.typ === 'leitung' ? null : built(it);
            return { ...it, name: B && B.facts.name, P: B && GBREGELN.grundriss(it, B) };
          }),
          plants
        )
      );
    // v25-sinn: what the snow slides onto from a smooth roof
    U.warns.push(
      ...GBTRAUFE.pruefe(
        ST.items.flatMap(it => {
          const B = it.typ === 'leitung' ? null : built(it),
            m = it.o && it.o.moebel && it.o.moebel[0],
            d = m && window.GGDATEN ? window.GGDATEN.byId.get(m.d) : null;
          if (!B || !B.facts || !B.foot) return [];
          const sitz = (d && d.kat === 'sitzen') || /bank|sitzpav|platz|terrasse/.test(it.typ);
          return [
            {
              ...it,
              B,
              name: d ? d.name : B.facts.name,
              P: GBREGELN.grundriss(it, B),
              art: sitz ? 'sitz' : /^weg/.test(it.typ) ? 'weg' : null,
            },
          ];
        })
      )
    );
    // v25-sinn: the shrubs of today that go for it, and when one may dig them out
    for (const it of ST.items) {
      const L = window.GBSTRAUCH ? window.GBSTRAUCH.weg(it.id) : [];
      if (L.length)
        U.warns.push({
          id: it.id,
          lvl: 'hint',
          k: 'strauch-heute',
          s: L.map(q => ({ kind: q.kind, wo: `${Math.round(q.x * 100)}/${Math.round(q.y * 100)}` })), // (V65: which ones: the window names each once)
          ...GBSTRAUCHREIN.hinweis(L, built(it).facts.name),
        });
    }
    // what only the terrain knows: water lies level
    for (const it of ST.items) {
      // (planer-gutachten: a brook down the slope, drawn as a line: the height its pump lifts)
      if (it.typ === GBHANGBACH.ID && KERN.ground) U.warns.push(...GBHANGBACH.gelaende(it, built(it), KERN.ground), ...GBHANGBACH.kosten(it, built(it), GBLISTE.summe(built(it)).alles)); // prettier-ignore
      // (garten-wasser V21f: every pond; a brook's pieces lie level too – it runs down in steps)
      const art = GBKAT.wasser(it.typ),
        inf = art ? GB3D.info(it.id) : null;
      if (inf && art === 'teich' && inf.relief > 0.3)
        U.warns.push({
          id: it.id,
          lvl: 'hint',
          k: 'teich-hang',
          text: `${GBKAT.typ(it.typ).name}: das Gelände fällt hier um ${de(inf.relief)} m – ein Teich braucht einen ebenen Platz.`,
          grund:
            'Wasser steht waagerecht: am Hang müsste das untere Ufer als Damm aufgeschüttet und verdichtet werden. Oft liegt ein paar Meter weiter eine ebenere Stelle – den Teich im Plan verschieben und hier wieder nachsehen.',
        });
      else if (inf && art === 'lauf' && inf.relief > 0.25)
        U.warns.push({
          id: it.id,
          lvl: 'hint',
          k: 'bach-stufe',
          text: `Bachlauf: auf diesem Stück fällt das Gelände um ${de(inf.relief)} m – in kürzeren Stücken abstecken oder den „Bachlauf am Hang“ nehmen.`,
          grund:
            'Ein Bachlauf wird als Treppe aus flachen Becken gebaut: jedes Stück liegt waagerecht und hält sein Wasser, wenn die Pumpe steht; von Becken zu Becken fällt es über einen Stein 5 bis 15 cm. Kürzere Stücke geben mehr, kleinere Stufen.',
        });
    }
  }
  // planer-pruefer: and when a plant was set, moved or taken away (a yew beside the sandpit, a tree beside a footing); together with the change of a building it is one look
  // (V64: … or a shrub of today went for a thing or came back, gb_strauch.js)
  for (const e of ['gplan:geaendert', 'gbau:strauch'])
    KERN.on(e, () => {
      if (!ST.items.length) return;
      clearTimeout(checkT);
      checkT = setTimeout(() => {
        recheck();
        if (U.on) render();
        redraw();
      }, 120);
    });
  // another construction phase, another garden of today (GPLAN.site()): the adviser looks again
  KERN.on('phase', () => {
    if (!ST.items.length) return;
    recheck();
    if (U.on) render();
    redraw();
  });
  // garten-anbau (V20x): every lean-to takes hold of the wall it stands at (its place, its turn, the height under the eaves) – or
  // stands free when none is within reach
  function anbauten() {
    // natur-bach: what belongs to the brook stands at its bank – its place there and its turn
    for (const it of ST.items) {
      const T = GBKAT.typ(it.typ),
        r = T && T.ufer ? GBUFER.ort(T, GBKAT.opts(it.typ, it.o), it.x, it.y) : null;
      if (r) Object.assign(it, { x: r.x, y: r.y, az: r.az });
    }
    for (const it of ST.items) {
      const T = GBKAT.typ(it.typ);
      if (!T || !(T.anbau || T.anWand)) continue;
      // (echt-bauen passung: anlegen first – it writes a room's passage into its options; how it is built there comes with the place)
      const r = GBANBAU.anlegen(it, ST.items, built),
        o = GBANBAU.umgelegt(it.typ, it.o, r && r.o);
      // garten-anbau (V20y): the moment it was set or dragged is past – and it may leave no trace: a reloaded item keeps
      // id, typ, x, y, az, o only, so the plan must not differ from it after the reload (zufall seed 101)
      if (T.anWand) delete it.frischAnbau;
      if (r) {
        it.x = r.x;
        it.y = r.y;
        it.az = r.az;
      }
      const full = GBKAT.opts(it.typ, o),
        vor = it.o.budget ? GBKAT.opts(it.typ, it.o) : null;
      it.o = GBKAT.knapp(it.typ, full);
      // natur-budget: the wall gave it another measure
      if (vor)
        it.o = GBBUDGET.bleibt(
          it.typ,
          it.o,
          Object.keys(full).filter(q => JSON.stringify(full[q]) !== JSON.stringify(vor[q]))
        );
    }
  }
  // v25-maschinen: under a roof (o.spaene) a machine drops its chips on the floor, on the lawn there are none; the duct's floor is level there
  function spaene() {
    const M = ST.items.filter(it => {
      const T = GBKAT.typ(it.typ) || {};
      return T.masch || T.aufBoden;
    });
    if (!M.length) return;
    const H = ST.items.filter(it => ['haus', 'offen'].includes((GBKAT.typ(it.typ) || {}).kind)),
      heute = GPLAN.site ? GPLAN.site().buildings : [];
    for (const it of M) {
      const da =
        H.some(h => {
          const o = GBKAT.opts(h.typ, h.o),
            q = GBFORM.eigen(h, [[it.x, it.y]])[0];
          return Math.abs(q[0]) < o.w / 2 && Math.abs(q[1]) < o.d / 2;
        }) || heute.some(b => GBFORM.drin(b.foot, it.x, it.y));
      if (!!(it.o && it.o.spaene) === da) continue;
      it.o = Object.assign({}, it.o);
      if (da) it.o.spaene = true;
      else delete it.o.spaene;
    }
  }
  function changed(o = {}) {
    wegleg(item);
    for (const id of [...U.oeff.keys()]) if (!item(id)) U.oeff.delete(id);
    GBBEST.setze(ST.best);
    anbauten();
    GBSTOSS.setze(ST.items, built); // natur-linien: fences, hedges, walls that meet share a post and leave no gap
    if (window.VSORTE) VSORTE.anlegen(ST.items); // natur-strom: modules drawn over a roof lie down on it, at a wall they hang on it
    VSWORT.passe(ST.items, GPLAN.site ? GPLAN.site() : null, built); // natur-waerme: a stove takes floor, roof and chimney from its building
    spaene(); // v25-maschinen
    // natur-versorgung: cables and pipes follow their devices, those without an end go
    if (ST.items.some(it => it.typ === 'leitung')) {
      const w = VSKERN.folge(ST.items, GPLAN.site ? GPLAN.site() : null).weg;
      if (w.length) ST.items = ST.items.filter(it => !w.includes(it.id));
    }
    GB3D.sync(ST.items);
    save();
    clearTimeout(checkT);
    if (o.now) recheck();
    else
      checkT = setTimeout(() => {
        recheck();
        render();
        redraw();
      }, 120);
    render();
    redraw();
    KERN.emit('gbau:geaendert', { n: ST.items.length });
  }
  const redraw = () => {
    if (P.mode === 'top' && SITEPLAN.S.on) SITEPLAN.drawOverlay();
    markDirty();
  };
  // natur-budget: what comes out of the library stands in the level „Solide“: it looks as on its card and bears the snow and the storm of the place from the
  // start (Falko, 23.12.2026). A lean-to takes its measure from the wall first. What was there already, a copy, a loaded plan: as they are.
  function solide(it) {
    if (!GBBUDGET.geht(it.typ)) return;
    if (GBKAT.typ(it.typ).anbau) anbauten();
    it.o = GBBUDGET.solide(it.typ, it.o);
  }
  // o.stufe: from the library
  function add(typ, x, y, o = {}) {
    const T = GBKAT.typ(typ);
    if (!T) return 0;
    snap();
    // garten-griff3: o.genau – the place to a tenth of a millimetre (the pieces of a line staked out meet exactly; else 10 cm)
    const r = o.genau ? v => Math.round(v * 1e4) / 1e4 : r1,
      [rx, ry] = o.genau ? [r(x), r(y)] : ort1(x, y);
    const it = {
      id: ST.nid++,
      typ,
      x: rx,
      y: ry,
      az: Number.isFinite(o.az) ? o.az : azVor(T),
      o: Object.assign({}, o.o || {}),
    };
    // echt-bauen passung: set down without a width it chooses the one that fits best at a gable
    if (typ === 'anbau-wintergarten' && !Number.isFinite(it.o.w)) it.o.wa = true;
    if (T.anWand) it.frischAnbau = true; // garten-anbau (V20y): a terrace just set may take the wall
    ST.items.push(it);
    if (o.stufe) solide(it); // natur-budget
    U.sel = it.id;
    U.tab = 'bau';
    changed();
    return it.id;
  }
  // natur-versorgung: several things and lines in one step of „Rückgängig“: fn(add) – add({ typ, x, y, az, o }) → id
  function mehrere(fn) {
    snap();
    const ids = [];
    fn(e => {
      ST.items.push({ id: ST.nid, typ: e.typ, x: e.x, y: e.y, az: e.az, o: Object.assign({}, e.o) });
      ids.push(ST.nid);
      return ST.nid++;
    });
    changed();
    return ids;
  }
  // ---------------- ready-made groups (GBKAT.VORLAGEN): set with one tap, every part its own afterwards ----------------
  const vorOf = a => (typeof a === 'string' && a.startsWith('v:') ? GBKAT.vorlage(a.slice(2)) : null);
  // the parts of a group standing at (x, y) with its front towards az − 90°
  function vorItems(V, x, y, az) {
    const r = GB3D.rotOf({ x, y, az });
    return V.items.map(([typ, gx, gy, daz, o]) => {
      const p = GB3D.toSite(r, gx, gy),
        [px, py] = ort1(p[0], p[1]);
      return { typ, x: px, y: py, az: (((az + daz) % 360) + 360) % 360, o: Object.assign({}, o) };
    });
  }
  // natur-bach: where a thing of the brook, or a whole corner of them (GBKAT.vorlage with ufer), takes its place at the bank – or null
  function uferOrt(typ, o, x, y) {
    const T = GBKAT.typ(typ);
    if (T) return GBUFER.ort(T, GBKAT.opts(typ, o || {}), x, y);
    const V = GBKAT.vorlage(String(typ).replace(/^v:/, ''));
    return V && V.ufer ? GBUFER.ort(V, { w: V.ufer.breit, d: 4 }, x, y) : null;
  }
  function addGroup(vid, x, y, az) {
    const V = GBKAT.vorlage(vid);
    if (!V) return [];
    snap();
    const ids = [];
    // natur-bach: a corner at the brook lies along its bank
    const uf = V.ufer ? uferOrt(vid, null, x, y) : null;
    if (uf) [x, y, az] = [uf.x, uf.y, uf.az];
    const az1 = Number.isFinite(az) ? az : GBLAGE.lies(V.az); // lage: along the garden
    for (const e of vorItems(V, x, y, az1)) {
      const it = Object.assign({ id: ST.nid++ }, e);
      ST.items.push(it);
      solide(it); // natur-budget
      ids.push(it.id);
    }
    U.sel = 0;
    U.tab = 'hinweise';
    U.focus = { x, y, az: az1 }; // „3D“ and „Begehen“ show the group just set
    changed();
    return ids;
  }
  // outlines while placing: built once per type and options
  const GHOST = new Map();
  function ghostB(typ, o) {
    const k = typ + '|' + JSON.stringify(o || {});
    if (!GHOST.has(k)) GHOST.set(k, GBBAU.build(typ, o || {}));
    return GHOST.get(k);
  }
  // v25-haerte: a thing as one text, whatever the order of its options. The same choice once more, a width beyond the limit it already has: nothing changes,
  // so it is no step of „Rückgängig“ either (one pressed Strg+Z and nothing happened)
  // (sorted all the way down: what „Solide“ has chosen, o.budget.v, is worked out anew each time and in another order)
  const geordnet = (k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1)))
      : v;
  const wieEs = it => JSON.stringify([it.x, it.y, it.az, it.o], geordnet);
  const merke = it => ({ t: wieEs(it), o: JSON.parse(JSON.stringify(it.o)) });
  // (a lean-to takes measures from its wall, what belongs to the brook its turn from the bank: only after that it is clear whether anything changed)
  function anders(it, war) {
    const T = GBKAT.typ(it.typ);
    if (T && (T.anbau || T.anWand || T.ufer)) anbauten();
    if (wieEs(it) !== war.t) return true;
    it.o = war.o; // the very same as in the store, down to the order
    return false;
  }
  function remove(id) {
    const i = ST.items.findIndex(it => it.id === id);
    if (i < 0) return false;
    snap();
    ST.items.splice(i, 1);
    if (U.sel === id) U.sel = 0;
    changed();
    return true;
  }
  // F20 (Falko, 1.1.2027: „Also weder kleiner noch größer ziehen hat irgendeinen Effekt gehabt“): a thing out of a picture grows with its frame – its name says its size, and
  // grund/ideen/id_eigen.js knows how (EIGEN.von: { mass(it) → [w, h, d] | null, o(it, vals, wie) → its options }). Every other thing that stands on its own is as large as it is sold:
  // its frame could be pulled about here as well, and nothing of it changed.
  const EIGEN = { von: null, gleich: true };
  const eigenMass = it => (EIGEN.von && it ? EIGEN.von.mass(it) : null);
  function lim(it) {
    const T = GBKAT.typ(it.typ);
    if (it.typ !== 'ding' || eigenMass(it)) return T.lim;
    const o = GBKAT.opts(it.typ, it.o);
    return { w: [o.w, o.w], d: [o.d, o.d], h: [o.h, o.h] };
  }
  function setOpt(id, k, v) {
    const it = item(id);
    if (!it) return false;
    if ((k === 'w' || k === 'd' || k === 'h') && eigenMass(it))
      return setze(id, { [k]: v }, { genau: true, gleich: EIGEN.gleich });
    const vor = schnapp(),
      w0 = merke(it);
    if (k === 'az') it.az = GBLAGE.azRund(v);
    else if ((k === 'x' || k === 'y') && LAGE.an) [it.x, it.y] = ort1(k === 'x' ? v : it.x, k === 'y' ? v : it.y);
    else if (k === 'x' || k === 'y') it[k] = r1(v);
    else {
      it.o[k] = v;
      if (k === 'dach') {
        delete it.o.neig; // another roof: its usual pitch …
        // … and a covering that suits it: shingles leak below 15°, a green roof slides off above 15°
        const f0 = GBKAT.opts(it.typ, it.o),
          dk = f0 && GBKAT.DECKUNG.find(e => e.id === f0.deck);
        if (dk && f0.dach !== 'pergola' && f0.deck !== 'glas' && (f0.neig < dk.min || f0.neig > dk.max)) {
          const nd = ['schindel', 'blech', 'pappe']
            .map(id => GBKAT.DECKUNG.find(e => e.id === id))
            .find(e => f0.neig >= e.min && f0.neig <= e.max);
          if (nd) {
            it.o.deck = nd.id;
            if (GBKAT.opts(it.typ, it.o).deck === nd.id)
              toast(
                `Deckung jetzt ${nd.name} – ${dk.name}: ${f0.neig < dk.min ? 'erst ab ' + dk.min + '°' : 'nur bis ' + dk.max + '°'} Dachneigung.`,
                4200
              );
          }
        }
      }
      // keep only what the catalogue accepts (limits, combinations)
      it.o = GBKAT.knapp(it.typ, GBKAT.opts(it.typ, it.o));
      it.o = GBBUDGET.bleibt(it.typ, it.o, [k]); // natur-budget: what stands in „Solide“ stays solid
    }
    if (!anders(it, w0)) return true; // v25-haerte
    snap(vor);
    changed();
    return true;
  }
  // natur-strom: to another place with another turn and options, in one step
  function versetze(id, p) {
    const it = item(id);
    if (!it) return false;
    snap();
    [it.x, it.y] = [p.x, p.y];
    if (Number.isFinite(p.az)) it.az = p.az;
    if (p.o) it.o = Object.assign({}, it.o, p.o);
    changed();
    return true;
  }
  // everything planned away in one step
  function clear() {
    if (!ST.items.length && !bestN(ST.best) && !ST.fremd) return false;
    snap();
    ST.items = [];
    ST.best = {};
    ST.fremd = null;
    U.sel = 0;
    changed();
    return true;
  }
  // garten-bestand (V20s): a building of today changed in this draft – moved, turned, taken away ({ dx, dy, da, weg } on top of the
  // plan of the site, gbau/gb_bestand.js), or back as it is (c null). One step of „Rückgängig“. Several at once: bestand({ key: c, … }).
  function bestand(key, c) {
    const L = key && typeof key === 'object' ? key : { [key]: c },
      neu = Object.assign({}, ST.best);
    for (const [k, v] of Object.entries(L)) {
      // (garten-umbau, V20z: 'umbau' – the buildings' new look, all of them at once)
      // (echt-bauen umbau: 'oeff' – the openings in their walls)
      if (k === 'baeume' || k === 'umbau' || k === 'oeff') {
        if (v == null) delete neu[k];
        else neu[k] = v;
        continue;
      }
      if (!GBBEST.schluessel().includes(k)) continue;
      const n = GBBEST.norm(v, k);
      if (n) neu[k] = n;
      else delete neu[k];
    }
    if (JSON.stringify(bestOf(neu)) === JSON.stringify(ST.best)) return false;
    snap();
    ST.best = bestOf(neu);
    changed();
    return true;
  }
  // garten-bestand: a tree of today felled in this draft (weg) or standing again – one step of „Rückgängig“
  function baum(idx, weg) {
    const L = new Set(ST.best.baeume || []);
    if (weg) L.add(idx);
    else L.delete(idx);
    const neu = Object.assign({}, ST.best, { baeume: [...L] });
    if (JSON.stringify(bestOf(neu)) === JSON.stringify(ST.best)) return false;
    snap();
    ST.best = bestOf(neu);
    changed();
    return true;
  }
  // garten-masse (handles): several values of a thing in one change – one step of „Rückgängig“, built anew once. x and y keep a
  // tenth of a millimetre (the middle moves by 5 cm when a side moves by 10).
  // wie (F20, a thing out of a picture): f – all of it so many times as large; genau – the number is its own measure, gleich – and the others go with it
  function setze(id, vals, wie = {}) {
    const it = item(id);
    if (!it) return false;
    const vor = schnapp(),
      w0 = merke(it),
      E = EIGEN.von && EIGEN.von.o(it, vals, wie);
    if (E) vals = Object.assign({}, vals, E);
    for (const k of Object.keys(vals)) {
      if (k === 'az') it.az = ((vals.az % 360) + 360) % 360;
      else if (k === 'x' || k === 'y') it[k] = Math.round(vals[k] * 1e4) / 1e4;
      else it.o[k] = vals[k];
    }
    it.o = GBKAT.knapp(it.typ, GBKAT.opts(it.typ, it.o));
    it.o = GBBUDGET.bleibt(it.typ, it.o, Object.keys(vals)); // natur-budget: what stands in „Solide“ stays solid
    if (!anders(it, w0)) return true; // v25-haerte
    snap(vor);
    changed();
    return true;
  }
  // v26-menue: another variant of the same kind at the same place, in one step of „Rückgängig“ (gg/gg_familie_tausch.js). The thing keeps its id: its year, its
  // pages in the diary, who helps with it stay with it
  function tausche(id, typ, o = {}, ort = null) {
    const it = item(id);
    if (!it || !GBKAT.typ(typ)) return false;
    snap();
    it.typ = typ;
    if (ort) [it.x, it.y, it.az] = [ort.x, ort.y, ort.az]; // (a drawn form has its own middle)
    it.o = GBKAT.knapp(typ, GBKAT.opts(typ, o));
    changed();
    return true;
  }
  // natur-ideen: things of the plan replaced by others in one step of „Rückgängig“ (gg/gg_natuerlich.js) → the new ids
  function ersetze(weg, dazu) {
    const W = new Set(weg);
    snap();
    ST.items = ST.items.filter(it => !W.has(it.id));
    const neu = dazu.map(e => ({ id: ST.nid++, typ: e.typ, x: e.x, y: e.y, az: e.az, o: Object.assign({}, e.o) }));
    ST.items.push(...neu);
    U.sel = 0;
    changed();
    return neu.map(it => it.id);
  }
  function duplicate(id) {
    const it = item(id);
    if (!it) return 0;
    const B = built(it);
    const [dx, dy] = GBLAGE.vek(B.o.w + 1, 0); // (lage: beside it as the plan shows it)
    return add(it.typ, it.x + dx, it.y + dy, { az: it.az, o: it.o });
  }
  function select(id) {
    U.sel = item(id) && !PR ? id : 0;
    if (U.sel) U.tab = 'bau';
    else if (U.tab === 'bau') U.tab = 'katalog';
    render();
    redraw();
    KERN.emit('gbau:auswahl', { id: U.sel });
  }
  // ---------------- the plan view (hooks of world/siteplan.js) ----------------
  const active = () => U.on && P.mode === 'top';
  const C = (it, B) => GBREGELN.grundriss(it, B); // natur-wege: a free form by its outline, everything else its rectangle
  const handle = (it, B) => GB3D.toSite(GB3D.rotOf(it), 0, B.foot.hy + B.foot.ver + Math.max(1.2, wpp() * 34));
  const wpp = () => (SITEPLAN.wpp ? SITEPLAN.wpp() : P.th / Math.max(1, stage.clientHeight));
  // (planer: <html data-look="ruhig"> – in the calm plan the things show themselves, their outlines stand back (shell/css/ruhig.css); what the
  // pointer rests on gets its outline and its name: that is what a click would take)
  const RUHIG = document.documentElement.dataset.look === 'ruhig';
  function ueber(it) {
    const id = RUHIG && it ? it.id : 0;
    if (id === (U.ueber || 0)) return;
    U.ueber = id;
    if (SITEPLAN.S.on) SITEPLAN.drawOverlay();
  }
  function draw(pr) {
    if ((!ST.items.length && !U.arm) || P.mode !== 'top') return '';
    const pts = L =>
      L.map(p => pr(p[0], p[1], 0.06))
        .map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1))
        .join(' ');
    let h = '';
    const flag = new Map();
    for (const w of U.warns)
      if (w.id && (w.lvl === 'warn' || (w.lvl === 'hint' && !GBREGELN.RAT.has(w.k))) && flag.get(w.id) !== 'warn') flag.set(w.id, w.lvl); // prettier-ignore
    for (const it of ST.items) {
      if (it.typ === 'leitung') continue; // natur-versorgung: gg/gg_versorgung_plan.js draws them
      const B = built(it);
      if (!B) continue;
      const on = it.id === U.sel,
        zeigt = it.id === U.ueber,
        // garten-griff3: the other pieces of a line taken as a whole are drawn as chosen
        ganz = !on && !!(window.GGGRIFF && GGGRIFF.inLinie && GGGRIFF.inLinie(it.id)),
        erde = !!(GBKAT.typ(it.typ) || {}).erde;
      if (RUHIG && erde && !on && !ganz && !zeigt && !flag.get(it.id)) continue;
      const r = GB3D.rotOf(it),
        f = B.foot,
        cls =
          'gb-f' +
          (B.facts.geschlossen ? '' : ' open') +
          (B.facts.klein ? ' klein' : '') +
          (B.facts.flaeche ? ' fl' : '') +
          (on || ganz ? ' on' : zeigt ? ' ueber' : '') +
          (flag.get(it.id) ? ' lv-' + flag.get(it.id) : '');
      if (!B.facts.klein)
        h += `<polygon class="gb-roof${on ? ' on' : ''}" points="${pts(GBREGELN.corners(it, f.roof))}"/>`;
      h += `<polygon class="${cls}${f.form ? ' frei' : ''}" points="${pts(f.form ? GBREGELN.grundriss(it, B) : GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy]))}"/>`; // natur-wege: a free form's own outline
      // natur-spass: the rope of a zip line, the arm and the direction of a trebuchet … over the outline
      if (B.spass && window.GBSPASS) h += window.GBSPASS.planbild(B, (lx, ly) => pr(...GB3D.toSite(r, lx, ly), 0.06));
      if (f.ver > 0)
        h += `<polygon class="gb-ver" points="${pts(GBREGELN.corners(it, [-f.hx, f.hx, f.hy, f.hy + f.ver]))}"/>`;
      if (f.door) {
        // the door: its leaf open at a right angle and the swing
        const a = GB3D.toSite(r, f.door[0], f.hy),
          b = GB3D.toSite(r, f.door[1], f.hy),
          w = f.door[1] - f.door[0],
          o = GB3D.toSite(r, f.door[0], f.hy + Math.min(w, 0.9)),
          pa = pr(a[0], a[1], 0.06),
          pb = pr(b[0], b[1], 0.06),
          po = pr(o[0], o[1], 0.06),
          R = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) * Math.min(1, 0.9 / w);
        h += `<path class="gb-door" data-gboff="${it.id}" d="M${pa[0].toFixed(1)},${pa[1].toFixed(1)} L${po[0].toFixed(1)},${po[1].toFixed(1)} A${R.toFixed(1)},${R.toFixed(1)} 0 0 1 ${pb[0].toFixed(1)},${pb[1].toFixed(1)}"/>`;
      }
      // the other openings: windows a light stroke in the wall, further doors as the house's door (leaf and swing), a passage a gap
      const OE = oeff(it);
      if (OE)
        for (const e of OE.slice(1)) {
          const A = GB3D.toSite(r, e.p[0], e.p[1]),
            B = GB3D.toSite(r, e.q[0], e.q[1]),
            pa2 = pr(A[0], A[1], 0.06),
            pb2 = pr(B[0], B[1], 0.06),
            w2 = Math.hypot(pb2[0] - pa2[0], pb2[1] - pa2[1]);
          if (w2 < 5) continue; // an opening that would be under 5 pixels is not drawn
          if (GBOEFFREIN.ARTEN[e.art].tuer || e.art === 'dtuer') {
            const sw = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]),
              op = GB3D.toSite(r, e.p[0] + e.n[0] * Math.min(sw, 0.9), e.p[1] + e.n[1] * Math.min(sw, 0.9)),
              po2 = pr(op[0], op[1], 0.06),
              R2 = w2 * Math.min(1, 0.9 / sw);
            h += `<path class="gb-oeff" data-gboff="${it.id}" d="M${pa2[0].toFixed(1)},${pa2[1].toFixed(1)} L${po2[0].toFixed(1)},${po2[1].toFixed(1)} A${R2.toFixed(1)},${R2.toFixed(1)} 0 0 ${GBOEFFREIN.bogen(e)} ${pb2[0].toFixed(1)},${pb2[1].toFixed(1)}"/>`;
          } else {
            h += `<line class="gb-oeff gb-oeff-fen" data-gboff="${it.id}" x1="${pa2[0].toFixed(1)}" y1="${pa2[1].toFixed(1)}" x2="${pb2[0].toFixed(1)}" y2="${pb2[1].toFixed(1)}"/>`;
          }
        }
      const c = pr(it.x, it.y, 0.06);
      // a small thing: its name only where it fits (zoomed in); chosen, its name stands in the panel
      const fp = C(it, B)
          .slice(0, 3)
          .map(q => pr(q[0], q[1], 0.06)),
        span = Math.max(
          Math.hypot(fp[1][0] - fp[0][0], fp[1][1] - fp[0][1]),
          Math.hypot(fp[2][0] - fp[1][0], fp[2][1] - fp[1][1])
        );
      // (v25-menue: a chosen house likewise – over a small picture of it lay its name, its two sizes and the signs of the distances)
      if (
        on
          ? !B.facts.klein && span > B.facts.name.length * 7
          : !B.facts.klein || zeigt || (!RUHIG && span > B.facts.name.length * 6.2)
      )
        h += `<text class="gb-lb${on ? ' on' : ''}" x="${c[0].toFixed(1)}" y="${c[1].toFixed(1)}">${esc(B.facts.name)}</text>`;
      if (on) {
        // sizes along two sides, the handle that turns it (natur-wege: a free form shows its own measures – gg/gg_zeichnen.js)
        const m1 = GB3D.toSite(r, 0, -f.hy - Math.max(0.5, wpp() * 26)),
          m2 = GB3D.toSite(r, -f.hx - Math.max(0.6, wpp() * 30), f.ver / 2),
          p1 = pr(m1[0], m1[1], 0.06),
          p2 = pr(m2[0], m2[1], 0.06),
          hp = handle(it, B),
          ph = pr(hp[0], hp[1], 0.06),
          fr = GB3D.toSite(r, 0, f.hy + f.ver),
          pf = pr(fr[0], fr[1], 0.06);
        const gross = !f.form && span > 44; // (v25-menue: smaller than its own numbers – they stand in the properties)
        if (gross) h += `<text class="gb-dim" x="${p1[0].toFixed(1)}" y="${p1[1].toFixed(1)}">${de(B.o.w)} m</text>`;
        if (gross)
          h += `<text class="gb-dim" x="${p2[0].toFixed(1)}" y="${p2[1].toFixed(1)}">${de(B.o.d + f.ver)} m</text>`;
        h += `<line class="gb-hl" x1="${pf[0].toFixed(1)}" y1="${pf[1].toFixed(1)}" x2="${ph[0].toFixed(1)}" y2="${ph[1].toFixed(1)}"/>`;
        h += `<circle class="gb-h" cx="${ph[0].toFixed(1)}" cy="${ph[1].toFixed(1)}" r="9"/><text class="gb-ht" x="${ph[0].toFixed(1)}" y="${(ph[1] + 4).toFixed(1)}">↻</text>`;
      }
    }
    // (garten-griff3: what is staked out shows its own preview – gg/gg_griff.js)
    if (
      U.arm &&
      U.hover &&
      !(GBKAT.typ(U.arm) || {}).frei &&
      !(window.GGGRIFF && GGGRIFF.steckbar && GGGRIFF.steckbar(U.arm))
    ) {
      // natur-wege: !frei
      const V = vorOf(U.arm),
        ghosts = V
          ? vorItems(V, U.hover[0], U.hover[1], GBLAGE.lies(V.az))
          : [{ typ: U.arm, x: U.hover[0], y: U.hover[1], az: azVor(GBKAT.typ(U.arm)), o: {} }];
      // garten-griff3: a gate over a fence shows where it will stand in the line
      const tg = !V && window.GGGRIFF && GGGRIFF.torOrt ? GGGRIFF.torOrt(ghosts[0], U.hover[0], U.hover[1]) : null;
      if (tg && tg.zaun) Object.assign(ghosts[0], { x: tg.x, y: tg.y, az: tg.az });
      for (const g of ghosts) h += `<polygon class="gb-f ghost" points="${pts(C(g, ghostB(g.typ, g.o)))}"/>`;
    }
    return h;
  }
  function hit(gp) {
    // what stands is taken before what lies: a hut on a gravel area, a bench in a meadow
    for (const fl of [false, true])
      for (let i = ST.items.length - 1; i >= 0; i--) {
        const it = ST.items[i],
          B = built(it);
        if (B && B.facts.flaeche === fl && GBREGELN.inP(gp, B.foot.form ? GBREGELN.grundriss(it, B) : C(it, B)))
          return it; // natur-wege
      }
    // garten-tempo (V20u): a small thing (a rain barrel, a post) is taken within 10 px of its outline – at most 60 cm
    let best = null,
      bd = Math.min(0.6, Math.max(0.15, wpp() * 10));
    for (const it of ST.items) {
      const B = built(it);
      if (!B || B.facts.flaeche) continue;
      const c = GBREGELN.grundriss(it, B); // natur-wege: a free form by its outline
      for (let i = 0; i < c.length; i++) {
        const a = c[i],
          b = c[(i + 1) % c.length],
          ex = b[0] - a[0],
          ey = b[1] - a[1],
          t = Math.max(0, Math.min(1, ((gp[0] - a[0]) * ex + (gp[1] - a[1]) * ey) / (ex * ex + ey * ey || 1))),
          d = Math.hypot(gp[0] - a[0] - t * ex, gp[1] - a[1] - t * ey);
        if (d < bd) {
          bd = d;
          best = it;
        }
      }
    }
    return best;
  }
  const HOOK = {
    draw,
    down(e, gp) {
      if (!active() || PR) return false;
      if (U.arm) return 'keep';
      const s = sel();
      if (s) {
        const hp = handle(s, built(s));
        if (Math.hypot(gp[0] - hp[0], gp[1] - hp[1]) < Math.max(0.6, wpp() * 16)) {
          U.drag = { id: s.id, rot: true, moved: false };
          return 'take';
        }
      }
      const it = hit(gp);
      if (!it) return false;
      if (U.sel !== it.id) select(it.id);
      // (garten-griff3: von – where it stands when the drag begins: a gate leaving a fence line lets the fence close there)
      U.drag = { id: it.id, dx: it.x - gp[0], dy: it.y - gp[1], moved: false, von: { x: it.x, y: it.y, az: it.az } };
      // garten-griff3: a piece of a staked line taken as a whole („Ganze Linie“): the others go along
      U.drag.mit = window.GGGRIFF && GGGRIFF.linieMit ? GGGRIFF.linieMit(it.id) : null;
      return 'take';
    },
    move(e, gp) {
      const g = U.drag,
        it = g && item(g.id);
      if (!it) return;
      if (!g.moved) snap();
      g.moved = true;
      if (g.rot) {
        // the front looks at the pointer; steps of 5°, of 15° near them
        let deg = (Math.atan2(gp[0] - it.x, gp[1] - it.y) * 180) / Math.PI + 90;
        // garten-masse: parallel to the nearest side of the boundary, building or thing within 5°, else steps of 15° (Alt: free, 1°)
        const w = window.GGMASSE && GGMASSE.rasteWinkel ? GGMASSE.rasteWinkel(it, deg, { frei: e.altKey }) : null;
        if (w) deg = e.altKey ? GBLAGE.azRund(w.az) : w.az;
        else {
          deg = GBLAGE.azRund(deg, 5);
          const q = GBLAGE.zeig(deg) / 15; // (lage: steps along the garden)
          if (Math.abs(q - Math.round(q)) < 0.34) deg = GBLAGE.azRund(deg, 15);
        }
        it.az = ((deg % 360) + 360) % 360;
      } else {
        // garten-masse: the 3-m line, in line with what stands, a round distance to a neighbour (Alt: free)
        const [x, y] = ort1(gp[0] + g.dx, gp[1] + g.dy),
          // (garten-griff3: a whole line moves in steps of 10 cm – one piece snapping would pull the others along)
          s =
            window.GGMASSE && GGMASSE.raste
              ? GGMASSE.raste(it, x, y, { frei: e.altKey || !!g.mit || !!built(it).foot.form })
              : null; // natur-wege: a free form has no side that could snap
        it.x = s ? s.x : x;
        it.y = s ? s.y : y;
        // garten-anbau (V20x): a lean-to takes hold of the wall it is dragged to (Alt: it stands free)
        if (GBANBAU.istAnbau(it)) {
          if (GBKAT.typ(it.typ).anWand) it.frischAnbau = true; // garten-anbau (V20y): a terrace just dragged may take the wall
          if (e.altKey) it.o.frei = true;
          else delete it.o.frei;
          const an = GBANBAU.ort(it, x, y, ST.items, built);
          if (an) {
            it.x = an.x;
            it.y = an.y;
            it.az = an.az;
          }
        }
        // natur-bach: along the brook, at its bank
        const TU = GBKAT.typ(it.typ),
          uf = TU && TU.ufer ? GBUFER.ort(TU, GBKAT.opts(it.typ, it.o), x, y) : null;
        if (uf) Object.assign(it, { x: uf.x, y: uf.y, az: uf.az });
        // garten-griff3: a gate dragged onto a fence aligns with it (Alt: free) – let go there, it takes its place in the line (up)
        g.tor = !g.mit && window.GGGRIFF && GGGRIFF.torOrt ? GGGRIFF.torOrt(it, x, y, g.von) : null;
        if (g.tor && g.tor.zaun && !e.altKey) {
          it.x = g.tor.x;
          it.y = g.tor.y;
          it.az = g.tor.az;
        } else if (g.tor) g.tor = g.tor.luecke ? { luecke: g.tor.luecke } : null;
      }
      // garten-griff3: the whole line – the others by what this piece moved (to a tenth of a millimetre)
      if (g.mit && !g.rot)
        for (const q of g.mit) {
          const o = item(q.id);
          if (!o) continue;
          o.x = Math.round((q.x + it.x - g.von.x) * 1e4) / 1e4;
          o.y = Math.round((q.y + it.y - g.von.y) * 1e4) / 1e4;
          GB3D.move(o.id, o.x, o.y, o.az);
        }
      GB3D.move(it.id, it.x, it.y, it.az);
      renderSel(true);
      redraw();
      KERN.emit('gbau:zieht', { id: it.id, x: it.x, y: it.y, az: it.az, ende: false });
    },
    up() {
      const g = U.drag,
        it = g && item(g.id);
      U.drag = null;
      // garten-griff3: a gate let go – where it stood in a fence line the fence closes (luecke), on a fence it takes its place: the
      // fence makes room (shortened, split in two, or gone when it is hardly longer than the gate) – fence, gate, fence run through,
      // all in the same step of „Rückgängig“ as the drag
      const tp = g && g.moved && it ? g.tor : null,
        lk = tp && tp.luecke ? item(tp.luecke.id) : null;
      if (lk) {
        lk.x = tp.luecke.x;
        lk.y = tp.luecke.y;
        lk.o = Object.assign({}, lk.o, { w: tp.luecke.w });
        const weg = tp.luecke.weg ? ST.items.findIndex(q => q.id === tp.luecke.weg) : -1;
        if (weg >= 0) ST.items.splice(weg, 1);
      }
      const z = tp && tp.zaun ? item(tp.zaun) : null,
        erst = z ? tp.links || tp.rechts : null;
      if (z && !erst) ST.items.splice(ST.items.indexOf(z), 1);
      else if (z) {
        z.x = erst.x;
        z.y = erst.y;
        z.o = Object.assign({}, z.o, { w: erst.w });
        if (tp.links && tp.rechts)
          ST.items.push({
            id: ST.nid++,
            typ: z.typ,
            x: tp.rechts.x,
            y: tp.rechts.y,
            az: z.az,
            o: Object.assign({}, z.o, { w: tp.rechts.w }),
          });
      }
      if (g && g.moved) changed();
      if (g && g.moved && it) KERN.emit('gbau:zieht', { id: it.id, x: it.x, y: it.y, az: it.az, ende: true });
    },
    tap(e, gp) {
      if (!active()) return false;
      if (U.arm) {
        // garten-griff3: what is staked out (hedges, fences, areas, water in any shape) is staked in the plan as in the other views
        if (window.GGGRIFF && GGGRIFF.planKlick && GGGRIFF.planKlick(e)) return true;
        const typ = U.arm,
          V = vorOf(typ);
        arm(null);
        if (V) {
          const ids = addGroup(V.id, gp[0], gp[1]);
          toast(
            `Vorlage „${V.name}“ gesetzt: ${ids.length} Teile, jedes einzeln zu verschieben und zu ändern – unten „Vogelblick“ oder „Zu Fuß“ zeigt sie. Strg+Z nimmt sie zurück.`,
            5200
          );
        } else {
          // garten-griff3: a gate set onto a fence takes its place in the line (Alt: it stands free)
          if (!(window.GGGRIFF && GGGRIFF.torSetzen && GGGRIFF.torSetzen(typ, gp[0], gp[1], e.altKey)))
            add(typ, gp[0], gp[1], { stufe: true });
          toast(GBKAT.typ(typ).name + ' gesetzt – ziehen verschiebt, der runde Griff dreht.', 3200);
        }
        return true;
      }
      const it = hit(gp);
      if (it) {
        select(it.id);
        return true;
      }
      if (U.sel) select(0);
      return false;
    },
  };
  SITEPLAN.hooks.push(HOOK);
  function arm(typ) {
    U.arm = typ && (GBKAT.typ(typ) || vorOf(typ)) ? typ : null;
    U.hover = null;
    document.body.dataset.gbarm = U.arm ? '1' : '';
    if (U.arm && GPLAN.arm) GPLAN.arm(null);
    render();
    redraw();
    KERN.emit('gbau:arm', { typ: U.arm });
  }
  // ---------------- the mode's bar ----------------
  function makeBar() {
    if (U.bar) return;
    const b = document.createElement('nav');
    b.id = 'gbbar';
    b.hidden = true;
    b.setAttribute('aria-label', 'Garten planen');
    b.innerHTML =
      // v25-menue (Falko, 23.12.2026: the large pavilion „existiert noch nicht … nur optional hinzugefügt“): its tab stands last and is called what it is
      '<b class="gb-t">Garten</b>' +
      '<span class="gb-g" role="group" aria-label="Was planen"><button type="button" data-kat="bauten" title="Lauben, Sauna, Gewächshaus, Beete, Rasen, Teich, Hecken …">Bauten</button><button type="button" data-kat="pflanzen" title="Bäume, Sträucher, Obst – der Gartenplaner mit der Pflanzen-Datenbank">Pflanzen</button><button type="button" data-kat="pavillon" title="Eine Idee zum Dazunehmen: der große Pavillon mit Bauphasen, Variante, Fassade und Einrichtung">Idee: Pavillon</button></span>' +
      '<span class="gb-g" role="group" aria-label="Ansicht"><button type="button" data-view="plan" title="Draufsicht: setzen, schieben, drehen">Plan</button><button type="button" data-view="3d" title="Von schräg oben ansehen: ziehen dreht, Rad zoomt">Vogelblick</button><button type="button" data-view="walk" title="Durch den Garten gehen und hineinschauen">Zu Fuß</button></span>' +
      '<button type="button" data-gb="undo" title="Rückgängig (Strg+Z)" aria-label="Rückgängig">↶</button>' +
      '<button type="button" class="gb-x" data-gb="exit" title="Planung beenden – das Geplante bleibt im Garten stehen">Beenden</button>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(b);
    b.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.kat) setKat(t.dataset.kat);
      else if (t.dataset.view) view(t.dataset.view);
      else if (t.dataset.gb === 'undo') {
        if (U.kat === 'pflanzen' && GPLAN.undo) GPLAN.undo();
        else if (!undo()) toast('Nichts zum Zurücknehmen.', 1800);
      } else if (t.dataset.gb === 'exit') exit();
    });
    U.bar = b;
  }
  function renderBar() {
    if (!U.bar) return;
    U.bar
      .querySelectorAll('[data-kat]')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.kat === U.kat ? 'true' : 'false'));
    U.bar
      .querySelectorAll('[data-view]')
      .forEach(b => b.setAttribute('aria-pressed', b.dataset.view === U.view ? 'true' : 'false'));
  }
  function setKat(k) {
    const was = U.kat;
    U.kat = k === 'pflanzen' || k === 'pavillon' ? k : 'bauten';
    document.body.dataset.gbkat = U.on ? U.kat : '';
    if (U.kat === 'pflanzen') {
      arm(null);
      if (U.view !== 'plan') view('plan');
      if (!GPLAN.ui.open) GPLAN.open();
    } else if (U.kat === 'pavillon') {
      // the pavilion from outside, nothing chosen in the garden
      arm(null);
      U.sel = 0;
      if (U.on && (was !== 'pavillon' || U.view === 'plan')) view('3d');
    }
    render();
    renderBar();
  }
  // ---------------- views ----------------
  // a garden that says what has to be in the picture is seen whole, from its own side (this plain mode is the phone's; the workplace frames it itself: gg/gg_ansicht_rein.js)
  function ganz() {
    const { punkte, seite, mitte } = window.SITE || {};
    if (!punkte) return;
    const z = KERN.ground(mitte[0], mitte[1]) + 1,
      el = 50,
      V = GGIMBILD.rahme(punkte, { az: seite, el, W: stage.clientWidth, H: stage.clientHeight, rand: { t: 112, b: 76 }, z }); // prettier-ignore
    Object.assign(P, { tgt: [V.x, V.y, z], r: V.r, az: seite, el });
  }
  function view(v) {
    const s = sel(),
      B = s && built(s);
    U.view = v;
    if (v === 'plan') {
      if (P.mode !== 'top') go('draufsicht');
      // (Garten gestalten frames the plan itself, between its panels)
      if (!GPLAN.ui.open) GPLAN.open(document.body.dataset.gg ? { still: true } : {});
      else if (!document.body.dataset.gg) requestAnimationFrame(() => GPLAN.frameGarden());
    } else if (v === '3d') {
      if (!U.tgt0) U.tgt0 = { tgt: P.tgt.slice(), r: P.r, az: P.az, el: P.el };
      go('modell');
      // a chosen thing from close by; a group just set from a little farther; else the whole garden
      const small = s && B.facts.klein,
        fo = !s && U.focus,
        pav = !s && U.kat === 'pavillon';
      P.tgt = s
        ? [s.x, s.y, small ? 0.6 : 1.2]
        : pav
          ? [...LAGE.nach(3.4, 2.4), 3.2]
          : fo
            ? [fo.x, fo.y, 1]
            : [...LAGE.nach(2, -3), 1];
      P.r = s ? Math.max(small ? 5.5 : 9, Math.max(B.o.w, B.o.d) * 2.6) : pav ? 24 : fo ? 26 : 46;
      P.el = s ? (small ? 22 : 16) : pav ? 14 : fo ? 30 : 28;
      if (s) P.az = GBREGELN.frontDeg(s) + 28;
      else if (pav) P.az = LAGE.az(225);
      else if (fo) P.az = fo.az - 90 + 28;
      else ganz();
    } else {
      go('garten');
      if (s) {
        // a few steps before the door, looking at it
        const r = GB3D.rotOf(s),
          p = GB3D.toSite(r, B.foot.door ? (B.foot.door[0] + B.foot.door[1]) / 2 : 0, B.foot.hy + B.foot.ver + 3.2);
        P.x = p[0];
        P.y = p[1];
        P.feet = KERN.ground ? KERN.ground(p[0], p[1]) : 0;
        P.yaw = (GBREGELN.frontDeg(s) + 180) % 360;
        P.pitch = -2;
        P.body = P.yaw;
      } else if (U.focus) {
        // a group just set: eleven metres before its front, looking at it
        const f = U.focus,
          p = GB3D.toSite(GB3D.rotOf(f), 0, 11);
        P.x = p[0];
        P.y = p[1];
        P.feet = KERN.ground ? KERN.ground(p[0], p[1]) : 0;
        P.yaw = (GBREGELN.frontDeg(f) + 180) % 360;
        P.pitch = -4;
        P.body = P.yaw;
      }
    }
    document.body.dataset.gbview = U.on ? v : '';
    renderBar();
    render();
    markDirty(true);
    KERN.emit('gbau:ansicht', { v });
  }
  // the plan close to a thing; the bar's „Plan“ shows the whole garden again
  function zoomTo(it) {
    if (P.mode !== 'top') return;
    const B = built(it),
      H = Math.max(1, stage.clientHeight);
    P.th = Math.max(16, Math.max(B.o.w, B.o.d + B.foot.ver) * 5);
    const mpp = P.th / H,
      pw = U.el && !U.el.hidden ? U.el.offsetWidth + 24 : 0;
    const s = SITEPLAN.topWelt((pw / 2) * mpp, 35 * mpp); // lage: right and up on the screen
    P.tx = it.x + s[0];
    P.ty = it.y + s[1];
    markDirty(true);
    redraw();
  }
  // ---------------- the panel ----------------
  function makePanel() {
    if (U.el) return U.el;
    makeBar();
    const el = document.createElement('aside');
    el.id = 'gbau';
    el.hidden = true;
    el.setAttribute('aria-label', 'Bauten planen');
    el.innerHTML =
      '<header><h3>Bauten</h3><span class="gb-entw" role="group" aria-label="Entwurf"></span><button type="button" class="gb-fold" data-gb="fold" aria-label="Einklappen" aria-expanded="true">▾</button></header>' +
      '<nav class="gb-tabs" role="tablist"><button type="button" role="tab" data-tab="katalog">Katalog</button><button type="button" role="tab" data-tab="bau">Eigenschaften</button><button type="button" role="tab" data-tab="hinweise">Hinweise<b></b></button><button type="button" role="tab" data-tab="listen">Holz &amp; Kosten</button></nav>' +
      '<div class="gb-body"></div>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', onClick);
    el.addEventListener('change', onChange);
    el.addEventListener('input', e => {
      if (U.kat === 'pavillon' && e.target.dataset && e.target.dataset.pav) GBPAV.input(e.target, render);
    });
    el.addEventListener('keydown', e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) e.stopPropagation();
    });
    U.el = el;
    return el;
  }
  const q$ = s => U.el && U.el.querySelector(s);
  // short names of the groups for the chips
  const GRK = {
    'Garten und Ausstattung': 'Ausstattung',
    'Flächen und Beete': 'Flächen',
    'Offene Bauten': 'Offen',
    'Hecken und Zäune': 'Hecken, Zäune',
  };
  const FLC = {
    rasen: '#7fb35a',
    wiese: '#a9cf7c',
    gemuese: '#7a5c40',
    stauden: '#5b4334',
    kies: '#c9c2b2',
    platten: '#b4aea2',
    mulchweg: '#6b4a30',
    teich: '#3f7f8a',
    // garten-wasser (V21f)
    'teich-rund': '#3f7f8a',
    'teich-lang': '#3f7f8a',
    teichfrei: '#3f7f8a',
    wasserlauf: '#4d8d96',
    'wasserlauf-frei': '#4d8d96', // planer-gutachten: … and down a slope
    // garten-wasser2
    quellstein: '#a8a294',
    staustufe: '#8a8377',
    holzsteg: '#b98f5e',
    trittsteine: '#9a958a',
    hecke: '#3d6a32',
    wildhecke: '#4f8a3c',
    zaun: '#8a6a45',
    sichtschutz: '#8a6a45',
    // garten-zaeune (V21e)
    maschendraht: '#4d6a4a',
    stabmatte: '#4a4f55',
    jaegerzaun: '#8a6a45',
    lattenzaun: '#8a6a45',
    koppelzaun: '#8a6a45',
    weidenzaun: '#7a5c3a',
    gartentor: '#6b4f33',
    einfahrtstor: '#6b4f33',
  };
  // an area seen from above
  function picFl(T) {
    const LI = {
      hecke:
        '<rect x="6" y="14" width="52" height="25" rx="3" fill="#3d6a32"/><path d="M6,22 h52 M6,30 h52" stroke="#467538" stroke-width="2.5" stroke-dasharray="5 4"/>',
      wildhecke:
        '<circle cx="14" cy="27" r="11" fill="#4f8a3c"/><circle cx="30" cy="23" r="13" fill="#2f5f33"/><circle cx="46" cy="27" r="11.5" fill="#7fb24d"/><circle cx="24" cy="33" r="7" fill="#4f8a3c"/><circle cx="40" cy="34" r="6" fill="#2f5f33"/><circle cx="12" cy="24" r="1.3" fill="#f4f2e6"/><circle cx="17" cy="30" r="1.3" fill="#f4f2e6"/><circle cx="28" cy="18" r="1.3" fill="#c2352a"/><circle cx="34" cy="26" r="1.3" fill="#c2352a"/><circle cx="45" cy="22" r="1.3" fill="#8a5fc4"/><circle cx="50" cy="30" r="1.3" fill="#8a5fc4"/>',
      zaun: '<rect x="6" y="16" width="3" height="23" fill="#8a6a45"/><rect x="55" y="16" width="3" height="23" fill="#8a6a45"/><rect x="6" y="22" width="52" height="2" fill="#8a6a45"/><rect x="6" y="32" width="52" height="2" fill="#8a6a45"/><path d="M12,39 V19 l1.5,-2 l1.5,2 V39 z M19,39 V20 l1.5,-2 l1.5,2 V39 z M26,39 V19 l1.5,-2 l1.5,2 V39 z M33,39 V20 l1.5,-2 l1.5,2 V39 z M40,39 V19 l1.5,-2 l1.5,2 V39 z M47,39 V20 l1.5,-2 l1.5,2 V39 z" fill="#b98f5e"/>',
      sichtschutz:
        '<rect x="8" y="8" width="3" height="31" fill="#8a6a45"/><rect x="53" y="8" width="3" height="31" fill="#8a6a45"/><path d="M11,11 h42 M11,15 h42 M11,19 h42 M11,23 h42 M11,27 h42 M11,31 h42 M11,35 h42" stroke="#b98f5e" stroke-width="2.6"/>',
    };
    if (LI[T.id])
      return (
        '<svg viewBox="0 0 64 44" aria-hidden="true">' +
        LI[T.id] +
        '<line x1="2" y1="39" x2="62" y2="39" stroke="#6f8f55" stroke-width="1.4"/></svg>'
      );
    // garten-wasser (V21f): the other waters
    const WA = {
      'teich-rund':
        '<path d="M18,22 q0,-11 13,-11 q14,0 15,11 q1,12 -14,12 q-14,0 -14,-12 z" fill="#3f7f8a" stroke="#8a8377" stroke-width="1.6"/><circle cx="29" cy="20" r="2.4" fill="#3f7a3a"/><circle cx="37" cy="26" r="2" fill="#3f7a3a"/><circle cx="30" cy="19.5" r=".9" fill="#f4f2e6"/><path d="M23,13 v-5 M25.5,12.5 v-6" stroke="#a9b06a" stroke-width=".9"/>',
      'teich-lang':
        '<path d="M9,23 q2,-7 12,-5 q9,2 17,-1 q10,-3 17,3 q3,6 -7,8 q-9,2 -18,-1 q-9,-2 -15,2 q-7,1 -6,-6 z" fill="#3f7f8a" stroke="#8a8377" stroke-width="1.6"/><circle cx="24" cy="23" r="2" fill="#3f7a3a"/><circle cx="43" cy="22" r="2.2" fill="#3f7a3a"/><path d="M34,16 v-6 M36.5,15.5 v-7" stroke="#a9b06a" stroke-width=".9"/>',
      teichfrei:
        '<path d="M11,14 L30,20 L44,32" fill="none" stroke="#8a8377" stroke-width="12.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M11,14 L30,20 L44,32" fill="none" stroke="#3f7f8a" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="18" r="1.8" fill="#3f7a3a"/><circle cx="11" cy="14" r="1.7" fill="#e8843a"/><circle cx="30" cy="20" r="1.7" fill="#e8843a"/><circle cx="44" cy="32" r="1.7" fill="#e8843a"/>',
      wasserlauf:
        '<path d="M8,12 q12,-3 18,6 q5,8 14,6 q10,-2 16,8" fill="none" stroke="#b9b2a2" stroke-width="7.5" stroke-linecap="round"/><path d="M8,12 q12,-3 18,6 q5,8 14,6 q10,-2 16,8" fill="none" stroke="#4d8d96" stroke-width="4" stroke-linecap="round"/><circle cx="17" cy="9.5" r="1.9" fill="#8a8377"/><circle cx="24" cy="22" r="2.2" fill="#8a8377"/><circle cx="38" cy="20" r="1.8" fill="#8a8377"/><circle cx="50" cy="29" r="2" fill="#8a8377"/>',
    };
    // planer-gutachten: the brook down a slope, from basin to basin
    WA['wasserlauf-frei'] =
      '<path d="M8,8 L22,14 L33,23 L56,35" fill="none" stroke="#b9b2a2" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M8,8 L22,14 L33,23 L56,35" fill="none" stroke="#4d8d96" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5,7.5 l-3.4,7.4 M28.6,15.2 l-4.6,6.6 M42.6,23.8 l-3.6,7.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><g fill="#8a8377"><circle cx="17" cy="5.6" r="2.4"/><circle cx="10.6" cy="16.6" r="2.2"/><circle cx="31" cy="13.6" r="2.5"/><circle cx="22.6" cy="23.6" r="2.4"/><circle cx="44.6" cy="21.8" r="2.4"/><circle cx="37.6" cy="33" r="2.5"/></g>';
    // garten-wasser2: weir step, footbridge, stepping stones, the spring stone
    WA.staustufe =
      '<path d="M32,8 V36" fill="none" stroke="#b9b2a2" stroke-width="19"/><path d="M32,8 V21" fill="none" stroke="#4d8d96" stroke-width="13"/><path d="M32,23 V36" fill="none" stroke="#3f7f8a" stroke-width="13"/><rect x="24" y="19.6" width="16" height="4.4" rx="2" fill="#6d6a62"/><circle cx="22.5" cy="21.8" r="3.6" fill="#8a8377"/><circle cx="41.5" cy="21.8" r="3.6" fill="#8a8377"/><path d="M27,25.4 h3 M32.5,26 h4" stroke="#f4f6f4" stroke-width="1.4" stroke-linecap="round"/>';
    WA.holzsteg =
      '<path d="M32,8 V36" fill="none" stroke="#b9b2a2" stroke-width="15"/><path d="M32,8 V36" fill="none" stroke="#4d8d96" stroke-width="10"/><rect x="14" y="16" width="36" height="12" fill="#b98f5e" stroke="#3a332c" stroke-width=".6"/><path d="M18,16 v12 M22,16 v12 M26,16 v12 M30,16 v12 M34,16 v12 M38,16 v12 M42,16 v12 M46,16 v12" stroke="#8a6a45" stroke-width=".7"/>';
    WA.trittsteine =
      '<ellipse cx="13" cy="24" rx="4.6" ry="3.8" fill="#9a958a" stroke="#6d6a62" stroke-width=".7"/><ellipse cx="25.5" cy="20.5" rx="4.4" ry="3.9" fill="#8a8377" stroke="#6d6a62" stroke-width=".7"/><ellipse cx="38" cy="23.5" rx="4.7" ry="3.7" fill="#a8a294" stroke="#6d6a62" stroke-width=".7"/><ellipse cx="50.5" cy="20" rx="4.4" ry="3.8" fill="#9a958a" stroke="#6d6a62" stroke-width=".7"/>';
    WA.quellstein =
      '<circle cx="32" cy="22" r="13" fill="#b9b2a2" stroke="#8a8377" stroke-width="1.6" stroke-dasharray="3.2 1.4"/><circle cx="32" cy="22" r="8.6" fill="#4d8d96"/><circle cx="32" cy="22" r="7.2" fill="#67645c"/><circle cx="32" cy="22" r="2.6" fill="#4d8d96"/><circle cx="23" cy="15.5" r="1.3" fill="#8a8377"/><circle cx="41.5" cy="27.5" r="1.5" fill="#8a8377"/><circle cx="25" cy="29.5" r="1.1" fill="#f1efe8"/>';
    if (WA[T.id])
      return (
        '<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="5" y="7" width="54" height="30" rx="2" fill="#8fbf6a" stroke="#3a332c" stroke-width=".6"/>' +
        WA[T.id] +
        '</svg>'
      );
    if (T.id === 'teich')
      return '<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="5" y="7" width="54" height="30" rx="2" fill="#8fbf6a" stroke="#3a332c" stroke-width=".6"/><path d="M14,22 q2,-11 16,-9 q8,-4 16,2 q9,6 0,13 q-9,6 -18,2 q-13,3 -14,-8 z" fill="#3f7f8a" stroke="#8a8377" stroke-width="1.6"/><circle cx="26" cy="22" r="2.4" fill="#3f7a3a"/><circle cx="38" cy="25" r="2" fill="#3f7a3a"/><circle cx="27" cy="21.5" r=".9" fill="#f4f2e6"/><path d="M22,14 v-6 M24.5,14.5 v-7 M27,14 v-5" stroke="#a9b06a" stroke-width=".9"/></svg>';
    const c = FLC[T.id] || '#9c9',
      dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    let s = `<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="5" y="7" width="54" height="30" rx="2" fill="${c}" stroke="#3a332c" stroke-width=".6"/>`;
    if (T.id === 'rasen')
      for (let i = 0; i < 6; i += 2) s += `<rect x="5.3" y="${7.3 + i * 5}" width="53.4" height="5" fill="#6aa04a"/>`;
    else if (T.id === 'wiese')
      for (let i = 0; i < 26; i++)
        s += dot(
          9 + ((i * 37) % 47),
          10 + ((i * 23) % 25),
          1.2,
          ['#f4f2e6', '#f0c92e', '#4f6fd0', '#d8402f', '#e58fb0'][i % 5]
        );
    else if (T.id === 'gemuese') {
      s += '<rect x="5.3" y="20.5" width="53.4" height="3" fill="#c9b072"/>';
      for (const y of [11, 16, 28, 33])
        for (let x = 10; x < 56; x += y % 2 ? 4.5 : 6) s += dot(x, y, y % 2 ? 1.4 : 2, y > 20 ? '#7fb24d' : '#4f8a3c');
    } else if (T.id === 'stauden')
      for (let i = 0; i < 16; i++)
        s +=
          dot(10 + ((i * 29) % 45), 12 + ((i * 17) % 21), 3.2, ['#4f8a3c', '#8a9a7c', '#2f5f33'][i % 3]) +
          dot(
            10 + ((i * 29) % 45),
            12 + ((i * 17) % 21),
            1.2,
            ['#8a5fc4', '#f0c92e', '#e58fb0', '#f4f2e6', '#4f6fd0'][i % 5]
          );
    else if (T.id === 'kies')
      for (let i = 0; i < 40; i++)
        s += dot(8 + ((i * 41) % 49), 9.5 + ((i * 19) % 26), 0.6, i % 2 ? '#9d968a' : '#e2ddd0');
    else if (T.id === 'platten')
      for (let r = 0; r < 5; r++) {
        s += `<line x1="5" y1="${7 + r * 6}" x2="59" y2="${7 + r * 6}" stroke="#7d776c" stroke-width=".5"/>`;
        for (let x = 5 + (r % 2 ? 4.5 : 9); x < 59; x += 9)
          s += `<line x1="${x}" y1="${7 + r * 6}" x2="${x}" y2="${13 + r * 6}" stroke="#7d776c" stroke-width=".5"/>`;
      }
    else
      s +=
        '<rect x="5" y="7" width="54" height="3" fill="#8a6a45"/><rect x="5" y="34" width="54" height="3" fill="#8a6a45"/>';
    return s + '</svg>';
  }
  // a ready-made group as a little plan, north up
  function picVor(V) {
    const parts = vorItems(V, 0, 0, V.az).map(g => ({ g, B: ghostB(g.typ, g.o) })),
      P4 = parts.map(e => C(e.g, e.B)),
      xs = P4.flat().map(p => p[0]),
      ys = P4.flat().map(p => p[1]),
      x0 = Math.min(...xs),
      x1 = Math.max(...xs),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      k = Math.min(58 / (x1 - x0), 38 / (y1 - y0)),
      ox = 32 - ((x0 + x1) / 2) * k,
      oy = 22 + ((y0 + y1) / 2) * k;
    let s = '<svg viewBox="0 0 64 44" aria-hidden="true">';
    for (const fl of [true, false])
      parts.forEach((e, i) => {
        if (e.B.facts.flaeche !== fl) return;
        const f = e.B.facts.flaeche
          ? FLC[e.g.typ] || '#8fbf6a'
          : e.B.facts.klein
            ? '#c9a878'
            : e.B.facts.glas
              ? '#cfe6ee'
              : e.B.facts.geschlossen
                ? '#f0c98a'
                : '#e6d6b4';
        s += `<polygon points="${P4[i].map(p => (ox + p[0] * k).toFixed(1) + ',' + (oy - p[1] * k).toFixed(1)).join(' ')}" fill="${f}" stroke="#3a332c" stroke-width="${fl ? 0.4 : 0.8}"/>`;
      });
    return s + '</svg>';
  }
  // more small things: the inside of their pictures
  const KICON = {
    wassertank:
      '<rect x="20" y="32" width="24" height="7" fill="#8a6a45"/><rect x="18" y="12" width="28" height="20" rx="1.5" fill="#e6ebe8" stroke="#55585c" stroke-width=".8"/><path d="M23,12v20M28,12v20M33,12v20M38,12v20M43,12v20M18,22h28" stroke="#8f9499" stroke-width=".6" fill="none"/><rect x="29" y="9.5" width="6" height="2.5" fill="#222"/><rect x="30.5" y="30" width="3" height="4" fill="#c0392b"/>',
    gartenbank:
      '<rect x="14" y="27" width="36" height="2.4" fill="#b98f5e" stroke="#3a332c" stroke-width=".5"/><rect x="14" y="16" width="36" height="2" fill="#b98f5e"/><rect x="14" y="20" width="36" height="2" fill="#b98f5e"/><rect x="15" y="14" width="2.2" height="25" fill="#8a6a45"/><rect x="46.8" y="14" width="2.2" height="25" fill="#8a6a45"/><rect x="12" y="23.5" width="6" height="1.6" fill="#8a6a45"/><rect x="46" y="23.5" width="6" height="1.6" fill="#8a6a45"/>',
    schaukel:
      '<rect x="10" y="7" width="44" height="2.6" fill="#8a6a45"/><path d="M12,39 L14,8 M52,39 L50,8" stroke="#8a6a45" stroke-width="2.4"/><path d="M24,9.6 V27 M32,9.6 V27" stroke="#55585c" stroke-width=".8" fill="none"/><rect x="23" y="26.5" width="10" height="2" fill="#b98f5e"/>',
    sandkasten:
      '<rect x="10" y="30" width="44" height="9" fill="#b98f5e" stroke="#3a332c" stroke-width=".6"/><path d="M12,30 q10,-9 22,-1 q8,-5 18,1 z" fill="#d9c79a"/><rect x="40" y="23" width="6" height="6" rx="1" fill="#d8402f"/>',
    rosenbogen:
      '<path d="M18,39 V20 a14,14 0 0 1 28,0 V39" fill="none" stroke="#3a332c" stroke-width="3"/><path d="M18,39 V20 a14,14 0 0 1 28,0 V39" fill="none" stroke="#f1efe8" stroke-width="2.2"/><circle cx="18" cy="30" r="3" fill="#4f8a3c"/><circle cx="18" cy="22" r="3" fill="#2f5f33"/><circle cx="22" cy="12" r="3" fill="#4f8a3c"/><circle cx="32" cy="7" r="3" fill="#4f8a3c"/><circle cx="42" cy="12" r="3" fill="#2f5f33"/><circle cx="46" cy="22" r="3" fill="#4f8a3c"/><circle cx="46" cy="31" r="3" fill="#4f8a3c"/><circle cx="19" cy="26" r="1.3" fill="#e58fb0"/><circle cx="27" cy="9" r="1.3" fill="#e58fb0"/><circle cx="38" cy="8.5" r="1.3" fill="#f4f2e6"/><circle cx="45" cy="17" r="1.3" fill="#e58fb0"/><circle cx="46.5" cy="27" r="1.3" fill="#e58fb0"/>',
    fruehbeet:
      '<polygon points="12,39 12,24 52,31 52,39" fill="#b98f5e" stroke="#3a332c" stroke-width=".6"/><polygon points="11,23 53,30 53,31.6 11,24.6" fill="#cfe6ee" stroke="#55585c" stroke-width=".5"/><circle cx="22" cy="35" r="1.6" fill="#7fb24d"/><circle cx="30" cy="36" r="1.6" fill="#7fb24d"/><circle cx="38" cy="36.5" r="1.6" fill="#7fb24d"/>',
    grill:
      '<rect x="16" y="20" width="22" height="19" fill="#9a5544" stroke="#3a332c" stroke-width=".6"/><rect x="19" y="12" width="16" height="8" fill="#9a5544" stroke="#3a332c" stroke-width=".6"/><rect x="19" y="23" width="16" height="6" fill="#2b2927"/><rect x="20" y="26" width="14" height="2" fill="#e8822a"/><path d="M19,22 h16" stroke="#8f9499" stroke-width="1"/><rect x="38" y="22" width="12" height="2" fill="#b98f5e"/><rect x="48" y="24" width="2.5" height="15" fill="#9a5544"/>',
    insektenhotel:
      '<rect x="30.5" y="24" width="3" height="15" fill="#8a6a45"/><rect x="22" y="10" width="20" height="14" fill="#b98f5e" stroke="#3a332c" stroke-width=".6"/><polygon points="20,10 32,3 44,10" fill="#2b2927"/><path d="M32,10 v14 M22,17 h20" stroke="#3a332c" stroke-width=".5"/><circle cx="26" cy="13.5" r="1" fill="#3a332c"/><circle cx="29" cy="14.5" r=".8" fill="#3a332c"/><circle cx="36" cy="20" r="1" fill="#3a332c"/><circle cx="39" cy="21" r=".8" fill="#3a332c"/><rect x="33.5" y="11.5" width="7" height="4.5" fill="#c9b072"/><rect x="23.5" y="18.5" width="7" height="4.5" fill="#b0603f"/>',
  };
  // echt-bauen gelaende: walls, terraces …
  Object.assign(KICON, {
    trockenmauer:
      '<path d="M8,39 L10,19 H54 L56,39 z" fill="#6f685c"/><rect x="7.5" y="15.5" width="24" height="4" rx="1.4" fill="#c9b99a" stroke="#6f685c" stroke-width=".5"/><rect x="32.5" y="15.5" width="24" height="4" rx="1.4" fill="#b8a88c" stroke="#6f685c" stroke-width=".5"/><g fill="#bfae90"><rect x="10.5" y="20.5" width="11" height="5" rx="1.6"/><rect x="22.5" y="20.8" width="8" height="4.6" rx="1.5" fill="#a99a80"/><rect x="31.6" y="20.4" width="13" height="5" rx="1.7" fill="#cbbb9c"/><rect x="45.7" y="20.6" width="8.3" height="4.8" rx="1.5"/><rect x="9.8" y="26.6" width="7.4" height="5.4" rx="1.6" fill="#a99a80"/><rect x="18.3" y="26.5" width="14.5" height="5.6" rx="1.8" fill="#c9b592"/><rect x="34" y="26.6" width="9" height="5.4" rx="1.7"/><rect x="44.2" y="26.6" width="10.6" height="5.4" rx="1.7" fill="#b39f7f"/><rect x="9.2" y="33.2" width="14" height="5.8" rx="1.8"/><rect x="24.4" y="33.2" width="10.4" height="5.8" rx="1.8" fill="#b39f7f"/><rect x="36" y="33.2" width="19.2" height="5.8" rx="2" fill="#c2b194"/></g>',
    hangterrasse:
      '<path d="M4,39 L16,19 H60 V39 z" fill="#8fb466"/><rect x="24" y="19" width="36" height="20" fill="#6f685c"/><rect x="23" y="16.4" width="38" height="3.4" rx="1" fill="#cbbb9c" stroke="#6f685c" stroke-width=".5"/><g fill="#bfae90"><rect x="25" y="20.8" width="9" height="5" rx="1.5"/><rect x="35.2" y="20.8" width="12" height="5" rx="1.6" fill="#a99a80"/><rect x="48.4" y="20.8" width="10.8" height="5" rx="1.6"/><rect x="25" y="27" width="13" height="5.2" rx="1.7" fill="#cbb896"/><rect x="39.2" y="27" width="8" height="5.2" rx="1.6"/><rect x="48.4" y="27" width="10.8" height="5.2" rx="1.6" fill="#b39f7f"/><rect x="25" y="33.4" width="8" height="5.4" rx="1.6"/><rect x="50" y="33.4" width="9.2" height="5.4" rx="1.6" fill="#a99a80"/></g><g fill="#d8cbb0" stroke="#6f685c" stroke-width=".6"><rect x="34" y="33" width="15" height="6"/><rect x="36" y="27.4" width="11" height="5.6"/></g><circle cx="29" cy="13.6" r="2.6" fill="#5f8a3e"/><circle cx="55" cy="13.4" r="3" fill="#5f8a3e"/>',
  });
  // small things of the garden: a little drawing each
  function picKlein(T) {
    if (T.fl) return picFl(T);
    if (KICON[T.id])
      return (
        '<svg viewBox="0 0 64 44" aria-hidden="true">' +
        KICON[T.id] +
        '<line x1="2" y1="39" x2="62" y2="39" stroke="#6f8f55" stroke-width="1.4"/></svg>'
      );
    if (T.id === 'holzdeck')
      return '<svg viewBox="0 0 64 44" aria-hidden="true"><rect x="8" y="28" width="48" height="3" fill="#b98f5e" stroke="#3a332c" stroke-width=".6"/><rect x="12" y="31" width="3" height="8" fill="#8f8a80"/><rect x="30.5" y="31" width="3" height="8" fill="#8f8a80"/><rect x="49" y="31" width="3" height="8" fill="#8f8a80"/><rect x="8" y="31" width="48" height="2" fill="#8a6a45"/><rect x="22" y="20" width="9" height="8" rx="1" fill="#6b7f8d"/><rect x="35" y="23" width="8" height="5" fill="#b98f5e"/><line x1="2" y1="39" x2="62" y2="39" stroke="#6f8f55" stroke-width="1.4"/></svg>';
    const W = 64,
      H = 44,
      wood = '#b98f5e',
      post = '#8a6a45',
      dk = '#3a332c';
    let s = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    if (T.id === 'hochbeet') {
      s += `<rect x="12" y="24" width="40" height="15" fill="${wood}" stroke="${dk}" stroke-width=".8"/>`;
      for (const y of [29, 34]) s += `<line x1="12" y1="${y}" x2="52" y2="${y}" stroke="${dk}" stroke-width=".4"/>`;
      for (const [x, r] of [
        [18, 4],
        [26, 3],
        [33, 3.4],
        [40, 3],
        [47, 4.4],
      ])
        s += `<circle cx="${x}" cy="${24 - r * 0.6}" r="${r}" fill="#5f8f45"/>`;
      s += '<circle cx="47" cy="19" r="1.3" fill="#c0392b"/><circle cx="18.5" cy="20" r="1.2" fill="#c0392b"/>';
    } else if (T.id === 'kompost') {
      for (const x of [11, 33]) {
        s += `<rect x="${x}" y="21" width="20" height="18" fill="#6b4f35" stroke="${dk}" stroke-width=".6"/>`;
        for (let y = 23; y < 38; y += 4) s += `<rect x="${x}" y="${y}" width="20" height="2.4" fill="${wood}"/>`;
      }
      s += '<path d="M13,21 q9,-8 16,0 z" fill="#7a5a34"/>';
    } else if (T.id === 'feuerstelle') {
      s += '<ellipse cx="32" cy="37" rx="20" ry="3.5" fill="#b9b3a6"/>';
      for (const x of [21, 27, 33, 39, 44])
        s += `<ellipse cx="${x}" cy="36" rx="3.6" ry="2.6" fill="#8a8377" stroke="${dk}" stroke-width=".4"/>`;
      s +=
        '<path d="M32,14 q7,9 3,16 q-3,4 -7,0 q-4,-6 1,-11 q1,4 3,3 q0,-4 0,-8 z" fill="#e8822a"/><path d="M32,23 q3,4 1,7 q-2,2 -3,0 q-1,-3 2,-7 z" fill="#f6c443"/>';
      for (const x of [6, 52])
        s += `<rect x="${x}" y="31" width="7" height="8" fill="${wood}" stroke="${dk}" stroke-width=".5"/>`;
    } else if (T.id === 'badezuber') {
      s += `<rect x="10" y="22" width="34" height="17" rx="1" fill="${wood}" stroke="${dk}" stroke-width=".8"/>`;
      for (const y of [26, 35]) s += `<line x1="10" y1="${y}" x2="44" y2="${y}" stroke="#55585c" stroke-width="1.2"/>`;
      s +=
        '<rect x="11.5" y="21" width="31" height="2" fill="#4a8f9a"/><rect x="47" y="27" width="8" height="12" fill="#2b2927"/><rect x="50" y="8" width="2.4" height="19" fill="#2b2927"/><rect x="48.4" y="6.5" width="5.6" height="1.6" fill="#2b2927"/>';
    } else if (T.id === 'sitzplatz') {
      s += '<rect x="4" y="37" width="56" height="2.5" fill="#c9c2b2"/>';
      s += `<rect x="20" y="24" width="24" height="2.4" fill="${wood}" stroke="${dk}" stroke-width=".5"/><rect x="23" y="26.4" width="2" height="11" fill="${wood}"/><rect x="39" y="26.4" width="2" height="11" fill="${wood}"/>`;
      for (const x of [8, 47])
        s += `<rect x="${x}" y="30" width="9" height="2" fill="${wood}" stroke="${dk}" stroke-width=".5"/><rect x="${x + 1}" y="32" width="1.6" height="5.5" fill="${wood}"/><rect x="${x + 6.4}" y="32" width="1.6" height="5.5" fill="${wood}"/>`;
    } else {
      // the shower: slatted screen, post, arm and rose
      for (let y = 14; y < 37; y += 3.4) s += `<rect x="14" y="${y}" width="24" height="2.2" fill="${wood}"/>`;
      for (const x of [13, 37]) s += `<rect x="${x}" y="11" width="2.2" height="28" fill="${post}"/>`;
      s += `<rect x="46" y="6" width="2.2" height="33" fill="${post}"/><path d="M47,9 h-6 v3" fill="none" stroke="#55585c" stroke-width="1.2"/><path d="M39,12 h4 l1,2 h-6 z" fill="#55585c"/>`;
      for (const x of [39.5, 41, 42.5])
        s += `<line x1="${x}" y1="15" x2="${x - 0.6}" y2="23" stroke="#4a8f9a" stroke-width=".6"/>`;
    }
    return s + `<line x1="2" y1="${H - 5}" x2="${W - 2}" y2="${H - 5}" stroke="#6f8f55" stroke-width="1.4"/></svg>`;
  }
  // a small front view of a type as a picture for the catalogue
  function pic(T) {
    if (T.kind === 'klein') return picKlein(T);
    const o = T.def,
      W = 64,
      H = 44,
      k = Math.min(46 / o.w, 20 / o.h),
      w = o.w * k,
      h = o.h * k,
      x0 = (W - w) / 2,
      y1 = H - 5,
      y0 = y1 - h,
      F = GBKAT.FARBEN.find(f => f.id === o.farbe) || GBKAT.FARBEN[0],
      col = '#' + F.hex.toString(16).padStart(6, '0'),
      glass = o.wand === 'glas';
    let s = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
    const rise =
      o.dach === 'sattel'
        ? o.first === 'giebel'
          ? (o.w / 2) * Math.tan((o.neig * Math.PI) / 180) * k
          : 5
        : o.dach === 'pult'
          ? 4
          : o.dach === 'flach'
            ? 1.5
            : 0;
    if (T.kind === 'haus') {
      s += `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${glass ? '#cfe6ee' : col}" stroke="#3a332c" stroke-width=".8"/>`;
      if (glass)
        for (let i = 1; i < 5; i++)
          s += `<line x1="${x0 + (w * i) / 5}" y1="${y0}" x2="${x0 + (w * i) / 5}" y2="${y1}" stroke="${col}" stroke-width="1"/>`;
      s += `<rect x="${x0 + w * 0.42}" y="${y1 - 13}" width="${o.tuer.startsWith('doppel') ? 11 : 6.5}" height="13" fill="${glass || o.tuer.includes('glas') ? '#e9f4f7' : '#5b4032'}" stroke="#3a332c" stroke-width=".6"/>`;
      if (!glass && o.fenster !== 'keine')
        s += `<rect x="${x0 + w * 0.12}" y="${y1 - 12}" width="7" height="6" fill="#e9f4f7" stroke="#3a332c" stroke-width=".6"/>`;
    } else {
      for (const x of [x0 + 1, x0 + w - 3])
        s += `<rect x="${x}" y="${y0}" width="2" height="${h}" fill="${col}" stroke="#3a332c" stroke-width=".5"/>`;
      if (o.innen === 'holz')
        s += `<rect x="${x0 + 4}" y="${y1 - h * 0.7}" width="${w - 8}" height="${h * 0.7}" fill="#b98f5e" stroke="#3a332c" stroke-width=".5"/>`;
    }
    const rc =
      {
        schindel: '#4f6a52',
        pappe: '#2b2927',
        blech: '#5d5f62',
        well: '#9a9c9e',
        ziegel: '#8e4b3b',
        gruen: '#6f7d46',
        glas: '#bfdbe6',
      }[o.deck] || '#6b5a48';
    if (o.dach === 'sattel' && o.first === 'giebel')
      s += `<polygon points="${x0 - 3},${y0} ${W / 2},${y0 - rise} ${x0 + w + 3},${y0}" fill="${glass ? '#cfe6ee' : col}" stroke="${rc}" stroke-width="2.2" stroke-linejoin="round"/>`;
    else if (o.dach === 'pergola')
      for (let i = 0; i < 7; i++)
        s += `<rect x="${x0 - 2 + ((w + 2) * i) / 6}" y="${y0 - 3}" width="1.6" height="3" fill="${col}"/>`;
    else
      s += `<polygon points="${x0 - 3},${y0} ${x0 - 3},${y0 - Math.max(2, rise * 0.4)} ${x0 + w + 3},${y0 - Math.max(2.5, rise)} ${x0 + w + 3},${y0}" fill="${rc}" stroke="#3a332c" stroke-width=".6"/>`;
    return s + `<line x1="2" y1="${y1}" x2="${W - 2}" y2="${y1}" stroke="#6f8f55" stroke-width="1.4"/></svg>`;
  }
  const chips = (k, L, cur, o = {}) =>
    `<div class="gb-row"><label>${o.label}</label><div class="gb-chips">` +
    L.map(
      e =>
        `<button type="button" data-set="${k}" data-v="${esc(e.id)}" aria-pressed="${String(e.id) === String(cur)}"${e.hex != null ? ` class="sw" style="--c:#${e.hex.toString(16).padStart(6, '0')}" title="${esc(e.name)}"` : ''}>${e.hex != null ? '' : esc(e.short || e.name)}</button>`
    ).join('') +
    '</div></div>';
  function renderSel(light) {
    const box = q$('.gb-body');
    if (!box || U.tab !== 'bau') return;
    const it = sel();
    if (!it) {
      box.innerHTML =
        '<p class="gb-hint">Nichts ausgewählt. Einen Bau im Plan antippen – oder im Katalog einen neuen wählen.</p>';
      return;
    }
    const T = GBKAT.typ(it.typ),
      B = built(it),
      o = B.o,
      f = B.facts,
      fest = new Set(T.fest || []),
      site = GPLAN.site ? GPLAN.site() : null,
      dB = site ? GBREGELN.polyDist(C(it, B), site.boundary) : null;
    if (light) {
      const p = box.querySelector('.gb-pos');
      if (p) p.textContent = pos(it, dB);
      return;
    }
    // (echt-bauen: on the phone this window is the only one – watching, building along and the booklet start here too)
    box.innerHTML = ((window.GGSCHAU && window.GGSCHAU.html(it.id)) || '') + selParts(it).h;
  }
  // the properties of a thing in named pieces: the old window shows them one after another, the workplace (gg/gg_eigenschaften.js)
  // arranges them – a few on top, the rest under „Mehr einstellen“
  function selParts(it) {
    const T = GBKAT.typ(it.typ),
      B = built(it),
      o = B.o,
      f = B.facts,
      fest = new Set(T.fest || []),
      site = GPLAN.site ? GPLAN.site() : null,
      dB = site ? GBREGELN.polyDist(C(it, B), site.boundary) : null,
      em = eigenMass(it), // F20
      rows = [];
    let h = '',
      h0 = 0;
    const cut = k => {
      if (h.length > h0) rows.push([k, h.slice(h0)]);
      h0 = h.length;
    };
    h += `<div class="gb-selh"><b>${esc(f.name)}</b><button type="button" data-gb="dup" title="Noch einmal daneben setzen">Duplizieren</button><button type="button" data-gb="del" title="Entfernen (Entf)">Löschen</button><button type="button" class="x" data-gb="desel" aria-label="Auswahl aufheben">×</button></div>`;
    cut('kopf');
    h += B.foot.form
      ? `<p class="gb-facts">${f.lang ? de(f.lang) + ' m lang · ' + (f.flaeche ? de(f.breit) + ' m breit · ' + de(f.grund) + ' m²' : de(f.first, 2) + ' m hoch') : de(f.grund) + ' m² · ringsum ' + de(f.umfang) + ' m'}</p>` // natur-wege: a free form
      : f.flaeche
        ? `<p class="gb-facts">${de(o.w)} × ${de(o.d)} m · ${de(o.w * o.d)} m²</p>`
        : f.klein
          ? `<p class="gb-facts">${em ? `${de(em[0], 2)} × ${de(em[2], 2)} m · ${de(em[1], 2)}` : `${de(o.w)} × ${de(o.d)} m · ${de(f.first, 2)}`} m hoch</p>`
          : `<p class="gb-facts" title="Grundfläche${f.innen ? ', Fläche innen' : ''}, Höhe des Firsts${f.raum ? ', umbauter Raum' : ''}">${de(f.grund)} m²${f.innen ? ' · innen ' + de(f.innen) + ' m²' : ''} · First ${de(f.first, 2)} m${f.raum ? ' · ' + de(f.raum, 0) + ' m³' : ''}</p>`;
    // v25-maschinen: what it draws, blows, weighs, costs – where the numbers are from stands in the tip
    // (v25-haerte: a machine without such a line must not keep the properties from opening)
    if (T.masch && T.masch.zeile)
      h += `<p class="gb-facts" title="${esc(T.masch.zeile(o).quelle)}">${esc(T.masch.zeile(o).text)}</p>`;
    cut('fakten');
    h += `<p class="gb-pos">${pos(it, dB)}</p>`;
    cut('lage');
    // echt-bauen baukasten: a free building has the size of its parts
    const L = lim(it);
    if (T.id !== 'frei' && T.id !== 'ding' && !T.frei && T.gr.length)
      // natur-wege: a free form has the size of its line · natur-strom: a device is as large as it is sold
      h += `<div class="gb-row"><label>Größe</label><div class="gb-chips">${T.gr.map(([n, w, d, hh]) => `<button type="button" data-gr="${w},${d}${hh ? ',' + hh : ''}" aria-pressed="${o.w === w && o.d === d && (!hh || o.h === hh)}">${esc(n)}</button>`).join('')}</div></div>`;
    // F20: a thing out of a picture, by steps of a tenth or at one go
    if (em)
      h += `<div class="gb-row"><label>Größe</label><div class="gb-chips"><button type="button" data-mal="0.909091" title="Kleiner" aria-label="Kleiner">−</button><button type="button" data-mal="1.1" title="Größer" aria-label="Größer">+</button><button type="button" data-mal="0.5" title="Halb so groß">½</button><button type="button" data-mal="2" title="Doppelt so groß">2 ×</button></div></div>`;
    cut('gr');
    // echt-bauen gelaende: the choices a type brings along (T.wahl: a wall's kind, a terrace's walls, covering, steps …)
    // (v26-menue: what the row „Ausführung“ in the workplace chooses with pictures is not asked a second time)
    const schon = (window.GG && window.GG.on && window.GGTAUSCH && window.GGTAUSCH.wahl(it)) || '';
    for (const e of T.wahl || [])
      if (e.k !== schon && (!e.wenn || e.wenn(o)))
        h += chips(e.k, e.opt.some(q => q.wenn) ? e.opt.filter(q => !q.wenn || q.wenn(o)) : e.opt, o[e.k], {
          label: e.name,
        }); // natur-wege: wenn – only where it makes sense (v65: a single choice too)
    cut('wahl');
    // echt-bauen baukasten: a free building has the size of its parts
    // natur-wege: a free form (a hedge, a fence, a wall): only its height
    if (T.frei && T.lim.h[0] !== T.lim.h[1])
      h += `<div class="gb-row gb-num"><label>Höhe</label><span><input type="number" data-num="h" min="${T.lim.h[0]}" max="${T.lim.h[1]}" step="0.05" value="${o.h}" aria-label="Höhe in Metern"> m</span></div>`;
    // v25-haerte: a measure that is fixed is written there instead of asked for (some fifty kinds showed fields in which nothing one typed held), and the
    // limits lie on the grid of the value: 0,86 m at most, 0,9 m shown was „too large“
    const mass = (k, n, name) => {
      const [a, b] = L[k].map(v => Math.round(v * n) / n);
      return a === b
        ? de(o[k], n > 10 ? 2 : 1)
        : `<input type="number" data-num="${k}" min="${a}" max="${b}" step="${1 / n}" value="${o[k]}" aria-label="${name} in Metern">`;
    };
    // F20: a thing out of a picture has its own three measures, to the centimetre
    if (em) {
      const feld = (k, i, name) =>
        `<input type="number" data-num="${k}" min="0.02" max="${L[k][1]}" step="0.01" value="${Math.round(em[i] * 100) / 100}" aria-label="${name} in Metern">`;
      h +=
        `<div class="gb-row gb-num"><label>Maße</label><span>${feld('w', 0, 'Breite')} × ${feld('d', 2, 'Tiefe')} m, Höhe ${feld('h', 1, 'Höhe')} m</span></div>` +
        `<div class="gb-row"><label></label><div class="gb-chips"><button type="button" data-gleich="1" aria-pressed="${EIGEN.gleich}" title="Änderst du ein Maß, gehen die beiden anderen mit">Form behalten</button></div></div>`;
    } else if (T.id !== 'frei' && !T.frei && !T.masch)
      // (v25-maschinen: a machine is as large as its choices make it)
      h += `<div class="gb-row gb-num"><label>Maße</label><span>${mass('w', 10, 'Breite')} × ${mass('d', 10, 'Tiefe')} m${L.h[0] === L.h[1] ? (T.id === 'ding' ? `, ${de(o.h, 2)} m hoch` : '') : `, ${f.klein ? 'Höhe' : 'Wand'} ${mass('h', 20, f.klein ? 'Höhe' : 'Wandhöhe')} m`}</span></div>`;
    cut('masse');
    h += `<div class="gb-row"><label>Drehen</label><div class="gb-chips"><button type="button" data-rot="-15" title="15° nach links">↺</button><button type="button" data-rot="15" title="15° nach rechts (R)">↻</button><button type="button" data-rot="90">90°</button><span class="gb-az">${f.flaeche ? '' : (T.kind === 'haus' ? 'Tür' : 'Front') + ' nach ' + GBREGELN.dirName(GBREGELN.frontDeg(it))}</span></div></div>`;
    cut('drehen');
    if (!fest.has('dach')) h += chips('dach', GBKAT.DACH, o.dach, { label: 'Dach' });
    cut('dach');
    if (o.dach === 'sattel' && !fest.has('first') && !(o.veranda > 0))
      h += chips(
        'first',
        [
          { id: 'giebel', name: 'Giebel vorn' },
          { id: 'traufe', name: 'Traufe vorn' },
        ],
        o.first,
        { label: 'First' }
      );
    cut('first');
    if (o.dach === 'sattel' || o.dach === 'pult')
      h += `<div class="gb-row gb-num"><label>Neigung</label><span><input type="range" data-num="neig" min="${o.dach === 'pult' ? 5 : 15}" max="${o.dach === 'pult' ? 25 : 45}" step="1" value="${o.neig}" aria-label="Dachneigung in Grad"> <output>${o.neig}°</output></span></div>`;
    cut('neig');
    if (!fest.has('deck') && o.dach !== 'pergola')
      h += chips(
        'deck',
        GBKAT.DECKUNG.filter(e => e.id !== 'glas' || o.wand === 'glas'),
        o.deck,
        { label: 'Deckung' }
      );
    cut('deck');
    if (!fest.has('wand'))
      h += chips(
        'wand',
        GBKAT.WAENDE.filter(e => e.id !== 'glas').map(e => ({ id: e.id, name: e.name, short: e.name.split(' (')[0] })),
        o.wand,
        { label: 'Fassade' }
      );
    cut('wand');
    if (!fest.has('farbe'))
      h += chips('farbe', GBKAT.FARBEN, o.farbe, { label: o.wand === 'glas' ? 'Rahmen' : 'Farbe' });
    cut('farbe');
    if (!fest.has('tuer')) h += chips('tuer', GBKAT.TUEREN, o.tuer, { label: 'Tür' });
    cut('tuer');
    if (!fest.has('tuerpos'))
      h += chips(
        'tuerpos',
        [
          { id: 'links', name: 'links' },
          { id: 'mitte', name: 'mittig' },
          { id: 'rechts', name: 'rechts' },
        ],
        o.tuerpos,
        { label: 'Türlage' }
      );
    cut('tuerpos');
    if (!fest.has('fenster')) h += chips('fenster', GBKAT.FENSTER, o.fenster, { label: 'Fenster' });
    cut('fenster');
    if (!fest.has('veranda'))
      h += chips(
        'veranda',
        [
          { id: 0, name: 'keine' },
          { id: 1.2, name: '1,2 m' },
          { id: 1.8, name: '1,8 m' },
          { id: 2.4, name: '2,4 m' },
        ],
        o.veranda,
        { label: 'Veranda' }
      );
    cut('veranda');
    if (T.kind === 'haus')
      h += chips(
        'fund',
        GBKAT.FUNDAMENTE.map(e => ({ id: e.id, name: e.name, short: e.name.split(' (')[0] })),
        o.fund,
        { label: 'Fundament' }
      );
    cut('fund');
    if (!fest.has('regen') || !fest.has('innen'))
      h += `<div class="gb-row"><label>Dazu</label><div class="gb-chips">${fest.has('regen') ? '' : `<button type="button" data-tog="regen" aria-pressed="${!!o.regen}" title="Dachrinne und Regentonne">Regentonne</button>`}${fest.has('innen') ? '' : `<button type="button" data-tog="innen" aria-pressed="${o.innen !== 'leer'}">eingerichtet</button>`}</div></div>`;
    cut('dazu');
    const S = GBLISTE.summe(B);
    // (v65-dinge: a car costs the garden nothing – then nothing is said)
    if (S.alles >= 1 || S.m3 >= 0.005)
      h += `<p class="gb-cost"><span>${S.m3 >= 0.005 ? 'Holz ' + de(S.m3, 2) + ' m³ · ' : ''}etwa </span>${tausend(S.alles)} € gekauft${GBLISTE.eigenes(S) ? ', ' + tausend(S.eigen) + ' € mit eigenem Holz' : ''}</p>`;
    cut('kosten');
    // (natur-last: in the workplace the section „Schnee und Sturm“ right below says what does not hold)
    const ws = U.warns.filter(w => w.id === it.id && !(w.k === 'last' && window.GG && window.GG.on));
    if (ws.length) h += '<ul class="gb-warns">' + ws.map(warnLi).join('') + '</ul>';
    cut('warn');
    h += `<div class="gb-row"><div class="gb-chips"><button type="button" class="acc" data-view="3d">Von außen ansehen</button><button type="button" class="acc" data-view="walk">Hingehen</button>${U.view === 'plan' ? '<button type="button" data-gb="zoom" title="Den Plan nah an dieses Teil holen – „Plan“ unten zeigt wieder den ganzen Garten">Heranholen</button>' : ''}</div></div>`;
    cut('ansicht');
    return { h, rows, T, B, dB };
  }
  const pos = (it, dB) => `Lage ${de(it.x)} / ${de(it.y)} m${dB != null ? ' · ' + de(dB) + ' m zur Grenze' : ''}`;
  // (V65: a hint that is only good to know is a tip here, too)
  const stufe = w => (w.lvl === 'hint' && GBREGELN.RAT.has(w.k) ? 'tipp' : w.lvl);
  const warnLi = w =>
    `<li class="lv-${stufe(w)}"><details><summary><b>${{ warn: 'Warnung', gut: 'Gut', tipp: 'Tipp' }[stufe(w)] || 'Hinweis'}</b>${esc(w.text)}</summary><small>${esc(w.grund)}</small>${w.k === 'heute-klein' && window.GBPLATZ ? '<div class="gb-chips"><button type="button" data-gb="raeumen">Umräumen</button></div>' : ''}</details>${GBREGELN.mehr(w)}</li>`; // (echt-bauen: gb_platz.js)
  function render(keepInput) {
    if (!U.el) return;
    const show = U.on && (U.kat === 'bauten' || U.kat === 'pavillon');
    U.el.hidden = !show;
    if (!show) return;
    const pav = U.kat === 'pavillon';
    U.el.dataset.kat = U.kat;
    q$('header h3').textContent = pav ? 'Pavillon' : 'Bauten';
    U.el.setAttribute('aria-label', pav ? 'Pavillon planen' : 'Bauten planen');
    if (pav) {
      // a moving slider keeps its element (re-rendering would drop the drag)
      if (keepInput !== true) q$('.gb-body').innerHTML = GBPAV.html();
      else {
        const f = q$('.gb-body .gb-facts'),
          tmp = document.createElement('div');
        tmp.innerHTML = GBPAV.html();
        if (f) f.replaceWith(tmp.querySelector('.gb-facts'));
        const c = q$('.gb-body .gb-sec');
        if (c) c.replaceWith(tmp.querySelector('.gb-sec'));
        const k = q$('.gb-body .gb-cost');
        if (k) k.replaceWith(tmp.querySelector('.gb-cost'));
      }
      return;
    }
    if (U.tab === 'bau' && !sel()) U.tab = 'katalog';
    // v25-fluss: under the frame of „Garten gestalten“ (gg/gg_rahmen.js) nobody sees this panel (shell/css/gestalten.css): it was written anew at every
    // change all the same, and three times over when the mode opened
    if (window.GG && window.GG.kommt && window.GG.kommt()) return;
    q$('.gb-entw').innerHTML =
      '<i>Entwurf</i>' +
      SLOTS.map(
        k =>
          `<button type="button" data-entw="${k}" aria-pressed="${k === ST.entw.cur}" title="Entwurf ${k}: ${draftN(k)} Bauten">${k}${draftN(k) ? '<sup>' + draftN(k) + '</sup>' : ''}</button>`
      ).join('');
    U.el.querySelectorAll('[data-tab]').forEach(b => {
      b.setAttribute('aria-selected', b.dataset.tab === U.tab ? 'true' : 'false');
      if (b.dataset.tab === 'bau') b.disabled = !sel();
    });
    const nb = q$('[data-tab="hinweise"] b'),
      nw = U.warns.filter(w => w.lvl === 'warn').length,
      nh = U.warns.filter(w => w.lvl === 'hint').length;
    nb.textContent = nw + nh ? String(nw + nh) : '';
    nb.className = nw ? 'bad' : '';
    const body = q$('.gb-body');
    let h = '';
    if (U.tab === 'bau') return renderSel();
    if (U.tab === 'katalog') {
      h += `<p class="gb-hint">${U.arm ? '<b>' + esc((vorOf(U.arm) || GBKAT.typ(U.arm)).name) + '</b> gewählt – ' + (U.view === 'plan' ? 'jetzt in den Plan tippen.' : 'unten „Hier setzen“ oder zurück in den Plan.') : ST.items.length ? 'Etwas wählen, dann in den Plan tippen. Ziehen verschiebt, der runde Griff dreht; alles Weitere stellst du danach ein.' : 'Der Plan ist noch leer – so geht es:'}</p>`;
      if (U.arm && U.view === 'walk')
        h +=
          '<div class="gb-row"><div class="gb-chips"><button type="button" class="acc" data-gb="here">Hier setzen</button></div></div>';
      // an empty plan: three steps instead of a manual
      if (!ST.items.length && !U.arm)
        h +=
          '<ol class="gb-steps"><li><b>Wählen</b> – eine Vorlage oder ein einzelnes Teil aus dem Katalog.</li><li><b>Setzen</b> – in den Plan tippen; ziehen verschiebt, der runde Griff dreht.</li><li><b>Anpassen und ansehen</b> – Größe, Dach, Farbe hier im Fenster; unten „Vogelblick“ und „Zu Fuß“.</li></ol>';
      // which part of the catalogue: everything, the ready-made groups, or one group of types
      const GR = [
        ['alle', 'Alles'],
        ['vorlagen', 'Vorlagen'],
        ...[...new Set(GBKAT.TYPEN.map(T => T.gruppe))].map(g => [g, GRK[g] || g]),
      ];
      h += `<div class="gb-grp" role="group" aria-label="Gruppe">${GR.map(([k, n]) => `<button type="button" data-grp="${esc(k)}" aria-pressed="${U.grp === k}">${esc(n)}</button>`).join('')}</div>`;
      if (U.grp === 'alle' || U.grp === 'vorlagen') {
        h += '<h4>Vorlagen – fertige Ensembles zum Ausprobieren</h4>';
        for (const V of GBKAT.VORLAGEN)
          h += `<button type="button" class="gb-card" data-arm="v:${V.id}" aria-pressed="${U.arm === 'v:' + V.id}">${picVor(V)}<span><b>${esc(V.name)}</b><small>${esc(V.text)}</small><i>${V.items.length} Teile</i></span></button>`;
      }
      let grp = '';
      for (const T of GBKAT.TYPEN) {
        if (U.grp !== 'alle' && U.grp !== T.gruppe) continue;
        if (T.gruppe !== grp) h += `<h4>${esc((grp = T.gruppe))}</h4>`;
        h += `<button type="button" class="gb-card" data-arm="${T.id}" aria-pressed="${U.arm === T.id}">${pic(T)}<span><b>${esc(T.name)}</b><small>${esc(T.text)}</small><i>${de(T.def.w)} × ${de(T.def.d)} m</i></span></button>`;
      }
      const others = SLOTS.filter(k => k !== ST.entw.cur);
      h +=
        `<h4>Entwürfe</h4><p class="gb-hint">Entwurf ${ST.entw.cur} ist im Garten zu sehen. Oben A, B, C wechseln den Entwurf – so lassen sich Varianten vergleichen.</p>` +
        `<div class="gb-row"><div class="gb-chips">${others.map(k => `<button type="button" data-entwcopy="${k}"${ST.items.length ? '' : ' disabled'} title="Entwurf ${k} wird durch eine Kopie von ${ST.entw.cur} ersetzt">Kopie nach ${k}</button>`).join('')}<button type="button" data-gb="clear"${ST.items.length ? '' : ' disabled'}>Entwurf leeren</button></div></div>`;
      h += '<p class="gb-hint">Bäume, Sträucher und Obst setzt der Schalter „Pflanzen“ unten in der Leiste.</p>';
    } else if (U.tab === 'hinweise') {
      if (!ST.items.length)
        h +=
          '<p class="gb-hint">Noch nichts geplant. Der Berater prüft Grenzabstand, Bach, Nachbarbauten, Dach, Sonne, Feuerstätte und die Bauordnung.</p>';
      else if (!U.warns.length) h += '<p class="gb-hint">Keine Hinweise.</p>';
      else {
        const ord = { warn: 0, hint: 1, tipp: 2, gut: 3 };
        h +=
          '<ul class="gb-warns">' +
          U.warns
            .slice()
            .sort((a, b) => ord[a.lvl] - ord[b.lvl])
            .map(w => warnLi(w).replace('<li ', `<li data-pick="${w.id || 0}" `))
            .join('') +
          '</ul>';
        h += `<p class="gb-hint">Hinweise mit Quelle, Stand 2.12.2026 – unverbindlich, keine Rechtsberatung. Verbindlich antwortet ${GBBLATT.amt()}.</p>`;
      }
    } else {
      // the drafts side by side, as soon as two of them hold something
      if (SLOTS.filter(k => draftN(k)).length > 1) {
        const D = SLOTS.map(draftSum),
          row = (label, f) =>
            `<tr><th>${label}</th>${D.map(d => `<td${d.k === ST.entw.cur ? ' class="cur"' : ''}>${d.n ? f(d) : '–'}</td>`).join('')}</tr>`;
        h +=
          '<h4>Entwürfe im Vergleich</h4><table class="gb-vgl"><tr><th></th>' +
          D.map(
            d =>
              `<td${d.k === ST.entw.cur ? ' class="cur"' : ''}><button type="button" data-entw="${d.k}" aria-pressed="${d.k === ST.entw.cur}" title="Entwurf ${d.k} zeigen">${d.k}</button></td>`
          ).join('') +
          '</tr>' +
          row('Teile', d => d.n) +
          row('Gebäude', d => (d.bauten ? d.bauten + ' · ' + de(d.geb) + ' m²' : '–')) +
          row('Schnittholz', d => de(d.m3, 1) + ' m³') +
          row('gekauft', d => Math.round(d.alles / 10) * 10 + ' €') +
          (D.some(GBLISTE.eigenes) ? row('eigenes Holz', d => Math.round(d.eigen / 10) * 10 + ' €') : '') +
          row('Warnungen', d => (d.warn ? `<b class="bad">${d.warn}</b>` : '0')) +
          row('Hinweise', d => d.hint) +
          '</table>';
      }
      if (!ST.items.length)
        h +=
          '<p class="gb-hint">Noch nichts geplant – die Holz- und Materialliste entsteht aus dem, was im Plan steht.</p>';
      else {
        h +=
          '<div class="gb-row"><div class="gb-chips"><button type="button" class="acc" data-gb="massplan" title="Der Plan mit Maßen, Abständen zur Grenze und einer Tabelle – zum Drucken oder als PDF sichern">Maßplan drucken</button><button type="button" data-gb="copy">Liste kopieren</button><button type="button" data-gb="download">Herunterladen</button><button type="button" data-gb="print">Liste drucken</button></div></div><p class="gb-msg" hidden></p>';
        h += `<pre class="gb-list">${esc(listText())}</pre>`;
      }
    }
    body.innerHTML = h;
  }
  const today = () => new Date().toLocaleDateString('de-DE');
  // ---------------- the dimensioned plan for printing: boundary, the buildings of today, the planned ones with sizes and their
  // distance to the boundary, planned trees' grown crowns, north, a scale bar, a table (Falko: „Maßplan zum Drucken“) ----------------
  // (planer-pruefer: the drawing is gbau/gb_massblatt.js – on one sheet, to a scale, equal things of a large garden under one number)
  function massSzene() {
    const site = GPLAN.site ? GPLAN.site() : { boundary: [], buildings: [] },
      Z = p => LAGE.zurueck(p[0], p[1]), // lage: the sheet stands along the garden, the garden's „up“ is up
      bd = site.boundary,
      // garten-umbau2: the buildings of today rebuilt in this draft – outlined, with „Umbau“ under their name
      umL = (() => {
        try {
          return window.GBUMBAU && window.GBUMBAU.liste ? window.GBUMBAU.liste(ST.best.umbau) : [];
        } catch (e) {
          return [];
        }
      })(),
      umK = new Set(umL.map(e => e.key)),
      dinge = ST.items.map((it, i) => {
        const B = built(it),
          f = B.foot,
          F = B.facts,
          r = GB3D.rotOf(it),
          foot = C(it, B),
          S = GBLISTE.summe(B),
          n0 = Z([0, 0]),
          richt = (x, y) => {
            const q = Z([x, y]);
            return [q[0] - n0[0], q[1] - n0[1]];
          },
          aus = (lx, ly) => {
            const a = GB3D.toSite(r, 0, 0),
              b = GB3D.toSite(r, lx, ly);
            return richt(b[0] - a[0], b[1] - a[1]);
          };
        // the nearest point of the boundary: a dimension line from the footprint
        let best = null;
        for (const p of foot)
          for (let k = 0; k < bd.length; k++) {
            const a = bd[k],
              b = bd[(k + 1) % bd.length],
              ux = b[0] - a[0],
              uy = b[1] - a[1],
              t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy || 1))),
              q = [a[0] + ux * t, a[1] + uy * t],
              d = Math.hypot(q[0] - p[0], q[1] - p[1]);
            if (!best || d < best.d) best = { d, p, q };
          }
        // the door and the other openings: doors a thick line, windows a thin dashed one – black and white apart
        const oe = f.door ? [{ tuer: true, p: [f.door[0], f.hy + 0.02], q: [f.door[1], f.hy + 0.02] }] : [];
        for (const e of (oeff(it) || []).slice(1))
          oe.push({ tuer: !!GBOEFFREIN.ARTEN[e.art].tuer || e.art === 'dtuer', p: e.p, q: e.q });
        const kabel = it.typ === 'leitung';
        return {
          id: it.id,
          n: i + 1,
          name: F.name,
          art: GBMASS.art(it.typ, B.o, F),
          foot: foot.map(Z),
          roof: F.klein ? null : GBREGELN.corners(it, f.roof).map(Z),
          haus: !F.klein,
          flaeche: !!F.flaeche,
          linie: !!F.linie || kabel,
          frei: !!f.form || kabel,
          grund: F.grund || 0,
          lang: F.lang || 0,
          umfang: F.umfang || 0,
          hoch: F.flaeche && !F.linie ? 0 : F.first || 0,
          masse: f.form && F.flaeche ? (F.lang ? `${de(F.lang)} m lang, ${de(F.breit)} m breit` : '') : `${de(B.o.w)} × ${de(B.o.d)}${f.ver ? ' + ' + de(f.ver) + ' Veranda' : ''} m`, // prettier-ignore
          seiten: [
            { m: Z(GB3D.toSite(r, 0, -f.hy)), n: aus(0, -1), t: de(B.o.w) + ' m' },
            { m: Z(GB3D.toSite(r, -f.hx, f.ver / 2)), n: aus(-1, 0), t: de(B.o.d + f.ver) + ' m' },
          ],
          rand: best && { d: best.d, p: Z(best.p), q: Z(best.q) },
          oeff: oe.map(e => ({ tuer: e.tuer, p: Z(GB3D.toSite(r, e.p[0], e.p[1])), q: Z(GB3D.toSite(r, e.q[0], e.q[1])) })), // prettier-ignore
          front: F.klein ? '' : (F.geschlossen ? 'Tür' : 'Front') + ' nach ' + GBREGELN.dirName(GBREGELN.frontDeg(it)),
          m3: S.m3,
          alles: S.alles,
          eigen: S.eigen,
        };
      });
    // what else is there today, and where one comes in: values of the garden (grund/grund_ort.js); without them the brook of the first garden
    const ort = window.SITE || {},
      bach = () => {
        const [a, b] = STREAM.tLim,
          n = Math.max(1, Math.ceil((b - a) / 2)),
          t = i => a + ((b - a) * i) / n;
        return [{ art: 'wasser', name: 'Bach', linie: Array.from({ length: n + 1 }, (_, i) => STREAM.wpt(t(i), STREAM.cOff(t(i)))), breite: 2 * STREAM.WW }]; // prettier-ignore
      },
      heute = (ort.heute || (STREAM.WW ? bach() : []))
        .filter(e => !e.r)
        .map(e => ({
          art: e.art,
          name: e.name,
          foot: e.umriss ? e.umriss.map(Z) : e.breite ? GBFORM.band(e.linie, e.breite).P.map(Z) : null,
          linie: e.linie && e.linie.map(Z),
        }));
    let pflanzen = [];
    try {
      if (GPLAN.ready)
        pflanzen = GPLAN.entries().map(e => {
          const p = Z([e.x, e.y]);
          return { x: p[0], y: p[1], r: GPMODEL.sizeAt(e.p, 999, e.seed).w / 2, name: GPMODEL.fullName(e.p) };
        });
    } catch (e) {}
    return {
      umL,
      S: {
        grenze: bd.map(Z),
        haeuser: (site.buildings || []).map(b => ({ name: b.name, foot: b.foot.map(Z), um: umK.has(b.key) })),
        baeume: [...(site.trees || []), ...(ort.heute || []).filter(e => e.r)].map(t => (t.r ? [...Z([t.x, t.y]), t.r] : [...Z(t), t[2]])), // prettier-ignore
        heute,
        tor: ort.ankunft && ort.ankunft.tor && ort.ankunft.vor ? { p: Z(ort.ankunft.tor), q: Z(ort.ankunft.vor) } : null, // prettier-ignore
        pflanzen,
        dinge,
        nord: GBLAGE.NORD - GBLAGE.achse, // lage: where north points on the sheet
      },
    };
  }
  // the parts of the plan for a room of b × h millimetres (without: a sheet of its own): { svg, tab, legende, sorten, M, quer, … }
  // std: thing => hours of work, baeume: { n, eur } the planted trees and shrubs   both for the table
  function massTeile(o = {}) {
    const { S, umL } = massSzene(),
      P = o.b ? o : GBMASS.papier(S),
      R = GBMASS.zeichne(S, P),
      K = R.pflanzen.map(p => p.k),
      eigen = S.dinge.some(GBLISTE.eigenes),
      // garten-umbau2: a row for every building of today that is rebuilt – what changes, its measured areas, the material's cost
      umbau = SP =>
        umL
          .map(e => {
            const K = GBUMBAUREIN.kosten(e.M, e.c),
              haut = (GBUMBAUREIN.HAUT[e.M.haut] || GBUMBAUREIN.HAUT.bretter).name,
              wert = {
                'Nr.': 'U',
                Bau: `${esc(GBUMBAUREIN.NAME[e.key] || e.key)} – Umbau: ${esc(GBUMBAUREIN.was(e.key, e.c))}`,
                Maße: [e.c.farbe ? haut + ' ' + de(e.M.fassade, 0) + ' m²' : '', e.c.dach ? 'Dach ' + de(e.M.dachfl, 0) + ' m², ' + de(e.M.neig, 0) + '°' : ''].filter(Boolean).join(' · '), // prettier-ignore
              };
            return `<tr class="um">${SP.map(n => `<td${/^Kosten/.test(n) ? ' class="z"' : ''}>${/^Kosten/.test(n) ? `${GBLISTE.geld(K.summe)}${eigen || !S.dinge.length ? ` / ${GBLISTE.geld(K.summe)}` : ''}` : wert[n] || '–'}</td>`).join('')}</tr>`;
          })
          .join(''),
      warn = U.warns.filter(w => w.lvl === 'warn');
    return {
      ...R,
      quer: P.quer,
      umbau: umL.length,
      tab: GBMASS.tabelle(R.gruppen, {
        eigen: eigen || (umL.length > 0 && !S.dinge.length),
        mehr: umbau,
        std: o.std,
        baeume: o.baeume && K.length ? { ...o.baeume, k: K.length > 1 ? `${K[0]}–${K[K.length - 1]}` : K[0] } : null,
      }),
      // (each remark for itself: so each of them has its English)
      legende: [GBMASS.legende(R), [LAGE.an ? 'Am Garten ausgerichtet, Norden beim Pfeil' : 'Norden oben', 'Zahlen am Rand: Seitenlängen in Metern', R.svg.includes('class="mass"') ? 'rot gestrichelt: kleinster Abstand zur Grundstücksgrenze' : '', umL.length ? 'braun umrandet: Umbau am Bestand (Zeile U)' : ''].filter(Boolean).map(t => `<span>${t}</span>`).join(' · ')].filter(Boolean).join('<br>'), // prettier-ignore
      sorten: GBMASS.pflanzen(R),
      massstab: `Maßstab 1 : ${R.M}, gedruckt auf A4 ohne Anpassen (100 %)`,
      warnung: warn.length ? `<p style="color:#b3261e"><b>Offene Warnungen des Beraters:</b> ${warn.map(w => esc(w.text)).join(' · ')}</p>` : '', // prettier-ignore
      css: GBMASS.CSS,
    };
  }
  function massplan() {
    const T = massTeile();
    return GBBLATT.seite({
      titel: 'Maßplan – Garten &amp; Bau',
      kopf: 'Maßplan',
      unter: `${GBBLATT.garten()} · Entwurf ${ST.entw.cur}`,
      rechts: `Stand ${today()}<br>${T.massstab}`,
      quer: T.quer,
      css: T.css + '\nsvg{display:block;margin:3mm auto 0;border:.3mm solid #bbb;background:#fff}.gp-lg{margin:2mm 0 0;font-size:9pt;color:#444}@media screen{svg{width:100%;height:auto}}@media print{svg{max-width:100%}}', // prettier-ignore
      inhalt: `${T.svg}<p class="gp-lg">${T.legende}</p>${T.sorten}${T.gruppen.length || T.umbau ? (T.gruppen.length > 6 && T.h > 120 ? `<div class="gp-neu">${T.tab}</div>` : `<div class="gb-ganz">${T.tab}</div>`) : ''}${T.warnung}${GBBLATT.recht()}`,
    });
  }
  // the timber and material list as a page to print: everything together by the shop, then thing by thing
  function listSeite() {
    const Bs = ST.items.map(built),
      eins = Bs.length > 1 ? GBEINKAUF.tabelle(GBEINKAUF.zusammen(Bs)) : '',
      viele = Bs.length > GBMASS.VIELE;
    return GBBLATT.seite({
      titel: 'Holz- und Materialliste',
      unter: `${GBBLATT.garten()} · Entwurf ${ST.entw.cur}`,
      rechts: `Stand ${today()}`,
      inhalt: `${eins ? `<h2>Einkaufen, nach Händler</h2>${eins}` : ''}<h2>${viele ? 'Einzeln, nach den Nummern im Maßplan' : 'Einzeln, Stück für Stück'}</h2>${GBBLATT.zeilen(listText({ ohneSumme: true, nummern: viele, ohneKopf: true }), 'gb-spalten')}`, // prettier-ignore
    });
  }
  // o: { ohneSumme: without what to order altogether, ohneKopf: without its heading, nummern: name the numbers of the plan }
  const listText = (o = {}) => {
    const Bs = ST.items.map(built),
      // planer-pruefer: many things alike have one number in the plan and one entry here
      NR = new Map(Bs.length > GBMASS.VIELE ? GBMASS.gruppen(massSzene().S.dinge).gruppen.flatMap(g => g.dinge.map(d => [d.id, g.nr])) : ST.items.map((it, i) => [it.id, i + 1])), // prettier-ignore
      t = GBLISTE.text(
        Bs.map((B, i) => ({ B, nr: NR.get(ST.items[i].id) })),
        { datum: today(), zusammen: Bs.length > 1 && !o.ohneSumme ? GBEINKAUF.text(GBEINKAUF.zusammen(Bs)) : '', bett: GBEINKAUF.bett, nummern: o.nummern, ohneKopf: o.ohneKopf } // prettier-ignore
      );
    // garten-umbau2: the material of the buildings of today rebuilt in this draft (gbau/gb_umbau.js: paint by litres, the roofing
    // with what it needs, the old covering as a note) – before the list's closing note on prices
    let u = '';
    try {
      const L = window.GBUMBAU && window.GBUMBAU.liste ? window.GBUMBAU.liste(ST.best.umbau) : [];
      u = L.length ? GBUMBAUREIN.text(L) : '';
      if (u && ST.items.length) {
        const bau = ST.items.reduce((n, it) => n + GBLISTE.summe(built(it)).alles, 0),
          um = L.reduce((n, e) => n + GBUMBAUREIN.kosten(e.M, e.c).summe, 0);
        u += `Geplantes und Umbau zusammen: etwa ${bau + um} € gekauft.\n`;
      }
      // echt-bauen umbau
      const oe = GBHUELLE.listeText(ST.best.oeff);
      if (oe) u += (u ? '\n' : '') + oe + '\n';
    } catch (e) {} // garten-umbau2
    const i = t.lastIndexOf('\nPreise:');
    return !u ? t : i < 0 ? t + '\n\n' + u : t.slice(0, i + 1) + u + '\n' + t.slice(i + 1); // garten-umbau2
  };
  function msg(t) {
    const m = q$('.gb-msg');
    if (!m) return;
    m.hidden = false;
    m.textContent = t;
  }
  function onClick(e) {
    const t = e.target.closest('button');
    if (t && U.kat === 'pavillon' && t.dataset.pav && GBPAV.click(t, U.el, render)) return;
    if (!t) {
      const li = e.target.closest('li[data-pick]');
      if (li && +li.dataset.pick) select(+li.dataset.pick);
      return;
    }
    const it = sel(),
      d = t.dataset;
    if (d.schau) {
      if (it) window.GGSCHAU.klick(d.schau, it.id);
    } else if (d.tab) {
      U.tab = d.tab;
      render();
    } else if (d.entw) {
      if (draft(d.entw))
        toast(`Entwurf ${d.entw}: ${ST.items.length ? ST.items.length + ' Bauten' : 'noch leer'}.`, 2200);
    } else if (d.entwcopy) {
      if (draftCopy(d.entwcopy))
        toast(
          `Entwurf ${ST.entw.cur} nach ${d.entwcopy} kopiert – oben auf ${d.entwcopy} wechseln und dort ändern.`,
          3600
        );
    } else if (d.gb === 'clear') {
      snap();
      ST.items = [];
      U.sel = 0;
      changed();
    } else if (d.gb === 'massplan') {
      const w = window.open('', '_blank');
      if (!w) return msg('Das Druckfenster wurde blockiert.');
      w.document.write(massplan());
      w.document.close();
    } else if (d.grp) {
      U.grp = d.grp;
      render();
      const bd = q$('.gb-body');
      if (bd) bd.scrollTop = 0;
    } else if (d.arm) arm(U.arm === d.arm ? null : d.arm);
    else if (d.view) view(d.view);
    else if (d.set && it) setOpt(it.id, d.set, d.set === 'veranda' ? +d.v : d.v);
    else if (d.gr && it) {
      const [w, dd, hh] = d.gr.split(',').map(Number),
        vor = schnapp(),
        w0 = merke(it);
      it.o.w = w;
      if (hh) it.o.h = hh;
      setOptQuiet(it, 'd', dd);
      it.o = GBBUDGET.bleibt(it.typ, it.o, ['w', 'd', 'h']); // natur-budget
      if (anders(it, w0)) {
        // v25-haerte
        snap(vor);
        changed();
      }
    } else if (d.rot && it) setOpt(it.id, 'az', it.az + +d.rot);
    else if (d.mal && it) setze(it.id, {}, { f: +d.mal });
    else if (d.gleich) ((EIGEN.gleich = !EIGEN.gleich), render());
    else if (d.tog && it) {
      if (d.tog === 'regen') setOpt(it.id, 'regen', !built(it).o.regen);
      else setOpt(it.id, 'innen', built(it).o.innen === 'leer' ? GBKAT.typ(it.typ).def.innen : 'leer');
    } else if (d.gb === 'del' && it) remove(it.id);
    else if (d.gb === 'dup' && it) duplicate(it.id);
    else if (d.gb === 'raeumen' && it) {
      const R = window.GBPLATZ && window.GBPLATZ.raeumen(it.id); // echt-bauen
      toast(R ? R.text : 'Hier steht nichts mehr im Weg.', 3600);
    } else if (d.gb === 'desel') select(0);
    else if (d.gb === 'zoom' && it) zoomTo(it);
    else if (d.gb === 'fold') {
      const f = U.el.classList.toggle('folded');
      t.setAttribute('aria-expanded', f ? 'false' : 'true');
      t.textContent = f ? '▴' : '▾';
    } else if (d.gb === 'here') placeHere();
    else if (d.gb === 'copy') {
      const txt = listText();
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
        () => msg('Liste kopiert.'),
        () => msg('Kopieren ging nicht – bitte herunterladen.')
      );
    } else if (d.gb === 'download') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([listText()], { type: 'text/plain;charset=utf-8' }));
      a.download = 'garten-bau-holzliste.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      msg('Liste gespeichert.');
    } else if (d.gb === 'print') {
      const w = window.open('', '_blank');
      if (!w) return msg('Das Druckfenster wurde blockiert.');
      w.document.write(
        '<title>Holz- und Materialliste</title><pre style="font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap">' +
          esc(listText()) +
          '</pre>'
      );
      w.document.close();
      w.print();
    }
  }
  function setOptQuiet(it, k, v) {
    it.o[k] = v;
    it.o = GBKAT.knapp(it.typ, GBKAT.opts(it.typ, it.o));
  }
  function onChange(e) {
    const t = e.target,
      it = sel();
    if (!it || !t.dataset || !t.dataset.num) return;
    const v = parseFloat(String(t.value).replace(',', '.'));
    if (Number.isFinite(v)) setOpt(it.id, t.dataset.num, v);
  }
  // on site: the chosen type a few steps in front of the walker, its front towards them
  function placeHere() {
    if (!U.arm) return 0;
    const V0 = vorOf(U.arm);
    if (V0) {
      // a group: its middle eight metres ahead, its front towards the walker
      const b = (P.yaw * Math.PI) / 180;
      arm(null);
      return addGroup(V0.id, P.x + Math.sin(b) * 8, P.y + Math.cos(b) * 8, (((P.yaw + 270) % 360) + 360) % 360)[0] || 0;
    }
    const a = (P.yaw * Math.PI) / 180,
      T = GBKAT.typ(U.arm),
      d = T.def.d / 2 + (T.def.veranda || 0) + 3,
      typ = U.arm;
    arm(null);
    return add(typ, P.x + Math.sin(a) * d, P.y + Math.cos(a) * d, {
      az: (((P.yaw + 180 + 90) % 360) + 360) % 360,
      stufe: true,
    });
  }
  // v25-haerte: planned on in another window of the page – this one shows the same plan (core/save.js folge)
  SAVE.folge(KS, () => {
    if (!SAVE.get(KS)) return;
    if (U.arm) arm(null);
    PR = null; // v43-vor (the window hears of it: gbau:gelesen)
    liest = true;
    try {
      ST.entw = { cur: 'A', rest: {}, namen: {} };
      load();
      Object.assign(U, { sel: 0, focus: null, drag: null, undo: [], redo: [] });
      U.built.clear();
      U.oeff.clear();
      changed();
    } finally {
      liest = false;
    }
    KERN.emit('gbau:entwurf', { k: ST.entw.cur });
    KERN.emit('gbau:gelesen', { k: ST.entw.cur });
    if (U.on) toast('Im anderen Fenster weitergeplant – hier steht jetzt derselbe Stand.', 3600);
  });
  // ---------------- start and end of the mode ----------------
  // v25-haerte: once, when the opening flight is over: something in the drafts waits for the newer version
  function fremdSage() {
    const n = U.fremdN;
    U.fremdN = 0;
    if (!n) return;
    let t = 0;
    const iv = setInterval(() => {
      if (U.on && document.body.dataset.ggFlug && ++t < 60) return;
      clearInterval(iv);
      if (U.on)
        toast(
          n === 1
            ? 'Ein Ding in deinen Entwürfen gibt es nur in der neueren Fassung. Es bleibt gespeichert und steht dort wieder da.'
            : `${n} Dinge in deinen Entwürfen gibt es nur in der neueren Fassung. Sie bleiben gespeichert und stehen dort wieder da.`,
          7000
        );
    }, 500);
  }
  // v: the view it begins in (the workplace gg/gg_rahmen.js takes the Vogelblick over at once, the old windows begin with the plan)
  function enter(v = 'plan') {
    makePanel();
    if (U.on) return;
    besuchEnde(); // a visit to the pavilion ends here: planning starts from what stands
    U.on = true;
    U.bar.hidden = false;
    document.body.dataset.gbmodus = '1';
    // v25-menue: never with the pavilion, whatever tab was open the last time (Falko, 23.12.2026: it is only an idea to be added)
    setKat(U.kat === 'pavillon' ? 'bauten' : U.kat);
    view(v);
    recheck();
    render();
    const b = $('gbaubtn');
    if (b) b.setAttribute('aria-pressed', 'true');
    KERN.emit('gbau:modus', { on: true });
    fremdSage(); // v25-haerte
  }
  function exit() {
    if (!U.on) return;
    U.on = false;
    arm(null);
    U.drag = null;
    U.bar.hidden = true;
    U.el.hidden = true;
    document.body.dataset.gbmodus = '';
    document.body.dataset.gbkat = '';
    document.body.dataset.gbview = '';
    if (GPLAN.ui.open) GPLAN.close();
    if (U.tgt0) {
      P.tgt = U.tgt0.tgt;
      U.tgt0 = null;
    }
    if (P.mode !== 'walk') go('garten');
    const b = $('gbaubtn');
    if (b) b.setAttribute('aria-pressed', 'false');
    redraw();
    KERN.emit('gbau:modus', { on: false });
  }
  KERN.scenario('gartenbau', { label: 'Garten planen', order: 13, run: () => enter() });
  whenLoaded(() => {
    const b = $('gbaubtn');
    if (b)
      b.addEventListener('click', () => {
        if (window.HUD && HUD.setMenu) HUD.setMenu(false);
        U.on ? exit() : enter();
      });
    load();
    GBBEST.setze(ST.best);
    if (ST.items.length) {
      anbauten(); // echt-bauen passung: a plan from before takes the place and the form that fit now
      GBSTOSS.setze(ST.items, built); // natur-linien
      GB3D.sync(ST.items);
      recheck();
    }
  });
  window.addEventListener(
    'keydown',
    e => {
      if (!U.on || e.repeat) return;
      if (document.body.dataset.gg) return; // Garten gestalten has the mode's keys (gg/gg_rahmen.js: one undo for everything)
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const it = sel();
      if (e.key === 'Escape' && U.arm) {
        arm(null);
        e.stopPropagation();
      } else if (U.kat !== 'bauten') return;
      else if ((e.key === 'Delete' || e.key === 'Backspace') && it && P.mode === 'top') {
        e.preventDefault();
        e.stopImmediatePropagation();
        remove(it.id);
      } else if ((e.key === 'r' || e.key === 'R') && it && P.mode !== 'walk')
        setOpt(it.id, 'az', it.az + (e.shiftKey ? -15 : 15));
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z') && P.mode === 'top') {
        e.preventDefault();
        e.stopImmediatePropagation();
        undo();
      }
    },
    true
  );
  // the ghost of the chosen type follows the pointer over the plan
  stage.addEventListener('pointermove', e => {
    if (!U.arm || !active() || !SITEPLAN.ground) return;
    const gp = SITEPLAN.ground(e);
    if (!gp) return;
    U.hover = ort1(gp[0], gp[1]);
    SITEPLAN.drawOverlay();
  });
  // the view changed from outside (menu, Esc): the bar follows; back in the plan the plants' planner opens again
  // the pavilion's tab follows a phase or variant set elsewhere (the slider at the bottom left, the menu)
  let lastPh = '';
  KERN.tick(() => {
    if (!U.on || U.kat !== 'pavillon' || !U.el || U.el.dataset.away) return;
    const ph = window.PHASE + '|' + (document.body.dataset.variant || '');
    if (ph === lastPh) return;
    const first = !lastPh;
    lastPh = ph;
    if (!first)
      render(
        !!(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.pav === 'ph')
      );
  }, 'gbau/gb_modus:pav');
  let lastMode = P.mode;
  KERN.tick(() => {
    // the view follows the camera's mode – also when the mode did not change while the view was set otherwise (the opening flight of
    // „Garten gestalten“ ends in the Vogelblick the camera already had: found by feat/garten-innen, 9.12.)
    const v = P.mode === 'top' ? 'plan' : P.mode === 'orbit' ? '3d' : 'walk';
    if (!U.on || (P.mode === lastMode && v === U.view)) {
      lastMode = P.mode;
      return;
    }
    lastMode = P.mode;
    if (v !== U.view) {
      U.view = v;
      document.body.dataset.gbview = v;
      if (v !== 'plan' && U.kat === 'pflanzen') U.kat = 'bauten';
      document.body.dataset.gbkat = U.kat;
      renderBar();
      render();
      KERN.emit('gbau:ansicht', { v });
    }
  }, 'gbau/gb_modus');
  return {
    enter,
    exit,
    add,
    remove,
    clear,
    setOpt,
    versetze, // natur-strom
    setze,
    EIGEN, // F20: what knows how a thing out of a picture grows
    eigenMass,
    lim,
    select,
    duplicate,
    ersetze, // natur-ideen
    tausche, // v26-menue
    undo,
    alsEins, // v25-haerte
    dazu, // v25-werkstatt
    arm,
    view,
    setKat,
    placeHere,
    listText,
    massplan,
    massTeile, // planer-pruefer
    listSeite, // planer-pruefer
    addGroup,
    mehrere, // natur-versorgung
    draft,
    draftCopy,
    built,
    recheck,
    redo,
    selParts,
    pic: T => pic(T),
    picVor: V => picVor(V),
    warnLi: w => warnLi(w),
    draftSum,
    draftNew,
    probe, // v43-vor
    draftName,
    draftUsed,
    draftClear,
    draftRaus,
    draftRein,
    bestand,
    baum,
    ALLE,
    zoomTo,
    // echt-bauen assistent: a wall was measured – everything built on to a house fits itself anew
    anpassen: () => changed(),
    onClick: e => onClick(e),
    onChange: e => onChange(e),
    // garten-tempo (V20u): the planned thing at a point of the ground (what a tap in the plan would take) or null
    treffer: gp => hit(gp),
    ueber, // planer: the thing under the pointer in the calm plan (gg/gg_masse.js)
    // garten-anbau (V20x): where a lean-to of this type would stand when set at (x, y) – at the wall within reach, or null
    anbauOrt: (typ, o, x, y, id = 0) => GBANBAU.ort({ typ, o: o || {}, id }, x, y, ST.items, built),
    uferOrt, // natur-bach
    get on() {
      return U.on;
    },
    get state() {
      return ST;
    },
    // v43-vor: the draft a proposal stands in for just now ({ items, best … }), or null
    get geprobt() {
      return PR;
    },
    get ui() {
      return U;
    },
    get warnings() {
      return U.warns;
    },
  };
})();
window.GBAU = GBAU;
Object.assign(window, { GBKAT, GBBAU, GBREGELN, GBLISTE }); // for tests and the console
