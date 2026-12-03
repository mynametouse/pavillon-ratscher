# Plan „Garten gestalten“ (3.12.2026) – Kopie des Konzepts aus dem Projekt für die Hilfs-Agenten

Quelle: Projekt-Dokument `claude/pavillon-gartenplaner.md` (oberster Abschnitt). Lead: Straßen-Chat session_01WqScFDtq8GSy4n7wU7foJx.
Aufträge: `docs/plans/auftraege/garten-gemeinsam.md` und `garten-<thema>.md`. Bilder: `docs/plans/garten_gestalten/` (`0-stand-heute.jpg` echtes
Bild von V20j; `1-plan.jpg`, `2-zu-fuss.jpg`, `3-innen.jpg` Entwurfsbilder – so soll es aussehen; `entwurfsbilder_seiten.py` enthält ihr CSS).

## Entschieden (Falko, 3.12.2026, 11:55–12:05)
- „Bitte die Vorschläge alle so umsetzen, in der richtigen Reihenfolge, sodass Stück für Stück getestet werden kann.“ Freie 3D-Modelle (CC0)
  dürfen geladen werden. „Gerne auch weitere Inspirationen mit Gesamtgarten-Eindrücken, bitte auch eine Funktion einbauen, die neue Inspirationen
  generiert, bis auf die Bauten, die bereits fest sind in der Ausgangslage, die erstmal so bleiben.“
- Angeklickt: **Ideen-Geber nach Regeln plus Wunsch in Worten (KI)**; beim Erzeugen bleibt **nur der Bestand von heute** stehen (Bungalow, Carport,
  Holzhaus, Gewächshaus, Waschhaus, Garage, Werkstatt, Bäume, Bach, Wege – der Pavillon ist nicht gesetzt, die Ideen zeigen den Garten mit der
  alten Garage auf der Platte); die ganzen Gärten und der Ideen-Geber kommen **früh, gleich nach dem Platz-Finder**; **so viele Hilfs-Agenten wie
  möglich**. 12:05: „effizient und schnell bei gleicher Qualität … Zwischenversionen live nehmen zum frühzeitigen Nutzen“.
- Reihenfolge damit: A Bedienung (1–3) → B Platz-Finder, Maße, Einrasten, Vorher | Nachher → Ideen (ganze Gärten, Ideen-Geber) → C Innen →
  D Echt aussehen, Aufbau zeigen → E Sonnenkarte, Projektliste, Jahres-Regler, PDF → F Stile, Varianten. Jede Stufe eine eigene Version.

Falko, 3.12. 11:15: der Gartenmodus „hat wesentlich mehr Potenzial, um ihn wirklich sinnvoll einzusetzen. Sowohl zur Inspiration, aber auch … zur
detaillierten Planung“; die Bedienung müsse einfacher, die Gestaltungsmöglichkeiten „einfacher beziehungsweise nützlicher“ werden – „enorm nützlich
… und praktisch“; Gebäude und Objekte „hochrealistisch …, auch was den äußeren und inneren Aufbau angeht“, die Benutzung der Gegenstände in den
Bauten nachprüfen; gestalten „bis auf die Inneneinrichtung“, Pflanzen setzen „sowohl beim Begehen als auch bei der Draufsicht“; die „Menüführung
zwischen Draufsicht und Begehen“ müsse „praktisch und gut“ sein; dazu ein kreatives, gut nutzbares Bedienkonzept vorschlagen.
Geprüft vom Straßen-Chat am laufenden Modell V20j (drei Durchgänge im Browser auf Grafikstufe „hoch“, rund 70 Bilder) und im Code. Noch nichts gebaut.

### Befund
- **Zu viel gleichzeitig.** Im Gartenmodus bleibt die Oberfläche des Spiels stehen: beim Begehen die Aufgabe „Futter für die Ziegen“, Meldungen
  des Entdeckerbuchs, „Tafel lesen“, Uhr, Figur, Sicht, Karte, Jetpack; im Plan die Leiste der alten Draufsicht (Ratscher, Karte, Zaun ziehen,
  Bäume, Rückgängig, Grundstand, Teilen, Fertig) und die Daten-Ansichten (Lärm, Verkehr, Stimmung …); immer die alte Kopfzeile (3D-Modell, 360°,
  Bilder, Raumführung). Darüber das Planungsfenster, das ein Drittel des Bilds deckt.
