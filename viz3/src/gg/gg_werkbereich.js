// ===================== V44, V52: the area „Werkstatt“ – one hall, what stands in it, how one works in it, what it takes (GGWB) =====================
// Falko, 25.12.2026, 13:06: „… sozusagen extra Bereich …, wo ich meine Werkstatt Stück für Stück aufbauen kann und optimieren kann“ – and 27.12.2026, 11:00: „… ich möchte die Werkstatt von oben
// sehen, und zwar mit offenem Dach … Und wenn ich auf Einrichten klicke, und dort möchte ich mit Häkchen bestimmen, welche Maschinen … in der Werkstatt stehen und welche nicht … was das jeweils
// auch kostet und was es an Zeit spart … Jetzt habe ich gerade unendlich viele Menüs irgendwie“. One window, four pages: Halle · Einrichten · Zusehen · Kaufen, bauen; under all of them the same
// line of numbers; over the picture one bar that says from where one looks and what is taken off.
//   the halls, where all of it stands, how the wood goes: fert/fert_werkstatt.js (pure)      what a tick means: fert/fert_baukasten.js      is there room: fert/fert_aufstellen.js
//   the page of ticks and the page of one machine: gg/gg_werk_einrichten.js      the real workshop from above, gripped and moved: gg/gg_werk_oben.js      watching, buying: gg/gg_werk_kaufen.js
// A workshop is shown in one's own garden, lent (GBAU.probe): nothing is kept until „Das ist unsere Werkstatt“. What stands in its way is moved a little or named. Once it is taken over it is made of
// ordinary things of the planner, and the films play at them. Several states can be kept under a name.
//   GGWB.W: FWERKST   .oeffne(page?, brick?)   .zu()   .zeige(id, stage) → a promise   .schritt(page)   .haken(brick)   .nimm() → take it over   .zurueck() → the workshop of before   .merke(name)
//       .rueck() one's last tick or move taken back   .sicht(id) from where   .film(how)   .S
// Nothing runs while it is closed.
import { $, BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { BUILD } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { BAUMLICHT } from '../garden/baum_licht.js';
import { ABEND } from '../time/abend.js';
import { GARAGE } from '../garden/garage.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBBUDGET } from '../gbau/gb_budget.js';
import { GBRAHMEN } from '../gbau/gb_rahmen.js';
import { GBINNEN } from '../gbau/gb_innen.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBVOR } from '../gbau/gb_vor.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FBK } from '../fert/fert_baukasten.js';
import { FSTELL } from '../fert/fert_aufstellen.js';
import { FHALLE } from '../fert/fert_halle.js';
import { FLICHT } from '../fert/fert_licht.js';
import { FPLATZ } from '../fert/fert_platz.js';
import { FVAR } from '../fert/fert_varianten.js';
import { FBLOCK } from '../fert/fert_block.js';
import { FVORSCHLAG } from '../fert/fert_vorschlag.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { FWBILD } from '../fert/fert_werkstatt_bild.js';
import { FWBAU } from '../fert/fert_werkstatt_bau.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGWERK } from './gg_werkstatt.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGSLICHT } from './gg_schau_licht.js'; // V53
import { GGAR } from './gg_ansicht_rein.js';
import { GGBLATT } from './gg_blatt.js';
import { GGVOR } from './gg_vor.js';
import { GGWOBEN } from './gg_werk_oben.js';
import { GGWEIN } from './gg_werk_einrichten.js';
import { GGWKAUF } from './gg_werk_kaufen.js';
export const GGWB = (() => {
  const { max, round, hypot, floor } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    rund = v => (v < 1000 ? 10 : 100) * round(v / (v < 1000 ? 10 : 100)),
    eur = v => rund(v).toLocaleString('de-DE') + '\u00a0€',
    cent = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€',
    spanne = ([a, b]) => (b < 5 ? 'nichts' : a > b * 0.93 ? `rund ${eur(b)}` : `${eur(a)} bis ${eur(b)}`),
    luft = () => new Promise(r => setTimeout(r, 0)),
    rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const SEITEN = [
      ['halle', 'Halle', 'Fünf fertige Werkstätten zur Wahl'],
      ['einrichten', 'Einrichten', 'Maschinen und Kniffe anhaken, von oben umstellen'],
      ['zusehen', 'Zusehen', 'Wie hier ein Brett entsteht'],
      ['kaufen', 'Kaufen, bauen', 'Was noch fehlt, was es kostet, wie man es aufbaut'],
    ],
    // (as they were called until V51)
    FRUEHER = { waehlen: 'halle', plan: 'einrichten', arbeiten: 'zusehen', bauen: 'kaufen' };
  // merk: { ziel: boards a year, leute, brett: 'klein' | 'mittel' | 'gross' the size it is reckoned with, steht: { draft's letter: { id, st, ids, best, vor, sig, an … } }, eigene: [{ name, id, st, … }] }
  // V52: an: one's own ticks in the order they were set, lieber: { step: way }, var: { brick: { group: make } }, hand: { hall: { place: [x, y, w] } }, dach: { hall: [annexes] }, balken, namen
  const KS = SAVE.key('pav-gg-werkstatt-v1', {
    owner: 'gg-werkbereich',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && v.v === 1 && !!v.steht && Array.isArray(v.eigene)),
  });
  const M0 = SAVE.get(KS),
    M = Object.assign({ v: 1, ziel: 1000, leute: 2, brett: 'mittel', steht: {}, eigene: [] }, M0 || { wo: 2 });
  const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  Object.assign(M, { an: Array.isArray(M.an) ? FBK.sauber(M.an) : null, lieber: obj(M.lieber), var: FVAR.sauber(M.var), hand: obj(M.hand), dach: obj(M.dach), balken: !!M.balken, namen: M.namen !== false }); // prettier-ignore
  const merke = () => SAVE.set(KS, M);
  // (v51: from the time when today's workshop stood 12 m too far towards the gate – gbau/gb_rahmen.js; wo: 2 says that it is done)
  if (!M.wo) {
    M.wo = 2;
    M.eigene = M.eigene.map(o => Object.assign({}, o, { best: GBRAHMEN.werkstatt(o.best || {}, LAGE) }));
    for (const e of Object.values(M.steht)) if (e && e.vor) e.vor = GBRAHMEN.werkstatt(e.vor, LAGE);
    merke();
  }
  const S = {
    an: false,
    schritt: 'halle',
    seite: 'liste', // of the first page: the list, or the page of one
    id: '',
    st: 'heute',
    E: null, // what is shown: { id, st, W0, W, items, best, weg, um, plan, F, V, moebel, eur, an: ticks, nutzt, J, heute, P: FSTELL.stelle, Q: FSTELL.aufgabe, daecher }
    baut: false,
    laeuft: 0,
    etappe: -1, // of the building: how far it stands (−1: finished)
    spielt: false,
    ort: '', // the place chosen in the drawing
    ebene: 'weg', // what the drawing shows: 'weg' | 'lager' | 'strom'
    zeichnung: false, // the drawing instead of the ticks
    karte: '', // the page of one machine or knack
    film: false,
    blick: 'hof', // from where one looks
    vonOben: false, // … in the film
    auf: false, // roof and walls off
    vor: [], // what one can take back
    falt: { einkauf: true }, // the folds of the last page
    el: null,
    leiste: null,
  };
  // ---------------------------------------------------------------- one's own garden as the ground ----------------------------------------------------------------
  const eigen = () => GBAU.geprobt || GBAU.state,
    buchstabe = () => GBAU.state.entw.cur;
  // what was taken over in this draft and still stands there
  function steht() {
    const e = M.steht[buchstabe()];
    if (!e) return null;
    const ids = new Set((eigen().items || []).map(it => it.id));
    return (e.ids || []).some(i => ids.has(i)) ? e : null;
  }
  const pflanzen = () => (GBAU.geprobt ? S.pfl || [] : GPLAN.plannedGet());
  const stufeWege = st => (FABLAUF.stufeVon(st) || FABLAUF.STUFEN[0]).wege;
  // what they have bought since („Haben wir“ in the plan of purchases); the ticks of a ready stage with it, or one's own
  const hat = () => (K.Z.hat || []).map(e => e.id).filter(id => FBK.finde(id)),
    ticks = st => (st === 'eigen' ? FBK.sauber(M.an) : FBK.stufe(st, hat())),
    wahl = () => ({ lieber: M.lieber, var: M.var });
  // what a board takes depends on its size: reckoned with one of the three of the shop, everything else as in „Fertigung“
  const brett = () => FBLOCK.GROESSEN.find(g => g.id === M.brett) || FBLOCK.GROESSEN[1];
  const aufgabe = wege => (({ l, b, h }) => Object.assign(K.E(wege), { mehr: null, klein: null, zusehen: false, B: Object.assign({}, K.Z.B, { l, b, h }) }))(brett()); // prettier-ignore
  const aufgabeVon = (st, an) =>
    st === 'eigen' ? FBK.aufgabe(aufgabe(stufeWege('heute')), an, wahl()) : aufgabe(stufeWege(st));
  // … and the workshop is furnished for all they make: smoked, with a groove, engraved where the laser is ticked
  const alles = (B, an) =>
    Object.assign({}, B, { holz: 'raeucher', gravur: an.includes('laser') ? 'Ratscher' : '', rille: true, unten: 'schweizer' }); // prettier-ignore
  // ---------------------------------------------------------------- a workshop, worked out for this garden ----------------------------------------------------------------
  const eck = (r, f = LAGE.nach) => [[r[0], r[2]], [r[1], r[2]], [r[1], r[3]], [r[0], r[3]]].map(p => f(p[0], p[1])); // prettier-ignore
  const mitte = Q => Q.reduce((s, p) => [s[0] + p[0] / Q.length, s[1] + p[1] / Q.length], [0, 0]);
  // two outlines that meet: a corner of one in the other, or edges that cross
  const kreuzt = (a, b, c, d) => {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  };
  const trifft = (A, B) =>
    A.some(p => GBREGELN.inP(p, B)) ||
    B.some(p => GBREGELN.inP(p, A)) ||
    A.some((p, i) => B.some((q, j) => kreuzt(p, A[(i + 1) % A.length], q, B[(j + 1) % B.length])));
  // a loose thing of the library where the drawing says, its front to w
  function ding(d, x, y, w, z = 0) {
    const D = GBINNEN.ding(d);
    if (!D) return null;
    const m = D.mass,
      [wx, wy] = LAGE.nach(x, y);
    return { typ: 'ding', x: wx, y: wy, az: LAGE.az(w + 90), o: { w: max(0.3, m[0]), d: max(0.3, m[2]), h: max(0.2, m[1]), moebel: [Object.assign({ d, x: 0, y: 0, az: 90 }, z ? { z } : {})] } }; // prettier-ignore
  }
  // where a thing of today shall stand, as the change of a draft. neu: the lean-to's own change then – its things stand in its frame, so today's places are read out of the frame it has just now
  // (another workshop may be shown) and laid into that one
  function heute(key, p, neu) {
    if (!p) return { dx: 0, dy: 0, da: 0, weg: true };
    const r = (GBBEST.rechtecke(key, null) || [])[0],
      B = BUILD.werkstatt,
      g = GBBEST.basis('werkstatt') || { dx: 0, dy: 0, da: 0 };
    if (!r) return null;
    const dreh = (x, y, a) => {
        const w = (a * Math.PI) / 180;
        return [x * Math.cos(w) - y * Math.sin(w), x * Math.sin(w) + y * Math.cos(w)];
      },
      q = dreh(r.c[0] - B.pivot[0] - B.dx, r.c[1] - B.pivot[1] - B.dy, g.da + neu.da - B.da),
      c = [B.pivot[0] + g.dx + neu.dx + q[0], B.pivot[1] + g.dy + neu.dy + q[1]],
      az = r.az + B.da - g.da - neu.da,
      [x, y] = LAGE.nach(p[0], p[1]),
      d = az - LAGE.az(p[2] + 90); // (a change turns counter-clockwise)
    return { dx: x - c[0], dy: y - c[1], da: ((((d + 180) % 360) + 360) % 360) - 180, weg: false };
  }
  // what of the garden stands where the workshop comes: small things step aside to the nearest free spot, the rest is named and taken out
  function platzMachen(items, Z) {
    const bleibt = [],
      um = [],
      weg = [],
      SITE = GPLAN.site(),
      form = it => {
        const u = GBVOR.umriss(it);
        return u ? { P: u.P, fl: u.fl, name: u.name } : null;
      },
      L = items.map(it => ({ it, u: form(it) })),
      frei = (Q, ich) =>
        !Z.some(z => trifft(Q, z)) &&
        Q.every(p => GBREGELN.inP(p, SITE.boundary)) &&
        !(SITE.buildings || []).some(b => b.foot && b.key !== 'werkstatt' && b.key !== 'garage' && trifft(Q, b.foot)) &&
        !(SITE.trees || []).some(t => GBREGELN.inP([t[0], t[1]], Q)) &&
        !L.some(q => q !== ich && q.u && !q.u.fl && trifft(Q, q.u.P));
    for (const q of L) {
      if (!q.u || !Z.some(z => trifft(q.u.P, z))) {
        bleibt.push(q.it);
        continue;
      }
      const m = mitte(q.u.P);
      // (a meadow or a bed that only reaches in stays: under a floor nothing grows)
      if (q.u.fl) {
        if (Z.some(z => GBREGELN.inP(m, z))) weg.push(q.u.name);
        else bleibt.push(q.it);
        continue;
      }
      let ort = null;
      for (let r = 1; r <= 14 && !ort; r += 0.8)
        for (let a = 0; a < 16 && !ort; a++) {
          const dx = Math.sin((a * Math.PI) / 8) * r,
            dy = Math.cos((a * Math.PI) / 8) * r;
          if (
            frei(
              q.u.P.map(p => [p[0] + dx, p[1] + dy]),
              q
            )
          )
            ort = [dx, dy];
        }
      if (!ort) {
        weg.push(q.u.name);
        continue;
      }
      const it = Object.assign({}, q.it, { x: q.it.x + ort[0], y: q.it.y + ort[1] });
      q.u.P = q.u.P.map(p => [p[0] + ort[0], p[1] + ort[1]]);
      bleibt.push(it);
      um.push({ id: q.it.id, name: q.u.name, m: hypot(ort[0], ort[1]), x: it.x, y: it.y, von: [q.it.x, q.it.y] });
    }
    return { bleibt, um, weg };
  }
  // the machines, places and walls of W at the stage st as things of the planner, and its changes to what stands today
  function stelle(W, st, F, wege, dazu = []) {
    const Q = FWERKST.sachen(W, st, F, wege),
      items = [...Q.dinge, ...dazu].map(d => {
        const [x, y] = LAGE.nach(d.x, d.y),
          it = { typ: d.typ, x, y, az: LAGE.az(d.w + 90), o: Object.assign({}, d.o), was: d.was, ort: d.ort };
        if (GBBUDGET.geht(d.typ) && !it.o.stufe) it.o = GBBUDGET.solide(d.typ, it.o);
        return it;
      }),
      moebel = FWERKST.moebel(W, st, F);
    for (const m of moebel) {
      const it = ding(m.d, m.x, m.y, m.w, m.z);
      if (it) items.push(Object.assign(it, { was: 'Einrichtung', wand: true }));
    }
    // V53: a lamp over every place somebody works at, one outside over the gate (fert/fert_licht.js)
    const licht = FLICHT.leisten(W, FWERKST.lageVon(W, st), F, FWERKST.szenen, FWERKST.torFeld);
    for (const q of licht) {
      const it = ding(q.art === 'aussen' ? 'wandleuchte' : 'ledleiste', q.x, q.y, q.w, q.z);
      if (it) items.push(Object.assign(it, { was: 'Licht', wand: true }));
    }
    const best = {};
    const o = LAGE.nach(0, 0),
      m = W.alt ? LAGE.nach(W.alt[0], W.alt[1]) : o;
    best.werkstatt = { dx: m[0] - o[0], dy: m[1] - o[1], da: 0, weg: !W.alt };
    for (const [k, p] of Object.entries(Q.heute)) best[k] = heute(k, p, best.werkstatt);
    best.garage = Object.assign(GBBEST.garVon(-Q.garage[2], LAGE.nach(Q.garage[0], Q.garage[1])), { weg: false, frei: true, neben: Q.neben }, FWERKST.durch(W) && { dock: true }); // prettier-ignore
    for (const k of Object.keys(best)) if (!best[k]) delete best[k];
    return { items, best, moebel, licht };
  }
  // V52: a machine that is ticked and that no board of this story needs stands there all the same, and so does the dust extractor
  function ruhende(L, ruht, an) {
    const D = [];
    for (const id of ruht) {
      const p = L[id];
      if (!p || FWERKST.HEUTE[id]) continue;
      const [sz, weg] = Object.keys(FHALLE.ORT[id].szenen)[0].split(':');
      for (const e of FPLATZ.dinge({ ort: id, szene: sz, weg }).filter(q => !q.nur)) {
        const q = FPLATZ.da({ x: p[0], y: p[1], az: p[2] }, e);
        D.push({ typ: e.typ, x: q.x, y: q.y, w: q.az, o: Object.assign({}, e.o), was: FSTELL.name(id), ort: id });
      }
    }
    if (an.includes('staub') && L.staub) D.push({ typ: 'ws-absaugung', x: L.staub[0], y: L.staub[1], w: L.staub[2], o: { groesse: '1' }, was: 'Absaugung', ort: 'staub' }); // prettier-ignore
    return D;
  }
  // one's own garden without the workshop that has been taken over: its things, and what stands today as it stood before. What „Einrichten“ of the sheet „Fertigung“ has set up goes as well:
  // the ready-made one takes its place
  function ohne() {
    const G = eigen(),
      e = steht(),
      // (gg/gg_fertigung_platz.js keeps them as [key, type])
      V = ((K.Z.steht && K.Z.steht.keys) || []).filter(k => Array.isArray(k) && /^g:/.test(k[0])),
      gesetzt = V.map(k => (G.items || []).find(it => 'g:' + it.id === k[0] && it.typ === k[1])).filter(Boolean),
      ids = new Set([...(e ? e.ids : []), ...(gesetzt.length > 2 ? gesetzt.map(it => it.id) : [])]),
      best = Object.assign({}, G.best);
    for (const k of (e && e.best) || [])
      if (e.vor && e.vor[k]) best[k] = e.vor[k];
      else delete best[k];
    // (what had stepped aside for it stands where it stood, unless one has moved it since)
    const items = (G.items || [])
      .filter(it => !ids.has(it.id))
      .map(it => {
        const u = ((e && e.um) || []).find(q => q.id === it.id && hypot(q.x - it.x, q.y - it.y) < 0.05);
        return u ? Object.assign({}, it, { x: u.von[0], y: u.von[1] }) : it;
      });
    return { items, best, ids };
  }
  // (the same ticks at the same places are not looked for twice)
  const plaetze = new Map();
  function aufstellen(Q, o) {
    const k = JSON.stringify([
      Q.W.id,
      Q.W.bau.length,
      Q.orte,
      Q.ruht,
      Q.dazu,
      Q.F.map(f => f.ort + f.szene + (f.weg || '')),
      o,
    ]);
    if (!plaetze.has(k)) {
      if (plaetze.size > 40) plaetze.clear();
      plaetze.set(k, FSTELL.stelle(Q, o));
    }
    return JSON.parse(JSON.stringify(plaetze.get(k)));
  }
  // a roof more: what stood dry stays where it is, what got wet goes under it. Only if that does not do all of it is looked for a place anew
  function unterDach(Q, P1, o) {
    const n = P => P.nass.length + Object.keys(P.stoesst).length,
      L = Object.fromEntries(Object.entries(P1.L).filter(([id]) => !P1.nass.includes(id) && !P1.stoesst[id])),
      P2 = aufstellen(Q, { basis: L, hand: o.hand, fertig: false });
    if (!n(P2)) return P2;
    const P3 = aufstellen(Q, o);
    return n(P3) < n(P2) ? P3 : P2;
  }
  async function rechne(id, st) {
    const n = ++S.laeuft,
      G = eigen(),
      e = steht(),
      { items: meine, best } = ohne();
    let fest = null; // (a state kept with everything as it stood, V44)
    if (id.startsWith('eigen:')) {
      const o = M.eigene[+id.slice(6)];
      if (!o) return null;
      fest = o;
      id = o.id;
      st = o.st;
    }
    const W0 = FWERKST.finde(id);
    if (!W0) return null;
    const an = ticks(st),
      A = aufgabeVon(st, an),
      wege = A.wege,
      B = alles(A.B, an),
      F = FVORSCHLAG.folge(B, wege, { E: Object.assign({}, A, { B }) }),
      da = new Set(F.map(f => f.ort)),
      E = { id: fest ? S.id : id, st, W0, name: fest ? fest.name : W0.name, fest: !!fest, F, wege, A, an };
    Object.assign(E, { nutzt: FBK.nutzt(an, wege, B), J: FABLAUF.rechne(A), heute: FABLAUF.rechne(aufgabe(stufeWege('heute'))), fehlt: FBK.fehlt(an), lieber: M.lieber, var: M.var }); // prettier-ignore
    await luft();
    if (n !== S.laeuft) return null;
    if (fest)
      Object.assign(E, { W: W0, dach: [], ruht: [], P: { L: FWERKST.lageVon(W0, st), nass: [], neu: [], stoesst: {} }, items: fest.items.map(it => JSON.parse(JSON.stringify(it))), best: Object.assign(best, fest.best), moebel: [] }); // prettier-ignore
    else {
      const hand = obj(M.hand[id]),
        dach = (M.dach[id] || []).filter(k => FSTELL.anbauten(W0).some(a => a.id === k)),
        ruht = [...new Set(an.map(i => FBK.finde(i)).filter(b => b.ort && b.typ && FHALLE.ORT[b.ort] && !da.has(b.ort)).map(b => b.ort))], // prettier-ignore
        frage = k =>
          FSTELL.aufgabe(FSTELL.mitDach(W0, k), F, { ruht, wege, dazu: an.includes('staub') ? ['staub'] : [] }),
        Q = frage(dach),
        o1 = { basis: FSTELL.basis(W0, an), hand, fertig: st !== 'eigen' && FWERKST.geht(W0, st) },
        P0 = dach.length ? unterDach(Q, aufstellen(frage([]), o1), o1) : aufstellen(Q, o1),
        W = FWERKST.mit(Q.W, { lage: P0.L });
      Object.assign(E, { W, Q, P: P0, dach, ruht, vonHand: Object.keys(hand).length > 0 });
      await luft();
      if (n !== S.laeuft) return null;
      const q = stelle(W, st, F, wege, ruhende(P0.L, ruht, an));
      Object.assign(E, { items: q.items, moebel: q.moebel, licht: q.licht, best: Object.assign(best, q.best) });
    }
    const W = E.W;
    E.daecher = fest ? [] : daecher(W0);
    // (what an earlier workshop has changed and this one does not touch goes back)
    E.keys = [...new Set([...Object.keys(E.best), ...((e && e.best) || [])])].filter(k => (e && (e.best || []).includes(k)) || JSON.stringify(E.best[k]) !== JSON.stringify((G.best || {})[k])); // prettier-ignore
    const Z = FWERKST.umriss(W).map(r => eck(r)),
      // (V53: what it sets up in the yard needs its place too: a bench stepped aside into the smoking box)
      hof = E.items
        .filter(it => !/^(platten|werkschuppen)$/.test(it.typ) && !it.wand)
        .map(it => GBVOR.umriss(it))
        .filter(u => u && !u.fl && !Z.some(z => u.P.every(p => GBREGELN.inP(p, z))))
        .map(u => u.P),
      R = platzMachen(meine, [...Z, ...hof]),
      pfl = pflanzen(),
      stoert = pfl.filter(q => Z.some(z => GBREGELN.inP([q.x, q.y], z)));
    Object.assign(E, { bleibt: R.bleibt, um: R.um, weg: R.weg, pfl: pfl.filter(q => !stoert.includes(q)), pflWeg: stoert }); // prettier-ignore
    if (stoert.length) E.weg.push(stoert.length === 1 ? 'eine Pflanze' : stoert.length + ' Pflanzen');
    await luft();
    if (n !== S.laeuft) return null;
    // its plan and what a board takes there
    E.plan = FWERKST.plan(W, E.st, wege, F);
    const dc = W.bau.map(b => FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w)).concat([FWERKST.lege([-2, 2, -2, 2], W.garage, W.garage[2])]); // prettier-ignore
    if (W.alt) dc.push(FWERKST.unterstand(W));
    E.da = dc.map(r => inMuehle(E.plan.P, r));
    E.V = bilanz(E);
    E.eur = kosten(E);
    return E;
  }
  // the roofs one can add there, and what they cost by the planner's own list
  const DACH = new Map();
  function daecher(W) {
    if (!DACH.has(W.id)) DACH.set(W.id, FSTELL.anbauten(W).map(a => (q => Object.assign({}, a, { eur: [q.eigen, q.alles] }))(GBLISTE.summe(GBAU.built({ id: -1, typ: 'werkschuppen', o: GBKAT.opts('werkschuppen', a.bau.o) }))))); // prettier-ignore
    return DACH.get(W.id);
  }
  const bilanz = E => {
    const q = A => FVORSCHLAG.bau({ E: A, stufe: E.st, plan: E.plan.plan, F: E.F, wahl: 'noetig', da: E.da, baum: [], vor: null }), // prettier-ignore
      V = q(E.A);
    // (the time for the board they reckon with, the machines for all that stands there)
    return Object.assign(V, { eur: Object.assign({}, V.eur, { geraete: q(Object.assign({}, E.A, { B: alles(E.A.B, E.an) })).eur.geraete }) }); // prettier-ignore
  };
  function neuRechnen() {
    const E = S.E;
    if (!E) return;
    E.A = aufgabeVon(E.st, E.an);
    E.J = FABLAUF.rechne(E.A);
    E.heute = FABLAUF.rechne(aufgabe(stufeWege('heute')));
    E.V = bilanz(E);
    E.eur = kosten(E);
  }
  // a rectangle of the drawing in the frame of the mill
  function inMuehle(M0, r) {
    const a = (M0.w * Math.PI) / 180,
      s = Math.sin(a),
      c = Math.cos(a),
      L = [[r[0], r[2]], [r[1], r[3]]].map(([x, y]) => [(x - M0.x) * c - (y - M0.y) * s, (x - M0.x) * s + (y - M0.y) * c]); // prettier-ignore
    return [Math.min(L[0][0], L[1][0]), max(L[0][0], L[1][0]), Math.min(L[0][1], L[1][1]), max(L[0][1], L[1][1])];
  }
  // what it costs: the building by the planner's own list, the garage's new ground, what stands along the walls (made from left-over wood or second-hand, or bought new), a distribution
  // box; the machines by the list of the stage. [with one's own wood and second-hand, all bought new]
  const GARAGE_EUR = [390, 1060],
    STROM_EUR = [100, 250],
    SELBST = { holzofen: 260, holzkiste: 0, 'regal-stahl': 35, werkzeugwand: 25, 'regal-faecher': 20, besen: 15, stehleiter: 25, wanduhr: 10, ledleiste: FLICHT.LEISTE.eur[0], wandleuchte: FLICHT.AUSSEN.eur[0] }; // prettier-ignore
  function kosten(E) {
    const bau = [0, 0],
      ein = [0, 0],
      dazu = (Z, q) => ((Z[0] += q[0]), (Z[1] += q[1]));
    for (const it of E.items) {
      if (/^(ws|fert)-/.test(it.typ)) continue; // (machines and tables: the list of the stage has them)
      const q = GBLISTE.summe(GBAU.built({ id: -1, typ: it.typ, o: GBKAT.opts(it.typ, it.o) }));
      // (the slabs: those of the lean-to's floor and new chippings, or concrete ones bought – not natural stone)
      if (it.typ === 'platten') dazu(bau, [5 * it.o.w * it.o.d, 22 * it.o.w * it.o.d]);
      else if (it.typ === 'ding') dazu(ein, [SELBST[((it.o.moebel || [])[0] || {}).d] ?? q.alles, q.alles]);
      else dazu(bau, [q.eigen, q.alles]);
    }
    dazu(bau, GARAGE_EUR);
    if (E.W.bau.length) dazu(ein, STROM_EUR);
    return { bau, ein, geraete: E.V.eur.geraete || [0, 0], alles: [bau[0] + ein[0], bau[1] + ein[1]] };
  }
  // ---------------------------------------------------------------- shown in the garden ----------------------------------------------------------------
  // (a thing that is the same one as before keeps its number: then it is only moved, nothing is built anew)
  function setze(E) {
    const war = (GBAU.geprobt && GBAU.state.items) || [],
      frei = war.filter(it => !E.bleibt.some(q => q.id === it.id)),
      form = it => it.typ + JSON.stringify(it.o);
    let nid = 1 + max(0, ...E.bleibt.map(it => it.id | 0), ...(eigen().items || []).map(it => it.id | 0), ...war.map(it => it.id | 0)); // prettier-ignore
    if (E.items.some(it => !it.id))
      for (const it of E.items) {
        const k = form(it),
          L = frei.filter(q => form(q) === k),
          q = L.sort((a, b) => hypot(a.x - it.x, a.y - it.y) - hypot(b.x - it.x, b.y - it.y))[0];
        if (q) frei.splice(frei.indexOf(q), 1);
        it.id = q ? q.id : nid++;
      }
    if (!GBAU.geprobt) S.pfl = GPLAN.plannedGet();
    GBAU.probe({ items: [...E.bleibt, ...E.items], best: E.best, pflanzen: E.pfl });
  }
  const zeigeGrund = () => {
    if (!GBAU.geprobt) S.pfl = GPLAN.plannedGet();
    const G = eigen();
    GBAU.probe({ items: G.items || [], best: G.best || {}, pflanzen: S.pfl || [] });
  };
  async function zeige(id, st, o = {}) {
    if (!rahmen()) return false;
    if (!S.an) oeffne();
    const neu = S.id !== id;
    st = st || S.st;
    if (st === 'eigen' && !M.an) st = 'heute';
    Object.assign(S, { id, st, seite: 'blatt', baut: true, etappe: -1, spielt: false, ort: '' });
    if (neu) {
      Object.assign(S, { vor: [], karte: '', zeichnung: false });
      if (GGWOBEN.S.sel) GGWOBEN.waehle('');
    }
    if (FWERKST.finde(id) && (M.zuletzt !== id || M.stufe !== st))
      (Object.assign(M, { zuletzt: id, stufe: st }), merke());
    if (GGANSICHT.vorher) GGANSICHT.vorher(false);
    // (the ticks and the numbers answer at once, the hall a moment later)
    if (S.E && !neu && !S.E.fest) {
      const an = ticks(st),
        A = aufgabeVon(st, an);
      S.E = Object.assign({}, S.E, { st, an, A, wege: A.wege, J: FABLAUF.rechne(A), nutzt: FBK.nutzt(an, A.wege, alles(A.B, an)), fehlt: FBK.fehlt(an), lieber: M.lieber, var: M.var }); // prettier-ignore
    }
    render();
    await luft();
    let E = null;
    try {
      E = await rechne(id, S.st);
      if (E) await GB3D.vorbau(E.items, luft);
    } catch (e) {
      console.warn('GGWB', e);
    }
    if (!E || !S.an || S.id !== id) return false;
    S.E = E;
    S.st = E.st;
    S.baut = false;
    setze(E);
    offen();
    render();
    if (neu && !o.bleib) sicht(S.schritt === 'einrichten' || S.schritt === 'zusehen' ? 'oben' : 'hof');
    if (rahmen()) rahmen().neu();
    return true;
  }
  // from where one looks at it: over the yard, into it from above, straight down like a plan, on foot before its gate, at the garden that stays free
  function sichten() {
    const E = S.E;
    if (!E) return [];
    const R = FWERKST.umriss(E.W),
      x0 = Math.min(...R.map(r => r[0])),
      x1 = max(...R.map(r => r[1])),
      y0 = Math.min(...R.map(r => r[2])),
      y1 = max(...R.map(r => r[3])),
      m = [(x0 + x1) / 2, (y0 + y1) / 2],
      weit = max(x1 - x0, y1 - y0),
      az = E.W.blick || 14; // (where no tree stands before it)
    return [
      { id: 'hof', name: 'Vom Hof', v: [m[0], m[1], 0.8, weit * 1.25, 24, az] },
      { id: 'schraeg', name: 'Schräg', titel: 'Schräg von oben hinein', v: [m[0], m[1] - 0.5, 0.2, weit * 1.12, 58, az - 6], auf: true }, // prettier-ignore
      {
        id: 'fuss',
        name: 'Zu Fuß',
        titel: 'In Augenhöhe vor dem Tor, mit W, A, S, D hinein',
        f: [m[0] + 1.2, y1 + 5.2, 184, -4],
      },
      { id: 'garten', name: 'Vom Garten', f: [-0.6, -9.5, 186, -2] },
      { id: 'weit', name: 'Mit Garten', v: [-1, -17, 0, 46, 50, 352] },
      { id: 'oben', name: 'Von oben', titel: 'Genau von oben, ohne Dach', oben: true, auf: true },
    ];
  }
  // (V60: on a phone it lies below, and GGBLATT moves the picture up)
  const zuBis = () => (S.el && !S.el.hidden && !GGBLATT.an() ? S.el.offsetLeft + S.el.offsetWidth : 0);
  // straight down: hall, garage and all that stands in the yard fill what the window leaves free, the yard is at the lower edge
  function hinOben(el = 82) {
    const c = $('p-3d').querySelector('canvas'),
      E = S.E,
      w = c ? c.clientWidth : 0,
      h = c ? c.clientHeight : 0;
    if (!w || !E) return false;
    const Q = [...FWERKST.umriss(E.W), ...(E.Q ? Object.entries(E.P.L).flatMap(([id, p]) => (q => (q ? q.M : []))(FSTELL.liegt(E.Q, id, p))) : [])], // prettier-ignore
      x0 = Math.min(...Q.map(r => r[0])),
      x1 = max(...Q.map(r => r[1])),
      y0 = Math.min(...Q.map(r => r[2])),
      y1 = max(...Q.map(r => r[3])),
      zu = zuBis() > w * 0.75 ? 0 : zuBis(),
      tief = GGBLATT.an(),
      px = Math.min((w - zu - (tief ? 12 : 40)) / (x1 - x0 + 0.6), (tief ? GGBLATT.frei() : h - 150) / (y1 - y0 + 0.6)),
      fov = (window.GAME && window.GAME.cam && window.GAME.cam.fov) || 45,
      r = h / (2 * Math.tan((fov * Math.PI) / 360) * px);
    return GGVOR.hin({ v: [(x0 + x1) / 2 + zu / 2 / px, (y0 + y1) / 2 + 0.15, 0.4, r, el, 0] });
  }
  // the window covers a part of the picture: what one looks at comes to the middle of the rest, and as far away as it takes to fit in there
  function hin(B) {
    if (B.oben) return hinOben();
    const c = $('p-3d').querySelector('canvas'),
      w = c ? c.clientWidth : 0,
      zu = zuBis();
    // (a phone held upright is narrow, and half of its height is the window's: farther back, until all of it is in the picture)
    if (B.v && GGBLATT.an()) return GGVOR.hin({ v: [...B.v.slice(0, 3), B.v[3] * 1.35, ...B.v.slice(4)] });
    if (!B.v || !w || !zu || zu > w * 0.75) return GGVOR.hin(B);
    // (it steps back and turns its head, it does not walk aside: there stand trees)
    const [x, y, z, r, el, az] = B.v,
      D2R = Math.PI / 180,
      R = r * Math.pow(w / (w - zu), 0.7),
      fov = (window.GAME && window.GAME.cam && window.GAME.cam.fov) || 45,
      s = ((zu / 2) * 2 * R * Math.tan((fov * D2R) / 2)) / c.clientHeight,
      a = az * D2R;
    // (V49: from high above it does walk aside, over the trees. With its head turned the hall slid out at the lower edge of the picture, beside the wide hall plan)
    if (el > 45) return GGVOR.hin({ v: [x + Math.cos(a) * s, y - Math.sin(a) * s, z, R, el, az] });
    const d = R * Math.cos(el * D2R),
      dx = Math.sin(a) * d - Math.cos(a) * s,
      dy = Math.cos(a) * d + Math.sin(a) * s,
      q = hypot(dx, dy),
      h = R * Math.sin(el * D2R);
    return GGVOR.hin({ v: [x + Math.cos(a) * s, y - Math.sin(a) * s, z, hypot(q, h), Math.atan2(h, q) / D2R, Math.atan2(dx, dy) / D2R] }); // prettier-ignore
  }
  // V48: a tree of this draft may stand in the yard, just before the hall (in Falko's garden one did): from which side does one see it best, near the one that is
  // meant? degrees to turn
  // (V48: … and no house of the neighbours or of the draft either)
  function drehe([x, y, z, r, el, az]) {
    let W = null;
    try {
      W = window.GGRUNDGANG.lies();
    } catch (e) {
      /* without the tour: as it is meant */
    }
    if (!W) return 0;
    const RAD = Math.PI / 180,
      Z = FWERKST.umriss(S.E.W).flatMap(([x0, x1, y0, y1]) =>
        [
          [x0, y0],
          [x1, y0],
          [x1, y1],
          [x0, y1],
          [(x0 + x1) / 2, (y0 + y1) / 2],
        ].flatMap(q => {
          const [a, b] = LAGE.nach(...q),
            g = W.boden(a, b);
          return [
            [a, b, g + 1.4],
            [a, b, g + 2.8],
          ];
        })
      );
    const R = FWERKST.umriss(S.E.W),
      eigen = k => {
        const [a, b] = k.poly.reduce((s, p) => [s[0] + p[0] / k.poly.length, s[1] + p[1] / k.poly.length], [0, 0]),
          q = LAGE.zurueck(a, b);
        return R.some(([x0, x1, y0, y1]) => q[0] > x0 - 1 && q[0] < x1 + 1 && q[1] > y0 - 1 && q[1] < y1 + 1);
      },
      fremd = W.koerper.filter(k => !eigen(k));
    let best = [2, 0];
    for (const d of [0, 10, -10, 20, -20, 30, -30, 42, -42, 56, -56]) {
      const a = (az + d) * RAD,
        c = r * Math.cos(el * RAD),
        [ex, ey] = LAGE.nach(x + Math.sin(a) * c, y + Math.cos(a) * c),
        e = [ex, ey, W.boden(ex, ey) + z + r * Math.sin(el * RAD)],
        zu =
          Z.filter(q => W.kronen.some(k => GGAR.durchKrone(e, q, k)) || fremd.some(k => GGAR.durchKoerper(e, q, k)))
            .length /
            Z.length +
          Math.abs(d) / 400;
      if (zu < best[0]) best = [zu, d];
    }
    return best[1];
  }
  // (k: its name, or its number among them)
  function sicht(k) {
    const L = sichten(),
      B = typeof k === 'number' ? L[k] : L.find(q => q.id === k);
    if (!B) return false;
    if (B.v && (B.id === 'hof' || B.id === 'schraeg')) B.v[5] += drehe(B.v);
    S.blick = B.id;
    S.auf = !!B.auf;
    if (B.f) GGVOR.augen(true);
    hin(B);
    offen();
    render();
    return true;
  }
  // V53 (Falko, 27.12.2026: „Auch Licht bzw. leuchten im dunkeln und beim bauen am abend wir bisher nicht relevant genutzt“): the same day after dark, the lamps on; once more, and it is the
  // time it was before (gg/gg_schau_licht.js). Closed, it is day again too
  function abend() {
    GGSLICHT.abend();
    render();
  }
  // what has a roof one looks in through: the halls of the draft; the small workshop is today's lean-to
  const hallen = () => [...(GBAU.state.items || []).filter(it => it.typ === 'werkschuppen').map(it => it.id), ...(S.E && S.E.W.alt ? ['alt'] : [])]; // prettier-ignore
  // roof and walls off: for the looks from above, as long as the work is watched, or because one wants it so
  function offen() {
    // (V49: the film of one's own workshop says itself when one looks in: gg/gg_rundgang_werk.js. Begun from the look from above it had no roof in its first picture)
    const selbst = !!(window.GGRUNDGANG && window.GGRUNDGANG.an),
      steht1 = S.an && !!S.E && S.etappe < 0,
      auf = !selbst && steht1 && (S.film || S.auf) && P.mode !== 'walk',
      // (a film of the building opens what it needs itself)
      an = auf || (!selbst && S.film && S.art !== 'bau'),
      ids = an ? hallen() : [],
      oben = steht1 && (S.film ? S.art === 'film' && S.vonOben : !S.baut && S.auf) && P.mode !== 'walk';
    GGWERK.oeffneDach('werkbereich', ids, true);
    // (V49: the garage belongs to every one of them, to the small one without a hall too)
    if (!selbst) GARAGE.offen(an, an);
    GGVOR.tor(S.an && (an || S.schritt === 'halle') && !!S.E);
    // V52: no beams over one's head either, and instead of the walls their lowest course, so that one sees where they run
    if (!selbst) {
      GGWOBEN.balken(oben && !M.balken);
      GGWOBEN.waende(oben ? S.E.W : null);
      kronen(oben && !S.film);
    }
    zeigeOben();
  }
  // what of a tree hangs over it is not drawn while one looks in from above (its shadow stays). The films see to it themselves
  let gelichtet = false;
  function kronen(an) {
    if (!an && !gelichtet) return;
    gelichtet = an;
    const B = BAUMLICHT.BLICK.value;
    if (!an) return void (S.film || (B.w = BAUMLICHT.AST.value = 0));
    const R = FWERKST.umriss(S.E.W),
      [x0, x1, y0, y1] = [0, 1, 2, 3].map(i => (i % 2 ? max : Math.min)(...R.map(r => r[i]))),
      [x, y] = LAGE.nach((x0 + x1) / 2, (y0 + y1) / 2),
      w = hypot(x1 - x0, y1 - y0) / 2 + 1.5;
    // (all that is higher than three metres over the floor)
    Object.assign(B, { x, z: -y, y: KERN.ground(x, y) + 3 - 0.6 * w, w });
    BAUMLICHT.AST.value = 1;
  }
  // the machines under one's hand
  function zeigeOben() {
    const E = S.E;
    if (S.an && S.baut && !S.film && S.schritt === 'einrichten' && !S.zeichnung && GGWOBEN.warte()) return;
    if (!(S.an && E && E.Q && !S.film && !S.baut && S.etappe < 0 && S.schritt === 'einrichten' && S.auf && !S.zeichnung && P.mode !== 'walk')) return void GGWOBEN.weg(); // prettier-ignore
    const [m0, m1] = mitteVon(E);
    GGWOBEN.namen(M.namen);
    GGWOBEN.zeige({
      A: E.Q,
      L: E.P.L,
      nass: E.P.nass.filter(id => !E.W.hof),
      items: E.items,
      mitte: [m0, m1],
      heute: (key, p) => heute(key, p, E.best.werkstatt),
      imHof: (id, p) => !FSTELL.prueft(E.Q, Object.fromEntries(Object.entries(E.P.L).filter(([k]) => k !== id)), id, p, true), // prettier-ignore
      hand(id, p) {
        merkVor();
        M.hand[E.W0.id] = Object.assign({}, obj(M.hand[E.W0.id]), { [id]: p });
        merke();
        zeige(S.id, S.st, { bleib: true });
      },
      waehle: () => (render(), sel()),
      auf: id => karte(steinVon(id)),
    });
  }
  const mitteVon = E => {
    const R = FWERKST.umriss(E.W);
    return [(Math.min(...R.map(r => r[0])) + max(...R.map(r => r[1]))) / 2, (Math.min(...R.map(r => r[2])) + max(...R.map(r => r[3]))) / 2]; // prettier-ignore
  };
  // which brick a place stands for: the one that is ticked, its machine before a knack at it
  function steinVon(ort) {
    const L = FBK.LISTE.filter(b => b.ort === ort),
      an = L.filter(b => S.E && S.E.an.includes(b.id)),
      rang = b => (b.typ ? 0 : b.art === 'maschine' ? 1 : b.art === 'helfer' ? 2 : 3);
    return ((an.length ? an : L).slice().sort((a, b) => rang(a) - rang(b))[0] || { id: '' }).id;
  }
  // ---------------------------------------------------------------- ticks, makes, roofs, moves ----------------------------------------------------------------
  const lage1 = () => JSON.stringify({ st: S.st, an: M.an, lieber: M.lieber, var: M.var, hand: M.hand[wer()] || null, dach: M.dach[wer()] || null }), // prettier-ignore
    wer = () => (S.E ? S.E.W0.id : S.id);
  function merkVor() {
    S.vor.push(lage1());
    if (S.vor.length > 40) S.vor.shift();
  }
  function rueck() {
    if (!S.E || !S.vor.length || S.baut) return false;
    const v = JSON.parse(S.vor.pop()),
      id = wer();
    Object.assign(M, { an: v.an, lieber: v.lieber, var: v.var });
    if (v.hand) M.hand[id] = v.hand;
    else delete M.hand[id];
    if (v.dach) M.dach[id] = v.dach;
    else delete M.dach[id];
    merke();
    zeige(id, v.st, { bleib: true });
    return true;
  }
  // (the ticks of a ready stage in any order are that stage again, as long as no make of its own changes its minutes)
  function setzeHaken(an) {
    const eigenes = an.some(i => FVAR.anders(i, M.var[i]));
    M.an = an;
    merke();
    return zeige(wer(), eigenes ? 'eigen' : FBK.name(an, hat()) || 'eigen', { bleib: true });
  }
  function haken(id) {
    const E = S.E;
    if (!E || !FBK.finde(id) || FBK.finde(id).fest) return false;
    merkVor();
    // (a way chosen for a step gives way where another brick now asks for that step)
    for (const k of Object.keys(M.lieber)) if (Object.entries(FBK.BRAUCHT).some(([w, q]) => w.startsWith(k + '.') && (q || []).includes(id))) delete M.lieber[k]; // prettier-ignore
    return setzeHaken(FBK.um(ticks(S.st), id));
  }
  function bauart(id, gruppe, k) {
    if (!S.E) return false;
    merkVor();
    M.var = FVAR.sauber(Object.assign({}, M.var, { [id]: Object.assign({}, M.var[id], { [gruppe]: k }) }));
    return setzeHaken(ticks(S.st));
  }
  function dachDazu(k) {
    if (!S.E) return false;
    merkVor();
    const id = wer(),
      L = M.dach[id] || [];
    M.dach[id] = L.includes(k) ? L.filter(q => q !== k) : [...L, k];
    merke();
    return zeige(id, S.st, { bleib: true }).then(() => S.blick === 'oben' && hinOben());
  }
  function neuStellen() {
    merkVor();
    delete M.hand[wer()];
    merke();
    return zeige(wer(), S.st, { bleib: true });
  }
  function karte(id) {
    S.karte = id || '';
    S.zeichnung = false;
    if (S.karte && S.schritt !== 'einrichten') S.schritt = 'einrichten';
    zeigeOben();
    render();
  }
  // what is chosen in the picture comes into view in the list
  function sel() {
    const z = GGWOBEN.S.sel && S.el && S.el.querySelector(`[data-weo="${GGWOBEN.S.sel}"]`);
    if (z) z.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  // ---------------------------------------------------------------- taken over, kept, taken back ----------------------------------------------------------------
  async function nimm() {
    const G = rahmen(),
      E = S.E;
    if (!G || !E || S.baut) return false;
    if (S.etappe >= 0) etappe(-1);
    const alt = steht(),
      vor = {},
      own = eigen().best || {},
      // (what stood there before the very first workshop of this draft comes back with „Wieder wie vorher“)
      war = k => (alt && (alt.best || []).includes(k) ? (alt.vor || {})[k] : own[k]);
    for (const k of E.keys) if (war(k)) vor[k] = war(k);
    let ids = [];
    S.selbst = true;
    try {
      GBAU.probe(null);
      G.verlauf.gruppe('Werkstatt: ' + E.name, () => {
        for (const i of alt ? alt.ids : []) GBAU.remove(i);
        const da = new Set(E.bleibt.map(it => it.id));
        for (const it of GBAU.state.items.slice()) if (!da.has(it.id)) GBAU.remove(it.id);
        for (const it of E.bleibt) {
          const q = GBAU.state.items.find(p => p.id === it.id);
          if (q && hypot(q.x - it.x, q.y - it.y) > 0.01) GBAU.versetze(it.id, { x: it.x, y: it.y });
        }
        for (const q of E.pflWeg) {
          const i = GPLAN.state.items.findIndex(p => p.id === q.id && hypot(p.x - q.x, p.y - q.y) < 0.05);
          if (i >= 0 && GPLAN.remove) GPLAN.remove(i);
        }
        ids = GBAU.mehrere(add => E.items.forEach(it => add({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: it.o })));
        const neu = {};
        for (const k of E.keys) neu[k] = E.best[k] || null;
        if (Object.keys(neu).length) GBAU.bestand(neu);
      });
      GBAU.select(0);
    } finally {
      S.selbst = false;
    }
    M.steht[buchstabe()] = {
      id: E.W0.id,
      st: E.st,
      sig: E.fest ? '' : sig(E),
      stand: E.fest ? null : { an: E.st === 'eigen' ? E.an : null, lieber: M.lieber, var: M.var, hand: M.hand[E.W0.id] || null, dach: M.dach[E.W0.id] || null }, // prettier-ignore
      name: E.name,
      ids,
      best: E.keys,
      vor,
      um: E.um.map(({ id, x, y, von }) => ({ id, x, y, von })),
    };
    merke();
    inKette(E);
    toast(`${E.name} steht jetzt in Entwurf ${buchstabe()}.`, 3200);
    if (E.fest) S.id = E.W0.id;
    await zeige(S.id, S.st, { bleib: true });
    return true;
  }
  // the sheet with all numbers and the films go by the same ways
  function inKette(E) {
    // (V58: the stage of whole panels is today with its switch on; a mixture says itself which block it takes)
    Object.assign(K.Z, E.st === 'ganz' ? { stufe: 'heute', platte: 'ganz' } : { stufe: E.st, platte: E.st === 'eigen' ? E.wege.platte || 'heute' : 'heute' }); // prettier-ignore
    // (the same board in the films as the numbers are reckoned with)
    K.Z.B = Object.assign({}, K.Z.B, (({ l, b, h }) => ({ l, b, h }))(brett()));
    if (E.st === 'eigen') Object.assign(K.Z, { wege: Object.assign({}, E.wege), dazu: { mehr: E.A.mehr || {}, klein: E.A.klein || null, zusehen: !!E.A.zusehen } }); // prettier-ignore
    K.merke();
  }
  // is what one sees what stands in the garden?
  const sig = E => JSON.stringify([E.W0.id, E.st, E.st === 'eigen' ? E.an.slice().sort() : 0, M.hand[E.W0.id] || 0, E.dach, E.st === 'eigen' ? M.var : 0]); // prettier-ignore
  function gleichWieDa() {
    const e = steht(),
      E = S.E;
    if (!e || !E || E.fest) return false;
    return e.sig ? e.sig === sig(E) : e.id === E.W0.id && e.st === E.st && !E.vonHand && !E.dach.length;
  }
  function zurueck() {
    const G = rahmen(),
      e = steht();
    if (!G || !e) return false;
    S.selbst = true;
    try {
      GBAU.probe(null);
      G.verlauf.gruppe('Ohne Werkstatt: ' + (e.name || ''), () => {
        for (const i of e.ids) GBAU.remove(i);
        for (const u of e.um || []) {
          const q = GBAU.state.items.find(p => p.id === u.id);
          if (q && hypot(q.x - u.x, q.y - u.y) < 0.05) GBAU.versetze(u.id, { x: u.von[0], y: u.von[1] });
        }
        const neu = {};
        for (const k of e.best || []) neu[k] = (e.vor || {})[k] || null;
        if (Object.keys(neu).length) GBAU.bestand(neu);
      });
    } finally {
      S.selbst = false;
    }
    delete M.steht[buchstabe()];
    merke();
    Object.assign(S, { seite: 'liste', id: '', E: null, schritt: 'halle', auf: false, vor: [] });
    zeigeGrund();
    offen();
    render();
    return true;
  }
  // the workshop as it stands in the draft now, with all one has moved in it since, under a name of its own
  function merkeStand(name) {
    const e = steht();
    if (!e || M.eigene.length >= 12) return false;
    const G = eigen(),
      W = FWERKST.finde(e.id),
      Z = FWERKST.umriss(W).map(r => eck(r)),
      drin = it => e.ids.includes(it.id) || (/^(ws|fert)-|^werkschuppen$/.test(it.typ) && Z.some(z => GBREGELN.inP([it.x, it.y], z))), // prettier-ignore
      items = (G.items || []).filter(drin).map(it => ({ typ: it.typ, x: it.x, y: it.y, az: it.az, o: JSON.parse(JSON.stringify(it.o)) })), // prettier-ignore
      best = {};
    for (const k of new Set([...(e.best || []), ...Object.keys(G.best || {}).filter(k => /^h:(ws-|kram$)|^garage$|^werkstatt$/.test(k))])) if ((G.best || {})[k]) best[k] = G.best[k]; // prettier-ignore
    M.eigene.push({
      name: String(name || `${W.name}, ${FWERKST.stufe(e.st).name}`).slice(0, 40),
      id: e.id,
      st: e.st,
      items,
      best,
    });
    merke();
    render();
    return true;
  }
  // ---------------------------------------------------------------- built stage by stage ----------------------------------------------------------------
  const etappen = () => (S.E ? FWBAU.etappen(S.E.W, S.E.st) : []);
  function etappe(i) {
    const E = S.E,
      L = etappen();
    if (!E) return;
    S.etappe = i < 0 || i >= L.length ? -1 : i;
    if (S.etappe < 0) setze(E);
    else {
      const T = FWBAU.stand(L[S.etappe].id),
        // (before anything is touched the garden is as it is now)
        { items, best } = ohne(),
        rest = T.frei ? E.bleibt : items,
        dann = { garage: T.garage, werkstatt: T.unterstand, 'h:kram': T.frei };
      for (const k of E.keys) if (E.best[k] && (k in dann ? dann[k] : T.maschinen)) best[k] = E.best[k];
      // (v51: the leaves of its gate come off when the hall is built before it)
      if (best.garage && best.garage.dock && !T.teil({ typ: 'werkschuppen' }))
        best.garage = Object.assign({}, best.garage, { dock: false });
      GBAU.probe({ items: [...rest, ...E.items.filter(it => T.teil(it))], best, pflanzen: E.pfl });
    }
    offen();
    render();
  }
  function spiele(on = !S.spielt) {
    S.spielt = on;
    S.uhr = 0;
    if (on) {
      sicht('hof');
      etappe(0);
    }
    render();
  }
  // v45-aufbau: the whole of it with people (gg/gg_werkbau.js): from the stage ab on, stage after stage, or this one alone. The films of a stage are made when its turn has come
  async function bauFilm(ab = 0, alle = true) {
    const E = S.E,
      L = etappen(),
      B = window.GGWBAU;
    if (!E || S.baut || S.film || !B || !L[ab]) return false;
    // (what will be carried in is read from the finished workshop: it stands there for a moment – that is where it goes)
    S.spielt = false;
    if (S.etappe >= 0) etappe(-1);
    S.baut = true;
    render();
    await B.vorbereiten(E);
    S.baut = false;
    if (S.E !== E || !S.an) return false;
    const reihe = L.map(q => q.id),
      // the garden as it is after a stage; before the first: one's own, without this workshop
      hinzu = id => {
        if (id) return etappe(reihe.indexOf(id));
        const { items, best } = ohne();
        GBAU.probe({ items, best, pflanzen: S.pfl || [] });
      },
      von = i => B.stufe(reihe[i], { E, reihe });
    let i = ab;
    Object.assign(S, { spielt: false, film: true, art: 'bau', lief: false, wart: 0 });
    const an = B.spiele(() => von(ab), {
      E,
      hin: hinzu,
      jetzt(f) {
        S.etappe = reihe.indexOf(f.stufe);
        render();
      },
      nachschub: alle
        ? () => {
            if (i >= L.length - 1) return null;
            i++;
            return von(i);
          }
        : null,
      fertig(ganz) {
        const e = S.etappe;
        S.film = false;
        if (S.an) etappe(ganz && e === L.length - 1 ? -1 : e);
      },
    });
    if (!an) {
      S.film = false;
      etappe(ab);
      toast('Für diesen Schritt gibt es hier nichts zu bauen.', 2600);
    }
    render();
    return an;
  }
  // the hall itself: people, wood and tools, post by post (gg/gg_schau.js). Nothing is furnished yet while it is built
  const mitHalle = () => !!S.E && S.E.items.some(it => it.typ === 'werkschuppen');
  function schau() {
    if (!mitHalle() || !window.GGSCHAU || S.baut) return false;
    S.spielt = false;
    etappe(etappen().findIndex(q => q.id === 'halle'));
    const it = (GBAU.state.items || []).find(q => q.typ === 'werkschuppen');
    if (!it) return false;
    S.film = true;
    S.art = 'schau';
    render();
    if (!window.GGSCHAU.starte(it.id, { art: 'zuschauen' })) S.film = false;
    render();
    return true;
  }
  // „Vom Block zum Brett“ in this workshop; wie: 'oben' – seen from above, all of the hall in one picture, quicker – or from near
  function film(wie = 'nah') {
    const F = window.GGFERTIGUNG;
    if (!F || !S.E || S.baut) return false;
    if (S.etappe >= 0) etappe(-1);
    inKette(S.E);
    Object.assign(S, { film: true, art: 'film', vonOben: wie === 'oben' });
    zeigeOben();
    offen();
    render();
    if (!F.block({ stufe: S.E.st, oben: wie === 'oben' })) S.film = false;
    render();
    return true;
  }
  // V48: a minute through this workshop, to be kept as a file (gg/gg_rundgang_werk.js)
  async function rundgang() {
    if (!window.GGRUNDGANG) return false;
    // (clicked while the hall is still being put up: it begins when it stands)
    for (let n = 0; S.baut && n < 80; n++) await new Promise(r => setTimeout(r, 100));
    if (S.baut) return false;
    if (!S.an) oeffne();
    if (!S.E) {
      const s = steht();
      await zeige(s ? s.id : 'lang', s ? s.st : S.st);
    }
    if (!S.E) return false;
    if (S.etappe >= 0) etappe(-1);
    heuteWeg();
    return window.GGRUNDGANG.start({ werk: S.E });
  }
  // the middle of the hall, its longer side, from where one looks at it (the drawing's frame)
  const wo = () => {
    const [x, y, , r, , az] = sichten()[0].v;
    return { m: [x, y], weit: r / 1.25, az };
  };
  // whatever plays in it is over first (v51: it played on in a garden that was no longer this one)
  function filmAus() {
    const W = window;
    if (W.GGWBAU && W.GGWBAU.an) W.GGWBAU.ende();
    if (!S.film) return;
    if (S.art === 'schau' && W.GGSCHAU && W.GGSCHAU.an) W.GGSCHAU.ende();
    if (S.art === 'film') for (const k of ['GGFBLOCK', 'GGFRAESE']) if (W[k] && W[k].S.an) W[k].zu();
  }
  const filmAn = () => (S.art === 'bau' ? !!(window.GGWBAU && window.GGWBAU.an) : S.art === 'schau' ? !!(window.GGSCHAU && window.GGSCHAU.an) : ['GGFBLOCK', 'GGFRAESE'].some(k => window[k] && window[k].S.an)); // prettier-ignore
  // ---------------------------------------------------------------- the window ----------------------------------------------------------------
  const ic = (n, s) => (window.GG ? window.GG.ic(n, s) : ''),
    SPIEL = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M5 3.2v9.6L13 8z" fill="currentColor"/></svg>', // prettier-ignore
    HAKEN = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; // prettier-ignore
  const chip = (attr, v, name, an, t = '', zu = false) =>
    `<button type="button" class="gg-chip sm${an ? ' on' : ''}" data-${attr}="${v}" aria-pressed="${an}"${t ? ` title="${esc(t)}"` : ''}${zu ? ' disabled' : ''}>${name}</button>`;
  const LEER = '<p class="gv-vorwort">Such dir zuerst eine Werkstatt aus.</p>';
  // the board all of it is reckoned with
  const brettWahl = () =>
    `<span role="group" aria-label="Wie groß die Bretter sind">${FBLOCK.GROESSEN.map(g => chip('wbg', g.id, g.nenn, g.id === M.brett, `${g.name}: ${g.nenn} cm, ${g.h / 10} cm dick`.replace('.', ','))).join('')}</span>`; // prettier-ignore
  const zielZeile = () =>
    `<div class="wb-ziel"><label for="wb-ziel">Bretter im Jahr</label><input id="wb-ziel" type="range" min="50" max="1000" step="50" value="${M.ziel}"><output>${zahl(M.ziel)}</output><span role="group" aria-label="Wie viele arbeiten">${[1, 2, 3].map(n => chip('wbl', n, n === 1 ? 'allein' : 'zu ' + (n === 2 ? 'zweit' : 'dritt'), n === M.leute)).join('')}</span>${brettWahl()}</div>`; // prettier-ignore
  function liste() {
    const e = steht(),
      karten = W =>
        `<button type="button" class="gv-karte" data-wb="${W.id}"><span class="gv-bild"><img src="${esc(BASE)}werk/${W.id}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span><span><b>${esc(W.name)}</b><small>${e && e.id === W.id ? `<i class="gv-da">${HAKEN}steht in eurem Garten</i>` : esc(W.kurz)}</small></span></button>`; // prettier-ignore
    return `<p class="gv-vorwort">Such dir eine Halle aus, danach richtest du sie von oben ein. Alle stehen hinten am Südzaun, die Garage gehört dazu.</p>
${FWERKST.LISTE.map(karten).join('')}
${M.eigene.length ? `<h5 class="gg-mono">Eure Stände</h5>${M.eigene.map((o, i) => `<div class="wb-eigen"><button type="button" class="gg-btn" data-wb="eigen:${i}">${esc(o.name)}</button><button type="button" class="gg-sq sm" data-wbw="${i}" title="Diesen Stand löschen" aria-label="Diesen Stand löschen">${ic('x', 12)}</button></div>`).join('')}` : ''}`; // prettier-ignore
  }
  const zeile = (n, t) => (t ? `<dt>${n}</dt><dd>${t}</dd>` : '');
  function blatt() {
    const E = S.E,
      W = E ? E.W0 : FWERKST.finde(S.id) || (M.eigene[+S.id.slice(6)] && FWERKST.finde(M.eigene[+S.id.slice(6)].id)),
      vor = document.body.dataset.ggVorher === '1',
      q = E && E.eur,
      stoert = E ? [...E.um.map(u => u.name), ...E.weg] : [];
    if (!W) return liste();
    return `<p class="gv-satz">${esc(W.satz)} <button type="button" class="ff-link" data-wba="liste">Andere Halle wählen</button></p>
<button type="button" class="gg-btn pri wb-film" data-wbk="einrichten"${E ? '' : ' disabled'}>Von oben einrichten</button>
<div class="wb-zwei"><button type="button" class="gg-btn" data-wba="rundgang" title="Eine Minute vom Leimen bis zum fertigen Brett, mit Stimme. Lässt sich als Datei sichern und verschicken">${SPIEL} Als Film ansehen</button><button type="button" class="gg-btn gv-heute${vor ? ' on' : ''}" data-wba="heute" aria-pressed="${vor}">${ic('eye', 14)}${vor ? 'Wieder mit Werkstatt' : 'So ist es heute'}</button></div>
<ul class="gv-bringt">${W.bringt.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
<dl class="gv-daten">${
      q
        ? zeile('Bauen', `${spanne(q.alles)}<small>Der kleine Wert mit eigenem Holz und gebraucht gekauft, der große alles neu. Garage umsetzen, Boden, Ofen, Regale, Licht und Strom sind drin.</small>`) +
          zeile('Fläche', `${E.W.bau.length ? zahl(E.W.bau.reduce((s, b) => s + b.o.w * b.o.d, 0)) + ' m²' : 'Euer Unterstand mit Hof'} und 16 m² Garage`)
        : zeile('Kosten', '…')
    }${zeile('Im Weg', E ? (stoert.length ? `${esc([...new Set(stoert)].slice(0, 5).join(', '))}<small>${E.um.length ? 'Lose Dinge rücken ein Stück weiter. ' : ''}${E.weg.length ? 'Was keinen Platz findet, kommt aus dem Entwurf.' : ''}</small>` : 'Nichts. Kein Baum muss weg.') : '')}${zeile('Achtung', esc(W.acht))}</dl>`; // prettier-ignore
  }
  // the drawing: the way of the wood, what hangs along the walls, power, air and warmth
  function zeichnung() {
    const E = S.E;
    if (!E) return LEER;
    const L = FWBILD.liste(E.W, E.st, E.F, E.moebel, S.ebene, E.licht);
    return `<div class="wb-ebenen" role="group" aria-label="Was die Zeichnung zeigt">${[
      ['weg', 'Weg des Holzes'],
      ['lager', 'Lager und Wände'],
      ['strom', 'Strom, Licht, Wärme'],
    ]
      .map(([k, n]) => chip('wbe', k, n, S.ebene === k))
      .join('')}</div>
<div class="wb-plan">${FWBILD.svg(E.W, E.st, E.plan, E.moebel, { ebene: S.ebene, ort: S.ort, licht: E.licht })}</div>
<p class="wb-unter">${S.ebene === 'weg' ? `Ein Brett legt hier ${zahl(E.plan.m)} Meter zurück. Wähl einen Platz, und die Ansicht fliegt hin.` : S.ebene === 'lager' ? 'Was hängt, braucht keinen Boden: Wände und Dach tragen das Lager.' : esc(E.V.strom.satz)}</p>
<ol class="wb-liste">${L.map(q => `<li${q.ort === S.ort && S.ort ? ' class="an"' : ''}><button type="button" data-wbo="${q.ort}"><i>${q.nr || ''}</i><span><b>${esc(q.name)}</b><small>${esc(q.text)}</small></span></button></li>`).join('')}</ol>`; // prettier-ignore
  }
  const einO = () => ({ hat: hat(), stufen: FWERKST.STUFEN, sel: GGWOBEN.S.sel, var: M.var, auf: !!S.falt.spaeter });
  function einrichten() {
    const E = S.E;
    if (!E) return LEER;
    if (S.zeichnung) return zeichnung();
    return S.karte ? GGWEIN.blatt(S.karte, E, einO()) : GGWEIN.html(E, einO());
  }
  const etapp = () => {
    const L = etappen(),
      n = L.reduce((s, q) => s + q.tage, 0);
    return `<p class="gv-satz">Rund ${zahl(n)} Tage zu zweit, verteilt auf einen Sommer.</p>
<div class="wb-spiel"><button type="button" class="gg-btn pri" data-wba="baufilm">Beim Aufbau zusehen</button><button type="button" class="gg-btn" data-wba="spiel" title="Nur die Stände, ohne Menschen, einer nach dem anderen">${S.spielt ? 'Anhalten' : 'Im Schnelldurchlauf'}</button></div>
<ol class="wb-etappen">${L.map((q, i) => `<li${i === S.etappe ? ' class="an"' : S.etappe >= 0 && i < S.etappe ? ' class="fertig"' : ''}><button type="button" data-wbs="${i}"><i>${i + 1}</i><span><b>${esc(q.name)}</b><em>${q.tage < 1 ? 'halber Tag' : q.tage === 1 ? '1 Tag' : zahl(q.tage, 1) + ' Tage'}, ${q.leute === 1 ? 'allein' : 'zu ' + ['', '', 'zweit', 'dritt', 'viert'][q.leute]}</em><small>${esc(q.text)}</small></span></button><button type="button" class="wb-zusehen" data-wbz="${i}" title="Nur diesem Schritt zusehen" aria-label="${esc(q.name)}: zusehen">${SPIEL}</button></li>`).join('')}</ol>
${S.etappe >= 0 ? '<button type="button" class="gg-btn gv-heute" data-wba="fertig">Fertig zeigen</button>' : ''}`; // prettier-ignore
  };
  // all equipments side by side
  function vergleich() {
    const L = [...FWERKST.STUFEN.map(s => ({ id: s.id, name: s.name, J: FABLAUF.rechne(aufgabe(stufeWege(s.id))) })), ...(S.st === 'eigen' ? [{ id: 'eigen', name: 'Eigene', J: S.E.J }] : [])], // prettier-ignore
      reihe = (n, f) => `<tr><th>${n}</th>${L.map(q => `<td${q.id === S.st ? ' class="an"' : ''}>${f(q.J)}</td>`).join('')}</tr>`; // prettier-ignore
    return `<table class="wb-tafel"><thead><tr><th></th>${L.map(q => `<th${q.id === S.st ? ' class="an"' : ''}>${esc(q.name)}</th>`).join('')}</tr></thead><tbody>
${reihe('Minuten je Brett', J => zahl(J.m))}${reihe('Kosten je Brett', J => zahl(J.kosten.alles) + ' €')}${reihe('Bretter am Tag', J => zahl(Math.floor(J.proTag + 1e-9)))}${reihe('Tage im Jahr', J => zahl(FWERKST.ziel(J.m, M.ziel, M.leute).tage))}</tbody></table>
<p class="wb-unter">Gerechnet für ein Brett ${brett().nenn} cm, mit ${zahl(K.Z.satz)} € je Stunde für eure Zeit. ${zahl(M.ziel)} Bretter im Jahr, ${M.leute === 1 ? 'allein' : M.leute === 2 ? 'zu zweit' : 'zu dritt'}.</p>`; // prettier-ignore
  }
  const zusehen = () => (S.E ? GGWKAUF.zusehen(S.E, { brett: brettWahl(), B: K.Z.B }) : LEER);
  const kaufen = () => (S.E ? GGWKAUF.html(S.E, Object.assign(einO(), { falt: S.falt, werte: GGWEIN.werte(S.E, einO()), ziel: zielZeile(), M, bauen: etapp, vergleich, spanne })) : LEER); // prettier-ignore
  function mache() {
    if (S.el) return S.el;
    const e = (S.el = document.createElement('div'));
    e.id = 'ggwb';
    e.className = 'gg-fenster gg-vor';
    e.dataset.platz = 'links';
    e.hidden = true;
    e.setAttribute('role', 'dialog');
    e.setAttribute('aria-label', 'Werkstatt');
    e.addEventListener('click', klick);
    e.addEventListener('input', ev => ev.target.id === 'wb-ziel' && ((M.ziel = +ev.target.value), render()));
    e.addEventListener('change', ev => {
      const t = ev.target;
      if (t.id === 'wb-ziel') merke();
      else if (t.dataset.wean) haken(t.dataset.wean);
      else if (t.dataset.wevr) bauart(...t.dataset.wevr.split(':'));
      else if (t.dataset.wbx) extra(t.dataset.wbx, t.checked);
    });
    // (a row under the pointer: its machine shines in the hall)
    e.addEventListener('pointerover', ev => {
      const z = ev.target.closest('[data-weo]');
      GGWOBEN.zeig(z ? z.dataset.weo : '');
    });
    e.addEventListener('pointerleave', () => GGWOBEN.zeig(''));
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); // prettier-ignore
    $('p-3d').appendChild(e);
    return e;
  }
  // from where one looks, what is taken off, what is chosen: over the picture, at its lower edge
  function macheLeiste() {
    if (S.leiste) return S.leiste;
    // (another size of the window: the hall fills it again)
    let uhr = 0;
    addEventListener('resize', () => {
      clearTimeout(uhr);
      uhr = setTimeout(() => S.an && !S.film && S.auf && S.blick === 'oben' && sicht('oben'), 250);
    });
    const e = (S.leiste = document.createElement('div'));
    e.id = 'ggwbs';
    e.hidden = true;
    e.setAttribute('role', 'toolbar');
    e.setAttribute('aria-label', 'Ansicht der Werkstatt');
    e.addEventListener('click', klick);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); // prettier-ignore
    $('p-3d').appendChild(e);
    return e;
  }
  let LEISTE = '';
  function leiste() {
    const e = macheLeiste(),
      E = S.E,
      da = S.an && !S.film && !!E && S.etappe < 0;
    e.hidden = !da;
    if (!da) return;
    const w = GGWOBEN.S.an && GGWOBEN.S.sel,
      b = w && steinVon(w),
      von = w && obj(M.hand[E.W0.id])[w],
      T = b && FBK.finde(b),
      knopf = (k, n, an, t) => `<button type="button" class="gg-chip sm${an ? ' on' : ''}" data-wba="${k}" aria-pressed="${an}" title="${esc(t)}">${n}</button>`, // prettier-ignore
      h = `${w ? `<div class="wbs-wahl"><b>${esc(FSTELL.name(w))}</b><button type="button" class="gg-btn sm" data-wba="drehen" title="Um 90 Grad drehen (R)">Drehen</button>${b ? `<button type="button" class="gg-btn sm" data-wei="${b}">Einzelheiten</button>` : ''}${von ? '<button type="button" class="gg-btn sm" data-wba="heim" title="Dorthin, wo der Plan sie vorschlägt">Zurückstellen</button>' : ''}${T && !T.fest && E.an.includes(b) ? `<button type="button" class="gg-btn sm" data-weum="${b}" title="Haken weg: Sie kommt aus der Werkstatt (Entf)">Herausnehmen</button>` : ''}</div>` : ''}<div class="wbs-zeile"><span role="group" aria-label="Von wo">${sichten()
        .filter(q => ['oben', 'schraeg', 'hof', 'fuss'].includes(q.id))
        .sort((a, c) => ['oben', 'schraeg', 'hof', 'fuss'].indexOf(a.id) - ['oben', 'schraeg', 'hof', 'fuss'].indexOf(c.id))
        .map(q => `<button type="button" class="gg-chip sm${q.id === S.blick ? ' on' : ''}" data-wbb="${q.id}" aria-pressed="${q.id === S.blick}" title="${esc(q.titel || q.name)}">${esc(q.name)}</button>`)
        .join('')}</span><i></i>${knopf('abend', 'Abend', ABEND.nacht, ABEND.nacht ? 'Wieder Tag' : 'Nach Sonnenuntergang, die Leuchten brennen')}${knopf('dach', 'Dach', !S.auf, S.auf ? 'Dach und Wände wieder zeigen' : 'Dach und Wände abnehmen')}${S.auf ? knopf('balken', 'Balken', M.balken, M.balken ? 'Balken über den Köpfen ausblenden' : 'Pfetten und Sparren zeigen') : ''}${S.schritt === 'einrichten' && S.auf ? knopf('namen', 'Namen', M.namen, 'Namen an den Maschinen') : ''}</div>`; // prettier-ignore
    if (h !== LEISTE) LEISTE = e.innerHTML = h;
  }
  let HTML = '';
  function render() {
    const e = mache();
    e.hidden = !S.an || S.film;
    leiste();
    if (!S.an) return;
    const breit = S.schritt === 'einrichten' && S.zeichnung;
    e.classList.toggle('breit', breit);
    const eins = S.schritt === 'halle',
      B = eins && S.seite === 'blatt',
      E = S.E,
      st = steht(),
      da = gleichWieDa(),
      stein = S.schritt === 'einrichten' && S.karte && FBK.finde(S.karte),
      zurueckZu = B ? 'liste' : stein ? 'haken' : breit ? 'haken' : '',
      innen = !eins ? { einrichten, zusehen, kaufen }[S.schritt]() : B ? blatt() : liste(),
      titel = stein ? stein.name : breit ? 'Zeichnung' : E && (B || !eins) ? E.name : 'Werkstatt',
      fuss = S.baut
        ? '<span class="gv-baut">wird aufgestellt …</span>'
        : E && (B || !eins)
          ? `${S.vor.length ? `<button type="button" class="gg-sq sm" data-wba="rueck" title="Letzten Schritt zurück (Strg+Z)" aria-label="Letzten Schritt zurück">${ic('undo', 14)}</button>` : ''}${
              da
                ? `<span class="gv-da">${HAKEN}steht im Garten</span><span class="gg-sp"></span><button type="button" class="gg-btn" data-wba="merke" title="So wie sie jetzt dasteht, unter eigenem Namen">Stand speichern</button><button type="button" class="gg-btn" data-wba="zurueck">Wieder weg</button>`
                : `<span class="gg-sp"></span><button type="button" class="gg-btn pri" data-wba="nimm">${st && st.id === E.W0.id ? 'Änderungen übernehmen' : 'Das ist unsere Werkstatt'}</button>`
            }`
          : '',
      h = `<header>${zurueckZu ? `<button type="button" class="gg-sq sm" data-wba="${zurueckZu}" title="Zurück" aria-label="Zurück">${ic('left', 13)}</button>` : ''}<b>${esc(titel)}</b><button type="button" class="gg-sq sm" data-wba="zu" title="Schließen (Esc)" aria-label="Schließen">${ic('x', 13)}</button></header>
<nav class="wb-seiten" aria-label="Werkstatt">${SEITEN.map(([k, n, t]) => `<button type="button" data-wbk="${k}" aria-current="${k === S.schritt ? 'page' : 'false'}" title="${esc(t)}">${n}</button>`).join('')}</nav>
<div class="gg-inhalt">${innen}</div>${E && !eins && !breit ? GGWEIN.summe(E, einO()) : ''}${fuss ? `<footer>${fuss}</footer>` : ''}`; // prettier-ignore
    if (h === HTML) return;
    const i = e.querySelector('.gg-inhalt'),
      wo = S.schritt + (eins ? S.seite + S.id : S.karte + S.zeichnung),
      oben = i ? i.scrollTop : 0,
      f = document.activeElement && e.contains(document.activeElement) ? document.activeElement : null,
      fk = f && (f.id ? '#' + f.id : (q => q && `[data-${q[0]}="${q[1]}"]`)(Object.entries(f.dataset)[0]));
    // (the list of ticks is where it was when one comes back from a page of one machine)
    if (e.dataset.wo && e.dataset.wo !== wo) HOCH.set(e.dataset.wo, oben);
    HTML = e.innerHTML = h;
    e.querySelector('.gg-inhalt').scrollTop = e.dataset.wo === wo ? oben : HOCH.get(wo) && !stein ? HOCH.get(wo) : 0;
    e.dataset.wo = wo;
    const q = fk && e.querySelector(fk);
    if (q) q.focus({ preventScroll: true });
  }
  const HOCH = new Map();
  // the board: groove, Swiss edge, smoke, a name – the same board the films show
  function extra(k, an) {
    const B = Object.assign({}, K.Z.B, { rille: k === 'rille' ? an : K.Z.B.rille, unten: k === 'schweizer' ? (an ? 'schweizer' : 'fase') : K.Z.B.unten, holz: k === 'rauch' ? (an ? 'raeucher' : 'eiche') : K.Z.B.holz, gravur: k === 'gravur' ? (an ? 'Ratscher' : '') : K.Z.B.gravur }); // prettier-ignore
    K.Z.B = B;
    K.merke();
    neuRechnen();
    render();
  }
  function groesse(id) {
    M.brett = id;
    merke();
    const { l, b, h } = brett();
    K.Z.B = Object.assign({}, K.Z.B, { l, b, h });
    K.merke();
    neuRechnen();
    render();
  }
  function klick(ev) {
    const o = ev.target.closest('[data-wbo]');
    if (o) return void platz(o.dataset.wbo);
    const f = ev.target.closest('[data-wbf]');
    if (f) return void ((S.falt[f.dataset.wbf] = !S.falt[f.dataset.wbf]), render());
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.wbk) return void (S.E || d.wbk === 'halle' ? schritt(d.wbk) : ohneHalle(d.wbk));
    if (d.wb) return void ((S.schritt = 'halle'), zeige(d.wb));
    if (d.wbst) return void (S.E && (merkVor(), zeige(S.E.W0.id, d.wbst, { bleib: true })));
    if (d.wei) return void karte(d.wei);
    if (d.weum) return void haken(d.weum);
    if (d.wed) return void dachDazu(d.wed);
    if (d.wehat) return void habe(d.wehat);
    if (d.kraft) return void (window.GGFSTROM && window.GGFSTROM.klick(d, S.E.J) && render());
    if (d.wbl) return void ((M.leute = +d.wbl), merke(), render());
    if (d.wbg) return void groesse(d.wbg);
    if (d.wbb) return void (heuteWeg(), sicht(d.wbb));
    if (d.wbe) return void ((S.ebene = d.wbe), render());
    if (d.wbs) return void ((S.spielt = false), etappe(+d.wbs));
    if (d.wbz) return void bauFilm(+d.wbz, false);
    if (d.wbw) return void (M.eigene.splice(+d.wbw, 1), merke(), render());
    const a = d.wba,
      T = {
        zu,
        liste: zurListe,
        haken: () => karte(''),
        heute: () => (GGANSICHT.vorher(), render()),
        nimm,
        zurueck,
        rueck,
        merke: () => merkeStand() && toast('Gespeichert unter „Eure Stände“.', 2600),
        baufilm: () => bauFilm(max(0, S.etappe)),
        spiel: () => spiele(),
        fertig: () => ((S.spielt = false), etappe(-1)),
        schau,
        film: () => film('nah'),
        oben: () => film('oben'),
        rundgang,
        zeichnung: () => ((S.zeichnung = true), (S.karte = ''), zeigeOben(), render()),
        neustellen: neuStellen,
        drehen: () => GGWOBEN.dreh(),
        heim: () => (merkVor(), delete M.hand[wer()][GGWOBEN.S.sel], merke(), zeige(wer(), S.st, { bleib: true })),
        dach: () => ((S.auf = !S.auf), offen(), render()),
        abend: () => abend(),
        balken: () => ((M.balken = !M.balken), merke(), offen(), render()),
        namen: () => ((M.namen = !M.namen), merke(), zeigeOben(), render()),
        einzeln: () => window.GGFERTIGUNG && (inKette(S.E), (S.wieder = { id: S.id, st: S.st }), window.GGFERTIGUNG.zeige(true, S.schritt)), // prettier-ignore
      }[a];
    if (T) T();
  }
  // „Haben wir“: from now on it is part of today (fert/fert_kauf.js stand)
  function habe(id) {
    const an = ticks(S.st),
      da = hat().includes(id);
    K.habe(id, !da);
    // (the ticks stay as they were: what is bought is still ticked)
    M.an = an;
    zeige(wer(), S.st === 'eigen' ? 'eigen' : FBK.name(an, hat()) || 'eigen', { bleib: true });
  }
  const heuteWeg = () => document.body.dataset.ggVorher === '1' && GGANSICHT.vorher(false);
  // a place of the drawing: the view goes before it
  function platz(id) {
    const E = S.E,
      p = E && FWERKST.lageVon(E.W, E.st)[id];
    S.ort = S.ort === id ? '' : id;
    if (p && S.ort) hin({ v: [p[0], p[1], 0.7, 6.4, 46, p[2]] });
    render();
  }
  function schritt(k) {
    k = FRUEHER[k] || k;
    if (!SEITEN.some(q => q[0] === k) || (k !== 'halle' && !S.E)) return false;
    if (S.etappe >= 0) etappe(-1);
    heuteWeg();
    const war = S.schritt;
    Object.assign(S, { schritt: k, spielt: false, ort: '' });
    if (k !== 'einrichten') Object.assign(S, { karte: '', zeichnung: false });
    // (into it from above where one furnishes it, back over the yard for the hall itself; what one has chosen in between stays)
    if ((k === 'einrichten' || k === 'zusehen') && !S.auf) sicht('oben');
    else if (k === 'halle' && war !== 'halle') sicht('hof');
    else offen();
    render();
    return true;
  }
  function zurListe() {
    S.laeuft++;
    Object.assign(S, { seite: 'liste', E: null, id: '', baut: false, auf: false, vor: [] });
    heuteWeg();
    zeigeGrund();
    offen();
    render();
  }
  // the workshop that stands in this draft as it was taken over: ticks, makes, moves, roofs
  function hol(e) {
    const q = e && e.stand;
    if (!q) return;
    if (q.an) Object.assign(M, { an: FBK.sauber(q.an), lieber: obj(q.lieber), var: FVAR.sauber(q.var) });
    if (q.hand) M.hand[e.id] = q.hand;
    else delete M.hand[e.id];
    if (q.dach) M.dach[e.id] = q.dach;
    else delete M.dach[e.id];
  }
  // one of the other pages while no hall is chosen: it shows the one just clicked, the one looked at last, or the roof of today with the garage beside it, with today's machines
  // (V64: also from the row of pages itself – three dead words above five pictures were a riddle)
  function ohneHalle(k, stein) {
    S.schritt = FRUEHER[k] || k;
    const id = [S.id, M.zuletzt].find(q => FWERKST.finde(q)) || 'umzug',
      st =
        M.stufe === 'eigen'
          ? M.an
            ? 'eigen'
            : 'heute'
          : FWERKST.STUFEN.some(s => s.id === M.stufe)
            ? M.stufe
            : 'heute';
    return zeige(id, st).then(() => schritt(k) && stein && karte(stein));
  }
  // k: the page, stein: the page of one machine. (nothing taken over yet: ohneHalle)
  function oeffne(k, stein) {
    const G = rahmen();
    if (!G) return false;
    if (!S.an) {
      if (GGVOR.an) GGVOR.zu();
      S.an = true;
      const e = steht();
      Object.assign(S, { schritt: 'halle', seite: 'liste', id: '', E: null, film: false, auf: false, karte: '', zeichnung: false, vor: [] }); // prettier-ignore
      G.waehle(null);
      if (P.mode === 'top') G.ansicht('vogel', { ganz: true });
      zeigeGrund();
      document.body.dataset.ggwb = '1';
      // (back from „Alle Zahlen“: as one has left it, also what is not taken over yet)
      const w = S.wieder;
      S.wieder = null;
      if (w && FWERKST.finde(w.id)) {
        S.schritt = FRUEHER[k] || k || 'einrichten';
        zeige(w.id, w.st).then(() => schritt(S.schritt));
      }
      // (what stands there already is what one wants to furnish)
      else if (e) {
        hol(e);
        S.schritt = 'einrichten';
        zeige(e.id, e.st).then(() => k && schritt(k) && stein && karte(stein));
      } else if (k && FRUEHER[k] !== 'halle' && k !== 'halle') ohneHalle(k, stein);
    } else if (k && schritt(k) && stein) karte(stein);
    render();
    G.neu();
    return true;
  }
  function zu() {
    if (!S.an) return false;
    S.laeuft++;
    filmAus();
    GGSLICHT.heim(); // V53: day again
    Object.assign(S, { an: false, E: null, baut: false, film: false, etappe: -1, spielt: false, auf: false });
    heuteWeg();
    offen();
    GGVOR.augen(false);
    GGVOR.tor(false);
    GBAU.probe(null);
    document.body.dataset.ggwb = '';
    render();
    const G = rahmen();
    if (G) G.neu();
    return true;
  }
  let dunkel = null; // (V54: the chip „Abend“ follows the clock, whoever has set it)
  KERN.tick(dt => {
    if (!S.an) return;
    if (dunkel !== ABEND.nacht) {
      dunkel = ABEND.nacht;
      leiste();
    }
    if (S.film && !filmAn()) {
      // (it opens with a short fade: only what ran before can have ended)
      S.wart = (S.wart || 0) + dt;
      if (S.lief || S.wart > 4) {
        Object.assign(S, { film: false, lief: false, wart: 0 });
        offen();
        render();
        if (S.art === 'bau' || S.etappe >= 0) sicht('hof');
        else sicht(S.auf ? 'oben' : S.blick);
      }
    } else if (S.film) Object.assign(S, { lief: true, wart: 0 });
    if (!S.spielt) return;
    S.uhr += dt;
    if (S.uhr < 2.6) return;
    S.uhr = 0;
    if (S.etappe >= etappen().length - 1 || S.etappe < 0) {
      S.spielt = false;
      etappe(-1);
    } else etappe(S.etappe + 1);
  }, 'gg/gg_werkbereich');
  for (const k of ['gbau:entwurf', 'gbau:gelesen']) KERN.on(k, () => S.an && !S.selbst && zu());
  KERN.on('gg:modus', d => d && !d.on && zu());
  KERN.on('gg:vorher', () => S.an && render());
  // (in the film one has chosen another view)
  KERN.on('fertigung:kamera', d => S.an && S.film && ((S.vonOben = d.kam === 'oben'), offen()));
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.melde)
      GG.melde({ id: 'ggwb', name: 'Werkstatt', platz: 'links', el: () => S.el, offen: () => S.an && !S.film, zu });
    if (GG.taste) {
      const da = () => S.an && !S.film && !S.baut;
      // Esc: what is chosen, the page of one machine, the drawing, the page of the hall, the window
      GG.taste('escape', () => (GGWOBEN.S.an && GGWOBEN.S.sel ? (GGWOBEN.waehle(''), true) : S.karte || S.zeichnung ? (karte(''), true) : S.schritt !== 'halle' ? schritt('halle') : S.seite === 'blatt' ? (zurListe(), true) : zu()), { wenn: () => S.an && !S.film, fenster: 'ggwb' }); // prettier-ignore
      GG.taste('leertaste', () => (spiele(), true), {
        wenn: () => S.an && !S.film && S.schritt === 'kaufen' && !!S.falt.bauen,
        fenster: 'ggwb',
      });
      GG.taste('z', () => rueck(), { strg: true, wenn: () => da() && S.vor.length > 0 });
      GG.taste('r', () => GGWOBEN.dreh(), { wenn: () => da() && GGWOBEN.S.an && !!GGWOBEN.S.sel });
      for (const k of ['delete', 'backspace']) GG.taste(k, () => (b => !!b && !FBK.finde(b).fest && !!haken(b))(steinVon(GGWOBEN.S.sel)), { wenn: () => da() && GGWOBEN.S.an && !!GGWOBEN.S.sel && S.E.an.includes(steinVon(GGWOBEN.S.sel)) }); // prettier-ignore
    }
    GG.neu();
  });
  return { S, W: FWERKST, oeffne, zu, zeige, schritt, haken, bauart, dachDazu, neuStellen, karte, rueck, nimm, zurueck, merke: merkeStand, etappe, spiele, bauFilm, film, rundgang, schau, blick: sicht, sicht, steht, mitte: wo, drehe, dach: offen, hallen, get an() { return S.an; }, get merk() { return M; } }; // prettier-ignore
})();
window.GGWB = GGWB;
