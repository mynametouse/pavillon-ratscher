// ===================== echt-bauen spiel: who says what, what was achieved, the small games of skill (GGLREIN, pure) =====================
// The arithmetic behind gg_schau_leben.js, without a page and without three.js (viz3/test/unit/garten_leben.test.mjs):
//   GGLREIN.phaseVon(name, titel)      the phase of a building plan, whatever it is called there → 'fundament', 'dachstuhl' … | ''
//   GGLREIN.worte(lage)                the conditions that hold now (gg_schau_texte.js) as a Set
//   GGLREIN.waehle(lage)               the next line: { i, w, text } | null – never one that was said, best the one that fits the moment most
//   GGLREIN.statistik(plan)            steps, parts, metres of wood, kilograms, barrows, hours, weekends
//   GGLREIN.probe(art, o)              one game of skill: { start, taste(down), tick(dt), stand(), fertig(cb), … } | null
//   GGLREIN.verdiene(stand, phase, guete, tag)   the badge of a phase
import { GGTEXTE } from './gg_schau_texte.js';
export const GGLREIN = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // ---------------- phases ----------------
  const PHASEN = [
    ['dachstuhl', /dachstuhl|sparren|pfette|dachgerüst|dachbalken/],
    ['fundament', /fundament|grund(platte|ung)|beton|aushub|punktfund|streifenfund/],
    ['vorbereiten', /vorbereit|einmess|abstecken|einricht\w* der baustelle|schnurgerüst|baustelle/],
    ['wasser', /teich|wasser|bach|folie|brunnen/],
    ['pflanzen', /pflanz|beete?\b|saat|begrün|rasen|gestalten|rosen/],
    [
      'gelaende',
      /mauer|gelände|erde|erdarbeit|hügel|wall|treppe|stufe|stein|findling|terrasse|unterbau|schotter|gabion|palisade|\bsand\b|hinterfüll|kiesbett|feuerkreis/,
    ],
    ['ausbau', /tisch|bänke|sitz|brennholz|befüll|fass|sichtschutz|brause|hahn|feuerwanne/],
    ['boden', /boden|diele|lagerh|auflageh|rahmen unten|schwelle|belag|podest|unterkonstruktion|deck\b/],
    ['fenster', /fenster|tür|tor\b|glas|verglas|öffnung/],
    [
      'waende',
      /wand|wände|ständer|pfosten|rähm|gerüst|gestell|bogen|tragwerk|kasten|seitenteil|latten|fassade|verschalung|schale/,
    ],
    ['dach', /dach|deckung|schalung|schindel|rinne|ziegel|stegplatt|gründach/],
    ['ausbau', /ausbau|einricht|innen|abschluss|fertig|schluss|feinschliff|aufräum/],
  ];
  function phaseVon(name, titel) {
    for (const t of [name, titel]) {
      const s = String(t || '').toLowerCase();
      if (s) for (const [id, re] of PHASEN) if (re.test(s)) return id;
    }
    return '';
  }
  // is that a roof's frame which is finished? (the topping-out) – by the phase, else by the step's title („richten“ as a word of its own: walls are „aufrichten“, posts
  // „ausrichten“ – there the wreath hung in the air over a house without a roof, 1.1.2027)
  const istStuhl = (name, titel) =>
    phaseVon(name) === 'dachstuhl' ||
    /sparren|firstpfette|first(balken|bohle)|(^|[^a-zäöüß])richten/.test(String(titel || '').toLowerCase());
  // ---------------- what holds now ----------------
  // lage: { wetter: { regen, schnee, temp, wind, wolken, sicht } | null, stunde 0–24, hell (is the sun up), phase, nr, n, teil: { name, kg,
  //         lager }, mit, text (title, what, material of the step, lower case), typ, art ('selbst' | 'zuschauen') }
  function worte(l) {
    const W = new Set(),
      w = l.wetter;
    if (w) {
      if (w.schnee > 0.05) W.add('schnee');
      else if (w.regen > 0.05) W.add('regen');
      if (w.temp !== undefined && w.temp <= 4) W.add('kalt');
      if (w.temp >= 23) W.add('warm');
      if (w.wind >= 8) W.add('wind');
      if (w.sicht !== undefined && w.sicht < 1500) W.add('nebel');
      if (l.hell !== false && !(w.regen > 0.05) && !(w.schnee > 0.05) && w.wolken !== undefined && w.wolken < 0.4)
        W.add('sonne');
    }
    const h = l.stunde;
    if (h !== undefined && h !== null) {
      if (h >= 5 && h < 9.5) W.add('morgen');
      else if (h >= 11.6 && h < 13.6) W.add('mittag');
      else if (h >= 17 && h < 21.5 && (l.hell !== false || h < 19.5)) W.add('abend');
      if ((h >= 21.5 || h < 4.5) && l.hell !== true) W.add('nacht');
    }
    if (l.phase) W.add(l.phase);
    if (l.teil) {
      if (l.teil.kg >= 38) W.add('schwer');
      if (l.teil.kg > 0 && l.teil.kg <= 4) W.add('leicht');
    }
    if (l.mit) W.add('mit');
    if (l.n >= 8 && l.nr) {
      const u = l.nr / l.n;
      if (l.nr <= Math.max(2, l.n * 0.08)) W.add('anfang');
      if (Math.abs(u - 0.5) <= Math.max(0.04, 0.6 / l.n)) W.add('halb');
      if (u >= 0.84 && u < 1) W.add('fast');
    }
    if (l.art) W.add(l.art === 'selbst' ? 'selbst' : 'zuschauen');
    const t = ((l.teil && l.teil.name) || '').toLowerCase() + ' ' + (l.text || ''),
      nur = ((l.teil && l.teil.name) || '').toLowerCase(),
      lag = l.teil && l.teil.lager;
    if (/beton|estrich/.test(t)) W.add('beton');
    if (/nagel|nägel|drahtstift/.test(t)) W.add('nagel');
    if (/mauer/.test(t + ' ' + String(l.typ || '').toLowerCase())) W.add('mauer');
    if (/stegplatte|doppelsteg|hohlkammer/.test(t)) W.add('steg');
    if (/flügel|sprossenfenster/.test(nur || t)) W.add('fluegel');
    if (lag ? lag === 'glas' : /glasscheibe|verglas|scheibe|\bglas\b|vsg/.test(nur || t))
      if (!W.has('steg')) W.add('glas');
    if (lag ? lag === 'stein' : /stein|pflaster|findling|granit/.test(nur || t)) W.add('stein');
    if (
      lag ? lag === 'holz' || lag === 'bretter' : /holz|diele|brett|balken|bohle|sparren|pfosten|latte/.test(nur || t)
    )
      W.add('holz');
    if (/wintergarten|gew(ä|ae)chshaus|glashaus|orangerie/.test(String(l.typ || '').toLowerCase()))
      W.add('wintergarten');
    return W;
  }
  const MOMENTE = new Set([
    'start',
    'phase',
    'teil',
    'pause',
    'lob',
    'hund',
    'richtfest',
    'scherben',
    'wasser!',
    'stein!',
    'ende',
  ]);
  // rows, taken apart once
  const ZEILEN = GGTEXTE.SPRUECHE.map(([w, a, k, t], i) => {
    const K = k ? k.split(' ') : [];
    return {
      i,
      w,
      a: a ? a.split(' ') : null,
      t,
      zu: K.includes('zu'),
      moment: K.find(x => MOMENTE.has(x)) || '',
      k: K.filter(x => x !== 'zu' && !MOMENTE.has(x)),
    };
  });
  const einsetzen = (t, l) =>
    t.replace(/\{(\w+)\}/g, (m, k) => {
      if (k === 'wer') return (GGTEXTE.LEUTE[l.wer] || GGTEXTE.LEUTE[0]).name;
      if (k === 'teil') return (l.teil && l.teil.name) || 'Das';
      if (k === 'hund') return l.hund || 'Hasso';
      if (k === 'n') return String(l.nr || 1);
      if (k === 'N') return String(l.n || 1);
      return m;
    });
  // lage as for worte(), and: moment ('griff' or one of the moments), griff (the movement), wer (who does it), gesagt: Set of rows used,
  // zuletzt: who spoke last, frei: rows without a movement are allowed (weather, hour, way), nur: only this person, R: chance
  function waehle(l) {
    const W = l.worte || worte(l),
      R = l.R || Math.random,
      m = l.moment && l.moment !== 'griff' ? l.moment : '';
    let best = null,
      wert = -1;
    for (const z of ZEILEN) {
      if (z.moment !== m) continue;
      if (l.gesagt && l.gesagt.has(z.i)) continue;
      if (l.nur !== undefined && l.nur !== null && z.w !== l.nur) continue;
      if (l.dort && !l.dort.includes(z.w)) continue; // natur-trupp: who is not there says nothing
      if (!m) {
        if (z.a ? !z.a.includes(l.griff) : !l.frei) continue;
        if (z.a || z.zu) {
          if (l.wer === undefined || (z.zu ? z.w === l.wer : z.w !== l.wer)) continue;
        }
      }
      if (!z.k.every(k => W.has(k))) continue;
      const t = einsetzen(z.t, l);
      if (t.length > 60) continue;
      // … and nobody talks to him
      if (l.dort && l.dort.length < 4 && GGTEXTE.LEUTE.some((p, w) => !l.dort.includes(w) && t.includes(p.name)))
        continue;
      let v = R() * 2 + z.k.length * 1.1;
      if (z.a && z.k.length) v += 0.6;
      if (z.w === l.zuletzt) v -= 1.4;
      if (v > wert) {
        wert = v;
        best = { i: z.i, w: z.w, text: t };
      }
    }
    return best;
  }
  // ---------------- what was achieved ----------------
  const zahl = s => parseFloat(String(s).replace(',', '.'));
  // cubic metres in the steps' material (concrete, gravel, sand, soil – no wood)
  function kubik(plan) {
    let v = 0;
    for (const s of plan.schritte || [])
      for (const m of s.material || []) {
        const q = /(\d+(?:[.,]\d+)?)\s*(?:m³|m3|kubikmeter)/i.exec(m);
        if (q && !/holz|kvh|brett|latte/i.test(m)) v += zahl(q[1]);
      }
    return v;
  }
  const TAG = 360, // minutes of work on a day at the weekend
    KARRE = 0.08; // m³ of loose earth in a barrow
  function statistik(plan) {
    const T = (plan.teile || []).filter(t => !t.hilf),
      O = plan.schritte || [];
    let holz = 0,
      kg = 0,
      schutt = 0;
    for (const t of T) {
      kg += t.kg || 0;
      if (t.lager === 'schuett') schutt += (t.kg || 0) / 1700;
      if ((t.lager === 'holz' || t.lager === 'bretter') && t.mass) holz += (Math.max(...t.mass) / 100) * (t.n || 1);
    }
    let min = 0,
      wart = 0;
    for (const s of O) {
      min += s.minuten || 0;
      wart += s.warten || 0;
    }
    // what is filled in was dug out before, a quarter looser; it all goes by barrow
    const graebt = O.some(s => (s.griffe || []).some(g => g.art === 'graben' || g.art === 'schaufeln')),
      v = kubik(plan) || schutt,
      karren = graebt || v ? Math.ceil((v + (graebt ? v * 1.25 : 0)) / KARRE) : 0;
    return {
      schritte: O.length,
      teile: T.length,
      holz: Math.round(holz),
      kg: Math.round(kg),
      karren,
      stunden: Math.round(min / 60),
      warten: wart,
      wochenenden: wochenenden(plan),
    };
  }
  // How many weekends would four people need? Two days of six hours; ways, tools and measuring again a quarter on top. A step that takes
  // one or two leaves hands free for the next one. What has to rest a day or longer (concrete) rests during the week. All of it
  // assumed – the card says so
  function wochenenden(plan) {
    let n = 1,
      rest = 2 * TAG;
    for (const s of plan.schritte || []) {
      let m = (s.minuten || 0) * 1.25 * clamp((s.leute || 3) / 3, 0.5, 1);
      while (m > rest) {
        m -= rest;
        n++;
        rest = 2 * TAG;
      }
      rest -= m;
      if (s.warten >= 20) {
        // enough of the first day left that it dries over night? No: a day's rest means the next weekend
        if (s !== plan.schritte[plan.schritte.length - 1]) {
          n++;
          rest = 2 * TAG;
        }
      } else if (s.warten > 0) rest = Math.max(0, rest - Math.min(120, s.warten * 60 * 0.3));
    }
    return n;
  }
  // ---------------- the small games of skill ----------------
  // One key (E): never a penalty, never a clock running down; whoever takes his time gets there too. guete 0…1 says how well it went.
  const SPIEL = {
    haemmern: 'takt',
    klopfen: 'takt',
    stampfen: 'takt',
    graben: 'takt',
    schaufeln: 'takt',
    wasserwaage: 'mitte',
    schrauben: 'halten',
    bohren: 'halten',
    messen: 'stopp',
    giessen: 'fuellen',
    saegen: 'rhythmus',
    streichen: 'rhythmus',
    abziehen: 'rhythmus',
  };
  const HILFE = {
    takt: ['Im richtigen Augenblick', 'drücken, wenn der Ring auf dem Kreis liegt'],
    mitte: ['In Waage', 'halten hebt an, loslassen senkt – Blase in die Mitte'],
    halten: ['Gleichmäßig', 'halten und loslassen – im grünen Bereich bleiben'],
    stopp: ['Genau anzeichnen', 'drücken, wenn das Maß unter dem Strich steht'],
    fuellen: ['Bis zur Marke', 'halten gießt, an der Marke loslassen'],
    rhythmus: ['Im ruhigen Takt', 'Zug um Zug drücken, immer gleich schnell'],
  };
  function probe(art, o = {}) {
    const spiel = SPIEL[art];
    if (!spiel) return null;
    const R = o.R || Math.random,
      cbs = [],
      hits = []; // told at every stroke: { art, gut, k }
    const P = {
      art,
      spiel,
      titel: HILFE[spiel][0],
      hilfe: HILFE[spiel][1],
      laeuft: false,
      ende: false,
      guete: 0,
      t: 0,
      start,
      taste,
      tick,
      stand: () => stand(),
      fertig: cb => (P.ende ? cb(ergebnis()) : cbs.push(cb), P),
      schlag: cb => (hits.push(cb), P),
      abbrechen,
    };
    let an = false,
      puls = 0, // a tap that nobody releases (taste() without a word) counts as held this long
      stand = () => ({}),
      schritt = () => {},
      druck = () => {};
    const ergebnis = () => ({ art, spiel, guete: P.guete, sitzt: P.guete >= 0.75, perfekt: P.guete >= 0.93 });
    function schluss(g) {
      if (P.ende) return;
      P.guete = Math.round(clamp(g, 0, 1) * 100) / 100;
      P.ende = true;
      P.laeuft = false;
      for (const cb of cbs) cb(ergebnis());
    }
    const treffer = (gut, k) => {
      for (const cb of hits) cb({ art, gut, k });
    };
    function start() {
      if (!P.ende) P.laeuft = true;
      return P;
    }
    function taste(unten) {
      if (!P.laeuft) return P;
      if (unten === undefined) {
        puls = 0.2;
        if (!an) druck();
        an = true;
        return P;
      }
      puls = 0;
      if (unten && !an) druck();
      an = !!unten;
      return P;
    }
    function tick(dt) {
      if (!P.laeuft) return;
      // small steps: the same feeling at 20 and at 60 pictures a second
      let r = Math.min(dt, 0.25);
      while (r > 1e-6 && P.laeuft) {
        const d = Math.min(r, 1 / 60);
        r -= d;
        P.t += d;
        if (puls > 0 && (puls -= d) <= 0) an = false;
        schritt(d);
      }
    }
    // cut short (another step, the player leaves): it counts as done, neither good nor bad
    function abbrechen() {
      if (P.ende) return;
      cbs.length = 0;
      P.ende = true;
      P.laeuft = false;
    }
    if (spiel === 'takt') {
      // a ring closes on a circle; pressing at that moment is a clean blow. After a blow the ring starts again.
      const T = { haemmern: 1.0, klopfen: 1.1, stampfen: 1.3, graben: 1.6, schaufeln: 1.5 }[art],
        N = o.n || { haemmern: 4, klopfen: 3, stampfen: 4, graben: 4, schaufeln: 4 }[art],
        G = [];
      let u = -0.35, // time until the ring lies on the circle: u = 0 … T, the blow is due at T
        sperre = 0;
      schritt = d => {
        u += d;
        sperre -= d;
        if (u > T + 0.28) u = 0.18; // missed: it opens again, nothing else happens
      };
      druck = () => {
        if (sperre > 0 || u < T * 0.45) return;
        const e = Math.abs(u - T),
          g = e <= 0.075 ? 1 : e <= 0.14 ? 0.82 : e <= 0.23 ? 0.6 : 0.4;
        G.push(g);
        treffer(g, G.length);
        u = -0.12;
        sperre = 0.3;
        if (G.length >= N) schluss(G.reduce((a, b) => a + b, 0) / N);
      };
      stand = () => ({
        ring: clamp((T - u) / T, -0.3, 1.3),
        n: G.length,
        N,
        letzter: G[G.length - 1] || 0,
        tiefe: G.length / N,
      });
    } else if (spiel === 'mitte') {
      // the bubble: the free end sinks by itself, the key lifts it; near the middle the liquid calms it
      let x = -0.78 - R() * 0.12,
        v = 0,
        ruhe = 0,
        drin = false,
        raus = 0;
      schritt = d => {
        // (who finds it hard gets more room after a while: the bubble may touch a line, then overlap it)
        const nah = Math.abs(x) <= 0.17 + clamp((P.t - 7) * 0.02, 0, 0.3);
        v += ((an ? 1.5 : -0.75) - (nah ? 5.6 : 2.4) * v) * d;
        x += v * d;
        if (x < -1 || x > 1) {
          x = clamp(x, -1, 1);
          v = 0;
        }
        if (nah) {
          ruhe += d;
          drin = true;
        } else {
          if (drin) raus++;
          drin = false;
          ruhe = 0;
        }
        if (ruhe >= 1.1) schluss(1 - 0.09 * Math.max(0, raus - 1) - 0.012 * Math.max(0, P.t - 7));
      };
      stand = () => ({ x, ruhe: clamp(ruhe / 1.1, 0, 1), an });
    } else if (spiel === 'halten') {
      // the speed of the drill: in the green the screw goes in evenly; too fast and the bit wants to jump out of the head
      const von = 0.46,
        bis = 0.8;
      let w = 0,
        p = 0,
        gut = 0,
        alle = 0,
        zu = 0,
        rutscht = 0;
      schritt = d => {
        rutscht = Math.max(0, rutscht - d);
        w = clamp(w + (an && !rutscht ? 1.05 * (1.15 - w) : -1.25 * (w + 0.12)) * d, 0, 1);
        const im = w >= von && w <= bis;
        p += d * (im ? 0.42 : w > bis ? 0.18 : 0.12 * (w / von));
        if (w > von * 0.8 || p > 0.12) {
          alle += d;
          if (im) gut += d;
        }
        zu = w > 0.93 ? zu + d : 0;
        if (zu > 0.35) {
          rutscht = 0.45;
          zu = 0;
          treffer(0.3, 0);
        }
        if (p >= 1) schluss(alle ? Math.min(1, 0.12 + (gut / alle) * 1.02) : 1);
      };
      stand = () => ({ w, p: clamp(p, 0, 1), von, bis, im: w >= von && w <= bis, rutscht: rutscht > 0, an });
    } else if (spiel === 'stopp') {
      // the tape slides under the pencil: to and fro round the measure wanted
      const ziel = Math.round((o.mass || 240) * 10) / 10, // cm
        weit = 6;
      let q = -0.9 - R() * 0.4,
        cm = ziel - weit;
      schritt = d => {
        q += d * 1.25;
        cm = ziel + weit * Math.sin(q);
      };
      druck = () => {
        const mm = Math.abs(cm - ziel) * 10,
          g = mm <= 3 ? 1 : mm <= 8 ? 0.86 : mm <= 18 ? 0.66 : 0.45;
        treffer(g, 1);
        schluss(g);
      };
      stand = () => ({ cm, ziel, weit });
    } else if (spiel === 'fuellen') {
      const marke = 0.8;
      let h = 0,
        fluss = 0,
        still = 0;
      schritt = d => {
        fluss += ((an ? 0.36 : 0) - fluss) * Math.min(1, d * 7);
        h = Math.min(1, h + fluss * d);
        still = an || fluss > 0.02 ? 0 : still + d;
        if (still > 0.25 && h >= marke - 0.1) {
          const e = Math.abs(h - marke);
          schluss(e <= 0.03 ? 1 : e <= 0.06 ? 0.84 : e <= 0.1 ? 0.66 : 0.5);
        }
      };
      stand = () => ({ h, marke, fluss: fluss / 0.36, an });
    } else {
      // strokes: any calm pace is right, as long as it stays the same
      const N = o.n || (art === 'saegen' ? 7 : 5),
        I = [];
      let last = -1,
        zug = 0;
      schritt = d => {
        zug = Math.max(0, zug - d * 2.4);
      };
      druck = () => {
        if (last >= 0 && P.t - last < 0.16) return;
        if (last >= 0) I.push(Math.min(2.2, P.t - last));
        last = P.t;
        zug = 1;
        treffer(guete(), I.length + 1);
        if (I.length >= N - 1) schluss(guete());
      };
      const guete = () => {
        if (I.length < 2) return 0.8;
        const m = I.reduce((a, b) => a + b, 0) / I.length,
          s = Math.sqrt(I.reduce((a, b) => a + (b - m) * (b - m), 0) / I.length) / m;
        return clamp(1.1 - 2 * s, 0.35, 1);
      };
      stand = () => ({
        n: last < 0 ? 0 : I.length + 1,
        N,
        zug,
        gut: guete(),
        takt: I.slice(-6),
        seit: last < 0 ? 0 : P.t - last,
      });
    }
    return P;
  }
  // ---------------- badges ----------------
  // stand: { [phase]: { n: how often, stern: with distinction, tag: when last } } – returns what is new: { phase, name, was, stern, neu } | null
  function verdiene(stand, phase, guete, tag) {
    const A = GGTEXTE.ABZEICHEN[phase];
    if (!A) return null;
    const alt = stand[phase],
      stern = guete !== null && guete !== undefined && guete >= 0.85;
    stand[phase] = { n: ((alt && alt.n) || 0) + 1, stern: !!(alt && alt.stern) || stern, tag: tag || '' };
    if (alt && !(stern && !alt.stern)) return null;
    return { phase, name: A[0], was: A[1], stern, neu: !alt };
  }
  const abzeichenOk = v => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
    return Object.entries(v).every(([k, a]) => GGTEXTE.ABZEICHEN[k] && a && typeof a === 'object' && a.n >= 0);
  };
  return {
    phaseVon,
    istStuhl,
    worte,
    waehle,
    statistik,
    wochenenden,
    probe,
    SPIEL,
    HILFE,
    verdiene,
    abzeichenOk,
    ZEILEN,
    MOMENTE,
  };
})();
if (typeof window !== 'undefined') window.GGLREIN = GGLREIN;