- **Fünf Werkzeuge statt eines:** Bauten (`GBAU`), Pflanzen (`GPLAN`, eigenes Fenster mit sechs Reitern), der Reiter Pavillon mit drei alten Fenstern
  (Fassade, Einrichtung, Gartengebäude), die alte Draufsicht (`SITEPLAN`: Gebäude von heute schieben, Zäune ziehen) und der Möbel-Planer des
  Pavillons (`PLAN`). Jedes wählt, setzt, verschiebt, nimmt zurück und speichert auf seine Art; zwei „Rückgängig“, zwei Hinweis-Listen, zwei
  Listen; Bank, Hochbeet, Feuerstelle, junger Baum und Zaun gibt es doppelt (im Möbel-Planer und im Katalog).
- **Gestalten geht fast nur im Plan.** In „3D“ lässt sich nichts anfassen. Beim Begehen gibt es nur „Hier setzen“ – ohne Vorschau, ein paar
  Schritte voraus. „Pflanzen“ wirft immer in den Plan zurück; beim Begehen kommt man im Modus nicht an sie heran.
- **Die Ansichten springen.** Plan, 3D, Begehen sind drei harte Schnitte ohne Bezug: „Begehen“ stellt die Figur vor die Tür des gewählten Baus
  oder an den Gartenweg; „hier will ich stehen“ gibt es nicht. „Von außen ansehen“ landet oft in einer Baumkrone.
- **Richtig konstruiert, aber wie ein Bausatz.** Ständerwerk, Sparren, Fundamente und Stückliste stimmen. Von außen wirken die Bauten sauber und
  neu, ohne Gebrauchsspuren; Glas ohne Spiegelung. Innen: Möbel aus Quadern und Zylindern (Laterne, Becher, Ofen als Kasten, Steine als weiße
  Klumpen), Pflanzen als Kugeln (Kübel in der Orangerie, Tomaten, Kohl), keine Lampe, kein Licht. Zum Vergleich: Bungalow und Atelier von heute
  haben Sofa mit Kissen, Bilder, Hängelampe, Pflanzen mit Blättern, Blumenkästen – der Baukasten dafür ist da (`garden/garten_kit.js`).
- **Benutzen: nur die Tür.** In Laube, Sauna, Orangerie und Schuppen bietet der Aktionsknopf einzig „Tür öffnen“. Nichts zum Sitzen, kein Ofen
  zum Anheizen, kein Licht, kein Wasser. Die Einrichtung ist fest eingebaut („eingerichtet / leer“) und lässt sich nicht ändern.
- **Gut und zu behalten:** Berater mit Quelle, Holzliste, Kosten in zwei Summen, Maßplan, Entwürfe A/B/C, Vorlagen, Flächen auf dem Gelände.

### Leitidee: ein Arbeitsplatz, drei Höhen, alles anfassbar
Was man sieht, kann man anfassen – in jeder Ansicht mit denselben Griffen. Links liegt alles, was man setzen kann; rechts steht, was das Gewählte
ist und kostet; unten wechselt ein Hebel die Höhe: Plan, Vogelblick, zu Fuß. Die Reiter Pavillon | Bauten | Pflanzen entfallen: Pflanzen und Möbel
sind Regale derselben Bibliothek, der Pavillon ist ein Ding im Garten wie die Laube – anklicken, und rechts stehen Bauphase, Variante, Fassade.

### Die Vorschläge
1. **Aufräumen – ein Arbeitsplatz.** Im Gartenmodus verschwindet alles vom Spiel (Aufgaben, Meldungen, Jetpack, Daten-Ansichten, alte Leiste,
   alte Kopfzeile). Fester Rahmen: links die **Bibliothek** (ein Katalog für Bauten, Ausstattung, Möbel, Flächen und Wege, Hecken und Zäune,
   Pflanzen, dazu „Ideen“; Suche; jedes Teil mit Bild aus dem Modell, Maß und Preis), rechts die **Eigenschaften** (nur wenn etwas gewählt ist),
   oben eine schmale Leiste (Entwurf, ein Rückgängig und Wiederholen für alles, Jahreszeit und Uhrzeit, Summe aller Kosten, alle Hinweise,
   Plan & Listen), unten der Hebel der Ansichten. Pflanzen gehören zu den Entwürfen.
