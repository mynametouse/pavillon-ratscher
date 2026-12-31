// ===================== v26-praxis: „Arbeiten“ in „Gartenjahr“ – what there is to do in which month (GGARBEITEN) =====================
// The middle tab between „Blüte“ and „Ernte“, a sheet at the bottom like its neighbours. Nothing here is counted anew: what the garden as a whole asks for
// comes from gg/gg_wochenende_rein.js (GARTEN), what the planned plants ask for from gplan/gp_kalender.js (it stood in „Plan & Listen“ before).
// „In meinen Kalender“ gives the whole year to one's own calendar, which reminds every month (gplan/gp_kalender_datei.js).
//   GGARBEITEN.zeige(on)   GGARBEITEN.monat(1 … 12)   GGARBEITEN.an   GGARBEITEN.datei() → the calendar file as text
import { stage } from '../core/head.js';
import { toast } from '../audio/audio.js';
import { KERN } from '../core/kern.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPKALENDER } from '../gplan/gp_kalender.js';
import { GPKALDATEI } from '../gplan/gp_kalender_datei.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GGORD } from './gg_ordnung.js';
import { GGWOREIN } from './gg_wochenende_rein.js';
export const GGARBEITEN = (() => {
  const U = { an: false, el: null, m: 0, t: 0 };
  const KURZ = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.error('GGARBEITEN', e);
      return d;
    }
  };
  // 20 Min., 1½ Std.
  function dauer(min) {
    if (min < 60) return `${min} Min.`;
    const h = Math.round(min / 30) / 2;
    return `${Math.floor(h)}${h % 1 ? '½' : ''} Std.`;
  }
  const imJahr = m => GGWOREIN.GARTEN[m] || [],
    plan = () => safe(() => (GPLAN.entries ? GPLAN.entries() : []), []),
    pflanzen = (E, m) => safe(() => GPKALENDER.monat(E, m), null) || { pflanzen: [], pflegen: [], ernten: [], schuetzen: [] }; // prettier-ignore
  // (in the planner for any garden the page may speak English, and the garden has a name of its own)
  function datei() {
    const E = plan(),
      P = window.GRUNDSTUECK || { id: 'ratscher', name: 'Unser Garten' };
    return GPKALDATEI.ics({
      monat: m => ({ garten: imJahr(m), ...pflanzen(E, m) }),
      dauer,
      name: P.name,
      id: P.id,
      sage: t => (window.SPRACHE ? window.SPRACHE.u(t) : t),
    });
  }
  function sichere() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([datei()], { type: 'text/calendar;charset=utf-8' }));
    a.download = 'gartenjahr.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    toast('Öffne die Datei: Dein Kalender nimmt die Arbeiten auf und erinnert am ersten Samstag im Monat.', 8000);
  }
  function html() {
    const m = U.m,
      L = imJahr(m),
      E = plan(),
      R = pflanzen(E, m),
      zeile = z => `<li><b>${esc(z.name)}</b>${z.n > 1 ? ' ×' + z.n : ''}${z.text ? ': ' + esc(z.text) : ''}</li>`,
      spalte = (name, h, leer) =>
        `<div class="gg-er-t"><h5>${name}</h5><div class="gg-er-l">${h ? `<ul>${h}</ul>` : `<p class="gg-leise">${leer}</p>`}</div></div>`,
      min = L.reduce((s, q) => s + q[1], 0),
      n = R.pflanzen.length + R.pflegen.length + R.ernten.length + R.schuetzen.length;
    let h = GGORD.kopf(
      'arbeiten',
      'data-arb="zu"',
      `<span class="gg-kopf-s">${M.monthName(m)}: ${L.length ? `rund ${dauer(min)} im Garten` : 'der Garten ruht'}${n ? `, dazu ${n === 1 ? 'eine Arbeit' : n + ' Arbeiten'} an deinen Pflanzen` : ''}</span><button type="button" class="gg-btn sm" data-arb="datei" title="Als Kalenderdatei fürs Handy oder den Rechner: erinnert jeden Monat">In meinen Kalender</button>`
    );
    h += `<div class="gg-arb-m" role="group" aria-label="Monat">${KURZ.map((k, i) => `<button type="button" class="gg-chip sm${i + 1 === m ? ' on' : ''}" aria-pressed="${i + 1 === m}" data-kalmon="${i + 1}">${k}</button>`).join('')}</div>`;
    h += '<div class="gg-er-sp gg-arb-sp">';
    h += spalte(
      'Rund um den Garten',
      L.map(q => `<li>${esc(q[0])} <small>${dauer(q[1])}</small></li>`).join(''),
      'Nichts zu tun.'
    );
    const hat = E.length > 0,
      nichts = hat ? 'Nichts in diesem Monat.' : 'Sobald Pflanzen im Entwurf stehen, steht es hier.';
    h += spalte('Pflanzen', R.pflanzen.map(zeile).join(''), nichts);
    h += spalte('Pflegen', R.pflegen.map(zeile).join(''), nichts);
    h += spalte(
      'Ernten und schützen',
      R.ernten.map(zeile).join('') +
        R.schuetzen.map(z => `<li><b>${esc(z.name)}</b>${z.n > 1 ? ' ×' + z.n : ''}: Frostschutz${z.text ? ', ' + esc(z.text) : ''}</li>`).join(''), // prettier-ignore
      nichts
    );
    return h + '</div>';
  }
  function mache() {
    const el = document.createElement('section');
    el.id = 'ggarbeiten';
    el.className = 'gg-pan gg-er';
    el.hidden = true;
    el.setAttribute('aria-label', GGORD.werkzeug('arbeiten').voll);
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.arb === 'zu') zeige(false);
      else if (b.dataset.arb === 'datei') sichere();
      else if (b.dataset.kalmon) monat(+b.dataset.kalmon);
      if (e.detail > 0 && document.activeElement === b) b.blur();
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    return (U.el = el);
  }
  function render() {
    if (!U.an || !U.el) return;
    U.el.hidden = false;
    U.el.innerHTML = safe(html, '');
    // (the lever of the views stands above the sheet)
    document.body.style.setProperty('--gg-bl-h', U.el.offsetHeight + 'px');
  }
  function neu() {
    if (!U.an) return;
    clearTimeout(U.t);
    U.t = setTimeout(render, 120);
  }
  function monat(m) {
    if (m >= 1 && m <= 12) U.m = m;
    render();
    return U.m;
  }
  function zeige(v) {
    v = v === undefined ? !U.an : !!v;
    if (v === U.an) return U.an;
    U.an = v;
    if (v) {
      if (!U.el) mache();
      if (!U.m) U.m = Math.round(safe(() => GPLAN.seasonMonth(), 0)) || new Date().getMonth() + 1;
      document.body.dataset.ggarbeiten = '1';
      if (!GPLAN.ready && GPLAN.loadData) safe(() => GPLAN.loadData().then(neu));
      render();
    } else {
      clearTimeout(U.t);
      U.el.hidden = true;
      delete document.body.dataset.ggarbeiten;
      document.body.style.removeProperty('--gg-bl-h');
    }
    const G = window.GG;
    if (G && G.neu) G.neu();
    return U.an;
  }
  for (const k of ['gplan:geaendert', 'gplan:daten', 'gbau:entwurf', 'phase']) KERN.on(k, neu);
  KERN.on('gg:modus', d => {
    if (d && d.on) return;
    zeige(false);
    U.m = 0;
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.werkzeug)
      GG.werkzeug({ id: 'arbeiten', name: 'Arbeiten', order: 22, an: () => U.an, schalte: v => zeige(v) });
    if (GG.melde)
      GG.melde({
        id: 'ggarbeiten',
        name: GGORD.werkzeug('arbeiten').voll,
        platz: 'unten',
        el: () => U.el,
        offen: () => U.an,
        zu: () => zeige(false),
      });
  });
  return {
    zeige,
    monat,
    dauer,
    datei,
    get an() {
      return U.an;
    },
    zustand: () => ({ an: U.an, m: U.m }),
  };
})();
window.GGARBEITEN = GGARBEITEN;
