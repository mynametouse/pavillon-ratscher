# Natürlich gestalten – „Der Garten lebt über Jahre“ (`natur-jahre`)

Falko, 22.12.2026, wählte es als das, was den Gartenplaner auf die nächste Stufe hebt: „Pflanzen wachsen, brauchen Pflege, Zeitraffer von
heute bis in zehn Jahren“. Zweig `feat/natur-jahre`, Auftrag im Prompt des Helfers `jahre`, Regeln: `docs/plans/auftraege/natur-gemeinsam.md`.

## Was neu ist

- **Knopf „Jahre“** in der Leiste neben „Jahreszeit“. Er öffnet eine schmale Leiste: Abspielen, Regler von heute bis in zehn Jahre, Monat und
  Jahr, „wenig Zeit | normal | mit Liebe“ und ein Satz („etwa eine Stunde die Woche · Ernte 33 kg“). Das ✕ bringt den Garten von heute zurück.
- **Abspielen:** zehn Jahre in 20 Sekunden, mit Sonne, Laub, Rasen und Dorf jedes Monats.
- **Es wächst:** Obstbäume und Sträucher nach den Zahlen der Pflanzendaten (Höhe, Breite, Stamm), Stauden füllen ihr Beet bis zum dritten Sommer.
  Eine Schnitthecke beginnt als Reihe einzelner Pflänzchen (70 cm), wächst 33 cm im Jahr und ist nach etwa vier Jahren zu. Einjähriges kommt
  jedes Jahr neu. Dinge mit späterem Jahr erscheinen in ihrem Jahr, Holz wird grau.
- **Die Wiese wechselt:** im ersten Sommer Mohn, Kornblume, Kamille; ab dem zweiten Margerite, später Flockenblume, Glockenblume, Storchschnabel.
  Gemäht wird Ende Juni und im September.
- **Zu wenig Pflege sieht man:** Gräser schließen das Beet, am Rand stehen Brennnesseln, später Brombeeren, Disteln; die Hecke wird höher und
  breiter. Mit Liebe blüht und trägt es mehr. Nichts stirbt, nichts schimpft.
- **Seite „Pflege, Ernte und Blüte“** (über „Mehr“ oder „Plan & Listen“): Stunden im Jahr und je Woche, nach Arbeiten; was geerntet wird; ein
  Blühband mit den Lücken für Bienen und einem Vorschlag dagegen; ab wann die Hecke vor Blicken schützt, wie viel Schatten die Bäume geben; welche
  Pflanzen sich ab wann bedrängen (ein Klick zeigt sie).
- **Der Garten von heute altert mit** (zweite Runde, 23.12.): die Bäume von heute und die Sträucher am Rand werden höher und breiter – junge deutlich, alte
  kaum, Obstbäume bleiben mit Schnitt in Form. Mit „wenig Zeit“ wird der Rasen nach einem Jahr zur Blumenwiese, nach vier Jahren stehen Brennnesseln, und
  die Sträucher am Rand wachsen ungeschnitten. Die Seite nennt „Dazu der Garten von heute“: Rasen mähen (etwa 24 Stunden im Jahr) oder zweimal als Wiese
  (etwa 10), Sträucher, alte Obstbäume, Laub.
- **Jahreszeit-Menü:** Solange „Jahre“ offen ist, springt „Herbst“ zum nächsten Herbst der gezeigten Zeit.

## Entscheidungen

- **„Jahre“ ersetzt das Werkzeug „Jahr“** (V20, Regler 2026–2040): zwei fast gleich heißende Regler wären zu viel. Der alte Regler rechnet weiter im
  Hintergrund (Dinge ihres Jahres, graues Holz) und ist über `GGPROJEKTE.jahr(…)` da.
- **Das Spieldatum bleibt im selben Kalenderjahr.** Der Mai 2031 ist im Spiel der Mai dieses Jahres – sonst würden Pflanzen und Projektliste doppelt
  altern. Nur die Anzeige und das Alter zählen weiter. Beim Schließen, Beenden und Verlassen der Seite steht das Datum wieder auf heute.
- **Plan und Garten von heute stehen getrennt:** Stunden und Ernte oben gelten für das Geplante, der Garten von heute hat seinen eigenen Absatz. Wie alt die
  Bäume wirklich sind, weiß niemand – gerechnet wird mit ihrer Höhe und der üblichen Endhöhe der Art (eigene Schätzung).
- **Große Rasenflächen** kosten je m² weniger Zeit als kleine: bis 30 m² voll, darüber 0,8 Minuten je m² und Jahr (zehn Schnitte, doppelt so lange wie ein
  Schiebemäher auf freier Fläche nach anker.com braucht: rund 37 Minuten für 1000 m²).
- Öffnet man „Jahre“ am Abend, wird es für die Dauer Tag (10 bis 15 Uhr).

## Woher die Zahlen kommen (`gplan/gp_jahre_daten.js`)

