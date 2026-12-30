# Fertigung: Stirnholzbretter so weit automatisch wie möglich (`natur-fertigung`, V25)

Falko, 23.12.2026, 5:44: „… wie können Stirnholzbretter möglichst automatisiert hergestellt werden. Dafür gibt es ja diese eine Fräse, die ich mal rausgesucht habe, die bei Einlegen
von einem Stirnholzrohling die Saftrille, die Schweizer Kante und auch das Planfräsen übernimmt … oder noch weiter automatisiert … Das natürlich trennen von der Gartenpflege.“

Falko, 23.12.2026, 20:33 (V27c): Die dargestellte Fräse soll in Aufbau, Funktionen und Arbeitsweise eine echte Portalfräse für die Werkbank mit automatischem Werkzeugwechsler nachstellen. „Was sie bei uns machen würde: Planfräsen,
Saftrille, Schweizer Kante und Anfasen, mit automatischem Werkzeugwechsel. Wenden, Schleifen und Ölen bleibt Handarbeit … Einfacher ist ein fester Anschlag in der Ecke, und ihr tippt die Brettmaße ein.“

Falko, 23.12.2026, 22:08 (V28): „Also wir kaufen aus dem Baumarkt Leimholzplatten, zum Beispiel 1,8 cm dick aus Eiche … 40 cm breit und 80 cm lang … 14 ungefähr … aufeinander kleben … trocknen … zu zweit … hochkant [in die] Blockbandsäge … quasi wie Brotscheiben … bei den mittleren … 3,3 cm …
Das sind dann die Rohlinge, die dann später in die Fräse reinkommen … Ich möchte nämlich, dass das … in der Fertigungssimulation nachstellen kannst. Das mit allen unseren Brettgrößen. Das Räuchern, das machen wir übrigens mit Ammoniaklösung bzw. Salmiakgeist in einer Box.“ Angeklickt um 22:22: geräuchert werden
fertig geschliffene Bretter, über Nacht bis einen Tag; die Seiten besäumt heute die Kreissäge, „soll künftig die Fräse machen“; der Block trocknet vier Stunden.

Eingang: „Garten planen“ → Werkzeuge → **Fertigung**. Zu Fuß: vor der Fräse „Der Fräse zusehen“, vor der offenen Seite der Werkstatt „Fertigung planen“.

## V28: so werden die Bretter wirklich gemacht

- **Der Block** (`fert/fert_block.js`, FBLOCK): Aus Länge, Breite und Dicke eines Bretts folgt, wie die Platten liegen, und es kommt genau heraus, was Falko macht: Mittel 14 Platten 40 × 80 cm, Groß 17 Platten 50 × 80 cm, Klein 17 Platten 20 × 80 cm (hier laufen die Platten quer). Oben 1 cm weg, dann alle
  2,8 / 3,3 / 3,8 cm eine Scheibe, 2 mm Sägeschnitt, in zwei Durchgängen (V29, siehe dort): 23, 20 und 17 Rohlinge, 34, 56 und 86 kg. Ein Brett bleibt nicht so breit wie die Platte: Rundum geht mindestens 1 mm weg, aus 40 cm werden 39,8.
- **Vom Block zum Brett zuschauen** (`gg/gg_fertigung_block.js`, GGFBLOCK): An der Blockbandsäge, wo sie steht (V29), werden für diese Zeit Leimtisch, Stapel und Räucherkiste aufgebaut, nichts davon kommt in den Entwurf. Fünf Kapitel mit einem Klick: Leimen, Sägen, Fräsen (die Portalfräse nimmt einen der Rohlinge und gibt
  die Geschichte danach zurück), Räuchern, Ölen. Man sieht den Leim aus den Fugen quellen, die Säge Scheibe für Scheibe tiefer gehen, den Stapel wachsen, das Holz über Nacht dunkel werden.
- **V29, die Säge, wie sie ist** (Falko, 24.12., 9:29: „… die bleibt dort stehen, an der Stelle, wo sie in der Werkstatt geplant ist. Und daneben muss dann eben alles aufgebaut werden.“): Die kleine elektrische Säge mit einem einzigen Stück Schiene, 1,5 m, auf Betonsteinen
  (`werk/mod_saege_klein.js`, KSAEGE; Maße in `KSAEGE.M`, aus der Anleitung oder als angenommen bezeichnet). Solange man zusieht, steht eine bewegliche Kopie genau an ihrem Platz, die stehende tritt beiseite; was der Entwurf dort hat, auch (`raum`). Alles rechnet im Rahmen der Säge: x zum geparkten Kopf, +y zu dem, der zusieht.
  - *Zwei Durchgänge* (`FBLOCK.plan`: `n1`, `halb`, `BAND`): Das Band kommt höchstens 40 cm über die Schiene (angenommen, Falko: „ca. 38 cm“) und nicht unter 5 cm. Also steht der Block erst auf dem Boden zwischen den Schienen, die halbe Höhe wird gesägt; dann hinauf mit dem Band, den Rest herausheben,
    ein Brett auf die inneren Schenkel der L-Schienen, den Rest darauf, weiter. Klein 11 + 12, Mittel 10 + 10, Groß 8 + 9 Rohlinge, 10, 9 und 11 cm bleiben übrig. Ein Einheitentest hält fest, dass jeder Schnitt im Bereich des Bands liegt und kein weiterer ginge.
  - *Zu zweit* (`fert/fert_heben.js`, FHEBEN, zwei Wege `block` und `rest`): Der vordere rollt den Block auf dem Tisch zu sich auf die schmale Seite, beide fassen die unteren Kanten, gehen neben den Schienen her, kippen ihn auf und lassen ihn hinunter; die Hände rutschen dabei nach oben, über die Schienen. Quer zu den
    Schienen liegt die Dicke des Blocks (25 bis 31 cm): Breiter als 35 cm schneidet die Säge nicht.
  - *Zwei lange Zwingen* ziehen den Block an die Querstrebe am freien Ende der Schienen; gedreht wird außen, das andere Ende greift um den Block. Ihre Schienen liegen schräg über der Strebe und unter dem tiefsten Schnitt. Einer kniet am Ende und dreht beide (`ART.zwingen` in `gg/gg_hand_gesten.js`), der andere hält.
- **Beim Leimen verrutscht nichts** (Falko, 24.12., 10:09: „… dass beim Verleimen der Platten sich die Platten nicht seitlich verziehen bzw. verschieben“): Unter Druck schwimmen Platten auf dem nassen Leim. Deshalb liegt jede in der Ecke eines festen Anschlags (Siebdruckplatte hinten und an der Stirnseite), vor dem Pressen
  kommen vorn zwei Leisten dagegen, jede mit einem Keil gegen eine Stange der Presse gedrückt (`FMBLOCK.anschlag`, `leiste`, `klemme`, `HALT`; Schritt `ausrichten`). Erst dann kommt der Druck. Keine Nägel oder Stifte: Durch den ganzen Block läuft später das Sägeband.
- **V29a, gut gepresst** (Falko, 24.12., 11:30: „… dass sie natürlich gut aneinander gepresst werden, die Leimholzplatten … auf der Fläche gut verteilt … Mit möglichst einfachen, aber effizienten Mitteln, die auch praktisch sind“): ein Rahmen aus Baumarktware statt zehn Zwingen (`fert/fert_presse.js`, FPRESSE; Einheitentest).
  - *Warum:* Eine dünne Leiste biegt sich, die Zwingen drücken nur am Rand. Gerechnet (Balken auf nachgiebiger Unterlage, 41 × 41 Stellen) bekommen beim mittleren Block 72 % der äußersten Fuge weniger als 0,2 N/mm², die Mitte nichts. Der Leim verlangt bei Hartholz 0,3 bis 0,5.
  - *Der Rahmen:* unter und über dem Stapel eine Druckplatte von 63 mm (drei Lagen Multiplex, verleimt, mit Paketband abgeklebt), darauf zwei Längshölzer 10 × 8 cm, 22 % der Breite vom Rand, quer darüber fünf Balken 12 × 12 cm mit einem Schlitz an jedem Ende, darin zehn Gewindestangen M16 mit
    Stahlplatte und Mutter. Weil jeder Balken nur auf zwei Hölzern liegt, bekommt jedes genau das, was die Mutter auf seiner Seite zieht, egal wie sich der Balken biegt. So kommen überall 0,30 bis 0,54 N/mm² an (Klein 0,38 bis 0,48, Mittel 0,34 bis 0,51). Einer für alle drei Größen, nur die Längshölzer rücken.
  - *Merkregel:* so viele Newtonmeter je Mutter, wie die Platte Zentimeter breit ist (20, 40, 50). Das zieht mit 6,9 / 13,8 / 17,2 kN je Stange, im Mittel 0,43 N/mm² (F = M / (0,181 · d), nach einer veröffentlichten Tabelle: M16, 229 Nm, 79 kN). Stange, Balken und Holz unter dem Stahl bleiben unter der Hälfte bis drei
    Vierteln dessen, was sie tragen.
  - *Zu sehen* (Schritte `auflegen`, `ausrichten`, `pressen`, `loesen`; `rahmen()` in `gg/gg_fertigung_presse.js`): Platte, Hölzer, Balken vom Stapel daneben, Stangen von vorn und hinten in die Schlitze, Leisten und Keile, dann Mutter für Mutter von der Mitte nach außen, die erste mit eigener Hand am Schlüssel. Eine
    kleine Karte zeigt, wie sich der Druck in der Fuge füllt (`gg/gg_fertigung_druck.js`, GGFDRUCK). Vom ersten Leim bis zum Anziehen vergehen in der Geschichte rund neun Minuten, der Leim bleibt höchstens zehn offen: deshalb zu zweit.
  - *Falte „Pressen“:* die Druckbilder nebeneinander, sechs Schritte, Einkaufsliste rund 370 € (Baumarktpreise vom 24.12.2026, Längshölzer und Muttern geschätzt). Der Druck ist gerechnet, nicht gemessen; angenommen sind Eiche quer zur Faser mit 1000 N/mm² und der Reibwert der Muttern.
- **V29b, wie sie heute arbeiten, und wie es schneller geht** (Falko, 24.12., 12:15; Presse und Fräse sind Optionen, der Weg von heute ist der Standard):
  - *Die Schritte und ihre Wege* stehen für sich in `fert/fert_wege.js` (FWEGE), gerechnet wird in `fert/fert_ablauf.js`. Geschliffen wird in zwei Gängen, wie er es sagt: 120, wässern, dann 150, 240, 320 (Schritte `schleifen`, `waessern`, `fein`). Ein Weg mit `da: true` geht mit den Maschinen von heute, höchstens mit
    Holz, einem Handwerkzeug oder einer Vorrichtung; ein Einheitentest hält das fest. Fünf Stufen: Heute, Schneller, Mit Fräse, Zelle, Linie. Das Blatt öffnet mit „Heute“ (wer noch die alte Voreinstellung „halb“ gespeichert hatte, auch: `seit: 2`).
  - *Vorschläge* (`FWEGE.TIPPS`, `FABLAUF.tipps`, `tipps()` in `gg/gg_fertigung_kette.js`): neun Schalter, jeder für sich gegen den jetzigen Stand gerechnet, mit Preis und einem Satz, wie es geht. Alle zusammen sind die Stufe „Schneller“: mittleres Brett 89 → 52 Minuten. Die größten: Trommelschleifer in einem Zug
    (Trommel 64 cm breit, ein Zehntelmillimeter je Durchgang, 1,8 m/min nach dem Datenblatt einer solchen Maschine), Wässern und Ölen auf Spitzen, den ganzen Block hobeln statt jedes Brett zu besäumen. Darunter neue Maschinen (`FWEGE.NEU`) mit Preis und ab wie vielen Brettern sie bezahlt sind: Die Fräse
    rechnet sich gegen „Heute“ nach rund 330, gegen „Schneller“ erst nach rund 850 mittleren Brettern. Alle Minuten sind geschätzt und heißen im Blatt auch so.
  - *Pressen* (`gg/gg_fertigung_presse.js`, GGFPRESSE): dieselbe Geschichte mit zehn Zwingen auf fünf kleinen Balken (6 × 6 cm) oder im Rahmen; umzuschalten in der Karte mit dem Druckbild, die Rechnung im Blatt geht mit. Zwei Leute ziehen an, einer vorn, einer hinten, beide am selben Balken (`GGFZWEI.presse`, `.schluessel`,
    `.zwinge`; `F.traegt` mit `oben: true`: die Hand kommt von oben an einen Griff). Falte „Pressen“: drei Druckbilder. Kleine Balken: am Rand bis 1,2 N/mm², in der Mitte nichts. Hölzer längs (10 Kanthölzer 10 × 8 × 80 cm, rund 65 €, die Zwingen ein Viertel der Breite hineingeschoben, `FPRESSE.LAENGS`):
    0,1 bis 0,3 mit zehn Zwingen; für 0,35 im Schnitt braucht es 10, 19, 24 Zwingen (Klein, Mittel, Groß). Rahmen: überall 0,3 bis 0,5.
  - *Der Rest auf einem Klotz* (`FBLOCK.plan(B, { klotz: true })`): Unter 5 cm über der Schiene kommt das Band nicht, 9 bis 11 cm Block bleiben liegen. Auf einen Holzklotz von 10 cm geschraubt (höchstens 18 mm tief) reicht es für zwei Bretter mehr. Zu sehen als Schritt `klotz`.
