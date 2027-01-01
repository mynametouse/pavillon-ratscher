# Aussehen: Seiten, Schrift, Bilder der Startseite

Seit 28.12.2026. Eine Gestaltung für alle Seiten: Startseite („Meine Gärten“), Karte, 3D-Garten.

## Farben und Schrift

| Name in `viz3/planer/stil.css` | hell | dunkel | wofür |
|---|---|---|---|
| `--grund` | `#eceee8` | `#161714` | Seite, Kopf |
| `--papier` | `#f6f7f3` | `#1d1e1b` | Flächen, auf denen man etwas tut |
| `--feld` | `#fff` | `#2a2c27` | wo man schreibt |
| `--oben` | `#fff` | `#474a43` | die gewählte Hälfte eines Umschalters |
| `--platte` | `#e2e5dd` | `#2a2c27` | Umschalter, Hinterlegtes |
| `--tinte` | `#23241f` | `#e8e9e3` | Schrift und der eine kräftige Knopf für den nächsten Schritt |
| `--leise` | `#5f635a` | `#a3a79d` | Nebensätze |
| `--linie`, `--rand` | `#cfd3c8`, `#a9ada0` | `#33362f`, `#5c6057` | Trennlinien, Ränder |
| `--gelb` | `#ffd24a` | gleich | nur die Auswahl auf der Karte |

- **Hell oder dunkel** entscheidet die Einstellung des Rechners (`prefers-color-scheme`), auf allen Seiten gleich: Startseite (`index.html`), Karte (`stil.css`), Ladebild (`naht_pruefer.py`), 3D-Garten (`shell/css/layout.css`, `gestalten.css`). Neue Fenster nehmen die Namen aus der Tabelle oder die des 3D-Gartens (`--paper`, `--ink`, `--muted`, `--line`, `--plate`, `--gg-feld`), nie feste Farben. Kleine Pläne und Fotos bleiben, wie sie sind.
- Je Ansicht gibt es **einen** dunklen Knopf. Grün und Gelb sind keine Knopffarben.
- Überschriften: Zen Kaku Gothic New, Text: IBM Plex Sans. Beide liegen in `viz3/planer/schrift/` (OFL, `LIZENZ.txt`), keine Seite fragt einen Schriftdienst. `head.html` des 3D-Gartens bekommt sie über `naht_schoenheit.py`.
- Beschriftungen im 3D-Garten: `viz3/shell/css/ruhig.css` schreibt die kleinen Überschriften der Fenster so, wie man schreibt, in der Textschrift und mindestens 12 px groß, statt in Schreibmaschinen-Großbuchstaben mit 10,5 px. Das Regal ist dort 320 statt 300 px breit, damit seine acht Namen in 11 px nebeneinander passen; die zweite Zeile einer Karte darf umbrechen. Ein langer Name („Kupfer-Felsenbirne“) steht mit Trennstrich auf zwei Zeilen, eine Pflanze nennt Höhe und Licht untereinander, und ein langer Hinweis über der Schnellleiste geht über zwei Zeilen, statt mit drei Punkten zu enden. Nur die Karte eines ganzen Gartens hat von Anfang an genau zwei Zeilen: Ihr Preis kommt erst nach Sekunden, und darunter soll nichts rutschen (geprüft von `planer_vorschlaege:regal`). Es gilt nur, wo die Seite `<html data-look="ruhig">` sagt (`bauen3d.py`).
- Handy: unter 700 px liegt die Karte oben, das Feld darunter. Im 3D-Garten stehen unter 620 px die Knöpfe unten in zwei Reihen (`schale/header.html`).

## Startseite

`grund/ablage/gaerten.js` `willkommen()`: Wer noch keinen Garten hat, sieht den fertigen Garten bei Tag und am Abend und sucht gleich dort seine Adresse (`neu.html#suche=…`). Wer einen hat, sieht seine Gärten; die Beispiele stehen darunter.
Die Bilder in `viz3/planer/beispiele/start/` macht das Programm selbst:

```bash
bash viz3/planer/bauen.sh viz3/dist/planer
bash tools/browser_lock.sh python3 tools/planer/startbilder.py            # alle fünf, gut zwei Minuten
bash tools/browser_lock.sh python3 tools/planer/startbilder.py --nur hang # eins davon
```

Neu aufnehmen, wenn Häuser, Pflanzen, Licht oder Beispiele deutlich anders aussehen. Größe und Schriften prüft `planer_start_bilder.test.mjs`.

Ladebild: `RISS.svg` zeichnet den Plan. Bekannt ist nur das Quadrat, nach dem die Dienste gefragt wurden (`umgebung.radius` + 10 m); auf den letzten 30 m davor läuft das Bild in die Landfarbe aus, damit kein See an einer geraden Kante aufhört.

## Beispielgärten

`tools/planer/beispiele.mjs` baut sie. `nachbar()` gibt jedem Nachbarhaus Einfahrt, Weg, Terrasse, Beete, Schuppen und Hecke oder Zaun, `gehwege()` den Gehweg. Alles davon steht in `umgebung`; Grenze und Bestand der Beispiele sind unverändert.
Ein Beispiel als Link ist dadurch rund 1.600 bis 2.900 Zeichen lang (vorher 700 bis 1.600).

## Wege, Höfe und Terrassen von heute

Das gemalte Bodenbild (`grund/welt/boden_bild.js`) hat rund acht bis dreizehn Bildpunkte je Meter, von der Terrassentür aus war eine Terrasse damit ein cremefarbener Fleck. Seit 28.12.2026 liegt darauf, was es ist:

