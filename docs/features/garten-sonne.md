# Sonnenkarte – Sonnenstunden je Stelle (feat/garten-sonne, Stufe E)

> Seit V26 unter „Werkzeuge“: **Sonne und Platz: Sonne** ([v26-praxis.md](v26-praxis.md)).

Falko, 3.12.2026 (Konzept „Garten gestalten“, „alle Vorschläge“): „**Sonnenkarte:** Sonnenstunden je Stelle für Juni, März,
Dezember, mit den geplanten Bauten und den Bäumen in 10 und 20 Jahren“ und „Jahreszeit und Abendlicht mit einem Klick“. Nutzen im
echten Garten: Wo bekommt das Gemüsebeet im Juni 6 Stunden Sonne, wo ist die Terrasse abends noch sonnig, was beschattet die geplante
Sauna? Auftrag: `docs/plans/auftraege/garten-sonne.md`.

## Bedienung

- **Werkzeug „Sonnenkarte“** in der Werkzeugzeile über dem Hebel (im Plan und im Vogelblick). Aus: nichts wird gerechnet oder gezeigt.
- **An:** Der Plan zeigt die Sonnenstunden als weiches Farbfeld unter den Linien des Plans – graublau „< 2 h“ über Gelb bis warmes
  Orange „> 8 h“; der Rand des Grundstücks (5 m) blendet aus. Im **Vogelblick** liegt dieselbe Karte auf dem Gelände.
- **Kleines Fenster oben links** (neben der Bibliothek): „Sonnenstunden · am 21. Juni · Tag 15,5 h“ mit der Skala, darunter
  - **Monat:** März · Juni · September · Dezember (gerechnet für den 21.) – voreingestellt der Monat im Spiel; ist er keiner der vier,
    steht er als fünfter Knopf dabei,
  - **Jahre:** heute · in 10 J. · in 20 J. (die geplanten und gepflanzten Pflanzen in ihrem Alter dann),
  - **mit Geplantem / ohne** (ohne: nur was heute steht und gepflanzt ist),
  - die Zeile für den Klick.
- **Klick in den Plan** (bei offener Karte): „Hier 6,5 h Sonne am 21. Juni (9:10–15:40)“ im Fenster, ein Ring mit den Stunden an der
  Stelle. Mehrere Sonnenzeiten stehen nacheinander („7:00–9:30, 11:10–17:40“). Der Klick setzt und wählt wie sonst (die Karte nimmt
  ihm nichts weg) – ein gewählter Baum wird dabei gleich gesetzt und die Stunden der Stelle gezeigt.
- **Neu gerechnet** einen Augenblick nach jeder Änderung: Bauten gesetzt, verschoben, gelöscht (`gbau:geaendert`), Pflanzen
  (`gplan:geaendert`), die Bauphase (`phase`), die Gebäude von heute – auch ohne Ereignis (eine Signatur, zweimal je Sekunde).

## Jahreszeit und Licht mit einem Klick

> **Seit Januar 2027** zwei Streifen zum Ziehen statt der Knöpfe: `docs/planer/schoenheit.md`, „Jahreszeit und Licht“.

- **Knopf „Jahreszeit“** in der Leiste oben (vor der Uhr) öffnet ein kleines Fenster darunter: **Frühling · Sommer · Herbst ·
  Winter** (15. April, 21. Juni, 10. Oktober, 15. Januar – jeweils der nächste ab heute) und **Morgen · Mittag · Abend** (8:00,
  13:00, 19:30). Es stellt Datum und Uhr des Spiels wie das Fenster der Uhr (`DN.e0`, `CLOCK.t`); Pflanzen, Laub, Licht und
  Schatten folgen von selbst. Der Knopf nennt dann, was gewählt ist („Sommer · Abend“).
- **Im Winter ist es abends dunkel:** die Hinweiszeile unten und das Fenster sagen es („Um 19:30 ist es am 15. Januar schon dunkel –
  die Sonne geht um 16:40 unter.“).
- **„Zurück zu heute“** stellt Datum und Uhr wie vor dem ersten Klick; **„Beenden“** des Modus tut das auch (die Jahreszeit ist ein
  Blick voraus, kein Sprung des Spiels). Esc oder „Fertig“ schließt das Fenster.
- Zeigt die Sonnenkarte den Monat des Spiels (voreingestellt), folgt sie der gewählten Jahreszeit.

## Wie gerechnet wird (`viz3/src/gplan/gp_sonnenkarte.js`, `GPSONNE`, rein)