- **V30, der Weg von Hand** (Falko, 24.12., 12:15): Kapitel „Von Hand“ in „Vom Block zum Brett“, immer wenn keine Fräse gewählt ist. Mit Fräse bleibt es beim Halt nach dem Sägen; ohne sie heißt ihr Knopf „Mit Fräse“ und zeigt den anderen Weg.
  - *Der Ablauf* (`fert/fert_hand.js`, FHANDW, rein gerechnet, Einheitentest): `trommel-o`, `trommel-u`, `saeumen`, `fase`, `rille`, `schweizer`, `g120`, `wasser`, `trocken`, `k150`, `k240`, `k320`. `schritte(B, wege, m)` baut sie aus den Wegen des Blatts, `bild(B, s, u, o)` sagt für jeden Augenblick, wo das Brett ist, wie weit es ist
    (`form`, `haut`), wo das Werkzeug steht, wer es hält, was läuft, wo Späne fliegen. Die Minuten kommen aus `FABLAUF.rechne`.
  - *Das Brett wird* (`fert/fert_werden.js`, FWERDEN): ein Netz aus dem Querschnitt des fertigen Bretts, rundum geführt. Jede Stelle des Umrisses weiß, ob das Werkzeug schon da war: davor die alte Kante, dahinter die neue. Fase gegen den Uhrzeiger, Rille innen mit ihm. Fertig ist es genau das Brett aus `FFORM`.
  - *Die Fläche* (`haut()` in `gg/gg_fertigung_hand.js`): dasselbe Hirnholzbild in acht Zuständen (Bandsäge, Trommel, 120, nass, aufgestellte Fasern, 150, 240, fertig). Zwischen zweien läuft der Weg des Werkzeugs als Maske.
  - *Wo:* Trommelschleifer und Tischkreissäge stehen dort, wo sie in der Werkstatt oder im Entwurf stehen (`WPLATZ`); solange man zusieht, ist die stehende Maschine samt Plane und Schiebestock weg und eine bewegliche aus `werk/mod_schleif.js`, `werk/mod_zuschnitt.js` da. Alles andere geschieht an einem Werktisch neben dem Stapel
    (`fert/fert_mod_handwerk.js`, FMWERK: Kantenfräse mit zwei Fräsern, Schablone, Exzenterschleifer mit Schlauch, Schwamm, Schiebelade, Schiebestock, Spitzen, Elektrohobel). Dort wird jetzt auch geölt.
  - *Hände und Leute:* Aus der Nähe sind es die eigenen Hände (`GGFHAND.beide`: flach, um einen Griff, um ein dickes Werkzeug), von der Seite sieht man die beiden (`GGFZWEI.arbeit`): einer schiebt, am Trommelschleifer reicht der zweite das Brett zurück.
  - *Die Vorschläge des Blatts sind zu sehen:* `block` = Schritt `hobeln` vor dem Heben, dann kein Besäumen; `serie` = Reihen Stoß an Stoß unter der Trommel; `gang` = mit 120 nur noch die Kanten; `rahmen` = Schablone mit vier Anschlägen, ohne Zwingen; `schraeg` = Schiebelade statt Anschlag; `spitzen`; `fein` = Schluss bei 240.
- **V31, der Trommelschleifer mit zwei Walzen** (Falko, 24.12., 14:04 und 14:06: „… haben die halt so ganz leichte Sägerillen … und sind nicht immer ganz plan … normalerweise mit zwei 80er Schleifbändern plan. Es dauert aber“; diktiert stand dort „280er“, gemeint sind nach unserem Verständnis zwei 80er):
  - *Die Maschine:* Maße, Gewicht, Vorschub, Drehzahl (1800/min) und Walzendurchmesser (127 mm) nach dem Datenblatt eines Händlers. `MODSCHLEIF.trommel` baut bei 64 cm zwei Walzen (`trommel`, `trommel2`), zwei Absaugstutzen, das Handrad vorn unter dem Tisch. Eine Zustellung je Durchgang nennt die Anleitung nicht; 0,1 mm und 15 Durchgänge je Seite sind weiter angenommen.
  - *Zu sehen:* Zustand `band` zeigt feine Querrillen der Bandsäge. Beim Planschleifen (`haut.fleck`) werden erst die hohen Stellen eben, in den Mulden bleiben die Rillen bis zum letzten Durchgang. Mit `serie` oder `grob` liegt eine Bleistiftlinie auf jedem Brett (`haut(…, stift)`), sie verschwindet genau dort, wo es eben ist: So sieht man, wann es reicht. Es sind immer dieselben Rohlinge, die wieder und wieder durchlaufen, deshalb hat jede Reihe eine eigene Fläche, einen Durchgang weiter als die davor (`haut.stufe`, `FHANDW.eben`).
  - *Vorschläge:* Weg `grob` (vorn 40, hinten 80, alle Rohlinge hintereinander; er schließt `serie` ein: `auch`, `ohne`), Weg `lohn` (Breitbandschleifer beim Tischler, unter „Mit einer neuen Maschine, oder außer Haus“). Zwei Walzen sind für grob und fein in einem Durchgang gedacht (Prospekt der Maschine), eine Anleitung einer anderen Zweiwalzenmaschine paart 36 mit 60 oder 80. Dass 40er doppelt so viel wegnimmt wie 80er, ist geschätzt.
    Die Ursache ist die Säge: `zugabe` (kein Schritt, sondern ein Maß unter den Wegen, 3 oder 2 mm) sagt, wie viel dicker die Rohlinge gesägt werden. Mit 2 mm fällt an der Trommel ein Drittel der Durchgänge weg (`FABLAUF.je`), Block, Rohlinge und die Geschichte rechnen mit (`FBLOCK.plan` `o.mehr`, `B.mehr`). Der Fräse bleiben 3 mm, für sie ist ihr Programm gemacht.
    Mittleres Brett „Schneller“: 52 → 48 Minuten.
  - *Eure Zeit (V31a):* ein Feld für die Stunden, die ein ganzer Block an der Trommel braucht (beide Seiten, alle Rohlinge, wie bisher). Gespeichert wird das Verhältnis zur gerechneten Zeit (`Z.plan`), es gilt für alle Größen und alle Wege mit dem Trommelschleifer (`FABLAUF.TROMMEL`), nicht für Tischler oder Breitbandschleifer.
  - *Reihen (V31a):* `FHANDW.neben` führt eine Reihe neben der Maschine auf den Tisch und wieder herunter, auf der Seite der Bedienung. In der Ich-Sicht kommt sie weiter von unten.
  - *Seiten:* Die Modelle der Werkstatt sind mit x nach rechts gezeichnet, im Rahmen einer Maschine liegt −x rechts von dem, der davorsteht (`S.spiegel`). Anschlag, Schiebelade und Brett liegen an der Tischkreissäge jetzt rechts vom Blatt, das schräge Blatt neigt sich nach links, vom Brett weg.
- **V32, zu zweit an der Blockbandsäge:** `FHEBEN.saegt(i, q)` sagt, wo die beiden stehen: 0 schiebt an der Stange (`KSAEGE.GRIFF`), im Zeitraffer geht er nur den halben Weg mit, den Rest machen die Arme; 1 hat drei Plätze, dazwischen setzt `gg/gg_hand.js` einen Fuß vor den anderen (`tut`: wartet, holen, setzen).
  `FHEBEN.fahrt` ist der Weg der Säge, `FHEBEN.wege` der des Rohlings. In den schnellen Schnitten (unter 3 s) kommt ein Rohling erst an, wenn der nächste Schnitt schon läuft, dafür gibt es ihn zweimal (`r.scheibe`, `r.scheibe2`). Kein Schnitt ist kürzer als 1,5 s.
  Die Probe rechnet alle Schnitte aller drei Größen durch: Niemand steht den Rädern im Weg, Stange und Rohling sind immer in Reichweite. Der Stapel liegt 46 cm hoch auf einem Bock, seine linke Kante bei jeder Größe gleich weit weg. Eigene Hände gibt es beim Abnehmen nur noch, solange die beiden nicht geladen sind.
  Von Hand geht die Schweizer Kante höchstens mit 45 Grad (`B.flach`), flacher erst mit der Fräse. `gg/gg_schau.js` `kragen` lässt bei Christoph das Stück Brust unter dem Kragen weg, das beim Bücken durchs Hemd kam.
- **V33, die Platten, wie ihr sie kauft** (Falko, 24.12., 16:22: „… für die großen … leider keine 80 cm … sondern nur 50 mal … 2,20 Meter … Die müssen wir halt dann nochmal teilen … durch 3 … Die solltest du sozusagen bei der Kostenkalkulation mit berücksichtigen, beziehungsweise auch im Prozess, wenn sinnvoll“):
  - *Läden:* `fert/fert_platten.js` (FPLATTE) kennt Maße und Preise zweier Baumärkte (Bauhaus, Globus Suhl, Seiten vom 24.12.2026, Links in `FPLATTE.LADEN`). `wahl(w, laden)` nimmt die Platte, die für ihr Geld am meisten Block gibt: 80 cm, wo es sie gibt, sonst ein Drittel von 2,20 m. Der Block ist so hoch, wie die Stücke lang sind (`P.l`): Groß 73,1 cm statt 80, 15 Bretter statt 17.
    Breiten sind jetzt 20, 29,8 (halbe 60er), 40, 50, 60 cm; 30 cm gibt es in keinem der beiden Läden.
  - *Einkauf:* `FPLATTE.kauf` rechnet ganze Platten, übrige Stücke und die Lieferung (kurze Platten als Paket frei, lange per Spedition 29,90 € je Bestellung, im Markt selbst geholt 0 €). Die Falte „Der Block“ hat dafür zwei Knöpfe und vergleicht beide Läden.
  - *Kosten je Brett:* `FABLAUF.rechne().kosten` = Eiche, Verbrauch, Benzin, Arbeit. Vorn stehen drei Zahlen und darunter eine Zeile mit den Kosten „Heute, Schneller, Mit Fräse“, einzeln steht es in der Falte „Kosten“. Mittleres Brett: 61, 40 und 33 € (davon Material 24, 20 und 21 €). Verbrauch mit Preisen vom Dezember 2026: Leim 6 €/kg, Leinölfirnis 12 €/l, Schleifscheibe 0,21 €, Karton 1 bis 1,20 €,
    ein Paar Bänder für den Trommelschleifer 30 € für zwei Blöcke (angenommen).
  - *Strom:* Die Maschinen laufen am Stromerzeuger (Falko, 16:29). `fert/fert_strom.js` (FSTROM) rechnet Benzin statt Cent je Kilowattstunde: 1,2 l in der Stunde im Leerlauf, 0,5 l je kWh dazu (Datenblatt eines ähnlichen Geräts), 1,3-mal so lange wie die Maschinen selbst (angenommen). Der Regler heißt jetzt „Benzin je Liter“.
  - *Film:* Bei der großen Größe beginnt die Geschichte mit „6 lange Platten in je 3 Stücke sägen“ (`gg/gg_fertigung_teilen.js`, GGFTEIL): sechs Platten auf Böcken, zwei Latten darunter, Schiene, Handkreissäge, immer drei übereinander. Einer sägt, einer hält das Ende. Böcke, Schiene und Säge kommen aus `FMBLOCK`.
  - *Presse:* Auf einem kürzeren Stapel liegen die Balken enger (`FPRESSE.wo`), sonst bekämen die Enden doppelt so viel Druck wie die Mitte; die Muttern brauchen dort 46 statt 50 Nm.
- **Die Fräse steht, wo sie hingestellt wurde** (Falko, 24.12.: „Dann soll da die Info kommen, dass die Fräse noch aufgebaut werden soll“): Niemand stellt sie mehr ungefragt auf oder leiht sie. Steht keine im Garten, heißt der Knopf „Fräse aufstellen“, und das Kapitel „Fräsen“ sagt es: aufstellen oder ohne sie weiter. Ist neben der
  Werkstatt kein Platz frei, hat man sie in der Hand und setzt sie selbst.
- **Das Muster ist das echte:** jede Reihe eine Platte von 18 mm, darin die Stäbe von rund 4 cm, dieselben auf allen Brettern eines Blocks. Neu: Buche, und Streifen (jede vierte Platte aus anderem Holz; Buche bleibt beim Räuchern hell).
- **Die Fräse besäumt selbst:** Schaftfräser Ø 8 auf Platz 5, auf der ersten Seite bis 12,8 mm über den Tisch (Anschlag und Spanner sind 12 mm hoch), der Rest nach dem Wenden. Der raue Rand mit vorstehenden Platten und Leim (`fert/fert_rand.js`, FRAND) verschwindet dort, wo der Fräser war. Rund 5 Minuten Maschine mehr,
  dafür 5 Minuten Kreissäge weniger. `FBAHN.programm(B, { rand: false })` rechnet ohne.
