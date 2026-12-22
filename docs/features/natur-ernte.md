# Vom Beet auf den Teller, dazu der Blühkalender (Zweig `feat/natur-ernte`, 23.12.2026)

Falko, 23.12.2026, 0:06, angekreuzt: „Vom Beet auf den Teller – Kräuter und Gemüse ernten, trocknen, einkochen, am Feuer kochen“ und „Blühkalender – was wann
blüht, wo Lücken sind, welche Pflanze sie füllt“.

## Was neu ist

### Blühkalender
- Über dem Hebel der Ansichten steht neben „Sonnenkarte“ der Knopf **Blühkalender**. Er legt ein breites Blatt unter das Bild, der Garten bleibt darüber
  zu sehen. Zwölf Monate, je Pflanze ein Streifen in ihrer Blütenfarbe mit gezeichneten Blüten darauf – Apfelblüte, Lavendelähre, Dolde, Glocke, Kätzchen
  (24 Formen). Zeichen für Bienen und Duft, darunter ein Strich in der Farbe der Frucht: die Ernte.
- Gezählt wird, was wirklich da ist: die Pflanzen des Entwurfs, was in den geplanten Beeten, Hecken und Wiesen wächst, und die alten Bäume von heute (Weide,
  Kirsche, Apfel).
- **Mit der Maus über einen Monat:** der Garten im Bild blüht in diesem Monat; ein Klick hält ihn fest, Esc lässt los.
- **Lücken** (März bis Oktober, nichts blüht) sind schraffiert. Darunter stehen drei Pflanzen, die sie füllen und zu genau diesem Garten passen: Lehmboden,
  pH um 6, −20 °C, Spätfrost im Tal. „Setzen“ pflanzt sie an einen guten Platz – Sonne gerechnet, Grenzabstand nach Thüringer Recht, neben dem Weg oder den
  anderen Pflanzen, Stauden als lockere Gruppe zu fünft. Ein Schritt „Rückgängig“ nimmt die Gruppe zurück.
- Solange der Kalender offen ist, stehen die Pflanzen so groß da wie in fünf Jahren – frisch gepflanzt sieht man nur Erde.

## Technik

| Datei | |
|---|---|
| `gplan/gp_bluete_daten.js` (rein) | je Pflanze Blütenform, Farbe der Mitte, wie auffällig, Duft, Bienen; die Arten der Beete; die Bäume von heute |
| `gplan/gp_bluete.js` (rein) | Zeilen, Monate, Lücken, Vorschläge, der Platz, die gezeichneten Blüten und Streifen (SVG), Erntetage aus den Worten der Daten |
| `gg/gg_bluete.js` | das Blatt, der Monat im Garten (setzt den Tag des Spiels wie das Menü „Jahreszeit“ und stellt ihn zurück), „Setzen“ |
| `shell/css/gg_ernte.css` | Stile |

## Entscheidungen

- Ein Knopf in der Reihe der Werkzeuge, kein neuer in der oberen Leiste (die ist voll).
- Gemüse, das man vor der Blüte erntet (Möhre, Lauch, Salat …), hat keinen Blütenstreifen, nur seine Ernte.
- Blüten, die man vom Weg aus nicht sieht (Eiche, Johannisbeere), füllen keine Lücke.
- Kein Lavendel als erster Vorschlag: er mag den Lehm nicht; wo er vorgeschlagen wird, steht „etwas Kies oder Sand in den Lehm mischen“ dabei.

## Tests

- `viz3/test/unit/natur_ernte_bluete.test.mjs` (11): jede Pflanze hat ihre Blüte, Erntetage aus den Worten, Lücken des Gartens von heute, Vorschläge für jede
  Lücke, vier Pflanzen schließen alle, guter Platz (Grenze, Haus, Weg, Bach, Krone, Sonne, leeres Beet), Streifen.
- `viz3/test/natur_ernte.py:bluete` im Browser mit der Maus.
