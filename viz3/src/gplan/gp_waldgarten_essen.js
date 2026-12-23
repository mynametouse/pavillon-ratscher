// ===================== v27-netz 4: what two people eat of the garden (GPWALDESSEN, pure) =====================
// Falko, 23.12.2026: „Ich möchte mich auch von dem Garten ernähren können“. Honest: what is picked is not yet eaten. Two people eat so much fruit, so many
// vegetables in a month and no more; what keeps goes into the cellar and is spread over its months; what is too much at once is left over and said so.
//   GPWALDESSEN.jahr(L)      L: [{ id, name, teil, kg (as picked, the whole year), essbar, kcal, eiweiss, vitc (in 100 g on the plate), monate, lagert (months it keeps, one way or the
//                          other), roh (… as it is), gruppe }]
//        → { kg, gegessen, uebrig, anteil: { energie, eiweiss, vitc }, tage (days of energy for two), saft?: { liter, energie } (from fruit left over), monate: [12 × { frisch, lager, anteil, kg, teller }] }
//   GPWALDESSEN.gruppe(p, w, s)   what it is on the table: obst, gemuese, sattmacher, nuss, huelse, kraut, pilz, ei
//   GPWALDESSEN.BEDARF       what two people need a day · .EI a hen's year
export const GPWALDESSEN = (() => {
  // a day of a man and a woman between 25 and 50, moderately active (reference values of the DGE: 2700 and 2100 kcal, 57 and 48 g, 110 and 95 mg)
  const BEDARF = { energie: 4800, eiweiss: 105, vitc: 205 };
  // what two people eat of a kind in a month at most, kg on the plate (assumed: a day 400 g of fruit, 500 g of vegetables, 400 g of potatoes, 60 g of nuts
  // each, 10 g of herbs …), and what makes a plate of it
  const HOECHSTENS = { obst: 24, gemuese: 30, sattmacher: 24, nuss: 3.6, huelse: 6, kraut: 0.6, pilz: 3, ei: 5.4 },
    TELLER = { obst: 0.2, gemuese: 0.2, sattmacher: 0.25, nuss: 0.03, huelse: 0.08, kraut: 0.02, pilz: 0.15, ei: 0.12 };
  const TAGE = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  // a small press: litres from a kilo, kcal in a litre (assumed)
  const SAFT = { liter: 0.6, kcal: 450 };
  // vitamin C left: fresh from the store, from a jar or dried (assumed)
  const VITC = { roh: 0.7, glas: 0.4 },
    GLAS = 11; // months what is bottled or dried keeps
  // four hens, eggs of 60 g with their shell (how many a month: pflege/rob_huehner.js); their feed is bought
  const EI = {
    monat: [0.3, 0.45, 0.75, 0.9, 0.92, 0.9, 0.86, 0.8, 0.68, 0.5, 0.32, 0.25],
    g: 60,
    essbar: 0.88,
    kcal: 150,
    eiweiss: 12.5,
    futter_kg: 45, // a hen and a year
  };
  function gruppe(p, w, s) {
    const f = (p && p.funktionen) || [],
      t = (p && p.darstellung && p.darstellung.typ) || '',
      k = s.kcal_100g || 0;
    if (w && w.stockwerk === 'pilz') return 'pilz';
    if (k >= 450) return 'nuss';
    if (k >= 220 && (s.eiweiss_100g || 0) >= 15) return 'huelse';
    if (/^(kartoffel|topinambur|pastinake|esskastanie|edelkastanie)/.test((p && p.id) || '')) return 'sattmacher';
    if (/gewürz|würze|tee\b|sirup|gerieben|blüten|halme|triebe|sparsam/i.test(s.teil || '')) return 'kraut';
    if (f.includes('gewuerz') && !f.includes('ertrag') && !f.includes('bodendecker')) return 'kraut';
    if (/^(oregano|thymian|minze|salbei|rosmarin|suessdolde)/.test((p && p.id) || '')) return 'kraut';
    if (
      /obstbaum|strauch|kletter|laubbaum/.test(t)
        ? !/blatt|blätter|triebe|blüte|bohne/i.test(s.teil || '')
        : /beere|frucht|früchte/i.test(s.teil || '')
    )
      return 'obst';
    return 'gemuese';
  }
  // how many months it keeps in one way or the other
  const haltbar = s => Math.max(s.lagert_monate || 0, /eingemacht|getrocknet/.test(s.wie || '') ? GLAS : 0);
  function jahr(L) {
    const M = Array.from({ length: 12 }, () => ({
        frisch: new Map(),
        lager: new Map(),
        e: 0,
        p: 0,
        c: 0,
        kg: 0,
        teller: 0,
      })),
      Q = L.filter(q => q.kg > 0 && q.monate && q.monate.length),
      stock = [], // { q, kg, noch: months it still keeps }
      // what does not keep, by month and kind; what goes into the cellar, by month
      FRISCH = M.map((_, i) => {
        const B = new Map();
        for (const q of Q)
          if (!(q.lagert > 0) && q.monate.includes(i + 1))
            (B.get(q.gruppe) || B.set(q.gruppe, []).get(q.gruppe)).push(q);
        return [...B.entries()];
      }),
      KELLER = M.map((_, i) => Q.filter(q => q.lagert > 0 && q.monate.includes(i + 1)));
    let uebrig = 0,
      obstUebrig = 0,
      krautUebrig = 0; // (herbs nobody needs are not picked: they go on growing and count as no harvest)
    // alter: months since it was picked
    const iss = (m, q, kg, frisch, zaehlt, alter = 0) => {
      if (!(kg > 1e-6) || !zaehlt) return;
      const z = M[m],
        roh = kg / q.essbar,
        T = frisch ? z.frisch : z.lager,
        k = q.id;
      T.set(k, { id: q.id, name: q.name, kg: ((T.get(k) || {}).kg || 0) + roh });
      z.e += kg * 10 * (q.kcal || 0);
      z.p += kg * 10 * (q.eiweiss || 0);
      z.c += kg * 10 * (q.vitc || 0) * (frisch ? 1 : alter <= (q.roh ?? q.lagert) ? VITC.roh : VITC.glas);
      z.kg += roh;
      z.teller += kg / TELLER[q.gruppe];
    };
    // twice round the year: the second time last winter's cellar is there from the start
    for (let r = 0; r < 24; r++) {
      const m = r % 12,
        zaehlt = r >= 12,
        frei = Object.assign({}, HOECHSTENS);
      // what does not keep first
      for (const [g, F] of FRISCH[m]) {
        const S = F.reduce((s, q) => s + (q.kg * q.essbar) / q.monate.length, 0),
          k = S > frei[g] ? frei[g] / S : 1;
        for (const q of F) {
          const da = (q.kg * q.essbar) / q.monate.length;
          iss(m, q, da * k, true, zaehlt);
          if (zaehlt) {
            uebrig += (da * (1 - k)) / q.essbar;
            if (g === 'obst') obstUebrig += (da * (1 - k)) / q.essbar;
            if (g === 'kraut') krautUebrig += (da * (1 - k)) / q.essbar;
          }
        }
        frei[g] -= S * k;
      }
      for (const q of KELLER[m])
        stock.push({ q, kg: (q.kg * q.essbar) / q.monate.length, noch: 1 + Math.round(q.lagert), alter: 0, neu: true });
      // the cellar: spread over the months it keeps, what ends first goes first
      stock.sort((a, b) => a.noch - b.noch);
      for (const s of stock) {
        const kg = Math.min(s.kg / s.noch, Math.max(0, frei[s.q.gruppe]));
        iss(m, s.q, kg, s.neu || s.q.monate.includes(m + 1), zaehlt, s.alter);
        frei[s.q.gruppe] -= kg;
        s.kg -= kg;
        s.noch--;
        s.alter++;
        s.neu = false;
      }
      for (let i = stock.length - 1; i >= 0; i--)
        if (stock[i].noch <= 0) {
          if (zaehlt) {
            uebrig += stock[i].kg / stock[i].q.essbar;
            if (stock[i].q.gruppe === 'obst') obstUebrig += stock[i].kg / stock[i].q.essbar;
            if (stock[i].q.gruppe === 'kraut') krautUebrig += stock[i].kg / stock[i].q.essbar;
          }
          stock.splice(i, 1);
        }
    }
    const r2 = v => Math.round(v * 100) / 100,
      r4 = v => Math.round(v * 1e4) / 1e4,
      aus = T =>
        [...T.values()]
          .map(e => ({ ...e, kg: r2(e.kg) }))
          .filter(e => e.kg > 0)
          .sort((a, b) => b.kg - a.kg),
      an = (v, b, d) => Math.min(1, v / (b * d)),
      monate = M.map((z, i) => ({
        frisch: aus(z.frisch),
        lager: aus(z.lager),
        kg: r2(z.kg),
        teller: Math.round(z.teller),
        anteil: {
          energie: r4(an(z.e, BEDARF.energie, TAGE[i])),
          eiweiss: r4(an(z.p, BEDARF.eiweiss, TAGE[i])),
          vitc: r4(an(z.c, BEDARF.vitc, TAGE[i])),
        },
      })),
      // (more vitamin C in August than one needs does not help in February: the year is the mean of its months)
      mittel = k => r4(monate.reduce((s, z, i) => s + z.anteil[k] * TAGE[i], 0) / 365.25),
      kg = Q.reduce((s, q) => s + q.kg, 0) - krautUebrig;
    return {
      kg: r2(kg),
      gegessen: r2(M.reduce((s, z) => s + z.kg, 0)),
      uebrig: r2(Math.max(0, uebrig - krautUebrig)),
      // what the press makes of the fruit nobody can eat in time; more than half a litre a day each is not drunk
      ...(obstUebrig > 30
        ? (l => ({ saft: { liter: l, energie: r4((l * SAFT.kcal) / (BEDARF.energie * 365.25)) } }))(
            Math.round(Math.min(365, obstUebrig * SAFT.liter))
          )
        : {}),
      anteil: { energie: mittel('energie'), eiweiss: mittel('eiweiss'), vitc: mittel('vitc') },
      tage: Math.round(M.reduce((s, z) => s + z.e, 0) / BEDARF.energie),
      monate,
    };
  }
  // the hens as something one picks every month (n hens)
  const eier = (n = 4) =>
    EI.monat.map((j, i) => ({
      id: 'ei',
      name: 'Eier',
      teil: 'Eier',
      kg: (n * j * TAGE[i] * EI.g) / 1000,
      essbar: EI.essbar,
      kcal: EI.kcal,
      eiweiss: EI.eiweiss,
      vitc: 0,
      monate: [i + 1],
      lagert: 0,
      gruppe: 'ei',
    }));
  return { BEDARF, HOECHSTENS, TELLER, TAGE, EI, gruppe, haltbar, jahr, eier };
})();
