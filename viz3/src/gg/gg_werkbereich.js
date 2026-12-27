// ===================== V44: the area „Werkstatt“ – choose one, read its plan, watch it being built, work in it (GGWB) =====================
// Falko, 25.12.2026, 13:06: „… ich glaube, es wäre sinnvoll, wenn es für den Werkstattplan und den Aufbau der Werkstatt und Optimierung der Werkstatt sozusagen extra Bereich gäbe, wo ich meine
// Werkstatt Stück für Stück aufbauen kann und optimieren kann. Das ist im Moment noch sehr vertrackt, versteckt … Wahrscheinlich macht es Sinn, erst eine Werkstatt zu planen und dann die
// Fertigung darin zu beobachten in verschiedenen Abstufungen.“ One window, four steps in this order: Auswählen · Hallenplan · Aufbauen · Arbeiten.
//   the workshops, where all of it stands, how the wood goes: fert/fert_werkstatt.js (pure)      how the plan is drawn: fert/fert_werkstatt_bild.js      the steps of building: fert/fert_werkstatt_bau.js
// A workshop is shown in one's own garden, lent (GBAU.probe): nothing is kept until „Das ist unsere Werkstatt“. What stands in its way is moved a little or named. Once it is taken over it is made of
// ordinary things of the planner, so every one of them can be moved, and the film „Vom Block zum Brett“ plays at them. Several states can be kept under a name (Falko: „… eine Variante mal
// abspeichern können, sodass nicht immer die Standardvariante wieder im Garten steht“).
//   GGWB.W: FWERKST   .oeffne(step?)   .zu()   .zeige(id, stage) → a promise   .schritt(k)   .nimm() → take it over   .zurueck() → the workshop of before   .merke(name)   .film()   .S
// Nothing runs while it is closed.
import { $, BASE } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { LAGE } from '../core/gartenrahmen.js';
import { BUILD } from '../core/geo.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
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
import { FBLOCK } from '../fert/fert_block.js';
import { FVORSCHLAG } from '../fert/fert_vorschlag.js';
import { FWERKST } from '../fert/fert_werkstatt.js';
import { FWBILD } from '../fert/fert_werkstatt_bild.js';
import { FWBAU } from '../fert/fert_werkstatt_bau.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGWERK } from './gg_werkstatt.js';
import { GGANSICHT } from './gg_ansicht.js';
import { GGAR } from './gg_ansicht_rein.js';
import { GGVOR } from './gg_vor.js';
export const GGWB = (() => {
  const { max, round, hypot } = Math,
    esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    rund = v => (v < 1000 ? 10 : 100) * round(v / (v < 1000 ? 10 : 100)),
    eur = v => rund(v).toLocaleString('de-DE') + '\u00a0€',
    cent = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€',
    spanne = ([a, b]) => (b < 5 ? 'nichts' : a > b * 0.93 ? `rund ${eur(b)}` : `${eur(a)} bis ${eur(b)}`),
    luft = () => new Promise(r => setTimeout(r, 0)),
    rahmen = () => (window.GG && window.GG.on ? window.GG : null);
  const SCHRITTE = [
    ['waehlen', 'Auswählen'],
    ['plan', 'Hallenplan'],
    ['bauen', 'Aufbauen'],
    ['arbeiten', 'Arbeiten'],
  ];
  // merk: { ziel: boards a year, leute, brett: 'klein' | 'mittel' | 'gross' the size it is reckoned with, steht: { draft's letter: { id, st, ids, best, vor } }, eigene: [{ name, id, st, items, best }] }
  const KS = SAVE.key('pav-gg-werkstatt-v1', {
    owner: 'gg-werkbereich',
    kind: 'json',
    def: null,
    check: v => v === null || (!!v && v.v === 1 && !!v.steht && Array.isArray(v.eigene)),
  });
  const M0 = SAVE.get(KS),
    M = Object.assign({ v: 1, ziel: 1000, leute: 2, brett: 'mittel', steht: {}, eigene: [] }, M0 || { wo: 2 });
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
    schritt: 'waehlen',
    seite: 'liste', // of the first step: the list, or the page of one
    id: '',
    st: 'heute',
    E: null, // what is shown: { id, st, W, items, best, weg, um, plan, F, V, moebel, eur }
    baut: false,
    laeuft: 0,
    etappe: -1, // of the third step: how far it stands (−1: finished)
    spielt: false,
    ort: '', // the place chosen in the plan
    ebene: 'weg', // what the plan shows: 'weg' | 'lager' | 'strom'
    film: false,
    blick: 0,
    el: null,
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
  // what a board takes depends on its size: reckoned with one of the three of the shop, everything else as in „Fertigung“
  const brett = () => FBLOCK.GROESSEN.find(g => g.id === M.brett) || FBLOCK.GROESSEN[1];
  const aufgabe = wege => (({ l, b, h }) => Object.assign(K.E(wege), { B: Object.assign({}, K.Z.B, { l, b, h }) }))(brett()); // prettier-ignore
  // … and the workshop is furnished for all they make: smoked, with a groove; engraved from the router on (a laser they have not got yet: until then its place stays free)
  const alles = (B, st) =>
    Object.assign({}, B, {
      holz: 'raeucher',
      gravur: FWERKST.stufe(st).gruppe === 'b' ? 'Ratscher' : '',
      rille: true,
      unten: 'schweizer',
    });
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
  function stelle(W, st, F, wege) {
    const Q = FWERKST.sachen(W, st, F, wege),
      items = Q.dinge.map(d => {
        const [x, y] = LAGE.nach(d.x, d.y),
          it = { typ: d.typ, x, y, az: LAGE.az(d.w + 90), o: Object.assign({}, d.o), was: d.was };
        if (GBBUDGET.geht(d.typ) && !it.o.stufe) it.o = GBBUDGET.solide(d.typ, it.o);
        return it;
      }),
      moebel = FWERKST.moebel(W, st, F);
    for (const m of moebel) {
      const it = ding(m.d, m.x, m.y, m.w, m.z);
      if (it) items.push(Object.assign(it, { was: 'Einrichtung', wand: true }));
    }
    const best = {};
    const o = LAGE.nach(0, 0),
      m = W.alt ? LAGE.nach(W.alt[0], W.alt[1]) : o;
    best.werkstatt = { dx: m[0] - o[0], dy: m[1] - o[1], da: 0, weg: !W.alt };
    for (const [k, p] of Object.entries(Q.heute)) best[k] = heute(k, p, best.werkstatt);
    best.garage = Object.assign(GBBEST.garVon(-Q.garage[2], LAGE.nach(Q.garage[0], Q.garage[1])), { weg: false, frei: true, neben: Q.neben }, FWERKST.durch(W) && { dock: true }); // prettier-ignore
    for (const k of Object.keys(best)) if (!best[k]) delete best[k];
    return { items, best, moebel };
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
  async function rechne(id, st) {
    const n = ++S.laeuft,
      G = eigen(),
      e = steht(),
      { items: meine, best } = ohne();
    let E;
    if (id.startsWith('eigen:')) {
      const o = M.eigene[+id.slice(6)];
      if (!o) return null;
      E = { id, st: o.st, W: FWERKST.finde(o.id), name: o.name, items: o.items.map(it => JSON.parse(JSON.stringify(it))), best: Object.assign(best, o.best), moebel: [] }; // prettier-ignore
    } else {
      const W = FWERKST.finde(id);
      if (!W) return null;
      E = { id, st, W, name: W.name };
    }
    const W = E.W,
      wege = stufeWege(E.st),
      A = aufgabe(wege),
      B = alles(A.B, E.st),
      F = FVORSCHLAG.folge(B, wege, { E: Object.assign({}, A, { B }) });
    E.F = F;
    E.wege = wege;
    await luft();
    if (n !== S.laeuft) return null;
    if (!E.items) {
      const q = stelle(W, E.st, F, wege);
      Object.assign(E, { items: q.items, moebel: q.moebel, best: Object.assign(best, q.best) });
    }
    // (what an earlier workshop has changed and this one does not touch goes back)
    E.keys = [...new Set([...Object.keys(E.best), ...((e && e.best) || [])])].filter(k => (e && (e.best || []).includes(k)) || JSON.stringify(E.best[k]) !== JSON.stringify((G.best || {})[k])); // prettier-ignore
    const Z = FWERKST.umriss(W).map(r => eck(r)),
      R = platzMachen(meine, Z),
      pfl = pflanzen(),
      stoert = pfl.filter(q => Z.some(z => GBREGELN.inP([q.x, q.y], z)));
    Object.assign(E, { bleibt: R.bleibt, um: R.um, weg: R.weg, pfl: pfl.filter(q => !stoert.includes(q)), pflWeg: stoert }); // prettier-ignore
    if (stoert.length) E.weg.push(stoert.length === 1 ? 'eine Pflanze' : stoert.length + ' Pflanzen');
    await luft();
    if (n !== S.laeuft) return null;
    // its plan and what a board takes there
    E.plan = FWERKST.plan(W, E.st, wege, F);
    const da = W.bau.map(b => FWERKST.lege([-b.o.w / 2, b.o.w / 2, -b.o.d / 2, b.o.d / 2], b.m, b.w)).concat([FWERKST.lege([-2, 2, -2, 2], W.garage, W.garage[2])]); // prettier-ignore
    if (W.alt) da.push(FWERKST.unterstand(W));
    E.A = A;
    E.da = da.map(r => inMuehle(E.plan.P, r));
    E.V = bilanz(E);
    E.eur = kosten(E);
    return E;
  }
  const bilanz = E => {
    const q = A => FVORSCHLAG.bau({ E: A, stufe: E.st, plan: E.plan.plan, F: E.F, wahl: 'noetig', da: E.da, baum: [], vor: null }), // prettier-ignore
      V = q(E.A);
    // (the time for the board they reckon with, the machines for all that stands there)
    return Object.assign(V, { eur: Object.assign({}, V.eur, { geraete: q(Object.assign({}, E.A, { B: alles(E.A.B, E.st) })).eur.geraete }) }); // prettier-ignore
  };
  function neuRechnen() {
    if (!S.E) return;
    S.E.A = aufgabe(S.E.wege);
    S.E.V = bilanz(S.E);
    S.E.eur = kosten(S.E);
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
    SELBST = { holzofen: 260, holzkiste: 0, 'regal-stahl': 35, werkzeugwand: 25, 'regal-faecher': 20, besen: 15, stehleiter: 25, wanduhr: 10 }; // prettier-ignore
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
  function setze(E) {
    let nid = 1 + max(0, ...E.bleibt.map(it => it.id | 0), ...(eigen().items || []).map(it => it.id | 0));
    for (const it of E.items) if (!it.id) it.id = nid++;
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
    const neu = S.id !== id,
      W0 = FWERKST.finde(id);
    st = st || S.st;
    if (W0 && !FWERKST.geht(W0, st)) st = 'schnell';
    Object.assign(S, { id, st, seite: 'blatt', baut: true, etappe: -1, spielt: false, ort: '' });
    if (GGANSICHT.vorher) GGANSICHT.vorher(false);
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
    if (!o.bleib && (neu || S.schritt === 'waehlen')) blick(neu ? 0 : S.blick);
    if (rahmen()) rahmen().neu();
    return true;
  }
  // from where one looks at it: over the yard, into it from above, on foot before its gate, at the garden that stays free
  function blicke() {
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
      { name: 'Vom Hof', v: [m[0], m[1], 0.8, weit * 1.25, 24, az] },
      { name: 'Hinein', v: [m[0], m[1] - 0.5, 0.2, weit * 1.12, 58, az - 6], auf: true },
      { name: 'Zu Fuß', f: [m[0] + 1.2, y1 + 5.2, 184, -4] },
      { name: 'Vom Garten', f: [-0.6, -9.5, 186, -2] },
      { name: 'Von oben', v: [-1, -17, 0, 46, 50, 352] },
    ];
  }
  // the window covers a part of the picture: what one looks at comes to the middle of the rest, and as far away as it takes to fit in there
  function hin(B) {
    const c = $('p-3d').querySelector('canvas'),
      w = c ? c.clientWidth : 0,
      zu = S.el && !S.el.hidden ? S.el.offsetLeft + S.el.offsetWidth : 0;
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
  function blick(i) {
    const B = blicke()[i];
    if (!B) return false;
    if (B.v && i < 2) B.v[5] += drehe(B.v);
    S.blick = i;
    S.auf = !!B.auf;
    if (B.f) GGVOR.augen(true);
    hin(B);
    offen();
    render();
    return true;
  }
  // what has a roof one looks in through: the halls of the draft; the small workshop is today's lean-to
  const hallen = () => [...(GBAU.state.items || []).filter(it => it.typ === 'werkschuppen').map(it => it.id), ...(S.E && S.E.W.alt ? ['alt'] : [])]; // prettier-ignore
  // roof and walls off: in the plan's step, for the look from above, as long as the work is watched
  function offen() {
    // (V49: the film of one's own workshop says itself when one looks in: gg/gg_rundgang_werk.js. Begun from the look from above it had no roof in its first picture)
    const selbst = !!(window.GGRUNDGANG && window.GGRUNDGANG.an),
      auf = !selbst && S.an && !!S.E && S.etappe < 0 && (S.film || S.schritt === 'plan' || (S.schritt === 'waehlen' && S.auf)) && P.mode !== 'walk', // prettier-ignore
      // (a film of the building opens what it needs itself)
      an = auf || (!selbst && S.film && S.art !== 'bau'),
      ids = an ? hallen() : [];
    GGWERK.oeffneDach('werkbereich', ids, true);
    // (V49: the garage belongs to every one of them, to the small one without a hall too)
    if (!selbst) GARAGE.offen(an, an);
    GGVOR.tor(S.an && (an || S.schritt === 'waehlen') && !!S.E);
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
      id: E.id.startsWith('eigen:') ? E.W.id : E.id,
      st: E.st,
      name: E.name,
      ids,
      best: E.keys,
      vor,
      um: E.um.map(({ id, x, y, von }) => ({ id, x, y, von })),
    };
    merke();
    K.Z.stufe = E.st;
    K.merke();
    toast(`${E.name} steht jetzt in Entwurf ${buchstabe()}.`, 3200);
    if (E.id.startsWith('eigen:')) S.id = E.W.id;
    await zeige(S.id, S.st, { bleib: true });
    return true;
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
    Object.assign(S, { seite: 'liste', id: '', E: null, schritt: 'waehlen' });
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
      hin(blicke()[0]);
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
  // „Vom Block zum Brett“ in this workshop
  function film() {
    const F = window.GGFERTIGUNG;
    if (!F || !S.E || S.baut) return false;
    if (S.etappe >= 0) etappe(-1);
    K.Z.stufe = S.E.st;
    K.merke();
    S.film = true;
    S.art = 'film';
    offen();
    render();
    if (!F.block({ stufe: S.E.st })) S.film = false;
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
    const [x, y, , r, , az] = blicke()[0].v;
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
  const stufen = () => `<div class="gv-var" role="group" aria-label="Ausstattung">${FWERKST.STUFEN.map(s => (W => chip('wbst', s.id, s.name, s.id === S.st, W && !FWERKST.geht(W, s.id) ? 'Dafür reicht hier der Platz nicht' : s.satz, W && !FWERKST.geht(W, s.id)))(S.id && FWERKST.finde(S.id))).join('')}</div><p class="gv-vsatz">${esc(FWERKST.stufe(S.st).satz)}</p>`; // prettier-ignore
  const minuten = st => FABLAUF.rechne(aufgabe(stufeWege(st))).m;
  const tage = st => FWERKST.ziel(minuten(st), M.ziel, M.leute).tage;
  const zielZeile = () =>
    `<div class="wb-ziel"><label for="wb-ziel">Bretter im Jahr</label><input id="wb-ziel" type="range" min="50" max="1000" step="50" value="${M.ziel}"><output>${zahl(M.ziel)}</output><span role="group" aria-label="Wie viele arbeiten">${[1, 2, 3].map(n => chip('wbl', n, n === 1 ? 'allein' : 'zu ' + (n === 2 ? 'zweit' : 'dritt'), n === M.leute)).join('')}</span><span role="group" aria-label="Wie groß die Bretter sind">${FBLOCK.GROESSEN.map(g => chip('wbg', g.id, g.nenn, g.id === M.brett, `${g.name}: ${g.nenn} cm, ${g.h / 10} cm dick`.replace('.', ','))).join('')}</span></div>`; // prettier-ignore
  function liste() {
    const e = steht(),
      karte = W =>
        `<button type="button" class="gv-karte" data-wb="${W.id}"><span class="gv-bild"><img src="${esc(BASE)}werk/${W.id}.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span><span><b>${esc(W.name)}</b><small>${e && e.id === W.id ? `<i class="gv-da">${HAKEN}steht in eurem Garten</i>` : esc(W.kurz)}</small></span></button>`; // prettier-ignore
    return `<p class="gv-vorwort">Alle stehen hinten am Südrand, die Garage gehört dazu. Anklicken, und die Werkstatt steht in eurem Garten.</p>
<h5 class="gg-mono">Euer Ziel</h5>${zielZeile()}
<h5 class="gg-mono">Ausstattung</h5>${stufen()}<p class="wb-tage"><b>${zahl(tage(S.st))}</b> Arbeitstage im Jahr, ${zahl(minuten(S.st))} Minuten je Brett</p>
<h5 class="gg-mono">Fertige Werkstätten</h5>${FWERKST.LISTE.map(karte).join('')}
${M.eigene.length ? `<h5 class="gg-mono">Eure Stände</h5>${M.eigene.map((o, i) => `<div class="wb-eigen"><button type="button" class="gg-btn" data-wb="eigen:${i}">${esc(o.name)}</button><button type="button" class="gg-sq sm" data-wbw="${i}" title="Diesen Stand löschen" aria-label="Diesen Stand löschen">${ic('x', 12)}</button></div>`).join('')}` : ''}`; // prettier-ignore
  }
  const zeile = (n, t) => (t ? `<dt>${n}</dt><dd>${t}</dd>` : '');
  function blatt() {
    const E = S.E,
      W = E ? E.W : FWERKST.finde(S.id) || (M.eigene[+S.id.slice(6)] && FWERKST.finde(M.eigene[+S.id.slice(6)].id)),
      vor = document.body.dataset.ggVorher === '1',
      q = E && E.eur,
      wer = E ? [...E.um.map(u => u.name), ...E.weg] : [];
    if (!W) return liste();
    return `<p class="gv-satz">${esc(W.satz)}</p>
<h5 class="gg-mono">Ausstattung</h5>${S.id.startsWith('eigen:') ? `<p class="gv-vsatz">${esc(FWERKST.stufe(S.st).name)}, so wie ihr sie gespeichert habt.</p>` : stufen()}
<h5 class="gg-mono">Ansehen</h5><div class="gv-blicke" role="group" aria-label="Von wo">${blicke().map((b, i) => `<button type="button" class="gg-chip sm${i === S.blick ? ' on' : ''}" data-wbb="${i}" aria-pressed="${i === S.blick}">${ic(b.f ? 'fuss' : 'vogel', 13)}${esc(b.name)}</button>`).join('')}</div>
<div class="wb-zwei"><button type="button" class="gg-btn" data-wba="rundgang" title="Eine Minute vom Leimen bis zum fertigen Brett, mit Stimme. Lässt sich als Datei sichern und verschicken">${SPIEL} Als Film ansehen</button><button type="button" class="gg-btn gv-heute${vor ? ' on' : ''}" data-wba="heute" aria-pressed="${vor}">${ic('eye', 14)}${vor ? 'Wieder mit Werkstatt' : 'So ist es heute'}</button></div>
<ul class="gv-bringt">${W.bringt.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
<dl class="gv-daten">${
      q
        ? zeile('Bauen', `${spanne(q.alles)}<small>Der kleine Wert mit eigenem Holz und gebraucht gekauft, der große alles neu. Garage umsetzen, Boden, Ofen, Regale und Strom sind drin.</small>`) +
          zeile('Geräte', `${spanne(q.geraete)}<small>${esc(FWERKST.stufe(S.st).satz)}</small>`) +
          zeile('Fläche', `${zahl(W.bau.reduce((s, b) => s + b.o.w * b.o.d, 0))} m² und 16 m² Garage`) +
          zeile('Ein Brett', `${zahl(E.V.zeit.m)} Minuten, ${cent(E.V.zeit.eur)} mit eurer Zeit`) +
          zeile('Euer Ziel', `${zahl(M.ziel)} Bretter im Jahr brauchen ${zahl(FWERKST.ziel(E.V.zeit.m, M.ziel, M.leute).tage)} Arbeitstage ${M.leute === 1 ? 'allein' : M.leute === 2 ? 'zu zweit' : 'zu dritt'}`)
        : zeile('Kosten', '…')
    }${zeile('Im Weg', E ? (wer.length ? `${esc([...new Set(wer)].slice(0, 5).join(', '))}<small>${E.um.length ? 'Lose Dinge rücken ein Stück weiter. ' : ''}${E.weg.length ? 'Was keinen Platz findet, kommt aus dem Entwurf.' : ''}</small>` : 'Nichts. Kein Baum muss weg.') : '')}${zeile('Achtung', esc(W.acht))}</dl>`; // prettier-ignore
  }
  function plan() {
    const E = S.E;
    if (!E) return '<p class="gv-vorwort">Such dir zuerst eine Werkstatt aus.</p>';
    const L = FWBILD.liste(E.W, E.st, E.F, E.moebel, S.ebene);
    return `<div class="wb-ebenen" role="group" aria-label="Was der Plan zeigt">${[
      ['weg', 'Weg des Holzes'],
      ['lager', 'Lager und Wände'],
      ['strom', 'Strom, Luft, Wärme'],
    ]
      .map(([k, n]) => chip('wbe', k, n, S.ebene === k))
      .join('')}</div>
<div class="wb-plan">${FWBILD.svg(E.W, E.st, E.plan, E.moebel, { ebene: S.ebene, ort: S.ort })}</div>
<p class="wb-unter">${S.ebene === 'weg' ? `Ein Brett legt hier ${zahl(E.plan.m)} Meter zurück. Klick auf einen Platz, und die Ansicht fliegt hin.` : S.ebene === 'lager' ? 'Was hängt, braucht keinen Boden: Wände und Dach tragen das Lager.' : esc(E.V.strom.satz)}</p>
<ol class="wb-liste">${L.map(q => `<li${q.ort === S.ort && S.ort ? ' class="an"' : ''}><button type="button" data-wbo="${q.ort}"><i>${q.nr || ''}</i><span><b>${esc(q.name)}</b><small>${esc(q.text)}</small></span></button></li>`).join('')}</ol>`; // prettier-ignore
  }
  function bauen() {
    const E = S.E;
    if (!E) return '<p class="gv-vorwort">Such dir zuerst eine Werkstatt aus.</p>';
    const L = etappen(),
      n = L.reduce((s, q) => s + q.tage, 0);
    return `<p class="gv-satz">${esc(E.name)}: rund ${zahl(n)} Tage zu zweit, verteilt auf einen Sommer.</p>
<div class="wb-spiel"><button type="button" class="gg-btn pri" data-wba="baufilm">Beim Aufbau zusehen</button><button type="button" class="gg-btn" data-wba="spiel" title="Nur die Stände, ohne Menschen, einer nach dem anderen">${S.spielt ? 'Anhalten' : 'Im Schnelldurchlauf'}</button></div>
<ol class="wb-etappen">${L.map((q, i) => `<li${i === S.etappe ? ' class="an"' : S.etappe >= 0 && i < S.etappe ? ' class="fertig"' : ''}><button type="button" data-wbs="${i}"><i>${i + 1}</i><span><b>${esc(q.name)}</b><em>${q.tage < 1 ? 'halber Tag' : q.tage === 1 ? '1 Tag' : zahl(q.tage, 1) + ' Tage'}, ${q.leute === 1 ? 'allein' : 'zu ' + ['', '', 'zweit', 'dritt', 'viert'][q.leute]}</em><small>${esc(q.text)}</small></span></button><button type="button" class="wb-zusehen" data-wbz="${i}" title="Nur diesem Schritt zusehen" aria-label="${esc(q.name)}: zusehen">${SPIEL}</button></li>`).join('')}</ol>
${S.etappe >= 0 ? '<button type="button" class="gg-btn gv-heute" data-wba="fertig">Fertig zeigen</button>' : ''}`; // prettier-ignore
  }
  function arbeiten() {
    const E = S.E;
    if (!E) return '<p class="gv-vorwort">Such dir zuerst eine Werkstatt aus.</p>';
    const R = FWERKST.STUFEN.map(s => ({ s, J: FABLAUF.rechne(aufgabe(stufeWege(s.id))) }));
    return `<p class="gv-satz">Hier seht ihr, wie in dieser Halle ein Brett entsteht, von der Platte bis zum Paket.</p>
<button type="button" class="gg-btn acc wb-film" data-wba="film">Vom Block zum Brett ansehen</button>
<button type="button" class="gg-btn wb-film" data-wba="rundgang" title="Das Wichtigste in einer Minute, mit Stimme. Lässt sich als Datei sichern und verschicken">In einer Minute, zum Verschicken</button>
<h5 class="gg-mono">Ausstattung</h5>${S.id.startsWith('eigen:') ? '' : stufen()}
<h5 class="gg-mono">Euer Ziel</h5>${zielZeile()}
<table class="wb-tafel"><thead><tr><th></th>${R.map(q => `<th${q.s.id === S.st ? ' class="an"' : ''}>${esc(q.s.name)}</th>`).join('')}</tr></thead><tbody>
<tr><th>Minuten je Brett</th>${R.map(q => `<td${q.s.id === S.st ? ' class="an"' : ''}>${zahl(q.J.m)}</td>`).join('')}</tr>
<tr><th>Kosten je Brett</th>${R.map(q => `<td${q.s.id === S.st ? ' class="an"' : ''}>${zahl(q.J.kosten.alles)} €</td>`).join('')}</tr>
<tr><th>Tage im Jahr</th>${R.map(q => `<td${q.s.id === S.st ? ' class="an"' : ''}>${zahl(FWERKST.ziel(q.J.m, M.ziel, M.leute).tage)}</td>`).join('')}</tr></tbody></table>
<p class="wb-unter">Gerechnet für ein Brett ${brett().nenn} cm, mit ${zahl(K.Z.satz)} € je Stunde für eure Zeit.</p>
<div class="wb-spiel"><button type="button" class="gg-btn" data-wba="einzeln">Zeiten und Kosten im Einzelnen</button></div>`; // prettier-ignore
  }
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
    e.addEventListener('change', ev => ev.target.id === 'wb-ziel' && merke());
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu']) e.addEventListener(k, q => q.stopPropagation(), { passive: true }); // prettier-ignore
    $('p-3d').appendChild(e);
    return e;
  }
  let HTML = '';
  function render() {
    const e = mache();
    e.hidden = !S.an || S.film;
    if (!S.an) return;
    e.classList.toggle('breit', S.schritt === 'plan');
    const eins = S.schritt === 'waehlen',
      B = eins && S.seite === 'blatt',
      st = steht(),
      da = !!st && !!S.E && st.id === S.id && st.st === S.st,
      innen = !eins ? { plan, bauen, arbeiten }[S.schritt]() : B ? blatt() : liste(),
      fuss = S.baut
        ? '<span class="gv-baut">wird aufgestellt …</span>'
        : S.E && (B || !eins)
          ? da
            ? `<span class="gv-da">${HAKEN}steht im Garten</span><span class="gg-sp"></span><button type="button" class="gg-btn" data-wba="merke" title="So wie sie jetzt dasteht, unter eigenem Namen">Stand speichern</button><button type="button" class="gg-btn" data-wba="zurueck">Wieder weg</button>`
            : `<span class="gg-sp"></span><button type="button" class="gg-btn pri" data-wba="nimm">Das ist unsere Werkstatt</button>`
          : '',
      h = `<header>${B ? `<button type="button" class="gg-sq sm" data-wba="liste" title="Alle Werkstätten" aria-label="Alle Werkstätten">${ic('left', 13)}</button>` : ''}<b>${esc(S.E && (B || !eins) ? S.E.name : 'Werkstatt')}</b><button type="button" class="gg-sq sm" data-wba="zu" title="Schließen (Esc)" aria-label="Schließen">${ic('x', 13)}</button></header>
<nav class="wb-schritte" aria-label="Schritte">${SCHRITTE.map(([k, n], i) => `<button type="button" data-wbk="${k}" aria-current="${k === S.schritt ? 'step' : 'false'}"${!S.E && k !== 'waehlen' ? ' disabled' : ''}><i>${i + 1}</i>${n}</button>`).join('')}</nav>
<div class="gg-inhalt">${innen}</div>${fuss ? `<footer>${fuss}</footer>` : ''}`; // prettier-ignore
    if (h === HTML) return;
    const i = e.querySelector('.gg-inhalt'),
      wo = S.schritt + (eins ? S.seite + S.id : ''),
      gleich = e.dataset.wo === wo,
      oben = i ? i.scrollTop : 0,
      f = document.activeElement && e.contains(document.activeElement) ? document.activeElement : null,
      fk = f && (f.id ? '#' + f.id : (q => q && `[data-${q[0]}="${q[1]}"]`)(Object.entries(f.dataset)[0]));
    HTML = e.innerHTML = h;
    e.dataset.wo = wo;
    e.querySelector('.gg-inhalt').scrollTop = gleich ? oben : 0;
    const q = fk && e.querySelector(fk);
    if (q) q.focus({ preventScroll: true });
  }
  function klick(ev) {
    const o = ev.target.closest('[data-wbo]');
    if (o) return void platz(o.dataset.wbo);
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.wbk) return void schritt(d.wbk);
    if (d.wb) return void ((S.schritt = 'waehlen'), zeige(d.wb));
    if (d.wbst) return void (S.E ? zeige(S.id, d.wbst, { bleib: true }) : ((S.st = d.wbst), render()));
    if (d.wbl) return void ((M.leute = +d.wbl), merke(), render());
    if (d.wbg) return void ((M.brett = d.wbg), merke(), neuRechnen(), render());
    if (d.wbb) return void (heuteWeg(), blick(+d.wbb));
    if (d.wbe) return void ((S.ebene = d.wbe), render());
    if (d.wbs) return void ((S.spielt = false), etappe(+d.wbs));
    if (d.wbz) return void bauFilm(+d.wbz, false);
    if (d.wbw) return void (M.eigene.splice(+d.wbw, 1), merke(), render());
    const a = d.wba;
    if (a === 'zu') zu();
    else if (a === 'liste') zurListe();
    else if (a === 'heute') (GGANSICHT.vorher(), render());
    else if (a === 'nimm') nimm();
    else if (a === 'zurueck') zurueck();
    else if (a === 'merke') merkeStand() && toast('Gespeichert unter „Eure Stände“.', 2600);
    else if (a === 'baufilm') bauFilm(max(0, S.etappe));
    else if (a === 'spiel') spiele();
    else if (a === 'fertig') ((S.spielt = false), etappe(-1));
    else if (a === 'schau') schau();
    else if (a === 'film') film();
    else if (a === 'rundgang') rundgang();
    else if (a === 'einzeln') (zu(), window.GGFERTIGUNG && window.GGFERTIGUNG.zeige(true));
  }
  const heuteWeg = () => document.body.dataset.ggVorher === '1' && GGANSICHT.vorher(false);
  // a place of the plan: the view goes before it
  function platz(id) {
    const E = S.E,
      p = E && FWERKST.lageVon(E.W, E.st)[id];
    S.ort = S.ort === id ? '' : id;
    if (p && S.ort) hin({ v: [p[0], p[1], 0.7, 6.4, 46, p[2]] });
    render();
  }
  function schritt(k) {
    if (!SCHRITTE.some(q => q[0] === k) || (k !== 'waehlen' && !S.E)) return false;
    if (S.etappe >= 0) etappe(-1);
    heuteWeg();
    Object.assign(S, { schritt: k, spielt: false, ort: '' });
    S.auf = false;
    offen();
    render();
    if (S.E) hin(blicke()[k === 'plan' ? 1 : 0]);
    return true;
  }
  function zurListe() {
    S.laeuft++;
    Object.assign(S, { seite: 'liste', E: null, id: '', baut: false });
    heuteWeg();
    zeigeGrund();
    offen();
    render();
  }
  function oeffne(k) {
    const G = rahmen();
    if (!G) return false;
    if (!S.an) {
      if (GGVOR.an) GGVOR.zu();
      S.an = true;
      Object.assign(S, { schritt: 'waehlen', seite: 'liste', id: '', E: null, film: false });
      G.waehle(null);
      if (P.mode === 'top') G.ansicht('vogel', { ganz: true });
      zeigeGrund();
      document.body.dataset.ggwb = '1';
      const e = steht();
      if (e) zeige(e.id, e.st).then(() => k && schritt(k));
    }
    render();
    G.neu();
    return true;
  }
  function zu() {
    if (!S.an) return false;
    S.laeuft++;
    filmAus();
    Object.assign(S, { an: false, E: null, baut: false, film: false, etappe: -1, spielt: false });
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
  KERN.tick(dt => {
    if (!S.an) return;
    if (S.film && !filmAn()) {
      // (it opens with a short fade: only what ran before can have ended)
      S.wart = (S.wart || 0) + dt;
      if (S.lief || S.wart > 4) {
        Object.assign(S, { film: false, lief: false, wart: 0 });
        offen();
        render();
        hin(blicke()[S.schritt === 'bauen' ? 0 : 1]);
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
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.melde)
      GG.melde({ id: 'ggwb', name: 'Werkstatt', platz: 'links', el: () => S.el, offen: () => S.an && !S.film, zu });
    if (GG.taste) {
      GG.taste('escape', () => (S.schritt !== 'waehlen' ? schritt('waehlen') : S.seite === 'blatt' ? (zurListe(), true) : zu()), { wenn: () => S.an && !S.film, fenster: 'ggwb' }); // prettier-ignore
      GG.taste('leertaste', () => (spiele(), true), {
        wenn: () => S.an && !S.film && S.schritt === 'bauen',
        fenster: 'ggwb',
      });
    }
    GG.neu();
  });
  return { S, W: FWERKST, oeffne, zu, zeige, schritt, nimm, zurueck, merke: merkeStand, etappe, spiele, bauFilm, film, rundgang, schau, blick, steht, mitte: wo, drehe, dach: offen, hallen, get an() { return S.an; }, get merk() { return M; } }; // prettier-ignore
})();
window.GGWB = GGWB;
