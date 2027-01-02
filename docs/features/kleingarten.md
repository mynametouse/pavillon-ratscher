# Schrebergarten (planer-pruefer, 28.12.2026; einzelne Gärten 30.12.2026)

Aus Sicht von jemandem mit einer Parzelle im Kleingartenverein geprüft. Drei Dinge passten nicht:

1. Das Kataster kennt die Anlage nur als ein großes Flurstück oder einige wenige. Wer es anklickte, bekam einen „Garten“ von 33.000 m², und nichts sagte, warum.
2. Der Berater sprach von Baugenehmigung, Abstandsflächen und Nachbarrecht des Bundeslands. In einer Anlage gelten das Bundeskleingartengesetz und die Gartenordnung des Vereins.
3. Dass etwa ein Drittel Obst und Gemüse sein soll, stand nirgends.

Am 30.12.2026 fragte Falko (F9): „Und funktioniert er auch für kleinere Schrebergärten die auf der Karte irgendwo gewählt werden in de? … Die Gärten sollten dann eigene ‚grundstücke‘ oder besser gesagt Gärten sein. Vielleicht findest du auch ein besseres Wort für Pachtgärten ohne zu verkopft zu wirken.“ Seitdem:

- **Ein Klick meint einen Garten, nicht die Anlage.** Wie der einzelne Garten gefunden wird, steht in `docs/planer/schreber.md`.
- **Das Wort ist „Schrebergarten“**, die Fläche als Ganzes heißt „Anlage“. So sagt man es überall in Deutschland. „Kleingarten“ steht nur noch im Namen des Gesetzes, „Pachtgarten“ und „Parzelle“ sagt die Oberfläche nicht.
- **Die gezeichneten Gärten halten sich an das, was dort gilt** (unten: Entwürfe).

## Was jetzt geschieht

| Wo | Was man sieht |
|---|---|
| Schritt 2, über einer Anlage | „Hier liegen Schrebergärten. Such deinen auf dem Bild und klick mitten hinein.“ Ebenso, wenn jemand eine Adresse sucht und dort eine ganze Anlage liegt: Gewählt ist dann noch nichts |
| … nach dem Klick | der einzelne Garten mit seiner Fläche, dazu „In OpenStreetMap eingezeichnet.“ oder „Vom Luftbild abgelesen.“ und die Bitte, die Linie anzusehen. Daneben „Anderer Vorschlag“, „Selbst zeichnen“, „Ganze Anlage“ |
| … mehrere Flurstücke, oder „Ganze Anlage“ | „Das sind mehrere Gärten der Schrebergartenanlage „…“.“, daneben „Selbst zeichnen“ |
| … nichts erkannt, oder kein Luftbild | Es steht dort, und „Selbst zeichnen“ geht so nah heran, dass man Lauben und Hecken sieht |
| Schritt 3 | eine Zeile „Schrebergarten in der Anlage „…““ mit den Regeln, dem Gesetz und der Quelle, dazu „Meine Laube einzeichnen“ (das Werkzeug „Schuppen“): Lauben stehen in keiner amtlichen Karte, der Berater zählt sie aber mit |
| Berater im 3D-Garten | Laube: bis 24 m² mit überdachtem Sitzplatz, nur eine, das Vorhandene und ein Anbau daran zählen mit. Obst und Gemüse: wie viel m² im Plan sind und wie viel ein Drittel wäre. Nah am Rand: „steht in der Gartenordnung“ statt der Abstände des Landes |

Kleines eigenes Flurstück in einer Anlage (höchstens 1.000 m², amtliche Grenze, nicht geändert): Das ist kaum ein Pachtgarten, für Eigentümergärten gilt das Gesetz nicht (§ 1 Abs. 2 Nr. 1). Dort bleibt der Berater beim üblichen Recht, Schritt 3 sagt beides.

## Entwürfe

Gilt das Gesetz (`KLEINGARTEN.gilt(site.kleingarten)`), zeichnet der Motor anders (`W.schreber`, `entwurf_fragen.js`):

- **Jede der siebzehn Vorlagen hat dort ihren eigenen Grundriss**, im Planer und im Skill (seit 1.1.2027, `entwurf_schreber.js` und die Dateien daneben, beschrieben in `docs/features/entwurf.md`). Für Gärten von 70 bis 620 m². Was sie nicht fassen, etwa eine Parzelle, die ein alter Weg zerschneidet, geht den allgemeinen Weg, für den die nächsten vier Punkte gelten:
- Der Gemüsegarten wählt seinen Platz zuerst und bekommt rund ein Fünftel des Gartens, die offene Mitte höchstens 15 % (`entwurf_plan.js`).
- Beeren stehen am Rand statt einer Hecke, drei von fünf Beeten in der Sonne tragen Essbares oder Kräuter, und die Bäume sind Obstbäume, die klein bleiben (`ENTPFLANZ.fuerSchreber`).
- Steht eine Laube, kommt kein Schuppen, keine Sauna und keine zweite Laube dazu. Ohne Laube ist es eine, unter 24 m².
- Von mehreren Zeichnungen gewinnt die, die näher an ein Drittel kommt (`ENTPFLANZ.ertrag`).
- **Ein Zaun geht ringsum, 1 m hoch, mit Gartentor am Weg der Anlage** (seit 1.1.2027, nur im Planer: `einfriedung` in `entwurf_pflanzung.js`), dahinter wachsen die Beeren. Hohe Hecken und Sichtschutzwände stellt der Motor dort nicht. Wo schon eine Hecke oder ein Zaun steht, eingezeichnet oder vom Luftbild, kommt keiner dazu.

