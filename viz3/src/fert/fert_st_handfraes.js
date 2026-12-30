// V50: the routing place one works by hand, as one watches it – every grip from the trolley to the trolley (fert/fert_handfraes.js says how, gg/gg_fs_handfraes.js draws it)
// Falko, 26.12.2026, 21:03: „… genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte und physische, prozessuale Sinnhaftigkeit von Aufbau und einzelnen Schritten“
// Every step is a row of grips: griffe [[name, seconds, what more it needs] …]; the scene plays them one after the other, each begins where the last one has left everything.
import { FSTATION } from './fert_station.js';
import { FHANDF } from './fert_handfraes.js';
const komma = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
// (glasses first: their arms go under the rings of the ear defenders)
const AUF = [['auf', 2.3, 'brille'], ['auf', 2.6, 'ohr']], // prettier-ignore
  AB = [['ab', 1.9, 'ohr'], ['ab', 1.8, 'brille']]; // prettier-ignore
const WORT = ['', 'einer Runde', 'zwei Runden', 'drei Runden'];
FSTATION.neu({
  id: 'handfraes',
  schritt: ['planen-o', 'rille', 'kante', 'planen-u', 'schweizer'],
  wege: ['bruecke', 'platz'],
  beispiel: { 'planen-o': 'bruecke', 'planen-u': 'bruecke', rille: 'platz', kante: 'platz', schweizer: 'platz' },
  viele: true,
  kap: 'hand',
  schritte: (B, weg, o) => {
    // (V65, o.schutz: in the story he has put his things on already, at the board beside the first machine)
    const auf = o.schutz ? [] : AUF,
      ab = o.schutz ? [] : AB,
      W = FHANDF.was(o.wege),
      P = W.plan,
      R = W.rille && B.rille,
      K = W.kante && B.kante !== 'scharf',
      BR = P && W.brechen, // (before every pass of the bridge, wherever the edges are finished)
      S = W.schraeg && B.unten === 'schweizer',
      U = W.kante && B.unten !== 'schweizer', // (then the lower edge is done like the upper one)
      um = P || S || U,
      H = FHANDF.hoehen(B),
      T = FHANDF.stufen(B.tief),
      n = FHANDF.bahnen(B).n,
      SCH = FHANDF.schlauch(B, W),
      letzt = SCH.folge.length ? SCH.folge[SCH.folge.length - 1][1] : null,
      erst = P ? 'planen-o' : R ? 'rille' : K ? 'kante' : 'schweizer',
      zuletzt = S ? 'schweizer' : P ? 'planen-u' : U || K ? 'kante' : 'rille',
      L = [],
      // (what is left out for this board: false)
      dazu = (teil, schritt, text, tun, ...G) => {
        const griffe = G.filter(Boolean);
        L.push([teil, griffe.reduce((s, g) => s + g[1], 0), text, tun, { schritt, griffe }]);
      },
      kante = (id, s) => [['kantenfraese', 0.95], ['rundK', s, id], ['kanteweg', 0.95]]; // prettier-ignore
    // (only the Swiss edge: nothing is clamped, the block stays on the bed for all of them)
    if (!P && !R && !K) {
      dazu('richten', erst, 'Einmal je Block: der Klotz kommt aufs Bett', 'Er bleibt liegen, bis alle Bretter durch sind. Die Tiefe der drei Runden an einem Reststück messen' + (o.schutz ? '.' : ', dann Brille und Gehörschutz auf.'), ['klotzher', 2.0], ['probe', 2.8], ['probeweg', 0.9], ...auf); // prettier-ignore
      dazu('legen', erst, 'Umgedreht auf den Klotz', 'Die Unterseite zeigt nach oben. Auf der Gummimatte bleibt das Brett ohne Spanner liegen, und unter der Kante ist Platz für das Kugellager.', ['zumwagen', 1.15], ['nehmen', 0.95], ['bringen', 1.5], ['auflegen', 2.2]); // prettier-ignore
    } else {
      dazu('richten', erst, 'Einmal je Block: den Platz auf dieses Maß stellen', `Zwei Exzenter in die Löcher dieser Größe stecken. Unter dünnere Bretter kommt eine Platte, so liegt jede Oberseite gleich hoch. Dann ${P || S ? 'die Tiefen' : 'die Tiefe'} an einem Reststück messen.${o.schutz ? '' : ' Vor dem ersten Schnitt: Brille und Gehörschutz auf.'}`, ['umstecken', 2.6], ['unterlage', 3.0], ['probe', 2.8], ['probeweg', 0.9], ...auf); // prettier-ignore
      dazu('legen', erst, 'Auskehren, in die Ecke, zwei Exzenter zu', 'Ein Span unter dem Brett, und es liegt schief. Wackelt es, kommt ein dünner Keil darunter, sonst federt es nach dem Fräsen zurück.', ['besenher', 0.6], ['kehren', 1.7], ['besenweg', 0.6], ['zumwagen', 1.15], ['nehmen', 0.95], ['bringen', 1.5], ['einlegen', 1.5], ['ecke', 0.6], ['wackeln', 1.4], ['keil', 1.7], ['spannen', 1.2]); // prettier-ignore
    }
    if (BR) dazu('brechen', K ? 'kante' : 'planen-o', 'Zuerst die Kante brechen', `Rundum ${B.kante === 'rund' ? 'ein paar' : B.kante === 'scharf' ? `nur ${komma(H.roh - H.oben)}` : 'drei'} Millimeter mit eurer Kantenfräse, gegen den Uhrzeiger. Sonst reißt das Hirnholz beim Planen am Rand aus.`, ...kante('brechen', 4.4)); // prettier-ignore
    if (P) dazu('planen', 'planen-o', 'Oben plan, Bahn neben Bahn', `${n} Bahnen, jede überlappt die letzte um einen Zentimeter. Die Brücke hält die Höhe, ${komma(H.roh - H.oben)} Millimeter gehen weg.`, ['gross', 0.7], ['bruecke', 1.2], ['tauchen', 0.7], ['bahnen', 9.4, 'planen'], ['hoch', 0.7], ['parken', 1.0]); // prettier-ignore
    if (R) {
      dazu('rahmen', 'rille', P ? 'Brücke bleibt rechts, Rahmen auf' : 'Der Rahmen kommt auf das Brett', 'Er hängt vorn am Tisch und sitzt mit vier Leisten von selbst. Darauf die zweite Fräse, dann den Schlauch umstecken.', ['rahmenher', 3.0], ['rillefraese', 1.9], SCH.wechsel.rille && ['schlauch', 2.3, 'rille']); // prettier-ignore
      dazu('rille', 'rille', 'Die Rille, mit dem Uhrzeiger', `Zwei Runden, die zweite auf ${komma(B.rt)} Millimeter. Die breite Platte liegt immer auf dem Rahmen auf und kippt nicht.`, ['tauchR', 0.8], ['rundR', 6.6], ['hochR', 0.7], SCH.wechsel.planU && ['schlauch', 2.0, 'gross'], ['rilleweg', 1.5], ['rahmenweg', 2.2]); // prettier-ignore
    }
    if (K) dazu('kante', 'kante', 'Die obere Kante fertig', P ? 'Dieselbe Runde noch einmal, jetzt auf der ebenen Fläche: So wird die Kante überall gleich breit.' : 'Das Kugellager läuft an der Seite entlang, gegen den Uhrzeiger.', ...kante('kante', 4.0)); // prettier-ignore
    if (um && (P || R || K)) dazu('wenden', P ? 'planen-u' : S ? 'schweizer' : 'kante', 'Wenden, die fertige Seite nach unten', 'Exzenter auf, das Brett hinten auf die Kante stellen, auskehren, umlegen. Es kommt wieder in dieselbe Ecke.', ['loesen', 1.0], ['keilweg', 0.9], ['aufstellen', 1.7, 'r'], ['besenher', 0.6], ['kehren', 1.6], ['besenweg', 0.6], ...(P || U ? [['umlegen', 2.0], ['ecke', 0.55], ['spannen', 1.1]] : [])); // prettier-ignore
    if (P) dazu('unten', 'planen-u', `Unten auf Maß: ${komma(B.h / 10)} Zentimeter`, `${BR ? 'Wieder erst die Kante brechen. ' : ''}Der Anschlag steht eine Stufe tiefer. So wird jedes Brett gleich dick, ohne zu messen.`, ...(BR ? kante('brechenU', 3.4) : []), ['gross', 0.6], ['bruecke', 1.0], ['tauchen', 0.6], ['bahnen', 6.0, 'planenU'], ['hoch', 0.6], ['parken', 0.9]); // prettier-ignore
    if (S) {
      if (P || R || K) dazu('klotz', 'schweizer', 'Auf einen Klotz mit Gummimatte', 'So liegt es fest, und unter der Kante ist Platz für das Kugellager. Keine Spanner im Weg.', ...(P ? [['loesen', 0.9], ['aufstellen', 1.6, 'l']] : []), ['klotzher', 2.0], ['auflegen', 1.9]); // prettier-ignore
      dazu('schweizer', 'schweizer', `Schweizer Kante in ${WORT[T.length]}`, T.length > 2 ? `Erst ${T[0]}, dann ${T[1]} Millimeter hoch. Die letzte Runde nimmt nur noch zwei, davon wird die Schräge sauber.` : `Erst ${T[0]}, dann ${T[1]} Millimeter hoch. Die letzte Runde langsam, davon wird die Schräge sauber.`, ['schraegfraese', 1.7], SCH.wechsel.schraeg && ['schlauch', 2.3, 'schraeg'], ['tauchS', 0.8], ['rundS', 2.3 * T.length], ['hochS', 0.7]); // prettier-ignore
    }
    if (U) dazu('unterkante', 'kante', 'Unten dieselbe Kante', 'Noch einmal rundum mit der Kantenfräse.', ...kante('kanteU', 4.0)); // prettier-ignore
    dazu('weiter', zuletzt, 'Fertig gefräst, auf den Wagen', (P ? 'Einmal eingelegt, einmal gewendet. An die Trommel geht es erst, wenn alle so weit sind.' : 'Ablegen, das nächste nehmen.') + (o.schutz ? '' : ' Nach dem letzten hängen Brille und Gehörschutz wieder am Galgen.'), letzt !== SCH.erst && ['schlauch', 2.1, SCH.erst], S && ['schraegweg', 1.4], !S && ['loesen', 0.9], ['abheben', 1.0], ['ablegen', 2.1], ['heim', 1.1], S && (P || R || K) && ['klotzweg', 1.5], ...ab); // prettier-ignore
    return L;
  },
});
