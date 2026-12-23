# Wasser für den Garten: Brunnen, Filter, Tank, Dusche, Spüle, Toilette, Schilfbeet, Gießen

Falko, 22.12.2026: „… wir haben Grundwasser und könnten Wasser nach oben pumpen, und wir haben einen kleinen Tischwasserfilter … Wärme, Strom, Wasser, sauberes Wasser, Trinkwasser,
Duschwasser, all das muss gut ineinander greifen … Wie kann die vielleicht auch im Winter funktionieren, wenn es Frost wird“.
Auftrag: `docs/plans/auftraege/versorgung-gemeinsam.md`, Teil `wasser`. Branch `feat/natur-wasser` (Kern: `docs/features/natur-versorgung.md`).

## Was neu ist

**15 Geräte in der Gruppe „Wasser“**, jedes mit eigenem Modell, Bild auf der Karte, Preisliste, „Zuschauen“, „Selbst bauen“ und Bauheft:
Gartenbrunnen (Schwengelpumpe, 24-Volt-Tauchpumpe oder Hauswasserwerk) · Druckstation mit Kessel · Filterwand in fünf Ausführungen · Tischfilter · Wassertank im Haus · Tank in der Erde
(1500, 3000, 5000 l) · Regenspeicher am Fallrohr · Warmes Wasser (Badeofen mit Holz, 15-l-Boiler, Speicher am Ofen) · Gartendusche (Solarsäule oder Kabine) · Spüle für draußen ·
Toilettenhäuschen mit Trenntoilette · Schilfbeet · Zapfstelle (einfach, frostsicher, mit Gießuhr und Bodenfühler) · Rasensprenger · Tropfrohr im Beet.

**„Was die Stufen herausholen“** an der Filterwand (Eigenschaften): die Stufen in der richtigen Reihenfolge mit Aufgabe und Wechsel, darunter für zehn Stoffe grün, gelb oder rot, was danach
noch im Wasser ist. Wer Laborwerte hat, trägt sie ein: Bei 80 mg Nitrat sagt die Wand, dass nur eine Osmose hilft. Ohne Labor steht dort immer: Erst das Labor, dann trinken.

**„Zahlen dazu“** bei den anderen Geräten: Liter in der Minute, Strom für 1000 Liter, Druckverlust auf 30 und 60 m, Holz für eine Badeofenfüllung, wann ein Rohr bei −10 °C zufriert,
was ein Heizkabel im Winter frisst, wie lange man sprengt.

**Der Kreis des Sprengers im Plan** ist so groß, wie er wirft (5, 8, 10, 12 m), und wandert mit. Das Tropfrohr zeigt den Streifen, den es wässert. Im Vogelblick nur, wenn die Versorgung offen
oder das Gerät gewählt ist.

**Das Wasser läuft.** Zu Fuß (E): pumpen, Kanne füllen, Spüle auf, duschen, Sprenger an. Der Schwengel geht auf und ab, der Regner
wandert Schlag für Schlag im Kreis. Alles geht von selbst wieder aus. In den Frostmonaten kommt draußen nichts, nur die frostsichere Säule gibt Wasser.

**Der Prüfer** warnt bei: Brunnen tiefer als eine Saugpumpe saugt, UV-Licht ohne Strom, Speicher ohne Ofen, fehlendem Ablauf, zu engem Rohr, langem Warmwasserweg, zu schwacher Pumpe für den
Sprenger, allem, was vor dem Frost geleert werden muss, und nennt Anzeige- und Erlaubnispflichten mit Quelle.

## Technik

| Datei | Inhalt |
|---|---|
| `vs/vs_wasser_regeln.js` (VSWR, rein) | Druckverlust (Darcy-Weisbach, Swamee-Jain), Arbeitspunkt der Pumpe, Saughöhe, Kessel, Filterkette, Frosttiefe (Stefan), Einfrieren, Heizkabel, Warmwasser, Holz, Regen, Gießen |
| `vs/vs_produkte_wasser.js` | rund 30 Produkte mit Preis, Datum, Quelle; Materialpreise; Rechtshinweise (`VSWRECHT`) |
| `vs/vs_wasser_form.js` (VSWFORM, rein) | gedrehte, gebogene, weiche Formen als Teile `{ t: 'stein', vsw, a }` |
| `vs/vs_wasser_bild.js` (VSWBILD) | ein Bild 512², vier gemeinsame Materialien `vsw`, `vsw_klar`, `vsw_nass`, `vsw_lose` (was sich bewegt) |
| `vs/vs_wasser_geraete.js` (VSWBAU, rein) | die 15 Geräte, ihre Anschlüsse, wo das Wasser austritt (`B.info.wasser.strahl`) |
| `vs/vs_wasser_werk.js` (VSWWERK, rein) | Bauanleitungen und Phasen |
| `vs/vs_wasser_text.js` (VSWTEXT, rein) | „Zahlen dazu“, Filtertafel, Laborwerte |
| `vs/vs_wasser.js` (VSWASSER, rein) | Katalog, Stunde für Stunde, Prüfer, Rohrweiten |
| `gg/gg_wasser.js` (GGWASSER) | Kreis im Plan, laufendes Wasser, Eigenschaften |