- **Die Sonne** ist die der Seite: `GPSUN` (`gplan/gplan_sun.js`, die NOAA-Formeln von `time/daynight.js`, Ortszeit mit Sommerzeit,
  Ratscher 50,50° N, 10,77° O). Ein Tag läuft von Sonnenaufgang bis -untergang in Schritten von 10 Minuten, die Sonne jeweils in der
  Mitte des Schritts. **Ein Schritt zählt ab 3° Sonnenhöhe** – tiefer nehmen Dunst, die Hügel um Ratscher und die Hecken der Nachbarn
  die Sonne (wie `GPSUN.shadeShare` und die Sonnenstunden-Ansicht der Daten). Am 21. Juni sind so 15,5 h möglich, am 21. Dezember 7 h.
- **Zellen** von 1 m über dem Grundstück und 5 m Rand (39 × 92, davon 2870 gerechnet). Der Boden des Gartens ist fast eben: Schatten
  fallen auf die Ebene.
- **Was Schatten wirft** (`GPSONNE.hindernisse`), jedes mit „Dichte“ (wie viel Sonne es nimmt):
  - **Gebäude von heute** (`GPLAN.site()` – folgt der Bauphase) als Kasten in ihrer Höhe.
  - **Der Pavillon nach Bauphase:** 0 die alte Blechgarage auf der Platte (4 × 4 m, 2,4 m, `garden/garage.js`), 1–4 nichts
    (Fundament, Pfähle), 5–10 ein Geschoss (3 m), ab 11 ganz (7,2 m).
  - **Bäume von heute** (`site().trees`): Krone als Ellipsoid wie im Gartenplaner. Laub nach Monat (`GPMODEL.season`): belaubt nimmt
    eine Krone 92 % der Sonne, kahl 30 % – im Winter scheint die Sonne durch die Äste. Nadelbäume behalten ihre Nadeln.
  - **Geplante Bauten** (`GBAU.state.items`, `GBAU.built`): ein Haus als Körper vom Boden bis zum First mit seinem Dach (Satteldach
    mit First längs oder quer, Pultdach hoch an der Front, Flachdach); offene Bauten nur als Dach auf Pfosten (Pergola: Latten, 45 %;
    Holzlager: voll Holz, bis zum Boden); kleine Dinge als Kasten (Schaukel 15 %, Rosenbogen 35 %, Sitzplatz 40 %, Bank 50 %);
    Hecke 92 %, Wildhecke 90 %, Lattenzaun 50 %, Sichtschutz 100 %; Flächen, Beete, Wege keinen.
  - **Geplante und gepflanzte Pflanzen** (`GPLAN.entries()`): Krone aus Wuchs und Alter (`GPMODEL.sizeAt`, `crown`), Laub nach Art
    und Monat; mit „in 10 J.“ / „in 20 J.“ entsprechend älter (eine später geplante Pflanze erscheint, wenn ihr Jahr dann erreicht ist).
- **Rechnung:** je Schritt wird jeder Schatten einmal auf die Zellen gelegt (Hülle der Ecken eines Körpers entlang der Sonne,
  Ellipse einer Krone, Stamm; Zeilen eines konvexen Vielecks); das Licht einer Zelle ist das Produkt der (1 − Dichte) über ihr, ihre
  Stunden die Summe Licht × Schritt. Eine Stelle (`GPSONNE.punkt`) rechnet genau dasselbe für einen Punkt und nennt die Zeiten, in
  denen mindestens die halbe Sonne ankommt.

## Kosten (gemessen)

- **Rechnung:** das ganze Grundstück an einem Junitag (99 Schritte, 54 Hindernisse, 5400 Schatten): **11 ms** in node auf dem
  Chat-Rechner (Raster einmal 10 ms); Budget im Auftrag 300 ms. Im Browser (GitHub Actions, ohne Grafikkarte, Lauf 48202886354):
  erste Rechnung 42 ms (mit Aufwärmen), danach 6–9 ms; mit Bild und Fenster 12–15 ms.
- **Plan:** ein Canvas (1 Pixel je Meter, vom Browser weich vergrößert, 55 % deckend, der Rand 5 m schwächer) unter `#topsvg`, per
  CSS-Matrix auf den Boden gelegt – kein WebGL. **Vogelblick:** ein Netz (ein Draw-Call, 1508 Dreiecke, gebaut in 4 ms),
  `MeshBasicMaterial` mit Canvas-Textur, durchsichtig – dasselbe Programm wie das Feld des Platz-Finders; das Material bleibt bis
  „Beenden“ (kein Shader zweimal). Kein Licht, keine Schatten.
