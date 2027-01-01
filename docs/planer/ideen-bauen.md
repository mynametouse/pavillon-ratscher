# „Gebaut“: aus einem Ding auf einem Foto wird ein Modell aus echten Teilen

Falko am 1.1.2027: „der planer [muss] selbst lernen alles exakt in 3d zu bauen“, mit sinnvollen Rückseiten, „auch für ungewöhliche“, und „es muss schnell gehen aber extrem qualitativ“.
Anders als „Räumlich“ (`ideen.md`: ein Körper, der das Foto trägt) besteht ein gebautes Ding aus Latten, Pfosten, Scheiben und Polstern mit eigenen Oberflächen. Vom Foto ist nichts darin,
deshalb reist es in Link und Datei mit und steht auf jedem Gerät so da.

| Wer sagt, was es ist                                     | Wann                                                                    | Was die Person tut |
| -------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------ |
| das **Musterbuch** des Planers                           | gleich nach dem Antippen, bei jedem, ohne KI und ohne Netz nach draußen | nichts             |
| eine **KI, die jemand schon hat** (`ideen-eigene-ki.md`) | für Ungewöhnliches, oder wenn es noch genauer sein soll                 | kopieren, einfügen |
| ein Dienst (`IDBAU.S.wer`)                               | nur, wenn die Person es entschieden hat                                 | zustimmen          |

Alle drei liefern dasselbe: eine **Bauanleitung** (JSON). Was dann geschieht, ist für alle gleich.

## Der Weg im Fenster

1. Antippen, das Ding wird ausgeschnitten (`id_ding.js`).
2. `IDBAU.muster({ c, M })` fragt das Auge, welchem Satz im Musterbuch der Ausschnitt am nächsten ist (`nah`), und gibt Umriss, Farben und die nächsten neun Muster an das Programm neben der Seite
   (`lazy/bauen.js`, `op: 'waehle'`). Das legt jedes über den Umriss, dreht, kippt, streckt es, probiert die Einzelheiten der besten drei und gibt das beste gebaut zurück, in den Farben des Bildes.
3. **Wie sicher es ist,** sagt eine Zahl (`bau_sicher.js`, `K.einig`, 0 bis 1): Auge und Umriss müssen sich einig sein, und nichts, wovon es kein Muster gibt, darf so nah sein. Daraus wird `K.sicher`:
   2 (`einig` über 0,8, `deckt` über 0,6) steht sofort da. 1 (beide über 0,5) steht nur da, wenn man durch das Ding hindurchsieht (`K.luftig > 0.25`), denn dann wäre der Körper aus dem Foto zerfranst.
   **Sonst ist es eine Frage:** Ab `einig` 0,35 (`K.fraglich`) steht unter dem Ding „So eine Gartenbank?“ mit Bild, „Ähnlich nachgebaut, sofort und ohne KI.“ und „Ja, nehmen“ (`frage`, `ja` in `id_ding.js`), daneben der Weg zur KI. Wo Claude mit einem Klick gefragt werden kann (`IDDIREKT.bietet`), steht dessen Knopf zuerst, und alles aus dem Buch ist nur eine Frage, auch das Sichere.
   Gemessen an 117 Umrissen aus freien Fotos: 38 stehen sofort da, alle richtig; von den übrigen 78 werden 38 gefragt, rund 25 davon richtig. Der Name allein (auch ein sicherer) brächte nur drei bis fünf Fragen mehr, darum bleibt es bei dieser Zahl.
4. Wer eine Form wählt, behält sie. Das Gewächshaus aus alten Fenstern zeichnet der Planer selbst und hat Vorrang.
5. Ein paar Sekunden später kommt aus der Tiefe ein besserer Ausschnitt, und es wird noch einmal gesucht. **Was schon dasteht, bleibt dieses Ding** und wird nur in Maßen und Farben genauer. Etwas anderes
   tritt nur an seine Stelle, wenn es von derselben Art ist und denselben Umriss deutlich besser deckt (`BAUWAHL.waehle`, `vorher`). Was jemand in der Hand hat oder hingestellt hat (`S.genommen`),
   ändert sich gar nicht mehr von selbst: Man bekommt, was man sieht.