| Was | Wert | Quelle |
|---|---|---|
| Staudenbeet 8–12, Rasen 5–15, Wiese 1–2, Schnitthecke 15–25, freie Hecke 5–8, Gemüse 15–30 Minuten je m² und Jahr | normal: Mitte, mit Liebe: oberes Ende, wenig: 45 % des unteren Endes | LWG Bayern, Merkblatt „Zeit für Grün“ (2021) |
| Obstbaum schneiden | 0,4–1 Stunde im Jahr | LWG Bayern, „Streuobstbau“ (etwa 35 Stunden in 50 Jahren) |
| Gemüse | 2,6 kg je m² Beet, Hochbeet 4 | sanier.de, Anbauflächen und Erträge (Mischung der Arten) |
| Hainbuche | 33 cm im Jahr | gartenjournal.net |
| Wiese: Mohn und Kornblume nur anfangs, die meisten ab dem zweiten Jahr, zwei Schnitte | Anteile geschätzt | NABU, „Wildblumenwiese“ |
| Obst je Baum | die Zahlen des Gartenspiels (`GPMODEL.harvestKg`: Busch ab 3, Halbstamm ab 4, Hochstamm ab 5 Jahren) | hohe Bäume auf Sämling brauchen eher 5–8 Jahre (LfL Bayern, Kalkulation Streuobst) |
| Gießen, Mulchen, Teilen, Laub, Pflücken, Verwildern | – | eigene Schätzung, im Datensatz so benannt |

## Technik

| Datei | Inhalt |
|---|---|
| `gplan/gp_jahre_daten.js`, `gplan/gp_jahre.js` (neu, rein) | Zahlen; Wachstum, Enge, Pflege, Ernte, Blüte, Sichtschutz, Wiese (`GPJAHRE`) |
| `gg/gg_jahre_heute.js` (neu) | Bäume, Randsträucher und Rasen von heute (`GGJAHREHEUTE`): Matrizen der vorhandenen Instanzen, Flächenart über `SITE_KLASSE` (`nur: [1, 18]`, eine Zeile in `bewuchs/bw_karte.js`) |
| `gg/gg_jahre.js`, `css/gg_jahre.css` (neu) | Leiste, Abspielen, 3D, Seite (`GGJAHRE`) |
| `gplan/gplan.js`, `gplan_3d.js` | `GPLAN.zeitreise(z)`: Alter, Monat, Kraft von außen; `GP3D.sync` mit `flott` (keine Stämme ins Gehgitter, Stauden-Bilder je Monat aufgehoben, Blütenpunkte einmal gelost), Laub zwischen zwei Monaten |
| `gbau/gb_karten.js` | `GBKARTEN.halte(tag)`: die Beete werden nicht jede Woche neu gebaut, solange die Jahre laufen |
| `gg/gg_projekte.js` | `GGPROJEKTE.still(jahr)`: Dinge eines Jahres ohne eigene Leiste; Werkzeug „Jahr“ nicht mehr in der Reihe |
| `gg/gg_sonne.js`, `gg/gg_rahmen.js` | Jahreszeit springt in den Jahren; Seite `jahre` im kleinen Fenster |

Alles mit `// natur-jahre` markiert. Je Bild werden nur Matrizen gesetzt; Beete, Wiese, Sträucher wechseln je Monat, die Hecke je 7 cm. Brennnesseln und
Gräser sind **ein** Netz, nach dem Zeitpunkt sortiert, zu dem jedes Büschel kommt – die Zeit verschiebt nur, wie viel davon gezeichnet wird.

**Mit den freien Formen der anderen Helfer geprüft** (Probe-Zusammenführung mit `natur-flaechen`, `natur-linien`, `natur-baeume`, 23.12., 00:05):
Blumenbeet und Blumenwiese in freier Form (`gruen`) werden aus derselben Pflanzenliste in der Größe des Jahres gebaut, die Wiese bekommt die Blumen des
Jahres; Hecken entlang einer Kurve (`linie:laub`, `linie:kern`) wachsen in die Höhe; Brennnesseln stehen am gezeichneten Umriss. Fehlt ein Modul,
passiert nichts (`window.GBGRUEN3D`, Materialnamen).

## Kosten (gemessen im Chat-Rechner ohne Grafikkarte, Stufe „mittel“, 1280 × 760)

- Rechenzeit je Schritt des ganzen Spiels beim Abspielen: Mittel 11 ms, 95 % unter 22 ms (sieben Dinge, sechs Pflanzen); mit freiem Beet und freier
  Wiese 10 ms, 95 % unter 30 ms, höchstens 59 ms. Der erste Klick auf „Jahre“ kostet einmalig 40 ms, mit freien Formen etwa 350 ms.