- **Die Kette rechnet damit:** Platten, Block, Rohlinge sägen, Besäumen … Räuchern (nur bei Räuchereiche), Ölen. Was am Block geschieht, teilen sich seine Bretter. Mit den angenommenen Handzeiten: großes Brett heute 117 Minuten, mit der Fräse 36; bezahlt nach rund 240 bis 300 Brettern (V29a: mit der Presse gerechnet).
- **Falte „Der Block“:** was in einem Block steckt und ein Einkaufsrechner: so viele kleine, mittlere, große Bretter → ganze Platten, Lieferung, Leim, Preis je Brett (V33). Leim 150 g je m² und Pressdruck 0,3 bis 0,5 N/mm² nach dem Merkblatt eines üblichen D3-Leims.
- **Räucherkiste** als Ding in „Technik“ → Fertigung, 12 oder 24 Bretter, mit Bauanleitung und den Warnungen, die dazugehören (draußen, Atemschutz mit Filter K, dichte Brille, Handschuhe).
- **V28a, näher dran:** Größe (Klein, Mittel, Groß) und Holz (Eiche, geräuchert) stehen direkt über „Vom Block zum Brett“ (`GGFBRETT.wahl`). Ist die Eiche hell, bietet die Geschichte nach dem Sägen „Räuchern“ an und rechnet dann überall damit. Bei den ersten drei Platten und beim Ölen steht man am Tisch und sieht
  die eigenen Hände an Rolle, Platte und Lappen. `GGFHAND` zeigt sie mit `nah` nur, wo ein Arm wirklich hinreicht: Der Rumpf bleibt aufrecht, nur der Kopf sieht nach unten (`GGERNTEHAND.rumpf`); sonst griffen sie ins Leere. Leim quillt als Raupe aus den Fugen, einzelne Tropfen laufen herunter. Geölte Räuchereiche
  ist dunkelbraun statt rötlich.
- (V28b und V28c suchten für Hof und Fräse einen freien Platz, im vollen Garten auf der Wiese nebenan. Das ist seit V29 vorbei: Die Säge hat ihren Platz. Im Bereich der Arbeit wächst solange kein hohes Gras, `GRASS.bare`.)
- Angenommen sind Sägeschnitt, erster Schnitt, die höchste Stellung des Bands, die Maße der L-Schienen, alle Handzeiten und wie schnell das Ammoniak eindringt (4,2 mm × Wurzel der Stunden, passend zu „bis zu 1,5 cm“).

## Was neu ist

(V25 bis V27c; was der Abschnitt darüber anders sagt, gilt.)


- **Ein Blatt, eine Zahl:** Minuten Arbeit je Brett, dazu Bretter am Tag und Tage bis zum Paket. Darunter ein Satz, wo es klemmt, und eine Balkenreihe: wie viele Bretter jeder Teil der Kette am
  Tag durchlässt. Der senkrechte Strich ist, was hinten herauskommt. Vier Stufen mit einem Klick: Wie heute, Halb automatisch, Zelle, Linie (Zukunft).
- **Die ehrliche Antwort** (Beispielrechnung, 8 Stunden am Tag, alle Handzeiten angenommen, Stand V28): heute 116 Minuten je Brett und 2 Bretter am Tag, mit der Fräse 36 Minuten und 13, mit Magazin und Greifarm
  29 Minuten und 16. Heute bremsen die Plätze beim Ölen, mit der Fräse die Hände, erst in der Linie die Fräse selbst. Die Fräse allein kostet mit Kompressor, Sauger, Funk-Taster und
  Fräsern rund 7.300 € (angenommen aus Listenpreisen, Dezember 2026), spart 66 Minuten je Brett und ist nach rund 250 Brettern bezahlt. Der Greifarm braucht mehrere Tausend.
- **Jeder Schritt aufklappbar:** 17 Schritte von den Platten bis zum Karton, je 3 bis 4 Wege (von Hand, mit Vorrichtung, Maschine, von selbst) mit Minuten, Wartezeit, Plätzen, Preis und dem, was schiefgeht.
  Eigene Zahlen lassen sich eintragen und bleiben im Browser. „Am meisten bringt jetzt …“ nennt den nächsten sinnvollen Schritt und sagt auch, wenn sich nichts mehr lohnt.
- **Die Fräse** ist offen, ohne Haube, auf einem Stahlgestell: Der Tisch steht, das Portal fährt darüber. Sie plant beide Seiten, fräst die Saftrille, fast die obere Kante an und fräst die Schweizer Kante. Seit V28 besäumt sie
  auch die Seiten; „Seiten besäumen“ geht weiter auch an der Kreissäge. Größtes Brett 60 × 40 cm.
- **Die Fräse bei der Arbeit:** Referenzfahrt, Rohling in die Ecke am festen Anschlag vorn links, Spanner anziehen, Länge, Breite und Dicke eintippen, planen, Saftrille, Kante anfasen, Spindel wartet hinten, wenden in derselben Ecke, planen, Schweizer Kante,
  herausnehmen: 23 Minuten Maschine und knapp 2 Minuten Hand, in echter Zeit, zehnfach oder sechzigfach. Das Brett ist ein Höhenfeld, in das jedes Werkzeug wirklich schneidet. Die Werkzeuge hängen im Magazin hinten im Tisch und wechseln mit Druckluft, ein
  Sensor misst ihre Länge, die Absaugung schwimmt mit ihren Borsten auf dem Holz. Der Knopf **„Schnitt“** nimmt die Absaugung weg und geht ganz nah an den Fräser; „Folgt“ und „Ganz“ wie bisher. Am Ende hängt genau dieses Brett im Licht: erst die Rille, dann die Schweizer Kante, mit den Minuten daneben und den Tagen, die Leim und Öl brauchen.
- **Mit Magazin und Greifarm** (Stufe Zelle oder Linie eingerichtet) legt niemand mehr ein: Der Arm steht rechts neben der Fräse, das Magazin dahinter an der Wand. Ein Bügel fasst das Brett an beiden Schmalseiten, über Anschlag und Spannern. Der Arm hebt den
  obersten Rohling vom Stapel, legt ihn in die Ecke, dreht ihn in der Luft um und legt das fertige Brett auf den kleinen Tisch, solange das Portal hinten wartet. Er trägt 7 kg mit Greifer: Ist ein Brett schwerer, länger als 53 cm oder zu dünn, legen die
  Hände ein, und das Blatt sagt es. Um Arm und offene Fräse gehört ein Zaun; um zehn Uhr abends ist Schluss, sie ist laut.
- **Das Brett entwerfen:** Größe, Holz, Muster, Saftrille (Radius, Abstand), Kanten (oben ist die Fase voreingestellt), Schweizer Kante (Winkel, Höhe), Ecken. Länge, Breite und Dicke zieht oder tippt man. Was die Fräse nicht nehmen kann, wird **nie still
  gekürzt**: Ein Satz sagt, warum, und schlägt eine Größe vor, die passt (kleiner oder gedreht). Bis man wählt, bleibt das Brett, wie es war. Das Brett hängt dabei im Bild und dreht sich zu dem, was man gerade ändert.
- **Einlegen:** „Anschlag, Maße eintippen“ (voreingestellt) oder „Funk-Taster misst“, mit dem ehrlichen Satz dazu: Von Haus aus kann die Fräse das nicht, dafür braucht es ein eigenes Messprogramm.
- **Rüstblatt** zum Drucken, ein Blatt Papier: vorn der Rohling auf Maß gesägt, eine Skizze, wie er in der Ecke liegt (Anschlag, Spanner und belegte Magazinplätze wie im Modell), die drei Maße zum Eintippen mit Platz für das Gemessene, Punkte vor dem Start
  (Luft 8 bar am Wechsler, Kompressor 9 bis 10 bar, Absaugung, Not-Halt, Gehörschutz und Brille), Magazinplätze mit Werkzeug, Schaft, Drehzahl und Vorschub; hinten der Ablauf mit Zeiten.
- **Einrichten:** stellt eine Stufe in einem Schritt in den Garten: eine Halle, die Schnee und Sturm am Ort trägt, die Maschinen in der Reihenfolge des Holzes, Pfeile am Boden für seinen Weg. Das Dach ist offen,
  solange das Blatt offen ist, und der Blick kommt von dort, wo keine Baumkrone davorsteht. Eine andere Stufe ersetzt die vorige, „Rückgängig“ nimmt alles zurück.
- **Dem Holz folgen:** Steht eine Stufe, geht man mit einem Klick auf Augenhöhe durch die Halle, von der Säge bis zum Packtisch. An jeder Maschine steht, was dort geschieht, wie viele Minuten Arbeit, wie viele die Maschine
  allein, wie lange das Brett wartet und worauf es ankommt; ein kleines Bild zeigt, wie das Stück jetzt aussieht (Platten, Rohling, gefräst, geölt, mit Zeichen, im Karton). Was
  sich bewegen kann, läuft, solange man davorsteht, an der Fräse geht es mit einem Klick zum Zusehen und danach hier weiter. Ziehen schaut sich um. Am Ende steht die Zahl des Blatts.
- **Acht neue Typen** in „Technik“ → Werkstatt: Portalfräse mit Werkzeugwechsler, Magazin, Greifarm auf Säule, Tauchbad, Trockenwagen, Laser (ein Brett oder vier), Leimstation (Zukunft), Prüfplatz mit
  Kamera (Zukunft). Jeder mit Kartenbild, Preis, Strom, freier Fläche und Aufbau in Schritten.

## Technik

| Datei | Was |
|---|---|
| `fert/fert_netz.js` (FNETZ) | Formen für Maschinen: Quader mit gebrochenen Kanten, Drehteile, Schläuche, Platten. `FNETZ.grob(fn)`: Was darin gebaut wird, ist grob (weniger Seiten, Schrauben als Punkt) – für das Stillbild, beim Zusehen ist dieselbe Maschine fein |
| `fert/fert_mass.js` (FMASS) | das Maßblatt der Fräse: Wege, Tisch, Anschlag, Magazin, Halter, Absaugung, Eilgang, größtes Brett. Rechtshändiger Rahmen: Für den, der davor steht, ist **+x links** |
| `fert/fert_mod_fraese.js` (FFRAESE), `fert_mod_fraese_teile.js` (FTEILE), `fert_mod_fraese_gestell.js`, `fert_kleinteile.js`, `fert_leitung.js` | die Maschine; Werkzeuge in ihren Haltern, Anschlag und Spanner; Gestell mit Kompressor, Sauger, Bildschirm; Schläuche und Kabel (FLEIT): Bögen fester Länge, die jeder Bewegung folgen |
| `fert/fert_mod_zelle.js` (FZELLE), `fert_arm.js` (FARM) | Magazin, Greifarm mit Bügel, Tauchbad, Laser …; die Wege der Hand vom Stapel in die Ecke, über Kopf und hinaus |
| `fert/fert_block.js` (FBLOCK), `fert_mod_block.js` (FMBLOCK), `fert_rand.js` (FRAND) | V28: Block, Schnitte, Einkauf, Räuchern, Ablauf der Geschichte; Leimtisch, Presse, Zwingen, Räucherkiste; der raue Rand, den die Fräse wegnimmt |
| `fert/fert_presse.js` (FPRESSE), `gg/gg_fertigung_druck.js` (GGFDRUCK) | V29a: die Presse: Maße, Einkauf, Newtonmeter, wie der Druck in der Fuge ankommt; das Bild davon, als Karte in der Geschichte und im Blatt |
| `fert/fert_brett.js` (FBRETT), `fert_form.js` (FFORM) | das Brett: Lagen aus Platten (`lagen`), Maserung (`bild`), das Holz von der Seite (`faser`), Umriss; seine fertige Form sofort, Schnittbild, Draufsicht |
| `fert/fert_feld.js` (FFELD), `fert_bahn.js` (FBAHN) | Höhenfeld aus zwei Blättern, in das die Werkzeuge schneiden; das Fräsprogramm mit Vorschüben und Zeiten |
| `fert/fert_blatt.js` (FBLATT) | was die Fräse nehmen kann (Satz und Vorschlag), das Rüstblatt mit der Lageskizze |
| `fert/fert_ablauf.js` (FABLAUF) | die Kette: Schritte, Wege, Stufen, Engpass, Kosten, ab wie vielen Brettern sich etwas lohnt; `allein(E)` rechnet nur die Fräse |
| `fert/fert_platz.js` (FPLATZ) | Aufstellungen der Stufen, Suche nach einem freien Platz (Grenze 3 m, Gebäude, Stämme, Geplantes) |
| `fert/fert_weg.js` (FWEG) | der Gang durch die Halle: welcher Schritt an welcher Maschine, wo man steht (freie Sicht), der Weg dazwischen |
| `fert/fert_typen.js` (FERTIGUNG), `fert_stoff.js`, `fert_ton.js` | Typen für den Katalog, Stoffe, Ton |
| `fert/fert_blick.js` (FBLICK), `fert_wort.js` (FWORT), `fert_spaene.js` (FSPAENE) | von wo man der Fräse zusieht (nie durch ihren Bildschirm, ein Einheitentest hält es fest); was sie gerade tut, in einem Satz; Späne im Wirbel der Bürste |
| `fert/fert_heben.js` (FHEBEN), `gg/gg_fertigung_zwei.js` (GGFZWEI) | V28c, V29: der Block vom Tisch zwischen die Schienen und sein Rest auf das Brett: wo er in welcher Sekunde ist, wie weit gerollt und gekippt, wo die Hände liegen, wo die beiden stehen, wie weit die Zwingen sind; die zwei selbst (`GGSCHAU.wer` leiht sie aus dem Baufilm, `F.spur = false`: Sie treten keinen Pfad in den Rasen) |
| `gg/gg_fertigung_haende.js` (GGFHAND), `gg_fertigung_schirm.js` (GGFSCHIRM) | die eigenen Hände: tragen, Spanner mit dem Schlüssel drehen, tippen; der Bildschirm mit Achsen, Schritt, Weg auf dem Brett und den Feldern zum Eintippen |
| `gg/gg_fertigung.js` | Werkzeug und Fenster `#ggfertigung` (Regel von `natur-menue`: `GG.melde`), Aktionen zu Fuß |
| `gg/gg_fertigung_kette.js`, `_platz.js`, `_weg.js`, `_brett.js`, `_fraese.js`, `_arm.js` | Blatt, Einrichten, Dem Holz folgen, Entwurf, Fräse bei der Arbeit, Greifarm |

