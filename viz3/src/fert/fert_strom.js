// ===================== natur-werkstrom: where the power for the workshop comes from (FSTROM, pure) =====================
// Falko, 24.12.2026, 16:29: the machines run on a petrol generator, one after the other, „weil sonst zu viel Strom gezogen würde“ – and „mit welcher Powerstation die
// Maschinen jeweils einzeln laufen könnten … und wie viel Solarkraft brauchen wir dafür“.
//   FSTROM.LITER             € for a litre of petrol (E10)
//   FSTROM.benzin(std, kwh)  litres the generator burns when it runs std hours and gives kwh kilowatt-hours
//   FSTROM.MASCH             what every machine draws: { name, w: its plate, kurz: for minutes under load, last: the share it draws on an average while it works,
//                            motor: how it starts (VSELEK.ANLAUF), mit: what runs along with it, ann: what of it is assumed }
//   FSTROM.brett(R)          R = FABLAUF.rechne(E) → { kwh, std, liter, eur, masch: [{ id, name, min, kwh, kw }] } for one board
//   FSTROM.QUELLEN           the generator, three power stations, a fixed system (the products and their prices: vs/vs_produkte_strom.js)        .quelle(id)
//   FSTROM.start(id, Q)      does the machine start there: { lv: 0 yes | 1 with a soft starter | 2 no, dauer W, w: W when it starts, weich: … with the soft starter }
//   FSTROM.kleinste(id)      the smallest source it runs on: { Q, lv }        .laeuft(id, Q)  hours with a full battery
//   FSTROM.rechne(R, { q, n, ernte })   n modules at the source q (ernte: kWh of every month where they really stand, else facing south): { b: brett(R), masch, kwh and rest (petrol) per board, spart €, ladung: boards of one full battery,
//                            monate: [{ m, name, tag: kWh of sun a day, voll: days until it is full, wochenende: boards }], kosten, eur, ab: boards until it is paid, notlade }
//   FSTROM.vorschlag(R)      the smallest that drives all these ways need and makes a whole block at every weekend from April to September: rechne(…) or null
import { VSPSTROM } from '../vs/vs_produkte_strom.js';
import { VSWETTER } from '../vs/vs_wetter.js';
export const FSTROM = (() => {
  // Super E10 on the average of the country, 23.12.2026 (1.822): https://www.adac.de/news/aktueller-spritpreis/ – what filling a can really costs, the pump shows
  const LITER = 1.82;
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
      w: 2200, // S1 on its plate; what it takes from the socket under full load, a quarter more, is assumed
      kurz: 2700,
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
      w: 1800,
      kurz: 2200,
      last: 0.5,
      motor: 'induktion',
      mit: 'absaugung',
      ann: ['w', 'last'],
    },
    kantenfraese: { name: 'Kantenfräse', w: 550, last: 0.7, motor: 'universal', ann: ['last'] },
    // V50, at the routing place: a large router for cutters of 50 mm starts softly; it draws far less than its plate says while it takes a millimetre and a half (assumed)
    oberfraese: {
      name: 'Große Oberfräse',
      w: 2200,
      last: 0.45,
      motor: 'elektronik',
      mit: 'sauger',
      ann: ['w', 'last'],
    },
    kleinefraese: { name: 'Kleine Oberfräse', w: 1200, last: 0.5, motor: 'elektronik', mit: 'sauger', ann: ['w', 'last'] }, // prettier-ignore
    exzenter: { name: 'Exzenterschleifer', w: 350, last: 0.8, motor: 'elektronik', mit: 'sauger', ann: ['last'] },
    laser: { name: 'Laser', w: 150, last: 1, motor: 'elektronik', ann: ['w'] },
    // the router with all that runs along: its own motor 1400 W, vacuum 1200, compressor 700 now and then, control 100 (fert/fert_typen.js); 1.9 kW on an average
    // (its motor starts softly; the hardest moment is when the little compressor starts while the rest runs)
    fraese: {
      name: 'Portalfräse',
      w: 3400,
      last: 0.56,
      motor: 'sanft',
      start: 2700 + 700 * 5,
      hart: 2700,
      ann: ['w', 'last'],
    },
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
    'planen-o.bruecke': 'oberfraese',
    'planen-u.bruecke': 'oberfraese',
    'rille.platz': 'kleinefraese',
    'schweizer.platz': 'kleinefraese',
    'rille.*': 'kantenfraese',
    'kante.kantenfraese': 'kantenfraese',
    'kante.platz': 'kantenfraese',
    'kante.tisch': 'kantenfraese',
    'schweizer.blatt': 'kreissaege',
    'schweizer.serie': 'kreissaege',
    'schleifen.trommel': 'trommel',
    'schleifen.fein': 'trommel',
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
  // V52: what stands on its plate, with what runs along with it (Falko, 27.12.2026: „es ist auch unklar wieivel strom aus welcher quelle … für die jeweiligen maschinene nötig sind“)
  const kw = id => (MASCH[id].w + (MASCH[id].mit ? MASCH[MASCH[id].mit].w : 0)) / 1000;
  function brett(R) {
    const preis = R.preis == null ? LITER : R.preis; // (€ for a litre: one's own, from the sheet)
    const L = new Map();
    let kwh = 0,
      min = 0;
    const dazu = (id, a) => {
      const q = L.get(id) || { id, name: MASCH[id].name, min: 0, kwh: 0, kw: kw(id) },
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
      liter = benzin(std, kwh) * (R.durst || 1); // (durst: what they have filled in against what is reckoned, fert/fert_messen.js)
    return { kwh, std, liter, eur: liter * preis, masch: [...L.values()].sort((a, b) => b.kwh - a.kwh) };
  }

  // ---------------------------------------------------------------- where it comes from ----------------------------------------------------------------
  const { STATION, MODUL, WR, AKKU, REGLER } = VSPSTROM,
    { min, max, ceil } = Math;
  const BLATT = MODUL.m440,
    KWP = BLATT.p / 1000;
  // A power station gives out 95 % of what it holds (measured at 500 and 2000 W: 95.5 and 97.6 %), and from a socket into it and out again 83 % are left
  // (https://www.computerbase.de/artikel/smart-home/ecoflow-delta-pro-3-test.89661/, read 24.12.2026). lade: W it takes from a socket
  const station = (id, kurz, lade, module) => {
    const S = STATION[id];
    return { id, art: 'station', name: `Powerstation ${kurz}`, kurz, produkt: S.name, wh: S.wh, nutz: 0.95, ac: S.ac, spitze: S.spitze, idle: S.idle, kg: S.kg, lade, module, S }; // prettier-ignore
  };
  const HIN_HER = 0.83;
  const QUELLEN = [
    { id: 'benzin', art: 'benzin', name: 'Stromerzeuger', kurz: 'Generator', ac: 5800, spitze: Infinity, module: [] },
    station('s1', '1 kWh', 1200, [1]),
    station('s2', '2 kWh', 1800, [1, 2]),
    station('s3', '4 kWh', 2900, [2, 4]),
    {
      id: 'fest',
      art: 'fest',
      name: 'Feste Anlage 10 kWh',
      kurz: '10 kWh fest',
      produkt: `${WR.w48g.name}, zwei Akkus ${AKKU.a48.name}`,
      wh: 2 * AKKU.a48.wh,
      nutz: AKKU.a48.nutz * WR.w48g.wg,
      ac: WR.w48g.ac,
      spitze: WR.w48g.spitze,
      idle: WR.w48g.idle,
      lade: 3300, // 70 A into the batteries
      module: [4, 6],
    },
  ];
  const quelle = id => QUELLEN.find(q => q.id === id) || QUELLEN[0];
  // A motor without electronics takes about five times its power for a blink (a maker of a compressor of 1320 W states 6800), a universal motor two and a half times. A soft
  // starter takes a good half of that away: https://generatorchecker.com/guides/power-station-for-power-tools/ (read 24.12.2026). 243 € is one that says it can do motors with a
  // capacitor up to 3500 W: https://www.shop-traub.de/gefistart-einschaltstrombegrenzer.html (read 24.12.2026). One is enough, they run one after the other
  const ANLAUF = { induktion: 5, universal: 2.5, sanft: 1.3, elektronik: 1.2 },
    WEICH = 0.45,
    SANFT = 243;
  function start(id, Q) {
    const g = MASCH[id],
      n = g.mit ? MASCH[g.mit] : null,
      nw = n ? n.w : 0,
      an = (G, weich) => {
        const v = G.start || G.w * (ANLAUF[G.motor] || 1);
        return !weich ? v : G.motor === 'induktion' ? v * WEICH : G.motor === 'universal' ? G.w * ANLAUF.sanft : v;
      },
      // the machine starts while the extraction runs, or the other way round
      moment = weich => max(an(g, weich) + nw, n ? an(n, weich) + g.w : 0),
      dauer = (g.kurz || g.w) + nw,
      w = moment(false),
      weich = moment(true);
    return { lv: Q.art === 'benzin' ? 0 : dauer > Q.ac ? 2 : w <= Q.spitze ? 0 : weich <= Q.spitze ? 1 : 2, dauer, w, weich }; // prettier-ignore
  }
  const kleinste = id => {
    for (const Q of QUELLEN) {
      if (Q.art === 'benzin') continue;
      const { lv } = start(id, Q);
      if (lv < 2) return { Q, lv };
    }
    return null;
  };
  const voll = Q => (Q.wh * Q.nutz) / 1000;
  const laeuft = (id, Q) => (voll(Q) * 1000) / (zieht(id) + Q.idle);
  // kWh a day from one kW of modules, facing south at 35 degrees, a tenth of the beam in the shade (assumed; where they really stand the garden tells: vs/vs_strom_sonne.js)
  const JE_TAG = VSWETTER.ertrag(35, 180, { schatten: 0.1 }).monat.map((v, m) => v / VSWETTER.M[m].tage),
    REIN = 0.95; // into the battery
  const ZEITEN = [5, 9, 11],
    tag = (n, m) => n * KWP * JE_TAG[m] * REIN,
    // boards: five days in the sun, then Saturday and Sunday at work (t: kWh of sun a day)
    wochenende = (Q, n, je, m, t = tag(n, m)) => (min(voll(Q), 5 * t) + 2 * t) / je;
  function kosten(Q, n) {
    const L = [];
    if (Q.art === 'station') L.push([Q.produkt, Q.S.preis]);
    if (Q.art === 'fest')
      L.push(
        [WR.w48g.name, WR.w48g.preis],
        [`Zwei Akkus ${AKKU.a48.name}`, 2 * AKKU.a48.preis],
        [`${n > 4 ? 'Zwei Laderegler' : 'Laderegler'} ${REGLER.r150.name}`, (n > 4 ? 2 : 1) * REGLER.r150.preis],
        ['Verteiler, Sicherungen, Kabel, Erdung', 480],
        ['Prüfung und Anschluss durch den Elektriker', 380]
      );
    L.push([`${n === 1 ? 'Ein Solarmodul' : `${n} Solarmodule`} mit ${BLATT.p} Watt`, n * BLATT.preis]);
    L.push(['Holzgestelle, Kabel, Stecker', n * 35 + ceil(n / 3) * 55]);
    if (Q.id !== 's1') L.push(['Sanftanlauf für die großen Motoren', SANFT]);
    return L;
  }
  function rechne(R, { q = 'benzin', n, ernte = null } = {}) {
    const Q = quelle(q),
      N = Q.module.includes(n) ? n : Q.module[Q.module.length - 1] || 0,
      b = brett(R),
      preis = R.preis == null ? LITER : R.preis,
      // every machine that is used, and the router, which is to come
      ids = b.masch.map(m => m.id);
    if (!ids.includes('fraese')) ids.push('fraese');
    const masch = ids.map(id => {
      const m = b.masch.find(v => v.id === id) || { id, name: MASCH[id].name, min: 0, kwh: 0, kw: kw(id) };
      return Object.assign({}, m, start(id, Q), { std: Q.wh ? laeuft(id, Q) : 0, ab: kleinste(id) });
    });
    const aus = { Q, n: N, b, masch, rest: { kwh: b.kwh, std: b.std, liter: b.liter, eur: b.eur } };
    if (Q.art === 'benzin') return aus;
    // what it drives; what is too much for it stays with the generator
    let kwh = 0,
      m1 = 0;
    for (const m of masch)
      if (m.lv < 2) {
        kwh += m.kwh;
        m1 += m.min;
      }
    const ganz = masch.every(m => m.lv < 2 || !m.min),
      std = (m1 / 60) * PAUSE,
      rs = ganz ? 0 : max(0, b.std - std),
      rk = ganz ? 0 : max(0, b.kwh - kwh),
      durst = R.durst || 1,
      rl = benzin(rs, rk) * durst,
      je = (ganz ? b.kwh : kwh) + (Q.idle * (ganz ? b.std : std)) / 1000,
      spart = b.eur - rl * preis,
      L = kosten(Q, N),
      eur = L.reduce((t, e) => t + e[1], 0);
    return Object.assign(aus, {
      ganz,
      rest: { kwh: rk, std: rs, liter: rl, eur: rl * preis },
      je,
      spart,
      ladung: voll(Q) / je,
      monate: ZEITEN.map(m => {
        const t = ernte ? (ernte[m] / VSWETTER.M[m].tage) * REIN : tag(N, m);
        return { m, name: VSWETTER.NAME[m], tag: t, voll: voll(Q) / t, wochenende: wochenende(Q, N, je, m, t) };
      }),
      kosten: L,
      eur,
      ab: spart > 0.05 ? eur / spart : null,
      // no sun: the generator fills the battery at full load and is switched off again
      notlade: { std: Q.wh / HIN_HER / Q.lade, liter: (je / HIN_HER) * (LEER / (Q.lade / 1000) + JE_KWH) * durst },
    });
  }
  // the darkest of these months is September
  function vorschlag(R) {
    for (const Q of QUELLEN)
      for (const n of Q.module) {
        const r = rechne(R, { q: Q.id, n });
        if (r.ganz && wochenende(Q, n, r.je, 8) >= 0.95 * R.block.n) return r;
      }
    return null;
  }
  return { LITER, LEER, JE_KWH, TANK, PAUSE, benzin, MASCH, WEG, welche, zieht, brett, QUELLEN, quelle, ANLAUF, SANFT, KWP, JE_TAG, start, kleinste, laeuft, voll, kosten, rechne, wochenende, vorschlag }; // prettier-ignore
})();
if (typeof window !== 'undefined') window.FSTROM = FSTROM;
