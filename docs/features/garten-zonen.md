# Platz-Finder: der Boden zeigt, wo ein Teil passt (Branch `feat/garten-zonen`)

Falko, 3.12.2026 (Plan „Garten gestalten“, Vorschlag 6): „Platz-Finder: beim Setzen und Schieben färbt sich der Boden – grün passt, gelb
Hinweis, rot nicht erlaubt (3 m zur Grenze, Bach, Bestand, Wege), gerechnet aus den Regeln des Beraters.“ Auftrag:
`docs/plans/auftraege/garten-zonen.md`, gemeinsamer Teil `garten-gemeinsam.md`. Hilfs-Agent `zonen` des Straßen-Chats.

## Stand (3.12.2026)

| Stufe | Inhalt | Stand |
|---|---|---|
| 1 | `GBZONEN.feld` mit Einheitentests, das Bild im Plan | gebaut, Einheitentests grün; im Browser: siehe „Testen“ |
| 2 | das Netz auf dem Gelände (Vogelblick, zu Fuß) | gebaut; im Browser: siehe „Testen“ |
| 3 | folgt dem Modus, Schalter, Legende, Grund am Zeiger | gebaut; im Browser: siehe „Testen“ |

## Bedienen

- Wer im Katalog (später: in der Bibliothek) ein Teil wählt, sieht sofort, wo es stehen darf: der Boden des Grundstücks ist **hellgrün,
  wo es passt**, **gelb, wo der Berater einen Hinweis hätte**, **rot, wo es nicht erlaubt ist**. Beim Ziehen eines Teils dasselbe für
  dieses Teil – es selbst steht sich dabei nicht im Weg. Die Farbe gilt für die **Mitte des Teils**: liegt sie auf Grün, passt es.
- Gerechnet wird mit den Regeln des Beraters, nichts ist nachgebaut: 3 m zur Grenze und was dort trotzdem stehen darf (Schuppen ohne
  Aufenthaltsraum, zusammen höchstens 9 m), Gewässerrandstreifen, Gebäude von heute, Wege, Bäume von heute, andere geplante Teile
  (Überschneidung, unter 1 m, Funkenflug), geplante Pflanzen und ihre späteren Kronen, Platz vor der Tür. Was der Berater zum Teil
  selbst sagt, egal wo es steht (Dachneigung, Ofen, Baugenehmigung im Außenbereich), färbt nichts – ebenso Tipps und Lob.
- **Im Plan** liegt das Bild unter den Umrissen und ist auch durch Baumkronen zu sehen; über Gebäuden von heute ist nichts. Am Zeiger
  steht der Grund in den Worten des Beraters („unter 3 m zur Grenze“, „auf dem Weg“, „Baum im Grundriss“, „überschneidet sich mit
  Bungalow“ …) – beim Setzen und Ziehen auch „hier passt es“.
- **Im Vogelblick und zu Fuß** liegt dasselbe Bild auf dem Gelände.
- **Legende** (klein): „hier passt es“, „Hinweis“, „nicht erlaubt“ – gibt es nur einen Grund, steht er dort („unter 3 m zur Grenze“).
- **Schalter „Platz-Finder“** (an, gemerkt): an = der Boden zeigt es auch für das gerade gewählte Teil. Aus = nur beim Setzen und
  Ziehen. Mit dem Rahmen sitzt der Schalter in dessen Werkzeug-Reihe, ohne Rahmen (alte Bedienung) vorn in der Legende.
- Vorlagen (Saunaplatz, Gemüsegarten …) haben ein Feld für die ganze Gruppe: jedes Teil muss passen.

## Wie gerechnet wird (`gbau/gb_zonen.js`, rein)

Für jede Zelle (0,5 m) des Grundstücks wird das Teil dort hingestellt und der Berater gefragt (`GBREGELN.check`). Eine Antwort kostet auf
dem echten Grundstück 40–120 µs, das Grundstück hat rund 7 100 Zellen – einfach alle fragen dauerte 0,3–0,5 s. Deshalb:

