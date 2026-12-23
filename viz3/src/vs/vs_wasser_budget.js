// ===================== natur-wasser: what water in the garden may cost, and what one gets for it (VSWBUDGET, pure) =====================
// Falko, 23.12.2026: budget limits, cheap ways, realistic scenarios. The same four levels as for the buildings (gbau/gb_budget.js: Einfach · Solide ·
// Hochwertig · Besonders) and the same rule: a ladder, no rung left out – first what is safe and simple, then what is comfortable, then what never needs
// a thought. A rung puts something into a slot (drinking, toilet, rain …); a later one in the same slot takes its place.
//   VSWBUDGET.leiter(nutz)            the rungs that make sense for this use (a day visitor needs no shower)
//   VSWBUDGET.stand(i, nutz, N)       with the rungs 0 … i: { i, g, dinge, extras, eur, neu, von, bis, std, firma, jahr, zehn }
//        dinge [{ typ, o, wo, art, name, eur, std, da }]   da: it stands in the draft already     neu: what is still to be paid
//   VSWBUDGET.fuer(eur, nutz, N)      as far as the money reaches (counted with what stands already): a stand, with naechste { plus, was, nutzen, eur } or null
//   VSWBUDGET.stufen(nutz, N)         the four levels: [{ id, name, text, i, … a stand }]
//   VSWBUDGET.wenn(S, nutz, N)        what if: [{ id, name, lv: 0 good | 1 short | 2 missing, text, trink, rest, warm (0 … 1) }]
//   VSWBUDGET.plan(S, N)              what is missing, for GGVS.setze: { dinge, linien, weg }
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBBAU } from '../gbau/gb_bau.js';
import { GBLISTE } from '../gbau/gb_liste.js';
import { GBWERK } from '../gbau/gb_werk.js';
import { VSNUTZ } from './vs_nutzung.js';
import { VSWETTER } from './vs_wetter.js';
import { VSWASSER } from './vs_wasser.js';
import { VSPROD_WASSER } from './vs_produkte_wasser.js';
export const VSWBUDGET = (() => {
  const P = VSPROD_WASSER.produkte,
    STUFEN = [
      { id: 'einfach', name: 'Einfach', text: 'reicht für Tage im Garten, ohne einen Graben' },
      { id: 'solide', name: 'Solide', text: 'Wasser aus dem Hahn von April bis Oktober' },
      { id: 'hochwertig', name: 'Hochwertig', text: 'warm duschen, eigene Pumpe, auch bei Frost' },
      { id: 'besonders', name: 'Besonders', text: 'nichts mehr zu schleppen und zu bedenken' },
    ];
  // all assumed: a metre of pipe in the ground (pipe, sand, tape, a share of a hired digger), an hour of a craftsman as in gb_budget_daten.js, and how far
  // a price of today is from what one pays in the end: offers and used things below, postage, offcuts and small parts above
  const METER = 8,
    STUNDE = 70,
    SPANNE = [0.9, 1.25],
    WEG = 25; // metres from the well to the house
  // g: level · ab: the least use (VSNUTZ.RANG) · jahr: € a year · haelt: years · was / nutzen: the words of the next step
  const LEITER = [
    {
      id: 'kanister',
      g: 0,
      ab: 0,
      fach: 'trinken',
      dinge: nu => [['vs-kanister', { zahl: nu.leute > 2 ? '4' : '2' }, 'haus']],
      jahr: 0,
      haelt: 6,
      was: 'Trinkwasser im Kanister',
      nutzen: 'Von zu Hause mitgebracht. Sicher ab dem ersten Tag, ohne Labor und Amt.',
    },
    {
      id: 'bank',
      g: 0,
      ab: 0,
      fach: 'klo',
      dinge: () => [['vs-toilette', { produkt: 'trenneinsatz', huette: 'ohne' }, 'waschhaus']],
      jahr: 40,
      haelt: 12,
      was: 'Trenntoilette zum Selbstbau',
      nutzen: 'Eine Bank mit Einsatz im Waschhaus. Kein Wasser, keine Grube.',
    },
    {
      id: 'gitter',
      g: 0,
      ab: 0,
      fach: 'regen',
      dinge: () => [['vs-regentank', { bauart: 'gitter' }, 'traufe']],
      jahr: 0,
      haelt: 8,
      was: '1000 Liter Regen',
      nutzen: 'Ein gebrauchter Gitterbehälter. So viel Tank gibt es nirgends billiger.',
    },
    {
      id: 'sack',
      g: 0,
      ab: 1,
      fach: 'dusche',
      dinge: () => [['vs-dusche', { bauart: 'sack' }, 'garten']],
      jahr: 0,
      haelt: 3,
      was: 'Dusche mit Sack',
      nutzen: 'Zwanzig warme Liter an jedem Sonnentag.',
    },
    {
      id: 'labor',
      g: 1,
      ab: 1,
      fach: 'labor',
      extras: () => [['Wasserprobe im Labor', P['labor-plus'].eur]],
      was: 'Wasserprobe im Labor',
      nutzen: 'Erst sie sagt, welcher Filter reicht. Vorher keinen kaufen.',
    },
    {
      id: 'filter',
      g: 1,
      ab: 1,
      fach: 'trinken',
      dinge: () => [['vs-filter', { stufen: 'klein', platz: 'haus' }, 'haus']],
      extras: () => [[`Leitung vom Brunnen, ${WEG} m`, WEG * METER, 10]],
      jahr: 200, // a test a year 90, candles and carbon 40, a germ cartridge every three years 66
      haelt: 15,
      was: 'Trinkwasser aus dem Brunnen',
      nutzen: 'Drei Becher an der Wand, ohne Strom. Schluss mit dem Schleppen.',
    },
    {
      id: 'beet',
      g: 1,
      ab: 0,
      fach: 'giessen',
      dinge: () => [
        ['vs-zapfstelle', { bauart: 'uhr' }, 'garten'],
        ['vs-tropf', {}, 'garten'],
      ],
      jahr: 5,
      haelt: 8,
      was: 'Tropfrohr mit Gießuhr',
      nutzen: 'Das Beet wird auch gegossen, wenn niemand da ist.',
    },
    {
      id: 'schilf',
      g: 1,
      ab: 1,
      fach: 'abwasser',
      dinge: nu => [['vs-schilfbeet', { w: 3, d: Math.max(1.6, Math.ceil(((nu.leute * 2.1) / 3) * 10) / 10) }, 'garten']], // prettier-ignore
      jahr: 0,
      haelt: 20,
      was: 'Schilfbeet',
      nutzen: 'Waschwasser braucht ein Ziel, bevor Spüle und Dusche laufen.',
    },
    {
      id: 'spuele',
      g: 1,
      ab: 1,
      fach: 'spuele',
      dinge: () => [['vs-spuele', {}, 'garten']],
      jahr: 0,
      haelt: 15,
      was: 'Spüle draußen',
      nutzen: 'Gemüse und Geschirr waschen, ohne Schüssel zu tragen.',
    },
    {
      id: 'saeule',
      g: 1,
      ab: 1,
      fach: 'dusche',
      dinge: () => [['vs-dusche', { bauart: 'sonne' }, 'garten']],
      jahr: 0,
      haelt: 8,
      was: 'Solarsäule zum Duschen',
      nutzen: '35 Liter und ein Mischer statt eines Sacks am Haken.',
    },
    {
      id: 'huette',
      g: 2,
      ab: 0,
      fach: 'klo',
      dinge: () => [['vs-toilette', { produkt: 'trenneinsatz', huette: 'haus' }, 'garten']],
      jahr: 40,
      haelt: 20,
      was: 'Toilettenhäuschen',
      nutzen: 'Ein Ort für sich, mit Herz in der Tür.',
    },
    {
      id: 'pumpe',
      g: 2,
      ab: 1,
      fach: 'pumpe',
      dinge: () => [
        ['vs-brunnen', { produkt: 'pumpe-solar' }, 'brunnen'],
        ['vs-druck', {}, 'haus'],
      ],
      jahr: 0,
      haelt: 12,
      was: 'Solarpumpe mit Druckkessel',
      nutzen: 'Hängt im Brunnen, friert nicht ein und braucht keine Steckdose.',
    },
    {
      id: 'warm',
      g: 2,
      ab: 1,
      fach: 'dusche',
      dinge: () => [
        ['vs-warmwasser', { produkt: 'badeofen-bg' }, 'garten'],
        ['vs-dusche', { bauart: 'kabine' }, 'garten'],
      ],
      jahr: 0,
      haelt: 15,
      was: 'Badeofen und Duschkabine',
      nutzen: 'Heiß duschen bei jedem Wetter, mit drei Kilo Holz.',
    },
    {
      id: 'tank',
      g: 2,
      ab: 1,
      fach: 'vorrat',
      dinge: () => [['vs-wassertank', {}, 'haus']],
      jahr: 0,
      haelt: 20,
      was: 'Vorrat im Haus, 300 Liter',
      nutzen: 'Zwei Tage Wasser, auch wenn die Pumpe steht.',
    },
    {
      id: 'luefter',
      g: 3,
      ab: 0,
      fach: 'klo',
      dinge: () => [['vs-toilette', { produkt: 'trenntoilette', huette: 'haus' }, 'garten']],
      jahr: 40,
      haelt: 20,
      was: 'Toilette mit Lüfter',
      nutzen: 'Riecht nie, auch nicht im August.',
    },
    {
      id: 'frosthahn',
      g: 3,
      ab: 1,
      fach: 'frosthahn',
      dinge: () => [['vs-zapfstelle', { bauart: 'frost' }, 'garten']],
      extras: () => [['Leitung zur Säule, 15 m', 15 * METER, 6]],
      jahr: 0,
      haelt: 20,
      was: 'Frostsichere Zapfsäule',
      nutzen: 'Im Januar draußen Wasser holen, ohne etwas zu leeren.',
    },
    {
      id: 'erdtank',
      g: 3,
      ab: 0,
      fach: 'regen',
      dinge: () => [['vs-erdtank', { produkt: 'erdtank-3000' }, 'garten']],
      extras: () => [['Bagger für einen Tag', 280, 0]],
      jahr: 0,
      haelt: 40,
      was: 'Regentank in der Erde, 3000 Liter',
      nutzen: 'Drei trockene Wochen sind kein Thema, und man sieht nur den Deckel.',
    },
    {
      id: 'filterwand',
      g: 3,
      ab: 1,
      fach: 'trinken',
      dinge: () => [['vs-filter', { stufen: 'trink', platz: 'haus' }, 'haus']],
      extras: () => [[`Leitung vom Brunnen, ${WEG} m`, WEG * METER, 10]],
      jahr: 190, // a test a year 90, candles and carbon 40, a share of lamp and membrane 60
      haelt: 15,
      was: 'Große Filterwand',
      nutzen: 'Eine Membran, die sich selbst spült, und UV-Licht als zweite Sperre.',
    },
  ];
  const rang = nu => VSNUTZ.RANG[nu.wie];
  const leiter = nutz => {
    const nu = VSNUTZ.ok(nutz);
    return LEITER.filter(s => s.ab <= rang(nu));
  };

  // ---------------------------------------------------------------- one device: price and hours, once ----------------------------------------------------------------
  const MERK = new Map();
  function ding(typ, o) {
    const k = typ + JSON.stringify(o);
    if (MERK.has(k)) return MERK.get(k);
    const B = GBBAU.build(typ, o),
      W = B && GBWERK.planVon(B),
      T = GBKAT.typ(typ),
      r = {
        eur: B ? GBLISTE.summe(B).alles : 0,
        std: W ? W.schritte.reduce((s, q) => s + (q.minuten * q.leute) / 60, 0) : 0,
        name: T.name,
        art: T.vs.art,
        w: (typeof T.vs.w === 'function' ? T.vs.w(B.o) : T.vs.w) || {},
      };
    MERK.set(k, r);
    return r;
  }
  // stands there already what does the same – the same thing, or one that cost as much
  function schonDa(N, typ, o) {
    if (!N) return null;
    const X = N.items.filter(it => it.typ === typ);
    return X.find(it => {
      const q = GBKAT.opts(typ, it.o);
      return Object.keys(o).every(k => q[k] === o[k] || typeof o[k] === 'number') || ding(typ, kern(typ, it.o)).eur >= ding(typ, o).eur * 0.95; // prettier-ignore
    });
  }
  const kern = (typ, o) => {
    const T = GBKAT.typ(typ),
      r = {};
    for (const k of ['produkt', 'w', 'd', ...(T.wahl || []).map(w => w.k)]) if (o && o[k] != null) r[k] = o[k];
    return r;
  };
  const rund = v => Math.round(v / 10) * 10;
  function stand(i, nutz, N = null) {
    const nu = VSNUTZ.ok(nutz),
      L = leiter(nu).slice(0, i + 1),
      FACH = new Map();
    for (const s of L) FACH.set(s.fach, s);
    const dinge = [],
      extras = [],
      // who has a filter has had the water tested
      filterDa = !!N && N.items.some(it => it.typ === 'vs-filter');
    let jahr = 0,
      ersatz = 0;
    for (const s of FACH.values()) {
      let eur = 0,
        neu = false;
      for (const [typ, o, wo] of s.dinge ? s.dinge(nu) : []) {
        const q = ding(typ, o),
          da = schonDa(N, typ, o);
        dinge.push({
          typ,
          o,
          wo,
          art: q.art,
          name: s.was,
          eur: q.eur,
          std: q.std,
          da: da ? da.id : 0,
          w: q.w,
          von: s.id,
        });
        eur += q.eur;
        if (!da) neu = true;
      }
      for (const [name, e, std = 0] of s.extras ? s.extras(nu) : [])
        extras.push({ name, eur: e, std, da: s.dinge ? !neu : s.id === 'labor' && filterDa });
      jahr += s.jahr || 0;
      if (s.haelt) ersatz += eur * Math.max(0, 10 / s.haelt - 1);
    }
    const alles = [...dinge, ...extras],
      sum = (L_, k) => L_.reduce((t, q) => t + q[k], 0),
      eur = rund(sum(alles, 'eur')),
      off = alles.filter(q => !q.da),
      neu = rund(sum(off, 'eur')),
      std = Math.round(sum(off, 'std')),
      f = v => Math.round(v / 50) * 50;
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
      jahr,
      zehn: f(neu + 10 * jahr + ersatz),
      faecher: new Set(FACH.keys()),
      hat: id => [...FACH.values()].some(s => s.id === id),
    };
  }
  function fuer(eur, nutz, N = null) {
    const L = leiter(nutz);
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
    const L = leiter(nutz);
    return STUFEN.map((s, g) => {
      let i = -1;
      L.forEach((q, k) => q.g <= g && (i = k));
      return Object.assign(stand(i, nutz, N), s);
    });
  }

  // ---------------------------------------------------------------- what if … ----------------------------------------------------------------
  // The devices of a stand run hour by hour through the same sum as the year (VSWASSER.rechne), after ten ordinary days. Somebody is there all the time.
  // What the garden asks for by hand: 60 litres an evening from May to September (assumed, about 15 m² of beds)
  const GARTEN = { id: 'giessen', name: 'Gießen', netz: 'kalt', l: 60, wann: 'abend', monate: [4, 5, 6, 7, 8] };
  const FAELLE = [
    { id: 'juli', name: 'Ein normaler Juli', m: 6, tage: 20, art: d => VSWETTER.folge(6)[d % 30] },
    { id: 'duerre', name: 'Drei Wochen Hitze ohne Regen', m: 6, tage: 21, art: () => 'sonne', regen: 0, garten: 1.6, trink: 1.5 },
    { id: 'gaeste', name: 'Vier Gäste übers Wochenende', m: 6, tage: 3, art: d => ['sonne', 'misch', 'misch'][d], dazu: 4 },
    { id: 'strom', name: 'Drei Tage kein Strom', m: 6, tage: 3, art: () => 'trueb', strom: false },
    { id: 'pumpe', name: 'Die Pumpe ist eine Woche kaputt', m: 6, tage: 7, art: d => VSWETTER.folge(6)[d % 30], pumpe: false },
    { id: 'frost', name: 'Eine Woche minus 15 Grad', m: 0, tage: 3, art: () => 'misch', T: -15, ab: 1 },
  ]; // prettier-ignore
  function lauf(S, nu, N, F) {
    const h = (N && N.heute) || { pumpe: 'strom' },
      heim = { id: 'haus', haus: true, flaeche: (N && N.wohnen && N.wohnen.flaeche) || 40, p: [0, 0] },
      K = new Map([['haus', heim]]);
    S.dinge.forEach(
      (d, i) =>
      K.set('d' + i, { id: 'd' + i, gewerk: 'wasser', art: d.art, typ: d.typ, w: d.w, p: [1, 1], im: d.wo === 'haus' || d.wo === 'waschhaus' ? 'haus' : null }) // prettier-ignore
    );
    if (!S.dinge.some(d => d.art === 'pumpe') && h.pumpe !== 'keine')
      K.set('h', { id: 'h', gewerk: 'wasser', art: 'pumpe', heute: true, w: h.pumpe === 'hand' ? { hand: true, lh: 900, W: 0 } : { lh: 2400, W: 700 }, p: [1, 1], im: null }); // prettier-ignore
    const sonnig = [...K.values()].some(k => k.art === 'pumpe' && k.w.solar),
      Z = VSWASSER.start({ knoten: K, haus: [heim], kanten: [] }, nu),
      R = { trink: 0, trinkDa: 0, warm: 0, warmDa: 0, rest: 0, restDa: 0, leer: 0 };
    for (let d = -10; d < F.tage; d++) {
      if (d === 0 && F.pumpe === false) Z.pumpen = [];
      const ernst = d >= 0,
        leute = nu.leute + (ernst && F.dazu ? F.dazu : 0),
        da = { wie: 'jahr', leute },
        art = ernst ? F.art(d) : VSWETTER.folge(F.m)[d + 10],
        // what the sun has warmed one uses in the afternoon, not before breakfast
        LL = VSNUTZ.menschen(nu)
          .filter(e => e.l)
          .map(e => (e.id === 'duschen' && Z.sonne && !Z.warm ? Object.assign({}, e, { wann: [16, 20] }) : e))
          .concat(GARTEN);
      let t0 = 0,
        t1 = 0,
        d0 = R.trink,
        d1 = R.trinkDa;
      for (let std = 0; std < 24; std++) {
        const W0 = VSWETTER.stunde(F.m, art, std),
          W = ernst ? Object.assign({}, W0, F.regen === 0 ? { regen: 0 } : {}, F.T != null ? { T: F.T } : {}) : W0,
          lasten = [];
        for (const e of LL) {
          const a = VSNUTZ.anteil(e, da, F.m, 0, std),
            f = !ernst ? 1 : e.id === 'giessen' ? F.garten || 1 : e.id === 'trinken' ? F.trink || 1 : 1;
          if (a) lasten.push({ ort: 'haus', e, l: e.l * a * f });
        }
        const x = {
            nutz: da,
            m: F.m,
            d: d + 10,
            h: std,
            da: nu.wie !== 'tag' || (std >= 6 && std < 23) ? leute : 0, // (who does not sleep there brings fresh water every day)
            monat: ernst && F.T != null ? { Tmin: F.T } : VSWETTER.M[F.m],
            // a solar pump has its own modules: it runs while the sun is up
            stromDa: !(ernst && F.strom === false) || (sonnig && std >= 9 && std < 16),
            lasten,
            extra: [],
            waerme: null,
          },
          r = VSWASSER.rechne(Z, W, x);
        if (!ernst) continue;
        for (const k of ['trink', 'trinkDa', 'warm', 'warmDa']) R[k] += r[k] || 0;
        const a = r.bedarf - r.trink - r.warm,
          b = r.gedeckt - r.trinkDa - r.warmDa;
        R.rest += a;
        R.restDa += b;
        t0 += a;
        t1 += b;
      }
      d0 = R.trink - d0;
      d1 = R.trinkDa - d1;
      if (ernst && !R.durst && d0 > 0 && d1 < 0.6 * d0) R.durst = d + 1;
      if (ernst && !R.leer && t0 > 0 && t1 < 0.6 * t0) R.leer = d + 1; // the first day the washing and watering runs dry
    }
    const teil = (a, b) => (b > 0.01 ? Math.min(1, a / b) : 1);
    return {
      trink: teil(R.trinkDa, R.trink),
      warm: teil(R.warmDa, R.warm),
      rest: teil(R.restDa, R.rest),
      leer: R.leer,
      durst: R.durst || 0,
      dusche: R.warm > 0,
    };
  }
  // one sentence a case: what holds, or what one does then
  function satz(F, R, S) {
    const kan = S.hat('kanister'),
      trinkt = R.trink > 0.93,
      waescht = R.rest > 0.9,
      warm = R.warm > 0.85,
      T = [];
    if (!trinkt)
      T.push(
        kan
          ? 'Die Kanister sind vor der Zeit leer: zwei mehr mitbringen.'
          : F.strom === false && S.hat('filterwand')
            ? 'Das UV-Licht steht ohne Strom: Trinkwasser im Kanister mitbringen.'
            : R.durst > 1
              ? `Der Vorrat reicht ${R.durst - 1} ${R.durst === 2 ? 'Tag' : 'Tage'}, danach Trinkwasser im Kanister mitbringen.`
              : 'Trinkwasser für diese Zeit im Kanister mitbringen.'
      );
    if (!waescht)
      T.push(
        F.id === 'frost'
          ? 'Draußen ist alles geleert: Waschwasser mitbringen oder Schnee schmelzen.'
          : F.id === 'duerre'
            ? 'Das Gießwasser wird knapp: nur Gemüse und junge Bäume gießen.'
            : S.faecher.has('regen')
              ? `Regenwasser gießt weiter, zum Waschen reicht es ${R.leer > 1 ? `nur ${R.leer - 1} ${R.leer === 2 ? 'Tag' : 'Tage'}` : 'nicht'}.`
              : 'Ohne Pumpe kommt kein Wasser, nicht einmal zum Gießen.'
      );
    if (trinkt && waescht && !warm)
      T.push(
        R.warm <= 0.2
          ? 'Warmes Wasser macht der Topf auf dem Ofen.'
          : S.dinge.some(d => d.art === 'boiler')
            ? 'Warmes Wasser reicht nicht für alle, der Rest kommt vom Herd.'
            : 'Warm duschen geht an sonnigen Tagen, sonst hilft der Topf auf dem Ofen.'
      );
    if (!T.length)
      T.push(
        {
          juli: R.dusche ? 'Alles da: trinken, waschen, duschen, gießen.' : 'Alles da: trinken, waschen, gießen.',
          duerre: 'Hält durch. Der Brunnen gibt weiter, solange er nicht selbst fällt.',
          gaeste: 'Reicht auch dann.',
          strom: S.faecher.has('pumpe')
            ? 'Läuft weiter, die Pumpe holt sich ihren Strom selbst.'
            : 'Der Vorrat im Tank trägt über die Tage.',
          pumpe: 'Der Vorrat trägt über die Woche.',
          frost: 'Der Hahn geht auf, und es kommt Wasser.',
        }[F.id]
      );
    return { lv: !trinkt || R.rest < 0.4 ? 2 : !waescht || !warm ? 1 : 0, text: T.slice(0, 2).join(' ') };
  }
  const WENN = new Map();
  function wenn(S, nutz, N = null) {
    const nu = VSNUTZ.ok(nutz),
      key = [
        nu.wie,
        nu.leute,
        N && N.heute ? N.heute.pumpe : '',
        S.dinge.map(d => d.typ + JSON.stringify(d.o)).join(),
      ].join('|');
    if (WENN.has(key)) return WENN.get(key);
    const out = FAELLE.filter(F => (F.ab || 0) <= rang(nu)).map(F => {
      const R = lauf(S, nu, N, F);
      return Object.assign({ id: F.id, name: F.name }, R, satz(F, R, S));
    });
    if (WENN.size > 60) WENN.clear();
    WENN.set(key, out);
    return out;
  }

  // ---------------------------------------------------------------- into the draft ----------------------------------------------------------------
  function plan(S, N) {
    const dinge = [],
      weg = [],
      linien = [];
    for (const d of S.dinge) {
      if (d.da) continue;
      // the simpler thing of the same kind makes room (a shower bag for the column); in the same place it only changes
      const alt = N ? N.items.find(it => it.typ === d.typ && !S.dinge.some(q => q.da === it.id)) : null;
      if (alt && d.typ !== 'vs-toilette' && d.typ !== 'vs-dusche' && d.typ !== 'vs-zapfstelle')
        dinge.push({ gewerk: 'wasser', art: d.art, typ: d.typ, name: d.name, o: d.o, von: alt.o, wo: d.wo, n: 1, aendern: alt.id }); // prettier-ignore
      else {
        if (alt && d.typ !== 'vs-zapfstelle') weg.push(alt.id);
        dinge.push({ gewerk: 'wasser', art: d.art, typ: d.typ, name: d.name, o: d.o, wo: d.wo, n: 1 });
      }
    }
    const neu = art => dinge.some(d => d.art === art && !d.aendern),
      gibt = art => S.dinge.some(d => d.art === art);
    if (gibt('pumpe') && (neu('pumpe') || neu('filter'))) linien.push({ netz: 'kalt', von: 'pumpe', nach: 'filter|tank|haus' }); // prettier-ignore
    if (neu('pumpe')) linien.push({ netz: 'strom', von: 'haus', nach: 'pumpe' });
    if (gibt('boiler') && (neu('boiler') || neu('dusche'))) {
      linien.push({ netz: 'warm', von: 'boiler', nach: 'dusche' });
      linien.push({ netz: 'kalt', von: 'tank|haus', nach: 'boiler' });
    }
    if (neu('klaer') || (gibt('klaer') && neu('dusche')))
      linien.push({ netz: 'ab', von: 'dusche|haus', nach: 'klaer' });
    return { dinge, linien, weg };
  }
  return { STUFEN, LEITER, FAELLE, SPANNE, STUNDE, METER, leiter, stand, fuer, stufen, wenn, plan };
})();
if (typeof window !== 'undefined') window.VSWBUDGET = VSWBUDGET;
