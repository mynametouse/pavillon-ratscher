# Strom für den Garten: Sonne, Speicher, Kabel, Geräte

Falko, 22.12.2026, 23:32: „… Solarmodule und so weiter, die wir mit einer Powerstation … anschließen für die Werkstatt und für die Gebäude … optimale Stellen für Solarmodule finden, die passen
zu den jeweiligen Powerstations … die sollen verkabelt werden, und das ist natürlich alles elektrisch korrekt. Hier möchte ich verstehen, wie das funktioniert … Rasenmäherroboter … Windkraft“.
Falko, 23.12.2026: „Wenn noch etwas fehlt und realistisch sinnvoll ist oder die Qualität enorm erhöhen kann … dann mach hier bitte weiter“.
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `strom`. Branch `feat/natur-strom`: **V24 (`feat/natur-v24` c1daaf2a) und `feat/natur-waerme` (e16c90c4) sind darin, dazu die letzten Verbesserungen am Strom.**

## Was neu ist

- **Neun Geräte** in der Bibliothek, Technik → Strom: Solarmodule, Faltmodul, Powerstation (drei Größen, Zusatzakkus), Stromzentrale (12 V 1,3 kWh · 48 V 4,8 · 48 V 9,6), Steckdosensäule,
  Gartenlicht (Wegeleuchte, Strahler), Mähroboter (mit und ohne Draht), Windrad, Wasserrad. Neutral gebaut, ohne Marken.
- **Module legen sich von selbst hin:** über ein Dach gezogen, liegen sie auf Haken und Schienen in der Dachebene; an eine Wand gezogen, hängen sie an Konsolen; sonst stehen sie auf einem Gestell mit
  Platten, selbst gebaut aus Kantholz oder aus Stahl. Die Dächer liest das Programm aus dem Modell, wie es heute steht (Schornstein und Luke bleiben frei).
- **Alles steht, wo es ein Elektriker hinstellen würde:** die Stromzentrale mit dem Rücken an einer echten Wand, nie im Schlafraum, nie am Ofen, nie vor einem Tor; draußen in einem **Schrank aus
  Lärche** mit Blechdach und gedämmtem Akkufach. Der Mäher parkt an einer Hauswand. Module stehen nicht über der Feuerstelle, nicht auf den Wegen von Tür zu Tür und halten so viel Abstand, dass eine
  Reihe der anderen im Dezember nicht die Sonne nimmt (sonst sagt die Tafel, wie viel es kostet). Brennnesseln am Wandfuß machen dem Schrank Platz.
- **Beste Plätze:** Knopf in den Eigenschaften, sechs Vorschläge mit Ertrag im Jahr und im Dezember, für den Winter oder das ganze Jahr sortiert. Ein Klick setzt die Module um. Gerechnet wird jede Stunde
  im Jahr mit Häusern, Geplantem und Bäumen (mit und ohne Laub). Derselbe Schatten zählt in der Jahresrechnung der Versorgung.
- **Verstehen:** Schaltplan der Module (Plus rot, Minus schwarz, die Volt gegen das, was der Eingang verträgt, am Frostmorgen und am Sommermittag), Messwerte an jedem Gerät und Kabel, Verlust im Kabel als
  Keil; dünneres oder dickeres Kabel antippen und zusehen. Zu jedem Satz ein „Warum?“.
- **Messgerät in der Hand (zu Fuß):** Schrank öffnen, auf einen Punkt schauen, und das Gerät zeigt Volt oder Ampere, wie sie zu dieser Stunde, diesem Wetter und diesem Akkustand gehören. Ein Satz
  sagt, was das heißt.
- **Strom sehen:** Beim Messen laufen Perlen über die Kabel, gelb von der Sonne, blau ins Haus, auf dem schwarzen Kabel zurück, so schnell, wie Strom fließt. Abends drehen sie am Akku um. Bei 230 Volt
  schwingen sie nur hin und her. Anzeigen an Wechselrichter und Powerstation zeigen dasselbe in Zahlen.