**Lieber nichts als das Falsche:** Für alles, wovon es kein Muster gibt (Bäume, Figuren, Fahrräder, Mauern …), hat das Auge eigene Sätze (`KEINS` in `packen.mjs`). Ist einer davon näher, wird nicht gebaut.

## Die Bauanleitung (Format, Version 1)

Meter. Der Nullpunkt liegt auf dem Boden unter der Mitte. **x nach rechts, y nach oben, z auf den zu, der davor steht.** Gelesen wird nachsichtig (`BAUPLAN.lies`): Worte drumherum, ein Komma zu viel,
„0,5 m“, abgebrochene Antworten. Grenzen: 400 Teile, 2.600 Stücke, 30 m.

```json
{
  "v": 1,
  "name": "Gartenbank",
  "kind": "bank",
  "size": [1.3, 0.85, 0.6],
  "view": { "turn": 0, "tilt": 8 },
  "guess": "Hinten wie vorn, die Lehne ist durchbrochen.",
  "mats": { "weiss": { "kind": "paint", "color": "#e6e2ea", "worn": 0.3 } },
  "groups": { "bein": [{ "is": "bar", "from": [0, 0, 0], "to": [0, 0.42, 0], "thick": 0.05, "mat": "weiss" }] },
  "parts": [
    {
      "is": "box",
      "at": [0, 0.43, -0.16],
      "size": [1.16, 0.03, 0.09],
      "mat": "weiss",
      "repeat": { "n": 4, "step": [0, 0, 0.11] }
    },
    { "is": "group", "use": "bein", "at": [0.55, 0, 0.22], "mirror": "xz" }
  ]
}
```

- `view`: von wo das Foto es zeigt, `turn` Grad nach rechts von vorn, `tilt` Grad über der Waagerechten. `kind`: ein Begriff aus `id_worte.js`. `guess`: was angenommen wurde.
- `mats`: `kind` ist wood, paint, metal, rust, stone, concrete, brick, clay, glass, cloth, wicker, plastic, soil, gravel, water, leaves, straw, felt (Dachpappe), glow (leuchtet selbst).
  Dazu `color`, `color2`, `worn`, `gloss`, `clear` (0 … 1), `joint` [breit, hoch] in Metern und `pattern`: boards (aufrecht), planks (liegend), tiles, shingles, corrugated, stripes, checks, bands (Farbringe um
  Gedrehtes).
- Jedes Teil: `mat`, dazu nach Wunsch `repeat` { n, step } oder { n, around, axis, angle } (auch zwei davon), `mirror` "x", "z", "xz", `seen: false` (das Foto zeigt es nicht), `rot`.
- Der Planer selbst schreibt hinein, was er am Foto gemessen hat: `fit` [breiter, 1, tiefer] und `bend` [Höhe, neue Höhe] (was in der einen Höhe war, etwa die Sitzfläche, kommt in die andere; Fuß und Spitze bleiben).

**Wie es entsteht und was man damit tut** (Falko, 1.1.2027, F23). Alles freiwillig: Wer im eigenen Weg des Planers nachbaut, wird danach gefragt (`id_auftrag.js`, `MEHR`), der fremde Chat nicht, sonst wäre
die Frage zu lang. Fehlt es (ältere Pläne, Musterbuch, Antwort aus dem Chat), schließt der Planer es aus den Teilen: `bau_schritte.js` die Schritte, `bau_tun.js` das Benutzen.

| Feld | Was es sagt |
| --- | --- |
| `made` | `built` (jemand baut es an Ort und Stelle), `kit` (Bausatz), `bought` (kommt fertig) |
| `steps` | 3 bis 9 mal `{ name, why }` in der Reihenfolge, in der man es wirklich baut; `why`: ein einfacher Satz, warum jetzt |
| `step` an jedem Teil | in welchem Schritt es kommt, ab 1. Was in einer Gruppe steht, hat ihn von dort, wo die Gruppe benutzt wird; ein eigener geht vor |
| `use` | was man damit tun kann, höchstens 16 Einträge, siehe unten |

