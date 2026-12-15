# Garten gestalten – die Jahreszeiten über die Gartenbäume hinaus (`garten-jahr`)

Falko, 15.12.2026: „Sieht nicht echt genug aus“. Seit V21a tragen die Bäume und Heckensträucher des Gartens die Jahreszeit
(`garden/laub_jahr.js`). Rundherum brach das Bild: **die Bäume des Dorfs hatten keine Jahreszeit** – im Januar stand der kahle Garten
vor einer grünen Baumreihe, im Oktober färbte sich nichts –, und **Rasen und Wiese blieben im Winter sommergrün**. Auftrag:
`docs/plans/auftraege/garten-jahr.md`, Zweig `feat/garten-jahr`.

## Stand

(wird fortgeschrieben – der Lead liest den Zweig)

- 15.12. 23:55: erster Teil gepusht – die Bäume des Dorfs (3D-Kronen nah, Karten fern) folgen dem Datum des Spiels.

## Was neu ist

- **Die Bäume des Dorfs tragen die Jahreszeit** – nach dem Datum des Spiels, wie die Bäume des Gartens. Mit „Jahreszeit“ im
  Gartenmodus sieht man es mit einem Klick:
  - **Herbst (10. Oktober):** die Baumreihe ist nicht einer Meinung – Linde und Ahorn golden, Birke und Espe beginnen, Eiche und
    Esche noch grün. Jeder Baum ist seiner Art ein paar Tage voraus oder hinterher (nach seinem Standort): keine zwei gleich.
  - **Winter (15. Januar):** die Laubbäume kahl – nah Stamm und Äste, fern Stamm und Äste unter einem dünnen grau-braunen Schleier
    aus Reisig. Die Kiefern bleiben.
  - **Frühling (15. April):** das erste lichte Grün an Birke, Espe, Linde und Ahorn; Eiche und Esche noch kahl.
  - **Sommer:** wie gebaut.

## Entscheidungen

- **Eigene Tage für das Dorf.** `world/ratscher.js` zeichnet die aus der Luft gemessenen Kronen mit vier Laubbaum-Bildern des
  Bausatzes (oakA, ash, oakB, aspen) – was dort wirklich wächst, weiß das Modell nicht. Mit den Tagen der Garten-Arten (Eiche, Esche:
  spät) wäre am 10. Oktober („Herbst“) im Dorf noch alles grün gewesen und am 15. April alles kahl. Deshalb steht jedes der vier
  Bilder für eine Gruppe dessen, was in einem Thüringer Dorf und am Bach wächst (`LAUBREIN.DORF`): Linde/Ahorn/Kastanie (früh gelb,
  zuerst kahl), Esche/Erle/Weide (spät, fällt fast grün), Eiche/Buche (zuletzt), Birke/Espe/Obst (erstes Grün im April). Die Tage der
  Gartenbäume (V21a) sind unverändert.
- **Ferne Karten: neu gezeichnete Bilder statt Tönung.** Eine Karte ist Rinde und Laub in einem Bild – eine Tönung färbt den Stamm
  mit, und kahl macht keine Farbe. Die Bilder werden für den Tag neu gezeichnet (wie `world/ratscher.js` sie beim Laden zeichnet,
  mit denselben beiden Materialien im selben Licht – **kein neues Shader-Programm**), in einen eigenen kleinen Atlas (960 × 192,
  mit Mip-Stufen unter 1 MB). Im Sommer zeigt das Material wieder seinen gebauten Atlas.
- **Das Material der fernen Karten gehört dem Dorf, andere zeichnen damit** (Suhl, Sperrzone, Zukunftswelt): sie folgen demselben
  Datum. Eine Welt, die es selbst einkleidet (Rückblende 1989: Farbe und Alpha-Test im November), behält den gebauten Atlas – ihr
  Bild bleibt, wie sie es gemacht hat.

## Technik

| Datei | Änderung |
|---|---|
| `garden/laub_jahr_rein.js` (rein) | `LAUBREIN.DORF` (Tage der vier Bilder des Dorfs), `eigen(doy, art, tage)` (ein Baum, Tage voraus/hinterher), `faktor(Z, komp)` (Farbfaktor, der gelbe Zweig als eigener Herbst – vorher in `laub_jahr.js`), `REISIG`, `schleier(mittel)` |
| `garden/laub_jahr.js` | `LAUBJAHR.folge(fn)`: wer dem Tag folgt; `zwillingNeu(geo)`, `bildMittel`, `gelbesBild` nach außen; der Teil „Espen des Dorfs“ (V21c) ist nach `dorf_jahr.js` gezogen, `LAUBJAHR.dorf()` reicht durch |
| `garden/dorf_jahr.js` (neu) | `DORFJAHR`: die 3D-Kronen (`RATSCHER.mid`) – Instanzfarben mal Faktor, Zwilling der Blattkarten mit Anteil, kahl: Ebene, die keine Kamera zeichnet; die fernen Karten (`RATSCHER.trees`) – eigener Atlas, für den Tag gezeichnet; V21c (Espen) |
| `modules.txt` | `garden/dorf_jahr.js` nach `garden/laub_jahr.js` |

**Nichts Geteiltes wird verändert:** Blattmaterial, Bilder und Blattkarten des Bausatzes bleiben, wie sie sind (im Test geprüft);
`world/ratscher.js` ist nicht verändert. Gesetzt werden nur die eigenen Netze des Dorfs: Instanzfarben, die Geometrie der Laub-Netze
(ein Zwilling derselben Eckpunkte), ihre Ebene, und am Material der fernen Karten das Bild (`map`).

**Kosten:** nichts je Bild außer zwei Vergleichen (hat das Dorf mehr gebaut? hat eine andere Welt das Kartenmaterial eingekleidet?).
Gearbeitet wird, wenn der Tag wechselt: ein paar hundert Instanzfarben, und – außerhalb des Sommers, wenn sich der Zustand
ändert – zehn kleine Zeichenaufrufe in den Atlas. `?nolaubjahr` schaltet alles ab, `?nodorfjahr` lässt nur V21c (zum Vergleichen).

## Geänderte Tests

Keine.

## Noch offen

(siehe Stand)

## Tests

- `viz3/test/unit/garten_jahr.test.mjs` (6): Tage des Dorfs je Jahreszeit-Knopf, kahl/voll, ein Baum voraus und hinterher, Farbfaktor
  (grünes Bild, gelber Zweig), Reisig-Schleier.
- `viz3/test/garten_jahr.py` (im Browser): 1. Juni wie gebaut; Herbst, Winter, Frühling, Sommer – 3D-Kronen (Phase, Anteil, Farben,
  gezeichnete Netze) und ferne Karten (welcher Atlas, wie oft gezeichnet, Farbe und Deckung je Bild); eine andere Welt kleidet das
  Material ein; Geteiltes wie gebaut; kein neues Shader-Programm; Zeichenaufrufe Sommer/Winter. Bilder je Jahreszeit in
  `out/garten_jahr/`.
- Themenliste `viz3/extra/garten-jahr/tests.txt`: `garten_jahr`, `garten_laub`, `garten_sonne`, `garten_flott`, `bewuchs`, `leistung`.

## Für den Lead

(folgt)
