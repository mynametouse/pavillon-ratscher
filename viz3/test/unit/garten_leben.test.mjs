// Unit tests of „spiel“ (sound, talk and small games while something is built) without a browser: the texts, who says what, the figures of
// the card at the end, the games of skill, every computed sound, and a whole building run through with a clock of its own – the events come
// from the small player of tools/werkbank/. Run: node --test viz3/test/unit/garten_leben.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ablauf } from '../../../tools/werkbank/abspieler.mjs';
import { PLAN } from './fixtures/werkplan_wintergarten.mjs';

// ---- a page small enough for GGLEBEN: elements that remember, nothing that draws ----
class El {
  constructor(tag) {
    this.tagName = tag;
    this.kinder = [];
    this.dataset = {};
    this.style = {};
    this.attr = {};
    this.hidden = false;
    this.textContent = '';
    this._k = new Set();
    this.classList = {
      add: (...c) => c.forEach(x => this._k.add(x)),
      remove: (...c) => c.forEach(x => this._k.delete(x)),
      toggle: (c, v) => (v ? this._k.add(c) : this._k.delete(c)),
      contains: c => this._k.has(c),
    };
  }
  set innerHTML(h) {
    this._h = h;
    this.lastChild = new El('span');
  }
  get innerHTML() {
    return this._h || '';
  }
  setAttribute(k, v) {
    this.attr[k] = v;
  }
  addEventListener() {}
  appendChild(e) {
    e.parentNode = this;
    this.kinder.push(e);
    return e;
  }
  remove() {
    if (this.parentNode) this.parentNode.kinder = this.parentNode.kinder.filter(e => e !== this);
    this.parentNode = null;
  }
  querySelector() {
    return new El('x');
  }
  querySelectorAll() {
    return [];
  }
  get offsetWidth() {
    return 180;
  }
  get offsetHeight() {
    return 44;
  }
}
globalThis.window = { innerWidth: 1280, innerHeight: 800 };
globalThis.document = { createElement: t => new El(t), body: new El('body') };
const { KERN } = await import('../../src/core/kern.js');
const { GGTEXTE } = await import('../../src/gg/gg_schau_texte.js');
const { GGLREIN } = await import('../../src/gg/gg_leben_rein.js');
const { GGKLANG } = await import('../../src/gg/gg_schau_klang.js');
const { GGTON } = await import('../../src/gg/gg_schau_ton.js');
const { GGLEBEN } = await import('../../src/gg/gg_schau_leben.js');

const ARTEN = 'holen tragen setzen halten schrauben haemmern saegen bohren messen wasserwaage graben schaufeln stampfen mischen giessen streichen abziehen legen klopfen schneiden schauen'.split(' ');
const zufall = s => () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646;

test('texts: many, all different, short, right words for movements and conditions', () => {
  const T = GGTEXTE.SPRUECHE;
  assert.ok(T.length >= 160, T.length + ' sayings');
  assert.equal(new Set(T.map(z => z[3])).size, T.length, 'no text twice');
  const BED = new Set(
    'zu start phase teil pause lob hund richtfest scherben wasser! stein! ende vorbereiten fundament boden waende dachstuhl dach fenster ausbau gelaende wasser pflanzen regen schnee kalt warm wind sonne nebel morgen mittag abend nacht schwer leicht mit anfang halb fast selbst zuschauen beton glas steg stein holz fluegel nagel mauer wintergarten'.split(' ')
  );
  for (const [w, a, k, t] of T) {
    assert.ok(w >= 0 && w <= 3, t);
    for (const x of a ? a.split(' ') : []) assert.ok(ARTEN.includes(x), t + ' – ' + x);
    for (const x of k ? k.split(' ') : []) assert.ok(BED.has(x), t + ' – ' + x);
    const lang = t.replace('{wer}', 'Christoph').replace('{hund}', 'Hasso').replace('{teil}', 'Sparrenpaare 2 bis 4').replace('{n}', '23').replace('{N}', '48');
    assert.ok(lang.length <= 60, `${lang.length} characters: ${lang}`);
    assert.ok(!/fuer|ueber|koenn|muess|schoen|gruen|waer|haett|naeh|spaet|boed|waend|draeng|laeng/i.test(t), 'real umlauts: ' + t);
    assert.ok(/[.!?]$/.test(t), 'ends as a sentence: ' + t);
  }
  for (let w = 0; w < 4; w++) assert.ok(T.filter(z => z[0] === w).length >= 35, GGTEXTE.LEUTE[w].name);
  // whoever does one of the common movements has something to say about it
  for (const a of 'holen tragen setzen halten schrauben haemmern saegen bohren messen wasserwaage graben schaufeln stampfen mischen legen klopfen streichen schneiden abziehen'.split(' '))
    for (let w = 0; w < 4; w++)
      assert.ok(T.some(z => z[0] === w && z[1].split(' ').includes(a) && !/\bzu\b/.test(z[2])), `${GGTEXTE.LEUTE[w].name}: ${a}`);
});

