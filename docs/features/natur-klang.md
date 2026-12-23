# Natürlich gestalten: der Klang des Gartens (feat/natur-klang, 23.12.2026)

Falko hat angekreuzt: „Klang des Gartens – Vögel nach Art und Tageszeit, Schritte je Belag, Regen je Dach, Wind je Baum“.

Dateien: `viz3/src/audio/klang_rein.js` (Regeln), `klang_voegel.js`, `klang_schritte.js`, `klang_wetter.js` (Klänge aus Zahlen), `klang_haus.js` (Dächer und
Räume), `klang.js` (Verbindung zum Garten). Alles aus der Web-Audio-Maschine gerechnet, keine neue Aufnahme, kein Download.

## Was neu ist

### Vögel
- **24 Arten**, jede mit ihrem Jahr, ihrer Uhrzeit und ihrem Platz: Amsel, Rotkehlchen, Kohlmeise, Blaumeise, Zilpzalp, Buchfink, Zaunkönig, Singdrossel,
  Mönchsgrasmücke, Hausrotschwanz, Goldammer, Haussperling, Star, Ringeltaube, Kuckuck, Buntspecht, Grünspecht, Eichelhäher, Rabenkrähe, Waldkauz, Kraniche,
  Feldlerche, Mauersegler, Rauchschwalbe.
- **Morgenkonzert im Mai** in der richtigen Reihenfolge (Minuten vor Sonnenaufgang nach der NABU-Vogeluhr: Hausrotschwanz 70, Singdrossel 55, Rotkehlchen 50,
  Amsel 45, Kohlmeise 30, Buchfink 10). Mittags weniger als halb so viel. Abends singt die Amsel meist vom First. Nachts der Waldkauz. Im Winter fast nichts:
  Krähe, Häher, Meisenrufe, in der Dämmerung das Zetern der Amsel. Kraniche ziehen von Mitte Oktober bis Anfang Dezember nach Südwesten und Ende Februar
  bis März zurück, alle paar Minuten ein Trupp, der über den Garten hinweggeht.
- **Jeder Vogel ist jemand:** eine Amsel hat ihre zehn Motive, ein Buchfink zwei bis drei Strophen. Jede Strophe wird neu zusammengesetzt, keine kommt zweimal.
  Zwei derselben Art antworten sich eher, als dass sie zugleich singen.
- **Jeder sitzt irgendwo:** im Baum, in der Hecke, am Bach (Zaunkönig), auf dem Dach (Hausrotschwanz), am Wald (Specht, Häher). Weiter weg wird er leiser und
  dumpfer, Laub nimmt die Höhen, der Waldrand wirft den Klang zurück. Wer den Kopf dreht, hört ihn von der anderen Seite.
- Regen, Wind über Stärke 4, Gewitter und Schnee machen sie still.

### Schritte
- Kies knirscht, Splitt fein, Holzsteg und Holzdeck hohl, Platten hart, Gras weich, Mulch und Waldboden dumpf, hohe Wiese streift an den Beinen, im Bach platscht es.
- Das Wetter ändert sie: Schnee quietscht, gefrorenes Gras knistert, nasse Erde schmatzt, auf nassen Platten patscht es, ab November raschelt unter Bäumen
  und Hecken das Laub.
- Es gilt, was wirklich unter den Füßen liegt – auch auf den neuen freien Wegen (`weg-frei` mit `o.belag`), Plätzen und Beeten. Jeder Schritt wird neu gerechnet, linker
  und rechter Fuß liegen ein wenig auseinander, beim Laufen ist er kürzer. Drinnen auf Dielen und Treppen bleiben die Aufnahmen.

### Regen
- Je Dach: Blech prasselt, Ziegel rauschen, Glas klingt hell, Schindeln und Pappe dumpf, Gründach leise, Zelt und Tuch tief. Heute: Bungalow, Holzhaus und Waschhaus
  dumpf, Gewächshaus hell, Carport und die alte Garage Blech; geplante Bauten nach ihrer Dachdeckung. Drei Stufen: einzelne Tropfen, Landregen, Guss.
- Steht man darunter, kommt es von oben, sonst vom nächsten Dachrand. Dazu Regen auf Laub und auf dem Bach.
- An der Traufe tropft jede Stelle in ihrem eigenen Takt, das Fallrohr gluckert, unter Bäumen tropft es nach – noch einige Minuten nach dem Regen, immer langsamer.

### Wind und Bach
- Die vier wichtigsten Kronen ringsum klingen nach ihrer Art: Espe, Birke und Weide flirren, Eiche, Esche und Obstbäume rauschen, Nadelbäume summen dunkel, Eichenlaub
  raschelt im Herbst trocken, kahle Zweige sausen. Lautstärke und Helligkeit folgen derselben Bö und demselben Schwingen, das man an den Blättern sieht.
- Der Bach gurgelt an den Rohren unter der Brücke, an den Stufen und in den Biegungen, nach Regen mehr. Geplante Staustufen, Quellsteine und Wasserläufe zählen mit.

