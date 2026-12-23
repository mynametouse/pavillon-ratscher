# Zweite Welle zusammengeführt: V23c (`natur-zusammen`)

Zweig `feat/natur-zusammen`, Grundlage `feat/natur-v23b` (f551923) mit der neuen Ordnung (`docs/features/natur-ordnung.md`). Hier steht, was drin ist, was an den Nahtstellen entschieden wurde, was es jetzt
doppelt gibt und was offen ist. Was ein Thema selbst kann, steht in seiner eigenen Beschreibung `docs/features/natur-<name>.md`.

## Was drin ist

| Thema | Stand | Thema | Stand | Thema | Stand |
|---|---|---|---|---|---|
| bach | dc67b20 | ernte | 50c2460 | boden | e27c11b |
| stauden | 15e052d, 428f2c5 | hand | ed3cbfc | jahre | 5e6c5b8 |
| haeuser | a427611 | tagebuch | 694c7f4 | tierchen | 668fe11 |
| spass | dd45296 | last | 0ecc653 | gaeste | a2246e1 |
| nah | 977e0be | stimmung | 01e2b2b | pfade | f927d7c |
| klang | 758b12b | innen | 8f4d2d7 | hirnholz | b23e436 |

Dazu neuere Stände von Themen aus V23b: linien d45c391, szenen d734bca, ideen 8ee4aa6, budget e170ded, baeume ae46e41, insekten b4d4ac0. Nicht drin: gaeste 7c74e11 (neun Feste, Anreise, Zelte –
große Neufassung, noch ohne Lauf und ohne nachgezogene Tests), laden ab e463932 (Start wurde langsamer).

## Wo man es findet

| Thema | im Garten |
|---|---|
| haeuser | Bauten → Häuser, die Fass-Sauna unter „Sauna und Baden“ |
| bach | Wege → Am Bach; die fertigen Ecken unter Ecken → Am Bach |
| spass | Dinge → Spiel und Spaß |
| hirnholz | Dinge → Aus dem eigenen Stamm (darüber „Was wird aus diesem Stamm?“); Baumscheiben und Holzpflaster unter Wege → Wege |
| innen | Dinge → Drinnen, und in den Eigenschaften eines Hauses unter „Einrichtung“ |
| ernte | Werkzeuge → Blühkalender, Ernten |
| gaeste, tagebuch, pfade, jahre | Werkzeuge → Gäste, Tagebuch, Laufwege, Jahre |
| last, tierchen, tagebuch | Eigenschaften: „Schnee und Sturm“ (rot, solange etwas nicht hält), „Wen das anlockt“, „Bautagebuch“ |
| hand | beim Zuschauen eines Baus: selbst anzeichnen, sägen, bohren |
| stimmung | Leiste → Jahreszeit und Uhr |
| stauden, boden, nah, klang | ohne Schalter; der Klang hat Regler im Menü |

Alle 436 Karten haben ein Fach und eine Gruppe. Die Suche kennt auch „Seilrutsche“, „Kino“, „Outdoorküche“, „Bauwagen“, „Mühlrad“. „Was ist neu?“ zeigt wieder sechs Dinge; wer V23b
noch nicht gesehen hat, sieht zuerst dessen sechs und kommt mit „Noch mehr Neues“ weiter.

## Was an den Nahtstellen entschieden wurde

- **Ein Küchengarten statt zwei.** `flaechen` hatte ein Gemüsebeet im freien Beet, `ernte` einen Küchengarten zum Ernten. Jetzt gibt es eine Bepflanzung
  „Küchengarten“ (`gemuese`): Ein fast gerades Beet bekommt gerade Reihen (`GPKUECHE.garten`), ein geschwungenes die Anordnung von `flaechen` mit den Sorten von `ernte`
  (`GPKUECHE.sorten`). Beides lässt sich ernten, auch mit den feinen Modellen von `stauden`: Was geerntet ist, fehlt. Die Früchte hängt `ernte` auf, die Modelle lassen ihre eigenen
  weg (`GBSTAUDE.fruechte(false)`), jetzt auch bei Zucchini, Buschbohne und Erbse; sonst hingen sie doppelt und blieben nach dem Pflücken hängen.
