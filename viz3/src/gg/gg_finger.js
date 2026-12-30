// ===================== planer: the garden mode with fingers (GGFINGER) =====================
// A phone has no wheel, no right button and no keys, and the hints of the modules speak of all three. Here a hint becomes one for fingers: tapping for clicking, and
// what a key does becomes a button that presses this key. The modules go on writing their hints for the mouse.
//   GGFINGER.lies('Laube · Klick setzt · R dreht · Mausrad zoomt · Esc legt weg')    → { text: 'Laube · Tippen setzt', knoepfe: [['Drehen', 'r'], ['Weglegen', 'Escape']] }
//   GGFINGER.an()            is this page used with fingers only (and wants to say so: <html data-finger="an">)
//   GGFINGER.druecke('r')    the key, for whoever listens to the keyboard      .halte('w', true / false)   pressed, let go again
//   GGFINGER.zeilen(lines)   the lines of the window „So geht es“ for fingers: their `finger` instead of their `wie`; what only keys can do is left out
//   GGFINGER.tippt(e)        is this the first finger on a page made for fingers – the one whose tap counts as a click
//   GGFINGER.mehr            there has been a second finger since the first came down (they move the view: what ends there is no tap)
//   GGFINGER.beiZwei(fn)     → off; fn is called when the second one comes down (a drag of the first ends)
export const GGFINGER = (() => {
  // parts of a hint that speak of a key: [how they begin or read, the word on the button, the key]
  const TASTE = [
      [/^(R|Mausrad) dreht\b/, 'Drehen', 'r'],
      [/^X mischt neu$/, 'Neu mischen', 'x'],
      [/^Mausrad oder \+/, 'Größer', '+'],
      [/^Mausrad oder \+/, 'Kleiner', '-'],
      [/^Rücktaste: (Ecke |Punkt )?zurück$/, 'Einen zurück', 'Backspace'],
      [/^Doppelklick( oder Eingabe)?: fertig$/, 'Fertig', 'Enter'],
      [/^Entf (löscht|nimmt)/, 'Löschen', 'Delete'],
      [/^(Esc|Q):? (legt (weg|es)|abbrechen|verwirft|beendet|hört|zurück|lässt|Schluss)|^Rücktaste oder (Esc|Q): zurück/, 'Weglegen', 'Escape'],
    ], // prettier-ignore
    // what a finger has no use for
    WEG = /^(Mausrad|Pfeiltasten|Umschalt|Alt|E|Entf|Strg)\b/,
    // a part of a hint for the mouse, whole, and the same for fingers (what stands here is found by the collector of the English sentences) …
    WORT = [
      [/^Klick setzt$/, 'Tippen setzt'],
      [/^Klick setzt noch eins$/, 'Tippen: noch eins'],
      [/^das eben Gesetzte lässt sich gleich ziehen$/, 'Ziehen: verschieben'],
      [/^Klick oder E setzt ab$/, 'Tippen setzt ab'],
      [/^Klick setzt ihn ab$/, 'Tippen setzt ihn ab'],
      [/^Klick(:| je) Ecke$/, 'Tippen: Ecke'],
      [/^Klick: Punkt$/, 'Tippen: Punkt'],
      [/^Klick setzt einen Punkt$/, 'Tippen setzt einen Punkt'],
      [/^Klick setzt die Fläche$/, 'Tippen setzt die Fläche'],
      [/^Klick setzt den Anfang, jeder weitere eine Ecke$/, 'Tippen setzt den Anfang, dann Ecke für Ecke'],
      [/^Klick setzt die erste Ecke, der zweite die Ecke gegenüber$/, 'Tippen setzt die erste Ecke, dann die Ecke gegenüber'],
      [/^Klick setzt die Gilde rund um diesen Punkt$/, 'Tippen setzt die Gilde rund um diesen Punkt'],
      [/^Klick setzt die ganze Ecke$/, 'Tippen setzt die ganze Ecke'],
      [/^Klick stellt es hin$/, 'Tippen stellt es hin'],
      [/^Klick setzt es dort, wo du hinschaust$/, 'Tippen setzt es dort, wo du hinschaust'],
      [/^Klick setzt den Strauch, der nächste Klick den nächsten$/, 'Tippen setzt den Strauch, noch einmal tippen den nächsten'],
      [/^Klick setzt den Baum, der nächste Klick den nächsten$/, 'Tippen setzt den Baum, noch einmal tippen den nächsten'],
      [/^Klick auf eine Hauswand setzt es$/, 'auf eine Hauswand tippen setzt es'],
      [/^Klick in den Garten oder in einen Raum setzt es$/, 'in den Garten oder in einen Raum tippen setzt es'],
      [/^in den Raum klicken setzt es$/, 'in den Raum tippen setzt es'],
      [/^klicken setzt es woanders hin$/, 'tippen setzt es woanders hin'],
      [/^Klick daneben hebt die Auswahl auf$/, 'daneben tippen hebt die Auswahl auf'],
      [/^Möbel anklicken und ziehen$/, 'Möbel antippen und ziehen'],
      [/^Klick: handeln$/, 'Tippen: handeln'],
      [/^nochmal klicken: weg$/, 'noch einmal tippen: weg'],
      [/^Doppelklick: steht fertig da$/, 'doppelt tippen: steht fertig da'],
      [/^Maus gedrückt halten und zeichnen, oder Punkt für Punkt klicken$/, 'mit dem Finger zeichnen oder Punkt für Punkt tippen'],
      [/^auf einem Zaun reiht es sich ein \(Alt frei\)$/, 'auf einem Zaun reiht es sich ein'],
      // … and what is left of those words in a part nobody has thought of
      [/: E nimmt ihn mit, ein Klick setzt ihn ab$/, ': „Umsetzen“ nimmt ihn mit'],
      [/ \(Alt frei\)$/, ''],
      [/Klick oder E\b/, 'Tippen'],
      [/Doppelklick/, 'doppelt tippen'],
      [/ein Klick\b|Klick\b/, 'Tippen'],
      [/anklicken/, 'antippen'],
      [/klicken/, 'tippen'],
    ], // prettier-ignore
    // whole sentences with their keys in them
    SATZ = {
      'Messen: Punkt für Punkt klicken – Ecken und Kanten fangen ein. Eingabe schließt ab, Esc beendet.': [
        'Messen: Punkt für Punkt tippen, Ecken und Kanten fangen ein',
        [['Fertig', 'Enter'], ['Beenden', 'Escape']],
      ],
      'Maßband: E oder Klick setzt den Anfang, wohin du schaust; der zweite Klick hält es fest. M beendet.': [
        'Maßband: Tippen setzt den Anfang, noch einmal hält es fest',
        [['Beenden', 'm']],
      ],
    }; // prettier-ignore
  function lies(t) {
    t = String(t || '');
    if (SATZ[t]) return { text: SATZ[t][0], knoepfe: SATZ[t][1].map(k => k.slice()) };
    const da = /^Der Garten, wie er heute ist\. (\S+) zeigt wieder/.exec(t);
    if (da) return { text: 'Der Garten, wie er heute ist', knoepfe: [['Zurück zum Entwurf', da[1].toLowerCase()]] };
    const text = [],
      knoepfe = [];
    for (const s of t.split(' · ')) {
      const K = TASTE.filter(k => k[0].test(s));
      for (const [, wort, taste] of K) if (!knoepfe.some(k => k[1] === taste)) knoepfe.push([wort, taste]);
      if (K.length || WEG.test(s)) continue;
      text.push(WORT.reduce((q, [a, b]) => q.replace(a, b), s));
    }
    // putting away stands last
    knoepfe.sort((a, b) => (a[1] === 'Escape') - (b[1] === 'Escape'));
    return { text: text.join(' · '), knoepfe };
  }
  const HER = /class="gg-key"|Maus|[Kk]lick/,
    zeilen = L =>
      L.map(z => (z.finger ? { ...z, wie: z.finger } : z.finger === undefined && !HER.test(z.wie) ? z : null)).filter(
        Boolean
      );
  let mq = null;
  function an() {
    const D = typeof document !== 'undefined' && document.documentElement;
    if (!D || !D.dataset || D.dataset.finger !== 'an') return false;
    mq = mq || matchMedia('(hover: none) and (pointer: coarse)');
    return mq.matches;
  }
  function halte(key, an) {
    const o = { key, code: /^[a-z]$/.test(key) ? 'Key' + key.toUpperCase() : key, bubbles: true, cancelable: true };
    document.body.dispatchEvent(new KeyboardEvent(an ? 'keydown' : 'keyup', o));
  }
  function druecke(key) {
    halte(key, true);
    halte(key, false);
  }
  // ---------------- one finger, or two ----------------
  const LIEGT = new Set(),
    HOERT = new Set();
  let mehr = false;
  const tippt = e => e.isPrimary && an();
  function beiZwei(fn) {
    HOERT.add(fn);
    return () => HOERT.delete(fn);
  }
  if (typeof window !== 'undefined' && window.addEventListener) {
    // (heard before everything else in the window: this module is loaded before those that ask)
    window.addEventListener(
      'pointerdown',
      e => {
        if (e.pointerType !== 'touch') return;
        if (e.isPrimary) LIEGT.clear();
        LIEGT.add(e.pointerId);
        mehr = LIEGT.size > 1;
        if (LIEGT.size === 2) for (const fn of HOERT) fn();
      },
      true
    );
    const auf = e => void LIEGT.delete(e.pointerId);
    window.addEventListener('pointerup', auf, true);
    window.addEventListener('pointercancel', auf, true);
  }
  return {
    lies,
    zeilen,
    an,
    druecke,
    halte,
    tippt,
    beiZwei,
    get mehr() {
      return mehr;
    },
  };
})();
if (typeof window !== 'undefined') window.GGFINGER = GGFINGER;