- Ideengarten „Erntegarten“ (74 Dinge, 12 Pflanzen): Mittel 9 ms, meist unter 30 ms, einmal 100 ms.
- Zeichenaufrufe im selben Blick (mit Schatten): vorher 560, fünftes Jahr 384, zehntes mit wenig Pflege 525. Die Zahl schwankt mit dem, was gerade
  geladen ist; dazu kommen höchstens zwei neue Netze (Wiese, Wildwuchs) und die Beete und Hecken einzeln statt gebündelt.
- Kein neues Shader-Programm. Ein neues Bild (640 × 512, im Browser aus der Vegetationsvorlage zusammengesetzt, Brombeere selbst gezeichnet).
- Auf dem Laptop selbst nicht gemessen.

## Geänderte Tests

- `garten_listen_jahr.py`: ruft den alten Regler mit Namen auf statt über den Knopf „Jahr“ – den gibt es nicht mehr. Alle Prüfungen sonst gleich.
- `garten_klar.py`: in der Liste der sichtbaren Knöpfe steht „Jahre“ in der Leiste statt „Jahr“ in der Werkzeugreihe.

## Noch offen

- Die gewachsenen Bäume von heute werfen im Bild mehr Schatten, die Sonnenkarte rechnet weiter mit ihrer Größe von heute.
- Ein neuer Berater-Hinweis „wird eng“ steht auf der Seite und im Plan, nicht in der Liste „Hinweise“ – dort warnt der Planer schon heute nach Endgröße.
- Wildwuchs erscheint büschelweise in voller Größe; er wächst nicht einzeln hoch.
- Neue Pflanzstile (`schatten`, `kraeuter`, `steingarten`) blühen auf der Seite schon mit, sobald es die Beete gibt.

## Tests

`viz3/test/unit/natur_jahre.test.mjs` (14), `viz3/test/natur_jahre.py` (14), Themenliste `viz3/extra/natur-jahre/tests.txt`.

Auf GitHub Actions ist `gartenplaner` rot (49/50: „keine neuen Programme in der Planansicht“, `Tractor_02`/`Tractor_04`) – der Traktor auf der Wiese
übersetzt dort sein Material erst beim ersten Anblick. Das ist auch auf `feat/ruckler` so (Lauf 51193327203), im Chat-Rechner sind es 50/50. Nicht von hier.

## Für den Lead

**Zweite Runde (23.12., ab 02:00), aufgesetzt auf luft `b1345be`:** nur neue Datei `gg/gg_jahre_heute.js`, eine Zeile in `bw_karte.js`, kleine Stellen in `gg_jahre.js`
und `gp_jahre*.js`. `natur-ernte` und `natur-stauden` haben eigene markierte Stellen in `gg_jahre.js` (Blühkalender, Stauden-Modelle) – die bleiben, Probe-Zusammenführung mit beiden um 02:30:
`natur_jahre` 14/14, Konflikt nur in `modules.txt` (`gp_ernte_arten` neben den `gb_linie_*`: beide Seiten behalten). Behoben: Öffnete man „Jahre“ gleich nach einer
anderen Jahreszeit, wuchsen die Beete nicht mit (`gb_3d.js` baut sie nach dem Tageswechsel neu, `gg_jahre.js` nimmt sie jetzt wieder auf). Die Sonnenkarte
kennt die gewachsenen Bäume noch nicht.

**Stand 03:00:** `feat/v23b` (29a9e83) ist hier eingemischt, ohne Konflikt; `natur_jahre` darauf 14/14. GitHub-Lauf 51218870437 (vor dem Einmischen): alles grün
außer einer Prüfung in `garten_klar` (Hilfefenster „?“, gehört nicht hierher, auf V23b behoben). Auf V23b sind in `garten_klar` zwei andere rot, beide nicht von hier:
der Budget-Block (303 px) lässt die Eigenschaften eines Hauses rollen (`budget`), und das Menü „Jahreszeit“ hat mit „Nacht“ vier statt drei Tageszeiten (`aussen` –
die Erwartung im Test ist veraltet).

- Reihenfolge egal; `git merge` läuft gegen `natur-flaechen`, `natur-linien`, `natur-baeume` ohne Konflikt in meinen Dateien, nur `modules.txt` braucht beide
  Seiten (`gplan/gp_jahre.js` muss **nach** `gbau/gb_form.js` stehen, `gg/gg_jahre.js` **vor** `gg/gg_projekte.js` – sonst käme der Knopf „Jahr“ wieder).
- `natur-flaechen` und `natur-linien` stoßen untereinander in `gb_mehr_formen.js` zusammen: `TEILE = [WEGE, FLAECHEN, LINIEN]`, ein `LINIEN`.
- Wer einen Typ dazubringt, der gepflegt werden will: eine Zeile in `GPJAHRE` `ART` (und wenn nötig `GPJDAT.FLAECHEN`). Ohne sie zählt er nicht mit.
- Die Blumenwiese aus `natur-flaechen` hat im November und Mai einen fast schwarzgrünen Boden (`w_boden`) – fällt im Zeitraffer auf, gehört dorthin.
