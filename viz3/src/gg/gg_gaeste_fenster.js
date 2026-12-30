// ===================== natur-gaeste 6b: the window „Gäste einladen“ – what it says (GGGAFEN) =====================
// Three faces of one small window: before the party the occasions as cards, how many come, who and what besides; while it runs the hour, what they are doing, the evening's
// programme to jump along and what one can start oneself; afterwards what the garden still needs, and the shopping list. Only text and markup – what the buttons do is in
// gg_gaeste.js.
//   GGGAFEN.html(S, o) → markup      o: { zuFuss, radio, TASTEN }      GGGAFEN.uhr(minutes)      GGGAFEN.was(F) one line: what they are doing
//   GGGAFEN.zettel(fest, G) → the shopping list as markup · GGGAFEN.zettelText(fest, G) as plain text
import { GBGAFESTE as FE } from '../gbau/gb_gaeste_feste.js';
import { GBGAESTE as R } from '../gbau/gb_gaeste_rein.js';
import { GGORD } from './gg_ordnung.js';
export const GGGAFEN = (() => {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const svg = (d, n = 15, k = 'gg-ic') =>
    `<svg class="${k}" width="${n}" height="${n}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = svg('<circle cx="5.6" cy="5" r="2.3"/><path d="M1.5 13.5c0-2.6 1.7-4.2 4.1-4.2s4.1 1.6 4.1 4.2"/><circle cx="11.3" cy="6" r="1.8"/><path d="M11.6 9.6c1.8 0 2.9 1.2 2.9 3.2"/>'); // prettier-ignore
  // the signs of the occasions
  const BILD = {
    kaffee:
      '<path d="M2.5 6.5h8.5v3.5a3 3 0 0 1-3 3h-2.500a3 3 0 0 1-3-3z"/><path d="M11 7.500h1.200a1.600 1.600 0 0 1 0 3.200H11M5 2.300c-.6.700.6 1.300 0 2.200M8.300 2.300c-.6.700.6 1.300 0 2.200M2 14.500h10"/>',
    offen: '<path d="M2 14V6.500M14 14V6.500M2 7.500c3 0 3-3 6-3s3 3 6 3M5 14V7M8 14V5M11 14V7M2 11h12"/>',
    kinder:
      '<ellipse cx="6" cy="5" rx="2.800" ry="3.400"/><path d="M6 8.500 5.300 9.500h1.400zM6 9.500c-.5 1.800 1 2.600 0 5"/><path d="M9.500 3.200a2.500 3 0 1 1 .8 5.500M11 9.200c.3 1.800-1.400 2.700-2.400 5.300"/>',
    grill:
      '<path d="M2.500 6h11a5.500 4.500 0 0 1-11 0zM5 10l-1.500 4.500M11 10l1.500 4.500M5 2.200c-.6.700.6 1.200 0 2M8 1.700c-.6.700.6 1.200 0 2M11 2.200c-.6.700.6 1.200 0 2"/>',
    geburtstag:
      '<path d="M2.500 13.500V9.500h11v4zM4 9.500V7h8v2.500M8 7V4.500M5.500 7V5M10.500 7V5M8 2.500v.4M5.500 3v.4M10.500 3v.4M2.500 11.300c1.800 1.200 2.700-1 4.500 0s2.700-1 4.500 0c.8.500 1.400.300 2 0"/>',
    wein: '<path d="M5 2h6l-.4 4.200a2.600 2.600 0 0 1-5.200 0zM8 8.800V13.500M5.500 13.800h5M5.300 4.800h5.400"/>',
    film: '<rect x="2" y="3" width="12" height="7.500" rx=".6"/><path d="M7 5.300v3l2.600-1.500zM4 10.500V14M12 10.500V14"/>',
    gluehwein:
      '<path d="M3 6h7.500v5.500a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM10.500 7.500h1.300a1.500 1.500 0 0 1 0 3.500h-1.300M5 2.500c-.5.700.5 1.200 0 2M8 2.500c-.5.700.5 1.200 0 2M13.500 2v2.400M12.300 3.200h2.400"/>',
    nacht:
      '<path d="M1.500 13.500 7 4l5.500 9.500zM7 4 6 2.300M7 4l1-1.700M5.300 13.500 7 9.500l1.700 4M12 2.300a2.300 2.300 0 1 0 2.400 3.200A2 2 0 0 1 12 2.300z"/>',
  };
  const GRUPPE = { tag: 'Am Tag', abend: 'Am Abend und über Nacht' };
  const uhr = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(m) % 60).padStart(2, '0');
  // ---------------------------------------------------------------- before ----------------------------------------------------------------
  function vorher(S) {
    let h = '';
    for (const g in GRUPPE) {
      h += `<h5>${GRUPPE[g]}</h5><div class="gg-gaeste-k">`;
      for (const k in FE.FESTE) {
        const f = FE.FESTE[k];
        if ((f.gruppe === 'tag') !== (g === 'tag')) continue;
        h += `<button type="button" class="gg-gaeste-f${S.fest === k ? ' on' : ''}" data-ga="fest" data-k="${k}" aria-pressed="${S.fest === k}">${svg(BILD[k], 22, 'gg-gaeste-b')}<span>${esc(f.name).replace('rgeb', 'r&shy;geb')}</span></button>`;
      }
      h += '</div>';
    }
    const f = FE.FESTE[S.fest],
      kd = R.kinderZahl(S.fest, S.n),
      min = Math.round((((f.bett ? f.bett + 30 : f.bis) - f.von + (f.bett ? f.bis - f.auf : 0)) / R.TAKT / 60) * 1.05);
    h += `<p class="gg-gaeste-kurz">${esc(f.kurz)}. <span>${uhr(f.von)} bis ${uhr(f.bett ? f.bett : f.bis)} Uhr${f.bett ? ' und der nächste Morgen' : ''}, in etwa ${min} Minuten zu erleben.</span></p>`;
    h += '<h5>Wie viele kommen?</h5><div class="gg-gaeste-r">';
    for (const n of FE.ZAHLEN) h += `<button type="button" class="gg-chip${S.n === n ? ' on' : ''}" data-ga="n" data-n="${n}" aria-pressed="${S.n === n}">${n}</button>`; // prettier-ignore
    h += `<span class="gg-leise">${kd ? (kd === 1 ? 'ein Kind dabei' : kd + ' Kinder dabei') : ''}</span></div>`;
    h += '<h5>Und dazu</h5><div class="gg-gaeste-r">';
    for (const [k, t, w] of [['nachbarn', 'Hubert und Ronald', 'Die beiden Nachbarn kommen auch'], ['schauer', 'Ein Regenschauer', 'Mittendrin regnet es: Wer findet ein Dach?']]) // prettier-ignore
      if (k !== 'schauer' || !f.winter) h += `<button type="button" class="gg-chip${S[k] ? ' on' : ''}" data-ga="${k}" aria-pressed="${!!S[k]}" title="${w}">${t}</button>`; // prettier-ignore
    h +=
      '</div><div class="gg-akt fest"><button type="button" class="gg-btn pri" data-ga="los">Einladen</button><button type="button" class="gg-btn" data-ga="zettel">Einkaufszettel</button></div>';
    return h;
  }
  // ---------------------------------------------------------------- while it runs ----------------------------------------------------------------
  function programm(F) {
    if (!F.programm.length) return '';
    let h = '<ol class="gg-gaeste-p0">';
    F.programm.forEach((p, i) => {
      const an = F.M && !F.M.aus && F.M.id === p.id && p.war,
        aus = p.war && p.ging === false;
      h += `<li class="${an ? 'an' : p.war ? 'war' : ''}${aus ? ' nicht' : ''}"><button type="button" data-ga="sprung" data-i="${i}" title="${an ? 'Läuft gerade' : p.war ? 'Noch einmal ansehen' : 'Dorthin springen'}"><i>${uhr(p.min0 ?? p.min)}</i>${esc(p.name)}</button></li>`; // prettier-ignore
    });
    return h + '</ol>';
  }
  function waehrend(S, o) {
    const F = S.F;
    let h = `<p class="gg-gaeste-lauf"><b data-ga-uhr>${uhr(F.min)}</b><span data-ga-da></span></p><p class="gg-leise" data-ga-was></p>`;
    h += '<h5>Was kommt</h5><div data-ga-prog>' + programm(F) + '</div>';
    h += `<h5>Jetzt gleich${o.zuFuss && !(window.GGFINGER && window.GGFINGER.an()) ? ' <span>Tasten 1 bis 6</span>' : ''}</h5><div class="gg-gaeste-r">`;
    for (const [z, id, name] of o.TASTEN)
      if (id !== 'fuehrung' || o.zuFuss) h += `<button type="button" class="gg-chip" data-ga="mach" data-k="${id}">${o.zuFuss && !(window.GGFINGER && window.GGFINGER.an()) ? `<kbd>${z}</kbd>` : ''}${name}</button>`; // prettier-ignore
    h += `<button type="button" class="gg-chip${o.radio ? ' on' : ''}" data-ga="radio" aria-pressed="${!!o.radio}">Musik</button></div>`; // v26: the one music of the garden
    h += `<div class="gg-akt"><button type="button" class="gg-btn pri" data-ga="fuss">${o.zuFuss ? 'Von oben zusehen' : 'Dazugehen'}</button><button type="button" class="gg-btn" data-ga="gleich" title="Das Fest zu Ende rechnen und gleich sehen, was der Garten braucht">Gleich auswerten</button></div>`;
    return h;
  }
  const da = a => !a.drin && a.zust !== 'draussen' && a.zust !== 'weg' && a.zust !== 'faehrt';
  function wieViele(F) {
    const n = F.G.filter(a => da(a) || (a.drin && a.drin !== 'auto')).length;
    return n === F.n ? `alle ${F.n} sind da` : F.min < F.D.von + 50 ? `${n} von ${F.n} sind da` : `noch ${n} da`;
  }
  function was(F) {
    if (F.eile > 2) return 'Alle schlafen. Die Nacht vergeht.';
    const M = F.M && !F.M.aus ? F.M : null;
    if (M)
      return M.phase === 'kommt'
        ? `${M.name}: Sie kommen zusammen`
        : `${M.name}${M.id === 'schauer' ? ': Wer findet ein Dach?' : ''}`;
    const n = f => F.G.filter(f).length,
      kommt = F.autos ? F.autos.filter(A => A.zust === 'kommt').length : 0,
      T = [
        [kommt, 'fahren gerade vor', 'fährt gerade vor'],
        [n(a => a.traegt && da(a)), 'bringen etwas mit', 'bringt etwas mit'],
        [n(a => a.zust === 'sitzt'), 'sitzen', 'sitzt'],
        [n(a => a.zust === 'steht' && a.tun && a.tun.Q), 'stehen zusammen', 'steht herum'],
        [n(a => a.zust === 'wartet' && a.tun.S.art !== 'klo'), 'stehen am Essen an', 'holt sich Essen'],
        [n(a => a.zust === 'wartet' && a.tun.S.art === 'klo'), 'warten vor der Toilette', 'wartet vor der Toilette'],
        [n(a => a.drin === 'busch'), 'sind kurz verschwunden', 'ist kurz verschwunden'],
        [n(a => a.zust === 'steht' && a.tun && a.tun.ort), 'schauen sich um', 'schaut sich um'],
        [n(a => a.pose === 'warm'), 'wärmen sich am Feuer', 'wärmt sich am Feuer'],
        [n(a => a.zust === 'boden'), 'sitzen im Gras', 'sitzt im Gras'],
        [n(a => a.kind && a.rennt), 'toben', 'tobt'],
      ].filter(q => q[0]);
    return T.slice(0, 5).map(q => q[0] + ' ' + (q[0] === 1 ? q[2] : q[1])).join(' · ') || (n(da) ? 'Sie sind unterwegs' : 'Gleich kommen die Ersten'); // prettier-ignore
  }
  // ---------------------------------------------------------------- afterwards ----------------------------------------------------------------
  function befund(S, q, i) {
    let h = `<li class="${q.lv}${S.wahl === i ? ' an' : ''}"><button type="button" class="gg-gaeste-z" data-ga="zeig" data-i="${i}" title="Im Plan zeigen"><i>${i + 1}</i><span><b>${esc(q.titel)}</b>${esc(q.text)}</span></button>`;
    if (q.abhilfe) h += `<button type="button" class="gg-btn sm" data-ga="hilf" data-i="${i}"${q.erledigt ? ' disabled' : ''}>${q.erledigt ? 'Erledigt' : esc(q.abhilfe.name)}</button>`; // prettier-ignore
    return h + '</li>';
  }
  function nachher(S) {
    const f = FE.FESTE[S.fest],
      oben = S.L.filter(q => q.oben),
      rest = S.L.filter(q => !q.oben);
    let h = `<p class="gg-leise">${esc(f.name)} mit ${S.F ? S.F.n : S.n} Gästen. Das hat sich gezeigt:</p><ol class="gg-gaeste-l">`;
    S.L.forEach((q, i) => q.oben && (h += befund(S, q, i)));
    void oben;
    h += '</ol>';
    if (rest.length) {
      h += `<details class="gg-gaeste-d"${S.mehr ? ' open' : ''}><summary>Was sonst noch auffiel (${rest.length})</summary><ol class="gg-gaeste-l">`;
      S.L.forEach((q, i) => !q.oben && (h += befund(S, q, i)));
      h += '</ol></details>';
    }
    const W = S.welt || {};
    h += `<p class="gg-fein">${W.gebiet === 'wohnen' ? 'Lautstärke nach VDI 3770 geschätzt, Richtwerte der TA Lärm für Wohngebiete.' : 'Lautstärke nach VDI 3770 geschätzt, Richtwerte der TA Lärm für Dörfer.'} ${W.sued ? 'Schatten für den 21. Dezember gerechnet.' : 'Schatten für den 21. Juni gerechnet.'} Preise sind grobe Richtwerte.</p>`;
    h += '<div class="gg-akt fest"><button type="button" class="gg-btn pri" data-ga="nochmal">Noch einmal</button><button type="button" class="gg-btn" data-ga="zettel">Einkaufszettel</button><button type="button" class="gg-btn" data-ga="anders">Anderes Fest</button></div>'; // prettier-ignore
    return h;
  }
  // ---------------------------------------------------------------- the shopping list ----------------------------------------------------------------
  const gruppen = L => {
    const M = new Map();
    for (const q of L) (M.get(q.gruppe) || M.set(q.gruppe, []).get(q.gruppe)).push(q);
    return M;
  };
  function zettel(fest, G) {
    const L = FE.einkauf(fest, G),
      f = FE.FESTE[fest];
    let h = `<p class="gg-leise">${esc(f.name)} für ${G.length} Gäste und dich. Was die Gäste mitbringen, kommt dazu.</p><div class="gg-gaeste-e">`;
    for (const [g, T] of gruppen(L)) {
      h += `<h5>${esc(g)}</h5><ul>`;
      for (const q of T) h += `<li><span>${esc(q.was)}</span><b>${esc(q.menge)}</b><i>${q.eur} €</i></li>`;
      h += '</ul>';
    }
    h += `<p class="gg-gaeste-sum"><span>Zusammen etwa</span><b>${FE.summe(L)} €</b></p></div>`;
    h +=
      '<div class="gg-akt fest"><button type="button" class="gg-btn pri" data-ga="kopieren">Liste kopieren</button><button type="button" class="gg-btn" data-ga="zettelzu">Zurück</button></div>';
    return h;
  }
  function zettelText(fest, G) {
    const L = FE.einkauf(fest, G);
    let t = `Einkaufszettel: ${FE.FESTE[fest].name}, ${G.length} Gäste\n`;
    for (const [g, T] of gruppen(L)) t += `\n${g}\n` + T.map(q => `- ${q.was}: ${q.menge}`).join('\n') + '\n';
    return t + `\nZusammen etwa ${FE.summe(L)} €\n`;
  }
  function html(S, o) {
    let h = GGORD.kopf('gaeste', 'data-ga="zu"', S.zettel ? '<span class="gg-kopf-s">Einkaufszettel</span>' : ''); // v26-praxis
    if (S.zettel) return h + zettel(S.fest, S.zettel);
    return h + (S.stand === 'laeuft' ? waehrend(S, o) : S.stand === 'fertig' ? nachher(S) : vorher(S));
  }
  return { IC, BILD, html, programm, uhr, was, wieViele, zettel, zettelText };
})();
if (typeof window !== 'undefined') window.GGGAFEN = GGGAFEN;
