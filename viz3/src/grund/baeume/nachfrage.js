// ===================== planer: two questions a photo from above cannot answer (NACHFRAGE) =====================
// The step „Das habe ich gefunden“ (funde.js) knows from the air where a house and a tree stand. What it does not see decides whether somebody recognises his garden: the hedge and the
// fence round it, and the roof where the offices have no data about it. Both are asked once, in the panel, with four pictures each; a click on a side of the border asks about that one alone.
// Where the photo shows a hedge at a side, that one is ticked already (ringsum_foto.js), and the question is about the others.
//   const N = NACHFRAGE.baue({ Z, G, linien: the hedges and fences the maps know beyond the border, haus() → the house whose roof nobody knows, or is in doubt | null, neu() })
//     .tafeln() → { ring, dach }   the questions that are open just now, elements      .wort() → a sentence after an answer | null      .gewaehlt → a side was clicked: its question comes first
//     .male(g, L, zug)            the sides that are meant; zug(line, width, bright): draws one
//     .angekreuzt() → { dinge: [thing …], haken: [[x, y] …] }   the hedges from the photo that are ticked just now, and where the ticks belong in the picture
//     .klick([x, y], tol) → true  a side of the border was meant: it is asked about
//     .schwebe([x, y] | null, tol) → true  another side is under the pointer: draw again        .ueber → is one?
//     .zu() → true                the chosen side is let go (Esc, or something else was chosen)
//     .zustand()                  (tests)
import { T } from '../grund_text.js';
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
    ];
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
  const tafel = (was, frage, satz, knoepfe) =>
    E(
      'section',
      { class: 'gp-fr', 'data-frage': was, 'aria-label': T(frage) },
      E('b', {}, T(frage)),
      ...(satz ? [E('p', {}, satz)] : []),
      E('div', { class: 'gp-fu-wz', role: 'group', 'aria-label': T(frage) }, ...knoepfe)
    );

  function baue({ Z, G, linien = [], haus = () => null, neu }) {
    const S = RINGSUM.seiten(G);
    let seite = null, // the side a click has chosen …
      ueber = null, // … and the one under the pointer
      gesagt = false, // an answer was given: how one changes it is said once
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
      gesagt = alle && art !== 'nichts';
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
    function tafeln() {
      const h = seite === null && haus(),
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
      };
    }
    return {
      tafeln,
      wort: () => (gesagt ? E('p', { class: 'gp-fr-wort', role: 'status' }, T('Eingetragen. Ist eine Seite anders, klick sie im Bild an.')) : null), // prettier-ignore
      get gewaehlt() {
        return seite !== null;
      },
      angekreuzt: foto,
      male(g, zug) {
        const W = meint();
        for (const i of W) zug(S[i].linie, seite === null ? 4 : 5.5);
        if (ueber !== null && ueber !== seite) zug(S[ueber].linie, 4);
      },
      klick(p, tol) {
        const i = RINGSUM.bei(G, p, tol);
        if (i === null) return false;
        seite = i === seite ? null : i;
        gesagt = false;
        return true;
      },
      schwebe(p, tol) {
        const i = p && RINGSUM.bei(G, p, tol);
        if (i === ueber) return false;
        ueber = i;
        return true;
      },
      zu() {
        const war = seite !== null || gesagt;
        seite = ueber = null;
        gesagt = false;
        return war;
      },
      get ueber() {
        return ueber !== null;
      },
      zustand: () => ({ seite, ueber, fragt: fragt(), offen: offen(), foto: foto().seiten, seiten: S.length }),
    };
  }
  return { baue };
})();