- `grund/welt/belag_rein.js` wählt aus: auf dem eigenen Grundstück alles, was das Paket an Wegen und Flächen kennt; ringsum (bis 75 m) nur in erfundenen Gärten, denn auf echtem Land liegt dort das Luftbild. Wiese und Rasen zeichnet weiter der Boden.
- Umrisse, Bordsteine und Ränder macht `grund/bau/` (`BAUBODEN.netz` mit `gitter: BAUGITTER.fremd(…)`), genau auf den Dreiecken des Bodens, 2 bis 7 cm darüber. Wo der Boden geformt wird (`boden:geformt`), wird neu gelegt.
- `grund/welt/belag_stoff.js` ist ein Material mit einem Programm für alle zehn Arten. Steine und Fugen sind gerechnet, das Korn kommt aus den Fotos, die der Boden ohnehin trägt: kein Bild mehr auf der Karte, ein Zeichenaufruf, 10.000 bis 40.000 Dreiecke. **Achtung:** Die Fotos des Bodens kommen erst nach dem ersten Bild. Ein Shader muss darum das Objekt `DETAIL.U` nehmen, nicht `{ value: DETAIL.tex }`, sonst bleibt alles grau.
- Darunter malt `boden_bild.js` 14 cm schmaler und in der Farbe des Belags, damit kein heller Rand hervorschaut.
- **Was ein Plan darauf legt, nimmt seinen Platz ein** (`grund/welt/belag_weg.js`, seit 1.1.2027). Ein Rasen auf dem Hof lag vorher unter dessen Steinen, ein Teich stand darin wie eine Pfütze. Ein Zehntel nach jeder Änderung liest `BELAGWEG` die Umrisse der geplanten Flächen, Teiche und Wege aus `GB3D.LIVE`. `belag_weg_rein.js` (ohne three) sagt, wo sie auf etwas von heute liegen, und schneidet das Netz genau an ihren Kanten; Reste unter 60 cm Breite oder 1,5 m² gehen mit. Dann wird das Stück der zwei Bodenbilder neu gemalt (`copyTextureToTexture`, die Leinwände selbst sind nach dem Laden weg), und Gras und Bewuchs bekommen die Stelle frei. Trittplatten, Hochbeete und Hütten stehen weiter darauf. Mit „Heute“, „Rückgängig“ und beim Versetzen liegt alles wieder da. Gerechnet wird zwischen den Bildern in Schritten von wenigen Millisekunden (`rechneS`, `schneideS`, `HAEPPCHEN.ms(5)`), nur wenn sich dort etwas geändert hat; `BELAGWEG.jetzt()` rechnet am Stück (Tests, „Heute“), das letzte Ergebnis bleibt liegen. Test: `planer_3d` in allen drei Gärten, `planer_belag_weg.test.mjs`.
- **Ton der Steine** (`ton`, 1 = üblich, aus dem Foto gegen die Straße gemessen): Im Schatten beleuchtet nur der Himmel, dann käme ein Hof blau heraus. `GRUND.stein` nimmt nur, was höchstens ein Viertel mehr Grün oder Blau als Rot hat, und gilt auch beim Lesen gespeicherter Gärten.
- **Zwei Flächen übereinander** (Parkplatz auf einem Kiesweg) flackerten: `REIHE` in `belag_rein.js` sagt, was oben liegt, steckt im Nachkommateil der Art (`aBe.z`, die Art ist `floor`), und `belag_stoff.js` rückt es im Shader nur in der Tiefe nach vorn. `polygonOffsetFactor` taugt dafür nicht, er hängt an der Neigung jedes einzelnen Dreiecks.

- **Straße.** `grund/bau/bau_strasse_glsl.js` (`STRASSENHAUT`) rechnet auf dem Asphalt einer Straße (ab 3 m Breite) Körnung, helle Fahrspuren, die Naht der zwei Bahnen, geflickte Stellen mit Teerfuge, vergossene Risse, Schmutz in der Rinne, ab und zu einen Kanaldeckel und einen Gully. Dafür sagt `BAUBODEN` in der Farbe jeder Ecke, wo auf der Straße sie liegt: Meter längs, Meter quer, halbe Breite. Kein Bild, kein neues Programm; `belag_stoff.js` und `bau_boden_stoff.js` nehmen denselben Text.

## Das Land ringsum

- **Rasen der Nachbarn.** `grund/welt/boden_bild.js` malt in das Bild des Bodens: Jede Fläche `rasen`, `wiese`, `weide` der Umgebung bekommt einen eigenen Ton, gemähter Rasen dazu Mähbahnen längs der längsten Seite, mal deutlich, mal kaum. Unter Bäumen, an Hauswänden und Hecken liegt ein dunkler Saum, zu jeder Stunde. Mit `SITE.bodenGemalt` gilt das auch dicht vor den Füßen (vorher verschwand Gemaltes beim Näherkommen).
- **Beispielgärten.** `tools/planer/beispiele.mjs` gibt jedem Nachbarn Rasen, einen oder zwei Obstbäume und ein paar Sträucher; das Haus im Süden des L-förmigen Gartens steht an einem Feldweg statt mitten in der Wiese.
- **Häuser der Nachbarn.** Was die Ämter „Gewerbe“ nennen und mehr als 11 m bis zur Traufe hat, ist kein Blechschuppen, sondern ein Bürohaus: Putz und Fensterreihen (`bau_look.js`). Der dunkle Fuß einer Hecke ist an den Enden so rund wie ihr Laub; bei einer drei Meter breiten standen sonst schwarze Ecken daneben (`bau_linie_teile.js`).
- **Bilder zum Beurteilen immer mit `&kaskade=an`.** Ohne Grafikkarte lässt die Seite die fernen Schatten weg, und alles hinter 16 m sieht flacher aus als am echten Laptop.

## Zu Fuß in einem fertig gelegten Garten

- **Wo man steht.** „Zu Fuß“ führte an den Platz, an dem vor dem Legen Rasen war: oft mitten in einen neuen Strauch. Jetzt fragt `gg/gg_ansicht.js` `GGAR.guterPlatz`: nie in Laub, Beet, Hecke oder Wasser, lieber auf Weg oder Platz, mit Sicht nach vorn und Raum für die Kamera hinter der Figur, so nah wie möglich am alten Platz und mit ähnlicher Blickrichtung. Der Platz liegt im Garten, nicht hinter seiner Hecke, und Hecken, Mauern und Bretterzäune über Augenhöhe zählen als Wand (`waende`: was den Gang aufhält, geplant oder von heute). Wer selbst irgendwohin gegangen ist, bleibt genau dort; „Hier stehen“ rückt nur aus dem Laub heraus.
- **Vogelblick nach dem Gehen.** Er sah den Platz immer von hinter dem Rücken an, neben dem Nachbarhaus also dessen Dach. Sind weniger als zwei Drittel der Sichtlinien frei, sucht `GGAR.freieSeite` eine Seite daneben oder schaut steiler; im engen Hof bis 64 Grad. Die Häuser der Nachbarn kennt `hindernisse` jetzt aus `SITE.haeuser`. Das hilft auch der Kamera, die ein Ding zeigt, und dem Flug nach unten.
- **Die Figur ist nie verdeckt.** Drei Schritte hinter der Figur stand die Kamera im dichten Garten oft im Strauch. `gg/gg_figur.js` lässt Laub und Äste zwischen Kamera und Figur zur Seite treten (`BAUMLICHT.BLICK`, `AST`), an den Rändern rahmen sie weiter das Bild. Beides ist an mit `<html data-figur="frei">`.

