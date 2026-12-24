// ===================== V39: people at every machine, from the panel to the parcel (FSTATION, pure) =====================
// Falko, 24.12.2026, 21:36: „… leider kann ich nur wenigen Geräten bzw. Prozessschritten realistisch zusehen. Alles wäre spannend, vom Greifarm, dem Gravierer, dem Tauchbad und so
// weiter, also ich will sehen, wie ein Mensch bzw. maximal zwei von Anfang bis Ende Bretter bauen, jeweils mit den verschiedenen Optionen, hochrealistisch.“
// The ways of fert/fert_wege.js that have no chapter of their own in fert/fert_block.js and fert/fert_hand.js: one scene for each, a few steps long. What one watches of it is
// said here and in the fert_st_*.js files, how it is drawn in gg/gg_fertigung_station.js and the gg_fs_*.js files.
//   FSTATION.neu({ id, schritt, wege, kap, schritte })     schritt: of FWEGE, or a list of them (one machine does two); wege: the ways it shows; kap: the chapter
//                                                          schritte(B, weg, o) → [[teil, seconds, text, tun, { warten, min }] …], one line each
//   FSTATION.fuer(schritt, weg)                            → that scene or null
//   FSTATION.folge(schritt, B, wege, min, o)               → its steps for the story: { kap, id: 'laser:brennen', szene, teil, schritt, d, min, text, tun, hand, warten }, or null
//   FSTATION.tausche(L, zu, B, wege, min, o)               the steps L of the story (zu(id): which step of the chain each belongs to), those with a scene of their own replaced by it
export const FSTATION = (() => {
  const L = [];
  function neu(d) {
    if (L.some(q => q.id === d.id)) throw new Error('FSTATION: ' + d.id + ' twice');
    L.push(Object.assign({}, d, { schritte0: d.schritte, von: [].concat(d.schritt) }));
    return d;
  }
  const fuer = (schritt, weg) => L.find(d => d.von.includes(schritt) && d.wege.includes(weg)) || null;
  // min: minutes a board of this step (all of it lies on what hands do, a wait has its own)
  function folge(schritt, B, wege, min = 0, o = {}) {
    const D = fuer(schritt, wege[schritt]);
    if (!D) return null;
    const S = D.schritte0(B, wege[schritt], o),
      hand = S.reduce((n, s) => n + (s[4] && s[4].warten ? 0 : s[1]), 0) || 1;
    return S.map(([teil, d, text, tun, x = {}]) =>
      Object.assign(
        { kap: D.kap, id: D.id + ':' + teil, szene: D.id, teil, schritt, d, min: x.warten ? 0 : (min * d) / hand, text, tun, hand: !x.warten }, // prettier-ignore
        x
      )
    );
  }
  function tausche(S, zu, B, wege, min, o) {
    const da = new Set(), // scenes that have been put in
      R = [];
    for (const s of S) {
      const k = zu(s.id),
        D = k && fuer(k, wege[k]);
      if (!D) {
        R.push(s);
        continue;
      }
      if (da.has(D.id)) continue;
      da.add(D.id);
      R.push(...folge(k, B, wege, D.von.filter(q => fuer(q, wege[q]) === D).reduce((n, q) => n + (min(q) || 0), 0), o)); // prettier-ignore
    }
    return R;
  }
  return { L, neu, fuer, folge, tausche };
})();
if (typeof window !== 'undefined') window.FSTATION = FSTATION;
