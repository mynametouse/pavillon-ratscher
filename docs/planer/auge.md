# Was am Boden liegt: Höfe, Einfahrten, Terrassen, Wege, Schuppen (F17, 1.1.2027)

Keine amtliche Karte kennt einen gepflasterten Hof, eine Einfahrt, eine Terrasse oder den Schuppen in der Ecke. Von 40 zufälligen Wohngrundstücken kamen darum 34 als Rasen mit einem Haus darin an.
Ein kleines, selbst gelerntes Netz sagt von jedem halben Meter des Luftbilds, was dort liegt: Pflaster, Dach, Rasen, Baum, Erde oder Wasser. Es läuft im Browser, ohne Dienst und ohne Schlüssel.
Was es sicher sieht, steht einen Augenblick nach den Bäumen und Hecken da. Eine Zeile sagt es, „Weglassen“ nimmt alles in einem Schritt weg.

## Aufruf

```js
AUGE.samt(finder, liste => ({ hoch, wege, bestand, haeuser }), { holen }); // → ein Finder für Schritt 3: seine Liste wie bisher und so schnell wie bisher, daran .spaeter: das Versprechen auf die Höfe (viz3/planer/weiter.js)
AUGE.boden(bild, { grenze, haeuser, infrarot, hoch, wege, holen });        // → Dinge des Pakets, [] ohne Bild, ohne Netz oder nach 20 s: schlägt nie fehl
AUGE.baeume(bild, { grenze, infrarot, holen });                             // → { P, dach, rasen, gruen, b, h, m, x0, y0 } | null: was der Finder der Bäume wissen will, auch von kahlen (`baeume.md`); je Foto einmal, ohne Häuser und Höhen
AUGE.karte(bild, o);                                                       // → { aus: [pflaster, dach, rasen, baum, erde, wasser] je 0 … 1, R, G, B, b, h, m: 0.5, x0, y0, rot, hoch } | null
BODENFUND.finde(K, o);                                                     // Karte → [{ typ: 'flaeche' | 'weg' | 'haus', … }], rein
Z.boden(liste); Z.ohneBoden(); Z.vomBoden(); Z.haeuser();                  // FUNDEREIN: dazutun, in einem Schritt weg, welche es sind, was dem nächsten Blick aufs Foto gesagt wird
```

| Datei | Was |
|---|---|
| `viz3/src/grund/baeume/auge.js` | sagt dem Netz, was die Seite ohnehin weiß (Wände der Karte, Grün im Infrarot, gemessene Höhen), und rechnet; alles davon darf fehlen |
| `viz3/src/grund/baeume/boden_fund.js` | aus der Karte werden Flächen mit geraden Kanten und wenigen Ecken, bündig mit Haus und Grenze; Schmales wird ein Weg mit Linie und Breite; Dächer, die keine Karte kennt, werden Schuppen oder Garage |
| `viz3/src/grund/baeume/funde_rein.js`, `funde.js` | Schritt 3: nichts anderes verschiebt sich, kein Weg steht doppelt, Gesagtes und Gezeichnetes bleibt |
| `viz3/src/grund/karte/netz_bild.js` | Foto auf 25 cm bringen und in Stücken durch ein Netz schicken, dessen Eingang auch bekannte Karten hat; gerechnet wird in `SCHREBERNETZ` |
| `viz3/src/grund/welt/belag_rein.js`, `boden_bild.js`, `viz3/src/grund/bau/bau_boden.js` | der Belag (`belag`) und der Farbton (`ton: [r, g, b]`, gemessen an der Straße daneben) in 3D |
| `viz3/planer/netz/auge.json`, `.bin` | die Gewichte (859 kB, unterwegs etwa 600), Herkunft in `LIESMICH_auge.txt`; geladen wird erst in Schritt 3, zugleich mit dem Foto (das Netz nennt auch die Bäume) |
| `tools/planer/auge/` | Orte und Fotos holen, beschriften, lernen, ablegen, messen |

## Wann lieber nichts gezeigt wird