## Stauden aus der Nähe, auch auf schwachen Laptops

Auf der Stufe „schnell“ bestanden Stauden und Gräser nur aus drei Karten mit ihrem Bild. Einen Schritt davor war das ein Brei: Ähren standen wie Würste in der Luft, ihr Halm war dünner als ein Bildpunkt. Mit `<html data-stauden="nah">` bekommt auch „schnell“ bis 3 oder 4 Meter die echten Pflanzen (das grobe Modell, höchstens 30.000 Dreiecke statt 60.000; Netz und Programm sind ohnehin da). Auf den Karten ist ein Halm mindestens gut einen Bildpunkt breit (`halm` in `gb_staude_karte.js`), sonst schweben etwa beim Chinaschilf die Blüten. Nah und fern messen jetzt beide bis zum Fuß der Pflanze: vorher fiel eine hohe Ähre dicht vor den Augen durch beide hindurch, sobald das nahe Netz voll war.

## Am Abend

`grund/welt/abendlicht.js`, die Zahlen dazu in `abendlicht_rein.js`. Drei Dinge fielen auf, wenn man die Uhr auf 22 Uhr stellt oder „Lampenabend“ wählt:

- **Das Licht der Fenster hörte an der Scheibe auf.** Jetzt fällt es auf Terrasse und Rasen, und die Lampe neben der Haustür beleuchtet Wand, Stufen und Weg; das Vordach wirft seinen Schatten. Das ist kein Licht für den Rechner: ein Bild, das mit dem Boden dahinter malgenommen wird, wie am Bungalow des anderen Gartens (`FENSTERLICHT`). Ein Netz je Haus, es geht beim Verschieben und Wegnehmen mit, dazu eines für alle Nachbarn bis 160 m. Woher das Licht kommt, sagt das Haus selbst (`daten.lichter` in `bau_haus.js`: welche Öffnung leuchtet, wie hoch, wo die Lampe hängt, wie weit Wand und Vordach reichen).
- **Graues war königsblau.** Schieferdach, Pflaster und Straße nahmen das ganze Blau des Himmels, die Straße sah aus wie ein Bach. Ein Teil davon wird zurückgenommen (`farbe`), der Himmel selbst bleibt.
- **Kronen leuchteten.** Im Laub wird das Licht der Sonne von Blatt zu Blatt weitergegeben (`BAUMLICHT`); ohne Sonne gibt es nichts weiterzugeben. Jetzt sind sie abends dunkler als der Rasen, wie in Wirklichkeit.

Am Tag, bei Regen und bei tiefer Sonne ändert sich nichts. Gezeichnete Gärten haben noch keine eigenen Lampen: Das gehört in die gemeinsame Vorlagenliste (F5).

## Jahreszeit und Licht

Das Fenster hinter Tag und Uhrzeit oben in der Leiste (`gg/gg_jahrtag.js`, gemalt von `gg_jahrtag_rein.js`) hatte vier Knöpfe für das Jahr, vier für den Tag und eine Uhr. Jetzt liegen dort das Jahr und der Tag selbst: ein Baum durch seine zwölf Monate, der Himmel von Mitternacht bis Mitternacht mit der Sonne auf ihrem Weg.

- **Man zieht, der Garten geht mit.** Licht, Himmel und Bäume sofort, die Beete so schnell, wie sie gebaut sind: `GB3D.saison()` macht die der neuen Woche zwischen den Bildern fertig, während die alten stehen, und tauscht sie dann (vorher hielt der Wechsel die Seite eine Sekunde auf). Solange man zieht, tritt das Fenster zurück, und nur der Streifen bleibt.
- **Ein Klick auf „Herbst“ oder „Abend“** führt zum schönsten Tag oder zur besten Stunde davon. Das Bild blendet erst über, wenn der Garten fertig ist. Im Planer sagt `SITE.jahreszeiten`, welche Tage das sind (1. Mai: die Obstbäume blühen, 18. Oktober: goldenes Laub).
- **Daneben steht, was gerade blüht,** aus den Pflanzen dieses Gartens, und von wann bis wann die Sonne scheint. Nichts Neues im Garten: keine Behauptung.
- **Fünf Stimmungen** darunter haben ein eigenes Wetter oder Licht (Nebel, Nach Regen, Abendlicht, Lampen, Schnee). „Sommermittag“ und „Herbst“ sind Stellen auf den Streifen.
- **In beiden Gärten:** Das Fenster gilt, wo `data-look="ruhig"` steht, seit V64 also auch in Falkos Garten. Dort führt eine kleine Uhr neben der Stunde zur genauen Uhr mit dem Wetter des Spiels; wo `SITE.nurGarten` steht, fehlt sie. Mit `?look=alt` zeigt Falkos Garten das alte Fenster.
- **Am Handy** ist es so breit wie die Leiste. Neben den kleinen Wörtern trifft der Finger auch, Meldungen kommen darunter statt darauf, und die erste Karte eines neuen Gartens wartet, bis es zu ist.

Test: `planer_jahrtag` (Ziehen, Klicken, Tasten, zu Fuß), dazu in Falkos Garten `garten_sonne`, `garten_klar`, `natur_stimmung`. Wer in einem Test die Jahreszeit wechselt, wartet auf `GB3D.saisonLaeuft`, nicht nur auf `GBKARTEN.gehalten`.

## Grenze im Vogelblick

