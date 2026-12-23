# Natürlich gestalten: Verrücktes (`feat/natur-spass`)

Falko, 22.12.2026: „vielleicht auch noch ein paar lustige Features, verrückte Sachen, die gebaut werden können … versuche aber das Spiel nicht zu
überladen, aber wirklich auf eine hohe Realismus- und Simulationsstufe zu bringen.“ Auftrag: `docs/plans/auftraege/natur-gemeinsam.md` (Zeile `spass`).

## Was neu ist

Ein eigenes Regal **„Verrücktes“** (Reiter „Spaß“) mit acht Dingen. Jedes besteht aus echten Teilen des Baukastens (Statik und Bauplan rechnen mit),
bewegt sich nach gerechneter Physik, klingt und wird mit **E** benutzt; Esc oder Q beendet.

| Ding | Was man tut |
|---|---|
| **Murmelbahn** | Kugel loslassen: drei gespaltene Stämme mit Rinne, eine gedrechselte Schale, dann 27, 36 oder 63 gestimmte Klangstäbe – Bach, „Jesus bleibet meine Freude“. Die nächste Kugel hinterher ergibt einen Kanon. Glocke, Eimer, wieder hochtragen. |
| **Glockenrad** | Wasser aufdrehen: Steigrohr, Rinne, oberschlächtiges Wasserrad, Kammrad, Stiftwalze, sieben Hämmer an Kupferrohren – „Fuchs, du hast die Gans gestohlen“ (Ernst Anschütz, geboren in Goldlauter bei Suhl). |
| **Seilbahn** | Auf der Karte vom Start zum Ziel ziehen, Leiter hoch, aufsitzen, abstoßen; die Feder bremst, den Sitz holt man am Seil zurück. |
| **Kürbis-Katapult** | Kürbis in die Rinne, dann den Arm mit beiden Händen an der Winde herunterdrehen, Zug um Zug (das Seil läuft unter einer Rolle durch, eine Sperrklinke hält). Umsehen zum Zielen, Steine nachlegen, loslassen; der Kürbis platzt in echte Schalenstücke, ein Fähnchen steckt am weitesten Wurf. |
| **Riesenschaukel** | Schwung holen mit W und S, im Schwung abspringen – die Weite wird gemessen. |
| **Freiluftkino** | Auf Strohballen setzen, „Film ab“: ein eigener Stummfilm aus Scherenschnitten (67 Sekunden, „Der Fuchs und der Mond“) mit Spieluhr. Nach Sonnenuntergang. |
| **Boule-Bahn** | E halten und loslassen; gerollt, halb hoch oder hoch. Die Kugeln stoßen sich, der Nächste am Schweinchen wird genannt. |
| **Wackelbrücke** | Einfach hinübergehen: Der Steg gibt unter jedem Schritt nach und schwingt weiter. |

Der Berater sagt zu jedem Ding, was es braucht (freie Bahn, Bäume, Grenze, Sonne, Pumpe) – und einen trockenen Sicherheitshinweis.

**Von nah:** Balken mit gebrochenen Kanten und Maserung längs, geschälte Stämme (leicht krumm, zum Zopf dünner, Jahrringe am Schnitt), Kürbisse mit
Rippen, Stiel und Sommersprossen, Stroh, ein altes Segel mit Nähten und Ösen, gespaltene Stämme mit Rinde, Astgabeln, Seilbünde.

## Technik

- Rein (ohne Browser): `gb_spass_rein.js` (Seil, Fahrt, Blide, Flug, Schaukel, Kugeln, Hängesteg), `gb_spass_form.js` (Holz von nah, Stämme,
  Drehteile, Rohre: Dreiecke), `gb_spass_murmel.js` und `gb_spass_rad.js` (je Maße, Physik, Bau, Katalog, Berater, Preise), `gb_spass.js` (die übrigen
  Dinge, Rahmen `bau()` für alle). `gb_spass_stoff.js`: die Stoffe `fun_…`.
- Was sich bewegt, ist ein eigenes Mesh (Schlüssel `sp:<name>:<stoff>`); `gg/gg_spass.js` (`GGSPASS`) dreht, biegt und stellt es zurück, führt die
  eine laufende Benutzung und die Hände der Figur. Je Ding ein Modul `gg/gg_spass_*.js`. Klänge gerechnet in `gg_spass_klang.js`, keine Aufnahmen.
- Murmelbahn: Der Weg einer Kugel wird einmal gerechnet (480 Schritte je Sekunde) und gilt für alle. Auf den Stäben gleichen sich Gewinn (14 mm Fall je
  Stab) und Verlust beim Aufsetzen aus – deshalb läuft sie nach drei Stäben immer gleich schnell und hält den Takt (0,29 s je Ton).
- Glockenrad: 16 Schaufeln mit eigenem Wasserstand, 23 l/min aus einer Teichpumpe, Lagerreibung und Bremsklotz: rund 10 Umdrehungen je Minute, die
  Walze läuft über 32 Zapfen an 8 Stäben viermal langsamer; 46 Stifte sind das Lied.
