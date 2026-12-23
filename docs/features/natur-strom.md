# Strom für den Garten: Sonne, Speicher, Kabel, Geräte

Falko, 22.12.2026, 23:32: „… Solarmodule und so weiter, die wir mit einer Powerstation … anschließen für die Werkstatt und für die Gebäude … optimale Stellen für Solarmodule finden, die passen
zu den jeweiligen Powerstations … die sollen verkabelt werden, und das ist natürlich alles elektrisch korrekt. Hier möchte ich verstehen, wie das funktioniert … Rasenmäherroboter … Windkraft“.
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `strom`. Branch `feat/natur-strom` (setzt auf `feat/natur-versorgung` auf).

## Was neu ist

- **Neun Geräte** in der Bibliothek, Gruppe „Strom“: Solarmodule, Faltmodul, Powerstation (drei Größen, Zusatzakkus), Stromzentrale (12 V 1,3 kWh · 48 V 4,8 · 48 V 9,6), Steckdosensäule,
  Gartenlicht (Wegeleuchte, Strahler), Mähroboter (mit und ohne Draht), Windrad, Wasserrad. Neutral gebaut, ohne Marken.
- **Module legen sich von selbst hin:** über ein Dach gezogen, liegen sie auf Haken und Schienen in der Dachebene; an eine Wand gezogen, hängen sie an Konsolen; sonst stehen sie auf einem Gestell mit
  Platten. Die Dächer liest das Programm aus dem Modell, wie es heute steht (Schornstein und Luke bleiben frei).
- **Beste Plätze:** Knopf in den Eigenschaften, sechs Vorschläge mit Ertrag im Jahr und im Dezember, für den Winter oder das ganze Jahr sortiert. Ein Klick setzt die Module um. Gerechnet wird jede Stunde
  im Jahr mit Häusern, Geplantem und Bäumen (mit und ohne Laub). Derselbe Schatten zählt in der Jahresrechnung der Versorgung.
- **Verstehen:** Schaltplan der Module (Plus rot, Minus schwarz, die Volt gegen das, was der Eingang verträgt, am Frostmorgen und am Sommermittag), Messwerte an jedem Gerät und Kabel, Verlust im Kabel als
  Keil; dünneres oder dickeres Kabel antippen und zusehen. Zu jedem Satz ein „Warum?“.
- **Was läuft damit?** Je Station: Kühlschrank, Pumpe, Tischkreissäge mit Anlaufstrom („mit Sanftanlauf“, „nein“). Die Sauna ehrlich: 10,5 kWh für einen Abend, das sind 4,4 kg Buche.
- **Lebendig (nur zu Fuß):** Der Mäher fährt von April bis Oktober am Tag hinaus, wendet am Rand, weicht Bäumen, Bauten und dem Bach aus und fährt abends rückwärts in seine Station. Wind- und Wasserrad
  drehen sich. Gartenlicht geht in der Dämmerung an, um Mitternacht aus.
- **Bauanleitungen** für alle neun („Zuschauen“, „Mitbauen“), mit der richtigen Reihenfolge: erst der Akku an den Regler, dann die Module.

## Zahlen, die überraschen

| | |
|---|---|
| Vier Module (1,76 kW) auf dem Carport | rund 1460 kWh im Jahr, aber nur 25 kWh im ganzen Dezember |
| Beste Wiese am Carport, 60° steil | 27 kWh im Dezember – im Winter ist der Himmel meist trüb, die Neigung ändert wenig |
| Windrad für 2900 € | rund 18 kWh im Jahr (2,2 m/s im Tal angenommen); ein Modul für 90 € bringt rund 370 |
| Wasserrad, 15 l/s auf 40 cm (angenommen) | 24 Watt Tag und Nacht, 0,6 kWh am Tag, auch im Dezember; braucht eine Erlaubnis |
| Mähroboter | 2 bis 7 kWh im Monat |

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
| `vs/vs_strom_leben.js`, `…_leben_rein.js` | Mäher, Räder, Gartenlicht |

