// ===================== natur-film 1: what is heard in the walk's film, pure (GGFILMTONREIN) =====================
// Falko, 26.12.2026: „… gibt es eine Möglichkeit das direkt im Spiel ohne weitere Credits zu erstellen oder aus automatischen Rundgang mit szenen?“, „… optional mit Stimme“.
// The walk (gg/gg_rundgang_rein.js) knows its pictures and what stands in them. Here each gets the sentence that fits from those once recorded (the voice „Hans“,
// film/ton/stimme.json), and the garden its sounds: no draft needs a recording of its own.
//   GGFILMTONREIN.regie(film, L, { name, viel })   → [{ id, t, d, i }]    which sentence when (s from the beginning), how long, in which picture
//       film: the shots { art, t, name, tag, gruppe | fuer: { art, name, dinge } }   L: { id: [from, seconds, text] }   name: of the draft   viel: something is planned
//   GGFILMTONREIN.klaenge(film)                    → [{ id, von, bis, laut }]     birds, crickets, fire, brook
//   GGFILMTONREIN.huelle(S, ganz)                  → [[t, k]] how much what stands beside the voice makes room: 0 not at all, 1 while somebody speaks
export const GGFILMTONREIN = (() => {
  const round = v => Math.round(v * 1000) / 1000,
    schluessel = s =>
      String(s || '')
        .toLowerCase()
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/ß/g, 'ss')
        .trim();
  const LUFT = 0.7; // s between two sentences at least
  // everything the names of a place say
  const namen = G => (G ? [G.name, ...(G.dinge || []).map(d => d.name)].join(' ').toLowerCase() : '');
  // the sentences that fit a place, the best first
  function platz(G) {
    if (!G) return [];
    const n = namen(G),
      ist = re => re.test(n);
    // (a workshop is one as soon as two of its machines stand there)
    if (ist(/werkstatt|s[äa]ge\b|hobel|leimplatz|leimtisch/)) return ['werkstatt'];
    if (ist(/sauna|badezuber|\bzuber/)) return ['sauna'];
    if (ist(/kino/)) return ['kino'];
    if (ist(/schaukel/)) return ['schaukel'];
    if (ist(/gew[äa]chshaus|glashaus|orangerie|wintergarten/)) return ['glashaus', 'haus'];
    switch (G.art) {
      case 'haus':
      case 'stube':
        return ['haus'];
      case 'dach':
        return ['dach', 'sitzen'];
      case 'liege':
        return ist(/h[äa]ngem/) ? ['matte', 'sitzen'] : ['sitzen'];
      case 'tisch':
        return ['tisch', 'sitzen'];
      case 'sitz':
        return ist(/tisch|tafel/) ? ['tisch', 'sitzen'] : ['sitzen'];
      case 'wasser':
        return ist(/bach|quell|wasserlauf|furt/) ? ['bach', 'libelle'] : ['teich', 'libelle'];
      case 'bogen':
        return ist(/rose/) ? ['bogen'] : ['sitzen'];
      case 'beet':
        return ist(/gem[üu]se|hochbeet|tomate/)
          ? ['tomaten', 'blueht']
          : ist(/lavendel|duft/)
            ? ['bienen', 'blueht']
            : ['blueht', 'falter'];
      case 'wiese':
        return ['wiese', 'falter'];
      case 'tier':
        return ['falter'];
      default:
        return [];
    }
  }
  const JAHR = { 4: 'jahr', 5: 'fruehling', 6: 'sommer', 9: 'herbst', 12: 'winter', 1: 'schnee' };
  function regie(film, L, o = {}) {
    const war = new Set(),
      Z = [],
      viel = o.viel !== false;
    let frei = 0;
    // one of these, the first that is there, was not said yet and is over in time
    const sag = (i, ids, t, bis) => {
      for (const id of ids) {
        const l = L[id],
          a = Math.max(t, frei);
        if (!l || war.has(id) || a + l[1] > bis) continue;
        war.add(id);
        Z.push({ id, t: round(a), d: l[1], i });
        frei = a + l[1] + LUFT;
        return true;
      }
      return false;
    };
    const ganz = film.reduce((s, q) => s + q.t, 0);
    let ab = 0;
    film.forEach((q, i) => {
      const bis = ab + q.t - 0.35,
        G = q.gruppe || q.fuer;
      if (q.saetze) {
        // (V48, the workshop: the picture says itself what is to be said)
        for (const [id, t] of q.saetze) sag(i, [id], ab + t, bis);
      } else if (q.tag) {
        // a year from one place: the camera goes on, so may the sentence
        if (JAHR[q.tag[0]])
          sag(i, [JAHR[q.tag[0]]], ab + 0.5, Math.min(ganz - 1, bis + film[Math.min(i + 1, film.length - 1)].t));
      } else if (q.art === 'tor') {
        const n = 'n-' + schluessel(o.name);
        if (!sag(i, [n], ab + 1, bis)) sag(i, viel ? ['herein'] : ['jetzt', 'herein'], ab + 1, bis);
      } else if (q.art === 'heute') sag(i, ['heute'], ab + 0.6, bis + 0.3);
      else if (q.art === 'oben') sag(i, viel ? ['kann'] : ['oben'], ab + 0.9, bis);
      else if (q.art === 'gold') {
        // (what stands there, if it was not said at noon; else the light)
        sag(i, ['gold'], ab + 1, bis);
        sag(i, platz(G), ab + 4, bis);
      } else if (q.art === 'licht') {
        const n = namen(G);
        if (G && G.art === 'feuer') sag(i, ['feuer'], ab + 1.2, bis);
        else
          sag(
            i,
            /lichterkette/.test(n) && /tisch|tafel/.test(n) ? ['ketten', 'lichter'] : ['lichter', 'laternen'],
            ab + 1.2,
            bis
          );
        if (/laterne/.test(n)) sag(i, ['laternen'], ab + 5, bis);
      } else if (q.art === 'nacht') {
        const feuer = film.some(k => k.art === 'licht' && k.gruppe && k.gruppe.art === 'feuer');
        if (feuer) sag(i, ['sterne'], ab + 0.9, bis);
        sag(i, viel ? ['sowird', 'nacht'] : ['nacht'], ab + (feuer ? 4.6 : 2), bis);
      } else sag(i, platz(G), ab + 1.1, bis);
      ab += q.t;
    });
    return Z;
  }
  function klaenge(film) {
    const K = [];
    // (the same sound in the next picture goes on)
    const hoer = (id, von, bis, laut = 1) => {
      const l = K.filter(k => k.id === id).pop();
      if (l && Math.abs(l.bis - von) < 0.05 && l.laut === laut) l.bis = round(bis);
      else K.push({ id, von: round(von), bis: round(bis), laut });
    };
    let ab = 0,
      dunkel = false;
    for (const q of film) {
      const zu = ab + q.t,
        G = q.gruppe || q.fuer,
        feuer = !!G && G.art === 'feuer';
      if (q.tag) {
        const m = q.tag[0];
        if (m >= 4 && m <= 8) hoer('voegel', ab, zu);
        else if (m === 9 || m === 10) hoer('voegel', ab, zu, 0.5);
        if (feuer && q.ende) hoer('feuer', ab, zu);
      } else {
        if (q.art === 'licht') dunkel = true;
        // (from inside the workshop the birds are farther off)
        hoer(dunkel ? 'grillen' : 'voegel', ab, zu, /^(werk|fraese)$/.test(q.art) ? 0.35 : 1);
        if (dunkel && feuer) hoer('feuer', ab, zu);
        if (G && G.art === 'wasser') hoer('bach', ab, zu);
      }
      ab = zu;
    }
    return K;
  }
  // down in `runter` seconds before a sentence, up again in `hoch` after it; a pause shorter than `kurz` stays quiet
  function huelle(S, ganz, { runter = 0.45, hoch = 0.9, kurz = 1.5 } = {}) {
    const Z = [];
    for (const q of S.slice().sort((a, b) => a.t - b.t)) {
      const l = Z[Z.length - 1];
      if (l && q.t - l[1] < kurz) l[1] = Math.max(l[1], q.t + q.d);
      else Z.push([q.t, q.t + q.d]);
    }
    const P = [[0, Z.length && Z[0][0] < runter ? 1 : 0]];
    for (const [a, b] of Z) {
      if (a >= runter) P.push([round(a - runter), 0], [round(a), 1]);
      P.push([round(b), 1], [round(Math.min(ganz, b + hoch)), b + hoch > ganz ? round(1 - (ganz - b) / hoch) : 0]);
    }
    return P;
  }
  return { regie, klaenge, huelle, platz, schluessel };
})();
if (typeof window !== 'undefined') window.GGFILMTONREIN = GGFILMTONREIN;