- Gerechnet ist die Fräszeit: jede Bahn mit ihrem Vorschub, jeder Werkzeugwechsel mit Längenmessung, Eilgang 5 m/min. **Alle anderen Minuten, Wartezeiten und Preise sind angenommen** (23.12.2026) und heißen im Blatt auch so. Die Websuche gab in
  dieser Nacht nur Titel ohne Text, damit ließ sich nichts belegen. Die Maße der Fräse stehen in `FMASS`; ihr Preis ist mit allem Zubehör aus Listenpreisen angenommen (Dezember 2026).
- **Die Leistung reicht.** Ein Schnitt braucht Querschnitt × Vorschub × Schnittkraft; für Stirnholz Eiche sind 120 N/mm² angenommen, auf der sicheren Seite (`FBAHN.KC`). Planen: 18 mm breit, 1 mm tief, 3 m/min ergibt 108 Watt an der Spindel, die Saftrille 79,
  die Schweizer Kante höchstens 158. Wo eine Leiste 1,5 mm zu hoch steht, sind es kurz rund 215. Der Motor gibt 750 Watt ab (`FBAHN.leistung`, im Einheitentest gegen das wirklich weggenommene Holz gerechnet).
- Ein Werkzeugwechsel dauert rund 25 Sekunden: Motor aus, heben, Absaugung hoch, Halter in seinen Block, Luft, zum neuen Platz, Luft weg, zweimal am Längensensor tasten, Absaugung herunter.
- Auf dem Tisch ist **ein** Platz: Solange Hände am Brett sind, steht die Fräse. Mit dem Arm läuft sie nach Feierabend weiter, bis das Magazin leer ist, höchstens bis zehn Uhr abends (`FABLAUF.VOR.bis`).
- Runde Ecken (über 3 mm) fährt die Fräse mit; nur wo die Kreissäge besäumt, kommen 2,5 Minuten am Tellerschleifer dazu.
- Der Platz unter der Fräse, das Dach und die Maschinen kommen über `WPLATZ.setzeAlle` in einem Schritt. Hat der Katalog den Typ `werkschuppen` (natur-werkstatt), steht alles darunter, sonst auf einem gepflasterten Platz.
- Der Platz: gleichlaufend mit den Gebäuden des Gartens, 7 m Hof vor der offenen Seite, 3 m zur Grenze, 1,5 m zu Gebäuden, nicht auf Stämmen, nicht in der Hecke, nicht über jungen Bäumen, Pflanzlöchern oder Bänken von heute. Die Sparren und Kopfbänder jeder Halle sind mit `GBLASTHILF` gerechnet und stehen
  in `FPLATZ.AUF` (`stark`), ein Einheitentest hält sie fest. Das Dach öffnet `GGWERK.oeffneDach` (natur-werkstatt).
- Solange das Blatt offen ist, baut es in den Pausen vor, was die gewählte Stufe braucht (eine Maschine alle halbe Sekunde). Das erste „Einrichten“ und das erste Zusehen gehen dann ohne Warten.
- Der Arm arbeitet nur, wenn Arm und Magazin so zur Fräse stehen, wie „Einrichten“ sie setzt (`FPLATZ.ZELLE`, 30 cm Spiel), und `FZELLE.kann` das Brett zulässt. Sonst legen die eigenen Hände ein. Hinter der Fräse bleiben 35 cm bis zur Wand frei, dort
  schwingt ihr Saugschlauch.

## Kosten

- Vor dem Öffnen läuft nichts. `KERN.tick` nur für Kamerafahrt und Entwurf, beides kehrt sofort um, wenn nichts offen ist.
- Fräse bei der Arbeit: 28.400 Dreiecke für das Brett, rund 35.000 für Maschine, Gestell, Werkzeuge und Spanner, ein Netz für alle Späne. Je Bild 0,35 ms Rechenzeit (im Nachbau ohne Browser gemessen), davon 0,15 ms für Schläuche und Kabel. Im Stand ist sie ein grobes Netz mit 18.700 Dreiecken (`v26_fluss.test.mjs` erlaubt ihr 20.000, allen anderen Maschinen 12.000). Sechs neue Shader-Programme beim ersten Zusehen (Lack, Metall, matt, Glas, Licht, Holz mit Maserung).
- Licht: zwei Lampen aus dem Vorrat (`KERN.lights.borrow`), keine neuen. Solange die Fräse läuft oder man durch die Halle geht, liegt der Schattenkasten der Sonne nur um die Halle (`CAMSET.schatten`, 16 × 16 m): feinere
  Schatten, weniger zu zeichnen.
- Einrichten: 0,5 s auf der langsamen Testmaschine (vorher 4,5 s beim ersten Mal). Halle mit Linie: rund 310 Zeichenaufrufe im ganzen Bild. Der Gang braucht keine neuen Programme, je Halt einmal 5 bis 10 ms.

## Noch offen

- Eigene Zahlen von Falko: eine Woche mitmessen, dann stimmt die Rechnung für ihn.
- Beim Abnehmen der Rohlinge und beim Einstellen in die Kiste gehen die Dinge noch von selbst: Dort steht man zu weit weg für die eigenen Arme. Die beiden vom Heben könnten das übernehmen.
- Schleifen und Wässern nach der Fräse zeigt die Geschichte nicht einzeln: Sie geht vom fertigen Fräsen gleich zur Räucherkiste. Ohne Fräse ist jeder Schritt zu sehen (V30).
- Ob Globus in Suhl die 80er und 60er Eichenplatten wirklich im Markt hat, steht nicht im Netz; dass der Zuschnitt dort nichts kostet, sagt Falko.
- Falkos Zahlen fehlen noch: wie viele Zwingen je Block, wie viele Minuten je Brett für Planschleifen, Rille und Schliff.
- Ein Maschinenprogramm (Datei für die Fräse) gibt es bewusst noch nicht. Ein Messprogramm für den Funk-Taster ebenso wenig, das steht auch so im Blatt.
- Um Arm und offene Fräse gehört in echt ein Zaun oder ein Lichtvorhang. Die Texte sagen es, gezeichnet ist er nicht.
- Die Handzeiten der neuen Schritte (Block leimen 44 Minuten, Sägen 1,3 Minuten je Schnitt für zwei, besäumen 5 Minuten, einlegen und wenden 2,2 Minuten, Rüsten der Fräse 6 Minuten am Tag) sind angenommen wie die anderen.
- Gravur und Tauchen sind Schritte der Rechnung, zu sehen sind Laser und Tauchbad nur als Maschinen. In Bewegung sind bisher Fräse und Greifarm, im Gang auch
  Kappsäge und Trockenkammer.
- Der Ton der Fräse ist gerechnet und noch von niemandem gehört (im Prüfstand gibt es keinen).

## Tests

Im Browser: `viz3/test/natur_fertigung.py` mit den Teilen `block` (die ganze Geschichte, die Fräse als Kapitel, Einkaufsrechner), `hand` (das Kapitel „Von Hand“ in „Heute“ und „Schneller“, Hände, Leute, alles steht danach wieder), `fraese`, `kette`, `brett` (Grenzen, Eintippen, Rüstblatt auch als PDF), `einrichten` (mit Greifarm und dem Gang durch die Halle).

Einheitentests in `viz3/test/unit/`: `fert_hand` (Reihenfolge, das Brett wird nur kleiner, nichts springt, nichts geht durch die Maschinen, die Bahnen decken die ganze Fläche), `fert_werden` (fertig ist es das Brett des Entwurfs, die Fräse steht, wo die Kante endet), `fert_platten` (Läden, Zuschnitt, Bestellung, Kosten je Brett), `fert_block` (Falkos Zahlen, Ablauf, Muster, Besäumen ohne Rest, Kette), `fert_heben` (der Block geht durch nichts hindurch, niemand läuft durch Bett, Tisch oder den anderen), `natur_fertigung` (Kette, Zelle, Aufstellungen, Platzsuche und freie Sicht auf dem echten Grundstück, Tragfähigkeit der Hallen, Halte und Wege des Gangs), `fert_mass` (Maßblatt), `fert_bahn` (Programm, Wege, Zeiten, Maße des fertigen Bretts), `fert_fraese` und `fert_teile` (Modelle: Maße auf den Millimeter, kein Teil steckt in einem anderen, nichts schwebt), `fert_fraese_lauf` (das ganze Programm gegen die Körper: vom ersten bis zum letzten Weg stößt nichts an),
`fert_blatt` (Grenzen in Sätzen, Rüstblatt, Lageskizze), `fert_arm` (Reichweite, das Brett kommt genau in die Ecke, nichts stößt an Portal, Tisch, Magazin oder Säule).

## Für den Lead

- `vs/vs_werk.js` liest neben `T.vs` auch `T.auf` (Aufbau einer Maschine in Schritten); `gb_3d.js` kennt die Stoffe `fert_*`.
- In `gg/gg_ordnung.js` steht der Eintrag `fertigung` (Gruppe „planen“).
- `werk/mod_lauf.js` lässt eine Maschine auch laufen, wenn „Dem Holz folgen“ davorsteht (vorher nur zu Fuß). `gg/gg_fertigung_weg.js` setzt wie die Fräse `CAMSET.fn` und `CAMSET.schatten` und stellt beide zurück.

**V27c online seit 23.12.2026, 22:02** (ea733ba19): Prüfpaket 51433660361, Prüfen 51433660432, Feature 51433665094 (dazu 51430707751, 51430831540).

**V28 online seit 23.12.2026, 23:30** (2cc9c6c9c): Prüfpaket 51450681341, Prüfen 51450681299, Feature 51450680294.

**V28a online seit 23.12.2026, 23:55** (23d2591e8): Prüfpaket 51455615515, Prüfen 51455615733, Feature 51455615264.

**V28b online seit 24.12.2026, 00:57** (7a48dff95): Prüfpaket 51465946113, Prüfen 51465946072, Feature 51465945990.

**V28c online seit 24.12.2026, 01:35** (5a3737c7d): Prüfpaket 51471937521, Prüfen 51471937566, Feature 51471941355.

**V29 online seit 24.12.2026, 11:26** (225d75400): Prüfpaket 51561997973, Prüfen 51561997851, Feature 51561997683.

**V29a online seit 24.12.2026, 12:28** (7c0316dcb): Prüfpaket 51572022604, Prüfen 51572022417, Feature 51572022224.

**V29b online seit 24.12.2026, 13:32** (0f6748dba): Prüfpaket 51582109847, Prüfen 51582109846, Feature 51582115631.

**V30 online seit 24.12.2026, 14:56** (f7e45b4b0): Prüfpaket 51595702140, Prüfen 51595702188, Feature 51595701784 (block), 51593121108 (hand), 51590423503 (übrige Teile).

**V31 online seit 24.12.2026, 15:26** (79b9edbfd): Prüfpaket 51600554899, Prüfen 51600554892, Feature 51600555118.

**V31a online seit 24.12.2026, 15:48** (713fa217c): Prüfpaket 51604452242, Prüfen 51604452215, Feature 51604452259.

**V32 online seit 24.12.2026, 16:39** (82c15afb3): Prüfpaket 51613023247, Prüfen 51613023259, Feature 51613023237.

## V34: Strom, die echten Handgeräte, Aufbau und Zeitplan (24.12.2026)

Drei Teile, je mit eigener Seite:

- **Strom der Werkstatt:** [natur-fertigung-strom.md](natur-fertigung-strom.md). Benzin je Brett, die kleinste Powerstation für jede Maschine, Sonne im Juni, Oktober und Dezember, Preis und wann es bezahlt ist.
- **Handgeräte und Stromerzeuger:** [natur-fertigung-geraete.md](natur-fertigung-geraete.md). Kantenfräse und Exzenterschleifer nach den Originalen, mit Kabel und Schlauch; der Stromerzeuger steht im Garten und versorgt im Film immer eine Maschine.
- **Aufbau und Zeitplan:** [natur-fertigung-aufbau.md](natur-fertigung-aufbau.md). Ein Block auf der Uhr, allein oder zu zweit, die Wege auf dem Boden der Werkstatt, umstellen auf kurze Wege.

