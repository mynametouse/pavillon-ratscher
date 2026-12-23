# natur-fluss: Direct3D messen

Eine Änderung an dieser Datei lässt `.github/workflows/fluss-direct3d.yml` auf dem Zweig `feat/natur-fluss` allein laufen (ein Windows-Rechner, etwa 5 bis 10 Minuten): echtes Chrome,
Direct3D 11 mit der Software-Grafik von Windows, die Seite, wie sie live ist, und die dieses Zweigs. Was gemessen wird, steht in `viz3/test/natur_direct3d.py`; die Ergebnisse in `natur-fluss.md`.

```
lauf=14
nur=live,jetzt
zusatz=
runden=2
was=besuche,fertig
```

- Lauf 1 (51263324512): live gegen diesen Zweig, jedes Programm einzeln gestoppt.
- Lauf 2 (51267303308): ein Programm mit je einem abgeschalteten Teil; ist der Text der Programme bei jedem Start derselbe (165 von 169 ja, die übrigen vier unterscheiden sich im Namen des Materials); ein Bild.
  **Die Zeiten je Programm aus Lauf 1 und 2 gelten nicht:** Die Seite zeichnete währenddessen weiter, jede Messung wartete auf ein Software-Bild (etwa 250 ms).
- Lauf 3: dasselbe mit stillstehender Seite; dazu alle Programme zu viert nebeneinander. Ergebnis: 191 Programme einzeln 67,5 s, zu viert 32 s; ohne die Hinweise X3595 genauso lange. Teuer sind die vier Schatten (die Hälfte eines üblichen Programms) und
  das Licht, das dreimal im Text steht. (Der zweite Besuch dieses Laufs gilt nicht: Die Versuche davor hatten den Zwischenspeicher des Browsers verdrängt.)
- Lauf 4: Besuche zuerst und je zweimal im Wechsel, nichts dazwischen; danach kürzere Texte für dasselbe Bild (`umbau`): jede Schattenkachel und jedes Licht nur einmal im Text. Ergebnis (Shader-Schritt): erster Besuch 36,0 und 36,9 s → 24,3 und 23,8 s,
  zweiter 18,1 und 21,4 s → 10,0 und 11,5 s; der kürzere Text spart je üblichem Programm 20 bis 27 % (am besten mit einem Zweig statt der Schleife beim Schatten der Hügel).
- Lauf 5: der umgebaute Text in der App; Zeit eines Bildes (die Software-Grafik arbeitet dieselben Befehle ab, die eine Karte bekäme); dasselbe Programm ein zweites Mal, mit und ohne abgeschaltete Textteile. Ergebnis: Shader-Schritt erster Besuch 35,6 → 17,6 s, zweiter 19,4 → 9,5 s,
  Garten nach 66,1 → 45,6 s und 43,7 → 33,7 s. Dasselbe Programm ein zweites Mal: 11 bis 16 ms, mit oder ohne die abgeschalteten Textteile – den Text zu kürzen lohnt also nicht.
- Lauf 6: 147 statt 189 Programme (Zahlen als Uniforms, ein Programm für ein- und zweiseitige Flächen); Zeit eines Bildes am Tag und am Abend. Ergebnis: Shader-Schritt erster Besuch 32,9 und 38,4 s → 9,7 und 9,8 s, zweiter
  21,2 und 18,2 s → 8,1 und 7,1 s; Garten nach 66 → 38 s und 44 → 31 s; ein Bild 508 bis 532 ms → 440 bis 461 ms. Der zweite Besuch spart kaum: Die 45 Programme des ersten Bildes sind dann schon wieder verdrängt.
- Lauf 7: diese 45 werden zum Schluss noch einmal gemacht (`render/programme.js`), daneben dieselbe Seite ohne das; je drei Besuche. Ergebnis: Es bringt nichts (zweiter Besuch 4,6 s mit, 3,4 s ohne;
  dritter 3,2 und 2,8 s), wieder ausgebaut. Der erste Besuch braucht 7,8 und 11,1 s für die Shader, es sind noch 139 Programme.
