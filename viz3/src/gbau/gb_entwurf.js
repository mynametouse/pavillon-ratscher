// ===================== v26-fluss: a garden is drawn beside the page (GBENTWURF) =====================
// A click on a ready-made garden, on a style, on „Noch eine“: the generator (gb_ideen.js) weighs places for one to three seconds. It did that between the
// pictures, in pieces that held them up – for a second and a half on a slow machine. Now a worker does it (lazy/entwurf.js: the same code, the same garden),
// and the picture goes on. GBIDEEN.erzeugeLangsam asks here first; where there is no worker (a page that forbids it), or one that is no help, it draws on the page
// as before.
//   GBENTWURF.warm()         the shelf with the gardens is open: the worker starts and gets the plants and the plot of now
//   GBENTWURF.ahne(opt)      the pointer rests on a card: its garden is drawn ahead (given up as soon as another one is asked for)
//   GBENTWURF.bauten(items, tag)   the things of a garden built there too → hole(i, k): the build of thing i (k 0 for the garden, 1 for the plan) or null: build
//                            it here (a promise); null: no worker. A long path, a house with all that is in it takes up to half a second, unpacking a few ms.
//                            hole.halt(): the garden is not wanted any more
//   GBENTWURF.preise(L, nimm)   v26-zusammen: what the things of L ({ typ, o, solide }) cost, worked out there: nimm(i, [eur, length, width, area]) one after the
//                            other; what stays out is worked out on the page. false: no worker
//   GBENTWURF.stand          { faden, n, ms, vorab, bauten, preise, fehler } for the tests
import { BASE } from '../core/head.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBIDEEN } from './gb_ideen.js';
import { GBGRUEN } from './gb_gruen.js';
import { GBWIESENBILD } from './gb_wiesenbild.js';
export const GBENTWURF = (() => {
  const S = { n: 0, ms: 0, vorab: 0, bauten: 0, preise: 0, fehler: '' };
  let W = null, // the worker; false: none here
    nr = 0,
    daten = null, // what it has: the plants …
    gemalt = false,
    site = null, // … and the plot
    fragt = 0, // gardens somebody waits for
    ruhe = 0;
  const OFFEN = new Map(); // nr → answer
  const VOR = new Map(); // what is drawn ahead: key → { site, p }
  function aus(warum) {
    S.fehler = String(warum || 'worker');
    if (W) W.terminate();
    W = false;
    VOR.clear();
    const L = [...OFFEN.values()];
    OFFEN.clear();
    for (const f of L) f({ fehler: S.fehler });
  }
  function werk() {
    if (W !== null) return W;
    try {
      const w = new Worker(new URL('lazy/entwurf.js', new URL(BASE, document.baseURI)).href, { type: 'module' });
      W = w;
      // (no sign of life for half a minute – it takes one second to start: the page draws itself, nobody waits for ever)
      const uhr = setTimeout(() => W === w && aus('no answer'), 30000);
      W.onmessage = e => {
        clearTimeout(uhr);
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
    // … and the leaves and flowers are painted while nobody waits for them
    if (!gemalt) {
      gemalt = true;
      frag({ bilder: true }).then(r => {
        if (r.blatt) GBGRUEN.atlas(r.blatt);
        if (r.wiese) GBWIESENBILD.bild(r.wiese);
      });
    }
    const gib = o => frag(o).then(r => r.fehler && aus(r.fehler));
    if (daten !== roh) gib({ daten: (daten = roh) });
    if (site !== q) {
      VOR.clear();
      gib({ site: (site = q) });
    }
    return !!W;
  }
  // (two minutes after the last garden it goes: what it keeps is for the next click)
  function bald() {
    clearTimeout(ruhe);
    ruhe = setTimeout(() => {
      if (OFFEN.size) return bald();
      if (W) W.terminate();
      W = daten = site = null;
      VOR.clear();
    }, 120000);
  }
  const auftrag = o => {
    const { _q, site: s, zeig, ...opt } = o,
      q = s || (_q && _q.site);
    return {
      q,
      zeig,
      opt: q === (_q && _q.site) ? opt : Object.assign(opt, { site: s }),
      key: JSON.stringify([opt, zeig]),
    };
  };
  const antwort = r => {
    if (!r || r.fehler || r.weg) return null;
    S.n++;
    S.ms = Math.round(r.ms);
    if (r.idee && r.blicke) r.idee.blicke = r.blicke;
    return r;
  };
  // → the garden (null: there is none on this plot); undefined: not here, draw it on the page
  async function zeichne(o) {
    const { q, zeig, opt, key } = auftrag(o),
      Q = (o._q && o._q.site) || q;
    // (a clock or a plant list of its own comes from the tests)
    if (o.uhr || o.db || !q || window.PHASE | 0 || !bereit(Q)) return undefined;
    bald();
    const v = VOR.get(key);
    VOR.delete(key);
    fragt++;
    // (it takes one or two seconds. Where the processor draws the pictures as well they leave it nothing – half a minute, seen on a Windows machine without a
    // graphics card: there the page is quicker by itself, as before)
    const uhr = setTimeout(() => aus('too slow'), 10000);
    try {
      let r = v && antwort(await v);
      if (!r && W) {
        const a = await frag({ opt, zeig });
        if (a.fehler) console.warn('GBENTWURF', (S.fehler = a.fehler));
        r = antwort(a);
      }
      return r ? r.idee : undefined;
    } finally {
      clearTimeout(uhr);
      fragt--;
    }
  }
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
    if (VOR.has(a.key)) return;
    S.vorab++;
    if (VOR.size > 3) VOR.delete(VOR.keys().next().value);
    const p = frag({ opt: a.opt, zeig: a.zeig, vorab: true });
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
  // the design engine's gardens for the plot q (grund/entwurf_ein.js): je({ karten, rest, reihe? }) as they come → true: all of them, false: a newer question came,
  // null: no worker, the page draws them itself
  async function vorschlaege(q, was, je) {
    if (!bereit(q)) return null;
    const m = await new Promise(r => frag({ vorschlaege: was }, m => (m.mehr ? je(m) : r(m))));
    bald();
    return m.fehler ? null : !m.weg;
  }
  GBIDEEN.neben = zeichne;
  return {
    warm,
    ahne,
    bauten,
    preise,
    vorschlaege,
    get stand() {
      return Object.assign({ faden: !!W, offen: OFFEN.size }, S);
    },
  };
})();
window.GBENTWURF = GBENTWURF;
