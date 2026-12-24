// ===================== natur-werkstrom: where the power for the workshop comes from (FSTROM, pure, imports nothing) =====================
// Falko, 24.12.2026, 16:29: the machines run on a petrol generator, one after the other, „weil sonst zu viel Strom gezogen würde“ – and „mit welcher Powerstation die
// Maschinen jeweils einzeln laufen könnten … und wie viel Solarkraft brauchen wir dafür“.
//   FSTROM.LITER             € for a litre of petrol (E10)
//   FSTROM.benzin(std, kwh)  litres the generator burns when it runs std hours and gives kwh kilowatt-hours
//   FSTROM.MASCH             what every machine draws: { name, w: its plate, kurz: for minutes under load, last: the share it draws on an average while it works,
//                            motor: how it starts (VSELEK.ANLAUF), mit: what runs along with it, ann: what of it is assumed }
//   FSTROM.brett(R)          R = FABLAUF.rechne(E) → { kwh, std, liter, eur, masch: [{ id, name, min, kwh }] } for one board
export const FSTROM = (() => {
  // Super E10 on the average of the country, 2.12.2026: https://www.adac.de/news/aktueller-spritpreis/ – what filling a can really costs, the pump shows
  const LITER = 1.84;
  // An engine of 390 cm³ with 25 litres runs 10 hours at half its load and 6.5 at full load of 5 kW (data sheet of such a generator:
  // https://media.contorion.de/content/pdf/kaercher/de/1.042-208.0_PI_de_DE.pdf, read 24.12.2026): a straight line through both, 1.2 litres an hour only to turn at 3000
  // a minute and half a litre for every kilowatt-hour on top. Ours has 420 cm³ and the same tank; that it drinks as much is assumed
  const LEER = 1.2,
    JE_KWH = 0.5,
    TANK = 25;
  const benzin = (std, kwh) => std * LEER + kwh * JE_KWH;
  // between two boards it goes on running: so much longer than the machines themselves (assumed)
  const PAUSE = 1.3;
  const MASCH = {
    saege: {
      name: 'Blockbandsäge',
      w: 2200,
      last: 0.7,
      motor: 'induktion',
      stecker: 'blauer CEE-Stecker, 16 A',
      ann: ['last'],
    },
    trommel: {
      name: 'Trommelschleifer',
      w: 1600, // 1500 for the drums, 100 for the feed (assumed)
      kurz: 2200,
      last: 0.75,
      motor: 'induktion',
      mit: 'absaugung',
      ann: ['last', 'Vorschub'],
    },
    kreissaege: {
      name: 'Tischkreissäge',
      w: 2200,
      last: 0.5,
      motor: 'induktion',
      mit: 'absaugung',
      ann: ['w', 'last'],
    },
    kantenfraese: { name: 'Kantenfräse', w: 550, last: 0.7, motor: 'universal', ann: ['last'] },
    exzenter: { name: 'Exzenterschleifer', w: 350, last: 0.8, motor: 'elektronik', mit: 'sauger', ann: ['last'] },
    laser: { name: 'Laser', w: 150, last: 1, motor: 'elektronik', ann: ['w'] },
    // the router with all that runs along: its own motor 1400 W, vacuum 1200, compressor 700 now and then, control 100 (fert/fert_typen.js); 1.9 kW on an average
    fraese: { name: 'Portalfräse', w: 3400, last: 0.56, motor: 'sanft', ann: ['w', 'last'] },
    // what runs along
    sauger: { name: 'Werkstattsauger', w: 1200, last: 0.7, motor: 'universal', neben: true, ann: ['w', 'last'] },
    absaugung: { name: 'Späneabsaugung', w: 550, last: 0.9, motor: 'induktion', neben: true, ann: ['w', 'last'] },
  };
  // which machine does a step, by the ways of fert/fert_wege.js
  const WEG = {
    'platten.lang': 'kreissaege',
    'saegen.*': 'saege',
    'format.schiene': 'kreissaege',
    'format.schlitten': 'kreissaege',
    'format.format': 'kreissaege',
    'planen-o.trommel': 'trommel',
    'planen-o.serie': 'trommel',
    'planen-o.grob': 'trommel',
    'planen-u.trommel': 'trommel',
    'planen-u.serie': 'trommel',
    'planen-u.grob': 'trommel',
    'rille.*': 'kantenfraese',
    'kante.kantenfraese': 'kantenfraese',
    'kante.tisch': 'kantenfraese',
    'schweizer.blatt': 'kreissaege',
    'schweizer.serie': 'kreissaege',
    'schleifen.trommel': 'trommel',
    'schleifen.*': 'exzenter',
    'fein.trommel': 'trommel',
    'fein.*': 'exzenter',
    'gravur.*': 'laser',
  };
  const welche = (id, k) => WEG[`${id}.${k}`] || WEG[`${id}.*`] || null;
  // W on an average while it works, with what runs along
  const zieht = id => {
    const g = MASCH[id];
    return g.w * g.last + (g.mit ? MASCH[g.mit].w * MASCH[g.mit].last : 0);
  };
  function brett(R) {
    const L = new Map();
    let kwh = 0,
      min = 0;
    const dazu = (id, a) => {
      const q = L.get(id) || { id, name: MASCH[id].name, min: 0, kwh: 0 },
        e = ((a / 60) * zieht(id)) / 1000;
      q.min += a;
      q.kwh += e;
      kwh += e;
      min += a;
      L.set(id, q);
    };
    for (const z of R.schritte) {
      if (!z.da || !z.a || z.W.cnc || z.id === 'wenden') continue;
      const id = welche(z.id, z.weg);
      if (id) dazu(id, z.a);
      else if (z.W.kw) {
        // (machines of the future have no plate here yet: as fert/fert_wege.js has them)
        kwh += (z.a / 60) * z.W.kw;
        min += z.a;
      }
    }
    if (R.cnc) dazu('fraese', R.cnc.min);
    const std = (min / 60) * PAUSE,
      liter = benzin(std, kwh);
    return { kwh, std, liter, eur: liter * LITER, masch: [...L.values()].sort((a, b) => b.kwh - a.kwh) };
  }
  return { LITER, LEER, JE_KWH, TANK, PAUSE, benzin, MASCH, WEG, welche, zieht, brett };
})();
if (typeof window !== 'undefined') window.FSTROM = FSTROM;
