// ===================== natur-gaeste 1: guests in the garden – who comes, where they walk, what they do (GBGAESTE, pure) =====================
// Falko, 22.12.2026: „Gäste und Gartenfest – bis zwölf Leute kommen, nehmen deine Wege, sitzen, grillen. Du siehst, ob Platz und Wege reichen.“ and 23.12.:
// „realistische Simulationen bei typischen Partys wie Toilettenbedarfe, Essen mitbringen, kochen, grillen, Lagerfeuer, Musik, parken, anreisen, abreisen, übernachten“.
// A party is worked out here without a page and without three.js (viz3/test/unit/natur_gaeste*.test.mjs): the garden as a grid (gb_gaeste_netz.js), the guests as
// people of 40 cm who arrive by car, bicycle or on foot (gb_gaeste_anreise.js), carry in what they bring, look for a way, give way, queue, sit, stand together, eat, need
// a toilet, light the grill and the fire, take part in what is on (gb_gaeste_programm.js), sleep in tents and go home. gg/gg_gaeste.js reads the garden, calls
// takt(dt) and shows them; gb_gaeste_regeln.js says afterwards what the garden lacks.
//   GBGAESTE.gaeste(fest, n, k, { nachbarn })   who comes: [{ i, fig, name, g, h, alter, kind, gruppe, bringt }]
//   GBGAESTE.fest(N, { fest, n, k, P0, dunkel, hell, nachbarn, schauer })  → F: F.takt(dt) one step · F.G the guests { x, y, az, v, zust, tun, pose, … } · F.min the
//                                  time of day in minutes (past midnight: over 1440) · F.ende all have left · F.mess what was measured on the way · F.E what happened
//                                  · F.M the moment that is on · F.mach(id) starts one now · F.wirt = { x, y, v } the host, if he is in the garden himself
//   GBGAESTE.durch(F, min)         the whole party at once, or up to a minute (0.1 s steps) → F
// Metres, x east, y north; az compass degrees (0 north, 90 east) of where somebody looks. The same k: the same party.
import { GBGAFESTE } from './gb_gaeste_feste.js';
import { GBGANETZ as NZ } from './gb_gaeste_netz.js';
import { GBGAANREISE as AN } from './gb_gaeste_anreise.js';
import { GBGAPROG as PR } from './gb_gaeste_programm.js';
export const GBGAESTE = (() => {
  const NAH = 0.46, // two people never closer than this …
    ENG = 0.33, // … but when one squeezes past sideways
    KNAPP = 0.12,
    HEIM = ['gehen', 'einsteigen'],
    LUECKE = 0.345, // between two in a queue there is just room for one
    TAKT = 0.75; // minutes of the party in a second one watches
  const { Z, LEIB, RAD, clamp, azVon, dreh, inP, zumRand, zurLinie, kasten, netz, nahe, pfad, gerade } = NZ;
  const wuerfel = k => {
    let a = (Math.imul((k | 0) + 1, 2654435761) ^ 0x5bd1e995) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const { FESTE, ZAHLEN, FIGUREN, KINDER, NACHBARN } = GBGAFESTE;
  // what one has in the glass
  const GETRAENK = { kaffee: 'tasse', offen: 'tasse', kinder: 'tasse', grill: 'bier', geburtstag: 'wein', wein: 'wein', film: 'limo', gluehwein: 'becher', nacht: 'bier' }; // prettier-ignore
  const TELLER = { kaffee: 'kuchen', offen: 'kuchen', kinder: 'kuchen', grill: 'salat', geburtstag: 'kuchen', wein: 'kaese', film: 'popcorn', gluehwein: 'keks', nacht: 'salat' }; // prettier-ignore
  const kinderZahl = (fest, n) =>
    fest === 'kinder'
      ? Math.min(KINDER.length, Math.max(1, Math.round(n * 0.5)))
      : ['wein', 'film'].includes(fest) || n < 8
        ? 0
        : n < 12
          ? 1
          : 2;
  // who comes: o.nachbarn – Hubert and Ronald come over too (they are guests number n + 1 and n + 2)
  function gaeste(fest, n, k = 1, o = {}) {
    const R = wuerfel(k * 7 + n),
      D = FESTE[fest] || FESTE.kaffee,
      nk = kinderZahl(fest, n),
      F = D.winter ? FIGUREN.filter(q => q.warm) : FIGUREN,
      ab = Math.floor(R() * F.length),
      L = [];
    for (let i = 0; i < n - nk; i++) L.push(Object.assign({ kind: false }, F[(ab + i) % F.length]));
    for (let i = 0; i < nk; i++) L.push(Object.assign({ kind: true }, KINDER[i]));
    // small groups: two or three who come together, a child always with a grown-up
    const E = L.filter(q => !q.kind),
      K = L.filter(q => q.kind),
      out = [];
    let gr = 0;
    while (E.length) {
      const m = D.einzeln ? 1 + (R() < 0.6) : R() < 0.25 ? 1 : R() < 0.8 ? 2 : 3;
      for (const q of E.splice(0, Math.min(E.length, m))) out.push(Object.assign(q, { gruppe: gr }));
      gr++;
    }
    K.forEach((q, i) => out.push(Object.assign(q, { gruppe: i % gr })));
    out.sort((a, b) => a.gruppe - b.gruppe);
    if (o.nachbarn) for (const q of NACHBARN) out.push(Object.assign({ kind: false, gruppe: gr }, q));
    // each group brings something, the first of it carries it in
    let bei = 0;
    out.forEach((q, i) => {
      q.i = i;
      q.bringt = !i || out[i - 1].gruppe !== q.gruppe ? D.bringt[bei++ % D.bringt.length] || null : null;
    });
    if (fest === 'geburtstag') out[0].star = true;
    if (fest === 'kinder') (out.find(q => q.kind) || out[0]).star = true;
    return out;
  }

  // ---------------------------------------------------------------- the party ----------------------------------------------------------------
  const RUNDE = 5, // places in a circle of people who stand and talk
    RR = 0.86; // its radius
  function fest(N, o = {}) {
    if (N.marken) N.marken.E.length = 0; // (the same party on the same grid goes the same way)
    const art = FESTE[o.fest] ? o.fest : 'kaffee',
      D = FESTE[art],
      n0 = clamp(Math.round(o.n || 4), 1, 12),
      R = wuerfel((o.k || 1) * 31 + n0),
      zuf = (a, b) => a + (b - a) * R(),
      wahl = L => L[Math.floor(R() * L.length)],
      W = N.W,
      P0 = o.P0 || {},
      St = W.strasse || null,
      tor = W.zugang[0],
      her = (St && St.fuss) || W.fuss || tor, // where those on foot come from
      hof = W.zugang[W.zugang.length - 1],
      dauer = D.bis - D.von,
      abend = (D.bett || D.bis) - D.von; // (a party over night: its first evening)
    for (const s of N.sitze) {
      s.wer = null;
      s.mal = 0;
    }
    for (const q of N.orte) q.mal = q.wer = 0;
    const mess = {
      weg: W.wege.map(() => ({ mal: 0, eng: 0, orte: [] })),
      platz: W.plaetze.map(() => 0),
      stau: new Map(), // cell of 1 m → seconds somebody could not go on
      schlange: { max: 0, s: 0, mal: 0 },
      sitz: { max: 0, ohne: 0, ohneWer: new Set() },
      runden: [],
      reden: 0, // seconds of talking, all together (for the noise)
      toben: 0, // seconds of children running about
      weite: 0,
      kommt: 0,
      geht: 0,
      klo: { mal: 0, busch: 0, haus: 0, ohne: 0, kinder: 0, s: 0, max: 0, weit: 0 },
      grill: { erste: 0, letzte: 0, portionen: 0, gewartet: 0, wer: new Set() },
      kueche: { mal: 0, weit: 0 },
      parken: { autos: 0, ohne: 0 },
      bett: { zelt: 0, haus: 0, sofa: 0, auto: 0, ohne: 0 },
      moment: {}, // id → { name, ging, grund }
      regen: null,
    };
    const F = {
      art,
      D,
      N,
      P0,
      mess,
      k: o.k || 1,
      n: n0,
      min: D.von - 4,
      s: 0,
      nr: 0, // prettier-ignore
      G: [],
      E: [], // what happened (for the ear and the eye): { art, x, y, … }
      runden: [],
      ende: false,
      tisch: null,
      grill: null,
      ausgabe: null, // where one gets one's sausage
      klos: [],
      grillt: null, // who stands at the grill (or stirs the kettle)
      topf: 0, // how far the kettle is, 0 … 1
      kohle: { zust: 'kalt', min: 0, platz: Math.max(6, (W.grill && W.grill.rost) || 10) }, // 'kalt' → 'an' (flames) → 'glut' → 'aus'
      rost: [], // what lies on it: { art, min, dreh }
      fertig: 0,
      soll: 0,
      bitteAb: 0, // seconds: when somebody is next asked to help himself
      auftisch: (D.haus || []).map(was => ({ was, wer: -1, s: 0 })), // what is on the table, in the order it came there
      gaben: 0,
      feuerAn: false,
      kueche: null,
      zelte: (P0.zelte || []).map(z => ({ x: z.x, y: z.y, az: z.az, auf: 0, da: false, bringer: null })),
      M: null,
      programm: D.prog.filter(q => n0 >= (PR.AB[q[1]] || 1)).map(q => ({ min: q[0], id: q[1], name: q[2], war: false })), // prettier-ignore
      dunkel: o.dunkel || 21.6 * 60, // when it gets dark, minutes
      hell: 1440 + (o.hell || 5 * 60),
      eile: 1, // how fast the clock goes: 1 the usual, 30 at night
      kommen: !D.einzeln, // the first ones are on their way
      regen: false,
      wirt: null,
      wespe: null,
    };
    if (o.schauer) F.programm.push({ min: o.schauer, id: 'schauer', name: 'Regenschauer', war: false });
    F.programm.sort((a, b) => a.min - b.min);
    const istDunkel = () => F.min > F.dunkel && F.min < F.hell;
    // ---- something people queue at: { x, y, az } the place in front of it, looking at it
    const station = (q, art) => {
      if (!q) return null;
      const v = q.vor || 0.75,
        p = nahe(N, q.x - Math.sin(q.yaw * RAD) * v, q.y - Math.cos(q.yaw * RAD) * v, 1.6);
      if (!p) return null;
      // the queue: the direction in which the most people find a place one behind the other
      let best = [];
      for (let w = 0; w < 24; w++) {
        const a = q.yaw + 180 + (w % 2 ? -1 : 1) * Math.ceil(w / 2) * 15,
          L = [];
        for (let i = 1; i <= 7; i++) {
          const x = p[0] + Math.sin(a * RAD) * 0.72 * i,
            y = p[1] + Math.cos(a * RAD) * 0.72 * i,
            c = N.zelle(x, y);
          if (c < 0 || !N.gut[c] || N.weg[c] >= 0) break;
          L.push([x, y]);
        }
        if (L.length > best.length) best = L;
      }
      return { art, x: p[0], y: p[1], q, az: azVon(q.x - p[0], q.y - p[1]), platz: [p, ...best], L: [], drin: null, mal: 0 }; // prettier-ignore
    };
    F.tisch = station(W.tisch, 'tisch');
    F.klos = (W.klos || []).map(q => station(q, 'klo')).filter(Boolean);
    if (D.grill && W.grill) {
      F.grill = station(W.grill, 'grill');
      // the sausages are handed out beside it, not where the one at the grill stands
      if (F.grill)
        F.ausgabe = [90, -90, 180, 135, -135]
          .map(w => station({ x: W.grill.x, y: W.grill.y, yaw: W.grill.yaw + w, vor: 0.95 }, 'wurst'))
          .filter(s => s && Math.hypot(s.x - F.grill.x, s.y - F.grill.y) > 0.75)
          .sort((a, b) => b.platz.length - a.platz.length)[0];
    }
    if (W.haus && !W.haus.zuP) W.haus.zuP = nahe(N, W.haus.x, W.haus.y, 2.2);
    const haus = W.haus && W.haus.zuP ? W.haus : null;
    // ---- the guests
    const G = gaeste(art, n0, F.k, o),
      gruppen = 1 + Math.max(...G.map(q => q.gruppe));
    F.n = G.length;
    // the last group stays to the end, the others leave one after the other
    const geh = Array.from({ length: gruppen }, (_, i) => D.bis - 10 - ((gruppen - 1 - i) / gruppen) * Math.min(80, dauer * 0.2)), // prettier-ignore
      reihe = Array.from({ length: gruppen }, (_, i) => i);
    for (let i = gruppen - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [reihe[i], reihe[j]] = [reihe[j], reihe[i]];
    }
    // (whoever's birthday it is does not leave first)
    if (G[0].star && reihe[0] !== gruppen - 1) reihe[reihe.indexOf(gruppen - 1)] = reihe[0];
    if (G[0].star) reihe[0] = gruppen - 1;
    const bleibt = G.map(() => 0);
    for (const q of G) {
      const mit = F.G.filter(p => p.gruppe === q.gruppe),
        ab = D.einzeln
          ? D.von - 2 + (q.gruppe / gruppen) * dauer * 0.5 + mit.length * 0.9
          : D.von - 3 + q.gruppe * Math.min(5, 22 / gruppen) + mit.length * 0.5;
      if (!mit.length) bleibt[q.gruppe] = zuf(70, 110);
      F.G.push(
        Object.assign(q, {
          x: tor[0],
          y: tor[1],
          az: 180,
          v: 0,
          vx: 0,
          vy: 0,
          tempo: q.kind ? zuf(1.25, 1.45) : q.alter > 60 ? zuf(0.85, 0.98) : zuf(1.05, 1.25),
          zust: 'draussen',
          ab,
          heim: D.einzeln ? Math.min(D.bis - 4, ab + bleibt[q.gruppe]) : geh[reihe[q.gruppe]],
          tun: null, // what he is about: { art, … }
          dann: null, // called for something: that comes next
          pose: null,
          pt: 0, // since when, seconds
          drin: null, // 'auto' | 'zelt' | 'haus' | 'klo' | 'busch': not to be seen
          pfad: null,
          pi: 0,
          t: 0,
          stau: 0,
          warten: 0,
          satt: false,
          frueh: false, // has had his breakfast
          hoch: false, // is on his feet from a seat: the place in front of it is his
          harrt: 0, // seconds he waits for that place
          teller: null, // what is on the plate
          glas: null, // what is in the glass
          traegt: q.bringt,
          hunger: D.grill ? (q.kind ? 1 : 2) : 0,
          blase: ab + (q.kind ? zuf(65, 100) : zuf(75, 125)),
          begruesst: false,
          winkte: false,
          redet: false,
          rennt: false,
          gesehen: new Set(),
          letztes: '',
          aufWeg: -1,
        })
      );
    }
    F.soll = F.grill ? F.G.reduce((s, a) => s + a.hunger, 0) : 0;
    const da = a => !a.drin && a.zust !== 'draussen' && a.zust !== 'weg' && a.zust !== 'faehrt';
    const steht = a => a.v < 0.05;
    const pose = (a, p) => {
      if (a.pose !== p) {
        a.pose = p;
        a.pt = F.s;
      }
    };
    const wort = (a, anlass, m) => {
      if (a) F.E.push(Object.assign({ art: 'wort', wer: a.i, x: a.x, y: a.y, anlass }, m));
    };
    const lachen = (L, m) => {
      for (const a of L.slice().sort(() => R() - 0.5).slice(0, m)) F.E.push({ art: 'lachen', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i }); // prettier-ignore
    };
    const getraenk = a => (a.kind ? 'saft' : GETRAENK[art]);
    const platzFrei0 = (x, y, a, r) =>
      F.G.every(b => b === a || !da(b) || Math.hypot(b.x - x, b.y - y) >= r) &&
      !(F.wirt && Math.hypot(F.wirt.x - x, F.wirt.y - y) < r);
    // … nor on its way there
    const platzFrei = (x, y, a, r) =>
      F.G.every(b => {
        if (b === a || !da(b)) return true;
        const T = b.dann || b.tun;
        return Math.hypot((T && T.ziel ? T.ziel[0] : b.x) - x, (T && T.ziel ? T.ziel[1] : b.y) - y) >= r;
      }) && !(F.wirt && Math.hypot(F.wirt.x - x, F.wirt.y - y) < r);
    // ---------------- where to stand together ----------------
    function neueRunde(a) {
      // near where the others are: the table, the seats, the grill, the fire – not on a path
      const um = [];
      if (F.tisch) um.push(F.tisch);
      for (const s of N.sitze) if (s.wer !== null) um.push(s);
      if (F.grillt !== null && F.G[F.grillt].zust === 'grillt') um.push(F.G[F.grillt]);
      if (F.feuerAn && P0.feuer) for (let i = 0; i < (D.winter ? 9 : 3); i++) um.push(P0.feuer);
      for (const q of N.orte) if (q.schoen) um.push(q);
      if (!um.length) um.push(a);
      for (let v = 0; v < 14; v++) {
        const u = wahl(um),
          w = R() * 360,
          r = zuf(2, 4.5),
          x = u.x + Math.sin(w * RAD) * r,
          y = u.y + Math.cos(w * RAD) * r,
          c = N.zelle(x, y);
        if (c < 0 || !N.gut[c] || N.aussen[c] || N.weg[c] >= 0 || N.frei[c] < 0.9) continue;
        if (F.runden.some(q => Math.hypot(q.x - x, q.y - y) < 2.6)) continue;
        if ([F.tisch, F.ausgabe, ...F.klos].some(S => S && S.platz.some(p => Math.hypot(p[0] - x, p[1] - y) < 1.5)))
          continue;
        const Q = { x, y, w: R() * 360, L: Array(RUNDE).fill(null) };
        Q.p = Q.L.map((_, i) => {
          const b = Q.w + i * 72,
            p = [x + Math.sin(b * RAD) * RR, y + Math.cos(b * RAD) * RR],
            z = N.zelle(p[0], p[1]);
          return z >= 0 && N.gut[z] ? p : null;
        });
        if (Q.p.filter(Boolean).length < 3) continue;
        F.runden.push(Q);
        mess.runden.push([x, y]);
        return Q;
      }
      return null;
    }
    const nb = (Q, i) => (Q.L[(i + 1) % RUNDE] !== null) + (Q.L[(i + RUNDE - 1) % RUNDE] !== null);
    function rundePlatz(Q) {
      // beside somebody who stands there already
      const frei = Q.L.map((v, i) => (v === null && Q.p[i] ? i : -1)).filter(i => i >= 0);
      return frei.sort((a, b) => nb(Q, b) - nb(Q, a))[0] ?? -1;
    }
    // ---------------- what next ----------------
    function sitzFuer(a, spiel = false) {
      let best = null,
        bw = -1e9;
      const spaet = F.min > F.dunkel - 25;
      for (const s of N.sitze) {
        if (s.wer !== null || (s.art === 'schaukeln') !== spiel || s.art === 'baden' || s.nur) continue;
        if (s.art === 'boden' && ((!F.feuerAn && !s.decke) || a.alter > 60)) continue;
        let w = -Math.hypot(s.x - a.x, s.y - a.y) * 0.12 + R() * 2;
        for (const q of N.sitze) if (q.wer !== null && q.gr === s.gr) w += F.G[q.wer].gruppe === a.gruppe ? 2.2 : 1.3;
        if (s.art === 'liegen') w -= a.teller ? 9 : 1.5;
        if (s.art === 'boden') w -= a.teller ? 4 : 0.4;
        if (s.feuer && (spaet || F.feuerAn)) w += 2.5;
        if (s.innen) w -= 2;
        if (w > bw) {
          bw = w;
          best = s;
        }
      }
      return best;
    }
    // at the table, but not where the queue stands
    const tischPlatz = (a, r = 1.15) => {
      const T = F.tisch;
      if (!T) return null;
      for (const w of [0, 90, -90, 45, -45]) {
        const g = (T.q.yaw + w + zuf(-15, 15)) * RAD,
          p = nahe(N, T.q.x + Math.sin(g) * r, T.q.y + Math.cos(g) * r, 0.8, (x, y) => platzFrei(x, y, a, 0.6) && T.platz.every(q => Math.hypot(q[0] - x, q[1] - y) > 0.5)); // prettier-ignore
        if (p) return p;
      }
      return nahe(N, T.x, T.y, 2, (x, y) => platzFrei(x, y, a, 0.5));
    };
    const einTun = {
      // in through the gate and say hello – to the host, if he is there himself
      gruss(a) {
        const w = F.wirt && Math.hypot(F.wirt.x - hof[0], F.wirt.y - hof[1]) < 14 ? F.wirt : null,
          p = w
            ? nahe(N, w.x, w.y, 2.6, (x, y) => Math.hypot(x - w.x, y - w.y) > 0.95 && platzFrei(x, y, a, 0.7))
            : nahe(N, hof[0] + zuf(-1.6, 1.6), hof[1] + zuf(-1.6, 1.6), 3, (x, y) => platzFrei(x, y, a, 0.8));
        return { art: 'gruss', ziel: p || hof, dauer: 2.6 + R() * 1.4, wichtig: true, wirt: !!w };
      },
      // what they brought to the table; a tent to where it will stand
      bringen(a) {
        const was = a.traegt,
          i = was === 'zelt' ? F.zelte.findIndex(z => z.bringer === null) : -1;
        if (i >= 0) {
          const z = F.zelte[i],
            p = nahe(N, z.x, z.y, 2.4, (x, y) => platzFrei(x, y, a, 0.6));
          if (p) {
            z.bringer = a.i;
            return { art: 'bringen', ziel: p, dauer: 1.6, wichtig: true, blick: [z.x, z.y], danach: b => ab_(b) };
          }
        }
        const p = tischPlatz(a) || nahe(N, hof[0], hof[1], 3);
        if (!p) return null;
        return { art: 'bringen', ziel: p, dauer: 1.5, wichtig: true, blick: F.tisch ? [F.tisch.q.x, F.tisch.q.y] : p, danach: b => ab_(b) }; // prettier-ignore
      },
      sitzen(a, spiel) {
        const s = sitzFuer(a, spiel);
        if (!s) {
          if (!spiel) {
            mess.sitz.ohne++;
            if (!mess.sitz.ohneWer.has(a.i) && a.teller) wort(a, 'keinPlatz');
            mess.sitz.ohneWer.add(a.i);
          }
          return null;
        }
        s.wer = a.i;
        s.mal++;
        // an old one falls asleep after the meal
        const doest = !spiel && a.alter > 66 && a.satt && !a.teller && s.art !== 'boden' && F.min > D.essen[1] - 60 && R() < 0.4; // prettier-ignore
        return {
          art: s.art === 'schaukeln' ? 'schaukeln' : 'sitzen',
          s,
          ziel: s.zuP,
          doest,
          dauer: spiel ? zuf(14, 26) : doest ? zuf(55, 80) : zuf(26, 60),
        };
      },
      runde(a) {
        const L = F.runden.filter(q => q.L.some(v => v !== null) && rundePlatz(q) >= 0);
        let Q = L.length && R() < 0.85 ? wahl(L) : null;
        if (!Q) Q = F.runden.length < 3 ? neueRunde(a) : null;
        if (!Q) return null;
        const i = rundePlatz(Q);
        Q.L[i] = a.i;
        return { art: 'runde', Q, i, ziel: Q.p[i], dauer: zuf(18, 40) };
      },
      schauen(a) {
        const L = N.orte.filter(q => !a.gesehen.has(q) && !(q.wer >= 3));
        if (!L.length) return null;
        // things close by first; a group goes together
        L.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y));
        const q = L[Math.floor(R() * Math.min(4, L.length))];
        a.gesehen.add(q);
        const p = nahe(N, q.zuP[0] + zuf(-0.7, 0.7), q.zuP[1] + zuf(-0.7, 0.7), 1.6, (x, y) => platzFrei(x, y, a, 0.7));
        if (!p) return null;
        q.wer = (q.wer || 0) + 1;
        return { art: 'schauen', ort: q, ziel: p, dauer: zuf(6, 13) };
      },
      holen(a) {
        const S = F.tisch;
        if (!S || S.L.length >= S.platz.length) return null;
        // (he joins the queue when he gets there: whoever comes first is first)
        return { art: 'holen', S, ziel: S.platz[S.L.length], dauer: 0 };
      },
      // a sausage: at the grill, if some are ready or on it
      wurst(a) {
        const S = F.ausgabe;
        if (!S || a.hunger <= 0 || (F.fertig <= 0 && !F.rost.length) || S.L.length >= S.platz.length) return null;
        return { art: 'wurst', S, ziel: S.platz[S.L.length], dauer: 0 };
      },
      grillen(a) {
        if (!F.grill || F.grillt !== null || a.kind) return null;
        F.grillt = a.i;
        return { art: 'grillen', ziel: [F.grill.x, F.grill.y], dauer: zuf(70, 95) };
      },
      anfeuern(a) {
        const f = P0.feuer,
          p = nahe(N, f.x, f.y, 2.2, (x, y) => Math.hypot(x - f.x, y - f.y) > 0.8);
        if (!p || a.kind) return null;
        F.zuendet = a.i;
        return { art: 'anfeuern', ziel: p, dauer: 4.5, wichtig: true, blick: [f.x, f.y], danach: brennt };
      },
      // hands to the fire
      waermen(a) {
        const f = P0.feuer;
        if (!f || !F.feuerAn) return null;
        const r = D.winter ? 1.35 : (f.r || 1.6) + 0.65,
          L = PR.ring(N, f.x, f.y, r, 9).filter(p => platzFrei(p[0], p[1], a, 0.62) && N.sitze.every(s => s.wer === null || Math.hypot(s.x - p[0], s.y - p[1]) > 0.7)); // prettier-ignore
        return L.length ? { art: 'waermen', ziel: wahl(L), blick: [f.x, f.y], dauer: zuf(14, 34) } : null;
      },
      fangen(a) {
        // children run: to a free place on the lawn, away from the table and the paths
        for (let i = 0; i < 12; i++) {
          const w = R() * 360,
            r = zuf(3, 8),
            x = a.x + Math.sin(w * RAD) * r,
            y = a.y + Math.cos(w * RAD) * r,
            c = N.zelle(x, y);
          if (c < 0 || !N.gut[c] || N.aussen[c] || N.weg[c] >= 0 || N.frei[c] < 0.8) continue;
          if (F.tisch && Math.hypot(x - F.tisch.x, y - F.tisch.y) < 2.5) continue;
          if (F.feuerAn && Math.hypot(x - P0.feuer.x, y - P0.feuer.y) < 3) continue;
          // not down at the gate or at the brook
          if (Math.hypot(x - tor[0], y - tor[1]) < 9) continue;
          return { art: 'fangen', ziel: [x, y], dauer: zuf(0.2, 1.6), rennt: true };
        }
        return null;
      },
      spielzeug(a) {
        const L = N.orte.filter(q => q.spiel);
        if (!L.length) return null;
        const q = wahl(L),
          p = nahe(N, q.zuP[0] + zuf(-0.8, 0.8), q.zuP[1] + zuf(-0.8, 0.8), 1.8, (x, y) => platzFrei(x, y, a, 0.6));
        return p ? { art: 'spielen', ort: q, ziel: p, dauer: zuf(10, 22), rennt: true } : null;
      },
      boden(a) {
        // no seat left: on the grass, near the others
        if (D.winter) return null;
        const u = F.tisch || a,
          p = nahe(N, u.x + zuf(-5, 5), u.y + zuf(-5, 5), 3, (x, y) => N.weg[N.zelle(x, y)] < 0 && platzFrei(x, y, a, 1), 0.6); // prettier-ignore
        return p ? { art: 'boden', ziel: p, dauer: zuf(20, 40) } : null;
      },
      stehen(a) {
        // (nobody hangs about in the street: in to the others)
        const u = N.W.verbinde && N.aussen[N.zelle(a.x, a.y)] ? { x: P0.mi[0] + zuf(-2, 2), y: P0.mi[1] + zuf(-2, 2) } : a,
          p = nahe(N, u.x + zuf(-1.5, 1.5), u.y + zuf(-1.5, 1.5), 2.5, (x, y) => N.weg[N.zelle(x, y)] < 0 && platzFrei(x, y, a, 0.8)); // prettier-ignore
        return { art: 'stehen', ziel: p || [a.x, a.y], dauer: zuf(3, 7) };
      },
      // one of them helps: more from the kitchen, later the plates back
      kueche(a) {
        if (!haus || F.kueche !== null || a.kind || !F.tisch) return null;
        const spaet = F.min > D.essen[1];
        F.kueche = a.i;
        const rein = {
          art: 'kueche',
          ziel: haus.zuP,
          tuer: 'haus',
          dauer: zuf(4, 8),
          wichtig: true,
          danach(b) {
            mess.kueche.mal++;
            F.kueche = null;
            if (spaet) return null;
            b.traegt = wahl(art === 'kaffee' || art === 'offen' ? ['kaffee', 'schuessel'] : ['schuessel', 'getraenke', 'brot']); // prettier-ignore
            return einTun.bringen(b);
          },
        };
        if (!mess.kueche.weit) {
          const P = pfad(N, haus.zuP, [F.tisch.x, F.tisch.y]) || [];
          for (let i = 1; i < P.length; i++) mess.kueche.weit += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); // prettier-ignore
        }
        if (!spaet) return rein;
        const p = tischPlatz(a);
        if (!p) {
          F.kueche = null;
          return null;
        }
        return { art: 'abraeumen', ziel: p, dauer: 3, wichtig: true, blick: [F.tisch.q.x, F.tisch.q.y], danach: b => ((b.traegt = 'geschirr'), rein) }; // prettier-ignore
      },
      klo(a) {
        const K = mess.klo;
        if (F.klos.length) {
          const S = F.klos.filter(q => q.L.length < q.platz.length).sort((p, q) => p.L.length * 6 + Math.hypot(p.x - a.x, p.y - a.y) - q.L.length * 6 - Math.hypot(q.x - a.x, q.y - a.y))[0]; // prettier-ignore
          if (S || !W.wc) return S ? { art: 'klo', S, ziel: S.platz[S.L.length], wichtig: true, dauer: 0 } : null;
        }
        const zurueck = b => {
          b.blase = F.min + zuf(60, 100);
          return null;
        };
        // (a house one lives in has its own. Two wait in the hall, whoever comes then looks in again later – in the morning after a night in the tents nobody does)
        if (W.wc && haus) {
          const vor = F.G.filter(b => b.tun && b.tun.wc).length;
          if (vor > 2 && F.min < 1440) return null;
          return { art: 'klo', wc: true, ziel: haus.zuP, tuer: 'haus', dauer: zuf(3, 5.5) + vor * 3.2, wichtig: true, danach: zurueck }; // prettier-ignore
        }
        const B = (P0.busch || []).filter(q => !F.G.some(b => b.tun && b.tun.busch === q));
        if (!a.kind && B.length) {
          const q = B[Math.floor(R() * Math.min(2, B.length))];
          return { art: 'klo', busch: q, ziel: [q.x, q.y], tuer: 'busch', dauer: zuf(4, 7), wichtig: true, danach: zurueck }; // prettier-ignore
        }
        // a child must hold on (and tells everybody)
        if (a.kind) K.kinder++;
        K.ohne++;
        a.blase = F.min + zuf(35, 60);
        wort(a, 'mussMal');
        return { art: 'hampeln', ziel: [a.x, a.y], dauer: 6 };
      },
      winken(a) {
        const p = nahe(N, hof[0] + zuf(-1, 1), hof[1] + zuf(-1, 1), 2.5, (x, y) => platzFrei(x, y, a, 0.7)) || hof;
        return { art: 'winken', ziel: p, dauer: zuf(1.8, 2.8), wichtig: true };
      },
      gehen(a) {
        const A = a.auto === undefined ? null : F.autos[a.auto];
        if (A && A.rad) return { art: 'einsteigen', ziel: nahe(N, A.x, A.y, 2) || tor, dauer: 0, wichtig: true };
        if (A) {
          const s = AN.sitz(A, A.leute.indexOf(a.i), N, a.kind);
          return { art: 'einsteigen', s, ziel: s.zuP, dauer: 0, wichtig: true };
        }
        return { art: 'gehen', ziel: her, dauer: 0, wichtig: true };
      },
    };
    // he puts down what he carries
    function ab_(a) {
      const w = a.traegt;
      a.traegt = null;
      if (!w) return null;
      if (w === 'geschenk') F.gaben++;
      if (w !== 'zelt') F.auftisch.push({ was: w, wer: a.i, s: F.s });
      F.E.push({ art: 'abstellen', was: w, x: a.x, y: a.y });
      if (a.bringt === w && !a.stolz) {
        a.stolz = true;
        wort(a, 'bringt', { was: w });
      }
      return null;
    }
    function brennt() {
      if (F.feuerAn) return null;
      F.feuerAn = true;
      F.E.push({ art: 'feuer', x: P0.feuer.x, y: P0.feuer.y });
      return null;
    }
    // he goes: waves at the gate, then to his car, his bicycle or down the lane
    function heim(a) {
      // his tent comes with him
      const z = F.zelte.find(q => q.bringer === a.i && q.auf > 0 && !F.G.some(b => b.drin === 'zelt' && b.tun && F.zelte[b.tun.zelt] === q)); // prettier-ignore
      if (z && !z.packt) {
        z.packt = true;
        const p = nahe(N, z.x, z.y, 3, (x, y) => platzFrei(x, y, a, 0.6));
        if (p && start(a, { art: 'packen', ziel: p, dauer: 7, wichtig: true, blick: [z.x, z.y], zelt: z, danach: b => ((z.auf = 0), (z.da = false), (b.traegt = 'zelt'), null) })) return true; // prettier-ignore
      }
      if (!a.winkte) {
        a.winkte = true;
        a.teller = a.glas = null;
        if (start(a, einTun.winken(a))) return true;
      }
      return start(a, einTun.gehen(a)) || warte(a, 2);
    }
    function warte(a, s) {
      a.zust = 'steht';
      a.t = 0;
      a.tun = { art: 'stehen', dauer: s, ziel: [a.x, a.y] };
      return true;
    }
    // the table just now: from when until when one may help oneself, and who has had something from it. The morning after a night in the tents is another meal.
    const tafel = () => (D.fruehstueck && F.min > 1440 ? [D.fruehstueck[0] - 6, D.fruehstueck[1]] : D.essen),
      hatte = a => (D.fruehstueck && F.min > 1440 ? a.frueh : a.gegessen);
    function naechstes(a) {
      if (a.dann) {
        const T = a.dann;
        a.dann = null;
        if ((!T.M || !T.M.aus || T.bis) && start(a, T)) return true;
        if (T.s && T.s.wer === a.i) T.s.wer = null;
      }
      pose(a, null);
      if (!a.begruesst) return start(a, einTun.gruss(a)) || warte(a, 2);
      if (F.min >= a.heim) return heim(a);
      if (a.traegt === 'zelt' && F.min > 1440) a.traegt = null;
      if (a.traegt) {
        const T = einTun.bringen(a);
        if (T && start(a, T)) return true;
        ab_(a);
      }
      if (F.min >= a.blase && !a.teller) {
        const T = einTun.klo(a);
        if (T && start(a, T)) return true;
        if (T) lass(a, T);
        if (F.min >= a.blase) a.blase = F.min + 10;
      }
      const u = (F.min - D.von) / abend,
        nacht = D.auf && F.min > 1440,
        [t0, t1] = tafel(),
        essen = F.tisch && F.min >= t0 && F.min < t1,
        // whoever has had nothing yet gets hungrier: hardly anybody goes home from coffee and cake without a piece (at the open garden many do)
        lust = hatte(a) || D.einzeln ? 0 : 16 * clamp((F.min - t0) / (0.55 * (t1 - t0)), 0, 1),
        L = [];
      // (a kettle that is done needs nobody any more once they all have had a bowl)
      const braucht = F.grill && F.grillt === null && F.kohle.zust !== 'aus' && (!D.kessel || F.kohle.zust !== 'glut' || F.G.some(hungrig)); // prettier-ignore
      if (braucht && !a.kind && !nacht && F.min >= (D.grillAb || D.essen[0] - 34)) L.push(['grillen', 30]);
      if (P0.feuer && D.feuer && !F.feuerAn && F.min >= D.feuer - 4 && !nacht && F.zuendet === undefined && !a.kind) L.push(['anfeuern', 40]); // prettier-ignore
      if (a.teller) {
        // first a sausage to the salad
        if (a.hunger > 0 && a.teller === 'salat' && F.ausgabe && (F.fertig > 0 || F.rost.length)) L.push(['wurst', 14]);
        L.push(['sitzen', 9], ['runde', 1], ['boden', a.kind ? 2 : 0.6]);
        if (F.feuerAn && D.winter) L.push(['waermen', 6]);
      } else if (a.kind) {
        L.push(['fangen', a.letztes === 'fangen' ? 3 : 2], ['schaukeln', 4], ['spielzeug', 3], ['schauen', 0.6]);
        if (essen && !a.satt) L.push(['holen', 2.5 + lust]);
        if (a.hunger > 0 && F.fertig > 0) L.push(['wurst', 25]);
      } else {
        if (essen && !a.satt) L.push(['holen', 3.5 + lust]);
        if (a.hunger > 0 && F.fertig > 0) L.push(['wurst', mess.grill.wer.has(a.i) ? 4 : 25]);
        L.push(['sitzen', a.letztes === 'sitzen' ? 0.8 : 3 + u * 3], ['runde', a.letztes === 'runde' ? 0.4 : 2.2]);
        L.push(['schauen', (a.letztes === 'schauen' ? 1.4 : 2.4 * (1.15 - Math.min(1, u))) * (istDunkel() ? 0.15 : D.schauen || 1)]); // prettier-ignore
        if (u > 0.4 && R() < 0.12) L.push(['schaukeln', 1]);
        if (F.feuerAn) L.push(['waermen', D.winter ? 5 : 1.8]);
        if (haus && F.kueche === null && F.auftisch.length && u > 0.08 && mess.kueche.mal < 2 + u * 7) L.push(['kueche', 0.9]); // prettier-ignore
      }
      while (L.length) {
        let s = 0;
        for (const q of L) s += q[1];
        let r = R() * s,
          i = 0;
        while (i < L.length - 1 && (r -= L[i][1]) > 0) i++;
        const k = L.splice(i, 1)[0][0],
          T = k === 'schaukeln' ? einTun.sitzen(a, true) : einTun[k](a);
        if (T && start(a, T)) return true;
        if (T) lass(a, T);
        // wanted a seat with the plate in his hand and found none
        if (k === 'sitzen' && a.teller) L.push(['runde', 3], ['boden', 2]);
      }
      return start(a, einTun.stehen(a)) || warte(a, 3);
    }
    // give back what somebody had for himself
    function lass(a, T) {
      if (!T) return;
      if (T.s && T.s.wer === a.i) T.s.wer = null;
      if (T.Q) {
        const i = T.Q.L.indexOf(a.i);
        if (i >= 0) T.Q.L[i] = null;
        if (T.Q.L.every(v => v === null)) F.runden = F.runden.filter(q => q !== T.Q);
      }
      if (T.S) {
        const i = T.S.L.indexOf(a.i);
        if (i >= 0) T.S.L.splice(i, 1);
        if (T.S.drin === a.i) T.S.drin = null;
        a.dran = 0;
      }
      if (T.art === 'grillen' && F.grillt === a.i) F.grillt = null;
      if ((T.art === 'kueche' || T.art === 'abraeumen') && F.kueche === a.i) F.kueche = null;
      if (T.art === 'schauen') T.ort.wer = Math.max(0, (T.ort.wer || 1) - 1);
      if (a.tun === T) a.tun = null;
      a.redet = false;
    }
    // he is free again
    function frei(a) {
      const T = a.tun;
      pose(a, null);
      a.zust = 'steht';
      lass(a, T);
      naechstes(a);
    }
    // somebody who stands in the way steps aside
    function weiter(a) {
      if (a.zust === 'steht' && a.tun && !a.tun.wichtig) frei(a);
    }
    // people who stand or sit are in the way of a new route; whoever is stuck in a narrow place rather goes round than wait for the others there
    const steher = (a, fest = false) => {
      const S = F.G.filter(b => b !== a && da(b) && steht(b));
      if (!S.length) return null;
      const M = new Set();
      for (const b of S) {
        for (let dx = -2; dx <= 2; dx++)
          for (let dy = -2; dy <= 2; dy++) {
            const c = N.zelle(b.x + dx * Z, b.y + dy * Z);
            if (c >= 0) M.add(c);
          }
      }
      return c => (!M.has(c) ? 0 : fest && N.frei[c] < 0.7 ? 30 : 4);
    };
    function start(a, T) {
      if (!T || !T.ziel) return false;
      const P = pfad(N, [a.x, a.y], T.ziel, steher(a));
      if (!P) return false;
      a.tun = T;
      a.pfad = P;
      a.pi = 1;
      a.zust = 'geht';
      a.stau = 0;
      a.neuT = true;
      a.rennt = !!T.rennt;
      return true;
    }
    // ---------------- arrived ----------------
    function an(a) {
      const T = a.tun;
      a.v = 0;
      a.pfad = null;
      a.t = 0;
      a.rennt = false;
      if (T.art === 'gehen') {
        a.zust = 'weg';
        a.tun = null;
        mess.geht++;
        return;
      }
      if (T.art === 'einsteigen' && !T.s) return AN.eingestiegen(F, a);
      if (T.art === 'gruss') {
        a.zust = 'gruesst';
        a.begruesst = true;
        F.E.push({ art: 'gruss', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i });
        if (!F.G.some(b => b !== a && b.gruppe === a.gruppe && b.begruesst)) wort(a, 'hallo', { wirt: T.wirt });
        return;
      }
      if (T.tuer) {
        // in through a door, into a tent, behind the bushes
        a.zust = 'drin';
        a.drin = T.tuer;
        if (a.traegt === 'geschirr') a.traegt = null;
        if (T.art === 'klo') {
          mess.klo.mal++;
          mess.klo[T.tuer] = (mess.klo[T.tuer] || 0) + 1;
          if (T.tuer === 'busch') F.E.push({ art: 'rascheln', x: a.x, y: a.y });
        }
        return;
      }
      if (T.s) {
        a.zust = 'setzt';
        a.von = [a.x, a.y, a.az];
        return;
      }
      if (T.S) {
        const S = T.S,
          p = S.platz[S.L.length];
        if (T.drin) {
          a.zust = 'wartet';
          return;
        }
        T.mal = (T.mal || 0) + 1;
        if (!p || T.mal > 5) warte(a, 4);
        else if (Math.hypot(p[0] - a.x, p[1] - a.y) > 0.85) {
          T.ziel = p;
          if (!start(a, T)) warte(a, 4);
        } else {
          S.L.push(a.i);
          if (S.art === 'tisch') mess.schlange.mal++;
          a.zust = 'wartet';
        }
        return;
      }
      if (T.M) {
        a.zust = 'moment';
        return;
      }
      a.zust = T.art === 'grillen' ? 'grillt' : T.art === 'boden' ? 'boden' : T.art === 'winken' ? 'winkt' : 'steht';
      if (T.art === 'winken') {
        F.E.push({ art: 'gruss', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i });
        if (!F.G.some(b => b !== a && b.gruppe === a.gruppe && b.winkte)) wort(a, 'tschuess');
      }
      if (T.art === 'waermen') pose(a, 'warm');
      if (T.art === 'hampeln') pose(a, 'hampelt');
      if (T.art === 'anfeuern' || T.art === 'packen') pose(a, 'kniet');
      if (T.art === 'grillen') wort(a, D.kessel ? 'kessel' : 'grill');
      if (T.ort) {
        T.ort.mal++;
        if (T.art === 'schauen' && R() < 0.6) wort(a, R() < 0.5 ? 'ort' : 'staunt', { ort: T.ort });
      }
    }
    // where he looks while he stands
    function blick(a) {
      const T = a.tun;
      if (!T) return a.az;
      if (T.az !== undefined) return T.az;
      if (T.blick) return Math.hypot(T.blick[0] - a.x, T.blick[1] - a.y) > 0.05 ? azVon(T.blick[0] - a.x || 1e-9, T.blick[1] - a.y) : a.az; // prettier-ignore
      if (T.art === 'runde') {
        let x = 0,
          y = 0,
          m = 0;
        for (const i of T.Q.L)
          if (i !== null && i !== a.i && F.G[i].zust === 'steht') {
            // to whoever speaks most of all
            const g = F.G[i].redet ? 4 : 1;
            x += F.G[i].x * g;
            y += F.G[i].y * g;
            m += g;
          }
        return m ? azVon(x / m - a.x, y / m - a.y) : azVon(T.Q.x - a.x, T.Q.y - a.y);
      }
      if (T.ort) return azVon(T.ort.x - a.x, T.ort.y - a.y);
      if (T.art === 'grillen') return F.grill.az;
      if (T.S) return T.S.L[0] === a.i ? T.S.az : azVon(T.S.x - a.x || 1e-9, T.S.y - a.y);
      if (T.art === 'gruss') return T.wirt && F.wirt ? azVon(F.wirt.x - a.x, F.wirt.y - a.y) : azVon(tor[0] - a.x, tor[1] - a.y) + 150; // prettier-ignore
      if (T.art === 'winken') return F.wirt ? azVon(F.wirt.x - a.x, F.wirt.y - a.y) : F.tisch ? azVon(F.tisch.x - a.x, F.tisch.y - a.y) : a.az; // prettier-ignore
      if (T.art === 'boden' && F.tisch) return azVon(F.tisch.x - a.x, F.tisch.y - a.y);
      return a.az;
    }
    // ---------------- walking ----------------
    // may a stand at x, y: nothing closed, nobody nearer than NAH (or nearer than now)
    function geht(a, x, y) {
      const c = N.zelle(x, y);
      if (c < 0 || N.zu[c]) return false;
      // (somebody who has been stuck for a while squeezes past sideways; where three on their way home block each other between house and fence, one gives way)
      const m = a.stau > 9 && a.tun && HEIM.includes(a.tun.art) ? KNAPP : a.stau > 5 ? ENG : NAH;
      for (const b of F.G) {
        if (b === a || !da(b)) continue;
        // (people in a queue let one through between them)
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < (b.zust === 'wartet' ? Math.min(m, LUECKE) : m) && d < Math.hypot(b.x - a.x, b.y - a.y) - 1e-6) return false; // prettier-ignore
        // (the place where somebody who is getting up will stand in a moment)
        const z = stehtAuf(b);
        if (z && Math.hypot(z[0] - x, z[1] - y) < Math.min(m, Math.hypot(z[0] - a.x, z[1] - a.y) - 1e-6)) return false;
      }
      // (at a street one shares the edge with the bicycles: nobody walks into one, but past it where both would wait for ever)
      if (W.strasse && W.strasse.naechste && a.stau < 3)
        for (const b of F.G) {
          if (b === a || b.zust !== 'faehrt') continue;
          const d = Math.hypot(b.x - x, b.y - y);
          if (d < m && d < Math.hypot(b.x - a.x, b.y - a.y) - 1e-6) return false;
        }
      const w = F.wirt;
      if (w) {
        const d = Math.hypot(w.x - x, w.y - y);
        if (d < 0.55 && d < Math.hypot(w.x - a.x, w.y - a.y) - 1e-6) return false;
      }
      return true;
    }
    const stehtAuf = b => (b.zust === 'auf' && b.hoch && b.tun && b.tun.s ? b.tun.aufP || b.tun.s.zuP : null);
    const WINKEL = [0, 22, -22, 45, -45, 70, -70, 100, -100];
    const TRAEGE = { getraenke: 0.75, zelt: 0.8, torteK: 0.7, torte: 0.85 }; // what is heavy or must not tip slows one down
    function denke(a) {
      // where to: the next point of the way, a bit to the right of somebody who comes towards one
      const P = a.pfad;
      // on to the next point: close to this one, and the next in sight (no cutting of a corner)
      while (a.pi < P.length - 1) {
        const d = Math.hypot(P[a.pi][0] - a.x, P[a.pi][1] - a.y);
        if (d > 0.4 || (d > 0.06 && !gerade(N, [a.x, a.y], P[a.pi + 1]))) break;
        a.pi++;
      }
      const q = P[a.pi];
      let dx = q[0] - a.x,
        dy = q[1] - a.y;
      const l = Math.hypot(dx, dy) || 1e-6,
        letzte = a.pi === P.length - 1;
      dx /= l;
      dy /= l;
      let v = (a.rennt ? a.tempo * 2.05 : a.tempo) * (TRAEGE[a.traegt] || 1);
      if (letzte) v = Math.min(v, 0.3 + l * 1.3);
      const c = N.zelle(a.x, a.y),
        k = c >= 0 ? N.weg[c] : -1;
      let sx = 0,
        sy = 0,
        weicht = false;
      for (const b of F.wirt ? F.G.concat([F.wirt]) : F.G) {
        if (b === a || (b !== F.wirt && !da(b))) continue;
        const rx = b.x - a.x,
          ry = b.y - a.y,
          d = Math.hypot(rx, ry);
        if (d > 2.6 || d < 1e-6) continue;
        const vor = rx * dx + ry * dy,
          links = dx * ry - dy * rx;
        if (vor < -0.1 || Math.abs(links) > 0.75) continue;
        const entgegen = b.v > 0.2 && b.vx * dx + b.vy * dy < -0.2 * b.v,
          s = (2.6 - d) / 2.6;
        if (entgegen) {
          // to the right
          sx += dy * s * 0.9;
          sy -= dx * s * 0.9;
          if (d < 1.7 && k >= 0 && W.wege[k].b < 1.2 && a.i > b.i && !(a.engMit === b.i && F.s - a.engT < 8)) {
            a.engMit = b.i;
            a.engT = F.s;
            mess.weg[k].eng++;
            mess.weg[k].orte.push([a.x, a.y]);
          }
          if (d < 1.5 && a.i > b.i && N.frei[c] < 0.7) weicht = true;
        } else if (b.v > 0.2) {
          // behind somebody slower: not into his heels
          if (d < 1) v = Math.min(v, Math.max(0.1, b.v * (d < 0.65 ? 0.6 : 0.95)));
        } else {
          const r = links > 0 ? 1 : -1;
          sx += dy * r * s * 0.7;
          sy -= dx * r * s * 0.7;
        }
      }
      if (weicht) v *= 0.25;
      a.weicht = weicht;
      const wx = dx + sx,
        wy = dy + sy,
        wl = Math.hypot(wx, wy) || 1;
      a.wx = wx / wl;
      a.wy = wy / wl;
      a.wv = v;
    }
    function lauf(a, dt) {
      const P = a.pfad,
        e = P[P.length - 1],
        rest = Math.hypot(e[0] - a.x, e[1] - a.y);
      if (a.pi >= P.length - 1 && rest < 0.09) return an(a);
      if (((F.nr + a.i) & 1) === 0 || a.wx === undefined || a.neu) {
        denke(a);
        a.neu = false;
      }
      a.v += clamp(a.wv - a.v, -4 * dt, 2.2 * dt);
      const st = Math.min(a.v * dt, rest);
      let gut = false;
      for (const w of WINKEL) {
        const c = Math.cos(w * RAD),
          s = Math.sin(w * RAD),
          dx = a.wx * c - a.wy * s,
          dy = a.wx * s + a.wy * c,
          f = Math.abs(w) > 60 ? 0.6 : 1,
          x = a.x + dx * st * f,
          y = a.y + dy * st * f;
        if (!geht(a, x, y)) continue;
        a.vx = dx * a.v * f;
        a.vy = dy * a.v * f;
        a.x = x;
        a.y = y;
        mess.weite += st * f;
        if (a.v > 0.12) {
          const d = dreh(a.az, azVon(dx, dy));
          a.az += clamp(d, -300 * dt, 300 * dt) * Math.min(1, Math.abs(d) / 12 + 0.2);
        }
        gut = true;
        break;
      }
      // the last step: somebody stands there – near enough
      if (rest < 0.55 && a.stau > 1.2 && !a.tun.s && !a.tun.S) return an(a);
      // does he get on? what is left of the way must have become shorter within a second and a half
      const nun = (P.length - a.pi) * 1e3 + Math.hypot(P[a.pi][0] - a.x, P[a.pi][1] - a.y);
      if (a.neuT || a.zr === undefined || nun < a.zr - 0.15) {
        a.zr = nun;
        a.zt = F.s;
        a.neuT = false;
      }
      // next to the place and no closer: that is it
      if (rest < 0.34 && F.s - a.zt > 0.8) return an(a);
      const lahm = F.s - a.zt > (a.weicht ? 0.6 : 1.5) || (!gut && F.s - a.zt > 0.4);
      if (!gut) {
        a.v = 0;
        a.vx = a.vy = 0;
      }
      if (lahm && rest > 0.3) {
        a.stau += dt;
        a.warten += dt;
        const m = Math.floor(a.x) + ',' + Math.floor(a.y);
        mess.stau.set(m, (mess.stau.get(m) || 0) + dt);
      } else a.stau = Math.max(0, a.stau - dt * 0.5);
      if (a.stau > 1.2 && (!a.umT || F.s - a.umT > 3)) {
        a.umT = F.s;
        const Q = pfad(N, [a.x, a.y], a.tun.ziel, steher(a, true));
        if (Q) {
          a.pfad = Q;
          a.pi = 1;
          a.neu = a.neuT = true;
        }
      }
      if (a.stau > 12) {
        // it does not work: something else (whoever wants to go home or to his place tries again)
        const T = a.tun;
        if (['gehen', 'einsteigen', 'gruss', 'winken'].includes(T.art)) {
          a.stau = 6;
          if (T.art === 'gruss' || T.art === 'winken') return an(a);
        } else {
          lass(a, T);
          a.stau = 0;
          warte(a, 1.5);
        }
      }
      // which path he is on (each walk counts once)
      const c = N.zelle(a.x, a.y),
        k = c >= 0 ? N.weg[c] : -1;
      // (a walk along it counts, not a step across)
      if (k !== a.aufWeg) {
        a.aufWeg = k;
        a.wegL = 0;
      } else if (k >= 0 && a.wegL < 2.5) {
        a.wegL += st;
        if (a.wegL >= 2.5) mess.weg[k].mal++;
      }
    }
    // ---------------- the grill: flames, embers, one load after the other ----------------
    function rost() {
      const K = F.kohle,
        g = F.grillt === null ? null : F.G[F.grillt],
        dran = !!g && g.zust === 'grillt';
      if (!F.grill) return;
      if (K.zust === 'aus') {
        if (dran && g.tun) g.tun.dauer = Math.min(g.tun.dauer, g.t + 3); // (nobody stands at a cold grill)
        return;
      }
      if (K.zust === 'kalt') {
        if (dran) {
          K.zust = 'an';
          K.min = F.min;
          F.E.push({ art: 'zuenden', x: F.grill.q.x, y: F.grill.q.y });
        }
        return;
      }
      if (D.kessel) return kessel(K, dran ? g : null);
      if (K.zust === 'an') {
        if (F.min - K.min > 18) K.zust = 'glut';
        return;
      }
      if (dran && !F.rost.length && F.soll > 0 && F.fertig < 5) {
        const m = Math.min(K.platz, F.soll);
        for (let i = 0; i < m; i++) F.rost.push({ art: i % 5 === 4 ? 'steak' : i % 9 === 7 ? 'spiess' : 'wurst', min: F.min, dreh: 0 }); // prettier-ignore
        F.soll -= m;
        F.E.push({ art: 'zischen', x: F.grill.q.x, y: F.grill.q.y });
      }
      if (F.rost.length) {
        const t = F.min - F.rost[0].min;
        if (dran && t > 5.5 && !F.rost[0].dreh) {
          for (const q of F.rost) q.dreh = F.s;
          F.E.push({ art: 'zischen', x: F.grill.q.x, y: F.grill.q.y });
        }
        if (dran && t > 11) {
          if (!mess.grill.portionen) wort(g, 'wurst');
          mess.grill.portionen += F.rost.length;
          F.fertig += F.rost.length;
          F.rost = [];
          rufe();
        }
      } else if (F.soll <= 0 && F.fertig <= 0) K.zust = 'aus';
      if (dran) selbst(g);
      if (F.min > D.essen[1] + 45) {
        F.rost = [];
        F.fertig = 0;
        K.zust = 'aus';
      }
    }
    // „Die ersten sind fertig!“ – whoever has had none yet comes first
    function rufe() {
      const L = F.G.filter(
        b =>
          da(b) &&
          b.hunger > 0 &&
          !b.dann &&
          b.i !== F.grillt &&
          b.begruesst &&
          !(b.tun && (b.tun.wichtig || b.tun.S)) &&
          F.min < b.heim - 5
      ).sort((p, q) => mess.grill.wer.has(p.i) - mess.grill.wer.has(q.i));
      for (const b of L.slice(0, Math.min(F.fertig, F.ausgabe ? F.ausgabe.platz.length : 0))) b.dann = einTun.wurst(b);
    }
    // „Stefan, hol dir auch was!“ – whoever has had nothing yet is called, one after the other, as soon as there is room at the front
    const hungrig = a => da(a) && a.begruesst && a.hunger > 0 && !mess.grill.wer.has(a.i) && F.min < a.heim - 5,
      nichts = a => da(a) && a.begruesst && !hatte(a) && F.min < a.heim - 8;
    function bittet() {
      if (F.s < F.bitteAb) return;
      F.bitteAb = F.s + 2.5;
      const kann = a => !a.dann && !(a.tun && (a.tun.wichtig || a.tun.S)) && a.zust !== 'grillt',
        ruf = (S, wer, tun) => {
          const a = S && S.L.length < Math.min(3, S.platz.length) ? F.G.find(b => wer(b) && kann(b)) : null;
          if (!a) return false;
          a.dann = einTun[tun](a);
          const b = F.G.find(
            q => q !== a && da(q) && !q.kind && !q.teller && steht(q) && Math.hypot(q.x - S.x, q.y - S.y) < 5
          );
          if (a.dann && b && R() < 0.5) wort(b, 'ruft', { name: a.name });
          return !!a.dann;
        };
      if (F.fertig > 0 && ruf(F.ausgabe, hungrig, 'wurst')) return;
      const [t0, t1] = tafel();
      if (!D.einzeln && F.min > t0 + (F.min > 1440 ? 10 : 0.4 * (t1 - t0)) && F.min < t1) ruf(F.tisch, nichts, 'holen');
    }
    // the kettle: two hours over the fire (beef needs one and a half to two), then there is enough for all of them at once. g: who stirs
    function kessel(K, g) {
      if (K.zust === 'an') {
        F.topf = clamp((F.min - K.min) / 118, 0, 1);
        if (g && !K.kostet && F.topf > 0.55) {
          K.kostet = true;
          wort(g, 'kostet');
        }
        if (F.topf < 1) return;
        K.zust = 'glut';
        F.fertig = mess.grill.portionen = F.soll;
        F.soll = 0;
        const a = g || F.G.find(b => da(b) && b.begruesst);
        if (a) wort(a, 'gulasch');
        rufe();
        return;
      }
      if (g) selbst(g);
      if (g && g.tun && !F.G.some(hungrig)) g.tun.dauer = Math.min(g.tun.dauer, g.t + 3); // he may go to the others
      // (over the embers it stays warm until they go to bed: nobody has to go to sleep hungry)
      if (F.fertig <= 0 || F.min > (D.bett ? D.bett - 12 : D.essen[1] + 45)) {
        F.fertig = 0;
        K.zust = 'aus';
      }
    }
    // the one at the grill eats last, standing: when the others have had theirs, or when nobody has come for a while
    function selbst(g) {
      if (F.fertig <= 0 || g.hunger <= 0 || g.teller || F.ausgabe?.L.length) return;
      if (mess.grill.erste && F.min > mess.grill.erste + 26) return isst(g);
      if (F.G.every(b => b === g || !da(b) || mess.grill.wer.has(b.i) || !b.hunger)) isst(g);
    }
    function isst(a) {
      F.fertig--;
      a.hunger--;
      a.satt = a.gegessen = true;
      a.teller = D.kessel ? 'gulasch' : 'wurst';
      if (!mess.grill.erste) mess.grill.erste = F.min;
      if (!mess.grill.wer.has(a.i)) {
        mess.grill.wer.add(a.i);
        mess.grill.letzte = F.min;
      }
    }
    // ---------------- at the front of the queue ----------------
    function dran(a, S, dt) {
      a.dran = (a.dran || 0) + dt;
      if (S.art === 'tisch') {
        if (a.dran < (a.kind ? 4 : 5.5)) return;
        S.L.shift();
        a.satt = a.gegessen = true;
        if (D.fruehstueck && F.min > 1440) a.frueh = true;
        a.teller = a.frueh ? 'fruehstueck' : TELLER[art];
        a.glas = a.glas || getraenk(a);
        F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
      } else if (S.art === 'wurst') {
        if (F.fertig <= 0) {
          mess.grill.gewartet += dt;
          if (a.dran > 26) {
            S.L.shift();
            a.dran = 0;
            frei(a);
          }
          return;
        }
        if (a.dran < 1.8) return;
        S.L.shift();
        isst(a);
      } else {
        // the toilet: free? then in
        if (S.drin !== null) return;
        S.L.shift();
        S.drin = a.i;
        S.mal++;
        mess.klo.mal++;
        a.zust = 'drin';
        a.drin = 'klo';
        a.t = 0;
        a.dran = 0;
        a.tun.dauer = a.kind ? zuf(3, 4.5) : zuf(3, 5.5);
        a.tun.danach = b => ((b.blase = F.min + zuf(60, 100)), null);
        F.E.push({ art: 'tuer', x: S.q.x, y: S.q.y });
        return;
      }
      a.dran = 0;
      a.zust = 'steht';
      a.tun = null;
      naechstes(a);
    }
    // ---------------- one of them ----------------
    function einer(a, dt) {
      a.t += dt;
      const T = a.tun;
      if (a.zust === 'weg' || a.zust === 'faehrt') return;
      if (a.zust === 'draussen') {
        const p = her;
        if (F.min >= a.ab && platzFrei0(p[0], p[1], a, 0.8)) {
          a.x = p[0];
          a.y = p[1];
          a.zust = 'steht';
          mess.kommt++;
          naechstes(a);
        }
        return;
      }
      if (a.zust === 'drin') {
        if (a.drin === 'auto' || !T || !(T.bis !== undefined ? F.min >= T.bis : a.t > T.dauer)) return;
        // out again, as soon as there is room in front of the door
        const z = T.S ? [T.S.x, T.S.y] : T.ziel,
          p = nahe(N, z[0], z[1], 1.7, (x, y) => platzFrei0(x, y, a, 0.5));
        if (!p) return;
        a.x = p[0];
        a.y = p[1];
        a.drin = null;
        a.zust = 'steht';
        a.v = 0;
        if (T.art === 'schlafen') {
          a.satt = false;
          a.teller = null;
          a.blase = F.min + zuf(0, 12);
          a.tun = { art: 'strecken', ziel: p, dauer: 3 };
          a.t = 0;
          lass(a, T);
          pose(a, 'streckt');
          if (R() < 0.6) wort(a, 'morgen');
          return;
        }
        if (T.S) F.E.push({ art: 'tuer', x: T.S.q.x, y: T.S.q.y });
        fertig(a, T);
        return;
      }
      if (a.zust === 'geht') {
        if (a.dann && !T.wichtig) {
          lass(a, T);
          a.zust = 'steht';
          naechstes(a);
          return;
        }
        lauf(a, dt);
        return;
      }
      if (a.zust === 'moment') {
        const d = dreh(a.az, blick(a));
        a.az += d * Math.min(1, dt * 3.6);
        return;
      }
      a.v = 0;
      a.vx = a.vy = 0;
      if (a.zust === 'setzt' || a.zust === 'auf') {
        const u = clamp(a.t / 0.95, 0, 1),
          w = a.zust === 'setzt' ? u : 1 - u,
          s = T.s,
          z = (a.zust === 'auf' && T.aufP) || s.zuP,
          e = w * w * (3 - 2 * w);
        if (a.zust === 'auf' && !a.hoch) {
          // somebody stands in front of the seat, or the neighbour is just getting up to the same place: wait. After two seconds he steps aside.
          const [x, y] = s.zuP,
            nah = (p, q) => Math.hypot(p - x, q - y) < NAH,
            aufBeinen = b => !['sitzt', 'schaukelt', 'auf'].includes(b.zust) && !(b.zust === 'setzt' && b.sitz > 0.5),
            b = F.G.find(q => q !== a && da(q) && (stehtAuf(q) ? nah(...stehtAuf(q)) : aufBeinen(q) && nah(q.x, q.y)));
          a.t = 0;
          a.harrt += dt;
          if ((b || (F.wirt && nah(F.wirt.x, F.wirt.y))) && a.harrt < 25) {
            if (b && a.harrt > 2) weiter(b);
            // (a queue stands there and does not move: up to a free place beside it)
            const p = a.harrt > 3 ? nahe(N, x, y, 0.9, (p, q) => platzFrei0(p, q, a, 0.5) && F.G.every(c => c === a || !stehtAuf(c) || Math.hypot(stehtAuf(c)[0] - p, stehtAuf(c)[1] - q) > NAH)) : null; // prettier-ignore
            if (!p) return;
            T.aufP = p;
          }
          a.harrt = 0;
          a.hoch = true;
          return;
        }
        a.x = z[0] + (s.x - z[0]) * e;
        a.y = z[1] + (s.y - z[1]) * e;
        a.sitz = e;
        if (a.zust === 'setzt') a.az = a.von[2] + dreh(a.von[2], s.yaw) * Math.min(1, u * 1.6);
        if (u < 1) return;
        if (a.zust === 'setzt') {
          if (T.art === 'einsteigen') {
            a.sitz = 0;
            AN.eingestiegen(F, a);
            return;
          }
          a.zust = T.art === 'schaukeln' ? 'schaukelt' : 'sitzt';
          a.t = 0;
          if (T.doest) pose(a, 'doest');
          if (R() < 0.3) F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
        } else {
          a.hoch = false;
          a.sitz = 0;
          a.zust = 'steht';
          lass(a, T);
          naechstes(a);
        }
        return;
      }
      // turn to what one looks at
      if (a.zust !== 'sitzt' && a.zust !== 'schaukelt') {
        const d = dreh(a.az, blick(a));
        a.az += d * Math.min(1, dt * 3.2);
      }
      if (a.zust === 'wartet') {
        const S = T.S,
          i = S.L.indexOf(a.i),
          p = S.platz[i];
        if (a.dann && !T.wichtig) return frei(a);
        // somebody who came later stands nearer to the front already: he goes first
        const b = S.L[i + 1] === undefined ? null : F.G[S.L[i + 1]],
          weg = Math.hypot(p[0] - a.x, p[1] - a.y);
        if (b && b.zust === 'wartet' && weg > 0.5 && Math.hypot(p[0] - b.x, p[1] - b.y) < weg - 0.2) {
          S.L[i] = b.i;
          S.L[i + 1] = a.i;
          return;
        }
        // the queue moves up
        if (Math.hypot(p[0] - a.x, p[1] - a.y) > 0.2 && platzFrei0(p[0], p[1], a, 0.62)) {
          T.ziel = p;
          T.drin = true;
          a.pfad = [[a.x, a.y], p];
          a.pi = 1;
          a.zust = 'geht';
          a.neu = a.neuT = true;
          return;
        }
        if (S.art === 'klo') mess.klo.s += dt;
        else if (i > 0) mess.schlange.s += dt;
        if (i === 0 && Math.hypot(p[0] - a.x, p[1] - a.y) < 1) dran(a, S, dt);
        return;
      }
      if (T && T.doest && a.t > 4 && !T.schnarcht) {
        T.schnarcht = true;
        wort(a, 'schnarch');
      }
      if (a.t > (T ? T.dauer : 0) || a.dann || (F.min >= a.heim && a.t > 2 && !(T && T.wichtig))) {
        if (T && T.wichtig && a.dann && a.t <= T.dauer) return;
        a.letztes = T ? T.art : '';
        if (T && T.s) {
          a.teller = null;
          a.zust = 'auf';
          a.t = 0;
          a.redet = false;
          pose(a, null);
          return;
        }
        if (T && (T.art === 'runde' || T.art === 'boden' || T.art === 'waermen')) a.teller = null;
        fertig(a, T);
      }
    }
    // done with it: what belongs to it next, else something new
    function fertig(a, T) {
      const w = T && T.danach ? T.danach(a) : null;
      a.zust = 'steht';
      pose(a, null);
      lass(a, T);
      if (w && start(a, w)) return;
      naechstes(a);
    }
    // ---------------- the moments ----------------
    const api = { F, N, P0, R, zuf, wahl, da, getraenk, wort, lachen, pose, tischPlatz, geht, platzFrei, platzFrei0, start, frei, weiter, naechstes, dt: 0.1 }; // prettier-ignore
    api.jetzt = (M, t) => M.u0 < t && M.u >= t;
    AN.plane(F, api);
    // a moment now; → it, or { grund } why not
    F.mach = (id, m = {}) => {
      if (F.M && !F.M.aus) F.M.schluss();
      const M = PR.mache(F, api, id, m);
      if (!M.grund) F.M = M;
      else if (M.warten && m.wartet) return M;
      const q = mess.moment[id];
      if (!q || !q.ging) mess.moment[id] = { id, name: M.name, ging: !M.grund, grund: M.grund || '' };
      F.E.push({ art: 'moment', id, name: M.name, grund: M.grund || '' });
      return M;
    };
    function programm(dt) {
      if (F.M) {
        F.M.takt(dt);
        if (!F.M.aus) return;
        if (F.M.id === 'schlafen') F.nacht = true;
        F.M = null;
      }
      const q = F.programm.find(p => !p.war && F.min >= p.min);
      if (!q) return;
      // as long as hardly anybody is there it waits, but not for ever
      const L = F.G.filter(a => da(a) && a.begruesst).length;
      if (q.id !== 'schlafen' && L < Math.max(2, F.n * 0.5) && F.min < q.min + 25) return;
      // first everybody eats: while something is ready and somebody has had none, the next thing waits a while (a shower does not)
      if (q.id !== 'schlafen' && q.id !== 'schauer') {
        if (F.fertig > 0 && F.min < q.min + 24 && F.G.some(hungrig)) return;
        if (F.tisch && !D.einzeln && F.min > D.essen[0] + 25 && F.min < Math.min(q.min + 12, D.essen[1]) && F.G.some(nichts)) return; // prettier-ignore
      }
      q.war = true;
      if (F.min > q.min + 60 && q.id !== 'schlafen') return;
      const M = F.mach(q.id, { name: q.name, wartet: F.min < (q.min0 ?? q.min) + 60 });
      q.ging = !M.grund;
      if (M.warten && F.min < (q.min0 ?? q.min) + 60) {
        q.war = false;
        q.min0 = q.min0 ?? q.min;
        q.min = F.min + 3;
      }
    }
    // ---------------- one step ----------------
    function schritt(dt) {
      F.s += dt;
      F.nr++;
      // the night goes by in a few seconds while they all sleep
      // while they arrive it runs slower (forty metres on foot are not half an hour)
      const nacht = F.nacht && F.min < D.auf - 2 && F.G.every(a => a.zust === 'weg' || (a.drin && a.drin !== 'auto')); // prettier-ignore
      if (F.kommen && (F.min > D.von + 40 || F.G.every(a => a.begruesst && !a.traegt))) F.kommen = false;
      F.eile = nacht ? 30 : F.kommen ? 0.42 : 1;
      F.min += dt * TAKT * F.eile;
      api.dt = dt;
      AN.takt(F, dt, api);
      programm(dt);
      rost();
      if (F.tisch || F.ausgabe) bittet();
      if (D.feuer && P0.feuer && !F.feuerAn && F.min > D.feuer + 22 && F.min < 1440) brennt();
      for (const z of F.zelte) if (z.packt && z.auf > 0 && F.G[z.bringer].zust === 'steht') z.auf = Math.max(0.02, z.auf - dt / 7); // prettier-ignore
      if (D.fruehstueck && !F.frueh && F.min > D.fruehstueck[0] - 14) {
        F.frueh = true;
        F.auftisch = ['broetchen', 'kaffee', 'obst', 'eier'].map(was => ({ was, wer: -1, s: F.s }));
      }
      if (F.feuerAn && ((F.nacht && F.eile > 1) || F.min > D.bis - 3)) F.feuerAn = false;
      for (const a of F.G) einer(a, dt);
      // a wasp at the cake
      if (F.wespe) {
        if (F.s > F.wespe.bis) {
          const a = F.G[F.wespe.wer];
          if (a.pose === 'wedelt') pose(a, null);
          F.wespe = null;
        }
      } else if (!D.winter && F.min < 19 * 60 && F.nr % 50 === 0 && R() < 0.1) {
        const a = F.G.find(b => b.zust === 'sitzt' && b.teller === 'kuchen' && !b.pose);
        if (a) {
          F.wespe = { wer: a.i, bis: F.s + 3.4 };
          pose(a, 'wedelt');
          wort(a, 'wespe');
          F.E.push({ art: 'wespe', x: a.x, y: a.y });
        }
      }
      gespraech(dt);
      let S = 0;
      for (const s of N.sitze) if (s.wer !== null && s.art === 'sitzen') S++;
      mess.sitz.max = Math.max(mess.sitz.max, S);
      if (F.tisch) mess.schlange.max = Math.max(mess.schlange.max, F.tisch.L.filter(i => F.G[i].zust === 'wartet').length); // prettier-ignore
      for (const K of F.klos) mess.klo.max = Math.max(mess.klo.max, K.L.length);
      if (W.wc) mess.klo.max = Math.max(mess.klo.max, F.G.filter(a => a.drin && a.tun && a.tun.wc).length - 1);
      for (const a of F.G) {
        if (!da(a)) continue;
        if (a.kind && a.rennt) mess.toben += dt;
        if (a.v < 0.05) {
          const c = N.zelle(a.x, a.y);
          if (c >= 0 && N.platz[c] >= 0) mess.platz[N.platz[c]] += dt;
        }
      }
      if (F.G.every(a => a.zust === 'weg')) {
        if (F.M) F.M.schluss();
        F.M = null;
        F.ende = true;
      }
    }
    // who speaks: in every circle and at every table one after the other, two at a big one
    let gT = 0;
    const redner = new Map();
    function gespraech(dt) {
      gT -= dt;
      for (const a of F.G) if (a.redet) mess.reden += dt;
      if (gT > 0) return;
      gT = 0.5;
      const T = new Map();
      for (const a of F.G) {
        const k =
          a.zust === 'steht' && a.tun && a.tun.Q
            ? a.tun.Q
            : a.zust === 'sitzt' && a.tun.s && !a.tun.M && !a.tun.doest
              ? 's:' + a.tun.s.gr
              : null;
        if (!k) {
          if (a.zust !== 'gruesst' && a.zust !== 'moment') a.redet = false;
          continue;
        }
        if (!T.has(k)) T.set(k, []);
        T.get(k).push(a);
      }
      for (const [k, L] of T) {
        let q = redner.get(k);
        if (L.length < 2) {
          L[0].redet = false;
          continue;
        }
        if (!q || F.s > q.bis || !L.includes(q.a)) {
          for (const a of L) a.redet = false;
          const w = L.filter(a => !q || a !== q.a),
            a = wahl(w.length ? w : L);
          a.redet = true;
          if (L.length > 4) wahl(L).redet = true;
          if (q && R() < 0.3) F.E.push({ art: 'lachen', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i });
          else F.E.push({ art: 'reden', x: a.x, y: a.y, g: a.g, kind: a.kind, wer: a.i });
          if (R() < 0.3) wort(a, 'plausch');
          q = { a, bis: F.s + 2.2 + R() * 5 };
          redner.set(k, q);
          if (R() < 0.12) F.E.push({ art: 'klirren', x: a.x, y: a.y, g: a.g });
        }
      }
      if (F.E.length > 90) F.E.splice(0, F.E.length - 90);
    }
    F.takt = dt => {
      if (F.ende) return;
      let r = Math.min(dt, 1);
      while (r > 1e-6 && !F.ende) {
        const d = Math.min(0.1, r);
        schritt(d);
        r -= d;
      }
    };
    // everybody goes home now
    F.schluss = () => {
      if (F.M) F.M.schluss();
      F.M = null;
      for (const q of F.programm) q.war = true;
      for (const a of F.G) {
        a.heim = Math.min(a.heim, F.min);
        a.dann = null;
        if (a.zust === 'draussen') a.zust = 'weg';
        if (a.drin === 'auto' && F.autos[a.auto].zust === 'fern') a.zust = 'weg';
        if (a.tun && a.tun.bis) a.tun.bis = Math.min(a.tun.bis, F.min + 2);
      }
      for (const A of F.autos) if (A.zust === 'fern') A.zust = 'weg';
    };
    return F;
  }
  // the whole party at once, or up to a minute; nobody is left behind by a mistake: after twice the time it ends
  function durch(F, min = 1e9) {
    const max = F.s + ((F.D.bis - F.D.von) / TAKT) * 2;
    while (!F.ende && F.s < max && F.min < min) F.takt(0.1);
    return F;
  }
  return {
    FESTE,
    ZAHLEN,
    FIGUREN,
    KINDER,
    GETRAENK,
    TELLER,
    Z,
    LEIB,
    NAH,
    TAKT,
    netz,
    nahe,
    pfad,
    gerade,
    gaeste,
    kinderZahl,
    fest,
    durch,
    inP,
    zumRand,
    zurLinie,
    kasten,
    azVon,
    dreh,
    wuerfel,
  };
})();
if (typeof window !== 'undefined') window.GBGAESTE = GBGAESTE;
