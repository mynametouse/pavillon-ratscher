// ===================== the bars of the garden mode on a phone (GGDAUMEN) =====================
// Falko, 2.1.2027, 11:04, with his iPhone: „Die Buttons am Handy sind nämlich sehr klein … Und Kästchen scheinen am Handy wirklich klein. Vielleicht muss man das nochmal komplett am
// Handy überlegen, wie dort das Menüdesign aussehen würde.“ Until then a phone had the laptop's bar, pushed together: seven signs without a word, 32 points high, and held across a third
// of the picture. Now it has its own (docs/features/auf-dem-handy.md): above, free in the corners, the garden's name with what it costs, back, forward and the full screen; below, where
// the thumbs are, the three views, the library and „Mehr“. All else stands under „Mehr“, each with its sign and its word. What one taps is at least 48 points high (css/daumen.css).
//   GGDAUMEN.an()                          is this a phone?
//   GGDAUMEN.oben(Z) .unten(Z) .mehr(Z)    the bar above, the one below, the sheet „Mehr“, as HTML. Z is what the frame knows (gg/gg_rahmen.js), and its signs: Z.ic(name, size)
//   GGDAUMEN.klick(e, Z)                   a tap on one of the buttons that exist only here → true when it was one
//   GGDAUMEN.knopf('[data-gg="listen"]')   the element one taps next to get to that button: itself, or „Mehr“ (the lessons and the clips point there)
// The buttons carry the marks they carry on a laptop (data-gg, data-v, data-knopf …): the frame, the clips and the lessons find them by these.
import { VOLLBILD } from '../grund/vollbild/vollbild.js';
export const GGDAUMEN = (() => {
  const an = () => {
    const H = typeof document !== 'undefined' && document.documentElement;
    return !!H && !!H.dataset && H.dataset.handy === '1';
  };
  // signs that only these bars have, drawn on the same field of 16 × 16
  const BILD = {
    voll: '<path d="M2.5 6V2.500H6M10 2.500h3.500V6M13.500 10v3.500H10M6 13.500H2.500V10"/>',
    klein: '<path d="M6 2.500V6H2.500M13.500 6H10V2.500M10 13.500V10h3.500M2.500 10H6v3.500"/>',
    mehr: '<circle cx="3.200" cy="8" r="1.100" fill="currentColor"/><circle cx="8" cy="8" r="1.100" fill="currentColor"/><circle cx="12.800" cy="8" r="1.100" fill="currentColor"/>',
    regler: '<path d="M2.500 5h5.700M12 5h1.500M2.500 11H4M7.800 11h5.700"/><circle cx="10" cy="5" r="1.800"/><circle cx="5.900" cy="11" r="1.800"/>',
    sonne: '<circle cx="8" cy="8" r="2.800"/><path d="M8 1.600v1.700M8 12.700v1.700M1.600 8h1.700M12.700 8h1.700M3.500 3.500l1.200 1.200M11.300 11.300l1.200 1.200M3.500 12.500l1.200-1.200M11.300 4.700l1.200-1.200"/>',
    teilen: '<path d="M8 10V2.200M5.200 4.800 8 2l2.800 2.800"/><path d="M5 7.300H3.500v6.200h9V7.300H11"/>',
    frage: '<path d="M5.700 6a2.400 2.400 0 1 1 3.300 2.200c-.7.300-1 .8-1 1.500v.3"/><path d="M8 12.400v.1"/>',
  }; // prettier-ignore
  const bild = (n, s) =>
    `<svg class="gg-ic" width="${s}" height="${s}" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BILD[n]}</svg>`;
  const voll = () => {
    const art = VOLLBILD.art();
    if (!art || art === 'app') return '';
    const ja = VOLLBILD.an();
    return `<button type="button" class="gd-k" data-gd="voll" aria-pressed="${ja}" aria-label="${ja ? 'Vollbild beenden' : 'Vollbild'}">${bild(ja ? 'klein' : 'voll', 22)}</button>`;
  };
  // ---------------- above: whose garden, what it costs; back, forward, the whole screen ----------------
  function oben(Z) {
    const wo = Z.werkstatt
      ? `<button type="button" class="gd-k gd-name" data-bereich="garten">${Z.ic('left', 18)}<span><b>Zurück zum Garten</b></span></button>`
      : `<button type="button" class="gd-k gd-name" data-gg="entwplus" aria-label="${Z.esc(Z.name || 'Entwurf ' + Z.k)}, ${Z.esc(Z.n ? Z.summe : 'noch nichts geplant')}: benennen, kopieren, wechseln"><span><b>${Z.esc(Z.name || 'Entwurf ' + Z.k)}</b><small>${[Z.name ? 'Entwurf ' + Z.k : '', Z.n ? Z.summe : 'noch nichts geplant'].filter(Boolean).join(' · ')}</small></span></button>`; // prettier-ignore
    const k = (was, wort, aus) =>
      `<button type="button" class="gd-k" data-gg="${was}" aria-label="${wort}"${aus ? ' disabled' : ''}>${Z.ic(was, 22)}</button>`;
    // („Wiederholen“ comes when there is something to do again)
    return `${wo}<span class="gg-sp"></span>${k('undo', 'Rückgängig', !Z.zurueck)}${Z.vor ? k('redo', 'Wiederholen') : ''}${voll()}`;
  }
  // ---------------- below: how one looks at it, what one puts into it, all the rest ----------------
  function unten(Z) {
    const k = (wie, bild_, wort, auf) =>
      `<button type="button" class="gd-t${auf ? ' on' : ''}" ${wie}>${bild_}<span>${wort}</span></button>`;
    return (
      `<span class="gd-sicht" role="group" aria-label="Ansicht">${['plan', 'vogel', 'fuss'].map(v => k(`data-v="${v}" aria-pressed="${v === Z.ansicht}"`, Z.ic(v, 22), Z.ansichten[v], v === Z.ansicht)).join('')}</span>` +
      k(`data-gd="bibliothek" aria-expanded="${Z.bibliothek}"`, Z.ic('plus', 22), 'Bibliothek').replace('gd-t', 'gd-t gd-bib') +
      k(`data-gd="mehr" aria-expanded="${Z.mehr}"`, bild('mehr', 22), 'Mehr')
    ); // prettier-ignore
  }
  // ---------------- „Mehr“ ----------------
  function mehr(Z) {
    const kachel = (wie, zeichen, wort, klein) =>
      `<button type="button" class="gd-kachel" ${wie}>${zeichen}<span><b>${wort}</b>${klein ? `<small>${klein}</small>` : ''}</span></button>`;
    const K = [
      Z.zeit && kachel('data-knopf="jahreszeit"', bild('sonne', 24), 'Jahreszeit und Licht', Z.esc(Z.zeit)),
      kachel('data-gg="listen"', Z.ic('list', 24), 'Plan und Kosten', Z.n ? Z.summe : 'noch nichts geplant'),
      kachel('data-gg="hinweise"', Z.ic(Z.warnt ? 'warn' : 'check', 24), Z.warnt ? 'Hinweise' : 'Tipps', Z.esc(Z.rat)),
      Z.geniessen && kachel('data-bereich="geniessen"', Z.ic('blatt', 24), 'Genießen', 'im Garten umhergehen'),
      Z.werk && kachel('data-bereich="werkstatt"', Z.ic('holz', 24), 'Werkstatt', 'einrichten, zusehen'),
      Z.vorschlaege && kachel('data-gg="vorschlaege"', Z.ic('idee', 24), 'Vorschläge', 'gleich im Garten ansehen'),
      Z.teilen && kachel('data-akt="teilen"', bild('teilen', 24), 'Teilen', 'Garten verschicken'),
      kachel('data-nur', Z.ic('eye', 24), 'Nur der Garten', 'alle Knöpfe weg'),
      kachel('data-hilfe', bild('frage', 24), 'So geht es', 'kurze Filme'),
      kachel('data-gg="menu"', bild('regler', 24), 'Einstellungen', Z.jeder ? 'Ton und Grafik' : 'Ton, Grafik, Spiel'),
    ].filter(Boolean); // prettier-ignore
    // (a tool with parts: each of them one tap away)
    const teil = t =>
      `<button type="button" class="gg-chip${t.an ? ' on' : ''}" aria-pressed="${!!t.an}" ${t.wie}>${Z.esc(t.name)}</button>`;
    const zeile = w =>
      `<div class="gd-werk"><button type="button" class="gd-zeile${w.an && !w.teile ? ' on' : ''}" ${w.wie}>${w.bild}<span><b>${Z.esc(w.name)}</b><small>${Z.esc(w.satz)}</small></span></button>${w.teile ? `<div class="gd-teile">${w.teile.map(teil).join('')}</div>` : ''}</div>`;
    return (
      `<h4>Mehr</h4><div class="gd-kacheln">${K.join('')}</div>` +
      `<h5>Werkzeuge</h5><div class="gd-zeilen">${Z.werkzeuge.map(zeile).join('')}</div>` +
      `<div class="gd-fuss">${Z.fuss.map(([wie, wort]) => `<button type="button" class="gg-btn" ${wie}>${wort}</button>`).join('')}</div>`
    ); // prettier-ignore
  }
  // what one taps to get to a button that stands in the bar on a laptop (a selector without its bar): the button itself where it is to be seen, its tile in the open „Mehr“, before that „Mehr“
  const sieht = e => !!e && e.getClientRects().length > 0;
  function knopf(was) {
    const L = [
      ...document.querySelectorAll(`#ggtop ${was},#gghebel ${was},#ggpop:not([hidden])[data-k="mehr"] ${was}`),
    ];
    return L.find(sieht) || (an() ? document.querySelector('#gghebel [data-gd="mehr"]') : null);
  }
  function klick(e, Z) {
    const b = e.target.closest && e.target.closest('[data-gd]');
    if (!b) return false;
    const a = b.dataset.gd;
    if (a === 'voll') VOLLBILD.schalte();
    else if (a === 'mehr') Z.pop('mehr');
    else if (a === 'bibliothek') Z.bibliothek();
    return true;
  }
  return { an, oben, unten, mehr, klick, knopf, hoer: fn => VOLLBILD.hoer(fn) };
})();
if (typeof window !== 'undefined') window.GGDAUMEN = GGDAUMEN;