- `{ do: 'sit', at: [x, y, z], turn, wide }`, ebenso `'lie'`: die Mitte der Sitzfläche, oben drauf; `turn`: wohin man schaut, 0 nach vorn (z), 90 nach rechts (x); `wide`: wie breit die Bank ist.
- `{ do: 'light', mat }`: ein leuchtendes `mat`, das man an- und ausmacht. `{ do: 'fire', at }`, `{ do: 'water', at }`.
- `{ do: 'door', group, hinge: [x, z], open }`: das Türblatt ist eine Gruppe für sich und steht geschlossen in seiner Öffnung; `hinge` die Achse, um die es dreht, `open` wie weit, von oben gesehen von x nach z
  gezählt. Eine Schiebetür hat stattdessen `slide: [dx, dz]`. Steht die Gruppe mehrmals da (gespiegelt: zwei Flügel), gilt die Achse für die erste, die anderen gehen mit.
- `{ do: 'room', from: [x, z], to: [x, z], floor, high }`: der freie Raum innen, zwischen den Innenseiten der Wände.

`BAUPLAN.stuecke` sagt zu jedem Stück `step` und `in` (aus welcher Gruppe, die wievielte). `BAUFORM.baue(plan, { trenne })` lässt Stücke als eigene Körper stehen (`L[].teil`), etwa ein Türblatt oder einen Schritt.

| `is`  | wofür                                                 | Felder                                                                                                           |
| ----- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| box   | Bretter, Platten, Wände, Kissen                       | `at`, `size`, `rot`, `round` (Kissen: groß)                                                                      |
| bar   | Pfosten, Beine, Balken, Sprossen, Seile               | `from`, `to`, `thick` (eine Zahl oder zwei), `round`, `end` (verjüngt)                                           |
| tube  | Gebogenes: Armlehnen, Bögen, Griffe, Ranken aus Eisen | `path`, `thick`, `closed`, `round: false` (Flacheisen)                                                           |
| chain | Ketten                                                | `path`, `thick`, `link`                                                                                          |
| lathe | Gedrehtes: Töpfe, Schalen, Säulen                     | `at`, `profile` [[Radius, Höhe] …] außen hinauf, über den Rand, innen hinunter, `sides` (6: sechseckig)          |
| plate | Bretter mit Umriss: Giebel, Zierteile, Räder          | `plane` front, side, top, `at`, `thick`, `outline`, `holes`, `smooth`                                            |
| panel | Dachflächen, Scheiben, Segel                          | `corners` 3 oder 4, `thick`, `sag`                                                                               |
| loft  | Gewachsenes und Geformtes                             | `rings` [[x, y, z, breit, tief, eckig 0…1, Grad] …], `axis`                                                      |
| ball  | Kugeln, Steine                                        | `at`, `size`                                                                                                     |
| plant | was darin oder daran wächst                           | `kind` succulent, herb, grass, shrub, vine, flower, `at`, `size`, `color`, `bloom`, `leaf` (Länge eines Blattes) |
| group | mehrmals dasselbe                                     | `use`, `at`, `rot`, `scale`                                                                                      |

**Fallen beim Schreiben:** `rot` dreht erst um x, dann y, dann z. Bei `repeat.angle` unter 360 steht das letzte Stück am Ende des Bogens. Ein lathe mit `sides: 4` steht mit der flachen Seite nach vorn, sein
Radius reicht bis zur Ecke. Eine Gruppe, die eine andere benutzt, steht hinter ihr. `vine` hat nur nach vorn Blätter. Nicht sagen lassen sich fallendes Wasser, Schrift und Ausschnitte aus Gewachsenem.