`grund/welt/grenzlinie.js` legt die Grenze als feine Strichlinie auf den Boden, in Farbe und Takt wie im Plan. Sie ist von überall gleich breit und nur im Vogelblick des Gartenmodus zu sehen, nicht zu Fuß, nicht in „Genießen“ und nicht auf Fotos oder im gedruckten Gartenplan (`GAME.shot` lässt sie weg; für ein Bild mit Linie also `page.screenshot`). Ihr Programm entsteht erst nach dem ersten Bild, denn dort sind nur 57 erlaubt (`planer_tempo`).

## Mauern aus Beton

`ln_beton` (`gbau/gb_linie_bild.js`) ist das Foto des Außenputzes in Betongrau, fast ohne Relief und ohne Verschmutzung. Das Foto `concrete` ist ein alter fleckiger Boden, und `grime` zieht auf Wänden entlang einer Achse schräge Schlieren: beides zusammen sah aus wie Marmor. Die Winkelsteine der Stützmauer stoßen aneinander; ihre um 6 mm gebrochenen Kanten sind etwas dunkler und geben die Fuge. Echte Lücken von 3 mm zerfielen aus der Ferne in schwarze Striche.

## Trockenmauern am Hang

Eine Mauer nahm in jedem Punkt die Höhe des Bodens an und hing über einer Mulde durch wie ein Tuch, zum Beispiel wo eine ebene Spielwiese in den Hang gegraben ist. Zwei Fälle:

- **Mauern von heute** (aus dem Paket) standen vor dem Graben da. Ihre Krone bleibt, wo sie war, und ihr Fuß reicht bis auf den neuen Boden (`BAUFEST.baue({ vorher })`: das Land vor jeder Form, `bau_linie.js` `auf`, `mauerkoerper`). Wird der Boden davor höher, gehen sie wie bisher mit. Was Spaziergänger aufhält, bleibt ebenso hoch (`formen_mit.js` `halt`).
- **Gezeichnete Mauern** laufen mit `SITE.kroneRuhig` wie an der Maurerschnur (`GBFORM.ruhig`): gerade von Schulter zu Schulter, höchstens 6,5 m weit und 50 cm über dem Boden. Der Fuß bleibt auf dem Boden, die Lagen dazwischen gehen mit, und was in den Fugen wächst, auch (`gb_3d.js` `krone`).

## Schatten im Luftbild

Die Fotos der Länder entstehen oft im März bei tiefer Sonne: Häuser und kahle Bäume werfen darauf lange, fast schwarze Schatten, und die Sonne im Garten wirft dazu ihre eigenen. `LUFTREIN.schatten` hellt darum auf, was dunkler ist als die Mitte des Bildes, als letzter Schritt nach `dunst`, `winter` und `sommer`: je dunkler, desto mehr, höchstens vierfach, nie über die Mitte hinaus. Schatten ist auf Fotos blau; was wächst, wird dabei grün, Stein und Dächer bleiben grau. Rund 50 ms für 1.600 × 1.600 Bildpunkte, in denselben Häppchen wie `sommer`. Von nah rechnet zusätzlich `nahfoto_glsl.js`.

## Karten der eigenen Häuser im Regal „Heute“

Jedes Haus des Pakets zeigt auf seiner Karte sich selbst: den Ausschnitt aus dem Luftbild mit seinem Umriss, ohne Foto den Ausschnitt aus dem kleinen gezeichneten Plan (`LUFTWELT.umriss(id)`, `GGLUFT.ausschnitt(r, id)`). Vorher stand dort für jedes Haus dasselbe Strichzeichen.

## Der Plan von oben

- **Am Hang genau.** Der Plan schaut senkrecht hinunter, aber durch eine Kamera: Was einen Meter höher liegt, rückt im Bild ein Stück nach außen. Umrisse, Namen und Höhenlinien standen auf Höhe 0 und lagen am Hang bis zu 65 cm neben dem, was sie meinen, und ein Klick traf daneben. Mit `SITE.planAufGrund` steht jeder Punkt auf dem Boden, wie er dort ist, und der Zeiger trifft ihn (`world/siteplan.js`). Für alle, die in den Plan zeichnen: `pr(x, y, z)` zählt z ab dem Boden, `pr.flach` ab Höhe 0 (jede Höhenlinie hat ihre eigene). Ein Bild über dem Plan (Sonne, Zonen, Regen, Luftbild) legt `pr.auflage` perspektivisch auf die Ebene, die dem Boden des Gartens am nächsten kommt (`world/plan_grund.js`); weit draußen, wo das Land anders fällt, liegt es daneben. Von dieser Ebene zählt auch die Kamera ihre Höhe (`SITEPLAN.unten`, `game/camera.js`): Am oberen Ende eines Hangs stand sie sonst näher am Boden, der Maßstab stimmte nicht, und beim Ziehen und am Rad rutschte der Garten unter dem Zeiger weg. Ein neues Modul in `world/` nimmt der Bau des Planers nur mit, wenn es in `viz3/planer/naht.py` unter `BLEIBT` steht.
- **Ruhige Linien.** Jedes Teil hatte einen gestrichelten Umriss, jeder Rand also zwei. Im ruhigen Plan (`data-look="ruhig"`) zeigt sich der Garten selbst: Umrisse sind fein und blass, geformtes Gelände hat keinen. Was unter dem Zeiger liegt, bekommt Umriss und Namen (`GBAU.ueber`), denn das nähme ein Klick. Gewähltes und Dinge mit Hinweis bleiben kräftig.
- **Höhenlinien** enden einen halben Meter vor einem Haus und laufen dahinter weiter (`FORMENLINIEN.ohneDach`).

## Was im Plan steht

Das Fenster „Plan & Listen“ nannte die Teile in der Reihenfolge, in der sie entstanden: Ein ganzer Garten begann mit sechsmal „Ebene Fläche mit …“, jeder zweite Name war abgeschnitten, und die Bäume fehlten. `GGTEILE.gruppen` (`gg/gg_teile.js`, rein) ordnet sie nach dem, was sie sind: Bauten, Sitzplätze und Spiel, Wege, Beete und Rasen, Bäume und Sträucher, Wasser, Zäune, Licht und Kleines, was für Tiere da ist, Technik und zuletzt das geformte Gelände. In jeder Gruppe steht das Größte oben und Gleiches in einer Zeile („Weg ohne Stufen 4 ×“): Der erste Klick zeigt das erste, jeder weitere das nächste („2 von 4“). Neben jeder Gruppe und unter jedem Namen steht, was es kostet (dieselbe Rechnung wie die Summe oben, `GBLISTE.summe`), bei einem Baum, wie hoch er wird. Was keinen Preis hat, bekommt keinen.