- **Eine Innenverkleidung.** Ein gedämmtes Haus (`budget`) ist innen schon verbrettert. `innen` legt dort keine zweite Schicht davor, sondern gibt der
  vorhandenen die gewählte Oberfläche; ein Eichenboden bleibt, solange man keinen anderen wählt. Eine flache Decke hängt auch dort unter dem verkleideten Dach.
- **Fenster geplanter Häuser am Abend** leuchten je Haus nur aus einer Quelle: Ein eingerichtetes Haus scheint so hell, wie darin Lampen brennen (`GGINNENFENSTER`, `innen`), Schäferwagen,
  Jurte und die anderen runden nach ihren eigenen Lampen (`HSCHEIN`, `haeuser`), ein leeres Haus bekommt die warmen Scheiben aus `stimmung` (`STIMLAMPEN`).
- **Regen klingt einmal.** `klang` rechnet den Regen nach Dach und Boden; `stimmung` hat seinen eigenen Ton abgegeben und lässt die Tropfen dort fallen, wo `klang` sie hören lässt.
- **Preise der runden Häuser** (Schäferwagen, Jurte, Rundhaus, Teehaus, Baumhaus, Fass-Sauna) gelten nur in deren eigenen Listen (`hs` an der Zeile). Vorher traf der Preis für
  „Feldsteine“ (38 € das Stück, gemeint sind die großen im Fundament) auch die kleinen an Teich, Bachlauf, Quellstein, Staustufe und Feuerstelle: Ein Teich stand mit 1.310 € statt 440 € da, eine
  Feuerstelle mit 600 € statt 110 €, das Kürbis-Katapult mit 4.450 € statt 270 €. Ebenso Terrassendielen (Veranda) und Segeltuch (Freiluftkino), dort nur wenig.
- **Schnee und Sturm** (`last`) rechnet nur Dächer mit Sparren in Reihen. Die runden Häuser bekommen keine Antwort statt einer falschen.
- **Der Garten von heute im Tagebuch:** `GPLAN.site()` nennt in Bauphase 0 selbst die Garage auf der Platte; das Tagebuch hatte sie deshalb herausgefiltert.
- **Bewuchs:** `stauden` rechnet in zwei Schichten, was wächst (der Boden) und was steht (Dinge räumen ihren Platz im selben Bild). Die überwachsenen Bachufer aus `boden` und die wachsende
  Wiese aus `jahre` sind in diese Karte übernommen; das Ufer behält seinen Bewuchs, auch wenn eine Wiese darüber geplant ist. Wenige Grasköpfe im Rasen wollten beide Themen; gezählt wird nur einmal.
- **Blühkalender:** 35 Arten mehr mit Namen und Farbe, die Küchenkräuter zählen unter ihrem Gartennamen.
- **Büschel vor den Füßen** (`nah`) weichen dem Trampelpfad von `boden` und den selbst gelaufenen Pfaden von `pfade`.
- **Pfützen** (`stimmung`) stehen in Bauphase 0 auf den blanken Stellen der Trampelpfade (Karte von `boden`), längs des Pfads. `stimmung` nahm dafür die Linien der Kieswege, die es
  heute noch nicht gibt; dort ist Rasen.
- **Die weißen Scheiben auf dem Rasen** (Befund von `auge`) waren die betauten Spinnennetze. `stimmung` hat sie selbst behoben (kaum Milch, nur im Morgenlicht), dieser Stand gilt.
- **Feuer:** Rauch und Dampf aus V23b, dazu das durchgehende Knistern aus `klang`.
- **Jurte:** Die Tragbalken reichen bis unter die äußeren Bodenbalken (bei 4,2 m Durchmesser hingen zwei in der Luft).
- **Eigenschaften ohne Scrollen:** `last` und `tagebuch` brachten je einen Abschnitt mehr, ein Haus brauchte 836 statt 674 px. „Schnee und Sturm“ ist jetzt eine Zeile wie die anderen, rot mit der
  Zahl der schwachen Stellen; der Satz des Beraters steht darin und nicht noch einmal darüber (in der Liste der Hinweise bleibt er). Im niedrigen Fenster des Laptops (631 px) sind die Kacheln
  4 px flacher, die Kosten stehen in einer Zeile (ohne Holzmenge, die steht unter „Plan & Listen“).