**Zwei Dicken eines Bretts:** `thick: [a, b]` heißt a waagerecht quer zum Brett, b in der anderen Richtung. Wer eine Strebe in einer Tür, ein Giebelbrett oder ein Rankgitter aufschreibt, denkt wie bei einem
Pfosten („so breit sieht es aus, so tief geht es“); dann stand es hochkant und stach als dünne Linie heraus (4 von 19 Anleitungen nach echten Fotos, dazu sieben unserer eigenen Muster). `breitseite` in
`bau_plan.js` dreht es beim Lesen: ein schräges Brett in einer senkrechten Ebene zeigt seine breite Seite, außer wenn seinesgleichen dicht daneben liegt (Dach, Lehne) oder es so breit ist wie eine Rampe.

**Dach:** `tube` rundet durch seine Punkte; die Kante eines Daches, als Traufe, First, Traufe gesagt, wurde deshalb ein Bogen über einem geraden Dach. `bau_dach.js` richtet beim Lesen, was sich am Dach selbst
ablesen lässt: Liegt jeder Punkt eines `tube` auf einer Ecke des Daches und knickt es dort um mehr als 22°, ist es eine gerade Kante (das Zeltdach einer Schaukel aus flachen Streifen bleibt rund). Ein Pfosten,
der bis zu 35 cm durchs Dach ragt, endet darunter. Ragt er weiter heraus und steht er höchstens 40 cm vom Rand, dann stand er daneben: Er rückt hinaus, was an ihm hängt, geht mit, und sein Halter reicht so viel
weiter. Ein Pfosten, der ein höheres Dach trägt, und ein Rohr mitten im Dach bleiben. Von 89 Anleitungen nach echten Bildern ändert das zwei, von 419 Spielarten der Muster keine.

**Pflanzen:** Ein `herb`, das violett oder blau blüht, ist Lavendel, Salbei oder Katzenminze: schmale Blätter, die aufrecht stehen, darüber schlanke Ähren an dünnen Stielen (`lavendel`, `aehre`). Ein `herb` in
Weiß oder Gelb und jede `flower` tragen viele kleine Sterne aus fünf Blütenblättern (`stern`), nach oben und nach außen gewandt, damit man sie von allen Seiten sieht. Ohne `leaf` sind die Blätter einer `flower`
höchstens 4,5 cm lang. Salat und Kohl (`herb` ohne `bloom`) behalten ihre breiten Blätter.

## Das Musterbuch

74 Muster (1.1.2027): Bänke, Stühle, Liegen, Tische, Gartenhäuser, Pavillons, Pergolen, Bögen, Tore, Zäune, Schaukeln, Strandkorb, Schäferwagen, Töpfe, Brunnen, Sonnenschirme, Grill, Kamin, Hängematte,
Trampolin, Brücke, Spielhaus, Bienenstock und mehr (die ganze Liste: `NAMEN` in `packen.mjs`).
Geschrieben stehen sie in `viz3/extra/planer-ideen/werkstatt/muster/*.mjs` und `viz3/extra/planer-ideen/plaene/muster/*.json`, gepackt in `viz3/planer/blick/muster.json`. Ein Muster ist eine Bauanleitung und sagt dazu:

| Feld                                         | heißt                                                                                                                                                                                                                                                       |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kinds` { Begriff: 0…1 }                     | was es sein kann, und wie typisch es dafür ist                                                                                                                                                                                                              |
| `looks`                                      | englische Sätze, mit denen man ein Bild davon beschriebe (`a\|b`)                                                                                                                                                                                           |
| `like`                                       | Muster, deren Sätze hier auch gelten: `"haus-giebel"` oder `{ "haus-giebel": 0.6 }` (um so viel weiter weg). Das Auge erkennt ein Gartenhaus; ob das Dach ein Giebel oder ein Pult ist, sagt der Umriss. Solche Familien stehen in `FAMILIE` (`packen.mjs`) |
| `vary` { Schlüssel: [üblich, …] }            | die Spielarten; Teile mit `"if": "door=double"` (auch `a\|b`, `!=`, Liste) gehören nur dazu, `"n": "slats"` zählt eine Reihe neu aus                                                                                                                        |
| `knots` { y: [Höhe, mindestens, höchstens] } | eine Höhe, die nachgibt: Sitz, Traufe                                                                                                                                                                                                                       |
| `turns`                                      | nach wie viel Grad es wieder gleich aussieht: 180, 90, 1 (rund). Bis 90 bleibt es so tief wie breit                                                                                                                                                         |
| `give` [breit, tief]                         | wie verschieden solche Dinge sind: ein Stuhl kaum (.1), ein Hochbeet sehr (.4)                                                                                                                                                                              |

Eine Einzelheit, die den Umriss ganz verändert (ein Ampelschirm, ein Spielhaus auf Stelzen), wird in `EIGEN` zu einem eigenen Muster.

**Ein neues Muster:** Anleitung schreiben, mit `werkstatt/bau/zeige.py` ansehen, Name (`NAMEN`), Sätze (`LOOKS`) und `GIVE` in `packen.mjs` eintragen, dann:

```bash
node viz3/extra/planer-ideen/werkstatt/muster/packen.mjs                                  # → viz3/planer/blick/muster.json
node viz3/extra/planer-ideen/werkstatt/muster/packen.mjs /tmp/looks.json --looks
python viz3/extra/planer-ideen/werkstatt/muster/worte.py viz3/planer/blick /tmp/looks.json   # die Sätze zu den Worten des Auges (braucht das Textmodell, siehe Kopf der Datei)
node --no-warnings --test viz3/test/unit/planer_muster.test.mjs                           # jede Spielart gebaut, Name auch englisch, Sätze da
```

**Was die Suche gelernt hat:** Die Aufgabe hat viele falsche Mulden. Erst weit suchen (alle 10 Grad, vier Höhen, drei Arten zu strecken), dann verfeinern. Auf 80 Bildern mit bekanntem Blick ist sie im Mittel 1 Grad
daneben, vorher oft ganz falsch. Die Deckung allein sagt zu wenig (eine Bank deckt fast jeden Klotz): Gezählt werden auch Farbflächen und Kanten. Wer mehr Spielarten hat, passt schon deshalb besser, darum kostet jede
unübliche Einzelheit ein wenig.

## Einpassen in das Foto (`bau_passt.js`)

- `passe` dreht und rückt eine Anleitung von einer KI, bis sie den Umriss deckt; `farben` nimmt den Farbton vom Bild, aber nie die Helligkeit des Tages. Breite und Tiefe bleiben, wie die Anleitung sie sagt
  (`frei: false`), und unter vier Fünfteln Deckung bleibt alles, wie es dort steht (gemessen: `ideen-eigene-ki.md`, „Was das Foto am Plan noch ändern darf“). Gestreckt werden nur Muster aus dem Buch.
- `gilt`: Die KI hat das ganze Bild gesehen, der Umriss ist manchmal nur ein Teil (die Bank einer Hollywoodschaukel). Je weiter die Kamera vom Blick der KI weg müsste, desto besser muss es sich decken, sonst bleibt
  die Anleitung, wie sie ist.
- `toene` ist dasselbe für das Musterbuch. Dort hat niemand etwas beurteilt, also sagt allein das Bild die Farbe. Weißes, grünes, blaues Holz gilt als gestrichen. Was dabei schiefging und jetzt geregelt ist:
  - Ein Busch vor der Hütte malt sie nicht grün: Gelbgrünes, das von Punkt zu Punkt unruhig ist, sind Blätter und zählen nicht mit.
  - In praller Sonne ist ein Foto ausgebrannt. Überbelichtete Punkte zählen nicht, wo daneben Farbe ist, und zu Helles wird im Ganzen dunkler, nicht je Kanal (sonst wird Türkis weiß).
  - Teile, die im Muster fast eine Farbe haben, bekommen eine gemeinsame, wenn das Bild nicht klar zwei zeigt (Sitz in der Sonne, Beine im Schatten).
- **Kissen:** nur, wo das Bild eine andere Farbe zeigt als daneben (`anders`) und eine ruhige Fläche (`unruhig`). Zwischen den Latten einer Bank schaut man hindurch.

## Benutzen und hineingehen (F23)

Falko, 1.1.2027: „finde auch einen weg aus bildern erstellte objekte interaktionsfähig und gebäude begehbar zu machen … wie das bei bestehenden gebäuden der fall ist“. Nichts davon ist neu neben dem Alten: Das
Ding sagt dem Garten, was man an ihm tut, und alles andere (Taste E, Genießen, Gäste, Licht in der Dämmerung, Türen, Böden) macht, was es für die Bibliothek und die geplanten Häuser schon gibt.

| Datei | Was sie tut |
| --- | --- |
| `bau_orte.js` (Worker) | baut das Ding grob, legt es in kleine Würfel (4 bis 10 cm) und findet: Sitz- und Liegeflächen, Licht, Feuer, Wasser, und wo man hinkommt (`wege`, `gang`: von außen Schritt für Schritt, so breit und hoch wie ein Erwachsener) |
| `bau_haus.js` (Worker) | Häuser und Tore: die Tür finden, aufschneiden, was dahinter steht, das Blatt als eigenen Körper abgeben (`L[].teil`), und einem Haus ohne Innenleben eins geben |
| `bau_tun.js` (Seite) | entscheidet nach der Art des Dings, was davon gemeint ist (ein Hochbeet ist so hoch wie eine Bank), und rechnet es auf die Größe um, die jemand gezogen hat |
| `id_eigen.js` | das Ding im Garten: `nutzen`, `licht`, `daemmer`, `fest`, `boeden`, `tueren`. Bekannt ist das, sobald es gebaut ist; dann wird, was schon steht, einmal neu gesetzt (`orte`, `stand`) |

**Was der Plan sagt, gilt** (`use`, siehe oben). Ein Sitz wird trotzdem nachgemessen: Er ist da, wo eine ebene Fläche ist. Sagt der Plan nichts (ältere Pläne, Musterbuch, Antwort aus einem Chat), wird gesucht:

- **Sitzen:** eine ebene Fläche, 26 bis 68 cm über ihrem Boden, Luft darüber. Man schaut von der Lehne weg, ohne Lehne zum Tisch, sonst nach vorn. Auf einer Bank haben mehrere Platz (55 cm je Kopf).
- **Eine Tür:** eine Gruppe oder ein Brett, so groß wie ein Türblatt, das so heißt, einen Griff oder Bänder hat; oder zwei Pfosten (zwei Fugen in der Wand) mit einem Griff dazwischen, dann geht die Wand selbst
  auf. Sie zählt nur, wenn dahinter ein Raum ist, in dem man stehen kann, und man durch sie hineinkommt. Auf geht sie nach außen, am Band oder gegenüber vom Griff.
- **Ein Tor** (nur, was so heißt): alles, was zwischen zwei Pfosten hängt und den Boden nicht berührt, ab 1,75 m in zwei Flügeln.
- **Offenes** (Laube, Pergola, Bogen, Schirm): Fest sind nur die Pfosten. **Eine Brücke, ein Podest:** Man geht darauf.

**Ein Haus aus einem Klotz.** Manche Pläne zeichnen ein Haus als einen Quader mit aufgesetzter Tür. Von innen sähe man nichts (die Flächen schauen nach außen). `innen` misst das mit Strahlen vom Raum aus: Sieht man
mehr als ein Drittel der Wände von hinten, kommen Bretterwand, Decke und Dielen hinein, die Decke folgt dem Dach. Fenster werden durch beides geschnitten. Eine Hütte ohne Boden bekommt nur Dielen.

**Maße des Spaziergängers** (`LEIB`) stammen aus `game/walkable.js`: 21 cm Radius, von 27 cm über den Füßen bis 1,74 m, eine Stufe bis 40 cm. Eine Fuge bis 17 cm zwischen Stufe und Schwelle überbrückt er. Ein Haus, das so
klein gezogen wurde, dass niemand mehr durch die Tür passt, ist wieder ein Klotz auf dem Rasen.

**Prüfen:** `viz3/test/unit/planer_nutzen.test.mjs` geht in jedes Haus des Musterbuchs hinein (Tür zu: kein Durchkommen; auf: bis in die Mitte; durch keine Wand), `viz3/test/planer_ideen_nutzen.py` dasselbe im Garten.

**Fehlt:** Was man in ein solches Haus stellt, steht auf dem Rasen darunter und nicht auf seinem Boden. Innen ist es so hell wie draußen im Schatten (die geplanten Häuser rechnen ihr Raumlicht, `drinnen/raeume_neu.js`). Eine
Wand, die schräg zum Haus steht, hält als Treppe aus kleinen Kästen auf.

## Beim Aufbau zusehen (F23)

Falko, 1.1.2027: „um zu sehen wie es stück um stück sinnvoll entsteht und warum … Außer natürlich es sind dinge die man so im ganzen kauft bzw. geliefert bekommt.“

**Wo es steht:** in den Eigenschaften eines solchen Dings dasselbe wie bei geplanten Gebäuden, „Zuschauen“ (läuft von selbst, Leertaste hält an, Pfeile gehen einen Schritt vor oder zurück, Esc beendet) und „Aufbau zeigen“ (Regler). Im Fenster „Ideen“ unter dem fertigen Ding „Aufbau ansehen“, bevor es im Garten steht. Menschen kommen keine vor.

**Die Schritte** (`bau_schritte.js`) rechnet das Programm neben der Seite gleich beim Bauen mit (`K.auf`), 1 bis 70 ms, niemand merkt es:

1. Stehen `steps` in der Anleitung, gelten die. Teile ohne `step` gehen mit dem, was sie berühren.
2. Sonst wird geschlossen: erst die Art des Dings (Haus, offen mit Dach, Steg, Beet, Mauerwerk, Sitz, Tisch, Zaun, Tor, Teich, Steinkorb, Feuerstelle, Fasssauna, Trampolin, Hängendes), dann für jedes Teil, wofür es da ist (`rolle`), dann die Reihenfolge (`FOLGE`).
3. Nichts hängt in der Luft (`ordne`): Was noch keinen Halt hat, wartet. Liegt der Halt in einem späteren Schritt darunter, kommt er früher.
4. Höchstens neun Schritte. Je Schritt ein Name und ein Satz, warum er jetzt kommt (`WORTE`, `ANDERS`). Neue Sätze bitte so einfach wie die da sind, und ins Englische (`sprache/en/gg.json`).

5. Was rundum gleich ist (Bögen, Handlauf am Achteck), kommt im selben Schritt, auch wenn es schräg steht.
6. Ein Haus zum Hineingehen (`bau_haus.js`): Das Türblatt kommt ganz und mit den Fenstern, ein eingezogener Boden zuerst.

**Gebaut, Bausatz, gekauft:** `made` aus der Anleitung, sonst nach Name, Stoff und Größe. Gekauftes hat nur einen Schritt und danach, was man selbst einfüllt (Erde, Pflanze, Wasser, Holz). Wie es an seinen Platz kommt (`weise`):

- **Auspacken** (`karton`, das Übliche): Der Karton steht von Anfang an da, wo das Ding hinkommt. Zwei Klappen gehen auf, die vier Seiten klappen nach außen und liegen auf dem Rasen, auch am Hang. Dann werden sie um das Ding herum auf einen Stapel daneben gelegt. Das Ding selbst bewegt sich nicht. Eine Seite ohne Platz (Wand dahinter) bleibt stehen und wird am Ding entlang herausgezogen.
- **Hinstellen** (`heben`): nur Kleines unter rund 0,6 m (Topf, Laterne) wird aus seinem Karton gehoben.
- **Hinrollen** (`rollen`): Was auf richtigen Rädern steht (ab 28 cm), rollt, die Räder drehen sich. Eine Schubkarre wird geschoben, Rad voraus.
- **Hinstellen** (`tragen`): Über 2,3 m hoch gibt es keinen Karton. Es wird aufrecht und dicht über dem Boden getragen.

**Der Film** (`bau_film.js`): Vorher liegt alles neben der Baustelle. Langes auf einem Stapel, Breites auf einem zweiten (auf der anderen Seite, wenn dort Platz ist), Kleines in einer Kiste, Töpfe und Pflanzen in Reihen, Erde und Steine als Haufen, der kleiner wird, Wasser im Eimer. Jedes Teil fliegt im Bogen an seinen Platz, viele zugleich. Türen, Fenster und Stühle kommen als Ganzes. Ein Netz je Stoff wie beim fertigen Ding, dieselben Oberflächen, kein neues Programm der Grafikkarte; neu geschrieben werden nur die Punkte der Teile, die gerade fliegen. Ein Gartenhaus (139 Teile) ist nach rund 80 ms bereit und läuft 28 Sekunden.

**Die Verbindung** (`bau_schau.js`): `GGAUFBAU.EIGEN.von(id)` für den Regler, `BAUSCHAU.L(id)` mit eigener Bühne (`buehne`) für `gg/gg_schau.js`; Leiste, Karte, Tasten und Kamera-Haken sind dessen. Die Kamera sucht eine freie Sicht von vorn und rückt mit jedem Schritt etwas näher.

Tests: `planer_schritte` (Node: alle 109 Muster, jedes Teil genau einmal, nichts in der Luft, Film ohne Sprung, am Ende wie vorher), `planer_ideen_aufbau:garten`, `:fertig,ideen`, `:handy`.

**Fehlt:** das Gewächshaus aus alten Fenstern (`id_altglas.js` zeichnet es ohne Anleitung), Dinge aus 3D-Dateien und nur aus dem Foto geformte. Sie haben keine einzelnen Teile.

## Dateien

| Datei in `viz3/src/grund/ideen/`               | Was darin steht                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------- |
| `bau_plan.js`                                  | die Anleitung lesen, richtigstellen, kürzen                               |
| `bau_dach.js`                                  | gerade Dachkanten, kein Pfosten durchs Dach                               |
| `bau_form.js`                                  | aus den Teilen werden Körper, bis zu einer gewünschten Zahl von Dreiecken |
| `bau_bild.js`, `bau_stoff.js`                  | die Oberflächen: gezeichnet oder aus freien Fotos (`planer/blick/stoff/`) |
| `bau_passt.js`, `bau_wahl.js`, `bau_muster.js` | einpassen, das richtige Muster finden, das Musterbuch                     |
| `bau_buehne.js`, `id_bau.js`                   | die Vorschau, die sich dreht, mit dem Foto darüber; der Weg im Fenster    |
| `bau_schritte.js`, `bau_film.js`, `bau_schau.js` | in welcher Reihenfolge es entsteht und warum; der Film der Teile; die Verbindung zum Garten |
| `bau_mit.js`, `id_preis.js`                    | Anleitungen reisen mit dem Garten; was so etwas kostet, geschätzt         |
| `viz3/src/grund/lazy/bauen.js`                 | das Programm neben der Seite, geladen mit dem ersten Ding                 |

Tests: `planer_bau`, `planer_muster` (Node), `planer_ideen:bau`, `planer_ideen:muster` (Browser).

## Fehlt

- Muster für: Gasgrill und Smoker, Windlicht und Sturmlaterne, Schaukelbank ohne Gestell, Stammbank, sechseckiger Picknicktisch, Balkongeländer, Vogeltränke zum Hinlegen.
- Dinge, die aus zweien bestehen (ein Tisch mit seinen Stühlen), sucht das Musterbuch als eines.
- Pflanzen am Ding (eine berankte Pergola) werden nicht erkannt, nur das Gerüst.