- **„Was darf es kosten?“** in der Zeile Strom: vier Stufen von 390 bis 7.070 Euro (Wochenende, zu zweit), Regler oder eigene Summe, zwölf Monate, eigene Stunden, Preis mit Firma und über zehn Jahre, je
  Kilowattstunde neben dem Strom aus dem Netz. „Was wäre, wenn …“: sechs Fälle, Stunde für Stunde gerechnet. „Einbauen“ stellt alles auf.
- **Was läuft damit?** Je Station: Kühlschrank, Pumpe, Tischkreissäge mit Anlaufstrom („mit Sanftanlauf“, „nein“). Die Sauna ehrlich: 10,5 kWh für einen Abend, das sind 4,4 kg Buche.
- **Lebendig (nur zu Fuß):** Der Mäher fährt von April bis Oktober am Tag hinaus, wendet am Rand, weicht Bäumen, Bauten und dem Bach aus und fährt abends rückwärts in seine Station. Wind- und Wasserrad
  drehen sich. Gartenlicht steht am Weg vom Tor zur Tür, geht in der Dämmerung an, um Mitternacht aus, und beleuchtet Gras und Wände wie die Lampen von `aussen` (GGABEND, derselbe Schalter).
- **Bauanleitungen** für alle neun („Zuschauen“, „Selbst bauen“), mit der richtigen Reihenfolge: erst der Akku an den Regler, dann die Module. Alle neun sind vom ersten bis zum letzten Handgriff
  durchgespielt.

## Zahlen, die überraschen

| | |
|---|---|
| Vier Module (1,76 kW) auf dem Carport | rund 1460 kWh im Jahr, aber nur 25 kWh im ganzen Dezember |
| Beste Wiese am Carport, 60° steil | 27 kWh im Dezember – im Winter ist der Himmel meist trüb, die Neigung ändert wenig |
| Windrad für 2900 € | rund 18 kWh im Jahr (2,2 m/s im Tal angenommen); ein Modul für 90 € bringt rund 370 |
| Wasserrad, 15 l/s auf 40 cm (angenommen) | 24 Watt Tag und Nacht, 0,6 kWh am Tag, auch im Dezember; braucht eine Erlaubnis |
| Mähroboter | 2 bis 7 kWh im Monat |
| Ein Feld 2,5 m hinter dem anderen | verliert im Dezember fast die Hälfte, mit 5 m Abstand nichts |
| Kilowattstunde über zehn Jahre (Wochenende, zu zweit) | „Einfach“ 41 Cent, „Solide“ 1,24 €, „Hochwertig“ 5,00 €, „Besonders“ 5,88 €; aus dem Netz im Schnitt 37,3 Cent, der Anschluss kostet 3.463 € bis 30 m |

## Technik

| Datei | Inhalt |
|---|---|
| `vs/vs_strom_rein.js` (VSELEK, rein) | Reihen und Spannung bei −15 °C, Eingänge, Aufteilung, Spannungsfall, Strombelastbarkeit, Sicherung, Anlauf, Wind, Wasserrad, Sauna |
| `vs/vs_produkte_strom.js` (VSPSTROM, VSPROD_STROM) | käufliche Produkte: Datenblattwerte, Preis mit Tag und Seite; `ann` nennt, was angenommen ist |
| `vs/vs_strom_bau.js` (VSSBAU, rein) | die Geräte aus Teilen |
| `vs/vs_strom_werk.js` (VSSWERK, rein) | Bauanleitungen |
| `vs/vs_strom.js` (VSTROM, rein) | Typen, Stunde, Prüfung, Kabelquerschnitt, Messwerte; `EXT.licht` bekommt den Schatten |
| `vs/vs_strom_sonne.js` (VSSONNE, rein) | Ertrag einer Fläche mit Schatten, Dachflächen aus Dreiecken, beste Plätze |
| `vs/vs_strom_orte.js` (VSORTE) | dasselbe in diesem Garten: `suche`, `ertrag`, `anlegen` |
| `vs/vs_strom_ui.js` (VSSUI) | Abschnitt in den Eigenschaften, Messwerte eines Kabels |
| `vs/vs_strom_leben.js`, `…_leben_rein.js` | Mäher, Räder, Gartenlicht, Schranktüren mit Licht |
| `vs/vs_strom_platz.js` (VSPLATZ) | wo ein Gerät hingehört: `setze`, `anlehnen`, `laufwege`, `klein`, `leuchte` |
| `vs/vs_strom_jetzt.js` (VSJETZT, rein) | was in diesem Augenblick fließt: `jetzt`, `punkt`, `fluss` |
| `vs/vs_strom_messen.js` (VSMESSEN), `vs_strom_fluss.js` (VSFLUSS) | Messgerät und Anzeigen, die Perlen auf den Kabeln (ein Netz, ein Zeichenaufruf, nur beim Messen) |
| `vs/vs_strom_budget.js` (VSSBUDGET, rein), `gg/gg_strom_budget.js` (GGSBUDGET) | Stufen, Preise, „Was wäre, wenn …“; die Tafel dazu (`GGVS.teil('strom', …)`) |
| `vs/vs_strom_saum.js` (VSSAUM) | Brennnesseln und Gras am Wandfuß weichen dem, was dort hingestellt wird (4 ms, nur nach einer Änderung) |