test('the speech rhymes, line by line readable', () => {
  const ende = z => z.toLowerCase().replace(/[^a-zäöüß ]/g, '').trim().split(' ').pop();
  // the sound from the last stressed vowel on, roughly
  const reim = w => w.replace(/hier$|ür$|wir$/, 'ir').replace(/nug$/, 'nuch').replace(/eht$/, 'eht').replace(/^.*?([aeiouäöü]+[^aeiouäöü]*)$/, '$1').replace(/ck$/, 'k');
  for (const [art, V] of Object.entries(GGTEXTE.RICHTSPRUCH)) {
    assert.ok(V.length >= 5, art);
    for (const [a, b] of V) {
      assert.ok(a.length <= 60 && b.length <= 60, a + ' / ' + b);
      assert.equal(reim(ende(a)), reim(ende(b)), `${ende(a)} – ${ende(b)}`);
    }
  }
});

test('phases of any building plan', () => {
  const P = { Tragwerk: 'waende', 'Tisch und Bänke': 'ausbau', Unterkonstruktion: 'boden', Hinterfüllen: 'gelaende', Hochbeet: 'pflanzen', Vorbereiten: 'vorbereiten', 'Einmessen und Schnurgerüst': 'vorbereiten', Fundament: 'fundament', Boden: 'boden', Lagerhölzer: 'boden', Wände: 'waende', Dachstuhl: 'dachstuhl', Dach: 'dach', 'Dachdeckung': 'dach', 'Fenster und Türen': 'fenster', Einrichtung: 'ausbau', Trockenmauer: 'gelaende', 'Teichfolie': 'wasser', Bepflanzen: 'pflanzen' };
  for (const [n, id] of Object.entries(P)) assert.equal(GGLREIN.phaseVon(n), id, n);
  assert.ok(GGLREIN.istStuhl('Dach', 'Sparrenpaar 2 bis 5'));
  assert.ok(!GGLREIN.istStuhl('Dach', 'Schindeln decken'));
  assert.ok(GGLREIN.istStuhl('Dach', 'Das Dach richten'));
  // „richten“ as a word of its own: walls are put up, posts lined up, and there is no roof yet (the product film, 1.1.2027: a wreath in the air over bare walls)
  for (const t of ['Ausrichten und aussteifen', 'Die vier Wände aufrichten', 'Einrichten und Lichter aufhängen', 'Tisch und Verbreiterung ausrichten']) assert.ok(!GGLREIN.istStuhl('Aufstellen', t), t);
});

test('conditions follow weather, hour, part and way', () => {
  const W = l => GGLREIN.worte(l);
  assert.ok(W({ wetter: { regen: 1.2, schnee: 0, temp: 8, wind: 3, wolken: 1 }, stunde: 10 }).has('regen'));
  assert.ok(!W({ wetter: { regen: 1.2, temp: 8, wind: 3, wolken: 0.1 }, stunde: 10 }).has('sonne'));
  assert.ok(W({ wetter: { regen: 0, schnee: 0.4, temp: -2, wind: 3 }, stunde: 10 }).has('schnee'));
  assert.ok(W({ wetter: { regen: 0, schnee: 0, temp: -2, wind: 9 } }).has('kalt'));
  assert.ok(W({ stunde: 7 }).has('morgen') && W({ stunde: 12.2 }).has('mittag') && W({ stunde: 18, hell: true }).has('abend') && W({ stunde: 23, hell: false }).has('nacht'));
  assert.ok(!W({ stunde: 4.8, hell: true }).has('nacht'));
  assert.ok(W({ teil: { name: 'Firstpfette', kg: 62, lager: 'holz' } }).has('schwer'));
  assert.ok(W({ teil: { name: 'Glasscheibe vorn', kg: 34, lager: 'glas' } }).has('glas'));
  assert.ok(W({ teil: { name: 'Stegplatte links', kg: 6, lager: 'platten' } }).has('steg'));
  assert.deepEqual([W({ nr: 1, n: 20 }).has('anfang'), W({ nr: 10, n: 20 }).has('halb'), W({ nr: 18, n: 20 }).has('fast'), W({ nr: 6, n: 20 }).has('halb')], [true, true, true, false]);
});

