// ===================== V39: people at every machine, from the panel to the parcel (FSTATION, pure) =====================
// Falko, 24.12.2026, 21:36: „… leider kann ich nur wenigen Geräten bzw. Prozessschritten realistisch zusehen. Alles wäre spannend, vom Greifarm, dem Gravierer, dem Tauchbad und so
// weiter, also ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende Bretter bauen, jeweils mit den verschiedenen Optionen, hochrealistisch.“
// The ways of fert/fert_wege.js that have no chapter of their own in fert/fert_block.js and fert/fert_hand.js: one scene for each, a few steps long. What one watches of it is
// said here and in the fert_st_*.js files, how it is drawn in gg/gg_fertigung_station.js and the gg_fs_*.js files.
//   FSTATION.neu({ id, schritt, wege, kap, schritte })     schritt: of FWEGE, or a list of them (one machine does two); wege: the ways it shows; kap: the chapter; ersetzt: only
//                                                          these steps of the film (else all of that step of the chain)
//                                                          schritte(B, weg, o) → [[teil, seconds, text, tun, { warten, min }] …], one line each
//                                                          kopf, dock: V42, only for the arm – what it wears while it does this, which device stands docked beside it. One arm does all of
//                                                          it (Falko, 25.12.2026, 0:17: „Ich werde mir ja wohl nicht 2 Greifarme holen, sondern einen mit unterschiedlichen Greifern“), so
//                                                          such a scene is told in o.vor { kopf, dock } what the arm's scene before it has left (null: it is the first), and each of its steps
//                                                          has that as `vor`
//                                                          viele: V50 – several steps of the chain are done at one place and the board never leaves it (the routing place worked by hand):
//                                                          x.schritt of a line says which of them it shows, o.wege which ones are done there; one visit shows them all.  beispiel: the ways of
//                                                          such a scene on the workbench
//   FSTATION.fuer(schritt, weg)                            → that scene or null
//   FSTATION.folge(schritt, B, wege, min, o)               → its steps for the story: { kap, id: 'laser:brennen', szene, teil, schritt, d, min, text, tun, hand, warten }, or null
//   FSTATION.kette(S, zu, B, wege, min, dazu, o)           the steps S of the story (zu(id): which step of the chain each belongs to), those with a scene of their own replaced by it, and
//                                                          the scenes of the steps `dazu` behind them → { L, fuer }
export const FSTATION = (() => {
  const L = [];
  function neu(d) {
    if (L.some(q => q.id === d.id)) throw new Error('FSTATION: ' + d.id + ' twice');
    L.push(Object.assign({}, d, { schritte0: d.schritte, von: [].concat(d.schritt) }));
    return d;
  }
  const fuer = (schritt, weg) => L.find(d => d.von.includes(schritt) && d.wege.includes(weg)) || null;
  // min: minutes a board of this step (all of it lies on what hands do, a wait has its own); a function of the step where one place does several
  function folge(schritt, B, wege, min = 0, o = {}) {
    const D = fuer(schritt, wege[schritt]);
    if (!D) return null;
    const S = D.schritte0(B, wege[schritt], D.viele ? Object.assign({}, o, { wege }) : o),
      von = x => (x && x.schritt) || schritt,
      je = k => (typeof min === 'function' ? min(k) || 0 : k === schritt ? min : 0),
      hand = {};
    for (const [, d, , , x] of S) if (!(x && x.warten)) hand[von(x)] = (hand[von(x)] || 0) + d;
    return S.map(([teil, d, text, tun, x = {}]) =>
      Object.assign(
        { kap: D.kap, id: D.id + ':' + teil, szene: D.id, teil, schritt, d, min: x.warten ? 0 : (je(von(x)) * d) / hand[von(x)], text, tun, hand: !x.warten }, // prettier-ignore
        x
      )
    );
  }
  // the story's own steps S (zu(id): which step of the chain each belongs to), with the scenes in the place of those whose way has one; and at the end what the film has no steps
  // of its own for (dazu: steps of the chain) → { L: the steps, fuer: id of a step that is no longer there → the last step of the scene that took its place }
  function kette(S, zu, B, wege, min, dazu = [], o = {}) {
    const R = [],
      ort = new Map(),
      war = new Map(), // the last step of the visit to a place that does several
      mal = {};
    let vor = null,
      arm = null; // how the arm was left
    const rein = (k, D) => {
      const beide = k === 'planen-o' && D.von.includes('planen-u') ? min('planen-u') || 0 : 0, // (one scene shows both faces)
        n = (mal[D.id] = (mal[D.id] || 0) + 1),
        mit = D.kopf !== undefined || D.dock !== undefined,
        F = folge(k, B, wege, D.viele ? min : (min(k) || 0) + beide, mit ? Object.assign({}, o, { vor: arm }) : o);
      if (mit) {
        for (const s of F) s.vor = arm;
        arm = { kopf: D.kopf, dock: D.dock };
      }
      if (n > 1) for (const s of F) s.id += '#' + n;
      R.push(...F);
      return F[F.length - 1];
    };
    for (const s of S) {
      const k = zu(s.id),
        D = k && fuer(k, wege[k]);
      if (!D || (D.ersetzt && !D.ersetzt.includes(s.id))) {
        R.push(s);
        vor = null;
        continue;
      }
      if (D.viele && war.has(D)) {
        ort.set(s.id, war.get(D));
        continue;
      }
      if (!vor || vor.D !== D) vor = { D, s: rein(k, D) };
      if (D.viele) war.set(D, vor.s);
      ort.set(s.id, vor.s);
    }
    for (const k of dazu) {
      const D = fuer(k, wege[k]);
      if (D) rein(k, D);
    }
    return { L: R, fuer: ort };
  }
  return { L, neu, fuer, folge, kette };
})();
if (typeof window !== 'undefined') window.FSTATION = FSTATION;
