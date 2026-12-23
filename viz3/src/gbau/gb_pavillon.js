// ===================== the pavilion in the garden mode (GBPAV) – Falko, 2.12.2026: „Gartenplaner, wo auch dazu gehört, dass dieser Turm in
// der Mitte entsteht“ =====================
// The tab „Pavillon“ of the mode „Garten planen“ (gbau/gb_modus.js renders it into its panel): the construction phase from today's
// garage to the finished house (in steps of a building section or phase by phase, with work, material and cost of the phase), the variant
// (ladder or tower), the façade and the furnishing (their own panels, which take the panel's place while open), the garden buildings' style,
// and the rooms to look into. Only what the model already has – collected in one place instead of five menu entries.
import { $ } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { PHASE, setPhase } from '../game/walkable.js';
import { go } from '../game/player.js';
import { PHASES } from '../pavilion/phases.js';
import { setVariant } from '../pavilion/variant.js';

export const GBPAV = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const eur = v => (Math.round(v / 100) * 100).toLocaleString('de-DE') + ' €';
  const VAR = {
    B: [
      'Leiter',
      'Kein Treppenturm: eine steile Leitertreppe aus Eiche durch die Bodenluke, eine zweite zur Dachluke.',
    ],
    A: ['Turm', 'Ein Wendeltreppenturm an der Ostseite, oben ein verglaster Turmkopf auf der Dachterrasse.'],
  };
  const ROOMS = [
    ['eingang', 'Vor der Tür'],
    ['bibliothek', 'Bibliothek'],
    ['arbeitsraum', 'Arbeitsraum'],
    ['lounge', 'Lounge'],
    ['dach', 'Dachterrasse'],
  ];
  // the building sections: the last phase of each group („Erdgeschoss“ = the ground floor done)
  function sections() {
    const out = [['Heute', 0]];
    PHASES.forEach((p, i) => {
      if (!i) return;
      const last = out[out.length - 1];
      if (last[2] === p.grp) last[1] = i;
      else out.push([p.grp, i, p.grp]);
    });
    return out;
  }
  const variant = () => document.body.dataset.variant || window.VARIANT || 'B';
  function html() {
    const p = PHASES[PHASE] || PHASES[0],
      n = PHASES.length - 1,
      upK = PHASES.slice(0, PHASE + 1).reduce((s, q) => s + (q.kauf || 0), 0),
      upE = PHASES.slice(0, PHASE + 1).reduce((s, q) => s + (q.eigen || 0), 0),
      allK = PHASES.reduce((s, q) => s + (q.kauf || 0), 0),
      allE = PHASES.reduce((s, q) => s + (q.eigen || 0), 0),
      v = variant();
    let h =
      '<p class="gb-hint">Das Aussichtshaus auf der alten Garagenplatte: unten die Bibliothek mit Ofen, oben das Arbeitszimmer, darüber die Dachterrasse. Nur eine Idee zur Inspiration: Hier siehst du es von heute bis fertig wachsen.</p>';
    h += '<h4>Bauphase</h4>';
    h += `<div class="gb-ph"><button type="button" data-pav="prev" aria-label="Eine Phase zurück" ${PHASE ? '' : 'disabled'}>◀</button><input type="range" data-pav="ph" min="0" max="${n}" step="1" value="${PHASE}" aria-label="Bauphase"><button type="button" data-pav="next" aria-label="Eine Phase weiter" ${PHASE < n ? '' : 'disabled'}>▶</button></div>`;
    h += `<p class="gb-facts"><b>${PHASE}. ${esc(p.name)}</b> · ${esc(p.short || '')}${p.days && p.days !== '–' ? ' · etwa ' + esc(p.days) + ' zu zweit' : ''}</p>`;
    h +=
      '<div class="gb-chips gb-sec">' +
      sections()
        .map(
          ([name, i]) =>
            `<button type="button" data-pav="go" data-i="${i}" aria-pressed="${i === PHASE}" title="${esc(name === 'Heute' ? 'Der Garten wie heute: die alte Blechgarage auf der Platte' : name === 'Fertig' ? 'Der Pavillon fertig und eingerichtet' : name + ' fertig (bis Phase ' + i + ')')}">${esc(name)}</button>`
        )
        .join('') +
      '</div>';
    h += `<p class="gb-cost">Bis hierher etwa ${eur(upK)} gekauft, ${eur(upE)} mit eigenem Holz · ganz fertig ${eur(allK)} bzw. ${eur(allE)}</p>`;
    h +=
      '<div class="gb-chips"><button type="button" data-pav="info">Bauweise, Material und Kosten dieser Phase</button></div>';
    h += '<h4>Variante</h4><div class="gb-chips">';
    for (const k of ['B', 'A'])
      h += `<button type="button" data-pav="var" data-v="${k}" aria-pressed="${v === k}">${VAR[k][0]}</button>`;
    h += `</div><p class="gb-hint">${esc(VAR[v][1])}</p>`;
    h += '<h4>Aussehen</h4><div class="gb-chips">';
    h +=
      '<button type="button" data-pav="panel" data-id="facbtn" title="Holz, Farbe und Dach der Fassade">Fassade</button>';
    h +=
      '<button type="button" data-pav="panel" data-id="intbtn" title="Einrichtungsstil, Böden, Wände und Möbel">Einrichtung</button>';
    h +=
      '<button type="button" data-pav="panel" data-id="stilmenubtn" title="Bungalow, Atelier und Wohnwagen: Stil, Farben, Möbel">Gartengebäude einrichten</button>';
    h += '</div>';
    h += '<h4>Hineinschauen</h4><div class="gb-chips">';
    for (const [s, name] of ROOMS) h += `<button type="button" data-pav="room" data-s="${s}">${esc(name)}</button>`;
    h += '</div><p class="gb-hint">Zurück: unten „Vogelblick“ oder „Plan“.</p>';
    return h;
  }
  // a panel of the pavilion (façade, furnishing, garden buildings) takes the place of the mode's panel while it is open
  let watch = null;
  function openPanel(id, el) {
    const b = $(id);
    if (!b) return;
    if (b.getAttribute('aria-pressed') !== 'true') b.click();
    const box = id === 'facbtn' ? $('facade') : id === 'intbtn' ? $('interior') : null;
    if (!box || box.hidden) return; // the garden buildings' style opens its own way
    if (el) el.dataset.away = '1';
    if (watch) watch.disconnect();
    const back = () => {
      if (!box.hidden && box.isConnected) return;
      if (watch) watch.disconnect();
      watch = null;
      if (el) delete el.dataset.away;
    };
    watch = new MutationObserver(back);
    watch.observe(box, { attributes: true, attributeFilter: ['hidden'] });
  }
  // a click in the tab; true when it was ours
  function click(t, el, rerender) {
    const a = t.dataset.pav;
    if (!a) return false;
    if (a === 'prev') setPhase(PHASE - 1);
    else if (a === 'next') setPhase(PHASE + 1);
    else if (a === 'go') setPhase(+t.dataset.i);
    else if (a === 'info') {
      const ib = $('ph-info');
      if (ib) ib.click();
    } else if (a === 'var') setVariant(t.dataset.v);
    else if (a === 'panel') openPanel(t.dataset.id, el);
    else if (a === 'room') {
      go(t.dataset.s);
      KERN.emit('gbpav:room', { name: t.dataset.s });
    }
    markDirty(true);
    rerender();
    return true;
  }
  function input(t, rerender) {
    if (t.dataset.pav !== 'ph') return false;
    setPhase(+t.value);
    markDirty(true);
    rerender(true);
    return true;
  }
  return { html, click, input, sections };
})();
window.GBPAV = GBPAV;