### Räume und Feuer
- Jedes Haus im Garten dämpft nach seinen Wänden: im Holzhaus ist es fast still (nur das Gebälk knackt ab und zu), im Gewächshaus hört man mehr. Geht die Tür auf, kommt
  der Garten von der Türseite herein.
- Der Ofen im Bungalow und jedes Feuer in den geplanten Bauten brennen hörbar durch, mit einzelnen Knacksern.

### Regler
- Menü → Einstellungen → Ton → **Natur**: Vögel, Wind, Regen, Bach zusammen. „Umgebung“ regelt weiterhin alles ringsum.

## Technik

- `KLANGREIN` (rein): `gesang(art, Z)`, `stunde(Z, W)`, `belag(B)`, `dach(deck)`, `krone(art, Z)`, `regen(mm)`, `raum(wand, auf)`, `gehoer(d)`.
- `KLANGVOGEL` (rein): `vogel(art, seed)` → `strophe(vogel, R, { lage })` (nur Zahlen) → `rechner(plan).weiter(ms)`. Ein Strich ist eine Linie aus [ms, Hz, Stärke], wie man sie im
  Sonagramm sieht. Vorbild für Amsel, Rotkehlchen, Kohlmeise, Buchfink, Specht, Krähe und Kauz waren die Sonagramme der Aufnahmen, die schon auf der Website
  liegen (nur zum Vergleich angesehen, nichts daraus kopiert).
- `KLANG` rechnet in Scheiben von 0,5 ms je Bild. Obergrenzen: 10 Vogelstimmen, 14 Tropfen, 14 Schleifen. Ist der Ton aus, läuft nichts.
- `audio.js`: neuer Bus `nat` (draußen, im Haus gedämpft) und `natIn` (im Raum selbst), Regler `natur`. Die zufälligen Einzelrufe von früher schweigen, solange `KLANG` läuft; die
  aufgenommene Vogelschleife ist nur noch das leise Murmeln der fernen und folgt Jahr und Uhrzeit, die Abendschleife läuft nur um den Sonnenuntergang.
- Zum Prüfen von Hand: `KLANG.stand()`, `KLANG.probe({ doy: 140, min: 300, regen: 0, wind: 1 })` (andere Zeit, anderes Wetter nur für den Klang), `?noklang` schaltet alles ab.

## Kosten

- Keine Dateien, keine Shader, keine Draw-Calls. Rechenzeit je Bild: siehe Abschnitt Tests.
- Eine Strophe kostet rund 0,4 ms Rechenzeit je Sekunde Klang, ein Schritt 0,5–1 ms (vorausgerechnet), eine Schleife 30–110 ms (über rund 100 Bilder verteilt).
- Speicher: 0,6–1,2 MB je Schleife, was zwei Minuten nicht gebraucht wird, fällt weg.

## Noch offen

- Niemand hat es bisher mit Ohren gehört: geprüft sind Pegel, Tonhöhen, Sonagramme, Nahtstellen. Falko sollte einmal hinhören, vor allem bei Amsel, Eichelhäher und Schnee.
- Die singenden Vögel sieht man nicht (`KLANG.S.voegel` sagt, wer wo sitzt), die Kraniche auch nicht.
- Fenster zählen nicht als Öffnung, nur Türen, Klappen und Tore.
- Schritte der anderen Leute (Mitbauer, Gäste) klingen weiter wie Gras.

## Tests

- `viz3/test/unit/natur_klang.test.mjs`: Tages- und Jahresregeln, Belagswahl, Regen, Wind, Wände; jede Stimme in ihrer Tonhöhe, keine zweimal gleich, kein Knacken an Anfang, Ende und Naht,
  Pegel, Aussteuerung, Rechnen in Scheiben.
- `viz3/test/natur_klang.py` (Browser, im echten Garten): Mai-Morgen am Ton-Bus gemessen, Mittag, Abend, Oktobernacht, Winter, jeder Belag, jedes Dach von unten, Traufe nach
  dem Regen, Wind in drei Stärken und drei Jahreszeiten, Holzhaus mit offener und zu Tür, Ofen, Kraniche, Ton aus.
- Hörprobe ohne Spiel: `node viz3/extra/natur-klang/quellen/hoerprobe.mjs mai.wav doy=140 min=305 sek=40`.

## Geänderte Tests

- `viz3/test/ki.py`: das Menü hat jetzt sechs statt fünf Lautstärkeregler („Natur“ ist neu).

## Für den Lead

- Kleine Haken (Marke `natur-klang`): `audio/audio.js`, `shell/menu.html`, `wetter/wx_ton.js`, `garden/garten_in.js` (Ofen), `gg/gg_feuer.js`, `modules.txt`.
- Neue `window`-Namen: `KLANG`, `KLANGREIN`, `KLANGVOGEL`, `KLANGSCHRITT`, `KLANGWETTER`, `KLANGHAUS`. Adresse `?noklang`. Speicher: `pav-ton-v1` bekommt den Wert `natur` (fehlt er, gilt 100 %).
- Vorschlag für `gg/gg_schau_spiel.js` (gehört `trupp`): `schritt: (x, y, laut) => KLANG.schrittBei(x, y, laut) || audio.at('step_grass', …)`.
