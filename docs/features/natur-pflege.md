# Natürlich gestalten – Pflege (feat/natur-pflege, V25)

> Seit V26 unter „Werkzeuge“: **Pflege und Technik: Pflege** ([v26-praxis.md](v26-praxis.md)).

Falko, 23.12.2026: Der Garten soll möglichst „sich selbst pflegen“, „gegebenenfalls ist auch Technologie nötig dafür“, aber „versuche aber das Spiel nicht zu überladen“. Auftrag:
`docs/plans/auftraege/v25-gemeinsam.md`, Abschnitt `pflege`. Vertrag mit `roboter`: `viz3/src/pflege/pf_geraete.js`.

## Was neu ist

Ein Eingang: **Werkzeuge → „Pflege“**. Ein Fenster an der Stelle der Bibliothek, vier Seiten.

- **Arbeit:** eine große Zahl („rund 1½ Stunden in der Woche“), zwölf Monate als Balken, die fünf größten Arbeiten. Ein Monat sagt, was in ihm zu tun ist; eine Arbeit, wodurch sie
  entsteht („Rasen von heute, rund 1.260 m²“) und unter „Woher?“, mit welchem Richtwert sie gerechnet ist. Gerechnet werden der Garten von heute und der Entwurf zusammen, die Zahl folgt
  jeder Änderung.
- **Weniger Arbeit:** unter jeder Arbeit zwei bis vier Wege, zuerst „Natur macht mit“ (Wiese statt Rasen, seltener mähen, Ziegen, dichte Mischung, Hecke wachsen lassen), dann „kluge
  Kleinigkeit“ (Mähkante, Mulch, einmal tief gießen, Laub unter die Sträucher, Laubgitter, Fensteröffner), dann „Automatik“ (Mähroboter, Tropfrohr mit Uhr und die Geräte von
  `roboter`). Jeder mit gesparten Stunden, Preis, Strom, Wasser und Voraussetzung. „Einbauen“ stellt es an einen passenden Platz in den Entwurf, „Zurücknehmen“ macht es rückgängig,
  beides ein Schritt von „Rückgängig“. Ein Gerät bekommt seine Leitung im selben Schritt. Die Kamera geht dorthin, wo sich etwas geändert hat: Sie steht dabei im Garten, mit freier Sicht
  (`blickAuf` in `gg_pflege.js`: 80 Standpunkte, gezählt werden freie Linien zu Punkten auf der ganzen Fläche; Sträucher am Rand sind mit drei Metern Höhe und zweieinhalb Metern Tiefe
  angenommen, Kronen etwas größer als in der Baumliste). Neu Gepflanztes wächst in zwei Sekunden ein.
- **Unsere Zeit:** ein Regler von einer halben bis acht Stunden in der Woche. Darunter die günstigste Auswahl, die dafür reicht, oder ehrlich, wie weit man kommt. „Alles übernehmen“
  baut sie in einem Schritt. Reicht die Zeit schon, steht dort nach Jahreszeiten, was noch zu tun ist, was man schon übernommen hat (mit „Zurücknehmen“) und der Weg weiter zu „Urlaub“.
- **Urlaub:** zwei bis sechs Wochen weg, Monat wählbar, übliches Wetter oder heiß und trocken. Zwei Karten nebeneinander, ohne und mit den Helfern des Entwurfs; darunter eine kurze
  Geschichte („Im Hochbeet hängen ab dem 4. Tag die Blätter …“) und was helfen würde. Ein Knopf spielt die Tage im Garten ab, ein Regler hält jeden an: Das Gras wächst, die Beete werden
  schlapp und braun, wo der Mäher hinkommt, bleibt es kurz. Verlässt man die Seite, ist der Garten wie zuvor, auch Datum und Uhrzeit.
- **Automatik:** jedes Gerät mit einem Wort („läuft“, „kein Strom“, „Leitung fehlt“, „Druck fehlt“), der Woche als Streifen (Nacht dunkel, Arbeit grün, Wasser blau) und dem, was es
  gerade tut. Fehlt etwas, legt ein Klick die Leitung oder stellt die Druckstation dazu. „Zuschauen“ stellt die Uhr auf den Beginn der nächsten Arbeit und danach zurück.

## Regeln, die überall gelten (`PFPLAN`)

- Gemäht wird nur am Tag, zwei Stunden nach Sonnenaufgang bis zwei Stunden vor der Dämmerung (Igel), nicht im Regen, nicht auf nassem Gras, nicht am Sonntag.
- Gegossen wird früh am Morgen, ein Kreis nach dem anderen; die Uhr am Hahn öffnet für ihre Kreise. Am Tag des Sprengers fährt der Mäher erst ab 14 Uhr.
- November bis März ruht alles, was Wasser führt; unter 3 °C bleibt es zu.
- `PFPLAN.jetzt(datum, stunde)` und `PFPLAN.fuer(id)` lesen die Geräte im Spiel (Uhr und Wetter des Spiels, `pf_spiel.js`).

## Technik

