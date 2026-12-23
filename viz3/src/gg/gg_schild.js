// ===================== v25-menue: „Was ist das?“ – a name for what one points at while the menus are away (GGSCHILD) =====================
// „Nur der Garten“ (gg/gg_nur.js) is also the view in which one shows the garden to others. The pointer rests on something for a moment, and its name stands
// beside it with one short fact, as on the small signs of a botanical garden: a thing of the draft with its size, a plant with its height now, a house or a
// tree of today. The hand moves on, the view turns, something is taken: it is gone. In the Vogelblick only – the plan has its names written in, on foot one is
// there. Nothing runs while the menus are shown; one ray is cast when the pointer has come to rest, none while it moves.
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { P } from '../game/walkable.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBBEST } from '../gbau/gb_bestand.js';
import { GBAU } from '../gbau/gb_modus.js';
export const GGSCHILD = (() => {
  const RUHT = 220, // ms the pointer rests before the sign comes
    S = { el: null, e: null, t: 0, da: false, was: null };
  const W = window,
    de = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace(/,0$/, ''),
    mass = (a, b) => `${de(a)} × ${de(b)} m`,
    an = () => {
      const d = document.body.dataset;
      // (with something chosen the hand is at work: no sign)
      return !!(W.GGNUR && W.GGNUR.an && !W.GGNUR.weg && P.mode === 'orbit' && !d.ggFlug && !d.gggreif);
    };
  // the name and one fact of a thing the way the workplace names it, or null
  function text(q) {
    if (q.art === 'bau') {
      const it = GBAU.state.items.find(i => i.id === q.id),
        B = it && GBAU.built(it);
      if (!B) return null;
      const f = B.facts;
      return [
        f.name,
        f.lang ? `${de(f.lang)} m lang` : f.flaeche ? `${de(f.grund)} m²` : f.klein ? '' : mass(B.o.w, B.o.d),
      ];
    }
    if (q.art === 'pflanze') {
      const e = GPLAN.entries().find(i => i.i === q.id);
      if (!e) return null;
      const s = e.age === null ? null : M.sizeAt(e.p, e.age, e.seed);
      return [M.fullName(e.p), s && s.h >= 0.3 ? `${de(s.h)} m hoch` : ''];
    }
    if (q.art === 'baum') {
      const b = GBBEST.baum(q.id);
      return b ? [b.name, `${de(b.h)} m hoch, steht heute`] : null;
    }
    if (q.art === 'heute') {
      const d = GBBEST.dinge({ nachbar: true, haus: true }).find(i => i.key === 'h:' + q.id); // v27-nachbarn: theirs too
      return d ? [d.name, 'steht heute'] : null;
    }
    const b = W.GG.bestand(q.id);
    return b ? [b.name, 'steht heute'] : null;
  }
  // what is under the pointer: the draft first (a lawn or a terrace only when nothing stands there), then the garden of today
  function finde(e) {
    const g = W.GGGRIFF && W.GGGRIFF.S.maus.auf ? W.GGGRIFF.greife().cands : [],
      liegt = q => {
        const it = q.art === 'bau' && GBAU.state.items.find(i => i.id === q.id),
          B = it && GBAU.built(it);
        return !!(B && B.facts.flaeche && !B.facts.linie);
      };
    if (g.length && !liegt(g[0])) return g[0];
    return (W.GGBEST && W.GGBEST.treffer && W.GGBEST.treffer(e)) || g[0] || null;
  }
  function weg() {
    S.t = 0;
    if (!S.da) return;
    S.da = false;
    S.was = null;
    S.el.classList.remove('da');
  }
  function zeige(e) {
    const q = finde(e),
      T = q && text(q);
    if (!T || !T[0]) return weg();
    if (!S.el) {
      S.el = document.createElement('div');
      S.el.id = 'ggschild';
      S.el.className = 'vw-bleibt';
      S.el.setAttribute('role', 'status');
      S.el.innerHTML = '<b></b><span></span>';
      W.GG.el.bib.parentNode.appendChild(S.el);
    }
    S.el.firstChild.textContent = T[0];
    S.el.lastChild.textContent = T[1];
    const H = S.el.parentNode.getBoundingClientRect(),
      r = S.el.getBoundingClientRect(),
      x = e.clientX - H.left,
      y = e.clientY - H.top;
    S.el.style.left = Math.round(Math.max(8, Math.min(x + 16, H.width - r.width - 8))) + 'px';
    S.el.style.top = Math.round(y + 20 + r.height > H.height - 8 ? y - r.height - 12 : y + 20) + 'px';
    S.el.classList.add('da');
    S.da = true;
    S.was = T;
  }
  window.addEventListener(
    'pointermove',
    e => {
      if (!W.GGNUR || !W.GGNUR.an) return;
      // (a hand that trembles keeps the sign)
      if (S.da && S.e && Math.hypot(e.clientX - S.e.clientX, e.clientY - S.e.clientY) < 5) return;
      weg();
      S.e = { clientX: e.clientX, clientY: e.clientY, target: e.target };
      if (!e.buttons && e.target && stage.contains(e.target)) S.t = performance.now();
    },
    { capture: true, passive: true }
  );
  for (const k of ['pointerdown', 'wheel', 'keydown'])
    window.addEventListener(k, () => S.e && weg(), { capture: true, passive: true });
  KERN.tick(() => {
    if (!S.t && !S.da) return;
    if (!an()) return weg();
    if (S.t && performance.now() - S.t > RUHT) {
      S.t = 0;
      try {
        zeige(S.e);
      } catch (er) {
        console.error('GGSCHILD', er);
      }
    }
  }, 'gg/gg_schild');
  return {
    // tests: what the sign says now ([name, fact] or null)
    get was() {
      return S.was;
    },
  };
})();
window.GGSCHILD = GGSCHILD;