test('who says what: the one at work about his work, others about him, nothing twice, nothing that is not so', () => {
  const R = zufall(7),
    gesagt = new Set(),
    lage = { wetter: { regen: 0, schnee: 0, temp: 14, wind: 2, wolken: 0.9 }, stunde: 15, hell: true, nr: 5, n: 24, gesagt, R, frei: true };
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const wer = i % 4,
      griff = ARTEN[i % ARTEN.length],
      q = GGLREIN.waehle({ ...lage, griff, wer });
    if (!q) continue;
    assert.ok(!gesagt.has(q.i), 'twice: ' + q.text);
    gesagt.add(q.i);
    n++;
    const z = GGLREIN.ZEILEN[q.i];
    if (z.a) {
      assert.ok(z.a.includes(griff));
      assert.equal(z.zu ? z.w !== wer : z.w === wer, true, q.text);
    }
    assert.ok(!z.k.some(k => ['regen', 'schnee', 'kalt', 'warm', 'wind', 'sonne', 'nacht', 'morgen', 'mittag', 'abend'].includes(k)), 'not the weather, not the hour: ' + q.text);
    assert.ok(!/[{}]/.test(q.text), q.text);
  }
  assert.ok(n >= 70, n + ' different sayings on a dull afternoon');
  assert.match(GGLREIN.waehle({ moment: 'teil', teil: { name: 'Firstpfette', kg: 18 }, gesagt: new Set(GGLREIN.ZEILEN.filter(z => !z.t.startsWith('{teil}')).map(z => z.i)) }).text, /^Firstpfette: sitzt\.$/);
});

test('the figures of the card', () => {
  const s = GGLREIN.statistik(PLAN);
  assert.equal(s.schritte, 16);
  assert.equal(s.teile, 16, 'without string and prop');
  assert.ok(s.holz > 20 && s.holz < 60, s.holz + ' m');
  assert.ok(s.karren >= 18 && s.karren <= 24, s.karren + ' barrows (0.74 m³ in, a quarter more out)');
  assert.ok(s.wochenenden >= 4 && s.wochenenden <= 6, s.wochenenden + ' weekends');
  assert.equal(GGLREIN.wochenenden({ schritte: [{ minuten: 200 }, { minuten: 300 }] }), 1);
  assert.equal(GGLREIN.wochenenden({ schritte: [{ minuten: 200, warten: 48 }, { minuten: 300 }] }), 2, 'concrete rests during the week');
  assert.equal(GGLREIN.wochenenden({ schritte: [{ minuten: 200 }, { minuten: 300, warten: 48 }] }), 1, 'nothing after it to wait for');
});

test('games of skill: everybody gets there, good hands are seen', () => {
  // a player: looks at the state, decides whether the key is down
  const SPIELER = {
    gut: { takt: s => Math.abs(s.ring) < 0.04, mitte: s => s.x < 0.02, halten: s => s.w < 0.66, stopp: s => Math.abs(s.cm - s.ziel) < 0.12, fuellen: s => s.h < 0.74, rhythmus: (s, t) => t % 0.6 < 0.1 },
    grob: { takt: s => s.ring < 0.45, mitte: s => s.x < 0.3, halten: () => true, stopp: () => true, fuellen: s => s.h < 0.95, rhythmus: (s, t) => (t * (1 + Math.sin(t * 3))) % 0.9 < 0.1 },
  };
  for (const art of Object.keys(GGLREIN.SPIEL)) {
    for (const [wie, P] of Object.entries(SPIELER)) {
      const p = GGLREIN.probe(art, { R: zufall(11), mass: 312.4 });
      let e = null,
        t = 0;
      p.fertig(x => (e = x));
      p.start();
      for (; !e && t < 60; t += 1 / 30) {
        p.tick(1 / 30);
        if (e) break;
        p.taste(!!P[p.spiel](p.stand(), t));
      }
      assert.ok(e, `${art} (${wie}) ends`);
      assert.ok(e.guete >= 0.25 && e.guete <= 1, `${art} ${e.guete}`);
      if (wie === 'gut') assert.ok(e.sitzt && t < 16, `${art} (${p.spiel}): ${e.guete} after ${t.toFixed(1)} s`);
    }
  }
  assert.equal(GGLREIN.probe('schauen'), null);
  // taps without a release (a stage that only knows key-down) work as well
  const p = GGLREIN.probe('schrauben', { R: zufall(3) });
  let e = null;
  p.fertig(x => (e = x)).start();
  for (let t = 0; !e && t < 60; t += 1 / 30) {
    if (p.stand().w < 0.62) p.taste();
    p.tick(1 / 30);
  }
  assert.ok(e && e.sitzt, 'taps drive a screw');
  // cut short: silent, no result
  const q = GGLREIN.probe('messen');
  let da = false;
  q.fertig(() => (da = true)).start();
  q.tick(0.1);
  q.abbrechen();
  q.taste(true);
  q.tick(5);
  assert.equal(da, false);
});

