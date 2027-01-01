// ===================== feat/garten-listen: the garden plan as a document to print (GGGARTENPLAN) =====================
// Falko, 3.12.2026 („alle Vorschläge“): „Ein Gartenplan als PDF (Plan, Bilder, Listen, Kosten, Hinweise) und Bilder der Ansichten zum
// Zeigen.“ „Gartenplan drucken“ opens a page in a new window – A4 with print CSS, so that „Drucken → Als PDF speichern“ gives a clean
// PDF: title, date and draft; the plan with measures (the Maßplan's own drawing and table: GBAU.massplan(), not drawn twice); pictures of
// the views rendered from the page (the Vogelblick over the whole garden, the chosen or the biggest things from their freest side –
// GGANSICHT.richtung); the project list by year with cost (GBPROJ); the timber and material list (GBAU.listText); the plant and shopping
// lists (GPLAN.listText); the adviser's warnings and hints with their reasons; the note on building law. No external libraries.
// planer-pruefer: a whole garden of a hundred things was 26 pages, the plan cut in two, what to buy nowhere added up. Now the plan stands on the first page to a scale (gbau/gb_massblatt.js),
// everything to buy together by the shop (gbau/gb_einkauf.js), the single things small in two columns at the end. The sheet itself: gbau/gb_blatt.js.
// garten-umbau2 (night of 15./16.12.2026): a draft's rebuilding of buildings of today is in the plan too – the buildings outlined
// in the drawing with a row in its table (GBAU.massplan), its jobs among the projects by year, its material in the list.
// Pictures: the camera is set for one frame each (GAME.shot, then the canvas as JPEG) and put back as it was in the same task – one
// picture per task, nothing else changes.
import { GBHINWEIS } from '../gbau/gb_hinweis_rein.js'; // V48
import { KERN } from '../core/kern.js';
import { markDirty } from '../core/assets.js';
import { P } from '../game/walkable.js';
import { toast } from '../audio/audio.js';
import { LAGE } from '../core/gartenrahmen.js';
import { GPLAN } from '../gplan/gplan.js';
import { GBREGELN } from '../gbau/gb_regeln.js';
import { GBAU } from '../gbau/gb_modus.js';
import { GBPROJ } from '../gbau/gb_projekte.js';
import { GGPROJEKTE } from './gg_projekte.js';
import { GBUMBAUREIN } from '../gbau/gb_umbau_rein.js';
import { GBBLATT } from '../gbau/gb_blatt.js'; // planer-pruefer
import { GBEINKAUF } from '../gbau/gb_einkauf.js'; // planer-pruefer
export const GGGARTENPLAN = (() => {
  const S = { n: 0, fertig: 0, ms: 0, bilder: 0 };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      console.warn('gg_gartenplan', e);
      return d;
    }
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const { eur, de } = GBPROJ;
  const heute = () => new Date().toLocaleDateString('de-DE');
  const boden = (x, y) => {
    const z = KERN.ground ? KERN.ground(x, y) : 0;
    return Number.isFinite(z) ? z : 0;
  };
  // ---------------- the Maßplan's parts: its drawing, its table and the styles of the drawing ----------------
  // the room for the drawing on the first page, below the heading and the figures (mm)
  const RAUM = { b: 184, h: 186 };
  function massTeile(o) {
    const T = safe(() => GBAU.massTeile({ ...RAUM, ...o }), null) || {
      css: '',
      svg: '',
      tab: '',
      legende: '',
      sorten: '',
      M: 0,
    };
    return {
      ...T,
      // (only below .gp-plan: the names of the drawing's classes are short)
      css: T.css
        .split('}')
        .map(r => r.trim())
        .filter(r => r.startsWith('.'))
        .map(r => r.replace(/(^|,)\s*\./g, '$1.gp-plan .') + '}')
        .join('\n'),
    };
  }
  // ---------------- pictures of the views ----------------
  // the middle of the garden and a distance that shows it whole
  function garten() {
    // (lage: measured along the garden's own axes)
    const b = (safe(() => GPLAN.site().boundary, null) || []).map(p => LAGE.zurueck(p[0], p[1]));
    if (b.length < 3) return (([cx, cy]) => ({ cx, cy, r: 60 }))(LAGE.nach(0, -20));
    const xs = b.map(p => p[0]),
      ys = b.map(p => p[1]),
      cx = (Math.min(...xs) + Math.max(...xs)) / 2,
      cy = (Math.min(...ys) + Math.max(...ys)) / 2,
      d = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    const m = LAGE.nach(cx, cy);
    return { cx: m[0], cy: m[1], r: clamp(d * 0.85, 30, 90) };
  }
  // the things to show: the chosen one, then the biggest buildings (closed or open), at most n
  function dinge(n) {
    const G = window.GG,
      sel = G && G.sel && G.sel.art === 'bau' ? G.sel.id : GBAU.ui && GBAU.ui.sel,
      its = GBAU.state.items
        .map(it => ({ it, B: safe(() => GBAU.built(it), null) }))
        .filter(e => e.B && !e.B.facts.flaeche && !e.B.facts.linie && GBPROJ.standOf(e.it) !== 'idee');
    its.sort(
      (a, b) =>
        (b.it.id === sel) - (a.it.id === sel) ||
        (b.B.facts.klein ? 0 : 1) - (a.B.facts.klein ? 0 : 1) ||
        b.B.facts.grund - a.B.facts.grund
    );
    return its.slice(0, n);
  }
  // where the pictures look from: the whole garden from above, then the things from their freest side
  function ziele(max) {
    const g = garten(),
      L = [
        {
          titel: 'Vogelblick über den ganzen Garten',
          tgt: [g.cx, g.cy, boden(g.cx, g.cy) + 1],
          r: g.r,
          az: LAGE.az(205),
          el: 36,
        },
      ];
    // garten-umbau2: a building of today rebuilt in this draft – from its freest side (one picture beside planned things, up to
    // three when the draft only rebuilds)
    const um = safe(() => Object.keys(GBUMBAUREIN.norm((GBAU.state.best || {}).umbau) || {}), []),
      nUm = Math.min(um.length, GBAU.state.items.length ? 1 : max - 1);
    for (const key of um.slice(0, nUm)) {
      const b = safe(
        () =>
          GPLAN.site()
            .buildings.filter(q => q.key === key)
            .sort((p, q) => q.foot.length - p.foot.length)[0],
        null
      );
      if (!b || !b.foot || !b.foot.length) continue;
      const x = b.foot.reduce((n, p) => n + p[0], 0) / b.foot.length,
        y = b.foot.reduce((n, p) => n + p[1], 0) / b.foot.length,
        // from its freest side (gg/gg_ansicht.js), else from the north-east
        w = safe(
          () => (window.GGANSICHT && GGANSICHT.richtung ? GGANSICHT.richtung({ art: 'bestand', id: key }, 16) : null),
          null
        );
      L.push({
        titel: `${GBUMBAUREIN.NAME[key] || key} – umgebaut: ${GBUMBAUREIN.was(key, (GBAU.state.best.umbau || {})[key])}`,
        tgt: [x, y, boden(x, y) + 1.4],
        r: 16,
        az: w && Number.isFinite(w.az) ? w.az : 40,
        el: w && Number.isFinite(w.el) ? w.el : 24,
      });
    }
    for (const { it, B } of dinge(max - 1 - (L.length - 1))) {
      const gr = Math.max(B.o.w, B.o.d + B.foot.ver),
        h = B.facts.first || 1,
        r = clamp(gr * 2.6, B.facts.klein ? 5.5 : 8, 30),
        w = safe(
          () => (window.GGANSICHT && GGANSICHT.richtung ? GGANSICHT.richtung({ art: 'bau', id: it.id }, r) : null),
          null
        );
      L.push({
        titel: B.facts.name + ' – von seiner freiesten Seite',
        id: it.id,
        tgt: [it.x, it.y, boden(it.x, it.y) + clamp(h * 0.45, 0.6, 1.2)],
        r,
        az: w && Number.isFinite(w.az) ? w.az : GBREGELN.frontDeg(it) + 28,
        el: w && Number.isFinite(w.el) ? w.el : B.facts.klein ? 24 : 18,
      });
    }
    return L;
  }
  // one picture: the orbit camera at z for one frame (GAME.shot), the canvas as JPEG, the camera back as it was – all in one task, so
  // that neither the main view nor anything per frame ever sees the borrowed camera ('' when the picture shows nothing)
  function bildEins(z) {
    const keep = { mode: P.mode, tgt: P.tgt ? P.tgt.slice() : null, r: P.r, az: P.az, el: P.el };
    try {
      P.mode = 'orbit';
      P.tgt = z.tgt.slice();
      P.r = z.r;
      P.az = z.az;
      P.el = z.el;
      if (window.GGZONEN) window.GGZONEN.zeige(null); // (not with the place finder's red and yellow on the ground)
      GAME.shot();
      const url = GAME.R.domElement.toDataURL('image/jpeg', 0.84);
      return url && url.length > 4000 ? url : '';
    } finally {
      P.mode = keep.mode;
      if (keep.tgt) P.tgt = keep.tgt;
      P.r = keep.r;
      P.az = keep.az;
      P.el = keep.el;
      markDirty(true);
    }
  }
  // the pictures one by one, a short breath between them (a long block of frames can make a weak graphics card give up) → Promise
  async function bilder(max = 4) {
    const out = [];
    if (!window.GAME || !GAME.shot || !GAME.R) return out;
    await window.BILDER?.ruhig(); // (planer: every surface has its photo)
    const t0 = performance.now();
    for (const z of safe(() => ziele(max), [])) {
      const url = safe(() => bildEins(z), '');
      if (url) out.push({ titel: z.titel, url, id: z.id });
      await new Promise(r => setTimeout(r, 40));
    }
    S.ms = Math.round(performance.now() - t0);
    S.bilder = out.length;
    return out;
  }
  // ---------------- the document ----------------
  const CSS = `.gp-zahlen{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin:8pt 0}.gp-zahlen div{padding:6pt 8pt;border-radius:6pt;background:#f1f0ea}.gp-zahlen b{display:block;font:700 13pt/1.2 Georgia,serif}.gp-zahlen small{color:#5d645f;font-size:8.5pt}
.gp-plan h2{margin-top:8pt}.gp-plan svg{display:block;max-width:100%;margin:0 auto;border:.6pt solid #bbb;background:#fff}.gp-lg{margin:2mm 0 0;font-size:8.5pt;color:#444}
tr.gp-summe td{font-weight:600;border-bottom:1.2pt solid #1f2420}tr.gp-jahr td{padding-top:8pt;font:700 11pt/1.2 Georgia,serif;border-bottom:1pt solid #1f2420;break-after:avoid}
.gp-st{display:inline-block;padding:0 6pt;border-radius:8pt;font-size:8.5pt;background:#ecebe4}.gp-st.idee{background:none;border:.6pt dashed #888;color:#666}.gp-st.gebaut{background:#dcebd9;color:#1f5a31}
.gp-bilder{display:grid;grid-template-columns:1fr 1fr;gap:8pt}.gp-bilder figure{margin:0;break-inside:avoid}.gp-bilder figure:first-child{grid-column:1/-1}.gp-bilder img{display:block;width:100%;height:auto;border-radius:4pt;border:.6pt solid #bbb}
figcaption{margin-top:2pt;font-size:8.5pt;color:#5d645f}
ul.gp-hin{list-style:none;margin:4pt 0;padding:0}ul.gp-hin li{margin:0 0 5pt;padding:5pt 8pt;border-radius:5pt;background:#f4e3c8;color:#5e3410;break-inside:avoid}ul.gp-hin li.warn{background:#f6dcd9;color:#7c1a15}
ul.gp-hin b{font:600 8pt/1 ui-monospace,monospace;letter-spacing:.05em;text-transform:uppercase;margin-right:6pt}ul.gp-hin small{display:block;margin-top:2pt;font-size:8.5pt;opacity:.92}`;
  function projekte(R) {
    // the second price only where there is timber of one's own
    const eig = GBPROJ.eigenes(R.gesamt.summe),
      zwei = t => (eig ? `<td class="z">${t}</td>` : '');
    let h = `<table class="gp-proj"><tr><th>Was</th><th>Stand</th><th class="z">gekauft</th>${eig ? '<th class="z">mit eigenem Holz</th>' : ''}<th class="z">Holz</th><th class="z">Arbeit</th></tr>`;
    for (const F of GBPROJ.belegt(R)) {
      if (!F.dinge.length && !F.pflanzen.length) continue;
      h += `<tr class="gp-jahr"><td colspan="${eig ? 6 : 5}">${esc(GBPROJ.fachName(R, F))}</td></tr>`;
      for (const r of GBPROJ.gleiche(F.dinge))
        // v25-stimmig: eight mown paths are one line
        h += `<tr><td>${esc(GBPROJ.malName(r))}</td><td><span class="gp-st ${r.stand}">${GBPROJ.NAME[r.stand]}</span></td><td class="z">${eur(r.alles)}</td>${zwei(eur(r.eigen))}<td class="z">${r.m3 >= 0.005 ? de(r.m3, 2) + ' m³' : '–'}</td><td class="z">≈ ${r.std} Std.</td></tr>`;
      for (const r of GBPROJ.gleiche(F.pflanzen))
        h += `<tr><td>${esc(GBPROJ.malName(r))}</td><td><span class="gp-st${r.fest ? ' gebaut' : ''}">${r.fest ? 'gepflanzt' : 'pflanzen'}</span></td><td class="z">≈ ${eur(r.eur)}</td>${zwei('≈ ' + eur(r.eur))}<td class="z">–</td><td class="z"></td></tr>`;
      const s = F.summe;
      h += `<tr class="gp-summe"><td>Summe ${esc(GBPROJ.fachName(R, F).replace(' (dieses Jahr)', ''))}${F.ideen.n ? ` <span class="gp-leise">(davon Ideen ${eur(F.ideen.alles)})</span>` : ''}</td><td></td><td class="z">${eur(s.alles + F.pflanzEur)}</td>${zwei(eur(s.eigen + F.pflanzEur))}<td class="z">${s.m3 >= 0.005 ? de(s.m3, 2) + ' m³' : '–'}</td><td class="z">${s.std ? '≈ ' + Math.round(s.std) + ' Std.' : ''}</td></tr>`;
    }
    return h + '</table>';
  }
  function hinweise() {
    const G = window.GG;
    let L = G && G.hinweise ? safe(() => G.hinweise(), null) : null;
    if (!L) {
      L = [];
      for (const w of GBAU.warnings || [])
        if (w.lvl === 'warn' || w.lvl === 'hint') L.push({ lv: w.lvl, text: w.text, grund: w.grund || '' });
      for (const w of GPLAN.warnings || [])
        if (w.level === 'warn' || w.level === 'hint') L.push({ lv: w.level, text: w.text, grund: w.why || '' });
    }
    L = L.slice().sort((a, b) => GBHINWEIS.rang(a) - GBHINWEIS.rang(b));
    return GBHINWEIS.gruppen(L); // V48: one matter once, its places behind it
  }
  // what has to be bought: what stands or grows already is not (planer-pruefer)
  function einkauf(R) {
    const offen = GBAU.state.items.filter(it => GBPROJ.standOf(it) !== 'gebaut'),
      F = [R.frueher, ...R.jahre, R.spaeter].filter(Boolean),
      P = new Map(),
      um = F.flatMap(f => f.dinge).filter(r => r.art === 'umbau' && r.stand !== 'gebaut');
    let da = GBAU.state.items.length - offen.length;
    for (const r of F.flatMap(f => f.pflanzen)) {
      if (r.fest) da++;
      else P.set(r.name, { name: r.name, n: ((P.get(r.name) || {}).n || 0) + 1, eur: ((P.get(r.name) || {}).eur || 0) + r.eur }); // prettier-ignore
    }
    const E = GBEINKAUF.zusammen(
      offen.map(it => GBAU.built(it)),
      { pflanzen: [...P.values()], mehr: um.map(r => ({ name: r.name, eur: r.alles })) }
    );
    return { E, da };
  }
  // the whole page; o: { bilder: [{ titel, url }] } – without pictures the section says so
  function html(o = {}) {
    const R = GGPROJEKTE.daten(),
      G = R.gesamt,
      // everything still to build, all in one year: its hours and trees stand in the plan's own table, and no second one by years
      F = GBPROJ.belegt(R).filter(f => f.dinge.length || f.pflanzen.length),
      einJahr = F.length === 1 && F[0].dinge.every(r => r.art === 'bau' && r.stand === 'geplant') && F[0].pflanzen.every(r => !r.fest), // prettier-ignore
      std = new Map(einJahr ? F[0].dinge.map(r => [r.id, r.std]) : []),
      M = massTeile(einJahr ? { std: d => std.get(d.id) || 0, baeume: { n: G.pflanzN, eur: G.pflanzEur } } : {}),
      K = safe(() => einkauf(R), null),
      k = GBAU.state.entw.cur,
      name = safe(() => GBAU.draftName(k), '') || '',
      B = o.bilder || [],
      H = hinweise(),
      nW = H.filter(w => w.lv === 'warn').length,
      np = GPLAN.ready && GPLAN.state && GPLAN.state.items ? GPLAN.state.items.length : 0,
      pfl = np ? safe(() => GPLAN.listText('plan'), '') : '',
      kauf = np ? safe(() => GPLAN.listText('shop'), '') : '',
      // garten-umbau2: the list also when the draft only rebuilds buildings of today
      nU = G.umbauN || 0,
      holz = GBAU.state.items.length || nU ? safe(() => GBAU.listText({ ohneSumme: true, nummern: true }), '') : '';
    const teile = [G.summe.n - nU === 1 ? 'Teil' : 'Teile', ...(nU ? [nU === 1 ? `${nU} Umbau am Bestand` : `${nU} Umbauten am Bestand`] : []), ...(G.ideen.n ? [G.ideen.n === 1 ? `davon ${G.ideen.n} Idee` : `davon ${G.ideen.n} Ideen`] : [])]; // prettier-ignore
    let h = `<section class="gp-zahlen"><div><b>${G.summe.n - nU}</b><small>${teile.map(t => `<span>${t}</span>`).join(' · ')}</small></div>`;
    h +=
      `<div><b>${G.pflanzN}</b><small>${G.pflanzN === 1 ? 'Baum oder Strauch' : 'Bäume und Sträucher'}</small></div>` +
      `<div><b>${eur(G.summe.alles + G.pflanzEur)}</b><small>${GBPROJ.eigenes(G.summe) ? `alles gekauft · ${eur(G.summe.eigen + G.pflanzEur)} mit eigenem Holz` : 'Material und Pflanzen, geschätzt'}</small></div>` +
      `<div><b>≈ ${Math.round(G.summe.std)} Std.</b><small>Arbeit, geschätzt${G.summe.m3 >= 0.05 ? ` · ${de(G.summe.m3, 1)} m³ Holz` : ''}</small></div></section>`;
    h += `<section class="gp-plan"><h2>Plan im Maßstab 1 : ${M.M}</h2>${M.svg}<p class="gp-lg">${M.legende}</p>${M.sorten}</section>`;
    if (M.gruppen && (M.gruppen.length || nU))
      h += `<section class="gp-neu"><h2>Was im Plan steht</h2>${einJahr ? `<p class="gp-leise">${esc(GBPROJ.fachName(R, F[0]).replace(' (dieses Jahr)', ''))} geplant. Kosten: Material ohne Arbeit; Arbeitsstunden: Faustwerte für den Selbstbau.</p>` : ''}${M.tab}</section>`;
    h += `<section${M.gruppen && M.gruppen.length && M.gruppen.length < 9 ? '' : ' class="gp-neu"'}><h2>Ansichten</h2>`;
    h += B.length
      ? `<div class="gp-bilder">${B.map(b => `<figure><img src="${b.url}" alt="${esc(b.titel)}"><figcaption>${esc(b.titel)}</figcaption></figure>`).join('')}</div>`
      : '<p class="gp-leise">Keine Bilder – die Ansichten lassen sich nur im laufenden Modell aufnehmen.</p>';
    h += '</section>';
    if (K && K.E.gruppen.length)
      h += `<section class="gp-neu"><h2>Einkaufen, nach Händler</h2><p class="gp-leise">Alles, was der Plan braucht, zusammengezählt: grobe Richtwerte 2026 für Material ohne Arbeit, vor dem Kauf Angebote einholen.${K.da ? ' Was schon steht oder wächst, ist nicht dabei.' : ''}</p>${GBEINKAUF.tabelle(K.E)}</section>`;
    if (F.length && !einJahr)
      h += `<section class="gp-neu"><h2>Projekte nach Jahren</h2><p class="gp-leise">Was wann kommt und was es im Jahr kostet. Arbeitsstunden: geschätzte Faustwerte für den Selbstbau, kein Zeitplan.</p>${projekte(R)}</section>`;
    h += `<section><h2>Hinweise des Beraters</h2>${
      H.length
        ? `<p class="gp-leise">${nW ? nW + (nW === 1 ? ' Warnung' : ' Warnungen') + ', ' : ''}${H.length - nW} ${H.length - nW === 1 ? 'Hinweis' : 'Hinweise'} – jeweils mit dem Grund.</p><ul class="gp-hin">${H.map(w => `<li class="${w.lv === 'warn' ? 'warn' : 'hint'}"><b>${w.lv === 'warn' ? 'Warnung' : 'Hinweis'}</b>${esc(w.kopf)}${w.L.length > 1 ? ': ' + esc(w.L.map(q => q.kurz).join(', ')) : ''}${w.grund ? `<small>${esc(w.grund)}</small>` : ''}</li>`).join('')}</ul>`
        : '<p>Nichts einzuwenden: Grenzabstand, Bach, Nachbarbauten, Dach, Sonne, Feuerstätte und Pflanzabstände passen.</p>'
    }</section>`;
    // (perennials, hedges and seed: among what there is to buy, above)
    if (pfl || kauf)
      h += `<section><h2>Bäume und Sträucher</h2>${kauf ? `<h3>Einkaufsliste</h3>${GBBLATT.zeilen(kauf)}` : ''}${pfl ? `<h3>Pflanzliste</h3>${GBBLATT.zeilen(pfl)}` : ''}</section>`;
    if (holz)
      h += `<section class="gp-neu"><h2>Einzeln, nach den Nummern im Plan</h2>${GBBLATT.zeilen(holz, 'gb-spalten')}</section>`;
    return GBBLATT.seite({
      titel: `Gartenplan – Entwurf ${esc(k)}${name ? ' ' + esc(name) : ''}`,
      kopf: 'Gartenplan',
      unter: `${GBBLATT.garten()} · Entwurf ${esc(k)}${name ? ' „' + esc(name) + '“' : ''}`,
      rechts: `Stand ${esc(o.datum || heute())}<br>Planungsskizze, unverbindlich`,
      css: CSS + '\n' + M.css,
      inhalt: h + GBBLATT.recht(),
    });
  }
  // the button: a window first (the browser lets it open only on the click) with a word that the plan is coming, then – once that
  // window could show it – the pictures and the page
  function drucke() {
    // (since V59 both gardens go on paper the same way: gg/gg_papier.js; what is below is left for a page without it)
    if (window.GGPAPIER) return window.GGPAPIER.drucke();
    const w = window.open('', '_blank');
    if (!w) {
      toast('Das Fenster wurde vom Browser blockiert.', 2600);
      return false;
    }
    S.n++;
    try {
      w.document.write(
        '<!doctype html><meta charset="utf-8"><title>Gartenplan</title><p style="font:15px system-ui;margin:40px">Der Gartenplan wird erstellt …</p>'
      );
      w.document.close();
    } catch (e) {}
    setTimeout(async () => {
      try {
        const doc = html({ bilder: await bilder() });
        w.document.open();
        w.document.write(doc);
        w.document.close();
        S.fertig++;
      } catch (e) {
        console.warn('gg_gartenplan', e);
      }
    }, 60);
    return true;
  }
  return {
    S,
    html,
    bilder,
    drucke,
    massTeile,
    hinweise,
  };
})();
window.GGGARTENPLAN = GGGARTENPLAN;
