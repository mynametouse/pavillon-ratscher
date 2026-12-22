# Echt bauen: Klang, Leben und Spaß auf der Baustelle (feat/eb-spiel, 22.12.2026)

Falko, 22.12.2026, 1:58: „qualitativ extrem genau und dennoch gut spielbar mit Spaßeffekt“. Auftrag: `docs/plans/auftraege/echt-bauen.md`,
Thema `spiel`. Alles hört nur auf die Ereignisse der Bühne (`gg/gg_schau.js`, `gg_schau_kern.js`, `gg_mitbau.js`), greift nirgends ein, hält den
Bau nicht auf und läuft nur, solange ein Bau gezeigt wird.

## Module

| Datei | Was |
|---|---|
| `gg/gg_schau_klang.js` (GGKLANG, rein) | 34 Klänge, gerechnet statt aufgenommen: angeschlagene Eigenschwingungen (Holz, Stahl, Stein, Glas), Körner (Kies, Erde), Zähne (Säge), Motor mit Kupplung (Akkuschrauber), Blasen (Wasser, Beton), gezupfte Saiten (Ukulele). Kein Download, keine Lizenzfragen |
| `gg/gg_schau_ton.js` (GGTON) | spielt sie am Ort des Handgriffs, im Takt der Figuren (`gg_hand_griffe.js`: `takt`, `bei`), über den Regler „Effekte“; leiser und dumpfer mit der Entfernung |
| `gg/gg_schau_texte.js` (GGTEXTE, Daten) | 287 Sprüche der vier, Richtspruch in vier Fassungen (Wintergarten, Haus, Sauna, Dach auf Pfosten), Namen der Bauabzeichen |
| `gg/gg_leben_rein.js` (GGLREIN, rein) | wer wann was sagt, Zahlen der Feierabendkarte, die Geschicklichkeiten, Abzeichen |
| `gg/gg_schau_leben.js` (GGLEBEN) | Sprechblasen, Pausen, Richtfest mit Kranz, Feierabend, Abzeichen, Anzeige der Geschicklichkeiten |
| `gg/gg_schau_spiel.js` (GGSPIEL) | Anschluss an die App: Kamera als Ohr, Tonausgabe, Wetter, Uhr, Hund, Bau aus `GB3D.LIVE` |
| `shell/css/gg_leben.css` | Aussehen; `#ggleben` liegt über dem Bild, Blasen unter den Tafeln der Bühne, Karte und Geschicklichkeit darüber |
| `tools/werkbank/abspieler.mjs`, `leben.js` | Abspieler der Ereignisse ohne Bühne (Unit-Tests); Werkbank-Seite mit Bühne, Figuren und Leben |

Speicherschlüssel `pav-leben-v1`: `{ v: 1, an: { sprueche, ton, probe }, abz: { <phase>: { n, stern, tag } }, alt: [zuletzt Gesagtes] }`.

## Was gebraucht wird (Ereignisse von `schau` und `mitbau`)

`schau:start`, `schau:schritt`, `schau:phase` (`zu: ''` nach dem letzten Schritt → Feierabend), `schau:griff`, `schau:schlag`, `schau:teil`,
`schau:pause`, `schau:ende` – so, wie `gg_schau_kern.js` sie heute sendet; `takt` ist der Zeitraffer, `dauer` die Länge in Arbeits-Sekunden (von mir
ergänzt, eine Zeile in `gg_schau_kern.js`). Fehlt `schau:schlag`, hält GGTON den Takt selbst.

Höchstens acht Klänge in einer Sekunde, gezählt nach der Uhr der Welt (`KERN.update`), nicht nach der Wanduhr: Ein Test, der den Film schneller
spielt, hört dasselbe wie Falko. Zwei der acht bleiben für die Arbeit selbst frei (Säge, Schrauber, Hammer, Spaten); abgelegte Teile bekommen
sechs. Fehlt ein Klang noch im Vorrat, wird er sofort gerechnet (2 bis 35 ms), nicht ausgelassen. `GGTON.S.gespielt[].da` sagt, ob er wirklich
erklang. Steht die Kamera weiter als 12 m weg (Handy hochkant), rückt das Ohr näher an den Bau.

## Geschicklichkeit für `gg_mitbau.js`

```js
const p = window.GGLEBEN && GGLEBEN.probe('haemmern', { an: [x, y, z], mass: 312.4 /* cm, nur „messen“ */, taste: 'E' });
if (!p) weiterWieBisher();                 // keine Probe für diesen Handgriff, oder „Nur bauen“ ist an
else p.start().fertig(e => geschafft(e));  // e: { guete: 0…1, sitzt, perfekt } – kommt immer, nie „verloren“
// Taste E: p.taste(true) beim Drücken, p.taste(false) beim Loslassen; nur Antippen geht auch: p.taste()
// p.schlag(h => figurSchlaegt(h.gut));    p.abbrechen() beim Verlassen des Schritts;   p.stand(), p.laeuft
```