test('badges: once each, the star later', () => {
  const st = {};
  assert.deepEqual(GGLREIN.verdiene(st, 'fundament', 0.6, 'heute'), { phase: 'fundament', name: 'Fester Grund', was: 'das Fundament selbst gelegt', stern: false, neu: true });
  assert.equal(GGLREIN.verdiene(st, 'fundament', 0.7), null);
  assert.equal(GGLREIN.verdiene(st, 'fundament', 0.95).stern, true);
  assert.equal(GGLREIN.verdiene(st, 'fundament', 0.95), null);
  assert.equal(st.fundament.n, 4);
  assert.equal(GGLREIN.verdiene(st, 'unbekannt', 1), null);
  assert.ok(GGLREIN.abzeichenOk(st) && !GGLREIN.abzeichenOk({ quatsch: { n: 1 } }) && !GGLREIN.abzeichenOk([]));
});

test('every sound: finite, never clipped, no click at its ends, as loud as meant, always the same', () => {
  const K = GGKLANG;
  let summe = 0;
  for (const [art, A] of Object.entries(K.ARTEN)) {
    const opt = art === 'ukulele' ? K.richtfest() : {},
      t0 = performance.now(),
      x = K.rechne(art, opt);
    summe += performance.now() - t0;
    assert.ok(x instanceof Float32Array && x.length > 0.2 * K.SR && x.length < 12 * K.SR, art);
    let pk = 0,
      m = 0;
    for (const v of x) {
      pk = Math.max(pk, Math.abs(v));
      m += v;
    }
    assert.ok(Number.isFinite(pk) && pk > 0.02 && pk <= 0.98, `${art}: peak ${pk}`);
    assert.ok(Math.abs(m / x.length) < 0.01, art + ': no offset');
    assert.ok(Math.abs(K.laut(x) - A.db) < 4, `${art}: ${K.laut(x).toFixed(1)} dB instead of ${A.db}`);
    if (!A.rund) assert.ok(Math.abs(x[0]) < 0.02 && Math.abs(x[x.length - 1]) < 0.002, art + ': ends');
    if (['nagel', 'saege', 'schrauber', 'kies'].includes(art)) assert.deepEqual(K.rechne(art, opt).slice(0, 400), x.slice(0, 400), art + ' repeatable');
  }
  assert.ok(summe < 6000, Math.round(summe) + ' ms for all');
  assert.equal(K.rechne('quatsch'), null);
  // the nail rings higher the deeper it sits
  const hoehe = p => {
    const x = K.rechne('nagel', { p }),
      w = f => {
        let a = 0,
          b = 0;
        for (let i = 0; i < 3000; i++) {
          a += x[i] * Math.cos((2 * Math.PI * f * i) / K.SR);
          b += x[i] * Math.sin((2 * Math.PI * f * i) / K.SR);
        }
        return a * a + b * b;
      };
    let best = 0,
      f0 = 0;
    for (let f = 1700; f < 2900; f += 20) if (w(f) > best) [best, f0] = [w(f), f];
    return f0;
  };
  assert.ok(hoehe(0.75) > hoehe(0) + 150, `${hoehe(0)} → ${hoehe(0.75)} Hz`);
  // heavier wood is deeper
  assert.ok(K.TON.tiefe(80) < K.TON.tiefe(8) && K.TON.tiefe(8) < K.TON.tiefe(1));
});

// ---- a whole building, with a clock of its own ----
function akustik() {
  const knoten = () => ({ connect() {}, gain: { value: 0, setTargetAtTime() {} }, frequency: {}, Q: {}, pan: {}, playbackRate: { value: 1, setTargetAtTime() {} }, start() {}, stop() {} });
  const c = { currentTime: 0, createBuffer: (n, l, sr) => ({ duration: l / sr, copyToChannel() {} }), createBufferSource: knoten, createGain: knoten, createBiquadFilter: knoten, createStereoPanner: knoten };
  return { ctx: c, sfx: knoten() };
}
function laufe(o = {}) {
  const ton = [],
    sagt = [],
    ev = [],
    r = akustik(),
    save = { m: new Map(), keys: () => [], key() {}, get(k) { return this.m.get(k) || null; }, set(k, v) { this.m.set(k, JSON.parse(JSON.stringify(v))); return true; } };
  let uhr = 0;
  const schritte = [],
    warten = []; // idle moments: one per picture
  GGTON.umgebung({ raw: () => r, ohr: () => ({ p: [2, 9, 3], r: [1, 0] }), schritt: (x, y, v) => schritte.push([x, y, v]), jetzt: () => uhr, leerlauf: f => warten.push(f), geher: o.geher && (() => o.geher(uhr)), teilort: o.teilort, wo: o.wo });
  GGLEBEN.umgebung({ stage: new El('div'), cam: null, scene: { add(g) { this.g = g; g.parent = this; }, remove() { this.g = null; } }, mat: () => ({ dispose() {} }), save, wetter: () => ({ regen: 0, schnee: 0, temp: 15, wind: 2, wolken: 0.2, sicht: 20000 }), stunde: () => 10, hell: () => true, hund: () => ({ name: 'Hasso', x: 2, y: 3 }), heute: () => '22. Dezember 2026', ...(o.bau ? { bau: o.bau } : {}) });
  GGTON.verbinde(KERN);
  GGLEBEN.verbinde(KERN);
  const ab = [KERN.on('leben:sagt', d => sagt.push({ t: uhr, ...d })), KERN.on('*', (d, n) => ev.push({ t: uhr, n, d }))];
  for (const k of o.aus || []) GGLEBEN.einstellung(k, false);
  const E = o.E || ablauf(PLAN, { tempo: o.tempo || 1, art: o.art || 'zuschauen' }),
    bis = E[E.length - 1].t + (o.nach === undefined ? 30 : o.nach);
  let i = 0;
  GGTON.S.gespielt.length = 0;
  for (uhr = 0; uhr < bis; uhr += 1 / 30) {
    while (i < E.length && E[i].t <= uhr) {
      if (o.vor) o.vor(E[i], uhr);
      KERN.emit(E[i].name, E[i].data);
      i++;
    }
    KERN.update(1 / 30);
    if (warten.length) warten.shift()();
    while (GGTON.S.gespielt.length) ton.push({ t: uhr, ...GGTON.S.gespielt.shift() });
  }
  for (const f of ab) f();
  return { ton, sagt, ev, save, schritte, dauer: E[E.length - 1].t };
}

