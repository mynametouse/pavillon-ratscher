# Kleingarten (planer-pruefer, 28.12.2026)

Aus Sicht von jemandem mit einer Parzelle im Kleingartenverein geprüft. Drei Dinge passten nicht:

1. Das Kataster kennt die Anlage nur als ein großes Flurstück oder einige wenige. Wer es anklickte, bekam einen „Garten“ von 33.000 m², und nichts sagte, warum.
2. Der Berater sprach von Baugenehmigung, Abstandsflächen und Nachbarrecht des Bundeslands. In einer Anlage gelten das Bundeskleingartengesetz und die Gartenordnung des Vereins.
3. Dass etwa ein Drittel Obst und Gemüse sein soll, stand nirgends.

## Was jetzt geschieht

| Wo | Was man sieht |
|---|---|
| Schritt 2, ein Flurstück über 1.000 m² in einer Anlage angeklickt | „Dieses Flurstück umfasst mehrere Gärten der Kleingartenanlage „…“. Welcher davon deiner ist, weiß das Amt nicht. Zeichne ihn selbst ein.“, daneben „Meinen Garten zeichnen“: Die Karte geht so nah heran, dass man Lauben und Hecken sieht, dorthin, wo geklickt wurde |
| Schritt 3 | eine Zeile „Liegt in der Kleingartenanlage „…““ mit den Regeln, dem Gesetz und der Quelle, dazu „Meine Laube einzeichnen“ (das Werkzeug „Schuppen“): Lauben stehen in keiner amtlichen Karte, der Berater zählt sie aber mit |
| Berater im 3D-Garten | Laube: bis 24 m² mit überdachtem Sitzplatz, nur eine, das Vorhandene und ein Anbau daran zählen mit. Obst und Gemüse: wie viel m² im Plan sind und wie viel ein Drittel wäre. Nah am Rand: „steht in der Gartenordnung“ statt der Abstände des Landes |

Kleines eigenes Flurstück in einer Anlage (höchstens 1.000 m², amtliche Grenze, nicht geändert): Das ist kaum ein Pachtgarten, für Eigentümergärten gilt das Gesetz nicht (§ 1 Abs. 2 Nr. 1). Dort bleibt der Berater beim üblichen Recht, Schritt 3 sagt beides.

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
- Der Entwurfs-Motor nutzt es noch nicht: `site.kleingarten` liegt schon in dem, was er bekommt, und könnte ihm sagen, dass ein Drittel Beet sein soll und nur eine Laube bis 24 m² geht. Den Rat des Beraters kennt er als erlaubt (`GBIDEEN.ERLAUBT`), eine zu große Laube nimmt er heraus.
