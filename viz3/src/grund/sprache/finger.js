// ===================== planer: the words of a page for fingers (FINGERWORT) =====================
// The program speaks of clicking, of the mouse and of its wheel. On a device that knows nothing but fingers the page says tapping instead, in German and in English. The sentences in
// the files stay as they are (the German one is the key of the English table, sprache.js); the hints of the garden with their keys have their own words: gg/gg_finger.js.
//   FINGERWORT.de('Klick in den Plan: so viel Sonne hat die Stelle')   → 'Tipp in den Plan: …'          .en('Click on a month.')   → 'Tap on a month.'
//   FINGERWORT.nur()    a device with fingers only          .an() / .aus()    the German page: every text is read for fingers as it comes / stands again as it was written
export const FINGERWORT = (() => {
  // (no lookbehind: an older iPhone would not read the whole script)
  const ZAHL = '(?:(?:zweite|dritte|erste|nächste|weitere|einzige)[nrm]? )?',
    DE = [
      // (a thing in the hand, gg/gg_zufuss.js: a phone has buttons for it)
      [/\bMausrad dreht, (?:noch ein Klick stellt es hin|Klick stellt hin), Rechtsklick: doch nicht\./g, 'Die runden Knöpfe drehen, „Hinstellen“ stellt es hin, „Doch nicht“ lässt es, wo es war.'], // prettier-ignore
      [/\b(?:tippen oder klicken|klicken oder tippen)\b/g, 'tippen'],
      [/\bKlick oder Tippen\b/g, 'Tippen'],
      [/\b([Mm])it (?:der )?gedrückter Maus(?:taste)?\b/g, '$1it dem Finger'],
      [/\b[Mm]aus gedrückt halten und (ziehen|zeichnen)\b/g, 'mit dem Finger $1'],
      [/\b([Mm])it der Maus\b/g, '$1it dem Finger'],
      [/\bdas Mausrad holt\b/g, 'zwei Finger holen'],
      [/\bdas Mausrad zoomt\b/g, 'zwei Finger zoomen'],
      // (the map: a finger that stays down is a menu on some phones only, a point that was tapped can be deleted on all of them)
      [/, ein Rechtsklick löscht einen\./g, '. Einen Punkt, den du antippst, kannst du löschen.'],
      [/, Enter auch\./g, '.'],
      // (a photo: nothing can be dragged onto a phone, but it has a camera)
      [/^Foto hierher ziehen$/, 'Foto aufnehmen'],
      [/^oder klicken und auswählen$/, 'oder eines auswählen'],
      [/^hierher ziehen oder klicken und auswählen$/, 'aufnehmen oder auswählen'],
      [/\b([Ee])in Rechtsklick\b/g, (_, e) => (e === 'E' ? 'Lange drücken' : 'lange drücken')],
      [/\bKlick für Klick\b/g, 'Punkt für Punkt'],
      [/\bDoppelklick(?= (?:auf|in)\b)/g, 'Doppelt tippen'],
      [/\bDoppelklick\b/g, 'doppelt tippen'],
      // a noun: „mit einem Klick“, „der zweite Klick“, „zwei Klicks“
      [new RegExp(`\\b([Ee]in(?:e[mnrs])?|[Jj]ede[mnrs]?|[Dd]e[mnr]|[Zz]wei|[Dd]rei)( ${ZAHL})Klick(s?)\\b`, 'g'), '$1$2Fingertipp$3'], // prettier-ignore
      // „Klick setzt …“, „Klick: …“ – and what is left is asked of somebody: „Klick auf …“, „klick es an“
      [/\bKlick(?=:| (?:setzt|schließt|zieht|macht|lässt|nimmt|zeigt|benutzt|hebt|zum)\b)/g, 'Tippen'],
      [/\bKlick\b/g, 'Tipp'],
      [/\bklick\b/g, 'tipp'],
      [/([Aa]n|[Hh]in|[Hh]inein)?([Kk])lick(en|st|t|e)\b/g, (_, vor, k, ende) => (vor || '') + (k === 'K' ? 'T' : 't') + 'ipp' + ende], // prettier-ignore
      [/([Aa]n|[Hh]in|[Hh]inein)?geklickt\b/g, '$1getippt'],
      // the keys that stand in a sentence
      [/(^|[.!?] )Strg\+Z (nimmt|holt)\b/g, '$1Der Pfeil oben $2'],
      [/\bStrg\+Z (nimmt|holt)\b/g, 'der Pfeil oben $1'],
      [/\bmit Strg\+Z\b/g, 'mit dem Pfeil oben'],
      [/ ?\bEsc: fertig\./g, ''],
    ],
    EN = [
      [/\bThe mouse wheel turns it, (?:another|a) click puts it down, right click: never mind\./g, 'The round buttons turn it, “Set it in place” puts it down, “Actually, no” leaves it where it was.'], // prettier-ignore
      [/\b([Tt])ap or click\b/g, '$1ap'],
      [/\b([Cc])lick or tap\b/g, (_, c) => (c === 'C' ? 'Tap' : 'tap')],
      [/\bhold the mouse button and (draw|drag)\b/g, '$1 with your finger'],
      [
        /\b(?:with the mouse button held down|holding the mouse button(?: down)?|with the mouse)\b/g,
        'with your finger',
      ],
      [/\bthe mouse wheel (?:zooms|brings)\b/g, m => 'two fingers ' + (/zooms/.test(m) ? 'zoom' : 'bring')],
      [/, a right-click deletes one\./g, '. A point you tap can be deleted.'],
      [/, or press Enter\./g, '.'],
      [/\bDrag a photo here\b/g, 'Take a photo'],
      [/\bdrag here or click and choose\b/g, 'take one or choose one'],
      [/\bor click and choose\b/g, 'or choose one'],
      [/\b([Aa]) right[- ]click\b/g, '$1 long press'],
      [/\b([Dd])ouble[- ]click/g, '$1ouble-tap'],
      [/\bclicking\b/g, 'tapping'],
      [/\bclicked\b/g, 'tapped'],
      [/\bclick(s?)\b/g, 'tap$1'],
      [/\bClick\b/g, 'Tap'],
      [/\bCtrl\+Z (undoes|takes|brings)\b/g, 'the arrow at the top $1'],
      [/(^|[.!?] )the arrow at the top\b/g, '$1The arrow at the top'],
      [/\bwith Ctrl\+Z\b/g, 'with the arrow at the top'],
      [/ ?\bEsc: done\./g, ''],
    ],
    HER = { de: /klick|\bmaus|strg\+z|esc: fertig|hierher ziehen/i, en: /click|mouse|ctrl\+z|esc: done|drag a photo/i }, // prettier-ignore
    lies = (L, her) => s => (her.test(s) ? L.reduce((q, [a, b]) => q.replace(a, b), s) : s),
    de = lies(DE, HER.de),
    en = lies(EN, HER.en);

  const nur = () => typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
  const SPERRE = 'script,style,textarea,noscript,template,[translate="no"],[contenteditable]',
    ALT = new WeakMap(); // text → { de: as it was written, neu: what stands there }
  let seher = null;
  function eins(t) {
    const s = t.data;
    if (!HER.de.test(s) || !t.parentElement || t.parentElement.closest(SPERRE)) return;
    const neu = de(s);
    if (neu === s) return;
    ALT.set(t, { de: s, neu });
    t.data = neu;
  }
  function gehe(w, tu) {
    if (w.nodeType === 3) return tu(w);
    if (w.nodeType !== 1) return;
    const G = document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
    while (G.nextNode()) tu(G.currentNode);
  }
  function an() {
    if (seher || !nur()) return;
    gehe(document.documentElement, eins);
    seher = new MutationObserver(L => {
      for (const m of L) m.type === 'characterData' ? eins(m.target) : m.addedNodes.forEach(k => gehe(k, eins));
    });
    seher.observe(document, { subtree: true, childList: true, characterData: true });
  }
  function aus() {
    if (!seher) return;
    seher.disconnect();
    seher = null;
    gehe(document.documentElement, t => {
      const q = ALT.get(t);
      if (q && q.neu === t.data) t.data = q.de;
    });
  }
  return { de, en, nur, an, aus };
})();
