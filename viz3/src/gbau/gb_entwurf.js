// ===================== v26-fluss: a garden is drawn beside the page (GBENTWURF) =====================
// A click on a ready-made garden, on a style, on „Noch eine“: the generator (gb_ideen.js) weighs places for one to three seconds. It did that between the
// pictures, in pieces that held them up – for a second and a half on a slow machine. Now a worker does it (lazy/entwurf.js: the same code, the same garden),
// and the picture goes on. GBIDEEN.erzeugeLangsam asks here first; where there is no worker (a page that forbids it), or one that is no help, it draws on the page
// as before.
//   garden.karte             its plan as a card's picture, where the worker drew it (nobody changed it since)
//   GBENTWURF.ruf()          it will be needed in a moment: the worker starts, nothing is asked yet (grund/entwurf_ein.js, while the plants are on their way)
//   GBENTWURF.warm()         the shelf with the gardens is open: the worker starts and gets the plants and the plot of now
//   GBENTWURF.ahne(opt)      the pointer rests on a card: its garden is drawn ahead (given up as soon as another one is asked for)
//   opt.nebenbei: true       … it is only for the picture on its card: whatever somebody waits for goes first      opt.sagt(0 … 1)   how far it is
//   GBENTWURF.eilig(opt)     somebody clicked on a garden that is being drawn for its card: from now on it goes first
//   GBENTWURF.bauten(items, tag)   the things of a garden built there too → hole(i, k): the build of thing i (k 0 for the garden, 1 for the plan) or null: build
//                            it here (a promise); null: no worker. A long path, a house with all that is in it takes up to half a second, unpacking a few ms.
//                            hole.halt(): the garden is not wanted any more
//   GBENTWURF.preise(L, nimm)   v26-zusammen: what the things of L ({ typ, o, solide }) cost, worked out there: nimm(i, [eur, length, width, area]) one after the
//                            other; what stays out is worked out on the page. false: no worker
//   GBENTWURF.faeden         so many workers share the gardens of the library: three on eight cores, two on four, one on a phone and where the processor draws the pictures as well
//                            (?faeden=n). The helpers live as long as the shelf is being drawn
//   GBENTWURF.vorschlaege(plot, { antworten, info, klima, boden }, je)   the library for this plot: its gardens come one after the other (below). On a plot of one's own they are kept in the
//                            browser when all are drawn and come from there at the next visit, all at once (grund/entwuerfe/entw_lager.js; not with ?ohnevorrat, ?vorrat=neu draws them anew)
//   GBENTWURF.stand          { faden, n, ms, vorab, bauten, preise, start: how often it was started, helfer: so many at work now, vorrat: shelves that were ready, fehler } for the tests
import { BASE } from '../core/head.js';
import { GPLAN } from '../gplan/gplan.js';
import { ENTWLAGER } from '../grund/entwuerfe/entw_lager.js';
import { GBFORM } from './gb_form.js';
import { GBIDEEN } from './gb_ideen.js';
import { GBGRUEN } from './gb_gruen.js';
import { GBWIESENBILD } from './gb_wiesenbild.js';
export const GBENTWURF = (() => {
  const KARTE = { b: 300, quer: true }; // the size of a plan on a card (gg/gg_ideen.js, gg/gg_fertig.js)
  const S = { n: 0, ms: 0, vorab: 0, bauten: 0, preise: 0, start: 0, vorrat: 0, fehler: '' };
  let W = null, // the worker; false: none here
    nr = 0,
    daten = null, // what it has: the plants …
    gemalt = false,
    site = null, // … and the plot
    fragt = 0, // gardens somebody waits for
    ruhe = 0;
  const OFFEN = new Map(); // nr → answer
  const VOR = new Map(); // what is drawn ahead: key → { site, p }
  const LAEUFT = new Map(); // what is being drawn: key → { nr, ende: somebody waits for it, called when that is over }
  // no graphics card: the processor draws the pictures as well
  const weich = () => !!(window.GLINFO && window.GLINFO.soft);
  function aus(warum, nochmal) {
    S.fehler = String(warum || 'worker');
    if (W) W.terminate();
    W = nochmal && S.start < 3 ? null : false;
    daten = site = null;
    VOR.clear();
    const L = [...OFFEN.values()];
    OFFEN.clear();
    for (const f of L) f({ fehler: S.fehler });
  }
  const neuer = () => new Worker(new URL('lazy/entwurf.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
  function werk() {
    if (W !== null) return W;
    try {
      const w = neuer();
      W = w;
      S.start++;
      W.onmessage = e => {
        clearTimeout(w.uhr);
        if (!weich()) still = 0;
        const f = OFFEN.get(e.data.nr);
        if (!e.data.mehr) OFFEN.delete(e.data.nr);
        if (f) f(e.data);
      };
      W.onerror = e => {
        e.preventDefault && e.preventDefault();
        aus(e.message);
      };
      W.onmessageerror = () => aus('messageerror');
    } catch (e) {
      aus((e && e.message) || e);
    }
    return W;
  }
  // Somebody waits for a garden: is the worker still at it? Every answer is a sign of life, and it says after each step how far it is. Ten seconds without one (counted, not read
  // from the clock: that jumps when the machine wakes up) and the page draws this garden itself. A big plot may take its time: up to 28.12.2026 it was stopped after ten seconds in
  // any case, for good, and the page stuttered for two minutes instead. Where the processor draws the pictures as well they leave it nothing – half a minute, seen on a Windows
  // machine without a graphics card: there ten seconds are all it gets, and from then on the page draws, as before
  let still = 0,
    wache = 0;
  // (every single step takes longer on a bigger plot, in step with its area: 3.4 s on 50 000 m² in a container. Ten seconds up to 8000 m², a minute there)
  const geduld = () => (weich() ? 10 : Math.max(10, GBFORM.inhalt((site && site.boundary) || []) / 800));
  function wartet() {
    let da = true;
    fragt++;
    still = 0;
    wache = wache || setInterval(() => ++still > geduld() && aus('too slow', !weich()), 1000);
    return () => {
      if (!da) return;
      da = false;
      if (!--fragt) wache = clearInterval(wache) || 0;
    };
  }
  const frag = (o, je) =>
    new Promise(r => {
      o.nr = ++nr;
      OFFEN.set(o.nr, je || r);
      try {
        W.postMessage(o);
      } catch (e) {
        OFFEN.delete(o.nr); // (something in it that cannot be sent)
        (je || r)({ fehler: String(e) });
      }
    });
  // the plants once, the plot whenever it is another one
  function bereit(q) {
    const roh = GPLAN.data.roh;
    if (!roh || !werk()) return false;
    // … and the leaves and flowers are painted while nobody waits for them: it has its question first
    if (!gemalt) {
      gemalt = true;
      setTimeout(async () => {
        const r = await frag({ bilder: true });
        if (r.blatt) GBGRUEN.atlas(r.blatt);
        if (r.wiese) GBWIESENBILD.bild(r.wiese);
      }, 0);
    }
    const w = W,
      gib = o => frag(o).then(r => r.fehler && W === w && aus(r.fehler));
    // (no sign of life for half a minute after the first question – it takes one second to start: the page draws itself, nobody waits for ever)
    w.uhr ||= setTimeout(() => W === w && aus('no answer'), 30000);
    if (daten !== roh) gib({ daten: (daten = roh) });
    if (site !== q) {
      VOR.clear();
      gib({ site: (site = q) });
    }
    return !!W;
  }
  // (two minutes after the last garden it goes: what it keeps is for the next click. V63: half a minute on a phone)
  function bald() {
    clearTimeout(ruhe);
    ruhe = setTimeout(
      () => {
        if (OFFEN.size) return bald();
        if (W) W.terminate();
        W = daten = site = null;
        VOR.clear();
      },
      window.GERAET && window.GERAET.leicht ? 30000 : 120000
    );
  }
  const auftrag = o => {
    const { _q, site: s, zeig, nebenbei, sagt, ...opt } = o,
      q = s || (_q && _q.site);
    return {
      q,
      zeig,
      nebenbei,
      sagt,
      opt: q === (_q && _q.site) ? opt : Object.assign(opt, { site: s }),
      key: JSON.stringify([opt, zeig]),
    };
  };
  const antwort = r => {
    if (!r || r.fehler || r.weg) return null;
    S.n++;
    S.ms = Math.round(r.ms);
    if (r.idee && r.blicke) r.idee.blicke = r.blicke;
    // (not one of its own properties: a copy that is changed has no picture yet)
    if (r.idee && r.karte) Object.defineProperty(r.idee, 'karte', { value: r.karte });
    return r;
  };
  // → the garden (null: there is none on this plot); undefined: not here, draw it on the page
  async function zeichne(o) {
    const { q, zeig, opt, key, nebenbei, sagt } = auftrag(o),
      Q = (o._q && o._q.site) || q;
    // (a clock or a plant list of its own comes from the tests)
    if (o.uhr || o.db || !q || window.PHASE | 0 || !bereit(Q)) return undefined;
    bald();
    const v = VOR.get(key),
      l = { nr: 0, ende: nebenbei ? null : wartet() };
    VOR.delete(key);
    try {
      let r = v && antwort(await v);
      if (!r && W) {
        const L = { opt, zeig, nebenbei, karte: KARTE, sagt: !!sagt },
          a = await new Promise(f => {
            frag(L, m => (m.mehr ? sagt(m.anteil) : f(m)));
            l.nr = L.nr;
            LAEUFT.set(key, l);
          });
        if (a.fehler) console.warn('GBENTWURF', (S.fehler = a.fehler));
        r = antwort(a);
      }
      return r ? r.idee : undefined;
    } finally {
      if (LAEUFT.get(key) === l) LAEUFT.delete(key);
      if (l.ende) l.ende();
    }
  }
  function eilig(o) {
    const l = LAEUFT.get(auftrag(o).key);
    if (!W || !l || l.ende) return;
    l.ende = wartet();
    frag({ eilig: l.nr });
  }
  const ruf = () => void (werk() && bald());
  function warm() {
    if (W === false || window.PHASE | 0) return Promise.resolve(false);
    return GPLAN.loadData()
      .then(() => {
        const q = GBIDEEN.quelle();
        if (!q.site || !bereit(q.site)) return false;
        bald();
        return true;
      })
      .catch(() => false);
  }
  async function ahne(o) {
    if (!(await warm()) || fragt) return; // (a click waits for one: that one first)
    const a = auftrag(Object.assign({ _q: GBIDEEN.quelle() }, o));
    if (VOR.has(a.key) || LAEUFT.has(a.key)) return;
    S.vorab++;
    if (VOR.size > 3) VOR.delete(VOR.keys().next().value);
    const p = frag({ opt: a.opt, zeig: a.zeig, karte: KARTE, vorab: true });
    VOR.set(a.key, p);
    if ((await p).weg && VOR.get(a.key) === p) VOR.delete(a.key); // (given up: the pointer moved on)
  }
  const packAus = B => {
    for (const q of [B, B.extra])
      for (const k of q ? Object.keys(q) : [])
        if (q[k] && typeof q[k] === 'object' && 'sagt' in q[k] && Object.keys(q[k]).length === 1) {
          const v = q[k].sagt;
          q[k] = () => v;
        }
    return B;
  };
  function bauten(items, tag) {
    if (!W || window.PHASE | 0) return null;
    const D = items.map(() => [0, 1].map(() => ({ da: undefined, ruf: null }))),
      gib = (i, k, B) => {
        const d = D[i][k];
        d.da = B ? packAus(B) : null;
        if (d.ruf) d.ruf(d.da);
      };
    let zu = false;
    const L = { bauten: items.map(q => ({ typ: q.typ, o: q.o })), tag };
    frag(L, m => {
      if (m.mehr) {
        if (m.B) S.bauten++;
        return gib(m.i, m.k, m.B);
      }
      zu = true;
      D.forEach((d, i) => d.forEach((q, k) => q.da === undefined && gib(i, k, null)));
    });
    bald();
    const hole = (i, k) => {
      const d = D[i][k];
      if (d.da === undefined && !zu) return new Promise(r => (d.ruf = r));
      const B = d.da || null;
      d.da = null; // (each is given once)
      return Promise.resolve(B);
    };
    // (the garden was stopped: the next one does not wait for the rest of it)
    hole.halt = () => W && !zu && frag({ halt: L.nr });
    return hole;
  }
  function preise(L, nimm) {
    if (!werk()) return false;
    frag({ preise: L }, m => {
      if (!m.mehr || !m.r) return;
      S.preise++;
      nimm(m.i, m.r);
    });
    bald();
    return true;
  }
  // ---- a shelf shared among several workers ----
  // Each of its gardens is drawn for itself. W draws every n-th of them, and whatever somebody clicks on meanwhile; helpers draw the others and go as soon as they are done. Who stays
  // on the shelf is chosen from all, so each says what its gardens are worth and hears it of the others
  const HELFER = new Set(),
    wahl = +((globalThis.location && location.search.match(/[?&]faeden=(\d)/)) || [])[1] || 0;
  function faeden() {
    const k = (globalThis.navigator && navigator.hardwareConcurrency) || 2;
    return wahl || (weich() || (window.GERAET && window.GERAET.leicht) ? 1 : k >= 8 ? 3 : k >= 4 ? 2 : 1);
  }
  // one that gets this question alone; je: what it says, its last word too ({ weg: true }: it was sent away)
  function helfer(q, frage, je) {
    const w = neuer(),
      h = {
        nr: 3,
        sag: o => w.postMessage(o),
        weg(m = { weg: true }) {
          if (!HELFER.delete(h)) return;
          clearTimeout(uhr);
          w.terminate();
          je(m);
        },
      },
      uhr = setTimeout(() => h.weg({ fehler: 'no answer' }), 30000);
    w.onmessage = e => {
      clearTimeout(uhr);
      const m = e.data;
      if (m.nr === h.nr && m.mehr) je(m);
      else if (m.nr === h.nr || m.fehler) h.weg(m);
    };
    w.onerror = e => {
      e.preventDefault && e.preventDefault();
      h.weg({ fehler: e.message || 'worker' });
    };
    w.onmessageerror = () => h.weg({ fehler: 'messageerror' });
    HELFER.add(h);
    for (const [i, o] of [{ daten }, { site: q }, { vorschlaege: frage }].entries()) h.sag({ nr: i + 1, ...o });
    return h;
  }
  let laeufe = 0;
  // → its last word: { ende }, { weg }: a newer question came, { fehler }: the first worker could not
  const geteilt = (q, was, je, n) =>
    new Promise(r => {
      const lauf = 'regal ' + ++laeufe,
        frage = i => ({ ...was, teil: [i, n], lauf }),
        REST = [], // so many each part still has to draw …
        NOTEN = [], // … and what its gardens are worth
        WER = []; // … and who draws it
      let offen = n,
        gewaehlt = false;
      const bei = i => {
          const L = { vorschlaege: frage(i) };
          frag(L, m => nimm(i, m, true));
          return { nr: L.nr, sag: o => W && W.postMessage({ nr: ++nr, ...o }) };
        },
        ende = m => {
          if (!offen) return;
          offen = 0;
          for (const h of WER) if (h.weg) h.weg();
          r(m);
        };
      function nimm(i, m, erster) {
        if (!offen) return;
        if (!m.mehr) {
          // (a helper that fails: the first worker draws its part as well)
          if (m.fehler && !erster) WER[i] = bei(i);
          else if (!m.ende || offen === 1) ende(m);
          else offen--;
          return;
        }
        if (m.von) for (let k = 0; k < n; k++) REST[k] ??= Math.ceil((m.von - k) / n);
        if ('rest' in m) REST[i] = m.rest;
        if (m.karten) je({ karten: m.karten, rest: REST.reduce((s, v) => s + v, 0) });
        if (m.noten) {
          NOTEN[i] = m.noten;
          if (NOTEN.filter(Boolean).length === n) for (const h of WER) h.sag({ noten: NOTEN.flat(), zu: h.nr });
        }
        if (m.reihe && !gewaehlt) je({ reihe: m.reihe });
        gewaehlt ||= !!m.reihe;
        if (m.preise) je({ preise: m.preise });
      }
      WER[0] = bei(0);
      for (let i = 1; i < n; i++)
        try {
          WER[i] = helfer(q, frage(i), m => nimm(i, m));
        } catch (e) {
          WER[i] = bei(i);
        }
    });
  // (Falko's own garden has no packet, and keeps none)
  const schalter = wort => !!globalThis.location && new RegExp(`[?&](${wort})\\b`).test(location.search),
    lager = () => !!window.GRUNDSTUECK && !schalter('ohnevorrat|offline');
  let gefragt = 0,
    // is there any? Asked while the page still loads: at a first visit the question alone would cost half a second, with everything else that is going on then
    hat = lager() && globalThis.caches ? caches.has(ENTWLAGER.NAME).catch(() => false) : false;
  // the design engine's gardens for the plot q (grund/entwurf_ein.js): je({ karten, rest, reihe? }) as they come, je({ schritt }) after each step where one is asked for alone; all at
  // once, with their prices and vorrat: true, when they were drawn at an earlier visit
  // → true: all of them, false: a newer question came, null: no worker, the page draws them itself. (One that was replaced meanwhile: the new one is asked for all of it again)
  async function vorschlaege(q, frage, je) {
    const mein = frage.nur ? 0 : ++gefragt,
      hebt = !frage.nur && lager(),
      was = hebt ? { ...frage, lager: true } : frage;
    while (bereit(q)) {
      // (one alone: somebody waits for it, until its best drawing is there)
      const w = W,
        n = was.nur ? 1 : faeden(),
        da = was.nur ? wartet() : () => {};
      if (!was.nur) for (const h of [...HELFER]) h.weg(); // (they drew the shelf before this one)
      if (hebt && !schalter('vorrat=neu')) {
        const { karten, reihe, preise } = (await hat) ? await new Promise(r => frag({ vorrat: frage }, r)) : {};
        if (mein !== gefragt) return false;
        if (W !== w) continue;
        if (karten) {
          S.vorrat++;
          je({ karten, rest: 0, reihe, preise, vorrat: true });
          bald();
          return true;
        }
      }
      const m = await (n > 1
        ? geteilt(q, was, je, n)
        : new Promise(r =>
            frag({ vorschlaege: was }, m => {
              if (!m.mehr || m.reihe) da();
              if (m.mehr) je(m);
              else r(m);
            })
          ));
      bald();
      if (hebt && m.ende) hat = true;
      if (!m.fehler) return !m.weg;
      if (W === w) break; // (a mistake in the drawing itself)
    }
    return null;
  }
  GBIDEEN.neben = zeichne;
  return {
    ruf,
    warm,
    ahne,
    eilig,
    bauten,
    preise,
    vorschlaege,
    get faeden() {
      return faeden();
    },
    get stand() {
      return Object.assign({ faden: !!W, offen: OFFEN.size, helfer: HELFER.size }, S);
    },
  };
})();
window.GBENTWURF = GBENTWURF;
