// ===================== echt-bauen spiel: the building site sounds (GGTON) =====================
// Falko, 22.12.2026: „qualitativ extrem genau und dennoch gut spielbar mit Spaßeffekt“. Whoever watches a building going up – or builds it –
// hears what the hands do: it listens to the events of the stage (docs/plans/auftraege/echt-bauen.md, „Ereignisse“) and plays the sound of
// each stroke at its place. The sounds themselves are computed (gg_schau_klang.js), footsteps are the game's recordings. It changes
// nothing, holds nothing up and is silent when nobody shows a building.
//   schau:griff   a long movement starts: the drill, the saw, the tape, the brush … repeat until it ends. `takt`: how much faster than in
//                 nature the film runs just now, `dauer`: how long it takes, in seconds of work (as for GGHAND.schlaege)
//   schau:schlag  the moment something hits: hammer, mallet, tamper, spade, shovel – no strike told within 1.6 s: it keeps the beat itself
//   schau:teil    a part comes to rest: wood, board, glass, stone, metal, gravel, by its weight
// Everything goes through the game's effects volume (audio/audio.js) and gets quieter and duller with the distance from the eye.
//   GGTON.umgebung({ raw: () => { ctx, sfx } | null, ohr: () => { p: [x, y, z], r: [rx, ry] }, schritt(x, y, laut), wo(wer),
//                    tempo() → how much faster than in nature the film runs now, jetzt(), teilort(id) → where a part of the building sits,
//                    geher() → [[who, x, y] …] the others while one builds by hand: their steps })
//   GGTON.verbinde(KERN)  listens from now on · GGTON.spiele(art, [x, y, z] | null, { kg, p, laut, nach }) one sound · GGTON.still()
//   GGTON.dauer(art, an)  a loop that is steered: { vol(0…1), tempo(rate), aus() } · GGTON.schlagen(art, an, n) the blow of a movement
//   GGTON.probe(art | null)  a game of skill makes the sounds of this movement itself (gg_schau_leben.js)
//   GGTON.S.gespielt      what was played last (tests); da: a sound card was there and it sounded
import { GGGRIFFE } from './gg_hand_griffe.js';
import { GGKLANG } from './gg_schau_klang.js';
export const GGTON = (() => {
  const S = { gespielt: [], gerechnet: 0, ms: 0, an: true, stimmen: 0, probe: null, selbst: false };
  const LEER = { raw: () => null, ohr: () => null, schritt: null, wo: () => null, leerlauf: null };
  let U = LEER,
    KERN = null,
    aus = null; // takes the per-frame callback off
  const BUF = new Map(), // 'art|variant|weight|…' → AudioBuffer
    WARTE = [], // what is computed in idle moments: [art, options]
    LAUF = new Map(); // person → the movement that is going on
  let schritt = null,
    folge = null, // the steps of the plan
    plan = null, // Map: part id → { lager, name, kg }
    tempo = 1, // seconds of work in one second of film
    pause = false,
    zuletzt = {}, // when a blow of this kind sounded last
    teileT = [],
    geplant = 0;
  const zuf = (a, b) => a + Math.random() * (b - a);
  // The clock is the world's own: what the pictures brought. The film runs by it too – a test that plays ten seconds of film in one
  // second of the clock on the wall must not lose the saw to „never more than eight sounds in a second“. Between two shows the wall's goes on.
  const wand = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  let uhr = 0,
    uhrT = wand();
  const jetzt = () => (U.jetzt ? U.jetzt() : aus ? uhr : uhr + wand() - uhrT);
  // ---------------- buffers ----------------
  const KLASSEN = [1, 3, 8, 20, 50, 120]; // weights: near enough sounds the same
  const klasse = kg => KLASSEN.reduce((b, k) => (Math.abs(Math.log(k / kg)) < Math.abs(Math.log(b / kg)) ? k : b), 1);
  const LAENGE = [-0.4, 0, 0.5, 1]; // screws: in the time lapse, short, middling, long
  const NACH_KG = { holz: 1, platte: 1, stein: 1, kies: 1 };
  function optionen(art, o = {}) {
    const q = { nr: o.nr || 0 };
    if (NACH_KG[art]) q.kg = klasse(Math.max(0.5, o.kg || 8));
    if (art === 'nagel') q.p = o.p >= 0.96 ? 1 : Math.round((o.p || 0) * 4) / 4;
    if (art === 'schrauber' || art === 'bohrer')
      q.p = o.p === undefined ? 0.5 : LAENGE.reduce((b, k) => (Math.abs(k - o.p) < Math.abs(b - o.p) ? k : b));
    if (art === 'saege') q.zug = !!o.zug;
    if (art === 'stab') q.f = o.f || [392, 523.25];
    if (art === 'ukulele') q.lied = o.lied || 'richtfest';
    return q;
  }
  const name = (art, q) => art + '|' + JSON.stringify(q);
  function puffer(art, q) {
    const k = name(art, q),
      r = U.raw();
    let b = BUF.get(k);
    if (b || !r) return b || null;
    const t0 = wand(),
      x = GGKLANG.rechne(art, art === 'ukulele' ? { ...GGKLANG[q.lied](), nr: 0 } : q);
    if (!x) return null;
    b = r.ctx.createBuffer(1, x.length, GGKLANG.SR);
    if (b.copyToChannel) b.copyToChannel(x, 0);
    else b.getChannelData(0).set(x);
    BUF.set(k, b);
    S.gerechnet++;
    S.ms = Math.round((S.ms + (wand() - t0) * 1000) * 10) / 10;
    return b;
  }
  // computed ahead, one per idle moment, so that no picture waits for a sound (what comes too early for that is computed then and there: 2 to
  // 10 ms, the longest 35 – better a picture a little late than a saw nobody hears)
  function vormerken(art, q, vorn) {
    const k = name(art, q);
    if (BUF.has(k)) return;
    const i = WARTE.findIndex(w => name(w[0], w[1]) === k);
    if (i >= 0) {
      if (vorn) WARTE.unshift(WARTE.splice(i, 1)[0]);
    } else WARTE[vorn ? 'unshift' : 'push']([art, q]);
    weiter();
  }
  function bereite(art, o) {
    const n = (GGKLANG.ARTEN[art] || { n: 0 }).n;
    for (let nr = 0; nr < n; nr++) vormerken(art, optionen(art, { ...o, nr }));
  }
  function weiter() {
    if (geplant || !WARTE.length) return;
    const ruf =
      U.leerlauf ||
      (typeof requestIdleCallback === 'function'
        ? f => requestIdleCallback(f, { timeout: 1500 })
        : f => setTimeout(f, 60));
    geplant = 1;
    ruf(() => {
      geplant = 0;
      if (!S.an || !U.raw()) {
        WARTE.length = 0;
        return;
      }
      const w = WARTE.shift();
      if (w) puffer(w[0], w[1]);
      weiter();
    });
  }
  // ---------------- one sound at its place ----------------
  let letzte = {};
  function variante(art) {
    const n = (GGKLANG.ARTEN[art] || { n: 1 }).n;
    let k = Math.floor(Math.random() * n);
    if (n > 1 && k === letzte[art]) k = (k + 1) % n;
    return (letzte[art] = k);
  }
  // how it reaches the ear: half as loud at 14 m (the stage's camera stands 7 to 12 m off; the garden's birds and wind lie at −31 dB, a
  // hammer at that distance at −20, a brush below the birds), duller far away, from its side
  function weg(an) {
    const O = an && U.ohr();
    if (!O) return { v: an ? 0.6 : 1, pan: 0, lp: 14000, d: 0 };
    const dx = an[0] - O.p[0],
      dy = an[1] - O.p[1],
      dz = (an[2] || 0) - O.p[2],
      d = Math.hypot(dx, dy, dz) || 0.01;
    return {
      d,
      v: 1 / (1 + (d / 14) * (d / 14)),
      pan: Math.max(-0.85, Math.min(0.85, ((dx * O.r[0] + dy * O.r[1]) / d) * Math.min(1, d / 2))),
      lp: Math.max(1100, 14500 - d * 170),
    };
  }
  function knoten(r, b, w, laut, nach, dumpf, rate) {
    const c = r.ctx,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = zuf(0.97, 1.03) * (rate || 1);
    f.type = 'lowpass';
    f.frequency.value = Math.min(w.lp, dumpf || 20000);
    f.Q.value = 0.5;
    g.gain.value = laut;
    s.connect(f);
    f.connect(g);
    let z = g;
    if (w.pan && c.createStereoPanner) {
      z = c.createStereoPanner();
      z.pan.value = w.pan;
      g.connect(z);
    }
    z.connect(r.sfx);
    const t = c.currentTime + 0.006 + nach;
    s.start(t);
    S.stimmen++;
    s.onended = () => S.stimmen--;
    return { s, g, bis: t + b.duration / s.playbackRate.value };
  }
  // In the time lapse forty boards sit down in ten seconds: the same sound again only after a moment, and never more than eight in a
  // second – what falls out was not to be told apart anyway. Two of the eight are kept for the work itself: saw, drill, hammer, spade
  const ENGER = {
    beton: 0.9,
    wasser: 1.4,
    kies: 0.4,
    erdwurf: 0.34,
    mischen: 0.7,
    platte: 0.17,
    holz: 0.17,
    stein: 0.17,
    blech: 0.25,
    glas: 0.25,
    schrauben: 0.3,
    schrauber: 0.4,
    waage: 0.4,
    massband: 0.6,
    massbandzu: 0.6,
    pinsel: 0.45,
    abziehen: 0.9,
  };
  const TEIL = { holz: 1, platte: 1, stein: 1, kies: 1, erdwurf: 1, blech: 1, glas: 1, schrauben: 1, beton: 1 };
  const IMMER = { stab: 1, scherben: 1, becher: 1, ukulele: 1, werkzeugkiste: 1, einschenken: 1 };
  let lastT = {},
    takte = [],
    hand = null; // natur-trupp: whose movement sounds just now
  function zuDicht(art, t) {
    if (IMMER[art]) return false;
    // (natur-trupp: of one pair of hands – two who pour side by side are heard both, only never in the same moment)
    const eng = ENGER[art] || 0,
      k = art + (hand ?? '');
    if (
      Math.abs(t - (lastT[k] ?? -9)) < eng ||
      Math.abs(t - (lastT[art] ?? -9)) < (hand == null ? eng : Math.min(eng, 0.12))
    )
      return true;
    takte = takte.filter(q => t - q < 1);
    if (takte.length >= (TEIL[art] ? 6 : 8)) return true;
    lastT[art] = lastT[k] = t;
    takte.push(t);
    return false;
  }
  const HALL = { nagel: 1, schlag: 1, stampfer: 1 }; // a blow comes back from the edge of the wood
  function spiele(art, an, o = {}) {
    if (!S.an || !GGKLANG.ARTEN[art] || zuDicht(art, jetzt() + (o.nach || 0))) return null;
    const w = weg(an),
      laut = (o.laut === undefined ? 1 : o.laut) * w.v;
    const e = {
      art,
      an: an ? an.slice() : null,
      laut: +laut.toFixed(3),
      d: +w.d.toFixed(1),
      kg: o.kg,
      p: o.p,
      da: false,
    }; // da: it sounded
    S.gespielt.push(e);
    if (S.gespielt.length > 60) S.gespielt.shift();
    const r = U.raw();
    if (!r || laut < 0.012 || S.stimmen > 14) return null;
    const q = optionen(art, { ...o, nr: variante(art) });
    // another variant of it that is ready will do
    if (!BUF.has(name(art, q)))
      for (let nr = 0; nr < GGKLANG.ARTEN[art].n; nr++) if (BUF.has(name(art, { ...q, nr }))) q.nr = nr;
    const b = puffer(art, q);
    if (!b) return null;
    const k = knoten(r, b, w, laut * zuf(0.86, 1), o.nach || 0, 0, o.rate);
    e.da = true;
    if (HALL[art] && tempo <= 2 && w.d < 45)
      knoten(r, b, { ...w, pan: -w.pan * 0.6 }, laut * 0.065, (o.nach || 0) + zuf(0.19, 0.25), 1500);
    return k;
  }
  function stumm(k, sanft = 0.08) {
    if (!k || !k.g) return;
    const r = U.raw();
    if (!r) return;
    try {
      k.g.gain.setTargetAtTime(0, r.ctx.currentTime, sanft / 2.5);
      k.s.stop(r.ctx.currentTime + sanft * 1.6);
    } catch (e) {}
  }
  // a loop whose strength and speed follow the hand (the drill, the water of a game of skill)
  function dauer(art, an) {
    const r = S.an ? U.raw() : null,
      b = r && puffer(art, optionen(art));
    S.gespielt.push({ art, an, laut: 1, dauer: true });
    if (!b) return { vol() {}, tempo() {}, aus() {} };
    const w = weg(an),
      k = knoten(r, b, w, 0.0001, 0);
    k.s.loop = true;
    k.s.playbackRate.value = 1;
    return {
      vol: v => k.g.gain.setTargetAtTime(Math.max(0, v) * w.v, r.ctx.currentTime, 0.03),
      tempo: v => k.s.playbackRate.setTargetAtTime(Math.max(0.2, v), r.ctx.currentTime, 0.04),
      aus: () => stumm(k, 0.12),
    };
  }
  // ---------------- what a movement sounds like ----------------
  const text = () =>
    schritt
      ? [schritt.titel, schritt.was]
          .concat(schritt.material || [], schritt.werkzeug || [])
          .join(' ')
          .toLowerCase()
      : '';
  const istKies = () => /schotter|kies|splitt|sand\b/.test(text()),
    istBeton = () => /beton|mörtel|estrich/.test(text()),
    nagelt = () => /nagel|nägel|drahtstift/.test(text());
  // what is poured: concrete, crushed stone, soil – or water
  function giesst(L) {
    const n = (((plan && L.teil && plan.get(L.teil)) || {}).name || '').toLowerCase(),
      t = n || text();
    if (/angieß|gießkanne|wasser(?!waage)/.test(n)) return 'wasser';
    if (/fundament|beton|mörtel/.test(t)) return 'beton';
    if (/schotter|kies|splitt|\bsand\b/.test(t)) return 'kies';
    if (/boden|erde|aushub|loch/.test(n)) return 'erdwurf';
    return L.lager === 'schuett' ? 'kies' : istBeton() ? 'beton' : 'wasser';
  }
  // The figures' movements go round and round (gg/gg_hand_griffe.js): how long one round takes and when in it something is heard – in
  // seconds of work, as there. The stage tells the blows as they fall; without that the same table keeps the beat.
  // HIEB: what hits. nr: which blow of the round – the hammer taps a nail twice, then drives it with three; the spade cuts, then tips
  const HIEB = {
    haemmern: { takt: 5.2, bei: [0.75, 1.35, 2.35, 3.15, 3.95] },
    klopfen: { takt: 2.4, bei: [0.45, 1.05, 1.65] },
    stampfen: { takt: 1.25, bei: [0.72] },
    graben: { takt: 5.4, bei: [1.15, 4] },
    schaufeln: { takt: 3.6, bei: [0.7, 2.35] },
  };
  // in the time lapse the arm is quicker than any arm; the ear gets the blows it can believe (least time between two on the screen)
  const ENG = { haemmern: 0.24, klopfen: 0.3, stampfen: 0.42, graben: 0.4, schaufeln: 0.4 };
  // (natur-trupp: … of one arm. Two who dig side by side are heard both, only never in the same moment)
  function hieb(art, an, nr, allein, wer = 0) {
    const j = jetzt(),
      k = art + wer;
    if (j - (zuletzt[k] || -9) < ENG[art] || j - (zuletzt[art] || -9) < 0.12) return null;
    zuletzt[art] = zuletzt[k] = j;
    const n = nr % HIEB[art].bei.length;
    if (art === 'haemmern') {
      const laut = [0.45, 0.55, 0.9, 1, 1][n];
      return nagelt() || allein
        ? spiele('nagel', an, { p: [0, 0.1, 0.4, 0.75, 1][n], laut })
        : spiele('schlag', an, { laut });
    }
    if (art === 'klopfen') {
      if (/stein|platte|pflaster|mauer/.test(text())) spiele('stein', an, { kg: 20, laut: 0.16 });
      return spiele('gummi', an, { laut: [0.8, 0.9, 1][n] });
    }
    if (art === 'stampfen') return spiele('stampfer', an);
    const kies = art === 'schaufeln' && istKies();
    if (n === 0) {
      if (allein) spiele('erdwurf', an, { nach: 0.7, laut: 0.8 });
      return kies ? spiele('schaufel', an) : spiele('spaten', an, { laut: art === 'graben' ? 1 : 0.8 });
    }
    return spiele(kies ? 'kies' : 'erdwurf', an, { kg: 3, laut: 0.8 });
  }
  // FAHRT: what runs. toene: [when, how it sounds]; treffer: the moments the stage tells – they set this clock right
  const FAHRT = {
    // the clutch lets go at 2.3 s; the machine starts so that it does (quicker film: a shorter screw)
    schrauben: {
      takt: 3.6,
      treffer: [2.3],
      toene: [
        [L => 2.3 - (0.8 + 0.75 * laenge(L)) * eile(L), L => spiele('schrauber', L.an, { p: laenge(L), laut: 0.9 })],
      ],
    },
    bohren: {
      takt: 3.2,
      treffer: [1.95],
      toene: [[0.42, L => spiele('bohrer', L.an, { p: eile(L) > 2.2 ? -0.4 : eile(L) > 1.3 ? 0 : 0.5, laut: 0.9 })]],
    },
    saegen: {
      takt: 1.3,
      treffer: [0.42],
      toene: [
        [0.05, L => spiele('saege', L.an, { laut: 0.9, rate: zug(L) })],
        [0.7, L => spiele('saege', L.an, { zug: true, laut: 0.9, rate: zug(L) })],
      ],
      aus: L => L.t > 3 && spiele('abschnitt', L.an, { laut: 0.7, nach: 0.1 }),
    },
    messen: {
      takt: 5,
      toene: [
        [0.4, L => spiele('massband', L.an)],
        [3.75, L => spiele('massbandzu', L.an)],
      ],
    },
    wasserwaage: { takt: 5, treffer: [0.75], toene: [[0.72, L => spiele('waage', L.an)]] },
    giessen: {
      takt: 6,
      toene: [
        [0.9, L => spiele(giesst(L), L.an, { kg: 20 })],
        [2.6, L => spiele(giesst(L), L.an, { kg: 20, laut: 0.9 })],
      ],
    },
    mischen: {
      takt: 3,
      treffer: [0.6, 2.1],
      toene: [
        [0.5, L => spiele('mischen', L.an)],
        [2, L => spiele('mischen', L.an, { laut: 0.9 })],
      ],
    },
    streichen: {
      takt: 4.4,
      toene: [0.05, 0.8, 1.55, 2.3].map(t => [t, L => spiele('pinsel', L.an)]),
    },
    abziehen: {
      takt: 4.6,
      toene: [
        [0.5, L => spiele('abziehen', L.an)],
        [1.85, L => spiele('abziehen', L.an, { laut: 0.9 })],
      ],
    },
    schneiden: { takt: 3.2, toene: [[0.6, L => spiele('messer', L.an)]] },
    holen: { takt: 99, toene: [[0.5, L => L.lager === 'klein' && spiele('schrauben', L.an, { laut: 0.8 })]] },
  };
  // how fast it goes on the screen: the film's time lapse times the figure's own hurry; how long a screw that leaves time for (0 … 1), how
  // much quicker the saw sounds
  const eile = L => tempo * L.f,
    laenge = L => LAENGE.reduce((b, q) => (0.8 + 0.75 * q <= 1.75 / eile(L) ? q : b)),
    zug = L => Math.max(1, Math.min(1.3, (0.45 * eile(L)) / 0.56));
  // a part that comes to rest: by where it lies in the store, else by its name
  function stoff(t) {
    const l = t.lager,
      n = (t.name || '').toLowerCase(),
      kg = t.kg || 0;
    if (/schnur|markier|dichtband|rispenband|trennstreifen|^loch\b|aushub|abgetragen/.test(n)) return null;
    if (/folie|vlies|pappe|dämmung/.test(n)) return 'bahn';
    if (l === 'glas') return 'glas';
    if (l === 'schuett') return /fundament|beton/.test(n) ? 'beton' : 'kies';
    if (l === 'stein' || l === 'holz' || l === 'blech') return l;
    if (l === 'platten' || l === 'bretter') return 'platte';
    if (/baum|strauch|pflanze|t[oö]pf|kübel|tomate|erdbeere|salat|rose\b|kräuter|füllung/.test(n)) return 'topf';
    if (/tonne|fass|tank|wassersack/.test(n)) return 'platte';
    if (/ofen|rohr|gitter|haube|grill|rost\b/.test(n)) return 'blech';
    if (/tisch|bank|stuhl|bock|kiste/.test(n)) return 'holz';
    if (l === 'klein') return kg <= 3 ? 'schrauben' : 'holz';
    if (/glas|scheibe|fenster(?!bank)/.test(n)) return 'glas';
    if (/schotter|kies|splitt|\bsand\b|erde/.test(n)) return 'kies';
    if (/beton/.test(n) && !/platte|stein/.test(n)) return 'beton';
    if (/stein|findling|gabion|pflaster/.test(n)) return 'stein';
    if (/blech|rinne|fallrohr/.test(n)) return 'blech';
    if (/schraube|winkel|schuh|nagel|beschlag/.test(n)) return 'schrauben';
    if (/platte|brett|diele|schalung|schindel/.test(n)) return 'platte';
    return 'holz';
  }
  // ---------------- the events ----------------
  // how long a movement lasts, in seconds of work: told by the stage, else out of the plan
  function dauerVon(d) {
    if (d.dauer > 0) return d.dauer;
    const g =
      schritt && (schritt.griffe || []).find(q => q.art === d.art && q.wer === d.wer && (!d.teil || q.teil === d.teil));
    return g && g.dauer ? Math.max(1.4, Math.min(8, g.dauer)) : 4.2;
  }
  function beende(wer, ruhig) {
    const L = LAUF.get(wer);
    if (!L) return;
    LAUF.delete(wer);
    stumm(L.klang, 0.1);
    const W = FAHRT[L.art];
    if (!ruhig && W && W.aus && S.probe !== L.art) W.aus(L);
  }
  function griff(d) {
    if (!d || !d.art) return;
    takten();
    const wer = d.wer || 0;
    beende(wer);
    if (d.takt > 0) tempo = Math.max(0.25, Math.min(12, d.takt));
    const t = d.teil && plan && plan.get(d.teil);
    const L = {
      art: d.art,
      an: d.an || null,
      wer,
      t: 0,
      a: 0, // where in its round the movement begins, how much faster than normal it goes
      f: 1,
      n: 0, // blows so far
      nr: -1, // the last moment of the rounds that sounded
      naechst: 0,
      dauer: dauerVon(d),
      hoert: false,
      klang: null,
      teil: d.teil || null,
      lager: t && t.lager,
      neben: !!d.neben, // natur-trupp: somebody sawing beside the work of the step
    };
    // the figure fits its rounds into that time (gg_hand_griffe.js zeit): it begins at a and goes f times as fast
    const D = GGGRIFFE.ART && GGGRIFFE.ART[d.art];
    if (D && D.takt && GGGRIFFE.zeit) {
      const z = GGGRIFFE.zeit(D, L.dauer);
      L.a = z.a || 0;
      L.f = z.f > 0 ? z.f : 1;
    }
    LAUF.set(wer, L);
  }
  // one movement a little further on (dt in seconds of work): whatever is due between then and now
  function laute(L, dt) {
    // the figure's own clock: a … b (from the very first moment on also what lies before its beginning)
    const erst = L.t === 0,
      a = erst ? -1 : L.a + L.f * L.t,
      b = L.a + L.f * (L.t += dt);
    if (S.probe === L.art) return;
    // natur-trupp: beside it one hears only where there is room between the sounds of the work itself
    if (
      L.neben &&
      (jetzt() - (takte[takte.length - 2] ?? -9) < 1 || [...LAUF.values()].some(q => !q.neben && FAHRT[q.art]))
    )
      return;
    const H = HIEB[L.art];
    if (H) {
      // told by the stage – else its first round is waited for and then the beat kept here
      if (L.hoert || L.t < H.bei[0] + 0.5) return;
      faellig(L, H.takt, H.bei, L.nr < 0 ? -1 : a, b, (i, r) => hieb(L.art, L.an, r * H.bei.length + i, false, L.wer));
      return;
    }
    if ((L.art === 'tragen' || L.art === 'holen') && U.schritt && !S.selbst && L.t >= L.naechst) {
      const p = (U.wo && U.wo(L.wer)) || L.an;
      if (p) U.schritt(p[0], p[1], 0.22);
      L.naechst = L.t + 0.52;
    }
    const W = FAHRT[L.art];
    if (!W) return;
    faellig(
      L,
      W.takt,
      W.toene.map(q => (typeof q[0] === 'function' ? q[0](L) : q[0])),
      // (natur-trupp: a moment that depends on the time lapse can jump back over now when the film gets quicker – it is made up for)
      W.toene.some(q => typeof q[0] === 'function') ? a - 1.5 : a,
      b,
      i => {
        hand = L.wer;
        const k = W.toene[i][1](L);
        hand = null;
        if (k && k.g) L.klang = k;
      }
    );
  }
  // each moment of the round once, in order
  function faellig(L, T, bei, a, b, fn) {
    for (let i = 0; i < bei.length; i++) {
      const r = Math.floor((b - bei[i]) / T + 1e-9);
      if (r < 0 || r * T + bei[i] <= a - 1e-9) continue;
      const nr = r * bei.length + i;
      if (nr <= L.nr) continue;
      L.nr = nr;
      fn(i, r);
    }
  }
  function takt(dt) {
    uhr += dt;
    uhrT = wand();
    if (pause) return;
    // the time lapse as it is just now (the stage changes it within a movement)
    const v = U.tempo ? U.tempo() : 0;
    if (v > 0) tempo = Math.max(0.25, Math.min(14, v));
    for (const L of [...LAUF.values()]) {
      laute(L, dt * tempo);
      if (L.t > L.dauer + 0.05) beende(L.wer);
    }
    if (S.selbst && U.geher && U.schritt) for (const g of U.geher()) geht(g[0], g[1], g[2]);
    if (!LAUF.size && !schritt && aus) {
      aus();
      aus = null;
      uhrT = wand();
    }
  }
  // building by hand the others walk about freely: a step every 0.7 m (somebody put elsewhere makes none)
  const FUSS = new Map();
  function geht(w, x, y) {
    const f = FUSS.get(w),
      d = f ? Math.hypot(x - f[0], y - f[1]) : 9;
    if (d < 0.7) return;
    if (d < 2) U.schritt(x, y, 0.2);
    FUSS.set(w, [x, y]);
  }
  function takten() {
    if (aus || !KERN || !KERN.tick) return;
    uhr = jetzt();
    uhrT = wand();
    aus = KERN.tick(takt, 'gg/gg_schau_ton');
  }
  // a part without a place sounds where somebody works
  function ort() {
    let an = null;
    for (const L of LAUF.values()) if (L.an && (L.art === 'setzen' || L.art === 'legen' || !an)) an = L.an;
    return an || (U.bau && U.bau() && U.bau().mitte) || null;
  }
  function teil(d) {
    const j = jetzt();
    // a jump to another step sets many parts at once: it stays quiet
    teileT = teileT.filter(t => j - t < 0.35);
    teileT.push(j);
    if (teileT.length > 4) return;
    const t = Object.assign({}, plan && plan.get(d.id), d),
      a = stoff(t);
    if (!a) return;
    const wo = d.an || (U.teilort && U.teilort(d.id)) || ort();
    // felt, fleece, foil: unrolled with a swish
    if (a === 'bahn') {
      spiele('pinsel', wo, { laut: 2 });
      return;
    }
    if (a === 'topf') {
      spiele('stein', wo, { kg: 30, laut: 0.4 });
      spiele('erdwurf', wo, { laut: 0.5, nach: 0.05 });
      return;
    }
    spiele(a, wo, { kg: t.kg, laut: Math.min(1.1, 0.62 + 0.09 * Math.log2(1 + (t.kg || 6))) });
  }
  let vorab = null; // the stage stands on its first step before it says that it starts
  function start(d) {
    const s = schritt && jetzt() - (vorab || 0) < 1.5 ? schritt : null;
    still();
    schritt = s;
    plan = null;
    tempo = 1;
    pause = false;
    zuletzt = {};
    lastT = {};
    takte = [];
    S.selbst = !!d && d.art === 'selbst';
    FUSS.clear();
    const W = (d && d.plan) || (U.bau && (U.bau(d && d.id) || {}).plan),
      T = W && W.teile;
    folge = (W && W.schritte) || null;
    if (Array.isArray(T)) plan = new Map(T.map(t => [t.id, t]));
    // what every site needs, then what the first step needs
    for (const a of ['holz', 'spaten', 'stab', 'einschenken']) bereite(a);
  }
  const FUER = {
    haemmern: 'nagel',
    klopfen: 'gummi',
    stampfen: 'stampfer',
    graben: 'spaten',
    schaufeln: 'schaufel',
    schrauben: 'schrauber',
    bohren: 'bohrer',
    saegen: 'saege',
    mischen: 'mischen',
    abziehen: 'abziehen',
    streichen: 'pinsel',
    messen: 'massband',
    wasserwaage: 'waage',
  };
  function neuerSchritt(d) {
    for (const w of [...LAUF.keys()]) beende(w, true);
    schritt = (d && d.schritt) || null;
    vorab = jetzt();
    takten();
    if (!S.an || !U.raw()) return;
    // this step's sounds and the next one's; the tunes and the shards in good time
    for (const s of [schritt, folge && folge[(d && d.nr) || 0]]) {
      for (const g of (s && s.griffe) || []) {
        if (g.art === 'schrauben') for (const p of LAENGE) bereite('schrauber', { p });
        else if (g.art === 'bohren') for (const p of [-0.4, 0, 0.5]) bereite('bohrer', { p });
        else if (g.art === 'saegen') for (const zug of [false, true]) bereite('saege', { zug });
        else if (FUER[g.art]) bereite(FUER[g.art]);
        if (g.art === 'giessen') bereite(istBeton() ? 'beton' : 'kies', { kg: 20 });
        if (g.art === 'schaufeln') bereite('kies', { kg: 3 });
      }
      if (s && /dachstuhl|sparren/i.test(s.phase + s.titel))
        for (const a of ['ukulele', 'scherben', 'becher']) bereite(a, { lied: 'richtfest' });
    }
    if (d && d.n && d.nr >= d.n - 2) for (const a of ['ukulele', 'werkzeugkiste']) bereite(a, { lied: 'feierabend' });
  }
  function still() {
    for (const w of [...LAUF.keys()]) beende(w, true);
    schritt = null;
  }
  const nah = (p, q) => (p && q ? Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) : 9);
  const los = {}; // blows of a movement that was never announced
  let ab = [];
  function verbinde(kern) {
    for (const f of ab) f();
    KERN = kern;
    ab = [
      kern.on('schau:start', start),
      kern.on('schau:schritt', neuerSchritt),
      kern.on('schau:griff', griff),
      kern.on('schau:neben', d => d && !LAUF.has(d.wer) && griff({ ...d, neben: true })), // natur-trupp
      kern.on('schau:schlag', d => {
        if (!d || !d.art || S.probe === d.art) return;
        let L = null;
        for (const q of LAUF.values()) if (q.art === d.art && (!L || nah(q.an, d.an) < nah(L.an, d.an))) L = q;
        if (HIEB[d.art]) {
          if (L) L.hoert = true;
          return hieb(
            d.art,
            d.an || (L && L.an),
            L ? L.n++ : (los[d.art] = (los[d.art] || 0) + 1),
            false,
            L ? L.wer : 0
          );
        }
        // a moment of a running movement: its clock is set right
        const W = FAHRT[d.art];
        if (!L || !W || !W.treffer) return;
        const jetzig = L.a + L.f * L.t;
        let best = 9;
        for (const q of W.treffer) {
          const z = Math.max(0, Math.round((jetzig - q) / W.takt)) * W.takt + q;
          if (Math.abs(z - jetzig) < Math.abs(best)) best = z - jetzig;
        }
        if (Math.abs(best) < 1.2) L.t = Math.max(0.001, L.t + best / L.f);
      }),
      kern.on('schau:teil', d => d && teil(d)),
      kern.on('schau:phase', d => d && !d.zu && still()), // the last step is done
      kern.on('schau:pause', d => {
        pause = !!(d && d.an);
        if (pause) for (const L of LAUF.values()) stumm(L.klang, 0.12);
      }),
      kern.on('schau:ende', () => still()),
    ];
    return ab;
  }
  return {
    S,
    umgebung: o => (U = Object.assign({}, LEER, o)),
    verbinde,
    spiele,
    stumm,
    dauer,
    schlagen: (art, an, n) => {
      zuletzt[art] = zuletzt[art + 0] = -9;
      if (HIEB[art])
        return hieb(
          art,
          an,
          art === 'haemmern' ? Math.min(4, (n || 0) + 1) : art === 'graben' || art === 'schaufeln' ? 0 : n || 0,
          true
        );
      return art === 'saegen' ? spiele('saege', an, { zug: (n || 0) % 2 === 1 }) : null;
    },
    probe: art => (S.probe = art || null),
    still,
    bereite,
    takt,
    stoff,
    an: v => (v === undefined ? S.an : ((S.an = !!v), S.an || still(), S.an)),
    tempo: v => (v ? (tempo = v) : tempo),
    _lauf: () => [...LAUF.values()], // (tests: the running movements themselves)
    laeuft: () => [...LAUF.values()].map(L => ({ wer: L.wer, art: L.art, t: +L.t.toFixed(2), n: L.n })),
    HIEB,
    FAHRT,
  };
})();
if (typeof window !== 'undefined') window.GGTON = GGTON;
