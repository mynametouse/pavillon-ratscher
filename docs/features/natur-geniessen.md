# Garten genießen: den geplanten Garten ausprobieren

Falko, 24.12.2026: „ich möchte auch eine version haben in der ich durch den garten gehen kann und alle dinge benutzen kann ohne dass ständig dies oder das
‚anfassen‘ stünde, sondern in dem ich einfach den garten und alles was darin ist nutzen und genießen kann ohne planung, quasi zur erprobung des geplanten
gartens“.

## So kommst du hinein und wieder heraus

- **Hinein:** der grüne Knopf **„Garten genießen“** unten in der Leiste, neben „Plan, Vogelblick, Zu Fuß“, oder die Taste **L**. Aus Plan und Vogelblick
  schwebst du hinunter und stehst hinter dem Gartentor, mit Blick dorthin, wo am meisten steht. Bist du schon zu Fuß im Garten, bleibst du, wo du bist.
  Auf der Startseite steht er unter der Kachel „Garten planen“. Auch über die Suche („genießen“), im Menü unter „Szenen“ und mit dem Link
  `?szenario=geniessen`.
- **Zurück:** **Esc** oder noch einmal **L**, oder der kleine blasse Knopf „Zurück zum Planen“ unten rechts. Er verschwindet nach ein paar Sekunden und
  kommt wieder, wenn du die freie Maus bewegst. Du bist genau da, wo du vorher warst: gleiche Ansicht, gleiche Stelle, gleiche Uhrzeit, dasselbe Ding ausgewählt.
- **Am Entwurf ändert sich nichts.** Tee auf dem Tisch oder Glut im Grill sind nur für diesen Spaziergang da.

## So geht es

| Taste                         | Was sie macht                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| W A S D, Maus                 | gehen, schauen                                                                               |
| **E** oder **linker Klick**   | benutzen, wovor du stehst und wohin du schaust                                               |
| **T**                         | Morgen, Mittag, Abend, Nacht. T halten und am Mausrad drehen: eine Viertelstunde je Raste    |
| **Esc**                       | aufstehen; wenn du schon stehst: zurück zum Planen                                           |
| V oder Mausrad                | sich selbst von hinten sehen; sonst schaust du durch die eigenen Augen                       |
| M                             | Menü des Spiels                                                                              |

Alles vom Planen ist weg: Leisten, Karten, Maße, Umrisse, Griffe, „anfassen“. Ein Hinweis erscheint nur, wenn du nah vor etwas stehst und es anschaust: zwei,
drei Wörter direkt am Ding, immer nur einer. Hast du so etwas schon einmal benutzt, ist es nur noch ein kleiner heller Punkt. Auch die Kurzmeldungen des
Spiels schweigen; ein Satz kommt nur, wenn du selbst etwas tust.

## Was du tun kannst

- **Ausruhen:** Bank, Stuhl, Sessel, Sofa, Bett, Liege, Hängematte, Schaukel, Wanne. Neu dazu: Bänke und Hocker aus Stammholz, die Bank am Wasser, die
  Schwebebank (sie schwingt ein paar Mal nach), Rand von Holzdeck, Steg, Terrasse und Trockenmauer, an einen Baum lehnen, ins Gras legen (nach unten schauen).
- **Feuer und Küche:** Feuerstelle, Feuerschale und Ofen brennen mit einem Tastendruck. Neu: Grill, Gas- und Holzherd der Außenküche, Hände waschen, Kräuter
  hacken.
- **Licht:** Laternen und Lampen einzeln; an Gartenleuchten alle zusammen.
- **Wasser:** Dusche, Brunnen, Zuber. Neu: Füße in den Teich, Hand in den Bachlauf, Gießkanne, Vogeltränke.
- **Tisch:** Tee hinstellen, dann einen Schluck trinken.
- **Pflanzen:** ernten wie bisher; an Rosen, Beeten und Sträußen riechen, ein Blatt vom Thymian oder der Tomate reiben.
- **Korb und Kochen:** Korb hinstellen und wieder mitnehmen geht hier auch mit **E** oder Klick: auf einen freien Platz schauen. In der Küche zeigen kleine
  Bilder, was der Korb hergibt; **E** kocht das erste, **2** und **3** die anderen ([natur-ernte.md](natur-ernte.md)).
- **Alles andere wie gehabt:** Türen, Fenster, Tore, Musik, Tiere, Gäste, Werkstatt.

## Technik

- `gg/gg_geniessen_rein.js` (GGGENREIN): Regeln ohne Bild. `erlaubt` lässt die Werkzeuge des Planers weg, `kurz` macht zwei, drei Wörter daraus, `waehle` sucht
  aus, was gemeint ist: nah vor den Füßen und in der Mitte des Blicks. `stunden` rechnet die vier Tageszeiten aus Auf- und Untergang der Sonne.
- `gg/gg_geniessen.js` (GGGENUSS): hinein, zurück, Hinweis, Tasten, Uhrzeit. `game/play.js` fragt `GGGENUSS.waehle` statt der eigenen Auswahl, ein Klick geht an
  `GGGENUSS.klick`. Solange der Modus aus ist, läuft nichts; solange er an ist, ruhen Rahmen, Fenster und kleiner Plan.
- `gg/gg_geniessen_tun.js` (GGGENTUN): was Dinge neu können. Ein neues Ding ist eine Zeile in `DING` (Kennung aus `gg_dinge_daten.js`) oder `BAU` (Typ des Katalogs).
- Alles vom Planen blendet eine einzige Regel aus: `body[data-gggenuss]` in `shell/css/gg_geniessen.css`. Was dort bleiben soll, bekommt die Klasse `ggg-bleibt`.
- Tasten: Schlitz `nach` in `gg/gg_verweilen_tasten.js`, vor den Tasten des Arbeitsplatzes.
- Gemerkt wird nur, wie oft etwas benutzt wurde (`pav-gg-genuss-v1`), damit aus dem Wort ein Punkt wird.
- Haken in fremden Dateien sind mit `natur-geniessen` markiert: `game/play.js`, `gg_rahmen.js`, `gg_fenster.js`, `gg_ansicht.js`, `gg_griff.js`, `gg_nur.js`,
  `gg_feuer.js` (kleine Flammen, Löschen), `gb_mehr_hirnholz.js` (Plätze der Küchenteile).
- Was sonst von selbst spräche, wartet: `PLAY.think` fragt `GGGENUSS.still()`, Kurzmeldungen zeigt das CSS nur mit `body[data-gggtat]` (kurz nach einer Tat).
- Tests: `viz3/test/unit/natur_geniessen.test.mjs`, im Browser `viz3/test/natur_geniessen.py` (`:leicht` für wenig Speicher, `:bilder` nur Bilder, ein Gang
  durch den Abendgarten).
