// planer: „Womit möchtest du anfangen?“ – the gardens to begin with, beside the plan of one's plot while it loads for the first time (LADEWAHL, …/planer/garten.html).
// The 3D garden takes its time (docs/planer/tempo.md). Until then there is something to choose: the photos of the templates, in a panel that stands where the library of the garden will
// stand – below the drawing on a phone. What was marked is offered by the card of the first moment (src/grund/pruefer/ankunft.js) with one click: window.PLANER_WAHL, the id of a template.
//   LADEWAHL.auf(el, paket)   the panel in el, when this garden has nothing in it yet and is opened for the first time → what it takes from the drawing: { links, unten } in px
//   LADEWAHL.LISTE            [[id, name, what is in it]]: the templates for every plot, as in src/entwurf/entwurf_vorlagen.js (test/unit/planer_ladewahl.test.mjs holds both together).
//                             Here as words of their own: the engine that draws them is a thousand times as heavy as this page
import { GBFORM } from '../src/gbau/gb_form.js';
import { T } from '../src/grund/grund_text.js';
import { SCHAUREIN } from './schau_rein.js';
export const LADEWAHL = (() => {
  const LISTE = [
    ['naturgarten', 'Naturgarten', 'Teich, Blumenwiese, Bienen, Wildhecke'],
    ['familiengarten', 'Familiengarten', 'Spielwiese, Schaukel, Naschbeeren, Feuer'],
    ['waldgarten', 'Waldgarten', 'Lichtung, essbare Inseln, Beeren, Nüsse'],
    ['abendgarten', 'Abendgarten', 'Laternen, Feuer, weiße Blüten, Sterne'],
    ['selbstversorger', 'Selbstversorger', 'Gemüse, Obst, Gewächshaus, Kompost'],
    ['modern', 'Modern', 'Rasen, Gräser, klare Kanten'],
    ['rosengarten', 'Rosengarten', 'Rosenbogen, Lavendel, Kräuter, Duft'],
    ['mediterran', 'Mediterran', 'Kies, Lavendel, warme Mauer, Boule'],
    ['haengematte', 'Hängemattengarten', 'Hängematte, Lesesessel, hohes Gras'],
    ['japanisch', 'Japanisch', 'Wasser, Kies, Ahorn, Stille'],
    ['bauerngarten', 'Bauerngarten', 'Gerader Weg, Gemüse, Stauden, Obst'],
    ['wassergarten', 'Wassergarten', 'Teich, Steg, Plätze am Wasser'],
    ['tafelgarten', 'Tafelgarten', 'Lange Tafel, Grill, Lichter, Schnittblumen'],
    ['landhaus', 'Landhausgarten', 'Großer Rasen, Staudenbeete, Rosenbogen'],
    ['skandinavisch', 'Skandinavisch', 'Holzdeck, Sauna, Birken, Feuer'],
  ];
  // on a small plot what needs little room comes first
  const KLEIN = ['modern', 'abendgarten', 'rosengarten', 'mediterran', 'japanisch', 'haengematte'];
  const reihe = m2 => (m2 >= 320 ? LISTE : [...LISTE].sort((a, b) => rang(a[0]) - rang(b[0]))),
    rang = id => KLEIN.indexOf(id) + 1 || 99;
  const BREIT = 720, // px: from here on the library of the garden stands at the left edge as well
    LINKS = 332,
    UNTEN = 188;
  const STIL = `
#lb-wahl{position:absolute;z-index:2;box-sizing:border-box;display:flex;flex-direction:column;color:var(--ink);font:400 13px/1.4 var(--f-body);text-align:left}
#lb-wahl h2{margin:0;font:600 17px/1.3 var(--f-body);text-wrap:balance}
#lb-wahl p{margin:3px 0 10px;color:var(--muted)}
#lb-wahl button{position:relative;display:flex;flex-direction:column;justify-content:flex-start;padding:0 0 9px;overflow:hidden;text-align:left;border:1px solid var(--line);border-radius:12px;background:var(--plate);color:inherit;font:inherit;line-height:1.35;cursor:pointer;-webkit-tap-highlight-color:transparent}
#lb-wahl button img{position:static;display:block;width:100%;height:auto;aspect-ratio:5/3;object-fit:cover;object-position:50% 50%;-webkit-mask-image:none;mask-image:none;background:var(--line)}
#lb-wahl button :is(b,small){display:block;margin:0 10px}
#lb-wahl button b{margin-top:7px;font-weight:600;font-size:14px}
#lb-wahl button small{color:var(--muted);font-size:12.5px}
#lb-wahl button[aria-pressed=true]{box-shadow:0 0 0 2.5px #4d7340;border-color:#4d7340}
#lb-wahl button i{position:absolute;top:8px;right:8px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#4d7340;color:#fff;font:600 15px/1 system-ui,sans-serif;opacity:0}
#lb-wahl button[aria-pressed=true] i{opacity:1}
#lb-wahl button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
@media (min-width:${BREIT}px){
#lb-wahl{left:12px;top:15px;bottom:14px;width:320px;padding:14px 0 0;border:1px solid var(--line);border-radius:16px;background:var(--paper);box-shadow:0 8px 26px rgb(0 0 0/.12);overflow:hidden}
#lb-wahl :is(h2,p){padding:0 14px}
#lb-wahl .lw-liste{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:max-content;gap:10px;align-content:start;padding:3px 13px 14px;scrollbar-width:thin}
#ladebild:has(>#lb-wahl) .lb-unten{left:calc(50% + ${LINKS / 2}px);width:min(560px,calc(100% - ${LINKS + 60}px))}
}
@media (max-width:${BREIT - 1}px){
#lb-wahl{left:0;right:0;bottom:calc(106px + env(safe-area-inset-bottom,0px))}
#lb-wahl :is(h2,p){padding:0 16px}
#lb-wahl .lw-liste{display:flex;gap:10px;overflow-x:auto;padding:3px 16px 6px;scroll-snap-type:x proximity;scrollbar-width:none}
#lb-wahl .lw-liste::-webkit-scrollbar{display:none}
#lb-wahl button{flex:none;width:138px;scroll-snap-align:start;scroll-margin-left:16px}
#lb-wahl button small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
@media (max-height:379px),(max-height:480px) and (max-width:${BREIT - 1}px){#lb-wahl{display:none}}`;
  const E = (was, o, ...kinder) => {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v); // prettier-ignore
    e.append(...kinder);
    return e;
  };
  // the first visit: the card of the first moment has not been shown here yet
  const erstmals = () => {
    try {
      return !localStorage.getItem(window.PAV_RAUM + '-ankunft-v1');
    } catch (e) {
      return false;
    }
  };
  function auf(el, p) {
    // (a phone held across: the show makes room for it beside its film, schau.js)
    const quer = SCHAUREIN.lage(innerWidth, innerHeight, matchMedia('(pointer: coarse)').matches) === 'quer',
      frei =
        window.PLANER_GAST ||
        (!quer && innerHeight < (innerWidth < BREIT ? 480 : 380)) ||
        !erstmals() ||
        (p.entwurf && p.entwurf.stand);
    if (frei || (navigator.webdriver && !/[?&]neu\b/.test(location.search))) return { links: 0, unten: 0 };
    document.head.append(E('style', { id: 'lb-wahl-stil' }, STIL));
    const breit = innerWidth >= BREIT && !quer;
    const satz = E('p', { 'aria-live': 'polite' }, T('Such dir etwas aus, während dein Garten geladen wird.')),
      liste = E('div', { class: 'lw-liste' });
    for (const [id, name, was] of reihe(GBFORM.inhalt(p.grenze)))
      liste.append(
        E(
          'button',
          { type: 'button', 'aria-pressed': 'false', 'data-id': id, onclick: () => waehle(id) },
          E('img', { src: `beispiele/bilder/v-${id}-tag.webp`, alt: '', loading: 'lazy', decoding: 'async', width: 240, height: 144 }), // prettier-ignore
          E('b', {}, T(name)),
          E('small', {}, breit ? T(was) : T(was).split(', ').slice(0, 2).join(', ')), // (what one line holds)
          E('i', { 'aria-hidden': 'true' }, '✓')
        )
      );
    function waehle(id) {
      const neu = window.PLANER_WAHL === id ? '' : id;
      window.PLANER_WAHL = neu;
      for (const b of liste.children) b.setAttribute('aria-pressed', String(b.dataset.id === neu));
      satz.textContent = neu
        ? T('{name} ist vorgemerkt.', { name: T(LISTE.find(v => v[0] === neu)[1]) })
        : T('Such dir etwas aus, während dein Garten geladen wird.');
    }
    el.append(E('section', { id: 'lb-wahl', 'aria-labelledby': 'lw-titel' }, E('h2', { id: 'lw-titel' }, T('Womit möchtest du anfangen?')), satz, liste)); // prettier-ignore
    return breit ? { links: LINKS, unten: 0 } : { links: 0, unten: quer ? 0 : UNTEN };
  }
  return { LISTE, reihe, auf };
})();
