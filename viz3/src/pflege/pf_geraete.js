// ===================== v25-pflege 1: what helps in the garden (PFGERAET, pure, imports nothing) =====================
// Falko, 23.12.2026: „… dass er sich selbst pflegt. Gegebenenfalls ist auch Technologie nötig dafür, die auch integrieren … mit wenig menschlichem
// Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar ernten.“ The contract between „Pflege“ (gg/gg_pflege.js: how much work, how it gets less,
// the week's plan) and the devices as they stand and drive (pflege/rob_*.js, gbau/gb_mehr_pflege.js). One row a device, PFGERAET[key] =
//   typ      the catalogue's type, or a list of them; wenn(o): only with these options of the thing (o with its defaults)
//   name     as people call it
//   tut      what it does: 'rasen' | 'giessen' | 'jaeten' | 'ernten' | 'laub' | 'lueften' | 'tiere' – the first one gives the hours in the week's plan
//   spart(c) → { <work>: hours a year } less than without it, by the works of pf_aufwand.js (rasen, kanten, giessen, beet, gemuese, ernten, laub, lueften,
//            tiere …); a minus is work that comes with it.   c = { h: { rasen: 24 … } hours a year as the garden stands, m2: { rasen, beet, gemuese, laub … },
//            n: { obst … }, hat('giessuhr'): is there such a device too, o: the device's options, fl: the m² it looks after when the plan knows them, zahl: how many of them there are }
//   wh       watt hours on a day it works, a number or o => number         liter   litres on such a day, the same way
//   preis    [from, to] euros, with what belongs to it, day in quelle      braucht ['strom' | 'wasser']  (what has to reach it)
//   grenze   one sentence: what it cannot do                               stand   'kaufbar' | 'selbst bauen' | 'versuch' | 'zukunft'
//   quelle   [[what, page, day] …], or 'angenommen'
//   zeit     its own hours over the rule of its first work (pf_plan.js REGELN), e.g. { von: 11, bis: 15, tage: [0, 2, 4] } (0 Monday)
//   … and for the suggestion „Weniger Arbeit“ (pf_wege.js), all of them optional:
//   satz     one short sentence (else grenze stands there)                 zu      the work it is offered at: rasen, kanten, giessen, gemuese, beet, ernten, laub, lueften
//   art      'technik' (when it needs power) | 'klein'                      o       the options it is built with
//   ort      where it goes: 'beet' (at every vegetable bed) | 'glashaus' | 'baum' (under the largest fruit tree) | 'ecke' (a quiet place)
//   anbieten false: it is not offered by itself (it still counts once it stands)
// Rules of the house: no brands, prices and performance as a range with a page and a day or „angenommen“; what one cannot buy is a „Versuch“.
export const PFGERAET = (() => {
  // the share of a work that a device takes over: fl of the m² there are, and of these the part it really does
  const teil = (c, art, m2, k) => {
    const da = (c.m2 && c.m2[art]) || 0;
    return ((c.h && c.h[art]) || 0) * k * (da > 0 && Number.isFinite(m2) ? Math.min(1, m2 / da) : 1);
  };
  const G = {
    // ---------------- what the supply brought (vs/vs_strom*.js, vs/vs_wasser*.js) – pflege's rows ----------------
    maehroboter: {
      typ: 'vs-maeher',
      name: 'Mähroboter',
      tut: ['rasen'],
      // the edges, clearing up before it, cleaning, new blades: a tenth of the hours stays
      spart: c => ({ rasen: teil(c, 'rasen', c.fl ?? (c.o && c.o.produkt === 'frei' ? 500 : 250), 0.9) }),
      wh: o => (o && o.produkt === 'frei' ? 233 : 70),
      liter: 0,
      preis: [380, 1000],
      braucht: ['strom'],
      grenze: 'Die Ränder an Beeten und Mauern bleiben stehen, wenn keine ebenerdige Mähkante da ist.',
      stand: 'kaufbar',
      quelle: [['Preise und Flächen: Gerätedaten der Versorgung (vs_produkte_strom.js)', '', '12/2026']],
    },
    giessuhr: {
      typ: 'vs-zapfstelle',
      wenn: o => o.bauart === 'uhr',
      name: 'Gießuhr mit Bodenfühler',
      tut: ['giessen'],
      // (it opens and closes: without a drip line or a sprinkler somebody still carries the hose)
      spart: c => ({ giessen: c.hat && c.hat('tropfrohr') ? 0 : teil(c, 'giessen', c.fl ?? 30, 0.2) }),
      wh: 0, // (batteries)
      liter: 60,
      preis: [120, 260],
      braucht: ['wasser'],
      grenze: 'Sie dreht nur auf und zu. Das Wasser an die Pflanzen bringt erst ein Tropfrohr oder ein Sprenger.',
      stand: 'kaufbar',
      quelle: 'angenommen',
    },
    tropfrohr: {
      typ: 'vs-tropf',
      name: 'Tropfrohr im Beet',
      tut: ['giessen'],
      // (with a clock at the tap nobody is needed any more)
      spart: c => ({
        giessen: teil(c, 'giessen', c.fl ?? (c.o ? c.o.w * c.o.d : 4), c.hat && c.hat('giessuhr') ? 0.95 : 0.6),
      }),
      wh: 0,
      liter: o => Math.round(((o && o.w) || 3) * ((o && o.d) || 1.2) * 2),
      preis: [30, 90],
      braucht: ['wasser'],
      grenze: 'Ohne Uhr am Hahn muss man es selbst auf- und zudrehen.',
      stand: 'kaufbar',
      quelle: 'angenommen',
    },
    sprenger: {
      typ: 'vs-regner',
      name: 'Rasensprenger',
      tut: ['giessen'],
      spart: c => ({ giessen: teil(c, 'giessen', c.fl ?? 40, 0.35) }),
      wh: 0,
      liter: o => Math.round(Math.PI * (+((o && o.weite) || 8)) ** 2 * 5), // once a week 5 mm
      preis: [25, 60],
      braucht: ['wasser'],
      grenze: 'Er braucht viel Wasser auf einmal, und ein Teil verdunstet.',
      stand: 'kaufbar',
      quelle: 'angenommen',
      zeit: { von: 5, bis: 7, tage: [3] }, // once a week for long
    },

    // ---------------- roboter: from here on your rows (mark them // v25-roboter) ----------------
  };
  return G;
})();
if (typeof window !== 'undefined') window.PFGERAET = PFGERAET;