- **Aus:** der Takt kehrt sofort zurück; nach „Beenden“ ist nichts übrig (Canvas, Fenster, Netz, Material).
- Telefone: nur der Plan (kein Netz im Vogelblick, `COARSE`).

## Tests

- `viz3/test/unit/garten_sonne.test.mjs` (9, ohne Browser): Schattenlänge einer 3-m-Wand am 21. Juni und 21. Dezember mittags
  gegen h / tan(Höhe) (1,5 m und 10,4 m); nördlich der Wand im Dezember keine Sonne, im Juni morgens und abends; ein Baum östlich einer
  Stelle nimmt ihren Vormittag, westlich den Abend, kahl im Dezember weniger; Karte = Stelle Zelle für Zelle; der Satz; die
  Hindernisse (Pavillon nach Phase, Laub, Sauna, Hecke, Pergola, Rasen, ein Apfelbaum in 0/10/20 Jahren); das Bild; Budget mit dem
  echten Grundstück (`viz3/site.json`); der nächste Tag einer Jahreszeit.
- `viz3/test/garten_sonne.py` (`extra/garten-sonne/tests.txt`, mit echter Maus): Werkzeug an, Monate Juni und Dezember, Klick in den
  Plan, eine geplante Sauna südlich der Stelle nimmt ihre Sonne und gibt sie nach dem Verschieben zurück (ohne Knopf), „ohne“, ein
  geplanter Baum in 20 Jahren, Vogelblick (Netz), Jahreszeit (Winter + Abend dunkel, Sommer, „Zurück zu heute“, Esc), Werkzeug aus
  (nichts gerechnet), „Beenden“ (zurück zu heute, nichts übrig). Bilder in `out/garten_sonne/` (optional): `a_plan_dezember`,
  `b_plan_klick`, `c_plan_20_jahre` sind das 3D-Bild des Plans mit der Karte und dem Ring darübergelegt wie auf der Seite (Seitenfotos
  bleiben auf Actions oft aus), `d_vogel` das Netz im Vogelblick.
- Erster Lauf auf Actions (48202886354, `9c5d6f4f4`): smoke grün, `garten_sonne` 22/23 – rot nur „Beenden mit Jahreszeit: zurück
  zu heute“, weil die Uhr danach zu Fuß 0,3 min weiterlief (Test mit Spielraum korrigiert).

## Für den Lead

- **Gemeinsame Dateien:** nur die zwei Listen – `viz3/src/modules.txt` (Block `# feat/garten-sonne` direkt nach `gbau/gb_modus.js`:
  `gplan/gp_sonnenkarte.js`, `gg/gg_sonne.js`) und `viz3/shell/parts.txt` (`css/gg_sonne.css` nach `css/gestalten.css`, damit die
  Regeln unter `body[data-gg]` greifen). Beide nur angehängt (`merge=union`). Keine Haken in Dateien des Leads.
- **Neue `window`-Namen:** `GGSONNE`, `GPSONNE`. **Kein Speicherschlüssel** (das Werkzeug startet aus, der Monat folgt dem Spiel).
- **Werkzeug:** `GG.werkzeug({ id: 'sonne', name: 'Sonnenkarte', order: 20, ansichten: ['plan', 'vogel'] })` – zwischen „Messen“
  (10) und „Platz-Finder“ (30). **Knopf der Leiste:** `GG.leiste.knopf({ id: 'jahreszeit', order: 30 })` (vor „Vorher | Nachher“,
  40), Taste Esc nur solange sein Fenster offen ist. `GG.hinweis` nur für den dunklen Abend (7 s).
- **Abweichungen vom Auftrag:** (1) Koordinaten: der Auftrag nennt 50,47° N, 10,78° E; gerechnet wird mit der Sonne der Seite
  (`GPSUN`, 50,4991° N, 10,7692° E) – „reuse, do not copy“. (2) „east of a tree loses the morning“ ist so herum nicht richtig: eine
  Stelle **westlich** eines Baums (der Baum östlich von ihr) verliert den Vormittag, östlich davon den Abend – beides ist getestet.
  (3) Der Monat im Spiel steht als fünfter Knopf dabei, wenn er keiner der vier ist (der Auftrag: „default: the game's current
  month“). (4) Die Sonne zählt ab 3° Höhe (Begründung oben); ein Horizont aus dem Gelände kann folgen (`GPSONNE.lauf` nimmt schon
  eine Funktion des Azimuts).

## Offen

- Ein Horizont aus dem Gelände (die Hügel um Ratscher nehmen im Winter die tiefe Sonne früher als 3°).
- Telefon-Layout (der Rahmen ist dort noch aus; die API läuft).