test('a winter garden, watched: sounds to the work, talk now and then, one topping-out, the card, then silence', () => {
  const L = laufe(),
    n = a => L.ton.filter(x => x.art === a).length;
  // every movement of the plan is heard
  for (const a of ['nagel', 'schlag', 'spaten', 'erdwurf', 'schaufel', 'stampfer', 'mischen', 'beton', 'abziehen', 'waage', 'schrauber', 'bohrer', 'saege', 'abschnitt', 'massband', 'massbandzu', 'gummi', 'pinsel', 'holz', 'platte', 'glas', 'werkzeugkiste', 'ukulele', 'scherben', 'becher'])
    assert.ok(n(a) > 0, 'heard: ' + a);
  assert.ok(L.schritte.length > 10, 'steps while carrying');
  // the hammer sounds exactly when it hits
  const schlaege = L.ton.filter(x => x.art === 'nagel' || x.art === 'schlag').map(x => x.t),
    soll = ablauf(PLAN).filter(e => e.name === 'schau:schlag' && e.data.art === 'haemmern').map(e => e.t);
  assert.equal(schlaege.length, soll.length);
  soll.forEach((t, i) => assert.ok(Math.abs(schlaege[i] - t) < 0.05, `blow ${i}: ${schlaege[i]} for ${t}`));
  // talk: not a chatter, nothing twice, never two at once except the toast
  assert.ok(L.sagt.length >= 14 && L.sagt.length <= 60, L.sagt.length + ' sayings in ' + Math.round(L.dauer) + ' s');
  const wohl = new Set(GGTEXTE.ZUM_WOHL),
    s = L.sagt.filter(x => !wohl.has(x.text));
  assert.equal(new Set(s.map(x => x.text)).size, s.length, 'nothing twice');
  for (let i = 1; i < s.length; i++) assert.ok(s[i].t - s[i - 1].t > 1.4, 'one after the other: ' + s[i].text);
  assert.ok(new Set(s.map(x => x.wer)).size === 4, 'all four talk');
  // the topping-out comes after the last rafters and before the covering
  const rf = L.ev.filter(e => e.n === 'leben:richtfest');
  assert.equal(rf.length, 1);
  const deck = L.ev.find(e => e.n === 'schau:schritt' && e.d.schritt.id === 'f1').t;
  assert.ok(Math.abs(rf[0].t - deck) < 0.2, 'when the roof’s frame stands');
  assert.ok(rf[0].d.an[2] > 2.4, 'at the ridge: ' + rf[0].d.an);
  // at the end nothing runs any more
  const st = GGLEBEN.stand();
  assert.equal(st.karte, true, 'the card may stay when the show is closed');
  assert.equal(st.laeuft, false);
  assert.equal(st.kranz, null, 'the wreath is taken down');
  assert.deepEqual(GGTON.laeuft(), []);
  assert.ok(!KERN.ticks().some(t => /gg_schau/.test(t)), KERN.ticks().join());
  assert.deepEqual(st.abz, [], 'badges only for one’s own work');
});

test('built by hand: a badge for every phase, kept; the card knows them', () => {
  const L = laufe({ art: 'selbst' }),
    st = GGLEBEN.stand();
  assert.deepEqual(st.abz, ['Augenmaß', 'Fester Grund', 'Ebene Sache', 'Im Lot', 'Zimmermann', 'Wetterfest', 'Guter Ausblick', 'Letzter Schliff']);
  const v = L.save.m.get('pav-leben-v1');
  assert.equal(Object.keys(v.abz).length, 8);
  assert.ok(v.alt.length > 10 && v.alt.length <= 90, 'remembers what was said');
  const e = KERN.tasks.list().find(x => x.key === 'bauen:abzeichen');
  assert.ok(e && /8 von 11/.test(e.title) && e.status === 'läuft', JSON.stringify(e));
});

