// ===================== natur-fertigung 11: the chain from the panel to the parcel, reckoned (FABLAUF, pure) =====================
// Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden“. Eighteen steps, for each of them several ways – by hand, with a jig,
// with a machine, by itself (fert/fert_wege.js) – and what they cost: minutes of work, minutes of the machine, waiting, power, room, money. The answer to the question
// is not „the router“ but where it jams – and what the machines that are there can do better (Falko, 24.12.2026, 12:15).
//   FABLAUF.SCHRITTE          the steps with their ways            FABLAUF.STUFEN  five ready ways through all of them
//   FABLAUF.rechne(E)         E = { B, mass, wege, stunden, satz, liter, laden, magazin, zahlen, tempo, plan, gut, reicht } → { m, proTag, klemmt, schritte, gruppen, tage, kwh, kosten, … }
//   FABLAUF.stufe(id, E)      … for a ready stage       .lohnt(a, b)  from how many boards on b pays against a
//   FABLAUF.tipps(E)          { da, neu }: the proposals one by one – is it so already, minutes a board, more boards, price, after how many boards it is paid
//   FABLAUF.je(s, W, B)       what a way costs for one board: { m, a, w, p, e: its share of setting up }; B may carry plan, tempo, laden
//   FABLAUF.posten(J)         what one board costs, item by item, each with the sum behind it: [{ id, name, eur, wie }]
//   FABLAUF.planen(B)         hours at the drum sander for all the blanks of a block, today's way – what one can time oneself; E.plan: so many times as long it really takes
//   FABLAUF.maschinen(wege)   what has to stand there: [{ typ, o, n }]        .allein(E)  the router alone against today's shop: price, minutes, boards
// The router's minutes come from its program (FBAHN), everything else is ASSUMED (fert/fert_wege.js). Prices and sizes of the machines: WSMASCH, FERTIGUNG. One's own
// numbers go over all of them (E.zahlen, 'schleifen.hand.m': 18).
import { FBRETT } from './fert_brett.js';
import { FBAHN } from './fert_bahn.js';
import { FBLOCK } from './fert_block.js';
import { FPLATTE } from './fert_platten.js';
import { FWEGE } from './fert_wege.js';
import { FSTROM } from './fert_strom.js';
import { FERTIGUNG } from './fert_typen.js';
import { FZELLE } from './fert_mod_zelle.js';
import { WSMASCH } from '../gbau/gb_mehr_werkstatt.js';
export const FABLAUF = (() => {
  const { max, min, floor, ceil, round } = Math;
  const TAG = 1440;
  const { SCHRITTE, BEI, GRUPPEN, STUFEN, IDEE, PLATZ, NEBEN, TIPPS, IDEEN, NEU, ANFANG, stand } = FWEGE;
  const stufeVon = id => NEBEN.find(s => s.id === id) || STUFEN.find(s => s.id === id) || null;
  // V50: what goes together only. Both faces are planed in one go under the bridge of the routing place: one of them there, the other one, too. And after it the drums take its lanes away with 120
  // and 150 – a pass with 120 alone belongs to planing on the drum
  const passend = w => {
    if (w['planen-o'] !== 'bruecke' && w['planen-u'] !== 'bruecke') return w;
    const o = Object.assign({}, w, { 'planen-o': 'bruecke', 'planen-u': 'bruecke' });
    if (o.schleifen === 'trommel') o.schleifen = 'fein';
    return o;
  };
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
  // ---- how the work grows with the board (V37; Falko, 24.12.2026, 20:04: „Rechne akkurat“). Every number is one for the reference – a board of 50 × 30 × 3.5 cm, a block of
  // fourteen panels of 40 × 80 cm –, so all of these are 1 there
  const BAND = 1.8, // m a minute: the slowest feed of their drum sander (its data sheet: 1.8 to 7.3)
    WALZE = 640, // mm: so wide are its drums
    // one board alone goes through with its length and 20 cm more, then ten seconds for the walk round the machine
    zug = l => 0.16 + (l / 1000 + 0.2) / BAND,
    // all of a block: rows as wide as the drums, one behind the other, half a minute until the next pass begins
    reihe = (l, b, n) => (ceil(n / max(1, floor(WALZE / (b + 8)))) * (l / 1000 + 0.01)) / BAND + 0.5;
  // what is done at the block is shared by the boards that come out of it
  function mass(B, o) {
    const P = FBLOCK.plan(B, o),
      n = max(1, P.n),
      flaeche = (B.l * B.b) / 150000,
      umfang = (B.l + B.b) / 800;
    return {
      P,
      n,
      platte: P.platten / 14 / n,
      // a joint: half a minute to lay the panel into the corner, a minute to roll glue onto a third of a square metre
      fuge: (0.5 * P.fugen + (P.fugen * P.fuge) / 0.32) / 19.5 / n,
      // a cut: half of it is cranking, pushing back, taking off, the other half goes with the way through the block – a panel's breadth
      schnitt: (P.schnitte / n) * (0.5 + P.w / 800),
      flaeche,
      umfang,
      schliff: 0.65 * flaeche + 0.35 * umfang, // the sander: mostly the faces, but the edges as well
      stueck: 1,
      zug: zug(B.l) / zug(500),
      reihe: reihe(B.l, B.b, n) / n / (reihe(500, 300, 15) / 15),
      plan: B.plan || 1,
    };
  }
  const trommel = (s, W) => /^planen/.test(s.id) && TROMMEL.includes(W.k);
  const wieviel = (s, W, M) =>
    trommel(s, W) ? ((W.k === 'trommel' ? M.zug : M.reihe) * M.plan * M.P.mehr) / FBLOCK.SAEGE.mehr : M[s.je];
  // both sides of every blank, board after board as today
  function planen(B, laden) {
    const M = mass(FBRETT.ok(B), { laden });
    return (2 * weg(NACH.get('planen-o'), 'trommel').m * M.zug * M.n) / 60;
  }
  // ---- their own orders (December 2026): a bucket of 5 kg D3, a litre of linseed oil varnish (2.5 l for 29.95), a pair of belts for the drum sander, a disc (80 for 16.99); the
  // band of the saw as a builder's market has it
  const EIMER = 29.99,
    JE_L = 29.95 / 2.5,
    PAAR = 30,
    SCHEIBE = 16.99 / 80,
    SAEGEBAND = 56,
    SCHLIFF = 12; // € to have it sharpened
  // ---- how long it lasts (V38; Falko, 24.12.2026, 21:02: „Und du denkst, der Verbrauchsmaterialverbrauch ist realistisch inkl. Kosten?“). The first guesses were what a data
  // sheet says; these are set against what is really bought for the wood that is really sawn. Whoever knows better types his own (E.reicht, fert/fert_messen.js). All of them for
  // the middle board and its block: 20 boards, 4.16 m² of joints
  const REICHT = {
      leim: 1.4, // blocks for a bucket – a sixth of it goes into the joints, the rest dries up or stays in it
      oel: 0.45, // litres for a square metre of outside: two coats on end grain and what stays in the rag
      baender: 2, // blocks for a pair of belts
      scheiben: 2.9, // discs for a board
      saegeband: 3, // blocks for a band
      benzin: 1, // so many times what the generator is reckoned to drink
      tuch: 1.2, // € for the sponge (three of them 2.95 in a builder's market) and the cloth in a parcel
    },
    MITTE = { n: 20, fuge: 4.16, flaeche: (398 * 250) / 150000 };
  // what lies in every parcel (their shop says so): a bottle of 50 ml – 24 of them for 19.97 € –, the oil in it, a sanding sponge and a cloth (REICHT.tuch)
  const SET = { flasche: 19.97 / 24, oel: 0.05 * JE_L };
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
  function verbrauch(s, W, B, M, R = REICHT) {
    const block = (eur, n) => ((eur / n / MITTE.n) * M.flaeche) / MITTE.flaeche; // € of a board, of something that lasts for n blocks and wears with the face
    if (s.id === 'leimen') return (((EIMER / R.leim) * M.P.fugen * M.P.fuge) / MITTE.fuge + W.vb) / M.n;
    // (only a sharp band cuts so straight that a millimetre and a half is enough: every block one that comes from the grinder; it bears that five times – assumed, as is his price)
    if (s.id === 'saegen') return M.P.mehr <= 1.5 ? block(SAEGEBAND / 6 + SCHLIFF, 1) : block(SAEGEBAND, R.saegeband);
    if (s.id === 'verpacken') return max(0, W.vb - MITTEL) + karton(B);
    if (s.id === 'oelen') return W.oel * R.oel * (aussen(B.l, B.b, B.h) / 1e6) * JE_L;
    if (s.id === 'raeuchern') return (W.vb * aussen(B.l, B.b, B.h)) / aussen(500, 300, 35);
    // (the joiner asks for his half hour a block, whatever comes out of it; vb is for twenty boards)
    if (W.k === 'lohn') return (W.vb * 20) / M.n;
    if (W.band) return W.band * block(PAAR, R.baender) * (trommel(s, W) ? M.P.mehr / FBLOCK.SAEGE.mehr : 1);
    if (W.scheiben) return (W.scheiben * R.scheiben * SCHEIBE * M.flaeche) / MITTE.flaeche;
    return W.vb * (s.je === 'umfang' ? M.umfang * runden(s, B) : s.je === 'stueck' ? 1 : M.flaeche);
  }
  // (without the Swiss edge the small router goes round the board a second time, below; turning it over is half the handling)
  const runden = (s, B) => (s.runden ? s.runden(B) : 1);
  // so many times as long as estimated a step takes them, whichever way they do it (fert/fert_messen.js). What a machine does by itself has its own pace
  const tempo = (E, s, W) => (W.cnc || W.art === 'auto' ? 1 : (E.tempo && E.tempo[s.id]) || 1);
  // wege: all the ways – where several steps are done at one place they share its grips (W.genau, V50)
  function je(s, W, B, M = mass(B, Object.assign({}, W.plan, { laden: B.laden })), R = REICHT, wege = null) {
    const f = wieviel(s, W, M),
      um = runden(s, B),
      fix = W.fix || 0,
      t = tempo(B, s, W),
      G = (W.genau && W.genau(B, wege || { [s.id]: W.k })) || {
        m: (fix * (1 + um)) / 2 + (W.m - fix) * f * um,
        a: W.a * (s.je === 'stueck' ? 1 : f * um),
      };
    return {
      m: t * (G.m + (W.block || 0) / M.n + (s.plus ? s.plus(B, W, M) : 0)),
      a: t * G.a,
      e: (t * W.r * (trommel(s, W) ? M.plan : 1)) / M.n, // setting up, shared by the boards of the block
      w: W.w + (s.ruht && M ? s.ruht(W, M) : 0),
      p: W.p * (W.ganz ? M.n : 1),
      vb: verbrauch(s, W, B, M, R),
    };
  }
  const schluessel = (s, k, f) => `${s}.${k}.${f}`;
  const REGALE = ['ws-trockenregal', 'fert-wagen'];
  function rechne(E = {}) {
    const wege = passend(Object.assign({}, STUFEN[0].wege, E.wege || {})),
      B = FBLOCK.brett(FBRETT.ok(E.B || {}), wege), // (whole panels make it a few millimetres shorter)
      T = max(1, E.stunden || VOR.stunden) * 60,
      Z = E.zahlen || {},
      magazin = E.magazin || VOR.magazin,
      reicht = Object.assign({}, REICHT, E.reicht),
      // (the router's program is made for a blank 3 mm thicker)
      M = mass(
        Object.assign({}, B, { plan: E.plan }),
        Object.assign({}, weg(NACH.get('saegen'), wege.saegen).plan, {
          mehr: wege['planen-o'] === 'cnc' ? 0 : wege.zugabe,
          laden: E.laden, // where the panels come from: how long they are, what they cost (fert/fert_platten.js)
        })
      ),
      eigen = (s, k, f, v) => (Z[schluessel(s, k, f)] == null ? v : +Z[schluessel(s, k, f)]),
      // what the arm cannot serve – too heavy, too long, too thin – hands lay in, and the router waits for them again
      nein = wege.wenden === 'arm' ? FZELLE.kann(FBRETT.roh(B)) : '';
    const schritte = [],
      jeMasch = new Map(); // minutes per board on every machine that several steps share
    let cncSchritte = 0;
    for (const s of SCHRITTE) {
      const W = weg(s, wege[s.id]),
        da = !s.wenn || s.wenn(B),
        q = je(s, W, B, M, reicht, wege),
        t = tempo(E, s, W),
        z = {
          id: s.id,
          g: s.g,
          name: s.name,
          satz: s.satz,
          weg: W.k,
          W,
          da,
          // (V52: mehr: minutes a variant of a jig takes more or less than the one that is reckoned with, fert/fert_varianten.js)
          m: da ? max(0, eigen(s.id, W.k, 'm', q.m * t) + ((E.mehr && E.mehr[s.id + '.' + W.k]) || 0)) : 0,
          a: da ? eigen(s.id, W.k, 'a', q.a * t) : 0,
          // (what they timed or typed themselves is all of the step, setting up as well)
          t: t * (trommel(s, W) ? M.plan : 1),
          r: !da || (!W.cnc && Z[schluessel(s.id, W.k, 'm')] != null) ? 0 : W.r * t * (trommel(s, W) ? M.plan : 1),
          e: 0, // … shared by the boards of the block: see below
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
    // laying in, turning over: that is the router's table. At every other machine it is among the minutes of the step (V37: half a minute a board nobody could find or time)
    if (!cncSchritte) Object.assign(S.wenden, { da: false, m: 0, a: 0, r: 0, w: 0, vb: 0 });
    // the router: one program for all it does; what it leaves to other machines is taken out of the program's time
    let cnc = null;
    if (cncSchritte) {
      // (the radio probe spares the typing and costs its own way round the board)
      if (E.mass === 'taster' && (nein || S.wenden.weg !== 'arm')) S.wenden.m = max(0, S.wenden.m - 0.3);
      const P = programm(B, E.mass === 'taster' ? 'taster' : 'tippen', S.format.W.cnc);
      let sek = P.maschine;
      for (const id of FRAES)
        if (id !== 'format' && !S[id].W.cnc) for (const q of P.schritte) if (PFAD[id].test(q.id)) sek -= q.t;
      // V52: a small router goes slower and has its tools changed by hand. E.klein: { mal: so many times the minutes, hand: minutes a board at it more }
      const mal = (E.klein && E.klein.mal) || 1;
      if (E.klein) S.wenden.m += E.klein.hand || 0;
      const min1 = eigen('fraese', 'cnc', 'a', max(3, sek / 60) * mal) + S.wenden.a,
        arm = S.wenden.weg === 'arm' && !nein;
      // there is one place on its table: while hands lay in, turn over and take out, it stands still
      cnc = { min: min1, arm, steht: arm ? 0 : S.wenden.m };
      // shown at the steps: the program's minutes where they are spent
      for (const id of FRAES)
        if (S[id].W.cnc && S[id].da) {
          const t = P.schritte.filter(q => PFAD[id].test(q.id)).reduce((n, q) => n + q.t, 0);
          S[id].a = (t / 60) * mal;
          S[id].m = 0;
        }
      // (V52: who only stands beside it and looks on gives it all of its minutes)
      if (E.zusehen && !arm) S[FRAES.find(id => S[id].W.cnc && S[id].da)].m += min1;
    }
    // what goes quicker only after the router, the drum sander, or once the drums have made it smooth, takes as long as by hand without it
    for (const id of ['schleifen', 'fein']) {
      const n = S[id].W.nach;
      if (n && !(n === 'cnc' ? cnc : n === 'fein' ? S.schleifen.weg === 'fein' : TROMMEL.includes(S['planen-o'].weg))) S[id].m = eigen(id, 'hand', 'm', je(NACH.get(id), weg(NACH.get(id), 'hand'), B, M).m * tempo(E, NACH.get(id), S[id].W)); // prettier-ignore
    }
    // V47: the sides were sanded and the corners rounded while it was still one block: of what one sands at every board (a third of it goes round the edges, `schliff`) that is left out
    // with 120, and half of it with the finer grits; „von Hand nur die Kanten“ is hardly anything then
    if (S.format.W.seiten)
      for (const [id, teil] of [
        ['schleifen', 1],
        ['fein', 0.5],
      ]) {
        const z = S[id],
          W = z.W;
        if (Z[schluessel(id, W.k, 'm')] != null || W.art === 'auto' || W.k === 'breitband' || !z.da) continue;
        const rand = /^(trommel|fein)$/.test(W.k) && id === 'schleifen' ? 0.6 * M.schliff : 0.35 * M.umfang * teil;
        z.m = max((W.fix || 0) * z.t, z.m - (W.m - (W.fix || 0)) * rand * z.t);
      }
    // setting up: all blanks of a block go through a step one after the other, so it is done once for a block – or once more for every further day the step takes
    const tageJe = z => {
      const min1 = z.W.cnc ? cnc.min + cnc.steht : max(z.m, z.a) / z.t;
      return max(1, ceil((M.n * min1) / T - 0.1));
    };
    for (const z of schritte) z.e = z.r ? (z.r * tageJe(z)) / M.n : 0;
    // what goes wrong is paid by the good ones: all but its parcel (E.gut: the share of a block's boards that are good – they count them, fert/fert_messen.js)
    const schwund = 1 / max(0.2, min(1, E.gut || 1));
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
      kraft = FSTROM.brett({ schritte, cnc, preis, durst: reicht.benzin }),
      kwh = kraft.kwh;
    // (the router's own cutters: planing goes with the faces, the rest with the way round)
    const teile = { leim: 0, oel: 0, schleif: 0, schnitt: cnc ? (0.9 * (M.flaeche + M.umfang)) / 2 : 0, karton: 0, set: SET.flasche + SET.oel + reicht.tuch }; // prettier-ignore
    for (const z of schritte) teile[(z.weg !== 'bruecke' && TEIL[z.id]) || 'schnitt'] += z.vb;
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
      // (its minutes with setting up and with what goes wrong: so the groups add up to the minutes of a board)
      const L = schritte.filter(z => ids.includes(z.id)),
        h = (T - ruest) / max(0.01, L.reduce((n, z) => n + z.m, 0)), // prettier-ignore
        m = L.reduce((n, z) => n + z.m + z.e, 0) * schwund;
      return { kap: min(k, h), von: k <= h ? von : { art: 'mensch', id: ids[0], name: 'Handarbeit', kap: h }, m };
    };
    const gruppen = GRUPPEN.map(g => {
      const ids = schritte.filter(z => z.g === g.id && z.da).map(z => z.id);
      return Object.assign({ id: g.id, name: g.name, kurz: g.kurz, ids }, ids.length ? engste(ids) : {});
    }).filter(g => g.ids.length);
    const warten = schritte.reduce((n, z) => n + z.w, 0);
    const minuten = schritte.reduce((n, z) => n + z.m + z.e, 0) * schwund,
      eiche = (M.P.preis / M.n) * schwund, // € of oak in one board
      lieferung = (FPLATTE.fracht(M.P.kauf) / M.n) * schwund, // … and of the carrier, a block an order
      strom = kraft.eur * schwund,
      arbeit = (minuten / 60) * (E.satz == null ? VOR.satz : E.satz);
    if (schwund > 1) for (const k of ['leim', 'oel', 'schleif', 'schnitt']) teile[k] *= schwund;
    const vb = Object.values(teile).reduce((n, v) => n + v, 0);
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
      hand, // minutes at the steps themselves, without setting up
      ruest,
      schwund,
      m: minuten, // all of it: Σ (m + e) of the steps, times schwund
      cnc,
      nein: cnc ? nein : '',
      warten,
      tage: ceil(schritte.reduce((n, z) => n + (z.w >= 480 ? ceil(z.w / TAG) : 0), 0) + 1),
      kwh,
      kraft, // { kwh, std, liter, eur, masch } of one board, all of it from the generator
      preis,
      durst: reicht.benzin,
      reicht, // how long things last: REICHT with their own numbers over it
      // what one board costs: { eiche, lieferung, vb: all that is used up, teile: { leim, oel, schleif, schnitt, karton, set } of it, strom: the generator's petrol, arbeit, alles }
      strom,
      kosten: { eiche, lieferung, vb, teile, strom, arbeit, alles: eiche + lieferung + vb + strom + arbeit },
      vb,
      maschinen: L,
      eur,
      platz,
    };
  }
  // what has to stand there for these ways: every machine once, with the largest options asked for
  function maschinen(wege, B) {
    const R = new Map();
    // (V58: whole panels: the slices go over the table saw, whatever trims the boards)
    const P9 = B && B.ganz ? FBLOCK.plan(B) : null;
    if (P9 && P9.teil) R.set('ws-tischkreissaege', { typ: 'ws-tischkreissaege', o: {}, n: 1, rang: 'saegen' });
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
      // (what is added to a thing that is there costs only the difference)
      const alt = X.zubau && von.maschinen.find(v => v.typ === q.typ),
        p = X.technik(q.o).preis.map((v, i) => (alt ? max(0, v - X.technik(alt.o).preis[i]) : v));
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
  function lohnt(von, nach) {
    const d = dazu(von, nach),
      jeBrett = von.kosten.alles - nach.kosten.alles;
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
    return Object.assign(lohnt(von, nach), { von, nach });
  }
  const stufe = (id, E = {}) => rechne(Object.assign({}, E, { wege: (stufeVon(id) || STUFEN[0]).wege }));
  // ---- the proposals, each for itself against the ways as they are now: put in where it is not, taken out where it is. Only those that still can change something ----
  function tipps(E = {}) {
    const J = rechne(E),
      mit = w => rechne(Object.assign({}, E, { wege: Object.assign({}, J.wege, w) })),
      // (a way can take in another one: board after board, and a coarse belt on top)
      drin = (k, v) =>
        J.wege[k] === v ||
        (k === 'zugabe' && J.wege[k] < v) ||
        (NACH.has(k) && (weg(NACH.get(k), J.wege[k]).auch || []).includes(v)),
      eins = t => {
        const alt = Object.assign(Object.fromEntries(Object.keys(t.wege).map(k => [k, STUFEN[0].wege[k]])), t.ohne),
          an = Object.entries(t.wege).every(([k, v]) => drin(k, v)),
          A = an ? mit(alt) : J, // without it
          N = an && Object.entries(t.wege).every(([k, v]) => J.wege[k] === v) ? J : mit(t.wege),
          minuten = A.m - N.m,
          holz = A.block.preis / A.block.n - N.block.preis / N.block.n, // € of oak a board
          jeBrett = A.kosten.alles - N.kosten.alles,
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
            ? J.S[k].da && (J.wege[k] === STUFEN[0].wege[k] || [...TIPPS, ...IDEEN].some(q => q.wege[k] === J.wege[k]))
            : TROMMEL.includes(J.wege['planen-o'])
        );
    return {
      J,
      da: TIPPS.filter(frei).map(eins),
      ideen: IDEEN.filter(frei).map(eins),
      neu: J.cnc ? [] : NEU.map(eins).filter(q => q.minuten > 0.3 && q.ab),
    };
  }
  // ---- the items one by one, each with the sum behind it: whoever doubts a number can do it again (V37)
  const cent = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n });
  function posten(J) {
    const P = J.block,
      K = P.kauf,
      { eiche, lieferung, teile: T, strom } = J.kosten,
      B = J.B,
      n = `${P.n} Bretter`,
      ml = (aussen(B.l, B.b, B.h) / 1e6) * J.reicht.oel * J.S.oelen.W.oel * 1000,
      scheiben = ['schleifen', 'fein'].reduce((m, id) => m + (J.S[id].W.scheiben ? J.S[id].vb : 0), 0),
      rauch = J.S.raeuchern.da,
      // (what is nothing is not named)
      reihe = L =>
        L.filter(q => q[1] > 0.004)
          .map(([t, v]) => `${t} ${cent(v)} €`)
          .join(', ');
    return [
      { id: 'eiche', name: 'Eiche', eur: eiche, wie: `${P.platten} ${K.stueck > 1 ? `Stücke aus Platten zu ${cent(K.P.eur)} €, je ${K.stueck}` : `Platten zu ${cent(K.eur)} €`}, geteilt durch ${n}` }, // prettier-ignore
      { id: 'lieferung', name: 'Lieferung', eur: lieferung, wie: `${cent(FPLATTE.fracht(K))} € für einen Block, geteilt durch ${n}` }, // prettier-ignore
      { id: 'leim', name: rauch ? 'Leim, Öl, Salmiakgeist' : 'Leim und Öl', eur: T.leim + T.oel, wie: reihe([['Leim', T.leim], [`${zahl(ml)} ml Öl`, J.S.oelen.vb], ['Salmiakgeist', J.S.raeuchern.vb]]) }, // prettier-ignore
      { id: 'schleif', name: 'Schleifmittel', eur: T.schleif, wie: reihe([['Bänder', T.schleif - scheiben], ['Scheiben', scheiben]]) }, // prettier-ignore
      { id: 'schnitt', name: 'Fräser und Sägebänder', eur: T.schnitt, wie: `davon das Sägeband ${cent(J.S.saegen.vb)} €` }, // prettier-ignore
      { id: 'karton', name: 'Karton und Papier', eur: T.karton, wie: reihe([['Karton', karton(B)], ['Papier und Klebeband', T.karton - karton(B)]]) }, // prettier-ignore
      { id: 'set', name: 'Pflegeset', eur: T.set, wie: reihe([['Flasche', SET.flasche], ['50 ml Öl', SET.oel], ['Schwamm und Tuch', J.reicht.tuch]]) }, // prettier-ignore
      { id: 'strom', name: 'Benzin für den Strom', eur: strom, wie: `${zahl(J.kraft.liter, 2)} Liter zu ${cent(J.preis)} €` }, // prettier-ignore
    ].filter(q => q.id !== 'lieferung' || q.eur > 0.004);
  }
  return {
    SCHRITTE,
    BEI,
    GRUPPEN,
    STUFEN,
    IDEE,
    GANZ: FWEGE.GANZ,
    mitPlatte: FWEGE.mitPlatte,
    PLATZ,
    NEBEN,
    stufeVon,
    passend,
    TIPPS,
    IDEEN,
    NEU,
    ANFANG,
    stand,
    VOR,
    EIMER, // € for 5 kg of glue
    REICHT,
    MITTE,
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
    posten,
    planen,
    TROMMEL,
    weg,
    masch,
    round,
  };
})();
if (typeof window !== 'undefined') window.FABLAUF = FABLAUF;
