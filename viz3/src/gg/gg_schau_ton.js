// ===================== echt-bauen spiel: the building site sounds (GGTON) =====================
// Falko, 22.12.2026: „qualitativ extrem genau und dennoch gut spielbar mit Spaßeffekt“. Whoever watches a building going up – or builds it –
// hears what the hands do: it listens to the events of the stage (docs/plans/auftraege/echt-bauen.md, „Ereignisse“) and plays the sound of
// each stroke at its place. The sounds themselves are computed (gg_schau_klang.js), footsteps are the game's recordings. It changes
// nothing, holds nothing up and is silent when nobody shows a building.
//   schau:griff   a long movement starts: the drill, the saw, the tape, the brush … repeat until it ends. `takt`: how much faster than in
//                 nature the film runs just now, `dauer` (if the stage tells it): how long it takes on the screen, in seconds
//   schau:schlag  the moment something hits: hammer, mallet, tamper, spade, shovel – no strike told within 1.6 s: it keeps the beat itself
//   schau:teil    a part comes to rest: wood, board, glass, stone, metal, gravel, by its weight
// Everything goes through the game's effects volume (audio/audio.js) and gets quieter and duller with the distance from the eye.
//   GGTON.umgebung({ raw: () => { ctx, sfx } | null, ohr: () => { p: [x, y, z], r: [rx, ry] }, schritt(x, y, laut), wo(wer), jetzt() })
//   GGTON.verbinde(KERN)  listens from now on · GGTON.spiele(art, [x, y, z] | null, { kg, p, laut, nach }) one sound · GGTON.still()
//   GGTON.dauer(art, an)  a loop that is steered: { vol(0…1), tempo(rate), aus() } · GGTON.schlagen(art, an, n) the blow of a movement
//   GGTON.probe(art | null)  a game of skill makes the sounds of this movement itself (gg_schau_leben.js)
//   GGTON.S.gespielt      what was played last (tests)
import { GGKLANG } from './gg_schau_klang.js';
export const GGTON = (() => {
  const S = { gespielt: [], gerechnet: 0, ms: 0, an: true, stimmen: 0, probe: null };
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
  const jetzt = () =>
    U.jetzt ? U.jetzt() : (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
  // ---------------- buffers ----------------
  const KLASSEN = [1, 3, 8, 20, 50, 120]; // weights: near enough sounds the same
  const klasse = kg => KLASSEN.reduce((b, k) => (Math.abs(Math.log(k / kg)) < Math.abs(Math.log(b / kg)) ? k : b), 1);
  const NACH_KG = { holz: 1, platte: 1, stein: 1, kies: 1 };
  function optionen(art, o = {}) {
    const q = { nr: o.nr || 0 };
    if (NACH_KG[art]) q.kg = klasse(Math.max(0.5, o.kg || 8));
    if (art === 'nagel') q.p = o.p >= 0.96 ? 1 : Math.round((o.p || 0) * 4) / 4;
    if (art === 'schrauber' || art === 'bohrer') q.p = o.p === undefined ? 0.5 : o.p < 0.34 ? 0 : o.p < 0.75 ? 0.5 : 1;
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
    const t0 = jetzt(),
      x = GGKLANG.rechne(art, art === 'ukulele' ? { ...GGKLANG[q.lied](), nr: 0 } : q);
    if (!x) return null;
    b = r.ctx.createBuffer(1, x.length, GGKLANG.SR);
    if (b.copyToChannel) b.copyToChannel(x, 0);
    else b.getChannelData(0).set(x);
    BUF.set(k, b);
    S.gerechnet++;
    S.ms = Math.round((S.ms + (jetzt() - t0) * 1000) * 10) / 10;
    return b;
  }
  // computed ahead, one per idle moment, so that no picture waits for a sound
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
  // the long ones are never computed while a picture waits: not ready yet – then this once without a sound
  const LANG = {
    schrauber: 1,
    bohrer: 1,
    wasser: 1,
    beton: 1,
    einschenken: 1,
    ukulele: 1,
    kies: 1,
    mischen: 1,
    abziehen: 1,
  };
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
  function knoten(r, b, w, laut, nach, dumpf) {
    const c = r.ctx,
      s = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    s.buffer = b;
    s.playbackRate.value = zuf(0.97, 1.03);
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
  // second – what falls out was not to be told apart anyway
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
  const IMMER = { stab: 1, scherben: 1, becher: 1, ukulele: 1, werkzeugkiste: 1, einschenken: 1 };
  let lastT = {},
    takte = [];
  function zuDicht(art, t) {
    if (IMMER[art]) return false;
    if (Math.abs(t - (lastT[art] ?? -9)) < (ENGER[art] || 0)) return true;
    takte = takte.filter(q => t - q < 1);
    if (takte.length >= 8) return true;
    lastT[art] = t;
    takte.push(t);
    return false;
  }
  const HALL = { nagel: 1, schlag: 1, stampfer: 1 }; // a blow comes back from the edge of the wood
  function spiele(art, an, o = {}) {
    if (!S.an || !GGKLANG.ARTEN[art] || zuDicht(art, jetzt() + (o.nach || 0))) return null;
    const w = weg(an),
      laut = (o.laut === undefined ? 1 : o.laut) * w.v;
    S.gespielt.push({ art, an: an ? an.slice() : null, laut: +laut.toFixed(3), d: +w.d.toFixed(1), kg: o.kg, p: o.p });
    if (S.gespielt.length > 60) S.gespielt.shift();
    const r = U.raw();
    if (!r || laut < 0.012 || S.stimmen > 14) return null;
    const q = optionen(art, { ...o, nr: variante(art) });
    if (LANG[art] && !BUF.has(name(art, q))) {
      vormerken(art, q, true);
      // another variant of it that is ready will do
      for (let nr = 0; nr < GGKLANG.ARTEN[art].n; nr++) if (BUF.has(name(art, { ...q, nr }))) q.nr = nr;
      if (!BUF.has(name(art, q))) return null;
    }
    const b = puffer(art, q);
    if (!b) return null;
    const k = knoten(r, b, w, laut * zuf(0.86, 1), o.nach || 0);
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
    istBeton = () => /beton|mörtel|estrich/.test(text());
  const nagelt = () => /nagel|nägel|drahtstift/.test(text());
  // what is poured: concrete, crushed stone, soil – or water
  function giesst(L) {
    const n = ((plan && L.teil && plan.get(L.teil)) || {}).name || '',
      t = (n + ' ' + text()).toLowerCase();
    if (/angieß|gießkanne|wasser(?! ?waage)/.test(n.toLowerCase())) return 'wasser';
    if (/fundament|beton|mörtel/.test(n.toLowerCase() || t)) return 'beton';
    if (/schotter|kies|splitt|\bsand\b/.test(n.toLowerCase() || t)) return 'kies';
    if (/boden|erde|aushub|loch/.test(n.toLowerCase())) return 'erdwurf';
    return L.lager === 'schuett' ? 'kies' : istBeton() ? 'beton' : 'wasser';
  }
  // art → { alle: seconds (of the film) between two sounds | 0 only once, an: at the start, aus: at the end }
  const WERK = {
    schrauben: { alle: 2.3, an: (L, o) => spiele('schrauber', L.an, { p: o.p, laut: 0.8 }) },
    bohren: { alle: 2.9, an: L => spiele('bohrer', L.an, { p: 0.5, laut: 0.8 }) },
    saegen: {
      alle: 0.5,
      an: L => spiele('saege', L.an, { zug: L.n % 2 === 1, laut: 0.9 }),
      aus: L => spiele('abschnitt', L.an, { laut: 0.7, nach: 0.12 }),
    },
    messen: { alle: 0, an: L => spiele('massband', L.an), aus: L => spiele('massbandzu', L.an) },
    wasserwaage: { alle: 2.6, an: L => spiele('waage', L.an, { laut: L.n ? 0.55 : 1 }) },
    giessen: { alle: 1.9, an: L => spiele(giesst(L), L.an, { kg: 20 }) },
    mischen: { alle: 1.45, an: L => spiele('mischen', L.an) },
    streichen: { alle: 0.95, an: L => spiele('pinsel', L.an) },
    abziehen: { alle: 1.8, an: L => spiele('abziehen', L.an) },
    schneiden: { alle: 1.5, an: L => spiele('messer', L.an) },
    holen: { alle: 0, an: L => L.lager === 'klein' && spiele('schrauben', L.an, { laut: 0.8 }) },
  };
  // the ones that hit: seconds between two strikes if nobody tells them, and the least time between two on the screen – in the time lapse
  // the arm is quicker than any arm; the ear gets the blows it can believe
  const SCHLAG = { haemmern: 0.62, klopfen: 0.75, stampfen: 1.05, graben: 1.9, schaufeln: 1.7 },
    ENG = { haemmern: 0.24, klopfen: 0.3, stampfen: 0.42, graben: 0.75, schaufeln: 0.7, saegen: 0.34 };
  function schlag(art, an, L) {
    const j = jetzt();
    if (j - (zuletzt[art] || -9) < ENG[art]) return null;
    zuletzt[art] = j;
    const n = L ? L.n++ : 0;
    if (art === 'haemmern') {
      if (!nagelt()) return spiele('schlag', an);
      // four blows a nail: it rings higher and higher, then the head sits
      const k = n % 4;
      return spiele('nagel', an, { p: k === 3 ? 1 : k / 3, laut: k === 3 ? 1 : 0.9 });
    }
    if (art === 'klopfen') {
      if (/stein|platte|pflaster|mauer/.test(text())) spiele('stein', an, { kg: 20, laut: 0.16 });
      return spiele('gummi', an);
    }
    if (art === 'stampfen') return spiele('stampfer', an);
    if (art === 'graben') {
      spiele('erdwurf', an, { nach: 0.8 / Math.max(1, tempo), laut: 0.8 });
      return spiele('spaten', an);
    }
    if (art === 'schaufeln') {
      const k = istKies();
      spiele(k ? 'kies' : 'erdwurf', an, { nach: 0.72 / Math.max(1, tempo), kg: 3, laut: 0.75 });
      return spiele(k ? 'schaufel' : 'spaten', an, { laut: k ? 1 : 0.8 });
    }
    if (art === 'saegen') return spiele('saege', an, { zug: n % 2 === 1, laut: 0.9 });
    return null;
  }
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
    if (d.dauer > 0) return d.dauer * tempo;
    const g =
      schritt && (schritt.griffe || []).find(q => q.art === d.art && q.wer === d.wer && (!d.teil || q.teil === d.teil));
    return g && g.dauer ? Math.max(1.4, Math.min(8, g.dauer)) : 4;
  }
  function beende(wer, ruhig) {
    const L = LAUF.get(wer);
    if (!L) return;
    LAUF.delete(wer);
    stumm(L.klang, 0.1);
    const W = WERK[L.art];
    if (!ruhig && W && W.aus && L.t > 0.6 && S.probe !== L.art) W.aus(L);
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
      n: 0,
      naechst: 0,
      frei: 0,
      dauer: dauerVon(d),
      hoert: false,
      klang: null,
      teil: d.teil || null,
      lager: t && t.lager,
    };
    LAUF.set(wer, L);
    laute(L, 0);
  }
  // one movement a little further on (dt in seconds of the film)
  function laute(L, dt) {
    L.t += dt;
    if (S.probe === L.art) return;
    const W = WERK[L.art],
      B = SCHLAG[L.art];
    if (B) {
      if (L.hoert || L.t < 1.6 + L.n * B) return;
      schlag(L.art, L.an, L);
      return;
    }
    if (L.art === 'tragen' || (L.art === 'holen' && L.t > 0.4)) {
      if (U.schritt && L.t >= L.naechst) {
        const p = (U.wo && U.wo(L.wer)) || L.an;
        if (p) U.schritt(p[0], p[1], 0.22);
        L.naechst = L.t + 0.52;
      }
      if (L.art === 'tragen') return;
    }
    if (!W || L.t < L.naechst) return;
    if (L.n && !W.alle) return;
    // (at twice or four times the speed the sounds do not pile up: the next one waits for the last)
    const j = jetzt();
    if (j < L.frei) return;
    const k = W.an(L, { p: tempo > 1 ? 0 : [0.5, 1, 0][L.n % 3] });
    L.klang = k || null;
    L.n++;
    L.naechst = L.t + W.alle * zuf(0.94, 1.1);
    if (k && k.s && k.s.buffer && L.art !== 'saegen') L.frei = j + k.s.buffer.duration * 0.92;
  }
  function takt(dt) {
    if (pause) return;
    for (const L of [...LAUF.values()]) {
      laute(L, dt * tempo);
      if (L.t > L.dauer + 0.05) beende(L.wer);
    }
    if (!LAUF.size && !schritt && aus) {
      aus();
      aus = null;
    }
  }
  function takten() {
    if (!aus && KERN && KERN.tick) aus = KERN.tick(takt, 'gg/gg_schau_ton');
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
    // felt, fleece, foil: unrolled with a swish
    if (a === 'bahn') {
      spiele('pinsel', d.an || ort(), { laut: 2 });
      return;
    }
    if (a === 'topf') {
      spiele('stein', d.an || ort(), { kg: 30, laut: 0.4 });
      spiele('erdwurf', d.an || ort(), { laut: 0.5, nach: 0.05 });
      return;
    }
    spiele(a, d.an || ort(), { kg: t.kg, laut: Math.min(1, 0.5 + 0.09 * Math.log2(1 + (t.kg || 6))) });
  }
  function start(d) {
    still();
    plan = null;
    tempo = 1;
    pause = false;
    zuletzt = {};
    lastT = {};
    takte = [];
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
    schritt = (d && d.schritt) || null;
    takten();
    if (!S.an || !U.raw()) return;
    // this step's sounds and the next one's; the tunes and the shards in good time
    for (const s of [schritt, folge && folge[(d && d.nr) || 0]]) {
      for (const g of (s && s.griffe) || []) {
        if (FUER[g.art]) bereite(FUER[g.art], g.art === 'schrauben' ? { p: 0 } : undefined);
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
  let ab = [];
  function verbinde(kern) {
    for (const f of ab) f();
    KERN = kern;
    ab = [
      kern.on('schau:start', start),
      kern.on('schau:schritt', neuerSchritt),
      kern.on('schau:griff', griff),
      kern.on('schau:schlag', d => {
        if (!d || !d.art || S.probe === d.art) return;
        let L = null;
        for (const q of LAUF.values()) if (q.art === d.art) L = q;
        if (L) L.hoert = true;
        schlag(d.art, d.an || (L && L.an), L);
      }),
      kern.on('schau:teil', d => d && teil(d)),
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
    schlagen: (art, an, n) => schlag(art, an, { n: n || 0 }),
    probe: art => (S.probe = art || null),
    still,
    bereite,
    takt,
    stoff,
    an: v => (v === undefined ? S.an : ((S.an = !!v), S.an || still(), S.an)),
    tempo: v => (v ? (tempo = v) : tempo),
    laeuft: () => [...LAUF.values()].map(L => ({ wer: L.wer, art: L.art, t: +L.t.toFixed(2), n: L.n })),
  };
})();
if (typeof window !== 'undefined') window.GGTON = GGTON;