Zusammengeführt: Die Spalten „Schneller“ und „Mit Fräse“ der Kosten je Brett rechnen mit der Stromquelle, die in der Falte „Strom“ gewählt ist (`GGFKETTE` `spalten`), „Heute“ rechnet mit dem Stromerzeuger. `FABLAUF.rechne().kraft` gibt Benzin und Laufzeit, `.preis` den Preis je Liter aus „Meine Zahlen“.

**V33 online seit 24.12.2026, 17:41** (4059ebe84): Prüfpaket 51621991830, Prüfen 51621990620, Feature 51621996705.

## V35: Stück für Stück besser (24.12.2026)

Falko, 24.12., 17:17: „… dass wir anhand dieses digitalen Zwillings unserer Werkstatt und unseres Herstellungsprozesses erstmal digital beobachten möchten, wie wir heute herstellen und dann Stück für Stück uns verbessern mit neuen Geräten, Maschinen und so weiter.“

- **Beobachten.** In „Vom Block zum Brett“ steht bei jedem Schritt, wie viele Minuten er je Brett braucht, und in einer neuen Stufe daneben, wie viele es heute sind (`dauert` in `gg/gg_fertigung_block.js`). Am Ende steht die Summe, ebenfalls gegen heute.
- **Die Treppe** (`fert/fert_treppe.js` `FTREPPE.bau`, `gg/gg_fertigung_treppe.js` `GGFTREPPE`) ersetzt die beiden Listen „Schneller mit euren Maschinen“ und „Mit einer neuen Maschine“. Jeder Vorschlag wird auf alle davor gerechnet: erst, was mit den vorhandenen Maschinen geht, dann die neuen, und immer der als Nächstes, der nach den wenigsten Brettern bezahlt ist. Unter einer halben Minute oder 15 Cent je Brett ist es keine Stufe. Was nur besser hält (Pressrahmen, `gut`), steht ohne Nummer dabei. Was jemand anderes oder eine andere Maschine statt einer Stufe machen könnte (Tischler, Breitbandschleifer, Frästisch), steht unter „Andere Wege“, für sich gegen heute gerechnet.
- **„Zusehen“** stellt alle Stufen bis dahin ein und öffnet den Film genau an dem Schritt.
- **„Haben wir jetzt“** macht einen Vorschlag zum Teil von heute: `Z.hat` in `pav-fertigung-v1` (`{ id, am }`, bei der Powerstation auch `q` und `n`), `FWEGE.stand(ids)` setzt daraus die Wege der Stufen „Heute“ und „Schneller“. Alles andere liest `STUFEN[0].wege` und geht damit von selbst mit, auch der Film und der Zeitplan. In der Treppe stehen die alten Stände grau vor „Heute“. „doch nicht“ nimmt es zurück.
- **Portalfräse:** Auf alle Stufen davor gerechnet bringt sie noch 14 Minuten je Brett und ist nach rund 1.500 Brettern bezahlt. Käme sie zuerst, wären es 45 Minuten und rund 370 Bretter. Beides steht im Blatt.

- **„Eure Zeiten“** (`fert/fert_messen.js` `FMESSEN`, Falte `messen` im Blatt): eigene Minuten für einen ganzen Block, Schritt für Schritt, dazu ein Blatt zum Ausdrucken mit von, bis und Leuten. Behalten wird nicht die Zahl, sondern wie viel länger oder kürzer es dauert als geschätzt (`Z.tempo` je Schritt, beim Trommelschleifer wie bisher `Z.plan`). Darum gilt es für jede Brettgröße und auch für die schnelleren Wege desselben Schritts, nicht aber für Fräse und Automaten. Das Feld „Einen Block plan schleifen“ ist darin aufgegangen. „Diesen Block merken“ (`Z.bloecke`) hält fest, wie viele Minuten je Brett ein Block wirklich gebraucht hat, und vergleicht mit dem ersten gleicher Größe.
- **„Ein Platz zum Prüfen und Packen“** ist eine Stufe der Treppe und kein Schalter mehr bei „Aufbau und Zeitplan“. Damit zählt er auch bei „Schneller“ mit.

- **Rüsten zählt je Block** (`FABLAUF.rechne`, `tageJe`): Alle Bretter eines Blocks gehen nacheinander durch einen Schritt, also wird jede Maschine einmal je Block eingerichtet, dauert der Schritt länger als einen Tag, einmal je Tag. Vorher war es einmal für so viele Bretter, wie am Tag fertig werden; bei nur vier Trockenplätzen lagen so fast zehn Minuten Rüsten auf jedem Brett. Dazu trocknet jetzt ein ganzer Block zugleich, wie im Zeitplan auch. Trocknen weniger, trägt man es unter „Eure Zeiten“ ein. Heute klemmt es damit an den Händen, nicht mehr am Öl.

Mittleres Brett (39,8 × 25 × 3 cm): heute 81 Minuten und 58 € (bis V34: 89 Minuten und 61 €), mit euren Maschinen und 240 bis 750 € für Kleinteile 43 Minuten und 39 €, dazu Hubtisch und Portalfräse 28 Minuten und 33 €.

Prüfungen: `viz3/test/unit/fert_treppe.test.mjs`, `viz3/test/unit/fert_messen.test.mjs`, `natur_fertigung:kette` (Treppe, Schalter, „Haben wir jetzt“, eigene Zeiten).

**V34 online seit 24.12.2026, 18:05** (c590599bd): Prüfpaket 51626440915, Prüfen 51626440953, Feature 51626446263.

**V35 online seit 24.12.2026, 18:35** (c4d88e1cc): Prüfpaket 51631811307, Prüfen 51631811249, Feature 51631743287 (c97be702a, nur Doku anders).

## V36: Kosten je Größe (24.12.2026)

Falko, 24.12., 19:17: „Je Größe ist doch entscheidend.“

- **Vorn im Blatt** steht statt der Zeile mit drei Kosten eine kleine Tafel: Klein, Mittel, Groß untereinander, Heute, Schneller, Mit Fräse nebeneinander (`preise` in `gg/gg_fertigung_kette.js`). Ein Klick auf eine Zeile wählt das Brett, die eigenen Knöpfe für die Größe entfallen. Ein Brett mit eigenen Maßen bekommt eine vierte Zeile.
- **In der Falte „Kosten“** stehen alle Posten einzeln und auf den Cent: Eiche, Leim und Öl, Schleifmittel, Fräser und Sägebänder, Karton, Benzin, dann Arbeit und Zeit. Umschaltbar: „Nach Größe“ (für die gewählte Stufe) oder „Heute und morgen“ (für das gewählte Brett).
- **Verbrauch wächst mit dem Brett** (`verbrauch` in `fert/fert_ablauf.js`, `kosten.teile`): Schleifmittel und Sägeband mit der Fläche, Fräser mit dem Umfang, Öl mit der ganzen Oberfläche (0,3 l je m², angenommen), der Karton in drei Größen nach den eigenen Bestellungen (1,00, 1,11 und 1,20 €). Ein Paar Bänder für den Trommelschleifer (30 €) hält zwei Blöcke des mittleren Bretts, also 8 m² (angenommen). Der Tischler nimmt 60 € je Block, gleich wie viele Bretter es sind.
- **Nicht enthalten:** Lieferung, Kauf und Reparatur der Maschinen, Ausschuss, Versand, Steuern.

| Heute, je Brett | Klein 30 × 20 | Mittel 40 × 25 | Groß 50 × 30 |
|---|---|---|---|
| Material | 13,62 € | 23,16 € | 39,23 € |
| Zeit (25 € die Stunde) | 24,16 € | 33,69 € | 46,38 € |
| Zusammen | 37,78 € | 56,85 € | 85,61 € |
| Schneller | 24 € | 37 € | 56 € |
| Mit Fräse | 21 € | 32 € | 49 € |

Prüfungen: `viz3/test/unit/fert_platten.test.mjs` (jeder Posten wächst mit dem Brett), `natur_fertigung:kette` (Tafel vorn, Posten addieren sich).

**V36 online seit 24.12.2026, 19:50** (ccdd40e65): Prüfpaket 51643932820, Prüfen 51643932830, Feature 51643937525.

## V37: akkurat gerechnet (24.12.2026)

Falko, 24.12., 20:04: „Rechne akkurat.“ Alle Posten wurden an den eigenen Bestellungen und noch einmal mit einem zweiten Programm geprüft (`fert_platten.test.mjs`, „reckoned a second time“). Das war falsch und ist jetzt richtig:

- **Was in einem Brett steckt.** Saftrille, Schweizer Kante und Gravur zählten immer mit, ohne dass es dastand. Jetzt stehen Saftrille und Schweizer Kante als Schalter über der Tafel (`GGFBRETT.wahl`, `data-br="extra:…"`), und in der Falte „Kosten“ steht unter „Auf Wunsch dazu“, was jedes davon kostet, dazu Räuchern und Gravur. Graviert wird nur, wenn es bestellt ist (`B.gravur`). Ohne Schweizer Kante läuft die Kantenfräse auch unten herum (`runden`).
- **Handgriffe schrumpfen nicht mit dem Brett** (`fix` in `fert/fert_wege.js`): Aufnehmen, Anlegen, Scheibe wechseln dauern bei jeder Größe gleich lang, nur der Rest wächst mit Fläche, Umfang oder Schnitt. Am Trommelschleifer zählt, wie lange ein Brett durchläuft (seine Länge und 20 cm bei 1,8 m/min, dazu zehn Sekunden Weg um die Maschine), nicht seine Fläche; in Reihen zählt der ganze Block. Beim Leimen und Sägen gibt es einen festen Teil je Block (`block`).
- **Wo zwei gebraucht werden, zählen beide**, auch an der Blockbandsäge: 1,3 Minuten je Schnitt auf 40 cm und 23 Minuten für Heben, Spannen, Umsetzen und Stapeln, so wie der Film es zeigt, mal zwei.
- **Was fehlte:** das Pflegeset, das in jedem Paket liegt (2,08 €: Flasche und Öl nach den Bestellungen, Schwamm und Tuch angenommen), die Lieferung der langen Platten (29,90 € je Bestellung, hier für einen Block; kurze kommen frei), das Blatt der Kreissäge. Das Sägeband kostet 56 € und hält hier acht Blöcke (angenommen). Super E10: 1,82 € (ADAC, 23.12.2026).
- **Der Rechenweg steht unter jedem Posten** (`FABLAUF.posten`: `{ id, name, eur, wie }`), zum Beispiel „14 Platten zu 21,95 €, geteilt durch 20 Bretter“. Jeder Posten wird auf den Cent gerundet und dann addiert; vorn, in der Falte und in jeder Spalte steht dieselbe Summe (`preis` in `gg/gg_fertigung_kette.js`).
- **Gute Bretter aus einem Block** (`Z.gut`, unter „Eure Zeiten“): Was schiefgeht, bezahlen die guten Bretter mit, bis auf Karton und Pflegeset.
- **Eine Zahl, überall dieselbe:** Einrichten der Maschinen zählt bei dem Schritt, zu dem es gehört (`e` je Schritt in `FABLAUF.rechne`, geteilt durch die Bretter des Blocks). Darum gehen Balken, „Eure Zeiten“, Film und Weg durch die Halle auf dieselben Minuten auf wie die große Zahl vorn; wer selbst stoppt, trägt alles zusammen ein. „Einlegen und wenden“ gibt es nur noch an der Fräse; ohne sie lagen dort 0,6 Minuten je Brett, die niemand sah und niemand messen konnte.
- **Stundensatz:** 25 € sind angenommen. Er steht unter der Tafel, „Ändern“ führt zum Regler.

| Heute, je Brett, ohne Saftrille und Schweizer Kante | Klein 30 × 20 | Mittel 40 × 25 | Groß 50 × 30 |
|---|---|---|---|
| Eiche | 8,09 € | 15,37 € | 28,65 € |
| Lieferung | 0,00 € | 0,00 € | 1,99 € |
| Leim und Öl | 0,62 € | 1,05 € | 1,65 € |
| Schleifmittel | 0,92 € | 1,54 € | 2,31 € |
| Fräser und Sägebänder | 0,49 € | 0,72 € | 0,98 € |
| Karton und Papier | 1,49 € | 1,60 € | 1,69 € |
| Pflegeset | 2,08 € | 2,08 € | 2,08 € |
| Benzin | 1,93 € | 2,49 € | 3,11 € |
| **Material und Benzin** | **15,62 €** | **24,85 €** | **42,46 €** |
| Zeit | 61 min, 25,34 € | 73 min, 30,31 € | 90 min, 37,28 € |
| **Zusammen** | **40,96 €** | **55,16 €** | **79,74 €** |
| Saftrille dazu | 4,62 € | 5,01 € | 5,41 € |
| Schweizer Kante dazu | 1,43 € | 1,60 € | 1,80 € |
| Räuchern dazu | 1,16 € | 1,25 € | 1,34 € |
| Schneller (gleiche Maschinen) | 26,42 € | 37,87 € | 57,14 € |
| Mit Fräse | 23,62 € | 33,67 € | 51,90 € |