Kleine Haken (`// natur-strom`) in `gb_3d.js` (Materialien, Modulbild, `vsb:`-Teile), `gb_buendel.js`, `gb_modus.js` (`anlegen`, `versetze`), `gb_regeln.js` (Gerät im Haus oder auf dem Dach ist richtig dort),
`gg_versorgung.js` (Messwerte im Leitungsfeld).

**Entscheidungen.** Laderegler, Akku und Wechselrichter sind nicht drei lose Geräte, sondern eine Tafel, auf der man den Weg des Stroms sieht; so ist sie innen immer richtig verdrahtet. Ein Gerät im Freien
ist ein Fehler, ein Lithium-Akku unter 0 °C lädt nicht (auch in der Jahresrechnung). § 13 NAV gilt dem Wortlaut nach für Anlagen hinter einem Netzanschluss; ohne Netz stützt sich der Hinweis auf DIN VDE 0100.

## Quellen

Produkte und Preise: in `vs_produkte_strom.js` je Eintrag. Wetter: Deutscher Wetterdienst 1991–2020 (`vs_wetter.js`). Vergleich Ertrag: PVGIS-SARAH3 bei gruenes.haus/photovoltaik-pv-ertrag (1018 kWh je kWp in der Mitte
Deutschlands; hier 923). Baurecht: § 63 ThürBO (Solar frei stehend bis 3 m hoch und 9 m lang, Windrad bis 10 m) – landesrecht.online. Bach: §§ 8, 9 WHG. Mehrere Geräte an einer Powerstation: DGUV
Information 203-032, 5.1. Strombelastbarkeit: DIN VDE 0298-4, Verlegeart C, 30 °C, zwei belastete Adern, Tabelle geprüft an ABB „Kabel- und Leitungsdimensionierung“ (2CDC400027D0104, 2023-10).

**Annahmen:** Zusatzakkus, Faltmodul, Mast, Kleinteile, Elektriker (380 €), Eigenverbrauch der Powerstations, Wassermenge und Gefälle des Bachs, Anlaufstrom viermal Nennleistung, Verbrauch des Mähers ohne Draht.

## Kosten

Vier Module, Stromzentrale, Powerstation, Säule, Leuchte, Windrad: zusammen rund 9 700 Dreiecke, ein neues Programm (Modulglas), sonst vorhandene Materialien. Suche nach den besten Plätzen: 0,2 bis 0,8 s im
Test-Browser. Bewegtes: vier kleine Netze je Mäher, drei je Wasserrad, eines je Windrad; nur zu Fuß und unter 45 m. Ohne Geräte im Entwurf läuft nichts.

## Noch offen

- Der Bach: Wassermenge und Gefälle messen, dann stimmt das Wasserrad.
- Schatten von Modulreihen aufeinander zählt nicht. Hügel und Nachbarhäuser nur über einen Horizont von 3°.
- Steckdosen und Lampen in den Gebäuden als eigene Teile; heute deckt ein Kabel zum Gebäude dessen Bedarf.
- Im Vogelblick steht der Mäher still (das Bild wird dort nur bei Bedarf gezeichnet); das Gartenlicht leuchtet auch dort.

## Tests

`viz3/test/unit/natur_strom_elek.test.mjs`, `natur_strom_sonne.test.mjs`, `natur_strom_leben.test.mjs`; Browser `viz3/test/natur_strom.py` (25 Prüfungen), `garten_versorgung.py`.
Angesehen in beiden Lagen des Gartens (`?lage=echt` und wie gezeichnet); „Zuschauen“ an der Stromzentrale bis zum Feierabend.
Geändert: `gbau.test.mjs` (ein Gerät darf so hoch wie ein Mast sein), `garten_masse.test.mjs` (ein Gerät hat die Größe, in der es verkauft wird, keine Griffe).

## Für den Lead

`feat/natur-versorgung` zuerst oder zusammen mit diesem Branch einspielen; beide sind ineinander geführt. Kartenbilder kleiner Geräte: `--platz=-13.4,6.4` (gemähter Rasen).