**Die Höhe ist „üblich“, keine Zusage.** Jede Anlage hat ihre Gartenordnung, und so steht es auch im Text des Entwurfs. Drei Beispiele, gelesen am 1.1.2027:

| Wo | Was gilt | Quelle |
|---|---|---|
| Berlin, landeseigene Dauerkleingärten | Zäune in einfacher Ausführung bis 1,25 m | [Verwaltungsvorschrift, § 11 Abs. 7](https://www.berlin.de/sen/uvk/_assets/natur-gruen/service/rechtsvorschriften/stadtgruen/vwv_dauerkleingaerten_landeseigene.pdf) |
| Hannover | Zäune innen und Hecken an den Wegen bis 1,20 m; Trennwände bis 2 m auf einem Drittel der Länge | [Gartenordnung vom 15.8.2024, Ziffer 3.2 und 3.3](https://hannover.de/content/download/230159/file/Gartenordnung%20vom%2015.08.2024.pdf) |
| Frankfurt am Main | an den Wegen höchstens 80 cm | [Kleingartenordnung, Abschnitt 8](https://frankfurt.de/-/media/frankfurtde/service-und-rathaus/verwaltung/aemter-und-institutionen/gruenflaechenamt/pdf/kleingartenordnung.pdf) |

**Was außerdem in die Pläne eingeht**, auch das „üblich“ und im Text so gesagt (dieselben drei Ordnungen): Teich höchstens 8 m² mit flachem Ufer, Gewächshaus höchstens 6 m², befestigte Fläche klein (die Terrasse an der Laube höchstens 15 m²), keine Schottergärten, Spielgeräte niedrig und wieder abzubauen. Zum Feuer heißt es: Ob es erlaubt ist, steht in der Gartenordnung, manche Anlagen lassen nur den Grill zu. Wer sich eine Sauna oder Werkstatt wünscht, liest, warum es keine gibt (§ 3 Abs. 2).

Gemessen an fünf erfundenen Gärten in allen Stilen, vor den eigenen Grundrissen: im Mittel 29 bis 37 % Obst und Gemüse, vorher 1 bis 9 % (nur der Selbstversorger hatte 23 %). Gezählt sind Beete nach ihrer Fläche, Bäume und Beeren nach der Krone, wie es der Berater tut. Geprüft in `viz3/test/unit/entwurf_schreber.test.mjs`; Zaun, Tor und freie Wege im Planer in `viz3/test/unit/planer_schrebergaerten.test.mjs`.

Zum Ausprobieren ohne eigenen Garten: das Beispiel „Schrebergarten mit Laube“ auf der Startseite (`tools/planer/beispiele.mjs`).

## Aufbau

- `viz3/src/grund/karte/kleingartenkarte.js` (`KLEINKARTE`): fragt basemap.de (Ebene `Siedlungsflaeche`, `klasse: 'Kleingarten'`), eine Kachel, 49 Stellen im Grundstück, die Hälfte muss in einer Anlage liegen. Namen gibt es bisher nur in Berlin. Die Antwort steht im Paket (`kleingarten: { name, stand, eigen }`), reist also in Dateien und Links mit; der 3D-Garten fragt nichts nach.
- `viz3/src/gbau/gb_kleingarten.js` (`KLEINGARTEN`): die Regeln, rein. Ob sie gelten, bekommt das Modul als Wert (`site.kleingarten`, `docs/BASIS.md` Regel 2): Der allgemeine Planer legt das Feld aus dem Paket in `SITE` (`grund_ort.js`) und in den Ort für die Entwürfe (`grund_ideen.js`). Falkos Garten hat es nicht, dort sagt das Modul nichts.
- `viz3/src/grund/klima/ortsrecht.js`: in einer Anlage kennt es kein Bundesland; Genehmigung, Abstände und Hecken des Landes schweigen damit überall.
- Prüfung: `viz3/test/unit/kleingarten.test.mjs` und in `planer_karte` (erfundene Kacheln, kein Netz).

## Quellen

- Bundeskleingartengesetz [§ 1](https://www.gesetze-im-internet.de/bkleingg/__1.html), [§ 3](https://www.gesetze-im-internet.de/bkleingg/__3.html) (Garten bis 400 m², Laube bis 24 m² einschließlich überdachtem Freisitz, nicht zum dauernden Wohnen), [§ 18](https://www.gesetze-im-internet.de/bkleingg/__18.html), [§ 20a](https://www.gesetze-im-internet.de/bkleingg/__20a.html) (größere Lauben von früher).
- Ein Drittel: Bundesgerichtshof, Urteil vom 17.6.2004, [III ZR 281/03](https://lexetius.com/2004,1250), für die Anlage im Ganzen.
- basemap.de Web Vektor, © GeoBasis-DE / BKG, CC BY 4.0.

## Offen

- Die Gartenordnungen selbst (Heckenhöhe, Baumarten, Pool, Abstände) sind je Verein und Land verschieden und nicht hinterlegt.
- Steht noch keine Laube, liegt der Hauptplatz mitten im Garten, und gezeichnet wird keine. Ein Platz für eine Laube mit überdachtem Sitzplatz (zusammen höchstens 24 m²) wäre schöner.
