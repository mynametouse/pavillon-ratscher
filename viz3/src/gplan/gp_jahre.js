// ===================== natur-jahre 2: a planned garden over ten years – growth, crowding, care, harvest, bloom (GPJAHRE, pure) =====================
// Falko, 22.12.2026: „Der Garten lebt über Jahre“ – plants grow, need care, a time-lapse from today to ten years. Pure rules (no window, no DOM, no three;
// test/unit/natur_jahre.test.mjs) on the rates of gp_jahre_daten.js and the plant data. t: years from today, 0 … 10.
//   plan(items, plants, o)     what the others read: { F: [area], P: [plant], h0: this year }
//       items  things of the draft { id, typ, o, name?, ab? } (ab: years until it is made), plants { p, x, y, seed, ab, alt } (alt: years in the ground)
//   flaeche(it)                { art, m2, len, hoch } of one thing, or null (also of the free forms, gbau/gb_form.js)
//   alter(e, t)                its age at t, null before it is planted
//   wuchs(art, alter, hoch)    { h: share of its height, dicht: 0 … 1 closed } of a bed, a hedge, a climber
//   kraft(P, i, t)             0.55 … 1: how a plant thrives beside its bigger neighbours
//   eng(P)                     [{ i, j, t, ernst }] pairs whose crowns press into each other, and from when
//   zustand(stufe, alter, art) { wild, gras, bluete, ernte }: what the care makes of it
//   pflege(pl, jahr, stufe)    { aufgaben: [{ id, name, h, mon }], h, mon, woche } hours in year 0 … 9 (0: the first twelve months)
//   ernte(pl, jahr, stufe)     [{ name, kg, gruppe }], largest first
//   bluete(pl, jahr, stufe)    { mon: [12 values], wer: [12 lists of names], luecken: [months 3 … 10 in which bees find nothing] }
//   sicht(pl, t)               { hecke: m, dicht: m closed and at least 1.8 m high, ab: years until that, schatten: m² under crowns }
//   wiese(alter, stufe)        [{ art, k }] shares of a meadow's flowers
//   baumHeute(art, h, t, stufe)  { h, b }: a tree of today after t years, times today's · pflegeHeute(H, stufe) hours for the garden of today
import { GPMODEL as M } from './gplan_model.js';
import { GPJDAT as D } from './gp_jahre_daten.js';
import { GBFORM } from '../gbau/gb_form.js';
export const GPJAHRE = (() => {
  const JAHRE = 10;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sum = L => L.reduce((s, v) => s + v, 0);
  const STUFEN = D.STUFEN;
  const stufeOk = s => (STUFEN[s] ? s : 'normal');
  // ---------------- what a planned thing is, for growth and care ----------------
  const ART = {
    rasen: 'rasen',
    'rasen-frei': 'rasen',
    wiese: 'wiese',
    'wiese-frei': 'wiese',
    stauden: 'stauden',
    'beet-frei': 'stauden',
    gemuese: 'gemuese',
    hochbeet: 'gemuese',
    fruehbeet: 'gemuese',
    gewaechshaus: 'gemuese',
    hecke: 'hecke',
    'hecke-frei': 'hecke',
    wildhecke: 'wildhecke',
    rosenbogen: 'ranke',
    teich: 'teich',
    'teich-rund': 'teich',
    'teich-lang': 'teich',
    teichfrei: 'teich',
    'teich-frei': 'teich',
    kies: 'kies',
    platten: 'kies',
    mulchweg: 'kies',
    'weg-frei': 'kies',
    'platz-frei': 'kies',
  };
  function flaeche(it) {
    if (!it || !Object.prototype.hasOwnProperty.call(ART, it.typ)) {
      // a mound with a bed, a lawn or a meadow on it
      if (it && it.typ === 'huegel-frei') {
        const d = (it.o && it.o.decke) || 'rasen',
          g = flaeche({
            typ: { beet: 'beet-frei', wiese: 'wiese-frei', stein: 'beet-frei' }[d] || 'rasen-frei',
            o: it.o,
          });
        return g && Object.assign(g, d === 'stein' ? { saat: 'steingarten' } : {});
      }
      return null;
    }
    const o = it.o || {},
      w = +o.w || 1,
      d = +o.d || 1,
      f = o.f && Array.isArray(o.f.p) ? o.f : null;
    let art = ART[it.typ],
      saat = art,
      m2 = w * d,
      len = Math.max(w, d);
    if (f && f.zu) m2 = Math.abs(GBFORM.inhalt(GBFORM.kurve(f.p, true)));
    else if (f) {
      len = GBFORM.laenge(GBFORM.kurve(f.p, false));
      m2 = len * (f.b || 1);
    }
    if (it.typ === 'beet-frei') {
      saat = o.pflanzung || 'stauden';
      if (saat === 'gemuese') art = 'gemuese';
      if (saat === 'leer') return null;
    }
    if (it.typ === 'gewaechshaus') m2 *= 0.55; // the beds along both sides
    return { art, saat, m2, len, hoch: +o.h || 0 };
  }
  function plan(items, plants, o = {}) {
    const F = [];
    for (const it of items || []) {
      const g = flaeche(it);
      if (g)
        F.push(Object.assign(g, { id: it.id, typ: it.typ, name: it.name || '', ab: +it.ab || 0, alt: +it.alt || 0 }));
    }
    return { F, P: (plants || []).filter(e => e && e.p), h0: o.heute || 0 };
  }
  const alter = (e, t) => {
    const a = t - (e.ab || 0);
    return a < -1e-9 ? null : Math.max(0, a) + (e.alt || 0);
  };
  // ---------------- growth ----------------
  const satt = (a, T) => {
    const x = clamp(a / T, 0, 1);
    return 1 - (1 - x) * (1 - x);
  };
  function wuchs(art, a, hoch = 1.8) {
    if (a === null) return { h: 0, dicht: 0 };
    if (art === 'hecke') {
      const H = D.HECKE,
        h0 = Math.min(H.h0, hoch);
      return {
        h: clamp((h0 + H.zuwachs * a) / Math.max(0.3, hoch), 0, 1),
        dicht: clamp(0.25 + (0.75 * a) / H.dicht, 0, 1),
      };
    }
    if (art === 'wildhecke') {
      const H = D.WILDHECKE,
        h0 = Math.min(1, H.h0 / Math.max(0.5, hoch)),
        f = satt(a, H.jahre);
      return { h: h0 + (1 - h0) * f, dicht: 0.2 + 0.8 * f };
    }
    if (art === 'stauden' || art === 'ranke') {
      const H = art === 'ranke' ? D.RANKE : D.STAUDEN,
        f = satt(a, H.jahre);
      return { h: H.h0 + (1 - H.h0) * f, dicht: f };
    }
    if (art === 'wiese') return { h: 0.75 + 0.25 * clamp(a / 2, 0, 1), dicht: clamp(0.4 + a * 0.3, 0, 1) };
    return { h: 1, dicht: 1 };
  }
  // ---------------- too close ----------------
  // only what stands side by side: herbs under a tree, a clover carpet between shrubs belong together (that is what a guild is)
  const gross = p => M.isTree(p) || p.schicht === 'strauch';
  const breite = (e, t) => {
    const a = alter(e, t);
    return a === null ? 0 : M.sizeAt(e.p, a, e.seed).w;
  };
  // how far two crowns press into each other: 0 they touch, 1 the smaller one is swallowed
  function druck(a, b, t) {
    const ra = breite(a, t) / 2,
      rb = breite(b, t) / 2;
    if (!ra || !rb) return 0;
    return (ra + rb - Math.hypot(a.x - b.x, a.y - b.y)) / (2 * Math.min(ra, rb));
  }
  // small plants of one bed: two perennials on nearly the same spot
  const nah = (a, b) => (gross(a.p) && gross(b.p)) || (!gross(a.p) && !gross(b.p) && a.p.schicht === b.p.schicht);
  const ENG = 0.3,
    ERNST = 0.6;
  function eng(P, bis = JAHRE) {
    const out = [];
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i],
          b = P[j];
        if (Math.abs(a.x - b.x) > 14 || Math.abs(a.y - b.y) > 14 || !nah(a, b)) continue;
        if (druck(a, b, bis) < ENG) continue;
        let lo = 0,
          hi = bis;
        if (druck(a, b, 0) >= ENG) hi = 0;
        else
          for (let k = 0; k < 12; k++) {
            const m = (lo + hi) / 2;
            if (druck(a, b, m) >= ENG) hi = m;
            else lo = m;
          }
        out.push({
          i,
          j,
          t: Math.round(hi * 10) / 10,
          ernst: druck(a, b, bis) >= ERNST,
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
        });
      }
    return out.sort((a, b) => a.t - b.t || a.i - b.i || a.j - b.j);
  }
  function kraft(P, i, t, paare) {
    let k = 1;
    for (const q of paare || eng(P)) {
      if (q.i !== i && q.j !== i) continue;
      const o = q.i === i ? q.j : q.i,
        wi = M.sizeAt(P[i].p, 99, P[i].seed),
        wo = M.sizeAt(P[o].p, 99, P[o].seed);
      // the taller one wins; of two alike both give a little
      const teil = wi.h > wo.h * 1.15 ? 0.1 : wo.h > wi.h * 1.15 ? 0.45 : 0.22;
      k -= teil * clamp((druck(P[i], P[o], t) - ENG) / 0.7, 0, 1);
    }
    return clamp(k, 0.55, 1);
  }
  // ---------------- what the care makes of it ----------------
  // wild: how much of the edges nettles and brambles have taken; gras: how far grass has closed a bed; both 0 … 1
  const WILDART = {
    stauden: 1,
    gemuese: 1.25,
    wiese: 0.55,
    hecke: 0.6,
    wildhecke: 0.7,
    kies: 0.6,
    ranke: 0.5,
    teich: 0.6,
    rasen: 0.45,
    pflanze: 0.6,
  };
  function zustand(stufe, a, art = 'stauden') {
    const S = STUFEN[stufeOk(stufe)],
      j = Math.max(0, a || 0),
      w = S.wild ? 1 - Math.exp(-S.wild * (WILDART[art] || 0.6) * Math.max(0, j - 0.3)) : 0,
      rein = clamp(j / 3, 0, 1);
    return { wild: w, gras: clamp(w * 1.15, 0, 1), bluete: 1 + (S.bluete - 1) * rein, ernte: 1 + (S.ernte - 1) * rein };
  }
  // hours of a range: normal – the middle of what the source says, with love – its upper end, little time – not half of its lower end
  const wahl = ([a, b], stufe) => (stufe === 'liebe' ? b : stufe === 'wenig' ? a * 0.45 : (a + b) / 2);
  // ---------------- the hours ----------------
  // how many m² of full work a large lawn or meadow is
  function grossFl(art, m2) {
    const R = D.FLAECHEN[art].min;
    return m2 <= D.GROSS.m2 ? m2 : D.GROSS.m2 + ((m2 - D.GROSS.m2) * D.GROSS[art]) / ((R[0] + R[1]) / 2);
  }
  // ---------------- the garden of today ----------------
  // a tree that stands today, h metres high: how much higher and wider it is after t years (1: as today)
  function baumHeute(art, h, t, stufe) {
    const A = D.HEUTE[art] || D.HEUTE.tree,
      // fruit trees are pruned, the border's bushes cut back: they stay as they are unless nobody has the time
      halt = art === 'hecke' ? (stufe === 'wenig' ? 1 : 0) : A.obst && stufe !== 'wenig' ? 0.4 : 1,
      H = Math.max(A.h, h * 1.04),
      k = (A.je * halt) / (A.h * 0.6),
      n = H - (H - h) * Math.exp(-k * Math.max(0, t));
    return { h: n / h, b: Math.pow(n / h, 0.85) };
  }
  // what it asks for in a year: H { gras: m² of grass, obst: fruit trees, hecke: m of bushes, laub: m² of crown } → { rasen, wiese, obst, hecke, laub } hours
  function pflegeHeute(H, stufe0) {
    const s = stufeOk(stufe0),
      F = D.FLAECHEN,
      std = (art, m2) => (grossFl(art, m2) * wahl(F[art].min, s)) / 60;
    return {
      rasen: std('rasen', H.gras || 0),
      wiese: std('wiese', H.gras || 0),
      obst: (H.obst || 0) * wahl(D.EINZELN.obstbaum.h, s),
      hecke: ((H.hecke || 0) * 1.2 * wahl(F.wildhecke.min, s)) / 60,
      laub: s === 'wenig' ? 0 : ((H.laub || 0) * D.LAUB.min) / 60,
    };
  }
  const obst = p => !!(p.darstellung && p.darstellung.typ === 'obstbaum');
  const beere = p => !obst(p) && p.schicht === 'strauch' && (p.funktionen || []).includes('ertrag');
  const ranke = p => p.schicht === 'kletter';
  const einj = p => p.form === 'einjaehrig';
  function pflege(pl, jahr, stufe0) {
    const stufe = stufeOk(stufe0),
      A = new Map();
    const dazu = (id, name, minuten, mon) => {
      if (!(minuten > 0)) return;
      const s = sum(mon) || 1,
        q = A.get(id) || { id, name, h: 0, mon: new Array(12).fill(0) };
      q.h += minuten / 60;
      mon.forEach((v, i) => (q.mon[i] += ((minuten / 60) * v) / s));
      A.set(id, q);
    };
    const giess = stufe === 'wenig' ? 0.4 : stufe === 'liebe' ? 1.3 : 1;
    const kg = { baum: 0, beere: 0, beet: 0 };
    // several lawns are mown in one go: the degression counts the sum
    const summe = {};
    for (const f of pl.F) if (alter(f, jahr + 0.5) !== null) summe[f.art] = (summe[f.art] || 0) + f.m2;
    for (const f of pl.F) {
      const a = alter(f, jahr + 0.5);
      if (a === null) continue;
      const R = D.FLAECHEN[f.art];
      if (R) {
        let m2 = f.m2;
        if ((f.art === 'rasen' || f.art === 'wiese') && summe[f.art] > D.GROSS.m2)
          m2 *= grossFl(f.art, summe[f.art]) / summe[f.art];
        dazu(f.art, R.name, m2 * wahl(R.min, stufe) * (a < 1 ? R.jung[0] : a < 2 ? R.jung[1] : 1), R.mon);
      }
      const G = D.GIESSEN;
      if (f.art === 'gemuese') dazu('giessen', 'Gießen', f.m2 * G.gemuese * 22 * giess, G.mon);
      else if (a < 2) {
        if (f.art === 'stauden') dazu('giessen', 'Gießen', f.m2 * G.beet * 22 * giess, G.mon);
        if (f.art === 'hecke' || f.art === 'wildhecke') dazu('giessen', 'Gießen', f.len * G.hecke * 22 * giess, G.mon);
      }
      if (f.art === 'ranke')
        dazu('ranke', D.EINZELN.ranke.name, wahl(D.EINZELN.ranke.h, stufe) * 60, D.EINZELN.ranke.mon);
      if (f.art === 'stauden' && stufe !== 'wenig') {
        dazu('mulchen', 'Mulchen', f.m2 * D.MULCHEN.beet, D.MULCHEN.mon);
        // divided in the fourth, eighth … year
        if (Math.floor(a) % D.TEILEN.alle === D.TEILEN.alle - 1)
          dazu('teilen', 'Stauden teilen', f.m2 * D.TEILEN.min, D.TEILEN.mon);
      }
    }
    for (const e of pl.P) {
      const a = alter(e, jahr + 0.5);
      if (a === null) continue;
      const p = e.p,
        s = M.sizeAt(p, a, e.seed),
        baum = M.isTree(p),
        str = p.schicht === 'strauch' || ranke(p);
      if (obst(p))
        dazu(
          'obstbaum',
          D.EINZELN.obstbaum.name,
          wahl(D.EINZELN.obstbaum.h, stufe) * 60 * (0.4 + 0.6 * s.f),
          D.EINZELN.obstbaum.mon
        );
      else if (ranke(p))
        dazu(
          'ranke',
          D.EINZELN.ranke.name,
          wahl(D.EINZELN.ranke.h, stufe) * 60 * (0.3 + 0.7 * s.f),
          D.EINZELN.ranke.mon
        );
      else if (beere(p))
        dazu(
          'beere',
          D.EINZELN.beere.name,
          wahl(D.EINZELN.beere.h, stufe) * 60 * (0.3 + 0.7 * s.f),
          D.EINZELN.beere.mon
        );
      else if (!baum && !str) {
        const R = D.FLAECHEN[einj(p) || p.schicht === 'wurzel' ? 'gemuese' : 'stauden'];
        dazu(
          einj(p) || p.schicht === 'wurzel' ? 'gemuese' : 'stauden',
          R.name,
          Math.max(0.08, s.w * s.w) * wahl(R.min, stufe),
          R.mon
        );
      }
      const G = D.GIESSEN;
      if (a < 2 || einj(p)) dazu('giessen', 'Gießen', (baum ? G.baum : str ? G.strauch : G.staude) * 22 * giess, G.mon);
      if (stufe !== 'wenig' && a < 5 && (baum || str))
        dazu('mulchen', 'Mulchen', baum ? D.MULCHEN.baum : D.MULCHEN.strauch, D.MULCHEN.mon);
      if (stufe !== 'wenig' && baum && p.laub === 'sommergruen' && a > 2)
        dazu('laub', 'Laub rechen', (Math.PI * s.w * s.w * D.LAUB.min) / 4, D.LAUB.mon);
    }
    for (const q of ernte(pl, jahr, stufe)) {
      kg[q.gruppe] += q.kg;
      dazu('ernten', 'Ernten', (q.kg / D.PFLUECKEN[q.gruppe]) * 60, monatVon(q.mon));
    }
    const aufgaben = [...A.values()].sort((a, b) => b.h - a.h),
      mon = new Array(12).fill(0);
    for (const q of aufgaben) q.mon.forEach((v, i) => (mon[i] += v));
    return { aufgaben, h: sum(mon), mon, woche: mon.map(v => v / 4.35) };
  }
  const monatVon = r => {
    const m = new Array(12).fill(0);
    if (!r) return m.fill(1);
    for (let i = 1; i <= 12; i++) if (M.inMonths(i, r)) m[i - 1] = 1;
    return m;
  };
  // ---------------- the harvest ----------------
  function ernte(pl, jahr, stufe) {
    const by = new Map(),
      dazu = (name, kg, gruppe, mon) => {
        if (!(kg > 0)) return;
        const q = by.get(name) || { name, kg: 0, gruppe, mon };
        q.kg += kg;
        by.set(name, q);
      };
    for (const f of pl.F) {
      const a = alter(f, jahr + 0.5);
      if (a === null || f.art !== 'gemuese') continue;
      const g = D.GEMUESE,
        k =
          f.typ === 'hochbeet'
            ? g.hochbeet
            : f.typ === 'gewaechshaus'
              ? g.glas
              : f.typ === 'fruehbeet'
                ? g.fruehbeet
                : g.beet * g.weg;
      dazu('Gemüse', f.m2 * k * zustand(stufe, a, 'gemuese').ernte, 'beet', [6, 10]);
    }
    pl.P.forEach(e => {
      const p = e.p,
        // the harvest of the summer that lies in this year; annuals are sown anew every spring
        a = alter(e, jahr + 1);
      if (!p.ernte || a === null || a < 0.5) return;
      const kg = einj(p) || p.schicht === 'wurzel' ? M.kgFull(p) : M.harvestKg(p, Math.floor(a + 1e-6), e.seed);
      dazu(
        p.name,
        kg * zustand(stufe, a, 'pflanze').ernte,
        M.isTree(p) ? 'baum' : p.schicht === 'strauch' || ranke(p) ? 'beere' : 'beet',
        p.ernte.monate
      );
    });
    return [...by.values()]
      .map(q => Object.assign(q, { kg: Math.round(q.kg * 10) / 10 }))
      .filter(q => q.kg > 0)
      .sort((a, b) => b.kg - a.kg);
  }
  // ---------------- what blooms when ----------------
  const FNAME = {
    stauden: 'Staudenbeet',
    praerie: 'Präriebeet',
    schatten: 'Schattenbeet',
    kraeuter: 'Kräuter',
    steingarten: 'Steingarten',
    kiesbeet: 'Kiesbeet',
    teppich: 'Bodendecker',
    polster: 'Bodendecker',
    gemuese: 'Gemüsebeet',
    wiese: 'Blumenwiese',
    wildhecke: 'Wildobst-Hecke',
    rasen: 'Klee im Rasen',
  };
  function bluete(pl, jahr, stufe) {
    const mon = new Array(12).fill(0),
      wer = Array.from({ length: 12 }, () => new Map());
    const dazu = (i, name, v) => {
      mon[i] += v;
      wer[i].set(name, (wer[i].get(name) || 0) + v);
    };
    for (const f of pl.F) {
      const B = D.BLUEHEN[f.saat] || D.BLUEHEN[f.art],
        a = alter(f, jahr + 0.5);
      if (!B || a === null || f.art === 'hecke') continue;
      const k = wuchs(f.art, a, f.hoch).dicht * zustand(stufe, a, f.art).bluete;
      B.forEach((v, i) => v && dazu(i, FNAME[f.saat] || FNAME[f.art], v * f.m2 * k));
    }
    for (const e of pl.P) {
      const a = alter(e, jahr + 0.5),
        p = e.p;
      if (a === null || !p.bluete) continue;
      const s = M.sizeAt(p, a, e.seed),
        m2 = (Math.PI * s.w * s.w) / 4,
        jung = M.isTree(p) ? clamp(a / 4, 0, 1) : 1;
      for (let i = 1; i <= 12; i++)
        if (M.inMonths(i, p.bluete.monate)) dazu(i - 1, p.name, m2 * jung * zustand(stufe, a, 'pflanze').bluete);
    }
    // bees fly from March to October: a month with next to nothing is a gap
    const luecken = [];
    for (let i = 2; i <= 9; i++) if (mon[i] < 0.5) luecken.push(i + 1);
    return { mon, wer: wer.map(w => [...w.entries()].sort((a, b) => b[1] - a[1]).map(q => q[0])), luecken };
  }
  // ---------------- shade and privacy ----------------
  const MANN = 1.8;
  function sicht(pl, t) {
    let hecke = 0,
      dicht = 0,
      ab = null,
      schatten = 0;
    for (const f of pl.F) {
      if (f.art !== 'hecke' && f.art !== 'wildhecke') continue;
      hecke += f.len;
      if (f.hoch < MANN - 0.21) continue; // a low hedge never hides anything
      const zu = q => {
        const a = alter(f, q),
          W = wuchs(f.art, a, f.hoch);
        return a !== null && W.dicht >= 0.8 && W.h * f.hoch >= Math.min(MANN, f.hoch) - 0.05;
      };
      if (zu(t)) dicht += f.len;
      for (let q = 0; q <= 30; q += 0.25)
        if (zu(q)) {
          ab = ab === null ? q : Math.min(ab, q);
          break;
        }
    }
    for (const e of pl.P) {
      const a = alter(e, t);
      if (a === null || !M.isTree(e.p)) continue;
      const s = M.sizeAt(e.p, a, e.seed);
      if (s.h > 2.2) schatten += (Math.PI * s.w * s.w) / 4;
    }
    return { hecke, dicht, ab, schatten };
  }
  // ---------------- a meadow's flowers ----------------
  function wiese(a, stufe) {
    const J = D.WIESE.jahre,
      j = clamp(a || 0, 0, J[J.length - 1]);
    let i = 0;
    while (i < J.length - 2 && j > J[i + 1]) i++;
    const u = clamp((j - J[i]) / (J[i + 1] - J[i]), 0, 1),
      Z = zustand(stufe, a, 'wiese'),
      out = [];
    for (const [art, v] of Object.entries(D.WIESE.arten)) {
      let k = v[i] + (v[i + 1] - v[i]) * u;
      // not mown: the grasses win, only the tall and tough ones stay
      if (Z.wild)
        k *= art === 'labkraut' || art === 'flockenblume' || art === 'schafgarbe' ? 1 - 0.4 * Z.wild : 1 - Z.wild;
      if (stufe === 'liebe') k *= Z.bluete;
      if (k > 0.02) out.push({ art, k });
    }
    return out;
  }
  // ---------------- in words ----------------
  const de = (v, d = 0) => v.toFixed(d).replace('.', ',');
  // hours as one says them: „eine halbe Stunde“, „etwa 3 Stunden“
  function stunden(h) {
    if (h < 0.2) return 'ein paar Minuten';
    if (h < 0.4) return 'etwa eine Viertelstunde';
    if (h < 0.75) return 'etwa eine halbe Stunde';
    if (h < 1.25) return 'etwa eine Stunde';
    if (h < 3) return 'etwa ' + de(Math.round(h * 2) / 2, (Math.round(h * 2) / 2) % 1 ? 1 : 0) + ' Stunden';
    return 'etwa ' + Math.round(h) + ' Stunden';
  }
  const kg = v => (v >= 10 ? de(Math.round(v)) : de(v, 1)) + ' kg';
  return {
    JAHRE,
    STUFEN,
    flaeche,
    plan,
    alter,
    wuchs,
    eng,
    kraft,
    zustand,
    pflege,
    ernte,
    bluete,
    sicht,
    wiese,
    stunden,
    kg,
    druck,
    MANN,
    baumHeute,
    pflegeHeute,
  };
})();