Kleine Haken (`// natur-strom`) in `gb_3d.js` (Materialien, Modulbild, `vsb:`-Teile), `gb_buendel.js`, `gb_modus.js` (`anlegen`, `versetze`), `gb_regeln.js` (Gerät im Haus oder auf dem Dach ist richtig dort),
`gg_versorgung.js` (Messwerte im Leitungsfeld; ein Speicher, der nicht am Haus steht, bekommt ein Kabel dorthin; der freie von zwei Eingängen), `gg_versorgung_ort.js` (fragt zuerst `VSPLATZ.setze`,
für den Rasen `VSORTE.frei`), `vs_kern.js` (`lauf` herausgegeben), `gb_bau.js` (ein Stab mit eigener Bauphase behält sie), `gg_mitbau.js` (**Fehler behoben:** Wer auf der anderen Seite eines Pfostens
stand, konnte eine Arbeit nie beginnen – sie brach im selben Augenblick ab).

**Entscheidungen.** Laderegler, Akku und Wechselrichter sind nicht drei lose Geräte, sondern eine Tafel, auf der man den Weg des Stroms sieht; so ist sie innen immer richtig verdrahtet. Ein Gerät im Freien
ohne Schrank ist ein Fehler, ein Lithium-Akku unter 0 °C lädt nicht (auch in der Jahresrechnung); im Schrank hält ihn eine Heizmatte frostfrei, ihr Strom zählt mit. Geräte hängen auf einer Platte aus
Faserzement, nicht auf Holz. Sechs Module an einem Regler wären 43 A, er verträgt 35 A: dafür gibt es den zweiten Laderegler. § 13 NAV gilt dem Wortlaut nach für Anlagen hinter einem Netzanschluss; ohne Netz stützt sich der Hinweis auf DIN VDE 0100.

## Quellen

Produkte und Preise: in `vs_produkte_strom.js` je Eintrag. Wetter: Deutscher Wetterdienst 1991–2020 (`vs_wetter.js`). Vergleich Ertrag: PVGIS-SARAH3 bei gruenes.haus/photovoltaik-pv-ertrag (1018 kWh je kWp in der Mitte
Deutschlands; hier 923). Baurecht: § 63 ThürBO (Solar frei stehend bis 3 m hoch und 9 m lang, Windrad bis 10 m) – landesrecht.online. Bach: §§ 8, 9 WHG. Mehrere Geräte an einer Powerstation: DGUV
Information 203-032, 5.1. Aufstellort des Akkus: DGS Fachregeln für Lithium-Solarstromspeicher (Januar 2026). Nicht brennbarer Untergrund, Abstände: Handbuch eines Ladereglers 150 V (Victron). Netzanschluss:
Preisblatt NAV der Thüringer Energienetze ab 1.1.2026 (ob dieser Betreiber hier zuständig ist, fragt man dort). Strom aus dem Netz: BDEW Strompreisanalyse 10/2026, Seite 10. Strombelastbarkeit: DIN VDE 0298-4, Verlegeart C, 30 °C, zwei belastete Adern, Tabelle geprüft an ABB „Kabel- und Leitungsdimensionierung“ (2CDC400027D0104, 2023-10).

