// ===================== planer: a window over the page and the line at the bottom (GPFENSTER) =====================
// For „Meine Gärten“ (gaerten.js) and for what opens over any other page (teilen_fenster.js). Every text goes in as text, never as HTML: it may come from somebody else.
//   const W = GPFENSTER.auf(el)      el: an element of the class gp-gaerten; none: one of its own at the end of the page, for a page with a look of its own
//   W.fenster(title, …content) → the <dialog>, open          W.melde(text, button?, fn?)          W.still() no line any more
//   GPFENSTER.E('p', { class: 'x', onclick: fn }, 'text', elements …) → element          GPFENSTER.knopf(text, { tu, pri, …as for E })
import { T } from '../grund_text.js';
import { GAERTENSTIL } from './gaerten_stil.js';
export const GPFENSTER = (() => {
  function E(was, o = {}, ...kinder) {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o))
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    e.append(...kinder.filter(k => k != null && k !== false));
    return e;
  }
  const knopf = (text, { tu, pri, ...o } = {}) =>
    E('button', { type: 'button', class: 'gp-knopf' + (pri ? ' pri' : ''), 'data-tu': tu, ...o }, text);
  // a sign, 16 units wide (pfad: SVG text of ours)
  const zeichen = (pfad, g = 16) => {
    const h = document.createElement('span');
    h.innerHTML = `<svg width="${g}" height="${g}" viewBox="0 0 16 16" aria-hidden="true">${pfad}</svg>`;
    return h.firstChild;
  };
  const ZU = '<path d="M3.5 3.5l9 9m0-9l-9 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';

  function auf(el) {
    if (!document.getElementById('gp-gaerten-stil'))
      document.head.append(E('style', { id: 'gp-gaerten-stil' }, GAERTENSTIL));
    const wurzel = el || E('div', { class: 'gp-gaerten gp-ueber' });
    if (!el)
      // (the page below does not walk about while one types and clicks up here)
      for (const n of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu'])
        wurzel.addEventListener(n, e => e.stopPropagation(), { passive: true });
    // (in full screen only what lies in it is seen)
    const da = () => el || wurzel.parentNode === (document.fullscreenElement || document.body) || (document.fullscreenElement || document.body).append(wurzel); // prettier-ignore

    // ---------------- a line at the bottom ----------------
    let meld = null,
      uhr = 0;
    const still = () => {
      clearTimeout(uhr);
      if (meld) meld.remove();
      meld = null;
    };
    function melde(text, taste, fn) {
      still();
      da();
      meld = E('div', { class: 'gp-meldung', role: 'status' }, E('span', {}, text));
      if (taste) meld.append(E('button', { type: 'button', onclick: () => (still(), fn()) }, taste));
      // (it waits as long as the mouse is on it, and for somebody who is in another window just now)
      const zu = () => (document.hidden ? document.addEventListener('visibilitychange', an, { once: true }) : still()),
        an = () => (clearTimeout(uhr), (uhr = setTimeout(zu, taste ? 12000 : 7000)));
      meld.addEventListener('mouseenter', () => clearTimeout(uhr));
      meld.addEventListener('mouseleave', an);
      (wurzel.querySelector('dialog[open]') || wurzel).append(meld);
      an();
    }

    // ---------------- windows ----------------
    function fenster(titel, ...inhalt) {
      da();
      const d = E(
        'dialog',
        { 'aria-label': titel },
        E('h3', {}, titel),
        E(
          'button',
          { type: 'button', class: 'gp-zu', 'aria-label': T('Schließen'), onclick: () => d.close() },
          zeichen(ZU)
        ),
        ...inhalt.filter(Boolean)
      );
      d.addEventListener('close', () => {
        if (meld && d.contains(meld)) wurzel.append(meld);
        d.remove();
      });
      // (a click beside it closes it)
      d.addEventListener('click', e => e.target === d && d.close());
      wurzel.append(d);
      d.showModal();
      return d;
    }
    return { fenster, melde, still };
  }
  return { auf, E, knopf, zeichen };
})();
