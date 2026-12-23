# Geräte, die im Garten helfen (`feat/natur-roboter`, V25)

Falko, 23.12.2026: „… dass er sich selbst pflegt. Gegebenenfalls ist auch Technologie nötig dafür … mit wenig menschlichem Aufwand … Rasenmähen, aber auch bewässern, vielleicht sogar ernten … kreativ …
was überhaupt möglich ist.“ Auftrag: `docs/plans/auftraege/v25-gemeinsam.md`, Abschnitt `roboter`.

Eingang: Regal **„Technik“ → Gruppe „Pflege“**. Jedes Ding hat Karte, Preisliste, Bauheft und „Zuschauen“ wie die Versorgung; zu Fuß sieht man es arbeiten, zu der Zeit, die der Wochenplan von `pflege` sagt.

| Ding | Kennung | Was man sieht |
|---|---|---|
| Mähroboter mit Station | `vs-maeher` | fährt seine Bahnen auf dem Rasen, den er wirklich erreicht; die Streifen bleiben, die Halme liegen, wie er fuhr; Grasspitzen am Gehäuse, Ladelicht; hält vor Füßen und Tieren, bei Regen und in der Dämmerung heim unter das kleine Gründach |
| Beetroboter | `pf-beetroboter` | Portal auf Schienen über einem bepflanzten Beet, holt sich Werkzeug aus dem Regal: misst, gießt jede Pflanze einzeln (die Erde wird dunkel und trocknet), hackt Unkraut (es ist danach weg), sät. Ernten kann er nicht, das steht dabei |
| Ventilkasten mit Gießuhr | `pf-ventile` | Deckel mit E, vier oder sechs Ventile mit Schild, das grüne Licht wandert; E noch einmal: alle Kreise laufen kurz |
| Fühlermast | `pf-fuehler` | Schalen und Fahne im Wind, der gerade weht; Regenmesser, Bodenfühler, Anzeige |
| Mikrosprüher | `pf-mikro` | feiner Regen über dem Beet, die Erde wird dunkel; auch unter dem Tropfrohr (`vs-tropf`) |
| Gewächshaus, Wahl „Lüftung: von selbst“ | `gewaechshaus`, `klima: 'wachs'` | Dachfenster gehen mit der Wärme auf und zu (Wachszylinder, ohne Strom), Schattentuch, Umluft |
| Erntenetz | `pf-netz` | ein Apfel fällt, rollt um den Stamm, durch die Rinne in die Kiste; „Am Ast rütteln“, „Volle Kiste wegtragen“; dazu Rollsammler und Beerenkamm |
| Hühnerstall | `pf-huehner` | die Klappe geht mit der Sonne; vier Hühner scharren, trinken, baden im Sand, kommen an den Zaun, rennen zu gestreuten Körnern, gehen abends die Rampe hinauf; Eier nach Jahreszeit |

## Wo was steht

- `viz3/src/pflege/rob_form.js` (`ROBFORM`): die Formen (Hauben, gezogene Profile, Reifenstollen, Grasspitzen, Fetthenne, Erdbett, Ketten, Netz, Tuch …). `ROBFORM.kit(K, name)` baut in den Bausatz `K`; mit `name` entsteht ein eigenes Mesh
  (`userData.vsb`), das die Laufzeit bewegt. `huelle(v)` gibt die Maße einer Form ohne ihre Dreiecke, sonst dauert das Bauen zehnmal so lang.
- `rob_bild_rein.js`, `rob_bild.js`, `lazy/roboter.js` (`ROBBILD`): **ein** Stoff `rob` für alle Geräte, ein gerechnetes Bild von 1024² Punkten, gemalt in einem Arbeiter neben der Seite (im Browser 1,3 s); `ROBBILD.bereit` wartet darauf.
- Körper: `rob_maeher.js`, `rob_beet.js`, `rob_wasser.js`, `rob_glas.js`, `rob_ernte.js`, `rob_huehner.js` – rein, ohne Browser prüfbar. Laufzeit: `rob_leben*.js`, je Gerät ein Modul; `rob_plan.js` rechnet Rasen, Bahnen und Tagwerk des Mähers.
- `gbau/gb_mehr_pflege.js` (`PFLEGEDING`): Katalog und Listen. `rob_werk.js`: Worte für Bauheft und Aufbau. `rob_produkte.js`: Preise. Zeilen im Vertrag mit `pflege`: `pf_geraete.js` (mit `// v25-roboter`).
- `GRASS.robot([{ z, von, bis, t, w }], t)`: gemähte Zellen mit Zeit und Fahrtrichtung; Halme und Blumen lesen denselben Kanal wie der Rasenmäher von Hand.

## Kosten

- Ein Stoff, ein Bild, **kein neues Zeichenprogramm** (das Netz benutzt den Maschendraht, der Regen den Wasserstoff der Versorgung), kein neues Licht.
- Gemessen auf Actions (im Bild mit dem Ding weniger ohne): Mäher in Fahrt 4 Aufrufe, Station 7, Beetroboter 13, Ventilkasten 2, Erntenetz 4. Bauen eines Geräts etwa 10 ms.
- Es bewegt sich nur, wo man zu Fuß in der Nähe ist (18 bis 30 m); sonst steht alles dort, wo die Uhr es haben will.

## Tests

- `node --test viz3/test/unit/natur_roboter.test.mjs`: Rasen und Bahnen, ganzer Tag ohne Sprung, Formen (Dreiecke, Normalen, Maße), Preis und Bauschritt zu jedem Teil, Runden des Beetroboters, Weg der Äpfel, Dachfenster in jeder Größe, Wege der Hühner.
- `natur_roboter:maeher|beet|wasser|ernte|glas|huehner` im Browser (Garten von heute, Bauphase 0), Bilder in `out/natur_roboter/`. `natur_roboter_bilder` rechnet die Karten (`tools/garten/bilder.py`, Regeln mit `v25-roboter`).

## Angenommen

Alle Preise, Leistungen, Futter- und Wassermengen sind Fachwissen ohne Quelle und stehen im Programm als „angenommen“ (Stand 12/2026). Der Mäher schafft 250 m² (mit Begrenzungskabel) oder 500 m² (ohne), Daten aus `vs_produkte_strom.js`.
Eier: im Mai fast eins je Huhn und Tag, im Dezember selten eins.

## Offen

- Elektrische Schubkarre und Trommelkompost sind nicht gebaut; Laufenten auch nicht (es gibt keinen Entenkörper in `tiere_koerper.js`).
