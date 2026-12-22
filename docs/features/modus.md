# Startbildschirm: einen Modus wählen (feat/modus, V20j)

Falko, 2.12.2026 19:25: „Grundsätzlich braucht es beim Start der App in Zukunft ein Menü, bei dem man auswählt, in welchen Modus man
wechseln möchte, anstatt sich wild durchs Menü rechts zu klicken … GTA Ratsche oder Open World oder Gartenplaner, wo auch dazu gehört,
dass dieser Turm in der Mitte entsteht, aber auch alles, was zur Gestaltung des Gartens gehört.“ Angeklickt: die Auswahl **jedes Mal, mit
„Weiter“ obenan**; **jeder Modus ein eigenes, schlankes Menü**; der Gartenmodus **alles in einem, mit Reitern**; dazu **alle vier**
weiteren Modi.

## Bedienung

- **Beim Öffnen** erscheint die Auswahl – schon während das Modell lädt (unten der Ladebalken). Eine früh gewählte Kachel zeigt
  „startet, sobald geladen“ und startet von selbst. Ganz oben **„Weiter · <Modus>“** mit dem zuletzt gespielten Modus (beim ersten
  Besuch stattdessen: „Neu hier? Am besten mit Offene Welt beginnen“).
- **Drei große Kacheln:** Offene Welt · Grenzland (GTA Ratscher, für Erwachsene) · Garten & Pavillon planen. **Vier weitere:**
  Zombie-Nacht · Ratscher von oben · Zukünfte erproben (mit „als Workshop für den Beamer“) · Werkstatt Klingenholz. Jede Kachel mit
  einem Bild aus dem Modell, Name und einem Satz.
- **Im Spiel:** Menü (☰ oder Esc) → oben „Modus · <Name> · **Modus wechseln**“. Die Auswahl hat dann ein ×, „Zurück zu <Modus>“
  und markiert den laufenden („läuft gerade“); Esc schließt sie. Wer einen anderen wählt, beendet den laufenden – Spielstände bleiben.
- **Schlanke Menüs** (Tabelle `SHOW` in `modus/modus.js`):

  | Modus | Hingehen | Erleben (Szenen) | Gestalten | Aufgaben, Inventar |
  |---|---|---|---|---|
  | Offene Welt, Werkstatt | alles | ja (ohne die Modi) | – | ja |
  | Garten & Pavillon | Modell, Pavillon, Garten | nur Licht | ja | – |
  | Grenzland, Zombie-Nacht | – | – | – | ja |
  | Ratscher von oben, Zukünfte | – | – | – | – |

  „Zusammen spielen“ steht oben auf Erleben; Ratscher von oben und Zukünfte haben keine Seite Erleben und zeigen es auf ihrer
  Startseite. Die Karte „Nach Suhl“ fehlt im Gartenmodus. So passt die Startseite in jedem Modus ohne Scrollen (Rechner ab etwa 660 px
  Fensterhöhe, Handy 390 × 844).

  Einstellungen und Hilfe gibt es überall. Die Modi stehen nicht mehr unter „Szenen“; die Knöpfe „Garten & Bau planen“ und
  „Garten planen“ in Gestalten sind weg (das ist jetzt der Modus).
- **Garten & Pavillon planen** beginnt in der 3D-Ansicht am fertigen Pavillon (stand er auf „Heute“, steht er jetzt fertig – eine
  Meldung sagt es), im neuen Reiter **Pavillon** (Leiste: Pavillon | Bauten | Pflanzen): Bauphase mit Regler,
  ◀ ▶ und Bauabschnitten (Heute, Vorbereitung, Sockel, Erdgeschoss … Fertig), Kosten bis hierher und gesamt, „Bauweise, Material
  und Kosten dieser Phase“; Variante Leiter oder Turm; Fassade, Einrichtung, Gartengebäude einrichten (ihre Fenster treten an die
  Stelle des Planungsfensters und geben es beim Schließen zurück); Hineinschauen (Vor der Tür, Bibliothek, Arbeitsraum, Lounge,
  Dachterrasse). Im Gartenmodus fehlen „Losgehen/Draufsicht“ und der zweite Bauphasen-Regler unten links – die Leiste führt.
- **Adressen:** `?modus=welt|grenzland|garten|zombie|strategie|zukunft|werkstatt` startet ohne Auswahl, `?modus=wahl` zeigt sie
  immer (auch unter Testautomatik). Ohne Auswahl starten auch `?szenario=`, `?workshop=`, `?dorf=`, `?amt=`.

## Aufbau

- `viz3/src/modus/modus.js` (MODUS): die Modi (`MODES`: Name, Text, Start über die Szenarien der Features `KERN.scenario`, `on()`
  aus ihren eigenen Zuständen – `GLSTATE.on`, `ZSTATE.on`, `STRAT.on`, `ZUKUNFT.S.on`/`WORKSHOP.S.on`, `GBAU.on` –, `stop()` mit
  ihren eigenen Funktionen), die Auswahl (`#modus`), der Wechsel (`leaveOthers` → Start), der Abgleich je Bild (ein Modus, den
  sein eigener Knopf beendet oder ein Neuladen fortsetzt, zählt; sonst Offene Welt), das Menü (`#mmodus`, Klasse `mod-aus`).
  Gespeichert: `pav-modus-v1` `{ last, n }`. `body[data-modus]`, `body[data-modwahl]` für CSS.
- `viz3/src/gbau/gb_pavillon.js` (GBPAV): der Reiter Pavillon – nur Vorhandenes (`setPhase`, `setVariant`, die Knöpfe `#facbtn`,
  `#intbtn`, `#stilmenubtn`, `#ph-info`, die Orte des Pavillons).
- `viz3/shell/css/modus.css`; Bilder `viz3/extra/modus/dist/modus/<id>.jpg` (640 × 400, aus dem Modell gerechnet – Werkzeug im
  Testordner der Sitzung, Blickpunkte in `test/modus.py` nicht nötig).
- **Gemeinsame Dateien (Haken, markiert):** `game/tutorial.js` (die Einführung erscheint erst nach der Wahl und nur in der Offenen
  Welt), je eine Zeile `src/modules.txt` und `shell/parts.txt`.
- **Unter Testautomatik** (`navigator.webdriver`) ohne `?modus` bleibt alles wie vorher (kein Bildschirm, kein Menüfilter) – die
  älteren Tests klicken wie bisher.

## Test

`viz3/test/modus.py` (mit echter Maus): Auswahl beim Laden, früh gewählt → startet nach dem Laden; Bilder da; Reiter Pavillon
(Fertig, Variante, Fassade); Menü des Gartenmodus; „Modus wechseln“ (×, Esc, „Zurück zu“); alle sieben Modi nacheinander, der
vorige endet; Menüs von Grenzland und Offener Welt, keine Modi unter den Szenen; „Beenden“ des Gartenmodus → Offene Welt; nach dem
Neuladen „Weiter · Offene Welt“; `?modus=garten`.

## Offen

- Die Kopfzeile der Seite (3D-Modell, 360°, Bilder, Raumführung) stammt aus der Zeit vor dem Spiel – in die Auswahl verlegen?
- Eigene Aufgabenlisten je Modus; der Grenzland-eigene Ausstieg könnte gleich zur Auswahl führen.
- Telefon: die Auswahl stapelt sich einspaltig; am iPhone nicht geprüft.