Mit Saftrille und Schweizer Kante: 75, 88 und 106 Minuten, 47,02, 61,78 und 86,94 € (in V36 standen dafür 37,78, 56,85 und 85,61 €). Die Treppe beginnt für das mittlere Brett damit bei 88 Minuten und kommt mit den vorhandenen Maschinen auf 47, mit Hubtisch und Portalfräse auf 29; die Fräse bringt auf alle Stufen davor noch 15 Minuten und ist nach rund 1.400 Brettern bezahlt, käme sie zuerst, 49 Minuten und rund 340 Bretter.

Geschätzt bleiben alle Minuten, der Ölverbrauch (0,3 l je m²) und wie lange Bänder, Scheiben, Fräser und Sägeband halten. Am meisten hängt an den Minuten, am Stundensatz und daran, wie viele gute Bretter ein Block gibt. Nicht enthalten: Versand, Gebühren, Steuern, Kauf und Reparatur der Maschinen, Kleinkram wie Lappen und Handschuhe.

Prüfungen: `viz3/test/unit/fert_platten.test.mjs` (zweite Rechnung, Rechenwege gehen auf, Handgriffe, Extras, Ausschuss, eine Zahl überall), `natur_fertigung:kette` (Tafel, Posten, Schalter, gute Bretter).

**V37 online seit 24.12.2026, 21:10** (a568fe30f): Prüfpaket 51657149396, Prüfen 51657149265, Feature 51655111537 und 51657152963.

## V65: Die Leute im Film (30.12.2026)

Falko, 25.12.2026, 0:17: „… realistisch immer mit einem Mensch dabei der das alles zusammenführt“; 26.12.: „… bitte achte genaustens auf Details und Umsetzbarkeit und jegliche Zwischenschritte“.

**Was neu ist**

- **Brille, Gehörschutz und Staubmaske an jeder lauten Maschine.** Beide haben ihr eigenes Zeug an einem kleinen Brett mit Haken neben der ersten Maschine. Auf, bevor der Motor läuft, dann bleibt es bis zur nächsten lauten Maschine auf. Beim Leimen, Ölen, Packen und in Pausen hängt es am Brett. Zum Schleifen von Hand kommt eine Halbmaske dazu. Keine Handschuhe an laufenden Blättern.
- **Der Rollwagen wird von Hand beladen und entladen.** Am Stapel trägt einer Rohling für Rohling, der andere legt die Leisten dazwischen. Zwei sieht man in echt, den Rest gerafft; der Schritt sagt, wie viel schneller. An jeder Maschine kommt das erste Brett vom Wagen auf den Tisch und das letzte wieder zurück, geölte Bretter auf die Kante.
- **Beide kommen und gehen.** Am Anfang kommen sie durchs Tor oder aus dem Garten. Wer nichts mehr zu tun hat, hängt seinen Gehörschutz weg und geht. Wer wieder gebraucht wird, kommt rechtzeitig. Am Ende steht „Feierabend“.
- **Kamera:** Beim Einrichten der Halle fährt sie über die Dachbalken statt hindurch.

**So geht es** (alles vor dem Film gerechnet, im Bild nur abgelesen)

| Datei | Aufgabe |
|---|---|
| `fert/fert_schutz.js` (FSCHUTZ) | welcher Schritt laut oder staubig ist, Schritte `schutz-n`, `s.schutz` an jedem Schritt, Platz und Netze von Brett und Maske |
| `gg/gg_fertigung_schutz.js` (GGFSCHUTZ) | das Brett, die Handgriffe, was am Kopf sitzt (auch für `gg_fs_handfraes.js`) |
| `fert/fert_laden.js` (FLADEN) | Schritte `laden-n`, Takt am Stapel mit Zeitraffer, Weg zu Fuß um die Möbel |
| `gg/gg_fertigung_laden.js` (GGFLADEN) | Tragen am Stapel und einzelner Bretter: Griffe, Weg, Kamera |
| `fert/fert_kommen.js` (FKOMMEN) | Schritt `feierabend`, wer wann wohin geht, während ein Schritt ihn nicht braucht |
| `gg/gg_fertigung_block.js` | `werSteht(s, u)`: wo beide in jedem Schritt stehen; `unterwegs(i)`: wer gerade geht (`GGFZWEI.sonst`) |

- **Reihenfolge in `halle()`:** `FBLOCK.fahrten` → `FLADEN.dazu` → `FSCHUTZ.dazu` → `FKOMMEN.dazu`. `fert_ablauf.js` und die Minuten je Brett bleiben, wie sie waren: alle neuen Schritte haben `min: 0`.
- **Neue Station:** Hat sie einen Motor, gehört sie in `SZENE` von `fert_schutz.js` (der Test sagt es sonst). Liegt am Anfang ein Brett auf ihrem Tisch, das vom Wagen kommt, in `EINS.an` von `fert_laden.js`, für den Rückweg in `EINS.ab`.
- **Niemand läuft ineinander:** Ein Weg beginnt später, wenn dort gerade der andere oder der Wagen ist. Geht es gar nicht, wartet er. Kommt jemand dem Auge näher als 1,3 m, bleibt er für diese Einstellung weg.
- **Tor oder Garten:** `GGFHALLE.draussen`.
- **Behoben:** Eine Bank mit zwei Besuchen verschwand, solange ein anderer Platz dran war (`wechsel`).

**Kosten:** Der Film „Wie heute“ dauert 7:34 statt 6:32 Minuten: 19 s Schutz, 36 s Wagen, 7 s Kommen und Gehen. Keine neuen Lichter, keine neuen Dateien zum Laden.

**Angenommen:** Halbmaske mit Filter P2, je ein Satz für zwei Leute, das Brett selbst gebaut.

**Offen:** Beim Umfüllen von Ammoniak an der Räucherkiste trägt noch niemand Maske, Brille und Handschuhe. Ist eine Halle so voll, dass unter dem Dach in der Nähe der Säge nichts mehr frei ist (Halle mit Giebeldach samt allen Regalen, L-Form und Lange Halle mit „Neue Ideen“), steht das Brett draußen neben dem Tor, wo beide hinein- und hinausgehen. Trocken wäre es an der Wand; ein Brett ohne Füße gibt es noch nicht. Eine Halbmaske schließt über einem Bart nicht ganz; der Film sagt das dazu.

**Prüfungen:** `fert_schutz`, `fert_laden`, `fert_kommen` (Unit), `natur_werkleute` mit den Teilen `schutz`, `wagen`, `kommen`, `pfosten`, `halle`, `umzug`, `balken`. Werkbank: `FILM.bogen(['laden-3', 'feierabend'], { je: 8 })`.

## V58: Der Block aus ganzen Platten (29.12.2026)

Falko, 29.12.2026, 10:32: „… leider haben sie nur 60er statt 50er Breite Leimholzplatten. Da müssen wir uns was einfallen lassen“; 11:11: „Vielleicht machen wir einfach einen 60er-Block, schneiden immer 10 cm Stirnholz dann ab und kleben die 10 cm dann zum Beispiel zu 5 zu einem 50 x 30 Brett“; 20:25: „… sodass man diese Vorgehensweise in allen Varianten … aber auch für große, kleine, mittlere Bretter eben sehen kann … im Film“.

Vor dem Leimen wird nichts mehr gesägt. Die Platten bleiben, wie sie im Laden stehen; geteilt wird erst die fertige Scheibe, auf der Tischkreissäge gegen einen Anschlag.

| Brett | Platten | eine Scheibe wird | aus einem Block |
|---|---|---|---|
| Groß 50 × 30 | 17 Stück 80 × 60 | ein Brett 49,5 cm und ein Streifen 10 cm | 19 Bretter, dazu 3 aus je fünf Streifen; 4 Streifen übrig (rund 40 × 30) |
| Mittel 40 × 25 | 14 Stück 80 × 40 | ein Brett | 22 Bretter |
| Klein 30 × 20 | 11 Stück 80 × 60 | zwei Bretter | 50 Bretter |

- **Rechnung** (`fert/fert_block.js`): `ganz(l, b)` sucht Platte, Schnittmaß und Streifen, `brett(B, wege)` macht das Brett um die paar Millimeter kürzer, `plan()` gibt dazu `scheiben`, `teil` (`k`, `saege`, `streif`, `je`, `dazu`, `rest`, `brett`) und `haelften`. Der Säge-Rest wird dabei auf einen Klotz geschraubt (`FWEGE.mitPlatte`).
- **Zwei Hälften:** 17 Lagen dauern mit der Rolle länger, als der Leim offen bleibt (10 Minuten angesetzt). Also erst neun Lagen in die Zwingen, eine Stunde Pause, dann die übrigen acht darauf. Mit Leimgerät entfällt das.
- **Schalter, keine Stufe:** In „Alle Zahlen“ steht unter den Stufen „Der Block: Wie heute | Ganze Platten“. Er gilt für jede Stufe (`GGFKETTE.Z.platte`, `mit`, `jetzt`). Im Bereich „Werkstatt“ gibt es dazu die Stufe „Ganze Platten“ und den Haken „Ganze Platten verleimen“, der sich mit allem anderen kombinieren lässt.
- **Film:** die Schritte `ausrichten-u` bis `loesen-u` (erste Hälfte, `gg_fertigung_presse.js` und `gg_fertigung_heute.js`; den hohen Anschlag bringt der zweite Mann), `scheibeteilen` und `streifenkleben` (`fert/fert_st_teilen.js`, `gg/gg_fs_teilen.js`), auf dem Rollwagen Scheiben und Streifen; mehr als 25 kleine Bretter fahren zweimal.
- **Angenommen:** 0,7 Minuten je Schnitt, 5 Minuten zum Einrichten, 8 Minuten je Brett aus Streifen. Niemand hat so einen Block bisher gebaut, das steht auch dabei.
- **Prüfungen:** `viz3/test/unit/fert_ganz.test.mjs` (alle Stufen, alle Größen, Rechnung, Schritte, Wege), `natur_fertigung:ganz`.

## V50: Fräsplatz von Hand (27.12.2026)

Falko, 26.12.2026, 20:55: „Anstatt jetzt für über 7.000 € diese Fräse zu kaufen … gibt es doch auch solche … manuellen Fräsvorrichtungen, wo ich die Fräse selbst über den Frästisch in x, y und ggf. auch Z-Richtung fahre … Dann müsste das Brett nicht den Frästisch verlassen, bis es zum Schleifen geht.“ 21:03: „Ja, bitte achte genauestens auf Details und Umsetzbarkeit und jegliche Zwischenschritte und physische, prozessuale Sinnhaftigkeit von Aufbau und einzelnen Schritten“.

Ein Tisch, auf dem das Brett liegen bleibt, bis alles gefräst ist. **Jeder Handgriff ist gezählt, probiert ist noch nichts**; so steht es auch am Bildschirm. Eiche, Rille, Schweizer Kante, je Brett mit 25 € die Stunde:

| | klein | mittel | groß | kostet neu |
|---|---|---|---|---|
| Heute | 75 min, 48,55 € | 88 min, 64,04 € | 106 min, 90,38 € | |
| Schneller | 38 min, 30,51 € | 47 min, 43,02 € | 58 min, 63,72 € | unter 200 € |
| … dazu nur der Tisch für Rille und Kanten | 33 min, 28,38 € | 41 min, 40,68 € | 53 min, 61,19 € | 235 bis 476 € |
| … und Feinschliff auf der Trommel (120/150, einmal 240) | 31 min, 27,19 € | 38 min, 38,94 € | 48 min, 58,80 € | dazu 15 bis 40 € |
| Stufe „Fräsplatz“: auch Planen und Schweizer Kante am Tisch | 33 min, 28,08 € | 41 min, 40,32 € | 52 min, 60,57 € | 742 bis 1.497 € |
| Mit Fräse | 23 min, 25,35 € | 28 min, 36,45 € | 36 min, 55,88 € | rund 7.300 € |

Was daraus folgt, und was der Anschaffungsplan deshalb sagt (`fert/fert_kauf.js`):

- **Der Tisch für Rille und Kanten lohnt sich zuerst** (`fraesplatz`): nach 100 bis 200 Brettern bezahlt.
- **Die Brücke zum Planen nur, wenn das 40er Band nicht reicht** (`bruecke`, 402 bis 830 €): Plant das Band so schnell wie gerechnet, kostet sie drei bis vier Minuten mehr je Brett. Schafft es das nicht, spart sie rund neun. Also zuerst das Band für 15 bis 40 € probieren.
- Die dritte Fräse für die Schweizer Kante (105 bis 191 €) spart gegenüber der Lade an der Tischkreissäge kaum Zeit.
- **Falkos Gedanke mit der Trommel** (nach dem Fräsen 120 und 150, wässern, einmal 240) ist eine eigene Idee (`glatt`): zwei bis fünf Minuten je Brett, ganz ohne neue Maschine.
- Die große Fräse lohnt sich mit dem Tisch davor beim mittleren Brett erst ab rund 100 Brettern im Monat statt ab 58 (klein 150 statt 74, groß 84 statt 50).