**Annahmen:** Zusatzakkus, Faltmodul, Mast, Kleinteile, Elektriker (380 €), Eigenverbrauch der Powerstations, Wassermenge und Gefälle des Bachs, Anlaufstrom viermal Nennleistung, Verbrauch des Mähers ohne Draht.

## Kosten

Vier Module, Stromzentrale, Powerstation, Säule, Leuchte, Windrad: zusammen rund 9 700 Dreiecke, ein neues Programm (Modulglas), sonst vorhandene Materialien. Suche nach den besten Plätzen: 0,2 bis 0,8 s im
Test-Browser. Bewegtes: vier kleine Netze je Mäher, drei je Wasserrad, eines je Windrad; nur zu Fuß und unter 45 m. Ohne Geräte im Entwurf läuft nichts.

## Noch offen

- Der Bach: Wassermenge und Gefälle messen, dann stimmt das Wasserrad.
- Hügel und Nachbarhäuser zählen beim Schatten nur über einen Horizont von 3°.
- Steckdosen und Lampen in den Gebäuden als eigene Teile; heute deckt ein Kabel zum Gebäude dessen Bedarf, im Budget stehen sie mit 180 €.
- Schnee auf den Modulen zählt nur in „Was wäre, wenn …“, im Bild liegt keiner.
- Auf Falkos Laptop ist nichts davon gemessen.
- Im Vogelblick steht der Mäher still (das Bild wird dort nur bei Bedarf gezeichnet); das Gartenlicht leuchtet auch dort.

## Tests

Rein: `viz3/test/unit/natur_strom_elek`, `_sonne`, `_leben`, `_jetzt` (9), `_budget` (9). Browser: `natur_strom.py` (24: Dächer, Plätze, Verdrahtung, Prüfung, Eigenschaften, Mäher), `natur_strom_anlage.py`
(27: was „Versorgung“ einbaut, Schrank, Messgerät, Perlen, Kosten, Nacht), `natur_strom_bauen.py` (10: „Selbst bauen“ mit einem Läufer, nur nötig, wenn sich Schritte ändern), `garten_versorgung.py` (33).
Die ersten beiden waren eine Datei; zwei Seiten brauchen auf kleinen Rechnern weniger Speicher (mit V23b sind es für eine Seite über 5 GB).

**Geänderte Erwartungen:** `gbau.test.mjs` (ein Gerät darf so hoch wie ein Mast sein), `garten_masse.test.mjs` (ein Gerät hat die Größe, in der es verkauft wird, keine Griffe). Beim Zusammenführen mit V23b:
`garten_versorgung.py` öffnet die Tafel über „Werkzeuge“ (`lib.werkzeug`), `natur_waerme.py` rechnet mit den zwei Programmen der gemeinsamen Flammen und des Rauchs statt mit einem eigenen.

## Für den Lead

- **Neu gegenüber `feat/natur-v24` (c1daaf2a)**, alles schon darauf gemischt: Perlen auf den Kabeln („Strom sehen“), Lampen am Weg über GGABEND, Stromzentrale nie vor dem Tor der Garage, Module nicht auf
  Wegen und nicht hintereinander, Nesseln weichen, Tests geteilt. `git merge feat/natur-strom` geht ohne Überschneidung.
- Geprüft auf diesem Stand: Einzeltests 1719 von 1719, `natur_strom` 24, `natur_strom_anlage` 27, `garten_versorgung` 33 (alle grün, Rechner im Chat, Stufe „schnell“).
- `gg_mitbau.js`: E beginnt einen Griff jetzt mit einem Druck von jeder Seite (die Behebung aus `natur-hand` und meine sind zusammengeführt).
- Kartenbilder kleiner Geräte: `--platz=-13.4,6.4` (gemähter Rasen).
- Der Hinweis zum Sonnenuntergang in `time/daynight.js` (Zeile 1016) spricht noch vom Pavillon („Im Pavillon gehen die Lampen an“). Das passt nicht mehr zu heute; die Datei gehört nicht mir.
