// ===================== v25-pflege 1: what helps in the garden (PFGERAET, pure, imports nothing) =====================
// Falko, 23.12.2026: „… dass er sich selbst pflegt. Gegebenenfalls ist auch Technologie nötig dafür, die auch integrieren … mit wenig menschlichem
// Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar ernten.“ The contract between „Pflege“ (gg/gg_pflege.js: how much work, how it gets less,
// the week's plan) and the devices as they stand and drive (pflege/rob_*.js, gbau/gb_mehr_pflege.js). One row a device, PFGERAET[key] =
//   typ      the catalogue's type, or a list of them; wenn(o): only with these options of the thing (o with its defaults)
//   name     as people call it
//   tut      what it does: 'rasen' | 'giessen' | 'jaeten' | 'ernten' | 'laub' | 'lueften' | 'tiere' – the first one gives the hours in the week's plan
//   spart(c) → { <work>: hours a year } less than without it, by the works of pf_werte.js ARBEIT (rasen, kanten, giessen, stauden, gemuese, ernten, laub, lueften,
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
    // v25-roboter (pflege/rob_beet.js): a portal on rails over a bed it brings along
    beetroboter: {
      typ: 'pf-beetroboter',
      name: 'Beetroboter',
      tut: ['jaeten', 'giessen'],
      spart: c => {
        const m2 = c.fl ?? Math.max(1, ((c.o && c.o.w) || 3.4) - 0.3) * 1.1;
        return { giessen: teil(c, 'giessen', m2, 0.95), gemuese: teil(c, 'gemuese', m2, 0.4) };
      },
      wh: 130,
      liter: o => Math.round((((o && o.w) || 3.4) - 0.3) * 1.1 * 2),
      preis: [2500, 4500],
      braucht: ['strom', 'wasser'],
      grenze: 'Ernten kann er nicht, und was höher als einen halben Meter wächst, steht ihm im Weg.',
      stand: 'kaufbar',
      quelle: 'angenommen',
      // small rounds all day long: feeling, watering, chopping, taking pictures
      zeit: { von: 8, bis: 19, hell: 0.5, nass: false, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'arbeitet im Beet' },
    },
    // v25-roboter (pflege/rob_glas.js): the greenhouse's own sashes, cloth and fan (its option „Lüftung: von selbst“)
    glashausluft: {
      typ: 'gewaechshaus',
      wenn: o => o.klima === 'wachs',
      name: 'Glashaus, das selbst lüftet',
      o: { klima: 'wachs' }, // (what „Einbauen“ sets)
      ort: 'glashaus',
      tut: ['lueften'],
      spart: c => ({ lueften: ((c.h && c.h.lueften) || 0) * 0.95 }),
      wh: 60, // (the fan; the sashes need none)
      liter: 0,
      preis: [320, 650],
      braucht: [],
      grenze: 'Das Wachs braucht eine gute Viertelstunde. Bei plötzlicher Sonne hilft nur, die Tür offen zu lassen.',
      stand: 'kaufbar',
      quelle: 'angenommen',
    },
    // v25-roboter (pflege/rob_ernte.js): what falls rolls into the crate
    erntenetz: {
      typ: 'pf-netz',
      name: 'Erntenetz mit Rollsammler',
      tut: ['ernten'],
      spart: c => ({ ernten: ((c.h && c.h.ernten) || 0) * Math.min(0.6, 0.6 / Math.max(1, (c.n && c.n.obst) || 1)) }),
      wh: 0,
      liter: 0,
      preis: [120, 280],
      braucht: [],
      grenze: 'Birnen und Pflaumen bekommen Druckstellen. Die pflückt man besser von Hand.',
      stand: 'selbst bauen',
      quelle: 'angenommen',
      zeit: { mon: [7, 10], von: 7, bis: 19, regen: false, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'sammelt, was fällt' },
    },
    // v25-roboter (pflege/rob_arm.js): what one cannot buy for a garden yet
    erntearm: {
      typ: 'pf-erntearm',
      name: 'Erntearm',
      tut: ['ernten'],
      spart: c => ({ ernten: Math.min(4, ((c.h && c.h.ernten) || 0) * 0.1) }),
      wh: 160,
      liter: 0,
      preis: [2500, 5000],
      braucht: ['strom'],
      grenze:
        'Er sieht nur, was nicht hinter Blättern hängt, und kann bis jetzt nur Tomaten. Kaufen kann man ihn für den Garten noch nicht.',
      stand: 'versuch',
      quelle: 'angenommen',
      zeit: {
        mon: [7, 10],
        von: 9,
        bis: 18,
        regen: true,
        nass: false,
        tage: [0, 1, 2, 3, 4, 5, 6],
        wort: 'erntet Tomaten',
      },
      anbieten: false,
    },
    // v25-roboter (pflege/rob_huehner.js): four hens – they bring work with them, but little: feeder and drinker last a week, the hatch goes with the sun
    huehner: {
      typ: 'pf-huehner',
      name: 'Hühnerstall mit Sonnenklappe',
      tut: ['tiere'],
      spart: c => ({ tiere: -26, stauden: Math.min(3, ((c.h && c.h.stauden) || 0) * 0.06) }),
      wh: 0, // (its own small module)
      liter: 1,
      preis: [650, 1400],
      braucht: [],
      satz: 'Vier Hühner fressen Schnecken und Küchenreste. Eine halbe Stunde Arbeit in der Woche kommt dazu, Eier auch.',
      grenze:
        'Länger als eine Woche geht es nicht ohne Nachbarn, der nach ihnen sieht. Und im Gemüsebeet scharren sie alles um.',
      stand: 'selbst bauen',
      quelle: 'angenommen',
      ort: 'ecke',
      anbieten: false, // (who wants less work is not offered animals)
    },
    // v25-roboter (pflege/rob_karre.js): it carries what one would push
    karre: {
      typ: 'pf-karre',
      name: 'Schubkarre, die mitkommt',
      tut: ['tragen'],
      spart: c => ({ laub: ((c.h && c.h.laub) || 0) * 0.15, stauden: Math.min(2, ((c.h && c.h.stauden) || 0) * 0.05) }),
      wh: 40,
      liter: 0,
      preis: [850, 1900],
      braucht: [], // (its battery is charged at the house)
      grenze: 'Auf nassem Hang rutscht sie, und durch die Gartentür muss man sie lenken.',
      stand: 'versuch',
      quelle: 'angenommen',
      zeit: { immer: false, mon: [1, 12], von: 0, bis: 24, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'steht bereit' },
      anbieten: false,
    },
    // v25-roboter (pflege/rob_trommel.js): nobody forks a heap over
    trommelkompost: {
      typ: 'pf-trommel',
      name: 'Trommelkomposter',
      tut: ['kompost'],
      spart: c => ({ gemuese: Math.min(3, ((c.h && c.h.gemuese) || 0) * 0.06) }),
      wh: 0,
      liter: 0,
      preis: [90, 220],
      braucht: [],
      grenze: 'Er fasst wenig. Für Laub und Schnittgut eines ganzen Gartens braucht es den Haufen weiterhin.',
      stand: 'kaufbar',
      quelle: 'angenommen',
      zeit: { immer: false, mon: [1, 12], von: 0, bis: 24, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'arbeitet von selbst' },
      anbieten: false,
    },
    // v25-roboter (pflege/rob_wasser.js): the clock that opens one circle after the other
    ventilkasten: {
      typ: 'pf-ventile',
      name: 'Ventilkasten mit Gießuhr',
      tut: ['steuern', 'giessen'],
      spart: c => ({ giessen: ((c.h && c.h.giessen) || 0) * 0.35 }),
      wh: 45,
      liter: 0, // (the circles count for themselves)
      preis: [330, 700],
      braucht: ['strom', 'wasser'],
      grenze: 'Er verteilt das Wasser nur. Was es im Beet verteilt, Tropfrohr oder Sprüher, kommt noch dazu.',
      stand: 'kaufbar',
      quelle: 'angenommen',
      zeit: { immer: false, mon: [4, 10], von: 5, bis: 9, nass: true, tMin: 3, wasser: true, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'öffnet die Kreise nacheinander' }, // prettier-ignore
    },
    fuehlermast: {
      typ: 'pf-fuehler',
      name: 'Fühlermast',
      tut: ['messen'],
      // it waters less often, and the mower is not sent out into the wet
      spart: c => ({ giessen: ((c.h && c.h.giessen) || 0) * 0.05 }),
      wh: 0, // (its own small module)
      liter: 0,
      preis: [180, 420],
      braucht: [],
      grenze: 'Er misst nur. Ohne Gießuhr, die auf ihn hört, spart er nichts.',
      stand: 'kaufbar',
      quelle: 'angenommen',
      zeit: { immer: false, mon: [1, 12], von: 0, bis: 24, tage: [0, 1, 2, 3, 4, 5, 6], wort: 'misst' },
    },
    mikrosprueher: {
      typ: 'pf-mikro',
      name: 'Mikrosprüher',
      tut: ['giessen'],
      spart: c => ({ giessen: teil(c, 'giessen', c.fl ?? (c.o ? c.o.w * c.o.d : 4), 0.9) }),
      wh: 0,
      liter: o => Math.round(((o && o.w) || 3) * ((o && o.d) || 1.2) * 2.6),
      preis: [40, 110],
      braucht: ['wasser'],
      grenze: 'Sie machen auch die Blätter nass. Für Tomaten ist das nichts.',
      stand: 'kaufbar',
      quelle: 'angenommen',
    },
  };
  return G;
})();
if (typeof window !== 'undefined') window.PFGERAET = PFGERAET;