- **Flechten und Moos** (`nah`) wachsen nicht auf den fertigen Netzen von `haeuser`: Sie lagen auf Teppich, Tisch und Scheiben in Jurte, Teehaus, Sauna und Baumhaus.
- **Sitze, die mehr können als Ruhen** (Riesenschaukel, Seilbahn): `verweilen` hatte sie übernommen, die Figur war nicht zu sehen und die Tasten taten nichts. Sie sagen jetzt `ruhe: false`.
- **Zu Fuß mitbauen:** E wird bis 1,7 m vor dem Handgriff angeboten, das Halten brach aber ab 1,3 m ab. Wer dazwischen stand, drückte umsonst. Jetzt zählt der Ort, an dem man drückt.
- **Traufen nach „Vorher“:** `stimmung` lässt Tropfen dort fallen, wo `klang` sie hört. Dessen Liste der Dächer war bis zu 2,5 s alt, nach „Vorher“ tropfte es von geplanten Dächern nie wieder.
- **Dunst ohne weite Landschaft:** Der Dunst von `stimmung` nutzte eine Größe, die es nur mit der Landschaft gibt; ohne sie (`?nogeo=1`, Geländedaten nicht geladen) blieb alles bis auf den Himmel leer.
- **Ernten hinter Glas:** Reifer Salat im Frühbeet ließ sich durch das geschlossene Fenster schneiden, und solange etwas reif war, ging es nicht auf. Jetzt öffnet E erst das Fenster, dann wird geerntet;
  ins Gewächshaus muss man zum Ernten hinein (`GGNUTZEN.erreicht`). Im Hochbeet kommt weiter erst das Reife, dann das Gießen.
- **Neue Häuser aus der Bibliothek** beginnen mit „Solide“ (`budget`) und halten Schnee und Sturm; „Einfach“ ist eine Wahl im Abschnitt „Budget“.
- **Kleines:** Kohlblätter stecken im Spätherbst nicht mehr im Boden; Kräuter auf dem Dach des Rundhauses lassen sich nicht vom Boden aus ernten; die Schritte der
  Helfer klingen nach dem Boden (`KLANG.schrittBei`), Summen und Zirpen hängen am Regler „Natur“; der Hängesitz aus Tuch und der Hängesessel für draußen hatten
  denselben Bauplan-Namen, einer überschrieb den anderen.

### Geänderte Erwartungen in Tests

- `natur_last`: die runden Häuser sind aus der Reihe „jedes Haus mit Dach bekommt eine Antwort“ heraus, dafür prüft ein eigener Test, dass sie keine bekommen und niemand
  darüber stolpert.
- `natur_stimmung` (Browser): Beim „Lampenabend“ zählt auch das Fensterlicht von `innen`; das Haus im Test ist eingerichtet, seine Scheiben gehören nicht mehr `STIMLAMPEN`.
- `natur_hand`: der Anteil der Schritte ohne waagerechtes Bauteil gilt für die Häuser mit Balken; für die runden gilt „mindestens zwei Schritte je Haus“.
- `natur_ernte`, `natur_ernte_bluete`, `natur_innen`, `natur_nah`, `gbau`: ergänzt um das, was durch das Nachbarthema dazukam (gerade und geschwungene Beete, feine Modelle,
  neue Arten, eine Verkleidung, Trampelpfad, Stäbe als Bauteil).
- Zeichenprogramme zählen siebzehn Tests jetzt ohne die, die absichtlich erst nach dem Start kommen (`pavAnkunft`, wie `lib.progs_liste`).
- `garten_innen_ein` sucht die Zeile mit „Ding“ (darüber steht jetzt „Wände“). `natur_ernte` wartet auf der langsamen Seite 120 s auf einen Klick. `natur_hirnholz` nennt neue Programme und lässt
  die der Nachbarn weg (185 → 186). `natur_spass`: das Wasserrad bekommt 20 s bis zum ruhigen Lauf, der Strahl auf die Leinwand rechnet deren Eltern mit.
- `natur_boden` misst das Gras an der Wand nur dort, wo kein Ding davor steht. `natur_flaechen`: um die Wiese zählt nur Rasen, den man wirklich sieht (ohne Trampelpfad und Dinge und
  was Schuppen, Säge oder die eigenen hohen Blumen verdecken), 12 statt 10 Zeichenaufrufe. `natur_linien`: Zaunecke
  3,2 m weiter östlich, wo keine Werkstatt steht. `natur_tagebuch`: Fotos liegen auf 0,06 statt 0,05 aufeinander (andere Ecken der Häuser von heute).