2. **Anfassen in jeder Ansicht.** Überall gleich: Klick wählt, Ziehen verschiebt, R oder der Griff dreht, Griffe an den Kanten ändern die Größe,
   Entf löscht, Strg+D kopiert. Im Plan dazu Maße beim Ziehen (zur Grenze, zum nächsten Bau) und Einrasten an der 3-m-Linie und an den Fluchten
   der Gebäude. Im Vogelblick dasselbe direkt im 3D-Bild. **Zu Fuß** wie in einem Bauspiel: das gewählte Teil steht als durchscheinende Vorschau
   dort, wohin man schaut – Mausrad dreht, Klick setzt, Q bricht ab, E fasst Vorhandenes an; eine **Schnellleiste 1–8** mit den zuletzt benutzten
   Teilen, B öffnet die Bibliothek, Alt gibt die Maus frei. Flächen, Hecken, Zäune und Wege werden **abgesteckt** (Punkt für Punkt, mit Knicken).
   Pflanzen genauso – mit dem Ring der ausgewachsenen Krone auf dem Boden.
3. **Ein Bild, drei Höhen.** „Plan · Vogelblick · Zu Fuß“ statt „Plan · 3D · Begehen“, Wechsel mit Tab, als kurzer Kameraflug statt Schnitt; der
   Blickpunkt bleibt. Doppelklick auf eine Stelle: „hier stehen“. Zu Fuß ein kleiner Plan in der Ecke (Klick springt hin); Tab hebt genau über
   der Figur ab. „Von außen ansehen“ blendet Laub aus, das davor hängt. **Vorher | Nachher** (Taste V) zeigt den Garten ohne das Geplante.
4. **Innen einrichten und benutzen.** Doppelklick oder „Hineingehen“ führt in den Bau; im Plan und Vogelblick hebt sich das Dach ab. Möbel werden
   **einzelne Teile** statt fester Einbauten: die Bibliothek zeigt, was in den Raum passt; ziehen, drehen, tauschen, an der Wand einrasten; ganze
   Einrichtungen mit einem Klick (wie die fünf Stile in Bungalow, Atelier und Wohnwagen). Der Berater prüft mit (Tür schlägt frei auf, Abstand
   Ofen–Holzwand, 60 cm zum Durchgehen). Schalter **Einrichten | Ausprobieren**: sitzen, liegen, Licht, Ofen, Wasser, ernten – Liste unten.
5. **Echt aussehen – außen, innen, Aufbau.** Möbel und Kleinteile aus den Baukästen, die es gibt (Gartengebäude, Möbel des Pavillons,
   Häuser im Dorf) statt aus Quadern; Beet-, Kübel- und Gewächshauspflanzen aus den Pflanzenbildern des Bewuchses statt Kugeln; Holz mit Maserung
   und Fugen innen wie außen, Beschläge, Rinnenhalter, Glas mit Spiegelung, Lampen mit Licht, Fenster leuchten abends; **Alter** einstellbar
   (neu – vergraut – bemoost). **„Aufbau zeigen“**: jeder Bau bekommt Bauphasen wie der Pavillon – Fundament, Boden, Wandgerüst, Dach, Schalung,
   Fenster und Türen, Einrichtung – mit Stückliste, Zuschnittliste und Kosten je Phase; die Daten sind da (eine Beschreibung für Modell und Liste).
6. **Nützlich planen.** **Platz-Finder:** beim Setzen und Schieben färbt sich der Boden – grün passt, gelb Hinweis, rot nicht erlaubt (3 m zur
   Grenze, Bach, Bestand, Wege), gerechnet aus den Regeln des Beraters. **Sonnenkarte:** Sonnenstunden je Stelle für Juni, März, Dezember, mit den
   geplanten Bauten und den Bäumen in 10 und 20 Jahren. **Messen** (auch zu Fuß, wie ein Maßband). **Projektliste** mit Jahr und Stand
   (Idee – geplant – gebaut) und ein **Jahres-Regler** 2026 → 2040: Bauten erscheinen in ihrem Jahr, Bäume wachsen, Holz vergraut. Ein
   **Gartenplan als PDF** (Plan, Bilder, Listen, Kosten, Hinweise) und Bilder der Ansichten zum Zeigen.
7. **Inspiration.** **Ideen:** fünf bis sechs ganze Gärten für genau dieses Grundstück (Wellness, Selbstversorger, Waldgarten, Werkhof
   Klingenholz, Naturgarten, Feierabend) – ein Klick legt einen in einen freien Entwurf zum Durchgehen. **Stile** statt neun Reihen Schalter
   (Lärche natur, Schwedenrot, Schwarz geflämmt …; „Mehr einstellen“ öffnet den Rest). **Varianten:** sechs Fassungen des gewählten Baus als Bilder.
   Jahreszeit und Abendlicht mit einem Klick.

