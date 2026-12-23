// ===================== natur-ordnung: „Was ist neu?“ (GGNEU) =====================
// Six pictures at the first start of the garden after a new version: what it is, one sentence, and a click leads there. Closed with a click, „Los geht’s“ or
// Esc it does not come again for this version; it stays at hand in „Werkzeuge“ and in the search. Who has never planned anything here sees the same six things
// as a welcome. For the next version: VERSION and NEU below – nothing else.
//   GGNEU.zeige()   open it      GGNEU.zu()   close it
// Not in tests (webdriver) unless the address says ?neu. Nothing runs, no picture is loaded before it opens.
import { $, BASE, QS, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { SAVE } from '../core/save.js';
import { GGSZBILD } from './gg_szenen_bild.js';
export const GGNEU = (() => {
  const VERSION = 'V23b';
  const regal = (id, gruppe) => GG => GG.bibliothek.zeige(id, gruppe);
  // name, one sentence, a picture that is there anyway (of a card or a corner), where a click leads
  const NEU = [
    {
      name: 'Fertige Gärten',
      satz: 'Ein ganzer Garten mit einem Klick, bei Tag und am Abend',
      bild: () => {
        const g = window.GGFERTIG && window.GGFERTIG.liste.find(q => q.bild);
        return g ? `${BASE}gaerten/${g.id}-abend.jpg` : GGSZBILD.url('abendbank', 'abend');
      },
      hin: regal('gaerten'),
    },
    {
      name: 'Fertige Ecken',
      satz: 'Feuerplatz, Leseecke, Laternenweg: wählen und hinsetzen',
      bild: () => GGSZBILD.url('feuerplatz', 'abend'),
      hin: regal('ecken'),
    },
    {
      name: 'Wege und Beete zeichnen',
      satz: 'Mit gedrückter Maus ziehen, die Bögen kommen von selbst',
      bild: () => GGSZBILD.url('laternenweg', 'tag'),
      hin: regal('wege'), // (all its groups: ways, beds, lawns, water, fences – the shelf and its first group have the same name)
    },
    {
      name: 'Licht am Abend',
      satz: 'Lichterketten, Laternen, Fackeln und Feuer',
      bild: () => GGSZBILD.url('kerzentisch', 'abend'),
      hin: regal('dinge', 'Licht'),
    },
    {
      name: 'Die Seele baumeln lassen',
      satz: 'In die Hängematte legen, im Buch blättern, Musik hören',
      bild: () => GGSZBILD.url('haengematte', 'tag'),
      hin: GG => GG.tue('verweilen'),
    },
    {
      name: 'Bauen mit Budget und Helfern',
      satz: 'Wie viel es kosten darf, und wie viele mitbauen',
      bild: () => BASE + 'gbau/neu/budget.jpg', // (the arbour in its four levels, viz3/extra/natur-ordnung)
      hin: regal('bauten', 'Häuser'),
    },
  ];
  const KEY = 'pav-gg-neu-v1',
    ok = v => v === null || (!!v && v.v === 1 && typeof v.n === 'string' && v.n.length <= 12);
  if (!SAVE.keys().some(k => k.key === KEY))
    SAVE.key(KEY, { owner: 'Garten gestalten: „Was ist neu?“ gesehen', kind: 'json', def: null, check: ok });
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const lies = k => {
    try {
      return SAVE.get(k);
    } catch (e) {
      return null;
    }
  };
  let el = null,
    offen = false;
  function zu() {
    if (!offen) return false;
    offen = false;
    el.hidden = true;
    el.innerHTML = '';
    return true;
  }
  function zeige() {
    if (!el) {
      el = document.createElement('div');
      el.id = 'ggneu';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'ggneu-t');
      (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
      // what happens here stays here
      for (const k of ['pointerdown', 'pointerup', 'mousedown', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
        el.addEventListener(k, e => e.stopPropagation(), { passive: true });
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-neu]');
        if (!b && e.target !== el) return;
        zu();
        const n = b && NEU[+b.dataset.neu],
          GG = window.GG;
        if (!n || !GG || !GG.on) return;
        try {
          n.hin(GG);
        } catch (er) {
          console.error('GGNEU', er);
        }
      });
    }
    const da = !!(lies('pav-gbau-v1') || lies('pav-gplan-v1'));
    el.innerHTML =
      `<div class="gg-neu-k"><header><h3 id="ggneu-t">${da ? 'Was ist neu?' : 'Willkommen im Garten'}</h3><span class="gg-leise">${da ? 'Ein Klick führt hin.' : 'So kannst du anfangen – ein Klick führt hin.'}</span></header><div class="gg-neu-g">` +
      NEU.map((n, i) => {
        let u = '';
        try {
          u = n.bild() || '';
        } catch (e) {}
        return `<button type="button" class="gg-neu-e" data-neu="${i}">${u ? `<img src="${esc(u)}" alt="">` : ''}<b>${esc(n.name)}</b><small>${esc(n.satz)}</small></button>`;
      }).join('') +
      '</div><footer><span class="gg-leise">Später unter „Werkzeuge“.</span><button type="button" class="gg-btn pri" data-neu="x">Los geht’s</button></footer></div>';
    el.hidden = false;
    offen = true;
    try {
      SAVE.set(KEY, { v: 1, n: VERSION });
    } catch (e) {}
    const b = el.querySelector('[data-neu="x"]');
    if (b) b.focus({ preventScroll: true });
    return true;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    GG.taste('escape', () => zu(), { wenn: () => offen });
    const gesehen = () => ((lies(KEY) || {}).n || '') === VERSION;
    const los = () => {
      if (gesehen() || (navigator.webdriver && !QS.has('neu'))) return;
      // when the opening flight is over and the pictures of the library are known
      let n = 0;
      const t = setInterval(() => {
        if (!GG.on || ++n > 60) return clearInterval(t);
        if (document.body.dataset.ggFlug || !(window.GBBILD && window.GBBILD.url('bau', 'laube'))) return;
        clearInterval(t);
        if (!gesehen()) zeige();
      }, 400);
    };
    KERN.on('gg:modus', d => (d && d.on ? los() : zu()));
    if (GG.on) los();
  });
  return {
    zeige,
    zu,
    VERSION,
    NEU,
    get offen() {
      return offen;
    },
  };
})();
window.GGNEU = GGNEU;
