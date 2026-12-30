// ===================== Garten gestalten – the properties (GG.eigenschaften) =====================
// The panel on the right, only when something is chosen: a planned thing (size, turning, roof, cladding, colour on top; everything else
// under „Mehr einstellen“; its cost and what the adviser says), a plant of the plan (state, size now and grown, planting year, the
// adviser's notes), the pavilion (phases, variant, façade, furnishing – gbau/gb_pavillon.js) or a building of today. The pieces of a
// planned thing come from GBAU.selParts, its clicks and inputs go back to GBAU – one source for the old window and this one.
// Other modules add sections through GG.eigenschaften.teil (construction phases, distances, furnishing).
// garten-klar (15.12.2026, Falko: „übersichtlich … ohne überladen zu wirken“): the panel shows the few things one changes most. A
// section registered with `falt: { name, wert: sel => text, offen: false }` is one line – its name and what is set – until it is
// clicked; open or closed is remembered for every thing and every visit (GG.falt). What a section holds is unchanged and stays in
// the page while it is folded. Looking at the chosen thing from another view is the lever's job alone (it stood here a second time).
// natur-ordnung (23.12.2026): first what one does most – size, kind, turning –, what it costs and what the adviser warns of; every folded section below is
// half a line wide, two beside each other (viz3/shell/css/gg_ordnung.css), so that a house with all its sections fits 1280 × 631 without scrolling.
import { $ } from '../core/head.js';
import { GGORD } from './gg_ordnung.js';
import { GG } from './gg_rahmen.js';
import { GPLAN } from '../gplan/gplan.js';
import { GPRULES } from '../gplan/gplan_rules.js'; // V65
import { GPGIFT } from '../gplan/gp_gift.js'; // planer-pruefer
import { GBAU } from '../gbau/gb_modus.js';
import { GBPAV } from '../gbau/gb_pavillon.js';

