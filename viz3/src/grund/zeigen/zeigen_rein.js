// ===================== planer: „So geht's“ – what can be shown, in the order of what one wants to do (ZEIGREIN, pure) =====================
// Falko, 1.1.2027, after he had gone through the whole test himself: one does not know where to find things, nor what they are good for; an explanation as a film, a picture or an example for
// each of them was missing, above all at the beginning. So each card here has a clip of a few seconds (planer/zeigen/<id>.mp4, tools/planer/zeigen_schneiden.py), says in one sentence what it is
// good for and in one how it is done, and leads to the place where it can be tried (zeigen.js).
//   ZEIGREIN.KARTEN      [{ id, name, wozu, wie, finger?, jetzt, jetztFinger?, hand?, handFinger?, still? }]      still: a picture, no clip
//     wie     how it is done at a laptop, finger on a phone; where the hands matter more than the words hand does it: [[sign, words] …], the signs are drawn by zeigen.js
//     jetzt   said at the place itself once somebody wants to try it; leer: in a garden where nothing is planned yet
//   ZEIGREIN.erste({ ansicht, sel, gesehen }) → which card comes first: the one that fits what somebody is doing, else the first he has not seen
//   ZEIGREIN.nach(id) → the next one, after the last the first again
import { T } from '../grund_text.js';
export const ZEIGREIN = (() => {
  const KARTEN = [
    {
      id: 'umsehen',
      name: T('Umsehen'),
      wozu: T('Dein Garten von allen Seiten.'),
      wie: T('Ziehen dreht die Ansicht, auch über Beeten und Häusern. Mit einer Maus zoomt das Rad.'),
      finger: T('Ziehen dreht die Ansicht, auch über Beeten und Häusern.'),
      hand: [
        ['ziehen', T('Ziehen: drehen')],
        ['quer', T('Zwei Finger zur Seite: drehen')],
        ['hoch', T('Zwei Finger auf und ab: zoomen')],
      ],
      handFinger: [
        ['f1', T('Ein Finger: drehen')],
        ['f2', T('Zwei Finger: schieben und näher holen')],
      ],
      jetzt: T('Zieh irgendwo über den Garten: Er dreht sich.'),
    },
    {
      id: 'gehen',
      name: T('Hindurchgehen'),
      wozu: T('Geh durch deinen Garten, bevor es ihn gibt.'),
      wie: T('Unten auf „Zu Fuß“ klicken. Der Mauszeiger bleibt dabei immer frei.'),
      finger: T('Unten auf das Männchen tippen.'),
      hand: [
        ['tasten', T('Pfeiltasten: gehen')],
        ['ziehen', T('Ziehen: umsehen')],
        ['quer', T('Oder zwei Finger: umsehen')],
      ],
      handFinger: [
        ['kreis', T('Kreis unten links: gehen')],
        ['f1', T('Wischen: umsehen')],
      ],
      jetzt: T('Lauf los, mit den Pfeiltasten.'),
      jetztFinger: T('Zieh am Kreis unten links, dann läufst du los.'),
    },
    {
      id: 'heute',
      name: T('Etwas stimmt nicht'), // (as the first card in the garden calls it: pruefer/ankunft.js)
      wozu: T('Ein Baum fehlt, oder der Schuppen hat ein anderes Dach? Stell es richtig.'),
      wie: T('Links auf „Heute“ klicken, den Baum aussuchen und dorthin setzen, wo er steht. Ein Haus oder einen Schuppen einfach im Garten anklicken.'), // prettier-ignore
      finger: T('In der Bibliothek auf „Heute“ tippen, den Baum aussuchen und dorthin setzen, wo er steht. Ein Haus oder einen Schuppen einfach im Garten antippen.'), // prettier-ignore
      jetzt: T('Fehlt ein Baum, such ihn hier aus und setz ihn an seinen Platz. Häuser klickst du im Garten an.'),
      jetztFinger: T('Fehlt ein Baum, such ihn hier aus und setz ihn an seinen Platz. Häuser tippst du im Garten an.'),
    },
    {
      id: 'gaerten',
      name: T('Einen ganzen Garten aussuchen'),
      wozu: T('Ein Klick, und ein ganzer Garten liegt da, passend zu deinem Grundstück.'),
      wie: T('Links unter „Gärten“ auf eine Karte klicken. Mit „Wünsche angeben“ passt er noch besser zu dir.'),
      finger: T('In der Bibliothek unter „Gärten“ auf eine Karte tippen. Mit „Wünsche angeben“ passt er noch besser zu dir.'), // prettier-ignore
      jetzt: T('Klick auf eine Karte. Gefällt er dir nicht, nimm einfach die nächste.'),
    },
    {
      id: 'umstellen',
      name: T('Umstellen'),
      wozu: T('Rück alles dorthin, wo es dir gefällt.'),
      wie: T('Erst anklicken, dann ziehen. Was groß ist, hat dafür ein Kreuz in der Mitte.'),
      hand: [
        ['klick', T('Anklicken')],
        ['ziehen', T('Dann ziehen')],
        ['knopf', T('Am runden Knopf drehen')],
        ['kreuz', T('Großes am Kreuz ziehen')],
      ],
      handFinger: [
        ['f0', T('Antippen')],
        ['f1', T('Dann ziehen')],
        ['knopf', T('Am runden Knopf drehen')],
        ['kreuz', T('Großes am Kreuz ziehen')],
      ],
      jetzt: T('Klick etwas im Garten an, dann zieh es an einen anderen Platz.'),
      leer: T('Hol dir zuerst etwas in den Garten. Dann klick es an und zieh es an einen anderen Platz.'),
    },
    {
      id: 'setzen',
      name: T('Etwas dazusetzen'),
      wozu: T('Bank, Laube, Apfelbaum: Hol dir, was noch fehlt.'),
      wie: T('Links suchen oder blättern, auf eine Karte klicken, dann in den Garten klicken.'),
      finger: T('In der Bibliothek suchen oder blättern, auf eine Karte tippen, dann in den Garten tippen.'),
      jetzt: T('Schreib hier, was dir fehlt, zum Beispiel „Bank“.'),
    },
    {
      id: 'zeichnen',
      name: T('Wege und Beete zeichnen'),
      wozu: T('Ein Weg, ein Beet, ein Teich, genau in deiner Form.'),
      wie: T('Links unter „Wege“ etwas aussuchen, dann mit gedrückter Taste durch den Garten ziehen. Rund wird es von selbst.'), // prettier-ignore
      finger: T('In der Bibliothek unter „Wege“ etwas aussuchen, dann mit dem Finger durch den Garten ziehen. Rund wird es von selbst.'), // prettier-ignore
      jetzt: T('Such dir einen Weg aus, dann zieh ihn durch den Garten.'),
    },
    {
      id: 'bild',
      name: T('Etwas aus einem Bild'),
      wozu: T('Etwas Schönes gesehen? Bring das Bild mit, dann steht es in deinem Garten.'),
      wie: T('Links bei der Suche auf das kleine Bild klicken. Ein Foto suchen oder einfügen, das Ding darauf anklicken, und der Planer baut es nach.'), // prettier-ignore
      finger: T('In der Bibliothek auf das kleine Bild tippen. Ein Foto suchen oder hochladen, das Ding darauf antippen, und der Planer baut es nach.'), // prettier-ignore
      jetzt: T('Such hier ein Bild, oder füg eines ein. Dann klick an, was du davon haben möchtest.'),
      jetztFinger: T('Such hier ein Bild, oder lad eines hoch. Dann tipp an, was du davon haben möchtest.'),
    },
    {
      id: 'licht',
      name: T('Abend, Winter, zehn Jahre'),
      wozu: T('Sieh heute schon, wie er am Abend, im Winter und in zehn Jahren aussieht.'),
      wie: T('Oben auf Datum und Uhrzeit klicken und an den zwei Streifen ziehen. Die Jahre zeigt „Zeitraffer“ unter „Werkzeuge“.'), // prettier-ignore
      finger: T('Oben auf die Sonne tippen und an den zwei Streifen ziehen. Die Jahre zeigt „Zeitraffer“ hinter den vier Kästchen.'), // prettier-ignore
      jetzt: T('Zieh an den Streifen: oben die Jahreszeit, unten die Uhrzeit.'),
    },
    {
      id: 'ernte',
      name: T('Kosten, Arbeit, Ernte'),
      wozu: T('Was er kostet, wie viel er zu tun gibt und was du erntest.'),
      wie: T('Die Summe steht oben. Unter „Werkzeuge“ zeigt „Gartenjahr“ Blüte, Arbeiten und Ernte, Monat für Monat.'),
      finger: T('Oben hinter den vier Kästchen zeigt „Gartenjahr“ Blüte, Arbeiten und Ernte. Die Kosten stehen hinter dem dunklen Knopf rechts.'), // prettier-ignore
      jetzt: T('Hier steht, was wann reif ist.'),
    },
    {
      id: 'bauen',
      name: T('Zusehen, wie etwas gebaut wird'),
      wozu: T('Jeder Schritt, vom ersten Pfosten bis zum Dach.'),
      wie: T('Eine Laube, ein Haus oder ein Ding aus einem Bild anklicken, dann auf „Zuschauen“.'),
      jetzt: T('Klick eine Laube, einen Schuppen oder ein Gewächshaus an. „Zuschauen“ steht dann auf seiner Karte.'),
      leer: T('Hol dir zuerst eine Laube in den Garten. „Zuschauen“ steht dann auf ihrer Karte.'),
    },
    {
      id: 'plan',
      name: T('Der Plan zum Mitnehmen'),
      wozu: T('Alles auf Papier: der Garten im Maßstab, Pflanzen, Einkauf, Kosten.'),
      wie: T('Oben rechts auf „Plan & Listen“ klicken, dann auf „Gartenplan drucken“.'),
      finger: T('Oben rechts auf den dunklen Knopf tippen, dann auf „Gartenplan drucken“.'),
      jetzt: T('Hier kommt alles auf Papier, auch als PDF.'),
    },
    {
      id: 'pfloecke',
      name: T('Mit Pflöcken auf den Rasen'),
      wozu: T('Sieh den Garten in echter Größe, bevor du gräbst.'),
      wie: T('Pflöcke und Schnur zeigen auf dem Rasen, wie groß alles wird. Passt etwas nicht, steckst du den Pflock um. Das kostet nichts.'), // prettier-ignore
      jetzt: T('„Im Garten abstecken“ nennt zu jedem Pflock zwei Längen, zum Abhaken am Handy. Es steht hier, sobald etwas geplant ist.'), // prettier-ignore
    },
    {
      id: 'behalten',
      name: T('Behalten und zeigen'),
      wozu: T('Alles speichert sich von selbst, und ein Link zeigt ihn deinen Freunden.'),
      wie: T('Oben auf das Plus neben dem Entwurf klicken. Dort stehen der Link, die Datei und ein zweiter Entwurf zum Vergleichen.'), // prettier-ignore
      finger: T('Oben auf den runden Knopf mit dem Buchstaben tippen. Dort stehen der Link, die Datei und ein zweiter Entwurf zum Vergleichen.'), // prettier-ignore
      jetzt: T('Mit dem Link sehen andere deinen Garten auf ihrem eigenen Gerät.'),
    },
  ];
  const IDS = KARTEN.map(k => k.id),
    von = id => KARTEN.find(k => k.id === id) || null,
    nach = id => IDS[(IDS.indexOf(id) + 1) % IDS.length];
  function erste({ ansicht = 'vogel', sel = false, gesehen = [] } = {}) {
    const neu = id => !gesehen.includes(id);
    if (ansicht === 'fuss' && neu('gehen')) return 'gehen';
    if (sel && neu('umstellen')) return 'umstellen';
    return IDS.find(neu) || (ansicht === 'fuss' ? 'gehen' : IDS[0]);
  }
  return { KARTEN, IDS, von, nach, erste };
})();
