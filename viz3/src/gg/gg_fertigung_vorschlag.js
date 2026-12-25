// ===================== V42: the window „Werkstatt-Vorschläge“ (GGFVOR) =====================
// Falko, 25.12.2026, 0:23: „Es wäre gut, wenn du dann auch komplette Gestaltungsvorschläge machst für die unterschiedlich abgestufte Effizienz und Kostenplanung.“ Five workshops side by
// side: today's, faster, with the router, the cell, the line. For each the ground plan beside the mill as the film has it (fert/fert_vorschlag.js draws and reckons, in this garden, with
// its trees and what stands there), what it costs, which roof, which floor, how much power, minutes and money a board, what the step before has not. From here into the film or the garden.
//   GGFVOR.zeige(on, stufe)      .S { an, id, wahl, V: Map stufe → V }        .html()  the window's inside (tests)
import { $, stage } from '../core/head.js';
import { FABLAUF } from '../fert/fert_ablauf.js';
import { FVORSCHLAG } from '../fert/fert_vorschlag.js';
import { GGFKETTE as K } from './gg_fertigung_kette.js';
import { GGFPLATZ } from './gg_fertigung_platz.js';
export const GGFVOR = (() => {
  const S = { an: false, id: 'halb', wahl: 'noetig', V: new Map(), el: null, uhr: 0 },
    STUFEN = FABLAUF.STUFEN.map(q => q.id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
    eur = v => Math.round(v).toLocaleString('de-DE') + '\u00a0€',
    cent = v => v.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€',
    zahl = (v, n = 0) => v.toLocaleString('de-DE', { maximumFractionDigits: n }),
    und = L => (L.length > 1 ? L.slice(0, -1).join(', ') + ' und ' + L[L.length - 1] : L[0] || ''),
    // a sum one can keep in mind
    rund = v => (v < 1000 ? 10 : v < 20000 ? 100 : 500) * Math.round(v / (v < 1000 ? 10 : v < 20000 ? 100 : 500));
  const vor = id => STUFEN[STUFEN.indexOf(id) - 1];
  // (null: no mill to lay it out at)
  function rechne(id) {
    if (!S.V.has(id)) S.V.set(id, GGFPLATZ.entwurf(id, { dach: S.wahl }));
    const V = S.V.get(id);
    return V ? FVORSCHLAG.waehle(V, S.wahl, (vor(id) && S.V.get(vor(id))) || null) : null;
  }
  // ---------------------------------------------------------------- what stands in it ----------------------------------------------------------------
  const WAHL = [
    ['noetig', 'Nur das Nötige', 'Was nicht nass werden darf'],
    ['alles', 'Alles', 'Auch was nass werden dürfte'],
    ['plane', 'Erst einmal Planen', 'Abdecken nach jeder Arbeit'],
  ];
  const karten = () =>
    `<div class="fv-karten" role="group" aria-label="Stufe">${FABLAUF.STUFEN.map(s => {
      const V = S.V.get(s.id);
      return `<button type="button" data-fv="${s.id}" aria-pressed="${s.id === S.id}"><b>${esc(s.name)}${s.zukunft ? '<i>Zukunft</i>' : ''}</b><span><em>${V ? zahl(V.zeit.m) : '…'}</em> min je Brett</span><span><em>${V ? eur(rund(V.eur.alles[0])) : '…'}</em></span></button>`; // prettier-ignore
    }).join('')}</div>`;
  function dachText(V) {
    const D = V.dach;
    if (D.wahl === 'plane')
      return D.planen
        ? `${D.planen === 1 ? 'Eine Plane' : D.planen + ' Planen'} mit Ösen, abdecken nach jeder Arbeit. Geölt wird nur bei trockenem Wetter.`
        : 'Alles, was trocken bleiben muss, steht schon unter Dach.';
    if (!D.L.length) return 'Alles, was trocken bleiben muss, steht schon unter Dach.';
    const L = D.L.map(q => `${zahl(q.w, 1)} × ${zahl(q.d, 1)} m`),
      offen = D.offen.length
        ? ` Im Freien ${D.offen.length === 1 ? 'bleibt' : 'bleiben'} ${und(D.offen.map(q => (q === 'Wässerplatz' ? 'der Wässerplatz' : 'die ' + q)))}.`
        : '';
    return `${und(L)}, Kantholz und Blech, als Lagerzelt ab ${eur(D.zelt[0])}.${offen}${D.krone ? ' Den Baum daneben zurückschneiden.' : ''}`;
  }
  // (what it is and what it costs in one line, a word to it below)
  const zeile = (name, was, v, text, x = '') =>
    `<div class="fv-zeile"><h4>${name}<small>${was}</small></h4><b>${eur(v)}</b>${text ? `<p>${text}</p>` : ''}${x}</div>`;
  function gewinn(G) {
    const m = Math.round(G.m),
      mehr = G.kosten > 0 ? `, ${eur(rund(G.kosten))} mehr` : '';
    return `<b>Gegenüber „${esc(G.name)}“:</b> ${m} ${m === 1 ? 'Minute' : 'Minuten'} und ${cent(G.eur)} weniger je Brett${mehr}.${G.ab ? ` Bezahlt nach rund ${zahl(rund(G.ab))} Brettern.` : ''}`; // prettier-ignore
  }
  // what each choice of roof would cost here
  const preis = (V, wahl) =>
    ((V.je = V.je || {})[wahl] ??= (wahl === V.dach.wahl ? V.dach : FVORSCHLAG.dach(V, wahl)).eur[0]);
  function rechts(V) {
    const { eur: E, strom: P, boden: B, dach: D, zeit: Z, gewinn: G } = V,
      n = V.L.length,
      wahl = `<div class="fv-wahl" role="group" aria-label="Dach">${WAHL.map(([id, name, sagt]) => `<button type="button" data-fvd="${id}" aria-pressed="${id === S.wahl}" title="${sagt}">${name}<small>${eur(preis(V, id))}</small></button>`).join('')}</div>`; // prettier-ignore
    return `<div class="fv-summe"><b>${eur(rund(E.alles[0]))}</b><span>gebraucht, selbst gebaut, Baumarkt.<br>Neu und solide bis ${eur(rund(E.alles[1]))}.</span></div>
<div class="fv-brett"><div><b>${zahl(Z.m)}</b><span>Minuten<br>je Brett</span></div><div><b>${cent(Z.eur)}</b><span>kostet<br>ein Brett</span></div><div><b>${zahl(Z.tag)}</b><span>Bretter<br>am Tag</span></div></div>
<div class="fv-kosten">${zeile('Geräte', n > 1 ? `${n} Anschaffungen, Liste unter dem Plan` : 'nur ein Rollwagen, alles andere habt ihr', E.geraete[0])}
${zeile('Dach', `nötig für ${zahl(D.muss)} m², da ${D.da ? `für ${zahl(D.da)} m²` : 'ist keins'}`, E.dach[0], dachText(V), wahl)}
${zeile('Boden', `${zahl(B.m2 + B.kies)} m²`, E.boden[0], `${B.satz}${B.osb ? ` Zum Anfangen reicht OSB auf Paletten, ${eur(B.osb[0])}.` : ''}`)}
${zeile('Strom', `bis ${zahl(P.kw, 1)} kW zugleich`, E.strom[0], `${P.satz}${P.m ? ` ${P.braucht}.` : ''}`)}</div>
<p class="fv-gewinn">${G ? gewinn(G) : `So arbeitet ihr jetzt. Neu sind nur ${S.wahl === 'plane' ? 'Planen' : 'Dach, Splitt'} und ein Rollwagen: Was trocken bleiben muss, bleibt trocken.`}</p>`;
  }
  // the drawing: as wide as its place, so high that legend and the first machines are still seen below it
  function bild(V, breite) {
    const i = S.el && S.el.querySelector('.gg-inhalt'),
      h = ((i && i.clientHeight) || 432) - 128;
    return FVORSCHLAG.svg(V, { nord: V.nord, breite: Math.max(640, breite), hoehe: Math.max(280, Math.min(520, h)) });
  }
  function links(V) {
    const w = S.el && S.el.querySelector('.fv-bild');
    return `<p class="fv-satz">${esc(V.satz)}</p>
<div class="fv-bild">${bild(V, (w && w.clientWidth) || 800)}</div>
<p class="fv-leg"><i class="weg"></i>Weg des Holzes, ${zahl(V.m)} m, in der Reihenfolge der Zahlen${V.dach.L.length ? '<i class="dach"></i>Dach' : ''}${V.boden.art === 'platten' ? '<i class="boden"></i>Gehwegplatten' : ''}</p>
<ul class="fv-geraete">${V.L.map(q => `<li><span>${esc(q.name)}</span><small>${q.wie}</small><b>${eur(q.eur[0])}</b></li>`).join('')}</ul>`;
  }
  function innen() {
    const V = S.V.get(S.id);
    if (V) return `<div class="fv-links">${links(V)}</div><div class="fv-rechts">${rechts(V)}</div>`;
    return `<p class="fv-leer">${V === null ? 'Die Blockbandsäge steht nicht in der Werkstatt. An ihr wird alles andere ausgerichtet: Stell sie zuerst auf.' : 'Der Grundriss wird für euren Garten gerechnet …'}</p>`; // prettier-ignore
  }
  const KREUZ =
    '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
  const html = () =>
    `<header class="gg-kopf"><b>Werkstatt-Vorschläge</b><span class="gg-kopf-d">Fünf Stufen für eure Bretter, geplant für den Platz an der Säge</span><button type="button" class="gg-sq sm gg-kopf-x" data-akt="zu" title="Schließen (Esc)" aria-label="Schließen">${KREUZ}</button></header>
${karten()}<div class="gg-inhalt fv">${innen()}</div>
<footer class="fv-fuss"><small>Richtpreise aus Baumärkten und Anzeigen, Dezember 2026, zum Teil geschätzt. Bevor ihr ein Dach baut, beim Bauamt fragen.</small><button type="button" class="gg-btn" data-akt="film">Im Film ansehen</button><button type="button" class="gg-btn acc" data-akt="garten">So in den Garten stellen</button></footer>`;
  // ---------------------------------------------------------------- on, off ----------------------------------------------------------------
  function neu() {
    const e = S.el,
      f = document.activeElement && e.contains(document.activeElement) ? document.activeElement.dataset : null,
      oben = (e.querySelector('.gg-inhalt') || {}).scrollTop || 0;
    e.innerHTML = html();
    // (the drawing is as wide as its place: that is known once it stands there)
    const V = S.V.get(S.id),
      b = V && e.querySelector('.fv-bild');
    if (b && b.clientWidth) b.innerHTML = bild(V, b.clientWidth);
    e.querySelector('.gg-inhalt').scrollTop = oben;
    const q = f && (f.fv ? `[data-fv="${f.fv}"]` : f.fvd ? `[data-fvd="${f.fvd}"]` : '');
    if (q && e.querySelector(q)) e.querySelector(q).focus({ preventScroll: true });
  }
  // the one that is looked at first, then the others in the pauses: each takes a moment
  function weiter() {
    clearTimeout(S.uhr);
    const fehlt = S.an && [S.id, vor(S.id), ...STUFEN].find(id => id && !S.V.has(id));
    if (!fehlt) return;
    S.uhr = setTimeout(() => {
      if (!S.an) return;
      rechne(fehlt);
      for (const id of STUFEN) if (S.V.get(id)) rechne(id);
      neu();
      weiter();
    }, 30);
  }
  function mache() {
    if (S.el) return S.el;
    const e = (S.el = document.createElement('section')),
      G = window.GG && window.GG.on ? window.GG : null,
      bib = G && G.el && G.el.bib;
    e.id = 'ggfvor';
    e.className = 'gg-fenster';
    e.dataset.platz = 'ganz';
    e.hidden = true;
    e.setAttribute('aria-label', 'Werkstatt-Vorschläge');
    ((bib && bib.parentNode) || ($('npcpanel') && $('npcpanel').parentNode) || stage).appendChild(e);
    e.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      const { fv, fvd, akt } = b.dataset;
      if (akt === 'zu') return zeige(false);
      if (akt === 'film' || akt === 'garten') return hin(akt);
      if (fv) S.id = fv;
      else if (fvd) S.wahl = fvd;
      else return;
      for (const id of STUFEN) if (S.V.get(id)) rechne(id);
      neu();
      weiter();
    });
    for (const k of ['pointerdown', 'pointerup', 'wheel', 'dblclick', 'contextmenu', 'touchstart'])
      e.addEventListener(k, ev => ev.stopPropagation(), { passive: true });
    return e;
  }
  // the sheet takes over at the stage one has chosen here
  function hin(akt) {
    const F = window.GGFERTIGUNG;
    if (!F || !S.V.get(S.id)) return;
    zeige(false);
    K.Z.stufe = S.id;
    K.merke();
    if (akt === 'film') return void F.block({ stufe: S.id });
    F.zeige(true);
    F.einrichten({ dach: S.wahl });
  }
  function zeige(an = !S.an, id) {
    S.an = !!an;
    const e = mache();
    e.hidden = !S.an;
    clearTimeout(S.uhr);
    if (!S.an) return;
    // (the garden, the board or the prices may be others by now)
    S.V.clear();
    S.id = STUFEN.includes(id) ? id : STUFEN.includes(K.Z.stufe) ? K.Z.stufe : 'halb';
    neu();
    weiter();
  }
  (window.GGQ = window.GGQ || []).push(GG => {
    if (GG && GG.melde)
      GG.melde({
        id: 'ggfvor',
        name: 'Werkstatt-Vorschläge',
        platz: 'ganz',
        el: () => S.el,
        offen: () => S.an,
        zu: () => zeige(false),
      });
  });
  return { S, zeige, html, rechne };
})();
window.GGFVOR = GGFVOR;