- Film: eine Leinwand von 320 × 192 Punkten, 16 Bilder je Sekunde, nur solange er läuft; er liegt als Licht auf dem Segel, der Schein auf den
  Zuschauern ist das **geliehene** Gartenlicht (`KERN.lights.borrow`).
- Hände (`gg/gg_spass_hand.js`, `GGSPHAND`): `GGSPASS.arme(l, r, { l, r, zu, vor, ell, ball, beuge })` legt die Hände der Figur an zwei Punkte und schließt Finger und Daumen um das, was
  dort verläuft (Schaukelseile, Haltegriff, Griffe der Winde) oder um eine Kugel; `beuge` neigt den Oberkörper. Rechnet am Skelett, gilt für alle Figuren.
- Kübel des Wasserrads: Wie viel einer hält, folgt aus seiner Form (`fasst`), der Wasserspiegel liegt waagerecht darin (`pegel`).
- Rings um die Dinge bleibt die Wiese kurz (`foot.bare`), außer unter Seilbahn und Wackelbrücke.
- Haken in gemeinsamen Dateien, alle mit `// natur-spass` markiert: `gb_3d.js` (Stoffe `fun_`/`sp:`, Formen, Holz mit `fase`), `gb_modus.js` (Zeichnung
  im Plan), `gb_regeln.js`, `gb_liste.js`, `gb_masse.js`, `gb_aufbau.js`, `gb_projekte.js`, `gb_mehr_aussen.js` (Abschnitt Spaß), `modules.txt`,
  `tools/garten/bilder.py` (Blickwinkel der Karten).

## Kosten

- Nichts läuft, solange niemand etwas benutzt; ruhende Dinge liegen in den Bündeln des Gartens. In Bewegung zeichnet das benutzte Ding seine Meshes
  selbst (Murmelbahn 6 Kugeln, Glockenrad Rad, Walze, Hämmer, Rohre, Wasser). Kein neues Licht, kein eigenes Schattenprogramm.
- Zeichenaufrufe, gemessen auf Actions (Lauf 51213856320; im Bild mit dem Ding weniger im Bild ohne das Ding, stehend): Wackelbrücke 10, Riesenschaukel 11,
  Boule-Bahn 14, Seilbahn 16, Freiluftkino 17, Glockenrad 19 (laufend 31), Katapult 20, Murmelbahn 22 (rollend 25). `natur_spass.py` schreibt sie als
  Zeilen `kosten …` ins Protokoll. Kein neues Shader-Programm während der Benutzung (geprüft).
- Dreiecke je Ding höchstens 26 000 (Unit-Test).

## Tests

- `node --test viz3/test/unit/natur_spass.test.mjs`: Physik gegen Handrechnung (Energie, Schwingungsdauer, Wasserbilanz, Takt, Reihenfolge der Töne),
  der Wurfarm geht an der Winde vorbei und das Seil zieht ihn immer nach unten, jedes Ding trägt sich und seine Leute, Bauplan nach den Regeln aller
  Pläne, Preise, ganze Dreiecke, keine Form nach innen gestülpt.
- `viz3/test/natur_spass.py` in Teilen (`murmel rad seilbahn katapult schaukel kino boule bruecke`): mit echten Tasten benutzt, Bilder von nah, von
  fern und als Folge in `out/natur_spass/`.
- `viz3/test/natur_spass_bilder.py`: rechnet die Karten der Bibliothek auf Actions (danach `tools/garten/bilder.py --index`).
- Geändert: `garten_werk.test.mjs` und `gbau.test.mjs` lassen die Dinge mit eigenem Bauplan aus – ihre Regeln prüft `natur_spass.test.mjs`.

## Noch offen

- Leute beim Bauen: Die Zuschauer-Szene zeigt Rad, Walze und Klangstäbe als je ein Teil, das gesetzt wird.
- Im Winter: Wasserrad und Klangstäbe wissen nichts vom Frost, der Berater sagt es nur.
- Der „Kessel am Dreibein“ steht bei `aussen` (`gg_dinge_feuer.js`), deshalb hier kein Hexenkessel.

## Für den Lead

- `GGSPHAND.halte(F, …)` schließt die Hände jeder Figur um ein Seil, einen Griff, einen Stiel oder eine Kugel (am Skelett gerechnet, Unit-Test) – für
  Tassen, Bücher, Werkzeuge bei `verweilen` und `hand` ebenso brauchbar.
- `shell/css/gg_griff.css`: Der E-Knopf war zu Fuß im Garten hinter „Messen · Platz-Finder · Jahr“ verdeckt, jetzt steht er darüber – gilt für alles.
- `holz(p)` aus `gb_spass_form.js` macht aus jedem Balken des Baukastens einen mit gebrochenen Kanten und richtiger Maserung: Teile mit `p.fase = 1`.
  Bisher nur an den Dingen dieses Regals; für alle Bauten wäre es eine Zeile in `gb_frei.js`/`gb_bau.js` (etwa 28 statt 12 Dreiecke je Balken).
