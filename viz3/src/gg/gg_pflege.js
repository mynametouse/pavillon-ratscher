// ===================== v25-pflege 6: the tool „Pflege“ – how much work this garden is, and how it gets less (GGPFLEGE) =====================
// Falko, 23.12.2026: „… wie du den Garten möglichst auch so gestalten kannst, dass er sich selbst pflegt … Also wie kann das Ganze gepflegt werden, auch mit wenig
// menschlichem Aufwand.“ One tool in „Werkzeuge“, one panel in the library's place. First one large number, the twelve months under it, the five largest
// works; everything else opens when it is asked for:
//   a work       what it comes from, ways to less of it (pflege/pf_wege.js: one click builds, one takes it back), „Woher?“ the rates and their pages
// The sums are pure (pflege/pf_aufwand.js); nothing is reckoned before the panel opens, afterwards a moment after the plan changed.
//   GGPFLEGE.zeige(v?) · .stand → { R, E } · .auf(id) opens a work (tests)
import { stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPMODEL as M } from '../gplan/gplan_model.js';
import { GBKAT } from '../gbau/gb_katalog.js';
import { GBFORM } from '../gbau/gb_form.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBAU } from '../gbau/gb_modus.js';
import { VSWETTER } from '../vs/vs_wetter.js';
import { PFPLAN } from '../pflege/pf_plan.js';
import { PFSPIEL } from '../pflege/pf_spiel.js';
import { PFAUF } from '../pflege/pf_aufwand.js';
import { GGJAHREHEUTE } from './gg_jahre_heute.js';
export const GGPFLEGE = (() => {
  const U = { an: false, el: null, R: null, E: null, arbeit: '', monat: -1, alle: false, t: 0, html: '', ms: 0 };
  let G = null;
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_pflege', e);
      return d;
    }
  };
  const BLATT =
      '<path d="M3 13C3 6.5 7 3 13.5 2.5 13.5 9.5 10 13 5.5 13 4.5 13 3.8 12.7 3.3 12.2"/><path d="M2.5 14.2C4 10.5 6.5 8 10 6"/>',
    ic = (g = 16) =>
      `<svg class="gg-ic" width="${g}" height="${g}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BLATT}</svg>`;
  // hours short: „25 Min.“, „4½ Std.“
  const std = h => {
    if (h < 0.92) return `${Math.max(5, Math.round((h * 60) / 5) * 5)} Min.`;
    if (h >= 10) return `${Math.round(h)} Std.`;
    const q = Math.round(h * 2) / 2,
      g = Math.floor(q);
    return `${g}${q > g ? '½' : ''} Std.`;
  };
  const zahl = v =>
    v >= 10
      ? String(Math.round(v))
      : String(Math.round(v * 2) / 2)
          .replace('.5', '½')
          .replace(/^0½/, '½');

  // ---------------- what stands: the draft and the garden of today ----------------
  // today's houses: the share of their walls that are painted boards, whether a gutter runs along (seen in the model; how much of it is assumed)
  const HAUS = {
    bungalow: [0.6, 1],
    holzhaus: [0.85, 1],
    washhouse: [0.85, 1],
    werkstatt: [0.35, 0],
    carport: [0.15, 1],
  };
  function heute() {
    const Z = safe(() => GGJAHREHEUTE.zahlen(), null) || { gras: 0, obst: 0, hecke: 0, laub: 0 },
      S = GPLAN.site(),
      um = L =>
        L.reduce((s, p, i) => s + Math.hypot(L[(i + 1) % L.length][0] - p[0], L[(i + 1) % L.length][1] - p[1]), 0),
      H = Object.assign({ kante: 0, wand: 0, rinne: 0, glas: 0, glashaus: 0, moebel: 3 }, Z);
    if (!S || !S.boundary) return H;
    H.kante = um(S.boundary) * 0.6; // (fences and hedges along the border; the brook's side is wild)
    for (const b of S.buildings) {
      if (!GBFORM.drin(S.boundary, ...GBFORM.mitte(b.foot))) continue;
      const u = um(b.foot),
        h = HAUS[b.key];
      H.kante += u * 0.6;
      if (h) {
        H.wand += u * 2.2 * h[0];
        H.rinne += h[1] ? u * 0.3 : 0;
      }
      if (b.key === 'greenhouse') {
        H.glashaus++;
        H.glas += Math.abs(GBFORM.inhalt(b.foot)) * 0.55;
      }
    }
    return H;
  }
  function lies() {
    const h0 = GBPROJ.heute ? GBPROJ.heute() : 0,
      items = GBAU.state.items
        .filter(it => GBPROJ.standOf(it) !== 'idee' && GBKAT.typ(it.typ))
        .map(it => {
          const T = GBKAT.typ(it.typ),
            B = safe(() => GBAU.built(it), null),
            e = { id: it.id, typ: it.typ, name: it.name || T.name, o: (B && B.o) || GBKAT.opts(it.typ, it.o) };
          if (B && (T.kind === 'haus' || T.kind === 'offen')) Object.assign(e, PFAUF.haus(B));
          return e;
        }),
      plants = [];
    if (GPLAN.ready && GPLAN.state && GPLAN.data && GPLAN.data.db)
      for (const it of GPLAN.state.items || []) {
        const p = GPLAN.data.db.byId.get(it.id);
        if (p) plants.push({ p, x: it.x, y: it.y, seed: M.seedOf(it), ab: 0, alt: 0 });
      }
    return { items, plants, heute: heute(), wer: PFSPIEL.wer(), geraete: PFPLAN.team(PFSPIEL.geraete()), h0 };
  }
  function rechne() {
    const t0 = performance.now();
    U.E = lies();
    U.R = PFAUF.rechne(U.E);
    U.ms = performance.now() - t0;
    zeichne();
    return U.R;
  }
  const spaeter = (ms = 160) => {
    clearTimeout(U.t);
    U.t = setTimeout(() => U.an && safe(rechne), ms);
  };

  // ---------------- the panel ----------------
  function kopfZahl(R) {
    const v = R.wocheVon,
      b = R.wocheBis;
    return (
      `<div class="gg-pf-z"><b>rund ${esc(PFAUF.wort(R.woche))}</b><span>in der Woche, Mai bis September</span>` +
      `<small>Je nach Sorgfalt ${zahl(v)} bis ${zahl(b)}. Im ganzen Jahr sind es etwa ${Math.round(R.h)} Stunden.</small></div>`
    );
  }
  function monate(R) {
    const top = Math.max(1, ...R.wochen);
    return (
      '<div class="gg-pf-ms" role="group" aria-label="Stunden in der Woche, Monat für Monat">' +
      R.wochen
        .map(
          (v, m) =>
            `<button type="button" class="gg-pf-m${U.monat === m ? ' an' : ''}" data-monat="${m}" aria-pressed="${U.monat === m}" title="${VSWETTER.NAME[m]}: ${esc(PFAUF.wort(v))} in der Woche"><span><i style="height:${Math.max(4, (100 * v) / top).toFixed(0)}%"></i></span><em>${VSWETTER.KURZ[m][0]}</em></button>`
        )
        .join('') +
      '</div>'
    );
  }
  function monatsZeile(R) {
    const m = U.monat;
    if (m < 0) return '';
    const L = R.A.map(q => ({ n: q.name, h: q.mon[m] }))
      .filter(q => q.h > 0.08)
      .sort((a, b) => b.h - a.h);
    return `<div class="gg-pf-mz"><b>${VSWETTER.NAME[m]}: ${esc(PFAUF.wort(R.wochen[m]))} in der Woche</b><ul>${L.slice(
      0,
      5
    )
      .map(q => `<li><span>${esc(q.n)}</span><i>${std(q.h)}</i></li>`)
      .join(
        ''
      )}</ul>${L.length > 5 ? `<small>und ${L.length - 5} kleinere, zusammen ${std(L.slice(5).reduce((s, q) => s + q.h, 0))}</small>` : ''}</div>`;
  }
  function arbeit(q, top) {
    const auf = U.arbeit === q.id;
    return (
      `<li class="${auf ? 'auf' : ''}"><button type="button" class="gg-pf-k" data-arbeit="${q.id}" aria-expanded="${auf}"><b>${esc(q.name)}</b><i>${std(q.h)}</i><span><u style="width:${Math.max(2, (100 * q.h) / top).toFixed(0)}%"></u></span></button>` +
      (auf ? arbeitAuf(q) : '') +
      '</li>'
    );
  }
  function arbeitAuf(q) {
    const T = q.teile.slice(0, 5),
      rest = q.teile.length - T.length;
    return (
      `<div class="gg-pf-d"><ul class="gg-pf-t2">${T.map(
        t =>
          `<li${t.id ? ` data-ding="${t.id}" role="button" tabindex="0"` : ''}><span>${esc(t.was)}${t.m2 ? `, rund ${Math.round(t.m2 / 10) * 10 || Math.round(t.m2)} m²` : ''}</span><i>${std(t.h)}</i></li>`
      ).join('')}${rest > 0 ? `<li class="mehr">und ${rest} weitere</li>` : ''}</ul>` +
      wegeHtml(q) +
      `<details class="gg-pf-w"><summary>Woher?</summary><p>${esc(q.woher[0])}</p><p>${q.woher[1] ? 'Quelle: ' + esc(q.woher[1]) + '.' : 'Angenommen, keine Quelle.'} Für diesen Garten ${std(q.von)} bis ${std(q.bis)} im Jahr${q.ohne ? `, ohne die Helfer wären es ${std(q.ohne)}` : ''}.</p></details></div>`
    );
  }
  const wegeHtml = () => '';
  function html() {
    const R = U.R,
      top = R.A.length ? R.A[0].h : 1,
      n = U.alle ? R.A.length : 5,
      klein = R.A.slice(5);
    if (!R.A.length) return '<p class="gg-leise">Hier gibt es noch nichts zu pflegen.</p>';
    return (
      kopfZahl(R) +
      monate(R) +
      monatsZeile(R) +
      `<section class="gg-pf-s"><h5 class="gg-mono">Das macht die meiste Arbeit <i>im Jahr</i></h5><ul class="gg-pf-a">${R.A.slice(
        0,
        n
      )
        .map(q => arbeit(q, top))
        .join('')}</ul>` +
      (klein.length
        ? `<button type="button" class="gg-pf-mehr" data-pf="alle" aria-expanded="${U.alle}">${U.alle ? 'Nur die fünf größten' : `${klein.length} kleinere, zusammen ${std(klein.reduce((s, q) => s + q.h, 0))}`}</button>`
        : '') +
      '</section>' +
      (R.erst > 1.5
        ? `<p class="gg-note"><span>Im ersten Sommer kommen etwa ${Math.round(R.erst)} Stunden Gießen dazu, bis alles angewachsen ist.</span></p>`
        : '')
    );
  }
  function zeichne() {
    if (!U.an || !U.el || !U.R) return;
    const b = U.el.querySelector('.gg-pf-b'),
      h = safe(html, U.html);
    if (h === U.html) return;
    const s = b.scrollTop,
      offen = [...b.querySelectorAll('details[open]>summary')].map(q => q.textContent);
    U.html = h;
    b.innerHTML = h;
    b.scrollTop = s;
    for (const q of b.querySelectorAll('details>summary')) if (offen.includes(q.textContent)) q.parentNode.open = true;
  }
  function klick(e) {
    const t = e.target,
      hat = k => t.closest(`[data-${k}]`);
    let b;
    if ((b = hat('pf'))) {
      if (b.dataset.pf === 'zu') return void zeige(false);
      if (b.dataset.pf === 'alle') U.alle = !U.alle;
      return zeichne();
    }
    if ((b = hat('monat'))) {
      U.monat = U.monat === +b.dataset.monat ? -1 : +b.dataset.monat;
      return zeichne();
    }
    if ((b = hat('ding'))) {
      const id = +b.dataset.ding;
      if (GBAU.state.items.some(q => q.id === id)) GBAU.select(id);
      return;
    }
    if ((b = hat('arbeit'))) {
      U.arbeit = U.arbeit === b.dataset.arbeit ? '' : b.dataset.arbeit;
      zeichne();
      const li = U.arbeit && U.el.querySelector('.gg-pf-a li.auf');
      if (li) li.scrollIntoView({ block: 'nearest' });
    }
  }
  function panel() {
    if (U.el) return;
    const el = document.createElement('aside');
    el.id = 'ggpf';
    el.setAttribute('aria-label', 'Pflege: wie viel Arbeit dieser Garten macht');
    el.innerHTML = `<header class="gg-pf-t">${ic(18)}<b>Pflege</b><button type="button" class="gg-sq sm" data-pf="zu" title="Schließen (Esc)" aria-label="Schließen">×</button></header><div class="gg-pf-b"></div>`;
    (G && G.el && G.el.bib ? G.el.bib : stage.lastChild).after(el);
    U.el = el;
    el.addEventListener('click', klick);
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, e => e.stopPropagation(), { passive: true });
    el.addEventListener('click', e => {
      const b = e.detail > 0 && e.target.closest('button,summary');
      if (b && document.activeElement === b) b.blur();
    });
  }
  function zeige(v = !U.an) {
    if (!!v === U.an) return U.an;
    if (v) {
      // (one panel in the library's place at a time)
      if (window.GGVS && window.GGVS.an) safe(() => window.GGVS.zu());
      if (window.GGASSI && window.GGASSI.ende) safe(() => window.GGASSI.ende());
      panel();
      U.an = true;
      U.html = '';
      U.el.hidden = false;
      document.body.dataset.ggpf = '1';
      if (G) {
        G.arm(null);
        G.waehle(null);
        G.neu();
      }
      safe(rechne);
    } else {
      U.an = false;
      clearTimeout(U.t);
      U.el.hidden = true;
      document.body.dataset.ggpf = '';
      if (G) G.neu();
    }
    return U.an;
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    G = GG;
    if (GG.werkzeug) GG.werkzeug({ id: 'pflege', name: 'Pflege', order: 24, an: () => U.an, schalte: v => zeige(v) });
    if (GG.taste) GG.taste('escape', () => (zeige(false), true), { wenn: () => U.an });
    if (GG.hilfe)
      GG.hilfe.zeile({
        id: 'pflege',
        order: 8,
        was: 'Pflege',
        wie: 'Oben „Werkzeuge“, darin „Pflege“: wie viel Arbeit der Garten macht und wie es weniger wird.',
      });
    KERN.on('gg:modus', d => {
      if (d && !d.on) zeige(false);
    });
    for (const k of ['gbau:geaendert', 'gbau:entwurf', 'gplan:geaendert', 'gplan:daten', 'phase'])
      KERN.on(k, () => U.an && spaeter());
  });
  return {
    zeige,
    rechne,
    auf(id) {
      U.arbeit = id;
      zeichne();
    },
    get an() {
      return U.an;
    },
    get stand() {
      return { R: U.R, E: U.E, ms: U.ms };
    },
  };
})();
window.GGPFLEGE = GGPFLEGE;
