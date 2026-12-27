// stand-in for gg/gg_teilen.js: a garden is shared whole, with its ground, its trees and its neighbours (grund/ablage/teilen_fenster.js) – a draft by itself would open in a garden
// the other one does not have. The page says how: window.PLANER_TEILEN (planer/laden.js)
export const GGTEILEN = {
  gast: false,
  html: () =>
    '<h4>Teilen</h4><div class="gg-akt"><button type="button" class="gg-btn pri" data-akt="teilen">Garten teilen …</button></div>' +
    '<p class="gg-fein">Als Link oder als Datei: das Grundstück mit allem, was darauf steht, und mit allen Entwürfen.</p>',
  klick: () => window.PLANER_TEILEN && window.PLANER_TEILEN(),
};
window.GGTEILEN = GGTEILEN;
