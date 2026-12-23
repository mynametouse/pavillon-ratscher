// ===================== feat/garten-bilder: a picture for every entry of the library (GBBILD) =====================
// The library of the garden workplace shows every thing with a picture rendered from the model itself: tools/garten/bilder.py sets each
// catalogue entry alone on open grass, frames it and saves viz3/extra/garten-bilder/dist/gbau/bilder/<art>-<id>.jpg (400 × 300) plus
// index.json { "<art>-<id>": 1 } – what is there.
//   art: 'bau' (a type of GBKAT.TYPEN), 'vorlage' (GBKAT.VORLAGEN, its id without 'v:'), 'pflanze' (a plant of the planner's database),
//        'gilde' (a guild), 'bestand' (a building of today by its key: pavillon, garage, werkstatt, holzhaus, bungalow, greenhouse …),
//        'moebel' (a thing of the furnishing, by its GGDINGE id: tagesbett, saunaofen, giesskanne … – or one of GBINNEN.EIGEN: kopfstuetze),
//        'heute' (a small thing of today by its key in garden/heute_reg.js HEUTE: tisch, bank, terrasse … – garten-bestand V20t),
//        'heutebaum' (a tree or shrub that stands already, by its kind: gbau/gb_bestand_rein.js ARTEN – v27-arten)
// Nothing at page load: the index is fetched once when the garden mode starts (event gbau:modus – or the frame calls GBBILD.lade()).
// Until it is there, and for an entry without a picture, url() gives '' – the library then shows the entry without one.
//   GBBILD.lade() → Promise<number of pictures>     GBBILD.url(art, id) → 'gbau/bilder/bau-sauna.jpg' | ''
//   GBBILD.alle() → [{ art, id, name }] everything that should have a picture     GBBILD.fehlt(liste?) → keys without one (tests)
// Event: gbbild:bereit { n } when the index has arrived; the frame is asked through its queue (window.GGQ) to render again: GG.neu().
import { KERN } from '../core/kern.js';
import { GBKAT } from './gb_katalog.js';
import { GBMEHR } from './gb_mehr.js';
import { GBBESTREIN } from './gb_bestand_rein.js'; // v27-arten
export const GBBILD = (() => {
  const DIR = 'gbau/bilder/';
  const ARTEN = ['bau', 'vorlage', 'pflanze', 'gilde', 'bestand', 'moebel', 'heute', 'heutebaum'];
  const KEY_RE = /^(bau|vorlage|pflanze|gilde|bestand|moebel|heute|heutebaum)-[a-z0-9]+(-[a-z0-9]+)*$/;
  const S = { st: 'none', idx: {}, n: 0, p: null };
  const base = () => window.ASSET_BASE || '';
  const key = (art, id) => art + '-' + id;
  // only what the index may hold: known kinds, plain ids, a positive number
  function lies(j) {
    const idx = {};
    if (j && typeof j === 'object' && !Array.isArray(j))
      for (const [k, v] of Object.entries(j)) if (KEY_RE.test(k) && Number.isInteger(v) && v > 0) idx[k] = v;
    return idx;
  }
  function lade() {
    if (S.p) return S.p;
    S.st = 'loading';
    S.p = Promise.resolve()
      .then(() => fetch(base() + DIR + 'index.json', { cache: 'no-cache' }))
      .then(r => (r && r.ok ? r.json() : null))
      .catch(() => null)
      .then(j => {
        S.idx = lies(j);
        S.n = Object.keys(S.idx).length;
        S.st = S.n ? 'ok' : 'fail';
        // nothing came (offline, an old copy of the page): the next start of the mode asks again
        if (!S.n) S.p = null;
        try {
          KERN.emit('gbbild:bereit', { n: S.n });
          // the frame (gg/gg_rahmen.js) draws its cards again – through its queue, whether it has started yet or not
          if (S.n)
            (window.GGQ = window.GGQ || []).push(GG => {
              if (GG && GG.neu) GG.neu();
            });
          // the quick bar of the walker (gg/gg_schnell.js, garten-griff) draws again only when its own key changes: it is asked to
          if (S.n && window.GGSCHNELL && window.GGSCHNELL.S) window.GGSCHNELL.S.key = '';
        } catch (e) {}
        return S.n;
      });
    return S.p;
  }
  function url(art, id) {
    // a ready-made group as the catalogue arms it ('bau', 'v:saunaplatz') is the picture of the template
    if (art === 'bau' && typeof id === 'string' && id.startsWith('v:')) {
      art = 'vorlage';
      id = id.slice(2);
    }
    const k = key(art, id);
    return S.idx[k] ? base() + DIR + k + '.jpg' : '';
  }
  // everything that should have a picture: the catalogue's types and ready-made groups, and – once the planner has loaded its data –
  // every plant and guild; the buildings of today as the planner's site knows them; the things of the furnishing (gg/gg_dinge.js)
  function alle() {
    const L = [];
    // natur-aussen: strings of lights have cards of their own and no picture for the type
    for (const k of (GBKAT.typ('lichterkette-frei') || {}).karten || [])
      L.push({ art: 'bau', id: 'lichterkette-frei-' + k.id, name: k.name });
    for (const T of GBKAT.TYPEN) {
      if (T.ohneBild) continue; // natur-versorgung
      L.push({ art: 'bau', id: T.id, name: T.name });
      // natur-wege: a type with cards of its own (gb_mehr_formen.js karten) has a picture for each
      for (const k of T.karten || []) L.push({ art: 'bau', id: T.id + '-' + k.id, name: k.name });
    }
    // (natur-bach: … and the ready-made corners of a file's own things)
    for (const V of GBKAT.VORLAGEN.concat(GBMEHR.gruppen)) L.push({ art: 'vorlage', id: V.id, name: V.name });
    const GP = window.GPLAN,
      db = GP && GP.data && GP.data.db;
    if (db && Array.isArray(db.list)) {
      for (const p of db.list)
        L.push({ art: 'pflanze', id: p.id, name: p.name + (p.sorte ? ' ‚' + p.sorte + '‘' : '') });
      for (const g of db.guilds || []) L.push({ art: 'gilde', id: g.id, name: g.name });
    }
    try {
      const seen = new Set();
      for (const b of GP && GP.site ? GP.site().buildings : [])
        if (!seen.has(b.key)) {
          seen.add(b.key);
          L.push({ art: 'bestand', id: b.key, name: b.name });
        }
    } catch (e) {}
    // garten-bestand (V20t): the small things of today (garden/heute_reg.js)
    // (v25-werkstatt: the machines in today's workshop have no card of their own – they are chosen in it)
    for (const H of (window.HEUTE && window.HEUTE.values()) || [])
      if (!H.werk && !H.nachbar) L.push({ art: 'heute', id: H.key, name: H.name }); // (v27-nachbarn: their buildings have no picture of their own)
    // v27-arten: the trees and shrubs one sets because they stand there already
    for (const [id, A] of Object.entries(GBBESTREIN.ARTEN)) L.push({ art: 'heutebaum', id, name: A.name });
    const DG = window.GGDINGE;
    if (DG && Array.isArray(DG.liste)) for (const d of DG.liste) L.push({ art: 'moebel', id: d.id, name: d.name });
    // the furnishing's own things (gbau/gb_innen.js: the head rest) stand on the same shelf
    const GI = window.GBINNEN;
    if (GI && Array.isArray(GI.EIGEN)) for (const d of GI.EIGEN) L.push({ art: 'moebel', id: d.id, name: d.name });
    return L;
  }
  // which of them have none (liste: [{ art, id }] or [[art, id]]; default: alle())
  function fehlt(liste) {
    const out = [];
    for (const e of liste || alle()) {
      const art = Array.isArray(e) ? e[0] : e.art,
        id = Array.isArray(e) ? e[1] : e.id;
      if (!S.idx[key(art, id)]) out.push(key(art, id));
    }
    return out;
  }
  // the garden mode starts: fetch the index (registering only – nothing is fetched before)
  KERN.on('gbau:modus', e => {
    if (e && e.on) lade();
  });
  return {
    lade,
    url,
    alle,
    fehlt,
    key,
    lies,
    ARTEN,
    DIR,
    get bereit() {
      return S.st === 'ok';
    },
    get stand() {
      return { st: S.st, n: S.n };
    },
  };
})();
window.GBBILD = GBBILD;