Laborwerte liegen im Browser unter `pav-vs-labor`, sie gelten für den ganzen Garten und stehen in keinem Entwurf.

**Entscheidungen**
- Reihenfolge der Filter: Sieb → Enteisenung → Feinfilter → Aktivkohle → Membran (oder Osmose) → UV-Licht. Osmose nur bei Nitrat oder Metallen, sie braucht Strom und verwirft Wasser.
- Trinkwasser heißt nie „sicher“, solange keine Laborwerte da sind. Der Tischfilter gilt nicht als Sperre gegen Viren.
- Das Ja zum Trinkwasser kommt erst, wenn Keime, Nitrat, Uran, Arsen und Blei eingetragen sind und passen. Fehlt einer, nennt ihn die Wand.
- Frost: Vorgabe 80 bis 100 cm wie im Auftrag. Für Hauptleitungen im Mittelgebirge werden sonst 1,2 bis 1,5 m genannt. Unter geräumten Wegen steht der Hinweis im Text.
- Leeren kommt vor Dämmen und Heizkabel: 5 m Kabel mit 10 W/m brauchen im Winter rund 118 kWh.
- Graben und Rohrverlegung zeigt der Kern (`vs/vs_graben.js`), hier ist nichts doppelt gebaut.

**Annahmen**: Rauheit und Bögen der Rohre, Pumpenkurve des Hauswasserwerks (Parabel zwischen den Eckwerten), Verdunstung je Monat, Bedarf je Person, Wirkungsgrad des Badeofens (55 %),
Druckverlust der Filterstufen, Durchfluss der Regner je Wurfweite, Preis des 100-l-Speichers. Der Typ von Falkos Pumpe und Tischfilter ist nicht bekannt.

**Quellen Recht** (keine Rechtsberatung): WHG §§ 8–10, 46, 49; ThürWG §§ 39, 41 (Merkblatt Weimarer Land 2020 nennt drei Monate Vorlauf, das WHG einen); TrinkwV 2023 §§ 11, 28, 29 und Anlagen 1–3.
Die Links stehen in `VSWRECHT`, die der Produkte bei jedem Produkt.

## Kosten

- Geräte: 1 bis 12 Zeichenaufrufe, 1500 bis 12 600 Dreiecke, Schilfbeet rund 20 000. Alle 18 Varianten im Test zusammen 103 Aufrufe, 86 000 Dreiecke.
- Keine neuen Shader-Programme nach dem ersten Gerät, keine neue Lampe. Laufendes Wasser: ein Material, 1 bis 3 Aufrufe je Gerät, nichts in der Szene, wenn alles zu ist.
- Kein neuer Download, die Bilder entstehen im Browser (512², einmal). Karten: 15 JPEG, zusammen etwa 370 kB, nur bei Bedarf geladen.

## Noch offen

- Tropfrohr liegt auf dem Boden des Gartens, nicht auf der Erde eines Hochbeets.
- `eslint` ist auf dem Rechner dieses Chats nicht installiert, `tools/check/lint.mjs` lief dort nicht.

## Tests

- `viz3/test/unit/natur_wasser.test.mjs` (11): Rohre gegen Tabellenwerte, Pumpen, Filterkette, Frost, Formen geschlossen, alle Ausführungen mit Preis und Bauplan, Texte.
- `viz3/test/natur_wasser.py` (29): alle Geräte im Bild, Materialien und Programme, Kreis im Plan, laufendes Wasser, Filtertafel, Abbau. Bilder in `out/natur_wasser/`.
- Ansehen: `python3 tools/garten/wasser_blick.py 9230 [Name …]` → `out/wasser_blick/` (Namen mit `lauf-` zeigen laufendes Wasser).
- `tools/garten/bilder.py`: eigenes Rezept für die Wassergeräte. Die Prüfung mit dem Kasten entfällt dort, weil das Gras weggenommen ist und der Kasten erst 40 cm über dem Boden beginnt.

## Für den Lead

Kleine Eingriffe in fremden Dateien, alle mit `natur-wasser` markiert: `gbau/gb_3d.js`, `gbau/gb_heft_bild.js`, `gbau/gb_heft.js` (Teile mit `vsw`), `gbau/gb_echt_rein.js` (was in der Erde liegt, wirft keinen
Kontaktschatten), `gbau/gb_mehr_versorgung.js` (`vs.bild`: Karte mit Bild auch ohne Produktauswahl), `shell/css/gg_versorgung.css` (am Ende), `src/modules.txt`, `tools/garten/bilder.py`.
