// ===================== planer: everything there is to try, in the order one comes across it (ALLES) =====================
// For Falko (docs/planer/von-falko.md, F2: „… und alles testbar sein.“) and for whoever asks what this can do. The page …/planer/alles.html shows the list (alles_seite.js); a click
// opens a garden to try things in at the right place (garten.html?g=<id>&zeig=<entry>), where a strip says what to click and leads on to the next one (alles_3d.js).
//   ALLES.GRUPPEN            [{ name, L: [entry …] }]              ALLES.L   all entries in one row        ALLES.sicht()   the groups without what is not for this browser
//   ALLES.von(id)            the entry, or null                    ALLES.nach(id)   the next one that opens in the garden, null after the last; without an id the first
//   ALLES.lies()             { gesehen: [ids], garten: id or '' }  what this browser remembers (gp-alles)         ALLES.merke(id)   seen        ALLES.gartenIst(id)
// An entry: id, name (what one does), satz (what one gets), weg (where it stands, to find it again), fehlt? (what is not there yet, honestly), and where it opens:
//   seite: '…'                             another page
//   auf: ['regal', shelf, group?]          a shelf on the left, one of its groups                ['werk', tool]      one of „Werkzeuge“
//        ['fenster', window]               a window of the bar: listen, hinweise, entwplus       ['tu', name]        something of its own (alles_3d.js, TU)
//   tu: '…'                                what to do there, said in the garden: one or two sentences, the words of the buttons in „…“
//   finger: '…'                            the same for a phone, where the other one speaks of a side, a key or the mouse (the word „Klick“ alone turns by itself: sprache/finger.js)
//   da: '…'                                what one is to click next (a selector): a ring goes round it for a moment
//   nur()                                  only for those it says yes to (Falko's own garden: whoever came from there)
//   braucht: 'platz' | 'garten'            an empty draft to set things in, or a planned garden to look at; without it whatever is open
// Every sentence is said with T('…'), so that it has its English. Checked by viz3/test/unit/planer_alles.test.mjs, every entry with real clicks by viz3/test/planer_alles.py.
import { ZURUECK } from '../ablage/zurueck.js';
import { T } from '../grund_text.js';
export const ALLES = (() => {
  const GRUPPEN = [
    {
      name: T('Dein Grundstück'),
      L: [
        {
          id: 'finden',
          name: T('Grundstück finden'),
          satz: T('Adresse eingeben: Grenze, Häuser, Gelände, Bäume, Hecken und Höfe kommen von selbst.'),
          weg: T('Startseite, „Neuer Garten“'),
          fehlt: T('Niedrige Hecken bleiben im Luftbild manchmal unentdeckt.'),
          seite: 'neu.html',
        },
        {
          id: 'neubau',
          name: T('Dein Haus steht in keiner Karte?'),
          satz: T('Neubau oder erst geplant: Zieh es selbst auf, mit Länge, Tiefe, Etagen und Dach.'),
          weg: T('Startseite, „Neuer Garten“, dritter Schritt, „Haus“'),
          fehlt: T('Nur rechteckige Häuser. Ein Haus über Eck setzt du aus zweien zusammen.'),
          seite: 'neu.html',
        },
        {
          id: 'kleingarten',
          name: T('Schrebergarten in einer Anlage'),
          satz: T('Der Planer liest deine Grenze vom Luftbild ab und kennt Regeln wie 24 m² für die Laube.'),
          weg: T('Startseite, „Neuer Garten“, mitten in deinen Garten klicken'),
          fehlt: T('Die Gartenordnung deines Vereins kennt er nicht.'),
          seite: 'neu.html',
        },
        {
          id: 'aendern',
          name: T('Grundstück später ändern'),
          satz: T('Grenze falsch, Baum gefällt, Haus fertig? Auf der Karte berichtigen. Dein Entwurf bleibt.'),
          weg: T('Startseite, die drei Punkte auf deinem Garten, oder im Garten das Menü'),
          fehlt: T('Nur auf echten Grundstücken, die Beispiele hier sind erfunden.'),
          seite: './',
        },
        {
          id: 'karten',
          name: T('Starkregen und Schutzgebiete'),
          satz: T('Amtliche Karten für dein Grundstück: wo Wasser steht, was geschützt ist.'),
          weg: T('im eigenen Garten oben „Werkzeuge“, „Starkregen“'),
          fehlt: T('Nur auf echten Grundstücken, die Beispiele hier sind erfunden.'),
          seite: 'neu.html',
        },
        {
          id: 'bplan',
          name: T('Gilt ein Bebauungsplan?'),
          satz: T('Schritt 3 nennt ihn mit Jahr und Link, im Garten siehst du seine Grenze.'),
          weg: T('Startseite, „Neuer Garten“, dritter Schritt'),
          fehlt: T('Bisher in Berlin, Brandenburg, Hamburg, Mecklenburg-Vorpommern und Nordrhein-Westfalen.'),
          seite: 'neu.html',
        },
        {
          id: 'gemessen',
          name: T('Gemessene Höhen und Bodenart'),
          satz: T('Wie hoch Bäume und Hecken sind und ob dein Boden Sand, Lehm oder Ton ist.'),
          weg: T('Startseite, „Neuer Garten“, dritter Schritt'),
          fehlt: T('Höhen bisher in Berlin, Brandenburg, Mecklenburg-Vorpommern, Nordrhein-Westfalen und Sachsen, sonst geschätzt.'), // prettier-ignore
          seite: 'neu.html',
        },
        {
          id: 'haus',
          name: T('Dein Haus, wie es aussieht'),
          satz: T('Wand, Dach, Fenster, Läden und Haustür in deinen Farben.'),
          tu: T(
            'Dein Haus ist ausgewählt. Rechts unter „So sieht es aus“ wählst du Stoff und Farbe, es ändert sich sofort.'
          ),
          finger: T(
            'Dein Haus ist ausgewählt. Unten unter „So sieht es aus“ wählst du Stoff und Farbe, es ändert sich sofort.'
          ),
          weg: T('im Garten: Klick auf dein Haus'),
          auf: ['tu', 'haus'],
          braucht: 'platz',
        },
        {
          id: 'heute',
          name: T('Richtigstellen, was schon da ist'),
          satz: T('Ein Baum fehlt oder steht am falschen Platz? Das änderst du mit zwei Klicks.'),
          tu: T('Klick im Garten auf ein Haus oder einen Baum von heute. Rechts änderst du, was nicht stimmt.'),
          finger: T(
            'Klapp die Bibliothek mit dem Pfeil oben zu und tipp auf ein Haus oder einen Baum von heute. Unten änderst du, was nicht stimmt.'
          ),
          weg: T('links „Heute“'),
          auf: ['regal', 'heute'],
          braucht: 'platz',
        },
        {
          id: 'ratscher',
          name: T('Falkos Garten „Ratscher“'),
          satz: T('Er ist die erste Karte unter „Meine Gärten“, ein Klick öffnet ihn.'),
          weg: T('Startseite, „Meine Gärten“'),
          seite: './',
          nur: ZURUECK.gemerkt,
        },
      ],
    },
    {
      name: T('Vorschlagen lassen'),
      L: [
        {
          id: 'gaerten',
          name: T('Ganze Gärten'),
          satz: T('Vom Abendgarten bis zum Waldgarten, mit Fotos und für genau dieses Grundstück gezeichnet.'),
          tu: T('Klick links auf eine Karte: Der Garten steht nach ein paar Sekunden da. „Warum so?“ erklärt ihn.'),
          finger: T('Tipp auf eine Karte: Der Garten steht nach ein paar Sekunden da. „Warum so?“ erklärt ihn.'),
          weg: T('links „Gärten“'),
          fehlt: T('Auf sehr großen Grundstücken dauern die Preise auf den Karten.'),
          auf: ['regal', 'gaerten'],
        },
        {
          id: 'wuensche',
          name: T('Gärten nach deinen Wünschen'),
          satz: T('Sechs Fragen, dazu Zeichen im Plan: Hier ist es nass, dort der schöne Blick.'),
          tu: T('Sag links, was dir wichtig ist. Rechts entstehen Gärten dazu, „In den Garten legen“ nimmt einen.'),
          finger: T(
            'Sag oben, was dir wichtig ist. Darunter entstehen Gärten dazu, „In den Garten legen“ nimmt einen.'
          ),
          weg: T('links „Gärten“, „Wünsche angeben“'),
          auf: ['tu', 'wuensche'],
        },
        {
          id: 'ideen',
          name: T('Ideen aus Pinterest & Instagram'),
          satz: T('Das Ding aus dem Bild steht in 3D im Garten, so gut, wie ein einziges Foto es zeigt.'),
          tu: T(
            'Klick auf „Deine Pinnwände bei Pinterest“ und nenn deinen Namen dort. Oder drück Strg+V für ein kopiertes Bild. Klick im Bild auf ein Ding und wähl, wie es in den Garten kommt.'
          ),
          finger: T(
            'Tipp auf „Deine Pinnwände bei Pinterest“ und nenn deinen Namen dort, oder lade Bildschirmfotos hoch, auch mehrere. Tipp im Bild auf ein Ding und wähl, wie es in den Garten kommt.'
          ),
          weg: T('links oben „Idee aus Pinterest, Instagram, Foto“'),
          fehlt: T('Geheime Pinnwände und Gemerktes bei Instagram kommen nur als Bildschirmfoto oder kopiert herein.'),
          auf: ['tu', 'ideen'],
          braucht: 'platz',
        },
        {
          id: 'bildsuche',
          name: T('Bilder suchen im Planer'),
          satz: T('Freie Fotos zu einem Wort. Das Ding, das du darin wählst, kommt in 3D in den Garten.'),
          tu: T(
            'Schreib oben ins Feld, was du suchst, zum Beispiel Gartenbank aus Holz. Wähl ein Bild, klick darin auf ein Ding, dann auf „Schnell aus dem Foto“.'
          ),
          weg: T('links oben „Idee aus Pinterest, Instagram, Foto“'),
          fehlt: T('Gesucht wird in freien Sammlungen, nicht im ganzen Netz.'),
          auf: ['tu', 'ideen'],
          da: '#gpideen [data-fsuche]',
          braucht: 'platz',
        },
        {
          id: 'nachbauen',
          name: T('Ein Ding von allen Seiten'),
          satz: T('Genau dieses Ding: Deine KI sieht das Bild an und schreibt den Bauplan, samt Rückseite.'),
          tu: T(
            'Klick im Bild auf ein Ding, dann „Mit meiner KI nachbauen“. Kopier den Auftrag in deinen Chat und die Antwort hierher zurück.'
          ),
          finger: T(
            'Tipp im Bild auf ein Ding, dann „Mit meiner KI nachbauen“. Teil das Bild mit deinem Chat, füg den Auftrag ein und bring die Antwort zurück.'
          ),
          weg: T('links oben „Idee aus Pinterest, Instagram, Foto“'),
          fehlt: T('Es geht mit einem Chat, den du schon hast, zum Beispiel ChatGPT, Claude oder Gemini.'),
          auf: ['tu', 'ideen'],
          braucht: 'platz',
        },
        {
          id: 'ecken',
          name: T('Fertige Ecken'),
          satz: T('Feuerplatz, Leseecke, Küche im Freien: eine Karte wählen und hinstellen.'),
          tu: T('Klick links auf eine Ecke und dann in den Garten. R dreht sie, X mischt sie neu.'),
          finger: T('Tipp auf eine Ecke und dann in den Garten. Unten drehst du sie oder mischst sie neu.'),
          weg: T('links „Ecken“'),
          auf: ['regal', 'ecken'],
          braucht: 'platz',
        },
      ],
    },
    {
      name: T('Selbst planen'),
      L: [
        {
          id: 'wege',
          name: T('Wege, Beete, Hecken'),
          satz: T('Mit gedrückter Maus ziehen, die Bögen kommen von selbst.'),
          tu: T('Klick links auf einen Weg und zieh ihn mit gedrückter Maus durch den Garten.'),
          finger: T('Tipp auf einen Weg und zieh ihn dann mit dem Finger durch den Garten.'),
          weg: T('links „Wege“'),
          auf: ['regal', 'wege', 'Wege und Plätze'],
          braucht: 'platz',
        },
        {
          id: 'stufen',
          name: T('Stufen in einem Weg'),
          satz: T('Wird ein Weg zu steil, legt ein Klick Stufen hinein, auf Wunsch mit Handlauf.'),
          tu: T(
            'Zieh links einen Weg in den Garten, den Hang hinauf. Rechts steht dann, wie viele Stufen er braucht, ein Klick legt sie an.'
          ),
          finger: T(
            'Zieh einen Weg den Hang hinauf und tipp ihn an. Unten steht dann, wie viele Stufen er braucht, einmal tippen legt sie an.'
          ),
          weg: T('Weg am Hang anklicken, rechts'),
          auf: ['regal', 'wege', 'Wege und Plätze'],
          braucht: 'platz',
        },
        {
          id: 'boden',
          name: T('Boden formen'),
          satz: T('Terrasse im Hang, Stufen, ebene Fläche oder Mulde, mit Mauern und Erdmengen.'),
          tu: T('Klick links auf „Terrasse im Hang“ und dann doppelt in den Garten.'),
          finger: T('Tipp auf „Terrasse im Hang“ und dann doppelt in den Garten.'),
          weg: T('links „Wege“, „Boden formen“'),
          auf: ['regal', 'wege', 'Boden formen'],
          braucht: 'platz',
        },
        {
          id: 'hangbach',
          name: T('Bach den Hang hinab'),
          satz: T('Einmal von oben nach unten ziehen: Becken, kleine Wasserfälle, Pumpe und Stromkosten.'),
          tu: T('Klick links auf „Bachlauf am Hang“ und zieh ihn mit gedrückter Maus den Hang hinab.'),
          finger: T('Tipp auf „Bachlauf am Hang“ und zieh ihn mit dem Finger den Hang hinab.'),
          weg: T('links „Wege“, „Teich und Bach“'),
          auf: ['regal', 'wege', 'Teich und Bach'],
          braucht: 'platz',
        },
        {
          id: 'bauten',
          name: T('Lauben, Sauna, Gewächshaus'),
          satz: T('Mit Maßen, Preis und Bauplan. Was erlaubt ist, steht dabei.'),
          tu: T('Klick links auf einen Bau und dann in den Garten. Rechts stellst du Größe und Holz ein.'),
          finger: T(
            'Tipp auf einen Bau und dann in den Garten. Tippst du ihn danach an, stellst du unten Größe und Holz ein.'
          ),
          weg: T('links „Bauten“'),
          auf: ['regal', 'bauten'],
          braucht: 'platz',
        },
        {
          id: 'pflanzen',
          name: T('Pflanzen, die hier wachsen'),
          satz: T('Jede ist gegen Klima, Boden und Licht dieses Gartens geprüft.'),
          tu: T(
            'Oben links steht, was hier wächst. „Boden prüfen“ stellt drei Fragen, danach passt die Auswahl besser.'
          ),
          finger: T('Oben steht, was hier wächst. „Boden prüfen“ stellt drei Fragen, danach passt die Auswahl besser.'),
          weg: T('links „Pflanzen“'),
          auf: ['regal', 'pflanzen'],
          braucht: 'platz',
        },
        {
          id: 'moebel',
          name: T('Möbel, Feuer und Laternen'),
          satz: T('Stühle, Feuerschale, Lichterkette, Töpfe: was einen Garten wohnlich macht.'),
          tu: T('Klick links auf ein Ding und dann in den Garten. Auf „Genießen“ kannst du es benutzen.'),
          finger: T('Tipp auf ein Ding und dann in den Garten. Mit dem Blatt oben gehst du hin und benutzt es.'),
          weg: T('links „Dinge“'),
          auf: ['regal', 'dinge'],
          braucht: 'platz',
        },
        {
          id: 'familie',
          name: T('Für Kinder und rund ums Haus'),
          satz: T('Trampolin, Rutsche, Pool, Wäschespinne, Mülltonnen, Fahrräder: so groß wie in echt.'),
          tu: T('Klick auf ein Ding und dann in den Garten. Auf der Karte steht, wie viel Platz es ringsum braucht.'),
          weg: T('links „Dinge“, dann „Spiel und Spaß“ oder „Haus und Werkzeug“'),
          auf: ['regal', 'dinge', 'Spiel und Spaß'],
          braucht: 'platz',
        },
        {
          id: 'kindersicher',
          name: T('Sicher für kleine Kinder'),
          satz: T('Jede Pflanze sagt, ob sie giftig ist. Der Berater warnt neben Sandkasten und Rutsche.'),
          tu: T(
            'Oben links steht „ungiftig“. Schreib dort „giftig“, dann siehst du, was nicht neben den Sandkasten gehört.'
          ),
          finger: T(
            'Im Suchfeld steht „ungiftig“. Schreib dort „giftig“, dann siehst du, was nicht neben den Sandkasten gehört.'
          ),
          weg: T('das Feld „Suchen“ in der Bibliothek, und „Hinweise“'),
          auf: ['suche', 'ungiftig'],
          braucht: 'platz',
        },
        {
          id: 'suchen',
          name: T('Suchen statt blättern'),
          satz: T('Die Suche kennt Alltagswörter und verzeiht Tippfehler: Carport, Kirschbaum, Sonnenliege.'),
          tu: T('Schreib in das Feld „Suchen“, was dir fehlt.'),
          weg: T('das Feld „Suchen“ in der Bibliothek'),
          auf: ['suche', 'Carport'],
          braucht: 'platz',
        },
      ],
    },
    {
      name: T('Ansehen und erleben'),
      L: [
        {
          id: 'abend',
          name: T('Abend, Herbst und Schnee'),
          satz: T('Durch das Jahr und durch den Tag ziehen, und der Garten ändert sich mit.'),
          tu: T(
            'Zieh an den beiden Streifen entlang: oben durch das Jahr, darunter durch den Tag. Oder klick auf „Herbst“, „Abend“ oder „Schnee“.'
          ),
          weg: T('oben auf Tag und Uhrzeit, am Handy unter „Mehr“'),
          auf: ['tu', 'zeit'],
          braucht: 'garten',
        },
        {
          id: 'geniessen',
          name: T('Hindurchgehen und benutzen'),
          satz: T('Zu Fuß durch den Garten, sich hinsetzen, das Feuer anzünden.'),
          tu: T(
            'Klick oben auf „Genießen“. Mit W, A, S, D gehst du, mit E benutzt du etwas, mit Esc kommst du zurück.'
          ),
          finger: T(
            'Unten unter „Mehr“ steht „Genießen“, tipp es an. Der Kreis unten links geht, Wischen schaut sich um, unten rechts geht es zurück.'
          ),
          weg: T('oben „Genießen“, am Handy unter „Mehr“'),
          auf: ['tu', 'nichts'],
          da: '#ggtop [data-bereich="geniessen"]',
          braucht: 'garten',
        },
        {
          id: 'umstellen',
          name: T('Umstellen, wo du gerade stehst'),
          satz: T('Bank, Tisch oder Strauch ansehen, hintragen, hinstellen. Die Stühle gehen mit.'),
          tu: T(
            'Schau etwas an und klick: Es kommt mit, wohin du schaust. Mausrad dreht, noch ein Klick stellt es hin, Rechtsklick: doch nicht.'
          ),
          finger: T(
            'Tipp auf ein Ding, dann „Umstellen“. Zieh irgendwo auf dem Bild, es wandert mit, dann „Hinstellen“.'
          ),
          weg: T('unten „Zu Fuß“'),
          auf: ['tu', 'zufuss'],
          braucht: 'garten',
        },
        {
          id: 'gaeste',
          name: T('Gäste einladen'),
          satz: T('Vom Grillabend bis zum Kindergeburtstag. Danach weißt du, was dem Garten noch fehlt.'),
          tu: T(
            'Wähl ein Fest und wie viele kommen, dann „Einladen“. „Gleich auswerten“ zeigt sofort, was der Garten braucht.'
          ),
          weg: T('oben „Werkzeuge“, „Gäste“'),
          auf: ['werk', 'gaeste'],
          braucht: 'garten',
        },
        {
          id: 'zeitraffer',
          name: T('In zehn Jahren'),
          satz: T('Zusehen, wie Bäume und Hecken wachsen, mit wenig oder viel Pflege.'),
          tu: T('Zieh den Regler durch die Jahre, oder lass den Film laufen. Darunter wählst du, wie viel gepflegt wird.'), // prettier-ignore
          weg: T('oben „Werkzeuge“, „Zeitraffer“'),
          auf: ['werk', 'jahre'],
          braucht: 'garten',
        },
        {
          id: 'vergleichen',
          name: T('Vorher und nachher'),
          satz: T('Der Garten von heute und der geplante, mit einem Klick hin und her.'),
          tu: T('So ist es heute. Klick auf „Entwurf“ oder drück die Taste V: Der geplante Garten ist wieder da.'),
          finger: T('So ist es heute. Tipp auf „Entwurf“: Der geplante Garten ist wieder da.'),
          weg: T('oben „Werkzeuge“, „Vergleichen“'),
          auf: ['werk', 'vorher'],
          braucht: 'garten',
        },
        {
          id: 'foto',
          name: T('Dein eigenes Foto'),
          satz: T('Ein Foto von deinem Garten, und darin steht der geplante.'),
          tu: T('Klick rechts ins gestrichelte Feld und wähl ein Foto. Dann zeigst du im Plan, wo du standest.'),
          finger: T('Tipp ins gestrichelte Feld und wähl ein Foto. Dann zeigst du im Plan, wo du standest.'),
          weg: T('oben „Werkzeuge“, „Foto“'),
          fehlt: T('Fotos bleiben in diesem Browser, sie reisen nicht mit Link oder Datei.'),
          auf: ['werk', 'foto'],
          braucht: 'garten',
        },
      ],
    },
    {
      name: T('Prüfen'),
      L: [
        {
          id: 'messen',
          name: T('Messen'),
          satz: T('Abstände und Längen, auch bis zur Grenze.'),
          tu: T('Klick im Garten auf zwei Stellen, der Abstand steht daneben.'),
          weg: T('oben „Werkzeuge“, „Messen“'),
          auf: ['werk', 'messen'],
          braucht: 'garten',
        },
        {
          id: 'hoehenlinien',
          name: T('Höhenlinien'),
          satz: T('Wie steil es ist, mit einem Schnitt durch den Hang.'),
          tu: T('Die Linien zeigen gleiche Höhe. Je enger sie liegen, desto steiler ist es.'),
          weg: T('oben „Werkzeuge“, „Höhenlinien“'),
          auf: ['werk', 'hoehenlinien'],
          braucht: 'garten',
        },
        {
          id: 'sonne',
          name: T('Sonne und Schatten'),
          satz: T('Wo es sonnig ist, wo etwas passt und wie man läuft.'),
          tu: T('Klick in den Garten: So viele Stunden Sonne hat die Stelle. Oben daneben steht, wo etwas hinpasst.'),
          weg: T('oben „Werkzeuge“, „Sonne und Platz“'),
          auf: ['werk', 'sonne'],
          braucht: 'garten',
        },
        {
          id: 'hinweise',
          name: T('Was der Berater sagt'),
          satz: T('Grenzabstände, Leitungen, zu enge Wege, jeweils mit Grund.'),
          tu: T('Ein Klick auf einen Hinweis zeigt die Stelle im Garten.'),
          weg: T('oben „Hinweise“'),
          fehlt: T('Es sind Hinweise. Was wirklich gilt, weiß die Gemeinde.'),
          auf: ['fenster', 'hinweise'],
          braucht: 'garten',
        },
      ],
    },
    {
      name: T('Rechnen und bauen'),
      L: [
        {
          id: 'kosten',
          name: T('Kosten und Einkauf'),
          satz: T('Was alles kostet, und die Einkaufsliste nach Händlern sortiert.'),
          tu: T('Jede Zeile nennt ihren Preis. „Holz- und Materialliste“ ist der Einkaufszettel, nach Händlern sortiert.'), // prettier-ignore
          weg: T('oben „Plan & Listen“'),
          fehlt: T('Die Preise sind Richtwerte.'),
          auf: ['fenster', 'listen'],
          da: '#ggpop [data-akt="holz"]',
          braucht: 'garten',
        },
        {
          id: 'drucken',
          name: T('Plan zum Drucken'),
          satz: T('Der ganze Garten auf Papier: Pläne im Maßstab, Bilder, Pflanzlisten und was zu kaufen ist.'),
          tu: T(
            'Klick rechts auf „Gartenplan drucken“. Er geht in einem eigenen Fenster auf, dort siehst du ihn vor dem Drucken.'
          ),
          finger: T(
            'Tipp auf „Gartenplan drucken“. Er geht in einem eigenen Fenster auf, dort siehst du ihn vor dem Drucken.'
          ),
          weg: T('oben „Plan & Listen“, „Gartenplan drucken“'),
          auf: ['fenster', 'listen'],
          da: '#ggpop [data-akt="gartenplan"]',
          braucht: 'garten',
        },
        {
          id: 'grundblatt',
          name: T('Dein Grundstück auf einem Blatt'),
          satz: T('Sonne, Boden, Zufahrt und Abstände auf einer Seite, auch bevor etwas geplant ist.'),
          tu: T(
            'Klick rechts auf „Gartenplan drucken“ und blättere zum Blatt „Das Grundstück“. Der Knopf oben auf dem Blatt druckt nur diese Seite.'
          ),
          finger: T(
            'Tipp auf „Gartenplan drucken“ und blättere zum Blatt „Das Grundstück“. Der Knopf oben auf dem Blatt druckt nur diese Seite.'
          ),
          weg: T('oben „Plan & Listen“, „Gartenplan drucken“, Blatt „Das Grundstück“'),
          auf: ['fenster', 'listen'],
          da: '#ggpop [data-akt="gartenplan"]',
          braucht: 'garten',
        },
        {
          id: 'abstecken',
          name: T('Den Garten abstecken'),
          satz: T('Wo kommt was hin? Zu jedem Beet, Weg und Baum zwei Maße von zwei Hausecken.'),
          tu: T(
            'Klick rechts auf „Gartenplan drucken“ und blättere zum Blatt „Abstecken“. Mit zwei Maßbändern findest du jeden Punkt.'
          ),
          finger: T(
            'Tipp auf „Gartenplan drucken“ und blättere zum Blatt „Abstecken“. Mit zwei Maßbändern findest du jeden Punkt.'
          ),
          weg: T('oben „Plan & Listen“, „Gartenplan drucken“, Blatt „Abstecken“'),
          auf: ['fenster', 'listen'],
          da: '#ggpop [data-akt="gartenplan"]',
          braucht: 'garten',
        },
        {
          id: 'gartenjahr',
          name: T('Das Gartenjahr'),
          satz: T('Was blüht, was zu tun ist und was reif wird, Monat für Monat.'),
          tu: T('Klick auf einen Monat. „Arbeiten“ sagt, was zu tun ist, „Ernte“, was reif wird.'),
          weg: T('oben „Werkzeuge“, „Gartenjahr“'),
          auf: ['werk', 'gartenjahr'],
          braucht: 'garten',
        },
        {
          id: 'bauen',
          name: T('Schritt für Schritt bauen'),
          satz: T('Projekte in sinnvoller Reihenfolge, für ein Wochenende oder Jahre.'),
          tu: T('Plus und Minus verschieben ein Projekt in ein anderes Jahr. „Wochenende“ sagt, was in zwei Tagen zu schaffen ist.'), // prettier-ignore
          weg: T('oben „Werkzeuge“, „Bauen“'),
          auf: ['werk', 'projekte'],
          braucht: 'garten',
        },
      ],
    },
    {
      name: T('Aufheben und weitergeben'),
      L: [
        {
          id: 'entwuerfe',
          name: T('Mehrere Entwürfe'),
          satz: T('Bis zu acht nebeneinander, jeder mit eigenen Dingen und Pflanzen.'),
          tu: T('Hier legst du einen neuen Entwurf an oder kopierst diesen. Oben wechselst du zwischen ihnen.'),
          weg: T('oben das Plus neben „Entwurf“'),
          auf: ['fenster', 'entwplus'],
          braucht: 'garten',
        },
        {
          id: 'teilen',
          name: T('Teilen'),
          satz: T('Ein Link oder eine Datei: Wer sie öffnet, geht durch deinen Garten.'),
          tu: T('Kopier den Link, oder sichere die Datei. Beides öffnet den Garten auf jedem Rechner.'),
          weg: T('im Menü „Garten teilen“, am Handy unter „Mehr“'),
          fehlt: T('Sehr große Gärten gehen nur als Datei.'),
          auf: ['tu', 'teilen'],
          braucht: 'garten',
        },
        {
          id: 'tempo',
          name: T('Tempo auf deinem Rechner'),
          satz: T('Ein Test von einer Viertelminute sagt, wie flüssig der Garten läuft.'),
          tu: T('Klick auf „Leistungstest“ und warte, bis der Text dasteht. „Ergebnis kopieren“ nimmt ihn mit.'),
          weg: T('im Menü unter „Hilfe“, am Handy über „Mehr“ und „Einstellungen“'),
          auf: ['tu', 'tempo'],
          da: '#perfbtn',
          braucht: 'garten',
        },
        {
          id: 'einfach',
          name: T('Einfache Ansicht'),
          satz: T('Für langsame Rechner: ohne Glanz und mit weniger Feinheiten, sonst alles wie immer.'),
          tu: T(
            'Klick auf „Einfache Ansicht“: Der Garten lädt neu und läuft leichter. Noch ein Klick nimmt sie zurück.'
          ),
          weg: T('im Menü unter „Einstellungen“, „Grafik“, am Handy über „Mehr“'),
          auf: ['tu', 'einfach'],
          da: '#einfachbtn',
        },
      ],
    },
  ];
  const L = GRUPPEN.flatMap(g => g.L),
    NAME = 'gp-alles';
  // (a browser that keeps nothing: at least on this page)
  let hier = { gesehen: [], garten: '' };
  function lies() {
    try {
      const w = JSON.parse(localStorage.getItem(NAME) || 'null');
      if (w && Array.isArray(w.gesehen)) hier = { gesehen: w.gesehen.filter(id => L.some(e => e.id === id)), garten: String(w.garten || '') }; // prettier-ignore
    } catch (e) {}
    return hier;
  }
  function schreib(neu) {
    hier = { ...lies(), ...neu };
    try {
      localStorage.setItem(NAME, JSON.stringify(hier));
    } catch (e) {}
    return hier;
  }
  return {
    GRUPPEN,
    L,
    sicht: () => GRUPPEN.map(g => ({ ...g, L: g.L.filter(e => !e.nur || e.nur()) })),
    von: id => L.find(e => e.id === id) || null,
    nach: id => L.slice(id ? L.findIndex(e => e.id === id) + 1 : 0).find(e => e.auf) || null,
    lies,
    merke: id => (lies().gesehen.includes(id) ? hier : schreib({ gesehen: [...hier.gesehen, id] })),
    gartenIst: garten => schreib({ garten }),
  };
})();