### So arbeitet der Platz (`fert/fert_handfraes.js`, FHANDF)

| | warum |
|---|---|
| Feste Ecke hinten links, 2 cm hoch, zwei Exzenter vorn und rechts ziehen das Brett hinein | Jeder Fräser geht darüber weg. Für jede Größe zwei Löcher, mit Strichen gekennzeichnet, statt einer Schablone je Größe |
| Unter dünnere Bretter kommt eine Platte (5 oder 10 mm) | Jede Oberseite liegt 35 mm über dem Bett. Keine Fräse wird verstellt |
| Brille und Gehörschutz hängen am Galgen vor den Augen; auf vor dem ersten Schnitt, zurück nach dem letzten Brett | Zuerst die Brille, ihre Bügel liegen dann unter den Kissen |
| Wackelprobe vor dem Spannen, dünner Keil unter die Ecke in der Luft | Sonst drückt der Spanner das krumme Brett gerade, und es federt nach dem Fräsen zurück |
| Zuerst rundum die Kante brechen, auch wo sie an der Bank fertig wird | Der Planfräser reißt sonst das Hirnholz am Rand aus. Soll die Kante scharf bleiben: nur so tief, wie danach abgeplant wird |
| Brücke auf zwei Schienen, 50er Planfräser, Bahnen zu 40 mm, höchstens 1,5 mm tief, zwei Stufen am Anschlag | Die Höhe kommt von den Schienen, nicht von der Hand. Der Fräser muss „MAN“ tragen (Handvorschub) |
| Rahmen mit vier Leisten, zweite Fräse auf einer Platte 33 × 33 cm, zwei Runden mit dem Uhrzeiger | Er sitzt von selbst mittig, die Platte liegt immer auf beiden Seiten auf und kippt nicht |
| Kanten mit der eigenen Kantenfräse gegen den Uhrzeiger, Start mitten an der Vorderseite neben dem Holz, 4 cm über den Anfang hinaus | Gegen die Drehung schieben, und an der Ansatzstelle bleibt keine Stufe |
| Einmal wenden, dabei steht das Brett hinten auf der Kante, und eine Hand kehrt aus | Ein Span darunter, und es liegt schief |
| Schweizer Kante zuletzt, umgedreht auf einem Klotz mit Gummimatte, drei Runden | Unter der Kante ist Platz für das Kugellager, und kein Spanner steht im Weg |
| Ein Schlauch für alle, von einem Galgen; er wird umgesteckt, wenn die nächste Fräse dran ist | Jedes Umstecken ist gezählt. Davor ein Fass mit Zyklon: 2 bis 5 Liter Späne je Brett |

`FHANDF.pruefe` rechnet für jede Größe und Kante nach: kein Fräser im Spanner, keine Platte, die kippt, keine Stelle, die die Brücke nicht erreicht, kein Lager in der Luft. `FHANDF.zeit` ist die Summe der Griffe, ein Viertel dazu; daher haben die Wege `bruecke` und `platz` ihre Minuten (`genau: griffe(…)` in `fert_wege.js`). Vorschub von Hand im Hirnholz angenommen: Planen 3, Rille 1,5, Kante 2,5, Schweizer Kante 1,8 m/min.

- **Was zusammen gehört** (`FABLAUF.passend`): beide Seiten unter der Brücke oder keine; danach nimmt die Trommel 120 und 150, der 120er Gang allein gehört zum Planen auf der Trommel.
- **Was fehlt, wird anders gemacht:** Ohne Brücke plant vorher die Trommel. Nur die Schweizer Kante: Der Klotz bleibt für alle Bretter liegen, nichts wird gespannt. Sind die Seiten noch zu sägen (heute), kommt das davor.
- **Szene** (`fert/fert_st_handfraes.js`, `gg/gg_fs_handfraes.js`, Modell `fert/fert_mod_handfraes.js`): Jede Zeile besteht aus Griffen `[Name, Sekunden, …]`, jeder Griff ist eine Funktion, die da weitermacht, wo der letzte aufgehört hat. Neuer Griff: Funktion in `G`, Name in die Zeile, Blick in `NACH`. Was jemand am Kopf trägt, setzt die Szene erst, wenn die Figur ihre Haltung hat (`leute[i].nach`, seit V65 `GGFSCHUTZ.amKopf`).
- **Ausstattung** `fert-fraesplatz`: Tisch allein, dazu Brücke und dritte Fräse zum Wählen (`zubau`: gerechnet wird nur, was dazukommt). In den fünf Werkstätten steht er bei Säge und Trommel, mindestens einen Meter vom Ofen; die Tischkreissäge ist dort nur abgestellt (`fert_werkstatt_lagen.js`, p).
- **Auf den Wegen mit dem Wagen** tritt jetzt von Anfang an aus dem Blick, was erst später dazwischen käme (`gg_fertigung_block.js` frei, `GGFHALLE.sicht` mit einem Ziel je Auge).

Quellen: Preise vom 26.12.2026 (Fräsbrücken 157 bis 300 €, Oberfräsen, Fasenfräser 45° mit Lager 44 mm 67 €, Planfräser für Handvorschub 60 bis 180 €), 1,5 bis 3 mm je Gang mit dem Planfräser, Absaugung bei Handoberfräsen nach TRGS 553. Angenommen: Standzeit des Planfräsers, Holz und Kleinteile, alle Handzeiten.

Prüfen: `node --test viz3/test/unit/fert_handfraes.test.mjs` (Maße, Reihenfolge, jeder Griff offen und zu, Schlauch, Preise), Browser `natur_fertigung:platz`. Werkbank: `STAT.pruef('handfraes')`.

## V47: Neue Ideen (26.12.2026)

Falko, 26.12.2026, 0:30: „Denk einmal mit mir tiefer darüber nach wie wir noch effizienter Bretter produzieren können. Mache Vorschläge“.

Eine Stufe zwischen „Schneller“ und „Mit Fräse“: dieselben Maschinen, weitergedacht. **Gerechnet, bei euch noch nicht gemessen**; so steht es auch am Bildschirm. Mittleres Brett mit Rille und Schweizer Kante:

| | Heute | Schneller | Neue Ideen | Mit Fräse |
|---|---|---|---|---|
| Minuten je Brett | 88 | 47 | **40** | 28 |
| Kosten je Brett (25 € die Stunde) | 64 € | 43 € | **40 €** | 36 € |

| Idee (`fert/fert_wege.js` IDEEN) | Weg | spart je Brett | bezahlt nach |
|---|---|---|---|
| Ein scharfes Band für jeden Block | `zugabe` 1,5 mm | 0,7 min | rund 200 bis 390 Brettern |
| Den Block rundum fertig machen | `format: fein` | 1,5 min | bis 100 |
| V-Nut, wo die Säge schneidet | `kante: vnut` | 2,7 min | 21 bis 49 |
| Sechs Bretter als eine Fläche | `fein: feld` | 2,0 min | 11 bis 32 |

- Im Anschaffungsplan sind sie eine eigene Gruppe „Neue Ideen zum Ausprobieren“. Sie verschieben die Reihenfolge davor nicht, auch nicht die Fräse (ab 58 Brettern im Monat).
- Jede hat eine Anleitungskarte (`fert/fert_anleitung.js`): worum es geht, aufbauen, benutzen, worauf achten, zwei davon zum Selberbauen.
- Zum Zusehen: `fert/fert_st_idee.js` und `gg/gg_fs_idee.js` mit den Szenen `blockrund` (schleifen, Ecken runden), `vnut`, `feld`. Der Block liegt auf dem, worauf er geleimt wurde (Leimtisch oder Pressrahmen). Danach fallen „Besäumen“ und „Anfasen“ weg.
- `zugabe` bis 1,5 mm rechnet ein geschärftes Band je Block mit (ein Sechstel des Bandes, 12 € fürs Schärfen).

## V42: Die Werkstatt als Ort (25.12.2026)

Falkos Worte (0:17 und 0:23) und die Aufteilung stehen in `docs/plans/auftraege/werkstatt-ort.md`. Was daraus geworden ist:

- **Grundriss** (`fert/fert_halle.js`, FHALLE): Jeder Schritt des Films gehört zu einem Platz (`ORT`) mit Maßen, Strom, Dachbedarf und Abstellplatz für den Rollwagen. `plan()` legt die Plätze neben der Säge in zwei Reihen mit Gang, für die fünf Stufen
  von Hand, für jede andere Mischung gerechnet; was im Garten schon steht (`fest`), bleibt, Bäume und Häuser (`sperr`) werden nicht überbaut. `weg()` führt den Wagen samt dem Menschen dahinter um alles herum. Bild: `node tools/werkbank/halle.mjs heute halb linie`.
- **Der Film** (`gg/gg_fertigung_block.js`, `gg/gg_fertigung_halle.js`): Beim Öffnen wird von jeder Station ein festes Bild ohne lose Dinge gebacken (`userData.lose`), zusammen höchstens 57 Netze. Es steht da, solange die Station ruht; spielt sie, steht dort
  die lebendige Szene. Vorn drei Sekunden Überblick. Nach einem Sprung in der Leiste läuft die Szene eine halbe Sekunde vor (`einlauf`), damit Hände und Schritte stimmen; angehalten bleibt sie wirklich stehen.
- **Fahrten** (`gg/gg_fertigung_wagen.js`, `fert/fert_wagen.js`): Rollwagen, Hubwagen, Plattenwagen, getragene Stapel; höchstens sieben Sekunden, Wege über gut 4 m mit einem Schnitt. Heute werden die Leimholzplatten getragen, einen Plattenwagen gibt es dort nicht.
- **Ein Arm** (`gg/gg_fertigung_zelle.js`, `gg/gg_fs_arm.js`): eine Zelle für alle vier Szenen, Backengreifer und Schleifkopf am Halter, Wechsel von Hand (7 s), ein Andockplatz für Rolltisch, Tauchbad und Laser. Bedient der Arm die Fräse, ist es derselbe.
- **Im Garten** (`fert/fert_mod_platz.js`, `gg/gg_fertigung_platz.js`): Jeder Platz ist auch ein Ding des Planers, aus denselben Netzen. „Einrichten“ stellt den Grundriss des Films auf, `FPLATZ.DING` sagt, welches Ding wo im Rahmen der Szene steht, danach findet der
  Film es wieder. **Regen** (`fert/fert_dach.js`, `gg/gg_fertigung_dach.js`): Was im Freien steht, sagt es und bietet eine Überdachung mit Preis an.
- **Vorschläge** (`fert/fert_vorschlag.js`, `gg/gg_fertigung_vorschlag.js`): fünf komplette Werkstätten mit Grundriss, Dach, Boden, Strom und Gesamtkosten.
- **Anschaffungsplan** (`fert/fert_kauf.js`, `fert/fert_anleitung.js`, `gg/gg_fertigung_kauf.js`): ersetzt „Stück für Stück besser“. Bretter im Monat und Stundensatz bestimmen, was sofort, als Nächstes, später, erst ab einer Stückzahl oder nicht lohnt; 30 Karten mit
  Aufbau, Benutzung, Warnungen, teils Stücklisten. Bei 20 Brettern im Monat: Kleinteile für 65 bis 180 € senken 88 auf 58 Minuten je Brett, der ganze Plan (1.000 bis 2.200 €) auf 44, die Portalfräse lohnt ab 58 Brettern im Monat.
- **Zwei Trommelschleifer ineinander:** Die Maschine aus dem Entwurf wurde nie ausgeblendet, die Kopie des Films war um den Winkel der Säge verdreht. Beides behoben, geprüft mit verschobener und gedrehter Maschine.
- **Beim Schließen** gibt der Film jetzt alle Netze frei (vorher blieb die zuletzt gespielte Szene auf der Grafikkarte, 33 Netze je Mal); `viz3/test/natur_ausdauer.py` prüft das.

Auf- und Abladen des Wagens: seit V65. Offen: Womit die Bretter heute von Maschine zu Maschine kommen, ist angenommen (Rollwagen), ebenso die 20 Bretter im Monat.

## V40: Der Film läuft flüssig (25.12.2026)

Auf Falkos Laptop gemessen (Intel-Grafik, Garten mit 64 Dingen, Stufe „hoch“): Ein Bild kostet dort 18 ms Rechenzeit und rund 30 ms auf der Grafikkarte, dreißig Bilder je Sekunde sind also die Grenze.

- **Zwölf statt dreißig:** Steht die Kamera, zeichnet die Seite nur, was sich ändert, höchstens alle 45 bis 90 ms (`game/game.js`). Für einen Film ist das zu selten. Solange er läuft, setzt er `MOTION.bis` (`render/render.js`), dann gilt jedes Bild als bewegt. Die
  Auflösung beim Bewegen sinkt im Film höchstens auf 72 Prozent.