Die kleine Leiste an einem gewählten Ding (Drehen, Kopie, Löschen, Mehr) liegt nicht mehr auf den Karten der Schnellleiste und erscheint nicht, solange das Ding unter dem Bildrand liegt.

## Der Gartenplan zum Ausdrucken

„Plan & Listen“, „Gartenplan drucken“. Mit `data-look="ruhig"` gibt `gg/gg_gartenplan.js` den Klick an `gg/gg_papier.js` weiter; ohne kommt das bisherige Dokument. Das Fenster geht sofort auf und zählt die Bilder, danach stehen dort Blätter in A4. Ein leerer Garten hat vier: Titel, Plan von heute, „Das Grundstück“ und eine Zeichnung zum Einzeichnen; der Knopf ist deshalb auch dort an.

- **Reihenfolge.** Titel (der Garten aus der Luft, was entsteht, was es kostet), Plan in Farbe von oben, Bilder zu Fuß, Zeichnung zum Bauen, dann Tabellen: Bauten und Wege mit Maßen, Bäume und Sträucher, Stauden mit Blühkalender, jedes Beet mit seiner Mischung, Material nach Händlern, Jahre, Hinweise. Eine Nummer gilt für eine Sorte, im Plan, in der Zeichnung und in jeder Tabelle.
- **Maßstab.** Die Zeichnung steht nur in 1:50, 1:100, 1:200, 1:500 oder 1:1000, der Balken darüber ist nachmessbar (`GGPAPIERPLAN.balken`). Bis 1:100 auf einem Blatt; ein langer, schmaler Garten in zwei Teilen in 1:100, nebeneinander, wo sie passen; sonst 1:200 auf einem oder bis zu zwölf Blättern. Gibt es unter mehreren Teilen welche, in denen nichts zu bauen ist (`dicht`: Wiese, Hecken und einzelne Bäume zählen nicht), fallen sie weg, und zuerst kommt der ganze Garten auf einem Blatt; jede Nummer steht dann dort, wo man sie lesen kann. Geschnitten wird dort, wo wenig durchgeschnitten wird (`naht`, `schnitte`), am liebsten durchs Haus. Der Plan in Farbe ist zum Ansehen und darf auch 1:150 oder 1:300 haben; ist die Legende im Weg, bleiben unter ihm nur die Namen der Nummern (`plan.wo: 'knapp'`).
- **Von oben ohne Verzerrung.** Die Kamera steht sehr weit weg und sieht zwei Grad (`oben`). Bilder entstehen in Kacheln, die sich überlappen, sonst sieht man Nähte (`UEBER`).
- **Bilder zu Fuß.** `orte` fragt den Rundgang nach den schönsten Plätzen und Beeten und lässt weg, was vor allem Hauswand zeigt (`eigen`: Anteil Garten und Wand im Bild) oder denselben Winkel noch einmal. `ruhe` wartet, bis die Pflanzenbilder der Woche da sind (`GBSTAUDE.fertig`), sonst sind Hochbeete leer. Tag, Uhrzeit, Wetter und Blick sind danach wie vorher. Papier ist dunkler als ein Bildschirm: Jedes Bild wird etwas heller, ein dunkles (Schatten, Abend) mehr (`hell`).
- **Umbruch.** Bilder und Zeichnungen haben eigene Blätter. Tabellen sind ein langer Streifen, den `umbruch` im Fenster in Blätter schneidet: Kopfzeile wiederholt, nie eine Zeile allein, eine Überschrift bleibt bei dem, was folgt.
- **Was vom Grundstück kommt,** reicht `grund/welt/papier_ort.js` herein (`GGPAPIER.mit`): Pflaster, Wege, Hecken und Mauern von heute, Höhenlinien, Quellen. Name und Bauamt stehen in `SITE.titel` und `SITE.bauamt`.
- **Abstecken.** Nach „So entsteht der Garten“ stehen die Pflöcke mit ihren zwei Längen, als Zeichnung und als Liste, dazu ein Code fürs Handy: `docs/planer/absteckplan.md`.
- **Einkaufen.** Die Mengen sind die von `gbau/gb_einkauf.js`; dazu kommen die Längen der Hölzer. Einzeln gesetzte Kräuter (Waldgarten) sind keine Sträucher: eigene Tabelle, eigene Zeile. Was schon gebaut oder gepflanzt ist, steht im Plan, aber nicht auf der Liste.
- **Prüfen.** `planer_papier` (Fenster, Blätter, Maßstab mit dem Lineal, PDF, Hang), `planer_papier.test.mjs` (Maßstäbe, Schnitte, Summen). Ansehen ohne Drucker: `GGPAPIER.html()` gibt das Dokument ohne Bilder. Ein einzelnes Blatt druckt der Knopf „Nur dieses Blatt drucken“ darauf (`BLATT.drucker`); die anderen kommen zurück, sobald jemand das Fenster wieder berührt, nicht schon am Ende des Drucks: Ein Handy setzt die Seiten neu, solange sein Druckfenster offen ist.

### Das Blatt „Das Grundstück“

Eine Seite zum Mitnehmen: das Grundstück, wie es heute ist. Für den Garten selbst, für den Gärtner, für das Bauamt. Es steht in der Mappe zwischen den Bildern und der Zeichnung zum Bauen und gehört zu ihr (kein eigener Schalter). Gerechnet wird erst beim Drucken: `grund/karte/lage_blatt.js` trägt alles zusammen, `gg/gg_papier_grund.js` setzt es.

