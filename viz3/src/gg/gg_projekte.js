// ===================== feat/garten-listen: the project list by year, year and state of a thing in its properties (GGPROJEKTE) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Projektliste mit Jahr und Stand (Idee – geplant – gebaut)“ – the garden is built over years, with
// own wood and own hands; the list says what comes when and what it costs per year (gbau/gb_projekte.js computes it).
// UI: a button „Projekte“ in the frame's top bar (GG.leiste.knopf) opens a small window under the bar (#ggproj, where the frame's own
// „Plan & Listen“ opens – one of the two at a time): on top what this year asks for, then the years 2026 … 2040 that have something, each
// thing with its state chip (a click: Idee → geplant → gebaut → Idee), its year − / + and its cost, the plants with their planting year
// and a rough price, the sums per year. A section of the properties (GG.eigenschaften.teil, order 25): year − / + and the state chips.
// Changes go through GBAU.setOpt (options jahr, stand) and GPLAN.setYear – undo, drafts and saving come with them. Without the frame the
// same window opens through GGPROJEKTE.oeffne(). Nothing runs before the mode starts: only registering; the window is made at first use.
// The year slider (tool „Jahr“ over the view, GG.werkzeug): the garden of a year 2026 … 2040 – planned things of later years and ideas
// leave the 3D garden and the walker's way (GB3D.jahrSicht, nothing built anew; in the plan they stay, veiled, with their year), the
// plants stand at their age in that year (the planner's preview age, as its „Kronen in 5/10/20 Jahren“), wood older than three years
// greys (copies of the wood materials with the same shader program, only the colour differs). „Heute“ ends it: everything as before.
// garten-umbau2 (night of 15./16.12.2026): the jobs of the draft's rebuilding of buildings of today – „Bungalow neu streichen“,
// „Bungalow neu decken“ – stand in the list with state chip, year − / + and cost like the planned things (their year and state live
// beside the change in the draft: GBAU.bestand('umbau', …), one step of „Rückgängig“). The year slider shows a building rebuilt
// from the year of its job on; an idea not at all.
import { $, stage } from '../core/head.js';
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { MAT } from '../core/mats.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { SITEPLAN } from '../world/siteplan.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GB3D } from '../gbau/gb_3d.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GBDA } from '../gbau/gb_vorhanden.js'; // planer-pruefer
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { GBUMBAU } from '../gbau/gb_umbau.js';
import { GGORD } from './gg_ordnung.js';
export const GGPROJEKTE = (() => {
  const U = { auf: false, el: null, html: '', n: 0, wer: '', dran: 0 };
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
    // garten-umbau2: the jobs of the draft's rebuilding (paint, roofing) with their measured cost
    const umbau = safe(() => GBUMBAU.jobs(umbauNun(), heute()), []);
    return GBPROJ.jahre(items, plants, { heute: heute(), umbau });
  }
  const umbauNun = () => (GBAU.state.best || {}).umbau || null;
  // v25-stimmig: the garden over three years, one step of „Rückgängig“ (gbau/gb_projekte.js etappen); what is built keeps its year
  function etappen() {
    const E = GBPROJ.etappen(
        GBAU.state.items.map(it => ({ it, B: safe(() => GBAU.built(it), null) })),
        safe(() => ((window.GGFERTIG && window.GGFERTIG.sitz()) || {}).id, 0)
      ),
      H = Math.min(BIS - 2, heute());
    GBAU.mehrere(() =>
      E.forEach((L, i) => {
        for (const id of L) {
          const it = item(id);
          if (it && !GBPROJ.fertig(it)) it.o.jahr = H + i;
        }
      })
    );
    toast(
      `Auf drei Jahre verteilt: ${H} Hecken, Wasser, Hauptweg und der erste Platz, ${H + 1} die übrigen Wege, Plätze und Häuser, ${H + 2} Beete, Wiesen und Lichter. Bäume zuerst pflanzen, sie brauchen am längsten.`,
      6400
    );
    neu();
    return E.map(L => L.length);
  }
  // (worth offering while a whole garden stands in one single year)
  const einJahr = () => {
    const L = GBAU.state.items.filter(it => !GBPROJ.fertig(it));
    return L.length >= 8 && new Set(L.map(it => GBPROJ.jahrOf(it, heute()))).size === 1;
  };
  // garten-umbau2: year or state of one job of the rebuilding (was: 'farbe' | 'dach') – one step of „Rückgängig“ through GBAU
  function umbauSetze(key, was, w = {}) {
    const job = GBUMBAUREIN.jobs(umbauNun(), null, { heute: heute() }).find(j => j.key === key && j.was === was);
    if (!job) return false;
    const neuW = {};
    if (w.jahr !== undefined) neuW.jahr = Math.max(VON, Math.min(BIS, Math.round(w.jahr)));
    if (w.stand !== undefined && STAND.includes(w.stand)) neuW.stand = w.stand;
    const U = GBUMBAUREIN.mitJob(umbauNun(), key, was, neuW),
      ok = GBAU.bestand('umbau', Object.keys(U).length ? U : null);
    neu();
    return ok;
  }
  const umbauJob = (key, was) =>
    GBUMBAUREIN.jobs(umbauNun(), null, { heute: heute() }).find(j => j.key === key && j.was === was) || null;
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
    if (w.stand === GBDA.STAND)
      ok = GBAU.stehtDa(id, true) || ok; // planer-pruefer
    else if (w.stand !== undefined && STAND.includes(w.stand) && w.stand !== GBPROJ.standOf(it))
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
  // v25-stimmig: a line that stands for several of the same – one click, one step of „Rückgängig“
  function alle(ids, k) {
    if (k[0] === 'p') return GPLAN.alsEins(() => ids.map(i => pflanzJahr(i, k === 'p+' ? 1 : -1)).some(Boolean));
    return GBAU.alsEins(() =>
      ids.map(id => (k === 'stand' ? weiter(id) : schiebe(id, k === 'j+' ? 1 : -1))).some(Boolean)
    );
  }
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
  // v25-stimmig: a line may stand for several of the same (GBPROJ.gleiche); a click on its count shows them one by one
  const einzeln = new Set();
  const liste = (rows, R, frisch) =>
    GBPROJ.gleiche(rows)
      .map(g =>
        g.mehr.length < 2
          ? zeile(g, R, frisch)
          : zeile(g, R, frisch, g.mehr) +
            (einzeln.has(g.art + g.name) ? g.mehr.map(r => zeile(r, R, frisch, null, ' teil')).join('') : '')
      )
      .join('');
  // the name (a click shows the thing; of several one after the other), before it the count
  function nameHtml(r, R, frisch, mehr) {
    const art = r.art === 'bau' ? 'bau' : 'pflanze',
      von = q => (art === 'bau' ? q.id : q.i),
      knopf = `<button type="button" class="gg-projekte-n" data-zeig="${art}:${mehr ? mehr.map(von).join(',') : von(r)}" title="${mehr ? 'Zeigen, eins nach dem anderen' : 'Zeigen'}">${esc(r.name)}${frisch && r.jahr < R.heute ? `<small>seit ${r.jahr}</small>` : ''}</button>`;
    if (!mehr) return knopf;
    const auf = einzeln.has(r.art + r.name);
    return `<span class="gg-projekte-g"><button type="button" class="gg-projekte-zahl" data-proj="einzeln" data-g="${esc(r.art + r.name)}" aria-expanded="${auf}" title="${auf ? 'Wieder in eine Zeile' : 'Jedes für sich zeigen'}">${mehr.length} ×</button>${knopf}</span>`;
  }
  // (a level place, a path without steps: „0 €“ says less than what it takes)
  const preis = r => (r.alles < 0.5 && r.std > 0 ? 'nur Arbeit' : eur(r.alles));
  function zeile(r, R, frisch, mehr, kl = '') {
    // garten-umbau2: a job of the rebuilding – the building is shown by a click on its name
    if (r.art === 'umbau')
      return (
        `<li class="gg-projekte-z um st-${r.stand}" data-um="${esc(r.key)}:${esc(r.was)}"><button type="button" class="gg-projekte-n" data-zeig="bestand:${esc(r.key)}" title="Zeigen">${esc(r.name)}${frisch && r.jahr < R.heute ? `<small>seit ${r.jahr}</small>` : ''}</button>` +
        chip(r.stand) +
        jahrKnoepfe(r.jahr, 'j') +
        `<span class="gg-projekte-k" title="Material gekauft · etwa ${r.std} Stunden Arbeit">${preis(r)}</span></li>`
      );
    if (r.art === 'bau')
      return (
        `<li class="gg-projekte-z st-${r.stand}${kl}" ${mehr ? `data-mehr="${mehr.map(q => q.id)}"` : `data-id="${r.id}"`}>${nameHtml(r, R, frisch, mehr)}` +
        chip(r.stand) +
        jahrKnoepfe(r.jahr, 'j') +
        `<span class="gg-projekte-k" title="${GBPROJ.eigenes(r) ? `alles gekauft · mit eigenem Holz ${eur(r.eigen)}` : 'Material gekauft'} · etwa ${r.std} Stunden Arbeit">${preis(r)}</span></li>`
      );
    return (
      `<li class="gg-projekte-z pf${r.fest ? ' fest' : ''}${kl}" ${mehr ? `data-mehr="${mehr.map(q => q.i)}"` : `data-i="${r.i}"`}>${nameHtml(r, R, frisch, mehr)}` +
      `<span class="gg-chip sm gg-projekte-pf${r.fest ? ' ok' : ''}">${r.fest ? 'gepflanzt' : 'pflanzen'}</span>` +
      jahrKnoepfe(r.jahr, 'p', !r.fest) +
      `<span class="gg-projekte-k" title="grober Preis mit Schutz – geschätzt">≈ ${eur(r.eur)}</span></li>`
    );
  }
  const summe = F =>
    (F.summe.n
      ? `<b>${eur(F.summe.alles)}</b>${GBPROJ.eigenes(F.summe) ? ` · ${eur(F.summe.eigen)} mit eigenem Holz` : ''}`
      : '') +
    (F.pflanzN
      ? `${F.summe.n ? ' · ' : ''}${F.pflanzN} ${F.pflanzN === 1 ? 'Pflanze' : 'Pflanzen'} ≈ ${eur(F.pflanzEur)}`
      : '');
  function html() {
    const R = daten(),
      G = R.gesamt,
      // garten-umbau2: the rebuild's jobs are counted apart from the planned things
      nU = G.umbauN || 0,
      nB = G.summe.n - nU,
      nP = G.pflanzN;
    let h = '';
    if (!nB && !nP && !nU)
      return (
        h +
        '<p class="gg-leise">Noch nichts geplant. Was aus der Bibliothek gesetzt wird, steht hier mit Jahr und Stand – zuerst im laufenden Jahr.</p>'
      );
    h += `<p class="gg-leise">${[nB ? nB + (nB === 1 ? ' Bau' : ' Bauten') : '', nU ? nU + (nU === 1 ? ' Umbau' : ' Umbauten') : '', nP ? nP + (nP === 1 ? ' Pflanze' : ' Pflanzen') : ''].filter(Boolean).join(' · ')} · ${eur(G.summe.alles + G.pflanzEur)}${GBPROJ.eigenes(G.summe) ? ` gekauft · ${eur(G.summe.eigen + G.pflanzEur)} mit eigenem Holz` : ''}</p>`;
    // what this year asks for (and what is left over from earlier years)
    const auf = GBPROJ.raeumen(GBAU.state.best); // v25-stimmig: what is to be cleared away comes before everything else
    h += `<section class="gg-projekte-jetzt"><h5>Steht ${R.heute} an</h5>${auf ? `<p class="gg-leise gg-projekte-raeum">${esc(auf.satz)}</p>` : ''}`;
    h += R.ansteht.length
      ? `<ul>${liste(R.ansteht, R, true)}</ul>`
      : `<p class="gg-leise">Für ${R.heute} ist nichts mehr offen.</p>`;
    h += '</section>';
    for (const F of GBPROJ.belegt(R)) {
      const ist = F.jahr === R.heute && F !== R.frueher && F !== R.spaeter;
      h += `<section class="gg-projekte-jahr${ist ? ' heute' : ''}" data-jahr="${F.jahr}"><header><b>${esc(GBPROJ.fachName(R, F))}</b><span>${summe(F)}</span></header>`;
      if (F.dinge.length || F.pflanzen.length) h += `<ul>${liste(F.dinge, R)}${liste(F.pflanzen, R)}</ul>`;
      else h += '<p class="gg-leise">nichts geplant</p>';
      if (F.summe.n)
        h += `<p class="gg-projekte-s">${GBPROJ.de(F.summe.m3, 2)} m³ Holz · etwa ${Math.round(F.summe.std)} Std. Arbeit${F.ideen.n ? ` · davon Ideen ${eur(F.ideen.alles)}` : ''}${F.gebaut.n ? ` · gebaut ${eur(F.gebaut.alles)}` : ''}</p>`;
      h += '</section>';
    }
    h += `<p class="gg-projekte-ges"><b>Zusammen</b> ${GBPROJ.summeText(G.summe)}${nP ? ` · ${nP} ${nP === 1 ? 'Pflanze' : 'Pflanzen'} ≈ ${eur(G.pflanzEur)}` : ''}</p>`;
    h += `<div class="gg-akt"><button type="button" class="gg-btn pri" data-proj="plan" title="Plan mit Maßen, Bilder der Ansichten, Projekte nach Jahren, Listen, Kosten und Hinweise – zum Drucken oder als PDF">Gartenplan drucken</button><button type="button" class="gg-btn" data-proj="text" title="Die Liste als Text – zum Kopieren oder Drucken">Als Text</button>${einJahr() ? '<button type="button" class="gg-btn" data-proj="etappen" title="Erst Hecken, Wasser, Hauptweg und ein Platz zum Sitzen, dann Wege, Plätze und Häuser, zuletzt Beete, Wiesen und Lichter">Auf drei Jahre verteilen</button>' : ''}</div>`;
    h +=
      '<p class="gg-fein">Kosten: grobe Richtwerte 2026 für Material ohne Arbeit, wie in der Holz- und Materialliste; Pflanzen mit Schutz geschätzt. Arbeitsstunden: geschätzte Faustwerte für den Selbstbau – kein Zeitplan.</p>';
    return h;
  }
  function make() {
    if (U.el) return U.el;
    const el = document.createElement('div');
    el.id = 'ggproj';
    // v26-praxis: the place, size and head of „Dieses Wochenende“ – one tool, „Bauen“
    el.className = 'gg-fenster gg-projekte-pan';
    el.dataset.platz = 'links';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', 'Bauen: Projekte');
    el.innerHTML = GGORD.kopf('projekte', 'data-proj="zu"') + '<div class="gg-projekte-in gg-inhalt"></div>';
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
      const [art, wer] = z.dataset.zeig.split(':'),
        L = wer.split(','); // v25-stimmig: of several the first, with the next click the next
      U.dran = U.wer === wer ? U.dran + 1 : 0;
      U.wer = wer;
      const id = L[U.dran % L.length],
        G = window.GG;
      // garten-umbau2: a building of today (its key is a word) – chosen, and looked at in the Vogelblick
      if (art === 'bestand') {
        if (G && G.on && G.waehle) {
          G.waehle('bestand', id);
          if (G.ansicht && P.mode === 'orbit') G.ansicht('vogel');
        }
        return;
      }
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
    // garten-umbau2: a job of the rebuilding – its state chip, its year
    if (li && li.dataset.um && (k === 'stand' || k === 'j-' || k === 'j+')) {
      const [key, was] = li.dataset.um.split(':'),
        job = umbauJob(key, was);
      if (job)
        umbauSetze(
          key,
          was,
          k === 'stand' ? { stand: GBPROJ.weiter(job.stand) } : { jahr: job.jahr + (k === 'j+' ? 1 : -1) }
        );
      return;
    }
    if (k === 'einzeln') {
      const g = b.dataset.g;
      if (!einzeln.delete(g)) einzeln.add(g);
      neu();
    } else if (li && li.dataset.mehr) alle(li.dataset.mehr.split(',').map(Number), k);
    else if (k === 'zu') zu();
    else if (k === 'text') textFenster();
    else if (k === 'etappen') etappen();
    else if (k === 'plan') {
      if (window.GGGARTENPLAN && window.GGGARTENPLAN.drucke) window.GGGARTENPLAN.drucke();
    } else if (k === 'stand' && id) weiter(id);
    else if ((k === 'j-' || k === 'j+') && id) schiebe(id, k === 'j+' ? 1 : -1);
    else if ((k === 'p-' || k === 'p+') && i >= 0) pflanzJahr(i, k === 'p+' ? 1 : -1);
  }
  // ---------------- the section of the properties: year and state of the chosen thing ----------------
  function teilHtml(id) {
    const it = item(id);
    if (!it) return '';
    const j = GBPROJ.jahrOf(it, heute()),
      s = GBPROJ.standOf(it),
      da = s === GBDA.STAND; // planer-pruefer: it was there before anybody planned – no year
    // (menues-schlank, 22.12.2026: one line – „2026 · geplant“ – until it is clicked, like „Stil“ and „Einrichtung“)
    const auf = !!(window.GG && GG.falt && GG.falt.offen('eig:projekt')),
      // natur-tagebuch: what was noted of it stands with it – one tile less, a house fits the window without scrolling (natur-ordnung)
      buch = window.GGTAGEBUCH && window.GG && window.GG.on ? window.GGTAGEBUCH.teil.html({ art: 'bau', id }) : '';
    return (
      `<details class="gg-falt" data-falt="eig:projekt"${auf ? ' open' : ''}><summary><span class="gg-falt-n">${buch ? 'Wann · Tagebuch' : 'Wann'}</span><span class="gg-falt-w">${da ? '' : j + ' · '}${esc(NAME[s])}</span></summary>` +
      `<div class="gg-projekte-teil" data-id="${id}">` +
      (da
        ? ''
        : `<div class="gb-row"><label>Jahr</label><div class="gb-chips"><button type="button" data-proj="j-" aria-label="ein Jahr früher" title="ein Jahr früher"${j <= VON ? ' disabled' : ''}>−</button><span class="gb-az"><b>${j}</b></span><button type="button" data-proj="j+" aria-label="ein Jahr später" title="ein Jahr später"${j >= BIS ? ' disabled' : ''}>+</button></div></div>`) + // prettier-ignore
      `<div class="gb-row"><label>Stand</label><div class="gb-chips">${[...STAND, ...(GBDA.kann(it.typ) ? [GBDA.STAND] : [])].map(q => `<button type="button" data-proj="s" data-stand="${q}" aria-pressed="${q === s}">${NAME[q]}</button>`).join('')}</div></div>${buch}</div></details>`
    );
  }
  function teilKlick(t, id) {
    if (t && t.closest && t.closest('[data-tb-teil]')) return window.GGTAGEBUCH.teil.klick(t, { art: 'bau', id });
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
  // ---------------- the year slider: the garden of a year ----------------
  const J = {
    on: false,
    jahr: 0,
    age0: 0,
    el: null,
    weg: new Set(),
    aus: [],
    pfl: false,
    grau: new Map(),
    n: 0,
    umWeg: 0,
    umAn: false,
  };
  // garten-umbau2: the draft's rebuilding as it stands in the year y – jobs of later years and ideas left out
  function umbauImJahr(y) {
    const U = GBUMBAUREIN.norm(umbauNun());
    if (!U) return { u: null, weg: 0 };
    let weg = 0;
    for (const j of GBUMBAUREIN.jobs(U, null, { heute: heute() })) {
      if (j.stand !== 'idee' && j.jahr <= y) continue;
      delete U[j.key][j.was];
      weg++;
    }
    return { u: GBUMBAUREIN.norm(U), weg };
  }
  const jMin = () => Math.min(BIS, Math.max(VON, heute()));
  // wood that weathers: the frame's timber, decks and furniture - the painted boards keep their colour (as on the
  // buildings of today): the paint holds the wood
  const holzig = m => !!m && (m === MAT.kvh || m === MAT.plank || m === MAT.larch);
  // a grey copy of a wood material: the same shader program (onBeforeCompile and its cache key go along), only its colour is mixed
  // towards a silver grey of its own brightness – k 0 … 1
  function grauVon(m, k) {
    let L = J.grau.get(m);
    if (!L) J.grau.set(m, (L = {}));
    const kk = Math.round(k * 10) / 10;
    if (L[kk]) return L[kk];
    const c = m.clone();
    c.onBeforeCompile = m.onBeforeCompile;
    c.customProgramCacheKey = m.customProgramCacheKey;
    c.userData = m.userData;
    if (c.color) {
      const y = 0.95 * (0.299 * c.color.r + 0.587 * c.color.g + 0.114 * c.color.b);
      c.color.lerp(c.color.clone().setRGB(y * 1.02, y * 1.02, y * 1.04), kk);
    }
    c.name = (m.name || 'holz') + ':grau' + kk;
    return (L[kk] = c);
  }
  // the meshes of one thing: wood materials swapped for grey copies by its age in the year shown (3 years: a little, 8: more)
  function vergraue(L, alter) {
    const k = alter >= 8 ? 0.55 : alter >= 3 ? 0.3 : 0;
    for (const c of L.group.children) {
      if (!c.isMesh) continue;
      const m0 = c.userData.ggGrau0 || c.material;
      if (!holzig(m0)) continue;
      if (k) {
        c.userData.ggGrau0 = m0;
        c.material = grauVon(m0, k);
      } else if (c.userData.ggGrau0) {
        c.material = m0;
        delete c.userData.ggGrau0;
      }
    }
  }
  function grauWeg() {
    for (const L of GB3D.LIVE.values())
      for (const c of L.group.children)
        if (c.userData && c.userData.ggGrau0) {
          c.material = c.userData.ggGrau0;
          delete c.userData.ggGrau0;
        }
  }
  // the year shown on the garden: things, plants, wood
  function anwenden() {
    const H = heute(),
      y = J.jahr,
      weg = new Set();
    for (const it of GBAU.state.items) if (GBPROJ.standOf(it) === 'idee' || GBPROJ.jahrOf(it, H) > y) weg.add(it.id);
    J.weg = weg;
    if (GB3D.jahrSicht) GB3D.jahrSicht(weg);
    for (const it of GBAU.state.items) {
      const L = GB3D.LIVE.get(it.id);
      if (L && !weg.has(it.id)) safe(() => vergraue(L, y - GBPROJ.jahrOf(it, H)));
    }
    // the plants: the planner's preview age – planted ones that much older, planned ones from their planting year on
    if (GPLAN.state && !J.still) {
      // (natur-jahre: „Jahre“ moves the plants itself)
      GPLAN.state.age = Math.max(0, y - safe(() => GPLAN.year(), H));
      safe(() => GPLAN.view3d());
    }
    // garten-umbau2: the buildings of today wear their new paint and roofing from the year of the job on
    // (not while the frame's „Vorher“ shows the garden of today: gbau/gb_bestand.js has taken the rebuilding off)
    safe(() => {
      const q = umbauImJahr(y);
      J.umWeg = q.weg;
      if (document.body.dataset.ggVorher) return;
      if (q.weg || J.umAn) GBUMBAU.setze(q.u);
      J.umAn = q.weg > 0;
    });
    J.n++;
    redraw();
  }
  const redraw = () => {
    if (P.mode === 'top' && SITEPLAN.S && SITEPLAN.S.on) safe(() => SITEPLAN.drawOverlay());
    markDirty(true);
  };
  // in the plan the things of later years and the ideas stay, veiled, with their year: one plans with them
  const HOOK = {
    draw(pr) {
      if (!J.on || P.mode !== 'top' || !J.weg.size) return '';
      let h = '';
      for (const it of GBAU.state.items) {
        if (!J.weg.has(it.id)) continue;
        const B = safe(() => GBAU.built(it), null);
        if (!B) continue;
        const f = B.foot,
          pts = GBREGELN.corners(it, [-f.hx, f.hx, -f.hy, f.hy + f.ver])
            .map(p => pr(p[0], p[1], 0.06))
            .map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1))
            .join(' '),
          c = pr(it.x, it.y, 0.06),
          idee = GBPROJ.standOf(it) === 'idee';
        h += `<polygon class="gg-projekte-schleier" points="${pts}"/>`;
        h += `<text class="gg-projekte-ab" x="${c[0].toFixed(1)}" y="${(c[1] + 15).toFixed(1)}">${idee ? 'Idee' : 'ab ' + GBPROJ.jahrOf(it, heute())}</text>`;
      }
      return h;
    },
  };
  function jahrHtml() {
    const y = J.jahr,
      H = heute(),
      nB = GBAU.state.items.length - J.weg.size,
      later =
        [...J.weg].filter(id => {
          const it = item(id);
          return it && GBPROJ.standOf(it) !== 'idee';
        }).length +
        safe(
          () => GBUMBAUREIN.jobs(umbauNun(), null, { heute: H }).filter(j => j.stand !== 'idee' && j.jahr > y).length,
          0
        ),
      nP =
        GPLAN.state && GPLAN.state.items
          ? GPLAN.state.items.filter(q => GBPROJ.okJahr(q.jahr) && q.jahr <= y).length
          : 0;
    return (
      `<div class="gg-projekte-jr"><button type="button" class="gg-btn sm" data-jahr="heute" title="Zurück zu heute – alles wie vorher">Heute</button>` +
      `<button type="button" class="gg-sq sm" data-jahr="-" aria-label="ein Jahr zurück" title="ein Jahr zurück"${y <= jMin() ? ' disabled' : ''}>◀</button>` +
      `<input type="range" data-jahr="r" min="${jMin()}" max="${BIS}" step="1" value="${y}" aria-label="Jahr">` +
      `<button type="button" class="gg-sq sm" data-jahr="+" aria-label="ein Jahr weiter" title="ein Jahr weiter"${y >= BIS ? ' disabled' : ''}>▶</button>` +
      `<b class="gg-projekte-jz">${y}</b></div>` +
      `<div class="gg-projekte-jt">Der Garten ${y}: ${nB} ${nB === 1 ? 'Bau' : 'Bauten'}${nP ? ` · ${nP} ${nP === 1 ? 'Pflanze' : 'Pflanzen'}` : ''}${y > H ? ` · Bäume ${y - H} ${y - H === 1 ? 'Jahr' : 'Jahre'} älter` : ''}${later ? ` · ${later} ${later === 1 ? 'kommt' : 'kommen'} später` : ''}</div>`
    );
  }
  function jahrRender(still) {
    if (!J.el) return;
    if (still) {
      const z = J.el.querySelector('.gg-projekte-jz'),
        t = J.el.querySelector('.gg-projekte-jt');
      const tmp = document.createElement('div');
      tmp.innerHTML = jahrHtml();
      if (z) z.textContent = String(J.jahr);
      if (t) t.textContent = tmp.querySelector('.gg-projekte-jt').textContent;
      return;
    }
    J.el.innerHTML = jahrHtml();
  }
  function jahrMake() {
    if (J.el) return J.el;
    const el = document.createElement('div');
    el.id = 'ggjahr';
    el.className = 'gg-pan gg-projekte-jahrbar';
    el.hidden = true;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Jahr');
    (($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-jahr]');
      if (!b || b.disabled) return;
      const k = b.dataset.jahr;
      if (k === 'heute') jahrAus();
      else if (k === '-' || k === '+') zeigeJahr(J.jahr + (k === '+' ? 1 : -1));
    });
    el.addEventListener('input', e => {
      if (e.target.dataset.jahr === 'r') zeigeJahr(+e.target.value, true);
    });
    el.addEventListener('change', e => {
      if (e.target.dataset.jahr === 'r') zeigeJahr(+e.target.value);
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      el.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    // arrows on the slider stay there (the game's keys do not walk)
    el.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') e.stopPropagation();
    });
    el.addEventListener('click', ev => {
      const b = ev.detail > 0 && ev.target.closest ? ev.target.closest('button') : null;
      if (b && document.activeElement === b) b.blur();
    });
    return (J.el = el);
  }
  // y: a year; still: the slider is being dragged (its element stays)
  function zeigeJahr(y, still) {
    if (!J.on) jahrAn(true);
    const j = Math.max(jMin(), Math.min(BIS, Math.round(y)));
    if (j === J.jahr && J.n) return void jahrRender(still);
    J.jahr = j;
    anwenden();
    jahrRender(still);
    neuRahmen();
    return true;
  }
  function jahrAn(v) {
    if (!v) return jahrAus();
    if (J.on) return true;
    J.on = true;
    J.age0 = GPLAN.state ? GPLAN.state.age : 0;
    J.pfl = false;
    J.jahr = jMin();
    J.n = 0;
    jahrMake().hidden = !!J.still; // natur-jahre: under „Jahre“ (gg/gg_jahre.js) only the things of the year, no bar of its own
    document.body.dataset.ggJahr = '1';
    if (!SITEPLAN.hooks.includes(HOOK)) SITEPLAN.hooks.push(HOOK);
    // a change of the plan, the frame's „Vorher | Nachher“: the year is shown anew (sync shows everything again)
    J.aus.push(
      KERN.on('gbau:geaendert', () => {
        if (J.on) anwenden();
      })
    );
    J.aus.push(
      KERN.on('gplan:geaendert', () => {
        if (!J.on) return;
        J.pfl = true;
        anwenden();
      })
    );
    J.aus.push(
      KERN.on('gg:vorher', d => {
        if (J.on && d && !d.on) anwenden();
      })
    );
    anwenden();
    jahrRender();
    neuRahmen();
    return true;
  }
  function jahrAus() {
    if (!J.on) return false;
    J.on = false;
    for (const f of J.aus.splice(0)) safe(f);
    if (GB3D.jahrSicht) safe(() => GB3D.jahrSicht(null));
    safe(grauWeg);
    // garten-umbau2: the whole rebuilding of the draft again („Vorher“ of the frame keeps showing the garden of today)
    if (J.umAn) safe(() => GBUMBAU.setze(document.body.dataset.ggVorher ? null : umbauNun()));
    J.umAn = false;
    J.umWeg = 0;
    J.weg = new Set();
    if (GPLAN.state && !J.still) {
      GPLAN.state.age = J.age0;
      // changed while a year was shown: saved again with the age of before
      safe(() => (J.pfl && GPLAN.changed ? GPLAN.changed() : GPLAN.view3d()));
    }
    const i = SITEPLAN.hooks.indexOf(HOOK);
    if (i >= 0) SITEPLAN.hooks.splice(i, 1);
    if (J.el) J.el.hidden = true;
    J.still = false; // natur-jahre
    document.body.dataset.ggJahr = '';
    redraw();
    neuRahmen();
    return true;
  }
  const neuRahmen = () => {
    const G = window.GG;
    if (G && G.on && G.neu) G.neu();
  };
  // ---------------- keeping up ----------------
  for (const k of ['gbau:geaendert', 'gplan:geaendert', 'gbau:entwurf'])
    KERN.on(k, () => {
      if (U.auf) neu();
    });
  KERN.on('gbau:modus', d => {
    if (d && !d.on && !(window.GG && window.GG.on)) {
      zu();
      jahrAus();
    }
  });
  // a page left while a year is shown must not keep the planner's age
  window.addEventListener('pagehide', () => jahrAus());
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
    // the year slider: a tool over the view, in every view
    // (natur-jahre: „Jahre“ in the bar took its place)
    if (GG.werkzeug && !window.GGJAHRE)
      GG.werkzeug({ id: 'jahr', name: 'Jahr', order: 50, an: () => J.on, schalte: v => jahrAn(!!v) });
    // Esc closes the window first
    if (GG.taste) GG.taste('escape', () => zu(), { wenn: () => U.auf, fenster: 'ggproj' });
    if (GG.melde)
      GG.melde({ id: 'ggproj', name: 'Bauen: Projekte', platz: 'links', el: () => U.el, offen: () => U.auf, zu });
  });
  // (v26-praxis: it stands at the left like every tool – what stands beside what is the window manager's business, gg/gg_fenster.js)
  KERN.on('gg:modus', d => {
    if (d && d.on) return;
    zu();
    jahrAus();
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
    jahr: (y, still) => (y === null || y === false ? jahrAus() : zeigeJahr(y, still)),
    jahrAn,
    jahrAus,
    // natur-jahre: the things of a year without this module's bar (null: off)
    still(y) {
      if (y === null) return J.still ? jahrAus() : false;
      if (J.on && !J.still) jahrAus();
      J.still = true;
      return zeigeJahr(y);
    },
    get jahrNun() {
      return J.on ? J.jahr : null;
    },
    get jahrWeg() {
      return [...J.weg];
    },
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