- **Zwei Schichten.** Die Schicht des Grundstücks (Grenze, Bach, Gebäude und Bäume von heute, Wege) hängt nur vom Teil und seiner Drehung
  ab und bleibt für den ganzen Besuch des Modus gemerkt (je Typ, Optionen, Drehung in 15°-Schritten). Die Schicht des Plans (andere
  geplante Teile, geplante Pflanzen) wird ohne Grundstück gefragt – das ist billig – und nur dort, wo ein anderes Teil oder eine Pflanze
  in Reichweite ist. Das Feld ist das Schlechtere von beiden.
- **Bemerkungen zum ganzen Plan** (heute: mehr als 9 m Gebäude an der Grenze) werden je Art von Stelle einmal mit allem gefragt.
- **Grob zuerst.** Erst jede vierte Zelle (2 m), dann Zelle für Zelle entlang jeder Grenze zwischen Grün, Rot und jeder Art von Gelb, und
  rund um jeden Baum, Weg, jedes Gebäude und geplante Teil. Eine einmal gefundene Grenze wird bis zum Ende verfolgt – sie stimmt auf
  die Zelle genau. Für kleine Teile (unter 2,2 m) auch entlang des Grundstücksrands und dichter an Wegen und Bäumen.
- **Der Berater bekommt nur, was in Reichweite ist:** die Gebäude, Bäume und Wege in der Nähe der Zelle und die Grenze, auf ein Fenster
  um sie zugeschnitten. Seine Antwort ist dort dieselbe (per Test gegen das ganze Grundstück gesichert), er misst nur weniger.
- **In Scheiben.** `GBZONEN.auftrag(…).schritt(ms)` rechnet ein paar Millisekunden je Bild weiter: das grobe Bild steht sofort, die
  Ränder werden in einem Augenblick scharf. Nichts blockiert die Seite.

**Annahmen** (heute wahr, per Einheitentest gegen den direkt gefragten Berater gesichert – ändert der Berater sich so, dass eine nicht
mehr stimmt, schlägt `viz3/test/unit/garten_zonen.test.mjs` fehl):

1. Keine Regel schaut zugleich auf das Grundstück und auf ein anderes geplantes Teil – außer den Bemerkungen zum ganzen Plan.
2. Keine Regel reicht weiter als 8 m (`REACH`) über den Umriss eines Teils hinaus (die weiteste heute: Funkenflug der Feuerstelle, 5 m;
   Grenzabstand hoher Hecken bis 5,5 m). Der Bach wird nicht beschnitten (er ist eine Funktion).
3. Bemerkungen zum ganzen Plan hängen vom Ort nur über das ab, was der Berater dort zum Teil selbst sagt.

**Genauigkeit:** gemessen gegen den Berater, direkt und mit allem an jeder Zelle gefragt: gleich bis auf einzelne Zellen (unter 0,4 %,
im Test als Grenze). Was abweicht, sind ein Zelle breite Streifen zwischen zwei roten Flächen, die rot bleiben – nie Grün, wo der Berater
Rot sagt (höchstens zwei Zellen, im Test als Grenze). Innerhalb einer roten Fläche nennt das Feld den Grund der groben Zelle daneben; den
genauen Grund an einer Stelle gibt `GBZONEN.punkt` (so macht es der Zeiger im Plan und die Vorschau).

**Nicht im Feld:** das Gefälle unter einem Teich (das weiß nur das Gelände – `GBAU.recheck` hängt den Hinweis nach dem Setzen an);
Pflanzen als Teil, das gesetzt wird (ihr Berater ist `GPRULES`; offen).

## Aufbau

