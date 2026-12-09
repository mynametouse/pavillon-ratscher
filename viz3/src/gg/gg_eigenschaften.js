// ===================== Garten gestalten – the properties (GG.eigenschaften) =====================
// The panel on the right, only when something is chosen: a planned thing (size, turning, roof, cladding, colour on top; everything else
// under „Mehr einstellen“; its cost and what the adviser says), a plant of the plan (state, size now and grown, planting year, the
// adviser's notes), the pavilion (phases, variant, façade, furnishing – gbau/gb_pavillon.js) or a building of today. The pieces of a
// planned thing come from GBAU.selParts, its clicks and inputs go back to GBAU – one source for the old window and this one.
// Other modules add sections through GG.eigenschaften.teil (construction phases, distances, furnishing).
import { $ } from '../core/head.js';
import { GG } from './gg_rahmen.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBPAV } from '../gbau/gb_pavillon.js';

(() => {
  const { esc, de, ic } = GG;
  const E = { mehr: false, zieht: false, el: null };
  const kopf = (name, sub, extra) =>
    `<header class="gg-eh">${extra || ''}<div><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div><button type="button" class="gg-sq sm" data-eig="zu" title="Auswahl aufheben (Esc)" aria-label="Auswahl aufheben">${ic('x', 13)}</button></header>`;
  const knopf = (attr, icon, text, title) =>
    `<button type="button" class="gg-btn sm" ${attr}${title ? ` title="${esc(title)}"` : ''}>${icon ? ic(icon, 14) : ''}${esc(text)}</button>`;
  // the views a chosen thing can be looked at from (not the one that is shown)
  const blicke = () => {
    const v = GG.ansichtNow();
    return (
      (v !== 'vogel' ? knopf('data-eigv="vogel"', 'eye', 'Ansehen', 'Von schräg oben ansehen') : '') +
      (v !== 'fuss' ? knopf('data-eigv="fuss"', 'door', 'Hingehen', 'Davor stehen und hineingehen') : '') +
      (v !== 'plan' ? knopf('data-eigv="plan"', 'plan', 'Im Plan', 'Im Plan zeigen: verschieben, drehen') : '')
    );
  };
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
        kopf(R.B.facts.name, R.T.gruppe) +
        row('fakten') +
        `<div class="gg-akt">${knopf('data-gb="dup"', 'copy', 'Kopie', 'Noch einmal daneben setzen (Strg+D)')}${knopf('data-gb="del"', 'trash', 'Löschen', 'Entfernen (Entf)')}${blicke()}${GG.ansichtNow() === 'plan' ? knopf('data-gb="zoom"', 'zoom', 'Heranholen', 'Den Plan nah an dieses Teil holen') : ''}</div>`
      );
    },
    klick: bauKlick,
    eingabe: bauEingabe,
  });
  // the rest of a planned thing: size and turning on top, the look (unless styles show it), „Mehr einstellen“, cost, the adviser
  GG.eigenschaften.teil({
    id: 'bau-rest',
    order: 14,
    fuer: s => s.art === 'bau',
    html(s) {
      const it = GBAU.state.items.find(q => q.id === s.id);
      if (!it) return '';
      const R = GBAU.selParts(it),
        rows = new Map(R.rows),
        row = k => rows.get(k) || '',
        st = stile(it),
        oben = ['gr', 'drehen', ...(st ? [] : LOOK), 'dazu'],
        mehr = [...(st ? LOOK : []), ...MEHR].map(row).join('');
      return (
        oben.map(row).join('') +
        (mehr
          ? `<details class="gg-mehr"${E.mehr ? ' open' : ''}><summary>Mehr einstellen</summary>${mehr}</details>`
          : '') +
        row('kosten') +
        row('warn')
      );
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
        `<div class="gg-akt">${knopf('data-pf="del"', 'trash', I.fest ? 'Roden' : 'Löschen', 'Entfernen (Entf) – Strg+Z holt sie zurück')}${blicke()}</div>`;
      if (!I.fest)
        h += `<div class="gb-row"><label>Pflanzjahr</label><div class="gb-chips"><button type="button" data-pf="y-" aria-label="ein Jahr früher">−</button><span class="gb-az"><b>${it.jahr}</b></span><button type="button" data-pf="y+" aria-label="ein Jahr später">+</button></div></div>`;
      if (wo) h += `<p class="gb-pos">${esc(wo.charAt(0).toUpperCase() + wo.slice(1))}</p>`;
      h += I.hinweise.length
        ? '<ul class="gb-warns">' +
          I.hinweise
            .map(
              w =>
                `<li class="lv-${w.level === 'warn' ? 'warn' : 'hint'}"><details><summary><b>${w.level === 'warn' ? 'Warnung' : 'Hinweis'}</b>${esc(w.text)}</summary>${w.reason ? `<small>${esc(w.reason)}</small>` : ''}</details></li>`
            )
            .join('') +
          '</ul>'
        : `<p class="gg-note ok">${ic('check', 14)}<span>Der Berater hat an diesem Platz nichts einzuwenden.</span></p>`;
      if (I.tipps && I.tipps.length)
        h += `<details class="gg-mehr gg-tipps"${E.tipps ? ' open' : ''}><summary>Was diese Pflanze braucht</summary><ul>${I.tipps.map(t => `<li>${esc(t)}</li>`).join('')}</ul></details>`;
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
    html: () => kopf('Pavillon', 'Aussichtshaus auf der Garagenplatte') + `<div class="gg-pav">${GBPAV.html()}</div>`,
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
      const v = GG.ansichtNow();
      return (
        kopf(b.name, 'steht heute im Garten') +
        `<p class="gg-note">${ic('haus', 14)}<span>Bleibt, wie es ist: der Bestand von heute ist die Ausgangslage aller Entwürfe.</span></p>` +
        `<div class="gg-akt">${v !== 'vogel' ? knopf('data-eigv="vogel"', 'eye', 'Ansehen', 'Von schräg oben ansehen') : ''}${v !== 'plan' ? knopf('data-eigv="plan"', 'plan', 'Im Plan', 'Im Plan zeigen') : ''}${EINRICHTEN[s.id] && $('stilmenubtn') ? knopf('data-best="stil"', 'stil', 'Einrichten', 'Stil, Farben und Möbel der Gartengebäude') : ''}</div>`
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
  function render(el, fill) {
    if (!E.el) return;
    const s = GG.sel;
    let h = '';
    if (s)
      for (const t of GG.teile) {
        let on = false,
          th = '';
        try {
          on = !!t.fuer(s);
          th = on ? t.html(s) || '' : '';
        } catch (er) {
          console.error('GG.eigenschaften', t.id, er);
        }
        if (th) h += `<section class="gg-teil" data-teil="${esc(t.id)}">${th}</section>`;
      }
    el.hidden = !GG.on || !h;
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
    // „Mehr einstellen“ stays open or closed from thing to thing
    el.addEventListener(
      'toggle',
      e => {
        const d = e.target;
        if (!d.classList || !d.classList.contains('gg-mehr')) return;
        if (d.classList.contains('gg-tipps')) E.tipps = d.open;
        else E.mehr = d.open;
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
