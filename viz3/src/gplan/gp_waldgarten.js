// ===================== v27-netz: how the plants of a garden live together, what one eats of it, who lives there (GPWALD, pure) =====================
// Falko, 23.12.2026: „… wie die Pflanzen untereinander interagieren, ein Ökosystem bilden können, sich nicht gegenseitig irgendwie Nährstoffe wegnehmen,
// sondern im Gegenteil Nährstoffe zuführen, gegebenenfalls Schatten spenden, Sonne erreichen … Insekten … sonstige Tiere … essbar … mit wenig Aufwand …“
// No window, no DOM, no three; nothing runs before somebody asks (gg/gg_waldgarten.js). What plants give and need: waldgarten.json
// (gp_waldgarten_schema.js says its fields); a plant it does not know is taken from pflanzen.json, `geschaetzt: true`.
//
//   ein = { daten: GPWALD.daten({ pflanzen, regeln, gilden, wald }) or { db, wald },
//           pflanzen: [{ key, id, x, y, alter (years in the ground today), ab? (years until planted), seed? }],
//           bestand:  [{ key, art (gbau/gb_bestand_rein.js ARTEN) | id, x, y, h, r, name? }]        trees of today; missing: site.trees
//           bauten:   [{ key, typ, name?, x, y, az?, o?, P?: outline, arten?: { kind: number }, flaeche?: m² }],
//           site:     GPLAN.site() (boundary, buildings, brook or bach.line, trees, paths, nord),   jahr: 0 … 20 years from today,
//           heute?, wer?, geraete?, gewohnt?: as pflege/pf_aufwand.js takes them,   schatten?: [{ foot, h, k }] further houses }
//   GPWALD.rechne(ein) → {
//     paare:     [{ a, b, wirkung: 'hilft' | 'stoert' | 'neutral', wodurch, staerke: 0 … 1, abstand_m, beide?, satz, grund?, beleg, zaehlt, menge?, klein?, gruppe }]
//                a acts on b; the strongest first; zaehlt false: disputed, it is said and counts in no balance
//                klein: true – too little for a sentence; gruppe: its place in
//     gruppen:   [{ a: [keys], b: [keys], wirkung, wodurch, staerke, satz, beleg, zaehlt, beide?, klein? }]   the same many times, said once
//     je:        { key: { name, stockwerk, alter, naehr: 'satt' | 'knapp' | 'hungert', licht: 'gut' | 'knapp' | 'dunkel', zuhell?, sonne_h (hours on 21 June),
//                  sonne_h_10 (in ten years), n: { braucht, bekommt } (g nitrogen a year for each m² it covers), traegt: 0 … 1, kg, heute?, saetze: […] } }
//     schichten: [{ id, name, stand: 'da' | 'duenn' | 'fehlt', keys, m2, satz }]        eight, from above down
//     luecken:   [{ id, wichtig: 3 … 1, titel, satz, fuellt: [{ id: plant | 'bau:<typ>' | 'ding:<name>', name, n, warum, platz: null }] }]        the most important first
//     essen:     { kg, gegessen, uebrig, anteil: { energie, eiweiss, vitc }, tage, alt_kg (of the trees of today), saft?: { liter, energie } (what the fruit left over would give), monate: [12 × { frisch, lager: [{ id, name, kg }], anteil, kg, teller }],
//                  verlauf: [{ jahr, kg, energie, eiweiss, vitc }] 1 … 20, mehr: [{ satz, id, n }], satz, ohne: [names whose food values are not known],
//                  vorsicht: [{ was, satz }] poison and look-alikes among what grows here (all of them: GPWALD.daten(…).warnungen) }
//     tiere:     [{ id, name, stand: 'wohnt' | 'kommt' | 'fehlt', satz, nuetzt, hat: […], fehlt: [{ satz, id }] }]
//     bluete:    { monate: [12 × { wert, wer: [names] }], luecken: [months] }
//     boden:     { satz, bedeckt: 0 … 1 | null, offen_m2, kompost_l }        arbeit: { std_jahr, std_woche, erst, pflanzen?: { jung, reif } (hours), mon: [12], groesste: [{ name, h }], satz,
//                  selbst: { mehrjaehrig: 0 … 1, satz } | null (does the garden keep itself) }
//     saetze:    { gut: [{ satz, keys }], fehlt: [{ satz, keys, luecke }], kurz } }
//   GPWALD.essen(ein, jahr)          → essen of another year, without the pairs again (the slider)
//   GPWALD.luecken(ein)              → as in rechne, each with a place already
//   GPWALD.platz(ein, id)            → { x, y, sonne_h, satz } the best place for this plant or thing, or null: the plants' adviser has nothing against it
//   GPWALD.plaetze(ein, id, n, o)    → [{ x, y }] for n of them: ground cover spreads under the trees whose soil is open (o: { nahe: [x, y] })
//   GPWALD.vergleiche(vorher, nachher)   two results of rechne → { satz, teile: [{ was, satz, gut }] }
//   GPWALD.pruefe(json, pflanzen)    → { ok, errors, warnings } of waldgarten.json
import { GPMODEL as M } from './gplan_model.js';
import { GPSUN } from './gplan_sun.js';
import { GPJAHRE as J } from './gp_jahre.js';
import { GPJDAT } from './gp_jahre_daten.js';
import { GPEDAT } from './gp_ernte_daten.js';
import { GBBESTREIN } from '../gbau/gb_bestand_rein.js';
import { PFAUF } from '../pflege/pf_aufwand.js';
import { GPWALDSCHEMA as SCH } from './gp_waldgarten_schema.js';
import { GPWALDWORT as T } from './gp_waldgarten_worte.js';
import { GPWALDLICHT as L } from './gp_waldgarten_licht.js';
import { GPWALDESSEN as EB } from './gp_waldgarten_essen.js';
import { GPWALDGRUPPEN as GR } from './gp_waldgarten_gruppen.js';
import { GPWALDTIERE as TI } from './gp_waldgarten_tiere.js';
import { GPWALDLUECKEN as LU } from './gp_waldgarten_luecken.js';
export const GPWALD = (() => {
  const { min, max, PI, hypot, round, acos, sqrt } = Math,
    clamp = (v, a, b) => max(a, min(b, v)),
    r1 = v => round(v * 10) / 10,
    r2 = v => round(v * 100) / 100;
  // ---------------- what the balance of nutrients is reckoned with (rules of thumb of garden and orchard advice; where a number is only assumed it says so) ----------------
  // A square metre of soil gives so much nitrogen in a year; whoever roots there shares it by what he needs – the grass too. Nitrogen stands for all of them:
  // it is what runs short first on loam.
  const N = {
    // g a year for each m² a plant covers itself, by zehrt 0 … 3: herbs and vegetables, trees and shrubs (an orchard gets 40 to 60 kg a hectare)
    kraut: [2, 6, 11, 20],
    holz: [1, 3, 6, 10],
    boden: 8, // what fresh loam gives by itself, g a m²
    gras: 12, // what grass takes where it grows, its roots a hand deep (assumed)
    grasTief: 0.25,
    ankommt: 0.4, // of what a legume takes from the air, so much gets into the soil by leaves, roots and cuttings (assumed)
    laub: { mild: 2.5, sauer: 1, hemmend: 0 }, // g a m² under a grown crown, where the leaves stay (assumed)
    mulch: 4 * 0.4, // g in a kg of fresh cuttings that arrive in the first year
    kompost: 1, // g in a litre of ripe compost that plants get, when it is given every year (assumed: little at first, more with the years)
    kompostM2: 3, // litres a m² and year, more is too much phosphorus
    huhn: 700 * 0.4, // g a hen's dung brings a year, what gets lost taken off
    satt: 0.85,
    knapp: 0.55,
  };
  // what waldgarten.json says about the soil wins (boden: stickstoff_g_m2, bedarf_g_m2 { gemuese, gehoelz }, mulch_g_n_kg, mulch_wirkt, kompost_l_m2, huhn_g_n)
  function saetzeBoden(D) {
    if (D.N) return D.N;
    const b = D.boden,
      q = b.bedarf_g_m2 || {};
    return (D.N = Object.assign({}, N, {
      kraut: q.gemuese || (Array.isArray(q) ? q : N.kraut),
      holz: q.gehoelz || N.holz,
      boden: b.stickstoff_g_m2 || N.boden,
      mulch: b.mulch_g_n_kg ? b.mulch_g_n_kg * (b.mulch_wirkt ?? 0.4) : N.mulch,
      kompostM2: b.kompost_l_m2 || N.kompostM2,
      huhn: b.huhn_g_n ? b.huhn_g_n * 0.4 : N.huhn,
    }));
  }
  const FLUG = 60, // metres a bee carries pollen between two trees for certain
    LICHT = { sonne: 1, halbschatten: 0, schatten: 0 };
  // ---------------- the data ----------------
  const FERTIG = new WeakMap();
  function daten(o) {
    if (!o) return daten({ pflanzen: null });
    if (o.istWald) return o;
    if (FERTIG.has(o)) return FERTIG.get(o);
    const db = o.db || M.index(o),
      wald = o.wald || null,
      arten = (wald && wald.arten) || {},
      vorn = Object.keys(arten).sort((a, b) => b.length - a.length),
      merk = new Map(),
      D = {
        istWald: true,
        db,
        wald,
        boden: { ...((wald && wald.boden) || {}) },
        warnungen: (wald && wald.warnungen) || [],
      };
    // the entry of a plant: its own, that of its kind („apfel“ for apfel-topaz), what pflanzen.json lets one guess
    D.W = id => {
      if (merk.has(id)) return merk.get(id);
      const p = db.byId.get(id),
        k = Object.prototype.hasOwnProperty.call(arten, id) ? id : vorn.find(q => String(id).startsWith(q + '-')),
        roh = ausPflanze(p),
        e = k && arten[k],
        w = e ? Object.assign({}, roh, e, { licht: Object.assign({}, roh.licht, e.licht), geschaetzt: false }) : roh;
      if (e && !e.gibt) w.gibt = roh.gibt;
      if (e && !e.wurzel) w.wurzel = roh.wurzel;
      else if (e) w.wurzel = Object.assign({}, roh.wurzel, e.wurzel);
      merk.set(id, w);
      return w;
    };
    // who is meant by „apfel“, „gattung:Malus“ … → the set of plants
    const wer = new Map();
    D.wer = q => {
      if (!wer.has(q)) wer.set(q, new Set(db.list.filter(p => SCH.trifft(q, p, D.W(p.id))).map(p => p.id)));
      return wer.get(q);
    };
    FERTIG.set(o, D);
    return D;
  }
  const STARK = /^(tomate|zucchini|kuerbis|kartoffel|gruenkohl|kohl|lauch|rhabarber|gurke|sellerie|topinambur|spargel)/;
  function ausPflanze(p) {
    if (!p)
      return {
        stockwerk: 'krone',
        wurzel: { tiefe_m: 1.2, form: 'herz' },
        zehrt: 1,
        gibt: { laub: 'mild' },
        licht: { braucht_h: [0, 0], wirft: 0.85 },
        geschaetzt: true,
      };
    const f = p.funktionen || [],
      l = p.licht || [],
      baum = M.isTree(p),
      hoch = (p.hoehe_m[0] + p.hoehe_m[1]) / 2,
      sw = baum
        ? hoch >= 8
          ? 'krone'
          : 'unterkrone'
        : { strauch: 'strauch', kraut: 'staude', boden: 'boden', wurzel: 'wurzel', kletter: 'kletter' }[p.schicht] ||
          'staude',
      s = l.includes('sonne'),
      sch = l.includes('schatten'),
      gibt = {};
    if (f.includes('stickstoff')) gibt.stickstoff_g_m2 = p.schicht === 'kraut' ? 5 : 6;
    if (f.includes('mulch')) gibt.mulch_kg = 2;
    if (baum || p.schicht === 'strauch')
      gibt.laub = p.laub === 'immergruen' || /^(Quercus|Fagus|Larix)/.test(p.art) ? 'sauer' : 'mild';
    return {
      stockwerk: sw,
      wurzel: {
        tiefe_m: baum
          ? 1.2
          : p.schicht === 'strauch' || p.schicht === 'kletter'
            ? 0.7
            : p.schicht === 'boden'
              ? 0.2
              : 0.35,
        form: baum ? 'herz' : 'flach',
      },
      zehrt: gibt.stickstoff_g_m2 ? 0 : STARK.test(p.id) ? 3 : p.form === 'einjaehrig' || f.includes('ertrag') ? 2 : 1,
      gibt,
      licht: {
        braucht_h: sch && !s ? [0, 2] : sch ? [0.5, 2.5] : s && l.length === 1 ? [4, 6.5] : s ? [3, 5] : [1, 3],
        vertraegt_schatten: sch ? 3 : l.includes('halbschatten') ? 2 : 0,
        wirft: baum ? 0.8 : 0.7,
      },
      bienen:
        p.bluete && f.includes('insekten') ? { pollen: 2, nektar: 2 } : p.bluete ? { pollen: 1, nektar: 0 } : undefined,
      voegel: f.includes('voegel') ? { futter: [9, 10, 11], nest: baum || p.schicht === 'strauch' } : undefined,
      geschaetzt: true,
    };
  }
  // ---------------- the garden as it comes in ----------------
  // trees of today whose kind the list of `arten` does not (yet) link to a plant
  const HEUTEART = {
      apple: 'apfel',
      cherry: 'vogelkirsche',
      alder: 'schwarzerle',
      willow: 'salweide',
      oak: 'stieleiche',
      lime: 'winterlinde',
    },
    HEUTENAME = {
      apple: 'Apfelbaum',
      cherry: 'Kirschbaum',
      alder: 'Erle',
      willow: 'Weide',
      birch: 'Birke',
      spruce: 'Fichte',
      tree: 'Laubbaum',
    };
  const kurz = n => String(n).replace(/\s*\((?!männ|weib).*?\)/, '');
  const ARTEN = GBBESTREIN.ARTEN || {};
  let LETZT = null;
  function stand(ein) {
    const D = daten(ein.daten),
      S = ein.site || {},
      db = D.db,
      P = [],
      sig = [],
      // how the garden lies in its coordinates: the site says so, or the page has set it (gplan/gplan_sun.js)
      nord = Number.isFinite(S.nord) ? S.nord : GPSUN.nord;
    (ein.pflanzen || []).forEach((e, i) => {
      const p = e.p || db.byId.get(e.id);
      if (!p || !Number.isFinite(e.x) || !Number.isFinite(e.y)) return;
      const q = {
        key: String(e.key ?? 'p' + i),
        p,
        w: D.W(p.id),
        x: e.x,
        y: e.y,
        alter: max(0, e.alter ?? e.age ?? 0),
        ab: max(0, e.ab || 0),
        seed: e.seed ?? M.seedOf({ id: p.id, x: e.x, y: e.y }),
        name: kurz(p.name),
      };
      P.push(q);
      sig.push(q.key, p.id, r2(e.x), r2(e.y), q.alter, q.ab);
    });
    const roh =
        ein.bestand ||
        (S.trees || []).map((t, i) => ({ key: 'b:' + i, art: t[4], x: t[0], y: t[1], r: t[2], h: t[3] })),
      B = [];
    roh.forEach((e, i) => {
      if (!Number.isFinite(e.x) || !Number.isFinite(e.y) || !(e.h > 0)) return;
      const A = ARTEN[e.art] || {},
        buch = (D.wald && D.wald.arten) || {},
        id = e.id || A.pflanze || HEUTEART[e.art] || null,
        p = id && (db.byId.get(id) || db.list.find(q => q.id.startsWith(id + '-')) || null),
        // (a birch or a spruce is in no plant list, but waldgarten.json may know what it gives)
        k = [id, e.art].find(q => q && Object.prototype.hasOwnProperty.call(buch, q)),
        w = p ? D.W(p.id) : k ? Object.assign(ausPflanze(null), buch[k]) : ausPflanze(null);
      B.push({
        key: String(e.key ?? 'b:' + i),
        p,
        w,
        x: e.x,
        y: e.y,
        h: e.h,
        r: e.r || e.h * 0.3,
        art: e.art || 'tree',
        name: kurz(e.name || A.name || (p && p.name) || HEUTENAME[e.art] || 'Baum'),
        heute: true,
      });
      sig.push(e.art, id, r2(e.x), r2(e.y), e.h, e.r);
    });
    const X = (ein.bauten || []).map((e, i) => {
      const g = J.flaeche({ typ: e.typ, o: e.o || {} });
      return {
        key: String(e.key ?? e.id ?? 'x' + i),
        typ: e.typ,
        name: e.name || e.typ,
        x: e.x,
        y: e.y,
        az: e.az,
        o: e.o || {},
        P: e.P || null,
        arten: e.arten || null,
        g,
        m2: e.flaeche ?? (g ? g.m2 : 0),
        heute: !!e.heute,
      };
    });
    for (const e of X)
      sig.push(e.key, e.typ, r2(e.x || 0), r2(e.y || 0), r2(e.m2 || 0), e.arten ? JSON.stringify(e.arten) : '');
    const kisten = [
      ...(S.buildings || []).map(b => ({ foot: b.foot, h: b.h || 2.5, k: 1, name: b.name, g: b.g })),
      ...X.map(schatten).filter(Boolean),
      ...(ein.schatten || []),
    ];
    const key =
      sig.join('|') +
      '#' +
      kisten.map(b => r1(b.foot[0][0]) + ',' + r1(b.foot[0][1]) + ',' + b.h).join('|') +
      '#' +
      nord;
    if (LETZT && LETZT.key === key && LETZT.D === D) return Object.assign(LETZT, { ein, S });
    return (LETZT = { key, D, S, P, B, X, kisten, ein, nord, lauf: L.lauf(nord), J: new Map(), E: new Map() });
  }
  // a planned house, a hedge, a wall as a box of its height (the exact roofs: gp_sonnenkarte.js)
  const HAUS =
      /^(laube|pulthaus|kubus|blockhaus|schuppen|sauna|orangerie|anbau-raum|schaeferwagen|jurte|rundhaus|teehaus|fass-sauna|werkschuppen)/,
    WAND = { hecke: 1.8, wildhecke: 2.5, 'hecke-frei': 1.8, sichtschutz: 1.8 };
  function schatten(e) {
    const haus = HAUS.test(e.typ),
      h = haus ? 2.9 : WAND[e.typ] ? +e.o.h || WAND[e.typ] : 0;
    if (!h || !Number.isFinite(e.x)) return null;
    let P = e.P;
    if (!P) {
      const a = (((e.az ?? 90) || 0) * PI) / 180,
        c = Math.sin(a),
        s = Math.cos(a),
        w = (+e.o.w || 3) / 2,
        d = (+e.o.d || 1) / 2;
      P = [
        [-w, -d],
        [w, -d],
        [w, d],
        [-w, d],
      ].map(([lx, ly]) => [e.x + lx * c - ly * s, e.y + lx * s + ly * c]);
    }
    // (a long curved hedge: every third point does)
    if (P.length > 40) P = P.filter((_, i) => i % 3 === 0);
    return { foot: P, h, k: haus ? 1 : 0.85, name: e.name, g: T.art(e.name) };
  }
  // the share two circles have in common, as m²
  function linse(a, b, d) {
    if (d >= a + b) return 0;
    if (d <= Math.abs(a - b)) return PI * min(a, b) ** 2;
    const x = (d * d + a * a - b * b) / (2 * d),
      y = (d * d + b * b - a * a) / (2 * d);
    return (
      a * a * acos(clamp(x / a, -1, 1)) +
      b * b * acos(clamp(y / b, -1, 1)) -
      0.5 * sqrt(max(0, (-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)))
    );
  }
  // ---------------- the garden t years from today: sizes, light, nutrients, who thrives ----------------
  const WURZEL = { flach: 1.6, herz: 1.35, pfahl: 1.1, auslaeufer: 1.5 };
  function jahrgang(Z, t) {
    const da = Z.J.get(t);
    if (da) return da;
    const N = saetzeBoden(Z.D);
    const K = [];
    for (const e of Z.P) {
      const a = e.alter + t - e.ab;
      if (a < 0) continue;
      const s = M.sizeAt(e.p, a, e.seed),
        c = M.crown(e.p, s);
      K.push({
        e,
        key: e.key,
        p: e.p,
        w: e.w,
        x: e.x,
        y: e.y,
        a,
        h: s.h,
        R: s.w / 2,
        f: s.f,
        c,
        z: c.zc,
        baum: M.isTree(e.p),
      });
    }
    const nP = K.length;
    for (const e of Z.B) {
      const g = J.baumHeute(e.art, e.h, t, 'normal'),
        h = e.h * g.h,
        R = e.r * g.b;
      K.push({
        e,
        key: e.key,
        p: e.p,
        w: e.w,
        x: e.x,
        y: e.y,
        a: 30 + t,
        h,
        R,
        f: 1,
        c: { zc: h * 0.65, a: h * 0.32, r: R },
        z: h * 0.65,
        baum: h > 3,
        heute: true,
      });
    }
    for (const k of K) {
      const u = k.w.wurzel || {},
        z = k.w.zehrt ?? 1;
      k.holz = k.heute || k.baum || k.w.stockwerk === 'strauch' || k.w.stockwerk === 'kletter';
      k.tiefe = (u.tiefe_m || 0.4) * (0.4 + 0.6 * k.f);
      k.Rw = max(0.15, k.R * (WURZEL[u.form] || 1.35) + 0.05);
      k.A = PI * k.Rw * k.Rw;
      k.eigen = max(k.holz ? 0.4 : 0.03, PI * k.R * k.R);
      k.je = max(1, (k.holz ? N.holz : N.kraut)[z] ?? 6);
      k.bedarf = k.je * k.eigen;
      k.dicht = k.bedarf / k.A;
      k.sammelt = ((k.w.gibt || {}).stickstoff_g_m2 || 0) > 0;
      // how far it covers the ground: what makes runners closes the gaps round it by itself, some fifteen centimetres a year (own estimate)
      k.weit =
        k.R * 1.1 + 0.05 + (!k.holz && u.form === 'auslaeufer' && k.p.form !== 'einjaehrig' ? min(0.6, 0.15 * k.a) : 0);
      k.teilt = 1; // how many times its own need roots in its soil
      k.von = [];
      k.weg = [];
    }
    // light: who is at least knee high stands in it
    const kron = [];
    K.forEach(k => {
      k.kr = -1;
      if (k.h < 0.35) return;
      k.kr = kron.length;
      kron.push({
        x: k.x,
        y: k.y,
        zc: k.c.zc,
        a: max(0.05, k.c.a),
        r: max(0.05, k.c.r),
        k: clamp((k.w.licht && k.w.licht.wirft) ?? 0.85, 0, 1) * (0.6 + 0.4 * k.f),
        von: k,
      });
    });
    const essbeete = Z.X.filter(isstDaraus),
      orte = [
        ...K.slice(0, nP).map(k => ({ x: k.x, y: k.y, z: k.z, selbst: k.kr })),
        ...essbeete.map(b => ({ ...mitte(b), z: 0.3 })),
      ],
      H = L.stunden(orte, kron, Z.kisten, Z.lauf);
    // roots: a plant's soil is shared with everybody who roots at the same depth there, by what each needs
    const boden = N.boden,
      gibt = [];
    for (let i = 0; i < K.length; i++) {
      const a = K[i];
      for (let j = i + 1; j < K.length; j++) {
        const b = K[j];
        if (a.heute && b.heute) continue;
        const d = hypot(a.x - b.x, a.y - b.y);
        if (d < a.Rw + b.Rw) {
          const S = linse(a.Rw, b.Rw, d),
            gleich = 1 - Math.abs(a.tiefe - b.tiefe) / max(a.tiefe, b.tiefe);
          if (S > 0.002 && gleich > 0) {
            const u = ((S / a.A) * gleich * b.dicht) / a.dicht,
              v = ((S / b.A) * gleich * a.dicht) / b.dicht;
            a.weg.push([b, u]);
            b.weg.push([a, v]);
            a.teilt += u;
            b.teilt += v;
          }
        }
        bringt(a, b, d);
        bringt(b, a, d);
      }
    }
    // what a legume and the fallen leaves of a taller one bring into b's soil (g a year)
    function bringt(a, b, d) {
      if (b.heute) return;
      const G = a.w.gibt || {};
      if (a.sammelt) {
        const rho = a.R * 1.5 + 1;
        if (d < rho + b.Rw && !b.sammelt)
          gibt.push([
            a,
            b,
            'stickstoff',
            ((G.stickstoff_g_m2 * a.R * a.R * N.ankommt) / (rho * rho)) * linse(rho, b.Rw, d),
          ]);
      } else if (G.laub && a.h > 1.5 && b.h < a.h * 0.8 && d < a.R + b.Rw)
        gibt.push([a, b, 'boden', N.laub[G.laub] * a.f * linse(a.R, b.Rw, d)]);
    }
    // the grass: everywhere round a plant where no bed, no path and no other plant covers the ground
    const nP1 = K.slice(0, nP),
      deck = nP1.filter(k => !k.baum),
      bett = Z.X.filter(e => e.P && !(e.g && (e.g.art === 'rasen' || e.g.art === 'wiese'))).map(e => e.P);
    for (const k of nP1) {
      let g = 0;
      const n = 14,
        r0 = k.holz ? 0.25 : k.R,
        r1w = max(k.Rw, r0 + 0.15),
        nah = deck.filter(q => q !== k && Math.abs(q.x - k.x) < r1w + q.weit && Math.abs(q.y - k.y) < r1w + q.weit);
      for (let i = 0; i < n; i++) {
        const r = sqrt(r0 * r0 + ((r1w * r1w - r0 * r0) * (i + 0.5)) / n),
          w = i * 2.39996,
          x = k.x + Math.cos(w) * r,
          y = k.y + Math.sin(w) * r;
        if (!nah.some(q => (q.x - x) ** 2 + (q.y - y) ** 2 < q.weit * q.weit) && !bett.some(P => inP(P, x, y))) g++;
      }
      k.gras = g / n;
      const gleich = 1 - Math.abs(k.tiefe - N.grasTief) / max(k.tiefe, N.grasTief);
      k.wieGras = (k.gras * gleich * N.gras) / k.dicht;
      k.teilt += k.wieGras;
      k.grund = (boden * k.A * (0.85 + 0.25 * min(2, k.tiefe))) / k.teilt;
      k.bekommt = k.grund;
    }
    for (const [a, b, was, g] of gibt) {
      const q = g / b.teilt;
      if (q < b.bedarf * 0.002) continue;
      b.von.push([a, was, q]);
      b.bekommt += q;
    }
    // cuttings of comfrey are laid where they are needed most within three steps; they lie on the grass there and keep it down
    for (const a of nP1) {
      const kg = a.w.gibt && a.w.gibt.mulch_kg;
      if (!kg || a.sammelt || a.w.stockwerk === 'krone') continue;
      let best = null,
        bw = 0;
      for (const b of nP1) {
        // (a wild rose does without; what is cut from a hazel goes to the fruit)
        if (b === a || b.sammelt || (b.w.zehrt ?? 1) < (a.holz ? 2 : 1) || (b.w.gibt && b.w.gibt.mulch_kg)) continue;
        const d = hypot(a.x - b.x, a.y - b.y);
        if (d > 3 + b.R) continue;
        const v = (b.je * (b.holz ? 2 : 1)) / (1 + 0.4 * max(0, d - b.R));
        if (v > bw) [best, bw] = [b, v];
      }
      if (!best) continue;
      const q = kg * a.f * N.mulch;
      best.von.push([a, 'mulch', q]);
      best.bekommt += q;
    }
    const bed = beete(Z, t);
    for (let i = 0; i < nP; i++) {
      const k = K[i];
      k.sonne = H.h[i];
      k.nimmt = j => (j >= 0 ? H.nimmt(i, j) : 0);
      k.haus = Z.kisten.map((b, j) => [b, H.nimmt(i, kron.length + j)]).filter(q => q[1] >= 0.7);
    }
    // compost and the hens' dung: beds and high feeders first, then whoever lacks most
    const huhn = Z.X.some(e => e.typ === 'pf-huehner');
    let topf = kompost(Z, t, N);
    const topf0 = topf;
    for (const b of bed) {
      const g = min(topf, b.m2 * max(0, min(N.kompostM2 * N.kompost + (huhn ? 6 : 0), N.kraut[3] * 0.75 - boden)));
      topf -= g;
      b.bekommt = boden + (b.m2 ? g / b.m2 : 0);
    }
    const arm = nP1
      .filter(k => !k.sammelt && k.bekommt < k.bedarf * N.satt)
      .sort((a, b) => a.bekommt / a.bedarf - b.bekommt / b.bedarf);
    for (const k of arm) {
      k.fehlt = k.bedarf - k.bekommt;
      // (never more than a bed can take: what a high feeder lacks then has to come from horn meal, hens or legumes)
      const g = min(topf, k.fehlt, max(0.5, k.eigen) * (N.kompostM2 * N.kompost + (huhn ? 6 : 0)));
      topf -= g;
      k.kompost = g;
      k.bekommt += g;
    }
    for (let i = 0; i < nP; i++) {
      const k = K[i],
        q = k.bekommt / k.bedarf,
        [mind, gut] = (k.w.licht && k.w.licht.braucht_h) || [0, 0];
      k.naehr = k.sammelt || q >= N.satt ? 'satt' : q >= N.knapp ? 'knapp' : 'hungert';
      k.licht = k.sonne >= gut * 0.9 ? 'gut' : k.sonne >= mind ? 'knapp' : 'dunkel';
      const nurSchatten = !(k.p.licht || []).some(l => LICHT[l]);
      k.zuhell = nurSchatten && k.sonne > max(6, gut * 2);
      k.partner = befruchtet(K, k);
      // (in this valley the blossom of the early ones freezes in some springs: reckoned with seven years out of ten)
      k.frost = !!(k.holz && k.p.bluete && k.p.bluete.spaetfrost === 'hoch');
      k.traegt =
        hell(k.sonne, mind, gut) *
        { satt: 1, knapp: 0.85, hungert: 0.6 }[k.naehr] *
        (k.partner ? k.partner.k : 1) *
        (k.frost ? 0.7 : 1);
    }
    const bettH = new Map(essbeete.map((b, i) => [b.key, H.h[nP + i]])),
      R = { t, K, nP, kron, bed, bettH, kompost: topf0, rest: topf };
    if (Z.J.size > 24) Z.J.clear();
    Z.J.set(t, R);
    return R;
  }
  // how much of its fruit a plant bears with so many hours of sun
  const hell = (h, mind, gut) =>
    h >= gut * 0.9
      ? 1
      : h >= mind
        ? 0.5 + (0.5 * (h - mind)) / max(0.1, gut - mind)
        : max(0.1, (0.5 * h) / max(0.1, mind));
  // the beds one eats from (a glass house stands in its own light) …
  const isstDaraus = b =>
      b.typ !== 'gewaechshaus' &&
      Number.isFinite(b.x) &&
      !!((b.g && b.g.art === 'gemuese') || (b.arten && KUECHE.test(b.o.pflanzung))),
    mitte = b =>
      b.P && b.P.length > 2
        ? { x: b.P.reduce((s, p) => s + p[0], 0) / b.P.length, y: b.P.reduce((s, p) => s + p[1], 0) / b.P.length }
        : { x: b.x, y: b.y },
    // … and the sun vegetables want, hours on 21 June: the least, enough
    GEMUESE_H = [4, 7];
  // pollination: null – it needs nobody; { k: what is left without, wer: node, d }
  function befruchtet(K, k) {
    const b = k.p.befruchtung;
    if (!b || b.selbstfruchtbar === 'ja') return null;
    // (of a kind with male and female plants only the one the list names will do)
    const B = b.befruchter || [],
      getrennt = /weiblich|männlich/.test(k.p.name),
      selbst = !k.p.sorte || B.includes(k.p.id);
    let best = null,
      bd = FLUG;
    for (const q of K) {
      if (q === k || !q.p) continue;
      const passt =
        B.includes(q.p.id) || (!getrennt && q.p.art === k.p.art && (q.heute || q.p.id !== k.p.id || selbst));
      if (!passt || (q.a < 3 && !q.heute && k.a >= 3)) continue;
      const d = hypot(q.x - k.x, q.y - k.y);
      if (d <= bd) [best, bd] = [q, d];
    }
    if (best) return { k: 1, wer: best, d: bd, muss: b.selbstfruchtbar === 'nein' };
    return { k: b.selbstfruchtbar === 'nein' ? 0.1 : 0.65, wer: null, muss: b.selbstfruchtbar === 'nein' };
  }
  // vegetable beds, and what they carry
  const beete = (Z, t) => Z.X.filter(e => e.g && e.g.art === 'gemuese').map(e => ({ e, m2: e.m2, t }));
  function kompost(Z, t, N) {
    let g = 0;
    for (const e of Z.X) {
      if (e.typ === 'kompost') g += 350 * max(1, round(+e.o.w || 1)) * N.kompost;
      else if (e.typ === 'pf-trommel') g += 120 * N.kompost;
      else if (e.typ === 'pf-huehner') g += 4 * N.huhn;
    }
    return t < 1 ? g * 0.5 : g;
  }
  // ---------------- who helps whom, who is in whose way ----------------
  const name = (a, b) => (a.e.name === b.e.name ? voll(a) : a.e.name),
    KLEIN = 0.05; // nitrogen below this share of what a plant needs is worth no sentence
  function paare(Z, G) {
    const out = [],
      { K, nP } = G,
      D = Z.D,
      dazu = (a, b, wirkung, wodurch, staerke, satz, x = {}) => {
        if (staerke < 0.03) return;
        out.push(
          Object.assign(
            {
              a: a.key,
              b: b.key,
              wirkung,
              wodurch,
              staerke: r2(clamp(staerke, 0.03, 1)),
              abstand_m: r1(hypot(a.x - b.x, a.y - b.y)),
              satz,
              beleg: 'gut',
              zaehlt: true,
            },
            x
          )
        );
      };
    for (let i = 0; i < nP; i++) {
      const b = K[i],
        [, gut] = (b.w.licht && b.w.licht.braucht_h) || [0, 0],
        // (a handful of chives is soon fed: what a tree gets counts more)
        gross = 0.25 + 0.75 * sqrt(min(1, b.eigen));
      // food for the roots
      for (const [a, was, g] of b.von) {
        const q = g / b.bedarf;
        if (was === 'stickstoff' && q >= 0.005)
          dazu(
            a,
            b,
            'hilft',
            'stickstoff',
            max(0.04, min(1, q * 3) * gross),
            `${T.gross(T.der(name(a, b)))} gibt ${T.dem(name(b, a))} Stickstoff: ${g >= 0.1 ? viel(g) + ' g im Jahr, ' : ''}${T.prozent(min(1, q))} dessen, was ${T.er(b.e.name)} braucht.`,
            // (too little: a thin line, no sentence of its own)
            Object.assign({ art: 'stickstoff', menge: r2(g) }, q < KLEIN ? { klein: true } : {})
          );
        else if (was === 'mulch')
          dazu(
            a,
            b,
            'hilft',
            'mulch',
            min(a.holz ? 0.4 : 0.8, q * 3) * gross,
            a.holz
              ? `Was man ${T.dem(name(a, b))} abschneidet, unter ${T.den(name(b, a))} gelegt, hält den Boden feucht und gibt ${viel(g)} g Stickstoff im Jahr.`
              : `Zwei- bis dreimal im Jahr geschnitten und unter ${T.den(name(b, a))} gelegt, hält ${T.der(name(a, b))} den Boden feucht und gibt ${viel(g)} g Stickstoff im Jahr.`,
            { art: 'mulch', menge: r2(g) }
          );
        else if (was === 'boden' && q >= 0.04 && !b.sammelt)
          dazu(
            a,
            b,
            'hilft',
            'boden',
            (0.15 + min(0.5, q)) * gross,
            `Das Laub ${T.des(name(a, b))} bleibt liegen: Es hält den Boden feucht und düngt ${T.den(name(b, a))}.`,
            { art: 'boden' }
          );
      }
      // light: who takes at least three quarters of an hour from one that has too little; who gives the shade one likes
      const mag = !(b.p.licht || []).some(l => LICHT[l]);
      for (const a of K) {
        if (a === b || a.kr < 0) continue;
        const h = b.nimmt(a.kr);
        if (h < 0.75 || normal(a, b)) continue;
        if (b.licht !== 'gut')
          dazu(
            a,
            b,
            'stoert',
            'licht',
            h / 4,
            `${T.gross(wer(a, b))} nimmt ${T.dem(name(b, a))} im Juni rund ${T.stunden(h)} Sonne am Tag. ${T.gross(T.ihm(b.e.name))} bleiben ${T.stunden(b.sonne)}, gut wären ${T.zahl(gut)}.`,
            { art: 'licht', menge: r1(h) }
          );
        else if (mag)
          dazu(
            a,
            b,
            'hilft',
            'schatten',
            h / 6,
            `${T.gross(T.der(name(a, b)))} gibt ${T.dem(name(b, a))} den Schatten, den ${T.er(b.e.name)} mag.`,
            { art: 'schatten', menge: r1(h) }
          );
      }
      // the same soil: said where it is short, and not of the neighbour in the same bed – unless they stand closer than their kind wants
      if (b.naehr !== 'satt')
        for (const [a, u] of b.weg) {
          const q = u / b.teilt;
          if (q < 0.1 || normal(a, b)) continue;
          if (a.p && b.p && a.p.id === b.p.id)
            dazu(
              a,
              b,
              'stoert',
              'wurzelraum',
              q * 1.8,
              `Zu eng: ${T.gross(wer(a, b))} steht nur ${T.zahl(hypot(a.x - b.x, a.y - b.y), 1)} m entfernt, ausgewachsen braucht jede Pflanze etwa ${T.zahl(M.finalSize(b.p).w, 1)} m.`,
              { art: 'eng', menge: r1(M.finalSize(b.p).w) }
            );
          else
            dazu(
              a,
              b,
              'stoert',
              'wurzelraum',
              q * 1.8,
              `${T.gross(wer(a, b))} wurzelt gleich tief im selben Boden und nimmt ${T.dem(b.e.name)} ${q > 0.35 ? 'viele' : 'einen Teil der'} Nährstoffe.`,
              { art: 'wurzelraum' }
            );
        }
      // pollen
      const f = b.partner;
      if (f && f.wer) {
        const a = f.wer,
          beide = !!(a.partner && a.partner.wer === b),
          d = T.zahl(max(1, f.d), 0);
        if (!(beide && out.some(e => e.wodurch === 'befruchter' && e.a === b.key && e.b === a.key)))
          dazu(
            a,
            b,
            'hilft',
            'befruchter',
            (f.muss ? 1 : 0.6) * (f.d <= 30 ? 1 : 1 - (0.5 * (f.d - 30)) / 30),
            a.heute
              ? `${{ m: 'Der', f: 'Die', n: 'Das' }[T.art(a.e.name)]} alte ${a.e.name} in ${d} m Entfernung befruchtet ${T.den(voll(b))}: So ${f.muss ? 'gibt es überhaupt Früchte' : 'trägt ' + T.er(b.e.name) + ' mehr'}.`
              : a.p && a.p.id === b.p.id
                ? `${{ m: 'Der', f: 'Die', n: 'Das' }[T.art(a.e.name)]} zweite ${a.e.name} in ${d} m Entfernung bestäubt ${{ m: 'diesen', f: 'diese', n: 'dieses' }[T.art(b.e.name)]}: So ${f.muss ? 'gibt es überhaupt Früchte' : 'tragen beide mehr'}.`
                : beide
                  ? `${T.gross(T.der(voll(a)))} und ${T.der(voll(b))} befruchten sich gegenseitig, die Bienen fliegen die ${d} m.`
                  : `${T.gross(T.der(voll(a)))} befruchtet ${T.den(voll(b))}, die Bienen fliegen die ${d} m.`,
            Object.assign({ art: 'befruchter', muss: !!f.muss }, beide ? { beide: true } : {})
          );
      }
      // the west wind: a grown shrub or tree on that side, for one that suffers from it
      if (b.w.wind === 'empfindlich')
        for (const a of K) {
          if (a === b || a.w.wind !== 'schuetzt' || a.h < b.h * 0.8 || a.h < 1.2) continue;
          const dx = a.x - b.x,
            dy = a.y - b.y,
            d = hypot(dx, dy);
          if (d > a.h * 8 || d < 0.5 || westlich(Z.nord, dx, dy) < 0.55) continue;
          dazu(
            a,
            b,
            'hilft',
            'wind',
            0.45,
            `${T.gross(T.der(name(a, b)))} steht im Westen und nimmt ${T.dem(name(b, a))} den Wind.`,
            { art: 'wind' }
          );
        }
    }
    // ---- what books and trials say: waldgarten.json beziehungen, hemmt; pflanzen.json unvertraeglich, partner ----
    const nach = new Map();
    for (const k of K) if (k.p) (nach.get(k.p.id) || nach.set(k.p.id, []).get(k.p.id)).push(k);
    const alle = S => [...S].flatMap(id => nach.get(id) || []),
      schon = new Set();
    const buch = (A, Bq, r, mach) => {
      for (const a of A)
        for (const b of Bq) {
          if (a === b || (a.heute && b.heute)) continue;
          const d = hypot(a.x - b.x, a.y - b.y),
            weit = r === null ? max(a.Rw, 1) + b.R * 0.3 : r;
          if (d <= weit) mach(a, b, d, weit);
        }
    };
    const NAH = new Set(['licht', 'schatten', 'wurzelraum', 'hemmstoff', 'boden']);
    for (const z of (D.wald && D.wald.beziehungen) || []) {
      if (z.a === 'rasen' || z.b === 'rasen' || z.wodurch === 'stickstoff' || z.wodurch === 'befruchter') continue; // (reckoned above, from the distances)
      const A = alle(D.wer(z.a)),
        // (what helps „Gemüse“ or „Beeren“ is no news for a phlox or a willow that happens to stand in the same storey)
        nurEssbar = /^\w+:/.test(z.b) && /Gemüse|Beere/.test(z.satz),
        Bq = A.length ? alle(D.wer(z.b)).filter(k => !nurEssbar || (k.w.isst || []).length) : [];
      if (!Bq.length) continue;
      const nah = new Map();
      buch(A, Bq, z.radius_m ?? null, (a, b, d, weit) => {
        // (the wind comes from the west)
        if (z.wodurch === 'wind' && (westlich(Z.nord, a.x - b.x, a.y - b.y) < 0.5 || a.h < b.h * 0.6)) return;
        // (an „alte Walnuss“ wurzelt acht Meter weit, a young one as far as its roots are by now)
        if (a.holz && NAH.has(z.wodurch) && d > max(1, a.Rw + 0.5)) return;
        const q = nah.get(b);
        if (!q || d < q[1]) nah.set(b, [a, d, weit]);
      });
      for (const [b, [a, d, weit]] of nah) {
        const s = a.key + '>' + b.key + ':' + z.wodurch;
        if (schon.has(s) || (z.beide && schon.has(b.key + '>' + a.key + ':' + z.wodurch))) continue;
        schon.add(s);
        dazu(
          a,
          b,
          z.wirkung,
          z.wodurch,
          (z.beleg === 'gut' ? 0.8 : z.beleg === 'erfahrung' ? 0.5 : 0.25) *
            (z.wodurch === 'krankheit' ? 0.6 : 1) *
            (1 - (0.5 * d) / max(0.5, weit)),
          z.beleg === 'umstritten' && !/umstritten|belegt|versuch|widersprüchlich/i.test(z.satz)
            ? z.satz.replace(/[.!]\s*$/, '') + ' – das ist umstritten.'
            : z.satz,
          {
            beleg: z.beleg,
            zaehlt: z.beleg !== 'umstritten' && z.wirkung !== 'neutral',
            ...(z.grund ? { grund: z.grund } : {}),
            ...(z.beide ? { beide: true } : {}),
            ...(z.quellen ? { quellen: z.quellen } : {}),
          }
        );
      }
    }
    for (const a of K) {
      const g = a.w.grund,
        U = [
          ...(a.w.hemmt || []).map(m => ({ wen: m, r: null, grund: g })),
          // (where waldgarten.json knows a plant, its sentences above are the newer word)
          ...((a.w.geschaetzt && a.p && a.p.unvertraeglich) || []).map(u => ({
            wen: u.mit,
            r: u.radius_m ?? null,
            grund: u.grund,
          })),
        ];
      for (const u of U)
        for (const b of u.wen === '*' ? K.slice(0, nP) : alle(D.wer(u.wen))) {
          if (a === b || (a.heute && b.heute)) continue;
          // (a tree that is told to bear it is not told off: johannisbeere under the walnut)
          if (u.wen === '*' && ((a.p && a.p.partner) || []).some(q => D.wer(q.mit).has(b.p && b.p.id))) continue;
          const d = hypot(a.x - b.x, a.y - b.y),
            // it reaches as far as the crown and the roots by now, at most as far as the book says
            weit = min(u.r ?? 99, max(1, a.R * 1.4)),
            s = a.key + '>' + b.key + ':hemmstoff';
          if (d > weit || schon.has(s)) continue;
          schon.add(s);
          dazu(
            a,
            b,
            'stoert',
            'hemmstoff',
            0.9 * (1 - (0.4 * d) / weit),
            `${T.gross(T.der(name(a, b)))} bremst ${T.den(name(b, a))}: ${erster(u.grund)}`,
            { art: 'hemmstoff', weil: erster(u.grund), grund: u.grund }
          );
          b.gehemmt = max(b.gehemmt || 0, 1 - d / (weit * 1.5));
        }
      for (const q of (a.w.geschaetzt && a.p && a.p.partner) || []) {
        if (/stickstoff|mulch/i.test(q.grund)) continue; // (reckoned above)
        const offen = /nicht (durch|belegt)|soll|Erfahrungswert|angeblich/i.test(q.grund);
        for (const b of alle(D.wer(q.mit))) {
          const s = a.key + '>' + b.key + ':abwehr',
            d = hypot(a.x - b.x, a.y - b.y);
          if (a === b || schon.has(s) || schon.has(b.key + '>' + a.key + ':abwehr') || d > max(a.R, b.R) + 1) continue;
          schon.add(s);
          dazu(
            a,
            b,
            'hilft',
            'abwehr',
            offen ? 0.2 : 0.4,
            `${T.gross(T.der(name(a, b)))} und ${T.der(name(b, a))}: ${q.grund.replace(/[.!]\s*$/, '')}${offen ? ' – das ist umstritten' : ''}.`,
            { beleg: offen ? 'umstritten' : 'erfahrung', zaehlt: !offen }
          );
        }
      }
    }
    // ---- one after the other: what blooms just before keeps the bumblebees near until the turn of this one comes (experience; the nearest says it) ----
    const futter = k => ((k.w.bienen || {}).pollen || 0) + ((k.w.bienen || {}).nektar || 0),
      besucht = new Set(out.filter(q => q.wodurch === 'bestaeubung' && q.wirkung === 'hilft').map(q => q.b));
    for (const b of K.slice(0, nP)) {
      const m = b.p.bluete && b.p.bluete.monate[0];
      if (
        !m ||
        besucht.has(b.key) ||
        !(b.w.isst || []).length ||
        !(b.p.funktionen || []).includes('ertrag') ||
        futter(b) < 3
      )
        continue;
      let a = null,
        da = 12;
      for (const k of K) {
        const t = k.p && k.p.name !== b.p.name && k.p.bluete && futter(k) >= 4 && k.p.bluete.monate,
          d = t && t[0] < m && t[1] >= m - 1 ? hypot(k.x - b.x, k.y - b.y) : 99;
        if (d < da) [a, da] = [k, d];
      }
      if (a)
        dazu(
          a,
          b,
          'hilft',
          'bestaeubung',
          0.3 * (1 - da / 24),
          `${T.gross(T.der(name(a, b)))} blüht vor ${T.dem(name(b, a))} und hält Hummeln und Wildbienen am Ort.`,
          { beleg: 'erfahrung' }
        );
    }
    const N = new Map(K.map(k => [k.key, { kurz: k.e.name, voll: voll(k) }]));
    let L2 = out.sort((p, q) => q.zaehlt - p.zaehlt || q.staerke - p.staerke);
    // not more lines than one can look at: the strongest eight of each plant, and whatever harms it
    const zahl = new Map();
    L2 = L2.filter(p => {
      const n = (zahl.get(p.b) || 0) + 1;
      zahl.set(p.b, n);
      return n <= 8 || p.wirkung === 'stoert';
    });
    const gruppen = GR.bilde(L2, N);
    // (what only the groups need does not go out)
    for (const p of L2) for (const k of ['art', 'weil', 'muss']) delete p[k];
    return { paare: L2, gruppen, N };
  }
  // two of a kind at the distance their kind wants: a bed, no quarrel
  const normal = (a, b) =>
    !!(a.p && b.p && a.p.id === b.p.id && !a.heute) && hypot(a.x - b.x, a.y - b.y) >= M.finalSize(b.p).w * 0.6;
  const voll = a => (a.p && a.p.sorte && !a.heute ? kurz(M.fullName(a.p)) : a.e.name),
    // the one that acts, where both are of a kind: „der nächste Apfel“
    wer = (a, b) =>
      a.e.name === b.e.name && voll(a) === voll(b)
        ? `${{ m: 'der nächste', f: 'die nächste', n: 'das nächste' }[T.art(a.e.name)]} ${a.e.name}`
        : T.der(name(a, b)),
    viel = g => (g < 0.1 ? 'unter 0,1' : 'rund ' + T.zahl(g, g < 3 ? 1 : 0)),
    erster = s =>
      T.gross(
        String(s || '')
          .split(/(?<=[.!])\s/)[0]
          .replace(/[.!]?\s*$/, '.')
      );
  // how far a direction looks west to south-west (the wind here), 1 straight
  function westlich(nord, dx, dy) {
    const a = (Math.atan2(dx, dy) * 180) / PI - nord,
      d = Math.abs(((a - 250 + 540) % 360) - 180);
    return Math.cos((d * PI) / 180);
  }
  // ---------------- one plant in words ----------------
  function einzeln(Z, G, G10, Pa, Pn, kgs) {
    const je = {},
      { K, nP } = G,
      zehn = new Map(G10.K.slice(0, G10.nP).map(k => [k.key, k.sonne])),
      hin = new Map();
    for (const q of Pa)
      if (q.zaehlt) for (const k of q.beide ? [q.b, q.a] : [q.b]) (hin.get(k) || hin.set(k, []).get(k)).push(q);
    for (let i = 0; i < K.length; i++) {
      const k = K[i],
        n = k.e.name,
        S = [];
      if (i >= nP) {
        const kg = kgs.get(k.key) || 0;
        je[k.key] = {
          name: n,
          stockwerk: k.w.stockwerk,
          heute: true,
          naehr: 'satt',
          licht: 'gut',
          traegt: 1,
          h: r1(k.h),
          breit: r1(k.R * 2),
          kg: r2(kg),
          saetze: [
            `${T.gross(T.der(n))} steht heute schon da, ${T.zahl(k.e.h, k.e.h < 3 ? 1 : 0)} m hoch.`,
            kg >= 1 &&
              (leiter(k.e)
                ? `Rund ${T.kg(kg)} im Jahr erreicht man mit der Leiter, den Rest holen die Vögel.`
                : `Rund ${T.kg(kg)} im Jahr kann man davon ernten.`),
          ].filter(Boolean),
        };
        continue;
      }
      const [mind, gut] = (k.w.licht && k.w.licht.braucht_h) || [0, 0],
        nehmer = nimmt(Z, K, k);
      if (k.licht === 'dunkel')
        S.push(
          `Zu dunkel: ${T.stunden(k.sonne)} Sonne am Tag im Juni, ${T.der(n)} braucht mindestens ${T.zahl(mind)}.${nehmer ? ` Im Licht steht ${nehmer}.` : ''}`
        );
      else if (k.licht === 'knapp')
        S.push(
          `${T.gross(T.stunden(k.sonne))} Sonne am Tag im Juni; bei ${T.zahl(gut)} Stunden trägt ${T.der(n)} voll.${nehmer && gut - k.sonne > 1 ? ` Im Licht steht ${nehmer}.` : ''}`
        );
      if (k.zuhell)
        S.push(
          `${T.gross(T.der(n))} mag es schattig, hier scheint die Sonne ${T.stunden(k.sonne)} am Tag. Unter einem Baum oder Strauch fühlt ${T.er(n)} sich wohler.`
        );
      const q = k.bekommt / k.bedarf,
        gras = k.wieGras / k.teilt > 0.4,
        rat = k.holz
          ? 'Eine Lage Kompost und Laub auf die Baumscheibe gleicht das aus.'.replace(
              'Baumscheibe',
              k.baum ? 'Baumscheibe' : 'Erde darunter'
            )
          : k.je > 12
            ? `Im Frühling drei Liter Kompost und eine Handvoll Hornspäne je m², dann wird ${T.er(n)} groß.`
            : 'Eine Schaufel Kompost im Frühling gleicht das aus.';
      if (k.naehr !== 'satt')
        S.push(
          `${k.naehr === 'hungert' ? `${T.gross(T.der(n))} hungert: ${T.gross(T.er(n))} bekommt nur ${T.prozent(q)} der Nährstoffe, die ${T.er(n)} braucht.` : `Etwas knapp versorgt (${T.prozent(q)}).`} ${gras ? 'Das Gras ringsum nimmt am meisten: Boden frei halten und mit Laub oder Rasenschnitt abdecken.' : rat}`
        );
      else if (k.kompost > k.bedarf * 0.1) S.push(`Satt, weil ${T.er(n)} jedes Jahr Kompost bekommt.`);
      if (k.gehemmt > 0.2)
        S.push(
          ...Pa.filter(e => e.b === k.key && e.wodurch === 'hemmstoff')
            .slice(0, 1)
            .map(e => e.satz)
        );
      if (k.partner && !k.partner.wer)
        S.push(
          k.partner.muss
            ? `Ohne zweite ${k.p.sorte ? 'Sorte' : 'Pflanze'} in der Nähe trägt ${T.der(n)} fast nichts – es sei denn, im Nachbargarten steht eine.`
            : `Mit einer zweiten ${k.p.sorte ? 'Sorte' : 'Pflanze'} in der Nähe trüge ${T.der(n)} mehr.`
        );
      if (k.frost)
        S.push(
          `${S.length ? T.gross(T.er(n)) : T.gross(T.der(n))} blüht früh, und im Tal gibt es Spätfrost: Gerechnet ist mit einer Ernte in sieben von zehn Jahren.`
        );
      if (!S.length) S.push(gutSatz(k, n, gut));
      // its helpers, many of a kind in one sentence, nitrogen of all legumes together
      const N2 = k.von.filter(q => q[1] === 'stickstoff'),
        n2 = N2.reduce((s, q) => s + q[2], 0);
      if (n2 / k.bedarf >= KLEIN) {
        const Z2 = new Map();
        for (const q of N2) Z2.set(q[0].e.name, (Z2.get(q[0].e.name) || 0) + 1);
        const W = [...Z2.entries()].sort((a, b) => b[1] - a[1]),
          A = W.length > 3 ? `${T.anzahl(N2.length)} Nachbarn` : T.liste(W.map(q => T.viele(q[1], q[0])));
        S.push(
          `${T.gross(A)} ${N2.length > 1 ? 'geben' : 'gibt'} ${T.ihm(n)} Stickstoff: ${n2 >= 0.1 ? viel(n2) + ' g im Jahr, ' : ''}${T.prozent(min(1, n2 / k.bedarf))} dessen, was ${T.er(n)} braucht.`
        );
      }
      const hilfe = (hin.get(k.key) || []).filter(
        e => e.wirkung === 'hilft' && e.wodurch !== 'stickstoff' && !(k.zuhell && e.wodurch === 'schatten')
      );
      for (const g of GR.fuer(hilfe, k.key, Pn)) {
        if (S.length > 3) break;
        if (!S.includes(g)) S.push(g);
      }
      je[k.key] = {
        name: voll(k),
        stockwerk: k.w.stockwerk,
        alter: r1(k.a),
        h: r1(k.h),
        breit: r1(k.R * 2),
        naehr: k.naehr,
        licht: k.licht,
        ...(k.zuhell ? { zuhell: true } : {}),
        sonne_h: r1(k.sonne),
        sonne_h_10: zehn.has(k.key) ? r1(zehn.get(k.key)) : null,
        n: { braucht: r1(k.je), bekommt: r1(k.bekommt / k.eigen) },
        traegt: r2(k.traegt),
        kg: r2(kgs.get(k.key) || 0),
        ...(k.w.geschaetzt ? { geschaetzt: true } : {}),
        saetze: S.slice(0, 4),
      };
    }
    return je;
  }
  function gutSatz(k, n, gut) {
    const der = T.gross(T.der(n));
    if (gut <= 3)
      return `${der} steht richtig: ${k.sonne < 3 ? 'schattig, wie ' + T.er(n) + ' es mag' : 'hell genug und nicht zu heiß'}, und der Boden reicht ${T.ihm(n)}.`;
    return `${der} steht richtig: ${T.stunden(k.sonne)} Sonne am Tag im Juni, und der Boden reicht ${T.ihm(n)}.`;
  }
  // who stands most in the light of one
  function nimmt(Z, K, k) {
    let best = null,
      bh = 0.75;
    for (const a of K) {
      if (a === k || a.kr < 0) continue;
      const h = k.nimmt(a.kr);
      if (h > bh) [best, bh] = [T.der(a.e.name), h];
    }
    for (const [b, h] of k.haus)
      if (h > bh) [best, bh] = [b.name ? { m: 'der ', f: 'die ', n: 'das ' }[b.g || 'm'] + b.name : 'ein Haus', h];
    return best;
  }
  // ---------------- the storeys ----------------
  const STOCK = [
    ['krone', 'Hohe Bäume', 1, 0],
    ['unterkrone', 'Kleine Bäume', 2, 0],
    ['strauch', 'Sträucher', 4, 0],
    ['staude', 'Stauden und Kräuter', 6, 3],
    ['boden', 'Bodendecker', 8, 3],
    ['wurzel', 'Wurzeln und Knollen', 6, 0],
    ['kletter', 'Kletterpflanzen', 2, 0],
    ['pilz', 'Pilze am Stamm', 1, 0],
  ];
  function schichten(Z, G) {
    const by = new Map(STOCK.map(s => [s[0], { n: 0, m2: 0, keys: [], wer: new Map(), alt: 0, bau: new Map() }]));
    for (const k of G.K) {
      const q = by.get(k.w.stockwerk);
      if (!q) continue;
      q.n++;
      q.m2 += PI * k.R * k.R;
      q.keys.push(k.key);
      if (k.heute) q.alt++;
      else q.wer.set(k.e.name, (q.wer.get(k.e.name) || 0) + 1);
    }
    for (const e of Z.X) {
      if (dingVon(e) === 'sz-pilzstaemme') {
        by.get('pilz').n++;
        by.get('pilz').keys.push(e.key);
        by.get('pilz').wer.set('Shiitake', 1).set('Austernseitling', 1);
      }
      if (!e.g) continue;
      const [s, wort] =
        {
          gemuese: ['wurzel', 'Gemüsebeet'],
          stauden: /^(waldboden|schatten)$/.test(e.g.saat) ? ['boden', 'Waldboden'] : ['staude', 'Beet'],
          wiese: ['staude', 'Blumenwiese'],
          ranke: ['kletter', 'Rankpflanzen'],
          hecke: ['strauch', 'Hecke'],
          wildhecke: ['strauch', 'Hecke'],
        }[e.g.art] || [];
      if (!s) continue;
      const q = by.get(s);
      q.bau.set(wort, (q.bau.get(wort) || 0) + e.m2);
      q.m2 += e.m2;
      q.keys.push(e.key);
    }
    return STOCK.map(([id, nm, genug, m2genug]) => {
      const q = by.get(id),
        bau = [...q.bau.values()].reduce((s, v) => s + v, 0),
        da = q.n >= genug || bau > 4 || (m2genug && q.m2 >= m2genug && q.n > 2),
        st = da ? 'da' : q.n || bau ? 'duenn' : 'fehlt',
        L3 = [...q.wer.entries()].sort((a, b) => b[1] - a[1]).map(e => (e[1] > 1 ? T.viele(e[1], e[0]) : e[0]));
      return {
        id,
        name: nm,
        stand: st,
        keys: q.keys,
        m2: r1(q.m2),
        satz:
          st === 'fehlt'
            ? {
                krone: 'Hohe Bäume fehlen – auf 1.700 m² genügen ein oder zwei.',
                unterkrone: 'Kleine Bäume wie Apfel, Quitte oder Kornelkirsche fehlen.',
                strauch: 'Sträucher fehlen: Beeren, Nüsse und Verstecke für Vögel.',
                staude: 'Stauden und Kräuter fehlen.',
                boden: 'Bodendecker fehlen: Unter Bäumen und Sträuchern liegt der Boden offen oder ist Gras.',
                wurzel: 'Wurzeln und Knollen fehlen – sie bringen am meisten Kalorien je m².',
                kletter: 'Nichts klettert: An Wand, Zaun oder Baum ist noch Platz nach oben.',
                pilz: 'Keine Pilze: Ein beimpfter Stamm im Schatten trägt drei bis fünf Jahre.',
              }[id]
            : `${T.gross(
                [
                  L3.slice(0, 3).join(', ') +
                    (L3.length > 3
                      ? ` und ${L3.length === 4 ? 'eine weitere Art' : T.anzahl(L3.length - 3) + ' weitere Arten'}`
                      : ''),
                  q.alt
                    ? id === 'strauch'
                      ? (q.alt === 1 ? 'ein Strauch' : T.anzahl(q.alt) + ' Sträucher') + ' von heute'
                      : (q.alt === 1 ? 'ein Baum' : T.anzahl(q.alt) + ' Bäume') + ' von heute'
                    : '',
                  [...q.bau.entries()].map(([w, m]) => `${T.zahl(m, 0)} m² ${w}`).join(' und '),
                ]
                  .filter(Boolean)
                  .join(', dazu ')
              )}${st === 'duenn' ? ' – noch dünn' : ''}.`,
      };
    });
  }
  // ---------------- the ground under trees and shrubs: grown over, or grass and bare earth ----------------
  function bodenSatz(Z, G) {
    const deck = G.K.filter(
        k =>
          !k.heute &&
          (k.w.stockwerk === 'boden' || k.w.stockwerk === 'staude' || k.w.stockwerk === 'wurzel') &&
          k.p.form !== 'einjaehrig'
      ),
      bett = Z.X.filter(e => e.P && e.g && /stauden|gemuese|wildhecke/.test(e.g.art)).map(e => e.P);
    let ganz = 0,
      zu = 0;
    for (const k of G.K) {
      if (k.heute || !(k.w.stockwerk === 'strauch' || k.baum)) continue;
      const R = max(0.6, k.R),
        n = 24;
      let c = 0;
      for (let i = 0; i < n; i++) {
        const r = R * sqrt((i + 0.5) / n),
          w = i * 2.39996,
          x = k.x + Math.cos(w) * r,
          y = k.y + Math.sin(w) * r;
        if (deck.some(q => hypot(q.x - x, q.y - y) < q.weit) || bett.some(P => inP(P, x, y))) c++;
      }
      k.offen = 1 - c / n;
      ganz += PI * R * R;
      zu += (PI * R * R * c) / n;
    }
    if (!ganz)
      return {
        satz: 'Noch steht kein Baum oder Strauch, unter dem etwas wachsen könnte.',
        bedeckt: null,
        offen_m2: 0,
      };
    const q = zu / ganz,
      m2 = ganz - zu;
    return {
      bedeckt: r2(q),
      offen_m2: r1(m2),
      satz:
        q > 0.6
          ? `Unter Bäumen und Sträuchern ist der Boden zu ${T.prozent(q)} bedeckt: Er bleibt feucht, und Unkraut findet ${q > 0.8 ? 'kaum' : 'wenig'} Platz.`
          : `Unter Bäumen und Sträuchern wächst ${q < 0.05 ? `nur Gras, rund ${T.zahl(m2, 0)} m²` : `auf ${T.zahl(m2, 0)} von ${T.zahl(ganz, 0)} m² nur Gras`}. Es nimmt jungen Pflanzen Wasser und Stickstoff. Bodendecker oder eine Lage Laub helfen.`,
    };
  }
  const inP = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  };
  // ---------------- what blooms when, for whoever flies ----------------
  function bluete(Z, G) {
    const mo = Array.from({ length: 12 }, () => ({ wert: 0, wer: new Map() })),
      dazu = (m, n, v) => {
        mo[m].wert += v;
        mo[m].wer.set(n, (mo[m].wer.get(n) || 0) + v);
      };
    for (const k of G.K) {
      const b = k.p && k.p.bluete,
        w = k.w.bienen;
      if (!b || !w) continue;
      const v =
        PI * k.R * k.R * (((w.pollen || 0) + (w.nektar || 0)) / 6) * (k.baum && !k.heute ? clamp(k.a / 4, 0.05, 1) : 1);
      for (let m = 1; m <= 12; m++) if (v > 0.01 && M.inMonths(m, b.monate)) dazu(m - 1, k.e.name, v);
    }
    for (const e of Z.X) {
      const g = e.g,
        q = g && (GPJDAT.BLUEHEN[g.saat] || GPJDAT.BLUEHEN[g.art]);
      if (q && g.art !== 'hecke')
        q.forEach(
          (v, m) =>
            v &&
            dazu(
              m,
              {
                wiese: 'Blumenwiese',
                stauden: 'Staudenbeet',
                wildhecke: 'Wildhecke',
                rasen: 'Klee im Rasen',
                gemuese: 'Gemüse in Blüte',
              }[g.art] || e.name,
              v * e.m2 * 0.6
            )
        );
    }
    const lu = [];
    for (let m = 2; m <= 9; m++) if (mo[m].wert < LU.SOLL) lu.push(m + 1);
    return {
      monate: mo.map(z => ({
        wert: r1(z.wert),
        wer: [...z.wer.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(q => q[0])
          .slice(0, 6),
      })),
      luecken: lu,
    };
  }
  // ---------------- food ----------------
  // how well each plant bears: reckoned in three years, between them on a line – so that every year of the slider belongs to the same story
  const ANKER = [1, 10, 20];
  const zwischen = (Z, was, key, t, sonst) => {
    if (!Z.F) {
      Z.F = { traegt: new Map(), sonne: new Map() };
      const merke = (T, k, i, v) => ((T.get(k) || T.set(k, [null, null, null]).get(k))[i] = v);
      ANKER.forEach((a, i) => {
        const G = jahrgang(Z, a);
        for (const k of G.K.slice(0, G.nP)) merke(Z.F.traegt, k.key, i, k.traegt);
        for (const [k, h] of G.bettH) merke(Z.F.sonne, k, i, h);
      });
    }
    const f = Z.F[was].get(key);
    if (!f) return sonst;
    const i = t <= 10 ? 0 : 1,
      a = f[i] ?? f[i + 1] ?? 1,
      b = f[i + 1] ?? a;
    return a + (b - a) * clamp((t - ANKER[i]) / (ANKER[i + 1] - ANKER[i]), 0, 1);
  };
  const traegt = (Z, key, t) => zwischen(Z, 'traegt', key, t, 1);
  // kilos of one plant at an age, by what one eats of it. The first is what pflanzen.json calls its harvest – the same kilos as „Jahre“ and „Ernte“ say
  function erntet(p, w, a, seed) {
    const out = [];
    (w.isst || []).forEach((s, i) => {
      if (!s.monate || !s.monate.length) return;
      const m = s.kg_reif ? (s.kg_reif[0] + s.kg_reif[1]) / 2 : 0,
        ein = p.form === 'einjaehrig' || p.schicht === 'wurzel';
      let kg;
      // (a service tree takes fifteen years, longer than the planner's rule of thumb: waldgarten.json ab_jahr)
      if (i === 0 && p.ernte)
        kg = ein ? M.kgFull(p) : a + 1e-6 < (s.ab_jahr || 0) ? 0 : M.harvestKg(p, Math.floor(a + 1e-6), seed);
      else {
        const ab = s.ab_jahr ?? M.bearingAge(p),
          voll2 = max(ab + 1, p.jahre_bis_endgroesse || 3);
        kg = ein ? m : a < ab ? 0 : m * clamp((a - ab + 1) / (voll2 - ab + 1), 0.2, 1);
      }
      if (kg > 0) out.push([s, kg]);
    });
    return out;
  }
  // the kinds of the planned beds (gbau/gb_pflanzung.js, gplan/gp_ernte_arten.js) and the plants they stand for
  const BETT = {
      erdbeere: 'walderdbeere',
      kuechensalbei: 'salbei',
      beinwell: 'beinwell-bocking-14',
      t_minze: 'minze',
    },
    // … of which one eats: in the others the sage and the day lilies stand for their flowers
    KUECHE = /^(kraeuter|essbar|waldboden)$/;
  const bettArt = (art, gemuese) => (gemuese && GPEDAT.BEET[art]) || (!gemuese && BETT[art]) || art;
  // one grown plant of a kind by its name alone: [[p or a stand-in, its entry, what one eats, kg a year]]
  function buchArt(D, id) {
    const p = D.db.byId.get(id),
      da = (D.wald && D.wald.arten && D.wald.arten[id]) || null;
    if (!p && !da) return [];
    const w = D.W(id),
      wer = p || { id, name: w.name || T.gross(id), funktionen: [] };
    return (w.isst || [])
      .filter(s => s.monate && s.monate.length)
      .map((s, i) => [
        wer,
        w,
        s,
        i === 0 && p && p.ernte ? M.kgFull(p) : s.kg_reif ? (s.kg_reif[0] + s.kg_reif[1]) / 2 : 0,
      ])
      .filter(q => q[3] > 0);
  }
  // the crown that bears what the lists say: thirty square metres of a tree, a shrub as large as it gets
  const voll2 = p => (M.isTree(p) ? 30 : max(1, (PI * M.finalSize(p).w ** 2) / 4));
  // of a high old tree one gets what the ladder reaches (of the wild cherry waldgarten.json counts no more than that); apples, pears and nuts fall and are picked up
  const leiter = e => e.h > 7 && !/apfel|birne|quitte|nuss|kastanie|eiche|buche/i.test(e.name + e.p.name);
  // a small thing of the library (gg/gg_dinge_daten.js) by its name
  const dingVon = e => (e.typ === 'ding' && ((e.o.moebel || [])[0] || {}).d) || '';
  function posten(Z, t) {
    const by = new Map(),
      je = new Map(),
      ohne = new Set(),
      dazu = (p, w, s, kg, k) => {
        // (two sorts of apple are one heap of apples)
        const id = p.name + '|' + s.teil,
          q = by.get(id) || {
            id: p.id,
            name: w.isst && w.isst.length > 1 && w.isst[0] !== s ? `${p.name} (${s.teil})` : p.name,
            teil: s.teil,
            kg: 0,
            essbar: s.essbar ?? 1,
            kcal: s.kcal_100g || 0,
            eiweiss: s.eiweiss_100g || 0,
            vitc: s.vitc_mg || 0,
            monate: s.monate,
            lagert: EB.haltbar(s),
            roh: s.lagert_monate || 0,
            gruppe: EB.gruppe(p, w, s),
          };
        q.kg += kg;
        by.set(id, q);
        if (k) je.set(k, (je.get(k) || 0) + kg);
      },
      gibt = (p, w, a, seed, f, k) => {
        if (w.isst && w.isst.length) for (const [s, kg] of erntet(p, w, a, seed)) dazu(p, w, s, kg * f, k);
        else if (p.ernte && !(k && k.startsWith('b:'))) {
          const kg =
            p.form === 'einjaehrig' || p.schicht === 'wurzel' ? M.kgFull(p) : M.harvestKg(p, Math.floor(a), seed);
          if (kg > 0 && (p.funktionen || []).includes('ertrag')) {
            ohne.add(p.name);
            je.set(k, (je.get(k) || 0) + kg * f);
          }
        }
      };
    for (const e of Z.P) {
      const a = e.alter + t - e.ab;
      if (a >= 0) gibt(e.p, e.w, a, e.seed, traegt(Z, e.key, t), e.key);
    }
    // fruit trees of today: by the size of their crown
    for (const e of Z.B) {
      if (!e.p || !e.w.isst || !(e.p.funktionen || []).includes('ertrag')) continue;
      const s = e.w.isst[0],
        kg =
          M.kgFull(Object.assign({}, e.p, { form: 'hochstamm' })) *
          clamp((PI * e.r * e.r) / voll2(e.p), 0.1, 1.6) *
          (leiter(e) && e.p.id !== 'vogelkirsche' ? min(1, 5 / (e.h - 2)) : 1);
      if (s && s.monate) dazu(e.p, e.w, s, kg, e.key);
    }
    // the beds: vegetables as many kilos as „Jahre“ says, spread over what stands in them; herbs and strawberries by their number
    for (const b of Z.X) {
      if (b.typ === 'pf-huehner') {
        for (const q of EB.eier(4)) by.set('ei|' + q.monate[0], { ...q });
        continue;
      }
      if (dingVon(b) === 'sz-pilzstaemme') {
        // (four logs, two kinds; the first mushrooms come in the second autumn)
        if (t >= 1.5)
          for (const id of ['shiitake', 'austernseitling'])
            buchArt(Z.D, id).forEach(([p, w, s, kg]) => dazu(p, w, s, kg * 2, b.key));
        continue;
      }
      const gemuese = b.g && b.g.art === 'gemuese',
        A = [];
      if (!gemuese && !(b.arten && KUECHE.test(b.o.pflanzung))) continue;
      for (const [art, n] of Object.entries(b.arten || {}))
        for (const [p, w, s, kg] of buchArt(Z.D, bettArt(art, gemuese))) A.push([p, w, s, n * kg]);
      if (!gemuese) {
        // (they stand closer than one alone would grow: together they fill the bed once, not twice)
        const breit = Object.entries(b.arten).reduce((s, [art, n]) => {
            const p = Z.D.db.byId.get(bettArt(art));
            return s + n * (p ? (PI * ((p.breite_m[0] + p.breite_m[1]) / 2) ** 2) / 4 : 0.12);
          }, 0),
          f = min(1, b.m2 / max(0.1, breit)) * (t < 1 ? 0.3 : t < 2 ? 0.7 : 1);
        const h = zwischen(Z, 'sonne', b.key, t, 12);
        for (const [p, w, s, kg] of A)
          dazu(p, w, s, kg * f * hell(h, ...((w.licht && w.licht.braucht_h) || [2, 5])), b.key);
        continue;
      }
      const G = GPJDAT.GEMUESE,
        soll =
          b.m2 *
          ({ hochbeet: G.hochbeet, gewaechshaus: G.glas, fruehbeet: G.fruehbeet }[b.typ] || G.beet * G.weg) *
          (t < 1 ? 0.8 : 1) *
          hell(zwischen(Z, 'sonne', b.key, t, 12), ...GEMUESE_H),
        roh = A.reduce((s, q) => s + q[3], 0);
      if (roh > 0) for (const [p, w, s, kg] of A) dazu(p, w, s, (kg / roh) * soll, b.key);
      else {
        // (nobody says what grows there: vegetables as they come – 25 kcal, 1.5 g, 20 mg in 100 g, some of it keeps)
        const q = by.get('gemuese|bunt') || {
          id: 'gemuese',
          name: 'Gemüse aus den Beeten',
          teil: 'Gemüse',
          kg: 0,
          essbar: 0.85,
          kcal: 25,
          eiweiss: 1.5,
          vitc: 20,
          monate: [6, 7, 8, 9, 10],
          lagert: 2,
          gruppe: 'gemuese',
        };
        q.kg += soll;
        by.set('gemuese|bunt', q);
      }
    }
    const alt = Z.B.reduce((s, e) => s + (je.get(e.key) || 0), 0),
      // (what stands there today, in a word)
      wo = Z.B.some(e => je.get(e.key) && e.w.stockwerk === 'strauch')
        ? 'von dem, was heute schon steht'
        : 'von den alten Obstbäumen';
    return { L: [...by.values()].filter(q => q.kg > 0.005), je, alt, wo, ohne: [...ohne] };
  }
  // the warnings of waldgarten.json this garden needs: what they speak of grows here
  const VORSICHT = [
    [/bärlauch/i, /^baerlauch/],
    [/narziss/i, /^narzisse/],
    [/^farn/i, /farn$/],
    [/dolden/i, /^(suessdolde|kuemmel|giersch|fenchel|petersilie)/],
    [/bohne/i, /bohne/],
    [/pilz/i, /pilz|^shiitake|^austernseitling/],
    [/eibe|efeu/i, /^(eibe|goldregen|efeu|pfaffenhuetchen|liguster|akelei|thuja|robinie|faulbaum|gemeiner-schneeball)/],
  ];
  function vorsicht(Z) {
    const da = new Set([
      ...Z.P.map(e => e.p.id),
      ...Z.B.flatMap(e => [e.art, (e.p && e.p.id) || '']),
      ...Z.X.flatMap(b => [dingVon(b), ...Object.keys(b.arten || {})]),
    ]);
    return Z.D.warnungen
      .filter(w => VORSICHT.some(([was, wer]) => was.test(w.was) && [...da].some(id => wer.test(id))))
      .map(({ was, satz }) => ({ was, satz }));
  }
  function essenVon(Z, t) {
    let E = Z.E.get(t);
    if (E) return E;
    const q = posten(Z, t);
    E = Object.assign(EB.jahr(q.L), { L: q.L, je: q.je, wo: q.wo, alt_kg: r1(q.alt), ohne: q.ohne });
    Z.E.set(t, E);
    return E;
  }
  function essen(ein, jahr) {
    const Z = ein.J ? ein : stand(ein),
      t = clamp(round(jahr ?? Z.ein.jahr ?? 10), 0, 30),
      E = essenVon(Z, t),
      verlauf =
        Z.verlauf ||
        (Z.verlauf = Array.from({ length: 20 }, (_, i) => {
          const e = essenVon(Z, i + 1);
          return {
            jahr: i + 1,
            kg: round(e.kg),
            energie: e.anteil.energie,
            eiweiss: e.anteil.eiweiss,
            vitc: e.anteil.vitc,
          };
        })),
      rest = { ...E };
    delete rest.L;
    delete rest.je;
    delete rest.wo;
    return Object.assign({ jahr: t }, rest, {
      verlauf,
      mehr: LU.mehr(Z),
      vorsicht: Z.vorsicht || (Z.vorsicht = vorsicht(Z)),
      satz: essSatz(E, t),
    });
  }
  const wann = t =>
    t <= 0
      ? 'Schon im ersten Sommer'
      : t === 1
        ? 'Nach einem Jahr'
        : `Nach ${['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'][t] || t} Jahren`;
  function essSatz(E, t) {
    if (E.kg < 0.5) return `${wann(t)} gibt es hier noch nichts zu ernten.`;
    const a = E.anteil,
      viel2 = E.uebrig > E.kg * 0.25 && E.uebrig > 15;
    return (
      `${wann(t)} kommen rund ${T.kg(E.kg)} im Jahr zusammen${E.alt_kg > E.kg * 0.95 ? `, alles ${E.wo}` : E.alt_kg > 10 && E.alt_kg > E.kg * 0.25 ? `, davon ${T.kg(E.alt_kg)} ${E.wo}` : ''}. Für zwei Menschen sind das ${T.prozent(a.energie)} der Energie${E.tage >= 2 ? ` (${E.tage} Tage satt)` : ''}, ${T.prozent(a.eiweiss)} des Eiweißes und ${T.prozent(a.vitc)} des Vitamin C.` +
      (viel2
        ? ` Rund ${T.kg(E.uebrig)} sind zu viel auf einmal: ${E.saft && E.saft.energie >= 0.01 ? `Als Saft gäbe das Obst ${T.zahl(round(E.saft.liter / 10) * 10, 0)} Liter und noch einmal ${T.prozent(E.saft.energie)} der Energie` : 'einkochen, trocknen, verschenken'}.`
        : '')
    );
  }
  // ---------------- work: the hours „Pflege“ says ----------------
  function arbeit(Z, t) {
    const e = Z.ein,
      R = PFAUF.rechne({
        items: Z.X.filter(b => !b.heute).map(b => ({ id: b.key, typ: b.typ, name: b.name, o: b.o })),
        plants: Z.P.map(q => ({ p: q.p, x: q.x, y: q.y, seed: q.seed, ab: q.ab, alt: q.alter })),
        heute: e.heute || null,
        geraete: e.geraete || [],
        gewohnt: e.gewohnt || [],
        wer: e.wer || 'wochenende',
        jahr: t,
      }),
      gr = R.A.slice(0, 3).map(q => ({ name: q.name, h: r1(q.h) })),
      // what the plants themselves ask for in their first and in their grown years (waldgarten.json arbeit_min_jahr)
      M2 = Z.P.map(q => q.w.arbeit_min_jahr).filter(Boolean),
      jung = M2.reduce((s, q) => s + q[0], 0) / 60,
      reif = M2.reduce((s, q) => s + q[1], 0) / 60,
      ruhig = M2.length > 4 && M2.length > Z.P.length * 0.7 && jung > reif * 1.3 && jung > 2;
    return {
      selbst: selbst(Z),
      std_jahr: r1(R.h),
      std_woche: r1(R.woche),
      erst: r1(R.erst),
      ...(M2.length ? { pflanzen: { jung: r1(jung), reif: r1(reif) } } : {}),
      mon: R.mon.map(r1),
      groesste: gr,
      satz:
        R.h < 1
          ? 'Diese Pflanzen machen kaum Arbeit.'
          : `Das macht etwa ${PFAUF.wort(R.h)} Arbeit im Jahr, von Mai bis September ${PFAUF.wort(R.woche)} in der Woche${
              gr.length
                ? `; am meisten ${gr.length > 1 ? 'kosten' : 'kostet'} „${gr
                    .slice(0, 2)
                    .map(q => q.name)
                    .join('“ und „')}“`
                : ''
            }.${R.erst >= 1.5 ? ` Im ersten Sommer kommen ${PFAUF.wort(R.erst)} Gießen dazu.` : ''}${
              ruhig
                ? ` Die Pflanzen selbst wollen im ersten Jahr ${PFAUF.wort(jung)}, ausgewachsen noch ${PFAUF.wort(reif)}.`
                : ''
            }`,
    };
  }
  // does the garden keep itself? What comes back every year, what is sown again, what has to be renewed first (waldgarten.json bleibt_jahre)
  function selbst(Z) {
    const n = Z.P.length,
      jahre = q => q.w.bleibt_jahre ?? (q.p.form === 'einjaehrig' ? 1 : 15),
      neu = Z.P.filter(q => jahre(q) <= 2),
      // (runners renew themselves)
      alt = Z.P.filter(q => jahre(q) > 2 && jahre(q) <= 6 && (q.w.wurzel || {}).form !== 'auslaeufer').sort(
        (a, b) => jahre(a) - jahre(b)
      )[0];
    if (!n) return null;
    const satz =
      n === 1
        ? `${T.gross(T.der(Z.P[0].name))} ${neu.length ? 'wird jedes Jahr neu gesät' : 'kommt jedes Jahr von selbst wieder'}.`
        : `${neu.length === n ? 'Alle Pflanzen sät oder setzt man jedes Jahr neu' : neu.length ? `${T.gross(T.anzahl(n - neu.length))}${n - neu.length === 1 ? 'e' : ''} von ${T.anzahl(n)} Pflanzen ${n - neu.length === 1 ? 'kommt' : 'kommen'} jedes Jahr von selbst wieder, ${neu.length === 1 ? 'eine sät' : T.anzahl(neu.length) + ' sät'} man neu` : `Alle ${T.anzahl(n)} Pflanzen kommen jedes Jahr von selbst wieder`}.`;
    return {
      mehrjaehrig: r2(1 - neu.length / n),
      satz:
        satz + (alt ? ` Als Erstes erneuert man ${T.den(alt.name)}, nach etwa ${T.anzahl(jahre(alt))} Jahren.` : ''),
    };
  }
  // ---------------- the whole ----------------
  function rechne(ein) {
    const t0 = jetzt(),
      Z = stand(ein),
      t = clamp(ein.jahr ?? 10, 0, 30),
      G = jahrgang(Z, t),
      { paare: Pa, gruppen, N: Pn } = paare(Z, G),
      E = essenVon(Z, round(t)),
      B = bodenSatz(Z, G),
      je = einzeln(Z, G, jahrgang(Z, t >= 10 ? 20 : 10), Pa, Pn, E.je),
      sch = schichten(Z, G),
      bl = bluete(Z, G),
      ti = TI.rechne(Z, G, bl),
      ar = arbeit(Z, t),
      es = essen(Z, t),
      R = {
        jahr: t,
        paare: Pa,
        gruppen,
        je,
        schichten: sch,
        luecken: null,
        essen: es,
        tiere: ti,
        bluete: bl,
        boden: Object.assign(B, { kompost_l: round(G.kompost / N.kompost) }),
        arbeit: ar,
        saetze: null,
      };
    R.luecken = LU.finde(Z, G, R);
    R.saetze = saetze(Z, G, R);
    R.ms = r1(jetzt() - t0);
    return R;
  }
  const jetzt = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  // the three things that go well, the three that are missing
  function saetze(Z, G, R) {
    const gut = [],
      K = G.K.slice(0, G.nP),
      dazu = (g, satz, keys = []) => gut.push({ g, satz, keys }),
      nimm = f => K.filter(f).map(k => k.key),
      obst = K.filter(k => k.partner && k.partner.muss);
    if (obst.length && obst.every(k => k.partner.wer))
      dazu(
        3 + min(1, obst.length * 0.1),
        obst.length === 1
          ? `${T.gross(T.der(voll(obst[0])))} hat einen Befruchter in Flugweite.`
          : obst.length === 2
            ? `${T.gross(T.liste(obst.map(k => T.der(voll(k)))))} haben einen Befruchter in Flugweite.`
            : `Alle ${T.anzahl(obst.length)} Pflanzen, die fremden Pollen brauchen, haben einen Befruchter in Flugweite.`,
        obst.map(k => k.key)
      );
    const samml = K.filter(k => k.w.gibt && k.w.gibt.stickstoff_g_m2 > 0),
      g = samml.reduce((s, k) => s + k.w.gibt.stickstoff_g_m2 * PI * k.R * k.R * N.ankommt, 0);
    if (g > 5)
      dazu(
        2 + min(2, g / 60),
        `${T.gross(T.liste([...new Set(samml.map(k => k.e.name))].slice(0, 3).map(T.der)))} ${new Set(samml.map(k => k.e.name)).size > 1 ? 'holen' : 'holt'} Stickstoff aus der Luft und ${new Set(samml.map(k => k.e.name)).size > 1 ? 'geben' : 'gibt'} den Nachbarn rund ${T.zahl(g, 0)} g im Jahr – so viel, wie in ${T.zahl(max(10, round(g / 0.14 / 10) * 10), 0)} g Hornspänen steckt.`,
        samml.map(k => k.key)
      );
    if (!R.bluete.luecken.length) dazu(2.6, 'Von März bis Oktober blüht in jedem Monat etwas für Bienen und Hummeln.');
    if (R.boden.bedeckt !== null && R.boden.bedeckt > 0.6) dazu(2 + R.boden.bedeckt, R.boden.satz);
    const schatt = K.filter(k => k.licht === 'gut' && !(k.p.licht || []).some(l => LICHT[l]) && !k.zuhell);
    if (schatt.length)
      dazu(
        1.4,
        `${T.gross(T.liste([...new Set(schatt.map(k => k.e.name))].slice(0, 3).map(T.der)))} ${schatt.length > 1 ? 'haben' : 'hat'} den Schatten, den ${schatt.length > 1 ? 'sie mögen' : T.er(schatt[0].e.name) + ' mag'}.`,
        schatt.map(k => k.key)
      );
    const w = R.tiere.filter(q => q.stand === 'wohnt');
    if (w.length > 1)
      dazu(
        1.5 + min(1.5, w.length * 0.2),
        `${T.gross(T.liste(w.slice(0, 4).map(q => q.name)))} finden hier Futter und ein Zuhause.`
      );
    if (R.essen.anteil.vitc > 0.3)
      dazu(
        1.2 + R.essen.anteil.vitc,
        `${wann(round(R.jahr))} deckt der Garten ${T.prozent(R.essen.anteil.vitc)} des Vitamin C, das zwei Menschen brauchen.`
      );
    const s = R.arbeit.selbst;
    if (s && K.length > 5 && s.mehrjaehrig >= 0.9) dazu(1.8 + s.mehrjaehrig * 0.5, s.satz);
    const wohl = K.length ? nimm(k => k.licht === 'gut' && k.naehr === 'satt').length / K.length : 0;
    if (K.length > 3 && wohl > 0.7)
      dazu(1 + wohl, `${T.prozent(wohl)} der Pflanzen stehen richtig: genug Licht, genug Nahrung.`);
    gut.sort((a, b) => b.g - a.g);
    const fehlt = R.luecken.slice(0, 3).map(l => ({ satz: l.satz, keys: l.keys || [], luecke: l.id })),
      gutes = gut.slice(0, 3).map(({ satz, keys }) => ({ satz, keys }));
    return {
      gut: gutes,
      fehlt,
      kurz: (gutes[0] ? gutes[0].satz : 'Hier ist noch Platz für vieles.') + (fehlt[0] ? ' ' + fehlt[0].satz : ''),
    };
  }
  // ---------------- before and after, in one sentence ----------------
  function vergleiche(a, b) {
    const teile = [],
      dazu = (was, satz, gut, g) => teile.push({ was, satz, gut, g }),
      zahl = (R, f) => Object.values(R.je).filter(k => !k.heute && f(k)).length;
    const kg = b.essen.kg - a.essen.kg,
      tage = b.essen.tage - a.essen.tage,
      vc = b.essen.anteil.vitc - a.essen.anteil.vitc;
    if (Math.abs(kg) >= 1)
      dazu(
        'essen',
        `${T.kg(Math.abs(kg))} ${kg > 0 ? 'mehr' : 'weniger'} Ernte im Jahr${Math.abs(tage) >= 2 ? ` (${Math.abs(tage)} Tage satt)` : vc >= 0.05 ? ` und ${round(vc * 100)} Prozentpunkte mehr Vitamin C` : ''}`,
        kg > 0,
        2 + min(2, Math.abs(kg) / 20)
      );
    const lu = a.bluete.luecken.filter(m => !b.bluete.luecken.includes(m)),
      ln = b.bluete.luecken.filter(m => !a.bluete.luecken.includes(m));
    if (lu.length) dazu('bluete', `Blüten auch ${T.im(lu)}`, true, 2.4);
    if (ln.length) dazu('bluete', `${T.im(ln)} blüht nichts mehr`, false, 2.4);
    const hu = zahl(a, k => k.naehr === 'hungert') - zahl(b, k => k.naehr === 'hungert'),
      du = zahl(a, k => k.licht === 'dunkel') - zahl(b, k => k.licht === 'dunkel'),
      pf = n => (n === 1 ? 'eine Pflanze' : T.anzahl(n) + ' Pflanzen');
    if (hu)
      dazu(
        'naehr',
        hu > 0
          ? `${pf(hu)} ${hu === 1 ? 'hungert' : 'hungern'} nicht mehr`
          : `${pf(-hu)} ${hu === -1 ? 'hungert' : 'hungern'}`,
        hu > 0,
        2.2
      );
    if (du) dazu('licht', du > 0 ? `${pf(du)} weniger im Dunkeln` : `${pf(-du)} mehr im Dunkeln`, du > 0, 2.3);
    const wo = R => new Map(R.tiere.map(q => [q.id, q])),
      A = wo(a),
      neu = b.tiere.filter(q => q.stand === 'wohnt' && (!A.has(q.id) || A.get(q.id).stand !== 'wohnt')),
      B = wo(b),
      weg = a.tiere.filter(q => q.stand === 'wohnt' && (!B.has(q.id) || B.get(q.id).stand !== 'wohnt'));
    if (neu.length) dazu('tiere', `neu zu Hause: ${T.liste(neu.slice(0, 3).map(q => q.name))}`, true, 1.8);
    if (weg.length) dazu('tiere', `nicht mehr zu Hause: ${T.liste(weg.slice(0, 3).map(q => q.name))}`, false, 2);
    const stick = R => R.paare.reduce((s, q) => s + (q.wodurch === 'stickstoff' ? q.menge || 0 : 0), 0),
      dn = stick(b) - stick(a);
    if (dn > 4)
      dazu('stickstoff', `${T.zahl(dn, 0)} g mehr Stickstoff im Jahr aus der Luft für die Nachbarn`, true, 1.7);
    const h = b.arbeit.std_jahr - a.arbeit.std_jahr;
    if (Math.abs(h) >= 0.4)
      dazu(
        'arbeit',
        `${PFAUF.wort(Math.abs(h))} ${h > 0 ? 'mehr' : 'weniger'} Arbeit im Jahr`,
        h < 0,
        1 + min(1, Math.abs(h) / 10)
      );
    if (a.boden.bedeckt !== null && b.boden.bedeckt !== null && b.boden.bedeckt - a.boden.bedeckt > 0.08)
      dazu(
        'boden',
        `${T.prozent(b.boden.bedeckt)} statt ${T.prozent(a.boden.bedeckt)} des Bodens unter Bäumen und Sträuchern bedeckt`,
        true,
        1.6
      );
    teile.sort((x, y) => y.g - x.g);
    const S = teile.slice(0, 3).map(q => q.satz),
      raus = teile.map(({ was, satz, gut }) => ({ was, satz: T.gross(satz) + '.', gut }));
    return {
      satz: S.length ? T.gross(T.liste(S)) + '.' : 'Das ändert an diesem Garten nichts Wesentliches.',
      teile: raus,
    };
  }
  const inn = { N, jahrgang, stand, essenVon, paare, schichten, linse, voll, erntet, inP, traegt, mitte };
  return {
    daten,
    rechne,
    essen,
    luecken: ein => {
      const Z = stand(ein),
        R = rechne(ein);
      return LU.mitPlatz(Z, R, inn);
    },
    platz: (ein, id, o) => LU.platz(stand(ein), id, inn, o),
    plaetze: (ein, id, n, o) => LU.plaetze(stand(ein), id, n, inn, o),
    vergleiche,
    pruefe: SCH.pruefe,
    N,
    _: inn,
  };
})();
if (typeof window !== 'undefined') window.GPWALD = GPWALD;