- **Karte.** So groß wie möglich: Drei Anordnungen werden durchgerechnet (Text daneben, darunter oder beides), die mit dem größten Maßstab gewinnt. Ein Millimeter der Zeichnung ist einer auf dem Papier, die Länge jeder Seite steht daran. Zuerst stehen die Zeichen fest, die nicht weichen können (Türen), dann die Längen, dann Namen, Bäume, Höhen; kein Wort liegt auf einem anderen, was keinen Platz hat, fehlt.
- **Schrift.** Gesetzt wird ohne Browser, mit den Breiten der eigenen Schrift. Kann ein Rechner sie nicht laden, nimmt er eine andere, oft breitere: Dann werden die Worte so weit kleiner, bis alles auf dem Blatt steht (`GGPAPIERGRUND.passe`, geprüft mit DejaVu Sans: 44 von 44 Blättern liefen vorher unten heraus, jetzt keins). Die Karte bleibt im Maßstab.
- **Zeichenerklärung.** Nur was auf dieser Karte ist (`LAGEWORTE.legende`), gezeichnet wie dort. Darunter die Zeichen für das, was keine Karte weiß: Wasser, Strom, Leitungen, Tor. Die trägt man mit dem Stift ein.
- **Sonne** (`lage_sonne.js`): Stunden an einem klaren Tag um den 20. Mai, alle Viertelstunden ein Blick von jeder Stelle zur Sonne, mit Dächern, Gelände, Hecken und Kronen bis 60 m ringsum. Kronen gelten als belaubt. Ein Wald ohne einzelne Bäume in den Daten zählt als offen.
- **Zufahrt** (`lage_zugang.js`): von allen Wegen von der Straße in den Garten der, dessen engste Stelle am weitesten ist. Breiten der Maschinen: Minibagger 1,1 t 75 bis 99 cm, 1,8 t 99 bis 130 cm, 2,6 bis 4 t 140 bis 170 cm, Radlader 3,5 bis 5 t 150 bis 190 cm (Mietliste ehtbau.de, „Bagger und Radlader“, gelesen 1.1.2027), Lastwagen 2,55 m ohne Spiegel (§ 32 StVZO). Daraus die Stufen: unter 0,8 m nur die Schubkarre, bis 1,1 m der kleinste Bagger, bis 1,8 m ein Minibagger, bis 3 m auch ein kleiner Radlader, darüber ein Lastwagen. Tore kennt keine Karte, deshalb „eng ist höchstens das Tor“.
- **Regeln.** Abstände mit ihrem Paragrafen, immer als Hinweis. Was noch niemand ganz am Gesetzestext geprüft hat, trägt einen Stern, erklärt wird er einmal. „Vorher fragen“ nennt die Ämter; was eine amtliche Karte schon beantwortet hat, steht mit Namen da oder als „schon nachgesehen“.
- **Tempo.** Rechnen in Node: 743 m² 0,4 s, 2.442 m² 0,5 s, 18.235 m² 1,2 s (vorher 5,1 s: Die Zufahrt sucht jetzt je acht mal acht Zellen nur unter den Kanten, die dort die nächsten sein können; auf 57 Grundstücken dasselbe Ergebnis).
- **Prüfen.** `planer_grundblatt.test.mjs` (Inhalt, Karte, Englisch, ohne Browser), `planer_grundblatt` (44 Blätter im Browser, beide Sprachen: nichts abgeschnitten, Breiten wie gerechnet), dazu `planer_papier`.

## Handy

Der Gartenmodus war für Maus, Rad und Tasten gebaut: Am Handy setzte und wählte ein Tipp im Vogelblick und zu Fuß nichts, und die Hinweise sprachen von „Klick“, „R“ und „Esc“. Zwei Dinge schalten um: das Wort `data-finger="an"` an `<html>` (nur der Planer hat es) und ein Gerät, das nur Finger kennt (`(hover: none) and (pointer: coarse)`). Dann ist `GGFINGER.an()` wahr (`gg/gg_finger.js`), und der Gartenmodus startet auch dort von selbst. Alles, was keine Hinweise des Gartens sind (Fenster, Titel, die Seiten davor), liest `sprache/finger.js` für Finger; was am Handy sonst noch auffiel: `pruefer.md`, „Am Handy“.

- **Hinweise.** Die Module schreiben weiter für die Maus. `GGFINGER.lies(text)` macht daraus Worte für Finger und Knöpfe, die die Taste drücken („Gartenlaube · Tippen setzt [Drehen] [×]“). In „So geht es“ hat eine Zeile neben `wie` ein `finger`; was nur Tasten können, fällt weg. Wer einen neuen Hinweis schreibt: Teile mit „ · “ trennen, eine Taste je Teil. `planer_finger.test.mjs` findet Hinweise, in denen ein Wort für die Maus stehen bleibt.
- **Antippen** ist der Klick: setzen, wählen, daneben tippen hebt die Auswahl auf. Gezogen wird nur, was schon gewählt ist (oder eben gesetzt wurde), sonst verschöbe jeder Blick etwas. Zu Fuß steht die Vorschau dort, wo man hinschaut, und ein Tipp irgendwo setzt sie. Der Ring zum Drehen ist mindestens 56 Bildpunkte weit, damit sein Knopf nicht auf dem Ding liegt.
- **Blick.** Ein Finger dreht, zwei schieben, zoomen und drehen: Der Boden unter beiden bleibt unter ihnen (`gg_ansicht.js`). Kommt der zweite Finger, endet das Ziehen des ersten, und sein Loslassen ist kein Tipp (`GGFINGER.mehr`, `beiZwei`).
- **Fenster.** Bibliothek über die ganze Breite, sie klappt zu, sobald etwas in der Hand ist. Eigenschaften als Blatt unten; was gewählt ist und darunter läge, gleitet ins Freie (`freiMachen`). Werkzeuge in einer Spalte, Schnellleiste nur Bilder. Die Leiste oben lässt nacheinander weg, was sonst abgeschnitten wäre (Stufen `e11` bis `e13`).
- **Prüfen.** `new_context(viewport 390 × 780, is_mobile, has_touch)`, ein Finger mit `page.touchscreen.tap`, Ziehen und zwei Finger mit `Input.dispatchTouchEvent` über CDP.

## Fenster „Vorschläge für dein Grundstück“

