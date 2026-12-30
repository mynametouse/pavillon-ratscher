# Falkos Garten auf dem Handy (V60)

> Falko, 30.12.2026, 0:54: „Arbeite parallel auch an ein vollständigen Version die fürs Handy geeignet ist z.b. für iPhone 12mini“

Dieselbe Adresse, derselbe Garten: planen, Plan, 3D, Werkstatt, Filme, hindurchgehen, selbst sägen – alles mit dem Finger. Gemessen wird am iPhone 12 mini (375 × 629 Punkte im Browser, 740 × 331 quer). Der Laptop behält seine Ansicht.
(Das Handy *im Spiel* ist etwas anderes: `docs/features/handy.md`.)

## Wer entscheidet, was ein Handy ist

`boot/geraet.js` (`GERAET.finger`, `GERAET.handy`) läuft vor allem anderen: kein Zeiger, nur Finger → `<html data-finger="an" data-look="ruhig">`, unter 600 Punkten Breite dazu `data-handy`. Ein Laptop mit Touchscreen bleibt ein Laptop. Der allgemeine Planer setzt dieselben Zeichen im Kopf seiner Seite.

## Was dann anders ist

| Thema | Auf dem Handy | Wo |
|---|---|---|
| Worte | tippen statt klicken, in jedem Satz, wie er kommt; was eine Taste tut, wird ein Knopf | `grund/sprache/finger.js` (`FINGERWORT`, vom allgemeinen Planer), `gg/gg_finger.js` (`GGFINGER`) |
| Leiste oben | wird in Stufen enger, bis alles hineinpasst | `gg_rahmen.js` `engen()`, `shell/css/ruhig.css`, `handy.css` (e15, e16) |
| Fenster | so breit wie das Bild, mit einem Tipp zu; **eines auf einmal**: Was aufgeht, schließt das vorige (`fest: true` bleibt) | `gg_fenster_rein.js` `weicht(…, schmal)` |
| Werkstatt | ein Blatt von unten, sein Kopf ist der Griff (halb, ganz, nur der Kopf), das Bild rückt darüber | `gg/gg_blatt.js` (`GGBLATT`) |
| Zu Fuß, Genießen | ein Kreis links zum Gehen, wischen schaut, tippen benutzt; „Aufstehen“, „Ablegen“, „Anderes Licht“ als Knöpfe | `gg_geniessen.js`, `handy.css` |
| Spiele (Boule, Schaukel, Seilbahn, Katapult) | die Tasten als Knöpfe rechts, gehalten so lange der Finger liegt | `gg_spass.js` `leiste()`, je Spiel `finger: () => [[Wort, Taste, halten?]]` |
| Selbst Hand anlegen | der Finger zeigt, solange er liegt, **loslassen ist der Klick**; Bohren, Schrauben, Nageln: halten; Sägen: vor und zurück. Das Werkzeug steht eine Daumenbreite über dem Finger | `gg_selbst.js` |
| Aufbau ansehen, zu Fuß mitbauen | Leiste in zwei Zeilen, Karte eingeklappt, „Drücken“ bei den Geschicklichkeiten | `handy.css`, `gg_schau_leben.js` |
| Speicher: Bilder | komprimiert auf die Grafik, die Kopien im Speicher der Seite gehen 6 s danach weg, geladene Dateien auch | `core/assets.js` (`TEX2.leicht`) |
| Speicher: Netze | Farben, Richtungen, Bildorte gehen 6 s nach dem Hochladen weg, die Ecken nur dort, wo kein Tipp sie sucht. Wer doch fragt, bekommt sie von der Grafikkarte zurück, auf die letzte Stelle | `core/netz_leicht.js` (`NETZLEICHT`) |
| Speicher: Gezeichnetes | Schilder, Maserungen, verkleinerte Fotos hängen nach dem Hochladen nur noch an einem Faden (`WeakRef`): Wer weiter daran malt, hält sie in der Hand, was niemand hält, räumt der Browser weg. Danach gefragt, kommt es Punkt für Punkt von der Grafikkarte zurück | `core/netz_leicht.js` (`S.bilder`) |
| Absturz der Grafik | die einfache Ansicht, nach zwei Abstürzen einfache Bilder, in Worten fürs Handy | `boot/ohne_3d.js` |
| Safari schließt die Seite, weil der Speicher nicht reicht | Die Seite notiert alle vier Sekunden, dass sie da ist, und nimmt die Notiz zurück, wenn man geht. Steht sie noch, frisch, dann kommt der Garten in der einfachen Ansicht mit Bildern in Viertelgröße wieder, sagt warum und bietet „Volle Ansicht versuchen“ an | `boot/ohne_3d.js` (`S.abbruch`) |
| Verlorenes Bild (Handy war lange weg) | die Seite lädt neu, denn die Kopien sind weg | `core/netz_leicht.js` |
| Home-Bildschirm | Zeichen und Name, startet wie eine App; ein Tipp sagt es, sobald etwas im Garten steht | `gg/gg_handylink.js`, `extra/handy/dist/`, `deploy_site.py` |