(() => {
  const { esc, de, ic } = GG;
  const E = { zieht: false, el: null };
  // neben: beside the kind (v26-menue: „2 Arten“ of a house)
  const kopf = (name, sub, extra, neben) =>
    `<header class="gg-eh">${extra || ''}<div><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${neben || ''}</div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>`;
  const knopf = (attr, icon, text, title) =>
    `<button type="button" class="gg-btn sm" ${attr}${title ? ` title="${esc(title)}"` : ''}>${icon ? ic(icon, 14) : ''}${esc(text)}</button>`;
  // ---------------- a planned thing ----------------
  function bauKlick(t, s, e) {
    const b = t.closest('button');
    if (b && b.dataset.view) return void GG.ansicht({ plan: 'plan', '3d': 'vogel', walk: 'fuss' }[b.dataset.view]);
    GBAU.onClick(e);
  }
  function bauEingabe(t, s, e) {
    GBAU.onChange(e);
  }
  // with styles (gg/gg_stile.js: a section of order 12 between head and the rest) roof, cladding and colour go under „Mehr einstellen“
  const LOOK = ['dach', 'wand', 'farbe'],
    MEHR = ['masse', 'first', 'neig', 'deck', 'tuer', 'tuerpos', 'fenster', 'veranda', 'fund', 'lage'];
  const stile = it => {
    try {
      return !!(window.GBSTILE && window.GGSTILE && window.GBSTILE.fuer(it.typ).length);
    } catch (e) {
      return false;
    }
  };
  GG.eigenschaften.teil({
    id: 'bau',
    order: 10,
    fuer: s => s.art === 'bau',
    html(s) {
      const it = GBAU.state.items.find(q => q.id === s.id);
      if (!it) return '';
      const R = GBAU.selParts(it),
        rows = new Map(R.rows),
        row = k => rows.get(k) || '';
      return (
        kopf(R.B.facts.name, R.T.gruppe, '', window.GGTAUSCH ? window.GGTAUSCH.pille(it) : '') +
        row('fakten') +
        `<div class="gg-akt">${knopf('data-gb="dup"', 'copy', 'Kopie', 'Noch einmal daneben setzen (Strg+D)')}${knopf('data-gb="del"', 'trash', 'Löschen', 'Entfernen (Entf)')}${GG.ansichtNow() === 'plan' ? knopf('data-gb="zoom"', 'zoom', 'Heranholen', 'Den Plan nah an dieses Teil holen') : ''}</div>`
      );
    },
    klick: (t, s, e) => (window.GGTAUSCH && window.GGTAUSCH.auf(t)) || bauKlick(t, s, e),
    eingabe: bauEingabe,
  });
  // the rest of a planned thing: size and turning on top, the look (unless styles show it), cost, the adviser; „Mehr einstellen“ (the numbers, door, windows,
  // foundation) is a section of its own among the folded ones
  GG.eigenschaften.teil({
    id: 'bau-rest',
    order: 10.5,
    fuer: s => s.art === 'bau',
    html(s) {
      const it = GBAU.state.items.find(q => q.id === s.id);
      if (!it) return '';
      const R = GBAU.selParts(it),
        rows = new Map(R.rows),
        row = k => rows.get(k) || '',
        oben = ['gr', 'wahl', 'drehen', ...(stile(it) ? [] : LOOK), 'dazu'];
      return oben.map(row).join('') + row('kosten') + row('warn');
    },
    klick: bauKlick,
    eingabe: bauEingabe,
  });
  GG.eigenschaften.teil({
    id: 'bau-mehr',
    order: 14,
    fuer: s => s.art === 'bau',
    html(s) {
      const it = GBAU.state.items.find(q => q.id === s.id);
      if (!it) return '';
      const rows = new Map(GBAU.selParts(it).rows),
        mehr = [...(stile(it) ? LOOK : []), ...MEHR].map(k => rows.get(k) || '').join('');
      return mehr
        ? `<details class="gg-mehr gg-falt" data-falt="eig:mehr"${GG.falt.offen('eig:mehr') ? ' open' : ''}><summary><span class="gg-falt-n">Mehr einstellen</span></summary>${mehr}</details>`
        : '';
    },
    klick: bauKlick,
    eingabe: bauEingabe,
  });
  // ---------------- a plant of the plan ----------------
  GG.eigenschaften.teil({
    id: 'pflanze',
    order: 10,
    fuer: s => s.art === 'pflanze',
    html(s) {
      const I = GPLAN.info ? GPLAN.info(s.id) : null;
      if (!I) return '';
      const it = I.it,
        wo = String(I.wo || '').replace(/^[\s–,]+/, ''),
        gross =
          I.alter === null
            ? 'wird ' + it.jahr + ' gepflanzt'
            : (I.fest ? 'jetzt ' : 'beim Pflanzen ') + de(I.jetzt.h) + ' m hoch, ' + de(I.jetzt.w) + ' m breit';
      let h =
        kopf(I.name, I.schicht, `<i class="gg-punkt" style="background:${esc(I.farbe || '#5f9a45')}"></i>`) +
        `<p class="gb-facts">${esc(gross)} · ausgewachsen ${de(I.gross.h)} × ${de(I.gross.w)} m</p>` +
        `<p class="gg-zustand${I.fest ? ' fest' : ''}">${esc(I.zustand)}</p>` +
        `<div class="gg-akt">${knopf('data-pf="del"', 'trash', I.fest ? 'Roden' : 'Löschen', 'Entfernen (Entf) – Strg+Z holt sie zurück')}</div>`;
      if (!I.fest)
        h += `<div class="gb-row"><label>Pflanzjahr</label><div class="gb-chips"><button type="button" data-pf="y-" aria-label="ein Jahr früher">−</button><span class="gb-az"><b>${it.jahr}</b></span><button type="button" data-pf="y+" aria-label="ein Jahr später">+</button></div></div>`;
      if (wo) h += `<p class="gb-pos">${esc(wo.charAt(0).toUpperCase() + wo.slice(1))}</p>`;
      // garten-klar: warnings stand as they did; several hints (stake, vole basket, trunk guard …) are one line until it is clicked –
      // they filled half the panel under every tree
      // (V65: how to plant it is a tip, no hint that something is wrong; and the reason, which the plants' adviser calls „why“, stands there at last)
      const rat = w =>
          `<li class="lv-${w.level === 'warn' ? 'warn' : GPRULES.RAT.has(w.key) ? 'tipp' : 'hint'}"><details><summary><b>${w.level === 'warn' ? 'Warnung' : GPRULES.RAT.has(w.key) ? 'Tipp' : 'Hinweis'}</b>${esc(w.text)}</summary>${w.reason || w.why ? `<small>${esc(w.reason || w.why)}</small>` : ''}</details></li>`,
        warn = I.hinweise.filter(w => w.level === 'warn'),
        hint = I.hinweise.filter(w => w.level !== 'warn'),
        // planer-pruefer: what the adviser says of the sandpit beside it is said here too
        neben = GBAU.warnings
          .filter(w => w.mit && w.mit.some(q => q[0] === it.x && q[1] === it.y))
          .map(w => ({ level: w.lvl, text: w.text, reason: w.grund }));
      if (!I.hinweise.length)
        h += neben.length
          ? ''
          : `<p class="gg-note ok">${ic('check', 14)}<span>Der Berater hat an diesem Platz nichts einzuwenden.</span></p>`;
      else if (hint.length < 2) h += '<ul class="gb-warns">' + I.hinweise.map(rat).join('') + '</ul>';
      else
        h +=
          (warn.length ? '<ul class="gb-warns">' + warn.map(rat).join('') + '</ul>' : '') +
          `<details class="gg-mehr gg-falt gg-rat" data-falt="eig:rat"${GG.falt.offen('eig:rat') ? ' open' : ''}><summary><span class="gg-falt-n">${hint.length} Hinweise zum Pflanzen</span></summary><ul class="gb-warns">${hint.map(rat).join('')}</ul></details>`;
      if (neben.length) h += '<ul class="gb-warns gg-neben">' + neben.map(rat).join('') + '</ul>';
      // planer-pruefer: is it poisonous? (it stands with the plant itself, whatever is near it; or that nurseries may plant it)
      const gift = GPGIFT.von(it.id);
      if (gift || GPGIFT.gut(it.id))
        h += `<p class="gg-note${gift && /^(stark|giftig)$/.test(gift.stufe) ? ' warn' : ''} gg-gift">${ic(gift ? 'warn' : 'check', 14)}<span>${esc(gift ? GPGIFT.satz(it.id) : GPGIFT.harmlos(it.id))}</span></p>`;
      if (I.tipps && I.tipps.length)
        h += `<details class="gg-mehr gg-tipps gg-falt" data-falt="eig:tipps"${GG.falt.offen('eig:tipps') ? ' open' : ''}><summary><span class="gg-falt-n">Was diese Pflanze braucht</span></summary><ul>${I.tipps.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
      return h;
    },
    klick(t, s) {
      const b = t.closest('[data-pf]');
      if (!b) return;
      const a = b.dataset.pf;
      if (a === 'del') GPLAN.remove(s.id);
      else if (a === 'y-' || a === 'y+') GPLAN.setYear(s.id, a === 'y+' ? 1 : -1);
    },
  });
  // ---------------- the pavilion ----------------
  // (its phase slider keeps its element while it is dragged: only the texts round it change)
  function pavTeilweise() {
    const box = E.el && E.el.querySelector('.gg-pav');
    if (!box) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = GBPAV.html();
    for (const c of ['.gb-facts', '.gb-sec', '.gb-cost']) {
      const a = box.querySelector(c),
        b = tmp.querySelector(c);
      if (a && b) a.replaceWith(b);
    }
  }
  GG.eigenschaften.teil({
    id: 'pavillon',
    order: 10,
    fuer: s => s.art === 'pavillon',
    // (only an idea – the shelf „Ideen“ has its card; today the old garage stands on the slab: Falko, 23.12.2026)
    html: () =>
      kopf('Haus mit Dachterrasse', 'Zukunftsidee auf der Garagenplatte') +
      `<div class="gg-pav">${(window.PHASE | 0) > 0 ? '<div class="gg-row"><button type="button" class="gg-chip" data-pav="go" data-i="0">Garage von heute zurück</button></div>' : ''}${GBPAV.html()}</div>`,
    klick(t) {
      const b = t.closest('button');
      if (b && b.dataset.pav) GBPAV.click(b, E.el, () => GG.neu());
    },
    live(t) {
      if (t.dataset && t.dataset.pav === 'ph') GBPAV.input(t, pavTeilweise);
    },
  });
  // ---------------- a building of today ----------------
  const EINRICHTEN = { bungalow: 1, holzhaus: 1 };
  GG.eigenschaften.teil({
    id: 'bestand',
    order: 10,
    fuer: s => s.art === 'bestand',
    html(s) {
      const b = GG.bestand(s.id);
      if (!b) return '';
      const ein =
        EINRICHTEN[s.id] && $('stilmenubtn')
          ? knopf('data-best="stil"', 'stil', 'Einrichten', 'Stil, Farben und Möbel der Gartengebäude')
          : '';
      return (
        // garten-bestand: what changes in the draft is the section below (gg/gg_bestand.js)
        kopf(b.name, b.weg ? 'im Entwurf abgerissen' : 'steht heute im Garten') +
        (ein ? `<div class="gg-akt">${ein}</div>` : '')
      );
    },
    klick(t) {
      const b = t.closest('[data-best]');
      if (b && b.dataset.best === 'stil') {
        const m = $('stilmenubtn');
        if (m && m.getAttribute('aria-pressed') !== 'true') m.click();
      }
    },
  });
  // ---------------- the panel ----------------
  const teilOf = t => {
    const sec = t && t.closest ? t.closest('[data-teil]') : null;
    return sec ? GG.teile.find(q => q.id === sec.dataset.teil) : null;
  };
  const tu = (f, ...a) => {
    try {
      if (f) f(...a);
    } catch (er) {
      console.error('GG.eigenschaften', er);
    }
  };
  // the line of a folded section: its name and, when the section says so, what is set
  function faltKopf(F, s) {
    const txt = v => {
      try {
        return String((typeof v === 'function' ? v(s) : v) || '');
      } catch (er) {
        return '';
      }
    };
    const name = txt(F.name);
    let fest = false;
    try {
      // (open by the section's own wish, e.g. while its building is being furnished: shown open, not remembered)
      fest = !!(F.auf && F.auf(s));
    } catch (er) {}
    return name ? { name, wert: txt(F.wert), fest } : null;
  }
  const HEUTE_TEILE = new Set(['bestand', 'bestand-aendern', 'heute', 'heute-richtig', 'heute-fehlt', 'baum-heute']);
  function render(el, fill) {
    if (!E.el) return;
    const s = GG.sel;
    let h = '';
    // luftbild: against the aerial photo only what stands today counts – the sections that change the draft wait
    const heute = !!(window.GGLUFT && window.GGLUFT.richtig);
    if (s)
      for (const t of GG.teile) {
        if (heute && !HEUTE_TEILE.has(t.id)) continue;
        let on = false,
          th = '';
        try {
          on = !!t.fuer(s);
          th = on ? t.html(s) || '' : '';
        } catch (er) {
          console.error('GG.eigenschaften', t.id, er);
        }
        if (!th) continue;
        // garten-klar: a section that asks for it is one line until it is clicked (its content stays in the page)
        const F = t.falt || GGORD.TEIL[t.id],
          f = F ? faltKopf(F, s) : null;
        h += f
          ? `<section class="gg-teil" data-teil="${esc(t.id)}"><details class="gg-falt" data-falt="eig:${esc(t.id)}"${f.fest ? ' data-fest open' : GG.falt.offen('eig:' + t.id, F.offen) ? ' open' : ''}><summary><span class="gg-falt-n">${esc(f.name)}</span>${f.wert ? ` <span class="gg-falt-w">${esc(f.wert)}</span>` : ''}</summary>${th}</details></section>`
          : `<section class="gg-teil" data-teil="${esc(t.id)}">${th}</section>`;
      }
    el.hidden = !GG.on || !h;
    el.classList.toggle('klein', !GG.falt.offen('eig', true) || !!(window.GGFENSTER && window.GGFENSTER.faltet)); // natur-menue
    // a slider being dragged keeps its element
    if (E.zieht) return;
    fill(el.querySelector('.gg-eb'), 'eig', h);
  }
  function bind(el) {
    E.el = el;
    el.innerHTML = '<div class="gg-eb"></div>';
    el.addEventListener('click', e => {
      const t = e.target,
        b = t.closest('button');
      if (b && b.dataset.eig === 'zu') return void GG.waehle(null);
      if (b && b.dataset.eigv) return void GG.ansicht(b.dataset.eigv);
      // natur-menue: a click on the name folds everything below it – the garden is to be seen, what is chosen stays chosen (remembered, as every fold-out)
      if (!b && t.closest('.gg-eh > div')) {
        const F = window.GGFENSTER,
          zu = !GG.falt.offen('eig', true);
        // (folded because a tool's window is open: the click brings them back)
        if (F && F.faltet) {
          if (zu) GG.falt.setze('eig', true);
          return void F.entfalte();
        }
        GG.falt.setze('eig', zu);
        return void GG.neu();
      }
      // garten-klar: a click on a fold-out's line is remembered at once (the browser opens it after this handler and tells so in a
      // `toggle` event a moment later – a panel drawn anew in between would lose the change)
      const su = t.closest('summary'),
        fd = su && su.parentElement;
      if (fd && fd.dataset && fd.dataset.falt && !('fest' in fd.dataset) && !e.defaultPrevented)
        return void GG.falt.setze(fd.dataset.falt, !fd.open);
      const T = teilOf(t);
      if (T) tu(T.klick, t, GG.sel, e);
    });
    el.addEventListener('change', e => {
      E.zieht = false;
      const T = teilOf(e.target);
      if (T) tu(T.eingabe, e.target, GG.sel, e);
      GG.neu();
    });
    el.addEventListener('input', e => {
      const T = teilOf(e.target);
      if (T) tu(T.live, e.target, GG.sel, e);
    });
    el.addEventListener('pointerdown', e => {
      if (e.target && e.target.type === 'range') E.zieht = true;
    });
    // (capture: the panel keeps its pointer events to itself)
    for (const k of ['pointerup', 'pointercancel'])
      window.addEventListener(
        k,
        () => {
          if (!E.zieht) return;
          E.zieht = false;
          GG.neu();
        },
        true
      );
    // a fold-out stays open or closed from thing to thing and from visit to visit (garten-klar: GG.falt; until then only
    // „Mehr einstellen“, and only until the page was left)
    el.addEventListener(
      'toggle',
      e => {
        const d = e.target;
        if (d && d.dataset && d.dataset.falt && !('fest' in d.dataset)) GG.falt.setze(d.dataset.falt, d.open);
      },
      true
    );
    // typing a number: the keys stay in the field
    el.addEventListener('keydown', e => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) e.stopPropagation();
    });
  }
  Object.assign(GG.eigenschaften, { render, bind });
})();
