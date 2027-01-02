// ===================== planer: the questions a photo from above cannot answer (NACHFRAGE) =====================
// The step „Das habe ich gefunden“ (funde.js) knows from the air where a house and a tree stand. What it does not see decides whether somebody recognises his garden: the hedge and the
// fence round it, the roof of the house where the offices have no data about it, and the roof of the shed, which they hardly ever have. Each is asked once, in the panel, with pictures; a click
// on a side of the border asks about that one alone. Where the photo shows a hedge at a side, that one is ticked already (ringsum_foto.js), and the question is about the others. The shed: first
// which roof, then where it falls to, with four drawings of this very shed as it lies on the photo (daten/kleindach.js). Each click counts at once, so the garden in 3D has it.
//   const N = NACHFRAGE.baue({ Z, G, linien: the hedges and fences the maps know beyond the border, haus() → the house whose roof nobody knows, or is in doubt | null,
//                              klein() → the small building whose roof is asked about | null, hin(id | null): show it well, and the map as it was, neu() })
//     .tafeln() → { ring, dach, klein }   the questions that are open just now, elements      .wort() → a sentence after an answer | null      .gewaehlt → a side was clicked: its question comes
//                                         first      .mitten → the shed has its roof, where it falls to is still to be said: this question stays in sight
//     .male(zug)                  the sides that are meant; zug(line, width): draws one      .gemeint → the small building the question is about | null
//     .angekreuzt() → { dinge: [thing …], haken: [[x, y] …] }   the hedges from the photo that are ticked just now, and where the ticks belong in the picture
//     .klick([x, y], tol) → true  a side of the border was meant: it is asked about
//     .schwebe([x, y] | null, tol) → true  another side is under the pointer: draw again        .ueber → is one?
//     .zu(esc) → true             the chosen side is let go (something else was chosen); esc: and the question where the shed's roof falls to
//     .zustand()                  (tests)
import { T } from '../grund_text.js';
import { KLEINDACH } from '../daten/kleindach.js';
import { RINGSUM } from './ringsum_rein.js';
import { RINGFOTO } from './ringsum_foto.js';
export const NACHFRAGE = (() => {
  const RING = [
      ['hecke', 'Hecke', 'M3 20V9c0-1.500.8-2 2-2h14c1.200 0 2 .5 2 2v11M2 20h20M8 11v1M12 14v1M16 11v1M7 16v.5M17 16v.5'],
      ['zaun', 'Zaun', 'M4 20V8l2-2.500L8 8v12M10 20V8l2-2.500L14 8v12M16 20V8l2-2.500L20 8v12M2 11h20M2 16h20'],
      ['mauer', 'Mauer', 'M3 7h18v13H3zM3 11.300h18M3 15.700h18M9 7v4.300M15.500 7v4.300M6 11.300v4.400M12.500 11.300v4.400M18.500 11.300v4.400M9 15.700V20M15.500 15.700V20'],
      ['nichts', 'Nichts', 'M2 20h20M4 20v-2M9 20v-3M14 20v-2M19 20v-3'],
    ], // prettier-ignore
    DACH = [
      ['sattel', 'Satteldach', 'M5 20v-9M19 20v-9M5 20h14M2.500 13L12 5l9.500 8'],
      ['walm', 'Walmdach', 'M5 20v-7M19 20v-7M5 20h14M2 13l5-7h10l5 7z'],
      ['flach', 'Flachdach', 'M5 20V9M19 20V9M5 20h14M2.500 9h19'],
      ['pult', 'Pultdach', 'M5 20v-7M19 20V8.500M5 20h14M2.500 13.800l19-6.300'],
    ],
    KLEIN = [
      ['flach', 'Flachdach'],
      ['pult', 'Pultdach'],
      ['sattel', 'Satteldach'],
    ],
    // what it is called in the question
    WELCHES = [
      [/garage/, 'Welches Dach hat die Garage?'],
      [/carport|ueberdachung/, 'Welches Dach hat der Carport?'],
      [/laube/, 'Welches Dach hat die Laube?'],
      [/schuppen|gartenhaus|huette/, 'Welches Dach hat der Schuppen?'],
      [/./, 'Welches Dach hat das kleine Gebäude?'],
    ],
    HIMMEL = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'],
    // (the three forms are always drawn of the same shed, each from where one knows it best)
    MUSTER = { typ: 'haus', grundriss: [[0, 0], [4, 0], [4, 3], [0, 3]] }; // prettier-ignore
  const HAKEN = 'M4.500 12.500l5 5 10-11';
  const kennt = h => !!h.dach && h.dach !== 'unbekannt';
  const E = (was, o, ...kinder) => {
    const e = document.createElement(was);
    for (const [k, v] of Object.entries(o)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v); // prettier-ignore
    e.append(...kinder);
    return e;
  };
  function knopf(d, name, o) {
    const b = E('button', { type: 'button', ...o });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
    b.append(T(name));
    return b;
  }
  // a small drawing of a roof (KLEINDACH.bild) on a button: the darker a side, the more of the colour of the writing it has
  const zeichnung = L =>
    `<svg class="gp-fr-bild" viewBox="0 0 56 42" aria-hidden="true">${L.map(t =>
      t.art === 'pfeil'
        ? `<path class="gp-fr-hof" d="${t.d}"/><path class="gp-fr-pfeil" d="${t.d}"/>`
        : `<path d="${t.d}"${t.art === 'first' ? '' : ` fill="currentColor" fill-opacity="${Math.round((1 - t.hell) * 80) / 100}"`}/>`
    ).join('')}</svg>`;
  function bildknopf(h, form, w, name, o) {
    const b = E('button', { type: 'button', ...o });
    b.innerHTML = zeichnung(KLEINDACH.bild(h, form, w, { b: 56, h: 42 }).filter(t => h !== MUSTER || t.art !== 'pfeil')); // prettier-ignore
    b.append(T(name));
    return b;
  }
  const tafel = (was, frage, satz, knoepfe) =>
    E(
      'section',
      { class: 'gp-fr', 'data-frage': was, 'aria-label': T(frage) },
      E('b', {}, T(frage)),
      ...(satz ? [E('p', {}, satz)] : []),
      E('div', { class: 'gp-fu-wz', role: 'group', 'aria-label': T(frage) }, ...knoepfe)
    );

  function baue({ Z, G, linien = [], haus = () => null, klein = () => null, hin = () => {}, neu }) {
    const S = RINGSUM.seiten(G);
    let seite = null, // the side a click has chosen …
      ueber = null, // … and the one under the pointer
      gesagt = '', // an answer was given: how one changes it is said once
      stufe = null, // the shed whose roof was named a moment ago, { id, form }: now where it falls to
      merk = [];
    const alles = () => [...Z.dinge, ...Z.aussen, ...linien],
      foto = () => {
        // (asked for with every picture: reckoned when something has changed)
        if (merk[0] !== Z.dinge || merk[1] !== Z.aussen || merk[2] !== Z.gefragt)
          merk = [Z.dinge, Z.aussen, Z.gefragt, RINGFOTO.gesehen(G, Z.gefragt ? [] : [...Z.dinge, ...Z.aussen])];
        return merk[3];
      },
      offen = () => RINGSUM.offen(G, alles(), S).filter(i => !Z.gesagt.includes(i)),
      fragt = () => !Z.gefragt && (RINGSUM.fragen(G, alles(), S, offen()) || foto().seiten.length > 0),
      meint = () => (seite !== null ? [seite] : fragt() ? offen() : []);
    function antworte(art) {
      const W = meint(),
        alle = seite === null;
      gesagt = alle && art !== 'nichts' ? 'Eingetragen. Ist eine Seite anders, klick sie im Bild an.' : '';
      seite = null;
      Z.ringsum(art, W, alle);
      neu();
    }
    // what the photo has answered already, and what is left to ask
    function vomFoto(F, W) {
      const n = F.length,
        satz =
          n === S.length
            ? T('Das Foto zeigt ringsum eine Hecke.')
            : n === 1
              ? T('An einer von {alle} Seiten zeigt das Foto eine Hecke, sie ist schon angekreuzt.', { alle: S.length })
              : T('An {n} von {alle} Seiten zeigt das Foto eine Hecke, sie sind schon angekreuzt.', {
                  n,
                  alle: S.length,
                });
      return satz + ' ' + (W.length ? T('Und an den anderen?') : T('Ist eine Seite anders, klick sie im Bild an.'));
    }
    // the shed: its roof, then the way it lies. Between the two it has the likeliest one, so whoever goes on without an answer has a roof all the same
    const dran = () => {
      const d = stufe && Z.ding(stufe.id);
      // (taken back, taken away or named anew elsewhere)
      if (stufe && !(d && d.dach === stufe.form)) stufe = null;
      return stufe ? d : seite === null ? klein() : null;
    };
    function gib(h, form, w) {
      Z.aendere(h.id, KLEINDACH.mit(h, form, w ?? KLEINDACH.ueblich(h, form, Z.haeuser())));
      stufe = w === undefined && form !== 'flach' ? { id: h.id, form } : null;
      hin(stufe && h.id);
      gesagt = stufe ? '' : FERTIG;
      neu();
    }
    const FERTIG = 'Eingetragen. Ist es anders, klick das Gebäude im Bild an.';
    function kleinTafel(h) {
      const weiss = tu => knopf('M9 9.200a3 3 0 1 1 4.300 2.700c-.9.500-1.300 1-1.300 2.100M12 17.200v.1', 'Weiß nicht', { 'data-klein': 'weissnicht', class: 'gp-fr-weiss', onclick: () => (tu(), neu()) }); // prettier-ignore
      if (!stufe) {
        const [, frage] = WELCHES.find(([m]) => m.test(h.funktion || '')),
          form = ([id, name]) => bildknopf(MUSTER, id, KLEINDACH.schau(MUSTER, id), name, { 'data-klein': id, onclick: () => gib(h, id) }); // prettier-ignore
        return tafel('klein', frage, T('Es ist im Bild gelb umrandet.'), [...KLEIN.map(form), weiss(() => ((gesagt = ''), Z.gefragtNach(h.id)))]); // prettier-ignore
      }
      const { form } = stufe,
        pult = form === 'pult',
        name = (w, i) => (pult ? HIMMEL[Math.round(w / 45) % 8] : i ? 'quer' : 'längs');
      return tafel(
        'klein',
        pult ? 'Wohin fällt das Dach ab?' : 'Wie liegt der First?',
        pult ? T('Der Pfeil zeigt, wohin der Regen läuft.') : T('Der First ist die oberste Kante.'),
        [
          ...KLEINDACH.wege(h, form).map((w, i) => bildknopf(h, form, w, name(w, i), { 'data-wohin': w, onclick: () => gib(h, form, w) })), // prettier-ignore
          weiss(() => ((stufe = null), (gesagt = FERTIG), hin(null))),
        ]
      );
    }
    function tafeln() {
      const s = dran(),
        h = seite === null && haus(),
        eine = seite !== null,
        W = meint(),
        F = foto().seiten,
        da = eine && RINGSUM.steht(S[seite].linie, alles()),
        satz = eine
          ? T('{n} m lang', { n: Math.round(S[seite].laenge * 10) / 10 }) +
            (F.includes(seite) ? '. ' + T('Das Foto zeigt hier eine Hecke.') : '')
          : F.length
            ? vomFoto(F, W)
            : W.length === S.length
              ? T('Von oben ist dort nichts zu erkennen.')
              : T('An {n} von {alle} Seiten ist von oben nichts zu erkennen.', { n: W.length, alle: S.length }),
        K = W.length
          ? RING.map(([id, n, d]) => knopf(d, n, { 'data-ring': id, 'aria-pressed': String(!!da && da.anteil > 0.4 && da.art === id), onclick: () => antworte(id) })) // prettier-ignore
          : [knopf(HAKEN, 'Stimmt', { class: 'gp-fr-ja', 'data-ring': 'stimmt', onclick: () => antworte('nichts') })];
      return {
        ring:
          !W.length && !F.length
            ? null
            : tafel('ringsum', eine ? 'Was steht an dieser Seite?' : 'Was steht an deiner Grenze?', satz, K),
        dach: !h ? null : tafel('dach', 'Welches Dach hat das Haus?', kennt(h) ? T('Die amtlichen Daten und das Luftbild sagen Verschiedenes.') : T('Darüber gibt es hier keine amtlichen Daten.'),
          DACH.map(([id, n, d]) => knopf(d, n, { 'data-dach': id, ...(kennt(h) ? { 'aria-pressed': String(h.dach === id) } : {}), onclick: () => (Z.aendere(h.id, { dach: id }), neu()) }))), // prettier-ignore
        klein: s && kleinTafel(s),
      };
    }
    return {
      tafeln,
      wort: () => (gesagt ? E('p', { class: 'gp-fr-wort', role: 'status' }, T(gesagt)) : null),
      get mitten() {
        return !!stufe;
      },
      get gewaehlt() {
        return seite !== null;
      },
      angekreuzt: foto,
      get gemeint() {
        return dran();
      },
      male(zug) {
        for (const i of meint()) zug(S[i].linie, seite === null ? 4 : 5.5);
        if (ueber !== null && ueber !== seite) zug(S[ueber].linie, 4);
      },
      klick(p, tol) {
        const i = RINGSUM.bei(G, p, tol);
        if (i === null) return false;
        seite = i === seite ? null : i;
        gesagt = '';
        return true;
      },
      schwebe(p, tol) {
        const i = p && RINGSUM.bei(G, p, tol);
        if (i === ueber) return false;
        ueber = i;
        return true;
      },
      zu(esc) {
        const war = seite !== null || !!gesagt || (esc && !!stufe);
        seite = ueber = null;
        gesagt = '';
        if (esc && stufe) ((stufe = null), hin(null));
        return war;
      },
      get ueber() {
        return ueber !== null;
      },
      zustand: () => ({ seite, ueber, fragt: fragt(), offen: offen(), foto: foto().seiten, seiten: S.length, klein: (dran() || {}).id || null, stufe: stufe && { ...stufe } }), // prettier-ignore
    };
  }
  return { baue };
})();
