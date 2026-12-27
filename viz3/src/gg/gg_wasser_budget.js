// ===================== natur-wasser: „Was darf es kosten?“ in the water line of the tool „Versorgung“ (GGWBUDGET) =====================
// Four levels, a slider, a sum typed in; one sentence with the range of prices, the hours, what it costs a year; what is in it; the next step and what it
// brings; „Was wäre, wenn …“: six cases worked out hour by hour; „Einbauen“ puts what is missing into the draft in one step. The sums: vs/vs_wasser_budget.js.
import { SAVE } from '../core/save.js';
import { VSWBUDGET as R } from '../vs/vs_wasser_budget.js';
import { GGVS } from './gg_versorgung.js';
export const GGWBUDGET = (() => {
  const KEY = SAVE.name('pav-vs-wasser-eur'),
    S = { auf: false, eur: null, wenn: false, was: false };
  try {
    const v = +localStorage.getItem(KEY);
    if (v > 0 && v < 1e5) S.eur = v;
  } catch (e) {} // eslint-disable-line no-empty
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    eur = v => Math.round(v).toLocaleString('de-DE') + ' €',
    ic = lv => `<i class="gg-wb-p lv${lv}" aria-label="${['geht', 'knapp', 'fehlt'][lv]}"></i>`;
  const grenzen = St => ({ min: 0, max: Math.max(500, Math.ceil((St[St.length - 1].eur * 1.05) / 50) * 50) });
  const merke = () => {
    try {
      localStorage.setItem(KEY, String(Math.round(S.eur)));
    } catch (e) {} // eslint-disable-line no-empty
  };
  // what the sum buys: everything under the slider
  function ergebnis(N, nu, St) {
    const F = R.fuer(S.eur, nu, N),
      s = St.find(q => q.i === F.i),
      offen = F.dinge.concat(F.extras).filter(q => !q.da),
      n = F.naechste;
    if (F.i < 0)
      return `<p>Dafür gibt es noch nichts, was allein etwas nützt. ${n ? `Mit ${eur(n.eur)} geht es los: ${esc(n.was)}.` : ''}</p>`;
    let h = s ? `<p><b>${s.name}</b>: ${esc(s.text)}.</p>` : '';
    h += offen.length
      ? `<p>${F.neu < F.eur ? 'Es fehlen noch' : 'Rechne mit'} <b>${eur(F.von)} bis ${eur(F.bis)}</b>${F.std ? ` und etwa ${F.std} Stunden eigene Arbeit. Mit Firma sind es rund ${eur(F.firma)}.` : '.'}</p>` +
        `<p class="gg-leise">${F.jahr ? `Danach ${eur(F.jahr)} im Jahr. ` : ''}In zehn Jahren zusammen etwa ${eur(F.zehn)}.</p>`
      : '<p>Das steht alles schon im Entwurf.</p>';
    const zeilen = [...new Map(F.dinge.map(d => [d.von, d])).values()]
      .map(d => ({
        name: d.name,
        da: F.dinge.filter(q => q.von === d.von).every(q => q.da),
        eur: F.dinge.filter(q => q.von === d.von).reduce((t, q) => t + q.eur, 0),
      })) // prettier-ignore
      .concat(F.extras);
    h += `<ul class="gg-wb-l">${zeilen.map(z => `<li${z.da ? ' class="da"' : ''}><span>${esc(z.name)}</span><b>${z.da ? 'steht' : eur(z.eur)}</b></li>`).join('')}</ul>`;
    if (F.dinge.some(d => !d.da))
      h += '<button type="button" class="gg-btn sm acc" data-vst="wasser" data-wb="ein">Einbauen</button>';
    if (n)
      h += `<button type="button" class="gg-wb-n" data-vst="wasser" data-wb="dazu" data-e="${n.eur}"><b>+ ${eur(n.plus)}</b><span>${esc(n.was)}<small>${esc(n.nutzen)}</small></span></button>`;
    h += `<button type="button" class="gg-wb-w" data-vst="wasser" data-wb="wenn" aria-expanded="${S.wenn}">Was wäre, wenn …</button>`;
    if (S.wenn)
      h += `<ul class="gg-wb-f">${R.wenn(F, nu, N)
        .map(w => `<li>${ic(w.lv)}<span><b>${esc(w.name)}</b>${esc(w.text)}</span></li>`)
        .join('')}</ul>`;
    return h;
  }
  function html(N, nu) {
    const St = R.stufen(nu, N),
      { min, max } = grenzen(St);
    if (S.eur == null) S.eur = St[0].eur;
    if (!S.auf)
      return `<button type="button" class="gg-wb-k" data-vst="wasser" data-wb="auf" aria-expanded="false">Was darf es kosten?<small>ab ${eur(St[0].eur)}</small></button>`;
    const F = R.fuer(S.eur, nu, N),
      gleich = new Set();
    return (
      '<div class="gg-wb"><button type="button" class="gg-wb-k" data-vst="wasser" data-wb="auf" aria-expanded="true">Was darf es kosten?<small>schließen</small></button>' +
      `<div class="gg-wb-s">${St.filter(s => !gleich.has(s.i) && gleich.add(s.i))
        .map(
          s =>
            `<button type="button" class="${s.i === F.i ? 'on' : ''}" data-vst="wasser" data-wb="stufe" data-e="${s.eur}" aria-pressed="${s.i === F.i}">${s.name}<small>${eur(s.eur)}${s.neu ? '' : ' · steht'}</small></button>`
        ) // prettier-ignore
        .join('')}</div>` +
      `<div class="gg-wb-r"><input type="range" data-vst="wasser" data-wb="regler" min="${min}" max="${max}" step="10" value="${Math.min(max, S.eur)}" aria-label="Budget für Wasser"><label><input type="text" inputmode="numeric" data-vst="wasser" data-wb="zahl" value="${Math.round(S.eur)}" aria-label="Budget in Euro"> €</label></div>` +
      `<div class="gg-wb-e">${ergebnis(N, nu, St)}</div>` +
      `<p class="gg-fein">Preise vom Dezember 2026, mit Steuer. Unten Angebote und Gebrauchtes, oben Versand, Verschnitt und Kleinteile (Annahme: 10 % weniger bis 25 % mehr). Eine Handwerkerstunde ist mit ${R.STUNDE} € angesetzt, ein Meter Leitung im Boden mit ${R.METER} €. Der Brunnen selbst ist nicht dabei, den gibt es schon.</p></div>`
    );
  }
  function klick(b, N, nu) {
    const k = b.dataset.wb;
    if (k === 'auf') S.auf = !S.auf;
    else if (k === 'wenn') S.wenn = !S.wenn;
    else if (k === 'stufe' || k === 'dazu') {
      S.eur = +b.dataset.e;
      merke();
    } else if (k === 'ein') {
      const F = R.fuer(S.eur, nu, N),
        s = R.stufen(nu, N).find(q => q.i === F.i);
      GGVS.setze(R.plan(F, N), s ? `Wasser: ${s.name}` : 'Wasser nach Budget');
    }
  }
  let zuletzt = '';
  function eingabe(t, N, nu, art) {
    let v = parseFloat(String(t.value).replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(v)) return;
    v = Math.max(0, Math.min(99999, v));
    S.eur = v;
    if (art === 'change') return merke();
    const w = t.closest('.gg-wb');
    if (!w) return;
    // while it is drawn: only what lies under the slider, and only when another step is reached
    const St = R.stufen(nu, N),
      i = R.fuer(v, nu, N).i;
    const z = w.querySelector(t.dataset.wb === 'regler' ? '[data-wb="zahl"]' : '[data-wb="regler"]');
    if (z) z.value = Math.round(v);
    if (zuletzt === i + '|' + S.wenn) return;
    zuletzt = i + '|' + S.wenn;
    w.querySelector('.gg-wb-e').innerHTML = ergebnis(N, nu, St);
    for (const b of w.querySelectorAll('[data-wb="stufe"]')) {
      const an = St.some(s => s.i === i && s.eur === +b.dataset.e);
      b.classList.toggle('on', an);
      b.setAttribute('aria-pressed', an);
    }
  }
  GGVS.teil('wasser', { html, klick, eingabe });
  return { S, html, ergebnis };
})();
window.GGWBUDGET = GGWBUDGET;
