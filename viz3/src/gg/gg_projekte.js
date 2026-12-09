// ===================== feat/garten-listen: the project list by year, year and state of a thing in its properties (GGPROJEKTE) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Projektliste mit Jahr und Stand (Idee – geplant – gebaut)“ – the garden is built over years, with
// own wood and own hands; the list says what comes when and what it costs per year (gbau/gb_projekte.js computes it).
// UI: a button „Projekte“ in the frame's top bar (GG.leiste.knopf) opens a small window under the bar (#ggproj, where the frame's own
// „Plan & Listen“ opens – one of the two at a time): on top what this year asks for, then the years 2026 … 2040 that have something, each
// thing with its state chip (a click: Idee → geplant → gebaut → Idee), its year − / + and its cost, the plants with their planting year
// and a rough price, the sums per year. A section of the properties (GG.eigenschaften.teil, order 25): year − / + and the state chips.
// Changes go through GBAU.setOpt (options jahr, stand) and GPLAN.setYear – undo, drafts and saving come with them. Without the frame the
// same window opens through GGPROJEKTE.oeffne(). Nothing runs before the mode starts: only registering; the window is made at first use.
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { toast } from '../audio/audio.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
export const GGPROJEKTE = (() => {
  const U = { auf: false, el: null, html: '', n: 0 };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_projekte', e);
      return d;
    }
  };
  const { NAME, STAND, VON, BIS, eur } = GBPROJ;
  const IC =
    '<svg class="gg-ic" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 6.5h12M5.5 1.8v2.6M10.5 1.8v2.6M5 9.5h2M9 9.5h2M5 12h2"/></svg>';
  // the current year: the garden's own (the game calendar plus the garden's time-lapse), as the plants count it
  const heute = () => {
    const y = safe(() => (GPLAN.year ? GPLAN.year() : 0), 0);
    return GBPROJ.okJahr(y) ? y : new Date().getFullYear();
  };
  const item = id => GBAU.state.items.find(q => q.id === id) || null;
  // the list of the plan as it stands: things of the draft shown, plants of the planner (when its data are there)
  function daten() {
    const items = GBAU.state.items.map(it => ({
      id: it.id,
      typ: it.typ,
      o: it.o,
      B: safe(() => GBAU.built(it), null),
    }));
    const plants = [];
    if (GPLAN.ready)
      safe(() =>
        GPLAN.state.items.forEach((it, i) => {
          const p = GPLAN.data.db.byId.get(it.id);
          if (p)
            plants.push({
              i,
              jahr: it.jahr,
              fest: it.st === 'gepflanzt' || !!it.sch,
              p,
              name: GPLAN.M && GPLAN.M.fullName ? GPLAN.M.fullName(p) : p.name,
            });
        })
      );
    return GBPROJ.jahre(items, plants, { heute: heute() });
  }
  // ---------------- changes ----------------
  // a planned thing: its year (VON … BIS) and its state, each one step of „Rückgängig“ through GBAU
  function setze(id, w = {}) {
    const it = item(id);
    if (!it) return false;
    let ok = false;
    if (w.jahr !== undefined) {
      const j = Math.max(VON, Math.min(BIS, Math.round(w.jahr)));
      if (j !== GBPROJ.jahrOf(it, heute())) ok = GBAU.setOpt(id, 'jahr', j) || ok;
    }
    if (w.stand !== undefined && STAND.includes(w.stand) && w.stand !== GBPROJ.standOf(it))
      ok = GBAU.setOpt(id, 'stand', w.stand) || ok;
    neu();
    return ok;
  }
  const schiebe = (id, d) => {
    const it = item(id);
    return !!it && setze(id, { jahr: GBPROJ.jahrOf(it, heute()) + d });
  };
  const weiter = id => {
    const it = item(id);
    return !!it && setze(id, { stand: GBPROJ.weiter(GBPROJ.standOf(it)) });
  };
  // a plant of the plan: its planting year (not of one in the ground), inside VON … BIS
  function pflanzJahr(i, d) {
    const it = GPLAN.state && GPLAN.state.items ? GPLAN.state.items[i] : null;
    if (!it || it.st === 'gepflanzt' || it.sch) return false;
    if ((d < 0 && it.jahr <= VON) || (d > 0 && it.jahr >= BIS)) return false;
    const ok = !!GPLAN.setYear(i, d);
    neu();
    return ok;
  }
  // ---------------- the window ----------------
  const chip = (s, extra = '') =>
    `<button type="button" class="gg-chip sm gg-projekte-st st-${s}" data-proj="stand"${extra} title="Stand: ${NAME[s]} – ein Klick: ${NAME[GBPROJ.weiter(s)]}">${NAME[s]}</button>`;
  const jahrKnoepfe = (j, k, frei = true) =>
    frei
      ? `<span class="gg-projekte-j"><button type="button" data-proj="${k}-" aria-label="ein Jahr früher" title="ein Jahr früher"${j <= VON ? ' disabled' : ''}>−</button><b>${j}</b><button type="button" data-proj="${k}+" aria-label="ein Jahr später" title="ein Jahr später"${j >= BIS ? ' disabled' : ''}>+</button></span>`
      : `<span class="gg-projekte-j"><b>${j}</b></span>`;
  function zeile(r, R, frisch) {
    if (r.art === 'bau')
      return (
        `<li class="gg-projekte-z st-${r.stand}" data-id="${r.id}"><button type="button" class="gg-projekte-n" data-zeig="bau:${r.id}" title="Zeigen">${esc(r.name)}${frisch && r.jahr < R.heute ? `<small>seit ${r.jahr}</small>` : ''}</button>` +
        chip(r.stand) +
        jahrKnoepfe(r.jahr, 'j') +
        `<span class="gg-projekte-k" title="alles gekauft · mit eigenem Holz ${eur(r.eigen)} · etwa ${r.std} Stunden Arbeit">${eur(r.alles)}</span></li>`
      );
    return (
      `<li class="gg-projekte-z pf${r.fest ? ' fest' : ''}" data-i="${r.i}"><button type="button" class="gg-projekte-n" data-zeig="pflanze:${r.i}" title="Zeigen">${esc(r.name)}${frisch && r.jahr < R.heute ? `<small>seit ${r.jahr}</small>` : ''}</button>` +
      `<span class="gg-chip sm gg-projekte-pf${r.fest ? ' ok' : ''}">${r.fest ? 'gepflanzt' : 'pflanzen'}</span>` +
      jahrKnoepfe(r.jahr, 'p', !r.fest) +
      `<span class="gg-projekte-k" title="grober Preis mit Schutz – geschätzt">≈ ${eur(r.eur)}</span></li>`
    );
  }
  const summe = F =>
    (F.summe.n ? `<b>${eur(F.summe.alles)}</b> · ${eur(F.summe.eigen)} mit eigenem Holz` : '') +
    (F.pflanzN
      ? `${F.summe.n ? ' · ' : ''}${F.pflanzN} ${F.pflanzN === 1 ? 'Pflanze' : 'Pflanzen'} ≈ ${eur(F.pflanzEur)}`
      : '');
  function html() {
    const R = daten(),
      G = R.gesamt,
      nB = G.summe.n,
      nP = G.pflanzN;
    let h = `<h4>${IC}Projekte nach Jahren</h4>`;
    if (!nB && !nP)
      return (
        h +
        '<p class="gg-leise">Noch nichts geplant. Was aus der Bibliothek gesetzt wird, steht hier mit Jahr und Stand – zuerst im laufenden Jahr.</p>'
      );
    h += `<p class="gg-leise">${nB ? nB + (nB === 1 ? ' Bau' : ' Bauten') : ''}${nB && nP ? ' · ' : ''}${nP ? nP + (nP === 1 ? ' Pflanze' : ' Pflanzen') : ''} · ${eur(G.summe.alles + G.pflanzEur)} gekauft · ${eur(G.summe.eigen + G.pflanzEur)} mit eigenem Holz</p>`;
    // what this year asks for (and what is left over from earlier years)
    h += `<section class="gg-projekte-jetzt"><h5>Steht ${R.heute} an</h5>`;
    h += R.ansteht.length
      ? `<ul>${R.ansteht.map(r => zeile(r, R, true)).join('')}</ul>`
      : `<p class="gg-leise">Für ${R.heute} ist nichts mehr offen.</p>`;
    h += '</section>';
    for (const F of GBPROJ.belegt(R)) {
      const ist = F.jahr === R.heute && F !== R.frueher && F !== R.spaeter;
      h += `<section class="gg-projekte-jahr${ist ? ' heute' : ''}" data-jahr="${F.jahr}"><header><b>${esc(GBPROJ.fachName(R, F))}</b><span>${summe(F)}</span></header>`;
      if (F.dinge.length || F.pflanzen.length)
        h += `<ul>${F.dinge.map(r => zeile(r, R)).join('')}${F.pflanzen.map(r => zeile(r, R)).join('')}</ul>`;
      else h += '<p class="gg-leise">nichts geplant</p>';
      if (F.summe.n)
        h += `<p class="gg-projekte-s">${GBPROJ.de(F.summe.m3, 2)} m³ Holz · etwa ${Math.round(F.summe.std)} Std. Arbeit${F.ideen.n ? ` · davon Ideen ${eur(F.ideen.alles)}` : ''}${F.gebaut.n ? ` · gebaut ${eur(F.gebaut.alles)}` : ''}</p>`;
      h += '</section>';
    }
    h += `<p class="gg-projekte-ges"><b>Zusammen</b> ${GBPROJ.summeText(G.summe)}${nP ? ` · ${nP} Pflanzen ≈ ${eur(G.pflanzEur)}` : ''}</p>`;
    h += `<div class="gg-akt"><button type="button" class="gg-btn" data-proj="text" title="Die Liste als Text – zum Kopieren oder Drucken">Als Text</button></div>`;
    h +=
      '<p class="gg-fein">Kosten: grobe Richtwerte 2026 für Material ohne Arbeit, wie in der Holz- und Materialliste; Pflanzen mit Schutz geschätzt. Arbeitsstunden: geschätzte Faustwerte für den Selbstbau – kein Zeitplan.</p>';
    return h;
  }
  function make() {
    if (U.el) return U.el;
    const el = document.createElement('div');
    el.id = 'ggproj';
    el.className = 'gg-pan gg-projekte-pan';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Projekte nach Jahren');
    el.innerHTML =
      '<button type="button" class="gg-sq sm gg-projekte-x" data-proj="zu" aria-label="Schließen" title="Schließen (Esc)"><svg class="gg-ic" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg></button><div class="gg-projekte-in"></div>';
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', klick);
    // what happens in the window stays there (the picture behind neither turns nor zooms nor takes the mouse)
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    el.addEventListener('click', ev => {
      const b = ev.detail > 0 && ev.target.closest ? ev.target.closest('button') : null;
      if (b && document.activeElement === b) b.blur();
    });
    return (U.el = el);
  }
  function render() {
    if (!U.auf || !U.el) return;
    const h = safe(html, '');
    if (h === U.html) return;
    U.html = h;
    U.el.querySelector('.gg-projekte-in').innerHTML = h;
    U.n++;
  }
  // re-render soon (several changes in one frame make one rendering); the frame's properties and bar too
  let neuT = 0;
  function neu() {
    const G = window.GG;
    if (G && G.on && G.neu) G.neu();
    if (!U.auf || neuT) return;
    neuT = requestAnimationFrame(() => {
      neuT = 0;
      render();
    });
  }
  function oeffne() {
    make();
    // one small window under the bar at a time: the frame's own closes
    const pz = document.querySelector('#ggpop:not([hidden]) [data-akt="zu"]');
    if (pz) pz.click();
    U.auf = true;
    U.el.hidden = false;
    U.html = '';
    render();
    neu();
    return true;
  }
  function zu() {
    if (!U.auf) return false;
    U.auf = false;
    if (U.el) U.el.hidden = true;
    neu();
    return true;
  }
  const toggle = () => (U.auf ? (zu(), false) : oeffne());
  function textFenster() {
    const w = window.open('', '_blank');
    if (!w) return void toast('Das Fenster wurde vom Browser blockiert.', 2600);
    w.document.write(
      '<title>Projekte nach Jahren</title><pre style="font:13px/1.45 ui-monospace,monospace;white-space:pre-wrap;max-width:100ch;margin:24px auto;padding:0 16px">' +
        esc(GBPROJ.text(daten(), { datum: new Date().toLocaleDateString('de-DE') })) +
        '</pre>'
    );
    w.document.close();
  }
  function klick(e) {
    const t = e.target;
    const z = t.closest('[data-zeig]');
    if (z) {
      const [art, id] = z.dataset.zeig.split(':'),
        G = window.GG;
      if (G && G.on && G.zeig) G.zeig(art, +id);
      else if (art === 'bau') GBAU.select(+id);
      else if (GPLAN.select) GPLAN.select(+id);
      return;
    }
    const b = t.closest('[data-proj]');
    if (!b || b.disabled) return;
    const k = b.dataset.proj,
      li = b.closest('li'),
      id = li && li.dataset.id ? +li.dataset.id : 0,
      i = li && li.dataset.i !== undefined ? +li.dataset.i : -1;
    if (k === 'zu') zu();
    else if (k === 'text') textFenster();
    else if (k === 'stand' && id) weiter(id);
    else if ((k === 'j-' || k === 'j+') && id) schiebe(id, k === 'j+' ? 1 : -1);
    else if ((k === 'p-' || k === 'p+') && i >= 0) pflanzJahr(i, k === 'p+' ? 1 : -1);
  }
  // ---------------- the section of the properties: year and state of the chosen thing ----------------
  function teilHtml(id) {
    const it = item(id);
    if (!it) return '';
    const j = GBPROJ.jahrOf(it, heute()),
      s = GBPROJ.standOf(it);
    return (
      `<div class="gg-projekte-teil" data-id="${id}">` +
      `<div class="gb-row"><label>Jahr</label><div class="gb-chips"><button type="button" data-proj="j-" aria-label="ein Jahr früher" title="ein Jahr früher"${j <= VON ? ' disabled' : ''}>−</button><span class="gb-az"><b>${j}</b></span><button type="button" data-proj="j+" aria-label="ein Jahr später" title="ein Jahr später"${j >= BIS ? ' disabled' : ''}>+</button></div></div>` +
      `<div class="gb-row"><label>Stand</label><div class="gb-chips">${STAND.map(q => `<button type="button" data-proj="s" data-stand="${q}" aria-pressed="${q === s}">${NAME[q]}</button>`).join('')}</div></div></div>`
    );
  }
  function teilKlick(t, id) {
    const b = t && t.closest ? t.closest('[data-proj]') : null;
    if (!b || b.disabled) return false;
    const k = b.dataset.proj;
    if (k === 'j-' || k === 'j+') schiebe(id, k === 'j+' ? 1 : -1);
    else if (k === 's') setze(id, { stand: b.dataset.stand });
    else return false;
    // a key pressed the button: the section is drawn anew – the focus goes to the same button there
    if (document.activeElement === b) {
      const sel = `.gg-projekte-teil[data-id="${id}"] [data-proj="${k}"]${k === 's' ? `[data-stand="${b.dataset.stand}"]` : ''}`;
      requestAnimationFrame(() => {
        const n = document.querySelector(sel);
        if (n && document.activeElement !== n && !n.disabled) n.focus();
      });
    }
    return true;
  }
  // ---------------- keeping up ----------------
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf'])
    KERN.on(k, () => {
      if (U.auf) neu();
    });
  KERN.on('gbau:modus', d => {
    if (d && !d.on && !(window.GG && window.GG.on)) zu();
  });
  (window.GGQ = window.GGQ || []).push(GG => {
    if (!GG) return;
    if (GG.leiste && GG.leiste.knopf)
      GG.leiste.knopf({
        id: 'projekte',
        order: 30,
        html: () => IC + '<span>Projekte</span>',
        klick: () => toggle(),
        an: () => U.auf,
      });
    if (GG.eigenschaften && GG.eigenschaften.teil)
      GG.eigenschaften.teil({
        id: 'projekt',
        order: 25,
        fuer: sel => !!sel && sel.art === 'bau' && !!item(sel.id),
        html: sel => teilHtml(sel.id),
        klick: (target, sel) => teilKlick(target, sel.id),
      });
    // Esc closes the window first
    if (GG.taste) GG.taste('escape', () => zu(), { wenn: () => U.auf });
    bindTop();
  });
  // the frame's own small window opens (its bar's buttons): ours closes – the frame makes its elements when it starts
  function bindTop() {
    const G = window.GG,
      top = G && G.el && G.el.top;
    if (!top || top.__ggproj) return;
    top.__ggproj = true;
    top.addEventListener('click', () => {
      if (!U.auf) return;
      requestAnimationFrame(() => {
        const p = document.getElementById('ggpop');
        if (p && !p.hidden) zu();
      });
    });
  }
  KERN.on('gg:modus', d => {
    if (d && d.on) bindTop();
    else zu();
  });
  return {
    daten,
    setze,
    schiebe,
    weiter,
    pflanzJahr,
    oeffne,
    zu,
    toggle,
    html,
    teilHtml,
    heute,
    get auf() {
      return U.auf;
    },
    get el() {
      return U.el;
    },
    get n() {
      return U.n;
    },
  };
})();
window.GGPROJEKTE = GGPROJEKTE;