| Datei | Inhalt |
|---|---|
| `pflege/pf_geraete.js` | PFGERAET: eine Zeile je Gerät, Vertrag im Kopf (gemeinsam mit `roboter`) |
| `pflege/pf_plan.js`, `pf_spiel.js` | PFPLAN: Regeln, Woche, „jetzt“; Anschluss an Entwurf, Uhr, Wetter |
| `pflege/pf_werte.js`, `pf_aufwand.js` | Richtwerte mit Herkunft; Rechnung je Arbeit und Monat |
| `pflege/pf_ort.js` | Raster von einem halben Meter: wo wirklich Rasen wächst, wo Platz ist, was der Mäher erreicht |
| `pflege/pf_wege.js`, `pf_kit.js` | Wege, ihre Ersparnis (Garten mit und ohne gerechnet, keine festen Prozente), Leiter für „Unsere Zeit“, Preise aus `GBLISTE` |
| `pflege/pf_urlaub.js` | Urlaubsprobe: Bodenwasser je Beet, Gras, Glas, Tank, Tag für Tag mit `vs/vs_wetter.js`; die Sätze |
| `gg/gg_pflege.js`, `gg_pflege_seiten.js`, `gg_pflege_bild.js` | Fenster, Seiten „Urlaub“ und „Automatik“, das Bild im Garten (Rasenklassen der Halme, welke Beete) |

Speicher: `pav-pflege-v1` (`gewohnt`: was man sich vorgenommen hat, `ziel`: Stunden in der Woche). Alles unter `pflege/` läuft auch ohne Browser.

## Kosten

Vor dem ersten Öffnen nichts. Danach je Änderung am Entwurf eine Rechnung, 160 ms nachdem Ruhe ist: der Garten von heute 3 ms, ein fertiger Garten mit 60 Dingen 0,1 s (Prüfrechner ohne
Grafikkarte). Das Raster beim ersten Öffnen, die Suche nach Wegen und die Auswahl für „Unsere Zeit“ laufen in Häppchen, das längste rund 70 ms. Einen Urlaubstag zu zeigen kostet 0,1 ms. Das Bild der Urlaubsprobe nutzt die
vorhandenen Programme der Halme und Pflanzen (Kopien der Stoffe mit gleichem Programm), nichts wird neu übersetzt; die Höhe des Rasens ist eine Zahl in der Tafel der Halme
(`BWHALM.U.tBwK`, Zeile 18), sie wächst Tag für Tag. Der Strom wird nur für den gezeigten Monat gerechnet (rund 20 ms statt bis zu 1,8 s für das ganze Jahr).

## Zahlen und Quellen

- Rasen, Wiese, Beete, Gemüse, Hecken: Bayerische Landesanstalt für Weinbau und Gartenbau, „Zeit für Grün“ (2021); Obstbäume: dieselbe, „Streuobstbau“. Dieselben Werte wie in „Jahre“
  (`gp_jahre_daten.js`).
- Verdunstung nach Hargreaves aus Strahlung und Temperatur des eigenen Quadratkilometers (Juli rund 100 mm).
- **Angenommen** (steht so hinter „Woher?“): Ränder, Gießen, Laub, Ernten, Holz, Rinnen, Kompost, Lüften, Winterfest machen, Geräte ansehen, alle Abschläge für Gewohnheiten, Wasservorrat der
  Beete, Zuwachs des Grases, Wärme unter Glas. In der Nacht war keine Seite abrufbar, deshalb keine weiteren Belege.
- Preise und Verbrauch der Geräte: Datensätze der Versorgung (`vs_produkte_strom.js`, `vs_produkte_wasser.js`), Spannen ohne Hersteller.

## Tests

- Ohne Browser: `viz3/test/unit/natur_pflege.test.mjs`, `natur_pflege_wege.test.mjs`, `natur_pflege_urlaub.test.mjs`.
- Im Browser: `viz3/test/natur_pflege.py`, Teile `arbeit` und `urlaub`, bei 1280 × 631, Bauphase 0. Lauf 51287717456 (9f2dc973): 19/19 und 24/24, kein neues Zeichenprogramm.

## Noch offen

- Welken sieht man an den Beeten des Entwurfs, nicht im heutigen Gewächshaus.
- Zeit für Tiere und für Geräte von `roboter` hängt an deren Zeilen in `pf_geraete.js`; die Hühner stehen in der Urlaubsprobe mit einem eigenen Satz (eine Woche halten sie durch).

## Für den Lead

- Fremde Dateien, alle mit `v25-pflege` markiert: `modules.txt`, `shell/parts.txt`, `gg/gg_ordnung.js` (Zeile im Fenster „Werkzeuge“), `gg/gg_ansicht.js` (Fenster zählt beim Rahmen der Ansicht mit; ein freier Ort darf eine fertige Kamera mitbringen), `gbau/gb_regeln.js` (Tropfrohr im Beet ist keine Überschneidung und am Bach kein Bauwerk).
- Das Fenster meldet sich mit `GG.melde` an (`menue`); fehlt das im Stand, hat es ein eigenes Esc.