### Benutzen – was in welchem Bau gehen soll (heute überall nur die Tür)
| Bau | benutzen |
|---|---|
| Laube, Gartenhaus, Blockbohlenhaus, Kubus | sitzen, Laterne und Lampe, Fenster öffnen, Ofen anheizen, Schlafsofa (schlafen bis 7 Uhr), Tee kochen |
| Sauna | Ofen anheizen (Holz aus dem Holzlager), Temperatur steigt, Aufguss mit Dampf, obere und untere Bank, Sanduhr, Licht |
| Badezuber, Außendusche | Wasser einlassen, Ofen heizen, einsteigen; Dusche an und aus |
| Gewächshaus, Orangerie, Frühbeet | lüften (Tür, Dachfenster, Deckel), gießen, ernten, umtopfen, Kübel im Herbst hinein und im Mai hinaus tragen |
| Hochbeet, Gemüsebeet | säen und pflanzen, gießen, ernten nach dem Kalender |
| Schuppen, Holzlager | Geräte nehmen und zurückhängen, Mäher unterstellen, Holz einstapeln und holen |
| Feuerstelle, Grill | Feuer machen, sitzen; bei Trockenheit warnt der Berater |
| Wassertank, Regentonne | Gießkanne füllen, Füllstand nach dem Regen |
| Pergola, Sitzpavillon, Sitzplatz, Bank, Schaukel, Teich | sitzen, schaukeln, Licht; am Teich abends Frösche |

Vieles gibt es im Spiel schon und muss nur angeschlossen werden: Sitzen und Liegen (`PLAY.sit`, `GSEATS`), Lampen (`GLAMPS`, geliehenes Licht),
Ofen und Tee (Bungalow), Schlafen (Atelier), Gießen und Ernten (Gewächshaus, Gartenplaner), Holz spalten und tragen, Feuer (Feuer am Acker).

### Bedienung auf einen Blick (Laptop)
Klick wählt · Ziehen verschiebt · Mausrad zoomt (zu Fuß: dreht die Vorschau) · rechte Maustaste dreht den Blick · Doppelklick: hineingehen
bzw. hier stehen. Tab Ansicht · B Bibliothek · 1–8 Schnellleiste · R drehen · Entf löschen · Strg+Z / Strg+Y · Strg+D Kopie · M messen ·
V vorher/nachher · E benutzen oder anfassen · Q abbrechen · Alt Maus frei · Esc Auswahl aufheben, dann Menü.

### Worauf es baut (vorhanden)
Katalog, Konstruktion, Berater, Listen (`gbau/`), Pflanzen mit Wachstum, Schatten und Sonnenstand (`gplan/`, `GPSUN.shadeShare`), Greifen und
Ziehen im 3D-Bild (`pavilion/plan.js`: `pickItem`, `groundPoint`), Stile und Baukasten der Gartengebäude (`garden/stil.js`, `garten_kit.js`),
Aktionen (`KERN.act`), Bauphasen des Pavillons, Bilder aus dem Modell (Kacheln der Modus-Wahl), Menü je Modus (`modus/modus.js`, `SHOW`).
Neu zu bauen: der gemeinsame Rahmen (Bibliothek, Eigenschaften, eine Rückgängig-Liste), Wählen und Ziehen im Vogelblick, die Vorschau zu Fuß,
der Kameraflug (`game/camera.js`, gemeinsame Datei), Möbel als Teile in den geplanten Bauten, Zonen auf einem Raster.

### Reihenfolge (Vorschlag, jede Stufe eine eigene Version)
- **A Bedienung:** Vorschläge 1–3 – erst aufräumen und die Bibliothek, dann Anfassen im Vogelblick und zu Fuß, dann der Hebel mit Flug.
- **B Platz-Finder, Maße, Einrasten, Vorher | Nachher** (aus 6) – klein, sofort nützlich.
- **C Innen:** Möbel als Teile, Einrichten und Ausprobieren (4).
- **D Echt aussehen und Aufbau zeigen** (5).
- **E Sonnenkarte, Projektliste, Jahres-Regler, Gartenplan als PDF** (Rest von 6).
- **F Ideen, Stile, Varianten** (7).

### Entwurfsbilder (3.12., an Falko im Chat; nicht im Repo)
„Stand heute“ (echtes Bild: Begehen mit allem vom Spiel im Bild) und drei Entwürfe auf echten Bildern aus dem Modell: **Plan** (Bibliothek,
Griffe und Maße, Platz-Finder: rot unter 3 m zur Grenze; Laube am Teich 9,1 m zur Grenze, 2,0 m zur Garage, 3 680 €), **Zu Fuß** (Vorschau der
Laube hinter dem Teich, Schnellleiste, kleiner Plan), **Innen** (im Holzhaus: Möbel wählen und schieben, Liste zum Benutzen, Raum von oben).