- Sicherheit ist das Mittel der inneren Zellen eines Stücks. Gezeigt wird ab 0,66, wo es Infrarot gibt, sonst ab 0,74; tiefer Schatten braucht ohne Infrarot 0,85.
- Ein Dach ab 40 m² ohne gemessene Höhen braucht 0,9: Ein heller Hof sieht einem Flachdach ähnlich. Was darunter bleibt, zählt als Pflaster.
- Straßen vor der Grenze, Wege der Karte und was jemand gezeichnet, geändert oder weggenommen hat, kommt nicht noch einmal. Das gilt auch beim zweiten Suchen.
- Nackte Erde und Wasser kennt das Netz, in den Garten kommen sie noch nicht.

## Wie gut

Gemessen am 1.1.2027 an 81 Fenstern von 96 m, die das Netz beim Lernen nicht gesehen hat; gezählt auf 34 m im Quadrat um das Haus (`messen.mjs`). Vorher lag nichts davon im Garten.

| | Pflaster, das im Garten liegt | davon falsch | Ecken je Fläche | versteckte Schuppen gefunden | Schuppen, wo sicher keiner ist |
|---|---|---|---|---|---|
| mit Infrarot und Höhen (MV, SN; je eines davon: BY SL TH, BB BE NW) | 92 % | 4,6 % | 12 | 18 von 46 | 0 von 87 |
| nur Foto und Karte (BW NI RP …) | 65 % | 10,8 % | 13 | 8 von 46 | 4 von 57 |

„Falsch“ zählt auch Baumkronen über echtem Pflaster. Von 40 zufälligen Wohngrundstücken war das Pflaster vorher an 29 deutlich falsch; auf denselben Luftbildern mit den Umrissen von jetzt noch an etwa 5 (Waldboden, Laub,
ein Hof im tiefen Schatten). Kein Umriss kreuzt sich, 84 % der Kantenlänge laufen gleich mit einer Wand oder der Grenze.

**Dauer:** Auf üblichen Grundstücken unter einer Sekunde nach den Bäumen, ohne dass die Seite stockt: Gerechnet wird in Schritten von 20 ms, und angesehen wird nur das Grundstück mit 12 m Rand. Auf dem größten der 40 (3 ha) sind
es 25 s; wer nicht warten will, klickt zweimal.

**Vorschläge:** An 17 von 17 geprüften Orten zeichnet der Entwurfs-Motor weiter alle Entwürfe. Wo ein Hof hinter dem Haus mehr als ein Drittel des Gartens einnimmt, wurden sie dünn, denn er rührte das Pflaster nicht an. Seit 1.1.2027 schlägt das Grundstück dort vor, dass der Hof kleiner wird, und jeder Plan sagt, wie viele Quadratmeter wegkommen (`entwuerfe.md`, „Ein Hof, der zu groß ist“). Steht eine Garage dahinter, bleibt er.

## Womit es gelernt hat

3.450 zufällige Wohnorte in Sachsen, Bayern, Thüringen, Mecklenburg-Vorpommern, im Saarland, in Brandenburg und Berlin, je 96 m im Quadrat. Niemand hat gezeichnet: Was grün ist, sagt das Infrarot; was hoch ist, sagen
gemessene Höhen; Häuser und Straßen sagt die amtliche Karte. Wo das mehreres offen lässt, darf das Netz wählen (Rasen oder Baum), wo nichts bekannt ist, zählt es nicht. Beim Lernen wird oft verschwiegen, was die Seite
nicht überall hat: Infrarot und Höhen je bei knapp der Hälfte, kleine Häuser der Karte bei gut der Hälfte. So lernt es, auch allein nach dem Foto zu sehen, und Schuppen, die auf keiner Karte stehen.

## Fallen

- Ohne Infrarot sieht nasser Schatten aus wie dunkles Pflaster; der Schatten eines Baumes über einer Einfahrt schneidet sie ab.
- Die Karte liegt bis 70 cm neben dem Foto. An Wänden gilt die Wand, nicht das Foto.
- Die Häuser für den Blick aufs Foto sind nur die bekannten (`Z.haeuser()`): Ein Schuppen, den das letzte Suchen nur vorgeschlagen hat, galt sonst als bekannt, wurde nicht mehr gefunden und verschwand.
- `ton` gilt nicht für Asphalt: Dort steht in derselben Spalte, wo auf der Straße man ist.
- Fotos, Umrisse und Orte der Lehre und der 40 Grundstücke liegen nur auf dem Rechner, der gerade lernt (`AUGE=…`), nie im Repo.