- **Schatten des ganzen Gartens** kosten 10 ms: auf langsamen Geräten alle 0,6 statt alle 0,25 Sekunden. Die beiden Menschen haben ihren eigenen, in jedem Bild.
- **Leere Hände:** Was die Figur aus einem früheren Spiel trägt, wird im Film nicht gezeichnet (`HELD.ohne` in `game/play.js`).
- **Hubtisch** (`hubtisch` in `fert/fert_st_leim.js`, `gg/gg_fs_leim.js`): einer allein bringt den Block in die Säge, er schiebt und kippt nur. Neue Griffart `brett` in `gg/gg_hand.js` für Bretter an der Kante.
- **Schlauch:** Er läuft in einem Bogen zum Sauger (`FKABEL.muffe`), vorher hing er über die Tischkante und kletterte wieder hoch.

## V39: Menschen an jeder Maschine (24.12.2026)

Falko, 24.12.2026, 21:36: „… leider kann ich nur wenigen Geräten bzw. Prozessschritten realistisch zusehen. Alles wäre spannend, vom Greifarm, dem Gravierer, dem Tauchbad und so weiter, also ich will sehen, wie ein Mensch
bzw. maximal zwei von Anfang bis Ende Bretter bauen, jeweils mit den verschiedenen Optionen, hochrealistisch.“

- **Ein Film von der Platte bis zum Paket.** „Vom Block zum Brett“ hört nicht mehr nach dem Ölen auf: Es folgen Gravur (wenn auf dem Brett etwas steht), Prüfen und Packen. An jeder Station sieht man einen oder zwei Menschen
  bei der Arbeit, auch bei allem, was dort bisher nur schwebende Hände zeigte (Leimtisch, Bank, Räucherkiste, Öl). Wer lieber mit eigenen Augen zusieht, wählt in der Leiste „Augen“.
- **Was man wählt, sieht man.** Jeder Weg aus `fert/fert_wege.js` hat ein Bild. 31 Szenen und die Portalfräse, jede 20 bis 60 Sekunden, mit den Handgriffen eines Tischlers:
  - *Platten und Leim:* einzeln tragen oder Plattenwagen, Leimgerät mit Pressrahmen, Rahmenpresse mit Pumpe, Leimstation mit warmen Platten
  - *Formen:* Formatkreissäge, Handkreissäge an der Schiene, Breitbandschleifer (auch beim Tischler), Frästisch für Rille und Kante, Handhobel, Feile, Schleifgang nach der Fräse
  - *Wässern, räuchern, ölen:* Sprühflasche am Regal, Nebel im Wagen, große Kiste mit Einschub, Schrank mit Lüfter, Rolle auf Leisten, Trockenregal, Tauchbad
  - *Gravur, Prüfen, Packen:* Brennstempel, Laser mit einem oder vier Brettern, Lineal und Messschieber, Prüfplatz mit Lehre, Kamera am Band, Karton falten, Packtisch
  - *Greifarm:* am Laser, am Tauchbad, mit dem Schleifteller, beim Einpacken; ein Mensch legt die Bretter ins Magazin, startet und tritt hinter die gelbe Linie
  - *Portalfräse:* Er legt den Rohling ein, spannt mit dem Schlüssel, tippt die Maße, saugt ab, wendet. Im Film laufen die Fräsbahnen im Zeitraffer, der Faktor steht hinter der Uhr.
- **Wo:** neben der Blockbandsäge auf einem Boden aus Platten (`BUEHNE` in `gg/gg_fertigung_block.js`); er gleicht das Gelände aus. Die Säge, der Trommelschleifer und die Tischkreissäge spielen weiter an ihrem Platz in der Werkstatt.
- **Aufbau:** `fert/fert_station.js` (FSTATION, Verzeichnis der Szenen; `kette` setzt sie in die Geschichte ein), je Gruppe `fert/fert_st_<gruppe>.js` (Abschnitte, Sekunden, Texte) und `gg/gg_fs_<gruppe>.js` (Bild), die Bühne
  `gg/gg_fertigung_station.js` (GGFSTAT), die beiden bei der Arbeit von heute `gg/gg_fertigung_heute.js` (GGFHEUTE), der Mensch an der Fräse `gg/gg_fs_fraese.js`. Freie Hände für alle Figuren: `gg/gg_hand.js` (`F.frei`).
- **Werkbank ohne Browser:** `tools/werkbank/station.js` zeigt eine Szene als Kontaktbogen in zwei bis vier Sekunden und prüft Hände und Füße, `tools/werkbank/film.js` spielt den ganzen Film (`FILM.bogen`, `FILM.pruef`), beide mit
  `node tools/werkbank/skizze_bild.mjs`. Drehbücher und Regeln für neue Szenen: `docs/plans/auftraege/zusehen.md`.
- **Prüfungen:** Unit-Test `fert_station` (kein Weg ohne Bild, jede Szene gut erzählt, fünf Stufen bis zum Paket), Browser-Thema `natur_fertigung`, Teile `zusehen_a`, `zusehen_b`, `zusehen_c` (jede Szene einmal gesehen, Hände höchstens 9 cm daneben) und `block_a`, `block_b`,
  `block_c` (der lange Teil läuft jetzt in Stücken nebeneinander).
- **An der Säge:** Mit dem Weg „elektrische Höhe“ sitzt ein Motor mit Anzeige an der Stelle der Kurbel, ein Knopfdruck vor jedem Schnitt. Steht die Fräse, geht der Film dort nach vier Sekunden von selbst weiter.
- **Noch offen:** Die Rahmenpresse im Film ist breiter als das Modell in der Werkstatt, weil der Block dort nicht hineinpasst.

## V38: Verbrauch, wie er wirklich ist (24.12.2026)

Falko, 24.12., 21:02: „Und du denkst, der Verbrauchsmaterialverbrauch ist realistisch inkl. Kosten?“ Die Größenordnung stimmte, aber die Mengen waren zu niedrig: Sie kamen aus Merkblättern. Jetzt sind sie daran gemessen, was die Werkstatt für das gekaufte Holz wirklich einkauft (Zahlen dazu stehen nicht hier).

- **Wie lange etwas reicht** steht an einer Stelle (`FABLAUF.REICHT`, für das mittlere Brett): ein Eimer Leim 1,4 Blöcke (bis V37 rechnerisch acht), 0,45 l Öl je m² (0,3), ein Paar Schleifbänder zwei Blöcke, 2,9 Schleifscheiben je Brett (3,8), ein Sägeband drei Blöcke (acht), Schwamm und Tuch 1,20 € (0,65 €). Ein Weg sagt nur noch, wie viel davon er nimmt (`band`, `scheiben`, `oel` in `fert/fert_wege.js`). Leim wächst mit der Fugenfläche, Öl mit der Oberfläche, Bänder, Scheiben und Sägeband mit der Brettfläche.
- **„Eure Zeiten, euer Verbrauch“**: sieben Felder in der Sprache der Werkstatt („reicht für 1,4 Blöcke“, „je Brett 107 ml“, „je Block 27 Liter“), daneben, was es je Brett kostet (`FMESSEN.mengen`, `.menge`). Eingetippt wird für das gewählte Brett, behalten für das mittlere (`Z.reicht`, `E.reicht`), darum gilt es für jede Größe. Benzin wird als Verhältnis zur Rechnung behalten und geht in Benzin, Akku und Zeitplan gleich mit (`J.durst`, `fert/fert_strom.js`). „Wieder schätzen“ nimmt alles zurück.
- **Leim:** In die Fugen eines mittleren Blocks passen 620 g. Der Rest des Eimers trocknet ein oder bleibt darin; luftdicht und frostfrei gelagert spart das bis zu 0,89 € je Brett. Das steht so unter den Feldern.
- **Einkaufsliste** („Der Block“): ganze Eimer statt Kilogramm.
- **Messblatt:** zusätzlich Leim vorher und nachher, Öl, Schleifscheiben, gewechselte Bänder. Eine Seite A4 wie bisher.

| Heute, je Brett, ohne Saftrille und Schweizer Kante | Klein 30 × 20 | Mittel 40 × 25 | Groß 50 × 30 |
|---|---|---|---|
| Eiche und Lieferung | 8,09 € | 15,37 € | 30,64 € |
| Leim und Öl | 1,35 € | 2,35 € | 3,92 € |
| Schleifmittel | 0,82 € | 1,37 € | 2,05 € |
| Fräser und Sägebänder | 0,84 € | 1,30 € | 1,85 € |
| Karton und Papier | 1,49 € | 1,60 € | 1,69 € |
| Pflegeset | 2,63 € | 2,63 € | 2,63 € |
| Benzin | 1,93 € | 2,49 € | 3,11 € |
| **Material und Benzin** | **17,15 €** | **27,11 €** | **45,89 €** |
| Zeit | 61 min, 25,34 € | 73 min, 30,31 € | 90 min, 37,28 € |
| **Zusammen** | **42,49 €** | **57,42 €** | **83,17 €** |
| Mit Saftrille und Schweizer Kante | 48,55 € | 64,04 € | 90,37 € |
| Schneller (gleiche Maschinen) | 27,92 € | 40,10 € | 60,45 € |
| Mit Fräse | 25,12 € | 35,90 € | 55,21 € |

Unsicher bleiben: Holz, das im Laden gekauft wurde, fehlt in dem Vergleich (mehr Bretter hieße weniger Verbrauch je Brett), das Benzin (kein Beleg), die Schleifbänder und der Salmiakgeist.

Prüfungen: `viz3/test/unit/fert_messen.test.mjs` (jede Menge kommt zurück, wie sie eingetippt wurde, und kostet entsprechend, für alle Größen), `fert_platten.test.mjs` (zweite Rechnung), `natur_fertigung:kette` (sieben Felder, eintragen, wieder schätzen).

**V38 online seit 24.12.2026, 21:48** (d86b48f9e): Prüfpaket 51661469055, Prüfen 51661469037, Feature 51661473619.

**V39 online seit 24.12.2026, 23:21** (22370dd31): Prüfpaket 51674729509, Prüfen 51674729460, Feature 51674699334.

**V40 online seit 25.12.2026, 00:17** (024e8106d): Prüfpaket 51681944756, Prüfen 51681944861, Feature 51681894159.

**V41 online seit 25.12.2026, 01:29** (55aa9e864): Prüfpaket 51691719230, Prüfen 51691719077, Feature 51684468802 und 51691679035.

**V42 online seit 25.12.2026, 04:48** (c4c5c720e): Prüfpaket 51716971198, Prüfen 51716971235, Feature 51713679871 und 51716936798.

**V43 online seit 25.12.2026, 15:11** (fed8c54ea): Prüfpaket 51795859155, Prüfen 51795859123, Feature 51792166844 und 51795827740.

**V44 online seit 25.12.2026, 18:36** (940d68abb): Prüfpaket 51820927517, Prüfen 51820927499, Feature 51814210714, 51816976982, 51817711636 und 51820903837.

**V45 online seit 25.12.2026, 21:30** (34d17ade8): Prüfpaket 51842084762, Prüfen 51842084819, Feature 51839344062, 51841079604 und 51842055573.

**V46 online seit 26.12.2026, 01:59** (aca91e264): Prüfpaket 51871493740, Prüfen 51871493774, Feature 51868761112, 51869260480 und 51871470917.

**V47 online seit 26.12.2026, 11:49** (78864cd9d): Prüfpaket 51935322362, Prüfen 51935322372, Feature 51924736087, 51930658736 und 51935297417.

**V48 online seit 26.12.2026, 16:28** (e147ed414): Prüfpaket 51965306359, Prüfen 51965307128, Feature 51943927683, 51955120574, 51965277161.

**V49 online seit 26.12.2026, 19:31** (7de362b1f): Prüfpaket 51987234698, Prüfen 51987234700, Feature 51987203857.

**V50 online seit 27.12.2026, 02:00** (e10e515c3): Prüfpaket 52032097827, Prüfen 52032097841, Feature 52022929186, 52028558231, 52032070178.

**V51 online seit 27.12.2026, 14:46** (1f8e9155d): Prüfpaket 52111647733, Prüfen 52111647696, Feature 52100053685 und 52111619240.

**V52 online seit 27.12.2026, 18:27** (d3b47d684): Prüfpaket 52143283326, Prüfen 52143283347, Feature 52132189198, 52135416639, 52139260353 und 52143256715.

**V53 online seit 27.12.2026, 21:12** (606579ccf): Prüfpaket 52163455166, Prüfen 52163455222, Feature 52155450609 und 52159139561, 52161265280, 52163426658.

**V54 online seit 28.12.2026, 11:04** (53b2ae41d): Prüfpaket 52269397100, Prüfen 52269397056, Feature 52263143199 und 52267749385, 52269358169.

**V55 online seit 28.12.2026, 14:44** (4c4011c47): Prüfpaket 52304104946, Prüfen 52304104983, Feature 52294891949, 52304063992.

**V56 online seit 28.12.2026, 21:29** (bfed5371a): Prüfpaket 52373601855, Prüfen 52373601939, Feature 52365012524 und 52373557981.

**V57 online seit 29.12.2026, 00:50** (6484d06db): Prüfpaket 52407682893, Prüfen 52407682897, Feature 52393862174, 52400635489, 52407642191.

**V58 online seit 29.12.2026, 22:23** (6355bbfd6): Prüfpaket 52614109543, Prüfen 52614109425, Feature 52610346770 und 52614063837.