| Modul | Aufgabe |
|---|---|
| `gbau/gb_zonen.js` (GBZONEN, rein) | `feld(spec, items, site, x, { st = 0.5, ohne })` → `{ x0, y0, st, nx, ny, lv, grund, gruende, bau, innen, … }` (`lv[j * nx + i]`: 0 außerhalb, 1 passt, 2 Hinweis, 3 nicht erlaubt; j läuft nach Norden); `auftrag(…)` → `{ feld, fertig, schritt(ms) }`; `stufe(feld, x, y)` → `{ lv, text }`; `punkt(spec, items, site, x, px, py, { ohne })` → `{ lv, text, k, satz, alle, aussen }` (eine Stelle genau, mit der echten Drehung); `bild(feld, { f, weich })` → RGBA, Norden oben, weiche Ränder, nichts über Gebäuden von heute; `legende(feld)`; `vergiss()` |
| `gg/gg_zonen.js` (GGZONEN) | folgt dem Modus, Bild im Plan (ein Canvas unter `#topsvg`, über `SITEPLAN.hooks` auf den Boden gelegt), Netz auf dem Gelände, Legende mit Schalter, Grund am Zeiger; `zeige(spec \| id \| null)`, `stufe(typ, o, az, x, y, ohne?)` → `{ lv: 0 passt \| 1 Hinweis \| 2 nicht erlaubt, text, k, satz, aussen }`, `schalte(bool)`, `an`, `feld`, `zustand()` |
| `shell/css/gg_zonen.css` | Bild, Legende, Schalter, Zeiger-Schild (Klassen `gg-zonen-…`) |

`spec` = `{ typ, o, az }`, ein Katalog-Typ als Text oder `{ typ: 'v:<Vorlage>', az }`. `GGZONEN.stufe` zählt wie im gemeinsamen Auftrag
(0, 1, 2), das Feld wie im eigenen Auftrag (0 außerhalb, 1, 2, 3).

## Entscheidungen

- **Der Schalter schaltet nur das Feld für das gewählte Teil.** Beim Setzen und Ziehen färbt sich der Boden immer – so steht es im
  Auftrag, und das ist der Kern von Falkos Wunsch („beim Setzen und Schieben“). Wer es ganz aus haben will, bekäme das mit einer Zeile
  (`wunsch()` in `gg_zonen.js`: `if (!U.an) return null` an den Anfang).
- **Die Farbe gilt für die Mitte des Teils**, nicht für seinen Umriss – so steht es im Auftrag („what the adviser would say about this
  thing standing there“). Der rote Streifen an der Grenze ist deshalb breiter als 3 m: 3 m plus die halbe Tiefe des Teils.
- **Nach „Beenden“ ist alles weg**, auch die gemerkten Felder (`GBZONEN.vergiss()`); beim nächsten Mal wird neu gerechnet (in Scheiben).
- **Drehung in 15°-Schritten** für das Feld (wie im Auftrag); die Antwort an einer Stelle (`punkt`, `GGZONEN.stufe`) nimmt die echte Drehung.
- **Zu Fuß dreht sich das Feld mit der Vorschau:** die Drehung, nach der `griff` zuletzt mit `GGZONEN.stufe` gefragt hat (bis 0,4 s her),
  gilt für das Feld des gewählten Teils – ohne neue Schnittstelle.
- **Kurze Gründe** stehen in einer Tabelle je Schlüssel des Beraters (`KURZ` in `gb_zonen.js`); ein unbekannter Schlüssel bekommt den
  Satz des Beraters ohne den Namen davor und ohne das, was nach dem Gedankenstrich folgt. Trägt eine Bemerkung des Beraters künftig
  ein Feld `kurz`, gilt dieses.
- **Unbeleuchtetes Material** (`MeshBasicMaterial` mit dem Bild als Textur): ein kleines Shader-Programm beim ersten Zeigen, danach
  keines mehr; das Material bleibt bis „Beenden“, Netz und Textur gehen mit jedem Ausblenden.

## Für den Lead

Siehe unten nach dem ersten Browser-Lauf (Haken, Namen, Schlüssel, Messwerte).
