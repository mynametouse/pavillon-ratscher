# Garten gestalten – Fenster, Türen und Durchgang (Zweig `feat/garten-oeffnung`)

Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können, verschieben zu können und so weiter oder erweitern zu
können“ – angeklickt: **Umbauen** (Fenster, Türen, Dach, Fassade). Dach und Fassade kamen mit V20z, Anbauten mit V20x/V20y. Dies ist
der offene Rest: **Fenster und Türen, wo man sie haben will**, und der **Durchgang vom angebauten Raum ins Haus**.

## Stand (Nacht 15./16.12.)

- 00:00 – Schritt 1 gebaut (geplante Häuser: Öffnungen einzeln), Einheitentests grün, erster Lauf bei GitHub gestartet.

## Was neu ist

- **„Fenster und Türen“ in den Eigenschaften eines geplanten Hauses** – eine Zeile („1 Tür · 2 Fenster“), aufgeklappt ein kleiner
  Plan der vier Wände von oben: vorn ist unten, an jeder Wand steht, wohin sie schaut (N, O, S, W).
  - **Wand antippen** → dort einsetzen: Fenster 0,60 / 0,90 / 1,20 m, bodentief 0,90 / 1,80 m, Tür 0,90 m, Doppeltür 1,60 m. Was
    an der Stelle keinen Platz hat, ist grau.
  - **Öffnung antippen** → andere Breite, 10 cm zur Seite, Entfernen. **Ziehen** schiebt sie an der Wand entlang; sie bleibt am
    nächsten freien Platz stehen.
  - Jede Änderung ist ein Schritt für „Rückgängig“; das Haus wird sofort neu gebaut.
- **Gebaut wie vom Zimmermann.** Neben jeder Öffnung steht ein Pfosten, darüber liegt der Sturzriegel, unter einem Fenster der
  Brüstungsriegel; die Schalung ist ausgeschnitten, Rahmen, Glas, Faschen und Fensterbank sitzen darin. Keine Öffnung näher als
  25 cm an einer Hausecke (dort stehen Eckpfosten und der eigene Pfosten), zwischen zwei Öffnungen mindestens 15 cm (je ein Pfosten).
- **Weitere Türen in jeder Wand.** Jede hat ihr Türblatt (geht mit E auf wie alle Türen), die Wand ist dort für die Figur offen, der
  Boden läuft durch die Wand, außen liegt eine Trittstufe. Die Haustür bleibt in der Vorderwand (einfach oder doppelt, verschiebbar)
  – das Haus lässt sich drehen.
- **Holzliste und Kosten folgen**: Riegel, Pfosten, Schalung, Glas, jedes Fenster und jede Tür als eigene Zeile.
- **Alte Pläne sehen aus wie vorher.** Ein Haus ohne eigene Anordnung wird aus den bisherigen Reihen „Tür“, „Türlage“, „Fenster“
  gebaut – Teil für Teil wie bisher. Die erste Änderung im kleinen Plan schreibt die Öffnungen dieser Vorgabe als Liste auf; das
  Haus bleibt dabei, wie es war. Wer danach in den alten Reihen „Türlage“ oder „Fenster“ etwas anderes wählt (oder einen Stil mit
  anderen Fenstern), bekommt wieder diese Vorgabe; „Rückgängig“ holt die eigene Anordnung zurück. Die Reihe „Tür“ (Bretter, Glas,
  einfach, doppelt) gilt weiter für die Haustür, Glas für alle Türblätter.
- Saunen behalten ihre Öffnungen (Ofen, Bänke und Verkleidung sind darauf gebaut): kein Abschnitt.

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_oeffnung_rein.js` (neu, rein, ohne Importe) | `GBOEFFREIN`: Arten und Breiten, `alt(o, T)` (die Öffnungen der Vorgaben als Liste), `norm` (jede Öffnung in ihrer Wand, frei von Ecken und Nachbarn), `platz`, `dazu`, `schiebe`, `aendere`, `weg`, `masse` (für die Konstruktion), `stand` (Marke der Vorgaben), Durchgang: `durchNorm`, `spiegel`, `wandBei` |
| `gbau/gb_katalog.js` | `opts()`: Optionen `oeff` (Liste `[{ art, w, a, b }]`), `oeffv` (unter welchen Vorgaben sie entstand), `durch` (Durchgang eines Raums am Haus) – markiert `garten-oeffnung` |
| `gbau/gb_bau.js` | `haus()`: `TUEREN` – alle Türen mit ihrer Wand; eine Liste ersetzt die Vorgaben; Schwelle, Bodenstreifen, Kollision enden an jeder Tür; Zarge, Schwellenbrett, Türblatt, Lauffläche durch die Wand, Trittstufe je Tür – markiert `garten-oeffnung` |
| `gbau/gb_oeffnung.js` (neu) | `GBOEFF`: Liste eines geplanten Hauses lesen und in den Plan schreiben (`GBAU.setze`, ein Rückgängig-Schritt); Türblätter in Seitenwänden drehen (siehe „Für den Lead“) |
| `gg/gg_oeffnung.js` (neu) | `GGOEFF`: Abschnitt „Fenster und Türen“ (Reihenfolge 13), kleiner Plan als SVG, Antippen, Ziehen |
| `shell/css/gg_oeffnung.css` (neu) | Aussehen des Abschnitts |

**Format.** `oeff: [{ art, w, a, b }]` – `art`: `fenster`, `tief` (bodentief, fest verglast), `band` (Fensterband der Vorgabe), `tuer`,
`doppel`, `durch`/`dtuer` (Durchgang ohne/mit Tür); `w`: Wand `v` vorn, `h` hinten, `l` (−x), `r` (+x); `a`: Mitte entlang der Wand
im eigenen Rahmen des Hauses (m); `b`: lichte Breite (m). Der erste Eintrag ist immer die Haustür in der Vorderwand. Höhen folgen
der Wandhöhe wie bisher (Brüstung 0,95 m, Sturz bis 1,85 m, Tür bis 1,95 m).

## Geänderte Tests

Keine bestehenden Tests geändert.

## Tests

- `viz3/test/unit/garten_oeffnung.test.mjs` (6 Tests): Vorgaben und ihre Liste bauen dasselbe Haus (alle Haustypen, 4 Türen ×
  3 Türlagen × 5 Fenstersätze × 5 Größen); Regeln (Ecke, Abstand, volle Wand, Verschieben, Haustür bleibt); Unsinn als Eingabe;
  alte Reihen; Rahmen eines Fensters (Pfosten, Riegel, Schalung, Glas, Liste, Kosten); weitere Türen (Blätter, Kollision, Boden,
  Stufe, Zeilen, Preis).
- `viz3/test/garten_oeffnung.py` (echte Maus): Abschnitt, Antippen, Einsetzen, Ziehen, Breite, Rückgängig, Hintertür und Seitentür
  zu Fuß (zu: hält auf, offen: man geht durch), Entfernen, kein neues Shader-Programm, alte Reihe, „Wieder wie vorgegeben“.
- Themenliste `viz3/extra/garten-oeffnung/tests.txt`.

## Noch offen

(wird am Ende der Nacht ergänzt)

## Für den Lead

(wird am Ende der Nacht ergänzt)