test('built by hand: the others are heard walking, a part sounds where it sits, one\u2019s own steps are the game\u2019s', () => {
  const schluss = art => ({ t: 180.5, name: 'schau:ende', data: { fertig: false, art, minuten: 1 } }),
    E = [...ablauf(PLAN, { art: 'selbst' }).filter(e => e.t < 180), schluss('selbst')],
    gang = t => [
      [1, 5 + Math.min(12, t) * 1.2, 0], // Christoph walks for twelve seconds
      [2, t < 20 ? 0 : 30, 0], // Sarah is put elsewhere: no step
    ],
    L = laufe({ E, nach: 1, geher: gang, teilort: () => [6.5, 5, 1], wo: () => [90, 0, 1.8] });
  const n = L.schritte.filter(s => s[0] < 30).length;
  assert.ok(n >= 17 && n <= 21, n + ' steps on 14.4 m');
  assert.equal(L.schritte.filter(s => s[0] >= 30).length, 0, 'neither a jump nor a movement makes steps');
  const teile = E.filter(e => e.name === 'schau:teil').length;
  assert.ok(teile > 0 && L.ton.some(x => x.an && x.an[0] === 6.5), 'at its place');
  // watched, the steps come out of the movement
  const Z = laufe({ E: [...ablauf(PLAN).filter(e => e.t < 180), schluss('zuschauen')], nach: 1, geher: gang, wo: () => [90, 0, 1.8] });
  assert.ok(Z.schritte.length && Z.schritte.every(s => s[0] === 90));
});

test('the first step counts although it is told before the start; watched to the end, then „Noch einmal“ and closed in the middle', () => {
  const E = ablauf(PLAN, { bleibt: 30 }),
    ende = E.pop();
  const zwei = ablauf(PLAN).filter(e => e.name !== 'schau:start' && e.name !== 'schau:ende').filter(e => e.t < 40);
  for (const e of zwei) E.push({ ...e, t: e.t + ende.t });
  E.push({ t: ende.t + 40, name: 'schau:ende', data: { fertig: false, art: 'zuschauen' } });
  const schritte = [];
  const L = laufe({ E, nach: 2, vor: (e, t) => e.name === 'schau:griff' && t < 6 && schritte.push(GGLEBEN.stand().nr) });
  assert.equal(schritte[0], 1);
  assert.ok(L.sagt.some(x => x.t > ende.t && x.t < ende.t + 40), 'talks again the second time');
  assert.equal(L.ev.filter(e => e.n === 'leben:richtfest').length, 1);
  assert.equal(GGLEBEN.stand().karte, false);
  assert.equal(GGLEBEN.stand().laeuft, false);
});

test('skipped to the end and closed: only the card', () => {
  const E = [
    { t: 0, name: 'schau:schritt', data: { nr: 16, n: 16, schritt: PLAN.schritte[15] } },
    { t: 0, name: 'schau:start', data: { id: 1, name: PLAN.name, art: 'zuschauen', plan: PLAN } },
    { t: 6, name: 'schau:ende', data: { fertig: true, art: 'zuschauen' } },
  ];
  const L = laufe({ E, nach: 8 });
  assert.equal(GGLEBEN.stand().karte, true);
  assert.equal(GGLEBEN.stand().laeuft, false);
  assert.ok(!L.sagt.some(s => s.t > 6.1), 'nobody talks after the show is closed');
  // the last step done and closed in the same moment
  laufe({ E: [...E.slice(0, 2), { t: 5, name: 'schau:phase', data: { von: 'Ausbau', zu: '' } }, { t: 5.1, name: 'schau:ende', data: { fertig: true, art: 'zuschauen' } }], nach: 3 });
  assert.equal(GGLEBEN.stand().karte, true);
});

test('a machine or a device that is set up gets no wreath, whatever its steps are called', () => {
  const L = laufe({ bau: () => ({ plan: PLAN, name: PLAN.name, typ: 'ws-tischkreissaege', geraet: true }) });
  assert.equal(L.ev.filter(e => e.n === 'leben:richtfest').length, 0);
  assert.equal(GGLEBEN.stand().karte, true, 'the card at the end stays');
});

test('at four times the speed: fewer words, sounds do not pile up', () => {
  const L = laufe({ tempo: 4 });
  assert.ok(L.sagt.length < 30, L.sagt.length + ' sayings');
  const bohr = L.ton.filter(x => x.art === 'schrauber').map(x => x.t);
  for (let i = 1; i < bohr.length; i++) assert.ok(bohr[i] - bohr[i - 1] > 0.05);
});

