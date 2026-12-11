# Garten gestalten – Umbauen: ein Gebäude von heute neu streichen und neu decken (V20z)

Falko, 10.12.2026: „Gefehlt hat mir auch bestehende Gebäude verändern zu können, verschieben zu können und so weiter oder erweitern zu
können, denn das passiert ja auch im echten Leben, dass man Bestehendes verändert“ – angeklickt: **Raum anbauen; Vordach, Veranda,
Terrasse; Umbauen**. Dies ist Schritt 3 der Reihenfolge im Projektdokument `claude/pavillon-gartenplaner.md`, dritter Teil (nach den
Anbauten, `docs/features/garten-anbau.md`).

## Was neu ist

- **„Umbauen“ in den Eigenschaften eines Gebäudes von heute** (Bungalow, Holzhaus, Waschhaus, Werkstatt): zwei Reihen –
  **Fassade** (wie heute, dann die neun Farben des Katalogs) und **Dach** (wie heute, dann Bitumenschindeln, Dachpappe, Stehfalzblech,
  Wellblech, Dachziegel, Gründach). Ein Klick streicht oder deckt das Gebäude **in diesem Entwurf** neu.
- **Am Modell, mit den Materialien des Katalogs.** Die Fassade trägt dieselben Bretter wie die geplanten Bauten in dieser Farbe – in
  der Richtung, in der die Bretter des Gebäudes liegen (Bungalow waagerecht, Holzhaus und Werkstatt senkrecht). Das Dach trägt die
  Deckung des Katalogs; die Reihen laufen quer zum Gefälle, die Textur ist in Metern gelegt wie bei den geplanten Dächern.
- **Was es braucht.** Über den Reihen stehen die am Modell gemessenen Flächen (Fassade, Dach, mittlere Dachneigung), darunter die
  groben Materialkosten: Farbe mit Zubehör 6 € je m² Fassade, die Deckung zum Katalogpreis mit 8 % Verschnitt. Die Summe des Plans
  oben in der Leiste zählt sie mit.
- **Passt die Deckung?** Braucht sie mehr Neigung als das Dach hat (Dachziegel 22° auf dem flachen Dach des Holzhauses), steht dort
  „Achtung“; schwere Deckungen (Dachziegel 48 kg/m², Gründach 95 kg/m²) mit dem Rat, die Sparren ansehen zu lassen.
- **Im Entwurf.** Der Umbau gehört zum Entwurf wie Verschieben und Abreißen: Rückgängig und Wiederholen, „Vorher | Nachher“, eigene
  Stände je Entwurf, Kopieren, Speichern, „Als Datei“. „Wie heute“ nimmt ihn für ein Gebäude zurück. Ein im Entwurf abgerissenes
  Gebäude hat keinen Abschnitt „Umbauen“.

## Technik

| Datei | Änderung |
|---|---|
| `gbau/gb_umbau_rein.js` (neu, rein) | `GBUMBAUREIN.KEYS`, `DACH`, `norm(u)` (`{ [key]: { farbe?, dach? } }`), `dachRat(id, neig)`, `kosten(fl, c)` |
| `gbau/gb_umbau.js` (neu) | `GBUMBAU.setze(u)`, `fakten(key)`, `aend(key)`: Fassade und Dachdeckung am Modell finden, Material und Geometrie tauschen, zurückgeben |
| `gbau/gb_bestand.js` | `anwenden()` ruft `GBUMBAU.setze(want.umbau)` – damit folgen Entwurfswechsel, Rückgängig und „Vorher“; Ereignis `gbbest:geaendert` mit `umbau` |
| `gbau/gb_modus.js` | `bestOf()` behält `best.umbau`; `GBAU.bestand('umbau', …)` setzt alle Umbauten in einem Schritt |
| `gg/gg_umbau.js` (neu) | Abschnitt „Umbauen“ der Eigenschaften (Reihenfolge 11,5: nach „Im Entwurf verändern“) |
| `gg/gg_rahmen.js` | `summe()` zählt das Material der Umbauten |

**Wie Fassade und Dach gefunden werden.** Die Gebäude von heute bauen ihre eigenen Module (`garden/bungalow.js` …) zu einem Netz je
Material. `GBUMBAU` misst jedes Netz, das Schatten wirft: Flächen nach Blickrichtung (aufrecht, nach oben, nach unten), mittlere Höhe
der Flächen nach oben. **Fassade** ist unter den Netzen aus Brettern oder Lärche, die zu mindestens 60 % aus aufrechten Flächen
bestehen, das mit der größten Wandfläche – und die aus denselben Brettern (Giebel der Werkstatt). **Dachdeckung** ist unter den
Netzen, die zu mindestens 80 % nach oben oder unten schauen und über 1,5 m liegen, das mit den höchsten Flächen nach oben (die
Deckung liegt auf der Schalung). Keine Datei der Gebäude wurde dafür angefasst; der Browser-Test prüft Flächen und Neigung jedes
Gebäudes, damit ein Umbau an einem der Modelle auffällt. Gelesen wird je Bauphase einmal.

**Die Deckung** kommt auf eine Kopie der Geometrie mit neuen Texturkoordinaten: u waagerecht entlang der Traufe, v das Gefälle
hinauf, in Metern (aus Lage und Normale jeder Ecke; jede Fläche hat eigene Ecken). Zurückgenommen, trägt jedes Netz wieder genau
Material und Geometrie von vorher.

## Tests

- `viz3/test/unit/garten_umbau.test.mjs` (4 Tests): Gebäude und Deckungen; `norm`; welche Deckung zu welcher Neigung passt und was
  sie wiegt; Kosten.
- `viz3/test/garten_umbau.py` (16 Prüfungen, echte Maus): Flächen und Neigung der vier Gebäude; Bretterrichtung; der Abschnitt
  „Umbauen“; Streichen (nur dieses Gebäude ändert sich); Decken (Reihen quer zum Gefälle, in Metern); Kosten und Sparren-Hinweis;
  Summe des Plans; Rückgängig und Wiederholen Netz für Netz; „Vorher“; Ziegel auf dem flachen Holzhausdach (Achtung) und Stehfalz;
  senkrechte Bretter; gespeichert; „Wie heute“; anderer Entwurf; abgerissen.
- Themenliste `viz3/extra/garten-umbau/tests.txt`.

## Offen

- **Fenster und Türen** eines Gebäudes von heute versetzen oder neu einsetzen, **Wände öffnen** (Durchgang zum Anbau), den
  Dachüberstand beschneiden: die Modelle lassen sich noch nicht schneiden.
- Garage, Carport und Gewächshaus haben kein „Umbauen“ (Blech, offenes Tragwerk, Glas).
- Die Türblätter und die weißen Leisten behalten ihre Farbe; die Unterseite der Deckung zeigt dieselbe Textur wie die Oberseite.
- Das Material steht in der Summe, aber noch nicht in „Plan & Listen“ (Holzliste, Projekte je Jahr) und nicht im Gartenplan zum
  Drucken.
- „Als Heute übernehmen“ für einen Umbau (wenn das Gebäude in echt schon so aussieht) gibt es noch nicht.
