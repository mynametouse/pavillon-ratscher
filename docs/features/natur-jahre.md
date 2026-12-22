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
- **Jahreszeit-Menü:** Solange „Jahre“ offen ist, springt „Herbst“ zum nächsten Herbst der gezeigten Zeit.

## Entscheidungen

- **„Jahre“ ersetzt das Werkzeug „Jahr“** (V20, Regler 2026–2040): zwei fast gleich heißende Regler wären zu viel. Der alte Regler rechnet weiter im
  Hintergrund (Dinge ihres Jahres, graues Holz) und ist über `GGPROJEKTE.jahr(…)` da.
- **Das Spieldatum bleibt im selben Kalenderjahr.** Der Mai 2031 ist im Spiel der Mai dieses Jahres – sonst würden Pflanzen und Projektliste doppelt
  altern. Nur die Anzeige und das Alter zählen weiter. Beim Schließen, Beenden und Verlassen der Seite steht das Datum wieder auf heute.
- **Gerechnet wird nur, was geplant ist** – nicht der Garten von heute (Bäume und Rasen von heute altern nicht mit). Das steht auf der Seite.
- **Sehr große Rasenflächen** kosten je m² weniger Zeit als kleine (ab 60 m², eigene Annahme).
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
| `gg/gg_jahre.js`, `css/gg_jahre.css` (neu) | Leiste, Abspielen, 3D, Seite (`GGJAHRE`) |
| `gplan/gplan.js`, `gplan_3d.js` | `GPLAN.zeitreise(z)`: Alter, Monat, Kraft von außen; `GP3D.sync` mit `flott` (keine Stämme ins Gehgitter, Stauden-Bilder je Monat aufgehoben, Blütenpunkte einmal gelost), Laub zwischen zwei Monaten |
| `gbau/gb_karten.js` | `GBKARTEN.halte(tag)`: die Beete werden nicht jede Woche neu gebaut, solange die Jahre laufen |
| `gg/gg_projekte.js` | `GGPROJEKTE.still(jahr)`: Dinge eines Jahres ohne eigene Leiste; Werkzeug „Jahr“ nicht mehr in der Reihe |
| `gg/gg_sonne.js`, `gg/gg_rahmen.js` | Jahreszeit springt in den Jahren; Seite `jahre` im kleinen Fenster |

Alles mit `// natur-jahre` markiert. Je Bild werden nur Matrizen gesetzt; Beete, Wiese, Sträucher wechseln je Monat, die Hecke je 7 cm. Brennnesseln und
Gräser sind **ein** Netz, nach dem Zeitpunkt sortiert, zu dem jedes Büschel kommt – die Zeit verschiebt nur, wie viel davon gezeichnet wird.
