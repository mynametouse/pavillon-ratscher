# Garten gestalten – Pflanzen echt statt Spielzeug (V20s)

Falko, 9.12.2026 09:39: „Schau auch, dass die Pflanzen und Darstellungen wirklich realistisch sind und nicht so spielzeughaft.“

Vorher standen in geplanten Beeten grüne Kugeln, Hecken waren grüne Kästen mit Beulen, die Wildhecke grüne Kugeln mit Punkten, Rasen und
Wiese eine grüne Fläche, die Stauden des Gartenplaners kleine Büsche aus dem Baum-Generator. Jetzt wächst dort, was der Garten von heute
auch zeigt: die Zeichnungen und Sträucher der Vegetationsvorlage (`bewuchs/`), im Bild ihres Tages im Jahr.

## Was sich geändert hat

| Ding | jetzt |
|---|---|
| Gemüsebeet | Reihen aus Salat, Kohl, Zwiebeln, Möhren, Lauch, Bohnen, Tomaten, Kürbis … (`GEMUESE`), je Reihe eine Art, Pflanzen im Abstand ihrer Art, jede ein paar Tage früher oder später |
| Staudenbeet | Gruppen aus Lavendel, Katzenminze, Sonnenhut, Fetthenne, Aster, Frauenmantel, Gräsern … (`STAUDEN`), in Tuffs nach Höhe gestaffelt |
| Hochbeet, Frühbeet, Gewächshaus, Kübel | Salat, Zwiebeln, Erdbeeren, Tomaten in der Erde des Kastens |
| Sitzplatz, Kompost | Lavendel im Topf, ein Kürbis am Kompost |
| Rosenbogen | Kletterrose an beiden Pfosten und über den Bogen (gestapelte Bilder), blüht im Sommer |
| Schnitthecke (Hainbuche) | ein Kern aus tiefem Laub und eine Haut aus Blattbüscheln auf jeder Seite – die Blätter im Browser gezeichnet (oval, gesägt, Mittelrippe und die parallelen Seitennerven der Hainbuche), frisch im Mai, tiefgrün im Sommer, gelb im Oktober, das trockene braune Laub über den Winter (Hainbuchen behalten es) |
| Wildobst-Hecke | echte Sträucher der Vegetationsvorlage (Hasel, Holunder, Schlehe, Hundsrose, Kornelkirsche, Felsenbirne, Weißdorn) in lockerer Doppelreihe, mit Blüte, Laub und Früchten ihres Jahres (`bewuchs/bw_strauch.js`) |
| Rasen, Blumenwiese | die Flächenart der Vorlage unter dem Ding: gemähter Rasen bzw. Heuwiese mit ihren Gräsern und Blumen (`bewuchs/bw_karte.js`) |
| Stauden, Zwiebeln, Bodendecker des Gartenplaners | die Zeichnung einer ähnlichen Art der Vorlage (Schafgarbe → Fetthenne, Beinwell → Katzenminze, Schnittlauch → Zwiebel, Bärlauch → Frauenmantel, Klee und Waldmeister → Immergrün, Knoblauch → Lauch; Narzisse, Rhabarber, Erdbeere, Kapuzinerkresse → Tagetes); Bodendecker als mehrere Pflanzen über ihre Breite |

## Wie es gebaut ist

- `viz3/src/gbau/gb_karten.js` (`GBKARTEN`): die Beetzeichnungen (`dist/bewuchs/beete.png`, 8 × 8 Zellen) auf zwei gekreuzten Karten je
  Pflanze, Normalen leicht nach oben (keine dunkle Rückseite), das Bild des Tages aus dem Jahr der Art (`BWARTEN.beet`); ein Material für
  alle geplanten Pflanzen (Alpha-Test, der Licht-Patch des Gartens) – ein Shader-Programm. Ein Ding mit Pflanzen wird neu gebaut, wenn
  die Woche wechselt und wenn die Bilder geladen sind. Dazu die Haut der Schnitthecke (`huelle`) mit zwei im Browser gezeichneten
  Bildern: eine nahtlose Kachel tiefer Blätter für den Kern, ein runder Blattbüschel für die Karten der Haut (kein gerader Rand).
- `viz3/src/gbau/gb_bau.js`: `K.pflanze(art, c, h, k)` und `K.huelle(…)`; `B.klasse` (Flächenart unter Rasen und Wiese) und
  `B.straeucher` (Sträucher der Wildhecke).
- `viz3/src/gbau/gb_3d.js`: Materialien `pflanze`, `heckelaub`, `heckekern`; die Flächenarten (`window.SITE_KLASSE`) und Sträucher
  (`window.SITE_STRAEUCHER`) aller geplanten Dinge für die Vorlage.
- Haken in Dateien der Vegetation (markiert `garten-pflanzen`): `bewuchs/bw_karte.js` (die Flächenart unter geplanten Flächen),
  `bewuchs/bw_strauch.js` (die Sträucher der geplanten Wildhecken).
- `viz3/src/gplan/gplan_3d.js`: die Stauden, Zwiebeln und Bodendecker des Gartenplaners als Beetzeichnungen (`KARTE`), ein Netz für alle.

## Kosten

Ein Beet von 4 × 2 m: etwa 60 Pflanzen, 240 Dreiecke; eine Schnitthecke von 6 m: etwa 1 400 Blattbüschel (2 800 Dreiecke) und ein Kern;
die Blattbilder der Hecke werden einmal im Browser gezeichnet (512² und 256², unter 50 ms). Keine neuen Dateien zu laden außer
`bewuchs/beete.png` (schon für Ratschers Beete da).

## Offen

- Die Zeichnungen sind Illustrationen (wie Ratschers Beete) – aus der Nähe flach; Fotos von Pflanzen mit Freistellung wären der nächste Schritt.
- Kletterpflanzen des Gartenplaners (Wein, Kiwi) sind noch Büsche aus dem Baum-Generator.