| Handgriff | Spiel |
|---|---|
| hämmern, klopfen, stampfen, graben, schaufeln | im richtigen Augenblick drücken (Ring auf Kreis) |
| Wasserwaage | halten hebt an, loslassen senkt: Blase in die Mitte |
| schrauben, bohren | gleichmäßig: Drehzahl im grünen Bereich halten |
| messen | drücken, wenn das Maß unter dem Strich steht (auf den Millimeter) |
| gießen | halten gießt, an der Marke loslassen |
| sägen, streichen, abziehen | Zug um Zug im gleichen Takt |

Keine Strafe, kein Zeitdruck; wer lange braucht, bekommt mehr Spielraum. Solange eine Probe läuft, macht sie die Klänge dieses Handgriffs selbst.

Eingebaut in `gg_mitbau.js` (`spielDran`, `beginneSpiel`): jede Art von Handgriff einmal, dann nach fünf anderen wieder. Während des Richtfests gibt
es keine Probe (`probe` → null), dort wird einfach gehalten.

## Beim Selbstbauen

Die vier gehen frei herum: Ihre Köpfe (Sprechblasen), die Schritte der Helfer (`geher()`, alle 0,7 m einer) und der Ort eines gesetzten Teils
(`teilort(id)`) kommen aus `GGMIT.M` und der Bühne, die eigenen Schritte macht das Spiel. In der eigenen Sicht (ohne Figur) steht die eigene
Blase oben in der Mitte. Die Schalter für Sprüche und Klang sitzen auf der Karte des Schritts, die Feierabendkarte in ihr; ist sie
zugeklappt, weichen die Blasen nach unten aus. Ohne Browser durchgespielt (Spieler, der hingeht und E drückt): 41 Schritte in 21 Minuten,
20 Geschicklichkeiten, 8 Abzeichen, etwa 70 Sprüche, keiner doppelt.

## Was andere nutzen können

- `GGLEBEN.blick()` → [x, y, z] des Kranzes während des Richtfests, sonst null: Wer nichts zu tun hat, schaut hoch (eingebaut: je eine markierte
  Zeile in `gg_schau_kern.js` und `gg_schau.js`). Dasselbe als Ereignis: `leben:schauen` { an, dauer }, auch zum Schluss.
- `leben:zeichen` { wer, art: 'winken' | 'daumen' | 'prost' | 'reden' } – für Gesten; ohne sie steht das Zeichen in der Blase.
- `GGLEBEN.feiert()` – true während des Richtfests: Wer mag, hält den Film so lange an.
- Zwei kleine Schalter (Sprüche, Klang) setzt GGLEBEN selbst in die Leiste der Bühne (vor „Kamera folgt“). `GGLEBEN.schalter()` (HTML) und `GGLEBEN.klick(e)` – die drei Schalter „Sprüche“, „Baustellenklang“, „Geschicklichkeit“ in einer fremden Tafel.
- `GGLREIN.wochenenden(plan)`, `GGLREIN.statistik(plan)` – Zahlen für andere Karten.

## Fachliches und Annahmen

- Regeln in den Sprüchen sind geprüft (Frosttiefe, Mischung 1 : 4 : 0,5, UV-Seite und Dehnung der Stegplatten, VSG über Kopf, Umschlagprobe …).
- „In echt etwa n Wochenenden zu viert“: `minuten` je Schritt × 1,25 (Wege, Nachmessen), Schritte für ein oder zwei Leute zählen nur teilweise
  (die anderen fangen das Nächste an), sechs Stunden am Tag, Beton ruht unter der Woche. **Angenommen**, so steht es auf der Karte.
- Schubkarre 80 l; was eingefüllt wird, wurde vorher ausgehoben und ist ein Viertel lockerer (angenommen).
- Echte Menschen: nichts Privates erfunden, nichts auf Kosten von jemandem.

## Prüfen

`node --test viz3/test/unit/garten_leben.test.mjs` (Texte, Auswahl, Zahlen, Geschicklichkeit, jeder Klang, ein ganzer Film) ·
`bash tools/browser_lock.sh python3 tools/werkbank/bild.py leben richtfest="LEBEN.richtfest(9)" karte="LEBEN.karte('selbst')"` ·
App: `viz3/test/garten_leben.py` (jedes Warten höchstens fünf Minuten, der ganze Test höchstens 30). In Browser-Tests steht die Bildschleife
(`lib.boot`: `FREEZE`): `KERN.until` wird dann nie wieder gefragt und läuft auch nicht ab – `warte(js)` treibt die Welt selbst.

## OFFEN

- Gehört hat die Klänge noch niemand: geprüft sind Pegel, Spektrum, Dauer und Takt (gegen die echten Schritt-, Tür- und Kiesaufnahmen des Bestands).
  Klingt etwas falsch, reicht ein Satz („die Säge zu dünn“); alle Klänge liegen einzeln in `gg_schau_klang.js`.
- Aufnahmen (CC0) wären möglich, sind aber nicht geladen worden: Dafür braucht es Falkos Ja.
