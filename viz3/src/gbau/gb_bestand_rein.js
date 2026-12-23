// ===================== garten-bestand2: the garden of today put right – the format, pure (GBBESTREIN) =====================
// Falko, 10.12.2026: the model's stock is not always the real garden – he wants to put it right with a few clicks and have it kept,
// „überall als neues Heute“. Since V20v a tree of today can be moved, since V20w a building or small thing moved in a draft can be
// taken over as today. This part adds what was open: a tree, a small thing or a building that does not stand in reality („Steht nicht
// (mehr)“), a tree's height and crown, and a tree the model lacks („Hier steht ein Baum“). All of it is part of the plan of the site
// (world/siteplan.js: this browser's 'pav-site', the published plan.json) under site.heute – read and written here, applied by
// gbau/gb_bestand.js:
//   site.heute.baum = [
//     [x0, y0, dx, dy],               the tree the site has at (x0, y0) stands dx east and dy north of there (V20v, unchanged)
//     [x0, y0, dx, dy, h, r],         … and is h m high with a crown of r m radius (0: as the site has it)
//     [x0, y0, dx, dy, h, r, 1],      … and does not stand in reality
//     ['neu', id, x, y, art, h, r],   a tree the model lacks: its number (it is the site's tree n0 + id, so a draft can fell it),
//                                     place, kind (ARTEN), height and crown radius
//     ['nr', n],                      the next number to give (only when numbers were given up: none is used twice)
//   ]
//   site.heute.ding = {
//     tisch: { dx, dy, da },          a small thing put right (V20w, unchanged) …
//     bank: { dx, dy, da, weg: true } … or one that does not stand in reality (where it was put right is kept for „Steht doch“)
//     'bau:garage': { weg: true },    a building of today that does not stand in reality
//   }
// An older version of the page reads the first four numbers of a tree's entry and a small thing's dx, dy, da and leaves the rest –
// it shows such a plan without what it does not know. Every value is checked on reading; what is no entry is left out.
//   GBBESTREIN.ARTEN                        the kinds a tree can be added as: { name, gruppe, h, r: its usual size, alt, pflanze, kit, satz } (v27-arten)
//   GBBESTREIN.GROESSEN, .groesse(art, i)   small, medium, grown, old → [h, r] of that kind
//   GBBESTREIN.baumLies(L, orig)            a stored list → { M: Map(i → [dx, dy]), G: Map(i → [h, r]), F: Set(i), N: Map(i → { id, x,
//                                           y, art, h, r }), nr } – orig: [[x, y] …] where the site has each tree (its index i)
//   GBBESTREIN.baumListe(Z, orig)           … and back: the list to store
//   GBBESTREIN.hoehe(h)                     a height in its limits     GBBESTREIN.hoeheSchritt(h, ±1)
//   GBBESTREIN.kroneBand(h, q)              [least, widest] crown radius of a tree h high whose shape is q = radius / height
//   GBBESTREIN.krone(r, h, q)               a crown radius in that band     GBBESTREIN.kroneSchritt(r, ±1, h, q)
//   GBBESTREIN.dingLies(obj, o)             a stored object → { lage: { key: { dx, dy, da } }, fehlt: [key …], bau: [key …] } –
//                                           o: { dinge: the small things' keys, fest: those only taken away, bauten: the buildings }
//   GBBESTREIN.dingListe(Z)                 … and back: the object to store
export const GBBESTREIN = (() => {
  // v27-arten (Falko, 23.12.2026: „Bäume aller Couleur möchte ich setzen können, um erstmal den heutigen Stand hinzubekommen“): what already stands – some
  // forty-five kinds of trees and shrubs of a Thuringian village, each as large as it usually is there on open ground:
  //   { name, gruppe: 'laub' | 'nadel' | 'obst' | 'strauch', h, r: as a grown one mostly stands (m), alt: [h, r] an old one, pflanze?: the plant of
  //     the planner's database it is (blossom, harvest, bees, the advisers), kit: the garden's tree kind it borrows until its own is built, satz: how one
  //     knows it }          (how a kind looks: gbau/gb_baumart_rein.js)
  // The first seven names are older than this list and stay (stored plans).
  const ARTEN = {
    // broadleaf trees
    tree: {
      name: 'Laubbaum',
      gruppe: 'laub',
      h: 10,
      r: 3.4,
      alt: [18, 6],
      kit: 'ash',
      satz: 'wenn du die Art nicht weißt',
    },
    eiche: {
      name: 'Stieleiche',
      gruppe: 'laub',
      h: 15,
      r: 6,
      alt: [22, 9.5],
      kit: 'oakA',
      pflanze: 'stieleiche',
      satz: 'knorrige Äste, gelapptes Laub',
    },
    buche: {
      name: 'Rotbuche',
      gruppe: 'laub',
      h: 17,
      r: 5.8,
      alt: [26, 9],
      kit: 'oakB',
      pflanze: 'rotbuche',
      satz: 'glatter grauer Stamm, dichte Krone',
    },
    linde: {
      name: 'Winterlinde',
      gruppe: 'laub',
      h: 16,
      r: 5.2,
      alt: [24, 8],
      kit: 'alder',
      pflanze: 'winterlinde',
      satz: 'dichte, hohe Kuppel, duftet im Juli',
    },
    bergahorn: {
      name: 'Bergahorn',
      gruppe: 'laub',
      h: 16,
      r: 5.4,
      alt: [24, 8.5],
      kit: 'oakB',
      pflanze: 'bergahorn',
      satz: 'breite Kuppel, große gelappte Blätter',
    },
    spitzahorn: {
      name: 'Spitzahorn',
      gruppe: 'laub',
      h: 13,
      r: 4.8,
      alt: [20, 7],
      kit: 'oakB',
      satz: 'im Oktober leuchtend gelb',
    },
    feldahorn: {
      name: 'Feldahorn',
      gruppe: 'laub',
      h: 8,
      r: 3.2,
      alt: [13, 5],
      kit: 'oakB',
      pflanze: 'feldahorn',
      satz: 'klein und rund, oft in Hecken',
    },
    esche: {
      name: 'Esche',
      gruppe: 'laub',
      h: 18,
      r: 5,
      alt: [26, 7.5],
      kit: 'ash',
      satz: 'hoch und licht, gefiederte Blätter',
    },
    hainbuche: {
      name: 'Hainbuche',
      gruppe: 'laub',
      h: 10,
      r: 3.6,
      alt: [17, 6],
      kit: 'oakB',
      pflanze: 'hainbuche',
      satz: 'dicht, Stamm mit Wülsten',
    },
    birch: {
      name: 'Birke',
      gruppe: 'laub',
      h: 12,
      r: 2.6,
      alt: [20, 4.2],
      kit: 'birke',
      satz: 'weißer Stamm, hängende Zweige',
    },
    alder: {
      name: 'Erle',
      gruppe: 'laub',
      h: 14,
      r: 4,
      alt: [22, 5.5],
      kit: 'alder',
      pflanze: 'schwarzerle',
      satz: 'gerade und dunkel, am Wasser',
    },
    willow: {
      name: 'Weide',
      gruppe: 'laub',
      h: 5,
      r: 2.6,
      alt: [9, 4.5],
      kit: 'weide',
      pflanze: 'korbweide',
      satz: 'mehrere Stämme, schmale Blätter',
    },
    silberweide: {
      name: 'Silberweide',
      gruppe: 'laub',
      h: 14,
      r: 5.2,
      alt: [22, 8],
      kit: 'weide',
      satz: 'groß, silbrig grün, am Wasser',
    },
    kopfweide: {
      name: 'Kopfweide',
      gruppe: 'laub',
      h: 5,
      r: 2.2,
      alt: [6.5, 3],
      kit: 'weide',
      satz: 'dicker Kopf, daraus gerade Ruten',
    },
    trauerweide: {
      name: 'Trauerweide',
      gruppe: 'laub',
      h: 10,
      r: 5,
      alt: [16, 8],
      kit: 'weide',
      satz: 'Zweige hängen bis fast auf den Boden',
    },
    salweide: {
      name: 'Salweide',
      gruppe: 'laub',
      h: 6,
      r: 2.8,
      alt: [10, 4.5],
      kit: 'weide',
      pflanze: 'salweide',
      satz: 'Kätzchen im März, rundes Laub',
    },
    espe: {
      name: 'Zitterpappel',
      gruppe: 'laub',
      h: 14,
      r: 3.2,
      alt: [22, 5],
      kit: 'aspen',
      satz: 'schlank, das Laub zittert',
    },
    pappel: {
      name: 'Schwarzpappel',
      gruppe: 'laub',
      h: 20,
      r: 5.5,
      alt: [28, 9],
      kit: 'aspen',
      satz: 'sehr hoch, breite lockere Krone',
    },
    saeulenpappel: {
      name: 'Säulenpappel',
      gruppe: 'laub',
      h: 20,
      r: 1.8,
      alt: [30, 2.6],
      kit: 'aspen',
      satz: 'schmal wie eine Säule',
    },
    kastanie: {
      name: 'Rosskastanie',
      gruppe: 'laub',
      h: 14,
      r: 5.4,
      alt: [22, 8],
      kit: 'oakB',
      satz: 'weiße Kerzen im Mai, große Blätter',
    },
    robinie: {
      name: 'Robinie',
      gruppe: 'laub',
      h: 14,
      r: 3.8,
      alt: [22, 6],
      kit: 'ash',
      satz: 'lichte Krone, weiße Trauben im Juni',
    },
    eberesche: {
      name: 'Eberesche',
      gruppe: 'laub',
      h: 8,
      r: 2.4,
      alt: [13, 3.6],
      kit: 'ash',
      pflanze: 'eberesche',
      satz: 'rote Beeren ab August',
    },
    vogelkirsche: {
      name: 'Vogelkirsche',
      gruppe: 'laub',
      h: 13,
      r: 4,
      alt: [20, 6],
      kit: 'kirsche',
      pflanze: 'vogelkirsche',
      satz: 'weiß im April, im Herbst rot',
    },
    walnuss: {
      name: 'Walnuss',
      gruppe: 'laub',
      h: 11,
      r: 5,
      alt: [18, 8],
      kit: 'ash',
      pflanze: 'walnuss-nr26',
      satz: 'breite Krone, darunter wächst wenig',
    },
    // conifers
    spruce: {
      name: 'Fichte',
      gruppe: 'nadel',
      h: 14,
      r: 2.6,
      alt: [28, 4],
      kit: 'pine',
      satz: 'spitz, Äste bis unten',
    },
    blaufichte: {
      name: 'Blaufichte',
      gruppe: 'nadel',
      h: 10,
      r: 2.3,
      alt: [20, 3.6],
      kit: 'pine',
      satz: 'bläulich, steht in vielen Gärten',
    },
    tanne: { name: 'Tanne', gruppe: 'nadel', h: 13, r: 3, alt: [28, 4.6], kit: 'pine', satz: 'dunkel, Äste in Etagen' },
    kiefer: {
      name: 'Waldkiefer',
      gruppe: 'nadel',
      h: 14,
      r: 3.4,
      alt: [22, 5],
      kit: 'pine',
      pflanze: 'waldkiefer',
      satz: 'rötlicher Stamm, Krone erst oben',
    },
    laerche: {
      name: 'Lärche',
      gruppe: 'nadel',
      h: 15,
      r: 3,
      alt: [28, 4.6],
      kit: 'pine',
      pflanze: 'laerche',
      satz: 'licht, im November golden, im Winter kahl',
    },
    thuja: {
      name: 'Lebensbaum',
      gruppe: 'nadel',
      h: 5,
      r: 0.9,
      alt: [11, 1.8],
      kit: 'pine',
      satz: 'dichte Säule, oft als Hecke',
    },
    eibe: {
      name: 'Eibe',
      gruppe: 'nadel',
      h: 4.5,
      r: 1.9,
      alt: [9, 4],
      kit: 'pine',
      pflanze: 'eibe',
      satz: 'dunkel und dicht bis zum Boden',
    },
    // fruit trees, as old standards
    apple: {
      name: 'Apfelbaum',
      gruppe: 'obst',
      h: 5,
      r: 2.6,
      alt: [7.5, 4.2],
      kit: 'apple',
      pflanze: 'apfel-rebella',
      satz: 'breite, knorrige Krone',
    },
    birne: {
      name: 'Birnbaum',
      gruppe: 'obst',
      h: 8,
      r: 2.6,
      alt: [14, 4],
      kit: 'kirsche',
      pflanze: 'birne-vereinsdechant',
      satz: 'hoch und schmal',
    },
    cherry: {
      name: 'Kirschbaum',
      gruppe: 'obst',
      h: 8,
      r: 3.2,
      alt: [13, 5],
      kit: 'kirsche',
      pflanze: 'suesskirsche-regina',
      satz: 'Rinde mit Ringen, Kirschen im Juli',
    },
    pflaume: {
      name: 'Pflaumenbaum',
      gruppe: 'obst',
      h: 5,
      r: 2.2,
      alt: [7.5, 3.2],
      kit: 'apple',
      pflanze: 'zwetsche-wangenheim',
      satz: 'auch Zwetsche; sperrige Krone',
    },
    // shrubs
    busch: {
      name: 'Strauch',
      gruppe: 'strauch',
      h: 2.5,
      r: 1.5,
      alt: [4, 2.4],
      kit: 'bushA',
      satz: 'wenn du die Art nicht weißt',
    },
    hasel: {
      name: 'Hasel',
      gruppe: 'strauch',
      h: 4,
      r: 2.2,
      alt: [6, 3.4],
      kit: 'bushA',
      pflanze: 'hasel',
      satz: 'viele Ruten aus dem Boden',
    },
    holunder: {
      name: 'Holunder',
      gruppe: 'strauch',
      h: 4,
      r: 2.1,
      alt: [6.5, 3.2],
      kit: 'bushB',
      pflanze: 'holunder',
      satz: 'weiße Teller im Juni, schwarze Beeren',
    },
    weissdorn: {
      name: 'Weißdorn',
      gruppe: 'strauch',
      h: 4,
      r: 1.9,
      alt: [7, 3.2],
      kit: 'bushC',
      pflanze: 'weissdorn',
      satz: 'weiß im Mai, rote Früchte',
    },
    schlehe: {
      name: 'Schlehe',
      gruppe: 'strauch',
      h: 2.8,
      r: 1.6,
      alt: [4.5, 2.4],
      kit: 'bushC',
      pflanze: 'schlehe',
      satz: 'blüht weiß vor dem Laub',
    },
    flieder: { name: 'Flieder', gruppe: 'strauch', h: 3.5, r: 1.6, alt: [5.5, 2.6], kit: 'bushA', satz: 'lila im Mai' },
    forsythie: {
      name: 'Forsythie',
      gruppe: 'strauch',
      h: 2.4,
      r: 1.4,
      alt: [3.5, 2.1],
      kit: 'bushD',
      satz: 'im April ganz gelb',
    },
    hundsrose: {
      name: 'Hundsrose',
      gruppe: 'strauch',
      h: 2.2,
      r: 1.4,
      alt: [3.2, 2.2],
      kit: 'bushD',
      pflanze: 'hundsrose',
      satz: 'rosa im Juni, Hagebutten',
    },
    hartriegel: {
      name: 'Hartriegel',
      gruppe: 'strauch',
      h: 2.8,
      r: 1.6,
      alt: [4.5, 2.6],
      kit: 'bushB',
      satz: 'im Winter rote Zweige',
    },
    liguster: {
      name: 'Liguster',
      gruppe: 'strauch',
      h: 2.2,
      r: 1.1,
      alt: [4, 2],
      kit: 'bushC',
      pflanze: 'liguster',
      satz: 'dicht, oft als Hecke',
    },
    brombeere: {
      name: 'Brombeere',
      gruppe: 'strauch',
      h: 1.8,
      r: 1.5,
      alt: [2.4, 2.6],
      kit: 'bushD',
      pflanze: 'brombeere-dornenlos',
      satz: 'lange Bögen, dichtes Gestrüpp',
    },
  };
  // how large one is set: small, medium, grown, old
  const GROESSEN = ['klein', 'mittel', 'groß', 'alt'];
  // → [h, r] of kind art in size i (0 … 3); a young tree is slimmer than a grown one, a shrub keeps its shape
  function groesse(art, i) {
    const A = ARTEN[art];
    if (!A) return null;
    const k = Math.max(0, Math.min(3, Math.round(Number.isFinite(i) ? i : 2)));
    if (k === 2) return [A.h, A.r];
    if (k === 3) return A.alt.slice();
    const f = k === 0 ? 0.42 : 0.7,
      s = A.gruppe === 'strauch' || A.r / A.h < 0.24 ? 1 : k === 0 ? 0.84 : 0.93,
      // (no shrub below a metre and a half: the medium one of a low kind then stands halfway to the grown one)
      h = Math.max(1.5, Math.round(A.h * f * 2) / 2, k === 1 ? Math.round((1.5 + A.h) * 5) / 10 : 0);
    return [h, Math.max(0.4, Math.round((A.r * h * s * 20) / A.h) / 20)];
  }
  const H_MIN = 1.5,
    H_MAX = 35,
    // a crown between three quarters and a third more of the tree's shape (as garden/trees.js keeps a kit tree in shape)
    SCHMAL = 0.75,
    BREIT = 1.3,
    WEIT = 80, // a tree is put right by this many metres at most
    RAND = 400, // nothing of the garden lies further out
    NAH = 0.3, // a stored entry names the tree the site has within this distance
    MAX_NEU = 400, // so many added trees may stand (v27-arten: 200) …
    MAX_NR = 5000; // … and so many numbers are given: none twice, also after taking some out again
  const fin = v => (Number.isFinite(+v) ? +v : 0);
  const r2 = v => Math.round(v * 100) / 100;
  const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
  const winkel = a => {
    const w = ((((fin(a) + 180) % 360) + 360) % 360) - 180;
    return Math.abs(w) < 1e-6 ? 0 : r2(w);
  };
  const hoehe = h => r2(klemm(fin(h) || H_MIN, H_MIN, H_MAX));
  const kroneBand = (h, q) => {
    const m = hoehe(h) * (q > 0 && Number.isFinite(q) ? q : 0.3);
    return [r2(m * SCHMAL), r2(m * BREIT)];
  };
  const krone = (r, h, q) => {
    const [a, b] = kroneBand(h, q);
    return r2(klemm(fin(r) || a, a, b));
  };
  // half a metre at a time below six metres, a metre above
  function hoeheSchritt(h, d) {
    const v = hoehe(h),
      s = d > 0 ? (v < 6 ? 0.5 : 1) : v <= 6 ? 0.5 : 1;
    return hoehe(Math.round((v + (d > 0 ? s : -s)) * 2) / 2);
  }
  // the crown's width half a metre at a time (its radius a quarter), as far as the band of its height goes
  function kroneSchritt(r, d, h, q) {
    const v = krone(r, h, q);
    return krone(Math.round((v + (d > 0 ? 0.25 : -0.25)) * 4) / 4, h, q);
  }
  // ---------------- the trees ----------------
  function baumLies(L, orig) {
    const Z = { M: new Map(), G: new Map(), F: new Set(), N: new Map(), nr: 0 },
      O = Array.isArray(orig) ? orig : [],
      n0 = O.length,
      da = new Set();
    if (!Array.isArray(L)) return Z;
    for (const e of L) {
      if (!Array.isArray(e)) continue;
      if (e[0] === 'nr') {
        if (Number.isInteger(e[1]) && e[1] >= 0 && e[1] <= MAX_NR) Z.nr = Math.max(Z.nr, e[1]);
        continue;
      }
      if (e[0] === 'neu') {
        const [, id, x, y, art, h, r] = e;
        if (!Number.isInteger(id) || id < 0 || id >= MAX_NR || Z.N.has(n0 + id) || Z.N.size >= MAX_NEU) continue;
        if (typeof art !== 'string' || !Object.prototype.hasOwnProperty.call(ARTEN, art)) continue;
        if (![x, y, h, r].every(Number.isFinite) || Math.abs(x) > RAND || Math.abs(y) > RAND || !(h > 0) || !(r > 0))
          continue;
        Z.N.set(n0 + id, { id, x: r2(x), y: r2(y), art, h: hoehe(h), r: r2(klemm(r, 0.3, 20)) });
        Z.nr = Math.max(Z.nr, id + 1);
        continue;
      }
      if (e.length < 4 || !e.slice(0, 4).every(Number.isFinite)) continue;
      const [x0, y0] = e,
        dx = r2(e[2]),
        dy = r2(e[3]);
      if (Math.hypot(dx, dy) > WEIT) continue;
      // a size is two numbers, „steht nicht“ a 0 or 1 behind them – an entry with anything else there is no entry
      const hat = e.length >= 6;
      if (hat && !(Number.isFinite(e[4]) && Number.isFinite(e[5]) && e[4] >= 0 && e[5] >= 0)) continue;
      if (e.length >= 7 && e[6] !== 0 && e[6] !== 1) continue;
      const h = hat && e[4] > 0 ? hoehe(e[4]) : 0,
        r = hat && e[5] > 0 ? r2(klemm(e[5], 0.3, 20)) : 0,
        fehlt = e.length >= 7 && e[6] === 1;
      if (!dx && !dy && !h && !r && !fehlt) continue;
      // the tree the site has there: the nearest within 30 cm that no entry has named yet
      let best = -1,
        bd = NAH;
      O.forEach((o, i) => {
        if (!o || da.has(i)) return;
        const d = Math.hypot(o[0] - x0, o[1] - y0);
        if (d <= bd) {
          bd = d;
          best = i;
        }
      });
      if (best < 0) continue;
      da.add(best);
      if (dx || dy) Z.M.set(best, [dx, dy]);
      if (h || r) Z.G.set(best, [h, r]);
      if (fehlt) Z.F.add(best);
    }
    return Z;
  }
  function baumListe(Z, orig) {
    const O = Array.isArray(orig) ? orig : [],
      n0 = O.length,
      L = [],
      alle = [...new Set([...Z.M.keys(), ...Z.G.keys(), ...Z.F])].filter(i => O[i]).sort((a, b) => a - b);
    for (const i of alle) {
      const d = Z.M.get(i) || [0, 0],
        g = Z.G.get(i) || null,
        f = Z.F.has(i);
      if (!d[0] && !d[1] && !g && !f) continue;
      const e = [O[i][0], O[i][1], d[0], d[1]];
      if (g || f) e.push(g ? g[0] : 0, g ? g[1] : 0);
      if (f) e.push(1);
      L.push(e);
    }
    let hoch = 0;
    for (const t of [...Z.N.values()].sort((a, b) => a.id - b.id)) {
      L.push(['neu', t.id, t.x, t.y, t.art, t.h, t.r]);
      hoch = Math.max(hoch, t.id + 1);
    }
    if ((Z.nr | 0) > hoch) L.push(['nr', Z.nr | 0]);
    return L;
  }
  // ---------------- the small things and the buildings ----------------
  function dingLies(obj, o = {}) {
    const Z = { lage: {}, fehlt: [], bau: [] },
      fest = o.fest instanceof Set ? o.fest : new Set(o.fest || []);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return Z;
    for (const k of o.dinge || []) {
      const c = obj[k];
      if (!c || typeof c !== 'object' || Array.isArray(c)) continue;
      const dx = r2(fin(c.dx)),
        dy = r2(fin(c.dy)),
        da = winkel(c.da);
      if (Math.abs(dx) > RAND || Math.abs(dy) > RAND) continue;
      // (the fence and the stepping stones are never moved)
      // (v25-werkstatt: a machine or a bench of the workshop also has its real size, c.o – o.groesse(k, c.o) knows what there is)
      const q = c.o && o.groesse ? o.groesse(k, c.o) : null;
      if (!fest.has(k) && (dx || dy || da || q)) Z.lage[k] = q ? { dx, dy, da, o: q } : { dx, dy, da };
      if (c.weg === true) Z.fehlt.push(k);
    }
    for (const k of o.bauten || []) {
      const c = obj['bau:' + k];
      if (c && typeof c === 'object' && !Array.isArray(c) && c.weg === true) Z.bau.push(k);
    }
    return Z;
  }
  function dingListe(Z) {
    const out = {},
      F = new Set(Z.fehlt || []);
    for (const k of [...new Set([...Object.keys(Z.lage || {}), ...F])].sort()) {
      const g = (Z.lage || {})[k] || { dx: 0, dy: 0, da: 0 };
      out[k] = { dx: g.dx, dy: g.dy, da: g.da };
      if (g.o) out[k].o = g.o;
      if (F.has(k)) out[k].weg = true;
    }
    for (const k of [...(Z.bau || [])].sort()) out['bau:' + k] = { weg: true };
    return out;
  }
  return {
    ARTEN,
    GROESSEN,
    groesse,
    H_MIN,
    H_MAX,
    MAX_NEU,
    MAX_NR,
    RAND,
    baumLies,
    baumListe,
    hoehe,
    hoeheSchritt,
    kroneBand,
    krone,
    kroneSchritt,
    dingLies,
    dingListe,
    r2,
    winkel,
  };
})();
if (typeof window !== 'undefined') window.GBBESTREIN = GBBESTREIN;