- `natur_last`: der Abschnitt wird erst aufgeklappt, geprüft wird Zeile, Satz und Knopf. `natur_ordnung`: die vierte Karte von „Was ist neu?“ nach ihrem Namen, die Liste ist die von V23c.

## Was es jetzt mehrfach gibt (für `ordnung`)

- **Licht am Abend:** `GGABEND`/`GGSCHEIN` von `aussen` (Feuer und Gartenlicht), Fensterlicht von `haus1` und `haus2` (heute), `GGINNENFENSTER` von `innen` (eingerichtete Häuser),
  `STIMLAMPEN` von `stimmung` (Hauslampen in der Dämmerung, leere Häuser), `HSCHEIN` von `haeuser`, `GGBACHLICHT` von `bach`. Jedes für sich begrenzt, zusammen nie gemessen.
- **Lichterketten:** gerade, mit Pfosten, frei gezogen, im Glas und die der Gäste.
- **Tau und Spinnennetze:** nah am Auge (`nah`) und über die Wiese (`stimmung`).
- **Was gerade blüht:** Blühkalender (`ernte`), Band in „Jahre“ (öffnet den Kalender), Monatsblatt im Gartenbuch (`verweilen`).
- **Musik:** Musikbox von `verweilen` und kleines Radio von `gaeste`.
- **Vögel und Frösche:** hörbar (`klang`) und sichtbar (`tierchen`) – ergänzen sich, wissen aber nichts voneinander.
- **Sitze zum Hängen:** Hängesessel, Hängesitz aus Tuch, der fest eingebaute im Rundhaus, Hängematte.
- **Blumen in der Vase:** Wiesenstrauß im Krug (drinnen), in der Kanne (draußen). **Windlichter** drinnen und draußen. **Vogeltränke** draußen und am Bach.
- **Steingarten und Kräuter:** als freies Beet und am Ufer, Kräuter dazu in Kisten und auf dem Rundhaus.
- **Über den Bach:** Trittsteine und Brücken aus `weg-frei`, `ufer-tritte`, Holzsteg, `ufer-bruecke`, Wackelbrücke. **Wasserrad** am Bach und als Spielzeug.
- **Bänke aus dem Stamm** (`hirnholz`) neben den Bänken aus `aussen`, `bach` und `szenen`; zwei Outdoorküchen (`hirnholz`, Grillplatz).
- **Trampelpfade:** geschätzt (`boden`) und gelaufen (`pfade`) – mit Absicht übereinander.

## Offen

- **Bilder:** `nah` hat die Schalungen verändert, einige ältere Kartenbilder zeigen noch die alten Bretter (ebenso die Hecken). Die Ecken „Kinoabend“ und „Spielplatz am Bach“ zeigen auf der Karte noch eine
  Zeichnung: Das eine Bild sah die Leinwand von hinten, das andere eine Weide. Bessere Standpunkte stehen in `natur_szenen.py` (`SICHT`), nach dem nächsten `natur_szenen:karten=kino+bachspiel` die
  Bilder übernehmen und die Kennungen in `DA` in `gg/gg_szenen_bild.js` eintragen.
- **Jahre:** große Wiesen (`halme`, Material `wiese`) wachsen seit V26 mit (`gg/gg_jahre.js` halmeBild).
- **Schrauben im Nahbild** folgen den aufgemalten Brettern. Wo `budget` echte Bretter baut, liegen sie womöglich daneben – ansehen.
- **Ernte:** Das Kräuterbeet lässt sich seit V26 ernten; die gezogene Möhre in der Hand ist noch das ältere Modell.
- **Gäste** laufen keine Pfade aus (`GGPFADE.tritt`).
- **Schnee und Sturm** für runde Dächer: noch keine Rechnung.
- **Im Browser:** Lauf 51243512770 (abebbe3): 25 von 43 Tests ganz grün, 18 mit zusammen 22 roten Punkten. Lauf 51251147805 (c6f827d), 39 Tests: 32 ganz grün. Rot waren drei der 22 noch einmal und
  sieben neue (Tests, die im ersten Lauf nicht dabei waren, oder Folgen neuer Stände), alle behoben. Der Folgelauf prüft die sieben Tests (`viz3/extra/natur-zusammen/tests.txt`).
