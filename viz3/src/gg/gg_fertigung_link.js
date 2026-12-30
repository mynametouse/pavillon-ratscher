// ===================== V59: a link that begins with the film „Vom Block zum Brett“ (GGFLINK) =====================
// Falko, 30.12.2026, 0:47: „Gib mir den Link zum neuen Werkstattfilm“ – and from the start page it took six clicks to get there. Now the address does it, for him and for whoever he sends it to:
//   …/pavillon-ratscher/?bretter            the large board out of whole panels, with today's machines
//   ?bretter=gross | mittel | klein         which board     &platte=heute  the panels cut before gluing, as up to now     &stufe=<id>  with the machines of a stage (FABLAUF.STUFEN, .NEBEN)
// (modus/modus.js opens the garden's planner for it, gg/gg_neu.js keeps its window back.) Nothing of what somebody has set for himself is changed: the film gets its own board and ways.
import { QS } from '../core/head.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FBLOCK } from '../fert/fert_block.js';
import { GGFBLOCK } from './gg_fertigung_block.js';
import { GGFERTIGUNG } from './gg_fertigung.js';
export const GGFLINK = (() => {
  const S = { an: QS.has('bretter'), los: false };
  // what the address asks for; an unknown word is the first choice
  function wunsch(q = QS) {
    const w = q.get('bretter') || '',
      G = FBLOCK.GROESSEN.find(g => g.id === w.toLowerCase().replace('ß', 'ss')) || FBLOCK.GROESSEN[2],
      st = [...FABLAUF.STUFEN, ...FABLAUF.NEBEN].find(s => s.id === q.get('stufe')) || FABLAUF.STUFEN[0],
      ganz = q.get('platte') !== 'heute';
    return { G, stufe: st.id, ganz, wege: FABLAUF.mitPlatte(st.wege, ganz ? 'ganz' : 'heute') };
  }
  if (S.an)
    (window.GGQ = window.GGQ || []).push(GG => {
      if (!GG) return;
      let n = 0;
      const t = setInterval(() => {
        const D = document.body.dataset;
        if (++n > 900) return clearInterval(t);
        if (!GG.on || D.ggFlug || D.ankommen || !GGFBLOCK.ort()) return;
        clearInterval(t);
        const W = wunsch();
        S.los = true;
        if (window.GGEIN && window.GGEIN.offen) window.GGEIN.zu();
        GGFERTIGUNG.block({ B: { ...window.GGFKETTE.Z.B, l: W.G.l, b: W.G.b, h: W.G.h }, wege: W.wege });
      }, 200);
    });
  return { S, wunsch };
})();
window.GGFLINK = GGFLINK;