test('jumping sets many parts at once: no noise, no topping-out, no badge; leaving is quiet', () => {
  const s = PLAN.schritte,
    alle = PLAN.teile.filter(t => !t.hilf);
  const E = [{ t: 0, name: 'schau:start', data: { id: 1, name: PLAN.name, art: 'selbst', plan: PLAN } }];
  E.push({ t: 1, name: 'schau:schritt', data: { nr: 11, n: 16, schritt: s[10] } });
  alle.slice(0, 12).forEach(t => E.push({ t: 1.01, name: 'schau:teil', data: { id: t.id, name: t.name, kg: t.kg } }));
  E.push({ t: 1.05, name: 'schau:schritt', data: { nr: 14, n: 16, schritt: s[13] } });
  E.push({ t: 4, name: 'schau:ende', data: { fertig: false, art: 'selbst', minuten: 0 } });
  const L = laufe({ E, nach: 3 });
  assert.ok(L.ton.filter(x => ['holz', 'platte', 'glas', 'stein', 'kies'].includes(x.art)).length <= 4);
  assert.equal(L.ev.filter(e => e.n === 'leben:richtfest').length, 0);
  assert.equal(L.ev.filter(e => e.n === 'leben:abzeichen').length, 0);
  assert.equal(GGLEBEN.stand().karte, false);
  assert.equal(GGLEBEN.stand().laeuft, false);
});

test('a stage that tells no blows: the beat is kept all the same; a pause is silent', () => {
  const G = { griffe: [{ wer: 1, art: 'haemmern', an: [0, 0, 1], dauer: 8, zeit: 0 }], titel: 'Bretter nageln', was: '', material: ['Nägel'] };
  const E = [
    { t: 0, name: 'schau:start', data: { id: 1, name: 'x', art: 'zuschauen' } },
    { t: 0.1, name: 'schau:schritt', data: { nr: 1, n: 1, schritt: G } },
    { t: 0.2, name: 'schau:griff', data: { wer: 1, art: 'haemmern', an: [0, 0, 1], teil: null, takt: 1 } },
    { t: 4.2, name: 'schau:pause', data: { an: true } },
    { t: 7.2, name: 'schau:pause', data: { an: false } },
    { t: 20, name: 'schau:ende', data: { fertig: false } },
  ];
  const L = laufe({ E, nach: 1 }),
    n = L.ton.filter(x => x.art === 'nagel').map(x => x.t);
  assert.ok(n.length >= 6, n.length + ' blows');
  assert.ok(!n.some(t => t > 4.25 && t < 7.15), 'none during the pause');
  assert.ok(n.every(t => t < 12), 'none after the movement');
});

test('switches: silent, without words, without games', () => {
  const L = laufe({ aus: ['sprueche', 'ton'] });
  assert.equal(L.sagt.length, 0, 'not a word');
  assert.equal(L.ton.length, 0, 'not a sound');
  GGLEBEN.einstellung('sprueche', true);
  GGLEBEN.einstellung('ton', true);
  GGLEBEN.einstellung('probe', false);
  assert.equal(GGLEBEN.probe('haemmern'), null, '„Nur bauen“');
  GGLEBEN.einstellung('probe', true);
  assert.equal(GGLEBEN.probe('schauen'), null, 'no game for looking');
  assert.equal(GGLEBEN.einstellung('quatsch', true), undefined);
});