`entwurf/entwurf_fenster.js` hat eigene feste Farben und die Schrift des Systems. Im Planer gelten Schrift und Farbnamen der übrigen Fenster (`ruhig.css`, `.entw`), hell und dunkel. Am Handy stehen die Wünsche zuerst, dann die Gärten, dann was das Grundstück sagt; ein geöffneter Garten beginnt oben, „Alle Vorschläge“ führt an die alte Stelle zurück.

## Was an gemeinsamen Modulen anders ist

> **Seit V64 (30.12.2026, Straßen-Chat)** gilt das meiste davon auch in Falkos Garten: `data-look="ruhig"` und `data-figur="frei"` setzt dort `boot/geraet.js`, nahe Stauden sind überall an (`gb_staude.js` `NAHAUF`). Aus sind dort nur noch `SITE.kroneRuhig` und `SITE.planAufGrund`.

| Modul | Änderung | im anderen Garten |
|---|---|---|
| `gbau/gb_modus.js` | Dinge ohne eigene Planfarbe bekommen `#8fbf6a` (vorher `fill="undefined"`, also schwarz) | gleich, nur dieser Fehler ist weg; nichts einzuschalten |
| `grund/tempo/fein.js`, `hoch.js` | ein Foto, das noch wartet, ist hell statt schwarz | läuft dort noch nicht |
| `shell/css/ruhig.css` | ruhige Beschriftungen in den Fenstern des Gartenmodus, größere Namen in der Schnellleiste, breiteres Regal mit ganzen Sätzen, „Stimmt hier alles?“ als Karte mit Bild links | nichts, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_bibliothek.js`, `gg/gg_luftbild.js` | ein Ding von heute mit `art: 'haus'` bekommt den Ausschnitt auf seine Karte, wie bisher schon die Häuser der Nachbarn | gleich: dort gibt es im eigenen Garten kein solches Ding |
| `grund/bau/bau_linie_teile.js` | die Stirnseiten einer Hecke von fern haben eigene Ecken, das Laub liegt dort quer statt in die Breite gezogen; Beton aus dem Putzfoto, ruhigere Ziegel | läuft dort noch nicht |
| `gbau/gb_linie_bild.js` | neuer Stoff `ln_beton`; `holzig` nimmt als dritten Wert die Verschmutzung | gleich: ohne den Wert wie bisher, `ln_beton` holt dort niemand |
| `grund/formen/formen_mauer.js` | Stützmauer aus Beton: Winkelsteine ohne Lücke, die gebrochene Kante ist die Fuge | läuft dort noch nicht |
| `grund/bau/bau_boden.js`, `bau_boden_gitter.js` | `H.gitter`: worauf etwas liegt, kann ein fremdes Netz sein (`BAUGITTER.fremd`) | ohne den Wert wie bisher |
| `grund/formen/formen_rein.js`, `grund/welt/gelaende.js` | geben zusätzlich `fein` und `raster` heraus | liest dort niemand |
| `grund/welt/luftbild_rein.js`, `luftboden.js` | `LUFTREIN.mittel` und `schatten`: der Schatten im Luftbild wird heller | läuft dort noch nicht |
| `grund/ablage/ablage_riss.js`, `gaerten_stil.js`, `grund/karte/karte.js` | der Plan läuft am Rand des bekannten Landes aus; Farben aus den Namen der Seite statt fester Werte, darum hell und dunkel | läuft dort noch nicht |
| `grund/welt/belag*.js`, `grenzlinie*.js` | neu, siehe oben | laden dort nicht. Die Grenzlinie kennt keinen Ort (sie fragt `GBLAGE.garten` und `KERN.terrain`) und braucht nur einen Platz in der Ladefolge nach `gg/gg_ansicht.js`; `NACHHER` kommt aus `grund/tempo/hoch.js` |
| `garden/env.js` | `SITE.bodenGemalt`: Das gemalte Bild des Bodens liegt auch von nah auf dem Gras | ohne den Wert wie bisher, die Zeile kommt dann gar nicht erst ins Programm des Bodens |
| `garden/boden_rein.js`, `garden/boden_echt.js`, `garden/env.js` | `SITE.wieseHoch` (true oder wie stark): Was nicht gemäht wird, ist auch von oben zu erkennen. Die Karte des Bodens weiß, wo Blumenwiese und Heuwiese liegen (hoch und trocken) und wo gemäht ist, und eine Zeile im Programm des Bodens macht das Hohe heller und gelber. Dazu reicht die Karte über das ganze Grundstück, wenn es länger als 94 m ist | ohne den Wert wie bisher: kein Eintrag in der Karte, die Zeile kommt nicht ins Programm, der Kasten bleibt 100 × 100 m |
| `grund/bau/bau_strasse_glsl.js`, `bau_boden.js`, `bau_boden_stoff.js` | die Haut der Straße; die Farbe einer Ecke auf der Straße heißt dort Ort statt Ton | läuft dort noch nicht |
| `grund/bau/bau_look.js`, `bau_linie_teile.js`, `grund/welt/boden_bild.js` | hohe Gewerbebauten sind Bürohäuser; runder Heckenfuß; Rasen der Nachbarn und dunkler Fuß im gemalten Boden | läuft dort noch nicht |
| `gg/gg_finger.js` | neu, siehe „Handy“ | aus, bis `<html>` dort `data-finger="an"` bekommt; dazu `data-look="ruhig"` für die Fenster |
| `gg/gg_griff.js`, `gg_szenen.js`, `gg_ansicht.js`, `gg_bestand.js`, `gg_rahmen.js`, `gg_bibliothek.js`, `gg_nur.js`, `gg_geniessen.js`, `gg_zeichnen.js` | fragen `GGFINGER`; `ring(…, min)` in `gg_griff_rein.js` | gleich, solange `GGFINGER.an()` falsch ist |
| `gbau/gb_modus.js` | „3.700 € gekauft“ mit Tausenderpunkt wie auf den Karten | auch dort; nichts einzuschalten |
| `entwurf/entwurf_fenster.js`, `entwurf_guete.js` | ein geöffneter Garten beginnt auch am Handy oben; „Ohne Weg“ nennt jeden Ort einmal | auch dort; nichts einzuschalten |
| `gbau/gb_3d.js`, `gb_form.js`, `gb_linie_mauer.js`, `gb_bau.js`, `gb_wiese_3d.js` | die Krone einer gezeichneten Mauer überbrückt Mulden (`krone`, `ruhig`, `foot.achse`) | wie bisher, bis `SITE.kroneRuhig` dort gesetzt ist |
| `grund/bau/bau_schicht.js`, `bau_linie.js`, `bau_linie_teile.js`, `grund/welt/haeuser.js`, `grund/formen/formen_mit.js` | eine Mauer von heute behält ihre Krone, wenn davor abgegraben wird (`BAUFEST.baue({ vorher })`) | läuft dort noch nicht; ohne `vorher` wie bisher |
| `gg/gg_teile.js`, `gg/gg_rahmen.js` | neu: „Im Plan“ nach Gruppen, Gleiches in einer Zeile | wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `world/siteplan.js`, `world/plan_grund.js`, `game/camera.js`, `gg/gg_masse.js`, `gg_sonne.js`, `gg_zonen.js`, `gg_luftbild.js` | der Plan am Hang: Umrisse und Zeiger auf dem Boden, die Kamera hält Abstand zum Hang; `SITEPLAN.pr`, `.treffer`, `.unten` | wie bisher auf Höhe 0, bis `SITE.planAufGrund` dort gesetzt ist |
| `gbau/gb_modus.js`, `gg/gg_masse.js` | im Plan zeigt sich, was unter dem Zeiger liegt; blasse Umrisse (`ruhig.css`) | wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_bibliothek.js`, `shell/css/ruhig.css` | eine Pflanze nennt im Regal Höhe und Licht auf zwei Zeilen; lange Namen und Hinweise ganz statt mit drei Punkten | wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_bibliothek.js`, `shell/css/ruhig.css` | „Fertige Ecken“: Die gewählte Karte bleibt unter dem Zeiger, wenn darüber ihre Erklärung aufgeht (`inSicht`); die Erklärung ist kürzer | wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_bibliothek.js`, `shell/css/gg_szenen.css` | „Fertige Ecken“ sagen im leeren Garten nur einmal, was zu tun ist; die Überschrift einer Gruppe läuft unter die Erklärung statt darüber | auch dort; nichts einzuschalten |
| `gg/gg_amding.js` | die Leiste am gewählten Ding bleibt über der Schnellleiste | auch dort; nichts einzuschalten |
| `gbau/gb_staude.js`, `gb_staude_karte.js`, `gb_staude_werk.js` | echte Pflanzen vor den Füßen auch auf „schnell“, Halme mindestens einen Bildpunkt breit | wie bisher, bis `<html>` dort `data-stauden="nah"` bekommt. Für beide gleich: eine Karte weicht nach der Entfernung zum Fuß der Pflanze, nicht zum Bildpunkt |
| `gg/gg_ansicht.js`, `gg_ansicht_rein.js` | „Zu Fuß“ sucht einen freien Platz mit Aussicht (`guterPlatz`, `sicht`, `imLaub`), der Vogelblick danach eine freie Seite (`freieSeite`); `hindernisse` kennt Nachbarhäuser aus `SITE.haeuser` mit `nachbar` | wie bisher, bis `<html>` dort `data-figur="frei"` bekommt; ohne `SITE.haeuser` keine Nachbarhäuser |
| `gg/gg_figur.js` | neu: Laub und Äste zwischen Kamera und Figur treten zur Seite | aus, bis dasselbe Wort dort steht |
| `garden/baum_licht.js` | `BAUMLICHT.RUNDUM`: der Anteil des Lichts, den Blätter einander weitergeben | wie bisher: Der Wert ist 1, nur `abendlicht.js` senkt ihn |
| `grund/bau/bau_haus.js`, `bau_wand.js`, `bau_schicht.js` | `daten.lichter`, `userData.lichter`: wo abends Licht aus einem Haus fällt | liest dort niemand; Netze und Türen sind gleich |
| `grund/welt/abendlicht.js`, `abendlicht_rein.js` | neu, siehe „Am Abend“ | laden dort nicht. Sie kennen keinen Ort, brauchen aber Häuser aus einem Paket (`HAEUSER`) |
| `gg/gg_jahrtag.js`, `gg_jahrtag_rein.js`, `gg_sonne.js` (`inhalt`, `zieh`, `nachZeit`), `gg_stimmung.js` (`freieSonne`) | neu, siehe „Jahreszeit und Licht“ | auch dort, mit `data-look="ruhig"`; `?look=alt`: wie bisher |
| `gbau/gb_3d.js` (`saison`), `gb_karten.js` (`gehalten`) | die Beete einer anderen Woche entstehen neben den alten und lösen sie ab | ruft nur das neue Fenster; der Wechsel von selbst geht wie bisher |
| `gg/gg_rahmen.js` („Plan & Listen“) | „Gartenplan drucken“ ist auch im leeren Garten an | aus wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_gartenplan.js` | gibt den Klick auf „Gartenplan drucken“ an `GGPAPIER` weiter | wie bisher, bis `<html>` dort `data-look="ruhig"` bekommt |
| `gg/gg_papier.js`, `gg_papier_rein.js`, `gg_papier_plan.js`, `gg_papier_blatt.js` | neu, siehe „Der Gartenplan zum Ausdrucken“ | geladen, aber still bis zu demselben Wort. Sie kennen keinen Ort; Pflaster von heute, Höhenlinien und Quellen kann man über `GGPAPIER.mit` hereinreichen, ohne fehlen sie |
| `gg/gg_rundgang.js` | gibt `sonnen` heraus (wo die Sonne zu den Stunden des Rundgangs steht) | gleich |
| `gbau/gb_hinweis_rein.js` | „Mit Pfahl pflanzen …: Apfel, Quitte“ und „Wühlmauskorb …: Apfel, Quitte“ sind zwei Hinweise mit je eigenem Grund (vorher stand die Baumliste als Überschrift über beiden) | gleiche Berichtigung in der Hinweisliste |
| `gbau/gb_einkauf.js` | jede Holzzeile nennt ihre Längen (`laengen`); `viel`, `schwer`, `wofuer` sind von außen lesbar | gleich |
