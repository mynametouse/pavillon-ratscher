// ===================== v26-praxis: a tool and its parts (GGREITER) =====================
// Falko, 23.12.2026: „Schön glätten, zusammenführen, Ordnung reinbringen.“ Twenty entries of „Werkzeuge“ became ten (gg/gg_ordnung.js WERKZEUG); several of
// them hold parts one thinks of together – „Gartenjahr“: Blüte, Arbeiten, Ernte. Every part keeps its module, its window and its id. What makes them one tool:
//   the head      name, tabs, × – the same in every window (GGORD.kopf); a click on a tab closes this window and opens the other at the same place
//   the last tab  the name of a tool opens the part one looked at last
//   small panel   „Entwurf“, „Heute“ and „Platz“ have no window of their own: a line at the top says what one sees and leads on to the neighbours
// Everything goes through GG.tue(id), so the old names hold: GG.tue('bluete'), GG.tue('wochenende'), GG.tue('vorher') … and now GG.tue('gartenjahr').
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { GGORD } from './gg_ordnung.js';
import { GGFINGER } from './gg_finger.js';
export const GGREITER = (() => {
  const { WERKZEUG, REITER } = GGORD,
    KEY = 'pav-gg-reiter-v1';
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, {
      owner: 'Werkzeuge: welcher Reiter zuletzt offen war',
      kind: 'json',
      def: null,
      check: v => v === null || (!!v && v.v === 1 && !!v.g && typeof v.g === 'object' && !Array.isArray(v.g)),
    });
  const U = {
    GG: null,
    el: null,
    tafel: '', // the part the small panel stands for
    roh: false, // GG.tue is asked by this module itself: the plain switch
    html: '',
  };
  const $ = id => document.getElementById(id);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.error('GGREITER', e);
      return d;
    }
  };
  const heute = () => !!(window.GGANSICHT && window.GGANSICHT.vorherAn);
  // ---------------- the parts: on, off ----------------
  const an = id =>
    id === 'entwurf' ? U.tafel === 'entwurf' : id === 'vorher' ? heute() && !an('luftbild') : U.GG.werkzeugAn(id);
  function schalte(id) {
    U.roh = true;
    safe(() => U.GG.tue(id));
    U.roh = false;
  }
  // (two whose button only opens)
  const ZU = {
    tagebuch: () => window.GGTAGEBUCH.zu(),
    versorgung: () => window.GGVS.zu(),
  };
  function aus(id) {
    if (id === U.tafel) return zu();
    if (id === 'vorher') window.GGANSICHT.vorher(false);
    else if (ZU[id]) safe(ZU[id]);
    else schalte(id);
  }
  // of the tabs of one tool one is open at a time (what is only a switch – music, sitting down – goes with everything)
  function nebenan(id) {
    if (REITER[id].ohne) return;
    for (const k of GGORD.fenster(id)) if (k !== id && an(k)) aus(k);
  }
  // ---------------- the last tab ----------------
  const gemerkt = () => {
    const v = SAVE.get(KEY);
    return (v && v.g) || {};
  };
  function merke(id) {
    const g = REITER[id].g,
      G = gemerkt();
    if (REITER[id].ohne || G[g] === id) return;
    SAVE.set(KEY, { v: 1, g: Object.assign({}, G, { [g]: id }) });
  }
  // the part a tool opens: the last one; at the first time the main one
  function letzter(g) {
    const w = WERKZEUG[g],
      id = gemerkt()[g];
    return w.teile.includes(id) && !REITER[id].ohne ? id : w.haupt || w.teile[0];
  }
  // ---------------- GG.tue asks here first: true when it is done ----------------
  function tue(id) {
    if (U.roh || !U.GG) return false;
    if (WERKZEUG[id] && WERKZEUG[id].teile) {
      const da = WERKZEUG[id].teile.find(k => !REITER[k].ohne && an(k));
      if (da) aus(da);
      else U.GG.tue(letzter(id));
      return true;
    }
    if (!REITER[id]) return false;
    if (an(id)) {
      if (!(id in TAFEL) && !ZU[id]) return false;
      aus(id);
      return true;
    }
    nebenan(id);
    merke(id);
    if (!(id in TAFEL)) return false;
    tafel(id);
    return true;
  }
  // ---------------- the small panel at the top ----------------
  const TASTE = '<span class="gg-key">§</span>'; // (V, on foot H: GGANSICHT.heuteTaste)
  const FINGER = GGFINGER.an(); // (no keys: the tabs above say it)
  const TAFEL = {
    entwurf: FINGER
      ? 'Der Garten, wie er geplant ist. „Heute“ zeigt ihn, wie er jetzt aussieht.'
      : `Der Garten, wie er geplant ist. ${TASTE} zeigt ihn, wie er heute ist.`,
    vorher: FINGER
      ? 'Der Garten, wie er heute ist. „Entwurf“ zeigt wieder, was du planst.'
      : `Der Garten, wie er heute ist. ${TASTE} zeigt wieder deinen Entwurf.`,
    // (what the colours mean says the legend, as soon as there are any)
    zonen: 'Wähle ein Ding im Garten oder nimm eines aus der Bibliothek. Der Boden zeigt, wo es passt.',
  };
  function tafel(id) {
    U.tafel = id;
    if (id === 'zonen') window.GGZONEN.schalte(true);
    else window.GGANSICHT.vorher(id === 'vorher');
    zeichne();
  }
  function zu() {
    const id = U.tafel;
    U.tafel = '';
    if (id === 'zonen') window.GGZONEN.schalte(false);
    else if (heute()) window.GGANSICHT.vorher(false);
    zeichne();
    return true;
  }
  function mache() {
    const el = document.createElement('section');
    el.id = 'ggreiter';
    el.className = 'gg-fenster gg-oben';
    el.dataset.platz = 'oben';
    el.hidden = true;
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => e.target.closest('[data-rt="zu"]') && zu());
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    return (U.el = el);
  }
  function zeichne() {
    if (!U.tafel && !U.el) return;
    const el = U.el || mache();
    el.hidden = !U.tafel;
    if (U.tafel) {
      const t = (window.GGANSICHT && window.GGANSICHT.heuteTaste && window.GGANSICHT.heuteTaste()) || 'V',
        h = GGORD.kopf(U.tafel, 'data-rt="zu"') + `<p>${TAFEL[U.tafel].replace('§', t)}</p>`;
      if (h !== U.html) el.innerHTML = U.html = h;
      el.setAttribute('aria-label', GGORD.werkzeug(U.tafel).voll);
      el.dataset.g = REITER[U.tafel].g;
    }
    if (U.GG) U.GG.neu();
  }
  KERN.on('gg:ansicht', () => U.tafel && zeichne());
  // the key V, a thing taken in hand: what is shown changes without a click here
  KERN.on('gg:vorher', d => {
    if (U.tafel !== 'entwurf' && U.tafel !== 'vorher') return;
    U.tafel = d && d.on ? 'vorher' : 'entwurf';
    zeichne();
  });
  KERN.on('gg:modus', d => {
    if (d && d.on) return;
    U.tafel = '';
    if (U.el) U.el.hidden = true;
  });
  // ---------------- a click on a tab, in whatever window it stands ----------------
  document.addEventListener(
    'click',
    e => {
      const b = e.target && e.target.closest ? e.target.closest('[data-reiter]') : null;
      if (!b || !U.GG || !U.GG.on) return;
      e.stopPropagation();
      if (b.getAttribute('aria-selected') !== 'true') wechsel(b.dataset.reiter);
    },
    true
  );
  // left and right between the tabs, as everywhere
  document.addEventListener(
    'keydown',
    e => {
      const b = e.target && e.target.closest ? e.target.closest('[data-reiter]') : null;
      if (!b || !U.GG || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
      e.stopPropagation();
      e.preventDefault();
      const L = GGORD.fenster(b.dataset.reiter),
        n = (L.indexOf(b.dataset.reiter) + (e.key === 'ArrowRight' ? 1 : L.length - 1)) % L.length;
      wechsel(L[n], true);
    },
    true
  );
  function wechsel(id, tasten) {
    if (an(id)) return false;
    U.GG.tue(id);
    // (whoever goes through with the keys stays on the tabs)
    if (tasten)
      setTimeout(() => {
        const q = [...document.querySelectorAll(`[data-reiter="${id}"][aria-selected="true"]`)].find(
          k => k.getClientRects().length
        );
        if (q) q.focus({ preventScroll: true });
      }, 60);
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    U.GG = GG;
    if (GG.werkzeug)
      GG.werkzeug({
        id: 'entwurf',
        name: 'Entwurf',
        order: 39,
        an: () => an('entwurf'),
        schalte: () => tue('entwurf'),
      });
    if (GG.melde)
      GG.melde({
        id: 'ggreiter',
        name: 'Vergleichen',
        platz: 'oben',
        el: () => U.el,
        offen: () => !!U.tafel && !!U.el && !U.el.hidden,
        zu,
      });
  });
  return {
    tue,
    wechsel,
    an: id => !!U.GG && an(id),
    letzter,
    // does its own window or the small panel say that this part is on? (the row under the picture leaves it out then)
    zeigt: id => U.tafel === id,
    get tafel() {
      return U.tafel;
    },
  };
})();
window.GGREITER = GGREITER;
