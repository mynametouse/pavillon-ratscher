// ===================== v27-netz 7: many of the same said once (GPWALDGRUPPEN, pure) =====================
// Six strawberries under an apple are twelve pairs and one thought: „Das Laub des Apfels düngt sechs Walderdbeeren.“ The pairs stay as they are (a line each in the
// picture); here they are put together by who does what to whom.
//   GPWALDGRUPPEN.bilde(paare, N)   N: key → { kurz, voll } the names → [{ a: [keys], b: [keys], wirkung, wodurch, staerke, satz, beleg, zaehlt, klein? }]
//                                   the strongest first; every pair gets .gruppe, its place in this list
//   GPWALDGRUPPEN.satz(g, N)        one of them in words
import { GPWALDWORT as T } from './gp_waldgarten_worte.js';
export const GPWALDGRUPPEN = (() => {
  // reckoned effects are put together by the names, what a book says by its sentence
  const GERECHNET = new Set([
    'stickstoff',
    'mulch',
    'boden',
    'licht',
    'schatten',
    'wurzelraum',
    'befruchter',
    'wind',
    'hemmstoff',
    'eng',
  ]);
  // what a pair was made of, kept beside it (it does not go out of the module)
  const G_VON = new WeakMap();
  const nam = (N, k) => N.get(k) || { kurz: 'Pflanze', voll: 'Pflanze' };
  function schluessel(p, N) {
    if (!p.art || !GERECHNET.has(p.art)) return 'b|' + p.satz;
    const a = nam(N, p.a),
      b = nam(N, p.b);
    if (p.art === 'befruchter') return 'f|' + [a.voll, b.voll].sort().join('|');
    return [p.art, p.wirkung, a.kurz, b.kurz].join('|');
  }
  const viel = g => 'rund ' + T.zahl(Math.max(0.1, g), g < 3 ? 1 : 0);
  function satz(g, N) {
    if (!g.art || !GERECHNET.has(g.art)) return g.satz;
    const na = g.a.length,
      nb = g.b.length,
      an = nam(N, g.a[0]),
      bn = nam(N, g.b[0]),
      A = T.gross(T.viele(na, an.kurz)),
      B3 = T.viele(nb, bn.kurz, 'dem'),
      B4 = T.viele(nb, bn.kurz, 'den'),
      von = na === 1 ? T.des(an.kurz) : 'von ' + T.viele(na, an.kurz, 'dem'),
      ihm = nb > 1 ? 'ihnen' : T.ihm(bn.kurz),
      v = (ein, mehr) => (na === 1 ? ein : mehr);
    switch (g.art) {
      case 'stickstoff':
        return `${A} ${v('gibt', 'geben')} ${B3} Stickstoff${g.menge >= 0.1 ? `: ${nb > 1 ? 'zusammen ' : ''}${viel(g.menge)} g im Jahr` : ''}.`;
      case 'mulch':
        return `Der Schnitt ${von}, unter ${B4} gelegt, hält den Boden feucht und gibt ${viel(g.menge)} g Stickstoff im Jahr.`;
      case 'boden':
        return `Das Laub ${von} bleibt liegen: Es hält den Boden feucht und düngt ${B4}.`;
      case 'licht':
        return `${A} ${v('nimmt', 'nehmen')} ${B3} im Juni ${nb > 1 || na > 1 ? 'bis zu' : 'rund'} ${T.stunden(g.menge)} Sonne am Tag.`;
      case 'schatten':
        return `${A} ${v('gibt', 'geben')} ${B3} den Schatten, den ${nb > 1 ? 'sie mögen' : T.er(bn.kurz) + ' mag'}.`;
      case 'wurzelraum':
        return `${A} ${v('wurzelt', 'wurzeln')} gleich tief wie ${T.viele(nb, bn.kurz)} und ${v('nimmt', 'nehmen')} ${ihm} einen Teil der Nährstoffe.`;
      case 'eng':
        return `${T.gross(T.viele(new Set([...g.a, ...g.b]).size, bn.kurz))} stehen zu eng: ${T.gross(T.er(bn.kurz)) === 'Sie' ? 'Eine' : T.art(bn.kurz) === 'm' ? 'Einer' : 'Eines'} braucht etwa ${T.zahl(g.menge, 1)} m Platz.`;
      case 'befruchter': {
        if (an.voll === bn.voll) {
          const n = new Set([...g.a, ...g.b]).size;
          return `${T.gross(T.viele(n, an.kurz))} bestäuben sich gegenseitig: So ${g.muss ? 'gibt es überhaupt Früchte' : 'tragen sie mehr'}.`;
        }
        return `${T.gross(T.der(an.voll))} und ${T.der(bn.voll)} ${g.beide ? 'befruchten sich gegenseitig' : 'stehen nah genug: Die Bienen tragen den Pollen hinüber'}.`;
      }
      case 'wind':
        return `${A} ${v('steht', 'stehen')} im Westen und ${v('nimmt', 'nehmen')} ${B3} den Wind.`;
      case 'hemmstoff':
        return `${A} ${v('bremst', 'bremsen')} ${B4}: ${g.weil || 'Was sie abgibt, vertragen viele nicht.'}`;
      default:
        return g.satz;
    }
  }
  function bilde(paare, N) {
    const M = new Map();
    for (const p of paare) {
      const k = schluessel(p, N);
      let g = M.get(k);
      if (!g) {
        g = {
          a: [],
          b: [],
          wirkung: p.wirkung,
          wodurch: p.wodurch,
          staerke: 0,
          satz: p.satz,
          beleg: p.beleg,
          zaehlt: p.zaehlt,
        };
        Object.defineProperties(g, {
          art: { value: p.art, writable: true },
          menge: { value: 0, writable: true },
          weil: { value: p.weil, writable: true },
          muss: { value: p.muss, writable: true },
          klein: { value: true, writable: true },
          beide: { value: !!p.beide, writable: true, enumerable: !!p.beide },
        });
        M.set(k, g);
      }
      // (the two of a pollinating pair may come either way round)
      const dreh = p.art === 'befruchter' && g.a.length && nam(N, p.a).voll !== nam(N, g.a[0]).voll,
        [a, b] = dreh ? [p.b, p.a] : [p.a, p.b];
      if (!g.a.includes(a)) g.a.push(a);
      if (!g.b.includes(b)) g.b.push(b);
      if (dreh) g.beide = true;
      g.staerke = Math.max(g.staerke, p.staerke);
      g.menge =
        p.art === 'stickstoff' || p.art === 'mulch' ? g.menge + (p.menge || 0) : Math.max(g.menge, p.menge || 0);
      if (!p.klein) g.klein = false;
      p._g = g;
    }
    const L = [...M.values()];
    for (const g of L) {
      g.satz = satz(g, N);
      g.staerke = Math.min(1, Math.round(g.staerke * (1 + 0.08 * (g.a.length * g.b.length - 1)) * 100) / 100);
    }
    L.sort((x, y) => y.zaehlt - x.zaehlt || x.klein - y.klein || y.staerke - x.staerke);
    const nr = new Map(L.map((g, i) => [g, i]));
    for (const p of paare) {
      const g = p._g;
      p.gruppe = nr.get(g);
      delete p._g;
      G_VON.set(p, { art: p.art, weil: p.weil, muss: p.muss });
    }
    return L.map(g => (g.klein ? Object.assign({}, g, { klein: true }) : g));
  }
  // the sentences of what acts on one plant (its pairs), many of a kind together
  function fuer(paare, key, N) {
    const L = paare.map(p => {
      const g = G_VON.get(p);
      return Object.assign({}, p, g ? { art: g.art, weil: g.weil, muss: g.muss } : {});
    });
    // (a pair both ways round: seen from this plant; one alone has its own sentence already)
    return bilde(
      L.map(p => (p.a === key ? Object.assign(p, { a: p.b, b: p.a }) : p)),
      N
    ).map(
      g =>
        (g.a.length + g.b.length === 2
          ? L.find(p => p.a === g.a[0] && p.wodurch === g.wodurch && p.wirkung === g.wirkung) || g
          : g
        ).satz
    );
  }
  return { bilde, fuer, satz, schluessel };
})();
