# Der Garten auf Papier (V59)

> Falko, 29.12.2026, 23:34: „Werde besser! Baue alles besser auch den skill“

„Gartenplan drucken“ (Garten, „Plan & Listen“) legt den ganzen Entwurf als Mappe vor, so wie ein Büro für Gartenplanung ihn übergibt: zehn bis zwölf Blätter A4, zum Drucken oder als PDF. Vorher waren es 23 Seiten mit Listen Ding für Ding, und in den Beeten stand kein Pflanzenname.
Gebaut hat die Mappe der allgemeine Planer (28.12.2026, `gg/gg_papier*.js`), seit V59 benutzen sie beide Gärten.

| Blatt | Was darauf steht | Woher |
|---|---|---|
| Titel | der Garten von oben, was entsteht, Kosten, Stunden | `gg_papier_blatt.js` `titelblatt` |
| Der Plan | in Farbe, maßstäblich, eine Nummer für jede Sorte | `planblatt`, `gg_papier_plan.js` |
| So wird es aussehen | Bilder aus dem Garten | `ansichten` |
| Bauen und pflanzen | Zeichnung zum Ausmessen mit Raster | `werkblaetter` |
| **Die Idee** (V59) | der Satz der Vorlage und warum jeder Raum dort liegt | `idee`, die Worte kommen aus `ENTEIN.worte()` und liegen je Entwurf in `pav-entwurf-idee-v1` |
| **So entsteht der Garten** (V59) | neun Schritte mit Monaten, Stunden, Kosten, Nummern und Bestellungen, dazu „Vor dem ersten Spatenstich“ | `ablauf`, `gg_papier_bau.js` |
| **Abstecken** (31.12.2026) | jeder Pflock mit zwei Längen von zwei Hausecken, als Zeichnung und als Liste | `gg_papier_absteck*.js`, `docs/planer/absteckplan.md` |
| Bauten, Pflanzen, Beete, Material | Maße, Felder, Blühzeit, Rezept je Beet, Einkauf nach Händlern | `bauen`, `gehoelze`, `stauden`, `material` |
| **Das Jahr im Garten** (V59) | was wann zu tun ist, nur das, was es in diesem Garten gibt | `pflege`, `gg_papier_bau.js` |
| Gut zu wissen | Hinweise des Beraters | `wissen` |

## Der Bauzeitenplan (`GGPAPIERBAU.plan`)

- **Reihenfolge** wie im Garten- und Landschaftsbau: Boden, Leitungen, feste Flächen, Teich, Bauten, Gehölze, Stauden, zuletzt Rasen und Wiese, dann Möbel. `schritt(d)` ordnet jedes Ding zu, `nach` sagt, was vorher fertig sein muss.
- **Monate** (`m`): Gehölze Oktober bis März, Stauden März bis Mai und September bis Oktober, Saat April, Mai und August bis Oktober, feste Flächen ohne Frost.
- **Dauer:** Stunden aus `GBPROJ.arbeit`, dazu 1,5 je Baum und 0,5 je Strauch. Gerechnet wird mit vier Samstagen zu sieben Stunden im Monat und so vielen Leuten, wie in der Bauansicht gewählt sind (`pav-trupp-v1`), sonst zu zweit. Alles geschätzt, so steht es auch da.
- **Beginn** ist der Monat nach dem Drucken.

Prüfungen: `test/unit/papier_bau.test.mjs`, `test/unit/planer_papier.test.mjs`, im Browser `natur_papier` (Falkos Garten) und `planer_papier` (andere Grundstücke).

## Abstecken

Seit V68 auch in Falkos Garten: nach „So entsteht der Garten“ die Blätter „Abstecken“ mit allen Pflöcken und den Hausecken, von denen man misst, danach die Längen in Metern. Ein Code öffnet dieselbe Liste am Handy (`planer/abstecken.html`), ein Pflock nach dem anderen zum Abhaken; ohne Mappe über „Plan & Listen“. Wie gerechnet wird und wie genau es ist, steht in `docs/planer/absteckplan.md`. Im Entwurf „Naturgarten“ misst man von fünf Ecken der bestehenden Häuser.

## Ein Link, der mit dem Brettfilm beginnt

> Falko, 30.12.2026, 0:47: „Gib mir den Link zum neuen Werkstattfilm“

`…/pavillon-ratscher/?bretter` öffnet den Garten und startet „Vom Block zum Brett“ mit dem großen Brett aus ganzen Platten und den Maschinen von heute (`gg/gg_fertigung_link.js`).
`?bretter=mittel` oder `klein` wählt die Größe, `&platte=heute` sägt vor dem Leimen zu, `&stufe=<id>` nimmt die Maschinen einer Stufe. Eigene Einstellungen in „Alle Zahlen“ bleiben, wie sie sind.

**V59 online seit 30.12.2026, 04:42** (268dcd34a): Prüfpaket 52670752747, Prüfen 52670752581, Feature 52649734305 + 52661507993 + 52670715977.

**V68 online seit 01.01.2027, 04:49** (ec1d657b2): Prüfpaket 53082611486, Prüfen 53082611413, Feature 53074303793 + 53082584572.
