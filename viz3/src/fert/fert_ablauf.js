// ===================== natur-fertigung 11: the chain from the panel to the parcel, reckoned (FABLAUF, pure) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden“. Eighteen steps, for each of them several ways – by hand, with a jig,
// with a machine, by itself (fert/fert_wege.js) – and what they cost: minutes of work, minutes of the machine, waiting, power, room, money. The answer to the question
// is not „the router“ but where it jams – and what the machines that are there can do better (Falko, 24.12.2026, 12:15).
//   FABLAUF.SCHRITTE          the steps with their ways            FABLAUF.STUFEN  five ready ways through all of them
//   FABLAUF.rechne(E)         E = { B, mass, wege, stunden, satz, liter, laden, magazin, zahlen } → { m, proTag, klemmt, schritte, gruppen, tage, kwh, kosten, … }
//   FABLAUF.stufe(id, E)      … for a ready stage       .lohnt(a, b)  from how many boards on b pays against a
//   FABLAUF.tipps(E)          { da, neu }: the proposals one by one – is it so already, minutes a board, more boards, price, after how many boards it is paid
//   FABLAUF.je(s, W, B)       what a way costs for one board: { m, a, w, p }
//   FABLAUF.planen(B)         hours at the drum sander for all the blanks of a block, today's way – what one can time oneself; E.plan: so many times as long it really takes
//   FABLAUF.maschinen(wege)   what has to stand there: [{ typ, o, n }]        .allein(E)  the router alone against today's shop: price, minutes, boards
// The router's minutes come from its program (FBAHN), everything else is ASSUMED (fert/fert_wege.js). Prices and sizes of the machines: WSMASCH, FERTIGUNG. One's own
// numbers go over all of them (E.zahlen, 'schleifen.hand.m': 18).
import { FBRETT } from './fert_brett.js';
import { FBAHN } from './fert_bahn.js';
import { FBLOCK } from './fert_block.js';
import { FWEGE } from './fert_wege.js';
import { FSTROM } from './fert_strom.js';
import { FERTIGUNG } from './fert_typen.js';
import { FZELLE } from './fert_mod_zelle.js';
import { WSMASCH } from '../gbau/gb_mehr_werkstatt.js';
export const FABLAUF = (() => {
  const { max, min, floor, ceil, round } = Math;
  const TAG = 1440;
  const { SCHRITTE, BEI, GRUPPEN, STUFEN, TIPPS, NEU, ANFANG, stand } = FWEGE;
  const NACH = new Map(SCHRITTE.map(s => [s.id, s]));
  const FRAES = SCHRITTE.filter(s => s.wege.some(q => q.cnc)).map(s => s.id); // what the router's one program does
  // ---------------------------------------------------------------- the reckoning ----------------------------------------------------------------
  // bis: with the arm the router goes on after work, but it is an open machine and loud: at ten in the evening it stops (work starts at eight)
  const VOR = { stunden: 8, satz: 25, liter: FSTROM.LITER, magazin: 12, bis: 14 * 60 };
  const masch = typ => FERTIGUNG.masch[typ] || WSMASCH.masch[typ] || null;
  const weg = (s, k) => s.wege.find(q => q.k === k) || s.wege[0];
  const merk = { s: '', p: null };
  function programm(B, mass, rand) {
    const s = JSON.stringify([B, mass, rand]);
    if (merk.s !== s) {
      merk.s = s;
      merk.p = FBAHN.programm(B, { mass, rand });
    }
    return merk.p;
  }
  // which of the program's paths belong to which step
  const PFAD = {
    format: /^kontur-/,
    'planen-o': /^planen-A/,
    rille: /^rille/,
    kante: /^kante-/,
    'planen-u': /^planen-B/,
    schweizer: /^schweizer/,
  };
  const TROMMEL = ['trommel', 'serie', 'grob']; // the ways with the drum sander: pass by pass, so their minutes grow with what has to come off
  // what is done at the block is shared by the boards that come out of it
  function mass(B, o) {
    const P = FBLOCK.plan(B, o),
      n = max(1, P.n);
    return {
      P,
      n,
      platte: P.platten / 14 / n,
      fuge: (P.fugen * P.fuge) / 4.16 / n,
      schnitt: P.schnitte / n,
      flaeche: (B.l * B.b) / 150000,
      umfang: (B.l + B.b) / 800,
      stueck: 1,
      plan: B.plan || 1,
    };
  }
  // both sides of every blank, board after board as today
  function planen(B, laden) {
    const M = mass(FBRETT.ok(B), { laden });
    return (2 * weg(NACH.get('planen-o'), 'trommel').m * M.flaeche * M.n) / 60;
  }
  const JE_KG = 6; // € for a kilo of glue: a bucket of 5 kg D3 for 30 € (December 2026)
  // ---- what is used up grows with the board (Falko, 24.12.2026, 19:17: „Je Größe ist doch entscheidend“). The numbers of the ways are for 50 × 30 × 3.5 cm: paper, belts and
  // the band of the saw go with the faces, cutters with the way round, the oil with all of its outside, the carton comes in three sizes (their own orders, December 2026)
  const KARTON = [
      [350, 250, 1],
      [400, 300, 1.11],
      [500, 300, 1.2],
    ],
    MITTEL = KARTON[1][2];
  const aussen = (l, b, h) => 2 * l * b + 2 * (l + b) * h;
  const karton = B => {
    const k = KARTON.find(([l, b]) => B.l <= l && B.b <= b);
    return k ? k[2] : 1.2 * max(1, (B.l * B.b) / 150000);
  };
  // the parts of it, as one reads them: glue, oil, what sands, what cuts, what it is packed in
  const TEIL = { leimen: 'leim', oelen: 'oel', raeuchern: 'oel', 'planen-o': 'schleif', 'planen-u': 'schleif', schleifen: 'schleif', fein: 'schleif', verpacken: 'karton' }; // prettier-ignore
  function verbrauch(s, W, B, M) {
    if (s.id === 'leimen') return W.vb + ((M.P.leim / 1000) * JE_KG) / M.n;
    if (s.id === 'verpacken') return max(0, W.vb - MITTEL) + karton(B);
    if (s.id === 'oelen' || s.id === 'raeuchern') return (W.vb * aussen(B.l, B.b, B.h)) / aussen(500, 300, 35);
    // (the joiner asks for his half hour a block, whatever comes out of it; vb is for twenty boards)
    if (W.k === 'lohn') return (W.vb * 20) / M.n;
    if (/^planen/.test(s.id) && TROMMEL.includes(W.k)) return (W.vb * M.flaeche * M.P.mehr) / FBLOCK.SAEGE.mehr;
    return W.vb * (s.id === 'saegen' ? M.flaeche : s.je === 'umfang' ? M.umfang : s.je === 'flaeche' ? M.flaeche : 1);
  }
  function je(s, W, B, M = mass(B, Object.assign({}, W.plan, { laden: B.laden }))) {
    const f = M[s.je] * (/^planen/.test(s.id) && TROMMEL.includes(W.k) ? (M.plan * M.P.mehr) / FBLOCK.SAEGE.mehr : 1);
    return {
      m: W.m * f + (W.block || 0) / M.n + (s.plus ? s.plus(B, W, M) : 0),
      a: W.a * (s.je === 'stueck' ? 1 : f),
      w: W.w,
      p: W.p * (W.ganz ? M.n : 1),
      vb: verbrauch(s, W, B, M),
    };
  }
  const schluessel = (s, k, f) => `${s}.${k}.${f}`;
  const REGALE = ['ws-trockenregal', 'fert-wagen'];
  function rechne(E = {}) {
    const B = FBRETT.ok(E.B || {}),
      T = max(1, E.stunden || VOR.stunden) * 60,
      Z = E.zahlen || {},
      magazin = E.magazin || VOR.magazin,
      wege = Object.assign({}, STUFEN[0].wege, E.wege || {}),
      // (the router's program is made for a blank 3 mm thicker)
      M = mass(
        Object.assign({}, B, { plan: E.plan }),
        Object.assign({}, weg(NACH.get('saegen'), wege.saegen).plan, {
          mehr: wege['planen-o'] === 'cnc' ? 0 : wege.zugabe,
          laden: E.laden, // where the panels come from: how long they are, what they cost (fert/fert_platten.js)
        })
      ),
      eigen = (s, k, f, v) => (Z[schluessel(s, k, f)] == null ? v : +Z[schluessel(s, k, f)]),
      // (so many times as long as estimated a step takes them, whichever way they do it: fert/fert_messen.js. What a machine does by itself has its own pace)
      tempo = (s, W) => (W.cnc || W.art === 'auto' ? 1 : (E.tempo && E.tempo[s]) || 1),
      // what the arm cannot serve – too heavy, too long, too thin – hands lay in, and the router waits for them again
      nein = wege.wenden === 'arm' ? FZELLE.kann(FBRETT.roh(B)) : '';
    const schritte = [],
      jeMasch = new Map(); // minutes per board on every machine that several steps share
    let cncSchritte = 0;
    for (const s of SCHRITTE) {
      const W = weg(s, wege[s.id]),
        da = !s.wenn || s.wenn(B),
        q = je(s, W, B, M),
        z = {
          id: s.id,
          g: s.g,
          name: s.name,
          satz: s.satz,
          weg: W.k,
          W,
          da,
          m: da ? eigen(s.id, W.k, 'm', q.m * tempo(s.id, W)) : 0,
          a: da ? eigen(s.id, W.k, 'a', q.a * tempo(s.id, W)) : 0,
          r: da ? W.r : 0,
          w: da ? eigen(s.id, W.k, 'w', q.w) : 0,
          p: eigen(s.id, W.k, 'p', q.p),
          vb: da ? q.vb : 0,
        };
      if (W.cnc && da) cncSchritte++;
      schritte.push(z);
    }
    const S = Object.fromEntries(schritte.map(z => [z.id, z]));
    if (nein) {
      const h = weg(NACH.get('wenden'), 'anschlag');
      Object.assign(S.wenden, { m: eigen('wenden', h.k, 'm', h.m), a: 0, r: 0 });
    }
    // the router: one program for all it does; what it leaves to other machines is taken out of the program's time
    let cnc = null;
    if (cncSchritte) {
      // (the radio probe spares the typing and costs its own way round the board)
      if (E.mass === 'taster' && (nein || S.wenden.weg !== 'arm')) S.wenden.m = max(0, S.wenden.m - 0.3);
      const P = programm(B, E.mass === 'taster' ? 'taster' : 'tippen', S.format.W.cnc);
      let sek = P.maschine;
      for (const id of FRAES)
        if (id !== 'format' && !S[id].W.cnc) for (const q of P.schritte) if (PFAD[id].test(q.id)) sek -= q.t;
      const min1 = eigen('fraese', 'cnc', 'a', max(3, sek / 60)) + S.wenden.a,
        arm = S.wenden.weg === 'arm' && !nein;
      // there is one place on its table: while hands lay in, turn over and take out, it stands still
      cnc = { min: min1, arm, steht: arm ? 0 : S.wenden.m };
      // shown at the steps: the program's minutes where they are spent
      for (const id of FRAES)
        if (S[id].W.cnc && S[id].da) {
          const t = P.schritte.filter(q => PFAD[id].test(q.id)).reduce((n, q) => n + q.t, 0);
          S[id].a = t / 60;
          S[id].m = 0;
        }
    } else if (S.wenden.weg !== 'hand') {
      S.wenden.m = 0.6; // without the router there is nothing an arm could serve
      S.wenden.a = 0;
    } else S.wenden.m = eigen('wenden', 'hand', 'm', 0.6);
    // what goes quicker only after the router or the drum sander takes as long as by hand without it
    for (const id of ['schleifen', 'fein']) {
      const n = S[id].W.nach;
      if (n && !(n === 'cnc' ? cnc : TROMMEL.includes(S['planen-o'].weg))) S[id].m = eigen(id, 'hand', 'm', weg(NACH.get(id), 'hand').m * M.flaeche); // prettier-ignore
    }
    // ---- what each of them lets through on one day
    // (setting up once a day; on a short day one does not set up everything)
    const ruest = min(
        T * 0.6,
        schritte.reduce((n, z) => n + z.r, 0)
      ),
      hand = schritte.reduce((n, z) => n + z.m, 0);
    const grenzen = [];
    grenzen.push({ art: 'mensch', id: 'hand', name: 'deine Hände', kap: max(0, T - ruest) / max(0.5, hand) });
    for (const z of schritte) {
      if (!z.da || z.W.cnc || !z.a) continue;
      if (z.id === 'wenden') continue;
      const key = (z.W.mit.find(q => !/^(fert-wagen|ws-trockenregal)$/.test(q[0])) || [z.id])[0],
        q = jeMasch.get(key) || { min: 0, allein: true, ids: [] };
      q.min += z.a;
      q.allein = q.allein && !!z.W.allein;
      q.ids.push(z.id);
      jeMasch.set(key, q);
    }
    for (const [key, q] of jeMasch)
      grenzen.push({
        art: 'maschine',
        id: q.ids[0],
        ids: q.ids,
        name: masch(key) ? masch(key).name : NACH.get(q.ids[0]).name,
        kap: (q.allein ? T + min(TAG - T, 480) : T) / q.min,
      });
    // the router: attended it runs while one is there; with the arm on into the evening, as long as the magazine lasts
    if (cnc) {
      const tags = T / (cnc.min + cnc.steht);
      cnc.kap = cnc.arm ? tags + min(magazin, max(0, VOR.bis - T) / cnc.min) : tags;
      grenzen.push({ art: 'maschine', id: 'planen-o', ids: FRAES, name: 'die Fräse', kap: cnc.kap, cnc: true });
    }
    // places where boards wait: how long each board keeps one, in days; what is put in last stays there over night
    const tage = z => {
      if (z.w >= T) return ceil((z.w + 1) / TAG - 0.02);
      return 1 / (z.W.allein && z.w < 60 ? floor((T + 480) / (z.w + 10)) : floor(T / (z.w + 10)) + 1);
    };
    // a shelf, a trolley serves several steps at once: the gluing, the wetting and the oil share its places. There are as many of them as are needed
    const pools = new Map();
    for (const z of schritte) {
      if (!z.da || !z.w || !z.p) continue;
      z.kap = z.p / tage(z);
      const q = z.W.mit.find(e => REGALE.includes(e[0]));
      if (!q) {
        grenzen.push({ art: 'platz', id: z.id, name: z.name, kap: z.kap, p: z.p, w: z.w });
        continue;
      }
      const P = pools.get(q[0]) || { typ: q[0], p: z.p, tage: 0, ids: [], w: 0, id: z.id };
      P.tage += tage(z);
      P.ids.push(z.id);
      if (z.w > P.w) Object.assign(P, { w: z.w, id: z.id });
      pools.set(q[0], P);
    }
    const sonst = grenzen.reduce((k, g) => min(k, g.kap), Infinity),
      regale = {};
    for (const P of pools.values()) {
      const n = (regale[P.typ] = max(1, min(4, ceil((sonst * P.tage) / P.p - 0.03))));
      grenzen.push({
        art: 'platz',
        id: P.id,
        ids: P.ids,
        name: masch(P.typ) ? masch(P.typ).name : P.typ,
        kap: (n * P.p) / P.tage,
        p: n * P.p,
        w: P.w,
        n,
      });
    }
    grenzen.sort((a, b) => a.kap - b.kap);
    const proTag = grenzen[0].kap;
    // ---- money and power
    // (the machines run on a petrol generator, one after the other: Falko, 24.12.2026, 16:29. What it drinks: fert/fert_strom.js)
    const preis = E.liter == null ? VOR.liter : E.liter, // € for a litre of petrol
      kraft = FSTROM.brett({ schritte, cnc, preis }),
      kwh = kraft.kwh;
    // (the router's own cutters: planing goes with the faces, the rest with the way round)
    const teile = { leim: 0, oel: 0, schleif: 0, schnitt: cnc ? (0.9 * (M.flaeche + M.umfang)) / 2 : 0, karton: 0 };
    for (const z of schritte) teile[TEIL[z.id] || 'schnitt'] += z.vb;
    const vb = Object.values(teile).reduce((n, v) => n + v, 0);
    const L = maschinen(wege, B),
      eur = [0, 0];
    for (const q of L) if (regale[q.typ]) q.n = regale[q.typ];
    let platz = 0;
    for (const q of L) {
      const X = masch(q.typ);
      if (!X) continue;
      const t = X.technik(q.o),
        ms = X.masse(q.o);
      eur[0] += t.preis[0] * q.n;
      eur[1] += t.preis[1] * q.n;
      platz += ms.w * ms.d * q.n;
    }
    for (const z of schritte)
      if (z.da) {
        eur[0] += z.W.eur[0];
        eur[1] += z.W.eur[1];
      }
    // ---- groups for the picture: the narrowest of its steps, and the work in it
    const engste = ids => {
      let k = Infinity,
        von = null;
      for (const g of grenzen)
        if (g.art !== 'mensch' && (g.ids || [g.id]).some(i => ids.includes(i)) && g.kap < k) {
          k = g.kap;
          von = g;
        }
      const m = schritte.filter(z => ids.includes(z.id)).reduce((n, z) => n + z.m, 0),
        h = (T - ruest) / max(0.01, m);
      return { kap: min(k, h), von: k <= h ? von : { art: 'mensch', id: ids[0], name: 'Handarbeit', kap: h }, m };
    };
    const gruppen = GRUPPEN.map(g => {
      const ids = schritte.filter(z => z.g === g.id && z.da).map(z => z.id);
      return Object.assign({ id: g.id, name: g.name, kurz: g.kurz, ids }, ids.length ? engste(ids) : {});
    }).filter(g => g.ids.length);
    const warten = schritte.reduce((n, z) => n + z.w, 0);
    // setting up: all blanks of a block go through a step one after the other, so it is done once for a block – or once more for every further day the step takes
    const tageJe = z => {
        const min1 = z.W.cnc ? cnc.min + cnc.steht : max(z.m, z.a);
        return max(1, ceil((M.n * min1) / T - 0.1));
      },
      einrichten = schritte.reduce((n, z) => n + (z.r ? (z.r * tageJe(z)) / M.n : 0), 0);
    const minuten = hand + einrichten,
      eiche = M.P.preis / M.n, // € of oak in one board, without the delivery
      strom = kraft.eur,
      arbeit = (minuten / 60) * (E.satz == null ? VOR.satz : E.satz);
    return {
      B,
      block: M.P,
      wege,
      T,
      schritte,
      S,
      gruppen,
      grenzen,
      klemmt: grenzen[0],
      dann: grenzen.find(g => g.id !== grenzen[0].id) || null,
      proTag,
      hand,
      ruest,
      m: minuten,
      cnc,
      nein: cnc ? nein : '',
      warten,
      tage: ceil(schritte.reduce((n, z) => n + (z.w >= 480 ? ceil(z.w / TAG) : 0), 0) + 1),
      kwh,
      kraft, // { kwh, std, liter, eur, masch } of one board, all of it from the generator
      preis,
      // what one board costs: { eiche, vb: all that is used up, teile: { leim, oel, schleif, schnitt, karton } of it, strom: the generator's petrol, arbeit, alles }
      strom,
      kosten: { eiche, vb, teile, strom, arbeit, alles: eiche + vb + strom + arbeit },
      vb,
      maschinen: L,
      eur,
      platz,
    };
  }
  // what has to stand there for these ways: every machine once, with the largest options asked for
  function maschinen(wege, B) {
    const R = new Map();
    for (const s of SCHRITTE) {
      if (B && s.wenn && !s.wenn(B)) continue;
      const W = weg(s, wege[s.id]);
      for (const [typ, o] of W.mit) {
        const q = R.get(typ);
        if (!q) R.set(typ, { typ, o: Object.assign({}, o), n: 1, rang: s.id });
        else Object.assign(q.o, o);
      }
    }
    return [...R.values()];
  }
  // what is to be bought on top of what the other stage has
  function dazu(von, nach) {
    const key = q => q.typ + JSON.stringify(q.o),
      da = new Map(von.maschinen.map(q => [key(q), q.n])),
      eur = [0, 0],
      L = [];
    for (const q of nach.maschinen) {
      const n = q.n - (da.get(key(q)) || 0),
        X = masch(q.typ);
      if (n <= 0 || !X) continue;
      const p = X.technik(q.o).preis;
      L.push({ typ: q.typ, name: X.name, n, eur: [p[0] * n, p[1] * n] });
      eur[0] += p[0] * n;
      eur[1] += p[1] * n;
    }
    for (const z of nach.schritte)
      if (z.da && z.W.eur[1] && von.S[z.id].weg !== z.weg) {
        L.push({ typ: '', name: z.W.n, n: 1, eur: z.W.eur });
        eur[0] += z.W.eur[0];
        eur[1] += z.W.eur[1];
      }
    return { eur, L };
  }
  // from how many boards on `nach` pays against `von`: [at the low price, at the high one], null when it never does
  function lohnt(von, nach, E = {}) {
    const satz = E.satz == null ? VOR.satz : E.satz,
      d = dazu(von, nach),
      jeBrett = ((von.m - nach.m) / 60) * satz + (von.strom + von.vb + von.kosten.eiche - nach.strom - nach.vb - nach.kosten.eiche); // prettier-ignore
    return {
      eur: d.eur,
      L: d.L,
      jeBrett,
      minuten: von.m - nach.m,
      ab: jeBrett > 0.05 ? [ceil(d.eur[0] / jeBrett), ceil(d.eur[1] / jeBrett)] : null,
    };
  }
  // The router alone against today's shop: it takes over its six steps, after it one grit less is enough, everything else stays as it is.
  function allein(E = {}) {
    const von = stufe('heute', E),
      wege = Object.assign({}, STUFEN[0].wege, NEU.find(q => q.id === 'fraese').wege),
      nach = rechne(Object.assign({}, E, { wege }));
    return Object.assign(lohnt(von, nach, E), { von, nach });
  }
  const stufe = (id, E = {}) =>
    rechne(Object.assign({}, E, { wege: (STUFEN.find(s => s.id === id) || STUFEN[0]).wege }));
  // ---- the proposals, each for itself against the ways as they are now: put in where it is not, taken out where it is. Only those that still can change something ----
  function tipps(E = {}) {
    const satz = E.satz == null ? VOR.satz : E.satz,
      J = rechne(E),
      mit = w => rechne(Object.assign({}, E, { wege: Object.assign({}, J.wege, w) })),
      // (a way can take in another one: board after board, and a coarse belt on top)
      drin = (k, v) => J.wege[k] === v || (NACH.has(k) && (weg(NACH.get(k), J.wege[k]).auch || []).includes(v)),
      eins = t => {
        const alt = Object.assign(Object.fromEntries(Object.keys(t.wege).map(k => [k, STUFEN[0].wege[k]])), t.ohne),
          an = Object.entries(t.wege).every(([k, v]) => drin(k, v)),
          A = an ? mit(alt) : J, // without it
          N = an && Object.entries(t.wege).every(([k, v]) => J.wege[k] === v) ? J : mit(t.wege),
          minuten = A.m - N.m,
          holz = A.block.preis / A.block.n - N.block.preis / N.block.n, // € of oak a board
          jeBrett = (minuten / 60) * satz + holz + (A.strom + A.vb - N.strom - N.vb),
          eur = t.eur || dazu(A, N).eur;
        return {
          id: t.id,
          name: t.name,
          wie: t.wie || '',
          je: t.je || '',
          wege: an ? alt : t.wege, // what a click makes of it
          an,
          minuten,
          mehr: N.block.n - A.block.n, // boards out of one block
          holz,
          proTag: N.proTag - A.proTag,
          eur,
          ab: jeBrett > 0.05 ? eur.map(v => ceil(v / jeBrett)) : null,
        };
      },
      // a proposal is offered as long as the step goes as today or as one of the proposals has it
      frei = t =>
        Object.keys(t.wege).every(k =>
          NACH.has(k)
            ? J.S[k].da && (J.wege[k] === STUFEN[0].wege[k] || TIPPS.some(q => q.wege[k] === J.wege[k]))
            : TROMMEL.includes(J.wege['planen-o'])
        );
    return {
      J,
      da: TIPPS.filter(frei).map(eins),
      neu: J.cnc ? [] : NEU.map(eins).filter(q => q.minuten > 0.3 && q.ab),
    };
  }
  return {
    SCHRITTE,
    BEI,
    GRUPPEN,
    STUFEN,
    TIPPS,
    NEU,
    ANFANG,
    stand,
    VOR,
    FRAES,
    rechne,
    stufe,
    maschinen,
    dazu,
    lohnt,
    allein,
    tipps,
    schluessel,
    je,
    planen,
    TROMMEL,
    weg,
    masch,
    round,
  };
})();
if (typeof window !== 'undefined') window.FABLAUF = FABLAUF;