**Warum der Home-Bildschirm wichtig ist:** Safari löscht, was eine Seite gespeichert hat, nach sieben Tagen Benutzung ohne einen Besuch dieser Seite. Eine Seite auf dem Home-Bildschirm zählt ihre eigenen Tage, dort bleiben die Entwürfe (webkit.org, „Full Third-Party Cookie Blocking and More“, 24.3.2020).

**Der Weg aufs Handy vom Laptop:** „Was ist neu?“ oder Suche „Handy“ → ein Code für die Kamera. Er ist einmal erzeugt und zurückgelesen, `test/unit/handylink.test.mjs` hält ihn fest.

## Der Speicher, gemessen

Ein iPhone 12 mini hat 4 GB, Safari schließt eine Seite schon deutlich darunter. Gezählt im Handy-Profil, gleich nach dem Laden, ohne die Grafikkarte:

| | vorher | jetzt |
|---|---|---|
| Programmtext | 59 MB | 30 MB (fertig verkleinert 38 → 19): 48 Striche und Anführungszeichen in Mustern machten jeden Buchstaben zwei Byte breit, `build.py` `schmal` |
| Zahlenlisten, aus denen die Kleinigkeiten der Häuser gebaut wurden | 38 MB | 0, `details_haus2_netz.js` `netze(true)` |
| Bilder der Modelle, noch einmal als Text | 17 MB | 0, `core/assets.js` |
| Zahlenreihen der Netze und anderes | 356 MB | rund 250 MB |
| gezeichnete Bilder (in Safari liegen sie doppelt) | 124 MB | rund 35 MB |

Die ersten beiden gelten auch am Laptop. Woraus Safaris Speicher besteht, schreibt der Simulator mit: `anteile.txt`, `leistung.log`, `haufen.txt` (siehe „Prüfen“).

## Regeln für neue Module

1. Sätze so schreiben, dass sie für Hand und Maus passen: „Ziehen verschiebt, „Rückgängig“ nimmt es zurück“ statt „mit der Maus … Strg+Z“. „Klick“ und „anklicken“ werden von selbst zu „tippen“, Tasten nicht.
2. Braucht es zwei Fassungen, beide ausschreiben: `GGFINGER.an() ? 'a' : 'b'`. Keine Ersetzung zur Laufzeit, sonst fehlt der Satz im Englischen.
3. Nichts nur auf einer Taste: Wer zu Fuß eine Taste benutzt, gibt `finger` mit oder zeigt einen Knopf (`GGFINGER.druecke(k)`, `GGFINGER.halte(k, an)`).
4. Fenster über `GG.melde` anmelden, dann gilt „eines auf einmal“ und Schließen mit einem Tipp.
5. Eine Leinwand, die nur einmal bemalt wird, in keiner Variablen des Moduls behalten: Ihre Textur genügt, und nur dann kann sie gehen.
6. Zahlenreihen eines Netzes am Netz selbst holen (`geometry.attributes.x.array`), nicht nebenher aufheben: Eine zweite Stelle, die sie festhält, hält sie im Speicher. Listen, aus denen gebaut wurde, danach leeren.

## Prüfen

- `natur_handy` (acht Teile: garten, fenster, werkstatt, geniessen, spiele, hand, lernen, speicher) spielt ein iPhone 12 mini in Chrome, mit echten Berührungen.
- `tools/handy/` und `.github/workflows/handy.yml`: ein Push auf `handy/<n>` geht im **iPhone-Simulator mit Safari** (macOS) und in **WebKit auf Linux** durch alle Bereiche und meldet Bilder, Fehler, Speicher: `speicher.txt` (alle sechs Sekunden), `anteile.txt` (woraus er besteht), `leistung.log` (was Safari selbst aufschreibt), `haufen.txt` (jedes Ding des Programms nach seiner Art). Dauert bis zu einer Stunde, gehört nicht zur Freigabe.
- Der Simulator hat eine eigene Grenze: Safari liest dort beim Hochladen komprimierter Bilder über das Ende der Daten hinaus und stürzt ab, `tools/handy/server.py` umgeht das nur für ihn. Nach dem Absturzbericht (Zwischenspeicher von ANGLE) betrifft das nur den Simulator.

## Offen

- Auf Falkos eigenem iPhone ist es noch nicht gelaufen, gemessen sind Simulator und Chrome.
- Mit komprimierten Bildern behalten Olivenöl-Kanister und Traktor ihre eigene Farbe.
- „Selbst Hand anlegen“: durchgespielt sind Anzeichnen, Sägen, Bohren, Schrauben und Nageln. Die Wasserwaage und das Ansetzen sind gebaut, aber nur in Teilen geprüft.

**V60 online seit 30.12.2026, 08:12** (8f56d22ad): Prüfpaket 52698792478, Prüfen 52698792485, Feature 52692640176, 52696923033, 52698756625.
