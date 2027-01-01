// ===================== planer: what all signs together say about an idea (IDSICHT, pure) =====================
// Three things speak: the words that came with a picture (id_text.js), what the small model sees in it (id_auge.js) and its colours (id_farbe.js). Here they become one answer:
// what is in it and how surely, which look it has, and what of it shall go into the garden unless somebody says otherwise.
//   IDSICHT.zusammen({ worte, brett, blick }) → { b: { concept: 0 … 1 }, garten: is it one, stil, abend }
//        worte   Map concept → 0 … 1 out of the picture's own words       brett   the same out of the name of its board, which says less about this one picture
//        blick   { concept: 0 … 1 } from the model, or null when it could not see the picture
//   IDSICHT.marken(b, wille) → what is offered to be clicked: [{ id, name, g, w, an }], the most telling first      wille: { concept: true | false } what somebody has said themselves
//   IDSICHT.wahl(M, b) → { concept: how sure } of all that is on, the look and the material with it: what IDECKE.rezept and IDPFLANZEN.waehle take
//   IDSICHT.viele([b, …]) → what the pictures of a board have in common: [{ id, name, g, n, teil }], the most frequent first
//   IDSICHT.gemeinsam([b, …]) → the same as one idea { b, stil }: what is in many of them, and the most frequent thing to sit on, to build … is on, the rest is offered
//   IDSICHT.wuensche([b, …]) → what a whole garden would have to be for these pictures: { antworten: as entwurf/entwurf_fragen.js knows them, stil, teile: { concept: 0 … 1 } }
//   IDSICHT.gaerten([b, …], [{ id, worte: Map concept → 0 … 1 }]) → which ready-made gardens are of the same spirit: [{ id, wert, wegen: [concept] }], the nearest first
import { IDWORTE } from './id_worte.js';
export const IDSICHT = (() => {
  // the particular one stands for the general: a climbing rose is a rose, but nobody wants both chips
  const STATT = {
    kletterrose: 'rose',
    rosenbogen: 'rose',
    baumbank: 'bank',
    stammbank: 'bank',
    picknicktisch: 'bank esstisch',
    bistro: 'esstisch',
    paletten: 'lounge',
    trittsteine: 'weg',
    pool: 'teich',
    badezuber: 'pool teich',
    bachlauf: 'teich',
    miniteich: 'teich',
    aussenkueche: 'grill',
    pizzaofen: 'kamin',
    kamin: 'grill feuerstelle feuerschale',
    feuerstelle: 'feuerschale',
    sauna: 'gartenhaus',
    teehaus: 'gartenhaus pavillon',
    wagen: 'gartenhaus',
    baumhaus: 'gartenhaus spielhaus',
    spielhaus: 'gartenhaus',
    altglas: 'gewaechshaus orangerie gartenhaus teehaus steingarten',
    gewaechshaus: 'orangerie',
    orangerie: 'gewaechshaus gartenhaus',
    pavillon: 'gartenhaus',
    flechtzaun: 'holzzaun',
    sichtschutz: 'holzzaun',
    haengesessel: 'schaukel',
    segel: 'schirm',
    chinaschilf: 'graeser',
    laterne: 'kerze',
    wein: 'rankgitter',
    efeu: 'rankgitter',
    clematis: 'rankgitter',
    lavendel: 'salbei',
    buchs: 'hecke',
    geranie: 'kuebel',
    olive: 'kuebel',
    zitrus: 'kuebel',
    tomate: 'gemuesebeet',
    erdbeere: 'beeren',
  };
  // the surest of these alone: one roof over one's head, one house in a corner, one kind of timber
  const HOLZ = ['holzhell', 'holzdunkel', 'weiss'];
  const EINS = [
    ['pergola', 'pavillon', 'segel', 'schirm', 'orangerie', 'altglas', 'gewaechshaus', 'teehaus'],
    ['gartenhaus', 'orangerie', 'altglas', 'gewaechshaus', 'teehaus', 'sauna', 'wagen', 'jurte'],
    ['esstisch', 'bistro', 'picknicktisch'],
    HOLZ,
    ['feuerstelle', 'feuerschale', 'kamin', 'pizzaofen'],
    ['sichtschutz', 'holzzaun', 'flechtzaun', 'steinmauer', 'hecke'],
  ];
  // so many of a kind go into one corner by themselves
  const HOECHSTENS = {
    bau: 2,
    sitzen: 2,
    licht: 2,
    wasser: 1,
    boden: 2,
    grenze: 1,
    beet: 2,
    kind: 2,
    deko: 2,
    pflanze: 3,
  };
  const ZEIGT = new Set(Object.keys(HOECHSTENS));
  // large, costly or alive: nobody wants to find these in their garden by mistake, so they have to be surer – unless one of them is what the picture shows most of all
  const ERST_SICHER = new Set('sauna badezuber pool baumhaus wagen jurte kino dusche strandkorb trampolin tipi huehner bienen'.split(' ')); // prettier-ignore
  const oder = (a, b) => 1 - (1 - a) * (1 - b);
  function zusammen({ worte, brett, blick }) {
    const b = {};
    for (const c of IDWORTE.LISTE) {
      const w = (worte && worte.get(c.id)) || 0,
        t = (brett && brett.get(c.id)) || 0,
        m = blick ? blick[c.id] || 0 : 0;
      // words name what is meant, the model sees what is there: together they are surer than one alone; a word nothing in the picture speaks for is offered, not taken
      let v = blick ? oder(m, w * (0.35 + 0.65 * Math.min(1, Math.max(0, m - 0.1) * 4))) : w;
      v = blick ? Math.max(v, m > 0.12 ? oder(m, t * 0.4) : v) : oder(v, t * 0.45);
      if (v > 0.04) b[c.id] = Math.min(1, v);
    }
    const beste = g => Object.entries(b).filter(([id]) => g(IDWORTE.von(id).g)).sort((p, q) => q[1] - p[1])[0] || ['', 0]; // prettier-ignore
    if (blick) {
      // two names for a house of glass: with nothing to sit on in it, it is there for the plants (looked at on 25 photos of the 1,500 it was tried with)
      // one of old windows is both, and more: where it is surer than a plain greenhouse and a shed it is meant (2 of 1,500 photos were called one wrongly, both just over the line), else it is only offered
      if (b.altglas) {
        // (a hut with one old window in it is nearly as much a shed, a waggon, a playhouse: one that is meant stands well above all of them)
        const meint =
          b.altglas > Math.max(...['gewaechshaus', 'gartenhaus', 'teehaus', 'pavillon'].map(c => b[c] || 0)) &&
          b.altglas > 1.2 * Math.max(...['gartenhaus', 'wagen', 'spielhaus', 'sauna', 'baumhaus'].map(c => b[c] || 0));
        if (!meint) b.altglas = Math.min(b.altglas, 0.35);
        else if (b.altglas >= 0.5 && b.orangerie) b.orangerie = Math.min(b.orangerie, b.altglas * 0.9);
      }
      if (
        b.gewaechshaus >= 0.4 &&
        b.orangerie > b.gewaechshaus &&
        !(b.altglas >= 0.5) &&
        beste(g => g === 'sitzen')[1] < 0.5
      )
        [b.gewaechshaus, b.orangerie] = [b.orangerie, b.gewaechshaus];
      // a fire in a dark opening looks like a lit screen at night: a cinema only where nothing speaks for a fire
      if (b.kino && Math.max(...['kamin', 'pizzaofen', 'feuerstelle', 'feuerschale', 'grill'].map(c => b[c] || 0)) > 0.4 * b.kino) b.kino = Math.min(b.kino, 0.3); // prettier-ignore
      // succulents in pots are no rock garden, however much they look like one
      if (b.steingarten >= 0.5 && b.kuebel > b.steingarten * 0.8 && b.sukkulente >= 0.4) b.steingarten = 0.45;
    }
    const kein = beste(g => g === 'sonst'),
      ja = beste(g => g !== 'sonst' && g !== 'zeit' && g !== 'stoff'),
      st = beste(g => g === 'stil');
    return {
      b,
      garten: ja[1] >= 0.35 || kein[1] < 0.5 ? 1 : ja[1] / (ja[1] + kein[1]),
      statt: kein[0],
      stil: st[1] >= 0.35 && st[0] !== 'klein' ? st[0] : '',
      abend: (b.abend || 0) >= 0.5,
    };
  }
  function marken(b, wille = {}) {
    // the surest first: what is out itself, or not sure enough to be on, takes no other one's place (a greenhouse and an orangery stand for each other, and both were gone)
    const raus = new Set();
    for (const [id, v] of Object.entries(b).sort((p, q) => q[1] - p[1]))
      if (v >= 0.5 && !raus.has(id))
        for (const a of (STATT[id] || '').split(' ')) if (a && b[a] && v >= b[a] * 0.6) raus.add(a);
    const M = Object.entries(b)
      .map(([id, w]) => ({ c: IDWORTE.von(id), w }))
      .filter(e => e.c && ZEIGT.has(e.c.g) && (e.w >= 0.18 || wille[e.c.id] !== undefined))
      .map(({ c, w }) => ({ id: c.id, name: c.name, g: c.g, w, an: false }))
      .sort((p, q) => q.w - p.w);
    for (const id of Object.keys(wille))
      if (!M.some(m => m.id === id) && IDWORTE.von(id) && ZEIGT.has(IDWORTE.von(id).g))
        M.push({ id, name: IDWORTE.von(id).name, g: IDWORTE.von(id).g, w: 0, an: false });
    const n = {},
      gibt = new Set(M.filter(m => wille[m.id]).map(m => m.id));
    let alle = 0;
    for (const m of M) {
      if (wille[m.id] !== undefined) m.an = wille[m.id];
      else m.an = m.w >= (m !== M[0] && ERST_SICHER.has(m.id) ? 0.7 : 0.5) && !raus.has(m.id) && (n[m.g] || 0) < HOECHSTENS[m.g] && alle < 9 && !EINS.some(L => L.includes(m.id) && L.some(a => gibt.has(a))); // prettier-ignore
      if (m.an) gibt.add(m.id);
      if (m.an) {
        n[m.g] = (n[m.g] || 0) + 1;
        alle++;
      }
    }
    // (nothing is sure: the likeliest alone, rather than an empty answer)
    if (!alle && M.length && M[0].w >= 0.25 && wille[M[0].id] === undefined) M[0].an = true;
    // those that are on stand first, a building before what stands in it, then what might be in it; a general one behind its particular one last
    return M.map(m => [m, (m.an ? 2 : 0) + m.w + (m.g === 'bau' ? 0.2 : 0) - (raus.has(m.id) ? 1 : 0)])
      .sort((p, q) => q[1] - p[1])
      .map(q => q[0]);
  }
  function wahl(M, b, stil) {
    const W = Object.fromEntries(M.filter(m => m.an).map(m => [m.id, Math.max(m.w, 0.6)]));
    for (const c of IDWORTE.LISTE) if (c.g === 'stoff' && b[c.id] >= 0.5 && !(HOLZ.includes(c.id) && HOLZ.some(a => b[a] > b[c.id]))) W[c.id] = b[c.id]; // prettier-ignore
    if (b.abend >= 0.5) W.abend = b.abend;
    if (b.klein >= 0.5) W.klein = b.klein;
    if (stil) W[stil] = Math.max(0.9, b[stil] || 0);
    return W;
  }
  function viele(L) {
    const N = new Map();
    let n = 0;
    for (const b of L) {
      if (!b) continue;
      n++;
      const M = marken(b).filter(m => m.w >= 0.5);
      for (const m of M) N.set(m.id, (N.get(m.id) || 0) + 1);
      for (const c of IDWORTE.LISTE) if (c.g === 'stil' && b[c.id] >= 0.4) N.set(c.id, (N.get(c.id) || 0) + 1);
    }
    return [...N]
      .map(([id, k]) => ({ id, name: IDWORTE.von(id).name, g: IDWORTE.von(id).g, n: k, teil: k / (n || 1) }))
      .sort((p, q) => q.n - p.n || IDWORTE.LISTE.indexOf(IDWORTE.von(p.id)) - IDWORTE.LISTE.indexOf(IDWORTE.von(q.id)));
  }
  // a corner lives from one thing to build, one to sit on, one light: the most frequent of each is on, however rare; a trampoline in two of twelve pictures is only offered
  const TRAEGT = new Set(['bau', 'sitzen', 'wasser', 'licht', 'beet']);
  function gemeinsam(L) {
    const V = viele(L),
      da = L.filter(Boolean),
      // (of those that say anything: more than half of the pins of a usual board come without a word)
      voll = da.filter(b => marken(b).some(m => m.w >= 0.5)).length || 1,
      oft = V.some(v => v.n > 1) && voll > 3,
      n = {},
      b = {};
    for (const v of V) {
      const erste = !n[v.g],
        teil = v.n / voll;
      n[v.g] = (n[v.g] || 0) + 1;
      const an = teil >= 0.3 || (erste && TRAEGT.has(v.g) && (v.n > 1 || !oft));
      b[v.id] = Math.min(1, an ? Math.max(0.55, 0.4 + teil) : Math.min(0.45, 0.25 + teil));
    }
    for (const c of IDWORTE.LISTE) {
      if (c.g !== 'stoff' && c.id !== 'abend') continue;
      const teil = da.filter(q => q[c.id] >= 0.5).length / (da.length || 1);
      if (teil >= (c.id === 'abend' ? 0.5 : 0.35)) b[c.id] = 0.5 + teil / 2;
    }
    const st = V.find(v => v.g === 'stil' && v.id !== 'klein');
    return { b, stil: st ? st.id : '' };
  }
  // how much of each concept there is in all of them together (a thing in every second picture of a board is there for certain)
  function teile(L) {
    const da = L.filter(Boolean),
      Z = {};
    for (const b of da) for (const [c, w] of Object.entries(b)) if (w >= 0.3) Z[c] = (Z[c] || 0) + w / da.length;
    if (da.length > 3) for (const c in Z) Z[c] = Math.min(1, Z[c] * 2);
    return Z;
  }
  const HAUS = {
    sauna: 'sauna',
    pavillon: 'pavillon',
    teehaus: 'pavillon',
    altglas: 'gewaechs',
    gewaechshaus: 'gewaechs',
    orangerie: 'gewaechs',
  };
  function wuensche(L) {
    const Z = teile(L),
      da = Object.keys(Z).filter(c => Z[c] >= 0.45),
      fuer = new Set(da.map(c => IDWORTE.von(c) && IDWORTE.von(c).fuer).filter(Boolean)),
      beste = L => L.sort((p, q) => Z[q] - Z[p])[0],
      haus = HAUS[beste(da.filter(c => HAUS[c]))],
      stil = beste(Object.keys(Z).filter(c => IDWORTE.von(c) && IDWORTE.von(c).g === 'stil' && c !== 'klein' && Z[c] >= 0.35)) || ''; // prettier-ignore
    return {
      antworten: {
        wer: ['kinder', 'gaeste'].filter(w => fuer.has(w)),
        wofuer: [...['gemuese', 'obst', 'wasser', 'feuer', 'natur'].filter(w => fuer.has(w)), ...(fuer.has('kinder') ? ['spiel'] : [])], // prettier-ignore
        ...(haus ? { haus } : {}),
      },
      stil,
      teile: Z,
    };
  }
  const WIEGT = { stil: 1.8, zeit: 0.9, bau: 1, wasser: 1, kind: 1, beet: 0.8, sitzen: 0.7, licht: 0.7, pflanze: 0.6, deko: 0.5, boden: 0.35, grenze: 0.35 }; // prettier-ignore
  function gaerten(L, karten) {
    const Z = teile(L);
    return karten
      .map(k => {
        let s = 0,
          alle = 0;
        const W = [];
        for (const [c, w] of k.worte) {
          const g = (WIEGT[(IDWORTE.von(c) || {}).g] || 0) * w;
          alle += g;
          if (!(Z[c] > 0) || !g) continue;
          s += g * Z[c];
          W.push([c, g * Z[c]]);
        }
        // (one that is about many things finds something in every picture: that counts less)
        return {
          id: k.id,
          wert: alle ? s / Math.sqrt(1 + alle) : 0,
          wegen: W.sort((p, q) => q[1] - p[1]).map(q => q[0]),
        };
      })
      .filter(k => k.wert > 0)
      .sort((p, q) => q.wert - p.wert);
  }
  return { zusammen, marken, wahl, viele, gemeinsam, wuensche, gaerten, STATT };
})();
