// ===================== natur-strom 16: what power in the garden may cost, and what one gets for it (VSSBUDGET, pure) =====================
// Falko, 23.12.2026: budget limits, cheap ways, realistic scenarios. The same four levels as for the buildings and the water (vs/vs_wasser_budget.js), the
// same rule: a ladder without gaps – first what is cheap and what everybody may build, then the fixed system, then what never needs a thought. How far a
// stand reaches is not said by feeling: it runs hour by hour through the same year as everything else (VSKERN.jahr), what stands today counted in.
//   VSSBUDGET.leiter(nutz, N)         the rungs that make sense here (who has a power station today is not sold a first one)
//   VSSBUDGET.stand(i, nutz, N)       with the rungs 0 … i: { i, g, dinge, extras, eur, neu, von, bis, std, firma, zehn, wp, kwh, ac }
//   VSSBUDGET.fuer(eur, nutz, N)      as far as the money reaches: a stand, with naechste { plus, was, nutzen, eur } or null
//   VSSBUDGET.stufen(nutz, N)         the four levels
//   VSSBUDGET.bilanz(S, nutz, N)      { monat: [12 × 0 … 1], juli, dez, kwh a year used }
//   VSSBUDGET.wenn(S, nutz, N)        what if: [{ id, name, lv: 0 good | 1 short | 2 missing, text, teil, tief, ende }]
//   VSSBUDGET.plan(S, N)              what is missing, for GGVS.setze: { dinge, linien, weg }
//   VSSBUDGET.NETZ                    the honest comparison: a connection to the public grid, the operator's price list
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBWERK } from '../gbau/gb_werk.js';
import { VSNUTZ } from './vs_nutzung.js';
import { VSWETTER } from './vs_wetter.js';
import { VSELEK } from './vs_strom_rein.js';
import { VSKERN } from './vs_kern.js';
export const VSSBUDGET = (() => {
  const de = VSELEK.de,
    STUFEN = [
      { id: 'einfach', name: 'Einfach', text: 'mehr Sonne für die Station, die da ist' },
      { id: 'solide', name: 'Solide', text: 'zwei Stationen und Licht am Weg, alles selbst gebaut' },
      { id: 'hochwertig', name: 'Hochwertig', text: 'feste Anlage im Schrank, 230 Volt in Haus und Werkstatt' },
      { id: 'besonders', name: 'Besonders', text: 'auch im Winter nichts mehr zu bedenken' },
    ],
    // the grid operator's price list, from 1.1.2026, with tax; whether it is the operator of this very street and grants it here: to be asked
    NETZ = {
      bis30: 3463,
      bis50: 6414,
      url: 'https://www.thueringer-energienetze.com/content/documents/anschluss/ten_preisblatt_nav.pdf',
      stand: '01.01.2026',
      // what households pay on average, 3500 kWh a year, with tax (page 10, data of 10/2026)
      ct: {
        wert: 37.3,
        stand: '10/2026',
        url: 'https://www.bdew.de/media/documents/BDEW_Strompreisanalyse_102026_1.pdf',
      },
    },
    METER = 8, // a metre of line in the ground, an hour of a craftsman, the range of prices: as for the water
    STUNDE = 70,
    SPANNE = [0.9, 1.25];
  const heute = N => (N && N.heute) || {};
  // g: level · ab: the least use (VSNUTZ.RANG) · fach: a later rung in the same slot takes the place of an earlier one · haelt: years · zu: the buildings a
  // cable of the fixed system joins (without one somebody carries the small station there)
  const LEITER = [
    {
      id: 'erste',
      g: 0,
      ab: 0,
      fach: 'akku',
      brauch: N => (heute(N).akku || 0) < 0.9,
      dinge: () => [['vs-station', { produkt: 's1' }, 'haus']],
      haelt: 10,
      was: 'Powerstation, 1 Kilowattstunde',
      nutzen: 'Zu Hause geladen und mitgebracht. Licht, Handy und Kühlbox für einen Tag.',
    },
    {
      id: 'feld',
      g: 0,
      ab: 0,
      fach: 'feld',
      dinge: () => [['vs-modul', { anz: '2', traeger: 'holz', winkel: 'winter', produkt: 'm440' }, 'sonne']],
      extras: () => [['Kabel zur Station, 12 m', 12 * METER, 5]],
      haelt: 20,
      was: 'Zwei Module auf Holzgestell',
      nutzen: 'Selbst gebaut und steil zur Wintersonne gestellt.',
    },
    {
      id: 'zweite',
      g: 1,
      ab: 0,
      fach: 'akku',
      dinge: () => [['vs-station', { produkt: 's1' }, 'haus']],
      haelt: 10,
      was: 'Noch eine Powerstation',
      nutzen: 'Ein trüber Tag mehr. Eine bleibt im Haus, eine geht mit in die Werkstatt.',
    },
    {
      id: 'weglicht',
      g: 1,
      ab: 0,
      fach: 'licht',
      dinge: () => [1, 2, 3, 4].map(() => ['vs-licht', { leuchte: 'poller' }, 'garten']),
      extras: () => [['Kabel 12 Volt am Weg, 25 m', 60, 3]],
      haelt: 12,
      was: 'Vier Leuchten am Weg',
      nutzen: 'Abends sicher vom Tor zur Tür. 12 Volt darf jeder selbst anschließen.',
    },
    {
      id: 'zentrale',
      g: 2,
      ab: 0,
      fach: 'akku',
      dinge: () => [['vs-zentrale', { sys: '48', regler: '2', schrank: true }, 'haus']],
      haelt: 15,
      was: 'Stromzentrale, 4,8 Kilowattstunden',
      nutzen: 'Fest im Schrank am Haus. Kühlschrank, Pumpe und Säge laufen wie zu Hause.',
    },
    {
      id: 'dach',
      g: 2,
      ab: 0,
      fach: 'dach',
      dinge: () => [
        ['vs-modul', { anz: '4', winkel: 'jahr', produkt: 'm440', ort: 'dach', neig: 5, hoch: 3 }, 'sonne'],
      ],
      extras: () => [['Kabel vom Dach, 20 m', 20 * METER, 5]],
      haelt: 25,
      was: 'Vier Module aufs Dach',
      nutzen: 'Das Carportdach macht Strom, und die Wiese bleibt frei.',
    },
    {
      id: 'haeuser',
      g: 2,
      ab: 0,
      fach: 'haeuser',
      zu: ['b:holzhaus', 'b:washhouse'],
      extras: () => [['Kabel zu Holzhaus und Waschhaus, 26 m', 26 * METER, 8]],
      haelt: 40,
      was: 'Kabel zu allen Häusern',
      nutzen: 'Ein Akku für alle. Sonst ist er hier voll, und dort ist es dunkel.',
    },
    {
      id: 'werkstatt',
      g: 2,
      ab: 0,
      fach: 'werkstatt',
      zu: ['b:werkstatt'],
      extras: () => [
        ['Kabel in die Werkstatt, 45 m', 45 * METER, 12],
        ['Verteiler und Dosen in der Werkstatt', 180, 0],
      ],
      haelt: 40,
      was: '230 Volt in der Werkstatt',
      nutzen: 'Tischsäge und Hobel, ohne eine Station zu tragen.',
    },
    {
      id: 'gross',
      g: 3,
      ab: 0,
      fach: 'akku',
      dinge: () => [['vs-zentrale', { sys: '48x2', regler: '2', schrank: true }, 'haus']],
      haelt: 15,
      was: 'Doppelter Akku, 9,6 Kilowattstunden',
      nutzen: 'Auch zwei trübe Tage im Winter gehen vorbei, ohne dass es jemand merkt.',
    },
    {
      id: 'mehr',
      g: 3,
      ab: 0,
      fach: 'mehr',
      // (two rows of two at one controller: more of them it could not take)
      dinge: () => [['vs-modul', { anz: '2', traeger: 'holz', winkel: 'winter', produkt: 'm440' }, 'sonne']],
      extras: () => [['Kabel zur Zentrale, 15 m', 15 * METER, 6]],
      haelt: 20,
      was: 'Zwei Module mehr für den Dezember',
      nutzen: 'Im Winter hilft nur mehr Fläche. Steil gestellt rutscht der Schnee ab.',
    },
    {
      id: 'dose',
      g: 3,
      ab: 0,
      fach: 'dose',
      dinge: () => [['vs-dose', {}, 'garten']],
      extras: () => [['Kabel zur Säule, 15 m', 15 * METER, 6]],
      haelt: 30,
      was: 'Steckdose im Garten',
      nutzen: 'Für Heckenschere, Musik und die Lichterkette zum Fest.',
    },
    {
      id: 'maeher',
      g: 3,
      ab: 1,
      fach: 'maeher',
      dinge: () => [['vs-maeher', { produkt: 'draht' }, 'rasen']],
      haelt: 10,
      was: 'Mähroboter',
      nutzen: 'Kurzer Rasen von April bis Oktober, tagsüber und leise.',
    },
  ];
  const rang = nu => VSNUTZ.RANG[nu.wie];
  const leiter = (nutz, N = null) => LEITER.filter(s => s.ab <= rang(VSNUTZ.ok(nutz)) && (!s.brauch || s.brauch(N)));
  // ---------------------------------------------------------------- one device: price, own hours, what it can ----------------------------------------------------------------
  const MERK = new Map(),
    FACHMANN = /^(Verteiler und Steckdosen|Verdrahten, erden)/; // (these steps are in the electrician's price)
  function ding(typ, o) {
    const k = typ + JSON.stringify(o);
    if (MERK.has(k)) return MERK.get(k);
    const B = GBBAU.build(typ, o),
      W = B && GBWERK.planVon(B),
      T = GBKAT.typ(typ),
      r = {
        eur: B ? GBLISTE.summe(B).alles : 0,
        std: W
          ? W.schritte.filter(q => !FACHMANN.test(q.titel)).reduce((s, q) => s + (q.minuten * q.leute) / 60, 0)
          : 0,
        name: T.name,
        art: T.vs.art,
        w: (typeof T.vs.w === 'function' ? T.vs.w(B.o) : T.vs.w) || {},
      };
    MERK.set(k, r);
    return r;
  }
  const kern = it => {
    const T = GBKAT.typ(it.typ),
      r = {};
    for (const k of ['produkt', 'schrank', 'ort', ...(T.wahl || []).map(w => w.k)])
      if (it.o && it.o[k] != null) r[k] = it.o[k];
    return r;
  };
  const rund = v => Math.round(v / 10) * 10,
    verkabelt = (N, id) => N.kanten.some(e => e.netz === 'ac230' && [e.von[0], e.nach[0]].includes(id));
  function stand(i, nutz, N = null) {
    const nu = VSNUTZ.ok(nutz),
      L = leiter(nu, N).slice(0, i + 1),
      FACH = new Map();
    for (const s of L) FACH.set(s.fach, s);
    const dinge = [],
      extras = [],
      // what stands in the draft is used up once, the smallest that does it first
      da = (N ? N.items : [])
        .filter(it => /^vs-(modul|station|zentrale|licht|dose|maeher)$/.test(it.typ))
        .map(it => ({ it, w: ding(it.typ, kern(it)).w }))
        .sort((a, b) => (a.w.wp || a.w.kwh || 0) - (b.w.wp || b.w.kwh || 0)),
      steht = (typ, w) => {
        const j = da.findIndex(
          q => q.it.typ === typ && ['wp', 'kwh', 'pv'].every(k => (q.w[k] || 0) >= (w[k] || 0) * 0.95)
        );
        return j < 0 ? null : da.splice(j, 1)[0].it;
      };
    let ersatz = 0;
    for (const s of FACH.values()) {
      let eur = 0,
        neu = false;
      for (const [typ, o, wo] of s.dinge ? s.dinge(nu) : []) {
        const q = ding(typ, o),
          d = steht(typ, q.w),
          // (a switchboard that stands there grows: only the difference is paid)
          klein = !d && typ === 'vs-zentrale' ? da.find(e => e.it.typ === typ) : null;
        dinge.push({
          ab: klein ? ding(typ, kern(klein.it)).eur : 0,
          typ,
          o,
          wo,
          art: q.art,
          name: s.was,
          eur: q.eur,
          std: q.std,
          da: d ? d.id : 0,
          w: q.w,
          von: s.id,
        });
        eur += q.eur;
        if (!d) neu = true;
      }
      // (a cable that lies there already)
      const liegt = !!s.zu && !!N && s.zu.every(id => !N.knoten.has(id) || verkabelt(N, id));
      for (const [name, e, std = 0] of s.extras ? s.extras(nu) : [])
        extras.push({ name, eur: e, std, da: s.dinge ? !neu : liegt, von: s.id });
      if (s.haelt) ersatz += eur * Math.max(0, 10 / s.haelt - 1);
    }
    const alles = [...dinge, ...extras],
      sum = (L_, k) => L_.reduce((t, q) => t + q[k], 0),
      eur = rund(sum(alles, 'eur')),
      off = alles.filter(q => !q.da),
      neu = rund(off.reduce((t, q) => t + Math.max(0, q.eur - (q.ab || 0)), 0)),
      std = Math.round(sum(off, 'std')),
      f = v => Math.round(v / 50) * 50,
      h = heute(N),
      akkus = dinge.filter(d => d.w.kwh),
      hat = id => [...FACH.values()].some(s => s.id === id);
    return {
      i,
      g: L.length ? L[L.length - 1].g : 0,
      dinge,
      extras,
      eur,
      neu,
      von: neu > 400 ? f(neu * SPANNE[0]) : rund(neu * SPANNE[0]),
      bis: neu > 400 ? f(neu * SPANNE[1]) : rund(neu * SPANNE[1]),
      std,
      firma: f(neu + std * STUNDE),
      jahr: hat('zentrale') || hat('gross') ? 30 : 0, // (a check by the electrician every four years, 120 €, assumed)
      zehn: f(eur + ersatz + (hat('zentrale') || hat('gross') ? 300 : 0)),
      wp:
        (h.module || 0) * (h.wp || 0) +
        sum(
          dinge.filter(d => d.w.wp).map(d => d.w),
          'wp'
        ),
      kwh:
        (h.akku || 0) +
        sum(
          akkus.map(d => d.w),
          'kwh'
        ),
      ac: Math.max(h.akku ? 1800 : 0, ...akkus.map(d => d.w.ac || 0)),
      spitze: Math.max(h.akku ? 2700 : 0, ...akkus.map(d => d.w.spitze || 0)),
      faecher: new Set(FACH.keys()),
      zu: [...FACH.values()].flatMap(s => s.zu || []),
      hat,
    };
  }
  function fuer(eur, nutz, N = null) {
    const L = leiter(nutz, N);
    let i = -1;
    while (i + 1 < L.length && stand(i + 1, nutz, N).eur <= eur) i++;
    const S = stand(i, nutz, N),
      n = L[i + 1];
    if (n) {
      const T = stand(i + 1, nutz, N);
      S.naechste = { id: n.id, was: n.was, nutzen: n.nutzen, eur: T.eur, plus: T.eur - S.eur, fehlt: T.eur - eur };
    } else S.naechste = null;
    S.rest = Math.max(0, eur - S.eur);
    return S;
  }
  function stufen(nutz, N = null) {
    const L = leiter(nutz, N);
    return STUFEN.map((s, g) => {
      let i = -1;
      L.forEach((q, k) => q.g <= g && (i = k));
      return Object.assign(stand(i, nutz, N), s);
    });
  }
  // ---------------------------------------------------------------- how far it reaches ----------------------------------------------------------------
  // the garden as it is, with what is missing thought into it: it joins the largest store (vs/vs_kern.js inseln, gedacht)
  function probe(S, N) {
    const heim = N.wohnen ? N.wohnen.id : null,
      // (a larger store takes the place of the one that stands there)
      weg = S.dinge.some(d => d.typ === 'vs-zentrale' && !d.da)
        ? N.items.filter(it => it.typ === 'vs-zentrale').map(it => it.id)
        : [],
      dazu = S.dinge.filter(d => !d.da).map(d => ({ typ: d.typ, o: d.o, im: d.w.kwh ? heim : null })),
      wer = typ => {
        const j = dazu.findIndex(d => d.typ === typ),
          a = S.dinge.find(d => d.typ === typ && d.da);
        return j >= 0 ? 'd:' + j : a ? a.da : null;
      },
      fest = wer('vs-zentrale'),
      klein = wer('vs-station'),
      // cables only thought of: from the fixed store to every building it serves; two small stations are one, somebody carries the full one
      L = (fest ? S.zu.filter(id => N.knoten.has(id) && !verkabelt(N, id)).map(id => [fest, id]) : []).concat(
        klein && !fest && N.knoten.has('h:station') ? [[klein, 'h:station']] : []
      );
    const M = VSKERN.netz(
      N.items.filter(it => !weg.includes(it.id)),
      N.site,
      { heute: N.heute, ohnePavillon: !N.knoten.has('b:pavillon'), dazu }
    );
    L.forEach(([a, b], i) =>
      M.kanten.push({
        id: -1 - i,
        netz: 'ac230',
        art: 'kabel',
        von: [a, 'ac'],
        nach: [b, 'ac230'],
        q: 2.5,
        weg: 'erde',
        tief: 0.6,
        laenge: 20,
      })
    );
    return M;
  }
  const unterschrift = (S, nu, N) =>
    [
      nu.wie,
      nu.leute,
      JSON.stringify(heute(N)),
      N ? N.items.map(it => it.typ + JSON.stringify(it.o || {}).length).join() : '',
      S.dinge.map(d => d.typ + d.da + JSON.stringify(d.o)).join(),
      S.zu.join(),
    ].join('|');
  const BIL = new Map(),
    WENN = new Map();
  function bilanz(S, nutz, N) {
    const nu = VSNUTZ.ok(nutz),
      key = unterschrift(S, nu, N);
    if (!BIL.has(key)) {
      if (BIL.size > 40) BIL.clear();
      const J = VSKERN.jahr(probe(S, N), nu),
        monat = J.monat.map(m => m.strom.deckung);
      BIL.set(key, {
        monat,
        juli: monat[6],
        dez: Math.min(monat[10], monat[11], monat[0]),
        kwh: J.monat.reduce((s, m) => s + m.strom.gedeckt, 0),
      });
    }
    return BIL.get(key);
  }
  // ---------------------------------------------------------------- what if … ----------------------------------------------------------------
  const SAEGE = { name: 'Tischkreissäge', w: 1800, motor: 'induktion' };
  const FAELLE = [
    { id: 'juli', name: 'Ein normaler Juli', m: 6, tage: 20, art: d => VSWETTER.folge(6)[d % 30] },
    { id: 'dezember', name: 'Zwei trübe Wochen im Dezember, jeden Tag da', m: 11, tage: 14, art: () => 'trueb' },
    { id: 'gaeste', name: 'Vier Gäste übers Wochenende', m: 6, tage: 3, art: d => ['sonne', 'misch', 'misch'][d], dazu: 4, wh: 600, von: 17, bis: 24 },
    { id: 'saege', name: 'Ein Samstag in der Werkstatt', m: 9, tage: 1, art: () => 'misch', wh: 3000, von: 9, bis: 17 },
    { id: 'schnee', name: 'Eine Woche Schnee', m: 0, tage: 7, art: d => (d % 3 ? 'misch' : 'trueb'), schnee: true },
    { id: 'akku', name: 'Der Akku fällt aus', m: 6, tage: 7, art: d => VSWETTER.folge(6)[d % 30], ohne: true },
  ]; // prettier-ignore
  function lauf(S, nu, N, F) {
    const M = probe(S, N),
      heim = M.wohnen ? M.wohnen.id : [...M.knoten.keys()][0],
      // somebody is there all the time: the hard case
      wer = { wie: 'jahr', leute: Math.min(10, nu.leute + (F.dazu || 0)) },
      R = { bedarf: 0, gedeckt: 0, tief: 1, ende: 1, leer: 0 },
      T = { b: 0, g: 0 };
    VSKERN.lauf(
      M,
      wer,
      (m, d, h, r) => {
        if (m !== F.m || d >= F.tage) return;
        if (!h) T.b = T.g = 0;
        R.bedarf += r.strom.bedarf;
        R.gedeckt += r.strom.gedeckt;
        T.b += r.strom.bedarf;
        T.g += r.strom.gedeckt;
        R.tief = Math.min(R.tief, r.strom.voll);
        R.ende = r.strom.voll;
        if (h === 23 && !R.leer && T.b > 0 && T.g < 0.7 * T.b) R.leer = d + 1;
      },
      (F.m + 11) % 12,
      2,
      {
        folge: (m, i) => (i ? Array.from({ length: 30 }, (_, d) => (d < F.tage ? F.art(d) : 'misch')) : null),
        last: (i, d, h) =>
          i && F.wh && d < F.tage && h >= F.von && h < F.bis
            ? [{ ort: heim, e: { id: F.id, name: F.name }, wh: F.wh / (F.bis - F.von) }]
            : null,
        vor(i, d, h, Z) {
          if (!i || d || h) return;
          for (const I of Z.s.I) {
            // snow stays on what lies flat, from a steep one it slides
            if (F.schnee) for (const q of I.mod) q.wp *= q.neig < 45 ? 0.05 : 0.75;
            if (F.ohne && I.kwh) {
              const rest = (heute(N).akku || 0) * 0.9 * (S.dinge.some(q => q.w.kwh) ? 1 : 0);
              I.kwh = Math.min(I.kwh, rest);
              I.voll = Math.min(I.voll, I.kwh);
            }
          }
        },
      }
    );
    R.teil = R.bedarf > 0.01 ? Math.min(1, R.gedeckt / R.bedarf) : 1;
    return R;
  }
  const nachTagen = n => (n === 1 ? 'einem Tag' : `${n} Tagen`);
  function satz(F, R, S) {
    const p = v => `${de(Math.round(v * 20) * 5)} %`,
      gut = R.teil > 0.95,
      // a day's want may be cut: the fridge is the large one
      spar = `Dann bleibt der Kühlschrank aus, und die ${S.faecher.has('akku') && S.dinge.some(q => q.typ === 'vs-zentrale') ? 'kleine ' : ''}Station lädt einmal zu Hause.`;
    let lv = gut ? 0 : R.teil > 0.65 ? 1 : 2,
      text;
    if (F.id === 'juli')
      text = gut
        ? `Alles läuft, der Akku bleibt über ${de(Math.floor(R.tief * 20) * 5)} %.`
        : `Es reicht für ${p(R.teil)}. ${S.kwh < 2 ? 'Der Akku ist klein: Laptop und Kühlbox am Tag, abends nur Licht.' : 'Große Geräte mittags laufen lassen.'}`;
    else if (F.id === 'dezember')
      text = gut
        ? `Geht gut, am Ende hat der Akku noch ${p(R.ende)}.`
        : R.leer > 1
          ? `Nach ${nachTagen(R.leer - 1)} ist der Akku leer. ${spar}`
          : `Es kommen nur ${p(R.teil)} zusammen. ${spar}`;
    else if (F.id === 'gaeste')
      text = gut
        ? 'Reicht auch dann, mit Musik und Licht bis Mitternacht.'
        : `Es reicht für ${p(R.teil)}. Eine Kühlbox mit Eis hilft über das Wochenende.`;
    else if (F.id === 'saege') {
      const a = VSELEK.anlauf(SAEGE, { ac: S.ac, spitze: S.spitze }),
        hin = S.faecher.has('werkstatt') ? '' : ' Bis zur Werkstatt trägt man die Station.';
      if (a.lv > 1)
        [lv, text] = [2, `Die Tischsäge läuft damit nicht an. Handkreissäge und Akkuschrauber gehen.${hin}`];
      else if (gut)
        [lv, text] = [
          a.lv,
          `Sägen und hobeln den ganzen Tag${a.lv ? ', die Säge braucht einen Sanftanlauf für 40 €' : ''}. Danach hat der Akku noch ${p(R.ende)}.${hin}`,
        ];
      else
        [lv, text] = [
          Math.max(1, lv),
          `Nach gut ${de(Math.max(1, Math.round(R.teil * 8)))} Stunden ist der Akku leer${a.lv ? ', und die Säge braucht einen Sanftanlauf' : ''}.${hin}`,
        ];
    } else if (F.id === 'schnee')
      text = gut
        ? S.faecher.has('feld') || S.faecher.has('mehr')
          ? 'Von den steilen Modulen rutscht er ab, der Akku trägt den Rest.'
          : 'Der Akku trägt über die Woche. Flache Module mit dem Besen abfegen.'
        : R.leer > 1
          ? `Nach ${nachTagen(R.leer - 1)} ist der Akku leer. Module abfegen, ${S.faecher.has('feld') ? 'die steilen werden von selbst frei' : 'flach liegen sie unter Schnee'}.`
          : `Es reicht nur für ${p(R.teil)}. Module abfegen und sparen.`;
    else
      text = S.dinge.some(q => q.w.kwh)
        ? gut
          ? 'Die Station von heute trägt allein über die Nächte, bis der neue da ist.'
          : `Tagsüber läuft alles direkt von der Sonne, abends trägt die Station von heute: zusammen ${p(R.teil)}.`
        : `Ohne Akku gibt es nur Strom, solange die Sonne scheint: ${p(R.teil)}.`;
    return { lv, text };
  }
  function wenn(S, nutz, N) {
    const nu = VSNUTZ.ok(nutz),
      key = unterschrift(S, nu, N);
    if (!WENN.has(key)) {
      if (WENN.size > 40) WENN.clear();
      WENN.set(
        key,
        FAELLE.map(F => {
          const R = lauf(S, nu, N, F);
          return Object.assign(
            { id: F.id, name: F.name, teil: R.teil, tief: R.tief, ende: R.ende, leer: R.leer },
            satz(F, R, S)
          );
        })
      );
    }
    return WENN.get(key);
  }
  // ---------------------------------------------------------------- into the draft ----------------------------------------------------------------
  function plan(S, N) {
    const dinge = [],
      linien = [],
      weg = [];
    for (const d of S.dinge) {
      if (d.da) continue;
      const alt = d.typ === 'vs-zentrale' && N ? N.items.find(it => it.typ === d.typ) : null,
        o = Object.assign({}, d.o);
      if (d.typ === 'vs-modul') for (const k of ['ort', 'neig', 'hoch']) delete o[k]; // (the place decides: vs/vs_strom_orte.js)
      if (d.typ === 'vs-zentrale') delete o.schrank;
      dinge.push(
        Object.assign(
          { gewerk: 'strom', art: d.art, typ: d.typ, name: d.name, o, wo: d.wo, n: 1 },
          alt ? { von: alt.o, aendern: alt.id } : {}
        )
      );
    }
    const neu = art => dinge.filter(d => d.art === art && !d.aendern),
      steht = art => (N ? N.items.find(it => (GBKAT.typ(it.typ).vs || {}).art === art) : null),
      // where the modules go: the fixed store, else a station that stands in the draft, else today's in the building it stands in
      h = N && N.knoten.get('h:station'),
      speicher = dinge.find(d => d.art === 'speicher') || (steht('speicher') || {}).id,
      ziel = speicher || neu('station')[0] || (steht('station') || {}).id || (h && h.im) || 'haus';
    for (const d of neu('modul')) linien.push({ netz: 'pv', von: d, nach: ziel && ziel.aendern ? ziel.aendern : ziel });
    if (speicher)
      for (const id of S.zu)
        if (N && N.knoten.has(id) && !verkabelt(N, id)) linien.push({ netz: 'ac230', von: 'speicher', nach: id });
    for (const art of ['steckdose', 'maehroboter'])
      for (const d of neu(art)) linien.push({ netz: 'ac230', von: speicher ? 'speicher' : 'haus', nach: d });
    let vor = null;
    for (const d of neu('licht')) {
      // the lamps one after the other on the same 12-volt cable
      linien.push({ netz: 'dc12', von: vor || 'haus', nach: d });
      vor = null;
    }
    return { dinge, linien, weg };
  }
  return {
    STUFEN,
    LEITER,
    FAELLE,
    SPANNE,
    STUNDE,
    METER,
    NETZ,
    leiter,
    stand,
    fuer,
    stufen,
    bilanz,
    wenn,
    plan,
    probe,
  };
})();
if (typeof window !== 'undefined') window.VSSBUDGET = VSSBUDGET;
