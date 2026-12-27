// ===================== natur-strom 17: „Was darf es kosten?“ in the power line of the tool „Versorgung“ (GGSBUDGET) =====================
// The same picture as for the water (gg/gg_wasser_budget.js; its buttons carry data-sb, there data-wb): four levels, a slider, a sum typed in; how far it reaches month by month; the range of prices, one's own hours;
// what is in it, the next step; „Was wäre, wenn …“: six cases worked out hour by hour; „Einbauen“. The sums: vs/vs_strom_budget.js.
import { SAVE } from '../core/save.js';
import { VSSBUDGET as R } from '../vs/vs_strom_budget.js';
import { GGVS } from './gg_versorgung.js';
export const GGSBUDGET = (() => {
  const KEY = SAVE.name('pav-vs-strom-eur'),
    S = { auf: false, eur: null, wenn: false };
  try {
    const v = +localStorage.getItem(KEY);
    if (v > 0 && v < 1e5) S.eur = v;
  } catch (e) {} // eslint-disable-line no-empty
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    eur = v => Math.round(v).toLocaleString('de-DE') + ' €',
    proz = v => Math.round(v * 100) + ' %',
    preis = v => (v < 1 ? Math.round(v * 100) + ' Cent' : v.toFixed(2).replace('.', ',') + ' €'),
    de1 = v => String(v).replace('.', ','),
    ic = lv => `<i class="gg-wb-p lv${lv}" aria-label="${['geht', 'knapp', 'fehlt'][lv]}"></i>`,
    knopf = (k, x = '') => `type="button" data-vst="strom" data-sb="${k}"${x}`;
  const grenze = St => Math.max(500, Math.ceil((St[St.length - 1].eur * 1.05) / 50) * 50);
  const merke = () => {
    try {
      localStorage.setItem(KEY, String(Math.round(S.eur)));
    } catch (e) {} // eslint-disable-line no-empty
  };
  // twelve months in small, what is short in red
  const monate = B =>
    `<div class="vs-bm" role="img" aria-label="So viel vom Strom ist da: im Juli ${proz(B.juli)}, im dunkelsten Monat ${proz(B.dez)}">${B.monat
      .map(
        (v, m) =>
          `<i class="${v < 0.9 ? 'knapp' : ''}"><b style="height:${Math.max(2, Math.round(v * 34))}px"></b><em>${'JFMAMJJASOND'[m]}</em></i>`
      )
      .join('')}</div>`;
  const reicht = (B, H) =>
    (B.dez > 0.97
      ? 'Damit reicht der Strom das ganze Jahr.'
      : B.dez > 0.9
        ? `Damit reicht der Strom fast immer, im dunkelsten Monat zu ${proz(B.dez)}.`
        : B.juli > 0.9
          ? `Von Frühling bis Herbst reicht der Strom, im dunkelsten Monat zu ${proz(B.dez)}.`
          : `Im Juli reicht es für ${proz(B.juli)}, im dunkelsten Monat für ${proz(B.dez)}.`) +
    (H && H.dez < B.dez - 0.02 ? ` Heute sind es dort ${proz(H.dez)}.` : '');
  // what the sum buys: everything under the slider
  function ergebnis(N, nu, St) {
    const F = R.fuer(S.eur, nu, N),
      s = St.find(q => q.i === F.i),
      offen = F.dinge.concat(F.extras).filter(q => !q.da),
      n = F.naechste,
      B = R.bilanz(F, nu, N);
    let h = '';
    if (F.i < 0)
      h += `<p>Dafür gibt es noch nichts Neues. ${n ? `Mit ${eur(n.eur)} geht es los: ${esc(n.was)}.` : ''}</p>`;
    else if (s) h += `<p><b>${s.name}</b>: ${esc(s.text)}.</p>`;
    h += monate(B) + `<p>${reicht(B, F.i < 0 ? null : R.bilanz(R.stand(-1, nu, N), nu, N))}</p>`;
    if (F.i >= 0) {
      h += offen.length
        ? `<p>${F.neu < F.eur ? 'Es fehlen noch' : 'Rechne mit'} <b>${eur(F.von)} bis ${eur(F.bis)}</b>${F.std ? ` und etwa ${F.std} Stunden eigener Arbeit. Mit Firma sind es rund ${eur(F.firma)}.` : '.'}</p>` +
          `<p class="gg-leise">In zehn Jahren zusammen etwa ${eur(F.zehn)}${B.kwh > 20 ? `, das sind ${preis(F.zehn / (10 * B.kwh))} je verbrauchter Kilowattstunde` : ''}.</p>`
        : '<p>Das steht alles schon im Entwurf.</p>';
      const von = id => F.dinge.concat(F.extras).filter(q => q.von === id),
        zeilen = [...new Set(F.dinge.concat(F.extras).map(q => q.von))].map(id => {
          const L = von(id);
          return {
            name: R.LEITER.find(q => q.id === id).was,
            da: L.every(q => q.da),
            eur: L.reduce((t, q) => t + q.eur, 0),
          };
        });
      h += `<ul class="gg-wb-l">${zeilen.map(z => `<li${z.da ? ' class="da"' : ''}><span>${esc(z.name)}</span><b>${z.da ? 'steht' : eur(z.eur)}</b></li>`).join('')}</ul>`;
      if (offen.length) h += `<button ${knopf('ein')} class="gg-btn sm acc">Einbauen</button>`;
    }
    if (n)
      h += `<button ${knopf('dazu', ` data-e="${n.eur}"`)} class="gg-wb-n"><b>+ ${eur(n.plus)}</b><span>${esc(n.was)}<small>${esc(n.nutzen)}</small></span></button>`;
    h += `<button ${knopf('wenn', ` aria-expanded="${S.wenn}"`)} class="gg-wb-w">Was wäre, wenn …</button>`;
    if (S.wenn)
      h += `<ul class="vs-sb-f">${R.wenn(F, nu, N)
        .map(w => `<li>${ic(w.lv)}<span><b>${esc(w.name)}</b>${esc(w.text)}</span></li>`)
        .join('')}</ul>`;
    return h;
  }
  function html(N, nu) {
    const St = R.stufen(nu, N);
    if (S.eur == null) S.eur = St[0].eur;
    if (!S.auf)
      return `<button ${knopf('auf', ' aria-expanded="false"')} class="gg-wb-k">Was darf es kosten?<small>ab ${eur(St[0].eur)}</small></button>`;
    const F = R.fuer(S.eur, nu, N),
      max = grenze(St),
      gleich = new Set();
    return (
      `<div class="gg-wb strom"><button ${knopf('auf', ' aria-expanded="true"')} class="gg-wb-k">Was darf es kosten?<small>schließen</small></button>` +
      `<div class="gg-wb-s">${St.filter(s => !gleich.has(s.i) && gleich.add(s.i))
        .map(
          s =>
            `<button ${knopf('stufe', ` data-e="${s.eur}" aria-pressed="${s.i === F.i}"`)} class="${s.i === F.i ? 'on' : ''}">${s.name}<small>${eur(s.eur)}${s.neu ? '' : ' · steht'}</small></button>`
        )
        .join('')}</div>` +
      `<div class="gg-wb-r"><input type="range" data-vst="strom" data-sb="regler" min="0" max="${max}" step="10" value="${Math.min(max, S.eur)}" aria-label="Budget für Strom"><label><input type="text" inputmode="numeric" data-vst="strom" data-sb="zahl" value="${Math.round(S.eur)}" aria-label="Budget in Euro"> €</label></div>` +
      `<div class="vs-sb-e">${ergebnis(N, nu, St)}</div>` +
      `<p class="gg-fein">Zum Vergleich: Ein Anschluss ans Netz kostet laut <a href="${R.NETZ.url}" target="_blank" rel="noopener">Preisblatt 2026</a> ${eur(R.NETZ.bis30)} bis 30 Meter und ${eur(R.NETZ.bis50)} bis 50 Meter, dazu kommen Zählerschrank und Elektriker. Ob er im Garten erlaubt wird, sagt nur der Netzbetreiber. Aus dem Netz kostet eine Kilowattstunde im Schnitt <a href="${R.NETZ.ct.url}" target="_blank" rel="noopener">${de1(R.NETZ.ct.wert)} Cent</a>.</p>` +
      `<p class="gg-fein">Preise vom Dezember 2026, mit Steuer (Annahme: 10 % weniger bis 25 % mehr). Eine Handwerkerstunde ist mit ${R.STUNDE} € angesetzt, ein Meter Leitung im Boden mit ${R.METER} €. Was heute schon da ist, zählt mit.</p></div>`
    );
  }
  function klick(b, N, nu) {
    const k = b.dataset.sb;
    if (k === 'auf') S.auf = !S.auf;
    else if (k === 'wenn') S.wenn = !S.wenn;
    else if (k === 'stufe' || k === 'dazu') {
      S.eur = +b.dataset.e;
      merke();
    } else if (k === 'ein') {
      const F = R.fuer(S.eur, nu, N),
        s = R.stufen(nu, N).find(q => q.i === F.i);
      GGVS.setze(R.plan(F, N), s ? `Strom: ${s.name}` : 'Strom nach Budget');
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
      i = R.fuer(v, nu, N).i,
      z = w.querySelector(t.dataset.sb === 'regler' ? '[data-sb="zahl"]' : '[data-sb="regler"]');
    if (z) z.value = Math.round(v);
    if (zuletzt === i + '|' + S.wenn) return;
    zuletzt = i + '|' + S.wenn;
    w.querySelector('.vs-sb-e').innerHTML = ergebnis(N, nu, St);
    for (const b of w.querySelectorAll('[data-sb="stufe"]')) {
      const an = St.some(s => s.i === i && s.eur === +b.dataset.e);
      b.classList.toggle('on', an);
      b.setAttribute('aria-pressed', an);
    }
  }
  GGVS.teil('strom', { html, klick, eingabe });
  return { S, html, ergebnis };
})();
window.GGSBUDGET = GGSBUDGET;
