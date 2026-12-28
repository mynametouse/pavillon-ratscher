// ===================== planer: whose data a garden stands on (QUELLENTAFEL) =====================
// Every licence wants its giver named where the data is seen. The line at the lower edge of the 3D garden (luftboden.js) names the border and the photo; its button „Quellen“ opens the whole
// list here: the packet's own (karte/herkunft.js liste), the photo of the land round it and the far landscape.
//   QUELLENTAFEL.liste() → as HERKUNFT.liste        .knopf() → html for the line, '' without a source        .auf(true | false)        .mehr = () => [sources only the running garden knows]
import { T } from '../grund_text.js';
import { HERKUNFT } from '../karte/herkunft.js';
import { stil } from '../karte/stil.js';
export const QUELLENTAFEL = (() => {
  const Q = { mehr: () => [] },
    esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`),
    liste = () =>
      HERKUNFT.liste([...((window.GRUNDSTUECK || {}).quellen || []), ...Q.mehr(), ...((window.FERNE && window.FERNE.quellen) || [])]); // prettier-ignore
  let el = null,
    offen = false,
    taste = false;
  const zeile = q =>
    `<li><b>${esc(q.was.join(' · '))}</b><span>${[
      esc(q.von),
      esc(q.lizenz),
      q.stand && esc(T('Stand {stand}', { stand: q.stand })),
      q.link && `<a href="${esc(q.link)}" target="_blank" rel="noopener noreferrer">${esc(q.wo)}</a>`,
    ]
      .filter(Boolean)
      .join(' · ')}</span></li>`;
  function auf(v) {
    const wo = document.getElementById('geoattr');
    if (!v || !wo) {
      const drin = offen && el.contains(document.activeElement);
      offen = false;
      if (el) el.hidden = true;
      if (drin && wo) (wo.querySelector('[data-quellen]') || wo).focus();
      return;
    }
    if (!el) {
      stil('quellen', STIL);
      el = document.createElement('div');
      el.id = 'gpquellen';
      el.className = 'gg-pan';
      el.tabIndex = -1;
      el.setAttribute('role', 'dialog');
      wo.after(el);
      el.addEventListener('click', e => e.target.closest('button') && auf(false));
    }
    if (!taste && window.GG && window.GG.taste) {
      window.GG.taste('Escape', () => (auf(false), true), { wenn: () => offen });
      taste = true;
    }
    el.setAttribute('aria-label', T('Woher die Daten kommen'));
    el.innerHTML = `<h4>${T('Woher die Daten kommen')}</h4><button type="button" class="gg-sq sm" aria-label="${T('Schließen')}">×</button><ul>${liste().map(zeile).join('')}</ul><p>${T('Alles ist für den 3D-Garten bearbeitet.')}</p>`; // prettier-ignore
    el.hidden = false;
    offen = true;
    el.focus();
  }
  document.addEventListener('click', e => e.target.closest && e.target.closest('[data-quellen]') && auf(!offen));
  document.addEventListener(
    'pointerdown',
    e => offen && !el.contains(e.target) && !(e.target.closest && e.target.closest('[data-quellen]')) && auf(false),
    true
  );
  const STIL = `#gpquellen{position:absolute;z-index:9;left:8px;bottom:19px;box-sizing:border-box;width:min(560px,calc(100% - 16px));max-height:calc(100% - 96px);overflow-y:auto;overscroll-behavior:contain;padding:14px;outline:0;background:var(--paper)}
:is(#gpquellen[hidden],body:not([data-gg="1"]) #gpquellen){display:none}
#gpquellen h4{margin:0 34px 8px 0;font:700 14px/1.2 var(--f-display)}
#gpquellen .gg-sq{position:absolute;top:9px;right:10px}
#gpquellen ul{list-style:none;margin:0;padding:0}
#gpquellen li{padding:7px 0;border-top:1px solid var(--line)}
#gpquellen li b{display:block;font-weight:600}
#gpquellen :is(li span,p){color:var(--muted);font-size:12px;line-height:1.4}
#gpquellen p{margin:0;padding-top:8px;border-top:1px solid var(--line)}
#gpquellen a{color:inherit;text-underline-offset:2px}`;
  return Object.assign(Q, {
    liste,
    auf,
    knopf: () => (liste().length ? `<button type="button" data-quellen>${T('Quellen')}</button>` : ''),
  });
})();
window.QUELLENTAFEL = QUELLENTAFEL;
