// ===================== planer: a corner of the garden after a picture (IDECKE, pure) =====================
// What was found in an idea (IDWORTE: a pergola, a sofa, gravel, lavender …) becomes one of the ready-made corners of gbau/gb_szenen.js, laid out with their kit: real things of
// the catalogue, plants of the list, in the timber and the cloth of the picture. It then finds its place, turns and gives way like every other corner.
//   IDECKE.rezept({ id, b, farbe, ts, th, pflanzen, eigen })   → the recipe for GBSZENEN.dazu(…): { id, name, kurz, gut, gruppe, sucht, …, baue(K) }
//        b         { concept id: how sure, 0 … 1 } – only those that shall be in it
//        farbe     the timber colour of what is built (gb_katalog.js FARBEN)      ts, th   the colours of cloth and wood of loose things ('8899aa'), or ''
//        pflanzen  [{ id, b (width, m), h (height, m), klettert }], the most important first (id_pflanzen.js)       eigen: ids of things made from this picture
//   IDECKE.haupt(b)       → { art, id }: which layout it becomes and the concept that leads it
//   IDECKE.name(b)        „Loungeecke mit Pergola und Lavendel“
// The corner's frame is that of the kit: x to the right, y ahead, where one looks from its best seat; w a turn clockwise, or the point looked at.
import { IDWORTE } from './id_worte.js';
import { T as S } from '../grund_text.js';
export const IDECKE = (() => {
  const { sin, cos, PI, max, min } = Math,
    r2 = v => Math.round(v * 100) / 100,
    P2 = P => P.map(p => [r2(p[0]), r2(p[1]), ...(p[2] ? [1] : [])]),
    WAS = c => (IDWORTE.von(c) || {}).was || {};
  // what leads a corner: the larger and rarer, the sooner (a pergola over a sofa is a lounge, a pergola alone is a place under a pergola)
  const FUEHRT = {
    haus: {
      altglas: 1.4,
      gewaechshaus: 1.1,
      orangerie: 1.05,
      gartenhaus: 1,
      sauna: 1.2,
      teehaus: 1.1,
      wagen: 1.2,
      jurte: 1.2,
      baumhaus: 1.2,
    },
    wasser: { pool: 1.15, badezuber: 1.2, teich: 1, bachlauf: 0.95, brunnen: 0.9, miniteich: 0.85 },
    feuer: { feuerstelle: 1.1, feuerschale: 0.95, kamin: 1 },
    kind: { spielturm: 1.1, sandkasten: 1.1, spielhaus: 1.05, trampolin: 1.1, tipi: 1 },
    essen: { esstisch: 1, picknicktisch: 1, bistro: 0.95, aussenkueche: 1.05, pizzaofen: 0.95, grill: 0.85 },
    lounge: { lounge: 1, paletten: 1, kissen: 0.75 },
    ruhe: {
      haengematte: 1.1,
      haengesessel: 1.05,
      liege: 1,
      strandkorb: 1.1,
      schaukel: 1,
      baumbank: 1.05,
      holzsessel: 0.95,
      stammbank: 0.85,
      bank: 0.85,
    },
    nutz: {
      hochbeet: 1,
      gemuesebeet: 1,
      kraeuter: 0.85,
      tomate: 0.8,
      erdbeere: 0.75,
      beeren: 0.8,
      kuerbis: 0.7,
      huehner: 1,
      bienen: 0.9,
    },
    tor: { rosenbogen: 1.05, gartentor: 0.95 },
    dach: { pergola: 0.85, pavillon: 0.95, segel: 0.8, kino: 1.1 },
    mauer: { steinmauer: 0.72, rankgitter: 0.6, sichtschutz: 0.6 },
    beet: { staudenbeet: 0.7, graeser: 0.72, schattenbeet: 0.72, steingarten: 0.72, blumenwiese: 0.72, kuebel: 0.6, weg: 0.55, trittsteine: 0.55, stufen: 0.55, skulptur: 0.65, vogelbad: 0.6, insektenhotel: 0.65, vogelhaus: 0.6 }, // prettier-ignore
  };
  function haupt(b) {
    let art = 'beet',
      id = '',
      v = 0;
    const beste = ohne => {
      for (const [a, L] of Object.entries(FUEHRT))
        if (!ohne.includes(a)) for (const [c, f] of Object.entries(L)) if ((b[c] || 0) * f > v) [art, id, v] = [a, c, b[c] * f]; // prettier-ignore
    };
    beste([]);
    // (a roof alone leads only where nothing is known that happens under it)
    if (art === 'dach' && id !== 'kino') {
      const vor = [art, id];
      v = 0;
      beste(['dach', 'beet', 'mauer']);
      if (!v) [art, id] = vor;
    }
    if (!id) id = Object.keys(b).find(c => (IDWORTE.von(c) || {}).g === 'pflanze') || '';
    return { art, id };
  }
  // the names of what is in it, as they follow „mit“
  const MIT = { trittsteine: 'Trittsteinen', kraeuter: 'Kräutern', findling: 'Findlingen', obst: 'Obstbäumen', beeren: 'Beerensträuchern', farn: 'Farnen', krokus: 'Krokussen', kuerbis: 'Kürbissen', weg: 'geschwungenem Weg', hecke: 'Hecke', stammbank: 'Baumstämmen', holzsessel: 'Holzsesseln', klinker: 'Klinkerpflaster', bruecke: 'kleiner Brücke', rankgitter: 'grüner Wand', kissen: 'Kissen', sichtschutz: 'Sichtschutz', upcycling: 'bepflanzter Schubkarre', bauklotz: '' }; // prettier-ignore
  const NENNT = new Set(['bau', 'sitzen', 'licht', 'wasser', 'beet', 'kind', 'pflanze', 'grenze', 'boden']);
  const VORRANG = { pflanze: 1.08, bau: 1.12, licht: 1, wasser: 1.15, sitzen: 0.95, beet: 0.9, grenze: 0.85, kind: 0.9, boden: 0.7 }; // prettier-ignore
  function name(b, h = haupt(b)) {
    const c = IDWORTE.von(h.id),
      L = Object.entries(b)
        .filter(([id]) => id !== h.id && IDWORTE.von(id) && NENNT.has(IDWORTE.von(id).g))
        .map(([id, v]) => [id, v * VORRANG[IDWORTE.von(id).g]])
        .sort((p, q) => q[1] - p[1])
        .slice(0, 2)
        .map(([id]) => S(MIT[id] || IDWORTE.von(id).name));
    const n = c ? S(c.name) : S('Gartenecke');
    if (!L.length) return n;
    return L.length > 1 ? S('{a} mit {b} und {c}', { a: n, b: L[0], c: L[1] }) : S('{a} mit {b}', { a: n, b: L[0] });
  }

  // ---------------------------------------------------------------- the looks ----------------------------------------------------------------
  // floor, its edge, the kind of bed, what stands about, and whether lines are straight
  const STIL = {
    modern: { belag: 'platten', rand: 'stahl', beet: 'graeser', eckig: true, toepfe: ['al-graeserkuebel', 'pflanzkasten-hoch', 'lorbeer'], licht: ['bodenstrahler', 'leuchtkugeln', 'laterne'], farbe: 'grau' }, // prettier-ignore
    laendlich: {
      belag: 'splitt',
      rand: 'klinker',
      beet: 'bauern',
      toepfe: ['fasshortensie', 'terrakotta-gruppe'],
      licht: ['laternen-gruppe'],
      farbe: 'natur',
    },
    mediterran: {
      belag: 'kies',
      rand: 'weich',
      beet: 'kraeuter',
      toepfe: ['olive', 'zitrone', 'terrakotta-gruppe'],
      licht: ['laternen-gruppe'],
      farbe: 'ocker',
    },
    japanisch: {
      belag: 'kies',
      rand: 'weich',
      beet: 'schatten',
      toepfe: ['wasserschale'],
      licht: ['laterne'],
      farbe: 'schwarz',
    },
    naturnah: {
      belag: 'splitt',
      rand: 'weich',
      beet: 'falter',
      toepfe: ['insektenhaus', 'vogeltraenke'],
      licht: ['laterne-haken'],
      farbe: 'grau',
    },
    rustikal: {
      belag: 'platten',
      rand: 'weich',
      beet: 'stauden',
      toepfe: ['fasshortensie', 'holzfass'],
      licht: ['laternen-gruppe'],
      farbe: 'grau',
    },
    romantisch: { belag: 'kies', rand: 'stein', beet: 'rosen', toepfe: ['fasshortensie', 'blumenampel'], licht: ['laternen-gruppe', 'glaeser-licht'], farbe: 'weiss' }, // prettier-ignore
    boho: {
      belag: 'holz',
      rand: 'weich',
      beet: 'graeser',
      toepfe: ['terrakotta-gruppe', 'olive'],
      licht: ['laternen-gruppe', 'glaeser-licht'],
      farbe: 'honig',
    },
    tropisch: {
      belag: 'holz',
      rand: 'weich',
      beet: 'schatten',
      toepfe: ['feige', 'zitrone'],
      licht: ['fackeln', 'laterne'],
      farbe: 'honig',
    },
    formal: {
      belag: 'kies',
      rand: 'stein',
      beet: 'weiss',
      eckig: true,
      toepfe: ['lorbeer', 'zitrone'],
      licht: ['laterne'],
      farbe: 'weiss',
    },
    skandinavisch: { belag: 'holz', rand: 'weich', beet: 'graeser', eckig: true, toepfe: ['lorbeer', 'terrakotta-gruppe'], licht: ['laternen-gruppe'], farbe: 'natur' }, // prettier-ignore
    '': {
      belag: 'kies',
      rand: 'weich',
      beet: 'stauden',
      toepfe: ['terrakotta-gruppe', 'lorbeer'],
      licht: ['laternen-gruppe'],
      farbe: 'natur',
    },
  };
  const stilVon = b => Object.keys(STIL).filter(s => s && b[s]).sort((p, q) => b[q] - b[p])[0] || ''; // prettier-ignore
  const BELAG = { holzdeck: ['holz'], naturstein: ['platten'], kies: ['kies'], klinker: ['splitt', 'klinker'], beton: ['platten', 'stahl'], mulch: ['mulch', 'weich'] }; // prettier-ignore
  const PFLANZUNG = [['gemuesebeet', 'gemuese'], ['steingarten', 'steingarten'], ['schattenbeet', 'schatten'], ['graeser', 'graeser'], ['chinaschilf', 'graeser'], ['kletterrose', 'rosen'], ['rose', 'rosen'], ['funkie', 'schatten'], ['farn', 'schatten'], ['sonnenhut', 'praerie'], ['margerite', 'bauern'], ['rittersporn', 'bauern'], ['pfingstrose', 'bauern'], ['dahlie', 'bauern'], ['lavendel', 'kraeuter'], ['kraeuter', 'kraeuter'], ['salbei', 'falter'], ['staudenbeet', 'stauden']]; // prettier-ignore

  // ---------------------------------------------------------------- the stage: what every layout uses ----------------------------------------------------------------
  function buehne(K, I) {
    const offen = new Map(Object.entries(I.b).sort((p, q) => q[1] - p[1])),
      sieht = (...L) => L.flat().find(c => offen.has(c)) || '',
      hat = (...L) => {
        const c = sieht(L);
        if (c) offen.delete(c);
        return c;
      };
    const st = stilVon(I.b),
      stil = STIL[st],
      eckig = !!stil.eckig || !!I.b.beton || !!I.b.corten,
      farbe = I.farbe || stil.farbe,
      // the colours of a thing: those of its own place in the picture, else of the whole of it, else what words said
      T = I.toene || {},
      ort = id => Object.keys(T).find(c => c && ((SITZ[c] || []).includes(id) || (WAS(c).ding || []).includes(id) || WAS(c).bau === id)) || '', // prettier-ignore
      ton = (id, L = ['ts', 'ta', 'th']) => {
        const c = ort(id);
        return Object.fromEntries(L.map(k => [k, (T[c] || {})[k] || (T[''] || {})[k] || I[k]]).filter(e => e[1]));
      };
    const c0 = ['holzdeck', 'naturstein', 'kies', 'klinker', 'mulch', 'beton'].filter(c => I.b[c]).sort((p, q) => I.b[q] - I.b[p])[0]; // prettier-ignore
    for (const c of Object.keys(BELAG)) offen.delete(c);
    const [belag, rand0] = c0 ? BELAG[c0] : [stil.belag, stil.rand],
      rand = I.b.corten ? 'stahl' : rand0 || stil.rand;
    const pflanzung = (PFLANZUNG.find(([c]) => I.b[c]) || [0, ''])[1] || stil.beet;
    // a thing in the colours of the picture
    const stell = (ids, x, y, w, q) => {
      const t = K.stell(ids, x, y, w, q);
      if (t) Object.assign(t.o, ton(ids[0]));
      return t;
    };
    const bau = (ids, x, y, w, o, q) => K.bau(ids, x, y, w, { farbe, ...ton(ids[0], ['th']), ...o }, q);
    const ecke = (x, y, wx, dy) => P2([[x - wx / 2, y - dy / 2, 1], [x + wx / 2, y - dy / 2, 1], [x + wx / 2, y + dy / 2, 1], [x - wx / 2, y + dy / 2, 1]]); // prettier-ignore
    const boden = (x, y, wx, dy, { belag: bel = belag, ...q } = {}) =>
      eckig && bel !== 'mulch' && K.gibt(['platz-frei'])
        ? K.form('platz-frei', ecke(x, y, wx, dy), { belag: bel, rand }, 0, true, { boden: true, ...q })
        : K.platz(x, y, wx, dy, bel, rand, K.r(-6, 6), q);
    const beet = (x, y, wx, dy, art = pflanzung, dreh = 0) =>
      K.beet(eckig ? ecke(x, y, wx, dy) : K.rund(x, y, wx, dy, dreh, 0.16), art, I.b.corten ? 'stahl' : eckig ? (rand === 'weich' ? 'stahl' : rand) : 'weich'); // prettier-ignore
    return { K, I, st, stil, eckig, farbe, belag, rand, offen, sieht, hat, stell, bau, boden, beet, pflanzung };
  }
  const KISSEN = [['sz-kissen'], ['sz-kissen-leinen', 'sz-kissen'], ['sz-kissen-rost', 'sz-kissen']];
  const kissen = (K, x) => [KISSEN[K.k % 3], x, 0.02, K.r(-7, 7), 'sitz'];

  // ---- a roof over the middle: timber, sail or parasol ----
  function dach(B, w, d, y = 0) {
    const { K } = B,
      c = B.hat('pergola', 'pavillon', 'segel', 'schirm');
    // (what one sits on comes from the picture, not with the roof)
    if (c === 'pergola') B.bau(['pergola'], 0, y, 0, { w: r2(w), d: r2(d), innen: 'leer' }, { kern: true, dach: true });
    else if (c === 'pavillon')
      B.bau(['sitzpavillon'], 0, y, 0, { w: r2(w), d: r2(d), innen: 'leer', regen: false }, { kern: true, dach: true });
    else if (c === 'segel') B.stell(['al-sonnensegel', 'sonnenschirm'], 0, y, 0, { los: true });
    else if (c === 'schirm') B.stell(['sonnenschirm'], w * 0.32, y - d * 0.3, K.r(-20, 20), { los: true });
    return c;
  }
  // ---- the seat things of an idea, each with what stands in for it ----
  const SITZ = { lounge: ['al-lounge', 'strohsofa'], paletten: ['al-lounge', 'strohsofa'], holzsessel: ['lehnsessel'], strandkorb: ['al-strandkorb', 'lehnsessel'], haengesessel: ['haengesessel'], schaukel: ['al-hollywood', 'schaukelstuhl'], bank: ['sz-gartenbank', 'bank'], stammbank: ['stammbank'], liege: ['sonnenliege', 'liegestuhl'], haengematte: ['haengematte'] }; // prettier-ignore

  const BAUE = {
    // a sofa with its back to the green, a low table, a second seat across the corner
    lounge(B) {
      const { K } = B,
        w = K.gr(3.9, 4.7, 5.9),
        d = K.gr(3.2, 3.7, 4.6),
        c = B.hat('lounge', 'paletten') || 'lounge';
      B.boden(0, 0, w, d);
      dach(B, K.gr(3.2, 3.8, 4.8), K.gr(2.6, 3, 3.7), -0.1);
      const t = B.stell(SITZ[c], K.gr(0, -0.35, -0.5), -d * 0.2, 0, { kern: true, auf: K.gibt(['al-lounge']) ? [] : [kissen(K, -0.55), kissen(K, 0.5)] }); // prettier-ignore
      const vorn = -d * 0.2 + (t ? t.hy : 0.6);
      if (!K.gibt(['al-lounge'])) B.stell(['beistelltisch', 'sz-klotz'], 0, vorn + 0.62, K.r(-8, 8), { auf: [[['becher'], -0.1, 0.05, 20], [['strauss-wiese', 'vase'], 0.12, -0.06, 0]] }); // prettier-ignore
      const s = B.hat('haengesessel', 'holzsessel', 'strandkorb', 'schaukel');
      if (s || K.g > 0) B.stell(s ? SITZ[s] : ['lehnsessel'], w * 0.34, 0.35, [-0.2, vorn + 0.4], s ? { kern: true } : { auf: [kissen(K, 0)] }); // prettier-ignore
      return { rx: w / 2, ry: d / 2 };
    },
    // a table for everybody, what one cooks on within talking distance
    essen(B) {
      const { K } = B,
        c = B.hat('esstisch', 'picknicktisch', 'bistro'),
        klein = c === 'bistro',
        w = klein ? K.gr(3, 3.4, 4) : K.gr(4.6, 5.3, 6.6),
        d = klein ? K.gr(2.7, 3, 3.5) : K.gr(3.5, 4, 4.8);
      B.boden(0, 0, w, d);
      dach(B, klein ? K.gr(2.6, 3, 3.6) : K.gr(3.6, 4.2, 5.4), klein ? 2.6 : K.gr(2.9, 3.2, 3.8));
      if (klein) {
        B.stell(['tisch-rund'], 0, 0, 0, { kern: true, auf: [[['strauss-rosen', 'vase'], 0, 0.14, 0], [['becher'], -0.2, -0.05, 40], [['becher'], 0.22, -0.08, 200]] }); // prettier-ignore
        for (const s of [-1, 1]) B.stell(['bauernstuhl', 'gartenstuhl'], s * 0.78, -0.26, [0, 0.1], { kern: true, auf: [kissen(K, 0)] }); // prettier-ignore
      } else
        B.stell(c === 'picknicktisch' ? ['picknicktisch'] : ['tafel', 'picknicktisch'], K.gr(0, -0.25, -0.4), 0, K.r(-3, 3), {
          kern: true,
          auf: [[['strauss-wiese', 'krug'], 0.1, 0.02, 0], [['glaeser-licht'], -0.6, 0.02, 0], [['schale'], 0.62, 0.03, 20]],
        }); // prettier-ignore
      const x = w / 2 + 0.35;
      const k = B.hat('aussenkueche');
      if (k) B.bau(['hirnkueche'], x + 0.1, -0.1, 270, { w: K.gr(1.9, 2.4, 2.8), farbe: undefined }, { kern: true });
      const o = B.hat('pizzaofen');
      if (o) B.stell(['pizzaofen'], k ? -x - 0.2 : x + 0.1, k ? -0.7 : 0.8, [0, 0], { kern: true });
      const g = B.hat('grill', 'kamin');
      if (g) B.stell(g === 'kamin' ? ['steingrill', 'grill'] : ['al-gasgrill', 'grill'], k || o ? -x : x - 0.1, K.r(-0.5, -0.1), [0, 0.1], { kern: true }); // prettier-ignore
      return { rx: w / 2, ry: d / 2 };
    },
    // round a fire, open towards the view
    feuer(B) {
      const { K } = B,
        // (straight lines and steel go with a bowl of steel, not with logs on the ground)
        glatt = ['modern', 'formal', 'skandinavisch'].includes(B.st) || !!B.I.b.corten || !!B.I.b.beton,
        c0 = B.hat('feuerstelle', 'feuerschale', 'kamin'),
        c = c0 === 'feuerstelle' && glatt ? 'feuerschale' : c0,
        R0 = K.gr(1.75, 1.9, 2.2),
        w = K.gr(4.6, 5.2, 6.4);
      B.boden(0, -0.1, w, w * 0.94);
      B.stell(c === 'feuerschale' ? ['feuerschale', 'feuerkorb'] : c === 'kamin' ? ['steingrill', 'feuerkorb'] : ['lagerfeuer', 'feuerschale'], 0, c === 'kamin' ? 1.2 : 0, c === 'kamin' ? 180 : K.r(0, 90), { kern: true }); // prettier-ignore
      const s =
          B.hat('holzsessel', 'lounge', 'bank', 'stammbank', 'haengesessel') || (glatt ? 'holzsessel' : 'stammbank'),
        sitz = (a, r, q) => {
          const p = K.ring(a + K.r(-3, 3), r);
          return B.stell(SITZ[s], p[0], p[1], [0, 0], q);
        };
      const viele = s === 'holzsessel' || s === 'haengesessel',
        W = viele ? K.gr([150, 210], [138, 180, 222], [96, 138, 180, 222, 264]) : K.gr([180], [205, 118], [180, 104, 256]); // prettier-ignore
      W.forEach((a, i) => sitz(a, R0 + (s === 'lounge' ? 0.35 : 0.1), { kern: i < 2, auf: [kissen(K, viele ? 0 : 0.4)] })); // prettier-ignore
      B.hat('stammbank');
      if (K.g > 0) B.stell(['holzkiste'], ...K.ring(158, R0 + 0.75), K.r(-30, 40));
      return { rx: w / 2, ry: w * 0.47 };
    },
    // one good place to lie or to sit
    ruhe(B) {
      const { K } = B,
        c = B.hat('haengematte', 'haengesessel', 'liege', 'strandkorb', 'schaukel', 'baumbank', 'holzsessel', 'stammbank', 'bank') || 'bank', // prettier-ignore
        w = K.gr(3, 3.6, 4.4),
        d = K.gr(2.6, 3, 3.5);
      const tisch = (x, y) => B.stell(['beistelltisch', 'sz-klotz'], x, y, K.r(-10, 10), { auf: [[['sz-buch', 'schale'], -0.08, 0.06, K.r(-20, 20)], [['becher'], 0.12, -0.1, 30]] }); // prettier-ignore
      if (c === 'baumbank') {
        K.pflanze('apfel-rebella', 0, 0, { baum: true });
        K.maehen(0, 0.6, w + 1.2, d + 1.4);
        B.stell(['baumbank'], 0, 0, 0, { kern: true, um: true });
        return { rx: w / 2, ry: d / 2 };
      }
      B.boden(0, 0, c === 'haengematte' ? w + 1 : w, d);
      dach(B, K.gr(2.8, 3.3, 4), 2.6, -0.1);
      if (c === 'haengematte') {
        B.stell(['haengematte'], 0, -0.15, K.r(-7, 7), { kern: true });
        tisch(K.r(-0.2, 0.3), 0.85);
      } else if (c === 'liege') {
        for (const s of K.gr([0], [-1, 1], [-1, 1])) B.stell(SITZ.liege, s * 0.78, 0.05, s * 5, { kern: true });
        tisch(K.gr(0.85, 0, 0), K.gr(0.1, -0.25, -0.25));
      } else if (c === 'holzsessel' || c === 'haengesessel') {
        for (const s of K.gr([-0.4], [-1, 1], [-1, 1])) B.stell(SITZ[c], s * 0.82, -0.35, s * -14, { kern: true, auf: c === 'holzsessel' ? [kissen(K, 0)] : [] }); // prettier-ignore
        tisch(K.gr(0.6, 0, 0), -0.05);
      } else if (c === 'schaukel' && !K.gibt(['al-hollywood']))
        B.bau(['schaukel'], 0, -0.1, 0, { w: K.gr(2, 2.4, 2.8) }, { kern: true }); // prettier-ignore
      else {
        B.stell(SITZ[c], 0, -0.45, K.r(-3, 3), { kern: true, auf: c === 'strandkorb' ? [] : [kissen(K, 0.4), kissen(K, -0.42)] }); // prettier-ignore
        tisch(K.gr(1.15, 1.3, 1.4), -0.4);
      }
      return { rx: w / 2, ry: d / 2 };
    },
    // water ahead, a place to look at it
    wasser(B) {
      const { K } = B,
        c = B.hat('pool', 'badezuber', 'teich', 'bachlauf', 'brunnen', 'miniteich');
      const steine = () => K.g > 0 && (B.hat('findling') || c === 'bachlauf') && K.bau(['steinhaufen'], K.gr(1.4, 1.9, 2.6), 2.2, K.r(0, 360), { w: 1.4, d: 1.2, h: 0.5 }); // prettier-ignore
      const sitz = (x, y, ziel) => {
        const s = B.hat('liege', 'holzsessel', 'lounge', 'haengesessel', 'strandkorb', 'bank') || (c === 'pool' ? 'liege' : 'bank'); // prettier-ignore
        B.stell(SITZ[s], x, y, ziel, { kern: true, auf: ['bank', 'holzsessel'].includes(s) ? [kissen(K, s === 'bank' ? 0.35 : 0)] : [] }); // prettier-ignore
        if (K.g > 0 && ['liege', 'holzsessel'].includes(s)) B.stell(SITZ[s], x + 0.95, y + 0.05, ziel);
        return s;
      };
      if (c === 'badezuber') {
        const w = K.gr(4.2, 4.8, 5.6);
        B.boden(0, 0, w, K.gr(3.6, 4, 4.6));
        dach(B, 3.6, 3.4, 0.2);
        B.bau(['badezuber'], 0, 0.2, 0, { w: K.gr(2.4, 2.4, 2.7), d: K.gr(2.4, 2.4, 2.7), farbe: undefined }, { kern: true }); // prettier-ignore
        B.stell(['sz-gartenbank', 'bank'], -w / 2 + 0.1, -0.9, 90);
        return { rx: w / 2, ry: 2 };
      }
      if (c === 'pool') {
        const w = K.gr(4.4, 5.4, 7),
          b = K.gr(2, 2.4, 3);
        B.boden(0, 0.2, w + 1.8, b + 3);
        if (K.gibt(['al-pool']) && !B.eckig && K.g < 2) B.stell(['al-pool'], 0, 1.5, 0, { kern: true });
        else K.bau(['teich-lang'], 0, 0.9, 0, { w, d: b }, { kern: true, los: true });
        sitz(-w * 0.2, -b / 2 - 0.35, 0);
        dach(B, 3, 2.4, -b / 2 - 0.4);
        const x = w / 2 + 0.55;
        return { rx: w / 2 + 0.9, ry: b / 2 + 1.5, W: [[-x, -b * 0.4], [x, -b * 0.55], [x * 0.75, -b / 2 - 0.75], [-x, b * 0.75], [x, b * 0.85]] }; // prettier-ignore
      }
      if (c === 'miniteich' || c === 'brunnen') {
        const w = K.gr(3, 3.6, 4.4);
        B.boden(0, 0, w, K.gr(2.7, 3.1, 3.6));
        if (c === 'brunnen') K.bau(['quellstein'], 0, 0.75, 0, { w: 1.2, d: 1.2 }, { kern: true, los: true });
        else B.stell(['zinkwannenteich', 'wasserschale'], 0.25, 0.75, K.r(-12, 12), { kern: true });
        sitz(-0.15, -0.85, [0, 0.8]);
        steine();
        return { rx: w / 2, ry: K.gr(1.35, 1.55, 1.8) };
      }
      const w = K.gr(3, 4.2, 6),
        d = K.gr(2.4, 3, 4),
        uy = 1.15 - d / 2;
      K.form('teich-frei', K.rund(0, 1.15, w, d, K.r(-14, 14), 0.12), { ufer: B.st === 'naturnah' || I_wild(B) ? 'wild' : B.belag === 'kies' ? 'kies' : 'natur' }, 0, true, { kern: true }); // prettier-ignore
      if (c === 'bachlauf') {
        K.bau(['wasserlauf'], w * 0.1, 1.15 + d / 2 + 0.7, 78, { w: K.gr(1.8, 2.4, 3.2), d: 0.8 }, { los: true });
        K.bau(['steinhaufen'], w * 0.18 + 0.5, 1.15 + d / 2 + K.gr(1.8, 2.2, 2.7), K.r(0, 90), { w: 1.5, d: 1.2, h: 0.7 }); // prettier-ignore
      }
      if (B.hat('bruecke')) K.bau(['holzsteg'], w * 0.18, 1.15, 90, { w: min(4, d + 0.8), d: 0.8, h: 0.9 }, { los: true, kern: true }); // prettier-ignore
      B.bau(['holzdeck'], 0, uy - 0.5, 0, { w: K.gr(2.2, 2.6, 3.2), d: 1.7, h: 0.2 }, { kern: true });
      const s = B.hat('liege', 'holzsessel', 'haengesessel', 'strandkorb', 'bank') || 'holzsessel';
      B.stell(SITZ[s], -K.gr(1.75, 2.05, 2.45), uy - 0.7, [0.2, 1.3], { kern: true, auf: s === 'holzsessel' ? [kissen(K, 0)] : [] }); // prettier-ignore
      steine();
      // (the shore is the bed: what grows here stands round the water, behind it the higher)
      const X = w / 2 + 0.75;
      return { rx: w / 2 + 0.3, ry: 0.6 - uy, ufer: [0, 1.15, w / 2 + 0.55, d / 2 + 0.55], W: [[1.75, uy - 0.75], [-X, 0.35], [X, 0.3], [2.1, uy - 1.5], [-0.9, uy - 1.65], [-2.6, uy - 1.4]] }; // prettier-ignore
    },
    // a small building at the back, a place before its door
    haus(B) {
      if (B.sieht('altglas') && B.I.haus) return BAUE.altglas(B);
      const { K } = B,
        c = B.hat('altglas', 'gewaechshaus', 'orangerie', 'sauna', 'teehaus', 'wagen', 'jurte', 'baumhaus', 'gartenhaus'),
        typ = (IDWORTE.von(c).was || {}).bau,
        M = { gewaechshaus: [2, 2.6, 2.6, 3.2, 3.2, 4.4], orangerie: [3.2, 2.4, 4.2, 3, 5.4, 3.6], 'fass-sauna': [2.1, 1.9, 2.2, 2.4, 2.4, 3.2], teehaus: [3, 2.5, 3.6, 2.9, 4.6, 3.5], schaeferwagen: [2.1, 3.6, 2.3, 4.8, 2.4, 6.2], jurte: [4, 4, 5, 5, 6, 6], baumhaus: [2.4, 2.2, 2.7, 2.5, 3.3, 3], laube: [2.4, 2, 3, 2.4, 4, 3] }[typ]; // prettier-ignore
      const w = M[K.g * 2],
        d = M[K.g * 2 + 1],
        mitte = -0.9 - d / 2,
        bunt = ['laube', 'baumhaus', 'schaeferwagen'].includes(typ) && (B.I.farbe || c !== 'wagen');
      K.bau([typ], 0, mitte, 0, { w, d, ...(bunt && { farbe: B.farbe }) }, { kern: true });
      const pw = max(3.4, w * 0.95),
        pd = K.gr(2.2, 2.6, 3.2);
      B.boden(0, pd / 2 - 0.75, pw, pd);
      const s = B.hat('lounge', 'bistro', 'bank', 'holzsessel', 'liege', 'haengesessel', 'esstisch') || 'bistro',
        x = pw * 0.24,
        y = pd * 0.32;
      if (s === 'bistro' || s === 'esstisch') B.stell(['gartengarnitur', 'tisch-rund'], x, y, K.r(-10, 10), { kern: true, auf: [[['strauss-wiese', 'krug'], 0, 0, 0]] }); // prettier-ignore
      else B.stell(SITZ[s], x, y - 0.1, K.r(-8, 8), { kern: true, auf: ['bank', 'holzsessel'].includes(s) ? [kissen(K, 0)] : [] }); // prettier-ignore
      if (c === 'gewaechshaus' || c === 'altglas') {
        B.stell(['regentonne'], pw / 2 - 0.1, -0.45, 0);
        B.stell(['kraeuterkisten', 'pflanztisch'], -pw / 2 + 0.35, 0.4, 60);
        B.hat('kraeuter');
      }
      if (c === 'sauna') {
        B.stell(['regentonne', 'holzbottich'], -w / 2 - 0.6, -0.7, 0);
        if (K.g > 0) K.bau([B.hat('dusche') ? 'dusche' : 'dusche'], w / 2 + 1, -0.9, 0, {});
      }
      if (c === 'wagen') B.stell(B.hat('feuerstelle') ? ['lagerfeuer'] : ['feuerkorb', 'feuerschale'], -pw * 0.22, pd * 0.62, 0); // prettier-ignore
      const y0 = pd / 2 - 0.75;
      return { rx: pw / 2, ry: pd / 2, haus: [w / 2, mitte - d / 2, mitte + d / 2], W: [[-pw * 0.42, y0 + pd * 0.3], [pw * 0.46, y0 - pd * 0.36], [-pw * 0.46, y0 - pd * 0.3], [pw * 0.5, y0 + pd * 0.42], [-pw * 0.62, y0 + pd * 0.02], [pw * 0.62, y0]] }; // prettier-ignore
    },
    // the greenhouse of old windows (id_altglas_bau.js) on its gravel: the house is what the picture is about, so nothing stands in front of it that is not in the picture
    altglas(B) {
      const { K } = B,
        hoehe = K.gr(2.1, 2.29, 2.6),
        w = 2.12 * (hoehe / 2.29),
        d = 1.85 * (hoehe / 2.29),
        pw = K.gr(3.6, 4.4, 5.4),
        pd = d + K.gr(1.3, 1.7, 2.2),
        mitte = -pd / 2 + d / 2 + 0.25,
        vorn = mitte + d / 2;
      B.hat('altglas');
      B.offen.delete('kies');
      B.boden(0, 0, pw, pd, {
        belag: ['holzdeck', 'naturstein', 'klinker', 'beton'].some(q => B.I.b[q]) ? B.belag : 'kies',
      });
      B.stell([B.I.haus({ hoehe })], 0, mitte, 0, { kern: true });
      const s = B.hat('bank', 'holzsessel', 'bistro', 'stammbank', 'liege', 'lounge');
      if (s) B.stell(s === 'bistro' ? ['beistelltisch', 'tisch-rund'] : SITZ[s], pw * 0.3, vorn + pd * 0.24, K.r(12, 24), { kern: true }); // prettier-ignore
      // what grows in pots stands beside the open front, as it does there; the rest a little further out
      return { rx: pw / 2, ry: pd / 2, genau: true, haus: [w / 2, mitte - d / 2, vorn], W: [[-w / 2 - 0.42, vorn - 0.1], [w / 2 + 0.44, vorn - 0.25], [-w / 2 - 0.62, mitte - 0.15], [w / 2 + 0.6, mitte - 0.35], [-pw * 0.4, pd / 2 - 0.35], [pw * 0.42, pd / 2 - 0.3]] }; // prettier-ignore
    },
    // beds one reaches from both sides, a dry way between them
    nutz(B) {
      const { K } = B,
        n = K.gr(2, 3, 4),
        lang = K.gr(1.8, 2, 2.4),
        w = K.gr(3.8, 5.2, 6.8),
        d = K.gr(3, 3.4, 4.2);
      const gemuese = B.hat('hochbeet') || !B.sieht('gemuesebeet', 'huehner', 'bienen');
      const [bel, ra] = B.eckig ? [B.belag, B.rand] : [B.belag === 'platten' ? 'kies' : B.belag, B.rand];
      if (B.eckig) B.boden(0, 0, w, d);
      else K.platz(0, 0, w, d, bel, ra, K.r(-4, 4));
      if (B.hat('huehner')) K.bau(['pf-huehner'], 0, -d / 2 - 1.1, 0, {}, { kern: true });
      if (B.hat('bienen')) for (const s of [-1, 1]) B.stell([s < 0 ? 'sz-bienenstock' : 'sz-bienenstock-ocker', 'sz-bienenstock'], s * 0.7, -d / 2 + 0.3, 0, { kern: true }); // prettier-ignore
      if (gemuese)
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * K.gr(1.75, 1.7, 1.65);
          B.bau(['hochbeet'], x, 0.05, 90, { w: lang, d: K.gr(0.8, 0.9, 1), h: 0.7 }, { kern: true });
        }
      if (B.hat('gemuesebeet') || !gemuese)
        for (const s of [-1, 1]) K.beet(P2([[s * 0.35, -0.9, 1], [s * (w / 2 - 0.2), -0.9, 1], [s * (w / 2 - 0.2), 1.1, 1], [s * 0.35, 1.1, 1]].slice()), 'gemuese', 'holz'); // prettier-ignore
      if (B.hat('kraeuter')) B.stell(['sz-kraeuterspirale', 'kraeuterkisten'], -w / 2 - 0.6, 0.6, 0, { kern: true });
      if (B.hat('tomate')) B.stell(['tomatendach', 'tomate'], w / 2 + 0.8, -0.2, 270, { kern: true });
      if (B.hat('erdbeere')) B.stell(['erdbeerturm'], w / 2 + 0.3, 1.2, 0);
      if (K.g > 0) B.stell(['sz-gartenbank', 'bank'], 0, -d / 2 + 0.05, 0, { auf: [kissen(K, 0.3)] });
      B.stell(['regentonne'], w / 2 - 0.1, -d / 2 + 0.1, 0);
      B.stell(['giesskanne'], w / 2 - 0.7, -d / 2 + 0.35, 40);
      return { rx: w / 2, ry: d / 2 };
    },
    kind(B) {
      const { K } = B,
        w = K.gr(5.2, 6.4, 8),
        d = K.gr(4.2, 5, 6);
      K.maehen(0, 0, w, d);
      const L = [];
      if (B.hat('spielturm')) {
        if (K.gibt(['al-spielturm'])) L.push([['al-spielturm'], 4.2]);
        else B.bau(['schaukel'], -w * 0.2, -d * 0.34, 0, { w: K.gr(2, 2.8, 2.8) }, { kern: true });
      }
      if (B.hat('trampolin') && K.gibt(['al-trampolin'])) L.push([['al-trampolin'], 3.4]);
      if (B.hat('spielhaus') && K.gibt(['al-spielhaus'])) L.push([['al-spielhaus'], 1.9]);
      if (B.hat('tipi')) L.push([['sz-tipi', 'bohnentipi'], 1.8]);
      let x = -(L.reduce((s, e) => s + e[1], 0) + (L.length - 1) * 0.5) / 2;
      for (const [ids, b] of L) {
        B.stell(ids, x + b / 2, -0.4, K.r(-8, 8), { kern: true });
        x += b + 0.5;
      }
      if (B.hat('sandkasten') || !L.length) B.bau(['sandkasten'], L.length ? 1.1 : 0, L.length ? 2.1 : 0.2, K.r(-10, 10), { w: K.gr(1.5, 1.8, 2.2), d: K.gr(1.5, 1.8, 2.2) }, { kern: true }); // prettier-ignore
      B.stell(['sz-sandspielzeug', 'zinkeimer'], L.length ? 2.4 : 1.3, L.length ? 2.2 : 0.9, K.r(-30, 30));
      B.stell(['sz-gartenbank', 'bank'], L.length ? -1.2 : 0, L.length ? 2.6 : -1.6, [0, 0.4], { auf: [kissen(K, 0.3)] }); // prettier-ignore
      B.hat('bank');
      return { rx: w / 2, ry: d / 2 };
    },
    // through an arch, along flowers
    tor(B) {
      const { K } = B,
        e = K.gr(2.6, 3.4, 4.6),
        m = K.breit('rosenbogen-alt', 1.9) / 2 + 0.14,
        l = K.gr(2, 3, 4.4),
        b = K.r(-0.4, 0.4);
      B.hat('weg');
      K.weg(P2([[0.3 + b, -e], [0.05, -1.1], [0, 0], [-0.05, 1.1], [-0.4 - b, e]]), 1.05, B.hat('trittsteine') ? 'tritt' : B.belag === 'holz' ? 'kies' : B.belag, B.rand); // prettier-ignore
      if (B.hat('rosenbogen') || !B.sieht('gartentor')) K.stell(['rosenbogen-alt'], 0, 0, 0, { kern: true }) || B.bau(['rosenbogen'], 0, 0, 0, {}, { kern: true }); // prettier-ignore
      if (B.hat('gartentor')) K.bau(['gartentor'], 0, 0, 0, { w: 1 }, { kern: true, los: true });
      const z = B.hat('holzzaun', 'flechtzaun', 'hecke', 'steinmauer');
      for (const s of [-1, 1]) grenze(B, z || 'holzzaun', P2([[s * m, 0], [s * (m + l * 0.5), -0.05], [s * (m + l), B.eckig ? 0 : -0.5]]), true); // prettier-ignore
      for (const s of [-1, 1]) B.beet(s * (m + 0.3 + l * 0.42), 1, l * 0.8, 1.2, undefined, s * 6);
      return { rx: m + l * 0.6, ry: 1.7, offen: true, felder: [-1, 1].map(s => [s * (m + 0.3 + l * 0.42), 1, l * 0.4, 0.6]), W: [[-m - 0.5, -0.7], [m + 0.55, -0.75], [m + 1.5, -1.3], [-m - 1.4, -1.3], [m + 0.45, 2.1], [-m - 0.5, 2.2]] }; // prettier-ignore
    },
    // a seat with its back to warm stones
    mauer(B) {
      const { K } = B;
      if (!B.hat('steinmauer')) {
        B.offen.set('bank', 0.5);
        return BAUE.ruhe(B);
      }
      const w = K.gr(3.1, 3.7, 4.5),
        l = K.gr(2, 2.6, 3.4),
        stein = B.st === 'mediterran' ? 'kalk' : B.st === 'modern' ? 'schiefer' : K.eins(['sand', 'kalk', 'sand']);
      B.boden(0, 0.4, w, K.gr(2.3, 2.6, 3.1));
      for (const s of [-1, 1]) K.linie('mauer-frei', P2([[s, -0.85], [s * (1 + l * 0.42), -0.62], [s * (1 + l * 0.8), -0.08], [s * (1 + l), 0.6 + l * 0.12]]), 0.5, { mauer: stein === 'kalk' ? 'kalk' : 'trocken', stein, wuchs: 'viel', h: K.gr(0.6, 0.7, 0.8) }, { kern: true }); // prettier-ignore
      const q = B.hat('holzsessel', 'liege', 'haengesessel', 'bank') || 'bank';
      B.stell(q === 'bank' ? ['steinbank', 'bank'] : SITZ[q], 0, -0.68, 0, { kern: true, auf: q === 'bank' ? [kissen(K, -0.4), kissen(K, 0.35)] : [] }); // prettier-ignore
      return { rx: 1 + l, ry: 1.25, offen: true, felder: [-1, 1].map(s => [s * (1.1 + l * 0.6), -1.5, l * 0.62, 0.55]).concat([]), W: [[-w * 0.36, 0.5], [w * 0.38, 0.45], [w * 0.3, 1.3], [-w * 0.36, 1.35], [1 + l * 0.9, 1.3], [-1 - l * 0.9, 1.35]] }; // prettier-ignore
    },
    dach(B) {
      const { K } = B;
      if (B.hat('kino')) {
        K.bau(['freiluftkino'], 0, 0, 180, { w: K.gr(3.6, 4.4, 5.4), d: K.gr(6, 7.2, 8), h: K.gr(3, 3.2, 3.5) }, { kern: true }); // prettier-ignore
        return { rx: 2.6, ry: 3.6 };
      }
      // (what one does under a roof that shows no seat: the style says it)
      if (['modern', 'skandinavisch', 'boho'].includes(B.st)) return BAUE.lounge(B);
      B.offen.set('bistro', 0.5);
      return BAUE.essen(B);
    },
    // flowers first: a way through them and one place to stop
    beet(B) {
      const { K } = B,
        s = K.oft(0.5) ? 1 : -1,
        l = K.gr(2.6, 3.4, 4.6),
        c = B.hat('trittsteine') ? 'tritt' : '';
      B.hat('weg');
      const W = P2([
        [s * 0.5, -l],
        [-s * 0.35, -l * 0.35],
        [s * 0.2, l * 0.4],
        [-s * 0.5, l],
      ]);
      if (B.eckig)
        W.splice(
          0,
          4,
          ...P2([
            [0, -l],
            [0, l],
          ])
        );
      K.weg(W, c ? 0.6 : 1.05, c || (B.belag === 'holz' ? 'kies' : B.belag), B.rand, { kern: true });
      const gross = [K.gr(2.6, 3.4, 4.4), K.gr(1.9, 2.3, 2.8)],
        x = 0.8 + gross[1] / 2;
      const art = B.hat('blumenwiese') ? 'wiese' : '';
      for (const t of [-1, 1]) {
        const y = t * s * 0.35 * l * 0.6;
        if (art)
          K.wiese(K.rund(t * x, y, gross[1] + 0.5, gross[0] + 0.8, 0, 0.16), B.hat('mohn') || B.I.b.mohn ? 'mohn' : 'bunt'); // prettier-ignore
        else B.beet(t * x, y, gross[1], gross[0], undefined, t * 6);
      }
      const z = B.hat('skulptur', 'vogelbad', 'insektenhotel', 'vogelhaus');
      if (z === 'vogelbad') B.stell(['vogeltraenke'], -s * (0.95 + gross[1]), 0.2, 0, { kern: true });
      if (z === 'insektenhotel') B.stell(['insektenhaus'], -s * (0.95 + gross[1]), 0.2, [0, 0], { kern: true });
      if (z === 'vogelhaus') K.bau(['futterhaus'], -s * (0.95 + gross[1]), 0.2, 0, {}, { kern: true });
      const q = B.hat('bank', 'holzsessel', 'haengesessel', 'stammbank', 'liege') || 'bank';
      B.stell(SITZ[q], s * (x + gross[1] / 2 + 0.55), -0.1, [0, 0.2], { auf: ['bank', 'holzsessel'].includes(q) ? [kissen(K, 0)] : [] }); // prettier-ignore
      const X = x + gross[1] / 2;
      return { rx: X, ry: l * 0.55, offen: true, felder: [-1, 1].map(t => [t * x, t * s * 0.21 * l, gross[1] / 2, gross[0] / 2]), W: [[-s * (X + 0.6), -0.7], [s * (X + 0.7), -1.35], [-s * 0.95, -l * 0.86], [s * 1.25, -l * 0.9], [s * (X + 0.6), 1.2], [-s * (X + 0.6), 1.5]] }; // prettier-ignore
    },
  };
  const I_wild = B => !!(B.I.b.blumenwiese || B.I.b.naturnah);
  function grenze(B, c, P, kurz = false) {
    const { K } = B,
      holz = B.farbe === 'grau' ? 'grau' : 'neu',
      ranke = B.hat('kletterrose') || B.I.b.kletterrose || (B.I.b.rose && kurz) ? 'rosen' : B.hat('clematis') ? 'waldrebe' : B.hat('efeu') ? 'efeu' : 'ohne'; // prettier-ignore
    if (c === 'steinmauer') return K.linie('mauer-frei', P, 0.5, { mauer: 'trocken', stein: B.st === 'mediterran' ? 'kalk' : 'sand', wuchs: 'etwas', h: kurz ? 0.7 : 0.9 }, { kern: true }); // prettier-ignore
    if (c === 'hecke' || c === 'bambus') return K.linie('hecke-frei', P, 0.7, { hecke: 'schnitt', h: kurz ? 1.1 : 1.8 }, { kern: true }); // prettier-ignore
    if (c === 'sichtschutz') return K.linie('zaun-frei', P, 0.3, { zaun: 'sichtschutz', h: 1.8, holz }, { kern: true }); // prettier-ignore
    if (c === 'flechtzaun') return K.linie('zaun-frei', P, 0.3, { zaun: 'weidenzaun', h: kurz ? 0.9 : 1.5, holz, ranke }, { kern: true }); // prettier-ignore
    return K.linie('zaun-frei', P, 0.3, { zaun: B.st === 'laendlich' || B.st === 'romantisch' ? 'lattenzaun' : 'zaun', h: 1.05, holz, ranke }, { kern: true }); // prettier-ignore
  }

  // ---------------------------------------------------------------- what is left finds its place ----------------------------------------------------------------
  // a belt of green round the back and the sides: t along it (0: right front … 1: left front), q across (0: at the place, 1: its outer edge)
  function guertel(B, F, tief) {
    const { K } = B,
      { rx, ry } = F,
      g = 0.14;
    if (B.eckig) {
      const v = -ry * 0.05,
        // along the three sides
        A = ry + v,
        L = 2 * A + 2 * rx;
      const G = (t, q) => {
        let l = t * L;
        if (l < A) return [rx + g + q * tief, v - l];
        l -= A;
        if (l < 2 * rx) return [rx - l, -ry - g - q * tief];
        return [-rx - g - q * tief, -ry + (l - 2 * rx)];
      };
      const x = rx + g,
        y = -ry - g;
      K.beet(P2([[x, v, 1], [x + tief, v, 1], [x + tief, y - tief, 1], [-x - tief, y - tief, 1], [-x - tief, v, 1], [-x, v, 1], [-x, y, 1], [x, y, 1]]), B.pflanzung, B.rand === 'weich' ? 'stahl' : B.rand); // prettier-ignore
      return G;
    }
    const a0 = K.r(74, 88),
      a1 = K.r(272, 288),
      z = t => 0.32 + 0.68 * Math.pow(max(0, sin(t * PI)), 0.4),
      G = (t, q) => {
        const a = ((a0 + (a1 - a0) * t) * PI) / 180;
        return [sin(a) * (rx + g + q * tief * z(t)), cos(a) * (ry + g + q * tief * z(t))];
      };
    const n = 9,
      P = [];
    for (let i = 0; i <= n; i++) P.push(G(i / n, K.r(0.86, 1.1)));
    for (let i = n; i >= 0; i--) P.push(G(i / n, 0));
    K.beet(P2(P), B.pflanzung, 'weich');
    return G;
  }
  function rest(B, F) {
    const { K, I } = B,
      { rx, ry } = F,
      tief = K.gr(0.9, 1.25, 1.7);
    // 1. the green: a belt behind the place, beds beside the house, the shore, or the beds the layout has laid out itself
    let G = null,
      felder = F.felder || [];
    if (F.haus) {
      const [hb, , hv] = F.haus;
      felder = [-1, 1].map(t => [t * (hb + 0.35 + tief / 2), hv - 0.95, tief / 2, K.gr(0.8, 1.15, 1.5)]);
      for (const [x, y, a, b] of felder) B.beet(x, y, a * 2, b * 2, undefined, 4);
    } else if (F.ufer) {
      const [x, y, a, b] = F.ufer;
      G = (t, q) => {
        const w = ((-62 + 124 * t) * PI) / 180;
        return [x + sin(w) * (a + q * 1.1), y + cos(w) * (b + q * 1.1)];
      };
      if (K.g > 0) K.wiese(P2([...[0, 0.17, 0.34, 0.5, 0.66, 0.83, 1].map(t => G(t, K.r(1.2, 1.5))), ...[1, 0.8, 0.6, 0.4, 0.2, 0].map(t => G(t, 0.22))]), 'bunt'); // prettier-ignore
    } else if (!F.offen) G = guertel(B, F, tief);
    // 2. behind it: wall, screen, hedge, fence
    const c = B.hat('sichtschutz', 'steinmauer', 'hecke', 'flechtzaun', 'holzzaun', 'bambus');
    if (c && !F.haus && !F.offen) {
      const y = -ry - tief - 0.55,
        b = rx + tief * 0.7;
      grenze(B, c, P2(B.eckig || c === 'sichtschutz' ? [[-b, y], [0, y], [b, y]] : [[-b - 0.35, y + 0.95], [-b * 0.55, y + 0.1], [b * 0.5, y], [b + 0.35, y + 0.85]])); // prettier-ignore
    }
    if (B.hat('rankgitter') && !F.offen) B.stell(['al-rankgitter', 'spalierbirne'], -rx * 0.4, -ry - 0.05, 0);
    if (B.hat('blumenwiese')) K.wiese(K.rund(-rx - tief - 1.7, ry * 0.6, 2.8, 3.6, 0, 0.18), 'bunt');
    // 3. its plants
    pflanze(B, F, G, felder, tief);
    // 4. string of lights from post to post, over what one sits at
    if (B.hat('lichterkette') || (B.offen.has('abend') && !F.offen && !F.haus)) {
      const y = F.ufer ? -ry - 1.1 : -ry - 0.05,
        x = F.haus ? rx + 0.2 : rx + 0.08;
      K.seil('birnen', P2(F.haus ? [[-x, 0.1], [0.1, ry * 2 - 0.4], [x, 0.1]] : [[-x, ry * 0.72], [K.r(-0.2, 0.2), y], [x, ry * 0.68]])); // prettier-ignore
    }
    if (B.hat('wimpel'))
      K.seil(
        'wimpel',
        P2([
          [-rx - 0.1, -ry * 0.8],
          [0, -ry],
          [rx + 0.1, -ry * 0.8],
        ])
      );
    // 5. things: own ones made from the picture first, then what it shows; at the edge of the place, nothing high in the view
    const W = (F.W || [[rx * 0.84, ry * 0.5], [-rx * 0.84, -ry * 0.74], [-rx * 0.86, ry * 0.46], [rx * 0.84, -ry * 0.72], [rx + 0.6, ry * 0.95], [-rx - 0.6, ry * 0.95], [rx * 0.5, ry + 0.45], [-rx * 0.55, ry + 0.5], [rx + 1.1, ry * 0.5], [-rx - 1.2, ry * 0.55]]).slice(); // prettier-ignore
    const naechst = (ids, hoch) => {
      if (!W.length) return null;
      let i = hoch ? W.findIndex(p => p[1] < 0.3) : 0;
      if (i < 0) i = 0;
      return W.splice(i, 1)[0].map(v => v + K.r(-0.06, 0.06));
    };
    const setz = (ids, w, q, hoch) => {
      const p = K.gibt([].concat(ids)) && naechst(ids, hoch);
      return p && B.stell([].concat(ids), p[0], p[1], w === 'hin' ? [0, F.haus ? 0.6 : 0] : w, q);
    };
    for (const id of (I.eigen || []).slice(0, 3)) setz(id, 'hin', { kern: true });
    const HOCH = new Set(['insektenhotel', 'vogelhaus', 'fackel', 'palme', 'olive', 'zitrus', 'tomate', 'windspiel', 'haengesessel', 'pizzaofen', 'ampel', 'schirm', 'tipi']); // prettier-ignore
    const n = K.gr(3, 5, 8);
    let k = 0;
    for (const id of [...B.offen.keys()]) {
      if (k >= n) break;
      const e = IDWORTE.von(id),
        w = (e && e.was) || {};
      // (what is a look, a floor or a plant has been seen to – but a plant that lives in a pot stands with the things)
      if (!e || ['stil', 'zeit', 'stoff', 'boden', 'sonst', 'grenze'].includes(e.g) || (e.g === 'pflanze' && !w.ding))
        continue;
      B.offen.delete(id);
      if (id === 'findling') {
        const p = naechst(0, true);
        if (p) K.bau(['steinhaufen'], p[0] * 1.2, p[1] * 1.25, K.r(0, 360), { w: 1.4, d: 1.2, h: 0.5 });
      } else if (w.ding && K.gibt(w.ding)) setz(w.ding, 'hin', { kern: k < 2 }, HOCH.has(id));
      else if (w.bau && FUEHRT.haus[id] === undefined) {
        const klein = ['futterhaus', 'quellstein', 'holzlager', 'hochbeet', 'sandkasten'].includes(w.bau);
        if (!klein && K.g < 1) continue;
        const t = k % 2 ? -1 : 1,
          o = ['quellstein', 'futterhaus'].includes(w.bau) ? { farbe: undefined } : w.bau === 'hochbeet' ? { w: 1.8, d: 0.9, h: 0.7 } : {}; // prettier-ignore
        B.bau([w.bau], t * (rx + (F.haus ? 0.9 : tief + 1.2)), ry * 0.3, t * 270, o);
      } else continue;
      k++;
    }
    // 6. a way that leads there
    if (!F.offen && !F.ufer) {
      const y = F.haus ? ry * 2 - 0.8 : ry,
        t = B.hat('trittsteine') ? 'tritt' : B.hat('weg') || K.g > 1 ? (['holz', 'mulch'].includes(B.belag) ? 'kies' : B.belag) : ''; // prettier-ignore
      if (t) K.weg(P2(B.eckig ? [[rx * 0.35, y], [rx * 0.35, y + K.gr(1.6, 2.4, 3.4)]] : [[rx * 0.3, y * 0.96], [rx * 0.55, y + 1.2], [rx * 0.2, y + K.gr(1.9, 2.8, 4)]]), t === 'tritt' ? 0.55 : 1, t, B.rand); // prettier-ignore
      if (B.hat('stufen')) K.bau(['schwellenstufen'], rx * 0.3, y + K.gr(1.7, 2.6, 3.6), 180, { w: 1.4 });
    }
    // 7. light and pots, as the style has them (F.genau: only what the picture shows)
    if (F.genau) return;
    setz(B.hat('laterne') ? ['laternen-gruppe', 'laterne'] : B.stil.licht, K.r(-40, 40));
    if (I.b.abend || I.b.kerze) setz(['glaeser-licht', 'laterne'], 0);
    for (const t of B.stil.toepfe.slice(0, K.gr(1, 2, 3))) setz([t], K.r(-25, 25), undefined, true);
  }
  // high ones behind, shrubs in twos and threes, a drift of each low one – never one here and one there
  function pflanze(B, F, G, felder, tief) {
    const { K, I } = B,
      L = (I.pflanzen || []).slice(0, K.gr(4, 6, 9)),
      baum = L.filter(p => p.baum || (p.h > 3.2 && !p.klettert)),
      strauch = L.filter(p => !baum.includes(p) && !p.klettert && !p.kraut),
      kraut = L.filter(p => p.kraut && !p.klettert),
      klettert = L.filter(p => p.klettert),
      stell = (id, p) => K.pflanze(id, p[0], p[1]);
    if (G) {
      // (round water the middle of the far shore stays open)
      const HOCH = F.ufer ? [0.93, 0.07] : [0.8, 0.2],
        BUSCH = F.ufer ? [0.82, 0.16, 0.95] : [0.34, 0.66, 0.12];
      baum.slice(0, K.gr(1, 2, 2)).forEach((p, i) => stell(p.id, G(HOCH[i], 1.15 + min(1.2, p.b * 0.13) / tief)));
      strauch.slice(0, 3).forEach((p, i) => {
        const n = p.b > 1.8 ? K.gr(1, 1, 2) : K.gr(1, 2, 3),
          s = min(0.13, (max(0.75, p.b * 0.8) / (2 * F.rx + 2 * F.ry)) * 1.05);
        for (let j = 0; j < n; j++) stell(p.id, G(BUSCH[i] + (j - (n - 1) / 2) * s, 0.72 + K.r(-0.08, 0.12)));
      });
      const O = [0.2, 0.86, 0.5, 0.02, 0.98];
      kraut.slice(0, K.gr(2, 3, 5)).forEach((p, i) => {
        const n = K.gr(4, 7, 9),
          d = max(0.27, min(0.6, p.b * 0.8)),
          s = d / (F.rx * 2 + F.ry * 2);
        // two rows, the second in the gaps of the first; the taller the further back
        for (let j = 0; j < n; j++) stell(p.id, G(min(1, max(0, O[i] + (j - (n - 1) / 2) * s * 0.62)), min(1.05, 0.12 + p.h * 0.16 + (j % 2) * (d / tief) * 0.8 + K.r(-0.03, 0.05)))); // prettier-ignore
      });
    } else if (felder.length) {
      const feld = i => felder[i % felder.length];
      baum.slice(0, K.gr(1, 1, 2)).forEach((p, i) => {
        const [x, y, a, b] = feld(i + 1);
        stell(p.id, [x + Math.sign(x) * (a + 0.7), y - b * 0.6]);
      });
      strauch.slice(0, 3).forEach((p, i) => {
        const [x, y, a, b] = feld(i);
        for (let j = 0; j < K.gr(1, 2, 2); j++) stell(p.id, [x + Math.sign(x) * a * 0.35, y + b * (0.5 - j * 1 - i * 0.2)]); // prettier-ignore
      });
      kraut.slice(0, K.gr(2, 4, 6)).forEach((p, i) => {
        const [x, y, a, b] = feld(i),
          lang = b >= a,
          m = ((i >> 1) - 0.5) * 0.9,
          n = K.gr(5, 8, 10),
          d = max(0.27, min(0.6, p.b * 0.8));
        for (let j = 0; j < n; j++) {
          const r = d * Math.sqrt(j) * 0.8,
            w = j * 2.4 + i;
          stell(p.id, [x + (lang ? -Math.sign(x) * a * 0.25 : m * a) + cos(w) * r, y + (lang ? m * b : b * 0.2) + sin(w) * r]); // prettier-ignore
        }
      });
    }
    klettert.slice(0, 2).forEach((p, i) => {
      const s = i % 2 ? -1 : 1;
      K.pflanze(p.id, s * min(F.rx, K.gr(1.6, 1.9, 2.4)), F.haus ? F.haus[2] + 0.12 : F.offen ? 0.25 : -F.ry - 0.1);
    });
  }

  const GRUPPE = { feuer: 'feuer', essen: 'tisch', lounge: 'ruhe', ruhe: 'ruhe', wasser: 'garten', haus: 'garten', nutz: 'garten', kind: 'spiel', tor: 'garten', mauer: 'garten', dach: 'tisch', beet: 'garten' }; // prettier-ignore
  const GUT = {
    feuer: 'Sitzplätze im Halbkreis um das Feuer, offen zur Aussicht.',
    essen: 'Tisch, Koch und Gäste nah beieinander, Grün im Rücken.',
    lounge: 'Weich sitzen mit Grün im Rücken und Blick in den Garten.',
    ruhe: 'Ein guter Platz zum Ausruhen, geschützt und mit Blick.',
    wasser: 'Wasser im Blick, ein Platz am Ufer.',
    haus: 'Das Häuschen mit einem Platz vor der Tür.',
    nutz: 'Beete, an die man von beiden Seiten kommt, und ein trockener Weg dazwischen.',
    kind: 'Platz zum Spielen, mit einer Bank für die Großen.',
    tor: 'Ein Tor, ein Weg und Blumen zu beiden Seiten.',
    mauer: 'Ein Platz mit warmen Steinen im Rücken.',
    dach: 'Ein Platz im Halbschatten.',
    beet: 'Ein Weg durch die Blumen und ein Platz zum Stehenbleiben.',
  };
  function rezept(I) {
    const h = haupt(I.b),
      drin = Object.keys(I.b);
    return {
      id: I.id,
      name: I.name || name(I.b, h),
      kurz: drin
        .filter(c => IDWORTE.von(c) && !['sonst', 'zeit'].includes(IDWORTE.von(c).g))
        .slice(0, 5)
        .map(c => S(IDWORTE.von(c).name))
        .join(', '),
      gut: S(GUT[h.art]),
      gruppe: GRUPPE[h.art],
      sucht:
        h.art === 'essen' || h.art === 'lounge' ? 'abend' : h.art === 'nutz' || h.art === 'wasser' ? 'sued' : 'blick',
      feuer: h.art === 'feuer' || undefined,
      haus: h.art === 'haus' || undefined,
      nah: { essen: 0.8, lounge: 0.8, nutz: 0.6, kind: 1, feuer: 0.4, wasser: 0.3, haus: 0.2 }[h.art] ?? 0.4,
      idee: true,
      art: h.art,
      baue(K) {
        const B = buehne(K, I);
        rest(B, BAUE[h.art](B));
      },
    };
  }
  // one thing on its own, as a corner of one: into the hand, to its best place, turned, seen in the evening like every corner. o: its colours
  function einzeln({ id, name: n, ding = '', bau = '', o = {}, seite }) {
    return {
      id,
      name: n,
      kurz: '',
      gut: '',
      gruppe: 'feier',
      sucht: 'haus', // (one looks at it: its front to the house, its back to the border)
      nah: 0.7,
      idee: true,
      seite, // (from where one looks at it first, degrees from its front: gg/gg_szenen.js dorthin)
      allein: true,
      art: 'ding',
      baue(K) {
        const t = ding ? K.stell([ding], 0, 0, 0, { kern: true, los: true }) : K.bau([bau], 0, 0, 0, o, { kern: true });
        if (t && ding) Object.assign(t.o, o);
      },
    };
  }
  return { rezept, einzeln, haupt, name, stilVon, STIL, BAUE, FUEHRT };
})();