// Falko is to hear the saw, the drill and the wood being laid down. On GitHub they were missing: the film ran faster there than the clock on
// the wall, by which „never more than eight sounds in a second“ was counted. Here the real stage plays the real plan as fast as it can.
test('the real film: saw, drill, hammer, spade and every piece of wood is heard, however fast the computer plays it', async () => {
  const THREE = await import('three'),
    { GBBAU } = await import('../../src/gbau/gb_bau.js'),
    { GGHAND } = await import('../../src/gg/gg_hand.js'),
    { GGSCHKERN } = await import('../../src/gg/gg_schau_kern.js'),
    { GGSCHBUCH } = await import('../../src/gg/gg_schau_buch.js');
  const uk = x => 3 - 0.42 * Math.abs(x),
    wirt = {
      art: 'giebel',
      vor: 0.5,
      uk: [-2.95, 0, 2.95].map(x => [x, uk(x)]),
      first: { x: 0, z: 3, tan: 0.42 },
      wandOk: 2.15,
      oeff: [],
    },
    W = GBBAU.build('anbau-wintergarten', {
      an: 'bungalow',
      traufe: 1.96,
      form: 'giebel',
      wirt,
      w: 3.6,
      d: 3.1,
    }).werk(),
    netz = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    laeuft = [], // what the sound card plays just now: [end, source]
    r = akustik();
  let uhr = 0,
    n = 0;
  const quelle = r.ctx.createBufferSource;
  r.ctx.createBufferSource = () => {
    const s = quelle();
    s.start = () => (n++, laeuft.push([uhr + (s.buffer ? s.buffer.duration : 0), s]));
    return s;
  };
  for (const [tempo, alle] of [
    [
      1,
      [
        'saegen',
        'schrauben',
        'bohren',
        'haemmern',
        'graben',
        'stampfen',
        'klopfen',
        'giessen',
        'mischen',
        'abziehen',
        'streichen',
        'holz',
      ],
    ],
    [4, ['saegen', 'bohren', 'haemmern', 'stampfen', 'giessen']],
  ]) {
    let B = null;
    const griffe = [],
      ton = [];
    // no clock handed in, and never an idle moment to compute anything ahead
    GGTON.umgebung({
      raw: () => r,
      ohr: () => ({ p: [6, -8, 4], r: [1, 0] }),
      leerlauf: () => {},
      tempo: () => (B && B.D && B.laeuft ? GGSCHBUCH.raffer(B.D, B.tn) * B.tempoK : 0),
    });
    B = GGSCHKERN.buehne(
      {
        scene: { add() {}, remove() {} },
        geoOf: () => netz,
        mat: () => new THREE.MeshBasicMaterial(),
        figur: () => null,
        schlaege: (a, d) => GGHAND.schlaege(a, d),
        boden: () => 0,
        dirty() {},
        melde: (k, d) => KERN.emit(k, d),
        kamera: null,
      },
      W,
      { x: 0, y: 0, az: 180, z: 0 }
    );
    const ab = [
      KERN.tick(dt => B.takt(dt), 'test/schau'),
      KERN.on('schau:griff', d => griffe.push({ art: d.art, a: uhr, b: uhr + d.dauer / d.takt })),
      KERN.on(
        'schau:teil',
        d =>
          GGTON.stoff({ ...W.teile.find(t => t.id === d.id), ...d }) === 'holz' &&
          griffe.push({ art: 'holz', a: uhr, b: uhr })
      ),
    ];
    KERN.emit('schau:start', { id: 1, name: W.name, art: 'zuschauen', plan: W });
    B.zu(0);
    B.tempo(tempo);
    B.spiel(true);
    GGTON.S.gespielt.length = 0;
    GGTON.S.stimmen = 0; // (the sound cards of the tests above never told that a sound had ended)
    for (; !B.fertig && uhr < 4000; uhr += 0.05) {
      KERN.update(0.05);
      while (GGTON.S.gespielt.length) ton.push({ t: uhr, ...GGTON.S.gespielt.shift() });
      for (let i = laeuft.length; i--;) if (laeuft[i][0] <= uhr) laeuft.splice(i, 1)[0][1].onended();
    }
    for (const f of ab) f();
    KERN.emit('schau:ende', { fertig: true, art: 'zuschauen', minuten: 8 });
    KERN.update(0.05);
    assert.ok(B.fertig, 'to the end');
    const KLINGT = {
      saegen: ['saege'],
      schrauben: ['schrauber'],
      bohren: ['bohrer'],
      haemmern: ['nagel', 'schlag'],
      graben: ['spaten', 'erdwurf'],
      stampfen: ['stampfer'],
      klopfen: ['gummi', 'stein'],
      giessen: ['beton', 'kies', 'wasser'],
      mischen: ['mischen'],
      abziehen: ['abziehen'],
      streichen: ['pinsel'],
      holz: ['holz'],
    };
    for (const art of alle) {
      const G = griffe.filter(g => g.art === art),
        stumm = G.filter(
          g =>
            !ton.some(
              x => x.da && KLINGT[art].includes(x.art) && x.t >= g.a - 0.06 && x.t <= Math.max(g.b, g.a + 0.6) + 0.4
            )
        );
      assert.ok(G.length > 0, art + ' occurs');
      assert.equal(
        stumm.length,
        0,
        `${art} at ${tempo}×: ${stumm.length} of ${G.length} silent, the first at ${stumm[0] && stumm[0].a.toFixed(1)} s`
      );
    }
    assert.deepEqual(
      [...new Set(ton.filter(x => !x.da && x.laut > 0.05).map(x => x.art))],
      [],
      'whatever is played is heard'
    );
    let dicht = 0;
    for (let i = 0; i < ton.length; i++)
      dicht = Math.max(dicht, ton.filter(x => x.t >= ton[i].t && x.t < ton[i].t + 0.95).length);
    assert.ok(dicht <= 9, dicht + ' sounds within a second');
    // loud enough above birds and wind (−31 dB), from where the camera stands
    if (tempo === 1)
      for (const art of ['saege', 'schrauber', 'holz']) {
        const v = Math.max(...ton.filter(x => x.art === art).map(x => x.laut)),
          db = GGKLANG.ARTEN[art].db + 20 * Math.log10(v);
        assert.ok(db > -27.5 && db < -18, `${art}: ${db.toFixed(1)} dB at the ear`);
      }
  }
  assert.ok(n > 500, n + ' sounds from the card');
});