- Lauf 8: der gemischte Stand V25b (a8b81c0e mit diesem Zweig) neben der Seite live; was das neue Raumlicht (`uRLK`) je Programm kostet. Ergebnis: keine Übersetzungsfehler, 139 Programme; Shader-Schritt
  27,8 → 10,6 s und 16,2 → 6,8 s; ein Bild 473 bis 480 ms (live 481 bis 493). Das Raumlicht kostet je Programm rund 4 bis 8 %.
- Lauf 9: V25b mit und ohne das neue Raumlicht – was kostet es je Bild. Ergebnis: nichts Messbares (412 bis 426 ms mit, 408 bis 424 ohne).
- Lauf 10: ein Klick auf einen fertigen Garten in V25b unter dem Profiler – was hält die Seite dort 1,7 s an? Ergebnis: Der Garten steht nach 30 s; viele Aufgaben hintereinander, keine einzelne Wartezeit
  auf die Grafik sticht heraus (am größten `getProgramParameter` mit 0,6 s). Das Profil trennt einzelne Aufgaben nicht, die Frage bleibt offen.
- Lauf 11 (V26): Start mit dem ruhigen Ladebildschirm (`boot/laden_bild.js`) gegen V25b live – kostet er etwas? Ergebnis: nichts Messbares. Garten nach 25,3 s (live 25,3; ein kalter erster Besuch live 35,1) und beim zweiten
  Besuch nach 19,1 und 19,6 s (live 17,2 und 22,1); Shader-Schritt 7,1 bis 7,4 s (6,9 bis 7,2) und 4,6 bis 4,7 s (4,4 bis 9,2).
- Lauf 12 (V26, 51339140287): der gemischte Stand gegen V25b live: Start, und der erste Klick auf einen fertigen Garten. Ergebnis: Garten nach 45,0 und 36,9 s (live 43,9 und 32,8), auf einer Seite mit größerem Zwischenspeicher
  45,9 und 39,2 s (live 58,6 und 38,8); der Rechner war insgesamt langsamer als in Lauf 11, der Shader-Schritt in allen vier Vergleichen 1 bis 5 s länger als live. **Der erste fertige Garten stand nach 120 s noch nicht** (V25b in Lauf 10: 30 s): Nach jedem
  Warten auf den Rechenfaden wurde ein ganzes Bild abgewartet, und ein Bild dauert dort 1 bis 3 s. Behoben mit `core/haeppchen.js` und in `vorbau`.
- Lauf 13 (V26, 51343608851): derselbe Klick nach der Behebung, V25b live und dieser Zweig auf demselben Rechner. Ergebnis: V25b steht nach 15 s, dabei hält die Seite fünfmal 2,1 bis 2,7 s an (83 Bilder); V26 steht nach 55 s, die Bilder laufen
  weiter (491 Bilder, längstes Stück 2,6 s, dann 1,5 s). 34 s davon wartet die Seite auf den Rechenfaden: Der Prozessor zeichnet hier auch die Bilder und lässt ihm nichts übrig. Darum gilt jetzt: Braucht er länger als 10 s, übernimmt
  die Seite wie in V25b. Start: erste Besuche 25,1 und 28,1 s (live 30,8 und 25,0), zweiter Besuch 23,0 s (live 18,6), Shader-Schritt dort 6,0 gegen 3,7 s.
- Lauf 14 (V26, 51345878354): dieselbe Messung mit dieser Regel; der Start zweimal im Wechsel, weil die zweiten Besuche in Lauf 12 und 13 langsamer aussahen als live. Ergebnis: **Der Start ist nicht langsamer.** Garten da beim ersten Besuch
  nach 42,3, 43,5 und 43,6 s (live 45,8, 49,8 und 43,1), beim zweiten nach 33,9, 37,2 und 31,5 s (live 44,4, 30,2 und 33,9); Shader-Schritt beim zweiten Besuch 8,4, 6,3 und 8,4 s (live 11,0, 6,8 und 8,5). Die Programme sind Zeichen für
  Zeichen dieselben. Erster Klick auf einen fertigen Garten: V26 nach 48 s, V25b nach 36 s; der Unterschied ist die Wartezeit auf den Rechenfaden, bevor die Seite übernimmt. Nur ohne Grafikkarte.
